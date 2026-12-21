const sections = document.querySelectorAll(".faq-section");
const articles = document.querySelectorAll(".page-article");
const formPesquisa = document.querySelector(".barra-pesquisa");
const inputPesquisa = document.querySelector("#pesquisa-main");

let marcasAtuais = [];
let indiceMarcaAtual = -1;

// --- Controle existente dos cards ---
sections.forEach((item, index) => {
  item.style.viewTransitionName = `faq-card-${index}`;

  item.addEventListener("click", () => {
    const isActive = item.classList.contains("active");

    const updateDOM = () => {
      removeClasses();

      if (!isActive) {
        item.classList.add("active");
        articles[index]?.classList.add("active");
      }
    };

    if (document.startViewTransition) {
      document.startViewTransition(updateDOM);
    } else {
      updateDOM();
    }
  });
});

function removeClasses() {
  sections.forEach((item) => item.classList.remove("active"));
  articles.forEach((article) => article.classList.remove("active"));
}

// --- Barra flutuante estilo Ctrl + F ---
const floatingBar = document.createElement("div");
floatingBar.className = "search-floating-bar";
floatingBar.innerHTML = `
    <span class="search-floating-term" title=""></span>
    <span class="search-floating-counter">0/0</span>
    <span class="search-floating-divider" aria-hidden="true"></span>
    <button type="button" class="search-floating-btn" data-action="prev" aria-label="Anterior" title="Anterior (Shift + Enter)">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>
    </button>
    <button type="button" class="search-floating-btn" data-action="next" aria-label="Próximo" title="Próximo (Enter)">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
    </button>
    <button type="button" class="search-floating-btn" data-action="close" aria-label="Fechar pesquisa" title="Fechar (Esc)">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
    </button>
`;
document.body.appendChild(floatingBar);

const termEl = floatingBar.querySelector(".search-floating-term");
const counterEl = floatingBar.querySelector(".search-floating-counter");
const prevBtn = floatingBar.querySelector('[data-action="prev"]');
const nextBtn = floatingBar.querySelector('[data-action="next"]');
const closeBtn = floatingBar.querySelector('[data-action="close"]');

prevBtn.addEventListener("click", () => navegarMarca(-1));
nextBtn.addEventListener("click", () => navegarMarca(1));
closeBtn.addEventListener("click", limparEResetarPesquisa);

// Atalhos de teclado: Enter/Shift+Enter navegam quando a barra está visível, Esc fecha
document.addEventListener("keydown", (event) => {
  if (!floatingBar.classList.contains("visible")) return;

  if (event.key === "Escape") {
    limparEResetarPesquisa();
  } else if (
    event.key === "Enter" &&
    document.activeElement !== inputPesquisa
  ) {
    event.preventDefault();
    navegarMarca(event.shiftKey ? -1 : 1);
  }
});

// --- Funções auxiliares de busca (frase exata, sem acentos e sem diferenciar maiúsculas/minúsculas) ---
function normalizarTexto(texto) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

// Normaliza o texto de um nó mantendo o mapa para as posições originais no HTML
function normalizarComMapa(texto) {
  let norm = "";
  const mapa = [];
  let i = 0;

  while (i < texto.length) {
    if (/\s/.test(texto[i])) {
      const inicio = i;
      while (i < texto.length && /\s/.test(texto[i])) {
        i++;
      }
      norm += " ";
      mapa.push({ start: inicio, end: i });
    } else {
      const charOriginal = texto[i];
      const charNorm = charOriginal
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();

      for (const c of charNorm) {
        norm += c;
        mapa.push({ start: i, end: i + 1 });
      }
      i++;
    }
  }

  return { norm, mapa };
}

// --- Aplicação e remoção de <mark> ---
function removerMarcacoes() {
  document.querySelectorAll("mark.search-mark").forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    parent.replaceChild(document.createTextNode(mark.textContent), mark);
    parent.normalize();
  });
  marcasAtuais = [];
  indiceMarcaAtual = -1;
}

function destacarNoElemento(container, consultaNorm) {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim())
        return NodeFilter.FILTER_REJECT;
      const tag = node.parentElement?.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "MARK") {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const textNodes = [];
  let current;
  while ((current = walker.nextNode())) {
    textNodes.push(current);
  }

  textNodes.forEach((node) => {
    const textoOriginal = node.nodeValue;
    const { norm, mapa } = normalizarComMapa(textoOriginal);

    let pos = norm.indexOf(consultaNorm);
    if (pos === -1) return;

    const fragment = document.createDocumentFragment();
    let ultimoIndiceOriginal = 0;

    while (pos !== -1) {
      const startOriginal = mapa[pos].start;
      const endOriginal = mapa[pos + consultaNorm.length - 1].end;

      if (startOriginal > ultimoIndiceOriginal) {
        fragment.appendChild(
          document.createTextNode(
            textoOriginal.slice(ultimoIndiceOriginal, startOriginal),
          ),
        );
      }

      const mark = document.createElement("mark");
      mark.className = "search-mark";
      mark.textContent = textoOriginal.slice(startOriginal, endOriginal);
      fragment.appendChild(mark);

      ultimoIndiceOriginal = endOriginal;
      pos = norm.indexOf(consultaNorm, pos + consultaNorm.length);
    }

    if (ultimoIndiceOriginal < textoOriginal.length) {
      fragment.appendChild(
        document.createTextNode(textoOriginal.slice(ultimoIndiceOriginal)),
      );
    }

    node.parentNode.replaceChild(fragment, node);
  });
}

function atualizarContador() {
  const total = marcasAtuais.length;
  if (total === 0) {
    counterEl.textContent = "0/0";
    prevBtn.disabled = true;
    nextBtn.disabled = true;
  } else {
    counterEl.textContent = `${indiceMarcaAtual + 1}/${total}`;
    prevBtn.disabled = false;
    nextBtn.disabled = false;
  }
}

function focarMarca(novoIndice) {
  if (marcasAtuais.length === 0) return;

  marcasAtuais.forEach((m) => m.classList.remove("mark-active"));

  indiceMarcaAtual = (novoIndice + marcasAtuais.length) % marcasAtuais.length;
  const marca = marcasAtuais[indiceMarcaAtual];
  marca.classList.add("mark-active");

  // Garante que o article e o details da marca estejam abertos
  const article = marca.closest(".page-article");
  if (article) {
    const articleIndex = Array.from(articles).indexOf(article);
    if (articleIndex !== -1 && !article.classList.contains("active")) {
      removeClasses();
      sections[articleIndex]?.classList.add("active");
      article.classList.add("active");
    }
  }

  const details = marca.closest("details");
  if (details) {
    details.open = true;
  }

  marca.scrollIntoView({ behavior: "smooth", block: "center" });
  atualizarContador();
}

function navegarMarca(direcao) {
  if (marcasAtuais.length === 0) return;
  focarMarca(indiceMarcaAtual + direcao);
}

function limparEResetarPesquisa() {
  removerMarcacoes();
  document
    .querySelectorAll(".page-article details")
    .forEach((d) => (d.open = false));
  inputPesquisa.value = "";
  floatingBar.classList.remove("visible");

  const updateDOM = () => {
    removeClasses();
  };

  if (document.startViewTransition) {
    document.startViewTransition(updateDOM);
  } else {
    updateDOM();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// --- Execução da pesquisa ---
formPesquisa?.addEventListener("submit", (event) => {
  event.preventDefault();

  const termoExibido = inputPesquisa.value.trim();
  const consulta = normalizarTexto(termoExibido);
  const todosDetails = document.querySelectorAll(".page-article details");

  removerMarcacoes();

  if (!consulta) {
    limparEResetarPesquisa();
    return;
  }

  const resultados = [];

  articles.forEach((article, articleIndex) => {
    article.querySelectorAll("details").forEach((details) => {
      const summaryEl = details.querySelector("summary");
      const summaryNorm = normalizarTexto(summaryEl?.textContent || "");
      const conteudoNorm = normalizarTexto(details.textContent || "");

      if (conteudoNorm.includes(consulta)) {
        const pontuacao = 10 + (summaryNorm.includes(consulta) ? 8 : 0);
        resultados.push({ articleIndex, details, pontuacao });
      }
    });
  });

  termEl.textContent = termoExibido;
  termEl.title = termoExibido;
  floatingBar.classList.add("visible");

  if (resultados.length === 0) {
    atualizarContador();
    return;
  }

  // Ordena por relevância apenas para escolher qual seção abrir primeiro
  resultados.sort((a, b) => b.pontuacao - a.pontuacao);
  const melhor = resultados[0];

  const updateDOM = () => {
    todosDetails.forEach((d) => (d.open = false));
    removeClasses();

    // Ativa o card e article da melhor correspondência
    sections[melhor.articleIndex]?.classList.add("active");
    articles[melhor.articleIndex]?.classList.add("active");

    // Abre os <details> correspondentes e aplica <mark> apenas na expressão exata
    resultados.forEach((r) => {
      if (r.articleIndex === melhor.articleIndex) {
        r.details.open = true;
      }
      destacarNoElemento(r.details, consulta);
    });

    // Reorganiza marcasAtuais na ordem exata do DOM (de cima para baixo)
    marcasAtuais = Array.from(document.querySelectorAll("mark.search-mark"));
  };

  const finalizarFoco = () => {
    if (marcasAtuais.length > 0) {
      focarMarca(0);
    } else {
      atualizarContador();
    }
  };

  if (document.startViewTransition) {
    const transicao = document.startViewTransition(updateDOM);
    transicao.finished.then(finalizarFoco);
  } else {
    updateDOM();
    finalizarFoco();
  }
});

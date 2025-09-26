// ================================
// pdfSwiper.js
// Cria um carrossel de páginas PDF usando Swiper (bibliotecas locais)
// ================================

// Importa PDF.js localmente (npm install pdfjs-dist)
import * as pdfjsLib from "pdfjs-dist/build/pdf";
// legacy build é mais compatível com navegadores

// Importa Swiper localmente (npm install swiper)
import Swiper from "swiper";
import "swiper/css"; // CSS básico do Swiper

// ================================
// 0. Caminho do PDF
// ================================
const pdfUrl = "/pdfs/meuArquivo.pdf"; // PDF fixo, relativo à pasta pública

// ================================
// 1. Configura worker do PDF.js
// ================================
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.js?url'; // importa como URL
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl; // agora é uma string

// ================================
// 2. Seleciona container principal
// ================================
const container = document.getElementById("pdf-container");

// ================================
// 3. Cria a estrutura base do Swiper
// ================================
const swiperEl = document.createElement("div");
swiperEl.classList.add("swiper");

const wrapperEl = document.createElement("div");
wrapperEl.classList.add("swiper-wrapper");
wrapperEl.id = "pdf-swiper-wrapper";

swiperEl.appendChild(wrapperEl);
container.appendChild(swiperEl);

// ================================
// 4. Cria barra de controlo personalizada
// ================================
const controlsEl = document.createElement("div");
controlsEl.id = "pdf-custom-controls";
controlsEl.innerHTML = `
  <button id="first-page-btn">« Primeira</button>
  <button id="prev-page-btn">‹ Anterior</button>
  <span id="page-indicator">0 / 0</span>
  <button id="next-page-btn">Próxima ›</button>
  <button id="last-page-btn">Última »</button>
`;
container.appendChild(controlsEl);

// ================================
// 5. Inicializa o Swiper
// ================================
const swiper = new Swiper(".swiper", {
    spaceBetween: 10,
    centeredSlides: true,
    pagination: false, // vamos usar nosso contador
    navigation: false, // barra customizada
    on: {
        slideChange: () => {
            updatePageIndicator(); // atualiza contador
            renderVisiblePage();   // renderiza página visível
        }
    }
});

// ================================
// 6. Variáveis globais
// ================================
let pdfDoc = null;
let totalPages = 0;

// ================================
// 7. Carrega o PDF e cria slides
// ================================
pdfjsLib.getDocument(pdfUrl).promise.then(async (pdf) => {
    pdfDoc = pdf;
    totalPages = pdf.numPages;

    // Cria um slide para cada página
    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        const slide = document.createElement("div");
        slide.classList.add("swiper-slide");

        const canvas = document.createElement("canvas");
        canvas.dataset.pageNum = pageNum; // marca a página
        slide.appendChild(canvas);

        wrapperEl.appendChild(slide);
    }

    // Atualiza o Swiper depois de inserir slides
    swiper.update();

    // Mostra a primeira página
    renderPage(1);
    updatePageIndicator();
});

// ================================
// 8. Renderiza página específica
// ================================
function renderPage(pageNum) {
    pdfDoc.getPage(pageNum).then((page) => {
        const canvas = wrapperEl.querySelector(
            `canvas[data-page-num="${pageNum}"]`
        );
        if (!canvas || canvas.dataset.rendered) return; // evita redesenhar

        // Calcula escala para caber no container
        const viewport = page.getViewport({ scale: 1 });
        const scale = Math.min(container.clientWidth / viewport.width, 1.5);
        const scaledViewport = page.getViewport({ scale });

        canvas.width = scaledViewport.width;
        canvas.height = scaledViewport.height;

        const ctx = canvas.getContext("2d");
        page.render({ canvasContext: ctx, viewport: scaledViewport });
        canvas.dataset.rendered = true;
    });
}

// ================================
// 9. Renderiza a página visível
// ================================
function renderVisiblePage() {
    const currentPage = swiper.activeIndex + 1; // Swiper começa em 0
    renderPage(currentPage);
}

// ================================
// 10. Atualiza contador
// ================================
function updatePageIndicator() {
    const indicator = document.getElementById("page-indicator");
    indicator.textContent = `${swiper.activeIndex + 1} / ${totalPages}`;
}

// ================================
// 11. Ligações da barra de controlo
// ================================
document.getElementById("first-page-btn").addEventListener("click", () => {
    swiper.slideTo(0);
});

document.getElementById("last-page-btn").addEventListener("click", () => {
    swiper.slideTo(totalPages - 1);
});

document.getElementById("prev-page-btn").addEventListener("click", () => {
    swiper.slidePrev();
});

document.getElementById("next-page-btn").addEventListener("click", () => {
    swiper.slideNext();
});

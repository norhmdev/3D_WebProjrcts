// ==============================
// pdfViewer.js
// ==============================

// Importa PDF.js
import * as pdfjsLib from 'pdfjs-dist'; // Ajuste o caminho conforme sua pasta

// Configura worker do PDF.js
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

// ==============================
// Variáveis globais do PDF
// ==============================
let pdfDoc = null; // Documento PDF carregado
let currentPage = 1; // Página atual
let totalPages = 0; // Total de páginas
const canvas = document.getElementById('pdf-canvas'); // Canvas onde renderiza PDF
const ctx = canvas.getContext('2d'); // Contexto 2D do canvas

// Botões e indicador
const prevBtn = document.getElementById('prev-page-btn');
const nextBtn = document.getElementById('next-page-btn');
const pageIndicator = document.getElementById('page-indicator');
const open3DBtn = document.getElementById('open-3d-btn');

// JSON de mapeamento PDF → GLB
let pageMapping = {}; // Objeto que vai guardar { "1": "path/to/glb1.glb", ... }

// ==============================
// Função para carregar PDF
// ==============================
export async function loadPDF(url, mappingJson) {
    pdfDoc = await pdfjsLib.getDocument(url).promise; // Carrega PDF
    totalPages = pdfDoc.numPages; // Guarda total de páginas
    currentPage = 1; // Começa na primeira página

    // Atualiza indicador
    pageIndicator.textContent = `${currentPage}/${totalPages}`;

    // Carrega JSON de mapeamento
    const res = await fetch(mappingJson);
    pageMapping = await res.json(); // Ex: { "1": "glb/model1.glb", "2": "glb/model2.glb" }

    renderPage(currentPage); // Renderiza primeira página
}

// ==============================
// Função para renderizar página
// ==============================
export async function renderPage(pageNum) {
    const page = await pdfDoc.getPage(pageNum); // Pega página
    const viewport = page.getViewport({ scale: 1.5 }); // Ajusta escala
    canvas.height = viewport.height; // Ajusta altura do canvas
    canvas.width = viewport.width;   // Ajusta largura do canvas

    const renderContext = {
        canvasContext: ctx,
        viewport: viewport
    };

    page.render(renderContext); // Renderiza no canvas

    pageIndicator.textContent = `${pageNum}/${totalPages}`; // Atualiza indicador
}

// ==============================
// Funções para navegação
// ==============================
prevBtn.addEventListener('click', () => {
    if (currentPage <= 1) return; // Não passa da primeira
    currentPage--;
    renderPage(currentPage);
});

nextBtn.addEventListener('click', () => {
    if (currentPage >= totalPages) return; // Não passa da última
    currentPage++;
    renderPage(currentPage);
});

// ==============================
// Botão para abrir modal 3D
// ==============================
open3DBtn.addEventListener('click', () => {
    const modal = document.getElementById('modal-3d'); // Pega modal
    modal.style.display = 'block'; // Mostra modal

    // Pega caminho do GLB correspondente à página atual
    const glbPath = pageMapping[currentPage];
    if (glbPath) {
        import('./glbViewer.js').then((glbModule) => {
            glbModule.loadGLB(glbPath); // Chama função do glbViewer.js
        });
    }
});

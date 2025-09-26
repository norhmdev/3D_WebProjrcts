// ==============================
// pdfViewer.js
// ==============================

// Importa a biblioteca PDF.js a partir do node_modules (Vite resolve isto automaticamente)
// Cada linha abaixo tem comentário explicando a sua função.
import * as pdfjsLib from 'pdfjs-dist/build/pdf'; // importa o motor principal do PDF.js
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker?url'; // importa o worker como URL para Vite

// Diz ao PDF.js qual arquivo worker deve usar (necessário para trabalhar no browser)
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker; // configura worker do PDF.js

// === Variáveis "globais" do módulo ===
let pdfDoc = null;            // guarda o documento PDF carregado
let currentPage = 1;          // guarda o número da página atual (1-based)
let totalPages = 0;           // guarda o total de páginas do PDF
let pageMapping = {};         // objeto que vai conter o mapping JSON (página -> caminho do GLB)
// Callbacks que serão passados por quem inicializa
let onView3DCallback = null;
let onClose3DCallback = null;

// === Elementos do DOM que usaremos ===
const canvas = document.getElementById('pdf-canvas'); // canvas onde o PDF será desenhado
const ctx = canvas ? canvas.getContext('2d') : null;  // contexto 2D do canvas (ou null se não existir)

const prevBtn = document.getElementById('prev-page-btn'); // botão "Anterior"
const nextBtn = document.getElementById('next-page-btn'); // botão "Próxima"
const pageIndicator = document.getElementById('page-indicator'); // span que mostra "x / y"
const open3DBtn = document.getElementById('open-3d-btn'); // botão que abre o modal 3D

// elementos do modal 3D (podem não existir — código trata disso)
const modal3D = document.getElementById('modal-3d');     // container do modal 3D
const glbCanvas = document.getElementById('glb-canvas'); // container onde o glbViewer injeta o canvas de three.js
const glbMessage = document.getElementById('glb-message'); // área dentro do modal para mostrar mensagens (opcional)

// ==============================
// Função: loadPDF(url, mappingJson)
// - carrega o PDF (url) e o ficheiro JSON de mapeamento (mappingJson)
// - inicia a renderização na página 1
// ==============================
export async function loadPDF(url, mappingJson) {
    // carrega o documento PDF (retorna um PDFDocumentProxy)
    pdfDoc = await pdfjsLib.getDocument(url).promise; // faz fetch do PDF e prepara o objeto

    // guarda total de páginas
    totalPages = pdfDoc.numPages; // número total de páginas do PDF

    // garante que currentPage começa em 1
    currentPage = 1; // inicializa a página atual

    // carrega o ficheiro JSON que contém o mapping (ex: { "1": "/glb/model1.glb", ... })
    try {
        const res = await fetch(mappingJson); // busca o JSON no servidor
        if (!res.ok) throw new Error('Não foi possível carregar mapping JSON'); // se fetch falhar
        pageMapping = await res.json(); // parse do JSON para um objecto JS
    } catch (err) {
        pageMapping = {}; // em caso de erro, usa mapping vazio
        console.warn('Erro ao carregar mapping JSON:', err); // log para debug
    }

    // atualiza indicador UI e renderiza primeira página
    updatePageIndicator(); // atualiza o texto "1 / N"
    await renderPage(currentPage); // renderiza página inicial
}

// ==============================
// Função: renderPage(pageNum)
// Renderiza a página indicada no canvas do PDF
// ==============================
let renderTask = null; // variável global do módulo que guarda a renderização atual (PDF.js)

export async function renderPage(pageNum) {
    // 1️⃣ Protege caso não haja documento PDF carregado
    if (!pdfDoc) return;

    // 2️⃣ Obtém a página PDF solicitada
    const page = await pdfDoc.getPage(pageNum);

    // 3️⃣ Cria viewport para a página (define escala da renderização)
    const viewport = page.getViewport({ scale: 2.0 });

    // 4️⃣ Ajusta as dimensões do canvas de acordo com a página
    if (canvas) {
        canvas.width = viewport.width;
        canvas.height = viewport.height;
    }

    // 5️⃣ Cancela renderização anterior caso ainda esteja em andamento
    // Isso evita o erro "Cannot use the same canvas during multiple render() operations"
    if (renderTask) {
        try {
            renderTask.cancel(); // cancela a renderização pendente
        } catch (e) {
            console.warn('Renderização anterior não pôde ser cancelada:', e);
        }
    }

    // 6️⃣ Inicia nova renderização e guarda referência em renderTask
    renderTask = page.render({
        canvasContext: ctx,  // contexto 2D do canvas
        viewport: viewport   // viewport calculado para a página
    });

    // 7️⃣ Aguarda a renderização terminar antes de continuar
    await renderTask.promise;

    // 8️⃣ Atualiza o indicador de página (ex.: "3 / 25")
    updatePageIndicator();
}


// ==============================
// Função: updatePageIndicator()
// - sincroniza o elemento #page-indicator com currentPage/totalPages
// ==============================
function updatePageIndicator() {
    // protege se o elemento não existir
    if (!pageIndicator) return; // sai se não tem indicador
    // escreve o texto no formato "atual / total"
    pageIndicator.textContent = `${currentPage}/${totalPages}`; // atualiza o texto
}

// ==============================
// Eventos: botões de navegação
// - prevBtn: vai para a página anterior
// - nextBtn: vai para a próxima página
// ==============================
if (prevBtn) { // só liga o evento se o botão existir no DOM
    prevBtn.addEventListener('click', async () => {
        if (currentPage <= 1) return; // não faz nada se já estiver na primeira página
        currentPage--; // decrementa o número da página
        await renderPage(currentPage); // renderiza a nova página
    });
}

if (nextBtn) { // só liga o evento se o botão existir no DOM
    nextBtn.addEventListener('click', async () => {
        if (currentPage >= totalPages) return; // não passa da última página
        currentPage++; // incrementa o número da página
        await renderPage(currentPage); // renderiza a nova página
    });
}

// ==============================
// Evento: Abrir 3D (botão)
// Evento: Abrir 3D
if (open3DBtn) {
    open3DBtn.addEventListener("click", () => {
        const glbPath = pageMapping[String(currentPage)];
        if (onView3DCallback) {
            onView3DCallback(glbPath, currentPage);
            // Agora o PDF Viewer só dispara evento
        }
    });
}
// Seleciona o botão "Fechar"
const close3DBtn = document.getElementById("close-3d-btn");

// Fecha o modal quando clicar
// Evento: Fechar 3D
if (close3DBtn) {
    close3DBtn.addEventListener("click", () => {
        // oculta modal 3D
        if (modal3D) modal3D.style.display = "none";

        // dispara callback para o 3D (unload, cleanup, etc.)
        if (onClose3DCallback) {
            onClose3DCallback();
        }
    });
}

// ==============================
// Export auxiliar (opcional):
// - permite que outros módulos peçam a página atual / total
// ==============================
export function getCurrentPage() { return currentPage; } // retorna page atual
export function getTotalPages() { return totalPages; }   // retorna total de páginas
// Função para registrar callbacks externos
export function setCallbacks({ onView3D, onClose3D }) {
    onView3DCallback = onView3D;
    onClose3DCallback = onClose3D;
}

// Retorna o GLB path para a página atual (ou undefined)
export function getGLBPathForCurrentPage() {
    return pageMapping[String(currentPage)];
}

// ==============================
// Fim de ficheiro
// ==============================

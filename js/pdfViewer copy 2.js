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
// - renderiza no canvas a página indicada
// ==============================
export async function renderPage(pageNum) {
    // protege caso não haja pdfDoc (ex.: ainda não foi carregado)
    if (!pdfDoc) return; // nada a fazer se não há documento

    // obtém a página do PDF (PDFPageProxy)
    const page = await pdfDoc.getPage(pageNum); // busca a página pedida

    // cria viewport com escala (podes ajustar 1.0 / 1.5 / 2.0 conforme qualidade desejada)
    const viewport = page.getViewport({ scale: 1.0 }); // define a escala da renderização

    // ajusta dimensões do canvas para a página
    if (canvas) {
        canvas.width = viewport.width; // largura do canvas em pixels
        canvas.height = viewport.height; // altura do canvas em pixels
    }

    // prepara o contexto de renderização com o viewport
    const renderContext = {
        canvasContext: ctx, // contexto 2D do canvas
        viewport: viewport  // viewport que define escala e transformações
    };

    // renderiza a página no canvas e espera terminar
    await page.render(renderContext).promise; // render promise (aguarda terminar)

    // atualiza o indicador visual com a página atual / total
    updatePageIndicator(); // ex.: "3 / 25"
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
// - verifica se existe mapping para a página atual
// - se existir: abre o modal e carrega o glb correspondente via glbViewer.loadGLB()
// - se não existir: mostra uma mensagem e evita mostrar o GLB anterior
// ==============================
if (open3DBtn) { // só registra se o botão existir
    open3DBtn.addEventListener('click', async () => {
        // pega o caminho do glb que corresponde à página atual (pode ser undefined)
        const glbPath = pageMapping[String(currentPage)]; // garante lookup como string

        // se existe mapping para a página atual
        if (glbPath) {
            // limpa mensagem anterior (se existir área de mensagem)
            if (glbMessage) glbMessage.textContent = ''; // remove texto anterior

            // mostra o modal (use display:flex para o CSS de exemplo)
            if (modal3D) modal3D.style.display = 'flex'; // torna o modal visível

            // garante que a área do canvas esteja visível (caso tenha sido ocultada)
            if (glbCanvas) glbCanvas.style.display = 'block';

            // carrega dinamicamente o módulo do glbViewer (evita carregamento inicial desnecessário)
            try {
                const mod = await import('./glbViewer.js'); // importa o módulo do viewer 3D
                // chama a função exportada loadGLB para carregar o arquivo
                if (mod && typeof mod.loadGLB === 'function') {
                    mod.loadGLB(glbPath); // pede ao glbViewer para carregar o glbPath
                } else {
                    // fallback: se o módulo não tem a função esperada, mostra alerta
                    alert('Erro: glbViewer.js não exporta loadGLB()');
                }
            } catch (err) {
                // em caso de erro ao importar ou carregar, mostra mensagem
                console.error('Erro ao importar/abrir glbViewer:', err); // log para debug
                if (glbMessage) {
                    glbMessage.textContent = 'Erro ao abrir visualizador 3D.'; // mensagem amigável
                } else {
                    alert('Erro ao abrir visualizador 3D. Ver consola para detalhes.');
                }
            }
        } else {
            // Se NÃO existe mapping para a página atual:
            // 1) abrimos o modal (opcional) e mostramos mensagem OR
            // 2) mostramos um alert.js simples — abaixo fazemos ambos os passos em fallback

            // Se existe área de modal, mostramos o modal e limpamos o canvas para evitar mostrar último GLB
            if (modal3D) {
                modal3D.style.display = 'flex'; // mostra o modal (para exibir mensagem)
            }

            // Se existir o container onde o glb ficava, limpamos o conteúdo DOM
            // Isso garante que o canvas/renderer anterior seja removido e não apareça como "último GLB".
            if (glbCanvas) {
                // remove filho(s) anteriores que o glbViewer possa ter criado (canvas do three.js)
                glbCanvas.innerHTML = ''; // limpa o conteúdo DOM do container do glb
                glbCanvas.style.display = 'none'; // opcional: esconde a área do canvas para destacar a mensagem
            }

            // Se existir uma área de mensagem no modal, escrevemos nela
            if (glbMessage) {
                // mostra aviso específico dentro do modal
                glbMessage.textContent = `⚠️ Não há modelo 3D para a página ${currentPage}.`;
            } else {
                // se não houver area de mensagem, usamos alert como fallback
                alert(`⚠️ Não há modelo 3D para a página ${currentPage}.`);
            }
        }
    });
}
// Seleciona o botão "Fechar"
const close3DBtn = document.getElementById("close-3d-btn");

// Fecha o modal quando clicar
close3DBtn.addEventListener("click", () => {
    modal3D.style.display = "none"; // esconde modal
    glbViewer.unload();             // descarrega cena 3D para não ficar última GLB
});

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
// ==============================
// Fim de ficheiro
// ==============================

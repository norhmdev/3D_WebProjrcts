// ==============================
// main.js - VERSÃO CORRIGIDA
// ==============================

// Importa funções do PDF Viewer
import { loadPDF, getCurrentPage } from './pdfViewer.js'; // PDF Viewer independente do 3D

// Pega elementos do DOM que vamos usar para o modal 3D
const modal3D = document.getElementById('modal-3d');     // Container do modal
const glbCanvas = document.getElementById('glb-canvas'); // Div onde o GLB será renderizado
const glbMessage = document.getElementById('glb-message'); // Área para mostrar mensagens
const open3DBtn = document.getElementById('open-3d-btn');  // Botão para abrir 3D
const close3DBtn = document.getElementById('close-3d-btn'); // Botão para fechar modal

// ==============================
// Inicializa PDF
// ==============================
async function initPDF() {
    // Caminho do PDF
    const pdfUrl = '/data/sample.pdf';

    // Caminho do JSON de mapping: página -> GLB
    const mappingJson = '/data/mapping.json';

    // Chama função do PDF Viewer (renderiza PDF)
    await loadPDF(pdfUrl, mappingJson); // PDF Viewer independente de 3D
}

// ==============================
// Função para abrir modal 3D
// ==============================
async function open3DViewer(glbPath) {
    console.log('=== ABRINDO MODAL 3D ===');
    console.log('GLB Path:', glbPath);

    // Primeiro mostra o modal
    if (modal3D) {
        modal3D.style.display = 'flex';
        modal3D.inert = false;         // libera foco interno
        close3DBtn?.focus();           // foco inicial
    }

    if (!glbPath) {
        // Se não existe caminho para GLB, mostra aviso
        console.log('Nenhum GLB encontrado para esta página');
        if (glbMessage) {
            glbMessage.textContent = `⚠️ Não há modelo 3D para a página ${getCurrentPage()}.`;
        }
        if (glbCanvas) {
            glbCanvas.style.display = 'none';
            glbCanvas.innerHTML = '';
        }
        return;
    }

    // Limpa mensagem anterior e mostra canvas
    if (glbMessage) glbMessage.textContent = '';
    if (glbCanvas) glbCanvas.style.display = 'block';

    try {
        console.log('Carregando viewer...');
        // Importa dinamicamente o módulo do GLB Viewer
        const viewer = await import('./glbViewer.js');

        // CORREÇÃO: Verifica se a função correta existe
        if (viewer && typeof viewer.loadGLB === 'function') {
            console.log('Chamando loadGLB com:', glbPath);
            viewer.loadGLB(glbPath); // Carrega o GLB no viewer
        } else {
            console.error('Função loadGLB não encontrada no viewer');
            if (glbMessage) glbMessage.textContent = 'Erro: Função loadGLB não encontrada.';
        }

    } catch (err) {
        console.error('Erro ao carregar GLB:', err);
        if (glbMessage) glbMessage.textContent = 'Erro ao abrir visualizador 3D.';
    }
}

// ==============================
// Função para fechar modal 3D
// ==============================
async function close3DViewer() {
    console.log('=== FECHANDO MODAL 3D ===');

    // Remove foco de qualquer elemento dentro do modal
    if (document.activeElement && modal3D?.contains(document.activeElement)) {
        document.activeElement.blur();
    }
    if (close3DBtn) close3DBtn.blur(); // Remove foco antes de esconder

    // Retorna foco para o botão que abriu
    if (open3DBtn) open3DBtn.focus();

    // Esconde o modal
    if (modal3D) {
        modal3D.style.display = 'none';  // esconde modal
        modal3D.inert = true;            // evita foco em filhos
    }

    // CORREÇÃO PRINCIPAL: Não destruir o viewer, apenas remover o modelo
    try {
        const viewer = await import('./glbViewer.js');
        // CORREÇÃO: Verifica a função correta e NÃO destrói o viewer
        if (viewer && typeof viewer.unloadGLB === 'function') {
            console.log('Removendo modelo GLB atual...');
            viewer.unloadGLB(); // Remove apenas o modelo, mantém o viewer
        }
    } catch (err) {
        console.warn('Aviso: Não foi possível descarregar GLB.', err);
    }

    // Limpa visualmente o container (mas não destrói o renderer)
    if (glbCanvas) {
        glbCanvas.style.display = 'none';
    }

    console.log('Modal fechado');
}

// ==============================
// NOVA FUNÇÃO: Para destruir completamente quando necessário
// ==============================
async function destroyViewer() {
    try {
        const viewer = await import('./glbViewer.js');
        if (viewer && typeof viewer.destroyGLBViewer === 'function') {
            console.log('Destruindo viewer completamente...');
            viewer.destroyGLBViewer();
        }
    } catch (err) {
        console.warn('Não foi possível destruir o viewer:', err);
    }
}

// ==============================
// Eventos de botões 3D
// ==============================
if (open3DBtn) {
    open3DBtn.addEventListener('click', async () => {
        console.log('Botão 3D clicado - Página atual:', getCurrentPage());

        try {
            // Importa a função que retorna o GLB da página atual
            const { getGLBPathForCurrentPage } = await import('./pdfViewer.js');

            // Pega o GLB correspondente à página atual
            const glbPath = getGLBPathForCurrentPage(); // retorna undefined se não houver mapping

            // Chama função de abrir modal
            await open3DViewer(glbPath);
        } catch (err) {
            console.error('Erro ao abrir viewer 3D:', err);
            alert('Erro ao abrir visualizador 3D');
        }
    });
}

if (close3DBtn) {
    close3DBtn.addEventListener('click', close3DViewer);
}

// ==============================
// Eventos globais
// ==============================

// ESC para fechar modal
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal3D && modal3D.style.display === 'flex') {
        close3DViewer();
    }
});

// Clique fora do modal para fechar
if (modal3D) {
    modal3D.addEventListener('click', (e) => {
        if (e.target === modal3D) { // Clicou no fundo, não no conteúdo
            close3DViewer();
        }
    });
}

// Limpa viewer quando a página é fechada/recarregada
window.addEventListener('beforeunload', destroyViewer);

// ==============================
// Inicialização do app
// ==============================
initPDF(); // inicia PDF Viewer

console.log('main.js carregado');

// ==============================
// Fim de main.js
// ==============================
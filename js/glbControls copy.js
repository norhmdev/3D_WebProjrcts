// glbControls.js
// Módulo responsável por criar botões redondos dentro de <div id="glb-controls"></div>
// Cada botão mostra uma imagem com um label em baixo e, ao clicar, dispara uma animação
// de GLB, aplica um destaque neon em múltiplos objetos (via applyNeonHighlightToMultiple)
// e exibe uma overlay modal com blur contendo texto. Também remove o highlight ao fechar.

// Importamos as funções de highlight (assume-se que highlight.js exporta estas funções).
// Ajuste o caminho se o seu ficheiro estiver noutra pasta (ex.: '../highlight.js').
import { applyNeonHighlightToMultiple, removeNeonHighlightAndRestore } from './highlight.js';

// Exportamos a função principal que cria os controlos.
// - buttonsJson: array com o formato confirmado (ver exemplo do user)
// - scene: THREE.Scene (usada para encontrar meshes por nome)
// - options: object com configurações opcionais
export function createGlbControls(buttonsJson, scene, options = {}) {
    // Garantimos que o elemento container existe
    const container = document.getElementById('glb-controls');
    if (!container) throw new Error('Elemento #glb-controls não encontrado no DOM');

    // Default options (pode ser extendido via parameter options)
    const cfg = Object.assign({
        buttonDiameter: '1cm', // o pedido: equivalente a 1cm
        gap: '0.5rem',
        imgSizePercent: 70, // percentagem da área do botão ocupada pela imagem
        animationClass: 'glb-btn-animate', // classe CSS para animação do botão
        overlayBlur: '6px'
    }, options);

    // Limpamos conteúdo anterior do container para evitar duplicados
    //container.innerHTML = '';

    // Injectamos estilos necessários (apenas uma vez)
    if (!document.getElementById('glb-controls-styles')) {
        const style = document.createElement('style');
        style.id = 'glb-controls-styles';
        style.textContent = `
      /* container layout */
      #glb-controls { display:flex; gap:${cfg.gap}; align-items:center; }

      /* botão circular */
      .glb-control-button {
        width: ${cfg.buttonDiameter};
        height: ${cfg.buttonDiameter};
        min-width: ${cfg.buttonDiameter};
        min-height: ${cfg.buttonDiameter};
        border-radius: 50%;
        display:flex;
        align-items:center;
        justify-content:center;
        flex-direction:column;
        background: rgba(255,255,255,0.06);
        backdrop-filter: blur(2px);
        box-shadow: 0 4px 10px rgba(0,0,0,0.4);
        cursor: pointer;
        border: 1px solid rgba(255,255,255,0.06);
        position: relative;
        padding: 0.2rem;
      }

      /* imagem dentro do botão (circular) */
      .glb-control-button .glb-btn-img {
        width: ${cfg.imgSizePercent}%;
        height: ${cfg.imgSizePercent}%;
        object-fit: contain;
        border-radius: 50%;
        pointer-events: none; /* evitar que a imagem capture o click */
      }

      /* label em baixo do botão */
      .glb-control-label { font-size: 0.7rem; margin-top: 0.25rem; text-align:center; }

      /* animação rápida de 'pulso' do botão */
      @keyframes glbBtnPulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.12); }
        100% { transform: scale(1); }
      }
      .${cfg.animationClass} { animation: glbBtnPulse 420ms ease; }

      /* overlay (cobre tudo) */
      .glb-overlay-backdrop {
        position: fixed;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(0,0,0,0.35);
        backdrop-filter: blur(${cfg.overlayBlur});
        z-index: 9999;
      }

      /* caixa central dentro da overlay */
      .glb-overlay-card {
        max-width: 90%;
        width: min(520px, 90%);
        padding: 1rem 1.25rem;
        border-radius: 12px;
        background: rgba(255,255,255,0.02);
        box-shadow: 0 10px 30px rgba(0,0,0,0.6);
        color: #fff;
        position: relative;
      }

      /* botão de fechar no canto superior direito da card */
      .glb-overlay-close {
        position: absolute;
        top: 8px;
        right: 8px;
        background: rgba(255,255,255,0.06);
        border: none;
        border-radius: 6px;
        padding: 6px 8px;
        cursor: pointer;
      }
    `;
        document.head.appendChild(style);
    }

    // Guarda referência ao highlight aplicado (se a função de highlight devolver algo)
    let lastHighlightHandle = null;

    // Função utilitária que tenta obter meshes a partir de nomes
    function getMeshesFromNames(namesArray) {
        const found = [];
        if (!Array.isArray(namesArray)) return found;
        for (const n of namesArray) {
            // procura recursivamente por nome no scene
            const obj = scene ? scene.getObjectByName(n) : null;
            if (obj) found.push(obj);
        }
        return found;
    }

    // Função para criar overlay modal com texto e capacidade de fechar
    function createOverlay(text) {
        // backdrop
        const backdrop = document.createElement('div');
        backdrop.className = 'glb-overlay-backdrop';

        // card
        const card = document.createElement('div');
        card.className = 'glb-overlay-card';
        card.tabIndex = 0; // permitir foco

        // close button
        const closeBtn = document.createElement('button');
        closeBtn.className = 'glb-overlay-close';
        closeBtn.innerText = '✕';
        closeBtn.setAttribute('aria-label', 'Fechar');

        // content text
        const p = document.createElement('div');
        p.innerText = text || '';

        // montagem
        card.appendChild(closeBtn);
        card.appendChild(p);
        backdrop.appendChild(card);
        document.body.appendChild(backdrop);

        // handler de fechar com cleanup
        function cleanup() {
            // remover overlay do DOM
            if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
            // remover highlight (usa a função exportada do highlight.js)
            try {
                // se a função exportada aceita a cena como parâmetro
                removeNeonHighlightAndRestore(scene);
                // adicional: se o highlight anterior devolveu um handle (API pessoal), tentar invocá-lo
                if (lastHighlightHandle && typeof lastHighlightHandle.dispose === 'function') {
                    try { lastHighlightHandle.dispose(); } catch (e) { /* ignore */ }
                }
            } catch (err) {
                // se a função não existir ou falhar, não interrompemos o fluxo
                console.warn('Remoção do highlight falhou:', err);
            }

            // remover listeners de teclado
            window.removeEventListener('keydown', onKeyDown);
        }

        // close ao clicar no botão
        closeBtn.addEventListener('click', cleanup);

        // fechar ao clicar fora do card
        backdrop.addEventListener('click', (ev) => {
            if (ev.target === backdrop) cleanup();
        });

        // fechar com Esc
        function onKeyDown(e) { if (e.key === 'Escape') cleanup(); }
        window.addEventListener('keydown', onKeyDown);

        // devolve a função cleanup caso quem chamou queira usá-la
        return cleanup;
    }

    // Para cada item do JSON, criamos um botão
    for (const item of buttonsJson) {
        // item.id, item.image, item.label, item.targets, item.animationClip, item.overlayText

        // wrapper do botão + label
        const wrapper = document.createElement('div');
        wrapper.style.display = 'flex';
        wrapper.style.flexDirection = 'column';
        wrapper.style.alignItems = 'center';

        // botão circular em si
        const btn = document.createElement('button');
        btn.className = 'glb-control-button';
        btn.type = 'button';
        btn.setAttribute('data-glb-id', item.id || '');
        btn.setAttribute('aria-label', item.label || item.id || 'control');

        // imagem (pode ser <img> ou background) - usamos <img>
        const img = document.createElement('img');
        img.className = 'glb-btn-img';
        img.src = item.image || '';
        img.alt = item.label || '';

        // label de texto em baixo do botão
        const lbl = document.createElement('div');
        lbl.className = 'glb-control-label';
        lbl.innerText = item.label || '';

        // anexar imagem ao botão e label ao wrapper
        btn.appendChild(img);
        wrapper.appendChild(btn);
        wrapper.appendChild(lbl);

        // click handler do botão
        btn.addEventListener('click', async (ev) => {
            ev.preventDefault();

            // animação visual do botão (pulso)
            btn.classList.remove(cfg.animationClass);
            // forçar reflow para reiniciar animação se já estiver em curso
            void btn.offsetWidth;
            btn.classList.add(cfg.animationClass);

            // 1) disparar evento para tocar clip de animação do GLB
            if (item.animationClip) {
                // Disparamos um CustomEvent "playGlbAnimation" que o glbViewer.js pode ouvir
                const evt = new CustomEvent('playGlbAnimation', { detail: { clipName: item.animationClip } });
                window.dispatchEvent(evt);
            }

            // 2) aplicar highlight neon aos objetos indicados
            const meshes = getMeshesFromNames(item.targets || []);
            try {
                // Guardamos o retorno caso a função devolva um handle para cleanup
                lastHighlightHandle = applyNeonHighlightToMultiple(meshes);
            } catch (err) {
                console.error('Falha a aplicar highlight:', err);
            }

            // 3) criar overlay com o texto associado
            createOverlay(item.overlayText || '');
        });

        // anexar ao container
        container.appendChild(wrapper);
    }

    // função para destruir todos os controlos criados (útil em SPA)
    function destroy() {
        // limpar container
        container.innerHTML = '';
        // tentar remover highlight
        try { removeNeonHighlightAndRestore(scene); } catch (e) { /* ignore */ }
    }

    // devolvemos um objeto com referências/ops para o exterior
    return { destroy };
}

// Nota:
// - O módulo assume que "highlight.js" exporta:
//     export function applyNeonHighlightToMultiple(meshes) { ... }
//     export function removeNeonHighlightAndRestore(scene) { ... }
// - O módulo dispara um event global 'playGlbAnimation' com { clipName } — o seu glbViewer.js
//   deve escutar esse evento e tocar o clip apropriado.
// - Chame assim (exemplo):
//    import { createGlbControls } from '/js/glbControls.js';
//    const controls = createGlbControls(buttonsJson, scene);
//    // mais tarde: controls.destroy();

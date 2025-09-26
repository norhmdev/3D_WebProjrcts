// glbControls.js
// Módulo responsável por criar botões redondos em <div id="glb-controls"></div>.
// Versão corrigida: aumenta a robustez no disparo da animação do GLB e garante
// que applyNeonHighlightToMultiple receba argumentos flexíveis (por exemplo, meshes e scene).

// Importamos funções do highlight (supondo que highlight.js exporta estas funções).
import { applyNeonHighlightToMultiple, removeNeonHighlightAndRestore } from './highlight.js';

// Exporta a função principal que cria os controlos.
export function createGlbControls(buttonsJson, scene, options = {}) {
    // obtém o container DOM onde os controlos serão inseridos
    const container = document.getElementById('glb-controls');
    if (!container) throw new Error('Elemento #glb-controls não encontrado no DOM');

    // opções default - podem ser sobrescritas via parâmetro `options`
    const cfg = Object.assign({
        buttonDiameter: '1cm', // medidas solicitadas
        gap: '0.5rem',
        imgSizePercent: 100,
        animationClass: 'glb-btn-animate'
    }, options);

    // limpa o container para evitar duplicações
   // container.innerHTML = '';

    // injeta estilos (apenas uma vez)
    if (!document.getElementById('glb-controls-styles')) {
        const style = document.createElement('style');
        style.id = 'glb-controls-styles';
        style.textContent = `
      #glb-controls { display:flex; gap:${cfg.gap}; align-items:center; }
      .glb-control-button { width: ${cfg.buttonDiameter}; height: ${cfg.buttonDiameter}; min-width: ${cfg.buttonDiameter}; min-height: ${cfg.buttonDiameter}; border-radius: 50%; display:flex; align-items:center; justify-content:center; flex-direction:column; background: rgba(255,255,255,0.06); backdrop-filter: blur(2px); box-shadow: 0 4px 10px rgba(0,0,0,0.4); cursor: pointer; border: 1px solid rgba(255,255,255,0.06); position: relative; padding: 0.0rem; }
      .glb-control-button .glb-btn-img { width: ${cfg.imgSizePercent}%; height: ${cfg.imgSizePercent}%; object-fit: contain; border-radius: 50%; pointer-events: none; }
      .glb-control-label { font-size: 0.7rem; margin-top: 0.25rem; text-align:center; }
      @keyframes glbBtnPulse { 0% { transform: scale(1); } 50% { transform: scale(1.12); } 100% { transform: scale(1); } }
      .${cfg.animationClass} { animation: glbBtnPulse 420ms ease; }
    `;
        document.head.appendChild(style);
    }

    // handle do último highlight aplicado (se a API do highlight devolver um 'handle')
    let lastHighlightHandle = null;

    // Função utilitária para buscar meshes da cena que contenham certos nomes
    // Primeiro tenta pelo nome do objeto, se não achar tenta em userData.name
    function getMeshesFromNames(namesArray) {
        const found = [];

        // Verifica se o parâmetro é um array válido e se a cena existe
        if (!Array.isArray(namesArray) || !scene) return found;

        // Converte todos os nomes procurados para minúsculas para comparação
        const lowerCaseNames = namesArray.map(name => name.toLowerCase());

        // Primeiro: buscar por nome do objeto (child.name)
        scene.traverse((child) => {
            if (!child.isMesh) return;

            const childName = child.name?.toLowerCase() || "";

            for (const namePart of lowerCaseNames) {
                if (childName.includes(namePart)) {
                    found.push(child);
                    break;
                }
            }
        });

        // Se nada foi encontrado, tenta buscar em userData.name
        if (found.length === 0) {
            scene.traverse((child) => {
                if (!child.isMesh) return;

                const userDataName = child.userData?.name?.toLowerCase() || "";

                for (const namePart of lowerCaseNames) {
                    if (userDataName.includes(namePart)) {
                        found.push(child);
                        break;
                    }
                }
            });
        }

        // Remove duplicatas e retorna o array
        return [...new Set(found)];
    }




    // cria os botões a partir do JSON
    for (const item of buttonsJson) {
        // wrapper para permitir label embaixo do botão
        const wrapper = document.createElement('div');
        wrapper.style.display = 'flex';
        wrapper.style.flexDirection = 'column';
        wrapper.style.alignItems = 'center';

        // elemento botão
        const btn = document.createElement('button');
        btn.className = 'glb-control-button';
        btn.type = 'button';
        btn.setAttribute('data-glb-id', item.id || '');
        btn.setAttribute('aria-label', item.label || item.id || 'control');

        // imagem dentro do botão (pode ser trocada para background-image se preferir)
        const img = document.createElement('img');
        img.className = 'glb-btn-img';
        img.src = item.image || '';
        img.alt = item.label || '';

        // label em baixo (não faz parte do botão clicável para manter layout claro)
        const lbl = document.createElement('div');
        lbl.className = 'glb-control-label';
        lbl.innerText = item.label || '';

        // montar estrutura
        btn.appendChild(img);
        wrapper.appendChild(btn);
        wrapper.appendChild(lbl);

        // click handler do botão
        btn.addEventListener('click', async (ev) => {
            // previne comportamento padrão
            ev.preventDefault();

            // animação visual do botão (pulso) - reinicia sempre que clicado
            btn.classList.remove(cfg.animationClass);
            void btn.offsetWidth; // forçar reflow para reiniciar a animação
            btn.classList.add(cfg.animationClass);

            // obtém os objetos alvo pelos nomes fornecidos
            const meshes = getMeshesFromNames(item.targets || []);
            if (meshes.length === 0) console.warn(`Nenhum mesh encontrado para targets: ${JSON.stringify(item.targets)}`);

            // === 1) Disparo da animação do GLB (várias estratégias para aumentar compatibilidade) ===
            if (item.animationClip) {
                // detalhe do evento que pode ser usado pelo glbViewer
                const detail = { clipName: item.animationClip, id: item.id, source: 'glbControls' };

                // primeiro: tenta chamar uma função global se existir (por compatibilidade)
                if (typeof window.playGlbAnimation === 'function') {
                    try {
                        // chama a função global esperada por alguns viewers
                        window.playGlbAnimation(item.animationClip);
                        console.log('Chamado window.playGlbAnimation(', item.animationClip, ')');
                    } catch (err) {
                        console.warn('window.playGlbAnimation falhou:', err);
                    }
                }

                // segundo: dispara eventos CustomEvent legíveis por listeners (glbViewer pode ouvir)
                try {
                    window.dispatchEvent(new CustomEvent('playGlbAnimation', { detail }));
                    window.dispatchEvent(new CustomEvent('glbControls:playGlbAnimation', { detail }));
                    console.log('Eventos de animação disparados:', detail);
                } catch (err) {
                    console.warn('Falha ao dispatchar eventos de animação:', err);
                }
            }

            // === 2) Aplicar highlight neon ===
            try {
                // flexibiliza os argumentos que vamos passar para applyNeonHighlightToMultiple
                let argsToPass;

                // se o JSON do botão trouxer explicitamente highlightArgs (array), usamos isso
                // com placeholders convenientes: '$meshes' -> meshes, '$scene' -> scene
                if (Array.isArray(item.highlightArgs)) {
                    argsToPass = item.highlightArgs.map(a => {
                        if (a === '$meshes') return meshes;
                        if (a === '$scene') return scene;
                        return a; // valor literal
                    });
                } else {
                    // caso não tenha sido especificado, tentamos adivinhar com base na aridade
                    // de applyNeonHighlightToMultiple (se declarar 2+ params, passamos [meshes, scene])
                    if (typeof applyNeonHighlightToMultiple === 'function' && applyNeonHighlightToMultiple.length >= 2) {
                        argsToPass = [meshes, scene, true];
                    } else {
                        // fallback simples: só passamos a lista de meshes
                        argsToPass = [meshes];
                    }
                }

                // antes de aplicar novo highlight, podemos remover highlight anterior (se necessário)
                try { removeNeonHighlightAndRestore(scene); } catch (e) { /* ignore erros silenciosamente */ }

                // chama a função de highlight com os argumentos resolvidos
                const handle = applyNeonHighlightToMultiple(...argsToPass);

                // guarda handle caso seja necessário (API do highlight pode devolver um objeto para cleanup)
                lastHighlightHandle = handle || null;

                // log para debug — útil para confirmar o que foi passado
                console.log('applyNeonHighlightToMultiple chamado com:', argsToPass, '-> handle:', handle);
            } catch (err) {
                console.error('Falha a aplicar highlight:', err);
            }

            // Sobre a overlay: nesta versão a overlay está desativada por enquanto,
            // conforme pedido anterior. Quando quiser, reativamos e ajustamos o comportamento.
        });

        // adiciona o wrapper ao container
        container.appendChild(wrapper);
    }

    // função pública para limpar/destroir controls e remover highlights
    function destroy() {
        container.innerHTML = '';
        try { removeNeonHighlightAndRestore(scene); } catch (e) { /* ignore */ }
    }

    // devolve API mínima
    return { destroy };
}

// Fim do ficheiro. Comentários linha-a-linha adicionados para facilitar leitura.

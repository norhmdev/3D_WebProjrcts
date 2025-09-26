// glbControls.js
// Módulo responsável por criar botões redondos em <div id="glb-controls"></div>.
// Versão corrigida: aumenta a robustez no disparo da animação do GLB e garante
// que applyHighlightToMultiple receba argumentos flexíveis (por exemplo, meshes e scene).

// Importamos funções do highlight (supondo que highlight.js exporta estas funções).
import { applyHighlightToMultiple, removeHighlightAndRestore } from './highlight.js';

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
/* 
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
                if (childName===(namePart)) {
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
                    if (userDataName===(namePart)) {
                        found.push(child);
                        break;
                    }
                }
            });
        }

        // Remove duplicatas e retorna o array
        return [...new Set(found)];
    } */


    function getMeshesFromNames(namesArray) {
        const found = []; // Array que vai armazenar os meshes encontrados

        // Verifica se namesArray é um array válido e se a variável global 'scene' existe
        if (!Array.isArray(namesArray) || !scene) return found;

        // Função auxiliar para normalizar os nomes:
        // 1. Garante que o valor seja string
        // 2. Divide no '||' e pega só a parte antes
        // 3. Remove espaços em branco extras com trim()
        // 4. Converte para lowercase para comparação case-insensitive
        function normalizeName(name) {
            if (typeof name !== 'string') return ''; // Se não for string, retorna string vazia
            return name.split('||')[0].trim().toLowerCase();
        }

        // Aplica a normalização em todos os nomes do array para comparação uniforme
        const normalizedNames = namesArray.map(normalizeName);

        // Percorre toda a cena, visitando cada objeto filho
        scene.traverse((child) => {
            // Ignora objetos que não são meshes
           // if (!child.isMesh) return;

            // Normaliza o nome do objeto atual para comparar
            const childName = normalizeName(child.name);

            // Para cada nome buscado, compara com o nome do objeto
            for (const targetName of normalizedNames) {
                // Se encontrar correspondência exata, adiciona o mesh encontrado
                if (childName === targetName) {
                    found.push(child);
                    break; // Sai do loop de nomes pois já encontrou correspondência
                }
            }
        });

        // Se não encontrou nenhum mesh pelo nome do objeto, tenta pelo userData.name
        if (found.length === 0) {
            scene.traverse((child) => {
                // Ignora objetos que não são meshes
                if (!child.isMesh) return;

                // Normaliza o nome dentro de userData.name (se existir)
                const userDataName = normalizeName(child.userData?.name);

                // Compara os nomes normalizados
                for (const targetName of normalizedNames) {
                    if (userDataName === targetName) {
                        found.push(child);
                        break; // Sai do loop de nomes ao encontrar correspondência
                    }
                }
            });
        }

        // Remove possíveis duplicatas do array e retorna o resultado final
        console.log("os reultados da busca :", ...new Set(found))
        console.log("os resultados da busca: " + [...new Set(found)].map(mesh => mesh.name).join(", "));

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
        // ==========================================
        // Criação da div #details dentro do glb-controls
        // ==========================================

        // tenta obter o container do canvas
        const controlsContainer = document.getElementById('glb-controls');

        // cria a div apenas se existir o container e se ainda não foi criada
        let detailsDiv = null;
        if (controlsContainer && !document.getElementById('details')) {
            // cria o elemento
            detailsDiv = document.createElement('div');
            detailsDiv.id = 'details'; // define o id
            detailsDiv.style.position = 'absolute'; // posição absoluta dentro do canvas
            detailsDiv.style.bottom = '5rem'; // canto inferior
            detailsDiv.style.right = '1rem';  // canto direito
            detailsDiv.style.background = 'rgba(15, 15, 15, 0.2)'; // fundo transparente
            detailsDiv.style.border='solid'
            detailsDiv.style.backdropFilter = 'blur(6px)'; // efeito blur
            detailsDiv.style.borderRadius = '0.5rem'; // cantos arredondados
            detailsDiv.style.padding = '0.5rem 1rem'; // espaçamento interno
            detailsDiv.style.fontSize = '0.8rem'; // tamanho do texto
            detailsDiv.style.color = '#000000ff'; // texto branco
            detailsDiv.style.maxWidth = '250px'; // largura máxima
            detailsDiv.style.display = 'none'; // começa escondida

            // garante que o container seja relativo para posicionar a div
            if (getComputedStyle(controlsContainer).position === 'static') {
                controlsContainer.style.position = 'relative';
            }

            // insere a div dentro do canvas
            controlsContainer.appendChild(detailsDiv);
        } else {
            // se já existir, apenas recupera referência
            detailsDiv = document.getElementById('details');
        }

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
                // ==================== TOCAR ANIMAÇÃO DIRETO NO MIXER ====================
                // Pega o mixer passado via opções, se existir
                const mixer = options.mixer; // 'options' é o terceiro parâmetro da função createGlbControls

                // Verifica se há clip definido no JSON do botão e se o mixer existe
                if (item.animationClip && mixer) {
                    // Tenta encontrar o AnimationClip no mixer pelo nome
                    const clip = mixer._clips?.find(c => c.name === item.animationClip);

                    if (clip) {
                        // Cria a ação da animação a partir do clip
                        const action = mixer.clipAction(clip);

                        action.reset(); // começa do início
                        action.setLoop(THREE.LoopOnce); // toca apenas uma vez
                        action.clampWhenFinished = true; // mantém o último frame após terminar
                        action.play(); // inicia a animação

                        console.log('Animação executada via mixer:', item.animationClip);
                    } else {
                        console.warn('Clip não encontrado no mixer:', item.animationClip);
                    }
                }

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
                // === BLOCO DE ANIMAÇÃO DO GLB (usando mixer do modelo) ===
                try {
                    // 1️⃣ Tenta usar mixer global do glbViewer.js ou armazenado em userData
                    let mixer = window.animationMixer || scene.userData._mixer;
                    let clips = scene.userData._clips;

                    /* // 2️⃣ Se mixer ainda não existir (por exemplo, botão clicado antes do GLB carregar)
                    if (!mixer) {
                        if (currentGLBRoot) { // se o modelo já existe
                            mixer = new THREE.AnimationMixer(currentGLBRoot); // cria mixer para o root
                            clips = currentGLBRoot.animations || [];           // pega clips do root

                            // salva no scene.userData para próximos cliques
                            scene.userData._mixer = mixer;
                            scene.userData._clips = clips;

                            console.log('Mixer e clips criados dinamicamente no click do botão.');
                        } else {
                            console.warn('Modelo ainda não carregado, animação não pode rodar.');
                        }
                    } */

                    // 3️⃣ Se houver mixer e clips, toca a animação correspondente
                    if (mixer && clips && clips.length) {
                        const clip = clips.find(c => c.name === item.animationClip); // busca clip pelo nome
                        if (clip) {
                            const action = mixer.clipAction(clip); // cria action
                            action.reset();                         // começa do início
                            action.setLoop(THREE.LoopOnce);         // toca uma vez
                            action.clampWhenFinished = true;        // mantém frame final
                            action.play();                           // inicia animação
                            console.log('Animação iniciada:', clip.name);
                        } else {
                            console.warn('Clip não encontrado para este botão:', item.animationClip);
                        }
                    }
                } catch (err) {
                    console.error('Erro ao tocar animação do botão:', err);
                }

            }

            // === 2) Aplicar highlight  ===
            try {
                // flexibiliza os argumentos que vamos passar para applyHighlightToMultiple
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
                    // de applyHighlightToMultiple (se declarar 2+ params, passamos [meshes, scene])
                    if (typeof applyHighlightToMultiple === 'function' && applyHighlightToMultiple.length >= 2) {
                        argsToPass = [meshes, scene, true];
                    } else {
                        // fallback simples: só passamos a lista de meshes
                        argsToPass = [meshes];
                    }
                }
                // === 3) Atualizar overlay de detalhes ===
                if (detailsDiv) {
                    if (item.overlayText) {
                        // se existir texto, mostra a div e atualiza conteúdo
                        detailsDiv.innerText = item.overlayText;
                        detailsDiv.style.display = 'block';
                    } else {
                        // se não tiver texto, esconde a div
                        detailsDiv.style.display = 'none';
                        detailsDiv.innerText = '';
                    }
                }

                // antes de aplicar novo highlight, podemos remover highlight anterior (se necessário)
                try { removeHighlightAndRestore(scene); } catch (e) { /* ignore erros silenciosamente */ }

                // chama a função de highlight com os argumentos resolvidos
                const handle = applyHighlightToMultiple(...argsToPass);

                // guarda handle caso seja necessário (API do highlight pode devolver um objeto para cleanup)
                lastHighlightHandle = handle || null;

                // log para debug — útil para confirmar o que foi passado
                console.log('applyHighlightToMultiple chamado com:', argsToPass, '-> handle:', handle);
            } catch (err) {
                console.error('Falha a aplicar highlight:', err);
            }

            // Sobre a overlay: nesta versão a overlay está desativada por enquanto,
            // conforme pedido anterior. Quando quiser, reativamos e ajustamos o comportamento.
        });

        // adiciona o wrapper ao container
        container.appendChild(wrapper);
    }

    // função pública para limpar/destroir controls e remover highlight
    function destroy() {
        container.innerHTML = '';
        try { removeHighlightAndRestore(scene); } catch (e) { /* ignore */ }
    }

    // devolve API mínima
    return { destroy };
}

// Fim do ficheiro. Comentários linha-a-linha adicionados para facilitar leitura.

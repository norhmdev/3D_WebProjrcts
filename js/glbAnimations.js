// ===============================
// glbAnimations.js
// ===============================

// Importa Three.js, necessário para o LoopOnce
import * as THREE from 'three';

// Variável que guarda a ação de animação atual (para parar antes de iniciar outra)
let currentAction = null;

// Guarda o mixer atual (para referência futura ou controle externo)
let currentMixer = null;

/**
 * Cria botões dinamicamente para cada animação disponível no modelo GLB.
 *
 * @param {Array} animations - Lista de AnimationClips do modelo
 * @param {THREE.AnimationMixer} mixer - Mixer usado para tocar as animações
 * @param {HTMLElement} controlsContainer - Elemento DOM onde os botões serão inseridos
 */
export function setupAnimationControls(animations, mixer, controlsContainer) {
    // Limpa o conteúdo anterior do painel de controles
    console.log('Antes da limpeza:', controlsContainer.children.length);
    controlsContainer.innerHTML = '';
    console.log('Depois da limpeza:', controlsContainer.children.length);

    // ⚠️ Para animação anterior, se houver
    if (currentAction) {
        currentAction.stop();
        currentAction = null;
    }
    // Guarda o mixer atual (pode ser usado para controle futuro)
    currentMixer = mixer;

    // Caso não haja animações no modelo
    if (!animations || animations.length === 0) {
        // Cria e exibe uma mensagem simples
        const msg = document.createElement('div');
        msg.textContent = '⚠️ Este modelo não possui animações.';
        msg.style.color = 'white'; // cor da fonte
        msg.style.textAlign = 'center'; // centraliza
        controlsContainer.appendChild(msg); // adiciona ao painel
        return; // nada mais a fazer
    }

    // Para cada animação no array...
    animations.forEach((clip) => {
        // Cria um botão
        const btn = document.createElement('button');

        // Define o texto do botão como o nome da animação
        btn.textContent = clip.name;

        // Adiciona uma classe para facilitar o estilo CSS
        btn.classList.add('glb-anim-btn');

        // Salva o nome da animação como atributo data-*
        btn.setAttribute('data-clip-name', clip.name);

        // Adiciona um evento de clique ao botão
        btn.addEventListener('click', () => {
            // Quando clicado, toca a animação correspondente
            playAnimation(clip, mixer, btn, controlsContainer);
        });

        // Adiciona o botão ao container de controles
        controlsContainer.appendChild(btn);
    });
}

/**
 * Toca uma animação específica, interrompendo a anterior.
 *
 * @param {THREE.AnimationClip} clip - A animação a ser tocada
 * @param {THREE.AnimationMixer} mixer - O mixer para controlar a animação
 * @param {HTMLElement} clickedBtn - O botão que foi clicado
 * @param {HTMLElement} controlsContainer - O container com os botões
 */
function playAnimation(clip, mixer, clickedBtn, controlsContainer) {
    // Se já houver uma animação tocando, para ela
    if (currentAction) {
        currentAction.stop(); // interrompe
        currentAction = null; // reseta
    }

    // Cria uma nova ação a partir do AnimationClip
    const action = mixer.clipAction(clip);

    action.reset(); // começa do início da animação

    action.setLoop(THREE.LoopOnce); // toca apenas uma vez

    action.clampWhenFinished = true; // mantém o último frame após terminar

    action.play(); // inicia a animação

    // Atualiza o controle da animação atual
    currentAction = action;

    // Marca visualmente qual botão está ativo
    const allButtons = controlsContainer.querySelectorAll('button');

    // Remove a classe 'active' de todos os botões
    allButtons.forEach((btn) => btn.classList.remove('active'));

    // Adiciona a classe 'active' ao botão clicado
    clickedBtn.classList.add('active');
}

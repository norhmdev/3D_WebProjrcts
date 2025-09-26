// ==============================
// glbViewer.js - VERSÃO CORRIGIDA
// ==============================

// Importa Three.js
import * as THREE from 'three';
// Importa GLTFLoader para carregar arquivos .glb/.gltf
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
// Importa controles de órbita para manipular a câmera
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
// Importa DRACOLoader para modelos compactados com DRACO
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { setupAnimationControls } from './glbAnimations.js'; //importa a funcao de criar botaões de controlar o modelo glb
import { setupClickHighlight} from './clickHighlight.js'; //para destacacar objeto clickado
import { removeNeonHighlightAndRestore } from './highlight.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'; // ambiente para test
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';//para carregar ambiente
import { ARButton } from 'three/examples/jsm/webxr/ARButton.js';// para AR
import { createGlbControls } from '/js/glbControls.js';//funcao para adicionar os botoes das especificacaoes
// Variáveis globais do viewer 3D
let scene, camera, renderer, controls; // Cena, câmera, renderizador e controles
let currentGLBRoot = null; // Armazena o root do modelo carregado
let animationId = null; // CORREÇÃO: Controla o loop de animação
let animationMixer = null; // Armazena o mixer de animações atual
// Variável para guardar o fundo original da cena
let originalBackground = null;
// Declare o clock para controlar o tempo entre frames (delta time)
const clock = new THREE.Clock();
let removeClickHighlight = null; // Para armazenar o "remover evento de clique"

// ==============================
// Inicializa o viewer 3D
// ==============================
function initGLBViewer() {
    const glbContainer = document.getElementById('glb-canvas'); // Pega a div que vai conter o canvas
    if (!glbContainer) {
        console.error('Container #glb-canvas não encontrado!');
        return;
    }

    // CORREÇÃO 1: Verifica se já existe um viewer funcional
    if (scene && camera && renderer && controls && renderer.domElement.parentNode) {
        // Se tudo já existe e está funcionando, não recria
        console.log('Viewer já existe e está funcional');
        return;
    }

    console.log('Inicializando GLB Viewer...');
    console.log('Tamanho do container:', glbContainer.clientWidth, 'x', glbContainer.clientHeight);

    // CORREÇÃO 2: Limpa recursos antigos se existirem
    cleanupViewer();

    // Limpa o container para criar novo canvas
    glbContainer.innerHTML = '';

    // Verifica se container tem tamanho
    if (glbContainer.clientWidth === 0 || glbContainer.clientHeight === 0) {
        console.warn('Container tem tamanho zero! Usando tamanho padrão.');
        glbContainer.style.width = '800px';
        glbContainer.style.height = '600px';
    }

    // Cria a cena 3D
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff); // Fundo escuro

    // Cria a câmera perspectiva
    camera = new THREE.PerspectiveCamera(
       45, // FOV
        glbContainer.clientWidth / glbContainer.clientHeight, // Aspect ratio
        0.01, // Near
        100 // Far
    );
    camera.position.set(0, 1.5, 3); // Posiciona a câmera

    // Cria o renderizador WebGL com antialiasing
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.xr.enabled = true;
    // Obtém a referência para a div que vai conter os controles (botões, AR, etc)
    const controlsContainer = document.getElementById('glb-controls');

   

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.8; // mais escuro, cores mais equilibradas

    /* const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture; */
    renderer.setSize(glbContainer.clientWidth, glbContainer.clientHeight); // Define tamanho
    renderer.setPixelRatio(window.devicePixelRatio); // Para telas de alta resolução
    renderer.outputEncoding = THREE.sRGBEncoding;

    glbContainer.appendChild(renderer.domElement); // Adiciona o canvas ao DOM
    // ========================================
    // Aqui: cria ambiente RoomEnvironment
    // ========================================
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader(); // pré-compila shader

    const roomEnv = new RoomEnvironment();
    scene.environment = pmremGenerator.fromScene(roomEnv).texture;

    // Opcional: definir como fundo também
    //scene.background = scene.environment;
    console.log('Canvas criado:', renderer.domElement.width, 'x', renderer.domElement.height);
    // ---------------------------
    // Aqui: carregar a HDRI EXR e aplicar no scene.environment
   // console.log('Tentando carregar EXR...');
   /*  const loader = new EXRLoader();
    loader.load(
        '/environment/',
        function (texture) {
            console.log('EXR texture carregada:', texture);
            texture.mapping = THREE.EquirectangularReflectionMapping;

            const pmremGenerator = new THREE.PMREMGenerator(renderer);
            pmremGenerator.compileEquirectangularShader();

            const envMap = pmremGenerator.fromEquirectangular(texture).texture;
            scene.environment = envMap;
            
            scene.background = envMap; // para testar o fundo

            texture.dispose();
            pmremGenerator.dispose();

            renderer.render(scene, camera);
        },
        undefined,
        function (err) {
            console.error('Erro ao carregar EXR:', err);
        }
        
    ); */

   

    // Quando a sessão XR (AR/VR) iniciar
    renderer.xr.addEventListener('sessionstart', () => {
        // Salva o fundo atual da cena (normalmente o environment map)
        originalBackground = scene.background;
        // Posiciona o modelo na frente da câmera no início da sessão AR
        if (currentGLBRoot) {
            // Coloca o modelo 1 metro na frente da câmera AR
            currentGLBRoot.position.set(0, 0, 0);
        }
        // Remove o fundo da cena para deixar transparente no modo AR
        // Isso permite que o vídeo da câmera real fique visível
        scene.background = null;

        console.log('Entrou em AR/VR: fundo removido para transparência');
    });

    // Quando a sessão XR terminar (sair do AR/VR)
    renderer.xr.addEventListener('sessionend', () => {
        // Restaura o fundo original da cena após sair do AR
        scene.background = originalBackground;

        console.log('Saiu do AR/VR: fundo restaurado');
    });

    // ---------------------------
    // Cria controles de órbita
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; // Suaviza movimento
    controls.dampingFactor = 0.1; // Fator de suavização
    controls.update(); // Atualiza controles

   /*  // Luz hemisférica (iluminação geral)
    const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.5);
    hemi.position.set(0, 20, 0); // Posição da luz
    scene.add(hemi); // Adiciona à cena

    // Luz direcional (sombra e destaque)
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.5);
    dirLight.position.set(5, 10, 7.5); // Posição da luz
    scene.add(dirLight); // Adiciona à cena

    // Adiciona uma luz pontual extra para melhor iluminação
    const pointLight = new THREE.PointLight(0xffffff, 0.5, 100);
    pointLight.position.set(0, 10, 0);
    scene.add(pointLight); */

     // 🔧 Iluminação melhorada
        const hemiLight = new THREE.HemisphereLight(0xffffff, 0x888888, 0.2);
        scene.add(hemiLight); 
    
       const dirLight = new THREE.DirectionalLight(0xffffff, 0.2);
        dirLight.position.set(5, 10, 7.5);
        scene.add(dirLight); 
    
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
        scene.add(ambientLight); 
    
        const pointLight = new THREE.PointLight(0xffffff, 0.2, 100);
        pointLight.position.set(2, 5, 3);
    scene.add(pointLight);
    


    console.log('Viewer inicializado com sucesso');
    //animate(); // Inicia loop de animação (sem ar)
    // Substitui o loop de animação tradicional pelo loop do WebXR, necessário para AR/VR funcionar corretamente
    renderer.setAnimationLoop(() => {
        // Atualiza os controles da câmera (OrbitControls) para suavizar o movimento, se estiverem ativos
        if (controls) controls.update();

        // Atualiza o mixer de animações, fazendo as animações do modelo avançarem no tempo
        if (animationMixer) {
            const delta = clock.getDelta(); // Obtém o tempo decorrido desde o último frame
            animationMixer.update(delta);   // Atualiza o mixer com esse delta de tempo
        }

        // Renderiza a cena com a câmera atualizada, mostrando tudo na tela
        renderer.render(scene, camera);
    });

    // ==============================
    // Resize automático do canvas
    // ==============================
    window.addEventListener('resize', onWindowResize);
}

// ==============================
// CORREÇÃO 3: Nova função para limpeza completa
// ==============================
function cleanupViewer() {
    // Para o loop de animação
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }

    // Remove modelo atual
    if (currentGLBRoot && scene) {
        scene.remove(currentGLBRoot);
        disposeGLB(currentGLBRoot);
        currentGLBRoot = null;
    }

    // Limpa controles
    if (controls) {
        controls.dispose();
        controls = null;
    }

    // Limpa renderer
    if (renderer) {
        renderer.renderLists.dispose();
        renderer.dispose();
        renderer = null;
    }

    // Limpa referências
    scene = null;
    camera = null;
}

// ==============================
// Loop de animação
// ==============================
function animate() {
    // CORREÇÃO: Para o loop anterior se existir
    if (animationId) {
        cancelAnimationFrame(animationId);
    }

    // CORREÇÃO 4: Verifica se tudo ainda existe antes de renderizar
    if (!renderer || !scene || !camera) {
        console.log('Parando loop de animação - recursos não existem');
        animationId = null;
        return;
    }

    animationId = requestAnimationFrame(animate); // Chama recursivamente e guarda o ID

    if (controls) {
        controls.update(); // Atualiza controles (necessário para damping)
    }
    // Atualiza o mixer para avançar a animação no tempo
    if (animationMixer) {
        const delta = clock.getDelta(); // Obtém o tempo desde o último frame
        animationMixer.update(delta);   // Atualiza o mixer com o delta de tempo
    }
    renderer.render(scene, camera); // Renderiza a cena
}

// ==============================
// Carrega um arquivo GLB
// ==============================
export function loadGLB(path) {
    if (!path) return;

    // CORREÇÃO 5: Sempre inicializa antes de carregar (mas não destrói se já existir)
    initGLBViewer();

    // PROBLEMA ENCONTRADO: Remove apenas o modelo anterior, não o viewer
    if (currentGLBRoot && scene) {
        console.log('Removendo modelo anterior...');
        scene.remove(currentGLBRoot); // Remove da cena
        disposeGLB(currentGLBRoot);   // CORREÇÃO 6: Libera memória
        currentGLBRoot = null; // Limpa referência
        
    }
    // ⚠️ Limpa mixer e animações anteriores
    if (animationMixer) {
        animationMixer.stopAllAction(); // Para todas as animações antigas
        animationMixer = null; // Reseta o mixer
    }

    console.log('Carregando novo modelo:', path);

    // Cria DRACOLoader
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/libs/draco/'); // Caminho público para decoders DRACO

    // Cria GLTFLoader e associa DRACOLoader
    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);

    // Carrega o arquivo
    loader.load(
        path, // Caminho do GLB
        (gltf) => { // Callback sucesso
            if (!scene) {
                console.warn('Scene não existe mais, cancelando carregamento');
                return;
            }

            currentGLBRoot = gltf.scene; // Armazena root do modelo
            
            // ==============================
            // LISTA DE ANIMAÇÕES DISPONÍVEIS
            // ==============================
            if (gltf.animations && gltf.animations.length > 0) {
                console.log('Animações encontradas no modelo:', gltf.animations.length);
                // Cria o mixer de animações para o modelo carregado
                animationMixer = new THREE.AnimationMixer(currentGLBRoot);

                // Pega o container onde os botões serão inseridos
                const controlsContainer = document.getElementById('glb-controls');

                // Limpa botões antigos (se houver)
                controlsContainer.innerHTML = '';
               
                // Cria botões para as animações disponíveis
                setupAnimationControls(gltf.animations, animationMixer, controlsContainer);
               /*  //----------------botao do AR--------------------
                // Verifica se a div existe para evitar erros
                if (controlsContainer) {
                    // Cria o botão AR usando a função do Three.js e adiciona dentro da div de controles
                    const arButton = ARButton.createButton(renderer);
                    // Remove estilos inline problemáticos para permitir uso do CSS externo
                    arButton.removeAttribute('style');
                    arButton.classList.add('glb-ar-button'); // Classe customizada para aplicar estilos próprios
                    controlsContainer.appendChild(arButton);
                } */
                fetch('./data/Module_D-CONNECT.json')
                    .then(res => res.json())
                    .then(buttonsJson => {
                        createGlbControls(buttonsJson, scene);
                    })
                    .catch(err => console.error("Erro ao carregar buttons.json:", err));
//--------------------------------------------------------------------------------------------------------
                // Loga cada animação encontrada
                gltf.animations.forEach((clip, index) => {
                    console.log(`  #${index}: Nome = "${clip.name}", Duração = ${clip.duration.toFixed(2)}s`);
                });

            } else {
                console.log('Nenhuma animação encontrada no modelo.');
            }

            // DIAGNÓSTICO: Log informações do modelo
            console.log('=== DIAGNÓSTICO DO MODELO ===');
            console.log('GLB carregado:', path);
            console.log('Número de filhos:', currentGLBRoot.children.length);

            // Calcula bounding box do modelo
            const box = new THREE.Box3().setFromObject(currentGLBRoot);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());

            console.log('Tamanho do modelo:', size);
            console.log('Centro do modelo:', center);
            console.log('Min:', box.min);
            console.log('Max:', box.max);

            // Verifica se há geometrias/materiais
            let hasGeometry = false;
            let hasMaterial = false;
            currentGLBRoot.traverse((child) => {
                if (child.geometry) {
                    hasGeometry = true;
                   // console.log('Geometria encontrada:', child.geometry.type, 'Vértices:', child.geometry.attributes.position?.count);
                }
                if (child.material) {
                    hasMaterial = true;
                    //console.log('Material encontrado:', child.material.type, 'Visível:', child.material.visible);
                }
                if (child.isMesh) {
                    child.material.needsUpdate = true;
                }
            });

            console.log('Tem geometria:', hasGeometry);
            console.log('Tem material:', hasMaterial);

            // Posiciona o modelo no centro
            currentGLBRoot.position.copy(center).negate();

            /* // Auto-ajusta escala se modelo for muito pequeno ou muito grande
            const maxDimension = Math.max(size.x, size.y, size.z);
            if (maxDimension < 0.1) {
                // Modelo muito pequeno, aumenta
                const scale = 2.0 / maxDimension;
                currentGLBRoot.scale.setScalar(scale);
                console.log('Modelo muito pequeno, aplicando escala:', scale);
            } else if (maxDimension > 10) {
                // Modelo muito grande, diminui
                const scale = 2.0 / maxDimension;
                currentGLBRoot.scale.setScalar(scale);
                console.log('Modelo muito grande, aplicando escala:', scale);
            } */

            scene.add(currentGLBRoot); // Adiciona à cena
            const allMeshes = [];
            currentGLBRoot.traverse((child) => {
                if (child.isMesh) {
                    allMeshes.push(child.name || '(sem nome)');
                }
            });
            console.log('Meshes encontrados no modelo:', allMeshes);
            // FORÇA aplicar environment map em todos os materiais do modelo
            currentGLBRoot.traverse((child) => {
                if (child.isMesh && child.material) {
                    child.material.envMap = scene.environment;
                    child.material.needsUpdate = true;
                }
            });
            const mesh = scene.getObjectByName('EV-5-2a||');
            if (mesh) {
                console.log('Mesh encontrado:', mesh);
            } else {
                console.warn('Mesh não encontrado!');
            }


//==========================teste destacar objeto clickado=======================

            // Remove highlight anterior se houver
            if (removeClickHighlight) {
                removeClickHighlight();
                removeClickHighlight = null;
                removeNeonHighlightAndRestore(scene);
            }

            // Ativa novo clique para highlight no novo modelo
            removeClickHighlight = setupClickHighlight(scene, camera);

//=================================Fim===================================================




            // Ajusta câmera para enquadrar o modelo
            const distance = Math.max(size.x, size.y, size.z) * 2;
            camera.position.set(distance, distance, distance);
            camera.lookAt(0, 0, 0);

            if (controls) {
                controls.target.set(0, 0, 0);
                controls.update();
            }

            console.log('Posição final do modelo:', currentGLBRoot.position);
            console.log('Escala final do modelo:', currentGLBRoot.scale);
            console.log('Posição da câmera:', camera.position);
            console.log('=== FIM DO DIAGNÓSTICO ===');

            // FORÇA uma renderização imediata para teste
            if (renderer && scene && camera) {
                renderer.render(scene, camera);
                console.log('Renderização forçada executada');
            }
        },
        (progress) => { // CORREÇÃO 7: Callback de progresso
            if (progress.total > 0) {
                console.log('Carregando GLB:', Math.round((progress.loaded / progress.total) * 100) + '%');
            }
        },
        (err) => console.error('Erro ao carregar GLB:', err) // Callback erro
    );
}

// ==============================
// Função auxiliar: libera geometria e materiais do modelo
// ==============================
function disposeGLB(root) {
    if (!root) return;

    root.traverse((child) => {                  // percorre todos os objetos filhos do modelo
        if (child.geometry) child.geometry.dispose(); // libera memória da geometria
        if (child.material) {                   // verifica se há material
            if (Array.isArray(child.material)) { // caso seja um array de materiais
                child.material.forEach((m) => {
                    if (m.map) m.map.dispose(); // libera texturas
                    m.dispose(); // libera material
                });
            } else {
                if (child.material.map) child.material.map.dispose(); // libera texturas
                child.material.dispose();       // libera material único
            }
        }
    });

    // Limpa botões de animação (se houver)
    const controlsContainer = document.getElementById('glb-controls');
    if (controlsContainer) {
        while (controlsContainer.firstChild) {
            controlsContainer.removeChild(controlsContainer.firstChild);
        }
        console.log('Botões de controle removidos após descarregar modelo.');
    }
}

// ==============================
// CORREÇÃO 8: Função melhorada para descarregar apenas o modelo
// ==============================
export function unloadGLB() {
    if (currentGLBRoot && scene) {               // se há modelo carregado e cena existente
        scene.remove(currentGLBRoot);           // remove da cena
        disposeGLB(currentGLBRoot);             // libera geometria/materials
        currentGLBRoot = null;                  // limpa referência
//===========================test destacar objeto clickado===========================================
        // Remove clique highlight se estiver ativo
        if (removeClickHighlight) {
            removeClickHighlight();
            removeClickHighlight = null;
            removeNeonHighlightAndRestore(scene);
        }

//==============================fim test=============================================================
        console.log('Modelo GLB removido');
    }
    // NÃO destrói o viewer, apenas remove o modelo
}

// ==============================
// CORREÇÃO 9: Nova função para destruir completamente o viewer
// ==============================
export function destroyGLBViewer() {
    // Chama a função de limpeza para parar animações, remover modelos, liberar memória, etc.
    cleanupViewer();

    // Obtém a referência ao container do canvas
    const container = document.getElementById('glb-canvas');

    // Se o container existir, limpa seu conteúdo HTML (remove o canvas do DOM)
    if (container) container.innerHTML = '';

    // Verifica se a função onWindowResize existe e é do tipo função
    // Isso evita erros caso a função não tenha sido definida ou já tenha sido removida
    if (typeof onWindowResize === 'function') {
        // Remove o event listener que atualiza o canvas em redimensionamento de janela
        window.removeEventListener('resize', onWindowResize);
    }

    // Mensagem de confirmação no console para debug
    console.log('Viewer GLB destruído completamente');
}
function onWindowResize() {
    // Pega novamente o elemento container do viewer (div com id 'glb-canvas')
    const glbContainer = document.getElementById('glb-canvas');

    // Garante que o container, o renderer e a câmera existam antes de tentar atualizar algo
    if (!glbContainer || !renderer || !camera) return;

    // Obtém as dimensões atuais do container (largura e altura em pixels)
    const width = glbContainer.clientWidth;
    const height = glbContainer.clientHeight;

    // Atualiza a proporção da câmera (aspect ratio) com base no novo tamanho
    camera.aspect = width / height;

    // Recalcula a matriz de projeção da câmera com o novo aspect ratio
    camera.updateProjectionMatrix();

    // Atualiza o tamanho do renderer (canvas WebGL) para que corresponda ao container
    renderer.setSize(width, height);

    // Mensagem no console para depuração, mostrando o novo tamanho do canvas
   //console.log(`Canvas redimensionado para: ${width} x ${height}`);
}

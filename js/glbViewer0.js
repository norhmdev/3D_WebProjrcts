// ======================================================================
// Importações necessárias do Three.js
// ======================================================================
import * as THREE from "three"; // Núcleo do Three.js
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"; // Loader para GLB/GLTF
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js"; // Loader para arquivos comprimidos Draco
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"; // Controles de câmera (mouse)

// ======================================================================
// Variáveis globais do viewer
// ======================================================================
let scene, camera, renderer, controls; // Elementos principais da cena
let currentModel = null; // Guardar referência ao modelo carregado
let animationId; // ID da animação para poder cancelar depois

// ======================================================================
// Função para inicializar o viewer 3D
// ======================================================================
function init(containerId) {
    // Seleciona o container do modal onde o canvas será colocado
    const container = document.getElementById(containerId);

    // Cria uma nova cena
    scene = new THREE.Scene();

    // Configura a câmera (perspectiva)
    camera = new THREE.PerspectiveCamera(
        75, // campo de visão
        container.clientWidth / container.clientHeight, // proporção (aspect ratio)
        0.1, // plano próximo
        1000 // plano distante
    );
    camera.position.set(0, 1, 3); // afasta um pouco a câmera

    // Configura o renderer
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight); // ajusta tamanho ao container
    renderer.setPixelRatio(window.devicePixelRatio); // melhora qualidade em telas retina
    container.appendChild(renderer.domElement); // adiciona o canvas no container

    // ====================================================================
    // Luzes básicas
    // ====================================================================
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 1.2);
    hemiLight.position.set(0, 20, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1);
    dirLight.position.set(5, 10, 7.5);
    scene.add(dirLight);

    // ====================================================================
    // Controles de câmera (OrbitControls)
    // ====================================================================
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; // suaviza o movimento
    controls.dampingFactor = 0.05; // intensidade da suavização
    controls.screenSpacePanning = false; // limita pan no espaço da tela
    controls.minDistance = 1; // zoom mínimo
    controls.maxDistance = 50; // zoom máximo
    controls.maxPolarAngle = Math.PI / 2; // evita girar por baixo do chão

    // ====================================================================
    // Ajusta o canvas se a janela for redimensionada
    // ====================================================================
    window.addEventListener("resize", () => {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    });

    // Inicia a renderização
    animate();
}

// ======================================================================
// Função para carregar um modelo GLB
// ======================================================================
export function loadGLB(path) {
    if (!scene) initGLBViewer(); // Inicializa se ainda não tiver inicializado

    // Remove modelo anterior se existir
    if (currentGLBRoot) {
        scene.remove(currentGLBRoot); // Remove da cena
        currentGLBRoot = null; // Limpa referência
    }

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
            currentGLBRoot = gltf.scene; // Armazena root do modelo
            currentGLBRoot.position.set(0, 0, 0); // Posição inicial
            currentGLBRoot.scale.set(1, 1, 1); // Escala padrão
            scene.add(currentGLBRoot); // Adiciona à cena
        },
        undefined, // Callback progresso (opcional)
        (err) => console.error('Erro ao carregar GLB:', err) // Callback erro
    );
}

// ======================================================================
// Função para centralizar e escalar o modelo
// ======================================================================
function centerAndScaleModel(model) {
    const box = new THREE.Box3().setFromObject(model); // pega caixa delimitadora
    const center = box.getCenter(new THREE.Vector3()); // calcula centro
    const size = box.getSize(new THREE.Vector3()); // pega dimensões

    // Centraliza no eixo (0,0,0)
    model.position.sub(center);

    // Escala para caber na tela
    const maxDim = Math.max(size.x, size.y, size.z);
    if (maxDim > 0) {
        const scale = 2 / maxDim; // ajusta tamanho para não sair da cena
        model.scale.setScalar(scale);
    }
}

// ======================================================================
// Função para descarregar modelo atual
// ======================================================================
function unload() {
    if (currentModel) {
        scene.remove(currentModel);
        currentModel.traverse((child) => {
            if (child.isMesh) {
                child.geometry.dispose();
                if (child.material.isMaterial) {
                    cleanMaterial(child.material);
                }
            }
        });
        currentModel = null;
    }
}

// Função auxiliar para limpar material do Three.js
function cleanMaterial(material) {
    material.dispose();
    // Se tiver textura, também libera
    for (const key in material) {
        if (material[key] && material[key].isTexture) {
            material[key].dispose();
        }
    }
}

// ======================================================================
// Loop de animação
// ======================================================================
function animate() {
    animationId = requestAnimationFrame(animate);
    controls.update(); // atualiza os controles (necessário para damping)
    renderer.render(scene, camera);
}

// ======================================================================
// Função para parar a animação
// ======================================================================
function stop() {
    cancelAnimationFrame(animationId);
}

// ======================================================================
// Exporta as funções para serem usadas fora
// ======================================================================
export default {
    init,
    loadModel,
    unload,
    stop,
};

// =====================================
// main.js - Three.js com GLB e AR
// =====================================

// ==============================
// Imports de bibliotecas e módulos
// ==============================
import * as THREE from 'three'; // Importa toda a biblioteca Three.js
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; // Loader para arquivos GLB/GLTF
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'; // Loader para compressão Draco
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'; // Controles de órbita
import { ARButton } from 'three/examples/jsm/webxr/ARButton.js'; // Botão para AR
import { buildHierarchyTree } from './tree.js'; // Função que constrói a árvore hierárquica do modelo
import { highlightObject, clearHighlights } from './highlight.js'; // Funções para destacar objetos

// ==============================
// Criação da cena, câmera e renderizador
// ==============================
const scene = new THREE.Scene(); // Cria uma nova cena 3D
scene.background = new THREE.Color(0xffffff); // Define a cor de fundo (branco)

const mainCanvasDiv = document.getElementById('main-canvas'); // Pega a div onde o canvas será inserido

// Cria câmera perspectiva (fov, aspecto, near, far)
const camera = new THREE.PerspectiveCamera(
  45, // field of view
  mainCanvasDiv.clientWidth / mainCanvasDiv.clientHeight, // aspecto inicial
  0.1, // near
  1000 // far
);
camera.position.set(0, 1.5, 0); // Define posição inicial da câmera

// Cria renderizador WebGL com antialias
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(mainCanvasDiv.clientWidth, mainCanvasDiv.clientHeight); // Ajusta tamanho inicial
mainCanvasDiv.appendChild(renderer.domElement); // Adiciona o canvas à div

// ==============================
// Iluminação da cena
// ==============================
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.0); // Luz hemisférica (simula céu e chão)
hemi.position.set(0, 20, 0); // Posiciona acima da cena
scene.add(hemi); // Adiciona à cena

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8); // Luz direcional (como sol)
dirLight.position.set(5, 10, 7.5); // Posição da luz
scene.add(dirLight); // Adiciona à cena

// ==============================
// Controles de órbita
// ==============================
const controls = new OrbitControls(camera, renderer.domElement); // Permite girar, zoom e mover câmera
controls.target.set(0, 1, 0); // Define alvo central da rotação
controls.update(); // Atualiza os controles

// ==============================
// Loaders de arquivos
// ==============================
const dracoLoader = new DRACOLoader(); // Loader Draco para GLB compactado
dracoLoader.setDecoderPath('/libs/draco/'); // Caminho dos decodificadores

const loader = new GLTFLoader(); // Loader para GLB
loader.setDRACOLoader(dracoLoader); // Associa DRACOLoader

// ==============================
// Função de atualização do loading
// ==============================
function updateLoading(pct, loaded = false) {
  const loadingDiv = document.getElementById('loading'); // Div de loading
  const pctSpan = document.getElementById('loading-pct'); // Span da porcentagem

  // Proteção: só atualiza se os elementos existirem (sidebar pode estar comentado)
  if (loadingDiv && pctSpan) {
    if (loaded) {
      loadingDiv.textContent = 'Loaded'; // Mostra carregado
    } else {
      loadingDiv.innerHTML =
        'Loading... <span id="loading-pct">' + Math.round(pct) + '%</span>'; // Mostra % carregado
    }
    loadingDiv.style.display = 'block'; // Garante que está visível
  }
}

// ==============================
// Função para carregar GLB
// ==============================
function loadGLBFile(file) {
  const reader = new FileReader(); // Cria FileReader para ler o arquivo

  // Habilita suporte a WebXR
  renderer.xr.enabled = true;
  document.body.appendChild(ARButton.createButton(renderer)); // Adiciona botão AR
  setupAR(); // Prepara AR

  // Ao terminar de ler arquivo
  reader.onload = function (e) {
    loader.parse(
      e.target.result, // ArrayBuffer do GLB
      '', // path (não usado)
      (gltf) => {
        const root = gltf.scene || gltf.scenes[0]; // Obtém root do GLB
        root.position.set(0, 0, 0); // Posição inicial
        root.scale.set(1, 1, 1); // Escala inicial
        scene.add(root); // Adiciona à cena

        updateLoading(100); // Atualiza loading
        setTimeout(() => updateLoading(100, true), 500); // Marca como carregado após 0,5s

        // Só cria árvore se container existir (proteção sidebar)
        if (document.getElementById('tree-container')) {
          buildHierarchyTree(root, 'tree-container');
        }

        window.currentGLBRoot = root; // Salva root globalmente
        console.log('GLB carregado:', gltf); // Log para debug
      },
      (error) => {
        console.error('Erro ao carregar GLB:', error); // Log de erro
      }
    );
  };

  reader.readAsArrayBuffer(file); // Lê arquivo como ArrayBuffer
}

// ==============================
// Drag & Drop de arquivos
// ==============================
window.addEventListener('dragover', (e) => {
  e.preventDefault(); // Previne comportamento padrão
  e.dataTransfer.dropEffect = 'copy'; // Indica efeito de cópia
});

window.addEventListener('drop', (e) => {
  e.preventDefault(); // Previne comportamento padrão
  if (e.dataTransfer.files.length > 0) {
    const file = e.dataTransfer.files[0]; // Pega primeiro arquivo
    if (file.name.toLowerCase().endsWith('.glb')) {
      loadGLBFile(file); // Chama função de load
    } else {
      alert('Por favor, arraste um arquivo .glb'); // Alerta se não for GLB
    }
  }
});

// ==============================
// Botão de upload (proteção caso sidebar comentado)
// ==============================
const uploadBtn = document.getElementById('upload-btn');
const fileInput = document.getElementById('file-input');

if (uploadBtn && fileInput) {
  uploadBtn.addEventListener('click', () => {
    fileInput.click(); // Simula clique no input
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      const file = e.target.files[0];
      if (file.name.toLowerCase().endsWith('.glb')) {
        loadGLBFile(file); // Carrega GLB
      } else {
        alert('Por favor, selecione um arquivo .glb'); // Alerta
      }
    }
  });
}

// ==============================
// Seleção na árvore HTML
// ==============================
document.addEventListener('click', (e) => {
  const isTreeNode =
    e.target.classList.contains('tree-node') ||
    e.target.classList.contains('tree-label'); // Verifica se clicou em nó
  const isCanvas =
    e.target.id === 'main-canvas' || e.target.tagName === 'CANVAS'; // Clique no canvas

  if (!isTreeNode && !isCanvas) {
    // Remove seleção da árvore
    document
      .querySelectorAll('.tree-node.selected')
      .forEach((el) => el.classList.remove('selected'));

    // Remove destaque do modelo 3D
    if (window.currentGLBRoot) clearHighlights(scene);
  }
});

// ==============================
// Seleção de objetos no canvas 3D
// ==============================
renderer.domElement.addEventListener('click', (event) => {
  const rect = renderer.domElement.getBoundingClientRect(); // Dimensões do canvas
  const mouse = new THREE.Vector2(); // Vetor do mouse
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1; // Normaliza X
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1; // Normaliza Y

  const raycaster = new THREE.Raycaster(); // Raycaster
  raycaster.setFromCamera(mouse, camera); // Define origem e direção

  if (window.currentGLBRoot) {
    const intersects = raycaster.intersectObject(window.currentGLBRoot, true); // Interseções
    if (intersects.length > 0) {
      let obj = intersects[0].object; // Objeto selecionado

      if (!obj.material && obj.children.length > 0) {
        obj = obj.children.find((c) => c.material) || obj; // Busca filho com material
      }

      clearHighlights(scene); // Limpa destaques
      highlightObject(obj, scene); // Destaca objeto

      // Atualiza seleção da árvore (proteção sidebar)
      const node = document.querySelector(
        `.tree-node[data-uuid="${obj.uuid}"]`
      );
      if (node) {
        document
          .querySelectorAll('.tree-node.selected')
          .forEach((el) => el.classList.remove('selected'));
        node.classList.add('selected');
      }
    }
  }
});

// ==============================
// Botão para mostrar canvas 3D
// ==============================
const show3DBtn = document.getElementById('show-3d-btn');
if (show3DBtn) {
  show3DBtn.addEventListener('click', () => {
    const mainCanvasDiv = document.getElementById('main-canvas');
    mainCanvasDiv.style.display = 'block'; // Mostra canvas

    // Ajusta tamanho e câmera
    renderer.setSize(mainCanvasDiv.clientWidth, mainCanvasDiv.clientHeight);
    camera.aspect = mainCanvasDiv.clientWidth / mainCanvasDiv.clientHeight;
    camera.updateProjectionMatrix();
  });
}

// ==============================
// Redimensionamento da janela
// ==============================
window.addEventListener('resize', () => {
  const mainCanvasDiv = document.getElementById('main-canvas');
  if (mainCanvasDiv) {
    renderer.setSize(mainCanvasDiv.clientWidth, mainCanvasDiv.clientHeight);
    camera.aspect = mainCanvasDiv.clientWidth / mainCanvasDiv.clientHeight;
    camera.updateProjectionMatrix();
  }
});

// ==============================
// Loop de animação principal
// ==============================
renderer.setAnimationLoop(() => {
  controls.update(); // Atualiza controles
  renderer.render(scene, camera); // Renderiza cena
});

// ==============================
// AR Setup
// ==============================
let reticle; // Mira AR
let controller; // Controlador AR

function setupAR() {
  // ==============================
  // Cria reticle (mira no chão)
  // ==============================
  const geometry = new THREE.RingGeometry(0.1, 0.15, 32).rotateX(-Math.PI / 2); // Geometria em anel
  const material = new THREE.MeshBasicMaterial({ color: 0x00ff00 }); // Cor verde
  reticle = new THREE.Mesh(geometry, material); // Mesh do reticle
  reticle.matrixAutoUpdate = false; // Não atualizar automaticamente
  reticle.visible = false; // Inicialmente invisível
  scene.add(reticle); // Adiciona à cena

  // ==============================
  // Controlador AR
  // ==============================
  controller = renderer.xr.getController(0); // Pega primeiro controlador
  controller.addEventListener('select', () => {
    if (!window.currentGLBRoot) return; // Proteção se não há modelo

    const tempMatrix = new THREE.Matrix4();
    tempMatrix.identity().extractRotation(controller.matrixWorld); // Rotação do controlador

    const raycaster = new THREE.Raycaster();
    raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld); // Origem
    raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix); // Direção frente

    const intersects = raycaster.intersectObject(window.currentGLBRoot, true); // Interseção com modelo

    if (intersects.length > 0) {
      const selectedObj = intersects[0].object;
      clearHighlights(scene); // Limpa destaques
      highlightObject(selectedObj, scene); // Destaca tocado

      const node = document.querySelector(
        `.tree-node[data-uuid="${selectedObj.uuid}"]`
      );
      if (node) {
        document
          .querySelectorAll('.tree-node.selected')
          .forEach((el) => el.classList.remove('selected'));
        node.classList.add('selected'); // Seleciona nó
      }
    } else if (reticle.visible) {
      const modelClone = window.currentGLBRoot.clone(); // Clona modelo
      modelClone.position.setFromMatrixPosition(reticle.matrix); // Posição do reticle
      scene.add(modelClone); // Adiciona à cena
    }
  });

  scene.add(controller); // Adiciona controlador à cena

  // ==============================
  // Sessão AR
  // ==============================
  renderer.xr.addEventListener('sessionstart', async () => {
    const session = renderer.xr.getSession(); // Sessão XR
    const viewerSpace = await session.requestReferenceSpace('viewer'); // Referência do usuário
    const referenceSpace = await session.requestReferenceSpace('local'); // Referência local
    const hitTestSource = await session.requestHitTestSource({ space: viewerSpace }); // Fonte de hit test

    renderer.setAnimationLoop((timestamp, frame) => {
      if (frame) {
        const hitTestResults = frame.getHitTestResults(hitTestSource); // Resultados de hit test
        if (hitTestResults.length > 0) {
          const hit = hitTestResults[0];
          const pose = hit.getPose(referenceSpace); // Posição
          reticle.visible = true; // Mostra reticle
          reticle.matrix.fromArray(pose.transform.matrix); // Atualiza posição
        } else {
          reticle.visible = false; // Esconde reticle se não há superfície
        }
      }
      controls.update();
      renderer.render(scene, camera);
    });
  });
}

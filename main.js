// main.js
// Remove seleção ao clicar em área vazia
// Adiciona um ou mais comentários explicativos em cada linha e função, detalhando o que faz cada instrução, em português.
document.addEventListener('click', (e) => { // Adiciona um listener global para cliques na página
  const isTreeNode = e.target.classList.contains('tree-node') || e.target.classList.contains('tree-label'); // Verifica se o elemento clicado faz parte da árvore
  const isCanvas = e.target.id === 'main-canvas' || e.target.tagName === 'CANVAS'; // Verifica se o clique foi no canvas principal
  if (!isTreeNode && !isCanvas) { // Se não for na árvore nem no canvas
    // Remove seleção visual da árvore
    document.querySelectorAll('.tree-node.selected').forEach(el => el.classList.remove('selected')); // Remove a classe 'selected' de todos os nós da árvore
    // Remove destaque do modelo 3D
    if (window.currentGLBRoot) { // Se houver um modelo carregado
      clearHighlights(scene); // Remove destaques do modelo 3D
    }
  }
}, true);  // true para capturar antes dos outros listeners 
import * as THREE from 'three'; // Importa toda a biblioteca Three.js
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; // Importa o loader para arquivos GLTF/GLB
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'; // Importa controles de órbita para navegação 3D
import { buildHierarchyTree } from './tree.js'; // Importa função para construir a árvore hierárquica
import { highlightObject, clearHighlights } from './highlight.js'; // Importa funções para destacar e limpar destaques no modelo
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { ARButton } from 'three/examples/jsm/webxr/ARButton.js';


const scene = new THREE.Scene(); // Cria uma nova cena 3D
scene.background = new THREE.Color(0xfffffff); // Define a cor de fundo da cena

const mainCanvasDiv = document.getElementById('main-canvas'); // Obtém o elemento do canvas principal
const camera = new THREE.PerspectiveCamera(45, mainCanvasDiv.clientWidth / mainCanvasDiv.clientHeight, 0.1, 1000); // Cria uma câmera perspectiva
camera.position.set(0, 1.5, 0); // Define a posição inicial da câmera

const renderer = new THREE.WebGLRenderer({ antialias: true }); // Cria o renderizador WebGL com antialiasing
renderer.setSize(mainCanvasDiv.clientWidth, mainCanvasDiv.clientHeight); // Define o tamanho do renderizador conforme o canvas
mainCanvasDiv.appendChild(renderer.domElement); // Adiciona o canvas do renderizador ao DOM

const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.0); // Cria uma luz hemisférica para iluminação ambiente
hemi.position.set(0, 20, 0); // Define a posição da luz hemisférica
scene.add(hemi); // Adiciona a luz hemisférica à cena

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8); // Cria uma luz direcional
dirLight.position.set(5, 10, 7.5); // Define a posição da luz direcional
scene.add(dirLight); // Adiciona a luz direcional à cena

const controls = new OrbitControls(camera, renderer.domElement); // Cria controles de órbita para a câmera
controls.target.set(0, 1, 0); // Define o alvo dos controles de órbita
controls.update(); // Atualiza os controles

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('/libs/draco/'); // Ajuste o caminho conforme sua estrutura de pastas
const loader = new GLTFLoader(); // Cria um loader para arquivos GLTF/GLB
loader.setDRACOLoader(dracoLoader); // Associa o DRACOLoader ao GLTFLoader
// Função para carregar GLB de um arquivo local
function loadGLBFile(file) { // Função que carrega um arquivo GLB selecionado
  const reader = new FileReader(); // Cria um FileReader para ler o arquivo
  renderer.xr.enabled = true; // habilita suporte WebXR (VR/AR)
  document.body.appendChild(ARButton.createButton(renderer)); // Adiciona botão AR ao corpo do documento
 setupAR(); // Prepara AR com mira e interação

 
  reader.onload = function(e) { // Quando o arquivo for lido
    loader.parse(e.target.result, '', (gltf) => { // Faz o parse do GLB usando o loader
  const root = gltf.scene || gltf.scenes[0]; // Obtém a cena raiz do GLB
  root.position.set(0, 0, 0); // Define a posição do modelo
  root.scale.set(1, 1, 1); // Define a escala do modelo
  scene.add(root); // Adiciona o modelo à cena
  updateLoading(100); // Atualiza o loading para 100%
  setTimeout(() => updateLoading(100, true), 500); // Após 0,5s, marca como carregado
  buildHierarchyTree(root, 'tree-container'); // Constrói a árvore hierárquica do modelo
  window.currentGLBRoot = root; // Salva o root globalmente
  console.log('GLB carregado:', gltf); // Loga o GLB carregado
  console.log('Root do GLB:', root); // Loga o root
    }, (error) => { // Se houver erro no parse
      console.error('Erro ao carregar GLB:', error); // Loga o erro
    });
// Função para atualizar texto de loading
function updateLoading(pct, loaded = false) { // Atualiza o texto de loading na tela
  const loadingDiv = document.getElementById('loading'); // Obtém o elemento de loading
  const pctSpan = document.getElementById('loading-pct'); // Obtém o span de porcentagem
  if (loadingDiv && pctSpan) { // Se ambos existem
    if (loaded) { // Se já carregou
      loadingDiv.textContent = 'Loaded'; // Mostra "Loaded"
    } else {
      loadingDiv.innerHTML = 'Loading... <span id="loading-pct">' + Math.round(pct) + '%</span>'; // Mostra porcentagem
    }
    loadingDiv.style.display = 'block'; // Exibe o loading
  }
}
// Removido carregamento automático. O modelo será carregado apenas via drag-and-drop.

// Seleção na árvore HTML
document.addEventListener('click', (e) => { // Listener para seleção de nós da árvore
  // Seleção ao clicar no label ou no nó
  let nodeEl = null; // Inicializa variável do nó
  if (e.target.classList.contains('tree-label')) { // Se clicou no label
    nodeEl = e.target.parentElement; // Pega o nó pai
  } else if (e.target.classList.contains('tree-node')) { // Se clicou no nó
    nodeEl = e.target; // Pega o próprio nó
  }
  if (nodeEl && nodeEl.classList.contains('tree-node')) { // Se é um nó válido
    const uuid = nodeEl.dataset.uuid; // Pega o UUID do nó
    if (window.currentGLBRoot) { // Se há modelo carregado
      const obj = window.currentGLBRoot.getObjectByProperty('uuid', uuid); // Busca objeto pelo UUID
      // Limpa destaques anteriores
      clearHighlights(scene); // Limpa destaques
      // Destaca o objeto principal e todos os filhos
      if (obj) {
        function highlightRecursive(o) { // Função recursiva para destacar
          highlightObject(o, scene); // Destaca objeto
          if (o.children && o.children.length > 0) { // Se tem filhos
            o.children.forEach(child => highlightRecursive(child)); // Destaca filhos
          }
        }
        highlightRecursive(obj); // Chama recursivamente
      }
    }
    // Remove seleção anterior
    document.querySelectorAll('.tree-node.selected').forEach(el => el.classList.remove('selected')); // Remove seleção anterior
    // Seleciona o nó e todos os filhos
    nodeEl.classList.add('selected'); // Seleciona o nó
    const childUl = nodeEl.querySelector('ul'); // Busca lista de filhos
    if (childUl) {
      childUl.querySelectorAll('li.tree-node').forEach(childLi => {
        childLi.classList.add('selected'); // Seleciona filhos
      });
    }
  }
});

// Seleção no canvas 3D
renderer.domElement.addEventListener('click', (event) => { // Listener para seleção de objetos no canvas
  const rect = renderer.domElement.getBoundingClientRect(); // Pega o retângulo do canvas
  const mouse = new THREE.Vector2(); // Cria vetor para coordenadas do mouse
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1; // Calcula coordenada X normalizada
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1; // Calcula coordenada Y normalizada
  const raycaster = new THREE.Raycaster(); // Cria raycaster para seleção
  raycaster.setFromCamera(mouse, camera); // Define origem do raycaster
  if (window.currentGLBRoot) { // Se há modelo carregado
    const intersects = raycaster.intersectObject(window.currentGLBRoot, true); // Busca interseções com objetos
    console.log('Interseções do raycaster:', intersects); // Loga interseções
    if (intersects.length > 0) { // Se houve interseção
      let obj = intersects[0].object; // Pega objeto intersectado
      // Se não tiver material, busca filho com material
      if (!obj.material && obj.children && obj.children.length > 0) {
        obj = obj.children.find(child => child.material) || obj; // Busca filho com material
      }
      clearHighlights(scene);  // Limpa destaques anteriores
      highlightObject(obj, scene); // Destaca objeto selecionado
      // Marcar na árvore
      document.querySelectorAll('.tree-node.selected').forEach(el => el.classList.remove('selected')); // Remove seleção anterior na árvore
      const node = document.querySelector('.tree-node[data-uuid="' + obj.uuid + '"]'); // Busca nó correspondente na árvore
      if (node) node.classList.add('selected'); // Seleciona nó na árvore
    }
  }
});
  };
  reader.readAsArrayBuffer(file); // Lê o arquivo como ArrayBuffer
}

// Drag and drop
window.addEventListener('dragover', (e) => { // Listener para arrastar arquivo
  e.preventDefault(); // Previne comportamento padrão
  e.dataTransfer.dropEffect = 'copy'; // Define efeito de cópia
});

window.addEventListener('drop', (e) => { // Listener para soltar arquivo
  e.preventDefault(); // Previne comportamento padrão
  if (e.dataTransfer.files.length > 0) { // Se há arquivos
    const file = e.dataTransfer.files[0]; // Pega o primeiro arquivo
    if (file.name.toLowerCase().endsWith('.glb')) { // Se for GLB
      loadGLBFile(file); // Carrega o arquivo
    } else {
      alert('Por favor, arraste um arquivo .glb'); // Alerta se não for GLB
    }
  }
});
// Adiciona um listener de clique no botão "Carregar GLB"
document.getElementById('upload-btn').addEventListener('click', () => {
  // Simula um clique no input de arquivo oculto
  // Isso faz abrir o explorador de arquivos (desktop) ou file picker (celular)
  document.getElementById('file-input').click();
});

// Adiciona um listener para quando um arquivo for escolhido no input
document.getElementById('file-input').addEventListener('change', (e) => {
  // Verifica se o usuário selecionou pelo menos um arquivo
  if (e.target.files.length > 0) {
    // Pega o primeiro arquivo da lista (mesma lógica do drag-and-drop)
    const file = e.target.files[0];
    // Verifica se a extensão é .glb (ignora maiúsculas/minúsculas)
    if (file.name.toLowerCase().endsWith('.glb')) {
      // Chama a função já existente que carrega o arquivo GLB
      loadGLBFile(file);
    } else {
      // Mostra alerta caso o arquivo não seja GLB
      alert('Por favor, selecione um arquivo .glb');
    }
  }
});
window.addEventListener('resize', () => { // Listener para redimensionamento da janela
  const mainCanvasDiv = document.getElementById('main-canvas'); // Pega o canvas
  if (mainCanvasDiv) {
    renderer.setSize(mainCanvasDiv.clientWidth, mainCanvasDiv.clientHeight); // Atualiza tamanho do renderizador
    camera.aspect = mainCanvasDiv.clientWidth / mainCanvasDiv.clientHeight; // Atualiza aspecto da câmera
    camera.updateProjectionMatrix(); // Atualiza matriz de projeção
  }
});


renderer.setAnimationLoop(function () {
  renderer.render(scene, camera);
});



/* function animate() { // Função de animação
  requestAnimationFrame(animate); // Chama a si mesma recursivamente
  renderer.render(scene, camera); // Renderiza a cena
}
animate(); // Inicia a animação */





let reticle;
let controller;

function setupAR() {
  // === 1. Cria o Reticle (Mira no chão)
  const geometry = new THREE.RingGeometry(0.1, 0.15, 32).rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
  reticle = new THREE.Mesh(geometry, material);
  reticle.matrixAutoUpdate = false;
  reticle.visible = false;
  scene.add(reticle);

  // === 2. Controlador AR
  controller = renderer.xr.getController(0);

  controller.addEventListener('select', () => {
    if (!window.currentGLBRoot) return;

    const tempMatrix = new THREE.Matrix4();
    tempMatrix.identity().extractRotation(controller.matrixWorld);

    const raycaster = new THREE.Raycaster();
    raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
    raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix); // Aponta para frente

    // Raycast para verificar se tocou em alguma parte do modelo
    const intersects = raycaster.intersectObject(window.currentGLBRoot, true);

    if (intersects.length > 0) {
      const selectedObj = intersects[0].object;

      clearHighlights(scene); // Limpa destaques anteriores
      highlightObject(selectedObj, scene); // Destaca objeto tocado

      // Atualiza árvore HTML
      document.querySelectorAll('.tree-node.selected').forEach(el => el.classList.remove('selected'));
      const node = document.querySelector(`.tree-node[data-uuid="${selectedObj.uuid}"]`);
      if (node) node.classList.add('selected');
    } else if (reticle.visible) {
      // Caso não tenha tocado no modelo, mas clicou no chão (reticle), posiciona um clone
      const modelClone = window.currentGLBRoot.clone();
      modelClone.position.setFromMatrixPosition(reticle.matrix);
      scene.add(modelClone);
    }
  });

  scene.add(controller);

  // === 3. Inicia animação e detecção de superfície ao entrar na sessão AR
  renderer.xr.addEventListener('sessionstart', async () => {
    const session = renderer.xr.getSession();
    const viewerSpace = await session.requestReferenceSpace('viewer');
    const referenceSpace = await session.requestReferenceSpace('local');

    const hitTestSource = await session.requestHitTestSource({ space: viewerSpace });

    renderer.setAnimationLoop((timestamp, frame) => {
      if (frame) {
        const hitTestResults = frame.getHitTestResults(hitTestSource);
        if (hitTestResults.length > 0) {
          const hit = hitTestResults[0];
          const pose = hit.getPose(referenceSpace);
          reticle.visible = true;
          reticle.matrix.fromArray(pose.transform.matrix);
        } else {
          reticle.visible = false;
        }
      }

      // Mantém orbit controls funcionando fora do AR (não afeta no modo AR)
      controls.update();
      renderer.render(scene, camera);
    });
  });
}


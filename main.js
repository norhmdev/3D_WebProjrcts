import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xfffffff);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 1.5, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.0);
hemi.position.set(0, 20, 0);
scene.add(hemi);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(5, 10, 7.5);
scene.add(dirLight);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1, 0);
controls.update();


const loader = new GLTFLoader();

// Função para carregar GLB de um arquivo local
function loadGLBFile(file) {
  const reader = new FileReader();
  reader.onload = function(e) {
    loader.parse(e.target.result, '', (gltf) => {
      const root = gltf.scene || gltf.scenes[0];
      root.position.set(0, 0, 0);
      root.scale.set(1, 1, 1);
      scene.add(root);
        updateLoading(100);
        setTimeout(() => updateLoading(100, true), 500);
      console.log('GLB carregado:', gltf);
    }, (error) => {
      console.error('Erro ao carregar GLB:', error);
    });
// Função para atualizar texto de loading
function updateLoading(pct, loaded = false) {
  const loadingDiv = document.getElementById('loading');
  const pctSpan = document.getElementById('loading-pct');
  if (loadingDiv && pctSpan) {
    if (loaded) {
      loadingDiv.textContent = 'Loaded';
    } else {
      loadingDiv.innerHTML = 'Loading... <span id="loading-pct">' + Math.round(pct) + '%</span>';
    }
    loadingDiv.style.display = 'block';
  }
}
// Removido carregamento automático. O modelo será carregado apenas via drag-and-drop.
  };
  reader.readAsArrayBuffer(file);
}

// Drag and drop
window.addEventListener('dragover', (e) => {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
});

window.addEventListener('drop', (e) => {
  e.preventDefault();
  if (e.dataTransfer.files.length > 0) {
    const file = e.dataTransfer.files[0];
    if (file.name.toLowerCase().endsWith('.glb')) {
      loadGLBFile(file);
    } else {
      alert('Por favor, arraste um arquivo .glb');
    }
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}
animate();
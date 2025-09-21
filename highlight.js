// highlight.js
// Importa todas as funcionalidades do módulo 'three' para manipulação 3D
import * as THREE from 'three';

// Função para destacar o objeto selecionado na cena 3D
export function highlightObject(object, scene) {
  // Verifica se o objeto existe e possui material
  if (object && object.material) {
    // Se ainda não salvou o material original, salva para poder restaurar depois
    if (!object.userData._originalMaterial) {
      object.userData._originalMaterial = object.material;
    }
    // Cria e aplica um novo material de destaque (verde claro, levemente transparente)
    object.material = new THREE.MeshStandardMaterial({
      color: 0x90ee50, // Define a cor do destaque como verde claro
      transparent: true, // Permite transparência
      opacity: 0.9 // Define a opacidade do material
    });
    // Marca o objeto como destacado para controle posterior
    object.userData._highlighted = true;
  }
}

// Função para remover todos os destaques da cena
export function clearHighlights(scene) {
  // Percorre todos os objetos da cena
  scene.traverse(child => {
    // Se o objeto está destacado
    if (child.userData._highlighted) {
      // Se existe material original salvo, restaura o material original
      if (child.userData._originalMaterial) {
        child.material = child.userData._originalMaterial;
      }
      // Remove a marcação de destaque do objeto
      child.userData._highlighted = false;
    }
  });
}

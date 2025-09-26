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



/**
 * Aplica destaque (highlight) em múltiplos objetos e seus filhos.
 * Se dimOthersForFocus for true, diminui a opacidade dos objetos na cena que NÃO estão selecionados.
 * 
 * @param {Array<THREE.Object3D>} objectsArray - Array de objetos raiz para destacar
 * @param {THREE.Scene} scene - Cena completa (necessário para escurecer objetos não selecionados)
 * @param {boolean} dimOthersForFocus - Se true, diminui a opacidade dos objetos fora do array
 */
export function applyHighlightToMultiple(objectsArray, scene, dimOthersForFocus = false) {
  if (!Array.isArray(objectsArray)) {
    console.warn('applyHighlightToMultiple: esperado um array de objetos');
    return;
  }
  if (!scene && dimOthersForFocus) {
    console.warn('applyHighlightToMultiple: cena é necessária para dimOthersForFocus=true');
    dimOthersForFocus = false; // desliga para evitar erro
  }

  // Marca todos os objetos que devem ser destacados (incluindo seus filhos)
  const highlightedSet = new Set();

  // Função auxiliar que aplica highlight num objeto e filhos
  function highlightRecursively(obj) {
    obj.traverse(child => {
      // 🔽 Loga o objeto clicado e seus pais
      console.log('Objeto clicado (ou destacado):', child);

      let current = child.parent;
      while (current) {
        console.log('Pai:', current);
        current = current.parent;
      }
      // Salva material original se ainda não tiver salvo
      if (child.material && !child.userData._originalMaterial) {
        child.userData._originalMaterial = child.material;
      }
      // Aplica material de destaque (verde claro, semitransparente)
      if (child.material) {
        child.material = new THREE.MeshStandardMaterial({
          color: 0x90ee50,
          transparent: true,
          opacity: 0.8,
        });
        child.userData._highlighted = true;
        highlightedSet.add(child);
      }
    });
  }

  // Aplica highlight em todos os objetos do array
  objectsArray.forEach(obj => highlightRecursively(obj));

  // Se for para diminuir transparência dos outros objetos (foco)
  if (dimOthersForFocus) {
    scene.traverse(obj => {
      if (obj.material) {
        if (!highlightedSet.has(obj)) {
          // Salva material original caso não tenha
          if (!obj.userData._originalMaterial) {
            obj.userData._originalMaterial = obj.material;
          }
          // Aplica material semi-transparente escurecido nos não destacados
          obj.material = new THREE.MeshStandardMaterial({
            color: 0x222222,
            transparent: true,
            opacity: 0.2,
            depthWrite: false,  // <--- importante para melhorar visualização transparente
          });
          obj.userData._dimmed = true; // marca que está escurecido
        }
      }
    });
  }
}

/**
 * Remove todos os destaques e opacidades diminuídas na cena, restaurando materiais originais.
 * 
 * @param {THREE.Scene} scene - Cena onde restaurar os objetos
 */
export function removeHighlightAndRestore(scene) {
  scene.traverse(obj => {
    // Se objeto estava destacado, restaura material original
    if (obj.userData._highlighted) {
      if (obj.userData._originalMaterial) {
        obj.material = obj.userData._originalMaterial;
      }
      obj.userData._highlighted = false;
      obj.userData._originalMaterial = null;
    }
    // Se objeto estava escurecido, restaura material original
    if (obj.userData._dimmed) {
      if (obj.userData._originalMaterial) {
        obj.material = obj.userData._originalMaterial;
      }
      obj.userData._dimmed = false;
      obj.userData._originalMaterial = null;
    }
  });
}




/**
 * Aplica destaque "neon" (via emissive) em múltiplos objetos e seus filhos.
 * Se dimOthersForFocus for true, diminui a opacidade dos objetos na cena que NÃO estão selecionados.
 * 
 * @param {Array<THREE.Object3D>} objectsArray - Array de objetos raiz para destacar
 * @param {THREE.Scene} scene - Cena completa (necessário para escurecer objetos não selecionados)
 * @param {boolean} dimOthersForFocus - Se true, diminui a opacidade dos objetos fora do array
 */
export function applyNeonHighlightToMultiple(objectsArray, scene, dimOthersForFocus = false) {
  if (!Array.isArray(objectsArray)) {
    console.warn('applyNeonHighlightToMultiple: esperado um array de objetos');
    return;
  }
  if (!scene && dimOthersForFocus) {
    console.warn('applyNeonHighlightToMultiple: cena é necessária para dimOthersForFocus=true');
    dimOthersForFocus = false; // desliga para evitar erro
  }

  // Guarda todos os objetos que receberão destaque (para controlar escurecimento)
  const highlightedSet = new Set();

  // Função auxiliar que aplica o highlight neon no objeto e seus filhos
  function highlightRecursively(obj) {
    obj.traverse(child => {

      // 🔽 Loga o objeto clicado e seus pais
      console.log('Objeto clicado (ou destacado):', child);

      let current = child.parent;
      while (current) {
        console.log('Pai:', current);
        current = current.parent;
      }

      if (child.material) {
        // Salva material original para restaurar depois
        if (!child.userData._originalMaterial) {
          child.userData._originalMaterial = child.material;
        }

        // Clona material para não afetar outros objetos que compartilhem material
        const newMat = child.material.clone();

        // Aplica cor emissive verde neon
        newMat.emissive = new THREE.Color(0x006400);
        newMat.emissiveIntensity = 10.0;
        newMat.transparent = true; // Para garantir que a transparência funcione se houver opacity
        newMat.opacity = 0.9;      // Pode ajustar se quiser semitransparente

        child.material = newMat;

        child.userData._highlighted = true;
        highlightedSet.add(child);
      }
    });
  }

  // Aplica neon highlight em todos os objetos do array
  objectsArray.forEach(obj => highlightRecursively(obj));

  // Se for para diminuir transparência dos outros objetos (foco)
  if (dimOthersForFocus) {
    scene.traverse(obj => {
      if (obj.material) {
        if (!highlightedSet.has(obj)) {
          // Salva material original caso não tenha
          if (!obj.userData._originalMaterial) {
            obj.userData._originalMaterial = obj.material;
          }
          // Aplica material semi-transparente escurecido nos não destacados
          obj.material = new THREE.MeshStandardMaterial({
            color: 0x222222,
            transparent: true,
            opacity: 0.4,
          });
          obj.userData._dimmed = true; // marca que está escurecido
        }
      }
    });
  }
}

/**
 * Remove todos os destaques neon e opacidades diminuídas na cena, restaurando materiais originais.
 * 
 * @param {THREE.Scene} scene - Cena onde restaurar os objetos
 */
export function removeNeonHighlightAndRestore(scene) {
  scene.traverse(obj => {
    // Se objeto estava destacado neon, restaura material original
    if (obj.userData._highlighted) {
      if (obj.userData._originalMaterial) {
        obj.material = obj.userData._originalMaterial;
      }
      obj.userData._highlighted = false;
      obj.userData._originalMaterial = null;
    }
    // Se objeto estava escurecido, restaura material original
    if (obj.userData._dimmed) {
      if (obj.userData._originalMaterial) {
        obj.material = obj.userData._originalMaterial;
      }
      obj.userData._dimmed = false;
      obj.userData._originalMaterial = null;
    }
  });
}
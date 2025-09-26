import * as THREE from 'three';
import { applyHighlightToMultiple, removeHighlightAndRestore } from './highlight.js';

export function setupClickHighlight(scene, camera) {
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let selectedObjects = [];

    function onClick(event) {
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = - (event.clientY / window.innerHeight) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);

        const clickableObjects = [];
        scene.traverse(obj => {
            if (obj.isMesh) clickableObjects.push(obj);
        });

        const intersects = raycaster.intersectObjects(clickableObjects, true);

        if (intersects.length > 0) {
            const clickedObject = intersects[0].object;

            if (selectedObjects.length > 0) {
                removeHighlightAndRestore(scene);
                selectedObjects = [];
            }

            applyHighlightToMultiple([clickedObject], scene, true);
            selectedObjects = [clickedObject];
        } else {
            if (selectedObjects.length > 0) {
                removeHighlightAndRestore(scene);
                selectedObjects = [];
            }
        }
    }

    window.addEventListener('dblclick', onClick);

    // Opcional: retornar uma função para remover o event listener se quiser parar depois
    return () => {
        window.removeEventListener('dblclick', onClick);
    };
}

// tree.js
// Adiciona um ou mais comentários explicativos em cada linha e função, detalhando o que faz cada instrução, em português.
// Função para gerar árvore de hierarquia a partir do objeto root (GLTF)
export function buildHierarchyTree(root, containerId = 'tree-container') { // Exporta a função buildHierarchyTree, que recebe o objeto root e o id do container onde a árvore será exibida
  const container = document.getElementById(containerId); // Obtém o elemento HTML do container pelo id
  if (!container) return; // Se o container não existir, encerra a função
  container.innerHTML = ''; // Limpa o conteúdo do container

  function createNode(obj) { // Função interna para criar um nó da árvore a partir de um objeto
    const li = document.createElement('li'); // Cria um elemento <li> para representar o nó
    li.classList.add('tree-node'); // Adiciona a classe CSS 'tree-node' ao <li>
    li.dataset.uuid = obj.uuid; // Armazena o uuid do objeto no atributo data-uuid do <li>

    // Cria o rótulo do nó
    const label = document.createElement('span'); // Cria um elemento <span> para o rótulo
    label.textContent = obj.name || obj.type; // Define o texto do rótulo como o nome do objeto ou, se não houver, o tipo
    label.classList.add('tree-label'); // Adiciona a classe CSS 'tree-label' ao <span>
    
      // ...nenhum handler de seleção aqui...
    
    if (obj.children && obj.children.length > 0) { // Se o objeto possui filhos
      // Botão de expandir/recolher
      const toggleBtn = document.createElement('span'); // Cria um <span> para o botão de expandir/recolher
      toggleBtn.textContent = '▶'; // Define o ícone inicial como '▶' (fechado)
      toggleBtn.classList.add('tree-toggle'); // Adiciona a classe CSS 'tree-toggle' ao botão
      toggleBtn.style.cursor = 'pointer'; // Altera o cursor para indicar que é clicável
      toggleBtn.style.marginRight = '5px'; // Adiciona um espaçamento à direita do botão

      // Subárvore
      const ul = document.createElement('ul'); // Cria um <ul> para os filhos do nó
      ul.style.display = 'none'; // Começa recolhido (escondido)
      obj.children.forEach(child => ul.appendChild(createNode(child))); // Para cada filho, cria um nó e adiciona ao <ul>

      toggleBtn.onclick = function () { // Define o evento de clique no botão de expandir/recolher
        if (ul.style.display === 'none') { // Se a subárvore está escondida
          ul.style.display = 'block'; // Mostra a subárvore
          toggleBtn.textContent = '▼'; // Altera o ícone para '▼' (aberto)
        } else { // Se a subárvore está visível
          ul.style.display = 'none'; // Esconde a subárvore
          toggleBtn.textContent = '▶'; // Altera o ícone para '▶' (fechado)
        }
      };

      li.appendChild(toggleBtn); // Adiciona o botão de expandir/recolher ao <li>
      li.appendChild(label); // Adiciona o rótulo ao <li>
      li.appendChild(ul); // Adiciona a subárvore ao <li>
    } else {
      li.appendChild(label); // Se não tem filhos, só adiciona o rótulo ao <li>
    }
    return li; // Retorna o elemento <li> criado
  }

  const ul = document.createElement('ul'); // Cria o elemento <ul> raiz da árvore
  ul.appendChild(createNode(root)); // Adiciona o nó raiz (e seus filhos recursivamente) ao <ul>
  container.appendChild(ul); // Adiciona a árvore ao container na página
}

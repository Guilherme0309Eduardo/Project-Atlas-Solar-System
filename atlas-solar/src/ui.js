import { planetsData } from './data/planetsData.js';

export function initUI() {
  const listaPlanetas = document.getElementById('lista-planetas');
  const buscaInput = document.getElementById('busca-planeta');
  const filtroSelect = document.getElementById('filtro-categoria');

  // Elementos do Modal
  const modal = document.getElementById('modal-planeta');
  const btnFecharModal = document.getElementById('fechar-modal');

  // Elementos da Comparação
  const select1 = document.getElementById('planeta-1');
  const select2 = document.getElementById('planeta-2');
  const btnComparar = document.getElementById('btn-comparar');
  const resultadoComparacao = document.getElementById('resultado-comparacao');

  // 1. RENDERIZAR CARDS DOS PLANETAS
  function renderCards(lista) {
    if (!listaPlanetas) return;
    listaPlanetas.innerHTML = '';

    if (lista.length === 0) {
      listaPlanetas.innerHTML = '<p style="color: var(--color-text-muted);">Nenhum planeta encontrado.</p>';
      return;
    }

    lista.forEach((planeta) => {
      const card = document.createElement('div');
      card.className = 'planeta-card';
      card.innerHTML = `
        <img src="${planeta.texture}" alt="${planeta.name}">
        <h3>${planeta.name}</h3>
        <p style="color: var(--color-primary); font-size: 13px; margin: 4px 0 8px;">${planeta.classification}</p>
        <p style="color: var(--color-text-muted); font-size: 14px;">${planeta.description}</p>
      `;

      // Ao clicar no card, abre o modal com os detalhes completos
      card.addEventListener('click', () => abrirModal(planeta));
      listaPlanetas.appendChild(card);
    });
  }

  // 2. BUSCA E FILTRO
  function filtrarPlanetas() {
    const termo = buscaInput ? buscaInput.value.toLowerCase() : '';
    const categoria = filtroSelect ? filtroSelect.value : 'todos';

    const filtrados = planetsData.filter((p) => {
      const bateNome = p.name.toLowerCase().includes(termo);
      const bateCategoria = categoria === 'todos' || p.category === categoria;
      return bateNome && bateCategoria;
    });

    renderCards(filtrados);
  }

  if (buscaInput) buscaInput.addEventListener('input', filtrarPlanetas);
  if (filtroSelect) filtroSelect.addEventListener('change', filtrarPlanetas);

  // 3. MODAL DE DETALHES
  function abrirModal(planeta) {
    if (!modal) return;
    document.getElementById('modal-nome').textContent = planeta.name;
    document.getElementById('modal-classificacao').textContent = planeta.classification;
    document.getElementById('modal-diametro').textContent = planeta.diameter;
    document.getElementById('modal-massa').textContent = planeta.mass;
    document.getElementById('modal-temperatura').textContent = planeta.temperature;
    document.getElementById('modal-distancia').textContent = planeta.realDistance;
    document.getElementById('modal-orbita').textContent = planeta.orbitalPeriod;
    document.getElementById('modal-rotacao').textContent = planeta.rotationPeriod;
    document.getElementById('modal-satelites').textContent = planeta.moons;

    modal.showModal();
  }

  if (btnFecharModal && modal) {
    btnFecharModal.addEventListener('click', () => modal.close());
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.close(); // Fecha ao clicar fora da caixa
    });
  }

  // 4. FERRAMENTA DE COMPARAÇÃO
  if (select1 && select2) {
    planetsData.forEach((p, index) => {
      select1.add(new Option(p.name, p.id));
      select2.add(new Option(p.name, p.id));
      if (index === 2) select1.value = p.id; // Padrão: Terra
      if (index === 3) select2.value = p.id; // Padrão: Marte
    });
  }

  if (btnComparar && resultadoComparacao) {
    btnComparar.addEventListener('click', () => {
      const p1 = planetsData.find((p) => p.id === select1.value);
      const p2 = planetsData.find((p) => p.id === select2.value);

      if (!p1 || !p2) return;

      resultadoComparacao.innerHTML = `
        <table class="comparacao-tabela">
          <thead>
            <tr>
              <th>Característica</th>
              <th>${p1.name}</th>
              <th>${p2.name}</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Classificação</td><td>${p1.classification}</td><td>${p2.classification}</td></tr>
            <tr><td>Diâmetro</td><td>${p1.diameter}</td><td>${p2.diameter}</td></tr>
            <tr><td>Massa</td><td>${p1.mass}</td><td>${p2.mass}</td></tr>
            <tr><td>Temperatura Média</td><td>${p1.temperature}</td><td>${p2.temperature}</td></tr>
            <tr><td>Distância do Sol</td><td>${p1.realDistance}</td><td>${p2.realDistance}</td></tr>
            <tr><td>Período Orbital</td><td>${p1.orbitalPeriod}</td><td>${p2.orbitalPeriod}</td></tr>
            <tr><td>Rotação</td><td>${p1.rotationPeriod}</td><td>${p2.rotationPeriod}</td></tr>
            <tr><td>Luas</td><td>${p1.moons}</td><td>${p2.moons}</td></tr>
          </tbody>
        </table>
      `;
    });
  }

  // Renderização inicial
  renderCards(planetsData);
}

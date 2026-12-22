window.RISER = window.RISER || {};

window.RISER.initCases = function initCases() {
  const CASES = window.RISER.CASES;
  const casesGrid = document.getElementById('casesGrid');
  if (!casesGrid || !CASES) return;

  function renderCases(filter) {
    const list = filter === 'all' ? CASES : CASES.filter((c) => c.cat === filter);
    casesGrid.innerHTML = list.map((c) => `
      <article class="case-card">
        <span class="case-tag">${c.tag}</span>
        <h4>${c.title}</h4>
        <p>${c.desc}</p>
        <div class="case-foot"><span>${c.foot}</span><span>↗</span></div>
      </article>
    `).join('');
  }

  renderCases('all');
  document.querySelectorAll('.filter-pill').forEach((p) => {
    p.addEventListener('click', () => {
      document.querySelectorAll('.filter-pill').forEach((x) => x.classList.toggle('active', x === p));
      renderCases(p.dataset.filter);
    });
  });
};

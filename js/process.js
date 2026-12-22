window.RISER = window.RISER || {};

window.RISER.initProcess = function initProcess() {
  const STEPS = window.RISER.STEPS;
  const stepPanel = document.getElementById('stepPanel');
  if (!stepPanel || !STEPS) return;

  function renderStep(i) {
    const s = STEPS[i];
    if (!s) return;
    stepPanel.innerHTML = `
      <span class="kicker">${s.kicker}</span>
      <h3>${s.title}</h3>
      <p>${s.desc}</p>
      <div class="deliverable-grid">
        ${s.items.map((item) => `<div class="deliverable-item"><span class="deliv-dot">✓</span><span>${item}</span></div>`).join('')}
      </div>
    `;
  }

  renderStep(0);
  document.querySelectorAll('.step-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.step-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderStep(Number(btn.dataset.step));
    });
  });
};

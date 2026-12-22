window.RISER = window.RISER || {};

window.RISER.initConfigurator = function initConfigurator() {
  const summaryCount = document.getElementById('summaryCount');
  const summaryList = document.getElementById('summaryList');
  const sendConfigBtn = document.getElementById('sendConfigBtn');
  if (!summaryCount || !summaryList || !sendConfigBtn) return;

  function updateConfig() {
    const selected = Array.from(document.querySelectorAll('.pkg-chip.selected'));
    summaryCount.textContent = `${selected.length} ta tanlandi`;
    if (!selected.length) {
      summaryList.innerHTML = '<li>Kamida bitta xizmatni tanlang</li>';
      return;
    }
    summaryList.innerHTML = selected.map((b) => `<li>✓ ${b.dataset.pkg}</li>`).join('');
  }

  updateConfig();
  document.querySelectorAll('.pkg-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      chip.classList.toggle('selected');
      updateConfig();
    });
  });

  sendConfigBtn.addEventListener('click', () => {
    const selected = Array.from(document.querySelectorAll('.pkg-chip.selected')).map((b) => b.dataset.pkg);
    document.getElementById('clientService').value = selected.length === 1 ? selected[0] : 'Kompleks marketing';
    document.getElementById('clientNote').value = selected.length
      ? `Tanlangan yo‘nalishlar: ${selected.join(', ')}`
      : '';
    window.RISER.openModal('briefModal');
  });
};

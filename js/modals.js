window.RISER = window.RISER || {};

window.RISER.initModals = function initModals() {
  function syncModalScrollLock() {
    const hasOpen = document.querySelectorAll('.backdrop.open').length > 0;
    document.body.classList.toggle('modal-open', hasOpen);
  }

  function resetBriefFeedback() {
    const fb = document.getElementById('formFeedback');
    if (fb) {
      fb.classList.remove('show', 'error');
      fb.innerHTML = '';
    }
    document.querySelectorAll('#briefForm .is-invalid').forEach((el) => el.classList.remove('is-invalid'));
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (window.RISER.closeMobileMenu) {
      window.RISER.closeMobileMenu();
    }
    el.classList.add('open');
    syncModalScrollLock();
    if (id === 'briefModal') {
      resetBriefFeedback();
      const card = el.querySelector('.modal-card');
      if (card) card.scrollTop = 0;
      setTimeout(() => {
        const nameInput = document.getElementById('clientName');
        if (nameInput) nameInput.focus({ preventScroll: true });
      }, 80);
    }
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('open');
    syncModalScrollLock();
  }

  window.RISER.openModal = openModal;
  window.RISER.closeModal = closeModal;
  window.RISER.resetBriefFeedback = resetBriefFeedback;

  document.querySelectorAll('[data-close-modal]').forEach((b) => {
    b.addEventListener('click', () => closeModal(b.dataset.closeModal));
  });

  document.querySelectorAll('.backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) {
        bd.classList.remove('open');
        syncModalScrollLock();
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.backdrop.open').forEach((b) => b.classList.remove('open'));
      syncModalScrollLock();
    }
  });

  document.querySelectorAll('[data-open-brief]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.openBrief;
      const note = document.getElementById('clientNote');
      if (val && note) note.value = val;
      openModal('briefModal');
    });
  });

  const zoneOrderBtn = document.getElementById('zoneOrderBtn');
  if (zoneOrderBtn) {
    zoneOrderBtn.addEventListener('click', () => {
      closeModal('zoneModal');
      const key = window.RISER.currentZoneKey;
      if (key && window.RISER.ZONES[key]) {
        document.getElementById('clientService').value = window.RISER.ZONES[key].service;
      }
      openModal('briefModal');
    });
  }
};

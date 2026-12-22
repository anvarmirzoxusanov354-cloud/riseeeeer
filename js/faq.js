window.RISER = window.RISER || {};

window.RISER.initFaq = function initFaq() {
  document.querySelectorAll('.faq-trigger').forEach((tr) => {
    tr.addEventListener('click', () => {
      const item = tr.closest('.faq-item');
      const body = item.querySelector('.faq-body');
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach((other) => {
        other.classList.remove('open');
        other.querySelector('.faq-trigger').setAttribute('aria-expanded', 'false');
        other.querySelector('.faq-body').style.maxHeight = null;
      });
      if (!isOpen) {
        item.classList.add('open');
        tr.setAttribute('aria-expanded', 'true');
        body.style.maxHeight = body.scrollHeight + 'px';
      }
    });
  });
};

window.RISER = window.RISER || {};

window.RISER.initNavbar = function initNavbar() {
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');
  const navWrap = document.querySelector('.nav-wrap');
  if (!menuToggle || !navLinks) return;

  function setMenuOpen(isOpen) {
    navLinks.classList.toggle('open', isOpen);
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Menyuni yopish' : 'Menyuni ochish');
    menuToggle.textContent = isOpen ? '×' : '☰';
  }

  window.RISER.closeMobileMenu = () => setMenuOpen(false);

  menuToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    setMenuOpen(!navLinks.classList.contains('open'));
  });

  navLinks.querySelectorAll('a, button').forEach((el) => {
    el.addEventListener('click', () => setMenuOpen(false));
  });

  document.addEventListener('click', (e) => {
    if (!navLinks.classList.contains('open')) return;
    if (navWrap && !navWrap.contains(e.target)) {
      setMenuOpen(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navLinks.classList.contains('open')) {
      setMenuOpen(false);
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 1080 && navLinks.classList.contains('open')) {
      setMenuOpen(false);
    }
  });
};

document.addEventListener('DOMContentLoaded', () => {
  const R = window.RISER || {};
  if (R.initNavbar) R.initNavbar();
  if (R.initModals) R.initModals();
  if (R.initBriefForm) R.initBriefForm();
  if (R.initDiorama) R.initDiorama();
  if (R.initCases) R.initCases();
  if (R.initProcess) R.initProcess();
  if (R.initConfigurator) R.initConfigurator();
  if (R.initFaq) R.initFaq();
  if (R.initPano) R.initPano();

  // Scroll Reveal
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }
});

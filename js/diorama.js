window.RISER = window.RISER || {};

window.RISER.initDiorama = function initDiorama() {
  const ZONES = window.RISER.ZONES;
  const stage = document.getElementById('dioramaStage');
  const hudTitle = document.getElementById('hudTitle');
  const hudSub = document.getElementById('hudSub');
  const zoneTabs = document.querySelectorAll('.zone-tab');
  const hotspots = document.querySelectorAll('.hotspot');
  const resetZoomBtn = document.getElementById('resetZoomBtn');
  if (!stage || !hudTitle || !hudSub || !resetZoomBtn) return;

  window.RISER.currentZoneKey = 'video';

  function setFocus(key) {
    zoneTabs.forEach((t) => t.classList.toggle('active', t.dataset.focus === key));
    if (key === 'all' || !ZONES[key]) {
      stage.style.transform = 'scale(1) translate(0%, 0%)';
      hudTitle.textContent = '5 ta asosiy zona';
      hudSub.textContent = 'Batafsil ko‘rish uchun ofisdagi nuqtalardan birini tanlang';
      hotspots.forEach((h) => h.classList.remove('active'));
      return;
    }
    const z = ZONES[key];
    window.RISER.currentZoneKey = key;
    stage.style.transform = `scale(${z.scale}) translate(${z.tx}%, ${z.ty}%)`;
    hudTitle.textContent = z.title;
    hudSub.textContent = z.sub;
    hotspots.forEach((h) => h.classList.toggle('active', h.dataset.zone === key));
  }

  function openZone(key) {
    const z = ZONES[key];
    if (!z) return;
    window.RISER.currentZoneKey = key;
    setFocus(key);
    document.getElementById('zoneModalBadge').textContent = z.badge;
    document.getElementById('zoneModalTitle').textContent = z.title;
    document.getElementById('zoneModalDesc').textContent = z.desc;
    document.getElementById('zoneModalList').innerHTML = z.items
      .map((i) => `<li><span class="zone-check">✓</span><span>${i}</span></li>`).join('');
    window.RISER.openModal('zoneModal');
  }

  zoneTabs.forEach((t) => t.addEventListener('click', () => setFocus(t.dataset.focus)));
  resetZoomBtn.addEventListener('click', () => setFocus('all'));
  hotspots.forEach((h) => h.addEventListener('click', () => openZone(h.dataset.zone)));

  document.querySelectorAll('.bento-card').forEach((c) => {
    c.addEventListener('click', () => {
      document.getElementById('diorama').scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => openZone(c.dataset.zone), 320);
    });
  });

  document.querySelectorAll('[data-jump-zone]').forEach((a) => {
    a.addEventListener('click', () => {
      setTimeout(() => setFocus(a.dataset.jumpZone), 280);
    });
  });
};

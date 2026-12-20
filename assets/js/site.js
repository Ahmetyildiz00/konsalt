(() => {
  const y = document.getElementById('yil');
  if (y) y.textContent = new Date().getFullYear();

  // Logo: ana sayfadayken sayfayı yenilemeden en başa çıkar, adresteki #bölüm ekini siler
  const brand = document.querySelector('.top .brand');
  if (brand && brand.pathname === location.pathname) {
    brand.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (location.hash) history.pushState(null, '', location.pathname);
      scrollTo({ top: 0 });
    });
  }

  // Referans şeridi: dokunmatikte basılı tutunca o sıra durur, bırakınca akar (farede CSS :hover yeter)
  const flow = document.querySelector('.flow');
  if (flow) {
    let held = null;
    let row = null;
    const release = () => {
      if (row) row.classList.remove('is-held');
      if (held) held.classList.remove('is-on');
      held = row = null;
    };
    flow.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      release();
      row = e.target.closest('.flow__row');
      if (row) row.classList.add('is-held');
      held = e.target.closest('li');
      if (held) held.classList.add('is-on');
    });
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);
    flow.addEventListener('contextmenu', (e) => { if (row) e.preventDefault(); });
  }

  // Mobil menü
  const burger = document.querySelector('.burger');
  const nav = document.getElementById('nav');
  if (!burger || !nav) return;
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    nav.classList.toggle('is-open', open);
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); burger.focus(); }
  });
})();

(() => {
  const y = document.getElementById('yil');
  if (y) y.textContent = new Date().getFullYear();

  // Referans şeridi: dokunmatikte basılı tutunca durur, bırakınca akar (farede CSS :hover yeter)
  const flow = document.querySelector('.flow');
  if (flow) {
    let held = null;
    const release = () => {
      flow.classList.remove('is-held');
      if (held) held.classList.remove('is-on');
      held = null;
    };
    flow.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      release();
      flow.classList.add('is-held');
      held = e.target.closest('li');
      if (held) held.classList.add('is-on');
    });
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);
    flow.addEventListener('contextmenu', (e) => { if (held) e.preventDefault(); });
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

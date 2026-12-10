(() => {
  const doc = document.documentElement;
  doc.classList.add('js');

  // Year
  const y = document.getElementById('yil');
  if (y) y.textContent = new Date().getFullYear();

  // Mobile menu
  const burger = document.querySelector('.burger');
  const nav = document.getElementById('nav');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    nav.classList.toggle('is-open', open);
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  // Active nav link
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const navIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => navIO.observe(s));

  // Reveal on scroll
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets = document.querySelectorAll('.sec-head, .svc__row, .saha__item, .products li, .steps li, .contact__list, .specs li');
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach((el, i) => {
      el.classList.add('rv');
      el.style.transitionDelay = (i % 4) * 60 + 'ms';
      io.observe(el);
    });
  }

  // Service list: image that follows the cursor (desktop only)
  const float = document.querySelector('.svc__float');
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (float && fine && !reduce) {
    const img = float.querySelector('img');
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
    const loop = () => {
      x += (tx - x) * 0.18; y += (ty - y) * 0.18;
      float.style.transform = `translate3d(${x + 24}px, ${y - 110}px, 0)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(loop) : 0;
    };
    document.querySelectorAll('.svc__row').forEach((row) => {
      row.addEventListener('mouseenter', (e) => {
        img.src = row.dataset.img;
        float.classList.toggle('is-contain', row.hasAttribute('data-contain'));
        if (!float.classList.contains('is-on')) { x = tx = e.clientX; y = ty = e.clientY; }
        float.classList.add('is-on');
        if (!raf) raf = requestAnimationFrame(loop);
      });
      row.addEventListener('mouseleave', () => float.classList.remove('is-on'));
      row.addEventListener('mousemove', (e) => {
        tx = e.clientX; ty = e.clientY;
        if (!raf) raf = requestAnimationFrame(loop);
      });
    });
  }
})();

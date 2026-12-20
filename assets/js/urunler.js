(() => {
  const $ = (id) => document.getElementById(id);
  const cats = [...document.querySelectorAll('.pcat')];
  const tabs = [...document.querySelectorAll('.tabs a')];
  const rows = [...document.querySelectorAll('.pt tbody tr')];
  const q = $('q');
  document.documentElement.classList.add('js');

  /* ---- Arama: Türkçe karakter, nokta/virgül ve büyük/küçük harf farkı gözetmez ---- */
  const norm = (s) => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/(\d)\.(\d)/g, '$1,$2').replace(/×/g, 'x')
    .replace(/(\d),(\d*?)0+(?!\d)/g, (m, a, b) => (b ? a + ',' + b : a))
    .replace(/(\d)\s*(kvar|kva|v|a|µf|uf)(?![a-z])/g, '$1$2').replace(/µ|μ/g, 'u').replace(/\s+/g, ' ').trim();
  const index = rows.map((r) => {
    const cat = r.closest('.pcat');
    const head = r.querySelector('th');
    const table = r.closest('table').previousElementSibling.textContent;
    return ' ' + norm([head.children[0].textContent, head.children[1].textContent, table, cat.querySelector('h2').textContent,
      ...[...r.querySelectorAll('td.long')].map((t) => t.textContent)].join(' '));
  });

  let current = cats[0].id;
  const render = () => {
    const words = norm(q.value).split(' ').filter(Boolean);
    const searching = words.length > 0;
    let n = 0;
    rows.forEach((r, i) => {
      // Sayıyla başlayan kelimeler tam değer başından eşleşir: "5kvar", "25kvar"ı getirmez
      const hit = !searching || words.every((w) => index[i].includes(/^\d/.test(w) ? ' ' + w : w));
      r.hidden = !hit;
      if (hit) n++;
    });
    document.querySelectorAll('.pt').forEach((t) => {
      const empty = !t.querySelector('tbody tr:not([hidden])');
      t.hidden = empty;
      t.previousElementSibling.hidden = empty;
    });
    cats.forEach((c) => { c.hidden = searching ? !c.querySelector('tbody tr:not([hidden])') : c.id !== current; });
    tabs.forEach((t) => {
      if (!searching && t.hash === '#' + current) t.setAttribute('aria-current', 'true');
      else t.removeAttribute('aria-current');
    });
    $('found').hidden = !searching;
    $('found').textContent = n ? n + ' ürün bulundu' : 'Eşleşen ürün yok. Kodu kontrol edin ya da bizi arayın: 0536 516 60 35';
  };
  const show = (id, scroll) => {
    if (!cats.some((c) => c.id === id)) return;
    current = id;
    q.value = '';
    render();
    const tab = tabs.find((t) => t.hash === '#' + id);
    const bar = tab.parentElement;
    bar.scrollLeft = tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2;
    if (scroll) document.querySelector('.cat__in').scrollIntoView();
  };
  tabs.forEach((t) => t.addEventListener('click', (e) => {
    e.preventDefault();
    history.pushState(null, '', t.hash);
    show(t.hash.slice(1), true);
  }));
  addEventListener('popstate', () => show(location.hash.slice(1) || cats[0].id, true));
  q.addEventListener('input', render);
  q.form.addEventListener('submit', (e) => { e.preventDefault(); q.blur(); });

  /* ---- Teklif listesi ---- */
  const KEY = 'konsalt-teklif';
  const byCode = new Map(rows.map((r) => [r.dataset.c, r]));
  let list = new Map();
  try {
    list = new Map(JSON.parse(localStorage.getItem(KEY) || '[]').filter(([c, n]) => byCode.has(c) && n > 0));
  } catch { /* depolama kapalıysa liste yalnızca bu sayfada tutulur */ }
  const nameOf = (c) => byCode.get(c).querySelector('th span').textContent;
  const money = (n, k) => n.toLocaleString('tr-TR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' ' + k;
  const minOf = (c) => +(byCode.get(c).dataset.min || 1);
  const lineOf = (c) => money(byCode.get(c).dataset.p * list.get(c), byCode.get(c).dataset.k);
  // TL ve dolar ayrı toplanır, kur çevrimi yapılmaz
  const total = () => {
    const sum = {};
    list.forEach((n, c) => { const d = byCode.get(c).dataset; sum[d.k] = (sum[d.k] || 0) + d.p * n; });
    return ['₺', '$'].filter((k) => sum[k]).map((k) => money(sum[k], k)).join(' + ');
  };
  const sync = () => {
    try { localStorage.setItem(KEY, JSON.stringify([...list])); } catch { /* yok say */ }
    rows.forEach((r) => {
      const b = r.querySelector('.add');
      const on = list.has(r.dataset.c);
      b.setAttribute('aria-pressed', String(on));
      b.textContent = on ? 'Eklendi' : 'Ekle';
    });
    $('qn').textContent = list.size;
    $('qbar').hidden = list.size === 0;
    document.body.classList.toggle('has-q', list.size > 0);
    const text = 'Merhaba, aşağıdaki ürünler için teklif almak istiyorum:\n\n' +
      [...list].map(([c, n]) => `• ${c} – ${nameOf(c)}: ${n} adet`).join('\n') +
      '\n\nListe toplamı: ' + total();
    $('qtot').textContent = total();
    $('qs').href = 'https://wa.me/905365166035?text=' + encodeURIComponent(text);
  };
  const drawList = () => {
    $('ql').replaceChildren(...[...list].map(([c, n]) => {
      const li = document.createElement('li');
      const t = document.createElement('div');
      const b = document.createElement('b');
      const s = document.createElement('span');
      const p = document.createElement('em');
      b.textContent = c; s.textContent = nameOf(c); p.textContent = lineOf(c); t.append(b, s, p);
      const i = document.createElement('input');
      Object.assign(i, { type: 'number', min: minOf(c), max: 9999, value: n, inputMode: 'numeric' });
      i.setAttribute('aria-label', c + ' adedi');
      i.addEventListener('input', () => { const v = Math.floor(+i.value); if (v >= minOf(c)) { list.set(c, Math.min(v, 9999)); p.textContent = lineOf(c); sync(); } });
      i.addEventListener('blur', () => { i.value = list.get(c); });
      const x = document.createElement('button');
      x.type = 'button'; x.textContent = 'Sil'; x.setAttribute('aria-label', c + ' ürününü listeden sil');
      x.addEventListener('click', () => { list.delete(c); sync(); list.size ? drawList() : $('qd').close(); });
      li.append(t, i, x);
      return li;
    }));
  };
  document.querySelector('.cat__body').addEventListener('click', (e) => {
    const b = e.target.closest('.add');
    if (!b) return;
    const c = b.closest('tr').dataset.c;
    if (list.has(c)) list.delete(c); else list.set(c, minOf(c));
    sync();
  });
  $('qbar').addEventListener('click', () => { drawList(); $('qd').showModal(); });
  $('qx').addEventListener('click', () => $('qd').close());
  $('qd').addEventListener('click', (e) => { if (e.target === $('qd')) $('qd').close(); });
  $('qc').addEventListener('click', () => { list.clear(); sync(); $('qd').close(); });

  show(location.hash.slice(1) || current, false);
  render();
  sync();
})();

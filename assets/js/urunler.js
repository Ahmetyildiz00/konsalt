(() => {
  const $ = (id) => document.getElementById(id);
  const cats = [...document.querySelectorAll('.pcat')];
  const tabs = [...document.querySelectorAll('.tabs a')];
  const rows = [...document.querySelectorAll('.pt tbody tr')];
  const tables = [...document.querySelectorAll('.pt')].map((t) => ({ t, h: t.previousElementSibling, rows: [...t.tBodies[0].rows], open: false, sel: [] }));
  const brandOf = (r) => (r.closest('.pcat').dataset.b || 'prm').toUpperCase();
  const LIMIT = 24;
  const q = $('q');
  document.documentElement.classList.add('js');

  /* ---- Arama: Türkçe karakter, nokta/virgül ve büyük/küçük harf farkı gözetmez ---- */
  const norm = (s) => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/(\d)\.(\d)/g, '$1,$2').replace(/×/g, 'x')
    .replace(/(\d),(\d*?)0+(?!\d)/g, (m, a, b) => (b ? a + ',' + b : a))
    .replace(/(\d)\s*(kvar|kva|kv|v|a|µf|uf|mm)(?![a-z])/g, '$1$2').replace(/µ|μ/g, 'u').replace(/²/g, '2').replace(/–/g, '-').replace(/\s+/g, ' ').trim();
  const index = rows.map((r) => {
    const cat = r.closest('.pcat');
    const head = r.querySelector('th');
    const table = r.closest('table').previousElementSibling.textContent;
    const code = head.children[0].textContent;
    return ' ' + norm([code, code.replace(/\s/g, ''), brandOf(r), head.children[1].textContent, table, cat.querySelector('h2').textContent,
      ...[...r.querySelectorAll('td.long')].map((t) => t.textContent)].join(' '));
  });

  const hitOf = new Map();
  // "240 mm²" araması, 185-300 mm² gibi bu kesiti kapsayan aralıkları da bulur
  const matches = (text, w) => {
    if (text.includes(/^\d/.test(w) ? ' ' + w : w)) return true;
    const mm = w.match(/^(\d+)mm2$/);
    return !!mm && [...text.matchAll(/(\d+)-(\d+)mm2/g)].some((m) => +m[1] <= +mm[1] && +mm[1] <= +m[2]);
  };

  /* ---- Filtreler: yalnızca data-f ile işaretli uzun tablolarda ---- */
  const cell = (r, l) => [...r.cells].find((c) => c.dataset.l === l).textContent;
  const passes = (x, r, skip) => x.sel.every((s) => s === skip || !s.value || cell(r, s.name) === s.value);
  tables.forEach((x) => {
    x.more = document.createElement('button');
    Object.assign(x.more, { type: 'button', className: 'more-rows', hidden: true });
    x.more.addEventListener('click', () => { const n = x.rows.filter((r) => !r.hidden).length; x.open = true; render(); x.rows.filter((r) => !r.hidden)[n].querySelector('.add').focus({ preventScroll: true }); });
    x.t.after(x.more);
    if (!x.t.dataset.f) return;
    x.bar = document.createElement('div');
    x.bar.className = 'filt';
    x.sel = x.t.dataset.f.split('|').map((name) => {
      const label = document.createElement('label');
      const s = document.createElement('select');
      const num = (v) => v.split('–').map((p) => parseFloat(p.replace(',', '.')));
      const vals = [...new Set(x.rows.map((r) => cell(r, name)))];
      if (!isNaN(num(vals[0])[0])) vals.sort((m, n) => num(m)[0] - num(n)[0] || (num(m)[1] || 0) - (num(n)[1] || 0));
      s.name = name;
      s.append(new Option('Tümü', ''), ...vals.map((v) => new Option(v, v)));
      s.addEventListener('change', () => { x.open = false; render(); });
      label.append(name, s);
      x.bar.append(label);
      return s;
    });
    x.count = document.createElement('output');
    x.bar.append(x.count);
    x.h.after(x.bar);
  });

  let current = cats[0].id;
  const render = () => {
    const words = norm(q.value).split(' ').filter(Boolean);
    const searching = words.length > 0;
    let n = 0;
    // Sayıyla başlayan kelimeler tam değer başından eşleşir: "5kvar", "25kvar"ı getirmez
    rows.forEach((r, i) => hitOf.set(r, !searching || words.every((w) => matches(index[i], w))));
    tables.forEach((x) => {
      const hits = x.rows.filter((r) => hitOf.get(r) && (searching || passes(x, r)));
      const cap = x.open || hits.length <= LIMIT + 6 ? hits.length : LIMIT;
      const shown = new Set(hits.slice(0, cap));
      x.rows.forEach((r) => { r.hidden = !shown.has(r); });
      x.more.hidden = cap === hits.length;
      x.more.textContent = 'Kalan ' + (hits.length - cap) + ' ürünü göster';
      x.t.hidden = x.h.hidden = !hits.length;
      n += hits.length;
      if (!x.bar) return;
      x.bar.hidden = searching;
      x.count.textContent = hits.length + ' ürün';
      // Diğer seçimlerle sonuç vermeyen seçenekler kapatılır
      x.sel.forEach((s) => {
        const ok = new Set(x.rows.filter((r) => passes(x, r, s)).map((r) => cell(r, s.name)));
        [...s.options].forEach((o) => { o.disabled = !!o.value && !ok.has(o.value); });
      });
    });
    const brand = $(current).dataset.b || 'prm';
    tabs.forEach((t) => { t.hidden = (t.dataset.b || 'prm') !== brand; });
    document.querySelectorAll('.brands a').forEach((l) => {
      if (!searching && l.dataset.b === brand) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
    });
    document.querySelectorAll('.note').forEach((p) => { p.hidden = searching ? ![...cats].some((c) => (c.dataset.b || 'prm') === p.dataset.b && c.querySelector('tbody tr:not([hidden])')) : p.dataset.b !== brand; });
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
  [...tabs, ...document.querySelectorAll('.brands a')].forEach((t) => t.addEventListener('click', (e) => {
    e.preventDefault();
    history.pushState(null, '', t.hash);
    show(t.hash.slice(1), !t.closest('.brands'));
  }));
  addEventListener('popstate', () => show(location.hash.slice(1) || cats[0].id, true));
  q.addEventListener('input', () => { tables.forEach((x) => { x.open = false; }); render(); });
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
  const priced = (c) => 'p' in byCode.get(c).dataset;
  const lineOf = (c) => !priced(c) ? 'Fiyat teklifte' : money(byCode.get(c).dataset.p * list.get(c), byCode.get(c).dataset.k);
  // TL ve dolar ayrı toplanır, kur çevrimi yapılmaz
  const total = () => {
    const sum = {};
    list.forEach((n, c) => { if (!priced(c)) return; const d = byCode.get(c).dataset; sum[d.k] = (sum[d.k] || 0) + d.p * n; });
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
    const open = [...list.keys()].filter((c) => !priced(c)).length;
    const sum = total();
    const text = 'Merhaba, aşağıdaki ürünler için teklif almak istiyorum:\n\n' +
      [...list].map(([c, n]) => `• ${brandOf(byCode.get(c))} ${c} – ${nameOf(c)}: ${n} adet`).join('\n') +
      (sum ? '\n\nListe toplamı: ' + sum + (open ? ' (' + open + ' ürünün fiyatı hariç)' : '') : '');
    $('qsum').hidden = !sum;
    $('qtot').textContent = sum + (open ? ' + ' + open + ' ürün teklifle' : '');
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

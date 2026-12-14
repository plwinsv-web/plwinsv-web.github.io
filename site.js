(() => {
  const up = document.body.dataset.up, $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // «нашёл» хранится только в браузере посетителя
  let done; try { done = new Set(JSON.parse(localStorage.getItem('found') || '[]')); } catch { done = new Set(); }
  const save = () => { try { localStorage.setItem('found', JSON.stringify([...done])); } catch { } };
  const paint = () => {
    $$('.card').forEach(c => c.classList.toggle('done', done.has(c.dataset.slug)));
    const f = $('.find');
    if (f) { const on = done.has(f.dataset.slug); f.setAttribute('aria-pressed', on); f.textContent = on ? 'Нашёл' : 'Я нашёл этот секрет'; $('.hint').hidden = on; }
    const p = $('.prog');
    if (p) { const t = +p.dataset.total; p.hidden = !done.size; p.querySelector('b').textContent = `Найдено ${done.size} из ${t}`; p.querySelector('i').style.width = Math.min(100, done.size / t * 100) + '%'; }
  };
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) document.body.classList.add('ios');
  paint();
  $('.find')?.addEventListener('click', ev => { const s = ev.currentTarget.dataset.slug; done.has(s) ? done.delete(s) : done.add(s); save(); paint(); });
  $('#hide')?.addEventListener('change', ev => document.body.classList.toggle('hiding', ev.target.checked));

  $('button.play')?.addEventListener('click', ev => {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${ev.currentTarget.dataset.id}?autoplay=1&playsinline=1&rel=0`;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.title = 'Видео'; f.referrerPolicy = 'strict-origin-when-cross-origin';
    ev.currentTarget.replaceWith(f);
  });

  $$('.copy').forEach(b => b.addEventListener('click', async () => {
    const t = b.textContent; try { await navigator.clipboard.writeText(t); } catch { return; }
    b.style.minWidth = b.offsetWidth + 'px'; b.textContent = 'Готово'; setTimeout(() => b.textContent = t, 900);
  }));

  const q = $('#q'), box = $('#found'), norm = s => s.toLowerCase().replace(/ё/g, 'е');
  const base = window.POSTS.map(([s, t, p, x]) => ({ s, t, p, nt: norm(t + ' ' + p), nx: norm(x) }));
  const run = () => {
    // короткая основа слова, чтобы «снайперку» находило «снайперки»
    const w = norm(q.value).split(/[^a-zа-я0-9]+/).filter(Boolean).map(v => v.length > 5 ? v.slice(0, -2) : v.length > 4 ? v.slice(0, -1) : v);
    if (!w.length) { box.hidden = true; return; }
    const r = base.map(p => [w.reduce((n, v) => n < 0 ? n : p.nt.includes(v) ? n + 3 : p.nx.includes(v) ? n + 1 : -1, 0), p]).filter(a => a[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 8);
    box.innerHTML = r.map(([, p]) => `<a href="${up}g/${p.s}.html"><img src="${up}cards/${p.s}-s.webp" alt=""><span>${esc(p.t)}<small>${esc(p.p)}</small></span></a>`).join('') || '<p>Ничего не нашлось. Попробуй другое слово.</p>';
    box.hidden = false;
  };
  q.addEventListener('input', run); q.addEventListener('focus', run);
  q.addEventListener('keydown', ev => { if (ev.key === 'Enter') box.querySelector('a')?.click(); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') box.hidden = true; });
  document.addEventListener('click', ev => { if (!ev.target.closest('.search')) box.hidden = true; });

  // карты и кадры открываются крупно
  const zoom = $('#zoom');
  if (zoom) {
    const zi = zoom.querySelector('img');
    document.addEventListener('click', ev => { const a = ev.target.closest('a.z'); if (!a) return; ev.preventDefault(); zoom.classList.remove('full'); zi.src = a.href; zi.alt = a.querySelector('img').alt; zoom.showModal(); });
    zoom.addEventListener('click', ev => ev.target === zi ? zoom.classList.toggle('full') : zoom.close());
  }

  // карта секретов
  const view = $('#mapview');
  if (view) {
    const inner = $('#mapin'), mc = $('#mapcard'); let z = 1;
    const set = k => { const n = Math.min(5, Math.max(1, k)), cx = (view.scrollLeft + view.clientWidth / 2) / inner.offsetWidth, cy = (view.scrollTop + view.clientHeight / 2) / inner.offsetHeight; z = n; inner.style.width = n * 100 + '%'; view.scrollTo({ left: cx * inner.offsetWidth - view.clientWidth / 2, top: cy * inner.offsetHeight - view.clientHeight / 2, behavior: 'instant' }); };
    if (innerWidth < 720) z = 2; set(z); view.scrollTo({ left: (inner.offsetWidth - view.clientWidth) / 2, top: inner.offsetHeight * .22, behavior: 'instant' });
    $('#zin').onclick = () => set(z * 1.5); $('#zout').onclick = () => set(z / 1.5);
    $$('.p').forEach(p => { p.classList.toggle('done', done.has(p.dataset.slug)); });
    let drag = null, moved = false;
    view.addEventListener('pointerdown', ev => { moved = false; if (ev.pointerType === 'mouse') drag = [ev.clientX, ev.clientY, view.scrollLeft, view.scrollTop]; });
    addEventListener('pointermove', ev => { if (!drag) return; const dx = ev.clientX - drag[0], dy = ev.clientY - drag[1]; if (Math.abs(dx) + Math.abs(dy) > 5) { moved = true; view.classList.add('drag'); } if (moved) view.scrollTo({ left: drag[2] - dx, top: drag[3] - dy, behavior: 'instant' }); });
    addEventListener('pointerup', () => { drag = null; view.classList.remove('drag'); });
    view.addEventListener('dragstart', ev => ev.preventDefault());
    view.addEventListener('click', ev => {
      const p = ev.target.closest('.p'); $$('.p.on').forEach(x => x.classList.remove('on'));
      if (!p || moved) { if (p) ev.preventDefault(); if (!moved) mc.hidden = true; return; }
      ev.preventDefault(); p.classList.add('on'); mc.href = p.href; mc.querySelector('img').src = `pins/${p.dataset.slug}.webp`; mc.querySelector('b').textContent = p.dataset.t; mc.querySelector('small').textContent = p.dataset.s; mc.hidden = false;
    });
    $$('.f').forEach(f => f.addEventListener('click', () => { const on = f.getAttribute('aria-pressed') !== 'true'; f.setAttribute('aria-pressed', on); $$('.p.' + f.dataset.c).forEach(p => p.hidden = !on); }));
    // новые точки появляются сами: карта сверяется с сайтом, место и приближение не сбиваются
    let busy = false, last = Date.now();
    window.freshMap = async () => {
      if (busy || Date.now() - last < 20000) return; busy = true;
      try {
        const r = await fetch('karta.html', { cache: 'no-cache' }); if (!r.ok) return;
        const d = new DOMParser().parseFromString(await r.text(), 'text/html'), now = [...d.querySelectorAll('#mapin .p')];
        last = Date.now(); if (!now.length) return;
        const key = p => [p.getAttribute('href'), p.getAttribute('style'), p.dataset.t, p.dataset.s].join('|');
        if (now.map(key).join() === [...$$('#mapin .p')].map(key).join()) return;
        $$('#mapin .p').forEach(p => p.remove()); mc.hidden = true;
        now.forEach(p => { const b = $('.f.' + p.classList[1]); p.hidden = b?.getAttribute('aria-pressed') === 'false'; p.classList.toggle('done', done.has(p.dataset.slug)); inner.append(document.adoptNode(p)); });
        d.querySelectorAll('.f').forEach(f => { const i = $('.f.' + f.dataset.c + ' i'); if (i) i.textContent = f.querySelector('i').textContent; });
      } catch { } finally { busy = false; }
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) freshMap(); });
    setInterval(() => { if (!document.hidden) freshMap(); }, 300000);
  }
})();

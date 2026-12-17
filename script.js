/* KIRYUHA / XUVRU — vanilla JS, без зависимостей и backend */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tg = window.Telegram && window.Telegram.WebApp;
  const hap = (t = 'light') => { try { tg.HapticFeedback.impactOccurred(t); } catch (e) {} };

  /* ---------- Telegram Mini App (если открыто внутри Телеграма) ---------- */
  if (tg) {
    try { tg.ready(); tg.expand(); } catch (e) {}
    try { tg.disableVerticalSwipes(); } catch (e) {}
  }

  /* ---------- тост ---------- */
  const toastEl = $('#toast');
  let toastTimer;
  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  /* ---------- тема: Dark / Light ---------- */
  const metaTheme = $('#metaTheme');
  let skyOn = root.getAttribute('data-theme') === 'dark';

  function applyTheme(t, save) {
    root.setAttribute('data-theme', t);
    const color = t === 'light' ? '#f4f2ed' : '#0a0a0b';
    if (metaTheme) metaTheme.setAttribute('content', color);
    if (tg) { try { tg.setHeaderColor(color); tg.setBackgroundColor(color); } catch (e) {} }
    if (save) { try { localStorage.setItem('theme', t); } catch (e) {} }
    skyOn = t === 'dark';
    if (skyOn && !looping) { looping = true; requestAnimationFrame(frame); }
  }
  $('#theme').addEventListener('click', () => {
    hap('light');
    applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
  });

  /* ---------- мобильное меню ---------- */
  const sheet = $('#sheet'), menuBtn = $('#menuBtn');
  function setMenu(open) {
    sheet.classList.toggle('open', open);
    sheet.setAttribute('aria-hidden', String(!open));
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.classList.toggle('lock', open);
  }
  menuBtn.addEventListener('click', () => { hap('light'); setMenu(!sheet.classList.contains('open')); });
  $$('a', sheet).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  addEventListener('resize', () => { if (innerWidth > 860) setMenu(false); });

  /* ---------- фото: если загрузилось, прячем букву ---------- */
  const photo = $('#photo');
  const okPhoto = () => { if (photo.naturalWidth) $('#letter').style.display = 'none'; };
  photo.addEventListener('load', okPhoto);
  photo.addEventListener('error', () => photo.remove());
  if (photo.complete) okPhoto();

  /* ---------- появление блоков ---------- */
  const revealIO = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); } });
  }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach(el => revealIO.observe(el));

  const secIO = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); secIO.unobserve(e.target); } });
  }, { threshold: 0.12 });
  $$('.sec').forEach(el => secIO.observe(el));

  /* ---------- подсветка пункта меню ---------- */
  const spyLinks = $$('[data-spy]');
  const spyIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) spyLinks.forEach(a => a.classList.toggle('on', a.dataset.spy === e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => { if (s.id !== 'hero') spyIO.observe(s); });
  new IntersectionObserver(e => { if (e[0].isIntersecting) spyLinks.forEach(a => a.classList.remove('on')); }, { threshold: 0.4 }).observe($('#hero'));

  /* ---------- проекты: аккордеон + подсветка под курсором ---------- */
  const projs = $$('.proj');
  function setProj(p, open) {
    p.classList.toggle('open', open);
    $('.proj-head', p).setAttribute('aria-expanded', String(open));
  }
  projs.forEach(p => {
    $('.proj-head', p).addEventListener('click', () => {
      const willOpen = !p.classList.contains('open');
      projs.forEach(o => setProj(o, false));
      setProj(p, willOpen);
      hap('light');
    });
    p.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = p.getBoundingClientRect();
      p.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      p.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });
  setProj(projs[0], true);

  /* ---------- прокрутка: прогресс, шапка, параллакс, таймлайн ---------- */
  const progress = $('#progress'), top = $('#top'), phw = $('#phw');
  const tl = $('#tl'), tlFill = $('#tlFill'), tlItems = $$('li', tl);
  let ticking = false;

  function onScroll() {
    const y = scrollY;
    const max = root.scrollHeight - innerHeight;
    progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
    top.classList.toggle('scrolled', y > 8);
    if (!reduce && innerWidth < 880) phw.style.setProperty('--py', Math.min(y * 0.1, 50) + 'px');

    const r = tl.getBoundingClientRect();
    const mid = innerHeight * 0.62;
    const fill = Math.min(Math.max(mid - r.top - 8, 0), Math.max(r.height - 16, 0));
    tlFill.style.height = fill + 'px';
    tlItems.forEach(li => li.classList.toggle('on', li.getBoundingClientRect().top < mid));
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- наклон фото ---------- */
  const ph = $('#ph');
  if (!reduce) {
    ph.addEventListener('pointermove', e => {
      const r = ph.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      ph.style.setProperty('--ry', (x * 9) + 'deg');
      ph.style.setProperty('--rx', (-y * 9) + 'deg');
    });
    ['pointerleave', 'pointerup', 'pointercancel'].forEach(ev =>
      ph.addEventListener(ev, () => { ph.style.setProperty('--ry', '0deg'); ph.style.setProperty('--rx', '0deg'); }));
  }

  /* ---------- контакты ---------- */
  const TG = 'https://t.me/xuvru';
  [$('#tgLink'), $('#tgBtn')].forEach(a => a.addEventListener('click', e => {
    hap('medium');
    if (tg) { e.preventDefault(); tg.openTelegramLink(TG); }
  }));
  $('#copyBtn').addEventListener('click', async () => {
    hap('medium');
    try { await navigator.clipboard.writeText('@xuvru'); }
    catch (e) {
      const ta = document.createElement('textarea');
      ta.value = '@xuvru'; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (_) {}
      ta.remove();
    }
    toast('Скопировано: @xuvru');
  });

  /* ---------- футер ---------- */
  $('#year').textContent = new Date().getFullYear();
  $('#toTop').addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  /* ============================================================
     Небо: снег виден только в свете лампы на шнуре (тёмная тема)
     ============================================================ */
  const cv = $('#sky'), ctx = cv.getContext('2d'), bulb = $('#bulb');
  let W, H, T = 0, looping = false;
  const dpr = Math.min(devicePixelRatio || 1, 2);

  function size() {
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size();
  addEventListener('resize', size);

  const N = Math.min(150, Math.floor(innerWidth / 2.8));
  const flakes = Array.from({ length: N }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    r: 0.8 + Math.random() * 1.9, s: 0.35 + Math.random() * 0.9,
    ph: Math.random() * 6.3, sw: 0.3 + Math.random() * 0.8
  }));

  /* лампа: пружина, которую можно оттянуть пальцем или мышью */
  let px = 0, py = 0, vx = 0, vy = 0, drag = false, mx = 0, my = 0, init = false;
  const anchor = () => ({ x: W * 0.8, y: -6 });
  const rest = () => { const a = anchor(); return { x: a.x, y: a.y + Math.max(130, H * 0.24) }; };

  bulb.addEventListener('pointerdown', e => {
    drag = true; mx = e.clientX; my = e.clientY;
    bulb.setPointerCapture(e.pointerId); hap('medium'); e.preventDefault();
  });
  bulb.addEventListener('pointermove', e => { if (drag) { mx = e.clientX; my = e.clientY; } });
  const release = () => { if (drag) { drag = false; hap('light'); } };
  bulb.addEventListener('pointerup', release);
  bulb.addEventListener('pointercancel', release);

  /* лампа включается с миганием */
  const flick = [0, 0.85, 0.1, 0.9, 0, 1];
  function power() {
    if (reduce) return 1;
    const s = Math.max(T - 0.9, 0);
    return s > 1.3 ? 1 : flick[Math.min(5, (s / 0.26) | 0)];
  }

  function frame() {
    if (!skyOn) { looping = false; return; }
    T += 0.016;
    const a = anchor(), r = rest(), pw = power();
    if (!init) { px = r.x; py = r.y; init = true; }
    let tx = r.x, ty = r.y;
    if (drag) {
      tx = mx; ty = Math.max(my, a.y + 60);
      const dx = tx - a.x, dy = ty - a.y, dist = Math.hypot(dx, dy), max = Math.min(H * 0.62, W * 1.05);
      if (dist > max) { tx = a.x + dx / dist * max; ty = a.y + dy / dist * max; }
    } else if (!reduce) { tx += Math.sin(T * 0.7) * W * 0.03; }
    vx = (vx + (tx - px) * 0.055) * (drag ? 0.6 : 0.93);
    vy = (vy + (ty - py) * 0.055) * (drag ? 0.6 : 0.93);
    px += vx; py += vy;
    bulb.style.transform = 'translate(' + (px - 36) + 'px,' + (py - 36) + 'px)';

    ctx.clearRect(0, 0, W, H);
    const R = Math.min(Math.max(W, H) * 0.55, 480);

    const g = ctx.createRadialGradient(px, py, 0, px, py, R);
    g.addColorStop(0, 'rgba(201,164,92,' + (0.15 * pw) + ')');
    g.addColorStop(0.4, 'rgba(201,164,92,' + (0.045 * pw) + ')');
    g.addColorStop(1, 'rgba(201,164,92,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    for (const f of flakes) {
      if (!reduce) { f.y += f.s; f.x += Math.sin(T * f.sw + f.ph) * 0.35; }
      if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
      if (f.x < -6) f.x = W + 6;
      if (f.x > W + 6) f.x = -6;
      const d = Math.hypot(f.x - px, f.y - py), k = Math.max(0, 1 - d / (R * 0.85)), l = k * k * pw;
      const al = 0.12 + 0.88 * l, rad = f.r * (1 + l * 0.5);
      ctx.fillStyle = 'rgba(' + (236 + 19 * l | 0) + ',' + (234 - 4 * l | 0) + ',' + (228 - 40 * l | 0) + ',' + al + ')';
      ctx.beginPath(); ctx.arc(f.x, f.y, rad, 0, 6.283); ctx.fill();
    }

    ctx.strokeStyle = 'rgba(241,240,236,.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(px, py - 9); ctx.stroke();
    ctx.fillStyle = '#26272b'; ctx.fillRect(px - 5, py - 12, 10, 6);
    ctx.save();
    ctx.shadowColor = '#c9a45c'; ctx.shadowBlur = 24 * pw;
    ctx.fillStyle = 'rgba(255,236,190,' + (0.3 + 0.7 * pw) + ')';
    ctx.beginPath(); ctx.arc(px, py, 7, 0, 6.283); ctx.fill();
    ctx.restore();

    requestAnimationFrame(frame);
  }

  applyTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', false);
  if (skyOn && !looping) { looping = true; requestAnimationFrame(frame); }
})();

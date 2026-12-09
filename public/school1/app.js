(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- i18n ---------- */
  const DICT = window.NEARA_I18N || {};
  const HTML_LANG = { en: 'en', zh: 'zh-Hant', ja: 'ja' };
  const nodes = $$('[data-i18n],[data-i18n-html],[data-i18n-alt]');
  nodes.forEach(el => {               // remember the English originals
    if (el.dataset.i18n) el._en = el.textContent;
    if (el.dataset.i18nHtml) el._en = el.innerHTML;
    if (el.dataset.i18nAlt) el._enAlt = el.alt;
  });
  let lang = 'en';
  function setLang(next) {
    lang = HTML_LANG[next] ? next : 'en';
    const d = DICT[lang] || {};
    nodes.forEach(el => {
      if (el.dataset.i18n) el.textContent = d[el.dataset.i18n] ?? el._en;
      if (el.dataset.i18nHtml) el.innerHTML = d[el.dataset.i18nHtml] ?? el._en;
      if (el.dataset.i18nAlt) el.alt = d[el.dataset.i18nAlt] ?? el._enAlt;
    });
    document.documentElement.lang = HTML_LANG[lang];
    $$('.lang button').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
    try { localStorage.setItem('neara-lang', lang); } catch {}
    hudRender();
  }
  function initialLang() {
    const q = new URLSearchParams(location.search).get('lang');
    if (q && HTML_LANG[q]) return q;
    try { const s = localStorage.getItem('neara-lang'); if (s) return s; } catch {}
    const n = (navigator.language || '').toLowerCase();
    return n.startsWith('zh') ? 'zh' : n.startsWith('ja') ? 'ja' : 'en';
  }
  $$('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));

  /* ---------- nav ---------- */
  const nav = $('.nav'), menu = $('#menu'), burger = $('#burger');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 20);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  burger.addEventListener('click', () => {
    const open = !menu.classList.contains('open');
    menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', open);
  });
  $$('#menu a').forEach(a => a.addEventListener('click', () => { menu.classList.remove('open'); burger.setAttribute('aria-expanded', false); }));
  const links = new Map($$('#menu a').map(a => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { links.forEach(a => a.classList.remove('active')); links.get(e.target.id)?.classList.add('active'); }
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => spy.observe(s));

  /* ---------- reveal + counters ---------- */
  const countUp = el => {
    const to = parseFloat(el.dataset.count), dec = +(el.dataset.decimals || 0);
    const pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    if (reduce) return;
    const t0 = performance.now(), dur = 1400;
    const tick = t => { const p = Math.min(1, (t - t0) / dur), v = to * (1 - Math.pow(1 - p, 3));
      el.textContent = pre + v.toFixed(dec) + suf; if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };
  const rev = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); $$('[data-count]', e.target).forEach(countUp); rev.unobserve(e.target);
  }), { threshold: .12 });
  $$('.reveal').forEach(el => rev.observe(el));

  /* ---------- hero HUD loop ---------- */
  const hudText = $('#hudText'), hudBox = $('.hud-status'), hudSteps = $$('.hud-steps li');
  const HUD_CLASS = ['', 'alert', 'warn', 'alert', ''], HUD_STEP = [-1, 0, 1, 2, 3];
  let hudI = 0;
  function hudRender() {
    const list = (window.NEARA_HUD || {})[lang] || [];
    if (!hudText || !list.length) return;
    hudText.textContent = list[hudI];
    hudBox.className = 'hud-status ' + HUD_CLASS[hudI];
    hudSteps.forEach((li, i) => li.classList.toggle('on', i <= HUD_STEP[hudI]));
  }
  setInterval(() => { hudI = (hudI + 1) % 5; hudRender(); }, 2600);
  const clock = $('#clock');
  const tickClock = () => clock.textContent = new Date().toTimeString().slice(0, 8);
  tickClock(); setInterval(tickClock, 1000);

  /* ---------- how-it-works stepper ---------- */
  const steps = $$('#flow .step'), bar = $('#flowProgress');
  let si = 0, flowTimer;
  const showStep = i => { si = i; steps.forEach((s, k) => s.classList.toggle('on', k <= i)); bar.style.width = ((i + 1) / steps.length * 100) + '%'; };
  steps.forEach((s, i) => s.addEventListener('mouseenter', () => { showStep(i); clearInterval(flowTimer); }));
  new IntersectionObserver(es => es.forEach(e => {
    clearInterval(flowTimer);
    if (e.isIntersecting) { showStep(0); flowTimer = setInterval(() => showStep((si + 1) % steps.length), 1800); }
  }), { threshold: .3 }).observe($('#flow'));
  if (reduce) showStep(steps.length - 1);

  /* ---------- product views ---------- */
  const viewImg = $('#viewImg');
  const VIEWS = { front: [294, 346], side: [340, 350], back: [317, 350] };
  $$('.view-tabs button').forEach(b => b.addEventListener('click', () => {
    $$('.view-tabs button').forEach(x => x.classList.toggle('on', x === b));
    viewImg.style.opacity = 0;
    setTimeout(() => {
      const v = b.dataset.view; viewImg.src = `/school1/assets/robot-${v}.webp`;
      [viewImg.width, viewImg.height] = VIEWS[v]; viewImg.alt = `Neara robot, ${v} view`; viewImg.style.opacity = 1;
    }, reduce ? 0 : 200);
  }));

  /* ---------- background: radar + sensor network ---------- */
  const cv = $('#bg'), ctx = cv.getContext('2d');
  let W, H, DPR, pts = [], ang = 0, mx = .5, my = .5, raf;
  const resize = () => {
    DPR = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const n = Math.round(Math.min(110, W * H / 14000));
    pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25, g: 0 }));
  };
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    const cx = W * (W > 960 ? .72 : .5) + (mx - .5) * 30, cy = H * .45 + (my - .5) * 30, R = Math.max(W, H) * .55;
    // glow
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    glow.addColorStop(0, 'rgba(56,189,248,.10)'); glow.addColorStop(.5, 'rgba(94,234,212,.03)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    // rings
    ctx.lineWidth = 1;
    for (let r = 90; r < R; r += 110) { ctx.strokeStyle = `rgba(94,234,212,${.09 * (1 - r / R)})`; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); }
    // sweep
    if (ctx.createConicGradient) {
      const sw = ctx.createConicGradient(ang - .9, cx, cy);
      sw.addColorStop(0, 'rgba(94,234,212,0)'); sw.addColorStop(.14, 'rgba(94,234,212,.10)'); sw.addColorStop(.145, 'rgba(94,234,212,0)'); sw.addColorStop(1, 'rgba(94,234,212,0)');
      ctx.fillStyle = sw; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    }
    // points
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
      let d = Math.atan2(p.y - cy, p.x - cx) - ang; d = Math.atan2(Math.sin(d), Math.cos(d));
      if (d < 0 && d > -.12) p.g = 1; p.g *= .985;
    }
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j], dx = a.x - b.x, dy = a.y - b.y, dd = dx * dx + dy * dy;
      if (dd < 15000) { ctx.strokeStyle = `rgba(94,234,212,${(1 - dd / 15000) * (.06 + .25 * Math.max(a.g, b.g))})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    }
    for (const p of pts) {
      ctx.fillStyle = p.g > .3 ? `rgba(255,180,92,${.35 + .6 * p.g})` : 'rgba(143,160,181,.45)';
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.2 + p.g * 1.8, 0, 7); ctx.fill();
    }
    ang += .006; if (ang > Math.PI) ang -= Math.PI * 2;
    if (!reduce) raf = requestAnimationFrame(draw);
  };
  resize(); draw();
  addEventListener('resize', () => { cancelAnimationFrame(raf); resize(); draw(); });
  addEventListener('pointermove', e => { mx = e.clientX / W; my = e.clientY / H; }, { passive: true });
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) draw(); });

  setLang(initialLang());
})();

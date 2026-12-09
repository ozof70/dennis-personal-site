(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- i18n ---------- */
  const DICT = window.NEARA_I18N || {};
  const HTML_LANG = { en: 'en', zh: 'zh-Hant', ja: 'ja' };
  const nodes = $$('[data-i18n],[data-i18n-html],[data-i18n-alt],[data-i18n-ph],[data-i18n-aria]');
  nodes.forEach(el => {               // remember the English originals
    if (el.dataset.i18n) el._en = el.textContent;
    if (el.dataset.i18nHtml) el._en = el.innerHTML;
    if (el.dataset.i18nAlt) el._enAlt = el.alt;
    if (el.dataset.i18nPh) el._enPh = el.placeholder;
    if (el.dataset.i18nAria) el._enAria = el.getAttribute('aria-label');
  });
  let lang = 'en';
  function setLang(next) {
    lang = HTML_LANG[next] ? next : 'en';
    const d = DICT[lang] || {};
    nodes.forEach(el => {
      if (el.dataset.i18n) el.textContent = d[el.dataset.i18n] ?? el._en;
      if (el.dataset.i18nHtml) el.innerHTML = d[el.dataset.i18nHtml] ?? el._en;
      if (el.dataset.i18nAlt) el.alt = d[el.dataset.i18nAlt] ?? el._enAlt;
      if (el.dataset.i18nPh) el.placeholder = d[el.dataset.i18nPh] ?? el._enPh;
      if (el.dataset.i18nAria) el.setAttribute('aria-label', d[el.dataset.i18nAria] ?? el._enAria);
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
    const to = parseFloat(el.dataset.count), dec = +(el.dataset.decimals || 0), suf = el.dataset.suffix || '';
    if (reduce) return;
    const t0 = performance.now(), dur = 1400;
    const tick = t => { const p = Math.min(1, (t - t0) / dur), v = to * (1 - Math.pow(1 - p, 3));
      el.textContent = v.toFixed(dec) + suf; if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };
  const rev = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); $$('[data-count]', e.target).forEach(countUp); rev.unobserve(e.target);
  }), { threshold: .12 });
  $$('.reveal').forEach(el => rev.observe(el));

  /* ---------- hero status loop, drives the 3D robot's face ---------- */
  const hudText = $('#hudText'), hudBox = $('.hud-status');
  const HUD_CLASS = ['', 'warn', 'warn', 'alert', ''];
  const HUD_FACE = [1, 3, 2, 4, 0];          // patrol, checking, chatting, emergency, idle
  let hudI = 0, hudTimer, manualFace = null;
  const setFace = n => {
    $$('.faces button').forEach(b => b.classList.toggle('on', +b.dataset.face === n));
    window.NEARA_FACE = n;
    dispatchEvent(new CustomEvent('neara:face', { detail: n }));
  };
  function hudRender() {
    if (!hudText) return;
    if (manualFace !== null) {
      const b = $(`.faces button[data-face="${manualFace}"]`);
      hudText.textContent = b ? b.textContent : '';
      hudBox.className = 'hud-status ' + (manualFace === 4 ? 'alert' : '');
      return;
    }
    const list = (window.NEARA_HUD || {})[lang] || [];
    hudText.textContent = list[hudI] || '';
    hudBox.className = 'hud-status ' + HUD_CLASS[hudI];
    setFace(HUD_FACE[hudI]);
  }
  hudTimer = setInterval(() => { hudI = (hudI + 1) % 5; hudRender(); }, 2800);
  $$('.faces button').forEach(b => b.addEventListener('click', () => {
    clearInterval(hudTimer); manualFace = +b.dataset.face; setFace(manualFace); hudRender();
  }));

  /* ---------- how-it-works stepper ---------- */
  const steps = $$('#flow .step'), bar = $('#flowProgress');
  let si = 0, flowTimer;
  const showStep = i => { si = i; steps.forEach((s, k) => s.classList.toggle('on', k <= i)); bar.style.width = ((i + 1) / steps.length * 100) + '%'; };
  steps.forEach((s, i) => s.addEventListener('mouseenter', () => { showStep(i); clearInterval(flowTimer); }));
  new IntersectionObserver(es => es.forEach(e => {
    clearInterval(flowTimer);
    if (e.isIntersecting && !reduce) { showStep(0); flowTimer = setInterval(() => showStep((si + 1) % steps.length), 1800); }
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

  /* ---------- custom cursor: crosshair ring + radar ping on click ---------- */
  if (matchMedia('(pointer: fine)').matches && !reduce) {
    const root = document.documentElement, dot = $('.cursor-dot'), ring = $('.cursor-ring');
    let x = -100, y = -100, rx = -100, ry = -100;
    root.classList.add('has-cursor');
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY; dot.style.transform = `translate(${x}px,${y}px)`;
      const t = e.target;
      root.classList.toggle('cursor-drag', !!t.closest?.('#robot3d'));
      root.classList.toggle('cursor-hover', !!t.closest?.('a,button,summary,label,.step,.life figure'));
    }, { passive: true });
    addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      root.classList.add('cursor-down');
      const p = document.createElement('span'); p.className = 'ping'; p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px';
      document.body.append(p); setTimeout(() => p.remove(), 750);
    });
    addEventListener('pointerup', () => root.classList.remove('cursor-down'));
    document.addEventListener('mouseleave', () => { dot.style.opacity = ring.style.opacity = 0; });
    document.addEventListener('mouseenter', () => { dot.style.opacity = ring.style.opacity = ''; });
    const follow = () => { rx += (x - rx) * .2; ry += (y - ry) * .2; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(follow); };
    follow();
  }

  /* ---------- background: a home floor plan with Neara on patrol ---------- */
  const cv = $('#bg'), ctx = cv.getContext('2d');
  // Plan in unit coordinates (1.6 : 1). Walls leave gaps for doors.
  const WALLS = [[0,0,1.6,0],[1.6,0,1.6,1],[1.6,1,0,1],[0,1,0,0],
    [.9,0,.9,.32],[.9,.44,.9,.62],[0,.62,.2,.62],[.34,.62,1.02,.62],[1.16,.62,1.6,.62],[.48,.62,.48,1],[1.24,.62,1.24,1]];
  const FURN = [[.08,.06,.42,.14],[.5,.24,.22,.12],[1.14,.1,.34,.26],[.06,.8,.34,.12],[1.34,.74,.18,.14]];
  const LABELS = [['LIVING',.06,.56],['BEDROOM · RADAR',.98,.56],['KITCHEN',.06,.95],['HALL',.62,.95],['BATH · RADAR',1.3,.95]];
  const RADARS = [[1.56,.04,0],[1.56,.66,1.2]];
  const PATH = [[.3,.34],[.62,.46],[.8,.38],[.72,.2],[.3,.22],[.18,.44],[.27,.7],[.38,.86],[.27,.72],[.3,.34]];
  let W, H, DPR, S, ox, oy, raf, t0 = performance.now(), trail = [];
  const resize = () => {
    DPR = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    S = Math.max(W / 1.5, H / .9); ox = (W - 1.6 * S) / 2; oy = (H - S) / 2;
  };
  const P = (u, v, dy) => [ox + u * S, oy + v * S + dy];
  const along = (t) => {   // position on the patrol loop, t in [0,1)
    const seg = PATH.length - 1, f = t * seg, i = Math.floor(f), k = f - i, a = PATH[i], b = PATH[i + 1];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])];
  };
  const draw = (now) => {
    const time = ((now || performance.now()) - t0) / 1000, dy = -Math.min(scrollY * .06, S * .25);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(239,230,216,.075)'; ctx.lineWidth = 2;
    ctx.beginPath(); for (const [a, b, c, d] of WALLS) { const p = P(a, b, dy), q = P(c, d, dy); ctx.moveTo(...p); ctx.lineTo(...q); } ctx.stroke();
    ctx.strokeStyle = 'rgba(239,230,216,.04)'; ctx.lineWidth = 1;
    for (const [a, b, w, h] of FURN) { const p = P(a, b, dy); ctx.strokeRect(p[0], p[1], w * S, h * S); }
    ctx.fillStyle = 'rgba(239,230,216,.09)'; ctx.font = '500 10px "IBM Plex Mono", monospace';
    for (const [l, a, b] of LABELS) ctx.fillText(l, ...P(a, b, dy));
    // radar pings in private rooms
    for (const [a, b, off] of RADARS) {
      const c = P(a, b, dy), ph = ((time + off) % 3) / 3;
      ctx.fillStyle = 'rgba(255,179,71,.35)'; ctx.beginPath(); ctx.arc(c[0], c[1], 3, 0, 7); ctx.fill();
      for (const k of [0, .33]) { const pp = (ph + k) % 1;
        ctx.strokeStyle = `rgba(255,179,71,${.16 * (1 - pp)})`; ctx.beginPath(); ctx.arc(c[0], c[1], pp * S * .5, Math.PI * .5, Math.PI); ctx.stroke(); }
    }
    // Neara on patrol
    const [u, v, ang] = along((time / 46) % 1), r = P(u, v, dy);
    trail.push(r); if (trail.length > 70) trail.shift();
    for (let i = 1; i < trail.length; i++) { ctx.strokeStyle = `rgba(255,179,71,${.12 * i / trail.length})`; ctx.beginPath(); ctx.moveTo(...trail[i - 1]); ctx.lineTo(...trail[i]); ctx.stroke(); }
    const cone = ctx.createRadialGradient(r[0], r[1], 0, r[0], r[1], S * .16);
    cone.addColorStop(0, 'rgba(255,179,71,.14)'); cone.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(r[0], r[1]); ctx.arc(r[0], r[1], S * .16, ang - .5, ang + .5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(239,230,216,.5)'; ctx.beginPath(); ctx.arc(r[0], r[1], 4, 0, 7); ctx.fill();
    if (!reduce) raf = requestAnimationFrame(draw);
  };
  resize(); draw();
  addEventListener('resize', () => { cancelAnimationFrame(raf); resize(); trail = []; draw(); });
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) draw(); });
  if (reduce) addEventListener('scroll', () => draw(), { passive: true });

  /* ---------- pilot sign-up ---------- */
  const form = $('#pilotForm'), msg = $('#formMsg');
  const RULES = {
    name: v => /^[㐀-鿿豈-﫿·・]{2,20}$/.test(v),
    email: v => /^[a-z0-9._%+-]+@(gmail|googlemail)\.com$/i.test(v),
    phone: v => /^\+?\d{8,15}$/.test(v.replace(/[\s()-]/g, '')),
    reason: v => v.length >= 5 && v.length <= 1000,
  };
  const say = (key, cls) => { const m = (window.NEARA_FORM || {})[lang] || window.NEARA_FORM.en; msg.textContent = m[key] || key; msg.className = 'form-msg ' + (cls || ''); };
  form.addEventListener('input', e => e.target.closest('.field')?.classList.remove('invalid'));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    for (const k of Object.keys(RULES)) data[k] = (data[k] || '').trim();
    for (const [k, ok] of Object.entries(RULES)) {
      if (!ok(data[k])) { const f = form.elements[k]; f.closest('.field').classList.add('invalid'); f.focus(); return say(k, 'err'); }
    }
    if (!form.elements.consent.checked) return say('consent', 'err');
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true; say('sending');
    try {
      const res = await fetch('/api/neara/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: data.name, email: data.email, phone: data.phone, reason: data.reason, website: data.website || '', lang }) });
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw Error(j.field || 'err'); }
      form.reset(); form.classList.add('sent'); say('ok', 'ok');
    } catch (err) { say(RULES[err.message] ? err.message : 'err', 'err'); }
    finally { btn.disabled = false; }
  });

  setLang(initialLang());
  // If the 3D module cannot load (offline CDN, old browser), show the still image instead.
  setTimeout(() => { if (!window.NEARA_3D_READY) $('#stage3d')?.classList.add('no-webgl'); }, 8000);
})();

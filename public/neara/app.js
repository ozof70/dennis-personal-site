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
    hudRender();
  }
  function initialLang() {
    const q = new URLSearchParams(location.search).get('lang');
    if (q && HTML_LANG[q]) return q;
    try { const s = localStorage.getItem('neara-lang-v2'); if (s) return s; } catch {}
    // Visitors whose browser prefers Chinese (our Taiwan audience) start in 繁體中文; everyone else in English.
    return (navigator.languages || [navigator.language || '']).some(l => /^zh/i.test(l)) ? 'zh' : 'en';
  }
  // English is the default; a language is remembered only when the visitor picks it.
  $$('.lang button').forEach(b => b.addEventListener('click', () => { setLang(b.dataset.lang); try { localStorage.setItem('neara-lang-v2', b.dataset.lang); } catch {} }));

  /* ---------- nav ---------- */
  const nav = $('.nav'), menu = $('#menu'), burger = $('#burger');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 20);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  burger.addEventListener('click', () => {
    const open = !menu.classList.contains('open');
    menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', open);
  });
  $$('#menu a').forEach(a => a.addEventListener('click', () => { menu.classList.remove('open'); burger.setAttribute('aria-expanded', false); }));
  const links = new Map($$('#menu a').filter(a => a.getAttribute('href').includes('#')).map(a => [a.getAttribute('href').split('#')[1], a]));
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

  /* ---------- how-it-works: the section pins and scrolling walks through the four steps ---------- */
  const howSec = $('#how'), steps = $$('#flow .step'), bar = $('#flowProgress');
  const showStep = (i, p) => {
    steps.forEach((s, k) => { s.classList.toggle('on', k <= i); s.classList.toggle('current', k === i); });
    bar.style.width = (p ?? (i + 1) / steps.length) * 100 + '%';
  };
  if (!howSec) { /* not on this page */ }
  else if (reduce) { howSec.classList.add('static'); showStep(steps.length - 1, 1); }
  else {
    const onHow = () => {
      const r = howSec.getBoundingClientRect(), span = howSec.offsetHeight - innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / span));
      showStep(Math.min(steps.length - 1, Math.floor(p * steps.length * 0.999 + 0.0001)), Math.max(p, 1 / steps.length * 0.25));
      howSec.classList.toggle('done', p > 0.97);
    };
    addEventListener('scroll', onHow, { passive: true }); addEventListener('resize', onHow); onHow();
  }

  /* ---------- product views ---------- */
  const viewImg = $('#viewImg');
  const VIEWS = { front: [294, 346], side: [340, 350], back: [317, 350] };
  $$('.view-tabs button').forEach(b => b.addEventListener('click', () => {
    $$('.view-tabs button').forEach(x => x.classList.toggle('on', x === b));
    viewImg.style.opacity = 0;
    setTimeout(() => {
      const v = b.dataset.view; viewImg.src = `/neara/assets/robot-${v}.webp`;
      [viewImg.width, viewImg.height] = VIEWS[v]; viewImg.alt = `Neara robot, ${v} view`; viewImg.style.opacity = 1;
    }, reduce ? 0 : 200);
  }));

  /* ---------- click effect: a radar ping where you click (normal cursor otherwise) ---------- */
  if (!reduce) {
    addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      for (const delay of [0, 120]) {
        const p = document.createElement('span'); p.className = 'ping'; p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px';
        p.style.animationDelay = delay + 'ms'; document.body.append(p); setTimeout(() => p.remove(), 800 + delay);
      }
    });
  }

  /* ---------- background: a home floor plan with Neara on patrol ---------- */
  const cv = $('#bg'), ctx = cv.getContext('2d');
  // Plan in unit coordinates (1.6 : 1). Walls leave gaps for doors.
  const WALLS = [[0,0,1.6,0],[1.6,0,1.6,1],[1.6,1,0,1],[0,1,0,0],
    [.9,0,.9,.32],[.9,.44,.9,.62],[0,.62,.2,.62],[.34,.62,1.02,.62],[1.16,.62,1.6,.62],[.48,.62,.48,1],[1.24,.62,1.24,1]];
  const FURN = [[.08,.06,.42,.14],[.5,.24,.22,.12],[1.14,.1,.34,.26],[.06,.8,.34,.12],[1.34,.74,.18,.14]];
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
    const time = Math.max(0, ((now || performance.now()) - t0) / 1000), dy = -Math.min(scrollY * .06, S * .25);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(239,230,216,.075)'; ctx.lineWidth = 2;
    ctx.beginPath(); for (const [a, b, c, d] of WALLS) { const p = P(a, b, dy), q = P(c, d, dy); ctx.moveTo(...p); ctx.lineTo(...q); } ctx.stroke();
    ctx.strokeStyle = 'rgba(239,230,216,.04)'; ctx.lineWidth = 1;
    for (const [a, b, w, h] of FURN) { const p = P(a, b, dy); ctx.strokeRect(p[0], p[1], w * S, h * S); }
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

  /* ---------- forms: home-trial application and free waitlist ---------- */
  const EMAIL = v => /^[^\s@<>"']{1,64}@[^\s@<>"']+\.[a-z]{2,24}$/i.test(v) && v.length <= 120;
  const PHONE = v => /^\+?\d{8,15}$/.test(v.replace(/[\s()-]/g, ''));
  const FORMS = [
    { el: $('#pilotForm'), msg: $('#formMsg'), url: '/api/neara/signup', event: 'pilot_submit',
      rules: { name: v => v.length >= 1 && v.length <= 40, email: EMAIL, phone: PHONE, reason: v => v.length >= 5 && v.length <= 1000 },
      body: d => ({ name: d.name, email: d.email, phone: d.phone, reason: d.reason }) },
    { el: $('#waitForm'), msg: $('#waitMsg'), url: '/api/neara/waitlist', event: 'waitlist_submit', okKey: 'okWait',
      radios: ['hardware', 'subscription', 'elder', 'homeTest'],
      rules: { name: v => v.length >= 1 && v.length <= 30, email: EMAIL, phone: v => !v || PHONE(v), note: v => v.length <= 500 },
      body: d => ({ name: d.name, email: d.email, phone: d.phone, note: d.note, hardware: d.hardware, subscription: d.subscription, elder: d.elder, homeTest: d.homeTest }) },
  ];
  for (const F of FORMS) {
    const form = F.el; if (!form) continue;
    const say = (key, cls) => { const m = (window.NEARA_FORM || {})[lang] || window.NEARA_FORM.en; F.msg.textContent = m[key] || m.err; F.msg.className = 'form-msg ' + (cls || ''); };
    form.addEventListener('input', e => e.target.closest('.field, .choices')?.classList.remove('invalid'));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      for (const k of Object.keys(F.rules)) d[k] = (d[k] || '').trim();
      for (const r of F.radios || []) if (!d[r]) { const fs = form.querySelector(`[name="${r}"]`).closest('.choices'); fs.classList.add('invalid'); fs.scrollIntoView({ block: 'center' }); return say(r, 'err'); }
      for (const [k, ok] of Object.entries(F.rules)) if (!ok(d[k])) { const f = form.elements[k]; f.closest('.field').classList.add('invalid'); f.focus(); return say(k, 'err'); }
      if (!form.elements.consent.checked) return say('consent', 'err');
      const btn = form.querySelector('button[type=submit]'); btn.disabled = true; say('sending');
      try {
        const res = await fetch(F.url, { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...F.body(d), website: d.website || '', lang, utm: window.nearaUTM?.() || {} }) });
        if (!res.ok) { const j = await res.json().catch(() => ({})); throw Error(j.field || 'err'); }
        window.nearaTrack?.(F.event, F.radios ? { hardware: d.hardware, subscription: d.subscription } : {});
        form.reset(); form.classList.add('sent'); say(F.okKey || 'ok', 'ok');
      } catch (err) { say(err.message, 'err'); }
      finally { btn.disabled = false; }
    });
  }
  // Pre-select plans passed in the link, e.g. /neara/reservation/?hw=kit&sub=light
  const params = new URLSearchParams(location.search);
  const pick = (name, v) => { const r = $(`#waitForm input[name="${name}"][value="${v}"]`); if (r) r.checked = true; };
  if (params.get('hw')) pick('hardware', params.get('hw'));
  if (params.get('sub')) pick('subscription', params.get('sub'));

  /* ---------- market survey: embed the Google Form with the chosen plan pre-filled ---------- */
  const frame = $('#surveyFrame');
  if (frame) {
    const base = 'https://docs.google.com/forms/d/e/1FAIpQLSeT454LUL-VwXbNBxqXaHO2FCdudPbfR0uo2Tg4Ug4Ybs9inA/viewform';
    const pre = new URLSearchParams({ usp: 'pp_url', 'entry.783484950': 'Neara網站' });
    const HW = { basic: '基本機12,990元', kit: '安心套組15,990元' }, SUB = { light: '359元', guardian: '759元' };
    if (HW[params.get('hw')]) pre.set('entry.392915918', HW[params.get('hw')]);
    if (SUB[params.get('sub')]) pre.set('entry.1161720545', SUB[params.get('sub')]);
    frame.src = `${base}?embedded=true&${pre}`;
    const open = $('#surveyOpen'); if (open) open.href = `${base}?${pre}`;
    window.nearaTrack?.('survey_open', { plan: params.get('hw') || params.get('sub') || undefined });
  }

  window.startNearaTerm?.($('#homeTerm'), $('#homeTermBody'));
  setLang(initialLang());
  // If the 3D module cannot load (offline CDN, old browser), show the still image instead.
  setTimeout(() => { if (!window.NEARA_3D_READY) $('#stage3d')?.classList.add('no-webgl'); }, 8000);
})();

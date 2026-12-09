(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SVGNS = 'http://www.w3.org/2000/svg';

  /* ---------- language + menu ---------- */
  const DICT = window.NEARA_I18N || {}, HTML_LANG = { en: 'en', zh: 'zh-Hant', ja: 'ja' };
  const nodes = $$('[data-i18n]');
  nodes.forEach(el => { el._en = el.textContent; });
  const setLang = next => {
    const lang = HTML_LANG[next] ? next : 'en', d = DICT[lang] || {};
    nodes.forEach(el => { el.textContent = d[el.dataset.i18n] ?? el._en; });
    document.documentElement.lang = HTML_LANG[lang];
    $$('.lang button').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
    try { localStorage.setItem('neara-lang', lang); } catch {}
  };
  $$('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  const menu = $('#menu'), burger = $('#burger');
  burger.addEventListener('click', () => { const o = !menu.classList.contains('open'); menu.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); });
  let saved; try { saved = localStorage.getItem('neara-lang'); } catch {}
  const q = new URLSearchParams(location.search).get('lang'), n = (navigator.language || '').toLowerCase();
  setLang(q || saved || (n.startsWith('zh') ? 'zh' : n.startsWith('ja') ? 'ja' : 'en'));

  /* ---------- click ping ---------- */
  if (!reduce) addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    for (const delay of [0, 120]) {
      const p = document.createElement('span'); p.className = 'ping'; p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px';
      p.style.animationDelay = delay + 'ms'; document.body.append(p); setTimeout(() => p.remove(), 800 + delay);
    }
  });

  /* run a callback each time an element enters / leaves the viewport */
  const watch = (el, onIn, onOut, threshold = 0.25) => {
    if (!el) return;
    new IntersectionObserver(([e]) => (e.isIntersecting ? onIn : onOut || (() => {}))(), { threshold }).observe(el);
  };

  /* type text into an element at msPerChar, driven by elapsed time so throttled timers can't slow it down */
  const typeInto = (el, text, msPerChar, isLive = () => true) => new Promise(resolve => {
    const t0 = performance.now();
    const step = () => {
      if (!isLive()) return resolve();
      const n = Math.min(text.length, Math.floor((performance.now() - t0) / msPerChar) + 1);
      el.textContent = text.slice(0, n);
      if (n >= text.length) resolve(); else setTimeout(step, 16);
    };
    step();
  });

  /* ---------- reveal ---------- */
  const rev = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rev.unobserve(e.target); } }), { threshold: .15 });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 4) * 90 + 'ms'; rev.observe(el); });

  /* ---------- architecture diagram: packets travelling along every link ---------- */
  const arch = $$('.diagram svg')[0];
  if (arch && !reduce) {
    $$('path.d-line', arch).forEach((p, i) => {
      const len = p.getTotalLength(), dash = p.classList.contains('d-dash');
      const dot = document.createElementNS(SVGNS, 'circle');
      dot.setAttribute('r', p.classList.contains('d-strong') ? 4.5 : 3.2);
      dot.setAttribute('class', 'd-packet' + (dash ? ' slow' : ''));
      const m = document.createElementNS(SVGNS, 'animateMotion');
      m.setAttribute('dur', Math.max(1.4, len / (dash ? 90 : 140)).toFixed(2) + 's');
      m.setAttribute('repeatCount', 'indefinite');
      m.setAttribute('begin', (-(i * 0.37) % 2).toFixed(2) + 's');
      m.setAttribute('path', p.getAttribute('d'));
      dot.append(m); arch.append(dot);
    });
  }

  /* ---------- event engine: state machine + live log, in sync ---------- */
  const sm = $$('.diagram svg')[1], body = $('#termBody');
  const S = k => sm && $(`text[data-i18n="sm.${k}"]`, sm)?.closest('g');
  const EVENT_ID = () => 'evt_' + Math.random().toString(16).slice(2, 6);
  const SCRIPTS = [
    // fall in the bathroom, no answer, family relay
    id => [
      ['idle',  `{"ts":"02:14:01.880","type":"heartbeat","battery":0.82,"net":"wifi"}`],
      ['sus',   `{"ts":"02:14:03.120","type":"radar.fall","room":"bathroom","conf":0.91,"event":"${id}"}`],
      ['app',   `{"ts":"02:14:03.410","event":"${id}","state":"APPROACHING","goal":"bathroom_door","eta_s":14}`],
      ['ask',   `{"ts":"02:14:22.050","event":"${id}","state":"ASKING","tts":"您還好嗎？","listen_s":30}`],
      ['alert', `{"ts":"02:14:52.060","event":"${id}","state":"ALERTING","asr":null,"reason":"no_response"}`],
      ['esc',   `{"ts":"02:14:52.300","event":"${id}","notify":["push","line","call"],"to":"daughter","ack_timeout_s":90}`],
      ['esc',   `{"ts":"02:16:22.310","event":"${id}","state":"ESCALATING","to":"son","attempt":2}`],
      ['hand',  `{"ts":"02:16:41.900","event":"${id}","ack":"son","via":"line","state":"HANDED_OFF"}`],
      ['close', `{"ts":"02:16:42.200","event":"${id}","summary":"sent","state":"CLOSED","total_s":159}`],
    ],
    // false alarm, cancelled by voice
    id => [
      ['idle',  `{"ts":"15:02:10.004","type":"heartbeat","battery":0.64,"net":"wifi"}`],
      ['sus',   `{"ts":"15:02:11.730","type":"vision.fall","room":"living","conf":0.72,"event":"${id}"}`],
      ['app',   `{"ts":"15:02:11.900","event":"${id}","state":"APPROACHING","goal":"sofa","eta_s":6}`],
      ['ask',   `{"ts":"15:02:18.120","event":"${id}","state":"ASKING","tts":"您還好嗎？","listen_s":30}`],
      ['can',   `{"ts":"15:02:21.480","event":"${id}","asr":"我沒事","intent":"ok","conf":0.94,"state":"CANCELLED"}`],
      ['idle',  `{"ts":"15:02:21.500","event":"${id}","logged":true,"state":"IDLE"}`],
    ],
  ];
  const highlight = key => { $$('.d-state', sm).forEach(g => g.classList.remove('on')); S(key)?.classList.add('on'); };
  const colour = line => line
    .replace(/("[\w.]+")(:)/g, '<span class="k">$1</span>$2')
    .replace(/:("[^"]*")/g, ':<span class="s">$1</span>')
    .replace(/:(-?\d+(\.\d+)?|null|true)/g, ':<span class="n">$1</span>');
  let running = false, timer = null, scriptIdx = 0;
  const sleep = ms => new Promise(r => { timer = setTimeout(r, ms); });
  async function play() {
    if (running || !body) return; running = true;
    while (running) {
      const lines = SCRIPTS[scriptIdx++ % SCRIPTS.length](EVENT_ID());
      body.innerHTML = '<span class="p">$</span> neara logs --follow event_engine\n';
      for (const [state, line] of lines) {
        if (!running) return;
        highlight(state);
        const row = document.createElement('span'); row.className = 'row'; body.append(row);
        await typeInto(row, line, 3, () => running);
        row.innerHTML = colour(line) + '\n';
        body.scrollTop = body.scrollHeight;
        await sleep(state === 'ask' ? 1600 : 900);
      }
      await sleep(2200);
    }
  }
  const stop = () => { running = false; clearTimeout(timer); };
  if (reduce && body) {
    body.innerHTML = '<span class="p">$</span> neara logs --follow event_engine\n' + SCRIPTS[0]('evt_7f3a').map(([, l]) => colour(l)).join('\n');
  } else watch($('#term'), play, stop, 0.2);

  /* ---------- event engine source types itself out, with syntax colours ---------- */
  const codeBody = $('#codeBody');
  const CODE = `class EventEngine:
    ASK_WINDOW_S = 30        # seconds to answer the voice check
    RELAY_TIMEOUT_S = 90     # seconds before the next family member

    def on_trigger(self, source, confidence):
        self.event = Event.new(source=source, confidence=confidence)
        self.go(State.APPROACHING, goal=safe_viewpoint(source.room))

    def on_arrived(self):
        self.go(State.ASKING)
        self.voice.say("您還好嗎？沒事請說『我沒事』")
        self.timer.start(self.ASK_WINDOW_S, self.on_no_answer)

    def on_speech(self, text, confidence):
        if is_help_word(text):
            return self.alert(reason="help_word")
        if intent(text) == "ok" and confidence >= 0.85:
            return self.go(State.CANCELLED)
        # an unclear answer never cancels: when unsure, escalate
        self.alert(reason="unclear")

    def on_no_answer(self):
        self.alert(reason="no_response")

    def alert(self, reason):
        self.go(State.ALERTING, reason=reason)
        self.relay.start(self.event, timeout_s=self.RELAY_TIMEOUT_S)`;
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const hl = line => {
    const ci = line.indexOf('#'); let code = ci >= 0 ? line.slice(0, ci) : line, cm = ci >= 0 ? line.slice(ci) : '';
    code = esc(code)
      .replace(/("[^"]*")/g, '<span class="st">$1</span>')
      .replace(/\b(class|def|return|if|and|self)\b/g, '<span class="kw">$1</span>')
      .replace(/\b([a-z_]+)(?=\()/g, '<span class="fn">$1</span>')
      .replace(/\b(\d+(\.\d+)?)\b/g, '<span class="nu">$1</span>');
    return code + (cm ? `<span class="cm">${esc(cm)}</span>` : '');
  };
  if (codeBody) {
    const lines = CODE.split('\n');
    if (reduce) codeBody.innerHTML = lines.map(l => `<span class="ln">${hl(l) || ' '}</span>`).join('');
    else {
      let typed = false;
      watch(codeBody, async () => {
        if (typed) return; typed = true;
        for (const l of lines) {
          const row = document.createElement('span'); row.className = 'ln cur'; codeBody.append(row);
          await typeInto(row, l, 5);
          row.innerHTML = hl(l) || ' '; row.classList.remove('cur');
          await new Promise(r => setTimeout(r, l.trim() ? 60 : 140));
        }
        codeBody.lastElementChild?.classList.add('cur');
      }, null, 0.15);
    }
  }

  /* ---------- latency budget fills in order while a clock runs ---------- */
  const budget = $('.budget'), ticker = $('#ticker');
  if (budget && ticker) {
    const segs = $$('span', budget), secs = [2, 20, 30, 5];
    let raf;
    const run = () => {
      if (reduce) { segs.forEach(s => s.classList.add('fill')); ticker.textContent = '57.0 s'; return; }
      segs.forEach(s => s.classList.remove('fill')); cancelAnimationFrame(raf);
      const t0 = performance.now(), scale = 70;          // 1 s of budget = 70 ms on screen
      const tick = now => {
        const t = (now - t0) / scale; let acc = 0;
        segs.forEach((s, i) => { s.classList.toggle('fill', t >= acc); acc += secs[i]; });
        ticker.textContent = Math.min(t, 57).toFixed(1).padStart(4, '0') + ' s';
        if (t < 57) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    watch(budget, run, null, 0.6);
  }

  /* ---------- code layout types itself out ---------- */
  const tree = $('#tree code');
  if (tree && !reduce) {
    const full = tree.textContent; let done = false;
    tree.textContent = '';
    tree.classList.add('typing');
    watch(tree, async () => {
      if (done) return; done = true;
      await typeInto(tree, full, 2);
      tree.textContent = full; tree.classList.remove('typing');
    }, null, 0.2);
  }
})();

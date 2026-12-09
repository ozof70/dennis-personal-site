// Simulated event-engine log, shared by the home page and the Technology page.
window.startNearaTerm = (termEl, body, onState = () => {}) => {
  if (!termEl || !body) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const typeInto = (el, text, msPerChar, isLive) => new Promise(resolve => {
    const t0 = performance.now();
    const step = () => {
      if (!isLive()) return resolve();
      const n = Math.min(text.length, Math.floor((performance.now() - t0) / msPerChar) + 1);
      el.textContent = text.slice(0, n);
      if (n >= text.length) resolve(); else setTimeout(step, 16);
    };
    step();
  });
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
        onState(state);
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
  if (reduce) { body.innerHTML = '<span class="p">$</span> neara logs --follow event_engine\n' + SCRIPTS[0]('evt_7f3a').map(([, l]) => colour(l)).join('\n'); return; }
  new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop()), { threshold: 0.2 }).observe(termEl);
};

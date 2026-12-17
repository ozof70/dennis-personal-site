// Neara motion layer: headings decode in, cards light up under the pointer,
// sections draw a scan line as they arrive, and the hero stats tick live.
// Everything is skipped when the visitor prefers reduced motion.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const GLYPHS = '01<>/[]{}=+*#_-ABCDEFGHJKLMNPRSTUVXYZ';

  /* 1. Headings decode from noise to text the first time they scroll in. */
  const decode = el => {
    if (el.dataset.fxDone) return;
    el.dataset.fxDone = '1';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) nodes.push([walker.currentNode, walker.currentNode.nodeValue]);
    const total = nodes.reduce((n, [, t]) => n + t.length, 0);
    const dur = Math.min(900, 300 + total * 14), t0 = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur);
      let seen = 0;
      for (const [node, text] of nodes) {
        let out = '';
        for (let i = 0; i < text.length; i++, seen++) {
          const ch = text[i];
          out += (seen / total < p || /\s/.test(ch)) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        node.nodeValue = out;
      }
      if (p < 1) requestAnimationFrame(tick);
      else for (const [node, text] of nodes) node.nodeValue = text;
    };
    requestAnimationFrame(tick);
  };
  // A language switch rewrites the text; never decode over it mid-way.
  addEventListener('neara:lang', () => $$('[data-fx-done]').forEach(el => (el.dataset.fxDone = '1')));
  const heads = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { decode(e.target); heads.unobserve(e.target); }
  }), { threshold: 0.6 });
  $$('main h2, .page-hero h1').forEach(h => heads.observe(h));

  /* 2. Sections draw an amber scan line across their top edge when they arrive. */
  const scan = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('fx-scan'); scan.unobserve(e.target); }
  }), { threshold: 0.15 });
  $$('main > section:not(.hero)').forEach(s => { s.classList.add('fx-sec'); scan.observe(s); });

  /* 3. Cards: a soft light follows the pointer and the border picks up the accent. */
  const CARDS = '.card, .price-card, .path, .pipe-node, .scene, .stat, .sw-steps li, .policy-sec, .choice, .member';
  addEventListener('pointermove', e => {
    const c = e.target.closest?.(CARDS);
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${e.clientX - r.left}px`);
    c.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });
  $$(CARDS).forEach(c => c.classList.add('fx-light'));

  /* 4. Staggered entry for grids: children rise in one after another. */
  const grid = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    [...e.target.children].forEach((k, i) => { k.style.transitionDelay = `${i * 70}ms`; k.classList.add('fx-in'); });
    grid.unobserve(e.target);
  }), { threshold: 0.2 });
  $$('.price-cards, .paths, .why-grid, .stats, .pipe, .sw-steps, .team, .tech-facts').forEach(g => {
    [...g.children].forEach(k => { if (!k.classList.contains('reveal')) k.classList.add('fx-rise'); });
    grid.observe(g);
  });

  /* 5. Prices count up from zero the first time they are seen. */
  const money = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    money.unobserve(e.target);
    const node = [...e.target.childNodes].find(n => n.nodeType === 3 && /NT\$[\d,]+/.test(n.nodeValue));
    if (!node) return;
    const full = node.nodeValue, target = +full.match(/NT\$([\d,]+)/)[1].replace(/,/g, ''), t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / 700), v = Math.round(target * (1 - (1 - p) ** 3));
      node.nodeValue = full.replace(/NT\$[\d,]+/, 'NT$' + v.toLocaleString('en-US'));
      if (p < 1) requestAnimationFrame(step); else node.nodeValue = full;
    };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  $$('.price').forEach(p => money.observe(p));
})();

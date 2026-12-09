(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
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
  const menu = document.getElementById('menu'), burger = document.getElementById('burger');
  burger.addEventListener('click', () => { const o = !menu.classList.contains('open'); menu.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); });
  let saved; try { saved = localStorage.getItem('neara-lang'); } catch {}
  const q = new URLSearchParams(location.search).get('lang'), n = (navigator.language || '').toLowerCase();
  setLang(q || saved || (n.startsWith('zh') ? 'zh' : n.startsWith('ja') ? 'ja' : 'en'));
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      for (const delay of [0, 120]) {
        const p = document.createElement('span'); p.className = 'ping'; p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px';
        p.style.animationDelay = delay + 'ms'; document.body.append(p); setTimeout(() => p.remove(), 800 + delay);
      }
    });
  }
})();

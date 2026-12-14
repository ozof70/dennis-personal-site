// UTM capture + event tracking. GA4 loads only when config.js sets NEARA_GA_ID.
(() => {
  const KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  const q = new URLSearchParams(location.search), found = {};
  KEYS.forEach(k => { const v = q.get(k); if (v) found[k] = v.slice(0, 80); });
  try { if (Object.keys(found).length) sessionStorage.setItem('neara-utm', JSON.stringify(found)); } catch {}
  window.nearaUTM = () => { try { return JSON.parse(sessionStorage.getItem('neara-utm') || '{}'); } catch { return {}; } };

  const id = window.NEARA_GA_ID;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { dataLayer.push(arguments); };
  if (id) {
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.append(s);
    gtag('js', new Date()); gtag('config', id, window.nearaUTM());
  }
  // Anonymous first-party counter (no cookies): one id per browser tab session.
  let sid; try { sid = sessionStorage.getItem('neara-sid') || Math.random().toString(36).slice(2, 14); sessionStorage.setItem('neara-sid', sid); } catch { sid = ''; }
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const send = (name, extra = {}) => {
    if (local || navigator.webdriver) return;
    const body = JSON.stringify({ name, path: location.pathname, ref: document.referrer, utm: window.nearaUTM(), sid, ...extra });
    try { fetch('/api/neara/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {}); } catch {}
  };
  send('pageview');
  window.nearaTrack = (name, params = {}) => {
    const p = { page: location.pathname, ...params };
    Object.keys(p).forEach(k => p[k] === undefined && delete p[k]);
    send(name, { plan: params.plan });
    if (id) gtag('event', name, p);
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) console.info('[track]', name, p);
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-track]');
    if (el) nearaTrack(el.dataset.track, { plan: el.dataset.plan, link: el.getAttribute('href') || undefined });
  });
  addEventListener('DOMContentLoaded', () => {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { nearaTrack(en.target.dataset.trackView); io.unobserve(en.target); } }), { threshold: 0.4 });
    document.querySelectorAll('[data-track-view]').forEach(el => io.observe(el));
  });
})();

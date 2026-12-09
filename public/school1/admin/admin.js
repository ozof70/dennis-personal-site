(() => {
  const $ = s => document.querySelector(s);
  const login = $('#login'), panel = $('#panel'), rows = $('#rows');
  let all = [];
  const LANG = { en: 'EN', zh: '中', ja: '日' };
  const fmt = iso => new Date(iso).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const api = async (url, opts = {}) => {
    const res = await fetch(url, { credentials: 'same-origin', ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(Error(body.error || '發生錯誤'), { status: res.status });
    return body;
  };
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  function render() {
    const q = $('#q').value.trim().toLowerCase();
    const list = q ? all.filter(s => [s.name, s.email, s.phone, s.reason].join(' ').toLowerCase().includes(q)) : all;
    $('#n').textContent = list.length;
    $('#empty').hidden = list.length > 0;
    rows.replaceChildren(...list.map(s => {
      const del = el('button', { className: 'del', type: 'button', textContent: '刪除' });
      del.addEventListener('click', async () => {
        if (!confirm(`確定要永久刪除「${s.name}」的報名資料嗎？此動作無法復原。`)) return;
        try { await api('/api/neara/delete', { method: 'POST', body: JSON.stringify({ key: s.key }) }); all = all.filter(x => x.key !== s.key); render(); }
        catch (e) { $('#panelErr').textContent = e.message; }
      });
      return el('tr', {},
        el('td', { className: 'when', textContent: fmt(s.createdAt) }),
        el('td', { textContent: s.name }),
        el('td', {}, el('a', { href: 'mailto:' + s.email, textContent: s.email })),
        el('td', {}, el('a', { href: 'tel:' + s.phone.replace(/[^\d+]/g, ''), textContent: s.phone })),
        el('td', { className: 'reason', textContent: s.reason }),
        el('td', {}, el('span', { className: 'lang-tag', textContent: LANG[s.lang] || s.lang })),
        el('td', {}, del));
    }));
  }

  async function load() {
    $('#panelErr').textContent = '';
    try { all = (await api('/api/neara/signups')).signups; render(); }
    catch (e) { if (e.status === 401) return show(false); $('#panelErr').textContent = e.message; }
  }
  function show(authed) { login.hidden = authed; panel.hidden = !authed; if (authed) load(); else $('#pw').focus(); }

  login.addEventListener('submit', async e => {
    e.preventDefault(); $('#loginErr').textContent = '';
    try { await api('/api/login', { method: 'POST', body: JSON.stringify({ password: $('#pw').value }) }); $('#pw').value = ''; show(true); }
    catch (err) { $('#loginErr').textContent = err.message; }
  });
  $('#logout').addEventListener('click', async () => { await api('/api/logout', { method: 'POST' }).catch(() => {}); all = []; rows.replaceChildren(); show(false); });
  $('#refresh').addEventListener('click', load);
  $('#q').addEventListener('input', render);
  $('#csv').addEventListener('click', () => {
    const esc = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const lines = [['報名時間', '中文姓名', 'Gmail', '電話', '為什麼有興趣', '語言'], ...all.map(s => [fmt(s.createdAt), s.name, s.email, s.phone, s.reason, s.lang])];
    const blob = new Blob(['﻿' + lines.map(r => r.map(esc).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = el('a', { href: URL.createObjectURL(blob), download: `neara-signups-${new Date().toISOString().slice(0, 10)}.csv` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  api('/api/session').then(r => show(!!r.authenticated)).catch(() => show(false));
})();

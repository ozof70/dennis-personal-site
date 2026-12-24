(() => {
  const $ = s => document.querySelector(s);
  const login = $('#login'), panel = $('#panel'), rows = $('#rows'), head = $('#head');
  let data = { waitlist: [], pilot: [], survey: [] }, tab = 'survey';
  const SV = window.NEARA_SURVEY || { questions: [] };
  const svLabel = (q, v) => (q.options?.find(o => o.v === v) || {}).zh || v;
  const svAns = (s, id) => { const q = SV.questions.find(x => x.id === id), v = s.answers?.[id]; if (v === undefined) return ''; return Array.isArray(v) ? v.map(x => svLabel(q, x)).join('、') : q?.type === 'text' ? v : svLabel(q, v); };
  const LANG = { en: 'EN', zh: '中', ja: '日' };
  const HW = { basic: '基本機', kit: '安心套組', software: 'Neara 軟體', undecided: '未決定', none: '不考慮' };
  const SUB = { light: '輕量 359', guardian: '守護 759', sw_basic: '軟體基本版 199', sw_standard: '軟體標準版 399', sw_facility: '軟體機構版 799', none: '不訂閱', undecided: '未決定' };
  const YN = { yes: '是', no: '否', maybe: '可能' };
  const utmText = u => u ? Object.entries(u).map(([k, v]) => `${k.replace('utm_', '')}=${v}`).join(' ') : '';
  const fmt = iso => new Date(iso).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const COLS = {
    waitlist: [
      ['報名時間（台灣）', s => fmt(s.createdAt), 'when'], ['稱呼', s => s.name], ['Email', s => s.email, 'mail'], ['電話', s => s.phone || '—', 'tel'],
      ['方案', s => HW[s.hardware] || s.hardware], ['月費', s => SUB[s.subscription] || s.subscription], ['有 65+ 家人', s => YN[s.elder] || s.elder],
      ['願意居家測試', s => YN[s.homeTest] || s.homeTest], ['備註', s => s.note || '', 'reason'], ['來源', s => utmText(s.utm)], ['語言', s => LANG[s.lang] || s.lang],
    ],
    survey: [
      ['填寫時間（台灣）', s => fmt(s.createdAt), 'when'], ...SV.questions.map(q => [q.q.zh.replace(/（.*?）/g, ''), s => svAns(s, q.id), q.type === 'text' ? 'reason' : '']), ['來源連結', s => utmText(s.utm)],
    ],
    pilot: [
      ['報名時間（台灣）', s => fmt(s.createdAt), 'when'], ['姓名', s => s.name], ['Email', s => s.email, 'mail'], ['電話', s => s.phone, 'tel'],
      ['為什麼有興趣', s => s.reason, 'reason'], ['來源', s => utmText(s.utm)], ['語言', s => LANG[s.lang] || s.lang],
    ],
  };
  const api = async (url, opts = {}) => {
    const res = await fetch(url, { credentials: 'same-origin', ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(Error(body.error || '發生錯誤'), { status: res.status });
    return body;
  };
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  function render() {
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $('#nWait').textContent = data.waitlist.length; $('#nPilot').textContent = data.pilot.length; $('#nSurvey').textContent = data.survey.length;
    renderSurveySummary();
    const cols = COLS[tab], q = $('#q').value.trim().toLowerCase();
    const list = data[tab].filter(s => !q || JSON.stringify(s).toLowerCase().includes(q));
    $('#n').textContent = list.length; $('#empty').hidden = list.length > 0;
    head.replaceChildren(el('tr', {}, ...cols.map(([t]) => el('th', { textContent: t })), el('th')));
    rows.replaceChildren(...list.map(s => {
      const del = el('button', { className: 'del', type: 'button', textContent: '刪除' });
      del.addEventListener('click', async () => {
        if (!confirm(`確定要永久刪除「${s.name}」的資料嗎？此動作無法復原。`)) return;
        try { await api('/api/neara/delete', { method: 'POST', body: JSON.stringify({ key: s.key }) }); data[tab] = data[tab].filter(x => x.key !== s.key); render(); }
        catch (e) { $('#panelErr').textContent = e.message; }
      });
      return el('tr', {}, ...cols.map(([, get, kind]) => {
        const v = get(s) ?? '';
        if (kind === 'mail') return el('td', {}, el('a', { href: 'mailto:' + v, textContent: v }));
        if (kind === 'tel' && v && v !== '—') return el('td', {}, el('a', { href: 'tel:' + v.replace(/[^\d+]/g, ''), textContent: v }));
        return el('td', { className: kind || '', textContent: v });
      }), el('td', {}, del));
    }));
  }

  /* ---------- traffic dashboard ---------- */
  let days = 30;
  const EV = { pageview: '頁面瀏覽', view_pricing: '看到價格區塊', select_plan: '點選方案', survey_open: '開啟問卷', survey_start: '開始作答', survey_complete: '完成問卷', survey_open_external: '在 Google 開啟問卷', waitlist_submit: '完成試用意願登記', pilot_submit: '完成居家測試申請', cta_join_nav: '點導覽列「登記試用」', cta_pricing_hero: '點首頁「了解產品與價格」', cta_waitlist_hero: '點首頁「登記試用意願」', cta_survey: '點「市場調查」', cta_waitlist: '點「試用意願登記」', cta_home_trial: '點「居家測試」' };
  const rowsOf = (tbl, list, label = x => x) => $(tbl).replaceChildren(...(list.length ? list : [['尚無資料', '']]).map(([k, v]) => el('tr', {}, el('td', { textContent: label(k) }), el('td', { textContent: v }))));
  async function loadStats() {
    try {
      const st = await api('/api/neara/stats?days=' + days);
      const signups = data.waitlist.length + data.pilot.length;
      const pct = (a, b) => b ? Math.round(a / b * 1000) / 10 + '%' : '—';
      const K = [[st.visitors, '不重複訪客'], [st.views, '頁面瀏覽'], [st.funnel.pricing, '看過價格'], [st.funnel.surveyDone, '完成問卷'], [signups, '報名總數（全部期間）'], [pct(st.funnel.signup, st.visitors), '訪客 → 報名轉換率']];
      $('#kpis').replaceChildren(...K.map(([v, t]) => el('div', { className: 'kpi' }, el('b', { textContent: v }), el('span', { textContent: t }))));
      const max = Math.max(1, ...st.series.map(d => d.visitors));
      $('#chart').replaceChildren(...st.series.map(d => { const b = el('div'); b.style.height = (d.visitors / max * 100) + '%'; b.dataset.tip = `${d.day.slice(5)}：${d.visitors} 位訪客 · ${d.views} 次瀏覽`; return b; }));
      const F = [['visit', '進站'], ['pricing', '看過價格'], ['plan', '點選方案'], ['survey', '開始問卷'], ['surveyDone', '完成問卷'], ['signup', '完成報名']];
      $('#funnel').replaceChildren(...F.map(([k, t]) => { const v = st.funnel[k] || 0, bar = el('i'); bar.style.width = (st.funnel.visit ? v / st.funnel.visit * 100 : 0) + '%'; return el('div', { className: 'fn' }, el('span', { textContent: t }), el('div', {}, bar), el('em', { textContent: `${v}（${pct(v, st.funnel.visit)}）` })); }));
      rowsOf('#sources', st.sources); rowsOf('#pages', st.pages); rowsOf('#events', st.events, k => EV[k] || k);
    } catch (e) { if (e.status !== 401) $('#panelErr').textContent = '流量資料讀取失敗：' + e.message; }
  }
  document.querySelectorAll('.range button').forEach(b => b.addEventListener('click', () => { days = +b.dataset.days; document.querySelectorAll('.range button').forEach(x => x.classList.toggle('on', x === b)); loadStats(); }));

  // Per-question counts for the market survey: share of respondents who answered each option.
  function renderSurveySummary() {
    const box = $('#svSum'); box.hidden = tab !== 'survey'; if (box.hidden) return;
    const all = data.survey, valid = all.filter(s => s.answers?.elder65 === 'yes');
    const head = el('div', { className: 'box wide' }, el('h3', { textContent: `共 ${all.length} 份回覆，其中 ${valid.length} 份為有效客群（有 65 歲以上家人）` }));
    const cards = SV.questions.filter(q => q.type !== 'text').map(q => {
      const answered = all.filter(s => s.answers?.[q.id] !== undefined);
      const card = el('div', { className: 'box' }, el('h3', {}, q.q.zh, el('small', { textContent: `${answered.length} 人回答` })));
      for (const o of q.options) {
        const n = answered.filter(s => [].concat(s.answers[q.id]).includes(o.v)).length, pct = answered.length ? n / answered.length * 100 : 0, bar = el('i');
        bar.style.width = pct + '%';
        card.append(el('div', { className: 'bar-row' }, el('span', { textContent: o.zh, title: o.zh }), el('div', {}, bar), el('em', { textContent: `${n}（${Math.round(pct)}%）` })));
      }
      return card;
    });
    const comments = all.filter(s => s.answers?.comment).slice(0, 30);
    const cbox = el('div', { className: 'box wide' }, el('h3', { textContent: `開放式建議（${comments.length}）` }), ...comments.map(s => el('p', { className: 'comment', textContent: s.answers.comment })));
    box.replaceChildren(head, ...cards, cbox);
  }

  async function load() {
    $('#panelErr').textContent = '';
    try { const r = await api('/api/neara/signups'); data = { waitlist: r.waitlist || [], pilot: r.signups || [], survey: r.survey || [] }; render(); loadStats(); }
    catch (e) { if (e.status === 401) return show(false); $('#panelErr').textContent = e.message; }
  }
  function show(authed) { login.hidden = authed; panel.hidden = !authed; if (authed) load(); else $('#pw').focus(); }

  login.addEventListener('submit', async e => {
    e.preventDefault(); $('#loginErr').textContent = '';
    try { await api('/api/login', { method: 'POST', body: JSON.stringify({ password: $('#pw').value }) }); $('#pw').value = ''; show(true); }
    catch (err) { $('#loginErr').textContent = err.message; }
  });
  $('#logout').addEventListener('click', async () => { await api('/api/logout', { method: 'POST' }).catch(() => {}); data = { waitlist: [], pilot: [], survey: [] }; rows.replaceChildren(); show(false); });
  $('#refresh').addEventListener('click', load);
  $('#q').addEventListener('input', render);
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; render(); }));
  $('#csv').addEventListener('click', () => {
    const esc = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const cols = COLS[tab];
    const lines = [cols.map(([t]) => t), ...data[tab].map(s => cols.map(([, get]) => get(s)))];
    const blob = new Blob(['﻿' + lines.map(r => r.map(esc).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = el('a', { href: URL.createObjectURL(blob), download: `neara-${tab}-${new Date().toISOString().slice(0, 10)}.csv` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  api('/api/session').then(r => show(!!r.authenticated)).catch(() => show(false));
})();

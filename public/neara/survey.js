// Neara purchase-intent survey: built from window.NEARA_SURVEY (generated from server/survey-schema.mjs).
// Tap-to-answer, five short steps, everything optional except consent and the 65+ question.
(() => {
  const S = window.NEARA_SURVEY, form = document.getElementById('survey');
  if (!S || !form) return;
  const $ = s => form.querySelector(s);
  const T = {
    en: { step: 'Step {n} of {t}', back: 'Back', next: 'Next', submit: 'Send my answers', req: 'Required', skip: 'Everything except the questions marked Required can be skipped.',
      consent: 'I am 18 or older and agree to take part anonymously.', needConsent: 'Please tick the box to continue.', needReq: 'Please answer the required question.', sending: 'Sending…', err: 'Something went wrong. Please try again.', multi: 'Choose any' },
    zh: { step: '第 {n} 步，共 {t} 步', back: '上一步', next: '下一步', submit: '送出問卷', req: '必填', skip: '除了標示「必填」的題目，其餘都可以略過。',
      consent: '我已年滿 18 歲，同意以匿名方式參與本研究。', needConsent: '請先勾選同意，才能繼續。', needReq: '請回答必填題目。', sending: '送出中…', err: '送出失敗，請稍後再試一次。', multi: '可複選' },
    ja: { step: 'ステップ {n} / {t}', back: '戻る', next: '次へ', submit: '回答を送信', req: '必須', skip: '「必須」と書かれた質問以外は飛ばせます。',
      consent: '18 歳以上で、匿名での参加に同意します。', needConsent: '続けるには同意にチェックしてください。', needReq: '必須の質問に回答してください。', sending: '送信中…', err: '送信できませんでした。もう一度お試しください。', multi: '複数選択可' },
  };
  const L = () => ({ 'zh-Hant': 'zh', ja: 'ja' })[document.documentElement.lang] || 'en';
  const t = k => (T[L()] || T.en)[k];
  const params = new URLSearchParams(location.search);
  const answers = {}, steps = S.steps.length;
  let step = 0, consent = false, started = false;

  // Pre-fill from the pricing buttons and from campaign links.
  if (['basic', 'kit'].includes(params.get('hw'))) answers.hardware = params.get('hw');
  if (['light', 'guardian'].includes(params.get('sub'))) answers.subscription = params.get('sub');
  if (['basic', 'standard', 'facility'].includes(params.get('sw'))) { answers.hardware = 'software'; answers.swPlan = params.get('sw'); }
  const src = (window.nearaUTM?.().utm_source || '').toLowerCase();
  const SRC = { facebook: 'facebook', fb: 'facebook', line: 'line', threads: 'threads', instagram: 'instagram', ig: 'instagram' };
  if (SRC[src]) answers.source = SRC[src];

  const touch = () => { if (!started) { started = true; window.nearaTrack?.('survey_start'); } };
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k !== null && k !== undefined)); return e; };

  function question(q) {
    const fs = el('fieldset', { className: 'sv-q' + (q.type === 'scale' ? ' scale' : '') });
    fs.dataset.q = q.id;
    fs.append(el('legend', {}, q.q[L()] || q.q.en, q.required ? el('span', { className: 'sv-req', textContent: t('req') }) : null, q.type === 'multi' ? el('span', { className: 'sv-hint', textContent: t('multi') }) : null));
    if (q.type === 'text') {
      const ta = el('textarea', { rows: 3, maxLength: q.max, value: answers[q.id] || '' });
      ta.addEventListener('input', () => { touch(); answers[q.id] = ta.value; });
      fs.append(ta); return fs;
    }
    const wrap = el('div', { className: 'sv-opts' });
    for (const o of q.options) {
      const multi = q.type === 'multi';
      const input = el('input', { type: multi ? 'checkbox' : 'radio', name: q.id, value: o.v });
      input.checked = multi ? (answers[q.id] || []).includes(o.v) : answers[q.id] === o.v;
      input.addEventListener('change', () => {
        touch(); fs.classList.remove('invalid');
        if (multi) answers[q.id] = [...wrap.querySelectorAll('input:checked')].map(i => i.value);
        else answers[q.id] = o.v;
      });
      // A second tap on a chosen single answer clears it, since nothing is compulsory.
      if (!multi) input.addEventListener('click', e => { if (input.dataset.was === '1') { input.checked = false; delete answers[q.id]; input.dataset.was = '0'; } else { wrap.querySelectorAll('input').forEach(i => i.dataset.was = '0'); input.dataset.was = '1'; } });
      if (!multi && input.checked) input.dataset.was = '1';
      wrap.append(el('label', { className: 'sv-opt' }, input, el('span', { textContent: o[L()] || o.en })));
    }
    fs.append(wrap); return fs;
  }

  function render() {
    $('#svBar').style.width = ((step + 1) / steps * 100) + '%';
    $('#svStepNo').textContent = t('step').replace('{n}', step + 1).replace('{t}', steps);
    $('#svStepName').textContent = S.steps[step][L()] || S.steps[step].en;
    const body = $('#svBody'); body.replaceChildren();
    if (step === 0) {
      const box = el('input', { type: 'checkbox', checked: consent });
      box.addEventListener('change', () => { consent = box.checked; touch(); });
      body.append(el('label', { className: 'consent sv-consent' }, box, el('span', { textContent: t('consent') })), el('p', { className: 'note', textContent: t('skip') }));
    }
    S.questions.filter(q => q.step === step && !q.retired).forEach(q => body.append(question(q)));
    $('#svBack').textContent = t('back'); $('#svNext').textContent = t('next'); $('#svSubmit').textContent = t('submit');
    $('#svBack').hidden = step === 0; $('#svNext').hidden = step === steps - 1; $('#svSubmit').hidden = step !== steps - 1;
    $('#svMsg').textContent = ''; $('#svMsg').className = 'form-msg';
  }
  const say = (k, cls) => { $('#svMsg').textContent = t(k); $('#svMsg').className = 'form-msg ' + (cls || ''); };
  const check = () => {
    if (step === 0 && !consent) { say('needConsent', 'err'); return false; }
    const miss = S.questions.find(q => q.step === step && q.required && !answers[q.id]);
    if (miss) { form.querySelector(`[data-q="${miss.id}"]`)?.classList.add('invalid'); say('needReq', 'err'); return false; }
    return true;
  };
  const go = n => { step = n; render(); form.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  $('#svNext').addEventListener('click', () => { if (check()) go(step + 1); });
  $('#svBack').addEventListener('click', () => go(step - 1));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!check()) return;
    const btn = $('#svSubmit'); btn.disabled = true; say('sending');
    try {
      const res = await fetch('/api/neara/survey', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ consent: true, answers, lang: L(), utm: window.nearaUTM?.() || {} }) });
      if (!res.ok) { const j = await res.json().catch(() => ({})); if (j.field && j.field !== 'consent') { const q = S.questions.find(x => x.id === j.field); if (q) { step = q.step; render(); } } throw Error('err'); }
      window.nearaTrack?.('survey_complete', { plan: answers.hardware });
      form.hidden = true;
      const done = document.getElementById('svDone'); done.hidden = false;
      done.classList.toggle('wants', answers.waitlist === 'yes');
      done.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch { say('err', 'err'); }
    finally { btn.disabled = false; }
  });
  // Pass the chosen plans on to the waitlist link.
  document.getElementById('svDoneCta')?.addEventListener('click', e => {
    const p = new URLSearchParams(); if (['basic', 'kit', 'software'].includes(answers.hardware)) p.set('hw', answers.hardware);
    if (answers.hardware === 'software') { if (['basic', 'standard', 'facility'].includes(answers.swPlan)) p.set('sub', 'sw_' + answers.swPlan); }
    else if (['light', 'guardian'].includes(answers.subscription)) p.set('sub', answers.subscription);
    if ([...p].length) e.currentTarget.href = '/neara/reservation/?' + p;
  });
  addEventListener('neara:lang', render);
  render();
})();

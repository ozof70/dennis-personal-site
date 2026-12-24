// Neara purchase-intent survey: the single source of truth for questions, options and wording.
// The server validates against it; scripts/build.mjs copies it to /neara/survey-schema.js for the page and admin.
// Answers are stored as option codes (v), never as display text, so wording can change safely.
const o = (v, en, zh, ja) => ({ v, en, zh, ja });
const scale = (lo, hi) => [1, 2, 3, 4, 5].map(n => o(String(n), n === 1 ? `1 · ${lo.en}` : n === 5 ? `5 · ${hi.en}` : String(n), n === 1 ? `1 · ${lo.zh}` : n === 5 ? `5 · ${hi.zh}` : String(n), n === 1 ? `1 · ${lo.ja}` : n === 5 ? `5 · ${hi.ja}` : String(n)));
const YND = [o('yes', 'Yes', '願意', 'はい'), o('no', 'No', '不願意', 'いいえ'), o('undecided', 'Not decided', '尚未決定', '未定')];

export const STEPS = [
  { en: 'You and your family', zh: '你與家人', ja: 'あなたとご家族' },
  { en: 'Care today', zh: '目前的照護情況', ja: '現在の介護' },
  { en: 'What Neara offers', zh: 'Neara 的價值', ja: 'Neara について' },
  { en: 'Price and buying', zh: '價格與購買意願', ja: '価格と購入意向' },
  { en: 'What next', zh: '後續', ja: 'これから' },
];

export const SURVEY = [
  // 1 · screening
  { id: 'age', step: 0, type: 'single', q: { en: 'Your age', zh: '你的年齡', ja: '年齢' },
    options: [o('18_34', '18–34', '18–34', '18–34'), o('35_44', '35–44', '35–44', '35–44'), o('45_54', '45–54', '45–54', '45–54'), o('55_64', '55–64', '55–64', '55–64'), o('65p', '65+', '65 以上', '65 歳以上')] },
  { id: 'role', step: 0, type: 'single', q: { en: 'You are answering as', zh: '你主要以什麼身分回答？', ja: '回答者の立場' },
    options: [o('child', 'An adult child', '成年子女', '成人した子ども'), o('carer', 'Another family carer', '其他家庭照護者', 'その他の家族介護者'), o('elder', 'An older adult myself', '長者本人', '高齢者本人'), o('pro', 'A care professional', '長照專業人員', '介護の専門職'), o('other', 'Other', '其他', 'その他')] },
  { id: 'elder65', step: 0, type: 'single', required: true, q: { en: 'Do you have a family member aged 65 or over (or are you 65+)?', zh: '你是否有 65 歲以上的家人，或本人已滿 65 歲？', ja: '65 歳以上のご家族がいますか（またはご自身が 65 歳以上ですか）？' },
    options: [o('yes', 'Yes', '是', 'はい'), o('no', 'No', '否', 'いいえ')] },
  // 2 · care today
  { id: 'living', step: 1, type: 'single', q: { en: 'How do they live now?', zh: '長者目前的居住情況', ja: '現在の住まい方' },
    options: [o('alone', 'Alone', '獨居', '一人暮らし'), o('couple', 'Older couple, caring for each other', '老老照顧', '老老介護'), o('withfamily', 'With adult family', '與成年家人同住', '成人した家族と同居'), o('facility', 'In a care facility', '照護機構', '介護施設'), o('other', 'Other', '其他', 'その他')] },
  { id: 'aloneHours', step: 1, type: 'single', q: { en: 'How long are they home alone on a typical day?', zh: '長者平均每天獨處多久？', ja: '1 日に一人で過ごす時間' },
    options: [o('none', 'Hardly ever', '幾乎沒有', 'ほぼない'), o('lt1', 'Under 1 hour', '未滿 1 小時', '1 時間未満'), o('1_3', '1–3 hours', '1–3 小時', '1〜3 時間'), o('3_8', '3–8 hours', '3–8 小時', '3〜8 時間'), o('gt8', 'Over 8 hours', '超過 8 小時', '8 時間以上'), o('unsure', 'Not sure', '不確定', 'わからない')] },
  { id: 'decision', step: 1, type: 'single', q: { en: 'Do you take part in decisions about care spending?', zh: '你是否參與家庭照護支出的決策？', ja: '介護費用の決定に関わっていますか？' },
    options: [o('main', 'I decide', '主要決策', '自分が決める'), o('shared', 'We decide together', '共同決策', '家族で一緒に決める'), o('advise', 'I give my view', '提供意見', '意見を言う'), o('none', 'Not involved', '沒有參與', '関わっていない')] },
  { id: 'worry', step: 1, type: 'scale', q: { en: 'How much do you worry that they could have an accident alone and not get help in time?', zh: '你有多擔心長者獨處時發生意外、無法及時求助？', ja: '一人のときに事故が起き、すぐに助けを呼べないことがどのくらい心配ですか？' },
    options: scale({ en: 'Not at all', zh: '完全不擔心', ja: 'まったく心配ない' }, { en: 'Very worried', zh: '非常擔心', ja: 'とても心配' }) },
  { id: 'tools', step: 1, type: 'multi', q: { en: 'What do you use today? (any)', zh: '目前使用哪些照護方式？（可複選）', ja: '現在使っているもの（複数可）' },
    options: [o('calls', 'Phone check-ins', '電話探訪', '電話で確認'), o('camera', 'Security camera', '監視器', '見守りカメラ'), o('wearable', 'Watch or panic button', '手錶或求救鈕', '腕時計・緊急ボタン'), o('carer', 'A paid carer', '看護', 'ヘルパー'), o('none', 'Nothing yet', '都沒有', '特になし')] },
  { id: 'gaps', step: 1, type: 'multi', q: { en: 'Where does that fall short? (any)', zh: '目前的方式有哪些不足？（可複選）', ja: '足りないと感じる点（複数可）' },
    options: [o('notimmediate', 'I don\'t hear about problems right away', '無法即時得知異常', '異変をすぐに知れない'), o('wear', 'They won\'t wear a device', '長輩不習慣配戴裝置', '機器を身につけてくれない'), o('coverage', 'Limited coverage', '監視範圍有限', '見守れる範囲が狭い'), o('privacy', 'Privacy', '隱私顧慮', 'プライバシー'), o('cost', 'Cost', '成本', '費用'), o('cantcheck', 'I can\'t check any time', '無法隨時查看', 'いつでも確認できない'), o('fine', 'Nothing really', '沒有明顯不足', '特にない')] },
  // 3 · product value
  { id: 'helpful', step: 2, type: 'scale', q: { en: 'Neara notices a fall, checks in by voice and alerts family. How much would it help your family?', zh: 'Neara 會主動發現跌倒、語音確認並通知家人。你覺得它能改善你家的照護問題嗎？', ja: 'Neara は転倒に気づき、声で確認し、家族に知らせます。ご家庭の役に立ちそうですか？' },
    options: scale({ en: 'Not at all', zh: '完全不能', ja: 'まったく' }, { en: 'A lot', zh: '非常能', ja: 'とても' }) },
  { id: 'features', step: 2, type: 'multi', q: { en: 'Which features matter to you? (any)', zh: '哪些功能對你有價值？（可複選）', ja: '価値を感じる機能（複数可）' },
    options: [o('fall', 'Fall detection', '跌倒偵測', '転倒検知'), o('move', 'Goes over to check', '移動過去查看', '近くまで確認に行く'), o('voice', 'Voice check-in', '語音確認', '声で確認'), o('alert', 'Family alerts', '家屬通知', '家族への通知'), o('log', 'Event history', '事件紀錄', 'イベント記録'), o('companion', 'AI companionship', 'AI 陪伴', 'AI の話し相手'), o('video', 'Video calls', '視訊通話', 'ビデオ通話'), o('guardian', '24/7 guardian center', '24 小時守護中心', '24 時間見守りセンター')] },
  { id: 'elderAccept', step: 2, type: 'single', q: { en: 'Would your parent be willing to have Neara at home?', zh: '你覺得長者本人願意使用 Neara 嗎？', ja: '親御さんは Neara を使ってくれそうですか？' },
    options: [o('1', 'Very unwilling', '非常不願意', 'まったく使わない'), o('2', 'Unwilling', '不太願意', 'あまり使わない'), o('3', 'Neutral', '普通', 'どちらとも'), o('4', 'Willing', '願意', '使う'), o('5', 'Very willing', '非常願意', 'ぜひ使う'), o('unsure', 'Not sure', '不確定', 'わからない')] },
  // 4 · price and buying
  { id: 'likely', step: 3, type: 'single', q: { en: 'If Neara works as described, how likely are you to buy it in the next 12 months?', zh: '假設產品能達到上述功能，未來 12 個月你購買的可能性？', ja: '説明どおりに動くなら、今後 12 か月で購入する可能性は？' },
    options: [o('1', 'Definitely not', '一定不會', '絶対に買わない'), o('2', 'Probably not', '可能不會', 'たぶん買わない'), o('3', 'Not sure', '不確定', 'わからない'), o('4', 'Probably', '可能會', 'たぶん買う'), o('5', 'Definitely', '一定會', '必ず買う')] },
  { id: 'hardware', step: 3, type: 'single', q: { en: 'Which option would you consider?', zh: '你會考慮哪個方案？', ja: '検討するプラン' },
    options: [o('basic', 'Basic robot · NT$12,990', '基本機 · NT$12,990', 'ベーシック · NT$12,990'), o('kit', 'Peace-of-Mind Kit · NT$15,990', '安心套組 · NT$15,990', '安心セット · NT$15,990'), o('software', 'Software only, on my robot vacuum with an old Android phone', '只買軟體（自備掃地機器人＋舊安卓手機）', 'ソフトだけ（手持ちのロボット掃除機と古い Android スマホ）'), o('neither', 'Neither', '皆不考慮', 'どちらも検討しない'), o('needinfo', 'Need more information', '資訊不足', '情報が足りない')] },
  { id: 'subscription', step: 3, type: 'single', q: { en: 'With the hardware, which monthly plan would you pick?', zh: '假設已購買硬體，你會選擇哪個月費方案？', ja: '本体を購入した場合、どの月額プランを選びますか？' },
    options: [o('light', 'Light · NT$359/mo', '輕量方案 · NT$359／月', 'ライト · NT$359/月'), o('guardian', 'Guardian · NT$759/mo', '守護方案 · NT$759／月', 'ガーディアン · NT$759/月'), o('none', 'No monthly plan', '不願訂閱', '月額プランなし'), o('needinfo', 'Need more information', '資訊不足', '情報が足りない')] },
  { id: 'swPlan', step: 3, type: 'single', q: { en: 'If you only bought Neara Software for your robot vacuum, which plan?', zh: '如果只買 Neara 軟體，搭配自己的掃地機器人，你會選哪個方案？', ja: 'お手持ちのロボット掃除機で Neara ソフトだけを使うなら、どのプラン？' },
    options: [o('basic', 'Basic · NT$199/mo', '基本版 · NT$199／月', 'ベーシック · NT$199/月'), o('standard', 'Standard · NT$399/mo', '標準版 · NT$399／月', 'スタンダード · NT$399/月'), o('facility', 'Facility · NT$799/mo', '機構版 · NT$799／月', '施設向け · NT$799/月'), o('none', 'Wouldn\'t buy software only', '不會只買軟體', 'ソフトだけは買わない'), o('noRobot', 'I don\'t have a robot vacuum', '我沒有掃地機器人', 'ロボット掃除機を持っていない')] },
  { id: 'maxHardware', step: 3, type: 'single', q: { en: 'The most you would pay for the hardware', zh: '你可接受的最高硬體價格', ja: '本体に払える上限' },
    options: [o('none', 'Wouldn\'t buy', '不願購買', '買わない'), o('lt5k', 'Under NT$5,000', '5,000 以下', 'NT$5,000 未満'), o('5k_10k', 'NT$5,000–9,999', '5,000–9,999', 'NT$5,000〜9,999'), o('10k_13k', 'NT$10,000–12,989', '10,000–12,989', 'NT$10,000〜12,989'), o('13k_16k', 'NT$12,990–15,989', '12,990–15,989', 'NT$12,990〜15,989'), o('16k_20k', 'NT$15,990–19,999', '15,990–19,999', 'NT$15,990〜19,999'), o('20kp', 'NT$20,000 or more', '20,000 以上', 'NT$20,000 以上'), o('unsure', 'Not sure', '不確定', 'わからない')] },
  { id: 'maxMonthly', step: 3, type: 'single', q: { en: 'The most you would pay per month', zh: '你可接受的最高每月訂閱費', ja: '月額で払える上限' },
    options: [o('none', 'Wouldn\'t pay monthly', '不願付費', '払わない'), o('1_199', 'NT$1–199', '1–199', 'NT$1〜199'), o('200_358', 'NT$200–358', '200–358', 'NT$200〜358'), o('359_758', 'NT$359–758', '359–758', 'NT$359〜758'), o('759_999', 'NT$759–999', '759–999', 'NT$759〜999'), o('1000p', 'NT$1,000 or more', '1,000 以上', 'NT$1,000 以上'), o('unsure', 'Not sure', '不確定', 'わからない')] },
  { id: 'barriers', step: 3, type: 'multi', q: { en: 'What could stop you from buying? (any)', zh: '哪些因素可能讓你不購買？（可複選）', ja: '購入をためらう理由（複数可）' },
    options: [o('hwprice', 'Hardware price', '硬體價格', '本体価格'), o('monthly', 'Monthly fee', '月費', '月額料金'), o('accuracy', 'Accuracy', '偵測準確度', '精度'), o('privacy', 'Privacy', '隱私', 'プライバシー'), o('elder', 'My parent may not accept it', '長者接受度', '親が受け入れるか'), o('service', 'After-sales service', '售後服務', 'アフターサービス'), o('trust', 'Brand trust', '品牌信任', 'ブランドへの信頼'), o('notyet', 'Not on sale yet', '尚未上市', 'まだ発売前')] },
  // 5 · next
  { id: 'waitlist', step: 4, type: 'single', q: { en: 'Would you like to hear about future trials?', zh: '你是否願意另行登記未來產品試用資訊？', ja: '今後の試用情報を受け取りたいですか？' }, options: YND },
  // Retired 24 Dec 2026: the NT$49 amount was replaced by NT$300 / NT$500. Kept so the admin still shows earlier answers.
  { id: 'deposit', step: 4, type: 'single', retired: true, q: { en: 'If a fully refundable NT$49 reservation were offered later, would you take part?', zh: '若未來提供 49 元全額可退款的預約金測試，你是否願意參與？', ja: '全額返金可能な NT$49 の予約金を今後提供する場合、参加しますか？' }, options: YND },
  { id: 'deposit2', step: 4, type: 'single', q: { en: 'If a fully refundable reservation were offered (NT$300 for the software, NT$500 for the robot), would you take part?', zh: '若開放全額可退款的預約金（軟體 300 元、機器人 500 元），你是否願意參與？', ja: '全額返金可能な予約金（ソフト NT$300、ロボット NT$500）がある場合、参加しますか？' }, options: YND },
  { id: 'source', step: 4, type: 'single', q: { en: 'Where did you hear about this survey?', zh: '你從哪裡得知本問卷？', ja: 'このアンケートをどこで知りましたか？' },
    options: [o('facebook', 'Facebook', 'Facebook', 'Facebook'), o('line', 'LINE', 'LINE', 'LINE'), o('threads', 'Threads', 'Threads', 'Threads'), o('instagram', 'Instagram', 'IG', 'Instagram'), o('friends', 'Friends or family', '親友轉發', '友人・家族'), o('website', 'The Neara website', 'Neara 網站', 'Neara のサイト'), o('other', 'Other', '其他', 'その他')] },
  { id: 'comment', step: 4, type: 'text', max: 500, q: { en: 'Anything else about features, price or home care? (optional)', zh: '對產品功能、價格或居家照護還有其他建議嗎？（選填）', ja: '機能・価格・介護についてご意見があれば（任意）' } },
];

// Validate a submission. Unknown questions or options are rejected; unanswered optional questions are dropped.
export function surveyInput(body) {
  const a = body && typeof body.answers === 'object' && body.answers ? body.answers : {};
  if (body?.consent !== true) throw Object.assign(Error('consent'), { field: 'consent' });
  const out = {};
  for (const q of SURVEY) {
    const v = a[q.id];
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) {
      if (q.required) throw Object.assign(Error(q.id), { field: q.id });
      continue;
    }
    const codes = q.options?.map(x => x.v);
    if (q.type === 'multi') {
      if (!Array.isArray(v) || v.length > codes.length || v.some(x => !codes.includes(x))) throw Object.assign(Error(q.id), { field: q.id });
      out[q.id] = [...new Set(v)];
    } else if (q.type === 'text') {
      if (typeof v !== 'string') throw Object.assign(Error(q.id), { field: q.id });
      const t = v.normalize('NFC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, q.max);
      if (t) out[q.id] = t;
    } else {
      if (!codes.includes(v)) throw Object.assign(Error(q.id), { field: q.id });
      out[q.id] = v;
    }
  }
  return out;
}

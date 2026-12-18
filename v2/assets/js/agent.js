/* «راشد»: مساعد رفوفكو الرقمي. يرحّب بالزائر كتابةً، ويسأله: نكمل بالكتابة أو بالصوت؟
   يجيب من معلومات الشركة، ويحسب السعة، ويسجّل الطلب في محادثة بدل نموذج «اتصل بنا».
   يعمل دون خادم. لربطه بنموذج ذكاء اصطناعي حقيقي عرّف window.RFU_AGENT = { endpoint: '/api/agent' }
   فيرسل له كل رسالة لا يفهمها، ويرسل له الطلبات المكتملة. */
import { SYSTEMS, layout } from './model.js';

const fmt = new Intl.NumberFormat('ar-SA-u-nu-latn');
const WA = '966504221133';
const NAME = 'راشد';
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('rfu_' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('rfu_' + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem('rfu_' + k); } catch {} },
};
const norm = s => s.replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).toLowerCase().trim();
const has = (t, words) => words.some(w => t.includes(w));
const nums = t => (t.match(/\d+(\.\d+)?/g) || []).map(Number);

/* ---------- the character (original illustration) ---------- */
const AVATAR = `<svg viewBox="0 0 120 120" aria-hidden="true">
  <defs><clipPath id="av-c"><circle cx="60" cy="60" r="60"/></clipPath></defs>
  <g clip-path="url(#av-c)">
    <rect width="120" height="120" fill="#1B2430"/>
    <path d="M14 124 C18 94 38 84 60 84 C82 84 102 94 106 124Z" fill="#2D6BB0"/>
    <path d="M46 86 L60 104 L74 86" fill="#F7F7F5"/>
    <rect x="50" y="70" width="20" height="18" rx="6" fill="#C99A72"/>
    <ellipse cx="60" cy="56" rx="23" ry="26" fill="#D8A97F"/>
    <path d="M38 60 C38 80 48 84 60 84 C72 84 82 80 82 60 C80 70 74 74 60 74 C46 74 40 70 38 60Z" fill="#2B211B"/>
    <g class="av-eyes"><ellipse cx="51" cy="55" rx="2.6" ry="3.2" fill="#1A1410"/><ellipse cx="69" cy="55" rx="2.6" ry="3.2" fill="#1A1410"/></g>
    <path d="M46 48 Q51 45 56 48 M64 48 Q69 45 74 48" stroke="#2B211B" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <ellipse class="av-mouth" cx="60" cy="69" rx="5" ry="1.6" fill="#7A3E2A"/>
    <path d="M33 44 C33 24 45 16 60 16 C75 16 87 24 87 44Z" fill="#F38B3C"/>
    <rect x="29" y="41" width="62" height="7" rx="3.5" fill="#E2772A"/>
    <rect x="56" y="17" width="8" height="26" rx="3" fill="#FFB377"/>
  </g>
</svg>`;
const FINJAN = `<svg viewBox="0 0 64 64" aria-hidden="true" class="finjan">
  <path class="steam s1" d="M26 22 C22 16 30 12 26 6"/><path class="steam s2" d="M34 22 C30 15 38 11 34 4"/>
  <path d="M14 28 H50 C50 44 42 52 32 52 C22 52 14 44 14 28Z" fill="#F7F1E6" stroke="#C9A36B" stroke-width="2"/>
  <path d="M17 33 H47" stroke="#C9A36B" stroke-width="2"/><path d="M20 38 H44" stroke="#E2772A" stroke-width="1.5" stroke-dasharray="2 3"/>
  <ellipse cx="32" cy="55" rx="14" ry="3" fill="rgba(0,0,0,.18)"/>
</svg>`;
const ICON = {
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="M20 12H5M11 6l-6 6 6 6"/></svg>',
  spk: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path class="w" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};

/* ---------- knowledge ---------- */
const CHIPS = {
  start: ['مستودع جديد', 'أتمتة وشاتل', 'احسب سعة مستودعي', 'صيانة وفحص', 'المعارض والتواصل', 'نشرة أسعار الحديد'],
  after: ['أبي عرض سعر', 'احسب سعة مستودعي', 'أتمتة وشاتل', 'كلّم موظف'],
};
const SHOWROOMS = 'لنا معارض في الرياض وجدة والدمام وأبها، والمصنع في مدينة سدير للصناعة والأعمال.';

export function createAgent({ onCalc, onScroll, reduce }) {
  const root = document.createElement('div');
  root.className = 'ag';
  root.innerHTML = `
    <div class="ag-tease" role="dialog" aria-label="ترحيب ${NAME}" hidden>
      <button class="ag-tx" type="button" aria-label="إغلاق الترحيب">${ICON.x}</button>
      <div class="ag-tease-top">
        <div class="ag-av">${AVATAR}</div>
        <div><b>${NAME}</b><span>مساعد رفوفكو الرقمي</span></div>
        ${FINJAN}
      </div>
      <p class="ag-tease-msg" aria-live="polite"></p>
      <div class="ag-tease-act">
        <button type="button" class="ag-b ag-b-o" data-mode="text">نكمل بالكتابة</button>
        <button type="button" class="ag-b" data-mode="voice">نكمل بالصوت</button>
      </div>
    </div>
    <button class="ag-launch" type="button" aria-label="تحدّث مع ${NAME}" aria-expanded="false"><span class="ag-av">${AVATAR}</span><span class="ag-launch-t">تحدّث مع ${NAME}</span><i class="ag-dot"></i></button>
    <section class="ag-panel" role="dialog" aria-label="محادثة مع ${NAME}" hidden>
      <header class="ag-h">
        <div class="ag-av">${AVATAR}</div>
        <div class="ag-h-t"><b>${NAME}</b><span class="ag-st">مساعد رقمي · يردّ فوراً</span></div>
        <button type="button" class="ag-i ag-music" aria-pressed="false" aria-label="موسيقى هادئة" title="موسيقى هادئة">${ICON.note}</button>
        <button type="button" class="ag-i ag-voice" aria-pressed="false" aria-label="الرد بالصوت" title="الرد بالصوت">${ICON.spk}</button>
        <button type="button" class="ag-i ag-close" aria-label="إغلاق المحادثة">${ICON.x}</button>
      </header>
      <div class="ag-log" role="log" aria-live="polite"></div>
      <div class="ag-chips"></div>
      <form class="ag-in">
        <button type="button" class="ag-i ag-mic" aria-label="تحدّث بصوتك" title="تحدّث بصوتك">${ICON.mic}</button>
        <input type="text" name="m" autocomplete="off" placeholder="اكتب سؤالك هنا…" aria-label="رسالتك إلى ${NAME}">
        <button type="submit" class="ag-i ag-send" aria-label="أرسل">${ICON.send}</button>
      </form>
      <p class="ag-fine">مساعد رقمي يعمل بمعلومات رفوفكو. لا نحفظ اسمك إلا على جهازك. <button type="button" class="ag-forget">انسَ اسمي</button></p>
    </section>`;
  document.body.append(root);
  const $ = s => root.querySelector(s);
  const tease = $('.ag-tease'), launch = $('.ag-launch'), panel = $('.ag-panel'), log = $('.ag-log'), chips = $('.ag-chips');
  const input = $('.ag-in input'), micBtn = $('.ag-mic'), voiceBtn = $('.ag-voice'), musicBtn = $('.ag-music');

  let user = store.get('name');
  let voiceOn = false, flow = null, busy = Promise.resolve();
  const lead = {};

  /* ---------- speech out ---------- */
  const synth = window.speechSynthesis;
  let arVoice = null;
  const pickVoice = () => { const vs = synth?.getVoices() || []; arVoice = vs.find(v => /ar[-_]SA/i.test(v.lang)) || vs.find(v => /^ar/i.test(v.lang)) || null; };
  if (synth) { pickVoice(); synth.onvoiceschanged = pickVoice; }
  function speak(text) {
    if (!voiceOn || !synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[☕👋🙂]/g, ''));
    u.lang = 'ar-SA'; if (arVoice) u.voice = arVoice; u.rate = 1;
    u.onstart = () => root.classList.add('talk'); u.onend = () => root.classList.remove('talk');
    synth.speak(u);
  }
  function setVoice(on) {
    voiceOn = on && !!synth; voiceBtn.setAttribute('aria-pressed', voiceOn); store.set('voice', voiceOn);
    if (!voiceOn) synth?.cancel();
  }

  /* ---------- speech in ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, listening = false;
  if (SR) {
    rec = new SR(); rec.lang = 'ar-SA'; rec.interimResults = true; rec.continuous = false;
    rec.onresult = e => { const r = e.results[e.results.length - 1]; input.value = r[0].transcript; if (r.isFinal) { stopMic(); send(input.value); } };
    rec.onend = stopMic; rec.onerror = stopMic;
  } else micBtn.hidden = true;
  function startMic() { if (!rec) return; synth?.cancel(); try { rec.start(); listening = true; micBtn.classList.add('on'); input.placeholder = 'أسمعك الآن…'; } catch {} }
  function stopMic() { listening = false; micBtn.classList.remove('on'); input.placeholder = 'اكتب سؤالك هنا…'; try { rec?.stop(); } catch {} }
  micBtn.addEventListener('click', () => listening ? stopMic() : startMic());

  /* ---------- gentle ambient music (generated, off by default) ---------- */
  let ac = null, musicNodes = null;
  function music(on) {
    musicBtn.setAttribute('aria-pressed', on);
    if (!on) { if (musicNodes) { musicNodes.g.gain.setTargetAtTime(0, ac.currentTime, .6); setTimeout(() => { musicNodes?.stop(); musicNodes = null; }, 2000); } return; }
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const g = ac.createGain(); g.gain.value = 0; g.connect(ac.destination);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(g);
    const chords = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 207.7, 246.9]];
    const oscs = [0, 1, 2].map(() => { const o = ac.createOscillator(); o.type = 'triangle'; o.connect(lp); o.start(); return o; });
    let ci = 0;
    const step = () => { chords[ci % 4].forEach((f, i) => oscs[i].frequency.setTargetAtTime(f, ac.currentTime, .8)); ci++; };
    step(); const iv = setInterval(step, 4000);
    g.gain.setTargetAtTime(.035, ac.currentTime, 1.2);
    musicNodes = { g, stop() { clearInterval(iv); oscs.forEach(o => o.stop()); g.disconnect(); } };
  }
  musicBtn.addEventListener('click', () => music(musicBtn.getAttribute('aria-pressed') !== 'true'));

  /* ---------- chat rendering ---------- */
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function bubble(who, html) {
    const d = document.createElement('div'); d.className = 'ag-m ag-' + who; d.innerHTML = html;
    log.append(d); log.scrollTop = log.scrollHeight; return d;
  }
  function say(text, opts = {}) {
    busy = busy.then(() => new Promise(res => {
      const t = bubble('bot', '<span class="ag-typing"><i></i><i></i><i></i></span>');
      root.classList.add('talk');
      const wait = reduce ? 80 : Math.min(1400, 380 + text.length * 14);
      setTimeout(() => {
        t.innerHTML = esc(text).replace(/\n/g, '<br>') + (opts.html || '');
        log.scrollTop = log.scrollHeight;
        if (!voiceOn) setTimeout(() => root.classList.remove('talk'), 400);
        speak(text);
        res();
      }, wait);
    }));
    return busy;
  }
  function setChips(list) {
    chips.innerHTML = '';
    (list || []).forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ag-chip'; b.textContent = c; b.addEventListener('click', () => send(c)); chips.append(b); });
  }

  /* ---------- flows ---------- */
  const FLOWS = {
    lead: [
      { k: 'type', ask: () => 'ما نوع طلبك؟', chips: ['مستودع جديد', 'أتمتة وشاتل', 'توسعة أو إعادة ترتيب', 'صيانة وفحص'], skip: false },
      { k: 'city', ask: () => 'في أي مدينة المستودع؟', chips: ['الرياض', 'جدة', 'الدمام', 'مدينة أخرى'], skip: true },
      { k: 'area', ask: () => 'كم مساحته تقريباً بالمتر المربع؟ وإن كنت تعرف الارتفاع الصافي اكتبه معها.', chips: ['لا أعرف بعد'], skip: true },
      { k: 'goods', ask: () => 'ما نوع البضاعة التي ستخزّنها؟', chips: ['أغذية', 'قطع غيار', 'طرود تجارة إلكترونية', 'أدوية'], skip: true },
      { k: 'name', ask: () => 'وش أناديك؟', chips: [], skip: false, when: () => !user },
      { k: 'phone', ask: () => 'وما رقم جوالك ليتواصل معك المهندس المختص؟', chips: [], skip: false },
    ],
    news: [
      { k: 'contact', ask: () => 'أرسل لك ملخصاً أسبوعياً بأسعار الحديد والألمنيوم وأخبار المستودعات. على أي رقم واتساب أو بريد ترسله؟', chips: [], skip: false },
    ],
  };
  function startFlow(name, preset = {}) {
    flow = { name, i: -1 }; Object.assign(lead, preset);
    nextStep();
  }
  function nextStep() {
    const steps = FLOWS[flow.name];
    do { flow.i++; } while (flow.i < steps.length && ((steps[flow.i].when && !steps[flow.i].when()) || lead[steps[flow.i].k]));
    if (flow.i >= steps.length) return finishFlow();
    const s = steps[flow.i];
    say(s.ask()); setChips([...(s.chips || []), ...(s.skip ? ['تخطَّ'] : []), 'إلغاء']);
  }
  function flowInput(text) {
    const s = FLOWS[flow.name][flow.i], t = norm(text);
    if (has(t, ['الغاء', 'الغي', 'خلاص', 'وقف'])) { flow = null; say('تم، ألغيت الطلب. كيف أقدر أخدمك؟'); setChips(CHIPS.start); return; }
    if (s.skip && has(t, ['تخط', 'تخطى', 'لا اعرف', 'ما اعرف', 'بعدين'])) { lead[s.k] = '—'; return nextStep(); }
    if (s.k === 'phone' || s.k === 'contact') {
      const ph = text.replace(/[\s-]/g, '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
      const okPhone = /^(\+?966|0)?5\d{8}$/.test(ph), okMail = s.k === 'contact' && /^\S+@\S+\.\S+$/.test(text.trim());
      if (!okPhone && !okMail) { say(s.k === 'phone' ? 'الرقم غير واضح. اكتبه هكذا: 0501234567' : 'اكتب رقم جوال سعودي مثل 0501234567، أو بريداً إلكترونياً.'); return; }
      lead[s.k] = okPhone ? ph : text.trim();
    } else if (s.k === 'name') {
      if (/\d/.test(text) || text.trim().length < 2) { say('اكتب اسمك من فضلك، مثل: أحمد.'); return; }
      const n = text.replace(/^(اسمي|انا|أنا)\s+/, '').trim().split(/\s+/).slice(0, 2).join(' ');
      user = n; store.set('name', n); lead.name = n;
      say(`تشرّفنا يا ${n} 🙂`);
    } else lead[s.k] = text.trim();
    nextStep();
  }
  function finishFlow() {
    const name = flow.name; flow = null;
    if (name === 'news') {
      const subs = store.get('news') || []; subs.push({ to: lead.contact, at: new Date().toISOString() }); store.set('news', subs);
      post('subscribe', { contact: lead.contact, name: user });
      say(`تم تسجيلك${user ? ' يا ' + user : ''} في نشرة أسعار الحديد والألمنيوم الأسبوعية.`); setChips(CHIPS.after); delete lead.contact; return;
    }
    const lines = ['طلب دراسة مستودع عبر مساعد الموقع', 'النوع: ' + lead.type, lead.city !== '—' && lead.city && 'المدينة: ' + lead.city,
      lead.area !== '—' && lead.area && 'المساحة/المقاسات: ' + lead.area, lead.goods !== '—' && lead.goods && 'البضاعة: ' + lead.goods,
      lead.calc && 'تقدير السعة: ' + lead.calc, 'الاسم: ' + (user || lead.name), 'الجوال: ' + lead.phone].filter(Boolean).join('\n');
    const leads = store.get('leads') || []; leads.push({ ...lead, name: user, at: new Date().toISOString() }); store.set('leads', leads);
    post('lead', { ...lead, name: user, summary: lines });
    say(`سجّلت طلبك يا ${user}. هذا ملخصه:\n${lines.split('\n').slice(1).join('\n')}\nأرسله الآن لمبيعات رفوفكو على واتساب ليصل للمهندس المختص فوراً.`,
      { html: `<a class="ag-wa" href="https://wa.me/${WA}?text=${encodeURIComponent(lines)}" target="_blank" rel="noopener">أرسل الملخص عبر واتساب</a>` });
    setChips(['أتمتة وشاتل', 'المعارض والتواصل', 'نشرة أسعار الحديد']);
    Object.keys(lead).forEach(k => delete lead[k]);
  }
  async function post(kind, data) {
    const ep = window.RFU_AGENT?.endpoint; if (!ep) return null;
    try { const r = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, ...data, page: location.href }) }); return r.ok ? r.json() : null; } catch { return null; }
  }

  /* ---------- intents ---------- */
  function capacity(t) {
    const n = nums(t).filter(v => v >= 3 && v <= 400);
    if (n.length < 2) return false;
    let [L, W, H] = n; if (W > L) [L, W] = [W, L]; H = H && H <= 40 ? H : 10;
    L = Math.min(120, L); W = Math.min(80, W);
    const res = Object.keys(SYSTEMS).map(k => ({ k, n: SYSTEMS[k].name, v: layout(k, L, W, H).total })).sort((a, b) => b.v - a.v);
    lead.area = `${L} × ${W} م، ارتفاع ${H} م`; lead.calc = `${fmt.format(res[0].v)} طبلية (${res[0].n})`;
    say(`مستودع ${L} × ${W} م بارتفاع صافٍ ${H} م يستوعب تقريباً:\n${res.map(r => `• ${r.n}: ${fmt.format(r.v)} طبلية`).join('\n')}\n${onCalc ? 'فتحت لك النموذج ثلاثي الأبعاد على هذه المقاسات. ' : ''}هذا تقدير مبدئي يراجعه مهندسنا.`);
    onCalc?.(res[0].k, L, W, H);
    setChips(['أبي عرض سعر على هذا', 'أتمتة وشاتل', 'كلّم موظف']);
    return true;
  }
  const INTENTS = [
    { k: ['نعم سجل', 'سجل طلب فحص', 'زياره فحص'], run: () => startFlow('lead', { type: 'صيانة وفحص' }) },
    { k: ['سجل طلبي'], run: () => startFlow('lead') },
    { k: ['اسمي '], run: t => { const n = t.replace(/^.*اسمي\s+/, '').split(/\s+/).slice(0, 2).join(' '); user = n; store.set('name', n); say(`أهلاً يا ${n}، تشرّفنا. عن ماذا تبحث اليوم؟`); setChips(CHIPS.start); } },
    { k: ['السلام', 'سلام عليكم'], run: () => { say(`وعليكم السلام ورحمة الله${user ? ' يا ' + user : ''}، حيّاك الله. كيف أقدر أخدمك؟`); setChips(CHIPS.start); } },
    { k: ['كيف حالك', 'كيفك', 'شلونك', 'كيف الحال', 'وش اخبارك'], run: () => { say('بخير الحمد لله، وأنت؟ قل لي عن مستودعك وأساعدك.'); setChips(CHIPS.start); } },
    { k: ['مرحبا', 'هلا', 'اهلا', 'صباح', 'مساء', 'هاي'], run: () => { say(`أهلاً وسهلاً${user ? ' يا ' + user : ''}! عن ماذا تبحث اليوم؟`); setChips(CHIPS.start); } },
    { k: ['شكرا', 'يعطيك العافيه', 'مشكور', 'تسلم'], run: () => { say('العفو، في الخدمة دائماً. هل تحتاج شيئاً آخر؟'); setChips(CHIPS.after); } },
    { k: ['نشره', 'اسعار الحديد', 'سعر الحديد', 'الالمنيوم', 'اشترك'], run: () => startFlow('news') },
    { k: ['عرض سعر', 'سعر', 'تكلفه', 'كم يكلف', 'بكم', 'ميزانيه', 'مستودع جديد', 'توسعه', 'اطلب دراسه', 'دراسه'], run: t => {
      say('السعر يعتمد على المساحة والارتفاع ونوع البضاعة والنظام المناسب لها. أجمع لك التفاصيل في أقل من دقيقة وأرفعها للمهندس المختص.');
      startFlow('lead', has(t, ['مستودع جديد']) || lead.calc ? { type: 'مستودع جديد' } : has(t, ['توسعه']) ? { type: 'توسعة أو إعادة ترتيب' } : {});
    } },
    { k: ['احسب', 'سعه', 'كم طبليه', 'كم يستوعب', 'مقاس'], run: t => { if (!capacity(t)) { say('اكتب لي الطول والعرض والارتفاع الصافي بالمتر، مثلاً: 48 في 30 ارتفاع 10.'); setChips(['48 في 30 ارتفاع 10', '60 في 40 ارتفاع 12']); } } },
    { k: ['شاتل', 'اتمته', 'نظام الي', 'تخزين الي', 'مستودع الي', 'روبوت', 'asrs', 'مصعد', 'icam', 'ايكام'], run: () => {
      say('مع الشاتل رباعي الاتجاهات تختفي ممرات الرافعات: الرفوف تُضغط في كتلة واحدة، ومصعد يرفع الطبلية لمستواها، والشاتل يضعها في مكانها. ترتفع السعة حتى 70% وتُسترد التكلفة في نحو سنتين. ورفوفكو الموزّع الرسمي لأنظمة ICAM الإيطالية في السعودية.');
      onScroll?.('#systems', 1); setChips(['أبي عرض سعر', 'احسب سعة مستودعي', 'كلّم موظف']);
    } },
    { k: ['ميزانين', 'دور', 'طابق', 'ارفف', 'كراتين', 'تجاره الكترونيه', 'طرود'], run: () => {
      say('الميزانين يضيف طابقاً أو طابقين فوق المساحة نفسها، ومعه أرفف كراتين ومسارات فرز للطرود. نفّذنا مستودعات تجارة إلكترونية بثلاثة طوابق، ونظام فرز يعالج 10,000 طرد في الوردية.');
      onScroll?.('#systems', 2); setChips(CHIPS.after);
    } },
    { k: ['انتقائي', 'رفوف', 'رف ', 'طبالي', 'vna', 'درايف', 'ممرات ضيقه', 'كانتليفر', 'كويل'], run: () => {
      say('نصنع رفوف الطبالي الانتقائية ومزدوجة العمق وممرات VNA الضيقة ودرايف إن وكانتليفر. القوائم بقطعة واحدة حتى 18 م، والعارضة تحمل حتى 4.2 طن للمستوى. تحب أحسب لك أنسب نظام لمساحتك؟');
      setChips(['احسب سعة مستودعي', 'أبي عرض سعر', 'أتمتة وشاتل']);
    } },
    { k: ['صيانه', 'فحص', 'تالف', 'مكسور', 'اصلاح', 'اصطدام'], run: () => {
      say('نفحص الرفوف دورياً ونستبدل القطع المتضررة، ولدينا عقود فحص وصيانة سنوية بفريق من 100 فني. أسجّل لك طلب زيارة فحص؟');
      setChips(['نعم، سجّل طلب فحص', 'كلّم موظف']);
    } },
    { k: ['معرض', 'معارض', 'وين', 'موقع', 'عنوان', 'فرع', 'الرياض', 'جده', 'الدمام', 'ابها', 'سدير'], run: () => {
      say(`${SHOWROOMS}\nالمبيعات: 0504221133\nالبريد: info@rfufco.com.sa`, { html: `<a class="ag-wa" href="https://wa.me/${WA}" target="_blank" rel="noopener">راسل المبيعات على واتساب</a>` });
      setChips(CHIPS.after);
    } },
    { k: ['شهاد', 'ايزو', 'iso', 'saso', 'ساسو', 'معتمد', 'جوده', 'tuv', 'معيار'], run: () => { say('رفوفنا معتمدة من SASO وفق المعيار الأوروبي EN 15512، ولدينا ISO 9001 وشهادة TÜV، وعضوية برنامج صنع في السعودية.'); setChips(CHIPS.after); } },
    { k: ['مصنع', 'من انتم', 'عن الشركه', 'رفوفكو', 'تصنيع'], run: () => {
      say('رفوفكو شركة مصنع الصفوف الوطنية: مصنع سعودي على 25,000 م² في سدير، بخط تشكيل بارد ولحام روبوتي، و150 موظفاً منهم 100 فني تركيب. نصمّم المستودع ونصنعه ونركّبه ونؤتمته.');
      onScroll?.('#parts'); setChips(CHIPS.after);
    } },
    { k: ['موظف', 'مهندس', 'انسان', 'اتصل', 'رقم', 'واتساب', 'تواصل', 'كلم'], run: () => {
      say('أكيد. تقدر تراسل المبيعات مباشرة على واتساب، أو أسجّل طلبك الآن ويتصل بك المهندس المختص.', { html: `<a class="ag-wa" href="https://wa.me/${WA}" target="_blank" rel="noopener">واتساب المبيعات</a>` });
      setChips(['سجّل طلبي', 'المعارض والتواصل']);
    } },
  ];
  async function answer(text) {
    const t = norm(text);
    if (/\d/.test(t) && nums(t).filter(v => v >= 3).length >= 2 && !has(t, ['05', '+966']) && capacity(t)) return;
    const hit = INTENTS.find(i => has(t, i.k.map(norm)));
    if (hit) return hit.run(t);
    const ai = await post('chat', { message: text, name: user });
    if (ai?.reply) { say(ai.reply); setChips(ai.chips || CHIPS.after); return; }
    say('ما فهمت عليك تماماً. اختر موضوعاً من هنا، أو اكتب سؤالك بطريقة أخرى.'); setChips(CHIPS.start);
  }
  function send(text) {
    text = (text || '').trim(); if (!text) return;
    bubble('me', esc(text)); input.value = ''; setChips([]);
    if (flow) flowInput(text); else answer(text);
  }
  $('.ag-in').addEventListener('submit', e => { e.preventDefault(); send(input.value); });

  /* ---------- open / close ---------- */
  let started = false;
  function open(mode, intent) {
    tease.hidden = true; panel.hidden = false; launch.setAttribute('aria-expanded', 'true'); root.classList.add('open');
    if (mode === 'voice') { setVoice(true); if (!synth) say('المتصفح لا يدعم الصوت العربي، فنكمل بالكتابة.'); }
    if (!started) {
      started = true;
      if (user) say(`أهلاً بعودتك يا ${user}! كيف أقدر أخدمك اليوم؟`);
      else say(`أهلاً وسهلاً، أنا ${NAME}، مساعد رفوفكو الرقمي. أساعدك تختار نظام التخزين وتحسب سعة مستودعك، وأرفع طلبك للمهندس المختص.`);
      setChips(CHIPS.start);
    }
    if (intent) intent();
    setTimeout(() => (mode === 'voice' && rec ? startMic() : input.focus()), 200);
    sessionStorage.setItem('rfu_seen', '1');
  }
  function close() { panel.hidden = true; root.classList.remove('open'); launch.setAttribute('aria-expanded', 'false'); synth?.cancel(); stopMic(); launch.focus(); }
  launch.addEventListener('click', () => panel.hidden ? open() : close());
  $('.ag-close').addEventListener('click', close);
  voiceBtn.addEventListener('click', () => { setVoice(!voiceOn); if (voiceOn) speak('تم، سأرد عليك بالصوت.'); });
  $('.ag-forget').addEventListener('click', () => { store.del('name'); user = null; say('تم، نسيت اسمك ولن يُحفظ على هذا الجهاز.'); });
  tease.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => open(b.dataset.mode)));
  $('.ag-tx').addEventListener('click', () => { tease.hidden = true; sessionStorage.setItem('rfu_seen', '1'); root.classList.remove('teasing'); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) close(); });

  /* ---------- the welcome (text only; no sound until the visitor chooses) ---------- */
  function welcome() {
    if (sessionStorage.getItem('rfu_seen') || !panel.hidden) return;
    tease.hidden = false; root.classList.add('teasing');
    const msg = tease.querySelector('.ag-tease-msg');
    const text = user ? `أهلاً بعودتك يا ${user} ☕ نكمل من حيث وقفنا؟` : 'أهلاً وسهلاً، حيّاك الله في رفوفكو ☕ كيف حالك؟ عن ماذا تبحث اليوم؟';
    if (reduce) { msg.textContent = text; return; }
    root.classList.add('talk'); let i = 0;
    const iv = setInterval(() => { msg.textContent = text.slice(0, ++i); if (i >= text.length) { clearInterval(iv); root.classList.remove('talk'); } }, 38);
  }

  return {
    welcome,
    open(mode, preset) {
      open(mode, preset ? () => {
        if (preset.calc) { Object.assign(lead, { area: preset.calc.area, calc: preset.calc.total }); say(`استلمت مقاساتك: ${preset.calc.area}، والتقدير ${preset.calc.total}. أكمل معك بقية التفاصيل.`); startFlow('lead'); }
        else if (preset.flow) startFlow(preset.flow);
      } : null);
    },
  };
}

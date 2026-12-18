/* رفوفكو v3: page wiring. Hero slides + hotspots, blueprint slider, pinned line-3D systems,
   bento charts, 3D studio, journey stepper, magnifier, carousel, quote form. */
import { createWire } from './wire.js';
import { createCalc } from './calc3d.js';
import { SYSTEMS, layout } from './model.js';
import { lensArt } from './lensart.js';
import { createExplode } from './explode.js';
import { createAgent } from './agent.js';

const gsap = window.gsap, ST = window.ScrollTrigger;
gsap.registerPlugin(ST);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 820px)').matches || matchMedia('(pointer: coarse)').matches;
const fmt = new Intl.NumberFormat('ar-SA-u-nu-latn');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ duration: 1.1, smoothWheel: true });
  lenis.on('scroll', ST.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const el = document.querySelector(id); if (!el) return;
    e.preventDefault(); lenis.scrollTo(el, { offset: id === '#top' ? -200 : -70 });
  }));
}

/* ---------- word split for headings ---------- */
$$('.split').forEach(el => {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words.map(w => `<span class="w" aria-hidden="true"><span>${w}</span></span>`).join(' ');
});

/* ---------- hero ---------- */
const slides = $$('.slide'), tip = $('#tip'), cap = $('#cap'), pgI = $('#pg-i'), pgBar = $('#pg-bar');
let cur = 0, slideTween = null;
function kb(i) { const c = $('.cover', slides[i]); c.classList.remove('kb'); void c.offsetWidth; if (!reduce) c.classList.add('kb'); }
function go(i) {
  i = (i + slides.length) % slides.length;
  slides[cur].classList.remove('on'); slides[i].classList.add('on'); cur = i;
  cap.textContent = slides[i].dataset.cap; pgI.textContent = String(i + 1).padStart(2, '0');
  hideTip(); kb(i); runBar();
}
function runBar() {
  slideTween?.kill();
  gsap.set(pgBar, { scaleX: 0 });
  if (reduce) return;
  slideTween = gsap.to(pgBar, { scaleX: 1, duration: 8, ease: 'none', onComplete: () => go(cur + 1) });
}
$('#pg-next').addEventListener('click', () => go(cur + 1));
$('#pg-prev').addEventListener('click', () => go(cur - 1));
const stage = $('#stage');
stage.addEventListener('pointerenter', () => slideTween?.pause());
stage.addEventListener('pointerleave', () => slideTween?.resume());
stage.addEventListener('focusin', () => slideTween?.pause());
function showTip(b) {
  $$('.hs.act').forEach(x => x.classList.remove('act'));
  b.classList.add('act');
  tip.querySelector('b').textContent = b.dataset.t; tip.querySelector('span').textContent = b.dataset.d;
  tip.classList.add('on');
}
function hideTip() { tip.classList.remove('on'); $$('.hs.act').forEach(x => x.classList.remove('act')); }
$$('.hs').forEach(b => {
  b.addEventListener('pointerenter', () => showTip(b));
  b.addEventListener('focus', () => showTip(b));
  b.addEventListener('click', () => showTip(b));
  b.addEventListener('pointerleave', hideTip);
  b.addEventListener('blur', hideTip);
});
// subtle pointer parallax on the photo
if (!mobile && !reduce) stage.addEventListener('pointermove', e => {
  const r = stage.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
  gsap.to($('.slide.on img'), { x: x * -14, y: y * -10, duration: 1, ease: 'power3.out' });
});

function intro() {
  kb(0);
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
  $$('.hs').forEach(h => h.style.setProperty('--d', ($$('.hs', h.closest('.slide')).indexOf(h) * .09) + 's'));
  if (reduce) { $('.hero').classList.add('ready'); runBar(); return; }
  tl.from('.hero-stage', { clipPath: 'inset(8% 6% 8% 6%)', duration: 1.6 }, 0)
    .from('.slide.on img', { filter: 'blur(22px) brightness(.6)', duration: 1.8 }, 0)
    .from('#hero-h .w > span', { yPercent: 110, duration: 1.1, stagger: .06 }, .25)
    .from('.hero-copy .eyebrow, .lead, .ctas, .hint', { y: 20, opacity: 0, duration: 1, stagger: .1 }, .6)
    .add(() => $('.hero').classList.add('ready'), 1.1)
    .from('.stage-ui', { opacity: 0, y: 10, duration: .8 }, 1.2)
    .add(runBar, 1.4);
}
if (document.fonts?.ready) document.fonts.ready.then(intro); else intro();

/* ---------- header + bar + float ---------- */
const hdr = $('#hdr');
$('.bar-x').addEventListener('click', () => { $('#bar').remove(); ST.refresh(); });
let lastY = 0;
addEventListener('scroll', () => {
  const y = scrollY;
  hdr.classList.toggle('hide', y > 400 && y > lastY);
  lastY = y;
}, { passive: true });

/* ---------- reveals ---------- */
$$('.split:not(#hero-h)').forEach(el => gsap.from($$('.w > span', el), { yPercent: 110, duration: 1, stagger: .05, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));
$$('.reveal').forEach(el => gsap.to(el, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));

/* ---------- exploded rack bay ---------- */
{
  const labels = {}; $$('.xr-labels span').forEach(s => labels[s.dataset.k] = s);
  let xr = null;
  try { xr = createExplode($('#xr3d'), { mobile, reduce, labels }); } catch (e) { console.warn(e); }
  const bar = $('.xr-prog i'), state = $('#xr-state'), items = $$('#xr-list li');
  const words = p => p < .12 ? 'مُركَّب' : p < .72 ? 'مفكَّك' : p < .86 ? 'يُعاد تركيبه' : 'يحمل الطبالي';
  ST.create({ trigger: '.xr-pin', start: 'top top', end: '+=' + (mobile ? 200 : 260) + '%', pin: true, scrub: true,
    onUpdate: s => { xr?.setProgress(s.progress); bar.style.setProperty('--p', s.progress); state.textContent = words(s.progress); } });
  items.forEach(li => {
    li.addEventListener('pointerenter', () => { items.forEach(x => x.classList.toggle('on', x === li)); xr?.highlight(li.dataset.k); });
    li.addEventListener('pointerleave', () => { li.classList.remove('on'); xr?.highlight(null); });
  });
  $('.xr-stage').addEventListener('pointermove', e => { const r = e.currentTarget.getBoundingClientRect(); xr?.pointer((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1); });
  window.__xr = xr;
}

/* ---------- systems: pinned line-3D ---------- */
let wire = null;
try { wire = createWire($('#wire'), { mobile, reduce }); } catch (e) { console.warn(e); }
const scs = $$('.sc'), sdots = $$('.sys-dots li');
let sysI = 0;
function setSys(i) {
  if (i === sysI) return; sysI = i;
  scs.forEach((s, k) => s.classList.toggle('on', k === i));
  sdots.forEach((s, k) => s.classList.toggle('on', k === i));
  wire?.setActive(i);
}
ST.create({ trigger: '.sys-pin', start: 'top top', end: '+=' + (mobile ? 180 : 220) + '%', pin: true, onUpdate: s => setSys(Math.min(2, Math.floor(s.progress * 3 * .999))) });
$('.sys').addEventListener('pointermove', e => wire?.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { passive: true });

/* ---------- bento ---------- */
{
  const bars = $('#bars'), res = Object.keys(SYSTEMS).map(k => ({ k, n: SYSTEMS[k].name, v: layout(k, 48, 30, 10).total }));
  const max = Math.max(...res.map(r => r.v));
  res.forEach(r => {
    const li = document.createElement('li'); if (r.v === max) li.className = 'top';
    li.innerHTML = `<span></span><i><em style="--w:${(r.v / max * 100).toFixed(1)}%"></em></i><b></b>`;
    li.querySelector('span').textContent = r.n; li.querySelector('b').textContent = fmt.format(r.v);
    bars.append(li);
  });
  ST.create({ trigger: bars, start: 'top 85%', once: true, onEnter: () => bars.classList.add('in') });

  const sq = $('.sq'); for (let i = 0; i < 120; i++) sq.append(document.createElement('i'));
  const cells = $$('i', sq);
  ST.create({ trigger: sq, start: 'top 90%', once: true, onEnter: () => {
    cells.forEach((c, i) => setTimeout(() => c.classList.add(i % 17 === 5 ? 'hot' : 'on'), reduce ? 0 : i * 12));
  } });

  const uh = $('.upr-h'); let s = '';
  for (let y = 10; y < 190; y += 9) s += `<rect x="24" y="${y}" width="3" height="5"/><rect x="33" y="${y}" width="3" height="5"/>`;
  uh.innerHTML = s;
  ST.create({ trigger: '.bx-up', start: 'top 85%', once: true, onEnter: () => $('.bx-up').classList.add('in') });

  $$('.count').forEach(el => {
    const to = +el.dataset.to, o = { v: 0 };
    ST.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.to(o, { v: to, duration: reduce ? 0 : 1.8, ease: 'power3.out', onUpdate: () => el.textContent = fmt.format(Math.round(o.v)) }) });
  });
  $$('.plus').forEach(b => b.addEventListener('click', () => {
    const open = b.closest('.bx').classList.toggle('open'); b.setAttribute('aria-expanded', open);
  }));
}

/* ---------- studio (3D calculator) ---------- */
const cform = $('#calc-form');
let calc = null;
try { calc = createCalc($('#calc3d'), { mobile, reduce }); } catch (e) { console.warn(e); }
const totalEl = $('#calc-total'), sysEl = $('#calc-sys'), cmp = $('#calc-cmp');
let lastCalc = null, shown = { v: 0 }, buildTimer = 0;
function updateCalc() {
  const f = cform.elements;
  const L = +f.L.value, W = +f.W.value, H = +f.H.value, key = f.sys.value;
  ['L', 'W', 'H'].forEach(n => { $('#o-' + n).textContent = f[n].value; const r = f[n]; r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); });
  const res = layout(key, L, W, H);
  lastCalc = { L, W, H, key, total: res.total };
  gsap.to(shown, { v: res.total, duration: .8, ease: 'power3.out', onUpdate: () => totalEl.textContent = fmt.format(Math.round(shown.v)) });
  sysEl.textContent = 'طبلية · ' + SYSTEMS[key].name + (res.capped ? ` (بحد ارتفاع ${SYSTEMS[key].maxH} م)` : '');
  cmp.innerHTML = '';
  Object.keys(SYSTEMS).forEach(k => {
    const li = document.createElement('li'); if (k === key) li.className = 'on';
    const n = document.createElement('span'); n.textContent = SYSTEMS[k].name;
    const b = document.createElement('b'); b.textContent = fmt.format(layout(k, L, W, H).total);
    li.append(n, b); cmp.append(li);
  });
  if (calc) { clearTimeout(buildTimer); buildTimer = setTimeout(() => calc.build(key, L, W, H), 120); }
}
cform.addEventListener('input', updateCalc);
updateCalc();
$('#calc-cta').addEventListener('click', e => {
  e.preventDefault();
  if (!lastCalc) return agent.open('text', { flow: 'lead' });
  agent.open('text', { calc: { area: `${lastCalc.L} × ${lastCalc.W} م، ارتفاع ${lastCalc.H} م`, total: `${fmt.format(lastCalc.total)} طبلية (${SYSTEMS[lastCalc.key].name})` } });
});


/* ---------- «راشد»: the site agent ---------- */
const agent = createAgent({
  reduce,
  onCalc(key, L, W, H) {
    const f = cform.elements;
    f.sys.value = key; f.L.value = L; f.W.value = W; f.H.value = H; updateCalc();
    const el = $('#studio'); lenis ? lenis.scrollTo(el, { offset: -70 }) : el.scrollIntoView({ behavior: 'smooth' });
  },
  onScroll(sel, idx) {
    const el = $(sel); if (!el) return;
    const y = el.getBoundingClientRect().top + scrollY + (idx != null ? (idx + .5) / 3 * innerHeight * (mobile ? 1.8 : 2.2) : 0);
    lenis ? lenis.scrollTo(y) : scrollTo({ top: y, behavior: 'smooth' });
  },
});
$('#agi-av').innerHTML = document.querySelector('.ag-launch .ag-av').innerHTML;
$$('[data-agent]').forEach(b => b.addEventListener('click', e => {
  e.preventDefault(); e.stopImmediatePropagation();
  const v = b.dataset.agent;
  if (v === 'lead' || v === 'news') agent.open('text', { flow: v });
  else if (v.startsWith('ask:')) { agent.open('text'); setTimeout(() => { const i = document.querySelector('.ag-in input'); i.value = v.slice(4); i.form.requestSubmit(); }, 300); }
  else agent.open(v);
}, true));
setTimeout(() => agent.welcome(), reduce ? 1200 : 3600);

/* ---------- journey stepper ---------- */
{
  const tabs = $$('.steps button'), panels = $$('.jp'), fill = $('#j-fill'), dia = $('#j-dia');
  let ji = 0, jt = null, inView = false;
  function jgo(i, auto) {
    ji = (i + tabs.length) % tabs.length;
    tabs.forEach((t, k) => { t.classList.toggle('on', k === ji); t.setAttribute('aria-selected', k === ji); });
    panels.forEach((p, k) => p.classList.toggle('on', k === ji));
    dia.style.insetInlineStart = (ji * 20) + '%';
    jt?.kill();
    gsap.set(fill, { scaleX: ji * .2 });
    if (!reduce && inView && auto !== false) jt = gsap.to(fill, { scaleX: (ji + 1) * .2, duration: 6, ease: 'none', onComplete: () => jgo(ji + 1) });
  }
  tabs.forEach((t, k) => t.addEventListener('click', () => jgo(k, false)));
  ST.create({ trigger: '.journey', start: 'top 60%', end: 'bottom 30%', onToggle: s => { inView = s.isActive; if (inView) jgo(ji); else jt?.pause(); } });
  jgo(0, false);
}

/* ---------- magnifier ---------- */
{
  const lz = $('#lz'), art = $('#lz-art'), glass = $('#lz-glass'), zoom = $('#lz-zoom');
  art.innerHTML = lensArt(); zoom.innerHTML = lensArt().replace('role="img"', 'aria-hidden="true"');
  const Z = 2.6;
  const pos = { x: 0, y: 0 };
  function place(x, y) {
    const r = lz.getBoundingClientRect(), g = glass.offsetWidth / 2;
    pos.x = x; pos.y = y;
    zoom.style.width = r.width + 'px'; zoom.style.height = r.height + 'px';
    glass.style.transform = `translate(${x}px, ${y}px)`;
    zoom.style.transform = `translate(${g - x * Z}px, ${g - y * Z}px) scale(${Z})`;
  }
  const center = () => { const r = lz.getBoundingClientRect(); place(r.width * .4, r.height * .52); };
  center(); addEventListener('resize', center);
  lz.addEventListener('pointermove', e => { const r = lz.getBoundingClientRect(); place(e.clientX - r.left, e.clientY - r.top); });
  // idle drift so the lens is discovered without a pointer
  if (!reduce) {
    const o = { t: 0 };
    ST.create({ trigger: lz, start: 'top 75%', once: true, onEnter: () => {
      const r = lz.getBoundingClientRect();
      gsap.fromTo(o, { t: 0 }, { t: 1, duration: 2.4, ease: 'power2.inOut', onUpdate: () => place(r.width * (.72 - .32 * o.t), r.height * (.22 + .3 * o.t + .12 * Math.sin(o.t * Math.PI))) });
    } });
  }
}

/* ---------- carousel ---------- */
{
  const car = $('#car'), step = () => ($('.cd', car).offsetWidth + 8);
  $('#car-next').addEventListener('click', () => car.scrollBy({ left: -step(), behavior: 'smooth' }));
  $('#car-prev').addEventListener('click', () => car.scrollBy({ left: step(), behavior: 'smooth' }));
  let down = false, sx = 0, sl = 0, moved = 0;
  car.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = 0; sx = e.clientX; sl = car.scrollLeft; car.classList.add('drag'); });
  addEventListener('pointermove', e => { if (!down) return; moved = Math.abs(e.clientX - sx); car.scrollLeft = sl - (e.clientX - sx); });
  addEventListener('pointerup', () => { if (!down) return; down = false; car.classList.remove('drag'); });
  gsap.from($$('.cd', car), { x: -60, opacity: 0, duration: 1, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: car, start: 'top 85%' } });
}

addEventListener('load', () => ST.refresh());
window.__dbg = { wire, calc, setSys };

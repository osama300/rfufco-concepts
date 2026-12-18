/* رفوفكو v4: النسخة السينمائية. تحليق ثلاثي الأبعاد في الهيرو، بيان يضيء كلمةً كلمة،
   رحلة أفقية بالصور، الرف المفكّك، أكورديون الأنظمة، أرقام، مشاريع بصورة تتبع المؤشر، وراشد. */
import { createHero } from './hero3d.js';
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
  lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ST.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
const scrollToEl = el => lenis ? lenis.scrollTo(el, { offset: 0 }) : el.scrollIntoView({ behavior: 'smooth' });
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const el = document.querySelector(a.getAttribute('href')); if (!el) return;
  e.preventDefault(); scrollToEl(el);
}));

/* ---------- mask headings: wrap each line's text ---------- */
$$('.mask > span').forEach(s => { s.innerHTML = `<i>${s.textContent}</i>`; });

/* ---------- hero 3D ---------- */
let hero = null;
try { hero = createHero($('#hero3d'), { mobile, reduce }); } catch (e) { console.warn(e); }
addEventListener('pointermove', e => hero?.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { passive: true });

function counters(root) {
  $$('[data-count]', root).forEach(b => {
    const to = +b.dataset.count, o = { v: 0 };
    if (reduce) { b.textContent = fmt.format(to); return; }
    gsap.to(o, { v: to, duration: 2, ease: 'power3.out', onUpdate: () => { b.textContent = fmt.format(Math.round(o.v)); } });
  });
}

/* ---------- loader → intro (the one orchestrated moment) ---------- */
const ldI = $('#ld-i'), ldN = $('#ld-n');
const intro = gsap.timeline({ paused: true });
intro
  .to('#loader', { clipPath: 'inset(0 0 100% 0)', duration: .9, ease: 'power4.inOut' })
  .set('#loader', { display: 'none' })
  .to({ p: 0 }, { p: 1, duration: reduce ? .01 : 3.2, ease: 'power2.inOut', onUpdate() { hero?.setIntro(this.targets()[0].p); } }, '-=.4')
  .from('.hero h1 > span > i', { yPercent: 115, duration: 1.3, stagger: .14, ease: 'power4.out' }, '-=2.2')
  .from('.kicker', { opacity: 0, y: 16, duration: .8 }, '-=1.4')
  .from('.hero-sub, .hero-cta', { opacity: 0, y: 24, duration: 1, stagger: .12, ease: 'power3.out' }, '-=1.1')
  .from('.hdr', { yPercent: -100, opacity: 0, duration: .8, ease: 'power3.out' }, '-=.9')
  .from('.hero-meta > div, .scroll-cue', { opacity: 0, y: 20, duration: .8, stagger: .1, onStart: () => counters($('.hero-meta')) }, '-=.8')
  .add(() => { lenis?.start(); setTimeout(() => agent.welcome(), reduce ? 800 : 3200); });
const ld = { v: 0 };
gsap.to(ld, { v: 100, duration: reduce ? .1 : 1.6, ease: 'power2.inOut',
  onUpdate: () => { ldI.style.transform = `scaleX(${ld.v / 100})`; ldN.textContent = String(Math.round(ld.v)).padStart(2, '0'); },
  onComplete: () => document.fonts.ready.then(() => intro.play()) });

/* hero scroll: fly deeper into the aisle while the copy recedes */
ST.create({ trigger: '.hero-pin', start: 'top top', end: '+=' + (mobile ? 90 : 130) + '%', pin: true, scrub: true,
  onUpdate: s => {
    hero?.setScroll(s.progress);
    gsap.set('.hero-in', { opacity: 1 - s.progress * 1.6, scale: 1 - s.progress * .12, filter: `blur(${s.progress * 8}px)` });
    gsap.set('.hero-meta, .scroll-cue', { opacity: 1 - s.progress * 3 });
  } });

/* ---------- header ---------- */
const hdr = $('#hdr'); let lastY = 0;
addEventListener('scroll', () => {
  const y = scrollY; hdr.classList.toggle('solid', y > 60);
  hdr.classList.toggle('hide', y > lastY && y > 400); lastY = y;
}, { passive: true });

/* ---------- manifesto: words light up as you read ---------- */
const mani = $('#mani');
const HL = ['سدير', 'الشاتل', 'سعودية'];
mani.setAttribute('aria-label', mani.textContent.trim());
mani.innerHTML = mani.textContent.trim().split(/\s+/).map(w => `<span class="w${HL.some(h => w.includes(h)) ? ' hl' : ''}" aria-hidden="true">${w}</span>`).join(' ');
const mw = $$('.w', mani);
ST.create({ trigger: '.mani', start: 'top 72%', end: 'bottom 55%', scrub: true,
  onUpdate: s => { const n = Math.round(s.progress * mw.length); mw.forEach((w, i) => w.classList.toggle('on', i < n)); } });

/* ---------- horizontal journey ---------- */
const track = $('#hz-track');
const dist = () => Math.max(0, track.scrollWidth - track.clientWidth);
const hzTween = gsap.to(track, { x: () => dist(), ease: 'none',
  scrollTrigger: { trigger: '.hz-pin', start: 'top top', end: () => '+=' + dist() * 1.1, pin: true, scrub: 1, invalidateOnRefresh: true,
    onUpdate: s => { $('#hz-bar').style.transform = `scaleX(${s.progress})`; } } });
$$('.hz-card').forEach(c => {
  gsap.fromTo($('img', c), { xPercent: -7 }, { xPercent: 7, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: hzTween, start: 'left right', end: 'right left', scrub: true } });
  gsap.from($('.hz-txt', c), { opacity: 0, y: 40, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: c, containerAnimation: hzTween, start: 'right 85%' } });
});

/* ---------- exploded rack ---------- */
{
  const labels = {}; $$('.xr-labels span').forEach(s => labels[s.dataset.k] = s);
  let xr = null;
  try { xr = createExplode($('#xr3d'), { mobile, reduce, labels }); } catch (e) { console.warn(e); }
  const bar = $('.xr-prog i'), state = $('#xr-state'), items = $$('#xr-list li');
  const words = p => p < .12 ? 'مُركَّب' : p < .72 ? 'مفكَّك' : p < .86 ? 'يُعاد تركيبه' : 'يحمل الطبالي';
  ST.create({ trigger: '.xr-pin', start: 'top top', end: '+=' + (mobile ? 200 : 240) + '%', pin: true, scrub: true,
    onUpdate: s => { xr?.setProgress(s.progress); bar.style.setProperty('--p', s.progress); state.textContent = words(s.progress); } });
  items.forEach(li => {
    li.addEventListener('pointerenter', () => { items.forEach(x => x.classList.toggle('on', x === li)); xr?.highlight(li.dataset.k); });
    li.addEventListener('pointerleave', () => { li.classList.remove('on'); xr?.highlight(null); });
  });
  $('.xr-stage').addEventListener('pointermove', e => { const r = e.currentTarget.getBoundingClientRect(); xr?.pointer((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1); });
}

/* ---------- systems accordion ---------- */
const acc = $$('.acc-i');
const openAcc = el => acc.forEach(a => a.classList.toggle('on', a === el));
acc.forEach(a => {
  if (!mobile) a.addEventListener('pointerenter', () => openAcc(a));
  a.addEventListener('focus', () => openAcc(a));
  a.addEventListener('click', () => openAcc(a));
});
gsap.from('.acc-i', { y: 80, opacity: 0, duration: 1.1, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.acc', start: 'top 85%' } });

/* ---------- headings rise ---------- */
$$('.sys-head h2, .proj h2, .hz-head h2').forEach(h => gsap.from(h, { y: 50, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 88%' } }));

/* ---------- numbers ---------- */
ST.create({ trigger: '.nums-g', start: 'top 85%', once: true, onEnter: () => counters($('.nums-g')) });

/* ---------- projects: image follows the cursor ---------- */
{
  const fl = $('#pj-float'), img = $('img', fl);
  let x = 0, y = 0, tx = 0, ty = 0, on = false;
  $$('.pj-list li').forEach(li => {
    li.addEventListener('pointerenter', () => {
      img.onerror = li.dataset.fb ? () => { img.onerror = null; img.src = li.dataset.fb; } : null;
      img.src = li.dataset.img; fl.classList.add('on'); on = true;
    });
    li.addEventListener('pointerleave', () => { fl.classList.remove('on'); on = false; });
  });
  addEventListener('pointermove', e => { tx = e.clientX - 150; ty = e.clientY - 105; }, { passive: true });
  gsap.ticker.add(() => { x += (tx - x) * .14; y += (ty - y) * .14; fl.style.translate = `${x}px ${y}px`; fl.style.rotate = `${(tx - x) * .03}deg`; });
  gsap.from('.pj-list li', { opacity: 0, y: 30, duration: .9, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.pj-list', start: 'top 85%' } });
}

/* ---------- end CTA ---------- */
gsap.fromTo('.end-bg', { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.end', start: 'top bottom', end: 'bottom top', scrub: true } });
gsap.from('.end h2 > span > i', { yPercent: 115, duration: 1.2, stagger: .12, ease: 'power4.out', scrollTrigger: { trigger: '.end', start: 'top 60%' } });

/* ---------- «راشد» ---------- */
const agent = createAgent({
  reduce,
  onScroll(sel) { const el = $(sel); if (el) scrollToEl(el); },
});
$$('[data-agent]').forEach(b => b.addEventListener('click', e => {
  e.preventDefault(); e.stopImmediatePropagation();
  const v = b.dataset.agent;
  if (v === 'lead' || v === 'news') agent.open('text', { flow: v });
  else agent.open(v);
}, true));

addEventListener('load', () => ST.refresh());
window.__dbg = { hero, ST };

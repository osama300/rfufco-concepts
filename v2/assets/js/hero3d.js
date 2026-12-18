/* هيرو النسخة الثانية: تحليق داخل ممر مستودع آلي مضاء.
   رفوف زرقاء بعوارض برتقالية، طبالي، رافعة تكديس آلية تتحرك في الممر، وإضاءة تشتعل من القريب إلى البعيد. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const N = 46, BAY = 2.8, HALF = 1.75, DEPTH = 1.1, RACK_H = 11.2;
const LEVELS = [0.12, 1.98, 3.84, 5.7, 7.56, 9.42];
const rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

export function createHero(canvas, { mobile, reduce }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  const BG = new THREE.Color(0x06080B);
  scene.background = BG; scene.fog = new THREE.FogExp2(BG, mobile ? .034 : .03);
  const camera = new THREE.PerspectiveCamera(mobile ? 62 : 48, 1, .1, 160);

  scene.add(new THREE.HemisphereLight(0x9DB8DA, 0x0A0D12, .55));
  const key = new THREE.DirectionalLight(0xFFD2A0, .9); key.position.set(-3, 14, 4); scene.add(key);
  const pls = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xFFB070, 0, 26, 1.6); scene.add(l); return l; });

  const M = {
    upright: new THREE.MeshStandardMaterial({ color: 0x2D6BB0, roughness: .45, metalness: .55 }),
    beam: new THREE.MeshStandardMaterial({ color: 0xF38B3C, roughness: .4, metalness: .35, emissive: 0x3A1A04, emissiveIntensity: .6 }),
    pallet: new THREE.MeshStandardMaterial({ color: 0x8A6A45, roughness: .9 }),
    load: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .75, metalness: 0 }),
    floor: new THREE.MeshStandardMaterial({ color: 0x0E1217, roughness: .32, metalness: .35 }),
    strip: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    line: new THREE.MeshBasicMaterial({ color: 0xC9A227, toneMapped: false }),
    mast: new THREE.MeshStandardMaterial({ color: 0x1B222B, roughness: .5, metalness: .7 }),
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.6, .5), toneMapped: false }),
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  const put = (mesh, i, x, y, z, sx = 1, sy = 1, sz = 1) => { mesh.setMatrixAt(i, m4.compose(v.set(x, y, z), q, s.set(sx, sy, sz))); };

  // rows: aisle-facing racks on both sides + an outer row seen through gaps
  const rows = [];
  for (const side of [-1, 1]) { rows.push({ x: side * (HALF + DEPTH / 2), side }); rows.push({ x: side * (HALF + DEPTH * 1.5 + .25), side }); }
  const z0 = 8;
  const upr = new THREE.InstancedMesh(new THREE.BoxGeometry(.09, RACK_H, .08), M.upright, rows.length * 2 * (N + 1));
  const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(BAY - .09, .13, .06), M.beam, rows.length * 2 * N * (LEVELS.length - 1));
  const maxP = rows.length * N * LEVELS.length * 2;
  const pal = new THREE.InstancedMesh(new THREE.BoxGeometry(1.15, .14, 1.0), M.pallet, maxP);
  const lds = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.load, maxP);
  const tones = [0xC9A27A, 0xB88D62, 0xD8C3A2, 0xE6E1D6, 0x9DB3C8, 0xA67B52, 0xEFE9DD].map(c => new THREE.Color(c));
  let iu = 0, ib = 0, ip = 0;
  bm.geometry.rotateY(Math.PI / 2); // beams run along the aisle
  pal.geometry.rotateY(Math.PI / 2); // pallets: long side along the beam
  rows.forEach(r => {
    for (let b = 0; b <= N; b++) for (const dx of [-DEPTH / 2, DEPTH / 2]) put(upr, iu++, r.x + dx, RACK_H / 2, z0 - b * BAY);
    for (let b = 0; b < N; b++) {
      const zc = z0 - b * BAY - BAY / 2;
      for (let l = 1; l < LEVELS.length; l++) for (const dx of [-DEPTH / 2, DEPTH / 2]) put(bm, ib++, r.x + dx, LEVELS[l] - .08, zc);
      for (let l = 0; l < LEVELS.length; l++) for (const k of [-1, 1]) {
        if (rand() < .1) continue;
        const h = .8 + rand() * .62, y = LEVELS[l] + .07;
        put(pal, ip, r.x, y, zc + k * .66, 1, 1, 1);
        put(lds, ip, r.x, y + .07 + h / 2, zc + k * .66, .98 - rand() * .08, h, 1.02 - rand() * .1);
        lds.setColorAt(ip, tones[(rand() * tones.length) | 0].clone().multiplyScalar(.85 + rand() * .2));
        ip++;
      }
    }
  });
  upr.count = iu; bm.count = ib; pal.count = ip; lds.count = ip;
  [upr, bm, pal, lds].forEach(o => { o.instanceMatrix.needsUpdate = true; scene.add(o); });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, N * BAY + 60), M.floor);
  floor.rotation.x = -Math.PI / 2; floor.position.z = z0 - N * BAY / 2; scene.add(floor);
  for (const sx of [-1, 1]) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(.07, N * BAY), M.line); ln.rotation.x = -Math.PI / 2; ln.position.set(sx * (HALF - .18), .005, z0 - N * BAY / 2); scene.add(ln); }

  // ceiling light strips: one instance per bay, switched on near → far in the intro
  const strips = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, .05, BAY * .62), M.strip, N * 3);
  const stripBase = [];
  let is = 0;
  for (let b = 0; b < N; b++) for (const x of [0, -5.2, 5.2]) { put(strips, is, x, 12.6, z0 - b * BAY - BAY / 2); strips.setColorAt(is, new THREE.Color(0, 0, 0)); stripBase.push({ b, x }); is++; }
  scene.add(strips);
  const warm = new THREE.Color(3.2, 2.3, 1.45), cool = new THREE.Color(1.6, 2.2, 3.2);

  // stacker crane in the aisle
  const crane = new THREE.Group();
  const mast = new THREE.Mesh(new THREE.BoxGeometry(.22, 12.2, .38), M.mast); mast.position.y = 6.1; crane.add(mast);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(.5, .12, 1.4), M.mast); rail.position.y = .06; crane.add(rail);
  const top = rail.clone(); top.position.y = 12.25; crane.add(top);
  const car = new THREE.Group();
  const plat = new THREE.Mesh(new THREE.BoxGeometry(1.4, .14, 1.15), M.mast); car.add(plat);
  const box = new THREE.Mesh(new THREE.BoxGeometry(1, .95, 1), new THREE.MeshStandardMaterial({ color: 0xD9C2A0, roughness: .8 })); box.position.y = .55; car.add(box);
  const g1 = new THREE.Mesh(new THREE.BoxGeometry(1.42, .04, .04), M.glow); g1.position.set(0, .09, .58); car.add(g1);
  const g2 = g1.clone(); g2.position.z = -.58; car.add(g2);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), M.glow); beacon.position.y = 12.45; crane.add(beacon);
  const cl = new THREE.PointLight(0xFF8A3A, 6, 9, 1.8); cl.position.y = .4; car.add(cl);
  crane.add(car); scene.add(crane);

  // floating dust in the light
  const dustN = mobile ? 300 : 900, dg = new THREE.BufferGeometry(), dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { dp[i * 3] = (rand() - .5) * 3.2; dp[i * 3 + 1] = rand() * 11; dp[i * 3 + 2] = z0 - rand() * 90; }
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xFFD7A8, size: .035, transparent: true, opacity: .55, depthWrite: false }));
  scene.add(dust);

  // post
  let composer = null;
  if (!mobile) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), .75, .55, .9));
    composer.addPass(new OutputPass());
  }

  let W = 0, H = 0;
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    renderer.setSize(W, H, false); composer?.setSize(W, H);
    camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();

  const st = { intro: reduce ? 1 : 0, scroll: 0, px: 0, py: 0, tx: 0, ty: 0 };
  let visible = true, t0 = performance.now(), last = t0, drift = 0;
  new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(canvas);
  const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000;
    if (!reduce) drift += dt * .45;
    st.px += (st.tx - st.px) * .05; st.py += (st.ty - st.py) * .05;

    // lights on, near → far
    const reach = st.intro * (N + 6);
    for (let i = 0; i < stripBase.length; i++) {
      const { b, x } = stripBase[i];
      const k = Math.max(0, Math.min(1, reach - b));
      const flick = k > 0 && k < 1 ? (Math.sin(t * 60 + b) > .2 ? 1 : .25) : 1;
      strips.setColorAt(i, (x === 0 ? warm : cool).clone().multiplyScalar(k * flick * (x === 0 ? 1 : .55)));
    }
    strips.instanceColor.needsUpdate = true;

    // camera: swoop from above into the aisle, then glide forward
    const ip = ease(st.intro);
    const z = z0 - 2 - drift - st.scroll * 46;
    const y = 1.75 + (1 - ip) * 8.5 + st.scroll * 2.2;
    camera.position.set(st.px * .35, y, z + (1 - ip) * 10);
    camera.lookAt(st.px * 1.8, 2.4 + (1 - ip) * 1 - st.py * 1.2 + st.scroll * 1.5, z - 22);
    camera.rotation.z += st.px * -.015;

    pls.forEach((l, i) => { l.position.set(0, 9.5, z - 4 - i * 9); l.intensity = 32 * ip; });

    // crane travels ahead of the camera
    const cz = z - 18 - Math.sin(t * .22) * 9;
    crane.position.set(0, 0, cz);
    car.position.y = 1 + (Math.sin(t * .5) * .5 + .5) * 8.6;
    beacon.material.color.setRGB(4 * (Math.sin(t * 6) > 0 ? 1 : .25), 1.6, .5);

    const pa = dg.attributes.position.array;
    for (let i = 0; i < dustN; i++) { pa[i * 3 + 1] += dt * .06; if (pa[i * 3 + 1] > 11) pa[i * 3 + 1] = 0; if (pa[i * 3 + 2] > z + 4) pa[i * 3 + 2] -= 80; }
    dg.attributes.position.needsUpdate = true;

    composer ? composer.render() : renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  return {
    setIntro(p) { st.intro = p; },
    setScroll(p) { st.scroll = p; },
    pointer(x, y) { st.tx = x; st.ty = y; },
  };
}

/* "فكّك الرف": one pallet-racking bay that explodes into its parts on scroll, labels each part,
   then reassembles and takes its load. Parts can be highlighted from the list beside it. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const BW = 2.7, DEP = 1.1, H = 4.6, LEVELS = [1.45, 2.95];

function perfTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 1024;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 64, 0);
  grd.addColorStop(0, '#1F5592'); grd.addColorStop(.25, '#3B7FC8'); grd.addColorStop(.75, '#2F6DB3'); grd.addColorStop(1, '#1D4F88');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 1024);
  g.fillStyle = '#0C1A2B';
  for (let y = 8; y < 1024; y += 22) {
    for (const x of [14, 44]) { g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + 3, y); g.lineTo(x + 3, y + 6); g.lineTo(x, y + 10); g.lineTo(x - 3, y + 6); g.closePath(); g.fill(); }
    g.fillRect(30, y + 3, 4, 4);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 4);
  return t;
}

export function createExplode(canvas, { mobile, reduce, labels }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  const camera = new THREE.PerspectiveCamera(28, 1, .1, 100);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xD9DCD6, .9));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-4, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); sun.shadow.radius = 6;
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .14 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const M = {
    upright: new THREE.MeshStandardMaterial({ map: perfTexture(), metalness: .45, roughness: .42 }),
    uprightSide: new THREE.MeshStandardMaterial({ color: 0x24599A, metalness: .45, roughness: .45 }),
    beam: new THREE.MeshStandardMaterial({ color: 0xF38B3C, metalness: .35, roughness: .38 }),
    conn: new THREE.MeshStandardMaterial({ color: 0xE47726, metalness: .4, roughness: .4 }),
    galv: new THREE.MeshStandardMaterial({ color: 0xC7CDD3, metalness: .85, roughness: .3 }),
    plate: new THREE.MeshStandardMaterial({ color: 0x8C949C, metalness: .7, roughness: .45 }),
    pin: new THREE.MeshStandardMaterial({ color: 0xF2C230, metalness: .3, roughness: .4 }),
    guard: new THREE.MeshStandardMaterial({ color: 0xF2C230, metalness: .2, roughness: .5 }),
    wood: new THREE.MeshStandardMaterial({ color: 0xC89B63, roughness: .85 }),
    load: new THREE.MeshStandardMaterial({ color: 0xD9C3A0, roughness: .9 }),
    load2: new THREE.MeshStandardMaterial({ color: 0x9FB6CF, roughness: .9 }),
  };
  const all = Object.values(M);
  const mesh = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };

  /* parts: { key, group, home (Vector3), off (Vector3), anchor (local Vector3) } */
  const parts = [];
  const root = new THREE.Group(); scene.add(root);
  root.position.set(-BW / 2, 0, -DEP / 2);
  function part(key, off, anchor, build) {
    const g = new THREE.Group(); build(g); root.add(g);
    const p = { key, g, home: g.position.clone(), off: new THREE.Vector3(...off), anchor: new THREE.Vector3(...anchor), glow: 0 };
    g.traverse(o => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone(); } });
    parts.push(p); return p;
  }

  // upright frames (two uprights + bracing), one per side
  const upGeo = new THREE.BoxGeometry(.09, H, .075);
  const upMats = [M.uprightSide, M.uprightSide, M.uprightSide, M.uprightSide, M.upright, M.upright];
  const braceGeo = (len) => new THREE.CylinderGeometry(.018, .018, len, 8);
  function frame(g, x) {
    for (const z of [0, DEP]) { const u = new THREE.Mesh(upGeo, upMats); u.position.set(x, H / 2, z); u.castShadow = true; g.add(u); }
    const n = 6, seg = (H - .3) / n;
    for (let k = 0; k < n; k++) {
      const y0 = .15 + k * seg, y1 = y0 + seg, za = k % 2 ? DEP : 0, zb = k % 2 ? 0 : DEP;
      const len = Math.hypot(seg, DEP);
      const b = mesh(braceGeo(len), M.galv, x, (y0 + y1) / 2, DEP / 2);
      b.rotation.x = Math.atan2(zb - za, seg); g.add(b);
    }
    for (const y of [.15, H - .15]) { const h = mesh(braceGeo(DEP), M.galv, x, y, DEP / 2); h.rotation.x = Math.PI / 2; g.add(h); }
  }
  const frameL = part('upright', [-1.25, 0, 0], [0, H * .72, 0], g => frame(g, 0));
  const frameR = part('brace', [1.25, 0, 0], [BW, H * .45, DEP / 2], g => frame(g, BW));

  // base plates + anchor bolts
  part('base', [0, -.35, 0], [BW, .05, DEP], g => {
    for (const x of [0, BW]) for (const z of [0, DEP]) g.add(mesh(new THREE.BoxGeometry(.2, .012, .16), M.plate, x, .006, z));
  });
  part('anchor', [0, -.9, 0], [0, .05, DEP], g => {
    for (const x of [0, BW]) for (const z of [0, DEP]) for (const dx of [-.06, .06]) g.add(mesh(new THREE.CylinderGeometry(.012, .012, .16, 8), M.galv, x + dx, .02, z));
  });

  // beams: front + back per level, with welded connectors
  const beamGeo = new THREE.BoxGeometry(BW - .1, .12, .05);
  const connGeo = new THREE.BoxGeometry(.04, .2, .06);
  LEVELS.forEach((y, li) => {
    for (const [z, dz] of [[-.05, -1], [DEP + .05, 1]]) {
      part(li === 0 && dz < 0 ? 'beam' : li === 1 && dz < 0 ? 'conn' : 'beam-x', [0, .35 + li * .45, dz * .95], [li === 1 && dz < 0 ? .07 : BW * .5, y, z], g => {
        g.add(mesh(beamGeo, M.beam, BW / 2, y, z));
        for (const x of [.07, BW - .07]) g.add(mesh(connGeo, M.conn, x, y + .02, z));
      });
    }
  });
  // safety locks
  part('pin', [0, 1.35, -.6], [.07, LEVELS[1] + .14, -.08], g => {
    for (const y of LEVELS) for (const x of [.07, BW - .07]) for (const z of [-.08, DEP + .08]) g.add(mesh(new THREE.BoxGeometry(.03, .05, .02), M.pin, x, y + .14, z));
  });
  // column guard
  part('guard', [-.55, 0, -.9], [0, .25, -.12], g => {
    const s = new THREE.Shape(); s.moveTo(-.09, -.07); s.lineTo(.09, -.07); s.lineTo(.09, .07); s.lineTo(.06, .07); s.lineTo(.06, -.04); s.lineTo(-.06, -.04); s.lineTo(-.06, .07); s.lineTo(-.09, .07);
    const geo = new THREE.ExtrudeGeometry(s, { depth: .4, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
    g.add(mesh(geo, M.guard, 0, 0, -.02));
  });

  // pallet loads: drop in at the end
  const loads = new THREE.Group(); root.add(loads);
  const loadItems = [];
  [0, ...LEVELS].forEach((y, li) => [.72, 1.98].forEach((x, k) => {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(1.0, .14, 1.2), M.wood, 0, .07, 0));
    const h = .78 + ((li + k) % 3) * .12;
    g.add(mesh(new THREE.BoxGeometry(.96, h, 1.16), (li + k) % 3 === 1 ? M.load2 : M.load, 0, .14 + h / 2, 0));
    const base = y === 0 ? .02 : y + .06;
    g.position.set(x, base, DEP / 2); loads.add(g);
    loadItems.push({ g, base, delay: (li * 2 + k) * .08 });
  }));

  /* ---------- state ---------- */
  let target = 0, prog = 0, hot = null;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const v3 = new THREE.Vector3();

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    if (w > 820) camera.setViewOffset(w, h, w * .2, 0, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);

  let visible = false, running = false, last = 0, t = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }, { rootMargin: '120px' }).observe(canvas);
  function kick() { if (!running && visible) { running = true; last = performance.now(); requestAnimationFrame(loop); } }

  function loop(now) {
    if (!visible) { running = false; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    prog += (target - prog) * Math.min(1, dt * 6);
    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 3); pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 3);

    // phases: 0–.12 assembled · .12–.5 explode · .5–.72 hold · .72–.9 reassemble · .86–1 load
    const ex = ease(clamp((prog - .12) / .38)) * (1 - ease(clamp((prog - .72) / .18)));
    parts.forEach((p, i) => {
      const k = ex * (1 + (i % 3) * .04);
      p.g.position.copy(p.home).addScaledVector(p.off, k);
      const want = hot === p.key || (hot === 'beam' && p.key === 'beam-x') ? 1 : 0;
      p.glow += (want - p.glow) * Math.min(1, dt * 8);
      const gi = p.glow * (.35 + .15 * Math.sin(t * 6));
      if (Math.abs(gi - (p.gi || 0)) > .002) { p.gi = gi; p.g.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => { m.emissive.setHex(0xFF9A4A); m.emissiveIntensity = gi * 1.6; }); }); }
    });
    const ld = clamp((prog - .86) / .14);
    loadItems.forEach(L => {
      const k = ease(clamp((ld - L.delay) / .45));
      L.g.visible = k > 0; L.g.position.y = L.base + (1 - k) * 2.4;
    });

    // camera: slow orbit with the scroll, plus pointer
    const ang = -.75 + prog * .9 + pointer.sx * .22 + (reduce ? 0 : Math.sin(t * .2) * .03);
    const dist = (mobile ? 15 : 13) + ex * 2.8, cy = 2.3;
    camera.position.set(Math.sin(ang) * dist, cy + 2.2 + pointer.sy * -.6 + ex * .6, Math.cos(ang) * dist);
    camera.lookAt(0, cy - .1, 0);
    renderer.render(scene, camera);

    // labels follow their part's anchor
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const show = clamp((ex - .7) / .25);
    parts.forEach(p => {
      const el = labels[p.key]; if (!el) return;
      v3.copy(p.anchor).add(p.g.position).add(root.position).project(camera);
      el.style.transform = `translate(${((v3.x + 1) / 2 * w).toFixed(1)}px, ${((1 - v3.y) / 2 * h).toFixed(1)}px)`;
      el.style.opacity = Math.max(show, p.glow).toFixed(3);
      el.classList.toggle('hot', hot === p.key);
    });
    requestAnimationFrame(loop);
  }
  resize();
  return {
    setProgress(p) { target = p; kick(); },
    highlight(key) { hot = key; kick(); },
    pointer(x, y) { pointer.x = x; pointer.y = y; },
    snap() { prog = target; },
  };
}

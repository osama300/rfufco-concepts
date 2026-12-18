/* Line-drawn 3D for the dark "systems" section: three models (pallet racking, shuttle automation,
   mezzanine) drawn as thin white lines with node dots. Each model draws itself in when it becomes
   active, and moving orange dots show the shuttles, lift and parcels at work. */
import * as THREE from 'three';

export function createWire(canvas, { mobile, reduce }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
  renderer.setClearColor(0x000000, 1);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x000000, 30, 62);
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 200);
  const target = new THREE.Vector3(0, 2.2, 0);

  const WHITE = 0xffffff, ORANGE = 0xF38B3C, BLUE = 0x6FA4E0;

  /* a model = several line layers (drawn in order) + node points + movers */
  function makeModel() {
    const g = new THREE.Group();
    const layers = [];
    const mats = [];
    function layer(color, opacity) {
      const pos = [];
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
      mats.push({ m: mat, o: opacity });
      const L = { pos, mat, seg(a, b) { pos.push(...a, ...b); }, box(x, y, z, w, h, d) {
        const X = x + w, Y = y + h, Z = z + d;
        const c = [[x,y,z],[X,y,z],[X,y,Z],[x,y,Z],[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]];
        [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].forEach(([i, j]) => L.seg(c[i], c[j]));
      } };
      layers.push(L);
      return L;
    }
    const pts = [];
    const dotMat = new THREE.PointsMaterial({ color: WHITE, size: mobile ? 2.2 : 2.6, sizeAttenuation: false, transparent: true, opacity: .9, depthWrite: false });
    mats.push({ m: dotMat, o: .9 });
    const planeMat = new THREE.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: .035, side: THREE.DoubleSide, depthWrite: false });
    mats.push({ m: planeMat, o: .035 });
    const moverMat = new THREE.PointsMaterial({ color: ORANGE, size: mobile ? 6 : 8, sizeAttenuation: false, transparent: true, opacity: 1, depthWrite: false });
    mats.push({ m: moverMat, o: 1 });
    const model = { g, layers, mats, pts, planeMat, layer, segs: 0, draw: 0, movers: null, moverMat, tick: null,
      finish() {
        let total = 0;
        model.lines = layers.map(L => {
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(L.pos, 3));
          const n = L.pos.length / 3; total += n;
          const ls = new THREE.LineSegments(geo, L.mat); ls.frustumCulled = false; g.add(ls);
          return { ls, n };
        });
        model.total = total;
        if (pts.length) {
          const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
          model.dots = new THREE.Points(pg, dotMat); model.dotN = pts.length / 3; g.add(model.dots);
        }
        return model;
      },
      setDraw(k) {               // reveal lines in order: 0 → nothing, 1 → everything
        model.draw = k;
        let budget = Math.floor(k * model.total);
        model.lines.forEach(({ ls, n }) => { const c = Math.max(0, Math.min(n, budget)); ls.geometry.setDrawRange(0, c - (c % 2)); budget -= n; });
        if (model.dots) model.dots.geometry.setDrawRange(0, Math.floor(Math.max(0, (k - .55) / .45) * model.dotN));
      },
      setOpacity(a) { mats.forEach(({ m, o }) => { m.opacity = o * a; }); g.visible = a > .002; },
    };
    return model;
  }
  const plane = (model, w, d, y, x = 0, z = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), model.planeMat); p.rotation.x = -Math.PI / 2; p.position.set(x + w / 2, y, z + d / 2); model.g.add(p); };

  /* ---------- A: selective pallet racking, 2 back-to-back rows ---------- */
  const A = makeModel();
  {
    const bays = 4, lv = 5, bw = 2.7, lh = 1.55, dep = 1.1, gap = .25, H = lv * lh + .4;
    const upr = A.layer(WHITE, .75), brace = A.layer(WHITE, .28), beam = A.layer(ORANGE, .95), pal = A.layer(WHITE, .32);
    const rows = [0, dep + gap];
    rows.forEach(z0 => {
      for (let f = 0; f <= bays; f++) {
        const x = f * bw;
        upr.seg([x, 0, z0], [x, H, z0]); upr.seg([x, 0, z0 + dep], [x, H, z0 + dep]);
        for (let k = 0; k < 7; k++) { const y0 = k * H / 7, y1 = (k + 1) * H / 7; brace.seg([x, y0, k % 2 ? z0 + dep : z0], [x, y1, k % 2 ? z0 : z0 + dep]); }
      }
      for (let l = 0; l < lv; l++) {
        const y = .15 + l * lh;
        beam.seg([0, y, z0], [bays * bw, y, z0]); beam.seg([0, y, z0 + dep], [bays * bw, y, z0 + dep]);
        for (let f = 0; f <= bays; f++) A.pts.push(f * bw, y, z0, f * bw, y, z0 + dep);
        for (let b = 0; b < bays; b++) for (let s = 0; s < 2; s++) {
          if (((b * 7 + l * 3 + s + z0 * 10) | 0) % 5 === 0) continue;
          const h = .9 + ((b + l + s) % 3) * .14;
          pal.box(b * bw + .15 + s * 1.28, y + .04, z0 + .05, 1.15, h, dep - .1);
        }
      }
    });
    A.finish();
    A.g.position.set(-bays * bw / 2, 0, -(2 * dep + gap) / 2);
    A.wrap = new THREE.Group(); A.wrap.add(A.g); A.view = { dist: 31, y: 4.1 };
  }

  /* ---------- B: shuttle automation, two deep blocks + channel + lift ---------- */
  const B = makeModel();
  {
    const bays = 8, lv = 6, bw = 1.5, lh = 1.4, deep = 4, sd = 1.3, ch = 1.2, H = lv * lh + .3;
    const z1 = deep * sd, z2 = z1 + ch, z3 = z2 + deep * sd, W = bays * bw;
    const upr = B.layer(WHITE, .55), lvl = B.layer(WHITE, .22), rail = B.layer(ORANGE, .9), lift = B.layer(BLUE, .8);
    for (let b = 0; b <= bays; b++) for (const z of [0, z1, z2, z3]) upr.seg([b * bw, 0, z], [b * bw, H, z]);
    for (let l = 0; l <= lv; l++) {
      const y = l * lh + .2;
      for (const z of [0, z1, z2, z3]) lvl.seg([0, y, z], [W, y, z]);
      for (let b = 0; b <= bays; b += 2) { lvl.seg([b * bw, y, 0], [b * bw, y, z1]); lvl.seg([b * bw, y, z2], [b * bw, y, z3]); }
      if (l < lv) { rail.seg([-2.2, y, z1 + ch / 2], [W, y, z1 + ch / 2]); }
      if (l < lv) for (let b = 0; b < bays; b++) for (let d = 0; d < deep; d++) {
        if ((b * 3 + d * 5 + l * 7) % 9 === 0) continue;
        B.pts.push(b * bw + bw / 2, y + .35, (d + .5) * sd, b * bw + bw / 2, y + .35, z2 + (d + .5) * sd);
      }
    }
    lift.box(-2.4, 0, z1 - .1, 1.2, H + .6, ch + .2);
    plane(B, W, z3, 0);
    B.finish();
    B.g.position.set(-W / 2 + 1, 0, -z3 / 2);
    B.wrap = new THREE.Group(); B.wrap.add(B.g); B.view = { dist: 36, y: 4.5 };
    // movers: one shuttle per level running the channel, one lift car
    const mv = [];
    for (let l = 0; l < lv; l++) mv.push(0, 0, 0);
    mv.push(0, 0, 0);
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(mv, 3));
    B.movers = new THREE.Points(mg, B.moverMat); B.g.add(B.movers);
    B.tick = t => {
      const a = B.movers.geometry.attributes.position;
      for (let l = 0; l < lv; l++) {
        const ph = (t * .09 + l * .37) % 1, k = ph < .5 ? ph * 2 : 2 - ph * 2;
        a.setXYZ(l, -1.6 + k * (W + 1.2), l * lh + .45, z1 + ch / 2);
      }
      const lp = (t * .12) % 1, lk = lp < .5 ? lp * 2 : 2 - lp * 2;
      a.setXYZ(lv, -1.8, .3 + lk * (H - .3), z1 + ch / 2);
      a.needsUpdate = true;
    };
  }

  /* ---------- C: three-level mezzanine with shelving + parcel path ---------- */
  const C = makeModel();
  {
    const W = 14, D = 8, FH = 2.9, floors = 3;
    const edge = C.layer(WHITE, .7), col = C.layer(WHITE, .35), shelf = C.layer(WHITE, .25), rail = C.layer(ORANGE, .9);
    for (let f = 0; f < floors; f++) {
      const y = f * FH;
      edge.box(0, y, 0, W, .12, D);
      plane(C, W, D, y + .12);
      for (let r = 0; r < 4; r++) {                     // shelving rows on each floor
        const z = 1.1 + r * 1.75;
        for (let s = 0; s < 2; s++) {
          const x0 = 1 + s * 6.3, x1 = x0 + 5.2, top = y + 2.1;
          shelf.seg([x0, y + .12, z], [x0, top, z]); shelf.seg([x1, y + .12, z], [x1, top, z]);
          for (let k = 1; k <= 4; k++) shelf.seg([x0, y + .12 + k * .5, z], [x1, y + .12 + k * .5, z]);
          C.pts.push(x0, top, z, x1, top, z);
        }
      }
      if (f > 0) { rail.seg([0, y + 1.1, 0], [W, y + 1.1, 0]); rail.seg([W, y + 1.1, 0], [W, y + 1.1, D]); }
    }
    for (let x = 0; x <= W; x += 3.5) for (const z of [0, D]) col.seg([x, 0, z], [x, (floors - 1) * FH, z]);
    C.finish();
    C.g.position.set(-W / 2, 0, -D / 2);
    C.wrap = new THREE.Group(); C.wrap.add(C.g); C.view = { dist: 33, y: 3.8 };
    // parcels sliding along the floors toward the stair side and down
    const N = 12, mv = new Float32Array(N * 3);
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mv, 3));
    C.movers = new THREE.Points(mg, C.moverMat); C.g.add(C.movers);
    C.tick = t => {
      const a = C.movers.geometry.attributes.position;
      for (let i = 0; i < N; i++) {
        const ph = (t * .06 + i / N) % 1;
        const f = 2 - Math.floor(ph * 3), k = (ph * 3) % 1;
        a.setXYZ(i, .6 + k * 13, f * FH + .35, 1.1 + ((i % 4) * 1.75) + .9);
      }
      a.needsUpdate = true;
    };
  }

  const models = [A, B, C];
  models.forEach((m, i) => { scene.add(m.wrap); m.setOpacity(i === 0 ? 1 : 0); m.setDraw(reduce ? 1 : 0); });

  /* ---------- state ---------- */
  let active = 0, shown = [1, 0, 0], drawK = [reduce ? 1 : 0, reduce ? 1 : 0, reduce ? 1 : 0];
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let view = { dist: A.view.dist, y: A.view.y };

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    // narrow screens: pull back so the model stays inside the frame
    camera.zoom = Math.min(1, Math.pow((w / h) / 1.25, .6));
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);

  let visible = false, running = false, last = 0, t = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }, { rootMargin: '100px' }).observe(canvas);
  function kick() { if (!running && visible) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
  function loop(now) {
    if (!visible) { running = false; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 3);
    pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 3);
    models.forEach((m, i) => {
      const want = i === active ? 1 : 0;
      shown[i] += (want - shown[i]) * Math.min(1, dt * (want ? 2.6 : 4));
      if (i === active && drawK[i] < 1) { drawK[i] = Math.min(1, drawK[i] + dt / 2.2); m.setDraw(1 - Math.pow(1 - drawK[i], 3)); }
      m.setOpacity(shown[i]);
      const spin = reduce ? 0 : Math.sin(t * .12 + i) * .16;
      m.wrap.rotation.y = -.62 + spin + pointer.sx * .25 + (1 - shown[i]) * (i < active ? -.5 : .5);
      m.wrap.position.y = (1 - shown[i]) * -1.2;
      if (m.tick && shown[i] > .01 && !reduce) m.tick(t);
    });
    const v = models[active].view;
    view.dist += (v.dist - view.dist) * Math.min(1, dt * 2);
    view.y += (v.y - view.y) * Math.min(1, dt * 2);
    const el = .3 + pointer.sy * .06;
    camera.position.set(0, view.y + Math.sin(el) * view.dist, Math.cos(el) * view.dist);
    target.set(0, view.y - view.dist * .12, 0);
    camera.lookAt(target);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  resize();

  return {
    setActive(i) {
      if (i === active) return;
      active = i;
      if (drawK[i] >= 1 && !reduce) { drawK[i] = .35; }  // redraw a little on each visit
      kick();
    },
    pointer(x, y) { pointer.x = x; pointer.y = y; },
  };
}

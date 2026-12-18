/* الحاسبة ثلاثية الأبعاد: كل طبلية في التقدير تظهر صندوقاً في مكانها،
   وتسقط في مواقعها كلما تغيّر النظام أو المقاسات. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { layout, DOCK, WALL } from './model.js';

const MAX = 60000;
const LOADS = [0xC9A36B, 0xD8B98A, 0xBF9358, 0xE9E6DD, 0xCFC8B8, 0x9DB5CC, 0xD2AE77];

export function createCalc(canvas, { mobile, reduce }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !mobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xE4E6E1);
  const camera = new THREE.PerspectiveCamera(35, 1, .5, 900);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.enablePan = false; controls.maxPolarAngle = Math.PI * .47; controls.minPolarAngle = .25;
  controls.autoRotate = !reduce; controls.autoRotateSpeed = .45;
  controls.enableZoom = true;

  scene.add(new THREE.HemisphereLight(0xffffff, 0xC9CCC4, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.castShadow = !mobile; sun.shadow.mapSize.set(2048, 2048);
  scene.add(sun, sun.target);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xF2F3EF, roughness: .9 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const dock = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xF2C230, transparent: true, opacity: .35 }));
  dock.rotation.x = -Math.PI / 2; dock.position.y = .01; scene.add(dock);
  const wallMat = new THREE.MeshBasicMaterial({ color: 0x18222C, transparent: true, opacity: .07, side: THREE.DoubleSide, depthWrite: false });
  const walls = new THREE.Group(); scene.add(walls);
  const outline = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x18222C })); scene.add(outline);
  const rails = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .06, 1), new THREE.MeshBasicMaterial({ color: 0xF38B3C }), 400); scene.add(rails);

  const box = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8 });
  const mesh = new THREE.InstancedMesh(box, mat, MAX);
  mesh.castShadow = !mobile; mesh.receiveShadow = true; mesh.frustumCulled = false;
  scene.add(mesh);
  const uprMat = new THREE.MeshStandardMaterial({ color: 0x2D6BB0, roughness: .5, metalness: .4 });
  const uprights = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), uprMat, 8000);
  uprights.frustumCulled = false; scene.add(uprights);

  let targets = [];     // {x,y,z,h,delay}
  let anim = 1, total = 0;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  let rnd = 1;

  function build(key, L, W, H) {
    const res = layout(key, L, W, H);
    total = res.total;
    // floor + walls
    floor.scale.set(L + 20, W + 20, 1); floor.position.set(L / 2, 0, W / 2);
    dock.scale.set(DOCK, W, 1); dock.position.set(L - DOCK / 2, .01, W / 2);
    const pts = [0,0,0, L,0,0, L,0,0, L,0,W, L,0,W, 0,0,W, 0,0,W, 0,0,0];
    outline.geometry.dispose(); outline.geometry = new THREE.BufferGeometry(); outline.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    walls.clear();
    const wh = Math.min(H, 30);
    for (const [w, x, z, ry] of [[L, L / 2, 0, 0], [L, L / 2, W, 0], [W, 0, W / 2, Math.PI / 2]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, wh), wallMat); p.position.set(x, wh / 2, z); p.rotation.y = ry; walls.add(p);
    }
    // pallets
    targets = [];
    const x0 = L - DOCK - res.along * res.sys.pitch; // racks end at the dock line
    let ui = 0, ri = 0;
    res.strips.forEach(st => {
      if (st.type === 'rail') {
        if (ri < 400) { m.compose(v.set(x0 + res.along * res.sys.pitch / 2, .03, st.y + st.h / 2), q.identity(), s.set(res.along * res.sys.pitch + 2, 1, .35)); rails.setMatrixAt(ri++, m); }
        return;
      }
      if (st.type !== 'rack') return;
      for (let d = 0; d < st.deep; d++) {
        const z = st.y + (d + .5) * (st.h / st.deep);
        for (let a = 0; a < res.along; a++) {
          const x = x0 + (a + .5) * res.sys.pitch;
          for (let l = 0; l < res.levels; l++) {
            if (targets.length >= MAX) break;
            rnd = (rnd * 16807) % 2147483647;
            targets.push({ x, z, y: l * res.levelPitch + .15, h: 1.05 + (rnd % 100) / 300, c: LOADS[rnd % LOADS.length], delay: (a / Math.max(1, res.along)) * .45 + (l / res.levels) * .35 + (rnd % 100) / 900 });
          }
        }
      }
      // a thin upright line at every bay on each rack face (visual cue of the structure)
      for (const zf of [st.y, st.y + st.h]) for (let a = 0; a <= res.along; a += (res.sys.pitch < 1.4 ? 2 : 1)) {
        if (ui >= 8000) break;
        const top = res.levels * res.levelPitch + .3;
        m.compose(v.set(x0 + a * res.sys.pitch, top / 2, zf), q.identity(), s.set(.08, top, .08)); uprights.setMatrixAt(ui++, m);
      }
    });
    uprights.count = ui; uprights.instanceMatrix.needsUpdate = true;
    rails.count = ri; rails.instanceMatrix.needsUpdate = true;
    mesh.count = targets.length;
    targets.forEach((t, i) => mesh.setColorAt(i, col.setHex(t.c)));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    anim = reduce ? 1 : 0;
    place();
    // camera framing
    const span = Math.max(L, W * 1.3);
    controls.target.set(L / 2, Math.min(H, 12) * .25, W / 2);
    if (!framed) { camera.position.set(L / 2 - span * .95, span * .95, W / 2 + span * 1.25); framed = true; }
    else { const dir = camera.position.clone().sub(controls.target).normalize(); camera.position.copy(controls.target).addScaledVector(dir, span * 1.9); }
    camera.far = span * 8; camera.updateProjectionMatrix();
    controls.minDistance = span * .5; controls.maxDistance = span * 3;
    sun.position.set(L * .2, span * 1.2, W * 1.4); sun.target.position.set(L / 2, 0, W / 2);
    const sc = sun.shadow.camera; sc.left = -span; sc.right = span; sc.top = span; sc.bottom = -span; sc.far = span * 4; sc.updateProjectionMatrix();
    kick();
    return res;
  }
  let framed = false;

  function place() {
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i];
      const k = Math.min(1, Math.max(0, (anim - t.delay) / .25));
      const e = 1 - Math.pow(1 - k, 3);
      const vis = k > 0 ? 1 : .0001;
      m.compose(v.set(t.x, t.y + t.h / 2 + (1 - e) * 14, t.z), q.identity(), s.set(.98 * vis, t.h * vis, 1.05 * vis));
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(() => { resize(); kick(); }).observe(canvas);

  let visible = false, running = false, last = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(canvas);
  controls.addEventListener('start', kick);
  function kick() { if (!running && visible) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
  function loop(now) {
    if (!visible) { running = false; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (anim < 1.2) { anim += dt / 1.3; place(); }
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  resize();
  return { build };
}

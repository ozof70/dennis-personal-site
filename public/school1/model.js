// Interactive 3D concept model of Neara, built from the design dimensions (W 20 × L 23 × H 20 cm).
// Units are centimetres. Swap in a GLB from CAD later by replacing buildRobot().
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const stage = document.getElementById('stage3d');
const canvas = document.getElementById('robot3d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch {
  stage.classList.add('no-webgl');
  throw new Error('WebGL unavailable');
}
window.NEARA_3D_READY = true;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(30, 1, 1, 400);
camera.position.set(64, 29, 80);

scene.add(new THREE.HemisphereLight(0xfff3e0, 0x2a2420, 0.7));
const key = new THREE.DirectionalLight(0xffefd9, 2.2); key.position.set(22, 34, 28); scene.add(key);
const rim = new THREE.DirectionalLight(0xffb347, 1.6); rim.position.set(-26, 14, -30); scene.add(rim);

/* ---------- materials ---------- */
const shell = new THREE.MeshPhysicalMaterial({ color: 0xefe6d8, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 });
const charcoal = new THREE.MeshStandardMaterial({ color: 0x24211e, roughness: 0.6 });
const rubber = new THREE.MeshStandardMaterial({ color: 0x151413, roughness: 0.9 });
const hubMat = new THREE.MeshStandardMaterial({ color: 0x8c8780, roughness: 0.4, metalness: 0.3 });
const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a0d12, roughness: 0.05, metalness: 0.2, clearcoat: 1 });
const band = new THREE.MeshBasicMaterial({ color: 0xffb347 });

/* ---------- LED face texture ---------- */
const faceCanvas = document.createElement('canvas'); faceCanvas.width = 768; faceCanvas.height = 256;
const fctx = faceCanvas.getContext('2d');
const faceTex = new THREE.CanvasTexture(faceCanvas); faceTex.colorSpace = THREE.SRGBColorSpace;
const dots = (pts, color) => { fctx.fillStyle = color; fctx.shadowColor = color; fctx.shadowBlur = 14; for (const [x, y] of pts) { fctx.beginPath(); fctx.arc(x, y, 8, 0, 7); fctx.fill(); } };
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const ring = (cx, cy, r, n) => arc(cx, cy, r, 0, Math.PI * 2 * (n - 1) / n, n);
const FACES = [
  () => dots([...arc(270, 150, 46, Math.PI * 1.1, Math.PI * 1.9, 7), ...arc(498, 150, 46, Math.PI * 1.1, Math.PI * 1.9, 7)], '#f6f1e8'),            // idle: happy arcs
  () => dots([...ring(270, 120, 36, 12), ...ring(498, 120, 36, 12)], '#f6f1e8'),                                                                   // patrolling: open eyes
  () => dots([...arc(270, 135, 40, Math.PI * 1.1, Math.PI * 1.9, 6), ...arc(498, 135, 40, Math.PI * 1.1, Math.PI * 1.9, 6), ...arc(384, 150, 40, Math.PI * .2, Math.PI * .8, 6)], '#f6f1e8'), // chatting: smile
  () => dots([...ring(270, 128, 26, 9), ...ring(498, 120, 40, 13), [600, 70], [622, 56], [640, 70], [630, 92]], '#ffd59a'),                         // checking: o O ?
  () => dots([[384, 52], [384, 82], [384, 112], [384, 142], [384, 202], [292, 128], [476, 128], [262, 128], [506, 128]], '#ff5a4f'),              // emergency: !
];
let face = 0, alertMode = false;
function drawFace(n) {
  face = n; alertMode = n === 4;
  fctx.clearRect(0, 0, 768, 256); fctx.fillStyle = '#000'; fctx.fillRect(0, 0, 768, 256);
  FACES[n](); faceTex.needsUpdate = true;
  band.color.set(alertMode ? 0xff5a4f : 0xffb347);
}

/* ---------- geometry ---------- */
const PROFILE = [[0, 2.5], [7.8, 2.5], [9.2, 3.2], [9.8, 4.5], [10, 6.5], [9.9, 9], [9.5, 11.5], [8.7, 14], [7.3, 16.4], [5.3, 18.4], [2.8, 19.6], [0, 20]];
const rAt = y => { for (let i = 1; i < PROFILE.length; i++) { const [r0, y0] = PROFILE[i - 1], [r1, y1] = PROFILE[i]; if (y >= y0 && y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0 || 1); } return 0; };
const lathe = (y0, y1, grow, n, phiStart = 0, phiLen = Math.PI * 2) => {
  const pts = []; for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; pts.push(new THREE.Vector2(rAt(y) + grow, y)); }
  return new THREE.LatheGeometry(pts, 72, phiStart, phiLen);
};
const ZS = 1.12; // body is 23 cm long vs 20 cm wide

function buildRobot() {
  const g = new THREE.Group();
  const body = new THREE.Group(); body.scale.z = ZS; g.add(body);
  const pts = PROFILE.map(([r, y]) => new THREE.Vector2(r, y));
  body.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 96), shell));
  body.add(new THREE.Mesh(lathe(2.5, 5.4, 0.06, 8), charcoal));                                   // lower skirt
  // rounded-rectangle visor: an alpha mask cut out of the curved strip
  const m = document.createElement('canvas'); m.width = 768; m.height = 256; const mc = m.getContext('2d');
  mc.fillStyle = '#000'; mc.fillRect(0, 0, 768, 256); mc.fillStyle = '#fff'; mc.beginPath(); mc.roundRect(60, 8, 648, 240, [70, 70, 120, 120]); mc.fill();
  const visor = new THREE.MeshPhysicalMaterial({ color: 0x0c0b0a, roughness: 0.12, clearcoat: 1, emissive: 0xffffff, emissiveMap: faceTex, emissiveIntensity: 1.6, alphaMap: new THREE.CanvasTexture(m), alphaTest: 0.5 });
  body.add(new THREE.Mesh(lathe(7.6, 15.2, 0.12, 24, -1.15, 2.3), visor));                          // glossy face visor
  body.add(new THREE.Mesh(lathe(7.1, 7.45, 0.16, 2, -0.8, 1.6), band));                             // warm light band
  // camera on the brow
  const cam = new THREE.Group(); cam.position.set(0, 16.9, 7.4 * ZS); cam.rotation.x = 0.35; g.add(cam);
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.6, 2.4, 40), charcoal); housing.rotation.x = Math.PI / 2; cam.add(housing);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.6, 40), glass); lens.rotation.x = Math.PI / 2; lens.position.z = 1.3; cam.add(lens);
  const glint = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), new THREE.MeshBasicMaterial({ color: 0x6aa0c8 })); glint.position.set(0.5, 0.5, 1.6); cam.add(glint);
  // ear bump, emergency stop, privacy shutter
  const ear = new THREE.Mesh(new THREE.SphereGeometry(1.7, 32, 32), shell); ear.position.set(6, 17.4, 1.5 * ZS); g.add(ear);
  const estop = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.45, 0.9, 32), new THREE.MeshPhysicalMaterial({ color: 0xc8231b, roughness: 0.3, clearcoat: 1 })); estop.position.set(0, 19.95, -1.8 * ZS); g.add(estop);
  // side speaker grille
  const holeGeo = new THREE.CircleGeometry(0.22, 10), holeMat = new THREE.MeshBasicMaterial({ color: 0x3a342d });
  for (const side of [1, -1]) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    if (i * i + j * j > 10) continue;
    const y = 10 + j * 0.75, z = (-1.5 + i * 0.75) * ZS, r = rAt(y) + 0.02, x = side * Math.sqrt(Math.max(r * r - (z / ZS) ** 2, 0));
    const h = new THREE.Mesh(holeGeo, holeMat); h.position.set(x, y, z); h.lookAt(x * 2, y, z * 2 / ZS); g.add(h);
  }
  // back: handle recess and charging contacts
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(1.1, 6, 8, 16), charcoal); handle.rotation.z = Math.PI / 2; handle.scale.z = 0.4; handle.position.set(0, 15, -rAt(15) * ZS + 0.15); g.add(handle);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.9, 0.8), charcoal); plate.position.set(0, 4.6, -rAt(4.6) * ZS + 0.1); g.add(plate);
  const gold = new THREE.MeshStandardMaterial({ color: 0xd6a648, metalness: 1, roughness: 0.25 });
  for (const x of [-1.7, 1.7]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.5, 24), gold); c.rotation.x = Math.PI / 2; c.position.set(x, 4.6, -rAt(4.6) * ZS - 0.35); g.add(c); }
  // four wheels
  const wheels = [];
  for (const x of [-9.4, 9.4]) for (const z of [-6.4, 6.4]) {
    const w = new THREE.Group(); w.position.set(x, 4, z); g.add(w); wheels.push(w);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 1.9, 40), rubber); tire.rotation.z = Math.PI / 2; w.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 2.9, 32), hubMat); hub.rotation.z = Math.PI / 2; w.add(hub);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 3, 20), charcoal); cap.rotation.z = Math.PI / 2; w.add(cap);
    for (const s of [-1, 1]) { const lip = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.55, 12, 40), rubber); lip.rotation.y = Math.PI / 2; lip.position.x = s * 0.9; w.add(lip); }
  }
  g.userData.wheels = wheels;
  return g;
}

const robot = buildRobot();
robot.traverse(o => { if (o.isMesh) o.castShadow = true; });
scene.add(robot);

/* ---------- stage: floor with a fading grid, warm spotlight, radar waves ---------- */
const fc = document.createElement('canvas'); fc.width = fc.height = 1024;
const fx = fc.getContext('2d');
fx.fillStyle = '#1b1814'; fx.fillRect(0, 0, 1024, 1024);
fx.strokeStyle = 'rgba(239,230,216,.10)'; fx.lineWidth = 1.5;
for (let i = 0; i <= 1024; i += 32) { fx.beginPath(); fx.moveTo(i, 0); fx.lineTo(i, 1024); fx.moveTo(0, i); fx.lineTo(1024, i); fx.stroke(); }
const ac = document.createElement('canvas'); ac.width = ac.height = 256;
const ax = ac.getContext('2d'), ag = ax.createRadialGradient(128, 128, 0, 128, 128, 128);
ag.addColorStop(0, '#fff'); ag.addColorStop(.45, '#bbb'); ag.addColorStop(1, '#000'); ax.fillStyle = ag; ax.fillRect(0, 0, 256, 256);
const floorTex = new THREE.CanvasTexture(fc); floorTex.colorSpace = THREE.SRGBColorSpace; floorTex.anisotropy = 4;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(320, 320),
  new THREE.MeshStandardMaterial({ map: floorTex, alphaMap: new THREE.CanvasTexture(ac), transparent: true, roughness: .92, depthWrite: false }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

key.intensity = 1.1;
const spot = new THREE.SpotLight(0xffe0b0, 3200, 0, 0.42, 0.85, 2);
spot.position.set(14, 62, 22); spot.target.position.set(0, 4, 0);
spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.radius = 6; spot.shadow.bias = -0.0005;
scene.add(spot, spot.target);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const ringGeo = new THREE.RingGeometry(0.97, 1, 128);
const rings = [0, 1, 2].map(i => {
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.05; m.userData.phase = i / 3; scene.add(m); return m;
});

/* ---------- controls ---------- */
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 9, 0);
controls.enableDamping = true; controls.enablePan = false; controls.enableZoom = false;
controls.minPolarAngle = 0.7; controls.maxPolarAngle = 1.45;
controls.autoRotate = !reduce; controls.autoRotateSpeed = 0.7;
let resumeTimer;
controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(resumeTimer); });
controls.addEventListener('end', () => { if (!reduce) resumeTimer = setTimeout(() => { controls.autoRotate = true; }, 5000); });

addEventListener('neara:face', e => drawFace(e.detail));
drawFace(window.NEARA_FACE ?? 1);

/* ---------- framing: robot sits right of the copy on desktop, below it on phones ---------- */
const resize = () => {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  const wide = w > 960;
  camera.fov = wide ? 30 : 34;
  if (wide) camera.setViewOffset(w, h, -w * 0.2, h * 0.02, w, h);
  else camera.setViewOffset(w, h, 0, -h * 0.2, w, h);
  camera.updateProjectionMatrix();
};
new ResizeObserver(resize).observe(stage); resize();

let visible = true, raf;
const clock = new THREE.Clock();
const loop = () => {
  const t = clock.getElapsedTime();
  if (!reduce) {
    robot.position.y = Math.sin(t * 1.6) * 0.12;
    robot.rotation.y = face === 1 ? Math.sin(t * 0.5) * 0.45 : robot.rotation.y * 0.95;
    if (face === 1) robot.userData.wheels.forEach(w => { w.rotation.x += 0.02 * Math.cos(t * 0.5); });
    band.color.set(alertMode ? (Math.sin(t * 10) > 0 ? 0xff5a4f : 0x5a1410) : 0xffb347);
    for (const r of rings) {
      const p = (t / 4.5 + r.userData.phase) % 1, s = 12 + p * 110;
      r.scale.set(s, s, 1);
      r.material.color.set(alertMode ? 0xff5a4f : 0xffb347);
      r.material.opacity = (1 - p) * (alertMode ? 0.55 : 0.32);
    }
  }
  controls.update();
  renderer.render(scene, camera);
  if (visible) raf = requestAnimationFrame(loop);
};
new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible) loop(); }).observe(stage);
loop();

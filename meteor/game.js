/* Meteor Shower · first-person pixel space shooter (three.js) */
import * as THREE from "./vendor/three.module.min.js";

const CFG = window.METEOR_CONFIG;
const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];

/* testing overrides: ?score=950&boss=1 */
const qs = new URLSearchParams(location.search);
const START_SCORE = Math.max(0, +(qs.get("score") ?? CFG.dev.startScore) || 0);
const START_BOSS = Math.min(CFG.bosses.length, Math.max(0, +(qs.get("boss") ?? CFG.dev.startBoss) || 0));

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem("toka:" + k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem("toka:" + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
};

/* ───────────── renderer / scene ───────────── */
const canvas = $("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
renderer.setPixelRatio(1);
const scene = new THREE.Scene();
const BG = 0x02061a;
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 210, 340);
const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 900);
scene.add(camera);

function resize() {
  const p = Math.max(1, CFG.pixelSize || 3);
  renderer.setSize(Math.ceil(innerWidth / p), Math.ceil(innerHeight / p), false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

scene.add(new THREE.HemisphereLight(0x9cc0ff, 0x0a1440, 1.4));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(40, 60, 40);
scene.add(sun);
const rim = new THREE.DirectionalLight(0x00e1ff, 1.2);
rim.position.set(-60, -30, -80);
scene.add(rim);
const boomLight = new THREE.PointLight(0x9fd8ff, 0, 90, 1);
scene.add(boomLight);

/* ── backdrop: stars, speed dust, nebulae, a planet ── */
const STAR_N = 650, DEPTH = 520;
const starGeo = new THREE.BufferGeometry();
const starPos = new Float32Array(STAR_N * 3), starCol = new Float32Array(STAR_N * 3);
const starPalette = [new THREE.Color(0x8fa6d8), new THREE.Color(0x5a78c8), new THREE.Color(0x3d5596), new THREE.Color(0x2c3f73), new THREE.Color(0xc8d6f5)];
for (let i = 0; i < STAR_N; i++) {
  starPos[i * 3] = rand(-260, 260);
  starPos[i * 3 + 1] = rand(-200, 200);
  starPos[i * 3 + 2] = rand(-DEPTH, 0);
  const c = pick(starPalette);
  starCol.set([c.r, c.g, c.b], i * 3);
}
starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 1, sizeAttenuation: false, vertexColors: true, fog: false }));
scene.add(stars);

const DUST_N = 40;
const dustPos = new Float32Array(DUST_N * 6);
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.LineSegments(dustGeo, new THREE.LineBasicMaterial({ color: 0x3a5fd0, transparent: true, opacity: 0.28, fog: false }));
const dustSeed = [];
for (let i = 0; i < DUST_N; i++) dustSeed.push({ x: rand(-70, 70), y: rand(-45, 45), z: rand(-240, 0) });
scene.add(dust);

function glowTexture(inner, outer) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner);
  gr.addColorStop(1, outer);
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  return t;
}
[[-260, 120, -700, 520, "rgba(40,90,255,.35)"], [300, -80, -720, 460, "rgba(0,200,255,.18)"], [60, 220, -760, 380, "rgba(120,80,255,.18)"]].forEach(([x, y, z, s, col]) => {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(col, "rgba(0,0,0,0)"), fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  sp.position.set(x, y, z);
  sp.scale.set(s, s, 1);
  scene.add(sp);
});
const planet = new THREE.Mesh(new THREE.SphereGeometry(70, 14, 10), new THREE.MeshLambertMaterial({ color: 0x2456d8, emissive: 0x061a55, flatShading: true, fog: false }));
planet.position.set(-360, 190, -680);
scene.add(planet);
const ring = new THREE.Mesh(new THREE.TorusGeometry(110, 5, 3, 28), new THREE.MeshLambertMaterial({ color: 0x7fb6ff, emissive: 0x0d2a70, flatShading: true, fog: false }));
ring.rotation.set(1.25, 0.2, 0.3);
planet.add(ring);

/* ── the ship's two cannons, fixed to the camera ── */
const cannonMat = new THREE.MeshLambertMaterial({ color: 0x1b2850, flatShading: true });
const stripeMat = new THREE.MeshBasicMaterial({ color: 0x00e1ff });
const cannons = [-1, 1].map((side) => {
  const g = new THREE.Group();
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 2.6), cannonMat);
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 1.2), cannonMat);
  housing.position.set(0, -0.1, 0.9);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 1.6), stripeMat);
  stripe.position.set(0, 0.2, 0.1);
  const tip = new THREE.Object3D();
  tip.position.set(0, 0, -1.4);
  const flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial({ color: 0xbff4ff }));
  flash.position.copy(tip.position);
  flash.visible = false;
  g.add(barrel, housing, stripe, tip, flash);
  g.position.set(side * 2.3, -1.75, -3.6);
  g.scale.setScalar(0.8);
  g.rotation.y = side * 0.06;
  g.userData = { tip, flash, rest: g.position.z, side };
  camera.add(g);
  return g;
});

/* ───────────── shared geometry & materials ───────────── */
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function rockGeo(seed) {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position, r = mulberry(seed), offs = new Map(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const key = v.x.toFixed(3) + "," + v.y.toFixed(3) + "," + v.z.toFixed(3);
    if (!offs.has(key)) offs.set(key, 0.72 + r() * 0.5);
    v.multiplyScalar(offs.get(key));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
const ROCKS = [1, 2, 3, 4, 5, 6].map(rockGeo);
const METEOR_LOOK = {
  normal: () => new THREE.MeshLambertMaterial({ color: pick([0x8a98c4, 0x7d8bb8, 0x93a0c8]), emissive: 0x1a2a5c, flatShading: true }),
  silver: () => new THREE.MeshPhongMaterial({ color: 0xc9d6ef, emissive: 0x1d2a4a, specular: 0xffffff, shininess: 80, flatShading: true }),
  gold: () => new THREE.MeshPhongMaterial({ color: 0xffc23a, emissive: 0x5a3600, specular: 0xfff2b0, shininess: 70, flatShading: true }),
};
const SHARD = { normal: [0x8a9cc8, 0x4a5a85, 0x00e1ff], silver: [0xffffff, 0xc9d6ef, 0x9cc0ff], gold: [0xffe08a, 0xffc23a, 0xffffff] };

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const basicCache = new Map();
const basic = (c) => { if (!basicCache.has(c)) basicCache.set(c, new THREE.MeshBasicMaterial({ color: c })); return basicCache.get(c); };

/* ───────────── audio (synthesised, no files) ───────────── */
let ac = null, master = null, noiseBuf = null;
let muted = !!store.get("meteor-mute");
function audio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.45;
    master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === "suspended") ac.resume();
  return ac;
}
function tone(type, f0, f1, dur, vol, delay = 0) {
  if (!ac) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function noise(dur, vol, f0, f1) {
  if (!ac) return;
  const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf;
  f.type = "lowpass";
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t);
  s.stop(t + dur);
}
const sfx = {
  zap(lv) { tone("square", 1500 - lv * 250, 160, 0.09, 0.07); tone("sawtooth", 700 - lv * 120, 90, 0.07, 0.05); },
  tick() { tone("square", 1800, 1200, 0.03, 0.04); },
  core() { tone("square", 2400, 1600, 0.05, 0.06); },
  boom(s = 1) { noise(0.25 + s * 0.35, 0.35 * Math.min(1.6, s), 2400, 60); tone("sine", 140, 35, 0.25 + s * 0.2, 0.25 * Math.min(1.5, s)); },
  hurt() { tone("sawtooth", 160, 40, 0.35, 0.22); noise(0.3, 0.25, 900, 80); },
  block() { tone("triangle", 300, 260, 0.06, 0.06); },
  alarm() { for (let i = 0; i < 3; i++) { tone("square", 660, 640, 0.18, 0.08, i * 0.42); tone("square", 440, 430, 0.18, 0.08, i * 0.42 + 0.2); } },
  up() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone("square", f, f, 0.12, 0.07, i * 0.08)); },
  shield() { tone("sine", 200, 900, 0.5, 0.12); },
  charge() { noise(0.9, 0.5, 5000, 80); tone("sawtooth", 90, 30, 0.8, 0.3); tone("square", 2600, 120, 0.5, 0.1); },
};

/* ───────────── HUD helpers ───────────── */
const popsEl = $("pops"), crossEl = $("cross"), bannerEl = $("banner");
const tmpV = new THREE.Vector3();
function toScreen(p) {
  tmpV.copy(p).project(camera);
  return { x: (tmpV.x + 1) / 2 * innerWidth, y: (1 - tmpV.y) / 2 * innerHeight, behind: tmpV.z > 1 };
}
function pop(text, pos, cls = "") {
  if (popsEl.childElementCount > 40) popsEl.firstChild.remove();
  const s = toScreen(pos);
  if (s.behind) return;
  const d = document.createElement("div");
  d.className = "pop " + cls;
  d.textContent = text;
  d.style.left = s.x + rand(-10, 10) + "px";
  d.style.top = s.y + rand(-6, 6) + "px";
  popsEl.appendChild(d);
  setTimeout(() => d.remove(), 760);
}
let bannerT = 0;
function banner(html, cls = "", dur = 2.2, color = null) {
  clearTimeout(bannerT);
  bannerEl.innerHTML = html;
  bannerEl.className = "banner " + cls;
  bannerEl.style.setProperty("--dur", dur + "s");
  if (color != null) bannerEl.style.setProperty("--bc", "#" + color.toString(16).padStart(6, "0"));
  void bannerEl.offsetWidth;
  bannerEl.classList.add("on");
  bannerT = setTimeout(() => (bannerEl.className = "banner"), dur * 1000);
}
const fmt = (n) => Math.round(n).toLocaleString("en-US");

/* ───────────── game state ───────────── */
const G = {
  mode: "menu",              // menu | play | paused | over
  score: 0, best: store.get("meteor")?.v || 0,
  hp: CFG.player.hp, beaten: 0, endless: false,
  stageTime: 0, spawnT: 0,
  firing: false, cool: 0, side: 0,
  shake: 0, time: 0,
  inv: { charge: 0, screw: 0 }, lootAt: null, lootEnd: 0, droneShown: -1,
};
const meteors = [];   // shower + boss meteors + minion bolts
const minions = [];
const parts = [];
const beams = [];
let boss = null;
const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
const ndc = new THREE.Vector2();
const raycaster = new THREE.Raycaster();

const stageIdx = () => Math.min(G.beaten, CFG.stages.length - 1);
const stage = () => CFG.stages[stageIdx()];
const laserLv = () => Math.min(G.beaten, CFG.laser.levels.length - 1);
const laser = () => CFG.laser.levels[laserLv()];

/* ───────────── particles & beams ───────────── */
function burst(pos, colors, n, speed, size, life = 0.7) {
  for (let i = 0; i < n; i++) {
    if (parts.length > 420) { const old = parts.shift(); scene.remove(old.mesh); }
    const m = new THREE.Mesh(boxGeo, basic(pick(colors)));
    m.position.copy(pos);
    const s = size * rand(0.5, 1.2);
    m.scale.setScalar(s);
    const v = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(speed * rand(0.3, 1));
    scene.add(m);
    parts.push({ mesh: m, v, life: life * rand(0.6, 1.1), max: life, s, spin: rand(-8, 8) });
  }
}
function updateParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= dt;
    if (p.life <= 0) { scene.remove(p.mesh); parts.splice(i, 1); continue; }
    p.mesh.position.addScaledVector(p.v, dt);
    p.v.multiplyScalar(1 - dt * 1.8);
    p.mesh.rotation.x += p.spin * dt;
    p.mesh.rotation.y += p.spin * dt;
    p.mesh.scale.setScalar(p.s * Math.max(0.05, p.life / p.max));
  }
}
const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true).translate(0, 0.5, 0);
const beamOuter = new THREE.MeshBasicMaterial({ color: 0x1e8bff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const beamInner = new THREE.MeshBasicMaterial({ color: 0xe6fbff, fog: false });
const UP = new THREE.Vector3(0, 1, 0);
function beam(from, to, lv, width, life = 0.075) {
  const dir = to.clone().sub(from), len = dir.length();
  dir.normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
  const w = width ?? 0.22 + lv * 0.1;
  const outer = new THREE.Mesh(beamGeo, beamOuter), inner = new THREE.Mesh(beamGeo, beamInner);
  for (const [m, r] of [[outer, w], [inner, w * 0.38]]) {
    m.position.copy(from);
    m.quaternion.copy(q);
    m.scale.set(r, len, r);
    scene.add(m);
  }
  beams.push({ outer, inner, life, max: life, w });
}
function updateBeams(dt) {
  for (let i = beams.length - 1; i >= 0; i--) {
    const b = beams[i];
    b.life -= dt;
    if (b.life <= 0) { scene.remove(b.outer, b.inner); beams.splice(i, 1); continue; }
    const k = b.life / b.max;
    b.outer.scale.x = b.outer.scale.z = b.w * k;
    b.inner.scale.x = b.inner.scale.z = b.w * 0.38 * k;
  }
}
function flashLight(pos, power) {
  boomLight.position.copy(pos);
  boomLight.intensity = Math.max(boomLight.intensity, power);
}

/* ───────────── meteors ───────────── */
function pickType() {
  const M = CFG.meteors, total = M.normal.weight + M.silver.weight + M.gold.weight;
  let r = Math.random() * total;
  for (const k of ["normal", "silver", "gold"]) { if ((r -= M[k].weight) < 0) return k; }
  return "normal";
}
function addMeteor({ type, pos, target, speed, hp, damage, points, size, mat, shards, bolt = false }) {
  const geo = bolt ? boltGeo : pick(ROCKS);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(pos);
  mesh.scale.setScalar(size);
  mesh.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
  scene.add(mesh);
  const vel = target.clone().sub(pos).normalize().multiplyScalar(speed);
  const m = { mesh, type, hp, max: hp, damage, points, r: size, vel, spin: new THREE.Vector3(rand(-1.5, 1.5), rand(-1.5, 1.5), rand(-1.5, 1.5)), flash: 0, shards, bolt, trail: 0, baseEmissive: mat.emissive ? mat.emissive.getHex() : 0 };
  meteors.push(m);
  return m;
}
function spawnShowerMeteor() {
  const st = stage(), type = pickType(), def = CFG.meteors[type];
  const pos = new THREE.Vector3(rand(-95, 95), rand(-60, 60), -280);
  const target = new THREE.Vector3(rand(-7, 7), rand(-4.5, 4.5), 2);
  const ramp = 1 + Math.min(0.3, G.stageTime / 300);
  addMeteor({
    type, pos, target,
    speed: st.speed * ramp * rand(0.85, 1.2),
    hp: def.hp * st.hpMul, damage: st.damage[type], points: def.points,
    size: def.size * rand(0.8, 1.25), mat: METEOR_LOOK[type](), shards: SHARD[type],
  });
}
const boltGeo = new THREE.OctahedronGeometry(1, 0);
function destroyMeteor(i, byPlayer) {
  const m = meteors[i];
  scene.remove(m.mesh);
  meteors.splice(i, 1);
  if (!byPlayer) return;
  const p = m.mesh.position;
  burst(p, m.shards, m.bolt ? 6 : 12 + (m.type === "gold" ? 10 : 0), 18 + m.r * 4, m.r * 0.38, 0.6);
  flashLight(p, m.type === "gold" ? 60 : 30);
  sfx.boom(m.bolt ? 0.3 : m.r / 3.4 * (m.type === "gold" ? 1.4 : 1));
  if (m.points) {
    addScore(m.points);
    pop("+" + m.points, p, "pts " + (m.type === "silver" ? "silver" : m.type === "gold" ? "gold" : ""));
  }
  if (m.type === "gold") G.shake = Math.max(G.shake, 0.25);
}
function updateMeteors(dt) {
  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i], mesh = m.mesh;
    mesh.position.addScaledVector(m.vel, dt);
    mesh.rotation.x += m.spin.x * dt;
    mesh.rotation.y += m.spin.y * dt;
    if (m.flash > 0) {
      m.flash -= dt;
      mesh.material.emissive?.setHex(m.flash > 0 ? 0x8fb4ff : m.baseEmissive ?? 0x000000);
    }
    if (m.type === "gold" || m.type === "silver" || m.bolt) {
      m.trail -= dt;
      if (m.trail <= 0) { m.trail = 0.05; burst(mesh.position, m.shards, 1, 2, m.r * (m.bolt ? 0.35 : 0.22), 0.35); }
    }
    if (mesh.position.z > -1.2) {
      scene.remove(mesh);
      meteors.splice(i, 1);
      hurt(m.damage);
    }
  }
}

/* ───────────── saucers (bosses & minions) ───────────── */
function makeSaucer(color, s) {
  const root = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group();
  tilt.rotation.x = 0.42;
  root.add(tilt);
  tilt.add(spin);
  const col = new THREE.Color(color);
  const hullMat = new THREE.MeshLambertMaterial({ color: 0x27324f, emissive: col.clone().multiplyScalar(0.12), flatShading: true });
  const profile = [[0.01, -2.4], [4, -2], [9, -0.7], [12.5, 0], [9.5, 1], [5, 1.5], [0.01, 1.6]].map(([x, y]) => new THREE.Vector2(x * s, y * s));
  const hull = new THREE.Mesh(new THREE.LatheGeometry(profile, 10), hullMat);
  const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(11.5 * s, 0.9 * s, 4, 14).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: col.clone().multiplyScalar(0.5), emissive: col.clone().multiplyScalar(0.45), flatShading: true }));
  const domeMat = new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.6, shininess: 90, flatShading: true });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4.4 * s, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.position.y = 1.2 * s;
  const belly = new THREE.Mesh(new THREE.CylinderGeometry(3 * s, 3.6 * s, 0.6 * s, 8), new THREE.MeshBasicMaterial({ color }));
  belly.position.y = -2.3 * s;
  const lights = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const l = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffffff : color }));
    l.scale.setScalar(1.1 * s);
    l.position.set(Math.cos(a) * 12.6 * s, 0.1 * s, Math.sin(a) * 12.6 * s);
    spin.add(l);
    lights.push(l);
  }
  spin.add(hull, rimMesh, dome, belly);
  return { root, tilt, spin, hull, rim: rimMesh, dome, domeMat, lights, s };
}
function makeShield(radius, color) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 1), new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.55, fog: false })));
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(radius * 0.98, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.1, depthWrite: false, fog: false })));
  g.scale.set(1, 0.62, 1);
  return g;
}

function startBoss(idx) {
  const cfg = CFG.bosses[idx];
  const sau = makeSaucer(cfg.color, 1.3);
  sau.root.position.set(0, 30, -360);
  scene.add(sau.root);
  const shield = makeShield(19.5, cfg.color);
  shield.visible = false;
  sau.root.add(shield);
  boss = {
    idx, cfg, sau, shield,
    hp: cfg.hp, max: cfg.hp,
    state: "enter", t: 0, phaseT: 0,
    target: new THREE.Vector3(0, 6, -105),
    dodgeT: 0, shotT: 1, waves: [...(cfg.minionWaves || [])],
    vel: new THREE.Vector3(), hitFlash: 0, dieT: 0,
  };
  const bossEl = $("boss");
  bossEl.hidden = false;
  bossEl.style.setProperty("--bc", "#" + cfg.color.toString(16).padStart(6, "0"));
  $("boss-name").textContent = cfg.name;
  setBossBar();
  setPhase("INCOMING", false);
  banner(`WARNING<small>${cfg.name} APPROACHING</small>`, "warn", 3, cfg.color);
  sfx.alarm();
  setNext();
}
function setPhase(text, hot) {
  const el = $("boss-phase");
  el.textContent = text;
  el.className = "boss-phase" + (hot ? " hot" : "");
  $("boss").classList.toggle("shield", !!boss?.shield.visible);
}
function setBossBar() {
  if (!boss) return;
  $("boss-fill").style.width = Math.max(0, (boss.hp / boss.max) * 100) + "%";
  $("boss-hp").textContent = fmt(Math.max(0, boss.hp)) + " / " + fmt(boss.max);
}
function spawnMinions() {
  const mc = boss.cfg.minions;
  for (let i = 0; i < mc.count; i++) {
    const sau = makeSaucer(boss.cfg.color, 0.24);
    sau.root.position.copy(boss.sau.root.position);
    scene.add(sau.root);
    minions.push({ sau, hp: mc.hp, max: mc.hp, a: (i / mc.count) * Math.PI * 2, ph: rand(0, 6), fireT: rand(1, mc.fireEvery * 1.4), flash: 0 });
  }
  boss.shield.visible = true;
  boss.state = "minions";
  setPhase("SHIELD UP · DESTROY THE MINIONS", false);
  sfx.shield();
}
function launchBossMeteor() {
  const mc = boss.cfg.meteor;
  const color = mc.mix ? pick([mc.color, ...mc.mix]) : mc.color;
  const c = new THREE.Color(color);
  const mat = new THREE.MeshLambertMaterial({ color: c.clone().multiplyScalar(0.65), emissive: c.clone().multiplyScalar(0.35), flatShading: true });
  const from = boss.sau.root.position.clone().add(new THREE.Vector3(rand(-6, 6), -2, 4));
  addMeteor({
    type: "boss", pos: from, target: new THREE.Vector3(rand(-6, 6), rand(-4, 4), 2),
    speed: mc.speed * rand(0.9, 1.15), hp: mc.hp, damage: mc.damage, points: CFG.bossPoints.meteor,
    size: rand(2.2, 3), mat, shards: [color, 0xffffff, 0x27324f],
  });
}
function fireBolt(from, mc) {
  const m = addMeteor({
    type: "bolt", pos: from.clone(), target: new THREE.Vector3(rand(-3, 3), rand(-2, 2), 2),
    speed: mc.boltSpeed, hp: 1, damage: mc.damage, points: 0, size: 0.9,
    mat: basic(boss.cfg.color), shards: [boss.cfg.color, 0xffffff], bolt: true,
  });
  m.spin.set(6, 6, 0);
  tone("square", 520, 260, 0.12, 0.05);
}

function updateBoss(dt) {
  const b = boss, root = b.sau.root, cfg = b.cfg;
  b.t += dt;
  b.phaseT += dt;
  b.sau.spin.rotation.y += dt * (b.state === "grace" ? 0.6 : 1.6);
  b.sau.lights.forEach((l, i) => (l.visible = ((b.t * 8 + i) | 0) % 3 !== 0));
  const pulse = b.state === "grace" ? 1.4 + Math.sin(b.t * 12) * 0.6 : 0.55 + Math.sin(b.t * 4) * 0.15;
  b.sau.domeMat.emissiveIntensity = b.hitFlash > 0 ? 2.5 : pulse;
  b.hitFlash -= dt;
  b.shield.rotation.y += dt * 0.8;
  if (b.shield.visible) b.shield.children[0].material.opacity = 0.4 + Math.sin(b.t * 6) * 0.15;

  if (b.state === "dying") {
    b.dieT -= dt;
    root.position.y -= dt * 4;
    b.sau.tilt.rotation.z += dt * 1.5;
    if (Math.random() < dt * 14) {
      const p = root.position.clone().add(new THREE.Vector3(rand(-12, 12), rand(-4, 4), rand(-6, 6)));
      burst(p, [cfg.color, 0xffffff, 0xffc93a, 0x27324f], 10, 30, 1.2, 0.8);
      flashLight(p, 80);
      sfx.boom(0.8);
      G.shake = Math.max(G.shake, 0.35);
    }
    if (b.dieT <= 0) bossDefeated();
    return;
  }

  // movement
  if (b.state === "enter") {
    const k = Math.min(1, b.t / 3.2), e = 1 - Math.pow(1 - k, 3);
    root.position.set(0, 30 - 24 * e, -360 + 255 * e);
    if (k >= 1) {
      b.phaseT = 0;
      if (cfg.minions) spawnMinions();
      else { b.state = "barrage"; setPhase("INCOMING FIRE · SHOOT THE METEORS", false); }
    }
    return;
  }
  b.dodgeT -= dt;
  if (b.dodgeT <= 0) {
    const [lo, hi] = cfg.dodge.every;
    b.dodgeT = rand(lo, hi) * (b.state === "grace" ? 2.2 : 1);
    b.target.set(rand(-38, 38), rand(-14, 20), rand(-110, -88));
    if (b.state === "grace") b.target.multiply(new THREE.Vector3(0.4, 0.4, 1));
  }
  const speed = cfg.dodge.speed * (b.state === "grace" ? 0.35 : 1);
  const desired = b.target.clone().sub(root.position);
  const dist = desired.length();
  desired.normalize().multiplyScalar(Math.min(speed, dist * 3));
  b.vel.lerp(desired, 1 - Math.exp(-dt * 6));
  root.position.addScaledVector(b.vel, dt);
  b.sau.tilt.rotation.z = -b.vel.x * 0.012;
  b.sau.tilt.rotation.x = 0.42 + b.vel.y * 0.01;

  // attacks
  b.shotT -= dt;
  if (b.state === "minions") {
    if (b.shotT <= 0) { b.shotT = cfg.barrage.every * 2.4; launchBossMeteor(); }
    if (!minions.length) {
      b.shield.visible = false;
      b.state = "barrage";
      b.phaseT = 0;
      setPhase("SHIELD DOWN · INCOMING FIRE", false);
      banner("SHIELD DOWN", "good", 1.6);
      sfx.shield();
    }
  } else if (b.state === "barrage") {
    if (b.shotT <= 0) { b.shotT = cfg.barrage.every * rand(0.8, 1.2); launchBossMeteor(); }
    if (b.phaseT >= cfg.barrage.duration) {
      b.state = "grace";
      b.phaseT = 0;
      setPhase("GRACE PERIOD · HIT THE CORE!", true);
    }
  } else if (b.state === "grace") {
    if (b.phaseT >= cfg.grace.duration) {
      b.state = "barrage";
      b.phaseT = 0;
      b.shotT = 0.3;
      setPhase("INCOMING FIRE · SHOOT THE METEORS", false);
    }
  }
}
function updateMinions(dt) {
  if (!boss) return;
  const mc = boss.cfg.minions;
  minions.forEach((m, i) => {
    m.a += dt * 0.45;
    m.ph += dt;
    const tx = Math.cos(m.a) * 34 + Math.sin(m.ph * 1.3) * 6;
    const ty = Math.sin(m.a) * 18 + Math.cos(m.ph * 1.7) * 4;
    const tz = -62 + Math.sin(m.ph + i) * 8;
    const p = m.sau.root.position;
    p.x += (tx - p.x) * (1 - Math.exp(-dt * 2.2));
    p.y += (ty - p.y) * (1 - Math.exp(-dt * 2.2));
    p.z += (tz - p.z) * (1 - Math.exp(-dt * 2.2));
    m.sau.spin.rotation.y += dt * 4;
    m.flash -= dt;
    m.sau.domeMat.emissiveIntensity = m.flash > 0 ? 3 : 0.7;
    m.fireT -= dt;
    if (m.fireT <= 0 && boss.state !== "dying") {
      m.fireT = mc.fireEvery * rand(0.7, 1.3);
      fireBolt(p, mc);
    }
  });
}
function killMinion(i) {
  const m = minions[i], p = m.sau.root.position;
  burst(p, [boss.cfg.color, 0xffffff, 0x27324f], 16, 26, 0.8, 0.7);
  flashLight(p, 50);
  sfx.boom(0.7);
  scene.remove(m.sau.root);
  minions.splice(i, 1);
  if (CFG.bossPoints.minion) addScore(CFG.bossPoints.minion);
  pop(minions.length ? minions.length + " LEFT" : "ALL DOWN", p, "core");
}
function bossDefeated() {
  const b = boss, cfg = b.cfg;
  const p = b.sau.root.position.clone();
  burst(p, [cfg.color, 0xffffff, 0xffc93a, 0x00e1ff], 70, 60, 2, 1.3);
  flashLight(p, 200);
  sfx.boom(2.2);
  G.shake = 1;
  scene.remove(b.sau.root);
  boss = null;
  for (let i = meteors.length - 1; i >= 0; i--) if (meteors[i].type === "boss" || meteors[i].bolt) destroyMeteor(i, true);
  minions.splice(0).forEach((m) => scene.remove(m.sau.root));
  $("boss").hidden = true;
  if (CFG.bossPoints.kill) addScore(CFG.bossPoints.kill);
  const before = laserLv();
  G.beaten++;
  G.stageTime = 0;
  G.spawnT = 3.5;
  G.hp = Math.min(CFG.player.hp, G.hp + CFG.player.hp * CFG.player.healOnBossKill);
  rollLoot();
  setInv();
  setHP();
  setNext();
  if (cfg.final) {
    setTimeout(() => win(), 1800);
    banner(`${cfg.name} DESTROYED`, "good", 2);
    return;
  }
  if (laserLv() > before) {
    const L = laser();
    setTimeout(() => {
      banner(`LASER UPGRADED<small>${L.name} · ${L.body} DMG · ${L.core} CORE</small>`, "good", 3);
      sfx.up();
      setLaser(true);
    }, 1400);
  }
  banner(`${cfg.name} DESTROYED`, "good", 1.4);
}

/* ───────────── shooting ───────────── */
const sphereHit = (ro, rd, c, r) => {
  const ox = c.x - ro.x, oy = c.y - ro.y, oz = c.z - ro.z;
  const t = ox * rd.x + oy * rd.y + oz * rd.z;
  if (t < 0) return -1;
  const d2 = ox * ox + oy * oy + oz * oz - t * t;
  if (d2 > r * r) return -1;
  return t - Math.sqrt(r * r - d2);
};
const coreTmp = new THREE.Vector3();
function shoot() {
  ndc.set((mouse.x / innerWidth) * 2 - 1, -(mouse.y / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const ro = raycaster.ray.origin, rd = raycaster.ray.direction;
  const L = laser(), lv = laserLv();
  let best = Infinity, hit = null;

  loot.forEach((l, i) => {
    const t = sphereHit(ro, rd, l.g.position, 5);
    if (t > 0 && t < best) { best = t; hit = { kind: "loot", i }; }
  });
  meteors.forEach((m, i) => {
    const t = sphereHit(ro, rd, m.mesh.position, m.r * 1.25 + 0.5);
    if (t > 0 && t < best) { best = t; hit = { kind: "meteor", i }; }
  });
  minions.forEach((m, i) => {
    const t = sphereHit(ro, rd, m.sau.root.position, 3.6);
    if (t > 0 && t < best) { best = t; hit = { kind: "minion", i }; }
  });
  if (boss && boss.state !== "dying") {
    const root = boss.sau.root;
    if (boss.shield.visible || boss.state === "enter") {
      const t = sphereHit(ro, rd, root.position, 18);
      if (t > 0 && t < best) { best = t; hit = { kind: "shield" }; }
    } else {
      boss.sau.dome.getWorldPosition(coreTmp);
      const tc = sphereHit(ro, rd, coreTmp, 6);
      const hits = raycaster.intersectObjects([boss.sau.hull, boss.sau.rim, boss.sau.dome], false);
      const tb = hits.length ? hits[0].distance : -1;
      if (tc > 0 && tc < best) { best = tc; hit = { kind: "core" }; }
      else if (tb > 0 && tb < best) { best = tb; hit = { kind: "body" }; }
    }
  }

  const end = hit ? ro.clone().addScaledVector(rd, best) : ro.clone().addScaledVector(rd, 400);
  const c = cannons[G.side];
  G.side ^= 1;
  const from = c.userData.tip.getWorldPosition(new THREE.Vector3());
  beam(from, end, lv);
  c.position.z = c.userData.rest + 0.45;
  c.userData.flash.visible = true;
  c.userData.flashT = 0.04;
  sfx.zap(lv);
  crossEl.classList.add("fire");
  setTimeout(() => crossEl.classList.remove("fire"), 60);

  if (!hit) return;
  burst(end, [0xbff4ff, 0x1e8bff], 3, 10, 0.35, 0.25);
  crossEl.classList.remove("hit", "core");
  void crossEl.offsetWidth;

  if (hit.kind === "loot") { collectLoot(hit.i); crossEl.classList.add("core"); return; }
  if (hit.kind === "meteor") { hitMeteor(hit.i, L.body, end); crossEl.classList.add("hit"); }
  else if (hit.kind === "minion") { hitMinion(hit.i, L.body, end); crossEl.classList.add("hit"); }
  else if (hit.kind === "shield") { pop("SHIELD", end, "blk"); sfx.block(); }
  else {
    const core = hit.kind === "core";
    damageBoss(core ? L.core : L.body, core ? "core" : "", end);
    crossEl.classList.add(core ? "core" : "hit");
  }
}
function hitMeteor(i, dmg, at, quiet) {
  const m = meteors[i];
  m.hp -= dmg;
  m.flash = 0.06;
  if (m.mesh.material.emissive && !m.bolt) m.mesh.material.emissive.setHex(0x8fb4ff);
  m.vel.multiplyScalar(0.94);
  if (m.hp <= 0) destroyMeteor(i, true);
  else if (!quiet) { pop(String(dmg), at, ""); sfx.tick(); }
}
function hitMinion(i, dmg, at, quiet) {
  const m = minions[i];
  m.hp -= dmg;
  m.flash = 0.06;
  if (m.hp <= 0) killMinion(i);
  else if (!quiet) { pop(String(dmg), at, ""); sfx.tick(); }
}
function damageBoss(dmg, kind, at) {
  if (!boss || boss.state === "dying") return;
  boss.hp -= dmg;
  boss.hitFlash = 0.05;
  pop(kind === "core" ? dmg + " CORE" : kind === "charge" ? dmg + "!" : String(dmg), at, kind ? "core" : "");
  kind === "core" ? sfx.core() : sfx.tick();
  setBossBar();
  if (boss.hp <= 0) {
    boss.state = "dying";
    boss.dieT = 2.2;
    boss.shield.visible = false;
    setPhase("CRITICAL DAMAGE", true);
    for (const m of minions) { burst(m.sau.root.position, [boss.cfg.color, 0xffffff], 12, 24, 0.7); scene.remove(m.sau.root); }
    minions.length = 0;
  } else if (boss.waves.length && boss.hp / boss.max <= boss.waves[0]) {
    boss.waves.shift();
    banner("MINIONS INCOMING", "warn", 2, boss.cfg.color);
    spawnMinions();
  }
}

/* ───────────── loot & abilities ───────────── */
const LC = CFG.loot;
const LOOT = {
  charge: { color: 0xffe14a, name: "MEGA CHARGE", how: "PRESS E OR RIGHT CLICK" },
  screw: { color: 0x5dff9c, name: "REPAIR SCREW", how: "PRESS Q TO REPAIR" },
  drone: { color: 0xb48cff, name: "AI DRONE", how: "IT SHOOTS FOR YOU" },
};
const loot = [];
const drones = [];
const roundIdx = (arr) => arr[Math.min(G.beaten, arr.length - 1)];
function rollLoot() {
  const next = CFG.bosses[G.beaten];
  const from = G.score, to = next ? next.at : G.score + LC.endlessEvery;
  G.lootEnd = to;
  G.lootAt = Math.random() < LC.chancePerRound ? from + (to - from) * rand(LC.window[0], LC.window[1]) : null;
}
function spawnLoot() {
  const W = LC.weights, total = W.charge + W.screw + W.drone;
  let r = Math.random() * total, kind = "charge";
  for (const k of ["charge", "screw", "drone"]) { if ((r -= W[k]) < 0) { kind = k; break; } }
  const look = LOOT[kind], c = new THREE.Color(look.color);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.6, 3.6), new THREE.MeshLambertMaterial({ color: c.clone().multiplyScalar(0.7), emissive: c.clone().multiplyScalar(0.55), flatShading: true })));
  const cage = new THREE.Mesh(new THREE.BoxGeometry(5.4, 5.4, 5.4), new THREE.MeshBasicMaterial({ color: look.color, wireframe: true, fog: false }));
  g.add(cage);
  g.position.set(rand(-55, 55), rand(-30, 30), -280);
  scene.add(g);
  const vel = new THREE.Vector3(rand(-6, 6), rand(-3, 3), 2).sub(g.position).normalize().multiplyScalar(LC.speed);
  loot.push({ g, cage, kind, vel, trail: 0 });
  banner(`LOOT INCOMING<small>${look.name} · SHOOT IT TO GRAB IT</small>`, "good", 2.4);
  [880, 1320, 1760].forEach((f, i) => tone("triangle", f, f, 0.1, 0.06, i * 0.07));
}
function updateLoot(dt) {
  for (let i = loot.length - 1; i >= 0; i--) {
    const l = loot[i];
    l.g.position.addScaledVector(l.vel, dt);
    l.g.rotation.x += dt * 1.3;
    l.g.rotation.y += dt * 1.9;
    l.cage.rotation.z -= dt * 3;
    l.cage.scale.setScalar(1 + Math.sin(G.time * 10) * 0.08);
    l.trail -= dt;
    if (l.trail <= 0) { l.trail = 0.04; burst(l.g.position, [LOOT[l.kind].color, 0xffffff], 1, 3, 0.5, 0.45); }
    if (l.g.position.z > -1.2) {
      scene.remove(l.g);
      loot.splice(i, 1);
      pop("LOOT LOST", camera.position.clone().add(new THREE.Vector3(0, 1, -5)), "blk");
    }
  }
}
function collectLoot(i) {
  const l = loot[i], look = LOOT[l.kind];
  scene.remove(l.g);
  loot.splice(i, 1);
  burst(l.g.position, [look.color, 0xffffff], 26, 30, 0.7, 0.8);
  flashLight(l.g.position, 70);
  sfx.up();
  pop("+" + look.name, l.g.position, "loot");
  if (l.kind === "drone") addDrone();
  else G.inv[l.kind] = Math.min(LC[l.kind].max, G.inv[l.kind] + 1);
  banner(`${look.name}<small>${look.how}</small>`, "good", 2);
  setInv(l.kind);
}
function fireCharge() {
  if (G.mode !== "play" || G.inv.charge <= 0) return;
  G.inv.charge--;
  setInv();
  const dmg = roundIdx(LC.charge.damage);
  ndc.set((mouse.x / innerWidth) * 2 - 1, -(mouse.y / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const ro = raycaster.ray.origin, rd = raycaster.ray.direction;
  let far = 400;
  // the charge pierces: it hits everything along the line
  for (let i = loot.length - 1; i >= 0; i--) if (sphereHit(ro, rd, loot[i].g.position, 7) > 0) collectLoot(i);
  const ms = [];
  meteors.forEach((m, i) => { if (sphereHit(ro, rd, m.mesh.position, m.r * 1.25 + 3) > 0) ms.push(i); });
  for (let k = ms.length - 1; k >= 0; k--) { const at = meteors[ms[k]].mesh.position.clone(); hitMeteor(ms[k], dmg, at, true); }
  const mn = [];
  minions.forEach((m, i) => { if (sphereHit(ro, rd, m.sau.root.position, 6) > 0) mn.push(i); });
  for (let k = mn.length - 1; k >= 0; k--) { const at = minions[mn[k]].sau.root.position.clone(); hitMinion(mn[k], dmg, at); }
  if (boss && boss.state !== "dying" && boss.state !== "enter") {
    const t = sphereHit(ro, rd, boss.sau.root.position, 19);
    if (t > 0) {
      far = t;
      const at = ro.clone().addScaledVector(rd, t);
      if (boss.shield.visible) { pop("SHIELD", at, "blk"); sfx.block(); }
      else damageBoss(dmg, "charge", at);
    }
  }
  const end = ro.clone().addScaledVector(rd, far);
  cannons.forEach((c) => {
    beam(c.userData.tip.getWorldPosition(new THREE.Vector3()), end, 2, 1.5, 0.35);
    c.position.z = c.userData.rest + 1;
  });
  burst(end, [0xffe14a, 0xffffff, 0x00e1ff], 30, 40, 1.2, 0.9);
  flashLight(end, 220);
  G.shake = Math.max(G.shake, 0.7);
  const fw = $("flashw");
  fw.classList.remove("on");
  void fw.offsetWidth;
  fw.classList.add("on");
  sfx.charge();
}
function useScrew() {
  if (G.mode !== "play" || G.inv.screw <= 0) return;
  if (G.hp >= CFG.player.hp) { pop("HULL FULL", camera.position.clone().add(new THREE.Vector3(0, -0.8, -5)), "blk"); return; }
  G.inv.screw--;
  const before = G.hp;
  G.hp = Math.min(CFG.player.hp, G.hp + LC.screw.heal);
  setHP();
  setInv();
  pop("+" + Math.round(G.hp - before) + " HULL", camera.position.clone().add(new THREE.Vector3(0, -0.8, -5)), "heal");
  [523, 784, 1046].forEach((f, i) => tone("sine", f, f * 1.01, 0.16, 0.09, i * 0.06));
}
function addDrone() {
  const D = LC.drone;
  if (drones.length >= D.max) { drones.sort((a, b) => a.t - b.t)[0].t = D.duration; return; }
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshLambertMaterial({ color: 0xb48cff, emissive: 0x3a1a80, flatShading: true }));
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.5), cannonMat);
  const eye = new THREE.Mesh(boxGeo, basic(0x00e1ff));
  eye.scale.setScalar(0.22);
  eye.position.set(0, 0, -0.5);
  g.add(body, wing, eye);
  const used = drones.map((d) => d.slot);
  const slot = used.includes(0) ? 1 : 0;
  g.userData.home = new THREE.Vector3(slot ? 3.4 : -3.4, 1.7, -6.5);
  g.position.copy(g.userData.home);
  camera.add(g);
  drones.push({ g, slot, t: D.duration, fireT: 0.6 });
}
function updateDrones(dt) {
  const D = LC.drone;
  for (let i = drones.length - 1; i >= 0; i--) {
    const d = drones[i];
    d.t -= dt;
    d.g.position.copy(d.g.userData.home).add(new THREE.Vector3(0, Math.sin(G.time * 2 + d.slot * 2) * 0.25, 0));
    d.g.rotation.y = Math.sin(G.time * 1.5 + d.slot) * 0.3;
    if (d.t <= 0) {
      burst(d.g.getWorldPosition(new THREE.Vector3()), [0xb48cff, 0xffffff], 10, 8, 0.25);
      camera.remove(d.g);
      drones.splice(i, 1);
      continue;
    }
    d.fireT -= dt;
    if (d.fireT > 0) continue;
    // closest incoming threat first, then minions, then the boss core
    let tgt = null, kind = null, bestZ = -200;
    meteors.forEach((m, j) => { if (m.mesh.position.z > bestZ) { bestZ = m.mesh.position.z; tgt = j; kind = "meteor"; } });
    if (kind === null) minions.forEach((m, j) => { if (kind === null) { tgt = j; kind = "minion"; } });
    if (kind === null && boss && !boss.shield.visible && boss.state !== "enter" && boss.state !== "dying") kind = "boss";
    if (kind === null) { d.fireT = 0.2; continue; }
    d.fireT = D.fireEvery;
    const dmg = roundIdx(D.damage);
    const from = d.g.getWorldPosition(new THREE.Vector3());
    let at;
    if (kind === "meteor") { at = meteors[tgt].mesh.position.clone(); hitMeteor(tgt, dmg, at, true); }
    else if (kind === "minion") { at = minions[tgt].sau.root.position.clone(); hitMinion(tgt, dmg, at, true); }
    else { at = boss.sau.dome.getWorldPosition(new THREE.Vector3()); damageBoss(dmg, "", at); }
    beam(from, at, 0, 0.1, 0.06);
    burst(at, [0xb48cff, 0xffffff], 2, 8, 0.3, 0.25);
    tone("square", 2200, 900, 0.04, 0.025);
  }
  // HUD timer
  const left = drones.length ? Math.ceil(Math.max(...drones.map((d) => d.t))) : 0;
  if (left !== G.droneShown) { G.droneShown = left; setInv(); }
}
function setInv(flash) {
  const set = (id, n, txt) => {
    const el = $(id);
    el.classList.toggle("empty", !n);
    el.querySelector("b").textContent = txt ?? n;
    if (flash && id === "slot-" + flash) { el.classList.remove("got"); void el.offsetWidth; el.classList.add("got"); }
  };
  set("slot-charge", G.inv.charge);
  set("slot-screw", G.inv.screw);
  const left = drones.length ? Math.ceil(Math.max(...drones.map((d) => d.t))) : 0;
  set("slot-drone", drones.length, drones.length ? (drones.length > 1 ? "2×" : "") + left + "s" : "-");
  $("slot-charge").title = "Mega charge: " + roundIdx(LC.charge.damage) + " damage";
}

/* ───────────── score / damage / HUD ───────────── */
function addScore(n) {
  G.score += n;
  const el = $("score");
  el.textContent = fmt(G.score);
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
  if (G.score > G.best) { G.best = G.score; $("best").textContent = fmt(G.best); }
  setNext();
}
function hurt(dmg) {
  G.hp -= dmg;
  G.shake = Math.max(G.shake, 0.55);
  const h = $("hurt");
  h.classList.remove("on");
  void h.offsetWidth;
  h.classList.add("on");
  sfx.hurt();
  pop("-" + dmg, camera.position.clone().add(new THREE.Vector3(rand(-1, 1), -0.6, -4)), "blk");
  setHP();
  if (G.hp <= 0) gameOver();
}
function setHP() {
  const f = Math.max(0, G.hp / CFG.player.hp);
  const el = $("hp-fill");
  el.style.width = f * 100 + "%";
  el.classList.toggle("mid", f <= 0.5 && f > 0.25);
  el.classList.toggle("low", f <= 0.25);
  $("hp-txt").textContent = fmt(Math.max(0, G.hp)) + " / " + fmt(CFG.player.hp);
}
function setLaser(flash) {
  const L = laser();
  $("laser").textContent = L.name;
  $("laser-dmg").textContent = L.body + " / " + L.core + " CORE";
  if (flash) {
    const el = $("laser").parentElement;
    el.classList.remove("up");
    void el.offsetWidth;
    el.classList.add("up");
  }
}
function setNext() {
  const next = CFG.bosses[G.beaten];
  $("next").innerHTML = boss ? "" : next ? `NEXT BOSS AT <b>${fmt(next.at)}</b>` : "ENDLESS MODE";
}

/* ───────────── flow ───────────── */
function clearWorld() {
  meteors.splice(0).forEach((m) => scene.remove(m.mesh));
  minions.splice(0).forEach((m) => scene.remove(m.sau.root));
  parts.splice(0).forEach((p) => scene.remove(p.mesh));
  beams.splice(0).forEach((b) => scene.remove(b.outer, b.inner));
  loot.splice(0).forEach((l) => scene.remove(l.g));
  drones.splice(0).forEach((d) => camera.remove(d.g));
  if (boss) scene.remove(boss.sau.root);
  boss = null;
  $("boss").hidden = true;
  popsEl.innerHTML = "";
}
function newGame() {
  audio();
  clearWorld();
  G.score = START_SCORE;
  G.beaten = START_BOSS;
  G.hp = CFG.player.hp;
  G.endless = false;
  G.pendingWin = false;
  G.stageTime = 0;
  G.spawnT = 1.6;
  G.firing = false;
  G.shake = 0;
  $("score").textContent = fmt(G.score);
  $("best").textContent = fmt(G.best);
  setHP();
  setLaser(false);
  setNext();
  G.inv = { charge: 0, screw: 0 };
  setInv();
  rollLoot();
  show(null);
  G.mode = "play";
  document.body.classList.add("playing", "ingame");
  banner(G.beaten ? `STAGE ${G.beaten + 1}` : "SHIELDS UP<small>DON'T LET THEM THROUGH</small>", "good", 2);
}
function show(id) {
  for (const s of ["menu", "paused", "over"]) $(s).hidden = s !== id;
}
function pause() {
  if (G.mode !== "play") return;
  G.mode = "paused";
  G.firing = false;
  document.body.classList.remove("playing");
  show("paused");
  $("resume").focus();
}
function resume() {
  if (G.mode !== "paused") return;
  show(null);
  G.mode = "play";
  document.body.classList.add("playing");
  last = performance.now();
  if (G.pendingWin) { G.pendingWin = false; win(); }
}
function saveBest() {
  const cur = store.get("meteor");
  const isBest = !cur || G.score > cur.v;
  if (isBest && G.score > 0) store.set("meteor", { v: G.score });
  return isBest && G.score > 0;
}
function endScreen(kick, title, sub, canContinue) {
  G.mode = "over";
  G.firing = false;
  document.body.classList.remove("playing");
  const isBest = saveBest();
  $("over-kick").textContent = kick;
  $("over-title").textContent = title;
  $("over-score").textContent = fmt(G.score);
  $("over-best").textContent = isBest ? "NEW BEST!" : "BEST " + fmt(G.best);
  $("over-sub").textContent = sub;
  $("endless").hidden = !canContinue;
  show("over");
  (canContinue ? $("endless") : $("again")).focus();
}
function gameOver() {
  G.hp = 0;
  setHP();
  burst(camera.position.clone().add(new THREE.Vector3(0, 0, -6)), [0xff3b4e, 0xffc93a, 0xffffff], 40, 20, 0.6, 1);
  sfx.boom(2);
  const bossName = boss ? boss.cfg.name : null;
  endScreen("HULL BREACHED", "GAME OVER", bossName ? `Taken down by the ${bossName.toLowerCase()}.` : `Bosses beaten: ${G.beaten} of ${CFG.bosses.length}.`, false);
}
function win() {
  if (G.mode === "paused") { G.pendingWin = true; return; }
  if (G.mode !== "play") return;
  endScreen("ALL BOSSES DESTROYED", "YOU WIN", "The sector is safe. The meteors keep coming though. Want to see how far you can go?", true);
}

$("start").addEventListener("click", newGame);
$("again").addEventListener("click", newGame);
$("resume").addEventListener("click", resume);
$("pause").addEventListener("click", () => (G.mode === "paused" ? resume() : pause()));
$("quit").addEventListener("click", () => {
  saveBest();
  clearWorld();
  G.mode = "menu";
  document.body.classList.remove("playing", "ingame");
  show("menu");
});
$("endless").addEventListener("click", () => {
  G.endless = true;
  rollLoot();
  show(null);
  G.mode = "play";
  document.body.classList.add("playing");
  banner("ENDLESS MODE", "good", 2);
  last = performance.now();
});
function setMute() {
  $("mute").classList.toggle("off", muted);
  if (master) master.gain.value = muted ? 0 : 0.45;
}
$("mute").addEventListener("click", () => { muted = !muted; store.set("meteor-mute", muted); audio(); setMute(); });
setMute();
document.querySelectorAll("[data-pts]").forEach((el) => (el.textContent = CFG.meteors[el.dataset.pts].points));
$("best").textContent = fmt(G.best);

/* input */
addEventListener("pointermove", (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  crossEl.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
});
canvas.addEventListener("pointerdown", (e) => {
  if (G.mode !== "play") return;
  audio();
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  crossEl.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  if (e.button === 2) { fireCharge(); return; }
  G.firing = true;
  if (G.cool <= 0) { shoot(); G.cool = 1 / CFG.laser.fireRate; }
});
$("slot-charge").addEventListener("click", fireCharge);
$("slot-screw").addEventListener("click", useScrew);
addEventListener("pointerup", () => (G.firing = false));
addEventListener("pointercancel", () => (G.firing = false));
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "p" || k === "escape") { G.mode === "paused" ? resume() : pause(); }
  else if (k === "m") $("mute").click();
  else if (k === "e") fireCharge();
  else if (k === "q" || k === "h") useScrew();
  else if (k === " " && G.mode === "play") { e.preventDefault(); G.firing = true; }
});
addEventListener("keyup", (e) => { if (e.key === " ") G.firing = false; });
addEventListener("blur", pause);
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });

/* ───────────── main loop ───────────── */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const real = Math.min(0.05, (now - last) / 1000);
  last = now;
  const playing = G.mode === "play";
  const dt = playing ? real : 0;
  G.time += real;

  // backdrop always drifts (slower in menus)
  const travel = (playing ? 70 : 22) * real;
  for (let i = 0; i < STAR_N; i++) {
    let z = starPos[i * 3 + 2] + travel * 0.35;
    if (z > 0) { z -= DEPTH; starPos[i * 3] = rand(-260, 260); starPos[i * 3 + 1] = rand(-200, 200); }
    starPos[i * 3 + 2] = z;
  }
  starGeo.attributes.position.needsUpdate = true;
  const len = playing ? 9 : 3;
  dustSeed.forEach((d, i) => {
    d.z += travel * 2.2;
    if (d.z > 0) { d.z = -240; d.x = rand(-70, 70); d.y = rand(-45, 45); }
    dustPos.set([d.x, d.y, d.z, d.x, d.y, d.z - len], i * 6);
  });
  dustGeo.attributes.position.needsUpdate = true;
  planet.rotation.y += real * 0.03;

  if (playing) {
    // laser
    G.cool -= dt;
    if (G.firing && G.cool <= 0) { shoot(); G.cool = 1 / CFG.laser.fireRate; }
    // boss check, then the shower
    const next = CFG.bosses[G.beaten];
    if (!boss && next && G.score >= next.at) startBoss(G.beaten);
    if (!boss) {
      if (G.lootAt != null && G.score >= G.lootAt) { G.lootAt = null; spawnLoot(); }
      if (!next && G.score >= G.lootEnd) rollLoot();
      G.stageTime += dt;
      G.spawnT -= dt;
      if (G.spawnT <= 0) {
        const st = stage();
        const gap = Math.max(st.spawnMin, st.spawnEvery - st.ramp * (G.stageTime / 60));
        G.spawnT = gap * rand(0.6, 1.4);
        spawnShowerMeteor();
        if (Math.random() < 0.12 + Math.min(0.2, G.stageTime / 600)) spawnShowerMeteor();
      }
    }
    updateMeteors(dt);
    if (boss) updateBoss(dt);
    updateMinions(dt);
    updateLoot(dt);
    updateDrones(dt);
  }
  updateParts(real);
  updateBeams(real);
  boomLight.intensity *= Math.exp(-real * 12);
  cannons.forEach((c) => {
    c.position.z += (c.userData.rest - c.position.z) * (1 - Math.exp(-real * 18));
    if (c.userData.flashT > 0) { c.userData.flashT -= real; if (c.userData.flashT <= 0) c.userData.flash.visible = false; }
  });

  // gentle sway + damage shake
  G.shake = Math.max(0, G.shake - real * 1.6);
  const sx = Math.sin(G.time * 0.7) * 0.3, sy = Math.sin(G.time * 0.9) * 0.2;
  camera.position.set(sx + rand(-1, 1) * G.shake, sy + rand(-1, 1) * G.shake, 0);
  camera.rotation.z = Math.sin(G.time * 0.5) * 0.015 + rand(-1, 1) * G.shake * 0.02;

  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
show("menu");

/* ?debug exposes internals for automated testing */
if (qs.has("debug")) window.__ms = { G, meteors, minions, loot, drones, camera, mouse, spawnLoot, fireCharge, useScrew, get boss() { return boss; } };

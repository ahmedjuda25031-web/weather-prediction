// 3D desert + haboob (dust wall). Storm intensity follows the model's prediction (window event "dust:prob").
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const canvas = document.getElementById('scene');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch (e) { document.body.classList.add('no-webgl'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 600);
const CALM_SKY = new THREE.Color('#2c3f4a'), STORM_SKY = new THREE.Color('#8a4f25');
const CALM_DUST = new THREE.Color('#e9d6b0'), STORM_DUST = new THREE.Color('#c98a45');
scene.fog = new THREE.FogExp2(CALM_SKY.clone(), 0.006);
scene.background = CALM_SKY.clone();

// --- lights: low desert sun
const sun = new THREE.DirectionalLight('#ffd7a0', 2.2); sun.position.set(-60, 40, -40); scene.add(sun);
scene.add(new THREE.HemisphereLight('#b9d4e0', '#6b4422', 0.9));

// --- dunes (low-poly terrain)
const geo = new THREE.PlaneGeometry(420, 420, 140, 140); geo.rotateX(-Math.PI / 2);
const pos = geo.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), z = pos.getZ(i);
  const h = Math.sin(x * 0.035 + z * 0.012) * 4.2 + Math.sin(x * 0.011 - z * 0.03) * 6 +
            Math.abs(Math.sin(x * 0.06 + z * 0.05)) * 2.2 + Math.sin(z * 0.08) * 0.8;
  pos.setY(i, h);
}
geo.computeVertexNormals();
const dunes = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#c99a62', roughness: 1, flatShading: true }));
scene.add(dunes);

// --- soft round sprite for dust
const spr = document.createElement('canvas'); spr.width = spr.height = 64;
const g = spr.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.4, 'rgba(255,255,255,.45)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
const tex = new THREE.CanvasTexture(spr);

function cloud(n, size, spread) {
  const p = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    p[i * 3] = (Math.random() - 0.5) * spread.x;
    p[i * 3 + 1] = Math.random() * spread.y;
    p[i * 3 + 2] = (Math.random() - 0.5) * spread.z;
    seed[i] = Math.random();
  }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.PointsMaterial({ size, map: tex, transparent: true, depthWrite: false, opacity: 0.5, color: CALM_DUST.clone(), sizeAttenuation: true });
  const pts = new THREE.Points(bg, m); pts.userData = { seed, spread }; scene.add(pts); return pts;
}
const small = innerWidth < 700;
const haze = cloud(small ? 2500 : 6000, 1.1, { x: 300, y: 40, z: 300 });   // drifting particles everywhere
const wall = cloud(small ? 1800 : 4500, 7, { x: 320, y: 70, z: 40 });      // the haboob front

// --- state
let target = window.__dustP ?? 0.3, p = target, scrollK = 0, mx = 0, my = 0, t = 0;
addEventListener('dust:prob', e => { target = e.detail; });
addEventListener('scroll', () => { scrollK = Math.min(1, scrollY / (document.body.scrollHeight - innerHeight || 1)); }, { passive: true });
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05); t += dt;
  p += (target - p) * Math.min(1, dt * 1.8);                   // smooth transition between predictions
  const wind = (reduce ? 4 : 12) + p * (reduce ? 10 : 55);

  // sky, fog, dust colours follow the storm probability
  scene.background.lerpColors(CALM_SKY, STORM_SKY, p);
  scene.fog.color.copy(scene.background);
  scene.fog.density = 0.005 + p * 0.022;
  haze.material.color.lerpColors(CALM_DUST, STORM_DUST, p);
  wall.material.color.lerpColors(CALM_DUST, STORM_DUST, p * 0.9);
  haze.material.opacity = 0.25 + p * 0.5;
  wall.material.opacity = Math.max(0, p - 0.15) * 0.75;
  sun.intensity = 2.4 - p * 1.6;

  // move particles with the wind (wrap around)
  for (const c of [haze, wall]) {
    const a = c.geometry.attributes.position.array, { seed, spread } = c.userData, isWall = c === wall;
    for (let i = 0; i < seed.length; i++) {
      const k = i * 3, s = seed[i];
      a[k] += wind * dt * (0.6 + s);
      a[k + 1] += Math.sin(t * 1.3 + s * 40) * dt * (isWall ? 3 : 1.2) * (0.3 + p);
      if (a[k] > spread.x / 2) a[k] -= spread.x;
      if (isWall) a[k + 1] = Math.min(a[k + 1], 8 + p * spread.y);
    }
    c.geometry.attributes.position.needsUpdate = true;
  }
  // the wall rolls toward the viewer as probability rises
  wall.position.z += ((-150 + p * 105) - wall.position.z) * Math.min(1, dt * 1.2);
  wall.position.y = -4;

  // camera: slow drift + scroll + pointer parallax
  const drift = reduce ? 0 : Math.sin(t * 0.08) * 6;
  camera.position.set(drift + mx * 8, 14 + scrollK * 18 - my * 4, 60 - scrollK * 25);
  camera.lookAt(mx * 6, 8 + scrollK * 4, -60);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
document.body.classList.add('webgl-ready');

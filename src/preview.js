import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { HEROES, HERO_BY_ID } from './data/heroes.js';
import { HeroRig } from './render/heroRig.js';

const canvas = document.getElementById('preview-canvas');
const select = document.getElementById('hero-select');
const elName = document.getElementById('hero-name');
const elTitle = document.getElementById('hero-title');
const elLore = document.getElementById('hero-lore');
const elPalette = document.getElementById('hero-palette');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050812);
scene.fog = new THREE.Fog(0x050812, 24, 58);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 220);
camera.position.set(4.6, 4.3, 7.6);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 2.05, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 3.2;
controls.maxDistance = 26;
controls.maxPolarAngle = Math.PI * 0.52;
controls.update();

scene.add(new THREE.HemisphereLight(0xbfe4ff, 0x141a2a, 1.15));

const key = new THREE.DirectionalLight(0xffffff, 2.1);
key.position.set(5.5, 9, 6.5);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.left = -7;
key.shadow.camera.right = 7;
key.shadow.camera.top = 9;
key.shadow.camera.bottom = -2;
key.shadow.camera.near = 1;
key.shadow.camera.far = 30;
scene.add(key);

const rim = new THREE.DirectionalLight(0x44ddff, 2.6);
rim.position.set(-6, 5.5, -7);
scene.add(rim);

const fill = new THREE.DirectionalLight(0x6f8cff, 0.7);
fill.position.set(-4, 2.5, 6);
scene.add(fill);

const platform = new THREE.Mesh(
  new THREE.CylinderGeometry(3.5, 3.9, 0.35, 48),
  new THREE.MeshStandardMaterial({ color: 0x1b2436, roughness: 0.88, metalness: 0.15 }),
);
platform.position.y = -0.18;
platform.receiveShadow = true;
scene.add(platform);

const ring = new THREE.Mesh(
  new THREE.TorusGeometry(3.15, 0.045, 6, 72),
  new THREE.MeshBasicMaterial({ color: 0x44ddff, transparent: true, opacity: 0.65 }),
);
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.02;
scene.add(ring);

const grid = new THREE.GridHelper(48, 48, 0x22324a, 0x121a28);
grid.position.y = -0.2;
scene.add(grid);

const hex = (n) => `#${(n >>> 0).toString(16).padStart(6, '0')}`;
const SWATCHES = [
  ['Primary', 'primary'],
  ['Secondary', 'secondary'],
  ['Accent', 'accent'],
  ['Skin', 'skin'],
  ['Hair', 'hair'],
];

function makeFake(heroId) {
  const data = HERO_BY_ID[heroId];
  return {
    id: `preview-${heroId}`, heroId, name: data.name, team: 'blue', cls: data.cls,
    alive: true, pos: { x: 0, z: 0 }, facing: 0, level: 15, isPlayer: true,
    maxHp: 1000, hp: 1000, shields: [], cc: { until: 0 }, recallTimer: 0,
    slow: { until: 0 }, buffs: [], stats: { range: data.base.range }, inBush: false,
  };
}

let rig = null;

function showHero(heroId) {
  if (rig) {
    scene.remove(rig.group);
    rig.dispose();
    rig = null;
  }
  const data = HERO_BY_ID[heroId];
  if (!data) return;
  rig = new HeroRig(makeFake(heroId), { showcase: true });
  rig.group.rotation.y = 0;
  scene.add(rig.group);

  elName.textContent = data.name;
  elTitle.textContent = data.title;
  elLore.textContent = data.lore;
  elPalette.innerHTML = SWATCHES.map(([label, keyName]) => {
    const color = data.visual[keyName];
    return `<div><div class="swatch" style="background:${hex(color)}"></div><div class="swatch-label">${label}</div></div>`;
  }).join('');
}

select.innerHTML = HEROES.map((h) => `<option value="${h.id}">${h.name} · ${h.cls}</option>`).join('');
const initial = new URLSearchParams(location.search).get('hero');
select.value = HERO_BY_ID[initial] ? initial : 'aeris';
select.addEventListener('change', () => {
  const url = new URL(location.href);
  url.searchParams.set('hero', select.value);
  history.replaceState(null, '', url);
  showHero(select.value);
});
showHero(select.value);

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
function loop() {
  const dt = Math.min(0.05, clock.getDelta());
  if (rig) rig.update(dt, null, 'blue');
  ring.rotation.z += dt * 0.25;
  controls.update();
  renderer.render(scene, camera);
requestAnimationFrame(loop);

window.previewApp = {
  scene, renderer, camera, controls, grid, platform, ring,
  get rig() { return rig; },
  bounds(object) {
    const box = new THREE.Box3().setFromObject(object);
    return { min: box.min.toArray(), max: box.max.toArray() };
  },
  setClean(on) {
    grid.visible = !on;
    platform.visible = !on;
    ring.visible = !on;
  },
  front(height = 2.1, distance = 9) {
    camera.position.set(0, height, distance);
    controls.target.set(0, 2, 0);
    controls.update();
  },
};
}
requestAnimationFrame(loop);

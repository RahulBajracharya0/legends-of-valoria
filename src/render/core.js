import * as THREE from 'three';

export const TEAM_HEX = { blue: 0x4fc3ff, red: 0xff5d6c, neutral: 0xd6b96a };
export const TEAM_CSS = { blue: '#4fc3ff', red: '#ff5d6c', neutral: '#d6b96a' };
export const cssColor = (c) => `#${(c >>> 0).toString(16).padStart(6, '0')}`;

const matCache = new Map();
export function sharedMat(color, opts = {}) {
  const key = `${color}|${JSON.stringify(opts)}`;
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0.18,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    flatShading: !!opts.flat,
    side: opts.side ?? THREE.FrontSide,
  });
  matCache.set(key, m);
  return m;
}

let _white = null;
export function whiteTexture() {
  if (_white) return _white;
  const c = document.createElement('canvas');
  c.width = 4; c.height = 4;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 4, 4);
  _white = new THREE.CanvasTexture(c);
  _white.colorSpace = THREE.SRGBColorSpace;
  return _white;
}

let _glow = null;
export function glowTexture() {
  if (_glow) return _glow;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,.95)');
  g.addColorStop(0.45, 'rgba(255,255,255,.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  _glow = new THREE.CanvasTexture(c);
  _glow.colorSpace = THREE.SRGBColorSpace;
  return _glow;
}

export const geoCache = {};
export function geo(key, make) {
  if (!geoCache[key]) geoCache[key] = make();
  return geoCache[key];
}
export const isSharedGeometry = (g) => Object.values(geoCache).includes(g);

export function mesh(g, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  return o;
}

export function glowSprite(color, scale = 1, opacity = 1, extra = {}) {
  const mat = new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, ...extra,
  });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(scale);
  return s;
}

export function nameSprite(name, accent) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = 'bold 40px "Trebuchet MS", sans-serif';
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(name.toUpperCase()).width) + 40;
  canvas.width = Math.max(128, w + 20);
  canvas.height = 64;
  const c = canvas.getContext('2d');
  c.font = font;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = 'rgba(3,8,15,.78)';
  c.fillRect(0, 4, canvas.width, 48);
  c.fillStyle = accent;
  c.fillRect(0, 52, canvas.width, 3);
  c.fillStyle = '#f2ead7';
  c.fillText(name.toUpperCase(), canvas.width / 2, 28);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthTest: false, depthWrite: false,
  }));
  sprite.scale.set(canvas.width / 64 * 0.42, 0.42, 1);
  sprite.renderOrder = 30;
  return sprite;
}

export class UnitBar {
  constructor(width, y, color = 0x7dffb0, height = 0.18) {
    this.width = width;
    this.height = height;
    this.group = new THREE.Group();
    this.group.position.y = y;
    this.group.renderOrder = 29;
    const bg = new THREE.Sprite(new THREE.SpriteMaterial({
      map: whiteTexture(), color: 0x050a10, transparent: true, opacity: 0.85,
      depthTest: false, depthWrite: false,
    }));
    bg.center.set(0, 0.5);
    bg.position.x = -width / 2;
    bg.scale.set(width + 0.08, height + 0.07, 1);
    this.bg = bg;
    const fill = new THREE.Sprite(new THREE.SpriteMaterial({
      map: whiteTexture(), color, transparent: true, depthTest: false, depthWrite: false,
    }));
    fill.center.set(0, 0.5);
    fill.position.set(-width / 2, 0, 0.01);
    fill.scale.set(width, height, 1);
    this.fill = fill;
    const shield = new THREE.Sprite(new THREE.SpriteMaterial({
      map: whiteTexture(), color: 0x8fe8ff, transparent: true, opacity: 0,
      depthTest: false, depthWrite: false,
    }));
    shield.center.set(0, 0.5);
    shield.position.set(-width / 2, height * 0.75, 0.02);
    shield.scale.set(0, height * 0.45, 1);
    this.shield = shield;
    this.group.add(bg, fill, shield);
    this.set(1, 0);
  }

  set(ratio, shieldRatio = 0) {
    const r = Math.max(0, Math.min(1, ratio));
    this.fill.scale.x = Math.max(0.0001, this.width * r);
    this.fill.material.color.setHex(r > 0.5 ? 0x74f0a7 : r > 0.25 ? 0xffd166 : 0xff5d6c);
    this.shield.visible = shieldRatio > 0.005;
    if (shieldRatio > 0) {
      this.shield.scale.x = Math.max(0.0001, this.width * Math.min(1, shieldRatio));
      this.shield.material.opacity = 0.8;
    }
  }
}

export function disposeRig(group) {
  group.traverse((o) => {
    if (o.geometry && !isSharedGeometry(o.geometry)) o.geometry.dispose();
    if (o.material && o.material.map && o.material.map !== whiteTexture() && o.material.map !== glowTexture()) o.material.map.dispose();
  });
}

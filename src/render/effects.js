import * as THREE from 'three';
import { glowTexture } from './core.js';
import { lerp } from '../core/util.js';

const V = new THREE.Vector3();

export class Effects {
  constructor(scene, camera, layer) {
    this.scene = scene;
    this.camera = camera;
    this.layer = layer;
    this.effects = [];
    this.texts = [];
    this.shake = 0;
    this.quality = 'high';
    this.audio = null;
  }

  addEffect(obj, life, update, dispose = null) {
    this.scene.add(obj);
    this.effects.push({ obj, life, age: 0, update, dispose });
    return obj;
  }

  burst(x, y, z, color, count = 14, power = 4, life = 0.5) {
    const n = this.quality === 'high' ? count : Math.ceil(count * 0.5);
    const positions = new Float32Array(n * 3);
    const vel = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = Math.random() * power;
      vel.push({ x: Math.cos(a) * s, y: Math.random() * power * 0.9 + 0.6, z: Math.sin(a) * s });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color, size: 0.32, transparent: true, opacity: 1, blending: THREE.AdditiveBlending,
      depthWrite: false, sizeAttenuation: true,
    });
    const pts = new THREE.Points(g, mat);
    pts.position.set(x, y, z);
    this.addEffect(pts, life, (k, dt) => {
      const pos = g.attributes.position;
      for (let i = 0; i < n; i++) {
        const v = vel[i];
        pos.setX(i, pos.getX(i) + v.x * dt);
        pos.setY(i, pos.getY(i) + v.y * dt);
        pos.setZ(i, pos.getZ(i) + v.z * dt);
        v.y -= 9 * dt;
      }
      pos.needsUpdate = true;
      mat.opacity = 1 - k;
      mat.size = 0.32 * (1 - k * 0.4);
    }, () => { g.dispose(); mat.dispose(); });
  }

  ring(x, z, color, from = 0.5, to = 4, life = 0.5, width = 0.035) {
    const m = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.01, 1 - width), 1, 48), new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.15, z);
    this.addEffect(m, life, (k) => {
      m.scale.setScalar(lerp(from, to, k));
      m.material.opacity = (1 - k) * 0.85;
    }, () => { m.geometry.dispose(); m.material.dispose(); });
  }

  slash(x, z, color) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.075, 6, 24, Math.PI * 1.15), new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    m.position.set(x, 1.25, z);
    m.rotation.x = -Math.PI / 2 + 0.25;
    m.rotation.z = Math.random() * Math.PI;
    this.addEffect(m, 0.3, (k) => {
      m.scale.setScalar(0.6 + k * 1.5);
      m.material.opacity = (1 - k) * 0.9;
    }, () => { m.geometry.dispose(); m.material.dispose(); });
  }

  beam(x1, z1, x2, z2, color, width = 1.6) {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz) || 1;
    const g = new THREE.Group();
    const strip = new THREE.Mesh(new THREE.BoxGeometry(width, 0.22, len), new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    strip.position.set(0, 0.25, len / 2);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(width, 2.4, len), new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    wall.position.set(0, 1.2, len / 2);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture(), color, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    glow.scale.setScalar(width * 8);
    g.add(strip, wall, glow);
    g.position.set(x1, 0, z1);
    g.rotation.y = Math.atan2(dx, dz);
    this.addEffect(g, 0.42, (k) => {
      strip.material.opacity = (1 - k) * 0.75;
      wall.material.opacity = (1 - k) * 0.25;
      glow.material.opacity = (1 - k) * 0.4;
      g.scale.x = 1 - k * 0.7;
    }, () => {
      strip.geometry.dispose(); wall.geometry.dispose();
      strip.material.dispose(); wall.material.dispose(); glow.material.dispose();
    });
  }

  dashTrail(x1, z1, x2, z2, color, leap = false) {
    const steps = 9;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      this.burst(lerp(x1, x2, t), leap ? 0.5 + Math.sin(t * Math.PI) * 3 : 0.6, lerp(z1, z2, t), color, 3, 1.4, 0.45);
    }
    this.ring(x2, z2, color, 0.3, 2.8, 0.4);
  }

  explosion(x, z, radius, color, ultimate = false) {
    this.ring(x, z, color, 0.4, radius, ultimate ? 0.7 : 0.45, 0.05);
    this.ring(x, z, 0xffffff, 0.2, radius * 0.72, ultimate ? 0.5 : 0.3, 0.03);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(x, 0.18, z);
    this.addEffect(disc, 0.45, (k) => {
      disc.scale.setScalar(radius * (0.3 + k * 0.8));
      disc.material.opacity = (1 - k) * 0.26;
    }, () => { disc.geometry.dispose(); disc.material.dispose(); });
    this.burst(x, 0.8, z, color, ultimate ? 52 : 24, ultimate ? 9 : 6, ultimate ? 0.9 : 0.6);
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture(), color, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    flash.position.set(x, 1.6, z);
    flash.scale.setScalar(radius * 2);
    this.addEffect(flash, 0.3, (k) => {
      flash.scale.setScalar(radius * (1.2 + k * 1.6));
      flash.material.opacity = (1 - k) * 0.55;
    }, () => flash.material.dispose());
    this.shake = Math.max(this.shake, ultimate ? 0.5 : 0.22);
  }

  ping(x, z, color = 0xffd166) {
    this.ring(x, z, color, 0.2, 4, 0.7, 0.05);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.35, 12, 8, 1, true), new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    beam.position.set(x, 6, z);
    this.addEffect(beam, 1.1, (k) => { beam.material.opacity = (1 - k) * 0.35; }, () => { beam.geometry.dispose(); beam.material.dispose(); });
  }

  addText(x, y, z, text, cls = 'physical', crit = false) {
    if (this.texts.length > 70) {
      const old = this.texts.shift();
      old.el.remove();
    }
    const el = document.createElement('div');
    el.className = `dmg-text ${cls}${crit ? ' crit' : ''}`;
    el.textContent = text;
    this.layer.appendChild(el);
    this.texts.push({ el, pos: new THREE.Vector3(x, y, z), age: 0, life: cls === 'level' ? 1.3 : 0.95 });
  }

  update(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.age += dt;
      const k = Math.min(1, e.age / e.life);
      if (e.update) e.update(k, dt);
      if (e.age >= e.life) {
        this.scene.remove(e.obj);
        if (e.dispose) e.dispose();
        this.effects.splice(i, 1);
      }
    }
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.age += dt;
      if (t.age >= t.life) {
        t.el.remove();
        this.texts.splice(i, 1);
        continue;
      }
      t.pos.y += dt * 1.15;
      V.copy(t.pos).project(this.camera);
      const x = (V.x * 0.5 + 0.5) * w;
      const y = (-V.y * 0.5 + 0.5) * h;
      const behind = V.z > 1;
      const lifeK = t.age / t.life;
      t.el.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) scale(${1 + Math.sin(Math.min(1, lifeK) * Math.PI) * 0.18})`;
      t.el.style.opacity = behind ? 0 : String(Math.max(0, 1 - lifeK * lifeK));
    }
    this.shake = Math.max(0, this.shake - dt * 1.7);
  }

  clear() {
    for (const e of this.effects) {
      this.scene.remove(e.obj);
      if (e.dispose) e.dispose();
    }
    this.effects = [];
    for (const t of this.texts) t.el.remove();
    this.texts = [];
    this.shake = 0;
  }
}

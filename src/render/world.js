import * as THREE from 'three';
import { HERO_BY_ID } from '../data/heroes.js';
import { dist, clamp } from '../core/util.js';
import { TEAM_HEX, geo, glowSprite, disposeRig } from './core.js';
import { HeroRig } from './heroRig.js';
import { loadHeroModelPack } from './heroModels.js';
import { MinionRig, TowerRig, CoreRig, MonsterRig } from './unitRigs.js';
import { Effects } from './effects.js';
import { buildArena, buildShowcase } from './scenery.js';

function disposeDynamic(group) {
  disposeRig(group);
  group.traverse((o) => {
    if (!o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const mat of mats) mat.dispose();
  });
}

export class WorldRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060c14);
    this.scene.fog = new THREE.Fog(0x08131f, 105, 235);
    this.camera = new THREE.PerspectiveCamera(46, 1, 0.1, 420);
    this.camera.position.set(0, 58, 78);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.quality = 'high';
    this.mode = 'menu';
    this.match = null;
    this.audio = null;
    this.unsubs = [];
    this.heroModels = null;
    this.heroModelsLoading = false;
    this.heroRigs = new Map();
    this.minionRigs = new Map();
    this.towerRigs = new Map();
    this.coreRigs = new Map();
    this.monsterRigs = new Map();
    this.projectileRigs = new Map();
    this.zoneRigs = new Map();
    this.areaRigs = new Map();
    this.time = 0;
    this.menuAngle = 0.65;
    this.zoom = 1;
    this.cameraTarget = new THREE.Vector3(0, 2, 0);
    this.cameraPos = new THREE.Vector3(0, 58, 78);
    this.snapCamera = true;
    this.aimPoint = null;
    this.aimVisible = false;

    this.fxLayer = document.createElement('div');
    this.fxLayer.className = 'world-fx-layer';
    canvas.parentElement.appendChild(this.fxLayer);
    this.effects = new Effects(this.scene, this.camera, this.fxLayer);
    this.buildLighting();
    const arena = buildArena();
    this.arena = arena.arena;
    this.scene.add(this.arena);
    this.river = arena.river;
    this.foam = arena.foam;
    const show = buildShowcase();
    this.showcase = show.showcase;
    this.showcaseRigs = show.rigs;
    this.showcaseCrystal = show.crystal;
    this.scene.add(this.showcase);
    this.buildAim();
    this.resize();
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);
    this.loadHeroModels();
  }

  async loadHeroModels() {
    if (this.heroModelsLoading) return;
    this.heroModelsLoading = true;
    try {
      this.heroModels = await loadHeroModelPack();
      this.rebuildShowcaseRigs();
      this.rebuildMatchHeroRigs();
    } catch (error) {
      console.warn('Hero model pack unavailable, using procedural rigs.', error);
    } finally {
      this.heroModelsLoading = false;
    }
  }

  modelFor(heroId) {
    return this.heroModels?.get(heroId) || null;
  }

  rebuildShowcaseRigs() {
    this.showcaseRigs.forEach((rig, index) => {
      const template = this.modelFor(rig.hero.heroId);
      if (!template || rig.sharedModel) return;
      const next = new HeroRig(rig.hero, { showcase: true, template });
      next.group.position.copy(rig.group.position);
      next.group.rotation.copy(rig.group.rotation);
      this.showcase.remove(rig.group);
      rig.dispose();
      this.showcase.add(next.group);
      this.showcaseRigs[index] = next;
    });
  }

  rebuildMatchHeroRigs() {
    if (!this.match) return;
    for (const [id, rig] of this.heroRigs) {
      const template = this.modelFor(rig.hero.heroId);
      if (!template || rig.sharedModel) continue;
      const next = new HeroRig(rig.hero, { template });
      next.group.position.copy(rig.group.position);
      next.group.rotation.copy(rig.group.rotation);
      next.group.visible = rig.group.visible;
      this.scene.remove(rig.group);
      rig.dispose();
      this.scene.add(next.group);
      this.heroRigs.set(id, next);
    }
  }

  buildLighting() {
    this.scene.add(new THREE.HemisphereLight(0x9fd6ff, 0x142018, 1.05));
    this.scene.add(new THREE.AmbientLight(0x6f88a8, 0.42));
    const sun = new THREE.DirectionalLight(0xffe6bc, 2.4);
    sun.position.set(55, 85, 38);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -115;
    sun.shadow.camera.right = 115;
    sun.shadow.camera.top = 100;
    sun.shadow.camera.bottom = -100;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 240;
    sun.shadow.bias = -0.0007;
    sun.shadow.normalBias = 0.04;
    this.scene.add(sun);
    this.sun = sun;
    const fill = new THREE.DirectionalLight(0x4fc3ff, 0.55);
    fill.position.set(-60, 35, -45);
    this.scene.add(fill);
    const rim = new THREE.DirectionalLight(0xff8a6a, 0.28);
    rim.position.set(70, 25, -60);
    this.scene.add(rim);

    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color(0x040914) },
        bottom: { value: new THREE.Color(0x173348) },
        glow: { value: new THREE.Color(0x2b5f6c) },
      },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vP; uniform vec3 top; uniform vec3 bottom; uniform vec3 glow; void main(){ float h = clamp(vP.y*0.5+0.5,0.0,1.0); vec3 c = mix(bottom, top, pow(h,0.7)); c += glow * pow(max(0.0,1.0-abs(vP.y-0.1)*3.0), 6.0)*0.18; gl_FragColor = vec4(c,1.0); }',
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(280, 32, 18), skyMat));
    const starPos = [];
    let seed = 9;
    const rnd = () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    for (let i = 0; i < 550; i++) {
      const a = rnd() * Math.PI * 2;
      const elev = 0.12 + rnd() * 0.85;
      const r = 210 + rnd() * 40;
      starPos.push(Math.cos(a) * Math.cos(elev) * r, Math.sin(elev) * r + 10, Math.sin(a) * Math.cos(elev) * r);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    this.scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xbfe5ff, size: 0.8, transparent: true, opacity: 0.6, depthWrite: false })));
  }

  buildAim() {
    this.aimIndicator = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.06, 40), new THREE.MeshBasicMaterial({
      color: 0xffd166, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    ring.rotation.x = -Math.PI / 2;
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.9, depthWrite: false }));
    dot.rotation.x = -Math.PI / 2;
    this.aimRing = ring;
    this.aimIndicator.add(ring, dot);
    this.aimIndicator.position.y = 0.14;
    this.aimIndicator.visible = false;
    this.scene.add(this.aimIndicator);
  }

  setMode(mode) {
    this.mode = mode;
    this.showcase.visible = mode === 'menu';
    if (mode === 'menu') this.cameraTarget.set(0, 2, 0);
  }

  setQuality(q) {
    this.quality = q;
    this.effects.quality = q;
    const high = q === 'high';
    this.renderer.shadowMap.enabled = high;
    this.sun.castShadow = high;
    this.resize();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality === 'high' ? 2 : 1));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  screenToGround(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    return { x: hit.x, z: hit.z };
  }

  setAim(point, visible = true) {
    this.aimPoint = point;
    this.aimVisible = !!visible && !!point;
  }

  setZoom(z) { this.zoom = clamp(z, 0.72, 1.42); }

  bindMatch(match) {
    this.clearMatch();
    this.match = match;
    this.setMode('match');
    this.snapCamera = true;
    for (const hero of match.heroes) {
      const rig = new HeroRig(hero, { template: this.modelFor(hero.heroId) });
      this.heroRigs.set(hero.id, rig);
      this.scene.add(rig.group);
    }
    for (const tower of match.towers) {
      const rig = new TowerRig(tower);
      this.towerRigs.set(tower.id, rig);
      this.scene.add(rig.group);
    }
    for (const core of match.cores) {
      const rig = new CoreRig(core);
      this.coreRigs.set(core.id, rig);
      this.scene.add(rig.group);
    }
    for (const monster of match.monsters) {
      const rig = new MonsterRig(monster);
      this.monsterRigs.set(monster.id, rig);
      this.scene.add(rig.group);
    }
    this.subscribe(match);
  }

  subscribe(match) {
    const bus = match.events;
    const on = (evt, fn) => this.unsubs.push(bus.on(evt, fn));
    const near = (x, z, r) => this.match && dist(x, z, this.match.player.pos.x, this.match.player.pos.z) < r;
    on('basicAttack', (e) => {
      const rig = this.heroRigs.get(e.heroId);
      if (rig) rig.triggerAttack(e.ranged);
      if (e.ranged) this.audio?.play('shoot');
    });
    on('meleeHit', (e) => {
      this.audio?.play('melee');
      this.effects.slash(e.x, e.z, TEAM_HEX[e.team] || 0xffd166);
      this.effects.burst(e.x, 1.1, e.z, 0xffe8c0, 10, 4, 0.34);
    });
    on('projectileHit', (e) => {
      this.audio?.play('hit');
      this.effects.burst(e.x, 1.2, e.z, e.color || 0x9fe8ff, 12, 4.5, 0.36);
    });
    on('abilityCast', (e) => {
      const rig = this.heroRigs.get(e.heroId);
      if (rig) rig.triggerCast(e.ultimate);
      if (this.match?.player?.id === e.heroId || near(e.x, e.z, 40)) this.audio?.play(e.ultimate ? 'ultimate' : 'cast');
    });
    on('explosion', (e) => {
      this.effects.explosion(e.x, e.z, e.radius || 4, e.color || 0x9fe8ff, !!e.ultimate);
      if (near(e.x, e.z, 45)) this.audio?.play(e.ultimate ? 'bigExplosion' : 'explosion');
    });
    on('beam', (e) => {
      this.effects.beam(e.x1, e.z1, e.x2, e.z2, e.color || 0xffd166, e.width || 1.6);
      this.audio?.play('cast');
    });
    on('dashStart', (e) => this.effects.dashTrail(e.x1, e.z1, e.x2, e.z2, e.color));
    on('leapStart', (e) => this.effects.dashTrail(e.x1, e.z1, e.x2, e.z2, e.color, true));
    on('dashEnd', (e) => this.effects.explosion(e.x, e.z, 2.6, e.color || 0xffd166, false));
    on('blink', (e) => this.effects.burst(e.x1, 1.2, e.z1, e.color || 0xc6a6ff, 20, 5, 0.5));
    on('selfBuff', (e) => this.effects.ring(e.x, e.z, e.color || 0xffd166, 1.2, 5, 0.6));
    on('allyBuff', (e) => this.effects.ring(e.x, e.z, e.color || 0x7dffb0, 0.8, 3.4, 0.55));
    on('targetHit', (e) => {
      this.effects.burst(e.x, 1.6, e.z, e.color || 0xffd166, e.ultimate ? 30 : 16, e.ultimate ? 8 : 5, 0.5);
      if (e.ultimate) this.effects.shake = Math.max(this.effects.shake, 0.3);
    });
    on('shield', (e) => {
      this.effects.ring(e.x, e.z, 0x8fe8ff, 0.5, 2.6, 0.45);
      this.effects.addText(e.x, 2.4, e.z, `+${e.amount}`, 'shield');
    });
    on('heal', (e) => {
      if (e.amount > 0) this.effects.addText(e.x, 2.4, e.z, `+${e.amount}`, 'heal');
      this.effects.burst(e.x, 1, e.z, 0x7dffb0, 6, 2, 0.4);
    });
    on('damage', (e) => {
      if (e.amount <= 0) return;
      if (this.match?.player?.id === e.targetId) this.effects.shake = Math.max(this.effects.shake, Math.min(0.16, e.amount / 900));
      const cls = e.type === 'magic' ? 'magic' : e.type === 'true' ? 'true' : 'physical';
      const y = e.targetKind === 'tower' || e.targetKind === 'core' ? 3.2 : 2.3;
      this.effects.addText(e.x, y, e.z, `-${e.amount}`, cls, e.crit);
      if (e.targetKind === 'hero') this.effects.burst(e.x, 1.5, e.z, e.type === 'magic' ? 0xc69cff : 0xffc08a, 5, 2.4, 0.3);
    });
    on('heroDeath', (e) => {
      this.effects.explosion(e.x, e.z, 4.5, e.killerTeam ? TEAM_HEX[e.killerTeam] : 0xff5d6c, true);
      this.audio?.play('death');
      if (this.match?.player?.id === e.heroId) this.effects.shake = Math.max(this.effects.shake, 0.55);
    });
    on('towerDestroyed', (e) => {
      this.effects.explosion(e.x, e.z, 7, TEAM_HEX[e.team], true);
      this.effects.burst(e.x, 5, e.z, 0x8b8b7a, 46, 12, 1.2);
      this.audio?.play('bigExplosion');
      this.effects.shake = Math.max(this.effects.shake, near(e.x, e.z, 60) ? 0.5 : 0.2);
    });
    on('monsterDeath', (e) => {
      this.effects.explosion(e.x, e.z, e.boss ? 6 : 3, e.boss ? 0xffd166 : 0x7dffb0, !!e.boss);
      this.audio?.play(e.boss ? 'bigExplosion' : 'explosion');
    });
    on('heroLevelUp', (e) => {
      const rig = this.heroRigs.get(e.heroId);
      if (rig) {
        this.effects.ring(rig.hero.pos.x, rig.hero.pos.z, 0xffd166, 0.5, 3.4, 0.6);
        this.effects.addText(rig.hero.pos.x, 4.6, rig.hero.pos.z, 'LEVEL UP', 'level');
      }
      if (this.match?.player?.id === e.heroId) this.audio?.play('level');
    });
    on('recallStart', (e) => {
      const rig = this.heroRigs.get(e.heroId);
      if (rig) this.effects.ring(rig.hero.pos.x, rig.hero.pos.z, 0x7fd6ff, 0.4, 2.8, e.duration || 3.5);
      if (this.match?.player?.id === e.heroId) this.audio?.play('recall');
    });
    on('recallComplete', (e) => this.effects.explosion(e.x, e.z, 2.2, 0x7fd6ff, false));
    on('towerShot', (e) => {
      if (near(e.x, e.z, 42)) this.audio?.play('projectile');
      const rig = this.towerRigs.get(e.towerId);
      if (rig) rig.triggerShot();
    });
    on('towerAggro', (e) => {
      if (e.isPlayer) this.audio?.play('warning');
    });
    on('structureProtected', (e) => {
      this.effects.ring(e.x, e.z, TEAM_HEX[e.team], 1, 4.5, 0.55);
    });
    on('monsterRespawn', (e) => this.effects.ring(e.x, e.z, e.boss ? 0xffd166 : 0x7dffb0, 1, 4, 0.8));
    on('zoneTick', (e) => {
      if (Math.random() < 0.35) {
        this.effects.burst(
          e.x + (Math.random() - 0.5) * e.radius * 1.4, 0.4,
          e.z + (Math.random() - 0.5) * e.radius * 1.4,
          e.color || 0xffd166, 4, 1.2, 0.4,
        );
      }
    });
    on('matchEnd', (e) => this.audio?.play(e.winner === 'blue' ? 'victory' : 'defeat'));
  }

  clearMatch() {
    for (const un of this.unsubs) un();
    this.unsubs = [];
    const remove = (map) => {
      for (const rig of map.values()) {
        this.scene.remove(rig.group);
        if (rig.dispose) rig.dispose();
      }
      map.clear();
    };
    remove(this.heroRigs);
    remove(this.minionRigs);
    remove(this.towerRigs);
    remove(this.coreRigs);
    remove(this.monsterRigs);
    for (const rig of this.projectileRigs.values()) this.scene.remove(rig.group);
    this.projectileRigs.clear();
    for (const rig of this.zoneRigs.values()) this.scene.remove(rig.group);
    this.zoneRigs.clear();
    for (const rig of this.areaRigs.values()) this.scene.remove(rig.group);
    this.areaRigs.clear();
    this.effects.clear();
    this.match = null;
    this.showcase.visible = this.mode === 'menu';
  }

  update(dt) {
    this.time += dt;
    if (this.river) this.river.material.uniforms.uTime.value = this.time;
    for (let i = 0; i < this.foam.length; i++) {
      const f = this.foam[i];
      f.position.z += dt * (2 + i % 3);
      if (f.position.z > 84) f.position.z = -84;
      f.material.opacity = 0.1 + Math.sin(this.time * 2 + i) * 0.06;
    }
    if (this.mode === 'menu') {
      this.menuAngle += dt * 0.04;
      const r = 62;
      this.cameraTarget.set(0, 4, 0);
      const desired = new THREE.Vector3(
        Math.sin(this.menuAngle) * r,
        31 + Math.sin(this.time * 0.2) * 1.4,
        Math.cos(this.menuAngle) * r,
      );
      this.camera.position.lerp(desired, Math.min(1, dt * 2));
      this.camera.lookAt(this.cameraTarget);
      for (const rig of this.showcaseRigs) rig.update(dt, null, 'blue');
      if (this.showcaseCrystal) {
        this.showcaseCrystal.crystal.rotation.y += dt * 0.3;
        this.showcaseCrystal.inner.rotation.y -= dt * 0.5;
        this.showcaseCrystal.group.position.y = 6 + Math.sin(this.time * 1.2) * 0.18;
        this.showcaseCrystal.halo.rotation.z += dt * 0.25;
      }
      this.effects.update(dt);
      return;
    }
    if (!this.match) {
      this.effects.update(dt);
      return;
    }
    this.sync(dt);
    this.updateCamera(dt);
    this.effects.update(dt);
    if (this.aimVisible && this.aimPoint) {
      this.aimIndicator.visible = true;
      this.aimIndicator.position.set(this.aimPoint.x, 0.14, this.aimPoint.z);
      this.aimRing.rotation.z += dt * 1.2;
    } else {
      this.aimIndicator.visible = false;
    }
  }

  updateCamera(dt) {
    const p = this.match.player;
    const target = new THREE.Vector3(p.pos.x, 1.2, p.pos.z);
    this.cameraTarget.lerp(target, this.snapCamera ? 1 : Math.min(1, dt * 6));
    const desired = new THREE.Vector3(
      this.cameraTarget.x,
      33 * this.zoom,
      this.cameraTarget.z + 25 * this.zoom,
    );
    if (this.snapCamera) {
      this.camera.position.copy(desired);
      this.snapCamera = false;
    } else {
      this.camera.position.lerp(desired, Math.min(1, dt * 5));
    }
    const shake = this.effects.shake;
    const look = this.cameraTarget.clone();
    if (shake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * shake * 1.4;
      this.camera.position.y += (Math.random() - 0.5) * shake * 1.1;
    }
    this.camera.lookAt(look);
  }

  sync(dt) {
    const match = this.match;
    const playerTeam = match.player.team;
    for (const rig of this.heroRigs.values()) rig.update(dt, match, playerTeam);
    for (const tower of match.towers) {
      const rig = this.towerRigs.get(tower.id);
      if (rig) rig.update(dt, match);
    }
    for (const core of match.cores) {
      const rig = this.coreRigs.get(core.id);
      if (rig) rig.update(dt, match);
    }
    for (const monster of match.monsters) {
      const rig = this.monsterRigs.get(monster.id);
      if (rig) rig.update(dt, match);
    }
    const aliveMinions = new Set();
    for (const minion of match.minions) {
      if (!minion.alive) continue;
      aliveMinions.add(minion.id);
      let rig = this.minionRigs.get(minion.id);
      if (!rig) {
        rig = new MinionRig(minion);
        this.minionRigs.set(minion.id, rig);
        this.scene.add(rig.group);
      }
      rig.update(dt, match);
    }
    for (const [id, rig] of this.minionRigs) {
      if (!aliveMinions.has(id)) {
        this.scene.remove(rig.group);
        rig.dispose();
        this.minionRigs.delete(id);
      }
    }
    this.syncProjectiles();
    this.syncZones(dt);
    this.syncAreas(dt);
  }

  syncProjectiles() {
    const active = new Set();
    for (const p of this.match.projectiles) {
      active.add(p.id);
      let rig = this.projectileRigs.get(p.id);
      if (!rig) {
        const color = p.color || 0x9fe8ff;
        const kind = p.kind;
        const size = kind === 'tower' ? 0.38 : kind === 'ability' ? 0.42 : 0.24;
        const group = new THREE.Group();
        const core = new THREE.Mesh(geo('proj', () => new THREE.SphereGeometry(1, 8, 6)), new THREE.MeshBasicMaterial({ color }));
        core.scale.setScalar(size);
        const glow = glowSprite(color, size * 7, 0.85);
        const trail = glowSprite(color, size * 4.2, 0.32);
        trail.position.z = -0.7;
        group.add(core, glow, trail);
        rig = { group, core, glow, kind, color };
        this.projectileRigs.set(p.id, rig);
        this.scene.add(group);
      }
      const y = rig.kind === 'tower' ? 2.9 : rig.kind === 'ability' ? 1.35 : 1.2;
      rig.group.position.set(p.x, y, p.z);
      if (p.dirX !== undefined) rig.group.rotation.y = Math.atan2(p.dirX, p.dirZ);
      else if (p.homingId) {
        const target = this.match.unitById(p.homingId);
        if (target) rig.group.rotation.y = Math.atan2(target.pos.x - p.x, target.pos.z - p.z);
      }
      rig.glow.material.opacity = 0.7 + Math.sin(this.time * 20 + p.x) * 0.15;
    }
    for (const [id, rig] of this.projectileRigs) {
      if (!active.has(id)) {
        this.scene.remove(rig.group);
        disposeDynamic(rig.group);
        this.projectileRigs.delete(id);
      }
    }
  }

  syncZones(dt) {
    const active = new Set();
    for (const zone of this.match.zones) {
      active.add(zone.id);
      let rig = this.zoneRigs.get(zone.id);
      if (!rig) {
        const group = new THREE.Group();
        const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({
          color: zone.color || 0xffd166, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
        }));
        disc.rotation.x = -Math.PI / 2;
        disc.position.y = 0.1;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 5, 48), new THREE.MeshBasicMaterial({
          color: zone.color || 0xffd166, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.12;
        group.add(disc, ring);
        rig = { group, disc, ring };
        this.zoneRigs.set(zone.id, rig);
        this.scene.add(group);
      }
      rig.group.position.set(zone.x, 0, zone.z);
      const r = zone.radius || 3;
      rig.disc.scale.setScalar(r);
      rig.ring.scale.setScalar(r);
      rig.ring.rotation.z += dt * 0.2;
      rig.disc.material.opacity = 0.1 + Math.sin(this.time * 4) * 0.03;
    }
    for (const [id, rig] of this.zoneRigs) {
      if (!active.has(id)) {
        this.scene.remove(rig.group);
        disposeDynamic(rig.group);
        this.zoneRigs.delete(id);
      }
    }
  }

  syncAreas(dt) {
    const active = new Set();
    for (const area of this.match.areas) {
      active.add(area.id);
      let rig = this.areaRigs.get(area.id);
      if (!rig) {
        const group = new THREE.Group();
        const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({
          color: area.color || 0xff5d6c, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
        }));
        disc.rotation.x = -Math.PI / 2;
        disc.position.y = 0.11;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.055, 5, 48), new THREE.MeshBasicMaterial({
          color: area.color || 0xff5d6c, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.13;
        group.add(disc, ring);
        rig = { group, disc, ring };
        this.areaRigs.set(area.id, rig);
        this.scene.add(group);
      }
      const r = area.radius || 4;
      rig.group.position.set(area.x, 0, area.z);
      rig.disc.scale.setScalar(r);
      rig.ring.scale.setScalar(r);
      const total = Math.max(0.001, area.delay || area.remaining);
      const progress = 1 - clamp(area.remaining / total, 0, 1);
      rig.disc.material.opacity = 0.08 + progress * 0.3;
      rig.ring.material.opacity = 0.6 + Math.sin(this.time * 14) * 0.2;
      rig.ring.rotation.z += dt * 0.5;
    }
    for (const [id, rig] of this.areaRigs) {
      if (!active.has(id)) {
        this.scene.remove(rig.group);
        disposeDynamic(rig.group);
        this.areaRigs.delete(id);
      }
    }
  }

  ping(x, z, color = 0xffd166) {
    this.effects.ping(x, z, color);
    this.audio?.play('ping');
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}

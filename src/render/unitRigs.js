import * as THREE from 'three';
import { dist } from '../core/util.js';
import {
  TEAM_HEX, cssColor, geo, mesh, sharedMat, glowSprite, nameSprite, UnitBar, disposeRig,
} from './core.js';

export class MinionRig {
  constructor(minion) {
    this.minion = minion;
    this.time = Math.random() * 5;
    this.group = new THREE.Group();
    this.group.position.set(minion.pos.x, 0, minion.pos.z);
    const color = TEAM_HEX[minion.team];
    const teamM = sharedMat(color, { roughness: 0.55, metalness: 0.35 });
    const darkM = sharedMat(0x1b222c, { roughness: 0.8 });
    const metalM = sharedMat(0xaebac4, { roughness: 0.35, metalness: 0.8 });
    const skinM = sharedMat(0xd8c1a0, { roughness: 0.8 });
    const shadow = mesh(geo('mshadow', () => new THREE.CircleGeometry(0.75, 14)), new THREE.MeshBasicMaterial({
      color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false,
    }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.04;
    this.group.add(shadow);
    const ring = mesh(geo('mring', () => new THREE.TorusGeometry(0.78, 0.035, 5, 24)), new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.07;
    if (minion.type === 'siege') {
      shadow.scale.setScalar(1.25);
      ring.scale.setScalar(1.2);
    }
    this.group.add(ring);
    this.body = new THREE.Group();
    this.group.add(this.body);
    if (minion.type === 'siege') {
      const wheelM = sharedMat(0x2c343c, { roughness: 0.85 });
      const chassis = mesh(geo('msiegebody', () => new THREE.BoxGeometry(1.15, 0.55, 1.6)), teamM, 0, 0.6, 0);
      const armor = mesh(geo('msiegearmor', () => new THREE.BoxGeometry(0.92, 0.72, 1.05)), metalM, 0, 1.18, -0.05);
      const head = mesh(geo('msiegehead', () => new THREE.SphereGeometry(0.33, 10, 8)), skinM, 0, 1.62, -0.15);
      const wl = mesh(geo('msiegewheel', () => new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10)), wheelM, -0.62, 0.38, 0);
      const wr = wl.clone();
      wr.position.x = 0.62;
      wl.rotation.z = Math.PI / 2;
      wr.rotation.z = Math.PI / 2;
      const cannon = mesh(geo('msiegecannon', () => new THREE.CylinderGeometry(0.15, 0.22, 1.5, 8)), darkM, 0, 1.22, 0.72);
      cannon.rotation.x = Math.PI / 2;
      const muzzle = mesh(geo('msiegemuzzle', () => new THREE.TorusGeometry(0.2, 0.055, 6, 12)),
        sharedMat(color, { emissive: color, emissiveIntensity: 0.9 }), 0, 1.22, 1.48);
      this.body.add(chassis, armor, head, wl, wr, cannon, muzzle);
      this.bar = new UnitBar(1.9, 2.6, color, 0.18);
    } else if (minion.type === 'ranged') {
      this.body.add(
        mesh(geo('mrobe', () => new THREE.ConeGeometry(0.55, 1.5, 8)), teamM, 0, 0.78, 0),
        mesh(geo('mhead', () => new THREE.SphereGeometry(0.3, 10, 8)), skinM, 0, 1.58, 0),
        mesh(geo('mhood', () => new THREE.ConeGeometry(0.34, 0.48, 8)), darkM, 0, 1.7, -0.04),
        mesh(geo('mstaff', () => new THREE.CylinderGeometry(0.035, 0.045, 1.5, 6)), darkM, 0.42, 0.78, 0.1),
      );
      this.orb = mesh(geo('morb', () => new THREE.IcosahedronGeometry(0.12, 1)), sharedMat(color, { emissive: color, emissiveIntensity: 1 }), 0.42, 1.58, 0.1);
      this.body.add(this.orb);
      this.bar = new UnitBar(1.5, 2.2, color, 0.14);
    } else {
      const legL = mesh(geo('mleg', () => new THREE.BoxGeometry(0.2, 0.5, 0.22)), darkM, -0.2, 0.3, 0);
      const legR = legL.clone();
      legR.position.x = 0.2;
      const weapon = mesh(geo('msword', () => new THREE.BoxGeometry(0.07, 0.85, 0.04)), metalM, 0.45, 1.0, 0.1);
      weapon.rotation.z = -0.25;
      this.body.add(
        mesh(geo('mbody', () => new THREE.CapsuleGeometry(0.34, 0.55, 4, 8)), teamM, 0, 0.88, 0),
        mesh(geo('mhead2', () => new THREE.SphereGeometry(0.31, 10, 8)), skinM, 0, 1.54, 0),
        mesh(geo('mhelm', () => new THREE.SphereGeometry(0.34, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), metalM, 0, 1.6, 0),
        legL, legR, weapon,
      );
      this.legL = legL;
      this.legR = legR;
      this.bar = new UnitBar(1.5, 2.05, color, 0.14);
    }
    this.group.add(this.bar.group);
  }

  update(dt) {
    const m = this.minion;
    this.time += dt;
    if (!m.alive) { this.group.visible = false; return; }
    this.group.visible = true;
    this.group.position.x += (m.pos.x - this.group.position.x) * Math.min(1, dt * 30);
    this.group.position.z += (m.pos.z - this.group.position.z) * Math.min(1, dt * 30);
    this.group.rotation.y = m.facing;
    this.body.position.y = Math.abs(Math.sin(this.time * 8)) * 0.06;
    this.body.rotation.z = Math.sin(this.time * 8) * 0.04;
    if (this.legL) {
      this.legL.rotation.x = Math.sin(this.time * 8) * 0.6;
      this.legR.rotation.x = -Math.sin(this.time * 8) * 0.6;
    }
    if (this.orb) this.orb.position.y = 1.58 + Math.sin(this.time * 3) * 0.08;
    this.bar.set(m.hp / m.maxHp);
  }

  dispose() { disposeRig(this.group); }
}

export class TowerRig {
  constructor(tower) {
    this.tower = tower;
    this.time = Math.random() * 4;
    this.group = new THREE.Group();
    this.group.position.set(tower.pos.x, 0, tower.pos.z);
    this.color = TEAM_HEX[tower.team];
    const stone = sharedMat(0x6b706a, { roughness: 0.9, flat: true });
    const trim = sharedMat(0x353d3c, { roughness: 0.8 });
    const teamM = sharedMat(this.color, { emissive: this.color, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.4 });
    this.scale = tower.tier === 3 ? 1.18 : 1;
    const base = mesh(geo('tbase', () => new THREE.CylinderGeometry(3.0, 3.7, 0.9, 8)), trim, 0, 0.45, 0);
    const step = mesh(geo('tstep', () => new THREE.CylinderGeometry(2.3, 2.8, 0.7, 8)), stone, 0, 1.15, 0);
    this.body = mesh(geo('tbody', () => new THREE.CylinderGeometry(1.15, 1.85, 5.0, 8)), stone, 0, 3.7, 0);
    const ring1 = mesh(geo('tring', () => new THREE.TorusGeometry(2.05, 0.16, 6, 32)), teamM, 0, 1.55, 0);
    ring1.rotation.x = -Math.PI / 2;
    const ring2 = mesh(geo('tring2', () => new THREE.TorusGeometry(1.45, 0.1, 6, 28)), teamM, 0, 6.0, 0);
    ring2.rotation.x = -Math.PI / 2;
    this.crystal = mesh(geo('tcrystal', () => new THREE.OctahedronGeometry(0.95, 0)), teamM, 0, 7.1, 0);
    this.crystal.scale.set(0.8, 1.5, 0.8);
    this.glow = glowSprite(this.color, 4.2, 0.55);
    this.glow.position.y = 7.15;
    const spikes = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2 + Math.PI / 4;
      const sp = mesh(geo('tspike', () => new THREE.ConeGeometry(0.32, 2.1, 5)), stone,
        Math.cos(a) * 2.4, 1.5, Math.sin(a) * 2.4);
      sp.rotation.z = Math.cos(a) * 0.25;
      sp.rotation.x = Math.sin(a) * 0.25;
      spikes.add(sp);
    }
    this.rubble = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const r = mesh(geo('rubble', () => new THREE.DodecahedronGeometry(0.5, 0)), stone,
        (Math.random() - 0.5) * 4, 0.3 + Math.random() * 0.3, (Math.random() - 0.5) * 4);
      r.scale.set(0.5 + Math.random(), 0.4 + Math.random() * 0.5, 0.5 + Math.random());
      r.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      this.rubble.add(r);
    }
    this.rubble.position.y = 0.2;
    this.rubble.visible = false;

    const rangeRadius = tower.range / this.scale;
    this.rangeRing = new THREE.Mesh(
      new THREE.RingGeometry(Math.max(0.2, rangeRadius - 0.24), rangeRadius, 96),
      new THREE.MeshBasicMaterial({
        color: this.color, transparent: true, opacity: 0.18, side: THREE.DoubleSide,
        depthWrite: false, blending: THREE.AdditiveBlending,
      }),
    );
    this.rangeRing.rotation.x = -Math.PI / 2;
    this.rangeRing.position.y = 0.09;
    this.rangeRing.visible = false;

    this.shield = new THREE.Mesh(
      new THREE.SphereGeometry(3.5, 18, 12),
      new THREE.MeshBasicMaterial({
        color: this.color, transparent: true, opacity: 0.09, wireframe: true,
        depthWrite: false, blending: THREE.AdditiveBlending,
      }),
    );
    this.shield.position.y = 3.7;
    this.shield.visible = false;

    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.targetLine = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({
      color: this.color, transparent: true, opacity: 0.55, depthWrite: false,
    }));
    this.targetLine.frustumCulled = false;
    this.targetLine.visible = false;

    this.group.add(base, step, this.body, ring1, ring2, this.crystal, this.glow, spikes, this.rubble, this.rangeRing, this.shield, this.targetLine);
    this.group.scale.setScalar(this.scale);
    this.bar = new UnitBar(3.8, 10.6, this.color, 0.24);
    this.group.add(this.bar.group);
    this.pulse = 0;
  }

  triggerShot() { this.pulse = 0.32; }

  update(dt, match) {
    const t = this.tower;
    this.time += dt;
    if (!t.alive) {
      this.crystal.visible = false;
      this.glow.visible = false;
      this.rubble.visible = true;
      this.rangeRing.visible = false;
      this.shield.visible = false;
      this.targetLine.visible = false;
      this.body.rotation.z = Math.min(0.22, this.body.rotation.z + dt * 0.8);
      this.bar.group.visible = false;
      return;
    }
    this.crystal.visible = true;
    this.glow.visible = true;
    this.rubble.visible = false;
    this.body.rotation.z = 0;
    this.crystal.rotation.y += dt * 1.2;
    this.crystal.position.y = 7.1 + Math.sin(this.time * 2) * 0.14;
    this.pulse = Math.max(0, this.pulse - dt);
    const pulse = this.pulse > 0 ? 1 + this.pulse * 0.9 : 1;
    this.crystal.scale.set(0.8 * pulse, 1.5 * pulse, 0.8 * pulse);
    this.glow.material.opacity = 0.45 + Math.sin(this.time * 3) * 0.12 + this.pulse;
    this.bar.set(t.hp / t.maxHp);
    this.shield.visible = !!t.protected;
    if (this.shield.visible) {
      this.shield.rotation.y += dt * 0.35;
      this.shield.material.opacity = 0.07 + Math.sin(this.time * 2.4) * 0.035;
    }

    const player = match?.player;
    const playerAlive = !!player?.alive;
    const playerDist = playerAlive ? dist(t.pos.x, t.pos.z, player.pos.x, player.pos.z) : Infinity;
    const lockedOnPlayer = playerAlive && t.targetId === player.id;
    this.bar.group.visible = t.hp < t.maxHp * 0.999 || playerDist < 26;
    this.rangeRing.visible = playerAlive && playerDist < t.range + 22;
    if (this.rangeRing.visible) {
      this.rangeRing.material.color.setHex(lockedOnPlayer ? 0xff3b4d : this.color);
      this.rangeRing.material.opacity = lockedOnPlayer
        ? 0.34 + Math.sin(this.time * 7) * 0.12
        : 0.13 + Math.sin(this.time * 2.2) * 0.035;
    }

    const showTargeting = playerAlive && playerDist < t.range + 30;
    const target = showTargeting && t.targetId && match ? match.unitById(t.targetId) : null;
    if (target && target.alive) {
      const dx = (target.pos.x - t.pos.x) / this.scale;
      const dz = (target.pos.z - t.pos.z) / this.scale;
      const pos = this.targetLine.geometry.attributes.position;
      pos.setXYZ(0, 0, 6.4 / this.scale, 0);
      pos.setXYZ(1, dx, 1.2 / this.scale, dz);
      pos.needsUpdate = true;
      this.targetLine.geometry.computeBoundingSphere();
      this.targetLine.material.color.setHex(lockedOnPlayer ? 0xff3b4d : this.color);
      this.targetLine.material.opacity = lockedOnPlayer ? 0.95 : 0.45;
      this.targetLine.visible = true;
    } else {
      this.targetLine.visible = false;
    }
  }

  dispose() { disposeRig(this.group); }
}

export class CoreRig {
  constructor(core) {
    this.core = core;
    this.time = Math.random() * 5;
    this.group = new THREE.Group();
    this.group.position.set(core.pos.x, 0, core.pos.z);
    this.color = TEAM_HEX[core.team];
    const stone = sharedMat(0x596260, { roughness: 0.9, flat: true });
    const teamM = sharedMat(this.color, { emissive: this.color, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.5 });
    const base = mesh(geo('cbase', () => new THREE.CylinderGeometry(6.4, 7.2, 0.8, 16)), stone, 0, 0.4, 0);
    const ring1 = mesh(geo('cring', () => new THREE.TorusGeometry(5.8, 0.16, 6, 48)), teamM, 0, 0.85, 0);
    ring1.rotation.x = -Math.PI / 2;
    const ring2 = mesh(geo('cring2', () => new THREE.TorusGeometry(4.4, 0.07, 5, 48)), teamM, 0, 0.9, 0);
    ring2.rotation.x = -Math.PI / 2;
    this.crystalGroup = new THREE.Group();
    this.crystalGroup.position.y = 5.1;
    this.crystal = mesh(geo('ccrystal', () => new THREE.OctahedronGeometry(2.4, 1)), teamM, 0, 0, 0);
    this.crystal.scale.set(0.82, 1.45, 0.82);
    this.inner = mesh(geo('cinner', () => new THREE.IcosahedronGeometry(1.0, 1)), sharedMat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 1.2, transparent: true, opacity: 0.72 }), 0, 0, 0);
    this.orbit = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2;
      const shard = mesh(geo('cshard', () => new THREE.OctahedronGeometry(0.32, 0)), teamM,
        Math.cos(a) * 3.2, Math.sin(a * 2) * 0.6, Math.sin(a) * 3.2);
      shard.scale.set(0.7, 1.5, 0.7);
      this.orbit.add(shard);
    }
    this.crystalGroup.add(this.crystal, this.inner, this.orbit);
    this.halo = mesh(geo('chalo', () => new THREE.TorusGeometry(3.4, 0.055, 6, 56)), teamM, 0, 5.1, 0);
    this.halo.rotation.x = Math.PI / 2;
    this.glow = glowSprite(this.color, 12, 0.35);
    this.glow.position.y = 5.1;
    this.beam = new THREE.Mesh(geo('cbeam', () => new THREE.CylinderGeometry(0.5, 1.8, 20, 12, 1, true)), new THREE.MeshBasicMaterial({
      color: this.color, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    this.beam.position.y = 15;
    const light = new THREE.PointLight(this.color, 1.8, 30, 2);
    light.position.y = 6;
    this.group.add(base, ring1, ring2, this.crystalGroup, this.halo, this.glow, this.beam, light);
    this.bar = new UnitBar(6.2, 10.2, this.color, 0.34);
    this.group.add(this.bar.group);
  }

  update(dt, match) {
    const c = this.core;
    this.time += dt;
    if (!c.alive) {
      this.crystalGroup.visible = false;
      this.halo.visible = false;
      this.glow.visible = false;
      this.beam.visible = false;
      this.bar.group.visible = false;
      return;
    }
    this.crystal.rotation.y += dt * 0.55;
    this.inner.rotation.y -= dt * 0.9;
    this.inner.rotation.x += dt * 0.3;
    this.orbit.rotation.y += dt * 0.8;
    this.crystalGroup.position.y = 5.1 + Math.sin(this.time * 1.4) * 0.22;
    this.halo.rotation.z += dt * 0.4;
    this.glow.material.opacity = 0.3 + Math.sin(this.time * 2) * 0.06;
    this.bar.set(c.hp / c.maxHp);
    this.bar.group.visible = c.hp < c.maxHp * 0.999 || dist(c.pos.x, c.pos.z, match.player.pos.x, match.player.pos.z) < 34;
  }

  dispose() { disposeRig(this.group); }
}

export class MonsterRig {
  constructor(monster) {
    this.monster = monster;
    this.time = Math.random() * 5;
    this.group = new THREE.Group();
    this.group.position.set(monster.pos.x, 0, monster.pos.z);
    const buff = monster.buff || monster.boss;
    const col = buff === 'ember' ? 0xff783d : buff === 'azure' ? 0x52b8ff
      : buff === 'turtle' ? 0x77d99a : buff === 'drake' ? 0xb178ff
      : monster.campKind === 'stone' ? 0x7b8f68 : 0xb8a26a;
    this.color = col;
    const bodyM = sharedMat(col, { roughness: 0.75, flat: true });
    const darkM = sharedMat(0x252c27, { roughness: 0.9 });
    const eyeM = sharedMat(0xffe28a, { emissive: 0xffb347, emissiveIntensity: 1.5 });
    const shadow = mesh(geo('monshadow', () => new THREE.CircleGeometry(monster.radius * 1.35, 18)), new THREE.MeshBasicMaterial({
      color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false,
    }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.04;
    this.group.add(shadow);
    this.body = new THREE.Group();
    this.group.add(this.body);
    const s = monster.isBoss ? 1.55 : 1;
    if (monster.boss === 'turtle') {
      const shell = mesh(geo('tshell', () => new THREE.SphereGeometry(2.0, 16, 12)), sharedMat(0x4d6b3e, { roughness: 0.85, flat: true }), 0, 1.5, 0);
      shell.scale.set(1.3, 0.8, 1.15);
      const rim = mesh(geo('trim', () => new THREE.TorusGeometry(2.35, 0.18, 6, 30)), sharedMat(0x8b7a48, { roughness: 0.8 }), 0, 1.2, 0);
      rim.rotation.x = Math.PI / 2;
      const head = mesh(geo('thead', () => new THREE.SphereGeometry(0.85, 12, 10)), bodyM, 0, 1.35, 2.2);
      const eye = mesh(geo('teye', () => new THREE.SphereGeometry(0.11, 6, 5)), eyeM, -0.32, 1.62, 2.82);
      const eyeR = eye.clone();
      eyeR.position.x = 0.32;
      this.body.add(shell, rim, head, eye, eyeR);
      for (const [x, z, r] of [[-2.1, 0.5, -0.5], [2.1, 0.5, 0.5], [-1.6, -1.5, -1.2], [1.6, -1.5, 1.2]]) {
        const fin = mesh(geo('tfin', () => new THREE.ConeGeometry(0.45, 1.5, 4)), bodyM, x, 1.0, z);
        fin.rotation.z = r;
        fin.rotation.x = Math.PI * 0.5;
        this.body.add(fin);
      }
    } else if (monster.boss === 'drake') {
      for (let i = 0; i < 6; i++) {
        const seg = mesh(geo('dseg', () => new THREE.SphereGeometry(0.55, 10, 8)), bodyM, 0, 1.1 + Math.sin(i) * 0.18, -i * 0.95);
        seg.scale.setScalar(1 - i * 0.09);
        this.body.add(seg);
      }
      const chest = mesh(geo('dchest', () => new THREE.SphereGeometry(1.05, 12, 10)), bodyM, 0, 1.5, 0.8);
      const head = mesh(geo('dhead', () => new THREE.ConeGeometry(0.55, 1.7, 7)), bodyM, 0, 2.0, 2.1);
      head.rotation.x = Math.PI / 2;
      const hornL = mesh(geo('dhorn', () => new THREE.ConeGeometry(0.12, 0.9, 5)), eyeM, -0.35, 2.45, 2.15);
      const hornR = hornL.clone();
      hornR.position.x = 0.35;
      hornL.rotation.z = 0.35;
      hornR.rotation.z = -0.35;
      this.body.add(chest, head, hornL, hornR);
    } else if (monster.name.includes('Wisp')) {
      this.wisp = mesh(geo('wisp', () => new THREE.IcosahedronGeometry(monster.radius * 0.8, 1)), sharedMat(0x9ef5d8, { emissive: 0x72ffd0, emissiveIntensity: 1.2, transparent: true, opacity: 0.85 }), 0, 1.6, 0);
      this.wispRing = mesh(geo('wispring', () => new THREE.TorusGeometry(monster.radius * 0.9, 0.035, 5, 28)), sharedMat(0x9ef5d8, { emissive: 0x72ffd0, emissiveIntensity: 1 }), 0, 1.6, 0);
      this.wispRing.rotation.x = Math.PI / 2 + 0.3;
      const glow = glowSprite(0x72ffd0, 4, 0.45);
      glow.position.y = 1.6;
      this.body.add(this.wisp, this.wispRing, glow);
    } else if (monster.campKind === 'stone') {
      const torso = mesh(geo('golembody', () => new THREE.DodecahedronGeometry(1.1, 0)), bodyM, 0, 1.45, 0);
      torso.scale.set(1.05, 0.9, 0.8);
      const head = mesh(geo('golemhead', () => new THREE.DodecahedronGeometry(0.62, 0)), bodyM, 0, 2.6, 0.15);
      const armL = mesh(geo('golemarm', () => new THREE.CapsuleGeometry(0.28, 0.9, 3, 6)), bodyM, -1.15, 1.35, 0);
      const armR = armL.clone();
      armR.position.x = 1.15;
      const eyeL = mesh(geo('geye', () => new THREE.SphereGeometry(0.08, 5, 4)), eyeM, -0.18, 2.7, 0.68);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.18;
      this.body.add(torso, head, armL, armR, eyeL, eyeR);
    } else {
      const body = mesh(geo('wolfbody', () => new THREE.SphereGeometry(1.05, 12, 10)), bodyM, 0, 1.35, 0);
      body.scale.set(1.1, 0.8, 1.4);
      const head = mesh(geo('wolfhead', () => new THREE.ConeGeometry(0.55, 1.15, 7)), bodyM, 0, 1.75, 1.2);
      head.rotation.x = Math.PI / 2;
      const earL = mesh(geo('wolfear', () => new THREE.ConeGeometry(0.16, 0.55, 4)), bodyM, -0.32, 2.3, 0.9);
      const earR = earL.clone();
      earR.position.x = 0.32;
      const tail = mesh(geo('wolftail', () => new THREE.ConeGeometry(0.2, 1.2, 5)), bodyM, 0, 1.6, -1.6);
      tail.rotation.x = -1;
      const legGeo = geo('wolfleg', () => new THREE.CapsuleGeometry(0.18, 0.6, 3, 5));
      for (const [x, z] of [[-0.55, 0.7], [0.55, 0.7], [-0.55, -0.7], [0.55, -0.7]]) {
        this.body.add(mesh(legGeo, darkM, x, 0.55, z));
      }
      const eyeL = glowSprite(0xffb347, 0.55, 0.9);
      eyeL.position.set(-0.22, 1.9, 1.55);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.22;
      this.body.add(body, head, earL, earR, tail, eyeL, eyeR);
      if (monster.buff) {
        this.crystal = mesh(geo('mcrystal', () => new THREE.OctahedronGeometry(0.25, 0)), sharedMat(this.color, { emissive: this.color, emissiveIntensity: 1.4 }), 0, 2.5, 0);
        this.crystal.scale.y = 1.6;
        this.body.add(this.crystal);
      }
    }
    this.body.scale.setScalar(s);
    const ring = mesh(geo('monring', () => new THREE.TorusGeometry(monster.radius * 1.25, 0.045, 5, 30)), new THREE.MeshBasicMaterial({
      color: this.color, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    this.group.add(ring);
    this.bar = new UnitBar(monster.isBoss ? 4.6 : 2.4, monster.isBoss ? 5.4 : 3.4, this.color, monster.isBoss ? 0.26 : 0.18);
    this.group.add(this.bar.group);
    if (monster.isBoss) {
      this.name = nameSprite(monster.name, cssColor(this.color));
      this.name.position.y = this.bar.group.position.y + 0.6;
      this.group.add(this.name);
    }
  }

  update(dt) {
    const m = this.monster;
    this.time += dt;
    if (!m.alive) { this.group.visible = false; return; }
    this.group.visible = true;
    this.group.position.x += (m.pos.x - this.group.position.x) * Math.min(1, dt * 15);
    this.group.position.z += (m.pos.z - this.group.position.z) * Math.min(1, dt * 15);
    let d = ((m.facing - this.group.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    this.group.rotation.y += d * Math.min(1, dt * 6);
    this.body.position.y = Math.sin(this.time * 2.2) * 0.05;
    if (this.wisp) {
      this.wisp.position.y = 1.6 + Math.sin(this.time * 1.8) * 0.2;
      this.wisp.rotation.y += dt * 0.9;
      this.wispRing.rotation.z += dt * 0.7;
    }
    if (this.crystal) {
      this.crystal.rotation.y += dt * 1.1;
      this.crystal.position.y = 2.5 + Math.sin(this.time * 2) * 0.1;
    }
    this.bar.set(m.hp / m.maxHp);
  }

  dispose() { disposeRig(this.group); }
}

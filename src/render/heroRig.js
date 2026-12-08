import * as THREE from 'three';
import { HERO_BY_ID } from '../data/heroes.js';
import { dist } from '../core/util.js';
import {
  TEAM_HEX, TEAM_CSS, geo, mesh, sharedMat, glowSprite, nameSprite, UnitBar, disposeRig,
} from './core.js';

export class HeroRig {
  constructor(hero, { showcase = false, template = null } = {}) {
    this.hero = hero;
    this.showcase = showcase;
    this.template = template;
    this.sharedModel = Boolean(template);
    this.gov = HERO_BY_ID[hero.heroId];
    this.time = Math.random() * 9;
    this.walk = 0;
    this.prev = { x: hero.pos.x, z: hero.pos.z };
    this.attackAnim = 0;
    this.castAnim = 0;
    this.group = new THREE.Group();
    this.group.position.set(hero.pos.x, 0, hero.pos.z);
    this.group.rotation.y = hero.facing || 0;
    this.body = new THREE.Group();
    this.body.scale.setScalar(this.gov.visual.build || 1);
    this.group.add(this.body);

    const v = this.gov.visual;

    const shadow = mesh(geo('shadow', () => new THREE.CircleGeometry(1, 20)), new THREE.MeshBasicMaterial({
      color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false,
    }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    shadow.scale.setScalar(1.25 * (v.build || 1));
    this.group.add(shadow);

    this.teamRing = mesh(geo('teamring', () => new THREE.TorusGeometry(1.3, 0.07, 8, 48)), new THREE.MeshBasicMaterial({
      color: TEAM_HEX[hero.team] || 0xffd166, transparent: true, opacity: 0.6,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.teamRing.rotation.x = -Math.PI / 2;
    this.teamRing.position.y = 0.08;
    this.group.add(this.teamRing);

    this.statusRing = mesh(geo('statusring', () => new THREE.TorusGeometry(1.62, 0.04, 6, 48)), new THREE.MeshBasicMaterial({
      color: 0xffd166, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.statusRing.rotation.x = -Math.PI / 2;
    this.statusRing.position.y = 0.12;
    this.group.add(this.statusRing);

    this.wings = null;
    this.wingMat = null;
    if (template) {
      this.buildModel(template);
    } else {
    const primaryM = sharedMat(v.primary, { roughness: 0.7, metalness: 0.22 });
    const secondaryM = sharedMat(v.secondary, { roughness: 0.55, metalness: 0.45 });
    const accentM = sharedMat(v.accent, { emissive: v.accent, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.3 });
    const darkM = sharedMat(0x201a22, { roughness: 0.85 });
    const hairM = sharedMat(v.hair, { roughness: 0.9 });
    const skinM = sharedMat(v.skin, { roughness: 0.8 });
    this.accentM = accentM;
    const legGeo = geo('leg', () => new THREE.CapsuleGeometry(0.21, 0.7, 4, 8));
    this.legL = mesh(legGeo, darkM, -0.26, 0.62, 0);
    this.legR = mesh(legGeo, darkM, 0.26, 0.62, 0);
    this.body.add(this.legL, this.legR);
    const bootGeo = geo('boot', () => new THREE.BoxGeometry(0.44, 0.28, 0.7));
    this.bootL = mesh(bootGeo, secondaryM, -0.26, 0.18, 0.12);
    this.bootR = mesh(bootGeo, secondaryM, 0.26, 0.18, 0.12);
    this.body.add(this.bootL, this.bootR);

    this.torso = mesh(geo('torso', () => new THREE.CapsuleGeometry(0.47, 0.62, 6, 12)), primaryM, 0, 1.72, 0);
    this.torso.scale.set(1.06, 1, 0.82);
    this.body.add(this.torso);
    const belt = mesh(geo('belt', () => new THREE.CylinderGeometry(0.5, 0.5, 0.16, 12)), secondaryM, 0, 1.26, 0);
    belt.scale.z = 0.82;
    const chest = mesh(geo('chest', () => new THREE.OctahedronGeometry(0.15, 0)), accentM, 0, 1.92, 0.42);
    chest.scale.set(1, 1.4, 0.5);
    this.body.add(belt, chest);

    const shoulderGeo = geo('shoulder', () => new THREE.SphereGeometry(0.28, 10, 8));
    this.body.add(mesh(shoulderGeo, secondaryM, -0.58, 2.22, 0));
    this.body.add(mesh(shoulderGeo, secondaryM, 0.58, 2.22, 0));

    const armGeo = geo('arm', () => new THREE.CapsuleGeometry(0.145, 0.62, 4, 8));
    const handGeo = geo('hand', () => new THREE.SphereGeometry(0.16, 8, 6));
    this.armL = new THREE.Group();
    this.armL.position.set(-0.62, 2.18, 0);
    this.armL.add(mesh(armGeo, primaryM, 0, -0.44, 0), mesh(handGeo, skinM, 0, -0.86, 0));
    this.armR = new THREE.Group();
    this.armR.position.set(0.62, 2.18, 0);
    this.armR.add(mesh(armGeo, primaryM, 0, -0.44, 0), mesh(handGeo, skinM, 0, -0.86, 0));
    this.body.add(this.armL, this.armR);

    this.body.add(mesh(geo('neck', () => new THREE.CylinderGeometry(0.16, 0.2, 0.28, 8)), skinM, 0, 2.46, 0));
    this.headGroup = new THREE.Group();
    this.headGroup.position.y = 2.79;
    const head = mesh(geo('head', () => new THREE.SphereGeometry(0.4, 16, 12)), skinM, 0, 0, 0);
    head.scale.set(0.94, 1.04, 0.92);
    this.headGroup.add(head);
    const eyeGeo = geo('eye', () => new THREE.SphereGeometry(0.048, 6, 5));
    const eyeMat = sharedMat(v.accent, { emissive: v.accent, emissiveIntensity: 1.4 });
    this.headGroup.add(mesh(eyeGeo, eyeMat, -0.13, 0.05, 0.355));
    this.headGroup.add(mesh(eyeGeo, eyeMat, 0.13, 0.05, 0.355));
    const hairCap = mesh(geo('hair', () => new THREE.SphereGeometry(0.43, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)), hairM, 0, 0.055, -0.02);
    this.headGroup.add(hairCap);

    if (v.hood) {
      const hood = mesh(geo('hood', () => new THREE.ConeGeometry(0.52, 0.9, 10, 1, true)), sharedMat(v.hair, { side: THREE.DoubleSide, roughness: 0.9 }), 0, 0.28, -0.04);
      hood.rotation.x = 0.16;
      this.headGroup.add(hood);
    }
    if (v.scarf) {
      const scarf = mesh(geo('scarf', () => new THREE.TorusGeometry(0.28, 0.08, 6, 14)), secondaryM, 0, -0.22, 0);
      scarf.rotation.x = Math.PI / 2;
      this.headGroup.add(scarf);
    }
    if (v.horns) {
      const hornGeo = geo('horn', () => new THREE.ConeGeometry(0.09, 0.5, 6));
      const hl = mesh(hornGeo, secondaryM, -0.28, 0.36, 0);
      hl.rotation.z = 0.5;
      const hr = mesh(hornGeo, secondaryM, 0.28, 0.36, 0);
      hr.rotation.z = -0.5;
      this.headGroup.add(hl, hr);
    }
    if (v.crown) {
      const crown = mesh(geo('crown', () => new THREE.TorusGeometry(0.3, 0.045, 6, 18)), accentM, 0, 0.4, 0);
      crown.rotation.x = Math.PI / 2;
      this.headGroup.add(crown);
      for (let i = 0; i < 4; i++) {
        const spike = mesh(geo('crownspike', () => new THREE.ConeGeometry(0.055, 0.18, 5)), accentM,
          Math.cos(i / 4 * Math.PI * 2) * 0.3, 0.48, Math.sin(i / 4 * Math.PI * 2) * 0.3);
        this.headGroup.add(spike);
      }
    }
    if (v.halo) {
      const halo = mesh(geo('halo', () => new THREE.TorusGeometry(0.42, 0.026, 6, 32)), sharedMat(v.accent, { emissive: v.accent, emissiveIntensity: 1.6 }), 0, 0.62, 0);
      halo.rotation.x = Math.PI / 2;
      this.headGroup.add(halo);
    }
    if (v.hat) {
      this.headGroup.add(
        mesh(geo('brim', () => new THREE.CylinderGeometry(0.62, 0.68, 0.06, 16)), hairM, 0, 0.36, 0),
        mesh(geo('hattop', () => new THREE.ConeGeometry(0.36, 0.55, 12)), primaryM, 0, 0.62, 0),
      );
    }
    if (v.beard) {
      const beard = mesh(geo('beard', () => new THREE.ConeGeometry(0.26, 0.55, 8)), hairM, 0, -0.36, 0.18);
      beard.rotation.x = Math.PI;
      this.headGroup.add(beard);
    }
    this.body.add(this.headGroup);

    this.cape = null;
    if (v.cape) {
      const capeGeo = new THREE.PlaneGeometry(1.25, 1.8, 4, 5);
      const pos = capeGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        pos.setZ(i, x * x * 0.18 - 0.1);
      }
      capeGeo.computeVertexNormals();
      this.cape = mesh(capeGeo, sharedMat(v.primary, { side: THREE.DoubleSide, roughness: 0.9 }), 0, 1.75, -0.44);
      this.cape.rotation.x = 0.1;
      this.body.add(this.cape);
    }

    if (v.wings) {
      const wings = this.makeWings(v);
      this.wings = wings.group;
      this.wingMat = wings.material;
      this.body.add(this.wings);
    }

    this.weapon = this.makeWeapon(v, secondaryM, accentM, darkM);
    this.armR.add(this.weapon);
    }

    this.bar = null;
    this.name = null;
    if (!showcase) {
      const barY = this.sharedModel
        ? this.modelHeight + 0.6
        : 4.75 * (v.build || 1) + 0.45;
      this.bar = new UnitBar(2.6, barY, TEAM_HEX[hero.team], 0.2);
      this.group.add(this.bar.group);
      this.name = nameSprite(hero.name, TEAM_CSS[hero.team]);
      this.name.position.y = this.bar.group.position.y + 0.5;
      this.name.visible = false;
      this.group.add(this.name);
      if (hero.isPlayer) {
        this.marker = mesh(geo('playermark', () => new THREE.ConeGeometry(0.16, 0.38, 4)), sharedMat(0xffd166, { emissive: 0xffd166, emissiveIntensity: 1.2 }), 0, this.bar.group.position.y + 0.95, 0);
        this.marker.rotation.x = Math.PI;
        this.group.add(this.marker);
      }
    }
  }

  buildModel(template) {
    const model = template.create();
    this.body.add(model.root);
    this.modelRoot = model.root;
    this.modelMaterials = model.materials;
    this.modelGlowMats = model.glowMaterials || [];
    this.body.scale.setScalar(THREE.MathUtils.clamp(this.gov.visual.build || 1, 0.96, 1.06));
    this.modelHeight = (template.topHeight || template.bodyHeight) * this.body.scale.y;
    this.legL = model.legL;
    this.legR = model.legR;
    this.armL = model.armL;
    this.armR = model.armR;
    this.headGroup = model.headGroup;
    this.torsoGroup = model.torsoGroup;
    this.cape = model.cape;
    this.weapon = model.weapon;
    this.accentM = model.accentMat || sharedMat(this.gov.visual.accent, {
      emissive: this.gov.visual.accent, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.3,
    });
    this.bootL = new THREE.Object3D();
    this.bootR = new THREE.Object3D();
    this.staffOrb = null;
    this.staffRing = null;
  }

  makeWings(v) {
    const group = new THREE.Group();
    group.position.set(0, 2.02, -0.34);
    const material = sharedMat(v.accent, {
      emissive: v.accent, emissiveIntensity: 1.05, roughness: 0.3, metalness: 0.15,
      transparent: true, opacity: 0.88, side: THREE.DoubleSide, flat: true,
    });
    const featherGeo = geo('wingfeather', () => new THREE.OctahedronGeometry(1, 0));
    const coreGeo = geo('wingfeathercore', () => new THREE.ConeGeometry(0.16, 1.5, 4));
    const coreMat = sharedMat(v.secondary, { roughness: 0.5, metalness: 0.55 });
    const sides = [];
    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.x = side * 0.24;
      for (let i = 0; i < 4; i++) {
        const len = 1.35 + i * 0.26;
        const pivot = new THREE.Group();
        pivot.rotation.z = -side * (0.5 + i * 0.26);
        pivot.rotation.x = side * -0.08;
        const feather = mesh(featherGeo, material, 0, len * 0.5, 0);
        feather.scale.set(0.11, len * 0.5, 0.045);
        pivot.add(feather);
        if (i < 2) {
          const core = mesh(coreGeo, coreMat, 0, 0.42 + i * 0.1, -0.02);
          core.scale.set(0.7, 0.5, 0.6);
          pivot.add(core);
        }
        wing.add(pivot);
      }
      const glow = glowSprite(v.accent, 1.5, 0.4);
      glow.position.set(side * 0.18, 0.5, -0.05);
      wing.add(glow);
      group.add(wing);
      sides.push(wing);
    }
    group.userData.wings = sides;
    return { group, material };
  }

  updateWings(dt, moving = false) {
    if (!this.wings) return;
    const sides = this.wings.userData.wings;
    const flap = Math.sin(this.time * 1.7) * 0.09 + (moving ? Math.sin(this.walk) * 0.14 : 0);
    if (sides) {
      sides[0].rotation.z = flap;
      sides[1].rotation.z = -flap;
      const sway = Math.sin(this.time * 1.4) * 0.05;
      sides[0].rotation.x = sway;
      sides[1].rotation.x = -sway;
    }
    if (this.wingMat) {
      const flare = this.castAnim > 0 ? 1.5 : 1;
      this.wingMat.emissiveIntensity = (1.05 + Math.sin(this.time * 2.2) * 0.16) * flare;
    }
  }

  makeWeapon(v, secondaryM, accentM, darkM) {
    const g = new THREE.Group();
    g.position.set(0, -0.92, 0.1);
    const style = v.style;
    const bladeM = sharedMat(v.secondary, { metalness: 0.75, roughness: 0.28 });
    const handleM = sharedMat(0x3a2718, { roughness: 0.9 });
    if (style === 'greatsword' || style === 'sword') {
      const h = style === 'greatsword' ? 2.35 : 1.7;
      const blade = mesh(geo(`blade${h}`, () => new THREE.BoxGeometry(0.14, h, 0.05)), bladeM, 0, h * 0.52, 0);
      blade.scale.x = style === 'greatsword' ? 2.1 : 1.3;
      const tip = mesh(geo(`tip${h}`, () => new THREE.ConeGeometry(0.15, 0.4, 4)), bladeM, 0, h * 0.52 + h * 0.28, 0);
      const guard = mesh(geo('guard', () => new THREE.BoxGeometry(0.62, 0.09, 0.16)), accentM, 0, 0.06, 0);
      const handle = mesh(geo('handle', () => new THREE.CylinderGeometry(0.055, 0.06, 0.48, 7)), handleM, 0, -0.22, 0);
      const glow = glowSprite(v.accent, style === 'greatsword' ? 1.5 : 1.0, 0.32);
      glow.position.set(0, h * 0.7, 0);
      g.add(blade, tip, guard, handle, glow);
      g.rotation.z = style === 'greatsword' ? 0.12 : 0.05;
    } else if (style === 'hammer') {
      const handle = mesh(geo('hhandle', () => new THREE.CylinderGeometry(0.07, 0.08, 1.9, 8)), handleM, 0, 0.35, 0);
      const head = mesh(geo('hhead', () => new THREE.BoxGeometry(0.9, 0.52, 0.55)), bladeM, 0, 1.32, 0);
      head.rotation.z = 0.1;
      const band = mesh(geo('hband', () => new THREE.BoxGeometry(0.28, 0.56, 0.6)), accentM, 0, 1.32, 0);
      g.add(handle, head, band);
    } else if (style === 'staff') {
      const handle = mesh(geo('staff', () => new THREE.CylinderGeometry(0.055, 0.07, 2.6, 8)), handleM, 0, 0.55, 0);
      this.staffOrb = mesh(geo('stafforb', () => new THREE.IcosahedronGeometry(0.26, 1)), accentM, 0, 1.92, 0);
      this.staffRing = mesh(geo('staffring', () => new THREE.TorusGeometry(0.42, 0.028, 6, 24)), accentM, 0, 1.92, 0);
      const glow = glowSprite(v.accent, 1.8, 0.65);
      glow.position.y = 1.92;
      g.add(handle, this.staffOrb, this.staffRing, glow);
    } else if (style === 'orb') {
      this.staffOrb = mesh(geo('handorb', () => new THREE.IcosahedronGeometry(0.3, 2)), accentM, 0, 0.15, 0.1);
      const r1 = mesh(geo('orbring1', () => new THREE.TorusGeometry(0.44, 0.022, 6, 28)), secondaryM, 0, 0.15, 0.1);
      this.staffRing = mesh(geo('orbring2', () => new THREE.TorusGeometry(0.54, 0.016, 6, 28)), secondaryM, 0, 0.15, 0.1);
      r1.rotation.x = Math.PI / 2;
      const glow = glowSprite(v.accent, 2.2, 0.7);
      glow.position.y = 0.15;
      g.add(this.staffOrb, r1, this.staffRing, glow);
    } else if (style === 'bow') {
      const curve = new THREE.EllipseCurve(0, 0, 0.62, 1.15, -Math.PI * 0.48, Math.PI * 0.48, false, 0);
      const pts = curve.getPoints(24);
      const curve3 = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x + 0.4, p.y, 0)));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve3, 24, 0.045, 6, false), bladeM);
      const strGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.42, -1.03, 0), new THREE.Vector3(0.42, 1.03, 0)]);
      const string = new THREE.Line(strGeo, new THREE.LineBasicMaterial({ color: 0xf1e6ce, transparent: true, opacity: 0.85 }));
      g.add(tube, string);
      g.rotation.z = 0.1;
    } else if (style === 'daggers' || style === 'blades') {
      const b1 = new THREE.Group();
      b1.add(
        mesh(geo('dagger', () => new THREE.ConeGeometry(0.1, 1.05, 4)), bladeM, 0, 0.42, 0),
        mesh(geo('grip', () => new THREE.CylinderGeometry(0.05, 0.05, 0.25, 6)), handleM, 0, -0.2, 0),
      );
      b1.rotation.z = 0.28;
      const b2 = b1.clone();
      b2.rotation.z = -0.28;
      b2.position.set(-1.12, 0.1, 0);
      g.add(b1, b2);
    } else if (style === 'gun') {
      const body = mesh(geo('gunbody', () => new THREE.BoxGeometry(0.3, 0.25, 1.05)), bladeM, 0, 0.1, 0.25);
      const barrel = mesh(geo('barrel', () => new THREE.CylinderGeometry(0.075, 0.09, 0.9, 8)), secondaryM, 0, 0.16, 0.82);
      barrel.rotation.x = Math.PI / 2;
      const grip = mesh(geo('gungrip', () => new THREE.BoxGeometry(0.18, 0.5, 0.22)), handleM, 0, -0.18, -0.05);
      grip.rotation.x = -0.25;
      const glow = glowSprite(v.accent, 0.7, 0.4);
      glow.position.set(0, 0.16, 1.25);
      g.add(body, barrel, grip, glow);
    } else if (style === 'shield') {
      const shield = mesh(geo('shield', () => new THREE.CylinderGeometry(0.62, 0.62, 0.1, 6)), sharedMat(v.secondary, { metalness: 0.55, roughness: 0.4 }), 0, 0.2, 0.18);
      shield.rotation.x = Math.PI / 2;
      shield.rotation.y = 0.2;
      const boss = mesh(geo('shieldboss', () => new THREE.SphereGeometry(0.2, 10, 8)), accentM, 0, 0.2, 0.28);
      const spear = new THREE.Group();
      spear.rotation.z = -0.2;
      spear.add(
        mesh(geo('spear', () => new THREE.CylinderGeometry(0.045, 0.05, 2.5, 6)), handleM, 0, 0.7, 0),
        mesh(geo('speartip', () => new THREE.ConeGeometry(0.1, 0.4, 4)), bladeM, 0, 2.05, 0),
      );
      g.add(shield, boss, spear);
    } else if (style === 'glaive') {
      const shaft = mesh(geo('glaiveshaft', () => new THREE.CylinderGeometry(0.05, 0.065, 2.7, 8)), handleM, 0, 0.55, 0);
      const blade = mesh(geo('glaiveblade', () => new THREE.ConeGeometry(0.22, 1.15, 4)), accentM, 0, 1.98, 0);
      blade.scale.set(0.55, 1, 0.12);
      const collar = mesh(geo('glaivecollar', () => new THREE.TorusGeometry(0.16, 0.035, 6, 14)), secondaryM, 0, 1.38, 0);
      collar.rotation.x = Math.PI / 2;
      const glow = glowSprite(v.accent, 1.7, 0.55);
      glow.position.y = 1.98;
      g.add(shaft, blade, collar, glow);
      g.rotation.z = 0.16;
    }
    return g;
  }

  triggerAttack(ranged) {
    this.attackAnim = ranged ? 0.2 : 0.3;
  }

  triggerCast(ultimate) {
    this.castAnim = ultimate ? 0.75 : 0.45;
    this.ultimate = !!ultimate;
  }

  update(dt, match, playerTeam) {
    const h = this.hero;
    this.time += dt;
    if (!this.showcase) {
      const visible = h.alive && match.isHeroVisibleTo(h, playerTeam);
      this.group.visible = visible;
      if (!visible) return;
      this.group.position.x += (h.pos.x - this.group.position.x) * Math.min(1, dt * 22);
      this.group.position.z += (h.pos.z - this.group.position.z) * Math.min(1, dt * 22);
      const targetYaw = h.facing || 0;
      let d = ((targetYaw - this.group.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (d < -Math.PI) d += Math.PI * 2;
      this.group.rotation.y += d * Math.min(1, dt * 14);
      const moved = dist(this.prev.x, this.prev.z, h.pos.x, h.pos.z);
      this.prev.x = h.pos.x; this.prev.z = h.pos.z;
      const moving = moved > 0.02;
      const shared = this.sharedModel;
      const baseArmZ = shared ? -0.045 : -0.07;
      this.walk += dt * (moving ? 9.5 : 2.1);
      const swing = moving ? Math.sin(this.walk) * 0.58 : Math.sin(this.walk) * 0.04;
      this.legL.rotation.x = swing;
      this.legR.rotation.x = -swing;
      if (!shared) {
        this.bootL.rotation.x = swing * 0.6;
        this.bootR.rotation.x = -swing * 0.6;
      }
      this.armL.rotation.x = -swing * (shared ? 0.62 : 0.8);
      this.armR.rotation.x = swing * (shared ? 0.42 : 0.65) + (shared ? 0.06 : 0);
      this.armL.rotation.z = shared ? 0.045 : 0.07;
      this.armR.rotation.z = baseArmZ;
      this.body.position.y = moving ? Math.abs(Math.sin(this.walk)) * 0.1 : Math.sin(this.walk * 1.4) * 0.035;
      this.body.rotation.z = moving ? Math.sin(this.walk) * 0.028 : Math.sin(this.time) * 0.01;
      this.headGroup.rotation.y = Math.sin(this.time * 0.7) * 0.1;
      if (this.torsoGroup) {
        this.torsoGroup.scale.y = 1 + Math.sin(this.time * 1.7) * 0.012;
      }
      if (this.cape) {
        this.cape.rotation.x = 0.08 + Math.abs(Math.sin(this.walk)) * 0.18 + (moving ? 0.18 : 0);
        if (shared) this.cape.rotation.z = Math.sin(this.walk * 0.5) * 0.05;
      }
      const ranged = (h.stats?.range || 2) > 4;
      if (this.attackAnim > 0) {
        const max = ranged ? 0.2 : 0.3;
        this.attackAnim -= dt;
        const p = 1 - Math.max(0, this.attackAnim) / max;
        const sw = Math.sin(Math.min(1, p) * Math.PI);
        this.armR.rotation.x -= sw * (ranged ? (shared ? 0.7 : 0.8) : (shared ? 1.35 : 2.1));
        this.armR.rotation.z = baseArmZ - sw * (shared ? 0.28 : 0.35);
        this.body.rotation.y = sw * (shared ? 0.12 : 0.16);
        this.body.position.z = sw * (shared ? 0.14 : 0.2);
      } else {
        this.body.rotation.y *= Math.max(0, 1 - dt * 10);
        this.body.position.z += (0 - this.body.position.z) * Math.min(1, dt * 12);
      }
      if (this.castAnim > 0) {
        const max = this.ultimate ? 0.75 : 0.45;
        this.castAnim -= dt;
        const sw = Math.sin(Math.min(1, 1 - this.castAnim / max) * Math.PI);
        this.armR.rotation.x = -sw * (shared ? 1.5 : 2.4);
        this.armL.rotation.x = -sw * (shared ? 0.85 : 1.2);
        if (this.modelGlowMats?.length) {
          for (const mat of this.modelGlowMats) {
            const base = mat.userData.baseEmissiveIntensity ?? 1.25;
            mat.emissiveIntensity = base * (1 + sw * 1.4);
          }
        } else {
          this.accentM.emissiveIntensity = 0.45 + sw * 1.8;
        }
      } else if (this.modelGlowMats?.length) {
        const pulse = 1 + Math.sin(this.time * 2.1) * 0.1;
        for (const mat of this.modelGlowMats) {
          const base = mat.userData.baseEmissiveIntensity ?? 1.25;
          mat.emissiveIntensity += (base * pulse - mat.emissiveIntensity) * Math.min(1, dt * 8);
        }
      } else {
        this.accentM.emissiveIntensity += (0.45 - this.accentM.emissiveIntensity) * Math.min(1, dt * 8);
      }
      if (this.staffOrb) {
        this.staffOrb.rotation.y += dt * 1.6;
        this.staffOrb.rotation.x += dt * 0.7;
      }
      if (this.staffRing) {
        this.staffRing.rotation.y += dt * 1.9;
        this.staffRing.rotation.z += dt * 1.2;
      }
      this.updateWings(dt, moving);
      this.teamRing.material.opacity = 0.42 + Math.sin(this.time * 2.2) * 0.14;
      const stunned = h.cc && h.cc.until > match.time;
      const recalling = h.recallTimer > 0;
      this.statusRing.material.opacity = recalling ? 0.8 : stunned ? 0.75 : 0;
      this.statusRing.material.color.setHex(recalling ? 0x7fd6ff : 0xffd166);
      this.statusRing.rotation.z += dt * (recalling ? 3 : 1.2);
      this.statusRing.scale.setScalar(1 + Math.sin(this.time * 6) * (recalling ? 0.08 : 0.03));
      if (this.marker) this.marker.position.y = this.bar.group.position.y + 0.95 + Math.sin(this.time * 2.4) * 0.12;
      const shield = (h.shields || []).reduce((s, sh) => s + (sh.amount || 0), 0);
      this.bar.set(h.hp / h.maxHp, shield / h.maxHp);
      this.name.visible = h.isPlayer || h.team !== playerTeam || match.time - (h.lastDamagedAt || -99) < 4;
    } else {
      this.walk += dt * 1.4;
      this.body.position.y = Math.sin(this.time * 1.3) * 0.045;
      this.body.rotation.y = Math.sin(this.time * 0.5) * 0.08;
      this.armL.rotation.x = Math.sin(this.time) * 0.08;
      this.armR.rotation.x = -0.1 + Math.sin(this.time + 1) * 0.06;
      this.armR.rotation.z = -0.045;
      this.headGroup.rotation.y = Math.sin(this.time * 0.7) * 0.2;
      if (this.torsoGroup) {
        this.torsoGroup.scale.y = 1 + Math.sin(this.time * 1.7) * 0.01;
      }
      if (this.cape) this.cape.rotation.x = 0.08 + Math.sin(this.time * 1.3) * 0.03;
      if (this.weapon) this.weapon.rotation.z = Math.sin(this.time * 1.1) * 0.025;
      if (this.modelGlowMats?.length) {
        const pulse = 1 + Math.sin(this.time * 1.8) * 0.15;
        for (const mat of this.modelGlowMats) {
          const base = mat.userData.baseEmissiveIntensity ?? 1.25;
          mat.emissiveIntensity = base * pulse;
        }
      }
      if (this.staffOrb) this.staffOrb.rotation.y += dt * 0.7;
      if (this.staffRing) this.staffRing.rotation.y += dt * 0.8;
      this.updateWings(dt, false);
      this.teamRing.material.opacity = 0.35 + Math.sin(this.time) * 0.1;
    }
  }

  dispose() {
    if (this.sharedModel) {
      this.group.removeFromParent();
      return;
    }
    disposeRig(this.group);
  }
}

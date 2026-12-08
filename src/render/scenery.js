import * as THREE from 'three';
import { BUSHES, CAMPS, FOUNTAINS, LANES, RIVER, TOWERS, OBSTACLES } from '../data/mapData.js';
import { HERO_BY_ID } from '../data/heroes.js';
import { pointSegDist2, dist, clamp } from '../core/util.js';
import { TEAM_HEX, geo, mesh, sharedMat, glowSprite } from './core.js';
import { HeroRig } from './heroRig.js';

export function sed(seed) {
  let s = seed >>> 0;
  return function () {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function makeRibbon(path, width, y, color, roughness = 0.9) {
  const curve = new THREE.CatmullRomCurve3(path.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.3);
  const pts = curve.getPoints(90);
  const positions = [];
  const indices = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const l = Math.hypot(dx, dz) || 1;
    const nx = -dz / l;
    const nz = dx / l;
    positions.push(p.x + nx * width / 2, y, p.z + nz * width / 2);
    positions.push(p.x - nx * width / 2, y, p.z - nz * width / 2);
    if (i < pts.length - 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.05, side: THREE.DoubleSide });
  const result = new THREE.Mesh(g, m);
  result.receiveShadow = true;
  return result;
}

export function buildArena() {
  const arena = new THREE.Group();

  const gGeo = new THREE.PlaneGeometry(214, 186, 84, 72);
  const pos = gGeo.attributes.position;
  const colors = [];
  const baseA = new THREE.Color(0x294332);
  const baseB = new THREE.Color(0x1b3028);
  const col = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = -pos.getY(i);
    const n = Math.sin(x * 0.21) * Math.cos(z * 0.17) + Math.sin((x + z) * 0.07) * 0.8;
    col.copy(baseA).lerp(baseB, clamp(0.5 + n * 0.22, 0, 1));
    const edge = Math.max(Math.abs(x) / 110, Math.abs(z) / 96);
    col.multiplyScalar(1 - clamp((edge - 0.62) * 0.9, 0, 0.38));
    colors.push(col.r, col.g, col.b);
  }
  gGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  gGeo.computeVertexNormals();
  const ground = new THREE.Mesh(gGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.02 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  arena.add(ground);

  const border = new THREE.Mesh(new THREE.RingGeometry(96, 112, 64), new THREE.MeshStandardMaterial({ color: 0x0a1319, roughness: 1, transparent: true, opacity: 0.85 }));
  border.rotation.x = -Math.PI / 2;
  border.position.y = -0.02;
  arena.add(border);

  for (const lane of Object.values(LANES)) {
    const under = makeRibbon(lane.path, 11.5, 0.035, 0x31372e, 1);
    const ribbon = makeRibbon(lane.path, 8.4, 0.06, 0x746b50, 0.94);
    const glow = makeRibbon(lane.path, 9.2, 0.05, 0x8a7a52, 0.7);
    glow.material.emissive = new THREE.Color(0x2a2114);
    glow.material.emissiveIntensity = 0.35;
    arena.add(under, ribbon, glow);
  }

  const river = new THREE.Mesh(new THREE.PlaneGeometry(RIVER.width, RIVER.maxZ - RIVER.minZ), new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform float uTime; void main(){ float w = sin(vUv.y*34.0 + uTime*1.7)*0.5+0.5; float w2 = sin(vUv.y*13.0 - uTime*1.1 + vUv.x*8.0)*0.5+0.5; vec3 c = mix(vec3(0.035,0.33,0.45), vec3(0.12,0.66,0.78), w*0.5+w2*0.3); float edge = smoothstep(0.0,0.21,vUv.x)*smoothstep(0.0,0.21,1.0-vUv.x); c += vec3(0.25,0.75,0.85)*pow(w,6.0)*0.28*edge; gl_FragColor = vec4(c, 0.72*edge); }',
  }));
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.045, 0);
  arena.add(river);

  const foamMat = new THREE.MeshBasicMaterial({ color: 0x8df0ff, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false });
  const foam = [];
  for (let i = 0; i < 12; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 2.4 + Math.random() * 3), foamMat);
    f.rotation.x = -Math.PI / 2;
    f.position.set((Math.random() - 0.5) * 17, 0.07, -80 + i * 14);
    arena.add(f);
    foam.push(f);
  }

  const campRingMat = new THREE.MeshBasicMaterial({ color: 0x74ffb0, transparent: true, opacity: 0.1, depthWrite: false });
  for (const camp of CAMPS) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(camp.radius + 1.15, camp.radius + 1.45, 28), campRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(camp.x, 0.075, camp.z);
    arena.add(ring);
  }

  buildBushes(arena);
  buildBases(arena);
  buildObstacles(arena);
  buildScatter(arena);
  return { arena, river, foam };
}

function buildBushes(arena) {
  const bushMat = sharedMat(0x1f4a30, { roughness: 0.95, flat: true });
  const bushMat2 = sharedMat(0x2b6039, { roughness: 0.95, flat: true });
  const rnd = sed(77);
  for (const b of BUSHES) {
    const group = new THREE.Group();
    const n = 5 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const r = b.r * (0.35 + rnd() * 0.35);
      const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), i % 2 ? bushMat : bushMat2);
      const a = rnd() * Math.PI * 2;
      const d = rnd() * b.r * 0.62;
      shrub.position.set(Math.cos(a) * d, r * 0.55, Math.sin(a) * d);
      shrub.scale.y = 0.65 + rnd() * 0.25;
      shrub.rotation.y = rnd() * Math.PI;
      shrub.castShadow = true;
      shrub.receiveShadow = true;
      group.add(shrub);
    }
    group.position.set(b.x, 0, b.z);
    arena.add(group);
  }
}

function buildBases(arena) {
  for (const team of ['blue', 'red']) {
    const f = FOUNTAINS[team];
    const g = new THREE.Group();
    g.position.set(f.x, 0, f.z);
    const stone = sharedMat(0x39423f, { roughness: 0.88, flat: true });
    const dark = sharedMat(0x1f2928, { roughness: 0.95 });
    const glow = sharedMat(TEAM_HEX[team], { emissive: TEAM_HEX[team], emissiveIntensity: 0.7, roughness: 0.4 });
    const platform = new THREE.Mesh(new THREE.CylinderGeometry(19, 21.5, 0.9, 40), stone);
    platform.position.y = 0.45;
    platform.receiveShadow = true;
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(15.5, 15.5, 0.08, 40), dark);
    inner.position.y = 0.94;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(15.2, 0.18, 6, 60), glow);
    ring1.rotation.x = -Math.PI / 2;
    ring1.position.y = 1.0;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(10.6, 0.08, 5, 48), glow);
    ring2.rotation.x = -Math.PI / 2;
    ring2.position.y = 1.02;
    g.add(platform, inner, ring1, ring2);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 3.1, 6), stone);
      pillar.position.set(Math.cos(a) * 17.4, 2.4, Math.sin(a) * 17.4);
      pillar.castShadow = true;
      const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), glow);
      cap.position.set(Math.cos(a) * 17.4, 4.1, Math.sin(a) * 17.4);
      g.add(pillar, cap);
    }
    for (const z of [-7, 0, 7]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.4, 6), dark);
      pole.position.set(-(team === 'blue' ? 14 : -14), 3.2, z);
      pole.castShadow = true;
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.4), new THREE.MeshStandardMaterial({
        color: TEAM_HEX[team], side: THREE.DoubleSide, roughness: 0.9, emissive: TEAM_HEX[team], emissiveIntensity: 0.22,
      }));
      cloth.position.set(pole.position.x + (team === 'blue' ? 1.3 : -1.3), 4.1, z);
      cloth.rotation.y = Math.PI / 2;
      g.add(pole, cloth);
    }
    const light = new THREE.PointLight(TEAM_HEX[team], 2.2, 34, 2);
    light.position.set(0, 6, 0);
    g.add(light);
    arena.add(g);
  }
}

function buildObstacles(arena) {
  const rnd = sed(9117);
  const stoneA = sharedMat(0x4b564f, { roughness: 0.95, flat: true });
  const stoneB = sharedMat(0x39433e, { roughness: 0.98, flat: true });
  const moss = sharedMat(0x355c3d, { roughness: 0.98, flat: true });
  for (const o of OBSTACLES) {
    const group = new THREE.Group();
    group.position.set(o.x, 0, o.z);
    const spire = mesh(geo('obstacle-spire', () => new THREE.CylinderGeometry(0.34, 0.72, 1.7, 5)),
      stoneA, 0, 0.72, 0);
    spire.scale.setScalar(o.r * 0.82);
    spire.rotation.y = rnd() * Math.PI;
    spire.castShadow = true;
    spire.receiveShadow = true;
    group.add(spire);
    const count = 3 + Math.floor(rnd() * 2);
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2;
      const d = o.r * (0.28 + rnd() * 0.4);
      const s = o.r * (0.32 + rnd() * 0.3);
      const rock = mesh(geo(`obstacle-rock-${i % 3}`, () => new THREE.DodecahedronGeometry(1, 0)),
        i % 3 === 0 ? moss : i % 2 ? stoneA : stoneB,
        Math.cos(a) * d, s * 0.5, Math.sin(a) * d);
      rock.scale.set(s, s * 0.78, s);
      rock.rotation.set(rnd() * 3, rnd() * 6, rnd() * 3);
      rock.castShadow = true;
      rock.receiveShadow = true;
      group.add(rock);
    }
    arena.add(group);
  }
}

function buildScatter(arena) {
  const rnd = sed(4242);
  const laneSegments = [];
  for (const lane of Object.values(LANES)) {
    for (let i = 0; i < lane.path.length - 1; i++) laneSegments.push([...lane.path[i], ...lane.path[i + 1]]);
  }
  const clear = (x, z, laneDist, campDist) => {
    for (const [ax, az, bx, bz] of laneSegments) {
      if (pointSegDist2(x, z, ax, az, bx, bz) < laneDist * laneDist) return false;
    }
    for (const c of CAMPS) if (dist(x, z, c.x, c.z) < campDist) return false;
    for (const f of Object.values(FOUNTAINS)) if (dist(x, z, f.x, f.z) < 23) return false;
    for (const t of TOWERS) if (dist(x, z, t.x, t.z) < 8.5) return false;
    for (const b of BUSHES) if (dist(x, z, b.x, b.z) < b.r + 4.5) return false;
    for (const o of OBSTACLES) if (dist(x, z, o.x, o.z) < o.r + 3) return false;
    return true;
  };
  const trees = [];
  let guard = 0;
  while (trees.length < 160 && guard++ < 900) {
    const x = (rnd() - 0.5) * 196;
    const z = (rnd() - 0.5) * 166;
    if (Math.abs(x) < 98 && Math.abs(z) < 84 && clear(x, z, 8.5, 7)) trees.push({ x, z, s: 0.75 + rnd() * 1.15, r: rnd() * Math.PI * 2 });
  }
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.34, 2.8, 5);
  const trunkMat = sharedMat(0x2e2116, { roughness: 0.95 });
  const trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
  const leafGeo = new THREE.IcosahedronGeometry(1.75, 0);
  const leafMat = sharedMat(0x1d462b, { roughness: 0.92, flat: true });
  const leafMat2 = sharedMat(0x285837, { roughness: 0.92, flat: true });
  const leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, trees.length * 2);
  const leafMesh2 = new THREE.InstancedMesh(leafGeo, leafMat2, trees.length);
  const dummy = new THREE.Object3D();
  trees.forEach((t, i) => {
    dummy.position.set(t.x, 1.4 * t.s, t.z);
    dummy.scale.setScalar(t.s);
    dummy.rotation.set(0, t.r, 0);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);
    dummy.position.set(t.x, (3.3 + (i % 3) * 0.25) * t.s, t.z);
    dummy.scale.setScalar(t.s * (0.9 + (i % 4) * 0.06));
    dummy.rotation.set(0, t.r + i, i * 0.4);
    dummy.updateMatrix();
    leafMesh.setMatrixAt(i * 2, dummy.matrix);
    dummy.position.set(t.x + Math.cos(t.r) * 0.9 * t.s, (4.0 + (i % 2) * 0.4) * t.s, t.z + Math.sin(t.r) * 0.9 * t.s);
    dummy.scale.setScalar(t.s * 0.7);
    dummy.updateMatrix();
    leafMesh.setMatrixAt(i * 2 + 1, dummy.matrix);
    dummy.position.set(t.x - Math.cos(t.r) * 0.8 * t.s, (2.8 + (i % 3) * 0.2) * t.s, t.z - Math.sin(t.r) * 0.8 * t.s);
    dummy.scale.setScalar(t.s * 0.55);
    dummy.updateMatrix();
    leafMesh2.setMatrixAt(i, dummy.matrix);
  });
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  leafMesh.castShadow = true;
  leafMesh2.castShadow = true;
  arena.add(trunkMesh, leafMesh, leafMesh2);

  const rocks = [];
  guard = 0;
  while (rocks.length < 55 && guard++ < 500) {
    const x = (rnd() - 0.5) * 200;
    const z = (rnd() - 0.5) * 172;
    if (Math.abs(x) < 100 && Math.abs(z) < 86 && clear(x, z, 9.2, 6.5)) rocks.push({ x, z, s: 0.4 + rnd() * 1.6, r: rnd() * 6 });
  }
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMat = sharedMat(0x4c5750, { roughness: 0.95, flat: true });
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rocks.length);
  rocks.forEach((r, i) => {
    dummy.position.set(r.x, r.s * 0.4, r.z);
    dummy.scale.set(r.s, r.s * 0.7, r.s);
    dummy.rotation.set(r.r, r.r * 2, r.r * 0.5);
    dummy.updateMatrix();
    rockMesh.setMatrixAt(i, dummy.matrix);
  });
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  arena.add(rockMesh);

  const grassGeo = new THREE.ConeGeometry(0.18, 0.75, 3);
  const grassMat = sharedMat(0x396b44, { roughness: 1, flat: true, side: THREE.DoubleSide });
  const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, 380);
  for (let i = 0; i < 380; i++) {
    const x = (rnd() - 0.5) * 200;
    const z = (rnd() - 0.5) * 172;
    dummy.position.set(x, 0.32, z);
    dummy.scale.setScalar(0.6 + rnd() * 1.4);
    dummy.rotation.set(0, rnd() * 6, (rnd() - 0.5) * 0.4);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(i, dummy.matrix);
  }
  arena.add(grassMesh);
}

export function buildShowcase() {
  const showcase = new THREE.Group();
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(17, 19, 1.2, 48), sharedMat(0x2d3534, { roughness: 0.85 }));
  platform.position.y = 0.6;
  platform.receiveShadow = true;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 14.5, 0.1, 48), sharedMat(0x182624, { roughness: 0.9 }));
  disc.position.y = 1.2;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(14, 0.18, 6, 64), sharedMat(0xffd166, { emissive: 0xffb347, emissiveIntensity: 0.8 }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 1.3;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.08, 5, 48), sharedMat(0x7dffb0, { emissive: 0x7dffb0, emissiveIntensity: 0.5 }));
  ring2.rotation.x = -Math.PI / 2;
  ring2.position.y = 1.32;
  showcase.add(platform, disc, ring, ring2);

  const crystalGroup = new THREE.Group();
  crystalGroup.position.y = 6;
  const crystalM = sharedMat(0xffd166, { emissive: 0xffb347, emissiveIntensity: 0.8, metalness: 0.5, roughness: 0.25 });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 1), crystalM);
  crystal.scale.set(0.7, 1.7, 0.7);
  const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1), sharedMat(0xffffff, { emissive: 0xfff2c0, emissiveIntensity: 1.4, transparent: true, opacity: 0.8 }));
  const halo = new THREE.Mesh(new THREE.TorusGeometry(3, 0.05, 5, 48), sharedMat(0xffd166, { emissive: 0xffb347, emissiveIntensity: 1 }));
  halo.rotation.x = Math.PI / 2;
  const glow = glowSprite(0xffd166, 10, 0.4);
  crystalGroup.add(crystal, inner, halo, glow);
  showcase.add(crystalGroup);

  const ids = ['kael', 'nyra', 'lyra', 'vex', 'mirelle', 'aeris'];
  const positions = [[-7.4, 2.6], [-3.8, 6.6], [0, 8.4], [3.8, 6.6], [7.4, 2.6], [-1.5, 11.5]];
  const rigs = ids.map((id, i) => {
    const data = HERO_BY_ID[id];
    const fake = {
      id: `show-${i}`, heroId: id, name: data.name, team: i % 2 ? 'red' : 'blue', cls: data.cls,
      alive: true, pos: { x: positions[i][0], z: positions[i][1] }, facing: Math.atan2(-positions[i][0], -positions[i][1]),
      level: 15, isPlayer: i === 1, maxHp: 1000, hp: 1000, shields: [], cc: { until: 0 }, recallTimer: 0,
      slow: { until: 0 }, buffs: [], stats: { range: data.base.range }, inBush: false,
    };
    const rig = new HeroRig(fake, { showcase: true });
    rig.group.position.set(positions[i][0], 1.3, positions[i][1]);
    showcase.add(rig.group);
    return rig;
  });
  return { showcase, rigs, crystal: { group: crystalGroup, crystal, inner, halo } };
}

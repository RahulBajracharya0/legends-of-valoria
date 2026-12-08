import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const MODEL_URL = `${import.meta.env.BASE_URL}models/MOBA_3D_Hero_Model_Pack.glb`;

export const HERO_MODEL_MAP = {
  kael: 'KAEL',
  nyra: 'NYRA',
  vex: 'SABLE',
  lyra: 'ERIS',
  mirelle: 'MIRA',
};

const PART_KEYS = [
  'left_boot', 'right_boot', 'left_leg', 'right_leg', 'waist', 'torso', 'chest_plate', 'neck',
  'head', 'headgear', 'left_eye', 'right_eye', 'left_shoulder', 'right_shoulder',
  'left_arm', 'right_arm', 'left_hand', 'right_hand',
  'sword_grip', 'sword_guard', 'sword_blade',
  'staff_orb', 'staff',
  'dagger_handle', 'dagger_blade',
  'bow_upper', 'bow_lower', 'bow_grip',
  'back_cape', 'display_base',
];

const MODEL_TARGET_HEIGHT = 3.05;
const WEAPON_SCALE = 1.4;

const WEAPON_KEYS = new Set([
  'sword_grip', 'sword_guard', 'sword_blade',
  'staff', 'staff_orb',
  'dagger_handle', 'dagger_blade',
  'bow_upper', 'bow_lower', 'bow_grip',
]);

function partKey(name) {
  return PART_KEYS
    .filter((key) => name.endsWith(`_${key}`))
    .sort((a, b) => b.length - a.length)[0] || null;
}

const isWeapon = (key) => WEAPON_KEYS.has(key);

function groupFor(key) {
  if (key === 'display_base') return null;
  if (key === 'left_boot' || key === 'left_leg') return 'legL';
  if (key === 'right_boot' || key === 'right_leg') return 'legR';
  if (key === 'left_shoulder' || key === 'left_arm' || key === 'left_hand') return 'armL';
  if (key === 'right_shoulder' || key === 'right_arm' || key === 'right_hand') return 'armR';
  if (key === 'head' || key === 'headgear' || key === 'left_eye' || key === 'right_eye') return 'head';
  if (key === 'back_cape') return 'cape';
  if (isWeapon(key)) return 'armR';
  return 'torso';
}

function tuneMaterial(source, key) {
  const mat = source.clone();
  mat.name = `valoria-${key}`;
  mat.side = THREE.FrontSide;
  if (key.includes('eye') || key === 'staff_orb') {
    mat.emissive = new THREE.Color(mat.color);
    mat.emissiveIntensity = 1.25;
    mat.roughness = 0.32;
    mat.metalness = 0.08;
  } else if (/blade|dagger|bow|guard|headgear|chest_plate|shoulder/.test(key)) {
    mat.metalness = Math.max(mat.metalness || 0, 0.48);
    mat.roughness = Math.min(mat.roughness ?? 1, 0.42);
  } else if (/boot|leg|torso|arm|hand|waist|neck|head|cape/.test(key)) {
    mat.metalness = Math.min(mat.metalness || 0, 0.22);
    mat.roughness = Math.max(mat.roughness ?? 0.8, 0.68);
  } else {
    mat.metalness = Math.max(mat.metalness || 0, 0.2);
    mat.roughness = 0.55;
  }
  return mat;
}

function buildTemplate(scene, heroId, prefix) {
  const raw = [];
  scene.traverse((object) => {
    if (!object.isMesh || !object.name.startsWith(`${prefix}_`)) return;
    const key = partKey(object.name);
    if (!key || key === 'display_base') return;
    const geometry = object.geometry.clone();
    geometry.applyMatrix4(object.matrixWorld);
    geometry.computeBoundingBox();
    raw.push({ key, geometry, sourceMaterial: object.material });
  });
  if (!raw.length) return null;

  const torso = raw.find((part) => part.key === 'torso') || raw[0];
  const bounds = new THREE.Box3();
  for (const part of raw) bounds.union(part.geometry.boundingBox);
  const torsoCenter = new THREE.Vector3();
  torso.geometry.boundingBox.getCenter(torsoCenter);
  const centerX = torsoCenter.x;
  const groundY = bounds.min.y;
  const centerZ = torsoCenter.z;
  const offset = new THREE.Vector3(-centerX, -groundY, -centerZ);

  const relBox = new Map();
  for (const part of raw) {
    const box = part.geometry.boundingBox.clone();
    box.translate(offset);
    relBox.set(part, box);
  }
  const boxFor = (keys) => {
    const box = new THREE.Box3();
    let found = false;
    for (const part of raw) {
      if (!keys.includes(part.key)) continue;
      box.union(relBox.get(part));
      found = true;
    }
    return found ? box : null;
  };
  const centerOf = (box) => {
    const v = new THREE.Vector3();
    box.getCenter(v);
    return v;
  };

  const torsoBox = boxFor(['waist', 'torso']);
  const headBox = boxFor(['head', 'headgear', 'left_eye', 'right_eye']) || torsoBox;
  const armLBox = boxFor(['left_arm']) || boxFor(['left_shoulder']);
  const armRBox = boxFor(['right_arm']) || boxFor(['right_shoulder']);
  const legLBox = boxFor(['left_leg']);
  const legRBox = boxFor(['right_leg']);
  const handRBox = boxFor(['right_hand']);
  const capeBox = boxFor(['back_cape']);

  const pivots = {
    torso: new THREE.Vector3(0, torsoBox ? centerOf(torsoBox).y : 0.9, 0),
    head: new THREE.Vector3(0, headBox.min.y, 0),
    armL: armLBox
      ? new THREE.Vector3(centerOf(armLBox).x, armLBox.max.y + 0.03, centerOf(armLBox).z)
      : new THREE.Vector3(-0.48, 1.45, 0),
    armR: armRBox
      ? new THREE.Vector3(centerOf(armRBox).x, armRBox.max.y + 0.03, centerOf(armRBox).z)
      : new THREE.Vector3(0.48, 1.45, 0),
    legL: legLBox
      ? new THREE.Vector3(centerOf(legLBox).x, legLBox.max.y + 0.02, centerOf(legLBox).z)
      : new THREE.Vector3(-0.16, 0.86, 0),
    legR: legRBox
      ? new THREE.Vector3(centerOf(legRBox).x, legRBox.max.y + 0.02, centerOf(legRBox).z)
      : new THREE.Vector3(0.16, 0.86, 0),
    cape: capeBox
      ? new THREE.Vector3(0, capeBox.max.y, centerOf(capeBox).z)
      : new THREE.Vector3(0, 1.29, -0.24),
  };
  const handPivot = handRBox
    ? centerOf(handRBox)
    : new THREE.Vector3(pivots.armR.x, pivots.armR.y - 0.55, pivots.armR.z);

  const bodyHeight = Math.max(0.4, headBox.max.y);
  const scale = MODEL_TARGET_HEIGHT / bodyHeight;

  let bodyTop = bodyHeight;
  let weaponTop = -Infinity;
  for (const part of raw) {
    const box = relBox.get(part);
    if (isWeapon(part.key)) {
      weaponTop = Math.max(weaponTop, handPivot.y + (box.max.y - handPivot.y) * WEAPON_SCALE);
    } else {
      bodyTop = Math.max(bodyTop, box.max.y);
    }
  }
  const topHeight = Math.max(bodyTop, weaponTop) * scale;

  const parts = [];
  for (const part of raw) {
    const group = groupFor(part.key);
    if (!group) {
      part.geometry.dispose();
      continue;
    }
    const weapon = isWeapon(part.key);
    const pivot = weapon ? handPivot : pivots[group];
    part.geometry.translate(offset.x, offset.y, offset.z);
    part.geometry.translate(-pivot.x, -pivot.y, -pivot.z);
    const material = tuneMaterial(part.sourceMaterial, part.key);
    parts.push({ key: part.key, group, geometry: part.geometry, material, weapon });
  }

  const accentPart = parts.find((part) => part.key === 'left_eye')
    || parts.find((part) => part.key === 'staff_orb')
    || parts.find((part) => part.key.includes('blade'));
  const accentMat = accentPart?.material || null;
  if (accentMat) {
    accentMat.emissive = new THREE.Color(accentMat.color);
    accentMat.emissiveIntensity = 1.25;
    if (accentPart.key.includes('eye')) {
      for (const part of parts.filter((p) => p.key.includes('eye') && p.material !== accentMat)) {
        part.material.dispose();
        part.material = accentMat;
      }
    }
  }
  const materials = [...new Set(parts.map((part) => part.material))];
  const glowMaterials = [...new Set(
    parts
      .filter((part) => part.key.includes('eye') || part.key === 'staff_orb')
      .map((part) => part.material),
  )];
  for (const mat of glowMaterials) {
    mat.userData.baseEmissiveIntensity = mat.emissiveIntensity ?? 1.25;
  }

  const returnValue = {
    heroId,
    parts,
    materials,
    glowMaterials,
    accentMat,
    scale,
    bodyHeight: bodyHeight * scale,
    topHeight,
    create() {
      const root = new THREE.Group();
      root.scale.setScalar(scale);

      const torsoGroup = new THREE.Group();
      torsoGroup.position.copy(pivots.torso);
      root.add(torsoGroup);

      const head = new THREE.Group();
      head.position.set(pivots.head.x - pivots.torso.x, pivots.head.y - pivots.torso.y, pivots.head.z - pivots.torso.z);
      torsoGroup.add(head);

      const armL = new THREE.Group();
      armL.position.set(pivots.armL.x - pivots.torso.x, pivots.armL.y - pivots.torso.y, pivots.armL.z - pivots.torso.z);
      torsoGroup.add(armL);

      const armR = new THREE.Group();
      armR.position.set(pivots.armR.x - pivots.torso.x, pivots.armR.y - pivots.torso.y, pivots.armR.z - pivots.torso.z);
      torsoGroup.add(armR);

      const legL = new THREE.Group();
      legL.position.copy(pivots.legL);
      root.add(legL);

      const legR = new THREE.Group();
      legR.position.copy(pivots.legR);
      root.add(legR);

      const cape = new THREE.Group();
      cape.position.copy(pivots.cape);
      cape.rotation.x = 0.08;
      root.add(cape);

      const weapon = new THREE.Group();
      weapon.position.set(handPivot.x - pivots.armR.x, handPivot.y - pivots.armR.y, handPivot.z - pivots.armR.z);
      weapon.scale.setScalar(WEAPON_SCALE);
      armR.add(weapon);

      const groups = { torso: torsoGroup, head, armL, armR, legL, legR, cape };
      for (const part of parts) {
        const mesh = new THREE.Mesh(part.geometry, part.material);
        mesh.name = `${heroId}_${part.key}`;
        mesh.castShadow = !part.key.includes('eye');
        mesh.receiveShadow = false;
        (part.weapon ? weapon : groups[part.group]).add(mesh);
      }

      return {
        root, headGroup: head, torsoGroup, armL, armR, legL, legR, cape,
        weapon, accentMat, materials, glowMaterials,
      };
    },
  };
  return returnValue;
}

export async function loadHeroModelPack() {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(MODEL_URL);
  gltf.scene.updateMatrixWorld(true);
  const models = new Map();
  for (const [heroId, prefix] of Object.entries(HERO_MODEL_MAP)) {
    const template = buildTemplate(gltf.scene, heroId, prefix);
    if (template) models.set(heroId, template);
  }
  gltf.scene.traverse((object) => {
    if (object.isMesh) {
      object.geometry.dispose();
      const mats = Array.isArray(object.material) ? object.material : [object.material];
      for (const mat of mats) mat.dispose();
    }
  });
  return models;
}

export const MAP_BOUNDS = { minX: -98, maxX: 98, minZ: -84, maxZ: 84 };

const topPath = [
  [-84, 0], [-72, -26], [-50, -52], [-20, -68], [0, -73], [20, -68], [50, -52], [72, -26], [84, 0],
];

const midPath = [
  [-84, 0], [-58, 0], [-30, 0], [0, 0], [30, 0], [58, 0], [84, 0],
];

const mirrorZ = (path) => path.map(([x, z]) => [x, -z]);

export const LANES = {
  top: { id: 'top', name: 'Ashen Reach', path: topPath },
  mid: { id: 'mid', name: 'Heartway', path: midPath },
  bottom: { id: 'bottom', name: 'Verdant Run', path: mirrorZ(topPath) },
};

export const LANE_ORDER = ['top', 'mid', 'bottom'];

export const FOUNTAINS = {
  blue: { x: -91, z: 0, radius: 15 },
  red: { x: 91, z: 0, radius: 15 },
};

export const SPAWN_SLOTS = {
  blue: [
    { x: -82, z: 0 }, { x: -84, z: -6 }, { x: -84, z: 6 }, { x: -79, z: -4 }, { x: -79, z: 4 },
  ],
  red: [
    { x: 82, z: 0 }, { x: 84, z: -6 }, { x: 84, z: 6 }, { x: 79, z: -4 }, { x: 79, z: 4 },
  ],
};

const BLUE_TOWERS = [
  { id: 'blue-top-1', team: 'blue', lane: 'top', tier: 1, x: -53, z: -51 },
  { id: 'blue-top-2', team: 'blue', lane: 'top', tier: 2, x: -23, z: -66 },
  { id: 'blue-mid-1', team: 'blue', lane: 'mid', tier: 1, x: -38, z: 0 },
  { id: 'blue-mid-2', team: 'blue', lane: 'mid', tier: 2, x: -14, z: 0 },
  { id: 'blue-bot-1', team: 'blue', lane: 'bottom', tier: 1, x: -53, z: 51 },
  { id: 'blue-bot-2', team: 'blue', lane: 'bottom', tier: 2, x: -23, z: 66 },
  { id: 'blue-guard-1', team: 'blue', lane: 'base', tier: 3, x: -79, z: -17 },
  { id: 'blue-guard-2', team: 'blue', lane: 'base', tier: 3, x: -79, z: 17 },
];

const RED_TOWERS = BLUE_TOWERS.map((t) => ({
  ...t,
  id: t.id.replace('blue', 'red'),
  team: 'red',
  x: -t.x,
}));

export const TOWERS = [...BLUE_TOWERS, ...RED_TOWERS];

export const CORES = {
  blue: { id: 'blue-core', team: 'blue', x: -91, z: 0, hp: 6800, radius: 6.4 },
  red: { id: 'red-core', team: 'red', x: 91, z: 0, hp: 6800, radius: 6.4 },
};

const blueCamps = [
  { id: 'blue-ember', name: 'Emberfang', kind: 'buff', buff: 'ember', x: -54, z: -24, radius: 2.1 },
  { id: 'blue-azure', name: 'Azuremaw', kind: 'buff', buff: 'azure', x: -54, z: 24, radius: 2.1 },
  { id: 'blue-stone-n', name: 'Moss Golem', kind: 'stone', x: -32, z: -37, radius: 1.9 },
  { id: 'blue-stone-s', name: 'Moss Golem', kind: 'stone', x: -32, z: 37, radius: 1.9 },
  { id: 'blue-wisp-n', name: 'Glimmer Wisp', kind: 'stone', x: -63, z: -34, radius: 1.5 },
  { id: 'blue-wisp-s', name: 'Glimmer Wisp', kind: 'stone', x: -63, z: 34, radius: 1.5 },
];

const redCamps = blueCamps.map((c) => ({
  ...c,
  id: c.id.replace('blue', 'red'),
  x: -c.x,
}));

export const CAMPS = [
  ...blueCamps,
  ...redCamps,
  { id: 'river-turtle', name: 'Ancient Turtle', kind: 'boss', boss: 'turtle', x: 0, z: 45, radius: 2.8 },
  { id: 'river-drake', name: 'Storm Drake', kind: 'boss', boss: 'drake', x: 0, z: -45, radius: 2.8 },
];

// Solid rock formations scattered through the jungle. Mirrored across both axes
// so the map stays symmetric. Kept clear of lanes, camps, towers and bushes.
export const OBSTACLES = (() => {
  const patterns = [
    { x: 42, z: 42, r: 2.2 },
    { x: 58, z: 16, r: 1.8 },
    { x: 20, z: 28, r: 1.6 },
    { x: 66, z: 44, r: 2.0 },
  ];
  const out = [];
  for (const p of patterns) {
    for (const sx of [1, -1]) {
      for (const sz of [1, -1]) {
        out.push({ id: `rock-${out.length}`, x: p.x * sx, z: p.z * sz, r: p.r });
      }
    }
  }
  return out;
})();

export const BUSHES = [
  { x: -40, z: -30, r: 7 }, { x: 40, z: 30, r: 7 },
  { x: -30, z: 48, r: 6.5 }, { x: 30, z: -48, r: 6.5 },
  { x: -8, z: 24, r: 6 }, { x: 8, z: -24, r: 6 },
  { x: 48, z: -34, r: 6 }, { x: -48, z: 34, r: 6 },
  { x: 72, z: 60, r: 7 }, { x: -72, z: -60, r: 7 },
  { x: -12, z: -48, r: 5.5 }, { x: 12, z: 48, r: 5.5 },
  { x: -66, z: 12, r: 6 }, { x: 66, z: -12, r: 6 },
];

export const RIVER = { x: 0, width: 22, minZ: -84, maxZ: 84 };

export const BUFF_INFO = {
  ember: { name: 'Ember Blessing', desc: '+18% attack; basic attacks scorch for bonus damage.', color: 0xff7a3d, duration: 70, attackPct: 0.18 },
  azure: { name: 'Azure Blessing', desc: '+20% cooldown speed and mana regen.', color: 0x54b8ff, duration: 70, cdr: 0.2, manaRegen: 6 },
  turtle: { name: 'Turtle Ward', desc: 'Team gains gold and 8% damage reduction.', color: 0x74ffb0, duration: 60, damageReduction: 0.08 },
  drake: { name: 'Drake Fury', desc: 'Team gains attack power and movement speed.', color: 0xc98cff, duration: 60, attackPct: 0.12, speedPct: 0.08 },
};

export function lanePathFor(team, laneId) {
  const path = LANES[laneId].path;
  return team === 'blue' ? path : [...path].reverse();
}

export function mirrorPath(path) {
  return path.map(([x, z]) => [-x, -z]);
}

export function teamSpawn(team) {
  return team === 'blue' ? { x: -84, z: 0 } : { x: 84, z: 0 };
}

export function fountainFor(team) {
  return FOUNTAINS[team];
}

export const TEAM = Object.freeze({ BLUE: 'blue', RED: 'red' });

export const TEAM_META = {
  blue: { name: 'Aegis Vanguard', color: 0x4fc3ff, css: '#4fc3ff', dark: '#0a3150' },
  red: { name: 'Crimson Pact', color: 0xff5d6c, css: '#ff5d6c', dark: '#4a0f1c' },
};

export const MATCH = Object.freeze({
  tickRate: 60,
  maxDt: 0.05,
  startingGold: 1000,
  passiveGoldPerSec: 2.4,
  passiveXpPerSec: 1.6,
  firstWaveAt: 4,
  waveInterval: 27,
  waveMelee: 3,
  waveRanged: 1,
  siegeEvery: 3,
  maxLevel: 15,
  heroRespawnBase: 5,
  heroRespawnPerLevel: 1.25,
  fountainRadius: 15,
  shopRadius: 20,
  recallTime: 3.5,
  assistWindow: 9,
  nexusSurgeAt: 1200,
  nexusSurgeDrain: 0.003,
});

export const ECONOMY = Object.freeze({
  meleeMinionGold: 34,
  rangedMinionGold: 48,
  siegeMinionGold: 62,
  meleeMinionXp: 32,
  rangedMinionXp: 44,
  siegeMinionXp: 58,
  towerGold: 165,
  towerXp: 130,
  heroKillGold: 280,
  heroKillXp: 190,
  assistGold: 120,
  assistXp: 110,
  monsterXp: 90,
  monsterGold: 80,
  bossXp: 260,
  bossGold: 260,
  passiveXpRadius: 16,
});

export const CLASSES = Object.freeze({
  Tank: { color: '#7ed6a7', icon: 'shield' },
  Fighter: { color: '#f0a85a', icon: 'sword' },
  Assassin: { color: '#d67ef0', icon: 'fang' },
  Mage: { color: '#6fb4ff', icon: 'star' },
  Marksman: { color: '#ffd166', icon: 'bow' },
  Support: { color: '#8ef0d0', icon: 'heal' },
});

export const DIFFICULTY = Object.freeze({
  easy: { label: 'Squire', reaction: 0.65, abilityChance: 0.38, retreatHp: 0.36, aimError: 0.28, aggression: 0.68, vision: 15 },
  normal: { label: 'Knight', reaction: 0.32, abilityChance: 0.66, retreatHp: 0.28, aimError: 0.13, aggression: 1, vision: 18 },
  hard: { label: 'Warlord', reaction: 0.15, abilityChance: 0.92, retreatHp: 0.22, aimError: 0.045, aggression: 1.18, vision: 21 },
});

export const XP_TABLE = Array.from({ length: MATCH.maxLevel }, (_, i) => 110 + i * 68);

export function xpForLevel(level) {
  if (level >= MATCH.maxLevel) return Infinity;
  return XP_TABLE[Math.max(0, level - 1)];
}

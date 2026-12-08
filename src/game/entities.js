import { HERO_BY_ID } from '../data/heroes.js';
import { getStats, updateHeroMax } from './stats.js';

let nextId = 1;
export function makeId(prefix = 'u') { return `${prefix}${nextId++}`; }
export function resetIds() { nextId = 1; }

export class Hero {
  constructor({ team, heroId, index, isPlayer = false, name }) {
    const data = HERO_BY_ID[heroId];
    this.id = makeId('h');
    this.kind = 'hero';
    this.team = team;
    this.heroId = heroId;
    this.data = data;
    this.name = name || data.name;
    this.title = data.title;
    this.cls = data.cls;
    this.index = index;
    this.isPlayer = isPlayer;
    this.pos = { x: 0, z: 0 };
    this.spawnPoint = { x: 0, z: 0 };
    this.radius = 1.15;
    this.facing = team === 'blue' ? 0 : Math.PI;
    this.alive = true;
    this.level = 1;
    this.xp = 0;
    this.gold = 0;
    this.goldEarned = 0;
    this.items = [];
    this.buffs = [];
    this.shields = [];
    this.cooldowns = [0, 0, 0, 0];
    this.attackCd = 0;
    this.autoAttack = true;
    this.attackTargetId = null;
    this.forcedTargetId = null;
    this.forcedTargetUntil = 0;
    this.moveIntent = { x: 0, z: 0 };
    this.moveTarget = null;
    this.inputLocked = false;
    this.kills = 0;
    this.deaths = 0;
    this.assists = 0;
    this.cs = 0;
    this.heroDamage = 0;
    this.damageTaken = 0;
    this.largestMultiKill = 0;
    this.multiKill = { count: 0, time: -99 };
    this.streak = 0;
    this.respawnTimer = 0;
    this.recallTimer = 0;
    this.recallBase = 0;
    this.damageHistory = {};
    this.lastDamagedAt = -99;
    this.lastDamageDealtAt = -99;
    this.cc = { type: null, until: 0 };
    this.slow = { amount: 0, until: 0 };
    this.silenceUntil = 0;
    this.passiveState = {};
    this.inBush = false;
    this.revealUntil = 0;
    this.dash = null;
    this.castLock = 0;
    this.stats = {};
    this.maxHp = 1;
    this.maxMana = 1;
    this.hp = 1;
    this.mana = 1;
    this.lane = data.lane || 'mid';
    this.role = 'player';
    this.ai = null;
    this.lastInputAt = 0;
    this.deathAt = 0;
    this.respawnAt = 0;
    this.buyQueue = [];
    updateHeroMax(this);
    this.hp = data.base.hp;
    this.mana = data.base.mana;
  }

  hasBuff(id) { return this.buffs.some((b) => b.id === id); }
  isStunned(now) { return this.cc.until > now && (this.cc.type === 'stun'); }
  isRooted(now) { return this.cc.until > now && (this.cc.type === 'stun' || this.cc.type === 'root'); }
  isSilenced(now) { return this.silenceUntil > now; }
  slowFactor(now) { return this.slow.until > now ? 1 - this.slow.amount : 1; }
  getStats() { return this.stats; }
}

export class Minion {
  constructor({ team, lane, type, wave, path }) {
    const siege = type === 'siege';
    const ranged = type === 'ranged';
    this.id = makeId(siege ? 'ms' : ranged ? 'mr' : 'mm');
    this.kind = 'minion';
    this.team = team;
    this.lane = lane;
    this.type = type;
    this.pos = { x: path[0][0], z: path[0][1] };
    this.radius = siege ? 0.92 : ranged ? 0.62 : 0.74;
    this.path = path;
    this.pathIndex = 1;
    this.alive = true;
    this.facing = 0;
    this.attackCd = 0;
    this.targetId = null;
    this.aggroTargetId = null;
    this.aggroUntil = 0;
    this.cc = { type: null, until: 0 };
    this.slow = { amount: 0, until: 0 };
    this.silenceUntil = 0;
    this.buffs = [];
    this.shields = [];
    this.legL = null;
    this.legR = null;
    this.maxHp = (siege ? 620 : ranged ? 300 : 430) + wave * (siege ? 36 : ranged ? 16 : 22);
    this.hp = this.maxHp;
    this.attack = (siege ? 48 : ranged ? 34 : 29) + wave * 2.1;
    this.armor = siege ? 22 : ranged ? 6 : 14;
    this.mr = siege ? 18 : ranged ? 4 : 10;
    this.range = siege ? 6.6 : ranged ? 5.4 : 1.7;
    this.speed = siege ? 2.9 : ranged ? 3.15 : 3.35;
    this.attackSpeed = siege ? 0.58 : ranged ? 0.72 : 0.9;
    this.structureMultiplier = siege ? 1.8 : 1;
    this.wave = wave;
    this.damageHistory = {};
    this.lastDamagedAt = -99;
    this.spawnAt = 0;
  }
  isStunned(now) { return this.cc.until > now && this.cc.type === 'stun'; }
  isRooted(now) { return this.cc.until > now && (this.cc.type === 'stun' || this.cc.type === 'root'); }
  isSilenced(now) { return this.silenceUntil > now; }
  slowFactor(now) { return this.slow.until > now ? 1 - this.slow.amount : 1; }
}

export class Tower {
  constructor({ id, team, lane, tier, x, z }) {
    const statsByTier = {
      1: { hp: 2600, attack: 105, range: 10.8, armor: 32, mr: 28 },
      2: { hp: 3150, attack: 128, range: 11.2, armor: 40, mr: 32 },
      3: { hp: 3700, attack: 150, range: 11.5, armor: 48, mr: 36 },
    };
    const st = statsByTier[tier];
    this.id = id;
    this.kind = 'tower';
    this.team = team;
    this.lane = lane;
    this.tier = tier;
    this.pos = { x, z };
    this.radius = tier === 3 ? 2.7 : 2.5;
    this.alive = true;
    this.maxHp = st.hp;
    this.hp = st.hp;
    this.attack = st.attack;
    this.range = st.range;
    this.armor = st.armor;
    this.mr = st.mr;
    this.attackSpeed = 0.95;
    this.attackCd = 0;
    this.targetId = null;
    this.aggroTargetId = null;
    this.aggroUntil = 0;
    this.protected = false;
    this.cc = { type: null, until: 0 };
    this.slow = { amount: 0, until: 0 };
    this.buffs = [];
    this.shields = [];
    this.damageHistory = {};
    this.lastDamagedAt = -99;
  }
}

export class Core {
  constructor({ id, team, x, z, hp }) {
    this.id = id;
    this.kind = 'core';
    this.team = team;
    this.lane = 'base';
    this.pos = { x, z };
    this.radius = 5.6;
    this.alive = true;
    this.maxHp = hp;
    this.hp = hp;
    this.attack = 155;
    this.range = 11.8;
    this.armor = 44;
    this.mr = 40;
    this.attackSpeed = 0.72;
    this.attackCd = 0;
    this.targetId = null;
    this.cc = { type: null, until: 0 };
    this.slow = { amount: 0, until: 0 };
    this.buffs = [];
    this.shields = [];
    this.damageHistory = {};
    this.lastDamagedAt = -99;
  }
}

export class Monster {
  constructor({ id, name, kind, buff, boss, x, z, radius }) {
    this.id = id;
    this.kind = 'monster';
    this.team = 'neutral';
    this.name = name;
    this.campKind = kind;
    this.buff = buff || null;
    this.boss = boss || null;
    this.pos = { x, z };
    this.home = { x, z };
    this.spawnPos = { x, z };
    this.radius = radius;
    this.alive = true;
    this.maxHp = boss ? 5200 : kind === 'buff' ? 1050 : 680;
    this.hp = this.maxHp;
    this.attack = boss ? 120 : kind === 'buff' ? 52 : 40;
    this.range = boss ? 3 : 1.9;
    this.speed = boss ? 2.4 : 2.0;
    this.armor = boss ? 45 : 18;
    this.mr = boss ? 45 : 16;
    this.attackCd = 0;
    this.attackSpeed = boss ? 0.62 : 0.8;
    this.targetId = null;
    this.aggroId = null;
    this.leash = boss ? 12 : 9;
    this.cc = { type: null, until: 0 };
    this.slow = { amount: 0, until: 0 };
    this.silenceUntil = 0;
    this.buffs = [];
    this.shields = [];
    this.damageHistory = {};
    this.lastDamagedAt = -99;
    this.respawnTimer = 0;
    this.respawnDuration = boss ? 100 : 70;
    this.isBoss = !!boss;
    this.facing = 0;
  }
  isStunned(now) { return this.cc.until > now && this.cc.type === 'stun'; }
  isRooted(now) { return this.cc.until > now && (this.cc.type === 'stun' || this.cc.type === 'root'); }
  isSilenced(now) { return this.silenceUntil > now; }
  slowFactor(now) { return this.slow.until > now ? 1 - this.slow.amount : 1; }
}

export function livingUnits(match) {
  return [...match.heroes, ...match.minions, ...match.towers.filter((t) => t.alive), ...match.monsters.filter((m) => m.alive), ...match.cores.filter((c) => c.alive)];
}

export function isValidEnemy(a, b) {
  if (!a || !b) return false;
  if (!b.alive) return false;
  if (a.team === 'neutral') return b.team !== 'neutral';
  if (b.team === 'neutral') return a.team !== 'neutral';
  return a.team !== b.team;
}

export function xpLevelUp(hero, amount, match) {
  hero.xp += amount;
  let leveled = false;
  while (hero.level < 15) {
    const need = 110 + (hero.level - 1) * 68;
    if (hero.xp < need) break;
    hero.xp -= need;
    hero.level += 1;
    leveled = true;
    const oldMax = hero.maxHp;
    updateHeroMax(hero);
    hero.hp = Math.min(hero.maxHp, hero.hp + (hero.maxHp - oldMax) + hero.maxHp * 0.12);
    hero.mana = Math.min(hero.maxMana, hero.mana + hero.maxMana * 0.15);
    match.events.emit('heroLevelUp', { heroId: hero.id, level: hero.level });
  }
  if (leveled) match.events.emit('levelUp', { heroId: hero.id, level: hero.level, team: hero.team });
}

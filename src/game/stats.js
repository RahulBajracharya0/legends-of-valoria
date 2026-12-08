import { MATCH } from '../data/constants.js';
import { HERO_BY_ID } from '../data/heroes.js';
import { passiveStatBonus } from './passives.js';

export function abilityRankFor(hero, idx) {
  const ability = HERO_BY_ID[hero.heroId].abilities[idx];
  if (!ability) return 0;
  if (ability.ultimate) {
    if (hero.level < 4) return 0;
    return Math.min(3, 1 + Math.floor((hero.level - 4) / 4));
  }
  return Math.min(5, 1 + Math.floor((hero.level - 1) / 3));
}

export function getStats(hero) {
  const data = HERO_BY_ID[hero.heroId];
  const lv = hero.level - 1;
  const b = data.base;
  const g = data.growth;
  const s = {
    maxHp: b.hp + (g.hp || 0) * lv,
    hpRegen: b.hpRegen + (g.hpRegen || 0) * lv,
    maxMana: b.mana + (g.mana || 0) * lv,
    manaRegen: b.manaRegen + (g.manaRegen || 0) * lv,
    attack: b.attack + (g.attack || 0) * lv,
    magic: b.magic + (g.magic || 0) * lv,
    armor: b.armor + (g.armor || 0) * lv,
    mr: b.mr + (g.mr || 0) * lv,
    speed: b.speed + (g.speed || 0) * lv,
    range: b.range,
    attackSpeed: b.attackSpeed + (g.attackSpeed || 0) * lv,
    lifesteal: 0,
    cdr: 0,
  };

  const addPct = { attack: 0, magic: 0, speed: 0, attackSpeed: 0, cdr: 0, hp: 0 };
  for (const item of hero.items) {
    const st = item.stats || {};
    s.maxHp += st.hp || 0;
    s.maxMana += st.mana || 0;
    s.attack += st.attack || 0;
    s.magic += st.magic || 0;
    s.armor += st.armor || 0;
    s.mr += st.mr || 0;
    s.speed += st.speed || 0;
    s.hpRegen += st.hpRegen || 0;
    s.manaRegen += st.manaRegen || 0;
    s.lifesteal += st.lifesteal || 0;
    addPct.attackSpeed += st.attackSpeed || 0;
    addPct.cdr += st.cdr || 0;
  }

  for (const buff of hero.buffs) {
    if (buff.attackPct) addPct.attack += buff.attackPct;
    if (buff.magicPct) addPct.magic += buff.magicPct;
    if (buff.speedPct) addPct.speed += buff.speedPct;
    if (buff.attackSpeedPct) addPct.attackSpeed += buff.attackSpeedPct;
    if (buff.cdr) addPct.cdr += buff.cdr;
    if (buff.manaRegen) s.manaRegen += buff.manaRegen;
    if (buff.armor) s.armor += buff.armor;
    if (buff.mr) s.mr += buff.mr;
  }

  const passive = passiveStatBonus(hero);
  if (passive?.attackSpeedPct) addPct.attackSpeed += passive.attackSpeedPct;

  s.attack *= 1 + addPct.attack;
  s.magic *= 1 + addPct.magic;
  s.speed *= 1 + addPct.speed;
  s.attackSpeed *= 1 + addPct.attackSpeed;
  s.cdr = Math.min(0.4, addPct.cdr);
  s.maxHp *= 1 + addPct.hp;
  s.attackSpeed = Math.min(2.5, s.attackSpeed);
  s.speed = Math.min(12.5, s.speed);
  return s;
}

export function updateHeroMax(hero) {
  const stats = getStats(hero);
  const oldMaxHp = hero.maxHp || stats.maxHp;
  const oldMaxMana = hero.maxMana || stats.maxMana;
  hero.stats = stats;
  hero.maxHp = stats.maxHp;
  hero.maxMana = stats.maxMana;
  if (hero.hp > hero.maxHp) hero.hp = hero.maxHp;
  if (hero.mana > hero.maxMana) hero.mana = hero.maxMana;
  if (stats.maxHp > oldMaxHp && hero.alive) hero.hp += stats.maxHp - oldMaxHp;
  if (stats.maxMana > oldMaxMana) hero.mana += stats.maxMana - oldMaxMana;
}

export function xpNeeded(level) {
  const clamped = Math.max(1, Math.min(MATCH.maxLevel - 1, level));
  return 110 + (clamped - 1) * 68;
}

export function totalShield(unit) {
  const now = unit.shieldClock ?? 0;
  let sum = 0;
  for (const sh of unit.shields) if (sh.amount > 0 && sh.until > now) sum += sh.amount;
  return sum;
}

export function hasEmber(hero) {
  return hero.buffs.some((b) => b.id === 'ember');
}

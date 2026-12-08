import { HERO_BY_ID } from '../data/heroes.js';
import { abilityRankFor } from './stats.js';
import { applyCC, applyDamage, addBuff, addShield, cleanse, healUnit } from './combat.js';
import { clamp, dist } from '../core/util.js';

const STAT_KEY = { ad: 'attack', ap: 'magic', maxHp: 'maxHp' };

export const ABILITY_COLORS = {
  Tank: 0x7ed6a7, Fighter: 0xffb35c, Assassin: 0xc58cff, Mage: 0x75b7ff, Marksman: 0xffd166, Support: 0x8ef0d0,
};

function rankValue(ability, rank, key) {
  const arr = ability[key];
  if (arr == null) return 0;
  if (!Array.isArray(arr)) return arr;
  const i = Math.min(arr.length - 1, Math.max(0, rank - 1));
  return arr[i] ?? 0;
}

function scaledValue(ability, rank, stats, key, scaleKey) {
  let value = rankValue(ability, rank, key);
  if (ability[scaleKey] && ability.scalingStat) {
    value += ability[scaleKey] * (stats[STAT_KEY[ability.scalingStat]] || 0);
  }
  return value;
}

function damageOf(ability, rank, stats) {
  let value = rankValue(ability, rank, 'damage');
  if (ability.scaling) value += ability.scaling * (stats[STAT_KEY[ability.scalingStat]] || 0);
  return value;
}

function shieldOf(ability, rank, stats) {
  let value = rankValue(ability, rank, 'shield');
  if (ability.shieldPctMaxHp) value += stats.maxHp * ability.shieldPctMaxHp;
  if (ability.scaling && ability.shieldScales) value += ability.scaling * (stats[STAT_KEY[ability.scalingStat]] || 0);
  return value;
}

function healOf(ability, rank, stats) {
  let value = rankValue(ability, rank, 'heal');
  if (ability.healPctMaxHp) value += stats.maxHp * ability.healPctMaxHp;
  return value;
}

function forward(hero) {
  return { x: Math.sin(hero.facing), z: Math.cos(hero.facing) };
}

function aimDirection(hero, aim) {
  if (aim) {
    const dx = aim.x - hero.pos.x;
    const dz = aim.z - hero.pos.z;
    const l = Math.hypot(dx, dz);
    if (l > 0.4) return { x: dx / l, z: dz / l, length: l };
  }
  const f = forward(hero);
  return { x: f.x, z: f.z, length: 1 };
}

function clampAim(hero, aim, range, fallbackRange = range) {
  if (!aim) {
    const f = forward(hero);
    return { x: hero.pos.x + f.x * fallbackRange * 0.7, z: hero.pos.z + f.z * fallbackRange * 0.7 };
  }
  const dx = aim.x - hero.pos.x;
  const dz = aim.z - hero.pos.z;
  const l = Math.hypot(dx, dz);
  if (l <= 0.3) {
    const f = forward(hero);
    return { x: hero.pos.x + f.x * fallbackRange * 0.7, z: hero.pos.z + f.z * fallbackRange * 0.7 };
  }
  const k = Math.min(1, range / l);
  return { x: hero.pos.x + dx * k, z: hero.pos.z + dz * k };
}

export function isEnemy(a, b) {
  if (!a || !b) return false;
  if (a.team === 'neutral') return b.team !== 'neutral';
  if (b.team === 'neutral') return a.team !== 'neutral';
  return a.team !== b.team;
}

export function enemiesInRadius(match, team, x, z, radius, includeStructures = true) {
  const out = [];
  const r2 = radius * radius;
  for (const h of match.heroes) if (h.alive && isEnemy({ team }, h) && (h.pos.x - x) ** 2 + (h.pos.z - z) ** 2 <= r2) out.push(h);
  for (const m of match.minions) if (m.alive && isEnemy({ team }, m) && (m.pos.x - x) ** 2 + (m.pos.z - z) ** 2 <= r2) out.push(m);
  for (const m of match.monsters) if (m.alive && isEnemy({ team }, m) && (m.pos.x - x) ** 2 + (m.pos.z - z) ** 2 <= r2) out.push(m);
  if (includeStructures) {
    for (const t of match.towers) if (t.alive && (t.team !== team) && (t.pos.x - x) ** 2 + (t.pos.z - z) ** 2 <= (radius + t.radius) ** 2) out.push(t);
    for (const c of match.cores) if (c.alive && c.team !== team && (c.pos.x - x) ** 2 + (c.pos.z - z) ** 2 <= (radius + c.radius) ** 2) out.push(c);
  }
  return out;
}

export function alliesInRadius(match, hero, x, z, radius) {
  return match.heroes.filter((h) => h.alive && h.team === hero.team && Math.hypot(h.pos.x - x, h.pos.z - z) <= radius);
}

export function nearestEnemyHero(match, hero, range, opts = {}) {
  let best = null, bestD = range + 1;
  for (const h of match.heroes) {
    if (!h.alive || h.team === hero.team) continue;
    if (opts.excludeStealth && !match.isHeroVisibleTo(h, hero.team)) continue;
    const d = dist(hero.pos.x, hero.pos.z, h.pos.x, h.pos.z);
    if (d < bestD) { bestD = d; best = h; }
  }
  return best;
}

export function nearestAlly(match, hero, range, lowest = true) {
  let best = null, bestScore = Infinity;
  for (const h of match.heroes) {
    if (!h.alive || h.team !== hero.team) continue;
    const d = dist(hero.pos.x, hero.pos.z, h.pos.x, h.pos.z);
    if (d > range) continue;
    const score = lowest ? (h.hp / h.maxHp) * 100 + d * 0.01 : d;
    if (score < bestScore) { bestScore = score; best = h; }
  }
  return best;
}

function applyExecute(ability, rank, target, dmg) {
  if (!ability.executeBonus) return dmg;
  const missing = target.maxHp - target.hp;
  const cap = Array.isArray(ability.executeCap)
    ? (ability.executeCap[Math.min(ability.executeCap.length - 1, Math.max(0, rank - 1))] || 0)
    : (ability.executeCap || Infinity);
  return dmg + Math.min(cap, missing * ability.executeBonus);
}

function addAbilityBuff(match, hero, ability, rank) {
  const duration = ability.duration || 3;
  const buff = { id: `ability_${ability.name}_${hero.id}`, until: match.time + duration };
  let any = false;
  if (ability.attackPct) { buff.attackPct = ability.attackPct; any = true; }
  if (ability.speedPct) { buff.speedPct = ability.speedPct; any = true; }
  if (ability.attackSpeedPct) { buff.attackSpeedPct = ability.attackSpeedPct; any = true; }
  if (ability.stealth) { buff.stealth = true; any = true; }
  if (any) addBuff(match, hero, buff);
  if (ability.cleanse) cleanse(match, hero);
}

function spawnZone(match, hero, ability, rank, center, radius) {
  if (!ability.zone) return;
  const z = ability.zone;
  const zone = {
    id: `zone${match.nextId()}`,
    x: center.x, z: center.z, radius,
    team: hero.team, ownerId: hero.id, ownerName: hero.name,
    until: match.time + z.duration,
    nextTick: match.time + (z.tick || 0.5),
    tick: z.tick || 0.5,
    damage: z.damage ? rankValue({ damage: z.damage }, rank, 'damage') + (z.scaling || 0) * (hero.stats[STAT_KEY[ability.scalingStat]] || 0) : 0,
    damageType: z.damageType || ability.damageType || 'magic',
    slow: z.slow || 0,
    healAllies: z.healAllies ? rankValue({ healAllies: z.healAllies }, rank, 'healAllies') + (z.healPctMaxHp || 0) * hero.stats.maxHp : 0,
    healPctMaxHp: z.healPctMaxHp || 0,
    color: ABILITY_COLORS[hero.cls],
    abilityName: ability.name,
  };
  match.zones.push(zone);
  match.events.emit('zoneCreated', { zoneId: zone.id, x: zone.x, z: zone.z, radius: zone.radius, team: zone.team, color: zone.color, until: zone.until, kind: ability.name });
}

function applyAreaEffects(match, hero, ability, rank, center, radius, team, opts = {}) {
  const stats = hero.stats;
  let dmg = damageOf(ability, rank, stats);
  let totalDealt = 0;
  for (const target of enemiesInRadius(match, team, center.x, center.z, radius, opts.includeStructures === true)) {
    if (opts.excludeStructures && (target.kind === 'tower' || target.kind === 'core')) continue;
    let d = applyExecute(ability, rank, target, dmg);
    const res = applyDamage(match, hero, target, d, ability.damageType || 'magic', { lifesteal: false });
    if (res) totalDealt += res.total + res.shieldAbsorbed;
    if (ability.cc) applyCC(match, target, ability.cc);
  }
  if (dmg <= 0 && ability.cc) {
    for (const target of enemiesInRadius(match, team, center.x, center.z, radius, false)) applyCC(match, target, ability.cc);
  }
  if (ability.lifesteal && totalDealt > 0) healUnit(match, hero, hero, totalDealt * ability.lifesteal, { color: '#ff7d9c' });

  if (ability.healAllies) {
    const amount = rankValue(ability, rank, 'healAllies') + (ability.healPctMaxHp || 0) * stats.maxHp;
    for (const ally of alliesInRadius(match, hero, center.x, center.z, radius + 1)) healUnit(match, hero, ally, amount);
  }
  if (ability.shieldAllies) {
    const amount = rankValue(ability, rank, 'shieldAllies') + (ability.shieldPctMaxHp || 0) * stats.maxHp;
    for (const ally of alliesInRadius(match, hero, center.x, center.z, radius + 1)) addShield(match, ally, amount, ability.duration || 3, hero);
  }
  if (ability.zone) spawnZone(match, hero, ability, rank, center, radius);
  return totalDealt;
}

function applySelfEffects(match, hero, ability, rank, skipAllies = false) {
  const stats = hero.stats;
  const shield = shieldOf(ability, rank, stats);
  if (shield > 0) addShield(match, hero, shield, ability.duration || 3, hero);
  const heal = healOf(ability, rank, stats);
  if (heal > 0) healUnit(match, hero, hero, heal);
  if (ability.healAllies && !skipAllies) {
    const amount = rankValue(ability, rank, 'healAllies') + (ability.healPctMaxHp || 0) * stats.maxHp;
    for (const ally of alliesInRadius(match, hero, hero.pos.x, hero.pos.z, ability.radius || 8)) healUnit(match, hero, ally, amount);
  }
  if (ability.shieldAllies && !skipAllies) {
    const amount = rankValue(ability, rank, 'shieldAllies') + (ability.shieldPctMaxHp || 0) * stats.maxHp;
    for (const ally of alliesInRadius(match, hero, hero.pos.x, hero.pos.z, ability.radius || 7)) addShield(match, ally, amount, ability.duration || 3, hero);
  }
  addAbilityBuff(match, hero, ability, rank);
  if (ability.cc && ability.type === 'buff' && ability.radius) {
    for (const target of enemiesInRadius(match, hero.team, hero.pos.x, hero.pos.z, ability.radius, false)) applyCC(match, target, ability.cc);
  }
}

export function completeDash(match, hero, dash) {
  if (!dash) return;
  const ability = dash.ability;
  const rank = dash.rank;
  hero.pos.x = clamp(dash.to.x, -96, 96);
  hero.pos.z = clamp(dash.to.z, -82, 82);
  const center = { x: hero.pos.x, z: hero.pos.z };
  const total = applyAreaEffects(match, hero, ability, rank, center, dash.radius || 3, hero.team);
  applySelfEffects(match, hero, ability, rank);
  if (ability.zone) spawnZone(match, hero, ability, rank, center, dash.radius || 3);
  match.events.emit('dashEnd', { heroId: hero.id, x: hero.pos.x, z: hero.pos.z, color: ABILITY_COLORS[hero.cls], damage: total });
}

export function detonateArea(match, area) {
  if (area.done) return;
  area.done = true;
  const hero = match.heroById(area.ownerId);
  if (!hero || area.team === undefined) return;
  const fake = { ...hero, stats: hero.stats };
  const total = applyAreaEffects(match, fake, area.ability, area.rank, { x: area.x, z: area.z }, area.radius, area.team, { includeStructures: area.includeStructures });
  match.events.emit('explosion', {
    x: area.x, z: area.z, radius: area.radius, color: area.color,
    team: area.team, ultimate: area.ability.ultimate, damage: total, type: area.ability.type,
  });
}

export function castAbility(match, hero, index, aim = null) {
  if (!hero || !hero.alive || hero.dash) return false;
  if (match.phase !== 'playing') return false;
  if (hero.cc.type === 'stun' && hero.cc.until > match.time) return false;
  const ability = HERO_BY_ID[hero.heroId].abilities[index];
  if (!ability) return false;
  const rank = abilityRankFor(hero, index);
  if (rank <= 0) {
    if (hero.isPlayer) match.events.emit('abilityLocked', { index, name: ability.name, level: 4 });
    return false;
  }
  if (hero.cooldowns[index] > 0.01) return false;
  if (hero.mana < ability.mana) {
    if (hero.isPlayer) match.events.emit('notEnoughMana', { index, name: ability.name });
    return false;
  }

  if (ability.type === 'leap') {
    const target = nearestEnemyHero(match, hero, ability.range, { excludeStealth: true });
    if (!target) return false;
  }
  if (ability.type === 'targeted' && ability.targeting !== 'ally') {
    const target = nearestEnemyHero(match, hero, ability.range, { excludeStealth: true });
    if (!target) return false;
  }
  if (ability.type === 'targeted' && ability.targeting === 'ally') {
    const target = nearestAlly(match, hero, ability.range);
    if (!target) return false;
  }

  hero.mana -= ability.mana;
  const stats = hero.stats;
  const cd = ability.cooldown * (1 - (stats.cdr || 0));
  hero.cooldowns[index] = cd;
  hero.revealUntil = Math.max(hero.revealUntil, match.time + 1.3);
  hero.facing = aim && dist(hero.pos.x, hero.pos.z, aim.x, aim.z) > 0.5
    ? Math.atan2(aim.x - hero.pos.x, aim.z - hero.pos.z)
    : hero.facing;

  const color = ABILITY_COLORS[hero.cls];
  match.events.emit('abilityCast', {
    heroId: hero.id, heroName: hero.name, team: hero.team, index,
    name: ability.name, type: ability.type, ultimate: !!ability.ultimate, rank,
    x: hero.pos.x, z: hero.pos.z, aimX: aim?.x, aimZ: aim?.z, color,
  });

  const dir = aimDirection(hero, aim);
  const dmg = damageOf(ability, rank, stats);

  if (ability.type === 'skillshot') {
    const startX = hero.pos.x + dir.x * 0.9;
    const startZ = hero.pos.z + dir.z * 0.9;
    match.projectiles.push({
      id: `p${match.nextId()}`, kind: 'ability', team: hero.team, ownerId: hero.id,
      x: startX, z: startZ, dirX: dir.x, dirZ: dir.z,
      speed: ability.speed || 28, remaining: ability.range || 10, traveled: 0,
      radius: ability.radius || 0.9, damage: dmg, damageType: ability.damageType || 'magic',
      pierce: ability.pierce || 1, hitIds: new Set(), cc: ability.cc || null,
      lifesteal: ability.lifesteal || 0, color, abilityName: ability.name,
      beginX: hero.pos.x, beginZ: hero.pos.z,
    });
    match.events.emit('projectileAbility', { x: startX, z: startZ, dirX: dir.x, dirZ: dir.z, color, name: ability.name });
  } else if (ability.type === 'ground') {
    const point = clampAim(hero, aim, ability.range);
    match.areas.push({
      id: `a${match.nextId()}`, x: point.x, z: point.z, radius: ability.radius || 4,
      radiusStart: 0, delay: ability.delay || 0.5, remaining: ability.delay || 0.5,
      team: hero.team, ownerId: hero.id, ability, rank, color,
      includeStructures: false, done: false,
    });
    match.events.emit('telegraph', {
      x: point.x, z: point.z, radius: ability.radius || 4, delay: ability.delay || 0.5,
      color, team: hero.team, ultimate: !!ability.ultimate, abilityName: ability.name,
    });
  } else if (ability.type === 'self_aoe') {
    applyAreaEffects(match, hero, ability, rank, { x: hero.pos.x, z: hero.pos.z }, ability.radius || 6, hero.team);
    applySelfEffects(match, hero, ability, rank, true);
    match.events.emit('explosion', {
      x: hero.pos.x, z: hero.pos.z, radius: ability.radius || 6, color,
      team: hero.team, ultimate: !!ability.ultimate, type: 'self',
    });
  } else if (ability.type === 'beam') {
    const end = clampAim(hero, aim, ability.range || 14);
    const width = ability.width || 1.6;
    let total = 0;
    for (const target of match.allUnits()) {
      if (target === hero || !target.alive || !isEnemy(hero, target)) continue;
      if (target.kind === 'tower' || target.kind === 'core') continue;
      const t = closestPointOnSegment(target.pos.x, target.pos.z, hero.pos.x, hero.pos.z, end.x, end.z);
      if (Math.hypot(target.pos.x - t.x, target.pos.z - t.z) <= width + target.radius * 0.6) {
        let d = applyExecute(ability, rank, target, dmg);
        const res = applyDamage(match, hero, target, d, ability.damageType || 'physical', { lifesteal: false });
        if (res) total += res.total + res.shieldAbsorbed;
        if (ability.cc) applyCC(match, target, ability.cc);
      }
    }
    if (ability.lifesteal && total > 0) healUnit(match, hero, hero, total * ability.lifesteal);
    match.events.emit('beam', {
      x1: hero.pos.x, z1: hero.pos.z, x2: end.x, z2: end.z, width,
      color, team: hero.team, ultimate: !!ability.ultimate, name: ability.name,
    });
    applySelfEffects(match, hero, ability, rank);
  } else if (ability.type === 'dash') {
    const point = clampAim(hero, aim, ability.dashRange || 7);
    hero.dash = {
      from: { x: hero.pos.x, z: hero.pos.z },
      to: { x: hedgeX(point.x), z: hedgeZ(point.z) },
      t: 0, duration: 0.22, radius: ability.radius || 3, ability, rank, color,
    };
    hero.moveIntent = { x: 0, z: 0 };
    hero.moveTarget = null;
    match.events.emit('dashStart', {
      heroId: hero.id, x1: hero.pos.x, z1: hero.pos.z, x2: point.x, z2: point.z,
      color, duration: 0.22, ultimate: !!ability.ultimate,
    });
  } else if (ability.type === 'leap') {
    const target = nearestEnemyHero(match, hero, ability.range, { excludeStealth: true });
    if (!target) return false;
    hero.dash = {
      from: { x: hero.pos.x, z: hero.pos.z },
      to: { x: target.pos.x, z: target.pos.z },
      t: 0, duration: 0.3, radius: ability.radius || 3.4, ability, rank, color, leap: true,
    };
    hero.facing = Math.atan2(target.pos.x - hero.pos.x, target.pos.z - hero.pos.z);
    match.events.emit('leapStart', { heroId: hero.id, x1: hero.pos.x, z1: hero.pos.z, x2: target.pos.x, z2: target.pos.z, color });
  } else if (ability.type === 'blink') {
    const point = clampAim(hero, aim, ability.range || 9);
    hero.pos.x = clamp(point.x, -96, 96);
    hero.pos.z = clamp(point.z, -82, 82);
    const center = { x: hero.pos.x, z: hero.pos.z };
    applyAreaEffects(match, hero, ability, rank, center, ability.radius || 3, hero.team);
    applySelfEffects(match, hero, ability, rank);
    match.events.emit('blink', { heroId: hero.id, x1: hero.pos.x, z1: hero.pos.z, x: hero.pos.x, z: hero.pos.z, color });
    match.events.emit('explosion', { x: hero.pos.x, z: hero.pos.z, radius: ability.radius || 3, color, team: hero.team, type: 'blink' });
  } else if (ability.type === 'targeted') {
    if (ability.targeting === 'ally') {
      const target = nearestAlly(match, hero, ability.range);
      if (!target) return false;
      const heal = healOf(ability, rank, stats);
      if (heal > 0) healUnit(match, hero, target, heal);
      const shield = shieldOf(ability, rank, stats);
      if (shield > 0) addShield(match, target, shield, ability.duration || 3, hero);
      if (ability.speedPct) addBuff(match, target, { id: `gift_${hero.id}_${match.time}`, until: match.time + (ability.duration || 3), speedPct: ability.speedPct });
      match.events.emit('allyBuff', { heroId: target.id, targetName: target.name, x: target.pos.x, z: target.pos.z, color, name: ability.name });
    } else {
      let target = nearestEnemyHero(match, hero, ability.range, { excludeStealth: true });
      if (!target) return false;
      if (ability.targetLowest) {
        let best = target, bestRatio = target.hp / target.maxHp;
        for (const h of match.heroes) {
          if (!h.alive || h.team === hero.team) continue;
          if (dist(hero.pos.x, hero.pos.z, h.pos.x, h.pos.z) > ability.range) continue;
          if (!match.isHeroVisibleTo(h, hero.team)) continue;
          const r = h.hp / h.maxHp;
          if (r < bestRatio) { bestRatio = r; best = h; }
        }
        target = best;
      }
      const d = applyExecute(ability, rank, target, dmg);
      applyDamage(match, hero, target, d, ability.damageType || 'physical', { lifesteal: false });
      if (ability.cc) applyCC(match, target, ability.cc);
      if (ability.zone) spawnZone(match, hero, ability, rank, target.pos, ability.radius || 3);
      applySelfEffects(match, hero, ability, rank);
      match.events.emit('targetHit', { x: target.pos.x, z: target.pos.z, color, name: ability.name, ultimate: !!ability.ultimate });
    }
  } else if (ability.type === 'buff') {
    applySelfEffects(match, hero, ability, rank);
    match.events.emit('selfBuff', { heroId: hero.id, x: hero.pos.x, z: hero.pos.z, color, name: ability.name, ultimate: !!ability.ultimate });
  }
  return true;
}

function hedgeX(x) { return clamp(x, -96, 96); }
function hedgeZ(z) { return clamp(z, -82, 82); }

function closestPointOnSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  let t = l2 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return { x: ax + dx * t, z: az + dz * t };
}

import { PASSIVES } from '../data/passives.js';
import { dist } from '../core/util.js';

function stateFor(hero) {
  if (!hero.passiveState) hero.passiveState = {};
  return hero.passiveState;
}

function emitProc(match, hero, passive, extra = {}) {
  match.events.emit('passiveProc', {
    heroId: hero.id, heroName: hero.name, name: passive.name,
    x: hero.pos.x, z: hero.pos.z, team: hero.team, ...extra,
  });
}

function grantHeal(match, source, target, amount, color = '#7dffb0') {
  if (!target?.alive || amount <= 0) return 0;
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + amount);
  const healed = target.hp - before;
  if (healed > 0) {
    match.events.emit('heal', {
      sourceId: source?.id, targetId: target.id, amount: Math.round(healed),
      x: target.pos.x, z: target.pos.z, color,
    });
  }
  return healed;
}

function grantBuff(match, target, buff) {
  if (!target?.alive) return;
  const existing = target.buffs.find((b) => b.id === buff.id);
  if (existing) Object.assign(existing, buff, { until: Math.max(existing.until, buff.until) });
  else target.buffs.push({ ...buff });
  match.events.emit('buffApplied', { targetId: target.id, buffId: buff.id, x: target.pos.x, z: target.pos.z });
}

export function resetPassiveState(hero) {
  hero.passiveState = {};
  hero.silenceUntil = 0;
}

export function basicAttackMultiplier(match, hero, target) {
  if (!hero || hero.kind !== 'hero') return 1;
  const passive = PASSIVES[hero.heroId];
  if (!passive) return 1;
  const state = stateFor(hero);
  let multiplier = 1;

  if (hero.heroId === 'kael') {
    state.basicCount = (state.basicCount || 0) + 1;
    if (state.basicCount % passive.every === 0) {
      multiplier *= 1 + passive.bonus;
      emitProc(match, hero, passive, { targetId: target?.id, kind: 'empowered' });
    }
  }

  if (hero.heroId === 'brann' && state.momentumUntil > match.time) {
    state.momentumUntil = 0;
    multiplier *= 1 + passive.bonus;
    emitProc(match, hero, passive, { targetId: target?.id, kind: 'empowered' });
  }

  return multiplier;
}

export function outgoingMultiplier(match, source, target, opts = {}) {
  if (!source || source.kind !== 'hero' || !target) return 1;
  const passive = PASSIVES[source.heroId];
  if (!passive) return 1;
  const state = stateFor(source);
  let multiplier = 1;

  if (source.heroId === 'vex' && target.maxHp > 0 && target.hp / target.maxHp < passive.threshold) {
    multiplier *= 1 + passive.bonus;
  }

  if (source.heroId === 'flint') {
    const range = dist(source.pos.x, source.pos.z, target.pos.x, target.pos.z);
    if (range >= passive.minRange) multiplier *= 1 + passive.bonus;
  }

  if (source.heroId === 'seraphine' && opts.ability && state.empowered) {
    state.empowered = false;
    multiplier *= 1 + passive.bonus;
    emitProc(match, source, passive, { targetId: target.id, kind: 'empowered' });
  }

  return multiplier;
}

export function incomingMultiplier(match, target, source) {
  if (!target || target.kind !== 'hero') return 1;
  let multiplier = 1;

  const thorn = PASSIVES.thorn;
  if (target.heroId === 'thorn' && target.maxHp > 0 && target.hp / target.maxHp <= thorn.lowHp) {
    multiplier *= 1 - thorn.damageReduction;
  }

  for (const ally of match.heroes) {
    if (!ally.alive || ally.team !== target.team || ally.heroId !== 'aurelius') continue;
    const aura = PASSIVES.aurelius;
    if (dist(ally.pos.x, ally.pos.z, target.pos.x, target.pos.z) <= aura.radius) {
      multiplier *= 1 - aura.damageReduction;
    }
  }

  return multiplier;
}

export function onBasicAttackLaunch(match, hero, target) {
  return basicAttackMultiplier(match, hero, target);
}

export function onAbilityCast(match, hero, ability, rank) {
  if (!hero || hero.kind !== 'hero') return;
  const passive = PASSIVES[hero.heroId];
  if (!passive) return;
  const state = stateFor(hero);

  if (hero.heroId === 'ignis') {
    grantBuff(match, hero, {
      id: `passive_ignis_${hero.id}`, name: passive.name,
      until: match.time + passive.duration, speedPct: passive.speedPct,
    });
    emitProc(match, hero, passive, { kind: 'haste' });
  }

  if (hero.heroId === 'brann') {
    state.momentumUntil = match.time + passive.window;
  }

  if (hero.heroId === 'seraphine') {
    state.empowered = false;
    state.casts = (state.casts || 0) + 1;
    if (state.casts % passive.every === 0) {
      state.empowered = true;
      emitProc(match, hero, passive, { kind: 'charged', name: ability.name });
    }
  }
}

export function onDamageDealt(match, source, target, amount, opts = {}) {
  if (!source || source.kind !== 'hero' || !target || amount <= 0) return;
  const passive = PASSIVES[source.heroId];
  if (!passive) return;

  if (source.heroId === 'nyra' && opts.basic && source.maxHp > 0
    && source.hp / source.maxHp <= passive.threshold) {
    grantHeal(match, source, source, amount * passive.lifesteal, '#ff6b8a');
  }
}

export function onHealPassive(match, source, target, amount) {
  if (!source || source.kind !== 'hero' || !target || target === source || amount <= 0) return;
  if (target.kind !== 'hero' || target.team !== source.team) return;
  const passive = PASSIVES[source.heroId];
  if (!passive) return;

  if (source.heroId === 'mirelle') {
    const until = match.time + passive.duration;
    grantBuff(match, source, { id: `passive_mirelle_${source.id}`, name: passive.name, until, speedPct: passive.speedPct });
    grantBuff(match, target, { id: `passive_mirelle_${target.id}`, name: passive.name, until, speedPct: passive.speedPct });
    emitProc(match, source, passive, { targetId: target.id, kind: 'grace' });
  }

  if (source.heroId === 'elowen') {
    grantBuff(match, target, {
      id: `passive_elowen_${target.id}`, name: passive.name,
      until: match.time + passive.duration, damageReduction: passive.damageReduction,
    });
    emitProc(match, source, passive, { targetId: target.id, kind: 'blessing' });
  }
}

export function onShieldPassive(match, source, target, amount) {
  onHealPassive(match, source, target, amount);
}

export function updatePassiveState(match, hero, dt, moving) {
  if (!hero || hero.kind !== 'hero') return;
  const passive = PASSIVES[hero.heroId];
  if (!passive || hero.heroId !== 'lyra') return;
  const state = stateFor(hero);
  if (moving) {
    state.stillTime = 0;
    state.focusActive = false;
    return;
  }
  state.stillTime = (state.stillTime || 0) + dt;
  if (!state.focusActive && state.stillTime >= passive.stillTime) {
    state.focusActive = true;
    emitProc(match, hero, passive, { kind: 'focus' });
  }
}

export function passiveStatBonus(hero) {
  const passive = PASSIVES[hero?.heroId];
  if (!passive) return null;
  const state = hero.passiveState || {};
  if (hero.heroId === 'lyra' && state.focusActive) return { attackSpeedPct: passive.attackSpeedPct };
  return null;
}

export function isPassiveActive(hero, now) {
  const passive = PASSIVES[hero?.heroId];
  if (!passive) return false;
  const state = hero.passiveState || {};
  if (hero.heroId === 'lyra') return !!state.focusActive;
  if (hero.heroId === 'brann') return state.momentumUntil > now;
  if (hero.heroId === 'seraphine') return !!state.empowered;
  return false;
}

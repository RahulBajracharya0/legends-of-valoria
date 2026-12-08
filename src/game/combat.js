import { ECONOMY, MATCH, xpForLevel } from '../data/constants.js';
import { BUFF_INFO } from '../data/mapData.js';
import { getStats, xpNeeded } from './stats.js';
import { getStats as _gs } from './stats.js';
import { xpLevelUp } from './entities.js';

export function grantGold(hero, amount) {
  if (!hero) return;
  hero.gold += amount;
  hero.goldEarned += amount;
}

export function grantXp(match, hero, amount) {
  xpLevelUp(hero, amount, match);
}

export function healUnit(match, source, target, amount, opts = {}) {
  if (!target || !target.alive || amount <= 0) return 0;
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + amount);
  const healed = target.hp - before;
  if (healed > 0) {
    match.events.emit('heal', {
      sourceId: source?.id, targetId: target.id, amount: Math.round(healed),
      x: target.pos.x, z: target.pos.z, color: opts.color || '#7dffb0',
    });
  }
  return healed;
}

export function addShield(match, target, amount, duration, source = null) {
  if (!target || !target.alive || amount <= 0) return;
  target.shields.push({ amount, until: match.time + duration, sourceId: source?.id });
  match.events.emit('shield', { targetId: target.id, amount: Math.round(amount), x: target.pos.x, z: target.pos.z });
}

export function applyCC(match, target, cc) {
  if (!target || !target.alive || !cc || target.kind === 'tower' || target.kind === 'core') return;
  const dur = target.isBoss ? cc.duration * 0.4 : cc.duration;
  const until = match.time + dur;
  if (cc.type === 'stun') {
    target.cc = { type: 'stun', until: Math.max(target.cc.until, until) };
    if (target.kind === 'hero') target.recallTimer = 0;
    target.dash = null;
  } else if (cc.type === 'root') {
    if (target.cc.type !== 'stun') target.cc = { type: 'root', until: Math.max(target.cc.until, until) };
    if (target.kind === 'hero') target.recallTimer = 0;
  } else if (cc.type === 'slow') {
    const amount = cc.amount || 0.3;
    if (amount >= target.slow.amount || target.slow.until < match.time) {
      target.slow = { amount, until: Math.max(target.slow.until, match.time + dur) };
    }
  }
  match.events.emit('cc', { targetId: target.id, type: cc.type, x: target.pos.x, z: target.pos.z });
}

export function cleanse(match, target) {
  if (!target) return;
  target.cc = { type: null, until: 0 };
  target.slow = { amount: 0, until: 0 };
  match.events.emit('cleanse', { targetId: target.id, x: target.pos.x, z: target.pos.z });
}

export function notifyTowerAggro(match, attacker, victim) {
  if (!attacker || attacker.kind !== 'hero' || !victim || victim.kind !== 'hero') return;
  if (attacker.team === victim.team) return;
  for (const tower of match.towers) {
    if (!tower.alive || tower.team !== victim.team) continue;
    const victimDist = Math.hypot(tower.pos.x - victim.pos.x, tower.pos.z - victim.pos.z);
    const attackerDist = Math.hypot(tower.pos.x - attacker.pos.x, tower.pos.z - attacker.pos.z);
    if (victimDist <= tower.range + victim.radius && attackerDist <= tower.range + attacker.radius) {
      tower.aggroTargetId = attacker.id;
      tower.aggroUntil = match.time + 3.2;
    }
  }
}

export function notifyMinionAggro(match, attacker, victim) {
  if (!attacker || attacker.kind !== 'hero' || !victim) return;
  if (victim.kind !== 'hero' && victim.kind !== 'minion') return;
  if (attacker.team === victim.team) return;
  for (const minion of match.minions) {
    if (!minion.alive || minion.team !== victim.team) continue;
    const d = Math.hypot(minion.pos.x - victim.pos.x, minion.pos.z - victim.pos.z);
    if (d <= 8.5) {
      minion.aggroTargetId = attacker.id;
      minion.aggroUntil = match.time + 3;
    }
  }
}

export function calculateMitigation(target, damageType) {
  if (damageType === 'true') return 1;
  const armor = target.armor ?? 0;
  const mr = target.mr ?? 0;
  const value = damageType === 'magic' ? mr : armor;
  return 100 / (100 + Math.max(0, value));
}

export function applyDamage(match, source, target, rawAmount, damageType = 'physical', opts = {}) {
  if (!target || !target.alive || rawAmount <= 0) return null;
  if (target.protected) {
    match.events.emit('structureProtected', {
      id: target.id, team: target.team, lane: target.lane, tier: target.tier,
      x: target.pos.x, z: target.pos.z,
    });
    return null;
  }
  if (target.kind === 'core' && !opts.fromStructureAllowed) {
    // cores are damageable; kept for clarity of intent
  }
  let amount = rawAmount;
  if (source?.kind === 'hero' && source.buffs.some((b) => b.id === 'ember') && opts.basic) amount += 12;
  amount *= calculateMitigation(target, damageType);
  if (target.buffs.some((b) => b.id === 'turtle' && b.damageReduction)) amount *= 1 - 0.08;

  let remaining = amount;
  let shieldAbsorbed = 0;
  for (const sh of target.shields) {
    if (remaining <= 0) break;
    if (sh.amount <= 0 || sh.until < match.time) continue;
    const take = Math.min(sh.amount, remaining);
    sh.amount -= take;
    remaining -= take;
    shieldAbsorbed += take;
  }
  target.shields = target.shields.filter((s) => s.amount > 0.5 && s.until >= match.time);

  const hpDamage = Math.min(target.hp, remaining);
  target.hp -= hpDamage;
  const total = hpDamage + shieldAbsorbed;

  if (target.kind === 'hero') {
    target.lastDamagedAt = match.time;
    target.damageTaken += total;
    target.revealUntil = Math.max(target.revealUntil, match.time + 1.2);
    if (target.recallTimer > 0) {
      target.recallTimer = 0;
      match.events.emit('recallCancelled', { heroId: target.id });
    }
    if (source?.kind === 'hero' && total > 0.01) {
      notifyTowerAggro(match, source, target);
      notifyMinionAggro(match, source, target);
    }
  } else if (target.kind === 'minion' && source?.kind === 'hero' && total > 0.01) {
    notifyMinionAggro(match, source, target);
  } else if (target.kind === 'monster' && source) {
    target.aggroId = source.id;
    target.targetId = source.id;
  }

  if (source?.kind === 'hero') {
    source.lastDamageDealtAt = match.time;
    source.revealUntil = Math.max(source.revealUntil, match.time + 1.2);
    source.heroDamage += total;
    const ls = source.stats?.lifesteal || 0;
    if (ls > 0 && hpDamage > 0 && opts.lifesteal !== false) healUnit(match, source, source, hpDamage * ls, { color: '#ff6b8a' });
    if (opts.basic && source.buffs.some((b) => b.id === 'ember')) match.events.emit('emberScorch', { targetId: target.id });
  }

  if (target.kind === 'hero' || target.kind === 'monster') {
    const entry = target.damageHistory[source?.id || 'environment'] || { by: source?.id || null, amount: 0, time: 0 };
    entry.amount += total;
    entry.time = match.time;
    if (source?.kind === 'hero') entry.by = source.id;
    target.damageHistory[source?.id || 'environment'] = entry;
  }

  match.events.emit('damage', {
    sourceId: source?.id, targetId: target.id, targetKind: target.kind,
    amount: Math.round(total), hpDamage: Math.round(hpDamage), shield: Math.round(shieldAbsorbed),
    type: damageType, crit: !!opts.crit,
    x: target.pos.x, z: target.pos.z, team: target.team,
  });

  if (target.hp <= 0.01) killUnit(match, target, source);
  return { total, hpDamage, shieldAbsorbed, killed: !target.alive };
}

export function addBuff(match, target, buff) {
  if (!target || !target.alive) return;
  const existing = target.buffs.find((b) => b.id === buff.id);
  if (existing) Object.assign(existing, buff, { until: Math.max(existing.until, buff.until) });
  else target.buffs.push({ ...buff });
  match.events.emit('buffApplied', { targetId: target.id, buffId: buff.id, x: target.pos.x, z: target.pos.z });
}

function nearbyAllies(match, hero, radius = 16) {
  return match.heroes.filter((h) => h.team === hero.team && h.id !== hero.id && h.alive
    && Math.hypot(h.pos.x - hero.pos.x, h.pos.z - hero.pos.z) <= radius);
}

function heroesNear(match, team, pos, radius = 16) {
  return match.heroes.filter((h) => h.team === team && Math.hypot(h.pos.x - pos.x, h.pos.z - pos.z) <= radius);
}

function killerFromSource(match, source) {
  if (!source) return null;
  if (source.kind === 'hero') return source;
  if (source.ownerId) return match.heroById(source.ownerId) || null;
  return null;
}

function assistsFor(match, victim, killer) {
  const out = [];
  const now = match.time;
  for (const [id, entry] of Object.entries(victim.damageHistory)) {
    if (!entry || now - entry.time > MATCH.assistWindow) continue;
    const h = match.heroById(id);
    if (!h || h === killer || h.team === victim.team) continue;
    out.push(h);
  }
  return out;
}

export function killUnit(match, target, source) {
  if (!target.alive) return;
  target.alive = false;
  target.hp = 0;
  const killer = killerFromSource(match, source);
  match.events.emit('unitKilled', { targetId: target.id, kind: target.kind, team: target.team, x: target.pos.x, z: target.pos.z, killerId: killer?.id });

  if (target.kind === 'hero') {
    target.deaths += 1;
    target.respawnTimer = Math.min(28, MATCH.heroRespawnBase + target.level * MATCH.heroRespawnPerLevel);
    target.respawnAt = match.time + target.respawnTimer;
    target.deathAt = match.time;
    target.recallTimer = 0;
    target.cc = { type: null, until: 0 };
    target.slow = { amount: 0, until: 0 };
    target.dash = null;
    target.attackTargetId = null;
    target.forcedTargetId = null;
    target.buffs = [];
    target.shields = [];
    const assists = assistsFor(match, target, killer);
    if (killer && killer.team !== target.team) {
      match.score[killer.team] = (match.score[killer.team] || 0) + 1;
      const bonus = target.streak * 45;
      grantGold(killer, ECONOMY.heroKillGold + bonus);
      grantXp(match, killer, ECONOMY.heroKillXp);
      killer.kills += 1;
      killer.streak += 1;
      killer.multiKill.count = match.time - killer.multiKill.time < 12 ? killer.multiKill.count + 1 : 1;
      killer.multiKill.time = match.time;
      killer.largestMultiKill = Math.max(killer.largestMultiKill, killer.multiKill.count);
      if (!match.firstBlood) {
        match.firstBlood = true;
        match.events.emit('announce', { text: 'FIRST BLOOD', sub: `${killer.name} drew first blood`, kind: 'firstblood' });
      }
      if (killer.multiKill.count >= 2) {
        const labels = { 2: 'DOUBLE KILL', 3: 'TRIPLE KILL', 4: 'QUADRA KILL', 5: 'MANIAC' };
        match.events.emit('announce', { text: labels[killer.multiKill.count] || 'LEGENDARY', sub: killer.name, kind: 'multikill' });
      }
      match.events.emit('killFeed', {
        killer: { id: killer.id, name: killer.name, team: killer.team, heroId: killer.heroId },
        victim: { id: target.id, name: target.name, team: target.team, heroId: target.heroId },
        assists: assists.map((a) => ({ id: a.id, name: a.name, team: a.team, heroId: a.heroId })),
      });
    } else {
      match.events.emit('killFeed', {
        killer: null,
        victim: { id: target.id, name: target.name, team: target.team, heroId: target.heroId },
        assists: assists.map((a) => ({ id: a.id, name: a.name, team: a.team, heroId: a.heroId })),
      });
    }
    for (const a of assists) {
      a.assists += 1;
      grantGold(a, ECONOMY.assistGold);
      grantXp(match, a, ECONOMY.assistXp);
    }
    target.streak = 0;
    target.multiKill.count = 0;
    target.damageHistory = {};
    match.events.emit('heroDeath', {
      heroId: target.id, killerId: killer?.id || null, respawnIn: target.respawnTimer,
      x: target.pos.x, z: target.pos.z, killerTeam: killer?.team,
    });
    if (killer) match.events.emit('killConfirm', { killerId: killer.id, victimId: target.id, gold: ECONOMY.heroKillGold });
  } else if (target.kind === 'minion') {
    if (killer) {
      const gold = target.type === 'siege' ? ECONOMY.siegeMinionGold
        : target.type === 'ranged' ? ECONOMY.rangedMinionGold : ECONOMY.meleeMinionGold;
      grantGold(killer, gold);
      killer.cs += 1;
    }
    const xp = target.type === 'siege' ? ECONOMY.siegeMinionXp
      : target.type === 'ranged' ? ECONOMY.rangedMinionXp : ECONOMY.meleeMinionXp;
    for (const h of heroesNear(match, target.team === 'blue' ? 'red' : 'blue', target.pos, ECONOMY.passiveXpRadius)) {
      if (h === killer) continue;
      grantXp(match, h, xp * 0.65);
    }
    if (killer) grantXp(match, killer, xp);
    match.events.emit('minionDeath', { id: target.id, x: target.pos.x, z: target.pos.z, team: target.team });
  } else if (target.kind === 'tower') {
    const enemyTeam = target.team === 'blue' ? 'red' : 'blue';
    for (const h of match.heroes.filter((x) => x.team === enemyTeam)) grantGold(h, 115);
    match.structuresLost[target.team] = (match.structuresLost[target.team] || 0) + 1;
    if (killer) {
      grantGold(killer, ECONOMY.towerGold);
      grantXp(match, killer, ECONOMY.towerXp);
    }
    match.events.emit('towerDestroyed', { towerId: target.id, team: target.team, lane: target.lane, x: target.pos.x, z: target.pos.z });
    match.events.emit('killFeed', {
      killer: null,
      victim: { id: target.id, name: `${target.team === 'blue' ? 'Aegis' : 'Crimson'} ${target.tier === 3 ? 'Bastion' : 'Tower'}`, team: target.team, structure: true },
      assists: [],
    });
    match.events.emit('announce', { text: target.team === 'blue' ? 'ALLY TOWER DESTROYED' : 'ENEMY TOWER DESTROYED', sub: `${target.lane.toUpperCase()} LANE`, kind: 'tower' });
  } else if (target.kind === 'core') {
    const winner = target.team === 'blue' ? 'red' : 'blue';
    match.finish(winner, 'nexus');
    return;
  } else if (target.kind === 'monster') {
    target.respawnTimer = target.respawnDuration;
    target.aggroId = null;
    target.targetId = null;
    const xp = target.isBoss ? ECONOMY.bossXp : ECONOMY.monsterXp;
    const gold = target.isBoss ? ECONOMY.bossGold : ECONOMY.monsterGold;
    if (killer) {
      grantGold(killer, gold);
      grantXp(match, killer, xp);
    }
    if (killer) {
      for (const a of nearbyAllies(match, killer, 14)) grantXp(match, a, xp * 0.5);
    }
    if (target.buff && killer) {
      const info = BUFF_INFO[target.buff];
      if (info) {
        const buff = {
          id: target.buff, name: info.name, until: match.time + info.duration,
          attackPct: info.attackPct || 0, cdr: info.cdr || 0, manaRegen: info.manaRegen || 0,
          speedPct: info.speedPct || 0, damageReduction: info.damageReduction || 0,
        };
        if (target.buff === 'turtle' || target.buff === 'drake') {
          for (const h of match.heroes.filter((x) => x.team === killer.team)) addBuff(match, h, { ...buff, until: match.time + info.duration });
          for (const h of match.heroes.filter((x) => x.team === killer.team)) grantGold(h, target.buff === 'turtle' ? 110 : 90);
          match.events.emit('announce', { text: target.buff === 'turtle' ? 'TURTLE SLAYER' : 'DRAKE SLAYER', sub: `${killer.name}'s team is empowered`, kind: 'objective' });
        } else {
          addBuff(match, killer, buff);
          match.events.emit('announce', { text: `${info.name.toUpperCase()}`, sub: `${killer.name} claimed the camp`, kind: 'buff' });
        }
      }
    }
    match.events.emit('monsterDeath', { id: target.id, x: target.pos.x, z: target.pos.z, boss: target.isBoss, killerId: killer?.id });
    if (target.isBoss) match.events.emit('announce', { text: 'RIVER OBJECTIVE SLAIN', sub: killer ? killer.name : 'The river falls silent', kind: 'objective' });
  }
}

export function respawnHero(match, hero) {
  hero.alive = true;
  hero.hp = hero.maxHp;
  hero.mana = hero.maxMana;
  hero.pos.x = hero.spawnPoint.x;
  hero.pos.z = hero.spawnPoint.z;
  hero.cc = { type: null, until: 0 };
  hero.slow = { amount: 0, until: 0 };
  hero.recallTimer = 0;
  hero.buffs = [];
  hero.shields = [];
  hero.attackCd = 0;
  hero.cooldowns = hero.cooldowns.map(() => 0);
  hero.respawnTimer = 0;
  hero.damageHistory = {};
  match.events.emit('heroRespawn', { heroId: hero.id, x: hero.pos.x, z: hero.pos.z });
}

export function tickUnit(match, unit, dt) {
  unit.shieldClock = match.time;
  if (!unit.alive) return;
  unit.buffs = unit.buffs.filter((b) => b.until > match.time);
  unit.shields = unit.shields.filter((s) => s.amount > 0.5 && s.until > match.time);
  if (unit.cc.until <= match.time) unit.cc = { type: null, until: 0 };
  if (unit.slow.until <= match.time) unit.slow = { amount: 0, until: 0 };
}

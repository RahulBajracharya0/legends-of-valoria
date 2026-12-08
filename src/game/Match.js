import { MATCH, ECONOMY } from '../data/constants.js';
import { TOWERS, CORES, CAMPS, BUSHES, FOUNTAINS, LANE_ORDER, lanePathFor, SPAWN_SLOTS, MAP_BOUNDS, OBSTACLES } from '../data/mapData.js';
import { HERO_BY_ID } from '../data/heroes.js';
import { ITEMS, ITEM_BY_ID, RECOMMENDED_ITEMS } from '../data/items.js';
import { EventBus } from '../core/EventBus.js';
import { RNG, dist } from '../core/util.js';
import { clampToBounds, resolveStaticCollisions } from './collision.js';
import { Hero, Minion, Tower, Core, Monster, resetIds } from './entities.js';
import { updateHeroMax as refreshMax } from './stats.js';
import { applyDamage, applyCC, grantXp, healUnit, respawnHero, tickUnit } from './combat.js';
import { castAbility, detonateArea, completeDash, nearestEnemyHero } from './AbilitySystem.js';
import { AIBrain } from './AI.js';
import { buildLineups, pickRoles } from './teamBuilder.js';

export class Match {
  constructor({ playerHeroId = 'kael', difficulty = 'normal', lineups = null, events = null, seed = 1337 } = {}) {
    resetIds();
    this.events = events || new EventBus();
    this.rng = new RNG(seed + Math.floor(Math.random() * 100000));
    this.difficulty = difficulty;
    this.playerHeroId = playerHeroId;
    this.lineups = lineups || buildLineups(playerHeroId, this.rng);
    this.time = 0;
    this.phase = 'playing';
    this.winner = null;
    this.endReason = null;
    this.firstBlood = false;
    this.nexusSurged = false;
    this.wave = 0;
    this.nextWaveAt = MATCH.firstWaveAt;
    this.score = { blue: 0, red: 0 };
    this.structuresLost = { blue: 0, red: 0 };
    this.heroes = [];
    this.minions = [];
    this.towers = [];
    this.cores = [];
    this.structures = [];
    this.monsters = [];
    this.projectiles = [];
    this.areas = [];
    this.zones = [];
    this.unitMap = new Map();
    this.player = null;
    this.playerAim = null;
    this.playerAimAt = -99;
    this.playerAutoAttack = true;
    this.speed = 1;
    this.idCounter = 0;

    this.buildTeams();
    this.buildMap();
    this.assignAI();
    this.events.emit('matchCreated', { match: this });
  }

  nextId() { this.idCounter += 1; return this.idCounter; }

  register(unit) {
    this.unitMap.set(unit.id, unit);
    return unit;
  }

  buildTeams() {
    const makeHero = (team, heroId, index, isPlayer) => {
      const hero = new Hero({ team, heroId, index, isPlayer });
      const slot = SPAWN_SLOTS[team][index];
      hero.pos.x = slot.x;
      hero.pos.z = slot.z;
      hero.spawnPoint = { x: slot.x, z: slot.z };
      hero.gold = MATCH.startingGold;
      hero.nextItemCheck = 0;
      refreshMax(hero);
      hero.hp = hero.maxHp;
      hero.mana = hero.maxMana;
      this.register(hero);
      this.heroes.push(hero);
      if (isPlayer) this.player = hero;
      return hero;
    };
    this.lineups.blue.forEach((id, i) => makeHero('blue', id, i, i === 0));
    this.lineups.red.forEach((id, i) => makeHero('red', id, i, false));
  }

  buildMap() {
    for (const data of TOWERS) {
      const tower = new Tower(data);
      this.register(tower);
      this.towers.push(tower);
    }
    for (const data of Object.values(CORES)) {
      const core = new Core(data);
      this.register(core);
      this.cores.push(core);
    }
    this.structures = [...this.towers, ...this.cores];
    for (const data of CAMPS) {
      const monster = new Monster(data);
      this.register(monster);
      this.monsters.push(monster);
    }
    this.updateStructureProtection();
  }

  assignAI() {
    const blueAI = this.heroes.filter((h) => h.team === 'blue' && !h.isPlayer);
    const redAI = this.heroes.filter((h) => h.team === 'red');
    for (const { hero, role } of pickRoles(blueAI, ['top', 'mid', 'bottom', 'jungle'])) {
      hero.role = role;
      hero.lane = role;
      hero.ai = new AIBrain(this, hero, role, this.difficulty);
    }
    for (const { hero, role } of pickRoles(redAI, ['top', 'mid', 'bottom', 'jungle', 'support'])) {
      hero.role = role;
      hero.lane = role;
      hero.ai = new AIBrain(this, hero, role, this.difficulty);
    }
    this.player.role = 'player';
  }

  heroById(id) {
    const u = this.unitMap.get(id);
    return u && u.kind === 'hero' ? u : null;
  }

  unitById(id) { return this.unitMap.get(id) || null; }

  allUnits() {
    return [
      ...this.heroes, ...this.minions, ...this.towers, ...this.cores, ...this.monsters,
    ];
  }

  isHeroVisibleTo(hero, viewerTeam) {
    if (!hero || !hero.alive) return false;
    if (hero.team === viewerTeam) return true;
    if (hero.revealUntil > this.time) return true;
    const stealth = hero.buffs.some((b) => b.stealth);
    if (stealth) return this.heroes.some((h) => h.alive && h.team === viewerTeam && dist(h.pos.x, h.pos.z, hero.pos.x, hero.pos.z) < 3.6);
    if (hero.inBush) return this.heroes.some((h) => h.alive && h.team === viewerTeam && dist(h.pos.x, h.pos.z, hero.pos.x, hero.pos.z) < 5);
    return true;
  }

  updateBushes() {
    for (const hero of this.heroes) {
      if (!hero.alive) { hero.inBush = false; continue; }
      hero.inBush = BUSHES.some((b) => dist(hero.pos.x, hero.pos.z, b.x, b.z) <= b.r);
    }
  }

  start() {
    this.phase = 'playing';
    this.events.emit('matchStart', {
      playerId: this.player.id, duration: 0, blue: this.lineups.blue, red: this.lineups.red,
    });
    this.events.emit('announce', { text: 'WELCOME TO VALORIA', sub: 'Destroy the enemy Nexus', kind: 'start' });
  }

  update(dt) {
    if (this.phase !== 'playing') return;
    dt = Math.min(dt, 0.05);
    this.time += dt;
    this.updateStructureProtection();
    this.updateBushes();
    this.updateWaves();

    for (const hero of this.heroes) {
      if (hero.ai) hero.ai.update(dt);
    }
    for (const hero of this.heroes) this.updateHero(hero, dt);
    this.updateMinions(dt);
    this.updateTowers(dt);
    this.updateMonsters(dt);
    this.updateProjectiles(dt);
    this.updateAreas(dt);
    this.updateZones(dt);
    this.updateNexusSurge(dt);
    if (this.phase === 'playing' && this.time > 1800) {
      const blue = this.structuresLost.red;
      const red = this.structuresLost.blue;
      this.finish(blue >= red ? 'blue' : 'red', 'time');
    }
  }

  updateWaves() {
    while (this.time >= this.nextWaveAt) {
      this.wave += 1;
      this.spawnWave(this.wave);
      this.nextWaveAt += MATCH.waveInterval;
      if (this.wave === 1) this.events.emit('announce', { text: 'MINIONS HAVE SPAWNED', sub: 'Push the three lanes', kind: 'wave' });
      this.events.emit('waveSpawn', { wave: this.wave });
    }
  }

  spawnWave(wave) {
    for (const team of ['blue', 'red']) {
      for (const lane of LANE_ORDER) {
        const path = lanePathFor(team, lane).map((p) => [p[0], p[1]]);
        const spawn = path[0];
        const baseIndex = this.minions.length;
        for (let i = 0; i < MATCH.waveMelee; i++) {
          const m = new Minion({ team, lane, type: 'melee', wave, path });
          m.pos.x = spawn[0] + (i - 1) * 1.4;
          m.pos.z = spawn[1] + (i % 2 === 0 ? 1.4 : -1.4);
          m.spawnAt = this.time;
          this.register(m);
          this.minions.push(m);
        }
        for (let i = 0; i < MATCH.waveRanged; i++) {
          const m = new Minion({ team, lane, type: 'ranged', wave, path });
          m.pos.x = spawn[0] + 2.5;
          m.pos.z = spawn[1] + (i === 0 ? 2.2 : -2.2);
          m.spawnAt = this.time;
          this.register(m);
          this.minions.push(m);
        }
        if (wave % MATCH.siegeEvery === 0) {
          const m = new Minion({ team, lane, type: 'siege', wave, path });
          m.pos.x = spawn[0] + 5;
          m.pos.z = spawn[1];
          m.spawnAt = this.time;
          this.register(m);
          this.minions.push(m);
        }
      }
    }
  }

  updateStructureProtection() {
    for (const tower of this.towers) {
      if (!tower.alive) { tower.protected = false; continue; }
      if (tower.tier !== 2) { tower.protected = false; continue; }
      tower.protected = this.towers.some((t) => t.alive && t.team === tower.team
        && t.lane === tower.lane && t.tier === 1);
    }
  }

  updateHero(hero, dt) {
    tickUnit(this, hero, dt);
    hero.attackCd = Math.max(0, hero.attackCd - dt);
    for (let i = 0; i < 4; i++) hero.cooldowns[i] = Math.max(0, hero.cooldowns[i] - dt);
    hero.gold += MATCH.passiveGoldPerSec * dt;
    hero.goldEarned += MATCH.passiveGoldPerSec * dt;

    if (!hero.alive) {
      hero.respawnTimer = Math.max(0, hero.respawnTimer - dt);
      if (hero.respawnTimer <= 0) respawnHero(this, hero);
      return;
    }

    refreshMax(hero);
    const stats = hero.stats;
    if (hero.xp < 1e9) grantXp(this, hero, MATCH.passiveXpPerSec * dt);
    hero.hp = Math.min(hero.maxHp, hero.hp + stats.hpRegen * dt);
    hero.mana = Math.min(hero.maxMana, hero.mana + stats.manaRegen * dt);

    const fountain = FOUNTAINS[hero.team];
    const atFountain = dist(hero.pos.x, hero.pos.z, fountain.x, fountain.z) < fountain.radius;
    if (atFountain) {
      hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * 0.11 * dt);
      hero.mana = Math.min(hero.maxMana, hero.mana + hero.maxMana * 0.14 * dt);
    }

    if (hero.recallTimer > 0) {
      hero.recallTimer -= dt;
      if (hero.recallTimer <= 0) {
        hero.pos.x = fountain.x;
        hero.pos.z = fountain.z;
        hero.moveIntent = { x: 0, z: 0 };
        hero.moveTarget = null;
        this.events.emit('recallComplete', { heroId: hero.id, x: hero.pos.x, z: hero.pos.z });
      }
    }

    if (hero.dash) {
      hero.dash.t += dt / hero.dash.duration;
      const t = Math.min(1, hero.dash.t);
      hero.pos.x = hero.dash.from.x + (hero.dash.to.x - hero.dash.from.x) * t;
      hero.pos.z = hero.dash.from.z + (hero.dash.to.z - hero.dash.from.z) * t;
      hero.facing = Math.atan2(hero.dash.to.x - hero.dash.from.x, hero.dash.to.z - hero.dash.from.z);
      if (t >= 1) {
        const dash = hero.dash;
        hero.dash = null;
        completeDash(this, hero, dash);
        this.resolveHeroCollisions(hero);
      }
      hero.attackTargetId = null;
      return;
    }

    const stunned = hero.cc.until > this.time && hero.cc.type === 'stun';
    const rooted = hero.isRooted(this.time);
    let moving = false;
    if (!stunned) {
      let dx = 0, dz = 0;
      const intent = hero.moveIntent;
      if (hero.isPlayer && (Math.abs(intent.x) > 0.01 || Math.abs(intent.z) > 0.01)) {
        dx = intent.x; dz = intent.z;
      } else if (hero.moveTarget) {
        const tx = hero.moveTarget.x - hero.pos.x;
        const tz = hero.moveTarget.z - hero.pos.z;
        const d = Math.hypot(tx, tz);
        if (d < 0.6) {
          hero.moveTarget = null;
        } else {
          dx = tx / d; dz = tz / d;
        }
      }
      if (!rooted && (dx || dz)) {
        const l = Math.hypot(dx, dz) || 1;
        dx /= l; dz /= l;
        const speed = stats.speed * hero.slowFactor(this.time);
        hero.pos.x += dx * speed * dt;
        hero.pos.z += dz * speed * dt;
        hero.facing = Math.atan2(dx, dz);
        moving = true;
      }
      this.resolveHeroCollisions(hero);
    }

    if (!hero.dash && !stunned && hero.attackCd <= 0 && (hero.isPlayer ? this.playerAutoAttack || hero.forcedTargetId : true)) {
      this.tryAutoAttack(hero);
    }

    if (moving && hero.recallTimer > 0) {
      hero.recallTimer = 0;
      this.events.emit('recallCancelled', { heroId: hero.id });
    }

    if (hero.forcedTargetId && hero.forcedTargetUntil < this.time) hero.forcedTargetId = null;
  }

  resolveUnitCollisions(unit) {
    resolveStaticCollisions(unit.pos, unit.radius, this.structures, OBSTACLES, MAP_BOUNDS);
  }

  resolveHeroCollisions(hero) {
    this.resolveUnitCollisions(hero);
    for (const other of this.heroes) {
      if (other === hero || !other.alive) continue;
      const dx = hero.pos.x - other.pos.x;
      const dz = hero.pos.z - other.pos.z;
      const d = Math.hypot(dx, dz);
      const minD = hero.radius + other.radius;
      if (d > 0.001 && d < minD) {
        const push = (minD - d) * 0.5;
        hero.pos.x += (dx / d) * push;
        hero.pos.z += (dz / d) * push;
        other.pos.x -= (dx / d) * push;
        other.pos.z -= (dz / d) * push;
      }
    }
    clampToBounds(hero.pos, hero.radius);
  }

  basicTargetFor(hero) {
    const forced = hero.forcedTargetId ? this.unitById(hero.forcedTargetId) : null;
    if (this.canAttackTarget(hero, forced)) return forced;
    const ordered = hero.attackTargetId ? this.unitById(hero.attackTargetId) : null;
    if (this.canAttackTarget(hero, ordered)) return ordered;

    const range = hero.stats.range;
    const candidates = [];
    for (const target of this.allUnits()) {
      if (!target.alive || target === hero || target.team === hero.team) continue;
      if (target.protected) continue;
      if (target.kind === 'hero' && !this.isHeroVisibleTo(target, hero.team)) continue;
      const d = dist(hero.pos.x, hero.pos.z, target.pos.x, target.pos.z);
      if (d > range + (target.radius || 1) * 0.55) continue;
      const priority = target.kind === 'hero' ? 0 : target.kind === 'minion' ? 1 : target.kind === 'monster' ? 2 : target.kind === 'tower' ? 3 : 4;
      candidates.push({ target, d, priority });
    }
    candidates.sort((a, b) => a.priority - b.priority || a.d - b.d);
    return candidates[0]?.target || null;
  }

  canAttackTarget(hero, target) {
    if (!target || !target.alive || target.team === hero.team || target.protected) return false;
    if (target.kind === 'hero' && !this.isHeroVisibleTo(target, hero.team)) return false;
    const d = dist(hero.pos.x, hero.pos.z, target.pos.x, target.pos.z);
    return d <= hero.stats.range + (target.radius || 1) * 0.6;
  }

  tryAutoAttack(hero) {
    const target = this.basicTargetFor(hero);
    if (!target) return;
    const interval = 1 / Math.max(0.25, hero.stats.attackSpeed);
    if (hero.attackCd > 0.001) return;
    hero.attackCd = interval;
    hero.facing = Math.atan2(target.pos.x - hero.pos.x, target.pos.z - hero.pos.z);
    hero.revealUntil = Math.max(hero.revealUntil, this.time + 0.9);
    const ranged = hero.stats.range > 4;
    this.events.emit('basicAttack', {
      heroId: hero.id, kind: hero.kind, team: hero.team, ranged,
      x: hero.pos.x, z: hero.pos.z, targetId: target.id,
      x2: target.pos.x, z2: target.pos.z, cls: hero.cls,
    });
    if (ranged) {
      this.projectiles.push({
        id: `p${this.nextId()}`, kind: 'basic', team: hero.team, ownerId: hero.id,
        x: hero.pos.x + Math.sin(hero.facing) * 1.1, z: hero.pos.z + Math.cos(hero.facing) * 1.1,
        homingId: target.id, speed: 36, radius: 0.42,
        damage: hero.stats.attack, damageType: 'physical', color: hero.team === 'blue' ? 0x66d4ff : 0xff8a6a,
        basic: true, pierce: 1, hits: 0,
      });
    } else {
      applyDamage(this, hero, target, hero.stats.attack, 'physical', { basic: true });
      this.events.emit('meleeHit', { x: target.pos.x, z: target.pos.z, team: hero.team, cls: hero.cls, targetId: target.id });
    }
  }

  updateMinions(dt) {
    for (const minion of this.minions) {
      if (!minion.alive) continue;
      tickUnit(this, minion, dt);
      minion.attackCd = Math.max(0, minion.attackCd - dt);
      if (minion.isStunned(this.time)) continue;

      let target = minion.targetId ? this.unitById(minion.targetId) : null;
      if (target && (!target.alive || target.team === minion.team || !this.isTargetValidForMinion(minion, target))) {
        target = null;
        minion.targetId = null;
      }
      if (!target && !minion.isRooted(this.time)) {
        target = this.acquireMinionTarget(minion);
        if (target) minion.targetId = target.id;
      }

      if (minion.aggroTargetId && minion.aggroUntil > this.time) {
        const aggro = this.unitById(minion.aggroTargetId);
        if (aggro && aggro.alive && aggro.team !== minion.team && this.isTargetValidForMinion(minion, aggro)) {
          target = aggro;
          minion.targetId = aggro.id;
        } else {
          minion.aggroTargetId = null;
        }
      } else if (minion.aggroUntil <= this.time) {
        minion.aggroTargetId = null;
      }

      if (target) {
        const d = dist(minion.pos.x, minion.pos.z, target.pos.x, target.pos.z);
        const range = minion.range + (target.radius || 1) * 0.5;
        if (d <= range) {
          if (minion.attackCd <= 0) this.minionAttack(minion, target);
        } else if (!minion.isRooted(this.time)) {
          const dx = target.pos.x - minion.pos.x;
          const dz = target.pos.z - minion.pos.z;
          const l = Math.hypot(dx, dz) || 1;
          minion.facing = Math.atan2(dx, dz);
          const speed = minion.speed * minion.slowFactor(this.time);
          minion.pos.x += (dx / l) * speed * dt;
          minion.pos.z += (dz / l) * speed * dt;
          this.resolveUnitCollisions(minion);
        }
        continue;
      }

      const waypoint = minion.path[minion.pathIndex];
      const enemyCore = this.cores.find((c) => c.alive && c.team !== minion.team);
      const targetPoint = waypoint || (enemyCore ? [enemyCore.pos.x, enemyCore.pos.z] : null);
      if (targetPoint) {
        const d = dist(minion.pos.x, minion.pos.z, targetPoint[0], targetPoint[1]);
        if (d < 1.4 && waypoint) {
          minion.pathIndex = Math.min(minion.path.length - 1, minion.pathIndex + 1);
        }
        if (d > (waypoint ? 1.35 : 5)) {
          const dx = targetPoint[0] - minion.pos.x;
          const dz = targetPoint[1] - minion.pos.z;
          const l = Math.hypot(dx, dz) || 1;
          minion.facing = Math.atan2(dx, dz);
          const speed = minion.speed * minion.slowFactor(this.time);
          minion.pos.x += (dx / l) * speed * dt;
          minion.pos.z += (dz / l) * speed * dt;
          this.resolveUnitCollisions(minion);
        }
      }
      if (enemyCore && dist(minion.pos.x, minion.pos.z, enemyCore.pos.x, enemyCore.pos.z) <= minion.range + enemyCore.radius + 1.6 && minion.attackCd <= 0) {
        this.minionAttack(minion, enemyCore);
      }
      const structure = this.nearestEnemyStructureForMinion(minion);
      if (structure && dist(minion.pos.x, minion.pos.z, structure.pos.x, structure.pos.z) <= minion.range + structure.radius + 1.2 && minion.attackCd <= 0) {
        this.minionAttack(minion, structure);
      }
    }
    this.separateMinions();
  }

  separateMinions() {
    const list = this.minions;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (!b.alive || a.team !== b.team || a.lane !== b.lane) continue;
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const minD = (a.radius + b.radius) * 0.85;
        if (Math.abs(dx) >= minD || Math.abs(dz) >= minD) continue;
        const d2 = dx * dx + dz * dz;
        if (d2 >= minD * minD || d2 < 1e-6) continue;
        const d = Math.sqrt(d2);
        const push = (minD - d) * 0.5;
        const nx = dx / d, nz = dz / d;
        a.pos.x -= nx * push;
        a.pos.z -= nz * push;
        b.pos.x += nx * push;
        b.pos.z += nz * push;
      }
    }
    for (const m of list) if (m.alive) this.resolveUnitCollisions(m);
  }

  isTargetValidForMinion(minion, target) {
    if (target.kind === 'hero' && !this.isHeroVisibleTo(target, minion.team)) return false;
    return dist(minion.pos.x, minion.pos.z, target.pos.x, target.pos.z) < 15;
  }

  acquireMinionTarget(minion) {
    if (minion.aggroTargetId && minion.aggroUntil > this.time) {
      const aggro = this.unitById(minion.aggroTargetId);
      if (aggro && aggro.alive && aggro.team !== minion.team && this.isTargetValidForMinion(minion, aggro)) {
        return aggro;
      }
      minion.aggroTargetId = null;
    }
    let best = null, bestPriority = 99, bestD = 8.5;
    for (const target of [...this.heroes, ...this.minions]) {
      if (!target.alive || target.team === minion.team) continue;
      if (target.kind === 'hero' && !this.isHeroVisibleTo(target, minion.team)) continue;
      const d = dist(minion.pos.x, minion.pos.z, target.pos.x, target.pos.z);
      if (d > bestD) continue;
      const priority = target.kind === 'minion' ? 0 : 1;
      if (priority < bestPriority || (priority === bestPriority && d < bestD)) {
        best = target; bestPriority = priority; bestD = d;
      }
    }
    if (best) return best;
    return null;
  }

  nearestEnemyStructureForMinion(minion) {
    let best = null, bestD = minion.range + 5;
    for (const t of this.towers) {
      if (!t.alive || t.team === minion.team || t.protected) continue;
      const d = dist(minion.pos.x, minion.pos.z, t.pos.x, t.pos.z);
      if (d < bestD) { best = t; bestD = d; }
    }
    return best;
  }

  minionAttack(minion, target) {
    const interval = 1 / Math.max(0.4, minion.attackSpeed);
    minion.attackCd = interval;
    minion.facing = Math.atan2(target.pos.x - minion.pos.x, target.pos.z - minion.pos.z);
    const structure = target.kind === 'tower' || target.kind === 'core';
    const damage = minion.attack * (structure ? (minion.structureMultiplier || 1) : 1);
    if (minion.type === 'ranged' || minion.type === 'siege') {
      const siege = minion.type === 'siege';
      this.projectiles.push({
        id: `p${this.nextId()}`, kind: 'minion', team: minion.team, ownerId: minion.id,
        x: minion.pos.x, z: minion.pos.z, homingId: target.id, speed: siege ? 24 : 26,
        radius: siege ? 0.42 : 0.3,
        damage, damageType: 'physical', basic: false,
        color: minion.team === 'blue' ? 0x88d8ff : 0xff9b8a, pierce: 1, hits: 0,
      });
    } else {
      applyDamage(this, minion, target, damage, 'physical', { basic: false });
    }
  }

  isStructureTargetValid(structure, target) {
    if (!target || !target.alive || target.team === structure.team) return false;
    if (target.kind !== 'hero' && target.kind !== 'minion') return false;
    if (target.kind === 'hero' && !this.isHeroVisibleTo(target, structure.team)) return false;
    return dist(structure.pos.x, structure.pos.z, target.pos.x, target.pos.z) <= structure.range + target.radius;
  }

  selectTowerTarget(tower) {
    const aggro = tower.aggroTargetId && tower.aggroUntil > this.time ? this.unitById(tower.aggroTargetId) : null;
    if (this.isStructureTargetValid(tower, aggro)) return aggro;
    if (tower.aggroTargetId && tower.aggroUntil <= this.time) tower.aggroTargetId = null;

    let best = null;
    let bestD = Infinity;
    for (const minion of this.minions) {
      if (!minion.alive || minion.team === tower.team) continue;
      const d = dist(tower.pos.x, tower.pos.z, minion.pos.x, minion.pos.z);
      if (d <= tower.range + minion.radius && d < bestD) { best = minion; bestD = d; }
    }
    if (best) return best;
    for (const hero of this.heroes) {
      if (!hero.alive || hero.team === tower.team) continue;
      if (!this.isHeroVisibleTo(hero, tower.team)) continue;
      const d = dist(tower.pos.x, tower.pos.z, hero.pos.x, hero.pos.z);
      if (d <= tower.range + hero.radius && d < bestD) { best = hero; bestD = d; }
    }
    return best;
  }

  fireStructureShot(structure, target) {
    const color = structure.team === 'blue' ? 0x4fc3ff : 0xff5d6c;
    this.projectiles.push({
      id: `p${this.nextId()}`, kind: 'tower', team: structure.team, ownerId: structure.id,
      x: structure.pos.x, z: structure.pos.z, homingId: target.id, speed: 30,
      radius: structure.kind === 'core' ? 0.6 : 0.55,
      damage: structure.attack, damageType: 'physical', color, pierce: 1, hits: 0, basic: false,
    });
    this.events.emit('towerShot', {
      towerId: structure.id, targetId: target.id,
      x: structure.pos.x, z: structure.pos.z, color,
    });
  }

  updateTowers(dt) {
    for (const tower of this.towers) {
      if (!tower.alive) { tower.targetId = null; tower.aggroTargetId = null; continue; }
      tower.attackCd = Math.max(0, tower.attackCd - dt);
      const previous = tower.targetId;
      const target = this.selectTowerTarget(tower);
      tower.targetId = target ? target.id : null;
      if (target && target.id !== previous && target.kind === 'hero') {
        this.events.emit('towerAggro', {
          towerId: tower.id, targetId: target.id, team: tower.team,
          isPlayer: target.isPlayer, x: tower.pos.x, z: tower.pos.z,
        });
      }
      if (!target || tower.attackCd > 0) continue;
      tower.attackCd = 1 / tower.attackSpeed;
      this.fireStructureShot(tower, target);
    }
    for (const core of this.cores) {
      if (!core.alive) { core.targetId = null; continue; }
      core.attackCd = Math.max(0, core.attackCd - dt);
      let target = null;
      for (const hero of this.heroes) {
        if (!hero.alive || hero.team === core.team || !this.isHeroVisibleTo(hero, core.team)) continue;
        if (dist(core.pos.x, core.pos.z, hero.pos.x, hero.pos.z) <= core.range + hero.radius) { target = hero; break; }
      }
      if (!target) {
        for (const minion of this.minions) {
          if (!minion.alive || minion.team === core.team) continue;
          if (dist(core.pos.x, core.pos.z, minion.pos.x, minion.pos.z) <= core.range + minion.radius) { target = minion; break; }
        }
      }
      core.targetId = target ? target.id : null;
      if (!target || core.attackCd > 0) continue;
      core.attackCd = 1 / core.attackSpeed;
      this.fireStructureShot(core, target);
    }
  }

  updateMonsters(dt) {
    for (const monster of this.monsters) {
      if (!monster.alive) {
        monster.respawnTimer = Math.max(0, monster.respawnTimer - dt);
        if (monster.respawnTimer <= 0) {
          monster.alive = true;
          monster.hp = monster.maxHp;
          monster.pos.x = monster.spawnPos.x;
          monster.pos.z = monster.spawnPos.z;
          monster.aggroId = null;
          monster.targetId = null;
          monster.attackCd = 0;
          this.events.emit('monsterRespawn', { id: monster.id, x: monster.pos.x, z: monster.pos.z, boss: monster.isBoss });
        }
        continue;
      }
      tickUnit(this, monster, dt);
      monster.attackCd = Math.max(0, monster.attackCd - dt);
      let target = monster.aggroId ? this.unitById(monster.aggroId) : null;
      if (target && (!target.alive || target.team === monster.team)) target = null;
      if (target) {
        const homeDist = dist(monster.pos.x, monster.pos.z, monster.home.x, monster.home.z);
        const targetHomeDist = dist(target.pos.x, target.pos.z, monster.home.x, monster.home.z);
        if (homeDist > monster.leash || targetHomeDist > monster.leash + 3) {
          monster.aggroId = null;
          monster.targetId = null;
          target = null;
        }
      }
      if (!target) {
        const homeD = dist(monster.pos.x, monster.pos.z, monster.home.x, monster.home.z);
        if (homeD > 0.6) {
          const dx = monster.home.x - monster.pos.x;
          const dz = monster.home.z - monster.pos.z;
          const l = Math.hypot(dx, dz) || 1;
          monster.pos.x += (dx / l) * monster.speed * dt;
          monster.pos.z += (dz / l) * monster.speed * dt;
          this.resolveUnitCollisions(monster);
        } else {
          monster.hp = Math.min(monster.maxHp, monster.hp + monster.maxHp * 0.02 * dt);
        }
        continue;
      }
      const d = dist(monster.pos.x, monster.pos.z, target.pos.x, target.pos.z);
      if (d <= monster.range + target.radius) {
        if (monster.attackCd <= 0) {
          monster.attackCd = 1 / monster.attackSpeed;
          monster.facing = Math.atan2(target.pos.x - monster.pos.x, target.pos.z - monster.pos.z);
          applyDamage(this, monster, target, monster.attack, 'physical', { basic: false });
          this.events.emit('monsterAttack', { id: monster.id, x: monster.pos.x, z: monster.pos.z, targetId: target.id });
        }
      } else {
        const dx = target.pos.x - monster.pos.x;
        const dz = target.pos.z - monster.pos.z;
        const l = Math.hypot(dx, dz) || 1;
        monster.facing = Math.atan2(dx, dz);
        const speed = monster.speed * monster.slowFactor(this.time);
        monster.pos.x += (dx / l) * speed * dt;
        monster.pos.z += (dz / l) * speed * dt;
      }
      if (monster.cc.until > this.time && monster.cc.type === 'stun') continue;
    }
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      let remove = false;
      if (p.homingId) {
        const target = this.unitById(p.homingId);
        if (!target || !target.alive) { remove = true; }
        else {
          const dx = target.pos.x - p.x;
          const dz = target.pos.z - p.z;
          const d = Math.hypot(dx, dz) || 1;
          const step = p.speed * dt;
          if (d <= step + target.radius * 0.65 + (p.radius || 0.3)) {
            this.hitProjectile(p, target);
            remove = true;
          } else {
            p.x += (dx / d) * step;
            p.z += (dz / d) * step;
          }
        }
      } else {
        const step = p.speed * dt;
        p.x += p.dirX * step;
        p.z += p.dirZ * step;
        p.traveled = (p.traveled || 0) + step;
        p.remaining = (p.remaining || 0) - step;
        const targets = [];
        for (const target of [...this.heroes, ...this.minions, ...this.monsters]) {
          if (!target.alive || target.team === p.team) continue;
          if (p.hitIds.has(target.id)) continue;
          const d = dist(p.x, p.z, target.pos.x, target.pos.z);
          if (d <= (p.radius || 0.5) + target.radius) targets.push(target);
        }
        for (const target of targets) {
          if (p.hitIds.has(target.id)) continue;
          p.hitIds.add(target.id);
          p.hits = (p.hits || 0) + 1;
          this.hitProjectile(p, target);
          if (p.hits >= (p.pierce || 1)) { remove = true; break; }
        }
        if (p.remaining <= 0 || p.x < -100 || p.x > 100 || p.z < -88 || p.z > 88) remove = true;
      }
      if (remove) this.projectiles.splice(i, 1);
    }
  }

  hitProjectile(p, target) {
    const source = this.unitById(p.ownerId);
    if (!source) return;
    applyDamage(this, source, target, p.damage, p.damageType || 'physical', { basic: !!p.basic });
    if (p.cc) applyCC(this, target, p.cc);
    if (p.lifesteal && p.damage > 0) healUnit(this, source, source, p.damage * p.lifesteal, { color: '#ff8099' });
    this.events.emit('projectileHit', {
      x: target.pos.x, z: target.pos.z, targetId: target.id,
      color: p.color, kind: p.kind, team: p.team,
    });
  }

  updateAreas(dt) {
    for (let i = this.areas.length - 1; i >= 0; i--) {
      const area = this.areas[i];
      area.remaining -= dt;
      if (area.remaining <= 0) {
        detonateArea(this, area);
        this.areas.splice(i, 1);
      }
    }
  }

  updateZones(dt) {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const zone = this.zones[i];
      const owner = this.heroById(zone.ownerId);
      while (this.time >= zone.nextTick && zone.nextTick <= zone.until) {
        zone.nextTick += zone.tick;
        if (!owner) break;
        if (zone.damage > 0) {
          for (const target of this.allUnits()) {
            if (!target.alive || target.team === zone.team) continue;
            if (target.kind === 'tower' || target.kind === 'core') continue;
            if (dist(zone.x, zone.z, target.pos.x, target.pos.z) <= zone.radius + target.radius * 0.5) {
              applyDamage(this, owner, target, zone.damage, zone.damageType, { basic: false });
              if (zone.slow) applyCC(this, target, { type: 'slow', amount: zone.slow, duration: 0.8 });
            }
          }
        }
        if (zone.healAllies > 0) {
          for (const ally of this.heroes) {
            if (ally.alive && ally.team === zone.team && dist(zone.x, zone.z, ally.pos.x, ally.pos.z) <= zone.radius + 0.5) {
              healUnit(this, owner, ally, zone.healAllies + ally.maxHp * (zone.healPctMaxHp || 0));
            }
          }
        }
        this.events.emit('zoneTick', { x: zone.x, z: zone.z, radius: zone.radius, color: zone.color });
      }
      if (this.time > zone.until) {
        this.events.emit('zoneEnd', { zoneId: zone.id, x: zone.x, z: zone.z });
        this.zones.splice(i, 1);
      }
    }
  }

  castAbility(hero, index, aim = null) {
    return castAbility(this, hero, index, aim);
  }

  // ---------- Player commands ----------
  setPlayerMove(dx, dz) {
    const hero = this.player;
    if (!hero || !hero.alive) return;
    const l = Math.hypot(dx, dz);
    if (l > 0.05) {
      hero.moveIntent = { x: dx / l, z: dz / l };
      hero.moveTarget = null;
      if (hero.recallTimer > 0) {
        hero.recallTimer = 0;
        this.events.emit('recallCancelled', { heroId: hero.id });
      }
    } else {
      hero.moveIntent = { x: 0, z: 0 };
    }
    hero.lastInputAt = this.time;
  }

  setPlayerMoveTarget(x, z) {
    const hero = this.player;
    if (!hero || !hero.alive) return;
    hero.moveIntent = { x: 0, z: 0 };
    const target = { x, z };
    clampToBounds(target, hero.radius);
    hero.moveTarget = target;
    if (hero.recallTimer > 0) {
      hero.recallTimer = 0;
      this.events.emit('recallCancelled', { heroId: hero.id });
    }
    hero.lastInputAt = this.time;
  }

  setPlayerAim(x, z) {
    this.playerAim = { x, z };
    this.playerAimAt = this.time;
  }

  setAutoAttack(enabled) { this.playerAutoAttack = !!enabled; }

  playerAttack() {
    const hero = this.player;
    if (!hero || !hero.alive) return null;
    let target = nearestEnemyHero(this, hero, hero.stats.range * 1.6, { excludeStealth: false });
    if (!target) target = this.basicTargetFor(hero);
    if (!target) {
      this.events.emit('noTarget', {});
      return null;
    }
    hero.forcedTargetId = target.id;
    hero.forcedTargetUntil = this.time + 4;
    if (this.canAttackTarget(hero, target)) {
      hero.attackCd = Math.min(hero.attackCd, 0.08);
    } else {
      hero.moveTarget = { x: target.pos.x, z: target.pos.z };
      this.events.emit('chaseTarget', { targetId: target.id });
    }
    return target.id;
  }

  castPlayerAbility(index) {
    const hero = this.player;
    if (!hero || !hero.alive) return false;
    let aim = null;
    if (this.playerAim && this.time - this.playerAimAt < 1.4) aim = this.playerAim;
    else {
      const target = nearestEnemyHero(this, hero, 18);
      if (target) aim = { x: target.pos.x, z: target.pos.z };
      else {
        const f = { x: Math.sin(hero.facing), z: Math.cos(hero.facing) };
        aim = { x: hero.pos.x + f.x * 8, z: hero.pos.z + f.z * 8 };
      }
    }
    const ok = castAbility(this, hero, index, aim);
    if (ok) this.playerAimAt = -99;
    return ok;
  }

  playerRecall() {
    const hero = this.player;
    if (!hero || !hero.alive || hero.recallTimer > 0) return false;
    hero.recallTimer = MATCH.recallTime;
    this.events.emit('recallStart', { heroId: hero.id, duration: MATCH.recallTime });
    return true;
  }

  // ---------- Shop ----------
  canShop(hero) {
    if (!hero) return false;
    if (!hero.alive) return true;
    const fountain = FOUNTAINS[hero.team];
    return dist(hero.pos.x, hero.pos.z, fountain.x, fountain.z) <= MATCH.shopRadius;
  }

  purchase(hero, itemId) {
    if (!hero) return { ok: false, reason: 'No hero' };
    if (!this.canShop(hero)) {
      this.events.emit('shopDenied', { reason: 'Return to your fountain to purchase.' });
      return { ok: false, reason: 'Return to your fountain to purchase.' };
    }
    const item = ITEM_BY_ID[itemId];
    if (!item) return { ok: false, reason: 'Unknown item' };
    if (hero.items.length >= 6) return { ok: false, reason: 'All six equipment slots are full.' };
    if (item.unique && hero.items.some((it) => it.unique === item.unique)) {
      return { ok: false, reason: `You already own ${item.unique === 'boots' ? 'boots' : 'a unique item'}.` };
    }
    if (hero.gold < item.cost) {
      if (hero.isPlayer) this.events.emit('shopDenied', { reason: 'Not enough gold.' });
      return { ok: false, reason: 'Not enough gold.' };
    }
    hero.gold -= item.cost;
    hero.items.push(item);
    refreshMax(hero);
    this.events.emit('itemPurchased', { heroId: hero.id, itemId: item.id, item, gold: hero.gold });
    if (hero.isPlayer) this.events.emit('announce', { text: item.name.toUpperCase(), sub: 'Equipment purchased', kind: 'item' });
    return { ok: true, item };
  }

  sell(hero, slotIndex) {
    if (!hero || !this.canShop(hero)) return { ok: false, reason: 'Return to your fountain to sell.' };
    const item = hero.items[slotIndex];
    if (!item) return { ok: false, reason: 'Empty slot.' };
    const refund = Math.floor(item.cost * 0.6);
    hero.items.splice(slotIndex, 1);
    hero.gold += refund;
    hero.goldEarned += refund;
    refreshMax(hero);
    this.events.emit('itemSold', { heroId: hero.id, item, refund });
    return { ok: true, refund };
  }

  autoBuy(hero) {
    if (!hero || hero.items.length >= 6) return;
    if (!this.canShop(hero)) return;
    const recommended = RECOMMENDED_ITEMS[hero.cls] || [];
    const candidates = [];
    for (const id of recommended) {
      const item = ITEM_BY_ID[id];
      if (!item) continue;
      if (hero.items.some((it) => it.id === id)) continue;
      if (item.unique && hero.items.some((it) => it.unique === item.unique)) continue;
      candidates.push(item);
    }
    let pick = candidates.find((it) => it.cost <= hero.gold);
    if (!pick) {
      const categoryPref = {
        Tank: ['Defense', 'Movement', 'Jungle'], Fighter: ['Attack', 'Defense', 'Movement'],
        Assassin: ['Attack', 'Movement', 'Jungle'], Mage: ['Magic', 'Movement', 'Defense'],
        Marksman: ['Attack', 'Movement', 'Defense'], Support: ['Magic', 'Defense', 'Movement'],
      }[hero.cls] || [];
      const fallback = ITEMS.filter((it) => categoryPref.includes(it.category) && !hero.items.some((own) => own.id === it.id)
        && !(it.unique && hero.items.some((own) => own.unique === it.unique)) && it.cost <= hero.gold)
        .sort((a, b) => b.cost - a.cost);
      pick = fallback[0];
    }
    if (pick) this.purchase(hero, pick.id);
  }

  updateNexusSurge(dt) {
    if (this.time < MATCH.nexusSurgeAt) return;
    if (!this.nexusSurged) {
      this.nexusSurged = true;
      this.events.emit('announce', {
        text: 'NEXUS SURGE', sub: 'Both Nexuses are crumbling — end it now', kind: 'urgent',
      });
    }
    const drain = MATCH.nexusSurgeDrain * dt;
    let dead = null;
    for (const core of this.cores) {
      if (!core.alive) continue;
      core.hp = Math.max(0, core.hp - core.maxHp * drain);
      if (core.hp > 0.01) continue;
      core.alive = false;
      if (dead) dead.push(core);
      else dead = [core];
    }
    if (!dead) return;
    if (dead.length > 1) {
      const bluePush = this.structuresLost.red;
      const redPush = this.structuresLost.blue;
      const blueWins = bluePush === redPush
        ? this.score.blue >= this.score.red
        : bluePush > redPush;
      this.finish(blueWins ? 'blue' : 'red', 'surge');
    } else {
      this.finish(dead[0].team === 'blue' ? 'red' : 'blue', 'surge');
    }
  }

  finish(winner, reason = 'nexus') {
    if (this.phase === 'ended') return;
    this.phase = 'ended';
    this.winner = winner;
    this.endReason = reason;
    const summary = this.heroes.map((h) => ({
      id: h.id, heroId: h.heroId, name: h.name, title: h.title, team: h.team, cls: h.cls,
      level: h.level, kills: h.kills, deaths: h.deaths, assists: h.assists, cs: h.cs,
      gold: Math.round(h.goldEarned), damage: Math.round(h.heroDamage), taken: Math.round(h.damageTaken),
      isPlayer: h.isPlayer, items: h.items.map((it) => it.id),
    })).sort((a, b) => (b.kills * 3 + b.assists * 1.5 - b.deaths + b.damage / 900 + b.cs * 0.02)
      - (a.kills * 3 + a.assists * 1.5 - a.deaths + a.damage / 900 + a.cs * 0.02));
    const mvp = summary[0];
    this.events.emit('matchEnd', {
      winner, reason, duration: this.time, score: { ...this.score },
      summary, mvp, player: summary.find((s) => s.isPlayer),
      playerWon: this.player.team === winner,
    });
  }
}

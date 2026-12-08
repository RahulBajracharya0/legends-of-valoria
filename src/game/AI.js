import { DIFFICULTY } from '../data/constants.js';
import { LANES, lanePathFor, FOUNTAINS, BUFF_INFO } from '../data/mapData.js';
import { dist } from '../core/util.js';
import { abilityRankFor } from './stats.js';
import { nearestAlly, nearestEnemyHero } from './AbilitySystem.js';

export class AIBrain {
  constructor(match, hero, role, difficulty) {
    this.match = match;
    this.hero = hero;
    this.role = role;
    this.lane = role === 'jungle' || role === 'support' ? 'mid' : role;
    this.cfg = DIFFICULTY[difficulty] || DIFFICULTY.normal;
    this.timer = Math.random() * 0.4;
    this.mode = 'lane';
    this.targetId = null;
    this.retreating = false;
    this.stuckTimer = 0;
    this.lastPos = { x: hero.pos.x, z: hero.pos.z };
    this.desired = null;
    this.jungleCampId = null;
    this.lastAbilityAt = -99;
    this.gankLane = role === 'jungle' ? (Math.random() < 0.5 ? 'top' : 'bottom') : null;
    this.handoff = 0;
  }

  update(dt) {
    if (this.match.phase !== 'playing') return;
    if (!this.hero.alive) { this.mode = 'dead'; return; }
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = this.cfg.reaction * (0.82 + Math.random() * 0.45);
    this.think();
  }

  think() {
    const m = this.match;
    const h = this.hero;
    const now = m.time;
    const hpRatio = h.hp / h.maxHp;
    const fountain = FOUNTAINS[h.team];
    const atBase = dist(h.pos.x, h.pos.z, fountain.x, fountain.z) < 13;

    if (atBase) {
      m.autoBuy(h);
      if (hpRatio < 0.93 || h.mana < h.maxMana * 0.5) {
        this.mode = 'rest';
        h.attackTargetId = null;
        this.desired = { x: fountain.x, z: fountain.z };
        this.applyMove();
        return;
      }
    }

    if (this.retreating && hpRatio > 0.78) this.retreating = false;
    if (hpRatio < this.cfg.retreatHp) this.retreating = true;

    if (this.retreating) {
      this.mode = 'retreat';
      const threat = nearestEnemyHero(m, h, 9, { excludeStealth: true });
      if (threat) this.useDefensive(threat);
      this.desired = { x: fountain.x, z: fountain.z };
      h.attackTargetId = null;
      this.applyMove();
      return;
    }

    const enemyHero = nearestEnemyHero(m, h, this.cfg.vision, { excludeStealth: true });
    const enemyNear = this.countNear('enemy', 'hero', 13);
    const allyNear = this.countNear('ally', 'hero', 13);
    const underThreat = enemyNear > 0 && hpRatio < Math.min(0.55, this.cfg.retreatHp + 0.2);

    if (underThreat && enemyNear > allyNear + 1) {
      this.retreating = true;
      this.mode = 'retreat';
      this.desired = { x: fountain.x, z: fountain.z };
      this.applyMove();
      return;
    }

    if (this.role === 'support') {
      this.supportBehavior(enemyHero, enemyNear, allyNear);
      return;
    }
    if (this.role === 'jungle') {
      this.jungleBehavior(enemyHero, enemyNear, allyNear);
      return;
    }
    this.laneBehavior(enemyHero, enemyNear, allyNear);
  }

  countNear(side, kind, radius) {
    const h = this.hero;
    let count = 0;
    if (kind === 'hero') {
      for (const o of this.match.heroes) {
        if (!o.alive) continue;
        const same = o.team === h.team;
        if (side === 'ally' ? !same || o === h : same) continue;
        if (dist(h.pos.x, h.pos.z, o.pos.x, o.pos.z) <= radius) {
          if (!same && !this.match.isHeroVisibleTo(o, h.team)) continue;
          count++;
        }
      }
    }
    return count;
  }

  alliesNear(radius) {
    return this.match.heroes.filter((o) => o.alive && o.team === this.hero.team && o !== this.hero
      && dist(this.hero.pos.x, this.hero.pos.z, o.pos.x, o.pos.z) <= radius);
  }

  enemyHeroesNear(radius) {
    return this.match.heroes.filter((o) => o.alive && o.team !== this.hero.team
      && this.match.isHeroVisibleTo(o, this.hero.team)
      && dist(this.hero.pos.x, this.hero.pos.z, o.pos.x, o.pos.z) <= radius);
  }

  shouldFight(enemy, enemyNear, allyNear) {
    if (!enemy) return false;
    const h = this.hero;
    const d = dist(h.pos.x, h.pos.z, enemy.pos.x, enemy.pos.z);
    if (d > this.cfg.vision) return false;
    if (enemyNear >= allyNear + 2 && enemy.hp / enemy.maxHp > 0.4) return false;
    if (enemy.hp / enemy.maxHp < 0.32) return true;
    const tower = this.nearestEnemyStructure(enemy.pos, 11);
    if (tower && !this.hasAlliedMinionNear(tower.pos, 12)) {
      if (h.cls !== 'Tank' && h.cls !== 'Fighter') return false;
    }
    if (this.match.time - enemy.lastDamageDealtAt < 2.5 && d < 9) return true;
    return this.cfg.aggression > 0.6 && d < 11;
  }

  laneBehavior(enemyHero, enemyNear, allyNear) {
    const m = this.match;
    const h = this.hero;
    const lane = this.lane;
    h.attackTargetId = null;
    this.mode = 'lane';

    const ownTower = this.nearestOwnTowerWithThreat(lane);
    if (ownTower) {
      const threat = ownTower.threat;
      if (threat) {
        this.mode = 'defend';
        h.attackTargetId = threat.id;
        this.approachAndAttack(threat, 1);
        this.useOffensive(threat, true);
        return;
      }
    }

    if (this.shouldFight(enemyHero, enemyNear, allyNear)) {
      this.mode = 'fight';
      h.attackTargetId = enemyHero.id;
      this.tryKite(enemyHero);
      this.approachAndAttack(enemyHero, 0.92);
      this.useOffensive(enemyHero, false);
      return;
    }

    const enemyMinion = this.nearestEnemyMinion(11);
    if (enemyMinion) {
      this.mode = 'farm';
      h.attackTargetId = enemyMinion.id;
      this.approachAndAttack(enemyMinion, 0.95);
      if (m.time - this.lastAbilityAt > 2.5) this.useFarmingAbility(enemyMinion);
      return;
    }

    const structure = this.nextStructure(lane);
    if (structure) {
      const safe = this.isStructureSafe(structure);
      if (safe) {
        this.mode = 'push';
        h.attackTargetId = structure.id;
        this.approachAndAttack(structure, 0.96);
        return;
      }
      this.mode = 'push';
      h.attackTargetId = null;
      const anchor = this.forwardLanePoint(0.82);
      this.desired = anchor;
      this.applyMove();
      if (this.enemyHeroesNear(7).length) this.useOffensive(this.enemyHeroesNear(7)[0], false);
      return;
    }

    this.mode = 'push';
    const allyMinion = this.nearestAlliedMinion(30);
    if (allyMinion) {
      this.desired = { x: allyMinion.pos.x + 2.5, z: allyMinion.pos.z + 1.2 };
    } else {
      this.desired = this.forwardLanePoint(0.9);
    }
    this.applyMove();
    if (enemyHero && dist(h.pos.x, h.pos.z, enemyHero.pos.x, enemyHero.pos.z) < 10) this.useOffensive(enemyHero, false);
  }

  jungleBehavior(enemyHero, enemyNear, allyNear) {
    const m = this.match;
    const h = this.hero;
    h.attackTargetId = null;
    this.mode = 'jungle';

    if (this.shouldFight(enemyHero, enemyNear, allyNear) && h.hp / h.maxHp > 0.45) {
      this.mode = 'gank';
      h.attackTargetId = enemyHero.id;
      this.approachAndAttack(enemyHero, 0.9);
      this.useOffensive(enemyHero, false);
      return;
    }

    const camp = this.pickCamp();
    if (camp) {
      this.mode = camp.isBoss ? 'objective' : 'jungle';
      h.attackTargetId = camp.id;
      if (dist(h.pos.x, h.pos.z, camp.pos.x, camp.pos.z) < 10) {
        this.approachAndAttack(camp, 0.85);
        if (m.time - this.lastAbilityAt > 1.6) this.useOffensive(camp, false);
        return;
      }
      this.desired = { x: camp.pos.x, z: camp.pos.z };
      this.applyMove();
      return;
    }

    this.gankLane = this.gankLane || 'mid';
    this.lane = this.gankLane;
    this.laneBehavior(enemyHero, enemyNear, allyNear);
    if (Math.random() < 0.012) this.gankLane = m.rng.pick(['top', 'mid', 'bottom']);
  }

  supportBehavior(enemyHero, enemyNear, allyNear) {
    const m = this.match;
    const h = this.hero;
    h.attackTargetId = null;
    this.mode = 'support';

    const wounded = this.alliesNear(16).filter((a) => a.hp / a.maxHp < 0.75)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (wounded) {
      this.trySupportAbility(wounded);
      if (dist(h.pos.x, h.pos.z, wounded.pos.x, wounded.pos.z) > 7) {
        this.desired = { x: wounded.pos.x, z: wounded.pos.z };
        this.applyMove();
        return;
      }
    }

    if (this.shouldFight(enemyHero, enemyNear, allyNear)) {
      this.mode = 'fight';
      h.attackTargetId = enemyHero.id;
      this.tryKite(enemyHero);
      this.approachAndAttack(enemyHero, 0.9);
      this.useOffensive(enemyHero, false);
      return;
    }

    const enemyMinion = this.nearestEnemyMinion(10);
    if (enemyMinion) {
      this.mode = 'farm';
      h.attackTargetId = enemyMinion.id;
      this.approachAndAttack(enemyMinion, 0.9);
      return;
    }

    const ally = this.alliesNear(22).sort((a, b) => {
      const da = dist(h.pos.x, h.pos.z, a.pos.x, a.pos.z);
      const db = dist(h.pos.x, h.pos.z, b.pos.x, b.pos.z);
      return (a.hp / a.maxHp) * 30 + da - ((b.hp / b.maxHp) * 30 + db);
    })[0];
    if (ally) {
      const dx = ally.pos.x - h.pos.x;
      const dz = ally.pos.z - h.pos.z;
      const d = Math.hypot(dx, dz) || 1;
      this.desired = { x: ally.pos.x - (dx / d) * 4.5, z: ally.pos.z - (dz / d) * 4.5 };
      this.applyMove();
      this.trySupportAbility(ally);
      return;
    }
    this.desired = this.forwardLanePoint(0.75);
    this.applyMove();
  }

  applyMove() {
    const h = this.hero;
    if (!this.desired) return;
    h.moveIntent = { x: 0, z: 0 };
    if (dist(h.pos.x, h.pos.z, this.desired.x, this.desired.z) > 0.5) {
      h.moveTarget = { x: this.desired.x, z: this.desired.z };
    } else {
      h.moveTarget = null;
    }
  }

  approachAndAttack(target, rangeFactor = 0.95) {
    const h = this.hero;
    const range = h.stats.range + (target.radius || 1) * 0.6;
    const d = dist(h.pos.x, h.pos.z, target.pos.x, target.pos.z);
    const engageRange = Math.max(1.2, range * rangeFactor);
    if (d > engageRange) {
      const dx = target.pos.x - h.pos.x;
      const dz = target.pos.z - h.pos.z;
      const len = Math.hypot(dx, dz) || 1;
      this.desired = {
        x: target.pos.x - (dx / len) * engageRange * 0.9,
        z: target.pos.z - (dz / len) * engageRange * 0.9,
      };
      this.applyMove();
    } else {
      h.moveTarget = null;
      h.moveIntent = { x: 0, z: 0 };
    }
  }

  tryKite(target) {
    const h = this.hero;
    if (h.stats.range < 5) return;
    const d = dist(h.pos.x, h.pos.z, target.pos.x, target.pos.z);
    if (d < 4.2 && target.stats && target.stats.range < 3) {
      const dx = h.pos.x - target.pos.x;
      const dz = h.pos.z - target.pos.z;
      const len = Math.hypot(dx, dz) || 1;
      this.desired = { x: h.pos.x + (dx / len) * 3, z: h.pos.z + (dz / len) * 3 };
      this.applyMove();
    }
  }

  useDefensive(target) {
    const h = this.hero;
    for (let i = 3; i >= 0; i--) {
      const data = h.data.abilities[i];
      const rank = abilityRankFor(h, i);
      if (rank <= 0 || h.cooldowns[i] > 0 || h.mana < data.mana) continue;
      if (data.type === 'targeted' && data.targeting === 'ally') { if (this.match.castAbility(h, i, null)) return; }
      if (data.type === 'buff') { if (this.match.castAbility(h, i, target.pos)) return; }
      if (data.type === 'self_aoe' && ['Tank', 'Fighter', 'Support'].includes(h.cls) && dist(h.pos.x, h.pos.z, target.pos.x, target.pos.z) < 6) {
        if (this.match.castAbility(h, i, target.pos)) return;
      }
    }
    this.trySupportAbility(h);
  }

  useOffensive(target, defensive) {
    if (!target || !target.alive) return;
    const m = this.match;
    const h = this.hero;
    if (m.time - this.lastAbilityAt < 1.0) return;
    if (Math.random() > this.cfg.abilityChance) return;
    const d = dist(h.pos.x, h.pos.z, target.pos.x, target.pos.z);
    const hpRatio = target.hp / target.maxHp;

    const order = [3, 0, 1, 2];
    for (const i of order) {
      const data = h.data.abilities[i];
      const rank = abilityRankFor(h, i);
      if (rank <= 0 || h.cooldowns[i] > 0 || h.mana < data.mana) continue;
      if (defensive && !data.ultimate && Math.random() < 0.6) continue;
      if (data.ultimate && hpRatio > 0.62 && this.countNear('enemy', 'hero', 8) < 2 && Math.random() < 0.8) continue;
      if (data.targeting === 'ally') continue;
      if (!this.abilityInRange(data, d)) continue;
      if (data.type === 'self_aoe' && d > (data.radius || 6) - 0.8) continue;
      if (data.type === 'buff' && d > 8) continue;
      if (data.type === 'blink' && h.hp / h.maxHp < 0.5) continue;
      if (data.type === 'dash' && d < 1.5) continue;

      const aim = this.aimAt(target, data);
      if (this.match.castAbility(h, i, aim)) {
        this.lastAbilityAt = m.time;
        return;
      }
    }
  }

  useFarmingAbility(target) {
    const m = this.match;
    const h = this.hero;
    if (m.time - this.lastAbilityAt < 2.8) return;
    if (h.mana / h.maxMana < 0.55) return;
    if (Math.random() > this.cfg.abilityChance * 0.55) return;
    const cluster = m.minions.filter((x) => x.alive && x.team !== h.team
      && dist(target.pos.x, target.pos.z, x.pos.x, x.pos.z) < 4);
    for (const i of [0, 1, 2]) {
      const data = h.data.abilities[i];
      if (data.ultimate) continue;
      const rank = abilityRankFor(h, i);
      if (rank <= 0 || h.cooldowns[i] > 0 || h.mana < data.mana) continue;
      if (data.type === 'ground' && cluster.length < 2 && data.radius < 4) continue;
      const d = dist(h.pos.x, h.pos.z, target.pos.x, target.pos.z);
      if (!this.abilityInRange(data, d)) continue;
      if (data.type === 'self_aoe' && d > (data.radius || 5) - 1) continue;
      if (data.type === 'buff' || data.targeting === 'ally') continue;
      const aim = this.aimAt(target, data);
      if (this.match.castAbility(h, i, aim)) {
        this.lastAbilityAt = m.time;
        return;
      }
    }
  }

  trySupportAbility(ally) {
    if (!ally || !ally.alive) return;
    const m = this.match;
    const h = this.hero;
    if (m.time - this.lastAbilityAt < 0.8) return;
    const ratio = ally.hp / ally.maxHp;
    if (ratio > 0.85 && ally !== h) return;
    for (const i of [3, 0, 1, 2]) {
      const data = h.data.abilities[i];
      const rank = abilityRankFor(h, i);
      if (rank <= 0 || h.cooldowns[i] > 0 || h.mana < data.mana) continue;
      const isSupport = data.type === 'targeted' && data.targeting === 'ally' || (data.healAllies || data.shieldAllies || data.heal || data.shield);
      if (!isSupport) continue;
      if (data.ultimate && ratio > 0.5) continue;
      const d = dist(h.pos.x, h.pos.z, ally.pos.x, ally.pos.z);
      if (d > Math.max(data.range || 8, data.radius || 7) + 2) continue;
      if (this.match.castAbility(h, i, ally.pos)) {
        this.lastAbilityAt = m.time;
        return;
      }
    }
  }

  abilityInRange(data, d) {
    if (data.type === 'self_aoe') return d <= (data.radius || 6) + 0.5;
    if (data.type === 'buff') return d <= 9;
    if (data.type === 'dash') return d <= (data.dashRange || 7) + 3;
    if (data.type === 'blink') return d <= (data.range || 9) + 3;
    if (data.type === 'leap') return d <= (data.range || 8);
    if (data.type === 'targeted') return d <= (data.range || 8);
    return d <= (data.range || 10);
  }

  aimAt(target, data) {
    const h = this.hero;
    let tx = target.pos.x;
    let tz = target.pos.z;
    if (target.moveTarget && (data.type === 'skillshot' || data.type === 'ground' || data.type === 'beam')) {
      const speed = data.speed || 26;
      const travel = Math.min(1.1, dist(h.pos.x, h.pos.z, target.pos.x, target.pos.z) / speed);
      const dx = target.moveTarget.x - target.pos.x;
      const dz = target.moveTarget.z - target.pos.z;
      const len = Math.hypot(dx, dz);
      if (len > 0.1) {
        tx += (dx / len) * (target.speed || 7) * travel * 0.7;
        tz += (dz / len) * (target.speed || 7) * travel * 0.7;
      }
    }
    const err = this.cfg.aimError;
    if (err > 0) {
      const scale = dist(h.pos.x, h.pos.z, tx, tz) * 0.15;
      tx += (Math.random() * 2 - 1) * err * scale;
      tz += (Math.random() * 2 - 1) * err * scale;
    }
    return { x: tx, z: tz };
  }

  pickCamp() {
    const m = this.match;
    const h = this.hero;
    const now = m.time;
    const side = h.team === 'blue' ? -1 : 1;
    let best = null, bestScore = Infinity;
    for (const mon of m.monsters) {
      if (!mon.alive) continue;
      if (mon.isBoss) {
        if (h.level < 7) continue;
        if (this.countNear('enemy', 'hero', 18) > 0) continue;
      } else {
        const ownSide = Math.sign(mon.spawnPos.x) === side;
        if (!ownSide && h.level < 9) continue;
      }
      const d = dist(h.pos.x, h.pos.z, mon.pos.x, mon.pos.z);
      let score = d;
      if (mon.buff === 'ember' || mon.buff === 'azure') score -= 10;
      if (mon.isBoss) score += 12;
      if (mon.id === this.jungleCampId) score -= 4;
      if (score < bestScore) { bestScore = score; best = mon; }
    }
    if (best) this.jungleCampId = best.id;
    return best;
  }

  nextStructure(lane) {
    const h = this.hero;
    const enemyTeam = h.team === 'blue' ? 'red' : 'blue';
    const towers = this.match.towers.filter((t) => t.alive && !t.protected && t.team === enemyTeam && t.lane === lane)
      .sort((a, b) => {
        const da = dist(h.pos.x, h.pos.z, a.pos.x, a.pos.z);
        const db = dist(h.pos.x, h.pos.z, b.pos.x, b.pos.z);
        return da - db;
      });
    if (towers.length) return towers[0];
    return this.match.cores.find((c) => c.alive && c.team === enemyTeam) || null;
  }

  nearestEnemyStructure(pos, radius) {
    let best = null, bestD = radius;
    for (const t of this.match.towers) {
      if (!t.alive || t.protected || t.team === this.hero.team) continue;
      const d = dist(pos.x, pos.z, t.pos.x, t.pos.z);
      if (d < bestD) { bestD = d; best = t; }
    }
    return best;
  }

  isStructureSafe(structure) {
    if (!structure) return false;
    if (structure.kind === 'core') {
      return this.hasAlliedMinionNear(structure.pos, 14) || this.enemyHeroesNear(14).length === 0;
    }
    const tower = this.nearestEnemyStructure(structure.pos, 11);
    if (!tower) return true;
    if (this.hasAlliedMinionNear(tower.pos, 12)) return true;
    return this.hero.hp / this.hero.maxHp > 0.75 && this.hero.cls === 'Tank';
  }

  hasAlliedMinionNear(pos, radius) {
    return this.match.minions.some((m) => m.alive && m.team === this.hero.team && dist(pos.x, pos.z, m.pos.x, m.pos.z) <= radius);
  }

  nearestEnemyMinion(radius) {
    const h = this.hero;
    let best = null, bestD = radius;
    for (const m of this.match.minions) {
      if (!m.alive || m.team === h.team) continue;
      const d = dist(h.pos.x, h.pos.z, m.pos.x, m.pos.z);
      if (d < bestD) { bestD = d; best = m; }
    }
    return best;
  }

  nearestAlliedMinion(radius) {
    const h = this.hero;
    let best = null, bestD = radius;
    for (const m of this.match.minions) {
      if (!m.alive || m.team !== h.team) continue;
      const d = dist(h.pos.x, h.pos.z, m.pos.x, m.pos.z);
      if (d < bestD) { bestD = d; best = m; }
    }
    return best;
  }

  nearestOwnTowerWithThreat(lane) {
    const h = this.hero;
    const towers = this.match.towers.filter((t) => t.alive && t.team === h.team && t.lane === lane);
    for (const t of towers) {
      const enemyMinion = this.match.minions.find((m) => m.alive && m.team !== h.team && dist(t.pos.x, t.pos.z, m.pos.x, m.pos.z) < 10);
      const enemyHero = this.enemyHeroesNear(12).find((e) => dist(t.pos.x, t.pos.z, e.pos.x, e.pos.z) < 11);
      const threat = enemyHero || enemyMinion;
      if (threat) return { tower: t, threat };
    }
    return null;
  }

  forwardLanePoint(t = 0.85) {
    const h = this.hero;
    const lane = this.lane === 'jungle' || this.lane === 'support' ? 'mid' : this.lane;
    const path = lanePathFor(h.team, lane);
    let bestIdx = 0, bestD = Infinity;
    for (let i = 0; i < path.length; i++) {
      const d = dist(h.pos.x, h.pos.z, path[i][0], path[i][1]);
      if (d < bestD) { bestD = d; bestIdx = i; }
    }
    let idx = Math.min(path.length - 1, bestIdx + 1);
    if (bestD > 18) idx = bestIdx;
    const p = path[idx];
    return { x: p[0], z: p[1] };
  }
}

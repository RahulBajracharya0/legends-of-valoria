import assert from 'node:assert/strict';
import { Match } from '../src/game/Match.js';
import { Minion } from '../src/game/entities.js';
import { applyDamage } from '../src/game/combat.js';

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, error: error.message });
  }
}

const freshMatch = () => new Match({ playerHeroId: 'kael', difficulty: 'normal', seed: 7 });
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function addMinion(match, team, lane, type, x, z) {
  const minion = new Minion({ team, lane, type, wave: 1, path: [[x, z], [x, z]] });
  minion.pos.x = x;
  minion.pos.z = z;
  match.register(minion);
  match.minions.push(minion);
  return minion;
}

test('inner tower is shielded until its outer tower falls', () => {
  const m = freshMatch();
  m.updateStructureProtection();
  const outer = m.towers.find((t) => t.id === 'blue-mid-1');
  const inner = m.towers.find((t) => t.id === 'blue-mid-2');
  const red = m.heroes.find((h) => h.team === 'red');
  assert.equal(inner.protected, true, 'inner tower should start shielded');

  const hp = inner.hp;
  applyDamage(m, red, inner, 600, 'physical');
  assert.equal(inner.hp, hp, 'shielded tower took damage');

  outer.alive = false;
  m.updateStructureProtection();
  assert.equal(inner.protected, false, 'inner tower stayed shielded after outer fell');
  applyDamage(m, red, inner, 600, 'physical');
  assert.ok(inner.hp < hp, 'inner tower did not take damage after unlocking');
});

test('minions ignore shielded towers when choosing a structure', () => {
  const m = freshMatch();
  m.updateStructureProtection();
  const outer = m.towers.find((t) => t.id === 'blue-mid-1');
  const inner = m.towers.find((t) => t.id === 'blue-mid-2');
  const minion = addMinion(m, 'red', 'mid', 'melee', inner.pos.x - 5, inner.pos.z);
  assert.equal(m.nearestEnemyStructureForMinion(minion), null, 'minion targeted a shielded tower');
  outer.alive = false;
  m.updateStructureProtection();
  assert.equal(m.nearestEnemyStructureForMinion(minion), inner, 'minion did not target inner tower after unlock');
});

test('siege minions spawn every third wave', () => {
  const m = freshMatch();
  m.spawnWave(2);
  assert.equal(m.minions.filter((x) => x.type === 'siege').length, 0, 'siege spawned too early');
  m.spawnWave(3);
  const siege = m.minions.filter((x) => x.type === 'siege');
  assert.equal(siege.length, 6, `expected 6 siege minions, got ${siege.length}`);
  assert.ok(siege.every((x) => x.structureMultiplier === 1.8), 'siege missing structure multiplier');
});

test('siege minions hit structures harder than ranged minions', () => {
  const m = freshMatch();
  const tower = m.towers.find((t) => t.id === 'blue-mid-1');
  const siege = addMinion(m, 'red', 'mid', 'siege', tower.pos.x + 5, tower.pos.z);
  const ranged = addMinion(m, 'red', 'mid', 'ranged', tower.pos.x + 5, tower.pos.z);
  m.minionAttack(siege, tower);
  m.minionAttack(ranged, tower);
  const shots = m.projectiles.slice(-2);
  assert.ok(shots[0].damage > siege.attack * 1.5, 'siege shot missing structure bonus');
  assert.ok(Math.abs(shots[1].damage - ranged.attack) < 1e-6, 'ranged shot should have no structure bonus');
});

test('hero damage pulls nearby enemy minions onto the attacker', () => {
  const m = freshMatch();
  const attacker = m.heroes.find((h) => h.team === 'red');
  const victim = addMinion(m, 'blue', 'mid', 'melee', 0, 0);
  const ally = addMinion(m, 'blue', 'mid', 'melee', 3, 0);
  attacker.pos.x = 6;
  attacker.pos.z = 0;
  applyDamage(m, attacker, victim, 20, 'physical');
  assert.equal(ally.aggroTargetId, attacker.id, 'nearby minion did not take aggro');
  m.updateMinions(1 / 60);
  assert.equal(ally.targetId, attacker.id, 'minion did not switch to the attacking hero');
});

test('minions separate instead of stacking on the same spot', () => {
  const m = freshMatch();
  const a = addMinion(m, 'blue', 'mid', 'melee', 0, 0);
  const b = addMinion(m, 'blue', 'mid', 'melee', 0.05, 0);
  m.separateMinions();
  const d = dist2(a.pos, b.pos);
  const minD = (a.radius + b.radius) * 0.85;
  assert.ok(d >= minD - 0.06, `minions still stacked (d=${d.toFixed(2)}, min=${minD.toFixed(2)})`);
});

let failed = 0;
for (const r of results) {
  if (r.ok) console.log(`PASS  ${r.name}`);
  else { failed += 1; console.log(`FAIL  ${r.name}\n      ${r.error}`); }
}
console.log(`\n${results.length - failed}/${results.length} phase 2 checks passed`);
if (failed) process.exit(1);

import assert from 'node:assert/strict';
import { Match } from '../src/game/Match.js';
import { MAP_BOUNDS, OBSTACLES } from '../src/data/mapData.js';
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

test('map bounds clamp positions', () => {
  const m = freshMatch();
  m.player.pos.x = 500;
  m.player.pos.z = -500;
  m.resolveHeroCollisions(m.player);
  assert.ok(m.player.pos.x <= MAP_BOUNDS.maxX - m.player.radius + 1e-4, 'x not clamped');
  assert.ok(m.player.pos.z >= MAP_BOUNDS.minZ + m.player.radius - 1e-4, 'z not clamped');
});

test('heroes cannot stand inside obstacle rocks', () => {
  const m = freshMatch();
  const o = OBSTACLES[0];
  m.player.pos.x = o.x;
  m.player.pos.z = o.z;
  m.resolveHeroCollisions(m.player);
  const d = Math.hypot(m.player.pos.x - o.x, m.player.pos.z - o.z);
  assert.ok(d >= o.r + m.player.radius * 0.85 - 0.05, `penetrated obstacle, distance ${d}`);
});

test('heroes cannot stand inside towers', () => {
  const m = freshMatch();
  const tower = m.towers.find((t) => t.id === 'blue-mid-1');
  m.player.pos.x = tower.pos.x;
  m.player.pos.z = tower.pos.z;
  m.resolveHeroCollisions(m.player);
  const d = dist2(m.player.pos, tower.pos);
  assert.ok(d >= tower.radius * 0.92 + m.player.radius - 0.05, `penetrated tower, distance ${d}`);
});

test('minions collide with towers and obstacles', () => {
  const m = freshMatch();
  const tower = m.towers.find((t) => t.id === 'blue-mid-1');
  const o = OBSTACLES[0];
  const minion = new Minion({ team: 'red', lane: 'mid', type: 'melee', wave: 1, path: [[0, 0], [0, 0]] });
  m.register(minion);
  m.minions.push(minion);
  minion.pos.x = tower.pos.x;
  minion.pos.z = tower.pos.z;
  m.resolveUnitCollisions(minion);
  assert.ok(dist2(minion.pos, tower.pos) >= tower.radius * 0.92 + minion.radius * 0.85 - 0.05, 'minion inside tower');
  minion.pos.x = o.x;
  minion.pos.z = o.z;
  m.resolveUnitCollisions(minion);
  const d = Math.hypot(minion.pos.x - o.x, minion.pos.z - o.z);
  assert.ok(d >= o.r + minion.radius * 0.85 - 0.05, `minion inside obstacle, distance ${d}`);
});

test('tower locks onto enemy hero and ignores out-of-range heroes', () => {
  const m = freshMatch();
  const tower = m.towers.find((t) => t.id === 'blue-mid-1');
  const red = m.heroes.find((h) => h.team === 'red');
  red.pos.x = tower.pos.x + 5;
  red.pos.z = tower.pos.z;
  m.updateTowers(1 / 60);
  assert.equal(tower.targetId, red.id, 'tower did not lock the nearby hero');

  const farTower = m.towers.find((t) => t.id === 'blue-top-1');
  const other = m.heroes.filter((h) => h.team === 'red')[1];
  other.pos.x = farTower.pos.x + farTower.range + other.radius + 2;
  other.pos.z = farTower.pos.z;
  m.updateTowers(1 / 60);
  assert.notEqual(farTower.targetId, other.id, 'tower targeted an out-of-range hero');
});

test('tower dive aggro overrides minion priority for a short window', () => {
  const m = freshMatch();
  const tower = m.towers.find((t) => t.id === 'blue-mid-1');
  const red = m.heroes.find((h) => h.team === 'red');
  const ally = m.heroes.find((h) => h.team === 'blue' && h !== m.player);
  red.pos.x = tower.pos.x + 5;
  red.pos.z = tower.pos.z;
  ally.pos.x = tower.pos.x + 2;
  ally.pos.z = tower.pos.z + 1;
  applyDamage(m, red, ally, 25, 'physical');
  assert.equal(tower.aggroTargetId, red.id, 'tower did not record dive aggro');

  const minion = new Minion({ team: 'red', lane: 'mid', type: 'melee', wave: 1, path: [[0, 0], [0, 0]] });
  minion.pos.x = tower.pos.x - 4;
  minion.pos.z = tower.pos.z;
  m.register(minion);
  m.minions.push(minion);
  m.updateTowers(1 / 60);
  assert.equal(tower.targetId, red.id, 'minion stole aggro during the dive window');

  tower.aggroUntil = 0;
  m.updateTowers(1 / 60);
  assert.equal(tower.targetId, minion.id, 'tower did not fall back to minion priority');
});

test('hero slides around an obstacle instead of passing through it', () => {
  const m = freshMatch();
  const hero = m.player;
  const o = OBSTACLES[0];
  const zLane = o.z + 0.9;
  hero.pos.x = o.x - (o.r + hero.radius + 5);
  hero.pos.z = zLane;
  m.setPlayerMoveTarget(o.x + o.r + hero.radius + 5, zLane);
  let crossed = false;
  for (let i = 0; i < 900; i++) {
    m.updateHero(hero, 1 / 60);
    const d = Math.hypot(hero.pos.x - o.x, hero.pos.z - o.z);
    assert.ok(d >= o.r + hero.radius * 0.85 - 0.06, `hero penetrated obstacle at step ${i} (d=${d.toFixed(2)})`);
    if (hero.pos.x > o.x + o.r + hero.radius) { crossed = true; break; }
  }
  assert.ok(crossed, 'hero did not navigate around the obstacle');
});

let failed = 0;
for (const r of results) {
  if (r.ok) console.log(`PASS  ${r.name}`);
  else { failed += 1; console.log(`FAIL  ${r.name}\n      ${r.error}`); }
}
console.log(`\n${results.length - failed}/${results.length} phase 1 checks passed`);
if (failed) process.exit(1);

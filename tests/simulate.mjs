import { Match } from '../src/game/Match.js';
import { EventBus } from '../src/core/EventBus.js';

const bus = new EventBus();
const events = [];
bus.on('*', ({ type, payload }) => {
  if (['matchEnd', 'announce', 'heroDeath', 'towerDestroyed', 'monsterDeath'].includes(type)) {
    events.push({ t: Number(payload?.duration?.toFixed?.(1) ?? 0), type, text: payload?.text || '', winner: payload?.winner, team: payload?.team, heroId: payload?.heroId });
  }
});
const match = new Match({ playerHeroId: process.argv[2] || 'kael', difficulty: process.argv[3] || 'normal', events: bus, seed: 42 });
match.start();
const seconds = Number(process.argv[4] || 300);
const dt = 1 / 30;
let steps = 0;
const t0 = Date.now();
while (match.time < seconds && match.phase === 'playing') {
  match.update(dt);
  steps++;
  if (steps % 1800 === 0) {
    console.log(`t=${match.time.toFixed(0)}s score=${match.score.blue}:${match.score.red} towersLost=${match.structuresLost.blue}/${match.structuresLost.red} minions=${match.minions.filter(m=>m.alive).length} player=${Math.round(match.player.hp)}/${Math.round(match.player.maxHp)} lvl=${match.player.level} gold=${Math.round(match.player.gold)}`);
  }
}
const elapsed = ((Date.now() - t0) / 1000).toFixed(2);
console.log('---RESULT---');
console.log({ phase: match.phase, winner: match.winner, time: match.time.toFixed(1), score: match.score, structures: match.structuresLost, elapsed });
console.log('heroes:', match.heroes.map(h => ({ name: h.name, team: h.team, lvl: h.level, kda: `${h.kills}/${h.deaths}/${h.assists}`, cs: h.cs, role: h.role, lane: h.lane, items: h.items.length, alive: h.alive })));
console.log('cores:', match.cores.map(c => ({ team: c.team, hp: Math.round(c.hp) })));
console.log('towers alive:', match.towers.filter(t => t.alive).length);
console.log('events sample:', events.slice(-30));

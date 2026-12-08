const BLUE_POOL = ['kael', 'seraphine', 'lyra', 'vex', 'elowen', 'thorn', 'mirelle', 'flint', 'aeris'];
const RED_POOL = ['brann', 'ignis', 'flint', 'nyra', 'aurelius', 'mirelle', 'thorn', 'vex', 'aeris'];

function fill(pool, used, count, rng) {
  const out = [];
  const bag = [...pool];
  while (bag.length) {
    const i = Math.floor((rng ? rng.next() : Math.random()) * bag.length);
    const id = bag.splice(i, 1)[0];
    if (used.has(id)) continue;
    used.add(id);
    out.push(id);
    if (out.length >= count) break;
  }
  return out;
}

export function buildLineups(playerHeroId, rng = null) {
  const used = new Set([playerHeroId]);
  const blue = [playerHeroId, ...fill(BLUE_POOL, used, 4, rng)];
  const allIds = ['thorn', 'mirelle', 'kael', 'brann', 'vex', 'nyra', 'seraphine', 'ignis', 'lyra', 'flint', 'elowen', 'aurelius', 'aeris'];
  const red = fill(RED_POOL, used, 5, rng);
  while (red.length < 5) {
    const next = allIds.find((id) => !used.has(id));
    if (!next) break;
    used.add(next);
    red.push(next);
  }
  return { blue, red };
}

export function pickRoles(heroes, availableRoles) {
  const roles = [...availableRoles];
  const prefs = {
    Assassin: ['jungle', 'mid', 'top'],
    Support: ['support', 'bottom', 'mid'],
    Mage: ['mid', 'bottom', 'support'],
    Marksman: ['bottom', 'mid'],
    Tank: ['top', 'support', 'jungle'],
    Fighter: ['top', 'jungle', 'mid'],
  };
  const assignments = [];
  for (const hero of heroes) {
    const p = prefs[hero.cls] || [];
    let role = p.find((r) => roles.includes(r));
    if (!role) role = roles[0];
    if (role) roles.splice(roles.indexOf(role), 1);
    assignments.push({ hero, role: role || 'mid' });
  }
  return assignments;
}

const P = {
  sword: '<path d="M14.5 3.5 20 4l.5 5.5L9 21l-4 1 1-4L17.5 6.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m5 19 2 2M4.5 14.5l5 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  shield: '<path d="M12 2.8 20 6v5.4c0 5.1-3.2 8.6-8 10.5-4.8-1.9-8-5.4-8-10.5V6l8-3.2Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 6v10M8.5 9h7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
  burst: '<path d="m12 2 1.4 5.4L18 4l-2.2 5.2 5.7.8-5.2 2.6 3.4 4.6-5.4-1.6.5 5.7-3-4.9-3 4.9.5-5.7-5.4 1.6 3.4-4.6L2.5 10l5.7-.8L6 4l4.6 3.4L12 2Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
  flame: '<path d="M13 2c.5 3-1.8 4.3-1.8 6.6 0 1 .6 1.8 1.5 2.2-.1-2 1-3.1 2.1-4.1 2.1 2 3.2 4.3 3.2 6.8A6 6 0 0 1 12 21a6 6 0 0 1-6-6.4c0-3.7 2.4-6.2 4-8.7C11.3 4.3 12.5 3 13 2Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  wave: '<path d="M2 8c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3M2 13c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3M2 18c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  star: '<path d="m12 2.5 2.9 5.9 6.6.9-4.8 4.6 1.2 6.6-5.9-3.1-5.9 3.1 1.2-6.6L2.5 9.3l6.6-.9L12 2.5Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  arrow: '<path d="M4 20 20 4M9 4h11v11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 20 9 15" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  dash: '<path d="m4 5 7 7-7 7M12 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  hammer: '<path d="M14.5 3 21 9.5 18 12.5 11.5 6 14.5 3ZM11 6.5 17.5 13 8 22.5 4.5 19 11 6.5Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  vortex: '<path d="M21 12a9 9 0 1 1-3.2-6.9M17 12a5 5 0 1 1-1.8-3.8M13 12a1 1 0 1 1-.4-.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  heal: '<path d="M12 20s-8-4.6-8-10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.4-8 10-8 10Z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 8v6M9 11h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  eye: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  smoke: '<path d="M4 17c0-2 1.5-3 3-3 .2-2.5 2.2-4 4.5-4 2.2 0 4 1.5 4.4 3.5.4-.2.8-.3 1.3-.3 1.8 0 3.3 1.4 3.3 3.2S18.9 20 17 20H7c-1.7 0-3-1.3-3-3ZM7 9c0-1.7 1.3-3 3-3M13 4c1.7 0 3 1.3 3 3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
  trap: '<path d="M12 3v18M4 8l16 8M20 8 4 16M8 4l8 16M16 4 8 20" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="m12 2 1.5 3h-3L12 2Zm0 20 1.5-3h-3L12 22Z" fill="currentColor"/>',
  swirl: '<path d="M3 12c0-4 3-7 7-7 3.3 0 6 2.4 6 5.4 0 2.4-1.9 4.3-4.2 4.3-1.9 0-3.4-1.4-3.4-3.2 0-1.4 1-2.6 2.4-2.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M21 12c0 5-4 8-9 8-2.4 0-4.6-.8-6.2-2.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  claw: '<path d="M5 21c0-6 3-12 9-17M10 21c0-6 2-11 7-15M15 21c0-4 1.5-8 5-11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  crown: '<path d="m3 8 4 3 5-7 5 7 4-3-2 10H5L3 8Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="15" r="1.4" fill="currentColor"/>',
  boot: '<path d="M7 3v9l-3 4v5h16v-4c-4 0-6-2-7-5l-1-9H7Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 12h4" stroke="currentColor" stroke-width="1.6"/>',
  orb: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="currentColor" opacity=".5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" stroke-width="1.4"/>',
  skull: '<path d="M12 2a8 8 0 0 0-8 8c0 2.6 1.2 4.4 3 5.7V19h3v2h4v-2h3v-3.3c1.8-1.3 3-3.1 3-5.7a8 8 0 0 0-8-8Z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="10" r="1.4" fill="currentColor"/><circle cx="15" cy="10" r="1.4" fill="currentColor"/><path d="M11 15h2" stroke="currentColor" stroke-width="1.5"/>',
  bolt: '<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  sun: '<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  target: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke="currentColor" stroke-width="1.5"/>',
  anchor: '<path d="M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM12 7v14M5 12H3c0 5 4 8 9 8s9-3 9-8h-2M7 9l5 3 5-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  feather: '<path d="M20 4c-7 0-13 5-13 12l-3 4M7 16c1-6 6-10 11-10M9 12h6M11 8h5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  chain: '<path d="M9 15l6-6M7.5 12.5 5 15a3.5 3.5 0 0 0 5 5l2.5-2.5M16.5 11.5 19 9a3.5 3.5 0 0 0-5-5l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  gem: '<path d="m12 2 7 5-2.5 12L12 22l-4.5-3L5 7l7-5Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M5 7h14M12 2v20" stroke="currentColor" stroke-width="1.2" opacity=".7"/>',
};

const ALIAS = {
  shield: 'shield', guard: 'shield', fortress: 'shield', sanctuary: 'shield', bulwark: 'shield',
  sword: 'sword', slash: 'sword', blade: 'sword', greatsword: 'sword',
  quake: 'burst', sunder: 'burst', bloom: 'burst', burst: 'burst',
  flame: 'flame', fire: 'flame', wall: 'flame', cinder: 'flame', phoenix: 'flame', ember: 'flame',
  wave: 'wave', tide: 'wave', undertow: 'wave', bubble: 'orb',
  star: 'star', requiem: 'star', bind: 'chain', blink: 'star', dawn: 'sun', sun: 'sun',
  arrow: 'arrow', barrage: 'arrow', snipe: 'target', ricochet: 'arrow',
  dash: 'dash', step: 'dash', charge: 'dash', grapple: 'dash', leap: 'dash', roll: 'swirl', wind: 'swirl',
  hammer: 'hammer', warcry: 'burst',
  vortex: 'vortex', tidecall: 'vortex', maelstrom: 'vortex',
  fang: 'claw', mark: 'target', execute: 'target', trap: 'trap', caltrops: 'trap', snare: 'trap',
  heal: 'heal', gift: 'heal', field: 'heal', lifebloom: 'heal',
  smoke: 'smoke', veil: 'smoke',
  petal: 'feather', waltz: 'swirl',
  bolt: 'bolt', pull: 'chain', aura: 'burst', wisp: 'orb',
  boot: 'boot', crown: 'crown', orb: 'orb', staff: 'bolt', claw: 'claw', gem: 'gem', anchor: 'anchor',
  skull: 'skull', eye: 'eye', feather: 'feather', chain: 'chain', target: 'target', sun: 'sun',
};

export function iconSvg(name, size = 24, cls = '') {
  const key = ALIAS[name] || (P[name] ? name : 'star');
  const base = P[key] || P.star;
  return `<svg class="icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${base}</svg>`;
}

export function classIcon(cls, size = 18) {
  const map = { Tank: 'shield', Fighter: 'sword', Assassin: 'fang', Mage: 'star', Marksman: 'bow', Support: 'heal' };
  return iconSvg(map[cls] || 'star', size);
}

const UI = {
  play: '<path d="M8 5v14l11-7L8 5Z" fill="currentColor"/>',
  users: '<circle cx="9" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.2 3.2 0 0 1 0 6.3M17 14c2.8.3 4.5 2.4 4.5 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 13v5M8 21h8M9 18h6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  shop: '<path d="M3 7h18l-1.5 13h-15L3 7Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 9V6a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  recall: '<path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v5h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  scoreboard: '<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3 9h18M8 9v11M16 9v11" stroke="currentColor" stroke-width="1.4" opacity=".7"/>',
  settings: '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M19 13.5v-3l-2-.5a7 7 0 0 0-.7-1.7l1.1-1.8-2.1-2.1-1.8 1.1a7 7 0 0 0-1.7-.7L11.5 2h-3l-.5 2a7 7 0 0 0-1.7.7L4.5 3.6 2.4 5.7l1.1 1.8a7 7 0 0 0-.7 1.7L1 9.5v3l2 .5a7 7 0 0 0 .7 1.7l-1.1 1.8 2.1 2.1 1.8-1.1a7 7 0 0 0 1.7.7l.5 2h3l.5-2a7 7 0 0 0 1.7-.7l1.8 1.1 2.1-2.1-1.1-1.8a7 7 0 0 0 .7-1.7l2-.5Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" transform="translate(1 1) scale(.92)"/>',
  close: '<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  coin: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 6v12M9 8.5h4.2a2.2 2.2 0 0 1 0 4.4H9.5h4a2.1 2.1 0 0 1 0 4.2H9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
  back: '<path d="m14 6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  check: '<path d="m4 12 5.5 5.5L20 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  clock: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  volume: '<path d="M4 9h3l4-3v12l-4-3H4V9ZM15 9a4 4 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  sliders: '<path d="M4 7h16M4 17h16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="9" cy="7" r="2.2" fill="currentColor"/><circle cx="15" cy="17" r="2.2" fill="currentColor"/>',
  info: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 11v6M12 7.5v.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  home: '<path d="m3 11 9-8 9 8M5 10v10h5v-6h4v6h5V10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  skull: P.skull,
  target: P.target,
  gem: P.gem,
  sword: P.sword,
  shield: P.shield,
  eye: P.eye,
  plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  minus: '<path d="M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  chevron: '<path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
};

export function uiIcon(name, size = 20) {
  const path = UI[name] || UI.info;
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
}

export function abilityIcon(ability, size = 40) {
  return iconSvg(ability.icon, size);
}

export function itemIcon(item, size = 36) {
  return iconSvg(item.icon, size);
}

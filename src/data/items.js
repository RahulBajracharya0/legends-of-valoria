export const ITEMS = [
  {
    id: 'ironblade', name: 'Ironblade', category: 'Attack', cost: 720, icon: 'sword',
    desc: 'A dependable forged blade for early skirmishes.',
    stats: { attack: 35 },
  },
  {
    id: 'duelists-edge', name: "Duelist's Edge", category: 'Attack', cost: 1780, icon: 'sword',
    desc: 'Sharpened for those who live by the auto-attack.',
    stats: { attack: 68, attackSpeed: 0.12 },
  },
  {
    id: 'stormreaver', name: 'Stormreaver', category: 'Attack', cost: 2480, icon: 'sword',
    desc: 'A storm-forged cleaver that quickens the hand.',
    stats: { attack: 96, attackSpeed: 0.16, speed: 0.25 },
  },
  {
    id: 'serrated-fang', name: 'Serrated Fang', category: 'Attack', cost: 1560, icon: 'fang',
    desc: 'Every cut opens a little wider. Grants life steal.',
    stats: { attack: 52, lifesteal: 0.12 },
  },
  {
    id: 'apprentice-tome', name: 'Apprentice Tome', category: 'Magic', cost: 640, icon: 'orb',
    desc: 'A first grimoire, humming with borrowed power.',
    stats: { magic: 42, mana: 90 },
  },
  {
    id: 'arcane-scepter', name: 'Arcane Scepter', category: 'Magic', cost: 1760, icon: 'staff',
    desc: 'Focuses raw arcana into a biting edge.',
    stats: { magic: 84, mana: 180, cdr: 0.1 },
  },
  {
    id: 'void-crown', name: 'Void Crown', category: 'Magic', cost: 2620, icon: 'crown',
    desc: 'A circlet of dead stars. Magic surges through the wearer.',
    stats: { magic: 145, mana: 260, cdr: 0.15 },
  },
  {
    id: 'oracle-orb', name: 'Oracle Orb', category: 'Magic', cost: 1180, icon: 'orb',
    desc: 'Restores mana and sharpens spellwork.',
    stats: { magic: 52, manaRegen: 5, cdr: 0.08, mr: 18 },
  },
  {
    id: 'ironhide-vest', name: 'Ironhide Vest', category: 'Defense', cost: 820, icon: 'shield',
    desc: 'Layered hide and iron plates. Simple, effective.',
    stats: { armor: 38, hp: 180 },
  },
  {
    id: 'sylvan-mail', name: 'Sylvan Mail', category: 'Defense', cost: 1700, icon: 'shield',
    desc: 'Living bark woven into armor that mends its bearer.',
    stats: { armor: 58, mr: 30, hp: 320, hpRegen: 5 },
  },
  {
    id: 'aegis-plate', name: 'Aegis Plate', category: 'Defense', cost: 2520, icon: 'shield',
    desc: 'The full panoply of a Valorian sentinel.',
    stats: { armor: 82, mr: 55, hp: 520, hpRegen: 7 },
  },
  {
    id: 'menders-charm', name: "Mender's Charm", category: 'Defense', cost: 980, icon: 'heal',
    desc: 'A warm charm that closes wounds between fights.',
    stats: { hp: 280, hpRegen: 12, mr: 18 },
  },
  {
    id: 'trailblazer-boots', name: 'Trailblazer Boots', category: 'Movement', cost: 700, icon: 'boot', unique: 'boots',
    desc: 'Sturdy boots for crossing the lanes quickly.',
    stats: { speed: 1.0 },
  },
  {
    id: 'swiftwind-greaves', name: 'Swiftwind Greaves', category: 'Movement', cost: 1220, icon: 'boot', unique: 'boots',
    desc: 'Featherlight greaves that hasten every step and shot.',
    stats: { speed: 1.55, attackSpeed: 0.1 },
  },
  {
    id: 'runebound-boots', name: 'Runebound Boots', category: 'Movement', cost: 1120, icon: 'boot', unique: 'boots',
    desc: 'Runed soles that quicken spellcasting.',
    stats: { speed: 1.2, cdr: 0.1 },
  },
  {
    id: 'hunters-talisman', name: "Hunter's Talisman", category: 'Jungle', cost: 860, icon: 'claw',
    desc: 'A jungle charm that sharpens strikes and sustains the hunt.',
    stats: { attack: 22, hp: 200, hpRegen: 4, cdr: 0.06 },
  },
  {
    id: 'beastheart', name: 'Beastheart', category: 'Jungle', cost: 1640, icon: 'claw',
    desc: 'The still-warm heart of a great beast. Grants resilience.',
    stats: { hp: 420, armor: 28, speed: 0.4, attack: 18 },
  },
  {
    id: 'wardens-censer', name: "Warden's Censer", category: 'Magic', cost: 1540, icon: 'staff',
    desc: 'A censer that strengthens both healing and holy fire.',
    stats: { magic: 70, hp: 220, cdr: 0.08 },
  },
];

export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const ITEM_CATEGORIES = ['All', 'Attack', 'Magic', 'Defense', 'Movement', 'Jungle'];

export const RECOMMENDED_ITEMS = {
  Tank: ['trailblazer-boots', 'ironhide-vest', 'sylvan-mail', 'aegis-plate'],
  Fighter: ['ironblade', 'trailblazer-boots', 'duelists-edge', 'sylvan-mail', 'stormreaver'],
  Assassin: ['ironblade', 'serrated-fang', 'swiftwind-greaves', 'duelists-edge', 'stormreaver'],
  Mage: ['apprentice-tome', 'runebound-boots', 'arcane-scepter', 'void-crown', 'wardens-censer'],
  Marksman: ['ironblade', 'swiftwind-greaves', 'duelists-edge', 'serrated-fang', 'stormreaver'],
  Support: ['apprentice-tome', 'runebound-boots', 'oracle-orb', 'wardens-censer', 'menders-charm'],
};

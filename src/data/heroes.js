export const HEROES = [
  {
    id: 'thorn', name: 'Thorn', title: 'The Bastion Warden', cls: 'Tank', difficulty: 1,
    lane: 'top',
    lore: 'An ancient stoneward bred to hold the line when the first Valorian gates fell. Thorn does not chase glory; glory breaks against him.',
    visual: { primary: 0x5d7550, secondary: 0x9a7d4a, accent: 0x7dffb0, skin: 0x8b8a7c, hair: 0x2f3b28, style: 'shield', build: 1.18, horns: true },
    base: { hp: 1180, hpRegen: 13, mana: 430, manaRegen: 7, attack: 72, magic: 0, armor: 56, mr: 50, speed: 6.9, range: 2.5, attackSpeed: 0.85 },
    growth: { hp: 154, hpRegen: 2.2, mana: 22, manaRegen: 0.55, attack: 5.2, armor: 6.2, mr: 5.2, attackSpeed: 0.012 },
    abilities: [
      {
        name: 'Bulwark', type: 'buff', icon: 'shield', desc: 'Raise a living bulwark, gaining a shield that absorbs damage. Nearby enemies are slowed.',
        cooldown: 10, mana: 60, shield: [140, 188, 236, 284, 332], shieldPctMaxHp: 0.07, duration: 3.2, radius: 5, cc: { type: 'slow', amount: 0.3, duration: 1.6 },
      },
      {
        name: 'Seismic Slam', type: 'self_aoe', icon: 'quake', desc: 'Slam the earth, damaging and stunning all nearby enemies.',
        cooldown: 8, mana: 70, radius: 5.6, damage: [70, 108, 146, 184, 222], scaling: 0.028, scalingStat: 'maxHp', damageType: 'magic', cc: { type: 'stun', duration: 0.75 },
      },
      {
        name: 'Guardian Charge', type: 'dash', icon: 'charge', desc: 'Charge forward, crushing enemies at the destination and slowing them.',
        cooldown: 12, mana: 60, dashRange: 8, radius: 3.4, damage: [70, 102, 134, 166, 198], scaling: 0.65, scalingStat: 'ad', damageType: 'physical', cc: { type: 'slow', amount: 0.35, duration: 1.2 },
      },
      {
        name: 'Fortress Eternal', type: 'self_aoe', icon: 'fortress', ultimate: true, desc: 'Become an unbreakable fortress: massive shield, shockwave damage and a long stun.',
        cooldown: 55, mana: 130, radius: 7.5, damage: [210, 330, 450], scaling: 0.045, scalingStat: 'maxHp', damageType: 'magic', cc: { type: 'stun', duration: 1.1 }, shield: [320, 470, 620], shieldPctMaxHp: 0.1, duration: 4.5,
      },
    ],
  },
  {
    id: 'mirelle', name: 'Mirelle', title: 'Voice of the Deep', cls: 'Tank', difficulty: 2, lane: 'bottom',
    lore: 'The last tide-priestess of a drowned kingdom, Mirelle bends riverwater into shields and riptides. Every wave remembers those who wronged her people.',
    visual: { primary: 0x1f6f78, secondary: 0x6fe7d8, accent: 0x9ffcff, skin: 0x7fd8cc, hair: 0x123f45, style: 'orb', build: 1.02, crown: true },
    base: { hp: 1080, hpRegen: 11, mana: 500, manaRegen: 8, attack: 64, magic: 35, armor: 46, mr: 55, speed: 7, range: 4.2, attackSpeed: 0.82 },
    growth: { hp: 142, hpRegen: 2, mana: 28, manaRegen: 0.7, attack: 4.4, magic: 4, armor: 5.4, mr: 5.8, attackSpeed: 0.011 },
    abilities: [
      {
        name: 'Undertow', type: 'skillshot', icon: 'wave', desc: 'Send a rolling current that damages and slows the first enemies it strikes.',
        cooldown: 7, mana: 55, range: 11, speed: 24, radius: 1.1, damage: [80, 118, 156, 194, 232], scaling: 0.7, scalingStat: 'ap', damageType: 'magic', cc: { type: 'slow', amount: 0.4, duration: 1.8 },
      },
      {
        name: 'Bubble Aegis', type: 'targeted', icon: 'bubble', targeting: 'ally', desc: 'Encase the most wounded ally in a protective bubble.',
        cooldown: 12, mana: 65, range: 12, shield: [180, 245, 310, 375, 440], shieldPctMaxHp: 0.05, duration: 3.2,
      },
      {
        name: 'Riptide', type: 'self_aoe', icon: 'tide', desc: 'Release a circular riptide, damaging and heavily slowing nearby enemies.',
        cooldown: 10, mana: 70, radius: 6, damage: [70, 102, 134, 166, 198], scaling: 0.5, scalingStat: 'ap', damageType: 'magic', cc: { type: 'slow', amount: 0.45, duration: 2 },
      },
      {
        name: 'Maelstrom', type: 'ground', icon: 'vortex', ultimate: true, desc: 'Summon a maelstrom at a target area, damaging and stunning all caught within.',
        cooldown: 60, mana: 140, range: 13, radius: 7, delay: 0.8, damage: [300, 430, 560], scaling: 0.9, scalingStat: 'ap', damageType: 'magic', cc: { type: 'stun', duration: 1.1 },
      },
    ],
  },
  {
    id: 'kael', name: 'Kael', title: 'Blade of Dawn', cls: 'Fighter', difficulty: 1, lane: 'top',
    lore: 'A disgraced royal guard who carries the first ray of sunrise in his greatblade. Kael fights best when the odds are worst.',
    visual: { primary: 0xc9a24a, secondary: 0xf5e6b8, accent: 0xffb347, skin: 0xe0b48c, hair: 0x3a2618, style: 'greatsword', build: 1.06, cape: true },
    base: { hp: 990, hpRegen: 9, mana: 400, manaRegen: 6.5, attack: 88, magic: 0, armor: 38, mr: 34, speed: 7.4, range: 2.8, attackSpeed: 0.92 },
    growth: { hp: 128, hpRegen: 1.7, mana: 20, manaRegen: 0.5, attack: 7.2, armor: 4.4, mr: 3.8, attackSpeed: 0.016 },
    abilities: [
      {
        name: 'Sunlit Slash', type: 'skillshot', icon: 'slash', desc: 'Unleash a crescent of dawnfire that cuts through the first enemy struck.',
        cooldown: 6, mana: 45, range: 9, speed: 30, radius: 0.9, damage: [90, 128, 166, 204, 242], scaling: 0.95, scalingStat: 'ad', damageType: 'physical',
      },
      {
        name: 'Rising Guard', type: 'buff', icon: 'guard', desc: 'Assume a guarding stance, gaining a shield and bonus attack for a short time.',
        cooldown: 13, mana: 55, shield: [100, 140, 180, 220, 260], duration: 4, attackPct: 0.22, speedPct: 0.08,
      },
      {
        name: 'Dawnstep', type: 'dash', icon: 'step', desc: 'Dash through the battlefield, damaging enemies where you land.',
        cooldown: 9, mana: 50, dashRange: 7.5, radius: 3.2, damage: [70, 100, 130, 160, 190], scaling: 0.8, scalingStat: 'ad', damageType: 'physical', attackSpeedPct: 0.2, duration: 2.5,
      },
      {
        name: 'Solar Execution', type: 'targeted', icon: 'execute', ultimate: true, targetLowest: true, desc: 'Condemn a nearby enemy to the dawn. Deals bonus damage for every drop of health they are missing.',
        cooldown: 50, mana: 110, range: 9, damage: [280, 400, 520], scaling: 1.2, scalingStat: 'ad', damageType: 'physical', executeBonus: 0.22, executeCap: [280, 420, 560],
      },
    ],
  },
  {
    id: 'brann', name: 'Brann', title: 'The Ironbreaker', cls: 'Fighter', difficulty: 2, lane: 'top',
    lore: 'A mountain clansman who shattered his own king\'s gate to prove it could be done. Brann sells his hammer to the highest cause, but never his word.',
    visual: { primary: 0x7b4a35, secondary: 0xc27b4a, accent: 0xff9d5c, skin: 0xcaa07a, hair: 0x5a2417, style: 'hammer', build: 1.24, beard: true, horns: true },
    base: { hp: 1040, hpRegen: 10, mana: 390, manaRegen: 6, attack: 92, magic: 0, armor: 42, mr: 32, speed: 7.2, range: 2.7, attackSpeed: 0.86 },
    growth: { hp: 136, hpRegen: 1.9, mana: 18, manaRegen: 0.45, attack: 7.5, armor: 4.8, mr: 3.4, attackSpeed: 0.014 },
    abilities: [
      {
        name: 'Hammerfall', type: 'ground', icon: 'hammer', desc: 'Smash a targeted area, damaging and slowing enemies within.',
        cooldown: 8, mana: 60, range: 8.5, radius: 4.4, delay: 0.55, damage: [80, 115, 150, 185, 220], scaling: 0.85, scalingStat: 'ad', damageType: 'physical', cc: { type: 'slow', amount: 0.35, duration: 1.6 },
      },
      {
        name: 'War Cry', type: 'buff', icon: 'warcry', desc: 'Roar defiance, gaining a shield, movement speed and attack power.',
        cooldown: 14, mana: 55, shield: [90, 125, 160, 195, 230], duration: 4, attackPct: 0.24, speedPct: 0.14,
      },
      {
        name: 'Grapple Line', type: 'dash', icon: 'grapple', desc: 'Hook and charge toward the target direction, stunning enemies at the impact point.',
        cooldown: 11, mana: 60, dashRange: 8, radius: 2.8, damage: [90, 125, 160, 195, 230], scaling: 0.75, scalingStat: 'ad', damageType: 'physical', cc: { type: 'stun', duration: 0.65 },
      },
      {
        name: 'Earthsunder', type: 'ground', icon: 'sunder', ultimate: true, desc: 'Split the battlefield with a colossal hammer blow, stunning all foes in a wide area.',
        cooldown: 62, mana: 130, range: 11, radius: 7.2, delay: 0.7, damage: [320, 450, 580], scaling: 1.1, scalingStat: 'ad', damageType: 'physical', cc: { type: 'stun', duration: 1.2 },
      },
    ],
  },
  {
    id: 'vex', name: 'Vex', title: 'Nightstalker', cls: 'Assassin', difficulty: 2, lane: 'jungle',
    lore: 'A blade-for-hire from the Umbral Court, Vex collects secrets as eagerly as coin. His shadow always arrives a heartbeat before he does.',
    visual: { primary: 0x2b2440, secondary: 0x7b5cff, accent: 0xc6a6ff, skin: 0xbfa8c9, hair: 0x191526, style: 'daggers', build: 0.94, hood: true, scarf: true },
    base: { hp: 800, hpRegen: 7, mana: 390, manaRegen: 6.5, attack: 96, magic: 20, armor: 30, mr: 30, speed: 7.9, range: 2.5, attackSpeed: 1.02 },
    growth: { hp: 98, hpRegen: 1.2, mana: 19, manaRegen: 0.5, attack: 8.2, armor: 3.2, mr: 3.2, attackSpeed: 0.02 },
    abilities: [
      {
        name: 'Shadow Fang', type: 'skillshot', icon: 'fang', desc: 'Hurl a phantom fang that tears through the first enemy it touches.',
        cooldown: 5.5, mana: 40, range: 10, speed: 32, radius: 0.8, damage: [85, 120, 155, 190, 225], scaling: 0.95, scalingStat: 'ad', damageType: 'physical',
      },
      {
        name: 'Smoke Veil', type: 'buff', icon: 'smoke', desc: 'Vanish in shadow, becoming concealed and greatly increasing movement speed.',
        cooldown: 16, mana: 50, duration: 2.8, stealth: true, speedPct: 0.35, cleanse: true,
      },
      {
        name: 'Umbral Leap', type: 'leap', icon: 'leap', desc: 'Leap to the nearest enemy hero, striking all foes at the landing point.',
        cooldown: 10, mana: 55, range: 9, radius: 3.4, damage: [90, 125, 160, 195, 230], scaling: 0.85, scalingStat: 'ad', damageType: 'physical', cc: { type: 'slow', amount: 0.3, duration: 1.2 },
      },
      {
        name: 'Death Mark', type: 'targeted', icon: 'mark', ultimate: true, targetLowest: true, desc: 'Brand a foe for death, dealing heavy damage that grows as their health falls.',
        cooldown: 45, mana: 110, range: 8, damage: [300, 430, 560], scaling: 1.3, scalingStat: 'ad', damageType: 'physical', executeBonus: 0.25, executeCap: [300, 450, 600],
      },
    ],
  },
  {
    id: 'nyra', name: 'Nyra', title: 'Crimson Whisper', cls: 'Assassin', difficulty: 2, lane: 'jungle',
    lore: 'Once a court dancer, Nyra traded her name for a blade that drinks. She hears the heartbeat of every rival on the field.',
    visual: { primary: 0x6a1632, secondary: 0xe0476e, accent: 0xff99b3, skin: 0xe8c3b0, hair: 0x1e1118, style: 'blades', build: 0.9, cape: true, scarf: true },
    base: { hp: 820, hpRegen: 7.5, mana: 400, manaRegen: 7, attack: 90, magic: 25, armor: 29, mr: 31, speed: 7.8, range: 2.6, attackSpeed: 1.0 },
    growth: { hp: 102, hpRegen: 1.3, mana: 20, manaRegen: 0.55, attack: 7.8, armor: 3.1, mr: 3.3, attackSpeed: 0.018 },
    abilities: [
      {
        name: 'Blood Petal', type: 'skillshot', icon: 'petal', desc: 'Fling a razor petal that drains life from the first enemy struck.',
        cooldown: 6, mana: 45, range: 10, speed: 30, radius: 0.85, damage: [80, 112, 144, 176, 208], scaling: 0.75, scalingStat: 'ap', damageType: 'magic', lifesteal: 0.35,
      },
      {
        name: 'Crimson Waltz', type: 'dash', icon: 'waltz', desc: 'Whirl through a short distance, cutting enemies and healing from the dance.',
        cooldown: 10, mana: 55, dashRange: 7, radius: 3.5, damage: [70, 100, 130, 160, 190], scaling: 0.6, scalingStat: 'ap', damageType: 'magic', lifesteal: 0.3,
      },
      {
        name: 'Sanguine Veil', type: 'buff', icon: 'veil', desc: 'Wrap yourself in crimson mist, restoring health and gaining movement speed.',
        cooldown: 15, mana: 55, heal: [120, 165, 210, 255, 300], healPctMaxHp: 0.06, duration: 3, speedPct: 0.25,
      },
      {
        name: 'Scarlet Bloom', type: 'ground', icon: 'bloom', ultimate: true, desc: 'Carpet a target area in blood roses. Enemies are damaged, slowed, and finished if near death.',
        cooldown: 55, mana: 120, range: 10, radius: 6, delay: 0.6, damage: [300, 430, 560], scaling: 0.9, scalingStat: 'ap', damageType: 'magic', executeBonus: 0.2, executeCap: [300, 450, 600], cc: { type: 'slow', amount: 0.4, duration: 1.8 },
      },
    ],
  },
  {
    id: 'seraphine', name: 'Seraphine', title: 'Starweaver', cls: 'Mage', difficulty: 2, lane: 'mid',
    lore: 'Seraphine reads the sky like a ledger and writes catastrophe into it. The constellations obey her, though never kindly.',
    visual: { primary: 0x2f2a6d, secondary: 0x8f7bff, accent: 0xfff0a8, skin: 0xd8b9e8, hair: 0xbfa7ff, style: 'staff', build: 0.95, crown: true, cape: true },
    base: { hp: 780, hpRegen: 6.5, mana: 540, manaRegen: 9, attack: 55, magic: 92, armor: 25, mr: 32, speed: 7.1, range: 6.2, attackSpeed: 0.82 },
    growth: { hp: 96, hpRegen: 1.1, mana: 34, manaRegen: 0.9, attack: 3.5, magic: 8.8, armor: 2.8, mr: 3.2, attackSpeed: 0.012 },
    abilities: [
      {
        name: 'Starfall', type: 'ground', icon: 'star', desc: 'Call a shard of starlight down on a target area, damaging all enemies within.',
        cooldown: 7, mana: 60, range: 12, radius: 4.2, delay: 0.45, damage: [90, 128, 166, 204, 242], scaling: 0.75, scalingStat: 'ap', damageType: 'magic',
      },
      {
        name: 'Astral Bind', type: 'skillshot', icon: 'bind', desc: 'Cast a binding star that roots the first enemy struck.',
        cooldown: 11, mana: 65, range: 12, speed: 26, radius: 0.9, damage: [70, 102, 134, 166, 198], scaling: 0.5, scalingStat: 'ap', damageType: 'magic', cc: { type: 'root', duration: 1.3 },
      },
      {
        name: 'Starlight Step', type: 'blink', icon: 'blink', desc: 'Blink toward a chosen point, releasing a small nova where you reappear.',
        cooldown: 13, mana: 60, range: 9, radius: 3, damage: [60, 88, 116, 144, 172], scaling: 0.4, scalingStat: 'ap', damageType: 'magic',
      },
      {
        name: 'Cosmic Requiem', type: 'ground', icon: 'requiem', ultimate: true, desc: 'Silence the sky and drop a constellation on a vast area, stunning all foes.',
        cooldown: 70, mana: 150, range: 16, radius: 8, delay: 1.0, damage: [380, 540, 700], scaling: 1.1, scalingStat: 'ap', damageType: 'magic', cc: { type: 'stun', duration: 1 },
      },
    ],
  },
  {
    id: 'ignis', name: 'Ignis', title: 'The Ember Sage', cls: 'Mage', difficulty: 1, lane: 'mid',
    lore: 'Ignis carries the last hearthflame of a burned library. He remembers every word that fire took, and answers with fire of his own.',
    visual: { primary: 0x7d2b12, secondary: 0xff7436, accent: 0xffd166, skin: 0xd99b6e, hair: 0xff5b24, style: 'staff', build: 1.0, beard: true, cape: true },
    base: { hp: 800, hpRegen: 7, mana: 520, manaRegen: 8.5, attack: 56, magic: 88, armor: 26, mr: 30, speed: 7.1, range: 6, attackSpeed: 0.84 },
    growth: { hp: 100, hpRegen: 1.2, mana: 32, manaRegen: 0.8, attack: 3.6, magic: 8.4, armor: 2.9, mr: 3, attackSpeed: 0.012 },
    abilities: [
      {
        name: 'Firebolt', type: 'skillshot', icon: 'fire', desc: 'Hurl a searing bolt of flame at the first enemy in its path.',
        cooldown: 5, mana: 50, range: 11, speed: 34, radius: 0.85, damage: [90, 126, 162, 198, 234], scaling: 0.8, scalingStat: 'ap', damageType: 'magic',
      },
      {
        name: 'Flame Wall', type: 'ground', icon: 'wall', desc: 'Ignite a patch of ground. Enemies inside are burned and slowed over time.',
        cooldown: 13, mana: 70, range: 11, radius: 5.5, delay: 0.3, damage: [50, 72, 94, 116, 138], scaling: 0.3, scalingStat: 'ap', damageType: 'magic',
        zone: { duration: 4, tick: 0.5, damage: [20, 30, 40, 50, 60], scaling: 0.12, damageType: 'magic', slow: 0.22 },
      },
      {
        name: 'Cinder Dash', type: 'dash', icon: 'cinder', desc: 'Blink forward in a trail of cinders, scorching enemies you pass through.',
        cooldown: 9, mana: 55, dashRange: 7, radius: 3, damage: [70, 100, 130, 160, 190], scaling: 0.6, scalingStat: 'ap', damageType: 'magic',
      },
      {
        name: 'Phoenix Storm', type: 'self_aoe', icon: 'phoenix', ultimate: true, desc: 'Unleash a phoenix around yourself, damaging and slowing all nearby enemies while mending your wounds.',
        cooldown: 60, mana: 140, radius: 8, damage: [320, 460, 600], scaling: 1.0, scalingStat: 'ap', damageType: 'magic', cc: { type: 'slow', amount: 0.3, duration: 2 }, heal: [100, 180, 260], healPctMaxHp: 0.08,
      },
    ],
  },
  {
    id: 'lyra', name: 'Lyra', title: 'Moonlit Ranger', cls: 'Marksman', difficulty: 2, lane: 'bottom',
    lore: 'A warden of the Silverwood who hunts by moonlight and measures every shot in heartbeats. Her arrows never miss twice.',
    visual: { primary: 0x214d3f, secondary: 0x66d6b0, accent: 0xd8fff2, skin: 0xe8c7a8, hair: 0xd7e8ff, style: 'bow', build: 0.92, hood: true, cape: true },
    base: { hp: 810, hpRegen: 7, mana: 420, manaRegen: 7, attack: 91, magic: 0, armor: 27, mr: 28, speed: 7.2, range: 7.6, attackSpeed: 0.95 },
    growth: { hp: 100, hpRegen: 1.2, mana: 20, manaRegen: 0.5, attack: 7.8, armor: 3, mr: 3, attackSpeed: 0.019 },
    abilities: [
      {
        name: 'Piercing Arrow', type: 'skillshot', icon: 'arrow', desc: 'Loose an arrow that pierces up to three enemies in a line.',
        cooldown: 6, mana: 45, range: 14, speed: 38, radius: 0.85, pierce: 3, damage: [95, 130, 165, 200, 235], scaling: 1.0, scalingStat: 'ad', damageType: 'physical',
      },
      {
        name: 'Frost Trap', type: 'ground', icon: 'trap', desc: 'Place a freezing trap that roots enemies caught in its bloom.',
        cooldown: 12, mana: 55, range: 10, radius: 3.6, delay: 0.4, damage: [60, 85, 110, 135, 160], scaling: 0.4, scalingStat: 'ad', damageType: 'physical', cc: { type: 'root', duration: 1.2 },
      },
      {
        name: 'Windstride', type: 'dash', icon: 'wind', desc: 'Spring forward on the wind, gaining a burst of attack speed.',
        cooldown: 10, mana: 45, dashRange: 7, radius: 2.4, damage: [40, 58, 76, 94, 112], scaling: 0.3, scalingStat: 'ad', damageType: 'physical', attackSpeedPct: 0.3, duration: 3,
      },
      {
        name: 'Celestial Barrage', type: 'beam', icon: 'barrage', ultimate: true, desc: 'Channel the moon into a piercing beam that devastates everything in a long line.',
        cooldown: 55, mana: 120, range: 17, width: 2.4, damage: [330, 470, 610], scaling: 1.3, scalingStat: 'ad', damageType: 'physical', cc: { type: 'slow', amount: 0.3, duration: 1.5 },
      },
    ],
  },
  {
    id: 'flint', name: 'Flint', title: 'Powderhawk', cls: 'Marksman', difficulty: 1, lane: 'bottom',
    lore: 'A sky-pirate who traded a wing for a gun that never jams. Flint claims every horizon is one good shot away.',
    visual: { primary: 0x5a3a1e, secondary: 0xd98b3a, accent: 0xffe08a, skin: 0xc79067, hair: 0x2a1a12, style: 'gun', build: 1.0, hat: true, scarf: true },
    base: { hp: 840, hpRegen: 7.2, mana: 400, manaRegen: 6.5, attack: 95, magic: 0, armor: 28, mr: 27, speed: 7.2, range: 7.2, attackSpeed: 0.93 },
    growth: { hp: 104, hpRegen: 1.25, mana: 18, manaRegen: 0.45, attack: 8.1, armor: 3.1, mr: 2.9, attackSpeed: 0.018 },
    abilities: [
      {
        name: 'Ricochet Shot', type: 'skillshot', icon: 'ricochet', desc: 'Fire a trick bullet that punches through up to two enemies.',
        cooldown: 5.5, mana: 40, range: 11, speed: 30, radius: 0.9, pierce: 2, damage: [90, 124, 158, 192, 226], scaling: 0.9, scalingStat: 'ad', damageType: 'physical',
      },
      {
        name: 'Caltrops', type: 'ground', icon: 'caltrops', desc: 'Scatter caltrops over an area, slowing and bleeding enemies who linger.',
        cooldown: 11, mana: 55, range: 9, radius: 4, delay: 0.3, damage: [50, 70, 90, 110, 130], scaling: 0.35, scalingStat: 'ad', damageType: 'physical',
        zone: { duration: 3, tick: 0.5, damage: [15, 22, 29, 36, 43], scaling: 0.1, damageType: 'physical', slow: 0.35 },
      },
      {
        name: 'Combat Roll', type: 'dash', icon: 'roll', desc: 'Roll away from danger with a quick burst of movement.',
        cooldown: 8, mana: 40, dashRange: 6.5, radius: 2.2, damage: [40, 55, 70, 85, 100], scaling: 0.3, scalingStat: 'ad', damageType: 'physical',
      },
      {
        name: 'Deadeye', type: 'beam', icon: 'snipe', ultimate: true, desc: 'Take the perfect shot: a devastating long-range round that executes wounded targets.',
        cooldown: 50, mana: 110, range: 20, width: 1.4, damage: [360, 500, 640], scaling: 1.4, scalingStat: 'ad', damageType: 'physical', executeBonus: 0.15, executeCap: [360, 520, 680],
      },
    ],
  },
  {
    id: 'elowen', name: 'Elowen', title: 'Verdant Grace', cls: 'Support', difficulty: 1, lane: 'support',
    lore: 'A grove-keeper whose songs make wounds remember how to close. Elowen believes no victory is worth a field of graves.',
    visual: { primary: 0x2f613d, secondary: 0x8fe38f, accent: 0xe4ffd0, skin: 0xd8ba9a, hair: 0x7c5a38, style: 'staff', build: 0.94, crown: true, cape: true },
    base: { hp: 900, hpRegen: 9, mana: 520, manaRegen: 9, attack: 60, magic: 70, armor: 31, mr: 36, speed: 7.3, range: 5.6, attackSpeed: 0.85 },
    growth: { hp: 118, hpRegen: 1.6, mana: 30, manaRegen: 0.9, attack: 4.2, magic: 6.4, armor: 3.6, mr: 4, attackSpeed: 0.012 },
    abilities: [
      {
        name: 'Lifebloom', type: 'targeted', icon: 'heal', targeting: 'ally', desc: 'Send a bloom of healing light to the most wounded ally.',
        cooldown: 7, mana: 60, range: 12, heal: [150, 205, 260, 315, 370], healPctMaxHp: 0.09,
      },
      {
        name: 'Bramble Snare', type: 'ground', icon: 'snare', desc: 'Grow a cage of brambles that roots enemies in a target area.',
        cooldown: 11, mana: 60, range: 10, radius: 3.6, delay: 0.5, damage: [60, 84, 108, 132, 156], scaling: 0.4, scalingStat: 'ap', damageType: 'magic', cc: { type: 'root', duration: 1.4 },
      },
      {
        name: "Nature's Gift", type: 'targeted', icon: 'gift', targeting: 'ally', desc: 'Bless an ally with a shield and a surge of movement speed.',
        cooldown: 12, mana: 65, range: 12, shield: [170, 225, 280, 335, 390], shieldPctMaxHp: 0.05, duration: 3, speedPct: 0.3,
      },
      {
        name: 'Bloomfield', type: 'self_aoe', icon: 'field', ultimate: true, desc: 'Flood the battlefield with life, healing all nearby allies and leaving a healing grove.',
        cooldown: 65, mana: 130, radius: 9, healAllies: [250, 380, 510], healPctMaxHp: 0.1,
        zone: { duration: 5, tick: 1, healAllies: [35, 55, 75], healPctMaxHp: 0.015 },
      },
    ],
  },
  {
    id: 'aurelius', name: 'Aurelius', title: 'Dawn Herald', cls: 'Support', difficulty: 2, lane: 'support',
    lore: 'The last herald of the sun-god walks without a temple, carrying dawn in his palms. Where he stands, the fallen rise again.',
    visual: { primary: 0x6b5a1c, secondary: 0xf2d56a, accent: 0xfff8c8, skin: 0xd7b98f, hair: 0xf5e6b8, style: 'orb', build: 1.0, halo: true, cape: true },
    base: { hp: 880, hpRegen: 8.5, mana: 540, manaRegen: 9.5, attack: 62, magic: 72, armor: 30, mr: 38, speed: 7.2, range: 5.8, attackSpeed: 0.84 },
    growth: { hp: 114, hpRegen: 1.5, mana: 32, manaRegen: 1, attack: 4.3, magic: 6.6, armor: 3.5, mr: 4.2, attackSpeed: 0.012 },
    abilities: [
      {
        name: 'Radiant Bolt', type: 'skillshot', icon: 'bolt', desc: 'Cast a spear of sunlight that damages and slows the first enemy struck.',
        cooldown: 6, mana: 55, range: 11, speed: 30, radius: 0.9, damage: [80, 112, 144, 176, 208], scaling: 0.65, scalingStat: 'ap', damageType: 'magic', cc: { type: 'slow', amount: 0.3, duration: 1.2 },
      },
      {
        name: 'Sanctuary', type: 'self_aoe', icon: 'sanctuary', desc: 'Consecrate the ground, shielding every nearby ally.',
        cooldown: 14, mana: 75, radius: 7, shieldAllies: [100, 140, 180, 220, 260], shieldPctMaxHp: 0.04, duration: 3,
      },
      {
        name: 'Luminous Pull', type: 'skillshot', icon: 'pull', desc: 'Snare a foe in chains of light, rooting and damaging them.',
        cooldown: 11, mana: 65, range: 10, speed: 26, radius: 0.9, damage: [70, 98, 126, 154, 182], scaling: 0.5, scalingStat: 'ap', damageType: 'magic', cc: { type: 'root', duration: 1 },
      },
       {
         name: 'Dawnbreak', type: 'self_aoe', icon: 'dawn', ultimate: true, desc: 'Break the dawn around you, searing enemies while restoring all nearby allies.',
         cooldown: 65, mana: 140, radius: 10, damage: [250, 370, 490], scaling: 0.8, scalingStat: 'ap', damageType: 'magic', healAllies: [180, 280, 380], healPctMaxHp: 0.08,
       },
     ],
   },
   {
     id: 'aeris', name: 'Aeris', title: 'The Skybound Blade', cls: 'Mage', difficulty: 2, lane: 'mid',
     lore: 'A storm-forged duelist who traded her wings for a blade of living wind. Aeris descends on any who would chain the open sky.',
     visual: { primary: 0x1166ee, secondary: 0x223355, accent: 0x44ddff, skin: 0xffddaa, hair: 0x0b1a3a, style: 'glaive', build: 0.98, wings: true, crown: true },
     base: { hp: 1010, hpRegen: 9, mana: 520, manaRegen: 8, attack: 62, magic: 42, armor: 40, mr: 52, speed: 7.3, range: 4.6, attackSpeed: 0.8 },
     growth: { hp: 132, hpRegen: 1.8, mana: 30, manaRegen: 0.75, attack: 4.2, magic: 4, armor: 4.8, mr: 5.2, attackSpeed: 0.011 },
     abilities: [
       {
         name: 'Wind Shear', type: 'skillshot', icon: 'wind', desc: 'Launch a crescent of razor wind that cuts and slows the first enemies it strikes.',
         cooldown: 6.5, mana: 50, range: 10, speed: 28, radius: 0.95, damage: [85, 120, 155, 190, 225], scaling: 0.7, scalingStat: 'ap', damageType: 'magic', cc: { type: 'slow', amount: 0.3, duration: 1.4 },
       },
       {
         name: 'Skyward Step', type: 'dash', icon: 'dash', desc: 'Ride the gale to a new position, cutting enemies where you land.',
         cooldown: 9, mana: 55, dashRange: 7.5, radius: 2.8, damage: [60, 90, 120, 150, 180], scaling: 0.5, scalingStat: 'ap', damageType: 'magic',
       },
       {
         name: 'Aegis Gale', type: 'buff', icon: 'shield', desc: 'Wrap yourself in a cyclone of wind, gaining a shield while nearby enemies are slowed.',
         cooldown: 13, mana: 65, radius: 5, shield: [120, 160, 200, 240, 280], shieldPctMaxHp: 0.05, duration: 3.4, cc: { type: 'slow', amount: 0.3, duration: 1.6 },
       },
       {
         name: 'Tempest Crown', type: 'ground', icon: 'vortex', ultimate: true, desc: 'Call down a roaring tempest at a target area, damaging and stunning all caught within.',
         cooldown: 60, mana: 140, range: 13, radius: 6.5, delay: 0.8, damage: [290, 415, 540], scaling: 0.9, scalingStat: 'ap', damageType: 'magic', cc: { type: 'stun', duration: 1 },
       },
     ],
   },
];

export const HERO_BY_ID = Object.fromEntries(HEROES.map((h) => [h.id, h]));

export const AI_PICK_POOL = {
  blue: ['kael', 'seraphine', 'lyra', 'vex'],
  red: ['brann', 'ignis', 'flint', 'nyra', 'elowen'],
};

export function getAbility(heroId, idx) {
  return HERO_BY_ID[heroId]?.abilities[idx];
}

export function abilityRank(heroLevel, isUltimate) {
  if (isUltimate) {
    if (heroLevel < 4) return 0;
    return Math.min(3, 1 + Math.floor((heroLevel - 4) / 4));
  }
  return Math.min(5, 1 + Math.floor((heroLevel - 1) / 3));
}

export function abilityValue(ability, rank, key = 'damage') {
  const arr = ability[key];
  if (!arr) return 0;
  if (!Array.isArray(arr)) return arr;
  const idx = ability.ultimate ? Math.min(arr.length - 1, Math.max(0, rank - 1)) : Math.min(arr.length - 1, Math.max(0, rank - 1));
  return arr[idx] ?? arr[arr.length - 1] ?? 0;
}

export const PASSIVES = {
  thorn: {
    name: 'Living Bulwark', icon: 'shield',
    desc: 'Below 35% health, Thorn takes 10% less damage.',
    lowHp: 0.35, damageReduction: 0.10,
  },
  mirelle: {
    name: 'Tidal Grace', icon: 'wave',
    desc: 'Healing or shielding an ally grants both of you 12% move speed for 2s.',
    speedPct: 0.12, duration: 2,
  },
  kael: {
    name: 'Dawnbrand', icon: 'sword',
    desc: 'Every third basic attack deals 30% bonus damage.',
    every: 3, bonus: 0.30,
  },
  brann: {
    name: 'Momentum', icon: 'hammer',
    desc: 'After casting an ability, your next basic attack within 3s deals 35% bonus damage.',
    bonus: 0.35, window: 3,
  },
  vex: {
    name: "Predator's Eye", icon: 'eye',
    desc: 'Deals 15% more damage to enemies below 40% health.',
    threshold: 0.40, bonus: 0.15,
  },
  nyra: {
    name: 'Crimson Thirst', icon: 'claw',
    desc: 'Basic attacks heal for 14% of damage dealt while below 60% health.',
    threshold: 0.60, lifesteal: 0.14,
  },
  seraphine: {
    name: 'Stellar Echo', icon: 'star',
    desc: 'Every third ability cast deals 18% bonus damage.',
    every: 3, bonus: 0.18,
  },
  ignis: {
    name: 'Fire Within', icon: 'flame',
    desc: 'Casting an ability grants 15% move speed for 2s.',
    speedPct: 0.15, duration: 2,
  },
  lyra: {
    name: 'Moonlit Focus', icon: 'target',
    desc: 'Standing still for 1.2s grants 15% attack speed until you move.',
    stillTime: 1.2, attackSpeedPct: 0.15,
  },
  flint: {
    name: 'Powderhawk', icon: 'target',
    desc: 'Deals 12% more damage to enemies farther than 4.5 units away.',
    minRange: 4.5, bonus: 0.12,
  },
  elowen: {
    name: 'Verdant Blessing', icon: 'heal',
    desc: 'Healing or shielding an ally also grants them 8% damage reduction for 3s.',
    damageReduction: 0.08, duration: 3,
  },
  aurelius: {
    name: 'Solar Aura', icon: 'sun',
    desc: 'Allied heroes within 8 units take 6% less damage.',
    radius: 8, damageReduction: 0.06,
  },
};

export function passiveFor(heroId) {
  return PASSIVES[heroId] || null;
}

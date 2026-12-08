import { HERO_BY_ID } from '../data/heroes.js';
import { CLASSES } from '../data/constants.js';
import { iconSvg } from './icons.js';

let uid = 0;
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

function shade(hexColor, amt) {
  const n = parseInt(hexColor.slice(1), 16);
  let r = (n >> 16) + amt;
  let g = ((n >> 8) & 0xff) + amt;
  let b = (n & 0xff) + amt;
  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  return `rgb(${r},${g},${b})`;
}

function weapon(style, accent, secondary) {
  const a = shade(accent, 30);
  switch (style) {
    case 'greatsword':
      return `<g transform="translate(142 38) rotate(24)"><rect x="-4" y="0" width="9" height="118" rx="4" fill="${secondary}" stroke="${a}" stroke-width="2"/><rect x="-13" y="108" width="27" height="8" rx="4" fill="${a}"/><rect x="-3" y="116" width="7" height="28" rx="3" fill="#3a2418"/></g>`;
    case 'sword':
      return `<g transform="translate(146 52) rotate(28)"><rect x="-3" y="0" width="7" height="92" rx="3" fill="${secondary}" stroke="${a}" stroke-width="2"/><rect x="-10" y="84" width="21" height="6" rx="3" fill="${a}"/></g>`;
    case 'hammer':
      return `<g transform="translate(143 46) rotate(20)"><rect x="-3" y="0" width="8" height="122" rx="3" fill="#4a3020"/><rect x="-22" y="4" width="46" height="32" rx="7" fill="${secondary}" stroke="${a}" stroke-width="3"/><rect x="-22" y="4" width="46" height="8" fill="${a}" opacity=".8"/></g>`;
    case 'staff':
      return `<g transform="translate(147 38) rotate(16)"><rect x="-3" y="0" width="6" height="150" rx="3" fill="#4e3424"/><circle cx="0" cy="0" r="13" fill="${accent}" opacity=".9"/><circle cx="0" cy="0" r="20" fill="none" stroke="${a}" stroke-width="2" opacity=".8"/><circle cx="0" cy="0" r="26" fill="none" stroke="${accent}" stroke-width="1" opacity=".35"/></g>`;
    case 'orb':
      return `<g transform="translate(152 118)"><circle r="22" fill="${accent}" opacity=".85"/><circle r="29" fill="none" stroke="${a}" stroke-width="2"/><circle r="8" fill="#fff" opacity=".8"/></g>`;
    case 'bow':
      return `<g transform="translate(147 54)"><path d="M0 0c38 36 38 94 0 128" fill="none" stroke="${secondary}" stroke-width="7"/><path d="M0 4c28 34 28 86 0 120" fill="none" stroke="${a}" stroke-width="2"/><path d="M2 4 2 124" stroke="#e8e2ce" stroke-width="1.5"/></g>`;
    case 'daggers':
    case 'blades':
      return `<g transform="translate(143 120) rotate(-18)"><rect x="-3" y="0" width="6" height="56" rx="3" fill="${secondary}"/><rect x="-3" y="54" width="6" height="16" rx="2" fill="#33231a"/></g><g transform="translate(55 128) rotate(20)"><rect x="-3" y="0" width="6" height="48" rx="3" fill="${secondary}"/><rect x="-3" y="46" width="6" height="14" rx="2" fill="#33231a"/></g>`;
    case 'gun':
      return `<g transform="translate(142 122) rotate(-8)"><rect x="0" y="0" width="62" height="12" rx="4" fill="${secondary}"/><rect x="10" y="10" width="15" height="28" rx="4" fill="#4a3020"/><rect x="52" y="-2" width="16" height="6" rx="2" fill="${a}"/></g>`;
    case 'shield':
      return `<g transform="translate(54 120)"><path d="M0-28 28-16v24c0 24-14 38-28 44-14-6-28-20-28-44v-24L0-28Z" fill="${secondary}" stroke="${a}" stroke-width="3"/><path d="M0-16v44M-14-4h28" stroke="${a}" stroke-width="3" opacity=".8"/></g>`;
    case 'glaive':
      return `<g transform="translate(147 34) rotate(15)"><rect x="-3" y="0" width="6" height="142" rx="3" fill="#22304a"/><path d="M0 0-10 30 0 56 10 30Z" fill="${accent}" stroke="${a}" stroke-width="2" stroke-linejoin="round"/><rect x="-12" y="126" width="24" height="6" rx="3" fill="${a}"/></g>`;
    default:
      return '';
  }
}

function headgear(v, hair, accent, uidS) {
  if (v.hood) return `<path d="M62 72c8-26 24-36 38-36s30 10 38 36c-10 8-24 12-38 12s-28-4-38-12Z" fill="${hair}" opacity=".95"/><path d="M76 78c2-16 11-24 24-24s22 8 24 24" fill="${v.skin}" opacity=".9"/>`;
  if (v.horns) return `<path d="M70 60 52 38l2 34M130 60l18-22-2 34" fill="${accent}" opacity=".85"/><path d="M72 56 60 42l1 22M128 56l12-14-1 22" fill="${hair}"/>`;
  if (v.crown) return `<path d="M74 56 78 36l10 12 12-18 12 18 10-12 4 20" fill="${accent}" stroke="${shade(accent, -30)}" stroke-width="2" stroke-linejoin="round"/>`;
  if (v.halo) return `<circle cx="100" cy="34" r="26" fill="none" stroke="${accent}" stroke-width="3" opacity=".8"/><circle cx="100" cy="34" r="20" fill="none" stroke="${accent}" stroke-width="1" opacity=".3"/>`;
  if (v.hat) return `<path d="M56 62c12-8 76-8 88 0 6 3-2 8-12 9H68c-10-1-18-6-12-9Z" fill="${hair}"/><path d="M76 64c2-20 10-30 24-30s22 10 24 30" fill="${hair}" opacity=".8"/>`;
  return `<path d="M66 64c4-24 18-34 34-34s30 10 34 34c-8 10-20 14-34 14s-26-4-34-14Z" fill="${hair}"/>`;
}

export function portraitSvg(heroOrId, { size = 220, className = '' } = {}) {
  const hero = typeof heroOrId === 'string' ? HERO_BY_ID[heroOrId] : heroOrId;
  if (!hero) return '';
  const v = hero.visual;
  const id = `hp${++uid}`;
  const primary = hex(v.primary);
  const secondary = hex(v.secondary);
  const accent = hex(v.accent);
  const skin = hex(v.skin);
  const hair = hex(v.hair);
  const clsColor = CLASSES[hero.cls]?.color || accent;
  return `<svg class="hero-portrait ${className}" width="${size}" height="${size}" viewBox="0 0 200 200" aria-label="${hero.name}" role="img">
    <defs>
      <linearGradient id="${id}bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${shade(primary, -55)}"/>
        <stop offset=".55" stop-color="${primary}"/>
        <stop offset="1" stop-color="${shade(primary, -25)}"/>
      </linearGradient>
      <radialGradient id="${id}glow" cx=".5" cy=".42" r=".55">
        <stop offset="0" stop-color="${accent}" stop-opacity=".42"/>
        <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="${id}clip"><rect width="200" height="200" rx="14"/></clipPath>
    </defs>
    <g clip-path="url(#${id}clip)">
      <rect width="200" height="200" fill="url(#${id}bg)"/>
      <circle cx="100" cy="84" r="96" fill="url(#${id}glow)"/>
      <g opacity=".22" fill="none" stroke="${accent}" stroke-width="1">
        <circle cx="100" cy="100" r="70"/><circle cx="100" cy="100" r="52"/><circle cx="100" cy="100" r="34"/>
        <path d="M0 138h200M0 166h200" opacity=".5"/>
      </g>
      <g opacity=".45" fill="${accent}">
        <circle cx="28" cy="42" r="1.5"/><circle cx="170" cy="34" r="1"/><circle cx="152" cy="76" r="1.5"/><circle cx="44" cy="92" r="1"/>
      </g>
      ${v.wings ? `<g fill="${accent}" opacity=".8" stroke="${secondary}" stroke-width="1.4" stroke-linejoin="round">
        <path d="M78 128C60 112 40 102 22 104c10 12 20 22 26 36-14-8-28-10-40-6 16 12 28 26 34 42Z"/>
        <path d="M122 128c18-16 38-26 56-24-10 12-20 22-26 36 14-8 28-10 40-6-16 12-28 26-34 42Z"/>
      </g>` : ''}
      <path d="M48 200c4-34 22-52 52-52s48 18 52 52Z" fill="${shade(primary, -35)}"/>
      <path d="M70 156c4-22 15-34 30-34s26 12 30 34c-8 14-18 20-30 20s-22-6-30-20Z" fill="${secondary}"/>
      <path d="M62 200c2-18 8-32 18-40l12 16 8-16 8 16 12-16c10 8 16 22 18 40Z" fill="${shade(primary, -20)}"/>
      <g>${weapon(v.style, accent, secondary)}</g>
      <rect x="88" y="114" width="24" height="26" rx="8" fill="${skin}"/>
      <ellipse cx="100" cy="96" rx="27" ry="31" fill="${skin}"/>
      <path d="M73 98c-4-24 8-40 27-40s31 16 27 40c-3-14-10-22-27-22s-24 8-27 22Z" fill="${hair}"/>
      ${headgear(v, hair, accent, id)}
      <path d="M87 96h8M105 96h8" stroke="${shade(skin, -75)}" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="91" cy="99" r="1.8" fill="${accent}"/><circle cx="109" cy="99" r="1.8" fill="${accent}"/>
      <path d="M96 116c2 1.5 6 1.5 8 0" fill="none" stroke="${shade(skin, -80)}" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M46 132c8-16 18-24 32-26M154 132c-8-16-18-24-32-26" fill="none" stroke="${secondary}" stroke-width="8" opacity=".5" stroke-linecap="round"/>
      <g transform="translate(14 14)">
        <rect width="34" height="34" rx="9" fill="rgba(5,9,18,.72)" stroke="${clsColor}" stroke-width="1.4"/>
        <g transform="translate(6 6)" color="${clsColor}">${iconSvg(CLASSES[hero.cls]?.icon, 22)}</g>
      </g>
      <rect x="0" y="164" width="200" height="36" fill="url(#${id}bg)" opacity=".92"/>
      <rect x="0" y="164" width="200" height="1" fill="${accent}" opacity=".55"/>
      <text x="14" y="188" font-family="Trebuchet MS, sans-serif" font-size="20" font-weight="bold" letter-spacing="1.4" fill="#f3ead2">${hero.name.toUpperCase()}</text>
      <text x="186" y="186" text-anchor="end" font-family="Trebuchet MS, sans-serif" font-size="9" letter-spacing="1.2" fill="${clsColor}">${hero.cls.toUpperCase()}</text>
      <path d="M184 173l8 5-8 5-8-5 8-5Z" fill="${accent}" opacity=".8"/>
    </g>
    <rect x=".75" y=".75" width="198.5" height="198.5" rx="14" fill="none" stroke="${accent}" stroke-opacity=".35"/>
  </svg>`;
}

export function emblemSvg(cls, size = 30) {
  const color = CLASSES[cls]?.color || '#ffd166';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="color:${color}">${iconSvg(CLASSES[cls]?.icon || 'star', size)}</svg>`;
}

export function heroColor(heroOrId) {
  const hero = typeof heroOrId === 'string' ? HERO_BY_ID[heroOrId] : heroOrId;
  if (!hero) return '#ffd166';
  return hex(hero.visual.accent);
}

export function teamPortrait(heroId, size = 44) {
  return portraitSvg(heroId, { size, className: 'mini' });
}

/**
 * OPUS MAGNUM — Procedural Transmutation Circle Generators & Arcane Symbol Library
 * Pure ES Module, zero external dependencies.
 */

// ============================================================================
// Seeded PRNG & Geometry Utilities
// ============================================================================

export function hashSeed(seed) {
  const str = String(seed);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seedInt) {
  let a = seedInt >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeedString() {
  const prefixes = ['AURUM', 'IGNIS', 'AETHER', 'SOLVE', 'LAPIS', 'MAGNUM', 'SIGIL', 'RUNA', 'LUX', 'VITA'];
  const p = prefixes[Math.floor(Math.random() * prefixes.length)];
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${p}-${num}`;
}

function polar(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: +(cx + r * Math.cos(rad)).toFixed(2),
    y: +(cy + r * Math.sin(rad)).toFixed(2),
  };
}

function arcPath(cx, cy, r, startDeg, endDeg) {
  const start = polar(cx, cy, r, startDeg);
  const end = polar(cx, cy, r, endDeg);
  const delta = ((endDeg - startDeg) % 360 + 360) % 360;
  const largeArc = delta > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

function circleTextPathDef(id, cx, cy, r, startAngleDeg = 0) {
  const p1 = polar(cx, cy, r, startAngleDeg);
  const p2 = polar(cx, cy, r, startAngleDeg + 180);
  return `<path id="${id}" d="M ${p1.x} ${p1.y} A ${r} ${r} 0 1 1 ${p2.x} ${p2.y} A ${r} ${r} 0 1 1 ${p1.x} ${p1.y}" />`;
}

function polygonPoints(cx, cy, r, sides, rotationDeg = 0) {
  const pts = [];
  for (let i = 0; i < sides; i++) {
    pts.push(polar(cx, cy, r, rotationDeg + (i * 360) / sides));
  }
  return pts;
}

function ptsToStr(pts) {
  return pts.map((p) => `${p.x},${p.y}`).join(' ');
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function randRange(rng, min, max) {
  return min + rng() * (max - min);
}

// ============================================================================
// Crisp Inline SVG Symbol Library (normalized to viewBox -24 -24 48 48)
// ============================================================================

export const SYMBOLS = {
  // Four Classical Elements
  ignis: `
    <polygon points="0,-16 15,12 -15,12" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>
  `,
  aqua: `
    <polygon points="0,16 15,-12 -15,-12" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>
  `,
  aer: `
    <polygon points="0,-16 15,12 -15,12" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>
    <line x1="-11" y1="-3" x2="11" y2="-3" stroke="currentColor" stroke-width="2.1"/>
  `,
  terra: `
    <polygon points="0,16 15,-12 -15,-12" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>
    <line x1="-11" y1="3" x2="11" y2="3" stroke="currentColor" stroke-width="2.1"/>
  `,

  // Paracelsus Tria Prima
  sulfur: `
    <polygon points="0,-17 11,1 -11,1" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    <line x1="0" y1="1" x2="0" y2="17" stroke="currentColor" stroke-width="2"/>
    <line x1="-8" y1="9" x2="8" y2="9" stroke="currentColor" stroke-width="2"/>
  `,
  mercurius: `
    <circle cx="0" cy="-2" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/>
    <path d="M -7,-16 A 7.5 7.5 0 0 0 7,-16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="0" y1="5.5" x2="0" y2="18" stroke="currentColor" stroke-width="2"/>
    <line x1="-6.5" y1="12" x2="6.5" y2="12" stroke="currentColor" stroke-width="2"/>
  `,
  sal: `
    <circle cx="0" cy="0" r="13" fill="none" stroke="currentColor" stroke-width="2.1"/>
    <line x1="-13" y1="0" x2="13" y2="0" stroke="currentColor" stroke-width="2.1"/>
  `,

  // Planetary Metals
  sol: `
    <circle cx="0" cy="0" r="13" fill="none" stroke="currentColor" stroke-width="2.1"/>
    <circle cx="0" cy="0" r="2.6" fill="currentColor"/>
  `,
  luna: `
    <path d="M 6,-13 A 13 13 0 1 0 6,13 A 9.5 11.5 0 1 1 6,-13 Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>
  `,
  venus: `
    <circle cx="0" cy="-5" r="9" fill="none" stroke="currentColor" stroke-width="2.1"/>
    <line x1="0" y1="4" x2="0" y2="17" stroke="currentColor" stroke-width="2.1"/>
    <line x1="-6.5" y1="11" x2="6.5" y2="11" stroke="currentColor" stroke-width="2.1"/>
  `,
  mars: `
    <circle cx="-3" cy="4" r="9" fill="none" stroke="currentColor" stroke-width="2.1"/>
    <line x1="3.5" y1="-2.5" x2="13" y2="-12" stroke="currentColor" stroke-width="2.1"/>
    <polyline points="6,-12 13,-12 13,-5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>
  `,
  jupiter: `
    <path d="M -9,-10 C -9,-15 2,-15 2,-7 C 2,1 -10,4 -10,4 L 11,4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="5" y1="-12" x2="5" y2="16" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
  `,
  saturn: `
    <line x1="-7" y1="-16" x2="-7" y2="8" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    <line x1="-13" y1="-10" x2="-1" y2="-10" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M -7,-1 C 0,-6 9,-2 7,5 C 5,11 -2,13 5,17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
  `,

  // Magnum Opus & Alchemical Operations
  philosopher_stone: `
    <circle cx="0" cy="0" r="16" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <polygon points="0,-16 13.8,8 -13.8,8" fill="none" stroke="currentColor" stroke-width="1.7"/>
    <rect x="-7.4" y="-7.4" width="14.8" height="14.8" fill="none" stroke="currentColor" stroke-width="1.6"/>
    <circle cx="0" cy="0" r="7.4" fill="none" stroke="currentColor" stroke-width="1.6"/>
    <circle cx="0" cy="0" r="1.8" fill="currentColor"/>
  `,
  ouroboros: `
    <circle cx="0" cy="0" r="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-dasharray="76 12"/>
    <circle cx="0" cy="0" r="10.2" fill="none" stroke="currentColor" stroke-width="1.1" stroke-dasharray="60 12"/>
    <polygon points="0,-16.5 6,-13.5 0,-10.5 -3,-13.5" fill="currentColor"/>
    <circle cx="2" cy="-14.2" r="0.9" fill="#0d0f14"/>
  `,
  antimony: `
    <circle cx="0" cy="4" r="10" fill="none" stroke="currentColor" stroke-width="2.1"/>
    <line x1="0" y1="-6" x2="0" y2="-17" stroke="currentColor" stroke-width="2.1"/>
    <line x1="-6" y1="-12" x2="6" y2="-12" stroke="currentColor" stroke-width="2.1"/>
  `,
  quintessence: `
    <circle cx="0" cy="0" r="14" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <polygon points="0,-14 13.3,-4.3 8.2,11.3 -8.2,11.3 -13.3,-4.3" fill="none" stroke="currentColor" stroke-width="1.4"/>
    <polygon points="0,-14 8.2,11.3 -13.3,-4.3 13.3,-4.3 -8.2,11.3" fill="none" stroke="currentColor" stroke-width="1.4"/>
  `,
  amalgam: `
    <line x1="0" y1="-16" x2="0" y2="16" stroke="currentColor" stroke-width="2"/>
    <line x1="-10" y1="-6" x2="10" y2="-6" stroke="currentColor" stroke-width="2"/>
    <line x1="-10" y1="6" x2="10" y2="6" stroke="currentColor" stroke-width="2"/>
    <circle cx="0" cy="-16" r="2.2" fill="currentColor"/>
    <circle cx="0" cy="16" r="2.2" fill="currentColor"/>
  `,

  // Mythological & Sacred Geometry
  ankh: `
    <path d="M 0,-16 C 7,-16 8,-7 0,-1 C -8,-7 -7,-16 0,-16 Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>
    <line x1="0" y1="-1" x2="0" y2="17" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    <line x1="-10" y1="2" x2="10" y2="2" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
  `,
  eye_of_horus: `
    <path d="M -16,-7 C -7,-14 7,-14 16,-8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M -15,0 C -8,-8 8,-8 15,0 C 8,7 -8,7 -15,0 Z" fill="none" stroke="currentColor" stroke-width="2"/>
    <circle cx="0" cy="0" r="3.8" fill="currentColor"/>
    <path d="M 2,5 L 2,15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <path d="M -4,5 C -5,12 -10,16 -14,13 C -16,11 -14,8 -11,10" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
  `,
  hexagram: `
    <polygon points="0,-16 14,8 -14,8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
    <polygon points="0,16 14,-8 -14,-8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
  `,
  pentagram: `
    <circle cx="0" cy="0" r="16" fill="none" stroke="currentColor" stroke-width="1.5"/>
    <polygon points="0,-15 8.8,12.1 -14.3,-4.6 14.3,-4.6 -8.8,12.1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
  `,
  vesica_piscis: `
    <circle cx="-6" cy="0" r="12" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <circle cx="6" cy="0" r="12" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <circle cx="0" cy="0" r="2" fill="currentColor"/>
  `,
  flower_of_life: `
    <circle cx="0" cy="0" r="16" fill="none" stroke="currentColor" stroke-width="1.5"/>
    <circle cx="0" cy="0" r="7.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <circle cx="0" cy="-7.5" r="7.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <circle cx="6.5" cy="-3.75" r="7.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <circle cx="6.5" cy="3.75" r="7.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <circle cx="0" cy="7.5" r="7.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <circle cx="-6.5" cy="3.75" r="7.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <circle cx="-6.5" cy="-3.75" r="7.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
  `,
  tree_of_life: `
    <line x1="0" y1="-15" x2="0" y2="15" stroke="currentColor" stroke-width="1.2" opacity="0.7"/>
    <line x1="-9" y1="-9" x2="9" y2="-9" stroke="currentColor" stroke-width="1.2" opacity="0.7"/>
    <line x1="-9" y1="0" x2="9" y2="0" stroke="currentColor" stroke-width="1.2" opacity="0.7"/>
    <line x1="-9" y1="9" x2="9" y2="9" stroke="currentColor" stroke-width="1.2" opacity="0.7"/>
    <line x1="-9" y1="-9" x2="-9" y2="9" stroke="currentColor" stroke-width="1.2" opacity="0.7"/>
    <line x1="9" y1="-9" x2="9" y2="9" stroke="currentColor" stroke-width="1.2" opacity="0.7"/>
    <line x1="0" y1="-15" x2="-9" y2="-9" stroke="currentColor" stroke-width="1.2" opacity="0.7"/>
    <line x1="0" y1="-15" x2="9" y2="-9" stroke="currentColor" stroke-width="1.2" opacity="0.7"/>
    <line x1="0" y1="15" x2="-9" y2="9" stroke="currentColor" stroke-width="1.2" opacity="0.7"/>
    <line x1="0" y1="15" x2="9" y2="9" stroke="currentColor" stroke-width="1.2" opacity="0.7"/>
    <circle cx="0" cy="-15" r="2.3" fill="currentColor"/>
    <circle cx="-9" cy="-9" r="2.3" fill="currentColor"/>
    <circle cx="9" cy="-9" r="2.3" fill="currentColor"/>
    <circle cx="-9" cy="0" r="2.3" fill="currentColor"/>
    <circle cx="0" cy="0" r="2.5" fill="currentColor"/>
    <circle cx="9" cy="0" r="2.3" fill="currentColor"/>
    <circle cx="-9" cy="9" r="2.3" fill="currentColor"/>
    <circle cx="0" cy="9" r="2.3" fill="currentColor"/>
    <circle cx="9" cy="9" r="2.3" fill="currentColor"/>
    <circle cx="0" cy="15" r="2.3" fill="currentColor"/>
  `,
  chi_rho: `
    <line x1="0" y1="-16" x2="0" y2="16" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M 0,-16 C 10,-16 10,-4 0,-4" fill="none" stroke="currentColor" stroke-width="2.1"/>
    <line x1="-11" y1="-6" x2="11" y2="12" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    <line x1="11" y1="-6" x2="-11" y2="12" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
  `,
  caduceus: `
    <line x1="0" y1="-15" x2="0" y2="16" stroke="currentColor" stroke-width="2"/>
    <circle cx="0" cy="-15" r="2.4" fill="currentColor"/>
    <path d="M -13,-13 C -7,-16 -2,-12 0,-10 C 2,-12 7,-16 13,-13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M -7,-6 C 8,-2 -8,6 6,12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M 7,-6 C -8,-2 8,6 -6,12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
  `,
  triquetra: `
    <path d="M 0,-15 C 12,-5 12,11 -11,9 C 4,14 14,-2 0,-15 Z" fill="none" stroke="currentColor" stroke-width="1.7"/>
    <path d="M 0,-15 C -12,-5 -12,11 11,9 C -4,14 -14,-2 0,-15 Z" fill="none" stroke="currentColor" stroke-width="1.7"/>
    <circle cx="0" cy="1" r="8.5" fill="none" stroke="currentColor" stroke-width="1.5"/>
  `,
  valknut: `
    <polygon points="-2,-15 10,6 -14,6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <polygon points="4,-9 16,12 -8,12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <polygon points="-8,-9 4,12 -16,12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
  `,
  labrys: `
    <line x1="0" y1="-16" x2="0" y2="16" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M 0,-5 C 6,-6 11,-11 14,-13 C 16,-5 16,5 14,13 C 11,11 6,6 0,5 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M 0,-5 C -6,-6 -11,-11 -14,-13 C -16,-5 -16,5 -14,13 C -11,11 -6,6 0,5 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
  `,
  vegvisir: `
    <line x1="0" y1="-16" x2="0" y2="16" stroke="currentColor" stroke-width="1.7"/>
    <line x1="-16" y1="0" x2="16" y2="0" stroke="currentColor" stroke-width="1.7"/>
    <line x1="-11.5" y1="-11.5" x2="11.5" y2="11.5" stroke="currentColor" stroke-width="1.7"/>
    <line x1="11.5" y1="-11.5" x2="-11.5" y2="11.5" stroke="currentColor" stroke-width="1.7"/>
    <polyline points="-4,-13 0,-16 4,-13" fill="none" stroke="currentColor" stroke-width="1.6"/>
    <line x1="-4" y1="13" x2="4" y2="13" stroke="currentColor" stroke-width="1.6"/>
    <line x1="-13" y1="-4" x2="-13" y2="4" stroke="currentColor" stroke-width="1.6"/>
    <polyline points="13,-4 16,0 13,4" fill="none" stroke="currentColor" stroke-width="1.6"/>
  `,

  // Elder Futhark Runes
  fehu: `
    <line x1="-5" y1="15" x2="-5" y2="-15" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="-5" y1="-14" x2="8" y2="-5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="-5" y1="-4" x2="7" y2="4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
  `,
  algiz: `
    <line x1="0" y1="15" x2="0" y2="-15" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="0" y1="-2" x2="-10" y2="-13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="0" y1="-2" x2="10" y2="-13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
  `,
  othala: `
    <polyline points="-9,14 9,-4 0,-14 -9,-4 9,14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  sowilo: `
    <polyline points="7,-15 -6,-2 6,2 -7,15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  tiwaz: `
    <line x1="0" y1="-15" x2="0" y2="16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    <polyline points="-9,-6 0,-15 9,-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  `,

  // Alchemical Substances & Apparatus (12)
  aqua_regia: `
    <polygon points="0,16 15,-12 -15,-12" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    <path d="M -3.8,3.5 L -3.8,-7.5 L 1.2,-7.5 C 4.4,-7.5 4.4,-2.2 1.2,-2.2 L -3.8,-2.2 M 0.5,-2.2 L 4.2,3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  aqua_fortis: `
    <polygon points="0,16 15,-12 -15,-12" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    <path d="M -3.5,4 L -3.5,-7.5 L 4,-7.5 M -3.5,-2 L 2.5,-2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  aqua_vitae: `
    <polygon points="0,16 15,-12 -15,-12" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    <polyline points="-5,-7.5 0,2.5 5,-7.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="0" y1="-16.5" x2="0" y2="-13.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="-6" y1="-16" x2="-4.5" y2="-13.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="6" y1="-16" x2="4.5" y2="-13.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
  `,
  arsenic: `
    <circle cx="0" cy="-7.5" r="6" fill="none" stroke="currentColor" stroke-width="1.9"/>
    <circle cx="0" cy="7.5" r="6" fill="none" stroke="currentColor" stroke-width="1.9"/>
    <path d="M -11,-11 C -4,-15 4,-1 11,-4 M -11,4 C -4,1 4,15 11,11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.85"/>
    <circle cx="0" cy="0" r="1.6" fill="currentColor"/>
  `,
  bismuth: `
    <circle cx="0" cy="6.5" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/>
    <path d="M -8.5,-10.5 A 8.5 8.5 0 0 0 8.5,-10.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="-5" y1="6.5" x2="5" y2="6.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  cinnabar: `
    <path d="M -7,-13 C 5,-13 5,-1 -4,0 C 6,1 6,13 -7,13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="-11" y1="-13" x2="-7" y2="-13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="-11" y1="13" x2="-7" y2="13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="-11" y1="0" x2="9" y2="0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  vitriol: `
    <circle cx="0" cy="0" r="13.5" fill="none" stroke="currentColor" stroke-width="2"/>
    <line x1="-13.5" y1="0" x2="13.5" y2="0" stroke="currentColor" stroke-width="1.8"/>
    <line x1="0" y1="-13.5" x2="0" y2="13.5" stroke="currentColor" stroke-width="1.8"/>
    <circle cx="0" cy="0" r="3" fill="currentColor"/>
  `,
  nitre: `
    <circle cx="0" cy="0" r="13" fill="none" stroke="currentColor" stroke-width="2.1"/>
    <line x1="0" y1="-13" x2="0" y2="13" stroke="currentColor" stroke-width="2.1"/>
  `,
  borax: `
    <line x1="-8" y1="-14" x2="-8" y2="14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="8" y1="-14" x2="8" y2="14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="-13" y1="-4.5" x2="13" y2="-4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="-13" y1="4.5" x2="13" y2="4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <circle cx="0" cy="0" r="2" fill="currentColor"/>
  `,
  alembic: `
    <circle cx="-4" cy="7.5" r="8" fill="none" stroke="currentColor" stroke-width="1.9"/>
    <path d="M -10,1 C -10,-12 2,-12 2,1" fill="none" stroke="currentColor" stroke-width="1.9"/>
    <line x1="-12" y1="1" x2="4" y2="1" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M 1,-6 L 15,6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <path d="M 15,9.5 C 16.8,12 16.8,14.5 15,14.5 C 13.2,14.5 13.2,12 15,9.5 Z" fill="currentColor"/>
  `,
  crucible: `
    <polygon points="-13,-12 13,-12 7,5 -7,5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    <line x1="-10" y1="5" x2="10" y2="5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="0" y1="5" x2="0" y2="16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="-6" y1="11" x2="6" y2="11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  `,
  retort: `
    <circle cx="-5.5" cy="4.5" r="9" fill="none" stroke="currentColor" stroke-width="1.9"/>
    <path d="M -5.5,-4.5 C 3,-15 14,-10 14,13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M 1,-1 C 6,-6 10,-4 10,13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="9.5" y1="13" x2="14.5" y2="13" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
  `,

  // Alchemical Operations (8)
  calcination: `
    <path d="M -12,-12 C -12,-2 -3,-2 0,9 C 3,-2 12,-2 12,-12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="-11" y1="-2" x2="11" y2="-2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <line x1="-9" y1="13" x2="9" y2="13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  `,
  sublimation: `
    <path d="M -8,4 A 8 8 0 0 1 8,4" fill="none" stroke="currentColor" stroke-width="2"/>
    <line x1="-15" y1="4" x2="-8" y2="4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="8" y1="4" x2="15" y2="4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="-15" y1="11" x2="15" y2="11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="0" y1="-4" x2="0" y2="-15" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
    <polyline points="-4,-11 0,-15 4,-11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  distillation: `
    <line x1="0" y1="-15" x2="0" y2="15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <polyline points="-4.5,-10.5 0,-15 4.5,-10.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M -11,-4 C -11,-11 11,-11 11,-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M -11,5 C -11,12 11,12 11,5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="0" cy="0.5" r="2.2" fill="currentColor"/>
  `,
  dissolution: `
    <circle cx="0" cy="-6.5" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/>
    <path d="M -14,6.5 Q -7,2.5 0,6.5 T 14,6.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M -14,12.5 Q -7,8.5 0,12.5 T 14,12.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
  `,
  coagulation: `
    <line x1="0" y1="-15" x2="0" y2="6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    <polyline points="-5.5,0 0,6 5.5,0" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="-14" y1="10" x2="14" y2="10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="-10" y1="15" x2="10" y2="15" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
  `,
  putrefaction: `
    <polygon points="0,11 12,-12 -12,-12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
    <polyline points="-8,-14 -3,-4 3,-7 8,4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="0" y1="11" x2="0" y2="17" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
    <line x1="-5" y1="14.5" x2="5" y2="14.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
  `,
  caput_mortuum: `
    <circle cx="0" cy="0" r="13.5" fill="none" stroke="currentColor" stroke-width="2.1"/>
    <circle cx="-4.8" cy="-3.2" r="2.2" fill="currentColor"/>
    <circle cx="4.8" cy="-3.2" r="2.2" fill="currentColor"/>
    <circle cx="0" cy="5.2" r="2.2" fill="currentColor"/>
  `,
  philosophical_sulfur: `
    <polygon points="0,-17 11,-2 -11,-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    <line x1="0" y1="-2" x2="0" y2="17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="-8" y1="4.5" x2="8" y2="4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="-6" y1="11" x2="6" y2="11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  `,

  // Alchemical Zodiac & Aspects (6)
  aries_calc: `
    <path d="M 0,15 L 0,-4 C 0,-15 -14,-15 -14,-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 0,-4 C 0,-15 14,-15 14,-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
  `,
  leo_digestion: `
    <circle cx="-8.5" cy="6.5" r="5" fill="none" stroke="currentColor" stroke-width="2.1"/>
    <path d="M -4.2,3 C -3,-15 11,-15 9.5,-2 C 8,7 5,14 11,14 C 14,14 15,11 13.5,9" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
  `,
  scorpio_sep: `
    <path d="M -14,-10 L -14,8 M -14,-4 C -14,-11 -5,-11 -5,-4 L -5,8 M -5,-4 C -5,-11 4,-11 4,-4 L 4,7 C 4,13 10,13 14,9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="9.5,9 14,9 14,13.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  conjunction_asp: `
    <circle cx="-4.5" cy="4.5" r="8" fill="none" stroke="currentColor" stroke-width="2.1"/>
    <line x1="1.2" y1="-1.2" x2="14" y2="-14" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
  `,
  opposition_asp: `
    <circle cx="-9" cy="9" r="5.5" fill="none" stroke="currentColor" stroke-width="2.1"/>
    <circle cx="9" cy="-9" r="5.5" fill="none" stroke="currentColor" stroke-width="2.1"/>
    <line x1="-5.1" y1="5.1" x2="5.1" y2="-5.1" stroke="currentColor" stroke-width="2.1"/>
  `,
  lunar_nodes: `
    <path d="M -9,7 C -14,-14 14,-14 9,7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    <circle cx="-10" cy="11" r="3.8" fill="none" stroke="currentColor" stroke-width="2"/>
    <circle cx="10" cy="11" r="3.8" fill="none" stroke="currentColor" stroke-width="2"/>
  `,

  // Ancient Mythologies, Sacred Geometry & Grimoires (13 + monas)
  monas: `
    <path d="M -6,-15 A 6 6 0 0 0 6,-15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
    <circle cx="0" cy="-6" r="5" fill="none" stroke="currentColor" stroke-width="1.9"/>
    <circle cx="0" cy="-6" r="1.4" fill="currentColor"/>
    <line x1="0" y1="-1" x2="0" y2="11" stroke="currentColor" stroke-width="1.9"/>
    <line x1="-6" y1="4.5" x2="6" y2="4.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M -7,16 C -7,10.5 0,10.5 0,15 C 0,10.5 7,10.5 7,16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
  `,
  djed: `
    <polygon points="-5.5,16 -3.5,-1 3.5,-1 5.5,16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
    <line x1="-9" y1="16" x2="9" y2="16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="-11" y1="-1" x2="11" y2="-1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="-10" y1="-5.5" x2="10" y2="-5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="-9" y1="-10" x2="9" y2="-10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <line x1="-8" y1="-14.5" x2="8" y2="-14.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  `,
  shen: `
    <circle cx="0" cy="-3" r="11" fill="none" stroke="currentColor" stroke-width="2"/>
    <circle cx="0" cy="-3" r="7.4" fill="none" stroke="currentColor" stroke-width="1.4"/>
    <line x1="-14" y1="11" x2="14" y2="11" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    <line x1="-3.5" y1="8" x2="-3.5" y2="14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <line x1="3.5" y1="8" x2="3.5" y2="14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  scarab: `
    <circle cx="0" cy="-13.5" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <ellipse cx="0" cy="3" rx="6.8" ry="9" fill="none" stroke="currentColor" stroke-width="1.9"/>
    <line x1="-6.4" y1="-1.5" x2="6.4" y2="-1.5" stroke="currentColor" stroke-width="1.6"/>
    <line x1="0" y1="-1.5" x2="0" y2="12" stroke="currentColor" stroke-width="1.6"/>
    <polyline points="-4,-5 -9,-10 -5,-14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="4,-5 9,-10 5,-14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="-7,1 -13,-1 -15,3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="7,1 13,-1 15,3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="-6,8 -11,12 -9,16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="6,8 11,12 9,16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  tetractys: `
    <polygon points="0,-15.5 16,12.5 -16,12.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.55" stroke-linejoin="round"/>
    <circle cx="0" cy="-12" r="2" fill="currentColor"/>
    <circle cx="-4.5" cy="-4.5" r="2" fill="currentColor"/>
    <circle cx="4.5" cy="-4.5" r="2" fill="currentColor"/>
    <circle cx="-9" cy="3" r="2" fill="currentColor"/>
    <circle cx="0" cy="3" r="2" fill="currentColor"/>
    <circle cx="9" cy="3" r="2" fill="currentColor"/>
    <circle cx="-13.5" cy="10.5" r="2" fill="currentColor"/>
    <circle cx="-4.5" cy="10.5" r="2" fill="currentColor"/>
    <circle cx="4.5" cy="10.5" r="2" fill="currentColor"/>
    <circle cx="13.5" cy="10.5" r="2" fill="currentColor"/>
  `,
  labyrinth: `
    <path d="M -2.5,15.5 A 15.5 15.5 0 1 1 2.5,15.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M -2.5,11.5 A 11.5 11.5 0 1 1 11.5,0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M 8,0 A 8 8 0 1 1 -8,0 A 8 8 0 0 1 0,-8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M 0,-4.5 A 4.5 4.5 0 1 1 -4.5,0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="2.5" y1="15.5" x2="2.5" y2="11.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="-2.5" y1="11.5" x2="-2.5" y2="8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="0" cy="0" r="1.6" fill="currentColor"/>
  `,
  metatron: `
    <polygon points="0,-15 13,-7.5 13,7.5 0,15 -13,7.5 -13,-7.5" fill="none" stroke="currentColor" stroke-width="1.1" opacity="0.8"/>
    <polygon points="0,-15 13,7.5 -13,7.5" fill="none" stroke="currentColor" stroke-width="1.1" opacity="0.8"/>
    <polygon points="0,15 13,-7.5 -13,-7.5" fill="none" stroke="currentColor" stroke-width="1.1" opacity="0.8"/>
    <line x1="0" y1="-15" x2="0" y2="15" stroke="currentColor" stroke-width="1" opacity="0.65"/>
    <line x1="-13" y1="-7.5" x2="13" y2="7.5" stroke="currentColor" stroke-width="1" opacity="0.65"/>
    <line x1="13" y1="-7.5" x2="-13" y2="7.5" stroke="currentColor" stroke-width="1" opacity="0.65"/>
    <circle cx="0" cy="0" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="0" cy="-7.5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="6.5" cy="-3.75" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="6.5" cy="3.75" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="0" cy="7.5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="-6.5" cy="3.75" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="-6.5" cy="-3.75" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="0" cy="-15" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="13" cy="-7.5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="13" cy="7.5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="0" cy="15" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="-13" cy="7.5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="-13" cy="-7.5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/>
  `,
  sri_yantra: `
    <circle cx="0" cy="0" r="16" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <polygon points="0,-15 13.5,9 -13.5,9" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <polygon points="0,-11 10,6.5 -10,6.5" fill="none" stroke="currentColor" stroke-width="1.1"/>
    <polygon points="0,-7 6.5,4 -6.5,4" fill="none" stroke="currentColor" stroke-width="1.1"/>
    <polygon points="0,-3.5 3.5,2.2 -3.5,2.2" fill="none" stroke="currentColor" stroke-width="1"/>
    <polygon points="0,15 13.5,-9 -13.5,-9" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <polygon points="0,11.5 10.5,-6.5 -10.5,-6.5" fill="none" stroke="currentColor" stroke-width="1.1"/>
    <polygon points="0,8 7.5,-4.5 -7.5,-4.5" fill="none" stroke="currentColor" stroke-width="1.1"/>
    <polygon points="0,5 4.8,-2.8 -4.8,-2.8" fill="none" stroke="currentColor" stroke-width="1"/>
    <circle cx="0" cy="0" r="1.4" fill="currentColor"/>
  `,
  bagua: `
    <polygon points="-4,-9.5 4,-9.5 9.5,-4 9.5,4 4,9.5 -4,9.5 -9.5,4 -9.5,-4" fill="none" stroke="currentColor" stroke-width="1.4"/>
    <circle cx="0" cy="0" r="4.5" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <path d="M 0,-4.5 A 2.25 2.25 0 0 1 0,0 A 2.25 2.25 0 0 0 0,4.5" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <line x1="-4" y1="-13" x2="4" y2="-13" stroke="currentColor" stroke-width="1.5"/>
    <line x1="-4" y1="-15.5" x2="4" y2="-15.5" stroke="currentColor" stroke-width="1.5"/>
    <line x1="-4" y1="13" x2="-1" y2="13" stroke="currentColor" stroke-width="1.5"/>
    <line x1="1" y1="13" x2="4" y2="13" stroke="currentColor" stroke-width="1.5"/>
    <line x1="-4" y1="15.5" x2="-1" y2="15.5" stroke="currentColor" stroke-width="1.5"/>
    <line x1="1" y1="15.5" x2="4" y2="15.5" stroke="currentColor" stroke-width="1.5"/>
    <line x1="-13" y1="-4" x2="-13" y2="4" stroke="currentColor" stroke-width="1.5"/>
    <line x1="-15.5" y1="-4" x2="-15.5" y2="-1" stroke="currentColor" stroke-width="1.5"/>
    <line x1="-15.5" y1="1" x2="-15.5" y2="4" stroke="currentColor" stroke-width="1.5"/>
    <line x1="13" y1="-4" x2="13" y2="-1" stroke="currentColor" stroke-width="1.5"/>
    <line x1="13" y1="1" x2="13" y2="4" stroke="currentColor" stroke-width="1.5"/>
    <line x1="15.5" y1="-4" x2="15.5" y2="4" stroke="currentColor" stroke-width="1.5"/>
    <line x1="7.5" y1="-11" x2="11" y2="-7.5" stroke="currentColor" stroke-width="1.5"/>
    <line x1="-11" y1="-7.5" x2="-7.5" y2="-11" stroke="currentColor" stroke-width="1.5"/>
    <line x1="7.5" y1="11" x2="11" y2="7.5" stroke="currentColor" stroke-width="1.5"/>
    <line x1="-11" y1="7.5" x2="-7.5" y2="11" stroke="currentColor" stroke-width="1.5"/>
  `,
  dingir: `
    <line x1="0" y1="-14" x2="0" y2="14" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
    <line x1="-14" y1="0" x2="14" y2="0" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
    <line x1="-10" y1="-10" x2="10" y2="10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <line x1="10" y1="-10" x2="-10" y2="10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <polygon points="0,-16.5 2.4,-12.5 -2.4,-12.5" fill="currentColor"/>
    <polygon points="0,16.5 2.4,12.5 -2.4,12.5" fill="currentColor"/>
    <polygon points="-16.5,0 -12.5,2.4 -12.5,-2.4" fill="currentColor"/>
    <polygon points="16.5,0 12.5,2.4 12.5,-2.4" fill="currentColor"/>
  `,
  ishtar_star: `
    <circle cx="0" cy="0" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <polygon points="0,-16 2.5,-4 -2.5,-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
    <polygon points="0,16 2.5,4 -2.5,4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
    <polygon points="-16,0 -4,2.5 -4,-2.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
    <polygon points="16,0 4,2.5 4,-2.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M 3,-3 Q 7,-5 8,-8 Q 10,-9 12,-12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M -3,-3 Q -7,-5 -8,-8 Q -10,-9 -12,-12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M 3,3 Q 7,5 8,8 Q 10,9 12,12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M -3,3 Q -7,5 -8,8 Q -10,9 -12,12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
  `,
  aegishjalmur: `
    <line x1="0" y1="-15.5" x2="0" y2="15.5" stroke="currentColor" stroke-width="1.5"/>
    <line x1="-15.5" y1="0" x2="15.5" y2="0" stroke="currentColor" stroke-width="1.5"/>
    <line x1="-11" y1="-11" x2="11" y2="11" stroke="currentColor" stroke-width="1.5"/>
    <line x1="11" y1="-11" x2="-11" y2="11" stroke="currentColor" stroke-width="1.5"/>
    <circle cx="0" cy="0" r="3" fill="none" stroke="currentColor" stroke-width="1.4"/>
    <line x1="-3" y1="-8" x2="3" y2="-8" stroke="currentColor" stroke-width="1.3"/>
    <line x1="-3" y1="8" x2="3" y2="8" stroke="currentColor" stroke-width="1.3"/>
    <line x1="-8" y1="-3" x2="-8" y2="3" stroke="currentColor" stroke-width="1.3"/>
    <line x1="8" y1="-3" x2="8" y2="3" stroke="currentColor" stroke-width="1.3"/>
    <polyline points="-3.5,-13.5 0,-11 3.5,-13.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
    <polyline points="-3.5,13.5 0,11 3.5,13.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
    <polyline points="-13.5,-3.5 -11,0 -13.5,3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
    <polyline points="13.5,-3.5 11,0 13.5,3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
    <polyline points="-11.5,-7.5 -8,-8 -7.5,-11.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
    <polyline points="11.5,-7.5 8,-8 7.5,-11.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
    <polyline points="-11.5,7.5 -8,8 -7.5,11.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
    <polyline points="11.5,7.5 8,8 7.5,11.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
  `,
  heptagram: `
    <circle cx="0" cy="0" r="15.8" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <polygon points="0,-15.2 14.82,3.38 -6.6,13.7 -11.88,-9.48 11.88,-9.48 6.6,13.7 -14.82,3.38" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
  `,
};

export const SYMBOL_KEYS = Object.keys(SYMBOLS);

export function renderSymbolSVG(key, { color = '#d4a853', size = 78 } = {}) {
  const inner = SYMBOLS[key] || SYMBOLS.philosopher_stone;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" width="${size}" height="${size}" style="color:${color}">${inner}</svg>`;
}

function embedSymbol(key, cx, cy, scale, color = '#f3efe6') {
  const inner = SYMBOLS[key] || SYMBOLS.sol;
  return `<g transform="translate(${cx.toFixed(2)},${cy.toFixed(2)}) scale(${scale.toFixed(3)})" style="color:${color}">${inner}</g>`;
}

// ============================================================================
// Proposal Metadata & Option Definitions
// ============================================================================

export const PROPOSAL_CONFIGS = {
  1: {
    name: 'Arquitetura Hermética Clássica',
    bias: 'Simetria Clássica + Hierarquia Focal (FMA + Renascença)',
    toggles: [
      { key: 'inscriptions', label: 'Inscrições Latinas', default: true },
      { key: 'medallions', label: 'Medalhões Alquímicos', default: true },
      { key: 'accentGlow', label: 'Brilho Dourado', default: true },
    ],
  },
  2: {
    name: 'Vetor Assimétrico & Fluxo Direcional',
    bias: 'Quebra Intencional de Simetria (Mustang / Alkahestry / Astrolábio)',
    toggles: [
      { key: 'asymmetryBoost', label: 'Eixo Excêntrico', default: true },
      { key: 'orbitalArcs', label: 'Arcos Orbitais', default: true },
      { key: 'inscriptions', label: 'Arco de Inscrição', default: true },
    ],
  },
  3: {
    name: 'Sincretismo Mitológico & Geometria Sagrada',
    bias: 'Malha Sagrada + Sincretismo Egípcio/Grego/Cabalístico',
    toggles: [
      { key: 'sacredLattice', label: 'Malha Sagrada', default: true },
      { key: 'inscriptions', label: 'Anel Grego/Hebraico', default: true },
      { key: 'filigree', label: 'Filigrana Solar', default: true },
    ],
  },
  4: {
    name: 'Grimório Rúnico & Sigilo Procedural',
    bias: 'Selos de Salomão + Runas + Sigilo Central Procedural',
    toggles: [
      { key: 'runeRing', label: 'Anel Rúnico', default: true },
      { key: 'protrudingStar', label: 'Pontas Protuberantes', default: true },
      { key: 'centerSigil', label: 'Sigilo Central', default: true },
    ],
  },
};

// ============================================================================
// 4 Procedural SVG Transmutation Circle Generators
// ============================================================================

const LATIN_MOTTOS = [
  'VISITA INTERIORA TERRAE RECTIFICANDO INVENIES OCCULTUM LAPIDEM • SOLVE ET COAGULA • ',
  'QUOD EST SUPERIUS EST SICUT QUOD EST INFERIUS • AD PERPETRANDA MIRACULA REI UNIUS • ',
  'IGNIS NATURA RENOVATUR INTEGRA • ORA ET LABORA • AZOTH • MAGNUM OPUS • ',
  'EX NIHILO NIHIL FIT • AETHER • SULFUR • MERCURIUS • SAL • ARS LONGA VITA BREVIS • ',
];

const SYNCRETIC_INSCRIPTIONS = [
  'Α Ω • Φ Ψ Δ Λ Σ Θ Π • א ב ג ד ה ו ז ח ט י כ ל מ נ ס ע פ צ ק ר ש ת • LUX IN TENEBRIS • ',
  'ΕΝ ΤΟ ΠΑΝ • ΚΟΣΜΟΣ • ΑΙΘΗΡ • כתר חכמה בינה חסד גבורה תפארת נצח הוד יסוד מלכות • ',
  'HERMES TRISMEGISTOS • ΘΩΘ • ΟΥΡΟΒΟΡΟΣ • ΑΛΦΑ ΚΑΙ ΩΜΕΓΑ • FIAT LUX • ',
];

const ELDER_FUTHARK = ['ᚠ','ᚢ','ᚦ','ᚨ','ᚱ','ᚲ','ᚷ','ᚹ','ᚺ','ᚾ','ᛁ','ᛃ','ᛇ','ᛈ','ᛉ','ᛊ','ᛏ','ᛒ','ᛖ','ᛗ','ᛚ','ᛜ','ᛞ','ᛟ'];

function svgWrapper(uid, content, accentGlow = true) {
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480" width="480" height="480" role="img" aria-label="Círculo de Transmutação Procedural">
  <defs>
    <filter id="${uid}-glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="2.2" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <radialGradient id="${uid}-bg" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="#151a28"/>
      <stop offset="70%" stop-color="#0d1018"/>
      <stop offset="100%" stop-color="#080a0f"/>
    </radialGradient>
  </defs>
  <rect width="480" height="480" fill="url(#${uid}-bg)"/>
  <g ${accentGlow ? `filter="url(#${uid}-glow)"` : ''}>
    ${content}
  </g>
</svg>`.trim();
}

// ----------------------------------------------------------------------------
// PROPOSTA 1: Arquitetura Hermética Clássica (Viés FMA + Renascença)
// ----------------------------------------------------------------------------
function generateProposal1(seed, opts = {}) {
  const rng = mulberry32(hashSeed(`p1-${seed}`));
  const uid = `p1-${hashSeed(seed).toString(36)}`;
  const cx = 240;
  const cy = 240;

  const showInscriptions = opts.inscriptions !== false;
  const showMedallions = opts.medallions !== false;
  const accentGlow = opts.accentGlow !== false;

  const outerR = 216;
  const bandInnerR = 186;
  const midR = 152;
  const coreR = 72;

  const polyType = pick(rng, ['hexagram', 'pentagram', 'octagram', 'dual_tri_sq']);
  const rotOffset = pick(rng, [0, 15, 30, 45, 180]);
  const motto = pick(rng, LATIN_MOTTOS);
  const centerSym = pick(rng, ['philosopher_stone', 'ouroboros', 'sol', 'quintessence', 'caduceus']);
  const medallionPool = ['ignis', 'aqua', 'aer', 'terra', 'sulfur', 'mercurius', 'sal', 'sol', 'luna', 'mars', 'venus', 'saturn'];

  let parts = [];
  let defs = [];

  // Outer concentric double rings & degree ticks
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${outerR}" fill="none" stroke="#f3efe6" stroke-width="2.2"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${outerR - 6}" fill="none" stroke="#d4a853" stroke-width="1"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${bandInnerR}" fill="none" stroke="#f3efe6" stroke-width="1.8"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${bandInnerR - 5}" fill="none" stroke="#d4a853" stroke-width="0.7" stroke-dasharray="3 3"/>`);

  // Astrolabe degree ticks
  const tickCount = pick(rng, [48, 60, 72]);
  for (let i = 0; i < tickCount; i++) {
    const angle = (i * 360) / tickCount;
    const isMajor = i % 6 === 0;
    const p1 = polar(cx, cy, outerR - 6, angle);
    const p2 = polar(cx, cy, outerR - (isMajor ? 14 : 10), angle);
    parts.push(`<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="#d4a853" stroke-width="${isMajor ? 1.1 : 0.55}" opacity="${isMajor ? 0.85 : 0.45}"/>`);
  }

  // Curved Latin inscription along outer band
  if (showInscriptions) {
    const pathId = `${uid}-textring`;
    defs.push(circleTextPathDef(pathId, cx, cy, (outerR - 6 + bandInnerR) / 2 - 4, rotOffset));
    const repeated = (motto + motto).slice(0, 118);
    parts.push(`
      <text fill="#e8d8b5" font-family="Cinzel, serif" font-size="10.2" letter-spacing="2.3" opacity="0.92">
        <textPath href="#${pathId}" startOffset="2%">${repeated}</textPath>
      </text>
    `);
  }

  // Inner architectural polygon
  let vertices = [];
  if (polyType === 'hexagram') {
    const t1 = polygonPoints(cx, cy, bandInnerR - 6, 3, rotOffset);
    const t2 = polygonPoints(cx, cy, bandInnerR - 6, 3, rotOffset + 60);
    const t1In = polygonPoints(cx, cy, bandInnerR - 15, 3, rotOffset);
    const t2In = polygonPoints(cx, cy, bandInnerR - 15, 3, rotOffset + 60);
    parts.push(`<polygon points="${ptsToStr(t1)}" fill="none" stroke="#f3efe6" stroke-width="1.9"/>`);
    parts.push(`<polygon points="${ptsToStr(t2)}" fill="none" stroke="#f3efe6" stroke-width="1.9"/>`);
    parts.push(`<polygon points="${ptsToStr(t1In)}" fill="none" stroke="#d4a853" stroke-width="0.85" opacity="0.8"/>`);
    parts.push(`<polygon points="${ptsToStr(t2In)}" fill="none" stroke="#d4a853" stroke-width="0.85" opacity="0.8"/>`);
    vertices = [...t1, ...t2];
  } else if (polyType === 'pentagram') {
    const pts = polygonPoints(cx, cy, bandInnerR - 6, 5, rotOffset);
    const starOrder = [pts[0], pts[2], pts[4], pts[1], pts[3]];
    parts.push(`<polygon points="${ptsToStr(pts)}" fill="none" stroke="#d4a853" stroke-width="1.1" opacity="0.75"/>`);
    parts.push(`<polygon points="${ptsToStr(starOrder)}" fill="none" stroke="#f3efe6" stroke-width="2"/>`);
    const innerPts = polygonPoints(cx, cy, bandInnerR - 16, 5, rotOffset);
    const innerOrder = [innerPts[0], innerPts[2], innerPts[4], innerPts[1], innerPts[3]];
    parts.push(`<polygon points="${ptsToStr(innerOrder)}" fill="none" stroke="#d4a853" stroke-width="0.8"/>`);
    vertices = pts;
  } else if (polyType === 'octagram') {
    const s1 = polygonPoints(cx, cy, bandInnerR - 6, 4, rotOffset);
    const s2 = polygonPoints(cx, cy, bandInnerR - 6, 4, rotOffset + 45);
    parts.push(`<polygon points="${ptsToStr(s1)}" fill="none" stroke="#f3efe6" stroke-width="1.9"/>`);
    parts.push(`<polygon points="${ptsToStr(s2)}" fill="none" stroke="#f3efe6" stroke-width="1.9"/>`);
    parts.push(`<polygon points="${ptsToStr(polygonPoints(cx, cy, midR, 8, rotOffset + 22.5))}" fill="none" stroke="#d4a853" stroke-width="0.9" stroke-dasharray="4 3"/>`);
    vertices = [...s1, ...s2];
  } else {
    // Dual triangle + inscribed square (FMA classic)
    const sq = polygonPoints(cx, cy, bandInnerR - 8, 4, rotOffset + 45);
    const tri = polygonPoints(cx, cy, bandInnerR - 6, 3, rotOffset);
    const tri2 = polygonPoints(cx, cy, midR, 3, rotOffset + 180);
    parts.push(`<polygon points="${ptsToStr(sq)}" fill="none" stroke="#d4a853" stroke-width="1.3"/>`);
    parts.push(`<polygon points="${ptsToStr(tri)}" fill="none" stroke="#f3efe6" stroke-width="2"/>`);
    parts.push(`<polygon points="${ptsToStr(tri2)}" fill="none" stroke="#f3efe6" stroke-width="1.3" opacity="0.85"/>`);
    vertices = sq;
  }

  // Secondary inner ring & radial rays
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${midR}" fill="none" stroke="#d4a853" stroke-width="0.9" opacity="0.55"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${coreR}" fill="#0c0f17" stroke="#f3efe6" stroke-width="1.9"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${coreR - 7}" fill="none" stroke="#d4a853" stroke-width="1"/>`);

  // Medallions at vertices holding alchemical symbols
  if (showMedallions) {
    const medCount = Math.min(vertices.length, 6);
    for (let i = 0; i < medCount; i++) {
      const v = vertices[i];
      const symKey = medallionPool[(Math.floor(rng() * medallionPool.length) + i) % medallionPool.length];
      parts.push(`<circle cx="${v.x}" cy="${v.y}" r="21" fill="#0c0f17" stroke="#f3efe6" stroke-width="1.5"/>`);
      parts.push(`<circle cx="${v.x}" cy="${v.y}" r="17.5" fill="none" stroke="#d4a853" stroke-width="0.8"/>`);
      parts.push(embedSymbol(symKey, v.x, v.y, 0.56, '#f3efe6'));
    }
  }

  // Center focal emblem
  parts.push(embedSymbol(centerSym, cx, cy, 1.85, '#d4a853'));

  return svgWrapper(uid, `<defs>${defs.join('')}</defs>${parts.join('')}`, accentGlow);
}

// ----------------------------------------------------------------------------
// PROPOSTA 2: Vetor Assimétrico & Fluxo Direcional (Viés Mustang / Alkahestry)
// ----------------------------------------------------------------------------
function generateProposal2(seed, opts = {}) {
  const rng = mulberry32(hashSeed(`p2-${seed}`));
  const uid = `p2-${hashSeed(seed).toString(36)}`;

  const asymmetryBoost = opts.asymmetryBoost !== false;
  const showOrbitals = opts.orbitalArcs !== false;
  const showInscriptions = opts.inscriptions !== false;

  // Deliberately shifted primary center!
  const axisAngle = pick(rng, [0, 35, -35, 180, 90]);
  const shiftDist = asymmetryBoost ? randRange(rng, 28, 46) : 14;
  const focal = polar(240, 240, shiftDist, axisAngle);
  const cx = focal.x;
  const cy = focal.y;
  const oppAngle = axisAngle + 180;

  let parts = [];
  let defs = [];

  // Subtle off-center astrolabe backdrop ring
  parts.push(`<circle cx="240" cy="240" r="204" fill="none" stroke="#d4a853" stroke-width="0.7" stroke-dasharray="5 5" opacity="0.45"/>`);

  // Protruding directional spine / cross-spear axis (Mustang / Astrolabe inspiration)
  const tipA = polar(240, 240, 224, axisAngle);
  const tipB = polar(240, 240, 226, oppAngle);
  parts.push(`<line x1="${tipA.x}" y1="${tipA.y}" x2="${tipB.x}" y2="${tipB.y}" stroke="#f3efe6" stroke-width="1.6" opacity="0.9"/>`);

  // Protruding flame/vector diamond spearhead on the opposite side
  const spearBase = polar(240, 240, 145, oppAngle);
  const spearL = polar(spearBase.x, spearBase.y, 26, oppAngle - 90);
  const spearR = polar(spearBase.x, spearBase.y, 26, oppAngle + 90);
  const spearTip = polar(240, 240, 226, oppAngle);
  const spearInner = polar(240, 240, 108, oppAngle);
  parts.push(`<polygon points="${spearTip.x},${spearTip.y} ${spearR.x},${spearR.y} ${spearInner.x},${spearInner.y} ${spearL.x},${spearL.y}" fill="#0c0f17" stroke="#f3efe6" stroke-width="1.8"/>`);
  parts.push(`<polygon points="${polar(240,240,208,oppAngle).x},${polar(240,240,208,oppAngle).y} ${polar(spearBase.x,spearBase.y,14,oppAngle+90).x},${polar(spearBase.x,spearBase.y,14,oppAngle+90).y} ${polar(240,240,124,oppAngle).x},${polar(240,240,124,oppAngle).y} ${polar(spearBase.x,spearBase.y,14,oppAngle-90).x},${polar(spearBase.x,spearBase.y,14,oppAngle-90).y}" fill="none" stroke="#38bdf8" stroke-width="1.1"/>`);

  // Crossbar protruding asymmetrically
  const barAnchor = polar(240, 240, 125, oppAngle);
  const barL = polar(barAnchor.x, barAnchor.y, 64, oppAngle - 90);
  const barR = polar(barAnchor.x, barAnchor.y, 92, oppAngle + 90); // Intentionally unequal lengths!
  parts.push(`<line x1="${barL.x}" y1="${barL.y}" x2="${barR.x}" y2="${barR.y}" stroke="#d4a853" stroke-width="1.4"/>`);
  parts.push(`<circle cx="${barL.x}" cy="${barL.y}" r="5" fill="#0d1018" stroke="#d4a853" stroke-width="1.3"/>`);
  parts.push(`<circle cx="${barR.x}" cy="${barR.y}" r="8" fill="#0d1018" stroke="#f3efe6" stroke-width="1.4"/>`);

  // Eccentric orbital arcs with sweeping tension
  if (showOrbitals) {
    const arcSpecs = [
      { r: 174, a1: axisAngle - 115, a2: axisAngle + 95, stroke: '#f3efe6', w: 1.7 },
      { r: 186, a1: axisAngle - 80, a2: axisAngle + 145, stroke: '#d4a853', w: 1.1 },
      { r: 148, a1: oppAngle - 75, a2: oppAngle + 110, stroke: '#38bdf8', w: 1.1 },
    ];
    for (const a of arcSpecs) {
      parts.push(`<path d="${arcPath(240, 240, a.r, a.a1, a.a2)}" fill="none" stroke="${a.stroke}" stroke-width="${a.w}" stroke-linecap="round"/>`);
      const endPt = polar(240, 240, a.r, a.a2);
      parts.push(`<circle cx="${endPt.x}" cy="${endPt.y}" r="3.4" fill="${a.stroke}"/>`);
    }
  }

  // Primary off-center transmutation ring
  const mainR = 114;
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${mainR}" fill="#0c0f17" stroke="#f3efe6" stroke-width="2.3"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${mainR - 8}" fill="none" stroke="#d4a853" stroke-width="1"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${mainR - 28}" fill="none" stroke="#f3efe6" stroke-width="1.3"/>`);

  // Directional inscribed flame triangle + offset crescent
  const tri = polygonPoints(cx, cy, mainR - 9, 3, axisAngle);
  parts.push(`<polygon points="${ptsToStr(tri)}" fill="none" stroke="#f3efe6" stroke-width="1.9"/>`);
  const triSmall = polygonPoints(cx, cy, mainR - 30, 3, oppAngle);
  parts.push(`<polygon points="${ptsToStr(triSmall)}" fill="none" stroke="#d4a853" stroke-width="1.2"/>`);

  // Localized partial curved inscription (NOT full 360° — breaks symmetry!)
  if (showInscriptions) {
    const pId = `${uid}-arc-txt`;
    defs.push(`<path id="${pId}" d="${arcPath(cx, cy, mainR - 18, axisAngle - 105, axisAngle + 105)}" />`);
    const phrase = pick(rng, ['IGNIS • FLAMMA • AETHER • VOLUNTAS', 'ALKAHESTRY • FLUXUS • TERRAE • IGNIS', 'SOLVE • DIRECTIONEM • COAGULA']);
    parts.push(`
      <text fill="#e8d8b5" font-family="Cinzel, serif" font-size="9.5" letter-spacing="2.2">
        <textPath href="#${pId}" startOffset="8%">${phrase}</textPath>
      </text>
    `);
  }

  // Asymmetric satellite nodes linked by directional chords
  const satDefs = [
    { dist: 162, ang: axisAngle + 108, r: 22, sym: pick(rng, ['ignis', 'sulfur', 'mars']) },
    { dist: 152, ang: axisAngle - 118, r: 17, sym: pick(rng, ['aer', 'mercurius', 'sol']) },
    { dist: 185, ang: axisAngle + 54, r: 14, sym: pick(rng, ['luna', 'sal', 'aqua']) },
  ];
  for (const s of satDefs) {
    const pt = polar(240, 240, s.dist, s.ang);
    parts.push(`<line x1="${cx}" y1="${cy}" x2="${pt.x}" y2="${pt.y}" stroke="#d4a853" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.75"/>`);
    parts.push(`<circle cx="${pt.x}" cy="${pt.y}" r="${s.r}" fill="#0c0f17" stroke="#f3efe6" stroke-width="1.5"/>`);
    parts.push(embedSymbol(s.sym, pt.x, pt.y, s.r / 34, '#d4a853'));
  }

  // Focal center crest
  const centerSym = pick(rng, ['ignis', 'sulfur', 'sol', 'phoenix_tri']);
  if (centerSym === 'phoenix_tri') {
    parts.push(embedSymbol('ignis', cx, cy - 4, 1.45, '#f3efe6'));
    parts.push(embedSymbol('mercurius', cx, cy + 4, 0.95, '#38bdf8'));
  } else {
    parts.push(embedSymbol(centerSym, cx, cy, 1.55, '#f3efe6'));
  }

  return svgWrapper(uid, `<defs>${defs.join('')}</defs>${parts.join('')}`, true);
}

// ----------------------------------------------------------------------------
// PROPOSTA 3: Sincretismo Mitológico & Geometria Sagrada
// ----------------------------------------------------------------------------
function generateProposal3(seed, opts = {}) {
  const rng = mulberry32(hashSeed(`p3-${seed}`));
  const uid = `p3-${hashSeed(seed).toString(36)}`;
  const cx = 240;
  const cy = 240;

  const showLattice = opts.sacredLattice !== false;
  const showInscriptions = opts.inscriptions !== false;
  const showFiligree = opts.filigree !== false;

  const latticeMode = pick(rng, ['flower', 'sephiroth', 'vesica_lotus']);
  const mythCenter = pick(rng, ['eye_of_horus', 'ankh', 'ouroboros', 'tree_of_life', 'chi_rho', 'labrys', 'caduceus']);
  const inscription = pick(rng, SYNCRETIC_INSCRIPTIONS);

  let parts = [];
  let defs = [];

  // Celestial outer rings
  parts.push(`<circle cx="${cx}" cy="${cy}" r="216" fill="none" stroke="#d4a853" stroke-width="2"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="208" fill="none" stroke="#f3efe6" stroke-width="0.8"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="182" fill="none" stroke="#d4a853" stroke-width="1.6"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="174" fill="none" stroke="#38bdf8" stroke-width="0.7" opacity="0.65"/>`);

  // Ornamental solar filigree / lotus petals around outer ring
  if (showFiligree) {
    const rays = pick(rng, [12, 16, 24]);
    for (let i = 0; i < rays; i++) {
      const ang = (i * 360) / rays;
      const p1 = polar(cx, cy, 174, ang);
      const p2 = polar(cx, cy, i % 2 === 0 ? 156 : 164, ang);
      parts.push(`<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="#d4a853" stroke-width="${i % 2 === 0 ? 1.2 : 0.7}" opacity="0.7"/>`);
      if (i % 2 === 0) {
        const dot = polar(cx, cy, 212, ang);
        parts.push(`<circle cx="${dot.x}" cy="${dot.y}" r="2" fill="#d4a853"/>`);
      }
    }
  }

  // Syncretic Greek/Hebrew ring inscription
  if (showInscriptions) {
    const pId = `${uid}-sync-txt`;
    defs.push(circleTextPathDef(pId, cx, cy, 191, 15));
    parts.push(`
      <text fill="#e8d8b5" font-family="Cormorant Garamond, serif" font-size="13.5" letter-spacing="3">
        <textPath href="#${pId}" startOffset="2%">${(inscription + inscription).slice(0, 96)}</textPath>
      </text>
    `);
  }

  // Sacred Geometry Lattice
  if (showLattice) {
    if (latticeMode === 'flower') {
      const rPetal = 56;
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${rPetal}" fill="none" stroke="#f3efe6" stroke-width="1" opacity="0.55"/>`);
      for (let i = 0; i < 6; i++) {
        const p = polar(cx, cy, rPetal, i * 60);
        parts.push(`<circle cx="${p.x}" cy="${p.y}" r="${rPetal}" fill="none" stroke="#d4a853" stroke-width="1" opacity="0.6"/>`);
        const p2 = polar(cx, cy, rPetal * 1.732, i * 60 + 30);
        parts.push(`<circle cx="${p2.x}" cy="${p2.y}" r="${rPetal * 0.52}" fill="none" stroke="#38bdf8" stroke-width="0.75" opacity="0.45"/>`);
      }
    } else if (latticeMode === 'sephiroth') {
      // 10 Sephiroth nodes + sacred paths
      const sephNodes = [
        [0, -135], [-66, -88], [66, -88],
        [-66, -12], [66, -12], [0, 8],
        [-66, 78], [66, 78], [0, 108], [0, 150],
      ].map(([dx, dy]) => ({ x: cx + dx, y: cy + dy }));
      const pairs = [
        [0,1],[0,2],[1,2],[1,3],[2,4],[1,5],[2,5],[3,4],[3,5],[4,5],
        [3,6],[4,7],[5,6],[5,7],[5,8],[6,7],[6,8],[7,8],[8,9],[6,9],[7,9],[0,5],
      ];
      for (const [a, b] of pairs) {
        parts.push(`<line x1="${sephNodes[a].x}" y1="${sephNodes[a].y}" x2="${sephNodes[b].x}" y2="${sephNodes[b].y}" stroke="#d4a853" stroke-width="1" opacity="0.55"/>`);
      }
      for (const n of sephNodes) {
        parts.push(`<circle cx="${n.x}" cy="${n.y}" r="11" fill="#0d1018" stroke="#f3efe6" stroke-width="1.3"/>`);
        parts.push(`<circle cx="${n.x}" cy="${n.y}" r="4" fill="#d4a853" opacity="0.8"/>`);
      }
    } else {
      // Vesica Piscis + Golden Ratio concentric offset rings
      parts.push(`<circle cx="${cx - 44}" cy="${cy}" r="108" fill="none" stroke="#d4a853" stroke-width="1.2" opacity="0.65"/>`);
      parts.push(`<circle cx="${cx + 44}" cy="${cy}" r="108" fill="none" stroke="#d4a853" stroke-width="1.2" opacity="0.65"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy - 44}" r="108" fill="none" stroke="#38bdf8" stroke-width="0.9" opacity="0.45"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy + 44}" r="108" fill="none" stroke="#38bdf8" stroke-width="0.9" opacity="0.45"/>`);
    }
  }

  // Twin Lunar Crescents framing East/West (classic syncretic balance)
  parts.push(`<path d="M 88 214 A 28 28 0 1 0 88 266 A 21 24 0 1 1 88 214 Z" fill="none" stroke="#f3efe6" stroke-width="1.5" opacity="0.85"/>`);
  parts.push(`<path d="M 392 214 A 28 28 0 1 1 392 266 A 21 24 0 1 0 392 214 Z" fill="none" stroke="#f3efe6" stroke-width="1.5" opacity="0.85"/>`);

  // Center Sacred Medallion
  parts.push(`<circle cx="${cx}" cy="${cy}" r="60" fill="#0b0e16" stroke="#f3efe6" stroke-width="2"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="53" fill="none" stroke="#d4a853" stroke-width="1" stroke-dasharray="2 3"/>`);
  parts.push(embedSymbol(mythCenter, cx, cy, 1.85, '#f3efe6'));

  return svgWrapper(uid, `<defs>${defs.join('')}</defs>${parts.join('')}`, true);
}

// ----------------------------------------------------------------------------
// PROPOSTA 4: Grimório Rúnico & Sigilo Procedural (Selos de Salomão + Runas)
// ----------------------------------------------------------------------------
function generateProposal4(seed, opts = {}) {
  const rng = mulberry32(hashSeed(`p4-${seed}`));
  const uid = `p4-${hashSeed(seed).toString(36)}`;
  const cx = 240;
  const cy = 240;

  const showRunes = opts.runeRing !== false;
  const showProtruding = opts.protrudingStar !== false;
  const showSigil = opts.centerSigil !== false;

  const starPoints = pick(rng, [5, 7, 8, 9]);
  const starStep = starPoints === 5 ? 2 : starPoints === 7 ? 3 : starPoints === 8 ? 3 : 4;
  const rotOffset = pick(rng, [0, 18, 22.5, 36]);

  let parts = [];

  // Outer planetary pentacle double border
  parts.push(`<circle cx="${cx}" cy="${cy}" r="218" fill="none" stroke="#f3efe6" stroke-width="2.1"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="212" fill="none" stroke="#d4a853" stroke-width="0.9"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="182" fill="none" stroke="#f3efe6" stroke-width="1.7"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="144" fill="none" stroke="#d4a853" stroke-width="1.1" stroke-dasharray="6 4"/>`);

  // Radially oriented Elder Futhark Rune Band
  if (showRunes) {
    const runeCount = 24;
    for (let i = 0; i < runeCount; i++) {
      const ang = (i * 360) / runeCount;
      const pt = polar(cx, cy, 197, ang);
      const rune = ELDER_FUTHARK[(i + Math.floor(rng() * 5)) % ELDER_FUTHARK.length];
      parts.push(`
        <text x="${pt.x}" y="${pt.y}" fill="#e8d8b5" font-family="Inter, sans-serif" font-size="14" font-weight="600"
          text-anchor="middle" dominant-baseline="central" transform="rotate(${ang.toFixed(1)}, ${pt.x}, ${pt.y})">${rune}</text>
      `);
      // Divider ticks between runes
      const sepAng = ang + 360 / (runeCount * 2);
      const s1 = polar(cx, cy, 182, sepAng);
      const s2 = polar(cx, cy, 212, sepAng);
      parts.push(`<line x1="${s1.x}" y1="${s1.y}" x2="${s2.x}" y2="${s2.y}" stroke="#d4a853" stroke-width="0.5" opacity="0.4"/>`);
    }
  }

  // Compound Star Polygon whose tips protrude cleanly past the inner ring!
  const outerStarR = showProtruding ? 178 : 142;
  const pts = polygonPoints(cx, cy, outerStarR, starPoints, rotOffset);
  let polyOrder = [];
  let idx = 0;
  for (let i = 0; i < starPoints; i++) {
    polyOrder.push(pts[idx]);
    idx = (idx + starStep) % starPoints;
  }
  parts.push(`<polygon points="${ptsToStr(polyOrder)}" fill="none" stroke="#f3efe6" stroke-width="1.8" stroke-linejoin="miter"/>`);

  // Secondary offset geometric web
  const webPts = polygonPoints(cx, cy, 144, starPoints, rotOffset + 180 / starPoints);
  parts.push(`<polygon points="${ptsToStr(webPts)}" fill="none" stroke="#38bdf8" stroke-width="0.95" opacity="0.65"/>`);

  // Protruding vertex sigil capsules
  if (showProtruding) {
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      parts.push(`<circle cx="${p.x}" cy="${p.y}" r="10.5" fill="#0b0e16" stroke="#d4a853" stroke-width="1.3"/>`);
      parts.push(`<circle cx="${p.x}" cy="${p.y}" r="2.6" fill="#38bdf8"/>`);
    }
  }

  // Inner seal chamber
  parts.push(`<circle cx="${cx}" cy="${cy}" r="84" fill="#0b0e16" stroke="#f3efe6" stroke-width="2"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="76" fill="none" stroke="#d4a853" stroke-width="0.85" stroke-dasharray="2 3"/>`);

  // Procedural Center Sigil-Wheel (Kamea / Chaos Magick / Planetary Sigil style)
  if (showSigil) {
    // 3x3 + radial anchor grid inside core
    const gridPts = [];
    for (let ring = 1; ring <= 2; ring++) {
      const r = ring * 26;
      const count = ring === 1 ? 6 : 8;
      for (let i = 0; i < count; i++) {
        gridPts.push(polar(cx, cy, r, i * (360 / count) + rotOffset));
      }
    }
    gridPts.push({ x: cx, y: cy });

    const steps = 6 + Math.floor(rng() * 4);
    const chosen = [];
    for (let i = 0; i < steps; i++) {
      chosen.push(pick(rng, gridPts));
    }

    const d = chosen.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    parts.push(`<path d="${d}" fill="none" stroke="#f3efe6" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`);

    // Start circle-loop (classic planetary sigil start marker)
    const start = chosen[0];
    parts.push(`<circle cx="${start.x}" cy="${start.y}" r="6" fill="#0b0e16" stroke="#d4a853" stroke-width="2"/>`);

    // End perpendicular T-bar (classic planetary sigil terminator)
    const end = chosen[chosen.length - 1];
    const prev = chosen[chosen.length - 2] || { x: cx, y: cy };
    const ang = Math.atan2(end.y - prev.y, end.x - prev.x) + Math.PI / 2;
    const t1x = (end.x + Math.cos(ang) * 9).toFixed(2);
    const t1y = (end.y + Math.sin(ang) * 9).toFixed(2);
    const t2x = (end.x - Math.cos(ang) * 9).toFixed(2);
    const t2y = (end.y - Math.sin(ang) * 9).toFixed(2);
    parts.push(`<line x1="${t1x}" y1="${t1y}" x2="${t2x}" y2="${t2y}" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/>`);

    // Subtle secondary accent cross on a mid-node
    const mid = chosen[Math.floor(chosen.length / 2)];
    parts.push(`<circle cx="${mid.x}" cy="${mid.y}" r="3.2" fill="#d4a853"/>`);
  }

  return svgWrapper(uid, parts.join(''), true);
}

// ============================================================================
// Public Dispatcher
// ============================================================================

export function generateProposalSVG(proposalId, seed = 'AURUM-1618', opts = {}) {
  const id = Number(proposalId);
  switch (id) {
    case 1:
      return generateProposal1(seed, opts);
    case 2:
      return generateProposal2(seed, opts);
    case 3:
      return generateProposal3(seed, opts);
    case 4:
      return generateProposal4(seed, opts);
    default:
      return generateProposal1(seed, opts);
  }
}

// Genomes, crossing, mutation, instability, rarity, pricing and naming. Pure functions, no DOM.
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';

export const FAMILIES = ['root', 'bush', 'vine', 'grain', 'flower', 'gourd', 'tree'];   // Build 271: small fruit trees
export const ARCHETYPES = ['taper', 'lumpy', 'bulb', 'crown', 'cluster', 'pod', 'elongated', 'ribbed', 'ear', 'head', 'spiky', 'star', 'berry', 'waisted'];
export const PATTERNS = ['none', 'stripes', 'spots', 'gradient'];
export const LEAF_SHAPES = ['round', 'pointed', 'frond', 'blade'];
export const TOPS = ['crown', 'stem', 'none'];
// The skin laid over any body shape (Build 101): crossing mixes body and skin freely, so a carrot × pumpkin can give a
// ribbed carrot. Older genomes had the skin baked into the shape; they get it from SURFACE_OF and keep their ids.
export const SURFACES = ['smooth', 'bumpy', 'ribbed', 'spiky', 'warty', 'netted'];
export const SURFACE_OF = { lumpy: 'bumpy', ribbed: 'ribbed', spiky: 'spiky' };
export const defaultSurface = arch => SURFACE_OF[arch] || 'smooth';
// the bodies a skin shows on; spikes of grain, flower heads, cobs and stars keep their own look and carry the skin hidden
export const SKINNED = new Set(['taper', 'berry', 'lumpy', 'bulb', 'crown', 'elongated', 'ribbed', 'spiky', 'pod', 'waisted']);
// Body warps (Build 104): bulge moves the widest point up (1) or down (0), pinch draws in a waist. Neutral (0.5, 0) is
// left out of the id, so every older crop keeps its own; a bred child drifts off neutral and is drawn from its outline.
export const WARP_NEUTRAL = { bulge: 0.5, pinch: 0 };
export const warped = g => Math.abs((g.bulge ?? 0.5) - 0.5) > 0.1 || (g.pinch ?? 0) > 0.1;
export const shownSurface = g => SKINNED.has(g.archetype) && g.surface ? g.surface : defaultSurface(g.archetype);
// Blended bodies (Build 103): a child of two solid shapes carries both, the lead one (archetype) and a second one (shape2)
// at shapeMix (0 = pure, up to 0.5 = halfway), and is drawn in between. Crossing mixes the parents' shape weights, so a
// line keeps its history: a carrot × tomato child crossed back to a carrot drifts back toward the carrot.
export const shapeWeights = g => { const n = normaliseGenome(g); return n.shapeMix > 0 ? { [n.archetype]: 1 - n.shapeMix, [n.shape2]: n.shapeMix } : { [n.archetype]: 1 }; };
const blendable = w => Object.keys(w).every(a => SKINNED.has(a));
export const RARE_TRAITS = ['golden', 'glowing', 'multiHarvest', 'frostHardy'];   // needing less water is the thirst gene, not a trait

// Gene table. type: cat (categorical) | num (0..1 unless min/max) | int | bool. w = rarity weight function.
export const GENES = [
  { k: 'family', type: 'cat', values: FAMILIES, w: v => ({ root: 0, bush: 0.5, gourd: 1, vine: 1, grain: 1, flower: 2, tree: 1 })[v] },
  { k: 'archetype', type: 'cat', values: ARCHETYPES, w: v => ({ taper: 0, lumpy: 0, bulb: 0, crown: 1, cluster: 1, pod: 1, elongated: 1, ribbed: 1.5, ear: 1.5, head: 1.5, spiky: 5, star: 7, waisted: 1.5 })[v] },
  { k: 'surface', type: 'cat', values: SURFACES, w: (v, g) => g && (v === defaultSurface(g.archetype) || shownSurface(g) !== v) ? 0 : ({ smooth: 0, bumpy: 0.5, ribbed: 1, spiky: 2, warty: 1, netted: 1.5 })[v] },
  { k: 'elongation', type: 'num' }, { k: 'width', type: 'num' }, { k: 'bumpiness', type: 'num' },
  { k: 'ribs', type: 'num' }, { k: 'tip', type: 'num' }, { k: 'curve', type: 'num' },
  { k: 'top', type: 'cat', values: TOPS },
  { k: 'count', type: 'int', min: 1, max: 8, w: v => v >= 7 ? 3 : v >= 5 ? 1.5 : 0 },
  { k: 'size', type: 'num', w: v => v > 0.85 ? 2.5 : v > 0.7 ? 1 : v < 0.15 ? 1.5 : 0 },
  { k: 'hue1', type: 'num', min: 0, max: 360, wrap: true, w: hueRarity },
  { k: 'sat1', type: 'num' }, { k: 'light1', type: 'num' },
  { k: 'hue2', type: 'num', min: 0, max: 360, wrap: true }, { k: 'sat2', type: 'num' }, { k: 'light2', type: 'num' },
  { k: 'pattern', type: 'cat', values: PATTERNS, w: v => ({ none: 0, stripes: 2, spots: 2, gradient: 1.5 })[v] },
  { k: 'leafShape', type: 'cat', values: LEAF_SHAPES }, { k: 'leafDensity', type: 'num' }, { k: 'height', type: 'num' },
  { k: 'leafHue', type: 'num', min: 60, max: 180, w: v => (v < 80 || v > 150) ? 1 : 0 },
  { k: 'growHours', type: 'num', min: 2, max: 60, w: v => v > 30 ? 1 : 0 },
  { k: 'thirst', type: 'num' },        // care genes carry no rarity: they pay in your time, not at the cart
  { k: 'hardiness', type: 'num' },
  { k: 'ripeHours', type: 'num', min: 6, max: 72 },
  { k: 'sugar', type: 'num', noId: true },   // what the dryer makes of it: sweet dries dear, bland is not worth drying (Build 67; not in the id, so older species keep theirs)
  { k: 'skin', type: 'num', noId: true },    // thick skin dries slowly
  { k: 'regrow', type: 'bool', w: v => v ? 1 : 0 },
  { k: 'vigor', type: 'num' },        // hybrid vigour: set by cross(), not blended; pays at the cart (see produceValue)
  { k: 'bulge', type: 'num', w: v => Math.abs(v - 0.5) > 0.35 ? 0.5 : 0 },
  { k: 'pinch', type: 'num', w: v => v > 0.6 ? 1 : 0 },
  // Build 192: heat, shown in Scoville. The chilli starts hot, every other crop at none; breeding the hottest is a long
  // chase (see scoville). Not in the id, so older species keep theirs; rare only when really hot
  { k: 'heat', type: 'num', noId: true, def: 0, w: v => v >= 0.9 ? 3 : v >= 0.75 ? 1.5 : 0 },
  // Build 271: how much it loves the heat: the tropical crops grow faster in summer and slower in winter (see warmthGrowth).
  // Every older crop has none; like heat, a child of two parents without it has none, so older crosses come out the same
  { k: 'warmth', type: 'num', noId: true, def: 0, min: -1 },   // Build 430: below 0, cold-loving: faster in winter, slower in summer
  { k: 'spice', type: 'num', noId: true, def: 0, w: v => v >= 0.5 ? 2 : 0 },   // Build 430: saffron's: a spice sells for many times a crop (only a child of two spiced parents keeps it)
  // Build 440: how it grows, for the look: a grain's head upright (wheat, 0), bearded (barley), an open spray (oats) or
  // hanging (rice, 1); a leafy head firm (cabbage, 0) or loose leaves (spinach, 1). Last, so older crosses come out the same
  { k: 'habit', type: 'num', noId: true, def: 0 },
  // Build 463: the corm, saffron's (a rare trait, kept as a gene so it is not in the id): it sets no seed (the seed rack won't take
  // it), regrows from its corm after picking, now and then gives a corm to plant (genetics.corm.drop), is too delicate for a
  // picker, and sells for more (its rarity). Inherited as the rare traits are (three in four from two, one in four from one,
  // seldom from neither, across families), on dice of its own so every other cross comes out as before
  { k: 'corm', type: 'num', noId: true, def: 0, w: v => v >= 0.5 ? CONFIG.genetics.corm.weight : 0 },
  // Build 661: the brewing trait (Cillian: new drinks from the bench, not from new stations). Wild hops carry it; a crop that
  // carries it goes in the copper in the hops' place and gives the drink its kind, its worth and its colour. From two parents
  // with it, rareInheritBoth of children keep it; from one, brew.one; from none, never. Not in the id, like the corm
  { k: 'brew', type: 'num', noId: true, def: 0, w: v => v >= 0.5 ? CONFIG.genetics.brew.weight : 0 },
];
export const hasCorm = g => (g?.corm || 0) >= 0.5;
export const hasBrew = g => (g?.brew || 0) >= 0.5;   // Build 661
export const warmthGrowth = (g, season) => 1 + (g?.warmth || 0) * (CONFIG.seasons.warmth?.[season] || 0);
// Scoville from the heat gene: none at 0, the chilli's 0.45 about 15,000 (a hot cayenne), 0.8 about 400,000, 1 about 2.5 million
export const scoville = h => !(h > 0.02) ? 0 : (v => v < 1000 ? Math.round(v / 10) * 10 : v < 100000 ? Math.round(v / 100) * 100 : Math.round(v / 1000) * 1000)(228.6 * (Math.exp(9.3 * h) - 1));
export const scovilleText = h => `${scoville(h).toLocaleString('en-US')} Scoville`;
export const TRAIT_WEIGHT = { golden: 8, glowing: 7, multiHarvest: 5, frostHardy: 4 };

function hueRarity(h) {
  if (h >= 200 && h <= 260) return 3;   // blue
  if (h > 160 && h < 200) return 2;     // cyan
  if (h > 260 && h <= 340) return 1.5;  // purple / magenta
  return 0;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const r2 = v => Math.round(v * 100) / 100;

export function normaliseGenome(g) {
  const out = { ...g, traits: { ...(g.traits || {}) } };
  if (!SURFACES.includes(out.surface)) out.surface = defaultSurface(ARCHETYPES.includes(out.archetype) ? out.archetype : ARCHETYPES[0]);
  for (const [k, v] of Object.entries(WARP_NEUTRAL)) if (typeof out[k] !== 'number' || Number.isNaN(out[k])) out[k] = v;
  if (!ARCHETYPES.includes(out.shape2) || !(out.shapeMix > 0)) { out.shape2 = ARCHETYPES.includes(out.archetype) ? out.archetype : ARCHETYPES[0]; out.shapeMix = 0; }
  else out.shapeMix = r2(Math.min(0.5, out.shapeMix));
  for (const spec of GENES) {
    let v = out[spec.k];
    if (spec.type === 'cat') { if (!spec.values.includes(v)) v = spec.values[0]; }
    else if (spec.type === 'bool') v = !!v;
    else {
      const lo = spec.min ?? 0, hi = spec.max ?? 1;
      if (typeof v !== 'number' || Number.isNaN(v)) v = spec.def ?? (lo + hi) / 2;   // Build 192: a gene added later can say what an older genome had
      if (spec.wrap) v = ((v % (hi - lo)) + (hi - lo)) % (hi - lo) + lo; else v = clamp(v, lo, hi);
      v = spec.type === 'int' ? Math.round(v) : r2(v);
    }
    out[spec.k] = v;
  }
  for (const t of RARE_TRAITS) out.traits[t] = !!out.traits[t];
  out.gen = out.gen || 0;
  return out;
}

export function canonical(g) {
  const n = normaliseGenome(g);
  const parts = GENES.filter(s => !s.noId && !(s.k === 'surface' && n.surface === defaultSurface(n.archetype)) && !(s.k in WARP_NEUTRAL && n[s.k] === WARP_NEUTRAL[s.k])).map(s => `${s.k}=${n[s.k]}`);   // the skin a shape always had is left out, so old ids hold
  if (n.shapeMix > 0) parts.push(`shape2=${n.shape2}`, `shapeMix=${n.shapeMix}`);   // a pure shape adds nothing, so old ids hold
  parts.push('traits=' + RARE_TRAITS.filter(t => n.traits[t]).join('+'));
  return parts.join(';');
}
export const genomeId = g => 'sp_' + hashString(canonical(g)).toString(36);

// ---------- rarity, tier, price ----------
// Build 334: the rarity generations give: full steps up to softFrom, then a bend (the log of the generations past it)
export function genRarity(gen, step = CONFIG.genetics.generationRarity, from = CONFIG.genetics.softFrom, span = CONFIG.genetics.softSpan) {   /* Build 743: the bend's own numbers, so the old one can be worked out */
  const a = Math.min(gen, from) * step; if (gen <= from) return a;
  return a + step * span * Math.log(1 + (gen - from) / span);
}
export function rarityScore(g) {
  let s = 0;
  for (const spec of GENES) if (spec.w) s += spec.w(g[spec.k], g) || 0;
  for (const t of RARE_TRAITS) if (g.traits?.[t]) s += TRAIT_WEIGHT[t];
  s += Math.min(CONFIG.genetics.maxGenerationRarity, genRarity(g.gen || 0)) + (g.legacy || 0);   // Build 385: a line bred before the step came down keeps what it had
  return r2(s);
}
export function tierOf(score) {
  const t = CONFIG.tiers.thresholds;
  if (score >= t.legendary) return 'legendary';
  if (score >= t.epic) return 'epic';
  if (score >= t.rare) return 'rare';
  if (score >= t.uncommon) return 'uncommon';
  return 'common';
}
export const growRealMinutes = g => g.growHours * (CONFIG.time.dayRealSeconds / 24) / 60;
// Build 397: a span of game hours in words, as the cards show grow and ripen times: "under an hour", "~5 h", "~2 days 3 h"
// Build 398: and what that is in real time (a game day is time.dayRealSeconds), set beside it: "~7 h · 3 min real"
export const realTimeWord = v => { const m = v * CONFIG.time.dayRealSeconds / 24 / 60; if (m < 1) return 'under a minute real'; if (m < 60) return `${Math.ceil(m)} min real`; const h = Math.floor(m / 60), r = Math.round(m % 60); return `${h} h${r ? ` ${r} min` : ''} real`; };
export const gameAndReal = v => `${gameHoursWord(v)} · ${realTimeWord(v)}`;
export const gameHoursWord = v => { if (v < 1) return 'under an hour'; const h = Math.ceil(v), d = Math.floor(h / 24), r = h % 24; return d ? `~${d} day${d === 1 ? '' : 's'}${r ? ` ${r} h` : ''}` : `~${h} h`; };

// value of one produce item; a harvest yields `count` of them
export const ratePerMinute = rarity => CONFIG.tiers.rateBase * Math.pow(CONFIG.tiers.rateGrowth, rarity);
export function produceValue(g, rarity) {
  const rate = ratePerMinute(rarity);
  let harvest = rate * growRealMinutes(g) * (0.7 + 0.6 * g.size);
  if (g.traits.golden) harvest *= 3;
  if (g.regrow) harvest *= 0.8;
  harvest *= 1 + CONFIG.genetics.vigorValue * (g.vigor || 0);   // hybrid vigour
  harvest *= 1 + CONFIG.genetics.yieldValue * (g.count - 1);   // Build 385: more to a harvest is worth more, not just split finer
  harvest *= 1 + CONFIG.genetics.spiceValue * (g.spice || 0);   // Build 430: a spice
  return Math.max(0.1, r2(harvest / g.count));
}

// ---------- naming ----------
const COLOUR_WORDS = [
  [15, 'Crimson'], [40, 'Amber'], [65, 'Sunny'], [95, 'Lime'], [150, 'Emerald'], [175, 'Jade'], [200, 'Frost'],
  [245, 'Azure'], [270, 'Midnight'], [300, 'Violet'], [335, 'Rose'], [361, 'Crimson'],
];
// every name colourWord can give a crop's colour (golden is a trait, not a colour)
export const COLOUR_NAMES = ['Crimson', 'Amber', 'Sunny', 'Lime', 'Emerald', 'Jade', 'Frost', 'Azure', 'Midnight', 'Violet', 'Rose', 'Pale', 'Ash', 'Earthy'];
export function colourWord(g) {
  if (g.traits?.golden) return 'Golden';
  if (g.sat1 < 0.25) return g.light1 > 0.6 ? 'Pale' : 'Ash';
  if (g.hue1 >= 15 && g.hue1 < 45 && g.light1 < 0.4) return 'Earthy';
  for (const [max, word] of COLOUR_WORDS) if (g.hue1 < max) return word;
  return 'Crimson';
}
const PATTERN_WORD = { none: '', stripes: 'Striped', spots: 'Spotted', gradient: 'Dusky' };
const SURFACE_WORD = { smooth: 'Smooth', bumpy: 'Knobbly', ribbed: 'Ribbed', spiky: 'Spiny' };
const TRAIT_WORD = { glowing: 'Moon', multiHarvest: 'Bounty', frostHardy: 'Winter' };
const NOUNS = {
  root:   { taper: 'Carrot', lumpy: 'Potato', bulb: 'Turnip', crown: 'Beet', cluster: 'Groundnut', pod: 'Peanut', elongated: 'Parsnip', ribbed: 'Yam', ear: 'Ginger', head: 'Radish', spiky: 'Thornroot', star: 'Starroot', waisted: 'Bellroot' },
  bush:   { taper: 'Chilli', lumpy: 'Fig', bulb: 'Plum', crown: 'Tomato', cluster: 'Berry', pod: 'Bean', elongated: 'Pepper', ribbed: 'Gooseberry', ear: 'Hazel', head: 'Artichoke', spiky: 'Bramble', star: 'Starfruit', waisted: 'Pear' },
  vine:   { taper: 'Hopvine', lumpy: 'Kiwi', bulb: 'Grape', crown: 'Passionfruit', cluster: 'Grape', pod: 'Pea', elongated: 'Cucumber', ribbed: 'Melon', ear: 'Loofah', head: 'Hopflower', spiky: 'Thornvine', star: 'Starvine', waisted: 'Bottlegourd' },
  grain:  { taper: 'Rye', lumpy: 'Buckwheat', bulb: 'Millet', crown: 'Amaranth', cluster: 'Oat', pod: 'Lentil', elongated: 'Barley', ribbed: 'Sorghum', ear: 'Corn', head: 'Wheat', spiky: 'Spikegrass', star: 'Stargrain', waisted: 'Twingrain' },
  flower: { taper: 'Lily', lumpy: 'Poppy', bulb: 'Tulip', crown: 'Rose', cluster: 'Lavender', pod: 'Lupin', elongated: 'Iris', ribbed: 'Dahlia', ear: 'Foxglove', head: 'Sunflower', spiky: 'Thistle', star: 'Starbloom', waisted: 'Bellflower' },
  tree:   { taper: 'Plantain', lumpy: 'Quince', bulb: 'Lemon', crown: 'Pomegranate', cluster: 'Cherry', pod: 'Carob', elongated: 'Mango', ribbed: 'Carambola', ear: 'Hazel', head: 'Orange', spiky: 'Durian', star: 'Starfruit', waisted: 'Pear', berry: 'Olive' },
  gourd:  { taper: 'Zucchini', lumpy: 'Squash', bulb: 'Melon', crown: 'Marrow', cluster: 'Gourdlet', pod: 'Luffa', elongated: 'Marrow', ribbed: 'Pumpkin', ear: 'Calabash', head: 'Cabbage', spiky: 'Spikegourd', star: 'Stargourd', waisted: 'Butternut' },
};
const SYLL = ['va', 'lo', 'ri', 'ne', 'ka', 'mu', 'so', 'ti', 'el', 'ar', 'is', 'on', 'ue', 'ya', 'fen', 'dor', 'mir', 'tal', 'quo', 'zel'];
export function variantWord(g) {
  const h = hashString(canonical(g));
  const a = SYLL[h % SYLL.length], b = SYLL[(h >>> 7) % SYLL.length];
  return (a + b).replace(/^./, c => c.toUpperCase());
}
// A bred child is named after its parents, the way people name crosses: the head of one word and the tail of the other.
// Lettuce × Potato → Lettato, Turnip × Tomato → Turnato. Prefix words (Wild, Crimson) and "(sterile)" are dropped first.
const V = 'aeiou';
const core = n => String(n).replace(/\s*\(sterile\)$/, '').trim().split(' ').pop();
export function blendName(a, b) {
  const A = core(a), B = core(b), n = blendOnce(A, B);
  if (n !== A && n !== B) return n;
  const m = blendOnce(B, A); return m !== A && m !== B ? m : n;   // a blend that lands on a parent's own name tries the other way round
}
function blendOnce(A, B) {
  const m = /^([^aeiou]*[aeiou]+[^aeiou]*)/i.exec(A);
  let head = m ? m[1] : A.slice(0, 3);
  const cap = /^[^aeiou]{2}/i.test(A) ? 5 : 4; if (head.length > cap) head = head.slice(0, cap);
  const vowels = []; for (let i = 0; i < B.length; i++) if (V.includes(B[i].toLowerCase()) && (i === 0 || !V.includes(B[i - 1].toLowerCase()))) vowels.push(i);
  let tail = vowels.length >= 2 ? B.slice(vowels[vowels.length - 2]) : vowels.length ? B.slice(vowels[0]) : B.slice(-3);
  if (tail.length > 4) { const last = vowels[vowels.length - 1]; tail = B.slice(last > 0 && !V.includes(B[last - 1].toLowerCase()) ? last - 1 : last); }   // too long: one consonant and the last vowel group
  if (head.slice(-1).toLowerCase() === tail[0].toLowerCase()) tail = tail.slice(1);
  else while (tail.length > 1 && V.includes(head.slice(-1).toLowerCase()) && V.includes(tail[0].toLowerCase())) tail = tail.slice(1);   // no vowel pile-up at the join
  const out = (head + tail).toLowerCase();
  return out[0].toUpperCase() + out.slice(1);
}
export function baseName(g) {
  const words = [];
  if (g.size > 0.85) words.push('Giant'); else if (g.size < 0.15) words.push('Dwarf');
  if (PATTERN_WORD[g.pattern]) words.push(PATTERN_WORD[g.pattern]);
  for (const t of ['glowing', 'multiHarvest', 'frostHardy']) if (g.traits?.[t]) { words.push(TRAIT_WORD[t]); break; }
  words.push(colourWord(g));
  { const sf = shownSurface(g); if (sf !== defaultSurface(g.archetype)) words.push(SURFACE_WORD[sf]); }
  words.push(NOUNS[g.family][g.archetype]);
  return words.join(' ');
}

// ---------- species ----------
// A species is a genome plus everything derived from it. `name` can be overridden (starters keep plain names).
export function makeSpecies(genome, opts = {}) {
  const g = normaliseGenome(genome);
  const rarity = rarityScore(g);
  const tier = tierOf(rarity);
  const value = produceValue(g, rarity);
  return {
    id: genomeId(g), genome: g, rarity, tier, value,
    seedPrice: r2(Math.max(0.2, value * g.count * CONFIG.economy.seedPriceFraction)),   // what the catalogue charges per seed
    name: opts.name || baseName(g),
    sterile: !!opts.sterile,
    starter: !!opts.starter,
    shop: !!opts.shop,
    discoveredDay: opts.discoveredDay ?? null,
    parents: opts.parents || null,
    wild: !!opts.wild, base: opts.base || null,
  };
}

// ---------- starters ----------
const BASE = {
  elongation: 0.5, width: 0.5, bumpiness: 0.1, ribs: 0, tip: 0.5, curve: 0.1, top: 'crown', count: 1, size: 0.4,
  hue1: 30, sat1: 0.8, light1: 0.55, hue2: 100, sat2: 0.6, light2: 0.45, pattern: 'none',
  leafShape: 'pointed', leafDensity: 0.5, height: 0.4, leafHue: 110,
  growHours: 6, thirst: 0.5, hardiness: 0.5, ripeHours: 30, regrow: false, vigor: 0, sugar: 0.4, skin: 0.5, heat: 0, traits: {}, gen: 0,
};
export const STARTER_GENOMES = {
  carrot: { ...BASE, family: 'root', archetype: 'taper', elongation: 0.85, width: 0.3, tip: 0.9, hue1: 28, sat1: 0.95, light1: 0.55, leafShape: 'frond', leafHue: 115, growHours: 6, size: 0.4, sugar: 0.55, skin: 0.35 },
  turnip: { ...BASE, family: 'root', archetype: 'bulb', elongation: 0.45, width: 0.6, hue1: 60, sat1: 0.15, light1: 0.85, hue2: 290, sat2: 0.5, light2: 0.5, pattern: 'gradient', leafShape: 'round', growHours: 4, size: 0.45, thirst: 0.4, sugar: 0.3, skin: 0.4 },
  potato: { ...BASE, family: 'root', archetype: 'lumpy', elongation: 0.5, width: 0.6, bumpiness: 0.6, hue1: 35, sat1: 0.45, light1: 0.52, leafShape: 'round', leafDensity: 0.7, count: 3, growHours: 12, size: 0.35, hardiness: 0.7, thirst: 0.3, sugar: 0.15, skin: 0.5 },
  tomato: { ...BASE, family: 'bush', archetype: 'crown', elongation: 0.45, width: 0.6, hue1: 5, sat1: 0.9, light1: 0.5, leafHue: 120, count: 3, growHours: 16, size: 0.35, regrow: true, ripeHours: 20, thirst: 0.7, height: 0.6, sugar: 0.5, skin: 0.25 },
  pumpkin: { ...BASE, family: 'gourd', archetype: 'ribbed', elongation: 0.4, width: 0.8, ribs: 0.7, hue1: 25, sat1: 0.95, light1: 0.5, top: 'stem', leafShape: 'round', leafDensity: 0.8, count: 1, growHours: 30, size: 0.9, hardiness: 0.6, sugar: 0.6, skin: 0.8 },
  corn: { ...BASE, family: 'grain', archetype: 'ear', elongation: 0.8, width: 0.4, hue1: 50, sat1: 0.9, light1: 0.6, top: 'stem', leafShape: 'blade', height: 0.9, count: 2, growHours: 22, size: 0.5, thirst: 0.6, sugar: 0.7, skin: 0.45 },
  lavender: { ...BASE, family: 'flower', archetype: 'cluster', elongation: 0.6, width: 0.3, hue1: 270, sat1: 0.6, light1: 0.6, top: 'none', leafShape: 'blade', height: 0.6, count: 4, growHours: 14, size: 0.3, thirst: 0.2, hardiness: 0.8, sugar: 0.2, skin: 0.3 },
};
export const STARTER_NAMES = { carrot: 'Carrot', turnip: 'Turnip', potato: 'Potato', tomato: 'Tomato', pumpkin: 'Pumpkin', corn: 'Sweetcorn', lavender: 'Lavender' };
export const STARTER_KEYS = ['carrot', 'turnip', 'potato'];           // in the shop from the start

// The basic species a bird can drop (24 since Build 165). Plain genomes, no rare traits; each drop is jittered a little (see wildSpecies).
export const WILD_BASES = {
  carrot: STARTER_GENOMES.carrot, turnip: STARTER_GENOMES.turnip, potato: STARTER_GENOMES.potato, tomato: STARTER_GENOMES.tomato,
  pumpkin: STARTER_GENOMES.pumpkin, corn: STARTER_GENOMES.corn, lavender: STARTER_GENOMES.lavender,
  radish: { ...BASE, family: 'root', archetype: 'bulb', elongation: 0.5, width: 0.5, hue1: 350, sat1: 0.8, light1: 0.5, hue2: 0, sat2: 0, light2: 0.95, leafShape: 'round', growHours: 3, size: 0.25, thirst: 0.6, sugar: 0.25, skin: 0.3 },
  beetroot: { ...BASE, family: 'root', archetype: 'crown', elongation: 0.5, width: 0.6, hue1: 335, sat1: 0.7, light1: 0.3, leafShape: 'pointed', leafHue: 100, growHours: 8, size: 0.4, hardiness: 0.6, sugar: 0.65, skin: 0.5 },
  onion: { ...BASE, family: 'root', archetype: 'bulb', elongation: 0.5, width: 0.6, hue1: 40, sat1: 0.5, light1: 0.75, top: 'stem', leafShape: 'blade', height: 0.6, growHours: 10, size: 0.4, thirst: 0.3, hardiness: 0.7, sugar: 0.35, skin: 0.6 },
  parsnip: { ...BASE, family: 'root', archetype: 'elongated', elongation: 0.9, width: 0.35, tip: 0.8, hue1: 50, sat1: 0.3, light1: 0.85, leafShape: 'frond', growHours: 9, size: 0.45, hardiness: 0.6, sugar: 0.5, skin: 0.45 },
  lettuce: { ...BASE, family: 'gourd', archetype: 'head', elongation: 0.5, width: 0.6, hue1: 95, sat1: 0.6, light1: 0.5, hue2: 75, sat2: 0.6, light2: 0.78, top: 'none', leafShape: 'round', leafDensity: 0.3, growHours: 5, size: 0.5, thirst: 0.8, hardiness: 0.3, sugar: 0.1, skin: 0.15 },
  pea: { ...BASE, family: 'vine', archetype: 'pod', elongation: 0.7, width: 0.3, curve: 0.4, hue1: 100, sat1: 0.6, light1: 0.45, top: 'stem', leafShape: 'round', height: 0.7, count: 4, growHours: 10, size: 0.2, regrow: true, ripeHours: 18, sugar: 0.55, skin: 0.3 },
  strawberry: { ...BASE, family: 'bush', archetype: 'berry', elongation: 0.55, width: 0.7, tip: 0.4, hue1: 355, sat1: 0.9, light1: 0.48, pattern: 'none', hue2: 50, sat2: 0.8, light2: 0.75, leafShape: 'round', height: 0.25, count: 4, growHours: 12, size: 0.2, regrow: true, ripeHours: 16, thirst: 0.6, sugar: 0.8, skin: 0.15 },
  wheat: { ...BASE, family: 'grain', archetype: 'head', elongation: 0.8, width: 0.4, hue1: 45, sat1: 0.7, light1: 0.65, hue2: 40, sat2: 0.6, light2: 0.5, top: 'none', leafShape: 'blade', height: 0.8, count: 3, growHours: 14, size: 0.3, thirst: 0.3, hardiness: 0.8, sugar: 0.3, skin: 0.7 },
  // Build 165: ten more basics (no tree fruit)
  garlic: { ...BASE, family: 'root', archetype: 'bulb', elongation: 0.55, width: 0.55, hue1: 50, sat1: 0.1, light1: 0.9, hue2: 300, sat2: 0.3, light2: 0.7, pattern: 'gradient', top: 'stem', leafShape: 'blade', height: 0.5, growHours: 11, size: 0.3, thirst: 0.35, hardiness: 0.85, sugar: 0.1, skin: 0.6 },
  chilli: { ...BASE, heat: 0.45, family: 'bush', archetype: 'taper', elongation: 0.75, width: 0.25, tip: 0.85, curve: 0.3, hue1: 2, sat1: 0.9, light1: 0.45, top: 'stem', leafShape: 'pointed', height: 0.55, count: 4, growHours: 13, size: 0.2, regrow: true, ripeHours: 18, thirst: 0.4, sugar: 0.1, skin: 0.4 },
  cucumber: { ...BASE, family: 'vine', archetype: 'elongated', elongation: 0.85, width: 0.32, bumpiness: 0.35, hue1: 110, sat1: 0.55, light1: 0.35, top: 'stem', leafShape: 'round', height: 0.6, count: 2, growHours: 12, size: 0.45, regrow: true, ripeHours: 20, thirst: 0.75, sugar: 0.2, skin: 0.35 },
  hops: { ...BASE, family: 'vine', archetype: 'pod', elongation: 0.6, width: 0.4, curve: 0.1, hue1: 80, sat1: 0.5, light1: 0.55, top: 'stem', leafShape: 'pointed', height: 1, count: 4, growHours: 14, size: 0.15, regrow: true, ripeHours: 20, thirst: 0.6, sugar: 0.05, skin: 0.2, floral: 0.4, herby: 0.6, brew: 1 },   // Build 650: hops, for the copper: cones on a tall bine (661: they carry the brewing trait)
  bean: { ...BASE, family: 'vine', archetype: 'pod', elongation: 0.8, width: 0.25, curve: 0.25, hue1: 115, sat1: 0.55, light1: 0.4, top: 'stem', leafShape: 'pointed', height: 0.8, count: 4, growHours: 9, size: 0.2, regrow: true, ripeHours: 16, thirst: 0.5, sugar: 0.3, skin: 0.3 },
  cabbage: { ...BASE, family: 'gourd', archetype: 'head', elongation: 0.5, width: 0.7, hue1: 140, sat1: 0.35, light1: 0.55, hue2: 120, sat2: 0.4, light2: 0.75, top: 'none', leafShape: 'round', leafDensity: 0.4, growHours: 18, size: 0.7, thirst: 0.6, hardiness: 0.85, sugar: 0.2, skin: 0.5 },
  aubergine: { ...BASE, family: 'bush', archetype: 'elongated', elongation: 0.65, width: 0.45, hue1: 285, sat1: 0.5, light1: 0.22, top: 'crown', leafShape: 'round', height: 0.6, count: 2, growHours: 15, size: 0.45, regrow: true, ripeHours: 22, thirst: 0.6, sugar: 0.2, skin: 0.4 },
  melon: { ...BASE, family: 'gourd', archetype: 'bulb', elongation: 0.55, width: 0.8, hue1: 70, sat1: 0.4, light1: 0.65, hue2: 90, sat2: 0.35, light2: 0.5, pattern: 'stripes', top: 'stem', leafShape: 'round', leafDensity: 0.8, growHours: 26, size: 0.8, thirst: 0.65, sugar: 0.9, skin: 0.6 },
  blueberry: { ...BASE, family: 'bush', archetype: 'cluster', elongation: 0.5, width: 0.6, hue1: 230, sat1: 0.55, light1: 0.4, leafShape: 'pointed', height: 0.45, count: 5, growHours: 14, size: 0.15, regrow: true, ripeHours: 18, thirst: 0.55, sugar: 0.75, skin: 0.2 },
  barley: { ...BASE, family: 'grain', archetype: 'head', elongation: 0.7, width: 0.3, hue1: 60, sat1: 0.42, light1: 0.72, hue2: 50, sat2: 0.4, light2: 0.55, top: 'none', leafShape: 'blade', height: 0.7, count: 3, growHours: 8, size: 0.25, thirst: 0.3, hardiness: 0.85, sugar: 0.35, skin: 0.65, habit: 0.35 },
  sunflower: { ...BASE, family: 'flower', archetype: 'head', elongation: 0.45, width: 0.7, hue1: 48, sat1: 0.95, light1: 0.55, hue2: 25, sat2: 0.6, light2: 0.25, pattern: 'gradient', top: 'stem', leafShape: 'round', height: 0.95, count: 1, growHours: 20, size: 0.6, thirst: 0.5, hardiness: 0.6, sugar: 0.3, skin: 0.5 },
  // Build 271: tropical and citrus. Tender in a frost (low hardiness) and summer-loving (warmth). The pineapple grows in a
  // rosette of spiky leaves; the passion fruit climbs; lemon and lime are small trees, slow to their first crop, then picked again and again
  pineapple: { ...BASE, family: 'bush', archetype: 'elongated', surface: 'netted', elongation: 0.62, width: 0.55, bumpiness: 0.2, tip: 0.3, hue1: 42, sat1: 0.85, light1: 0.5, hue2: 95, sat2: 0.5, light2: 0.35, top: 'crown', leafShape: 'blade', leafHue: 120, height: 0.5, count: 1, growHours: 34, size: 0.7, thirst: 0.45, hardiness: 0.2, warmth: 0.9, sugar: 0.8, skin: 0.85 },
  passionfruit: { ...BASE, family: 'vine', archetype: 'crown', elongation: 0.5, width: 0.55, bumpiness: 0.35, hue1: 290, sat1: 0.45, light1: 0.3, hue2: 50, sat2: 0.8, light2: 0.6, top: 'stem', leafShape: 'pointed', leafHue: 115, height: 0.8, count: 3, growHours: 16, size: 0.3, regrow: true, ripeHours: 22, thirst: 0.6, hardiness: 0.3, warmth: 0.8, sugar: 0.6, skin: 0.7 },
  lemon: { ...BASE, family: 'tree', archetype: 'lumpy', surface: 'smooth', elongation: 0.6, width: 0.55, bumpiness: 0, tip: 0.6, hue1: 52, sat1: 0.9, light1: 0.6, top: 'none', leafShape: 'round', leafHue: 125, leafDensity: 0.7, height: 0.9, count: 4, growHours: 40, size: 0.35, regrow: true, ripeHours: 24, thirst: 0.5, hardiness: 0.35, warmth: 0.5, sugar: 0.25, skin: 0.7 },
  lime: { ...BASE, family: 'tree', archetype: 'crown', elongation: 0.5, width: 0.5, tip: 0.3, hue1: 88, sat1: 0.75, light1: 0.5, top: 'none', leafShape: 'round', leafHue: 135, leafDensity: 0.8, height: 0.85, count: 4, growHours: 36, size: 0.3, regrow: true, ripeHours: 22, thirst: 0.5, hardiness: 0.25, warmth: 0.8, sugar: 0.2, skin: 0.6 },
  // Build 272: herbs and nuts. Basil is tender, likes warmth, and is cut again and again; mint is hardy and just as quick;
  // hazelnut is a hardy small tree; the peanut ripens its pods under the ground and likes a warm summer
  basil: { ...BASE, family: 'bush', archetype: 'cluster', elongation: 0.55, width: 0.55, hue1: 115, sat1: 0.55, light1: 0.4, hue2: 100, sat2: 0.5, light2: 0.55, top: 'none', leafShape: 'round', leafHue: 115, leafDensity: 0.9, height: 0.4, count: 3, growHours: 8, size: 0.2, regrow: true, ripeHours: 14, thirst: 0.6, hardiness: 0.15, warmth: 0.6, sugar: 0.2, skin: 0.1 },
  mint: { ...BASE, family: 'bush', archetype: 'cluster', elongation: 0.6, width: 0.5, hue1: 140, sat1: 0.5, light1: 0.52, hue2: 130, sat2: 0.45, light2: 0.65, top: 'none', leafShape: 'pointed', leafHue: 140, leafDensity: 0.9, height: 0.45, count: 3, growHours: 7, size: 0.2, regrow: true, ripeHours: 12, thirst: 0.7, hardiness: 0.85, sugar: 0.15, skin: 0.1 },
  hazelnut: { ...BASE, family: 'tree', archetype: 'crown', elongation: 0.55, width: 0.5, hue1: 28, sat1: 0.55, light1: 0.38, hue2: 85, sat2: 0.4, light2: 0.5, top: 'none', leafShape: 'round', leafHue: 105, leafDensity: 0.7, height: 0.85, count: 6, growHours: 44, size: 0.15, regrow: true, ripeHours: 30, thirst: 0.4, hardiness: 0.85, sugar: 0.3, skin: 0.9 },
  // Build 325: orchard trees. Slow to their first crop, then picked again and again: the apple hardy and sharp-sweet, the
  // cherry many and small and quick to spoil, the peach soft and sweet and fond of a warm summer
  apple: { ...BASE, family: 'tree', archetype: 'crown', surface: 'smooth', elongation: 0.5, width: 0.6, tip: 0.3, hue1: 2, sat1: 0.75, light1: 0.48, hue2: 70, sat2: 0.6, light2: 0.55, pattern: 'none', top: 'stem', leafShape: 'round', leafHue: 110, leafDensity: 0.75, height: 0.9, count: 5, growHours: 42, size: 0.35, regrow: true, ripeHours: 30, thirst: 0.45, hardiness: 0.8, warmth: 0.2, sugar: 0.6, skin: 0.6 },
  cherry: { ...BASE, family: 'tree', archetype: 'cluster', surface: 'smooth', elongation: 0.5, width: 0.5, hue1: 352, sat1: 0.8, light1: 0.33, top: 'stem', leafShape: 'pointed', leafHue: 115, leafDensity: 0.7, height: 0.85, count: 8, growHours: 38, size: 0.1, regrow: true, ripeHours: 16, thirst: 0.5, hardiness: 0.6, warmth: 0.3, sugar: 0.7, skin: 0.3 },
  peach: { ...BASE, family: 'tree', archetype: 'crown', surface: 'smooth', elongation: 0.5, width: 0.6, bumpiness: 0.1, tip: 0.2, hue1: 28, sat1: 0.8, light1: 0.66, hue2: 5, sat2: 0.7, light2: 0.5, pattern: 'gradient', top: 'stem', leafShape: 'pointed', leafHue: 105, leafDensity: 0.65, height: 0.85, count: 4, growHours: 44, size: 0.4, regrow: true, ripeHours: 18, thirst: 0.55, hardiness: 0.35, warmth: 0.7, sugar: 0.85, skin: 0.35 },
  // Build 356: the mango, a tropical tree drawn by hand: slow to its first crop, red and gold, sweet, ripening on the tree, tender in the cold
  mango: { ...BASE, family: 'tree', archetype: 'crown', surface: 'smooth', elongation: 0.6, width: 0.55, bumpiness: 0.05, tip: 0.2, hue1: 12, sat1: 0.85, light1: 0.5, hue2: 48, sat2: 0.85, light2: 0.55, pattern: 'gradient', top: 'stem', leafShape: 'pointed', leafHue: 125, leafDensity: 0.8, height: 0.9, count: 4, growHours: 46, size: 0.45, regrow: true, ripeHours: 20, thirst: 0.55, hardiness: 0.2, warmth: 0.85, sugar: 0.85, skin: 0.5 },
  peanut: { ...BASE, family: 'root', archetype: 'waisted', elongation: 0.65, width: 0.4, curve: 0.1, hue1: 38, sat1: 0.4, light1: 0.66, top: 'stem', leafShape: 'round', leafHue: 110, leafDensity: 0.6, height: 0.35, count: 4, growHours: 14, size: 0.2, thirst: 0.4, hardiness: 0.3, warmth: 0.5, sugar: 0.35, skin: 0.6 },
  // Build 430: nine more, each with a job of its own: saffron (one a plant, slow, fragile, a spice worth a fortune), rice
  // (the thirstiest crop), oats (a cold-loving grain), grape (the sweetest), pear (two a pick, big and dear), rhubarb (the
  // sourest, cold-loving, regrows), sweet potato (the sweet root), ginger (a little heat), spinach (the quickest)
  saffron: { ...BASE, family: 'flower', archetype: 'head', elongation: 0.5, width: 0.3, hue1: 275, sat1: 0.5, light1: 0.72, hue2: 12, sat2: 0.95, light2: 0.5, pattern: 'gradient', top: 'none', leafShape: 'blade', leafHue: 105, height: 0.25, count: 1, growHours: 48, size: 0.12, thirst: 0.4, hardiness: 0.15, sugar: 0.15, skin: 0.3, spice: 1, corm: 1 },
  rice: { ...BASE, family: 'grain', archetype: 'head', elongation: 0.85, width: 0.3, hue1: 48, sat1: 0.45, light1: 0.78, hue2: 55, sat2: 0.5, light2: 0.6, top: 'none', leafShape: 'blade', leafHue: 100, height: 0.7, count: 4, growHours: 16, size: 0.25, thirst: 0.95, hardiness: 0.6, sugar: 0.25, skin: 0.6, warmth: 0.4, habit: 0.95 },
  oats: { ...BASE, family: 'grain', archetype: 'head', elongation: 0.75, width: 0.35, hue1: 42, sat1: 0.35, light1: 0.72, hue2: 35, sat2: 0.4, light2: 0.55, top: 'none', leafShape: 'blade', leafHue: 95, height: 0.75, count: 3, growHours: 16, size: 0.28, thirst: 0.35, hardiness: 0.9, sugar: 0.4, skin: 0.7, warmth: -0.5, habit: 0.65 },
  grape: { ...BASE, family: 'vine', archetype: 'cluster', elongation: 0.6, width: 0.5, hue1: 285, sat1: 0.5, light1: 0.35, hue2: 300, sat2: 0.4, light2: 0.5, top: 'stem', leafShape: 'round', leafHue: 110, leafDensity: 0.7, height: 0.8, count: 3, growHours: 26, size: 0.3, regrow: true, ripeHours: 24, thirst: 0.35, hardiness: 0.5, warmth: 0.5, sugar: 0.98, skin: 0.3 },
  pear: { ...BASE, family: 'tree', archetype: 'waisted', surface: 'smooth', elongation: 0.65, width: 0.5, bumpiness: 0.05, tip: 0.3, hue1: 70, sat1: 0.55, light1: 0.6, hue2: 30, sat2: 0.5, light2: 0.55, pattern: 'gradient', top: 'stem', leafShape: 'pointed', leafHue: 110, leafDensity: 0.65, height: 0.9, count: 2, growHours: 44, size: 0.42, regrow: true, ripeHours: 30, thirst: 0.5, hardiness: 0.5, warmth: 0.3, sugar: 0.7, skin: 0.4 },
  rhubarb: { ...BASE, family: 'bush', archetype: 'elongated', elongation: 0.95, width: 0.25, hue1: 355, sat1: 0.7, light1: 0.48, hue2: 110, sat2: 0.45, light2: 0.45, pattern: 'gradient', top: 'none', leafShape: 'round', leafHue: 115, leafDensity: 0.9, height: 0.55, count: 3, growHours: 20, size: 0.45, regrow: true, ripeHours: 40, thirst: 0.5, hardiness: 0.9, warmth: -0.6, sugar: 0.1, skin: 0.5 },
  sweetpotato: { ...BASE, family: 'root', archetype: 'elongated', elongation: 0.7, width: 0.45, bumpiness: 0.25, hue1: 12, sat1: 0.55, light1: 0.42, leafShape: 'pointed', leafHue: 120, leafDensity: 0.75, count: 2, growHours: 30, size: 0.6, thirst: 0.35, hardiness: 0.6, warmth: 0.6, sugar: 0.65, skin: 0.55 },
  ginger: { ...BASE, family: 'root', archetype: 'lumpy', elongation: 0.6, width: 0.5, bumpiness: 0.75, hue1: 38, sat1: 0.45, light1: 0.65, leafShape: 'blade', leafHue: 115, height: 0.6, count: 2, growHours: 26, size: 0.3, thirst: 0.6, hardiness: 0.4, warmth: 0.6, sugar: 0.1, heat: 0.15, skin: 0.45 },
  spinach: { ...BASE, family: 'gourd', archetype: 'head', elongation: 0.45, width: 0.55, hue1: 130, sat1: 0.55, light1: 0.32, hue2: 120, sat2: 0.5, light2: 0.45, top: 'none', leafShape: 'round', leafDensity: 0.6, count: 1, growHours: 2.5, size: 0.3, thirst: 0.6, hardiness: 0.6, warmth: -0.3, sugar: 0.05, skin: 0.4, habit: 1 },
};
export const WILD_NAMES = { ...STARTER_NAMES, radish: 'Radish', beetroot: 'Beetroot', onion: 'Onion', parsnip: 'Parsnip', lettuce: 'Lettuce', pea: 'Pea', strawberry: 'Strawberry', wheat: 'Wheat',
  garlic: 'Garlic', chilli: 'Chilli', cucumber: 'Cucumber', bean: 'Bean', hops: 'Hops', cabbage: 'Cabbage', aubergine: 'Eggplant', melon: 'Melon', blueberry: 'Blueberry', barley: 'Barley', sunflower: 'Sunflower',
  pineapple: 'Pineapple', passionfruit: 'Passion fruit', lemon: 'Lemon', lime: 'Lime', basil: 'Basil', mint: 'Mint', hazelnut: 'Hazelnut', peanut: 'Peanut', apple: 'Apple', cherry: 'Cherry', peach: 'Peach', mango: 'Mango',
  saffron: 'Saffron', rice: 'Rice', oats: 'Oats', grape: 'Grape', pear: 'Pear', rhubarb: 'Rhubarb', sweetpotato: 'Sweet potato', ginger: 'Ginger', spinach: 'Spinach' };   // Build 430

// A bird seed: a wild base with small random variation in its numeric genes (never rare traits).
export function wildSpecies(rng, baseKey = rng.pick(Object.keys(WILD_BASES))) {
  const base = WILD_BASES[baseKey], J = CONFIG.wild;
  const g = { ...base, traits: {} };
  for (const spec of GENES) {
    if (spec.type !== 'num' || (spec.k === 'heat' && !base.heat) || (spec.k === 'warmth' && !base.warmth) || spec.k === 'corm' || spec.k === 'brew') continue;   // Build 463: nor a corm (a bird's saffron keeps its own)   // Build 192: a bird never brings heat to a crop that has none (Build 271: nor warmth)
    const lo = spec.min ?? 0, hi = spec.max ?? 1, range = hi - lo;
    const jit = spec.k === 'growHours' ? J.growJitter * base.growHours : J.numericJitter * (spec.wrap ? 30 : range);
    g[spec.k] = base[spec.k] + rng.gauss() * jit * 0.5;
  }
  g.count = Math.max(1, Math.min(8, base.count + (rng.chance(0.15) ? rng.pick([-1, 1]) : 0)));
  return makeSpecies(g, { name: 'Wild ' + WILD_NAMES[baseKey], discoveredDay: null, wild: true, base: baseKey });
}

export function starterSpecies() {
  const out = {};
  for (const key of Object.keys(STARTER_GENOMES)) {
    const sp = makeSpecies(STARTER_GENOMES[key], { name: STARTER_NAMES[key], starter: STARTER_KEYS.includes(key), shop: true, discoveredDay: 1 });
    out[sp.id] = sp;
  }
  return out;
}

// ---------- crossing ----------
// Returns { outcome: 'success'|'sterile'|'wither'|'revert', child, instability, mutations: [gene names], seed }.
// Deterministic for the same (a, b, seed). opts.mutationBonus multiplies the mutation chance (fertiliser, neighbours).
export function cross(a, b, seed, opts = {}) {
  const G = CONFIG.genetics;
  const r = makeRng(seed);
  const A = normaliseGenome(a), B = normaliseGenome(b);
  const child = { traits: {} };
  const mutations = [];
  const log = [];          // per-gene decisions, for the breeding lab: {k, a, b, from, mutated, before, after}
  let mutationMass = 0;
  const mutChance = Math.min(0.6, G.mutationChance * (opts.mutationBonus || 1));

  for (const spec of GENES) {
    const va = A[spec.k], vb = B[spec.k];
    let v, from, before = null;
    if (spec.type === 'cat') {
      from = r() < 0.5 ? 'A' : 'B'; v = from === 'A' ? va : vb;
      // the family is a branch, not a gene that flips: a child belongs to one parent's family, always
      if (spec.k !== 'family' && r.chance(mutChance)) { before = v; const others = spec.values.filter(x => x !== v); v = r.pick(others); mutations.push(spec.k); mutationMass += 1; }
    } else if (spec.type === 'bool') {
      from = r() < 0.5 ? 'A' : 'B'; v = from === 'A' ? va : vb;
      if (r.chance(mutChance)) { before = v; v = !v; mutations.push(spec.k); mutationMass += 1; }
    } else if ((spec.k === 'heat' && !(va > 0) && !(vb > 0)) || ((spec.k === 'warmth' || spec.k === 'habit') && !va && !vb)) { from = 'A'; v = 0;   // Build 192: no heat in either parent, none in the child (Build 271: nor warmth; Build 430: warmth can be below 0)
    } else if (spec.k === 'brew') { const n = (va >= 0.5 ? 1 : 0) + (vb >= 0.5 ? 1 : 0), p = n === 2 ? G.rareInheritBoth : n === 1 ? G.brew.one : 0; from = n === 2 || !n ? 'blend' : va >= 0.5 ? 'A' : 'B'; v = p && makeRng(seed ^ 0x3b7e1a2d).chance(p) ? 1 : 0;   // Build 661: only down the hops' line
    } else if (spec.k === 'corm') { const n = (va >= 0.5 ? 1 : 0) + (vb >= 0.5 ? 1 : 0), p = n === 2 ? G.rareInheritBoth : n === 1 ? G.rareInheritOne : A.family !== B.family ? G.rareGainChance * G.rareGainCrossFamilyBonus * (opts.mutationBonus || 1) : 0; from = n === 2 || !n ? 'blend' : va >= 0.5 ? 'A' : 'B'; v = p && makeRng(seed ^ 0x6c8e9cf5).chance(p) ? 1 : 0; if (v && !n) { mutations.push('trait:corm'); mutationMass += 1.5; }   // Build 463
    } else if (spec.k === 'spice') { from = 'blend'; v = Math.min(va || 0, vb || 0) * r.range(0.9, 1.05);   // Build 430: both parents spiced, or none in the child
    } else {
      const lo = spec.min ?? 0, hi = spec.max ?? 1, range = hi - lo;
      if (spec.wrap) {
        // blend hues along the short arc
        let d = vb - va; if (d > 180) d -= 360; if (d < -180) d += 360;
        if (r() < 0.5) { from = r() < 0.5 ? 'A' : 'B'; v = from === 'A' ? va : vb; }
        else { from = 'blend'; v = va + d * r.range(0.3, 0.7) + r.gauss() * G.numericNoise * 60; }
      } else if (spec.k === 'growHours') {
        // Build 402: grow time leans long, the more so the rarer the parents (a rare crop is a commitment), and spreads
        // with its length: a slow crop's children differ by hours, a quick one's by minutes. No floor: still a spread
        const sk = Math.max(0, Math.min(1, (rarityScore(A) + rarityScore(B)) / 2 / CONFIG.tiers.thresholds.legendary)) * G.growSkew, lng = Math.max(va, vb), sht = Math.min(va, vb);
        if (r() < 0.5) { v = r() < 0.5 + sk / 2 ? lng : sht; from = v === va ? 'A' : 'B'; }
        else { from = 'blend'; const u = -G.overshoot + (1 + 2 * G.overshoot) * Math.pow(r(), 1 / (1 + 2 * sk)), v0 = sht + (lng - sht) * u; v = v0 + r.gauss() * G.growNoise * Math.max(v0, 3); }
      } else {
        if (r() < 0.5) { from = r() < 0.5 ? 'A' : 'B'; v = from === 'A' ? va : vb; }
        // anywhere from a bit short of one parent to a bit past the other (Build 101): a child can outgrow both, so the
        // extremes are bred toward rather than averaged away
        else { from = 'blend'; v = va + (vb - va) * r.range(-G.overshoot, 1 + G.overshoot) + r.gauss() * G.numericNoise * range; }
      }
      if (r.chance(mutChance)) { before = v; const jump = (r() < 0.5 ? -1 : 1) * r.range(0.15, G.mutationSize) * range; v += jump; mutations.push(spec.k); mutationMass += Math.abs(jump) / range * 2; }
      if (spec.type === 'int') v = Math.round(v);
    }
    child[spec.k] = v;
    log.push({ k: spec.k, type: spec.type, a: va, b: vb, from, mutated: before !== null, before, after: v });
  }

  const crossFamily = A.family !== B.family;
  { const va = A.vigor || 0, vb = B.vigor || 0;   // hybrid vigour: a step up across families, a fade within one
    child.vigor = crossFamily ? clamp(Math.max(va, vb) + G.vigorStep + r() * G.vigorJitter, 0, 1) : r2((va + vb) / 2 * G.vigorFade);
    const l = log.find(l => l.k === 'vigor'); if (l) { l.from = 'blend'; l.mutated = false; l.before = null; } }
  const traitLog = [];
  for (const t of RARE_TRAITS) {
    const n = (A.traits[t] ? 1 : 0) + (B.traits[t] ? 1 : 0);
    let p = n === 2 ? G.rareInheritBoth : n === 1 ? G.rareInheritOne : crossFamily ? G.rareGainChance * G.rareGainCrossFamilyBonus * (opts.mutationBonus || 1) : 0;   // from nothing: cross-family only
    child.traits[t] = r.chance(p);
    if (child.traits[t] && n === 0) { mutations.push('trait:' + t); mutationMass += 1.5; }
    traitLog.push({ t, inA: !!A.traits[t], inB: !!B.traits[t], p, got: child.traits[t] });
  }
  if (child.traits.multiHarvest) child.regrow = true;
  child.gen = Math.max(A.gen || 0, B.gen || 0) + 1;
  { const lg = Math.max(A.legacy || 0, B.legacy || 0); if (lg > 0) child.legacy = lg; }   // Build 385: the older line's rarity goes down to its children
  { // the body: unless it just mutated into something new, it lands somewhere between the parents' shapes (own dice,
    // so the rest of the cross rolls as before)
    const al = log.find(l => l.k === 'archetype'), wA = shapeWeights(A), wB = shapeWeights(B);
    child.shape2 = child.archetype; child.shapeMix = 0;
    if (al.mutated && SKINNED.has(child.archetype) && SKINNED.has(al.before)) {
      // a new shape is never the textbook one: it starts part-way from the shape it came from, and its outline is bent
      const rr = makeRng(seed ^ 0x27d4eb2f);
      child.shape2 = al.before; child.shapeMix = r2(rr.range(0.15, 0.45));
      child.bulge = clamp(child.bulge + rr.pick([-1, 1]) * rr.range(0.15, 0.35), 0, 1); child.pinch = clamp(child.pinch + rr.range(0, 0.4), 0, 1);
      al.shape2 = child.shape2; al.shapeMix = child.shapeMix;
    } else if (!al.mutated && blendable(wA) && blendable(wB)) {
      const t = makeRng(seed ^ 0x5bd1e995).range(0.1, 0.9), w = {};
      for (const [a, v] of Object.entries(wA)) w[a] = (w[a] || 0) + v * (1 - t);
      for (const [a, v] of Object.entries(wB)) w[a] = (w[a] || 0) + v * t;
      const [[a1, v1], [a2, v2] = [a1, 0]] = Object.entries(w).sort((x, y) => y[1] - x[1]);
      const mix = r2(v2 / (v1 + v2));
      child.archetype = a1;
      if (mix >= 0.12) { child.shape2 = a2; child.shapeMix = mix; }
      al.after = child.archetype; al.from = 'blend'; al.shape2 = child.shapeMix ? child.shape2 : null; al.shapeMix = child.shapeMix;
    }
  }

  const norm = normaliseGenome(child);
  for (const l of log) l.after = norm[l.k];   // report the clamped/rounded value the child really gets
  const parts = { family: crossFamily ? G.familyDistancePenalty : 0, mutation: mutationMass * G.mutationInstability, rarity: (rarityScore(A) + rarityScore(B)) * G.rarityInstability, heat: Math.max(0, Math.max(A.heat || 0, B.heat || 0) - G.heatStable) * G.heatInstability };   // Build 192: the hottest plants are the touchiest
  let instability = parts.family + parts.mutation + parts.rarity + parts.heat + (G.baseInstability || 0);
  instability = clamp(instability, G.minInstability, G.maxInstability);

  let outcome = 'success';
  const roll = r();
  if (roll < instability) {
    const f = G.failureSplit, x = r();
    outcome = x < f.sterile ? 'sterile' : x < f.sterile + f.wither ? 'wither' : 'revert';
  }
  return { outcome, child: norm, instability: r2(instability), mutations, seed, crossFamily, log, traitLog, instabilityParts: parts, roll: r2(roll), mutationMass: r2(mutationMass) };
}


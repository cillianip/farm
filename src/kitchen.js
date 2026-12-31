// The kitchen (Build 242, K1): a new part of the farm, opened from the catalogue once the farm has sold enough. Its own
// floor (laid tile by tile, like beds), its own sign and catalogue (Kitchen supplies), a stove on the power line with a
// pot, jars that carry your farm's label, and a dispatch crate the grocer's van empties each evening, apart from the truck.
// Cooking: each crop brings a taste from its genes (sweet, tart, earthy, heat, floral, body). A dish has a target taste;
// the closer the pot lands, the better, and some pairs lift each other or clash. The heat sets how fast it cooks: take
// it off in the set window. Everything shows live. A dish is worth what went into it at full price, times one multiplier
// for its grade (eased off for dear crops, see cookedWorth; capped by how complex the dish is), shared over the jars: nothing comes from nothing, nothing compounds.
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { addItem, removeFromSlot, hasRoom, madeKey } from './items.js';
import { freshness, isFrozen, isPoor, isSpoiled } from './cold.js';
import { sugAdd, sugarHeat, sugarLift, sugarRaw, sugarCooked, sugarLead, grabSugar, giveSugar } from './sugar.js';   /* 796 */
import { noteVan, rungBlock, masteryMult, masteryTier, dishType } from './ladder.js';   /* 612: mastery */
import { saltScore } from './bakery.js';
import { salePrice, formatMoney, earn } from './economy.js';
import { dayOf, objTiles, machinePowered, demandFactor } from './sim.js';
import { WILD_NAMES } from './genetics.js';

const K = () => CONFIG.kitchen;
// Build 355: chicken, cut at the butcher: breasts and legs go in soup, pie and bread; bones only in soup, for stock; never a
// whole bird, never jam. A pile of it keeps the grain the bird is named for (its worth), and `meat`, the cut.
// Build 607 (Cillian): beef mince goes where breast and leg go; marrow bones go where chicken bones go, for stock, and
// the marrow makes the soup creamy as a splash of milk would. Steak and roast still sell only
export const MEAT_CUTS = ['breast', 'leg', 'bones', 'mince', 'beefbones'];
export const BEEF_IN = ['mince', 'beefbones'], isBones = c => c === 'bones' || c === 'beefbones';
const MEAT = {   // taste, [pectin, water], soak, colour
  breast: { taste: { sweet: 0.12, tart: 0, earthy: 0.5, green: 0.04, heat: 0, floral: 0, body: 0.8, tropical: 0, citrus: 0, herby: 0, nutty: 0 }, tex: [0.05, 0.45], soak: 0.1, hue: [32, 0.4, 0.84] },
  leg: { taste: { sweet: 0.1, tart: 0, earthy: 0.62, green: 0.03, heat: 0, floral: 0, body: 0.9, tropical: 0, citrus: 0, herby: 0, nutty: 0 }, tex: [0.08, 0.4], soak: 0.1, hue: [20, 0.5, 0.6] },
  bones: { taste: { sweet: 0.08, tart: 0, earthy: 0.55, green: 0.02, heat: 0, floral: 0, body: 0.6, tropical: 0, citrus: 0, herby: 0, nutty: 0 }, tex: [0.1, 0.5], soak: 0, hue: [42, 0.45, 0.78] },
  mince: { taste: { sweet: 0.08, tart: 0, earthy: 0.7, green: 0.02, heat: 0, floral: 0, body: 1, tropical: 0, citrus: 0, herby: 0, nutty: 0.05 }, tex: [0.1, 0.35], soak: 0.1, hue: [8, 0.6, 0.45] },   // Build 607: beef
  beefbones: { taste: { sweet: 0.06, tart: 0, earthy: 0.6, green: 0, heat: 0, floral: 0, body: 0.9, tropical: 0, citrus: 0, herby: 0, nutty: 0 }, tex: [0.1, 0.5], soak: 0, hue: [20, 0.4, 0.75] },
};
const MEAT_SP = Object.fromEntries(MEAT_CUTS.map(c => [c, { id: 'meat-' + c, name: BEEF_IN.includes(c) ? 'Beef' : 'Chicken', meat: c, genome: { family: 'meat', traits: {}, hue1: MEAT[c].hue[0], sat1: MEAT[c].hue[1], light1: MEAT[c].hue[2], sugar: MEAT[c].taste.sweet, size: 0.5, heat: 0 } }]));
export const isMeatIng = it => it?.kind === 'meat' && MEAT_CUTS.includes(it.product);
// Build 362: milk, from the barn: no flavour to lead a dish, it makes it richer and softer. In a soup it is creamy (and
// curdles with sharp crops); in a dough it stands for water. A pile of it keeps the grain it is named for, and `milk`
const MILK = { taste: { sweet: 0.3, tart: 0, earthy: 0.05, green: 0, heat: 0, floral: 0, body: 0.9, tropical: 0, citrus: 0, herby: 0, nutty: 0 }, tex: [0, 0.5], soak: 0.1 };
const MILK_SP = { id: 'milk', name: 'Milk', milk: true, genome: { family: 'dairy', traits: {}, hue1: 45, sat1: 0.25, light1: 0.94, sugar: 0.3, size: 0.4, heat: 0 } };
// Build 363: butter, from the churn: a dough's fat, not its water
const BUTTER = { taste: { sweet: 0.15, tart: 0, earthy: 0.02, green: 0, heat: 0, floral: 0, body: 0.9, tropical: 0, citrus: 0, herby: 0, nutty: 0.05 }, tex: [0, 0.1], soak: 0 };
const BUTTER_SP = { id: 'butter', name: 'Butter', butter: true, genome: { family: 'dairy', traits: {}, hue1: 48, sat1: 0.75, light1: 0.7, sugar: 0.15, size: 0.4, heat: 0 } };
// Build 394: eggs, from the coop: in a dough they enrich it (with butter, a brioche crumb), and a beaten egg brushed on
// before the oven glazes the crust. No flavour of their own to speak of
const EGG = { taste: { sweet: 0.1, tart: 0, earthy: 0.02, green: 0, heat: 0, floral: 0, body: 0.8, tropical: 0, citrus: 0, herby: 0, nutty: 0.05 }, tex: [0, 0.3], soak: 0 };
const EGG_SP = { id: 'egg', name: 'Egg', egg: true, genome: { family: 'dairy', traits: {}, hue1: 40, sat1: 0.55, light1: 0.82, sugar: 0.1, size: 0.4, heat: 0 } };
export const eggItemOf = p => ({ kind: 'egg', species: p.species, q: p.q || 0 });
export const butterItemOf = p => ({ kind: 'butter', species: p.species, q: p.q || 0, ...(p.made != null ? { made: p.made } : {}) });
export const milkItemOf = p => ({ kind: 'milk', species: p.species, q: p.q || 0, ...(p.made != null ? { made: p.made } : {}) });
export const hasMeat = list => (list || []).some(p => p.meat && !isBones(p.meat));
export const spOf = (state, p) => p?.meat ? MEAT_SP[p.meat] : p?.milk ? MILK_SP : p?.butter ? BUTTER_SP : p?.egg ? EGG_SP : state.species[p?.species];   // what a pile is: a crop, or a cut of chicken
export const kindKey = p => p.meat ? (BEEF_IN.includes(p.meat) ? 'beef' : 'chicken') : p.milk ? 'milk' : p.butter ? 'butter' : p.egg ? 'egg' : p.species;   // chicken is one kind in a dish, whatever the cut
export const pileName = (state, p) => p.milk ? 'Milk' : p.butter ? 'Butter' : p.egg ? 'Egg' : p.meat ? ({ bones: 'Chicken bones', mince: 'Beef mince', beefbones: 'Marrow bones' }[p.meat] || `Chicken ${p.meat}`) : spOf(state, p)?.name || '?';
export const meatItemOf = p => ({ kind: 'meat', product: p.meat, species: p.species, q: p.q || 0, level: p.level ?? 1, ...(p.f != null && p.f !== 1 ? { f: p.f } : {}), ...(p.made != null ? { made: p.made } : {}) });
export const pilePrice = (state, p) => salePrice(state, p.egg ? eggItemOf(p) : p.butter ? butterItemOf(p) : p.milk ? milkItemOf(p) : p.meat ? meatItemOf(p) : { species: p.species, q: p.q || 0 });
// why a cut can't go in: a whole bird or a live one anywhere; steak and roast anywhere (607); bones anywhere but soup
export const meatRefusal = (it, soup) => it?.kind === 'bird' || it?.kind === 'bcrate' ? 'Not a live bird! The butcher cuts it into pieces' : it?.kind === 'meat' && (it.product === 'steak' || it.product === 'roast') ? 'Steak and roast don\'t go in the kitchen yet: they sell by the crate' : it?.kind === 'meat' && !MEAT_CUTS.includes(it.product) ? 'A whole bird won\'t go in: the butcher cuts it into pieces' : it?.kind === 'meat' && isBones(it.product) && !soup ? 'Bones are for stock: they go in soup' : null;
const fail = msg => ({ ok: false, msg });
const r2 = v => Math.round(v * 100) / 100;
export const kitchenOpen = state => !!state.kitchen?.on;
export const kitchenShown = state => kitchenOpen(state) || !!state.kitchenEarly || (state.lifetime || 0) >= K().gate;   // Build 427: or it showed at the old gate
export const labelOf = state => state.player?.name ? `${state.player.name}'s Farm` : 'Your Farm';
export const ensureKitchen = state => state.kitchen || (state.kitchen = { on: false, book: {} });

// ---------- taste ----------
// Build 243: each basic crop has its own character (tart, earthy, green, floral), set by hand; sweet and heat come from
// the genes (sugar, heat), body from size. A bred crop takes the average of its parents' characters, all the way down.
export const TASTES = [['sweet', 'Sweet'], ['tart', 'Tart'], ['earthy', 'Earthy'], ['green', 'Green'], ['heat', 'Heat'], ['floral', 'Floral'], ['body', 'Body'], ['tropical', 'Tropical'], ['citrus', 'Citrus'], ['herby', 'Herby'], ['nutty', 'Nutty']];
// Build 272: the notes only some crops carry. A style weighs one only when the pot has some or the style wants some, so a
// pot without any is judged just as it was before they came
export const NOTE_KEYS = new Set(['tropical', 'citrus', 'herby', 'nutty']);
export const counts = (k, v, ideal) => !NOTE_KEYS.has(k) || v > 0.005 || ideal > 0;
const CHARACTER = {   // tart, earthy, green, floral
  carrot: [0.05, 0.6, 0.15, 0], turnip: [0.05, 0.7, 0.2, 0], potato: [0.02, 0.8, 0.1, 0], tomato: [0.55, 0.05, 0.15, 0], pumpkin: [0.05, 0.35, 0.05, 0],
  corn: [0.02, 0.4, 0.15, 0], lavender: [0.02, 0.05, 0.2, 0.9], radish: [0.1, 0.6, 0.3, 0], beetroot: [0.1, 0.75, 0.05, 0], onion: [0.15, 0.5, 0.3, 0],
  parsnip: [0.02, 0.6, 0.1, 0], lettuce: [0.05, 0.1, 0.9, 0], pea: [0.05, 0.15, 0.75, 0], strawberry: [0.45, 0, 0.02, 0.05], wheat: [0, 0.6, 0.1, 0],
  garlic: [0, 0.6, 0.4, 0], chilli: [0.3, 0.05, 0.3, 0], cucumber: [0.1, 0.05, 0.85, 0], bean: [0.05, 0.2, 0.7, 0], cabbage: [0.05, 0.25, 0.8, 0],
  aubergine: [0.05, 0.2, 0.4, 0], melon: [0.2, 0.02, 0.1, 0.05], blueberry: [0.5, 0, 0.02, 0.05], barley: [0, 0.65, 0.1, 0], sunflower: [0, 0.3, 0.1, 0.4],
};
// Build 271: two notes only some basics carry, tropical and citrus. Breeding mixes them by share like the rest, so a
// strawberry × blueberry stays a berry: a new note only comes from a crop that has it. Lemon is sour with a scent of
// flowers and a little sweetness; lime is sharper and greener.
// Build 272: and herby and nutty. Basil is sweet and a little flowery, mint fresh and green; hazelnut is sweet and woody,
// peanut earthier.
const NOTES = {   // tropical, citrus, herby, nutty
  pineapple: [0.9, 0.05, 0, 0], passionfruit: [0.8, 0.06, 0, 0], lemon: [0, 0.9, 0, 0], lime: [0.05, 0.95, 0, 0],
  basil: [0, 0, 0.9, 0], mint: [0, 0, 0.9, 0], hazelnut: [0, 0, 0, 0.9], peanut: [0, 0, 0, 0.8],
  apple: [0, 0, 0, 0], cherry: [0, 0, 0, 0.05], peach: [0.15, 0, 0, 0], mango: [0.85, 0.03, 0, 0],
  saffron: [0, 0, 0.3, 0], rice: [0, 0, 0, 0.15], oats: [0, 0, 0, 0.35], pear: [0.05, 0, 0, 0], sweetpotato: [0, 0, 0, 0.2], ginger: [0, 0.35, 0.2, 0],   // Build 430: saffron a little of hay, oats nutty, ginger lemony and green   // Build 325: a cherry's stone gives a hint of almond, a peach a little of the tropics
};
Object.assign(CHARACTER, { pineapple: [0.4, 0, 0.02, 0.05], passionfruit: [0.65, 0, 0.03, 0.2], lemon: [0.8, 0, 0.05, 0.2], lime: [0.85, 0, 0.25, 0],
  basil: [0.05, 0.05, 0.45, 0.3], mint: [0.05, 0.02, 0.55, 0], hazelnut: [0.02, 0.3, 0.02, 0], peanut: [0.02, 0.45, 0.05, 0],
  apple: [0.45, 0.05, 0.15, 0.1], cherry: [0.55, 0, 0.02, 0.15], peach: [0.25, 0, 0.02, 0.3], mango: [0.2, 0, 0.03, 0.15],
  saffron: [0.05, 0.35, 0.05, 0.8], rice: [0, 0.45, 0.05, 0.05], oats: [0, 0.55, 0.05, 0], grape: [0.35, 0, 0.05, 0.2], pear: [0.15, 0.02, 0.1, 0.35],
  rhubarb: [0.9, 0.1, 0.35, 0], sweetpotato: [0.02, 0.6, 0.05, 0.05], ginger: [0.15, 0.5, 0.15, 0.1], spinach: [0.08, 0.3, 0.9, 0] });   // Build 430: the nine new crops   // Build 356: the mango sweet, a little sharp and flowery, deep in the tropics   // Build 325: the apple sharp and a little green, the cherry tart, the peach soft and flowery
for (const k of Object.keys(CHARACTER)) CHARACTER[k] = [...CHARACTER[k], ...(NOTES[k] || [0, 0, 0, 0])];
const BY_FAMILY = { root: [0.05, 0.7, 0.15, 0, 0, 0, 0, 0], gourd: [0.05, 0.3, 0.1, 0, 0, 0, 0, 0], vine: [0.2, 0.1, 0.5, 0, 0, 0, 0, 0], grain: [0, 0.6, 0.1, 0, 0, 0, 0, 0], bush: [0.45, 0.02, 0.05, 0.03, 0, 0, 0, 0], flower: [0.02, 0.05, 0.2, 0.85, 0, 0, 0, 0], tree: [0.5, 0.05, 0.1, 0.05, 0, 0.3, 0, 0] };
const CHAR = new Map();
export function characterOf(state, sp, depth = 0) {
  if (!sp) return [0.1, 0.3, 0.3, 0, 0, 0, 0, 0]; if (CHAR.has(sp.id)) return CHAR.get(sp.id);
  const key = Object.keys(WILD_NAMES).find(k => WILD_NAMES[k] === sp.name?.replace(/^Wild /, '').replace(/ \(sterile\)$/, '')) || sp.base;
  let c = key && CHARACTER[key];
  if (!c && sp.parents?.length && depth < 40) { const ps = sp.parents.map(id => characterOf(state, state.species[id], depth + 1)); c = ps[0].map((_, i) => Math.round(ps.reduce((a, p) => a + p[i], 0) / ps.length * 100) / 100); }
  c = c || BY_FAMILY[sp.genome?.family] || [0.1, 0.3, 0.3, 0, 0, 0, 0, 0]; CHAR.set(sp.id, c); return c;
}
// Build 346: fruit that goes on ripening on the plant once it is grown, and picked at its peak earns a star more. The basics
// by hand (not citrus, not the tomato); a bred crop takes it from its parents: both, it ripens; neither, it doesn't; one of
// the two, half such crops do (which half fixed by the crop, so it never changes its mind)
export const RIPENS = new Set(['strawberry', 'blueberry', 'melon', 'pineapple', 'passionfruit', 'apple', 'cherry', 'peach', 'mango']);
const RIP = new Map();
export function ripensOf(state, sp, depth = 0) {
  if (!sp) return false; if (RIP.has(sp.id)) return RIP.get(sp.id);
  const key = Object.keys(WILD_NAMES).find(k => WILD_NAMES[k] === sp.name?.replace(/^Wild /, '').replace(/ \(sterile\)$/, '')) || sp.base;
  let v = false;
  if (key && CHARACTER[key]) v = RIPENS.has(key);
  else if (sp.parents?.length && state && depth < 40) { const ps = sp.parents.map(id => ripensOf(state, state.species[id], depth + 1)); v = ps.every(Boolean) || (ps.some(Boolean) && [...String(sp.id)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % 2 === 0); }
  else if (!state) return false;
  RIP.set(sp.id, v); return v;
}
// what one crop tastes of, 0..1 each
export function tasteOf(sp, state = null) {
  if (sp?.meat) return { ...MEAT[sp.meat].taste }; if (sp?.milk) return { ...MILK.taste }; if (sp?.butter) return { ...BUTTER.taste }; if (sp?.egg) return { ...EGG.taste };
  const g = sp?.genome || {}, [tart, earthy, green, floral, tropical = 0, citrus = 0, herby = 0, nutty = 0] = state ? characterOf(state, sp) : (BY_FAMILY[g.family] || [0.1, 0.3, 0.3, 0, 0, 0, 0, 0]);
  return { sweet: Math.min(1, (g.sugar ?? 0.4) * 1.05), tart, earthy, green, heat: Math.min(1, g.heat || 0), floral, body: Math.min(1, (g.size ?? 0.5) * 0.8 + (g.family === 'gourd' || g.family === 'grain' ? 0.2 : 0)), tropical, citrus, herby, nutty };
}
// Build 245: how a crop cooks down: its pectin (what makes jam set; tart fruit and thick skins have more) and how
// watery it is (juicy crops take longer to cook down). By hand for the basics, the parents' average for a bred crop.
const TEXTURE = {   // pectin, water
  carrot: [0.35, 0.4], turnip: [0.2, 0.6], potato: [0.25, 0.4], tomato: [0.3, 0.85], pumpkin: [0.45, 0.6], corn: [0.2, 0.5], lavender: [0.2, 0.3],
  radish: [0.15, 0.7], beetroot: [0.3, 0.5], onion: [0.2, 0.7], parsnip: [0.3, 0.4], lettuce: [0.05, 0.95], pea: [0.3, 0.5], strawberry: [0.3, 0.7],
  wheat: [0.1, 0.15], garlic: [0.1, 0.3], chilli: [0.3, 0.6], cucumber: [0.1, 0.95], bean: [0.3, 0.5], cabbage: [0.15, 0.85], aubergine: [0.2, 0.75],
  melon: [0.15, 0.9], blueberry: [0.6, 0.55], barley: [0.1, 0.15], sunflower: [0.2, 0.2],
  pineapple: [0.2, 0.8], passionfruit: [0.45, 0.6], lemon: [0.5, 0.5], lime: [0.45, 0.55], basil: [0.05, 0.6], mint: [0.05, 0.6], hazelnut: [0.1, 0.1], peanut: [0.15, 0.15], apple: [0.55, 0.55], cherry: [0.25, 0.75], peach: [0.3, 0.7], mango: [0.3, 0.75],   // Build 271: citrus peel is full of pectin (Build 325: and an apple's core)
};
const TEX = new Map();
export function textureOf(state, sp, depth = 0) {
  if (sp?.meat) return MEAT[sp.meat].tex; if (sp?.milk) return MILK.tex; if (sp?.butter) return BUTTER.tex; if (sp?.egg) return EGG.tex;
  if (!sp) return [0.25, 0.5]; if (TEX.has(sp.id)) return TEX.get(sp.id);
  const key = Object.keys(WILD_NAMES).find(k => WILD_NAMES[k] === sp.name?.replace(/^Wild /, '').replace(/ \(sterile\)$/, '')) || sp.base;
  let c = key && TEXTURE[key];
  if (!c && sp.parents?.length && depth < 40) { const ps = sp.parents.map(id => textureOf(state, state.species[id], depth + 1)); c = [0, 1].map(i => Math.round(ps.reduce((a, p) => a + p[i], 0) / ps.length * 100) / 100); }
  c = c || [0.25, 0.5]; TEX.set(sp.id, c); return c;
}
// the pot's taste: the average of what is in it, crop by crop
export function mixTaste(state, pot, sugar = 0, sugs = null) {
  const out = Object.fromEntries(TASTES.map(([k]) => [k, 0])); let n = 0;
  for (const it of pot || []) { const t = tasteOf(spOf(state, it), state); for (const [k] of TASTES) out[k] += t[k] * it.qty; n += it.qty; }
  if (n) for (const [k] of TASTES) out[k] = Math.round(out[k] / n * 100) / 100;
  if (n && sugar) out.sweet = Math.round((out.sweet + sugar / n * K().sugar.sweet) * 100) / 100;   // Build 245: added sugar on top of the crops' own
  if (n && sugar && sugs) out.heat = Math.round((out.heat + sugarHeat(state, sugs, sugar, n)) * 100) / 100;   // Build 796: sugar off a hot root is hot
  return out;
}
// Build 245: how far it has set, 0 (runny) up: the pectin (sugar helps) times how far it has cooked down (watery crops less)
export function setOf(state, o) {
  const pot = o.pot || [], n = pot.reduce((a, it) => a + it.qty, 0); if (!n) return 0;
  let P = 0, Wa = 0; for (const it of pot) { const sp = spOf(state, it), [p, w] = textureOf(state, sp); P += (p * 0.75 + (sp?.genome.skin ?? 0.5) * 0.25) * it.qty; Wa += w * it.qty; }
  P /= n; Wa /= n; const r = (o.sugar || 0) / n, eff = P + 0.5 * Math.min(r, 0.7), cooked = Math.min(1, (o.done || 0) / 100) * (1 - 0.4 * Wa);
  return Math.round(Math.min(1.3, eff * cooked * 2) * 100) / 100;
}
export const setWord = v => { const [lo, hi] = K().setBand; return v < lo * 0.5 ? 'runny' : v < lo ? 'nearly set' : v <= hi ? 'set' : v <= hi + 0.15 ? 'firm' : 'stiff'; };
export function textureScore(v) { const [lo, hi] = K().setBand; if (v >= lo && v <= hi) return 1; return v < lo ? Math.max(0.3, 0.3 + 0.7 * v / lo) : Math.max(0.3, 1 - 0.7 * (v - hi) / (1.2 - hi)); }
// Dish types. target: the taste it wants, each a [low, high] band; weight: how much each matters; cap: the most its
// grade can multiply (simple dishes stop low; complex ones, later, go higher)
export const DISHES = {
  ale: { name: 'Ale', jar: 'bottle', perJar: 1, cap: 0, target: { sweet: [0, 1], tart: [0, 1], earthy: [0, 1], green: [0, 1], heat: [0, 1], floral: [0, 1], body: [0, 1], tropical: [0, 1], citrus: [0, 1], herby: [0, 1], nutty: [0, 1] }, weight: { sweet: 0, tart: 0, earthy: 0, green: 0, heat: 0, floral: 0, body: 0, tropical: 0, citrus: 0, herby: 0, nutty: 0 } },   // Build 650: bottled from the copper, never from the pot
  jam: { name: 'Jam', jar: 'jar', perJar: 2, cap: 3,
    target: { sweet: [0.62, 1.1], tart: [0.2, 0.5], earthy: [0, 0.12], green: [0, 0.15], heat: [0, 0.15], floral: [0, 0.3], body: [0, 1], tropical: [0, 1], citrus: [0, 1], herby: [0, 0.08], nutty: [0, 0.05] },
    weight: { sweet: 1.4, tart: 0.8, earthy: 1.2, green: 1.2, heat: 0.6, floral: 0.4, body: 0, tropical: 0, citrus: 0, herby: 0.6, nutty: 0.8 } },
  // Build 262: soup wants the field and the garden, a little sweet, a little sharp, some heat if you like; never flowers
  soup: { name: 'Soup', jar: 'tub', perJar: 2, cap: 7,
    target: { sweet: [0.12, 0.6], tart: [0.03, 0.3], earthy: [0.3, 0.8], green: [0.1, 0.5], heat: [0, 0.3], floral: [0, 0.06], body: [0.15, 1], tropical: [0, 0.05], citrus: [0, 0.12], herby: [0, 0.12], nutty: [0, 0.3] },
    weight: { sweet: 1, tart: 0.5, earthy: 1, green: 0.8, heat: 0.6, floral: 1.2, body: 0.4, tropical: 1, citrus: 0.8, herby: 0.6, nutty: 0.4 } },
};
// Build 268: what a jam aims at: a fruit jam (sweet and sharp, nothing of the field) or a chilli jam (sweet heat). Each taste
// falls off gently from its ideal; one fruit alone is a little plainer than two or three (by how much of each)
export const JAM_STYLES = {
  fruit: { word: 'fruit jam', ideal: { sweet: 1, tart: 0.42, earthy: 0, green: 0, heat: 0, floral: 0.03, tropical: 0, citrus: 0, herby: 0, nutty: 0 }, tol: { sweet: 0.16, tart: 0.13, earthy: 0.08, green: 0.07, heat: 0.06, floral: 0.08, tropical: 0.06, citrus: 0.08, herby: 0.1, nutty: 0.04 } },
  chilli: { word: 'chilli jam', ideal: { sweet: 0.9, tart: 0.4, earthy: 0, green: 0.08, heat: 0.2, floral: 0, tropical: 0, citrus: 0, herby: 0, nutty: 0 }, tol: { sweet: 0.18, tart: 0.13, earthy: 0.08, green: 0.08, heat: 0.06, floral: 0.06, tropical: 0.12, citrus: 0.1, herby: 0.1, nutty: 0.04 } },
  // Build 271: a tropical jam (pineapple, passion fruit, a lift of lime) and a marmalade (citrus and plenty of sugar, a
  // touch of the peel's bitterness)
  tropical: { word: 'tropical jam', need: { tropical: 0.15 }, ideal: { sweet: 0.95, tart: 0.5, earthy: 0, green: 0.04, heat: 0, floral: 0.05, tropical: 0.75, citrus: 0.15, herby: 0, nutty: 0 }, tol: { sweet: 0.16, tart: 0.14, earthy: 0.08, green: 0.07, heat: 0.06, floral: 0.08, tropical: 0.2, citrus: 0.1, herby: 0.1, nutty: 0.04 } },
  marmalade: { word: 'marmalade', need: { citrus: 0.25 }, ideal: { sweet: 1.05, tart: 0.62, earthy: 0, green: 0.04, heat: 0, floral: 0.1, tropical: 0, citrus: 0.75, herby: 0, nutty: 0 }, tol: { sweet: 0.15, tart: 0.13, earthy: 0.08, green: 0.06, heat: 0.06, floral: 0.06, tropical: 0.1, citrus: 0.2, herby: 0.1, nutty: 0.04 } } };
export const JAM_TASTES = [['sweet', 'Sweet'], ['tart', 'Sharp'], ['earthy', 'Earthy'], ['green', 'Green'], ['heat', 'Heat'], ['floral', 'Floral'], ['tropical', 'Tropical'], ['citrus', 'Citrus'], ['herby', 'Herby'], ['nutty', 'Nutty']];
const JAM_W = { sweet: 1.2, tart: 0.8, earthy: 1, green: 1, heat: 0.6, floral: 0.5, tropical: 0.8, citrus: 0.8, herby: 0.6, nutty: 0.8 };
export function jamPeak(t) {
  let best = null; for (const [style, St] of Object.entries(JAM_STYLES)) { if (Object.entries(St.need || {}).some(([k, v]) => (t[k] || 0) < v)) continue; let c = 0, w = 0; const per = {}; for (const [k] of JAM_TASTES) { if (!counts(k, t[k], St.ideal[k])) { per[k] = 1; continue; } const d = (t[k] - St.ideal[k]) / St.tol[k]; per[k] = Math.exp(-0.5 * d * d); c += JAM_W[k] * per[k]; w += JAM_W[k]; } if (!best || c / w > best.peak) best = { style, peak: c / w, per }; }   // Build 271: a tropical jam needs tropical fruit, a marmalade citrus
  return best;
}
// pairs that lift each other or clash, read off the pot's taste
export function pairsOf(t) {
  const out = [];
  if (t.sweet >= 0.5 && t.tart >= 0.2) out.push({ k: 'sweet-tart', good: 0.06, word: 'sweet and tart lift each other' });
  if (t.sweet >= 0.5 && t.heat >= 0.15 && t.heat <= 0.6) out.push({ k: 'sweet-heat', good: 0.1, word: 'sweet heat: it shouldn\'t work, but it does' });
  if (t.sweet >= 0.4 && t.earthy >= 0.3) out.push({ k: 'sweet-earthy', good: -0.12, word: 'earthy and sweet fight each other' });
  if (t.sweet >= 0.4 && t.green >= 0.3) out.push({ k: 'sweet-green', good: -0.12, word: 'green and sweet don\'t belong together: like peas in jam' });
  if (t.floral >= 0.25 && t.heat >= 0.25) out.push({ k: 'floral-heat', good: -0.1, word: 'the heat burns the flowers away' });
  if (t.floral >= 0.15 && t.floral <= 0.45 && t.sweet >= 0.5) out.push({ k: 'floral-sweet', good: 0.04, word: 'a scent of flowers' });
  // Build 271: citrus
  if (t.citrus >= 0.03 && t.citrus <= 0.2 && t.floral >= 0.055 && t.tropical < 0.1 && t.heat < 0.05) out.push({ k: 'lemon-fruit', good: 0.06, word: 'a squeeze of lemon brightens the fruit' });   // lemon's scent: lime hasn't it
  if (t.citrus >= 0.08 && t.green >= 0.05 && t.tropical >= 0.2) out.push({ k: 'lime-tropical', good: 0.06, word: 'lime and tropical fruit: made for each other' });   // lime's green edge: lemon hasn't it
  if (t.citrus >= 0.05 && t.heat >= 0.1) out.push({ k: 'citrus-heat', good: 0.04, word: 'citrus and chilli wake each other up' });
  if (t.citrus >= 0.4 && t.sweet >= 0.85 && t.floral >= 0.06) out.push({ k: 'marmalade', good: 0.05, word: 'bitter-sweet and fragrant: a proper marmalade' });
  if (t.herby >= 0.02 && t.herby <= 0.08 && t.sweet >= 0.6 && t.tart >= 0.2) out.push({ k: 'herb-fruit', good: 0.05, word: t.floral >= 0.055 ? 'basil and fruit: sweet, sharp and green' : 'a fresh lift of mint' });   // Build 272
  return out;
}
// how close the taste lands to the dish's target: 1 inside every band, less the further out
export function balanceOf(dish, t) {
  const D = DISHES[dish]; let miss = 0, wsum = 0;
  for (const [k] of TASTES) { const [lo, hi] = D.target[k], w = D.weight[k], v = t[k]; wsum += w; miss += w * (v < lo ? lo - v : v > hi ? v - hi : 0); }
  return Math.max(0, 1 - 2.2 * miss / Math.max(1, wsum));
}
// the cooking: doneness 0..100; set between `window`, best at `best`; past it, it catches; 100 is burnt
// Build 245: the doneness only says whether it is catching now: past the window's top it catches, at 100 it is burnt;
// whether it has set is the set meter's job
export function cookScore(done) {
  const hi = K().window[1];
  if (done >= 100) return 0;
  if (done <= hi) return 1;
  return Math.max(0.1, 1 - 0.9 * (done - hi) / (100 - hi));
}
export const GRADES = [{ word: 'Poor', mult: 0.8 }, { word: 'Fair', mult: 1.5 }, { word: 'Good', mult: 2 }, { word: 'Fine', mult: 3 }, { word: 'Excellent', mult: 5 }, { word: 'Masterpiece', mult: 8 }];
export const gradeOfScore = s => s >= 0.9 ? 3 : s >= 0.75 ? 2 : s >= 0.55 ? 1 : 0;
// Build 301: the grade for a score, in every dish. Excellent (from K().excellent.score) needs starred crops as well (Build 797: on three in four), a star
// or more on average: plain crops, however well made, top out at Fine
export const gradeFor = (score, stars) => score >= K().excellent.score && stars >= K().excellent.stars - 1e-9 ? 4 : gradeOfScore(score);
export const excellentNote = J => J.score >= K().excellent.score && J.grade < 4 ? ' Starred crops would make it Excellent.' : '';   // Fine at most from a score alone: Excellent also needs starred crops (gradeFor); Masterpiece waits for complex dishes
// Build 250: what one crop is worth cooked. Its own price always counts; the grade adds to it, in full on the first `knee`
// dollars and less and less above, so a dearer crop always makes a dearer dish but never multiplies out of all
// proportion; Build 251: and never less than `floor` of it, so cooking is worth it however dear the crop gets. `share`: how much of that gain it gets (a crop stirred into a dough, less than what the dish is made of).
export const gainOn = p => { const { knee, ease, floor } = K().pay; return p <= knee ? p : Math.max(floor * p, knee * Math.pow(p / knee, ease)); };
// Build 270: what a dish carries to whoever eats it: its heat, and how far past the usual its salt went (0 at twice the usual or less; see food.js)
export const saltyOf = (salt, n) => n ? Math.round(Math.max(0, (salt / n * 12 - 4) / 4) * 100) / 100 : 0;
export const biteOf = x => ({ ...(x?.hot ? { hot: x.hot } : {}), ...(x?.salty ? { salty: x.salty } : {}), ...(x?.why ? { why: x.why } : {}) });   /* 796: `why`: how it came to its grade, for its card */
export const bite = J => biteOf({ why: { t: r2(J.balance || 0), c: r2(J.craft ?? J.cook ?? 0), s: r2((J.stars || 0) * 3), ...(J.sug ? { g: J.sug } : {}) }, hot: (J.taste?.heat || 0) >= 0.05 ? Math.round(J.taste.heat * 100) / 100 : 0, salty: J.salty || 0 });
export const cookedWorth = (p, mult, share = 1) => mult < 1 ? p * mult : p + (mult - 1) * share * gainOn(p);
// Everything about the pot as it stands: taste, balance, pairs, cooking, the grade and what each jar would fetch
export function judge(state, o) {
  if (o.dish === 'soup') return judgeSoup(state, o);
  const dish = o.dish || 'jam', D = DISHES[dish], pot = o.pot || [], n = pot.reduce((a, it) => a + it.qty, 0);
  const sugar = o.sugar || 0, t = mixTaste(state, pot, sugar, o.sugs), pairs = pairsOf(t), P = jamPeak(t), share = new Map(); for (const p of pot) share.set(p.species, (share.get(p.species) || 0) + p.qty / Math.max(1, n));
  const kinds = n ? 1 / [...share.values()].reduce((a, v) => a + v * v, 0) : 0, depth = K().jamDepth[0] + (1 - K().jamDepth[0]) * Math.min(1, Math.max(0, (kinds - 1) / (K().jamDepth[1] - 1)));
  const bal = n ? Math.max(0, Math.min(1, P.peak * depth + 0.3 * Math.min(0.12, pairs.filter(p => p.good > 0).reduce((a, p) => a + p.good, 0)) + Math.max(-0.4, pairs.filter(p => p.good < 0).reduce((a, p) => a + p.good, 0)))) : 0;   // Build 268
  const set = setOf(state, o), texture = textureScore(set), stars = n ? pot.reduce((a, it) => a + (it.q || 0) * it.qty, 0) / n / 3 : 0, cook = cookScore(o.done || 0) * texture, slow = o.slowShare || 0;
  const score = n ? Math.min(1, bal * (0.6 + 0.3 * cook) + stars * 0.1 + sugarLift(o.sugs, sugar, n) + 0.05 * slow * bal) : 0,   /* Build 243: the cooking multiplies the taste: a bad jam cooked well is still bad */ grade = gradeFor(score, stars), cutting = cutShare(pot), mult = r2(K().jamMults[grade] + (grade ? K().chop.mult * cutting : 0));
  const raw = r2(pot.reduce((a, it) => a + pilePrice(state, it) * it.qty, 0) + sugarRaw(state, o.sugs, sugar)), jars = Math.floor(n / D.perJar);
  const total = r2(pot.reduce((a, it) => a + cookedWorth(pilePrice(state, it), mult) * it.qty, 0) + sugarCooked(state, o.sugs, sugar, mult)), each = jars ? r2(total / jars) : 0;
  const R = { sug: sugarLead(o.sugs, sugar), dish, cutting, taste: t, style: P.style, peak: P.peak, per: P.per, depth, kinds, pairs, balance: bal, cook, set, texture, sugar, stars, score, grade, mult, raw, total, jars, each, n, name: dishName(state, pot, dish, t, sugar), note: tastingNote(state, pot, dish, t, pairs, bal, o.done || 0, set) };
  R.note += excellentNote(R); return R;
}
// ---------- names and notes ----------
export const leadOf = pot => [...(pot || [])].sort((a, b) => b.qty - a.qty);
// Build 269: a dish is named after its lead crops, up to three ("Pea, Bean & Carrot"), piles of one crop counted together, ties by crop
export const leadKinds = pot => (pot || []).reduce((a, it) => { const h = a.find(b => kindKey(b) === kindKey(it)); if (h) h.qty += it.qty; else a.push({ ...it }); return a; }, []).sort((a, b) => b.qty - a.qty || (kindKey(a) < kindKey(b) ? -1 : 1));
export const andList = a => a.length <= 1 ? (a[0] || '') : `${a.slice(0, -1).join(', ')} & ${a[a.length - 1]}`;
export const leadWords = (state, lead, cut) => { const n = lead.reduce((a, it) => a + it.qty, 0), nm = it => it.meat ? (BEEF_IN.includes(it.meat) ? 'Beef' : 'Chicken') : state.species[it.species]?.name || '?', main = lead.filter(it => it.qty / n >= (it.meat ? Math.min(cut, K().meat.share[0]) : cut)); return andList((main.length ? main : lead).slice(0, 3).map(nm).sort()); };   // none in the lead: an even mix, so its first three; named A to Z, so the same crops are one name at the van whatever their shares
export function dishName(state, pot, dish, t = mixTaste(state, pot), sugar = 0) {
  const D = DISHES[dish], lead = leadKinds(pot);
  if (!lead.length) return `Empty pot`;
  const word = lead.some(it => spOf(state, it)?.genome.traits?.golden) ? 'Golden ' : lead.some(it => spOf(state, it)?.genome.traits?.glowing) ? 'Glowing ' : t.heat >= 0.15 ? (t.heat >= 0.45 ? 'Fiery ' : 'Spiced ') : t.floral >= 0.2 ? 'Scented ' : '';
  const what = leadWords(state, lead, 0.2);
  const chunky = dish === 'jam' && cutShare(pot) < 0.5 ? 'Chunky ' : '';   /* Build 640: whole fruit makes a chunky jam, chopped a smooth one. Cillian: show the difference */
  return `${word}${chunky}${what} ${D.name}${dish === 'jam' && !sugar ? ', no added sugar' : ''}`;   /* Build 245: what the label says, so its own line at the van */
}
export function tastingNote(state, pot, dish, t, pairs, bal, done, set = 0.6) {
  if (!pot?.length) return 'Nothing in the pot yet.';
  if (done >= 100) return 'Burnt black. Only the compost will want it.';
  const bad = pairs.find(p => p.good < 0), good = pairs.find(p => p.good > 0), T = DISHES[dish].target;
  let s = bal >= 0.85 ? 'Spot on for a jam' : bal >= 0.6 ? 'A decent jam' : bal >= 0.35 ? 'Not much of a jam' : 'Hardly a jam at all';
  if (t.sweet > T.sweet[1] + 0.15) s += ': cloyingly sweet'; else if (t.sweet > T.sweet[1]) s += ': a little too sweet'; else if (t.sweet < T.sweet[0] - 0.15) s += ': bland, it needs something much sweeter'; else if (t.sweet < T.sweet[0]) s += ': a touch more sweetness'; else if (t.green > T.green[1] + 0.2) s += ': it tastes of the vegetable patch'; else if (t.earthy > T.earthy[1] + 0.2) s += ': it tastes of the field'; else if (t.tart < T.tart[0]) s += ': flat, it wants something tart';
  if (bad) s += `. ${bad.word[0].toUpperCase() + bad.word.slice(1)}`; else if (good) s += `. ${good.word[0].toUpperCase() + good.word.slice(1)}`;
  const hi = K().window[1], w = setWord(set); s += done > hi ? '. It is catching on the bottom!' : done < 5 ? '.' : w === 'runny' ? '. Runny: it hasn\'t set.' : w === 'nearly set' ? '. Nearly set.' : w === 'set' ? '. Set just right.' : w === 'firm' ? '. A little firm.' : '. Stiff as glue.';
  { const c = cutShare(pot); s += c >= 0.5 ? ` Chopped fruit: a smooth set, ${Math.round(K().chop.mult * c * 100)}% dearer, and it cooked ${Math.round(K().chop.quick * c * 100)}% faster.` : ' Whole fruit: a chunky jam, slower to cook; chopped on the board it sets smooth and sells dearer.'; }   /* Build 640 */
  return s.replace(/\.\./g, '.');
}

// ---------- the stove ----------
export const stoveTiles = state => objTiles(state, 'stove');
export const heatOf = o => K().heats[Math.max(0, Math.min(K().heats.length - 1, o?.heat || 0))];
// Build 256: what may go in a dish, whole or chopped; a pile of it, and the item back. Piles of the two don't mix (`cut`)
export const isIngredient = it => it?.kind === 'crop' || it?.kind === 'chopped' || isMeatIng(it) || it?.kind === 'milk';
export const ingPile = (it, qty) => it.kind === 'egg' ? { species: it.species, q: it.q || 0, qty, egg: 1 } : it.kind === 'butter' ? { species: it.species, q: it.q || 0, qty, butter: 1, ...(it.made != null ? { made: it.made } : {}) } : it.kind === 'milk' ? { species: it.species, q: it.q || 0, qty, milk: 1, soft: 1, ...(it.made != null ? { made: it.made } : {}) } : it.kind === 'meat' ? { species: it.species, q: it.q || 0, qty, meat: it.product, level: it.level ?? 1, ...(it.f != null && it.f !== 1 ? { f: it.f } : {}), ...(it.made != null ? { made: it.made } : {}) } : ({ species: it.species, q: it.q || 0, qty, ...(it.kind === 'chopped' ? { cut: 1, made: it.made, ...(it.size > 1 ? { size: it.size } : {}) } : {}) });
const cropHue = (state, id) => { const g = state.species[id]?.genome || {}; return [g.traits?.golden ? [45, 0.95, 0.5] : [g.hue1 ?? 0, g.sat1 ?? 0.6, g.light1 ?? 0.5], [g.hue2 ?? g.hue1 ?? 0, g.sat2 ?? g.sat1 ?? 0.6, g.light2 ?? g.light1 ?? 0.5]]; };
// Build 273: what a crop looks like inside, for its cut faces and chopped pieces: by hand where it isn't just a paler skin
// (a purple passion fruit is yellow inside, a potato white); herbs and leaves chop into torn bits of leaf, not cubes
const INSIDE = { mango: [42, 0.92, 0.6], carrot: [26, 0.85, 0.6], apple: [45, 0.45, 0.86], cherry: [350, 0.75, 0.35], peach: [32, 0.85, 0.68], passionfruit: [45, 0.85, 0.6], pineapple: [52, 0.85, 0.74], lemon: [55, 0.9, 0.78], lime: [80, 0.6, 0.7], hazelnut: [38, 0.45, 0.8], peanut: [36, 0.4, 0.82], tomato: [5, 0.75, 0.6], beetroot: [335, 0.65, 0.42], aubergine: [50, 0.35, 0.84], melon: [30, 0.8, 0.66], pumpkin: [28, 0.9, 0.62], potato: [50, 0.45, 0.86], turnip: [55, 0.2, 0.9], radish: [0, 0, 0.95], cucumber: [90, 0.4, 0.8], onion: [60, 0.25, 0.9], strawberry: [355, 0.75, 0.68] };
export const LEAFY = new Set(['basil', 'mint', 'lettuce', 'cabbage']);
const baseKey = sp => sp && (Object.keys(WILD_NAMES).find(k => WILD_NAMES[k] === sp.name?.replace(/^Wild /, '').replace(/ \(sterile\)$/, '')) || sp.base);
export const insideOf = sp => { const g = sp?.genome || {}, k = baseKey(sp); return INSIDE[k] || [g.hue1 ?? 0, (g.sat1 ?? 0.6) * 0.75, Math.min(0.86, (g.light1 ?? 0.5) + 0.22)]; };
export const leafyOf = sp => LEAFY.has(baseKey(sp));
export const choppedItem = (state, species, q, qty, made = state.minutes, size = 1) => ({ kind: 'chopped', species, q: q || 0, qty, made, ...(size > 1 ? { size } : {}), colours: [...cropHue(state, species), insideOf(state.species[species])], ...(leafyOf(state.species[species]) ? { leaf: true } : {}) });
export const ingItem = (state, p) => p.egg ? { ...eggItemOf(p), qty: p.qty } : p.butter ? { ...butterItemOf(p), qty: p.qty } : p.milk ? { ...milkItemOf(p), qty: p.qty } : p.meat ? { ...meatItemOf(p), qty: p.qty } : p.cut ? choppedItem(state, p.species, p.q, p.qty, p.made, p.size) : { kind: 'crop', species: p.species, q: p.q || 0, qty: p.qty };
// Build 262: how finely a pile is cut: 0 whole, 1 chunks, 2 diced, 3 fine; and piles only join at the same size and softness
export const sizeOf = p => p?.cut || p?.kind === 'chopped' ? (p.size || 1) : 0;
// Build 797 (Cillian: fresh chopped fruit joined the mouldy): with the clock given, food that goes off joins only its own day's, as in
// your pockets, and never what has already gone off
const goneOff = (p, now) => p.made != null && isSpoiled({ kind: p.meat ? 'meat' : p.milk ? 'milk' : p.butter ? 'butter' : 'chopped', product: p.meat, made: p.made }, now);
export function addPile(list, p, now = null) { const h = list.find(b => b.species === p.species && (b.q || 0) === (p.q || 0) && (b.meat || '') === (p.meat || '') && !b.milk === !p.milk && !b.butter === !p.butter && !b.egg === !p.egg && (b.level ?? 1) === (p.level ?? 1) && (b.f ?? 1) === (p.f ?? 1) && !b.cut === !p.cut && sizeOf(b) === sizeOf(p) && (b.soft || 0) === (p.soft || 0) && !b.blend === !p.blend && (now == null || madeKey(b) === madeKey(p) && goneOff(b, now) === goneOff(p, now))); if (h) { if (p.made != null && h.made != null) h.made = now == null ? Math.min(h.made, p.made) : (h.made * h.qty + p.made * p.qty) / (h.qty + p.qty); else if (p.made != null) h.made = p.made; h.qty += p.qty; } else list.push({ ...p }); }
export const cutShare = list => { const n = (list || []).reduce((a, p) => a + p.qty, 0); return n ? list.reduce((a, p) => a + (p.cut ? p.qty : 0), 0) / n : 0; };
export const cutQuick = list => 1 + K().chop.quick * cutShare(list);
export const potCount = o => (o?.pot || []).reduce((a, it) => a + it.qty, 0);
export const started = o => (o?.done || 0) > 0 || (o?.allMins || 0) > 0;   // Build 262: a soup simmers a while before anything catches
// Build 811 (Cillian: egg soup): an egg goes in a soup beaten and stirred in, as milk does: no biting on it, no going to mush
export const potIng = it => isIngredient(it) || it?.kind === 'egg';
const stirred = p => !!(p.milk || p.egg);
export function addToPot(state, x, y, slotIndex, n = 1) {
  const t = tileAt(state.world, x, y), o = t?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'stove') return fail('');
  if (o.ready || o.burnt) return fail(o.burnt ? 'Scrape the burnt pot out first' : 'Jar what is in the pot first');
  { const no = meatRefusal(it, true); if (no) return fail(no); } if (!potIng(it)) return fail('Crops go in the pot, whole or chopped, and for soup meat cut at the butcher, milk and eggs'); if (isSpoiled(it, state.minutes)) return fail('It has gone off: that is for the compost');
  const room = K().pot - potCount(o); if (room <= 0) return fail(`The pot holds ${K().pot}`);
  const take = Math.min(n, it.qty, room); addPile(o.pot = o.pot || [], { ...ingPile(it, take), ...(it.kind === 'egg' ? { soft: 1 } : {}) }, state.minutes);
  removeFromSlot(state.inventory, slotIndex, take); o.dish = o.dish || 'jam';
  return { ok: true, msg: '', float: `+${take}` };
}
export function takeFromPot(state, x, y, i) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'stove' || !o.pot?.[i]) return fail('');
  if (started(o)) return fail('It is cooking: what is in stays in');
  const p = o.pot[i], left = addItem(state.inventory, ingItem(state, p)); if (left === p.qty) return fail('No pocket free');
  if (left) p.qty = left; else o.pot.splice(i, 1); return { ok: true, msg: '' };
}
// Build 245: sugar into the pot, a spoon at a time from your pockets or the porch chest (out again before it cooks)
export function addSugar(state, x, y, n = 1, kind = null) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'stove') return fail(''); if (o.ready || o.burnt) return fail('Not now');
  if (!potCount(o)) return fail('Crops in the pot first'); let k = 0;
  for (; k < n; k++) { const it = grabSugar(state, kind); if (!it) break; sugAdd(o, 'sugs', it, 1); }   /* 796: of the kind asked for */
  if (!k) return fail('No sugar: the sugar works makes it from root crops'); o.sugar = (o.sugar || 0) + k; return { ok: true, msg: '' };
}
// Build 258: the usual: a spoon of sugar to four crops, as far as you have it
export const usualSugar = o => Math.round(potCount(o) / 4);
export function usualJam(state, x, y) { const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'stove' || !potCount(o)) return fail('Crops in the pot first'); const want = usualSugar(o) - (o.sugar || 0); if (want <= 0) return fail('It has its sugar'); return addSugar(state, x, y, want); }
export function takeSugar(state, x, y, n = 1) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'stove' || !o.sugar) return fail(''); if (started(o)) return fail('It is cooking: what is in stays in');
  return giveSugar(state, o, 'sugar', 'sugs', n) ? { ok: true, msg: '' } : fail('No pocket free');
}
export function setHeat(state, x, y, h) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'stove' || !(h >= 0 && h < K().heats.length)) return fail('');
  if (h && !potCount(o)) return fail('Put something in the pot first'); if (h && (o.ready || o.burnt)) return fail(o.burnt ? 'Scrape the burnt pot out first' : 'Jar what is in the pot first');
  if (h && o.dish !== 'soup' && o.pot.some(p => p.milk)) return fail('Milk goes in soup, not jam: add water first');   // Build 362
  if (h && o.dish !== 'soup' && o.pot.some(p => p.egg)) return fail('Eggs go in soup, not jam: add water first');   // Build 811
  if (h && o.dish !== 'soup' && o.pot.some(p => p.meat)) return fail('Meat makes a soup, not a jam: add water first');   // Build 355
  o.heat = h; state.lineRev = (state.lineRev || 0) + 1; return { ok: true, msg: '' };
}
// Each game minute on a powered stove the pot cooks by its heat; at 100 it is burnt
export function cookTick(state, dtMinutes) {
  for (const { x, y, t } of stoveTiles(state)) {
    const o = t.obj; if (!o.heat || !potCount(o) || o.ready || o.burnt || !machinePowered(state, x, y)) continue;
    const H = heatOf(o), before = o.done || 0; if (o.dish === 'soup') soupTick(o, H, dtMinutes); else o.done = Math.min(100, before + H.rate * cutQuick(o.pot) * dtMinutes);
    o.slowMins = (o.slowMins || 0) + (o.heat === 1 ? dtMinutes : 0); o.allMins = (o.allMins || 0) + dtMinutes; o.slowShare = o.slowMins / o.allMins;
    if (o.done >= 100) { o.burnt = true; o.heat = 0; state.lineRev = (state.lineRev || 0) + 1; }
  }
}
// into the recipe book, by hand or machine
export const partsOf = list => (list || []).map(p => { const k = p.egg ? 'egg' : p.milk ? 'milk' : p.butter ? 'butter' : p.meat ? kindKey(p) : null; return [p.species, p.qty, sizeOf(p), ...(k ? [k] : [])]; });   /* 811: and what it is when it is no crop (milk was written down as its grain) */   // what went in, kept small: whole, or how finely cut
export function noteDish(state, J, n, colours, from, mix = null, tops = null, auto = false) { noteBatch(state, J, n, mix, { colours, from, ...(tops ? { tops } : {}) }, auto); const B = ensureKitchen(state).book, e = B[J.name] || (B[J.name] = { dish: J.dish, made: 0, best: -1, day: dayOf(state) }); e.made += n; e.last = Math.round(state.minutes); if (!e.pin && (e.score != null ? J.score > e.score : J.grade >= e.best)) { e.score = J.score; e.best = J.grade; e.note = J.note; e.each = J.each; if (mix) e.mix = mix; } e.colours = colours; e.from = from; if (tops) e.tops = tops; pruneBook(state); }
// Build 793: every batch as it was made, the newest first, with its own mix: the same jam made two ways is two of them. A machine
// makes one thing over and over, so it has a single line for each name. The last few of each: jam, soup, pie, bread
const familyOf = dish => ['jam', 'soup', 'pie'].includes(dish) ? dish : 'bread', mixKey = b => b.name + JSON.stringify(b.mix);
export function noteBatch(state, J, n, mix, look, auto = false, dish = J.dish) {
  if (n > 0) { const st = state.stats, M = st.made || (st.made = {}), k = dishType(dish), g = M[k] || (M[k] = [0, 0, 0, 0, 0]), each = r2((J.each || 0) * masteryMult(state, dish)); g[Math.min(4, J.grade || 0)] += n; if (!(st.bestDish?.each >= each)) st.bestDish = { name: J.name, grade: J.grade, each }; }   // Build 797: for Statistics
  if (!mix || !(n > 0)) return; const k = ensureKitchen(state), L = k.recent || (k.recent = []), b = { name: J.name, dish, mix, best: J.grade, score: J.score, each: J.each, note: J.note, made: n, last: Math.round(state.minutes), ...look, ...(auto ? { auto: 1 } : {}) };
  const i = L.findIndex(o => o.dish === dish && !!o.auto === auto && (auto ? o.name === b.name : mixKey(o) === mixKey(b))); if (i >= 0) { b.made += L[i].made; b.id = L[i].id; L.splice(i, 1); } else b.id = k.batchNo = (k.batchNo || 0) + 1;
  L.unshift(b); let c = 0; k.recent = L.filter(o => familyOf(o.dish) !== familyOf(dish) || c++ < K().book.recent);
}
export const recentBatches = (state, want = () => true) => (ensureKitchen(state).recent || []).filter(want);
// a recipe by its name in the book, or a batch by its number ('#12')
export const recipeOf = (state, key) => !key ? null : key[0] === '#' ? recentBatches(state).find(b => '#' + b.id === key) || null : ensureKitchen(state).book[key] || null;
// what was just made by hand under that name: its batch, or the name alone in an older book
export const batchOf = (state, name) => { const b = recentBatches(state, b => b.name === name && !b.auto)[0]; return b ? '#' + b.id : name; };
export const keptAs = (state, b) => { const B = ensureKitchen(state).book, m = JSON.stringify(b.mix); return Object.keys(B).find(n => B[n].kept && B[n].dish === b.dish && JSON.stringify(B[n].mix) === m) || null; };
// Build 261: the book remembers what you kept and the last few you tried
export function pruneBook(state) { const B = ensureKitchen(state).book, loose = Object.keys(B).filter(n => !B[n].kept).sort((a, b) => (B[b].last || 0) - (B[a].last || 0)); for (const n of loose.slice(K().book.log)) delete B[n]; }
export const keptRecipes = (state, want = () => true) => { const B = ensureKitchen(state).book; return Object.keys(B).filter(n => B[n].kept && B[n].mix && want(B[n])).sort(); };
export function keepRecipe(state, name, on = true) {
  if (name?.[0] === '#') {   // Build 793: that very batch, not the best one of its name
    const b = recipeOf(state, name), B = ensureKitchen(state).book; if (!b) return fail('Not in the book'); const was = keptAs(state, b); if (!on) return was ? keepRecipe(state, was, false) : fail('Not kept'); if (was) return { ok: true, msg: '' };
    if (b.best < 1) return fail('Poor: not one to keep'); if (keptRecipes(state).length >= K().book.keep) return fail(`The book keeps ${K().book.keep}: let one go first`);
    let as = b.name; for (let i = 2; B[as]?.kept; i++) as = `${b.name} ${i}`; const { id, name: _, auto, ...rest } = b; B[as] = { ...(B[as] || {}), ...rest, made: Math.max(b.made, B[as]?.made || 0), day: B[as]?.day ?? dayOf(state), kept: true, pin: 1 }; return { ok: true, msg: `${as} kept: a machine can be set like it` };
  }
  const e = ensureKitchen(state).book[name]; if (!e) return fail('Not in the book'); if (!on) { delete e.kept; delete e.pin; return { ok: true, msg: `${name} is no longer kept` }; }
  if (!e.mix) return fail('From before recipes were written down: make it once more to keep it'); if (e.best < 1) return fail('Poor: not one to keep'); if (keptRecipes(state).length >= K().book.keep) return fail(`The book keeps ${K().book.keep}: let one go first`); e.kept = true; return { ok: true, msg: `${name} kept: a machine can be set like it` };
}
// Take it off the heat: the batch is what it is now, and waits in the pot to be jarred
export function takeOff(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'stove') return fail(''); if (!potCount(o)) return fail('The pot is empty');
  if (o.burnt) return fail('Burnt: scrape it out'); if (!started(o)) return fail('It hasn\'t cooked yet: turn the heat on');
  const J = judge(state, o), D = DISHES[J.dish]; if (!J.jars) return fail(`Too little for a ${D.jar}: ${D.perJar} crops make one`);
  o.heat = 0; state.lineRev = (state.lineRev || 0) + 1; const soup = J.dish === 'soup';
  o.ready = { ...bite(J), sugar: J.sugar, dish: J.dish, name: J.name, grade: J.grade, each: J.each, raw: J.jars ? r2(J.raw / J.jars) : 0, jars: J.jars, note: J.note, colours: soup ? soupColours(state, o.pot) : potColours(state, o.pot), tops: topsOf(state, o.pot), from: leadOf(o.pot).map(it => it.species), ...(soup ? { made: Math.round(state.minutes) } : {}) };
  noteDish(state, J, J.jars, o.ready.colours, o.ready.from, soup ? { crops: partsOf(o.pot), blend: o.pot.some(p => p.blend) ? 1 : 0, water: Math.round(o.waterIn || o.water || 0), salt: o.salt || 0, croutons: o.croutons || 0, heat: (o.slowShare || 0) > 0.5 ? 1 : (o.slowShare || 0) > 0 ? 2 : 3, mins: Math.round(o.allMins || 0) } : { crops: partsOf(o.pot), sugar: o.sugar || 0, heat: (o.slowShare || 0) > 0.5 ? 1 : 2, until: Math.round(o.done || 0) }, o.ready.tops);
  return { ok: true, msg: `${GRADES[J.grade].word} ${J.name}: ${J.jars} ${D.jar}s' worth, ${formatMoney(J.each)} each` };
}
// Into jars from your pockets (and the chest by the porch); each jar carries your label
export function jarIt(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj, R = o?.ready; if (!R) return fail('Nothing ready to jar');
  const pack = DISHES[R.dish]?.jar || 'jar', words = pack === 'tub' ? ['tubs', 'ladled', 'Kitchen supplies sign'] : ['jars', 'jarred', 'Kitchen supplies sign'];
  const have = invs(state).reduce((a, inv) => a + inv.slots.reduce((b, it) => b + (it?.kind === pack ? it.qty : 0), 0), 0); if (!have) return fail(`No empty ${words[0]}: order some at the ${words[2]}`);
  const dishIt = { kind: 'dish', dish: R.dish, name: R.name, grade: R.grade, each: r2(R.each * masteryMult(state, R.dish)), mt: masteryTier(state, R.dish), raw: R.raw, colours: R.colours, ...(R.tops ? { tops: R.tops } : {}), label: labelOf(state), ...biteOf(R), ...(R.made != null ? { made: R.made } : {}), qty: 1 };
  let made = 0;
  while (made < R.jars && takeJar(state, pack)) { if (addItem(state.inventory, { ...dishIt })) { addItem(state.inventory, { kind: pack, qty: 1 }); break; } made++; }
  if (!made) return fail(`No pocket free for the ${words[0]}`);
  R.jars -= made; if (!R.jars) emptyPot(o);
  return { ok: true, msg: R.jars ? `${made} ${words[1]}: ${R.jars} more wait in the pot` : '', float: `${made} ${words[0]}` };
}
export function emptyPot(o) { o.ready = null; o.pot = []; o.sugar = 0; delete o.sugs; o.done = 0; o.slowMins = 0; o.allMins = 0; o.slowShare = 0; o.burnt = false; delete o.dish; delete o.water; delete o.waterIn; delete o.salt; delete o.croutons; }
const invs = state => [state.inventory, state.chest];
function takeJar(state, kind = 'jar') { for (const inv of invs(state)) { const i = inv.slots.findIndex(it => it?.kind === kind); if (i >= 0) { removeFromSlot(inv, i, 1); return true; } } return false; }
// a burnt pot: scraped out, it goes to the compost as withered stuff
export function scrapeOut(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (!o?.burnt) return fail('');
  const n = Math.max(1, Math.ceil(potCount(o) / 4)); if (!hasRoom(state.inventory, { kind: 'withered', qty: n })) return fail('No pocket free');
  addItem(state.inventory, { kind: 'withered', qty: n }); emptyPot(o);
  return { ok: true, msg: 'Scraped out: it will do for the compost', float: 'Scraped' };
}
// bedtime: you never leave a stove on overnight
export function bedtimeStoves(state) { let n = 0; for (const { t } of stoveTiles(state)) if (t.obj.heat) { t.obj.heat = 0; n++; } if (n) state.lineRev = (state.lineRev || 0) + 1; return n; }
// the colours a jar shows: the lead crop's, then the second's
export const potColour = (state, o) => potColours(state, o.pot)[0] || null;
// Build 579: what shows on a dish: up to three of what went in, each by its kind (the crop's family, or egg, meat,
// cream) and its own colour; the icons draw the toppings from it
export const topsOf = (state, pot) => leadOf(pot).slice(0, 3).map(it => { const g = spOf(state, it)?.genome || {}; return { f: it.meat ? 'meat' : it.egg ? 'egg' : it.milk || it.butter ? 'cream' : g.family || 'root', c: g.traits?.golden ? [45, 0.95, 0.5] : [g.hue1 ?? 0, g.sat1 ?? 0.6, g.light1 ?? 0.5] }; });
export function potColours(state, pot) { return leadOf(pot).slice(0, 2).map(it => { const g = spOf(state, it)?.genome || {}; return g.traits?.golden ? [45, 0.95, 0.5] : [g.hue1 ?? 0, g.sat1 ?? 0.6, g.light1 ?? 0.5]; }); }

// ---------- soup (Build 262) ----------
// Water in the pot makes it soup. Each pile softens as it simmers, by the heat and by how finely it is cut, and gives
// up its taste as it does: the soup tastes of what has given most. Chopped pieces are eaten, so raw is bad and so is
// mush (whole crops and fine-chopped ones melt in and never go to mush). The water boils off: richness is how much the
// crops have given for each cup, thin to thick. Run it nearly dry and it catches. Long and slow on low, rich, it is a
// broth and earns a little more; tender chunks earn a little too. Stale bread on top is croutons.
const SO = () => K().soup;
export const isSoup = o => o?.dish === 'soup';
export const SIZE_WORD = ['whole', 'in chunks', 'diced', 'chopped fine'];
export const givenOf = p => Math.min(1, p.soft || 0);
export function soupTaste(state, pot, sugar = 0, sugs = null) {
  const out = Object.fromEntries(TASTES.map(([k]) => [k, 0])); let w = 0, n = 0;
  for (const it of pot || []) { const t = tasteOf(spOf(state, it), state), k = it.qty * (0.2 + 0.8 * givenOf(it)); for (const [key] of TASTES) out[key] += t[key] * k; w += k; n += it.qty; }
  if (w) for (const [k] of TASTES) out[k] = r2(out[k] / w); if (n && sugar) { out.sweet = r2(out.sweet + sugar / n * K().sugar.sweet); if (sugs) out.heat = r2(out.heat + sugarHeat(state, sugs, sugar, n)); } return out;
}
export const richnessOf = o => r2((o?.pot || []).reduce((a, p) => a + p.qty * givenOf(p) * (isBones(p.meat) ? K().meat.stock : 1), 0) / Math.max(0.5, o?.water || 0));
// Build 607: marrow bones make a soup creamy: their share of the pot, weighted by `marrowCream`, counts as milk would
export const marrowCream = pot => { const n = potCount({ pot }); return n ? (pot || []).reduce((a, p) => a + (p.meat === 'beefbones' ? p.qty : 0), 0) / n * K().meat.marrowCream : 0; };
export function richWord(r) { const [lo, hi] = SO().rich; return r < lo * 0.6 ? 'watery' : r < lo ? 'thin' : r < SO().deepRich ? 'just right' : r <= hi ? 'rich' : r <= hi + 0.6 ? 'thick' : 'more stew than soup'; }
export function richScore(r) { const [lo, hi] = SO().rich; return r < lo ? Math.max(0.15, Math.pow(r / lo, 2.5)) : r > hi ? Math.max(0.3, 1 - 0.8 * (r - hi)) : 1; }
// a piece as you eat it: 1, less raw or gone to mush; and what it is called
export function pieceScore(p) { if (stirred(p)) return 1; if (p.meat) return meatScore(p); const s = p.soft || 0, z = sizeOf(p), m = SO().mush[z]; if (p.blend) return s < SO().raw ? Math.max(0.35, 0.35 + 0.65 * s / SO().raw) : 1; if (z === 3) return 1; if (s < SO().raw) return Math.max(0.35, 0.35 + 0.65 * s / SO().raw); return m && s > m ? Math.max(0.45, 1 - 0.5 * (s - m)) : 1; }
export function bitWord(p) { if (p.egg) return 'in silky ribbons'; if (p.milk) return 'stirred in'; if (p.meat) return meatWord(p); const s = p.soft || 0, z = sizeOf(p), m = SO().mush[z]; if (p.blend) return s < SO().raw ? 'gritty' : 'smooth'; if (z === 3) return s >= 1 ? 'melted in' : 'melting in'; return s < SO().raw * 0.5 ? 'raw' : s < SO().raw ? 'still firm' : m && s > m ? 'mush' : m && s > m * 0.85 ? 'nearly mush' : 'tender'; }
// Build 355: chicken cooks through or it is still pink (and nobody eats it); a breast left too long goes dry; legs forgive; bones only give
export const meatWord = p => { const s = p.soft || 0; return isBones(p.meat) ? (s < SO().raw ? 'giving its stock' : 'given its stock') : s < SO().raw * 0.5 ? 'raw' : s < SO().raw ? 'still pink' : p.meat === 'breast' && s > K().meat.dry ? 'dry and stringy' : p.meat === 'breast' && s > K().meat.dry * 0.85 ? 'drying out' : 'tender'; };
export const meatScore = p => { const s = p.soft || 0; return isBones(p.meat) ? 1 : s < SO().raw ? 0.1 : p.meat === 'breast' && s > K().meat.dry ? Math.max(0.4, 1 - 0.6 * (s - K().meat.dry)) : 1; };
export const mushOf = p => stirred(p) ? 0 : p.meat ? (p.meat === 'breast' ? K().meat.dry : 0) : SO().mush[sizeOf(p)];
export const pinkOf = list => (list || []).some(p => p.meat && !isBones(p.meat) && (p.soft || 0) < SO().raw);
const shareOf = (pot, f) => { const n = (pot || []).reduce((a, p) => a + p.qty, 0); return n ? pot.reduce((a, p) => a + (f(p) ? p.qty : 0), 0) / n : 0; };
// Build 265: what a soup aims at. Three styles, each an ideal taste (savoury is earthy and green together); a pot is judged
// by the one it comes nearest, and falls off gently either side of it. One crop alone is bland (depth, by how much of
// each is in it); beans, peas, potato and grain soak it up and give it body; fruit and flowers spoil it by how much is in.
export const SOUP_STYLES = {
  garden: { word: 'garden soup', ideal: { savoury: 0.75, sweet: 0.3, tart: 0.12, heat: 0.05, body: 0.35 }, tol: { savoury: 0.22, sweet: 0.16, tart: 0.1, heat: 0.15, body: 0.35 } },
  velvet: { word: 'smooth, sweet soup', ideal: { savoury: 0.55, sweet: 0.5, tart: 0.08, heat: 0.05, body: 0.55 }, tol: { savoury: 0.22, sweet: 0.14, tart: 0.1, heat: 0.15, body: 0.3 } },
  tangy: { word: 'bright, tangy soup', ideal: { savoury: 0.5, sweet: 0.42, tart: 0.35, heat: 0.05, body: 0.3 }, tol: { savoury: 0.22, sweet: 0.15, tart: 0.12, heat: 0.15, body: 0.35 } },
  // Build 272: a nutty soup, thick and warm: peanut, roots, tomato and chilli (a groundnut stew)
  nutty: { word: 'nutty soup', need: { nutty: 0.08 }, ideal: { savoury: 0.6, sweet: 0.3, tart: 0.12, heat: 0.15, body: 0.55, nutty: 0.2 }, tol: { savoury: 0.22, sweet: 0.15, tart: 0.1, heat: 0.12, body: 0.3, nutty: 0.08 } } };
for (const St of Object.values(SOUP_STYLES)) { St.ideal.nutty ??= 0; St.tol.nutty ??= 0.06; }   // a nut in any other soup is out of place
export const SOUP_TASTES = [['savoury', 'Savoury'], ['sweet', 'Sweet'], ['tart', 'Sharp'], ['heat', 'Heat'], ['body', 'Body'], ['nutty', 'Nutty']];
const SOUP_W = { savoury: 1.2, sweet: 0.9, tart: 0.6, heat: 0.5, body: 0.3, nutty: 0.8 };
// `smooth`: how much of it is blended; the smooth styles count for less while it is lumpy, so a chunky pot is judged as the garden soup it is
export function soupPeak(t, smooth = 1) {
  const tt = { ...t, savoury: t.earthy + t.green }; let best = null;
  for (const [style, St] of Object.entries(SOUP_STYLES)) { if (Object.entries(St.need || {}).some(([k, v]) => (tt[k] || 0) < v)) continue; let c = 0, w = 0; const per = {}; for (const [k] of SOUP_TASTES) { if (!counts(k, tt[k], St.ideal[k])) { per[k] = 1; continue; } const d = (tt[k] - St.ideal[k]) / St.tol[k]; per[k] = Math.exp(-0.5 * d * d); c += SOUP_W[k] * per[k]; w += SOUP_W[k]; } const fit = c / w * (style === 'garden' ? 1 : 1 - SO().lumpy * (1 - smooth)); if (!best || fit > best.fit) best = { ...(best || {}), style, peak: c / w, fit, per, tt }; if (!best.alt || c / w > best.altPeak) Object.assign(best, { alt: style, altPeak: c / w }); }
  return best;
}
// how well a crop soaks up a soup and gives it body: by hand for the basics, the parents' average for a bred one
const SOAK = { peanut: 0.8, hazelnut: 0.5, basil: 0.05, mint: 0.05, bean: 0.9, pea: 0.8, potato: 0.8, barley: 0.9, wheat: 0.7, corn: 0.6, pumpkin: 0.6, parsnip: 0.5, aubergine: 0.5, sunflower: 0.4, turnip: 0.4, carrot: 0.3, beetroot: 0.3, cabbage: 0.3, onion: 0.2, radish: 0.2, garlic: 0.1, tomato: 0.1 };
const SOAKS = new Map();
export function soakOf(state, sp, depth = 0) {
  if (sp?.meat) return MEAT[sp.meat].soak; if (sp?.milk) return MILK.soak; if (sp?.butter) return BUTTER.soak; if (sp?.egg) return EGG.soak;
  if (!sp) return 0.2; if (SOAKS.has(sp.id)) return SOAKS.get(sp.id); const key = Object.keys(WILD_NAMES).find(k => WILD_NAMES[k] === sp.name?.replace(/^Wild /, '').replace(/ \(sterile\)$/, '')) || sp.base;
  let v = key && key in WILD_NAMES ? SOAK[key] || 0 : null; if (v == null && sp.parents?.length && depth < 40) v = sp.parents.reduce((a, id) => a + soakOf(state, state.species[id], depth + 1), 0) / sp.parents.length;
  v = v ?? 0.2; SOAKS.set(sp.id, v); return v;
}
// how much a crop is fruit: sweet past 0.7, and not a root or a grain
export const fruitOf = (state, sp) => { const g = sp?.genome || {}; return g.family === 'root' || g.family === 'grain' ? 0 : Math.max(0, Math.min(1, (tasteOf(sp, state).sweet - 0.7) / 0.15)); };
export function soupPairs(t) {
  const out = [];
  if (t.earthy >= 0.35 && t.heat >= 0.08 && t.heat <= 0.4) out.push({ k: 'earthy-heat', good: 0.08, word: 'the warmth wakes the roots up' });
  if (t.tart >= 0.12 && t.sweet >= 0.25 && t.sweet <= 0.6) out.push({ k: 'tart-sweet', good: 0.05, word: 'a little sweet, a little sharp' });
  if (t.earthy >= 0.35 && t.green >= 0.2 && t.green <= 0.5) out.push({ k: 'earthy-green', good: 0.05, word: 'roots and greens: a garden in a bowl' });
  if (t.citrus >= 0.02 && t.citrus <= 0.1 && t.tropical < 0.05) out.push({ k: 'citrus', good: 0.04, word: 'a squeeze of citrus lifts it' });   // Build 271
  if (t.citrus > 0.16) out.push({ k: 'sour', good: -Math.min(0.4, (t.citrus - 0.16) * 2), word: 'sour as a lemon: far too much citrus' });
  if (t.tropical > 0.06) out.push({ k: 'tropical', good: -Math.min(0.4, (t.tropical - 0.06) * 2.5), word: 'it tastes like a fruit salad' });
  // Build 272: herbs: basil with tomato, mint with peas; a handful is plenty. Peanut and chilli
  if (t.herby >= 0.02 && t.herby <= 0.12 && t.tart >= 0.12 && t.floral >= 0.005) out.push({ k: 'basil-tomato', good: 0.05, word: 'basil and tomato, as it should be' });
  if (t.herby >= 0.02 && t.herby <= 0.12 && t.green >= 0.35 && t.floral < 0.005) out.push({ k: 'pea-mint', good: 0.05, word: 'peas and mint: fresh as spring' });
  if (t.herby > 0.15) out.push({ k: 'hedge', good: -Math.min(0.4, (t.herby - 0.15) * 2), word: 'like eating a hedge: far too many herbs' });
  if (t.nutty >= 0.1 && t.heat >= 0.08) out.push({ k: 'nut-heat', good: 0.05, word: 'peanut and chilli: a groundnut stew' });
  return out;
}
export function judgeSoup(state, o) {
  const SP = SO(), pot = o.pot || [], n = potCount(o), D = DISHES.soup, sugar = o.sugar || 0, t = soupTaste(state, pot, sugar, o.sugs), pairs = soupPairs(t), smooth = shareOf(pot, p => p.blend || stirred(p)) + 0.5 * shareOf(pot, p => !p.blend && !stirred(p) && sizeOf(p) === 3), P = soupPeak(t, smooth);   // Build 362: milk is smooth already
  // depth: how many crops it really is, by how much of each (one garlic in a pot of potatoes is still potato soup)
  const share = new Map(); for (const p of pot) share.set(kindKey(p), (share.get(kindKey(p)) || 0) + p.qty / Math.max(1, n)); const kinds = n ? 1 / [...share.values()].reduce((a, v) => a + v * v, 0) : 0, depth = SP.depth[0] + (1 - SP.depth[0]) * Math.min(1, Math.max(0, (kinds - 1) / (SP.depth[1] - 1)));
  const by = f => [...share].reduce((a, [id, v]) => a + v * f(id === 'chicken' ? MEAT_SP.breast : id === 'beef' ? MEAT_SP.mince : state.species[id]), 0), fruit = by(sp => fruitOf(state, sp)), flower = by(sp => tasteOf(sp, state).floral);
  if (fruit > SP.fruit[0]) pairs.push({ k: 'fruit', good: -Math.min(0.5, (fruit - SP.fruit[0]) * SP.fruit[1]), word: fruit > 0.2 ? 'sweet as a pudding: too much fruit for a soup' : 'a little fruity for a soup' });
  if (flower > SP.flower[0]) pairs.push({ k: 'floral', good: -Math.min(0.5, (flower - SP.flower[0]) * SP.flower[1]), word: flower > 0.12 ? 'it tastes of soap: far too many flowers' : 'a little too flowery' });
  if (t.green > 0.75) pairs.push({ k: 'green', good: -Math.min(0.35, (t.green - 0.75) * 2), word: 'it tastes of cut grass' });
  { const mk = share.get('milk') || 0, mw = marrowCream(pot), [lo, hi] = K().milk.creamy; if (mk > 0 && t.tart >= K().milk.curdle) pairs.unshift({ k: 'curdled', good: -0.35, word: 'the milk curdled: too sharp a soup for it' }); else if (mk > hi) pairs.push({ k: 'milky', good: -Math.min(0.3, (mk - hi) * 1.5), word: 'more milk than soup' }); else if (mk + mw >= lo) pairs.push({ k: 'creamy', good: 0.15, word: mk >= lo ? 'a splash of milk makes it creamy' : mk > 0 ? 'milk and marrow make it creamy' : 'the marrow makes it rich and creamy' }); }   // Build 362; 607: the marrow counts
  { const chk = share.get('chicken') || 0, bf = share.get('beef') || 0, ch = chk + bf, what = bf > chk ? 'beef' : 'chicken', [lo, hi] = K().meat.share; if (pinkOf(pot)) pairs.unshift({ k: 'pink', good: -K().meat.pink, word: `the ${what} is still pink: nobody can eat that` }); else if (ch > hi + 0.15) pairs.push({ k: 'meaty', good: -Math.min(0.3, (ch - hi - 0.15) * 1.5), word: `more ${what} than soup` }); else if (ch >= lo) pairs.push({ k: 'chicken', good: 0.15, word: `${what} in it: a proper ${what} soup` }); }   // Build 355; 607: beef counts with the chicken
  { const eg = share.get('egg') || 0, [lo, hi] = K().egg.soup; if (eg > hi) pairs.push({ k: 'eggy', good: -Math.min(0.3, (eg - hi) * 1.5), word: 'more egg than soup' }); else if (eg >= lo) pairs.push({ k: 'silky', good: K().egg.silky, word: 'egg stirred in: silky ribbons' }); }   // Build 811
  const lift = pairs.filter(p => p.good > 0).reduce((a, p) => a + p.good, 0) * SP.pairs, spoil = Math.min(0.5, -pairs.filter(p => p.good < 0).reduce((a, p) => a + p.good, 0));
  const balance = n ? Math.max(0, Math.min(1, P.peak * depth + lift - spoil)) : 0;
  const rich = richnessOf(o), rs = richScore(rich), texture = n ? pot.reduce((a, p) => a + pieceScore(p) * p.qty, 0) / n : 1, salt = saltScore(o.salt || 0, n), cook = cookScore(o.done || 0), craft = rs * texture * salt * cook;   // Build 266: times lumpy, below
  const stars = n ? pot.reduce((a, it) => a + (it.q || 0) * it.qty, 0) / n / 3 : 0, whole = shareOf(pot, p => !sizeOf(p) && !p.meat && !stirred(p));
  const deep = (o.slowShare || 0) * Math.min(1, (o.allMins || 0) / SP.deepMins) * (rich >= SP.deepRich ? 1 : 0.4);
  // hearty: what soaks it up, tender (whole and half-cooked count for less); too much is stodgy
  // Build 266: what is ready soaks it up (tender, melted or blended soft); the bonus for it is for the right form: chunks in a garden soup, smooth in the others, which are lumpy unblended
  const ready = p => ['tender', 'melted in', 'melting in', 'smooth'].includes(bitWord(p)), soak = n ? pot.reduce((a, p) => a + soakOf(state, spOf(state, p)) * p.qty * (ready(p) ? 1 : 0.4), 0) / n : 0, [s0, s1, s2] = SP.soak, body = Math.min(1, Math.max(0, (soak - s0) / (s1 - s0))) * (soak > s2 ? Math.max(0, 1 - (soak - s2) * 2.5) : 1);
  const chunks = shareOf(pot, p => !p.blend && !stirred(p) && sizeOf(p) !== 3), hearty = body * (P.style === 'garden' ? chunks : smooth), lumpy = P.style === 'garden' ? 1 : 1 - SP.lumpy * (1 - smooth);
  const score = n ? Math.min(1, balance * (0.45 + 0.47 * craft * lumpy) + 0.1 * stars + sugarLift(o.sugs, sugar, n) + (SP.deep * deep + SP.hearty * hearty) * balance) : 0, grade = gradeFor(score, stars), cutting = cutShare(pot), jars = Math.floor(n / D.perJar);
  const croutons = jars ? Math.min(1, (o.croutons || 0) * SP.crouton.tubs / jars) : 0, mult = r2(SP.mults[grade] + (grade ? K().chop.mult * cutting + SP.crouton.mult * croutons : 0));
  const price = it => pilePrice(state, it), sw = Math.min(o.salt || 0, usualSalt(o)) * K().salt.worth;   // salt past the usual adds nothing
  const raw = r2(pot.reduce((a, it) => a + price(it) * it.qty, 0) + sw + sugarRaw(state, o.sugs, sugar)), total = r2(pot.reduce((a, it) => a + cookedWorth(price(it), mult) * it.qty, 0) + sw * mult + sugarCooked(state, o.sugs, sugar, mult)), each = jars ? r2(total / jars) : 0;
  const J = { dish: 'soup', sug: sugarLead(o.sugs, sugar), salty: saltyOf(o.salt || 0, n), taste: t, savoury: P.tt.savoury, style: P.style, alt: P.alt, altPeak: P.altPeak, peak: P.peak, per: P.per, depth, kinds, fruit, flower, soak, pairs, balance, rich, richScore: rs, texture, salt, cook, craft, stars, whole, deep, hearty, body, smooth, lumpy, blended: pot.some(p => p.blend), croutons, cutting, sugar, score, grade, mult, raw, total, jars, each, n };
  J.name = soupName(state, pot, t, whole, smooth); J.note = soupNote(state, o, J) + excellentNote(J); return J;
}
export function soupName(state, pot, t, whole, smooth = 0) {
  const n = potCount({ pot }), cream = n && (pot || []).reduce((a, p) => a + (p.milk ? p.qty : 0), 0) / n + marrowCream(pot) >= K().milk.creamy[0], lead = leadKinds((pot || []).filter(p => !stirred(p))), egg = n && (pot || []).reduce((a, p) => a + (p.egg ? p.qty : 0), 0) / n >= K().egg.soup[0];   // Build 362: milk names it a cream soup, not a milk one (811: and egg an egg drop soup)
  if (!lead.length) return egg ? 'Egg Drop Soup' : 'Empty pot';
  const word = lead.some(it => spOf(state, it)?.genome.traits?.golden) ? 'Golden ' : lead.some(it => spOf(state, it)?.genome.traits?.glowing) ? 'Glowing ' : t.heat >= 0.15 ? (t.heat >= 0.4 ? 'Fiery ' : 'Spiced ') : '';
  const what = leadWords(state, lead, 0.2);
  return cream ? `${word}Cream of ${what} Soup` : `${word}${smooth >= 0.5 ? 'Smooth ' : ''}${what} ${egg ? 'Egg Drop Soup' : whole >= 0.5 && smooth < 0.5 ? 'Broth' : 'Soup'}`;
}
export function soupNote(state, o, J) {
  if (!potCount(o)) return 'Nothing in the pot yet.'; if ((o.done || 0) >= 100) return 'Burnt black. Only the compost will want it.';
  const St = SOUP_STYLES[J.style], bad = J.pairs.find(p => p.good < 0), good = J.pairs.find(p => p.good > 0);
  let s = J.balance >= 0.95 ? `Spot on for a ${St.word}` : J.balance >= 0.82 ? `A good ${St.word}` : J.balance >= 0.65 ? `A plain ${St.word}` : 'Not much of a soup';
  const miss = SOUP_TASTES.map(([k]) => k).filter(k => J.per[k] < 0.8).sort((a, b) => J.per[a] - J.per[b])[0], hi = miss && (k => (k === 'savoury' ? J.savoury : J.taste[k]) > St.ideal[k])(miss);
  if (miss) s += ': ' + ({ savoury: hi ? 'all roots and greens, nothing to lift it' : 'it wants more from the field and the garden', sweet: hi ? 'too sweet' : 'it wants a little sweetness, an onion or a carrot', tart: hi ? 'sour' : 'flat: it wants something sharp, a tomato', heat: hi ? 'it burns' : 'it wants a little warmth', body: hi ? 'heavy' : 'thin-bodied', nutty: hi ? 'too much nut: it eats like peanut butter' : 'it wants more of the nuts' })[miss];
  if (J.depth < 0.9) s += '. Bland on its own: it wants other crops with it';
  if (bad) s += `. ${bad.word[0].toUpperCase() + bad.word.slice(1)}`; else if (good) s += `. ${good.word[0].toUpperCase() + good.word.slice(1)}`;
  if (J.soak < SO().soak[0] + 0.05) s += '. Nothing in it to soak it up: beans, peas, potato or grain'; else if (J.soak > SO().soak[2] + 0.1) s += '. Stodgy: too much starch';
  if (J.lumpy < 0.97) s += `. Lumpy: a ${St.word} wants blending`; else if (J.alt !== J.style && J.altPeak > J.peak + 0.03) s += `. Blended smooth, it would make a better ${SOUP_STYLES[J.alt].word}`; else if (J.style === 'garden' && J.smooth > 0.5) s += '. Blended: no chunks to bite on';
  if (!started(o)) return `${s}. ${o.water ? 'Set a heat to simmer it.' : 'Add water to make it soup.'}`.replace(/\.\./g, '.');
  const w = richWord(J.rich); s += w === 'watery' ? '. Watery' : w === 'thin' ? '. Thin: simmer it down' : w === 'rich' ? '. Rich' : w === 'thick' ? '. Thick: a little water' : w === 'more stew than soup' ? '. More stew than soup: add water' : '';
  const dry = (o.pot || []).some(p => bitWord(p) === 'dry and stringy'), raw = (o.pot || []).some(p => !p.meat && bitWord(p) === 'raw' && sizeOf(p) !== 3), gritty = (o.pot || []).some(p => bitWord(p) === 'gritty'), mush = (o.pot || []).some(p => bitWord(p) === 'mush'); s += pinkOf(o.pot) ? '' : gritty ? '. Gritty: it was blended before it was soft' : dry ? '. The chicken breast has gone dry and stringy' : raw ? '. Some of it is still raw' : mush ? '. The pieces have gone to mush' : '';
  if (!o.salt) s += '. It wants salt'; if ((o.done || 0) > K().window[1]) s += '. It is catching on the bottom: add water!';
  return (s + '.').replace(/\.\./g, '.');
}
// a minute's simmer: every pile softens, the water boils off, and nearly dry it catches
export function soupTick(o, H, dt) {
  const S0 = SO(), n = potCount(o); for (const p of o.pot || []) p.soft = Math.round(((p.soft || 0) + H.rate * S0.soften * S0.speed[p.meat ? 1 : sizeOf(p)] * (p.meat ? K().meat.soften[p.meat] : 1) * dt) * 1000) / 1000;
  o.water = Math.max(0, Math.round(((o.water || 0) - S0.boil[o.heat] * dt) * 1000) / 1000); if (n && o.water / n < S0.dry) o.done = Math.min(100, (o.done || 0) + H.rate * 1.5 * dt);
}
export const soupBlock = state => rungBlock(state, 'tubs');
const stoveAt = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; return o?.kind === 'stove' ? o : null; };
// a pour of the can (a few cups): into a pot of crops it makes soup; into soup on the heat it tops it up
export function addWater(state, x, y, n = 1) {
  const o = stoveAt(state, x, y); if (!o) return fail(''); if (o.ready || o.burnt) return fail(o.burnt ? 'Scrape the burnt pot out first' : 'Ladle out what is in the pot first');
  const b = soupBlock(state); if (b) return fail(`Soup isn't open yet: ${b.replace(/^Needs /, 'it needs ')}`); if (!potCount(o)) return fail('Crops in the pot first');
  if (o.dish !== 'soup' && started(o)) return fail('It is jam on the boil: no water in it now');
  const P = SO().pour, room = Math.ceil((SO().water - (o.water || 0)) / P - 0.01); if (room <= 0) return fail(`The pot holds ${SO().water} cups`); if (!(state.can?.water >= 1)) return fail('The can is empty. Fill it at the well.');
  const k = Math.min(n, room, Math.floor(state.can.water)), cups = Math.min(k * P, SO().water - (o.water || 0)); state.can.water -= k; o.water = r2((o.water || 0) + cups); o.waterIn = r2((o.waterIn || 0) + cups); o.dish = 'soup'; if (o.water / potCount(o) >= SO().dry && (o.done || 0) > 0 && !(o.done > K().window[1])) o.done = 0;
  return { ok: true, msg: '', float: `+${Math.round(cups)} cups` };
}
export function takeWater(state, x, y, n = 1) {
  const o = stoveAt(state, x, y); if (!o?.water) return fail(''); if (started(o)) return fail('It is simmering: let it boil down instead');
  const P = SO().pour, k = Math.min(n * P, o.water); o.water = r2(o.water - k); o.waterIn = Math.max(0, r2((o.waterIn || 0) - k)); if (state.can) state.can.water = Math.min(state.can.capacity || 0, (state.can.water || 0) + Math.floor(k / P)); if (o.water <= 0) { delete o.dish; delete o.water; delete o.waterIn; } return { ok: true, msg: '' };
}
// the usual: about a cup for each crop, in pours
export const usualPours = o => Math.max(1, Math.round(potCount(o) / SO().pour));
export function addSalt(state, x, y, n = 1) {
  const o = stoveAt(state, x, y); if (!o) return fail(''); if (o.ready || o.burnt) return fail('Not now'); if (o.dish !== 'soup') return fail('Salt is for soup: add water first');
  let k = 0; for (; k < n; k++) { let got = false; for (const inv of invs(state)) { const i = inv.slots.findIndex(it => it?.kind === 'salt'); if (i >= 0) { removeFromSlot(inv, i, 1); got = true; break; } } if (!got) break; }
  if (!k) return fail('No salt: order some at the Kitchen supplies sign'); o.salt = (o.salt || 0) + k; return { ok: true, msg: '', float: `+${k} salt` };
}
export function takeSalt(state, x, y, n = 1) {
  const o = stoveAt(state, x, y); if (!o?.salt) return fail(''); if (started(o)) return fail('It is in the soup now');
  const k = Math.min(n, o.salt), left = addItem(state.inventory, { kind: 'salt', qty: k }); if (left === k) return fail('No pocket free'); o.salt -= k - left; return { ok: true, msg: '' };
}
export const usualSalt = o => Math.max(1, Math.round(potCount(o) / 4));
// croutons: day-old slices (stale, not mouldy) on top, one for every two tubs
export const croutonsWanted = o => Math.ceil(Math.floor(potCount(o) / DISHES.soup.perJar) / SO().crouton.tubs);
export const croutonOk = (it, now) => it?.kind === 'slice' && freshness(it, now) < 1 && freshness(it, now) > 0;
export function addCroutons(state, x, y, slotIndex) {
  const o = stoveAt(state, x, y), it = state.inventory.slots[slotIndex]; if (!o) return fail(''); if (o.burnt) return fail('Scrape the burnt pot out first'); if (o.dish !== 'soup') return fail('Croutons go on soup');
  if (it?.kind !== 'slice' || it.dish === 'cheese') return fail('Slices of bread make croutons: cut some on the board'); if (isSpoiled(it, state.minutes)) return fail('It has gone mouldy: that is for the compost');
  if (!croutonOk(it, state.minutes)) return fail('Too fresh: day-old bread makes croutons, fresh is for eating');
  const want = (o.ready ? Math.ceil(o.ready.jars / SO().crouton.tubs) : croutonsWanted(o)) - (o.croutons || 0); if (want <= 0) return fail('It has all the croutons it wants');
  const k = Math.min(want, it.qty); removeFromSlot(state.inventory, slotIndex, k); o.croutons = (o.croutons || 0) + k;
  if (o.ready) { const J = judgeSoup(state, o); o.ready.each = J.each; o.ready.raw = J.jars ? r2(J.raw / J.jars) : 0; o.ready.name = J.name; }
  return { ok: true, msg: '', float: `+${k} croutons` };
}
// Build 266: the stick blender, from your pockets or the porch chest: everything in the pot goes smooth (gritty if it wasn't soft yet)
export const hasBlender = state => invs(state).some(inv => inv.slots.some(it => it?.kind === 'blender'));
export function blendPot(state, x, y) {
  const o = stoveAt(state, x, y); if (!o || o.dish !== 'soup') return fail('Only soup gets blended'); if (o.ready || o.burnt) return fail(o.burnt ? 'Burnt: scrape it out' : 'Blend it before it comes off the heat');
  if (!started(o)) return fail('Simmer it soft first'); if (!hasBlender(state)) return fail('No stick blender: order one at the Kitchen supplies sign'); if (o.pot.every(p => p.blend)) return fail('It is smooth already');
  for (const p of o.pot) p.blend = 1; return { ok: true, msg: o.pot.some(p => (p.soft || 0) < SO().raw) ? 'Blended, but some of it was still hard: gritty' : '', float: 'Blended' };
}
export const stoveTakes = it => potIng(it) || it?.tool === 'can' || it?.kind === 'salt' || it?.kind === 'slice';
// soup shows the lead crop's colour, paler and cloudier
export const soupColours = (state, pot) => potColours(state, pot).map(([h, s, l]) => [h, r2(s * 0.7), r2(Math.min(0.7, l * 0.8 + 0.12))]);

// ---------- the dispatch crate and the grocer's van ----------
export const dispatchTiles = state => objTiles(state, 'dispatch');
export const dispatchCount = o => (o?.items || []).reduce((a, it) => a + it.qty, 0);
export function putInDispatch(state, x, y, slotIndex, n = Infinity) {
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'dispatch') return fail('');
  if (it?.kind !== 'dish') return fail('Only jars and bags under your label go in for the van');
  if (isSpoiled(it, state.minutes)) return fail('It has gone mouldy: the grocer won\'t have it'); if (isPoor(it)) return fail('Poor: the grocer won\'t have it. Eat it, or compost it');
  const room = K().dispatch.holds - dispatchCount(o); if (room <= 0) return fail('The dispatch crate is full');
  const take = Math.min(n, it.qty, room); o.items = o.items || []; const key = dishKey(it), have = o.items.find(d => dishKey(d) === key);
  if (have) { have.qty += take; if (it.fz) have.fz = Math.max(have.fz || 0, it.fz); } else o.items.push({ ...it, qty: take }); removeFromSlot(state.inventory, slotIndex, take);
  return { ok: true, msg: isFrozen(it, state.minutes) ? 'Frozen: the van takes it once it has thawed' : '', float: `+${take} for the van` };
}
export function takeFromDispatch(state, x, y, i) {
  const o = tileAt(state.world, x, y)?.obj, d = o?.items?.[i]; if (!d) return fail('');
  const left = addItem(state.inventory, { ...d }); if (left === d.qty) return fail('No pocket free'); if (left) d.qty = left; else o.items.splice(i, 1); return { ok: true, msg: '' };
}
export const dishKey = it => `${it.name}:${it.grade}:${it.each}${madeKey(it)}`;
// Build 275: the van is in van.js now: food goes out in delivery crates on the van, which has crate slots like the truck

// ---------- the sugar works (Build 245) ----------
// Root crops in (sweet ones best), sugar out: each crop gives sugar by its sugar gene, so a sweeter-bred beet makes more.
// It works while it has power, a few crops an hour; loaded by hand or off a belt that ends at it. Sugar is a pantry
// ingredient that remembers its root (Build 796, sugar.js): a spoon is worth its share of that root's price.
export const sugarWorksTiles = state => objTiles(state, 'sugarworks');
export const sugarYield = sp => Math.max(1, Math.round((sp?.genome.sugar ?? 0.4) * K().sugarworks.perSugar));
export const sugarTakes = sp => sp?.genome.family === 'root';
export const heldOf = o => (o?.held || []).reduce((a, it) => a + it.qty, 0);
export function loadSugarWorks(state, x, y, slotIndex, n = Infinity) {
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'sugarworks') return fail('');
  if (it?.kind !== 'crop' || !sugarTakes(spOf(state, it))) return fail('It takes root crops: the sweeter, the more sugar');
  const room = K().sugarworks.holds - heldOf(o); if (room <= 0) return fail('It is full');
  const take = Math.min(n, it.qty, room); o.held = o.held || []; const have = o.held.find(h => h.species === it.species && (h.q || 0) === (it.q || 0)); if (have) have.qty += take; else o.held.push({ species: it.species, q: it.q || 0, qty: take });
  removeFromSlot(state.inventory, slotIndex, take); return { ok: true, msg: '', float: `+${take}` };
}
// off a belt: the root crops it has room for; anything else waits on the belt
export function sugarWorksTake(state, o, load) {
  let moved = 0; o.held = o.held || [];
  for (let i = 0; i < load.length; i++) { const it = load[i]; if (it.product || !sugarTakes(spOf(state, it))) continue; const room = K().sugarworks.holds - heldOf(o); if (room <= 0) break;
    const take = Math.min(room, it.qty), have = o.held.find(h => h.species === it.species && (h.q || 0) === (it.q || 0)); if (have) have.qty += take; else o.held.push({ species: it.species, q: it.q || 0, qty: take }); it.qty -= take; moved += take; if (!it.qty) { load.splice(i, 1); i--; } }
  return moved;
}
export function sugarTick(state, dtMinutes) {
  const SW = K().sugarworks;
  for (const { x, y, t } of sugarWorksTiles(state)) {
    const o = t.obj; if (o.off || !heldOf(o) || (o.made || 0) >= SW.out || !machinePowered(state, x, y)) continue;
    o.prog = (o.prog || 0) + SW.perHour * dtMinutes / 60;
    while (o.prog >= 1 && heldOf(o) && (o.made || 0) < SW.out) { o.prog -= 1; const h = o.held[0]; { const k = sugarYield(state.species[h.species]); o.made = (o.made || 0) + k; sugAdd(o, 'madeSugs', h, k); } h.qty--; if (!h.qty) o.held.shift(); }
    if (!heldOf(o)) o.prog = 0;
  }
}
export function takeMadeSugar(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'sugarworks' || !o.made) return fail('No sugar made yet');
  const got = giveSugar(state, o, 'made', 'madeSugs'); if (!got) return fail('No pocket free'); return { ok: true, msg: '', float: `+${got} sugar` };
}

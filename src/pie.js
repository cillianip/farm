// Pie (Build 294): the fourth dish. Pastry is mixed in the bowl (flour, water and salt, no yeast) and shaped onto a tray;
// on the cutting board it is filled and closed with a lid; the oven bakes it; it is boxed for the van.
// What makes a pie its own dish is how wet the filling is. A juicy filling wants a lid that lets the steam out (vented,
// or a lattice), a dry one a closed lid that keeps it in; jam (set already) suits an open tart. Very wet fillings soak the
// pastry from under (a soggy bottom) whatever the lid: mix in a drier crop, or use jam. The taste is judged against the
// pie it is nearest: a fruit pie, a savoury pie or a harvest pie (pumpkin and the sweet roots).
// A pie is the most steps of the four dishes, so each grade pays the most; what goes in still counts only once.
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { addItem, removeFromSlot, hasRoom } from './items.js';
import { salePrice } from './economy.js';
import { isFrozen, isSpoiled } from './cold.js';
import { gradeFor, excellentNote } from './kitchen.js';
import { sugAdd, sugarHeat, sugarLift, sugarRaw, sugarCooked, sugarLead, giveSugar } from './sugar.js';   /* 796 */
import { TASTES, tasteOf, textureOf, GRADES, gradeOfScore, labelOf, ensureKitchen, noteBatch, pruneBook, cookedWorth, gainOn, addPile, isIngredient, ingPile, ingItem, leadKinds, leadWords, andList, counts, potColours, biteOf, partsOf, spOf, kindKey, pilePrice, meatRefusal, hasMeat } from './kitchen.js';
import { judgeBread, bakeScore, breadColours, mixTint, BREADS } from './bakery.js';
import { dayOf } from './sim.js';
import { WILD_NAMES } from './genetics.js';

const K = () => CONFIG.kitchen, P = () => CONFIG.kitchen.pie;
const fail = msg => ({ ok: false, msg });
const r2 = v => Math.round(v * 100) / 100;
const sum = list => (list || []).reduce((a, it) => a + it.qty, 0);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// the lids, from the most closed to the most open: how much steam each lets out
export const LIDS = {
  closed: { name: 'Closed', word: 'Pie', vent: 0, says: 'A whole lid with a slit for the steam: bakes slowest' },
  vented: { name: 'Vented', word: 'Pie', vent: 0.4, says: 'A lid cut with vents, the filling peeping through: bakes a little quicker' },
  lattice: { name: 'Lattice', word: 'Lattice Pie', vent: 0.75, says: 'Woven strips over the filling: bakes quicker still' },
  open: { name: 'Open', word: 'Tart', vent: 1, says: 'No lid, the filling shining: a tart, bakes quickest' },
};
export const LID_ORDER = ['closed', 'vented', 'lattice', 'open'];
// Build 299: the lid is yours: it changes the look and the name, and how fast the pie bakes (a closed lid keeps the steam
// in and bakes slowest, an open tart quickest), never the grade
export const lidBake = lid => CONFIG.kitchen.pie.lidBake[lid] ?? 1;
// what each pie aims at: a fruit pie (sweet and sharp), a savoury pie (the field: earthy, green, a little sweet) and a
// harvest pie (pumpkin, the sweet roots: sweet and earthy). Each taste falls off gently from its ideal
export const PIE_STYLES = {
  fruit: { word: 'fruit pie', ideal: { sweet: 0.9, tart: 0.32, earthy: 0, green: 0, heat: 0, floral: 0.03, tropical: 0, citrus: 0, herby: 0, nutty: 0 }, tol: { sweet: 0.2, tart: 0.15, earthy: 0.1, green: 0.08, heat: 0.06, floral: 0.08, tropical: 0.15, citrus: 0.1, herby: 0.06, nutty: 0.08 } },
  savoury: { word: 'savoury pie', ideal: { sweet: 0.32, tart: 0.08, earthy: 0.58, green: 0.26, heat: 0.04, floral: 0, tropical: 0, citrus: 0, herby: 0.04, nutty: 0 }, tol: { sweet: 0.16, tart: 0.1, earthy: 0.18, green: 0.14, heat: 0.08, floral: 0.04, tropical: 0.05, citrus: 0.06, herby: 0.06, nutty: 0.08 } },
  spiced: { word: 'spiced pie', ideal: { sweet: 0.36, tart: 0.1, earthy: 0.5, green: 0.24, heat: 0.22, floral: 0, tropical: 0, citrus: 0, herby: 0.03, nutty: 0 }, tol: { sweet: 0.16, tart: 0.1, earthy: 0.18, green: 0.14, heat: 0.08, floral: 0.04, tropical: 0.06, citrus: 0.08, herby: 0.06, nutty: 0.08 } },   // Build 295: heat on purpose: chilli with the field
  harvest: { word: 'harvest pie', ideal: { sweet: 0.8, tart: 0.03, earthy: 0.33, green: 0.03, heat: 0.03, floral: 0, tropical: 0, citrus: 0, herby: 0, nutty: 0.04 }, tol: { sweet: 0.13, tart: 0.07, earthy: 0.12, green: 0.05, heat: 0.06, floral: 0.04, tropical: 0.04, citrus: 0.05, herby: 0.04, nutty: 0.08 } },   // Build 297: a sweet pumpkin pie: pumpkin, sugar, a little spice
};
export const PIE_TASTES = [['sweet', 'Sweet'], ['tart', 'Sharp'], ['earthy', 'Earthy'], ['green', 'Green'], ['heat', 'Heat'], ['floral', 'Floral'], ['tropical', 'Tropical'], ['citrus', 'Citrus'], ['herby', 'Herby'], ['nutty', 'Nutty']];
const PIE_W = { sweet: 1.2, tart: 0.8, earthy: 1, green: 1, heat: 0.6, floral: 0.5, tropical: 0.6, citrus: 0.6, herby: 0.6, nutty: 0.6 };
export function piePeak(t) {
  let best = null; for (const [style, St] of Object.entries(PIE_STYLES)) { let c = 0, w = 0; const per = {}; for (const [k] of PIE_TASTES) { if (!counts(k, t[k], St.ideal[k])) { per[k] = 1; continue; } const d = (t[k] - St.ideal[k]) / St.tol[k]; per[k] = Math.exp(-0.5 * d * d); c += PIE_W[k] * per[k]; w += PIE_W[k]; } if (!best || c / w > best.peak) best = { style, peak: c / w, per, ideal: St.ideal }; }
  return best;
}
// a jar of jam in a pie: a set fruit filling, sweet and sharp
const JAM_TASTE = { sweet: 0.95, tart: 0.4, earthy: 0, green: 0, heat: 0, floral: 0.03, body: 0.3, tropical: 0, citrus: 0, herby: 0, nutty: 0 };
// what the filling is like: its taste, how wet, how much jam in it, how many pies' worth
// Build 295: which basic a crop is (a bred one, its first parent's, all the way down), for the few with a rule of their own
const keyOf = (state, sp, depth = 0) => { if (!sp) return null; const k = Object.keys(WILD_NAMES).find(k => WILD_NAMES[k] === sp.name?.replace(/^Wild /, '').replace(/ \(sterile\)$/, '')) || sp.base; return k || (sp.parents?.length && depth < 40 ? keyOf(state, state.species[sp.parents[0]], depth + 1) : null); };
export function fillingOf(state, pie) {
  const fill = pie?.fill || [], jam = pie?.jam || [], t = Object.fromEntries(TASTES.map(([k]) => [k, 0])); let n = 0, wet = 0, grain = 0, garlic = 0, watery = 0, sharp = 0, veg = 0;
  for (const p of fill) { const sp = spOf(state, p), v = tasteOf(sp, state), tx = textureOf(state, sp), w = tx[1] - (p.cut ? P().cutDrier : 0); for (const [k] of TASTES) t[k] += v[k] * p.qty; wet += w * p.qty; n += p.qty;
    if (sp?.genome.family === 'grain' && tx[1] < 0.3) grain += p.qty; if (keyOf(state, sp) === 'garlic') garlic += p.qty; if (w >= P().watery) watery += p.qty; if (v.tart >= P().sharp || (v.sweet >= P().dessert && v.earthy <= 0.05)) sharp += p.qty; if (v.green >= P().vegGreen || v.earthy >= P().vegEarthy) veg += p.qty; }   // Build 297: dessert fruit too: melon, the berries, pineapple   // Build 295: raw wheat and barley; garlic; the watery crops
  const jn = sum(jam) * P().jarUnits; for (const [k] of TASTES) t[k] += JAM_TASTE[k] * jn; wet += P().jamWet * jn; n += jn;
  if (n) { for (const [k] of TASTES) t[k] = r2(t[k] / n); wet = r2(wet / n); if (pie.sugar) { const k = pie.sugar / n * K().sugar.sweet; t.sweet = r2(t.sweet + k); t.heat = r2(t.heat + sugarHeat(state, pie.sugs, pie.sugar, n)); t.tart = r2(Math.max(0, t.tart - k * P().soften)); } }   // Build 295: spoons of sugar sweeten it, as in jam, and soften its sharpness
  return { t, wet, units: n, jamShare: n ? jn / n : 0, grain: n ? grain / n : 0, garlic: n ? garlic / n : 0, watery: n ? watery / n : 0, sharp: n ? sharp / n : 0, veg: n ? veg / n : 0, sugar: pie?.sugar || 0 };
}
export const wetWord = w => w < P().bands[0] - 0.12 ? 'dry' : w < P().bands[0] ? 'firm' : w < P().bands[1] ? 'juicy' : w < P().soggy ? 'very juicy' : 'watery';

// ---------- on the board ----------
const hueOf = (state, pie) => (pie.fill || []).length ? potColours(state, pie.fill)[0] : pie.jam?.[0]?.colours?.[0] || null;   // the filling's colour, kept on it for its pictures
const boardAt = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; return o?.kind === 'cutboard' ? o : null; };
export const isPastry = it => it?.kind === 'tray' && it.dough?.shape === 'pastry' && !it.dough.pie;
export const isPieTray = it => it?.kind === 'tray' && !!it.dough?.pie;
export const piesOf = d => Math.floor(sum(d?.flour) / K().bowl.perBag);
export const fillWanted = d => piesOf(d) * P().fill;
// a tray of pastry onto the board to fill (or a closed pie back, to change it)
export function pastryOnBoard(state, x, y, slotIndex) {
  const o = boardAt(state, x, y), it = state.inventory.slots[slotIndex]; if (!o) return fail(''); if (o.bread || o.chop || o.pie) return fail('There is something on it already');
  if (!isPastry(it) && !isPieTray(it)) return fail('A tray of pastry from the mixing bowl'); if (isFrozen(it, state.minutes)) return fail('Frozen hard: let it thaw');
  const { pie, ...dough } = it.dough; o.pie = { dough, fill: pie?.fill || [], jam: pie?.jam || [], sugar: pie?.sugar || 0, ...(pie?.sugs ? { sugs: pie.sugs } : {}), lid: pie?.lid || null, hue: pie?.hue || null, tint: it.tint || null }; removeFromSlot(state.inventory, slotIndex, 1);
  return { ok: true, msg: piesOf(dough) ? '' : 'Too little pastry for a pie', float: 'On the board' };
}
// the filling, from your pockets: crops whole or chopped, or jars of jam
export function fillPie(state, x, y, slotIndex, n = 1) {
  const o = boardAt(state, x, y), pie = o?.pie, it = state.inventory.slots[slotIndex]; if (!pie) return fail('Pastry on the board first');
  const room = fillWanted(pie.dough) - fillingOf(state, pie).units; if (room <= 0) return fail('It is full: put a lid on it');
  if (it?.kind === 'dish' && it.dish === 'jam') { if (room < P().jarUnits) return fail('No room for a jar\'s worth'); const { qty, ...jar } = it, h = pie.jam.find(j => j.name === jar.name && j.grade === jar.grade && j.each === jar.each); if (h) h.qty++; else pie.jam.push({ ...jar, qty: 1 }); removeFromSlot(state.inventory, slotIndex, 1); addItem(state.inventory, { kind: 'jar', qty: 1 }); pie.hue = hueOf(state, pie); return { ok: true, msg: '', float: '+jam' }; }   // the empty jar back
  if (it?.kind === 'sugar') { if ((pie.sugar || 0) >= P().sugarMax) return fail('Plenty of sugar in it'); const k = Math.min(n, it.qty, P().sugarMax - (pie.sugar || 0)); pie.sugar = (pie.sugar || 0) + k; sugAdd(pie, 'sugs', it, k); removeFromSlot(state.inventory, slotIndex, k); return { ok: true, msg: '', float: `+${k} sugar` }; }   // Build 295
  { const no = it?.kind === 'egg' ? 'Eggs go in the pastry, not the filling' : it?.kind === 'milk' ? 'Milk goes in soup and bread' : meatRefusal(it, false); if (no) return fail(no); } if (!isIngredient(it)) return fail('Crops, chopped crops, chicken, a jar of jam or sugar'); if (isSpoiled(it, state.minutes)) return fail('It has gone off: that is for the compost');
  const k = Math.min(n, it.qty, room); addPile(pie.fill, ingPile(it, k), state.minutes); removeFromSlot(state.inventory, slotIndex, k); pie.hue = hueOf(state, pie); return { ok: true, msg: '', float: `+${k}` };
}
// a pile of the filling back to your pockets (jam comes back as a jar again only if you have an empty one)
export function unfillPie(state, x, y, part, i) {
  const pie = boardAt(state, x, y)?.pie; if (part === 'sugar') { if (!pie?.sugar) return fail(''); return giveSugar(state, pie, 'sugar', 'sugs', 1) ? { ok: true, msg: '' } : fail('No pocket free'); }   // Build 295
  const p = pie?.[part]?.[i]; if (!p || !['fill', 'jam'].includes(part)) return fail('');
  if (part === 'jam') { if (!state.inventory.slots.some(s => s?.kind === 'jar')) return fail('An empty jar to put it back in'); const { qty, ...jar } = p; if (addItem(state.inventory, { ...jar, qty: 1 })) return fail('No pocket free'); const j = state.inventory.slots.findIndex(s => s?.kind === 'jar'); removeFromSlot(state.inventory, j, 1); if (!--p.qty) pie.jam.splice(i, 1); pie.hue = hueOf(state, pie); return { ok: true, msg: '' }; }
  const left = addItem(state.inventory, ingItem(state, p)); if (left === p.qty) return fail('No pocket free'); if (left) p.qty = left; else pie.fill.splice(i, 1); pie.hue = hueOf(state, pie); return { ok: true, msg: '' };
}
export function setLid(state, x, y, lid) { const pie = boardAt(state, x, y)?.pie; if (!pie || !LIDS[lid]) return fail(''); if (!fillingOf(state, pie).units) return fail('Fill it first'); pie.lid = lid; return { ok: true, msg: '' }; }
// closed and onto its tray, ready for the oven
export function closePie(state, x, y) {
  const o = boardAt(state, x, y), pie = o?.pie; if (!pie) return fail(''); if (!piesOf(pie.dough)) return fail('Too little pastry for a pie');
  const F = fillingOf(state, pie); if (!F.units) return fail('Fill it first'); if (!pie.lid) return fail('Pick a lid');
  const d = { ...pie.dough, pie: { fill: pie.fill, jam: pie.jam, sugar: pie.sugar || 0, ...(pie.sugs ? { sugs: pie.sugs } : {}), lid: pie.lid, hue: hueOf(state, pie) } }, J = judgePie(state, d);
  if (!hasRoom(state.inventory, { kind: 'tray', qty: 1 })) return fail('No pocket free for the tray'); addItem(state.inventory, { kind: 'tray', name: J.name, dough: d, tint: mixTint(state, d.flour), qty: 1 }); o.pie = null;
  return { ok: true, msg: `${J.pies} ${J.pies === 1 ? 'pie' : 'pies'} on the tray: into the oven with ${J.pies === 1 ? 'it' : 'them'}`, float: 'Into the oven' };
}
// back off the board as it is: filled or not, onto its tray
export function pieOff(state, x, y) {
  const o = boardAt(state, x, y), pie = o?.pie; if (!pie) return fail(''); if (!hasRoom(state.inventory, { kind: 'tray', qty: 1 })) return fail('No pocket free for the tray');
  const filled = fillingOf(state, pie).units > 0, d = filled ? { ...pie.dough, pie: { fill: pie.fill, jam: pie.jam, sugar: pie.sugar || 0, ...(pie.sugs ? { sugs: pie.sugs } : {}), lid: pie.lid || 'closed', hue: hueOf(state, pie) } } : pie.dough, J = filled ? judgePie(state, d) : judgeBread(state, d);
  addItem(state.inventory, { kind: 'tray', name: J.name, dough: d, tint: mixTint(state, d.flour), qty: 1 }); o.pie = null; return { ok: true, msg: '', float: 'Back on its tray' };
}

// ---------- judging ----------
// Everything about a pie as it stands (on the board, on its tray or in the oven). Not baked yet: judged as if baked well.
export function judgePie(state, d) {
  const C = P(), pie = d.pie || { fill: [], jam: [], lid: 'closed' }, pastry = judgeBread(state, { ...d, shape: 'pastry', baked: 0 }), n = sum(d.flour), pies = piesOf(d), F = fillingOf(state, pie), lid = pie.lid || 'closed';
  const want = pies * C.fill, full = want ? clamp(F.units / want) : 0, thin = full >= 1 ? 1 : 0.55 + 0.45 * full;
  const fit = 1, soggy = Math.min(F.wet > C.soggy ? clamp(1 - (F.wet - C.soggy) * C.soak, 0.4) : 1, F.watery > C.wateryShare ? clamp(1 - (F.watery - C.wateryShare) * 1.6, 0.4) : 1),   /* Build 295: so much of a watery crop (melon, tomato, cucumber) floods it, whatever else is in */ Pk = piePeak(F.t);
  const kinds = new Set(pie.fill.map(kindKey)).size + (pie.jam.length ? 1 : 0), depth = clamp(C.depth[0] + (1 - C.depth[0]) * (kinds - 1) / (C.depth[1] - 1), C.depth[0], 1);
  const soapy = F.t.floral > C.floral ? clamp(1 - 2.5 * (F.t.floral - C.floral), 0.3) : 1, gravel = F.grain > 0 ? clamp(1 - C.grain * F.grain, 0.2) : 1, garlic = F.garlic > C.garlic ? clamp(1 - C.garlicSlope * (F.garlic - C.garlic), 0.3) : 1;   // Build 295: raw grain bakes like gravel; garlic is a seasoning
  const clash = Pk.style !== 'fruit' ? (F.sharp > C.sharpShare ? clamp(1 - 1.5 * (F.sharp - C.sharpShare), 0.5) : 1) : F.veg > C.sharpShare ? clamp(1 - 1.5 * (F.veg - C.sharpShare), 0.5) : 1;
  // (Build 298: and the other way: vegetables, tomato too, in a fruit pie)   // Build 296: sharp fruit fights pumpkin and the roots
  const balance = F.units ? clamp(Pk.peak * (Pk.style === 'harvest' ? 1 : depth) * gravel * garlic * soapy * clash) : 0;
  const inOven = (d.baked || 0) > 0, pink = inOven && d.baked < K().oven.window[0] && hasMeat(pie.fill) ? 1 - K().meat.pink : 1, bake = (inOven ? bakeScore(d.baked) : 1) * pink, heat = inOven && d.bakeMins ? clamp(1 - 0.12 * Math.abs(d.heatMins / d.bakeMins - C.heat), 0.6) : 1;
  const craft = pastry.water * pastry.salt * fit * soggy * thin * bake * heat, stars = F.units ? (pie.fill.reduce((a, p) => a + (p.q || 0) * p.qty, 0) + pie.jam.reduce((a, j) => a + (j.grade || 0) / 3 * C.jarUnits * j.qty, 0)) / F.units / 3 : 0;
  const flaky = (d.extra || []).some(p => p.butter) ? K().churn.flaky : 0, eggy = ((d.extra || []).some(p => p.egg) ? K().egg.pastry : 0) + (d.wash ? K().egg.wash : 0), rest = clamp((d.rest || 0) / K().fridge.coldMins), score = n && F.units ? Math.min(1, balance * (0.4 + 0.5 * craft) + 0.1 * stars + sugarLift(pie.sugs, F.sugar || 0, F.units) + (C.restLift * rest + flaky + eggy) * balance) : 0,   /* Build 394: an egg in the pastry, an egg wash on top */   /* Build 363: a butter pastry, short and flaky */ grade = gradeFor(score, stars),   /* Build 301: pastry rested cold before it was filled */ mult = C.mults[grade];
  // worth: the pastry's flour, cooked like any dish; the filling's crops in full; a jar of jam counts its own price and a small part of the gain (it was cooked once already)
  const price = it => pilePrice(state, it), pinches = Math.min(d.salt || 0, n / 3) * K().salt.worth, sugarW = sugarRaw(state, pie.sugs, F.sugar || 0);
  const raw = r2((d.flour || []).reduce((a, it) => a + price(it) * it.qty, 0) + (d.extra || []).reduce((a, it) => a + price(it) * it.qty, 0) + pie.fill.reduce((a, it) => a + price(it) * it.qty, 0) + pie.jam.reduce((a, j) => a + (j.each || 0) * j.qty, 0) + pinches + sugarW);
  const total = r2(sugarCooked(state, pie.sugs, F.sugar || 0, grade ? mult : 0.8, K().pay.inDough) + (d.flour || []).reduce((a, it) => a + cookedWorth(price(it), mult) * it.qty, 0) + (d.extra || []).reduce((a, it) => a + cookedWorth(price(it), mult, K().pay.inDough) * it.qty, 0) + pie.fill.reduce((a, it) => a + cookedWorth(price(it), mult, it.cut ? 1 + K().chop.mult / 2 : 1) * it.qty, 0) + pie.jam.reduce((a, j) => a + cookedWorth(j.each || 0, grade ? mult : 0.8, C.jamShare) * j.qty, 0) + pinches * mult);
  const salty = pastry.salty || 0, J = { dish: 'pie', sug: sugarLead(pie.sugs, F.sugar || 0), pink, meat: hasMeat(pie.fill), gravel, garlic, soapy, clash, sugar: F.sugar || 0, lid, taste: F.t, wet: F.wet, jamShare: F.jamShare, units: F.units, want, full, thin, fit, soggy, style: Pk.style, peak: Pk.peak, per: Pk.per, ideal: Pk.ideal, depth, balance, pastry, bake, heat, craft, stars, score, grade, mult, raw, total, pies, each: pies ? r2(total / pies) : 0, n, salty };
  J.rest = rest; J.flaky = flaky; J.wash = !!d.wash; J.name = pieName(state, pie, lid); J.note = pieNote(state, d, J) + excellentNote(J); return J;
}
export function pieName(state, pie, lid = pie?.lid || 'closed') {
  const lead = leadKinds(pie?.fill), jam = (pie?.jam || [])[0]; if (!lead.length && !jam) return 'Empty pastry';
  const F = fillingOf(state, pie), golden = lead.some(it => spOf(state, it)?.genome.traits?.golden) ? 'Golden ' : F.t.heat >= 0.45 ? 'Fiery ' : F.t.heat >= 0.15 ? 'Spiced ' : '', jamWord = jam ? jam.name.replace(/, no added sugar$/, '').replace(/^(Golden|Glowing|Spiced|Fiery|Scented) /, '') : '';
  const what = lead.length ? leadWords(state, lead, 0.2) + (jam ? ' & Jam' : '') : jamWord;
  return `${golden}${what} ${LIDS[lid]?.word || 'Pie'}`;
}
// one line: what is holding it back most, and what would help
export function pieNote(state, d, J) {
  if (!J.n) return 'No pastry.'; if (!J.units) return 'Pastry and nothing in it yet: fill it with crops, chopped crops or jam.'; if ((d.baked || 0) >= 100) return 'Burnt black. Only the compost will want it.';
  const says = [];
  if (J.soggy < 1) says.push([J.soggy, `A soggy bottom: the filling is too watery. Mix in a drier crop, or jam.`]);
  if (J.gravel < 1) says.push([J.gravel * 0.8, 'Raw grain bakes as hard as gravel: grain goes to the mill, not in a pie.']);   // Build 295
  if (J.garlic < 1) says.push([J.garlic * 0.9, 'Far too much garlic: a little goes a long way.']);
  if (J.soapy < 1) says.push([J.soapy * 0.9, 'Soapy: flowers are for a scent, not a filling.']);
  if (J.pink < 1) says.push([0, 'The chicken is still pink: longer in the oven.']);   // Build 355
  if (J.clash < 1) says.push([J.clash * 0.9, J.style === 'fruit' && J.meat ? 'Chicken in a fruit pie: keep it to the fruit.' : J.style === 'fruit' ? 'Vegetables in a fruit pie: keep it to the fruit.' : 'Sweet or sharp fruit fights the vegetables: keep it to them, or make it a fruit pie.']);
  if (J.thin < 1) says.push([J.thin, `Thin: ${J.units} of the ${J.want} it holds. Fill it up.`]);
  if (J.pastry.water < 1) says.push([J.pastry.water, J.pastry.feel < BREADS.pastry.water[0] ? 'The pastry is dry and cracks: a little more water.' : 'The pastry is wet and tough: less water next time.']);
  if (J.pastry.salt < 1) says.push([J.pastry.salt + 0.06, d.salt ? 'The pastry wants a touch more salt.' : 'No salt in the pastry: a little flat.']);
  if (J.bake < 1 && (d.baked || 0) > 0) says.push([J.bake, d.baked < CONFIG.kitchen.oven.window[0] ? 'Pale: longer in the oven.' : 'Too dark: out sooner.']);
  if (J.balance < 0.85) { const S = PIE_STYLES[J.style], say = (k, hi) => ({ sweet: hi ? `Too sweet for a ${S.word}.` : `It wants more sweetness for a ${S.word}${S.word === 'fruit pie' ? ': sugar, or a sweeter fruit' : ''}.`, tart: hi ? (S.word === 'fruit pie' && J.sugar < CONFIG.kitchen.pie.sugarMax ? 'Too sharp: a spoon or two of sugar would soften it.' : 'Too sharp.') : 'It wants a sharp fruit in it.', earthy: hi ? 'Heavy and earthy.' : 'It wants something from the field: a root.', green: hi ? 'Too leafy.' : 'It wants something green: an onion, a pea.', heat: hi ? (S.word === 'spiced pie' ? 'Too hot even for a spiced pie.' : 'Too hot.') : S.word === 'spiced pie' ? 'It wants more chilli.' : 'It wants a little warmth.', floral: hi ? 'Soapy: fewer flowers.' : '', tropical: hi ? 'Too much tropical fruit.' : '', citrus: hi ? 'Too sharp with citrus.' : '', herby: hi ? 'Too many herbs.' : 'It wants a few herbs: basil or mint.', nutty: hi ? 'Too many nuts.' : '' })[k] || '';
    // Build 300: the taste furthest off that there is something to say about (a Good pie was told only that its taste was off)
    const miss = PIE_TASTES.map(([k]) => k).sort((a, b) => J.per[a] - J.per[b]).find(k => say(k, J.taste[k] > S.ideal[k])); says.push([J.balance, miss ? say(miss, J.taste[miss] > S.ideal[miss]) : `The taste is off for a ${S.word}.`]); }
  says.sort((a, b) => a[0] - b[0]); if (says.length) return says[0][1];
  return `A ${J.grade >= 4 ? 'splendid' : J.grade >= 3 ? 'fine' : J.grade === 2 ? 'good' : 'plain'} ${PIE_STYLES[J.style].word}${J.flaky ? ' in a flaky butter crust' : ''}${J.wash ? ', glazed' : ''}${J.lid === 'open' ? ', open as a tart' : ''}${J.depth < 1 && J.grade < 3 && J.style !== 'harvest' ? '. Two or three kinds in the filling would deepen it' : J.stars < 0.2 && J.grade < 3 ? '. Starred crops would lift it' : ''}.`;
}
// a pie's colours: [crust, filling] (the filling's lead crop, or the jam's)
export function pieColours(state, d) { const crust = breadColours(state, d)[0], pie = d.pie || {}, fc = (pie.fill || []).length ? potColours(state, pie.fill)[0] : pie.jam?.[0]?.colours?.[0] || [350, 0.6, 0.4]; return [crust, fc]; }
export function notePie(state, J, d, colours, auto = false) {
  const B = ensureKitchen(state).book, e = B[J.name] || (B[J.name] = { dish: 'pie', made: 0, best: -1, day: dayOf(state) });
  e.made += J.pies; const mix = { flour: J.n, water: r2(d.water || 0), salt: d.salt || 0, crops: partsOf(d.pie?.fill), jam: sum(d.pie?.jam), lid: J.lid, baked: Math.round(d.baked || 0), heat: Math.round((d.heatMins || 0) / Math.max(1, d.bakeMins || 1)) }, from = leadKinds(d.pie?.fill).map(it => it.species); noteBatch(state, J, J.pies, mix, { colours, from, lid: J.lid }, auto, 'pie'); if (!e.pin && J.score > (e.score ?? -1)) { e.score = J.score; e.best = J.grade; e.note = J.note; e.each = J.each; e.mix = mix; }
  e.last = Math.round(state.minutes); e.colours = colours; e.lid = J.lid; e.from = from; pruneBook(state);
}
export const pieDish = (state, R) => ({ kind: 'dish', dish: 'pie', name: R.name, grade: R.grade, each: R.each, raw: R.raw, colours: R.colours, lid: R.lid, label: labelOf(state), ...biteOf(R), made: R.made ?? state.minutes });

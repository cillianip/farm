// The bakery (Build 248, K2b): grain to flour in the mill, yeast grown in the crock, dough mixed and left to rise in the
// bowl, shaped onto a tray and baked in the oven, then bagged under your label for the van.
// Flour keeps the grain it came from: its gluten (how far it can rise) and how much water it drinks, set by hand for the
// basic crops and averaged through the parents for bred ones. You pick the shape; the dough decides how good it is. A yeasted
// bread takes more steps than jam, so each grade pays more.
import { sugAdd, sugarHeat, sugarLift, sugarRaw, sugarCooked, sugarLead, grabSugar, giveSugar } from './sugar.js';   /* 796 */
import { masteryMult, masteryTier } from './ladder.js';   /* Build 612: mastery */
import { isCakeTray, tinOut, layersOut } from './cake.js';   /* Build 834 */
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { addItem, removeFromSlot, hasRoom } from './items.js';
import { salePrice, formatMoney } from './economy.js';
import { dayOf, objTiles, machinePowered } from './sim.js';
import { isFrozen, isSpoiled } from './cold.js';
import { WILD_NAMES } from './genetics.js';
import { judgePie, pieColours, notePie, isPastry, isPieTray, lidBake } from './pie.js';   // Build 294
import { gradeFor, excellentNote, spOf, kindKey, pilePrice, meatRefusal, hasMeat, ingPile } from './kitchen.js';
import { tasteOf, textureOf, TASTES, GRADES, gradeOfScore, labelOf, ensureKitchen, noteBatch, partsOf, pruneBook, cookedWorth, addPile, isIngredient, ingItem, leadWords, andList, saltyOf, bite, biteOf, counts } from './kitchen.js';

const K = () => CONFIG.kitchen;
const fail = msg => ({ ok: false, msg });
const r2 = v => Math.round(v * 100) / 100;
const sum = list => (list || []).reduce((a, it) => a + it.qty, 0);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const invs = state => [state.inventory, state.chest];
export const toHand = (state, kind) => invs(state).reduce((a, inv) => a + inv.slots.reduce((n, it) => n + (it?.kind === kind ? it.qty : 0), 0), 0);
function takeOne(state, kind) { for (const inv of invs(state)) { const i = inv.slots.findIndex(it => it?.kind === kind); if (i >= 0) { removeFromSlot(inv, i, 1); return true; } } return false; }
const put = (list, it, n, now = null) => { if (it.kind === 'meat' || it.kind === 'milk' || it.kind === 'butter' || it.kind === 'egg') return addPile(list, ingPile(it, n), now); addPile(list, it.kind === 'chopped' || it.cut ? { species: it.species, q: it.q || 0, qty: n, cut: 1, made: it.made } : { species: it.species, q: it.q || 0, qty: n }, now); };

// ---------- the mill ----------
export const millTiles = state => objTiles(state, 'mill');
export const millTakes = sp => sp?.genome.family === 'grain';
export function loadMill(state, x, y, slotIndex, n = Infinity) {
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'mill') return fail('');
  if (it?.kind !== 'crop' || !millTakes(state.species[it.species])) return fail('It grinds grain: wheat, barley, corn and what is bred from them');
  const room = K().mill.holds - sum(o.held); if (room <= 0) return fail('It is full');
  const take = Math.min(n, it.qty, room); put(o.held = o.held || [], it, take, state.minutes); removeFromSlot(state.inventory, slotIndex, take);
  return { ok: true, msg: '', float: `+${take}` };
}
// off a belt: the grain it has room for; anything else waits on the belt
export function millTake(state, o, load) {
  let moved = 0; o.held = o.held || [];
  for (let i = 0; i < load.length; i++) { const it = load[i]; if (it.product || !millTakes(state.species[it.species])) continue; const room = K().mill.holds - sum(o.held); if (room <= 0) break;
    const take = Math.min(room, it.qty); put(o.held, it, take, state.minutes); it.qty -= take; moved += take; if (!it.qty) { load.splice(i, 1); i--; } }
  return moved;
}
export const flourIn = o => sum(o?.out);
export const grainIn = o => sum(o?.held);
export function millTick(state, dtMinutes) {
  const M = K().mill;
  for (const { x, y, t } of millTiles(state)) {
    const o = t.obj; if (o.off || !sum(o.held) || sum(o.out) >= M.out || !machinePowered(state, x, y)) continue;
    o.prog = (o.prog || 0) + M.perHour * dtMinutes / 60;
    while (o.prog >= 1 && sum(o.held) && sum(o.out) < M.out) { o.prog -= 1; const h = o.held[0]; put(o.out = o.out || [], h, 1); h.qty--; if (!h.qty) o.held.shift(); }
    if (!sum(o.held)) o.prog = 0;
  }
}
export function takeFlour(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'mill' || !sum(o.out)) return fail('No flour ground yet');
  let got = 0; for (let i = 0; i < o.out.length; i++) { const f = o.out[i], left = addItem(state.inventory, flourItem(state, f)); got += f.qty - left; f.qty = left; if (!left) { o.out.splice(i, 1); i--; } }
  return got ? { ok: true, msg: '', float: `+${got} flour` } : fail('No pocket free');
}
// what each flour is like: [gluten, water it drinks]
const FLOUR = { wheat: [0.8, 0.65], barley: [0.3, 0.55], corn: [0, 0.45] };
const FL = new Map();
export function flourOf(state, sp, depth = 0) {
  if (!sp) return [0.2, 0.5]; if (FL.has(sp.id)) return FL.get(sp.id);
  const key = Object.keys(WILD_NAMES).find(k => WILD_NAMES[k] === sp.name?.replace(/^Wild /, '').replace(/ \(sterile\)$/, '')) || sp.base;
  let c = key && FLOUR[key];
  if (!c && sp.parents?.length && depth < 40) { const ps = sp.parents.map(id => flourOf(state, state.species[id], depth + 1)); c = [0, 1].map(i => r2(ps.reduce((a, p) => a + p[i], 0) / ps.length)); }
  c = c || [sp.genome?.family === 'grain' ? 0.3 : 0.1, 0.5]; FL.set(sp.id, c); return c;
}
export const flourItem = (state, f) => ({ kind: 'flour', species: f.species, q: f.q || 0, qty: f.qty, tint: flourTint(state, state.species[f.species]) });
export const glutenWord = g => g >= 0.65 ? 'strong' : g >= 0.45 ? 'medium' : g > 0.08 ? 'weak' : 'none';

// ---------- the yeast crock ----------
// Wild yeast lives on fruit skins: mash sweet fruit and water, let it ferment, strain the pulp out, and what is left is live
// yeast. From then on it is fed sugar and water, and grows as long as some is left in.
export const crockTiles = state => objTiles(state, 'crock');
export const crockFruit = sp => ['bush', 'gourd'].includes(sp?.genome.family) && (sp.genome.sugar ?? 0) >= 0.5;
export const crockStage = o => o?.stage || 'empty';   // empty (fruit, pressing, water) → ferment → strain → live
export function crockAddFruit(state, x, y, slotIndex) {
  const C = K().crock, o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'crock') return fail('');
  if (crockStage(o) !== 'empty') return fail(crockStage(o) === 'live' ? 'The yeast is alive: it wants sugar and water now' : 'It is already working');
  if (it?.kind !== 'crop' || !crockFruit(spOf(state, it))) return fail('Sweet fruit: strawberry, blueberry, melon, tomato, pumpkin');
  const room = C.fruit - sum(o.fruit); if (room <= 0) return fail('Enough fruit: press it'); const take = Math.min(it.qty, room); put(o.fruit = o.fruit || [], it, take, state.minutes); removeFromSlot(state.inventory, slotIndex, take);
  return { ok: true, msg: '', float: `+${take}` };
}
export function crockPress(state, x, y) {
  const C = K().crock, o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'crock' || crockStage(o) !== 'empty') return fail('');
  if (sum(o.fruit) < C.fruit) return fail(`${C.fruit} sweet fruit first`); if ((o.pressed || 0) >= C.presses) return fail('Pressed to pulp: pour the water in');
  o.pressed = (o.pressed || 0) + 1; return { ok: true, msg: '' };
}
export function crockPour(state, x, y) {
  const C = K().crock, o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'crock' || crockStage(o) !== 'empty') return fail('');
  if ((o.pressed || 0) < C.presses) return fail('Press the fruit to pulp first'); if (state.can.water < 1) return fail('The can is empty. Fill it at the well.');
  state.can.water--; o.water = (o.water || 0) + 1; if (o.water >= C.water) { o.stage = 'ferment'; o.left = C.fermentMins; return { ok: true, msg: 'The lid goes on: it ferments for two nights' }; }
  return { ok: true, msg: '' };
}
export function crockStrain(state, x, y) {
  const C = K().crock, o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'crock' || crockStage(o) !== 'strain') return fail('');
  if (!hasRoom(state.inventory, { kind: 'withered', qty: 2 })) return fail('No pocket free for the pulp'); addItem(state.inventory, { kind: 'withered', qty: 2 });
  o.stage = 'live'; o.yeast = C.start; o.sugar = 0; o.fruit = []; o.pressed = 0; o.water = 0; return { ok: true, msg: 'Strained: live yeast. The pulp will do for the compost', float: 'Live yeast' };
}
export function crockFeed(state, x, y, n = 4) {
  const C = K().crock, o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'crock' || crockStage(o) !== 'live') return fail('');
  const room = Math.ceil((C.cap - (o.yeast || 0)) / C.perSugar - (o.sugar || 0)); if (room <= 0) return fail('It has all the sugar it can use'); if (state.can.water < 1) return fail('The can is empty. Fill it at the well.');
  let k = 0; while (k < Math.min(n, room) && takeOne(state, 'sugar')) k++; if (!k) return fail('No sugar: the sugar works makes it from root crops');
  state.can.water--; o.sugar = (o.sugar || 0) + k; return { ok: true, msg: '', float: `+${k} sugar` };
}
export function scoopYeast(state, x, y, n = 4) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'crock' || crockStage(o) !== 'live') return fail('');
  const k = Math.min(n, Math.floor((o.yeast || 0) + 1e-6) - K().crock.keep); if (k <= 0) return fail('Leave some in to keep it growing'); const left = addItem(state.inventory, { kind: 'yeast', qty: k }); if (left === k) return fail('No pocket free');
  o.yeast -= k - left; return { ok: true, msg: '', float: `+${k - left} yeast` };
}
export function crockTick(state, dtMinutes) {
  const C = K().crock;
  for (const { t } of crockTiles(state)) { const o = t.obj;
    if (o.stage === 'ferment') { o.left -= dtMinutes; if (o.left <= 0) o.stage = 'strain'; }
    else if (o.stage === 'live' && o.sugar > 0 && o.yeast < C.cap) { const g = Math.min(o.yeast * C.grow * dtMinutes / 60, o.sugar * C.perSugar, C.cap - o.yeast); o.yeast += g; o.sugar = Math.max(0, o.sugar - g / C.perSugar); if (o.sugar < 1e-6) o.sugar = 0; } }
}

// ---------- shapes ----------
// water: how wet it should feel (1 is what the flour drinks); lift: how far it should rise (its gluten × how far it has
// proofed); proof: the band shown on the rise bar; heat: the oven it likes; mults: what each grade pays (yeasted breads take
// more steps than flatbread, flatbread more than jam); packs: how many to a bag
export const RISEN = [1, 2, 3, 4.5, 6], FLAT = [0.9, 1.75, 2.5, 3.75, 5];   // Build 301: and Excellent
export const BREADS = {
  loaf: { name: 'Loaf', many: 'loaves', bag: 'loaf', water: [0.88, 1.12], lift: [0.52, 1], proof: [75, 110], heat: 2, mults: RISEN, pack: 1, says: 'Strong flour, a full rise, a medium oven' },
  rolls: { name: 'Rolls', many: 'bags of 3', bag: 'bag of 3', water: [0.82, 1.06], lift: [0.45, 1], proof: [60, 105], heat: 2, mults: RISEN, pack: 3, says: 'Fairly strong flour, a shorter rise, a medium oven' },
  flat: { name: 'Flatbread', many: 'bags of 2', bag: 'bag of 2', water: [0.7, 1], lift: [0, 0.45], proof: [0, 50], heat: 3, mults: FLAT, pack: 2, says: 'Any flour, little or no rise, a hot quick oven' },
  pastry: { name: 'Pastry', many: 'pies', bag: 'pie', water: [0.6, 0.82], lift: [0, 0.5], proof: [0, 50], heat: 2, mults: FLAT, pack: 1, pie: true, says: 'Flour, water and salt, no yeast: filled and closed on the cutting board, then baked' },   // Build 294
};

export const breadOf = d => BREADS[d?.shape] || BREADS.loaf;
export const BREAD_TARGET = { sweet: [0.1, 0.75], tart: [0, 0.25], earthy: [0.2, 0.75], green: [0, 0.2], heat: [0, 0.28], floral: [0, 0.28], body: [0, 1], tropical: [0, 0.15], citrus: [0, 0.2], herby: [0, 0.12], nutty: [0, 0.2] };
const BREAD_WEIGHT = { sweet: 1, tart: 1, earthy: 0.8, green: 1.4, heat: 0.8, floral: 0.8, body: 0, tropical: 0.8, citrus: 0.8, herby: 0.8, nutty: 0.8 };
// Build 267: what a loaf aims at. Plain is the flour's own taste, and tops out below a loaf with something in it; a savoury,
// fruit or spiced loaf is the flour moved so far by what is stirred in (and sugar), so it works for any flour, bred ones too,
// and wants the right amount of the right thing. Each taste falls off gently from its ideal.
export const BREAD_STYLES = { plain: { word: 'plain', cap: 0.9, shift: {} }, savoury: { word: 'savoury', shift: { green: 0.09, tart: 0.03, sweet: -0.03 } }, fruit: { word: 'fruit', shift: { sweet: 0.2, tart: 0.1, earthy: -0.12, green: -0.02 } }, spiced: { word: 'spiced', shift: { heat: 0.1, tart: 0.06, green: 0.05, sweet: -0.03 } },
  citrus: { word: 'lemon', need: { citrus: 0.03 }, shift: { citrus: 0.12, sweet: 0.15, tart: 0.06, floral: 0.03, earthy: -0.1 } },
  herb: { word: 'herb', need: { herby: 0.02 }, shift: { herby: 0.08, green: 0.04, sweet: -0.02 } }, nut: { word: 'nut', need: { nutty: 0.03 }, shift: { nutty: 0.12, earthy: 0.03, sweet: 0.04 } } };   // Build 271: a lemon loaf: citrus, sugar and a little sharpness; Build 272: herb and nut loaves
export const BREAD_TASTES = [['sweet', 'Sweet'], ['tart', 'Sharp'], ['earthy', 'Earthy'], ['green', 'Green'], ['heat', 'Heat'], ['floral', 'Floral'], ['tropical', 'Tropical'], ['citrus', 'Citrus'], ['herby', 'Herby'], ['nutty', 'Nutty']];
export const BREAD_TOL = { sweet: 0.08, tart: 0.04, earthy: 0.1, green: 0.04, heat: 0.04, floral: 0.05, tropical: 0.1, citrus: 0.05, herby: 0.04, nutty: 0.06 };
const BREAD_W = { sweet: 1, tart: 0.6, earthy: 0.6, green: 1, heat: 0.8, floral: 0.8, tropical: 0.6, citrus: 0.8, herby: 0.8, nutty: 0.8 };
export const breadIdeal = (base, style) => Object.fromEntries(BREAD_TASTES.map(([k]) => [k, Math.max(0, (base[k] || 0) + (BREAD_STYLES[style].shift[k] || 0))]));
export function breadPeak(t, base) {
  let best = null; for (const style of Object.keys(BREAD_STYLES)) { if (Object.entries(BREAD_STYLES[style].need || {}).some(([k, v]) => (t[k] || 0) < v)) continue; const I = breadIdeal(base, style), per = {}; let c = 0, w = 0; for (const [k] of BREAD_TASTES) { if (!counts(k, t[k], I[k])) { per[k] = 1; continue; } const d = (t[k] - I[k]) / BREAD_TOL[k]; per[k] = Math.exp(-0.5 * d * d); c += BREAD_W[k] * per[k]; w += BREAD_W[k]; } const fit = c / w * (BREAD_STYLES[style].cap || 1); if (!best || fit > best.fit) best = { style, fit, peak: c / w, per, ideal: I }; }
  return best;
}
export function breadPairs(t, fruity = false) {
  const out = [];
  if (fruity && t.sweet >= 0.35 && t.tart >= 0.08 && t.tart <= 0.25) out.push({ k: 'fruit', good: 0.06, word: 'a sharp bite of fruit' });
  if (t.heat >= 0.1 && t.heat <= 0.28) out.push({ k: 'warm', good: 0.06, word: 'a warm prickle' });
  if (t.floral >= 0.08 && t.floral <= 0.28) out.push({ k: 'scent', good: 0.06, word: 'a scent of flowers' });
  if (t.green >= 0.145 && t.green <= 0.2 && t.sweet <= 0.34) out.push({ k: 'savoury', good: 0.06, word: 'savoury and green' });
  if (t.sweet >= 0.42 && t.earthy >= 0.4 && !fruity) out.push({ k: 'malt', good: 0.03, word: 'a malty sweetness' });
  if (t.green > 0.26) out.push({ k: 'leafy', good: -0.12, word: 'too leafy: it tastes of the vegetable patch' });
  if (t.floral > 0.12 && t.heat > 0.12) out.push({ k: 'floral-heat', good: -0.1, word: 'the heat burns the flowers away' });
  if (t.tart > 0.32) out.push({ k: 'sour', good: -0.1, word: 'sour' });
  return out;
}
const band = (v, [lo, hi], slope) => v < lo ? clamp(1 - slope * (lo - v), 0.15) : v > hi ? clamp(1 - slope * (v - hi), 0.15) : 1;
// how much of its rise the dough still holds: full at 100, past 110 it starts to collapse
export const riseHeld = p => p <= 100 ? p / 100 : p <= 110 ? 1 : clamp(1 - (p - 110) / 30, 0.2);
export const saltScore = (salt, n) => { const r = n ? salt / n * 12 : 0; return r >= 2 && r <= 4 ? 1 : r < 2 ? 0.88 + 0.06 * r : clamp(1 - 0.12 * (r - 4), 0.3); };
export const ovenHeat = o => K().oven.heats[clamp(o?.heat || 0, 0, K().oven.heats.length - 1)];
export function bakeScore(b) { const [lo, hi] = K().oven.window; return b >= 100 ? 0 : b < lo ? Math.max(0.15, 0.2 + 0.8 * b / lo) : b <= hi ? 1 : Math.max(0.1, 1 - 0.9 * (b - hi) / (100 - hi)); }
export const bakeWord = b => { const [lo, hi] = K().oven.window; return b < lo * 0.4 ? 'raw dough' : b < lo * 0.8 ? 'pale' : b < lo ? 'nearly there' : b <= hi ? 'golden' : b < 100 ? 'too dark' : 'burnt'; };
export const feelWord = (v, [lo, hi]) => v < lo - 0.2 ? 'dry and crumbly' : v < lo ? 'a little stiff' : v <= hi ? 'just right' : v <= hi + 0.2 ? 'sticky' : 'a puddle';
export const riseWord = p => p < 15 ? 'just mixed' : p < 60 ? 'rising' : p < 75 ? 'well risen' : p <= 110 ? 'doubled' : p < 125 ? 'collapsing' : 'collapsed';
// Everything about a dough as it stands (in the bowl, on a tray or in the oven). Not baked yet: judged as if baked well.
// Build 362: milk in a dough: a cup of liquid a bottle, and no weight to hold the rise down
export const milkCups = list => (list || []).reduce((a, it) => a + (it.milk ? it.qty : 0), 0);
export const butterIn = list => (list || []).reduce((a, it) => a + (it.butter ? it.qty : 0), 0);   // Build 363
export const eggsInDough = list => (list || []).reduce((a, it) => a + (it.egg ? it.qty : 0), 0);   // Build 394
// Build 394: what eggs add to a dough's score (an egg in it, with butter too, a wash on top); pastry has its own in judgePie
export const eggLift = d => { const E = K().egg, eg = eggsInDough(d.extra), pastry = d.shape === 'pastry'; return pastry ? 0 : (eg ? E.inDough : 0) + (eg && butterIn(d.extra) ? E.brioche : 0) + (d.wash ? E.wash : 0); };
export function judgeBread(state, d) {
  const B = breadOf(d), n = sum(d.flour), ex = sum(d.extra), mk = milkCups(d.extra), bu = butterIn(d.extra), eg = eggsInDough(d.extra), all = n + ex, t = Object.fromEntries(TASTES.map(([k]) => [k, 0]));
  const rich = it => it.milk || it.butter || it.egg, tasted = all - mk - bu - eg;   // Build 394: milk, butter and eggs enrich a dough; they have no flavour to lead it, so they don't thin the flour's taste
  for (const it of [...(d.flour || []), ...(d.extra || []).filter(it => !rich(it))]) { const v = tasteOf(spOf(state, it), state); for (const [k] of TASTES) t[k] += v[k] * it.qty; }
  if (tasted) for (const [k] of TASTES) t[k] = r2(t[k] / tasted); if (all && d.sugar) { t.sweet = r2(t.sweet + d.sugar / all * K().sugar.sweet); t.heat = r2(t.heat + sugarHeat(state, d.sugs, d.sugar, all)); }
  let gluten = 0, soak = 0; for (const f of d.flour || []) { const [g, w] = flourOf(state, state.species[f.species]); gluten += g * f.qty; soak += w * f.qty; } if (n) { gluten = r2(gluten / n); soak = soak / n; }
  const feel = n && soak ? ((d.water || 0) + mk + eg * K().egg.cup) / n / soak : 0, weigh = n ? 1 - K().bowl.heavy * clamp(((ex - mk - bu - eg) / n - K().bowl.light) / (1 - K().bowl.light)) : 1, lift = r2(gluten * weigh * riseHeld((d.knead || 0) >= 100 ? d.proof || 0 : d.yeast && B.lift[0] ? 100 : 0));   // not kneaded yet: as if it rose well
  const base = Object.fromEntries(TASTES.map(([k]) => [k, 0])); for (const it of d.flour || []) { const v = tasteOf(spOf(state, it), state); for (const [k] of TASTES) base[k] += v[k] * it.qty / Math.max(1, n); }
  const fruity = (d.extra || []).some(it => crockFruit(spOf(state, it))), pairs = breadPairs(t, fruity), P = breadPeak(t, base);
  { const wet = all ? (d.extra || []).reduce((a, it) => a + Math.max(0, textureOf(state, spOf(state, it))[1] - 0.7) / 0.3 * it.qty, 0) / all : 0; if (wet > 0.03) pairs.push({ k: 'soggy', good: -Math.min(0.4, (wet - 0.03) * 3), word: 'soggy: too watery a crop for a dough' }); }
  if (mk && d.shape !== 'pastry') pairs.push({ k: 'milk', good: 0.06, word: 'milk in the dough: a soft, rich crumb' });   // Build 362
  if (bu) pairs.push(d.shape === 'pastry' ? { k: 'flaky', good: 0.08, word: 'butter in the pastry: short and flaky' } : { k: 'rich', good: K().churn.rich, word: 'butter in the dough: rich and tender' });   // Build 363
  if (eg) pairs.push(d.shape === 'pastry' ? { k: 'eggpastry', good: 0.01, word: 'egg in the pastry: rich and golden' } : bu ? { k: 'brioche', good: 0.01, word: 'egg and butter: a brioche crumb' } : { k: 'egg', good: 0.01, word: 'egg in the dough: golden and soft' });   // Build 394
  if (d.wash) pairs.push({ k: 'wash', good: 0.01, word: 'an egg wash: a glossy golden crust' });
  if ((d.baked || 0) > 0 && d.baked < K().oven.window[0] && hasMeat(d.extra)) pairs.unshift({ k: 'pink', good: -0.4, word: 'the chicken in it is still pink: longer in the oven' });   // Build 355   // Build 267: lettuce, cucumber, melon and the like wet a dough through
  const balance = n ? clamp(P.fit + 0.3 * clamp(pairs.filter(p => p.good > 0).reduce((a, p) => a + p.good, 0), 0, 0.12) + clamp(pairs.filter(p => p.good < 0).reduce((a, p) => a + p.good, 0), -0.4, 0)) : 0;   // Build 267: a plain bread is good; the right thing in it, in the right amount, makes it better
  const water = band(feel, B.water, 2.2), salt = saltScore(d.salt || 0, n), rise = lift < B.lift[0] ? Math.max(0.1, Math.pow(lift / B.lift[0], 2.5)) : lift > B.lift[1] ? clamp(1 - 1.4 * (lift - B.lift[1]), 0.45) : 1;
  const inOven = (d.baked || 0) > 0, bake = inOven ? bakeScore(d.baked) : 1, heat = inOven && d.bakeMins ? clamp(1 - 0.12 * Math.abs(d.heatMins / d.bakeMins - B.heat), 0.6) : 1;
  const craft = water * salt * rise * bake * heat, stars = all ? [...(d.flour || []), ...(d.extra || [])].reduce((a, it) => a + (it.q || 0) * it.qty, 0) / all / 3 : 0, slow = d.yeast ? clamp(((d.riseMins || 0) - 150) / 170) : 0, cold = d.yeast ? clamp((d.cold || 0) / K().fridge.coldMins) : 0;   // Build 252: overnight in the fridge
  const score = n ? Math.min(1, balance * (0.4 + 0.46 * craft) + 0.1 * stars + sugarLift(d.sugs, d.sugar || 0, all) + (0.05 * slow + K().fridge.coldLift * cold + eggLift(d)) * balance) : 0, grade = gradeFor(score, stars), mult = B.mults[grade];
  // Build 250: flour is cooked into the bread and gains by the grade like any dish; what is stirred in always counts its own
  // price and a share of that gain (and loses with a poor one), so caviar makes a dearer loaf, but the flour makes the bread
  const price = it => pilePrice(state, it), worth = list => (list || []).reduce((a, it) => a + price(it) * it.qty, 0), sugarW = sugarRaw(state, d.sugs, d.sugar || 0), inM = grade ? mult : 0.8;
  const pinches = Math.min(d.yeast || 0, n / 3) * K().crock.worth + Math.min(d.salt || 0, n / 3) * K().salt.worth, inIt = r2(worth(d.extra) + sugarW), raw = r2(worth(d.flour) + pinches + inIt);
  const total = r2((d.flour || []).reduce((a, it) => a + cookedWorth(price(it), mult) * it.qty, 0) + pinches * mult + (d.extra || []).reduce((a, it) => a + cookedWorth(price(it), inM, it.cut ? K().chop.inDough : K().pay.inDough) * it.qty, 0) + sugarCooked(state, d.sugs, d.sugar || 0, inM, K().pay.inDough));
  const bags = Math.floor(n / K().bowl.perBag), J = { shape: d.shape || 'loaf', sug: sugarLead(d.sugs, d.sugar || 0), salty: saltyOf(d.salt || 0, n), taste: t, style: P.style, peak: P.peak, per: P.per, ideal: P.ideal, pairs, balance, gluten, soak, feel, lift, weigh, water, salt, rise, bake, heat, craft, stars, slow, cold, score, grade, mult, raw, inIt, total, bags, each: bags ? r2(total / bags) : 0, n, ex };
  J.name = breadName(state, d, t); J.note = breadNote(state, d, J) + excellentNote(J); return J;
}
export const lead = list => [...(list || [])].reduce((a, it) => { const h = a.find(b => kindKey(b) === kindKey(it)); if (h) h.qty += it.qty; else a.push({ ...it }); return a; }, []).sort((a, b) => b.qty - a.qty || (kindKey(a) < kindKey(b) ? -1 : 1));
export function breadName(state, d, t) {
  const B = breadOf(d), fl = lead(d.flour), n = sum(fl), nm = id => state.species[id]?.name || '?'; if (!n) return `Empty bowl`;
  const grain = fl[0].qty / n >= 0.75 ? nm(fl[0].species) : leadWords(state, fl, 0.25);   // Build 269: up to three flours by name
  const ex = lead(d.extra).filter(it => it.meat || it.milk || it.butter || it.egg || it.species !== fl[0].species).slice(0, 3), add = andList(ex.map(it => it.meat ? 'Chicken' : it.milk ? 'Milk' : it.butter ? 'Butter' : it.egg ? 'Egg' : nm(it.species)).sort()), long = ex.length + grain.split(/, | & /).length > 3;   // a long list of extras goes after "with"
  return `${d.sugar && t.sweet >= 0.4 ? 'Sweet ' : ''}${add && !long ? add + ' ' : ''}${grain} ${B.name}${add && long ? ' with ' + add : ''}`;
}
// one line: what is holding it back most, and what would help
export function breadNote(state, d, J) {
  if (!J.n) return 'Nothing in the bowl yet. Flour first.'; const B = breadOf(d), t = J.taste, kneaded = (d.knead || 0) >= 100, baked = (d.baked || 0) > 0;
  if ((d.baked || 0) >= 100) return 'Burnt black. Only the compost will want it.';
  const good = J.pairs.find(p => p.good > 0), bad = J.pairs.find(p => p.good < 0), says = [];
  if (J.water < 1) says.push([J.water, J.feel < B.water[0] ? 'Too dry: it wants more water.' : 'Too wet: more flour, or less water next time.']);
  if (J.salt < 1) says.push([J.salt + 0.06, d.salt / J.n * 12 > 4 ? 'Too salty.' : d.salt ? 'A touch more salt.' : 'No salt: a little flat.']);
  const top = J.gluten;   // the most this flour could lift
  if (top >= B.lift[0] && J.gluten * J.weigh < B.lift[0]) says.push([Math.max(0.1, Math.pow(J.gluten * J.weigh / B.lift[0], 2.5)), 'So much stirred in that it can\'t rise: less of it, or stronger flour.']);   // Build 257
  else if (top < B.lift[0]) says.push([Math.max(0.1, Math.pow(top / B.lift[0], 2.5)), J.gluten < 0.08 ? `No gluten in this flour, so it can't rise: a flatbread suits it.` : `Too little gluten to rise as ${d.shape === 'rolls' ? 'rolls' : 'a loaf'}: wheat would lift it, or make it a flatbread.`]);
  else if (B.lift[0] > 0 && !d.yeast) says.push([0.15, 'No yeast: it won\'t rise.']);
  else if (kneaded && J.rise < 1 && J.lift < B.lift[0] && (d.proof || 0) > 110) says.push([J.rise, 'Left to rise too long: it has collapsed.']);
  else if (kneaded && J.rise < 1 && J.lift < B.lift[0]) says.push([J.rise, baked ? 'Dense: it hadn\'t risen enough.' : 'It needs longer to rise.']);
  else if (kneaded && J.lift > B.lift[1]) says.push([J.rise, 'Puffy for a flatbread: less yeast, or less time.']);
  if (baked && J.bake < 1) says.push([J.bake, d.baked < K().oven.window[0] ? 'Pale: longer in the oven.' : 'Too dark: out sooner.']);
  if (baked && J.heat < 0.95) says.push([J.heat, B.heat === 3 ? 'It wants a hotter oven.' : d.heatMins / d.bakeMins > B.heat ? 'The oven was too hot for it.' : 'The oven was too cool for it.']);
  if (J.balance < 0.85 && J.ex) { const miss = BREAD_TASTES.map(([k]) => k).sort((a, b) => J.per[a] - J.per[b])[0], hi = t[miss] > J.ideal[miss], w = BREAD_STYLES[J.style].word;   // Build 267: what keeps it from the loaf it is nearest
    says.push([J.balance, bad ? `${bad.word[0].toUpperCase() + bad.word.slice(1)}.` : ({ sweet: hi ? `Too sweet for a ${w} loaf.` : 'It wants more sweetness: more fruit, or a spoon of sugar.', tart: hi ? 'Sour.' : 'It wants a sharp bite.', earthy: hi ? 'Heavy and earthy.' : 'Thin on the grain: less stirred in.', green: hi ? 'Too leafy.' : 'It wants more of the savoury things: an onion, garlic.', heat: hi ? 'Too hot: fewer of those.' : 'It wants a little more warmth.', floral: hi ? 'Soapy: fewer flowers.' : '', tropical: hi ? 'Too much tropical fruit.' : 'It wants more of the fruit.', citrus: hi ? 'Too sharp with citrus.' : 'It wants more lemon.', herby: hi ? 'Too many herbs.' : 'It wants a few more herbs.', nutty: hi ? 'Too many nuts.' : 'It wants more nuts.' })[miss] || 'The taste is off for a bread.']); }
  says.sort((a, b) => a[0] - b[0]);
  const head = !says.length ? `${d.shape === 'rolls' ? '' : 'A '}${J.grade >= 3 ? 'fine' : J.grade === 2 ? 'good, honest' : 'plain'} ${J.style !== 'plain' ? BREAD_STYLES[J.style].word + ' ' : ''}${B.name.toLowerCase()}`.replace(/^./, c => c.toUpperCase()) : '';
  return says.length ? says[0][1] : `${head}${J.cold >= 0.6 ? ', deep in flavour from a night in the cold' : ''}${good ? `: ${good.word}` : J.stars < 0.2 && J.grade < 3 ? (d.yeast && J.slow < 0.5 ? `. A slower rise, a night in the fridge, starred grain or ${J.ex ? 'something tastier' : 'something'} in the dough would lift it` : `. Starred grain or ${J.ex ? 'something tastier' : 'something'} in the dough would lift it`) : ''}.`;
}

// ---------- the mixing bowl ----------
export const bowlTiles = state => objTiles(state, 'bowl');
export const doughIn = o => sum(o?.flour);
const mixing = o => !(o.knead > 0);
const bowlAt = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; return o?.kind === 'bowl' ? o : null; };
export function setShape(state, x, y, shape) { const o = bowlAt(state, x, y); if (!o || !BREADS[shape]) return fail(''); if (o.mix && !(o.mix.stir || o.mix.flour?.length || o.mix.extra?.length || o.mix.sugar)) delete o.mix; if (o.mix) return fail('Take out what is in the bowl first'); o.shape = shape; return { ok: true, msg: '' }; }
// flour from a pocket; a fresh crop goes in as something in the dough
export function addToBowl(state, x, y, slotIndex, n = Infinity) { if (bowlAt(state, x, y)?.mix) return fail('The bowl is set for cake');
  const o = bowlAt(state, x, y), it = state.inventory.slots[slotIndex], BW = K().bowl; if (!o) return fail(''); if (!mixing(o)) return fail('It is kneaded: what is in stays in');
  if (it?.kind === 'flour') { const room = BW.flour - sum(o.flour); if (room <= 0) return fail(`The bowl holds ${BW.flour} flour`); const k = Math.min(n, it.qty, room); put(o.flour = o.flour || [], it, k, state.minutes); removeFromSlot(state.inventory, slotIndex, k); return { ok: true, msg: '', float: `+${k} flour` }; }
  { const no = meatRefusal(it, false); if (no) return fail(no); }   // Build 355
  if (isIngredient(it) || it?.kind === 'butter' || it?.kind === 'egg') { if (!sum(o.flour)) return fail('Flour first'); if (isSpoiled(it, state.minutes)) return fail('It has gone off: that is for the compost'); const room = BW.extra - sum(o.extra); if (room <= 0) return fail(`${BW.extra} crops to a dough at most`); const k = Math.min(n, it.qty, room); put(o.extra = o.extra || [], it, k, state.minutes); removeFromSlot(state.inventory, slotIndex, k); return { ok: true, msg: '', float: `+${k}` }; }
  const pantry = { sugar: 'sugar', yeast: 'yeast', salt: 'salt' }[it?.kind]; if (pantry) return addPinch(state, x, y, pantry, 1);
  return fail('Flour, yeast, salt, sugar, an egg, or a few crops');
}
export function takeFromBowl(state, x, y, part, i) {
  const o = bowlAt(state, x, y), p = o?.[part]?.[i]; if (!p || !['flour', 'extra'].includes(part)) return fail(''); if (!mixing(o)) return fail('It is kneaded: what is in stays in');
  const left = addItem(state.inventory, part === 'flour' ? flourItem(state, p) : ingItem(state, p)); if (left === p.qty) return fail('No pocket free'); if (left) p.qty = left; else o[part].splice(i, 1); return { ok: true, msg: '' };
}
export function addPinch(state, x, y, what, n = 1) {
  const o = bowlAt(state, x, y); if (!o || !['sugar', 'yeast', 'salt'].includes(what)) return fail(''); if (!mixing(o)) return fail('It is kneaded: what is in stays in'); if (!sum(o.flour)) return fail('Flour first');
  let k = 0; while (k < n && (o[what] || 0) < 12) { const it = what === 'sugar' ? grabSugar(state) : takeOne(state, what); if (!it) break; if (what === 'sugar') sugAdd(o, 'sugs', it, 1); o[what] = (o[what] || 0) + 1; k++; }
  return k ? { ok: true, msg: '' } : fail((o[what] || 0) >= 12 ? 'Plenty in' : { sugar: 'No sugar: the sugar works makes it from root crops', yeast: 'No yeast: grow some in the crock', salt: 'No salt: order some at the Kitchen supplies sign' }[what]);
}
export function takePinch(state, x, y, what) {
  const o = bowlAt(state, x, y); if (!o || !o[what] || !['sugar', 'yeast', 'salt'].includes(what)) return fail(''); if (!mixing(o)) return fail('It is kneaded: what is in stays in');
  if (what === 'sugar') return giveSugar(state, o, 'sugar', 'sugs', 1) ? { ok: true, msg: '' } : fail('No pocket free');
  if (addItem(state.inventory, { kind: what, qty: 1 })) return fail('No pocket free'); o[what]--; return { ok: true, msg: '' };
}
export function pourWater(state, x, y) {
  const o = bowlAt(state, x, y); if (!o) return fail(''); if (!mixing(o)) return fail('It is kneaded: what is in stays in'); if (!sum(o.flour)) return fail('Flour first'); if ((o.water || 0) >= 16) return fail('It would spill over');
  if (state.can.water < 1) return fail('The can is empty. Fill it at the well.'); state.can.water--; o.water = (o.water || 0) + 1; return { ok: true, msg: '', float: '+1 cup' };
}
// Build 258: the usual: the water the flour drinks, a spoon of salt to four flour and of yeast to six, as far as they are to
// hand. Says what it couldn't find.
export function usualDough(state, x, y) {
  const o = bowlAt(state, x, y), n = sum(o?.flour); if (!o) return fail(''); if (!n) return fail('Flour first'); if (!mixing(o)) return fail('It is kneaded: what is in stays in');
  const B = breadOf(o), soak = o.flour.reduce((a, f) => a + flourOf(state, state.species[f.species])[1] * f.qty, 0), want = Math.round(soak * (B.water[0] + B.water[1]) / 2) - milkCups(o.extra), short = [];   // Build 362: milk in it stands for some of the water
  while ((o.water || 0) < want && state.can.water >= 1) { state.can.water--; o.water = (o.water || 0) + 1; } if ((o.water || 0) < want) short.push(`${want - (o.water || 0)} more cups of water`);
  for (const [k, w] of [['salt', Math.round(n / 4)], ['yeast', B.lift[0] ? Math.max(1, Math.round(n / 6)) : 0]]) { while ((o[k] || 0) < w && takeOne(state, k)) o[k] = (o[k] || 0) + 1; if ((o[k] || 0) < w) short.push(k); }
  return { ok: true, msg: short.length ? `Still wants ${short.join(', ')}` : '' };
}
export function pourOff(state, x, y) { const o = bowlAt(state, x, y); if (!o || !o.water) return fail(''); if (!mixing(o)) return fail('It is kneaded: what is in stays in'); o.water--; return { ok: true, msg: '' }; }
export function kneadDough(state, x, y) {
  const o = bowlAt(state, x, y), BW = K().bowl; if (!o) return fail(''); if (sum(o.flour) < BW.perBag) return fail(`${BW.perBag} flour at least`); if (!o.water) return fail('Dry flour: pour some water in');
  if ((o.knead || 0) >= 100) return fail('Kneaded smooth'); o.knead = Math.min(100, (o.knead || 0) + 100 / BW.knead); if (o.knead >= 100) { o.proof = 0; o.riseMins = 0; } return { ok: true, msg: o.knead >= 100 ? (o.yeast ? 'Kneaded smooth: now it rises' : 'Kneaded smooth: onto a tray when you like') : '' };
}
// the dough rises by its yeast, while you are up and about; overnight it rests in the cool
export const riseRate = o => { const n = sum(o.flour); return n && o.yeast ? 0.3 * Math.sqrt(o.yeast / n * 12) : 0; };   // per game minute
export function riseTick(state, dtMinutes) { for (const { t } of bowlTiles(state)) { const o = t.obj; if ((o.knead || 0) < 100 || !o.yeast || (o.proof || 0) >= 150) continue; o.proof = Math.min(150, (o.proof || 0) + riseRate(o) * dtMinutes); o.riseMins = (o.riseMins || 0) + dtMinutes; } }
const DOUGH = ['shape', 'flour', 'extra', 'water', 'salt', 'yeast', 'sugar', 'sugs', 'knead', 'proof', 'riseMins'];
export function ontoTray(state, x, y) {
  const o = bowlAt(state, x, y); if (!o) return fail(''); if ((o.knead || 0) < 100) return fail('Knead it first');
  const d = Object.fromEntries(DOUGH.filter(k => o[k] != null).map(k => [k, o[k]])), J = judgeBread(state, d); d.shape = d.shape || 'loaf';
  if (!hasRoom(state.inventory, { kind: 'tray', qty: 1 })) return fail('No pocket free for the tray'); addItem(state.inventory, { kind: 'tray', name: J.name, dough: d, tint: mixTint(state, d.flour), qty: 1 });
  for (const k of DOUGH) if (k !== 'shape') delete o[k]; if (d.shape === 'pastry') return { ok: true, msg: `Pastry for ${J.bags} ${J.bags === 1 ? 'pie' : 'pies'}: fill it on the cutting board`, float: 'Pastry' };   // Build 294
  return { ok: true, msg: `${J.bags} ${J.bags === 1 ? 'bag' : 'bags'}' worth on the tray: into the oven with it`, float: 'On a tray' };
}
export function emptyBowl(state, x, y) {   // thrown out: the compost's
  const o = bowlAt(state, x, y); if (!o || !sum(o.flour)) return fail(''); const n = Math.max(1, Math.ceil(sum(o.flour) / 4)); if (!hasRoom(state.inventory, { kind: 'withered', qty: n })) return fail('No pocket free');
  addItem(state.inventory, { kind: 'withered', qty: n }); for (const k of DOUGH) if (k !== 'shape') delete o[k]; return { ok: true, msg: 'Thrown out: it will do for the compost' };
}

// ---------- the oven ----------
export const ovenTiles = state => objTiles(state, 'oven');
export function trayIn(state, x, y, slotIndex) {
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'oven') return fail(''); if (it?.kind !== 'tray') return fail('A tray of dough from the mixing bowl'); if (isPastry(it)) return fail('Fill it on the cutting board first'); if (isFrozen(it, state.minutes)) return fail('Frozen hard: let it thaw');
  if (o.tray || o.ready) return fail(o.ready ? 'Bag what is in it first' : 'There is a tray in it'); o.tray = { ...it.dough, baked: 0, bakeMins: 0, heatMins: 0 }; removeFromSlot(state.inventory, slotIndex, 1); return { ok: true, msg: '', float: 'In the oven' };
}
// Build 394: an egg beaten and brushed over the dough (or the pie) in the oven before it bakes: a glossy golden crust
export function eggWash(state, x, y, slotIndex = null) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'oven' || !o.tray) return fail('A tray in the oven first'); if (o.tray.baked > 0) return fail('Too late: it is baking'); if (o.tray.wash) return fail('Washed already'); if (isCakeTray(o.tray)) return fail('Cake wants no egg wash');
  const i = slotIndex != null && state.inventory.slots[slotIndex]?.kind === 'egg' ? slotIndex : state.inventory.slots.findIndex(it => it?.kind === 'egg'); if (i < 0) return fail('An egg from the coop');
  removeFromSlot(state.inventory, i, 1); o.tray.wash = 1; return { ok: true, msg: '', float: 'Egg wash' };
}
export function trayOut(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'oven' || !o.tray) return fail(''); if (o.tray.baked > 0) return fail('It is baking: take the bread out instead'); if (isCakeTray(o.tray)) return tinOut(state, o); const J = o.tray.pie ? judgePie(state, o.tray) : judgeBread(state, o.tray);
  const { baked, bakeMins, heatMins, ...d } = o.tray; if (addItem(state.inventory, { kind: 'tray', name: J.name, dough: d, tint: mixTint(state, d.flour), qty: 1 })) return fail('No pocket free'); o.tray = null; return { ok: true, msg: '' };
}
export function setOven(state, x, y, h) { const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'oven' || !(h >= 0 && h < K().oven.heats.length)) return fail(''); if (h && !o.tray) return fail('Put a tray in first'); if (h && o.burnt) return fail('Scrape it out first'); o.heat = h; state.lineRev = (state.lineRev || 0) + 1; return { ok: true, msg: '' }; }
export function bakeTick(state, dtMinutes) {
  for (const { x, y, t } of ovenTiles(state)) { const o = t.obj; if (!o.heat || !o.tray || o.burnt || !machinePowered(state, x, y)) continue;
    const H = ovenHeat(o), d = o.tray; d.baked = Math.min(100, d.baked + H.rate * (d.pie ? lidBake(d.pie.lid) : 1) * dtMinutes); d.bakeMins += dtMinutes; d.heatMins += o.heat * dtMinutes; if (d.baked >= 100) { o.burnt = true; o.heat = 0; state.lineRev = (state.lineRev || 0) + 1; } }
}
// into the recipe book, by hand or machine
export function noteBread(state, J, d, colours, from, auto = false) {
  const B = ensureKitchen(state).book, e = B[J.name] || (B[J.name] = { dish: d.shape, made: 0, best: -1, day: dayOf(state) });
  e.made += J.bags; const mix = { flour: J.n, water: r2(d.water || 0), salt: d.salt || 0, yeast: d.yeast || 0, sugar: d.sugar || 0, extra: J.ex, proof: Math.round(d.proof || 0), baked: Math.round(d.baked), heat: Math.round(d.heatMins / Math.max(1, d.bakeMins)), shape: d.shape, wet: Math.round(J.feel / ((breadOf(d).water[0] + breadOf(d).water[1]) / 2) * 100), flours: partsOf(d.flour), crops: partsOf(d.extra) }; noteBatch(state, J, J.bags, mix, { colours, from }, auto, d.shape); if (!e.pin && J.score > (e.score ?? -1)) { e.score = J.score; e.best = J.grade; e.note = J.note; e.each = J.each; e.mix = mix; } e.last = Math.round(state.minutes); e.colours = colours; e.from = from; pruneBook(state);
}
export function breadOut(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'oven' || !o.tray) return fail('Nothing in it'); if (o.burnt) return fail('Burnt: scrape it out'); if (!(o.tray.baked > 0)) return fail('It hasn\'t baked yet: turn the heat on');
  const d = o.tray; if (isCakeTray(d)) return layersOut(state, o); if (d.pie) return pieOut(state, o, d);   // Build 294
  const J = judgeBread(state, d); o.heat = 0; o.tray = null; state.lineRev = (state.lineRev || 0) + 1;
  o.ready = { ...bite(J), dish: d.shape, name: J.name, grade: J.grade, each: J.each, raw: J.bags ? r2(J.raw / J.bags) : 0, bags: J.bags, made: state.minutes, note: J.note, colours: breadColours(state, d), from: lead(d.flour).concat(lead(d.extra)).map(it => it.species) };
  noteBread(state, J, d, o.ready.colours, o.ready.from);
  return { ok: true, msg: J.grade ? `${GRADES[J.grade].word} ${J.name}: ${J.bags} to bag, ${formatMoney(J.each)} each` : `Poor ${J.name}: the grocer won't have it` };
}
// Build 294: a pie out of the oven, judged as a pie
function pieOut(state, o, d) {
  const J = judgePie(state, d); o.heat = 0; o.tray = null; state.lineRev = (state.lineRev || 0) + 1;
  o.ready = { ...bite(J), dish: 'pie', name: J.name, grade: J.grade, each: J.each, raw: J.pies ? r2(J.raw / J.pies) : 0, bags: J.pies, made: state.minutes, note: J.note, colours: pieColours(state, d), lid: J.lid, from: lead(d.pie.fill).map(it => it.species) };
  notePie(state, J, d, o.ready.colours);
  return { ok: true, msg: J.grade ? `${GRADES[J.grade].word} ${J.name}: ${J.pies} to box, ${formatMoney(J.each)} each` : `Poor ${J.name}: the grocer won't have it` };
}
export function bagIt(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj, R = o?.kind === 'oven' && o.ready; if (!R) return fail('Nothing ready to bag'); const pie = R.dish === 'pie', box = pie ? 'piebox' : 'breadbag';   // Build 294: pies go in pie boxes
  if (!toHand(state, box)) return fail(pie ? 'No pie boxes: order some at the Kitchen supplies sign' : 'No bread bags: order some at the Kitchen supplies sign');
  const it = { kind: 'dish', dish: R.dish, name: R.name, grade: R.grade, each: r2(R.each * masteryMult(state, R.dish)), mt: masteryTier(state, R.dish), raw: R.raw, colours: R.colours, ...(R.lid ? { lid: R.lid } : {}), label: labelOf(state), ...biteOf(R), made: R.made ?? state.minutes, qty: 1 }; let made = 0;
  while (made < R.bags && takeOne(state, box)) { if (addItem(state.inventory, { ...it })) { addItem(state.inventory, { kind: box, qty: 1 }); break; } made++; }
  if (!made) return fail(pie ? 'No pocket free for the pies' : 'No pocket free for the bread'); R.bags -= made; if (!R.bags) o.ready = null;
  return { ok: true, msg: o.ready ? `${made} ${pie ? 'boxed' : 'bagged'}: ${o.ready.bags} more wait in the oven` : '', float: `${made} ${pie ? 'boxed' : 'bagged'}` };
}
export function scrapeOven(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'oven' || !o.burnt) return fail(''); const n = Math.max(1, Math.ceil(sum(o.tray?.flour) / 4)); if (!hasRoom(state.inventory, { kind: 'withered', qty: n })) return fail('No pocket free');
  addItem(state.inventory, { kind: 'withered', qty: n }); o.tray = null; o.burnt = false; return { ok: true, msg: 'Scraped out: it will do for the compost', float: 'Scraped' };
}
export function bedtimeOvens(state) { let n = 0; for (const { t } of ovenTiles(state)) if (t.obj.heat) { t.obj.heat = 0; n++; } if (n) state.lineRev = (state.lineRev || 0) + 1; return n; }

// ---------- colours ----------
// a flour's colour: wheat cream, barley brown, corn yellow; and what a bread made of them bakes to, [crust, fleck]
const TINT = { wheat: [38, 0.5, 0.8], barley: [30, 0.35, 0.62], corn: [47, 0.75, 0.68] };
const tintOf = (state, sp, depth = 0) => {
  const key = Object.keys(WILD_NAMES).find(k => WILD_NAMES[k] === sp?.name?.replace(/^Wild /, '').replace(/ \(sterile\)$/, '')) || sp?.base; if (TINT[key]) return TINT[key];
  if (sp?.parents?.length && depth < 20) { const ps = sp.parents.map(id => state.species[id]).filter(Boolean).map(p => tintOf(state, p, depth + 1)); if (ps.length) return [0, 1, 2].map(i => ps.reduce((a, p) => a + p[i], 0) / ps.length); }
  return [36, 0.45, 0.72];
};
export const flourTint = (state, sp) => tintOf(state, sp);
export function mixTint(state, flour) { const n = sum(flour); if (!n) return [38, 0.4, 0.85]; return [0, 1, 2].map(i => flour.reduce((a, f) => a + tintOf(state, state.species[f.species])[i] * f.qty, 0) / n); }
export function breadColours(state, d) {
  const [h, s, l] = mixTint(state, d.flour), b = d.baked || 0, k = clamp(b / 100), crust = [Math.max(18, h - 8 * k), Math.min(0.85, s + 0.25 * k), Math.max(0.12, l - 0.42 * k)], ex = lead(d.extra)[0], g = ex && state.species[ex.species]?.genome;
  return g ? [crust, g.traits?.golden ? [45, 0.95, 0.5] : [g.hue1 ?? 0, g.sat1 ?? 0.6, g.light1 ?? 0.5]] : [crust];
}

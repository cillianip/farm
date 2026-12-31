// The kitchen's machines (Build 254): each does one hand station's job, fed and emptied by belt, by the same rules. What
// comes in is what it makes: a machine is set to amounts and timing, never to an ingredient, so a new dish is a new feed.
// Missing something it needs, it waits under a sign and says what. Sugar, jars and bags (and what else isn't grown) also come out
// of the field chests on its power line, like a planter's seeds.
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { addItem, removeFromSlot, itemKey, asPile } from './items.js';
import { objTiles, machinePowered, storesFor, heldCount, pipeFed } from './sim.js';
import { judgeBread, breadOf, flourOf, riseRate, mixTint, breadColours, noteBread, lead, flourItem, milkCups, eggsInDough } from './bakery.js';
import { sugAdd, sugTake, sugFirst, named, giveSugar } from './sugar.js';   /* 796 */
import { recipeOf, addPile, ensureKitchen, partsOf, cutQuick, choppedItem, ingItem, judge, noteDish, potColours, labelOf, leadOf, judgeSoup, soupTick, soupColours, croutonOk, bite, biteOf, meatRefusal, topsOf } from './kitchen.js';
import { isSpoiled, isFrozen, isPoor } from './cold.js';
import { packetOf } from './dairy.js';   // Build 396
import { judgePie, pieColours, notePie, LID_ORDER, piesOf, lidBake } from './pie.js';   // Build 296

const K = () => CONFIG.kitchen;
const fail = msg => ({ ok: false, msg });
const sum = list => (list || []).reduce((a, it) => a + it.qty, 0);
export const FACTORY = ['kettle', 'packer', 'mixer', 'proofer', 'tunnel', 'vat', 'chopper', 'stockpot', 'piefill'];
export const factoryTiles = state => FACTORY.flatMap(k => objTiles(state, k));
// what rides a belt besides crops: the item itself, carried in the pile as `g`
export const goodsPile = (it, qty = it.qty) => { const { qty: _, ...g } = it; if (g.kind === 'tray' && !g.id) g.id = 't' + Math.random().toString(36).slice(2, 9); return { species: '', q: 0, qty, product: 'goods', g }; };
export const GOODS = ['chopped', 'flour', 'sugar', 'yeast', 'salt', 'dish', 'loose', 'tray', 'slice', 'jar', 'breadbag', 'tub', 'piebox', 'butter', 'bpaper'];   // Build 396: plain butter, and its paper
export const ridesBelt = it => !!it && (it.kind === 'crop' || it.kind === 'product' || it.kind === 'egg' || it.kind === 'milk' || it.kind === 'meat' || GOODS.includes(it.kind));
export const packOf = dish => dish === 'jam' ? 'jar' : dish === 'soup' ? 'tub' : dish === 'pie' ? 'piebox' : dish === 'butter' ? 'bpaper' : 'breadbag';   // what a dish is sold in
const PACK_BOX = { jar: 'jars', breadbag: 'bags', tub: 'tubs', piebox: 'pieboxes', bpaper: 'papers' }, PACK_WORD = { jar: 'jars', breadbag: 'bread bags', tub: 'tubs', piebox: 'pie boxes', bpaper: 'butter paper' }, boxOf = dish => PACK_BOX[packOf(dish)];
export const dishOf = g => g?.kind === 'butter' ? 'butter' : g?.dish;   // Build 396: a block of butter is packed like a dish, in paper
const at = (state, x, y, kind) => { const o = tileAt(state.world, x, y)?.obj; return o && (kind ? o.kind === kind : FACTORY.includes(o.kind)) ? o : null; };
// out of the chests on its line: up to n of a kind. Looked for at most every few minutes
export function fromStores(state, x, y, kind, n, ok = () => true, note = null) {
  if (n <= 0) return 0; let got = 0;
  for (const ch of storesFor(state, x, y)) for (let i = 0; i < ch.slots.length && got < n; i++) { const it = ch.slots[i]; if (it?.kind !== kind || !ok(it)) continue; const k = Math.min(n - got, it.qty); if (note) note(it, k); removeFromSlot(ch, i, k); got += k; }
  return got;
}
// Build 794 (Cillian: 'the chest is eating my jars'): which kitchen machines help themselves from this chest, and what each has of it now
const BOXES = { jars: 'jars', bags: 'bread bags', tubs: 'tubs', pieboxes: 'pie boxes', papers: 'butter paper', sugarBox: 'sugar', saltBox: 'salt', salt: 'salt', yeast: 'yeast' };
export function takersOf(state, chest) {
  const c = state.world.tiles.findIndex(t => t.obj === chest); if (c < 0) return []; const w = state.world.w, out = [];
  for (const kind of ['packer', 'kettle', 'stockpot', 'mixer', 'vat', 'piefill']) for (const { x, y, t } of objTiles(state, kind)) if (storesFor(state, x, y).includes(chest)) out.push({ kind, has: Object.entries(BOXES).filter(([k]) => t.obj[k] > 0 && !(k === 'salt' && kind !== 'mixer')).map(([k, word]) => `${Math.floor(t.obj[k])} ${word}`) });
  return out;
}
function stock(state, x, y, o, key, kind, cap, ok) { if ((o[key] || 0) >= cap / 2 || (o.looked?.[key] ?? -99) > state.minutes - 5) return; o.looked = { ...(o.looked || {}), [key]: state.minutes }; o[key] = (o[key] || 0) + fromStores(state, x, y, kind, cap - (o[key] || 0), ok, kind === 'sugar' ? (it, k) => sugAdd(o, 'boxSugs', it, k) : null); }
// taking goods of one kind off a belt into a box on the machine
function boxTake(o, key, kind, cap, load, ok = () => true) { let moved = 0; for (let i = 0; i < load.length;) { const it = load[i], room = cap - (o[key] || 0); if (it.g?.kind !== kind || !ok(it.g) || room <= 0) { i++; continue; } const k = Math.min(room, it.qty); o[key] = (o[key] || 0) + k; if (kind === 'sugar') sugAdd(o, 'boxSugs', it.g, k); it.qty -= k; moved += k; if (!it.qty) load.splice(i, 1); else i++; } return moved; }
const wait = msg => ({ k: 'wait', msg }), stop = msg => ({ k: 'stop', msg });
export const needOf = o => o?.need || null;
function push(o, pile) { o.out = o.out || []; const key = itemKey(pile.g), have = o.out.find(p => p.g && itemKey(p.g) === key && p.g.kind !== 'tray'); if (have) have.qty += pile.qty; else o.out.push(pile); }

// ---------- the jam kettle ----------
// what each machine can be set to: [as it comes, least, most]. Wetness is how the dough should feel, 100 just right: the water for it depends on the flour
export const SETTINGS = {
  kettle: { s0: [0, 0, 24], s1: [0, 0, 24], s2: [0, 0, 24], s3: [0, 0, 24], batch: [24, 2, 24], sugar: [6, 0, 24], heat: [2, 1, 3], until: [78, 50, 95] },
  mixer: { s0: [0, 0, 12], s1: [0, 0, 12], s2: [0, 0, 12], s3: [0, 0, 12], extra: [0, 0, 12], wet: [100, 60, 140], salt: [3, 0, 8], yeast: [2, 0, 8], sugar: [0, 0, 8] },
  // Build 301: the proofer's rest: hours a risen tray waits in the cool before it goes on (a night in the fridge, near enough)
  proofer: { until: [98, 20, 110], rest: [0, 0, 12] }, tunnel: { heat: [2, 1, 3], until: [72, 40, 95] }, packer: {}, vat: {}, chopper: { size: [1, 1, 3] },
  piefill: { s0: [0, 0, 12], s1: [0, 0, 12], s2: [0, 0, 12], s3: [0, 0, 12], batch: [12, 3, 12], sugar: [0, 0, 12], lid: [1, 0, 3], rest: [0, 0, 12] },   // Build 301: rest: hours the pastry rests in it, cool, before it is filled   // Build 296: crops a tray, by belt if you like; spoons of sugar; the lid (closed, vented, lattice, open)
  // Build 263: the soup kettle. water: cups for each crop, in hundredths; croutons: day-old slices a batch; mins: how long it simmers
  stockpot: { s0: [0, 0, 24], s1: [0, 0, 24], s2: [0, 0, 24], s3: [0, 0, 24], batch: [24, 2, 24], water: [100, 40, 200], salt: [6, 0, 12], croutons: [0, 0, 12], heat: [2, 1, 3], mins: [45, 10, 360], blend: [0, 0, 1] },
};
export const factorySet = o => ({ ...Object.fromEntries(Object.entries(SETTINGS[o?.kind] || {}).map(([k, [d]]) => [k, d])), ...(o?.set || {}) });
export const kettleSet = factorySet;
// Build 257: how many crops a batch takes, and how many of them by each side, if it is set to split them by belt
export const sideSum = o => { const S = factorySet(o); return (S.s0 || 0) + (S.s1 || 0) + (S.s2 || 0) + (S.s3 || 0); };
const POTS = ['kettle', 'stockpot', 'piefill'];
export const cropsWanted = o => { const S = factorySet(o), cap = SETTINGS[o.kind].s0[2]; return Math.min(cap, sideSum(o) || (POTS.includes(o.kind) ? S.batch : S.extra)); };
const listOf = o => POTS.includes(o.kind) ? o.pot = o.pot || [] : o.extra = o.extra || [];
function takeCrops(state, o, load, side) {   // off a belt (or by hand, side null): as many as the batch, and that side, still want
  let moved = 0; const split = sideSum(o) > 0, S = factorySet(o), list = listOf(o), got = o.got = o.got || {};
  for (let i = 0; i < load.length;) {
    const it = load[i]; if (it.g?.kind === 'flour' || !ingOf(state, it, 1, o.kind)) { i++; continue; }
    const left = cropsWanted(o) - sum(list), k0 = side != null ? side : split ? [0, 1, 2, 3].find(j => (S['s' + j] || 0) > (got[j] || 0)) : null; if (left <= 0 || (split && k0 == null)) break;
    const k = Math.min(left, it.qty, split ? (S['s' + k0] || 0) - (got[k0] || 0) : Infinity); if (k <= 0) break; addPile(list, ingOf(state, it, k, o.kind), state.minutes); if (k0 != null) got[k0] = (got[k0] || 0) + k; it.qty -= k; moved += k; if (!it.qty) load.splice(i, 1); else if (side != null) i++;
  }
  return moved;
}
const SIDE = ['north', 'east', 'south', 'west'];
function shortOf(o) { const n = cropsWanted(o), have = sum(listOf(o)); if (have >= n) return null; const S = factorySet(o), j = sideSum(o) ? [0, 1, 2, 3].find(j => (S['s' + j] || 0) > (o.got?.[j] || 0)) : null; return j != null ? `crops off the ${SIDE[j]} belt: ${o.got?.[j] || 0} of ${S['s' + j]}` : `crops: ${have} of ${n}`; }
export function setFactory(state, x, y, key, v) { const o = at(state, x, y), L = SETTINGS[o?.kind]?.[key]; if (!L) return fail(''); o.set = { ...factorySet(o), [key]: Math.max(L[1], Math.min(L[2], Math.round(v))) }; delete o.like; if (key === 'heat') state.lineRev = (state.lineRev || 0) + 1; return { ok: true, msg: '' }; }
export const setKettle = setFactory;
export const kettleHeat = o => K().heats[kettleSet(o).heat];
// the batch as it will be: what is in the pot now, the sugar and the timing it is set to
export const kettleJudge = (state, o) => { const s = kettleSet(o); return judge(state, { dish: 'jam', pot: o.pot || [], sugar: o.done > 0 ? o.sugar || 0 : s.sugar * Math.min(1, sum(o.pot) / Math.max(1, cropsWanted(o))), sugs: o.done > 0 ? o.sugs : o.boxSugs, done: Math.max(o.done || 0, s.until), slowShare: o.allMins ? (o.slowMins || 0) / o.allMins : s.heat === 1 ? 1 : 0 }); };
// Build 793: a whole batch as it is set now, of what is in the pot (or, with an amount for each belt, of what each brings). What
// is cooking keeps the crops and sugar it went in with, so the settings are judged on the next one
export function kettleNext(state, x, y) {
  const o = at(state, x, y, 'kettle'), s = kettleSet(o), n = sum(o.pot), want = cropsWanted(o); let pot = n ? o.pot.map(p => ({ ...p, qty: p.qty * want / n })) : [];
  if (sideSum(o) > 0) { const by = [0, 1, 2, 3].filter(j => s['s' + j] > 0).map(j => [beltCrop(state, x, y, j), s['s' + j]]); if (by.every(([c]) => c)) pot = by.map(([species, qty]) => { const had = (o.pot || []).find(p => p.species === species); return { ...(had || { species, q: 0 }), qty }; }); }
  return judge(state, { dish: 'jam', pot, sugar: s.sugar, sugs: o.boxSugs, done: s.until, slowShare: s.heat === 1 ? 1 : 0 });
}
// an ingredient as a belt brings it: a crop, or chopped (off a chopper); null for anything else
// Build 355: or a cut of chicken: breasts and legs for the soup kettle, the mixer and the pie filler, bones for the soup kettle only, never jam
// Build 395: or eggs (off a belt from the coop) and butter (by hand), for the mixer only (811: eggs for the soup kettle too)
const meatOf = (state, it, qty, kind) => { const [, cut, level, f] = it.product.split(':'); return (it.made != null && isSpoiled({ kind: 'meat', made: it.made }, state.minutes)) || kind === 'kettle' || !['breast', 'leg', 'bones'].includes(cut) || (cut === 'bones' && kind !== 'stockpot') ? null : { species: it.species, q: it.q || 0, qty, meat: cut, level: +(level ?? 1), ...(f ? { f: +f } : {}), ...(it.made != null ? { made: it.made } : {}) }; };
const ingOf = (state, it, qty, kind) => it.product === 'egg' ? (kind === 'mixer' || kind === 'stockpot' ? { species: it.species, q: it.q || 0, qty, egg: 1, ...(kind === 'stockpot' ? { soft: 1 } : {}) } : null) : it.g?.kind === 'butter' ? (kind === 'mixer' && !isSpoiled(it.g, state.minutes) ? { species: it.g.species, q: it.g.q || 0, qty, butter: 1, ...(it.g.made != null ? { made: it.g.made } : {}) } : null) : it.product === 'milk' ? (kind === 'stockpot' || kind === 'mixer') && !(it.made != null && isSpoiled({ kind: 'milk', made: it.made }, state.minutes)) ? { species: it.species, q: it.q || 0, qty, milk: 1, soft: 1, ...(it.made != null ? { made: it.made } : {}) } : null : it.product?.startsWith?.('m:') ? meatOf(state, it, qty, kind) : it.g?.kind === 'chopped' ? (isSpoiled(it.g, state.minutes) ? null : { species: it.g.species, q: it.g.q || 0, qty, cut: 1, made: it.g.made, ...(it.g.size > 1 ? { size: it.g.size } : {}) }) : !it.product && state.species[it.species] ? { species: it.species, q: it.q || 0, qty } : null;
export function kettleTake(state, o, load, side = null) {
  let moved = boxTake(o, 'sugarBox', 'sugar', K().kettle.sugarBox, load); if (o.done > 0) return moved;
  return moved + takeCrops(state, o, load, side);
}
function kettleTick(state, x, y, o, dt) {
  const S = kettleSet(o); stock(state, x, y, o, 'sugarBox', 'sugar', K().kettle.sugarBox);
  if (!(o.done > 0)) {
    if (heldCount(o.out) >= K().kettle.out) return stop('Its way out is full: lay a belt leading away, or take the jam');
    { const m = shortOf(o); if (m) return wait('Waiting for ' + m); }
    if ((o.sugarBox || 0) < S.sugar) return stop(`Not enough sugar: it wants ${S.sugar}, it has ${o.sugarBox || 0}. Put some in a chest on its power line, or belt it in`);
    o.sugarBox = (o.sugarBox || 0) - S.sugar; o.sugar = S.sugar; o.sugs = named(sugTake(o, 'boxSugs', S.sugar)); if (!o.sugs.length) delete o.sugs; o.slowMins = 0; o.allMins = 0;
  }
  o.done = Math.min(100, (o.done || 0) + kettleHeat(o).rate * cutQuick(o.pot) * dt); o.allMins += dt; if (S.heat === 1) o.slowMins += dt;
  if (o.done >= S.until) {
    o.done = S.until; const J = kettleJudge(state, o), colours = potColours(state, o.pot), tops = topsOf(state, o.pot); noteDish(state, J, J.jars, colours, leadOf(o.pot).map(it => it.species), { crops: partsOf(o.pot), sugar: o.sugar || 0, heat: S.heat, until: S.until }, tops, true);
    push(o, goodsPile({ kind: 'loose', ...bite(J), dish: 'jam', name: J.name, grade: J.grade, each: J.each, raw: J.jars ? Math.round(J.raw / J.jars * 100) / 100 : 0, colours, tops }, J.jars)); o.last = { name: J.name, grade: J.grade, jars: J.jars, each: J.each }; o.pot = []; o.got = {}; o.sugar = 0; delete o.sugs; o.done = 0; o.slowMins = 0; o.allMins = 0;
  }
  return null;
}
// ---------- the packer ----------
export const packed = (state, g) => g.kind === 'butter' ? packetOf(state, g) : ({ kind: 'dish', ...biteOf(g), dish: g.dish, name: g.name, grade: g.grade, each: g.each, ...(g.raw != null ? { raw: g.raw } : {}), colours: g.colours, ...(g.tops ? { tops: g.tops } : {}), ...(g.lid ? { lid: g.lid } : {}), label: labelOf(state), ...(g.made != null ? { made: g.made } : {}) });
export function packerTake(state, o, load) {
  const P = K().packer; let moved = boxTake(o, 'jars', 'jar', P.box, load) + boxTake(o, 'bags', 'breadbag', P.box, load) + boxTake(o, 'tubs', 'tub', P.box, load) + boxTake(o, 'pieboxes', 'piebox', P.box, load) + boxTake(o, 'papers', 'bpaper', P.box, load);
  for (let i = 0; i < load.length;) { const it = load[i], room = P.holds - sum(o.box); if (room <= 0) break; if (it.g?.kind !== 'loose' && !(it.g?.kind === 'butter' && !isSpoiled(it.g, state.minutes))) { i++; continue; } const k = Math.min(room, it.qty), key = itemKey(it.g), h = (o.box = o.box || []).find(b => itemKey(b.g) === key); if (h) h.qty += k; else o.box.push({ ...it, qty: k }); it.qty -= k; moved += k; if (!it.qty) load.splice(i, 1); else i++; }   // Build 396: and blocks of butter, to wrap
  return moved;
}
function packerTick(state, x, y, o, dt) {
  const P = K().packer; stock(state, x, y, o, 'jars', 'jar', P.box); stock(state, x, y, o, 'bags', 'breadbag', P.box); if (o.box?.some(b => b.g?.dish === 'soup')) stock(state, x, y, o, 'tubs', 'tub', P.box); if (o.box?.some(b => b.g?.dish === 'pie')) stock(state, x, y, o, 'pieboxes', 'piebox', P.box); if (o.box?.some(b => b.g?.kind === 'butter')) stock(state, x, y, o, 'papers', 'bpaper', P.box);
  if (!sum(o.box)) { o.prog = 0; return wait('Waiting for something to pack'); } if (heldCount(o.out) >= P.out) return stop('Its way out is full: lay a belt leading away, or take what is packed');
  const good = o.box.filter(b => !isPoor(b.g)); if (!good.length) return stop(`Poor ${o.box[0].g.name}: the grocer won't have it. Take it out, or filter Poor food off before it`);
  const ready = good.find(b => o[boxOf(dishOf(b.g))] > 0); if (!ready) return stop(`No ${PACK_WORD[packOf(dishOf(good[0].g))]}: put some in a chest on its power line`);
  o.prog = (o.prog || 0) + P.perHour * dt / 60;
  while (o.prog >= 1 && heldCount(o.out) < P.out) { const b = o.box.find(b => !isPoor(b.g) && o[boxOf(dishOf(b.g))] > 0); if (!b) break; o.prog -= 1; o[boxOf(dishOf(b.g))]--; push(o, goodsPile(packed(state, b.g), 1)); b.qty--; if (!b.qty) o.box = o.box.filter(p => p.qty > 0); }
  return null;
}
// ---------- the mixer ----------
// Flour and whatever else comes in, water off the pipe under it, salt, yeast and sugar out of the chests: kneaded and onto a tray
export const mixerShape = o => o?.shape || 'loaf';
export function setMixerShape(state, x, y, shape) { const o = at(state, x, y, 'mixer'); if (!o || !['loaf', 'rolls', 'flat', 'pastry'].includes(shape)) return fail(''); delete o.like; o.shape = shape; return { ok: true, msg: '' }; }
const soakOf = (state, flour) => { const n = sum(flour); return n ? flour.reduce((a, f) => a + flourOf(state, state.species[f.species])[1] * f.qty, 0) / n : 0; };
// the dough as it is set: the water it takes follows the flour that came
export const mixerDough = (state, o) => { const S = factorySet(o), flour = o.flour || [], shape = mixerShape(o), B = breadOf({ shape }), mid = (B.water[0] + B.water[1]) / 2; return { shape, flour: flour.map(f => ({ ...f })), extra: (o.extra || []).map(e => ({ ...e })), water: Math.max(0, Math.round(sum(flour) * soakOf(state, flour) * mid * S.wet) / 100 - milkCups(o.extra) - eggsInDough(o.extra) * K().egg.cup),   /* Build 362: milk in it stands for water (Build 395: and an egg for half a cup) */ salt: S.salt, yeast: shape === 'pastry' ? 0 : S.yeast, sugar: S.sugar, ...(S.sugar && o.boxSugs ? { sugs: named(sugFirst(o.boxSugs, S.sugar)) } : {}) }; };   // Build 296: pastry takes no yeast
// the batch as it would be, full: what has come in so far, at the same proportions (for the panel, Build 261)
export const mixerPreview = (state, o) => { const M = K().mixer, n = sum(o.flour), e = sum(o.extra), want = cropsWanted(o); if (!n) return mixerDough(state, o); const up = (list, k) => (list || []).map(p => ({ ...p, qty: p.qty * k })); return mixerDough(state, { ...o, flour: up(o.flour, M.flour / n), extra: e && e < want ? up(o.extra, want / e) : o.extra }); };
const pileAdd = (list, species, q, n) => { const h = list.find(p => p.species === species && (p.q || 0) === q); if (h) h.qty += n; else list.push({ species, q, qty: n }); };
export function mixerTake(state, o, load, side = null) {
  const M = K().mixer; let moved = boxTake(o, 'salt', 'salt', M.box, load) + boxTake(o, 'yeast', 'yeast', M.box, load) + boxTake(o, 'sugarBox', 'sugar', M.box, load); if (o.prog > 0) return moved;
  o.flour = o.flour || []; o.extra = o.extra || [];
  for (let i = 0; i < load.length;) { const it = load[i], room = it.g?.kind === 'flour' ? M.flour - sum(o.flour) : 0; if (room <= 0) { i++; continue; } const k = Math.min(room, it.qty); pileAdd(o.flour, it.g.species, it.g.q || 0, k); it.qty -= k; moved += k; if (!it.qty) load.splice(i, 1); else i++; }
  return moved + takeCrops(state, o, load, side);
}
function mixerTick(state, x, y, o, dt) {
  const M = K().mixer, S = { ...factorySet(o), ...(mixerShape(o) === 'pastry' ? { yeast: 0 } : {}) }; for (const [key, kind] of [['salt', 'salt'], ['yeast', 'yeast'], ['sugarBox', 'sugar']]) if (S[key === 'sugarBox' ? 'sugar' : key]) stock(state, x, y, o, key, kind, M.box);   // Build 296: pastry takes no yeast
  if (!(o.prog > 0)) {
    if (heldCount(o.out) >= M.out) return stop('Its way out is full: lay a belt leading away to a proofer or an oven');
    if (sum(o.flour) < M.flour) return wait(`Waiting for flour: ${sum(o.flour)} of ${M.flour}`); { const m = shortOf(o); if (m) return wait('Waiting to stir in ' + m); }
    for (const [key, set, word] of [['salt', S.salt, 'salt'], ['yeast', S.yeast, 'yeast'], ['sugarBox', S.sugar, 'sugar']]) if ((o[key] || 0) < set) return stop(`Not enough ${word}: it wants ${set}, it has ${o[key] || 0}. Put some in a chest on its power line${word === 'salt' ? '' : ', or belt it in'}`);
    if (!pipeFed(state, x, y)) return stop('No water: run pipe from the well under it');
  }
  o.prog = (o.prog || 0) + dt; if (o.prog < M.minutes) return null;
  const d = mixerDough(state, o); o.salt -= S.salt || 0; o.yeast -= S.yeast || 0; o.sugarBox -= S.sugar || 0; sugTake(o, 'boxSugs', S.sugar || 0); for (const k of ['salt', 'yeast', 'sugarBox']) o[k] = Math.max(0, o[k] || 0); state.water = state.water || { pours: 0 }; state.water.pours += d.water;
  Object.assign(d, { knead: 100, proof: 0, riseMins: 0 }); const J = judgeBread(state, d); o.last = { name: J.name }; push(o, goodsPile({ kind: 'tray', name: J.name, dough: d, tint: mixTint(state, d.flour) }, 1)); o.flour = []; o.extra = []; o.got = {}; o.prog = 0; return null;
}
// ---------- the proofer ----------
// a warm cabinet: trays of dough rise in it, each goes on when it has risen as far as set (one with no yeast straight away)
// Build 395: eggs off a belt into the tunnel oven's box, one to wash each tray as it goes in
export const eggsHeld = o => sum(o?.eggBox);
const eggTake = (o, cap, load) => { let moved = 0; o.eggBox = o.eggBox || []; for (let i = 0; i < load.length;) { const it = load[i], room = cap - eggsHeld(o); if (it.product !== 'egg' || room <= 0) { i++; continue; } const k = Math.min(room, it.qty); pileAdd(o.eggBox, it.species, it.q || 0, k); it.qty -= k; moved += k; if (!it.qty) load.splice(i, 1); else i++; } return moved; };
const traysTake = (o, cap, load, ok = () => true) => { let moved = 0; o.trays = o.trays || []; for (let i = 0; i < load.length;) { const it = load[i]; if (it.g?.kind !== 'tray' || !ok(it.g) || o.trays.length >= cap) { i++; continue; } o.trays.push(it.g); it.qty--; moved++; if (!it.qty) load.splice(i, 1); else i++; } return moved; };
export const trayDone = (o, g) => !g.dough.yeast || (g.dough.proof || 0) >= factorySet(o).until;
// Build 301: once risen, a tray rests in the cool as long as the proofer is set to (rising slowly, as in a fridge), and
// gains machineRest of what a night in the fridge gives
const rested = (o, g) => (g.restMins || 0) >= factorySet(o).rest * 60;
function prooferTick(state, x, y, o, dt) {
  o.trays = o.trays || []; for (const g of o.trays) { const d = g.dough; if (isFrozen(g, state.minutes)) continue; const done = trayDone(o, g), resting = done && factorySet(o).rest > 0;
    if (resting) { g.restMins = (g.restMins || 0) + dt; d.cold = (d.cold || 0) + dt * K().machineRest; }
    if (d.yeast) { d.proof = Math.min(150, (d.proof || 0) + riseRate(d) * (resting ? K().fridge.rise : 1) * dt); d.riseMins = (d.riseMins || 0) + dt; } }
  o.out = o.out || []; while (o.out.length < 2) { const i = o.trays.findIndex(g => trayDone(o, g) && rested(o, g)); if (i < 0) break; const { restMins, ...g } = o.trays.splice(i, 1)[0]; o.out.push(goodsPile({ ...g, qty: 1 })); }
  if (o.trays.some(g => trayDone(o, g) && rested(o, g))) return stop('Dough is ready and has no way out: lay a belt leading away to an oven'); return o.trays.length ? null : wait('Waiting for trays of dough');
}
// ---------- the belt oven ----------
export const tunnelHeat = o => K().oven.heats[factorySet(o).heat];
const bakedAs = (o, d) => { const S = factorySet(o); return { ...d, baked: Math.max(d.baked || 0, S.until), bakeMins: 1, heatMins: S.heat }; };
export const tunnelJudge = (state, o, g) => g.dough?.pie ? judgePie(state, bakedAs(o, g.dough)) : judgeBread(state, bakedAs(o, g.dough));
function tunnelTick(state, x, y, o, dt) {
  const T = K().tunnel, S = factorySet(o); o.trays = o.trays || []; let stuck = false;
  for (const g of o.trays) if (eggsHeld(o) > 0 && !g.dough.wash && !((g.dough.baked || 0) > 0)) { g.dough.wash = 1; o.eggBox[0].qty--; if (!o.eggBox[0].qty) o.eggBox.shift(); }   // Build 395: an egg wash on each tray going in, while it has eggs
  for (let i = 0; i < o.trays.length;) {
    const g = o.trays[i], d = g.dough; if ((d.baked || 0) < S.until) d.baked = Math.min(S.until, (d.baked || 0) + tunnelHeat(o).rate * (d.pie ? lidBake(d.pie.lid) : 1) * dt); if (d.baked < S.until) { i++; continue; } if (heldCount(o.out) >= T.out) { stuck = true; i++; continue; }
    const D = bakedAs(o, d); if (d.pie) { const J = judgePie(state, D), colours = pieColours(state, D); notePie(state, J, D, colours, true); push(o, goodsPile({ kind: 'loose', ...bite(J), dish: 'pie', name: J.name, grade: J.grade, each: J.each, raw: J.pies ? Math.round(J.raw / J.pies * 100) / 100 : 0, colours, lid: J.lid, made: state.minutes }, J.pies)); o.last = { name: J.name, grade: J.grade, jars: J.pies, each: J.each }; o.trays.splice(i, 1); continue; }   // Build 296: a tray of pies
    const J = judgeBread(state, D), colours = breadColours(state, D); noteBread(state, J, D, colours, lead(d.flour).concat(lead(d.extra)).map(it => it.species), true); push(o, goodsPile({ kind: 'loose', ...bite(J), dish: d.shape, name: J.name, grade: J.grade, each: J.each, raw: J.bags ? Math.round(J.raw / J.bags * 100) / 100 : 0, colours, made: state.minutes }, J.bags)); o.last = { name: J.name, grade: J.grade, jars: J.bags, each: J.each }; o.trays.splice(i, 1);
  }
  return stuck ? stop('Its way out is full: lay a belt leading away to a packer') : o.trays.length ? null : wait('Waiting for trays of dough');
}
// ---------- the yeast vat ----------
// Started with a few spoons from a crock, it grows on sugar and piped water, keeps some back to grow from and gives the rest
function vatTick(state, x, y, o, dt) {
  const V = K().vat; stock(state, x, y, o, 'sugarBox', 'sugar', V.sugarBox); if (!(o.yeast > 0)) return stop('Nothing growing in it: start it with a few spoons of yeast from a crock');
  o.out = o.out || []; const spare = Math.floor(o.yeast - V.keep + 1e-6); if (spare > 0 && heldCount(o.out) < 24) { const n = Math.min(spare, 24 - heldCount(o.out)); push(o, goodsPile({ kind: 'yeast' }, n)); o.yeast -= n; }
  if (o.yeast >= V.cap) return stop('Full of yeast: lay a belt leading away, or take some'); if (!(o.food > 0)) { if (!(o.sugarBox > 0)) return stop('No sugar: put some in a chest on its power line, or belt it in'); if (!pipeFed(state, x, y)) return stop('No water: run pipe from the well under it'); o.sugarBox--; sugTake(o, 'boxSugs', 1); o.food = V.perSugar; state.water = state.water || { pours: 0 }; state.water.pours += V.cups; }
  const g = Math.min(o.food, o.yeast * V.grow * dt / 60, V.cap - o.yeast); o.yeast += g; o.food -= g; return null;
}
// ---------- the chopper ----------
export function chopperTake(state, o, load) { let moved = 0; o.box = o.box || []; for (let i = 0; i < load.length;) { const it = load[i], room = K().chopper.holds - sum(o.box); if (room <= 0) break; if (it.product || !state.species[it.species]) { i++; continue; } const k = Math.min(room, it.qty); pileAdd(o.box, it.species, it.q || 0, k); it.qty -= k; moved += k; if (!it.qty) load.splice(i, 1); else i++; } return moved; }
// Build 263: set to chunks, diced or fine: the finer, the slower, as on the board
export const chopperRate = o => { const z = factorySet(o).size || 1; return K().chopper.perHour * K().chop.sizes[0] / K().chop.sizes[z - 1]; };
function chopperTick(state, x, y, o, dt) {
  const C = K().chopper, z = factorySet(o).size || 1; if (!sum(o.box)) { o.prog = 0; return wait('Waiting for crops'); } if (heldCount(o.out) >= C.out) return stop('Its way out is full: lay a belt leading away, or take what is chopped'); o.prog = (o.prog || 0) + chopperRate(o) * dt / 60;
  while (o.prog >= 1 && sum(o.box) && heldCount(o.out) < C.out) { o.prog -= 1; const b = o.box[0]; push(o, goodsPile(choppedItem(state, b.species, b.q, 1, state.minutes, z))); b.qty--; if (!b.qty) o.box.shift(); } return null;
}
// ---------- the soup kettle (Build 263) ----------
// Crops by belt, as many as the batch; water off the pipe under it, salt and day-old bread (for croutons) out of the chests on
// its line or off a belt. It simmers as long as it is set at the heat it is set to, and takes it off sooner if it starts to catch
export const potStarted = o => (o?.allMins || 0) > 0 || (o?.done || 0) > 0;
const stale = state => g => croutonOk(g, state.minutes);
export function stockpotTake(state, o, load, side = null) {
  const P = K().stockpot; let moved = boxTake(o, 'saltBox', 'salt', P.box, load) + boxTake(o, 'crumbs', 'slice', P.box, load, stale(state)); if (potStarted(o)) return moved;
  return moved + takeCrops(state, o, load, side);
}
// the batch as it would come out: what is in it now, filled up at the same mix, simmered for the rest of its time
export function stockpotJudge(state, o) {
  const S = factorySet(o), n = sum(o.pot), on = potStarted(o), k = on || !n ? 1 : cropsWanted(o) / n;
  const sim = { dish: 'soup', pot: (o.pot || []).map(p => ({ ...p, qty: p.qty * k })), water: on ? o.water || 0 : cropsWanted(o) * S.water / 100, salt: on ? o.salt || 0 : S.salt, croutons: on ? o.croutons || 0 : S.croutons, heat: S.heat, done: o.done || 0, allMins: o.allMins || 0, slowMins: o.slowMins || 0 };
  if (!n) return judgeSoup(state, sim); const H = K().heats[S.heat];
  while (sim.allMins < S.mins && !(sim.done > K().window[1])) { const d = Math.min(2, S.mins - sim.allMins); soupTick(sim, H, d); sim.allMins += d; if (S.heat === 1) sim.slowMins += d; }
  if (S.blend) for (const p of sim.pot) p.blend = 1; sim.slowShare = sim.allMins ? sim.slowMins / sim.allMins : 0; return judgeSoup(state, sim);
}
function stockpotTick(state, x, y, o, dt) {
  const P = K().stockpot, S = factorySet(o); stock(state, x, y, o, 'saltBox', 'salt', P.box); if (S.croutons) stock(state, x, y, o, 'crumbs', 'slice', P.box, stale(state));
  if (!potStarted(o)) {
    if (heldCount(o.out) >= P.out) return stop('Its way out is full: lay a belt leading away to a packer');
    { const m = shortOf(o); if (m) return wait('Waiting for ' + m); }
    if ((o.saltBox || 0) < S.salt) return stop(`Not enough salt: it wants ${S.salt}, it has ${o.saltBox || 0}. Put some in a chest on its power line, or belt it in`);
    if ((o.crumbs || 0) < S.croutons) return stop(`Not enough day-old bread for croutons: it wants ${S.croutons} stale slices, it has ${o.crumbs || 0}. Put some in a chest on its power line, or belt them in`);
    if (!pipeFed(state, x, y)) return stop('No water: run pipe from the well under it');
    const cups = Math.round(sum(o.pot) * S.water) / 100; o.water = cups; o.waterIn = cups; o.saltBox -= S.salt; o.salt = S.salt; o.crumbs = (o.crumbs || 0) - S.croutons; o.croutons = S.croutons; o.dish = 'soup'; o.done = 0; o.slowMins = 0; o.allMins = 0;
    state.water = state.water || { pours: 0 }; state.water.pours += cups / K().soup.pour;
  }
  o.heat = S.heat; soupTick(o, K().heats[S.heat], dt); o.allMins = (o.allMins || 0) + dt; if (S.heat === 1) o.slowMins = (o.slowMins || 0) + dt; o.slowShare = o.slowMins / o.allMins;
  if (o.allMins >= S.mins || (o.done || 0) > K().window[1]) {
    if (S.blend) for (const p of o.pot) p.blend = 1;   // Build 266: blended at the end, if it is set to
    const J = judgeSoup(state, o), colours = soupColours(state, o.pot), tops = topsOf(state, o.pot); noteDish(state, J, J.jars, colours, leadOf(o.pot).map(it => it.species), { crops: partsOf(o.pot), blend: S.blend, water: Math.round(o.waterIn || 0), salt: o.salt || 0, croutons: o.croutons || 0, heat: S.heat, mins: S.mins }, tops, true);
    if (J.jars) push(o, goodsPile({ kind: 'loose', ...bite(J), dish: 'soup', name: J.name, grade: J.grade, each: J.each, raw: J.jars ? Math.round(J.raw / J.jars * 100) / 100 : 0, colours, tops, made: Math.round(state.minutes) }, J.jars)); o.last = { name: J.name, grade: J.grade, jars: J.jars, each: J.each };
    o.pot = []; o.got = {}; o.salt = 0; o.croutons = 0; o.done = 0; o.slowMins = 0; o.allMins = 0; o.slowShare = 0; delete o.water; delete o.waterIn; delete o.dish;
  }
  return null;
}
// ---------- the pie filler (Build 296) ----------
// A tray of pastry off the mixer, the filling off belts (crops, chopped crops, jam straight off a kettle), sugar out of
// the chests on its line: it fills each pie, puts on the lid it is set to, and sends the tray on to a belt oven.
const pieJam = o => (o.jam || []).reduce((a, j) => a + j.qty, 0);
export const pieUnits = o => sum(o.pot) + pieJam(o) * K().pie.jarUnits;
export function piefillTake(state, o, load, side = null) {
  const C = K().piefill; let moved = boxTake(o, 'sugarBox', 'sugar', C.box, load) + traysTake(o, C.holds, load, g => g.dough?.shape === 'pastry' && !g.dough.pie && !isFrozen(g, state.minutes));
  for (let i = 0; i < load.length;) { const it = load[i], g = it.g; if (g?.kind !== 'loose' || g.dish !== 'jam' || cropsWanted(o) - pieUnits(o) < K().pie.jarUnits) { i++; continue; } const { qty, ...jar } = g, h = (o.jam = o.jam || []).find(j => itemKey(j) === itemKey(jar)); if (h) h.qty++; else o.jam.push({ ...jar, kind: 'dish', qty: 1 }); it.qty--; moved++; if (!it.qty) load.splice(i, 1); }
  if (cropsWanted(o) - pieUnits(o) > 0) { const want = o.set, room = cropsWanted(o) - pieUnits(o); o.set = { ...factorySet(o), batch: Math.min(factorySet(o).batch, sum(o.pot) + room) }; moved += takeCrops(state, o, load, side); o.set = want; if (!want) delete o.set; }
  return moved;
}
function piefillTick(state, x, y, o, dt) {
  const C = K().piefill, S = factorySet(o); if (S.sugar) stock(state, x, y, o, 'sugarBox', 'sugar', C.box); o.trays = o.trays || [];
  if (heldCount(o.out) >= C.out) return stop('Its way out is full: lay a belt leading away to a belt oven');
  if (!o.trays.length) { o.prog = 0; return wait('Waiting for a tray of pastry off a mixer set to Pastry'); }
  for (const t of o.trays) if ((t.restMins || 0) < S.rest * 60) { t.restMins = (t.restMins || 0) + dt; t.dough.rest = (t.dough.rest || 0) + dt * K().machineRest; }   // Build 301: resting, every tray in it at once
  if ((o.trays[0].restMins || 0) < S.rest * 60) return wait(`Resting the pastry: ${Math.floor((o.trays[0].restMins || 0) / 60)} of ${S.rest} hours`);
  const want = Math.min(cropsWanted(o), piesOf(o.trays[0].dough) * K().pie.fill); if (pieUnits(o) < want) { const m = shortOf(o); return wait(`Waiting for the filling: ${pieUnits(o)} of ${want}${m && sideSum(o) ? ' · ' + m : ''}`); }
  if ((o.sugarBox || 0) < S.sugar) return stop(`Not enough sugar: it wants ${S.sugar}, it has ${o.sugarBox || 0}. Put some in a chest on its power line, or belt it in`);
  o.prog = (o.prog || 0) + dt; if (o.prog < C.mins) return null;
  const { restMins, ...tray } = o.trays.shift(), pie = { fill: o.pot, jam: o.jam || [], sugar: S.sugar, ...(S.sugar && o.boxSugs ? { sugs: named(sugFirst(o.boxSugs, S.sugar)) } : {}), lid: LID_ORDER[S.lid] || 'vented' }; pie.hue = (pie.fill.length ? potColours(state, pie.fill)[0] : pie.jam[0]?.colours?.[0]) || null;
  const d = { ...tray.dough, pie }, J = judgePie(state, d); o.sugarBox -= S.sugar; sugTake(o, 'boxSugs', S.sugar); push(o, goodsPile({ kind: 'tray', name: J.name, dough: d, tint: tray.tint }, 1)); o.last = { name: J.name, grade: J.grade, jars: J.pies, each: J.each };
  o.pot = []; o.jam = []; o.got = {}; o.prog = 0; return null;
}
const TICK = { piefill: piefillTick, chopper: chopperTick, kettle: kettleTick, packer: packerTick, mixer: mixerTick, proofer: prooferTick, tunnel: tunnelTick, vat: vatTick, stockpot: stockpotTick };
export function factoryTick(state, dt, asleep = false) {
  for (const { x, y, t } of factoryTiles(state)) { const o = t.obj; if (asleep && o.kind !== 'vat') continue; if (o.off) { o.need = null; continue; } o.need = machinePowered(state, x, y) ? TICK[o.kind](state, x, y, o, dt) : stop('No power: the line under it needs a generator with power to spare'); }
}
// off a belt into whichever machine it ends at
const TAKE = { piefill: piefillTake, stockpot: stockpotTake, chopper: chopperTake, kettle: kettleTake, packer: packerTake, mixer: mixerTake, proofer: (s, o, load) => traysTake(o, K().proofer.holds, load), tunnel: (s, o, load) => eggTake(o, K().tunnel.eggs, load) + traysTake(o, K().tunnel.holds, load, g => !isFrozen(g, s.minutes) && !(g.dough?.shape === 'pastry' && !g.dough.pie)),   /* Build 296: pastry is filled first */ vat: (s, o, load) => boxTake(o, 'sugarBox', 'sugar', K().vat.sugarBox, load) + (o.yeast > 0 ? 0 : boxTake(o, 'yeast', 'yeast', K().vat.keep, load)) };
export const factoryTake = (state, o, load, side = null) => TAKE[o.kind](state, o, load, side);
// the van's crate at the end of a belt: what is packed and still good
export function dispatchTake(state, o, load) {
  let moved = 0; o.items = o.items || [];
  for (let i = 0; i < load.length;) { const it = load[i], room = K().dispatch.holds - sum(o.items); if (room <= 0) break; if (it.g?.kind !== 'dish' || isSpoiled(it.g, state.minutes) || isPoor(it.g)) { i++; continue; } const k = Math.min(room, it.qty), key = itemKey(it.g), h = o.items.find(d => itemKey(d) === key); if (h) h.qty += k; else o.items.push({ ...it.g, qty: k }); it.qty -= k; moved += k; if (!it.qty) load.splice(i, 1); else i++; }
  return moved;
}
// ---------- set it like a recipe you kept (Build 261) ----------
export const likeFor = kind => kind === 'kettle' ? e => e.dish === 'jam' : kind === 'stockpot' ? e => e.dish === 'soup' : ['mixer', 'proofer', 'tunnel'].includes(kind) ? e => e.dish !== 'jam' && e.dish !== 'soup' : null;
// a recipe's crops at this machine's size: [[species, how many, chopped]]
function scaled(parts, to, cap) { const n = parts.reduce((a, p) => a + p[1], 0); if (!n) return []; const out = parts.map(([s, q, c, k]) => [s, Math.max(1, Math.round(q * to / n)), c, ...(k ? [k] : [])]);   /* 811: k: egg, milk, butter or meat, not the grain it is named for */ let sum0 = out.reduce((a, p) => a + p[1], 0); while (sum0 > cap) { const big = out.reduce((a, p) => p[1] > a[1] ? p : a); if (big[1] <= 1) break; big[1]--; sum0--; } return out; }
export function recipeWants(o, e) { if (!e?.mix?.crops) return []; if (POTS.includes(o.kind)) return scaled(e.mix.crops, 24, 24); if (o.kind !== 'mixer') return []; const n = e.mix.crops.reduce((a, p) => a + p[1], 0); return scaled(e.mix.crops, Math.min(12, Math.round(n * 12 / Math.max(1, e.mix.flour || 12))), 12); }
// the first crop found on the belt into that side, back along it
export function beltCrop(state, x, y, j, all = false) { const N = [[0, -1], [1, 0], [0, 1], [-1, 0]], w = state.world; let cx = x + N[j][0], cy = y + N[j][1]; const seen = new Set(); for (let g = 0; g < 60; g++) { const t = tileAt(w, cx, cy), k = cy * w.w + cx; if (!t?.belt || seen.has(k)) return null; seen.add(k); for (const p of t.load || []) { if (all && (p.product === 'egg' || p.product === 'milk')) return p.product; if (all && p.product?.startsWith?.('m:')) return 'chicken'; if (!p.product) return p.species; if (p.g?.kind === 'chopped') return p.g.species; } let nx = null; for (let i = 0; i < 4; i++) { const a = cx + N[i][0], b = cy + N[i][1], n = tileAt(w, a, b); if (n?.belt && n.bdir === (i + 2) % 4 && !seen.has(b * w.w + a)) nx = nx || [a, b]; } if (!nx) return null; [cx, cy] = nx; } return null; }
export function setLike(state, x, y, name) {
  const o = at(state, x, y), e = recipeOf(state, name), ok = likeFor(o?.kind); if (!o || !e || !(e.kept || name[0] === '#') || !ok?.(e) || !e.mix) return fail(''); const M = e.mix, put = {}, wants = recipeWants(o, e), total = wants.reduce((a, p) => a + p[1], 0);
  if (o.kind === 'kettle') { const n = M.crops.reduce((a, p) => a + p[1], 0); Object.assign(put, { batch: total, sugar: Math.round((M.sugar || 0) * total / Math.max(1, n)), heat: M.heat || 2, until: M.until || 78 }); }
  else if (o.kind === 'stockpot') { const n = Math.max(1, M.crops.reduce((a, p) => a + p[1], 0)); Object.assign(put, { batch: total, water: Math.round((M.water || n) / n * 100), salt: Math.round((M.salt || 0) * total / n), croutons: Math.round((M.croutons || 0) * total / n), heat: M.heat || 2, mins: M.mins || 45, blend: M.blend || 0 }); }   // Build 263
  else if (o.kind === 'mixer') { const k = 12 / Math.max(1, M.flour || 12); Object.assign(put, { extra: total, wet: M.wet || 100, salt: Math.round((M.salt || 0) * k), yeast: Math.round((M.yeast || 0) * k), sugar: Math.round((M.sugar || 0) * k) }); o.shape = M.shape || e.dish; }
  else if (o.kind === 'proofer') put.until = M.yeast ? M.proof || 98 : 20; else Object.assign(put, { heat: M.heat || 2, until: M.baked || 72 });
  // two belts or more and each crop on one: the amounts by belt
  if (POTS.includes(o.kind) || o.kind === 'mixer') { Object.assign(put, { s0: 0, s1: 0, s2: 0, s3: 0 }); if (wants.length > 1) { const by = [0, 1, 2, 3].map(j => beltCrop(state, x, y, j, true)), js = wants.map(([s, , , k]) => by.indexOf(k || s)); if (js.every((j, i) => j >= 0 && js.indexOf(j) === i)) wants.forEach(([, q], i) => { put['s' + js[i]] = q; }); } }
  o.set = { ...factorySet(o), ...Object.fromEntries(Object.entries(put).map(([k, v]) => { const L = SETTINGS[o.kind][k]; return [k, Math.max(L[1], Math.min(L[2], v))]; })) }; o.like = name; state.lineRev = (state.lineRev || 0) + 1;
  return { ok: true, msg: '' };
}
// ---------- by hand ----------
const WANTS = { piefill: ['crop', 'chopped', 'meat', 'sugar', 'tray', 'loose'], stockpot: ['crop', 'chopped', 'meat', 'milk', 'egg', 'salt', 'slice'], chopper: ['crop'], kettle: ['crop', 'chopped', 'sugar'], packer: ['loose', 'butter', 'jar', 'breadbag', 'tub', 'piebox', 'bpaper'], mixer: ['flour', 'crop', 'chopped', 'meat', 'milk', 'egg', 'butter', 'salt', 'yeast', 'sugar'], proofer: ['tray'], tunnel: ['tray', 'egg'], vat: ['yeast', 'sugar'] };
export const factoryWants = (o, it) => !!it && !!WANTS[o?.kind]?.includes(it.kind);
export function loadFactory(state, x, y, slotIndex, n = Infinity) {
  const o = at(state, x, y), it = state.inventory.slots[slotIndex]; if (!o || !it) return fail(''); if (o.kind === 'kettle' && it.kind === 'meat') return fail('Chicken makes a soup, not a jam'); if (!factoryWants(o, it)) return fail('It doesn\'t take that'); { const no = meatRefusal(it, o.kind === 'stockpot'); if (no) return fail(no.replace('they go in soup', 'only the soup kettle takes them')); }
  if (o.kind === 'kettle' && it.kind !== 'sugar' && o.done > 0) return fail('It is cooking: what is in stays in'); if (o.kind === 'stockpot' && (it.kind === 'crop' || it.kind === 'chopped' || it.kind === 'meat' || it.kind === 'milk') && potStarted(o)) return fail('It is simmering: what is in stays in');
  if (o.kind === 'stockpot' && it.kind === 'slice' && !croutonOk(it, state.minutes)) return fail('Day-old bread makes croutons: this is fresh, or mouldy');
  const q = Math.min(n, it.qty), load = [it.kind === 'crop' ? { species: it.species, q: it.q || 0, qty: q } : it.kind === 'meat' || it.kind === 'milk' || it.kind === 'egg' ? asPile({ ...it, qty: q }) : goodsPile(it, q)], moved = factoryTake(state, o, load); if (!moved) return fail(isFrozen(it, state.minutes) ? 'Frozen hard: let it thaw' : o.kind === 'mixer' && (it.kind === 'crop' || it.kind === 'chopped') && !cropsWanted(o) ? 'It is set to stir nothing in' : o.kind === 'vat' && it.kind === 'yeast' ? 'It is growing already' : 'It is full'); removeFromSlot(state.inventory, slotIndex, moved); return { ok: true, msg: '', float: `+${moved}` };
}
export function takeOut(state, x, y) {
  const o = at(state, x, y); if (!o?.out?.length) return fail('Nothing made yet'); let n = 0;
  o.out = o.out.filter(p => { const left = addItem(state.inventory, { ...p.g, qty: p.qty }); n += p.qty - left; p.qty = left; return left > 0; }); return n ? { ok: true, msg: '', float: `+${n}` } : fail('Your pockets are full');
}
// what waits in it uncooked, back to your pockets
export function emptyFactory(state, x, y) {
  const o = at(state, x, y); if (!o) return fail(''); if (o.done > 0 || o.prog > 0 && o.kind === 'mixer' || o.kind === 'stockpot' && potStarted(o)) return fail('It is at work: what is in stays in'); let n = 0; const back = (list, mk) => list.filter(p => { const left = addItem(state.inventory, mk(p)); n += p.qty - left; p.qty = left; return left > 0; });
  o.got = {}; if (o.pot?.length) o.pot = back(o.pot, p => ingItem(state, p)); if (o.box?.length) o.box = back(o.box, p => p.g ? { ...p.g, qty: p.qty } : ingItem(state, p));
  if (o.eggBox?.length) o.eggBox = back(o.eggBox, p => ({ kind: 'egg', species: p.species, q: p.q || 0, qty: p.qty }));   // Build 395
  if (o.flour?.length) o.flour = back(o.flour, p => flourItem(state, p)); if (o.extra?.length) o.extra = back(o.extra, p => ingItem(state, p)); if (o.jam?.length) o.jam = back(o.jam, p => ({ ...p }));   // Build 296: jam in a pie filler
  if (o.trays?.length) o.trays = o.trays.filter(g => { if (g.dough.baked > 0 || addItem(state.inventory, { ...g, qty: 1 })) return true; n++; return false; });
  for (const [key, kind] of [['sugarBox', 'sugar'], ['jars', 'jar'], ['bags', 'breadbag'], ['tubs', 'tub'], ['pieboxes', 'piebox'], ['papers', 'bpaper'], ['salt', 'salt'], ['saltBox', 'salt'], ...(o.kind === 'mixer' ? [['yeast', 'yeast']] : [])]) if (o[key]) { if (kind === 'sugar') { n += giveSugar(state, o, key, 'boxSugs'); continue; } const left = addItem(state.inventory, { kind, qty: o[key] }); n += o[key] - left; o[key] = left; }
  return n ? { ok: true, msg: '', float: `+${n} back` } : fail('Nothing to take back');
}

// The kitchen's machines (Build 254): each does one hand station's job, fed and emptied by belt, by the same rules. What
// comes in is what it makes: a machine is set to amounts and timing, never to an ingredient, so a new dish is a new feed.
// Missing something it needs, it waits under a sign and says what. Sugar, jars and bags (and what else isn't grown) also come out
// of the field chests on its power line, like a planter's seeds.
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { addItem, removeFromSlot, itemKey } from './items.js';
import { formatMoney } from './economy.js';
import { objTiles, machinePowered, storesFor, heldCount, demandFactor } from './sim.js';
import { judge, heatOf, noteDish, potColours, labelOf, DISHES, leadOf } from './kitchen.js';
import { isSpoiled } from './cold.js';

const K = () => CONFIG.kitchen;
const fail = msg => ({ ok: false, msg });
const sum = list => (list || []).reduce((a, it) => a + it.qty, 0);
export const FACTORY = ['kettle', 'packer'];
export const factoryTiles = state => FACTORY.flatMap(k => objTiles(state, k));
// what rides a belt besides crops: the item itself, carried in the pile as `g`
export const goodsPile = (it, qty = it.qty) => { const { qty: _, ...g } = it; return { species: '', q: 0, qty, product: 'goods', g }; };
export const GOODS = ['flour', 'sugar', 'yeast', 'salt', 'dish', 'loose', 'tray', 'slice', 'jar', 'breadbag'];
export const ridesBelt = it => !!it && (it.kind === 'crop' || it.kind === 'product' || GOODS.includes(it.kind));
export const packOf = dish => dish === 'jam' ? 'jar' : 'breadbag';   // what a dish is sold in
const at = (state, x, y, kind) => { const o = tileAt(state.world, x, y)?.obj; return o && (kind ? o.kind === kind : FACTORY.includes(o.kind)) ? o : null; };
// out of the chests on its line: up to n of a kind. Looked for at most every few minutes
export function fromStores(state, x, y, kind, n) {
  if (n <= 0) return 0; let got = 0;
  for (const ch of storesFor(state, x, y)) for (let i = 0; i < ch.slots.length && got < n; i++) { const it = ch.slots[i]; if (it?.kind !== kind) continue; const k = Math.min(n - got, it.qty); removeFromSlot(ch, i, k); got += k; }
  return got;
}
function stock(state, x, y, o, key, kind, cap) { if ((o[key] || 0) >= cap / 2 || (o.looked?.[key] ?? -99) > state.minutes - 5) return; o.looked = { ...(o.looked || {}), [key]: state.minutes }; o[key] = (o[key] || 0) + fromStores(state, x, y, kind, cap - (o[key] || 0)); }
// taking goods of one kind off a belt into a box on the machine
function boxTake(o, key, kind, cap, load) { let moved = 0; for (let i = 0; i < load.length;) { const it = load[i], room = cap - (o[key] || 0); if (it.g?.kind !== kind || room <= 0) { i++; continue; } const k = Math.min(room, it.qty); o[key] = (o[key] || 0) + k; it.qty -= k; moved += k; if (!it.qty) load.splice(i, 1); else i++; } return moved; }
const wait = msg => ({ k: 'wait', msg }), stop = msg => ({ k: 'stop', msg });
export const needOf = o => o?.need || null;
function push(o, pile) { o.out = o.out || []; const key = itemKey(pile.g), have = o.out.find(p => p.g && itemKey(p.g) === key && p.g.kind !== 'tray'); if (have) have.qty += pile.qty; else o.out.push(pile); }

// ---------- the jam kettle ----------
export const kettleSet = o => ({ batch: 24, sugar: 6, heat: 2, until: 78, ...(o?.set || {}) });
const LIMITS = { batch: [2, 24], sugar: [0, 24], heat: [1, 3], until: [50, 95] };
export function setKettle(state, x, y, key, v) { const o = at(state, x, y, 'kettle'), L = LIMITS[key]; if (!o || !L) return fail(''); o.set = { ...kettleSet(o), [key]: Math.max(L[0], Math.min(L[1], Math.round(v))) }; if (key === 'heat') state.lineRev = (state.lineRev || 0) + 1; return { ok: true, msg: '' }; }
export const kettleHeat = o => K().heats[kettleSet(o).heat];
// the batch as it will be: what is in the pot now, the sugar and the timing it is set to
export const kettleJudge = (state, o) => { const s = kettleSet(o); return judge(state, { dish: 'jam', pot: o.pot || [], sugar: o.done > 0 ? o.sugar || 0 : s.sugar, done: Math.max(o.done || 0, s.until), slowShare: o.allMins ? (o.slowMins || 0) / o.allMins : s.heat === 1 ? 1 : 0 }); };
function potAdd(o, species, q, n) { o.pot = o.pot || []; const h = o.pot.find(p => p.species === species && (p.q || 0) === q); if (h) h.qty += n; else o.pot.push({ species, q, qty: n }); }
export function kettleTake(state, o, load) {
  let moved = boxTake(o, 'sugarBox', 'sugar', K().kettle.sugarBox, load); if (o.done > 0) return moved;
  for (let i = 0; i < load.length;) { const it = load[i], room = kettleSet(o).batch - sum(o.pot); if (room <= 0) break; if (it.product || !state.species[it.species]) { i++; continue; } const k = Math.min(room, it.qty); potAdd(o, it.species, it.q || 0, k); it.qty -= k; moved += k; if (!it.qty) load.splice(i, 1); else i++; }
  return moved;
}
function kettleTick(state, x, y, o, dt) {
  const S = kettleSet(o); stock(state, x, y, o, 'sugarBox', 'sugar', K().kettle.sugarBox);
  if (!(o.done > 0)) {
    if (heldCount(o.out) >= K().kettle.out) return stop('Its way out is full: lay a belt leading away, or take the jam');
    if (sum(o.pot) < S.batch) return wait(`Waiting for crops: ${sum(o.pot)} of ${S.batch}`);
    if ((o.sugarBox || 0) < S.sugar) return stop(`Not enough sugar: it wants ${S.sugar}, it has ${o.sugarBox || 0}. Put some in a chest on its power line, or belt it in`);
    o.sugarBox = (o.sugarBox || 0) - S.sugar; o.sugar = S.sugar; o.slowMins = 0; o.allMins = 0;
  }
  o.done = Math.min(100, (o.done || 0) + kettleHeat(o).rate * dt); o.allMins += dt; if (S.heat === 1) o.slowMins += dt;
  if (o.done >= S.until) {
    o.done = S.until; const J = kettleJudge(state, o), colours = potColours(state, o.pot); noteDish(state, J, J.jars, colours, leadOf(o.pot).map(it => it.species));
    push(o, goodsPile({ kind: 'loose', dish: 'jam', name: J.name, grade: J.grade, each: J.each, colours }, J.jars)); o.last = { name: J.name, grade: J.grade, jars: J.jars, each: J.each }; o.pot = []; o.sugar = 0; o.done = 0; o.slowMins = 0; o.allMins = 0;
  }
  return null;
}
// ---------- the packer ----------
export const packed = (state, g) => ({ kind: 'dish', dish: g.dish, name: g.name, grade: g.grade, each: g.each, colours: g.colours, label: labelOf(state), ...(g.made != null ? { made: g.made } : {}) });
export function packerTake(state, o, load) {
  const P = K().packer; let moved = boxTake(o, 'jars', 'jar', P.box, load) + boxTake(o, 'bags', 'breadbag', P.box, load);
  for (let i = 0; i < load.length;) { const it = load[i], room = P.holds - sum(o.box); if (room <= 0) break; if (it.g?.kind !== 'loose') { i++; continue; } const k = Math.min(room, it.qty), key = itemKey(it.g), h = (o.box = o.box || []).find(b => itemKey(b.g) === key); if (h) h.qty += k; else o.box.push({ ...it, qty: k }); it.qty -= k; moved += k; if (!it.qty) load.splice(i, 1); else i++; }
  return moved;
}
function packerTick(state, x, y, o, dt) {
  const P = K().packer; stock(state, x, y, o, 'jars', 'jar', P.box); stock(state, x, y, o, 'bags', 'breadbag', P.box);
  if (!sum(o.box)) { o.prog = 0; return wait('Waiting for something to pack'); } if (heldCount(o.out) >= P.out) return stop('Its way out is full: lay a belt leading away, or take what is packed');
  const ready = o.box.find(b => o[packOf(b.g.dish) === 'jar' ? 'jars' : 'bags'] > 0); if (!ready) return stop(`No ${packOf(o.box[0].g.dish) === 'jar' ? 'jars' : 'bread bags'}: put some in a chest on its power line`);
  o.prog = (o.prog || 0) + P.perHour * dt / 60;
  while (o.prog >= 1 && heldCount(o.out) < P.out) { const b = o.box.find(b => o[packOf(b.g.dish) === 'jar' ? 'jars' : 'bags'] > 0); if (!b) break; o.prog -= 1; o[packOf(b.g.dish) === 'jar' ? 'jars' : 'bags']--; push(o, goodsPile(packed(state, b.g), 1)); b.qty--; if (!b.qty) o.box = o.box.filter(p => p.qty > 0); }
  return null;
}
const TICK = { kettle: kettleTick, packer: packerTick };
export function factoryTick(state, dt) {
  for (const { x, y, t } of factoryTiles(state)) { const o = t.obj; if (o.off) { o.need = null; continue; } o.need = machinePowered(state, x, y) ? TICK[o.kind](state, x, y, o, dt) : stop('No power: the line under it needs a generator with power to spare'); }
}
// off a belt into whichever machine it ends at
export const factoryTake = (state, o, load) => o.kind === 'kettle' ? kettleTake(state, o, load) : packerTake(state, o, load);
// the van's crate at the end of a belt: what is packed and still good
export function dispatchTake(state, o, load) {
  let moved = 0; o.items = o.items || [];
  for (let i = 0; i < load.length;) { const it = load[i], room = K().dispatch.holds - sum(o.items); if (room <= 0) break; if (it.g?.kind !== 'dish' || isSpoiled(it.g, state.minutes)) { i++; continue; } const k = Math.min(room, it.qty), key = itemKey(it.g), h = o.items.find(d => itemKey(d) === key); if (h) h.qty += k; else o.items.push({ ...it.g, qty: k }); it.qty -= k; moved += k; if (!it.qty) load.splice(i, 1); else i++; }
  return moved;
}
// ---------- by hand ----------
export const factoryWants = (o, it) => o?.kind === 'kettle' ? it?.kind === 'crop' || it?.kind === 'sugar' : ['loose', 'jar', 'breadbag'].includes(it?.kind);
export function loadFactory(state, x, y, slotIndex, n = Infinity) {
  const o = at(state, x, y), it = state.inventory.slots[slotIndex]; if (!o || !it) return fail(''); if (!factoryWants(o, it)) return fail(o.kind === 'kettle' ? 'It takes crops and sugar' : 'It takes loose food, jars and bread bags');
  if (o.kind === 'kettle' && it.kind === 'crop' && o.done > 0) return fail('It is cooking: what is in stays in');
  const q = Math.min(n, it.qty), load = [it.kind === 'crop' ? { species: it.species, q: it.q || 0, qty: q } : goodsPile(it, q)], moved = factoryTake(state, o, load); if (!moved) return fail('It is full'); removeFromSlot(state.inventory, slotIndex, moved); return { ok: true, msg: '', float: `+${moved}` };
}
export function takeOut(state, x, y) {
  const o = at(state, x, y); if (!o?.out?.length) return fail('Nothing made yet'); let n = 0;
  o.out = o.out.filter(p => { const left = addItem(state.inventory, { ...p.g, qty: p.qty }); n += p.qty - left; p.qty = left; return left > 0; }); return n ? { ok: true, msg: '', float: `+${n}` } : fail('Your pockets are full');
}
// what waits in it uncooked, back to your pockets
export function emptyFactory(state, x, y) {
  const o = at(state, x, y); if (!o) return fail(''); if (o.done > 0) return fail('It is cooking: what is in stays in'); let n = 0; const back = (list, mk) => list.filter(p => { const left = addItem(state.inventory, mk(p)); n += p.qty - left; p.qty = left; return left > 0; });
  if (o.pot?.length) o.pot = back(o.pot, p => ({ kind: 'crop', species: p.species, q: p.q || 0, qty: p.qty })); if (o.box?.length) o.box = back(o.box, p => ({ ...p.g, qty: p.qty }));
  for (const [key, kind] of [['sugarBox', 'sugar'], ['jars', 'jar'], ['bags', 'breadbag']]) if (o[key]) { const left = addItem(state.inventory, { kind, qty: o[key] }); n += o[key] - left; o[key] = left; }
  return n ? { ok: true, msg: '', float: `+${n} back` } : fail('Nothing to take back');
}

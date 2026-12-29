// Build 275: the grocer's van. Food goes out the way crops do: in delivery crates, onto a vehicle with crate slots.
// Build 277: it parks in a yard of its own by the track, beside a pad of gravel, and never moves. Carry a crate to it (the
// small van's floor is low enough), lift crates on with the forklift, or let a crate pusher on its pad load the full ones. A crate holds food or
// crops, never both: food goes on the van, crops on the truck. At night the van sells what is on it, a dish name at a time:
// the first few of each at full price, then cheaper, like the truck's buyer.
import { CONFIG } from './config.js';
import { tileAt, vanSpotOf, inVanPad, VAN_YARD, VAN_PAD } from './world.js';
import { freshness, isFrozen, isPoor, isSpoiled } from './cold.js';
import { noteVan } from './ladder.js';
import { earn } from './economy.js';
import { machineTiles, lineNet, dcrateCount, crateHolds, crateKind, dayOf, demandFactor, pileItem, beltTier } from './sim.js';
import { addItem } from './items.js';
import { shopOpen, deliverBed } from './shop.js';   // Build 401: food through the online shop

const V = () => CONFIG.kitchen.van, K = () => CONFIG.kitchen;
const fail = msg => ({ ok: false, msg }), r2 = v => Math.round(v * 100) / 100;
const N4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const vanTier = state => V().tiers[Math.min(V().tiers.length - 1, state.van?.level || 0)];
export const vanSlots = state => state.van ? vanTier(state).slots : 0;
export const vanStop = state => state.van ? vanSpotOf(state.van.level) : null;   // Build 277: where it stands, {x, y, w, h}
export const vanDist = (state, x, y) => { const V = vanStop(state); if (!V) return Infinity; const cx = Math.min(Math.max(x, V.x), V.x + V.w), cy = Math.min(Math.max(y, V.y), V.y + V.h); return Math.hypot(x - cx, y - cy); };
export const isVanTile = (state, x, y) => { const V = vanStop(state); return !!V && x >= V.x && x < V.x + V.w && y >= V.y && y < V.y + V.h; };
export const inVanPadOf = (state, x, y) => !!state.van && inVanPad(x, y);
export const vanLoaded = state => state.van?.bed?.length || 0;
export const vanItems = state => (state.van?.bed || []).flatMap(c => c.items || []);
// what a crate holds: food (jars, tubs, bags under your label) or crops; never both
export const isFoodItem = it => it?.kind === 'dish';
export const foodCrate = o => (o?.items || []).some(isFoodItem);
// Build 776: food a far buyer bought goes by train, with the crops; all other food by the van
export const railFood = c => foodCrate(c) && !!c.sold?.far, vanFood = c => foodCrate(c) && !c.sold?.far;
const BY_RAIL = 'A far buyer bought this food: it goes by train, on the freight vehicle';
export const produceCrate = o => (o?.items || []).some(it => !isFoodItem(it));
// a crate goes on the van: from your hands (the small van only), or from the forks
function onVan(state, items, sold) { const bed = state.van.bed = state.van.bed || []; bed.push({ items, ...(sold ? { sold } : {}) }); return bed.length; }   // Build 401: a bought crate keeps its order
const NOT_BOUGHT = 'Only a crate a buyer has bought goes out now: set it on a rack in the warehouse to sell it';
export function loadVan(state, dry = false) {   // Build 367: dry, only whether it would go on
  if (state.carrying !== 'dcrate' || !state.carriedCrate) return fail('Carry a crate to the van');
  if (!state.van) return fail('No van');
  if (vanDist(state, state.player.x, state.player.y) > CONFIG.player.reach + 0.3) return fail('Too far');
  const c = state.carriedCrate; if (!dcrateCount(c)) { if (dry) return { ok: true }; state.carriedCrate = null; state.carrying = null; return { ok: true, msg: '', float: 'Empty crate handed back', back: true }; }
  if (produceCrate(c)) return fail('Crops go on the truck: the van takes food'); if (railFood(c)) return fail(BY_RAIL);
  if (shopOpen(state) && !c.sold) return fail(NOT_BOUGHT);
  if (state.van.level > 0) return fail(`The ${vanTier(state).name.toLowerCase()}'s floor is too high to lift a crate onto by hand: load it with the forklift`);
  if (vanLoaded(state) >= vanSlots(state)) return fail(`The van is full: ${vanSlots(state)} crates`); if (dry) return { ok: true };
  const n = onVan(state, c.items, c.sold); state.carriedCrate = null; state.carrying = null;
  return { ok: true, msg: '', float: `Loaded ${n} / ${vanSlots(state)}` };
}
export function forkLoadVan(state) {
  const f = state.forklift; if (!f?.mounted) return fail(''); if (!state.van) return fail('No van');
  if (vanDist(state, state.player.x, state.player.y) > CONFIG.player.reach + 0.8) return fail('Too far');
  let n = 0, crops = 0, unsold = 0, rail = 0;
  for (let i = f.crates.length - 1; i >= 0; i--) { const c = f.crates[i]; if (!dcrateCount(c)) continue; if (produceCrate(c)) { crops++; continue; } if (railFood(c)) { rail++; continue; } if (shopOpen(state) && !c.sold) { unsold++; continue; } if (vanLoaded(state) >= vanSlots(state)) break; onVan(state, c.items, c.sold); f.crates.splice(i, 1); n++; }
  if (!n) return fail(unsold ? NOT_BOUGHT : rail ? BY_RAIL : crops ? 'Crops go on the truck: the van takes food' : f.crates.length ? (vanLoaded(state) >= vanSlots(state) ? `The van is full: ${vanSlots(state)} crates` : 'Those crates are empty: put something in them first') : 'Nothing on the forks');
  return { ok: true, msg: '', float: `Loaded ${n}: ${vanLoaded(state)} / ${vanSlots(state)}`, n };
}
// a crate pusher on the van's pad: each full crate of food touching it goes on the van while it has a slot, an empty set down in its place
export const vanPusherCrates = (state, x, y) => N4.map(([dx, dy]) => ({ x: x + dx, y: y + dy, t: tileAt(state.world, x + dx, y + dy) })).filter(c => c.t?.obj?.kind === 'dcrate' && inVanPad(c.x, c.y));
export function vanPusherPass(state) {
  if (!state.van) return 0;
  const w = state.world, pw = lineNet(state); let n = 0;
  for (const { x, y, t } of machineTiles(state, 'pusher')) {
    if (t.obj.off || !inVanPad(x, y) || !pw.on.has(y * w.w + x)) continue;
    for (const c of vanPusherCrates(state, x, y)) {
      if ((shopOpen(state) ? !c.t.obj.sold : dcrateCount(c.t.obj) < crateHolds(state)) || produceCrate(c.t.obj) || railFood(c.t.obj)) continue;   // Build 401: once the shop is open, a bought crate, full or not
      if (vanLoaded(state) >= vanSlots(state)) return n;
      onVan(state, c.t.obj.items, c.t.obj.sold); c.t.obj = { kind: 'dcrate', items: [] }; n++; (state.pushed = state.pushed || []).push({ x: c.x, y: c.y, van: true });   // Build 775: seen and heard, as at the truck
    }
  }
  return n;
}
// what food fetches from the grocer, a dish name at a time: dearest first, the first few at full price, then cheaper.
// `at`: the time it is judged at (how fresh). What has gone off, is Poor or still frozen fetches nothing.
// Build 796: a line's jars by grade, best first: how many, and the dearest and cheapest of them
const kindsOf = units => { const by = new Map(); for (const { v, d } of units) { const g = d.grade ?? 0, h = by.get(g) || { grade: g, qty: 0, lo: v, hi: v }; h.qty++; h.lo = Math.min(h.lo, v); h.hi = Math.max(h.hi, v); by.set(g, h); } return [...by.values()].sort((a, b) => b.grade - a.grade); };
export function vanPrice(state, items, at = state.minutes, note = false) {
  const by = new Map(), out = { total: 0, count: 0, lines: [], left: 0 };
  for (const d of items) { if (!isFoodItem(d)) continue; const f = freshness(d, at); if (f <= 0 || isFrozen(d, at) || isPoor(d)) { out.left += d.qty; continue; } const e = by.get(d.name) || { name: d.name, units: [], d }; for (let i = 0; i < d.qty; i++) e.units.push({ v: d.each * f, r: (d.raw ?? d.each * K().demand.rawShare) * f, d }); by.set(d.name, e); }   /* Build 476: r, what went into it (a dish from before carries none: a share stands in) */
  for (const e of by.values()) { e.units.sort((a, b) => b.v - a.v); let tot = 0, cut = 0; e.units.forEach(({ v, r, d }, i) => { const f = demandFactor(i + 1, K().demand); if (note) noteVan(state, d.dish, d.grade, 1);   /* 796 (Cillian: 95 jars counted as 15): every Good one counts, not only those at full price */ tot += f === 1 ? v : Math.min(v, r + (v - r) * f); if (f < 1) cut++; });   /* Build 476: past the first few he still pays the ingredients, and only the margin is cut */ tot = r2(tot); out.total += tot; out.count += e.units.length; out.lines.push({ kinds: kindsOf(e.units), name: e.name, dish: e.d.dish, colours: e.d.colours, grade: e.d.grade, qty: e.units.length, total: tot, full: e.units.length - cut, cut }); }
  out.total = r2(out.total); return out;
}
// The night: the van drives off with what is on it and pays (Build 252: as it all stood when it came, the evening before;
// Build 796: all of it at Good or better counts for the ladder). What fetched nothing is thrown away.
export function vanNight(state) {
  if (!state.van) return null; let shop = null; if (state.van.bed?.some(c => c.sold)) { const d = deliverBed(state, state.van.bed); state.van.bed = d.keep; shop = d; state.stats.bestVanNight = Math.max(state.stats.bestVanNight || 0, d.n); }   // Build 401: the shop's food orders, paid at their price
  const items = vanItems(state); if (!items.length) return shop?.n ? { total: shop.value, count: shop.count, lines: [], left: 0, shop: true } : null;
  const at = (dayOf(state) - 1) * 1440 - (24 - K().vanHour) * 60, out = vanPrice(state, items, at, true); state.stats.bestVanNight = Math.max(state.stats.bestVanNight || 0, (state.van.bed || []).length); state.van.bed = [];   // Build 386: slots that went out, for the notebook
  if (!out.count) return out.left ? out : null;
  state.money = r2(state.money + out.total); earn(state, 'kitchen', out.total); state.stats.sold = (state.stats.sold || 0) + out.count;
  return out;
}
// food into a crate by hand: jars, tubs and bags under your label, not gone off, not Poor, not frozen; a crate of crops won't take them
export const foodRefusal = (state, it) => it?.dish === 'icecream' ? 'Ice cream melts in the van: it sells from an ice cream truck at the market' : isSpoiled(it, state.minutes) ? 'It has gone mouldy: the grocer won\'t have it' : isPoor(it) ? 'Poor: the grocer won\'t have it. Eat it, or compost it' : isFrozen(it, state.minutes) ? 'Frozen: let it thaw before it goes in a crate' : null;
export const crateWord = state => crateKind(state).name.toLowerCase();
// Build 277: the van comes to its yard (with the kitchen, or a bigger van): the yard is cut out of the forest, a track runs
// in behind it, and anything left where the longer van now stands goes back to the farm chest
const padFree = state => { for (let y = VAN_PAD.y1; y >= VAN_PAD.y0; y--) for (let x = VAN_PAD.x0; x <= VAN_PAD.x1; x++) { const t = tileAt(state.world, x, y); if (t && t.t === 'grass' && !t.obj && !t.belt && !t.track) return t; } return null; };
export function parkVan(state) {
  if (!state.van) return null; const w = state.world, V = vanStop(state), back = it => addItem(state.chest, it); w.vanyard = true;
  for (let y = V.y; y < V.y + V.h; y++) for (let x = VAN_YARD.x0; x < V.x; x++) { const t = tileAt(w, x, y); if (t && t.t === 'grass' && !t.obj && !t.belt) { t.track = true; t.tilled = false; t.crop = null; } }
  for (let y = V.y; y < V.y + V.h; y++) for (let x = V.x; x < V.x + V.w; x++) { const t = tileAt(w, x, y); if (!t || !(t.t === 'grass' || t.t === 'van')) continue;
    if (t.belt) { back({ kind: 'belt', qty: 1, ...(beltTier(t) ? { level: beltTier(t) } : {}) }); delete t.bt; for (const it of t.load || []) back(pileItem(it)); }
    if (t.obj && t.t === 'grass') { const o = t.obj, free = o.kind === 'dcrate' && padFree(state); if (free) free.obj = o; else if (o.kind !== 'dcrate') { const it = { kind: o.kind, qty: 1 }; if (o.level != null) it.level = o.level; back(it); } }   // a crate goes up onto the pad, anything else to the chest
    t.t = 'van'; t.tilled = false; t.crop = null; t.obj = null; t.belt = false; t.load = null; t.track = false; }
  const p = state.player; if (p && p.x >= V.x - 0.3 && p.x < V.x + V.w + 0.3 && p.y >= V.y - 0.3 && p.y < V.y + V.h + 0.3) p.y = V.y - 0.6;   // nobody left standing where it parks: up onto the pad
  for (const f of [state.forklift, state.barrow]) if (f && !f.mounted && !f.held && f.x + 0.5 >= V.x && f.x + 0.5 < V.x + V.w && f.y + 0.5 >= V.y && f.y + 0.5 < V.y + V.h) { f.y = V.y - 1; f.dx = f.dy = undefined; }
  state.beltRev = (state.beltRev || 0) + 1; return V;
}

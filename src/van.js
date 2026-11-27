// Build 275: the grocer's van. Food goes out the way crops do: in delivery crates, onto a vehicle with crate slots. The van
// parks at its stop, on your own ground beside the kitchen floor. Carry a crate to it (the small van's floor is low enough),
// lift crates on with the forklift, or let a crate pusher on the kitchen floor load the full ones. A crate holds food or
// crops, never both: food goes on the van, crops on the truck. At night the van sells what is on it, a dish name at a time:
// the first few of each at full price, then cheaper, like the truck's buyer.
import { CONFIG } from './config.js';
import { tileAt, isOwnedFarmland, BUILDINGS } from './world.js';
import { freshness, isFrozen, isPoor, isSpoiled } from './cold.js';
import { noteVan } from './ladder.js';
import { earn } from './economy.js';
import { objTiles, machineTiles, lineNet, inReach, dcrateCount, crateHolds, crateKind, dayOf, demandFactor, inYard } from './sim.js';

const V = () => CONFIG.kitchen.van, K = () => CONFIG.kitchen;
const fail = msg => ({ ok: false, msg }), r2 = v => Math.round(v * 100) / 100;
const N4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const vanTier = state => V().tiers[Math.min(V().tiers.length - 1, state.van?.level || 0)];
export const vanSlots = state => state.van ? vanTier(state).slots : 0;
export const vanStop = state => objTiles(state, 'vanstop')[0] || null;
export const vanLoaded = state => state.van?.bed?.length || 0;
export const vanItems = state => (state.van?.bed || []).flatMap(c => c.items || []);
// what a crate holds: food (jars, tubs, bags under your label) or crops; never both
export const isFoodItem = it => it?.kind === 'dish';
export const foodCrate = o => (o?.items || []).some(isFoodItem);
export const produceCrate = o => (o?.items || []).some(it => !isFoodItem(it));
export const VAN_WHERE = 'The van stop goes on your own clear ground right beside the kitchen floor, where the van can pull up';
export const vanStopOk = (state, x, y) => { const t = tileAt(state.world, x, y); return !!t && t.t === 'grass' && !t.track && !t.tilled && !t.crop && !t.obj && !t.belt && !t.kfloor && (isOwnedFarmland(state.world, x, y) || inYard(state, x, y)) && N4.some(([dx, dy]) => tileAt(state.world, x + dx, y + dy)?.kfloor); };
// a crate goes on the van: from your hands (the small van only), or from the forks
function onVan(state, items) { const bed = state.van.bed = state.van.bed || []; bed.push({ items }); return bed.length; }
export function loadVan(state) {
  if (state.carrying !== 'dcrate' || !state.carriedCrate) return fail('Carry a crate to the van');
  const st = vanStop(state); if (!state.van || !st) return fail('No van');
  if (!inReach(state, st.x, st.y)) return fail('Too far');
  const c = state.carriedCrate; if (!dcrateCount(c)) { state.carriedCrate = null; state.carrying = null; return { ok: true, msg: '', float: 'Empty crate handed back', back: true }; }
  if (produceCrate(c)) return fail('Crops go on the truck: the van takes food');
  if (state.van.level > 0) return fail(`The ${vanTier(state).name.toLowerCase()}'s floor is too high to lift a crate onto by hand: load it with the forklift`);
  if (vanLoaded(state) >= vanSlots(state)) return fail(`The van is full: ${vanSlots(state)} crates`);
  const n = onVan(state, c.items); state.carriedCrate = null; state.carrying = null;
  return { ok: true, msg: '', float: `Loaded ${n} / ${vanSlots(state)}` };
}
export function forkLoadVan(state) {
  const f = state.forklift; if (!f?.mounted) return fail(''); const st = vanStop(state); if (!state.van || !st) return fail('No van');
  if (Math.hypot(state.player.x - st.x - 0.5, state.player.y - st.y - 0.5) > CONFIG.player.reach + 0.8) return fail('Too far');
  let n = 0, crops = 0;
  for (let i = f.crates.length - 1; i >= 0; i--) { const c = f.crates[i]; if (!dcrateCount(c)) continue; if (produceCrate(c)) { crops++; continue; } if (vanLoaded(state) >= vanSlots(state)) break; onVan(state, c.items); f.crates.splice(i, 1); n++; }
  if (!n) return fail(crops ? 'Crops go on the truck: the van takes food' : f.crates.length ? (vanLoaded(state) >= vanSlots(state) ? `The van is full: ${vanSlots(state)} crates` : 'Those crates are empty: put something in them first') : 'Nothing on the forks');
  return { ok: true, msg: '', float: `Loaded ${n}: ${vanLoaded(state)} / ${vanSlots(state)}`, n };
}
// a crate pusher on the kitchen floor: each full crate of food touching it goes on the van while it has a slot, an empty set down in its place
export const kitchenPusherCrates = (state, x, y) => N4.map(([dx, dy]) => ({ x: x + dx, y: y + dy, t: tileAt(state.world, x + dx, y + dy) })).filter(c => c.t?.obj?.kind === 'dcrate' && c.t.kfloor);
export function vanPusherPass(state) {
  if (!state.van || !vanStop(state)) return 0;
  const w = state.world, pw = lineNet(state); let n = 0;
  for (const { x, y, t } of machineTiles(state, 'pusher')) {
    if (t.obj.off || !t.kfloor || !pw.on.has(y * w.w + x)) continue;
    for (const c of kitchenPusherCrates(state, x, y)) {
      if (dcrateCount(c.t.obj) < crateHolds(state) || produceCrate(c.t.obj)) continue;
      if (vanLoaded(state) >= vanSlots(state)) return n;
      onVan(state, c.t.obj.items); c.t.obj = { kind: 'dcrate', items: [] }; n++;
    }
  }
  return n;
}
// what food fetches from the grocer, a dish name at a time: dearest first, the first few at full price, then cheaper.
// `at`: the time it is judged at (how fresh). What has gone off, is Poor or still frozen fetches nothing.
export function vanPrice(state, items, at = state.minutes, note = false) {
  const by = new Map(), out = { total: 0, count: 0, lines: [], left: 0 };
  for (const d of items) { if (!isFoodItem(d)) continue; const f = freshness(d, at); if (f <= 0 || isFrozen(d, at) || isPoor(d)) { out.left += d.qty; continue; } const e = by.get(d.name) || { name: d.name, units: [], d }; for (let i = 0; i < d.qty; i++) e.units.push({ v: d.each * f, d }); by.set(d.name, e); }
  for (const e of by.values()) { e.units.sort((a, b) => b.v - a.v); let tot = 0, cut = 0; e.units.forEach(({ v, d }, i) => { const f = demandFactor(i + 1, K().demand); if (f === 1 && note) noteVan(state, d.dish, d.grade, 1); tot += v * f; if (f < 1) cut++; }); tot = r2(tot); out.total += tot; out.count += e.units.length; out.lines.push({ name: e.name, dish: e.d.dish, colours: e.d.colours, grade: e.d.grade, qty: e.units.length, total: tot, full: e.units.length - cut, cut }); }
  out.total = r2(out.total); return out;
}
// The night: the van drives off with what is on it and pays (Build 252: as it all stood when it came, the evening before;
// Build 260: only what sold at full price counts for the ladder). What fetched nothing is thrown away.
export function vanNight(state) {
  if (!state.van) return null; const items = vanItems(state); if (!items.length) return null;
  const at = (dayOf(state) - 1) * 1440 - (24 - K().vanHour) * 60, out = vanPrice(state, items, at, true); state.van.bed = [];
  if (!out.count) return out.left ? out : null;
  state.money = r2(state.money + out.total); earn(state, 'kitchen', out.total); state.stats.sold = (state.stats.sold || 0) + out.count;
  return out;
}
// food into a crate by hand: jars, tubs and bags under your label, not gone off, not Poor, not frozen; a crate of crops won't take them
export const foodRefusal = (state, it) => isSpoiled(it, state.minutes) ? 'It has gone mouldy: the grocer won\'t have it' : isPoor(it) ? 'Poor: the grocer won\'t have it. Eat it, or compost it' : isFrozen(it, state.minutes) ? 'Frozen: let it thaw before it goes in a crate' : null;
export const crateWord = state => crateKind(state).name.toLowerCase();
// where the van stop goes when the kitchen is set up, or an older farm gets its van: the free spot beside the kitchen floor nearest the house door
export function placeVanStop(state) {
  const w = state.world, door = BUILDINGS.house.door; let best = null;
  for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { if (!vanStopOk(state, x, y)) continue; const d = Math.hypot(x - door.x, y - door.y); if (!best || d < best.d) best = { x, y, d }; }
  if (!best) return null; tileAt(w, best.x, best.y).obj = { kind: 'vanstop' }; state.beltRev = (state.beltRev || 0) + 1; return { x: best.x, y: best.y };
}

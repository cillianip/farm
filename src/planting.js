// The planting plan (Build 253): what every planter sows, seen and changed on one map. A planter keeps `crop` (what it sows
// and refills with), `paused` (it sows nothing; its fertiliser still goes on) and `was`, the crop it is changing from: it
// sows the new one as beds come free, the old one only while it has no seed of the new, and a regrowing plant of the old
// crop makes way after its next picking. Splitters keep no seed of a crop whose
// planters are all paused, or once there is seed enough to sow every bed again (Build 314).
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { addItem } from './items.js';
import { machineTiles, machineTier, lineNet, chestTiles, stackedOf, allRacks, seedsFromProduce } from './sim.js';

const seedQty = list => (list || []).reduce((a, p) => a + p.qty, 0);
const bump = state => { state.planRev = (state.planRev || 0) + 1; };
export const planCropOf = o => o.crop || o.seeds?.[0]?.species || null;   // a planter from before Build 181 sows what it holds
// the pile a planter sows from next: its own crop first, then whatever else it holds (the old crop); none while paused
export function sowFrom(o) { if (o.paused || !o.seeds?.length) return null; return o.seeds.find(p => p.species === o.crop && p.qty > 0) || o.seeds[0]; }
export function storesFor(state, x, y, net = lineNet(state)) { const c = net.comp.get(y * state.world.w + x); return c == null ? [] : chestTiles(state).filter(({ x: cx, y: cy, t }) => t.line && net.comp.get(cy * state.world.w + cx) === c).map(({ t }) => t.obj); }
export const seedsIn = (stores, species) => stores.reduce((a, ch) => a + ch.slots.reduce((n, it) => n + (it?.kind === 'seed' && it.species === species ? it.qty : 0), 0), 0);
const reachBeds = (state, x, y, r) => { const out = []; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const b = tileAt(state.world, x + dx, y + dy); if (b?.tilled && !b.obj) out.push({ x: x + dx, y: y + dy, t: b }); } return out; };
// every planter, for the map
export function plantingPlan(state) {
  const net = lineNet(state);
  return machineTiles(state, 'planter').map(({ x, y, t }) => {
    const o = t.obj, r = machineTier(o).radius, crop = planCropOf(o), beds = reachBeds(state, x, y, r), stores = storesFor(state, x, y, net);
    return { x, y, o, r, crop, was: o.was && o.was !== crop ? o.was : null, paused: !!o.paused, off: !!o.off, on: net.on.has(y * state.world.w + x), beds: beds.length, growing: beds.filter(b => b.t.crop && b.t.crop.speciesId === crop).length, old: o.was ? beds.filter(b => b.t.crop?.speciesId === o.was).length : 0, box: seedQty((o.seeds || []).filter(p => p.species === crop)), store: crop ? seedsIn(stores, crop) : 0 };
  });
}
// the crops on the plan, one row each: beds growing, planters, seeds ready for them
export function planCrops(state, plan = plantingPlan(state)) {
  const rows = new Map();
  for (const p of plan) { if (!p.crop || !state.species[p.crop]) continue; const R = rows.get(p.crop) || { species: p.crop, planters: [], beds: 0, seeds: 0, paused: 0, box: 0, store: 0 }; R.planters.push(p); R.beds += p.growing; R.box += p.box; R.store = Math.max(R.store, p.store); if (p.paused) R.paused++; rows.set(p.crop, R); }
  for (const R of rows.values()) R.seeds = R.box + R.store; return [...rows.values()].sort((a, b) => b.planters.length - a.planters.length || b.beds - a.beds);
}
// the seeds you could sow: what lies in chests on these planters' lines, and what you have elsewhere (pockets, other chests)
export function planSeeds(state, sel = []) {
  const net = lineNet(state), near = new Set(sel.flatMap(p => storesFor(state, p.x, p.y, net))), out = new Map(), add = (id, k, n) => { if (!state.species[id]) return; const e = out.get(id) || { species: id, store: 0, else: 0 }; e[k] += n; out.set(id, e); };
  for (const { t } of chestTiles(state)) for (const it of t.obj.slots) if (it?.kind === 'seed') add(it.species, near.has(t.obj) ? 'store' : 'else', it.qty);
  for (const inv of [state.inventory, state.chest]) for (const it of inv.slots) if (it?.kind === 'seed') add(it.species, 'else', it.qty);
  for (const p of sel) for (const s of p.o.seeds || []) add(s.species, 'store', s.qty);
  return [...out.values()].sort((a, b) => b.store - a.store || b.else - a.else);
}
const each = (state, list, f) => { let n = 0; for (const { x, y } of list) { const o = stackedOf(tileAt(state.world, x, y), 'planter'); if (o) { f(o); n++; } } bump(state); return n; };
export function setPlanCrop(state, list, species) {
  const sp = state.species[species]; if (!sp) return { ok: false, msg: '' };
  const n = each(state, list, o => { const now = planCropOf(o); delete o.paused; if (now === species) { if (o.was === species) delete o.was; return; } if (now) o.was = now; else delete o.was; o.crop = species; if (o.was === species) delete o.was; });
  return n ? { ok: true, msg: `${n} ${n === 1 ? 'planter sows' : 'planters sow'} ${sp.name} from now on` } : { ok: false, msg: 'Pick a planter on the map first' };
}
export function setPlanPaused(state, list, paused) { const n = each(state, list, o => { if (paused) o.paused = true; else delete o.paused; }); return n ? { ok: true, msg: '' } : { ok: false, msg: 'Pick a planter on the map first' }; }
// Filling a planter's box from its stores: the new crop first, and while there is none of that a few of the old one. Old
// seeds in the way of new ones go back to a chest.
export function refillPlanter(o, stores) {
  if (!o.crop && o.seeds?.[0]) o.crop = o.seeds[0].species;
  if (o.paused || !o.crop) return; const cap = CONFIG.power.planter.seeds, take = (species, want) => { let room = Math.min(want, cap - seedQty(o.seeds)); if (room <= 0) return; for (const ch of stores) for (const sl of ch.slots) { if (room <= 0) return; if (sl?.kind !== 'seed' || sl.species !== species || !(sl.qty > 0)) continue; const n = Math.min(room, sl.qty), have = o.seeds.find(p => p.species === species); sl.qty -= n; room -= n; if (have) have.qty += n; else o.seeds.push({ species, qty: n }); } };
  const own = () => o.seeds.some(p => p.species === o.crop && p.qty > 0);
  if (o.was && seedsIn(stores, o.crop)) for (const p of o.seeds.filter(p => p.species === o.was)) for (const ch of stores) { if (!p.qty) break; p.qty = addItem(ch, { kind: 'seed', species: p.species, qty: p.qty }); }
  o.seeds = o.seeds.filter(p => p.qty > 0); take(o.crop, cap);
  if (o.was && !own() && !o.seeds.length) take(o.was, 4);
}
// the change is done once the new crop is in the box and none of the old is left in its beds
export function settlePlanter(state, o, x, y) { if (o.was && o.seeds?.some(p => p.species === o.crop) && !reachBeds(state, x, y, machineTier(o).radius).some(b => b.t.crop?.speciesId === o.was)) { delete o.was; bump(state); } }
// a regrowing plant just picked: does it make way? (its planter is changing crop and has the new seed ready)
export function makesWay(state, x, y, species) {
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const o = stackedOf(tileAt(state.world, x + dx, y + dy), 'planter'); if (o && o.was === species && o.crop !== species && !o.paused && Math.max(Math.abs(dx), Math.abs(dy)) <= machineTier(o).radius && o.seeds?.some(p => p.species === o.crop && p.qty > 0)) return true; }
  return false;
}
// crops the gates should keep no seed of: every planter that sows them is paused (while changing crop, the old one's seed is still wanted)
const CACHE = new WeakMap();
export function noSeedOf(state) {
  const key = `${state.planRev || 0}:${Math.floor(state.minutes / 30)}`, c = CACHE.get(state); if (c?.key === key) return c.set;
  const live = new Set(), gone = new Set(); for (const { t } of machineTiles(state, 'planter')) { const o = t.obj, k = planCropOf(o); if (k) (o.paused ? gone : live).add(k); if (o.was) live.add(o.was); }
  for (const k of live) gone.delete(k); CACHE.set(state, { key, set: gone }); return gone;
}
// Build 314: crops with seed enough already: in chests, planter boxes and on the drying trays, at least one sowing of every
// bed their planters reach. A splitter keeps none of them until the planters have used some.
const ENOUGH = new WeakMap();
export function seedEnough(state) {
  const key = `${state.planRev || 0}:${Math.floor(state.minutes / 30)}`, c = ENOUGH.get(state); if (c?.key === key) return c.set;
  const beds = new Map(), have = new Map(), add = (m, k, n) => m.set(k, (m.get(k) || 0) + n);
  for (const { x, y, t } of machineTiles(state, 'planter')) { const o = t.obj, k = planCropOf(o); if (k && !o.paused) add(beds, k, reachBeds(state, x, y, machineTier(o).radius).length); for (const p of o.seeds || []) add(have, p.species, p.qty); }
  for (const { t } of chestTiles(state)) for (const it of t.obj.slots) if (it?.kind === 'seed') add(have, it.species, it.qty);
  for (const R of allRacks(state)) for (const T of R.rack.trays || []) { const sp = T.item && state.species[T.item.species]; if (sp) add(have, T.item.species, T.item.seeds ?? seedsFromProduce(sp)); }
  const set = new Set(); for (const [k, n] of beds) if ((have.get(k) || 0) >= Math.max(10, n)) set.add(k);
  ENOUGH.set(state, { key, set }); return set;
}

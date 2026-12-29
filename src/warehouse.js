// Build 397: the warehouse, where the online shop keeps what it sells (ONLINE.md). A walled floor east of the bay: racks of
// three shelves, a crate on each, and the shop's desk. Built here, first, as the building itself.
import { CONFIG } from './config.js';
import { itemName } from './items.js';
import { GRADES } from './kitchen.js';   /* 796 */
import { tileAt, WAREHOUSE, WH_RACKS, WH_DESK, inWarehouse, WH_COLD, WH_COLD_RACKS, inColdRoom } from './world.js';
import { inReach, dcrateCount, isBin } from './sim.js';

export const WH_SHELVES = 3;
export const isRack = o => o?.kind === 'rack';
export const rackCrates = o => (o?.shelves || []).filter(Boolean);
// put the building up: its ground cleared, the floor laid, the racks and the desk in place
export function buildWarehouse(state) {
  const w = state.world; if (w.warehouse) return false; w.warehouse = true;
  for (let y = WAREHOUSE.y0; y <= WAREHOUSE.y1; y++) for (let x = WAREHOUSE.x0; x <= WAREHOUSE.x1; x++) { const t = tileAt(w, x, y); t.crop = null; t.tilled = false; t.obj = null; }
  for (const r of WH_RACKS) tileAt(w, r.x, r.y).obj = { kind: 'rack', shelves: [null, null, null] };
  for (let i = 0; i < WH_DESK.w; i++) tileAt(w, WH_DESK.x + i, WH_DESK.y).obj = { kind: 'whdesk', ...(i ? { part: 1 } : {}) };
  state.lineRev = (state.lineRev || 0) + 1; return true;
}
export const inWarehouseFloor = (state, x, y) => !!state.world.warehouse && inWarehouse(x, y);
// Build 403: milk and meat need cold: a crate with any in it is a cold crate, and goes out on a refrigerated truck
export const isColdItem = it => it?.product === 'milk' || !!it?.product?.startsWith?.('m:') || it?.kind === 'milk' || it?.kind === 'meat';
export const coldCrate = o => (o?.items || []).some(isColdItem);
// the cold room, a wing east of the warehouse: its floor, its three racks; built once
export function buildColdRoom(state) {
  const w = state.world; if (w.coldroom || !w.warehouse) return false; w.coldroom = true;
  for (let y = WH_COLD.y0; y <= WH_COLD.y1; y++) for (let x = WH_COLD.x0 + 1; x <= WH_COLD.x1; x++) { const t = tileAt(w, x, y); t.crop = null; t.tilled = false; t.obj = null; }
  for (const r of WH_COLD_RACKS) tileAt(w, r.x, r.y).obj = { kind: 'rack', cold: true, shelves: [null, null, null] };
  state.lineRev = (state.lineRev || 0) + 1; return true;
}
export const rackSpots = state => [...(state.world.warehouse ? WH_RACKS : []), ...(state.world.coldroom ? WH_COLD_RACKS : [])];
// Build 398: a dock is marked (striped, its arrow, IN or OUT over the door) once its machine works it: the rollers take crates
// in from the IN dock, the crane brings sold crates to the OUT dock. Neither is built yet
export const whDockOn = (state, k) => !!state.warehouseKit?.rollers;   // Build 421: both docks are the rollers'
// Build 398: a crate onto a shelf, or off it: by hand (the crate you carry; empty hands take one) or on the forklift (the
// top crate on the forks; forks with room lift one). Bulk bins are the railway's and stay off the racks; an empty crate has
// nothing to sell
const fail = msg => ({ ok: false, msg });
const rackAt = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; return isRack(o) && (inWarehouse(x, y) || (state.world.coldroom && inColdRoom(x, y))) ? o : null; };
export function rackPut(state, x, y, shelf) {
  const o = rackAt(state, x, y), f = state.forklift; if (!o) return fail(''); if (!inReach(state, x, y)) return fail('Too far');
  const forks = !!f?.mounted, c = forks ? f.crates[f.crates.length - 1] : state.carrying === 'dcrate' ? state.carriedCrate : null;
  if (!c) return fail(forks ? 'Nothing on the forks' : 'Carry a crate to the rack');
  if (isBin(c)) return fail('Bulk bins go by rail: they stay off the racks'); if (!dcrateCount(c)) return fail('That crate is empty: fill it first');
  if (coldCrate(c) && !o.cold) return fail(state.world.coldroom ? 'Milk and meat keep in the cold room: the racks through the door on the east wall' : 'Milk and meat need the cold room to be sold: it is in the catalogue, under Online');   // Build 403
  if (!coldCrate(c) && o.cold) return fail('The cold room is for milk and meat: this crate goes on the racks outside');
  const i = shelf != null && !o.shelves[shelf] ? shelf : o.shelves.findIndex(v => !v); if (i < 0) return fail(`The rack is full: ${WH_SHELVES} crates`);
  o.shelves[i] = { items: c.items || [], ...(c.sold ? { sold: c.sold } : { listedAt: state.minutes }) }; if (forks) f.crates.pop(); else { state.carriedCrate = null; state.carrying = null; }   // Build 399: on a shelf, it is listed (a bought one keeps its order)
  state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: ['On the bottom shelf', 'On the middle shelf', 'On the top shelf'][i], shelf: i };
}
export function rackTake(state, x, y, shelf) {
  const o = rackAt(state, x, y), f = state.forklift; if (!o) return fail(''); if (!inReach(state, x, y)) return fail('Too far');
  const i = shelf != null && o.shelves[shelf] ? shelf : [2, 1, 0].find(k => o.shelves[k]); if (i == null) return fail('The rack is empty');
  const c = o.shelves[i];
  if (f?.mounted) { if (f.thing) return fail('Set the machine down first'); if (f.crates.some(isBin)) return fail("Bins and crates don't share the forks"); if (f.crates.length >= CONFIG.forklift.forks) return fail(`The forks hold ${CONFIG.forklift.forks} crates`); f.crates.push({ items: c.items, ...(c.sold ? { sold: c.sold } : {}) }); }
  else { if (state.carrying) return fail('Hands full'); state.carriedCrate = { kind: 'dcrate', items: c.items, ...(c.sold ? { sold: c.sold } : {}) }; state.carrying = 'dcrate'; }   // Build 399: off the rack, an unsold crate is no longer listed
  o.shelves[i] = null; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: f?.mounted ? `Lifted ${f.crates.length} / ${CONFIG.forklift.forks}` : 'Taken', shelf: i };
}
// what a crate holds, in a few words: the crops by how many, with their stars
export function crateWords(state, c) {
  if ((c?.items || []).some(it => it.dish)) { const by = new Map(); for (const it of c.items) { const k = `${itemName(it, state.species)}|${it.grade ?? ''}`; by.set(k, (by.get(k) || 0) + (it.qty || 1)); } return [...by].sort((a, b) => b[1] - a[1]).map(([k, n]) => { const i = k.lastIndexOf('|'), g = k.slice(i + 1); return `${n} ${k.slice(0, i)}${g !== '' ? ` (${GRADES[+g]?.word || ''})` : ''}`; }).join(', '); }   /* 796: food by name and grade */
  const by = new Map(); for (const it of c?.items || []) { const k = `${it.species}|${it.q || 0}|${it.product || ''}`; by.set(k, (by.get(k) || 0) + (it.qty || 1)); }
  return [...by].sort((a, b) => b[1] - a[1]).map(([k, n]) => { const [sp, q, pr] = k.split('|'); return `${n} ${state.species[sp]?.name || 'crop'}${pr === 'dried' ? ' (dried)' : ''}${+q ? ' ' + '★'.repeat(+q) : ''}`; }).join(', ');
}

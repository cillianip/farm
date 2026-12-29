// Build 421: warehouse automation (ONLINE.md). The crane, a gantry on rails over the racks: it lifts a crate the rollers
// bring in onto a free shelf, and fetches each bought crate off its shelf: a near buyer's crops to the OUT rollers when
// they are bought, else to the dispatch row (food for the van, cold or far orders, and every order before the rollers).
// The rollers: a crate on the IN dock outside rolls in through the door to the crane (a full one, or any if no hopper
// beside it is still filling it; an empty takes its place by a hopper, so it keeps filling); bought crates roll out
// through the OUT door to the OUT dock, which loads them onto a truck that is here and has room.
// Everything moves in game minutes, so it carries on asleep; the crates it holds are still counted as the shop's.
import { CONFIG } from './config.js';
import { tileAt, WH_RACKS, WH_DISPATCH, WH_DOCKS, WH_COLD_RACKS } from './world.js';
import { isRack, coldCrate } from './warehouse.js';
import { dcrateCount, crateHolds, isDcrate, isBin, nearestTruck, truckAway, isFreightBay, truckOf, truckSlots } from './sim.js';
import { foodCrate, vanFood } from './van.js';

const K = () => CONFIG.whauto;
export const IN_PATH = [{ x: 44, y: 33 }, { x: 45, y: 33 }, { x: 46, y: 33 }], OUT_PATH = [{ x: 46, y: 31 }, { x: 45, y: 31 }, { x: 44, y: 31 }];
// the roller tiles: 'in' or 'out' (moving east or west), or null
export const rollerAt = (state, x, y) => !state.warehouseKit?.rollers ? null : IN_PATH.some(p => p.x === x && p.y === y) ? 'in' : OUT_PATH.some(p => p.x === x && p.y === y) ? 'out' : null;
// the rollers' tiles indoors and the doors: kept clear (the docks are where crates are set and taken)
export const rollerKeepClear = (state, x, y) => !!rollerAt(state, x, y) && x !== WH_DOCKS.in.x;
export const hasCrane = state => !!state.warehouseKit?.crane;
export const whAutoOf = state => state.whAuto || (state.whAuto = { cx: 49, cy: 31, hook: 0, job: null, rin: null, rout: null });
// how far east the crane runs: to the cold room's far racks once it is built
export const craneEast = state => state.world.coldroom ? 57 : 53;
export const autoCrates = state => { const A = state.whAuto; return A ? [A.job?.c, A.rin?.c, A.rout?.c].filter(Boolean) : []; };
const plain = c => ({ items: c.items || [], ...(c.sold ? { sold: c.sold } : c.listedAt != null ? { listedAt: c.listedAt } : {}) });
// Build 422: with the cold room built, its racks too: the crane's rails run on over its door
const racksFor = (state, cold) => cold ? (state.world.coldroom ? WH_COLD_RACKS : []) : WH_RACKS;
const shelfOf = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; return isRack(o) && (!o.cold || !!state.world.coldroom) ? o : null; };
// a near buyer's crate the truck at the bay takes: not food (the van) or a far order (the train); milk or meat only with the refrigeration unit
const nearCrop = (state, c) => !!c.sold && !c.sold.far && !foodCrate(c) && (!coldCrate(c) || !!state.truck?.cold);
const freeShelf = (state, from, cold = false) => { let best = null; for (const R of racksFor(state, cold)) { const o = shelfOf(state, R.x, R.y); if (!o) continue; const i = o.shelves.findIndex(v => !v); if (i < 0) continue; const d = Math.abs(R.x - from.x) + Math.abs(R.y - from.y) + i * 0.1; if (!best || d < best.d) best = { x: R.x, y: R.y, i, d }; } return best; };
const freeDispatch = state => { const p = state.player; return WH_DISPATCH.find(q => !tileAt(state.world, q.x, q.y).obj && !(Math.floor(p.x) === q.x && Math.floor(p.y) === q.y)) || null; };
// the next job, when the crane is idle: a crate the rollers brought in first, then the oldest bought crate on a shelf
function nextJob(state) {
  const A = state.whAuto;
  if (A.rin && A.rin.p >= 2) { const to = freeShelf(state, IN_PATH[2], coldCrate(A.rin.c)); if (to) return { from: { x: 46, y: 33, at: 'in' }, to: { ...to, at: 'shelf' } }; }
  const sold = []; for (const R of [...WH_RACKS, ...racksFor(state, true)]) { const o = shelfOf(state, R.x, R.y); if (o) o.shelves.forEach((c, i) => { if (c?.sold) sold.push({ x: R.x, y: R.y, i, c }); }); }
  sold.sort((a, b) => a.c.sold.no - b.c.sold.no);
  for (const s of sold) {
    const out = state.warehouseKit?.rollers && nearCrop(state, s.c);
    if (out) { if (!A.rout) return { from: { x: s.x, y: s.y, i: s.i, at: 'shelf' }, to: { x: 46, y: 31, at: 'out' } }; continue; }   // waits on its shelf till the rollers are free
    const d = freeDispatch(state); if (d) return { from: { x: s.x, y: s.y, i: s.i, at: 'shelf' }, to: { ...d, at: 'dispatch' } };
  }
  return null;
}
// how high the hook's crate sits at a place, in pixels: a shelf's height, or the floor
const levelAt = q => q.at === 'shelf' ? [3, 12, 21][q.i] : 1;
export const craneUp = 26;   // the crate's height on the hook as it travels, in pixels
// lift the crate at a place: from a shelf (still there, and still bought if it is going out) or off the rollers
function take(state, job) {
  const f = job.from, A = state.whAuto;
  if (f.at === 'in') { if (!A.rin) return false; job.c = A.rin.c; A.rin = null; return true; }
  const o = shelfOf(state, f.x, f.y), c = o?.shelves[f.i]; if (!c || (job.to.at !== 'shelf' && !c.sold)) return false;
  job.c = plain(c); o.shelves[f.i] = null; state.beltRev = (state.beltRev || 0) + 1; return true;
}
// set it down; if the place was taken meanwhile, find another and go there
function drop(state, job) {
  const t = job.to, A = state.whAuto, c = job.c;
  if (t.at === 'shelf') { const o = shelfOf(state, t.x, t.y); if (o && !o.shelves[t.i]) { o.shelves[t.i] = c.sold ? c : { items: c.items, listedAt: state.minutes }; state.beltRev = (state.beltRev || 0) + 1; return true; } }
  else if (t.at === 'dispatch') { const g = tileAt(state.world, t.x, t.y); if (!g.obj) { g.obj = { kind: 'dcrate', ...c }; state.beltRev = (state.beltRev || 0) + 1; return true; } }
  else if (t.at === 'out' && !A.rout) { A.rout = { c, p: 0 }; return true; }
  const s = !c.sold ? freeShelf(state, t, coldCrate(c)) : null, d = !s ? freeDispatch(state) : null; if (s) job.to = { ...s, at: 'shelf' }; else if (d) job.to = { ...d, at: 'dispatch' }; else return false;   // nowhere yet: it holds on
  job.ph = 3; job.t = 0; job.d = null; return false;
}
// the crane, a phase at a time: to the crate, hook down, up with it, across, down, up
function craneStep(state, dt) {
  const A = state.whAuto; let left = dt;
  for (let guard = 0; left > 1e-6 && guard < 40; guard++) {
    if (!A.job) { A.job = nextJob(state); if (!A.job) { A.hook = Math.max(0, A.hook - left / K().hook); return; } A.job.ph = 0; A.job.t = 0; }
    const J = A.job, goal = J.ph < 3 ? J.from : J.to;
    if (J.ph === 0 || J.ph === 3) { const dx = goal.x - A.cx, dy = goal.y - A.cy, dist = Math.hypot(dx, dy), step = K().crane * left;
      if (dist <= step) { A.cx = goal.x; A.cy = goal.y; left -= dist / K().crane; J.ph++; } else { A.cx += dx / dist * step; A.cy += dy / dist * step; left = 0; } continue; }
    const need = K().hook * (1 - (J.t || 0)), use = Math.min(left, need); J.t = (J.t || 0) + use / K().hook; left -= use;
    A.hook = J.ph === 1 || J.ph === 4 ? J.t : 1 - J.t; A.level = levelAt(goal);
    if (J.t < 1 - 1e-9) continue; J.t = 0;
    if (J.ph === 1) { if (!take(state, J)) { A.job = null; continue; } J.ph = 2; }
    else if (J.ph === 4) { if (!drop(state, J)) { if (J.ph === 4) { J.t = 1; return; } continue; } J.c = null; J.ph = 5; }   // dropped: up empty
    else if (J.ph === 2) J.ph = 3;
    else if (J.ph === 5) A.job = null;
  }
}
// the rollers: the IN dock's crate in, along to the crane; a bought crate out, along to the OUT dock
function rollersStep(state, dt) {
  const A = state.whAuto, w = state.world, D = tileAt(w, WH_DOCKS.in.x, WH_DOCKS.in.y);
  if (!A.rin && isDcrate(D) && !isBin(D.obj) && dcrateCount(D.obj) > 0 && (!coldCrate(D.obj) || !!w.coldroom)) {   // Build 422: milk and meat too, with the cold room
    const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], hop = N4.map(([dx, dy]) => tileAt(w, WH_DOCKS.in.x + dx, WH_DOCKS.in.y + dy)?.obj).find(o => o?.kind === 'hopper');
    if (dcrateCount(D.obj) >= crateHolds(state, D.obj) || !hop || !hop.held?.length) { A.rin = { c: plain(D.obj), p: 0 }; state.stats.rolledIn = (state.stats.rolledIn || 0) + 1; D.obj = hop ? { kind: 'dcrate', items: [] } : null; state.beltRev = (state.beltRev || 0) + 1; }
  }
  if (A.rin && A.rin.p < 2) A.rin.p = Math.min(2, A.rin.p + dt * K().roll);
  if (A.rout) { A.rout.p = Math.min(2, A.rout.p + dt * K().roll); const O = tileAt(w, WH_DOCKS.out.x, WH_DOCKS.out.y); if (A.rout.p >= 2 && !O.obj) { O.obj = { kind: 'dcrate', ...A.rout.c }; A.rout = null; state.beltRev = (state.beltRev || 0) + 1; } }
  dockLoad(state);
}
// the truck a bought crate goes on from (x, y): the nearest that is here, has room, and suits it (as a crate pusher picks)
export function truckFor(state, c, x, y) {
  const bin = isBin(c); return nearestTruck(state, x + 0.5, y + 0.5).find(q => !truckAway(state, q.b) && (!bin || isFreightBay(state, q.b)) && !!c.sold?.far === isFreightBay(state, q.b) && (!coldCrate(c) || isFreightBay(state, q.b) || !!truckOf(state, q.b).cold) && (truckOf(state, q.b).bed || []).length < truckSlots(state, q.b)) || null;
}
// the OUT dock loads a bought crate standing on it onto a truck
export function dockLoad(state) {
  if (!state.warehouseKit?.rollers || !state.truck) return 0; const { x, y } = WH_DOCKS.out, t = tileAt(state.world, x, y);
  if (!isDcrate(t) || !t.obj.sold || vanFood(t.obj)) return 0; const to = truckFor(state, t.obj, x, y); if (!to) return 0;
  const T = truckOf(state, to.b); (T.bed = T.bed || []).push({ items: t.obj.items, sold: t.obj.sold }); t.obj = null; (state.pushed = state.pushed || []).push({ x, y, idx: T.bed.length - 1, b: to.b }); state.beltRev = (state.beltRev || 0) + 1; return 1;
}
export function whAutoTick(state, dt) {
  if (!state.world.warehouse || !(hasCrane(state) || state.warehouseKit?.rollers)) return; whAutoOf(state);
  if (state.warehouseKit?.rollers) rollersStep(state, dt);
  if (hasCrane(state)) craneStep(state, dt);
}

// Build 435: the cheese cave. Bought, then dug over a few days beside the farmhouse (a fenced site, then a hatch); below
// it, rows added under the farm's map: a stone floor in the rock, lantern-lit, its steps up in the back wall and shelves
// along it for cheese to age on. Every land deed you own takes in the ground under it too: each lets you dig one more
// room, smaller than the plot above. In the farm's own map, so walking, clicks and saves work as on the farm.
import { CONFIG } from './config.js';
import { caskOff, caskFull, caskDays, caskEmptyOut } from './brewing.js';   // Build 651 (657: the cask as a carried thing)
import { addItem } from './items.js';
import { tileAt, CAVE, caveRoomX, isCleared, START_CHUNKS } from './world.js';
import { dayOf, inReach } from './sim.js';
import { wheelOff, bestWheel } from './cheese.js';

const C = () => CONFIG.cave, fail = msg => ({ ok: false, msg });
export const caveOf = state => state.cave || null;
export const caveOpen = state => !!state.cave?.open;
export const inCave = state => { const y = state.player?.y ?? 0; return y >= CAVE.y0 - 0.2 && y < CAVE.y0 + CAVE.h; };   // Build 452: the store's rows are below
// where the hatch goes: beside the farmhouse, the first of these spots free
const SITES = [[32, 16], [33, 16], [32, 15], [33, 15], [24, 16], [24, 15], [31, 15]];
const freeSite = state => SITES.map(([x, y]) => ({ x, y })).find(({ x, y }) => { const t = tileAt(state.world, x, y); return t && t.t === 'grass' && isCleared(state.world, x, y) && !t.obj && !t.crop && !t.tilled && !t.belt && !t.pipe && !t.line && !t.kfloor; }) || null;
// the rooms the deeds allow: one for each plot bought (the farm's first four are not deeds)
export const deedsOwned = state => Math.max(0, (state.world.chunks?.length || 0) - START_CHUNKS.length);
export const roomsDug = state => state.cave?.rooms || 0;
export const roomsFree = state => Math.max(0, Math.min(CAVE.maxBays, deedsOwned(state)) - roomsDug(state) - (state.cave?.dig ? 1 : 0));
export const digPrice = state => C().dig[Math.min(C().dig.length - 1, roomsDug(state))];
export const caveRight = state => roomsDug(state) ? caveRoomX(roomsDug(state) - 1) + CAVE.bay - 1 : CAVE.x0 + CAVE.start;   // the last floor column
export const caveStairs = { x: CAVE.stairs, y: CAVE.floor0 - 1 };
export const caveFoot = { x: CAVE.stairs + 0.5, y: CAVE.floor0 + 0.9 };

export function buyCave(state) {
  if (state.cave) return fail(state.cave.open ? 'You have the cave' : 'The cave is being dug');
  const site = freeSite(state); if (!site) return fail('Clear a spot beside the farmhouse for the hatch (right of the house, by the chest)');
  tileAt(state.world, site.x, site.y).obj = { kind: 'cavesite' }; state.cave = { site, ready: dayOf(state) + C().days, since: state.minutes, open: false, rooms: 0 }; state.lineRev = (state.lineRev || 0) + 1;
  return { ok: true, msg: `The diggers start: the cave is ready on day ${state.cave.ready}` };
}
// the rows under the farm, rock, added once (an older save has none)
function addRows(state) {
  const w = state.world; if (w.h >= CAVE.y0 + CAVE.h) return; for (let y = w.h; y < CAVE.y0 + CAVE.h; y++) for (let x = 0; x < w.w; x++) w.tiles.push({ t: 'rock' }); w.h = CAVE.y0 + CAVE.h;
}
const carve = (state, x0, x1, shelves) => {
  const w = state.world; for (let y = CAVE.floor0; y < CAVE.floor0 + CAVE.rows; y++) for (let x = x0; x <= x1; x++) tileAt(w, x, y).t = 'cave';
  for (const x of shelves) tileAt(w, x, CAVE.floor0).obj = { kind: 'cshelf', wheels: Array(C().shelfHolds).fill(null) };
};
// a room: the rock between it and the last cut right away (Build 440: no pillar, the cave one long hall), and its floor
export const openJoin = (state, k) => { const p = caveRoomX(k) - 1; for (let y = CAVE.floor0; y < CAVE.floor0 + CAVE.rows; y++) { const t = tileAt(state.world, p, y); if (t && t.t === 'rock') t.t = 'cave'; } };
function carveRoom(state, k) {
  const x = caveRoomX(k), w = state.world; openJoin(state, k);
  carve(state, x, x + CAVE.bay - 1, Array.from({ length: C().shelvesPerRoom }, (_, i) => x + i));
}
export function caveMorning(state) {
  const K = state.cave; if (!K) return null; const day = dayOf(state), out = {};
  if (!K.open && day >= K.ready) { addRows(state); carve(state, CAVE.x0 + 1, CAVE.x0 + CAVE.start, [CAVE.x0 + 3, CAVE.x0 + 4, CAVE.x0 + 5, CAVE.x0 + 6]); K.open = true; const t = tileAt(state.world, K.site.x, K.site.y); if (t) t.obj = { kind: 'hatch' }; state.beltRev = (state.beltRev || 0) + 1; out.opened = true; }
  if (K.open && K.dig && day >= K.dig.ready) { carveRoom(state, K.rooms); K.rooms++; delete K.dig; state.beltRev = (state.beltRev || 0) + 1; out.dug = true; }
  return out.opened || out.dug ? out : null;
}
export function digRoom(state) {
  const K = state.cave; if (!K?.open) return fail('The cave first'); if (K.dig) return fail('A room is being dug already');
  if (roomsDug(state) >= CAVE.maxBays) return fail('The cave is as big as it goes'); if (!roomsFree(state)) return fail('Each room needs a land deed: buy another plot first');
  const price = digPrice(state); if (state.money < price) return fail(`It costs ${'$' + price.toLocaleString()}`);
  state.money = Math.round((state.money - price) * 100) / 100; K.dig = { ready: dayOf(state) + C().digDays, since: state.minutes }; return { ok: true, msg: `Digging: the new room is ready on day ${K.dig.ready}` };
}
// down the hatch and up the steps: where you stand after
export function goCave(state, down) {
  const K = state.cave; if (!K?.open) return fail(''); const p = state.player;
  if (down) { p.x = caveStairs.x + 0.5; p.y = caveStairs.y + 0.9; p.dir = 'down'; } else { p.x = K.site.x + 0.5; p.y = K.site.y + 0.55; p.dir = 'down'; }
  return { ok: true, msg: '' };
}
export const caveUpFoot = state => ({ x: state.cave.site.x + 0.5, y: state.cave.site.y + 1.4 });
// the shelves: what is on them, and one onto or off a shelf
export const shelfAt = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'cshelf') return null; while (o.wheels.length < C().shelfHolds) o.wheels.push(null); while (o.wheels.length > C().shelfHolds && !o.wheels[o.wheels.length - 1]) o.wheels.pop(); return o; };   // Build 438: three a shelf again (a Build 437 shelf keeps a wheel past three until it is taken)
export function caveShelves(state) { const out = [], w = state.world; if (!caveOpen(state)) return out; for (let y = CAVE.floor0; y < CAVE.floor0 + CAVE.rows; y++) for (let x = CAVE.x0; x <= caveRight(state); x++) { const o = shelfAt(state, x, y); if (o) out.push({ x, y, o }); } return out; }   // Build 438: anywhere on the floor
// Build 438: a shelf bought and set down on the cave floor: never on the foot of the steps, and never where it would cut off
// a piece of the floor or leave a shelf you cannot reach
export function caveCanShelf(state, x, y) {
  const w = state.world, t = tileAt(w, x, y), p = state.player; if (t?.t !== 'cave') return fail('Shelves go on the cave floor'); if (t.obj) return fail('Something stands there');
  if (x === CAVE.stairs && y === CAVE.floor0) return fail('Not at the foot of the steps'); if (Math.floor(p.x) === x && Math.floor(p.y) === y) return fail('You are standing there');
  const free = (X, Y) => tileAt(w, X, Y)?.t === 'cave' && !tileAt(w, X, Y).obj && !(X === x && Y === y), seen = new Set([`${CAVE.stairs},${CAVE.floor0}`]), q = [[CAVE.stairs, CAVE.floor0]], N = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (q.length) { const [X, Y] = q.pop(); for (const [dx, dy] of N) { const k = `${X + dx},${Y + dy}`; if (!seen.has(k) && free(X + dx, Y + dy)) { seen.add(k); q.push([X + dx, Y + dy]); } } }
  for (let Y = CAVE.floor0; Y < CAVE.floor0 + CAVE.rows; Y++) for (let X = CAVE.x0; X <= caveRight(state) + 1; X++) { if (free(X, Y) && !seen.has(`${X},${Y}`)) return fail('That would cut off part of the floor'); const o = tileAt(w, X, Y)?.obj; if ((o?.kind === 'cshelf' || (X === x && Y === y)) && !N.some(([dx, dy]) => seen.has(`${X + dx},${Y + dy}`))) return fail('A shelf there could not be reached'); }
  return { ok: true };
}
export function placeShelf(state, slotIndex, x, y) {
  const r = caveCanShelf(state, x, y); if (!r.ok) return r; const it = state.inventory.slots[slotIndex]; if (it?.kind !== 'cshelf') return fail('');
  it.qty--; if (!it.qty) state.inventory.slots[slotIndex] = null; tileAt(state.world, x, y).obj = { kind: 'cshelf', wheels: Array(C().shelfHolds).fill(null) }; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: 'Set' };
}
// Build 551: a wheel's look for the art: its firmness band, blue or not, the flecks of what was stirred in
export const firmBand = f => f < 1 / 3 ? 'soft' : f < 2 / 3 ? 'medium' : 'hard';   // Build 552: three, not four
export const wheelLookOf = w => w?.kind === 'cask' ? { look: 'cask', colour: w.bottles ? w.colour || 'amber' : 'empty' } : ({ look: firmBand(w.firm ?? 0.6), blue: !!w.blue, ring: w.ring || w.flecks?.[0] || null, stamp: w.stamp || null });   // Build 557: the ring (a Build 551–556 wheel's first fleck colour stands in)
export const wheelLook = w => w ? wheelLookOf(w) : null;
export const isWheel = it => it?.kind === 'dish' && it.dish === 'cheese';
const isCaskIt = it => it?.kind === 'cask';   // Build 651: a cask of ale conditions on the same shelves
export function shelfPut(state, x, y, slotIndex, place = null) {
  const o = shelfAt(state, x, y), it = state.inventory.slots[slotIndex]; if (!o) return fail(''); if (!inReach(state, x, y)) return fail('Too far');
  if (isCaskIt(it)) return fail('A cask goes on from your arms: fill it at the copper and carry it here');   /* Build 657 */
  if (!isWheel(it)) return fail('Wheels of cheese and casks of ale age on these shelves'); const i = place != null && !o.wheels[place] ? place : o.wheels.findIndex(v => !v); if (i < 0) return fail(`A shelf holds ${C().shelfHolds} wheels`);
  const one = { ...it, qty: 1, shelvedAt: state.minutes }; it.qty--; if (!it.qty) state.inventory.slots[slotIndex] = null; o.wheels[i] = one; return { ok: true, msg: '', float: 'On the shelf' };
}
export function shelfTake(state, x, y, i) {
  const o = shelfAt(state, x, y); if (!o?.wheels[i]) return fail(''); if (!inReach(state, x, y)) return fail('Too far');
  if (isCaskIt(o.wheels[i])) { if (state.carrying) return fail('Hands full'); const c = o.wheels[i]; c.aged = caskDays(state, c); c.shelvedAt = null; o.wheels[i] = null; state.carriedThing = c; state.carrying = 'thing'; return { ok: true, msg: '', float: 'In your arms' }; }   /* Build 657: a cask comes off into your arms, its days kept */
  const it = wheelOff(state, o.wheels[i]), k = state.inventory.slots.findIndex(v => !v); if (k < 0) return fail('Pockets full');   // Build 436: priced at what it aged to
  state.inventory.slots[k] = it; o.wheels[i] = null; bestWheel(state, it); return { ok: true, msg: '', float: 'Taken' };
}
// Build 657: the cask in your arms onto a shelf; a cask on a shelf tapped into bottles, left empty where it sits
export function shelfPutCask(state, x, y) {
  const o = shelfAt(state, x, y), c = state.carrying === 'thing' ? state.carriedThing : null; if (!o) return fail(''); if (!isCaskIt(c)) return fail('Carry a cask here'); if (!inReach(state, x, y)) return fail('Too far');
  if (!caskFull(c)) return fail('The cask is empty: fill it at the copper first'); const i = o.wheels.findIndex(v => !v); if (i < 0) return fail(`A shelf holds ${C().shelfHolds}`);
  c.shelvedAt = state.minutes; o.wheels[i] = c; state.carriedThing = null; state.carrying = null; return { ok: true, msg: '', float: 'On the shelf' };
}
export function shelfBottle(state, x, y, i) {
  const o = shelfAt(state, x, y), c = o?.wheels[i]; if (!isCaskIt(c)) return fail(''); if (!caskFull(c)) return fail('The cask is empty'); if (!inReach(state, x, y)) return fail('Too far');
  const it = caskOff(state, c), n = it.qty, left = addItem(state.inventory, it); if (left === n) return fail('No pocket free for the bottles'); if (left) addItem(state.chest, { ...it, qty: left });
  caskEmptyOut(c); return { ok: true, msg: `${n} bottles of ${it.name}${left ? `; ${left} to the porch chest` : ''}. The empty cask is on the shelf`, float: `+${n} ale` };
}

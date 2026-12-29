// Build 717: fish, build one of three (FISH.md, agreed with Cillian 23 and 26 Dec): the water meadow and the pond's hole. The Fish
// group opens at `fish.gate` sold. The water meadow, west of the house, is bought once and cleared overnight: ground for ponds and
// their pumps and pipes, never beds, so it is no cheap land. Pond plan: click open grass to mark the shape you want, Enter digs it,
// paid by the tile; overnight the hole is dug and lined, the stone lip drawn round it. Water (build two) and fish (build three) come after.
import { broken } from './faults.js';   // Build 782
import { CONFIG } from './config.js';
import { tileAt, isOwnedFarmland, inMeadow, inOakGround } from './world.js';
import { formatMoney } from './economy.js';
import { pipeFed, L_PER_POUR, weatherToday, pressure, seasonIndex } from './sim.js';
import { removeFromSlot, addItem, hasRoom } from './items.js';   // Build 718 (used at run time only, so the circle with sim.js is safe)

const F = () => CONFIG.fish;
// Build 722 (Cillian: that area is for seafood stuff only; horses and forklifts still cross it): what may be set in the water meadow
export const MEADOW_ITEMS = new Set(['pipe', 'pump', 'desal', 'cistern', 'drain', 'belt', 'line', 'tub', 'fishfeeder', 'pondmat']);
export const meadowOnly = (state, x, y, kind) => !!state.world.meadow && inMeadow(x, y) && !MEADOW_ITEMS.has(kind);
export const MEADOW_SAYS = 'The water meadow is for ponds and what serves them: pipes, pumps, filters, tanks, drains, belts and line';
const fail = msg => ({ ok: false, msg });
export const isPondTile = t => t?.t === 'pond' || t?.t === 'pondplan';
export const pondTiles = state => { const w = state.world, out = []; for (let i = 0; i < w.tiles.length; i++) if (isPondTile(w.tiles[i])) out.push({ x: i % w.w, y: Math.floor(i / w.w), t: w.tiles[i] }); return out; };
export const fishOpen = state => (state.lifetime || 0) >= F().gate || !!state.world.meadow || pondTiles(state).length > 0;
export const pondDigCost = n => n * F().dig;
// why a tile cannot be marked, or null when it can: open grass of your own (a plot, or the water meadow), nothing on it
export function pondMarkWhy(state, x, y) {
  const w = state.world, t = tileAt(w, x, y); if (!t) return 'Not here';
  if (isPondTile(t)) return 'That is pond already';
  if (t.t !== 'grass') return 'Ponds go on open grass';
  if (inOakGround(x, y)) return 'The old oak stands there';   /* 720 */
  if (!(isOwnedFarmland(w, x, y) || (w.meadow && inMeadow(x, y)))) return w.meadow ? 'Not your land: dig in the water meadow or on your plots' : 'Not your land: dig on your plots, or buy the water meadow';
  if (t.obj) return 'Something stands there: move it first';
  if (t.crop || t.tilled) return 'A bed is there: hoe it back to grass first';
  if (t.track) return 'The track runs there';
  if (t.belt || t.line || t.pipe) return `A ${t.belt ? 'belt' : t.line ? 'line' : 'pipe'} runs there: take it up first`;
  if (t.kfloor) return 'Kitchen floor is there';
  if (t.path) return 'A path is there: lift it with the hoe first';   // Build 791
  return null;
}
// the marked tiles, dug tonight: one connected shape (marked tiles touching each other or the pond they extend), paid now
export function pondDig(state, idxs) {
  const w = state.world, list = [...new Set((idxs || []).map(Number))].filter(i => i >= 0 && i < w.tiles.length);
  if (!list.length) return fail('Mark some grass first');
  for (const i of list) { const why = pondMarkWhy(state, i % w.w, Math.floor(i / w.w)); if (why) return fail(why); }
  const marked = new Set(list), seen = new Set([list[0]]), todo = [list[0]];
  while (todo.length) { const i = todo.pop(), x = i % w.w, y = Math.floor(i / w.w);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w.w || ny >= w.h) continue; const j = ny * w.w + nx; if (seen.has(j)) continue; if (marked.has(j) || isPondTile(w.tiles[j])) { seen.add(j); todo.push(j); } } }
  if (list.some(i => !seen.has(i))) return fail('A pond is one shape: every marked tile must touch another, or the pond it adds to');
  const cost = pondDigCost(list.length); if ((state.money || 0) < cost) return fail(`Digging ${list.length} ${list.length === 1 ? 'tile' : 'tiles'} costs ${formatMoney(cost)}`);
  state.money = Math.round((state.money - cost) * 100) / 100;
  for (const i of list) w.tiles[i].t = 'pondplan';
  return { ok: true, msg: `${list.length} ${list.length === 1 ? 'tile' : 'tiles'} pegged out for ${formatMoney(cost)}: the hole is dug and lined tonight`, float: `-${formatMoney(cost)}`, cost, n: list.length };
}
// overnight: every pegged tile dug and lined, dry until water comes
export function digPonds(state) { let n = 0; for (const t of state.world.tiles) if (t.t === 'pondplan') { t.t = 'pond'; n++; } return n; }
// the ponds as shapes: each a list of tiles, found by flood fill
export function pondsOf(state) {
  const w = state.world, seen = new Set(), out = [];
  for (let i = 0; i < w.tiles.length; i++) { if (seen.has(i) || w.tiles[i].t !== 'pond') continue; const tiles = [], todo = [i]; seen.add(i);
    while (todo.length) { const j = todo.pop(), x = j % w.w, y = Math.floor(j / w.w); tiles.push(j); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w.w || ny >= w.h) continue; const k = ny * w.w + nx; if (!seen.has(k) && w.tiles[k].t === 'pond') { seen.add(k); todo.push(k); } } }
    out.push({ key: Math.min(...tiles), tiles }); }
  return out;
}
export const pondAt = (state, x, y) => { const i = y * state.world.w + x; return pondsOf(state).find(p => p.tiles.includes(i)) || null; };

// ---------- Build 718: water ----------
// A pond's water lives on its tiles (litres `pw`, clarity `pc`), shared evenly over the shape each step, so a pond made bigger has a lower
// level and its water mixes with the new tiles'. Inlets: pipe tiles carrying water that end against the pond. Drains: set on the grass beside it
const N4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const clarityWord = c => c >= 60 ? 'clear' : c >= 40 ? 'cloudy' : c >= 20 ? 'murky' : 'foul';
export function pondInlets(state, pond) {
  const w = state.world, set = new Set(pond.tiles), out = new Map();
  for (const i of pond.tiles) { const x = i % w.w, y = Math.floor(i / w.w); for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy, t = tileAt(w, nx, ny); if (!t || set.has(ny * w.w + nx)) continue;
    if (t.pipe && !t.obj && !out.has(ny * w.w + nx)) { const L = pressure(state).lab.get(ny * w.w + nx) || {}; out.set(ny * w.w + nx, { x: nx, y: ny, dx: -dx || 0, dy: -dy || 0, fed: pipeFed(state, nx, ny) && !broken(state, nx, ny, 'inlet'), loop: L.D != null, clean: L.F != null }); } } }   /* 719: loop, the water came round from a drain (free); clean, it passed a running filter */
  return [...out.values()];
}
export function pondDrains(state, pond) {
  const w = state.world, set = new Set(pond.tiles), out = new Map();
  for (const i of pond.tiles) { const x = i % w.w, y = Math.floor(i / w.w); for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy, t = tileAt(w, nx, ny); if (t?.obj?.kind === 'drain' && !set.has(ny * w.w + nx)) out.set(ny * w.w + nx, { x: nx, y: ny }); } }
  return [...out.values()];
}
export function pondWater(state, pond) {
  const w = state.world, n = pond.tiles.length, cap = n * F().litres; let L = 0, CL = 0;
  for (const i of pond.tiles) { const t = w.tiles[i], pw = t.pw || 0; L += pw; CL += pw * (t.pc ?? 100); }
  return { n, cap, litres: Math.round(L), clarity: L > 0.5 ? Math.round(CL / L) : null, raw: L > 0.5 ? CL / L : null, L, fill: cap ? L / cap : 0 };
}
// Build 726: how much a pond's fish cloud it: each live fish by its room (fry a quarter) × its kind's foul (catfish half); stocked to its room = its tiles
export function pondFoul(state, P) {
  const set = new Set(P.tiles), K = F().kinds; let n = 0;
  for (const f of state.fish || []) { if (f.dead || !set.has(f.at)) continue; const k = K[f.k] || K.carp, nights = f.k2 && K[f.k2] ? k.nights + (K[f.k2].nights - k.nights) * (f.mix || 0) : k.nights; n += (f.age < nights * 0.25 ? 0.25 : 1) * k.room * (k.foul ?? 1); }
  return n;
}
// the tick: inlets pour while there is room (and through the drains once it is full), fresh water mixes in, still water clouds over
export function pondTick(state, dtMinutes) {
  state.pondClock = (state.pondClock || 0) + dtMinutes; if (state.pondClock < 10) return; const h = state.pondClock / 60; state.pondClock = 0;
  const FC = F(), w = state.world, rainy = !!weatherToday(state)?.rain;
  let loopLeft = state.pondLoop || 0, loopNext = 0;   /* 719: what the drains let out last step comes round this step */
  for (const P of pondsOf(state)) {
    const W = pondWater(state, P), fedIns = pondInlets(state, P).filter(q => q.fed), Ds = pondDrains(state, P); let L = W.L, C = W.raw ?? 100;
    if (pondFrozen(state, P)) { for (const d of Ds) { const o = w.tiles[d.y * w.w + d.x].obj; if (o.over) { o.over = false; state.pipeRev = (state.pipeRev || 0) + 1; } } continue; }   /* 728: under ice nothing flows in or out */
    if (rainy) { const r = FC.rain * W.n * h; C = (C * L + 100 * r) / (L + r || 1); L += r; }
    const working = Ds.filter(d => !broken(state, d.x, d.y, 'drain')), full = L >= W.cap - 0.5, through = full ? working.length * FC.drainLph * h : 0, room = Math.max(0, W.cap - L) + through;
    /* Build 719: water come round from a drain goes in first (it is free, and only as much as the drains let out); then the well's, billed */
    const loopIns = fedIns.filter(q => q.loop), wellIns = fedIns.length - loopIns.length, takeL = Math.min(loopIns.length * FC.inletLph * h, loopLeft, room), takeW = Math.min(wellIns * FC.inletLph * h, room - takeL);
    loopLeft -= takeL; const ff = loopIns.length ? loopIns.filter(q => q.clean).length / loopIns.length : 0, cL = 100 * ff + C * (1 - ff);   /* filtered comes back fresh; unfiltered, as murky as it left */
    if (takeL + takeW > 0) { C = (C * L + cL * takeL + 100 * takeW) / (L + takeL + takeW); L += takeL + takeW; if (takeW > 0) { state.water = state.water || { pours: 0 }; state.water.pours += takeW / L_PER_POUR(); } }
    const outflow = L > W.cap ? L - W.cap : 0; if (L > W.cap) L = W.cap;   /* what came in past the top went out through the drains */
    for (const d of Ds) { const o = w.tiles[d.y * w.w + d.x].obj, over = outflow > 0.01 && working.includes(d); if (!!o.over !== over) { o.over = over; state.pipeRev = (state.pipeRev || 0) + 1; } }   /* 719: an overflowing drain feeds its pipe */
    loopNext += outflow;
    if (L > 0.5) C = Math.max(0, C - FC.still * h - FC.fishFoul * h * pondFoul(state, P) / P.tiles.length);   /* 726: and the fish cloud it, by how stocked it is */
    for (const i of P.tiles) { const t = w.tiles[i]; t.pw = Math.round(L / W.n * 100) / 100; t.pc = Math.round(C * 1000) / 1000; }
  }
  state.pondLoop = Math.round(loopNext * 1000) / 1000;
}
// Build 718: a drain sits on the grass right beside a pond
export function drainWhy(state, x, y) {
  const w = state.world, t = tileAt(w, x, y); if (!t || t.t !== 'grass') return 'The drain goes on the grass beside a pond'; if (inOakGround(x, y)) return 'The old oak stands there';
  if (!(isOwnedFarmland(w, x, y) || (w.meadow && inMeadow(x, y)))) return 'Not your land';
  if (t.obj || t.crop || t.tilled || t.track || t.belt || t.pipe) return t.pipe ? 'Not on the pipe: beside it, against the pond' : 'Something is there';
  if (!N4.some(([dx, dy]) => tileAt(w, x + dx, y + dy)?.t === 'pond')) return 'The drain goes right against a pond';
  return null;
}

// ---------- Build 728: winter, and the reed mats ----------
export const isWinter = state => seasonIndex(state) === 3;
export const pondCovered = (state, P) => P.tiles.every(i => state.world.tiles[i].mat);
export const pondFrozen = (state, P) => isWinter(state) && !pondCovered(state, P);
export const tileIced = (state, t) => t?.t === 'pond' && !t.mat && isWinter(state);   /* for the drawing: mats go over a whole pond, so a tile's own mat says it */
// reed mats laid over a whole pond, one a tile, from your pockets
export function coverPond(state, slotIndex, x, y) {
  const P = pondAt(state, x, y), it = state.inventory.slots[slotIndex]; if (!P || it?.kind !== 'pondmat') return { ok: false, msg: 'Reed mats go over a pond' };
  const w = state.world, need = P.tiles.filter(i => !w.tiles[i].mat).length; if (!need) return { ok: false, msg: 'This pond is covered already' };
  const have = state.inventory.slots.reduce((n, q) => n + (q?.kind === 'pondmat' ? q.qty : 0), 0); if (have < need) return { ok: false, msg: `This pond takes ${need} more ${need === 1 ? 'mat' : 'mats'}: you have ${have}` };
  let left = need; for (let i = 0; i < state.inventory.slots.length && left > 0; i++) if (state.inventory.slots[i]?.kind === 'pondmat') left -= removeFromSlot(state.inventory, i, left).qty;
  for (const i of P.tiles) w.tiles[i].mat = true;
  return { ok: true, msg: 'Covered: the water stays open all winter. Under the mats the fish grow at half pace; take them up in spring from the pond\'s panel', float: `${need} mats` };
}
export function uncoverPond(state, x, y) {
  const P = pondAt(state, x, y); if (!P) return { ok: false, msg: '' }; const w = state.world, n = P.tiles.filter(i => w.tiles[i].mat).length; if (!n) return { ok: false, msg: 'No mats on it' };
  const item = { kind: 'pondmat', qty: n }; if (!hasRoom(state.inventory, item)) return { ok: false, msg: 'No pocket free for the mats' };
  addItem(state.inventory, item); for (const i of P.tiles) delete w.tiles[i].mat;
  return { ok: true, msg: '', float: `${n} mats taken up` };
}

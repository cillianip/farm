// Build 717: fish, build one of three (FISH.md, agreed with Cillian 23 and 26 Dec): the water meadow and the pond's hole. The Fish
// group opens at `fish.gate` sold. The water meadow, west of the house, is bought once and cleared overnight: ground for ponds and
// their pumps and pipes, never beds, so it is no cheap land. Pond plan: click open grass to mark the shape you want, Enter digs it,
// paid by the tile; overnight the hole is dug and lined, the stone lip drawn round it. Water (build two) and fish (build three) come after.
import { CONFIG } from './config.js';
import { tileAt, isOwnedFarmland, inMeadow } from './world.js';
import { formatMoney } from './economy.js';

const F = () => CONFIG.fish;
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
  if (!(isOwnedFarmland(w, x, y) || (w.meadow && inMeadow(x, y)))) return w.meadow ? 'Not your land: dig in the water meadow or on your plots' : 'Not your land: dig on your plots, or buy the water meadow';
  if (t.obj) return 'Something stands there: move it first';
  if (t.crop || t.tilled) return 'A bed is there: hoe it back to grass first';
  if (t.track) return 'The track runs there';
  if (t.belt || t.line || t.pipe) return `A ${t.belt ? 'belt' : t.line ? 'line' : 'pipe'} runs there: take it up first`;
  if (t.kfloor) return 'Kitchen floor is there';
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

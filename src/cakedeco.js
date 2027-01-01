// Decorating a cake (Build 835): the table, the list of what is on the cake, what that uses up and how neat it is. Nothing here
// draws: render/cakeart.js does, from the same list. A cake is kept in its own directions (0, 0 its middle), so it can turn.
// Every stroke is saved as it is made, with the revision it was made on: two at one table never overwrite each other.
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { addItem, removeFromSlot, hasRoom } from './items.js';
import { isSpoiled } from './cold.js';
import { objTiles } from './sim.js';
import { gradeFor, gainOn, pilePrice } from './kitchen.js';
import { WILD_NAMES } from './genetics.js';

const C = () => CONFIG.kitchen.cake, fail = msg => ({ ok: false, msg }), r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, TAU = Math.PI * 2, PI = Math.PI;
export const CAKE_TIERS = [null, [40], [49, 26], [50, 34, 19]];   // how wide each layer is, by how many there are
export const CAKE_SIZE = ['', 'One layer', 'Two layers', 'Three layers'];
export const cakeTableTiles = state => objTiles(state, 'caketable');
const tableAt = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; return o?.kind === 'caketable' ? o : null; };
export const cakeTier = (T, x, y) => { const d = Math.hypot(x, y); for (let i = T.length - 1; i >= 0; i--) if (d <= T[i] + 1) return i; return -1; };
// what a crop is on a cake: the basic ones, and a bred one when its parents agree
export function toppingOf(state, sp, depth = 0) {
  if (!sp || depth > 20) return null; const plain = sp.name?.replace(/^Wild /, '').replace(/ \(sterile\)$/, ''), key = Object.keys(WILD_NAMES).find(k => WILD_NAMES[k] === plain) || sp.base; if (C().tops[key]) return key;
  const ps = (sp.parents || []).map(id => toppingOf(state, state.species[id], depth + 1)); return ps.length && ps[0] && ps.every(d => d === ps[0]) ? ps[0] : null;
}

// ---------- the icing, pixel by pixel ----------
const hues = () => Object.keys(C().colours);
const wob = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
export function icingMasks(T, ops) { const M = T.map(r => { const n = Math.ceil(r) + 1; return { n, m: new Uint8Array((2 * n + 1) ** 2) }; }); for (const o of ops) if (o.t === 'spread') daubOn(T, M, o); return M; }
export function daubOn(T, masks, op, from = 0) {   // the knife: along from the point before, so few points make a whole stroke
  const M = masks[op.tier], n = M.n, k = hues().indexOf(op.c) + 1, B = 8; for (let q = from; q < op.pts.length; q++) { const b = op.pts[q], a = op.pts[q - 1] || b, N = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let t = q ? 1 : N; t <= N; t++) { const px = a[0] + (b[0] - a[0]) * t / N, py = a[1] + (b[1] - a[1]) * t / N;
    for (let y = -B; y <= B; y++) for (let x = -B; x <= B; x++) { if (Math.hypot(x, y) > B + (wob(x, y) - .5) * 1.5) continue; const X = Math.round(px + x), Y = Math.round(py + y); if (Math.hypot(X, Y) <= T[op.tier] + .6) M.m[(Y + n) * (2 * n + 1) + X + n] = k; } } }
}
export const maskIs = (M, x, y) => { x = Math.round(x); y = Math.round(y); const n = M.n; return Math.abs(x) > n || Math.abs(y) > n ? 0 : M.m[(y + n) * (2 * n + 1) + x + n]; };

// ---------- how neat it is ----------
const evenOf = B => {
  const n = B.length; if (n < 2) return n; const A = B.map(o => Math.atan2(o.y, o.x)).sort((a, b) => a - b), ideal = TAU / n, off = A.reduce((s, a, i) => s + Math.abs((i ? a - A[i - 1] : a - A[n - 1] + TAU) - ideal), 0) / n / ideal, rs = B.map(o => Math.hypot(o.x, o.y)), mr = rs.reduce((a, b) => a + b) / n, w = rs.reduce((a, b) => a + Math.abs(b - mr), 0) / n / 20, mid = Math.hypot(B.reduce((s, o) => s + o.x, 0) / n, B.reduce((s, o) => s + o.y, 0) / n);
  const even = Math.max(0, 1 - off * .8 - w * .5); return Math.max(...rs) < 13 ? Math.max(even, 1 - mid / 12) : even;
};
// cover: how much is iced; edges: how far round each layer its border goes, `want` counting only that colour; even: how evenly what is set round it sits
export function cakeNeat(T, ops, masks = icingMasks(T, ops), want = null) {
  let all = 0, iced = 0, right = 0; const k0 = want ? hues().indexOf(want.icing) + 1 : 0; T.forEach((r, i) => { const inner = T[i + 1] || 0, M = masks[i]; for (let y = -M.n; y <= M.n; y++) for (let x = -M.n; x <= M.n; x++) { const d = Math.hypot(x, y); if (d > r || d < inner) continue; all++; const k = maskIs(M, x, y); if (k) iced++; if (k && k === k0) right++; } });
  const ring = c => T.map((r, i) => { const hit = new Uint8Array(180); for (const o of ops) if ((o.t === 'shell' || o.t === 'rose') && o.tier === i && (!c || o.c === c) && Math.hypot(o.x, o.y) > r - 8) { const a = Math.atan2(o.y, o.x), w = 4.6 / r; for (let k = -Math.ceil(w * 90 / PI); k <= w * 90 / PI; k++) hit[((Math.round(a * 90 / PI) + k) % 180 + 180) % 180] = 1; } return hit.reduce((a, b) => a + b, 0) / 180; });
  const groups = new Map(); for (const o of ops) if (o.t === 'top' || (o.t === 'rose' && Math.hypot(o.x, o.y) <= T[o.tier] - 8)) { const k = (o.k || o.c) + o.tier; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); }
  const up = v => v >= .985 ? 1 : v, G = [...groups.values()], edges = ring(want?.edge).map(up), drawn = want ? ring(null).map(up) : edges;
  return { cover: up(iced / all), right: up(right / all), edges, drawn, edge: drawn.reduce((a, b) => a + b, 0) / T.length, even: G.length ? G.reduce((a, g) => a + evenOf(g), 0) / G.length : 0, tops: Object.fromEntries(Object.keys(C().tops).map(k => [k, ops.filter(o => o.t === 'top' && o.k === k).length])) };
}

// ---------- what it uses ----------
// an icing of a colour for each layer it is spread on, and one more if it is piped; a crop for each topping
export function cakeUses(ops) {
  const icing = {}, tops = {}, on = {}, piped = {}; for (const o of ops) { if (o.t === 'spread') (on[o.c] = on[o.c] || new Set()).add(o.tier); else if (o.t === 'top') tops[o.k] = (tops[o.k] || 0) + 1; else piped[o.c] = 1; }
  for (const c of new Set([...Object.keys(on), ...Object.keys(piped)])) icing[c] = (on[c]?.size || 0) + (piped[c] || 0); return { icing, tops };
}
const isIcing = (state, it, c) => it?.kind === 'icing' && it.colour === c && !isSpoiled(it, state.minutes), isTop = (state, it, k) => it?.kind === 'crop' && toppingOf(state, state.species[it.species]) === k;
export const icingHeld = (state, c) => state.inventory.slots.reduce((a, it) => a + (isIcing(state, it, c) ? it.qty : 0), 0);
export const topsHeld = (state, k) => state.inventory.slots.reduce((a, it) => a + (isTop(state, it, k) ? it.qty : 0), 0);
// what is missing for the cake to look like this, in words, or null. What was used once stays used: taken off and put back is free
export function cakeShort(state, cake, ops) {
  const N = cakeUses(ops), U = cake.used || { icing: {}, tops: {} }; for (const c in N.icing) if (N.icing[c] - (U.icing[c] || 0) > icingHeld(state, c)) return `No more ${C().colours[c].name.toLowerCase()} icing in your pockets`;
  for (const k in N.tops) if (N.tops[k] - (U.tops[k] || 0) > topsHeld(state, k)) return `No more ${C().tops[k].toLowerCase()} in your pockets`; return null;
}
// a list as it came from a player, checked and trimmed
const num = (v, lim) => Number.isFinite(+v) ? Math.max(-lim, Math.min(lim, r1(+v))) : 0;
export function tidyOps(ops, T) {
  if (!Array.isArray(ops)) return []; const H = hues(), out = []; for (const o of ops.slice(0, 500)) { if (!o || typeof o !== 'object') continue; const tier = o.tier | 0; if (tier < 0 || tier >= T.length) continue;
    if (o.t === 'top') { if (C().tops[o.k]) out.push({ t: 'top', k: o.k, x: num(o.x, 52), y: num(o.y, 52), a: r2(num(o.a, 99)), tier }); continue; } if (!H.includes(o.c)) continue;
    if (o.t === 'spread' || o.t === 'line') { if (!Array.isArray(o.pts) || !o.pts.length) continue; const gap = o.t === 'spread' ? 3 : 1, pts = []; o.pts.slice(0, 2000).forEach((p, i, L) => { const q = [num(p?.[0], 52), num(p?.[1], 52)], l = pts[pts.length - 1]; if (!l || i === L.length - 1 || Math.hypot(q[0] - l[0], q[1] - l[1]) >= gap) pts.push(q); }); out.push({ t: o.t, c: o.c, pts, tier }); }
    else if (o.t === 'shell') out.push({ t: 'shell', c: o.c, x: num(o.x, 52), y: num(o.y, 52), a: r2(num(o.a, 99)), tier }); else if (o.t === 'rose') out.push({ t: 'rose', c: o.c, x: num(o.x, 52), y: num(o.y, 52), r: Math.max(2, num(o.r, 6.6)), tier }); }
  return out;
}

// ---------- the table ----------
export function putLayer(state, x, y, slotIndex) {
  const o = tableAt(state, x, y), it = state.inventory.slots[slotIndex]; if (!o) return fail(''); if (it?.kind !== 'layer') return fail('A bare cake layer goes on it: bake some first'); if (isSpoiled(it, state.minutes)) return fail('It has gone off: that is for the compost'); if (it.fz > state.minutes) return fail('Frozen hard: let it thaw');
  const K = o.cake || (o.cake = { layers: [], ops: [], rev: 0 }); if (K.ops.length) return fail('It has icing on it: box it up first'); if (K.layers.length >= C().tins.holds) return fail(`${C().tins.holds} layers at most`);
  const { qty, fz, ...one } = it; K.layers.push(one); K.rev++; removeFromSlot(state.inventory, slotIndex, 1); return { ok: true, msg: '' };
}
export function takeLayer(state, x, y) {
  const o = tableAt(state, x, y), K = o?.cake; if (!K?.layers.length) return fail(''); if (K.ops.length || K.used) return fail('It has icing on it now'); const it = { ...K.layers[K.layers.length - 1], qty: 1 }; if (!hasRoom(state.inventory, it)) return fail('No pocket free'); addItem(state.inventory, it); K.layers.pop(); K.rev++; if (!K.layers.length) o.cake = null; return { ok: true, msg: '' };
}
export const cakeOn = o => o?.cake?.layers.length || 0;
export const cakeOff = (state, K) => K.layers.some(l => isSpoiled(l, state.minutes));
// the cake as it looks now, saved over `rev`: what is new on it comes out of this player's pockets
export function saveDeco(state, x, y, ops, rev) {
  const o = tableAt(state, x, y), K = o?.cake; if (!K?.layers.length) return fail('The cake is gone'); if (rev !== K.rev) return fail('Somebody else is decorating it'); if (cakeOff(state, K)) return fail('It has gone off: that is for the compost');
  const L = tidyOps(ops, CAKE_TIERS[K.layers.length]), no = cakeShort(state, K, L); if (no) return fail(no); const N = cakeUses(L), U = K.used || { icing: {}, tops: {} }, W = K.worth || { raw: 0, gain: 0, sc: 0, st: 0, n: 0 };
  const take = (want, get) => { for (let i = 0; i < state.inventory.slots.length && want > 0; i++) { const it = state.inventory.slots[i]; if (!get(it)) continue; const k = Math.min(want, it.qty), ic = it.kind === 'icing', p = ic ? it.raw : pilePrice(state, { species: it.species, q: it.q || 0 }); W.raw = r2(W.raw + p * k); W.gain = r2(W.gain + (ic ? it.gain : gainOn(p)) * k); W.sc = r2(W.sc + (ic ? it.sc : 1) * k); W.st = r2(W.st + (ic ? it.st : (it.q || 0) / 3) * k); W.n += k; removeFromSlot(state.inventory, i, k); want -= k; } };
  for (const c in N.icing) { take(N.icing[c] - (U.icing[c] || 0), it => isIcing(state, it, c)); U.icing[c] = Math.max(U.icing[c] || 0, N.icing[c]); } for (const k in N.tops) { take(N.tops[k] - (U.tops[k] || 0), it => isTop(state, it, k)); U.tops[k] = Math.max(U.tops[k] || 0, N.tops[k]); }
  if (L.length || K.used) { K.used = U; K.worth = W; } K.ops = L; K.rev++; return { ok: true, msg: '', rev: K.rev, used: K.used || null };
}
// the whole cake: what went in, and its grade: the layers count for two thirds of it, icing and toppings the rest
export function cakeSum(K) {
  const L = K.layers, n = L.length, mean = k => L.reduce((a, l) => a + l[k], 0) / n, W = K.worth, part = W?.n ? 1 / 3 : 0, sc = mean('sc') * (1 - part) + (part ? W.sc / W.n * part : 0), st = mean('st') * (1 - part) + (part ? W.st / W.n * part : 0), poor = L.some(l => l.grade === 0);
  return { raw: r2(L.reduce((a, l) => a + l.raw, 0) + (W?.raw || 0)), gain: r2(L.reduce((a, l) => a + l.gain, 0) + (W?.gain || 0)), sc: r2(sc), st: r2(st), grade: poor ? 0 : gradeFor(sc, st) };
}
const takeBox = state => { for (const inv of [state.inventory, state.chest]) { const i = inv.slots.findIndex(it => it?.kind === 'cakebox'); if (i >= 0) { removeFromSlot(inv, i, 1); return inv; } } return null; };
export function boxCake(state, x, y) {
  const o = tableAt(state, x, y), K = o?.cake; if (!K?.layers.length) return fail('No cake on it'); if (cakeOff(state, K)) return fail('It has gone off: that is for the compost'); const T = CAKE_TIERS[K.layers.length]; if (cakeNeat(T, K.ops).cover < .9) return fail('Ice it all over first');
  const from = takeBox(state); if (!from) return fail('No cake box: order some at the Kitchen supplies sign'); const it = { kind: 'cake', name: K.layers[0].name, tiers: T.length, tint: K.layers[0].tint, ops: K.ops, ...cakeSum(K), made: state.minutes, qty: 1 };
  if (addItem(state.inventory, it)) { addItem(from, { kind: 'cakebox', qty: 1 }); return fail('No pocket free for the cake'); } o.cake = null; return { ok: true, msg: '', float: 'Boxed' };
}
export function binCake(state, x, y) { const o = tableAt(state, x, y); if (!cakeOn(o)) return fail(''); const it = { kind: 'withered', qty: o.cake.layers.length }; if (!hasRoom(state.inventory, it)) return fail('No pocket free'); addItem(state.inventory, it); o.cake = null; return { ok: true, msg: 'Thrown out: it will do for the compost' }; }

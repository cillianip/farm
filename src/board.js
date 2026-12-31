// The cutting board (Build 251): a bag of bread goes on it and you cut it where you like, as thick or as thin as you like.
// Bread on the board is bodies (one loaf, three rolls, two flatbreads), each a row of pieces
// [from, width] along it; a cut splits one.
// Pieces are food for you, not for the van: the thicker it is and the better it was baked, the more it fills.
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { addItem, removeFromSlot, hasRoom } from './items.js';
import { objTiles } from './sim.js';
import { isFrozen, isSpoiled } from './cold.js';
import { choppedItem, biteOf } from './kitchen.js';
import { pastryOnBoard, pieOff } from './pie.js';
import { peakDays } from './cheese.js';
import { wheelLookOf } from './cave.js';

const K = () => CONFIG.kitchen, B = () => K().cutboard;
const fail = msg => ({ ok: false, msg });
const at = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; return o?.kind === 'cutboard' ? o : null; };
export const cutboardTiles = state => objTiles(state, 'cutboard');
export const cuttable = it => (it?.kind === 'dish' || it?.kind === 'loose') && !!B().bodies[it.dish];
// what a piece of width w is called: loaf slices by thickness, rolls in halves, flatbread in strips
export const pieceWord = (dish, w) => dish === 'cheese' ? (w === 1 ? 'Wedge of cheese' : w >= 8 ? 'Wheel of cheese' : 'Piece of cheese') : dish === 'loaf' ? (w === 1 ? 'Thin slice' : w === 2 ? 'Slice' : w <= B().slice ? 'Thick slice' : 'Uncut end') : dish === 'rolls' ? (w >= 4 ? 'Roll' : w === 2 ? 'Half a roll' : w === 1 ? 'Bite of roll' : 'Most of a roll') : w >= 8 ? 'Flatbread' : w <= 2 ? 'Strip of flatbread' : 'Piece of flatbread';
export const sliceFood = it => Math.round(B().food[it.dish] * it.w * B().fills[it.grade] * (1 + B().aged * (it.ripe || 0)));
export const sliceEnergy = it => B().energy[it.grade];   // energy for each point of hunger it fills
export const pieceOf = (bread, w) => ({ kind: 'slice', dish: bread.dish, name: bread.name, grade: bread.grade, w, colours: bread.colours, ...(bread.dish === 'cheese' ? { ripe: Math.round(Math.min(1, (bread.aged || 0) / peakDays(bread)) * 10) / 10, look: wheelLookOf(bread) } : {}), ...biteOf(bread), ...(bread.made != null ? { made: bread.made } : {}), qty: 1 });
const loose = (o, w) => o.bread.dish === 'cheese' ? w === 1 : o.bread.dish !== 'loaf' || w <= B().slice;   // a big end of a loaf stays on the board until it is cut up
// Build 256: crops, a board's worth at a time, two cuts each: o.chop = { species, q, cuts: [a number of cuts for each] }
export const choppable = it => it?.kind === 'crop';
export const boardTakes = it => cuttable(it) || choppable(it) || ((it?.kind === 'tray') && (it.dough?.shape === 'pastry' || !!it.dough?.pie));   // Build 294: pastry to fill
export const chopDone = o => (o?.chop?.cuts || []).filter(c => c >= K().chop.cuts).length;
export const onBoard = o => !!(o?.bread || o?.chop || o?.pie);
// Build 262: go on chopping and it gets finer: chunks, diced, fine (K().chop.sizes, the cuts for each)
export const cutSize = c => { const Z = K().chop.sizes; return c >= Z[2] ? 3 : c >= Z[1] ? 2 : c >= Z[0] ? 1 : 0; };
export const CUT_NAME = ['Whole', 'Chunks', 'Diced', 'Fine'];
export function chopAt(state, x, y, i) { const o = at(state, x, y), c = o?.chop?.cuts; if (!c || !(i >= 0 && i < c.length) || c[i] >= K().chop.sizes[2]) return fail(''); c[i]++; return { ok: true, msg: '', done: c[i] >= K().chop.cuts, size: cutSize(c[i]) }; }
// everything chopped into your pockets, a stack for each size
export function takeChopped(state, x, y) {
  const o = at(state, x, y), C = o?.chop, n = chopDone(o); if (!n) return fail('Chop some first'); let got = 0, short = false;
  for (const z of [1, 2, 3]) { const m = C.cuts.filter(c => cutSize(c) === z).length; if (!m) continue; const g = m - addItem(state.inventory, choppedItem(state, C.species, C.q, m, state.minutes, z)); if (g < m) short = true; let k = g; C.cuts = C.cuts.filter(c => !(cutSize(c) === z && k-- > 0)); got += g; }
  if (!got) return fail('No pocket free'); if (!C.cuts.length) o.chop = null; return { ok: true, msg: short ? 'No pocket for the rest' : '', float: `+${got} chopped` };
}
export const cutsIn = o => (o?.parts || []).reduce((a, p) => a + Math.max(0, p.length - 1), 0) + (o?.taken || 0);
export const toTake = o => (o?.parts || []).flat().filter(([, w]) => loose(o, w)).length;

export function putOnBoard(state, x, y, slotIndex, want = 1) {   // Build 326: crops one at a time (want: how many; more of the same crop join those on it)
  const o = at(state, x, y), it = state.inventory.slots[slotIndex]; if (!o) return fail(''); if (!boardTakes(it)) return fail('Bread, cheese, crops or pastry go on the board'); if (onBoard(o) && !(o.chop && choppable(it))) return fail('There is something on it already');
  if (it.kind === 'tray') return pastryOnBoard(state, x, y, slotIndex);   // Build 294
  if (choppable(it)) { const C = o.chop; if (C && (C.species !== it.species || (C.q || 0) !== (it.q || 0))) return fail('One crop at a time: chop these first');
    const room = K().chop.batch - (C ? C.cuts.length : 0); if (room <= 0) return fail(`The board holds ${K().chop.batch}`); const n = Math.min(room, it.qty, Math.max(1, want | 0));
    if (C) C.cuts.push(...Array(n).fill(0)); else o.chop = { species: it.species, q: it.q || 0, cuts: Array(n).fill(0) }; removeFromSlot(state.inventory, slotIndex, n); return { ok: true, msg: '', float: `${o.chop.cuts.length} on the board` }; }
  if (o.bread) return fail(o.bread.dish === 'cheese' ? 'There is cheese on it already' : 'There is bread on it already'); if (isFrozen(it, state.minutes)) return fail('Frozen hard: let it thaw'); if (isSpoiled(it, state.minutes)) return fail('It has gone mouldy: that is for the compost');
  const { qty, ...bread } = it, [n, len] = B().bodies[it.dish]; o.bread = bread; o.parts = Array.from({ length: n }, () => [[0, len]]); o.taken = 0; removeFromSlot(state.inventory, slotIndex, 1);
  return { ok: true, msg: '', float: 'On the board' };
}
// cut piece `p` of body `b`, `w` in from its left
export function cutBread(state, x, y, b, p, w) {
  const o = at(state, x, y), [from, len] = o?.parts?.[b]?.[p] || []; if (!o?.bread || !len || o.bread.dish === 'cheese') return fail(''); if (!Number.isInteger(w) || w < 1 || w >= len) return fail('Too thin to cut');
  o.parts[b].splice(p, 1, [from, w], [from + w, len - w]); return { ok: true, msg: '' };
}
// Build 820 (Cillian: eat cheese, but not a whole one): a wheel is a round of eight; a cut goes straight across it, along one of
// four lines (k: 0–3), through every piece in the way. Four cuts, eight wedges
export const cheeseCuts = (o, k) => o?.bread?.dish === 'cheese' ? (o.parts[0] || []).some(([f, n]) => n === 8 || [k, k + 4].some(e => { const d = (e - f + 8) % 8; return d > 0 && d < n; })) : false;
export function cutCheese(state, x, y, k) {
  const o = at(state, x, y); if (!Number.isInteger(k) || k < 0 || k > 3 || !cheeseCuts(o, k)) return fail('It is cut there already');
  o.parts[0] = o.parts[0].flatMap(([f, n]) => { if (n === 8) return [[k, 4], [k + 4, 4]]; const at2 = [k, k + 4].map(e => (e - f + 8) % 8).filter(d => d > 0 && d < n).sort((a, b) => a - b); let p = 0; return [...at2, n].map(d => { const r = [(f + p) % 8, d - p]; p = d; return r; }); });
  return { ok: true, msg: '' };
}
// into your pockets, all that is cut small enough; what finds no pocket stays
export function takeSlices(state, x, y) {
  const o = at(state, x, y); if (!o?.bread) return fail('Nothing on the board'); if (!toTake(o)) return fail('Cut it first'); let n = 0;
  o.parts = o.parts.map(row => row.filter(([, w]) => { if (!loose(o, w) || addItem(state.inventory, pieceOf(o.bread, w))) return true; n++; return false; })).filter(row => row.length);
  if (!n) return fail('No pocket free'); o.taken = (o.taken || 0) + n; const left = o.parts.flat().length; if (!left) { o.bread = null; o.parts = []; o.taken = 0; }
  return { ok: true, msg: left && toTake(o) ? 'No pocket for the rest' : '', float: `+${n}` };
}
// uncut, it goes back in its bag
export function offBoard(state, x, y) {
  const o = at(state, x, y); if (o?.pie) return pieOff(state, x, y); if (o?.chop) { const C = o.chop, n = C.cuts.filter(c => !c).length; if (!n) return fail('They are cut: chop them up'); const left = addItem(state.inventory, { kind: 'crop', species: C.species, q: C.q, qty: n }); let k = n - left; if (!k) return fail('No pocket free'); C.cuts = C.cuts.filter(c => c || k-- <= 0); if (!C.cuts.length) o.chop = null; return { ok: true, msg: '', float: 'Taken back' }; }
  if (!o?.bread) return fail(''); if (cutsIn(o)) return fail(o.bread.dish === 'cheese' ? 'A cut wheel can\'t be put back together' : 'Cut bread doesn\'t go back in the bag'); const it = { ...o.bread, qty: 1 };
  if (!hasRoom(state.inventory, it)) return fail('No pocket free'); addItem(state.inventory, it); o.bread = null; o.parts = []; return { ok: true, msg: '', float: it.dish === 'cheese' ? 'Taken back' : 'Back in its bag' };
}

// The cutting board (Build 251): a bag of bread goes on it and you cut it where you like, as thick or as thin as you like.
// Bread on the board is bodies (one loaf, three rolls, two flatbreads), each a row of pieces
// [from, width] along it; a cut splits one.
// Pieces are food for you, not for the van: the thicker it is and the better it was baked, the more it fills.
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { addItem, removeFromSlot, hasRoom } from './items.js';
import { objTiles } from './sim.js';
import { isFrozen, isSpoiled } from './cold.js';

const B = () => CONFIG.kitchen.cutboard;
const fail = msg => ({ ok: false, msg });
const at = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; return o?.kind === 'cutboard' ? o : null; };
export const cutboardTiles = state => objTiles(state, 'cutboard');
export const cuttable = it => (it?.kind === 'dish' || it?.kind === 'loose') && !!B().bodies[it.dish];
// what a piece of width w is called: loaf slices by thickness, rolls in halves, flatbread in strips
export const pieceWord = (dish, w) => dish === 'loaf' ? (w === 1 ? 'Thin slice' : w === 2 ? 'Slice' : w <= B().slice ? 'Thick slice' : 'Uncut end') : dish === 'rolls' ? (w >= 4 ? 'Roll' : w === 2 ? 'Half a roll' : w === 1 ? 'Bite of roll' : 'Most of a roll') : w >= 8 ? 'Flatbread' : w <= 2 ? 'Strip of flatbread' : 'Piece of flatbread';
export const sliceFood = it => Math.round(B().food[it.dish] * it.w * B().fills[it.grade]);
export const sliceEnergy = it => B().energy[it.grade];   // energy for each point of hunger it fills
export const pieceOf = (bread, w) => ({ kind: 'slice', dish: bread.dish, name: bread.name, grade: bread.grade, w, colours: bread.colours, ...(bread.made != null ? { made: bread.made } : {}), qty: 1 });
const loose = (o, w) => o.bread.dish !== 'loaf' || w <= B().slice;   // a big end of a loaf stays on the board until it is cut up
export const cutsIn = o => (o?.parts || []).reduce((a, p) => a + Math.max(0, p.length - 1), 0) + (o?.taken || 0);
export const toTake = o => (o?.parts || []).flat().filter(([, w]) => loose(o, w)).length;

export function putOnBoard(state, x, y, slotIndex) {
  const o = at(state, x, y), it = state.inventory.slots[slotIndex]; if (!o) return fail(''); if (!cuttable(it)) return fail('Bread goes on the board'); if (o.bread) return fail('There is bread on it already'); if (isFrozen(it, state.minutes)) return fail('Frozen hard: let it thaw'); if (isSpoiled(it, state.minutes)) return fail('It has gone mouldy: that is for the compost');
  const { qty, ...bread } = it, [n, len] = B().bodies[it.dish]; o.bread = bread; o.parts = Array.from({ length: n }, () => [[0, len]]); o.taken = 0; removeFromSlot(state.inventory, slotIndex, 1);
  return { ok: true, msg: '', float: 'On the board' };
}
// cut piece `p` of body `b`, `w` in from its left
export function cutBread(state, x, y, b, p, w) {
  const o = at(state, x, y), [from, len] = o?.parts?.[b]?.[p] || []; if (!o?.bread || !len) return fail(''); if (!Number.isInteger(w) || w < 1 || w >= len) return fail('Too thin to cut');
  o.parts[b].splice(p, 1, [from, w], [from + w, len - w]); return { ok: true, msg: '' };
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
  const o = at(state, x, y); if (!o?.bread) return fail(''); if (cutsIn(o)) return fail('Cut bread doesn\'t go back in the bag'); const it = { ...o.bread, qty: 1 };
  if (!hasRoom(state.inventory, it)) return fail('No pocket free'); addItem(state.inventory, it); o.bread = null; o.parts = []; return { ok: true, msg: '', float: 'Back in its bag' };
}

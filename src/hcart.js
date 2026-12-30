// Build 805: the horse cart (Cillian: a wheelbarrow must stay a wheelbarrow; the cart is its own thing, and the two work
// together). Bought once. Ride a horse up and click it to hitch it; it rolls behind her, slower than she goes alone and faster
// than walking. It is wide: no beds, no gap a tile across. The barrow is for in among the beds, and tips its whole load into it.
// state.hcart: x, y where its wheels stand (tiles), face, slots, held (behind the host's horse) or by (a friend's slot), at
// 'market', going (on the road), with (the horse it was hitched to when its rider got off: back on her, it comes along)
import { CONFIG } from './config.js';
import { isBlockedAt, tileAt, BUILDINGS } from './world.js';
import { makeInventory, addItem, removeFromSlot } from './items.js';
import { horseTag } from './horses.js';
const fail = msg => ({ ok: false, msg });
export function makeHcart(x, y) { return { x, y, face: 'right', held: false, slots: { ...makeInventory(CONFIG.hcart.slots), stackCap: CONFIG.hcart.stack } }; }
export const hcartHere = s => !!s.hcart && !s.hcart.going && (s.hcart.at === 'market') === !!s.market?.at;
export const hcartUsed = H => H.slots.slots.filter(Boolean).length;
export const hcartLevel = H => { const n = hcartUsed(H); return n ? 1 + Math.min(2, Math.floor((n - 1) / 4)) : 0; };   // how high the heap: 0 empty to 3
// behind the horse, the way she faces: the wheels' spot from her rider's (the pixels are the sprites': render/cart.js)
export function placeHcart(H, p) { const f = H.face = p.dir || 'right'; H.x = p.x + (f === 'right' ? -38 : f === 'left' ? 38 : 0) / 16; H.y = p.y + (f === 'up' ? 19 : f === 'down' ? -8 : 4) / 16; }
const far = (s, d) => Math.hypot(Math.max(0, Math.abs(s.player.x - s.hcart.x) - 0.9), s.player.y - s.hcart.y) > d;
export function hitchHcart(state) {
  const H = state.hcart; if (!H || !hcartHere(state)) return fail(''); if (H.held) return unhitchHcart(state);
  if (!state.riding?.h) return fail('Ride a horse up to it: she pulls it'); if (H.busy || H.by != null) return fail('Someone has it just now'); if (far(state, 2.6)) return fail('Ride closer');
  H.held = true; delete H.with; placeHcart(H, state.player); return { ok: true, msg: '', float: 'Hitched' };
}
// let go of: it stands where it is, or by you when that is no place for it (a wall, a tree)
export function unhitchHcart(state, horse = null) {
  const H = state.hcart; if (!H?.held) return fail(''); H.held = false; if (horse) H.with = horseTag(state, horse); else delete H.with;
  if (!state.market?.at && isBlockedAt(state.world, H.x, H.y - 0.2)) { H.x = state.player.x; H.y = state.player.y + 0.1; }
  return { ok: true, msg: '', float: 'Let go' };
}
// back on the horse that was pulling it, close by: hitched again
export function rehitchHcart(state) { const H = state.hcart, h = state.riding?.h; if (!H || !h || H.held || H.busy || H.by != null || !H.with || H.with !== h.tag || !hcartHere(state) || state.barrow?.held || far(state, 4)) return false; H.held = true; delete H.with; placeHcart(H, state.player); return true; }
export function putInHcart(state, slotIndex) {
  const H = state.hcart, it = state.inventory.slots[slotIndex]; if (!H || !it) return fail(''); if (far(state, CONFIG.player.reach + 1)) return fail('Too far');
  const left = addItem(H.slots, { ...it }), moved = it.qty - left; if (!moved) return fail('The cart is full'); removeFromSlot(state.inventory, slotIndex, moved); return { ok: true, msg: '', float: `+${moved} in the cart`, moved };
}
// the barrow's whole load into the cart. A crate of birds stays in the barrow: nobody tips those
const tips = it => it && it.kind !== 'bcrate';
export function canTip(state) {
  const B = state.barrow, H = state.hcart; if (!B?.held || !H || !hcartHere(state)) return fail(''); if (far(state, CONFIG.player.reach + 1.6)) return fail('Push the barrow closer');
  const load = B.slots.slots.filter(tips); if (!load.length) return fail(B.slots.slots.some(Boolean) ? 'Birds are not tipped: they stay in the barrow' : 'Nothing in the barrow to tip');
  const trial = { ...H.slots, slots: H.slots.slots.map(i => i && { ...i }) }; return load.some(it => addItem(trial, { ...it }) < it.qty) ? { ok: true, msg: '' } : fail('The cart is full');
}
export function tipBarrow(state) {
  const c = canTip(state); if (!c.ok) return c; const B = state.barrow.slots, H = state.hcart.slots; let n = 0, stay = 0;
  B.slots.forEach((it, i) => { if (!tips(it)) return; const left = addItem(H, { ...it }); n += it.qty - left; stay += left; B.slots[i] = left ? { ...it, qty: left } : null; });
  return { ok: true, msg: stay ? `The cart is full: ${stay} stay in the barrow` : '', float: `+${n} in the cart`, moved: n };
}
// may the cart follow here? Room either side of the way she goes, and no bed under the horse
export function hcartFits(w, x, y, dir) {
  const side = dir === 'left' || dir === 'right', ax = side ? 0.3 : 0.6, ay = side ? 0.6 : 0.3;
  for (const [px, py] of [[x - ax, y - ay], [x + ax, y - ay], [x - ax, y + ay], [x + ax, y + ay], [x, y]]) { if (isBlockedAt(w, px, py)) return false; const t = tileAt(w, Math.floor(px), Math.floor(py)); if (t?.tilled || t?.crop || ['fence', 'rack', 'whdesk', 'cshelf'].includes(t?.obj?.kind)) return false; }
  return true;
}
// where a new one stands, and a fetched one comes back to: four open tiles in a row by the porch, room for its shafts
export function hcartSpot(state) {
  const C = BUILDINGS.chest, open = (x, y) => { const t = tileAt(state.world, x, y); return !!t && t.t === 'grass' && !t.obj && !t.tilled && !t.crop && !t.belt && !isBlockedAt(state.world, x + 0.5, y + 0.5); }; let best = null;
  for (let y = C.y + 1; y < C.y + 14; y++) for (let x = C.x - 14; x < C.x + 14; x++) { if (![0, 1, 2, 3].every(k => open(x + k, y)) || !open(x, y - 1) || !open(x + 1, y - 1)) continue; const d = Math.hypot(x + 1 - C.x, (y - C.y) * 1.2); if (!best || d < best.d) best = { x: x + 1, y: y + 0.9, d }; }
  return best ? [best.x, best.y] : [C.x + 1, C.y + 1.9];
}

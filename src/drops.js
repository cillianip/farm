// Build 318: things dropped on the ground (Q): a pile just in front of the farmer that anyone walking over picks up, the one
// who dropped it only once they have stepped away. For handing things over in co-op. On the farm only; kept in the save.
import { addItem, removeFromSlot, itemName } from './items.js';

const fail = msg => ({ ok: false, msg });
const FACE = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const PICK_REACH = 0.6, STEP_AWAY = 1.2;
// Build 338: who dropped it, by a mark of their own (two farmers can share a name)
export const whoMark = p => p.uid || (p.uid = Math.random().toString(36).slice(2, 10));
// all: the whole stack in hand, or just one
export function dropHeld(state, slot, all = true) {
  const it = state.inventory.slots[slot]; if (!it) return fail('Nothing in hand to drop');
  if (state.market?.at) return fail('Drop things on the farm');
  if (state.carrying) return fail('Put down what you carry first');
  const p = state.player, [dx, dy] = FACE[p.dir] || [0, 1], n = all ? it.qty : 1, item = { ...it, qty: n };
  removeFromSlot(state.inventory, slot, n);
  (state.drops || (state.drops = [])).push({ x: Math.round((p.x + dx * 0.6) * 100) / 100, y: Math.round((p.y + dy * 0.5 + 0.1) * 100) / 100, item, by: whoMark(p), name: p.name || '' });
  return { ok: true, msg: '', float: `Dropped ${n > 1 ? n + ' ' : ''}${itemName(item, state.species)}` };
}
// whoever is the farm's player now walks over what lies near them: as much as their pockets take
export function pickDrops(state) {
  const D = state.drops; if (!D?.length || state.market?.at) return 0;
  const p = state.player, me = whoMark(p); let got = 0;
  for (let i = D.length - 1; i >= 0; i--) {
    const d = D[i], far = Math.hypot(d.x - p.x, d.y - p.y);
    if (d.by === me && !d.left) { if (far > STEP_AWAY) d.left = true; continue; }
    if (far > PICK_REACH) continue;
    const left = addItem(state.inventory, { ...d.item }); got += d.item.qty - left;
    if (left) d.item.qty = left; else D.splice(i, 1);
  }
  return got;
}

// Build 363: butter. The churn stands on the kitchen floor, on the power line. Milk goes in by hand; while it has power it
// churns `per` bottles into a block of butter every `mins`, named for the grain the milk was. A block keeps a few days, far
// longer in the fridge, and goes into a dough: pastry made with it is short and flaky, a loaf rich. It can't be sold as it
// is: wrapped in butter paper (from the Kitchen supplies sign) it is a packet the grocer's van takes, like a jar of jam.
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { addItem, removeFromSlot } from './items.js';
import { objTiles, machinePowered, inReach, storesFor } from './sim.js';
import { goodsPile } from './factory.js';   // Build 388
import { isSpoiled } from './cold.js';
import { salePrice } from './economy.js';
import { labelOf } from './kitchen.js';

const C = () => CONFIG.kitchen.churn;
const fail = msg => ({ ok: false, msg });
const sum = list => (list || []).reduce((a, it) => a + it.qty, 0);
export const churnTiles = state => objTiles(state, 'churn');
export const churnMilk = o => sum(o?.milk);
export const churnButter = o => sum(o?.out);
const churnAt = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; return o?.kind === 'churn' ? o : null; };
export const butterName = (state, it) => `${state.species[it.species]?.name || 'Grain'}-fed Butter`;
// milk from your pockets, the stack you hold, while it has room (never milk gone off)
export function loadChurn(state, x, y, slotIndex) {
  const o = churnAt(state, x, y), it = state.inventory.slots[slotIndex]; if (!o) return fail('');
  if (!inReach(state, x, y)) return fail('Too far'); if (it?.kind !== 'milk') return fail('Milk goes in the churn');
  if (isSpoiled(it, state.minutes)) return fail('It has gone off: that is for the compost');
  const room = C().holds - churnMilk(o); if (room <= 0) return fail(`The churn holds ${C().holds} bottles`);
  const k = Math.min(room, it.qty); o.milk = o.milk || []; const h = o.milk.find(m => m.species === it.species && (m.q || 0) === (it.q || 0)); if (h) { h.qty += k; h.made = Math.min(h.made ?? it.made, it.made ?? h.made); } else o.milk.push({ species: it.species, q: it.q || 0, qty: k, ...(it.made != null ? { made: it.made } : {}) });
  removeFromSlot(state.inventory, slotIndex, k); return { ok: true, msg: churnMilk(o) < C().per ? `${C().per} bottles make a block` : '', float: `+${k} milk` };
}
// a minute: a powered churn with milk enough turns; each `mins` it makes a block from the oldest `per` bottles
export function churnTick(state, dtMinutes) {
  for (const { x, y, t } of churnTiles(state)) {
    const o = t.obj; if (o.off || churnMilk(o) < C().per || churnButter(o) >= C().out || !machinePowered(state, x, y)) { if (churnMilk(o) < C().per) o.prog = 0; continue; }
    o.prog = (o.prog || 0) + dtMinutes; if (o.prog < C().mins) continue; o.prog = 0;
    let need = C().per, first = null, q = 3; while (need > 0 && o.milk.length) { const m = o.milk[0]; first = first || m; q = Math.min(q, m.q || 0); const k = Math.min(need, m.qty); m.qty -= k; need -= k; if (!m.qty) o.milk.shift(); }
    o.out = o.out || []; const made = Math.round(state.minutes), h = o.out.find(b => b.species === first.species && (b.q || 0) === q && Math.floor(b.made / 1440) === Math.floor(made / 1440)); if (h) h.qty++; else o.out.push({ species: first.species, q, qty: 1, made });
  }
}
// Build 388: milk off a belt from the barn, as much as it holds (not gone off); anything else rides on
export function churnTake(state, o, load) {
  let moved = 0; o.milk = o.milk || [];
  for (let i = 0; i < load.length; i++) { const it = load[i]; if (it.product !== 'milk' || isSpoiled({ kind: 'milk', made: it.made }, state.minutes)) continue; const room = C().holds - churnMilk(o); if (room <= 0) break;
    const k = Math.min(room, it.qty), h = o.milk.find(m => m.species === it.species && (m.q || 0) === (it.q || 0)); if (h) { h.qty += k; h.made = Math.min(h.made ?? it.made, it.made ?? h.made); } else o.milk.push({ species: it.species, q: it.q || 0, qty: k, ...(it.made != null ? { made: it.made } : {}) });
    it.qty -= k; moved += k; if (!it.qty) { load.splice(i, 1); i--; } }
  return moved;
}
// Build 388: with butter paper in a chest on its line, the churn wraps its blocks itself: up to `room` packets, ready to set
// on a belt leading away (to the van's crates). The paper is fetched a stack at a time, at most every few minutes
export function churnPackets(state, x, y, o, room) {
  if (room <= 0 || !churnButter(o)) return [];
  if ((o.paper || 0) < 1 && (o.paperLook ?? -99) <= state.minutes - 5) { o.paperLook = state.minutes; for (const ch of storesFor(state, x, y)) for (let i = 0; i < ch.slots.length && (o.paper || 0) < 20; i++) { const it = ch.slots[i]; if (it?.kind !== 'bpaper') continue; const k = Math.min(20 - (o.paper || 0), it.qty); removeFromSlot(ch, i, k); o.paper = (o.paper || 0) + k; } }
  const out = []; for (const b of o.out) while (b.qty > 0 && out.length < room && (o.paper || 0) > 0 && !isSpoiled({ kind: 'butter', made: b.made }, state.minutes)) { out.push(goodsPile(packetOf(state, b), 1)); b.qty--; o.paper--; }
  o.out = o.out.filter(b => b.qty > 0); return out;
}
// the blocks into your pockets, as they are, for the kitchen
export function takeButter(state, x, y) {
  const o = churnAt(state, x, y); if (!o) return fail(''); if (!inReach(state, x, y)) return fail('Too far'); if (!churnButter(o)) return fail(churnMilk(o) ? 'Still churning' : 'Milk in first');
  let got = 0; for (const b of o.out) { const left = addItem(state.inventory, { kind: 'butter', species: b.species, q: b.q || 0, made: b.made, qty: b.qty }); got += b.qty - left; b.qty = left; }
  o.out = o.out.filter(b => b.qty > 0); return got ? { ok: true, msg: '', float: `+${got} butter` } : fail('No pocket free');
}
// Wrapped for selling: every block in the churn and in your pockets, a sheet of butter paper each (pockets, then the porch
// chest). A packet is worth what the block is, and keeps as butter keeps
const invs = state => [state.inventory, state.chest];
const paperLeft = state => invs(state).reduce((a, inv) => a + inv.slots.reduce((b, it) => b + (it?.kind === 'bpaper' ? it.qty : 0), 0), 0);
function takePaper(state) { for (const inv of invs(state)) { const i = inv.slots.findIndex(it => it?.kind === 'bpaper'); if (i >= 0) { removeFromSlot(inv, i, 1); return true; } } return false; }
export const packetOf = (state, b) => ({ kind: 'dish', dish: 'butter', name: butterName(state, b), grade: (b.q || 0) >= 1 ? 3 : 2, each: Math.round(salePrice(state, { kind: 'butter', species: b.species, q: b.q || 0, made: b.made }) * 100) / 100, colours: [[48, 0.75, 0.72]], label: labelOf(state), made: b.made, qty: 1 });
export function wrapButter(state, x, y) {
  const o = churnAt(state, x, y); if (!o) return fail(''); if (!inReach(state, x, y)) return fail('Too far');
  const blocks = [...(o.out || []).map(b => ({ from: 'churn', b })), ...state.inventory.slots.map((it, i) => it?.kind === 'butter' ? { from: i, b: it } : null).filter(Boolean)];
  if (!blocks.length) return fail('No butter to wrap: churn some, or bring blocks in your pockets'); if (!paperLeft(state)) return fail('No butter paper: order some at the Kitchen supplies sign');
  let n = 0;
  for (const { from, b } of blocks) while (b.qty > 0 && !isSpoiled({ kind: 'butter', made: b.made }, state.minutes)) {
    if (!paperLeft(state)) break; if (addItem(state.inventory, packetOf(state, b))) break; takePaper(state); n++; b.qty--;
    if (!b.qty) { if (from === 'churn') o.out = o.out.filter(x => x !== b); else state.inventory.slots[from] = null; }
  }
  if (!n) return fail('No pocket free for the packets'); return { ok: true, msg: paperLeft(state) ? '' : 'That was the last of the butter paper', float: `${n} wrapped` };
}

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
// Build 388: the blocks out onto a belt leading away. Build 396: plain, as they are (never gone off): a packer wraps them
// to sell, or a mixer stirs them into a dough. Wrapping is the packer's job, as it is for every other food
export function churnBlocks(state, o, room) {
  if (room <= 0 || !churnButter(o)) return [];
  const out = []; let n = 0; for (const b of o.out) { if (isSpoiled({ kind: 'butter', made: b.made }, state.minutes)) continue; const k = Math.min(b.qty, room - n); if (k <= 0) break; out.push(goodsPile({ kind: 'butter', species: b.species, q: b.q || 0, made: b.made }, k)); b.qty -= k; n += k; }
  o.out = o.out.filter(b => b.qty > 0); return out;
}
// the blocks into your pockets, as they are, for the kitchen
export function takeButter(state, x, y) {
  const o = churnAt(state, x, y); if (!o) return fail(''); if (!inReach(state, x, y)) return fail('Too far'); if (!churnButter(o)) return fail(churnMilk(o) ? 'Still churning' : 'Milk in first');
  let got = 0; for (const b of o.out) { const left = addItem(state.inventory, { kind: 'butter', species: b.species, q: b.q || 0, made: b.made, qty: b.qty }); got += b.qty - left; b.qty = left; }
  o.out = o.out.filter(b => b.qty > 0); return got ? { ok: true, msg: '', float: `+${got} butter` } : fail('No pocket free');
}
// Wrapped for selling: a sheet of butter paper a block, from the churn's own, your pockets, the porch chest, then the
// chests on the churn's power line (Build 804). A packet is worth what the block is, and keeps as butter keeps
const sheets = inv => inv.slots.reduce((a, it) => a + (it?.kind === 'bpaper' ? it.qty : 0), 0);
const paperInvs = (state, x, y) => [state.inventory, state.chest, ...storesFor(state, x, y)];
export const butterPaper = (state, x, y) => (churnAt(state, x, y)?.paper || 0) + paperInvs(state, x, y).reduce((a, inv) => a + sheets(inv), 0);   // Build 396: sheets a churn fetched before (388) are used first
function takePaper(state, x, y, o, n) { const own = Math.min(n, o.paper || 0); if (own) { o.paper -= own; n -= own; } for (const inv of paperInvs(state, x, y)) while (n > 0) { const i = inv.slots.findIndex(it => it?.kind === 'bpaper'); if (i < 0) break; n -= removeFromSlot(inv, i, n).qty; } }
export const packetOf = (state, b) => ({ kind: 'dish', dish: 'butter', name: butterName(state, b), grade: (b.q || 0) >= 1 ? 3 : 2, each: Math.round(salePrice(state, { kind: 'butter', species: b.species, q: b.q || 0, made: b.made }) * 100) / 100, colours: [[48, 0.75, 0.72]], label: labelOf(state), made: b.made, qty: 1 });
// slot: only the stack in that pocket; otherwise the churn's blocks and every block in your pockets. A stack wrapped whole
// leaves its pocket to its packets, so full pockets never stop it (Build 804, Cillian: butter you had taken could not be wrapped)
export function wrapButter(state, x, y, slot = null) {
  const o = churnAt(state, x, y), I = state.inventory; if (!o) return fail(''); if (!inReach(state, x, y)) return fail('Too far');
  const mine = I.slots.map((it, i) => it?.kind === 'butter' && (slot == null || i === slot) ? i : -1).filter(i => i >= 0), blocks = [...mine.map(i => ({ i, b: I.slots[i] })), ...(slot == null ? o.out || [] : []).map(b => ({ i: -1, b }))];
  if (!blocks.length) return fail('No butter to wrap: churn some, or bring blocks in your pockets');
  const good = blocks.filter(({ b }) => !isSpoiled({ kind: 'butter', made: b.made }, state.minutes)); if (!good.length) return fail('It has gone off: that is for the compost');
  let paper = butterPaper(state, x, y), n = 0; if (!paper) return fail('No butter paper: order some at the Kitchen supplies sign');
  for (const { i, b } of good) {
    const k = Math.min(b.qty, paper); if (k <= 0) break; const packet = { ...packetOf(state, b), qty: k }, whole = i >= 0 && k === b.qty; if (whole) I.slots[i] = null;
    const left = addItem(I, packet), did = k - left; if (whole && left) { const j = I.slots[i] ? -1 : i; b.qty = left; if (j >= 0) I.slots[j] = b; else addItem(I, b); } else b.qty -= did;
    paper -= did; n += did; takePaper(state, x, y, o, did);
  }
  o.out = (o.out || []).filter(b => b.qty > 0); I.slots.forEach((it, i) => { if (it?.kind === 'butter' && !(it.qty > 0)) I.slots[i] = null; });
  if (!n) return fail('No pocket free for the packets'); return { ok: true, msg: butterPaper(state, x, y) ? '' : 'That was the last of the butter paper', float: `${n} wrapped` };
}

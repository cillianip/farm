// The butcher's shop (Build 333), down a lane off the market square. You bring birds crated at the coop, in your pockets
// or in the barrow left outside. The butcher buys them as they are, or cuts them for a fee: a whole bird, or pieces (two
// breasts, two legs and the bones for stock). Cut meat sells for more than a bird as it is, by the cart or the truck, as
// eggs do; later it goes in the kitchen. Inside: the counter with its glass case, the butcher behind it, the cold room.
import { ensureMarket } from './market.js';
import { CONFIG } from './config.js';
import { addItem, removeFromSlot, roomFor } from './items.js';
import { birdValue, earn, formatMoney } from './economy.js';

const fail = msg => ({ ok: false, msg });
const BC = () => CONFIG.butcher;
export const BUTCHER = {
  w: 12, h: 9,
  door: { x: 6, y: 8.2 }, foot: { x: 6, y: 6.9 },        // the front door, in the bottom wall
  counter: { x: 2.5, y: 3.6, w: 7, h: 1 }, keeper: { x: 6, y: 3.2 },
  block: { x: 1.2, y: 2.4 }, cold: { x: 9.6, y: 0.4 }, board: { x: 3.4, y: 0.25, w: 5.2 },
  seat: { x: 1.4, y: 6.6 }, plant: { x: 10.4, y: 6.6 },
};
const SOLID = [{ x: 0, y: 0, w: BUTCHER.w, h: BUTCHER.counter.y + 1.2 }, { x: BUTCHER.seat.x - 0.2, y: BUTCHER.seat.y - 0.3, w: 1.2, h: 0.6 }, { x: BUTCHER.plant.x - 0.4, y: BUTCHER.plant.y - 0.3, w: 0.8, h: 0.6 }];
export function butcherWalkable(x, y) {
  if (x < 1.3 || x > BUTCHER.w - 1.3 || y > BUTCHER.h - 1.2) return false;
  return !SOLID.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
}
export const inButcher = state => !!state.market?.at && state.market.room === 'butcher';
export function goButcher(state) {
  const m = ensureMarket(state); if (!m.at || m.room !== 'square') return fail('');
  if (state.carrying) return fail('Put down what you carry first');
  m.room = 'butcher'; state.player.sit = null; state.player.x = BUTCHER.door.x; state.player.y = BUTCHER.door.y; state.player.dir = 'up';
  return { ok: true, msg: '' };
}
export function leaveButcher(state, at) {
  const m = ensureMarket(state); if (m.room !== 'butcher') return fail('');
  m.room = 'square'; state.player.x = at.x; state.player.y = at.y; state.player.dir = 'down';
  return { ok: true, msg: '' };
}
// where crated birds can come from: your pockets, and the barrow if you left it at the market
const invOf = (state, from) => from === 'barrow' ? (state.barrow?.at === 'market' ? state.barrow.slots : null) : state.inventory;
export function birdStacks(state) {
  const out = []; for (const from of ['pocket', 'barrow']) { const inv = invOf(state, from); if (inv) inv.slots.forEach((it, slot) => { if (it?.kind === 'bird') out.push({ from, slot, it }); }); }
  return out;
}
export const PIECES = [['breast', 2], ['leg', 2], ['bones', 1]];
export const cutFee = (state, it) => Math.round(birdValue(state, it) * BC().fee * 100) / 100;
export function sellBirds(state, from, slot, n = Infinity) {
  const inv = invOf(state, from), it = inv?.slots[slot]; if (it?.kind !== 'bird') return fail('');
  const k = Math.min(n, it.qty), pay = Math.round(birdValue(state, it) * k * 100) / 100;
  removeFromSlot(inv, slot, k); state.money = Math.round((state.money + pay) * 100) / 100; earn(state, 'butcher', pay);
  state.stats.birdsSold = (state.stats.birdsSold || 0) + k;
  return { ok: true, msg: `The butcher pays ${formatMoney(pay)} for ${k === 1 ? 'the bird' : k + ' birds'}`, float: `+${formatMoney(pay)}` };
}
// cut: 'whole' or 'pieces'. The cuts go back where the birds came from, as many birds as there is room for
export function cutBirds(state, from, slot, way, n = Infinity) {
  const inv = invOf(state, from), it = inv?.slots[slot]; if (it?.kind !== 'bird') return fail('');
  const outs = way === 'whole' ? [['whole', 1]] : PIECES, piece = (cut, qty) => ({ kind: 'meat', product: cut, species: it.species, q: it.q || 0, level: it.level ?? 1, qty });
  let k = Math.min(n, it.qty); const fee1 = cutFee(state, it);
  k = Math.min(k, Math.floor(state.money / Math.max(0.01, fee1))); if (k <= 0) return fail(`The cutting is ${formatMoney(fee1)} a bird`);
  const fits = m => { if (it.qty === m) { const sp = inv.slots[slot]; inv.slots[slot] = null; const ok = outs.every(([c, per]) => roomFor(inv, piece(c, per * m)) >= per * m); inv.slots[slot] = sp; return ok; } return outs.every(([c, per]) => roomFor(inv, piece(c, per * m)) >= per * m); };
  while (k > 0 && !fits(k)) k--; if (!k) return fail(from === 'barrow' ? 'No room in the barrow for the cuts' : 'No room in your pockets for the cuts');
  removeFromSlot(inv, slot, k); for (const [c, per] of outs) addItem(inv, piece(c, per * k));
  const fee = Math.round(fee1 * k * 100) / 100; state.money = Math.round((state.money - fee) * 100) / 100;
  state.stats.birdsCut = (state.stats.birdsCut || 0) + k;
  return { ok: true, msg: `${k === 1 ? 'A bird' : k + ' birds'} cut ${way === 'whole' ? 'and wrapped whole' : 'into pieces'}, ${formatMoney(fee)}`, float: `-${formatMoney(fee)}` };
}

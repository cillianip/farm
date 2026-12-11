// The butcher's shop (Build 333), down a lane off the market square. You bring birds crated at the coop, in your pockets
// or in the barrow left outside. The butcher buys them as they are, or cuts them for a fee: a whole bird, or pieces (two
// breasts, two legs and the bones for stock). Cut meat sells for more than a bird as it is, by the cart or the truck, as
// eggs do; later it goes in the kitchen. Inside: the counter with its glass case, the butcher behind it, the cold room.
import { ensureMarket } from './market.js';
import { CONFIG } from './config.js';
import { addItem } from './items.js';
import { birdBand, mealWorth } from './hens.js';
import { birdValue, earn, formatMoney, meatBand } from './economy.js';

const fail = msg => ({ ok: false, msg });
const BC = () => CONFIG.butcher;
export const BUTCHER = {
  w: 12, h: 9,
  door: { x: 6, y: 8.2 }, foot: { x: 6, y: 6.9 },        // the front door, in the bottom wall
  counter: { x: 2.5, y: 3.6, w: 7, h: 1 }, keeper: { x: 6, y: 3.2 },
  block: { x: 1.2, y: 2.4 }, cold: { x: 9.05, y: 0.125 }, rail: { x: 1.1, y: 0.3 }, links: { x: 8.66, y: 0.3 }, board: { x: 3.4, y: 0.25, w: 5.2 },   // Build 343: the cold room's door on the wall, standing on the floor line; birds on a rail, sausages on a nail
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
  if (state.carrying && state.carrying !== 'birds') return fail('Put down what you carry first');   // a crate of birds comes in with you
  if (state.forklift?.mounted) { const F = state.forklift; F.mounted = false; F.x = state.player.x - 0.5; F.y = state.player.y - 0.5; }   // Build 474: it waits outside, with the cattle on its forks
  m.room = 'butcher'; state.player.sit = null; state.player.x = BUTCHER.door.x; state.player.y = BUTCHER.door.y; state.player.dir = 'up';
  return { ok: true, msg: '' };
}
export function leaveButcher(state, at) {
  const m = ensureMarket(state); if (m.room !== 'butcher') return fail('');
  m.room = 'square'; state.player.x = at.x; state.player.y = at.y; state.player.dir = 'down';
  return { ok: true, msg: '' };
}
// Build 336: where birds come to the counter from: the crate in your arms, the crates in the barrow if it waits at the
// market (and crated birds kept in pockets or the barrow from before). Each lot is a list of birds, each worth its own.
const invOf = (state, from) => from === 'barrow' ? (state.barrow?.at === 'market' ? state.barrow.slots : null) : from === 'pocket' ? state.inventory : null;
const asBirds = it => it.kind === 'bcrate' ? it.birds : Array.from({ length: it.qty }, () => ({ fed: { species: it.species, q: it.q || 0 }, meals: meatBand(it.level ?? 1).meals }));   // a stack from before: so many alike
export function birdStacks(state) {
  const out = []; if (state.carrying === 'birds' && state.carriedBirds?.birds.length) out.push({ from: 'carried', slot: 0, birds: state.carriedBirds.birds });
  for (const from of ['barrow', 'pocket']) { const inv = invOf(state, from); if (inv) inv.slots.forEach((it, slot) => { if (it?.kind === 'bird' || it?.kind === 'bcrate') out.push({ from, slot, birds: asBirds(it) }); }); }
  return out;
}
const lotOf = (state, from, slot) => from === 'carried' ? (state.carrying === 'birds' ? state.carriedBirds.birds : null) : (it => it?.kind === 'bird' || it?.kind === 'bcrate' ? asBirds(it) : null)(invOf(state, from)?.slots[slot]);
const clearLot = (state, from, slot) => { if (from === 'carried') { state.carrying = null; delete state.carriedBirds; } else invOf(state, from).slots[slot] = null; };
// Build 353: a bird as meat: named for the grain it ate most of, worth the average of all its meals (`f`: that average over
// the named grain's own worth; left off at 1). A bird from before is worth its last meal, as it was
export const asMeat = (state, b) => { if (!b.fed) return null; const band = birdBand(b); if (!b.dn) return { kind: 'bird', species: b.fed.species, q: b.fed.q || 0, level: band };
  const main = Object.entries(b.diet || {}).sort((a, c) => c[1] - a[1])[0]?.[0] || b.fed.species, base = mealWorth(state, main), f = base ? Math.round(b.worth / b.dn / base * 100) / 100 : 1;
  return { kind: 'bird', species: main, q: 0, level: band, ...(f !== 1 ? { f } : {}) }; };
export const birdWorth = (state, b) => { const it = asMeat(state, b); return it ? birdValue(state, it) : 0; };
export const lotWorth = (state, birds) => birds.reduce((a, b) => a + birdWorth(state, b), 0);
export const cutFee = (state, it) => Math.round(birdValue(state, it) * BC().fee * 100) / 100;
export const lotFee = (state, birds) => Math.round(birds.reduce((a, b) => a + (asMeat(state, b) ? cutFee(state, asMeat(state, b)) : 0), 0) * 100) / 100;
export const PIECES = [['breast', 2], ['leg', 2], ['bones', 1]];
export function sellBirds(state, from, slot) {
  const birds = lotOf(state, from, slot); if (!birds?.length) return fail('');
  if (birds.some(b => !b.fed)) return fail('A bird in it has not eaten on your farm yet: the butcher buys them fed');
  const pay = Math.round(lotWorth(state, birds) * 100) / 100, k = birds.length; clearLot(state, from, slot);
  state.money = Math.round((state.money + pay) * 100) / 100; earn(state, 'butcher', pay); state.stats.birdsSold = (state.stats.birdsSold || 0) + k;
  return { ok: true, msg: `The butcher pays ${formatMoney(pay)} for ${k === 1 ? 'the bird' : k + ' birds'}`, float: `+${formatMoney(pay)}` };
}
// cut: 'whole' or 'pieces'; the cuts go in the barrow if the birds came from it, in your pockets otherwise, all or none
// Build 357: cut meat carries `made`, the minute it came off the block: it goes off from then (slower in a fridge)
export function cutBirds(state, from, slot, way) {
  const birds = lotOf(state, from, slot); if (!birds?.length) return fail('');
  if (birds.some(b => !b.fed)) return fail('A bird in it has not eaten on your farm yet: the butcher cuts them fed');
  const fee = lotFee(state, birds); if (state.money < fee) return fail(`The cutting is ${formatMoney(fee)}`);
  const outs = []; for (const b of birds) { const m = asMeat(state, b); for (const [cut, per] of way === 'whole' ? [['whole', 1]] : PIECES) outs.push({ kind: 'meat', product: cut, species: m.species, q: m.q, level: m.level, ...(m.f ? { f: m.f } : {}), made: Math.round(state.minutes), qty: per }); }
  const dest = from === 'barrow' ? state.barrow.slots : state.inventory, trial = { ...dest, slots: dest.slots.map((it, k) => from === 'barrow' && k === slot ? null : it && { ...it }) };
  if (outs.some(o => addItem(trial, o))) return fail(from === 'barrow' ? 'No room in the barrow for the cuts' : 'No room in your pockets for the cuts');
  clearLot(state, from, slot); for (const o of outs) addItem(dest, o);
  state.money = Math.round((state.money - fee) * 100) / 100; state.stats.birdsCut = (state.stats.birdsCut || 0) + birds.length;
  return { ok: true, msg: `${birds.length === 1 ? 'A bird' : birds.length + ' birds'} cut ${way === 'whole' ? 'and wrapped whole' : 'into pieces'}, ${formatMoney(fee)}`, float: `-${formatMoney(fee)}` };
}

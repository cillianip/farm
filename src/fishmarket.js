// Build 729: the fish market (FISH.md; Cillian, 26 Dec, from his photos: "go for it"). A shed at the end of the butcher's lane; inside,
// three rows of pallets on a wet floor: the back two other farms' lots, the front row yours. You walk in carrying a tub of fish. The
// auction (build 730) runs in the mornings: buyers in navy walk the rows, the auctioneer stands on his box at the head of your row.
import { ensureMarket } from './market.js';
import { fishOpen } from './pond.js';
import { makeRng } from './rng.js';
import { CONFIG } from './config.js';
import { fishWorth, fishName, fishRarity, kindOf } from './fishes.js';
import { earn, formatMoney } from './economy.js';
import { isWinter } from './pond.js';

const fail = msg => ({ ok: false, msg });
export const FISHMKT = {
  w: 20, h: 12,
  door: { x: 10, y: 11.2 }, foot: { x: 10, y: 10.1 },          // the open shutter in the bottom wall, onto the lane
  rows: [4.0, 6.0, 8.0], palletX: [2, 4.5, 7, 9.5, 12, 14.5],    // pallets 2 tiles wide; the front row (8.0) is yours
  mine: 2, tub: { x: 17.1, y: 8.6 }, box: { x: 1.7, y: 8.9 },
  hours: [5, 12],                                                // busy from five till noon
};
const SOLID = [
  ...FISHMKT.rows.flatMap(ry => FISHMKT.palletX.map(px => ({ x: px, y: ry + 0.1, w: 2, h: 0.7 }))),
  { x: 1.2, y: 2.9, w: 1.3, h: 0.8 }, { x: 17.1, y: 2.9, w: 1.3, h: 0.8 },   // the blue crates and the styrofoam boxes against the back wall
  { x: 1.2, y: 8.35, w: 1.0, h: 0.6 },                                         // the auctioneer's box
];
export function fishMarketWalkable(x, y) {
  const F = FISHMKT, inDoor = x > F.door.x - 1.8 && x < F.door.x + 1.8;
  if (x < 1.3 || x > F.w - 1.3 || y < 3.4 || y > (inDoor ? F.h - 0.4 : F.h - 1.1)) return false;
  return !SOLID.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
}
export const inFishMarket = state => !!state.market?.at && state.market.room === 'fish';
export const fishMarketBusy = state => { const h = ((state.minutes || 0) % 1440) / 60; return h >= FISHMKT.hours[0] && h < FISHMKT.hours[1]; };
export function goFishMarket(state) {
  const m = ensureMarket(state); if (!m.at || m.room !== 'square') return fail('');
  if (!fishOpen(state)) return fail('The fish market is for fish farmers: it opens to you with the Fish group');
  if (state.carrying && !(state.carrying === 'thing' && state.carriedThing?.kind === 'tub')) return fail('Put down what you carry first: only a tub of fish comes in');
  if (state.forklift?.mounted) { const F = state.forklift; F.mounted = false; F.x = state.player.x - 0.5; F.y = state.player.y - 0.5; }   // it waits outside
  m.room = 'fish'; state.player.sit = null; state.player.x = FISHMKT.door.x; state.player.y = FISHMKT.door.y; state.player.dir = 'up';
  return { ok: true, msg: '' };
}
export function leaveFishMarket(state, at) {
  const m = ensureMarket(state); if (m.room !== 'fish') return fail(''); lotsHome(state);   /* 730: unsold lots back in the tub */
  m.room = 'square'; state.player.x = at.x; state.player.y = at.y; state.player.dir = 'down';
  return { ok: true, msg: '' };
}
// the other farms' lots this morning, one fish a pallet on the back two rows: the same all day, different each day
export function otherLots(state) {
  const day = Math.floor((state.minutes || 0) / 1440), r = makeRng(((state.seed || 1) * 31 + day * 7919) >>> 0), ks = Object.keys(CONFIG.fish.kinds);
  return [0, 1].map(() => FISHMKT.palletX.map(() => r() < 0.8 ? ks[Math.floor(r() * ks.length)] : null));
}

// ---------- Build 730: the auction ----------
// Your tub's fish are laid out on your pallets, one a pallet. Each is a lot: the buyers bid in turn, each its worth × the demand on its
// line × the season × their own luck; the highest wins at once. A plain fish sells on its kind's line; one with a trait, a veil tail or a
// real blend is a new thing to them, its own line, keen at first. Each sale takes a little off its line; the nights give it back.
// Unsold fish go back in your tub when you leave.
const MC = () => CONFIG.fish.market;
export const FISH_BUYERS = ['The Anchor', 'Harbour Grill', 'Hale & Sons', 'The Koi Club'];
export const fishLine = f => (f.traits && Object.keys(f.traits).length) || f.fins === 'veil' || (f.mix || 0) > 0.2 ? fishName(f) : f.k;   /* a plain fish shares its kind's demand */
export const isKindLine = line => !!CONFIG.fish.kinds[line];
export function lineDemand(state, line) { const D = state.fishDemand || {}; return D[line]?.d ?? (isKindLine(line) ? 1 : MC().hype); }
export const demandWord = d => d >= MC().hype - 0.05 ? 'new to them' : d >= 1.15 ? 'hungry' : d >= 0.85 ? 'fair' : 'glutted';
export const myLots = state => state.market?.fishLots || [];
export function layOutLots(state) {
  if (!inFishMarket(state)) return fail(''); if (!fishMarketBusy(state)) return fail('The auction runs in the mornings, five till noon');
  const T = state.carrying === 'thing' && state.carriedThing?.kind === 'tub' ? state.carriedThing : null; if (!T?.fish?.length) return fail('Bring a tub of fish: it is laid out here, one to a pallet');
  const lots = state.market.fishLots || (state.market.fishLots = []), room = FISHMKT.palletX.length - lots.length; if (room <= 0) return fail('Your pallets are full: sell these first');
  const live = T.fish.filter(f => !f.dead), take = live.slice(0, room); if (!take.length) return fail('Only dead fish in the tub: the buyers won\'t have them');
  for (const f of take) { lots.push(f); T.fish.splice(T.fish.indexOf(f), 1); }
  return { ok: true, msg: take.length < live.length ? `${take.length} laid out: the rest wait in the tub` : '', float: `${take.length} laid out`, n: take.length };
}
export function takeBackLots(state) {
  const lots = myLots(state); if (!lots.length) return fail('');
  const T = state.carrying === 'thing' && state.carriedThing?.kind === 'tub' ? state.carriedThing : null; if (!T) return fail('Your tub to put them back in');
  const room = CONFIG.fish.tubHolds - (T.fish || []).length, back = lots.splice(0, Math.max(0, room)); (T.fish = T.fish || []).push(...back);
  return { ok: true, msg: lots.length ? `${lots.length} would not fit in the tub` : '', float: `${back.length} back in the tub` };
}
// one lot sold: each buyer bids, the highest takes it. Returns the bids in the order they came, so the panel can show them in turn
export function sellFishLot(state, i = 0) {
  if (!inFishMarket(state)) return fail(''); if (!fishMarketBusy(state)) return fail('The auction is over for today: back in the morning');
  const lots = myLots(state), f = lots[i]; if (!f) return fail('No lot there');
  const line = fishLine(f), d = lineDemand(state, line), season = isWinter(state) ? MC().winter : 1, worth = fishWorth(f), day = Math.floor((state.minutes || 0) / 1440);
  state.fishSaleN = (state.fishSaleN || 0) + 1; const r = makeRng(((state.seed || 1) * 977 + day * 131 + state.fishSaleN * 7) >>> 0);
  const bids = FISH_BUYERS.map(who => ({ who, amt: Math.round(worth * d * season * (1 - MC().luck + 2 * MC().luck * r()) * 100) / 100 })).sort(() => r() - 0.5), best = bids.reduce((a, b) => b.amt > a.amt ? b : a);
  lots.splice(i, 1); state.money = Math.round((state.money + best.amt) * 100) / 100; earn(state, 'fish', best.amt); state.stats.sold = (state.stats.sold || 0) + 1; state.stats.fishSold = (state.stats.fishSold || 0) + 1;
  const D = state.fishDemand || (state.fishDemand = {}); D[line] = { d: Math.max(MC().floor, Math.round((d - MC().drop) * 1000) / 1000), seen: day };
  return { ok: true, msg: '', bids, winner: best.who, price: best.amt, name: fishName(f), worth, line, fish: f, float: `+${formatMoney(best.amt)}` };
}
// the night gives each line some of its demand back: up to fair quickly, then slowly up to hungry (a new line only falls back to fair)
export function fishDemandNight(state) {
  if (!fishOpen(state)) return; const D = state.fishDemand || (state.fishDemand = {}); for (const k of Object.keys(CONFIG.fish.kinds)) if (!D[k]) D[k] = { d: 1 };
  for (const [line, v] of Object.entries(D)) { const top = isKindLine(line) ? MC().hungry : 1; if (v.d < 1) v.d = Math.min(1, Math.round((v.d + MC().back) * 1000) / 1000); else if (v.d < top) v.d = Math.min(top, Math.round((v.d + MC().backHi) * 1000) / 1000); else if (!isKindLine(line) && v.d > 1) v.d = Math.max(1, Math.round((v.d - MC().backHi) * 1000) / 1000); }
}
// leaving with lots on the pallets: they go back in your tub
export function lotsHome(state) { if (myLots(state).length) takeBackLots(state); }

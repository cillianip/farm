// Build 729: the fish market (FISH.md; Cillian, 26 Dec, from his photos: "go for it"). A shed at the end of the butcher's lane; inside,
// three rows of pallets on a wet floor: the back two other farms' lots, the front row yours. You walk in carrying a tub of fish. The
// auction (build 730) runs in the mornings: buyers in navy walk the rows, the auctioneer stands on his box at the head of your row.
import { ensureMarket } from './market.js';
import { fishOpen } from './pond.js';
import { makeRng } from './rng.js';
import { CONFIG } from './config.js';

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
  const m = ensureMarket(state); if (m.room !== 'fish') return fail('');
  m.room = 'square'; state.player.x = at.x; state.player.y = at.y; state.player.dir = 'down';
  return { ok: true, msg: '' };
}
// the other farms' lots this morning, one fish a pallet on the back two rows: the same all day, different each day
export function otherLots(state) {
  const day = Math.floor((state.minutes || 0) / 1440), r = makeRng(((state.seed || 1) * 31 + day * 7919) >>> 0), ks = Object.keys(CONFIG.fish.kinds);
  return [0, 1].map(() => FISHMKT.palletX.map(() => r() < 0.8 ? ks[Math.floor(r() * ks.length)] : null));
}

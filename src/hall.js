// The Exchange (Build 222): a building of its own on the market square, a trading floor inside. The big board on the back
// wall, the trading counter where you buy and sell shares, the Bank (loans) on the left, the Treasury (bonds) on the right.
// You go in at its door on the square and come out the same way; the door inside is in the front (bottom) wall.
import { ensureMarket } from './market.js';
import { CONFIG } from './config.js';

const fail = msg => ({ ok: false, msg });
export const HALL = {
  // Build 226: rebuilt in four parts, left to right: the lobby (the front door), the Bank's wing, the trading floor and
  // the Treasury, set back against the wall; a quiet corner past it, under the weather panel
  w: 38, h: 12,   // twelve tall, so it fits the screen top to bottom
  door: { x: 2.6, y: 11.2 }, foot: { x: 2.6, y: 9.7 }, newsStand: { x: 1.7, y: 9.2 },     // the front door, bottom left, where the view stops: clear of the hotbar
  bankArea: { x: 4.8, y: 2, w: 7.6, h: 8.6 }, vault: { x: 8.6, y: 0 },
  bank: { x: 5.2, y: 4.4, w: 6, h: 1 }, tellers: [6.2, 8.2, 10.2],   // the Bank's counter, three windows, a teller at each
  bankBench: { x: 9.6, y: 9.6, w: 2 }, queue: [{ x: 8.2, y: 6.1 }],
  // Build 232: rails close off the staff side of the Bank's counter; furnishings fill the wings and the lobby
  rails: [{ x: 4.4, y: 4.85, w: 0.85 }, { x: 11.15, y: 4.85, w: 1.35 }],
  props: [{ k: 'chair', x: 5.8, y: 8.3, tone: 'red' }, { k: 'table', x: 6.75, y: 8.3, v: 1 }, { k: 'chair', x: 7.7, y: 8.3, tone: 'red' }, { k: 'slipdesk', x: 10.7, y: 7.1 }, { k: 'clock', x: 5.4, y: 3.2 },
    { k: 'case', x: 29.6, y: 8.4 }, { k: 'chair', x: 26.6, y: 9.6, tone: 'green' }, { k: 'table', x: 27.5, y: 9.6, v: 0 }, { k: 'chair', x: 28.4, y: 9.6, tone: 'green' }, { k: 'bench', x: 31.2, y: 9.6 }, { k: 'clock', x: 34.6, y: 3.3 },
    { k: 'directory', x: 3.45, y: 7.6 }, { k: 'chair', x: 1.75, y: 6.2, tone: 'red' }, { k: 'news', x: 1.7, y: 9.2 }],   // Build 233: the newsstand by the door
  board: { x: 12.7, y: 0, w: 12.6, h: 2 },                  // the big board, across the trading floor's back wall
  floorDesks: [{ x: 13.3, y: 3.6 }, { x: 17.75, y: 3.6 }, { x: 22.2, y: 3.6 }],   // the traders at their screens
  counter: { x: 15, y: 6.6, w: 8, h: 1 }, brokers: [16.2, 19, 21.8],   // the trading counter: brokers behind it, you in front
  treasuryArea: { x: 25.6, y: 2, w: 8, h: 8.6 },
  treasury: { x: 25.8, y: 2.6, w: 7.6, h: 2 }, clerks: [27.9, 31.3],   // the Treasury's front, against the back wall, two windows
  pillars: [{ x: 12.6, y: 2.6 }, { x: 25.3, y: 2.6 }, { x: 12.6, y: 9.4 }, { x: 25.3, y: 9.4 }, { x: 4.6, y: 2.6 }, { x: 4.6, y: 9.4 }],
  plants: [{ x: 1.6, y: 3.4 }, { x: 3.6, y: 3.4 }, { x: 35, y: 3.6 }, { x: 36.6, y: 9.6 }, { x: 34.4, y: 9.6 }, { x: 16, y: 9.8 }, { x: 22, y: 9.8 }],
  // people about: a runner between the desks, someone at the Bank, someone come for bonds
  walkers: [{ v: 3, path: [[13.2, 5.4], [17, 5.6], [21.2, 5.2], [24.4, 5.6], [19, 8.6]] }, { v: 5, path: [[26.8, 6.0], [32.2, 6.2], [31.8, 7.4], [27, 7.2]] }, { v: 1, path: [[6.2, 6.4], [9.8, 6.6], [9, 8.4], [6.4, 7.0]] }],
};
const SOLID = [HALL.counter, HALL.bank, { x: HALL.treasury.x, y: 2, w: HALL.treasury.w, h: HALL.treasury.y + HALL.treasury.h - 2 },
  ...HALL.floorDesks.map(d => ({ x: d.x + 0.1, y: d.y - 0.2, w: 2.3, h: 0.75 })),   // a desk is its own footprint: walk round and between them
  { x: HALL.bankBench.x, y: HALL.bankBench.y - 0.3, w: HALL.bankBench.w, h: 0.5 },
  ...HALL.rails.map(r => ({ x: r.x, y: r.y - 0.3, w: r.w, h: 0.4 })),
  ...HALL.props.map(q => { const w = { chair: 0.9, table: 0.6, slipdesk: 1.5, clock: 0.7, case: 1.75, bench: 2, directory: 1, news: 1.1 }[q.k] || 1; return { x: q.x - (q.k === 'bench' || q.k === 'case' || q.k === 'slipdesk' ? 0 : w / 2), y: q.y - 0.35, w, h: 0.5 }; }),
  ...HALL.pillars.map(q => ({ x: q.x - 0.45, y: q.y - 0.35, w: 0.9, h: 0.5 })), ...HALL.plants.map(q => ({ x: q.x - 0.4, y: q.y - 0.3, w: 0.8, h: 0.5 }))];
export function hallWalkable(x, y) {
  if (x < 1.3 || x > HALL.w - 1.3 || y < 2.6 || y > HALL.h - 1.2) return false;
  if (y < HALL.bank.y + 0.5 && x > 4.4 && x < 12.5) return false;   // behind the Bank's counter is staff only, railed off either side (Build 232)
  return !SOLID.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
}
export const inHall = state => !!state.market?.at && state.market.room === 'hall';
export function goHall(state) {
  const m = ensureMarket(state); if (!m.at) return fail('You are not at the market');
  if (m.room !== 'square') return fail('');
  if (!(state.unlocks?.exchange || (state.lifetime || 0) >= CONFIG.unlocks.exchange)) return fail(`The Exchange opens to farms that have sold $${(CONFIG.unlocks.exchange / 1000).toFixed(0)}K in their life. Yours: $${((state.lifetime || 0) / 1000).toFixed(1)}K.`);   // Build 237
  if (state.carrying) return fail('Put down what you carry first');
  m.room = 'hall'; state.player.sit = null; state.player.x = HALL.door.x; state.player.y = HALL.door.y; state.player.dir = 'up';
  return { ok: true, msg: '' };
}
export function leaveHall(state, at) {
  const m = ensureMarket(state); if (m.room !== 'hall') return fail('');
  m.room = 'square'; state.player.x = at.x; state.player.y = at.y; state.player.dir = 'down';
  return { ok: true, msg: '' };
}

// The Exchange (Build 222): a building of its own on the market square, a trading floor inside. The big board on the back
// wall, the trading counter where you buy and sell shares, the Bank (loans) on the left, the Treasury (bonds) on the right.
// You go in at its door on the square and come out the same way; the door inside is in the front (bottom) wall.
import { ensureMarket } from './market.js';

const fail = msg => ({ ok: false, msg });
export const HALL = {
  w: 30, h: 12,   // twelve tall, so it fits the screen top to bottom
  door: { x: 9, y: 11.2 }, foot: { x: 9, y: 9.7 },        // the front door, bottom left (clear of the hotbar), and inside it
  board: { x: 8.5, y: 0, w: 13, h: 2 },                    // the big board, across the back wall
  counter: { x: 11.5, y: 6.2, w: 7, h: 1 },                 // the trading counter: the brokers behind it, you in front
  brokers: [12.5, 15, 17.5],
  floorDesks: [{ x: 10.2, y: 3.6 }, { x: 13.4, y: 3.6 }, { x: 16.6, y: 3.6 }],   // the traders at their screens, behind the counter
  bank: { x: 1.6, y: 5.6, w: 5, h: 1 }, tellers: [2.8, 5.4],   // the Bank's counter, its grille and two tellers
  treasury: { x: 23.4, y: 5.6, w: 5, h: 1 }, clerk: 25.9,       // the Treasury's window
  pillars: [{ x: 7.6, y: 2.6 }, { x: 22.4, y: 2.6 }, { x: 7.6, y: 8.6 }, { x: 22.4, y: 8.6 }],
  plants: [{ x: 1.6, y: 9.4 }, { x: 28.4, y: 9.4 }, { x: 12, y: 9.6 }, { x: 18, y: 9.6 }],
  // people about the floor, walking between the desks and the counters, stopping now and then
  walkers: [{ v: 3, path: [[10, 8.2], [14, 8.8], [20, 8.2], [15, 7.9]] }, { v: 5, path: [[23.5, 9.6], [26.5, 8.4], [24, 8.2]] }, { v: 1, path: [[3, 8.4], [6.2, 9.4], [4, 9.8]] }],
};
const SOLID = [HALL.counter, HALL.bank, HALL.treasury, ...HALL.floorDesks.map(d => ({ x: d.x - 0.1, y: d.y - 0.3, w: 2.6, h: 1 })),
  ...HALL.pillars.map(q => ({ x: q.x - 0.45, y: q.y - 0.35, w: 0.9, h: 0.5 })), ...HALL.plants.map(q => ({ x: q.x - 0.4, y: q.y - 0.3, w: 0.8, h: 0.5 })),
  { x: 1, y: 2, w: 28, h: 1.4 }];   // behind the counters and desks: the back of the floor is staff only
export function hallWalkable(x, y) {
  if (x < 1.3 || x > HALL.w - 1.3 || y < 3.35 || y > HALL.h - 1.2) return false;
  if (y < 6.2 && ((x > 1.3 && x < 7) || (x > 23 && x < 28.7) || (x > 9.6 && x < 20.4))) return false;   // behind the Bank's, the Treasury's and the trading counters
  return !SOLID.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
}
export const inHall = state => !!state.market?.at && state.market.room === 'hall';
export function goHall(state) {
  const m = ensureMarket(state); if (!m.at) return fail('You are not at the market');
  if (m.room !== 'square') return fail('');
  if (state.carrying) return fail('Put down what you carry first');
  m.room = 'hall'; state.player.sit = null; state.player.x = HALL.door.x; state.player.y = HALL.door.y; state.player.dir = 'up';
  return { ok: true, msg: '' };
}
export function leaveHall(state, at) {
  const m = ensureMarket(state); if (m.room !== 'hall') return fail('');
  m.room = 'square'; state.player.x = at.x; state.player.y = at.y; state.player.dir = 'down';
  return { ok: true, msg: '' };
}

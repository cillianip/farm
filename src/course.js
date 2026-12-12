// The racecourse (Build 484, horses part four): a place of its own through the gate at the lane's end, as the butcher's and
// the Exchange are. Along the top runs the home straight behind its rail; the stand faces it, three rows of benches to sit
// in and watch (sat down, the view pulls back to the whole oval, every horse on it); the office desk is in the yard, the
// paddock and its gate onto the track at the right. Enter a horse at the desk, walk her to the gate, and the race is run
// from the saddle; sit in the stand and any race being run, yours, a friend's or one you only bet on, is in front of you.
import { ensureMarket } from './market.js';
import { hashString } from './rng.js';

const fail = msg => ({ ok: false, msg });
export const COURSE = {
  w: 36, h: 14,
  door: { x: 18, y: 13.2 }, foot: { x: 18, y: 11.9 },                 // the way out, in the bottom wall
  rail: 2.7,                                                          // the track's rail along the top: nobody past it on foot
  stand: { x0: 9, x1: 27, rows: [4.3, 5.6, 6.9], front: 3.4 },        // three rows of benches facing the track, their fronts
  desk: { x: 2.4, y: 9.6, w: 4, clerk: { x: 4.4, y: 9.0 } },           // the office desk, bottom left, the clerk behind it
  paddock: { x: 29, y: 4, w: 6, h: 4.6 }, gate: { x: 32, y: 3.4 },    // the paddock at the right, its gate onto the track
  crowd: [[10.5, 4.3, 3], [13.5, 4.3, 7], [21.5, 5.6, 1], [25.5, 6.9, 9], [16.5, 6.9, 5], [23.5, 4.3, 11]],   // villagers in the stand: x, y, look
};
const S0 = COURSE.stand;
const SOLID = [
  { x: S0.x0, y: S0.rows[0] - 0.5, w: S0.x1 - S0.x0, h: S0.rows[2] - S0.rows[0] + 0.9 },   // the benches: sat in from the front, not walked over
  { x: COURSE.desk.x, y: COURSE.desk.y - 0.5, w: COURSE.desk.w, h: 1 },
  { x: COURSE.paddock.x, y: COURSE.paddock.y - 0.2, w: 0.3, h: COURSE.paddock.h }, { x: COURSE.paddock.x + COURSE.paddock.w - 0.3, y: COURSE.paddock.y - 0.2, w: 0.3, h: COURSE.paddock.h }, { x: COURSE.paddock.x, y: COURSE.paddock.y + COURSE.paddock.h - 0.3, w: COURSE.paddock.w, h: 0.3 },   // the paddock's fence, open to the track
];
export function courseWalkable(x, y) {
  if (x < 1.3 || x > COURSE.w - 1.3 || y < COURSE.rail + 0.5 || y > COURSE.h - 1.2) return false;
  return !SOLID.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
}
export const inCourse = state => !!state.market?.at && state.market.room === 'course';
export function goCourse(state) {
  const m = ensureMarket(state); if (!m.at || m.room !== 'square') return fail('');
  if (state.carrying) return fail('Put down what you carry first'); if (state.riding) return fail('');
  m.room = 'course'; state.player.sit = null; state.player.x = COURSE.door.x; state.player.y = COURSE.door.y; state.player.dir = 'up';
  return { ok: true, msg: '' };
}
export function leaveCourse(state, at) {
  const m = ensureMarket(state); if (m.room !== 'course') return fail('');
  m.room = 'square'; state.player.sit = null; state.player.x = at.x; state.player.y = at.y; state.player.dir = 'down';
  return { ok: true, msg: '' };
}
// the seats: a row of benches, a seat a tile, the crowd's taken
export const seatsOf = () => S0.rows.flatMap((y, r) => Array.from({ length: S0.x1 - S0.x0 }, (_, k) => ({ x: S0.x0 + k + 0.5, y: y + 0.1, row: r })));
export const seatKey = q => `${q.x},${q.y}`;
export const crowdSeats = () => new Set(COURSE.crowd.map(([x, y]) => `${x},${y + 0.1}`));
export const isSeated = p => typeof p?.sit === 'string' && p.sit.startsWith('stand:');
export function sitDown(state, nearX, taken = new Set()) {
  const p = state.player, crowd = crowdSeats(), free = seatsOf().filter(q => !crowd.has(seatKey(q)) && !taken.has(seatKey(q)));
  const seat = free.sort((a, b) => (Math.abs(a.x - nearX) + Math.abs(a.y - p.y) * 0.5) - (Math.abs(b.x - nearX) + Math.abs(b.y - p.y) * 0.5))[0]; if (!seat) return fail('The stand is full');
  p.sit = `stand:${seatKey(seat)}`; p.x = seat.x; p.y = seat.y; p.dir = 'up'; return { ok: true, msg: '' };
}
export function standUp(state) { const p = state.player; if (!isSeated(p)) return; p.sit = null; p.y = S0.rows[2] + 1.0; }   // down the steps to the front of the stand... from any row, out to the aisle below
// a word or two at the gate while the field settles: the starter, then a rider
const STARTER = ['Under orders. Hold her till the flag.', 'Walk them in. No jumping the start.', 'Line up, line up. Eyes on me.', 'Soft going today: mind your horse.', 'Keep your lines on the bend.'];
const RIDERS = ['Mind the bend, farmer.', 'Nice horse. Shame about the rider.', 'Sit tight and she will do the rest.', 'See you at the line.', 'First time? You can tell.', 'Don\'t go too early. Everyone goes too early.'];
export const gateTalk = (key, riderName) => [{ who: 'THE STARTER', line: STARTER[hashString(key + 's') % STARTER.length] }, { who: (riderName || 'A RIDER').toUpperCase(), line: RIDERS[hashString(key + 'r') % RIDERS.length] }];

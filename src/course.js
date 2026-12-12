// The racecourse (Build 484, horses part four): a place of its own through the gate at the lane's end, as the butcher's and
// the Exchange are. Along the top runs the home straight behind its rail; the stand faces it, three rows of benches to sit
// in and watch (sat down, the view pulls back to the whole oval, every horse on it); the office desk is in the yard, the
// paddock and its gate onto the track at the right. Enter a horse at the desk, walk her to the gate, and the race is run
// from the saddle; sit in the stand and any race being run, yours, a friend's or one you only bet on, is in front of you.
import { ensureMarket } from './market.js';
import { hashString } from './rng.js';

const fail = msg => ({ ok: false, msg });
// Build 487: two rooms. The CONCOURSE is indoors, through the stadium's front on the square: the odds board on the back
// wall, the ENTRIES counter, the TOTE's windows, the BAR, and two doors out at the top, to the stand and to the paddock.
// The COURSE (the terrace) is outside: the stand's rows under its back wall, the home straight beyond the rail, the paddock
// and its gate at the right, the door back inside below
export const CONC = {
  w: 30, h: 12,
  door: { x: 15, y: 11.2 }, foot: { x: 15, y: 9.8 },                 // in from the square, bottom centre
  up: { x: 15, y: 2.6 }, upFoot: { x: 15, y: 3.9 },                  // out to the stand, top centre
  padDoor: { x: 26.5, y: 2.6 }, padFoot: { x: 26.5, y: 3.9 },        // out to the paddock, top right: with a horse entered
  board: { x: 8, y: 0.15, w: 14 },                                    // the odds board on the back wall
  entries: { x: 2, y: 5.2, w: 6, clerk: { x: 5, y: 4.6 } }, tote: { x: 11, y: 5.2, w: 8, clerks: [12.6, 15, 17.4] }, bar: { x: 22, y: 5.2, w: 6, keeper: { x: 25, y: 4.6 } },   // Build 488: the clerks stand behind their counters
  benches: [{ x: 4, y: 9 }, { x: 24, y: 9 }], pillars: [[9.6, 8.2], [20.4, 8.2]], plants: [[1.7, 3.6], [28.3, 3.6], [9.6, 4.0], [20.4, 4.0]],
  walkers: [{ v: 2, path: [[8, 7.4], [20, 7.8], [16, 9.4], [9, 9.0]] }, { v: 10, path: [[24, 7.0], [12, 7.2], [13, 8.8]] }],
};
const CSOLID = [CONC.entries, CONC.tote, CONC.bar].map(q => ({ x: q.x, y: q.y - 1.2, w: q.w, h: 1.5 })).concat(CONC.benches.map(q => ({ x: q.x, y: q.y - 0.3, w: 2, h: 0.5 })), CONC.pillars.map(([x, y]) => ({ x: x - 0.45, y: y - 0.35, w: 0.9, h: 0.5 })), CONC.plants.map(([x, y]) => ({ x: x - 0.4, y: y - 0.3, w: 0.8, h: 0.5 })));
export function concWalkable(x, y) {
  if (x < 1.3 || x > CONC.w - 1.3 || y > CONC.h - 1.2) return false;
  if (y < 2.9) return y > 2.2 && (Math.abs(x - CONC.up.x) < 0.7 || Math.abs(x - CONC.padDoor.x) < 0.7);   // the back wall, but for the two doorways
  return !CSOLID.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
}
export const inConcourse = state => !!state.market?.at && state.market.room === 'concourse';
export function goConcourse(state) {
  const m = ensureMarket(state); if (!m.at || m.room !== 'square') return fail('');
  if (state.carrying) return fail('Put down what you carry first'); if (state.riding) return fail('');
  m.room = 'concourse'; state.player.sit = null; state.player.x = CONC.door.x; state.player.y = CONC.door.y; state.player.dir = 'up'; return { ok: true, msg: '' };
}
export function leaveConcourse(state, at) { const m = ensureMarket(state); if (m.room !== 'concourse') return fail(''); m.room = 'square'; state.player.sit = null; state.player.x = at.x; state.player.y = at.y; state.player.dir = 'down'; return { ok: true, msg: '' }; }
export function toTerrace(state, paddock = false) { const m = ensureMarket(state); if (m.room !== 'concourse') return fail(''); m.room = 'course'; state.player.sit = null; const at = paddock ? COURSE.padIn : COURSE.door; state.player.x = at.x; state.player.y = at.y; state.player.dir = 'up'; return { ok: true, msg: '' }; }
export function backInside(state, paddock = false) { const m = ensureMarket(state); if (m.room !== 'course') return fail(''); m.room = 'concourse'; state.player.sit = null; const at = paddock ? CONC.padDoor : CONC.up; state.player.x = at.x; state.player.y = at.y; state.player.dir = 'down'; return { ok: true, msg: '' }; }
export const COURSE = {
  w: 38, h: 14,
  door: { x: 17, y: 13.2 }, foot: { x: 17, y: 11.9 },                 // back inside, in the bottom wall, at the foot of the stand's central stair
  padIn: { x: 34, y: 13.2 }, padFoot: { x: 34, y: 11.9 },              // out of the paddock door, at the right end
  rail: 2.7,                                                          // the track's rail along the top: nobody past it on foot
  stand: { x0: 4, x1: 29, rows: [4.1, 5.2, 6.3, 7.4, 8.5], front: 3.6, aisle: { x0: 16, x1: 18 } },   // five rows of seats facing the track; a stair up the middle (Build 488), aisles either end, room at the front rail
  back: 9.7,                                                          // the stand's back wall (9.1 to 10.4), the scoreboard on it, the gap for the stair
  board: { x: 4.5, w: 11 },
  paddock: { x: 31.5, y: 4, w: 5.5, h: 5, ring: { cx: 34.25, cy: 6.6, rx: 2.2, ry: 1.75 } }, gate: { x: 34.25, y: 3.4 },   // the parade ring at the right (Build 488), its gate onto the track, a gap in its bottom rail to walk in by
  snackList: [{ id: 'pie', name: 'A hot pie', price: 6, food: 35 }, { id: 'ale', name: 'A mug of ale', price: 3, water: 40 }, { id: 'tea', name: 'A cup of tea', price: 2, water: 25, food: 5 }],
};
// the crowd: most seats taken by the town, the same faces every day (by the seat), gaps left for you and your friends
export const crowdAt = (x, y, row) => { const h = hashString(`crowd${x},${row}`); return h % 100 < 68 ? { look: h % 14 } : null; };
const S0 = COURSE.stand;
const SOLID = [
  { x: S0.x0, y: S0.rows[0] - 0.5, w: S0.aisle.x0 - S0.x0, h: S0.rows[S0.rows.length - 1] - S0.rows[0] + 0.9 }, { x: S0.aisle.x1, y: S0.rows[0] - 0.5, w: S0.x1 - S0.aisle.x1, h: S0.rows[S0.rows.length - 1] - S0.rows[0] + 0.9 },   // the benches either side of the stair: sat in, not walked over
  { x: S0.x0 - 0.5, y: COURSE.back - 0.6, w: S0.aisle.x0 - S0.x0 + 0.5, h: 1.3 }, { x: S0.aisle.x1, y: COURSE.back - 0.6, w: S0.x1 - S0.aisle.x1 + 0.5, h: 1.3 },   // the stand's back wall, the stair through it
  { x: COURSE.paddock.x, y: COURSE.paddock.y - 0.2, w: 0.3, h: COURSE.paddock.h }, { x: COURSE.paddock.x + COURSE.paddock.w - 0.3, y: COURSE.paddock.y - 0.2, w: 0.3, h: COURSE.paddock.h }, { x: COURSE.paddock.x, y: COURSE.paddock.y + COURSE.paddock.h - 0.3, w: 1.9, h: 0.3 }, { x: COURSE.paddock.x + COURSE.paddock.w - 1.9, y: COURSE.paddock.y + COURSE.paddock.h - 0.3, w: 1.9, h: 0.3 },   // the paddock's fence, open to the track, a gap below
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
export const seatsOf = () => S0.rows.flatMap((y, r) => Array.from({ length: S0.x1 - S0.x0 }, (_, k) => S0.x0 + k).filter(x => x < S0.aisle.x0 || x >= S0.aisle.x1).map(x => ({ x: x + 0.5, y: y + 0.1, row: r })));   // Build 488: none on the stair
export const seatKey = q => `${q.x},${q.y}`;
export const crowdSeats = () => { const out = new Set(); for (const q of seatsOf()) if (crowdAt(q.x, q.y, q.row)) out.add(seatKey(q)); return out; };
export const isSeated = p => typeof p?.sit === 'string' && p.sit.startsWith('stand:');
export function sitDown(state, nearX, taken = new Set()) {
  const p = state.player, crowd = crowdSeats(), free = seatsOf().filter(q => !crowd.has(seatKey(q)) && !taken.has(seatKey(q)));
  const seat = free.sort((a, b) => (Math.abs(a.x - nearX) + Math.abs(a.y - p.y) * 0.5) - (Math.abs(b.x - nearX) + Math.abs(b.y - p.y) * 0.5))[0]; if (!seat) return fail('The stand is full');
  p.sit = `stand:${seatKey(seat)}`; p.x = seat.x; p.y = seat.y; p.dir = 'up'; return { ok: true, msg: '' };
}
export function standUp(state) { const p = state.player; if (!isSeated(p)) return; p.sit = null; const mid = (S0.aisle.x0 + S0.aisle.x1) / 2; if (Math.abs(p.x - mid) <= 2.5) p.x = mid; else p.y = S0.front - 0.22; }   // Build 488: up onto the stair from a seat beside it, else down to the front rail   // down to the rail in front   // down the steps to the front of the stand... from any row, out to the aisle below
// a word or two at the gate while the field settles: the starter, then a rider
const STARTER = ['Under orders. Hold her till the flag.', 'Walk them in. No jumping the start.', 'Line up, line up. Eyes on me.', 'Soft going today: mind your horse.', 'Keep your lines on the bend.'];
const RIDERS = ['Mind the bend, farmer.', 'Nice horse. Shame about the rider.', 'Sit tight and she will do the rest.', 'See you at the line.', 'First time? You can tell.', 'Don\'t go too early. Everyone goes too early.'];
// Build 485: the snack stall: a pie, an ale, a tea, eaten on the spot
export function buySnack(state, k) {
  const it = COURSE.snackList[k]; if (!it) return fail(''); if (state.money < it.price) return fail(`${it.name} is $${it.price}`);
  state.money = Math.round((state.money - it.price) * 100) / 100; if (it.food) state.hunger = Math.min(100, (state.hunger ?? 100) + it.food); if (it.water) state.thirst = Math.min(100, (state.thirst ?? 100) + it.water);
  return { ok: true, msg: `${it.name}: ${it.food ? 'warm and filling' : 'that hits the spot'}`, float: `-$${it.price}` };
}
export const gateTalk = (key, riderName) => [{ who: 'THE STARTER', line: STARTER[hashString(key + 's') % STARTER.length] }, { who: (riderName || 'A RIDER').toUpperCase(), line: RIDERS[hashString(key + 'r') % RIDERS.length] }];

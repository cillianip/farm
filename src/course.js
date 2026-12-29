// The racecourse (Build 484, horses part four): a place of its own through the gate at the lane's end, as the butcher's and
// the Exchange are. Along the top runs the home straight behind its rail; the stand faces it, three rows of benches to sit
// in and watch (sat down, the view pulls back to the whole oval, every horse on it); the office desk is in the yard, the
// paddock and its gate onto the track at the right. Enter a horse at the desk, walk her to the gate, and the race is run
// from the saddle; sit in the stand and any race being run, yours, a friend's or one you only bet on, is in front of you.
import { ensureMarket } from './market.js';
import { hashString } from './rng.js';
import { addItem, hasRoom } from './items.js';
import { CONFIG } from './config.js';   // Build 652
import { isCask, caskFull, caskEmptyOut, caskWorth } from './brewing.js';   // Build 652: the bar buys casks
import { earn } from './economy.js';
import { noteVan } from './ladder.js';

const fail = msg => ({ ok: false, msg });
// Build 487: two rooms. The CONCOURSE is indoors, through the stadium's front on the square: the odds board on the back
// wall, the ENTRIES counter, the TOTE's windows, the BAR, and two doors out at the top, to the stand and to the paddock.
// The COURSE (the terrace) is outside: the stand's rows under its back wall, the home straight beyond the rail, the paddock
// and its gate at the right, the door back inside below
export const CONC = {
  w: 30, h: 12,
  door: { x: 15, y: 11.2 }, foot: { x: 15, y: 9.8 },                 // in from the square, bottom centre
  up: { x: 9.5, y: 2.15 }, upFoot: { x: 9.5, y: 3.9 },                // out to the stand: in the gap between the entries and the tote (Build 498: it stood behind the tote counter)
  padDoor: { x: 20.5, y: 2.15 }, padFoot: { x: 20.5, y: 3.9 },        // out to the start: in the gap between the tote and the bar
  board: { x: 11, y: 0.15, w: 8 },                                    // the odds board on the back wall, between the doors
  entries: { x: 2, y: 5.2, w: 6, clerk: { x: 5, y: 4.6 } }, tote: { x: 11, y: 5.2, w: 8, clerks: [12.6, 15, 17.4] }, bar: { x: 22, y: 5.2, w: 6, keeper: { x: 25, y: 4.6 } },   // Build 488: the clerks stand behind their counters
  benches: [{ x: 4, y: 9 }, { x: 24, y: 9 }], pillars: [[6.5, 8.2], [23.5, 8.2]], plants: [[1.7, 3.6], [28.3, 3.6]],   // Build 498: nothing in the way of the doors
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
  walk: { x0: 33.3, x1: 35.2, rail: 0.25 }, gate: { x: 34.25, y: 3.4 },   // Build 490: the way to the start: a railed walk from the paddock door straight up to the gate onto the track (the parade ring is gone: it did nothing)
  ale: { price: 3, thirst: 40, food: 5 },   // Build 499: the bar sells one thing, a mug of ale, as an item (the pies and tea are gone)
};
// the crowd: most seats taken by the town, the same faces every day (by the seat), gaps left for you and your friends
// Build 532: the crowd changes with the day and comes and goes with the meeting: `day` seeds it, `fill` is how many of a
// hundred seats are taken (races.js crowdFill: a few idlers on a quiet day, filling before the first race, home after the last)
export const crowdAt = (x, y, row, day = 0, fill = 68) => { const h = hashString(day ? `crowd${x},${row},${day}` : `crowd${x},${row}`); return h % 100 < fill ? { look: h % 14 } : null; };   // day 0: the old crowd, so older tests hold
const S0 = COURSE.stand;
const SOLID = [
  { x: S0.x0, y: S0.rows[0] - 0.5, w: S0.aisle.x0 - S0.x0, h: S0.rows[S0.rows.length - 1] - S0.rows[0] + 0.9 }, { x: S0.aisle.x1, y: S0.rows[0] - 0.5, w: S0.x1 - S0.aisle.x1, h: S0.rows[S0.rows.length - 1] - S0.rows[0] + 0.9 },   // the benches either side of the stair: sat in, not walked over
  { x: S0.x0 - 0.5, y: COURSE.back - 0.6, w: S0.aisle.x0 - S0.x0 + 0.5, h: 1.3 }, { x: S0.aisle.x1, y: COURSE.back - 0.6, w: S0.x1 - S0.aisle.x1 + 0.5, h: 1.3 },   // the stand's back wall, the stair through it
  { x: COURSE.walk.x0, y: COURSE.rail + 0.5, w: COURSE.walk.rail, h: COURSE.h - 1.2 - COURSE.rail - 0.5 }, { x: COURSE.walk.x1 - COURSE.walk.rail, y: COURSE.rail + 0.5, w: COURSE.walk.rail, h: COURSE.h - 1.2 - COURSE.rail - 0.5 },   // the rails either side of the walk to the start, door to gate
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
export const crowdSeats = (day = 0, fill = 68) => { const out = new Set(); for (const q of seatsOf()) if (crowdAt(q.x, q.y, q.row, day, fill)) out.add(seatKey(q)); return out; };
export const isSeated = p => typeof p?.sit === 'string' && p.sit.startsWith('stand:');
export function sitDown(state, nearX, taken = new Set(), crowd = crowdSeats()) {
  const p = state.player, free = seatsOf().filter(q => !crowd.has(seatKey(q)) && !taken.has(seatKey(q)));
  const seat = free.sort((a, b) => (Math.abs(a.x - nearX) + Math.abs(a.y - p.y) * 0.5) - (Math.abs(b.x - nearX) + Math.abs(b.y - p.y) * 0.5))[0]; if (!seat) return fail('The stand is full');
  p.sit = `stand:${seatKey(seat)}`; p.sitFrom = { x: p.x, y: p.y }; p.x = seat.x; p.y = seat.y; p.dir = 'up'; return { ok: true, msg: '' };
}
// Build 530 (Cillian: clicking a seat did nothing, or jumped him into the seats): the seat clicked, if it is within reach and free
export function sitAt(state, x, y, taken = new Set(), crowd = crowdSeats()) {
  const p = state.player, seats = seatsOf(), seat = seats.find(q => Math.abs(q.x - x) < 0.5 && Math.abs(q.y - y) < 0.6); if (!seat) return sitDown(state, x, taken, crowd);
  if (Math.hypot(p.x - seat.x, p.y - seat.y) > 2.2) return fail('Walk up to the row and press E, or click a seat beside you');
  if (crowd.has(seatKey(seat)) || taken.has(seatKey(seat))) return fail('That seat is taken: pick a free one');
  p.sit = `stand:${seatKey(seat)}`; p.sitFrom = { x: p.x, y: p.y }; p.x = seat.x; p.y = seat.y; p.dir = 'up'; return { ok: true, msg: '' };
}
// Build 533 (Cillian): up from a seat, you come out where you went in from; failing that, the stair or the front rail
export function standUp(state) { const p = state.player; if (!isSeated(p)) return; p.sit = null; const from = p.sitFrom; delete p.sitFrom; if (from && courseWalkable(from.x, from.y)) { p.x = from.x; p.y = from.y; return; } const mid = (S0.aisle.x0 + S0.aisle.x1) / 2; if (Math.abs(p.x - mid) <= 2.5) p.x = mid; else p.y = S0.front - 0.22; }   // Build 488: up onto the stair from a seat beside it, else down to the front rail   // down to the rail in front   // down the steps to the front of the stand... from any row, out to the aisle below
// a word or two at the gate while the field settles: the starter, then a rider
const STARTER = ['Under orders. Hold her till the flag.', 'Walk them in. No jumping the start.', 'Line up, line up. Eyes on me.', 'Soft going today: mind your horse.', 'Keep your lines on the bend.'];
const RIDERS = ['Mind the bend, farmer.', 'Nice horse. Shame about the rider.', 'Sit tight and she will do the rest.', 'See you at the line.', 'First time? You can tell.', 'Don\'t go too early. Everyone goes too early.'];
// Build 499: the bar: a mug of ale into a pocket, drunk where you like (click yourself), the first thing of the brewery's
// (Build 485's pies and tea, eaten on the spot, are gone)
export function buyAle(state) {
  const A = COURSE.ale, it = { kind: 'ale', qty: 1 }; if (state.money < A.price) return fail(`A bottle of ale is $${A.price}`); if (!hasRoom(state.inventory, it)) return fail('No pocket free');
  state.money = Math.round((state.money - A.price) * 100) / 100; addItem(state.inventory, it); return { ok: true, msg: '', float: `-$${A.price}` };
}
// Build 652: a cask of your ale sold to the bar, at `bar.mult` × what its bottles are worth as it stands. Build 657: the cask is
// the one in your arms (i < 0) or the i-th on the forklift's forks, here at the market; the bar keeps the ale and hands the cask back empty
export function sellCask(state, i, j = 0) {
  const F = state.forklift, it = i < 0 ? (state.carrying === 'thing' ? state.carriedThing : null) : (F?.at === 'market' && F.thing?.kind === 'casks' ? F.thing.bs[i] : null);
  if (!isCask(it)) return fail('Bring a cask of ale'); if (!caskFull(it)) return fail('That cask is empty'); const B = CONFIG.brew.bar, price = Math.round(it.bottles * caskWorth(state, it) * B.mult * 100) / 100, name = it.name, n = it.bottles;
  state.money = Math.round((state.money + price) * 100) / 100; earn(state, 'kitchen', price); noteVan(state, 'ale', it.grade, it.bottles); caskEmptyOut(it);
  return { ok: true, msg: `The bar takes the ${name}: ${n} bottles' worth and more, $${price}. The empty cask is yours`, float: `+$${price}` };
}
export const gateTalk = (key, riderName) => [{ who: 'THE STARTER', line: STARTER[hashString(key + 's') % STARTER.length] }, { who: (riderName || 'A RIDER').toUpperCase(), line: RIDERS[hashString(key + 'r') % RIDERS.length] }];

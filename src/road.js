// Build 374: the road to the station (the freight run, piece 2). You drive your freight vehicle yourself, top-down, from
// the farm gate (x 0) east to the station (x LENGTH): countryside, a village (its stop sign, its traffic lights and the
// police station), countryside again, the station approach. Two lanes: going east you keep to the lower one (y > 0), the
// traffic coming the other way keeps to the upper one. Break a rule and you are arrested on the spot (the police are
// never far): over the limit, on the wrong side, off the road, through a red light, past the stop sign without
// stopping, or into another car. All of this is the driver's own, run in their browser; the farm only hears where it ended.
// Units: tiles and seconds; a tile a second is 10 km/h on the speedometer.
export const LENGTH = 190;
export const KMH = 10;   // km/h a tile a second
export const POLICE_FOR = 5;   // Build 680: seconds you have to stop once the police are behind you
// Build 683: the road as a place, not a set of fines. Off the tarmac you crawl (the verge a little slower, the grass at
// walking pace) and the bank at BANK stops you dead: hedges, trees, houses. The wrong side is only an offence with a car
// coming. Slow cars pull out ahead in your lane (SLOW_AT: where, and where they turn off) to follow or overtake when the
// oncoming lane is clear. A zebra crossing in the village (ZEBRA_X): someone waits, then crosses, and you stop for them.
// A level crossing in the second country (CROSS_X): when a train is due the barriers are down and it passes.
export const VERGE = 2.5, BANK = 3.5, SLOW_AT = [[18, 58], [78, 116], [130, 172]], ZEBRA_X = 112, CROSS_X = 150, CROSS_CLOSED = 16, WALK = 0.8;
export const ROAD_HALF = 1.5;   // the road from y -1.5 to 1.5; the middle line at 0
export const ZONES = [{ x0: 0, x1: 62, limit: 60, name: 'country' }, { x0: 62, x1: 118, limit: 30, name: 'village' }, { x0: 118, x1: 176, limit: 60, name: 'country' }, { x0: 176, x1: LENGTH + 5, limit: 20, name: 'station' }];
export const STOP_X = 72;   // the stop line at the village crossroads
export const LIGHT_X = 98;   // the traffic lights by the police station
export const POLICE_X = 104;   // the police station, on the upper side
export const LIGHT_CYCLE = [['green', 6], ['amber', 1.5], ['red', 4]];   // seconds each, round and round from the drive's start
export const VEHICLES = [{ name: 'Farm truck', top: 8, accel: 3.2, len: 1.6, wid: 0.9 }, { name: 'Freight van', top: 7.5, accel: 2.8, len: 1.9, wid: 1 }, { name: 'Lorry', top: 7, accel: 2.2, len: 2.6, wid: 1.1 }];
export const limitAt = x => (ZONES.find(z => x >= z.x0 && x < z.x1) || ZONES[0]).limit;
export function lightAt(t) {
  const total = LIGHT_CYCLE.reduce((a, [, s]) => a + s, 0); let k = ((t % total) + total) % total;
  for (const [c, s] of LIGHT_CYCLE) { if (k < s) return c; k -= s; } return 'green';
}
// the traffic: cars that come the other way, where each is from the clock alone; and a tractor in your lane now and then,
// pulling out of a field gate a little ahead of you and turning off again further on (TRACTORS: where it waits, where it turns off)
export const TRACTORS = [[40, 56], [136, 152]];
const hash = n => { let h = (n * 2654435761) >>> 0; h ^= h >>> 15; return h; };
export function trafficAt(t, dir = 1, d = null) {
  const out = [];
  for (let i = 0; i < 9; i++) { const sp = 5 + (hash(i + 7) % 30) / 10, start = i * 7.5 + (hash(i) % 40) / 10; const x = (dir > 0 ? LENGTH + 10 : -10) - dir * sp * (t - start); if (t >= start && x > -15 && x < LENGTH + 15) out.push({ id: 'c' + i, x, y: -0.75 * dir, dir: -dir, len: 1.5, wid: 0.85, look: hash(i + 3) % 5 }); }
  for (const T of d?.tractors || []) { const x = T.x0 + dir * 2.2 * (t - T.t0); if (dir > 0 ? x < T.x1 : x > T.x1) out.push({ id: T.id, x, y: 0.75 * dir, dir, len: 1.8, wid: 0.9, tractor: true, look: 0 }); }
  for (const S of d?.slow || []) { const x = S.x0 + dir * 3.2 * (t - S.t0); if (dir > 0 ? x < S.x1 : x > S.x1) out.push({ id: S.id, x, y: 0.75 * dir, dir, len: 1.5, wid: 0.85, slow: true, look: S.look }); }   // 683: the slow ones in your lane
  return out;
}
// A drive: dir 1 to the station, -1 home. The car starts at the gate (or the station) in its lane, still
export function newDrive(level = 0, dir = 1) { return { level, dir, t: 0, x: dir > 0 ? 1 : LENGTH - 1, y: 0.75 * dir, heading: dir > 0 ? 0 : Math.PI, speed: 0, over: { speed: 0, side: 0, off: 0 }, slow: [], walkers: [], crossing: null, bump: 0, trainDue: false, hour: 12, stopped: false, tractors: [], done: null }; }
const SLACK = { speed: 5, overFor: 1, sideFor: 1.5, offFor: 0.6 };   // km/h over the limit allowed, and how long a slip may last
// Build 375: a collision is two boxes touching exactly as they are drawn: yours turned to its heading, the others square to
// the road (their length along it, their width across). The separating-axis test on the four edge directions
export function corners(x, y, heading, len, wid) { const c = Math.cos(heading), s = Math.sin(heading), l = len / 2, w = wid / 2; return [[l, w], [l, -w], [-l, -w], [-l, w]].map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]); }
export function boxesTouch(A, B) {
  for (const P of [A, B]) for (let i = 0; i < 4; i++) { const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % 4], nx = y0 - y1, ny = x1 - x0;
    const pa = A.map(([x, y]) => x * nx + y * ny), pb = B.map(([x, y]) => x * nx + y * ny); if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false; }
  return true;
}
// one step: input { up, down, left, right } (booleans); returns null, or { done: 'arrived' } or { done: 'arrest', why, crime }
export function stepDrive(d, input, dt) {
  if (d.done) return d.done; const V = VEHICLES[Math.min(VEHICLES.length - 1, d.level || 0)];
  d.t += dt;
  // the pedals and the wheel
  if (input.up) d.speed = Math.min(V.top, d.speed + V.accel * dt); else if (input.down) d.speed = Math.max(-1.5, d.speed - V.accel * 1.8 * dt); else d.speed *= Math.pow(0.55, dt);
  if (Math.abs(d.speed) < 0.02 && !input.up && !input.down) d.speed = 0;
  const turn = (input.left ? -1 : 0) + (input.right ? 1 : 0), steer = 1.6 * Math.min(1, Math.abs(d.speed) / 2);
  d.heading += turn * steer * dt * Math.sign(d.speed || 1);
  SLOW_AT.forEach(([a, b], i) => { const x0 = d.dir > 0 ? a : LENGTH - a, x1 = d.dir > 0 ? b : LENGTH - b; if (!d.slow.some(S => S.id === 's' + i) && Math.abs(x0 - d.x) < 14 && (x0 - d.x) * d.dir > 9) d.slow.push({ id: 's' + i, x0, x1, t0: d.t, look: 1 + (i % 3) }); });
  if (!d.walkers.length && Math.abs(ZEBRA_X - d.x) < 14 && (ZEBRA_X - d.x) * d.dir > 7) d.walkers.push({ t0: d.t, side: d.dir });   // someone comes to the crossing from your side as you near it
  if (!d.crossing && Math.abs(CROSS_X - d.x) < 16 && (CROSS_X - d.x) * d.dir > 8) d.crossing = { t0: d.t, closed: !!d.trainDue };
  TRACTORS.forEach(([a, b], i) => { const x0 = d.dir > 0 ? a : LENGTH - a, x1 = d.dir > 0 ? b : LENGTH - b; if (!d.tractors.some(T => T.id === 't' + i) && Math.abs(x0 - d.x) < 14 && (x0 - d.x) * d.dir > 9) d.tractors.push({ id: 't' + i, x0, x1, t0: d.t }); });
  const px = d.x; d.x += Math.cos(d.heading) * d.speed * dt; d.y += Math.sin(d.heading) * d.speed * dt;
  // off the tarmac (683): the bank stops you; the verge is slower, the grass a crawl
  { const ay = Math.abs(d.y); if (ay > BANK) { d.y = Math.sign(d.y) * BANK; if (Math.abs(d.speed) > 1.5) d.bump++; d.speed = 0; }
    d.offRoad = ay > ROAD_HALF + 0.1 ? (ay > VERGE ? 'grass' : 'verge') : null; if (d.offRoad) { const cap = d.offRoad === 'grass' ? 1.2 : V.top * 0.6; if (Math.abs(d.speed) > cap) d.speed = Math.sign(d.speed) * cap; } }
  // the level crossing (683): its barrier across your lane while it is closed; the train across the road while it passes
  const X = crossingAt(d); if (X?.closed && Math.sign(d.y) === d.dir) { const line = CROSS_X - d.dir * 1.6, front = d.x + d.dir * V.len / 2; if ((front - line) * d.dir > 0 && (px + d.dir * V.len / 2 - line) * d.dir <= 0.3) { d.x = line - d.dir * V.len / 2; if (Math.abs(d.speed) > 1.5) d.bump++; d.speed = 0; } }
  const kmh = Math.abs(d.speed) * KMH, ahead = (x0, x1) => d.dir > 0 ? px < x0 && d.x >= x0 : px > x1 && d.x <= x1;
  // the rules. Build 680: breaking one brings the police up behind you (d.police), siren going; you must stop yourself.
  // Stopped within POLICE_FOR seconds, it is the pull-over; still driving after that, or arriving, and it is 'failed to stop' too
  const flag = (why, crime, more = {}) => { if (!d.police) d.police = { t: 0, why, crime, ...more }; };
  if (kmh > limitAt(d.x) + SLACK.speed) d.over.speed += dt; else d.over.speed = 0;
  if (d.over.speed > SLACK.overFor) flag(`Doing ${Math.round(kmh)} in a ${limitAt(d.x)} zone`, 'speed', { over: Math.round(kmh - limitAt(d.x)), limit: limitAt(d.x) });
  const traffic = trafficAt(d.t, d.dir, d), oncoming = traffic.some(c => c.dir === -d.dir && (c.x - d.x) * d.dir > -1 && (c.x - d.x) * d.dir < 14);   // 683: the other lane is for overtaking when it is clear
  if (Math.sign(d.y) === -d.dir && Math.abs(d.y) > 0.3 && oncoming) d.over.side += dt; else d.over.side = 0;
  if (d.over.side > SLACK.sideFor) flag('On the wrong side into oncoming traffic', 'side');
  const stopLine = d.dir > 0 ? STOP_X : STOP_X + 4, lightLine = d.dir > 0 ? LIGHT_X : LIGHT_X + 3;
  if (Math.abs(d.x - stopLine) < 3 && kmh < 3) d.stopped = true;
  if (ahead(stopLine, stopLine) && !d.stopped) flag('Through the stop sign without stopping', 'stop');
  if (ahead(lightLine, lightLine) && lightAt(d.t) === 'red') flag('Through a red light', 'red');
  { const w = walkerAt(d); if (w && (w.waiting || w.onRoad)) { const zl = ZEBRA_X - d.dir * 1.3; if (ahead(zl, zl)) flag('Through the crossing with someone on it', 'zebra'); }
    if (w?.onRoad && Math.abs(d.x - ZEBRA_X) < V.len / 2 + 0.3 && Math.abs(d.y - w.y) < V.wid / 2 + 0.4) return arrest(d, 'Ran into someone on the crossing', 'walker', { at: { x: ZEBRA_X, y: w.y } }); }
  if (X?.train && Math.abs(d.x - CROSS_X) < V.len / 2 + 0.6 && d.y > X.train.y0 && d.y < X.train.y1) return arrest(d, 'Drove into the path of the train', 'train', { at: { x: CROSS_X, y: d.y } });
  if (d.police) { const P = d.police; P.t += dt; const { t, why, crime, ...more } = P;
    if (kmh < 1 && t > 0.6) return arrest(d, why, crime, more);
    if (t > POLICE_FOR || (d.dir > 0 ? d.x >= LENGTH - 1 : d.x <= 1)) return arrest(d, `Failed to stop for the police. ${why}`, crime, { ...more, fled: true }); }
  if (Math.abs(d.x - stopLine) > 6) d.stopped = false;
  const me = corners(d.x, d.y, d.heading, V.len, V.wid);
  for (const c of traffic) if (Math.abs(c.x - d.x) < 4 && boxesTouch(me, corners(c.x, c.y, 0, c.len, c.wid))) return arrest(d, c.tractor ? 'Ran into a tractor' : 'Crashed into another car', c.tractor ? 'tractor' : 'car', { at: contact(me, c), hit: c.id });
  if (d.dir > 0 ? d.x >= LENGTH : d.x <= 0) { d.done = { done: 'arrived' }; return d.done; }
  if (d.dir > 0 ? d.x < -1 : d.x > LENGTH + 1) return arrest(d, 'Driving the wrong way', 'wrong');
  return null;
}
// 683: the one at the zebra crossing: waits at the kerb a moment, then walks across at WALK; gone once over
export function walkerAt(d) { const w = d.walkers?.[0]; if (!w) return null; const k = d.t - w.t0, waiting = k < 1.5, y = waiting ? w.side * 2.3 : w.side * 2.3 - w.side * WALK * (k - 1.5); if ((y - -w.side * 2.4) * w.side < 0) return null; return { x: ZEBRA_X, y, side: w.side, waiting, onRoad: Math.abs(y) < 1.7, facing: -w.side }; }
// 683: the level crossing: closed for CROSS_CLOSED seconds from when you near it if a train is due; the train crosses the road in that time
export function crossingAt(d) { const C = d.crossing; if (!C) return null; const k = d.t - C.t0, closed = C.closed && k < CROSS_CLOSED; let train = null; if (closed && k > 4 && k < 12) { const head = -12 + 3.4 * (k - 4); train = { head, y0: head - 11, y1: head }; } return { closed, k, train, bell: closed }; }
// where they touched: the corner of yours nearest the other's middle, pulled halfway to its edge
function contact(me, c) { const [x, y] = me.reduce((a, p) => Math.hypot(p[0] - c.x, p[1] - c.y) < Math.hypot(a[0] - c.x, a[1] - c.y) ? p : a); return { x: Math.max(c.x - c.len / 2, Math.min(c.x + c.len / 2, x)), y: (y + Math.max(c.y - c.wid / 2, Math.min(c.y + c.wid / 2, y))) / 2 }; }
function arrest(d, why, crime, more = {}) { d.done = { done: 'arrest', why, crime, ...more }; d.speed = 0; return d.done; }

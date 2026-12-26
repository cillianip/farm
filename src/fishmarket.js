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

// ---------- Build 733: the market alive (Cillian, 26 Dec: "the people shouldn't always be the same, coming in and leaving, the auction actually happening") ----------
// A morning's plan, the same for everyone who looks (seeded by the day): a few of eight buyers come in at the door from five and leave before
// noon; a second auctioneer works the other farms' lots one by one, the buyers round the lot raising hands while the bell goes; when one sells
// a porter walks in, lifts it into a box and carries it out. Everyone walks the aisles, never over the pallets. Only for drawing: no rules.
export const CROWD_LOOKS = ['buyerA', 'buyerB', 'buyerC', 'buyerD', 'buyerE', 'buyerF', 'buyerG', 'buyerH'];
export const CROWD = { door: { x: 10, y: 11.0 }, front: 9.35, sides: [1.6, 18.1], speed: 4, aisle: [5.45, 7.45], above: [3.85, 5.45] };   /* speed in tiles a game minute */
const md = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
function route(a, b) {   /* along the aisles: by the front aisle from the door, out to the nearer side aisle when the rows differ */
  const D = CROWD.door, F = { x: D.x, y: CROWD.front }, pre = [], post = [];
  if (a.x === D.x && a.y === D.y) { pre.push(a); a = F; } if (b.x === D.x && b.y === D.y) { post.push(b); b = F; }
  let mid; if (Math.abs(a.y - b.y) < 0.05) mid = [a, b]; else { const sx = CROWD.sides.reduce((p, x) => Math.abs(x - a.x) + Math.abs(x - b.x) < Math.abs(p - a.x) + Math.abs(p - b.x) ? x : p); mid = [a, { x: sx, y: a.y }, { x: sx, y: b.y }, b]; }
  return [...pre, ...mid, ...post];
}
function walker(look, role, at = CROWD.door) { return { look, role, at, segs: [] }; }
function go(A, to, t, carry = false) { const pts = route(A.at, to); let len = 0; for (let i = 1; i < pts.length; i++) len += md(pts[i - 1], pts[i]); const t1 = t + len / CROWD.speed; A.segs.push({ t0: t, t1, pts, carry }); A.at = to; return t1; }
function stay(A, t0, t1, face = 'up', extra = {}) { if (t1 > t0) A.segs.push({ t0, t1, pts: [A.at], face, ...extra }); return Math.max(t0, t1); }
const lotSpot = (r, i) => ({ x: FISHMKT.palletX[i] + 1, y: r < 2 ? CROWD.aisle[r] : CROWD.front });
// a porter for a lot sold at t: in at the door, a moment at the lot, out with the box
export function porterFor(x, y, t, look = 'porter') { const A = walker(look, 'porter'); const at = go(A, { x, y }, t); const up = stay(A, at, at + 0.6, 'up'); A.pick = up; go(A, CROWD.door, up, true); return A; }
let dayMemo = { key: null, plan: null };
export function marketDay(state) {
  const day = Math.floor((state.minutes || 0) / 1440), key = `${state.seed || 1}:${day}`; if (dayMemo.key === key) return dayMemo.plan;
  const r = makeRng(((state.seed || 1) * 131 + day * 104729) >>> 0), H0 = day * 1440 + FISHMKT.hours[0] * 60, H1 = day * 1440 + FISHMKT.hours[1] * 60, lots = otherLots(state), actors = [], sales = [];
  lots.forEach((row, ri) => row.forEach((k, i) => { if (k) sales.push({ r: ri, i, k }); }));
  const s0 = H0 + 35, L = sales.length ? (H1 - 50 - s0) / sales.length : 0;
  sales.forEach((S, j) => { S.t0 = s0 + j * L; S.bid = S.t0 + 0.3 * L; S.sold = S.t0 + 0.65 * L; S.bidders = [];
    const p = lotSpot(S.r, S.i), px = FISHMKT.palletX[S.i], up = CROWD.above[S.r];
    S.spots = [{ x: px + 1.25, y: p.y, face: 'up' }, { x: px + 0.6, y: up, face: 'down' }, { x: px + 2.3, y: p.y, face: 'left' }, { x: px + 1.7, y: up, face: 'down' }];   /* spread out: a body is a tile wide */
    const P = porterFor(p.x, p.y, S.sold, j % 2 ? 'porter2' : 'porter'); S.pick = P.pick; actors.push(P); });
  if (sales.length) { const A = walker('auction', 'auction2'); let t = go(A, { x: FISHMKT.palletX[sales[0].i] + 0.1, y: lotSpot(sales[0].r, sales[0].i).y }, s0 - 12);
    for (const S of sales) { t = go(A, { x: FISHMKT.palletX[S.i] + 0.1, y: lotSpot(S.r, S.i).y }, Math.max(t, S.t0)); t = stay(A, t, S.t0 + L, 'right', { bell: [S.bid, S.sold] }); }
    go(A, CROWD.door, t); actors.push(A); }
  const looks = CROWD_LOOKS.slice().sort(() => r() - 0.5).slice(0, 5 + (r() < 0.5 ? 1 : 0)), pick = () => { const rr = Math.floor(r() * 3), i = Math.floor(r() * FISHMKT.palletX.length); return { x: FISHMKT.palletX[i] + 0.4 + r() * 1.2, y: rr < 2 ? CROWD.aisle[rr] : CROWD.front }; };
  looks.forEach((look, n) => { const A = walker(look, 'buyer'); A.n = n; const leave = H1 - 30 - r() * 50; let t = H0 + r() * 60;
    const browse = until => { while (t + 4 < until && t < leave) { t = go(A, pick(), t); t = stay(A, t, Math.min(until, leave, t + 3 + r() * 8), r() < 0.5 ? 'up' : 'down'); } };
    for (const S of sales) { if (S.sold < t + 3) continue; if (S.t0 > leave) break; if (r() > 0.55) continue; const sp = S.spots.shift(); if (!sp) continue;
      browse(S.t0 - 2); t = go(A, { x: sp.x, y: sp.y }, t); S.bidders.push(n); t = stay(A, t, S.sold + 1.5, sp.face, { sale: S }); }
    browse(leave); go(A, CROWD.door, Math.max(t, leave)); actors.push(A); });
  dayMemo = { key, plan: { day, sales, actors, looks } }; return dayMemo.plan;
}
// where each is at minute t: position, facing, walking frame, a hand up while bidding, the box carried, the bell going
export function actorAt(A, t) {
  const g = A.segs.find(s => t >= s.t0 && t < s.t1); if (!g) return null;
  if (g.pts.length === 1) { const S = g.sale, bidding = S && t >= S.bid && t < S.sold + 1; return { look: A.look, role: A.role, n: A.n, x: g.pts[0].x, y: g.pts[0].y, dir: g.face || 'down', frame: 0, hand: bidding && (Math.floor(t / 1.2) * 7 + A.n * 3) % 5 < 2, bell: !!g.bell && t >= g.bell[0] && t < g.bell[1], carry: A.role === 'porter' && A.pick != null && t >= A.pick }; }
  let len = 0; const legs = []; for (let i = 1; i < g.pts.length; i++) { const l = md(g.pts[i - 1], g.pts[i]); legs.push(l); len += l; }
  let d = len * (t - g.t0) / Math.max(1e-6, g.t1 - g.t0), i = 0; while (i < legs.length - 1 && d > legs[i]) { d -= legs[i]; i++; }
  const a = g.pts[i], b = g.pts[i + 1], f = legs[i] ? Math.min(1, d / legs[i]) : 1, dx = b.x - a.x, dy = b.y - a.y;
  return { look: A.look, role: A.role, n: A.n, x: a.x + dx * f, y: a.y + dy * f, dir: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'), frame: Math.floor(t / 0.375) % 4, hand: false, bell: false, carry: g.carry };
}
export const crowdAt = (plan, t, extra = []) => [...plan.actors, ...extra].map(A => actorAt(A, t)).filter(Boolean);
export const lotGone = (plan, r, i, t) => plan.sales.some(S => S.r === r && S.i === i && t >= S.pick);

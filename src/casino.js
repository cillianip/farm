// The Root Cellar (Build 138): the casino under the market. Down the steps at the side of the square, it is part of a
// market trip (you are still at the market as far as the day goes), with its own room, tables and odds. Pure rules;
// game.js walks you about it and ui.js deals the games. Every outcome comes from the farm's seed and a count of games
// played, so loading a save never changes how a spin lands.
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';
import { ensureMarket, setOpen } from './market.js';
import { addItem, hasRoom } from './items.js';

const fail = msg => ({ ok: false, msg });
const r2 = v => Math.round(v * 100) / 100;
const dayOf = s => Math.floor(s.minutes / 1440) + 1;

// The room, in tiles: stone walls round the edge, the stairs up in the back wall, the cashier's bar, the wheel on the
// back wall with its betting rail, the basket table and the seed race table, barrels in the corners.
export const CELLAR = {
  w: 20, h: 11,   // Build 149: four tiles wider, for Rotten Egg
  stairs: { x: 3, y: 0, w: 2, h: 2 },   // off the corner, where the money panel would hide them
  arrive: { x: 4, y: 2.8 },
  bar: { x: 12, y: 2, w: 3, h: 1 },
  wheel: { x: 7, y: 0, w: 4, h: 2 }, rail: { x: 7, y: 2, w: 4, h: 1 },
  // Build 153: laid out in two rows: the basket and the race in front, the two card tables behind, a rug for the aisle
  basket: { x: 2.2, y: 4.6, w: 3, h: 2 },
  race: { x: 14.6, y: 4.6, w: 4, h: 2 },
  liar: { x: 5.4, y: 7.7, w: 3, h: 1.6 },   // Build 147: Liar's Seeds, the three regulars sat round it
  liarSeats: [{ x: 4.9, y: 8.8, dir: 'right' }, { x: 6.9, y: 7.5, dir: 'down' }, { x: 8.9, y: 8.8, dir: 'left' }],
  barrels: [{ x: 1, y: 8.6 }, { x: 18.2, y: 8.6 }, { x: 17.9, y: 3 }],
  egg: { x: 11.6, y: 7.7, w: 3, h: 1.6 },   // Build 149: Rotten Egg, its three regulars round it
  eggSeats: [{ x: 11.1, y: 8.8, dir: 'right' }, { x: 13.1, y: 7.5, dir: 'down' }, { x: 15.1, y: 8.8, dir: 'left' }],
  door: { x: 4, y: 1.5 }, foot: { x: 4, y: 3.2 },   // Build 143: the top of the stairs, and where you step off them
  // Build 143: the regulars wander between tables on routes clear of the furniture, stopping to look about
  patrons: [
    { v: 2, path: [[2.6, 7.4], [3.6, 9.3], [2.4, 9.4]] }, { v: 6, path: [[16.4, 7.4], [17.4, 9.2], [16.2, 9.4]] },
  ],
};
const SOLID = [CELLAR.bar, CELLAR.rail, CELLAR.basket, CELLAR.race, CELLAR.liar, CELLAR.egg, ...[...CELLAR.liarSeats, ...CELLAR.eggSeats].map(q => ({ x: q.x - 0.3, y: q.y - 0.35, w: 0.6, h: 0.45 })), ...CELLAR.barrels.map(b => ({ ...b, w: 1, h: 1 }))];
export function cellarWalkable(x, y) {
  if (x < 1.3 || x > CELLAR.w - 1.3 || y < 2.35 || y > CELLAR.h - 1.2) return false;
  return !SOLID.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
}

export function ensureCellar(state) {
  const m = ensureMarket(state);
  if (!m.cellar) m.cellar = { games: 0, today: { day: 0, staked: 0, won: 0 }, lifetime: { staked: 0, won: 0 } };
  if (m.cellar.today.day !== dayOf(state)) m.cellar.today = { day: dayOf(state), staked: 0, won: 0 };
  return m.cellar;
}
export const inCellar = state => !!state.market?.at && state.market.room === 'cellar';

// Down the steps and back up. Going down shuts your stall: nobody minds it while you are below.
export function goDown(state) {
  const m = ensureMarket(state); if (!m.at) return fail('You are not at the market');
  if (m.room === 'cellar') return fail('You are down here');
  if (state.carrying) return fail('Put down what you carry first');
  const shut = !!m.open; if (m.open) setOpen(state, false);
  m.room = 'cellar'; ensureCellar(state); state.player.sit = null;
  state.player.x = CELLAR.door.x; state.player.y = CELLAR.door.y; state.player.dir = 'down';   // at the top of the stairs: game.js walks you down them
  return { ok: true, msg: shut ? 'Your stall is shut while you are below' : '' };
}
export function goUp(state, at) {
  const m = ensureMarket(state); if (m.room !== 'cellar') return fail('');
  m.room = 'square'; state.player.x = at.x; state.player.y = at.y; state.player.dir = 'down';
  return { ok: true, msg: '' };
}

// Build 153: the bar's water bottle (free for now), four sips; empties go back over the bar
export function takeBottle(state) {
  if (!inCellar(state)) return fail('You are not in the cellar');
  const it = { kind: 'bottle', sips: CONFIG.bottle.sips, qty: 1 }; if (!hasRoom(state.inventory, it)) return fail('No pocket free'); addItem(state.inventory, it);
  return { ok: true, msg: '' };
}
export function returnEmpties(state) {
  let n = 0; state.inventory.slots.forEach((it, i) => { if (it?.kind === 'bottle' && !(it.sips > 0)) { state.inventory.slots[i] = null; n++; } });
  return n ? { ok: true, msg: '', n } : fail('No empty bottles on you');
}
// Money in and out of the house, for the cashier's tally
function stake(state, amount) { const c = ensureCellar(state); state.money = r2(state.money - amount); c.today.staked = r2(c.today.staked + amount); c.lifetime.staked = r2(c.lifetime.staked + amount); }
function payout(state, amount) { if (amount <= 0) return; const c = ensureCellar(state); state.money = r2(state.money + amount); c.today.won = r2(c.today.won + amount); c.lifetime.won = r2(c.lifetime.won + amount); }
const rngFor = (state, game) => { const c = ensureCellar(state); return makeRng((state.seed || 1) ^ hashString(`${game}:${c.games++}`)); };
function checkStakes(state, total, limits) {
  if (!inCellar(state)) return fail('You are not in the cellar');
  if (total < limits.min) return fail(`The least you can stake is $${limits.min}`);
  if (total > limits.max) return fail(`The table takes at most $${limits.max} a go`);
  if (state.money < total) return fail('Not enough money');
  return null;
}

// ---------- the harvest wheel ----------
// Twenty-four segments, each a kind of crop: roots the most, then gourds and grain, then fruit, two of flowers and one
// golden. Bet on a kind (several at once if you like); if the wheel stops on it you get your stake back × its payout,
// which is the fair return less the house's cut, so the wheel always wins a little in the long run.
export const WHEEL_KINDS = {
  root: { name: 'Roots', n: 7, colour: '#e8823a', dark: '#b85a1f' },
  gourd: { name: 'Gourds', n: 5, colour: '#6faa4f', dark: '#4a7f33' },
  grain: { name: 'Grain', n: 5, colour: '#e6c23a', dark: '#b8952a' },
  fruit: { name: 'Fruit', n: 4, colour: '#d84a4a', dark: '#a03030' },
  flower: { name: 'Flowers', n: 2, colour: '#a46ad0', dark: '#7a48a8' },
  golden: { name: 'Golden', n: 1, colour: '#ffe27a', dark: '#c9a227' },
};
// the order round the wheel: spread so no kind bunches up
export const WHEEL = (() => { const order = ['root', 'gourd', 'grain', 'root', 'fruit', 'gourd', 'root', 'grain', 'flower', 'root', 'gourd', 'fruit', 'root', 'grain', 'golden', 'gourd', 'root', 'fruit', 'grain', 'root', 'gourd', 'flower', 'grain', 'fruit']; return order; })();
export const wheelPays = kind => Math.floor(WHEEL.length / WHEEL_KINDS[kind].n * (1 - CONFIG.casino.wheel.edge) * 100) / 100;   // × the stake, stake included (golden: on average; it spins a jackpot)
// bets: { kind: amount }. Lands on a segment; pays every winning bet.
export function spinWheel(state, bets) {
  const C = CONFIG.casino.wheel, clean = Object.fromEntries(Object.entries(bets || {}).filter(([k, v]) => WHEEL_KINDS[k] && v > 0).map(([k, v]) => [k, r2(v)]));
  const total = r2(Object.values(clean).reduce((a, b) => a + b, 0)), bad = checkStakes(state, total, C); if (bad) return bad;
  stake(state, total);
  const r = rngFor(state, 'wheel'), seg = r.int(0, WHEEL.length - 1), kind = WHEEL[seg];
  let jackpot = null; if (kind === 'golden') { let x = r(), k = 0; while (k < C.jackpotP.length - 1 && x >= C.jackpotP[k]) { x -= C.jackpotP[k]; k++; } jackpot = C.jackpot[k]; }   // Build 145: golden spins the jackpot
  const win = clean[kind] ? r2(clean[kind] * (jackpot ?? wheelPays(kind))) : 0;
  payout(state, win);
  return { ok: true, msg: '', seg, kind, jackpot, staked: total, won: win, net: r2(win - total) };
}

// ---------- the basket (Build 139) ----------
// Press your luck. A deck of 24: produce that fills the basket (each card adds to what it is worth, × the stake) and
// six pests, two each of slug, aphid and crow. One pest of a kind you shoo off; a second of the same kind spoils the
// basket and you lose the stake. Cash out whenever you like: the basket's worth, less the house's cut. The odds of
// the next card spoiling it are always on the table: the skill is knowing when to stop.
export const BASKET_CARDS = {
  carrot: { name: 'Carrot', v: 0.09, n: 5 }, turnip: { name: 'Turnip', v: 0.09, n: 4 }, potato: { name: 'Potato', v: 0.14, n: 3 },
  tomato: { name: 'Tomato', v: 0.18, n: 3 }, pumpkin: { name: 'Pumpkin', v: 0.32, n: 2 }, golden: { name: 'Golden carrot', mult: 3, n: 1 },   // Build 145: the golden carrot triples the basket
  slug: { name: 'Slug', pest: true, n: 2 }, aphid: { name: 'Aphids', pest: true, n: 2 }, crow: { name: 'Crow', pest: true, n: 2 },
};
export const basketGame = state => ensureCellar(state).basket || null;
export function basketStart(state, amount) {
  const C = CONFIG.casino.basket, g0 = basketGame(state); if (g0 && !g0.over) return fail('Finish this basket first');
  amount = r2(amount); const bad = checkStakes(state, amount, C); if (bad) return bad;
  stake(state, amount);
  const r = rngFor(state, 'basket'), deck = Object.entries(BASKET_CARDS).flatMap(([k, c]) => Array(c.n).fill(k));
  for (let i = deck.length - 1; i > 0; i--) { const j = r.int(0, i); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  ensureCellar(state).basket = { stake: amount, deck, drawn: [], worth: 0, seen: {}, over: false, won: 0 };   // an empty basket: the first cards earn your stake back
  return { ok: true, msg: '' };
}
// what the next card holds for you: the chance it spoils the basket, and what the basket pays if you stop now
export function basketOdds(state) {
  const g = basketGame(state); if (!g || g.over) return null;
  const left = g.deck.length, spoil = g.deck.filter(k => g.seen[k]).length;
  return { left, spoil: left ? spoil / left : 0, cashNow: r2(g.stake * g.worth * (1 - CONFIG.casino.basket.edge)) };
}
export function basketDraw(state) {
  const g = basketGame(state); if (!g || g.over) return fail('Start a basket first');
  const k = g.deck.shift(), c = BASKET_CARDS[k]; g.drawn.push(k);
  if (c.pest) { if (g.seen[k]) { g.over = true; g.spoiled = k; return { ok: true, msg: '', card: k, spoiled: true }; } g.seen[k] = true; }
  else g.worth = r2(c.mult ? g.worth * c.mult : g.worth + c.v);   // Build 145: the golden card doubles the basket
  if (!g.deck.length) return { ...basketCash(state), card: k, last: true };   // the deck is out: it cashes itself
  return { ok: true, msg: '', card: k };
}
export function basketCash(state) {
  const g = basketGame(state); if (!g || g.over) return fail('Nothing to cash');
  g.over = true; g.won = r2(g.stake * g.worth * (1 - CONFIG.casino.basket.edge)); payout(state, g.won);
  return { ok: true, msg: '', won: g.won, net: r2(g.won - g.stake) };
}

// ---------- the seed race (Build 140) ----------
// Four seeds in four pots under the glass; first to ripen wins. A crop's pace comes from how fast it grows, squashed so
// a slow one still has a chance, with luck every step and now and then a spurt. The bookie posts odds from the
// growing times alone; but the air matters too: on a dry day a thirsty crop is slower and one that drinks little is
// quicker, and the other way on a damp day. Whoever reads the humidity against the runners can find a price too long.
import { WILD_BASES, WILD_NAMES } from './genetics.js';
const TRACK = 30;
export const racePace = (key, humidity, withAir = true) => {
  const b = WILD_BASES[key], base = Math.pow(6 / b.growHours, CONFIG.casino.race.squash), dry = Math.max(-1, Math.min(1, (50 - humidity) / 40));
  return base * (withAir ? 1 - CONFIG.casino.race.air * ((b.thirst ?? 0.5) - 0.45) * dry : 1);
};
function runRace(paces, r) {
  // each seed's form on the day, rolled once: some days a seed just has it
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r()), form = paces.map(() => Math.exp(CONFIG.casino.race.form * gauss()));   // luck on the day, on top of form
  const at = paces.map(() => 0), track = [];
  for (let t = 0; t < 400; t++) {
    paces.forEach((p, i) => { at[i] += p * form[i] * (0.5 + r()) * (r() < 0.04 ? 1.8 : 1); });
    track.push(at.map(v => Math.round(Math.min(TRACK, v) / TRACK * 1000) / 1000));
    const best = Math.max(...at); if (best >= TRACK) return finish(at, track);
  }
  return finish(at, track);
}
const finish = (at, track) => { const order = at.map((v, i) => i).sort((a, b) => at[b] - at[a]); return { winner: order[0], second: order[1], order, track }; };
// Build 146: a crop's form on a day: yesterday's form, a little faded, plus the day's change. Pure of the farm's seed.
export function formOf(state, key, day) {
  const C = CONFIG.casino.race, sd = Math.sqrt(1 - C.formKeep * C.formKeep); let f = 0;
  for (let d = Math.max(1, day - 30); d <= day; d++) { const r = makeRng((state.seed || 1) ^ hashString(`form:${key}:${d}`)); f = C.formKeep * f + sd * Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r()); }
  return f;
}
const formPace = (state, key, hum, day) => racePace(key, hum) * Math.exp(CONFIG.casino.race.formWeight * formOf(state, key, day));
// The races the cellar runs through the day, you there or not: four crops each, run in that day's form and air
const bgCache = new Map();
export function bgRace(state, day, slot) {
  const ck = `${state.seed}:${day}:${slot}`; if (bgCache.has(ck)) return bgCache.get(ck);
  const r = makeRng((state.seed || 1) ^ hashString(`bg:${day}:${slot}`)), keys = Object.keys(WILD_BASES), pick = [];
  while (pick.length < 4) { const k = r.pick(keys); if (!pick.includes(k)) pick.push(k); }
  const hum = 25 + r() * 50, res = runRace(pick.map(k => formPace(state, k, hum, day)), r), out = { runners: pick, order: res.order.map(i => pick[i]) };
  if (bgCache.size > 4000) bgCache.clear(); bgCache.set(ck, out); return out;
}
// a crop's last few finishes (1 = won), newest first, from the races already run
export function recentForm(state, key, n = 5) {
  const today = dayOf(state), hour = (state.minutes % 1440) / 60, H = CONFIG.casino.race.bgHours, out = [];
  for (let d = today; d >= Math.max(1, today - 12) && out.length < n; d--) for (let i = H.length - 1; i >= 0 && out.length < n; i--) {
    if (d === today && H[i] >= hour) continue;
    const b = bgRace(state, d, i), pos = b.order.indexOf(key); if (pos >= 0) out.push(pos + 1);
  }
  return out;
}
// the next race on the board: four runners and the bookie's odds
export function racePost(state) {
  const c = ensureCellar(state); if (c.race && !c.race.over && c.race.forecast) return c.race;   // (a race posted before Build 145 has no forecasts: post afresh)
  const r = rngFor(state, 'racepost'), keys = Object.keys(WILD_BASES), pick = [];
  while (pick.length < 4) { const k = r.pick(keys); if (!pick.includes(k)) pick.push(k); }
  const naive = pick.map(k => racePace(k, 50, false)), wins = [0, 0, 0, 0], pairs = {}, sim = makeRng(hashString('book' + pick.join())), N = 2000;
  const gw = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, sim()))) * Math.cos(2 * Math.PI * sim()), FW = CONFIG.casino.race.formWeight;
  for (let i = 0; i < N; i++) { const res = runRace(naive.map(p => p * Math.exp(FW * gw())), sim); wins[res.winner]++; const pk = `${res.winner}>${res.second}`; pairs[pk] = (pairs[pk] || 0) + 1; }   // Build 146: the bookie allows for form in general, not for anyone's today
  const M = CONFIG.casino.race, price = (n, cap) => Math.min(cap, Math.max(1.1, Math.floor((N / Math.max(1, n)) * (1 - M.margin) * 10) / 10));
  const odds = wins.map(w => price(w, M.maxOdds)), forecast = {};
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (a !== b) forecast[`${a}>${b}`] = price(pairs[`${a}>${b}`] || 0.5, M.maxForecast);   // Build 145: first and second, in order
  c.race = { runners: pick.map(k => ({ key: k, name: WILD_NAMES[k], growHours: WILD_BASES[k].growHours, thirst: WILD_BASES[k].thirst ?? 0.5 })), odds, forecast, over: false };
  return c.race;
}
// bets: { runnerIndex: amount }. The race runs at once (the panel plays it back); winning bets pay stake × odds.
// bets: { runnerIndex: amount } to win; fbets: { 'a>b': amount } forecasts (a first, b second)
export function raceStart(state, bets, fbets = {}) {
  const C = CONFIG.casino.race, race = racePost(state), clean = Object.fromEntries(Object.entries(bets || {}).filter(([i, v]) => race.runners[+i] && v > 0).map(([i, v]) => [+i, r2(v)]));
  if (!race.forecast) return fail('A new race is being posted');   // a race posted before Build 145
  const fc = Object.fromEntries(Object.entries(fbets || {}).filter(([k, v]) => race.forecast[k] && v > 0).map(([k, v]) => [k, r2(v)]));
  const total = r2([...Object.values(clean), ...Object.values(fc)].reduce((a, b) => a + b, 0)), bad = checkStakes(state, total, C); if (bad) return bad;
  stake(state, total);
  const hum = state.humidity ?? 45, res = runRace(race.runners.map(q => formPace(state, q.key, hum, dayOf(state))), rngFor(state, 'race')), pk = `${res.winner}>${res.second}`;   // Build 146: form and air both count; the bookie priced neither
  const won = r2((clean[res.winner] ? clean[res.winner] * race.odds[res.winner] : 0) + (fc[pk] ? fc[pk] * race.forecast[pk] : 0)); payout(state, won);
  Object.assign(race, { over: true, bets: clean, fbets: fc, winner: res.winner, second: res.second, track: res.track, won, staked: total, humidity: hum });
  return { ok: true, msg: '', winner: res.winner, second: res.second, track: res.track, won, staked: total, net: r2(won - total) };
}

// Build 143: where a regular is at a moment: walking their route at an easy pace, stopping at each spot for a few seconds
// and looking about. Pure of the clock, so it needs no saving.
export function patronAt(q, i, secs) {
  const legs = q.path.map((a, k) => { const b = q.path[(k + 1) % q.path.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, walk: d / 0.9, stay: 3 + ((i * 7 + k * 5) % 4) }; });
  const total = legs.reduce((t, l) => t + l.walk + l.stay, 0); let t = (secs + i * 5.3) % total;
  for (const [k, l] of legs.entries()) {
    if (t < l.stay) { const look = ['up', 'left', 'down', 'right'][(Math.floor(t / 1.6) + i + k) % 4]; return { x: l.a[0], y: l.a[1], dir: look, moving: false }; }
    t -= l.stay;
    if (t < l.walk) { const f = t / l.walk, dx = l.b[0] - l.a[0], dy = l.b[1] - l.a[1]; return { x: l.a[0] + dx * f, y: l.a[1] + dy * f, dir: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'), moving: true }; }
    t -= l.walk;
  }
  return { x: q.path[0][0], y: q.path[0][1], dir: 'down', moving: false };
}

// ---------- Liar's Seeds (Build 147) ----------
// You and three regulars, five seed packets each, hidden. Each packet is a kind of crop, or golden (counts as any kind).
// In turn: claim there are at least so many of a kind on the whole table, higher than the last claim (more of them, or
// as many of a later kind), or call "Liar!": all packets shown; a false claim costs the claimer a packet, a true one
// the caller. The loser starts the next round. Out of packets, out of the game; the last left takes the pot, less the
// house's fee. You play the regulars, not the house: each has a way of playing, learnt only by watching them play.
export const LIAR_KINDS = ['root', 'gourd', 'grain', 'fruit', 'flower'];
export const LIAR_BOTS = [
  // callT: below this chance they call; credit: how far they trust a claimer to hold what they claim; bluff, slip: how
  // often they claim what they don't hold, and how far off their sums run
  { id: 'maud', name: 'Old Maud', v: 1, callT: 0.5, credit: 1, bluff: 0.03, slip: 0.04, temp: 0.05, tell: 'adjusts her spectacles' },   // careful: calls a stretch, rarely lies
  { id: 'rook', name: 'Rook', v: 3, callT: 0.4, credit: 0.5, bluff: 0.3, slip: 0.06, temp: 0.14, tell: 'drums his fingers on the table' },   // the bluffer: lies often, and drums when he does
  { id: 'pip', name: 'Pip', v: 5, callT: 0.45, credit: 1, bluff: 0.12, slip: 0.12, temp: 0.1, tell: 'glances at the door' },   // in between, and his sums wander
];
const FACES = [...LIAR_KINDS, 'golden'];
export const liarGame = state => ensureCellar(state).liar || null;
const higher = (b, prev) => !prev || b.q > prev.q || (b.q === prev.q && LIAR_KINDS.indexOf(b.k) > LIAR_KINDS.indexOf(prev.k));
const own = (hand, k) => hand.filter(f => f === k || f === 'golden').length;
const binAtLeast = (n, need, p = 1 / 3) => { if (need <= 0) return 1; if (need > n) return 0; let s = 0, c = 1; for (let i = 0; i <= n; i++) { if (i > 0) c = c * (n - i + 1) / i; if (i >= need) s += c * Math.pow(p, i) * Math.pow(1 - p, n - i); } return s; };
const liarTotal = g => g.players.reduce((t, p) => t + p.n, 0);
// how likely a claim is true, seen from one hand
export const claimChance = (g, hand, b) => binAtLeast(liarTotal(g) - hand.length, b.q - own(hand, b.k));
function liarShake(state, g) {
  const r = rngFor(state, 'liar');
  for (const p of g.players) p.hand = Array.from({ length: p.n }, () => FACES[r.int(0, FACES.length - 1)]);
  g.bid = null; g.phase = 'bid'; g.reveal = null; g.round++;
  while (!g.players[g.turn].n) g.turn = (g.turn + 1) % g.players.length;
}
export function liarStart(state, amount) {
  const C = CONFIG.casino.liar, g0 = liarGame(state); if (g0 && g0.phase !== 'over') return fail('Finish this game first');
  amount = r2(amount); const bad = checkStakes(state, amount, C); if (bad) return bad;
  stake(state, amount);
  const g = { stake: amount, pot: r2(amount * 4), round: 0, turn: 0, bid: null, log: [], phase: 'bid',
    players: [{ id: 'you', name: 'You', n: C.packets }, ...LIAR_BOTS.map(b => ({ id: b.id, name: b.name, n: C.packets }))] };
  ensureCellar(state).liar = g; liarShake(state, g); g.log.push('The packets are shaken. You start.');
  return { ok: true, msg: '' };
}
const say = (g, line) => { g.log.push(line); if (g.log.length > 8) g.log.shift(); };
const nextTurn = g => { do g.turn = (g.turn + 1) % g.players.length; while (!g.players[g.turn].n); };
export const kindName = (k, q = 2) => ({ root: q === 1 ? 'root' : 'roots', gourd: q === 1 ? 'gourd' : 'gourds', grain: 'grain', fruit: 'fruit', flower: q === 1 ? 'flower' : 'flowers' }[k]);
function claim(g, who, b, tell) { g.bid = { ...b, by: who }; say(g, `${g.players[who].name}: "${b.q} ${kindName(b.k, b.q)}."${tell ? ` ${g.players[who].name} ${tell}.` : ''}`); nextTurn(g); }
function callLiar(state, g, who) {
  const b = g.bid, count = g.players.reduce((t, p) => t + own(p.hand, b.k), 0), truth = count >= b.q, loser = truth ? who : b.by;
  g.reveal = { bid: b, caller: who, count, truth, loser };
  g.players[loser].n--; g.phase = g.players[0].n === 0 || g.players.filter(p => p.n).length === 1 ? 'over' : 'reveal';
  say(g, `${g.players[who].name}: "Liar!" There ${count === 1 ? 'was' : 'were'} ${count} ${kindName(b.k, count)} (goldens count). ${truth ? 'The claim stands' : 'It was a lie'}: ${g.players[loser].name} ${loser === 0 ? 'lose' : 'loses'} a packet.`);
  if (g.phase === 'over') {
    const won = g.players[0].n > 0; g.won = won ? r2(g.pot * (1 - CONFIG.casino.liar.fee)) : 0; payout(state, g.won);
    say(g, won ? 'The regulars are out of packets. The pot is yours.' : 'You are out of packets.');
  }
  g.turn = loser;   // the loser starts the next round (if they are still in)
  return { ok: true, msg: '', reveal: g.reveal, over: g.phase === 'over' };
}
// Your turn: a claim { q, k }, or call
export function liarBid(state, q, k) {
  const g = liarGame(state); if (!g || g.phase !== 'bid' || g.turn !== 0) return fail('Not your turn');
  const b = { q: Math.round(q), k }; if (!LIAR_KINDS.includes(k) || b.q < 1 || b.q > liarTotal(g)) return fail('Not a claim');
  if (!higher(b, g.bid)) return fail('Claim higher: more of them, or as many of a later kind');
  claim(g, 0, b); return { ok: true, msg: '' };
}
export function liarCall(state) {
  const g = liarGame(state); if (!g || g.phase !== 'bid' || g.turn !== 0) return fail('Not your turn'); if (!g.bid) return fail('Nothing to call yet');
  return callLiar(state, g, 0);
}
// A regular's turn: weigh the claim against their own packets; call it, or claim higher (the likeliest for them, or a bluff)
export function liarBotStep(state) {
  const g = liarGame(state); if (!g || g.phase !== 'bid' || g.turn === 0) return fail('');
  const i = g.turn, p = g.players[i], B = LIAR_BOTS[i - 1], r = rngFor(state, 'liarbot'), total = liarTotal(g);
  if (g.bid) { const cr = g.bid.by !== i ? B.credit : 0, pr = claimChance(g, p.hand, { q: Math.max(0, g.bid.q - cr), k: g.bid.k }) + (r() - 0.5) * B.slip * 2; if (pr < B.callT || g.bid.q > total) return callLiar(state, g, i); }
  // Build 148: every claim they could make (the least on each kind, and a step or two more), weighed by how likely it is
  // from their own packets (all they know, besides what has been claimed), then picked with some variety: the careful
  // one keeps to the likeliest, the others range wider; now and then a bold jump, or (Rook mostly) a bluff
  const options = [];
  for (const k of LIAR_KINDS) { const q0 = g.bid ? (LIAR_KINDS.indexOf(k) > LIAR_KINDS.indexOf(g.bid.k) ? g.bid.q : g.bid.q + 1) : 1;
    for (let q = q0; q <= Math.min(total, q0 + 2); q++) options.push({ q, k, pr: claimChance(g, p.hand, { q, k }), jump: q - q0 }); }
  if (!options.length) return callLiar(state, g, i);
  const best = Math.max(...options.map(o => o.pr));
  if (g.bid && best < 0.25) return callLiar(state, g, i);
  const bluffing = r() < B.bluff;
  const want = o => bluffing ? (o.pr < 0.45 && o.pr > 0.08 ? 1 : 0.05)   // a bluff: a claim they can't back, but not a mad one
    : Math.exp((o.pr - best) / B.temp) * (o.jump ? (g.bid ? 0.25 : 0.6) : 1) * (o.pr >= (g.bid ? 0.3 : 0.5) ? 1 : 0.15);
  const ws = options.map(want), sum = ws.reduce((a, b) => a + b, 0); let x = r() * sum, pick = options[0];
  for (let n = 0; n < options.length; n++) { x -= ws[n]; if (x <= 0) { pick = options[n]; break; } }
  const tell = null;   // Build 149: no tells: you learn the regulars only by how they play
  claim(g, i, pick, tell); return { ok: true, msg: '', bot: i };
}
export function liarNextRound(state) { const g = liarGame(state); if (!g || g.phase !== 'reveal') return fail(''); liarShake(state, g); say(g, `Round ${g.round}. ${g.players[g.turn].name} ${g.turn === 0 ? 'start' : 'starts'}.`); return { ok: true, msg: '' }; }

// ---------- Rotten Egg (Build 149) ----------
// Four at the table, a crate in the middle and one egg box: six eggs, one rotten. Each round a fresh deal of five
// cards (pumpkins, carrots, corn, and two golden that count as anything) and a crop called. In turn you lay one to
// three cards face down, saying they are all that crop; or you call "Rotten!" on the last play. A play nobody calls is
// sold: a point a card. Caught lying: you crack an egg and the caller takes the points of that play. Called but honest:
// the caller cracks an egg. Whoever cracks the rotten egg ends the game and loses their stake; the rest share the pot
// by the crates they sold. The regulars know what you know: their own cards and what has been said.
export const EGG_CROPS = ['pumpkin', 'carrot', 'corn'];
export const EGG_BOTS = [
  { id: 'hettie', name: 'Hettie', v: 9, callT: 0.5, greed: 0.5, bluff: 0.06 },    // sells steadily, calls a stretch
  { id: 'bram', name: 'Bram', v: 0, callT: 0.42, greed: 0.85, bluff: 0.2 },        // pushes his luck: big plays, more bluffs
  { id: 'wren', name: 'Wren', v: 4, callT: 0.58, greed: 0.6, bluff: 0.1 },          // quick to call
];
export const eggGame = state => ensureCellar(state).egg || null;
const EGG_DECK = [...Array(6).fill('pumpkin'), ...Array(6).fill('carrot'), ...Array(6).fill('corn'), 'golden', 'golden'];
const matches = (c, crop) => c === crop || c === 'golden';
function eggDeal(state, g) {
  const r = rngFor(state, 'eggdeal'), d = [...EGG_DECK];
  for (let i = d.length - 1; i > 0; i--) { const j = r.int(0, i); [d[i], d[j]] = [d[j], d[i]]; }
  g.players.forEach((p, i) => { p.hand = d.slice(i * 5, i * 5 + 5); });
  g.crop = EGG_CROPS[r.int(0, 2)]; g.last = null; g.claimed = 0; g.round++; g.phase = 'play'; g.crack = null;
  while (!g.players[g.turn].hand.length) g.turn = (g.turn + 1) % 4;
}
export function eggStart(state, amount) {
  const C = CONFIG.casino.egg, g0 = eggGame(state); if (g0 && g0.phase !== 'over') return fail('Finish this game first');
  amount = r2(amount); const bad = checkStakes(state, amount, C); if (bad) return bad;
  stake(state, amount);
  const g = { stake: amount, pot: r2(amount * 4), round: 0, turn: 0, eggs: 6, log: [], players: [{ id: 'you', name: 'You', sold: 0, hand: [] }, ...EGG_BOTS.map(b => ({ id: b.id, name: b.name, sold: 0, hand: [] }))] };
  ensureCellar(state).egg = g; eggDeal(state, g); eggSay(g, `Round 1: "${cropWord(g.crop).toUpperCase()}!" You start.`);
  return { ok: true, msg: '' };
}
export const cropWord = (c, n = 2) => ({ pumpkin: n === 1 ? 'pumpkin' : 'pumpkins', carrot: n === 1 ? 'carrot' : 'carrots', corn: 'corn' }[c]);
const eggSay = (g, line) => { g.log.push(line); if (g.log.length > 8) g.log.shift(); };
const nextWithCards = (g, from) => { for (let k = 1; k <= 4; k++) { const i = (from + k) % 4; if (g.players[i].hand.length) return i; } return -1; };
// the last play stands: sold
function settleLast(g) { if (!g.last) return; g.players[g.last.by].sold += g.last.cards.length; g.claimed += g.last.cards.length; g.last = null; }
function endRound(state, g, starter) { settleLast(g); g.turn = starter; eggDeal(state, g); eggSay(g, `Round ${g.round}: "${cropWord(g.crop).toUpperCase()}!" ${g.players[g.turn].name} ${g.turn ? 'starts' : 'start'}.`); }
// lay cards (by index in the hand), claimed as the round's crop
function layCards(state, g, i, idx) {
  const p = g.players[i]; settleLast(g);
  const cards = idx.sort((a, b) => b - a).map(k => p.hand.splice(k, 1)[0]).reverse();
  g.last = { by: i, cards, lie: cards.some(c => !matches(c, g.crop)) };
  eggSay(g, `${p.name}: "${cards.length} ${cropWord(g.crop, cards.length)}."`);
  const nx = nextWithCards(g, i);
  if (nx < 0) { eggSay(g, 'Everyone is out of cards: the crate is sold.'); endRound(state, g, (i + 1) % 4); return; }
  g.turn = nx;
}
// crack an egg: one in however many are left is the rotten one
function crack(state, g, who) {
  const r = rngFor(state, 'egg'), rotten = r.int(1, g.eggs) === 1;
  g.crack = { who, rotten, of: g.eggs };
  if (!rotten) { g.eggs--; eggSay(g, `${g.players[who].name} ${who ? 'cracks' : 'crack'} an egg... a good one. ${g.eggs} left.`); return false; }
  eggSay(g, `${g.players[who].name} ${who ? 'cracks' : 'crack'} an egg... ROTTEN!`);
  const C = CONFIG.casino.egg, rest = g.players.filter((p, k) => k !== who), sold = rest.reduce((t, p) => t + p.sold, 0), share = g.pot * (1 - C.fee);
  g.players.forEach((p, k) => { p.paid = k === who ? 0 : r2(sold ? share * p.sold / sold : share / 3); });
  g.phase = 'over'; g.rotten = who; g.won = g.players[0].paid; payout(state, g.won);
  return true;
}
function callRotten(state, g, i) {
  const L = g.last, liar = L.lie, loser = liar ? L.by : i;
  eggSay(g, `${g.players[i].name}: "Rotten!" ${g.players[L.by].name}'s cards: ${L.cards.map(c => c === 'golden' ? 'golden' : cropWord(c, 1)).join(', ')}. ${liar ? 'Caught!' : 'All good.'}`);
  if (liar) g.players[i].sold += L.cards.length; else g.players[L.by].sold += L.cards.length;   // the caller takes a caught play's points; an honest one is sold anyway
  g.reveal = { by: L.by, caller: i, cards: L.cards, liar, loser }; g.last = null;
  const over = crack(state, g, loser);
  if (!over) { g.phase = 'reveal'; g.next = loser; }
  return { ok: true, msg: '', reveal: g.reveal, over };
}
export function eggPlay(state, idx) {
  const g = eggGame(state); if (!g || g.phase !== 'play' || g.turn !== 0) return fail('Not your turn');
  const h = g.players[0].hand; idx = [...new Set(idx)].filter(k => k >= 0 && k < h.length);
  if (idx.length < 1 || idx.length > 3) return fail('Lay one to three cards');
  layCards(state, g, 0, idx); return { ok: true, msg: '' };
}
export function eggCall(state) {
  const g = eggGame(state); if (!g || g.phase !== 'play' || g.turn !== 0) return fail('Not your turn'); if (!g.last) return fail('Nothing to call');
  return callRotten(state, g, 0);
}
export function eggNextRound(state) { const g = eggGame(state); if (!g || g.phase !== 'reveal') return fail(''); g.reveal = null; endRound(state, g, g.next); return { ok: true, msg: '' }; }
// how likely a play of n is honest, from one player's cards: the crop's cards (six and two golden) they can't see,
// the ones already sold as it this round, and how many the player held
const hyperAtLeast = (N, K, n, need) => { if (need <= 0) return 1; let p = 0; const C = (a, b) => { if (b < 0 || b > a) return 0; let r = 1; for (let i = 1; i <= b; i++) r = r * (a - b + i) / i; return r; }; for (let k = need; k <= Math.min(K, n); k++) p += C(K, k) * C(N - K, n - k) / C(N, n); return p; };
export function honestChance(g, viewer) {
  const L = g.last; if (!L) return 1;
  const mine = g.players[viewer].hand.filter(c => matches(c, g.crop)).length, unseen = 20 - 5 - g.claimed;   // all cards bar the viewer's starting five and those sold already
  const left = Math.max(0, 8 - mine - g.claimed), held = L.cards.length + g.players[L.by].hand.length;
  const could = hyperAtLeast(Math.max(held, unseen), Math.min(left, unseen), held, L.cards.length), prior = CONFIG.casino.egg.honestPrior;
  return prior * could / (prior * could + (1 - prior) * (1 - could * 0.5));   // most plays are honest: weigh how likely it is they could have held that many against that
}
// A regular's turn: call the last play if it looks too good (less eager the fewer eggs are left), or lay cards: the
// honest ones they hold, a few more if greedy, and a bluff when they must or fancy it
export function eggBotStep(state) {
  const g = eggGame(state); if (!g || g.phase !== 'play' || g.turn === 0) return fail('');
  const i = g.turn, B = EGG_BOTS[i - 1], p = g.players[i], r = rngFor(state, 'eggbot');
  if (g.last && g.last.by !== i) {
    const fear = Math.pow(g.eggs / 6, 0.25), pr = honestChance(g, i) + (r() - 0.5) * 0.12;   // the emptier the box, a little warier
    if (pr < B.callT * fear + (g.last.cards.length >= 3 ? 0.08 : 0)) return callRotten(state, g, i);
  }
  const good = p.hand.map((c, k) => matches(c, g.crop) ? k : -1).filter(k => k >= 0), bad = p.hand.map((c, k) => !matches(c, g.crop) ? k : -1).filter(k => k >= 0);
  const caution = 1 - (6 - g.eggs) * 0.12;   // fewer eggs, fewer chances taken
  let n = good.length ? Math.min(3, good.length, r() < B.greed * caution ? 3 : r() < 0.6 ? 2 : 1) : 0;
  const pick = good.slice(0, n);
  const lieMore = !good.length || (bad.length && r() < B.bluff * caution && pick.length < 3);
  if (lieMore) { const extra = Math.max(1, Math.min(3 - pick.length, bad.length, r() < B.greed ? 2 : 1)); pick.push(...bad.slice(0, extra)); }
  if (!pick.length) pick.push(0);
  layCards(state, g, i, pick); return { ok: true, msg: '' };
}

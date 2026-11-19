// The Root Cellar (Build 138): the casino under the market. Down the steps at the side of the square, it is part of a
// market trip (you are still at the market as far as the day goes), with its own room, tables and odds. Pure rules;
// game.js walks you about it and ui.js deals the games. Every outcome comes from the farm's seed and a count of games
// played, so loading a save never changes how a spin lands.
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';
import { ensureMarket, setOpen } from './market.js';
import { addItem, hasRoom } from './items.js';
import { salePrice } from './economy.js';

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
  barrels: [{ x: 1, y: 8.6 }, { x: 18.2, y: 8.6 }, { x: 17.9, y: 3 }],
  egg: { x: 8.5, y: 7.7, w: 3, h: 1.6 },   // Build 149: Rotten Egg, its three regulars round it (Build 155: the middle of the back row)
  eggSeats: [{ x: 8.0, y: 8.8, dir: 'right' }, { x: 10.0, y: 7.5, dir: 'down' }, { x: 12.0, y: 8.8, dir: 'left' }],
  door: { x: 4, y: 1.5 }, foot: { x: 4, y: 3.2 },   // Build 143: the top of the stairs, and where you step off them
  // Build 143: the regulars wander between tables on routes clear of the furniture, stopping to look about
  patrons: [
    { v: 2, path: [[2.6, 7.4], [3.6, 9.3], [2.4, 9.4]] }, { v: 6, path: [[16.4, 7.4], [17.4, 9.2], [16.2, 9.4]] },
  ],
};
const SOLID = [CELLAR.bar, CELLAR.rail, CELLAR.basket, CELLAR.race, CELLAR.egg, ...CELLAR.eggSeats.map(q => ({ x: q.x - 0.3, y: q.y - 0.35, w: 0.6, h: 0.45 })), ...CELLAR.barrels.map(b => ({ ...b, w: 1, h: 1 }))];
export function cellarWalkable(x, y) {
  if (x < 1.3 || x > CELLAR.w - 1.3 || y < 2.35 || y > CELLAR.h - 1.2) return false;
  return !SOLID.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
}

export function ensureCellar(state) {
  const m = ensureMarket(state);
  if (!m.cellar) m.cellar = { games: 0, today: { day: 0, staked: 0, won: 0 }, lifetime: { staked: 0, won: 0 } };
  if (m.cellar.today.day !== dayOf(state)) m.cellar.today = { day: dayOf(state), staked: 0, won: 0 };
  if (m.cellar.liar) delete m.cellar.liar;   // Build 155: Liar's Seeds is gone (a game left open in a save is dropped)
  return m.cellar;
}
export const inCellar = state => !!state.market?.at && (state.market.room === 'cellar' || state.market.room === 'vault');   // Build 203: below the market, either room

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
  const c = ensureCellar(state), down = c.today.staked - c.today.won;   // Build 164: your own limit for the day
  if (c.limit && down + total > c.limit) return fail(`That would put you past your limit: down ${formatLimit(Math.max(0, down))} of ${formatLimit(c.limit)} today. The bar can change it.`);
  return null;
}
const formatLimit = v => '$' + (Math.round(v * 100) / 100).toFixed(v % 1 ? 2 : 0);
// Build 164: a daily loss limit (0 = none): the tables won't take a stake that could put you further down than this today
export const LIMITS = [0, 50, 100, 250, 500, 1000, 2500];
export function setLimit(state, v) { const c = ensureCellar(state); c.limit = LIMITS.includes(v) ? v : 0; return { ok: true, msg: '' }; }
// Build 164: the farm, while you're below: what needs you up there (beds drying with crops in them, ripe crops waiting)
export function farmNeeds(state) {
  const w = state.world; let dry = 0, ripe = 0;
  for (const t of w.tiles) { if (!t.crop || t.crop.dead) continue; if (t.crop.growth >= 100) ripe++; else if ((t.moisture || 0) < CONFIG.soil.growMin) dry++; }
  return { dry, ripe };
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
// Build 185: after cashing out, the cards that were coming: up to the one that would have spoiled it, or the deck's end
export function basketNext(state) {
  const g = basketGame(state); if (!g || !g.over || g.spoiled || !g.deck.length) return null;
  const seen = { ...g.seen }, cards = []; let worth = g.worth, best = g.worth;
  for (const k of g.deck) { const c = BASKET_CARDS[k];
    if (c.pest && seen[k]) { cards.push({ k, worth, spoils: true }); break; }
    if (c.pest) seen[k] = true; else worth = r2(c.mult ? worth * c.mult : worth + c.v);
    best = Math.max(best, worth); cards.push({ k, worth }); }
  const pay = w => r2(g.stake * w * (1 - CONFIG.casino.basket.edge));
  return { cards, spoils: !!cards.at(-1)?.spoils, best, bestPay: pay(best) };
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
  // Build 163: the bookie allows for the air in general too (any humidity a day might bring), not today's: otherwise the
  // upsets the air causes fall on the favourites and they're priced far too short
  for (let i = 0; i < N; i++) { const hum = 20 + sim() * 60, res = runRace(pick.map((k, j) => racePace(k, hum) * Math.exp(FW * gw())), sim); wins[res.winner]++; const pk = `${res.winner}>${res.second}`; pairs[pk] = (pairs[pk] || 0) + 1; }   // Build 146: the bookie allows for form in general, not for anyone's today
  const M = CONFIG.casino.race, price = (n, cap) => Math.min(cap, Math.max(1.1, Math.round((N / Math.max(1, n)) * (1 - M.margin) * 10) / 10));   // Build 163: to the nearest tenth (rounding down bit hardest on the favourites)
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

// ---------- Rotten Egg (Build 149) ----------
// Four at the table, a crate in the middle and one egg box: six eggs, one rotten. Each round a fresh deal of five
// cards (pumpkins, carrots, corn, and two golden that count as anything) and a crop called. In turn you lay one to
// three cards face down, saying they are all that crop; or you call "Rotten!" on the last play. A play nobody calls is
// sold: a point a card. Caught lying: you crack an egg and the caller takes the points of that play. Called but honest:
// the caller cracks an egg. Whoever cracks the rotten egg ends the game and loses their stake; the rest share the pot
// by the crates they sold. The regulars know what you know: their own cards and what has been said.
export const EGG_CROPS = ['pumpkin', 'carrot', 'corn'];
export const EGG_BOTS = [
  // Build 161: beatable: their sums wander (noise), each their own way, so someone who counts and watches does better
  { id: 'hettie', name: 'Hettie', v: 9, callT: 0.5, greed: 0.5, bluff: 0.06, noise: 0.4 },    // sells steadily, hardly bluffs, calls a stretch
  { id: 'bram', name: 'Bram', v: 0, callT: 0.42, greed: 0.85, bluff: 0.2, noise: 0.6 },       // pushes his luck: big plays, more bluffs, rash calls
  { id: 'wren', name: 'Wren', v: 4, callT: 0.58, greed: 0.6, bluff: 0.1, noise: 0.5 },         // quick to call
];
export const eggGame = state => ensureCellar(state).egg || null;
const EGG_DECK = [...Array(6).fill('pumpkin'), ...Array(6).fill('carrot'), ...Array(6).fill('corn'), 'golden', 'golden'];
const matches = (c, crop) => c === crop || c === 'golden';
function eggDeal(state, g) {
  const r = rngFor(state, 'eggdeal'), d = [...EGG_DECK];
  for (let i = d.length - 1; i > 0; i--) { const j = r.int(0, i); [d[i], d[j]] = [d[j], d[i]]; }
  g.players.forEach((p, i) => { p.hand = d.slice(i * 5, i * 5 + 5); });
  g.crop = EGG_CROPS[r.int(0, 2)]; g.last = null; g.claimed = 0; g.round++; g.phase = 'play'; g.crack = null;
  g.players.forEach(p => { p.said = null; p.claimed = 0; p.real = 0; }); g.event = null;   // (Build 158: claimed: what each has had sold as the crop this round; real: how many of their own were truly it)   // Build 156: what each said this round, and the latest happening, for the table
  while (!g.players[g.turn].hand.length) g.turn = (g.turn + 1) % 4;
}
export function eggStart(state, amount) {
  const C = CONFIG.casino.egg, g0 = eggGame(state); if (g0 && g0.phase !== 'over') return fail('Finish this game first');
  amount = r2(amount); const bad = checkStakes(state, amount, C); if (bad) return bad;
  stake(state, amount);
  const g = { stake: amount, pot: r2(amount * 4), round: 0, turn: 0, eggs: 6, log: [], players: [{ id: 'you', name: 'You', sold: 0, hand: [] }, ...EGG_BOTS.map(b => ({ id: b.id, name: b.name, sold: 0, hand: [] }))] };
  // Build 158: who starts is drawn for the first round, then goes round the table: nobody always goes first, or last
  g.starter = rngFor(state, 'eggstart').int(0, 3); g.turn = g.starter;
  ensureCellar(state).egg = g; eggDeal(state, g); eggSay(g, `Round 1: "${cropWord(g.crop).toUpperCase()}!" ${g.starter ? g.players[g.starter].name + ' starts' : 'You start'}.`);
  return { ok: true, msg: '' };
}
export const cropWord = (c, n = 2) => ({ pumpkin: n === 1 ? 'pumpkin' : 'pumpkins', carrot: n === 1 ? 'carrot' : 'carrots', corn: 'corn' }[c]);
const eggSay = (g, line) => { g.log.push(line); if (g.log.length > 8) g.log.shift(); };
const nextWithCards = (g, from) => { for (let k = 1; k <= 4; k++) { const i = (from + k) % 4; if (g.players[i].hand.length) return i; } return -1; };
// the last play stands: sold
function settleLast(g) { if (!g.last) return; const P = g.players[g.last.by]; P.sold += g.last.cards.length; P.claimed = (P.claimed || 0) + g.last.cards.length; g.claimed += g.last.cards.length; g.last = null; }
function endRound(state, g, starter) { settleLast(g); g.turn = starter; eggDeal(state, g); eggSay(g, `Round ${g.round}: "${cropWord(g.crop).toUpperCase()}!" ${g.players[g.turn].name} ${g.turn ? 'starts' : 'start'}.`); }
// lay cards (by index in the hand), claimed as the round's crop
function layCards(state, g, i, idx) {
  const p = g.players[i]; settleLast(g);
  const cards = idx.sort((a, b) => b - a).map(k => p.hand.splice(k, 1)[0]).reverse();
  g.last = { by: i, cards, lie: cards.some(c => !matches(c, g.crop)) }; p.real = (p.real || 0) + cards.filter(c => matches(c, g.crop)).length;
  eggSay(g, `${p.name}: "${cards.length} ${cropWord(g.crop, cards.length)}."`);
  p.said = `"${cards.length} ${cropWord(g.crop, cards.length)}"`; g.event = { kind: 'lay', by: i, n: cards.length, text: `${p.name} ${i ? 'lays' : 'lay'} ${cards.length} card${cards.length === 1 ? '' : 's'}: "${cards.length} ${cropWord(g.crop, cards.length)}"` };
  const nx = nextWithCards(g, i);
  if (nx < 0) { eggSay(g, 'Everyone is out of cards: the crate is sold.'); g.starter = ((g.starter ?? i) + 1) % 4; endRound(state, g, g.starter); return; }   // the next seat starts, as after a call
  g.turn = nx;
}
// crack an egg: one in however many are left is the rotten one
function crack(state, g, who) {
  const r = rngFor(state, 'egg'), rotten = r.int(1, g.eggs) === 1;
  g.crack = { who, rotten, of: g.eggs };
  if (!rotten) { g.eggs--; eggSay(g, `${g.players[who].name} ${who ? 'cracks' : 'crack'} an egg... a good one. ${g.eggs} left.`); return false; }
  eggSay(g, `${g.players[who].name} ${who ? 'cracks' : 'crack'} an egg... ROTTEN!`);
  // The pot (all four stakes, less the house's fee) is shared among the three left by the crates they sold: sell more,
  // get more; sell fewer than the others and you can get back less than you staked. (Build 159 tried "keep your stake";
  // Build 160 put this back.)
  const C = CONFIG.casino.egg, rest = g.players.filter((p, k) => k !== who), sold = rest.reduce((t, p) => t + p.sold, 0), share = g.pot * (1 - C.fee);
  g.players.forEach((p, k) => { p.paid = k === who ? 0 : r2(sold ? share * p.sold / sold : share / 3); p.share = p.paid; });
  g.phase = 'over'; g.rotten = who; g.won = g.players[0].paid; payout(state, g.won);
  return true;
}
function callRotten(state, g, i) {
  const L = g.last, liar = L.lie, loser = liar ? L.by : i;
  g.players[i].said = 'ROTTEN!'; g.event = { kind: 'call', by: i, on: L.by, text: `${g.players[i].name} ${i ? 'calls' : 'call'} ROTTEN! on ${L.by ? g.players[L.by].name : 'you'}` };
  eggSay(g, `${g.players[i].name}: "Rotten!" ${g.players[L.by].name}'s cards: ${L.cards.map(c => c === 'golden' ? 'golden' : cropWord(c, 1)).join(', ')}. ${liar ? 'Caught!' : 'All good.'}`);
  if (liar) g.players[i].sold += L.cards.length; else g.players[L.by].sold += L.cards.length;   // the caller takes a caught play's points; an honest one is sold anyway
  g.reveal = { by: L.by, caller: i, cards: L.cards, liar, loser }; g.last = null;
  const over = crack(state, g, loser);
  if (!over) { g.phase = 'reveal'; g.starter = ((g.starter ?? loser) + 1) % 4; g.next = g.starter; }   // the next round starts one seat round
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
// Build 158: judged per player, trusting nobody else's claims. Could this player hold all they have claimed as the crop
// this round, from the cards the viewer can't see? And when everyone else's claims add up to more than there can be,
// someone has lied: the suspicion is shared out by how much each has claimed, not pinned on whoever went last.
export function honestChance(g, viewer) {
  const L = g.last; if (!L) return 1;
  const V = g.players[viewer], mine = V.hand.filter(c => matches(c, g.crop)).length + (V.real || 0), K = Math.max(0, 8 - mine);   // the crop's cards the viewer can't account for
  const C = g.players[L.by], total = (C.claimed || 0) + L.cards.length;
  const could = hyperAtLeast(15, Math.min(K, 15), 5, total), prior = CONFIG.casino.egg.honestPrior;
  let p = prior * could / (prior * could + (1 - prior) * (1 - could * 0.5));
  const others = g.players.reduce((t, q, k) => t + (k === viewer ? 0 : (q.claimed || 0)), 0) + L.cards.length, excess = others - K;
  if (excess > 0) p *= Math.max(0.05, 1 - excess / others);
  return p;
}
// A regular's turn: call the last play if it looks too good (less eager the fewer eggs are left), or lay cards: the
// honest ones they hold, a few more if greedy, and a bluff when they must or fancy it
export function eggBotStep(state) {
  const g = eggGame(state); if (!g || g.phase !== 'play' || g.turn === 0) return fail('');
  const i = g.turn, B = EGG_BOTS[i - 1], p = g.players[i], r = rngFor(state, 'eggbot');
  if (g.last && g.last.by !== i) {
    const fear = Math.pow(g.eggs / 6, 0.25), pr = honestChance(g, i) + (r() - 0.5) * (B.noise ?? 0.12);   // Build 161: how far their sums wander   // the emptier the box, a little warier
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

// ---------- The Vault (Build 203) ----------
// A strong-room behind the iron door in the cellar's back wall, open once the farm has sold $100K in its life. Its
// game is the Clock, the flower market's falling-price auction: a lot of three crates, four crops in each, two of each
// crate face up (chosen at random, so they are a fair sample) and the rest face down. The price starts high and falls;
// the first to stop it buys the lot at that price. Three regulars bid against you. The house then buys every crop at
// full price, so the lot's worth less what you paid is what you make. Build 204: the regulars judge each lot fairly
// from what is face up, each a little off in their own way, drawn fresh every lot: no rule to learn.
export const VAULT = {
  w: 14, h: 10,
  door: { x: 3.5, y: 1.5 }, foot: { x: 3.5, y: 3.2 },   // the iron door back to the cellar, in the back wall
  clock: { x: 5.5, y: 0, w: 3, h: 2 },                   // the auction clock on the back wall
  lot: { x: 5, y: 3.3, w: 4, h: 1.2 },                  // the table the crates stand on
  desks: [{ x: 3, y: 6.6 }, { x: 7, y: 6.6 }, { x: 11, y: 6.6 }],   // the regulars at their bidding desks, facing the clock
  lamps: [1.2, 4.85, 9.1, 12.3],
};
const VSOLID = [VAULT.lot, ...VAULT.desks.map(d => ({ x: d.x - 0.7, y: d.y - 0.4, w: 1.4, h: 0.9 }))];
export function vaultWalkable(x, y) {
  if (x < 1.3 || x > VAULT.w - 1.3 || y < 2.35 || y > VAULT.h - 1.2) return false;
  return !VSOLID.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
}
export const inVault = state => !!state.market?.at && state.market.room === 'vault';
export const vaultOpen = state => (state.lifetime || 0) >= CONFIG.casino.vault.unlock;
// The cellar's iron door: through to the Vault, and back
export const CELLAR_VAULT_DOOR = { x: 5, y: 0, w: 2, h: 2, at: { x: 6, y: 1.5 }, out: { x: 6, y: 3.2 } };   // between the stairs and the wheel, clear of the HUD's corners
export function goVault(state) {
  const m = ensureMarket(state); if (m.room !== 'cellar') return fail('');
  if (!vaultOpen(state)) return fail(`The Vault opens to farms that have sold $${(CONFIG.casino.vault.unlock / 1000).toFixed(0)}K in their life. Yours: $${((state.lifetime || 0) / 1000).toFixed(1)}K.`);
  m.room = 'vault'; ensureCellar(state); state.player.sit = null; state.player.x = VAULT.door.x; state.player.y = VAULT.door.y; state.player.dir = 'down';
  return { ok: true, msg: '' };
}
export function leaveVault(state) {
  const m = ensureMarket(state); if (m.room !== 'vault') return fail('');
  m.room = 'cellar'; state.player.x = CELLAR_VAULT_DOOR.at.x; state.player.y = CELLAR_VAULT_DOOR.at.y; state.player.dir = 'down';
  return { ok: true, msg: '' };
}

// The regulars at the desks
export const CLOCK_BOTS = [{ name: 'Ottilie', v: 3 }, { name: 'Barnaby', v: 5 }, { name: 'Ruth', v: 1 }];
// A fair guess at a lot from what is face up: what shows, and for each crop face down, the face-up crops' average
// (the golden and spoiled set aside), allowing for the odds of a golden or spoiled one among them
export function lotGuess(state, lot) {
  const K = CONFIG.casino.vault.clock, up = lot.crates.flat().filter(sl => sl.shown), plain = up.filter(sl => !sl.gold && !sl.off), down = lot.crates.flat().length - up.length;
  const shown = lotShown(state, lot), prior = (lot.size || 0) / (K.crates * K.per) / (1 - K.off - K.gold + K.gold * K.goldX);   // what a plain crop in a lot this size is worth, on average
  const seen = plain.reduce((a, sl) => a + slotWorth(state, sl), 0), each = prior ? (seen + K.trust * prior) / (plain.length + K.trust) : plain.length ? seen / plain.length : shown / Math.max(1, up.length);   // Build 205: what the face-up crops say, tempered by the lot's size
  return r2(shown + down * each * (1 - K.off - K.gold + K.gold * K.goldX));
}
export const CLOCK_FARMS = ['Hill Farm', 'Fen End', 'Low Barn', 'Brook Farm', 'Orchard Row', 'Millstone', 'Crow Hollow', 'Long Acre'];
const FAMILY_WORD = { root: 'roots', bush: 'bush crops', vine: 'vines', grain: 'grain', flower: 'flowers', gourd: 'gourds' };
export const clockFamilyWord = f => FAMILY_WORD[f] || f;
export const clockGame = state => ensureCellar(state).clock || null;
// what a crop in a lot is worth to the house: full price, gold many times over, a spoiled one nothing
export const slotWorth = (state, sl) => sl.off ? 0 : r2(salePrice(state, { species: sl.species, q: sl.q || 0 }) * sl.qty * (sl.gold ? CONFIG.casino.vault.clock.goldX : 1));
export const lotShown = (state, lot) => r2(lot.crates.flat().filter(sl => sl.shown).reduce((a, sl) => a + slotWorth(state, sl), 0));
export const lotWorth = (state, lot) => r2(lot.crates.flat().reduce((a, sl) => a + slotWorth(state, sl), 0));
const roundPrice = v => v >= 1000 ? Math.round(v / 25) * 25 : Math.round(v / 5) * 5;
// The price at a point on the clock, f from 0 (it starts) to 1 (the floor)
export const clockPrice = (lot, f) => roundPrice(lot.start - (lot.start - lot.floor) * Math.max(0, Math.min(1, f)));
// The regular who stops it first, if anyone does before the floor
export function clockTaker(lot) {
  let best = -1; lot.bots.forEach((b, i) => { if (b.stop >= lot.floor && (best < 0 || b.stop > lot.bots[best].stop)) best = i; });
  return best < 0 ? null : { i: best, price: roundPrice(lot.bots[best].stop) };
}
// The lot on the table: a new one when the last is done
// Build 205: the lot size you pick (one of K.sizes) is about what the next lot is worth
export const clockSize = state => { const c = ensureCellar(state), K = CONFIG.casino.vault.clock; return K.sizes.includes(c.clockSize) ? c.clockSize : K.sizes[2]; };
export function setClockSize(state, v) { const K = CONFIG.casino.vault.clock; if (!K.sizes.includes(v)) return fail(''); ensureCellar(state).clockSize = v; return { ok: true, msg: '' }; }
export function clockPost(state) {
  const c = ensureCellar(state); if (c.clock && c.clock.phase === 'up') return c.clock;
  const K = CONFIG.casino.vault.clock, r = rngFor(state, 'clock'), size = clockSize(state);
  const fams = [...new Set(Object.values(state.species).filter(sp => !sp.sterile && sp.value > 0).map(sp => sp.genome.family))];
  const want = fams.length <= 2 ? fams : (() => { const a = r.pick(fams); let b = r.pick(fams); while (b === a) b = r.pick(fams); return [a, b]; })();
  let pool = Object.values(state.species).filter(sp => !sp.sterile && sp.value > 0 && want.includes(sp.genome.family) && state.discovered.includes(sp.id));
  if (pool.length < 2) pool = Object.values(state.species).filter(sp => !sp.sterile && sp.value > 0);
  const target = size * Math.exp(K.spread * r.gauss()), slot = target / (K.crates * K.per), price = sp => salePrice(state, { species: sp.id });
  { const fits = pool.filter(sp => price(sp) <= slot * 1.5); pool = fits.length >= 2 ? fits : [...pool].sort((a, b) => price(a) - price(b)).slice(0, 2); }   // a small lot holds the cheaper crops
  const mean = pool.reduce((a, sp) => a + price(sp), 0) / pool.length;
  const stars = 1 + (0.2 * 1 + 0.07 * 2 + 0.03 * 3) * CONFIG.fertiliser.qualityStarValue, spread = Math.exp(0.4 * 0.4 / 2);   // the average lift from starred crops, and from the spread of how many
  const base = target / (K.crates * K.per) / mean / stars / spread / (1 - K.off - K.gold + K.gold * K.goldX);   // Build 205: so a lot is worth about its size on average
  const crates = [];
  for (let k = 0; k < K.crates; k++) {
    const show = new Set(); while (show.size < K.shown) show.add(r.int(0, K.per - 1));   // which of the four lie face up: any of them
    crates.push(Array.from({ length: K.per }, (_, i) => {
      const sp = r.pick(pool), x = r(), q = x < 0.03 ? 3 : x < 0.1 ? 2 : x < 0.3 ? 1 : 0;
      const sl = { species: sp.id, q, qty: Math.max(1, Math.round(base * Math.exp(0.4 * r.gauss()))), shown: show.has(i) };
      const y = r(); if (y < K.gold) sl.gold = true; else if (y < K.gold + K.off) sl.off = true;
      return sl;
    }));
  }
  const lot = { n: (c.clockLots = (c.clockLots || 0) + 1), farm: r.pick(CLOCK_FARMS), families: want, crates, phase: 'up', size };
  const guess = Math.max(50, lotGuess(state, lot));
  lot.start = roundPrice(guess * K.start); lot.floor = roundPrice(guess * K.floor);
  lot.bots = CLOCK_BOTS.map(() => ({ stop: r2(guess * Math.exp(K.mood + K.wobble * r.gauss())) }));   // where each would stop it, this lot only
  c.clock = lot; return lot;
}
// You stop the clock at this price: the lot is yours if no regular stopped it first
export function clockBuy(state, price) {
  const lot = clockGame(state); if (!lot || lot.phase !== 'up') return fail('No lot on the table');
  const K = CONFIG.casino.vault.clock, tk = clockTaker(lot);
  price = roundPrice(price);
  if (price > lot.start || price < lot.floor) return fail('The clock is not there');
  if (tk && price < tk.price) return fail(`${CLOCK_BOTS[tk.i].name} stopped it first`);
  if (price > K.max) return fail(`The Vault takes at most $${K.max.toLocaleString('en-US')} a lot`);
  const fee = r2(price * K.fee), bad = checkStakes(state, price + fee, { min: K.min, max: K.max * (1 + K.fee) + 1 }); if (bad) return bad;
  stake(state, r2(price + fee));
  const worth = lotWorth(state, lot); payout(state, worth);
  Object.assign(lot, { phase: 'done', winner: 'you', price, fee, worth }); c_last(state, lot);
  return { ok: true, msg: '', price, fee, worth, net: r2(worth - price - fee) };
}
// The clock ran on: the regular who stopped it has the lot (or nobody, at the floor); it is turned out all the same
export function clockPass(state) {
  const lot = clockGame(state); if (!lot || lot.phase !== 'up') return fail('No lot on the table');
  const tk = clockTaker(lot); Object.assign(lot, { phase: 'done', winner: tk ? tk.i : null, price: tk ? tk.price : null, worth: lotWorth(state, lot) }); c_last(state, lot);
  return { ok: true, msg: '', winner: tk?.i ?? null, price: tk?.price ?? null, worth: lot.worth };
}
function c_last(state, lot) { const c = ensureCellar(state); (c.clockLog = c.clockLog || []).unshift({ n: lot.n, winner: lot.winner, price: lot.price, worth: lot.worth }); c.clockLog.length = Math.min(c.clockLog.length, 6); }
export function clockNext(state) { const c = ensureCellar(state); if (c.clock?.phase === 'up') return fail('This lot is still up'); c.clock = null; clockPost(state); return { ok: true, msg: '' }; }
// Build 203: which room you're in below, and where you can walk in it
export const roomOf = state => inVault(state) ? VAULT : CELLAR;
export const walkableHere = state => inVault(state) ? vaultWalkable : cellarWalkable;

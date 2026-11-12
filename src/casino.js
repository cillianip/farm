// The Root Cellar (Build 138): the casino under the market. Down the steps at the side of the square, it is part of a
// market trip (you are still at the market as far as the day goes), with its own room, tables and odds. Pure rules;
// game.js walks you about it and ui.js deals the games. Every outcome comes from the farm's seed and a count of games
// played, so loading a save never changes how a spin lands.
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';
import { ensureMarket, setOpen } from './market.js';

const fail = msg => ({ ok: false, msg });
const r2 = v => Math.round(v * 100) / 100;
const dayOf = s => Math.floor(s.minutes / 1440) + 1;

// The room, in tiles: stone walls round the edge, the stairs up in the back wall, the cashier's bar, the wheel on the
// back wall with its betting rail, the basket table and the seed race table, barrels in the corners.
export const CELLAR = {
  w: 16, h: 11,
  stairs: { x: 3, y: 0, w: 2, h: 2 },   // off the corner, where the money panel would hide them
  arrive: { x: 4, y: 2.8 },
  bar: { x: 12, y: 2, w: 3, h: 1 },
  wheel: { x: 7, y: 0, w: 4, h: 2 }, rail: { x: 7, y: 2, w: 4, h: 1 },
  basket: { x: 3, y: 6, w: 3, h: 2 },
  race: { x: 10, y: 6, w: 4, h: 2 },
  barrels: [{ x: 1, y: 8 }, { x: 14, y: 8 }, { x: 14, y: 3 }],
  patrons: [{ x: 4.5, y: 8.6, v: 1, dir: 'up' }, { x: 11.2, y: 8.6, v: 3, dir: 'up' }, { x: 9.6, y: 3.7, v: 4, dir: 'up' }, { x: 13.4, y: 3.5, v: 2, dir: 'up' }],
};
const SOLID = [CELLAR.bar, CELLAR.rail, CELLAR.basket, CELLAR.race, ...CELLAR.barrels.map(b => ({ ...b, w: 1, h: 1 }))];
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
  state.player.x = CELLAR.arrive.x; state.player.y = CELLAR.arrive.y; state.player.dir = 'down';
  return { ok: true, msg: shut ? 'Your stall is shut while you are below' : '' };
}
export function goUp(state, at) {
  const m = ensureMarket(state); if (m.room !== 'cellar') return fail('');
  m.room = 'square'; state.player.x = at.x; state.player.y = at.y; state.player.dir = 'down';
  return { ok: true, msg: '' };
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
export const wheelPays = kind => Math.floor(WHEEL.length / WHEEL_KINDS[kind].n * (1 - CONFIG.casino.wheel.edge) * 100) / 100;   // × the stake, stake included
// bets: { kind: amount }. Lands on a segment; pays every winning bet.
export function spinWheel(state, bets) {
  const C = CONFIG.casino.wheel, clean = Object.fromEntries(Object.entries(bets || {}).filter(([k, v]) => WHEEL_KINDS[k] && v > 0).map(([k, v]) => [k, r2(v)]));
  const total = r2(Object.values(clean).reduce((a, b) => a + b, 0)), bad = checkStakes(state, total, C); if (bad) return bad;
  stake(state, total);
  const r = rngFor(state, 'wheel'), seg = r.int(0, WHEEL.length - 1), kind = WHEEL[seg], win = clean[kind] ? r2(clean[kind] * wheelPays(kind)) : 0;
  payout(state, win);
  return { ok: true, msg: '', seg, kind, staked: total, won: win, net: r2(win - total) };
}

// ---------- the basket (Build 139) ----------
// Press your luck. A deck of 24: produce that fills the basket (each card adds to what it is worth, × the stake) and
// six pests, two each of slug, aphid and crow. One pest of a kind you shoo off; a second of the same kind spoils the
// basket and you lose the stake. Cash out whenever you like: the basket's worth, less the house's cut. The odds of
// the next card spoiling it are always on the table: the skill is knowing when to stop.
export const BASKET_CARDS = {
  carrot: { name: 'Carrot', v: 0.1, n: 5 }, turnip: { name: 'Turnip', v: 0.1, n: 4 }, potato: { name: 'Potato', v: 0.15, n: 3 },
  tomato: { name: 'Tomato', v: 0.2, n: 3 }, pumpkin: { name: 'Pumpkin', v: 0.35, n: 2 }, golden: { name: 'Golden carrot', v: 1, n: 1 },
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
  else g.worth = r2(g.worth + c.v);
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
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r()), form = paces.map(() => Math.exp(CONFIG.casino.race.form * gauss()));
  const at = paces.map(() => 0), track = [];
  for (let t = 0; t < 400; t++) {
    paces.forEach((p, i) => { at[i] += p * form[i] * (0.5 + r()) * (r() < 0.04 ? 1.8 : 1); });
    track.push(at.map(v => Math.round(Math.min(TRACK, v) / TRACK * 1000) / 1000));
    const best = Math.max(...at); if (best >= TRACK) return { winner: at.indexOf(best), track };
  }
  return { winner: at.indexOf(Math.max(...at)), track };
}
// the next race on the board: four runners and the bookie's odds
export function racePost(state) {
  const c = ensureCellar(state); if (c.race && !c.race.over) return c.race;
  const r = rngFor(state, 'racepost'), keys = Object.keys(WILD_BASES), pick = [];
  while (pick.length < 4) { const k = r.pick(keys); if (!pick.includes(k)) pick.push(k); }
  const naive = pick.map(k => racePace(k, 50, false)), wins = [0, 0, 0, 0], sim = makeRng(hashString('book' + pick.join()));
  for (let i = 0; i < 800; i++) wins[runRace(naive, sim).winner]++;
  const M = CONFIG.casino.race, odds = wins.map(w => Math.min(M.maxOdds, Math.max(1.1, Math.floor((800 / Math.max(1, w)) * (1 - M.margin) * 10) / 10)));
  c.race = { runners: pick.map(k => ({ key: k, name: WILD_NAMES[k], growHours: WILD_BASES[k].growHours, thirst: WILD_BASES[k].thirst ?? 0.5 })), odds, over: false };
  return c.race;
}
// bets: { runnerIndex: amount }. The race runs at once (the panel plays it back); winning bets pay stake × odds.
export function raceStart(state, bets) {
  const C = CONFIG.casino.race, race = racePost(state), clean = Object.fromEntries(Object.entries(bets || {}).filter(([i, v]) => race.runners[+i] && v > 0).map(([i, v]) => [+i, r2(v)]));
  const total = r2(Object.values(clean).reduce((a, b) => a + b, 0)), bad = checkStakes(state, total, C); if (bad) return bad;
  stake(state, total);
  const hum = state.humidity ?? 45, res = runRace(race.runners.map(q => racePace(q.key, hum)), rngFor(state, 'race'));
  const won = clean[res.winner] ? r2(clean[res.winner] * race.odds[res.winner]) : 0; payout(state, won);
  Object.assign(race, { over: true, bets: clean, winner: res.winner, track: res.track, won, staked: total, humidity: hum });
  return { ok: true, msg: '', winner: res.winner, track: res.track, won, staked: total, net: r2(won - total) };
}

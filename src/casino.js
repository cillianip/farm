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
  roots: { x: 14.6, y: 4.6, w: 4, h: 2 },   // Build 549: Root war, on the seed race's table
  barrels: [{ x: 1, y: 8.6 }, { x: 18.2, y: 8.6 }, { x: 17.9, y: 3 }],
  egg: { x: 8.5, y: 7.7, w: 3, h: 1.6 },   // Build 149: Rotten Egg, its three regulars round it (Build 155: the middle of the back row)
  eggSeats: [{ x: 8.0, y: 8.8, dir: 'right' }, { x: 10.0, y: 7.5, dir: 'down' }, { x: 12.0, y: 8.8, dir: 'left' }],
  door: { x: 4, y: 1.5 }, foot: { x: 4, y: 3.2 },   // Build 143: the top of the stairs, and where you step off them
  // Build 143: the regulars wander between tables on routes clear of the furniture, stopping to look about
  patrons: [
    { v: 2, path: [[2.6, 7.4], [3.6, 9.3], [2.4, 9.4]] }, { v: 6, path: [[16.4, 7.4], [17.4, 9.2], [16.2, 9.4]] },
  ],
};
const SOLID = [CELLAR.bar, CELLAR.rail, CELLAR.basket, CELLAR.roots, CELLAR.egg, ...CELLAR.eggSeats.map(q => ({ x: q.x - 0.3, y: q.y - 0.35, w: 0.6, h: 0.45 })), ...CELLAR.barrels.map(b => ({ ...b, w: 1, h: 1 }))];
export function cellarWalkable(x, y) {
  if (x < 1.3 || x > CELLAR.w - 1.3 || y < 2.35 || y > CELLAR.h - 1.2) return false;
  return !SOLID.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
}

export function ensureCellar(state) {
  const m = ensureMarket(state);
  if (!m.cellar) m.cellar = { games: 0, today: { day: 0, staked: 0, won: 0 }, lifetime: { staked: 0, won: 0 } };
  if (m.cellar.today.day !== dayOf(state)) m.cellar.today = { day: dayOf(state), staked: 0, won: 0 };
  if (m.cellar.liar) delete m.cellar.liar;
  if (m.cellar.race) delete m.cellar.race;   // Build 549: the seed race is gone; Root war stands on its table
  if (m.cellar.clock && !m.cellar.clock.manifest) m.cellar.clock = null;   // Build 206: a lot from the first Clock (Builds 203–205) is dropped; nothing was owed on it
  { const L = m.cellar.clock; if (L && !L.asc) {   // Build 209: a falling-clock auction left half sold: the crates you bought are paid for as they stand, and it ends
    if (L.phase === 'up') { const w = (L.sold || []).reduce((a, x, k) => a + (x?.by === 'you' ? L.crates[k].reduce((b, y) => b + (CLOCK_PRODUCE[y.kind]?.units || 0) * L.unit, 0) : 0), 0); if (w > 0) { state.money = r2(state.money + w); m.cellar.today.won = r2(m.cellar.today.won + w); m.cellar.lifetime.won = r2(m.cellar.lifetime.won + w); } }
    m.cellar.clock = null; } }   // Build 155: Liar's Seeds is gone (a game left open in a save is dropped)
  return m.cellar;
}
// Build 291: each farmer's own games at the tables (a co-op guest plays their own hand, not the host's); the rest of the
// cellar (the wheel's last spins, the crash log, the day's takings) is everyone's
export const OWN_TABLES = ['basket', 'egg', 'crash', 'bj', 'pk', 'roots', 'clock'];
// the small moves the tables' panels made on the cellar themselves, as moves (so a guest's can be made by the host)
export function wheelLog(state, kind) { const c = ensureCellar(state); if (WHEEL_KINDS[kind]) c.history = [...(c.history || []), kind].slice(-20); return { ok: true, msg: '' }; }
export function eggSeen(state) { const g = ensureCellar(state).egg; if (g) g.seen = true; return { ok: true, msg: '' }; }
export const inCellar = state => !!state.market?.at && (state.market.room === 'cellar' || state.market.room === 'vault');   // Build 203: below the market, either room

// Down the steps and back up. Going down shuts your stall: nobody minds it while you are below.
export function goDown(state) {
  const m = ensureMarket(state); if (!m.at) return fail('You are not at the market');
  if (m.room === 'cellar') return fail('You are down here');
  if (repBarred(state, 'cellar')) return fail(barredWords('cellar'));
  if (!(state.unlocks?.cellar || (state.lifetime || 0) >= CONFIG.unlocks.cellar)) return fail(`The Root Cellar opens to farms that have sold $${(CONFIG.unlocks.cellar / 1000).toFixed(0)}K in their life. Yours: $${((state.lifetime || 0) / 1000).toFixed(1)}K.`);   // Build 237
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
const seedFor = (state, game) => { const c = ensureCellar(state); return (state.seed || 1) ^ hashString(`${game}:${c.games++}`); };
const rngFor = (state, game) => makeRng(seedFor(state, game));
function checkStakes(state, total, limits) {
  if (!inCellar(state)) return fail('You are not in the cellar');
  if (total < limits.min) return fail(`The least you can stake is $${limits.min}`);
  if (total > limits.max) return fail(`The table takes at most $${limits.max} a go`);
  if (state.money < total) return fail('Not enough money');
  const c = ensureCellar(state), down = c.today.staked - c.today.won;   // Build 164: your own limit for the day
  if (c.limit && down + total > c.limit) return { ok: false, limit: true, msg: `That would put you past your limit: down ${formatLimit(Math.max(0, down))} of ${formatLimit(c.limit)} today. The bar can change it.` };   // Build 210: limit: the table closes on you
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
  carrot: { name: 'Carrot', v: 0.07, n: 5 }, turnip: { name: 'Turnip', v: 0.07, n: 4 }, potato: { name: 'Potato', v: 0.11, n: 3 },
  tomato: { name: 'Tomato', v: 0.14, n: 3 }, pumpkin: { name: 'Pumpkin', v: 0.24, n: 2 }, golden: { name: 'Golden carrot', mult: 3, n: 1 },   // Build 145: the golden carrot multiplies the basket
  slug: { name: 'Slug', pest: true, n: 2 }, aphid: { name: 'Aphids', pest: true, n: 2 }, crow: { name: 'Crow', pest: true, n: 2 },
};
// Build 211: the golden carrot multiplies the basket ×3, ×5 or ×10, rolled with the deal (the crops are worth ¾ what
// they were, so careful play keeps the same house edge with far bigger wins in reach)
export const GOLD_MULTS = [[3, 0.65], [5, 0.25], [10, 0.1]];
export const goldMult = g => g?.goldMult || 3;
export const basketGame = state => ensureCellar(state).basket || null;
export function basketStart(state, amount) {
  const C = CONFIG.casino.basket, g0 = basketGame(state); if (g0 && !g0.over) return fail('Finish this basket first');
  amount = r2(amount); const bad = checkStakes(state, amount, C); if (bad) return bad;
  stake(state, amount);
  const r = rngFor(state, 'basket'), deck = Object.entries(BASKET_CARDS).flatMap(([k, c]) => Array(c.n).fill(k));
  for (let i = deck.length - 1; i > 0; i--) { const j = r.int(0, i); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  let x = r(), goldMultV = GOLD_MULTS[GOLD_MULTS.length - 1][0]; for (const [m, p] of GOLD_MULTS) { if (x < p) { goldMultV = m; break; } x -= p; }
  ensureCellar(state).basket = { stake: amount, deck, drawn: [], worth: 0, seen: {}, over: false, won: 0, goldMult: goldMultV };   // an empty basket: the first cards earn your stake back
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
  else g.worth = r2(c.mult ? g.worth * goldMult(g) : g.worth + c.v);   // Build 145: the golden card multiplies the basket (Build 211: ×3, ×5 or ×10)
  if (!g.deck.length) return { ...basketCash(state), card: k, last: true };   // the deck is out: it cashes itself
  return { ok: true, msg: '', card: k };
}
// Build 185: after cashing out, the cards that were coming: up to the one that would have spoiled it, or the deck's end
export function basketNext(state) {
  const g = basketGame(state); if (!g || !g.over || g.spoiled || !g.deck.length) return null;
  const seen = { ...g.seen }, cards = []; let worth = g.worth, best = g.worth;
  for (const k of g.deck) { const c = BASKET_CARDS[k];
    if (c.pest && seen[k]) { cards.push({ k, worth, spoils: true }); break; }
    if (c.pest) seen[k] = true; else worth = r2(c.mult ? worth * goldMult(g) : worth + c.v);
    best = Math.max(best, worth); cards.push({ k, worth }); }
  const pay = w => r2(g.stake * w * (1 - CONFIG.casino.basket.edge));
  return { cards, spoils: !!cards.at(-1)?.spoils, best, bestPay: pay(best) };
}
export function basketCash(state) {
  const g = basketGame(state); if (!g || g.over) return fail('Nothing to cash');
  g.over = true; g.won = r2(g.stake * g.worth * (1 - CONFIG.casino.basket.edge)); payout(state, g.won);
  return { ok: true, msg: '', won: g.won, net: r2(g.won - g.stake) };
}

// ---------- Root war (Build 549) ----------
// Cillian: it replaces the seed race (Build 140), which had become the racecourse's tote in small. Four crops are planted
// along the top of a glass case of soil (w × h cells). Each tick every root cell picks a neighbour (down more often for a
// deep-rooted style): empty soil it takes with its `spread`, a rival's cell with its `bite`, less the rival's `hold`; a
// `spurt` tick doubles both. It ends when every cell is held, and you bet on who holds the most, or the least. The soil
// of the day may carry a stony, wet or dry band at some depth (ROOT_SOILS), which slows, sharpens or stiffens the roots
// in it: the bookie prices the four styles over soils in general, as the seed race's bookie priced the air, so whoever
// reads the day's soil can find a price too long. Form (formOf) and luck on the day sit on top; the bookie prices neither.
import { WILD_NAMES } from './genetics.js';
export const ROOT_STYLES = {
  carrot: { word: 'taproot: fast and deep, bites little, easily shifted', spread: 0.34, bite: 0.04, hold: 0.15, down: 0.75, spurt: 0.03 },
  radish: { word: 'quick: off like a shot, weak once there', spread: 0.4, bite: 0.02, hold: 0.05, down: 0.5, spurt: 0.02 },
  turnip: { word: 'round: steady all over, a fair bite', spread: 0.23, bite: 0.14, hold: 0.4, down: 0.5, spurt: 0.03 },
  potato: { word: 'tubers: slow to spread, bites hard, hard to shift', spread: 0.14, bite: 0.2, hold: 0.6, down: 0.5, spurt: 0.02 },
  wheat: { word: 'fibrous: wide and shallow, never bites, hardly shifted', spread: 0.37, bite: 0, hold: 0.9, down: 0.3, spurt: 0.02 },
  pumpkin: { word: 'runner: grows in spurts, bites, holds poorly', spread: 0.19, bite: 0.2, hold: 0.1, down: 0.45, spurt: 0.16 },
  onion: { word: 'bulb: slow and tight, hard to shift', spread: 0.22, bite: 0.08, hold: 0.75, down: 0.55, spurt: 0.02 },
  beetroot: { word: 'beet: deep and biting, middling hold', spread: 0.17, bite: 0.22, hold: 0.35, down: 0.65, spurt: 0.04 },
};
export const ROOT_COLOURS = ['#e2572b', '#f6c453', '#7fc0e8', '#c77dde'];
export const ROOT_SOILS = { loam: { spread: 1, bite: 1, hold: 0, word: 'loam all the way down' }, stony: { spread: 0.3, bite: 0.6, hold: 0.1, word: 'a stony band: slow going' }, wet: { spread: 1.1, bite: 2, hold: -0.3, word: 'a wet band: roots bite in it' }, dry: { spread: 0.65, bite: 0.6, hold: 0.25, word: 'a dry band: roots cling in it' } };
const RW = () => CONFIG.casino.roots;
export const rootSoil = r => { const kind = ['loam', 'stony', 'wet', 'dry'][r.int(0, 3)]; if (kind === 'loam') return { kind, from: 0, to: 0 }; const from = r.int(2, RW().h - 3), thick = r.int(2, 3); return { kind, from, to: Math.min(RW().h, from + thick) }; };
export const soilWord = soil => soil.kind === 'loam' ? ROOT_SOILS.loam.word : ROOT_SOILS[soil.kind].word.replace(':', ` ${soil.from + 1}–${soil.to} down:`);
const gauss = r => Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r());
export const rootStart = (i, W = RW().w) => Math.floor((i + 0.5) * W / 4);   // where the i-th crop is planted along the top
// one game, pure of its rng: keys (four), the soil, each crop's form on the day (a multiplier). Returns the cells each
// holds, the order (most first), the ticks it took and, if asked, every tick's board (owner per cell, -1 empty) to play back
export function runRoots(keys, soil, form, r, keepFrames = false) {
  const W = RW().w, H = RW().h, N = W * H, own = new Int8Array(N).fill(-1), st = keys.map(k => ROOT_STYLES[k]), frames = [], counts = [0, 0, 0, 0];
  keys.forEach((k, i) => { own[rootStart(i, W)] = i; counts[i] = 1; });
  const band = y => soil.kind !== 'loam' && y >= soil.from && y < soil.to ? ROOT_SOILS[soil.kind] : ROOT_SOILS.loam;
  let empty = N - 4, t = 0;
  for (; t < 400 && empty > 0; t++) {
    const spurt = st.map(s => r() < s.spurt ? 2 : 1), snap = own.slice();   // a tick's moves read the board as it stood
    for (let c = 0; c < N; c++) {
      const i = snap[c]; if (i < 0) continue; const s = st[i], x = c % W, y = (c / W) | 0, pd = s.down * 0.5, pu = (1 - s.down) * 0.5, q = r();
      let nx = x, ny = y; if (q < pd) ny++; else if (q < pd + pu) ny--; else if (q < pd + pu + (1 - pd - pu) / 2) nx--; else nx++;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue; const n = ny * W + nx, j = own[n]; if (j === i) continue; const B = band(ny);
      if (j < 0) { if (r() < s.spread * form[i] * spurt[i] * B.spread) { own[n] = i; counts[i]++; empty--; } }
      else { const h = Math.max(0, Math.min(0.95, st[j].hold + B.hold)); if (r() < s.bite * form[i] * spurt[i] * B.bite * (1 - h)) { own[n] = i; counts[i]++; counts[j]--; } }
    }
    if (keepFrames) frames.push(Array.from(own));
  }
  const jit = counts.map(() => r()), order = [0, 1, 2, 3].sort((a, b) => counts[b] - counts[a] || jit[b] - jit[a]);
  return { frames, counts, order, ticks: t, most: order[0], least: order[3] };
}
// Build 146: a crop's form on a day: yesterday's form, a little faded, plus the day's change. Pure of the farm's seed.
export function formOf(state, key, day) {
  const C = RW(), sd = Math.sqrt(1 - C.formKeep * C.formKeep); let f = 0;
  for (let d = Math.max(1, day - 30); d <= day; d++) { const r = makeRng((state.seed || 1) ^ hashString(`form:${key}:${d}`)); f = C.formKeep * f + sd * gauss(r); }
  return f;
}
const dayForm = (state, key, day) => Math.exp(RW().formWeight * formOf(state, `rw-${key}`, day));
const pickFour = r => { const keys = Object.keys(ROOT_STYLES), pick = []; while (pick.length < 4) { const k = r.pick(keys); if (!pick.includes(k)) pick.push(k); } return pick; };
// the games the cellar runs through the day, you there or not: four crops each, in that day's form and a soil of their own
const bgCache = new Map();
export function bgRoots(state, day, slot) {
  const ck = `${state.seed}:${day}:${slot}`; if (bgCache.has(ck)) return bgCache.get(ck);
  const r = makeRng((state.seed || 1) ^ hashString(`bgroots:${day}:${slot}`)), pick = pickFour(r), soil = rootSoil(r);
  const res = runRoots(pick, soil, pick.map(k => dayForm(state, k, day) * Math.exp(RW().form * gauss(r))), r), out = { runners: pick, order: res.order.map(i => pick[i]) };
  if (bgCache.size > 4000) bgCache.clear(); bgCache.set(ck, out); return out;
}
// a crop's last few finishes (1 = held the most, 4 = the least), newest first, from the games already run
export function rootsForm(state, key, n = 5) {
  const today = dayOf(state), hour = (state.minutes % 1440) / 60, H = RW().bgHours, out = [];
  for (let d = today; d >= today - 12 && out.length < n; d--) for (let i = H.length - 1; i >= 0 && out.length < n; i--) {   // Build 559: the cellar ran games before you came (days 0 and under), so a new farm's board has form on it too
    if (d === today && H[i] >= hour) continue;
    const b = bgRoots(state, d, i), pos = b.order.indexOf(key); if (pos >= 0) out.push(pos + 1);
  }
  return out;
}
// the next game on the board: four crops, the soil, and the bookie's prices for most and least. The bookie plays the four
// `sims` times over soils in general and in no particular form, and prices each outcome less his margin, to the nearest tenth
export function rootsPost(state, sims = RW().sims) {
  const c = ensureCellar(state); if (c.roots && !c.roots.over) return c.roots;
  const r = rngFor(state, 'rootspost'), pick = pickFour(r), soil = rootSoil(r), sim = makeRng(hashString('rootbook' + pick.join())), most = [0, 0, 0, 0], least = [0, 0, 0, 0];
  for (let i = 0; i < sims; i++) { const res = runRoots(pick, rootSoil(sim), pick.map(() => Math.exp(RW().form * gauss(sim))), sim); most[res.most]++; least[res.least]++; }
  const price = n => Math.min(RW().maxOdds, Math.max(1.1, Math.round((sims / Math.max(1, n)) * (1 - RW().margin) * 10) / 10));
  c.roots = { runners: pick.map(k => ({ key: k, name: WILD_NAMES[k], word: ROOT_STYLES[k].word })), soil, odds: { most: most.map(price), least: least.map(price) }, over: false };
  return c.roots;
}
// bets: { crop: amount } on holding the most; lbets: the same on holding the least. The game runs at once (the panel plays
// it back from its seed): a winning bet pays stake × its price
export function rootsStart(state, bets, lbets = {}) {
  const C = RW(), G = rootsPost(state), clean = b => Object.fromEntries(Object.entries(b || {}).filter(([i, v]) => G.runners[+i] && v > 0).map(([i, v]) => [+i, r2(v)]));
  const mb = clean(bets), lb = clean(lbets), total = r2([...Object.values(mb), ...Object.values(lb)].reduce((a, b) => a + b, 0)), bad = checkStakes(state, total, C); if (bad) return bad;
  stake(state, total);
  const day = dayOf(state), seed = seedFor(state, 'roots'), r = makeRng(seed), form = G.runners.map(q => r2(dayForm(state, q.key, day) * Math.exp(C.form * gauss(r))));
  const res = runRoots(G.runners.map(q => q.key), G.soil, form, makeRng(seed ^ 0x51ed));
  const won = r2((mb[res.most] ? mb[res.most] * G.odds.most[res.most] : 0) + (lb[res.least] ? lb[res.least] * G.odds.least[res.least] : 0)); payout(state, won);
  Object.assign(G, { over: true, bets: mb, lbets: lb, seed, form, counts: res.counts, order: res.order, most: res.most, least: res.least, ticks: res.ticks, won, staked: total });
  return { ok: true, msg: '', game: G, counts: res.counts, order: res.order, most: res.most, least: res.least, ticks: res.ticks, won, staked: total, net: r2(won - total) };
}
export const rootsFrames = G => runRoots(G.runners.map(q => q.key), G.soil, G.form, makeRng(G.seed ^ 0x51ed), true).frames;   // the run again, tick by tick, for the panel
export function rootsNext(state) { ensureCellar(state).roots = null; rootsPost(state); return { ok: true, msg: '' }; }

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
// first game, the Auction (see below), keeps to the left half of the room; the right half waits for other tables.
export const VAULT = {
  w: 43, h: 12,   // Build 223: six more on the right, so the last machines clear the weather panel   // Build 213: a grand hall, wider than the screen (the view follows you): the Auction, two blackjack tables, a pachinko parlour. Build 220: five tiles more on the left (a lounge bar), so the door and the bid board are clear of the money panel
  door: { x: 8.3, y: 1.5 }, foot: { x: 8.3, y: 3.2 },
  bar: { x: 1.6, y: 2, w: 3, h: 1 },   // Build 220: the lounge bar, water and the tally, as in the cellar   // the iron door back to the cellar, in the back wall
  // Build 209: the auction keeps to the left half (the right is kept for other tables): the bid board on the wall, the lot
  // table under it with the auctioneer beside it, a row of stands facing it (the regulars', and yours at the end)
  area: { x: 6.4, y: 2.5, w: 8.2, h: 5.4 },               // its rug
  board: { x: 9.4, y: 0, w: 2, h: 2 },
  lot: { x: 8.4, y: 3.3, w: 4, h: 1.1 },
  auctioneer: { x: 13, y: 3.4 },
  desks: [{ x: 8, y: 6.2 }, { x: 9.6, y: 6.2 }, { x: 11.2, y: 6.2 }], mine: { x: 12.8, y: 6.2 },
  lamps: [5.6, 12.2, 14.4, 19.2, 24.4, 29.2, 35, 40.6],
  // Build 213: marble pillars between the rooms' parts; the blackjack tables under their chandeliers, a dealer behind each
  // and your seat in front; the pachinko machines along the back wall, stools before them, and the ball counter
  pillars: [{ x: 5.6, y: 2.6 }, { x: 5.6, y: 9.4 }, { x: 15.6, y: 2.6 }, { x: 15.6, y: 9.4 }, { x: 27.4, y: 2.6 }, { x: 27.4, y: 9.4 }, { x: 37.4, y: 2.6 }, { x: 37.4, y: 9.4 }],
  bjArea: { x: 16.6, y: 3.2, w: 10.2, h: 6.2 },
  bj: [{ x: 17.3, y: 4.9, w: 4, h: 1.8 }, { x: 22.3, y: 4.9, w: 4, h: 1.8 }],
  pkArea: { x: 28.2, y: 2.5, w: 8.6, h: 7.2 },
  pachinko: [29, 30.5, 32], plinko: [34, 35.6], palms: [{ x: 39, y: 4.2 }, { x: 41.2, y: 9.4 }, { x: 38.4, y: 9.6 }],   // Build 223: the last two machines play Plinko
  counter: { x: 30.4, y: 7.2, w: 3, h: 1 },
};
export const bjSeat = i => ({ x: VAULT.bj[i].x + VAULT.bj[i].w / 2, y: VAULT.bj[i].y + VAULT.bj[i].h + 0.55 });
const VSOLID = [VAULT.lot, ...[...VAULT.desks, VAULT.mine].map(d => ({ x: d.x - 0.7, y: d.y - 0.4, w: 1.4, h: 0.9 })), { x: VAULT.auctioneer.x - 0.35, y: VAULT.auctioneer.y - 0.3, w: 0.7, h: 0.45 },
  ...VAULT.pillars.map(p => ({ x: p.x - 0.4, y: p.y - 0.3, w: 0.8, h: 0.6 })), ...VAULT.bj.map(t => ({ x: t.x, y: t.y - 0.6, w: t.w, h: t.h + 0.6 })),
  ...[...VAULT.pachinko, ...VAULT.plinko].map(x => ({ x: x - 0.6, y: 2.3, w: 1.2, h: 0.7 })), VAULT.counter, VAULT.bar, ...VAULT.palms.map(q => ({ x: q.x - 0.4, y: q.y - 0.3, w: 0.8, h: 0.5 }))];
export function vaultWalkable(x, y) {
  if (x < 1.3 || x > VAULT.w - 1.3 || y < 2.35 || y > VAULT.h - 1.2) return false;
  return !VSOLID.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
}
export const inVault = state => !!state.market?.at && state.market.room === 'vault';
export const vaultOpen = state => (state.lifetime || 0) >= CONFIG.casino.vault.unlock && !repBarred(state, 'vault');
// Build 240: the house turns away a farm of bad name in town (your reputation, state.credit): shaky keeps you out of the Vault, poor out of the cellar
export const repBarred = (state, where) => (state.credit?.score || 0) <= CONFIG.loan.credit[where];
export const barredWords = where => `The doorman shakes his head: your name in town is ${where === 'vault' ? 'too shaky' : 'poor'} for the house to take your money. Clear what you owe the bank and do right by your buyers, and it mends.`;
// The cellar's iron door: through to the Vault, and back
export const CELLAR_VAULT_DOOR = { x: 5, y: 0, w: 2, h: 2, at: { x: 6, y: 1.5 }, out: { x: 6, y: 3.2 } };   // between the stairs and the wheel, clear of the HUD's corners
export function goVault(state) {
  const m = ensureMarket(state); if (m.room !== 'cellar') return fail('');
  if (repBarred(state, 'vault')) return fail(barredWords('vault'));
  if (!vaultOpen(state)) return fail(`The Vault opens to farms that have sold $${(CONFIG.casino.vault.unlock / 1000).toFixed(0)}K in their life. Yours: $${((state.lifetime || 0) / 1000).toFixed(1)}K.`);
  m.room = 'vault'; ensureCellar(state); state.player.sit = null; state.player.x = VAULT.door.x; state.player.y = VAULT.door.y; state.player.dir = 'down';
  return { ok: true, msg: '' };
}
export function leaveVault(state) {
  const m = ensureMarket(state); if (m.room !== 'vault') return fail('');
  m.room = 'cellar'; state.player.x = CELLAR_VAULT_DOOR.at.x; state.player.y = CELLAR_VAULT_DOOR.at.y; state.player.dir = 'down';
  return { ok: true, msg: '' };
}

// ---------- the Auction (Build 209; it was the Clock, Builds 203–208) ----------
// Twelve crops of the casino's own produce, the list of all twelve posted on the board, dealt into three crates of four
// with two of each crate face up (any two). You buy in with a purse; the three regulars have the same. The crates are
// sold one after another, bid up from a low opening price a step at a time, Storage Wars style: whoever's bid stands
// when nobody tops it has the crate. Nothing is turned out until all three are sold; then the house buys every crop
// at its value on the board, and you get back what is left of your purse with what your crates were worth.
// The regulars each judge a crate for themselves (a fair price, give or take, drawn fresh for every crate), and bid up
// to that while their purse lasts; which of them raises next is a toss.
export const CLOCK_BOTS = [{ name: 'Ottilie', v: 3 }, { name: 'Barnaby', v: 5 }, { name: 'Ruth', v: 1 }];
export const CLOCK_PRODUCE = {   // units: its value in units (a unit is the crate size ÷ K.unitDiv); w: how often one is dealt
  golden: { name: 'Golden Pumpkin', units: 16, w: 0.06 },
  prize: { name: 'Prize Pumpkin', units: 8, w: 0.1 },
  pumpkin: { name: 'Pumpkin', units: 4, w: 0.18 },
  tomato: { name: 'Tomato', units: 2, w: 0.3 },
  carrot: { name: 'Carrot', units: 1, w: 0.22 },
  spoiled: { name: 'Spoiled', units: 0, w: 0.14 },
};
export const CLOCK_KINDS = Object.keys(CLOCK_PRODUCE);
export const clockGame = state => ensureCellar(state).clock || null;
export const cropValue = (lot, kind) => r2(CLOCK_PRODUCE[kind].units * lot.unit);
export const crateShown = (lot, k) => r2(lot.crates[k].filter(x => x.shown).reduce((a, x) => a + cropValue(lot, x.kind), 0));
export const crateWorth = (lot, k) => r2(lot.crates[k].reduce((a, x) => a + cropValue(lot, x.kind), 0));
// What is still face down: the board's twelve less the six face up, by kind
export function clockHidden(lot) { const left = { ...lot.manifest }; for (const x of lot.crates.flat()) if (x.shown) left[x.kind]--; return left; }
export const hiddenWorth = lot => r2(Object.entries(clockHidden(lot)).reduce((a, [k, n]) => a + n * cropValue(lot, k), 0));
// A fair price for a crate: what shows, and for each crop face down the average of all that is still face down
export function crateFair(lot, k) {
  const down = lot.crates.flat().filter(x => !x.shown).length, mine = lot.crates[k].filter(x => !x.shown).length;
  return r2(crateShown(lot, k) + mine * hiddenWorth(lot) / Math.max(1, down));
}
// the crate size you pick (one of K.sizes) is about what each crate is worth; it sets the purse and the bidding step
export const clockSize = state => { const c = ensureCellar(state), K = CONFIG.casino.vault.clock; return K.sizes.includes(c.clockSize) ? c.clockSize : K.sizes[0]; };
export function setClockSize(state, v) { const K = CONFIG.casino.vault.clock; if (!K.sizes.includes(v)) return fail(''); ensureCellar(state).clockSize = v; return { ok: true, msg: '' }; }
export const auctionPurse = size => size * CONFIG.casino.vault.clock.purse;
export const bidStep = lot => lot.size * CONFIG.casino.vault.clock.step;
// The next bid on the crate up: one step over the standing bid, or the opening price
export const nextBid = lot => lot.high ? r2(lot.high.price + bidStep(lot)) : lot.open;
const withCut = p => r2(p * (1 + CONFIG.casino.vault.clock.fee));
// The next crate comes up: its opening price, and how far each regular will go for it (this crate only)
function openCrate(state, lot) {
  const K = CONFIG.casino.vault.clock, r = rngFor(state, 'auction'), fair = crateFair(lot, lot.cur), st = bidStep(lot);
  lot.open = Math.max(st, Math.round(fair * K.open / st) * st); lot.high = null; lot.bids = [];
  lot.maxes = CLOCK_BOTS.map((_, i) => r2(Math.min(lot.purse[i + 1], fair * Math.exp(K.mood + K.wobble * r.gauss())) / (1 + K.fee)));   // Build 211: a regular allows for the house's cut, as you would
}
// Buy in and the auction starts: the board, the crates, the first crate up
export function auctionStart(state) {
  const c = ensureCellar(state); if (c.clock && c.clock.phase === 'up') return fail('An auction is already going');
  const K = CONFIG.casino.vault.clock, size = clockSize(state), P = auctionPurse(size);
  const bad = checkStakes(state, P, { min: 0, max: Infinity }); if (bad) return bad;
  stake(state, P);
  const r = rngFor(state, 'auction');
  const tot = CLOCK_KINDS.reduce((a, k) => a + CLOCK_PRODUCE[k].w, 0), draw = () => { let x = r() * tot; for (const k of CLOCK_KINDS) { x -= CLOCK_PRODUCE[k].w; if (x < 0) return k; } return 'carrot'; };
  const all = Array.from({ length: K.crates * K.per }, draw), manifest = Object.fromEntries(CLOCK_KINDS.map(k => [k, all.filter(x => x === k).length]));
  for (let i = all.length - 1; i > 0; i--) { const j = r.int(0, i); [all[i], all[j]] = [all[j], all[i]]; }   // dealt at random into the crates
  const crates = [];
  for (let k = 0; k < K.crates; k++) { const show = new Set(); while (show.size < K.shown) show.add(r.int(0, K.per - 1)); crates.push(all.slice(k * K.per, (k + 1) * K.per).map((kind, i) => ({ kind, shown: show.has(i) }))); }
  const lot = { asc: true, n: (c.clockLots = (c.clockLots || 0) + 1), size, unit: size / K.unitDiv, buyIn: P, manifest, crates, phase: 'up', cur: 0, sold: [], purse: [P, P, P, P] };
  openCrate(state, lot); c.clock = lot; return { ok: true, msg: '', lot };
}
// You raise: one step over the standing bid, if it isn't yours and your purse covers it with the house's cut
export function auctionBid(state) {
  const lot = clockGame(state); if (!lot || lot.phase !== 'up') return fail('No crate up');
  if (lot.high?.by === 'you') return fail('The bid is yours');
  const p = nextBid(lot); if (withCut(p) > lot.purse[0]) return fail('Your purse won\'t cover it');
  lot.high = { by: 'you', price: p }; lot.bids.push(lot.high); return { ok: true, msg: '', price: p };
}
// A regular's turn: one of those still keen raises a step (a toss which), or nobody does
export function auctionBotTurn(state) {
  const lot = clockGame(state); if (!lot || lot.phase !== 'up') return fail('');
  const p = nextBid(lot), keen = CLOCK_BOTS.map((_, i) => i).filter(i => lot.high?.by !== i && lot.maxes[i] >= p && withCut(p) <= lot.purse[i + 1]);
  if (!keen.length) return { ok: true, msg: '', none: true };
  const i = keen[Math.floor(rngFor(state, 'auction')() * keen.length)]; lot.high = { by: i, price: p }; lot.bids.push(lot.high);
  return { ok: true, msg: '', by: i, price: p };
}
// Build 211: let it go: the regulars bid it out among themselves at once, and it is sold
export function auctionPass(state) {
  const lot = clockGame(state); if (!lot || lot.phase !== 'up') return fail('');
  for (let g = 0; g < 999; g++) if (auctionBotTurn(state).none) break;
  return auctionHammer(state);
}
// Going, going, gone: the standing bid has the crate (nobody bid: it goes back). The next crate comes up, or after the
// third everything is turned out and you are paid what is left of your purse and what your crates were worth.
export function auctionHammer(state) {
  const lot = clockGame(state); if (!lot || lot.phase !== 'up') return fail('');
  const K = CONFIG.casino.vault.clock, k = lot.cur, h = lot.high;
  if (h) { const fee = r2(h.price * K.fee), j = h.by === 'you' ? 0 : h.by + 1; lot.purse[j] = r2(lot.purse[j] - h.price - fee); lot.sold[k] = { by: h.by, price: h.price, fee }; } else lot.sold[k] = { by: null, price: null };
  lot.cur++; lot.high = null;
  if (lot.cur < lot.crates.length) { openCrate(state, lot); return { ok: true, msg: '', crate: k, sold: lot.sold[k] }; }
  lot.phase = 'done'; lot.maxes = null;
  lot.worth = lot.crates.map((_, i) => crateWorth(lot, i));
  const mine = lot.sold.map((x, i) => x.by === 'you' ? i : -1).filter(i => i >= 0);
  lot.cratesWorth = r2(mine.reduce((a, i) => a + lot.worth[i], 0)); lot.got = r2(lot.purse[0] + lot.cratesWorth);
  payout(state, lot.got);
  const c = ensureCellar(state); (c.clockLog = c.clockLog || []).unshift({ n: lot.n, size: lot.size, crates: mine.length, paid: r2(lot.buyIn - lot.purse[0]), got: lot.cratesWorth, net: r2(lot.got - lot.buyIn) }); c.clockLog.length = Math.min(c.clockLog.length, 6);
  return { ok: true, msg: '', crate: k, sold: lot.sold[k], done: true };
}
// Build 224: an auction left going in a save from before Crash: the regulars bid out the crates still to come and it is
// settled as it would have been (your purse back, and what your crates were worth)
export function auctionSettle(state) {
  const c = ensureCellar(state); if (!c.clock?.asc || c.clock.phase !== 'up') return null;
  let r = null; for (let i = 0; i < 20 && c.clock?.phase === 'up'; i++) r = auctionPass(state);
  const got = c.clock?.got || 0; c.clock = null; return { got };
}

// Build 224: Crash, in the Auction's corner. Bet, and a multiplier climbs from ×1 (it grows by about 6% a second) until
// it crashes; cash out before it does and your bet is paid at the multiplier you cashed at. Where it crashes is drawn
// when the round starts: it reaches ×x with odds 0.97 in x, so whatever you aim for, cashing there pays back 97% in
// the long run (and three rounds in a hundred crash at once). The regulars bet beside you, each cashing out wherever
// takes them that round. Nothing about them carries from one round to the next.
export const CRASH = { bets: [10, 50, 100, 500, 1000, 2500], min: 10, max: 2500, edge: 0.03, rate: 0.06, cap: 1000, autos: [0, 1.5, 2, 3, 5, 10, 50], count: 3 };
export const crashMult = t => Math.min(CRASH.cap, Math.floor(100 * Math.exp(CRASH.rate * Math.max(0, t))) / 100);   // the multiplier t seconds in
export const crashTime = m => Math.log(Math.max(1, m)) / CRASH.rate;                                                    // and when it gets to m
export const crashGame = state => ensureCellar(state).crash || null;
export function crashStart(state, bet, auto = 0) {
  const c = ensureCellar(state); if (c.crash?.phase === 'run') return fail('A round is going');
  if (!CRASH.bets.includes(bet)) return fail(''); if (auto && !CRASH.autos.includes(auto)) return fail('');
  const bad = checkStakes(state, bet, { min: CRASH.min, max: CRASH.max }); if (bad) return bad;
  stake(state, bet); const r = rngFor(state, 'crash'), u = r();
  const point = u < CRASH.edge ? 1 : Math.min(CRASH.cap, Math.max(1, Math.floor(100 * (1 - CRASH.edge) / (1 - u)) / 100));
  const bots = CLOCK_BOTS.map(() => ({ bet: CRASH.bets[r.int(0, 3)], out: Math.max(1.05, Math.round(100 * Math.exp(0.75 + 0.85 * r.gauss())) / 100) }));   // fresh each round
  c.crash = { n: (c.crashN = (c.crashN || 0) + 1), bet, auto, point, bots, phase: 'run', got: 0, out: null };
  return { ok: true, msg: '', round: c.crash };
}
// cash out at m: paid if the round got that far
export function crashCash(state, m) {
  const g = crashGame(state); if (!g || g.phase !== 'run') return fail('');
  m = Math.floor(m * 100) / 100; if (!(m >= 1) || m > g.point) return fail('Too late: it crashed');
  g.out = m; g.got = r2(g.bet * m); payout(state, g.got); crashDone(state, g); return { ok: true, msg: '', got: g.got, m };
}
// it crashed (or the round is wound up): an auto cash-out under the point is paid; otherwise the bet is lost
export function crashEnd(state) {
  const g = crashGame(state); if (!g || g.phase !== 'run') return fail('');
  if (g.auto && g.auto <= g.point) return crashCash(state, g.auto);
  crashDone(state, g); return { ok: true, msg: '', got: 0 };
}
function crashDone(state, g) { const c = ensureCellar(state); g.phase = 'done'; (c.crashLog = c.crashLog || []).unshift(g.point); c.crashLog.length = Math.min(c.crashLog.length, 14); }
// back to choosing a size for the next one
export function clockNext(state) { const c = ensureCellar(state); if (c.clock?.phase === 'up') return fail('This auction is still going'); c.clock = null; return { ok: true, msg: '' }; }
// Build 203: which room you're in below, and where you can walk in it
export const roomOf = state => inVault(state) ? VAULT : CELLAR;
export const walkableHere = state => inVault(state) ? vaultWalkable : cellarWalkable;

// ---------- blackjack (Build 213) ----------
// Two tables in the Vault, the ordinary and the high. The classic: get closer to 21 than the dealer without going over.
// Number cards count as marked, picture cards 10, an ace 1 or 11. The dealer draws to 16 and stands on every 17. A
// blackjack (an ace and a ten-card dealt) pays 3 to 2; double down on any first two cards; split a pair once. The suits
// are crops: carrot, tomato, pumpkin, corn. Cards come from a shoe big enough to count as endless, each drawn from the
// farm's seed and the count of games, so a reload never changes the next card.
export const BJ_TABLES = [{ name: 'The table', min: 100, max: 1000 }, { name: 'The high table', min: 500, max: 5000 }];
export const BJ_SUITS = ['carrot', 'tomato', 'pumpkin', 'corn'];
const BJ_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const cardRank = c => c.r === 'A' ? 11 : ['J', 'Q', 'K'].includes(c.r) ? 10 : +c.r;
export function bjValue(cards) { let t = 0, aces = 0; for (const c of cards) { t += cardRank(c); if (c.r === 'A') aces++; } while (t > 21 && aces) { t -= 10; aces--; } return { total: t, soft: aces > 0 }; }
export const bjGame = state => ensureCellar(state).bj || null;
const bjDraw = state => { const r = rngFor(state, 'bj'); return { r: BJ_RANKS[r.int(0, 12)], s: BJ_SUITS[r.int(0, 3)] }; };
const natural = h => h.cards.length === 2 && !h.split && bjValue(h.cards).total === 21;
export function bjDeal(state, table, amount) {
  const T = BJ_TABLES[table]; if (!T) return fail('');
  const g0 = bjGame(state); if (g0 && g0.phase === 'play') return fail('Finish this hand first');
  amount = r2(amount); const bad = checkStakes(state, amount, T); if (bad) return bad;
  stake(state, amount);
  const p1 = bjDraw(state), d1 = bjDraw(state), p2 = bjDraw(state), d2 = bjDraw(state);
  const g = { table, hands: [{ cards: [p1, p2], bet: amount }], cur: 0, dealer: [d1, d2], phase: 'play', staked: amount, won: 0 };
  ensureCellar(state).bj = g;
  const dBJ = bjValue(g.dealer).total === 21, pBJ = natural(g.hands[0]);
  if (dBJ || pBJ) { g.hands[0].done = true; return { ok: true, msg: '', ...bjSettle(state, g) }; }   // the dealer looks under a ten or an ace; a blackjack ends it at once
  return { ok: true, msg: '' };
}
// after a hand is finished: on to your next, or (all done) the dealer plays and everything is settled
function bjNext(state, g) {
  while (g.cur < g.hands.length && g.hands[g.cur].done) g.cur++;
  if (g.cur < g.hands.length) return { ok: true, msg: '' };
  if (g.hands.some(h => bjValue(h.cards).total <= 21)) while (bjValue(g.dealer).total < 17) g.dealer.push(bjDraw(state));   // the dealer draws to 16, stands on all 17s
  return { ok: true, msg: '', ...bjSettle(state, g) };
}
function bjSettle(state, g) {
  const d = bjValue(g.dealer).total, dBJ = g.dealer.length === 2 && d === 21; let won = 0;
  for (const h of g.hands) {
    const p = bjValue(h.cards).total, nat = natural(h);
    h.outcome = p > 21 ? 'bust' : nat && !dBJ ? 'blackjack' : dBJ && !nat ? 'lose' : nat && dBJ ? 'push' : d > 21 ? 'win' : p > d ? 'win' : p === d ? 'push' : 'lose';
    h.paid = r2(h.outcome === 'blackjack' ? h.bet * 2.5 : h.outcome === 'win' ? h.bet * 2 : h.outcome === 'push' ? h.bet : 0); won += h.paid;
  }
  g.won = r2(won); g.phase = 'over'; payout(state, g.won);
  return { over: true, staked: g.staked, won: g.won };
}
const curHand = g => g && g.phase === 'play' ? g.hands[g.cur] : null;
export function bjHit(state) {
  const g = bjGame(state), h = curHand(g); if (!h) return fail('');
  h.cards.push(bjDraw(state)); const t = bjValue(h.cards).total;
  if (t >= 21 || (h.splitAces)) h.done = true;   // bust, or 21: nothing more to do
  return bjNext(state, g);
}
export function bjStand(state) { const g = bjGame(state), h = curHand(g); if (!h) return fail(''); h.done = true; return bjNext(state, g); }
export const bjCanDouble = g => { const h = curHand(g); return !!h && h.cards.length === 2 && !h.splitAces; };
export const bjCanSplit = g => { const h = curHand(g); return !!h && g.hands.length === 1 && h.cards.length === 2 && cardRank(h.cards[0]) === cardRank(h.cards[1]); };
// double down: the bet doubled, one card more and no others
export function bjDouble(state) {
  const g = bjGame(state), h = curHand(g); if (!bjCanDouble(g)) return fail('Double on your first two cards');
  const bad = checkStakes(state, h.bet, { min: 0, max: Infinity }); if (bad) return bad;
  stake(state, h.bet); g.staked = r2(g.staked + h.bet); h.bet = r2(h.bet * 2); h.doubled = true;
  h.cards.push(bjDraw(state)); h.done = true; return bjNext(state, g);
}
// split a pair into two hands, each with a bet like the first; split aces get one card each
export function bjSplit(state) {
  const g = bjGame(state), h = curHand(g); if (!bjCanSplit(g)) return fail('Split a pair, once');
  const bad = checkStakes(state, h.bet, { min: 0, max: Infinity }); if (bad) return bad;
  stake(state, h.bet); g.staked = r2(g.staked + h.bet);
  const aces = h.cards[0].r === 'A', a = { cards: [h.cards[0], bjDraw(state)], bet: h.bet, split: true, splitAces: aces }, b = { cards: [h.cards[1], bjDraw(state)], bet: h.bet, split: true, splitAces: aces };
  for (const x of [a, b]) if (aces || bjValue(x.cards).total === 21) x.done = true;
  g.hands = [a, b]; g.cur = 0; return bjNext(state, g);
}

// ---------- pachinko (Build 214) ----------
// A tall machine on the parlour wall. Feed it money for balls ($5 a ball); hold the handle and it shoots them, the dial
// setting where each enters the pin field. A ball falls a row at a time, knocked left, right or straight on by each pin
// (from the farm's seed and the count of balls, so a reload never changes one). The two tulips halfway down pay a few
// balls; the start pocket in the middle pays three and spins the reels: three alike is the jackpot, and for the next
// balls the big gate at the bottom stands open and pays well for every ball it catches (fever). The rest drop out at the
// bottom. Cash the balls you hold at the ball counter.
export const PK = { cols: 11, rows: 14, ballValue: 5, feeds: [100, 500, 2500], tulips: { row: 5, cols: [2, 8], pays: 3, catch: 0.34 }, start: { row: 9, col: 5, pays: 2, catch: 0.7 },
  gate: { cols: [4, 5, 6], pays: 15 }, fever: 30, jackpot: 1 / 21, reach: 1 / 6, deflect: [0.4, 0.2, 0.4], lean: 0.08 };   // Build 223: worked out exactly (not sampled): aimed right for the day's lean a machine pays back 0.92–0.96; left in the middle on a leaning day as little as 0.71   // catch: how often a ball over a pocket drops in. Sim: aimed at the middle ~0.95 back, a jackpot every ~240 balls; aimed off ~0.55–0.75
export const pkState = state => { const c = ensureCellar(state); return c.pk || (c.pk = { balls: 0, fever: 0, shot: 0 }); };
// money in, balls out of the machine's tray
export function pkFeed(state, amount) {
  if (!PK.feeds.includes(amount)) return fail('');
  const bad = checkStakes(state, amount, { min: 0, max: Infinity }); if (bad) return bad;
  stake(state, amount); const P = pkState(state); P.balls += Math.round(amount / PK.ballValue);
  return { ok: true, msg: '', balls: P.balls };
}
// Build 223: every machine's pins are set a little differently each day (a parlour does that), so its balls drift left or
// right as they fall, more on some days than others. Nothing tells you which way: watch where they go and turn the dial to suit.
export const pkLean = (state, m = 0) => { const r = makeRng((state.seed || 1) ^ hashString(`pklean:${dayOf(state)}:${m}`)); return (r() * 2 - 1) * PK.lean; };
// one ball at a strength (0 the left of the field, 1 the right) on machine m: its path (a column per row) and where it ended
export function pkShoot(state, strength, m = 0) {
  const P = pkState(state); if (P.balls <= 0) return fail('No balls: feed the machine');
  P.balls--; P.shot++; const r = rngFor(state, 'pk');
  let col = Math.max(0, Math.min(PK.cols - 1, Math.round(strength * (PK.cols - 1)) + (r() < 0.5 ? -1 : r() < 0.5 ? 1 : 0)));
  const path = [col], fever = P.fever > 0; if (fever) P.fever--;
  let end = 'out', win = 0, reel = null;
  const lean = pkLean(state, m);
  for (let row = 1; row < PK.rows; row++) {
    const x = r(), S = PK.deflect[1], L = PK.deflect[0] + lean; col += x < L ? -1 : x < L + S ? 0 : 1;
    if (col < 0) col = 1; if (col > PK.cols - 1) col = PK.cols - 2;   // off the side rail
    path.push(col);
    if (row === PK.tulips.row && PK.tulips.cols.includes(col) && r() < PK.tulips.catch) { end = 'tulip'; win = PK.tulips.pays; break; }
    if (row === PK.start.row && col === PK.start.col && r() < PK.start.catch) {   // the start pocket: three balls, and the reels spin
      end = 'start'; win = PK.start.pays;
      const y = r(), jackpot = y < PK.jackpot, reach = jackpot || y < PK.jackpot + PK.reach, a = r.int(1, 7);
      const b = reach ? a : (a % 7) + 1 + (r() < 0.5 ? 0 : 1) % 7, c = jackpot ? a : reach ? ((a + r.int(1, 6) - 1) % 7) + 1 : r.int(1, 7);
      reel = { digits: [a, ((b - 1) % 7) + 1, c], jackpot, reach };
      if (jackpot) P.fever += PK.fever;
      break;
    }
  }
  if (end === 'out' && fever && PK.gate.cols.includes(col)) { end = 'gate'; win = PK.gate.pays; }   // fever: the gate at the bottom is open
  P.balls += win;
  return { ok: true, msg: '', path, end, win, reel, fever: P.fever, balls: P.balls };
}
// Build 223: Plinko, on two of the parlour's machines. A pyramid of pins; a ball dropped at the top goes left or right at
// every row, even odds, and the slot it lands in pays your bet times the number on it. More rows, more slots and longer
// odds at the edges; the risk setting trades the middle's small losses for bigger edges. Every table pays back about
// 97 to 98 in a hundred, worked out exactly. Each ball is its own bet, settled when you drop it.
const PL_HALF = { 8: { low: [5.5, 2, 1.2, 1, 0.4], medium: [12, 3, 1.3, 0.7, 0.4], high: [28, 4, 1.5, 0.3, 0.2] },
  12: { low: [10, 3, 1.6, 1.4, 1.1, 1, 0.45], medium: [33, 11, 4, 2, 1.1, 0.55, 0.3], high: [170, 24, 7.5, 2, 0.7, 0.2, 0.2] },
  16: { low: [16, 9, 2, 1.4, 1.4, 1.2, 1.1, 1, 0.45], medium: [110, 41, 10, 5, 3, 1.5, 1, 0.45, 0.3], high: [1000, 130, 24, 8.5, 4, 2, 0.2, 0.2, 0.2] } };
export const PLINKO = { rows: [8, 12, 16], risks: ['low', 'medium', 'high'], bets: [10, 50, 100, 250, 1000], min: 10, max: 1000 };
export const plinkoTable = (rows, risk) => { const h = PL_HALF[rows]?.[risk]; return h ? [...h, ...h.slice(0, -1).reverse()] : null; };
export function plinkoDrop(state, bet, rows, risk) {
  const tab = plinkoTable(rows, risk); if (!tab || !PLINKO.bets.includes(bet)) return fail('');
  const bad = checkStakes(state, bet, { min: PLINKO.min, max: PLINKO.max }); if (bad) return bad;
  stake(state, bet); const r = rngFor(state, 'plinko'), path = []; let k = 0;
  for (let i = 0; i < rows; i++) { const right = r() < 0.5; path.push(right ? 1 : 0); k += right ? 1 : 0; }
  const mult = tab[k], won = r2(bet * mult); if (won > 0) payout(state, won);
  return { ok: true, msg: '', path, slot: k, mult, won, bet };
}
// at the counter: every ball you hold back into money
export function pkCash(state) {
  const P = pkState(state); if (!P.balls) return fail('No balls to cash');
  const got = r2(P.balls * PK.ballValue); payout(state, got); P.balls = 0; P.fever = 0;
  return { ok: true, msg: '', got };
}

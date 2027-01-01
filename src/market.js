// The market: a lane of stalls an hour's walk down the track. Your stall sells to the shoppers who pass while you stand
// there, at full price with no daily order and a tip on top; the other stalls sell seeds from elsewhere and hardware
// on the spot. Pure rules; sim.js ticks it and game.js draws it. Nothing here touches the farm's tiles.
import { placeHcart } from './hcart.js';   // Build 805
import { dueCake, startCake, endCake, cakeComing } from './cakeorder.js';   // Build 836
import { LOOKS, dueCaller, dueBuyer, startCaller, endCaller, callerTick } from './dealer.js';   // Build 761
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';
import { addItem, removeFromSlot, hasRoom, makeInventory, itemKey, isFood, itemName } from './items.js';
import { salePrice, formatMoney, SELLABLE, listPrice, earn, tally } from './economy.js';
import { fertGrade, STAT_LABEL, GRADE_NUMERAL } from './fertiliser.js';
import { WILD_BASES, WILD_NAMES, STARTER_KEYS } from './genetics.js';
import { seedSpecies } from './catalog.js';
import { creditMove } from './bank.js';
import { known, addKnown, knownPatience } from './known.js';   // Build 757

const MIN_PER_DAY = 1440;
const hourOf = s => (s.minutes % MIN_PER_DAY) / 60;
const dayOf = s => Math.floor(s.minutes / MIN_PER_DAY) + 1;
const fail = msg => ({ ok: false, msg });

// The square, in tiles (Build 69). Cobbles inside a ring of trees, a fountain in the middle, the track in through a gate at
// the bottom. Three stalls face south across the top: the seed merchant, your tent (four wide, a chest in the back you
// can stand beside), the hardware stall. Shoppers come in at the gate, walk the round past every stall, buy at your
// counter when they pass it, and leave the way they came. You walk anywhere the cobbles and grass allow, behind the
// stalls included.
// Sized to sit whole on a normal screen at the game's scale (18 × 12 tiles), so the camera never has to follow you here.
// Build 120: a bigger square, every stall in a ring facing the fountain. Your tent at the top, the seed merchant and the
// hardware stall either side of it, two more farmers' stalls on the flanks (bakery, flowers) and two across the bottom
// either side of the gate (dairy, honey), seen from behind as they face the fountain. Two long benches look at it too.
export const MARKET = {
  w: 52, h: 14,   // Build 729: and on past the racecourse to the fish market   // Build 333: wider, for the butcher's lane past the trees on the right (Build 452: longer, for the ice cream store)
  stalls: { seeds: { x: 4, y: 4, w: 2, key: 'seeds', name: 'Seed merchant' }, yours: { x: 9, y: 4, w: 3, key: 'yours', name: 'Your stall' }, hardware: { x: 16, y: 4, w: 2, key: 'hardware', name: 'Hardware' } },   // Build 127: yours is an open stall, its counter on row 4
  deco: [   // other people's stalls: scenery. Each pitch has its regulars; see stallsToday for who is there on a given day
    { x: 13.7, y: 4, home: 'greengrocer', vendor: 6 },   // Build 135: real goods on every stall; Build 226: the greengrocer moved up beside the hardware stall, where the Exchange's kiosk stood; the dried-goods pitch gave way to the Exchange (dried goods still come as a visitor)
    { x: 18, y: 7, home: 'fruit', vendor: 7 },
    { x: 16, y: 10, home: 'secondhand', vendor: 9, back: true },
    { x: 2, y: 4, home: 'compost', vendor: 10, fixed: true, spot: { at: [3, 6.5], via: [6.9, 6.6], ring: 0 } },   // Build 132: the compost sellers, beside the seed merchant; always here: their prices are the going rate
  ],
  fountain: { x: 9, y: 6, w: 4, h: 3 },                      // Build 127: four tiles wide, two bowls
  board: { x: 15.6, y: 7.9, w: 2.1, h: 1 },                  // Build 757: the town's notice board, right of the fountain
  xmasTree: { x: 18.15, y: 5 },                              // Build 760: at Christmas, right of the hardware stall (it stood where the computer is now)
  computer: { x: 7.05, y: 4, w: 1.5, h: 1 },                 // Build 760: a desk with a computer, on the left of your stall
  store: { x: 12, y: 4 },                                    // the chest, on the ground beside your counter
  seats: [{ x: 6, y: 10, w: 3, face: 'up' }, { x: 13, y: 10, w: 3, face: 'up' }, { x: 23, y: 11, w: 2, face: 'up' }],   // Build 333: a bench on the lane, looking at the shop   // three-seat benches below the fountain, looking at it
  gate: { x: 10, w: 2, y0: 12 },                             // the track into the square, from the bottom edge
  homeSign: { x: 13, y: 12 },                                // beside the gate, off the shoppers' round
  start: { x: 11, y: 11.5 },
  paved: { x0: 2, x1: 19, y0: 2, y1: 11 },                   // the cobbles
  cellar: { x: 19.5, y: 4, w: 2, h: 2, door: { x: 20.47, y: 5.2 }, out: { x: 20.35, y: 6.55 } },   /* Build 150/151: out where a body fits, clear of the fruit stall */   // Build 138: the steps down to the Root Cellar, in a mound through a gap in the trees on the right; Build 143: walk up into its door
  // Build 127: the ring the shoppers walk between their errands, round the fountain: NW, your counter, NE, SE, bottom, SW
  ring: [[7.5, 5.4], [10.5, 5.6], [14, 5.4], [14.5, 9.4], [11, 9.4], [7, 9.4]],
  entry: [11, 11.3], spawn: [11, 13.6],
  bounds: { x0: 1.0, x1: 51.0, y0: 1.9, y1: 12.7 },   // Build 151: out to the tree trunks round the square (Build 333: and the lane's)
  // Build 333: the butcher's lane, through a gap in the trees on the square's right: the shop facing it, a bench, a sign at the gap
  lane: { x0: 20, x1: 50, y0: 9, y1: 10 }, gap: { x: 21, y0: 9, y1: 10 },
  butcher: { x: 23.2, y: 3.6, w: 5, h: 4.4, door: { x: 27.1, y: 7.75 }, out: { x: 27.1, y: 8.55 } },   // Build 343: the door where it is drawn
  laneSign: { x: 22.4, y: 8.3 },   // Build 498: by the shop's corner (it stood at the gap in the trees, far from the shop)
  icetruck: { x: 36.9, y: 8.4, w: 4, h: 2.35, hatch: { x: 39.3, y: 11.3 } },   // Build 454: bigger, further along   // Build 451: the ice cream truck's pitch, at the dead end of the butcher's lane; customers stand on the grass in front of its hatch (Build 452: the lane longer, past the store)
  icestore: { x: 29.6, y: 3.6, w: 5, h: 4.4, door: { x: 32.1, y: 7.75 }, out: { x: 32.1, y: 8.55 } },   // Build 452: the ice cream store (a plot to let till it is built), past the butcher's
  course: { x: 35.2, y: 2.75, w: 7, h: 5, door: { x: 38.7, y: 7.75 }, out: { x: 38.7, y: 8.55 } },   // Build 479: the racecourse at the lane's end (487: its stadium front, past the ice cream store, over the truck's pitch; walk up into the middle arch)
  fishmkt: { x: 43.2, y: 3.0, w: 7, h: 4.8, door: { x: 46.7, y: 7.75 }, out: { x: 46.7, y: 8.55 } },   // Build 729: the fish market's shed, its middle bay open
  exchange: { x: 1.2, y: 6.9, w: 4.75, h: 4.5, door: { x: 3.575, y: 11.45 }, out: { x: 3.575, y: 12.05 } },   // Build 226: bigger, on the square's left side   // Build 216: the Exchange's kiosk; Build 222: its own building, between your stall and the hardware stall (walk up into its door)
};
function stallFoot(x, y, back = false) { return { x: x + 0.05, y: y - 0.2, w: 1.9, h: back ? 1.55 : 1.2 }; }   // (a stall seen from behind has its keeper on our side)
const BLOCKED = [
  { x: 19.5, y: 4, w: 2, h: 2 },   // the cellar's mound
  { x: 1.2, y: 7.2, w: 4.75, h: 4.2 },   // Build 226: the Exchange, steps and all
  { x: 35.2, y: 2.75, w: 7, h: 5 },   // Build 487: the racecourse's stadium front
  { x: MARKET.fountain.x, y: 7.75, w: MARKET.fountain.w, h: 1.35 },   // Build 142: the fountain stands in its basin: the ground behind it, by the column, is open
  // Build 151: a stall stands where its counter and keeper are, not where its awning hangs: walk right up to the front
  ...['seeds', 'hardware'].map(k => stallFoot(MARKET.stalls[k].x, MARKET.stalls[k].y)),   // the merchants' stalls
  ...MARKET.deco.map(d => stallFoot(d.x, d.y, d.back)),
  { x: MARKET.board.x, y: MARKET.board.y + 0.5, w: MARKET.board.w, h: 0.5 },   // Build 757
  { x: MARKET.computer.x, y: MARKET.computer.y + 0.4, w: MARKET.computer.w, h: 0.6 },   // Build 760
  { x: 9, y: 4, w: 3, h: 1 }, { ...MARKET.store, w: 1, h: 1 },   // your counter and the chest beside it: nothing else of the stall is in the way
  ...MARKET.seats.map(s => ({ x: s.x, y: s.y, w: s.w || 1, h: 1 })), { ...MARKET.homeSign, w: 1, h: 1 },
  { x: 20.9, y: 0, w: 1.2, h: MARKET.gap.y0 }, { x: 20.9, y: MARKET.gap.y1 + 1, w: 1.2, h: 4 },   // Build 333: the trees between the square and the lane, but for the gap
  { x: MARKET.butcher.x, y: MARKET.butcher.y, w: MARKET.butcher.w, h: MARKET.butcher.h - 0.4 }, { x: MARKET.laneSign.x, y: MARKET.laneSign.y, w: 1, h: 1 },
  { x: MARKET.icestore.x, y: MARKET.icestore.y, w: MARKET.icestore.w, h: MARKET.icestore.h - 0.4 },   // Build 452
  { x: MARKET.fishmkt.x, y: MARKET.fishmkt.y, w: MARKET.fishmkt.w, h: MARKET.fishmkt.h - 0.4 }, { x: 42.6, y: 7.9, w: 1.1, h: 0.5 }, { x: 50.0, y: 8.0, w: 1.0, h: 0.5 },   // Build 729: the shed, its crates and boxes
];
// Build 121/135: what the other stalls can be (sprite variant, name, a line, what they sell). Everything on them is a
// real thing in the game, to buy to use, or to sell on at your stall: anything but bred crops.
export const STALL_THEMES = {
  greengrocer: { variant: 3, name: 'Greengrocer', sub: 'Fresh crops from the farms round about.', goods: 'crops' },
  fruit: { variant: 4, name: 'Fruit and flowers', sub: 'Fruit, berries and flowers from the farms round about.', goods: 'fruit' },
  dried: { variant: 5, name: 'Dried goods', sub: 'Crops dried on the farms round about.', goods: 'dried' },
  secondhand: { variant: 7, name: 'Surplus', sub: 'Leftovers from the hardware stall\'s last delivery: the same goods, cheaper, while they last.', goods: 'used' },   // Build 159: surplus, not "used": they're the same as new
  valley: { variant: 8, name: 'Valley farm stand', sub: 'A grower from over the hills, with crops you may not have seen.', goods: 'valley' },
  compost: { variant: 10, name: 'Compost sellers', sub: 'Sacks of compost from the allotments.', fixed: true, goods: 'compost' },
};
// Who has each pitch today: mostly its regulars, but about one day in four someone else turns up with another stall.
// Decided by the farm and the day, so walking out and back does not change it.
export function stallsToday(state) {
  const day = dayOf(state), themes = Object.keys(STALL_THEMES).filter(t => !STALL_THEMES[t].fixed), rolls = MARKET.deco.map((d, i) => makeRng((state.seed || 1) ^ hashString(`pitch${i}:${day}`)));
  const visiting = rolls.map((r, i) => r.chance(0.25) && !MARKET.deco[i].fixed), inSquare = new Set(MARKET.deco.filter((d, i) => !visiting[i]).map(d => d.home));
  return MARKET.deco.map((d, i) => {
    const r = rolls[i], visitor = visiting[i];
    const theme = visitor ? r.pick(themes.filter(t => !inSquare.has(t))) : d.home, T = STALL_THEMES[theme];   // a visitor brings something not already in the square
    inSquare.add(theme);
    const sub = (theme === 'compost' ? `${T.sub} Today: ${compostRates(state).map((p, k) => ['I', 'II', 'III'][k] + ' ' + formatMoney(p)).join(' · ')} a bag.` : visitor ? `${T.sub} Not the usual stall on this pitch.` : T.sub) + ' Click to buy.';
    return { ...d, theme, goods: T.goods, variant: T.variant, vendor: visitor ? 6 + ((d.vendor - 6 + 1 + r.int(0, 4)) % 6) : d.vendor, name: T.name, sub, visitor };
  });
}
export const FAMILIES = ['root', 'gourd', 'vine', 'grain', 'bush', 'flower'];
export const stallFront = key => { const st = MARKET.stalls[key]; return { x: st.x + st.w / 2, y: st.y + 2.5 }; };   // where a shopper stands to buy
export const paved = (x, y) => { const P = MARKET.paved, L = MARKET.lane, B = MARKET.butcher; return (x >= P.x0 && x <= P.x1 && y >= P.y0 && y <= P.y1) || (x >= L.x0 && x <= L.x1 && y >= L.y0 && y <= L.y1) || (x >= B.x + 2 && x <= B.x + 4 && y >= 8 && y < 9); };   // Build 333: and the lane, a step up to the shop's door

export function makeMarket() {
  return { at: false, counter: makeInventory(CONFIG.market.counterSlots), store: makeInventory(CONFIG.market.storeSlots), npcs: [], nextAt: null, count: 0, farmPos: null,
    today: { day: 0, sold: 0, money: 0, tips: 0, visitors: 0 }, lifetime: { sold: 0, money: 0, trips: 0 }, events: [], layout127: true, vault220: true };   // Build 152: a new market is the current square (the old move-to-the-gate step is for older saves)
}
export function ensureMarket(state) { if (!state.market) state.market = makeMarket(); const m = state.market;
  if (m.haggle && m.haggle.npc == null) { m.deals = { ...m.haggle, ...(m.deals || {}) }; m.haggle = null; }   // Build 137: a save from 129–136 kept the merchants' bargains where the shopper's goes
  m.events = m.events || []; m.lifetime = m.lifetime || { sold: 0, money: 0, trips: 0 }; m.store = m.store || makeInventory(CONFIG.market.storeSlots); return m; }
export const marketOpen = state => { const h = hourOf(state); return h >= CONFIG.market.open && h < CONFIG.market.close; };
export const PITCH = { truck: false };   // Build 451: whether the ice cream truck stands on its pitch (set as the game runs)
export function walkable(x, y) { const b = MARKET.bounds; if (PITCH.truck) { const k = MARKET.icetruck; if (x >= k.x && x < k.x + k.w && y >= k.y + 0.3 && y < k.y + k.h + 0.2) return false; } if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) return false; return !BLOCKED.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h); }

// Leaving and arriving. sim.travel wraps these around the hour's walk.
export function depart(state, dest) {
  const m = ensureMarket(state);
  if (dest === 'market' && m.at) return fail('You are here');
  if (dest === 'farm' && m.room === 'fish') m.room = 'square';   // Build 729
  if (dest === 'farm' && !m.at) return fail('You are home');
  // Build 666: a horse under you comes along (riding stays in the state), at a trot: horses.rideMinutes, not the hour
  if (state.carrying && state.carrying !== 'birds' && !(state.carrying === 'thing' && ['cask', 'tub'].includes(state.carriedThing?.kind))) return fail('Put down what you carry first');   // Build 729: and a tub of fish, for the fish market   // Build 336: a crate of birds comes along (657: a cask for the bar too)
  if (dest === 'market' && state.weather?.closed && state.weather.day === dayOf(state)) return fail({ gale: 'The road is closed today: a gale has brought trees down. Try tomorrow.', blizzard: 'The road is closed today: a blizzard has buried it. Try tomorrow.', ice: 'The road is closed today: it\'s sheet ice. Try tomorrow.' }[state.weather.closed] || 'The road is closed today.');   // Build 168: going home is always allowed
  // Build 143: no longer too late to go: the square shuts at six, but the Root Cellar under it never does
  if (dest === 'market') m.farmPos = { x: state.player.x, y: state.player.y, dir: state.player.dir };
  { const B = state.barrow; if (B?.held || (dest === 'farm' && B?.doorDrop && B.at === 'market' && !B.busy && B.by == null)) B.going = state.actor ?? true; }   // Build 331: the barrow in your hands comes along (one let go of stays where it is). Build 708 (Cillian: it kept vanishing at the market): one a door took from your hands comes home with you too
  if (state.hcart?.held && state.riding) state.hcart.going = state.actor ?? true;   // Build 805: the cart behind your horse
  if (state.forklift?.mounted) state.forklift.going = true;   // Build 474: and the forklift you sit on, with what is on its forks (it used to be left behind)
  return { ok: true, msg: '' };
}
// Build 226: a night spent at the market (you passed out there): the square starts a fresh day round you, the stall shut
export function wakeHere(state) {
  const m = ensureMarket(state); m.npcs = []; m.nextAt = null; m.haggle = m.caller = m.cake = null; m.open = false;
  if (m.today.day !== dayOf(state)) closeDay(m, state), m.today = { day: dayOf(state), fee: 0, spent: 0, spentTrade: 0, sold: 0, money: 0, tips: 0, visitors: 0 };
}
// Build 289: shared: in co-op someone else is already at the market (arriving) or still there (leaving), so its day goes on
// as it is (the shoppers, the stall, a bargain going): only this farmer comes or goes
export function arrive(state, dest, shared = false) {
  /* Build 788 (Cillian: the barrow was left at home in multiplayer): only the one who took it ends its trip. Whoever arrived first used to clear `going`, and a load makes its pusher the slower one, so it was nearly always left */
  const B = state.barrow, mineB = !!B?.going && (!!B.held || B.going === (state.actor ?? true)), bring = mineB && (!!B.held || (!!B.doorDrop && !B.busy && B.by == null)); if (mineB) { delete B.going; if (bring) delete B.doorDrop; } const F = state.forklift, bringF = !!F?.mounted && !!F.going; if (bringF) delete F.going;   // Build 639: in your hands or under you they come, let go of they stay, as before 636. Cillian: no forced return
  const H = state.hcart, bringH = !!H?.going && !!H.held; if (bringH) delete H.going;   // Build 805
  arriveAt(state, dest, shared);
  if (bringH) { if (dest === 'market') H.at = 'market'; else delete H.at; placeHcart(H, state.player); }
  if (bring) { if (dest === 'market') B.at = 'market'; else delete B.at; B.x = B.held ? state.player.x - 0.5 : Math.round(state.player.x) + 1; B.y = B.held ? state.player.y : Math.round(state.player.y); B.dx = null; }   // Build 331: brought along, it stands where you arrive, in your hands (636: or beside you)
  if (bringF) { if (dest === 'market') F.at = 'market'; else delete F.at; F.x = F.mounted ? state.player.x - 0.5 : Math.round(state.player.x) - 2; F.y = F.mounted ? state.player.y - 0.5 : Math.round(state.player.y); F.face = state.player.dir; }   // Build 474: the forklift under you, where you arrive (636: or beside you)
}
function arriveAt(state, dest, shared) {
  const m = ensureMarket(state);
  if (shared) {
    if (dest === 'market') { m.at = true; m.room = 'square'; state.player.x = MARKET.start.x; state.player.y = MARKET.start.y; state.player.dir = 'up'; }
    else { m.at = false; m.room = 'square'; const p = m.farmPos; if (p) { state.player.x = p.x; state.player.y = p.y; state.player.dir = p.dir; } }
    return;
  }
  m.haggle = m.caller = m.cake = null; m.open = false; m.room = 'square';   // Build 132: you open the stall yourself each visit; Build 138: you arrive in the square, not the cellar
  if (dest === 'market') { m.at = true; m.npcs = []; m.nextAt = null; m.lifetime.trips++; if (m.today.day !== dayOf(state)) closeDay(m, state), m.today = { day: dayOf(state), fee: 0, spent: 0, spentTrade: 0, sold: 0, money: 0, tips: 0, visitors: 0 }; state.player.x = MARKET.start.x; state.player.y = MARKET.start.y; state.player.dir = 'up'; }
  else { m.at = false; m.npcs = []; const p = m.farmPos; if (p) { state.player.x = p.x; state.player.y = p.y; state.player.dir = p.dir; } }
}

// The counter: a stack from your pockets goes on it, `n` of it (Build 171; all by default); click it to take it back.
export function stock(state, slotIndex, n = Infinity) {
  const m = ensureMarket(state), it = state.inventory.slots[slotIndex];
  if (!it) return fail(''); if (!state.unlocks?.stall) return fail(STALL_LOCKED());   // Build 237
  if (!sellable(it)) return fail(it.kind === 'dish' ? 'Kitchen food goes on the grocer\'s van, not the stall' : 'Crops, dried goods, seeds, compost and your old machines sell here');
  const put = Math.min(n, it.qty), left = addItem(m.counter, { ...it, qty: put }); const moved = put - left;
  if (!moved) return fail('The counter is full');
  removeFromSlot(state.inventory, slotIndex, moved);
  return { ok: true, msg: '', float: `${moved} on the counter`, moved };
}
export function takeBack(state, counterIndex) {
  const m = ensureMarket(state), it = m.counter.slots[counterIndex]; if (!it) return fail('');
  const left = addItem(state.inventory, { ...it }); const moved = it.qty - left;
  if (!moved) return fail('Your pockets are full');
  removeFromSlot(m.counter, counterIndex, moved);
  return { ok: true, msg: '', moved };
}
export const counterCount = state => ensureMarket(state).counter.slots.reduce((n, it) => n + (it ? it.qty : 0), 0);

// Shoppers: while you are at the market and it is open, one comes in at the gate every few minutes. Each wants a kind of
// food (or anything). They walk the round, a few legs of it clockwise or the other way, pausing at a corner now and
// then; when they pass your counter they buy one or two of what matches, or of anything half the time, at full price
// plus a tip; nothing on the counter, they glance and go. Then back to the gate. Everything that happens is pushed to
// m.events for the screen (floats, bubbles) and forgotten by the next tick.
export function spawnShopper(state, want) {
  const m = ensureMarket(state), C = CONFIG.market, r = makeRng(state.seed ^ hashString('shopper' + m.count));
  if (want === undefined) want = r.chance(C.wantChance) ? (r.chance(CONFIG.dried.wantChance) ? 'dried' : r.chance(C.sell.gardenerChance) ? r.pick(['seeds', 'compost']) : r.pick(FAMILIES)) : null;
  // Build 127: an errand list: your stall (most of them), a stall or two of the others, maybe a sit or a look at the fountain
  const others = ['seeds', 'hardware', ...MARKET.deco.map((d, i) => 'deco' + i)], plan = [];
  if (r.chance(0.45)) plan.push(r.pick(others));   // Build 757 (Cillian: too many, all on one path): most come for you and go home; it was one or two stalls each, half of them a sit as well
  if (r.chance(0.12)) plan.push('sit'); if (r.chance(0.1)) plan.push('fountain'); if (!plan.length && r.chance(0.15)) plan.push(r.pick(others));
  for (let i = plan.length - 1; i > 0; i--) { const j = r.int(0, i); [plan[i], plan[j]] = [plan[j], plan[i]]; }
  if (r.chance(0.85)) plan.splice(r.int(0, Math.min(1, plan.length)), 0, 'yours');
  const n = { id: m.count, x: MARKET.spawn[0], y: MARKET.spawn[1], dir: 'up', want, phase: 'in', t: 0, variant: r.int(0, 5), lane: Math.round((r() * 2 - 1) * 100) / 100, qty: r.chance(C.sell.bulkChance + C.sell.rep.bulkRep * (m.rep || 0) / 100) ? r.int(C.sell.many[0], bigMax(state)) : r.int(C.sell.few[0], C.sell.few[1]), bubble: null, plan, route: [], ri: 4, spot: null, stage: 0, shopped: false };
  m.npcs.push(n); m.count++; m.today.visitors++;
  return n;
}
// Build 761: someone with a picture for you: straight to your counter (the auction house with a guard), and home again
function bringArt(state, o) {
  const m = state.market, L = LOOKS[o.look], n = spawnShopper(state, null); n.plan = ['yours']; n.art = o; n.lane = 0; n.qty = 1; if (L.variant != null) n.variant = L.variant;
  if (L.guard != null) { const g = spawnShopper(state, null); g.plan = ['yours']; g.lane = 0.5; g.x += 0.8; g.y += 0.6; g.variant = L.guard; g.guard = n.id; }
}
// Build 836: someone who wants a cake made, and someone come to collect theirs: they stand at the end of your counter till it shuts
function bringCakes(state) {
  const m = state.market, o = dueCake(state); if (o) { const n = spawnShopper(state, null); n.plan = ['yours']; n.cakeAsk = o; n.lane = 0; n.qty = 1; n.variant = o.look; }
  for (const q of cakeComing(state)) { const n = spawnShopper(state, null); n.plan = ['cake']; n.cakeFor = q.id; n.lane = 0; n.variant = q.look; }
}
// one step toward a point; true when there
function walkTo(n, [tx, ty], step) {
  const dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy);
  if (d <= step) { n.x = tx; n.y = ty; return true; }
  n.x += dx / d * step; n.y += dy / d * step;
  n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  return false;
}
// The bench seats: where you sit, the ring point it is reached from
export const seatsOf = (all = false) => MARKET.seats.map((b, bi) => [b, bi]).filter(([b]) => all || b.x < 20).flatMap(([b, bi]) => Array.from({ length: b.w }, (_, k) => ({ x: b.x + k + 0.5, y: b.y + 0.35, ring: bi === 0 ? 5 : 3, bench: bi })));   // Build 333: shoppers keep to the square
// Where an errand goes: where to stand, which ring point it is reached from, which way to face, for how long
function spotFor(state, key, taken) {
  const R = MARKET.ring;
  if (key === 'yours') return { at: R[1], ring: 1, face: 'up', mins: CONFIG.market.pauseMinutes, buy: true };
  if (key === 'cake') { const at = [[12.6, 5.75], [8.7, 5.75], [12.6, 6.6], [8.7, 6.6]], used = new Set((state.market?.npcs || []).filter(q => q.cakeFor && q.spot).map(q => q.spot.k)), k = Math.max(0, at.findIndex((_, i) => !used.has(i))); return { at: [...at[k]], k, ring: 1, face: 'up', mins: 1e6 }; }   // Build 836
  if (key === 'seeds') return { at: [5, 6.5], via: [6.9, 6.6], ring: 0, face: 'up', mins: 3 };   // via: step in front first, clear of the stall's corner
  if (key === 'hardware') return { at: [17, 6.5], via: [14.7, 6.6], ring: 2, face: 'up', mins: 3 };
  if (key.startsWith('deco')) { const d = MARKET.deco[+key.slice(4)]; if (d.spot) return { ...d.spot, at: [...d.spot.at], face: 'up', mins: 3 }; return d.back ? { at: [d.x + 1, d.y - 0.6], ring: d.x < 11 ? 5 : 3, face: 'down', mins: 3 } : { at: [d.x + 1, d.y + 1.6], ring: d.x < 11 ? 5 : 3, face: 'up', mins: 3 }; }
  if (key === 'fountain') return { at: [10.5, 9.4], ring: 4, face: 'up', mins: 2 };
  if (key === 'sit') { const free = seatsOf().filter(q => !taken.has(`${q.x},${q.y}`)); if (!free.length) return null; const q = free[(state.minutes | 0) % free.length]; return { at: [q.x, q.y], via: [q.x, 9.4], ring: q.ring, face: 'up', mins: 6, seat: `${q.x},${q.y}` }; }
  return null;
}
// Build 757: a point of the ring as this shopper walks it: each keeps a lane of its own, wide where the square is open
const lanePt = (n, i) => { const [x, y] = MARKET.ring[i], l = n.lane || 0, side = i === 0 || i === 5 ? -1 : i === 2 || i === 3 ? 1 : 0; return [x + (side ? side * l * 0.75 : l * 0.9), y + (y < 7 ? 0.35 + l * 0.45 : l * 0.22)]; };
const ringPathOf = (n, to) => ringIdx(n.ri, to).map(i => lanePt(n, i));
// along the ring from one point to another, the shorter way round, as the points' numbers
function ringIdx(from, to) { const L = MARKET.ring.length, cw = (to - from + L) % L, ccw = (from - to + L) % L, d = cw <= ccw ? 1 : -1, out = []; for (let i = from; i !== to; ) { i = (i + d + L) % L; out.push(i); } return out; }
export const seatTaken = state => { const set = new Set(); for (const n of state.market?.npcs || []) if (n.spot?.seat) set.add(n.spot.seat); if (state.player.sit) set.add(state.player.sit); return set; };
function nextErrand(state, n) {
  while (n.plan.length) {
    const key = n.plan.shift(), spot = spotFor(state, key, seatTaken(state)); if (!spot || (spot.buy && (n.shopped || !state.market.open))) continue;   // Build 132: a shut stall is not on anyone's list
    if (!spot.seat && key !== 'cake') { const k = (n.id % 3) - 1; spot.at = [spot.at[0] + k * 0.55, spot.at[1] + (n.id % 2) * 0.25]; }   // side by side, not on top of each other
    n.spot = spot; n.route = [...ringPathOf(n, spot.ring), ...(spot.via ? [spot.via] : []), spot.at]; n.phase = 'walk'; return;
  }
  n.spot = null; n.route = [...ringPathOf(n, 4), [MARKET.entry[0] + (n.lane || 0) * 0.6, MARKET.entry[1]], [MARKET.spawn[0] + (n.lane || 0) * 0.6, MARKET.spawn[1]]]; n.phase = 'out';   // home, by the gate
}
// Build 789 (Cillian: one customer each): whoever answers a caller or a haggler has them (`by`, their slot, 0 the host or solo) till
// it is settled; they talk to nobody else meanwhile. `folk`: who is at the market now (the game says, each tick)
export const meAt = state => state.actorSlot ?? 0;
const folkOf = m => m.folk?.length ? m.folk : [0];
export const talking = (m, k) => (m.cake?.by ?? -1) === k ? 'cake' : (m.caller?.by ?? -1) === k ? 'caller' : (m.haggle?.by ?? -1) === k ? 'haggle' : null;
export const someoneFree = state => { const m = ensureMarket(state); return folkOf(m).some(k => !talking(m, k)); };
function talkTick(state) {
  const m = state.market, now = state.minutes, F = folkOf(m), c = m.caller, h = m.haggle;
  if (c?.by != null) { if (!F.includes(c.by)) c.by = null; c.until = now + CONFIG.art.deal.wait; }   /* talked to, they wait as long as it takes: looking a picture up is slow */
  { const q = m.cake; if (q?.by != null) { if (!F.includes(q.by)) q.by = null; q.until = now + CONFIG.art.deal.wait; } }   // Build 836
  if (h?.by != null && !F.includes(h.by)) { h.by = null; h.until = now + CONFIG.market.sell.waitMinutes; }
  if (h && h.by == null && !someoneFree(state)) h.until = Math.max(h.until, now + CONFIG.market.sell.waitMinutes);   /* nobody free to answer: they stand and wait */
}
export function marketTick(state, dtMinutes) {
  const m = ensureMarket(state); if (!m.at) return;
  const C = CONFIG.market, now = state.minutes;
  if (marketOpen(state)) {
    const k = crowd(state).mult;   // Build 133: reputation and a good counter bring them faster
    if (m.nextAt == null) { const r = makeRng(state.seed ^ hashString('shopper' + m.count)); m.nextAt = now + r.range(C.arrivalMinutes[0], C.arrivalMinutes[1]) / k; }
    if (now >= m.nextAt) { spawnShopper(state); const r = makeRng(state.seed ^ hashString('next' + m.count)); m.nextAt = now + r.range(C.arrivalMinutes[0], C.arrivalMinutes[1]) / k; }
  } else m.nextAt = null;
  talkTick(state);
  if (m.cake && (now >= m.cake.until || !m.npcs.some(n => n.id === m.cake.npc))) endCake(state, 'walk', '"I can\'t wait all day."'); if (marketOpen(state)) bringCakes(state);   // Build 836
  { const o = marketOpen(state) && !m.cake && !m.npcs.some(n => n.cakeAsk) && (dueCaller(state) || dueBuyer(state)); if (o) bringArt(state, o); } callerTick(state);   // Build 761
  if (m.haggle && (now >= m.haggle.until || !haggler(state))) endHaggle(state, haggler(state), 'walk', '"Never mind."');   // Build 131: they waited long enough
  if (m.haggle && !m.counter.slots.some(it => it && itemKey(it) === m.haggle.key)) endHaggle(state, haggler(state), 'walk', '"Oh, it\'s gone."');   // Build 182: taken back: no more bargaining over it
  const keep = [];
  for (const n of m.npcs) {
    if (!n.plan) { n.plan = []; n.route = [MARKET.entry, MARKET.spawn]; n.phase = 'out'; }   // a shopper from before Build 127: off home
    const step = C.laneSpeed * dtMinutes;
    if (n.phase === 'in') { if (walkTo(n, n.stage ? lanePt(n, 4) : [MARKET.entry[0] + (n.lane || 0) * 0.6, MARKET.entry[1]], step)) { if (n.stage) { n.ri = 4; nextErrand(state, n); } else n.stage = 1; } }
    else if (n.phase === 'walk' || n.phase === 'out') {
      if (n.route.length && walkTo(n, n.route[0], step)) n.route.shift();
      if (!n.route.length) {
        if (n.phase === 'out') continue;   // through the gate and gone
        n.phase = 'do'; n.t = 0; n.dir = n.spot.face; if (n.cakeFor) n.bubble = { kind: 'cake' }; if (n.spot.buy) { n.shopped = true; if (n.cakeAsk && m.open && !m.cake) startCake(state, n); else if (n.art && m.open && !m.caller) startCaller(state, n); else if (n.guard == null) buy(state, n); }
      }
    }
    else if (n.phase === 'do') {
      if (m.haggle?.npc === n.id || m.caller?.npc === n.id || m.cake?.npc === n.id || (n.guard != null && m.npcs.some(q => q.id === n.guard && q.phase !== 'out'))) { keep.push(n); continue; }   // Build 131: bargaining: they wait for your answer
      n.t += dtMinutes;
      if (n.t >= n.spot.mins || (n.spot.k != null && !n.cakeFor)) { n.bubble = null; const sp = n.spot; n.ri = sp.ring; nextErrand(state, n); n.route.unshift(lanePt(n, sp.ring)); if (sp.via) n.route.unshift(sp.via); }   // back to the round first (off the bench first), so nobody cuts a stall's corner
    }
    keep.push(n);
  }
  m.npcs = keep;
}
// a shopper sitting on a bench right now (for drawing)
export const sitting = n => n.phase === 'do' && !!n.spot?.seat;
// Build 131: what sells at your stall, what a thing is worth there, and the price you have put on it
export const sellable = it => isFood(it) || it?.kind === 'seed' || it?.kind === 'fert' || SELLABLE.includes(it?.kind);
// Build 171: your own machines, second-hand: a shopper pays up to this share of the list price, more than the cart's half
export const isUsed = it => SELLABLE.includes(it?.kind);
const r2 = v => Math.round(v * 100) / 100;
// what the compost sellers ask for a bag of each grade today
export const compostRates = state => { const S = CONFIG.market.sell, r = makeRng((state.seed || 1) ^ hashString('compost' + dayOf(state))); return S.compostRate.map(p => r2(p * (1 + r.range(-S.compostSwing, S.compostSwing)))); };
export function worth(state, it) {
  if (isUsed(it)) return r2(listPrice(it) * CONFIG.market.sell.usedWorth);
  if (it.kind === 'fert') return compostRates(state)[fertGrade(it.fert) - 1] ?? compostRates(state)[0];
  const sp = state.species[it.species]; if (!sp) return 0;
  if (it.kind === 'seed') return r2(sp.seedPrice * (sp.shop ? 1 : CONFIG.market.sell.seedPremium[sp.tier] || 1));
  return r2(salePrice(state, it));
}
export const priceOf = (state, it) => ensureMarket(state).prices?.[itemKey(it)] ?? worth(state, it);
export function setPrice(state, it, price) { const m = ensureMarket(state); m.prices = m.prices || {}; const w = worth(state, it); if (price == null || Math.abs(price - w) < 0.005) delete m.prices[itemKey(it)]; else m.prices[itemKey(it)] = Math.max(0.05, r2(price)); }
const seedWord = sp => (sp?.genome?.corm || 0) >= 0.5 ? 'corms' : 'seeds';   // Build 489: saffron is sold as corms, the seed it has
const matchesWant = (state, it, want) => want === 'dried' ? it.kind === 'product' : want === 'seeds' ? it.kind === 'seed' : want === 'compost' ? it.kind === 'fert' : isFood(it) && state.species[it.species]?.genome.family === want;
// the most this shopper would pay for one
// how keen a shopper can be on this: the range their appetite is drawn from (× worth)
export function appetiteOf(state, it) { const A = CONFIG.market.sell.appetite, sp = state.species[it.species]; return isUsed(it) ? A.used : it.kind === 'fert' ? A.fert : it.kind === 'seed' && sp?.shop ? A.shopSeed : A[sp?.tier] || A.common; }
// Of shoppers who come for one of this at this price (no fan, one at a time): what share pay outright, bargain, walk on
// Competition (Build 137): another stall selling the very same thing today, with some left: nobody pays you more than
// it asks for one. The cheapest such stall, and its price for one; null when only you have it.
export function competitor(state, it) {
  let best = null; const k = itemKey({ ...it, qty: 1 }), seen = (key, name, list) => { for (const o of list) if (itemKey({ ...o.item, qty: 1 }) === k && stockLeft(state, key, o) !== 0) { const each = r2(o.price / o.item.qty); if (!best || each < best.each) best = { each, name }; } };
  stallsToday(state).forEach((d, i) => { if (d.goods !== 'compost') seen('deco' + i, d.name, vendorOffers(state, i)); });
  if (it.kind === 'seed') seen('seeds', MARKET.stalls.seeds.name, merchantOffers(state, 'seeds'));
  return best;
}
export function priceOdds(state, it, price) {
  const w = worth(state, it), [a, b] = appetiteOf(state, it), x = price / Math.max(0.0001, w), reach = CONFIG.market.sell.reach, comp = competitor(state, it), cap = comp ? comp.each / Math.max(0.0001, w) : Infinity;
  const above = v => v > cap + 1e-9 ? 0 : Math.max(0, Math.min(1, (b - v) / (b - a)));   // share whose appetite (no more than the other stall's price) is at least v
  if (x <= 1.0001) return { pay: 1, bargain: 0, walk: 0, tip: true, comp };
  const pay = above(x), bargain = above(x / reach) - pay; return { pay, bargain, walk: 1 - pay - bargain, tip: false, comp };
}
// Reputation and the crowd (Build 133)
export const repWord = rep => rep >= 80 ? 'famous' : rep >= 55 ? 'popular' : rep >= 30 ? 'well known' : rep >= 10 ? 'known locally' : 'new here';
const tierIdx = (state, it) => it.kind === 'fert' ? 0 : Math.max(0, CONFIG.tiers.order.indexOf(state.species[it.species]?.tier));
function bumpRep(state, d) { addKnown(state, d / 100 * CONFIG.known.full); }   // Build 757: people, past the old 100 and on
export function crowd(state) {
  const m = ensureMarket(state), R = CONFIG.market.sell.rep, rep = m.rep || 0, stock = m.counter.slots.filter(Boolean);
  const kinds = new Set(stock.map(itemKey)).size, best = stock.reduce((t, it) => Math.max(t, tierIdx(state, it)), 0);
  const fromRep = 1 + R.crowd * rep / 100, fromCounter = 1 + Math.min(R.kindsMax, R.kinds * Math.max(0, kinds - 1)) + R.best * best;
  const mult = Math.min(R.crowdMax, fromRep * fromCounter), C = CONFIG.market;
  return { mult, fromRep, fromCounter, rep, kinds, best, perHour: Math.round(60 / ((C.arrivalMinutes[0] + C.arrivalMinutes[1]) / 2) * mult * 10) / 10 };
}
function topPrice(state, it, n, match, r) {
  const S = CONFIG.market.sell, a = appetiteOf(state, it);
  const top = r2(worth(state, it) * (r.range(a[0], a[1]) + (match ? S.matchAppetite : 0) + (it.q || 0) * S.starAppetite) * (1 - bulkOff(it, n))), comp = competitor(state, it);
  return comp ? Math.min(top, comp.each) : top;   // Build 137: never more than another stall asks for the same thing
}
// one sale off the counter: the money, the day's tally, the bubble and the float
function sell(state, n, slot, qty, each, tip, match) {
  const m = state.market, it = m.counter.slots[slot], total = r2(each * qty + tip);
  removeFromSlot(m.counter, slot, qty);
  state.money = r2(state.money + total);
  earn(state, 'stall', total); state.stats.sold = (state.stats.sold || 0) + qty; if (it.species) tally(state, it.species, 'sold', qty);
  m.today.sold += qty; m.today.money = r2(m.today.money + total); m.today.tips = r2(m.today.tips + tip);
  m.lifetime.sold += qty; m.lifetime.money = r2(m.lifetime.money + total);
  bumpRep(state, CONFIG.market.sell.rep.sale + CONFIG.market.sell.rep.tier * tierIdx(state, it));
  n.bubble = { kind: 'bought', species: it.species, fert: it.kind === 'fert' ? it.fert : null, seed: it.kind === 'seed', qty, match, product: it.product || null, machine: isUsed(it) ? { kind: it.kind, level: it.level || 0 } : null };
  m.events.push({ type: 'sale', total, tip, qty, species: it.species, x: n.x, y: n.y });
  return total;
}
// how many they take: crops by the one, seeds by the packet, compost by the bag (a big order: two packets or two bags)
const lots = (it, n) => it.kind === 'seed' || it.kind === 'fert' ? (n.qty > CONFIG.market.sell.few[1] ? 1 + Math.ceil(n.qty / 8) : 1) : n.qty;   // a big order: 2 packets or bags, more from a famous stall
// the biggest order a shopper might place today: grows with your reputation
export const bigMax = state => { const S = CONFIG.market.sell; return Math.round(S.many[1] * (1 + S.bigRep * (ensureMarket(state).rep || 0) / 100)); };
const unitsFor = (it, n) => Math.min(it.qty, isUsed(it) ? (['pipe', 'line', 'belt'].includes(it.kind) ? 10 : 1) : lots(it, n) * (it.kind === 'seed' ? CONFIG.market.sell.seedPacket : 1));   // Build 171: a machine at a time, pipe, line and belt by the ten
// a little off each for a big order
const bulkOff = (it, n) => { const S = CONFIG.market.sell; if (isUsed(it)) return 0; return Math.min(S.bulkMax, (lots(it, n) - 1) * (it.kind === 'seed' || it.kind === 'fert' ? S.bulk * 2 : S.bulk)); };
// Build 136: the pitch fee, paid the first time you open each day
export const pitchFee = state => { const F = CONFIG.market.sell.pitchFee; return r2(F.base + F.perRep * (ensureMarket(state).rep || 0)); };
export const feePaid = state => { const m = ensureMarket(state); return m.today.feeDay === dayOf(state); };
// The ledger (Build 136): each market day's takings, what you spent at the stalls (to trade, and on seeds and
// hardware), the fee, and what it came to. Today stays live in m.today; a new market day files it.
function closeDay(m, state = null) { const t = m.today; if (!t || !t.day || !(t.sold || t.spent || t.fee)) return; if (state && t.sold > 0) creditMove(state, CONFIG.loan.credit.stallDay); m.ledger = [...(m.ledger || []), { day: t.day, sold: t.sold || 0, money: t.money || 0, tips: t.tips || 0, fee: t.fee || 0, spent: t.spent || 0, spentTrade: t.spentTrade || 0, visitors: t.visitors || 0 }].slice(-CONFIG.market.sell.ledgerDays); }
export const dayNet = t => r2((t.money || 0) - (t.spentTrade || 0) - (t.fee || 0));   // trading: takings less what you bought to sell on and the fee
export const ledgerRows = state => { const m = ensureMarket(state); return [...(m.ledger || []), ...(m.today?.day ? [{ ...m.today, live: true }] : [])]; };
export const STALL_LOCKED = () => `Your stall needs a licence first: order one from the catalogue at the DELIVERY sign (${formatMoney(CONFIG.unlocks.stall)}). Buying here needs none`;
export function setOpen(state, open) { const m = ensureMarket(state); if (!m.at) return fail('You are not at the market'); if (open && !state.unlocks?.stall) return fail(STALL_LOCKED());
  if (open && !m.open && !feePaid(state)) { const fee = pitchFee(state); if (state.money < fee) return fail(`The pitch costs ${formatMoney(fee)} today`); state.money = r2(state.money - fee); m.today.fee = r2((m.today.fee || 0) + fee); m.today.feeDay = dayOf(state); }
  m.open = !!open; if (!open && m.haggle) endHaggle(state, haggler(state), 'walk', '"Oh, you\'re shutting."'); if (!open && m.cake) endCake(state, 'walk', '"Oh, you\'re shutting."'); if (!open && m.caller) endCaller(state, 'no', '"Oh, you\'re shutting."'); return { ok: true, msg: '' }; }
function buy(state, n) {
  const m = state.market, C = CONFIG.market, S = C.sell, r = makeRng(state.seed ^ hashString('buy' + n.id));
  const stacks = m.counter.slots.map((it, i) => ({ it, i })).filter(s => s.it && sellable(s.it) && !(m.haggle && itemKey(s.it) === m.haggle.key));   // Build 182: what someone is bargaining over is theirs till they settle
  if (!m.open) { n.bubble = { kind: 'none' }; m.events.push({ type: 'pass', x: n.x, y: n.y }); return; }   // shut: they look and go
  if (!stacks.length) { n.bubble = { kind: 'none' }; m.events.push({ type: 'pass', x: n.x, y: n.y }); return; }
  const matches = stacks.filter(s => n.want && matchesWant(state, s.it, n.want));
  let pick = null, match = false;
  if (matches.length) { pick = r.pick(matches); match = true; }
  else if (!n.want || r.chance(C.buyAnyChance)) pick = r.pick(stacks);
  if (!pick) { n.bubble = { kind: 'want', want: n.want }; m.events.push({ type: 'pass', x: n.x, y: n.y }); return; }
  const it = pick.it, qty = unitsFor(it, n), tag = priceOf(state, it), w = worth(state, it), top = topPrice(state, it, n, match, r);
  if (tag <= w + 0.001) {   // at its worth or under: bought, and a tip for a fair price, more for what they came for and for stars
    const tipRate = r.range(0, C.tipMax) + (match ? C.matchTip : 0) + (it.q || 0) * C.starTip;
    if (w > 0 && tag < w) bumpRep(state, S.rep.value * (1 - tag / w));   // Build 135: good value gets about
    sell(state, n, pick.i, qty, tag, r2(tag * qty * tipRate), match); return;
  }
  if (tag <= top) { sell(state, n, pick.i, qty, tag, 0, match); return; }   // dear, but worth it to them
  if (tag <= top * S.reach && !m.haggle) {   // too dear, but close: they stop and make you an offer
    const offer = r2(Math.max(w * (1 - bulkOff(it, n)), top * r.range(S.opening[0], S.opening[1])));   // Build 133: never under its worth (less what a big order expects off)
    m.haggle = { npc: n.id, key: itemKey(it), qty, tag, top, offer, patience: r.int(S.patience[0], S.patience[1]) + knownPatience(state), until: state.minutes + S.waitMinutes, match, rounds: 0, v: 1, line: qty > 1 ? r.pick([`"I'll take ${qty} at ${formatMoney(offer)} each?"`, `"${qty} of them, ${formatMoney(offer)} a piece?"`, `"Seeing as I'm having ${qty}: ${formatMoney(offer)} each?"`]) : r.pick([`"Would you take ${formatMoney(offer)}?"`, `"${formatMoney(tag)}? I'll give you ${formatMoney(offer)}."`, `"Bit steep. ${formatMoney(offer)}?"`]) };
    n.bubble = { kind: 'offer' }; return;
  }
  n.bubble = { kind: 'dear' }; m.events.push({ type: 'pass', x: n.x, y: n.y }); if (tag > top * S.reach || someoneFree(state)) bumpRep(state, -S.rep.dear);   /* 789: not when you were only busy */   // too dear: they walk on, and say so to others
}
export const _buy = buy;   // for the tests
// The bargain at your stall (Build 131): they made an offer for what you have priced too high. You accept it, name your
// own price (taken if it is at or under their top; otherwise they come up part of the way, at the cost of their
// patience, double for a greedy ask), or send them off. They will not wait forever.
const haggler = state => { const m = ensureMarket(state); return m.haggle ? m.npcs.find(n => n.id === m.haggle.npc) : null; };
function endHaggle(state, n, how, line) {
  const m = state.market; m.haggle = null;
  if (n) { if (how === 'walk') n.bubble = { kind: 'dear' }; n.t = n.spot?.mins ?? 0; }
  m.events.push({ type: 'haggle', how, line, x: n?.x, y: n?.y });
}
function closeDeal(state, each) {
  const m = state.market, h = m.haggle, n = haggler(state), slot = m.counter.slots.findIndex(it => it && itemKey(it) === h.key);
  if (slot < 0 || !n) { endHaggle(state, n, 'walk', '"Oh, it\'s gone."'); return fail('It is not on the counter any more'); }
  const qty = Math.min(h.qty, m.counter.slots[slot].qty), total = sell(state, n, slot, qty, each, 0, h.match);
  endHaggle(state, n, 'deal', '"Deal."'); bumpRep(state, CONFIG.market.sell.rep.deal);
  return { ok: true, msg: '', sold: qty, total, float: `+${formatMoney(total)}` };
}
export function acceptOffer(state) { const h = ensureMarket(state).haggle; if (!h) return fail('Nobody is bargaining'); return closeDeal(state, h.offer); }
export function refuseOffer(state) { const h = ensureMarket(state).haggle; if (!h) return fail('Nobody is bargaining'); endHaggle(state, haggler(state), 'walk', '"Suit yourself."'); return { ok: true, msg: '' }; }
export function counterOffer(state, price) {
  const h = ensureMarket(state).haggle; if (!h) return fail('Nobody is bargaining');
  price = r2(price); if (price <= h.offer) return acceptOffer(state);
  if (price <= h.top) return closeDeal(state, price);
  const S = CONFIG.market.sell, r = makeRng((state.seed || 1) ^ hashString(`counter:${h.npc}:${h.rounds}`));
  h.by = meAt(state); h.rounds++; h.patience -= price > h.top * S.insult ? 2 : 1; h.v++;
  if (h.patience <= 0) { bumpRep(state, -(price > h.top * S.insult ? S.rep.insult : S.rep.dear)); endHaggle(state, haggler(state), 'walk', price > h.top * S.insult ? '"You\'re having a laugh. Good day."' : '"Too rich for me."'); return { ok: true, msg: '', walked: true }; }
  h.offer = r2(Math.min(h.top, h.offer + (Math.min(h.top, price) - h.offer) * r.range(0.35, 0.6)));
  h.until = state.minutes + S.waitMinutes;
  h.line = price > h.top * S.insult ? `"Steady on! ${formatMoney(h.offer)}, tops."` : r.pick([`"Meet me at ${formatMoney(h.offer)}?"`, `"${formatMoney(h.offer)}, and that's my best."`, `"I can go to ${formatMoney(h.offer)}."`]);
  return { ok: true, msg: '', offer: h.offer };
}

// The other stalls. The seed merchant has three packets from elsewhere each day, never what the catalogue has this
// week; the hardware stall sells the packs the catalogue delivers overnight, on the spot, at a markup.
export function merchantOffers(state, key) {
  const C = CONFIG.market, out = [];
  if (key === 'seeds') {   // Build 129: the only place to buy seeds: the basics always, at the plain price, and three from elsewhere
    for (const k of STARTER_KEYS) { const sp = seedSpecies(state, k); out.push({ id: 'seeds:' + k, name: `${sp.name} ${seedWord(sp)} ×3`, species: sp, price: Math.round(Math.max(1, sp.seedPrice * 3) * 100) / 100, item: { kind: 'seed', species: sp.id, qty: 3 }, effect: 'Always in stock' }); }
    const keys = Object.keys(WILD_BASES).filter(k => !STARTER_KEYS.includes(k));
    const r = makeRng(state.seed ^ hashString('merchant' + dayOf(state)));
    const picks = []; while (picks.length < 3 && picks.length < keys.length) { const k = r.pick(keys); if (!picks.includes(k)) picks.push(k); }
    for (const k of picks) { const sp = seedSpecies(state, k); out.push({ id: 'seeds:' + k, name: `${sp.name} ${seedWord(sp)} ×3`, species: sp, price: Math.round(Math.max(1, sp.seedPrice * 3) * C.seedMarkup * 100) / 100, item: { kind: 'seed', species: sp.id, qty: 3 }, effect: `From elsewhere, today only` }); }
  } else if (key.startsWith('deco')) return vendorOffers(state, +key.slice(4));
  else if (key === 'hardware') {
    const P = CONFIG.power, mk = p => Math.round(p * C.hardwareMarkup * 100) / 100;
    out.push({ id: 'fuel', name: `Fuel ×${CONFIG.fuel.packSize}`, price: mk(CONFIG.fuel.price * CONFIG.fuel.packSize), item: { kind: 'fuel', qty: CONFIG.fuel.packSize }, effect: 'In your pocket now, not tonight' });
    out.push({ id: 'pipe', name: `Pipe ×${CONFIG.pipe.packSize}`, price: mk(CONFIG.pipe.packPrice), item: { kind: 'pipe', qty: CONFIG.pipe.packSize }, effect: 'In your pocket now, not tonight' });
    out.push({ id: 'line', name: `Power line ×${P.line.packSize}`, price: mk(P.line.packPrice), item: { kind: 'line', qty: P.line.packSize }, effect: 'In your pocket now, not tonight' });
    out.push({ id: 'belt', name: `Belt ×${P.belt.packSize}`, price: mk(P.belt.packPrice), item: { kind: 'belt', qty: P.belt.packSize }, effect: 'In your pocket now, not tonight' });
    P.belt.tiers.slice(1).forEach((tier, i) => out.push({ id: 'belt' + (i + 1), name: `${tier.name} ×${P.belt.packSize}`, price: mk(tier.packPrice), item: { kind: 'belt', level: i + 1, qty: P.belt.packSize }, effect: `${P.belt.tiers[0].every / tier.every}× as fast as plain belt, in your pocket now` }));   // Build 217
  }
  return out;
}
// The merchant's day (Build 129/130): a mood rolled each morning, and a bargain per item: their ask, their patience
export function haggleDay(state, key) {
  const m = ensureMarket(state), day = dayOf(state), H = (m.deals = m.deals || {});   // Build 137: m.deals (it shared m.haggle with the shopper's bargain)
  if (!H[key] || H[key].day !== day || !H[key].deals) { const r = makeRng((state.seed || 1) ^ hashString(`mood:${key}:${day}`)), C = CONFIG.market.haggle; H[key] = { day, mood: Math.round(r.range(C.mood[0], C.mood[1]) * 100) / 100, deals: {} }; }
  return H[key];
}
export const moodWord = h => h.mood >= 0.75 ? 'cheerful' : h.mood >= 0.5 ? 'fair' : h.mood >= 0.3 ? 'grumpy' : 'sour';
// The bargain over one item today: their current ask, how many more rounds they'll stand, whether they have stopped moving
export function dealFor(state, key, id) {
  const H = haggleDay(state, key), o = merchantOffers(state, key).find(o => o.id === id); if (!o) return null;
  return (H.deals[id] = H.deals[id] || { ask: o.price, patience: CONFIG.market.haggle.patience[0] + Math.round(H.mood * CONFIG.market.haggle.patience[1]), firm: false, price: o.price });
}
// the lowest they would take: deeper on a cheerful day, a little different item to item
const bottomPrice = (state, key, id, price, mood) => { const C = CONFIG.market.haggle, r = makeRng((state.seed || 1) ^ hashString(`floor:${key}:${id}:${dayOf(state)}`)); return Math.round(price * (1 - C.maxCut * (0.3 + 0.7 * mood)) * (1 + r() * 0.05) * 100) / 100; };
// You offer an amount. At or over their bottom price: sold, at your offer. Under it: they reject and come down part of
// the way (never below their bottom), at the cost of their patience (double for an insulting offer); out of patience,
// they stop moving for the day, though you can still buy at their last ask.
export function offer(state, key, id, amount) {
  const m = ensureMarket(state); if (!m.at) return fail('You are not at the market');
  if (!marketOpen(state)) return fail('Shut for the night: back at 8am');
  const C = CONFIG.market.haggle, H = haggleDay(state, key), d = dealFor(state, key, id); if (!d) return fail('Sold out');
  amount = Math.round(amount * 100) / 100;
  if (d.firm) return fail(`"${'$'}${d.ask.toFixed(2)}. I'm not moving again today."`);
  if (amount >= d.ask) return buyAtAsk(state, key, id);
  const floor = bottomPrice(state, key, id, d.price, H.mood), r = makeRng((state.seed || 1) ^ hashString(`offer:${key}:${id}:${H.day}:${d.patience}:${amount}`));
  if (amount >= floor) { const b = buyFromMerchant(state, key, id, amount); if (b.ok) { d.ask = amount; d.agreed = true; H.mood = Math.min(1, H.mood + 0.03); } return b.ok ? { ...b, accepted: true, line: r.pick(['"Go on then. Deal."', '"You drive a hard bargain."', '"Fine, fine. For you."']) } : b; }   // Build 135: the price you agreed holds for the day
  const insult = amount < floor * C.insult; d.patience -= insult ? 2 : 1; H.mood = Math.round(Math.max(0, H.mood - C.sour) * 100) / 100;
  if (d.patience <= 0) { d.firm = true; return { ok: true, accepted: false, firm: true, ask: d.ask, line: insult ? `"Now you're insulting me. ${'$'}${d.ask.toFixed(2)}, final."` : `"${'$'}${d.ask.toFixed(2)}. That's as low as I go today."` }; }
  d.ask = Math.max(floor, Math.round((d.ask - (d.ask - amount) * (C.give[0] + C.give[1] * H.mood)) * 100) / 100);
  return { ok: true, accepted: false, ask: d.ask, line: insult ? `"Ha! No. ${'$'}${d.ask.toFixed(2)}, and that's generous."` : r.pick([`"No... ${'$'}${d.ask.toFixed(2)}."`, `"I could do ${'$'}${d.ask.toFixed(2)}."`, `"${'$'}${d.ask.toFixed(2)}. Take it or leave it."`]) };
}
// pay what they are asking now
export function buyAtAsk(state, key, id) { const H = haggleDay(state, key), d = H.deals[id], b = buyFromMerchant(state, key, id, d ? d.ask : null); if (b.ok && d) d.agreed = true; return b.ok ? { ...b, accepted: true, line: '"Pleasure doing business."' } : b; }
// The other stalls' goods today (Build 135): what each sells by its theme, in lots, a few of each, at its worth × the
// stall's markup today. Decided by the farm and the day.
const WILD_FRUIT = ['tomato', 'strawberry', 'pea', 'lavender', 'chilli', 'blueberry', 'melon', 'aubergine', 'sunflower'];   // Build 165: the newer fruit and flowers too
const SHOP_STATS = ['speed', 'quality', 'yield', 'waterKeep', 'hardiness'];
const STAT_DOES = { speed: 'the crop grows faster', quality: 'a better chance of stars', yield: 'more per harvest', waterKeep: 'the bed dries out slower', hardiness: 'the crop withers less' };   // Build 393: what each one does, on the row   // never Mutation: that one is earned
export function vendorOffers(state, i) {
  const d = stallsToday(state)[i]; if (!d) return [];
  const V = CONFIG.market.sell.vendor, r = makeRng((state.seed || 1) ^ hashString(`goods:${d.theme}:${i}:${dayOf(state)}`)), mark = r.range(V.markup[0], V.markup[1]), out = [];
  const pick = (keys, n) => { const k = [...keys], got = []; while (got.length < n && k.length) got.push(k.splice(r.int(0, k.length - 1), 1)[0]); return got; };
  const add = (id, item, worthLot, stock, extra = {}) => { const price = r2(Math.max(0.1, worthLot * mark)); out.push({ id, item, name: `${itemName(item, state.species)} ×${item.qty}`, price, worth: r2(worthLot), stock, ...extra }); };
  const crops = (keys, n, qty, dried) => { for (const k of pick(keys, n)) { const sp = seedSpecies(state, k), item = dried ? { kind: 'product', product: 'dried', species: sp.id, q: 0, qty } : { kind: 'crop', species: sp.id, qty }; add(`${dried ? 'dried' : 'crop'}:${k}`, item, worth(state, { ...item, qty: 1 }) * qty, r.int(3, 6), { species: sp, effect: `Worth ${formatMoney(worth(state, { ...item, qty: 1 }))} each at your stall (${formatMoney(worth(state, { ...item, qty: 1 }) * qty)} for the ${qty})` }); } };
  const all = Object.keys(WILD_BASES);
  if (d.goods === 'crops') crops(all.filter(k => !WILD_FRUIT.includes(k)), 3, 4);
  else if (d.goods === 'fruit') crops(WILD_FRUIT, 3, 4);
  else if (d.goods === 'dried') crops(all, 3, 2, true);
  else if (d.goods === 'valley') crops(all.filter(k => !STARTER_KEYS.includes(k)), 3, 3);
  else if (d.goods === 'compost') {
    const rates = compostRates(state), budget = [0.25, 0.42, 0.62];
    for (let g = 1; g <= 3; g++) { const st = r.pick(SHOP_STATS), fert = { name: `${STAT_LABEL[st]} compost ${GRADE_NUMERAL[g]}`, grade: g, stats: { [st]: budget[g - 1] }, budget: budget[g - 1], id: 'fm' + hashString(st + g).toString(36) }; add(`fert:${g}`, { kind: 'fert', fert, qty: 1 }, rates[g - 1], r.int(2, 5), { effect: `${STAT_LABEL[st]}: ${STAT_DOES[st]} · the going rate is ${formatMoney(rates[g - 1])}` }); }
    out.forEach(o => { o.price = r2(o.worth); });   // the compost sellers' price is the going rate itself
  } else if (d.goods === 'used') {
    const P = CONFIG.power, used = [[{ kind: 'cover', qty: CONFIG.cover.packSize }, CONFIG.cover.price], [{ kind: 'fuel', qty: CONFIG.fuel.packSize }, CONFIG.fuel.price * CONFIG.fuel.packSize], [{ kind: 'pipe', qty: CONFIG.pipe.packSize }, CONFIG.pipe.packPrice], [{ kind: 'belt', qty: P.belt.packSize }, P.belt.packPrice]];
    for (const [item, newPrice] of pick(used, 3)) { const w = newPrice * V.used; add(`used:${item.kind}`, item, w, r.int(1, 3), { effect: `Surplus: the hardware stall's price is ${formatMoney(newPrice)}` }); }
  }
  return out;
}
export function buyFromMerchant(state, key, id, price = null) {
  const m = ensureMarket(state); if (!m.at) return fail('You are not at the market');
  if (!marketOpen(state)) return fail('Shut for the night: back at 8am');   // Build 151
  const o = merchantOffers(state, key).find(o => o.id === id); if (!o) return fail('Sold out');
  const H = haggleDay(state, key); H.sold = H.sold || {};
  if (o.stock != null && (H.sold[id] || 0) >= o.stock) return fail('Sold out');
  const pay = price ?? o.price;
  if (state.money < pay) return fail('Not enough money');
  if (!hasRoom(state.inventory, o.item)) return fail('No pocket free');
  state.money = Math.round((state.money - pay) * 100) / 100; addItem(state.inventory, JSON.parse(JSON.stringify(o.item)));
  m.today.spent = r2((m.today.spent || 0) + pay); if (key.startsWith('deco')) m.today.spentTrade = r2((m.today.spentTrade || 0) + pay);   // Build 136: for the ledger
  if (o.stock != null) H.sold[id] = (H.sold[id] || 0) + 1;
  if (o.species && !state.discovered.includes(o.species.id)) { state.discovered.push(o.species.id); state.stats.discoveries = (state.stats.discoveries || 0) + 1; }
  return { ok: true, msg: '', float: `−$${pay.toFixed(2)}`, paid: pay };
}
// Packing up: what is left on the counter comes back to your pockets as far as it fits; the rest waits on the counter.
export function packUp(state) {
  const m = ensureMarket(state); let back = 0;
  m.counter.slots.forEach((it, i) => { if (!it) return; const left = addItem(state.inventory, { ...it }); const moved = it.qty - left; if (moved) { removeFromSlot(m.counter, i, moved); back += moved; } });
  return { ok: true, msg: '', back, left: counterCount(state) };
}
export const familyWord = f => ({ root: 'roots', gourd: 'gourds', vine: 'vine fruit', grain: 'grain', bush: 'berries', flower: 'flowers', dried: 'something dried', seeds: 'seeds', compost: 'compost' }[f] || f);

// how many lots of an offer are left today (null: as many as you like)
export const stockLeft = (state, key, o) => o.stock == null ? null : Math.max(0, o.stock - (haggleDay(state, key).sold?.[o.id] || 0));

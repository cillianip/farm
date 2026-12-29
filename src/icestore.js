// Build 452: the ice cream store (ICECREAM.md). Once the truck has sold `unlockTubs` tubs you can have a store built at the
// market, on the plot past the butcher's: it is ready the morning after. You walk in at its door. Inside, in rows of the
// farm's own map (below the cave's), is a work floor of kitchen floor on the mains: set ice cream machines, freezers and
// fridges there as in the kitchen (bought at the menu board inside, straight to your pockets; or carried down from the
// farm). A counter runs across; customers come in and stand in front of it. While the market is open it sells the tubs in
// the freezers inside: served by the servers you hire, and by you behind the counter (quicker, and they tip). More
// customers come than to the truck, by the same hype; too few hands and the queue gives up. The night pays the staff and
// the power bill for what stands inside.
import { sugAdd } from './sugar.js';   /* 796 */
import { CONFIG } from './config.js';
import { tileAt, STORE, isStoreRow } from './world.js';
import { addItem, removeFromSlot } from './items.js';
import { icePhase, iceTexture, iceStart, iceStop, iceBatch, iceMilk, iceFruitG, gramsOf } from './icecream.js';
import { dayOf, objTiles, isMachine, machineTier } from './sim.js';
import { freshness, isSpoiled, coldInv } from './cold.js';
import { lineTick } from './iceserve.js';

const SC = () => CONFIG.kitchen.icecream.store, fail = msg => ({ ok: false, msg }), r2 = v => Math.round(v * 100) / 100;
export const storeOf = state => state.icecream?.store || null;
export const storeOpen = state => !!state.icecream?.store?.open;
export const inStore = state => { const y = state.player?.y ?? 0; return y >= STORE.y0 - 0.2 && y < STORE.y0 + STORE.h + 0.5; };
export const storeUnlocked = state => (state.icecream?.sold || 0) >= SC().unlockTubs;
export const storeFoot = { x: STORE.door + 0.5, y: STORE.front - 0.4 };
export function buyStore(state) {
  const I = state.icecream; if (!I?.truck) return fail('The ice cream truck first'); if (I.store) return fail(I.store.open ? 'You have the store' : 'The store is being built');
  if (!storeUnlocked(state)) return fail(`Once the truck has sold ${SC().unlockTubs} tubs (so far ${I.sold || 0})`); if (state.money < SC().price) return fail('Not enough money');
  state.money = r2(state.money - SC().price); I.store = { ready: dayOf(state) + SC().days, since: state.minutes, open: false, servers: 0 };
  return { ok: true, msg: `The builders start on the store, past the butcher's: it opens on day ${I.store.ready}` };
}
// its rows under the farm's map (with the cave's, rock where there is no cave yet), then the walls, floor, counter and board
function addRows(state) { const w = state.world, H = STORE.y0 + STORE.h; if (w.h >= H) return; for (let y = w.h; y < H; y++) for (let x = 0; x < w.w; x++) w.tiles.push({ t: 'rock' }); w.h = H; }
function buildInside(state) {
  const w = state.world;
  for (let y = STORE.y0; y < STORE.y0 + STORE.h; y++) for (let x = STORE.x0; x <= STORE.x1; x++) {
    const t = tileAt(w, x, y); for (const k of Object.keys(t)) delete t[k];
    if (y <= STORE.y0 + 1 || x === STORE.x0 || x === STORE.x1 || y === STORE.front) t.t = y === STORE.front && x === STORE.door ? 'shopdoor' : 'shopwall';
    else { t.t = 'shop'; if (y >= STORE.floor0 && y < STORE.counter) t.kfloor = true; if (y === STORE.counter && x < STORE.pass) t.obj = { kind: 'icecounter' }; }
  }
  tileAt(w, STORE.board, STORE.floor0).obj = { kind: 'iceboard' };
}
export function storeMorning(state) {
  const S0 = state.icecream?.store; if (!S0 || S0.open || dayOf(state) < S0.ready) return null;
  addRows(state); buildInside(state); S0.open = true; state.beltRev = (state.beltRev || 0) + 1; state.lineRev = (state.lineRev || 0) + 1;
  // Build 455: the truck retires: its freezer comes into the store with its tubs, its fuel goes to the porch chest, its server behind the counter
  const I = state.icecream, Tk = I.truck, out = { opened: true }; if (Tk) { const fz = { kind: 'freezer', ...coldInv('freezer') }; let k = 0; for (const t of Tk.tubs || []) { while (k < fz.slots.length && fz.slots[k]) k++; if (k < fz.slots.length) fz.slots[k] = { ...t }; }
    tileAt(state.world, STORE.x1 - 1, STORE.floor0).obj = fz; out.tubs = (Tk.tubs || []).reduce((a, t) => a + t.qty, 0); if (Tk.fuel > 0) { addItem(state.chest, { kind: 'fuel', qty: Tk.fuel }); out.fuel = Tk.fuel; } if (I.server) { S0.servers = 1; out.server = true; } delete I.truck; I.server = false; I.truckGone = true; state.beltRev++; }
  return out;
}
// in and out at its door: inside you are on the farm's map (the market's day goes on without you); out, back in the square
export function goStore(state) { const m = state.market; if (!storeOpen(state)) return fail('The store is not built yet'); if (m) { m.at = false; m.inStore = true; } state.player.x = storeFoot.x; state.player.y = storeFoot.y; state.player.dir = 'up'; return { ok: true, msg: '' }; }
export function leaveStore(state, at) { const m = state.market; if (m) { m.at = true; m.inStore = false; m.room = 'square'; } state.player.x = at.x; state.player.y = at.y; state.player.dir = 'down'; return { ok: true, msg: '' }; }
// what stands inside, and the tubs for sale in its freezers
export const storeTiles = (state, kind) => objTiles(state, kind).filter(({ y }) => isStoreRow(y));
export const storeFreezers = state => storeTiles(state, 'freezer');
export const storeTubs = state => storeFreezers(state).reduce((a, { t }) => a + t.obj.slots.reduce((n, it) => n + (it?.kind === 'dish' && it.dish === 'icecream' ? it.qty : 0), 0), 0);
export const behindCounter = state => storeOpen(state) && inStore(state) && state.player.y >= STORE.floor0 && state.player.y < STORE.counter + 0.1 && state.player.y >= STORE.counter - 1.6 && state.player.x < STORE.pass;
export function setServers(state, n) { const S0 = storeOf(state); if (!S0?.open) return fail(''); S0.servers = Math.max(0, Math.min(SC().maxServers, n | 0)); return { ok: true, msg: S0.servers ? `${S0.servers} ${S0.servers === 1 ? 'server' : 'servers'} behind the counter while the market is open: ${'$' + SC().wage} a day each` : 'No servers: it sells only while you are behind the counter' }; }
export const storeCustomersPerDay = (state, wet = false, season = 0, hot = false) => { const [a, b] = SC().customers, h = (state.icecream?.hype || 0) / 100, TK = CONFIG.kitchen.icecream.truck; return (a + (b - a) * h) * (TK.season[season] ?? 1) * (wet ? TK.rain : 1) * (hot ? TK.hot : 1); };
export const storeHands = (state, you) => (storeOf(state)?.servers || 0) * SC().perServer + (you ? SC().perYou : 0);
const dayRec = state => { const I = state.icecream, d = dayOf(state); if (I.shopDay?.day !== d) I.shopDay = { day: d, customers: 0, scoops: 0, money: 0, tips: 0, walked: 0, queue: 0, you: 0, kinds: [], fine: 0 }; return I.shopDay; };
function nextScoop(state, S0) {
  if (S0.tub?.left > 0) return S0.tub;
  for (const { t } of storeFreezers(state)) { const sl = t.obj.slots; for (let i = 0; i < sl.length; i++) { const it = sl[i]; if (!(it?.kind === 'dish' && it.dish === 'icecream')) continue;
    it.qty--; if (!it.qty) sl[i] = null; state.icecream.sold = (state.icecream.sold || 0) + 1; const each = (it.each || 0) * freshness(it, state.minutes); if (each <= 0.01) return nextScoop(state, S0);
    S0.tub = { name: it.name, grade: it.grade, price: r2(each / CONFIG.kitchen.icecream.truck.scoops), left: CONFIG.kitchen.icecream.truck.scoops }; return S0.tub; } }
  S0.tub = null; return null;
}
// a minute's selling while the market is open: the servers serve as many as they have hands for; behind the counter your
// share comes to you in a line (Build 456: by hand, iceserve.js); the rest give up the queue
export function storeTick(state, dtMinutes, { open, wet, season, hot = false, earn }) {
  const I = state.icecream, S0 = I?.store; if (!S0?.open) return null; const you = open && behindCounter(state), staffHands = (S0.servers || 0) * SC().perServer, hands = staffHands + (you ? SC().perYou : 0);
  const D = dayRec(state), mins = (CONFIG.market.close - CONFIG.market.open) * 60, rate = storeCustomersPerDay(state, wet, season, hot), share = you ? SC().perYou / hands : 0;
  const staffSell = n => { let got = 0; for (let k = 0; k < n; k++) { const sc = nextScoop(state, S0); if (!sc) break; sc.left--; got += sc.price; D.scoops++; if (!D.kinds.includes(sc.name)) D.kinds.push(sc.name); if (sc.grade >= 3) D.fine++; } got = r2(got); if (got > 0) { state.money = r2(state.money + got); D.money = r2(D.money + got); earn(state, 'icecream', got); } return got; };
  if (I.line?.list?.length || you) lineTick(state, dtMinutes, { place: 'store', here: you, perDay: Math.min(rate, hands) * share, staff: staffHands > 0, storeFreezers, D, sell: n => { D.customers++; staffSell(n); } });
  if (!open || !hands) return null;
  I.qacc = (I.qacc || 0) + Math.max(0, rate - hands) * dtMinutes / mins; while (I.qacc >= 1) { I.qacc -= 1; D.queue++; }
  if (!staffHands) return null; I.sacc = (I.sacc || 0) + Math.min(rate, hands) * (1 - share) * dtMinutes / mins; let got = 0;
  while (I.sacc >= 1) { I.sacc -= 1; D.customers++; const n = (D.customers % (state.icecream.ups?.storeSeats ? CONFIG.kitchen.icecream.line.twoSeated : CONFIG.kitchen.icecream.truck.two)) === 0 ? 2 : 1, before = D.scoops; got += staffSell(n); if (D.scoops === before) D.walked++; }
  return got > 0 ? { got, tips: 0 } : null;
}
// the night's bills: the servers, and the power for what stands inside (a kW of it a night costs `powerRate`)
export function storeKw(state) { let kw = 0; const w = state.world; for (let y = STORE.y0; y < STORE.y0 + STORE.h; y++) for (let x = STORE.x0; x <= STORE.x1; x++) { const t = tileAt(w, x, y); if (t?.obj && isMachine(t)) kw += machineTier(t.obj)?.power || 0; } return kw; }
export function storeNight(state) {
  const I = state.icecream, S0 = I?.store; if (!S0?.open) return null; const D = I.shopDay?.day ? I.shopDay : { customers: 0, scoops: 0, money: 0, tips: 0, walked: 0, queue: 0, you: 0, kinds: [], fine: 0 };
  const wages = (S0.servers || 0) * SC().wage + (S0.maker ? SC().makerWage : 0), power = r2(storeKw(state) * SC().powerRate); state.money = r2(state.money - wages - power); I.shopDay = null;
  S0.log = [...(S0.log || []), { day: D.day, scoops: D.scoops, money: D.money, tips: D.tips, walked: D.walked + D.queue, wages, power }].slice(-7);
  return { ...D, wages, power };
}
// how long the tubs in its freezers last at the last few days' pace
export function storeDays(state) { const L = (storeOf(state)?.log || []).slice(-3).filter(l => l.scoops > 0), per = L.length ? L.reduce((a, l) => a + l.scoops, 0) / L.length : 0, left = storeTubs(state) * CONFIG.kitchen.icecream.truck.scoops + (storeOf(state)?.tub?.left || 0); return per ? Math.round(left / per * 10) / 10 : null; }
// the menu board: what the store sells you, straight into your pockets
export const BOARD = () => [{ id: 'chest', name: 'Pantry chest (for milk, sugar and fruit)', price: CONFIG.chest.field.tiers[0].price, item: { kind: 'chest', level: 0, qty: 1 } }, { id: 'icemachine', name: 'Ice cream machine', price: CONFIG.kitchen.icecream.price, item: { kind: 'icemachine', qty: 1 } }, { id: 'freezer', name: 'Freezer', price: CONFIG.kitchen.freezer.price, item: { kind: 'freezer', qty: 1 } }, { id: 'fridge', name: 'Fridge', price: CONFIG.kitchen.fridge.price, item: { kind: 'fridge', qty: 1 } }];
export function boardBuy(state, id) { const b = BOARD().find(o => o.id === id); if (!b) return fail(''); if (state.money < b.price) return fail('Not enough money'); if (addItem(state.inventory, { ...b.item })) return fail('Pockets full'); state.money = r2(state.money - b.price); return { ok: true, msg: `${b.name}: set it on the work floor`, float: b.name }; }

// ---------- Build 453: the maker ----------
// Hired, the maker works the ice cream machines on the store's floor from `makerHours`: each one standing ready, they fill
// it from the store's chests and fridges (milk, sugar, and any crop as the fruit: stock it with what you want made), churn
// it and stop it a little short of the middle of the green (Fine, not Excellent: your own hand does better), and put the
// tubs in the store's freezers. What is in the chests and fridges, and how many days of making it is, shows at the counter.
const containers = state => [...storeTiles(state, 'chest'), ...storeTiles(state, 'fridge')].map(({ t }) => t.obj);
export function storeStock(state) {
  let milk = 0, sugar = 0, fruitG = 0; for (const o of containers(state)) for (const it of o.slots) { if (!it) continue; if (it.kind === 'milk' && !isSpoiled(it, state.minutes)) milk += it.qty; else if (it.kind === 'sugar') sugar += it.qty; else if (it.kind === 'crop') fruitG += gramsOf(state, it.species) * it.qty; }
  return { milk, sugar, fruitG: Math.round(fruitG) };
}
// tubs a day the store has been making or selling lately, to say how long things last
export const storePace = state => { const L = (storeOf(state)?.log || []).slice(-3).filter(l => l.scoops > 0); return L.length ? L.reduce((a, l) => a + l.scoops, 0) / L.length / CONFIG.kitchen.icecream.truck.scoops : 0; };
export function setMaker(state, on) { const S0 = storeOf(state); if (!S0?.open) return fail(''); S0.maker = !!on; return { ok: true, msg: on ? `A maker runs the machines from the store's chests and fridges: ${'$' + SC().makerWage} a day` : 'No maker: the machines wait for you' }; }
function fillFrom(state, o) {
  const IC = CONFIG.kitchen.icecream, H = IC.holds, from = containers(state);
  const pull = (want, test, put) => { for (const c of from) for (let i = 0; i < c.slots.length && want() > 0; i++) { const it = c.slots[i]; if (!it || !test(it)) continue; const k = put(it); if (k > 0) removeFromSlot(c, i, k); } };
  pull(() => H - iceMilk(o), it => it.kind === 'milk' && !isSpoiled(it, state.minutes), it => { const k = Math.min(H - iceMilk(o), it.qty); o.milk = o.milk || []; const h = o.milk.find(m => m.species === it.species && (m.q || 0) === (it.q || 0)); if (h) h.qty += k; else o.milk.push({ species: it.species, q: it.q || 0, qty: k }); return k; });
  pull(() => H - (o.sugar || 0), it => it.kind === 'sugar', it => { const k = Math.min(H - (o.sugar || 0), it.qty); o.sugar = (o.sugar || 0) + k; sugAdd(o, 'sugs', it, k); return k; });
  pull(() => H * IC.fruitG - iceFruitG(o), it => it.kind === 'crop', it => { const g = gramsOf(state, it.species), k = Math.min(it.qty, Math.max(1, Math.ceil((H * IC.fruitG - iceFruitG(o)) / g))); o.fruit = o.fruit || []; const h = o.fruit.find(f => f.species === it.species && (f.q || 0) === (it.q || 0)); if (h) h.qty += k; else o.fruit.push({ species: it.species, q: it.q || 0, g, qty: k }); return k; });
}
function intoFreezers(state, o) {
  const fz = storeFreezers(state).map(({ t }) => t.obj); for (const t of [...(o.out || [])]) { let left = t.qty; for (const f of fz) { if (!left) break; left = addItem(f, { kind: 'dish', dish: 'icecream', ...t, qty: left, made: state.minutes }); } if (left) { t.qty = left; break; } o.out.splice(o.out.indexOf(t), 1); }
}
export function makerTick(state) {
  const S0 = storeOf(state); if (!S0?.open || !S0.maker) return; const h = (state.minutes % 1440) / 60, [a, b] = SC().makerHours; if (h < a || h >= b) return;
  const IC = CONFIG.kitchen.icecream, aim = IC.green[0] + (IC.green[1] - IC.green[0]) * SC().makerAim;
  for (const { x, y, t } of storeTiles(state, 'icemachine')) { const o = t.obj;
    if (icePhase(o) === 'churn') { if (iceTexture(state, o) >= aim) { o.from = state.minutes - aim * IC.churnMins; iceStop(state, x, y); } continue; }   // stopped where they aim, however long the step
    if ((o.out || []).length) { intoFreezers(state, o); if ((o.out || []).length) continue; }
    if (iceBatch(o) < IC.holds) fillFrom(state, o); if (iceBatch(o) > 0) iceStart(state, x, y); }
}

// Build 450: ice cream (ICECREAM.md). The ice cream machine stands on the kitchen floor, on the power line. Fill it with milk,
// sugar and fruit: a tub takes a bottle of milk, a sugar and `fruitG` grams of fruit (by weight, so a melon goes a long way
// and it takes a handful of cherries). Churn it and stop it in the green: too soon it is icy, too late grainy. Out come tubs
// named for the fruit, frozen; out of a freezer they melt within the day. They sell at the ice cream truck at the market.
import { sugAdd, sugTake, sugarRaw, giveSugar } from './sugar.js';   /* 796 */
import { masteryMult, masteryTier } from './ladder.js';   /* Build 612: mastery */
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { addItem, removeFromSlot } from './items.js';
import { inReach, machinePowered } from './sim.js';
import { salePrice } from './economy.js';
import { isSpoiled, freshness } from './cold.js';
import { weightKg } from './measures.js';
import { lineTick } from './iceserve.js';
import { gainOn } from './kitchen.js';

const Q = () => CONFIG.kitchen.icecream, fail = msg => ({ ok: false, msg }), r2 = v => Math.round(v * 100) / 100, sum = l => (l || []).reduce((a, it) => a + it.qty, 0);
const machineAt = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; return o?.kind === 'icemachine' ? o : null; };
export const iceOpen = state => (state.lifetime || 0) >= Q().gate;
export const iceMilk = o => sum(o?.milk);
export const iceFruitG = o => Math.round((o?.fruit || []).reduce((a, f) => a + f.g * f.qty, 0));
// how many tubs what is in it makes: the scarcest of the three
export const iceBatch = o => Math.min(Q().holds, iceMilk(o), o?.sugar || 0, Math.floor(iceFruitG(o) / Q().fruitG));
export const icePhase = o => o?.phase === 'churn' ? 'churn' : 'fill';
export const iceTexture = (state, o) => o?.phase === 'churn' ? Math.min(Q().over, (state.minutes - o.from) / Q().churnMins) : 0;
export const gramsOf = (state, species) => Math.max(1, Math.round(weightKg(state.species[species]) * 1000));
// fill: milk (never gone off), sugar, fruit (any crop; a sweet one makes the better ice cream)
export function icePut(state, x, y, slotIndex) {
  const o = machineAt(state, x, y), it = state.inventory.slots[slotIndex], H = Q().holds; if (!o) return fail(''); if (!inReach(state, x, y)) return fail('Too far');
  if (icePhase(o) !== 'fill') return fail('Not while it churns');
  if (it?.kind === 'milk') { if (isSpoiled(it, state.minutes)) return fail('It has gone off: that is for the compost'); const room = H - iceMilk(o); if (room <= 0) return fail(`It holds ${H} bottles`);
    const k = Math.min(room, it.qty); o.milk = o.milk || []; const h = o.milk.find(m => m.species === it.species && (m.q || 0) === (it.q || 0)); if (h) h.qty += k; else o.milk.push({ species: it.species, q: it.q || 0, qty: k }); removeFromSlot(state.inventory, slotIndex, k); return { ok: true, msg: '', float: `+${k} milk` }; }
  if (it?.kind === 'sugar') { const room = H - (o.sugar || 0); if (room <= 0) return fail(`Sugar for ${H} tubs is plenty`); const k = Math.min(room, it.qty); o.sugar = (o.sugar || 0) + k; sugAdd(o, 'sugs', it, k); removeFromSlot(state.inventory, slotIndex, k); return { ok: true, msg: '', float: `+${k} sugar` }; }
  if (it?.kind === 'crop') { const g = gramsOf(state, it.species), want = H * Q().fruitG - iceFruitG(o); if (want <= 0) return fail(`Fruit for ${H} tubs is plenty`);
    const k = Math.min(it.qty, Math.max(1, Math.ceil(want / g))); o.fruit = o.fruit || []; const h = o.fruit.find(f => f.species === it.species && (f.q || 0) === (it.q || 0)); if (h) h.qty += k; else o.fruit.push({ species: it.species, q: it.q || 0, g, qty: k }); removeFromSlot(state.inventory, slotIndex, k);
    return { ok: true, msg: '', float: `+${k} ${state.species[it.species]?.name || 'fruit'}` }; }
  return fail('Milk, sugar or fruit');
}
export function iceStart(state, x, y) {
  const o = machineAt(state, x, y); if (!o || icePhase(o) !== 'fill') return fail(''); const n = iceBatch(o);
  if (!n) return fail(`A tub takes a bottle of milk, a sugar and ${Q().fruitG} g of fruit`); if (!machinePowered(state, x, y)) return fail('No power: it churns on the power line');
  o.phase = 'churn'; o.from = state.minutes; return { ok: true, msg: `Churning ${n} ${n === 1 ? 'tub' : 'tubs'}: stop it in the green` };
}
// how good, from where you stopped it: the middle of the green the best; too soon icy, too late grainy
export function iceGrade(tex) {
  const [a, b] = Q().green, mid = (a + b) / 2, d = Math.abs(tex - mid);
  if (tex < 0.2) return 0; if (tex >= 1) return 1; if (d <= 0.02) return 5; if (tex >= a && tex <= b) return 4; if (d <= (b - a) / 2 + 0.1) return 3; if (d <= (b - a) / 2 + 0.25) return 2; return 1;
}
export const textureWord = tex => tex < Q().green[0] ? 'icy' : tex > Q().green[1] ? 'grainy' : 'smooth';
// a fruit's sweetness makes the ice cream: a sweet one more, a sour or savoury one less
// Build 546 (Cillian): the tub's colour is the fruits' blended by their share of the grams: 80% strawberry and 20% blueberry
// is strawberry with a cast of blue. Hues blend the short way round the wheel. The name says the lead, or both when neither has 70%
export function iceColour(state, fruit) {
  const F = (fruit || []).filter(f => f.qty > 0), tot = F.reduce((a, f) => a + f.qty * (f.g || 1), 0); if (!F.length || !tot) return [340, 0.6, 0.6];
  let x = 0, y = 0, sat = 0, lig = 0; for (const f of F) { const g = state.species[f.species]?.genome || {}, w = f.qty * (f.g || 1) / tot, h = (g.hue1 ?? 340) * Math.PI / 180; x += Math.cos(h) * w; y += Math.sin(h) * w; sat += (g.sat1 ?? 0.6) * w; lig += Math.max(0.6, g.light1 ?? 0.6) * w; }
  const hue = ((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360; return [Math.round(hue), Math.round(sat * 100) / 100, Math.round(lig * 100) / 100];
}
export function iceName(state, fruit) {
  const F = (fruit || []).filter(f => f.qty > 0).sort((a, b) => b.qty * (b.g || 1) - a.qty * (a.g || 1)), tot = F.reduce((a, f) => a + f.qty * (f.g || 1), 0), nm = f => state.species[f.species]?.name || 'Fruit';
  if (!F.length) return 'Fruit ice cream'; const lead = F[0], share = lead.qty * (lead.g || 1) / tot; return share >= 0.7 || F.length === 1 ? `${nm(lead)} ice cream` : `${nm(lead)} and ${nm(F[1]).toLowerCase()} ice cream`;
}
export const flavourOf = (state, species) => Math.min(Q().flavourMax, 0.5 + (state.species[species]?.genome.sugar ?? 0.4));
// Build 460: richer milk makes a creamier ice cream: its worth over a plain wheat-fed bottle's, a share of it, to `richMax`
export const richOf = milkW => Math.max(0, Math.min(Q().richMax, (milkW - Q().plainMilk) / Q().richSpan));
// Build 460: a tub's price: what went into it, paid back in full, and the maker's margin on top (by grade, the fruit's sweetness, the milk's richness)
// Build 462: the margin grows with what went into it as every dish's does (gainOn: in full to the knee, easing off above), never under `margin`
export const tubPrice = (cost, grade, flav, rich) => r2(cost + Math.max(Q().margin, Q().dearShare * gainOn(cost)) * Q().grade[grade] * flav * (1 + rich));
const take = (list, n) => { const out = []; while (n > 0 && list.length) { const e = list[0], k = Math.min(n, e.qty); out.push({ ...e, qty: k }); e.qty -= k; n -= k; if (!e.qty) list.shift(); } return out; };
const takeFruit = (list, grams) => { const out = []; while (grams > 0.5 && list.length) { const e = list[0], k = Math.min(e.qty, Math.ceil(grams / e.g)); out.push({ ...e, qty: k }); e.qty -= k; grams -= k * e.g; if (!e.qty) list.shift(); } return out; };
export function iceStop(state, x, y, auto = false) {
  const o = machineAt(state, x, y); if (!o || o.phase !== 'churn') return fail(''); const tex = iceTexture(state, o), grade = auto ? 1 : iceGrade(tex), n = iceBatch(o);
  const milk = take(o.milk, n), fruit = takeFruit(o.fruit, n * Q().fruitG); const zW = sugarRaw(state, o.sugs, n) / n; sugTake(o, 'sugs', n); o.sugar -= n; delete o.from; o.phase = 'fill';
  const lead = [...fruit].sort((a, b) => b.qty * b.g - a.qty * a.g)[0], fruitG = fruit.reduce((a, f) => a + f.qty * f.g, 0) || 1;
  const mW = milk.reduce((a, m) => a + salePrice(state, { kind: 'milk', species: m.species, q: m.q, made: state.minutes }) * m.qty, 0) / n;
  const fW = fruit.reduce((a, f) => a + salePrice(state, { species: f.species, q: f.q || 0 }) * f.qty, 0) / n, flav = fruit.reduce((a, f) => a + flavourOf(state, f.species) * f.qty * f.g, 0) / fruitG;
  const each = tubPrice(mW + zW + fW, grade, flav, richOf(mW));
  o.out = o.out || []; o.out.push({ name: iceName(state, fruit), grade, each, raw: r2(mW + zW + fW), species: lead?.species, q: 0, colours: [iceColour(state, fruit)], qty: n });   /* Build 546: the colour by share */
  return { ok: true, msg: auto ? 'Churned too long: grainy' : grade >= 4 ? `Smooth: ${n} ${n === 1 ? 'tub' : 'tubs'}` : `${textureWord(tex)[0].toUpperCase() + textureWord(tex).slice(1)}: ${n} ${n === 1 ? 'tub' : 'tubs'}` };
}
// left churning it runs on and goes grainy
export function iceTick(state) { for (const [i, t] of state.world.tiles.entries()) { const o = t.obj; if (o?.kind === 'icemachine' && o.phase === 'churn' && state.minutes - o.from >= Q().churnMins * Q().over) iceStop(state, i % state.world.w, Math.floor(i / state.world.w), true); } }
export const iceOut = o => sum(o?.out);
// the tubs out of it: frozen as they come, melting from now once out of the cold
// Build 545 (Cillian): take it all back out while it waits to churn
export function iceEmpty(state, x, y) {
  const o = machineAt(state, x, y); if (!o) return fail(''); if (!inReach(state, x, y)) return fail('Too far'); if (icePhase(o) !== 'fill') return fail('Not while it churns');
  let got = 0, stuck = false; const give = (it, dec) => { const left = addItem(state.inventory, it); got += it.qty - left; if (left) { dec(left); stuck = true; } else dec(0); };
  for (const m of [...(o.milk || [])]) give({ kind: 'milk', species: m.species, q: m.q || 0, qty: m.qty, made: state.minutes }, left => { if (left) m.qty = left; else o.milk.splice(o.milk.indexOf(m), 1); });
  if (o.sugar) { got += giveSugar(state, o, 'sugar', 'sugs'); if (o.sugar) stuck = true; }
  for (const f of [...(o.fruit || [])]) give({ kind: 'crop', species: f.species, q: f.q || 0, qty: f.qty }, left => { if (left) f.qty = left; else o.fruit.splice(o.fruit.indexOf(f), 1); });
  return got ? { ok: true, msg: stuck ? 'Pockets full: the rest stays in' : '', float: `${got} back` } : fail(stuck ? 'Pockets full' : 'Nothing in it');
}
export function iceTake(state, x, y) {
  const o = machineAt(state, x, y); if (!o || !iceOut(o)) return fail(''); if (!inReach(state, x, y)) return fail('Too far');
  let got = 0; for (const t of [...o.out]) { const left = addItem(state.inventory, { kind: 'dish', dish: 'icecream', ...t, each: Math.round((t.each || 0) * masteryMult(state, 'icecream') * 100) / 100, mt: masteryTier(state, 'icecream'), made: state.minutes, fz: state.minutes + CONFIG.kitchen.freezer.thaw });   /* 612: mastery */ got += t.qty - left; if (left) { t.qty = left; break; } o.out.splice(o.out.indexOf(t), 1); }
  return got ? { ok: true, msg: '', float: `${got} ${got === 1 ? 'tub' : 'tubs'}` } : fail('Pockets full');
}
export const isIceCream = it => it?.kind === 'dish' && it.dish === 'icecream';

// ---------- Build 451: the ice cream truck ----------
// Parked on its pitch at the market (bought from the kitchen's catalogue, there at once). Its freezer holds `truck.tubs` tubs and
// keeps them frozen while its generator has fuel. While the market is open it sells: by a hired server whether you are there or
// not, or by you standing at it (and customers tip you). Customers come by its hype, the season and the weather; each buys a
// scoop or two from the open tub. Hype grows with customers served, kinds on sale, fine tubs and days you served, and falls
// when people are turned away and a little every night.
const TK = () => Q().truck;
export const iceShop = state => state.icecream || null;
export const hasTruck = state => !!state.icecream?.truck;
export const truckTubs = state => sum(state.icecream?.truck?.tubs);
// Build 458: the upgrades
export const iceUps = state => state.icecream?.ups || {};
export const seatedAt = (state, place) => !!(place === 'truck' ? iceUps(state).truckSeats : iceUps(state).storeSeats);
export const truckCap = state => iceUps(state).freezer ? Q().ups.freezer.tubs : TK().tubs;
export const twoIn = (state, place) => seatedAt(state, place) ? Q().line.twoSeated : TK().two;
export const ICE_UPS = state => { const U = Q().ups, I = state.icecream || {}; return [
  { id: 'freezer', name: 'Bigger freezer', words: `The truck holds ${U.freezer.tubs} tubs, not ${TK().tubs}`, price: U.freezer.price, place: 'truck', ok: !!I.truck },
  { id: 'truckSeats', name: 'Parasol and stools', words: 'By the truck: one in two have a second scoop, and some sit to eat', price: U.truckSeats.price, place: 'truck', ok: !!I.truck },
  { id: 'storeSeats', name: 'Tables and chairs', words: 'In the store: one in two have a second scoop, and some sit to eat', price: U.storeSeats.price, place: 'store', ok: !!I.store?.open },
  { id: 'sign', name: 'Painted sign', words: 'At the lane: hype builds half as fast again and drifts down slower', price: U.sign.price, place: 'both', ok: !!(I.truck || I.store?.open) }].map(u => ({ ...u, have: !!(I.ups || {})[u.id] })); };
export function buyIceUp(state, id) { const u = ICE_UPS(state).find(x => x.id === id); if (!u) return fail(''); if (u.have) return fail('You have it'); if (!u.ok) return fail(u.place === 'store' ? 'The store first' : 'The truck first'); if (state.money < u.price) return fail('Not enough money');
  state.money = r2(state.money - u.price); state.icecream.ups = { ...(state.icecream.ups || {}), [id]: true }; return { ok: true, msg: `${u.name}: ${u.words.charAt(0).toLowerCase() + u.words.slice(1)}` }; }
export const hypeOf = state => Math.round(state.icecream?.hype || 0);
const todayOf = state => { const I = state.icecream, d = Math.floor(state.minutes / 1440) + 1; if (I.today?.day !== d) I.today = { day: d, customers: 0, scoops: 0, money: 0, tips: 0, walked: 0, you: 0, kinds: [] }; return I.today; };
export function buyTruck(state) {
  if (state.icecream?.truck) return fail('You have the truck'); if (state.money < TK().price) return fail('Not enough money');
  state.money = r2(state.money - TK().price); state.icecream = { ...(state.icecream || {}), truck: { tubs: [], fuel: 2, open: null }, hype: state.icecream?.hype || 0, server: false, log: [], sold: 0 };
  return { ok: true, msg: 'The ice cream truck is parked at the market, at the end of the butcher\'s lane, with two cans of fuel in it' };
}
// where it stands, and whether you are at it (in the market's square, near its hatch)
export const atTruck = (state, MK) => { const k = MK.icetruck, p = state.player; return hasTruck(state) && !!state.market?.at && (state.market.room || 'square') === 'square' && Math.hypot(p.x - (k.x + k.w / 2), p.y - (k.y + k.h / 2)) <= TK().reach + 0.5; };
export function truckStock(state, slotIndex, MK) {
  const T = state.icecream?.truck, it = state.inventory.slots[slotIndex]; if (!T) return fail(''); if (!atTruck(state, MK)) return fail('At the truck, at the market');
  if (!isIceCream(it)) return fail('Tubs of ice cream go in its freezer'); const room = truckCap(state) - truckTubs(state); if (room <= 0) return fail(`Its freezer holds ${truckCap(state)} tubs`);
  const k = Math.min(room, it.qty), h = T.tubs.find(t => t.name === it.name && t.grade === it.grade && t.each === it.each); if (h) { h.qty += k; h.made = Math.max(h.made, it.made); } else T.tubs.push({ ...it, qty: k });
  removeFromSlot(state.inventory, slotIndex, k); return { ok: true, msg: '', float: `+${k} ${k === 1 ? 'tub' : 'tubs'}` };
}
export function truckTake(state, i, MK) {
  const T = state.icecream?.truck, t = T?.tubs[i]; if (!t) return fail(''); if (!atTruck(state, MK)) return fail('At the truck, at the market');
  const left = addItem(state.inventory, { ...t, fz: state.minutes + CONFIG.kitchen.freezer.thaw }); if (left === t.qty) return fail('Pockets full'); t.qty = left; if (!t.qty) T.tubs.splice(i, 1); return { ok: true, msg: '', float: 'Taken' };
}
export function truckFuel(state, slotIndex, MK) {
  const T = state.icecream?.truck, it = state.inventory.slots[slotIndex]; if (!T) return fail(''); if (!atTruck(state, MK)) return fail('At the truck, at the market'); if (it?.kind !== 'fuel') return fail('Cans of fuel go in its generator');
  const room = TK().tank - (T.fuel || 0); if (room <= 0) return fail(`Its tank holds ${TK().tank} cans`); const k = Math.min(room, it.qty); T.fuel = (T.fuel || 0) + k; removeFromSlot(state.inventory, slotIndex, k); return { ok: true, msg: '', float: `+${k} fuel` };
}
export function setServer(state, on) { const I = state.icecream; if (!I?.truck) return fail(''); I.server = !!on; return { ok: true, msg: on ? `A server runs the truck while the market is open: ${'$' + TK().wage} a day` : 'No server: it sells only while you are at it' }; }
// customers a day, by hype, season and weather
export function customersPerDay(state, wet = false, season = 0, hot = false) { const [a, b] = TK().customers, h = (state.icecream?.hype || 0) / 100; return (a + (b - a) * h) * (TK().season[season] ?? 1) * (wet ? TK().rain : 1) * (hot ? TK().hot : 1); }
// the next scoop: from the open tub, or a new tub opened (a melted one goes in the bin)
function nextScoop(state, T) {
  if (T.open?.left > 0) return T.open;
  for (;;) { const t = T.tubs[0]; if (!t) { T.open = null; return null; } t.qty--; if (!t.qty) T.tubs.shift(); const each = (t.each || 0) * freshness(t, state.minutes); state.icecream.sold = (state.icecream.sold || 0) + 1;
    if (each <= 0.01) continue; T.open = { name: t.name, grade: t.grade, price: r2(each / TK().scoops), left: TK().scoops }; return T.open; }
}
// a minute's selling: called each tick with the market's open hours known
export function truckTick(state, dtMinutes, { open, here, wet, season, hot = false, MK, earn }) {
  const I = state.icecream, T = I?.truck; if (!T) return null;
  if ((T.fuel || 0) > 0 && sum(T.tubs)) for (const t of T.tubs) { t.made += dtMinutes; delete t.fz; }   // the freezer, while it has fuel
  const you = open && here && atTruck(state, MK), D = todayOf(state), rate = customersPerDay(state, wet, season, hot), share = you ? (I.server ? 0.5 : 1) : 0;   // Build 456: at the truck, your share comes to you in a line
  const staffSell = n => { let got = 0; for (let k = 0; k < n; k++) { const sc = nextScoop(state, T); if (!sc) break; sc.left--; got += sc.price; D.scoops++; if (!D.kinds.includes(sc.name)) D.kinds.push(sc.name); if (sc.grade >= 3) D.fine = (D.fine || 0) + 1; } got = r2(got); if (got > 0) { state.money = r2(state.money + got); D.money = r2(D.money + got); earn(state, 'icecream', got); } return got; };
  if (I.line?.list?.length || you) lineTick(state, dtMinutes, { place: 'truck', here: you, perDay: rate * share, staff: !!I.server, storeFreezers: () => [], D, sell: n => { D.customers++; staffSell(n); } });
  if (!open || !I.server) return null;
  I.acc = (I.acc || 0) + rate * (1 - share) * dtMinutes / ((CONFIG.market.close - CONFIG.market.open) * 60); let got = 0;
  while (I.acc >= 1) { I.acc -= 1; D.customers++; const n = (D.customers % twoIn(state, 'truck')) === 0 ? 2 : 1, before = D.scoops; got += staffSell(n); if (D.scoops === before) D.walked++; }
  return got > 0 ? { got, tips: 0 } : null;
}
// the night: the server's wage, the hype, the day logged (the fuel is burned with the farm's engines, in sim.js)
export function truckNight(state) {
  const I = state.icecream; if (!I?.truck && !I?.store?.open) return null; const H = TK().hype,   /* Build 455: the store's nights too, once the truck has gone */ D = I.today || { customers: 0, scoops: 0, money: 0, tips: 0, walked: 0, you: 0, kinds: [] }, E = I.store?.open && I.shopDay ? I.shopDay : null;   // Build 452: the store's day counts too
  const servedAll = D.customers - D.walked + (E ? E.customers - E.walked : 0), mine = (D.mine || 0) + (E?.mine || 0), served = mine + (servedAll - mine) * H.staff,   /* Build 455: a customer staff served counts `staff` of one you served */ kinds = new Set([...(D.kinds || []), ...(E?.kinds || [])]).size, scoops = D.scoops + (E?.scoops || 0), fine = (D.fine || 0) + (E?.fine || 0), walked = D.walked + (E ? E.walked + E.queue : 0);
  const wage = I.truck && I.server ? TK().wage : 0; if (wage) state.money = r2(state.money - wage);
  const sg = iceUps(state).sign ? Q().ups.sign : null, gain = sg ? sg.gain : 1;   // Build 458: the painted sign
  const was = I.hype || 0; I.hype = Math.max(0, Math.min(100, was + (served * H.served + Math.min(H.flavourMax, kinds) * H.flavours) * gain + (fine >= scoops / 2 && scoops ? H.fine : 0) + (D.you || E?.you ? H.you : 0) - walked * H.walked - (sg ? sg.drift : H.drift)));
  if (I.truck) I.log = [...(I.log || []), { day: D.day, scoops: D.scoops, money: D.money, tips: D.tips, walked: D.walked, wage }].slice(-7); I.today = null;
  return { ...D, wage, hype: Math.round(I.hype), up: Math.round(I.hype - was) };
}
// how long what is in its freezer lasts at the last few days' pace (null if it has not sold yet)
export function truckDays(state) { const L = (state.icecream?.log || []).slice(-3).filter(l => l.scoops > 0), per = L.length ? L.reduce((a, l) => a + l.scoops, 0) / L.length : 0, left = truckTubs(state) * TK().scoops + (state.icecream?.truck?.open?.left || 0); return per ? Math.round(left / per * 10) / 10 : null; }

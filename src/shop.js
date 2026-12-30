// Build 399: the online shop (ONLINE.md). It replaces the town as the buyer: every crate on a warehouse rack is a listing,
// buyers take whole crates over time (the oldest first), a bought crate is marked and goes out on the next truck, and the
// shop pays what its goods are worth at the town's full price, times its rate. Reviews follow each order: on time, good;
// missed, bad; the rating moves the rate a little and is shown with it.
import { CONFIG } from './config.js';
import { tileAt, WH_RACKS, inDispatch, inWarehouse } from './world.js';
import { salePrice, earn, tally } from './economy.js';
import { isRack, rackSpots, coldCrate, isColdItem } from './warehouse.js';   // Build 403: the cold room's racks too
import { dayOf, ledger, isDcrate, truckBays, truckOf, crateHolds } from './sim.js';
import { hashString } from './rng.js';
import { freshness, isFrozen, isPoor, keepOf } from './cold.js';   // Build 401: food
import { isFoodItem, foodCrate } from './van.js';
import { noteVan } from './ladder.js';   // Build 776
import { nextTrains, trainSlots, ensureFreight } from './station.js';
import { addKnown, knownPay } from './known.js';   // Build 757
import { autoCrates } from './whauto.js';   // Build 421   // Build 400: far buyers' trains

const O = () => CONFIG.online, r2 = v => Math.round(v * 100) / 100, fail = msg => ({ ok: false, msg });
export function ensureShop(state) { const S = state.shop || (state.shop = { open: false, pool: 0, perDay: 0, reviews: [], log: [] }); if (S.open && S.perDay == null) { S.perDay = Math.max(O().perDayFloor, Math.round((S.demand || 0) / 100)); S.pool = 0; S.farPool = 0; } return S; }   // Build 410: a shop from before counts orders now
export const shopOpen = state => !!state.shop?.open;
// Build 426: bulk bins are gone once the shop is open (only a bought crate goes on a train, and a bin is never listed):
// every bin on the farm becomes an ordinary crate with what it holds, and bins not yet set down are paid back
export function retireBins(state) {
  if (state.binsRetired) return 0; state.binsRetired = true; let n = 0; const un = c => { if (c?.bin) { delete c.bin; delete c.stack; n++; } };
  for (const t of state.world.tiles) un(t.obj);
  for (const c of [...(state.forklift?.crates || []), ...(state.truck4?.bed || []), ...(state.freight?.yard || []), ...(state.freight?.wagons || [])]) un(c);
  for (const b of truckBays(state)) for (const c of truckOf(state, b)?.bed || []) un(c);
  const B = CONFIG.freight.train.bins, each = B.price / B.pack, pay = slots => { for (let i = 0; i < (slots || []).length; i++) if (slots[i]?.kind === 'bin') { state.money = r2(state.money + slots[i].qty * each); n += slots[i].qty; slots[i] = null; } };
  pay(state.inventory?.slots); pay(state.chest?.slots); pay(state.barrow?.slots); pay(state.hcart?.slots); for (const t of state.world.tiles) if (t.obj?.kind === 'chest') pay(t.obj.slots);
  return n;
}
// opening: buyers to match what the farm already sells, in goods' worth
export function openShop(state) {
  const S = ensureShop(state); if (S.open) return false; const H = ledger(state).history || [], days = H.filter(d => d.sale > 0);
  const avg = days.length ? days.reduce((a, d) => a + (d.sold || 0), 0) / days.length / crateHolds(state) : 0; S.perDay = Math.max(O().perDayFloor, Math.round(avg * O().perDayStart)); S.open = true; S.openedDay = dayOf(state);   // Build 410: the crates the farm sold a day, half as many again
  retireBins(state);   // Build 426
  return true;
}
// what a crate's goods fetch at the town's full price, stars and all
export const goodsWorth = (state, c) => r2((c?.items || []).reduce((a, it) => a + (isFoodItem(it) ? (isFrozen(it, state.minutes) || isPoor(it) ? 0 : (it.each || 0) * freshness(it, state.minutes)) : salePrice(state, it)) * (it.qty || 1), 0));   // Build 401: food at what the grocer pays for it fresh
// Build 401: how a crate or an item leaves the farm: crops (and dried goods, eggs) by truck, food by the van
export const shipWay = it => it?.items ? (it.sold?.far ? 'rail' : foodCrate(it) ? 'van' : coldCrate(it) ? 'cold' : 'truck') : isFoodItem(it) ? 'van' : isColdItem(it) ? 'cold' : ['crop', 'product', 'egg'].includes(it?.kind) ? 'truck' : null;   // Build 403: milk and meat need cold
export const SHIP_WORDS = { truck: 'in a crate, by truck', van: 'in a crate, by the van', rail: 'by train, on the freight vehicle', cold: 'needs cold: the cold room, then a refrigerated truck' };
export const hasReefer = state => !!state.truck?.cold;   // Build 403: the refrigeration unit, fitted to the first truck (and a refrigerated wagon on the train with it)
export function shopRating(state) { const R = ensureShop(state).reviews; return R.length ? R.reduce((a, r) => a + r.stars, 0) / R.length : null; }
// the rate, part by part: each shown on its own line
export function shopRate(state, far = false, cold = false) {
  const S = ensureShop(state), rt = shopRating(state), rev = rt == null ? 0 : r2(Math.max(-1, Math.min(1, (rt - 3) / 2)) * O().reviewSpan * ((S.web?.stage || 0) >= 3 ? 2 : 1)), web = r2(webRate(state)), fr = far ? O().far : 0, cl = cold ? O().cold : 0, kn = knownPay(state);   /* Build 777: people who know the farm pay a little more */
  return { base: O().base, website: web, reviews: rev, far: fr, cold: cl, people: kn, total: r2(O().base + web + rev + fr + cl + kn) };
}
// Build 400: far buyers come with the railway (its freight bay on the farm): a second stream of orders, each for a train
export const farOpen = state => shopOpen(state) && !!state.freightOpen && !!state.truck4?.freight;
export const shopFarDemand = state => farOpen(state) ? r1(shopDemand(state) * O().farDemand) : 0;
// the train a far order goes on: the next one at least `trainMargin` hours off
export function farTrainDay(state) { const TC = CONFIG.freight.train, [a, b] = nextTrains(state, 2), h = (state.minutes % 1440) / 60; return a === dayOf(state) && h > TC.depart - O().trainMargin ? b : a; }
export const farPending = state => allCrates(state).filter(c => c.sold?.far && c.sold.day === farTrainDay(state)).length;
// Build 419: the adverts' upgrades: the level of each (0 none) and the number it gives now
export const adUpLevel = (state, id) => state.shop?.ads?.ups?.[id] || 0;
export const adUpOf = id => O().adUps.find(u => u.id === id);
export const adUpValue = (state, id, lv = adUpLevel(state, id)) => adUpOf(id).v[Math.min(lv, adUpOf(id).v.length - 1)];
export function buyAdUp(state, id) {
  const U = adUpOf(id), lv = adUpLevel(state, id); if (!U || !state.shop?.ads) return fail(''); if (lv >= U.prices.length) return fail('Bought already');
  const price = U.prices[lv]; if (state.money < price) return fail(`It costs ${'$' + price.toLocaleString()}`);
  state.money = r2(state.money - price); const D = state.shop.ads; D.ups = D.ups || {}; D.ups[id] = lv + 1; return { ok: true, msg: `${U.names[lv]}: done` };
}
// Build 418: your usual orders a day: the buyers the shop opened with, and your regulars
export const regularsOf = state => state.shop?.regulars || 0;
export const usualOrders = state => ensureShop(state).perDay + regularsOf(state) * adUpValue(state, 'loyalty');   // Build 419: the loyalty card
const adNote = (state, t) => { const D = state.shop?.ads; if (!D) return; D.log.unshift(t); D.log.length = Math.min(D.log.length, O().ads.log); };
// Build 425: an order that went wrong was a regular's as often as regulars make up your orders: only then does one go
const loseRegular = (state, why, key = '') => { const S = ensureShop(state); if (!(S.regulars > 0)) return; const share = S.regulars * adUpValue(state, 'loyalty') / Math.max(1, usualOrders(state)); if ((hashString(`lose${key}${S.regulars}${dayOf(state)}`) % 1000) / 1000 >= share) return; S.regulars--; adNote(state, `A regular stopped ordering: ${why}`); };
const gainRegular = (state, crop, n = 1, why = null) => { const S = ensureShop(state), D = S.ads; S.regulars = (S.regulars || 0) + n; S.regularsEver = (S.regularsEver || 0) + n; if (D) { if (D.regDay?.day !== dayOf(state)) D.regDay = { day: dayOf(state), n: 0 }; D.regDay.n += n; } adNote(state, why || `A buyer from your ${crop} advert is a regular now`); };   // Build 419: counted for the day's funnel
export const shopDemand = state => r1(usualOrders(state) * (1 + webPace(state)));   // Build 410: orders a day, near buyers (Build 408: more with the website)
const r1 = v => Math.round(v * 10) / 10;
// Build 410: how many orders a crate counts as: one for a crate of your usual worth, a little more for a far dearer one
export const orderCost = (state, c) => { const w = goodsWorth(state, c), ref = state.shop?.ref || w; return !(w > 0) ? 1 : Math.max(O().sizeMin, Math.min(O().sizeMax, Math.pow(w / ref, O().sizeExp))) * (1 - O().photoSpeed * photoOf(state, leadSpecies(c))); };   // Build 415: a good photo sells it sooner
export const shopToday = state => r2(dayNoise(state) - 1);   // how busy today is: -0.25 to +0.25
// ---------- Build 408: the website ----------
// Its stages are bought at the desk and built over game days; a built stage goes live when its design work is done (for
// the first, the banner: a name, two colours, a logo) and you publish it. What each live stage adds is summed here
export const webOf = state => { const S = ensureShop(state); return S.web || (S.web = { stage: 0, build: null, page: {} }); };
const liveStages = state => O().web.slice(0, state.shop?.web?.stage || 0);
export const webRate = state => liveStages(state).reduce((a, w) => a + (w.rate || 0), 0);
export const webPace = state => liveStages(state).reduce((a, w) => a + (w.pace || 0), 0);
export const webReady = state => { const b = state.shop?.web?.build; return !!b && dayOf(state) >= b.ready; };
// the next stage to buy, and what it would do: the rate and the buyers' pace before and after
export function webNext(state) {
  const W = webOf(state), i = W.stage, st = O().web[i]; if (!st) return null; const r0 = shopRate(state).total, p0 = shopDemand(state);
  return { i, ...st, rateNow: r0, rateAfter: r2(r0 + (st.rate || 0)), paceNow: p0, paceAfter: r1(usualOrders(state) * (1 + webPace(state) + (st.pace || 0))) };
}
export function buyWebStage(state) {
  if (!shopOpen(state)) return fail('The shop is not open'); const W = webOf(state), N = webNext(state);
  if (!N) return fail('Every stage is built'); if (W.build) return fail('One stage at a time: the one being built first'); if (!N.open) return fail('Coming soon');
  if (state.money < N.price) return fail(`It costs ${'$' + N.price.toLocaleString()}`);
  state.money = r2(state.money - N.price); W.build = { stage: N.i + 1, ready: dayOf(state) + N.days }; return { ok: true, msg: `Being built: ready on day ${W.build.ready}. Design it meanwhile.` };
}
// the banner: a name (letters, numbers, spaces, a few marks; up to 20), two colours and a logo from the lists
export function setPage(state, f) {
  const P = webOf(state).page, C = O().webColours;
  if (f.name != null) P.name = String(f.name).replace(/[^A-Za-z0-9 '&.-]/g, '').slice(0, 20);
  if (f.c1 != null && f.c1 >= 0 && f.c1 < C.length) P.c1 = f.c1 | 0; if (f.c2 != null && f.c2 >= 0 && f.c2 < C.length) P.c2 = f.c2 | 0;
  if (f.logo != null && O().webLogos.includes(f.logo)) P.logo = f.logo; return { ok: true, msg: '' };
}
// Build 415: the web address, yours to choose (letters, numbers, hyphens; up to 24); the shop's name till then
export const webAddress = state => { const P = webOf(state).page; return P.addr || (P.name || 'your-farm').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'your-farm'; };
export function setAddress(state, a) { webOf(state).page.addr = String(a || '').toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').slice(0, 24); return { ok: true, msg: '' }; }
// Build 415: the second stage, photos. A crate sells sooner for a good photo of the crop most of it is; a shot is scored on
// how centred the crop is in the frame and how well lit, both set by you at the camera (the crop's spot and the right light
// are new each time you open it). The best shot of each crop is kept
export const leadSpecies = c => { const by = {}; for (const it of c?.items || []) if (it.species) by[it.species] = (by[it.species] || 0) + (it.qty || 1); return Object.keys(by).sort((a, b) => by[b] - by[a])[0] || null; };
export const photoOf = (state, sp) => (state.shop?.web?.stage || 0) >= 2 && sp ? state.shop.web.page.photos?.[sp] || 0 : 0;
export const photoScore = (shot, cx, cy, light) => Math.round(Math.max(0, 1 - Math.hypot(shot.ox + cx, shot.oy + cy) / O().photoReach) * Math.max(0, 1 - Math.abs(light - shot.ideal) / O().photoLight) * 100) / 100;
export function newShot(state, sp) { const h = hashString(`shot${sp}${state.minutes}${Math.random()}`); return { sp, ox: (h % 17) - 8, oy: ((h >>> 5) % 13) - 6, ideal: 30 + ((h >>> 10) % 50) }; }
export function takePhoto(state, shot, cx, cy, light) {
  const W = webOf(state); if (W.stage < 1 || (W.stage < 2 && W.build?.stage !== 2)) return fail('Build the photos stage first'); if (!shot?.sp || !state.species[shot.sp]) return fail('');
  const q = photoScore(shot, cx, cy, light), P = W.page; P.photos = P.photos || {}; const was = P.photos[shot.sp] || 0; if (q > was) P.photos[shot.sp] = q;
  return { ok: true, q, best: Math.max(q, was), msg: q > was ? `A ${Math.round(q * 100)}% shot: kept` : `A ${Math.round(q * 100)}% shot: your ${Math.round(was * 100)}% one is better, kept` };
}
// Build 416: the reviews shown on the page, chosen from your real ones (up to `feature`); toggled on and off
export function featureReview(state, i) {
  const R = ensureShop(state).reviews[i], P = webOf(state).page; if (!R) return fail(''); P.featured = P.featured || [];
  const k = P.featured.findIndex(f => f.who === R.who && f.text === R.text && f.day === R.day); if (k >= 0) { P.featured.splice(k, 1); return { ok: true, msg: '' }; }
  if (P.featured.length >= O().feature) return fail(`Up to ${O().feature} on show: take one off first`); P.featured.push({ ...R }); return { ok: true, msg: '' };
}
// Build 417: a crate bought outside the usual pace (an advert's click): marked as any order is
export function markSold(state, c, byFar = false, via = null) {
  const S = ensureShop(state), w = goodsWorth(state, c), rate = shopRate(state, byFar, coldCrate(c)).total; S.ref = S.ref ? S.ref * O().refKeep + w * (1 - O().refKeep) : w;
  c.sold = { at: state.minutes, worth: w, value: r2(w * rate), rate, no: (S.orders = (S.orders || 0) + 1), ...(via ? { via } : {}) };
  S.log.unshift({ no: c.sold.no, at: state.minutes, value: c.sold.value, far: byFar, via }); S.log.length = Math.min(S.log.length, O().log); return c.sold;
}
export const bannerDone = state => { const P = webOf(state).page; return !!P.name?.trim() && P.c1 != null && P.c2 != null && P.c1 !== P.c2 && !!P.logo; };
export function publishStage(state) {
  const W = webOf(state); if (!W.build) return fail('Nothing is being built'); if (!webReady(state)) return fail(`Still being built: ready on day ${W.build.ready}`);
  if (W.build.stage === 1 && !bannerDone(state)) return fail('Finish the banner first: a name, two different colours and a logo');
  if (W.build.stage === 2 && !Object.keys(W.page.photos || {}).length) return fail('Take a photo of a crop first');   // Build 415
  if (W.build.stage === 3 && !(W.page.featured || []).length) return fail('Choose a review to show first');   // Build 416
  W.stage = W.build.stage; W.build = null; return { ok: true, msg: `${O().web[W.stage - 1].name} is live` };
}
const dayNoise = state => 1 + (((hashString('shop' + dayOf(state)) % 1000) / 1000) * 2 - 1) * O().noise;   // a day busier or quieter, the same all day
// every crate on the racks, where it stands
export function shelvedCrates(state) { const out = []; if (!state.world.warehouse) return out; for (const R of rackSpots(state)) { const o = tileAt(state.world, R.x, R.y)?.obj; if (isRack(o)) o.shelves.forEach((c, i) => c && out.push({ c, x: R.x, y: R.y, i })); } return out; }
export const listedCrates = state => shelvedCrates(state).filter(r => !r.c.sold).sort((a, b) => (a.c.listedAt ?? 0) - (b.c.listedAt ?? 0));
// how long until a listed crate sells, in game hours: the worth of those ahead of it, less what buyers have waiting, at the day's pace
export function crateEta(state, c) {
  const D = shopDemand(state) + shopFarDemand(state); if (!D) return null; let ahead = 0; for (const r of listedCrates(state)) { ahead += orderCost(state, r.c); if (r.c === c) break; }
  return Math.max(0, ahead - (state.shop?.pool || 0) - (state.shop?.farPool || 0)) / D * 24;
}
// a minute: buyers come, and take the oldest crates their money reaches
export function shopTick(state, dtMinutes) {
  if (state.world.coldroom) for (const r of shelvedCrates(state)) if (tileAt(state.world, r.x, r.y)?.obj?.cold) for (const it of r.c.items || []) if (it.made != null) it.made += dtMinutes * (1 - (keepOf({ kind: it.product === 'milk' ? 'milk' : 'meat' })?.fridge ?? 1));   // Build 403: the cold room ages milk and meat as a fridge does
  const S = state.shop; if (!S?.open) return; const L = listedCrates(state), k = dtMinutes / 1440 * dayNoise(state), far = farOpen(state);
  S.pool = (S.pool || 0) + shopDemand(state) * k; S.farPool = far ? (S.farPool || 0) + shopFarDemand(state) * k : 0;
  if (!L.length) { if (S.pool > shopDemand(state) / 24) S.turned = true; S.pool = Math.min(S.pool, shopDemand(state) / 24); S.farPool = Math.min(S.farPool, shopFarDemand(state) / 24); return; }
  let room = far ? trainSlots(state) - farPending(state) : 0;   // Build 400: far buyers take what the next train has room for
  for (const r of L) { const w = goodsWorth(state, r.c), n = orderCost(state, r.c), cold = coldCrate(r.c), byFar = far && room > 0 && S.farPool >= n && (!cold || hasReefer(state)); if (!byFar && n > S.pool) break;   // Build 401: near food goes by the van (Build 410: in orders; 776: far buyers take food too, by train)
    if (byFar) { S.farPool -= n; room--; } else S.pool -= n; S.ref = S.ref ? S.ref * O().refKeep + w * (1 - O().refKeep) : w; const rate = shopRate(state, byFar, cold).total;   // Build 410: your usual crate follows what you sell
    r.c.sold = { at: state.minutes, worth: w, value: r2(w * rate), rate, no: (S.orders = (S.orders || 0) + 1), ...(byFar ? { far: true, day: farTrainDay(state) } : {}) };
    S.log.unshift({ no: r.c.sold.no, at: state.minutes, value: r.c.sold.value, far: byFar }); S.log.length = Math.min(S.log.length, O().log); }
}
// Build 416: a review has a few words and a name now, for the page to show
const WHO = ['Mabel of Hillcrest', 'Tom, the Old Mill', 'Priya in Fenwick', 'Arthur B.', 'the Crumb Bakery', 'Nell & Jo', 'Dr Wilkes', 'Hattie, age 9', 'Gus at the pub', 'Mrs Okafor', 'Rory from Lower Down', 'the Vicar'];
const SAYS = { 5: ['Lovely %c, right on time.', 'Fresh as anything. Will order again.', '%c like my gran used to grow.', 'Perfect. The dog is jealous.', 'Arrived before I finished my tea.'], 4: ['Good %c. One was a bit shy.', 'Nice crate, a touch late.', 'Tasty. Box smelled of hay.'], 3: ['Fine. Just fine.', '%c were %c. Nothing more to say.'], 2: ['Not what I hoped for.', 'Took its time, that order.'], 1: ['Never came. Bought from the town instead.', 'Waited all day. Nothing.'] };
const pick = (list, k) => list[Math.abs(k) % list.length];
const review = (state, stars, crop = '', text = null, k = 0) => { const S = ensureShop(state), h = hashString(`rv${S.orders || 0}${dayOf(state)}${k}${stars}`); S.reviews.push({ day: dayOf(state), stars, who: pick(WHO, h), text: (text || pick(SAYS[stars] || SAYS[3], h >>> 4)).replace(/%c/g, crop || 'crops') }); if (S.reviews.length > O().reviews) S.reviews.shift(); };
// Build 416: complaints. A share of delivered orders brings one. Without customer service it is simply a poor review;
// with it, it waits at the desk a day: a good answer turns it into a good review, a bad one into the worst
export const COMPLAINTS = [
  { says: 'My %c looked at me. I want a refund.', replies: [['Sorry! A fresh one goes out tomorrow.', 5], ['Vegetables do not have eyes.', 3], ['It likes you.', 1]] },
  { says: 'There was a beetle in my crate. He has moved in now.', replies: [['So sorry: here is a discount for next time.', 5], ['That is a free beetle.', 2], ['Please send him back, he is ours.', 3]] },
  { says: 'The %c were too orange.', replies: [['We will pick a calmer batch for you.', 4], ['That is the colour they come in.', 3], ['Have you tried sunglasses?', 1]] },
  { says: 'My crate came upside down. So did my day.', replies: [['Sorry: we will tell the driver to mind it.', 5], ['The crops did not mind.', 2], ['Turn the crate the right way up.', 1]] },
  { says: 'I ordered %c and got %c. I wanted more %c.', replies: [['A few extra go in your next one, on us.', 5], ['You got all you ordered.', 3], ['Order more next time.', 1]] },
  { says: 'Your website said "fresh". It did not say THIS fresh.', replies: [['Thank you! Picked the morning it left.', 5], ['Is that a complaint?', 3], ['We cannot help being good.', 4]] },
  { says: 'The delivery man winked at my cat.', replies: [['We will have a word with him.', 4], ['The cat started it.', 2], ['He winks at everyone.', 3]] },
  { says: 'Too heavy to lift. I had to eat some first.', replies: [['Smaller crates are on their way, sorry.', 5], ['That is how crates work.', 2], ['Good, wasn\'t it?', 3]] },
];
export const inboxOf = state => ensureShop(state).inbox || (ensureShop(state).inbox = []);
export function answerComplaint(state, id, choice) {
  const I = inboxOf(state), k = I.findIndex(m => m.id === id); if (k < 0) return fail('That one has been dealt with');
  const m = I[k], C = COMPLAINTS[m.c], rep = C.replies[choice]; if (!rep) return fail(''); I.splice(k, 1);
  review(state, rep[1], m.crop, null, m.id); if (rep[1] >= 4 && m.ad) gainRegular(state, m.crop); if (rep[1] <= 2) loseRegular(state, `${m.who} did not like your answer`, m.id);   // Build 418
  return { ok: true, msg: rep[1] >= 4 ? `${m.who} is happy again: a ${rep[1]}-star review` : rep[1] <= 2 ? `${m.who} did not like that: ${rep[1]} ${rep[1] === 1 ? 'star' : 'stars'}` : `${m.who} shrugs: 3 stars` };
}
// on a truck's run: its bought crates are delivered and paid for; returns { n, value, crates } and takes them off the bed
export function deliverBed(state, bed) {
  let n = 0, value = 0, count = 0; const keep = [];
  for (const c of bed) { if (!c.sold) { keep.push(c); continue; } n++; value += c.sold.value; for (const it of c.items || []) { count += it.qty || 1; tally(state, it.species, 'sold', it.qty); if (isFoodItem(it) && state.kitchen) noteVan(state, it.dish, it.grade, it.qty || 1); }   /* Build 776: food sold online counts for the kitchen's next dishes and for mastery, near or far */ addKnown(state, c.sold.late ? CONFIG.known.online.late : CONFIG.known.online.crate);
    const crop = state.species[leadSpecies(c)]?.name || 'crops', h = hashString(`cmp${c.sold.no}`);
    if (h % 1000 < O().complain * 1000) { const ci = (h >>> 3) % COMPLAINTS.length, who = pick(WHO, h >>> 7), says = COMPLAINTS[ci].says.replace(/%c/g, crop);
      if ((state.shop?.web?.stage || 0) >= 4) inboxOf(state).push({ id: c.sold.no, c: ci, crop, who, says, day: dayOf(state), ...(c.sold.via === 'ad' ? { ad: true } : {}) }); else { review(state, 2, crop, says, c.sold.no); loseRegular(state, `“${says}”`, c.sold.no); } }
    else { review(state, c.sold.late ? 3 : 5, crop, null, c.sold.no); if (c.sold.via === 'ad' && (hashString(`stay${c.sold.no}`) % 1000) / 1000 < (c.sold.late ? O().regulars.stayLate : O().regulars.stay)) gainRegular(state, crop); } }   // Build 418: an advert's buyer may stay
  value = r2(value); if (value > 0) { state.money = r2(state.money + value); earn(state, 'shop', value); state.stats.sold += count; const S = ensureShop(state); S.crops = (S.crops || 0) + count; }   // S.crops: toward the railway
  return { n, value, count, keep };
}
// Build 400: a train leaving with far orders: each paid at its value, a good review. Returns { n, value, count, keep }
export const deliverWagons = (state, crates) => deliverBed(state, crates);
// every crate on the farm, wherever it is: racks, the ground, your arms, the forks, the truck beds
export function allCrates(state) {
  const out = shelvedCrates(state).map(r => r.c), w = state.world;
  for (const t of w.tiles) if (isDcrate(t)) out.push(t.obj);
  if (state.carrying === 'dcrate' && state.carriedCrate) out.push(state.carriedCrate);
  for (const c of state.forklift?.crates || []) out.push(c);
  if (state.truck) for (const b of truckBays(state)) for (const c of truckOf(state, b).bed || []) out.push(c);
  for (const c of state.truck4?.freight ? state.truck4.bed || [] : []) out.push(c);   // Build 400: the freight vehicle, the yard, the train
  for (const c of state.van?.bed || []) out.push(c);   // Build 401: the van
  if (state.freight) for (const c of [...(state.freight.yard || []), ...(state.freight.wagons || [])]) out.push(c);
  for (const c of autoCrates(state)) out.push(c);   // Build 421: on the crane's hook, or the rollers
  return out;
}
// where a crate is, in words, for the shop's screen
export function crateWhere(state, c) {
  for (const r of shelvedCrates(state)) if (r.c === c) { const k = WH_RACKS.findIndex(q => q.x === r.x && q.y === r.y); return `${k < 0 ? 'cold room rack ' + (r.x - 54) : 'rack ' + (k + 1)}, ${['bottom', 'middle', 'top'][r.i]} shelf`; }
  if (state.whAuto?.job?.c === c) return 'on the crane'; if (state.whAuto?.rin?.c === c || state.whAuto?.rout?.c === c) return 'on the rollers';   // Build 421
  if (state.carriedCrate === c) return 'in your arms'; if (state.forklift?.crates?.includes(c)) return 'on the forklift';
  if (state.truck) for (const b of truckBays(state)) if ((truckOf(state, b).bed || []).includes(c)) return 'on the truck';
  if (state.truck4?.freight && (state.truck4.bed || []).includes(c)) return 'on the freight vehicle'; if ((state.van?.bed || []).includes(c)) return 'on the van'; if (state.freight?.yard?.includes(c)) return 'in the station yard'; if (state.freight?.wagons?.includes(c)) return 'on the train';
  const w = state.world; for (let i = 0; i < w.tiles.length; i++) if (w.tiles[i].obj === c) { const x = i % w.w, y = Math.floor(i / w.w); return inDispatch(x, y) ? 'on the dispatch row' : inWarehouse(x, y) ? 'on the warehouse floor' : 'out on the farm'; }
  return '';
}
// the night: a bought crate the trucks went without is cancelled (the buyer goes elsewhere) and it is listed again
export function shopNight(state) {
  const S = state.shop; if (!S?.open) return null; let missed = 0;
  const cs = (state.shop?.web?.stage || 0) >= 4;   // Build 416: with customer service a late near order gets a day's grace, once
  for (const c of allCrates(state)) if (c.sold && (c.sold.far ? c.sold.day < dayOf(state) : state.minutes - c.sold.at >= O().grace)) {   // Build 426: a far order once its train's day is over (the night runs as you wake: on the train's own morning it was still to go)
    if (cs && !c.sold.far && !c.sold.late) { c.sold.late = true; c.sold.at = state.minutes; continue; }
    delete c.sold; c.listedAt = state.minutes; missed++; addKnown(state, CONFIG.known.online.missed); review(state, 1); loseRegular(state, 'an order never came', missed); }   // Build 400: a far order, once its train has gone
  const I = inboxOf(state); for (const m of I.filter(m => dayOf(state) - m.day >= O().inboxDays)) { review(state, 2, m.crop, `${m.says} (no answer)`, m.id); I.splice(I.indexOf(m), 1); loseRegular(state, `${m.who} got no answer`, m.id); }   // Build 416: an unanswered complaint
  const fr = adUpValue(state, 'friend') * (S.regulars || 0); if (fr > 0) { const n = Math.floor(fr) + ((hashString(`friend${dayOf(state)}`) % 1000) / 1000 < fr % 1 ? 1 : 0); if (n) gainRegular(state, '', n, `${n} ${n === 1 ? 'friend' : 'friends'} of your regulars started ordering`); }   // Build 419: tell a friend
  if (S.regulars > 0) { const want = S.regulars * (S.turned ? O().regulars.leaveEmpty : O().regulars.leave) * adUpValue(state, 'newsletter'), go = Math.min(S.regulars, Math.floor(want) + ((hashString(`left${dayOf(state)}`) % 1000) / 1000 < want % 1 ? 1 : 0));   // Build 418: regulars drift off, faster after a day with nothing listed
    if (go) { S.regulars -= go; adNote(state, `${go} ${go === 1 ? 'regular' : 'regulars'} drifted off${S.turned ? ': buyers found nothing listed today' : ''}`); } }
  S.turned = false; return { missed };
}
// a crate's state in words, for cards and labels
export function saleWords(state, c) {
  if (c?.sold) return `Sold (order ${c.sold.no}): ${'$' + c.sold.value.toFixed(2)}, ${c.sold.far ? `far: on the day ${c.sold.day} train` : foodCrate(c) ? 'on the next van' : coldCrate(c) ? 'on the refrigerated truck' : 'on the next truck'}`;
  if (c?.listedAt != null && shopOpen(state)) { const h = crateEta(state, c); return `Listed: ${'$' + r2(goodsWorth(state, c) * shopRate(state, false, coldCrate(c)).total).toFixed(2)}${h != null ? `, sells in ${h < 1 ? 'under an hour' : '~' + Math.ceil(h) + ' h'}` : ''}`; }
  return '';
}

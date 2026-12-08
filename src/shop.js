// Build 399: the online shop (ONLINE.md). It replaces the town as the buyer: every crate on a warehouse rack is a listing,
// buyers take whole crates over time (the oldest first), a bought crate is marked and goes out on the next truck, and the
// shop pays what its goods are worth at the town's full price, times its rate. Reviews follow each order: on time, good;
// missed, bad; the rating moves the rate a little and is shown with it.
import { CONFIG } from './config.js';
import { tileAt, WH_RACKS, inDispatch, inWarehouse } from './world.js';
import { salePrice, earn, tally } from './economy.js';
import { isRack } from './warehouse.js';
import { dayOf, ledger, isDcrate, truckBays, truckOf } from './sim.js';
import { hashString } from './rng.js';

const O = () => CONFIG.online, r2 = v => Math.round(v * 100) / 100;
export const ensureShop = state => state.shop || (state.shop = { open: false, pool: 0, demand: 0, stage: 0, reviews: [], log: [] });
export const shopOpen = state => !!state.shop?.open;
// opening: buyers to match what the farm already sells, in goods' worth
export function openShop(state) {
  const S = ensureShop(state); if (S.open) return false; const H = ledger(state).history || [], days = H.filter(d => d.sale > 0);
  const avg = days.length ? days.reduce((a, d) => a + d.sale, 0) / days.length : 0; S.demand = Math.round(Math.max(O().demandFloor, avg * O().demandStart)); S.open = true; S.openedDay = dayOf(state); return true;
}
// what a crate's goods fetch at the town's full price, stars and all
export const goodsWorth = (state, c) => r2((c?.items || []).reduce((a, it) => a + salePrice(state, it) * (it.qty || 1), 0));
export function shopRating(state) { const R = ensureShop(state).reviews; return R.length ? R.reduce((a, r) => a + r.stars, 0) / R.length : null; }
// the rate, part by part: each shown on its own line
export function shopRate(state) {
  const S = ensureShop(state), rt = shopRating(state), rev = rt == null ? 0 : r2(Math.max(-1, Math.min(1, (rt - 3) / 2)) * O().reviewSpan), web = r2((S.stage || 0) * O().website);
  return { base: O().base, website: web, reviews: rev, total: r2(O().base + web + rev) };
}
export const shopDemand = state => Math.round(ensureShop(state).demand * (1 + 0.25 * (ensureShop(state).stage || 0)));   // dollars of goods a day
const dayNoise = state => 1 + (((hashString('shop' + dayOf(state)) % 1000) / 1000) * 2 - 1) * O().noise;   // a day busier or quieter, the same all day
// every crate on the racks, where it stands
export function shelvedCrates(state) { const out = []; if (!state.world.warehouse) return out; for (const R of WH_RACKS) { const o = tileAt(state.world, R.x, R.y)?.obj; if (isRack(o)) o.shelves.forEach((c, i) => c && out.push({ c, x: R.x, y: R.y, i })); } return out; }
export const listedCrates = state => shelvedCrates(state).filter(r => !r.c.sold).sort((a, b) => (a.c.listedAt ?? 0) - (b.c.listedAt ?? 0));
// how long until a listed crate sells, in game hours: the worth of those ahead of it, less what buyers have waiting, at the day's pace
export function crateEta(state, c) {
  const D = shopDemand(state); if (!D) return null; let ahead = 0; for (const r of listedCrates(state)) { ahead += goodsWorth(state, r.c); if (r.c === c) break; }
  return Math.max(0, ahead - (state.shop?.pool || 0)) / D * 24;
}
// a minute: buyers come, and take the oldest crates their money reaches
export function shopTick(state, dtMinutes) {
  const S = state.shop; if (!S?.open) return; const L = listedCrates(state);
  S.pool = (S.pool || 0) + shopDemand(state) / 1440 * dtMinutes * dayNoise(state); if (!L.length) { S.pool = Math.min(S.pool, shopDemand(state) / 24); return; }
  for (const r of L) { const w = goodsWorth(state, r.c); if (w > S.pool) break; S.pool -= w; const rate = shopRate(state).total; r.c.sold = { at: state.minutes, worth: w, value: r2(w * rate), rate, no: (S.orders = (S.orders || 0) + 1) }; S.log.unshift({ no: r.c.sold.no, at: state.minutes, value: r.c.sold.value, what: (r.c.items || []).length }); S.log.length = Math.min(S.log.length, O().log); }
}
const review = (state, stars) => { const S = ensureShop(state); S.reviews.push({ day: dayOf(state), stars }); if (S.reviews.length > O().reviews) S.reviews.shift(); };
// on a truck's run: its bought crates are delivered and paid for; returns { n, value, crates } and takes them off the bed
export function deliverBed(state, bed) {
  let n = 0, value = 0, count = 0; const keep = [];
  for (const c of bed) { if (!c.sold) { keep.push(c); continue; } n++; value += c.sold.value; for (const it of c.items || []) { count += it.qty || 1; tally(state, it.species, 'sold', it.qty); } review(state, 5); }
  value = r2(value); if (value > 0) { state.money = r2(state.money + value); earn(state, 'shop', value); state.stats.sold += count; const S = ensureShop(state); S.crops = (S.crops || 0) + count; }   // S.crops: toward the railway
  return { n, value, count, keep };
}
// every crate on the farm, wherever it is: racks, the ground, your arms, the forks, the truck beds
export function allCrates(state) {
  const out = shelvedCrates(state).map(r => r.c), w = state.world;
  for (const t of w.tiles) if (isDcrate(t)) out.push(t.obj);
  if (state.carrying === 'dcrate' && state.carriedCrate) out.push(state.carriedCrate);
  for (const c of state.forklift?.crates || []) out.push(c);
  if (state.truck) for (const b of truckBays(state)) for (const c of truckOf(state, b).bed || []) out.push(c);
  return out;
}
// where a crate is, in words, for the shop's screen
export function crateWhere(state, c) {
  for (const r of shelvedCrates(state)) if (r.c === c) return `rack ${WH_RACKS.findIndex(q => q.x === r.x && q.y === r.y) + 1}, ${['bottom', 'middle', 'top'][r.i]} shelf`;
  if (state.carriedCrate === c) return 'in your arms'; if (state.forklift?.crates?.includes(c)) return 'on the forklift';
  if (state.truck) for (const b of truckBays(state)) if ((truckOf(state, b).bed || []).includes(c)) return 'on the truck';
  const w = state.world; for (let i = 0; i < w.tiles.length; i++) if (w.tiles[i].obj === c) { const x = i % w.w, y = Math.floor(i / w.w); return inDispatch(x, y) ? 'on the dispatch row' : inWarehouse(x, y) ? 'on the warehouse floor' : 'out on the farm'; }
  return '';
}
// the night: a bought crate the trucks went without is cancelled (the buyer goes elsewhere) and it is listed again
export function shopNight(state) {
  const S = state.shop; if (!S?.open) return null; let missed = 0;
  for (const c of allCrates(state)) if (c.sold && state.minutes - c.sold.at >= O().grace) { delete c.sold; c.listedAt = state.minutes; missed++; review(state, 1); }
  return { missed };
}
// a crate's state in words, for cards and labels
export function saleWords(state, c) {
  if (c?.sold) return `Sold (order ${c.sold.no}): ${'$' + c.sold.value.toFixed(2)}, on the next truck`;
  if (c?.listedAt != null && shopOpen(state)) { const h = crateEta(state, c); return `Listed: ${'$' + r2(goodsWorth(state, c) * shopRate(state).total).toFixed(2)}${h != null ? `, sells in ${h < 1 ? 'under an hour' : '~' + Math.ceil(h) + ' h'}` : ''}`; }
  return '';
}

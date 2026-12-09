// Build 417: adverts, modelled on Google Ads and made a game (ONLINE.md). A campaign is for one crop: a headline, a daily
// budget and the most you'll pay for a click. Every game hour the people looking for that crop see the ads ranked by bid
// × quality (your photo of it, your rating, the crop named in the headline, and whether you have any listed); you pay
// for each click just over what would have kept the ad below you; a click that buys takes a listed crate of that crop at
// once. Named rival farms bid too, each in its own way and never quite the same two hours running. The workings are kept
// for the desk to show: the hour's ranking on each crop and every number of each campaign, today and yesterday.
import { CONFIG } from './config.js';
import { hashString } from './rng.js';
import { dayOf, hourOf, crateHolds } from './sim.js';
import { salePrice } from './economy.js';
import { ensureShop, shopOpen, listedCrates, leadSpecies, shopRate, photoOf, shopRating, markSold, adUpLevel, adUpValue } from './shop.js';

const A = () => CONFIG.online.ads, fail = msg => ({ ok: false, msg }), r2 = v => Math.round(v * 100) / 100;
export const RIVALS = [
  { name: 'Hollow Oak Farm', likes: null, bid: [0.9, 1.6], keen: 0.8 },                       // spends big on everything
  { name: 'Bramblewick Acres', likes: null, bid: [0.4, 0.9], keen: 0.9 },                     // cheap, and everywhere
  { name: 'Sunny Patch Co.', likes: ['bush', 'vine', 'gourd'], bid: [0.7, 1.4], keen: 0.75 },   // fruit and the soft things
  { name: 'Mossgate Growers', likes: ['root', 'grain'], bid: [0.6, 1.3], keen: 0.75 },        // roots and grain
  { name: 'Old Mill Orchard', likes: ['tree'], bid: [1.0, 1.9], keen: 0.6 },                    // orchard fruit, and pays for it
  { name: 'Greenvale Estates', likes: null, bid: [1.1, 2.0], keen: 0.7, from: 1 },               // Build 419: bigger farms, met with a wider reach
  { name: 'MegaHarvest Ltd', likes: null, bid: [1.3, 2.4], keen: 0.85, from: 2 },
];
export const adsOf = state => { const S = ensureShop(state); return S.ads || (S.ads = { camps: [], next: 1, log: [], auctions: {} }); };
export const adsOpen = state => shopOpen(state) && (state.shop?.web?.stage || 0) >= 1;   // an advert needs a page to send people to
// the going rate for a click on this crop (what the rival farms bid about): a small share of a crate of it at the shop's price
export const fairBid = (state, sp) => Math.max(0.05, r2(salePrice(state, { species: sp }) * crateHolds(state) * shopRate(state).total * A().fair));
// Build 425: budgets scale with the crop: at least one click at the going rate a day, ten suggested
export const adMinBudget = (state, sp) => Math.max(A().minBudget, Math.ceil(fairBid(state, sp)));
export const adBudgetHint = (state, sp) => Math.max(A().minBudget, Math.round(fairBid(state, sp) * 10));
// how good your ad on a crop looks: your photo of it, your rating, the crop in the headline, and having some to sell
export function adQuality(state, camp) {
  const rt = shopRating(state), named = (camp.head || '').toLowerCase().includes((state.species[camp.sp]?.name || '#').toLowerCase().split(' ').pop());
  const listed = listedCrates(state).some(r => leadSpecies(r.c) === camp.sp);
  return r2(Math.min(1, (0.35 + 0.3 * photoOf(state, camp.sp) + 0.2 * (rt == null ? 0.5 : (rt - 1) / 4) + (named ? 0.15 : 0)) * (listed ? 1 : 0.4)));
}
export function newCampaign(state, f) {
  if (!adsOpen(state)) return fail('Adverts need your page live first'); const D = adsOf(state);
  if (D.camps.length >= adUpValue(state, 'slots')) return fail(`Up to ${adUpValue(state, 'slots')} campaigns`); if (!state.species[f.sp]) return fail('Choose a crop');
  if (D.camps.some(c => c.sp === f.sp)) return fail('There is a campaign for that crop already');
  const head = String(f.head || '').slice(0, A().head).trim(), budget = r2(+f.budget || 0), bid = r2(+f.bid || 0);
  if (!head) return fail('Write a headline'); if (!(budget >= adMinBudget(state, f.sp))) return fail(`A day's budget of at least $${adMinBudget(state, f.sp).toLocaleString()}: one click at the going rate`); if (!(bid >= 0.01)) return fail('Set the most you will pay for a click');
  D.camps.push({ id: D.next++, sp: f.sp, head, budget, bid, on: true, today: null, yday: null }); return { ok: true, msg: 'The campaign runs from the next hour' };
}
export function editCampaign(state, id, f) { const c = adsOf(state).camps.find(c => c.id === id); if (!c) return fail(''); if (f.head != null) c.head = String(f.head).slice(0, A().head).trim() || c.head; if (f.budget != null && +f.budget >= adMinBudget(state, c.sp)) c.budget = r2(+f.budget); if (f.bid != null && +f.bid >= 0.01) c.bid = r2(+f.bid); if (f.on != null) c.on = !!f.on; return { ok: true, msg: '' }; }
export function dropCampaign(state, id) { const D = adsOf(state), k = D.camps.findIndex(c => c.id === id); if (k < 0) return fail(''); D.camps.splice(k, 1); return { ok: true, msg: 'Campaign stopped' }; }
const day0 = state => ({ day: dayOf(state), imp: 0, clk: 0, cost: 0, ord: 0, rev: 0 });
const todayOf = (state, c) => { if (!c.today || c.today.day !== dayOf(state)) { if (c.today) c.yday = c.today; c.today = day0(state); } return c.today; };
const note = (D, t) => { D.log.unshift(t); D.log.length = Math.min(D.log.length, A().log); };
const u = (k, a, b) => a + (hashString(k) % 1000) / 1000 * (b - a);
// one game hour: each running campaign's crop goes to auction among the farms bidding on it
export function adsHour(state) {
  const D = state.shop?.ads; if (!D?.camps.length || !adsOpen(state)) return; const day = dayOf(state), hr = Math.floor(hourOf(state)), w0 = state.species;
  for (const c of D.camps) {
    const T = todayOf(state, c), sp = w0[c.sp]; if (!c.on || !sp) continue; const fam = sp.genome?.family, fair = fairBid(state, c.sp), key = `${day}:${hr}:${c.sp}`;
    const searches = Math.round(A().searches * adUpValue(state, 'reach') * u('srch' + key, 0.6, 1.4)), q = adQuality(state, c), left = r2(c.budget - T.cost);
    const field = RIVALS.filter((R, i) => (R.from || 0) <= adUpLevel(state, 'reach') && (!R.likes || R.likes.includes(fam)) && u(`keen${i}${key}`, 0, 1) < R.keen).map((R, i) => ({ name: R.name, bid: r2(fair * u(`bid${R.name}${key}`, R.bid[0], R.bid[1])), q: r2(u(`q${R.name}${key}`, 0.45, 0.95)) }));
    if (left > 0.01) field.push({ name: 'You', you: true, bid: c.bid, q });
    for (const b of field) b.rank = r2(b.bid * b.q); field.sort((a, b) => b.rank - a.rank);
    const reserve = r2(fair * A().reserve), under = field.find(b => b.you && b.rank < reserve);   // as in Google Ads: an ad ranked under the reserve is not shown at all
    if (under) field.splice(field.indexOf(under), 1);
    if (left > 0.01) T.srch = (T.srch || 0) + searches;   // Build 419: the searches you were in the running for, shown or not
    const p = field.findIndex(b => b.you); let paid = 0, clk = 0, imp = 0, ord = 0, rev = 0;
    if (p >= 0 && p < A().show.length) {
      imp = Math.round(searches * A().show[p]); const want = imp * A().ctr[p] * (0.5 + q) * (1 + adUpValue(state, 'picture') * (photoOf(state, c.sp) || 0)); clk = Math.floor(want) + (u('clk' + key, 0, 1) < want % 1 ? 1 : 0);   // Build 419: picture adverts
      const below = field[p + 1], cpc = r2(Math.min(c.bid, below ? below.rank / q + 0.01 : fair * 0.2)); paid = cpc;
      clk = Math.min(clk, Math.floor(left / Math.max(0.01, cpc))); const cost = r2(clk * cpc);
      for (let k = 0; k < clk; k++) { if (u(`conv${key}${k}`, 0, 1) >= A().conv * (0.8 + 0.2 * ((shopRating(state) ?? 4) / 5))) continue; const r = listedCrates(state).find(r => leadSpecies(r.c) === c.sp); if (!r) break; const sold = markSold(state, r.c, false, 'ad'); ord++; state.stats.adOrders = (state.stats.adOrders || 0) + 1; rev = r2(rev + sold.value); }
      state.money = r2(state.money - cost); Object.assign(T, { imp: T.imp + imp, clk: T.clk + clk, cost: r2(T.cost + cost), ord: T.ord + ord, rev: r2(T.rev + rev) });
      if (ord) note(D, `${hr}:00 · ${sp.name}: ${clk} ${clk === 1 ? 'click' : 'clicks'}, ${ord} ${ord === 1 ? 'order' : 'orders'} (+$${rev.toFixed(2)})`); else if (clk) note(D, `${hr}:00 · ${sp.name}: ${clk} ${clk === 1 ? 'click' : 'clicks'}, no order`);
      if (c.budget - T.cost < 0.01) note(D, `${hr}:00 · ${sp.name}: the day's budget is spent`);
    } else if (under) note(D, `${hr}:00 · ${sp.name}: your bid × quality is under the least shown (${reserve.toFixed(2)}): not shown`);
    else if (p >= 0 && field[0]) note(D, `${hr}:00 · ${sp.name}: ${field[0].name} and others outbid you: not shown`);
    D.auctions[c.sp] = { hr, day, searches, reserve, under: !!under, field: field.slice(0, 5).map(b => ({ name: b.name, you: !!b.you, bid: b.bid, q: b.q, rank: b.rank })), place: p >= 0 ? p + 1 : null, paid, imp, clk, ord };
  }
}
// each game hour, once
export function adsTick(state) { const D = state.shop?.ads; if (!D?.camps.length) return; const key = dayOf(state) * 24 + Math.floor(hourOf(state)); if (D.hourKey === key) return; D.hourKey = key; adsHour(state); }   // a whole game hour

import { CONFIG } from './config.js';
const E = CONFIG.economy;
// Build 324: only what you bred counts (bought seeds and the birds' wild ones did too, so buying every packet paid)
export const bredInBook = state => state.discovered.filter(id => state.species[id]?.parents?.length).length;
export const seedBookBonus = state => Math.min(E.seedBookBonusMax, bredInBook(state) * E.seedBookBonusPerSpecies);   // Build 325: at most +20%
export function breedCost(state, a, b) { return Math.round(E.breedCostBase + (a.rarity + b.rarity) * 1.5 + Math.sqrt(state.stats.breeds) * 3); }

// Build 333: a bird as it is, at the butcher's: meatMult × the grain it ate last, stars and all
export const meatCut = it => it.kind === 'meat' ? it.product : it.product?.startsWith?.('m:') ? it.product.slice(2).split(':')[0] : null;
// Build 353: meat from a bird fed a mix: its worth against the grain it is named for (1 when left off)
export const dietOf = it => it.f ?? (it.product?.startsWith?.('m:') ? +(it.product.split(':')[3] ?? 1) : 1);
const bandOf = it => it.kind === 'meat' || it.kind === 'bird' ? it.level ?? 1 : it.product?.startsWith?.('m:') ? +(it.product.split(':')[2] ?? 1) : 1;
// Build 444: a bird's band by number: small, grown, plump, then on past plump for ever (heavy, hefty, huge, ...), each more meals and worth more
export const meatBand = k => { const BC = CONFIG.butcher, B = BC.bands, L = B.length - 1, n = Math.max(0, k | 0); if (n <= L) return B[n]; const x = n - L, M = BC.more; return { name: M.names[Math.min(M.names.length - 1, x - 1)], meals: B[L].meals + x * M.meals, mult: Math.round((B[L].mult + x * M.mult) * 100) / 100 }; };
export const birdValue = (state, it) => { const sp = state.species[it.species]; return sp ? sp.value * CONFIG.butcher.meatMult * meatBand(bandOf(it)).mult * dietOf(it) * (1 + (it.q || 0) * CONFIG.fertiliser.qualityStarValue) * (1 + seedBookBonus(state)) : 0; };   // Build 333: its band, small to plump
// Build 357: raw meat fetches less as it goes off (as cold.js freshness: in full while fresh, nothing once it has gone off)
const meatFresh = (it, now) => keptFresh(it, now, CONFIG.kitchen.keep.meat);
const keptFresh = (it, now, P) => { if (it.made == null) return 1; const a = Math.max(0, now - it.made) / 1440; return a <= P.fresh ? 1 : Math.max(0, 1 - (a - P.fresh) / (P.spoil - P.fresh)); };
export function salePrice(state, item) {
  const sp = state.species[item.species]; if (!sp) return 0;
  { const cut = meatCut(item); if (cut && CONFIG.beef.cuts[cut] != null) { const sp2 = state.species[item.species], B = CONFIG.beef.bands; return sp2.value * CONFIG.beef.mult * B[Math.min(B.length - 1, bandOf(item))].mult * dietOf(item) * (1 + (item.q || 0) * CONFIG.fertiliser.qualityStarValue) * CONFIG.beef.cuts[cut] * meatFresh(item, state.minutes || 0); } }   // Build 370: beef cuts
  { const cut = meatCut(item); if (cut) return birdValue(state, item) * (CONFIG.butcher.cuts[cut] || 0) * meatFresh(item, state.minutes || 0); }   // Build 333: cut meat
  if (item.kind === 'butter') return sp.value * CONFIG.cows.milkMult * CONFIG.kitchen.churn.per * CONFIG.kitchen.churn.mult * (1 + (item.q || 0) * CONFIG.fertiliser.qualityStarValue) * (1 + seedBookBonus(state)) * keptFresh(item, state.minutes || 0, CONFIG.kitchen.keep.butter);   // Build 363: a block, from its milk
  if (item.kind === 'milk' || item.product === 'milk') return sp.value * CONFIG.cows.milkMult * (1 + (item.q || 0) * CONFIG.fertiliser.qualityStarValue) * (1 + seedBookBonus(state)) * keptFresh(item, state.minutes || 0, CONFIG.kitchen.keep.milk);   // Build 360: milk, as eggs, and it goes off
  if (item.kind === 'egg' || item.product === 'egg') return sp.value * CONFIG.hens.eggMult * (1 + (item.q || 0) * CONFIG.fertiliser.qualityStarValue) * (1 + seedBookBonus(state));   // Build 316: twice the grain its hen ate
  const dried = item.kind === 'product' || !!item.product;
  const quality = 1 + (item.q || 0) * CONFIG.fertiliser.qualityStarValue * (dried ? CONFIG.dried.starValue : 1);
  return sp.value * (dried ? driedFactor(sp) : 1) * quality * (1 + seedBookBonus(state));
}
// what drying multiplies a crop's price by: from the sugar gene (see config.dried)
export const driedFactor = sp => CONFIG.dried.base + CONFIG.dried.sugar * (sp.genome.sugar ?? 0.4);
// how long the dryer takes over one batch of a species, in game hours: from the skin gene
export const dryHours = sp => CONFIG.power.dryer.baseHours + CONFIG.power.dryer.skinHours * (sp.genome.skin ?? 0.5);
export function formatMoney(v) {
  const abs = Math.abs(v);
  const units = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
  for (const [n, s] of units) if (abs >= n) return '$' + (v / n).toFixed(abs >= n * 100 ? 0 : abs >= n * 10 ? 1 : 2) + s;
  return '$' + (abs >= 100 ? v.toFixed(0) : v.toFixed(2));
}
export function titleFor(lifetime) {
  let t = CONFIG.titles[0][1];
  for (const [min, name] of CONFIG.titles) if (lifetime >= min) t = name;
  return t;
}
// Machines sell second-hand (Build 171: moved here from sim.js): the cart pays `crate.secondHand` of the list price,
// a shopper at your stall up to `market.sell.usedWorth` of it
export const SELLABLE = ['sprinkler', 'pump', 'generator', 'fueltank', 'desal', 'cistern', 'picker', 'planter', 'hopper', 'dryer', 'splitter', 'filter', 'gate', 'pipe', 'line', 'belt', 'chest', 'dcrate', 'coverrail'];
export function listPrice(it) {
  const C = CONFIG;
  switch (it.kind) {
    case 'sprinkler': return C.sprinkler.tiers[it.level || 0].price;
    case 'pump': return C.pump.tiers[it.level || 0].price;
    case 'fueltank': return C.power.fueltank.price;
    case 'desal': return C.clean.desal.price;   // Build 349
    case 'cistern': return C.clean.cistern.price;
    case 'generator': return C.power.generator.tiers[Math.min(2, it.level || 0)].price;
    case 'picker': return C.power.picker.tiers[Math.min(2, it.level || 0)].price;
    case 'planter': return C.power.planter.tiers[Math.min(2, it.level || 0)].price;
    case 'hopper': return C.power.hopper.price;
    case 'coverrail': return C.power.coverrail.price;   // Build 390
    case 'dryer': return C.power.dryer.tiers[Math.min(C.power.dryer.tiers.length - 1, it.level || 0)].price;
    case 'chest': return C.chest.field.tiers[Math.min(C.chest.field.tiers.length - 1, it.level || 0)].price;
    case 'splitter': return C.power.splitter.price;
    case 'dcrate': return C.truck.cratePrice;
    case 'filter': return C.power.filter.price;
    case 'gate': return C.power.gate.price;
    case 'pipe': return C.pipe.packPrice / C.pipe.packSize;
    case 'line': return C.power.line.packPrice / C.power.line.packSize;
    case 'belt': return C.power.belt.packPrice / C.power.belt.packSize;
  }
  return 0;
}
export const secondHand = it => Math.round(listPrice(it) * CONFIG.crate.secondHand * 100) / 100;

// Build 202: every sale counts toward the lifetime total (your title), by where it was sold: the truck, your stall,
// online. Spending never take it back down. tally: each variety's planted / harvested / sold count.
const r2e = v => Math.round(v * 100) / 100;
// Build 823 (Cillian: see your daily selling as a graph): each day's sales, { d: the day, v: all of it, by: { how: how much } }, the newest last. A
// night's trucks pay after midnight, up to the 6 you wake at: that is the day before's. A farm from before starts from what the ledger kept of its last week
export const DAILY_KEEP = 112;
export const salesDay = state => Math.max(1, Math.floor((state.minutes - CONFIG.time.wakeHour * 60 - 1) / 1440) + 1);
export function dailySales(state) {
  const st = state.stats; if (Array.isArray(st.daily)) return st.daily; const today = salesDay(state);
  st.daily = (state.ledger?.history || []).filter(D => D.day > 0 && D.day < today && D.sale > 0).map(D => ({ d: D.day, v: r2e(D.sale), by: { truck: r2e(D.sale) }, part: 1 })); return st.daily;
}
function noteDaily(state, source, amount) {
  const L = dailySales(state), d = salesDay(state); let e = L.at(-1); if (!e || e.d < d) L.push(e = { d, v: 0, by: {} }); else if (e.d > d) e = L.find(q => q.d === d) || e;
  e.v = r2e(e.v + amount); e.by[source] = r2e((e.by[source] || 0) + amount); while (L.length && L[0].d <= d - DAILY_KEEP) L.shift();
}
export function earn(state, source, amount) {
  if (!(amount > 0)) return; const st = state.stats, inc = st.income || (st.income = { truck: 0, stall: 0 });
  noteDaily(state, source, amount); state.lifetime = r2e((state.lifetime || 0) + amount); st.earned = r2e((st.earned || 0) + amount); inc[source] = r2e((inc[source] || 0) + amount);
}
// Build 797: what was picked, by its stars
export function tallyStars(state, q, n) { if (n > 0) { const a = state.stats.stars || (state.stats.stars = [0, 0, 0, 0, 0]); a[Math.min(4, q || 0)] += n; } }
export function tally(state, species, field, n = 1) {
  if (!species || !(n > 0)) return; const C = state.stats.crops || (state.stats.crops = {});
  const e = C[species] || (C[species] = { planted: 0, harvested: 0, sold: 0 }); e[field] = (e[field] || 0) + n;
}

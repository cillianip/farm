// Build 754: the unlock path, in the game (Cillian). Every door in the order it opens, read off the farm and the config as it
// is drawn, so it can't go out of date. A step: its name, what it brings, how far along (have, of), and what it needs
// when that is not simply sales. Status: done, next (the nearest by sales, and the first of the others in reach), later.
import { CONFIG } from './config.js';
import { objTiles, contractsOn, stallOpen, cellarOpen, exchangeOpen, fishOpen } from './sim.js';
import { kitchenOpen } from './kitchen.js';
import { rungs, rungState, soldOf } from './ladder.js';

const $ = v => v >= 1e6 ? `$${v / 1e6}M` : `$${v.toLocaleString('en-US')}`;
const sold = (name, at, what, also = () => false) => ({ name, what, of: at, sales: true, have: s => also(s) ? at : s.lifetime || 0 });
const step = (name, need, what, have, of = 1) => ({ name, need, what, of, have: s => +have(s) || 0 });
const owns = (...kinds) => s => kinds.some(k => objTiles(s, k).length > 0);

export function unlockGroups() {
  const C = CONFIG, K = C.kitchen, O = C.online, T = C.truck, F = C.freight, H = C.hens, W = C.cows, R = C.horses, sum = (o, t) => (o.kitchen?.all ? 1e9 : soldOf(o, t));
  const words = { jam: 'jam', bread: 'bread', soup: 'soup', pie: 'pies' };
  return [
    { name: 'The field', steps: [
      step('Your stall', 'nothing: yours from the start', 'Set your own prices and haggle at the market.', s => stallOpen(s)),
      step('The truck', `the porch crate extended 3 times, then ${$(T.tiers[0].price)}`, `Then medium ${$(T.tiers[1].price)} and large ${$(T.tiers[2].price)}, the forklift, big crates and the midday run.`, s => s.truck ? 3 : Math.min(2.9, s.crate?.extensions || 0), 3),
      step('Contracts', `a truck, then the board, ${$(C.unlocks.contracts)}`, 'Bulk buyers: a lot of one crop by a day.', s => contractsOn(s)) ] },
    { name: 'Animals and the town', steps: [
      sold('Hens', H.gate, `Coop ${$(H.coopPrice)}, hen ${$(H.henPrice)}, and the stock board.`, owns('coop')),
      sold('The Root Cellar', C.unlocks.cellar, 'The games under the square.', cellarOpen),
      sold('Cows', W.gate, `Barn ${$(W.barnPrice)}, cow ${$(W.cowPrice)}. Milk, butter, cheese, beef.`, owns('barn')),
      sold('The Exchange', C.unlocks.exchange, 'Shares, the Bank and the Treasury.', exchangeOpen) ] },
    { name: 'The kitchen', steps: [
      sold('The kitchen', K.gate, `Bought for ${$(K.price)}: the stove, the van and jam.`, kitchenOpen),
      ...rungs().filter(r => r.need).map(r => { const [t, n] = Object.entries(r.need)[0]; return { ...step(r.title || r.name, `${n} ${words[t] || t} sold at Good or better${r.fee ? `, then ${$(r.fee)}` : ''}`, null, s => rungState(s, r) === 'open' ? n : kitchenOpen(s) ? Math.min(r.fee ? n : n - 1, sum(s, t)) : 0, n), paid: r.fee ? s => rungState(s, r) === 'open' : null }; }),
      step('The ageing cave', `cows and the bakery, then ${$(C.cave.price)}`, `Dug in ${C.cave.days} days. Cheese and casks age on its shelves.`, s => !!s.cave?.open) ] },
    { name: 'Bigger things', steps: [
      sold('Solar', C.solar.gate, 'Panels and batteries: power with no fuel.', owns('solar', 'battery')),
      sold('Ice cream', K.icecream.gate, 'The machine and the truck.', s => !!s.icecream?.truck || !!s.icecream?.store),
      step('The ice cream store', `${K.icecream.store.unlockTubs} tubs sold, then ${$(K.icecream.store.price)}`, 'Staff, a queue and seats.', s => s.icecream?.store ? K.icecream.store.unlockTubs : Math.min(K.icecream.store.unlockTubs - 1, s.icecream?.sold || 0), K.icecream.store.unlockTubs),
      sold('Horses', R.gate, `Stable ${$(R.stablePrice)}, horse ${$(R.horsePrice)}. Riding and racing.`, owns('stable')),
      sold('The Vault', C.casino.vault.unlock, 'The iron door in the cellar.') ] },
    { name: 'Online', steps: [
      step('The warehouse', `the notebook's Outgrow the town, then ${$(O.warehouse)}`, 'The online shop: the web, not the town, buys your crates.', s => !!s.world.warehouse),
      ...O.web.map((w, i) => step(w.name, `${i ? O.web[i - 1].name : 'the warehouse'}, then ${$(w.price)}`, ['Your website, and adverts with it.', 'A good photo sells a crop sooner.', 'Reviews count for twice as much.', 'Answer complaints yourself; late orders get a day.'][i], s => (s.shop?.web?.stage || 0) > i)),
      step('The crane', `the warehouse, then ${$(C.whauto.cranePrice)}`, 'Shelves crates and fetches the sold ones.', s => !!s.warehouseKit?.crane),
      step('The rollers', `the crane, then ${$(C.whauto.rollersPrice)}`, 'Crates roll in and out by themselves.', s => !!s.warehouseKit?.rollers),
      step('The cold room', `the warehouse, then ${$(O.coldroom)}`, 'Sell milk and meat online.', s => !!s.world.coldroom) ] },
    { name: 'The railway', steps: [
      step('The railway', `${O.railCrops.toLocaleString('en-US')} crops sold online, then ${$(O.railway)}`, `Built in ${O.railDays} days. Far buyers pay ${Math.round(O.far * 100)}% more.`, s => s.freightOpen ? O.railCrops : Math.min(O.railCrops - 1, s.shop?.crops || 0), O.railCrops),
      ...F.vehicles.slice(1).map((v, i) => step(v.name, `the railway, then ${$(v.price)}`, `${v.slots} crates a run.`, s => !!s.truck4?.freight && (s.truck4.level || 0) > i)),
      ...F.train.sizes.slice(1).map((z, i) => step(`${z.name} train`, `the railway, then ${$(z.price)}`, `${z.wagons * z.per} crates a train.`, s => (s.freight?.size || 0) > i)) ] },
    { name: 'Fish', steps: [
      sold('Fish', C.fish.gate, `The water meadow ${$(C.fish.meadowPrice)}, ponds ${$(C.fish.dig)} a tile, and the fish market.`, fishOpen) ] },
  ];
}
// the path as it stands for this farm: each step with have, done and its status
export function unlockPath(state) {
  const groups = unlockGroups().map(G => ({ ...G, steps: G.steps.map(q => { const have = Math.min(q.of, q.have(state)), done = have >= q.of && (!q.paid || q.paid(state)); return { ...q, have, done, status: done ? 'done' : 'later' }; }) }));
  const open = groups.flatMap(G => G.steps).filter(q => !q.done), bySales = open.filter(q => q.sales).sort((a, b) => a.of - b.of)[0]; if (bySales) bySales.status = 'next';
  for (const G of groups) { const first = G.steps.find(q => !q.done); if (first && !first.sales && (G.steps.some(q => q.done) || G === groups[0] || first.have > 0)) first.status = 'next'; }   // the next of each path you have started
  return groups;
}
export const unlockWords = q => q.sales ? `${$(q.of)} sold` : `Needs ${q.need}`;

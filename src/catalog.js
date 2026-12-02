// The cart catalogue: the only shop. You order at the delivery sign and pay now; the cart brings it overnight and the
// morning report lists what arrived. Each item removes one bottleneck and its price rises with each level.
import { CONFIG } from './config.js';
import * as W from './world.js';
import { BUILDINGS } from './world.js';
import { objTiles, parkTruck, parkVan, makeBarrow, makeForklift, extraCount, fitPockets, kitchenShown, kitchenOpen, labelOf, setUpKitchen, rungBlock, rungState, needWords, machinesOwned, machinePrice } from './sim.js';
import { makeSpecies, WILD_BASES, WILD_NAMES } from './genetics.js';
import { makeRng, hashString } from './rng.js';
import { addItem } from './items.js';
import { formatMoney } from './economy.js';
import { loanRate, bondRate, bondValue, pct, ensureBank, buyBond, creditOf, creditWord, creditMove, loanCap } from './bank.js';

const r2 = v => Math.round(v * 100) / 100;
// sprinklers you own: set on the land, in your pockets or in the chest (sim.js has the same count; this file cannot import sim)
const pumpCount = (state, lv) => { const held = inv => inv.slots.reduce((n, it) => n + (it?.kind === 'pump' && (it.level || 0) === lv ? it.qty : 0), 0); return state.world.tiles.filter(t => t.obj?.kind === 'pump' && !t.obj.wt && (t.obj.level || 0) === lv).length + held(state.inventory) + held(state.chest); };
const sprinklerCount = (state, lv) => { const held = inv => inv.slots.reduce((n, it) => n + (it?.kind === 'sprinkler' && (it.level || 0) === lv ? it.qty : 0), 0); return state.world.tiles.filter(t => t.obj?.kind === 'sprinkler' && (t.obj.level || 0) === lv).length + held(state.inventory) + held(state.chest); };
const pendingCount = (state, id) => state.orders.filter(o => o.id === id).length;

export const CAN_LEVELS = [8, 14, 24];                 // pours per fill
export const CAN_PRICES = [40, 120];
export const TRAY_BASE = 25, TRAY_GROWTH = 1.6, TRAY_MAX = 4;
export const CRATE_BASE = 60, CRATE_GROWTH = 1.5, CRATE_MAX = 3, CRATE_STEP = 12;
export const BENCH_PRICE = 35;
export const GLASS_PRICE = 160;   // the bench's second glass: two pairs a night
export const HOE_PRICES = [30, 90];
export const PICKUP_PRICE = 150;
export const HANDS_PRICES = [45, 110];
export const COMPOST_PRICE = CONFIG.economy.compostBinCost;   // the compost bin: withered plants and spare crops → fertiliser              // quick hands: faster into the crate                     // the cart comes at noon as well as at night

// Seed packets: three basics a day, rotating with the date, so variety comes from the cart as well as from breeding.
// days until the seed packets change (1 = tomorrow)
export const seedRotationIn = state => CONFIG.catalogSeedDays - Math.floor(state.minutes / 1440) % CONFIG.catalogSeedDays;
export function seedOffers(state) {
  const keys = Object.keys(WILD_BASES), r = makeRng(state.seed ^ hashString('offers' + Math.floor(state.minutes / (1440 * CONFIG.catalogSeedDays))));
  const picks = []; while (picks.length < 3) { const k = r.pick(keys); if (!picks.includes(k)) picks.push(k); }
  return picks;
}
export function seedSpecies(state, key) {
  const sp = makeSpecies(WILD_BASES[key], { name: WILD_NAMES[key], shop: true, discoveredDay: null });
  if (!state.species[sp.id]) state.species[sp.id] = sp;
  return state.species[sp.id];
}

export function catalog(state) {
  const trays = state.seedRack.trays.length + pendingCount(state, 'tray');
  const canLvl = (state.can.level || 0) + pendingCount(state, 'can');
  const crates = (state.crate.extensions || 0) + pendingCount(state, 'crate');
  const hoeLvl = (state.hoe?.level || 0) + pendingCount(state, 'hoe'), hoeMax = CONFIG.hoe.seconds.length - 1;
  const handsLvl = (state.hands?.level || 0) + pendingCount(state, 'hands'), handsMax = CONFIG.hands.dropSeconds.length - 1;
  const items = [
    { id: 'pipe', group: 'Water', name: `Pipe ×${CONFIG.pipe.packSize}`, effect: `Lay it from the well, one tile a section, over open ground or under a bed; a tile costs 1 of the flow. Sprinklers and pumps stand on it`, level: '', price: CONFIG.pipe.packPrice, blocked: null },
    { id: 'hoe', group: 'Tools', name: 'Sharper hoe', effect: hoeLvl < hoeMax ? `${CONFIG.hoe.seconds[hoeLvl]}s → ${CONFIG.hoe.seconds[hoeLvl + 1]}s a bed, ${CONFIG.hoe.energy[hoeLvl + 1]} energy` : `${CONFIG.hoe.seconds[hoeLvl]}s a bed`, level: `${hoeLvl + 1} / ${hoeMax + 1}`,
      price: HOE_PRICES[hoeLvl] ?? 0, blocked: hoeLvl >= hoeMax ? 'Sharpest hoe' : null },
    { id: 'hands', group: 'Tools', name: 'Quick hands', effect: handsLvl < handsMax ? `${CONFIG.hands.dropSeconds[handsLvl]}s → ${CONFIG.hands.dropSeconds[handsLvl + 1]}s a crop into the crate` : `${CONFIG.hands.dropSeconds[handsLvl]}s a crop`, level: `${handsLvl + 1} / ${handsMax + 1}`,
      price: HANDS_PRICES[handsLvl] ?? 0, blocked: handsLvl >= handsMax ? 'Quickest hands' : null },
    { id: 'basket', group: 'Tools', name: (state.inventory.basket || 0) + pendingCount(state, 'basket') >= 1 ? 'Big basket' : 'Basket', effect: (b => b < 2 ? `${CONFIG.inventory.slots + CONFIG.basket.slots[b + 1]} pockets instead of ${CONFIG.inventory.slots + CONFIG.basket.slots[b]}: more kinds of thing on you at once` : `${CONFIG.inventory.slots + CONFIG.basket.slots[2]} pockets`)((state.inventory.basket || 0) + pendingCount(state, 'basket')), level: `${(state.inventory.basket || 0) + pendingCount(state, 'basket')} / 2`,
      price: CONFIG.basket.prices[(state.inventory.basket || 0) + pendingCount(state, 'basket')] ?? 0, blocked: (state.inventory.basket || 0) + pendingCount(state, 'basket') >= 2 ? 'Biggest basket' : null },
    { id: 'barrow', group: 'Tools', name: 'Wheelbarrow', effect: `Push it along behind you: ${CONFIG.barrow.slots} stacks of ${CONFIG.barrow.stack}. Click it to take the handles, click it with something in hand to load it, E opens it`, level: state.barrow || pendingCount(state, 'barrow') ? 'owned' : '', price: CONFIG.barrow.price, blocked: state.barrow || pendingCount(state, 'barrow') || state.parcels?.some(p => p.id === 'barrow') ? 'You have one' : null },
    { id: 'tray', group: 'Stations', family: 'Drying tray', tier: 'I', name: 'Drying tray', effect: `One more tray on every seed rack you have: each then dries ${trays + 1} crops at once`, level: `${trays} / ${TRAY_MAX}`,
      price: r2(TRAY_BASE * Math.pow(TRAY_GROWTH, trays - 1)), blocked: trays >= TRAY_MAX ? 'All trays fitted' : null },
    // Build 195: more racks and bins, each like your first (its trays, its size); each one dearer than the last
    { id: 'seedrack', group: 'Stations', name: 'Another seed rack', effect: `A whole second rack, to stand somewhere else (by another belt or chest): ${state.seedRack.trays.length} ${state.seedRack.trays.length === 1 ? 'tray' : 'trays'} like your first${state.seedRack.level ? ', drying twice as fast' : ''}. Trays and Drying tray II count for every rack. Set it on open grass; belts can end at it, and a chest touching it takes its seeds`, level: extraCount(state, 'seedrack') + pendingCount(state, 'seedrack') ? `${extraCount(state, 'seedrack') + pendingCount(state, 'seedrack')} more` : '',
      price: r2(CONFIG.seedRack.extraPrice * Math.pow(CONFIG.seedRack.extraGrowth, extraCount(state, 'seedrack') + pendingCount(state, 'seedrack'))), blocked: null },
    { id: 'compostbin', group: 'Stations', name: 'Another compost bin', effect: `A second heap, the size of your first. A bigger bin counts for every bin. Set it on open grass; belts can end at it, and a chest touching it takes its bags`, level: extraCount(state, 'compostbin') + pendingCount(state, 'compostbin') ? `${extraCount(state, 'compostbin') + pendingCount(state, 'compostbin')} more` : '',
      price: r2(CONFIG.fertiliser.extraBinPrice * Math.pow(CONFIG.seedRack.extraGrowth, extraCount(state, 'compostbin') + pendingCount(state, 'compostbin'))), blocked: state.hasCompost ? null : 'Buy your first compost bin first' },
    // Build 188: the second level, once every tray is in: all of them dry twice as fast
    { id: 'tray2', group: 'Stations', family: 'Drying tray', tier: 'II', upgrade: true, name: 'Drying tray II', effect: `Every tray on the seed rack dries ${CONFIG.seedRack.tray2.speed}× as fast, so seeds come off it twice as often`, level: state.seedRack.level || pendingCount(state, 'tray2') ? 'owned' : '',
      price: CONFIG.seedRack.tray2.price, blocked: state.seedRack.level || pendingCount(state, 'tray2') ? 'You have it' : trays < TRAY_MAX ? `Fit all ${TRAY_MAX} trays first` : null },
    { id: 'can', group: 'Tools', name: 'Bigger watering can', effect: canLvl < CAN_LEVELS.length - 1 ? `${CAN_LEVELS[canLvl]} → ${CAN_LEVELS[canLvl + 1]} pours per fill` : `${CAN_LEVELS[canLvl]} pours per fill`, level: `${canLvl + 1} / ${CAN_LEVELS.length}`,
      price: CAN_PRICES[canLvl] ?? 0, blocked: canLvl >= CAN_LEVELS.length - 1 ? 'Biggest can' : null },
    { id: 'crate', group: 'Stations', name: 'Crate extension', effect: `Crate holds ${state.crate.capacity + crates * CRATE_STEP - (state.crate.extensions || 0) * CRATE_STEP + CRATE_STEP} crops`, level: `${crates} / ${CRATE_MAX}`,
      price: r2(CRATE_BASE * Math.pow(CRATE_GROWTH, crates)), blocked: crates >= CRATE_MAX ? 'Fully extended' : null },
    { id: 'deed', group: 'Land', name: 'Land deed', effect: 'Claim one 4×4 plot next to your land', level: `${state.world.chunks.length} plots`,
      price: Math.round(CONFIG.economy.landBase * Math.pow(CONFIG.economy.landGrowth, Math.max(0, state.world.chunks.length + (state.deeds || 0) + pendingCount(state, 'deed') - CONFIG.world.startChunks))), blocked: null },
  ];
  for (const [lv, tier] of CONFIG.sprinkler.tiers.entries()) {
    const id = lv ? 'sprinkler' + lv : 'sprinkler', owned = sprinklerCount(state, lv) + pendingCount(state, id), n = (2 * tier.radius + 1) ** 2 - 1;
    items.push({ id, group: 'Water', family: 'Sprinkler', tier: ['I', 'II', 'III'][lv], name: tier.name, effect: `Waters the ${n} beds around it · drinks ${tier.draw} of the flow · ${formatMoney(CONFIG.sprinkler.pricePerPour)} a pour`, level: owned ? `${owned} owned` : '', price: tier.price, blocked: null });
  }
  for (const [lv, tier] of CONFIG.pump.tiers.entries()) {
    const owned = pumpCount(state, lv) + pendingCount(state, 'pump' + lv);
    items.push({ id: 'pump' + lv, group: 'Water', family: 'Pump', tier: tier.name.replace(' pump', ''), name: tier.name, effect: `Adds ${tier.head} tiles of flow from where it stands${tier.stillBelow != null ? ` · only ${tier.calmHead} on a calm day` : tier.fuelPerDay ? ` · burns ${tier.fuelPerDay === 1 ? 'a can' : tier.fuelPerDay + ' cans'} of fuel a night` : ''}${lv === 2 ? ` · four in a square: the crew builds them into a ${CONFIG.pump.tower.name} (${CONFIG.pump.tower.head} tiles of flow)` : ''}`, level: owned ? `${owned} owned` : '', price: tier.price, blocked: null });
  }
  { const PW = CONFIG.power, count = (kind) => { const held = inv => inv.slots.reduce((n, it) => n + (it?.kind === kind ? it.qty : 0), 0); return state.world.tiles.filter(t => t.obj?.kind === kind).length + held(state.inventory) + held(state.chest); };
    const owned = kind => { const n = count(kind) + pendingCount(state, kind); return n ? `${n} owned` : ''; };
    PW.generator.tiers.forEach((tier, lv) => items.push({ id: lv ? 'generator' + lv : 'generator', group: 'Power', family: 'Generator', tier: ['I', 'II', 'III'][lv], name: tier.name, effect: `Makes ${tier.power} power for the line laid from it · burns up to ${tier.fuelPerDay === 1 ? 'a can' : tier.fuelPerDay + ' cans'} of fuel a night, by what its line draws · tank ${tier.tank} cans${lv === 2 ? ` · four in a square: the crew builds them into a ${PW.station.name} (${PW.station.power} power)` : ''}`, level: owned('generator'), price: tier.price, blocked: null }));
    items.push({ id: 'line', group: 'Power', name: `Power line ×${PW.line.packSize}`, effect: 'Wire on posts: carries power from a generator, one tile a section, over open ground or under a bed. Pickers and hoppers stand on it', level: '', price: PW.line.packPrice, blocked: null });
    items.push({ id: 'cover', group: 'Tools', name: `Bed covers ×${CONFIG.cover.packSize}`, effect: `A fleece pegged over a bed: frost, hail and storm wind pass it by, rain and sprinklers still water it, and it grows ${Math.round((1 - CONFIG.cover.growth) * 100)}% slower while it is on. The hoe takes one off`, level: '', price: CONFIG.cover.price * CONFIG.cover.packSize });
    items.push({ id: 'fuel', group: 'Power', name: `Fuel ×${CONFIG.fuel.packSize}`, effect: `A can runs a generator or an engine for a night · pour it in by hand, a generator's tank holds ${CONFIG.power.generator.tiers.map(t => t.tank).join(' / ')} by its tier`, level: '', price: CONFIG.fuel.price * CONFIG.fuel.packSize, blocked: null });
    items.push({ id: 'fueltank', group: 'Power', name: 'Fuel tank', effect: `Set beside a generator, or a Power Station, it hooks up and keeps it topped up. The fuel truck fills it back to ${PW.fueltank.holds} cans every night at ${formatMoney(CONFIG.fuel.price)} a can, so you never pour again. One tank a generator`, level: owned('fueltank'), price: PW.fueltank.price, blocked: null });   // Build 247
    if ((state.lifetime || 0) >= CONFIG.hens.gate || objTiles(state, 'coop').length) { const HC = CONFIG.hens;   // Build 316: hens
      items.push({ id: 'coop', group: 'Livestock', name: 'Coop', effect: `A henhouse for ${HC.perCoop} hens, with a trough and a nest box. Set it on open grass: each hen needs ${HC.room} tiles of open grass within ${HC.radius} of it to roam, or she lays nothing. Grain goes in the trough by hand or by a belt ending at it; a belt leading away beside it takes the eggs`, level: owned('coop'), price: HC.coopPrice, blocked: null });
      items.push({ id: 'hen', group: 'Livestock', name: 'Hen', effect: `Eats one grain a night and lays an egg named for it, worth ${HC.eggMult}× that grain, stars and all. Click a coop with her to move her in`, level: '', price: HC.henPrice, blocked: null }); }
    items.push({ id: 'belt', group: 'Power', family: 'Belt', tier: 'I', name: `Belt ×${PW.belt.packSize}`, effect: `Carries crops the way its arrows point, from the pickers to a hopper. Lay it tile by tile and it follows you round; belt in hand on a belt turns it · ${PW.belt.holds} crops a tile`, level: '', price: PW.belt.packPrice, blocked: null });
    PW.belt.tiers.slice(1).forEach((tier, i) => items.push({ id: 'belt' + (i + 1), group: 'Power', family: 'Belt', tier: ['II', 'III'][i], name: `${tier.name} ×${PW.belt.packSize}`, effect: `Moves crops ${PW.belt.tiers[0].every / tier.every}× as fast as plain belt. Lay it over plain belt to swap it in place (the old belt comes back to you); a line runs as fast as its slowest tile`, level: '', price: tier.packPrice, blocked: null }));   // Build 217
    PW.picker.tiers.forEach((tier, lv) => items.push({ id: lv ? 'picker' + lv : 'picker', group: 'Power', family: 'Picker', tier: ['I', 'II', 'III'][lv], name: tier.name, effect: `Stacks on a Sprinkler ${['I', 'II', 'III'][lv]} (line under it) and works the same square: takes ${tier.perHour} ripe crops an hour, one swing of its boom each, from the ${(2 * tier.radius + 1) ** 2 - 1} tiles around it, drops them on the belt beside it · holds ${tier.holds} · ${tier.power} power`, level: owned('picker'), price: tier.price, blocked: null }));
    PW.planter.tiers.forEach((tier, lv) => items.push({ id: lv ? 'planter' + lv : 'planter', group: 'Power', family: 'Planter', tier: ['I', 'II', 'III'][lv], name: tier.name, effect: `Stacks on a Sprinkler ${['I', 'II', 'III'][lv]} (line under it) and works the same square: plants ${tier.perHour} empty beds an hour of the ${(2 * tier.radius + 1) ** 2 - 1} tiles around it with the seeds you load, working fertiliser in first when it has some · holds ${PW.planter.seeds} seeds and ${PW.planter.bags} fertiliser · ${tier.power} power`, level: owned('planter'), price: tier.price, blocked: null }));
    CONFIG.chest.field.tiers.forEach((tier, lv) => items.push({ id: lv ? 'chest' + lv : 'chest', group: 'Stations', family: 'Field chest', tier: ['Small', 'Large', 'Great'][lv], name: tier.name, effect: `Holds ${tier.slots} stacks. Carry it to where you want it, yard or farm; click it with something in hand to put the stack away, E opens it · hold on it to lift it, contents and all · belt can end at it`, level: '', price: tier.price, blocked: null }));
    { const U = CONFIG.unlocks, st = !!state.unlocks?.stall || pendingCount(state, 'stall') > 0, ct = !!state.unlocks?.contracts || pendingCount(state, 'contracts') > 0;   // Build 237: bought ways to sell
      if (!st) items.push({ id: 'stall', group: 'Stations', name: 'Market stall licence', effect: 'Your own stall on the market square: set your prices, bargain with shoppers and sell far more of a kind at a good price than the cart takes. Buying from the merchants needs no licence', level: st ? 'owned' : '', price: U.stall, blocked: st ? 'You have it' : null });
      if (kitchenShown(state)) { const kt = kitchenOpen(state) || pendingCount(state, 'kitchen') > 0;   // Build 242: the kitchen, once the farm has sold enough
        items.push({ id: 'kitchen', group: 'Stations', name: 'The kitchen', effect: `A new part of the farm, built at once: a patch of kitchen floor near the house, the grocer's van in a yard of its own north of the track, beside a pad of gravel (a small van, 4 crate slots for your food; it goes each night, apart from the truck) and the Kitchen supplies sign for floor, stoves and jars. A stove and a box of jars come with it. Cook your crops into jam under your own label`, level: kt ? 'owned' : '', price: CONFIG.kitchen.price, blocked: kt ? 'You have it' : null }); }
      items.push({ id: 'contracts', group: 'Stations', name: 'Contract board', effect: 'Buyers pin orders on the board in the loading bay: lots of one kind by a day, every crop paid in full with no cheaper share, and a bonus when it is filled. A contract pallet of its own goes on the truck each night, beside the crates. Later, bulk orders', level: ct ? 'owned' : '', price: U.contracts, blocked: ct ? 'You have it' : !state.truck && !pendingCount(state, 'truck') ? 'Needs the truck' : null }); }
    { const has = !!state.truck?.midday || pendingCount(state, 'midday') > 0;   // Build 218: the midday run
      items.push({ id: 'midday', group: 'Stations', name: 'Midday run', effect: `The truck also goes at noon with whatever is loaded, sold at once, and is back by 1pm for the night's load: two loads a day. The day's full-price share is shared between the runs`, level: has ? 'owned' : '', price: CONFIG.truck.midday.price, blocked: has ? 'You have it' : !state.truck ? 'Needs the truck' : null }); }
    { const T = CONFIG.truck, hasTruck = !!state.truck || pendingCount(state, 'truck') > 0, have = Math.max(state.crateSize || 0, ...[1, 2].map(i => pendingCount(state, 'crates' + i) ? i : 0));   // Build 274: bigger crates, for every delivery crate on the farm
      [1, 2].forEach(i => { const C = T.crates[i]; items.push({ id: 'crates' + i, group: 'Stations', family: 'Crate size', upgrade: true, tier: C.name, name: `${C.name}s`, effect: `Every delivery crate on the farm, for the truck and the van, becomes a ${C.name.toLowerCase()} holding ${C.holds} (now ${T.crates[Math.min(have, i - 1)].holds}), so each crate slot carries ${C.holds / T.crates[i - 1].holds} times as much. The crate pusher and belts work as before.${C.carry ? ' Slower to carry by hand.' : ''}${i === 2 ? ' Too heavy to lift by hand: the forklift takes two, or a crate pusher loads them.' : ''}`, level: have >= i ? 'owned' : '', price: C.price, blocked: have >= i ? 'You have them' : !hasTruck ? 'Needs the truck first' : have < i - 1 ? `Needs ${T.crates[i - 1].name.toLowerCase()}s first` : null }); }); }
    { const T = CONFIG.truck, prices = [null, null, T.second, T.third, T.fourth], top = T.tiers.length - 1;   // Build 219: the second truck; Build 276: a third and a fourth (ids fleetN-L: the second truck's were truck2, the large truck's id)
      const haveOf = n => Math.max(state['truck' + n] ? (state['truck' + n].level || 0) : -1, T.tiers.reduce((m, _, i) => Math.max(m, pendingCount(state, `fleet${n}-${i}`) ? i : -1), -1));
      const where = ['', '', 'in its own lane along the far side of the bay', 'in a lane of its own below the second, with a second pad of gravel beside it', 'in a lane of its own along the far side of the second pad'];
      for (const n of [2, 3, 4]) { const have = haveOf(n), prev = n === 2 ? Math.max(state.truck?.level ?? -1, ...T.tiers.map((_, i) => pendingCount(state, i ? 'truck' + i : 'truck') ? i : -1)) : haveOf(n - 1), prevName = n === 2 ? 'the large truck' : `the ${['', '', 'second', 'third'][n - 1]} truck at large`, ord = ['', '', 'Second', 'Third', 'Fourth'][n];
        if (n > 2 && haveOf(n - 1) < 0) continue;   // the next one shows once the one before is on the farm
        T.tiers.forEach((tier, i) => items.push({ id: `fleet${n}-${i}`, group: 'Stations', family: `${ord} truck`, upgrade: true, tier: ['Small', 'Medium', 'Large'][i], name: `${ord} truck: ${tier.name.toLowerCase()}`, effect: `A ${ord.toLowerCase()} truck ${where[n]}: ${tier.slots} more crate slots a night (${tier.slots * T.crates[state.crateSize || 0].holds} crops). The crate pushers fill whichever is nearest with room; the midday run takes every truck`, level: have >= i ? 'owned' : '', price: prices[n][i], blocked: have >= i ? 'You have it' : prev < top ? `Needs ${prevName} first` : have < i - 1 ? `Needs the ${T.tiers[i - 1].name.toLowerCase()} first` : null })); } }
    { const T = CONFIG.truck, hasTruck = !!state.truck || pendingCount(state, 'truck') > 0 || state.parcels?.some(p => p.id === 'truck'), full = (state.crate.extensions || 0) >= CRATE_MAX;
      const tiers = T.tiers, cur = state.truck ? (state.truck.level || 0) : -1, pend = tiers.reduce((m, _, i) => Math.max(m, pendingCount(state, i ? 'truck' + i : 'truck') ? i : -1), -1), have = Math.max(cur, pend, state.parcels?.some(p => p.id === 'truck') ? 0 : -1);
      tiers.forEach((tier, i) => items.push({ id: i ? 'truck' + i : 'truck', group: 'Stations', family: 'Delivery truck', upgrade: true, tier: ['Small', 'Medium', 'Large'][i], name: tier.name, effect: i === 0 ? `A truck parks at the end of the track with ${tier.slots} crate slots on its bed, and the porch crate goes. Crates are free: click the gravel beside the truck to set one (${T.crates[state.crateSize || 0].holds} crops); belts and hoppers fill them; lift one with something in it and carry it to the truck. It leaves at night with what you loaded` : `${tier.slots} crate slots on the bed instead of ${tiers[i - 1].slots}: ${tier.slots * T.crates[state.crateSize || 0].holds} crops a night. The bed is too high to load by hand: the forklift loads it`, level: have >= i ? 'owned' : '', price: tier.price, blocked: have >= i ? 'You have it' : i === 0 ? (!full ? 'Extend the crate fully first' : null) : have < i - 1 ? `Needs the ${tiers[i - 1].name.toLowerCase()}` : !(state.forklift || pendingCount(state, 'forklift') > 0 || state.parcels?.some(p => p.id === 'forklift')) ? 'Needs the forklift' : null }));
    }
    { const F = CONFIG.forklift, has = !!state.forklift || pendingCount(state, 'forklift') > 0 || state.parcels?.some(p => p.id === 'forklift');
      items.push({ id: 'forklift', group: 'Stations', name: 'Forklift', effect: `Parks in the bay. Click it to get on: drive at nearly twice your pace, lift ${F.forks} crates onto the forks with a click, load them all onto the truck with one more. And it moves things whole: click a hopper, a planter, a generator or any machine and it comes up with everything in it, crops, seeds, fuel and settings, to be set down wherever it can go`, level: has ? 'owned' : '', price: F.price, blocked: has ? 'You have it' : !state.truck ? 'Needs the truck' : null }); }
    { const P = CONFIG.power.pusher, n = extraCount(state, 'pusher') + pendingCount(state, 'pusher') + (state.carriedThing?.kind === 'pusher' ? 1 : 0);   // Build 198
      items.push({ id: 'pusher', group: 'Stations', name: P.name, effect: `Stands on powered line on the gravel of the loading bay, or on the van's gravel for the van. Each crate touching it that fills goes onto the truck (food onto the van) while it has a slot, and an empty is set down in its place, so the hopper beside it keeps filling. Half-full crates wait for you · ${P.power} power`, level: n ? `${n} owned` : '', price: r2(P.price * Math.pow(P.extraGrowth, n)), blocked: !((state.truck?.level || 0) >= 1 || pendingCount(state, 'truck1') || pendingCount(state, 'truck2') || (state.van?.level || 0) >= 1 || pendingCount(state, 'van1')) ? 'Needs the medium truck, or the medium van' : null }); }
    items.push({ id: 'splitter', group: 'Power', name: 'Even splitter', effect: 'Sits on a belt tile: each crop that arrives goes down the next way in turn, up to three ways, so lines share one picker line evenly', level: owned('splitter'), price: PW.splitter.price, blocked: null });
    items.push({ id: 'filter', group: 'Power', name: 'Filter', effect: 'Sits on a belt tile: one kind goes one way, everything else the other. Click it to choose what it sorts (a crop, crops that regrow, or dried goods) and which way they go', level: owned('filter'), price: PW.filter.price, blocked: null });
    items.push({ id: 'gate', group: 'Power', name: 'Splitter', effect: `Sits on a belt tile: the first of each crop, then every 8th, goes one way; the rest go the other. Click it to choose 1 in any number, crop by crop if you like, and which way. Kept toward a chest or the seed rack, it stops once there is seed enough for every bed. A way that is jammed full sends to the other`, level: owned('gate'), price: PW.gate.price, blocked: null });
    items.push({ id: 'hopper', group: 'Power', name: 'Hopper', effect: `Drives the belt that runs to it, holds ${PW.hopper.holds} crops. Beside the crate it tips in when the cart comes · ${PW.hopper.power} power`, level: owned('hopper'), price: PW.hopper.price, blocked: null });
    PW.dryer.tiers.forEach((tier, lv) => items.push({ id: lv ? 'dryer' + lv : 'dryer', group: 'Processing', family: 'Dryer', tier: ['I', 'II', 'III'][lv], name: tier.name, effect: `Dries crops ${tier.batch} at a time into dried goods: a sweet crop sells for up to ×${(CONFIG.dried.base + CONFIG.dried.sugar).toFixed(1)} dried, a bland one for less than fresh; thick skins take longer. Put it in a belt line: it takes the crops worth drying and lets everything else ride on through, dried ones too; or load it by hand · holds ${tier.holds} · ${tier.power} power`, level: owned('dryer'), price: tier.price, blocked: null })); }
  // Build 129: no seeds here any more: seeds are sold at the market, by the seed merchant (and you can haggle)
  // Build 222: the bank's loans and the Treasury's bonds moved to the Exchange's building: see bankItems
  const hasBench = !!state.hasBench || pendingCount(state, 'bench') > 0 || state.parcels?.some(p => p.id === 'bench');
  items.push({ id: 'bench', group: 'Stations', family: 'Breeding bench', tier: 'Bench', name: 'Breeding bench', effect: 'Cross two species into a new one overnight', level: hasBench ? 'owned' : '', price: BENCH_PRICE, blocked: hasBench ? 'You have one' : null });
  const hasCompost = !!state.hasCompost || pendingCount(state, 'compost') > 0 || state.parcels?.some(p => p.id === 'compost');
  items.push({ id: 'compost', group: 'Stations', family: 'Compost bin', tier: 'Bin', name: 'Compost bin', effect: 'Rots withered plants and spare crops into fertiliser overnight', level: hasCompost ? 'owned' : '', price: COMPOST_PRICE, blocked: hasCompost ? 'You have one' : null });
  { const F = CONFIG.fertiliser, lvl = (state.compost?.level || 0) + pendingCount(state, 'bin'), max = F.compostTiers.length - 1, t = F.compostTiers[Math.min(max, lvl)], nx = F.compostTiers[Math.min(max, lvl + 1)];
    items.push({ id: 'bin', group: 'Stations', family: 'Compost bin', tier: 'Bigger', name: 'Bigger bin', effect: lvl < max ? `Holds ${t.max} → ${nx.max} plants, a bag from every ${nx.perBag} instead of ${t.perBag}${nx.hot ? `. A hot bin: when it fills by day it starts itself and is done in ${nx.hot} hours, so a belt can keep feeding it` : ''}` : `Holds ${t.max}, a bag from every ${t.perBag}${t.hot ? `; full, it rots by day in ${t.hot} hours` : ''}`, level: `${lvl} / ${max}`, price: F.binPrices[lvl] ?? 0, blocked: !state.hasCompost ? 'Needs the compost bin' : lvl >= max ? 'Biggest bin' : null }); }
  { const glass = (state.breeder?.level || 0) + pendingCount(state, 'glass');
    items.push({ id: 'glass', group: 'Stations', family: 'Breeding bench', tier: 'Second glass', name: 'Second glass', effect: 'The bench breeds two pairs a night: set the next pair while one is under the glass', level: glass ? 'owned' : '', price: GLASS_PRICE, blocked: !state.hasBench ? 'Needs the bench' : glass ? 'You have it' : null }); }
  for (const it of items) { it.why = null; it.afford = !it.blocked && state.money >= it.price; }   // no "yesterday:" lines: the player knows what they need
  return items;
}

// What yesterday says about this item: the bottleneck it would lift, measured from the ledger. Null when nothing to say.
const hourWord = h => { const hh = Math.floor(h), ampm = hh >= 12 ? 'pm' : 'am'; return `${((hh + 11) % 12) + 1}${ampm}`; };
export function whyLine(state, id) {
  const y = state.ledger?.yesterday; if (!y) return null;
  switch (id) {
    case 'hoe': return y.hoed ? `yesterday: ${y.hoed} ${y.hoed === 1 ? 'bed' : 'beds'} tilled, ${Math.round(y.hoed * CONFIG.hoe.seconds[state.hoe?.level || 0] * 10) / 10}s with the hoe` : null;
    case 'can': return y.fills ? `yesterday: ${y.fills} ${y.fills === 1 ? 'trip' : 'trips'} to the well` : null;
    case 'pickup': case 'crate': return y.crateFullAt != null ? `yesterday: crate full by ${hourWord(y.crateFullAt)}${y.crateRefused ? `, ${y.crateRefused} turned away` : ''}` : y.sold ? `yesterday: ${y.sold} of ${state.crate.capacity} sold, never full` : null;
    case 'tray': case 'tray2': return y.trayBusy ? `yesterday: trays busy ${y.trayBusy} ${y.trayBusy === 1 ? 'time' : 'times'}` : y.emptyBeds ? `yesterday: ${y.emptyBeds} ${y.emptyBeds === 1 ? 'bed' : 'beds'} had no seed at bedtime` : null;
    case 'deed': return y.owned ? `yesterday: ${y.tilled} of ${y.owned} tiles tilled` : null;
    case 'bench': return null;
    default: return null;
  }
}
// The cheapest thing you cannot buy yet, and how far off it is; null when everything open is affordable.
export function nextTarget(state) {
  const open = catalog(state).filter(i => !i.blocked && !i.id.startsWith('seeds:') && !['pipe', 'line', 'belt', 'belt1', 'belt2', 'fuel'].includes(i.id) && !i.id.startsWith('loan:') && !i.id.startsWith('repay:')).sort((a, b) => a.price - b.price);   // consumables (seeds, pipe, line, belt, fuel) and the bank are never the target
  const miss = open.find(i => i.price > state.money);
  return miss ? { item: miss, gap: miss.price - state.money } : null;
}
// Which open items you can afford right now, as a key; the sign flags when this grows past what you last saw.
export const affordableKey = state => catalog(state).filter(i => i.afford && !i.id.startsWith('seeds:') && !i.id.startsWith('loan:') && !i.id.startsWith('repay:') && !['pipe', 'line', 'belt', 'belt1', 'belt2', 'fuel'].includes(i.id)).map(i => i.id).sort().join(',');
export function catalogueFlag(state) { const k = affordableKey(state); return k !== '' && k !== (state.catalogueSeen || ''); }
export function markCatalogueSeen(state) { state.catalogueSeen = affordableKey(state); }

// What a basic is good for, so the choice between packets means something.
export function roles(sp) {
  const g = sp.genome, out = [];
  const mins = g.growHours * CONFIG.time.dayRealSeconds / 24 / 60;
  out.push(mins <= 2 ? `fast (${Math.round(mins * 10) / 10} min)` : mins >= 8 ? `slow (${Math.round(mins)} min)` : `${Math.round(mins * 10) / 10} min`);
  if (g.regrow) out.push('regrows');
  if (g.count >= 4) out.push('seed-rich'); else if (g.count >= 3) out.push(`${g.count} fruits`);
  if (g.thirst <= 0.3) out.push('needs little water'); else if (g.thirst >= 0.7) out.push('thirsty');
  if (g.size >= 0.8) out.push('big fruit');
  if ((g.sugar ?? 0.4) >= 0.7) out.push('sweet: dries dear'); else if ((g.sugar ?? 0.4) <= 0.25) out.push('bland: sell it fresh');
  if ((g.skin ?? 0.5) <= 0.3) out.push('thin skin: dries fast'); else if ((g.skin ?? 0.5) >= 0.7) out.push('thick skin: slow to dry');
  if (sp.rarity >= 4) out.push('rare genes: a strong parent to breed from');   // Build 190: was 'breeding stock', which read as unclear
  if (g.family === 'flower') out.push('flower');
  return out;
}

// Build 222: what the Bank (loans, paying back) and the Treasury (bonds) offer: no longer in the catalogue, but at their
// counters in the Exchange. Same rows as the catalogue's, so placeOrder runs them.
export function bankItems(state) {
  const items = [];
  { const Lo = CONFIG.loan, earned = state.lifetime || 0, rate = loanRate(state);   // the bank (Build 215: its rate moves; bigger loans by lifetime sales)
    if (state.loan) { const owed = state.loan.owed, tonight = r2(owed * rate);
      for (const p of [...Lo.payments.filter(p => p < owed), 'all']) items.push({ id: 'repay:' + p, group: 'Bank', family: 'Pay back', tier: p === 'all' ? 'All' : '$' + p, name: p === 'all' ? `Pay off ${formatMoney(owed)}` : `Pay ${formatMoney(p)}`, effect: `${formatMoney(owed)} owed; tonight the bank adds ${formatMoney(tonight)} (${pct(rate)} a night)`, level: '', price: p === 'all' ? owed : p, blocked: null }); }
    Lo.sizes.forEach((size, i) => {
      items.push({ id: 'loan:' + size, group: 'Bank', family: 'Borrow', tier: formatMoney(size), name: `Borrow ${formatMoney(size)}`, effect: `The money now; ${pct(rate)} a night on what you still owe (${formatMoney(r2(size * rate))} the first night), at the bank's rate as it moves. Pay back what you like, when you like; after ${Lo.graceDays} days it is overdue: a ${Math.round(Lo.lateFee * 100)}% fee, a knock to your name in town, and the bank takes ${Math.round(Lo.share * 100)}% of each night's sales on top of the interest until it is paid`, level: '', price: 0, blocked: state.loan ? 'One loan at a time' : i > loanCap(state) ? (earned < Lo.gates[i] && creditOf(state) < 2 ? `The bank wants to see ${formatMoney(Lo.gates[i])} sold first` : `Your reputation in town (${creditWord(state)}) doesn't stretch this far`) : null }); });
    // Build 215: treasury bonds: money lent to the bank for 7 or 28 nights at its rate, locked when you buy, paid back with interest the night it is due
    for (const term of CONFIG.bank.bonds.terms) { const br = bondRate(state, term);
      for (const amount of CONFIG.bank.bonds.sizes) items.push({ id: `bond:${term}:${amount}`, group: 'Bank', family: `Treasury bond, ${term} nights`, tier: formatMoney(amount), name: `${formatMoney(amount)} for ${term} nights`, effect: `Safe: ${pct(br)} a night, locked now. ${formatMoney(bondValue({ amount, term, rate: br }))} back the night it is due`, level: '', price: amount, blocked: null }); }
    { const bonds = ensureBank(state).bonds; if (bonds.length) items.push({ id: 'bonds', group: 'Bank', name: 'Your bonds', effect: bonds.map(b => `${formatMoney(b.amount)} → ${formatMoney(bondValue(b))} on day ${b.due}`).join(' · '), level: '', price: 0, blocked: 'Held' }); } }
  return items;
}

// Build 242: the Kitchen supplies sign's own catalogue: floor, stoves, jars, more dispatch crates. Same cart, same orders
export function kitchenItems(state) {
  const KC = CONFIG.kitchen, on = kitchenOpen(state), no = on ? null : 'Open the kitchen first';
  const items = [
    { id: 'kfloor', group: 'Kitchen', name: `Kitchen floor ×${KC.floor.pack}`, effect: 'Quarry tiles, laid one at a time like beds. Every kitchen station stands on the floor; power line and pipe can run under it. The hoe lifts a tile back', level: '', price: KC.floor.price, blocked: no },
    { id: 'stove', group: 'Kitchen', name: 'Stove', effect: `A range with a pot, on the power line. Fill the pot with up to ${KC.pot} crops, set the heat and take it off when it sets. Low is slow and kind, high is quick and burns. Draws ${KC.heats.slice(1).map(h => h.power).join(' / ')} power by its heat`, level: '', price: KC.stove.price, blocked: no },
    { id: 'jars', group: 'Kitchen', name: `Jars ×${KC.jars.pack}`, effect: `Glass jars with lids, labelled ${labelOf(state)}. Every jar of jam goes into one; the van takes jars and bags, never loose`, level: '', price: KC.jars.price, blocked: no },
    { id: 'sugarworks', group: 'Kitchen', name: 'Sugar works', effect: `Root crops in, sugar out, while it has power: ${KC.sugarworks.perHour} crops an hour. Each crop gives sugar by how sweet it is, so beetroot gives most, and a sweeter-bred beet more. Load it by hand or run a belt to it. It stands on the kitchen floor, on the power line, and draws ${KC.sugarworks.power} power`, level: '', price: KC.sugarworks.price, blocked: no },   // Build 245
    // Build 248: the bakery
    { id: 'mill', group: 'Bakery', name: 'Mill', effect: `Grain in, flour out, one for one: ${KC.mill.perHour} an hour. Wheat, barley, sweetcorn and what is bred from them each make their own flour. By hand or off a belt. It stands on the kitchen floor, on the power line, and draws ${KC.mill.power} power`, level: '', price: KC.mill.price, blocked: no },
    { id: 'crock', group: 'Bakery', name: 'Yeast crock', effect: `Grows the yeast that makes dough rise. Start it once with ${KC.crock.fruit} sweet fruit, mashed and left two nights; after that it grows on sugar and water. No power. It stands on the kitchen floor`, level: '', price: KC.crock.price, blocked: no },
    { id: 'bowl', group: 'Bakery', name: 'Mixing bowl', effect: `A table and a bowl: flour, water from the can, yeast and salt, kneaded, left to rise and shaped onto a tray as a loaf, rolls or flatbread. ${KC.bowl.flour} flour a batch, ${KC.bowl.flour / KC.bowl.perBag} bags. No power. It stands on the kitchen floor`, level: '', price: KC.bowl.price, blocked: no },
    { id: 'oven', group: 'Bakery', name: 'Oven', effect: `Bakes a tray at a time. Take it out golden: pale is dough, dark is burnt. It stands on the kitchen floor, on the power line, and draws ${KC.oven.heats.slice(1).map(h => h.power).join(' / ')} power by its heat`, level: '', price: KC.oven.price, blocked: no },
    { id: 'cutboard', group: 'Kitchen', name: 'Cutting board', effect: 'Cut bread where you like, thin or thick: slices fill you more than a raw crop, and good bread gives more energy. Chop crops, a dozen at a time: they cook down faster and make a dearer jam or bread. No power. It stands on the kitchen floor', level: '', price: KC.cutboard.price, blocked: no },   // Build 251
    { id: 'fridge', group: 'Kitchen', name: 'Fridge', effect: `Shaped dough rises slowly in it overnight and tastes better for it. Baked bread goes stale in it just the same. ${KC.fridge.slots} shelves. It stands on the kitchen floor, on the power line, and draws ${KC.fridge.power} power day and night`, level: '', price: KC.fridge.price, blocked: no },   // Build 252
    { id: 'freezer', group: 'Kitchen', name: 'Freezer', effect: `Food in it doesn't age at all: bake a lot, sell a few a night. It thaws in ${KC.freezer.thaw / 60} hours out of it. ${KC.freezer.slots} shelves. It stands on the kitchen floor, on the power line, and draws ${KC.freezer.power} power day and night`, level: '', price: KC.freezer.price, blocked: no },
    { id: 'kettle', group: 'Machines', name: 'Jam kettle', effect: `Jam by the belt: crops in, jam out, all day. Set the batch, the sugar, the heat and when to stop; what comes in is what it makes. Sugar comes by belt or out of the chests on its power line. Draws ${KC.heats.slice(1).map(h => h.power + KC.kettle.extra).join(' / ')} power by its heat`, level: '', price: KC.kettle.price, blocked: no },   // Build 254
    { id: 'mixer', group: 'Machines', name: 'Mixer', effect: `Dough by the belt: ${KC.mixer.flour} flour and whatever crops you belt in, water off a pipe under it, salt, yeast and sugar out of the chests on its power line. Set how wet, how much of each, and the shape; it kneads and trays it. Draws ${KC.mixer.power} power`, level: '', price: KC.mixer.price, blocked: no },   // Build 255
    { id: 'proofer', group: 'Machines', name: 'Proofer', effect: `A warm cabinet for ${KC.proofer.holds} trays off a belt: each rises as far as you set and goes on by itself. Draws ${KC.proofer.power} power`, level: '', price: KC.proofer.price, blocked: no },
    { id: 'tunnel', group: 'Machines', name: 'Belt oven', effect: `Bakes ${KC.tunnel.holds} trays at once off a belt and turns the bread out at just the bake you set. Belt it on to a packer. Draws ${KC.oven.heats.slice(1).map(h => h.power + KC.tunnel.extra).join(' / ')} power by its heat`, level: '', price: KC.tunnel.price, blocked: no },
    { id: 'vat', group: 'Machines', name: 'Yeast vat', effect: `Yeast by itself: start it with a few spoons from a crock, then it grows day and night on sugar and piped water, keeps ${KC.vat.keep} spoons and gives the rest. Draws ${KC.vat.power} power`, level: '', price: KC.vat.price, blocked: no },
    { id: 'chopper', group: 'Machines', name: 'Chopper', effect: `Chops crops off a belt, ${KC.chopper.perHour} an hour. Chopped crops cook down faster and make a dearer jam or bread; they go off in a day or two, so belt them straight on. Draws ${KC.chopper.power} power`, level: '', price: KC.chopper.price, blocked: no },   // Build 256
    { id: 'piefill', group: 'Machines', name: 'Pie filler', effect: `Pies by the belt: trays of pastry off a mixer set to Pastry, the filling off belts (crops, chopped crops, or jam straight off a kettle), sugar out of the chests on its line. It fills each pie and puts the lid on, then sends the tray on to a belt oven. Set how much filling, the sugar and the lid. Draws ${KC.piefill.power} power`, level: '', price: KC.piefill.price, blocked: no },   // Build 296
    { id: 'stockpot', group: 'Machines', name: 'Soup kettle', effect: `Soup by the belt: crops in, soup out. Set the batch, the water for each crop, the salt, the croutons, the heat and how long it simmers; what comes in is what it makes, chopped as finely as the chopper is set. Water off a pipe under it; salt and day-old bread out of the chests on its power line. Draws ${KC.heats.slice(1).map(h => h.power + KC.stockpot.extra).join(' / ')} power by its heat`, level: '', price: KC.stockpot.price, blocked: no },   // Build 263
    { id: 'packer', group: 'Machines', name: 'Packer', effect: `Jars jam, bags bread and tubs soup off a belt, ${KC.packer.perHour} an hour, under your label. Jars, bags and tubs come out of the chests on its power line. Belt it on to a dispatch crate. Draws ${KC.packer.power} power`, level: '', price: KC.packer.price, blocked: no },
    { id: 'salt', group: 'Bakery', name: `Salt ×${KC.salt.pack}`, effect: 'Spoons of salt for the dough. The farm can\'t make it, so it comes by cart', level: '', price: KC.salt.price, blocked: no },
    { id: 'breadbags', group: 'Bakery', name: `Bread bags ×${KC.breadbags.pack}`, effect: `Paper bags, labelled ${labelOf(state)}. A bag takes a loaf, 3 rolls or 2 flatbreads`, level: '', price: KC.breadbags.price, blocked: no },
    { id: 'pieboxes', group: 'Pie', name: `Pie boxes ×${KC.pieboxes.pack}`, effect: `Card boxes with a window, labelled ${labelOf(state)}. A pie goes in each from the oven`, level: '', price: KC.pieboxes.price, blocked: no },   // Build 294
    { id: 'tubs', group: 'Soup', name: `Tubs ×${KC.tubs.pack}`, effect: `Tubs with lids, labelled ${labelOf(state)}. Soup is ladled into them from the stove, two crops' worth a tub`, level: '', price: KC.tubs.price, blocked: no },   // Build 262
    { id: 'blender', group: 'Soup', name: 'Stick blender', effect: 'Blends a soup on the stove smooth, once it has simmered soft. Pumpkin and tomato soups want it; a garden soup loses its chunks. Keep it in your pockets or the porch chest; it is never used up', level: '', price: KC.blender.price, blocked: no },   // Build 266
    ...KC.van.tiers.slice(1).map((V, k) => { const i = k + 1, have = Math.max(state.van?.level || 0, ...[1, 2].map(j => pendingCount(state, 'van' + j) ? j : 0)); return { id: 'van' + i, group: 'Kitchen', family: 'The van', upgrade: true, tier: V.name.replace(' van', ''), name: V.name, effect: `The grocer comes in a bigger van: ${V.slots} crate slots a night for your food (now ${KC.van.tiers[Math.min(have, i - 1)].slots}). Its floor is too high to lift a crate onto by hand: the forklift loads it, or a crate pusher on the kitchen floor. Food only: crops go on the truck`, level: have >= i ? 'owned' : '', price: V.price, blocked: no || (have >= i ? 'You have it' : have < i - 1 ? `Needs the ${KC.van.tiers[i - 1].name.toLowerCase()} first` : null) }; }),   // Build 275: the van, bigger
  ];
  // Build 258: the ladder: what isn't open yet says why; a machine costs more for each you have
  for (const it of items) { if (!it.blocked) it.blocked = rungBlock(state, it.id); if (it.group === 'Machines') { const n = machinesOwned(state, it.id); it.price = machinePrice(state, it.id); if (n) it.level = `you have ${n}`; } }
  // Build 262: each rung with a fee is a thing to order once its need is met
  const OPENS = { bakery: 'Grain to flour, dough and bread: the mill, the yeast crock, the mixing bowl, the oven, the fridge and the freezer can be ordered', soup: 'Soup at the stove: water from the can, crops whole or chopped, salt, and day-old bread for croutons. Tubs can be ordered', pie: 'Pies: pastry from the mixing bowl, filled and closed on the cutting board, baked in the oven. Pie boxes can be ordered' };
  for (const R of [...KC.ladder].reverse()) if (R.fee && rungState(state, R) !== 'open') items.unshift({ id: R.id, group: 'Kitchen', name: `Open ${R.name}`, effect: OPENS[R.id] || '', level: '', price: R.fee, blocked: no || (pendingCount(state, R.id) ? 'Opens tomorrow' : rungState(state, R) === 'shut' ? `Needs ${needWords(state, R)}` : null) });
  for (const it of items) it.afford = !it.blocked && state.money >= it.price;
  return items;
}
export function placeOrder(state, id) {
  const item = (/^(loan|repay|bond):/.test(id) ? bankItems(state) : [...catalog(state), ...kitchenItems(state)]).find(i => i.id === id);
  if (!item) return { ok: false, msg: 'Not in the catalogue' };
  if (item.blocked) return { ok: false, msg: item.blocked };
  if (state.money < item.price && !id.startsWith('repay:')) return { ok: false, msg: 'Not enough money' };   // a payment short of the row's sum still pays what you have
  if (id.startsWith('loan:')) {   // the bank: the money at once, no parcel
    const size = +id.slice(5);
    state.loan = { size, owed: size, day: Math.floor(state.minutes / 1440) }; state.money = r2(state.money + size);
    return { ok: true, msg: `Borrowed ${formatMoney(size)}. The bank adds ${pct(loanRate(state))} a night to what you owe, at its rate as it moves.`, loan: true };
  }
  if (id === 'kitchen') { state.money = r2(state.money - item.price); const k = setUpKitchen(state); return { ok: true, msg: k.placed ? 'The kitchen is built.' : 'No free ground near the house: the kitchen came to your pockets and the porch chest.', kitchen: k }; }   // Build 243: at once, not on the cart
  if (id.startsWith('bond:')) { const [, term, amount] = id.split(':').map(Number); const r = buyBond(state, amount, term); return r.ok ? { ...r, loan: true } : r; }   // Build 215: no parcel either
  if (id.startsWith('repay:')) {   // pay back what you like: the amount asked, the whole debt, or what you have
    const want = id.slice(6) === 'all' ? state.loan.owed : +id.slice(6), pay = r2(Math.min(want, state.loan.owed, state.money));
    if (pay <= 0) return { ok: false, msg: 'Nothing to pay with' };
    state.money = r2(state.money - pay); state.loan.owed = r2(state.loan.owed - pay);
    const done = state.loan.owed <= 0; if (done) { const L = state.loan, held = Math.floor(state.minutes / 1440) - (L.day || 0), real = L.size >= CONFIG.loan.sizes[Math.max(0, loanCap(state) - 1)]; if (L.late) creditMove(state, CONFIG.loan.credit.cleared); else if (held >= CONFIG.loan.credit.held && real) creditMove(state, CONFIG.loan.credit.paid); state.loan = null; }   // Build 240: an overdue one cleared is partly forgiven   // Build 238: a real loan (one of the two biggest the bank offers you, held a few nights) paid off in time: your credit goes up
    return { ok: true, msg: done ? `The loan is paid off. Your reputation in town: ${creditWord(state)}.` : `Paid ${formatMoney(pay)}: ${formatMoney(state.loan.owed)} still owed.`, loan: true, pay };
  }
  state.money -= item.price;
  state.orders.push({ id, name: item.name, price: item.price });
  if (state.guide) state.guide.ordered = true;   // Build 166: the notebook's last step
  return { ok: true, msg: `Ordered: ${item.name}. Arrives tonight.` };
}
export function cancelOrder(state, index) {
  const o = state.orders[index]; if (!o) return { ok: false, msg: '' };
  state.orders.splice(index, 1); state.money += o.price;
  return { ok: true, msg: `Cancelled ${o.name}` };
}
// The cart leaves the orders in the crate overnight as parcels. Returns report lines.
export function deliverOrders(state) {
  const n = state.orders.length;
  state.parcels = (state.parcels || []).concat(state.orders.map(o => ({ id: o.id, name: o.name })));
  state.orders = [];
  return { count: n, lines: n ? [`The cart left ${n === 1 ? 'a parcel' : n + ' parcels'} in the crate: ${state.parcels.map(p => p.name).join(', ')}.`] : [] };
}
// Open the parcels. Small upgrades apply on the spot; the bench and the compost bin are handed to you to carry and place.
export function collectParcels(state) {
  const lines = []; let bench = false, compost = false, chest = false;
  const keep = [];
  // a single machine lands in your pockets, else in the chest by the porch (and the line says so), else it waits in the parcel
  const land = (o, it, line) => { if (!addItem(state.inventory, it)) { lines.push(line); return true; } if (!addItem(state.chest, it)) { lines.push(`${o.name}: no pocket free, so it went in the chest by the porch`); return true; } keep.push(o); lines.push(`${o.name}: no room in your pockets or the chest, it waits here`); return false; };
  for (const o of state.parcels || []) {
    if (/^chest\d?$/.test(o.id)) { const lv = +o.id.slice(5) || 0, tier = CONFIG.chest.field.tiers[lv]; if (state.carrying) { keep.push(o); lines.push(`${tier.name}: put down what you carry first`); continue; } state.carrying = 'chest'; state.carriedChest = { kind: 'chest', level: lv, slots: new Array(tier.slots).fill(null) }; chest = true; lines.push(`${tier.name}: carry it and put it down`); }
    else
    if (o.id === 'tray') { state.seedRack.trays.push({ item: null, readyAt: null, startedAt: null }); for (const t of state.world.tiles) if (t.obj?.kind === 'seedrack') t.obj.trays.push({ item: null, readyAt: null, startedAt: null }); lines.push(`Drying tray fitted: ${state.seedRack.trays.length} trays`); }   // Build 195: every rack gets one
    else if (o.id === 'pusher') { if (!land(o, { kind: 'pusher', qty: 1 }, 'Crate pusher: set it on power line on the bay\'s gravel, against a crate')) continue; }   // Build 198
    else if (o.id === 'coop' || o.id === 'hen') { if (!land(o, { kind: o.id, qty: 1 }, o.id === 'coop' ? 'Coop: set it on open grass, with room around it for the hens' : 'Hen: click a coop with her to move her in')) continue; }   // Build 316
    else if (o.id === 'seedrack' || o.id === 'compostbin') { if (!land(o, { kind: o.id, qty: 1 }, `${o.id === 'seedrack' ? 'Seed rack' : 'Compost bin'}: set it on open grass`)) continue; }   // Build 195
    else if (o.id === 'tray2') { state.seedRack.level = 1; lines.push('Drying tray II: every tray dries twice as fast'); }
    else if (o.id === 'forklift') { const b = W.bayRect(state.truck2 ? 3 : 2); let spot = null; for (let y = b.y1; y >= b.y0 && !spot; y--) for (let x = b.x1; x >= b.x0 && !spot; x--) { const t = state.world.tiles[y * state.world.w + x]; if (t && t.t === 'grass' && !t.track && !t.obj && !W.isTruckTile(x, y)) spot = [x, y]; } state.forklift = makeForklift(...(spot || [b.x1, b.y1])); lines.push('Forklift: parked in the bay. Click it to get on'); }
    else if (o.id === 'basket') { state.inventory.basket = Math.min(2, (state.inventory.basket || 0) + 1); fitPockets(state); lines.push(`${state.inventory.basket === 2 ? 'Big basket' : 'Basket'}: ${state.inventory.slots.length} pockets now`); }
    else if (o.id === 'barrow') { const C = CONFIG.chest, B = BUILDINGS; const spot = [[B.chest.x + 1, B.chest.y], [B.chest.x - 1, B.chest.y], [B.chest.x, B.chest.y + 1]].find(([x, y]) => { const t = state.world.tiles[y * state.world.w + x]; return t && t.t === 'grass' && !t.obj && !t.tilled; }) || [B.chest.x + 1, B.chest.y + 1]; state.barrow = makeBarrow(spot[0], spot[1]); lines.push('Wheelbarrow: it stands by the porch chest. Click it to take the handles'); }
    else if (o.id === 'bin') { state.compost.level = Math.min(CONFIG.fertiliser.compostTiers.length - 1, (state.compost.level || 0) + 1); lines.push(`Bigger bin: holds ${CONFIG.fertiliser.compostTiers[state.compost.level].max}`); }
    else if (o.id === 'glass') { state.breeder.level = 1; lines.push('Second glass fitted: the bench breeds two pairs a night'); }
    else if (o.id === 'hoe') { state.hoe = state.hoe || { level: 0 }; state.hoe.level = Math.min(CONFIG.hoe.seconds.length - 1, state.hoe.level + 1); lines.push(`Sharper hoe: ${CONFIG.hoe.seconds[state.hoe.level]}s a bed`); }
    else if (o.id === 'can') { state.can.level = Math.min(CAN_LEVELS.length - 1, (state.can.level || 0) + 1); state.can.capacity = CAN_LEVELS[state.can.level]; lines.push(`Bigger can: ${state.can.capacity} pours`); }
    else if (o.id === 'crate') { state.crate.extensions = (state.crate.extensions || 0) + 1; state.crate.capacity += CRATE_STEP; lines.push(`Crate holds ${state.crate.capacity}`); }
    else if (o.id === 'hands') { state.hands = state.hands || { level: 0 }; state.hands.level = Math.min(CONFIG.hands.dropSeconds.length - 1, state.hands.level + 1); lines.push(`Quick hands: ${CONFIG.hands.dropSeconds[state.hands.level]}s a crop`); }
    else if (o.id === 'pipe') { const it = { kind: 'pipe', qty: CONFIG.pipe.packSize }; const left = addItem(state.inventory, it); if (left && addItem(state.chest, { ...it, qty: left })) { keep.push(o); lines.push('Pipe: no room in your pockets or the chest'); continue; } lines.push(`Pipe ×${CONFIG.pipe.packSize}: lay it from the well, the hoe picks it up`); }
    else if (o.id.startsWith('sprinkler')) { const it = { kind: 'sprinkler', level: +o.id.slice(9) || 0, qty: 1 }; if (!land(o, it, `${o.name}: set it on fed pipe, the hoe picks it up`)) continue; }
    else if (o.id.startsWith('pump')) { const it = { kind: 'pump', level: +o.id.slice(4) || 0, qty: 1 }; if (!land(o, it, `${o.name}: set it on the pipe, the hoe picks it up`)) continue; }
    else if (o.id === 'cover') { const it = { kind: 'cover', qty: CONFIG.cover.packSize }; const left = addItem(state.inventory, it); if (left && addItem(state.chest, { ...it, qty: left })) { keep.push(o); lines.push('Bed covers: no room in your pockets or the chest'); continue; } lines.push(`Bed covers ×${CONFIG.cover.packSize}: click a bed with one to cover it, the hoe takes it off`); }
    else if (o.id === 'fuel') { const it = { kind: 'fuel', qty: CONFIG.fuel.packSize }; const left = addItem(state.inventory, it); if (left && addItem(state.chest, { ...it, qty: left })) { keep.push(o); lines.push('Fuel: no room in your pockets or the chest'); continue; } lines.push(`Fuel ×${CONFIG.fuel.packSize}: pour it into a generator or an engine`); }
    else if (/^belt[12]$/.test(o.id)) { const it = { kind: 'belt', level: +o.id.slice(4), qty: CONFIG.power.belt.packSize }, nm = CONFIG.power.belt.tiers[it.level].name; const left = addItem(state.inventory, it); if (left && addItem(state.chest, { ...it, qty: left })) { keep.push(o); lines.push(`${nm}: no room in your pockets or the chest`); continue; } lines.push(`${nm} ×${it.qty}: lay it over plain belt to swap it in place`); }   // Build 217
    else if (o.id === 'crates1' || o.id === 'crates2') { state.crateSize = Math.max(state.crateSize || 0, +o.id.slice(-1)); const C = CONFIG.truck.crates[state.crateSize]; lines.push(`${C.name}s: every delivery crate now holds ${C.holds}`); }   // Build 274
    else if (o.id === 'midday') { if (state.truck) state.truck.midday = true; lines.push('The midday run: the truck now also goes at noon with what is loaded'); }   // Build 218
    else if (o.id === 'belt') { const it = { kind: 'belt', qty: CONFIG.power.belt.packSize }; const left = addItem(state.inventory, it); if (left && addItem(state.chest, { ...it, qty: left })) { keep.push(o); lines.push('Belt: no room in your pockets or the chest'); continue; } lines.push(`Belt ×${CONFIG.power.belt.packSize}: lay it from the pickers to a hopper, the hoe picks it up`); }
    else if (o.id === 'line') { const it = { kind: 'line', qty: CONFIG.power.line.packSize }; const left = addItem(state.inventory, it); if (left && addItem(state.chest, { ...it, qty: left })) { keep.push(o); lines.push('Power line: no room in your pockets or the chest'); continue; } lines.push(`Power line ×${CONFIG.power.line.packSize}: lay it from the generator, the hoe picks it up`); }
    else if (o.id === 'splitter' || o.id === 'filter' || o.id === 'gate') { const it = { kind: o.id, qty: 1 }; if (!land(o, it, o.id === 'splitter' ? 'Even splitter: set it on a belt tile with belt leading away on two sides' : o.id === 'gate' ? 'Splitter: set it on a belt tile with belt leading away on two sides, one toward the crate' : 'Filter: set it on a belt tile with belt leading away on two sides; click it with a crop to sort that crop')) continue; }
    else if (/^(picker|planter|generator|dryer)\d$/.test(o.id)) { const kind = o.id.replace(/\d$/, ''), lv = +o.id.slice(-1), it = { kind, level: lv, qty: 1 }; if (!land(o, it, kind === 'generator' ? `${CONFIG.power.generator.tiers[lv].name}: set it on your land and lay line from it` : kind === 'dryer' ? `${CONFIG.power.dryer.tiers[lv].name}: set it on powered line; belt in, belt out, or load it by hand` : `${CONFIG.power[kind].tiers[lv].name}: set it on powered line by the beds it should work`)) continue; }
    else if (o.id === 'generator' || o.id === 'picker' || o.id === 'hopper' || o.id === 'dryer' || o.id === 'planter') { const it = { kind: o.id, qty: 1 }; if (!land(o, it, o.id === 'generator' ? 'Generator: set it on your land and lay line from it' : o.id === 'picker' ? 'Picker: set it on powered line by the beds it should work, with belt beside it' : o.id === 'planter' ? 'Planter: set it on powered line by the beds it should plant, and load it with seeds' : o.id === 'dryer' ? 'Dryer: set it on powered line; belt in, belt out, or load it by hand' : 'Hopper: set it on powered line where the belt ends, beside the crate')) continue; }
    else if (/^fleet\d-\d$/.test(o.id)) { const k = +o.id[5], lv = +o.id[7], tier = CONFIG.truck.tiers[lv], key = 'truck' + k; state[key] = { ...(state[key] || {}), level: lv, bed: state[key]?.bed || [] }; parkTruck(state, k - 1); lines.push(`${['', '', 'Second', 'Third', 'Fourth'][k]} truck: a ${tier.name.toLowerCase()} parks in its own lane, ${tier.slots} crate slots. The pushers fill whichever is nearest with room`); }   // Build 219
    else if (/^truck\d?$/.test(o.id)) { const lv = +o.id.slice(5) || 0, tier = CONFIG.truck.tiers[lv]; state.truck = { ...(state.truck || {}), level: lv, bed: state.truck?.bed || [] }; parkTruck(state); lines.push(lv ? `${tier.name}: ${tier.slots} crate slots` : 'The truck is parked at the end of the track and the porch crate is gone. Crates are free: click the gravel of the bay to set one, fill it, then carry it to the truck'); }

    else if (o.id === 'kitchen') { state.kitchen = { ...(state.kitchen || {}), on: true, book: state.kitchen?.book || {} }; state.van = state.van || { level: 0, bed: [] }; parkVan(state); for (const it of [{ kind: 'ksign', qty: 1 }, { kind: 'kfloor', qty: CONFIG.kitchen.startFloor }]) { const left = addItem(state.inventory, it); if (left) addItem(state.chest, { ...it, qty: left }); } lines.push('The kitchen: a sign and kitchen floor. Lay the floor, set the sign, and order a stove from the sign. The grocer\'s van parks in its yard north of the track'); }   // Build 242
    else if (o.id === 'kfloor') { const it = { kind: 'kfloor', qty: CONFIG.kitchen.floor.pack }; const left = addItem(state.inventory, it); if (left && addItem(state.chest, { ...it, qty: left })) { keep.push(o); lines.push('Kitchen floor: no room in your pockets or the chest'); continue; } lines.push(`Kitchen floor ×${CONFIG.kitchen.floor.pack}`); }
    else if (o.id === 'jars') { const it = { kind: 'jar', qty: CONFIG.kitchen.jars.pack }; const left = addItem(state.inventory, it); if (left && addItem(state.chest, { ...it, qty: left })) { keep.push(o); lines.push('Jars: no room in your pockets or the chest'); continue; } lines.push(`Jars ×${CONFIG.kitchen.jars.pack}, labelled ${labelOf(state)}`); }
    else if (o.id === 'stove') { if (!land(o, { kind: 'stove', qty: 1 }, 'Stove: set it on the kitchen floor, with power line under it')) continue; }
    else if (o.id === 'dispatch') { state.money = Math.round((state.money + CONFIG.kitchen.dispatch.price) * 100) / 100; lines.push('A dispatch crate ordered before the van came: food goes in delivery crates now, which are free. Your money back'); }   // Build 275
    else if (o.id === 'van1' || o.id === 'van2') { state.van = state.van || { level: 0, bed: [] }; state.van.level = Math.max(state.van.level || 0, +o.id.slice(-1)); parkVan(state); lines.push(`The ${CONFIG.kitchen.van.tiers[state.van.level].name.toLowerCase()}: ${CONFIG.kitchen.van.tiers[state.van.level].slots} crate slots for your food`); }
    else if (o.id === 'bakery' || o.id === 'soup' || o.id === 'pie') { state.kitchen.rungs = { ...(state.kitchen.rungs || {}), [o.id]: true }; lines.push(o.id === 'bakery' ? 'The bakery is open: its stations can be ordered from the Kitchen supplies sign' : o.id === 'pie' ? 'Pies are open: shape pastry at the mixing bowl and fill it on the cutting board. Pie boxes can be ordered from the Kitchen supplies sign' : 'Soup is open: crops in the stove\'s pot with water from the can. Tubs can be ordered from the Kitchen supplies sign'); }   // Build 258
    else if (o.id === 'blender') { const it = { kind: 'blender', qty: 1 }; if (addItem(state.inventory, it) && addItem(state.chest, it)) { keep.push(o); lines.push('Stick blender: no room in your pockets or the chest'); continue; } lines.push('Stick blender'); }   // Build 266
    else if (o.id === 'salt' || o.id === 'breadbags' || o.id === 'tubs' || o.id === 'pieboxes') { const pk = CONFIG.kitchen[o.id].pack, nm = { salt: 'Salt', breadbags: 'Bread bags', tubs: 'Tubs', pieboxes: 'Pie boxes' }[o.id], it = { kind: { salt: 'salt', breadbags: 'breadbag', tubs: 'tub', pieboxes: 'piebox' }[o.id], qty: pk }, left = addItem(state.inventory, it); if (left && addItem(state.chest, { ...it, qty: left })) { keep.push(o); lines.push(`${nm}: no room in your pockets or the chest`); continue; } lines.push(`${nm} ×${pk}`); }   // Build 248
    else if (['mill', 'crock', 'bowl', 'oven', 'cutboard', 'fridge', 'freezer', 'kettle', 'packer', 'mixer', 'proofer', 'tunnel', 'vat', 'chopper', 'stockpot', 'piefill'].includes(o.id)) { if (!land(o, { kind: o.id, qty: 1 }, { piefill: 'Pie filler: set it on the kitchen floor, on the power line, between a mixer and a belt oven', stockpot: 'Soup kettle: set it on the kitchen floor, on the power line, with pipe from the well under it', mill: 'Mill: set it on the kitchen floor, on the power line', crock: 'Yeast crock: set it on the kitchen floor and start it with sweet fruit', bowl: 'Mixing bowl: set it on the kitchen floor', oven: 'Oven: set it on the kitchen floor, on the power line', cutboard: 'Cutting board: set it on the kitchen floor', fridge: 'Fridge: set it on the kitchen floor, on the power line', freezer: 'Freezer: set it on the kitchen floor, on the power line', kettle: 'Jam kettle: set it on the kitchen floor, on the power line', packer: 'Packer: set it on the kitchen floor, on the power line', mixer: 'Mixer: set it on the kitchen floor, on the power line, with pipe under it', proofer: 'Proofer: set it on the kitchen floor, on the power line', tunnel: 'Belt oven: set it on the kitchen floor, on the power line', chopper: 'Chopper: set it on the kitchen floor, on the power line', vat: 'Yeast vat: set it on the kitchen floor, on the power line, with pipe under it' }[o.id])) continue; }
    else if (o.id === 'sugarworks') { if (!land(o, { kind: 'sugarworks', qty: 1 }, 'Sugar works: set it on the kitchen floor, on the power line')) continue; }
    else if (o.id === 'fueltank') { if (!land(o, { kind: 'fueltank', qty: 1 }, 'Fuel tank: set it beside a generator')) continue; }   // Build 247
    else if (o.id === 'stall') { state.unlocks = { ...(state.unlocks || {}), stall: true }; lines.push('Market stall licence: your stall on the square is yours to open'); }   // Build 237
    else if (o.id === 'contracts') { state.unlocks = { ...(state.unlocks || {}), contracts: true }; lines.push('Contract board: buyers will pin orders on the board in the bay'); }
    else if (o.id === 'deed') { state.deeds = (state.deeds || 0) + 1; lines.push('Land deed: claim a plot'); }
    else if (o.id.startsWith('seeds:')) { const sp = seedSpecies(state, o.id.slice(6)); const left = addItem(state.inventory, { kind: 'seed', species: sp.id, qty: 3 }); if (left === 3) { keep.push(o); lines.push(`${sp.name} seeds: hands full, left in the crate`); continue; } lines.push(`${sp.name} seeds ×${3 - left}`); if (!state.discovered.includes(sp.id)) state.discovered.push(sp.id); }
    else if (o.id === 'bench') { if (state.carrying) { keep.push(o); lines.push('Breeding bench: put down what you carry first'); continue; } state.hasBench = true; state.carrying = 'bench'; bench = true; lines.push('Breeding bench: carry it and put it down'); }
    else if (o.id === 'compost') { if (state.carrying) { keep.push(o); lines.push('Compost bin: put down what you carry first'); continue; } state.hasCompost = true; state.carrying = 'compost'; compost = true; lines.push('Compost bin: carry it and put it down'); }
  }
  state.parcels = keep;
  return { ok: lines.length > 0, lines, bench, compost, chest, msg: lines.length ? '' : 'Nothing to collect' };
}

// The rules of the game: time, growth, actions, the crate and the cart, sleep, breeding, compost. Pure JS, testable in Node.
import { artNight, mendPictures } from './dealer.js';
import { cakeTick, cakeMorning } from './cakeorder.js';   // Build 836
import { forumNight } from './forum.js';   // Build 763
import { CONFIG } from './config.js';
import { makeRng, randomSeed, hashString } from './rng.js';
import { WH_RACKS, WH_DOCKS, isStoreRow } from './world.js';   // Build 421: the model farm's warehouse
import { inVanYard, inBayGround, createWorld, tileAt, isOwnedFarmland, YARD, chunkKey, chunkOrigin, buyableChunks, chunkInRange, ownsChunk, PLAYER_START, BUILDINGS, MOVABLE, isCleared , inBay, baySpots, BAY, TRUCK_SPOT, isTruckTile, truckSpot, truckSpot2, LANE2, truckSpotB, LANE_Y, inPad2, PAD2 } from './world.js';
import { asPile, makeInventory, addItem, removeFromSlot, removeByKey, itemKey, growInventory, countItem, hasRoom, itemName, isFood, stackMax, roomFor, stackable } from './items.js';
import { hasCorm, warmthGrowth, starterSpecies, makeSpecies, genRarity, cross, RARE_TRAITS, GENES, FAMILIES, ARCHETYPES, SURFACES, PATTERNS, COLOUR_NAMES, colourWord, shownSurface, STARTER_KEYS, variantWord, baseName, wildSpecies, blendName, growRealMinutes, WILD_BASES, WILD_NAMES } from './genetics.js';
import { salePrice, breedCost, seedBookBonus, formatMoney, dryHours, SELLABLE, listPrice, secondHand, earn, tally, tallyStars } from './economy.js';
import { makeCompost } from './fertiliser.js';
import { deliverOrders, collectParcels, parcelMine, parcelPlace } from './catalog.js';
import * as M from './market.js';
import { loseName } from './known.js';
import { ensureArt } from './art.js';   // Build 760
export * from './known.js';   // Build 757
import { loanRate, bankNight, creditMove, creditWord } from './bank.js';
import { exNight, exClock } from './stocks.js';
import * as HL from './hall.js';
import * as BU from './butcher.js';
import * as FM from './fishmarket.js';   // Build 729
import * as CZ from './casino.js';
import { weightKg } from './measures.js';
import { sugarItems } from './sugar.js';   /* 796 */
import { kitchenOpen, cookTick, bedtimeStoves, dishKey, heatOf, sugarTick, sugarWorksTake, tasteOf, textureOf, ripensOf } from './kitchen.js';
export * from './kitchen.js';   // Build 242
import { factoryTick, factoryTake, dispatchTake, goodsPile, kettleHeat, tunnelHeat, ridesBelt, FACTORY, factorySet } from './factory.js';
import { sowFrom, refillPlanter, settlePlanter, makesWay, noSeedOf, seedEnough } from './planting.js';
import { newCoop, newFeeder, feederTake, henNight, coopTiles, eggsIn, roamable, foxWords, coopsWorth } from './hens.js';
export * from './hens.js';   // Build 316
import { newBarn, cowNight, barnTiles, milkIn, cowsOut, cowPos, grazeOf, cowWord, BARN_TILES, barnAnchor, barnFits, setBarnParts, clearBarnParts, isBarnPart, growBarn, barnsWorth } from './cows.js';
export * from './cows.js';   // Build 360
import { newStable, horseNight, looseHome, stableTiles, STABLE_TILES, stableAnchor, stableFits, setStableParts, clearStableParts, isStablePart, horseWord, horsesOut, horsePos, paddockOf } from './horses.js';
export * from './horses.js';   // Build 477
export * from './hcart.js';   // Build 805
export * from './races.js';   // Build 480: the races, so a guest's bet goes through as a move
import { raceNight, meetingOn, meeting, standings, makeOffer, refreshStables } from './races.js';   // Build 486: the meeting runs itself at nightfall (495: and the paper reports on racing)
export { buyAle, sellCask } from './course.js';   // Build 485: the snack stall, as a move (499: a mug of ale, as an item; 652: the bar buys casks)
import { COURSE as RACECOURSE } from './course.js';
import { churnTick, churnTake, churnBlocks, churnTiles } from './dairy.js';
import { brewTick, tipsyNow, caskOff, caskFull } from './brewing.js';
import { broken, faultTick, faultDry } from './faults.js';   // Build 782
export * from './faults.js';
import { digPonds, pondTick, drainWhy, meadowOnly, MEADOW_SAYS, coverPond } from './pond.js';
import { fishNight, releaseTub, feederWhy, fishFeederTake } from './fishes.js';   // Build 723 (724: the van takes tubs)   // Build 717 (718: water)   // Build 650 (652: tipsyNow; 657: casks)
import { stationTick, arriveStation, atStation, isTrainDay, trainEvery } from './station.js';   // Build 376
export * from './dairy.js';   // Build 363
export * from './brewing.js';   // Build 650
export * from './pond.js';   // Build 717
export * from './fishes.js';   // Build 723
export * from './stockboard.js';   // Build 734
export * from './fishmarket.js';   // Build 729
export * from './butcher.js';   // Build 333
import { catchUpGoals } from './goals.js';
import { coldTick, stampOld, coldInv, freshness, isSpoiled, isPoor, isFrozen } from './cold.js';
import { sliceFood, sliceEnergy, pieceWord } from './board.js';
import { millTick, crockTick, riseTick, bakeTick, bedtimeOvens, ovenHeat, millTake, flourItem } from './bakery.js';
import { mixIn } from './cake.js'; export * from './cake.js'; export * from './cakedeco.js'; export * from './cakeorder.js';   /* Build 834 */
export * from './bakery.js';   // Build 248
export * from './board.js';   // Build 251
export * from './pie.js';   // Build 294
export * from './cold.js';   // Build 252
export * from './planting.js';   // Build 253
export * from './drops.js';   // Build 318
export * from './gossip.js';   // Build 339
export * from './goals.js';   // Build 323
export * from './factory.js';   // Build 254
export * from './ladder.js';   // Build 258
export * from './sugar.js';   // Build 796
export * from './problems.js';   // Build 260
import { effectsTick, hungerMul, thirstMul, walkMul, workMul, badOf, goodOf, rawOf, dishFood, isEatenDish, addEffect, energyCap, actMul, quirksOf, tipsyWord } from './food.js';
export * from './food.js';   // Build 270
import { vanNight, vanPusherPass, foodCrate, produceCrate, isFoodItem, foodRefusal, vanStop, parkVan, inVanPadOf, vanFood } from './van.js';
export * from './van.js';   // Build 275
export * from './warehouse.js';   // Build 397
export * from './shop.js';   // Build 399
export * from './ads.js';   // Build 417
export * from './whauto.js';   // Build 421
export * from './cave.js';   // Build 435
import { caveMorning, inCave, placeShelf, openJoin, caveCanShelf, shelfPutCask } from './cave.js';
export * from './cheese.js';   // Build 436
import { vatTick, cheeseMorning, cheeseStats } from './cheese.js';
export * from './icecream.js';   // Build 450
export * from './icestore.js';   // Build 452
export * from './iceserve.js';   // Build 456
import { storeTick, storeNight, storeMorning, makerTick } from './icestore.js';
import { iceTick, truckTick, truckNight, truckTubs } from './icecream.js';
import { whAutoTick, dockLoad, rollerKeepClear, whAutoOf } from './whauto.js';
import { adsTick } from './ads.js';
import { shopOpen, shopTick, deliverBed, shopNight, retireBins } from './shop.js';
import { coldCrate, buildWarehouse } from './warehouse.js';   // Build 403 (421: the model farm builds one)
// the kitchen's stations: what each is called, whether it needs power line, and how it starts
export const STATIONS = {
  stove: { name: 'stove', line: true, make: () => ({ heat: 0, pot: [], done: 0 }) }, dispatch: { name: 'dispatch crate', make: () => ({ items: [] }) }, sugarworks: { name: 'sugar works', line: true, make: () => ({ held: [], made: 0, prog: 0 }) },
  mill: { name: 'mill', line: true, make: () => ({ held: [], out: [], prog: 0 }) }, churn: { name: 'butter churn', line: true, make: () => ({ milk: [], out: [], prog: 0 }) }, crock: { name: 'yeast crock', make: () => ({ stage: 'empty' }) }, bowl: { name: 'mixing bowl', make: () => ({ shape: 'loaf' }) }, oven: { name: 'oven', line: true, make: () => ({ heat: 0, tray: null }) },   // Build 363: the churn
  mashtun: { name: 'mash tun', line: true, make: () => ({ malt: [], water: 0, wort: null, prog: 0 }) }, copper: { name: 'copper', line: true, make: () => ({ wort: null, hops: [], boil: 0, done: false }) },   // Build 650
  fridge: { name: 'fridge', line: true, anywhere: true, make: () => coldInv('fridge') }, freezer: { name: 'freezer', line: true, anywhere: true, make: () => coldInv('freezer') },   // Build 252 (643: `anywhere`, on powered line on the farm too, for the eggs, milk and meat that come before the kitchen)
  kettle: { name: 'jam kettle', line: true, make: () => ({ pot: [], done: 0, out: [] }) }, packer: { name: 'packer', line: true, make: () => ({ box: [], out: [], jars: 0, bags: 0 }) },   // Build 254
  mixer: { name: 'mixer', line: true, make: () => ({ flour: [], extra: [], out: [], shape: 'loaf' }) }, proofer: { name: 'proofer', line: true, make: () => ({ trays: [], out: [] }) }, tunnel: { name: 'belt oven', line: true, make: () => ({ trays: [], out: [] }) }, vat: { name: 'yeast vat', line: true, make: () => ({ yeast: 0, out: [] }) }, chopper: { name: 'chopper', line: true, make: () => ({ box: [], out: [] }) }, stockpot: { name: 'soup kettle', line: true, make: () => ({ pot: [], out: [] }) },   // Build 255; Build 263 the soup kettle
  cutboard: { name: 'cutting board', make: () => ({ bread: null, parts: [] }) },   // Build 251
  piefill: { name: 'pie filler', line: true, make: () => ({ trays: [], pot: [], jam: [], out: [] }) },   // Build 296
  cheesevat: { name: 'cheese vat', line: true, make: () => ({ milk: [], salt: 0, adds: [], phase: 'fill', cuts: 0 }) },   // Build 436
  icemachine: { name: 'ice cream machine', line: true, make: () => ({ milk: [], sugar: 0, fruit: [], out: [], phase: 'fill' }) },   // Build 450
};
export const SFX = [];   // what machines did this tick, for the game to turn into sound if you are near: {type, x, y}
export { collectParcels, parcelMine, parcelPlace };

export const MIN_PER_DAY = 1440;
export const gameMinutesPerRealSecond = () => MIN_PER_DAY / CONFIG.time.dayRealSeconds;

export function createState(seed = randomSeed()) {
  const species = starterSpecies();
  const state = {
    version: 1, build: CONFIG.build, seed, savedAt: Date.now(),
    minutes: CONFIG.time.wakeHour * 60,      // game minutes since day 1 00:00
    money: CONFIG.economy.startMoney, lifetime: 0,
    energy: CONFIG.energy.max, energyMax: CONFIG.energy.max, hunger: 100, thirst: 100, layout: CONFIG.layout,
    player: { x: PLAYER_START.x, y: PLAYER_START.y, dir: 'down' },
    world: createWorld(),
    inventory: { ...makeInventory(CONFIG.inventory.slots), pocket: true, basket: 0 },   // pocket: small stacks for crops; basket: how big a basket you carry
    chest: makeInventory(CONFIG.chest.slots),
    species, discovered: Object.keys(species),
    upgrades: { can: 0 },                         // the can's reach (0: one bed, 1: three in a row, 2: a 3×3); everything else is a catalogue item
    breeder: { a: null, b: null, running: null, lastResult: null, result: null },   // result: seeds waiting on the bench
    compost: { inputs: [], running: null, ready: null, readyCount: 0 },   // inputs: {species|null (withered), q, qty}; the lid shuts at bedtime
    fertBook: [],
    stats: { harvests: 0, sold: 0, breeds: 0, discoveries: 0, days: 1, earned: 0, birds: 0, income: { truck: 0, stall: 0 }, crops: {}, played: 0, walked: 0, drove: 0 },
    morning: null, rainToday: false, humidity: 45, forecast: forecastFor(2, makeRng(seed ^ 0x6c8e9cf5)),
    water: { pours: 0 },                          // sprinkler pours since the last bill
    can: { water: 0, capacity: CONFIG.can.capacity, level: 0 },
    rack: { hoe: true, can: true },                 // tools still hanging on the rack
    bird: { nextAt: null, pending: null, today: 0, count: 0 },
    market: M.makeMarket(),
    bay: { level: 2 },   // the loading bay's gravel (the whole of it, since Build 76)
    crate: { items: [], capacity: CONFIG.crate.capacity, lastSale: null, pickups: 0, pendingPickup: null },   // items: {species, q, qty}; pickups 1 = the cart also comes at noon
    seedRack: { trays: [{ item: null, readyAt: null, startedAt: null }] },   // trays: item {species, q, seeds}, readyAt in game minutes
    guide: { hidden: false, small: false },        // Build 166: the beginner's notebook
    goals: { chapter: 0, done: [] },               // Build 323: the notebook's goals after the basics
    orders: [], deeds: 0, unlocks: { stall: true },   // Build 237: what you have bought or earned your way into (see CONFIG.unlocks); Build 320: the stall from the start
                            // catalogue orders on tonight's cart; land deeds waiting to be claimed
    objects: Object.fromEntries(MOVABLE.map(k => [k, BUILDINGS[k] ? { x: BUILDINGS[k].x, y: BUILDINGS[k].y } : null])),   // movable objects' positions (bench: null until placed)
    parcels: [], hasBench: false,
    hoe: { level: 0 }, hands: { level: 0 },       // hoe and quick-hands upgrades from the catalogue
    ledger: { today: freshDay(), yesterday: null, history: [] },   // what each day produced and where it got stuck
    legacy385: true, legacy743: true,   // Build 385: a new farm is priced by the new rules from the start (743: the bend too)
    carrying: null,                               // key of the object held above the head, or null
  };
  ensureArt(state);   // Build 760
  return state;
}

// ---------- the day ledger ----------
// One record per day: the sale, and the facts the catalogue uses to say which bottleneck you hit yesterday.
export const freshDay = () => ({ sale: 0, sold: 0, fills: 0, hoed: 0, planted: 0, harvested: 0, crateFullAt: null, crateRefused: 0, trayBusy: 0, emptyBeds: 0, tilled: 0, owned: 0 });
export function ledger(state) { if (!state.ledger) state.ledger = { today: freshDay(), yesterday: null, history: [] }; if (!state.ledger.today) state.ledger.today = freshDay(); return state.ledger; }
export const today = state => ledger(state).today;
export const yesterday = state => ledger(state).yesterday;
// What everything planted right now will sell for when it is harvested once: value × fruits per live crop.
export function fieldValue(state) {
  let total = 0;
  for (const t of state.world.tiles) {
    const c = t.crop; if (!c || c.dead) continue;
    const sp = state.species[c.speciesId]; if (!sp) continue;
    total += sp.value * sp.genome.count * (c.span === TREE_SPAN ? TREE_SPAN * TREE_SPAN : 1);
  }
  return total;
}
// Build 621: what the coops and barns will give tonight, in money, counted beside the field on the HUD. Cillian: the top-left line should add in the coops and barns
export const shedsWorth = state => coopsWorth(state) + barnsWorth(state);
// Plants grow at nightGrowth speed from 20:00 to wakeHour, so a day is worth fewer than 24 growing hours.
// Build 406: game hours until a crop is grown, walked an hour at a time: slower at night, each coming day at its own
// season (and the crop's liking for warmth), today's weather for the rest of today only, the soil as it is now. null when
// it is not growing (too dry) or would take past `cap` hours
export function growHoursLeft(state, t, c, g, extraSpeed = 0, cap = 24 * 120) {
  const C = CONFIG.crop, mf = moistureGrowthFactor(feltMoisture(t, g)); if (!(mf > 0)) return null;
  const today = dayOf(state), kToday = weatherGrowth(state, g, !!t.cover), N = CONFIG.seasons.names.length;
  const kDay = day => { const si = Math.floor((day - 1) / CONFIG.seasons.length) % N, k = CONFIG.seasons.growth[si] * warmthGrowth(g, si); return t.cover ? Math.min(CONFIG.cover.growth, k < 1 ? 1 - (1 - k) * (1 - CONFIG.cover.keep) : k) : k; };
  let left = 100 - (c.growth || 0), h = 0;
  for (; left > 0 && h < cap; h++) { const min = state.minutes + h * 60, day = Math.floor(min / 1440) + 1, hr = Math.floor((min % 1440) / 60), night = hr >= 20 || hr < CONFIG.time.wakeHour;
    left -= 100 / g.growHours * mf * (night ? C.nightGrowth : 1) * (1 + extraSpeed) * (day === today ? kToday : kDay(day)); }
  return left > 0 ? null : h;
}
export const effectiveHoursPerDay = () => 24 - (24 - 20 + CONFIG.time.wakeHour) * (1 - CONFIG.crop.nightGrowth);
export const humidityOf = state => state.humidity ?? 45;
// The season (Build 111): which of the four, and the day within it, counted from day 1 (the first day of spring)
export const seasonIndex = state => Math.floor((dayOf(state) - 1) / CONFIG.seasons.length) % CONFIG.seasons.names.length;
export const seasonName = state => CONFIG.seasons.names[seasonIndex(state)];
export const seasonDay = state => (dayOf(state) - 1) % CONFIG.seasons.length + 1;
// Build 169: the land's colours shade from one season to the next a step each night, while you sleep: the old season's
// last two days are a quarter and a half of the way to the next, the new season's first day three quarters, and then it is
// all the new one. { a, b, k }: show season a shaded k of the way to b. The look moves on when you wake (state.lookDay), so
// you never watch it change. The farm's very first days are as they are.
export function seasonLook(state) {
  const L = CONFIG.seasons.length, N = CONFIG.seasons.names.length, day = state.lookDay ?? dayOf(state);
  const cur = Math.floor((day - 1) / L) % N, d = (day - 1) % L + 1;
  if (d >= L - 1) return { a: cur, b: (cur + 1) % N, k: d === L ? 0.5 : 0.25 };
  if (d === 1 && day > L) return { a: (cur + N - 1) % N, b: cur, k: 0.75 };
  return { a: cur, b: cur, k: 0 };
}
export const lookSeason = look => look.k >= 0.5 ? look.b : look.a;   // for things that can only be one season or the other
// ---------- weather (Build 113) ----------
export const WEATHER_EVENTS = ['rain', 'storm', 'heat', 'frost', 'hail'];
const seasonOfDay = day => Math.floor((day - 1) / CONFIG.seasons.length) % CONFIG.seasons.names.length;
// The odds for a given day: its season's chances, each swung by the dice, in steps of 5%
export function forecastFor(day, r) {
  const si = seasonOfDay(day), W = CONFIG.weatherEvents, base = { rain: CONFIG.seasons.rain[si], ...W.chances[si] }, odds = {};
  for (const k of WEATHER_EVENTS) { const b = base[k] || 0; odds[k] = b ? Math.min(W.maxOdds, Math.round(b * r.range(W.swing[0], W.swing[1]) * 20) / 20) : 0; }
  return { day, odds };
}
const WEATHER_WORD = { rain: 'rain', storm: 'a storm', heat: 'a heatwave', frost: 'frost', hail: 'hail' };
// What the forecast says: the likely things, most likely first. Rain is snow in winter.
export function forecastWords(fc) {
  if (!fc) return [];
  const winter = seasonOfDay(fc.day) === 3;
  const out = Object.entries(fc.odds).filter(([, p]) => p >= 0.1).sort((a, b) => b[1] - a[1]).map(([k, p]) => ({ k, p, word: k === 'rain' && winter ? 'snow' : WEATHER_WORD[k] }));
  const c = Math.round(closedOdds(fc) * 20) / 20; if (c >= 0.05) out.push({ k: 'closed', p: c, word: 'the road closing' });   // Build 168
  return out;
}
// Build 168: the chance the road to the market closes that day (a gale, a blizzard, sheet ice)
export function closedOdds(fc) {
  if (!fc) return 0; const o = fc.odds, C = CONFIG.weatherEvents.closed, winter = seasonOfDay(fc.day) === 3;
  const snow = winter ? (1 - (o.storm || 0)) * (o.rain || 0) : 0;
  return 1 - (1 - (o.storm || 0) * C.storm) * (1 - snow * C.snow) * (1 - (o.frost || 0) * C.frost);
}
export const CLOSED_WORDS = { gale: 'A gale: trees are down across the road, and nobody gets to the market today.', blizzard: 'A blizzard: the road to the market is buried in snow today.', ice: 'A hard frost: the road to the market is sheet ice today.' };
export const roadClosed = state => { const wx = weatherToday(state); return wx?.closed || null; };
export const forecastLine = fc => { const w = forecastWords(fc); return w.length ? `Tomorrow: ${w.map(e => `${Math.round(e.p * 100)}% ${e.word}`).join(', ')}.` : 'Tomorrow looks fair.'; };
export const weatherToday = state => state.weather && state.weather.day === dayOf(state) ? state.weather : null;
// Build 344: how fast a crop grows for the season and the day's weather, 1 in fine weather (more in spring, or in summer
// for a warmth lover). Cold and bad weather slow it, frost and snow less for a hardy one; a cover gives most of it back.
export function weatherGrowth(state, g, covered = false) {
  const season = seasonIndex(state), wx = weatherToday(state), S = CONFIG.weatherEvents.slow, hardy = g?.traits?.frostHardy ? 1 : (g?.hardiness || 0) * 0.5;
  let k = CONFIG.seasons.growth[season] * warmthGrowth(g, season);
  if (wx) { if (wx.frost) k *= 1 - (1 - S.frost) * (1 - hardy); if (wx.snow) k *= 1 - (1 - (wx.closed === 'blizzard' ? S.blizzard : S.snow)) * (1 - hardy); if (wx.storm) k *= S.storm; if (wx.hail) k *= S.hail; }
  return covered ? Math.min(CONFIG.cover.growth, k < 1 ? 1 - (1 - k) * (1 - CONFIG.cover.keep) : k) : k;   // Build 390: never past `cover.growth` under one
}
// Build 391: the cover rail, a sensor, not a forecast. On powered line, with bed covers loaded, it lays one over each bed in
// its reach while the weather is on it (frost, hail, a storm; cold or snow, where a cover helps the crop grow) and rolls it
// back in once it has passed. The night's weather is rolled at bedtime, and the rail covers up before it strikes.
// Covers it finds on its beds become its own.
export const railBeds = (state, x, y) => { const r = CONFIG.power.coverrail.radius, out = []; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const b = tileAt(state.world, x + dx, y + dy); if (b?.tilled && !b.obj) out.push(b); } return out; };
export function railWants(state, t) { const g = t.crop && !t.crop.dead ? state.species[t.crop.speciesId]?.genome : null, wx = weatherToday(state); return !!(wx && (wx.hail || wx.storm || (wx.frost && !g?.traits?.frostHardy))) || weatherGrowth(state, g, true) > weatherGrowth(state, g, false); }
const RAIL_AT = new WeakMap();
export function coverRailPass(state) {
  for (const { x, y, t } of machineTiles(state, 'coverrail')) {
    const o = t.obj; if (o.off || !machinePowered(state, x, y)) continue;
    for (const b of railBeds(state, x, y)) { const want = railWants(state, b); if (want && !b.cover && o.covers > 0) { b.cover = true; o.covers--; } else if (!want && b.cover) { b.cover = false; o.covers = (o.covers || 0) + 1; } }
  }
}
export function loadRail(state, slotIndex, x, y) {
  const t = tileAt(state.world, x, y), o = t?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'coverrail' || it?.kind !== 'cover') return fail('');
  const room = CONFIG.power.coverrail.holds - (o.covers || 0), n = Math.min(room, it.qty); if (n <= 0) return fail(`It holds ${CONFIG.power.coverrail.holds} covers`);
  removeFromSlot(state.inventory, slotIndex, n); o.covers = (o.covers || 0) + n; coverRailPass(state); return { ok: true, msg: '', float: `${n} cover${n === 1 ? '' : 's'} in` };
}
// The night's weather on the crops. Covered beds and dead crops are spared. Returns what happened, for the morning.
function weatherDamage(state, wx, r) {
  const E = CONFIG.weatherEvents, out = { frost: 0, hardy: 0, hail: 0, storm: 0, died: 0 };
  for (const t of state.world.tiles) {
    const c = t.crop; if (!c || c.dead || t.cover) continue;
    const g = state.species[c.speciesId]?.genome; if (!g) continue;
    const hurt = n => { c.health = Math.max(0, c.health - n); if (c.health <= 0) { c.dead = true; out.died++; } };
    if (wx.frost) {
      if (g.traits?.frostHardy) out.hardy++;
      else { const k = 1 - Math.min(0.9, g.hardiness || 0); hurt(E.frost.health * k * (c.growth < 15 ? E.frost.seedling : 1)); if (!c.dead && c.growth < 100) c.growth = Math.max(0, c.growth - E.frost.growth * k); if (!c.dead && r.chance(E.frost.nip * k)) { c.bruised = (c.bruised || 0) + 1; out.nipped = (out.nipped || 0) + 1; } out.frost++; }   // Build 187: and it may nip it for good: a star off at harvest, or one of the yield (healing doesn't mend it)
    }
    if (wx.hail && !c.dead && r.chance(E.hail.share)) { hurt(E.hail.health); if (!c.dead) c.bruised = (c.bruised || 0) + 1; out.hail++; }
    if (wx.storm && !c.dead && r.chance(E.storm.share)) { hurt(E.storm.health); out.storm++; }
  }
  return out;
}
export const evaporationFactor = state => Math.max(0.1, CONFIG.weather.evapBase - humidityOf(state) / 100 * CONFIG.weather.evapSpan);
export const humidityWord = h => h >= 85 ? 'rainy' : h >= 65 ? 'humid' : h >= 40 ? 'mild' : 'dry';
export const hoeLevel = state => state.hoe?.level || 0;
export const hoeSeconds = state => CONFIG.hoe.seconds[Math.min(hoeLevel(state), CONFIG.hoe.seconds.length - 1)];
export const dropSeconds = state => CONFIG.hands.dropSeconds[Math.min(state.hands?.level || 0, CONFIG.hands.dropSeconds.length - 1)];
export const hoeEnergy = state => CONFIG.hoe.energy[Math.min(hoeLevel(state), CONFIG.hoe.energy.length - 1)];
// Low energy drags: you walk slower and every action takes longer. Full pockets drag too.
export const isTired = state => state.energy < CONFIG.needs.tiredBelow;
// Build 212: how many pockets you have: five, more with a basket. fitPockets grows or trims them to that (extra to the chest)
export const pocketSlots = state => CONFIG.inventory.slots + (CONFIG.basket.slots[Math.min(CONFIG.basket.slots.length - 1, state.inventory.basket || 0)] || 0);
export function fitPockets(state, inv = state.inventory) {
  const n = pocketSlots({ inventory: inv }), sl = inv.slots;
  while (sl.length < n) sl.push(null);
  if (sl.length > n) { const extra = sl.splice(n); for (const it of extra) if (it) { const left = addItem(state.chest, it); if (left) (state.drops || (state.drops = [])).push({ x: BUILDINGS.chest.x + 0.5, y: BUILDINGS.chest.y + 1.4, item: { ...it, qty: left }, by: '', name: '' }); } }   /* Build 742: a full chest: on the ground by it, never lost */
}
export const carriedCount = state => state.inventory.slots.reduce((n, it) => n + (it && it.kind !== 'tool' ? it.qty : 0), 0);
export const isHeavy = state => carriedCount(state) >= CONFIG.player.heavyAt;
// Build 751: the road's pace on foot with a load: heavy pockets, something in your arms, the barrow; never under 0.6 (a horse is its own pace)
export const roadMinutes = state => state.riding ? Math.round(CONFIG.horses.rideMinutes / (state.hcart?.held ? CONFIG.hcart.speed : 1)) : CONFIG.market.travelMinutes / roadPace(state);   // Build 805: the road in minutes, as you go
export const roadPace = state => state.riding ? 1 : Math.max(0.6, (isHeavy(state) ? CONFIG.player.heavySpeed : 1) * carryFactor(state) * (state.barrow?.held ? CONFIG.barrow.speed : 1));
export const walkFactor = state => { const N = CONFIG.needs; const weak = (state.hunger ?? 100) < N.weakBelow || (state.thirst ?? 100) < N.weakBelow; return (weak ? N.weakSpeed : 1) * (isTired(state) ? N.tiredSpeed : 1) * (isHeavy(state) ? CONFIG.player.heavySpeed : 1) * walkMul(state); };
export const actionFactor = state => (isTired(state) ? CONFIG.needs.tiredActionSlow : 1) * ((state.thirst ?? 100) < CONFIG.needs.weakBelow ? CONFIG.needs.thirstySlow : 1) * actMul(state);   // Build 371: thirsty, slower hands too
// Older saves: the chest tile, and five pockets instead of a hidden 27-slot bag (the overflow goes into the chest).
// Build 237: unlocks. Bought ones are flags; earned ones open at a lifetime of sales (and stay open: lifetime only grows)
export const stallOpen = state => !!state.unlocks?.stall;
export const cellarOpen = state => !!state.unlocks?.cellar || (state.lifetime || 0) >= CONFIG.unlocks.cellar;
export const exchangeOpen = state => !!state.unlocks?.exchange || (state.lifetime || 0) >= CONFIG.unlocks.exchange;
export const lockWords = (what, need, state) => `${what} opens to farms that have sold ${formatMoney(need)} in their life. Yours: ${formatMoney(state.lifetime || 0)}.`;
// Build 759 (Cillian: no contract board at all): an old farm's contracts are wound up in its favour. The board's price comes
// back; one under way pays its bonus on what was delivered, with no forfeit; a pallet's crops go to the chest (past its room,
// sold at full price); the pallet, wherever it is, goes; a filter set to send "for a contract" forgets that.
function dropContracts(state) {
  const C = state.contracts, r2 = v => Math.round(v * 100) / 100; let back = 0;
  if (state.unlocks?.contracts) back += CONFIG.oldBoard; if (state.unlocks) delete state.unlocks.contracts;
  if (state.orders?.some(o => o.id === 'contracts')) { back += state.orders.filter(o => o.id === 'contracts').reduce((n, o) => n + (o.price || CONFIG.oldBoard), 0); state.orders = state.orders.filter(o => o.id !== 'contracts'); }
  if (state.parcels?.some(o => o.id === 'contracts')) { back += state.parcels.filter(o => o.id === 'contracts').length * CONFIG.oldBoard; state.parcels = state.parcels.filter(o => o.id !== 'contracts'); }
  for (const c of C?.active || []) back += (c.paid || 0) * (c.bonus ?? 0.2);
  const home = items => { for (const it of items || []) { if (!(it?.qty > 0) || !state.species?.[it.species]) continue; const one = { kind: it.product ? 'product' : 'crop', species: it.species, q: it.q || 0, ...(it.product ? { product: it.product } : {}) }, left = addItem(state.chest, { ...one, qty: it.qty }); if (left) back += salePrice(state, one) * left; } };
  const T = state.world?.tiles || [];
  for (const t of T) { if (t.obj?.kind === 'pallet') { home(t.obj.items); t.obj = null; state.beltRev = (state.beltRev || 0) + 1; }
    for (const o of [t.obj, ...(t.stack || [])]) if (o?.ways) for (const w of Object.values(o.ways)) if (w?.types?.includes('contract')) w.types = w.types.filter(k => k !== 'contract'); }
  if (state.carriedThing?.kind === 'pallet') { home(state.carriedThing.items); state.carriedThing = null; if (state.carrying === 'thing') state.carrying = null; }
  for (const inv of [state.inventory, state.chest, state.barrow?.slots, state.hcart?.slots, ...T.map(t => t.obj)]) if (Array.isArray(inv?.slots)) inv.slots.forEach((it, i) => { if (it?.kind === 'pallet') inv.slots[i] = null; });
  if (state.market?.farms) delete state.market.farms.jobs;
  delete state.contracts; if (back) state.money = r2((state.money || 0) + back); return r2(back);
}
export function migrate(state) {
  if ((state.build || 0) < 666) { const f = state.forklift; if (f?.thing?.kind === 'horses') { const bs = f.thing.bs || []; f.thing = null; for (const h of bs) { const st = stableTiles(state).find(q => q.t.obj.horses.length < CONFIG.horses.perStable) || stableTiles(state)[0]; if (st) st.t.obj.horses.push(h); } } }   /* Build 666: horses no longer ride the forks: any on them go back into a stable */
  if ((state.build || 0) < 661) for (const sp of Object.values(state.species || {})) if (sp.genome && sp.name === 'Hops' && !sp.parents?.length) sp.genome.brew = 1;   /* Build 661: wild hops carry the brewing trait */
  if ((state.build || 0) < 657) { const fix = slots => { if (!Array.isArray(slots)) return; slots.forEach((it, i) => { if (caskFull(it) && it.kind === 'cask') slots[i] = caskOff(state, it); }); };   /* Build 657: a cask in a pocket or chest was bottled as it stood, casks being carried things now */
    fix(state.inventory?.slots); fix(state.chest?.slots); for (const { t } of objTiles(state, 'chest')) fix(t.obj?.slots); }
  if ((state.build || 0) < 708 && state.barrow?.at === 'market' && !state.barrow.held && !state.barrow.by) {   // Build 708: a barrow stranded at the market before doors handed it back (Cillian: it kept vanishing) comes home once, or, if you are there now, comes with you when you go
    const B = state.barrow; if (state.market?.at) B.doorDrop = true; else { delete B.at; B.x = Math.round(state.player?.x ?? 31) + 1; B.y = Math.round(state.player?.y ?? 28); B.dx = null; }
  }
  if ((state.build || 0) < 636 && !state.market?.at) {   // Build 636: a barrow or forklift left at the market while you are home comes home, with what is in it (Cillian's birds, cut at the butcher's, were in the barrow there)
    const B = state.barrow, F = state.forklift, px = Math.round(state.player?.x ?? 31), py = Math.round(state.player?.y ?? 28);
    if (B?.at === 'market') { delete B.at; B.held = false; B.by = null; B.x = px + 1; B.y = py; B.dx = null; }
    if (F?.at === 'market') { delete F.at; F.mounted = false; F.by = null; F.x = px - 2; F.y = py; }
  }
  if ((state.build || 0) < 619 && state.world?.tiles) {   // Build 619: a barn's or stable's part left on the forks comes off, the building made whole; parts left behind a building lifted whole are cleared
    const f = state.forklift, w = state.world, o = f?.thing;
    if (o && !FORK_LIFTS.has(o.kind) && o.kind !== 'cattle' && o.kind !== 'horses') { f.thing = null; if (o.ax != null) { const a = tileAt(w, o.ax, o.ay)?.obj; if (a?.kind === 'barn') setBarnParts(state, o.ax, o.ay); if (a?.kind === 'stable') setStableParts(state, o.ax, o.ay); } }
    for (const t of w.tiles) { const q = t.obj; if ((isBarnPart(q) || isStablePart(q)) && tileAt(w, q.ax, q.ay)?.obj?.kind !== (isBarnPart(q) ? 'barn' : 'stable')) t.obj = null; }
  }
  mendParts(state);   /* 794: on every load, so none can stay */
  mendPictures(state);   // Build 795
  if (!state.south613 && state.world?.tiles && state.world.tiles.length === state.world.w * state.world.h && state.world.h >= 48 && (state.world.h === 48 || state.world.tiles[48 * state.world.w].tilled === undefined)) {   // Build 613: two rows of plots south of the farm: 8 rows of ground put in above the cave's and the store's rows (an old farm ends at row 48: nothing, or rock, below it), which slide down with whoever stands in them
    const w = state.world, OLD = 48, add = CONFIG.world.h - OLD; state.south613 = true; if (add > 0) { const r = makeRng(613), rows = []; for (let k = 0; k < add * w.w; k++) rows.push({ t: 'grass', tilled: false, wetUntil: 0, crop: null, obj: null, fert: null, v: r.int(0, 2), jx: r.int(-3, 3), jy: r.int(-2, 2) }); w.tiles.splice(OLD * w.w, 0, ...rows); w.h += add; if ((state.player?.y ?? 0) >= OLD) state.player.y += add; state.beltRev = (state.beltRev || 0) + 1; state.lineRev = (state.lineRev || 0) + 1; }
  }
  if ((state.build || 0) < 445) { const P = CONFIG.butcher.bands[CONFIG.butcher.bands.length - 1].meals, seen = new Set(), walk = v => { if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v); if (Array.isArray(v)) { v.forEach(walk); return; } if (v.kind === 'coop' && Array.isArray(v.hens)) v.hens.forEach(b => { if ((b.meals || 0) > P && b.past == null) b.past = b.meals - P; }); if (v.kind === 'bcrate' && Array.isArray(v.birds)) v.birds.forEach(b => { if ((b.meals || 0) > P && b.past == null) b.past = b.meals - P; }); for (const k in v) if (v[k] && typeof v[k] === 'object') walk(v[k]); };   // Build 445: a bird past plump from before climbs only on the meals it eats from now (Build 444 counted them all)
    walk(state.world?.tiles); walk(state.inventory); walk(state.barrow); (state.carriedBirds?.birds || []).forEach(b => { if ((b.meals || 0) > P && b.past == null) b.past = b.meals - P; }); }
  if ((state.build || 0) < 440 && state.cave?.open) for (let k = 0; k < (state.cave.rooms || 0); k++) openJoin(state, k);   // Build 440: the pillars between rooms cut away
  if ((state.build || 0) < 790 && !state.forum) state.forum = { marks: [], from: Math.floor((state.minutes || 0) / 1440) + 1 };   // Build 790: henforum starts talking the day you come back
  if ((state.build || 0) < 463) for (const sp of Object.values(state.species || {})) { const g = sp.genome; if (g && (g.spice || 0) >= 0.5 && !(g.corm >= 0.5)) { g.corm = 1; const f = makeSpecies(g); sp.rarity = f.rarity; sp.tier = f.tier; sp.value = f.value; sp.seedPrice = f.seedPrice; } }   // Build 463: saffron (and its spiced children) grows from a corm now, and sells for more
  if ((state.build || 0) < 474) { const F = state.forklift; if (F?.thing?.kind === 'cattle' && F.thing.b && !F.thing.bs) { F.thing.bs = [F.thing.b]; delete F.thing.b; } if (state.world?.tiles) for (const { t } of barnTiles(state)) for (const b of t.obj.herd || []) delete b.butcher; }   // Build 474: cattle on the forks as a list; the lorry is gone, a beast marked for it stays
  if ((state.build || 0) < 467 && state.world?.tiles) for (const { x, y, t } of barnTiles(state)) if (!t.obj.big) { growBarn(state, x, y); state.beltRev = (state.beltRev || 0) + 1; }   // Build 467: barns grow to four tiles where there is grass for it
  if ((state.build || 0) < 440) { const H = {}; for (const g of Object.values(WILD_BASES)) if (g.habit) H[makeSpecies(g).id] = g.habit; for (const sp of Object.values(state.species || {})) if (H[sp.id] && !(sp.genome?.habit > 0)) sp.genome.habit = H[sp.id]; }   // Build 440: the wild barley, oats, rice and spinach a farm already has get their look
  if ((state.build || 0) < 427 && (state.lifetime || 0) >= CONFIG.kitchen.oldGate) state.kitchenEarly = true;   // Build 427: the kitchen opens at $30K now; a farm it had already shown itself to keeps it
  if (state.shop?.open) retireBins(state);   // Build 426: no bulk bins with the online shop
  if (state.forklift) delete state.forklift.by; if (state.barrow) delete state.barrow.by; { const H = state.hcart; if (H) { delete H.by; delete H.busy; delete H.going; if (H.held && !state.riding) H.held = false; } }   /* 805 */
  for (const v of [state.barrow, state.forklift]) if (v) delete v.going;   // Build 787: a farm saved on the road opens where it set off, so nothing is on the road (Cillian: the barrow was never seen again)
    // Build 287: a co-op friend's turn on the wheels ends with the game they were in
  { let back = 0, cans = 0;   // Build 383: the fuel tank is gone: each one bought back, its fuel poured into cans in the porch chest
    const isTank = it => it?.kind === 'fueltank';
    for (const t of state.world.tiles) if (t.obj?.kind === 'fueltank') { back += CONFIG.power.fueltank.price; cans += Math.floor(t.obj.fuel || 0); t.obj = null; }
    for (const inv of [state.inventory, state.chest]) for (const [i, it] of (inv?.slots || []).entries()) if (isTank(it)) { back += CONFIG.power.fueltank.price * (it.qty || 1); inv.slots[i] = null; }
    for (const k of ['orders', 'parcels']) if (state[k]?.some(o => o.id === 'fueltank')) { back += CONFIG.power.fueltank.price * state[k].filter(o => o.id === 'fueltank').length; state[k] = state[k].filter(o => o.id !== 'fueltank'); }
    if (cans) { const left = addItem(state.chest, { kind: 'fuel', qty: cans }); back += (left || 0) * CONFIG.fuel.price; }
    if (back) { state.money = Math.round(((state.money || 0) + back) * 100) / 100; state.lineRev = (state.lineRev || 0) + 1; state.notice = (`The fuel tanks are gone: ${formatMoney(back)} back${cans ? `, and their ${cans} cans of fuel in the porch chest` : ''}.`); } }   // Build 383: said once, on the farm
  if ((state.crateSize || 0) >= 2) {   // Build 384: bulk bins are the freight run's now: a farm that had them gets big crates and the difference back; what a crate can't hold goes to the porch chest
    const back = CONFIG.truck.crates[2].price; state.crateSize = 1; state.money = Math.round(((state.money || 0) + back) * 100) / 100; let moved = 0;
    for (const t of state.world.tiles) { const o = t.obj; if (o?.kind !== 'dcrate' || o.bin || foodCrate(o)) continue; let over = dcrateCount(o) - CONFIG.truck.crates[1].holds; for (let i = (o.items || []).length - 1; i >= 0 && over > 0; i--) { const it = o.items[i], take = Math.min(over, it.qty); it.qty -= take; over -= take; moved += take; addItem(state.chest, pileItem({ ...it, qty: take })); if (!it.qty) o.items.splice(i, 1); } }
    state.notice = (state.notice ? state.notice + ' ' : '') + `Bulk bins now belong to the freight run: your crates are big crates again and ${formatMoney(back)} is back${moved ? `; ${moved} crops that no longer fit are in the porch chest` : ''}.`; }
  for (const k of ['orders', 'parcels']) if (state[k]?.some(o => o.id === 'crates2')) { state.money = Math.round(((state.money || 0) + CONFIG.truck.crates[2].price) * 100) / 100; state[k] = state[k].filter(o => o.id !== 'crates2'); }
  if (!state.legacy385) { state.legacy385 = true;   // Build 385: the generation step came down (3.5 → 2.5): each crop bred before keeps its rarity, and its children inherit it; and a harvest of more is worth more, so every crop is priced again
    for (const sp of Object.values(state.species || {})) { const g = sp.genome; if (!g) continue; const gen = g.gen || 0, lg = genRarity(gen, CONFIG.genetics.generationRarityWas) - genRarity(gen); if (lg > 0.001) g.legacy = Math.round(lg * 100) / 100; const f = makeSpecies(g, { name: sp.name }); sp.rarity = f.rarity; sp.tier = f.tier; sp.value = f.value; sp.seedPrice = f.seedPrice; } }
  if (!state.legacy743) { state.legacy743 = true; const G = CONFIG.genetics;   /* Build 743: the bend came in to generation 6: each crop bred before keeps its price (the difference rides as legacy, and down to its children), so nothing drops at once */
    for (const sp of Object.values(state.species || {})) { const g = sp.genome; if (!g) continue; const gen = g.gen || 0, lg = genRarity(gen, G.generationRarity, G.softFromWas, G.softSpanWas) - genRarity(gen); if (lg > 0.001) { g.legacy = Math.round(((g.legacy || 0) + lg) * 100) / 100; const f = makeSpecies(g, { name: sp.name }); sp.rarity = f.rarity; sp.tier = f.tier; sp.value = f.value; sp.seedPrice = f.seedPrice; } } }
  delete state.company;   // Build 387: how many farmers there are is the co-op's to say, while it runs
  if (state.truck4) delete state.truck4.at;   // Build 374: a drive the tab closed on ends with it: the vehicle is home (Build 376: from the station too, with its load)
  for (const list of [state.orders, state.parcels]) for (const o of list || []) { if (o.id === 'truck21' || o.id === 'truck22') o.id = 'fleet2-' + o.id[6]; else if (o.id === 'truck2' && (state.truck?.level || 0) >= 2) o.id = 'fleet2-0'; }   // Build 276: the second truck's orders had ids of their own (truck2 was also the large truck's)
  { let had = false;   // Build 275: dispatch crates became delivery crates, where they stood, food and all; the van came with its stop
    for (const t of state.world.tiles) if (t.obj?.kind === 'dispatch') { t.obj = { kind: 'dcrate', items: t.obj.items || [] }; had = true; }
    for (const inv of [state.inventory, state.chest]) if (inv?.slots) inv.slots.forEach((it, i) => { if (it?.kind === 'dispatch') { inv.slots[i] = null; had = true; } });
    if ((state.kitchen?.on || had) && !state.van) { state.van = { level: 0, bed: [] }; state.beltRev = (state.beltRev || 0) + 1; } }
  { for (const t of state.world.tiles) if (t.obj?.kind === 'vanstop') t.obj = null;   // Build 277: the van stop is gone: the van parks in a yard of its own by the track
    for (const inv of [state.inventory, state.chest]) if (inv?.slots) inv.slots.forEach((it, i) => { if (it?.kind === 'vanstop') inv.slots[i] = null; });
    if (state.carriedThing?.kind === 'vanstop') { state.carriedThing = null; state.carrying = null; }
    if (state.van && !state.world.vanyard) parkVan(state); }
  if ((state.build || 0) < 252) stampOld(state);   // Build 252
  if ((state.build || 0) < 258 && state.kitchen?.on) state.kitchen.all = true;   // Build 258: a kitchen from before the ladder keeps everything
  // Build 301: the ladder was raised; what a kitchen had open under the old numbers stays open
  // Build 306: patience (Builds 304–305, nights under the glass) is gone: a cross still under the glass comes up tonight as
  // a one-night cross, and the extra nights paid for go back to the purse
  // Build 308: a Power Station's other tiles were 'stationpart'; every four-tile build now shares 'bigpart'
  if ((state.build || 0) < 308) for (const t of state.world?.tiles || []) if (t.obj?.kind === 'stationpart') t.obj.kind = 'bigpart';
  if ((state.build || 0) < 306 && state.breeder) { const b = state.breeder; delete b.nights;
    for (const run of [b.running, b.queue]) if (run) { const A = state.species[run.a], B = state.species[run.b]; if (run.nights > 1 && A && B) state.money += breedCost(state, A, B) * (run.nights - 1); delete run.nights; delete run.left; } }
  if ((state.build || 0) < 301 && state.kitchen?.on && !state.kitchen.all) { const K0 = state.kitchen, sold = K0.sold || {}, OLD = { jamline: ['jam', 48], bakery: ['jam', 300], breadline: ['bread', 48], soup: ['bread', 300], soupline: ['soup', 48], pie: ['soup', 300], pieline: ['pie', 48] }, FEE = ['bakery', 'soup', 'pie'];
    K0.rungs = { ...(K0.rungs || {}) }; for (const [id, [t, n]] of Object.entries(OLD)) if ((sold[t] || 0) >= n && (!FEE.includes(id) || K0.rungs[id])) K0.rungs[id] = true; }
  M.ensureMarket(state);
  if (!state.unlocks) state.unlocks = { stall: true, cellar: true, exchange: true };   // Build 237: a farm from before keeps everything it had
  dropContracts(state);   // Build 759
  ensureArt(state);   // Build 760
  if (state.art?.own?.length) state.unlocks.pawn = true;   // Build 773: whoever has dealt already keeps the shop
  state.unlocks.stall = true;   // Build 320: the stall licence is free from the start, on every farm
  for (const { t } of objTiles(state, 'coop')) for (const b of t.obj.hens) { if (b.born == null) b.born = Math.floor((state.minutes || 0) / 1440) - CONFIG.hens.boughtAge; if (b.meals == null) b.meals = CONFIG.butcher.bands[1].meals; if (b.lay == null) b.lay = CONFIG.hens.lay.old; }   // Build 332: hens from before have an age (Build 333: and are grown)
  for (const sp of Object.values(state.species || {})) if ((sp.genome?.gen || 0) > CONFIG.genetics.softFrom) { const f = makeSpecies(sp.genome, { name: sp.name }); sp.rarity = f.rarity; sp.tier = f.tier; sp.value = f.value; sp.seedPrice = f.seedPrice; }   // Build 334: crops bred past the soft cap priced by it
  catchUpGoals(state);   // Build 323: a farm under way passes the goals it has already met
  { const st = state.stats || (state.stats = {});   // Build 202: the stats panel. The stall's takings never reached the lifetime total: they go in now
    if (!st.income) { const stall = state.market?.lifetime?.money || 0; st.income = { truck: state.lifetime || 0, stall }; st.since = CONFIG.build; state.lifetime = Math.round(((state.lifetime || 0) + stall) * 100) / 100; }
    st.crops = st.crops || {}; st.played = st.played || 0; st.walked = st.walked || 0; st.drove = st.drove || 0; }
  if (!state.guide) state.guide = { hidden: (state.stats?.harvests || 0) > 0 && (state.stats?.days || 1) > 2, small: false };   // Build 166: a farm that's under way doesn't need the beginner's notebook
  if (!state.forecast) state.forecast = forecastFor(dayOf(state) + 1, makeRng((state.seed || 1) ^ dayOf(state)));   // Build 113: a farm from before the forecast gets one for tomorrow
  { // the sign to the market stands where the track leaves (Builds 109–119 had moved it to the bay's corner: it goes back)
    const rs = tileAt(state.world, BUILDINGS.roadsign.x, BUILDINGS.roadsign.y), moved = tileAt(state.world, 41, 30);
    if (rs && rs.t === 'grass' && !rs.obj && !rs.belt && !rs.crop) { rs.t = 'roadsign'; rs.tilled = false; }
    if (rs?.t === 'roadsign' && moved?.t === 'roadsign') moved.t = 'grass';
  }
  if (state.truck) state.world.bay = true;   // Build 120: a farm with a truck has its bay cleared
  if (state.market?.at && !state.market.layout127 && state.market.room !== 'cellar') { state.player.x = 11; state.player.y = 11.5; state.player.sit = null; state.market.npcs = []; }   // the square was rebuilt (Builds 120, 127): stand by the gate
  // Build 152: wherever a save puts you, stand somewhere you can: the cellar's stairs foot, or the square's gate
  if (state.market && !state.market.vault220) { if (state.market.at && state.market.room === 'vault') state.player.x += 5; state.market.vault220 = true; }   // Build 220: the Vault grew five tiles on the left; someone standing in it moves with it
  if (state.market?.at) { const p = state.player, room = state.market.room === 'cellar';
    const ok = (f, x, y) => [[-0.32, -0.12], [0.32, -0.12], [-0.32, 0.1], [0.32, 0.1]].every(([dx, dy]) => f(x + dx, y + dy));
    if (room && !ok(CZ.cellarWalkable, p.x, p.y)) { p.x = CZ.CELLAR.foot.x; p.y = CZ.CELLAR.foot.y; p.sit = null; }
    else if (state.market.room === 'hall') { if (!ok(HL.hallWalkable, p.x, p.y)) { p.x = HL.HALL.foot.x; p.y = HL.HALL.foot.y; p.sit = null; } }   // Build 222
    else if (state.market.room === 'butcher') { if (!ok(BU.butcherWalkable, p.x, p.y)) { p.x = BU.BUTCHER.foot.x; p.y = BU.BUTCHER.foot.y; p.sit = null; } }   // Build 333
    else if (state.market.room === 'fish') { if (!ok(FM.fishMarketWalkable, p.x, p.y)) { p.x = FM.FISHMKT.foot.x; p.y = FM.FISHMKT.foot.y; p.sit = null; } }   // Build 729
    else if (state.market.room === 'vault') { if (!ok(CZ.vaultWalkable, p.x, p.y)) { p.x = CZ.VAULT.foot.x; p.y = CZ.VAULT.foot.y; p.sit = null; } }   // Build 203
    else if (!room && !ok(M.walkable, p.x, p.y)) { p.x = M.MARKET.start.x; p.y = M.MARKET.start.y; p.sit = null; } }
  if (state.market) state.market.layout127 = true;
  if (state.market?.cellar) { CZ.auctionSettle(state); if (state.market.cellar.crash?.phase === 'run') CZ.crashEnd(state); }   // Build 224: the Auction is gone (one left going is settled); a Crash round cut off by a reload ends: an auto cash-out it reached is paid
  // Builds 73 to 76 put the bay on your land west of the track: give those tiles back (the board, the stack corner, the truck's spot)
  for (const [x, y, kinds] of [[31, 24, ['board']], [30, 25, ['cstack']], [32, 25, ['truck']], [33, 25, ['truck']], [32, 26, ['truck']], [33, 26, ['truck']], [37, 29, ['truck']], [38, 29, ['truck']], [37, 30, ['truck']], [38, 30, ['truck']], [34, 29, ['board']]]) { const t = tileAt(state.world, x, y); if (t && kinds.includes(t.t)) t.t = 'grass'; }
  { const bd = tileAt(state.world, BUILDINGS.board.x, BUILDINGS.board.y); if (bd && bd.t === 'board' && !state.truck) bd.t = 'grass'; }
  state.bay = { level: 2 };
  state.inventory.pocket = true; if (state.inventory.basket === undefined) state.inventory.basket = 0; if (state.inventory.basket > 1) state.inventory.basket = 1;   /* Build 605: one basket; fitPockets below trims the pockets to 8 */   // Build 85: pockets hold few crops; a stack over the cap spills into the chest
  for (const sl of state.inventory.slots) if (sl && sl.qty > stackMax(state.inventory, sl)) { const over = sl.qty - stackMax(state.inventory, sl); sl.qty -= over; addItem(state.chest, { ...sl, qty: over }); }  if (state.truck === true) state.truck = { level: 0, bed: [] };   // Build 76: the truck is a thing with a bed
  for (const sp of Object.values(state.species || {})) if (sp?.name && /\bAubergine\b/.test(sp.name)) sp.name = sp.name.replace(/\bAubergine\b/g, 'Eggplant');   // Build 187: the aubergine is called an eggplant
  if (state.truck) { for (let y = 27; y <= 28; y++) for (let x = 30; x <= 47; x++) { const t = tileAt(state.world, x, y); if (t?.t === 'truck' && !isTruckTile(x, y, state.truck.level)) t.t = 'grass'; }   // Build 186: a big truck parked further left before gives that ground back
    parkTruck(state); for (const { t } of dcrateTiles(state)) { const o = t.obj, extra = foodCrate(o) ? 0 : dcrateCount(o) - crateHolds(state, o); if (extra > 0) { let left = extra; for (let i = o.items.length - 1; i >= 0 && left > 0; i--) { const take = Math.min(left, o.items[i].qty); o.items[i].qty -= take; left -= take; if (!o.items[i].qty) o.items.splice(i, 1); } } } }   // older crates held 36
  for (const inv of [state.inventory, state.chest]) inv.slots.forEach((it, i) => { if (it?.kind === 'dcrate') inv.slots[i] = null; });   // crates are free now (Build 75): bought ones are just gone
  const ct = tileAt(state.world, BUILDINGS.chest.x, BUILDINGS.chest.y);
  if (ct && ct.t === 'grass') { ct.t = 'chest'; ct.tilled = false; ct.crop = null; }
  { const P = CONFIG.basket.prices[0], back = inv => { if (!inv || !(inv.basket > 0)) return 0; inv.basket = 0; return P; }; let refund = back(state.inventory);   /* Build 742: the basket is gone; a bought one is paid back, the pockets back to five */
    for (const own of Object.values(state.coopPlayers || {})) if (back(own?.inventory)) { refund += P; fitPockets(state, own.inventory); }
    const gone = o => o?.id === 'basket'; for (const k of ['orders', 'parcels']) if (state[k]?.some(gone)) { refund += state[k].filter(gone).length * P; state[k] = state[k].filter(o => !gone(o)); }
    if (refund) { state.money = Math.round((state.money + refund) * 100) / 100; state.notice = `The basket is gone: five pockets for everyone. Its ${formatMoney(refund)} is back in the purse, and what was in the extra pockets is in the porch chest`; } }
  fitPockets(state);   // Build 212: a basket's pockets
  renameBred(state);
  if (!state.compost) state.compost = { inputs: [], running: null, ready: null, readyCount: 0 };
  if (!state.water) state.water = { pours: 0 };
  for (const t of state.world?.tiles || []) if (t.obj?.kind === 'cistern' && !t.obj.lit) { t.obj.water = Math.round((t.obj.water || 0) * L_PER_POUR() * 100) / 100; t.obj.lit = 1; }   // Build 411: a tank set before litres: its water in litres
  for (const t of state.world?.tiles || []) if (t.obj?.kind === 'cistern') delete t.obj.pass;   // Build 786: every tank works the same way
  homeCups(state);   // Build 786: the Cups off the stables
  if (!state.pipesGifted && sprinklerTiles(state).length) { addItem(state.chest, { kind: 'pipe', qty: 2 * CONFIG.pipe.packSize }); state.pipesGifted = true; }   // sprinklers set before pipes existed: the plumber left two packs in the chest
  for (const sp of Object.values(state.species)) if (sp.genome && sp.genome.vigor === undefined) sp.genome.vigor = 0;   // the vigour gene arrived in Build 37
  for (const sp of Object.values(state.species)) {   // sugar and skin arrived in Build 67: a known base gets its own, a bred species the middle of its parents'
    const g = sp.genome; if (!g || g.sugar !== undefined) continue;
    const key = sp.base || Object.keys(WILD_NAMES).find(k => WILD_NAMES[k] === sp.name.replace(/^Wild /, '')), base = key && WILD_BASES[key];
    const par = (sp.parents || []).map(id => state.species[id]?.genome).filter(p => p && p.sugar !== undefined);
    g.sugar = base ? base.sugar : par.length ? par.reduce((a, p) => a + p.sugar, 0) / par.length : 0.4;
    g.skin = base ? base.skin : par.length ? par.reduce((a, p) => a + p.skin, 0) / par.length : 0.5;
  }
  { const todo = Object.values(state.species).filter(sp => sp.genome && sp.genome.heat === undefined).sort((a, b) => (a.genome.gen || 0) - (b.genome.gen || 0));   // Build 192: heat: the chilli and its line get theirs, parents first
    for (const sp of todo) { const key = sp.base || Object.keys(WILD_NAMES).find(k => WILD_NAMES[k] === sp.name.replace(/^Wild /, '')) || (sp.genome.family === 'bush' && sp.genome.archetype === 'taper' && !sp.parents ? 'chilli' : null), base = key && WILD_BASES[key];
      const par = (sp.parents || []).map(id => state.species[id]?.genome).filter(p => p && p.heat !== undefined);
      sp.genome.heat = base ? (base.heat || 0) : par.length ? Math.round(par.reduce((a, p) => a + p.heat, 0) / par.length * 100) / 100 : 0; } }
  for (const t of state.world.tiles) if (burnsFuel(t.obj) && t.obj.fuel === undefined) t.obj.fuel = 3;   // fuel became a thing you pour in Build 43
  for (const sp of Object.values(state.species)) { const base = sp.wild && sp.base && WILD_BASES[sp.base]; if (!base) continue; for (const k of ['archetype', 'pattern', 'top', 'leafShape']) if (base[k] !== undefined) sp.genome[k] = base[k]; }
  for (const key of MOVABLE) {   // a station left on the old one-tile walkway now stands in the trees: move it to the nearest clear tile
    const pos = objectPos(state, key), t = pos && tileAt(state.world, pos.x, pos.y);
    if (!t || t.t !== key || isCleared(state.world, pos.x, pos.y)) continue;
    const free = (x, y) => { const u = tileAt(state.world, x, y); return u && u.t === 'grass' && !u.tilled && !u.crop && !u.obj && !u.track && isCleared(state.world, x, y); };
    let to = null;
    for (let r = 1; r <= 12 && !to; r++) for (let dy = -r; dy <= r && !to; dy++) for (let dx = -r; dx <= r && !to; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && free(pos.x + dx, pos.y + dy)) to = { x: pos.x + dx, y: pos.y + dy };
    if (!to) continue;
    t.t = 'grass'; tileAt(state.world, to.x, to.y).t = key; state.objects = state.objects || {}; state.objects[key] = to;
  }
  return state;
}
// Species bred before the parent-blend names (Crimson Radish and friends) take their new name, parents before children.
const ROMAN = [null, null, 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
export function renameBred(state) {
  const bred = Object.values(state.species).filter(sp => sp.parents && !sp.blended).sort((a, b) => (a.genome.gen || 0) - (b.genome.gen || 0) || (a.discoveredDay || 0) - (b.discoveredDay || 0));
  for (const sp of bred) {
    const [A, B] = sp.parents.map(id => state.species[id]); if (!A || !B) { sp.blended = true; continue; }
    let name = blendName(A.name, B.name); if (sp.sterile) name += ' (sterile)';
    const taken = new Set(Object.values(state.species).filter(o => o !== sp).map(o => o.name));
    if (taken.has(name)) { const v = `${variantWord(sp.genome)} ${name}`; name = v; for (let k = 2; taken.has(name); k++) name = `${v} ${ROMAN[k] || k}`; }
    sp.name = name; sp.blended = true;
  }
  return bred.length;
}

// ---------- time ----------
export const dayOf = s => Math.floor(s.minutes / MIN_PER_DAY) + 1;
export const hourOf = s => (s.minutes % MIN_PER_DAY) / 60;
export function clockText(s) {
  const h = Math.floor(hourOf(s)), m = Math.floor(s.minutes % 60);
  return `Day ${dayOf(s)} · ${String(h).padStart(2, '0')}:${String(Math.floor(m / 10) * 10).padStart(2, '0')}`;
}
// minutes since the day started counting from 00:00; pass-out is at passOutHour of the *current waking day*
function passOutMinute(s) {
  const dayStart = (dayOf(s) - 1) * MIN_PER_DAY;
  // if it's before wakeHour we are in the small hours of the night that began the previous day
  const h = hourOf(s);
  const base = h < CONFIG.time.wakeHour ? dayStart - MIN_PER_DAY : dayStart;
  return base + CONFIG.time.passOutHour * 60;
}

// Advance the simulation by real seconds. Returns a list of events (e.g. {type:'sleep'}).
export function advance(state, realSeconds) {
  const events = [];
  let left = realSeconds * gameMinutesPerRealSecond();
  while (left > 0) {
    const step = Math.min(left, 10);                   // tick in ≤10 game-minute slices
    const limit = passOutMinute(state) - state.minutes;
    const dt = Math.min(step, Math.max(0, limit));
    if (dt > 0) { state.minutes += dt; tick(state, dt); left -= dt; }
    if (limit - dt <= 0.0001) { events.push({ type: 'sleep', forced: true, report: sleep(state, { forced: true }) }); left = 0; }
  }
  return events;
}

// The walk to the market and back: an hour of the clock each way, and the farm goes on without you. If the night
// catches you on the road the forced sleep puts you home.
// Build 374: the freight run's drive. Standing by the freight vehicle at its bay, empty-handed, you get in and drive it out
// onto the road; the road itself is the driver's own (src/road.js, in their browser). The drive takes as long as the
// walk to market. For now (the station is the next piece) every drive ends back at the farm.
export const freightVehicle = state => state.truck4?.freight ? state.truck4 : null;
export function canDrive(state) {
  const F = freightVehicle(state); if (!F) return fail('No freight bay'); if (F.at) return fail(F.at === 'haul' ? 'It is with the haulier, at the station yard: back this afternoon' : 'It is out on the road'); if (F.impound) return fail(`Impounded: pay the ${formatMoney(F.impound.bail)} bail first`);
  if (state.carrying) return fail('Put down what you carry first'); if (state.forklift?.mounted) return fail('Get off the forklift first'); if (state.barrow?.held) return fail('Let go of the barrow first');
  { const h = hourOf(state); if (h >= 1 && h < 6) return fail('Too late to set out: after one in the morning'); }   /* 683 */
  const T = truckSpotOf(state, 3), p = state.player, d = Math.hypot(p.x - Math.min(Math.max(p.x, T.x), T.x + T.w), p.y - Math.min(Math.max(p.y, T.y), T.y + T.h)); if (d > CONFIG.player.reach + 0.6) return fail('Too far: walk up to it');
  return { ok: true, msg: '' };
}
export function startDrive(state) { const c = canDrive(state); if (!c.ok) return c; const F = freightVehicle(state); F.at = 'road'; return { ok: true, msg: '', level: F.level || 0, load: (F.bed || []).length, slots: truckSlots(state, 3), trainDue: trainDueNow(state) }; }
// 683: a train is due at the level crossing in the hour before the goods train comes and the hour it leaves, on a train day
export function trainDueNow(state) { const h = Math.floor(hourOf(state)), TC = CONFIG.freight.train; return isTrainDay(dayOf(state), trainEvery(state)) && (h === TC.arrive - 1 || h === TC.depart); }
// Build 375: pulled over. Bail is a share of the load's worth by what was done (see CONFIG.freight.bail); the vehicle and
// its load are impounded until it is paid; the drive's hour and the hours in the cell pass
export function bailRate(result = {}) {
  const B = CONFIG.freight.bail; if (result.crime === 'speed') return Math.min(B.speed.cap, B.speed.base + B.speed.perKmh * Math.max(0, result.over || 0));
  return B.rate[result.crime] ?? B.mid;
}
export function freightLoadValue(state) { const F = freightVehicle(state); return F ? priceCrate(state, (F.bed || []).flatMap(c => c.items || [])).total : 0; }
export function bailFor(state, result = {}) { const B = CONFIG.freight.bail, r = bailRate(result) * (result.fled ? 2 : 1);   /* 680: not stopping doubles it */ return Math.round(Math.max(B.min * r / B.mid, freightLoadValue(state) * r)); }
export function arrestDrive(state, result = {}, together = false) {   // Build 381: together (co-op): the clock ran for everyone on the way, and runs on
  const F = freightVehicle(state), bail = bailFor(state, result), minutes = together ? 0 : CONFIG.market.travelMinutes + CONFIG.freight.bail.cellHours * 60;
  if (F) { delete F.at; F.impound = { bail, why: result.why || 'A road offence', crime: result.crime || null, day: dayOf(state) }; }
  state.stats.arrests = (state.stats.arrests || 0) + 1;
  const events = minutes ? advance(state, minutes / gameMinutesPerRealSecond()) : []; return { ok: true, msg: '', bail, events };
}
export function payBail(state) {
  const F = freightVehicle(state); if (!F?.impound) return fail('Nothing to pay'); const b = F.impound.bail;
  if (state.money < b) return fail(`Bail is ${formatMoney(b)}: you have ${formatMoney(state.money)}`);
  state.money = Math.round((state.money - b) * 100) / 100; delete F.impound; parkTruck(state, 3); return { ok: true, msg: `Bail paid: ${formatMoney(b)}. The ${truckTier(state, 3).name.toLowerCase()} is back in the bay with its load.` };
}
// Build 380: bail not paid: a night in the cell. In the morning the vehicle is let go, and the police keep crates worth the
// bail from the top of its load (all of it, if the load is worth less)
export function releaseImpound(state) {
  const F = freightVehicle(state); if (!F?.impound) return null; const bail = F.impound.bail, bed = F.bed || (F.bed = []); let kept = 0, worth = 0;
  while (bed.length && worth < bail) { worth += priceCrate(state, bed.pop().items || []).total; kept++; }
  delete F.impound; parkTruck(state, 3); worth = Math.round(worth * 100) / 100;
  return { kept, worth, line: `The police let your ${truckTier(state, 3).name.toLowerCase()} go this morning${kept ? `, keeping ${kept} crate${kept === 1 ? '' : 's'} (${formatMoney(worth)}) for the bail${bed.length ? '' : ': the whole load'}` : ''}.` };
}
export function endDrive(state, result = {}, together = false) {
  if (result.done === 'arrest') return arrestDrive(state, result, together);
  if (result.dir > 0) { const r = arriveStation(state, together); return { ok: true, msg: '', events: r.events, station: atStation(state) }; }   // Build 376: there
  const F = freightVehicle(state); const events = together ? [] : advance(state, CONFIG.market.travelMinutes / gameMinutesPerRealSecond());
  if (F) delete F.at; return { ok: true, msg: F?.bed?.length ? `Home. ${F.bed.length} crate${F.bed.length === 1 ? '' : 's'} still on the ${truckTier(state, 3).name.toLowerCase()}.` : 'Home.', events };
}
export function travel(state, dest) {
  const chk = M.depart(state, dest); if (!chk.ok) return chk;
  const events = advance(state, roadMinutes(state) / gameMinutesPerRealSecond());   // Build 666: a trot is quicker than the walk (751: a load slower)
  if (!events.some(e => e.type === 'sleep')) M.arrive(state, dest);
  return { ok: true, msg: '', events };
}

// ---------- growth ----------
export function speciesOfCrop(state, crop) { return state.species[crop.speciesId]; }
export function cropStage(crop) {
  if (!crop) return null;
  if (crop.dead) return 'dead';
  if (crop.growth >= 100) return 3;
  if (crop.growth >= 50) return 2;
  if (crop.growth >= 15) return 1;
  return 0;
}
export const moistureOf = tile => tile.moisture || 0;
// Build 349: water into a bed, `clean` 0..1 (the well's brackish to clean): the soil's water mixes, t.cw its clean share
export function wetBed(t, add, clean = 0) { const m = moistureOf(t); if (!(add > 0)) return; t.cw = Math.round(((t.cw || 0) * m + clean * add) / (m + add) * 1000) / 1000; t.moisture = m + add; }
// how clean the water a crop has grown on has been, over its growing, 0..1
export const cleanShare = c => c?.ch > 0 ? Math.min(1, (c.cs || 0) / c.ch) : 0;
export const isWet = tile => moistureOf(tile) >= CONFIG.soil.growMin;
// 'dry' | 'moist' | 'wet' | 'soggy'
export function moistureState(tile) { const m = moistureOf(tile), S = CONFIG.soil; return m < S.growMin ? 'dry' : m < S.idealMin ? 'moist' : m <= S.soggyAbove ? 'wet' : 'soggy'; }
// growth speed multiplier from moisture: 0 below growMin, ramps to 1 in the ideal band, falls off when soggy
// How wet the soil feels to this plant: low-thirst plants cope with drier beds, thirsty ones need wetter.
export const feltMoisture = (tile, g) => Math.max(0, Math.min(100, moistureOf(tile) + (0.5 - (g?.thirst ?? 0.5)) * CONFIG.soil.thirstShift));
export function moistureGrowthFactor(m) {
  const S = CONFIG.soil;
  if (m < S.growMin) return 0;
  if (m < S.idealMin) return 0.4 + 0.6 * (m - S.growMin) / (S.idealMin - S.growMin);
  if (m <= S.idealMax) return 1;
  return Math.max(0.3, 1 - 0.7 * (m - S.idealMax) / (100 - S.idealMax));
}

function neighbourSpeciesBonus(state, x, y, speciesId) {
  const seen = new Set();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const t = tileAt(state.world, x + dx, y + dy);
    if (t?.crop && !t.crop.dead && t.crop.speciesId !== speciesId) seen.add(t.crop.speciesId);
  }
  return 1 + seen.size * CONFIG.crop.neighbourBonus;
}

// rot factor 1 → fresh, 0 → about to die. Only meaningful when ripe.
// Game hours a ripe crop keeps before it starts to rot (null if not ripe).
export function ripeHoursLeft(state, crop) { if (!crop || crop.growth < 100 || crop.ripeAt == null) return null; const sp = speciesOfCrop(state, crop); return Math.max(0, (crop.ripeAt + sp.genome.ripeHours * 60 - state.minutes) / 60); }
// Build 346: how far a crop that ripens on the plant has come since it was grown, 0..1 (1: at its peak); anything else is 1 once grown
export function ripeness(state, crop) {
  if (!crop || crop.growth < 100 || crop.ripeAt == null) return 0; const sp = speciesOfCrop(state, crop);
  return ripensOf(state, sp) ? Math.min(1, (state.minutes - crop.ripeAt) / Math.max(1, sp.genome.ripeHours * 60 * CONFIG.crop.ripenShare)) : 1;
}
// Build 797 (Cillian: it went overripe in the night, with the pickers asleep): what was still good at bedtime and went over before
// you woke is held at its best a few hours into the morning, long enough for any picker to get round its beds
export function nightKeeps(state, bed) {
  let n = 0; for (const t of state.world.tiles) { const c = t.crop; if (!c || c.dead || c.growth < 100 || c.ripeAt == null) continue; const g = speciesOfCrop(state, c)?.genome; if (!g) continue;
    const keep = g.ripeHours * 60, end = c.ripeAt + keep, till = state.minutes + Math.min(CONFIG.crop.sleepGrace * 60, keep * (1 - CONFIG.crop.ripenShare)); if (end > bed && end < till) { c.ripeAt = till - keep; n++; } }
  return n;
}
export const atPeak = (state, crop) => !!crop && !crop.dead && ripensOf(state, speciesOfCrop(state, crop)) && ripeness(state, crop) >= 1 && rotFactor(state, crop) >= 1;
export function rotFactor(state, crop) {
  if (!crop || crop.growth < 100 || crop.ripeAt == null) return 1;
  const sp = speciesOfCrop(state, crop);
  const over = state.minutes - crop.ripeAt - sp.genome.ripeHours * 60;
  if (over <= 0) return 1;
  return Math.max(0, 1 - over / (CONFIG.crop.rotHours * 60));
}

// needs: hunger and thirst run down (slower asleep, faster or slower by what you ate), food effects wear off, and an empty
// belly or a dry throat costs energy. Build 286: its own step, so the host can run it for each co-op guest too
export function drainNeeds(state, dtMinutes, asleep = false) {
  const N = CONFIG.needs, dtH = dtMinutes / 60, drain = asleep ? N.sleepDrain : 1;
  state.hunger = Math.max(0, (state.hunger ?? 100) - dtH * drain * hungerMul(state) * 100 / N.hungerHours);   // Build 270: what you last ate changes how fast
  state.thirst = Math.max(0, (state.thirst ?? 100) - dtH * drain * thirstMul(state) * 100 / N.thirstHours);
  effectsTick(state);
  if (state.hunger <= 0 || state.thirst <= 0) state.energy = Math.max(0, state.energy - (state.thirst <= 0 ? N.dryEnergyPerHour : N.starvingEnergyPerHour) * dtH);   // Build 371: dried out drains far faster than hungry
}
export function tick(state, dtMinutes, opts = {}) {
  const C = CONFIG.crop, w = state.world, now = state.minutes, dtH = dtMinutes / 60;
  drainNeeds(state, dtMinutes, !!opts.asleep);
  { const k = Math.floor(state.minutes / 10); if (RAIL_AT.get(state) !== k) { RAIL_AT.set(state, k); coverRailPass(state); } }   // Build 390: the cover rails, every ten minutes
  if (state.market?.at) M.marketTick(state, dtMinutes);
  cakeTick(state);   // Build 836: cakes left at the stall, and days missed
  M.PITCH.truck = !!state.icecream?.truck; if (state.icecream?.truck) truckTick(state, dtMinutes, { open: M.marketOpen(state), here: !!state.market?.at, wet: !!weatherToday(state)?.rain, hot: !!weatherToday(state)?.heat, season: seasonIndex(state), MK: M.MARKET, earn });   // Build 451: the ice cream truck sells while the market is open
  if (state.icecream?.store?.open) makerTick(state);   // Build 453: the maker at the machines
  if (state.icecream?.store?.open) storeTick(state, dtMinutes, { open: M.marketOpen(state), wet: !!weatherToday(state)?.rain, hot: !!weatherToday(state)?.heat, season: seasonIndex(state), earn });   // Build 452: and the store
  const spare = faultDry(state), season = seasonIndex(state), thirstK = CONFIG.seasons.thirst[season] * (weatherToday(state)?.heat ? CONFIG.weatherEvents.heat.thirst : 1);
  for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) {
    const t = w.tiles[y * w.w + x];
    const c = t.crop; if (!c || c.dead) continue;
    const sp = state.species[c.speciesId]; if (!sp) { t.crop = null; continue; }
    const g = sp.genome, f = t.fert?.stats || {};
    const m = feltMoisture(t, g);
    const mf = moistureGrowthFactor(m);
    if (mf > 0 && c.growth < 100 && c.growth > 0) t.moisture = Math.max(0, moistureOf(t) - CONFIG.soil.uptakePerHour * g.thirst * thirstK * (0.3 + 0.7 * c.growth / 100) * dtH);   // the plant drinks, more in summer and most in a heatwave
    if (mf > 0 && c.growth < 100) {
      const hrNow = hourOf(state), night = hrNow >= 20 || hrNow < CONFIG.time.wakeHour;
      const speed = mf * (night ? C.nightGrowth : 1) * (1 + (f.speed || 0)) * neighbourSpeciesBonus(state, x, y, c.speciesId) * weatherGrowth(state, g, !!t.cover);   // Build 344: season, weather and the cover
      c.growth = Math.min(100, c.growth + (dtH / g.growHours) * 100 * speed);
      if (c.growth >= 99.999) { c.growth = 100; c.ripeAt = now; }
      c.cs = Math.round(((c.cs || 0) + (t.cw || 0) * dtH) * 1000) / 1000; c.ch = Math.round(((c.ch || 0) + dtH) * 1000) / 1000;   // Build 349: the water it grew on
    }
    { const TD = CONFIG.tend;   // Build 322: now and then it wants a hand; left alone, the want passes
      if (c.need && (c.need !== 'weed' || c.growth >= 100 || now - (c.needAt || 0) > TD.lastHours * 60 || planterBeds(state).has(y * state.world.w + x))) { delete c.need; delete c.needAt; }   // Build 328: never on a planter's beds
      else if (!c.need && c.growth > TD.minGrowth && c.growth < TD.maxGrowth && Math.floor((now - dtMinutes) / 30) !== Math.floor(now / 30) && !planterBeds(state).has(y * state.world.w + x)) { const r = makeRng(state.seed ^ hashString(`tend${x},${y},${Math.floor(now / 30)}`)); if (r.chance(TD.perHalfHour)) { c.need = 'weed'; c.needAt = now; } } }
    if (m < CONFIG.soil.droughtBelow) { if (!spare) {            // drought stress (782: not while a broken part is why)
      const loss = C.dryHealthLossPerHour * (0.5 + g.thirst) * (1 - 0.6 * Math.min(1, g.hardiness + (f.hardiness || 0)));
      c.health -= loss * dtH; }
    } else if (m > CONFIG.soil.soggyAbove) {       // waterlogged: roots can't breathe
      c.health -= C.soggyHealthLossPerHour * (1 - 0.5 * Math.min(1, g.hardiness + (f.hardiness || 0))) * dtH;
    } else c.health = Math.min(100, c.health + C.wetHealthGainPerHour * dtH);
    if (c.unknown && c.growth >= 100) c.unknown = false;
    if (c.growth >= 100 && rotFactor(state, c) <= 0) c.health = 0;
    if (c.health <= 0) { c.dead = true; c.health = 0; }
  }
  // sprinklers: day and night (Build 406), a pour for any bed in reach the moment it dries below the band
  whAutoTick(state, dtMinutes);   // Build 421: the warehouse's crane and rollers, awake or asleep
  vatTick(state);   // Build 436: a cheese vat left warming overheats
  iceTick(state);   // Build 450: an ice cream machine left churning goes grainy
  pondTick(state, dtMinutes);   // Build 718: ponds fill and clear, awake or asleep
  if (opts.asleep) cisternTick(state, dtMinutes);   // Build 446: the filters fill the tanks all night too (no sprinklers run while you sleep, so a filter's whole rate goes to its tanks)
  if (!opts.asleep) {
    faultTick(state);   // Build 782: one part a day goes wrong
    { const fb = filterBudgets(state, dtMinutes); sprinklerPass(state, dtMinutes, fb); cisternTick(state, dtMinutes, fb); } const hr0 = hourOf(state);
    if (Math.floor((now - dtMinutes) / 60) !== Math.floor(now / 60) && hr0 >= CONFIG.time.wakeHour && hr0 < 20) machinePass(state);   // planters work once an hour
    planterTick(state, dtMinutes);   // planters swing a drill out to one bed at a time (Build 98)
    pickerTick(state, dtMinutes);   // pickers work all the time you are awake, one crop per swing of the boom
    state.beltClock = (state.beltClock || 0) + dtMinutes; const step = CONFIG.power.belt.tick;   // the belts step every tick; each tier's tiles move on their own beat (Build 217)
    if (state.beltClock >= step) { const n = Math.min(32, Math.floor(state.beltClock / step)); state.beltClock -= n * step; for (let i = 0; i < n; i++) { state.beltTick = (state.beltTick || 0) + 1; beltStep(state); } }
    dryerPass(state);   // after the belts, so what just arrived goes straight in
    cookTick(state, dtMinutes);   // Build 242: the pots on the stoves
    sugarTick(state, dtMinutes);   // Build 245
    millTick(state, dtMinutes); riseTick(state, dtMinutes); bakeTick(state, dtMinutes);   // Build 248
    churnTick(state, dtMinutes);   // Build 363
    brewTick(state, dtMinutes);   // Build 650
    stationTick(state);   // Build 376: the goods train leaves at its hour
    shopTick(state, dtMinutes);   // Build 399: buyers at the online shop
    adsTick(state);   // Build 417: the adverts, each game hour
    if (state.truck?.midday && hourOf(state) >= CONFIG.truck.midday.hour && hourOf(state) < 20 && state.truck.noonDay !== dayOf(state)) { const r = middayRun(state); if (r && !r.empty) state.noonRun = r; }   // Build 218
    supplyPass(state);   // Build 181: seeds and bags into chests, planters topping up from the line
  }
  solarTick(state, dtMinutes);   // Build 358: the sun into the batteries
  meterFuel(state, dtMinutes);   // Build 247
  meterPumps(state, dtMinutes);   // Build 392: engines on a battery
  if (state.ex) exClock(state);   // Build 311: the Exchange trades every half hour of the market's day
  crockTick(state, dtMinutes);   // Build 248: yeast works day and night
  factoryTick(state, dtMinutes, !!opts.asleep);   // Build 254: the machines (at night only the yeast vat goes on)
  coldTick(state, dtMinutes);   // Build 252: and so does the cold
  // evaporation (sun only: not at night)
  const hr = hourOf(state);
  if (hr >= 6 && hr < 20 && state.rainToday && !weatherToday(state)?.snow) { const add = CONFIG.soil.rainPerHour * dtH, top = CONFIG.soil.rainMoisture; for (const t of w.tiles) if (t.tilled) { const m = t.moisture || 0, up = Math.max(0, Math.min(add, top - m)); if (up > 0) { t.cw = Math.round(((t.cw || 0) * m + up) / (m + up) * 1000) / 1000; t.moisture = m + up; } } }   // Build 388: rain waters the beds while it falls (clean water), up to where a night of rain leaves them; no drying under it
  else if (hr >= 6 && hr < 20) { const ev = CONFIG.soil.evaporationPerHour * evaporationFactor(state) * dtH; for (const t of w.tiles) if (t.moisture > 0) t.moisture = Math.max(0, t.moisture - ev * (t.fert?.stats?.waterKeep ? 1 - t.fert.stats.waterKeep : 1)); }
  // birds: once there is bare tilled soil, a bird will come by now and then and drop a seed
  const B = state.bird;
  if (!opts.asleep && !B.pending && B.count < CONFIG.bird.maxTotal) {
    const targets = bareTilledTiles(state);
    if (!targets.length) B.nextAt = null;
    else if (B.nextAt == null) { const r = makeRng(state.seed ^ hashString('bird' + B.count)); const [lo, hi] = CONFIG.bird.firstDelayMinutes; B.nextAt = now + r.range(lo, hi); }
    else if (now >= B.nextAt) { const r = makeRng(state.seed ^ hashString('birdpick' + B.count)); const [x, y] = r.pick(targets); B.pending = { x, y, at: now }; B.nextAt = null; B.today++; B.count++; }
  }
  if (B.pending && now - B.pending.at > 30) birdDrop(state);   // nobody watched the animation (offline): plant it anyway
  // compost
  for (const { cp, main } of allBins(state)) {   // Build 195: every bin
    if (cp.running && now >= cp.running.readyAt) { cp.ready = cp.running.fert; cp.readyCount = cp.running.count; cp.running = null; }
    if (compostTier(state).hot && !cp.running && !cp.ready && (!main || state.hasCompost) && compostCount(state, cp) >= compostCap(state)) startCompost(state, now + compostTier(state).hot * 60, cp);   // Build 183: the hot bin, full, starts itself
  }
}

export function bareTilledTiles(state) {
  const out = [], w = state.world;
  for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { const t = w.tiles[y * w.w + x]; if (t.t === 'grass' && t.tilled && !t.crop && !t.part && !t.obj) out.push([x, y]); }
  return out;
}
// The bird's seed lands: a wild species (slightly varied basic crop) is planted on the pending tile, unknown until ripe.
export function birdDrop(state) {
  const B = state.bird; if (!B.pending) return null;
  const { x, y } = B.pending; B.pending = null;
  const t = tileAt(state.world, x, y);
  if (!t || !t.tilled || t.crop) return null;
  const r = makeRng(state.seed ^ hashString(`seed${x},${y},${state.stats.birds}`));
  const sp = wildSpecies(r);
  sp.discoveredDay = dayOf(state);
  state.species[sp.id] = sp;
  t.crop = { speciesId: sp.id, growth: 0, health: 100, ripeAt: null, dead: false, plantedAt: state.minutes, harvests: 0, unknown: true, fromBird: true };
  state.stats.birds++;
  return { x, y, species: sp.id };
}
export function fillCan(state, clean = 0, n = null) { const C = state.can, add = Math.max(0, Math.min(C.capacity - C.water, n ?? C.capacity)); if (add > 0) today(state).fills++; C.clean = C.water + add > 0 ? Math.round(((C.clean || 0) * C.water + clean * add) / (C.water + add) * 100) / 100 : 0; C.water += add; return { ok: true, msg: '', add }; }   // Build 349: what is in the can, and how clean (0 the well's, 1 clean)
export function takeTool(state, tool) {
  const H = rackHold(state), key = H.rackHoe === tool ? 'rackHoe' : H.rackCan === tool ? 'rackCan' : null; if (!key) return fail('The rack is empty');
  return takeToolFrom(state, key);
}
// Hang a tool back on its rack. Tool state (the can's water) lives in state, so nothing is lost.
export function returnTool(state, tool, slotIndex) {
  const H = rackHold(state), key = !H[tool === 'hoe' ? 'rackHoe' : 'rackCan'] ? (tool === 'hoe' ? 'rackHoe' : 'rackCan') : !H[tool === 'hoe' ? 'rackCan' : 'rackHoe'] ? (tool === 'hoe' ? 'rackCan' : 'rackHoe') : null;
  const it = state.inventory.slots[slotIndex]; if (!it || it.kind !== 'tool' || it.tool !== tool) return fail(''); if (!key) return fail('Both racks hold a tool already');
  return hangToolOn(state, key, slotIndex);
}
// Build 751: what hangs on each rack, the hoe's rack and the can's (either takes either tool; old saves: as their booleans said)
export const rackHold = state => state.rackHold || (state.rackHold = { rackHoe: state.rack?.hoe ? 'hoe' : null, rackCan: state.rack?.can ? 'can' : null });
const rackSync = state => { const H = rackHold(state); state.rack = { hoe: H.rackHoe === 'hoe' || H.rackCan === 'hoe', can: H.rackHoe === 'can' || H.rackCan === 'can' }; };
const TOOL_WORD = { hoe: 'hoe', can: 'watering can' };
export function takeToolFrom(state, key) {
  const H = rackHold(state), tool = H[key]; if (!tool) return fail('The rack is empty');
  if (addItem(state.inventory, { kind: 'tool', tool, qty: 1 })) return fail('Pockets full');
  H[key] = null; rackSync(state); return { ok: true, msg: `Took the ${TOOL_WORD[tool] || tool}` };
}
export function hangToolOn(state, key, slotIndex) {
  const it = state.inventory.slots[slotIndex]; if (!it || it.kind !== 'tool' || !TOOL_WORD[it.tool]) return fail(''); const H = rackHold(state); if (H[key]) return fail(`This rack holds the ${TOOL_WORD[H[key]]}: hang it on the other one`);
  removeFromSlot(state.inventory, slotIndex, 1); H[key] = it.tool; rackSync(state); return { ok: true, msg: `Hung up the ${TOOL_WORD[it.tool]}` };
}
// Drink from the well (empty hands) and eat produce: the only ways hunger and thirst come back.
// A drink fills thirst. The little energy it gives scales with how thirsty you were, so sipping at a full bar gives nothing.
// Build 153: a sip from a water bottle in a pocket: a quarter of the bottle, a good part of your thirst
export function sip(state, slotIndex) {
  const it = state.inventory.slots[slotIndex]; if (!it || it.kind !== 'bottle') return fail('No bottle in hand'); if (!(it.sips > 0)) return fail('The bottle is empty: take it back to the bar');
  const was = state.thirst ?? 100; it.sips--; state.thirst = Math.min(100, was + CONFIG.bottle.sip);
  const energy = Math.round(CONFIG.needs.drinkEnergy * (state.thirst - was) / 100); state.energy = Math.min(energyCap(state), state.energy + energy);
  return { ok: true, msg: '', float: it.sips ? `Refreshing · ${it.sips} sip${it.sips === 1 ? '' : 's'} left` : 'The last of it' };
}
export function drink(state, clean = false) {
  const was = state.thirst ?? 100; if (was >= 95) return { ok: true, msg: '', float: 'Not thirsty' };
  const energy = Math.round(CONFIG.needs.drinkEnergy * (100 - was) / 100);
  state.thirst = 100; state.energy = Math.min(energyCap(state), state.energy + energy);
  if (!clean) { const D = CONFIG.clean.drink; addEffect(state, 'salty', D.mins, D.power); return { ok: true, msg: '', float: `Brackish${energy > 0 ? `  +${energy} energy` : ''} · you'll be thirsty again sooner` }; }   // Build 349: the well's water
  return { ok: true, msg: '', float: energy > 0 ? `Refreshing  +${energy} energy` : 'Refreshing' };
}
export const drinkWord = it => (it.brewKind && it.brewKind !== 'ale' ? it.brewKind : it.strength === 'small' ? 'small beer' : 'ale');
export function eat(state, slotIndex) {
  const it = state.inventory.slots[slotIndex];
  if (it?.kind === 'milk') {   // Build 468: a bottle of milk, drunk from the pocket: most of a drink of water and a little food
    const M = CONFIG.cows.drink, th = state.thirst ?? 100; if (th >= 95 && state.hunger >= 97) return fail('Not thirsty'); if (isSpoiled(it, state.minutes)) return fail('It has gone sour: that is for the compost');
    const dt = Math.min(100 - th, M.thirst), df = Math.min(100 - state.hunger, M.food), energy = Math.round(CONFIG.needs.drinkEnergy * dt / 100 + df * CONFIG.needs.eatEnergyPerHunger); removeFromSlot(state.inventory, slotIndex, 1);
    state.thirst = th + dt; state.hunger += df; state.energy = Math.min(energyCap(state), state.energy + energy);
    return { ok: true, msg: '', float: `Drank the milk${energy > 0 ? `  +${energy} energy` : ''}`, gain: df, energy };
  }
  if (it?.kind === 'dish' && it.dish === 'ale') {   // Build 652: a bottle of your own ale: a long drink, a bite, and the tipsy by its strength, adding to what is on you
    const D = CONFIG.brew.drink, th = state.thirst ?? 100; if (th >= 95 && state.hunger >= 97) return fail('Not thirsty');
    const dt = Math.min(100 - th, D.thirst), df = Math.min(100 - state.hunger, D.food), energy = Math.round(CONFIG.needs.drinkEnergy * dt / 100 + df * CONFIG.needs.eatEnergyPerHunger), power = D.power[it.strength] ?? D.power.session; removeFromSlot(state.inventory, slotIndex, 1);
    state.thirst = th + dt; state.hunger += df; state.energy = Math.min(energyCap(state), state.energy + energy); addEffect(state, 'tipsy', D.mins, Math.min(D.max, tipsyNow(state) + power));
    return { ok: true, msg: '', float: `Drank the ${drinkWord(it)}${energy > 0 ? `  +${energy} energy` : ''} · ${tipsyWord(state)}`, gain: df, energy };
  }
  if (it?.kind === 'ale') {   // Build 499: a mug of ale from the racecourse bar: a long drink and a bite
    const A = RACECOURSE.ale, th = state.thirst ?? 100; if (th >= 95 && state.hunger >= 97) return fail('Not thirsty');
    const dt = Math.min(100 - th, A.thirst), df = Math.min(100 - state.hunger, A.food), energy = Math.round(CONFIG.needs.drinkEnergy * dt / 100 + df * CONFIG.needs.eatEnergyPerHunger); removeFromSlot(state.inventory, slotIndex, 1);
    state.thirst = th + dt; state.hunger += df; state.energy = Math.min(energyCap(state), state.energy + energy); { const D = CONFIG.brew.drink; addEffect(state, 'tipsy', D.mins, Math.min(D.max, tipsyNow(state) + D.mug)); }   // Build 545: and an hour's wander in the legs (652: each drink adds to it)
    return { ok: true, msg: '', float: `A long pull of ale${energy > 0 ? `  +${energy} energy` : ''} · ${tipsyWord(state)}`, gain: df, energy };
  }
  if (it?.kind === 'slice') {   // Build 251: bread off the cutting board
    if (state.hunger >= 97) return fail('Not hungry'); const frozen = isFrozen(it, state.minutes); if (isSpoiled(it, state.minutes)) return fail('It has gone mouldy: that is for the compost');   // Build 431: frozen bread is eaten anyway, with a brain freeze
    const gain = Math.min(100 - state.hunger, Math.round(sliceFood(it) * (0.7 + 0.3 * freshness(it, state.minutes)))), energy = Math.round(gain * sliceEnergy(it)), word = pieceWord(it.dish, it.w).toLowerCase(); removeFromSlot(state.inventory, slotIndex, 1); if (it.dish === 'cheese') { const C = cheeseStats(state); C.eaten = (C.eaten || 0) + 1; }
    state.hunger = Math.min(100, state.hunger + gain); state.energy = Math.min(energyCap(state), state.energy + energy);
    const fx = [...goodOf(state, 'steady', it.grade), ...badOf(state, it), ...quirksOf(state, { frozen, gain })];   // Build 270: bread keeps you steady (Build 431: and how you ate it)
    return { ok: true, msg: '', float: `Ate ${/^half|^most/.test(word) ? '' : 'a '}${word}  +${energy} energy${fx.length ? ' · ' + fx.join(', ') : ''}`, gain, energy, fx };
  }
  if (isEatenDish(it)) {   // Build 270: a tub of soup or a jar of jam, eaten from the pocket; the empty comes back if there is room
    if (state.hunger >= 97) return fail('Not hungry'); const frozen = isFrozen(it, state.minutes); if (frozen && it.dish === 'soup') return fail('Frozen hard: let it thaw'); if (isSpoiled(it, state.minutes)) return fail('It has gone off: that is for the compost');   // Build 431: frozen jam or pie, a brain freeze
    const F = CONFIG.food, gain = Math.min(100 - state.hunger, dishFood(it)), energy = Math.round(gain * CONFIG.needs.eatEnergyPerHunger * (1 + F.energy * (it.grade || 0))), food = { ...it };
    removeFromSlot(state.inventory, slotIndex, 1); if (it.dish !== 'pie' && it.dish !== 'icecream') addItem(state.inventory, { kind: it.dish === 'soup' ? 'tub' : 'jar', qty: 1 });   // Build 294: a pie's box goes with it
    state.hunger = Math.min(100, state.hunger + gain); state.energy = Math.min(energyCap(state), state.energy + energy); if (it.dish === 'soup') state.thirst = Math.min(100, (state.thirst ?? 100) + F.soupThirst);
    const fx = [...goodOf(state, it.dish === 'soup' ? 'warm' : it.dish === 'pie' ? 'steady' : 'sugar', it.grade), ...badOf(state, food), ...quirksOf(state, { frozen, gain })];   // Build 294: a pie keeps you steady, like bread
    return { ok: true, msg: '', float: `${it.dish === 'soup' ? 'Ate the soup' : it.dish === 'pie' ? 'Ate the pie' : it.dish === 'icecream' ? 'Ate the ice cream' : 'Ate the jam'}  +${energy} energy${fx.length ? ' · ' + fx.join(', ') : ''}`, gain, energy, fx };
  }
  if (it?.kind === 'dish') return fail(it.dish === 'cheese' ? 'Cut it on the board first: cheese is eaten by the wedge' : 'Cut it on the board first: bread is eaten by the slice');
  if (!it || it.kind !== 'crop') return fail('Only produce can be eaten');
  const sp = state.species[it.species];
  if (state.hunger >= 97) return fail('Not hungry');
  const gain = Math.min(100 - state.hunger, CONFIG.needs.eatBase + CONFIG.needs.eatPerSize * (sp?.genome.size ?? 0.4));   // only what you can eat: no feeding past full for the energy
  removeFromSlot(state.inventory, slotIndex, 1);
  state.hunger = Math.min(100, state.hunger + gain);
  const energy = Math.round(gain * CONFIG.needs.eatEnergyPerHunger);
  state.energy = Math.min(energyCap(state), state.energy + energy);
  const fx = [...badOf(state, { hot: sp?.genome.heat || 0 }), ...(sp ? rawOf(state, tasteOf(sp, state), textureOf(state, sp)[1]) : []), ...quirksOf(state, { name: sp?.name || '', tart: sp ? tasteOf(sp, state).tart || 0 : 0, gain })];   // Build 431: garlic breath, onion tears, a sour face   // Build 270: a raw chilli is hot (Build 345: a lemon sour, a peach sweet, a melon juicy)
  return { ok: true, msg: '', float: `Ate a ${sp?.name || 'crop'}  +${energy} energy${fx.length ? ' · ' + fx.join(', ') : ''}`, gain, energy, fx };
}
export function takeTools(state) {
  let n = 0;
  { const H = rackHold(state); for (const key of ['rackHoe', 'rackCan']) if (H[key] && !addItem(state.inventory, { kind: 'tool', tool: H[key], qty: 1 })) { H[key] = null; n++; } rackSync(state); }
  return { ok: n > 0, msg: n ? 'Took the hoe and the watering can' : 'The rack is empty' };
}

// ---------- actions ----------
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
// Build 328: the beds a planter reaches. Its fields are the automated farm: no weeds to pull there, only
// on the beds you sow by hand. Worked out again each half hour.
const PBEDS = new WeakMap();
export function planterBeds(state) {
  const key = `${Math.floor(state.minutes / 30)}:${state.beltRev || 0}:${state.lineRev || 0}`, c = PBEDS.get(state); if (c?.key === key && c.w === state.world) return c.set;
  const set = new Set(), w = state.world.w; for (const { x, y, t } of machineTiles(state, 'planter')) { const r = machineTier(t.obj).radius; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) set.add((y + dy) * w + x + dx); }
  PBEDS.set(state, { key, w: state.world, set }); return set;
}
// ---------- delivery crate ----------
export const crateCount = state => state.crate.items.reduce((n, it) => n + it.qty, 0);
// The buyer's price for the nth crop of one kind in a pickup: the first `full` at full price, then the steps.
export function demandFactor(n, D = CONFIG.demand) { if (n <= D.full) return 1; return D.steps[Math.min(D.steps.length - 1, Math.floor((n - D.full - 1) / D.full))]; }
// What a pickup pays for these items: one line per species (the starred ones go to the buyer first).
export function priceCrate(state, items, before = {}, D = CONFIG.demand) {   // Build 376: D: the buyer's limit (the train's is its own)   // Build 218: before: how many of each the truck already sold today (the midday run), so the day's full-price share is shared
  const bySp = new Map();
  for (const it of items) { const k = it.kind && it.kind !== 'crop' && it.kind !== 'product' ? crateKey(it) : it.product ? `${it.species}:${it.product}` : it.species; if (!bySp.has(k)) bySp.set(k, []); bySp.get(k).push(it); }
  const lines = [];
  for (const [id, its] of bySp) {
    if (its[0].kind && its[0].kind !== 'crop' && its[0].kind !== 'product') {   // second-hand: a flat price each, no buyer's limit
      const n = its.reduce((a, b) => a + b.qty, 0), each = secondHand(its[0]);
      lines.push({ name: `${itemName(its[0], state.species)} (second-hand)`, kind: its[0].kind, level: its[0].level || 0, qty: n, each, total: Math.round(each * n * 100) / 100, full: n, cut: 0 });
      continue;
    }
    let n = 0, total = 0, full = 0, cut = 0; const n0 = before[id] || 0;
    for (const it of its.slice().sort((a, b) => (b.q || 0) - (a.q || 0))) { const each = salePrice(state, it); for (let i = 0; i < it.qty; i++) { n++; const f = demandFactor(n0 + n, D); total += each * f; if (f === 1) full++; else cut++; } }
    total = Math.round(total * 100) / 100;
    const spId = its[0].species, dried = !!its[0].product;
    lines.push({ name: its[0].product === 'egg' ? `${state.species[spId]?.name || '?'}-fed eggs` : its[0].product === 'milk' ? `${state.species[spId]?.name || '?'}-fed milk` : its[0].product?.startsWith?.('m:') ? itemName(pileItem({ ...its[0], q: 0 }), state.species) : (dried ? 'Dried ' : '') + (state.species[spId]?.name || '?'), species: spId, product: its[0].product || null, qty: n, each: n ? total / n : 0, total, full, cut });
  }
  return { lines, total: Math.round(lines.reduce((v, l) => v + l.total, 0) * 100) / 100, count: lines.reduce((n, l) => n + l.qty, 0) };
}
export const crateValue = state => priceCrate(state, state.crate.items).total;
// Second-hand: the cart buys machines, pipe, line and belt back at a share of the list price. Each takes a crate place.
// Build 171: what the cart and your stall take second-hand lives in economy.js now, so the market can price it too
export { SELLABLE, listPrice, secondHand };
const crateKey = it => it.kind && it.kind !== 'crop' && it.kind !== 'product' ? `${it.kind}:${it.level || 0}` : `${it.species}:${it.q || 0}${it.product ? ':' + it.product : ''}`;
// Move crops, or machines for the second-hand price, from a bag slot into the crate (as many as fit).
export function putInCrate(state, slotIndex, n = Infinity) {
  const it = state.inventory.slots[slotIndex];
  if (state.truck) return fail('The porch crate is gone: fill a crate in the bay and load the truck');
  if (!it || (!isFood(it) && it.kind !== 'egg' && it.kind !== 'milk' && it.kind !== 'meat' && !SELLABLE.includes(it.kind))) return fail('Crops go in the crate, and machines to sell second-hand');
  const room = state.crate.capacity - crateCount(state);
  if (room <= 0) { today(state).crateRefused++; return fail('The crate is full. The cart comes tonight.'); }
  const take = Math.min(n, it.qty, room);
  removeFromSlot(state.inventory, slotIndex, take);
  const key = crateKey(asPile(it)), have = state.crate.items.find(c => crateKey(c) === key);
  if (have) have.qty += take; else state.crate.items.push(isFood(it) || it.kind === 'egg' || it.kind === 'milk' || it.kind === 'meat' ? { ...asPile(it), qty: take } : { kind: it.kind, level: it.level || 0, qty: take });
  const name = it.kind === 'crop' ? state.species[it.species]?.name || 'crop' : itemName(it, state.species);
  const full = crateCount(state) >= state.crate.capacity;
  if (full && today(state).crateFullAt == null) today(state).crateFullAt = hourOf(state);
  return { ok: true, msg: '', float: `+${take} ${name}`, count: take, full };
}
export const isDcrate = t => t?.obj?.kind === 'dcrate';
// Build 274: the farm's crate size (bought once, every delivery crate becomes it): 24, 48 or 96 crops; a bulk bin is too heavy to lift by hand
export const crateSize = state => Math.max(0, Math.min(1, state.crateSize || 0));   // Build 384: the farm's crates stop at the big crate; the bulk bin is the freight run's
export const crateKind = state => CONFIG.truck.crates[crateSize(state)];
// Build 384: a bulk bin is a delivery crate of its own (o.bin), 96 crops, bought for the freight run: too heavy by hand, the
// forklift lifts up to three, and they stand in stacks of up to three (o.stack: the bins on top, each { items }). Only the
// freight vehicle takes them; the trucks take crates
export const BIN = () => CONFIG.truck.crates[2];
export const isBin = o => !!o?.bin;
export const binStack = o => 1 + (o?.stack?.length || 0);
export const crateHolds = (state, o = null) => isBin(o) ? BIN().holds : crateKind(state).holds;
export const fillCap = (state, o) => o?.stack?.length ? dcrateCount(o) : crateHolds(state, o);   // what can go in: nothing into a bin with others on top
export const bayLevel = state => state.truck2 ? 3 : 2;   // Build 235: the gravel grows with the second truck
// Build 219: one truck or two. b 0 is the first (in the lane by the track), b 1 the second (the lane along the bay's far side)
export const truckOf = (state, b = 0) => [state.truck, state.truck2, state.truck3, state.truck4][b];   // Build 276: up to four, b 2 and 3 in the lanes past the second
export const truckBays = state => [0, 1, 2, 3].filter(b => truckOf(state, b) && !truckOf(state, b).freight);   // Build 373: the trucks that go at night (not the freight vehicle)
export const loadBays = state => [0, 1, 2, 3].filter(b => truckOf(state, b) && !truckOf(state, b).impound && !truckOf(state, b).at);   // Build 375: an impounded vehicle is away (Build 376: and one on the road or at the station)   // everything crates are loaded onto, the freight vehicle too
export const isFreightBay = (state, b) => !!truckOf(state, b)?.freight;
export const TRUCK_ORDINAL = ['', 'Second', 'Third', 'Fourth'];
export const truckTier = (state, b = 0) => truckOf(state, b)?.freight ? CONFIG.freight.vehicles[Math.min(CONFIG.freight.vehicles.length - 1, truckOf(state, b).level || 0)] : CONFIG.truck.tiers[Math.min(CONFIG.truck.tiers.length - 1, truckOf(state, b)?.level || 0)];
export const truckSlots = (state, b = 0) => truckOf(state, b) ? truckTier(state, b).slots : 0;
export const allTruckSlots = state => truckBays(state).reduce((n, b) => n + truckSlots(state, b), 0);
export const allLoaded = state => truckBays(state).reduce((n, b) => n + (truckOf(state, b).bed?.length || 0), 0);
// the truck's tiles: solid ground it stands on
export const truckSpotOf = (state, b = 0) => truckSpotB(b, truckOf(state, b)?.level || 0);
// the truck nearest a point (the player, a pusher), of those that are here
export const nearestTruck = (state, x, y) => loadBays(state).map(b => { const T = truckSpotOf(state, b), cx = Math.min(Math.max(x, T.x), T.x + T.w), cy = Math.min(Math.max(y, T.y), T.y + T.h); return { b, d: Math.hypot(x - cx, y - cy), T }; }).sort((a, b) => a.d - b.d);
export function parkTruck(state, b = 0) {
  state.world.bay = true;   // the bay is cut out of the forest when the truck first comes
  if (b) { state.world['lane' + (b + 1)] = true; for (let y = LANE_Y[b]; y <= LANE_Y[b] + 1; y++) for (let x = LANE2.x0; x < 38; x++) { const t = tileAt(state.world, x, y); if (t && t.t === 'grass' && !t.obj && !t.belt) { t.track = true; t.tilled = false; t.crop = null; } } }   // Build 219: its lane, a track up to where it parks
  // Build 94: the spot grows with the truck. Anything you laid where the longer truck now parks goes back to the farm chest.
  const T = truckSpotOf(state, b), back = it => addItem(state.chest, it);
  for (let y = T.y; y < T.y + T.h; y++) for (let x = T.x; x < T.x + T.w; x++) { const t = tileAt(state.world, x, y); if (t && (t.t === 'grass' || t.t === 'truck')) {
    if (t.belt) { back({ kind: 'belt', qty: 1, ...(beltTier(t) ? { level: beltTier(t) } : {}) }); delete t.bt; for (const it of t.load || []) back(pileItem(it)); state.beltRev = (state.beltRev || 0) + 1; }
    if (t.obj && t.t === 'grass' && (isBig(t.obj) || isBigPart(t.obj))) unbuildBig(state, x, y, back);   // Build 307: back to the four it was made from
    else if (t.obj && t.t === 'grass') { const it = { kind: t.obj.kind, qty: 1 }; if (it.kind === 'cup') Object.assign(it, { season: t.obj.season, name: t.obj.name, sk: t.obj.sk }); if (it.kind === 'lamp') it.lamp = t.obj.lamp; if (t.obj.level != null) it.level = t.obj.level; back(it); }
    if (t.path) { back({ kind: 'path', path: t.path, qty: 1 }); delete t.path; }   /* 791 */
    t.t = 'truck'; t.tilled = false; t.crop = null; t.obj = null; t.belt = false; t.load = null; } }
  const inSpot = (x, y) => x >= T.x - 0.3 && x < T.x + T.w + 0.3 && y >= T.y - 0.3 && y < T.y + T.h + 0.3;   // nobody left standing where it parks
  if (state.player && inSpot(state.player.x, state.player.y)) state.player.y = T.y + T.h + 0.6;
  for (const v of [state.forklift, state.barrow]) if (v && !v.mounted && !v.held && inSpot(v.x + 0.5, v.y + 0.5)) { v.y = T.y + T.h + 0.1; v.dx = v.dy = undefined; }
  { const H = state.hcart; if (H && !H.held && inSpot(H.x, H.y)) H.y = T.y + T.h + 0.9; }   // Build 805
  const bd = tileAt(state.world, BUILDINGS.board.x, BUILDINGS.board.y); if (bd && bd.t === 'grass') { bd.t = 'board'; bd.tilled = false; bd.crop = null; bd.obj = null; }   // and the board goes up
  const cr = tileAt(state.world, BUILDINGS.crate.x, BUILDINGS.crate.y); if (cr && cr.t === 'crate') { cr.t = 'grass'; state.crate.items = []; }   // the porch crate is gone: the truck takes crates from the bay
}
// Lift a crate, full or empty, and carry it; set it down on open ground, or click the truck to load it.
export function pickUpCrate(state, x, y) {
  if (state.carrying) return fail('Hands full');
  const t = tileAt(state.world, x, y); if (!isDcrate(t)) return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  if (isBin(t.obj)) return fail('A bulk bin is too heavy to lift by hand: the forklift, or a crate pusher');   // Build 274 (384: bins only)
  state.carriedCrate = t.obj; t.obj = null; state.carrying = 'dcrate'; state.beltRev = (state.beltRev || 0) + 1;
  return { ok: true, msg: '' };
}
// Build 218: the midday run. Bought for the truck: at noon it takes what is loaded, the cart sells it at once (counting
// toward the day's full-price share), and it is back in an hour. While it is out nothing goes on.
export const truckAway = (state, b = 0) => { const T = truckOf(state, b); return !!T?.away && state.minutes < T.away; };
export const AWAY_MSG = 'The truck is out on its midday run: back at 1pm';
export function middayRun(state) {   // Build 219: every truck goes (the midday run is bought once, for the farm)
  if (!state.truck?.midday || state.truck.noonDay === dayOf(state)) return null;
  const out = { crates: 0, count: 0, total: 0 }; for (const b of truckBays(state)) { const r = middayRunOne(state, truckOf(state, b)); if (r?.crates) { out.crates += r.crates; out.count += r.count; out.total = Math.round((out.total + r.total) * 100) / 100; } }
  return out.crates ? out : { empty: true };
}
function middayRunOne(state, T) {
  const day = dayOf(state); if (T.noonDay === day) return null;
  T.noonDay = day; if (T.bed?.some(c => c.sold)) { const d = deliverBed(state, T.bed); T.bed = d.keep; if (!T.bed.length) { T.away = state.minutes + CONFIG.truck.midday.away; return { crates: d.n, count: d.count, total: d.value }; } }   // Build 399: bought crates go at noon too
  const bed = T.bed || []; if (!bed.length) return { empty: true };
  const items = bed.flatMap(c => c.items || []), { total, count } = priceCrate(state, items);
  const sold = T.noonSold = {}; for (const it of items) { const k = it.product ? `${it.species}:${it.product}` : it.species; sold[k] = (sold[k] || 0) + it.qty; }
  state.money = Math.round((state.money + total) * 100) / 100; earn(state, 'truck', total); state.stats.sold += count; for (const it of items) tally(state, it.species, 'sold', it.qty);
  const D = today(state); D.sale = Math.round(((D.sale || 0) + total) * 100) / 100; D.sold = (D.sold || 0) + count;
  T.bed = []; T.away = state.minutes + CONFIG.truck.midday.away;
  return { crates: bed.length, count, total };
}
export function loadTruck(state, dry = false) {   // Build 367: dry, only whether it would go on (for the outline)
  if (state.carrying !== 'dcrate' || !state.carriedCrate) return fail('Carry a crate to the truck');
  if (!state.truck) return fail('No truck');
  const p = state.player, near = nearestTruck(state, p.x, p.y)[0], b = near.b;   // Build 219: the truck you stand by
  if (truckAway(state, b)) return fail(AWAY_MSG);
  if (near.d > CONFIG.player.reach + 0.3) return fail('Too far');
  if (!dcrateCount(state.carriedCrate)) { if (dry) return { ok: true }; state.carriedCrate = null; state.carrying = null; return { ok: true, msg: '', float: 'Empty crate handed back', back: true }; }   // the haulier takes an empty back
  if (vanFood(state.carriedCrate)) return fail('Food goes on the van, in its yard north of the track: the truck takes crops');   // Build 275
  if (shopOpen(state) && !state.carriedCrate.sold) return fail('Only a crate a buyer has bought goes out now: set it on a rack in the warehouse to sell it');   // Build 399
  if (shopOpen(state) && !!state.carriedCrate.sold.far !== !!truckOf(state, b)?.freight) return fail(state.carriedCrate.sold.far ? 'A far buyer\'s crate goes by train: load it onto the freight vehicle' : 'A near buyer\'s crate goes on a truck, not the freight vehicle');   // Build 400
  if (shopOpen(state) && coldCrate(state.carriedCrate) && !state.carriedCrate.sold.far && !truckOf(state, b)?.cold) return fail('Milk and meat go on the refrigerated truck: the first truck, once its unit is fitted');   // Build 403
  if (!handLoads(state, b)) return fail(`The ${truckTier(state, b).name.toLowerCase()}'s bed is too high to lift a crate onto by hand: load it with the forklift`);
  const T = truckOf(state, b), bed = T.bed || []; if (bed.length >= truckSlots(state, b)) return fail(`The truck is full: ${truckSlots(state, b)} crates`); if (dry) return { ok: true }; T.bed = bed;
  bed.push({ items: state.carriedCrate.items, ...(state.carriedCrate.sold ? { sold: state.carriedCrate.sold } : {}) }); state.carriedCrate = null; state.carrying = null;   // Build 399: a bought crate keeps its order
  return { ok: true, msg: '', float: `Loaded ${bed.length} / ${truckSlots(state, b)}`, b };
}
export const handLoads = (state, b = 0) => truckOf(state, b)?.freight ? (truckOf(state, b).level || 0) < 2 : !(truckOf(state, b)?.level > 0);   // Build 373: the freight van too, not the lorry   // only the small truck's bed is low enough to load by hand
// Build 198: the crate pusher. On powered line on the bay's gravel; each crate touching it that is full goes onto the truck's
// bed while there is a slot, and the haulier's empty is set down in its place, so the hopper beside it keeps filling.
// A half-full crate waits for you. state.pushed lists where each one went from, for the screen.
export const PUSHER_WHERE = 'The crate pusher stands on power line: on the gravel of the loading bay for the truck, or on the van\'s gravel for the van';
export const pusherCrates = (state, x, y) => N4.map(([dx, dy]) => ({ x: x + dx, y: y + dy, t: tileAt(state.world, x + dx, y + dy) })).filter(c => isDcrate(c.t) && inBayOf(state, c.x, c.y));
export function pusherPass(state) {
  if (!state.truck) return 0;
  const w = state.world, pw = lineNet(state); let n = 0;
  for (const { x, y, t } of machineTiles(state, 'pusher')) {
    if (t.obj.off || !pw.on.has(y * w.w + x)) continue;
    for (const c of pusherCrates(state, x, y)) {
      const bin = isBin(c.t.obj); if ((shopOpen(state) ? !c.t.obj.sold : dcrateCount(c.t.obj) < crateHolds(state, c.t.obj)) || vanFood(c.t.obj) || c.t.obj.stack?.length) continue;   // Build 399: once the shop is open, only a bought crate, full or not   // Build 275: food waits for the van (Build 384: a stack of bins waits for the forklift)
      const to = nearestTruck(state, x + 0.5, y + 0.5).find(q => !truckAway(state, q.b) && (!bin || isFreightBay(state, q.b)) && (!shopOpen(state) || !!c.t.obj.sold?.far === isFreightBay(state, q.b)) && (!shopOpen(state) || !coldCrate(c.t.obj) || isFreightBay(state, q.b) || !!truckOf(state, q.b).cold) && (truckOf(state, q.b).bed || []).length < truckSlots(state, q.b));   // Build 384: a bin only onto the freight vehicle   // Build 219: the nearest truck that is here and has room (Build 218: not one out on its midday run)
      if (!to) return n;
      const T = truckOf(state, to.b), bed = T.bed = T.bed || [];
      bed.push({ items: c.t.obj.items, ...(bin ? { bin: true } : {}), ...(c.t.obj.sold ? { sold: c.t.obj.sold } : {}) }); c.t.obj = { kind: 'dcrate', items: [], ...(bin ? { bin: true } : {}) }; n++;
      (state.pushed = state.pushed || []).push({ x: c.x, y: c.y, idx: bed.length - 1, b: to.b });
    }
  }
  if (state.pushed?.length > 24) state.pushed = state.pushed.slice(-24);   // asleep, nobody watches
  return n;
}
// walking pace while carrying: a delivery crate gets heavier as it fills
export function carryFactor(state) { if (!state.carrying) return 1; if (state.carrying !== 'dcrate' || !state.carriedCrate) return CONFIG.player.carrySpeed; const [a, b] = CONFIG.player.crateSpeed, f = Math.min(1, dcrateCount(state.carriedCrate) / crateHolds(state, state.carriedCrate)); return (a + (b - a) * f) * (crateKind(state).carry || 1); }
export const inBayOf = (state, x, y) => inBay(x, y, bayLevel(state)) || (!!state.truck3 && inPad2(x, y));   // Build 276: and the second pad, with the third truck
export const baySpotCount = state => { let n = baySpots(state.world, bayLevel(state)); if (state.truck3) for (let y = PAD2.y0; y <= PAD2.y1; y++) for (let x = PAD2.x0; x <= PAD2.x1; x++) if (!tileAt(state.world, x, y).track) n++; return n; };
export const bayCrates = state => dcrateTiles(state).filter(({ x, y }) => inBayOf(state, x, y));
// Empty hands on the bay's gravel: a crate goes there. The haulier's crates are free and there is no end of them.
export function setCrate(state, x, y, bin = false) {
  const t = tileAt(state.world, x, y); if (!t) return fail('');
  const kit = (t.kfloor || inVanPadOf(state, x, y)) && state.van;   // Build 275: on the kitchen floor too, for the van (Build 277: and the van's own gravel)
  if (!state.truck && !kit) return fail('The truck has to come first');
  if (!inBayOf(state, x, y) && !kit) return fail(state.van ? 'Crates go on the gravel of the loading bay, the van\'s gravel, or the kitchen floor' : 'Crates go on the gravel of the loading bay');
  if (t.t !== 'grass' || t.track || t.tilled || t.obj || t.belt) return fail(t.obj ? 'Something stands there' : t.belt ? 'A belt runs there' : 'Not here');
  if (!inReach(state, x, y)) return fail('Too far');
  if (bin && !inBayOf(state, x, y)) return fail('Bulk bins go on the gravel of the loading bay');
  t.obj = { kind: 'dcrate', items: [], ...(bin ? { bin: true } : {}) }; state.beltRev = (state.beltRev || 0) + 1;
  return { ok: true, msg: '', float: bin ? 'Bin set' : 'Set' };
}
// The hoe lifts an empty crate away, back to the haulier's stack. One with something in it has to be emptied or loaded.
export function clearCrate(state, x, y) {
  const t = tileAt(state.world, x, y); if (!isDcrate(t)) return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  if (dcrateCount(t.obj)) return fail('Something is in it: hold on it to lift it, or load it');
  t.obj = null; state.beltRev = (state.beltRev || 0) + 1;
  return { ok: true, msg: '', float: 'Crate away' };
}
// Build 461: what a delivery crate takes, one rule for the crate, its hover and its click: crops and dried goods, eggs, milk, meat, packed food
export const dcrateTakes = it => !!it && (isFood(it) || it.kind === 'egg' || it.kind === 'milk' || it.kind === 'meat' || isFoodItem(it));
export const barrowFoodSlot = state => state.barrow?.held ? state.barrow.slots.slots.findIndex(i => i && (isFood(i) || i.kind === 'egg' || i.kind === 'milk' || i.kind === 'meat')) : -1;   // the next crop to tip from the barrow (Build 461: or eggs, milk, meat)
export function dcrateTiles(state) { const w = state.world, out = []; for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { const t = w.tiles[y * w.w + x]; if (isDcrate(t)) out.push({ x, y, t }); } return out; }
export const dcrateCount = o => (o.items || []).reduce((n, it) => n + it.qty, 0);
// everything waiting for the pickup, the porch crate first then each delivery crate (one buyer's order across all of them)
// Build 171: what this crate adds if it goes on tonight, line by line: counted after what is already on the truck, so the
// buyer's limit (full price for the first few of a kind) shows where it bites
export function crateWorth(state, items) {
  const base = priceCrate(state, allCrateItems(state)), withIt = priceCrate(state, [...allCrateItems(state), ...items]), r2 = v => Math.round(v * 100) / 100;
  const lines = withIt.lines.map(l => { const b = base.lines.find(x => x.name === l.name); return { ...l, qty: l.qty - (b?.qty || 0), total: r2(l.total - (b?.total || 0)), full: l.full - (b?.full || 0), cut: l.cut - (b?.cut || 0) }; }).filter(l => l.qty > 0);
  return { lines, total: r2(withIt.total - base.total), loadedFirst: !!base.count };
}
export const allCrateItems = state => state.truck ? truckBays(state).flatMap(b => (truckOf(state, b).bed || []).flatMap(c => c.items || [])) : [...state.crate.items];   // Build 219: both beds
export const bayWaiting = state => bayCrates(state).reduce((n, { t }) => n + dcrateCount(t.obj), 0);   // crops in crates on the gravel, not loaded yet
// the board by the bay: what is waiting, what it fetches tonight, and what sits in crates outside the bay
export function bayBoard(state) { const P = priceCrate(state, allCrateItems(state)); const outside = dcrateTiles(state).filter(({ x, y, t }) => !inBayOf(state, x, y) && !foodCrate(t.obj)).reduce((n, { t }) => n + dcrateCount(t.obj), 0); return { count: P.count, total: P.total, lines: P.lines, loaded: allLoaded(state), slots: allTruckSlots(state), crates: bayCrates(state).length, waiting: bayWaiting(state), outside }; }
// A crop in hand into a delivery crate: crops and dried goods only, as much as fits.
// inv: where it comes from, your pockets or (Build 100) the barrow you are pushing, tipped in one crop at a time
export function putInDcrate(state, slotIndex, x, y, n = Infinity, inv = state.inventory) {
  const t = tileAt(state.world, x, y), it = inv.slots[slotIndex]; if (!isDcrate(t) || !it) return fail('');
  const food = isFoodItem(it);   // Build 275: packed food goes in a crate too, for the van; a crate holds food or crops, never both
  if (!dcrateTakes(it)) return fail('Crops, dried goods, eggs, milk, meat or packed food go in a delivery crate');
  if (!inReach(state, x, y)) return fail('Too far');
  if (food) { const why = foodRefusal(state, it); if (why) return fail(why); if (produceCrate(t.obj)) return fail('This crate has crops in it: food goes in a crate of its own, for the van'); }
  else if (foodCrate(t.obj)) return fail('This crate has food in it: crops go in a crate of their own, for the truck');
  const o = t.obj, room = fillCap(state, o) - dcrateCount(o); if (room <= 0) return fail(`The crate is full. The ${food ? 'van' : 'truck'} comes tonight.`);
  const take = Math.min(n, it.qty, room); removeFromSlot(inv, slotIndex, take); o.items = o.items || [];
  if (food) { const key = dishKey(it), have = o.items.find(c => isFoodItem(c) && dishKey(c) === key); if (have) have.qty += take; else o.items.push({ ...it, qty: take }); }
  else { const key = pileKey(asPile(it)), have = o.items.find(c => !isFoodItem(c) && pileKey(c) === key); if (have) have.qty += take; else o.items.push({ ...asPile(it), qty: take }); }
  return { ok: true, msg: '', float: `+${take} ${it.kind === 'crop' ? state.species[it.species]?.name || 'crop' : itemName(it, state.species)}`, count: take, full: dcrateCount(o) >= crateHolds(state, o) };
}
// The overnight pickup: everything in the crate, and in every delivery crate, is sold at today's prices.
// At night the truck takes every crate in the bay with something in it, crate and all; the spots refill from the stack at
// once, and the crates come back empty on the next night's truck. The noon pickup only takes what is in them.
export function collectCrate(state, night = false) {
  drainHoppers(state);   // the hoppers tip into the crates first, as much as fits
  if (night) { pusherPass(state); vanPusherPass(state); dockLoad(state); delete state.pushed; }   // Build 421: and the OUT dock   // Build 198: and a pusher ships what that filled (Build 275: the van's too)
  let shop = null; if (state.truck) for (const b of truckBays(state)) { const T = truckOf(state, b); if (!T.bed?.some(c => c.sold)) continue; const d = deliverBed(state, T.bed); T.bed = d.keep; shop = shop || { n: 0, value: 0, count: 0 }; shop.n += d.n; shop.value = Math.round((shop.value + d.value) * 100) / 100; shop.count += d.count; }   // Build 399: the shop's bought crates, delivered and paid for
  if (shop) state.shopRun = shop;
  const items = allCrateItems(state);
  let sale = null;
  if (items.length) {
    const before = {}; if (night) for (const b of truckBays(state)) { const T = truckOf(state, b); if (T.noonDay === dayOf(state) - 1) for (const [k, n] of Object.entries(T.noonSold || {})) before[k] = (before[k] || 0) + n; }   // Build 218: what the midday run sold that day counts toward the full-price share (Build 219: both trucks)
    const { lines, total, count } = priceCrate(state, items, before);
    state.money += total; earn(state, 'truck', total); state.stats.sold += count; if (night) state.stats.bestTruckNight = Math.max(state.stats.bestTruckNight || 0, count);   // Build 386: for the notebook
    for (const it of items) tally(state, it.species, 'sold', it.qty);
    state.crate.items = []; sale = { count, total, lines, crates: null };
  }
  let crates = null;
  if (night && state.truck) { crates = { shipped: allLoaded(state) }; for (const b of truckBays(state)) { const T = truckOf(state, b); T.bed = []; delete T.noonSold; } }   // what was loaded goes away on the trucks
  if (sale) { sale.crates = crates; state.crate.lastSale = sale; }
  return sale;
}

// Build 168: the yard round the house is yours: machines may stand on its grass (beds stay on the plots)
export const inYard = (state, x, y) => { const t = tileAt(state.world, x, y); return !!t && t.t === 'grass' && !t.track && x >= YARD.x0 && x <= YARD.x1 && y >= YARD.y0 && y <= YARD.y1; };
// Build 567: a tree crop stands on a 2×2. Its crop lives on the anchor (the top-left bed, `crop.span` 2); the other
// three beds carry `part` → the anchor, so a click, a pour or the picker on any of them acts on the one tree. Trees in
// the ground from before stay 1×1 (no span). Four times the fruit, so a tree is worth its four beds.
export const TREE_SPAN = 2;
export const bedsOf = c => c?.span === TREE_SPAN ? TREE_SPAN * TREE_SPAN : 1;   // Build 765: how many beds a plant in the ground stands on
export const isTreeSpecies = sp => sp?.genome?.family === 'tree';
export function cropAnchor(state, x, y) { const t = tileAt(state.world, x, y); if (!t?.part) return null; const a = tileAt(state.world, t.part.x, t.part.y); if (!a?.crop?.span) { delete t.part; return null; } return { t: a, x: t.part.x, y: t.part.y }; }
// Build 767: whose soil a bed is: a tree drinks from one bed, its top-left, so its other three show that bed's water, and
// what is poured on any of them goes to it (Cillian: the sprinkler looked as if it missed them)
export const soilOf = (state, t) => { if (!t?.part) return t; const a = tileAt(state.world, t.part.x, t.part.y); return a?.crop?.span ? a : t; };
export function spanTiles(state, x, y, span = TREE_SPAN) { const out = []; for (let dy = 0; dy < span; dy++) for (let dx = 0; dx < span; dx++) out.push([x + dx, y + dy, tileAt(state.world, x + dx, y + dy)]); return out; }
export function treeFits(state, x, y) { return spanTiles(state, x, y).every(([, , t]) => t && t.t === 'grass' && t.tilled && !t.crop && !t.part && !t.obj && !t.belt); }
export function linkParts(state, x, y, span) { for (const [px, py, t] of spanTiles(state, x, y, span)) if (t && (px !== x || py !== y)) { t.part = { x, y }; t.cover = false; } }
export function unlinkParts(state, x, y, c) { if (!c?.span) return; for (const [px, py, t] of spanTiles(state, x, y, c.span)) if (t && (px !== x || py !== y) && t.part?.x === x && t.part?.y === y) { delete t.part; const a = tileAt(state.world, x, y); t.moisture = moistureOf(a); t.cw = a.cw || 0; } }
export function inReach(state, x, y) { return dist(state.player.x, state.player.y, x + 0.5, y + 0.5) <= CONFIG.player.reach; }
function spend(state, e) { e *= workMul(state); if (state.energy < e) return false; state.energy = Math.max(0, state.energy - e); return true; }   // Build 270: well fed, work costs less
const fail = msg => ({ ok: false, msg });

export function canTiles(state, x, y) {
  const lvl = state.upgrades.can;
  if (lvl === 0) return [[x, y]];
  const out = [];
  if (lvl === 1) { const d = state.player.dir; const horiz = d === 'left' || d === 'right'; for (let i = -1; i <= 1; i++) out.push(horiz ? [x, y + i] : [x + i, y]); return out; }
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) out.push([x + dx, y + dy]);
  return out;
}

// Use the selected hotbar item on tile (x,y). Returns {ok, msg, float?}
// Build 792 (Cillian: 'stablepart' x3 in a pocket, and red tiles where the stable stood): the hoe took a stable's corners up by
// themselves. An old farm is put right: corners with no building over them go, a building missing a corner gets it back, and
// the 'stablepart' items go from every pocket, chest and barrow (they were never worth anything: the stable is the item)
export function mendParts(state) {
  const w = state.world, bad = it => it && typeof it === 'object' && (it.kind === 'stablepart' || it.kind === 'barnpart'); if (!w?.tiles) return;   /* in a pocket or a chest, never right (794: whatever else it carries) */
  for (const t of w.tiles) { const q = t?.obj; if ((isBarnPart(q) || isStablePart(q)) && tileAt(w, q.ax, q.ay)?.obj?.kind !== (isBarnPart(q) ? 'barn' : 'stable')) t.obj = null; }
  for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { const o = w.tiles[y * w.w + x]?.obj; if (!o?.big || !['barn', 'stable'].includes(o.kind)) continue; for (const [dx, dy] of STABLE_TILES) { const t = (dx || dy) && tileAt(w, x + dx, y + dy); if (t && !t.obj && !t.crop) { t.tilled = false; t.fert = null; t.obj = { kind: o.kind + 'part', ax: x, ay: y }; } } }
  const seen = new Set(), walk = v => { if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v); if (Array.isArray(v.slots)) v.slots.forEach((it, i) => { if (bad(it)) v.slots[i] = null; }); for (const k of Object.keys(v)) walk(v[k]); }; walk(state);
  if (Array.isArray(state.drops)) state.drops = state.drops.filter(d => !bad(d?.item)); if (bad(state.carriedThing)) { state.carriedThing = null; state.carrying = null; }
}
export function useItem(state, slotIndex, x, y) {
  const item = state.inventory.slots[slotIndex];
  let t = tileAt(state.world, x, y);
  if (!t) return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  { const A = cropAnchor(state, x, y); if (A) { t = A.t; x = A.x; y = A.y; } }   /* Build 567: a tree's part bed acts on its anchor */
  if (!item) return harvestOrInspect(state, t, x, y);
  if (!['tool', 'crop', 'seed', 'product', 'yeast', 'fuel'].includes(item.kind) && meadowOnly(state, x, y, item.kind)) return fail(MEADOW_SAYS);   // Build 722
  if (item.kind === 'pondmat') return coverPond(state, slotIndex, x, y);   // Build 728: reed mats over a whole pond
  if (item.kind === 'cup') {   // Build 786 (Cillian: not on the stable): the Cup stands on a tile of its own, wherever you like
    if (!canPlaceAt(state, x, y) || t.belt || !(isOwnedFarmland(state.world, x, y) || inYard(state, x, y))) return fail(t.obj ? 'Something stands there' : 'Set the Cup on your own open grass');
    removeFromSlot(state.inventory, slotIndex, 1); t.obj = { kind: 'cup', season: item.season, name: item.name, sk: item.sk }; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: 'Set down' };
  }
  const E = CONFIG.energy;
  if (item.kind === 'tool' && item.tool === 'hoe' && t.cover) {   // Build 114: the hoe takes a cover off first, and you keep it
    if (!hasRoom(state.inventory, { kind: 'cover', qty: 1 })) return fail('No pocket free for the cover');
    addItem(state.inventory, { kind: 'cover', qty: 1 }); t.cover = false; return { ok: true, msg: '', float: 'Cover off' };
  }
  if (item.kind === 'cover' && t.obj?.kind === 'coverrail') return loadRail(state, slotIndex, x, y);   // Build 390
  if (item.kind === 'cshelf') return placeShelf(state, slotIndex, x, y);   // Build 438: a cheese shelf on the cave floor
  if (item.kind === 'cover') {
    if (!t.tilled) return fail('A cover goes over a bed');
    if (t.cover) return fail('Already covered');
    if (t.obj) return fail('Something stands there');
    removeFromSlot(state.inventory, slotIndex, 1); t.cover = true;
    return { ok: true, msg: '', float: 'Covered' };
  }
  if (t.cover && ['sprinkler', 'pump', 'generator', 'belt', 'splitter', 'filter', 'gate', 'chest', 'dcrate'].includes(item.kind)) return fail('Take the cover off first: the hoe lifts it');
  if (item.kind === 'tool' && item.tool === 'hoe') {
    if (t.crop) {
      if (!t.crop.dead && t.crop.growth >= 100) return harvest(state, t, x, y);
      const c = t.crop, wasDead = c.dead;
      const got = wasDead ? { kind: 'withered', qty: 1 } : cropStage(c) === 0 && !c.unknown ? { kind: 'seed', species: c.speciesId, qty: 1 } : { kind: 'pulled', species: c.speciesId, qty: 1, ...(c.unknown ? { unknown: true } : {}) };
      if (!hasRoom(state.inventory, got)) return fail(wasDead ? 'No pocket free for the withered plant' : 'No pocket free');   // the plant comes with you, withered or not
      if (!spend(state, E.clear)) return fail('Too tired');
      unlinkParts(state, x, y, t.crop); t.crop = null; t.fert = null;
      addItem(state.inventory, got);
      return { ok: true, msg: wasDead ? 'Cleared withered plant' : '', float: wasDead ? '' : got.kind === 'seed' ? 'Seed back' : 'Pulled up' };
    }
    if (t.obj?.kind === 'dcrate') return clearCrate(state, x, y);
    if (t.obj?.kind === 'cask') { if (caskFull(t.obj)) return fail('It is full: carry it as it is, or tap it'); if (addItem(state.inventory, { kind: 'cask', qty: 1 })) return fail('No pocket free'); t.obj = null; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: 'Picked up' }; }   /* Build 657: an empty cask into a pocket */
    if (t.obj?.kind === 'cshelf') { if (t.obj.wheels.some(Boolean)) return fail('Take the wheels off first'); if (addItem(state.inventory, { kind: 'cshelf', qty: 1 })) return fail('No pocket free'); t.obj = null; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: 'Picked up' }; }   // Build 438: a cheese shelf, to set down elsewhere
    if (isTower(t)) {   // the top of the tower first
      const o = t.stack[t.stack.length - 1]; if (o.held?.length || o.seeds?.length || o.bags?.length || o.job?.taken) return fail('Empty it first');
      if (!spend(state, E.clear)) return fail('Too tired');
      if (addItem(state.inventory, { kind: o.kind, level: o.level || 0, qty: 1 })) return fail('No pocket free');
      t.stack.pop(); if (!t.stack.length) delete t.stack; state.lineRev = (state.lineRev || 0) + 1; state.beltRev = (state.beltRev || 0) + 1;
      return { ok: true, msg: '', float: 'Picked up' };
    }
    if ((isBarnPart(t.obj) || isStablePart(t.obj)) && ['barn', 'stable'].includes(tileAt(state.world, t.obj.ax, t.obj.ay)?.obj?.kind)) return useItem(state, slotIndex, t.obj.ax, t.obj.ay);   /* 792: and of a stable; its corners came up by themselves as 'stablepart' */   // Build 467: the hoe on any tile of a barn
    if (t.obj && (isBig(t.obj) || isBigPart(t.obj))) return fail(`The crew moves the ${BIG[bigKind(bigAt(state, x, y)?.o)]?.().name || 'it'}: click it`);   // Build 307
    if (['rack', 'whdesk'].includes(t.obj?.kind)) return fail('Built into the warehouse');   // Build 398
    if (t.obj) { if (t.obj.kind === 'chest') return fail('Hold on it to pick it up'); if (FACTORY.includes(t.obj.kind) && ['jars', 'bags', 'tubs', 'pieboxes', 'papers', 'sugarBox', 'saltBox', 'salt', 'yeast', 'box', 'extra', 'jam'].some(k => !(k === 'yeast' && t.obj.kind !== 'mixer') && (Array.isArray(t.obj[k]) ? t.obj[k].length : t.obj[k] > 0))) return fail('Empty it first (E, Take it all back), or hold on it to carry it with all that is in it');   /* 794: the jars, sugar and salt waiting in it were lost */ if (t.obj.pic != null) return fail('Take the picture down first'); if (t.obj.horses?.length) return fail('Horses are in it: ride them out first'); if (t.obj.hens?.length || t.obj.herd?.length || t.obj.milk?.length || t.obj.pot?.length || t.obj.ready || t.obj.burnt || t.obj.made || t.obj.held?.length || t.obj.out?.length || t.obj.doing || t.obj.items?.length || t.obj.seeds?.length || t.obj.bags?.length || t.obj.trays?.some(T => T.item) || t.obj.inputs?.length || t.obj.running || t.obj.flour?.length || mixIn(t.obj) || t.obj.cake || t.obj.tray || t.obj.fruit?.length || (t.obj.stage && t.obj.stage !== 'empty')) return fail('Empty it first'); const it = { kind: t.obj.kind, qty: 1 }; if (it.kind === 'cup') Object.assign(it, { season: t.obj.season, name: t.obj.name, sk: t.obj.sk }); if (it.kind === 'lamp') it.lamp = t.obj.lamp; if (t.obj.level != null) it.level = t.obj.level; { const trial = { ...state.inventory, slots: state.inventory.slots.map(x => x && { ...x }) }; if (addItem(trial, { ...it }) || (fuelOf(t.obj) && addItem(trial, { kind: 'fuel', qty: t.obj.fuel })) || (t.obj.covers > 0 && addItem(trial, { kind: 'cover', qty: t.obj.covers })) || (t.obj.feed || []).some(f => addItem(trial, { kind: 'crop', species: f.species, q: f.q || 0, qty: f.qty }))) return fail(fuelOf(t.obj) ? 'No pocket free for it and its fuel' : t.obj.covers > 0 ? 'No pocket free for it and its covers' : t.obj.feed?.length ? 'No pocket free for it and the grain inside: take some out first' : 'No pocket free'); }   /* Build 637: a feeder's or a coop's grain comes back with it */   // Build 390: a cover rail's covers come back with it   // Build 171: the fuel in its tank comes back with it, or it stays put
      if (!spend(state, E.clear)) return fail('Too tired'); addItem(state.inventory, it); const spilt = fuelOf(t.obj) ? addItem(state.inventory, { kind: 'fuel', qty: t.obj.fuel }) : 0; if (t.obj.covers > 0) addItem(state.inventory, { kind: 'cover', qty: t.obj.covers }); let grain = 0; for (const f of t.obj.feed || []) { grain += f.qty; addItem(state.inventory, { kind: 'crop', species: f.species, q: f.q || 0, qty: f.qty }); } t.obj = null; clearBarnParts(state, x, y); clearStableParts(state, x, y); state.pipeRev = (state.pipeRev || 0) + 1; state.lineRev = (state.lineRev || 0) + 1; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: spilt ? `${spilt} ${spilt === 1 ? 'can' : 'cans'} of fuel spilt: no pocket for it` : grain ? `${grain} grain back in your pockets` : '', float: 'Picked up' }; }
    // the belt sits over pipe and line, so the hoe lifts it first
    if (t.belt) { if (t.load?.length) return fail('Empty it first'); if (!hasRoom(state.inventory, { kind: 'belt', qty: 1, ...(beltTier(t) ? { level: beltTier(t) } : {}) })) return fail('No pocket free'); if (!spend(state, E.clear)) return fail('Too tired'); addItem(state.inventory, { kind: 'belt', qty: 1, ...(beltTier(t) ? { level: beltTier(t) } : {}) }); t.belt = false; delete t.bt; t.load = null; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: 'Belt up' }; }
    if (t.path) { const it = { kind: 'path', path: t.path, qty: 1 }; if (!hasRoom(state.inventory, it)) return fail('No pocket free'); addItem(state.inventory, it); delete t.path; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: 'Path up' }; }   // Build 791: no energy, like the floor
    if (t.kfloor) { if (!hasRoom(state.inventory, { kind: 'kfloor', qty: 1 })) return fail('No pocket free'); addItem(state.inventory, { kind: 'kfloor', qty: 1 }); t.kfloor = false; state.lineRev = (state.lineRev || 0) + 1; return { ok: true, msg: '', float: 'Floor up' }; }   // Build 242: the floor first, then what runs under it   // Build 342: no energy: moving your own floor isn't work
    // under a bed they stay put: flatten the bed first, then the hoe lifts them
    if (t.pipe && !t.tilled) { if (!hasRoom(state.inventory, { kind: 'pipe', qty: 1 })) return fail('No pocket free'); if (!spend(state, E.clear)) return fail('Too tired'); addItem(state.inventory, { kind: 'pipe', qty: 1 }); t.pipe = false; state.pipeRev = (state.pipeRev || 0) + 1; return { ok: true, msg: '', float: 'Pipe up' }; }
    if (t.cable) { if (!hasRoom(state.inventory, { kind: 'cable', qty: 1 })) return fail('No pocket free'); if (!spend(state, E.clear)) return fail('Too tired'); addItem(state.inventory, { kind: 'cable', qty: 1 }); t.cable = false; state.lineRev = (state.lineRev || 0) + 1; return { ok: true, msg: '', float: 'Cable up' }; }   // Build 358
    if (t.line && !t.tilled) { if (!hasRoom(state.inventory, { kind: 'line', qty: 1 })) return fail('No pocket free'); if (!spend(state, E.clear)) return fail('Too tired'); addItem(state.inventory, { kind: 'line', qty: 1 }); t.line = false; state.lineRev = (state.lineRev || 0) + 1; return { ok: true, msg: '', float: 'Line up' }; }
    if (t.track) return fail('The track stays a track');
    if (!isOwnedFarmland(state.world, x, y)) return fail(inYard(state, x, y) ? 'The yard by the house is for buildings and machines: beds go on the plots' : t.t === 'grass' ? 'Not your land' : 'No bed can go here');   // Build 633: every refusal says why (Cillian: the yard said nothing)
    if (t.tilled) { if (!spend(state, E.clear)) return fail('Too tired'); const fert = !!t.fert; t.tilled = false; t.fert = null; t.spray = false; return { ok: true, msg: fert ? 'Soil flattened: the fertiliser is lost' : t.pipe || t.line ? 'Flattened: the hoe lifts what ran under it next' : '', float: 'Flattened' }; }
    if (!spend(state, hoeEnergy(state))) return fail('Too tired');
    t.tilled = true; t.moisture = t.moisture || 0; today(state).hoed++; return { ok: true, msg: '' };
  }
  if (item.kind === 'tool' && item.tool === 'can') {
    if (state.can.water <= 0) return fail('The can is empty. Fill it at the well.');
    const beds = canTiles(state, x, y).map(([tx, ty]) => soilOf(state, tileAt(state.world, tx, ty))).filter((tt, i, all) => tt && tt.tilled && all.indexOf(tt) === i);
    if (!beds.length) return fail(t.tilled ? '' : 'Only tilled soil takes water');
    if (!spend(state, E.water)) return fail('Too tired');   // energy first: no pour, no wet bed, no water lost
    for (const tt of beds) wetBed(tt, Math.min(CONFIG.soil.waterPerPour, 100 - moistureOf(tt)), state.can.clean || 0);   // a second pour can waterlog: the hoe turns it (Build 349: as clean as the can)
    state.can.water--;
    return { ok: true, msg: '' };
  }
  if (item.kind === 'seed') {
    if (t.crop && !t.crop.dead && t.crop.growth >= 100) return harvest(state, t, x, y);
    if (!t.tilled || t.crop || t.part) return fail(t.crop || t.part ? '' : 'Till the soil first');
    const tree = isTreeSpecies(state.species[item.species]); if (tree && !treeFits(state, x, y)) return fail('A tree takes a 2 by 2 of tilled, empty soil: click its top-left bed');   /* Build 567 */
    if (!spend(state, E.plant)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1); tally(state, item.species, 'planted');
    t.crop = { speciesId: item.species, growth: 0, health: 100, ripeAt: null, dead: false, plantedAt: state.minutes, harvests: 0, v: (x * 7 + y * 13 + Math.floor(state.minutes)) % 4 };   // v: where the seed landed in the bed
    if (tree) { t.crop.span = TREE_SPAN; linkParts(state, x, y, TREE_SPAN); }
    today(state).planted++;
    return { ok: true, msg: '' };
  }
  if (item.kind === 'fert') {
    if (!t.tilled) return fail('Fertiliser goes on tilled soil');
    if (t.fert) return fail('Already fertilised');
    if (t.crop?.dead) return fail('Clear the withered plant first');
    removeFromSlot(state.inventory, slotIndex, 1);
    t.fert = item.fert;
    return { ok: true, msg: '', float: item.fert.name };
  }
  if (item.kind === 'sprinkler') {
    const under = (t?.obj?.kind === 'picker' || t?.obj?.kind === 'planter') && !t.stack ? t.obj : null;   // a lone picker or planter goes onto its post
    if (!(isOwnedFarmland(state.world, x, y) || inYard(state, x, y)) || t.track || t.crop || (t.obj && !under)) return fail(t?.crop ? 'A plant grows there' : t?.obj ? 'Something stands there' : 'Set it on your own land');
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1);
    t.tilled = false; t.fert = null; t.obj = { kind: 'sprinkler', level: item.level || 0 }; state.pipeRev = (state.pipeRev || 0) + 1;
    if (under) { t.stack = [under]; state.lineRev = (state.lineRev || 0) + 1; }
    return { ok: true, msg: !pipeLinked(state, x, y) ? 'Dry: it needs pipe under it that reaches the well' : sprinklerFed(state, x, y) ? '' : `No pressure: ${headAt(state, x, y)} ${headAt(state, x, y) === 1 ? 'tile' : 'tiles'} of flow ${headAt(state, x, y) === 1 ? 'reaches' : 'reach'} here, it drinks ${sprinklerTier(t.obj).draw}. A pump nearer the well adds more`, float: 'Set' };
  }
  if (item.kind === 'fishfeeder') { const why = feederWhy(state, x, y); if (why) return fail(why); if (!spend(state, E.place)) return fail('Too tired'); removeFromSlot(state.inventory, slotIndex, 1); t.obj = { kind: 'fishfeeder', feed: [] }; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: 'Fill it with crops by hand or by belt: it feeds the pond every night, and its crank drops a scoop when you like', float: 'Set' }; }   // Build 725
  if (item.kind === 'drain') { const why = drainWhy(state, x, y); if (why) return fail(why); if (!spend(state, E.place)) return fail('Too tired'); removeFromSlot(state.inventory, slotIndex, 1); t.obj = { kind: 'drain' }; return { ok: true, msg: 'The drain lets water out once the pond is full, so the inlets keep fresh water running through', float: 'Set' }; }   // Build 718
  if (item.kind === 'desal' || item.kind === 'cistern') {   // Build 349: the water filter and the water tank sit on the pipe
    const beside = item.kind === 'desal' && !t.pipe && canPlaceAt(state, x, y) && !t.kfloor && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const q = tileAt(state.world, x + dx, y + dy)?.obj; return (q?.kind === 'desal' && !q.plant) || (isBigPart(q) && isTwin(tileAt(state.world, q.ax, q.ay)?.obj)); });   // Build 619: beside another filter it needs no pipe of its own: the plant, built, drinks through any one of its four tiles (Cillian: pipe under all four was a chore)
    if (t.obj || (!t.pipe && !beside)) return fail(t.obj ? 'Something stands there' : item.kind === 'desal' ? 'The filter sits on a pipe, or beside another filter' : 'The tank sits on a pipe');
    if (t.belt) return fail('Not on a belt');
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1);
    t.tilled = false; t.fert = null; t.obj = item.kind === 'desal' ? { kind: 'desal' } : { kind: 'cistern', water: 0, clean: 0, lit: 1 }; state.pipeRev = (state.pipeRev || 0) + 1; state.lineRev = (state.lineRev || 0) + 1;
    if (beside) return { ok: true, msg: 'No pipe under it: it stands idle until the crew builds it and its neighbours into one, which drinks through the pipe under any of its tiles', float: 'Set' };
    const dry = !pipeLinked(state, x, y) ? 'Dry: this pipe has no line back to the well' : !pipeFed(state, x, y) ? 'Dry: the flow runs out before here' : '';
    return { ok: true, msg: dry || (item.kind === 'desal' && !desalRunning(state, x, y) ? `No pressure: it pushes the water through with ${CONFIG.clean.desal.draw} tiles of flow, ${headAt(state, x, y)} reach here. A pump before it adds more` : ''), float: 'Set' };
  }
  if (item.kind === 'pump') {
    if (!t.pipe || t.obj) return fail(t.obj ? 'Something stands there' : 'A pump sits on a pipe');
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1);
    t.obj = { kind: 'pump', level: item.level || 0 }; state.pipeRev = (state.pipeRev || 0) + 1;
    return { ok: true, msg: !pipeLinked(state, x, y) ? 'Dry: this pipe has no line back to the well' : !pipeFed(state, x, y) ? 'Dry: the flow runs out before here. Stand it nearer the well' : '', float: 'Set' };
  }
  if (item.kind === 'bin') { const r = setCrate(state, x, y, true); if (r.ok) removeFromSlot(state.inventory, slotIndex, 1); return r; }   // Build 384: an empty bulk bin, set down where crates go
  if (item.kind === 'fueltank') {   // Build 247 (Build 315: one generator, beside it)
    if (!(isOwnedFarmland(state.world, x, y) || inYard(state, x, y) || (isCleared(state.world, x, y) && t.t === 'grass' && !isTruckTile(x, y, state.truck?.level))) || t.track || t.crop || t.obj || t.belt) return fail(t?.crop ? 'A plant grows there' : t?.obj || t?.belt ? 'Something stands there' : 'Set it on your own land');
    { const sp = tankSpot(state, x, y); if (!sp.ok) return fail(sp.msg); }   // Build 315: beside the generator it feeds
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1); t.tilled = false; t.fert = null; t.obj = { kind: 'fueltank', fuel: 0 }; state.lineRev = (state.lineRev || 0) + 1;
    return { ok: true, msg: 'Hooked up: pour fuel in, and it keeps its generator topped up', float: 'Set' };
  }
  if (item.kind === 'stationplan') {   // Build 307: where the crew should move the station to (its top-left tile)
    const from = { x: item.ax, y: item.ay }, st = bigAt(state, from.x, from.y); if (!st || st.x !== from.x || st.y !== from.y) { removeFromSlot(state.inventory, slotIndex, 1); return fail('It is not where the plan was drawn'); }
    if (state.crew) return fail('The crew is already booked for tonight');
    if (x === from.x && y === from.y) return fail('It stands there already');
    const fit = bigFits(state, x, y, from); if (!fit.ok) return fit;
    const fee = bigMoveFee(bigKind(st.o)); if (!pay(state, fee)) return fail(`The crew asks ${formatMoney(fee)} to move it`);
    removeFromSlot(state.inventory, slotIndex, 1); state.crew = { job: 'move', from, x, y, fee };
    return { ok: true, msg: 'The crew moves it tonight', float: 'Booked' };
  }
  if (item.kind === 'generator') {
    if (!(isOwnedFarmland(state.world, x, y) || inYard(state, x, y) || (isCleared(state.world, x, y) && t.t === 'grass' && !isTruckTile(x, y, state.truck?.level))) || t.track || t.crop || t.obj) return fail(t?.crop ? 'A plant grows there' : t?.obj ? 'Something stands there' : 'Set it on your own land');   // Build 168: the yard and the bay are yours too
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1);
    t.tilled = false; t.fert = null; t.obj = { kind: 'generator', level: item.level || 0 }; state.lineRev = (state.lineRev || 0) + 1;
    return { ok: true, msg: generatorLive(state, x, y) ? '' : 'Lay line from it: pickers and hoppers stand on the line', float: 'Set' };
  }
  if (item.kind === 'fence' || item.kind === 'fgate') {   // Build 336: on open grass; the hoe takes it up again
    if (!isCleared(state.world, x, y) || t.t !== 'grass' || t.track || t.tilled || t.crop || t.obj || t.belt || t.kfloor || inVanYard(x, y) || inBayGround(x, y)) return fail(t?.crop ? 'A plant grows there' : t?.obj || t?.belt ? 'Something stands there' : 'On open grass');
    if (!inReach(state, x, y)) return fail('Too far');
    removeFromSlot(state.inventory, slotIndex, 1); t.obj = { kind: item.kind }; state.beltRev = (state.beltRev || 0) + 1;
    return { ok: true, msg: '', float: '' };
  }
  if (item.kind === 'coop' || item.kind === 'feeder') {   // Build 316: on open grass; the hens need more of it round about (Build 327: and the feeder)
    if (!isCleared(state.world, x, y) || t.t !== 'grass' || t.track || t.tilled || t.crop || t.obj || t.belt || t.kfloor || inVanYard(x, y) || inBayGround(x, y)) return fail(t?.crop ? 'A plant grows there' : t?.obj || t?.belt ? 'Something stands there' : t?.tilled ? 'Flatten the bed first' : 'Set it on open grass');
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1); t.obj = item.kind === 'feeder' ? newFeeder(item.level || 0) : newCoop(); state.beltRev = (state.beltRev || 0) + 1;
    return { ok: true, msg: item.kind === 'feeder' ? `It feeds the hens of a coop within ${CONFIG.hens.feedReach} of it: grain in by hand or by belt` : 'Hens need room: each wants ' + (CONFIG.hens.room === 1 ? 'a tile' : CONFIG.hens.room + ' tiles') + ' of open grass near the coop, and a feeder close by', float: 'Set' };
  }
  if (item.kind === 'barn') {   // Build 360: on open grass, with grass round it for the cows to graze
    for (const [dx, dy] of BARN_TILES) { const q = tileAt(state.world, x + dx, y + dy), qx = x + dx, qy = y + dy;   // Build 467: four tiles of it, this one top-left
      if (!q || !isCleared(state.world, qx, qy) || q.t !== 'grass' || q.track || q.tilled || q.crop || q.obj || q.belt || q.kfloor || inVanYard(qx, qy) || inBayGround(qx, qy)) return fail(q?.crop ? 'A plant grows there' : q?.obj || q?.belt ? 'Something stands there' : q?.tilled ? 'Flatten the bed first' : 'The barn takes four tiles of open grass: this one and right and below'); }
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1); t.obj = newBarn(); setBarnParts(state, x, y); state.beltRev = (state.beltRev || 0) + 1;
    return { ok: true, msg: `Cows need grass: each wants ${CONFIG.cows.room} tiles of open grass within ${CONFIG.cows.radius} of the barn, and grain in its trough or a feeder close by`, float: 'Set' };
  }
  if (item.kind === 'stable') {   // Build 477: on open grass, four tiles, with grass round it for the horses
    for (const [dx, dy] of STABLE_TILES) { const q = tileAt(state.world, x + dx, y + dy), qx = x + dx, qy = y + dy;
      if (!q || !isCleared(state.world, qx, qy) || q.t !== 'grass' || q.track || q.tilled || q.crop || q.obj || q.belt || q.kfloor || inVanYard(qx, qy) || inBayGround(qx, qy)) return fail(q?.crop ? 'A plant grows there' : q?.obj || q?.belt ? 'Something stands there' : q?.tilled ? 'Flatten the bed first' : 'The stable takes four tiles of open grass: this one and right and below'); }
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1); t.obj = newStable(); setStableParts(state, x, y); state.beltRev = (state.beltRev || 0) + 1;
    return { ok: true, msg: `Horses need grass: each wants ${CONFIG.horses.room} tiles of open grass within ${CONFIG.horses.radius} of the stable, and grain in its trough or a feeder close by: oats best`, float: 'Set' };
  }
  if (item.kind === 'mare' || item.kind === 'stallion') return fail(`Click a stable with ${item.kind === 'mare' ? 'her' : 'him'} to move ${item.kind === 'mare' ? 'her' : 'him'} in`);
  if (item.kind === 'cow' || item.kind === 'bull') return fail(`Click a barn with ${item.kind === 'cow' ? 'her' : 'him'} to move ${item.kind === 'cow' ? 'her' : 'him'} in`);
  if (item.kind === 'hen' || item.kind === 'rooster') return fail(`Click a coop with ${item.kind === 'hen' ? 'her' : 'him'} to move ${item.kind === 'hen' ? 'her' : 'him'} in`);
  if (item.kind === 'bird') return fail('Crated birds go to the butcher');   // Build 332
  if (item.kind === 'seedrack' || item.kind === 'compostbin' || item.kind === 'breedbench') {   // Build 195: another seed rack or compost bin, on open grass
    if (!isCleared(state.world, x, y) || t.t !== 'grass' || t.track || t.tilled || t.crop || t.obj || t.belt) return fail(t?.crop ? 'A plant grows there' : t?.obj ? 'Something stands there' : t?.tilled ? 'Flatten the bed first' : 'Set it on open grass');
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1);
    t.obj = item.kind === 'seedrack' ? newRack(state) : item.kind === 'breedbench' ? newBench() : newBin(); state.beltRev = (state.beltRev || 0) + 1;
    return { ok: true, msg: '', float: 'Set' };
  }
  if (item.kind === 'chest') {   // a field chest still in a pocket (older deliveries): set it on open grass anywhere that is yours, yard or farm
    const onShop = t?.t === 'shop' && t.kfloor && !t.obj;   // Build 453: or on the ice cream store's work floor, for its ingredients
    if (!onShop && (!isCleared(state.world, x, y) || t.t !== 'grass' || t.track || t.tilled || t.crop || t.obj)) return fail(t?.crop ? 'A plant grows there' : t?.obj ? 'Something stands there' : t?.tilled ? 'Flatten the bed first' : 'Set it on open grass');
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1);
    t.obj = { kind: 'chest', level: item.level || 0, slots: new Array(chestSlots(item.level)).fill(null) }; state.beltRev = (state.beltRev || 0) + 1;
    return { ok: true, msg: '', float: 'Set' };
  }
  if (item.kind === 'line') {   // on open ground, or under a bed
    if (!isCleared(state.world, x, y) || t.t !== 'grass') return fail('Line goes on clear ground');
    if (t.line) return fail('Line is already laid here');
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1);
    t.line = true; state.lineRev = (state.lineRev || 0) + 1;
    return { ok: true, msg: '', float: (linePowered(state, x, y) ? 'Laid' : 'Laid (dead)') + (t.tilled ? ' under the bed' : '') };
  }
  // Build 358: solar cable on open ground (not under a bed); a panel or a battery stands on your own land, a battery beside a generator
  if (item.kind === 'cable') {
    if (!isCleared(state.world, x, y) || t.t !== 'grass') return fail('Cable goes on clear ground'); if (t.tilled) return fail('Not under a bed: flatten it first');
    if (t.cable) return fail('Cable is already laid here'); if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1); t.cable = true; state.lineRev = (state.lineRev || 0) + 1;
    return { ok: true, msg: '', float: 'Laid' };
  }
  if (item.kind === 'solar' || item.kind === 'battery') {
    if (!(isOwnedFarmland(state.world, x, y) || inYard(state, x, y) || (isCleared(state.world, x, y) && t.t === 'grass' && !isTruckTile(x, y, state.truck?.level))) || t.track || t.crop || t.obj || t.belt || t.tilled) return fail(t?.crop ? 'A plant grows there' : t?.obj || t?.belt ? 'Something stands there' : t?.tilled ? 'Flatten the bed first' : 'Set it on your own land');
    if (item.kind === 'battery') { const sp = tankSpot(state, x, y, 'battery'); if (!sp.ok) return fail(sp.msg); }
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1); t.fert = null; t.obj = item.kind === 'battery' ? { kind: 'battery', charge: 0 } : { kind: 'solar' }; state.lineRev = (state.lineRev || 0) + 1;
    return { ok: true, msg: t.cable ? '' : item.kind === 'solar' ? 'Lay solar cable under it to a battery' : 'Hooked up: lay solar cable under it from the panels', float: 'Set' };
  }
  if (item.kind === 'fuel') {
    if (!burnsFuel(t.obj) && t.obj?.kind !== 'fueltank') return fail(t.obj?.kind === 'pump' ? 'It burns nothing' : 'Fuel goes into a generator or an engine');
    const room = fuelTank(t.obj) - fuelOf(t.obj); if (room <= 0) return fail('The tank is full');
    const n = 1; removeFromSlot(state.inventory, slotIndex, n);   // Build 171: a can a click, so you pour what you mean to
    t.obj.fuel = Math.min(fuelTank(t.obj), fuelOf(t.obj) + n); state.pipeRev = (state.pipeRev || 0) + 1; state.lineRev = (state.lineRev || 0) + 1;
    { const now = t.obj.fuel; if (t.obj.kind === 'fueltank') tankTick(state); return { ok: true, msg: '', float: `+1 can · ${fuelText(now)} / ${fuelTank(t.obj)}`, fuel: t.obj.fuel }; }
  }
  if (item.kind === 'belt') {
    if (!isCleared(state.world, x, y) || t.t !== 'grass') return fail('Belt goes on clear ground');
    if (t.tilled || t.crop) return fail(t.crop ? 'A plant grows there' : 'Not through a bed: flatten it first');
    if (t.obj && t.obj.kind !== 'sprinkler') return fail('Something stands there');   // Build 170: a sprinkler (and a tower on it) stands on a post the belt runs under
    if (t.belt && (item.level || 0) > beltTier(t)) {   // Build 217: a better belt laid over a worse one replaces it; the old one comes back
      const old = { kind: 'belt', qty: 1, ...(beltTier(t) ? { level: beltTier(t) } : {}) }; removeFromSlot(state.inventory, slotIndex, 1);
      if (addItem(state.inventory, old)) addItem(state.chest, old);
      t.bt = item.level; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: CONFIG.power.belt.tiers[item.level].name };
    }
    if (t.belt) return turnBelt(state, x, y);   // Build 183: belt in hand on a belt turns it
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1);
    t.belt = true; t.load = []; t.bdir = layBeltDir(state, x, y); if (item.level) t.bt = item.level; else delete t.bt; state.beltRev = (state.beltRev || 0) + 1;
    return { ok: true, msg: '', float: beltRunning(state, x, y) ? 'Laid' : 'Laid (still)' };
  }
  if (item.kind === 'dcrate') {   // an older save's crate in a pocket: it goes on the gravel like a free one
    if (!state.truck) return fail('The truck has to come first'); if (!inBayOf(state, x, y)) return fail('Crates go on the gravel of the loading bay');
    if (!isCleared(state.world, x, y) || t.t !== 'grass' || t.track || t.tilled || t.crop || t.obj) return fail(t?.crop ? 'A plant grows there' : t?.obj ? 'Something stands there' : t?.tilled ? 'Flatten the bed first' : 'Set it on open grass');
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1);
    t.obj = { kind: 'dcrate', items: [] }; state.beltRev = (state.beltRev || 0) + 1;
    return { ok: true, msg: '', float: 'Set' };
  }
  if (isSorter(item.kind)) {
    if (!t.belt) return fail('It sits on a belt');
    if (t.obj) return fail('Something stands there');
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1);
    t.obj = item.kind === 'splitter' ? { kind: 'splitter', turn: 0 } : item.kind === 'gate' ? { kind: 'gate', keep: 1, swap: false } : { kind: 'filter' }; state.beltRev = (state.beltRev || 0) + 1;
    const outs = splitOutputs(state, x, y);
    return { ok: true, msg: outs.length < 2 ? 'It needs two ways out: belt leading away on two sides' : '', float: 'Set' };
  }
  if ((item.kind === 'picker' || item.kind === 'planter') && isSprinkler(t)) {
    if (!t.line) return fail('Lay power line under the sprinkler first');
    if (stackedOf(t, item.kind)) return fail(`It already has a ${item.kind}`);
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1);
    (t.stack = t.stack || []).push(item.kind === 'planter' ? { kind: 'planter', level: item.level || 0, seeds: [], bags: [] } : { kind: 'picker', level: item.level || 0, held: [] });
    state.lineRev = (state.lineRev || 0) + 1; state.beltRev = (state.beltRev || 0) + 1;
    return { ok: true, msg: machinePowered(state, x, y) ? '' : 'No power yet: the line under it needs a generator', float: 'Stacked' };
  }
  if (item.kind === 'kfloor') {   // Build 242: the kitchen's floor, laid tile by tile like a bed; line and pipe can run under it
    if (t.path) return fail('A path is there: the hoe lifts it');   // Build 791
    if (!(isOwnedFarmland(state.world, x, y) || inYard(state, x, y)) || t.t !== 'grass' || t.track) return fail('Kitchen floor goes on your own clear ground');
    if (t.kfloor) return fail('Already floored'); if (t.tilled || t.crop) return fail('Flatten the bed first'); if (t.obj || t.belt) return fail('Something stands there');
    removeFromSlot(state.inventory, slotIndex, 1); t.kfloor = true; state.lineRev = (state.lineRev || 0) + 1; return { ok: true, msg: '', float: 'Floor' };
  }
  if (STATIONS[item.kind]) {   // Build 242: kitchen stations stand on the kitchen floor
    const ST = STATIONS[item.kind]; if (!t.kfloor && !(ST.anywhere && t.line && t.t === 'grass' && !t.tilled && (isOwnedFarmland(state.world, x, y) || inYard(state, x, y)))) return fail(ST.anywhere ? `The ${ST.name} stands on the kitchen floor, or on power line on your own grass` : `The ${ST.name} stands on the kitchen floor`);   /* Build 643 */
    if (t.obj || t.belt) return fail('Something stands there');
    if (ST.line && !t.line && t.t !== 'shop') return fail(`The ${ST.name} stands on the power line: lay line under the floor`);   // Build 452: the store is wired
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1);
    t.obj = { kind: item.kind, ...ST.make() }; state.lineRev = (state.lineRev || 0) + 1; state.beltRev = (state.beltRev || 0) + 1;
    const says = { sugarworks: 'Load it with root crops, the sweeter the better: it makes sugar while it has power', stove: 'Put crops in the pot, set the heat, and take it off when it sets', dispatch: 'The grocer\'s van empties it every evening', mill: 'Load it with grain: it grinds flour while it has power', crock: 'Start it with sweet fruit: it grows the yeast bread rises on', bowl: 'Flour, water, salt and yeast make a dough here', oven: 'A tray of dough from the mixing bowl goes in here' }[item.kind];
    return { ok: true, msg: ST.line && !machinePowered(state, x, y) ? 'No power yet: the line under it needs a generator' : says, float: 'Set' };
  }
  if (item.kind === 'path' || item.kind === 'lamp') {   // Build 791 (Cillian: paths and lighting first): looks only. A path lies under whatever stands on it; a lamp stands on grass or on a path
    if (!(isOwnedFarmland(state.world, x, y) || inYard(state, x, y)) || t.t !== 'grass' || t.track || t.part || inBayOf(state, x, y) || inVanPadOf(state, x, y)) return fail('Set it on your own clear ground');
    if (t.crop || t.tilled) return fail('Flatten the bed first'); if (t.kfloor && item.kind === 'path') return fail('Kitchen floor is there');
    if (item.kind === 'path') { if (t.path === item.path) return fail('Already laid'); if (t.path) return fail('The hoe lifts the old path first'); t.path = item.path; }
    else { if (t.obj || t.belt) return fail('Something stands there'); if (!canPlaceAt(state, x, y)) return fail('Not where you stand'); t.obj = { kind: 'lamp', lamp: item.lamp }; }
    removeFromSlot(state.inventory, slotIndex, 1); state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: item.kind === 'path' ? 'Laid' : 'Set' };
  }
  if (item.kind === 'easel') {   // Build 768: a picture stand, as the stock board stands
    if (!(isOwnedFarmland(state.world, x, y) || inYard(state, x, y)) || t.t !== 'grass' || t.track || t.tilled || t.crop || t.obj || t.belt || t.part) return fail(t.obj ? 'Something stands there' : 'Set it on your own clear ground');
    removeFromSlot(state.inventory, slotIndex, 1); t.obj = { kind: 'easel', pic: null }; state.lineRev = (state.lineRev || 0) + 1; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: 'Click it with a picture in your hand', float: 'Set' };
  }
  if (item.kind === 'stockboard') {   // Build 734: the stock board, anywhere on your own clear ground
    if (!(isOwnedFarmland(state.world, x, y) || inYard(state, x, y)) || t.t !== 'grass' || t.track || t.tilled || t.crop || t.obj || t.belt) return fail(t.obj ? 'Something stands there' : 'Set it on your own clear ground');
    removeFromSlot(state.inventory, slotIndex, 1); t.obj = { kind: 'stockboard' }; state.lineRev = (state.lineRev || 0) + 1; return { ok: true, msg: 'Click it for your animals: how many, how long their feed lasts, where each one lives', float: 'Set' };
  }
  if (item.kind === 'ksign') {   // Build 242: the Kitchen supplies sign, anywhere on your land
    if (!(isOwnedFarmland(state.world, x, y) || inYard(state, x, y)) || t.t !== 'grass' || t.track || t.tilled || t.crop || t.obj || t.belt) return fail(t.obj ? 'Something stands there' : 'Set it on your own clear ground');
    removeFromSlot(state.inventory, slotIndex, 1); t.obj = { kind: 'ksign' }; state.lineRev = (state.lineRev || 0) + 1; return { ok: true, msg: 'Click it for Kitchen supplies', float: 'Set' };
  }
  if (item.kind === 'pusher') {   // Build 198: on powered line, on the bay's gravel
    if (t.obj) return fail('Something stands there');
    if (!t.line || !(inBayOf(state, x, y) || inVanPadOf(state, x, y))) return fail(PUSHER_WHERE);
    if (t.belt) return fail('Not on the belt: beside it');
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1);
    t.obj = { kind: 'pusher' }; state.lineRev = (state.lineRev || 0) + 1;
    return { ok: true, msg: machinePowered(state, x, y) ? 'Set a crate against it: each one that fills goes onto the ' + (inVanPadOf(state, x, y) ? 'van' : 'truck') : 'No power yet: the line under it needs a generator', float: 'Set' };
  }
  if (item.kind === 'cask') {   // Build 657: an empty cask set down, on open ground or the cave floor
    if (t.t === 'cave') { const r = caveCanShelf(state, x, y); if (!r.ok) return r; if (!inReach(state, x, y)) return fail('Too far'); }
    else if (!canPlaceAt(state, x, y)) return fail(t.obj ? 'Something stands there' : 'Set the cask on open ground within reach');
    removeFromSlot(state.inventory, slotIndex, 1); t.obj = { kind: 'cask', qty: 1 }; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: 'Set down' };
  }
  if (item.kind === 'presents') {   // Build 644: a look, on any open grass of yours
    if (!canPlaceAt(state, x, y) || !(isOwnedFarmland(state.world, x, y) || inYard(state, x, y))) return fail(t.obj ? 'Something stands there' : 'Set the presents on your own open grass');
    removeFromSlot(state.inventory, slotIndex, 1); t.obj = { kind: 'presents' }; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: 'Set down' };
  }
  if (item.kind === 'picker' || item.kind === 'hopper' || item.kind === 'dryer' || item.kind === 'planter' || item.kind === 'coverrail' || item.kind === 'xmastree') {   // 623: the Christmas tree
    if (!t.line || t.obj) return fail(t.obj ? 'Something stands there' : item.kind === 'coverrail' ? 'A cover rail stands on the power line' : item.kind === 'xmastree' ? 'The Christmas tree stands on the power line' : `A ${item.kind} stands on the power line`);
    if (t.belt) return fail('Not on the belt: beside it');
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1);
    t.obj = item.kind === 'xmastree' ? { kind: 'xmastree' } : item.kind === 'coverrail' ? { kind: 'coverrail', covers: 0 } : item.kind === 'dryer' ? { kind: 'dryer', level: item.level || 0, held: [], out: [], doing: null } : item.kind === 'planter' ? { kind: 'planter', level: item.level || 0, seeds: [], bags: [] } : item.kind === 'picker' ? { kind: 'picker', level: item.level || 0, held: [] } : { kind: item.kind, held: [] }; state.lineRev = (state.lineRev || 0) + 1;
    if (item.kind === 'xmastree') return { ok: true, msg: machinePowered(state, x, y) ? 'Lit: its lights run while the line has power' : 'Dark for now: it lights up when the line does', float: 'Set' };   // Build 623
    const beltBy = N4.some(([dx, dy]) => tileAt(state.world, x + dx, y + dy)?.belt);
    return { ok: true, msg: machinePowered(state, x, y) ? item.kind === 'coverrail' ? 'Load it with bed covers: it lays them over the beds around it when the weather turns' : item.kind === 'planter' ? 'Load it with seeds, and bags if you have them: it plants the empty beds around it. P shows what every planter sows' : beltBy ? '' : item.kind === 'picker' ? 'Lay belt beside it to a hopper, or empty it by hand' : item.kind === 'dryer' ? 'Run belt to it, or load it by hand; belt leading away carries what it dries' : 'Run belt to it from the pickers' : linePowered(state, x, y) ? 'No power: the generator runs all it can' : 'Dead: no generator on this line', float: 'Set' };
  }
  if (item.kind === 'pipe') {   // on open ground, or under a bed: the bed stays a bed
    if (!isCleared(state.world, x, y) || t.t !== 'grass' || t.track) return fail('Pipe goes on clear ground');
    if (t.pipe) return fail('Pipe is already laid here');
    if (!spend(state, E.place)) return fail('Too tired');
    removeFromSlot(state.inventory, slotIndex, 1);
    t.pipe = true; state.pipeRev = (state.pipeRev || 0) + 1;
    return { ok: true, msg: '', float: (pipeFed(state, x, y) ? `Laid (${headAt(state, x, y)})` : 'Laid (dry)') + (t.tilled ? ' under the bed' : '') };
  }
  return harvestOrInspect(state, t, x, y);
}
// Build 322: seeing to what a growing plant wants: the weed pulled or the bugs picked off. It grows on a little at once, and
// each time counts toward a star at harvest.
export function tendCrop(state, x, y) {
  if (!inReach(state, x, y)) return fail('Too far');
  { const A = cropAnchor(state, x, y); if (A) { x = A.x; y = A.y; } }   /* Build 567 */
  const t = tileAt(state.world, x, y), c = t?.crop, TD = CONFIG.tend; if (!c?.need || c.dead) return fail('');
  if (!spend(state, TD.energy)) return fail('Too tired');
  const was = c.need; delete c.need; delete c.needAt; c.tends = Math.min(TD.maxTends, (c.tends || 0) + 1); c.growth = Math.min(99.9, c.growth + TD.growth);
  state.stats.tended = (state.stats.tended || 0) + 1;
  return { ok: true, msg: '', float: 'Weeded', need: was };
}
function harvestOrInspect(state, t, x, y) {
  if (t.crop && !t.crop.dead && t.crop.growth >= 100) return harvest(state, t, x, y);
  return fail('');
}

// Turn a waterlogged bed with the hoe: lets the water out, nothing else changes.
export function drainSoil(state, x, y) {
  const t = soilOf(state, tileAt(state.world, x, y));
  if (!t?.tilled) return fail('Only a bed can be turned');
  if (moistureOf(t) <= CONFIG.soil.soggyAbove) return fail('Not waterlogged');
  if (!spend(state, hoeEnergy(state))) return fail('Too tired');
  t.moisture = Math.max(0, moistureOf(t) - CONFIG.weather.drainPerTurn);
  return { ok: true, msg: '', float: 'Drained' };
}
// What a ripe plant gives: fruits by the count gene, fertiliser yield and stars, less when it has started to rot.
// Build 393: fruit picked before its peak ripens in a chest overnight (the porch chest or a field chest), and gains the
// star the peak would have given
export function ripenInChests(state) {
  let n = 0; for (const inv of [state.chest, ...chestTiles(state).map(c => c.t.obj)]) for (const it of inv?.slots || []) if (it?.kind === 'crop' && it.u) { delete it.u; it.q = Math.min(CONFIG.crop.starMax, (it.q || 0) + 1); n += it.qty || 1; }
  return n;
}
export function harvestYield(state, t, x, y) {
  const c = t.crop, sp = state.species[c.speciesId];
  if (c.left) {   // Build 771: a tree half picked: what is still on it. Build 792: it goes on ripening, and rotting, with the tree
    const { of: _of, ...L } = c.left; if (L.u && ripeness(state, c) >= 1) { delete L.u; L.q = Math.min(CONFIG.crop.starMax, (L.q || 0) + 1); }
    const rl = rotFactor(state, c); if (rl < 0.5) L.qty = Math.max(1, Math.round(L.qty * rl * 2)); return L;
  }
  const r = makeRng(state.seed ^ hashString(`${x},${y},${state.minutes},${state.stats.harvests}`));
  const f = t.fert?.stats || {};
  const g = sp.genome;
  const beds = bedsOf(c); let count = g.count * beds;   /* Build 567: a 2×2 tree bears four times the fruit */
  if (f.yield) { const more = f.yield * 3 * beds; count += Math.floor(more); if (r.chance(more % 1)) count++; }   /* Build 765: and the bag feeds all four beds */
  let q = f.quality ? Math.min(3, Math.floor(f.quality * 4) + (r.chance((f.quality * 4) % 1) ? 1 : 0)) : 0;
  if (c.bruised) { if (q) q = Math.max(0, q - c.bruised); else count = Math.max(1, count - c.bruised); }   // hail (Build 113): a star off, or one of the yield
  if (c.tends) { if (q < CONFIG.crop.starMax && r.chance(Math.min(1, c.tends * CONFIG.tend.starPerTend))) q++; c.tends = 0; }   // Build 322: a plant seen to by hand; counted again from nothing if it regrows
  if (q < CONFIG.crop.starMax && atPeak(state, c)) q++;
  { const cl = cleanShare(c); if (cl > 0) { const extra = count * CONFIG.clean.yield * cl; count += Math.floor(extra); if (r.chance(extra % 1)) count++; } }   // Build 349: grown on clean water, more of it   // Build 346: fruit picked at its peak (Build 347: the bag stops at three stars; tending and the peak go on to four)
  const rot = rotFactor(state, c);
  if (rot < 0.5) count = Math.max(1, Math.round(count * rot * 2));
  return { kind: 'crop', species: sp.id, q, qty: count, ...(ripensOf(state, sp) && rot >= 1 && ripeness(state, c) < 1 ? { u: 1 } : {}) };   // Build 356: picked before its peak, it looks it
}
// After the fruit is taken: a regrowing plant drops back, anything else is gone. The harvest spends the fertiliser
// either way: one bag, one harvest, so a regrowing bed wants a fresh bag each time.
export function clearReaped(t, g, way = false, state = null, x = 0, y = 0) { if ((g.regrow || hasCorm(g)) && !way) {   /* Build 463: a corm regrows */ t.crop.growth = CONFIG.crop.regrowResetTo; t.crop.ripeAt = null; t.crop.bruised = 0; delete t.crop.left; t.crop.cs = 0; t.crop.ch = 0; } else { if (state) unlinkParts(state, x, y, t.crop); t.crop = null; } t.fert = null; }
// Build 792: how much of its fruit a half-picked tree still has, 0 to 1, for the picture
export const leftShare = (state, c) => c?.left ? Math.min(1, c.left.qty / Math.max(1, c.left.of || (speciesOfCrop(state, c)?.genome.count || 1) * bedsOf(c))) : 1;
export function harvest(state, t, x, y) {
  const c = t.crop, sp = state.species[c.speciesId];
  if (!spend(state, CONFIG.energy.harvest)) return fail('Too tired');
  today(state).harvested++;
  const produce = harvestYield(state, t, x, y), count = produce.qty;
  // Build 93: all of it or none of it, so nothing is lost; what doesn't fit your pockets goes in the barrow you're pushing
  const B = state.barrow?.held ? state.barrow.slots : null, fitP = roomFor(state.inventory, produce), fitB = B ? roomFor(B, produce) : 0;
  if (bedsOf(c) > 1 && fitP + fitB > 0 && fitP + fitB < count) {   // Build 771 (Cillian: could not harvest a tree): 32 cherries and room for 24: take what fits, the rest stays on the tree
    if (fitP) addItem(state.inventory, { ...produce, qty: fitP }); if (fitB) addItem(B, { ...produce, qty: fitB });
    const got = fitP + fitB, rest = count - got; c.left = { ...produce, qty: rest, of: Math.max(rest, c.left?.of || count) }; tally(state, sp.id, 'harvested', got); tallyStars(state, produce.q, got); takeCO2(state, sp, got);
    return { ok: true, msg: `${rest} still on the tree: make room and pick again`, float: `+${got} ${sp.name}${fitB ? ' (' + fitB + ' in the barrow)' : ''}`, species: sp.id, count: got };
  }
  if (count && fitP + fitB < count) { state.energy += CONFIG.energy.harvest * workMul(state); return fail(fitP + fitB ? `Pockets full: room for ${fitP + fitB} of the ${count}` : `Pockets full: no pocket for ${sp.name}${produce.q ? ' of that grade' : ''}. Each kind and grade takes its own`); }
  const toP = Math.min(count, fitP), leftP = count - toP; if (toP) addItem(state.inventory, { ...produce, qty: toP }); if (leftP) addItem(B, { ...produce, qty: leftP });
  state.stats.harvests++; tally(state, sp.id, 'harvested', count); tallyStars(state, produce.q, count); takeCO2(state, sp, count);
  c.harvests++;
  clearReaped(t, sp.genome, (sp.genome.regrow || hasCorm(sp.genome)) && makesWay(state, x, y, sp.id), state, x, y);   // Build 253
  let corm = false; if (hasCorm(sp.genome) && hashString(`corm${x},${y},${state.minutes}`) % 1000 < CONFIG.genetics.corm.drop * 1000) { corm = !addItem(state.inventory, { kind: 'seed', species: sp.id, qty: 1 }) || !addItem(state.chest, { kind: 'seed', species: sp.id, qty: 1 }); }   // Build 463: now and then a corm to plant (to the porch chest if your pockets are full)
  const got = count - leftP;
  return { ok: true, msg: corm ? `A corm came up with it: plant it for another bed of ${sp.name}` : '', float: `+${count} ${sp.name}${corm ? ' and a corm' : ''}${leftP ? ' (' + leftP + ' in the barrow)' : ''}`, species: sp.id, count, corm };
}

// ---------- carrying objects ----------
export const objectPos = (state, key) => state.objects?.[key] || BUILDINGS[key] || null;
export function pickUp(state, key) {
  if (state.carrying) return fail('Hands full');
  if (!MOVABLE.includes(key)) return fail('');
  if (key === 'seedrack' && state.seedRack.trays.some(t => t.item)) return fail('Take what is on the trays first');
  if (key === 'bench' && (state.breeder.running || state.breeder.queue || state.breeder.a || state.breeder.b)) return fail('Empty the bench first');
  if (key === 'dcrate') return pickUpCrate(state, x, y);
  if (key === 'compost' && (state.compost.inputs.length || state.compost.running || state.compost.ready)) return fail('Empty the bin first');
  const pos = objectPos(state, key), t = pos && tileAt(state.world, pos.x, pos.y);
  if (t) t.t = 'grass';
  state.carrying = key;
  return { ok: true, msg: '' };
}
// A field chest is lifted with what is in it and carried like the bench; it goes back down with placeObject.
export function pickUpChest(state, x, y) {
  if (state.carrying) return fail('Hands full');
  const t = tileAt(state.world, x, y); if (!isChest(t)) return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  state.carriedChest = t.obj; t.obj = null; state.carrying = 'chest'; state.beltRev = (state.beltRev || 0) + 1;
  return { ok: true, msg: '' };
}
// Build 196: a dryer, or a seed rack or compost bin bought after the first, lifts like a chest: hold on it and it comes up
// with what is in it, to be set down again (a dryer on power line). state.carriedThing is the object itself.
// Build 786: Cups that stood on a stable go to the farm chest, or a pocket, to be set on a tile; with no room they wait there and are tried again
export function homeCups(state) {
  for (const t of state.world?.tiles || []) { const o = t.obj; if (!o?.cups?.length) continue; o.cups = o.cups.filter(c => { const it = { kind: 'cup', qty: 1, season: c.season, name: c.name, sk: c.sk }, to = [state.chest, state.inventory].find(v => v?.slots && hasRoom(v, it)); if (to) addItem(to, it); return !to; }); if (!o.cups.length) delete o.cups; }
}
export const LIFTS = ['cup', 'lamp', 'easel', 'tub', 'xmastree', 'presents', 'cask', 'coop', 'barn', 'stable', 'churn', 'mashtun', 'copper', 'cheesevat', 'icemachine', 'feeder', 'dryer', 'seedrack', 'compostbin', 'breedbench', 'pusher', 'stove', 'dispatch', 'ksign', 'stockboard', 'sugarworks', 'fueltank', 'mill', 'crock', 'bowl', 'oven', 'cutboard', 'caketable', 'fridge', 'freezer', 'kettle', 'packer', 'mixer', 'proofer', 'tunnel', 'vat', 'chopper', 'stockpot', 'piefill'];   // Build 244: the kitchen's pieces too; Build 247: the fuel tank, fuel and all
// Build 619: what the forks take: the hoe's things and the machines that stand on the farm. The forks took any object but a
// few, so a barn's or stable's part tiles came up as a part with no picture, and the farm would not draw (Cillian's crash);
// a barn lifted by its top-left tile left its three parts behind. Now any of the four tiles lifts the building, as with the hoe
export const FORK_LIFTS = new Set([...LIFTS, 'generator', 'picker', 'planter', 'hopper', 'dryer', 'splitter', 'gate', 'sprinkler', 'pump', 'desal', 'cistern', 'solar', 'battery', 'coverrail']);
export function pickUpThing(state, x, y) {
  if (state.carrying) return fail('Hands full');
  { const A = barnAnchor(state, x, y) || stableAnchor(state, x, y); if (A) { x = A.x; y = A.y; } }   // Build 467: any of a barn's four tiles lifts the barn (477: a stable's too)
  const t = tileAt(state.world, x, y); if (!LIFTS.includes(t?.obj?.kind)) return fail('');
  if (!inReach(state, x, y) && !((t.obj.kind === 'barn' && t.obj.big) || t.obj.kind === 'stable') && !BARN_TILES.some(([dx, dy]) => inReach(state, x + dx, y + dy))) return fail('Too far');
  if (t.obj.kind === 'stable' && t.obj.horses?.length) return fail('Horses are in it: ride them out, or lift them with the forklift, first');   // Build 477
  if (t.obj.kind === 'stove' || t.obj.kind === 'oven') t.obj.heat = 0;   // Build 244: lifted, it comes off the heat
  state.carriedThing = t.obj; t.obj = null; clearBarnParts(state, x, y); clearStableParts(state, x, y); state.carrying = 'thing';
  state.beltRev = (state.beltRev || 0) + 1; state.lineRev = (state.lineRev || 0) + 1;
  return { ok: true, msg: '' };
}
// A chest's label (Build 106): the player's own, like a sign in Minecraft: a name, an item set beside it to show, or both.
// None until you make one. chest.label = { text, item }; works for the porch chest and field chests alike.
export const LABEL_MAX = 7;   // what fits on one line across a chest's lid with a gap to the next chest
export const cleanLabel = text => String(text || '').toUpperCase().replace(/[^0-9A-Z$+\-.: !%/',()]/g, '').slice(0, LABEL_MAX);
export function chestLabel(chest) { const l = chest?.label; return l && (l.text || l.item) ? l : null; }
export function setChestLabel(chest, { text, item } = {}) {
  const l = { ...(chest.label || {}) };
  if (text !== undefined) l.text = cleanLabel(text).trim() ? cleanLabel(text) : '';
  if (item !== undefined) { if (item) { const { qty, ...look } = item; l.item = look; } else delete l.item; }
  chest.label = l.text || l.item ? l : undefined;
}
// The model farm only (Build 105): park another size of truck to try it. Crates past the new bed's room go back to the bay.
export function demoTruck(state, level) {
  if (!state.truck) return fail('No truck');
  const big = truckSpot(CONFIG.truck.tiers.length - 1);   // a smaller truck gives back the ground the longer one stood on
  for (let y = big.y; y < big.y + big.h; y++) for (let x = big.x; x < big.x + big.w; x++) { const t = tileAt(state.world, x, y); if (t && t.t === 'truck' && !isTruckTile(x, y, level)) t.t = 'grass'; }
  state.truck.level = level; parkTruck(state);
  const room = truckSlots(state); if (state.truck.bed.length > room) state.truck.bed.length = room;
  return { ok: true, msg: `${CONFIG.truck.tiers[level].name} parked` };
}
// Where the sign to the market stands: the bay's corner, or where an older farm still has it (see migrate)
export function roadSignPos(state) { const R = BUILDINGS.roadsign, t = tileAt(state.world, 41, 30); return t?.t === 'roadsign' && tileAt(state.world, R.x, R.y)?.t !== 'roadsign' ? { x: 41, y: 30, w: 1, h: 1 } : R; }
export const chestSlots = level => CONFIG.chest.field.tiers[Math.min(CONFIG.chest.field.tiers.length - 1, level || 0)].slots;
export function canPlaceAt(state, x, y) {
  const t = tileAt(state.world, x, y);
  if (!t || t.t !== 'grass' || t.tilled || t.crop || t.obj || t.track || !isCleared(state.world, x, y)) return false;
  const p = state.player; if (Math.floor(p.x) === x && Math.floor(p.y) === y) return false;
  if (rollerKeepClear(state, x, y)) return false;   // Build 421: not on the rollers
  return inReach(state, x, y);
}
// Build 367: a crate can also stand on the track, where it is handy for the truck's tailgate, but never where a truck parks
export const underTruck = (state, x, y) => loadBays(state).some(b => { const T = truckSpotOf(state, b); return x >= T.x && x < T.x + T.w && y >= T.y && y < T.y + T.h; });
export function crateSpot(state, x, y) {
  if (canPlaceAt(state, x, y)) return true; const t = tileAt(state.world, x, y), p = state.player;
  return !!t?.track && !t.obj && !t.belt && !t.crop && !underTruck(state, x, y) && !(Math.floor(p.x) === x && Math.floor(p.y) === y) && inReach(state, x, y);
}
export function placeObject(state, x, y) {
  const key = state.carrying; if (!key) return fail('Nothing to place');
  if (meadowOnly(state, x, y, key === 'thing' ? state.carriedThing?.kind : key)) return fail(MEADOW_SAYS);   // Build 722
  if (key === 'thing' && state.carriedThing?.kind === 'tub' && tileAt(state.world, x, y)?.t === 'pond') { if (!inReach(state, x, y)) return fail('Too far'); return releaseTub(state, x, y); }   // Build 723: a tub let into a pond
  if (key === 'thing') { const t = tileAt(state.world, x, y), o = state.carriedThing;   // Build 196: a dryer goes back on power line, a rack or bin on open grass
    if (o?.kind === 'cask' && t?.obj?.kind === 'cshelf') return shelfPutCask(state, x, y);   /* Build 657: onto the shelf from your arms */
    if (o?.kind === 'cask' && t?.t === 'cave') { const r = caveCanShelf(state, x, y); if (!r.ok) return r; if (!inReach(state, x, y)) return fail('Too far'); t.obj = o; state.carriedThing = null; state.carrying = null; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '' }; }   /* Build 657: on the cave floor */
    if (!canPlaceAt(state, x, y) || t.belt) return fail(t?.tilled && !t.crop && !t.obj ? 'Not on a bed' : 'Not here');
    if (o?.kind === 'dryer' && !t.line) return fail('The dryer stands on power line');
    if (o?.kind === 'xmastree' && !t.line) return fail('The Christmas tree stands on power line');   // Build 623
    if (o?.kind === 'pusher' && (!t.line || !(inBayOf(state, x, y) || inVanPadOf(state, x, y)))) return fail(PUSHER_WHERE);
    if (o?.kind === 'fueltank' && !(isOwnedFarmland(state.world, x, y) || inYard(state, x, y) || isCleared(state.world, x, y))) return fail('Set it on your own land');
    if (o?.kind === 'fueltank') { const sp = tankSpot(state, x, y); if (!sp.ok) return fail(sp.msg); }
    if (STATIONS[o?.kind] && !t.kfloor && !(STATIONS[o.kind].anywhere && t.line)) return fail(STATIONS[o.kind].anywhere ? `The ${STATIONS[o.kind].name} stands on the kitchen floor or on power line` : `The ${STATIONS[o.kind].name} stands on the kitchen floor`);   // Build 244 (643: the fridge and freezer on line out on the farm)
    if (STATIONS[o?.kind]?.line && !t.line) return fail(`The ${STATIONS[o.kind].name} stands on the power line: lay line under the floor`);
    if (o?.kind === 'barn' && !barnFits(state, x, y, (qx, qy, q) => q && !q.belt && (qx === x && qy === y ? canPlaceAt(state, qx, qy) : q.t === 'grass' && !q.tilled && !q.crop && !q.obj && !q.track && isCleared(state.world, qx, qy) && !(Math.floor(state.player.x) === qx && Math.floor(state.player.y) === qy) && !rollerKeepClear(state, qx, qy)))) return fail('The barn takes four tiles: this one and right and below');   // Build 467
    if (o?.kind === 'stable' && !stableFits(state, x, y, (qx, qy, q) => q && !q.belt && (qx === x && qy === y ? canPlaceAt(state, qx, qy) : q.t === 'grass' && !q.tilled && !q.crop && !q.obj && !q.track && isCleared(state.world, qx, qy) && !(Math.floor(state.player.x) === qx && Math.floor(state.player.y) === qy) && !rollerKeepClear(state, qx, qy)))) return fail('The stable takes four tiles: this one and right and below');   // Build 477
    t.obj = o; if (o?.kind === 'barn') setBarnParts(state, x, y); if (o?.kind === 'stable') setStableParts(state, x, y); state.carriedThing = null; state.carrying = null; state.beltRev = (state.beltRev || 0) + 1; state.lineRev = (state.lineRev || 0) + 1;
    return { ok: true, msg: '' };
  }
  if (!(key === 'dcrate' ? crateSpot(state, x, y) : canPlaceAt(state, x, y))) { const t = tileAt(state.world, x, y); return fail(key === 'dcrate' && t?.track && underTruck(state, x, y) ? 'That is where the truck parks' : t?.tilled && inReach(state, x, y) && !t.crop && !t.obj ? (key === 'chest' && t.line ? 'Not on a bed. Run the line one tile out onto grass and set the chest there' : 'Not on a bed') : 'Not here'); }   // Build 188: say why
  if (key === 'dcrate') { tileAt(state.world, x, y).obj = state.carriedCrate || { kind: 'dcrate', items: [] }; state.carriedCrate = null; state.carrying = null; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '' }; }
  if (key === 'chest') { tileAt(state.world, x, y).obj = state.carriedChest || { kind: 'chest', level: 0, slots: new Array(chestSlots(0)).fill(null) }; state.carriedChest = null; state.carrying = null; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '' }; }
  tileAt(state.world, x, y).t = key;
  state.objects[key] = { x, y }; state.beltRev = (state.beltRev || 0) + 1;
  state.carrying = null;
  return { ok: true, msg: '' };
}

// ---------- seed rack ----------
// Seeds come from produce left to dry on the rack (seed saving), never from harvesting directly.
// The time cost of a species, for the cards. What one bed earns per game day if it is replanted as soon as it ripens:
// harvests a day = the day's growing time (full speed by day, nightGrowth at night) over the ripening time, where a
// regrowing plant drops back to regrowResetTo after each pick so its later cycles are shorter. Water: pours a day to
// keep a bed in the growing range on an average day, from daytime evaporation, the night's drying and what the plant drinks.
export function bedRatePerDay(state, sp) {
  const g = sp.genome, cycle = growRealMinutes(g) * (g.regrow || hasCorm(g) ? 1 - CONFIG.crop.regrowResetTo / 100 : 1);
  const dayMinutes = CONFIG.time.dayRealSeconds / 60, nightHours = 24 - (20 - CONFIG.time.wakeHour);
  const growingDay = dayMinutes * ((24 - nightHours) + nightHours * CONFIG.crop.nightGrowth) / 24;
  return salePrice(state, { species: sp.id }) * g.count * growingDay / Math.max(0.1, cycle);
}
export function poursPerDay(g) {
  const S0 = CONFIG.soil, W = CONFIG.weather, dayHours = 20 - CONFIG.time.wakeHour;
  const evap = S0.evaporationPerHour * (W.evapBase - 0.45 * W.evapSpan) * dayHours;   // a middling day's humidity
  const drink = S0.uptakePerHour * g.thirst * 0.65 * 24;
  const shift = S0.thirstShift * (0.5 - g.thirst);                                 // low-thirst plants read the bed wetter: one less pour's worth over the day
  return Math.max(0.5, Math.round((evap + S0.nightDry + drink - shift) / S0.waterPerPour * 2) / 2);
}
// Build 195: more than one seed rack and compost bin. The first stays as it always was (state.seedRack, state.compost, on
// its own tile); each one bought after is an object on a grass tile with its own trays or heap. What you buy for one (a
// tray, Drying tray II, a bigger bin) counts for all of them.
export const rackAt = (state, t) => t?.obj?.kind === 'seedrack' ? t.obj : t?.t === 'seedrack' ? state.seedRack : null;
export const binAt = (state, t) => t?.obj?.kind === 'compostbin' ? t.obj : t?.t === 'compost' ? state.compost : null;
const OBJ_TILES = new WeakMap();   // the extras' places, found again only when something is set down or lifted
export const objTiles = (state, kind) => {
  const w = state.world, rev = `${state.beltRev || 0}:${state.lineRev || 0}:${state.pipeRev || 0}`; let c = OBJ_TILES.get(w); if (!c || c.rev !== rev) OBJ_TILES.set(w, c = { rev, by: {} });
  if (!c.by[kind]) { const out = []; for (let i = 0; i < w.tiles.length; i++) if (w.tiles[i].obj?.kind === kind) out.push({ x: i % w.w, y: Math.floor(i / w.w), t: w.tiles[i] }); c.by[kind] = out; }
  return c.by[kind].filter(e => e.t.obj?.kind === kind);
};
export function allRacks(state) { const R = objectPos(state, 'seedrack'), main = R && tileAt(state.world, R.x, R.y)?.t === 'seedrack' ? [{ x: R.x, y: R.y, rack: state.seedRack, main: true }] : []; return [...main, ...objTiles(state, 'seedrack').map(({ x, y, t }) => ({ x, y, rack: t.obj }))]; }
export function allBins(state) { const C = objectPos(state, 'compost'), placed = !!C && tileAt(state.world, C.x, C.y)?.t === 'compost'; return [{ x: placed ? C.x : null, y: placed ? C.y : null, cp: state.compost, main: true }, ...objTiles(state, 'compostbin').map(({ x, y, t }) => ({ x, y, cp: t.obj }))]; }   // the first always (its heap works even mid-carry); x null when it isn't standing anywhere
export const placedBins = state => allBins(state).filter(B => B.x != null);
export const newRack = state => ({ kind: 'seedrack', trays: state.seedRack.trays.map(() => ({ item: null, readyAt: null, startedAt: null })) });
// Build 762 (Cillian): another breeding bench, the same way. A second glass counts for every bench
export const newBench = () => ({ kind: 'breedbench', a: null, b: null, running: null, lastResult: null, result: null });
export const benchAt = (state, t) => t?.obj?.kind === 'breedbench' ? t.obj : t?.t === 'bench' ? state.breeder : null;
export function allBenches(state) { const P = objectPos(state, 'bench'), main = P && tileAt(state.world, P.x, P.y)?.t === 'bench' ? [{ x: P.x, y: P.y, bench: state.breeder, main: true }] : []; return [...main, ...objTiles(state, 'breedbench').map(({ x, y, t }) => ({ x, y, bench: t.obj }))]; }
export const newBin = () => ({ kind: 'compostbin', inputs: [], running: null, ready: null, readyCount: 0 });
export const extraCount = (state, kind) => objTiles(state, kind).length + [state.inventory, state.chest, ...chestTiles(state).map(c => c.t.obj)].reduce((n, inv) => n + (inv?.slots || []).reduce((m, it) => m + (it?.kind === kind ? it.qty : 0), 0), 0);
export const seedsFromProduce = sp => sp.sterile || hasCorm(sp.genome) ? 0 : Math.max(CONFIG.seedRack.minSeeds, Math.round(sp.genome.count * CONFIG.seedRack.seedsPerFruit));
// The range a produce can dry into (shown before the seeds are counted), and how long it takes.
export function seedRange(sp) {
  if (sp.sterile || hasCorm(sp.genome)) return [0, 0];
  const R = CONFIG.seedRack, mid = sp.genome.count * R.seedsPerFruit;
  return [Math.max(R.minSeeds, Math.round(mid * (1 - R.seedVariance))), Math.max(R.minSeeds, Math.round(mid * (1 + R.seedVariance)))];
}
export const dryHoursFor = (sp, state = null) => CONFIG.seedRack.dryHours * (0.7 + sp.genome.size * 0.6) * (0.8 + sp.genome.thirst * 0.4) / (state?.seedRack?.level ? CONFIG.seedRack.tray2.speed : 1);   // Build 188: Drying tray II
export const trayReady = (state, t) => !!t.item && state.minutes >= t.readyAt;
export const seedRackReady = (state, rack = state.seedRack) => rack.trays.some(t => trayReady(state, t));
export const activeTray = (state, rack = state.seedRack) => rack.trays.find(t => t.item) || null;     // the one drawn on the rack
// Build 618: one tray, from the panel: its seeds if dry, else its crop back
export function takeTray(state, rack, k) { const R = rack.trays[k]; if (!R?.item) return fail('An empty tray'); if (trayReady(state, R)) { const sp = state.species[R.item.species], n = R.item.seeds ?? seedsFromProduce(sp), left = addItem(state.inventory, { kind: 'seed', species: sp.id, qty: n }); if (left === n) return fail('Pockets full'); if (left) { R.item.seeds = left; return { ok: true, msg: 'Pockets full', float: `+${n - left} seeds`, seeds: n - left }; } R.item = null; R.readyAt = null; R.startedAt = null; return { ok: true, msg: '', float: `+${n} ${sp.name} seeds`, seeds: n }; } const name = trayBack(state, R); return name ? { ok: true, msg: '', float: `+1 ${name} back, undried` } : fail('Pockets full'); }
export const trayProgress = (state, t) => { const total = Math.max(1, t.readyAt - (t.startedAt ?? t.readyAt - CONFIG.seedRack.dryHours * 60)); return Math.max(0, Math.min(1, 1 - Math.max(0, t.readyAt - state.minutes) / total)); };
export function putOnSeedRack(state, slotIndex, trayIndex = -1, rack = state.seedRack) {
  const trays = rack.trays, it = state.inventory.slots[slotIndex];
  const ti = trayIndex >= 0 ? trayIndex : trays.findIndex(t => !t.item);
  if (ti < 0 || !trays[ti]) { if (!seedRackReady(state, rack)) today(state).trayBusy++; return fail(seedRackReady(state, rack) ? 'Take the seeds first' : 'Every tray is busy'); }
  const R = trays[ti];
  if (R.item) return fail(trayReady(state, R) ? 'Take the seeds first' : 'That tray is busy');
  if (!it || it.kind !== 'crop') return fail('Only produce dries into seeds');
  const sp = state.species[it.species];
  if (sp.sterile) return fail(`${sp.name} is sterile: its seeds are dead`); if (hasCorm(sp.genome)) return fail(`${sp.name} sets no seed: it spreads by its corms, now and then one at harvest`);   // Build 463
  removeFromSlot(state.inventory, slotIndex, 1); startTray(state, ti, sp, it.q || 0, rack);
  return { ok: true, msg: '', float: `${sp.name} drying`, species: sp.id };
}
function startTray(state, ti, sp, q, rack = state.seedRack) {
  const R = rack.trays[ti], r = makeRng(state.seed ^ hashString(`dry${state.minutes}:${sp.id}:${ti}`)), [lo, hi] = seedRange(sp);
  R.item = { species: sp.id, q, seeds: r.int(lo, hi) };   // rolled now, revealed when dry
  R.readyAt = state.minutes + dryHoursFor(sp, state) * 60; R.startedAt = state.minutes;
}
// Build 618 (Cillian: you can take a crop off the rack while it dries): a tray still drying gives its crop back, the drying lost
const trayBack = (state, R) => { const sp = state.species[R.item.species]; if (addItem(state.inventory, { kind: 'crop', species: sp.id, q: R.item.q || 0, qty: 1 })) return null; R.item = null; R.readyAt = null; R.startedAt = null; return sp.name; };
// Take the seeds from every finished tray; none finished, the crops back off every drying tray (618)
export function takeSeeds(state, rack = state.seedRack) {
  const ready = rack.trays.filter(t => trayReady(state, t));
  if (!ready.length) { const drying = rack.trays.filter(t => t.item); if (!drying.length) return fail('Nothing on the rack'); let n = 0; const nm = new Set();
    for (const R of drying) { const name = trayBack(state, R); if (!name) return n ? { ok: true, msg: 'Pockets full', float: `+${n} back` } : fail('Pockets full'); n++; nm.add(name); }
    return { ok: true, msg: '', float: `+${n} ${nm.size === 1 ? [...nm][0] : 'crops'} back, undried` }; }
  let got = 0, names = new Set();
  for (const R of ready) {
    const sp = state.species[R.item.species], n = R.item.seeds ?? seedsFromProduce(sp);
    const left = addItem(state.inventory, { kind: 'seed', species: sp.id, qty: n });
    if (left === n) return got ? { ok: true, msg: 'Pockets full', float: `+${got} seeds`, seeds: got } : fail('Pockets full');
    got += n - left; names.add(sp.name);
    if (left) { R.item.seeds = left; return { ok: true, msg: 'Pockets full', float: `+${got} seeds`, seeds: got }; }
    R.item = null; R.readyAt = null; R.startedAt = null;
  }
  return { ok: true, msg: '', float: `+${got} ${names.size === 1 ? [...names][0] + ' ' : ''}seeds`, seeds: got };
}

// ---------- sprinklers ----------
export const isSprinkler = t => t?.obj?.kind === 'sprinkler';
export const sprinklerTier = obj => CONFIG.sprinkler.tiers[obj?.level || 0];
export const isPipe = t => !!t?.pipe;
// The pipe network: which pipe tiles have an unbroken line back to the well, and how far down the line each one is.
// Walked from the well's four neighbours, cached until a section, sprinkler or pump is laid or picked up (state.pipeRev).
const FED = new WeakMap();
export function pipeNet(state) {
  const w = state.world, rev = state.pipeRev || 0, hit = FED.get(state);
  if (hit && hit.rev === rev && hit.w === w) return hit;
  const set = new Set(), dist = new Map(), idx = (x, y) => y * w.w + x, queue = [];
  const W = BUILDINGS.well, drainExits = new Map();
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const t = tileAt(w, W.x + dx, W.y + dy); if (t?.pipe) { const i = idx(W.x + dx, W.y + dy); set.add(i); dist.set(i, 1); queue.push([W.x + dx, W.y + dy]); } }
  for (let k = 0; k < w.tiles.length; k++) { const o = w.tiles[k].obj; if (o?.kind !== 'drain' || !o.over) continue; const x0 = k % w.w, y0 = (k - x0) / w.w;   // Build 719: an overflowing drain feeds the pipe beside it, like the well
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const t = tileAt(w, x0 + dx, y0 + dy); if (!t?.pipe) continue; const i = idx(x0 + dx, y0 + dy); if (!set.has(i)) { set.add(i); dist.set(i, 1); queue.push([x0 + dx, y0 + dy]); } if (!drainExits.has(i)) drainExits.set(i, k); } }
  while (queue.length) { const [x, y] = queue.shift(), d = dist.get(idx(x, y)); if (broken(state, x, y, 'pipe')) continue; /* 782: the water goes no further */ for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const nx = x + dx, ny = y + dy, t = tileAt(w, nx, ny); if (t?.pipe && !set.has(idx(nx, ny))) { set.add(idx(nx, ny)); dist.set(idx(nx, ny), d + 1); queue.push([nx, ny]); } } }
  const net = { rev, w, set, dist, drainExits, pressure: null, pressureH: null }; FED.set(state, net);
  return net;
}
// linked: an unbroken pipe back to the well. fed: the flow actually reaches it (head above 0).
export const pipeLinked = (state, x, y) => !!tileAt(state.world, x, y)?.pipe && pipeNet(state).set.has(y * state.world.w + x);
export const fedPipes = state => pressure(state).wet;
export const pipeFed = (state, x, y) => !!tileAt(state.world, x, y)?.pipe && pressure(state).wet.has(y * state.world.w + x);
export const headAt = (state, x, y) => pressure(state).head.get(y * state.world.w + x) || 0;
// Pumps: pressure for the line. The well pushes water to `wellFeeds` sprinklers on its own; each running pump on fed
// pipe adds its tier's `feeds`. The windmill stands still in calm air; the engine always runs (and burns fuel at night).
export const isPump = t => t?.obj?.kind === 'pump';
export const pumpTier = obj => obj?.wt ? CONFIG.pump.tower : CONFIG.pump.tiers[obj?.level || 0];
// turning: fuelled and in wind; whether it is in the flow is pressure()'s business
export function pumpRunning(state, t) { if (!isPump(t)) return false; if (state.fault?.kind === 'engine' && tileAt(state.world, state.fault.x, state.fault.y) === t) return false; const tier = pumpTier(t.obj); if (tier.fuelPerDay && !fuelOf(t.obj) && !t.obj.onBat) return false; return true; }   // Build 392: or on its battery
// A windmill in calm air (humidity under its stillBelow) turns slowly: calmHead instead of head.
export const pumpCalm = (state, obj) => { const tier = pumpTier(obj); return tier.stillBelow != null && humidityOf(state) < tier.stillBelow; };
export const pumpHead = (state, obj) => pumpCalm(state, obj) ? pumpTier(obj).calmHead : pumpTier(obj).head;
// Fuel: generators and engines hold cans of it and burn one a night while they run; empty, they stop.
export const burnsFuel = obj => obj?.kind === 'generator' || (obj?.kind === 'pump' && !!pumpTier(obj).fuelPerDay);
export const fuelOf = obj => obj?.fuel || 0;
// Build 210: how many cans a tank holds: a generator's grows with its tier; an engine's is the plain tank
export const fuelTank = obj => obj?.kind === 'fueltank' ? CONFIG.power.fueltank.holds : obj?.kind === 'generator' ? (generatorTier(obj).tank || CONFIG.fuel.tank) : obj?.wt ? CONFIG.pump.tower.tank : CONFIG.fuel.tank;
export const fuelText = n => (Math.round(n * 100) / 100).toString();
// Build 447: the CO2 a picked crop took in as it grew (a crop left to rot in the bed gives it back, so it counts only when picked)
export const cropCO2 = sp => { if (!sp) return 0; const U = CONFIG.uptake, f = sp.genome.family; return weightKg(sp) * (U.dry[f] ?? 0.12) / (U.index[f] ?? U.index.other) * U.perKgDry; };
export function takeCO2(state, sp, n) { const kg = cropCO2(sp) * (n || 0); if (!(kg > 0)) return; const st = state.stats || (state.stats = {}), r = v => Math.round(v * 1000) / 1000, sk = `${Math.floor((dayOf(state) - 1) / CONFIG.seasons.length)}`; st.co2In = r((st.co2In || 0) + kg); if (st.co2InSeason?.k !== sk) st.co2InSeason = { k: sk, kg: 0 }; st.co2InSeason.kg = r(st.co2InSeason.kg + kg); state.co2InDay = r((state.co2InDay || 0) + kg); }
export const co2Text = kg => kg >= 1000 ? `${(kg / 1000).toFixed(kg >= 10000 ? 1 : 2)} tonnes` : `${Math.round(kg)} kg`;   // Build 349
// Build 210: what a generator burns a night: its full burn × how much of its power its line draws, never under the idle share; in quarter cans
export function generatorBurn(state, x, y) { const o = tileAt(state.world, x, y)?.obj, G = generatorTier(o), f = lineNet(state).genLoad?.get(y * state.world.w + x) ?? 0; return Math.ceil(G.fuelPerDay * Math.max(CONFIG.power.generator.idleBurn, Math.min(1, f)) * 4) / 4; }
export function pumpTiles(state) { const w = state.world, out = []; for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { const t = w.tiles[y * w.w + x]; if (isPump(t)) out.push({ x, y, t }); } return out; }
// What the line can run and which sprinklers get it: the nearest to the well first, by pipe distance. Cached with the
// network; recomputed when the day's humidity changes (the windmill).
// The flow: walked from the well outward in order of pipe distance. Each tile gets its head (the tiles of flow
// arriving), a sprinkler on it runs if the head covers its draw and drinks that much, a turning pump standing in the
// flow adds its tier's head, and what is left goes on: one tile costs 1, and a split shares it equally (floor).
// Two runs that rejoin add their shares. Cached with the pipe network; redone when the air changes (windmills).
export function pressure(state) {
  const net = pipeNet(state), h = humidityOf(state);
  if (net.pressure && net.pressureH === h) return net.pressure;
  const w = state.world, idx = (x, y) => y * w.w + x, head = new Map(), on = new Set(), wet = new Set(), pumpsOn = new Set(), filters = new Set(), tanks = new Set(), lab = new Map(), outLab = new Map();   // Build 411: lab, where a tile's water comes from: the tank (T) or the filter (F) it passed last
  let pumps = 0, running = 0, fed = 0;
  const order = [...net.set].sort((a, b) => net.dist.get(a) - net.dist.get(b));
  const next = i => { const x = i % w.w, y = (i - x) / w.w, d = net.dist.get(i), out = []; if (broken(state, x, y, 'pipe')) return out; for (const [dx, dy] of N4) { const k = idx(x + dx, y + dy); if (net.dist.get(k) === d + 1) out.push(k); } return out; };
  // What has to arrive at a tile for everything beyond it to run: its sprinkler's draw, a tile for the step on, and the
  // needs of every branch it feeds; a pump there pays for part of that, but something must still reach it to turn it.
  // Build 308: the pump on a tile: its own, or the water tower any of whose tiles it is (its head joins once, where the water first reaches it)
  const desalOn = i => { const o = w.tiles[i]?.obj; if (o?.kind === 'desal') return o.off ? null : i; if (isBigPart(o)) { const k = idx(o.ax, o.ay), a = w.tiles[k]?.obj; if (a?.kind === 'desal' && isBig(a) && !a.off) return k; } return null; };   // Build 414: a plant's four tiles are one filter
  const pumpOn = i => { const t = w.tiles[i], o = t.obj; if (isPump(t) && !o.wt) return { t, k: i }; if (isWaterTower(o) || isBigPart(o)) { const ax = o.wt ? i % w.w : o.ax, ay = o.wt ? (i - i % w.w) / w.w : o.ay, a = tileAt(w, ax, ay); if (isWaterTower(a?.obj)) return { t: a, k: idx(ax, ay), tower: true }; } return null; }, towers = new Set();
  // Build 786: the water tank on a tile, one or the big one any of whose tiles it is; the tile the water reaches it by; whether its outlet is open
  const cisternOn = i => { const o = w.tiles[i]?.obj; if (o?.kind === 'cistern') return i; if (isBigPart(o)) { const k = idx(o.ax, o.ay); if (w.tiles[k]?.obj?.kind === 'cistern') return k; } return null; }, entries = new Map(), opens = new Map(), tankIn = new Map();
  for (const i of order) { const Q = cisternOn(i); if (Q != null && !entries.has(Q)) entries.set(Q, i); }
  const tankEntry = Q => entries.get(Q), openOf = Q => { if (!opens.has(Q)) { const o = w.tiles[Q].obj, v = tankOpen(o); o.out = v; opens.set(Q, v); } return opens.get(Q); };
  const need = new Map();
  const needOf = i => { if (need.has(i)) return need.get(i); const t = w.tiles[i], out = next(i), P = pumpOn(i); let n = isSprinkler(t) ? sprinklerTier(t.obj).draw : desalOn(i) != null ? CONFIG.clean.desal.draw : 0; if (out.length) n += 1 + out.reduce((a, k) => a + needOf(k), 0); { const Q = cisternOn(i); if (Q != null && tankEntry(Q) === i && openOf(Q)) n = Math.max(1, n - tankBoost(w.tiles[Q].obj)); } if (P && pumpRunning(state, P.t)) n = Math.max(1, n - pumpHead(state, P.t.obj)); need.set(i, n); return n; };   // Build 786: a tank asks for what its line past it needs, less what it adds (it asked for 1, so at a split its branch went short)
  const give = (k, v) => { if (v > 0) head.set(k, (head.get(k) || 0) + v); };
  const exits = order.filter(i => net.dist.get(i) === 1), wellExits = exits.filter(i => !net.drainExits.has(i));
  for (const i of wellExits) head.set(i, Math.floor(CONFIG.pump.wellHead / wellExits.length));
  for (const i of exits) if (net.drainExits.has(i)) head.set(i, (head.get(i) || 0) + CONFIG.fish.drainHead);   // Build 719
  for (const i of order) {
    const t = w.tiles[i], hIn = head.get(i) || 0; let r = hIn;
    if (hIn > 0) wet.add(i);
    if (isSprinkler(t)) { fed++; const d = sprinklerTier(t.obj).draw; if (hIn >= d && !broken(state, i % w.w, Math.floor(i / w.w), 'sprinkler')) { on.add(i); r -= d; } }
    { const Dk = desalOn(i); if (Dk != null && !filters.has(Dk) && hIn >= CONFIG.clean.desal.draw) { filters.add(Dk); r -= CONFIG.clean.desal.draw; } }   // Build 350: a filter pushes the water through with the flow's own pressure; short of it, the water goes past it as it came
    { const x = i % w.w, y = (i - x) / w.w, d = net.dist.get(i); let L0 = null; for (const [dx, dy] of N4) { const k = idx(x + dx, y + dy); if (net.dist.get(k) === d - 1 && outLab.has(k)) { L0 = outLab.get(k); if (wet.has(k)) break; } }   // Build 411: the water's source, from the tile it came from
      L0 = L0 || (net.drainExits.has(i) ? { T: null, F: null, D: net.drainExits.get(i) } : { T: null, F: null }); lab.set(i, L0); const Q = cisternOn(i); if (Q != null && hIn > 0 && !tankIn.has(Q)) { tankIn.set(Q, L0); tanks.add(Q); if (openOf(Q)) r += tankBoost(w.tiles[Q].obj); }   /* 752, 786: the flow goes on through the tank, more of it while the tank has water */
      outLab.set(i, Q != null && openOf(Q) ? { T: Q, F: null, D: L0.D } : desalOn(i) != null && filters.has(desalOn(i)) ? { T: L0.T, F: desalOn(i), D: L0.D } : L0); }   /* 719: D, the drain it came round from */
    { const P = pumpOn(i); if (P && !towers.has(P.k)) { if (!P.tower) pumps++; if (hIn > 0 && pumpRunning(state, P.t)) { running++; pumpsOn.add(P.k); r += pumpHead(state, P.t.obj); if (P.tower) { towers.add(P.k); pumps++; } } } }
    const out = next(i); if (!out.length || r <= 1) continue;
    if (out.length === 1) { give(out[0], r - 1); continue; }
    // a split: each branch gets what it asks for, the smallest asker first so a stub never starves a long run; what no
    // branch asked for is shared evenly, the odd tile going to the branch that asked for most
    const kids = out.map(k => [k, needOf(k)]).sort((a, b) => a[1] - b[1]); let left = r - 1;
    const got = kids.map(([, n], j) => { const v = Math.min(n, Math.floor(left / (kids.length - j))); left -= v; return v; });
    const each = Math.floor(left / kids.length); left -= each * kids.length;
    kids.forEach(([k], j) => give(k, got[j] + each + (j === kids.length - 1 ? left : 0)));
  }
  net.pressure = { head, on, wet, fed, pumps, running, pumpsOn, filters, tanks, tankIn, lab, outLab }; net.pressureH = h;
  return net.pressure;
}
// Build 349: clean water. A water filter on the pipe, switched on, cleans what passes it (Build 350: run by the flow's own
// pressure, `clean.desal.draw` tiles of it, not by power line): a pipe tile carries clean water when it is a running filter, or every tile the flow reaches it from
// does. Everything else is the well's brackish water.
export const isDesal = t => t?.obj?.kind === 'desal';
export const desalRunning = (state, x, y) => isDesal(tileAt(state.world, x, y)) && pressure(state).filters.has(y * state.world.w + x);
const CLEAN = new WeakMap();
export function cleanPipes(state) {
  const net = pipeNet(state), P = pressure(state), L = lineNet(state), hit = CLEAN.get(state); if (hit && hit.P === P && hit.L === L) return hit.set;
  const w = state.world, set = new Set();   // Build 411: clean where it passed a running filter (and no tank since), or comes from a tank of clean water
  for (const i of net.set) { if (!P.wet.has(i)) continue; const L = P.outLab.get(i) || {}, T = L.T != null ? w.tiles[L.T]?.obj : null; if (L.F != null || (T && cisternClean(T))) set.add(i); }
  CLEAN.set(state, { P, L, set }); return set;
}
export const pipeClean = (state, x, y) => cleanPipes(state).has(y * state.world.w + x);
// Build 349: the water tank. On pipe it fills from the flow, as clean as the water reaching it; rain tops it up clean.
// You drink from it and fill the can there. o.water in pours, o.clean its clean share
export const isCistern = t => t?.obj?.kind === 'cistern';
export const isBigTank = o => o?.kind === 'cistern' && !!o.big;   // Build 786: four tanks built into one
export const tankTier = o => o?.big ? CONFIG.clean.bigtank : CONFIG.clean.cistern;
export const tankBoost = o => tankTier(o).boost;
export const tankFeed = (state, x, y) => pressure(state).tankIn.get(y * state.world.w + x) || null;   // where the water filling it comes from, or null when the flow does not reach it
// Build 617 (Cillian: the card over every bed flickered): a float valve on the tank's outlet. Run dry, it stays shut until the
// tank holds `reserve` again, so a tank drained as fast as it trickles in runs the line past it in spells of hours, not on and
// off every tick. `out` is what the last pressure pass found; a tank that has never run dry (or an old save) is open while it has water
export const tankOpen = o => (o.water || 0) > 0.01 && (o.out !== false || (o.water || 0) >= CONFIG.clean.cistern.reserve);
export const L_PER_POUR = () => CONFIG.soil.bedLitres * CONFIG.soil.waterPerPour / 100;   // a pour in litres (1.75)
export const litres = pct => pct * CONFIG.soil.bedLitres / 100;   // a bed's water, % points to litres
// Build 411: where the water on a pipe tile comes from: { T: the tank it last passed, F: the running filter (none since a tank) }
export const waterSource = (state, x, y) => pressure(state).outLab.get(y * state.world.w + x) || { T: null, F: null };
const tankEmptied = (state, before, o) => { const was = before > 0.01 && (o.out !== false || before >= CONFIG.clean.cistern.reserve); if (was !== tankOpen(o)) state.pipeRev = (state.pipeRev || 0) + 1; };   // running dry, or filling to the reserve again, changes the pressure past it (617)
export function drawTank(state, o, L) { const b = o.water || 0, n = Math.max(0, Math.min(b, L)); o.water = Math.round((b - n) * 1000) / 1000; tankEmptied(state, b, o); return n; }
// Build 411: what each running filter can clean in `dtMinutes`, in litres: sprinklers after it take from it first, then the tanks it fills
export function filterBudgets(state, dtMinutes) { const m = new Map(), w = state.world; for (const k of pressure(state).filters) m.set(k, desalLph(w.tiles[k]?.obj) * dtMinutes / 60); return m; }
export const desalTitle = o => o?.plant ? CONFIG.clean.plant.name : o?.twin ? CONFIG.clean.twin.name : 'Water filter';   // Build 414: one filter, or the plant four make
export const desalLph = o => o?.plant ? CONFIG.clean.plant.lph : o?.twin ? CONFIG.clean.twin.lph : CONFIG.clean.desal.lph;   // 620: the twin
export const tankHolds = o => tankTier(o).holds;
export function fillCistern(o, add, clean, state = null) { const b0 = o.water || 0, H = tankHolds(o), w = o.water || 0, n = Math.max(0, Math.min(H - w, add)); if (n <= 0) return 0; o.clean = Math.round(((o.clean || 0) * w + clean * n) / (w + n) * 1000) / 1000; o.water = Math.round((w + n) * 100) / 100; if (state) tankEmptied(state, b0, o); return n; }
// Build 411: in litres. A tank on pressured pipe fills at up to lineLph; through a filter, clean, as far as the filter has
// to spare after its sprinklers; else brackish
export function cisternTick(state, dtMinutes, budgets = filterBudgets(state, dtMinutes)) {
  const P = pressure(state), w = state.world;
  for (const { x, y, t } of objTiles(state, 'cistern')) { const L = P.tankIn.get(y * w.w + x); if (!L) continue; const want = tankTier(t.obj).lineLph * dtMinutes / 60;
    let got = 0; if (L.F != null) { const b = budgets.get(L.F) || 0, n = Math.min(want, b); budgets.set(L.F, b - n); got = fillCistern(t.obj, n, 1, state); }
    else got = fillCistern(t.obj, want, L.T != null && cisternClean(w.tiles[L.T]?.obj) ? 1 : 0, state);
    if (got > 0) { state.water = state.water || { pours: 0 }; state.water.pours += got / L_PER_POUR(); } }   // the line's water is billed as it goes in
}
export const cisternClean = o => (o?.clean || 0) >= 0.5;
export function drinkCistern(state, x, y) { const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'cistern') return fail(''); if ((state.thirst ?? 100) < 95 && (o.water || 0) < CONFIG.clean.cistern.sip) return fail('The tank is empty'); const r = drink(state, cisternClean(o)); if (r.float !== 'Not thirsty') drawTank(state, o, CONFIG.clean.cistern.sip); return r; }
export function fillCanAt(state, x, y) { const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'cistern') return fail(''); const C = state.can; if (C.water >= C.capacity) return fail('The can is already full'); const n = Math.min(C.capacity - C.water, Math.floor((o.water || 0) / L_PER_POUR())); if (n <= 0) return fail('The tank is empty'); fillCan(state, o.clean || 0, n); drawTank(state, o, n * L_PER_POUR()); return { ok: true, msg: '', float: `+${n} ${n === 1 ? 'pour' : 'pours'}${cisternClean(o) ? ' · clean' : ''}` }; }
// a pump that adds to the flow: turning, and standing where the flow reaches
export const pumpInFlow = (state, x, y) => pressure(state).pumpsOn.has(y * state.world.w + x);
// Build 308: water reaches it: a pump's own tile, or any of a water tower's four
export const pumpWet = (state, x, y) => isWaterTower(tileAt(state.world, x, y)?.obj) ? STATION_TILES.some(([dx, dy]) => pipeFed(state, x + dx, y + dy)) : pipeFed(state, x, y);
// a sprinkler that runs: on fed pipe, and within the line's pressure
export const sprinklerFed = (state, x, y) => isSprinkler(tileAt(state.world, x, y)) && pressure(state).on.has(y * state.world.w + x);
export function sprinklerTiles(state) { const w = state.world, out = []; for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) if (isSprinkler(w.tiles[y * w.w + x])) out.push({ x, y }); return out; }
// true when a RUNNING sprinkler (on fed pipe) reaches this tile
export function sprinklerCovers(state, x, y) { for (const { x: sx, y: sy } of sprinklerTiles(state)) { const R = sprinklerTier(tileAt(state.world, sx, sy).obj).radius; if (Math.abs(sx - x) <= R && Math.abs(sy - y) <= R && sprinklerFed(state, sx, sy)) return true; } return false; }
// placed, in pockets, in the chest: what you own (the catalogue prices the next one from it)
export function sprinklerCount(state) { const held = inv => inv.slots.reduce((n, it) => n + (it?.kind === 'sprinkler' ? it.qty : 0), 0); return sprinklerTiles(state).length + held(state.inventory) + held(state.chest); }
export const waterBill = pours => Math.round(pours * CONFIG.sprinkler.pricePerPour * 100) / 100;
// One pass: a bed in reach that dries below the band is sprayed from then on, a pour's worth of water spread over
// sprayMinutes, until it is a pour above the band (a bed with a withered plant is left alone). Called every tick with
// the tick's minutes, so the soil darkens gradually and the meter counts the water, not the pours.
export function sprinklerPass(state, dtMinutes = CONFIG.sprinkler.sprayMinutes, budgets = filterBudgets(state, dtMinutes)) {
  // Build 406: day and night (it ran only while you were awake, from Build 33: beds fell out of the band every night)
  const w = state.world, S0 = CONFIG.soil, rate = S0.waterPerPour / CONFIG.sprinkler.sprayMinutes * dtMinutes, topTo = Math.min(S0.idealMax, S0.idealMin + S0.waterPerPour);
  let water = 0; const P = pressure(state);
  for (const { x, y } of sprinklerTiles(state)) {
    if (!sprinklerFed(state, x, y)) continue;   // dry (no line to the well) or the flow runs out before it
    const R = sprinklerTier(tileAt(w, x, y).obj).radius, src = P.lab.get(y * w.w + x) || {}, tank = src.T != null ? w.tiles[src.T]?.obj : null;
    // Build 411: past a tank it sprays the tank's water, while there is some; past a filter, clean up to what the filter makes
    let sprayed = false, mine = 0, beds = 0; const done = new Set();   // Build 407: what this one did, for its card
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      let t = tileAt(w, x + dx, y + dy), tk = (y + dy) * w.w + x + dx; if (t?.part) { tk = t.part.y * w.w + t.part.x; t = w.tiles[tk]; }   /* Build 567: a tree's parts water its anchor, once */
      if (!t?.tilled || t.crop?.dead || done.has(tk)) continue; done.add(tk);
      const m = moistureOf(t);
      if (!t.spray && m < S0.idealMin) t.spray = true;   // dropped out of the band: the sprinkler turns to it
      if (!t.spray) continue;
      let add = Math.min(rate, topTo - m), clean = 0;
      if (add > 0 && tank) { add = drawTank(state, tank, litres(add)) / S0.bedLitres * 100; clean = cisternClean(tank) ? 1 : 0; }
      else if (add > 0 && src.F != null) { const b = budgets.get(src.F) || 0, need = litres(add), c = Math.min(b, need); budgets.set(src.F, b - c); clean = c / need; }
      if (add > 0) { wetBed(t, add, clean); if (!tank) water += add; mine += add; beds++; sprayed = true; }
      if (moistureOf(t) >= topTo - 1e-9) t.spray = false;
    }
    { const o = tileAt(w, x, y).obj; if (sprayed) o.sprayUntil = state.minutes + Math.max(3, dtMinutes * 2); const d = dayOf(state); if (o.wDay !== d) { o.wDay = d; o.wPours = 0; } o.wPours += mine / S0.waterPerPour; o.wBeds = beds; o.wAt = state.minutes; }   // Build 407: its pours today and the beds it is wetting now
  }
  const pours = water / S0.waterPerPour;
  state.water = state.water || { pours: 0 }; state.water.pours += pours;
  return pours;
}

// ---------- power ----------
const N4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// Build 247: fuel is metered as the day goes (a stove's heat, an oven's, a machine switched on only for the morning all
// count for as long as they ran), and charged at night by the day's average. `run` is the share-minutes, `runMins` the day's.
export function meterFuel(state, dtMinutes) {
  const net = lineNet(state), G = CONFIG.power.generator;
  for (const { x, y, t } of generatorTiles(state)) { const o = t.obj; o.runMins = (o.runMins || 0) + dtMinutes; if (o.off) continue; const b = genBattery(state, x, y); if (!fuelOf(o) && !chargeOf(b)) continue;
    const share = Math.max(G.idleBurn, Math.min(1, net.genLoad.get(y * state.world.w + x) || 0)); let cover = 0;
    if (chargeOf(b)) { const need = generatorTier(o).power * share * dtMinutes / 60, take = Math.min(chargeOf(b), need); b.charge = Math.round((chargeOf(b) - take) * 1000) / 1000; b.gave = Math.round(((b.gave || 0) + take) * 1000) / 1000; cover = need ? take / need : 1; if (!chargeOf(b)) state.lineRev = (state.lineRev || 0) + 1; }   // Build 358: the battery pays first
    if (fuelOf(o)) o.run = (o.run || 0) + dtMinutes * share * (1 - cover); }
}
// Build 392: an engine or a Water Tower with a battery hooked to it runs on the battery first, `power` kW while it pumps;
// what the battery can't cover is burnt as fuel at night (by share of the day, in quarter cans, as a generator's).
// `onBat` says it has charge to run on; when that changes the flow is worked out again.
export function meterPumps(state, dtMinutes) {
  for (const { x, y, t } of pumpTiles(state)) { const o = t.obj, tier = pumpTier(o); if (!tier.fuelPerDay) continue;
    const b = genBattery(state, x, y), on = chargeOf(b) > 0; if (!!o.onBat !== on) { if (on) o.onBat = true; else delete o.onBat; state.pipeRev = (state.pipeRev || 0) + 1; }
    if (!b || !pumpWet(state, x, y)) continue; o.runMins = (o.runMins || 0) + dtMinutes; let cover = 0;
    if (on) { const need = (tier.power || 0) * dtMinutes / 60, take = Math.min(chargeOf(b), need); b.charge = Math.round((chargeOf(b) - take) * 1000) / 1000; b.gave = Math.round(((b.gave || 0) + take) * 1000) / 1000; cover = need ? take / need : 1; }
    o.run = (o.run || 0) + dtMinutes * (1 - cover); }
}
export function pumpNight(state, x, y) { const o = tileAt(state.world, x, y)?.obj, F = pumpTier(o).fuelPerDay || 0; if (!o?.runMins) return F; return Math.max(0, Math.ceil(F * Math.min(1, (o.run || 0) / o.runMins) * 4 - 1e-6) / 4); }
// ---------- solar (Build 358) ----------
// Panels stand on the solar cable and charge every battery on the same run of it, evenly, as far as each has room; past
// that the sun goes to waste. A battery hooked to the generator beside it (as a fuel tank is) pays for what that
// generator supplies, idle draw and all, before any fuel burns; the generator still sets how much its line gets.
export const chargeOf = o => o?.charge || 0;
export const batteryHolds = () => CONFIG.solar.battery.holds;
export function sunOf(state) {
  const S = CONFIG.solar, h = hourOf(state), [a, b] = S.day; if (h <= a || h >= b) return 0;
  const cloud = Math.max(0, Math.min(1, (humidityOf(state) - S.clear) / S.cloudy));
  return Math.round(Math.sin(Math.PI * (h - a) / (b - a)) * (1 - S.dim * cloud) * S.season[seasonIndex(state)] * 1000) / 1000;
}
export const panelNow = state => Math.round(CONFIG.solar.panel.power * sunOf(state) * 100) / 100;   // what one panel makes this minute
// the runs of solar cable, cached with the line network
const CAB = new WeakMap();
export function cableNet(state) {
  const w = state.world, rev = state.lineRev || 0, hit = CAB.get(state); if (hit && hit.rev === rev && hit.w === w) return hit;
  const comp = new Map(); let n = 0;
  for (let i = 0; i < w.tiles.length; i++) { if (!w.tiles[i].cable || comp.has(i)) continue; const c = n++; comp.set(i, c); const q = [i];
    while (q.length) { const j = q.pop(), x = j % w.w, y = (j - x) / w.w; for (const [dx, dy] of N4) { const k = (y + dy) * w.w + x + dx, t = tileAt(w, x + dx, y + dy); if (t?.cable && !comp.has(k)) { comp.set(k, c); q.push(k); } } } }
  const panels = new Array(n).fill(0), bats = Array.from({ length: n }, () => []);
  for (const { x, y, t } of objTiles(state, 'solar')) { const c = comp.get(y * w.w + x); if (c != null) panels[c]++; }
  for (const { x, y, t } of objTiles(state, 'battery')) { const c = comp.get(y * w.w + x); if (c != null) bats[c].push({ x, y }); }
  const net = { rev, w, comp, panels, bats }; CAB.set(state, net); return net;
}
export const cableAt = (state, x, y) => { const net = cableNet(state), c = net.comp.get(y * state.world.w + x); return c == null ? null : { c, panels: net.panels[c], batteries: net.bats[c].length }; };
export function solarTick(state, dtMinutes) {
  const p = panelNow(state); if (p <= 0) return; const net = cableNet(state), H = batteryHolds();
  for (let c = 0; c < net.panels.length; c++) { if (!net.panels[c] || !net.bats[c].length) continue;
    let left = net.panels[c] * p * dtMinutes / 60, list = net.bats[c].map(({ x, y }) => tileAt(state.world, x, y).obj).filter(b => chargeOf(b) < H);
    while (left > 1e-9 && list.length) { const each = left / list.length; left = 0; for (const b of list) { const take = Math.min(each, H - chargeOf(b)); if (!chargeOf(b) && take > 0) state.lineRev = (state.lineRev || 0) + 1; b.charge = Math.round((chargeOf(b) + take) * 1000) / 1000; b.got = Math.round(((b.got || 0) + take) * 1000) / 1000; left += each - take; } list = list.filter(b => chargeOf(b) < H - 1e-6); } }
}
// a generator runs while it has fuel or its battery has charge
export const genFed = (state, x, y, o = tileAt(state.world, x, y)?.obj) => !!o && !broken(state, x, y, 'generator') && (fuelOf(o) > 0 || chargeOf(genBattery(state, x, y)) > 0);
export function generatorNight(state, x, y) { const o = tileAt(state.world, x, y)?.obj; if (!o?.runMins) return o?.off ? 0 : generatorBurn(state, x, y); return Math.ceil(generatorTier(o).fuelPerDay * Math.min(1, (o.run || 0) / o.runMins) * 4 - 1e-6) / 4; }
// Build 247: the fuel tank tops up its generator whenever it has room. Build 315: it hooks to one generator beside it (a
// Power Station by any of its four tiles), and a generator takes one tank: tanks claim in tile order, each the first free
// one north, east, south, west. Build 358: no fuel truck any more: you fill a tank by hand.
export const fuelTankTiles = state => objTiles(state, 'fueltank');
export const inTank = o => Math.floor((o?.fuel || 0) * 100) / 100;
const LINKS = new WeakMap();
export const tankLinks = state => hookLinks(state, 'fueltank');
// Build 358: a battery hooks to a generator the same way, one each (a generator can have a tank and a battery)
export const batteryLinks = state => hookLinks(state, 'battery');
function hookLinks(state, kind) {
  const w = state.world, key = `${state.lineRev || 0}:${state.beltRev || 0}:${Math.floor((state.minutes || 0) / 10)}`; let all = LINKS.get(state); if (!all || all.w !== w) LINKS.set(state, all = { w }); const c = all[kind]; if (c?.key === key) return c.map;
  const used = new Set(), map = new Map();
  for (const { x, y } of objTiles(state, kind)) for (let i = 0; i < 4; i++) {
    const nx = x + N4[i][0], ny = y + N4[i][1], n = tileAt(w, nx, ny), g = isGenerator(n) ? { x: nx, y: ny } : stationAt(state, nx, ny) || (kind === 'battery' ? engineAt(state, nx, ny) : null); if (!g) continue;
    const gk = g.y * w.w + g.x; if (used.has(gk)) continue; used.add(gk); map.set(y * w.w + x, { x: g.x, y: g.y, t: tileAt(w, g.x, g.y), side: i }); break;
  }
  all[kind] = { key, map }; return map;
}
export const tankGen = (state, x, y) => tankLinks(state).get(y * state.world.w + x) || null;
export const batteryGen = (state, x, y) => batteryLinks(state).get(y * state.world.w + x) || null;
// the battery hooked to the generator at x, y (a station by its top-left tile), or null
export const genBattery = (state, x, y) => { for (const [k, g] of batteryLinks(state)) if (g.x === x && g.y === y) return state.world.tiles[k].obj; return null; };
// a free generator beside this tile for a tank (or a battery) to hook to, or why not
export function tankSpot(state, x, y, kind = 'fueltank') {
  const w = state.world, taken = new Set([...hookLinks(state, kind).entries()].filter(([k]) => k !== y * w.w + x).map(([, g]) => g.y * w.w + g.x)); let near = false;
  for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy, g = isGenerator(tileAt(w, nx, ny)) ? { x: nx, y: ny } : stationAt(state, nx, ny) || (kind === 'battery' ? engineAt(state, nx, ny) : null); if (!g) continue; near = true; if (!taken.has(g.y * w.w + g.x)) return { ok: true, g }; }
  return { ok: false, msg: kind === 'battery' ? (near ? 'That one has a battery already: one each' : 'Set it beside a generator or an engine: it hooks to that one') : near ? 'That generator has a tank already: one each' : 'Set it beside a generator: it hooks to that one' };
}
// Build 392: an engine pump (or a Water Tower, by its top-left tile) a battery can hook to, or null
export function engineAt(state, x, y) { const o = tileAt(state.world, x, y)?.obj; if (isPump({ obj: o }) && pumpTier(o).fuelPerDay && !o.wt) return { x, y }; const b = bigAt(state, x, y); return b && isWaterTower(b.o) ? { x: b.x, y: b.y } : null; }
export function tankFeeds(state, x, y) { const g = tankGen(state, x, y); return g ? [{ x: g.x, y: g.y, t: g.t }] : []; }
export function tankTick(state) {
  for (const { x, y, t } of fuelTankTiles(state)) { if (!t.obj.fuel) continue;
    for (const g of tankFeeds(state, x, y)) { const o = g.t.obj, give = Math.min(t.obj.fuel, fuelTank(o) - fuelOf(o)); if (give <= 0) continue; if (!fuelOf(o)) state.lineRev = (state.lineRev || 0) + 1; o.fuel = fuelOf(o) + give; t.obj.fuel = Math.round((t.obj.fuel - give) * 100) / 100; if (!t.obj.fuel) break; } }
}
// how many nights a tank's generators have, at what their lines draw now: the tank's cans and their own
export function tankNights(state, x, y) { const gs = tankFeeds(state, x, y).filter(g => !g.t.obj.off), burn = gs.reduce((a, g) => a + generatorBurn(state, g.x, g.y), 0); return { gens: gs.length, burn, nights: burn ? Math.floor((inTank(tileAt(state.world, x, y)?.obj) + gs.reduce((a, g) => a + fuelOf(g.t.obj), 0)) / burn) : 0 }; }
export const isGenerator = t => t?.obj?.kind === 'generator';
export const generatorTier = o => o?.station ? CONFIG.power.station : CONFIG.power.generator.tiers[Math.min(2, o?.level || 0)];
// Build 307: the Power Station. Four Generator IIIs standing in a 2×2 square, the fee, and the crew comes overnight: by
// morning the four are one station on the same four tiles. It is a generator (`station` set) on its top-left tile; the
// other three hold a part pointing back to it. Line on or beside any of its tiles connects, and between separate lines it
// shares its power by what each draws (a generator splits evenly). The crew moves it too, overnight, for a share of the fee.
// Build 308: the Water Tower the same way, from four Engines: a pump (`wt` set) whose head joins the flow at whichever of
// its four tiles the water reaches first. Both are "big": four tiles, built and moved by the crew.
export const STATION_TILES = [[0, 0], [1, 0], [0, 1], [1, 1]];
export const isStation = o => o?.kind === 'generator' && !!o.station;
export const isWaterTower = o => o?.kind === 'pump' && !!o.wt;
export const isPlant = o => o?.kind === 'desal' && !!o.plant;   // Build 414: the Filtration plant
export const isTwin = o => o?.kind === 'desal' && !!o.twin;   // Build 620: the Twin filter, two filters built into one on a 1×2, `twin` 'h' across or 'v' down
export const isBig = o => isStation(o) || isWaterTower(o) || isPlant(o) || isTwin(o) || isBigTank(o);
export const isBigPart = o => o?.kind === 'bigpart';
// Build 620: the tiles a big thing stands on, from its top-left: four in a square, or a twin's two across or down
export const TWIN_H = [[0, 0], [1, 0]], TWIN_V = [[0, 0], [0, 1]];
export const bigTiles = o => o?.twin === 'v' ? TWIN_V : o?.twin === 'h' ? TWIN_H : STATION_TILES;
// what a big thing is called and costs, by kind
export const BIG = { station: () => CONFIG.power.station, tower: () => CONFIG.pump.tower, plant: () => CONFIG.clean.plant, twin: () => CONFIG.clean.twin, bigtank: () => CONFIG.clean.bigtank };
export const bigKind = o => isStation(o) ? 'station' : isWaterTower(o) ? 'tower' : isPlant(o) ? 'plant' : isTwin(o) ? 'twin' : isBigTank(o) ? 'bigtank' : null;
// the big thing on this tile, whichever of its four tiles: { x, y, o } at its top-left
export function bigAt(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (isBig(o)) return { x, y, o };
  if (isBigPart(o)) { const a = tileAt(state.world, o.ax, o.ay)?.obj; if (isBig(a)) return { x: o.ax, y: o.ay, o: a }; }
  return null;
}
export const stationAt = (state, x, y) => { const b = bigAt(state, x, y); return b && isStation(b.o) ? b : null; };
export const waterTowerAt = (state, x, y) => { const b = bigAt(state, x, y); return b && isWaterTower(b.o) ? b : null; };
// the tiles a generator's line can touch: its own and the four beside it; a station's four and the eight around them
export function genReach(o, x, y) {
  if (!isStation(o)) return [[0, 0], ...N4].map(([dx, dy]) => [x + dx, y + dy]);
  const out = []; for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 2; dx++) if (!((dx === -1 || dx === 2) && (dy === -1 || dy === 2))) out.push([x + dx, y + dy]); return out;
}
// what four of make one: a Generator III, an Engine
const MAKES = { station: o => o?.kind === 'generator' && !o.station && (o.level || 0) >= 2, tower: o => o?.kind === 'pump' && !o.wt && (o.level || 0) === 2, plant: o => o?.kind === 'desal' && !o.plant, twin: o => o?.kind === 'desal' && !o.plant && !o.twin, bigtank: o => o?.kind === 'cistern' && !o.big };   // 620: a twin from two single filters
// Build 620: a filter tile for the plant's square: a single filter, a twin whose two tiles are both in the square, or a twin's other tile whose top-left is
const filterTileIn = (state, X, Y, tx, ty) => { const o = tileAt(state.world, tx, ty)?.obj, inSq = (ax, ay) => ax >= X && ax <= X + 1 && ay >= Y && ay <= Y + 1; if (isTwin(o)) return bigTiles(o).every(([dx, dy]) => inSq(tx + dx, ty + dy)); if (o?.kind === 'desal') return !o.plant; if (isBigPart(o)) { const a = tileAt(state.world, o.ax, o.ay)?.obj; return isTwin(a) && inSq(o.ax, o.ay); } return false; };
// the 2×2 square of four of a kind this one stands in (its top-left corner), or null
export function squareOf(state, x, y, kind) {
  const is = MAKES[kind]; if (!is(tileAt(state.world, x, y)?.obj)) return null;
  const ok = kind === 'plant' ? (X, Y) => STATION_TILES.every(([dx, dy]) => filterTileIn(state, X, Y, X + dx, Y + dy)) : (X, Y) => STATION_TILES.every(([dx, dy]) => is(tileAt(state.world, X + dx, Y + dy)?.obj));
  for (const [ox, oy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const X = x + ox, Y = y + oy; if (ok(X, Y)) return { x: X, y: Y }; }
  return null;
}
// Build 620: the pair of single filters this one stands in, across before down: its top-left and which way, or null
export function filterPair(state, x, y) {
  const is = MAKES.twin, at = (X, Y) => is(tileAt(state.world, X, Y)?.obj); if (!at(x, y)) return null;
  if (at(x + 1, y)) return { x, y, twin: 'h' }; if (at(x - 1, y)) return { x: x - 1, y, twin: 'h' }; if (at(x, y + 1)) return { x, y, twin: 'v' }; if (at(x, y - 1)) return { x, y: y - 1, twin: 'v' }; return null;
}
export const genSquare = (state, x, y) => squareOf(state, x, y, 'station');
export const engineSquare = (state, x, y) => squareOf(state, x, y, 'tower');
export const tankSquare = (state, x, y) => squareOf(state, x, y, 'bigtank');   // Build 786
export const filterSquare = (state, x, y) => squareOf(state, x, y, 'plant');   // Build 414
export const bigFee = kind => BIG[kind]().fee;
export const bigMoveFee = kind => Math.round(BIG[kind]().fee * BIG[kind]().moveShare);
export const stationFee = () => bigFee('station');
export const stationMoveFee = () => bigMoveFee('station');
export function bookBig(state, x, y, kind) {
  const sq = kind === 'twin' ? filterPair(state, x, y) : squareOf(state, x, y, kind); if (!sq) return fail(kind === 'tower' ? 'It takes four Engines standing in a square' : kind === 'plant' ? 'It takes four filter tiles standing in a square: single filters or twins' : kind === 'twin' ? 'It takes two water filters side by side' : kind === 'bigtank' ? 'It takes four water tanks standing in a square' : 'It takes four Generator IIIs standing in a square');
  if (state.crew) return fail('The crew is already booked for tonight');
  const fee = bigFee(kind); if (!pay(state, fee)) return fail(`The crew asks ${formatMoney(fee)}`);
  state.crew = { job: 'build', kind, x: sq.x, y: sq.y, fee, ...(sq.twin ? { twin: sq.twin } : {}) };
  return { ok: true, msg: `The crew comes tonight: by morning the ${kind === 'twin' ? 'two' : 'four'} are one ${BIG[kind]().name}` };
}
export const bookStation = (state, x, y) => bookBig(state, x, y, 'station');
export function cancelCrew(state) {
  const c = state.crew; if (!c) return fail('');
  state.money += c.fee; state.crew = null;
  return { ok: true, msg: `Crew cancelled: ${formatMoney(c.fee)} back` };
}
// the crew's plan for a move: held like an item, clicked where the top-left tile should go
export function takeStationPlan(state, x, y) {
  const st = bigAt(state, x, y); if (!st) return fail('');
  if (state.crew) return fail('The crew is already booked for tonight');
  if (state.inventory.slots.some(it => it?.kind === 'stationplan')) return fail('You have the plan already: click where it should go');
  if (addItem(state.inventory, { kind: 'stationplan', qty: 1, ax: st.x, ay: st.y })) return fail('No pocket free');
  return { ok: true, msg: 'Hold the plan and click where its top-left corner should go' };
}
// can it stand with its top-left at (x, y)? Own open ground, nothing growing or standing there but itself; a water tower
// needs pipe under at least one of its tiles (the flow has to reach it)
export function bigFits(state, x, y, from = null) {
  const mine = from && tileAt(state.world, from.x, from.y)?.obj; let piped = false;
  for (const [dx, dy] of bigTiles(mine)) {   // Build 620: a twin's two
    const X = x + dx, Y = y + dy, t = tileAt(state.world, X, Y); if (!t) return fail('Set it on your own land');
    if (!(isOwnedFarmland(state.world, X, Y) || inYard(state, X, Y) || (isCleared(state.world, X, Y) && t.t === 'grass' && !isTruckTile(X, Y, state.truck?.level)))) return fail('All four tiles on your own land');
    if (t.track || t.t !== 'grass') return fail('All four tiles on open ground');
    if (t.crop) return fail('A plant grows there');
    const own = from && t.obj && (t.obj === mine || (isBigPart(t.obj) && t.obj.ax === from.x && t.obj.ay === from.y));
    if (t.obj && !own) return fail('Something stands there');
    if (t.pipe) piped = true;
  }
  if ((isWaterTower(mine) || isPlant(mine) || isTwin(mine) || isBigTank(mine)) && !piped) return fail(`${isWaterTower(mine) ? 'A water tower' : 'It'} stands on pipe: lay pipe under one of its tiles`);   // Build 620: the filters too
  return { ok: true };
}
export const stationFits = bigFits;
function setBig(state, x, y, o) {
  for (const [dx, dy] of bigTiles(o)) { const t = tileAt(state.world, x + dx, y + dy); t.tilled = false; t.fert = null; t.obj = dx || dy ? { kind: 'bigpart', ax: x, ay: y } : o; }
  state.lineRev = (state.lineRev || 0) + 1; state.beltRev = (state.beltRev || 0) + 1; state.pipeRev = (state.pipeRev || 0) + 1;
}
function clearBig(state, x, y) { const o = tileAt(state.world, x, y)?.obj; for (const [dx, dy] of bigTiles(o)) { const t = tileAt(state.world, x + dx, y + dy); if (t) t.obj = null; } state.lineRev = (state.lineRev || 0) + 1; state.pipeRev = (state.pipeRev || 0) + 1; }
// back to the four it was made from (the truck's lane taking its ground): they and its fuel go to the farm chest
export function unbuildBig(state, x, y, back) {
  const st = bigAt(state, x, y); if (!st) return;
  const n = bigTiles(st.o).length, it = isStation(st.o) ? { kind: 'generator', level: 2, qty: 1 } : isWaterTower(st.o) ? { kind: 'pump', level: 2, qty: 1 } : isBigTank(st.o) ? { kind: 'cistern', qty: 1 } : { kind: 'desal', qty: 1 };   // Build 620: a plant or a twin back into its filters
  for (let i = 0; i < n; i++) back({ ...it });
  if (fuelOf(st.o)) back({ kind: 'fuel', qty: Math.floor(fuelOf(st.o)) });
  clearBig(state, st.x, st.y);
}
export const unbuildStation = unbuildBig;
// the crew's night: build or move, or the fee back if what they came for is no longer there
export function crewNight(state) {
  const c = state.crew; if (!c) return null; state.crew = null;
  if (c.job === 'build') {
    const kind = c.kind || 'station', T = BIG[kind](), is = MAKES[kind], what = kind === 'tower' ? 'Engines' : kind === 'plant' ? 'filters' : kind === 'bigtank' ? 'water tanks' : 'Generator IIIs';
    const still = kind === 'twin' ? (c.twin === 'v' ? TWIN_V : TWIN_H).every(([dx, dy]) => is(tileAt(state.world, c.x + dx, c.y + dy)?.obj)) : kind === 'plant' ? STATION_TILES.every(([dx, dy]) => filterTileIn(state, c.x, c.y, c.x + dx, c.y + dy)) : STATION_TILES.every(([dx, dy]) => is(tileAt(state.world, c.x + dx, c.y + dy)?.obj));   // Build 620
    if (!still) { state.money += c.fee; return `The crew came, but the ${kind === 'twin' ? 'two water filters were no longer side by side' : `four ${what} were no longer in a square`}: ${formatMoney(c.fee)} back.`; }
    if (kind === 'twin') { setBig(state, c.x, c.y, { kind: 'desal', twin: c.twin || 'h' }); return `The crew built a Twin filter from your two water filters: it cleans up to ${T.lph} L an hour, day and night, through the pipe under either of its tiles.`; }   // Build 620
    if (kind === 'plant') { setBig(state, c.x, c.y, { kind: 'desal', plant: true }); return `The crew built a Filtration plant from your four filters: it cleans up to ${T.lph} L an hour, day and night, enough for the whole farm.`; }   // Build 414
    if (kind === 'bigtank') { const four = STATION_TILES.map(([dx, dy]) => tileAt(state.world, c.x + dx, c.y + dy).obj), water = four.reduce((a, o) => a + (o.water || 0), 0), clean = water ? four.reduce((a, o) => a + (o.water || 0) * (o.clean || 0), 0) / water : 0; setBig(state, c.x, c.y, { kind: 'cistern', big: true, water: Math.round(water * 100) / 100, clean: Math.round(clean * 1000) / 1000, lit: 1 }); return `The crew built a ${T.name} from your four water tanks: it holds ${T.holds.toLocaleString('en-US')} L and adds ${T.boost} to the pressure past it. The water in the four is in it.`; }   // Build 786
    const olds = STATION_TILES.map(([dx, dy]) => tileAt(state.world, c.x + dx, c.y + dy).obj), fuel = olds.reduce((a, o) => a + fuelOf(o), 0);
    setBig(state, c.x, c.y, kind === 'tower' ? { kind: 'pump', level: 2, wt: true, fuel: Math.min(T.tank, fuel) } : { kind: 'generator', level: 2, station: true, fuel: Math.min(T.tank, fuel) });
    if (fuel > T.tank) addItem(state.chest, { kind: 'fuel', qty: Math.floor(fuel - T.tank) });
    return kind === 'tower' ? `The crew built a Water Tower from your four Engines: ${T.head} tiles of flow on up to ${T.fuelPerDay} cans a night, joining the pipe where the water first reaches it.`
      : `The crew built a Power Station from your four Generator IIIs: ${T.power} power on up to ${T.fuelPerDay} cans a night. Line on or beside any of its sides connects.`;
  }
  if (c.job === 'move') {
    const st = bigAt(state, c.from.x, c.from.y), ok = st && st.x === c.from.x && st.y === c.from.y && bigFits(state, c.x, c.y, c.from).ok, name = st ? BIG[bigKind(st.o)]().name : 'it';
    if (!ok) { state.money += c.fee; return `The crew came to move the ${name}, but the spot was taken: ${formatMoney(c.fee)} back.`; }
    const o = st.o; clearBig(state, st.x, st.y); setBig(state, c.x, c.y, o);
    return `The crew moved the ${name} overnight.`;
  }
  return null;
}
export const isChest = t => t?.obj?.kind === 'chest';
export function chestTiles(state) { const w = state.world, out = []; for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { const t = w.tiles[y * w.w + x]; if (isChest(t)) out.push({ x, y, t }); } return out; }
// Build 798: a set, and a bare tile answered at once: this is asked of every tile, many times a frame
let MACHINES = null; export const isMachine = t => { const o = t?.obj; return !!o && (MACHINES || (MACHINES = new Set(['picker', 'coverrail', 'xmastree', 'hopper', 'dryer', 'planter', 'pusher', 'stove', 'sugarworks', 'mill', 'churn', 'mashtun', 'copper', 'cheesevat', 'icemachine', 'oven', 'fridge', 'freezer', ...FACTORY]))).has(o.kind); };   // Build 242: the stove draws by its heat; Build 245: the sugar works
// Build 89, the tower: a picker and a planter can stand on a sprinkler's tile (with line laid under it), stacked on its post,
// so all three work the same square from the same centre. The sprinkler stays t.obj; the machines on it are t.stack.
export const stackOf = t => t?.stack || [];
export const stackedOf = (t, kind) => t?.obj?.kind === kind ? t.obj : stackOf(t).find(o => o.kind === kind) || null;
export const isTower = t => isSprinkler(t) && stackOf(t).length > 0;
export const hasMachine = t => isMachine(t) || stackOf(t).length > 0;
// the tile seen as holding just one of its stacked machines, so code written for a machine per tile works on a tower
const viewOf = (t, o) => Object.create(t, { obj: { value: o, writable: true, enumerable: true } });
export const machineView = (t, kind) => { const o = stackedOf(t, kind); return !o ? null : o === t.obj ? t : viewOf(t, o); };
export const isPlanter = t => !!stackedOf(t, 'planter');
// a machine's numbers: pickers and planters by their tier, the rest flat
export const dryerTier = o => CONFIG.power.dryer.tiers[Math.min(CONFIG.power.dryer.tiers.length - 1, o?.level || 0)];
export const machineTier = o => o.kind === 'xmastree' ? { name: CONFIG.power.xmastree.name, power: CONFIG.power.xmastree.power } : o.kind === 'coverrail' ? { name: 'Cover rail', power: CONFIG.power.coverrail.power, radius: CONFIG.power.coverrail.radius } : o.kind === 'stove' ? { name: 'Stove', power: heatOf(o).power } : o.kind === 'sugarworks' ? { name: 'Sugar works', power: CONFIG.kitchen.sugarworks.power } : o.kind === 'mill' ? { name: 'Mill', power: CONFIG.kitchen.mill.power } : o.kind === 'churn' ? { name: 'Butter churn', power: CONFIG.kitchen.churn.power } : o.kind === 'mashtun' ? { name: 'Mash tun', power: CONFIG.brew.tun.power } : o.kind === 'copper' ? { name: 'Copper', power: CONFIG.brew.copper.power } : o.kind === 'cheesevat' ? { name: 'Cheese vat', power: CONFIG.kitchen.cheese.power } : o.kind === 'icemachine' ? { name: 'Ice cream machine', power: CONFIG.kitchen.icecream.power } : o.kind === 'oven' ? { name: 'Oven', power: ovenHeat(o).power } : o.kind === 'kettle' ? { name: 'Jam kettle', power: kettleHeat(o).power + CONFIG.kitchen.kettle.extra } : o.kind === 'stockpot' ? { name: 'Soup kettle', power: CONFIG.kitchen.heats[factorySet(o).heat].power + CONFIG.kitchen.stockpot.extra } : o.kind === 'packer' ? { name: 'Packer', power: CONFIG.kitchen.packer.power } : o.kind === 'tunnel' ? { name: 'Belt oven', power: tunnelHeat(o).power + CONFIG.kitchen.tunnel.extra } : FACTORY.includes(o.kind) ? { name: STATIONS[o.kind].name, power: CONFIG.kitchen[o.kind].power } : o.kind === 'fridge' ? { name: 'Fridge', power: CONFIG.kitchen.fridge.power } : o.kind === 'freezer' ? { name: 'Freezer', power: CONFIG.kitchen.freezer.power } : o.kind === 'picker' ? CONFIG.power.picker.tiers[Math.min(2, o.level || 0)] : o.kind === 'planter' ? CONFIG.power.planter.tiers[Math.min(2, o.level || 0)] : o.kind === 'dryer' ? dryerTier(o) : CONFIG.power[o.kind];
export const machinePower = o => machineTier(o).power;
// Every machine has a switch: off, it draws no power, does nothing, and a hopper's belt stands still.
export function toggleMachine(state, x, y) {
  const t = tileAt(state.world, x, y);
  if (isTower(t)) { const off = !t.stack[0].off; for (const o of t.stack) o.off = off; state.lineRev = (state.lineRev || 0) + 1; return { ok: true, msg: '', float: off ? 'Off' : 'On', off }; }
  if (isDesal(t)) { t.obj.off = !t.obj.off; state.pipeRev = (state.pipeRev || 0) + 1; return { ok: true, msg: '', float: t.obj.off ? 'Off' : 'On', off: t.obj.off }; }   // Build 350: the water filter's switch: off, the water goes past it, the pressure on with it
  if (!isMachine(t)) return fail('');
  t.obj.off = !t.obj.off; state.lineRev = (state.lineRev || 0) + 1;
  return { ok: true, msg: '', float: t.obj.off ? 'Off' : 'On', off: t.obj.off };
}
export const isDryer = t => t?.obj?.kind === 'dryer';
// Build 208: a crop the dryer should take from the line: fresh, and worth more dried than fresh
export const worthDrying = (state, it) => !it.product && !!state.species[it.species] && salePrice(state, { species: it.species, q: it.q || 0, product: 'dried' }) > salePrice(state, { species: it.species, q: it.q || 0 });
// the belts beside a dryer that lead away from it (not the one feeding it): where its tray goes
export function dryerOuts(state, x, y) {
  const w = state.world, net = beltNet(state), idx = (a, b) => b * w.w + a;
  return N4.map(([dx, dy], i) => ({ t: tileAt(w, x + dx, y + dy), k: idx(x + dx, y + dy), back: (i + 2) % 4, x: x + dx, y: y + dy })).filter(o => o.t?.belt && net.dist.has(o.k) && beltDir(state, o.x, o.y) !== o.back).sort((a, b) => net.dist.get(a.k) - net.dist.get(b.k));
}
// Build 254: the belts that start at a kitchen machine: leading straight away, or, with none of those, starting beside it (Build 257)
export function makerOuts(state, x, y) {
  const w = state.world, net = beltNet(state);
  const by = N4.map(([dx, dy], i) => ({ t: tileAt(w, x + dx, y + dy), k: (y + dy) * w.w + x + dx, i, x: x + dx, y: y + dy })).filter(o => o.t?.belt && net.dist.has(o.k)), away = by.filter(o => isSorter(o.t.obj?.kind) ? !(net.outs.get(o.k) || []).some(q => q.k === y * w.w + x) : beltDir(state, o.x, o.y) === o.i);
  return (away.length ? away : by.filter(o => { const d = beltDir(state, o.x, o.y); return d >= 0 && d !== (o.i + 2) % 4 && beltBack(state, o.x, o.y, d, false) < 0; })).sort((a, b) => net.dist.get(a.k) - net.dist.get(b.k));
}
// Build 257: the sides of a machine belts come in by (0 north, 1 east, 2 south, 3 west)
export function beltsIn(state, x, y) { const w = state.world, net = beltNet(state, true), k0 = y * w.w + x; return [0, 1, 2, 3].filter(j => { const k = (y + N4[j][1]) * w.w + x + N4[j][0], t = tileAt(w, x + N4[j][0], y + N4[j][1]); return !!t?.belt && (isSorter(t.obj?.kind) ? (net.outs.get(k) || []).some(o => o.k === k0) : t.bdir === (j + 2) % 4); }); }
// does the belt into that side bring flour: some on it, or a mill where it starts
export function bringsFlour(state, x, y, j) {
  const w = state.world; let cx = x + N4[j][0], cy = y + N4[j][1]; const seen = new Set();
  for (let guard = 0; guard < 80; guard++) { const t = tileAt(w, cx, cy), k = cy * w.w + cx; if (!t?.belt || seen.has(k)) return false; seen.add(k); if (t.load?.some(p => p.g?.kind === 'flour')) return true; let next = null; for (let i = 0; i < 4; i++) { const nx = cx + N4[i][0], ny = cy + N4[i][1], n = tileAt(w, nx, ny); if (n?.obj?.kind === 'mill' && makerOuts(state, nx, ny).some(q => q.k === k)) return true; if (n?.belt && (isSorter(n.obj?.kind) || n.bdir === (i + 2) % 4) && !seen.has(ny * w.w + nx)) next = next || [nx, ny]; } if (!next) return false; [cx, cy] = next; }
  return false;
}
export const heldCount = held => (held || []).reduce((n, it) => n + it.qty, 0);
const pileKey = it => `${it.species}:${it.q || 0}${it.u ? ':u' : ''}${it.made != null ? ':d' + Math.floor(it.made / 1440) : ''}${it.product ? ':' + it.product : ''}${it.g ? ':' + (it.g.kind === 'tray' ? it.g.id || Math.random() : itemKey(it.g)) : ''}${it.pass ? ':pass' : ''}`;
const pileCopy = (it, qty) => ({ species: it.species, q: it.q || 0, qty, ...(it.u ? { u: 1 } : {}), ...(it.made != null ? { made: it.made } : {}), ...(it.product ? { product: it.product } : {}), ...(it.g ? { g: it.g } : {}) });   // Build 254: `g`, the item itself, for what isn't a crop
export function addHeld(held, it) { const key = pileKey(it); const have = held.find(h => pileKey(h) === key); if (have) have.qty += it.qty; else held.push(pileCopy(it, it.qty)); }
// a pile entry as an item for your pockets, the crate or the counter
export const pileItem = it => it.u ? { ...pileItem({ ...it, u: 0 }), u: 1 } : it.g ? { ...it.g, qty: it.qty } : it.product === 'milk' ? { kind: 'milk', species: it.species, q: it.q || 0, qty: it.qty, ...(it.made != null ? { made: it.made } : {}) } : it.product === 'egg' ? { kind: 'egg', species: it.species, q: it.q || 0, qty: it.qty } : it.product?.startsWith?.('m:') ? { kind: 'meat', product: it.product.split(':')[1], level: +(it.product.split(':')[2] ?? 1), ...(it.product.split(':')[3] ? { f: +it.product.split(':')[3] } : {}), ...(it.made != null ? { made: it.made } : {}), species: it.species, q: it.q || 0, qty: it.qty } : ({ kind: it.product ? 'product' : 'crop', species: it.species, q: it.q || 0, qty: it.qty, ...(it.product ? { product: it.product } : {}) });
export function generatorTiles(state) { const w = state.world, out = []; for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { const t = w.tiles[y * w.w + x]; if (isGenerator(t)) out.push({ x, y, t }); } return out; }
export function machineTiles(state, kind = null) { const w = state.world, out = []; for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { const t = w.tiles[y * w.w + x]; if (!t.obj && !t.stack) continue; if (isMachine(t) && (!kind || t.obj.kind === kind)) out.push({ x, y, t }); for (const o of stackOf(t)) if (!kind || o.kind === kind) out.push({ x, y, t: viewOf(t, o) }); } return out; }
// The line network: connected runs of power line, each powered by the generators standing on or beside it (their
// `power` adds up, off ones give nothing), machines on it nearest the generators first by line distance. Cached until a section, a generator
// or a machine is laid or picked up (state.lineRev).
const POW = new WeakMap();
export function lineNet(state) {
  const w = state.world, rev = state.lineRev || 0, hit = POW.get(state);
  if (hit && hit.rev === rev && hit.w === w) return hit;
  const idx = (x, y) => y * w.w + x, comp = new Map(), bad = state.fault?.kind === 'line' ? idx(state.fault.x, state.fault.y) : -1; let nComp = 0;   /* 782: a blown fuse: that tile is no line at all */
  for (let i = 0; i < w.tiles.length; i++) {
    if (!w.tiles[i].line || i === bad || comp.has(i)) continue;
    const c = nComp++; comp.set(i, c); const q = [i];
    while (q.length) { const j = q.pop(), x = j % w.w, y = (j - x) / w.w; for (const [dx, dy] of N4) { const t = tileAt(w, x + dx, y + dy); if (t?.line && idx(x + dx, y + dy) !== bad && !comp.has(idx(x + dx, y + dy))) { comp.set(idx(x + dx, y + dy), c); q.push(idx(x + dx, y + dy)); } } }
  }
  const cap = new Array(nComp).fill(0), dist = new Map(), queue = [], stations = [], gives = new Map();
  for (const { x, y, t } of generatorTiles(state)) {
    if (t.obj.off || !genFed(state, x, y, t.obj)) continue;   // switched off, or out of fuel and charge: no power
    const seen = new Set(), gen = t.obj;
    for (const [X, Y] of genReach(gen, x, y)) { const t = tileAt(w, X, Y), k = idx(X, Y); if (!t?.line || k === bad) continue; seen.add(comp.get(k)); if (!dist.has(k)) { dist.set(k, 1); queue.push(k); } }
    if (isStation(gen)) { stations.push({ k: idx(x, y), comps: [...seen], P: generatorTier(gen).power }); continue; }   // Build 307: shared out below, once the lines' draw is known
    gives.set(idx(x, y), [...seen].map(c => [c, generatorTier(gen).power / seen.size]));
    for (const c of seen) cap[c] += generatorTier(gen).power / seen.size;   // Build 235: touching two separate runs, it splits its power between them (it gave each all of it)
  }
  while (queue.length) { const j = queue.shift(), x = j % w.w, y = (j - x) / w.w, d = dist.get(j); for (const [dx, dy] of N4) { const t = tileAt(w, x + dx, y + dy), k = idx(x + dx, y + dy); if (t?.line && k !== bad && !dist.has(k)) { dist.set(k, d + 1); queue.push(k); } } }
  const used = new Array(nComp).fill(0), on = new Set();
  const machines = machineTiles(state).filter(({ x, y, t }) => t.line && dist.has(idx(x, y))).sort((a, b) => dist.get(idx(a.x, a.y)) - dist.get(idx(b.x, b.y)));
  const demand = new Map(); for (const { x, y, t } of machines) { if (t.obj.off) continue; const k = idx(x, y); demand.set(k, (demand.get(k) || 0) + machinePower(t.obj)); }   // a tower's machines draw together
  // Build 307: a station gives each of its lines what it still asks for after the generators on it; past its power, in
  // proportion; any power to spare is spread evenly, so a machine switched on later still finds it
  { const want = new Array(nComp).fill(0); for (const [k, d] of demand) want[comp.get(k)] += d;
    for (const P of stations) { if (!P.comps.length) continue; const need = P.comps.map(c => Math.max(0, want[c] - cap[c])), tot = need.reduce((a, b) => a + b, 0);
      const g = P.comps.map((c, i) => tot >= P.P ? P.P * need[i] / tot : need[i] + (P.P - tot) / P.comps.length);
      P.comps.forEach((c, i) => { cap[c] += g[i]; }); gives.set(P.k, P.comps.map((c, i) => [c, g[i]])); } }
  for (const [k, d] of demand) { const c = comp.get(k); if (used[c] + d <= cap[c] + 1e-9) { used[c] += d; on.add(k); } }
  const genLoad = new Map();   // Build 210: how much of each running generator's power its lines draw (0..1)
  for (const { x, y, t } of generatorTiles(state)) { if (t.obj.off || !genFed(state, x, y, t.obj)) continue; const G = gives.get(idx(x, y)) || [], P = generatorTier(t.obj).power;
    genLoad.set(idx(x, y), P ? G.reduce((a, [c, g]) => a + g * (cap[c] ? Math.min(1, used[c] / cap[c]) : 0), 0) / P : 0); }   // what it gives each line × the share of that line drawn
  const net = { rev, w, comp, dist, cap, used, on, genLoad, gives }; POW.set(state, net);
  return net;
}
export const linePowered = (state, x, y) => !!tileAt(state.world, x, y)?.line && lineNet(state).dist.has(y * state.world.w + x);
export const machinePowered = (state, x, y) => (isStoreRow(y) && tileAt(state.world, x, y)?.t === 'shop') || lineNet(state).on.has(y * state.world.w + x);   // Build 452: the store is on the mains
// Build 307: what a generator gives each line it touches, and how much of that the line draws: [{ c, give, draw }]
export function genShares(state, x, y) { const net = lineNet(state), k = y * state.world.w + x; return (net.gives.get(k) || []).map(([c, g]) => ({ c, give: g, draw: net.cap[c] ? g * Math.min(1, net.used[c] / net.cap[c]) : 0 })); }
export const generatorLive = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; return !!o && !o.off && genFed(state, x, y, o) && genReach(o, x, y).some(([X, Y]) => tileAt(state.world, X, Y)?.line); };
// The switch on a generator: off, it makes no power and burns no fuel.
export function toggleGenerator(state, x, y) {
  const t = tileAt(state.world, x, y); if (!isGenerator(t)) return fail('');
  t.obj.off = !t.obj.off; state.lineRev = (state.lineRev || 0) + 1;
  return { ok: true, msg: '', float: t.obj.off ? 'Off' : 'On', off: t.obj.off };
}
// A hopper beside the crate (any of the eight tiles around it) tips into it when the cart comes.
export const hopperByCrate = (x, y, state = null) => (!state?.truck && Math.abs(x - BUILDINGS.crate.x) <= 1 && Math.abs(y - BUILDINGS.crate.y) <= 1) || (!!state && N4.some(([dx, dy]) => isDcrate(tileAt(state.world, x + dx, y + dy))));
// Move crops from one pile to another, as much as fits under `cap`. Returns how many moved.
function pour(from, to, cap, fifo = false, pass = false) { let n = 0; while (from.length && heldCount(to) < cap) { const it = from[0], take = Math.min(cap - heldCount(to), it.qty); if (fifo) addTail(to, { ...it, qty: take, ...(pass ? { pass: 1 } : {}) }); else addHeld(to, { ...it, qty: take }); it.qty -= take; n += take; if (!it.qty) from.shift(); } return n; }
// Build 171: on a belt the piles keep their order, front first: a pile only grows if it is the last one
function addTail(held, it) { const last = held[held.length - 1]; if (last && pileKey(last) === pileKey(it)) last.qty += it.qty; else held.push({ ...pileCopy(it, it.qty), ...(it.pass ? { pass: 1 } : {}) }); }
// The belt network (Build 183: every belt has its own way, t.bdir 0 up 1 right 2 down 3 left, set as it is laid). A belt
// hands its crops to the tile it points at: a belt, or a hopper, dryer, crate, chest, compost bin or seed rack at its end.
// A filter, gate or splitter sends on to every belt beside it that doesn't point into it (and a sink beside it). A run
// moves when the belts joined to it end at a powered hopper or dryer (their motors drive it), start at a powered picker
// or kitchen machine, or end at a chest on a power line (Build 506); `dist` is how many tiles
// from the end each running tile is (the end first when stepping, so a crop moves a tile a step). `shape` = as if every
// hopper and dryer had power, for drawing. Cached until belt is laid, turned or lifted (state.beltRev) or power changes.
export const MAKERS = ['mill', 'sugarworks', 'kettle', 'packer', 'mixer', 'proofer', 'tunnel', 'vat', 'chopper', 'stockpot', 'piefill'];   // Build 254: kitchen machines that take from a belt and put on one
const BELTS = new WeakMap(), BELT_SHAPE = new WeakMap();
export function sinkKindAt(state, x, y) {
  const t = tileAt(state.world, x, y); if (!t || t.belt) return null; const o = t.obj;
  return o?.kind === 'hopper' ? 'hopper' : o?.kind === 'dryer' ? 'dryer' : o?.kind === 'dcrate' ? 'crate' : o?.kind === 'chest' ? 'chest' : t.t === 'compost' || o?.kind === 'compostbin' ? 'compost' : t.t === 'seedrack' || o?.kind === 'seedrack' ? 'rack' : o?.kind === 'feeder' ? 'feeder' : o?.kind === 'fishfeeder' ? 'fishfeeder' : o?.kind === 'sugarworks' ? 'sugarworks' : o?.kind === 'mill' ? 'mill' : o?.kind === 'dispatch' ? 'dispatch' : o?.kind === 'churn' ? 'churn' : FACTORY.includes(o?.kind) ? o.kind : null;   // Build 388: the churn takes milk off a belt
}
export function beltNet(state, shape = false) {
  const CACHE = shape ? BELT_SHAPE : BELTS, w = state.world, rev = `${state.beltRev || 0}:${state.lineRev || 0}`, hit = CACHE.get(state);
  if (hit && hit.rev === rev && hit.w === w) return hit;
  inferBeltDirs(state);
  const idx = (x, y) => y * w.w + x, pnet = lineNet(state), next = new Map(), outs = new Map(), prev = new Map(), belts = [];
  const link = (from, to) => { if (!prev.has(to)) prev.set(to, []); prev.get(to).push(from); };
  const fedFrom = (bx, by, skip) => [0, 1, 2, 3].some(j => { if (j === skip) return false; const m = tileAt(w, bx + N4[j][0], by + N4[j][1]); return !!m?.belt && !isSorter(m.obj?.kind) && m.bdir === (j + 2) % 4; });   // another belt runs into it: it is a run passing by
  // Build 184: a sorter beside a sorter hands on to it, away from the one belts run into first (never back)
  const handOn = new Map(), chain = [], seen = new Set();
  for (let k = 0; k < w.tiles.length; k++) { if (!w.tiles[k].belt || !isSorter(w.tiles[k].obj?.kind)) continue; const x = k % w.w, y = (k - x) / w.w;
    if ([0, 1, 2, 3].some(j => { const m = tileAt(w, x + N4[j][0], y + N4[j][1]); return !!m?.belt && !isSorter(m.obj?.kind) && m.bdir === (j + 2) % 4; })) { chain.push(k); seen.add(k); } }
  for (let ci = 0; ci < chain.length; ci++) { const k = chain[ci], x = k % w.w, y = (k - x) / w.w;
    for (let i = 0; i < 4; i++) { const nx = x + N4[i][0], ny = y + N4[i][1], n = tileAt(w, nx, ny), nk = idx(nx, ny); if (!n?.belt || !isSorter(n.obj?.kind) || seen.has(nk)) continue; seen.add(nk); chain.push(nk); handOn.set(k, [...(handOn.get(k) || []), nk]); } }
  for (let k = 0; k < w.tiles.length; k++) {
    const t = w.tiles[k]; if (!t.belt) continue; belts.push(k);
    const x = k % w.w, y = (k - x) / w.w;
    if (isSorter(t.obj?.kind)) {
      const o = [];
      for (let i = 0; i < 4; i++) { const nx = x + N4[i][0], ny = y + N4[i][1], n = tileAt(w, nx, ny); if (!n) continue; const nk = idx(nx, ny);
        if (n.belt && isSorter(n.obj?.kind)) { if (handOn.get(k)?.includes(nk)) { o.push({ k: nk, dir: i }); link(k, nk); } continue; }
        if (n.belt) { if (n.bdir == null || n.bdir === (i + 2) % 4 || (n.bdir !== i && fedFrom(nx, ny, (i + 2) % 4))) continue; o.push({ k: nk, dir: i }); link(k, nk); } else { const sk = sinkKindAt(state, nx, ny); if (sk) o.push({ k: nk, dir: i, sink: sk }); } }   // only a belt leading away from it
      outs.set(k, o); continue;
    }
    if (t.bdir == null) continue;
    const nx = x + N4[t.bdir][0], ny = y + N4[t.bdir][1], n = tileAt(w, nx, ny); if (!n) continue; const nk = idx(nx, ny);
    if (n.belt) { next.set(k, { k: nk }); link(k, nk); } else { const sk = sinkKindAt(state, nx, ny); if (sk) next.set(k, { k: nk, sink: sk }); }
  }
  // which runs move: joined (either way along the links) to an end at a working motor
  const motor = (nk, kind) => kind === 'chest' ? (shape || (!!w.tiles[nk].line && pnet.dist.has(nk))) : (kind === 'hopper' || kind === 'dryer' || kind === 'churn' || MAKERS.includes(kind)) && (shape || pnet.on.has(nk));   // Build 254: the kitchen's machines drive the belts that end at them (Build 388: the churn too; Build 506: a chest on a power line, Cillian: a run into a chest stood still)
  const live = new Set(), stack = [];
  for (let k = 0; k < w.tiles.length; k++) { const o = w.tiles[k].obj; if (!o || !(MAKERS.includes(o.kind) || o.kind === 'churn' || o.kind === 'picker') || !(shape || pnet.on.has(k))) continue;   /* Build 506: a powered picker drives the run it drops onto, so a picker, belt and chest work with no hopper */ const x = k % w.w, y = (k - x) / w.w; for (let i = 0; i < 4; i++) { const nk = idx(x + N4[i][0], y + N4[i][1]), n = tileAt(w, x + N4[i][0], y + N4[i][1]); if (n?.belt && n.bdir !== (i + 2) % 4 && !fedFrom(x + N4[i][0], y + N4[i][1], (i + 2) % 4)) stack.push(nk); } }   // and the ones that start at them
  for (const k of belts) { const n = next.get(k); if (n?.sink && motor(n.k, n.sink)) stack.push(k); for (const o of outs.get(k) || []) if (o.sink && motor(o.k, o.sink)) stack.push(k); }
  const adj = k => [...(next.get(k) && !next.get(k).sink ? [next.get(k).k] : []), ...(outs.get(k) || []).filter(o => !o.sink).map(o => o.k), ...(prev.get(k) || [])];
  while (stack.length) { const k = stack.pop(); if (live.has(k)) continue; live.add(k); for (const j of adj(k)) if (!live.has(j)) stack.push(j); }
  // distance from the end, back along the links
  const dist = new Map(), sinks = new Map(), queue = [];
  for (const k of live) { const n = next.get(k); if (n?.sink) { dist.set(k, 1); sinks.set(n.k, n.sink); queue.push(k); } for (const o of outs.get(k) || []) if (o.sink) { if (!dist.has(k)) { dist.set(k, 1); queue.push(k); } sinks.set(o.k, o.sink); } }
  for (let qi = 0; qi < queue.length; qi++) { const j = queue[qi], d = dist.get(j); for (const i of prev.get(j) || []) if (live.has(i) && !dist.has(i)) { dist.set(i, d + 1); queue.push(i); } }
  const out = { rev, w, dist, sinks, next, outs }; CACHE.set(state, out);
  return out;
}
export const beltRunning = (state, x, y) => !!tileAt(state.world, x, y)?.belt && beltNet(state).dist.has(y * state.world.w + x);
// Which way a running belt tile carries (0 up, 1 right, 2 down, 3 left); -1 when it stands still (or is a sorter, which
// sends every way). Its own way is t.bdir whether it runs or not.
export function beltDir(state, x, y, shape = false) {
  const net = beltNet(state, shape), t = tileAt(state.world, x, y); if (!t?.belt || isSorter(t.obj?.kind) || t.bdir == null) return -1;   // the net first: it reads old belts' ways
  return net.dist.has(y * state.world.w + x) ? t.bdir : -1;
}
// Laying a run: the tile laid just before (a moment ago, beside this one) turns to point at it, and this one goes on the
// same way; else it carries on from a belt pointing into it; else it points the way you face. Not saved.
const LAST_BELT = new WeakMap();
const FACE_DIR = { up: 0, right: 1, down: 2, left: 3 };
function layBeltDir(state, x, y) {
  const w = state.world, L = LAST_BELT.get(state); LAST_BELT.set(state, { x, y, at: state.minutes });
  const leads = (bx, by, d) => { const nx = bx + N4[d][0], ny = by + N4[d][1]; if (nx === x && ny === y) return false; return !!tileAt(w, nx, ny)?.belt || !!sinkKindAt(state, nx, ny); };
  if (L && state.minutes - L.at <= 30 && Math.abs(L.x - x) + Math.abs(L.y - y) === 1) {   // laying a run
    const lt = tileAt(w, L.x, L.y);
    if (lt?.belt && !isSorter(lt.obj?.kind)) { const toNew = N4.findIndex(([dx, dy]) => L.x + dx === x && L.y + dy === y);
      if (lt.bdir != null && leads(L.x, L.y, lt.bdir)) return (toNew + 2) % 4;   // the last one already leads on: this one feeds it (laying back from the hopper)
      lt.bdir = toNew; return toNew; }   // else the last one turns to this, and this goes on the same way
  }
  for (let i = 0; i < 4; i++) { const n = tileAt(w, x + N4[i][0], y + N4[i][1]); if (n?.belt && !isSorter(n.obj?.kind) && n.bdir === (i + 2) % 4) return n.bdir; }   // carry on from a belt pointing in
  for (const kinds of [['hopper', 'dryer', ...MAKERS], ['dispatch', 'crate', 'chest', 'compost', 'rack', 'feeder', 'fishfeeder', 'churn']]) for (let i = 0; i < 4; i++) if (kinds.includes(sinkKindAt(state, x + N4[i][0], y + N4[i][1]))) return i;   // beside an end: into it
  for (let i = 0; i < 4; i++) { const n = tileAt(w, x + N4[i][0], y + N4[i][1]); if (n?.belt && !isSorter(n.obj?.kind) && n.bdir === i) return i; }   // right behind a run, in line: feed it (one alongside stays its own)
  return FACE_DIR[state.player.dir] ?? 1;
}
export const BELT_WORD = ['north', 'east', 'south', 'west'];
export function turnBelt(state, x, y) {
  const t = tileAt(state.world, x, y); if (!t?.belt) return fail('');
  if (isSorter(t.obj?.kind)) return fail('It sends every way: turn the belts round it');
  if (!inReach(state, x, y)) return fail('Too far');
  t.bdir = ((t.bdir ?? 0) + 1) % 4; state.beltRev = (state.beltRev || 0) + 1; LAST_BELT.delete(state);
  return { ok: true, msg: '', float: `Turned ${BELT_WORD[t.bdir]}` };
}
function legacyNet(state) {   // the undirected network of builds 64–182, as if every hopper had power: only to read old belts' ways
  const shape = true, w = state.world;
  const idx = (x, y) => y * w.w + x, net = lineNet(state), dist = new Map(), sinks = new Map();
  const seed = (x, y, kind, queue, only = null) => { sinks.set(idx(x, y), kind); for (const [dx, dy] of N4) { const t = tileAt(w, x + dx, y + dy), k = idx(x + dx, y + dy); if (t?.belt && !dist.has(k) && (!only || only.has(k))) { dist.set(k, 1); queue.push(k); } } };
  const flood = queue => { while (queue.length) { const j = queue.shift(), x = j % w.w, y = (j - x) / w.w, d = dist.get(j); for (const [dx, dy] of N4) { const t = tileAt(w, x + dx, y + dy), k = idx(x + dx, y + dy); if (t?.belt && !dist.has(k)) { dist.set(k, d + 1); queue.push(k); } } } };
  // hoppers first, then dryers over whatever belt no hopper reaches: a belt that can reach a hopper always runs to it, so a
  // dryer's feed is a run that ends at the dryer and its tray goes out on a run that leads on to a hopper
  for (const kind of ['hopper', 'dryer']) { const queue = []; for (const { x, y } of machineTiles(state, kind)) if (shape || net.on.has(idx(x, y))) seed(x, y, kind, queue); flood(queue); }
  // then chests and the compost bin, which have no motor: only belt that a powered hopper or dryer already drives can run on to them
  { const live = new Set(); const stack = [...dist.keys()]; const comp = new Set(stack);
    while (stack.length) { const j = stack.pop(); live.add(j); const x = j % w.w, y = (j - x) / w.w; for (const [dx, dy] of N4) { const t = tileAt(w, x + dx, y + dy), k = idx(x + dx, y + dy); if (t?.belt && !comp.has(k)) { comp.add(k); stack.push(k); } } }
    // a run that ends at one of them flows into it, and that pull runs back as far as the nearest junction (a tile with three
    // or more belt neighbours) or a splitter, never through one: a plain run keeps going to its hopper, a branch behind a
    // splitter goes to the chest, and a chest standing beside a run takes nothing from it
    const beltN = (x, y) => N4.reduce((n, [dx, dy]) => n + (tileAt(w, x + dx, y + dy)?.belt ? 1 : 0), 0);
    const barrier = (x, y) => { const t = tileAt(w, x, y); return isSorter(t.obj?.kind) || beltN(x, y) >= 3; };
    const queue = [];
    const pull = (x, y, kind) => { sinks.set(idx(x, y), kind); for (const [dx, dy] of N4) { const t = tileAt(w, x + dx, y + dy), k = idx(x + dx, y + dy); if (t?.belt && live.has(k) && beltN(x + dx, y + dy) <= 1 && (!dist.has(k) || dist.get(k) > 1)) { dist.set(k, 1); queue.push(k); } } };   // only a belt that ends at it: a chest beside a run never captures the run
    for (const { x, y } of chestTiles(state)) pull(x, y, 'chest');
    for (const { x, y } of dcrateTiles(state)) pull(x, y, 'crate');
    for (const B of placedBins(state)) pull(B.x, B.y, 'compost');   // Build 195: every bin and rack
    for (const R of allRacks(state)) pull(R.x, R.y, 'rack');   // Build 181: a belt can end at the seed rack
    while (queue.length) { const j = queue.shift(), x = j % w.w, y = (j - x) / w.w, d = dist.get(j); for (const [dx, dy] of N4) { const t = tileAt(w, x + dx, y + dy), k = idx(x + dx, y + dy); if (t?.belt && live.has(k) && !barrier(x + dx, y + dy) && (!dist.has(k) || dist.get(k) > d + 1)) { dist.set(k, d + 1); queue.push(k); } } } }
  return { dist, sinks };
}
function legacyDir(state, net, x, y) {
  const w = state.world, d = net.dist.get(y * w.w + x); if (d == null) return -1;
  if (d === 1) { for (const kind of ['hopper', 'dryer', 'crate', 'chest', 'compost', 'rack']) for (let i = 0; i < 4; i++) { const [dx, dy] = N4[i], k = (y + dy) * w.w + x + dx; if (net.sinks.get(k) === kind) return i; } return -1; }
  for (let i = 0; i < 4; i++) { const [dx, dy] = N4[i], k = (y + dy) * w.w + x + dx; if (tileAt(w, x + dx, y + dy)?.belt && net.dist.get(k) === d - 1) return i; }
  return -1;
}
// Belts laid before Build 183 have no way of their own: they take the way they ran (as if every hopper had power). One
// the old network can't place (no end yet) stays without a way until it can be read, and stands still meanwhile.
const INFERRED = new WeakMap();
function inferBeltDirs(state) {
  const w = state.world, rev = `${state.beltRev || 0}`; if (INFERRED.get(state) === rev) return; INFERRED.set(state, rev);
  let need = false; for (const t of w.tiles) if (t.belt && t.bdir == null && !isSorter(t.obj?.kind)) { need = true; break; }
  if (!need) return;
  const net = legacyNet(state);
  for (let k = 0; k < w.tiles.length; k++) { const t = w.tiles[k]; if (!t.belt || t.bdir != null || isSorter(t.obj?.kind)) continue; const x = k % w.w, d = legacyDir(state, net, x, (k - x) / w.w); if (d >= 0) t.bdir = d; }
}
// One step of every belt: crops on the last tile tip into the hopper, every other tile hands its crops one tile on
// toward it (as much as the next tile holds, so a full hopper backs the belt up), then each powered picker drops its
// basket on the running belt beside it. Nearest the hopper moves first, so a crop moves one tile a step.
// Build 171: what each step moved, for the screen to slide (see beltAnim). Not saved.
const BELT_ANIM = new WeakMap(); let REC = null;
const unitsOf = load => (load || []).flatMap(it => Array.from({ length: it.qty }, () => it));
function recMove(src, srcPos, dst, dstPos, n, units = null) {
  if (!REC || !n) return;
  const srcStart = src != null ? (REC.out.get(src) || 0) : 0; if (src != null) REC.out.set(src, srcStart + n);
  REC.ev.push({ src, srcPos, srcStart, dst, dstPos, n, units });
}
// Build 217: a belt tile's tier (0 Belt, 1 Belt II, 2 Belt III) and how many ticks between its moves
export const beltTier = t => Math.min(CONFIG.power.belt.tiers.length - 1, t?.bt || 0);
export const beltEvery = t => CONFIG.power.belt.tiers[beltTier(t)].every;
export function beltStep(state) {
  const w = state.world, B = CONFIG.power.belt, net = beltNet(state), pw = lineNet(state), idx = (x, y) => y * w.w + x;
  const tiles = [...net.dist.entries()].sort((a, b) => a[1] - b[1]);
  const ctr = k => { const x = k % w.w; return [x + 0.5, (k - x) / w.w + 0.5]; };
  REC = { before: new Map(tiles.map(([k]) => [k, heldCount(w.tiles[k].load)])), out: new Map(), ev: [] };
  for (const [k, d] of tiles) {
    const x = k % w.w, y = (k - x) / w.w, t = w.tiles[k]; if (!t.load?.length) continue;
    if (broken(state, x, y, 'belt')) continue;   // Build 782: slipped: what is on it stays, and the belts behind it fill up
    if ((state.beltTick || 0) % beltEvery(t)) continue;   // Build 217: not this tile's beat
    if (isSorter(t.obj?.kind)) { splitStep(state, t, x, y, net); continue; }
    const nx = net.next.get(k); if (!nx) continue; const n = w.tiles[nx.k];   // Build 183: on the way it points, only
    if (nx.sink) { const was = unitsOf(t.load), h0 = was.length; sinkTake(state, n, t.load, (t.bdir + 2) % 4); const m = h0 - heldCount(t.load); recMove(k, null, null, ctr(nx.k), m, was.slice(0, m)); }
    else if (net.dist.has(nx.k)) recMove(k, null, nx.k, null, pour(t.load, n.load = n.load || [], B.holds, true, n.obj?.kind === 'gate' && !!n.obj.pass?.includes((t.bdir + 2) % 4)));   // Build 236: into a gate by a side set to go straight through
  }
  for (const { x, y, t } of machineTiles(state, 'picker')) {
    if (!pw.on.has(idx(x, y)) || !t.obj.held?.length) continue;
    const by = N4.map(([dx, dy]) => ({ t: tileAt(w, x + dx, y + dy), k: idx(x + dx, y + dy) })).filter(o => o.t?.belt && net.dist.has(o.k)).sort((a, b) => net.dist.get(a.k) - net.dist.get(b.k));
    { const own = tileAt(w, x, y); if (own.belt && net.dist.has(idx(x, y))) by.unshift({ t: own, k: idx(x, y) }); }   // Build 170: on a tower over a belt it drops straight down
    for (const o of by) { recMove(null, [x + 0.5, y + (o.k === idx(x, y) ? 0.1 : 0.5)], o.k, null, pour(t.obj.held, o.t.load = o.t.load || [], B.holds, true)); if (!t.obj.held.length) break; }
  }
  for (const { x, y, t } of coopTiles(state)) { const o = t.obj; if (!eggsIn(o)) continue;   // Build 316: the eggs out onto a running belt beside the coop that leads away (not one feeding it)
    for (const [dx, dy] of N4) { const k = idx(x + dx, y + dy), b = w.tiles[k]; if (!b?.belt || b.obj || !net.dist.has(k) || net.next.get(k)?.k === idx(x, y)) continue;
      const pile = o.eggs.map(e => ({ ...e, product: 'egg' })); recMove(null, [x + 0.5, y + 0.6], k, null, pour(pile, b.load = b.load || [], B.holds, true)); o.eggs = pile.map(({ product, ...e }) => e); if (!o.eggs.length) break; } }
  for (const { x, y, t } of barnTiles(state)) { const o = t.obj; if (!milkIn(o)) continue;   // Build 360: the milk out the same way
    for (const [dx, dy] of N4) { const k = idx(x + dx, y + dy), b = w.tiles[k]; if (!b?.belt || b.obj || !net.dist.has(k) || net.next.get(k)?.k === idx(x, y)) continue;
      const pile = o.milk.map(m => ({ ...m, product: 'milk' })); recMove(null, [x + 0.5, y + 0.6], k, null, pour(pile, b.load = b.load || [], B.holds, true)); o.milk = pile.map(({ product, ...m }) => m); if (!o.milk.length) break; } }
  for (const { x, y, t } of churnTiles(state)) { const o = t.obj; if (!o.out?.length) continue;   // Build 388: butter out the same way (Build 396: plain blocks, for a packer or a mixer)
    for (const [dx, dy] of N4) { const k = idx(x + dx, y + dy), b = w.tiles[k]; if (!b?.belt || b.obj || !net.dist.has(k) || net.next.get(k)?.k === idx(x, y)) continue;
      const piles = churnBlocks(state, o, B.holds - heldCount(b.load || [])); if (!piles.length) continue; (b.load = b.load || []).push(...piles); recMove(null, [x + 0.5, y + 0.6], k, null, piles.length); if (!o.out.length) break; } }
  // each powered dryer sets its tray on a running belt beside it that leads away (not the one feeding it)
  for (const { x, y, t } of machineTiles(state, 'hopper')) { if (!t.obj.held?.length || t.obj.off) continue;
    for (const [dx, dy] of N4) { const n = tileAt(w, x + dx, y + dy); if (isDcrate(n) && t.obj.held.length) tipInto(t.obj.held, n.obj, fillCap(state, n.obj)); }   // a hopper by a crate tips in as it goes
    for (const [dx, dy] of N4) { const n = tileAt(w, x + dx, y + dy); if (isChest(n) && t.obj.held.length) fillChests(state, n, t.obj.held); } }   // Build 167: and into the chests beside it, crates first
  pusherPass(state); vanPusherPass(state);   // Build 198: full crates by a pusher go onto the truck, and empties take their place (Build 275: food onto the van)
  for (const { x, y, t } of machineTiles(state, 'dryer')) {
    if (!pw.on.has(idx(x, y)) || !t.obj.out?.length) continue;
    const by = dryerOuts(state, x, y);
    for (const o of by) { recMove(null, [x + 0.5, y + 0.5], o.k, null, pour(t.obj.out, o.t.load = o.t.load || [], B.holds, true)); if (!t.obj.out.length) break; }
  }
  for (const kind of MAKERS) for (const { x, y, t } of objTiles(state, kind)) {   // Build 254: what the kitchen's machines made, onto the belts that start at them
    if (!pw.on.has(idx(x, y)) || (kind === 'sugarworks' ? !t.obj.made : !t.obj.out?.length)) continue;
    const by = makerOuts(state, x, y); if (!by.length) continue;
    const pile = kind === 'mill' ? t.obj.out.map(f => goodsPile(flourItem(state, f))) : kind === 'sugarworks' ? sugarItems(state, t.obj.madeSugs, t.obj.made).map(g => goodsPile(g)) : t.obj.out;
    for (const o of by) { recMove(null, [x + 0.5, y + 0.5], o.k, null, pour(pile, o.t.load = o.t.load || [], B.holds, true)); if (!pile.length) break; }
    if (kind === 'mill') t.obj.out = pile.map(p => ({ species: p.g.species, q: p.g.q || 0, qty: p.qty })); else if (kind === 'sugarworks') { t.obj.made = heldCount(pile); t.obj.madeSugs = pile.filter(p => p.g.species).map(p => ({ species: p.g.species, q: p.g.q || 0, qty: p.qty })); if (!t.obj.madeSugs.length) delete t.obj.madeSugs; }
  }
  // where each crop on a moved tile was before this step, slot by slot, front first
  const R = REC; REC = null; const anim = { tiles: new Map(), gone: [], tick: state.beltTick || 0 };
  const sorter = k => isSorter(w.tiles[k].obj?.kind), slot = (k, i) => { const x = k % w.w; return beltSlot(state, x, (k - x) / w.w, i); };
  const touched = new Set(); for (const e of R.ev) { if (e.src != null) touched.add(e.src); if (e.dst != null) touched.add(e.dst); }
  for (const k of touched) {
    if (sorter(k)) continue;
    const out = R.out.get(k) || 0, remain = Math.max(0, (R.before.get(k) || 0) - out), from = [];
    for (let j = 0; j < remain; j++) from.push(slot(k, j + out));
    for (const e of R.ev) if (e.dst === k) for (let i = 0; i < e.n; i++) from.push(e.src == null ? e.srcPos : sorter(e.src) ? ctr(e.src) : slot(e.src, e.srcStart + i));
    anim.tiles.set(k, { n: heldCount(w.tiles[k].load), from, tick: state.beltTick || 0, every: beltEvery(w.tiles[k]) });
  }
  { const prev = BELT_ANIM.get(state); if (prev) for (const [k, v] of prev.tiles) if (!anim.tiles.has(k) && !touched.has(k) && (anim.tick - v.tick) < v.every) anim.tiles.set(k, v); }   // Build 217: a slow belt's crops are still sliding
  for (const e of R.ev) if (e.dst == null && e.units && e.src != null && !sorter(e.src)) e.units.forEach((it, i) => anim.gone.push({ it, from: slot(e.src, e.srcStart + i), to: e.dstPos }));
  BELT_ANIM.set(state, anim);
}
// Build 171: where the i-th crop on a belt tile rides (tile units, its middle), front first: in single file along the way
// the belt runs, a little over each other. The screen slides each crop from where the last step left it to here.
// Build 174: along the belt's own path: in from the side that feeds it, out the way it runs, so on a corner they ride
// round the bend; a stopped belt (no power) keeps the way it would run
export function beltSlot(state, x, y, i) {
  beltNet(state); const w = state.world, shape = false; let d = tileAt(w, x, y)?.bdir ?? -1;   // Build 183: its own way, running or not
  if (d < 0) d = [0, 2].some(j => tileAt(w, x + N4[j][0], y + N4[j][1])?.belt) && ![1, 3].some(j => tileAt(w, x + N4[j][0], y + N4[j][1])?.belt) ? 2 : 1;   // no hopper at all: lie along it
  const back = beltBack(state, x, y, d, shape), s0 = 1 - (i + 0.5) / CONFIG.power.belt.holds, s = back < 0 ? 0.2 + 0.8 * s0 : s0;   // the end of a line: nothing hangs off the back
  const v = N4[s >= 0.5 ? d : back < 0 ? (d + 2) % 4 : back], k = Math.abs(s - 0.5);
  return [x + 0.5 + v[0] * k, y + 0.5 + v[1] * k];
}
// the side a belt tile's crops come in by: a belt behind it that runs into it, straight on if one does, else round a
// bend; -1 when no belt runs into it (the start of a line)
function beltBack(state, x, y, d, shape) {
  const w = state.world, opp = (d + 2) % 4, feeds = [0, 1, 2, 3].filter(j => { if (j === d) return false; const n = tileAt(w, x + N4[j][0], y + N4[j][1]); return !!n?.belt && (n.bdir === (j + 2) % 4 || isSorter(n.obj?.kind)); });
  return !feeds.length ? -1 : feeds.includes(opp) ? opp : feeds[0];
}
export const beltAnim = state => BELT_ANIM.get(state) || null;
// a hopper's held pile into a delivery crate, as much as fits
function tipInto(held, crate, cap) { crate.items = crate.items || []; while (held.length && !held[0].g) { const room = cap - dcrateCount(crate); if (room <= 0) return; const it = held[0], take = Math.min(room, it.qty), key = pileKey(it); const have = crate.items.find(c => pileKey(c) === key); if (have) have.qty += take; else crate.items.push({ species: it.species, q: it.q || 0, qty: take, ...(it.product ? { product: it.product } : {}) }); it.qty -= take; if (!it.qty) held.shift(); } }
// What a sink takes off the belt tile before it: a hopper or a dryer as much as it holds, a chest as much as its slots take,
// the compost bin crops only (dried goods ride past), as much as its cap takes and only while its lid is open.
function sinkTake(state, n, load, side = null) {   // Build 257: `side`: which side of it the belt comes in by
  if (n.obj?.kind === 'hopper') return pour(load, n.obj.held = n.obj.held || [], CONFIG.power.hopper.holds);
  if (n.obj?.kind === 'churn') return churnTake(state, n.obj, load);   // Build 388: the barn's milk, by belt
  if (n.obj?.kind === 'dispatch') return dispatchTake(state, n.obj, load);   // Build 254
  if (FACTORY.includes(n.obj?.kind)) return factoryTake(state, n.obj, load, side);
  if (n.obj?.kind === 'mill') return millTake(state, n.obj, load);   // Build 248: grain in
  if (n.obj?.kind === 'feeder') return feederTake(state, n.obj, load);
  if (n.obj?.kind === 'fishfeeder') return fishFeederTake(state, n.obj, load);   // Build 725: crops into the fish feeder   // Build 316: grain into the trough (Build 327: the feeder's)
  if (n.obj?.kind === 'sugarworks') return sugarWorksTake(state, n.obj, load);   // Build 245: root crops in; the rest wait on the belt
  if (n.obj?.kind === 'dryer') {   // Build 208: in the line. With a belt leading on, it takes what is worth drying while its top
    // has room; everything else (bland crops, dried ones, what doesn't fit) goes on its tray and out the far side
    const o = n.obj, D = dryerTier(o); o.held = o.held || []; o.out = o.out || [];
    const k = state.world.tiles.indexOf(n), x = k % state.world.w, y = (k - x) / state.world.w;
    if (!dryerOuts(state, x, y).length) return pour(load, o.held, D.holds);   // a dryer at the end of a run (before Build 208): it takes all it holds
    let moved = 0;
    for (let i = 0; i < load.length;) {
      const it = load[i], room = D.holds - heldCount(o.held), take = worthDrying(state, it) && room > 0 ? Math.min(it.qty, room) : 0;
      if (take) { addHeld(o.held, { ...it, qty: take }); it.qty -= take; moved += take; }
      const pass = Math.min(it.qty, D.output - heldCount(o.out)); if (pass > 0) { addHeld(o.out, { ...it, qty: pass }); it.qty -= pass; moved += pass; }
      if (!it.qty) load.splice(i, 1); else break;   // front first: what can't go on waits, and so does what is behind it
    }
    return moved;
  }
  let moved = 0;
  if (n.obj?.kind === 'dcrate') { const o = n.obj; o.items = o.items || []; while (load.length) { const it = load[0], food = it.g?.kind === 'dish'; if ((it.g && !food) || (food ? produceCrate(o) : foodCrate(o))) break; const room = fillCap(state, o) - dcrateCount(o); if (room <= 0) break; const take = Math.min(room, it.qty);   // Build 275: packed food off the packer too; a crate holds food or crops, and what doesn't belong waits
    if (food) { const key = dishKey(it.g), have = o.items.find(c => isFoodItem(c) && dishKey(c) === key); if (have) have.qty += take; else o.items.push({ ...it.g, qty: take }); } else { const key = pileKey(it), have = o.items.find(c => !isFoodItem(c) && pileKey(c) === key); if (have) have.qty += take; else o.items.push({ species: it.species, q: it.q || 0, qty: take, ...(it.product ? { product: it.product } : {}) }); }
    it.qty -= take; moved += take; if (!it.qty) load.shift(); } return moved; }
  if (n.obj?.kind === 'chest') return fillChests(state, n, load);
  const rack = rackAt(state, n);
  if (rack) {   // Build 181: a crop a free tray, front first; one that can't dry (dried, sterile) waits at the front
    while (load.length) { const it = load[0], sp = state.species[it.species], ti = rack.trays.findIndex(t => !t.item); if (ti < 0 || it.product || !sp || sp.sterile || hasCorm(sp.genome)) break; startTray(state, ti, sp, it.q || 0, rack); it.qty--; moved++; if (!it.qty) load.shift(); }
    return moved;
  }
  const cp = binAt(state, n);
  if (cp) {
    if (cp.running || cp.ready) return 0;
    for (let i = load.length - 1; i >= 0; i--) {
      const it = load[i]; if (it.product && !(it.g && compostable(state, it.g))) continue;
      const room = compostCap(state) - compostCount(state, cp); if (room <= 0) break;
      const take = Math.min(room, it.qty), sp0 = it.g ? null : it.species, u0 = !it.g && it.u ? 1 : 0, have = cp.inputs.find(p => p.species === sp0 && (p.q || 0) === (it.q || 0) && (p.u || 0) === u0);
      if (have) have.qty += take; else cp.inputs.push({ species: sp0, q: it.q || 0, qty: take, ...(u0 ? { u: 1 } : {}) });   // Build 405: unripe stays unripe
      it.qty -= take; moved += take; if (!it.qty) load.splice(i, 1);
    }
  }
  return moved;
}
// Build 167: chests standing side by side are one store: what doesn't fit in the first goes on into the chests touching it,
// and the ones touching those, nearest first. Returns how many went in.
function fillChests(state, n, load) {
  const w = state.world, start = w.tiles.indexOf(n); if (start < 0) return 0;
  const seen = new Set([start]), queue = [start]; let moved = 0;
  while (queue.length && load.length) {
    const k = queue.shift(), c = w.tiles[k].obj;
    for (let i = 0; i < load.length;) { const it = load[i], left = addItem(c, pileItem(it)), got = it.qty - left; moved += got; it.qty = left; if (!it.qty) load.splice(i, 1); else i++; }
    const x = k % w.w, y = (k - x) / w.w;
    for (const [dx, dy] of N4) { const nk = (y + dy) * w.w + x + dx; if (isChest(tileAt(w, x + dx, y + dy)) && !seen.has(nk)) { seen.add(nk); queue.push(nk); } }
  }
  return moved;
}
export const isSorter = k => k === 'splitter' || k === 'filter' || k === 'gate';
// the cart's buyer keeps one order per kind: a crop, and its dried goods apart from it (see priceCrate)
export const demandKey = it => it.product ? `${it.species}:${it.product}` : it.species;
// The seed gate (Build 173; Build 175 dropped the sell-the-first-N settings): one in every GATE_KEEP of each fresh crop
// goes the other way, to a chest for seed, the rest on to sell. A side that is jammed full sends to the other one: the
// belt only stops when both are.
export const GATE_KEEP = [4, 8, 16, 2];   // Build 221: 2 (half and half, a plain split by crop) added at the end so older gates keep theirs
export const gateKeepIdx = o => o?.keep ?? ((o?.tier || 0) >= 3 ? Math.min(2, o.tier - 3) : 1);   // a gate from builds 167–174 keeps its tier's ratio, or 1 in 8
export const gateKeepN = o => o?.keepN || GATE_KEEP[gateKeepIdx(o)];   // Build 232: or a number you set
export const GATE_CUSTOM = [2, 500];
export function setGateKeepN(state, x, y, n) { const o = tileAt(state.world, x, y)?.obj; n = Math.round(n); if (o?.kind !== 'gate' || !(n >= GATE_CUSTOM[0] && n <= GATE_CUSTOM[1])) return fail(`Between 1 in ${GATE_CUSTOM[0]} and 1 in ${GATE_CUSTOM[1]}`); o.keepN = n; delete o.tier; delete o.sent; return { ok: true, msg: '' }; }
// Build 236: a crop can have its own ratio on a gate (o.per[species]: 1 keeps every one, 0 keeps none), and a way in can
// be set to go straight through to sell, not counted (o.pass: the sides)
export const GATE_PER = 6;
export const gateCropN = (o, species, N = gateKeepN(o)) => o?.per?.[species] ?? N;
export function setGateCropN(state, x, y, species, n) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'gate' || !state.species[species]) return fail('');
  o.per = o.per || {}; if (n == null) { delete o.per[species]; if (!Object.keys(o.per).length) delete o.per; return { ok: true, msg: '' }; }
  n = Math.round(n); if (!(n >= 0 && n <= GATE_CUSTOM[1])) return fail(`Between none and 1 in ${GATE_CUSTOM[1]}`);
  if (!(species in o.per) && Object.keys(o.per).length >= GATE_PER) return fail(`A gate holds ${GATE_PER} crops with their own ratio`);
  o.per[species] = n; delete o.kept?.[species]; return { ok: true, msg: '' };
}
export const gateIns = (state, x, y) => [0, 1, 2, 3].filter(j => { const n = tileAt(state.world, x + N4[j][0], y + N4[j][1]); return !!n?.belt && n.bdir === (j + 2) % 4 && !isSorter(n.obj?.kind); });
export function toggleGatePass(state, x, y, dir) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'gate' || !(dir >= 0 && dir < 4)) return fail('');
  o.pass = o.pass?.includes(dir) ? o.pass.filter(d => d !== dir) : [...(o.pass || []), dir]; if (!o.pass.length) delete o.pass; return { ok: true, msg: '' };
}
export const gateMaxQ = o => o?.maxQ ?? 1;   // Build 179: the most stars a kept crop may have (seeds are the same from any; stars sell)
export function setGateMaxQ(state, x, y, q) { const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'gate' || !(q >= 0 && q <= 3)) return fail(''); o.maxQ = q; return { ok: true, msg: '' }; }
// Does this way out of a gate lead to a sale (a delivery crate, or a hopper beside a crate)? true, false, or null when it
// can't tell (the belt runs through another splitter, filter or gate first). Followed along the belt; cached until it changes.
// Build 314: wayEnd is where the belt stops: { kind, x, y } (kind as sinkKindAt, or null for nothing), or null past a sorter
const SALE = new Map();
function wayEnd(state, out) {
  if (out.sink) return { kind: out.sink, x: out.x, y: out.y };
  const w = state.world, key = `${state.beltRev || 0}:${state.lineRev || 0}:${out.x},${out.y}`; if (SALE.has(key)) return SALE.get(key);
  if (SALE.size > 500) SALE.clear();
  let x = out.x, y = out.y, ans = null;
  for (let n = 0; n < 600; n++) {
    if (isSorter(tileAt(w, x, y)?.obj?.kind)) break;
    const d = beltDir(state, x, y); if (d < 0) break;
    const nx = x + N4[d][0], ny = y + N4[d][1], nt = tileAt(w, nx, ny);
    if (!nt?.belt) { ans = { kind: sinkKindAt(state, nx, ny), x: nx, y: ny }; break; }
    x = nx; y = ny;
  }
  SALE.set(key, ans); return ans;
}
function leadsToSale(state, out) { const e = wayEnd(state, out); return e ? e.kind === 'crate' || (e.kind === 'hopper' && hopperByCrate(e.x, e.y, state)) : null; }
export const toSeed = (state, out) => ['chest', 'rack'].includes(wayEnd(state, out)?.kind);
// a gate's two ways: the one that leads to a sale (when exactly one does), the other for the rest; swapped by hand if need be
export function gateSides(state, x, y, o, outs = splitOutputs(state, x, y)) {
  const sale = outs.map(oo => leadsToSale(state, oo)), auto = sale.filter(v => v === true).length === 1;
  let a = auto ? sale.indexOf(true) : 0, b = outs.findIndex((_, i) => i !== a); if (b < 0) b = a;
  if (o.swap) [a, b] = [b, a];
  { const k = outs.findIndex(oo => oo.dir === o.keepDir); if (k >= 0 && outs.length > 1) { b = k; a = outs.findIndex((_, i) => i !== k); return { A: outs[a], B: outs[b], auto: true }; } }   // Build 178: the way you chose for the kept ones
  return { A: outs[a], B: outs[b], auto };
}
// Build 178: the seed gate's panel: the ratio, and which way the kept ones go (the rest go the other way, to sell)
export function gateView(state, x, y) {
  const t = tileAt(state.world, x, y), o = t?.obj; if (o?.kind !== 'gate') return null;
  let outs = splitOutputs(state, x, y), still = false;
  if (outs.length < 2) { const so = splitOutputs(state, x, y, true); if (so.length > outs.length) { outs = so; still = !beltRunning(state, x, y); } }
  if (outs.length < 2) return { outs, why: beltStill(state, x, y) || 'Only one way out: it needs belt leading away on two sides.' };
  return { outs, still, ins: gateIns(state, x, y), ...gateSides(state, x, y, o, outs) };
}
export function setGateKeep(state, x, y, k) { const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'gate' || !(k >= 0 && k < GATE_KEEP.length)) return fail(''); o.keep = k; delete o.keepN; delete o.tier; delete o.sent; return { ok: true, msg: '' }; }
export function setGateWay(state, x, y, dir) { const o = tileAt(state.world, x, y)?.obj, v = gateView(state, x, y); if (!v?.A || !v.outs.some(oo => oo.dir === dir)) return fail(''); o.keepDir = dir; delete o.swap; return { ok: true, msg: '' }; }
export function cycleGate(state, x, y) { const t = tileAt(state.world, x, y), o = t?.obj; if (o?.kind !== 'gate') return fail(''); o.keep = o.keepN ? gateKeepIdx(o) : (gateKeepIdx(o) + 1) % GATE_KEEP.length; delete o.keepN; delete o.tier; delete o.sent; return { ok: true, msg: '', float: `Keep 1 in ${gateKeepN(o)}` }; }
// Where a splitter or a filter can send things: belt beside it that does not flow into it, and any sink beside it. Sorted
// nearest-to-a-sink first, then north, east, south, west.
export function splitOutputs(state, x, y, shape = false) {   // Build 177: shape = as the belt would run with power
  const w = state.world, net = beltNet(state, shape), k = y * w.w + x; if (!net.dist.has(k)) return [];
  return (net.outs.get(k) || []).filter(o => o.sink || net.dist.has(o.k)).map(o => ({ dir: o.dir, tile: w.tiles[o.k], dist: o.sink ? 0 : net.dist.get(o.k), sink: o.sink || null, x: x + N4[o.dir][0], y: y + N4[o.dir][1] }))
    .sort((a, b) => a.dist - b.dist || a.dir - b.dir);
}
export const DIR_WORD = ['north', 'east', 'south', 'west'];
// one crop from a pile entry to an output; true when it went
function sendOne(state, load, i, o) {
  const { pass, ...it } = load[i], one = [{ ...it, qty: 1 }];
  if (o.sink) sinkTake(state, o.tile, one, (o.dir + 2) % 4); else pour(one, o.tile.load = o.tile.load || [], CONFIG.power.belt.holds, true);
  if (one.length) return false;
  load[i].qty--; if (!load[i].qty) load.splice(i, 1);
  if (REC) { const [dx, dy] = N4[o.dir]; recMove(null, [o.x - dx + 0.5, o.y - dy + 0.5], o.sink ? null : o.y * state.world.w + o.x, o.sink ? [o.x + 0.5, o.y + 0.5] : null, 1); }   // Build 171: off the plate, for the screen
  return true;
}
function splitStep(state, t, x, y) {
  const outs = splitOutputs(state, x, y); if (!outs.length) return;
  const o = t.obj;
  if (o.kind === 'splitter') {
    for (let guard = 0; guard < 64 && t.load.length; guard++) {
      let sent = false;
      for (let k = 0; k < outs.length && !sent; k++) { const pick = outs[(o.turn + k) % outs.length]; if (sendOne(state, t.load, 0, pick)) { o.turn = (o.turn + k + 1) % outs.length; sent = true; } }
      if (!sent) break;
    }
  } else if (o.kind === 'gate') {   // one in N of each fresh crop kept for seed, the rest to sell; jammed one way, the other
    const { A, B } = gateSides(state, x, y, o, outs), N = gateKeepN(o), seedy = toSeed(state, B); o.kept = o.kept || {};
    const send = (i, first, other) => sendOne(state, t.load, i, first) ? first : first !== other && sendOne(state, t.load, i, other) ? other : null;
    for (let i = t.load.length - 1; i >= 0; i--) {
      const key = demandKey(t.load[i]);
      for (let guard = 0; guard < 16 && t.load[i] && demandKey(t.load[i]) === key; guard++) {
        const it = t.load[i]; if (it.pass) { if (!sendOne(state, t.load, i, A)) break; continue; }   // Build 236: in by a side set to go straight through: to sell, not counted
        const Nc = noSeedOf(state).has(it.species) || seedy && seedEnough(state).has(it.species) ? 0 : gateCropN(o, it.species, N), can = !it.product && (gateMaxQ(o) >= 3 || (it.q || 0) <= gateMaxQ(o)) && Nc > 0, n = o.kept[key] || 0, keep = can && n % Nc === 0;   // the first of each, then every Nth; Build 179: starred ones above the cap always sell
        if (!send(i, keep ? B : A, keep ? A : B)) break; if (can) o.kept[key] = n + 1;
      }
    }
  } else {   // Build 176: each way names what it takes; what neither names goes the 'everything else' way
    if (outs.length < 2) { for (let guard = 0; guard < 64 && t.load.length; guard++) if (!sendOne(state, t.load, 0, outs[0])) break; return; }
    const F = filterSetup(state, o, outs);
    const same = (a, b) => a.length === b.length && a.every((q, k) => q === b[k]);
    for (let i = t.load.length - 1; i >= 0; i--) { const ways = filterWays(state, F, t.load[i]);
      for (let guard = 0; guard < 16 && t.load[i] && same(filterWays(state, F, t.load[i]), ways); guard++) {
        const it0 = { ...t.load[i] }, order = ways.length > 1 && o.half ? [ways[1], ways[0]] : ways;   // Build 235: named both ways, they take turns; one full, the other takes it
        const to = order.find(q => sendOne(state, t.load, i, q));
        if (!to) break; if (ways.length > 1) o.half = to === ways[0] ? 1 : 0; } }   // a crop only ever goes its own way: a full way waits (Build 187: the Build 185 spill undone, it mixed things)
  }
}
// The filter (Build 176): each of its two ways out names what it takes, by type (words: regrows, dried, golden, a family…)
// and by crops put in as samples (read, not used up). A crop goes the way that names it (a named crop beats a type);
// what no way names goes the way marked for everything else. Kept on the filter by direction: o.ways[dir] = { types, crops },
// o.rest = dir. A filter from before (one rule, one side) is read into that the first time it is looked at.
export const FILTER_TYPES = [
  ['regrow', 'Regrows', (it, sp) => !!sp?.genome.regrow || hasCorm(sp?.genome)], ['once', 'Doesn\'t regrow', (it, sp) => !!sp && !sp.genome.regrow && !hasCorm(sp.genome)],
  ['fresh', 'Fresh', it => !it.product], ['dried', 'Dried', it => !!it.product && !it.g], ['goods', 'Kitchen goods', it => !!it.g && it.g.kind !== 'dish'], ['packed', 'Packed food', it => it.g?.kind === 'dish'], ['poor', 'Poor food', it => isPoor(it.g)],   // Build 254
  ['golden', 'Golden', (it, sp) => !!sp?.genome.traits?.golden], ['glowing', 'Glowing', (it, sp) => !!sp?.genome.traits?.glowing],
  ['sweet', 'Sweet', (it, sp) => (sp?.genome.sugar ?? 0) >= 0.6],   // Build 246: sweet enough for jam (or for the sugar works)
  ['frostHardy', 'Frost-hardy', (it, sp) => !!sp?.genome.traits?.frostHardy], ['bounty', 'Bounty', (it, sp) => !!sp?.genome.traits?.multiHarvest],
  ['bred', 'Bred', (it, sp) => !!sp?.parents], ['sterile', 'Sterile', (it, sp) => !!sp?.sterile],
  ['root', 'Roots', (it, sp) => sp?.genome.family === 'root'], ['gourd', 'Gourds', (it, sp) => sp?.genome.family === 'gourd'], ['vine', 'Vine fruit', (it, sp) => sp?.genome.family === 'vine'],
  ['grain', 'Grain', (it, sp) => sp?.genome.family === 'grain'], ['bush', 'Berries', (it, sp) => sp?.genome.family === 'bush'], ['flower', 'Flowers', (it, sp) => sp?.genome.family === 'flower'], ['tree', 'Tree fruit', (it, sp) => sp?.genome.family === 'tree'],
];
const FTYPE = Object.fromEntries(FILTER_TYPES.map(([k, w, f]) => [k, { word: w, test: f }]));
// Build 246: the panel shows the types in groups
export const FILTER_GROUPS = [['Growth', ['regrow', 'once', 'bounty', 'frostHardy']], ['Kind', ['root', 'gourd', 'vine', 'grain', 'bush', 'flower', 'tree']], ['Traits', ['sweet', 'golden', 'glowing']], ['State', ['fresh', 'dried', 'bred', 'sterile', 'goods', 'packed', 'poor']]];
export const FILTER_CROPS = 6;   // samples a way holds
export function filterSetup(state, o, outs) {
  const two = outs.slice(0, 2);
  if (!o.ways) {   // a filter from builds 71–175
    o.ways = {}; for (const oo of two) o.ways[oo.dir] = { types: [], crops: [] };
    if (two.length === 2 && o.rule) { const A = two[o.swap ? 1 : 0], B = two[o.swap ? 0 : 1], w = o.ways[A.dir];
      if (o.rule === 'species' && state.species[o.species]) w.crops.push(o.species); else if (o.rule === 'regrow') w.types.push('regrow'); else w.types.push('dried');
      o.rest = B.dir; delete o.rule; delete o.species; delete o.swap; }
  }
  for (const oo of two) o.ways[oo.dir] = o.ways[oo.dir] || { types: [], crops: [] };
  const named = oo => o.ways[oo.dir].types.length || o.ways[oo.dir].crops.length;
  const rest = two.find(oo => oo.dir === o.rest) || two.find(oo => !named(oo)) || two[1] || two[0];
  return { two, ways: o.ways, rest };
}
// Build 235: the ways a crop may go: one, or both when the same crop or the same type is named on both (it takes turns)
export function filterWays(state, F, it) {
  const sp = state.species[it.species], hit = F.two.filter(oo => F.ways[oo.dir].crops.includes(it.species));
  if (hit.length) return hit;
  const both = FILTER_TYPES.some(([k]) => F.two.length === 2 && F.two.every(oo => F.ways[oo.dir].types.includes(k)) && FTYPE[k].test(it, sp, state));
  if (both) return F.two;
  const typ = F.two.filter(oo => F.ways[oo.dir].types.some(k => FTYPE[k]?.test(it, sp, state)));
  return typ.length ? [typ[0]] : [F.rest];
}
export const filterRoute = (state, F, it) => filterWays(state, F, it)[0];
const filterAt = (state, x, y) => { const t = tileAt(state.world, x, y); return t?.obj?.kind === 'filter' ? t.obj : null; };
// the panel: what the two ways are and what each names
// Build 177: set up before the belt runs too: read as the belt would run once its hopper has power; `why` when it can't tell
export function filterView(state, x, y) {
  const o = filterAt(state, x, y); if (!o) return null;
  let outs = splitOutputs(state, x, y), still = false;
  if (outs.length < 2) { const so = splitOutputs(state, x, y, true); if (so.length > outs.length) { outs = so; still = !beltRunning(state, x, y); } }
  if (outs.length < 2) return { outs, why: beltStill(state, x, y) || 'Only one way out: it needs belt leading away on two sides.' };
  return { outs, still, ...filterSetup(state, o, outs) };
}
// why a belt tile stands still, in words (null when it runs)
export function beltStill(state, x, y) {
  if (beltRunning(state, x, y)) return null;
  return beltNet(state, true).dist.has(y * state.world.w + x) ? 'Still: the hopper at the end of this belt has no power (or is switched off).' : 'Still: this belt doesn\'t end at a hopper, crate or chest, so it has no way to run. Lay it right up to one.';
}
export function toggleFilterType(state, x, y, dir, key) {
  const v = filterView(state, x, y); if (!v?.ways?.[dir] || !FTYPE[key]) return fail('');
  const w = v.ways[dir], on = w.types.includes(key);
  if (on) w.types = w.types.filter(k => k !== key); else w.types.push(key); return { ok: true, msg: '' };   // Build 235: on both ways, it splits between them
}
export function addFilterCrop(state, x, y, dir, species) {
  const v = filterView(state, x, y); if (!v?.ways?.[dir] || !state.species[species]) return fail('');
  const w = v.ways[dir]; if (w.crops.includes(species)) return { ok: true, msg: '' };
  if (w.crops.length >= FILTER_CROPS) return fail(`A way holds ${FILTER_CROPS} crops`);
  w.crops.push(species); return { ok: true, msg: '' };   // Build 235: put in on both ways, it splits between them
}
export function removeFilterCrop(state, x, y, dir, species) { const v = filterView(state, x, y); if (!v?.ways?.[dir]) return fail(''); v.ways[dir].crops = v.ways[dir].crops.filter(c => c !== species); return { ok: true, msg: '' }; }
export function setFilterRest(state, x, y, dir) { const o = filterAt(state, x, y), v = filterView(state, x, y); if (!o || !v?.two?.some(oo => oo.dir === dir)) return fail(''); o.rest = dir; return { ok: true, msg: '' }; }
export const filterTypeWord = k => FTYPE[k]?.word || k;
// what a way takes, in words
export function filterWords(state, w) { return [...w.types.map(k => FTYPE[k]?.word.toLowerCase()), ...w.crops.map(c => state.species[c]?.name)].filter(Boolean).join(', '); }
export function swapFilter(state, x, y) { const t = tileAt(state.world, x, y); if (t?.obj?.kind !== 'gate') return fail(''); t.obj.swap = !t.obj.swap; return { ok: true, msg: '', float: 'Swapped' }; }
// the hover card's words for a splitter or a filter
export function describeSplit(state, x, y) {
  const t = tileAt(state.world, x, y), o = t?.obj, outs = splitOutputs(state, x, y), word = oo => `${DIR_WORD[oo.dir]}${oo.sink ? ' into the ' + oo.sink : ''}`;
  if (!o) return { title: '' };
  const title = o.kind === 'splitter' ? 'Even splitter' : o.kind === 'gate' ? 'Splitter' : 'Filter';
  if (!beltRunning(state, x, y)) return { title, sub: beltStill(state, x, y) };
  if (o.kind === 'gate') {
    if (outs.length < 2) return { title, sub: 'Only one way out: it needs belt leading away on two sides.' };
    const { A, B, auto } = gateSides(state, x, y, o, outs), N = gateKeepN(o), full = toSeed(state, B) ? [...seedEnough(state)].map(id => state.species[id]?.name).filter(Boolean) : [];
    return { title, sub: `Keeps 1 in ${N} of each crop${gateMaxQ(o) < 3 ? ` with ${gateMaxQ(o) ? 'up to ' + gateMaxQ(o) + (gateMaxQ(o) === 1 ? ' star' : ' stars') : 'no stars'}` : ''} for seed, ${word(B)}; the rest, and all dried goods, go ${word(A)} to sell. A way that is full sends to the other.${auto || o.swap ? '' : ' It can\'t tell which way leads to a crate: click it to choose.'}${full.length ? ` Seed enough already of ${full.slice(0, 3).join(', ')}${full.length > 3 ? ` and ${full.length - 3} more` : ''}: all of ${full.length === 1 ? 'it' : 'them'} to sell until the planters use some.` : ''}`,
      help: `For seeds: the first of each crop, then every ${N === 2 ? 'other one' : N + ([, 'st', 'nd', 'rd'][N % 100 > 10 && N % 100 < 14 ? 0 : N % 10] || 'th')}, goes ${word(B)}, to a chest for the seed rack. If that way is jammed full they go to sell instead, and if the selling way is full they go ${word(B)}: the belt only stops when both are. To keep only crops that don't regrow, put a filter set to regrowing crops before it. Click it to set the ratio (1 in ${GATE_KEEP.join(', ')}) and which way the kept ones go.` };
  }
  if (o.kind === 'splitter') return { title: 'Even splitter', sub: outs.length < 2 ? 'Only one way out: it needs belt leading away on two sides.' : `Sends each crop in turn: ${outs.map(word).join(', ')}.` };
  if (outs.length < 2) return { title, sub: 'Only one way out: it needs belt leading away on two sides.' };
  const F = filterSetup(state, o, outs), part = oo => { const ws = filterWords(state, F.ways[oo.dir]), r = F.rest === oo, w = word(oo); return `${w[0].toUpperCase() + w.slice(1)} takes ${ws ? ws + (r ? ', and everything else' : '') : r ? 'everything else' : 'nothing yet'}`; };
  return { title, sub: F.two.map(part).join('. ') + '.', help: 'Click it to set it up: each way out names what it takes, by type (regrows, dried, golden, a family…) or by crops you put in from your pockets. A crop goes the way that names it; what no way names goes the way marked for everything else.' };
}
// Once a game hour while you are awake the belts take an extra step (the planters work by the clock now, see planterTick).
export function machinePass(state) {
  beltStep(state);
}
// The pickers (Build 88): a boom crane that works one crop at a time. When it is powered, switched on and has room, it
// picks the ripe crop in its reach that has waited longest (not one another picker is already reaching for), swings the
// boom out, cuts it at `cut` and is back with it at `done`, when it drops into the basket. A trip takes 60 / perHour game
// minutes, so the tier's rate is the speed you can watch. Called every tick; a long tick runs the trips it covers.
export const pickMinutes = o => 60 / machineTier(o).perHour;
// Build 352: a Picker II or III can wait for the peak: fruit that ripens on the plant is left until it is at its peak (or past
// it, if the peak came in the night); everything else it picks as soon as it is grown, as ever
export const pickerWaits = o => !!o?.peak && (o.level || 0) >= 1;
export function togglePeak(state, x, y) { const o = stackedOf(tileAt(state.world, x, y), 'picker'); if (!o) return fail(''); if ((o.level || 0) < 1) return fail('Picker II and III can wait for the peak'); o.peak = !o.peak; if (!o.peak) return { ok: true, msg: '', float: 'Picks when grown', peak: false }; return { ok: true, msg: '', float: 'Waits for the peak', peak: true }; }
// Build 803 (Cillian: it picks nothing; the field was saffron's kin): what it leaves for your hands, said on its card
export function cormWords(state, x, y, o) { const R = machineTier(o).radius, w = state.world; let n = 0; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const c = tileAt(w, x + dx, y + dy)?.crop; if (c && !c.dead && hasCorm(state.species[c.speciesId]?.genome)) n++; } return n ? ` ${n} of the plants around it ${n === 1 ? 'has a corm' : 'have corms'}: it leaves ${n === 1 ? 'that' : 'those'} for you to pick by hand.` : ''; }
export const PICK_CUT = 0.55;   // the share of a trip spent reaching out and cutting; the rest carries it back
export function pickerTick(state, dtMinutes = 0) {
  const net = lineNet(state), w = state.world, now = state.minutes; let picked = 0;
  const pickers = machineTiles(state, 'picker'), reserved = new Set(pickers.map(p => p.t.obj.job).filter(j => j && !j.taken).map(j => j.y * w.w + j.x));
  for (const { x, y, t } of pickers) {
    const o = t.obj, P = machineTier(o), held = o.held = o.held || [];
    if (o.off || !net.on.has(y * w.w + x) || broken(state, x, y, 'picker')) { if (o.job && !o.job.taken) o.job = null; continue; }   // no power: the boom folds back, a crop already cut is kept
    for (let guard = 0; guard < 64; guard++) {
      const j = o.job;
      if (j) {
        if (!j.taken) {
          if (now < j.cut) break;
          const bt = tileAt(w, j.x, j.y), c = bt?.crop; reserved.delete(j.y * w.w + j.x);
          const g = c && !c.dead && c.growth >= 100 && state.species[c.speciesId]?.genome;
          if (!g) { o.job = null; continue; }   // gone by the time the boom got there
          const produce = harvestYield(state, bt, j.x, j.y); state.stats.harvests++; tally(state, produce.species, 'harvested', produce.qty); tallyStars(state, produce.q, produce.qty); state.stats.picked = (state.stats.picked || 0) + produce.qty; takeCO2(state, state.species[produce.species], produce.qty); c.harvests++; clearReaped(bt, g, g.regrow && makesWay(state, j.x, j.y, produce.species), state, j.x, j.y);
          j.taken = produce; if (SFX.length < 40) SFX.push({ type: 'snip', x: j.x, y: j.y });
        }
        if (now < j.done) break;
        addHeld(held, j.taken); picked += j.taken.qty; o.job = null; o.lastDone = j.done; continue;
      }
      if (heldCount(held) >= P.holds) break;
      let best = null; for (let dy = -P.radius; dy <= P.radius; dy++) for (let dx = -P.radius; dx <= P.radius; dx++) {
        const bt = tileAt(w, x + dx, y + dy), c = bt?.crop; if (!c || c.dead || c.growth < 100 || reserved.has((y + dy) * w.w + x + dx)) continue;
        if (pickerWaits(o) && ripeness(state, c) < 1) continue;   // Build 352
        if (hasCorm(state.species[c.speciesId]?.genome)) continue;   // Build 463: too delicate for the boom: picked by hand
        if (!best || (c.ripeAt ?? 0) < (best.c.ripeAt ?? 0)) best = { c, x: x + dx, y: y + dy };
      }
      if (!best) break;
      const dur = pickMinutes(o), start = Math.min(now, Math.max(now - dtMinutes, o.lastDone ?? -Infinity));   // straight on from the last trip when a long tick is caught up
      o.job = { x: best.x, y: best.y, start, cut: start + dur * PICK_CUT, done: start + dur, taken: null }; reserved.add(best.y * w.w + best.x);
    }
  }
  if (picked) { const D = today(state); D.picked = (D.picked || 0) + picked; }
  return picked;
}
// The dryers, by the clock (so a night's sleep finishes what was drying): a batch of one kind takes dryHours of that species;
// when it is done it goes on the tray (if the tray has room) and the next batch starts from the hopper on top, dated from
// when the last one finished, so catching up after a sleep keeps the timing honest. Anything already dried passes
// straight through to the tray. Returns how many pieces came off dried.
export function dryerPass(state) {
  const net = lineNet(state), idx = (x, y) => y * state.world.w + x; let done = 0;
  for (const { x, y, t } of machineTiles(state, 'dryer')) {
    const o = t.obj, D = dryerTier(o); o.held = o.held || []; o.out = o.out || [];
    for (let i = o.held.length - 1; i >= 0; i--) if (o.held[i].product) { const it = o.held[i]; const room = D.output - heldCount(o.out); if (room <= 0) break; const take = Math.min(room, it.qty); addHeld(o.out, { ...it, qty: take }); it.qty -= take; if (!it.qty) o.held.splice(i, 1); }
    const was = o.at ?? state.minutes; o.at = state.minutes;
    if (!net.on.has(idx(x, y))) { if (o.doing) { const d = state.minutes - was; o.doing.from += d; o.doing.done += d; } continue; }   // unpowered or switched off: what is in it waits, and so does the batch's clock (Build 207: it used to keep counting)
    for (let guard = 0; guard < 64; guard++) {
      if (o.doing) {
        if (state.minutes < o.doing.done) break;
        if (heldCount(o.out) + o.doing.qty > D.output) break;   // the tray is full: it waits, dried
        addHeld(o.out, { species: o.doing.species, q: o.doing.q, qty: o.doing.qty, product: 'dried' }); done += o.doing.qty;
        state.stats.dried = (state.stats.dried || 0) + o.doing.qty; const T = today(state); T.dried = (T.dried || 0) + o.doing.qty;
        var from = o.doing.done; o.doing = null;
      } else var from = state.minutes;
      const it = o.held.find(h => !h.product); if (!it) break;
      const sp = state.species[it.species]; if (!sp) { o.held.splice(o.held.indexOf(it), 1); continue; }
      const qty = Math.min(D.batch, it.qty); it.qty -= qty; if (!it.qty) o.held.splice(o.held.indexOf(it), 1);
      o.doing = { species: it.species, q: it.q || 0, qty, from, done: from + Math.round(dryHours(sp) * 60) };
    }
  }
  return done;
}
export const dryerProgress = (state, o) => !o.doing ? 0 : Math.max(0, Math.min(1, (state.minutes - o.doing.from) / Math.max(1, o.doing.done - o.doing.from)));
// A crop in hand onto a dryer: as much of the stack as its hopper takes.
export function loadDryer(state, slotIndex, x, y, n = Infinity) {
  const t = tileAt(state.world, x, y), it = state.inventory.slots[slotIndex]; if (!isDryer(t) || !it) return fail('');
  if (it.kind === 'product') return fail('Already dried');
  if (it.kind !== 'crop') return fail('Only crops dry');
  if (!inReach(state, x, y)) return fail('Too far');
  const o = t.obj; o.held = o.held || []; const room = dryerTier(o).holds - heldCount(o.held); if (room <= 0) return fail('The dryer is full');
  const take = Math.min(room, it.qty, n); removeFromSlot(state.inventory, slotIndex, take); addHeld(o.held, { species: it.species, q: it.q || 0, qty: take });
  return { ok: true, msg: '', float: `+${take} in`, count: take };
}
// The planter (Build 98): like the picker, a boom that works one bed at a time. Powered, switched on and holding seeds or
// fertiliser, it takes the nearest empty bed (one another planter is not already reaching for), swings the drill out, and at
// `drop` works a bag in if the bed has none and it has one, then sows the seed it holds; it is back at `done`. A trip takes
// 60 / perHour game minutes. It never touches a bed with a plant in it, dead or alive, or one with a machine.
export const PLANT_DROP = 0.5;   // the share of a trip spent reaching out and sowing; the rest swings back
export function planterTick(state, dtMinutes = 0) {
  const net = lineNet(state), w = state.world, now = state.minutes; let planted = 0;
  const planters = machineTiles(state, 'planter'), reserved = new Set(planters.map(p => p.t.obj.job).filter(j => j && !j.sown).map(j => j.y * w.w + j.x));
  for (const { x, y, t } of planters) {
    const o = t.obj, P = machineTier(o); o.seeds = o.seeds || []; o.bags = o.bags || [];
    if (o.off || !net.on.has(y * w.w + x) || broken(state, x, y, 'planter')) { o.job = null; continue; }   // no power: the boom folds back
    for (let guard = 0; guard < 64; guard++) {
      const j = o.job;
      if (j) {
        if (!j.sown) {
          if (now < j.drop) break;
          const b = tileAt(w, j.x, j.y); reserved.delete(j.y * w.w + j.x); j.sown = true;
          if (b && b.tilled && b.crop && !b.crop.dead && !b.fert && !b.obj && o.bags.length) { const bag = o.bags[0]; b.fert = bag.fert; bag.qty--; if (!bag.qty) o.bags.shift(); j.what = 'fert'; }   // Build 232: a growing plant whose bed has no fertiliser (a regrowing crop just picked) gets a bag worked in round it
          else if (b && b.tilled && !b.crop && !b.part && !b.obj && !o.paused && (!isTreeSpecies(state.species[sowFrom(o)?.species]) || treeFits(state, j.x, j.y))) {
            if (!b.fert && o.bags.length) { const bag = o.bags[0]; b.fert = bag.fert; bag.qty--; if (!bag.qty) o.bags.shift(); j.what = 'fert'; }
            const sd = sowFrom(o); if (sd) { tally(state, sd.species, 'planted'); b.crop = { speciesId: sd.species, growth: 0, health: 100, ripeAt: null, dead: false, plantedAt: j.drop, harvests: 0, v: (j.x * 7 + j.y * 13 + Math.floor(j.drop)) % 4 }; if (isTreeSpecies(state.species[sd.species])) { b.crop.span = TREE_SPAN; linkParts(state, j.x, j.y, TREE_SPAN); }   /* Build 765: a tree by machine takes its 2×2 too */ sd.qty--; if (!sd.qty) o.seeds = o.seeds.filter(p => p.qty > 0); today(state).planted++; planted++; j.what = 'seed'; if (SFX.length < 40) SFX.push({ type: 'plant', x: j.x, y: j.y }); }
          }
        }
        if (now < j.done) break;
        o.job = null; o.lastDone = j.done; continue;
      }
      const seedy = !!sowFrom(o), treeUp = seedy && isTreeSpecies(state.species[sowFrom(o).species]); if (!seedy && !o.bags.length) break;   // Build 253: paused, it sows nothing
      let best = null; for (let dy = -P.radius; dy <= P.radius; dy++) for (let dx = -P.radius; dx <= P.radius; dx++) {
        const b = tileAt(w, x + dx, y + dy); if (!b || !b.tilled || b.obj || b.part || reserved.has((y + dy) * w.w + x + dx) || (treeUp && !b.crop && !treeFits(state, x + dx, y + dy))) continue;
        if (b.crop ? (b.crop.dead || b.fert || !o.bags.length) : (!seedy && (o.paused || b.fert || !o.bags.length))) continue;   // Build 232: an empty bed to sow (or fertilise), or a growing one that needs a bag
        const d = Math.abs(dx) + Math.abs(dy); if (!best || d < best.d || (d === best.d && (y + dy < best.y || (y + dy === best.y && x + dx < best.x)))) best = { d, x: x + dx, y: y + dy };
      }
      if (!best) break;
      const dur = 60 / P.perHour, start = Math.min(now, Math.max(now - dtMinutes, o.lastDone ?? -Infinity));   // straight on from the last trip when a long tick is caught up
      o.job = { x: best.x, y: best.y, start, drop: start + dur * PLANT_DROP, done: start + dur, sown: false, seed: sowFrom(o)?.species ?? null }; reserved.add(best.y * w.w + best.x);
    }
  }
  if (planted) { const D = today(state); D.autoPlanted = (D.autoPlanted || 0) + planted; }
  return planted;
}
// What a machine's lamp shows (Build 87): 'stop' when it is blocked (full and can't get rid of what it holds), 'wait' when it
// is powered but has nothing to work on, null when it is fine, off or unpowered (those show already). Chests only as belt sinks.
export function machineStatus(state, x, y) {
  const t = tileAt(state.world, x, y);
  if (FACTORY.includes(t?.obj?.kind)) return t.obj.off ? null : t.obj.need?.k || null;   // Build 254
  if (isTower(t)) { let st = null; for (const o of t.stack) { const k = statusOf(state, x, y, o); if (k === 'stop') return 'stop'; st = st || k; } return st; }
  return statusOf(state, x, y, t?.obj);
}
function statusOf(state, x, y, o) {
  const w = state.world; if (!o) return null;
  if (o.kind === 'chest') return beltNet(state).sinks.has(y * w.w + x) && o.slots.every(Boolean) ? 'stop' : null;
  if (o.off || !['picker', 'hopper', 'planter', 'dryer', 'pusher'].includes(o.kind)) return null;
  if (!machinePowered(state, x, y)) return o.kind === 'hopper' ? null : 'dead';   // Build 801 (Cillian: the picker sometimes picks nothing): switched on with no power showed nothing at all. A hopper can sit on a belt another machine drives
  if (o.kind === 'pusher') return pusherCrates(state, x, y).some(c => dcrateCount(c.t.obj) >= crateHolds(state, c.t.obj)) ? 'stop' : null;   // a full crate it can't ship: the truck is full
  if (o.kind === 'picker') return heldCount(o.held) >= machineTier(o).holds ? 'stop' : null;
  if (o.kind === 'hopper') return heldCount(o.held) >= CONFIG.power.hopper.holds ? 'stop' : null;
  if (o.kind === 'planter') return heldCount(o.seeds) ? null : 'wait';
  if (heldCount(o.out) >= dryerTier(o).output) return 'stop';
  return o.doing || heldCount(o.held) ? null : 'wait';
}
export const planterCount = o => (o.seeds || []).reduce((n, s) => n + s.qty, 0) + (o.bags || []).reduce((n, b) => n + b.qty, 0);
// Seeds or bags in hand onto a planter: as much of the stack as fits.
export function loadPlanter(state, slotIndex, x, y, n = Infinity) {
  const t = machineView(tileAt(state.world, x, y), 'planter'), it = state.inventory.slots[slotIndex]; if (!t || !it) return fail('');
  if (it.kind !== 'seed' && it.kind !== 'fert') return fail('It takes seeds and fertiliser');
  if (!inReach(state, x, y)) return fail('Too far');
  const o = t.obj, C = CONFIG.power.planter; o.seeds = o.seeds || []; o.bags = o.bags || [];
  if (it.kind === 'seed') {
    const room = C.seeds - o.seeds.reduce((s, p) => s + p.qty, 0); if (room <= 0) return fail('Its seed box is full');
    const take = Math.min(n, it.qty, room); removeFromSlot(state.inventory, slotIndex, take);
    const have = o.seeds.find(p => p.species === it.species); if (have) have.qty += take; else o.seeds.push({ species: it.species, qty: take }); o.crop = it.species; if (o.was === o.crop) delete o.was; delete o.paused; state.planRev = (state.planRev || 0) + 1;   // Build 181: the crop it refills with
    return { ok: true, msg: '', float: `+${take} seeds`, count: take };
  }
  const room = C.bags - o.bags.reduce((s, p) => s + p.qty, 0); if (room <= 0) return fail('It holds no more fertiliser');
  const take = Math.min(n, it.qty, room); removeFromSlot(state.inventory, slotIndex, take);
  const key = it.fert.id || it.fert.name, have = o.bags.find(p => (p.fert.id || p.fert.name) === key); if (have) have.qty += take; else o.bags.push({ fert: it.fert, qty: take });
  return { ok: true, msg: '', float: `+${take} fertiliser`, count: take };
}
// Empty hands on a planter: its seeds and bags back into your pockets, as much as fits. Build 186: `only` = one stack
// ({ pile: 'seeds' | 'bags', i }), clicked in its panel.
export function unloadPlanter(state, x, y, only = null) {
  const t = machineView(tileAt(state.world, x, y), 'planter'); if (!t) return fail('');
  const o = t.obj; let got = 0;
  for (const [key, mk] of [['seeds', p => ({ kind: 'seed', species: p.species, qty: p.qty })], ['bags', p => ({ kind: 'fert', fert: p.fert, qty: p.qty })]]) {
    const pile = o[key] || []; if (only && only.pile !== key) continue;
    for (let i = only ? only.i : 0; i < pile.length;) { const p = pile[i], left = addItem(state.inventory, mk(p)); got += p.qty - left; if (left) { p.qty = left; break; } pile.splice(i, 1); if (only) break; }
  }
  if (!got) return fail(planterCount(o) ? 'Your pockets are full' : 'Nothing in it');
  return { ok: true, msg: '', float: `+${got} back`, got };
}
// The hoppers tip into the crate, as much as fits; the rest waits for the next cart.
export function drainHoppers(state) { const n = drainHoppersInto(state); if (n && SFX.length < 40) SFX.push({ type: 'cascade', x: BUILDINGS.crate.x, y: BUILDINGS.crate.y }); return n; }
function drainHoppersInto(state) {
  let moved = 0;
  const tip = (held, items, cap, count) => { while (held.length && !held[0].g) { const room = cap - count(); if (room <= 0) return; const it = held[0], take = Math.min(room, it.qty), key = pileKey(it); const have = items.find(c => pileKey(c) === key); if (have) have.qty += take; else items.push({ species: it.species, q: it.q || 0, qty: take, ...(it.product ? { product: it.product } : {}) }); it.qty -= take; moved += take; if (!it.qty) held.shift(); } };
  for (const { x, y, t } of machineTiles(state, 'hopper')) {
    if (!hopperByCrate(x, y, state)) continue;   // a hopper elsewhere is a store you empty by hand
    const held = t.obj.held || [];
    if (!state.truck && Math.abs(x - BUILDINGS.crate.x) <= 1 && Math.abs(y - BUILDINGS.crate.y) <= 1) tip(held, state.crate.items, state.crate.capacity, () => crateCount(state));
    for (const [dx, dy] of N4) { const n = tileAt(state.world, x + dx, y + dy); if (isDcrate(n) && held.length) tip(held, n.obj.items = n.obj.items || [], fillCap(state, n.obj), () => dcrateCount(n.obj)); }
  }
  return moved;
}
// Empty hands on a picker, a hopper or a belt tile: what it holds into your pockets, as much as fits.
// Build 179: crops or dried goods in hand onto a belt tile, as many as it holds
export function putOnBelt(state, slotIndex, x, y, n = Infinity) {
  const t = tileAt(state.world, x, y), it = state.inventory.slots[slotIndex];
  if (!t?.belt || t.obj || !it) return fail('');
  if (!ridesBelt(it)) return fail('That doesn\'t ride the belt');
  if (!inReach(state, x, y)) return fail('Too far');
  t.load = t.load || []; const room = CONFIG.power.belt.holds - heldCount(t.load); if (room <= 0) return fail('That bit of belt is full');
  const take = Math.min(room, it.qty, n); addTail(t.load, it.kind === 'egg' || it.kind === 'milk' || it.kind === 'meat' ? { ...asPile(it), qty: take } : it.kind === 'crop' || it.kind === 'product' ? { species: it.species, q: it.q || 0, qty: take, ...(it.kind === 'product' ? { product: it.product || 'dried' } : {}) } : goodsPile(it, take)); removeFromSlot(state.inventory, slotIndex, take);
  return { ok: true, msg: '', float: `+${take} on the belt`, count: take };
}
// Build 181: supplies without belts. The seed rack puts finished seeds, and the compost bin its bags, into a field chest
// touching it (and on into the chests touching that); every powered planter tops up from the chests standing on its line:
// seeds of the crop it was given (the last ones loaded by hand), and any fertiliser.
function intoChests(state, x, y, item) {
  const w = state.world, seen = new Set(), queue = []; let left = item.qty;
  for (const [dx, dy] of N4) { const k = (y + dy) * w.w + x + dx; if (isChest(tileAt(w, x + dx, y + dy)) && !seen.has(k)) { seen.add(k); queue.push(k); } }
  while (queue.length && left) { const k = queue.shift(); left = addItem(w.tiles[k].obj, { ...item, qty: left }); const cx = k % w.w, cy = (k - cx) / w.w; for (const [dx, dy] of N4) { const nk = (cy + dy) * w.w + cx + dx; if (isChest(tileAt(w, cx + dx, cy + dy)) && !seen.has(nk)) { seen.add(nk); queue.push(nk); } } }
  return left;
}
export const touchesChest = (state, x, y) => N4.some(([dx, dy]) => isChest(tileAt(state.world, x + dx, y + dy)));
// Build 230: which fertiliser a planter tops up with from the chests on its line: any bag, or only bags like one you show it
export const fertKey = f => f?.id || f?.name || '';
export function planterFertKinds(state, x, y) {   // the kinds it can see: in its own box, the chests on its line, your pockets
  const w = state.world, t = tileAt(w, x, y), o = stackedOf(t, 'planter'), seen = new Map(), add = f => { const k = fertKey(f); if (k && !seen.has(k)) seen.set(k, f); };
  for (const b of o?.bags || []) add(b.fert || b); for (const sl of state.inventory.slots) if (sl?.kind === 'fert') add(sl.fert);
  const net = lineNet(state), c = net.comp.get(y * w.w + x);
  if (c != null) for (const { x: cx, y: cy, t: ct } of chestTiles(state)) if (ct.line && net.comp.get(cy * w.w + cx) === c) for (const sl of ct.obj.slots) if (sl?.kind === 'fert') add(sl.fert);
  return [...seen.entries()].map(([key, fert]) => ({ key, fert }));
}
export function setPlanterFert(state, x, y, key) { const o = stackedOf(tileAt(state.world, x, y), 'planter'); if (!o) return fail(''); if (key) o.fertOnly = key; else delete o.fertOnly; return { ok: true, msg: '' }; }
export function supplyPass(state) {
  const w = state.world;
  for (const R of allRacks(state)) if (touchesChest(state, R.x, R.y)) {   // Build 195: every rack and bin
      for (const T of R.rack.trays) { if (!trayReady(state, T)) continue; const sp = state.species[T.item.species], n = T.item.seeds ?? seedsFromProduce(sp), left = intoChests(state, R.x, R.y, { kind: 'seed', species: T.item.species, qty: n }); if (left) { T.item.seeds = left; break; } T.item = null; T.readyAt = null; T.startedAt = null; } }
  for (const { x: cx, y: cy, cp } of placedBins(state)) { const C = { x: cx, y: cy }; if (cp?.ready && touchesChest(state, C.x, C.y)) { const n = Math.max(1, cp.readyCount || 1), left = intoChests(state, C.x, C.y, { kind: 'fert', fert: cp.ready, qty: n }); if (left) cp.readyCount = left; else { cp.ready = null; cp.readyCount = 0; } } }
  const planters = machineTiles(state, 'planter'); if (!planters.length) return;
  const net = lineNet(state), stores = new Map();
  for (const { x, y, t } of chestTiles(state)) { if (!t.line) continue; const c = net.comp.get(y * w.w + x); if (c == null) continue; if (!stores.has(c)) stores.set(c, []); stores.get(c).push(t.obj); }
  if (!stores.size) return;
  const C = CONFIG.power.planter;
  for (const { x, y, t } of planters) {
    const o = t.obj, k = y * w.w + x, list = stores.get(net.comp.get(k)); if (!list || o.off || !net.on.has(k)) continue;
    o.seeds = o.seeds || []; o.bags = o.bags || []; if (!o.crop && o.seeds[0]) o.crop = o.seeds[0].species;   // a planter from before: the seeds it holds
    refillPlanter(o, list); settlePlanter(state, o, x, y);   // Build 253: its crop's seeds, or while changing crop what there is
    let broom = C.bags - o.bags.reduce((a, p) => a + p.qty, 0);
    if (broom > 0) for (const ch of list) for (const sl of ch.slots) { if (broom <= 0) break; if (sl?.kind !== 'fert') continue; if (o.fertOnly && fertKey(sl.fert) !== o.fertOnly) continue; const take = Math.min(broom, sl.qty), key = sl.fert.id || sl.fert.name; sl.qty -= take; broom -= take; const have = o.bags.find(p => (p.fert.id || p.fert.name) === key); if (have) have.qty += take; else o.bags.push({ fert: sl.fert, qty: take }); }   // Build 230: shown a bag, it takes only that kind
    for (const ch of list) ch.slots = ch.slots.map(sl => sl && sl.qty > 0 ? sl : null);
  }
}
export const heldOn = t => isDryer(t) ? t.obj.out : isMachine(t) ? t.obj.held : t?.belt ? t.load : null;
export function takeHeld(state, x, y) {
  const t0 = tileAt(state.world, x, y), t = isTower(t0) ? machineView(t0, 'picker') : t0, held = heldOn(t); if (!held?.length) return fail(isDryer(t) ? 'Nothing dried yet' : 'Nothing in it');
  let taken = 0;
  while (held.length) { const it = held[0], left = addItem(state.inventory, pileItem(it)); taken += it.qty - left; if (left) { it.qty = left; break; } held.shift(); }
  if (!taken) return fail('Your pockets are full');
  return { ok: true, msg: '', float: `+${taken} ${isDryer(t) ? 'dried' : taken === 1 ? 'crop' : 'crops'}`, taken };
}

// ---------- the wheelbarrow ----------
// A barrow stands where you leave it. Click it to take the handles: it trails behind you and you walk slower; click again to
// let go. Crops, dried goods, seeds and fertiliser go in by the stack and stack high; E opens it like a chest.
export const barrowInv = state => state.barrow?.slots || null;
export function makeBarrow(x, y) { return { x, y, held: false, slots: { ...makeInventory(CONFIG.barrow.slots), stackCap: CONFIG.barrow.stack } }; }
export function grabBarrow(state) {
  const b = state.barrow; if (!b) return fail('No barrow');
  if (b.held) { b.held = false; return { ok: true, msg: '', float: 'Let go' }; }
  if (state.carrying) return fail('Hands full');
  if (dist(state.player.x, state.player.y, b.x + 0.5, b.y + 0.5) > CONFIG.player.reach + 0.6) return fail('Too far');
  b.held = true; delete b.doorDrop; return { ok: true, msg: '', float: 'Got it' };   /* 708: back in your hands, a door no longer holds it for you */
}
export function putInBarrow(state, slotIndex, n = Infinity) {
  const b = state.barrow, it = state.inventory.slots[slotIndex]; if (!b || !it) return fail('');
  if (!b.held && dist(state.player.x, state.player.y, b.x + 0.5, b.y + 0.5) > CONFIG.player.reach + 0.6) return fail('Too far');
  const take = Math.min(n, it.qty), left = addItem(b.slots, { ...it, qty: take }), moved = take - left;
  if (!moved) return fail('The barrow is full');
  removeFromSlot(state.inventory, slotIndex, moved);
  return { ok: true, msg: '', float: `+${moved} in the barrow`, moved };
}
// ---------- the forklift ----------
// Parked in the bay. Click it to get on: you drive at nearly twice walking pace and lift crates onto the forks, three at a
// time, with a click; click the truck to load them all; click open ground to set one down; click the forklift (or E) to get off.
export function makeForklift(x, y) { return { x, y, crates: [], mounted: false }; }
export function mountForklift(state) {
  const f = state.forklift; if (!f) return fail('No forklift'); if (state.riding) return fail('Get off the horse first');   // Build 477
  // Build 474: cattle stay on the forks when you get off, as crates do (it said: let her into a barn first)
  if (f.mounted) { f.mounted = false; f.x = state.player.x - 0.5; f.y = state.player.y - 0.5; return { ok: true, msg: '', float: 'Off' }; }
  if (state.carrying) return fail('Put down what you carry first');
  if (state.barrow?.held) return fail('Let go of the barrow first');
  if (dist(state.player.x, state.player.y, f.x + 0.5, f.y + 0.5) > CONFIG.player.reach + 0.6) return fail('Too far');
  f.mounted = true; state.player.x = f.x + 0.5; state.player.y = f.y + 0.5; state.player.dir = f.face || 'right';   // you sit facing the forks
  return { ok: true, msg: '', float: 'On' };
}
export function forkLift(state, x, y) {
  const f = state.forklift; if (!f?.mounted) return fail('Get on the forklift first');
  const t = tileAt(state.world, x, y); if (!isDcrate(t)) return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  if (f.thing) return fail('Set the machine down first');
  const bin = isBin(t.obj), K = bin ? BIN() : crateKind(state), forks = K.forks; if (f.crates.length && isBin(f.crates[0]) !== bin) return fail(bin ? 'Bins and crates don\'t share the forks' : 'Bins and crates don\'t share the forks');   // Build 384: up to three bins, a stack at once
  if (f.crates.length >= forks) return fail(`The forks hold ${forks} ${K.many}`);
  if (bin) { const all = [{ items: t.obj.items || [] }, ...(t.obj.stack || [])], take = Math.min(all.length, forks - f.crates.length), off = all.splice(all.length - take, take);   // from the top of the stack
    for (const b of off) f.crates.push({ items: b.items || [], bin: true }); if (all.length) t.obj = { kind: 'dcrate', bin: true, items: all[0].items, ...(all.length > 1 ? { stack: all.slice(1) } : {}) }; else t.obj = null; }
  else { f.crates.push({ items: t.obj.items || [], ...(t.obj.sold ? { sold: t.obj.sold } : {}) }); t.obj = null; }   // Build 399: a bought crate keeps its order
  state.beltRev = (state.beltRev || 0) + 1;
  return { ok: true, msg: '', float: `Lifted ${f.crates.length} / ${forks}` };
}
// Build 225: the forklift moves things whole. On it, click a machine (a hopper, a planter, a generator, anything the hoe
// would lift) and it comes up onto the forks with everything in it: crops, seeds, fuel, its settings. Drive it where
// you want it and click: it goes down wherever that machine could be placed (the same rules as placing a new one), as
// it was. One machine at a time, and not with crates on the forks.
export function forkLiftThing(state, x, y) {
  const f = state.forklift; if (!f?.mounted) return fail('Get on the forklift first');
  let t = tileAt(state.world, x, y); if (!t?.obj || ['chest', 'dcrate'].includes(t.obj.kind)) return fail('');
  if (isBig(t.obj) || isBigPart(t.obj)) return fail('Too heavy for the forks: the crew moves it');   // Build 307
  if (['rack', 'whdesk'].includes(t.obj.kind)) return fail('Built into the warehouse');   // Build 398
  if (f.thing || f.crates.length) return fail('The forks are full');
  if (t.cover) return fail('Take the cover off first: the hoe lifts it');
  if (!inReach(state, x, y)) return fail('Too far');
  { const A = barnAnchor(state, x, y) || stableAnchor(state, x, y); if (A) { x = A.x; y = A.y; t = tileAt(state.world, x, y); } }   // Build 619: any of a barn's four tiles lifts the barn
  if (t.obj.kind === 'cask') return forkLiftCask(state, x, y);   /* Build 657 */
  if (!FORK_LIFTS.has(t.obj.kind)) return fail('');
  if (t.obj.kind === 'stable' && t.obj.horses?.length) return fail('Horses are in it: ride them out, or lift them with the forklift, first');
  f.thing = t.obj; t.obj = null; clearBarnParts(state, x, y); clearStableParts(state, x, y); state.beltRev = (state.beltRev || 0) + 1; state.lineRev = (state.lineRev || 0) + 1; state.pipeRev = (state.pipeRev || 0) + 1;
  return { ok: true, msg: '', float: 'Lifted, as it is' };
}
// Build 361: a cow (a bull, a calf) out at grass comes up onto the forks as she is, and goes into any barn with room
// Build 666: horses no longer ride the forks (477 to 665): you ride her to the market instead
// Build 657: casks ride the forks three at a time, as crates do, and go down one a click where a crate could
export function forkLiftCask(state, x, y) {
  const f = state.forklift; if (!f?.mounted) return fail('Get on the forklift first'); const t = tileAt(state.world, x, y); if (t?.obj?.kind !== 'cask') return fail('');
  if ((f.thing && f.thing.kind !== 'casks') || f.crates.length) return fail('The forks are full'); if ((f.thing?.bs || []).length >= CONFIG.forklift.forks) return fail(`The forks take ${CONFIG.forklift.forks} casks`); if (!inReach(state, x, y)) return fail('Too far');
  if (!f.thing) f.thing = { kind: 'casks', bs: [] }; f.thing.bs.push(t.obj); t.obj = null; state.beltRev = (state.beltRev || 0) + 1;
  return { ok: true, msg: '', float: `Lifted ${f.thing.bs.length} / ${CONFIG.forklift.forks}` };
}
export function forkLiftCow(state, bx, by, i) {
  const f = state.forklift; if (!f?.mounted) return fail('Get on the forklift first'); const o = tileAt(state.world, bx, by)?.obj, b = o?.kind === 'barn' && o.herd[i]; if (!b) return fail('');
  if ((f.thing && f.thing.kind !== 'cattle') || f.crates.length) return fail('The forks are full'); if ((f.thing?.bs || []).length >= CONFIG.forklift.forks) return fail(`The forks take ${CONFIG.forklift.forks} cattle`);   /* Build 474: three abreast */ if (!cowsOut(state)) return fail('The cattle are in the barn for the night');
  const p = cowPos(state, bx, by, i, grazeOf(state).get(by * state.world.w + bx) || []); if (Math.hypot(p.x - state.player.x, p.y - state.player.y) > CONFIG.player.reach + 1.2) return fail('Too far');
  if (!f.thing) f.thing = { kind: 'cattle', level: b.look || 0, bs: [] }; f.thing.bs.push(b); o.herd.splice(i, 1); state.beltRev = (state.beltRev || 0) + 1;
  return { ok: true, msg: '', float: `Lifted the ${cowWord(state, b).toLowerCase()}` };
}
// Build 644: a snowball leaves your pocket as it flies: the game draws the throw and the splat, and a friend on the farm sees it too
export function throwSnowball(state, slotIndex) { const it = state.inventory.slots[slotIndex]; if (it?.kind !== 'snowball') return fail('Hold a snowball'); removeFromSlot(state.inventory, slotIndex, 1); return { ok: true, msg: '' }; }
export function forkSetThing(state, x, y) {
  const f = state.forklift; if (!f?.mounted || !f.thing) return fail('Nothing on the forks');
  if (!inReach(state, x, y)) return fail('Too far');
  if (f.thing.kind === 'casks') { const t = tileAt(state.world, x, y); if (!t || !isCleared(state.world, x, y) || t.t !== 'grass' || (t.track && underTruck(state, x, y)) || t.tilled || t.obj || t.belt || isTruckTile(x, y, state.truck?.level)) return fail(t?.obj ? 'Something stands there' : 'Not here');   /* Build 657: a cask down where a crate could go */
    const bs = f.thing.bs; t.obj = bs.pop(); if (!bs.length) f.thing = null; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: 'Set down' }; }
  if (f.thing.kind === 'cattle') { { const A = barnAnchor(state, x, y); if (A) { x = A.x; y = A.y; } } const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'barn') return fail('She goes into a barn: click one with room');   // Build 361
    const bs = f.thing.bs || []; let n = 0; while (bs.length && o.herd.length < CONFIG.cows.perBarn) { o.herd.push(Object.assign(bs.shift(), { inAt: state.minutes })); n++; }   // Build 474: all that fit
    if (!n) return fail(`A barn houses ${CONFIG.cows.perBarn} cattle`); if (!bs.length) f.thing = null; else f.thing.level = bs[0].look || 0; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: n === 1 ? 'Into the barn' : `${n} into the barn` }; }
  const o = f.thing, it = { kind: o.kind, qty: 1, ...(o.level != null ? { level: o.level } : {}) }, keep = state.inventory.slots, sel = state.selected;
  state.inventory.slots = [...keep, it]; let r;   // placed by the rules for a new one of its kind, from a pocket of its own, then swapped for the one on the forks
  try { r = useItem(state, keep.length, x, y); } finally { state.inventory.slots = keep; state.selected = sel; }
  const t = tileAt(state.world, x, y); if (!r?.ok || t?.obj?.kind !== o.kind) return r?.ok ? fail('Not here') : r;
  t.obj = o; f.thing = null; state.beltRev = (state.beltRev || 0) + 1; state.lineRev = (state.lineRev || 0) + 1; state.pipeRev = (state.pipeRev || 0) + 1;
  return { ok: true, msg: '', float: 'Set down' };
}
export function forkDrop(state, x, y) {
  const f = state.forklift; if (!f?.mounted) return fail(''); if (!f.crates.length) return fail('Nothing on the forks');
  const t = tileAt(state.world, x, y); if (!t) return fail('');
  const bin = isBin(f.crates[0]), onto = bin && isBin(t.obj) && !foodCrate(t.obj) ? t.obj : null;   // Build 384: bins go down as a stack, or onto one, three high at most
  if (!onto && (!isCleared(state.world, x, y) || t.t !== 'grass' || (t.track && underTruck(state, x, y)) || t.tilled || t.obj || t.belt || isTruckTile(x, y, state.truck?.level))) return fail(t?.obj ? 'Something stands there' : t.belt ? 'A belt runs there' : t.track ? 'That is where the truck parks' : 'Not here');   // Build 367: the track too
  if (!inReach(state, x, y)) return fail('Too far');
  if (bin) { const room = BIN().stack - (onto ? binStack(onto) : 0); if (room <= 0) return fail(`Bins stack ${BIN().stack} high`); const down = f.crates.splice(Math.max(0, f.crates.length - room), room);
    if (onto) onto.stack = [...(onto.stack || []), ...down.map(b => ({ items: b.items }))]; else t.obj = { kind: 'dcrate', bin: true, items: down[0].items, ...(down.length > 1 ? { stack: down.slice(1).map(b => ({ items: b.items })) } : {}) };
    state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: onto ? `Stacked: ${binStack(onto)} high` : down.length > 1 ? `Set down, ${down.length} high` : 'Set down' }; }
  { const c = f.crates.pop(); t.obj = { kind: 'dcrate', items: c.items, ...(c.sold ? { sold: c.sold } : {}) }; } state.beltRev = (state.beltRev || 0) + 1;
  return { ok: true, msg: '', float: 'Set down' };
}
export function forkLoad(state) {
  const f = state.forklift; if (!f?.mounted) return fail(''); if (!state.truck) return fail('No truck');
  const p = state.player, near = nearestTruck(state, p.x, p.y)[0], b = near.b, TS = near.T;   // Build 219: the truck you drive up to
  if (truckAway(state, b)) return fail(AWAY_MSG);
  if (near.d > CONFIG.player.reach + 0.6) return fail('Too far');
  if (p.x > TS.x + 0.6) return fail('Drive round to the tailgate: the open end of the truck, on its left');   // Build 98: the forks go in over the tailgate
  const T = truckOf(state, b), bed = T.bed = T.bed || [], room = truckSlots(state, b); let n = 0;
  let food = 0, bins = 0, unsold = 0, warm = 0; for (let i = f.crates.length - 1; i >= 0; i--) { const c = f.crates[i]; if (!dcrateCount(c)) continue; if (vanFood(c)) { food++; continue; } if (isBin(c) && !T.freight) { bins++; continue; } if (shopOpen(state) && (!c.sold || !!c.sold.far !== !!T.freight)) { unsold++; continue; } if (shopOpen(state) && coldCrate(c) && !T.freight && !T.cold) { warm++; continue; } if (bed.length >= room) break; bed.push({ items: c.items, ...(isBin(c) ? { bin: true } : {}), ...(c.sold ? { sold: c.sold } : {}) }); f.crates.splice(i, 1); n++; }   // Build 384: bins only onto the freight vehicle   // Build 275: food stays on the forks for the van   // Build 400: far orders onto the freight vehicle, near ones onto a truck
  if (!n) return fail(warm ? 'Milk and meat go on the refrigerated truck: the first truck, once its unit is fitted' : unsold ? (T.freight ? 'Only a crate a far buyer has bought goes by train' : 'Only a crate a near buyer has bought goes on a truck: far orders go by train') : bins ? 'Bulk bins go by rail: load them onto the freight vehicle' : food ? 'Food goes on the van, at its stop by the kitchen: the truck takes crops' : f.crates.length ? (bed.length >= room ? `The truck is full: ${room} crates` : 'Those crates are empty: put something in them first') : 'Nothing on the forks');
  return { ok: true, msg: '', float: `Loaded ${n}: ${bed.length} / ${room}`, n, b };
}
// ---------- the model farm ----------
// A farm with every machine set up and running, as a guide: a windmill on the pipe from the well, one block of carrots under a Sprinkler II with a Planter III and a
// Picker III on the path through it, a belt to a splitter, one way to a dryer and on across the track to a hopper by the
// truck's crates, the other way to a hopper by the porch crate. Opened with ?demo in the address; never saved.
export function makeModelFarm() {
  const state = createState(42); const w = state.world, tile = (x, y) => w.tiles[y * w.w + x]; state.guide.hidden = true;   // Build 168: no beginner's notebook on the model farm
  for (const key of ['0,0', '1,0', '0,1', '1,1', '2,0', '2,1', '3,0', '3,1']) if (!w.chunks.includes(key)) w.chunks.push(key);   // the clearing runs east to the forest road
  takeTools(state); fillCan(state); state.money = 1200; state.crate.extensions = 3; state.crate.capacity = CONFIG.crate.capacity + 3 * 12;
  state.truck = { level: 0, bed: [] }; parkTruck(state); state.unlocks = { stall: true, cellar: true, exchange: true }; state.hasBench = true; state.hasCompost = true;
  const carrot = Object.values(state.species).find(sp => sp.name === 'Carrot');
  // pipe from the well down to the block's path, and the path itself: line from the generator, pipe to the sprinkler
  for (let y = BUILDINGS.well.y + 1; y <= 25; y++) tile(34, y).pipe = true;
  for (let x = 29; x <= 34; x++) tile(x, 25).pipe = true;
  tile(34, 21).obj = { kind: 'pump', level: 1 };   // a windmill on the way down: the well alone reaches six tiles, the block is fourteen away
  for (let x = 26; x <= 35; x++) tile(x, 25).line = true;
  tile(26, 25).obj = { kind: 'generator', level: 1, fuel: 7 };
  // the block: beds two rows above and below the path, carrots at every stage
  let k = 0; for (const y of [23, 24, 26, 27]) for (let x = 27; x <= 31; x++) { const t = tile(x, y); t.tilled = true; t.moisture = 55; t.crop = { speciesId: carrot.id, growth: (k * 23) % 100, health: 100, ripeAt: null, dead: false, plantedAt: state.minutes, harvests: 0, v: k % 4 }; if (t.crop.growth >= 100) t.crop.ripeAt = state.minutes; k++; }
  tile(29, 25).obj = { kind: 'sprinkler', level: 1 }; tile(29, 25).stack = [{ kind: 'planter', level: 1, seeds: [{ species: carrot.id, qty: 30 }], bags: [] }, { kind: 'picker', level: 1, held: [] }];   // Build 89: one tower   // tier II, like the sprinkler: a tier is built to work its sprinkler's block from the tile beside it
  // the belt: from beside the picker east along the path to a splitter; one way on to the dryer, the other down to a hopper by the porch crate
  for (const x of [30, 31, 32, 33]) { tile(x, 25).belt = true; tile(x, 25).load = []; }
  tile(32, 25).obj = { kind: 'splitter', turn: 0 };
  tile(32, 26).belt = true; tile(32, 26).load = []; tile(33, 26).obj = { kind: 'chest', level: 1, slots: new Array(chestSlots(1)).fill(null) };   // a large chest at the end of the short branch: fresh carrots for the market
  tile(34, 25).obj = { kind: 'dryer', held: [], out: [], doing: null };
  // out of the dryer: belt east then south across the track to a hopper in the bay, beside the truck's crates
  tile(35, 25).belt = true; tile(35, 25).load = []; for (let y = 26; y <= 28; y++) { tile(35, y).belt = true; tile(35, y).load = []; tile(35, y).line = true; }
  tile(35, 29).line = true; tile(35, 29).obj = { kind: 'hopper', held: [] };
  tile(36, 29).obj = { kind: 'dcrate', items: [] }; tile(35, 30).obj = { kind: 'dcrate', items: [] };   // two crates set beside the hopper, as you would set them
  // Build 105, a test kit: everything the catalogue sells for carrying and loading, so it can be tried without buying it.
  // The forklift in the bay beside three full crates; the truck size can be swapped from its panel here.
  state.forklift = makeForklift(34, 31);   // the bay's left corner, in view (the right one hides under the bars)
  for (const x of [36, 37, 38]) tile(x, 30).obj = { kind: 'dcrate', items: [{ species: carrot.id, q: 0, qty: crateHolds(state) }] };
  state.barrow = makeBarrow(31, 28); addItem(state.barrow.slots, { kind: 'crop', species: carrot.id, qty: 40 });   // by the chests, where you start
  // the three sizes of field chest by the beds, stocked and labelled
  for (let x = 27; x <= 31; x++) tile(x, 27).cover = true;   // Build 114: the bottom row of the block under covers
  const stock = [[{ kind: 'seed', species: carrot.id, qty: 40 }, { kind: 'fuel', qty: 12 }, { kind: 'cover', qty: 12 }], [{ kind: 'crop', species: carrot.id, qty: 99 }, { kind: 'crop', species: carrot.id, qty: 60 }], [{ kind: 'belt', qty: 30 }, { kind: 'line', qty: 30 }, { kind: 'pipe', qty: 20 }]];
  [26, 27, 28].forEach((x, lv) => { const o = { kind: "chest", level: lv, slots: new Array(chestSlots(lv)).fill(null) }; for (const it of stock[lv]) addItem(o, it); tile(x, 28).obj = o; });
  setChestLabel(tile(26, 28).obj, { text: 'SEEDS', item: { kind: 'seed', species: carrot.id } }); setChestLabel(tile(27, 28).obj, { text: 'CARROTS' }); setChestLabel(tile(28, 28).obj, { text: 'PARTS', item: { kind: 'belt' } });
  // Build 292: strawberry jam, made by machines from field to van. A second block below the first, strawberries at every
  // stage under a tower; its picker sets them on a belt east into the kitchen: the jam kettle, a belt to the packer, a belt
  // down to the van's crate. One generator powers the tower and the kitchen; the chest on its line holds sugar and jars.
  for (const key of ['0,2', '1,2', '2,2', '0,3', '1,3', '2,3']) if (!w.chunks.includes(key)) w.chunks.push(key);
  const straw = makeSpecies(WILD_BASES.strawberry, { name: WILD_NAMES.strawberry, shop: true, discoveredDay: null }); state.species[straw.id] = state.species[straw.id] || straw;
  for (let y = 26; y <= 34; y++) tile(32, y).pipe = true; for (let x = 29; x <= 31; x++) tile(x, 34).pipe = true;   // water on down from the first block's pipe
  tile(32, 30).obj = { kind: 'pump', level: 1 };
  k = 0; for (const y of [32, 33, 35, 36]) for (let x = 27; x <= 31; x++) { const t = tile(x, y); t.tilled = true; t.moisture = 55; t.crop = { speciesId: straw.id, growth: k % 2 ? 100 : (k * 29 + 11) % 100, health: 100, ripeAt: null, dead: false, plantedAt: state.minutes, harvests: 0, v: k % 4 }; if (t.crop.growth >= 100) t.crop.ripeAt = state.minutes; k++; }
  tile(29, 34).obj = { kind: 'sprinkler', level: 1 }; tile(29, 34).stack = [{ kind: 'planter', level: 1, seeds: [{ species: straw.id, qty: 30 }], bags: [] }, { kind: 'picker', level: 1, held: [] }];
  tile(26, 34).obj = { kind: 'generator', level: 1, fuel: 10 }; for (let x = 26; x <= 36; x++) tile(x, 34).line = true;
  state.kitchen = { ...(state.kitchen || {}), on: true, book: state.kitchen?.book || {} };
  for (let y = 33; y <= 35; y++) for (let x = 33; x <= 37; x++) tile(x, y).kfloor = true;
  for (const x of [30, 31, 32, 33, 35, 37]) { tile(x, 34).belt = true; tile(x, 34).load = []; tile(x, 34).bdir = x === 37 ? 2 : 1; }   // east, and the last one down into the crate
  tile(34, 34).obj = { ...STATIONS.kettle.make(), kind: 'kettle', set: { batch: 12, sugar: 4 } };   // twelve strawberries and four sugar: Good jam
  tile(36, 34).obj = { ...STATIONS.packer.make(), kind: 'packer' };
  tile(37, 35).obj = { ...STATIONS.dispatch.make(), kind: 'dispatch' }; tile(37, 35).line = false;
  tile(33, 33).line = true; tile(33, 33).obj = { kind: 'chest', level: 1, slots: new Array(chestSlots(1)).fill(null) }; addItem(tile(33, 33).obj, { kind: 'sugar', qty: 99 }); addItem(tile(33, 33).obj, { kind: 'jar', qty: 99 }); addItem(tile(33, 33).obj, { kind: 'jar', qty: 99 });
  setChestLabel(tile(33, 33).obj, { text: 'KITCHEN', item: { kind: 'sugar' } });
  // Build 293: soup and bread, by machine too. Helpers: a tower over a block of one crop, a run of belt one way, a chest of supplies
  const crop = key => { const sp = makeSpecies(WILD_BASES[key], { name: WILD_NAMES[key], shop: true, discoveredDay: null }); return state.species[sp.id] = state.species[sp.id] || sp; };
  const block = (sp, tx, ty, seed) => { let n = 0; for (const y of [ty - 2, ty - 1, ty + 1, ty + 2]) for (let x = tx - 2; x <= tx + 2; x++) { const t = tile(x, y); t.tilled = true; t.moisture = 55; t.crop = { speciesId: sp.id, growth: n % 2 ? 100 : (n * seed + 11) % 100, health: 100, ripeAt: null, dead: false, plantedAt: state.minutes, harvests: 0, v: n % 4 }; if (t.crop.growth >= 100) t.crop.ripeAt = state.minutes; n++; }
    tile(tx, ty).obj = { kind: 'sprinkler', level: 1 }; tile(tx, ty).stack = [{ kind: 'planter', level: 1, seeds: [{ species: sp.id, qty: 30 }], bags: [] }, { kind: 'picker', level: 1, held: [] }]; };
  const belt = (cells, dir) => { for (const [x, y] of cells) { const t = tile(x, y); t.belt = true; t.load = []; t.bdir = dir; } };
  const run = (x0, x1, y) => { const out = []; for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) out.push([x, y]); return out; }, col = (x, y0, y1) => { const out = []; for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) out.push([x, y]); return out; };
  const station = (x, y, kind, set) => { tile(x, y).obj = { ...STATIONS[kind].make(), kind, ...(set ? { set } : {}) }; };
  const supplies = (x, y, label, icon, items) => { const o = { kind: 'chest', level: 1, slots: new Array(chestSlots(1)).fill(null) }; for (const it of items) addItem(o, it); setChestLabel(o, { text: label, item: { kind: icon } }); tile(x, y).obj = o; tile(x, y).line = true; };
  // soup, to the west: tomatoes above, onions below, each block's belt into the soup kettle from its own side (eight
  // tomatoes from the north, four onions from the south: Good onion and tomato soup), then the packer and the van's crate
  for (let cx = -3; cx <= -1; cx++) for (let cy = 0; cy <= 3; cy++) if (!w.chunks.includes(`${cx},${cy}`)) w.chunks.push(`${cx},${cy}`);
  block(crop('tomato'), 22, 25, 31); block(crop('onion'), 22, 32, 37);
  for (const [x, y] of [...run(22, 28, 25), ...col(25, 26, 32), ...run(22, 24, 32), ...run(17, 24, 28)]) tile(x, y).pipe = true;   // on from the carrots' pipe, under the path
  tile(25, 27).obj = { kind: 'pump', level: 1 };
  for (const [x, y] of [...run(19, 22, 25), ...col(19, 26, 31), ...run(19, 22, 32), ...run(15, 18, 28)]) tile(x, y).line = true;
  tile(19, 29).obj = { kind: 'generator', level: 2, fuel: 20 };   // a Generator III: two towers and the kitchen draw 13
  for (let y = 27; y <= 31; y++) for (let x = 14; x <= 18; x++) tile(x, y).kfloor = true;
  belt(run(17, 21, 25), 3); tile(17, 25).bdir = 2; belt(col(17, 26, 27), 2); belt(run(17, 21, 32), 3); tile(17, 32).bdir = 0; belt(col(17, 29, 31), 0);
  station(17, 28, 'stockpot', { batch: 12, s0: 8, s2: 4, water: 100, salt: 4, mins: 90, heat: 2, blend: 1 });
  belt([[16, 28]], 3); station(15, 28, 'packer'); belt([[15, 29]], 2); station(15, 30, 'dispatch'); tile(15, 29).line = false;
  supplies(18, 29, 'SOUP', 'salt', [{ kind: 'salt', qty: 99 }, { kind: 'tub', qty: 99 }, { kind: 'tub', qty: 99 }]);
  // bread, to the south: a block of wheat; the mill, the mixer (water off the pipe under it, salt and yeast from the chest),
  // the proofer, the belt oven, the packer and the van's crate in a row on the kitchen floor
  for (let cx = 0; cx <= 3; cx++) for (let cy = 4; cy <= 5; cy++) if (!w.chunks.includes(`${cx},${cy}`)) w.chunks.push(`${cx},${cy}`);
  block(crop('wheat'), 29, 42, 41);
  for (const [x, y] of [...col(32, 35, 42), ...run(29, 34, 42)]) tile(x, y).pipe = true; tile(32, 38).obj = { kind: 'pump', level: 1 };
  for (const [x, y] of run(26, 40, 42)) tile(x, y).line = true; tile(26, 42).obj = { kind: 'generator', level: 2, fuel: 20 };
  for (let y = 41; y <= 43; y++) for (let x = 32; x <= 41; x++) tile(x, y).kfloor = true;
  belt([[30, 42], [31, 42], [33, 42], [35, 42], [37, 42], [39, 42]], 1); belt([[41, 42]], 2);
  station(32, 42, 'mill'); station(34, 42, 'mixer', { wet: 90, salt: 4, yeast: 4, sugar: 0 }); station(36, 42, 'proofer'); station(38, 42, 'tunnel', { heat: 2, until: 66 }); station(40, 42, 'packer'); station(41, 43, 'dispatch');
  supplies(33, 41, 'BREAD', 'yeast', [{ kind: 'salt', qty: 99 }, { kind: 'yeast', qty: 99 }, { kind: 'breadbag', qty: 99 }, { kind: 'breadbag', qty: 99 }]);
  // Build 296: pie, both ways. To the south-west a block of wheat for the pastry and a block of pumpkins for the filling:
  // the wheat goes up to the mill, the mixer makes pastry, the pie filler fills it with pumpkin and puts a vented lid on,
  // the belt oven bakes it, the packer boxes it and the van's crate takes it: Good Pumpkin Pie. Beside them a corner for
  // making a pie by hand: the mixing bowl, a cutting board and an oven, and a chest with all it takes
  for (let cx = -5; cx <= -1; cx++) for (let cy = 3; cy <= 5; cy++) if (!w.chunks.includes(`${cx},${cy}`)) w.chunks.push(`${cx},${cy}`);
  block(crop('wheat'), 11, 42, 43); block(crop('pumpkin'), 21, 42, 47);
  for (const [x, y] of [...col(25, 33, 42), ...run(11, 24, 42), ...col(16, 38, 41)]) tile(x, y).pipe = true; tile(25, 37).obj = { kind: 'pump', level: 1 }; tile(24, 42).obj = { kind: 'pump', level: 1 };
  for (const [x, y] of run(8, 21, 42)) tile(x, y).line = true; tile(8, 42).obj = { kind: 'generator', level: 1, fuel: 20 };   // the towers' own line
  for (let y = 37; y <= 39; y++) for (let x = 13; x <= 23; x++) tile(x, y).kfloor = true;
  for (const [x, y] of run(13, 22, 38)) tile(x, y).line = true; tile(13, 38).obj = { kind: 'generator', level: 2, fuel: 20 };
  belt(run(12, 13, 42), 1); belt(col(14, 39, 42), 0); belt(run(19, 20, 42), 3); belt(col(18, 39, 42), 0);   // wheat up to the mill, pumpkins up to the filler
  belt([[15, 38], [17, 38], [19, 38], [21, 38]], 1); belt([[23, 38]], 2);
  station(14, 38, 'mill'); station(16, 38, 'mixer', { wet: 100, salt: 3, yeast: 0, sugar: 0 }); tile(16, 38).obj.shape = 'pastry';
  station(18, 38, 'piefill', { batch: 12, sugar: 3, lid: 1 }); station(20, 38, 'tunnel', { heat: 2, until: 72 }); station(22, 38, 'packer'); station(23, 39, 'dispatch');
  supplies(15, 37, 'PIE', 'salt', [{ kind: 'salt', qty: 99 }, { kind: 'piebox', qty: 99 }, { kind: 'piebox', qty: 99 }, { kind: 'sugar', qty: 99 }]);
  // (Build 297: the pie filler adds three spoons of sugar to twelve pumpkins, as a pumpkin pie wants)
  // the corner for a pie by hand
  for (let y = 37; y <= 39; y++) for (let x = 7; x <= 11; x++) tile(x, y).kfloor = true;
  for (const [x, y] of run(7, 10, 39)) tile(x, y).line = true; tile(10, 38).line = true; tile(7, 39).obj = { kind: 'generator', level: 0, fuel: 10 };
  station(8, 38, 'bowl'); station(9, 38, 'cutboard'); station(10, 38, 'oven');
  { const o = { kind: 'chest', level: 2, slots: new Array(chestSlots(2)).fill(null) }; const flour = { kind: 'flour', species: crop('wheat').id, q: 0, qty: 36 }; flour.tint = [38, 0.5, 0.8];
    for (const it of [flour, { kind: 'salt', qty: 24 }, { kind: 'sugar', qty: 24 }, { kind: 'piebox', qty: 24 }, { kind: 'crop', species: crop('strawberry').id, q: 0, qty: 24 }, { kind: 'crop', species: crop('blueberry').id, q: 0, qty: 24 }, { kind: 'crop', species: crop('potato').id, q: 0, qty: 12 }, { kind: 'crop', species: crop('onion').id, q: 0, qty: 12 }, { kind: 'crop', species: crop('carrot').id, q: 0, qty: 12 }, { kind: 'crop', species: crop('chilli').id, q: 0, qty: 6 }, { kind: 'crop', species: crop('pumpkin').id, q: 0, qty: 12 }]) addItem(o, it);
    setChestLabel(o, { text: 'PIE KIT', item: { kind: 'piebox' } }); tile(11, 38).obj = o; }
  // Build 421: the online shop's warehouse with its crane and rollers at work. The shop itself stays shut here (the bay's
  // pusher still loads unbought crates), but six crates on the racks are bought already: the crane brings each down to the
  // OUT rollers, and they roll out to the dock and onto the truck. A full crate waits on the IN dock to roll in and be shelved
  buildWarehouse(state); state.warehouseKit = { crane: true, rollers: true }; whAutoOf(state);
  { const sps = [carrot.id, straw.id], full = sp => [{ species: sp, q: 1, qty: crateHolds(state) }]; let no = 0;
    WH_RACKS.forEach((R, k) => { const o = tile(R.x, R.y).obj; for (let i = 0; i < 3; i++) if ((k + i) % 3 !== 2) o.shelves[i] = (k + i) % 4 === 0 && no < 6 ? { items: full(sps[k % 2]), sold: { no: ++no, at: state.minutes, worth: 30, value: 24, rate: 0.8 } } : { items: full(sps[(k + i) % 2]), listedAt: state.minutes }; });
    tile(WH_DOCKS.in.x, WH_DOCKS.in.y).obj = { kind: 'dcrate', items: full(carrot.id) }; }
  state.van = state.van || { level: 0, bed: [] }; parkVan(state);
  { const ok = (x, y) => { const t = tile(x, y); return t && roamable(state, x, y) && !t.pipe && !t.line; };   // Build 316: a coop of four hens on open grass, corn in the trough and eggs in the nest
    let at = null; for (let y = 4; y < w.h - 4 && !at; y++) for (let x = 4; x < w.w - 4 && !at; x++) { let n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (ok(x + dx, y + dy)) n++; if (n === 25) at = { x, y }; }
    if (at) { const corn = crop('corn'); tile(at.x, at.y).obj = { kind: 'coop', hens: (d => [{ look: 0, born: d - 12, meals: 14, lay: 0.92 }, { look: 1, born: d - 9, meals: 9, lay: 0.85 }, { look: 2, born: d - 50, meals: 48, lay: 0.8 }, { look: 1, sex: 'rooster', born: d - 10, meals: 10, lay: 0.95 }, { look: 1, chick: true, born: d - 1, meals: 1, lay: 0.93, mum: { look: 0 }, dad: { look: 1 } }].map(b => ({ ...b, fed: { species: corn.id, q: 0 } })))(Math.floor(state.minutes / 1440)), hatch: true, eggs: [{ species: corn.id, q: 0, qty: 6 }], born: 5 }; tile(at.x + 2, at.y + 1).obj = { kind: 'feeder', feed: [{ species: corn.id, q: 0, qty: 30 }] }; state.modelCoop = at; } }   // Build 327: its feeder beside it (Build 332: a rooster, a chick, an old hen, hatching on)
  state.lineRev = 1; state.beltRev = 1; state.pipeRev = 1;
  state.player.x = 29.5; state.player.y = 28.5; state.player.dir = 'up';
  state.minutes = (dayOf(state) - 1) * 1440 + 9 * 60;
  return state;
}

// ---------- sleep ----------
// Build 314: every dollar the night moved, as the paper's ledger adds it up (its 'The night' row)
export const nightNet = r => Math.round(((r.sale?.total || 0) + (r.van?.total || 0) + (r.bank?.paid || 0) + (r.exchange?.divs || 0) - (r.water?.bill || 0) - (r.fuelBill?.bill || 0) - (r.loan?.taken || 0)) * 100) / 100;
export function sleep(state, opts = {}) {
  const report = { day: dayOf(state) + 1, forced: !!opts.forced, rain: false, breeder: null, compost: null, lines: [], notes: {} };
  const note = (k, t) => { report.lines.push(t); (report.notes[k] ||= []).push(t); };   // Build 233: each line also filed under its column of the morning paper
  if (bedtimeOvens(state)) note('farm', 'You turned the oven off before bed: the tray waits as it was.');   // Build 248
  if (bedtimeStoves(state)) note('farm', 'You turned the stove off before bed: the pot waits as it was.');   // Build 242
  { const R = releaseImpound(state); if (R) { note('farm', R.line); report.released = R; } }
  if (state.freightSoon) { delete state.freightSoon; state.freightOpen = true; state.freightCut = true; report.railway = true; note('town', 'The railway now takes goods from farms: a goods train every few days from the station down the road. The freight bay is in the catalogue.'); }   // Build 386   // Build 380: the night in the cell is over
  if (state.shopSoon) { delete state.shopSoon; state.shopOffered = true; report.shopOffer = true; note('town', 'Farms sell online now: buyers order whole crates and a truck takes them. The warehouse is in the catalogue, under Online: once it stands, the town stops buying and your crates sell from its racks.'); }   // Build 399
  if (!state.brackish) { state.brackish = true; note('farm', 'The well water is brackish. Crops grow on it as they always have, but to drink it leaves you thirsty again sooner. Clean water is better: the market fountain, the bar\'s bottles, rain. A water filter on the pipe makes the line\'s water clean, and crops grown on clean water give more.'); }   // Build 349: once
  const r = makeRng(state.seed ^ hashString('night' + dayOf(state)));
  const awayAt = state.market?.at ? state.market.room : null;   // Build 226: you pass out where you stand, and wake there (the cellar never shuts; the square and the Exchange don't mind)
  if (awayAt) note('night', awayAt === 'cellar' || awayAt === 'vault' ? `You slept it off in the ${awayAt === 'vault' ? 'Vault' : 'Root Cellar'}, where you dropped.` : awayAt === 'hall' ? 'You slept it off on a bench in the Exchange.' : 'You slept it off on a bench in the square.');   // Build 143: open all night: you wake where you were
  // jump to wakeHour of the next day (or of today if it's already past midnight)
  const fedAtBed = Math.min(state.hunger ?? 100, state.thirst ?? 100) / 100;
  const h = hourOf(state);
  const dayStart = (dayOf(state) - 1) * MIN_PER_DAY;
  const wakeAt = (h < CONFIG.time.wakeHour ? dayStart : dayStart + MIN_PER_DAY) + CONFIG.time.wakeHour * 60;
  // the compost bin: the lid shuts at bedtime and a heap of enough plants has rotted down by morning
  const composting = new Set();
  for (const { cp } of allBins(state)) if (!cp.running && !cp.ready && compostCount(state, cp) >= CONFIG.fertiliser.compostMinInputs) { startCompost(state, wakeAt, cp); composting.add(cp); }   // Build 195: every bin
  const m0 = state.minutes; if (hourOf(state) < CONFIG.time.wakeHour) state.minutes = Math.floor(m0 / MIN_PER_DAY) * MIN_PER_DAY - 1;   /* Build 701: past midnight it is still the evening that ends: run that day's races, not the morning's (Cillian: it said who won before they ran) */
  const raceLines = raceNight(state); state.minutes = m0; const goneBefore = (state.races?.gone || []).length, champsBefore = (state.races?.champions || []).length;   // Build 495: the day's meeting is run at nightfall, before the clock rolls (486 ran it at dawn of the next day, so no race was ever caught live)
  for (let left = wakeAt - state.minutes; left > 0;) { const step = Math.min(30, left); state.minutes += step; tick(state, step, { asleep: true }); left -= step; }
  state.minutes = wakeAt; nightKeeps(state, m0);
  { const told = state.told || (state.told = {}), IC = CONFIG.kitchen.icecream;   // Build 462: say when ice cream opens, and when the store can be built
    if (!told.icecream && (state.lifetime || 0) >= IC.gate && kitchenOpen(state)) { told.icecream = true; note('town', 'Ice cream opens: an ice cream machine and an ice cream truck are in the kitchen catalogue, at the Kitchen supplies sign.'); }
    if (!told.icestore && (state.icecream?.sold || 0) >= IC.store.unlockTubs && !state.icecream?.store) { told.icestore = true; note('town', `Your ice cream truck has sold ${IC.store.unlockTubs} tubs: a store of your own can be built past the butcher's. Build it from the truck's panel.`); } }
  { const sm = storeMorning(state); if (sm) { report.icestore = sm; note('town', `The ice cream store is built, past the butcher's: walk in at its door. Set machines and freezers on its work floor; tubs in its freezers sell over the counter.${sm.tubs != null ? ` The truck has retired: its freezer stands in the store${sm.tubs ? ` with its ${sm.tubs} ${sm.tubs === 1 ? 'tub' : 'tubs'}` : ''}${sm.fuel ? `, its ${sm.fuel} ${sm.fuel === 1 ? 'can' : 'cans'} of fuel are in the porch chest` : ''}${sm.server ? ', and its server works behind the counter' : ''}.` : ''}`); } }   // Build 452 (Build 455: the truck retires)
  { const cv = caveMorning(state); if (cv) report.cave = cv; const bl = cheeseMorning(state); if (bl) report.cave = { ...(report.cave || {}), blue: bl }; }   // Build 435: the cave dug, or a room of it (Build 436: a wheel gone blue)
  if (state.railBuild && dayOf(state) >= state.railBuild) { delete state.railBuild; state.freightOpen = true; state.freightCut = true; report.railway = true; if (!state.truck4?.freight) { state.truck4 = { level: 0, bed: [], freight: true }; parkTruck(state, 3); } note('town', 'The railway is built: a goods train every few days from the station down the road, and your freight bay in the fourth lane.'); }   // Build 399: bought, then built (ready the morning of its day)
  if (state.market?.at) M.wakeHere(state);   // Build 226: a new day at the market round you
  report.day = dayOf(state); state.lookDay = report.day;   // Build 169: the season's colours move on while you sleep
  report.dried = dryerPass(state);   // the night's drying
  if (report.dried) note('farm', `The dryer finished ${report.dried} overnight.`);
  // how well you slept: fed and watered → full energy; starving or parched → down to wakeFloor of it
  const fed = fedAtBed, F = CONFIG.needs.wakeFloor;
  const rested = Math.round(state.energyMax * (F + (1 - F) * fed));
  state.energy = opts.forced ? Math.round(rested * 0.6) : rested;
  const pct = Math.round(state.energy / state.energyMax * 100), need = (state.hunger ?? 100) <= (state.thirst ?? 100) ? 'hungry' : 'thirsty';
  report.night = opts.forced && fed < 0.5 ? `You passed out at 2am, ${need}, and woke groggy with ${pct}% energy. Eat and drink before bed.`
    : opts.forced ? `You passed out at 2am and woke groggy with ${pct}% energy.`
    : fed < 0.5 ? `You slept ${need} and woke with ${pct}% energy. Eat and drink before bed.` : `You slept well. ${pct}% energy.`;
  if (opts.forced || fed < 0.5) report.lines.push(report.night);
  { const n = ripenInChests(state); if (n) note('farm', `${n} unripe ${n === 1 ? 'fruit' : 'fruits'} ripened overnight in your chests, a star more each.`); }   // Build 393
  const w = state.world;
  { // the night's weather, rolled with exactly the odds the forecast gave (or the season's, on a farm that had none)
    const wDay = dayOf(state), fc = state.forecast?.day === wDay ? state.forecast : forecastFor(wDay, r), o = fc.odds;
    const wx = { day: wDay, storm: r.chance(o.storm), frost: r.chance(o.frost), hail: r.chance(o.hail), heat: r.chance(o.heat) };
    wx.rain = wx.storm || r.chance(o.rain); wx.snow = wx.rain && !wx.storm && seasonIndex(state) === 3;
    { const cr = makeRng(((state.seed >>> 0) ^ Math.imul(wDay, 2654435761)) >>> 0), C = CONFIG.weatherEvents.closed;   // Build 168: its own dice, so the rest of the night rolls as before
      wx.closed = wx.storm && cr.chance(C.storm) ? 'gale' : wx.snow && cr.chance(C.snow) ? 'blizzard' : wx.frost && cr.chance(C.frost) ? 'ice' : null;
      if (wx.closed) note('town', CLOSED_WORDS[wx.closed] + (state.market?.at ? ' You can still go home.' : '')); }
    state.weather = wx; report.weather = wx; report.rain = wx.rain;
    coverRailPass(state); report.harm = weatherDamage(state, wx, r);   // Build 391: the cover rails feel it come and cover up before it strikes
    state.forecast = forecastFor(wDay + 1, r); report.forecast = state.forecast;
  }
  if (seasonDay(state) === 1) { refreshStables(state);   /* Build 541: the racing season closes with the farm's: the champion named this morning */ report.season = seasonName(state); note('season', `${report.season} has come.${report.season === 'Winter' ? ' Crops grow slower in the cold.' : report.season === 'Summer' ? ' Crops drink more in the heat.' : report.season === 'Spring' ? ' Crops grow a little faster, and it rains more.' : ''}`); }
  state.rainToday = report.rain;
  { const [lo, hi] = report.rain ? CONFIG.weather.humidityRain : report.weather?.heat ? CONFIG.weatherEvents.heat.humidity : CONFIG.weather.humidityRange; state.humidity = Math.round(r.range(lo, hi)); report.humidity = state.humidity; }
  for (const t of w.tiles) if (t.tilled) { if (report.rain) { t.moisture = Math.max(t.moisture || 0, CONFIG.soil.rainMoisture); t.cw = Math.round((1 - (1 - (t.cw || 0)) * CONFIG.clean.rainKeep) * 1000) / 1000; } else t.moisture = Math.max(0, (t.moisture || 0) - CONFIG.soil.nightDry); }   // Build 349: rain washes the salt down
  homeCups(state);   // Build 786
  if (report.rain) for (const { t } of objTiles(state, 'cistern')) fillCistern(t.obj, tankTier(t.obj).rain, 1, state);   // and fills the water tanks (Build 411: in litres)
  state.bird.today = 0;
  // close the day's ledger: field facts at bedtime, then the sale
  const L = ledger(state), D = L.today;
  D.tilled = w.tiles.filter(t => t.tilled).length; D.emptyBeds = w.tiles.filter(t => t.tilled && !t.crop).length; D.owned = w.chunks.length * CONFIG.world.chunk * CONFIG.world.chunk;
  report.sale = collectCrate(state, true);
  { const run = state.shopRun, miss = shopNight(state); delete state.shopRun;   // Build 399: the online shop's night: what went out, and orders the trucks went without
    if (run || miss?.missed) { report.shop = { ...(run || { n: 0, value: 0, count: 0 }), missed: miss?.missed || 0 }; D.sale += report.shop.value; D.sold += report.shop.count;
      if (run?.n) report.lines.push(`The online shop's ${run.n === 1 ? 'order' : run.n + ' orders'} went out on the truck: +${formatMoney(run.value)}.`); if (miss?.missed) report.lines.push(`${miss.missed === 1 ? 'An order' : miss.missed + ' orders'} missed the truck: the buyer went elsewhere, and left a poor review. The crate is listed again.`); } }
  report.van = vanNight(state); if (report.van) { D.sale += report.van.total; if (report.van.count) report.lines.push(`The grocer's van took ${report.van.count} ${report.van.count === 1 ? 'item' : 'items'}: +${formatMoney(report.van.total)}.`); if (report.van.left) note('farm', `The grocer's van left ${report.van.left} in the dispatch crate: still frozen, or gone mouldy.`); }   // Build 242
  D.sale += report.sale?.total || 0; D.sold += report.sale?.count || 0; D.day = dayOf(state) - 1;   // the midday pickup already counted its share
  { const pours = state.water?.pours || 0, bill = waterBill(pours);   // the water bill: the sprinklers' metered water in pours, taken out of the night's money
    if (bill) { state.money = Math.max(0, Math.round((state.money - bill) * 100) / 100); report.water = { pours: Math.max(1, Math.round(pours)), bill }; D.waterBill = bill; }
    state.water = { pours: 0 }; }
  { let cans = 0, dry = 0;   // engines on fed pipe and generators that are switched on burn a can each; one that runs out stops
    const burn = (obj, n) => { if (!fuelOf(obj)) { dry++; return; } obj.fuel = Math.max(0, obj.fuel - n); cans += n; if (!obj.fuel) dry++; };
    for (const { x, y, t } of pumpTiles(state)) if (pumpTier(t.obj).fuelPerDay && pumpWet(state, x, y)) { const n = pumpNight(state, x, y); if (n) burn(t.obj, n); t.obj.run = 0; t.obj.runMins = 0; }   // Build 392: less what its battery covered
    tankTick(state);
    { const Tk = state.icecream?.truck; if (Tk && truckTubs(state)) { if (Tk.fuel > 0) burn(Tk, Math.min(Tk.fuel, CONFIG.kitchen.icecream.truck.fuelPerDay)); if (!(Tk.fuel > 0)) note('town', 'The ice cream truck is out of fuel: its freezer is off and its tubs will melt. Bring cans of fuel to it at the market.'); } }   // Build 451: its freezer's generator
    for (const { x, y, t } of generatorTiles(state)) { const n = generatorNight(state, x, y); if (n) burn(t.obj, n); else if (!t.obj.off && !fuelOf(t.obj) && !chargeOf(genBattery(state, x, y))) dry++; t.obj.run = 0; t.obj.runMins = 0; }   // Build 210: by what its line draws; Build 247: over the whole day
    tankTick(state);   // Build 358: no fuel truck any more: a tank is a store you fill by hand
    for (const { t } of objTiles(state, 'battery')) { t.obj.got = 0; t.obj.gave = 0; }   // the day's in and out, for its card
    for (const { x, y } of fuelTankTiles(state)) { const T = tankNights(state, x, y); if (T.gens && T.nights < 3) note('farm', `A fuel tank is low: ${T.nights === 0 ? 'less than a night' : T.nights === 1 ? 'one night' : T.nights + ' nights'} left for its generator.`); }
    // Build 474: the butcher's lorry no longer calls: cattle go to the butcher's at the market on the forklift
    { const cn = cowNight(state); if (cn) { report.cows = cn;   // Build 360
      if (cn.milked) note('farm', `The cows gave ${cn.milked} ${cn.milked === 1 ? 'bottle' : 'bottles'} of milk.`); if (cn.hungry) note('farm', `${cn.hungry} ${cn.hungry === 1 ? 'cow' : 'cows'} went hungry: not enough grain in a trough or feeder, and no milk.`);
      if (cn.cramped) note('farm', `${cn.cramped} ${cn.cramped === 1 ? 'cow' : 'cows'} had no grass to graze and gave no milk: clear the ground around the barn.`); if (cn.full) note('farm', 'A churn is full: collect the milk, or lay a belt beside the barn to take it.');
      if (cn.born) note('farm', `${cn.born === 1 ? 'A calf was' : cn.born + ' calves were'} born in the night.`); if (cn.grown) note('farm', `${cn.grown === 1 ? 'A calf has' : cn.grown + ' calves have'} grown up.`); } }
    { const rl = raceLines; if (rl.length) { report.races = rl; for (const l of rl) note('town', `Last night at the races: ${l}`); }   // Build 486
      for (const l of makeOffer(state)) note('town', l);   // Build 538: an offer for a horse of yours, the morning after she ran well
      // Build 495: the racing news: the course said once, stables when horses open, the card on a meeting morning, who leads
      // the standings after a meeting, retirements, a new champion
      const told = state.told || (state.told = {}), HG = CONFIG.horses;
      if (!told.racing) { told.racing = true; note('town', 'The racecourse is open at the lane\'s end past the butcher\'s: four meetings a season, on its odd days, three races at each against the town\'s stables. They go off at 11 AM, 2 PM and 5 PM: watch from the stand; pies at the bar. The tote takes bets from owners: a horse of your own first.'); }
      if (!told.racingHorses && (state.lifetime || 0) >= HG.gate) { told.racingHorses = true; note('town', 'Stables are in the catalogue now: breed horses of your own and enter them at the racecourse, ridden by you or by a jockey.'); }
      if (meetingOn(state)) { const M = meeting(state), fav = r => r.field.slice().sort((a, b) => a.oddsNum - b.oddsNum)[0]; if (M.length) note('town', `Racing today at the course: ${M.map(r => `${r.name.toLowerCase()} (favourite ${fav(r)?.name}, ${fav(r)?.odds})`).join(', ')}. The going: ${M[0].going}.`); }
      if (rl.length) { const ST = standings(state), top = ST.table[0]; if (top && top.pts) note('town', `${top.name} of ${top.stable.name} leads the standings on ${top.pts} points with ${ST.daysLeft} ${ST.daysLeft === 1 ? 'day' : 'days'} of the season left${ST.rising ? `; ${ST.rising.name} is the one on the way up` : ''}.`); }
      { const R0 = state.races; if (R0?.gone && R0.gone.length > goneBefore) note('town', `Retired from the town\'s stables: ${R0.gone.slice(goneBefore - R0.gone.length).join(', ')}.`); if (R0?.champions && R0.champions.length > champsBefore) { const c = R0.champions[R0.champions.length - 1]; note('town', c.yours ? `The ${c.season} season is over and ${c.name} of your stable is its champion, on ${c.pts} points. The ${c.season} Cup is yours: come to the racecourse and it is presented.` : `The ${c.season} season is over: ${c.name} of ${c.stable} is its champion, on ${c.pts} points. A new season starts today.`); } } }   /* Build 537: the cup */
    looseHome(state);   // Build 703: a horse left out walks home before the stables' night
    { const hn = horseNight(state); if (hn) { report.horses = hn;   // Build 477
      if (hn.hungry) note('farm', `${hn.hungry} ${hn.hungry === 1 ? 'horse' : 'horses'} went hungry: not enough grain in the stable's trough or a feeder. A hungry horse shows little of herself.`);
      if (hn.cramped) note('farm', `${hn.cramped} ${hn.cramped === 1 ? 'mare' : 'mares'} had no grass: no foal from her. Clear the ground around the stable.`);
      if (hn.born) note('farm', `${hn.born === 1 ? 'A foal was' : hn.born + ' foals were'} born in the night.`); if (hn.grown) note('farm', `${hn.grown === 1 ? 'A foal has' : hn.grown + ' foals have'} grown up: her genes show now.`); } }
    { const tn = truckNight(state), st = storeNight(state); if (tn) { report.icecream = tn; if (tn.customers || tn.wage) note('town', `The ice cream truck: ${tn.customers - tn.walked} ${tn.customers - tn.walked === 1 ? 'customer' : 'customers'}, ${tn.scoops} ${tn.scoops === 1 ? 'scoop' : 'scoops'}, ${formatMoney(tn.money)}${tn.tips ? ` and ${formatMoney(tn.tips)} in tips` : ''}${tn.wage ? `, less the server's ${formatMoney(tn.wage)}` : ''}.${tn.walked ? ` ${tn.walked} turned away: it ran out.` : ''} Hype ${tn.hype}${tn.up ? ` (${tn.up > 0 ? '+' : ''}${tn.up})` : ''}.`); }
      if (st && (st.customers || st.wages || st.power)) note('town', `The ice cream store: ${st.customers - st.walked} ${st.customers - st.walked === 1 ? 'customer' : 'customers'}, ${st.scoops} scoops, ${formatMoney(st.money)}${st.tips ? ` and ${formatMoney(st.tips)} in tips` : ''}, less ${formatMoney(st.wages + st.power)} in wages and power.${st.walked ? ` ${st.walked} turned away: its freezers ran out.` : ''}${st.queue ? ` ${st.queue} gave up the queue: more hands behind the counter.` : ''}`); if (st) report.icestore = { ...(report.icestore || {}), ...st }; }   // Build 451 (Build 452: and the store)
    { const hn = henNight(state); if (hn) { report.hens = hn;   // Build 316
      for (const f of hn.fox || []) note('farm', `${f.n ? `A fox raided a hen coop in the night and took ${f.n} ${f.n === 1 ? 'egg' : 'eggs'}` : 'A fox prowled round a hen coop in the night, but its nest was empty'} (the eggshells and prints by it show which). It had ${foxWords(f)}.`);   // Build 448
      if (hn.laid) note('farm', `The hens laid ${hn.laid} ${hn.laid === 1 ? 'egg' : 'eggs'}.`); if (hn.hungry) note('farm', `${hn.hungry} ${hn.hungry === 1 ? 'hen' : 'hens'} went hungry: no grain in a dish or feeder.`);
      if (hn.cramped) note('farm', `${hn.cramped} ${hn.cramped === 1 ? 'hen' : 'hens'} had no room to roam and laid nothing: clear the grass around the coop.`); if (hn.full) note('farm', 'A nest box is full: collect the eggs, or lay a belt beside the coop to take them.');
      if (hn.hatched) note('farm', `${hn.hatched === 1 ? 'A chick' : hn.hatched + ' chicks'} hatched in the night.`); if (hn.grown) note('farm', `${hn.grown === 1 ? 'A chick has' : hn.grown + ' chicks have'} grown up.`); } }   // Build 332
    { const F = CONFIG.fuel, B = CONFIG.breath, people = Math.max(1, state.company || 1), birds = coopTiles(state).flatMap(c => c.t.obj.hens), herd = barnTiles(state).flatMap(c => c.t.obj.herd), life = Math.round((B.person * people + birds.reduce((a, b) => a + B.hen * (b.chick ? B.young : 1), 0) + herd.reduce((a, b) => a + B.cow * (b.calf ? B.young : 1), 0)) * 10) / 10, fuelKg = Math.round(cans * F.litres * F.co2PerLitre * 10) / 10, kg = Math.round((fuelKg + life) * 10) / 10, st = state.stats || (state.stats = {}),   /* Build 371: and what breathes on the farm: you and the animals */ sk = `${Math.floor(Math.max(0, dayOf(state) - 2) / CONFIG.seasons.length)}`; st.co2 = Math.round(((st.co2 || 0) + kg) * 10) / 10; if (st.co2Season?.k !== sk) st.co2Season = { k: sk, kg: 0 }; st.co2Season.kg = Math.round((st.co2Season.kg + kg) * 10) / 10; D.co2 = kg; report.co2 = kg; report.co2Fuel = fuelKg; report.co2Life = life; report.breathers = { people, birds: birds.length, herd: herd.length }; if (state.co2InDay) { report.co2Crops = state.co2InDay; delete state.co2InDay; } }   // Build 349: what the fuel put in the air
    if (cans || dry) { report.fuel = { cans, dry }; D.fuelCans = cans; state.pipeRev = (state.pipeRev || 0) + 1; state.lineRev = (state.lineRev || 0) + 1; } }
  if (state.loan) {   // the bank: interest each night on what you owe (Build 238: late too); past the grace a fee once, a mark on your credit, and its share of the night's sales
    const Lo = state.loan, LC = CONFIG.loan, late = dayOf(state) - 1 - (Lo.day || 0) >= LC.graceDays;
    const add = Math.round(Lo.owed * loanRate(state) * 100) / 100; Lo.owed = Math.round((Lo.owed + add) * 100) / 100; D.loanInterest = add; report.loan = { interest: add, owed: Lo.owed };
    if (!late) {   // Build 427: from the first night, the bank takes its cut of the night's sales toward the loan
      const take = Math.min(Lo.owed, Math.round((report.sale?.total || 0) * LC.cut * 100) / 100, state.money);
      if (take > 0) { state.money = Math.round((state.money - take) * 100) / 100; Lo.owed = Math.round((Lo.owed - take) * 100) / 100; D.loanTaken = take; report.loan.taken = take; report.loan.owed = Lo.owed; }
      if (Lo.owed <= 0) { state.loan = null; report.loan.paid = true; creditMove(state, LC.credit.paid); }
    }
    if (late) {
      if (!Lo.late) { Lo.late = true; const fee = Math.round(Lo.owed * LC.lateFee * 100) / 100; Lo.owed = Math.round((Lo.owed + fee) * 100) / 100; report.loan.fee = fee; report.loan.credit = creditMove(state, LC.credit.late); if (state.market) loseName(state, LC.credit.stallHit); }   // Build 240: word gets round the square too
      const take = Math.min(Lo.owed, Math.round((report.sale?.total || 0) * LC.share * 100) / 100, state.money);
      if (take > 0) { state.money = Math.round((state.money - take) * 100) / 100; Lo.owed = Math.round((Lo.owed - take) * 100) / 100; D.loanTaken = take; }
      Object.assign(report.loan, { taken: take, owed: Lo.owed, late: true });
      if (Lo.owed <= 0) { state.loan = null; report.loan.paid = true; creditMove(state, LC.credit.cleared); }   // Build 240: cleared in full, partly forgiven
    }
  }
  { const bk = bankNight(state); if (bk.lines.length) { report.lines.push(...bk.lines); report.bank = bk; }   // Build 215: the bank's rate each season, bonds that come due
    const wx = report.weather || {}, ex = exNight(state, { day: dayOf(state), season: seasonIndex(state), badWeather: !!(wx.frost || wx.hail || wx.storm), rateMoved: bk.moved || 0, seasonEnd: seasonDay(state) === 1 && dayOf(state) > 1 });   // Build 216: the Exchange
    if (ex.lines.length || ex.holdings.length) { report.lines.push(...ex.lines); report.exchange = ex; }
    const bonds = state.bank?.bonds || []; if (bonds.length) report.bonds = { n: bonds.length, amount: Math.round(bonds.reduce((a, b) => a + b.amount, 0) * 100) / 100, next: Math.min(...bonds.map(b => b.due)) - dayOf(state) }; }   // Build 234: the bonds you hold, for the paper
  D.takings = nightNet(report);   // Build 314: the night's whole ledger, for tomorrow's paper to set beside
  report.yesterday = D; report.dayBefore = L.yesterday; report.picked = D.picked || 0;
  L.history.push(D); if (L.history.length > 7) L.history.shift();
  L.yesterday = D; L.today = freshDay();
  report.delivery = deliverOrders(state);
  for (const l of fishNight(state)) report.lines.push(l);   /* Build 723: the fish grow, breed, and some die in foul water */
  FM.fishDemandNight(state);   /* Build 730: the fish market's lines recover */
  { const n = digPonds(state); if (n) report.lines.push(`The pond was dug and lined overnight: ${n} ${n === 1 ? 'tile' : 'tiles'}. It stands dry till water comes.`); }   /* Build 717 */
  for (const l of report.delivery.lines) report.lines.push(l);
  if (report.sale?.count) report.lines.push(`The ${state.truck ? 'truck' : 'cart'} took ${report.sale.count} ${report.sale.count === 1 ? 'crop' : 'crops'} from the ${state.truck ? 'crates' : 'crate'}: +${formatMoney(report.sale.total)}.`);
  if (report.sale?.crates?.shipped) { const c = report.sale.crates; note('farm', `The truck took ${c.shipped} ${c.shipped === 1 ? 'crate' : 'crates'} away.`); }
  { const w = bayWaiting(state); if (w) note('farm', `${w} crops wait in crates on the gravel: carry them to the truck.`); }
  { const wx = report.weather || {}, H = report.harm || {};
    if (wx.storm) note('weather', `A storm overnight: every field is watered${H.storm ? `, and the wind battered ${H.storm} ${H.storm === 1 ? 'crop' : 'crops'}` : ''}.`);
    else if (wx.snow) note('weather', 'Snow overnight: every field is watered.');
    else if (report.rain) note('weather', 'It rained overnight: every field is watered.');
    if (wx.frost) note('weather', H.frost ? `Frost overnight: ${H.frost} ${H.frost === 1 ? 'crop was' : 'crops were'} chilled and set back${H.nipped ? `, ${H.nipped} nipped for good (a star off at harvest, or one of the yield)` : ''}${H.hardy ? `; ${H.hardy} frost-hardy ${H.hardy === 1 ? 'one was' : 'ones were'} untouched` : ''}.` : 'Frost overnight, but nothing in the open felt it.');
    if (wx.hail) note('weather', H.hail ? `Hail overnight bruised ${H.hail} ${H.hail === 1 ? 'crop' : 'crops'}: a bruised crop loses a star at harvest, or one of its yield.` : 'Hail overnight, and it missed your crops.');
    if (H.died) note('weather', `${H.died} weakened ${H.died === 1 ? 'crop' : 'crops'} did not survive the weather.`);
    if (wx.heat) note('weather', 'A heatwave today: beds dry out fast and crops drink more.');
    if (report.forecast) note('forecast', forecastLine(report.forecast)); }
  if (report.water) report.lines.push(`Water bill: ${report.water.pours} sprinkler pours, −${formatMoney(report.water.bill)}.`);
  if (report.fuel?.cans) report.lines.push(`Fuel: ${report.fuel.cans} ${report.fuel.cans === 1 ? 'can' : 'cans'} burned, ${co2Text(report.co2Fuel || 0)} of CO2.`);
  if (report.fuel?.dry) report.lines.push(`${report.fuel.dry === 1 ? 'A machine is' : report.fuel.dry + ' machines are'} out of fuel: pour a can in.`);
  if (report.picked) report.lines.push(`The pickers took ${report.picked} crops.`);
  if (report.loan?.fee) report.lines.push(`The loan is overdue: the bank adds a ${Math.round(CONFIG.loan.lateFee * 100)}% late fee (${formatMoney(report.loan.fee)}) and your name in town takes a knock: ${creditWord(state)}. Word gets round the square too.`);   // Build 238
  if (report.loan?.paid) report.lines.push(`The bank took ${formatMoney(report.loan.taken)} of the night's sales: the loan is paid off.`);
  else if (report.loan?.late) report.lines.push(`The loan is overdue: ${report.loan.taken ? `the bank took ${formatMoney(report.loan.taken)}, a quarter of the night's sales, and` : 'the bank'} added ${formatMoney(report.loan.interest)} interest. ${formatMoney(report.loan.owed)} still owed.`);
  else if (report.loan?.interest != null) report.lines.push(`The bank added ${formatMoney(report.loan.interest)} interest: ${formatMoney(report.loan.owed)} owed. Pay back at the Bank in the Exchange.`);
  forumNight(state);   // Build 790
  for (const t of cakeMorning(state)) note('town', t);   // Build 836
  for (const t of artNight(state)) note('town', t);   // Build 763: a fake you sold, found out
  { const said = crewNight(state); if (said) { report.crew = said; note('farm', said); } }   // Build 307: the crew's night
  // breeder
  if (state.breeder.running) { report.breeder = resolveBreed(state); if (state.breeder.queue) { state.breeder.running = state.breeder.queue; state.breeder.queue = null; report.breeder2 = resolveBreed(state); } }
  for (const { bench: b, main } of allBenches(state)) if (!main && b.running) { const more = report.breeds = report.breeds || []; more.push(resolveBreed(state, b)); if (b.queue) { b.running = b.queue; b.queue = null; more.push(resolveBreed(state, b)); } }   // Build 762: the benches bought after
  { const bins = allBins(state), made = bins.filter(B => composting.has(B.cp) && B.cp.ready);
    if (made.length) report.compost = made.map(B => `${B.cp.ready.name} ×${B.cp.readyCount || 1}`).join(', ');
    for (const B of bins) { const heap = compostCount(state, B.cp); if (heap && !B.cp.running && !B.cp.ready) note('farm', `${bins.length > 1 ? 'A' : 'The'} compost bin holds ${heap}; it needs ${CONFIG.fertiliser.compostMinInputs} to start.`); } }
  state.stats.days++;
  state.morning = report;
  return report;
}

// ---------- the kitchen's opening (Build 243) ----------
// Bought, it is set up at once: the builders lay a 4×3 patch of kitchen floor on the nearest free ground of yours to the
// house, put the dispatch crate on it and the Kitchen supplies sign beside it, and leave a stove and a box of jars with
// you. Where there is no room, it all comes to your pockets and the porch chest instead. Returns what went where.
export function setUpKitchen(state) {
  const w = state.world, W = 4, H = 3, door = BUILDINGS.house.door;
  const rects = [...Object.values(BUILDINGS).filter(b => b && b.w), ...Object.values(state.objects || {}).filter(Boolean).map(o => ({ x: o.x, y: o.y, w: 1, h: 1 }))];
  const near = (x, y, m) => rects.some(b => x >= b.x - m && x < b.x + (b.w || 1) + m && y >= b.y - m && y < b.y + (b.h || 1) + m) || (x >= BUILDINGS.house.x - 2 && x < BUILDINGS.house.x + BUILDINGS.house.w + 2 && y >= BUILDINGS.house.y && y < BUILDINGS.house.y + BUILDINGS.house.h + 3);   // clear of the house, its porch and every station
  const free = (x, y, yard) => { const t = tileAt(w, x, y); return !!t && (isOwnedFarmland(w, x, y) || (yard && inYard(state, x, y))) && t.t === 'grass' && isCleared(w, x, y) && !t.track && !t.tilled && !t.crop && !t.obj && !t.belt && !t.kfloor && !t.cover && !inBayOf(state, x, y) && !near(x, y, 1); };
  let best = null;
  for (const yard of [false, true]) { if (best) break;   // your own farmland first; the yard round the house only if there is no room out there
    for (let y = 1; y < w.h - H; y++) for (let x = 2; x < w.w - W; x++) {
      const sign = { x: x - 1, y: y + H - 1 }; if (!free(sign.x, sign.y, yard)) continue;
      let ok = true; for (let dy = 0; dy < H && ok; dy++) for (let dx = 0; dx < W && ok; dx++) ok = free(x + dx, y + dy, yard); if (!ok) continue;
      const d = Math.hypot(x + W / 2 - door.x, y + H / 2 - door.y); if (!best || d < best.d) best = { d, x, y, sign };
    } }
  state.kitchen = { ...(state.kitchen || {}), on: true, book: state.kitchen?.book || {} };
  const give = it => { const left = addItem(state.inventory, it); if (left) addItem(state.chest, { ...it, qty: left }); };
  give({ kind: 'stove', qty: 1 }); give({ kind: 'jar', qty: CONFIG.kitchen.jars.pack });
  state.van = state.van || { level: 0, bed: [] }; parkVan(state);   // Build 275: the grocer's van (Build 277: in its own yard by the track)
  if (!best) { give({ kind: 'ksign', qty: 1 }); give({ kind: 'kfloor', qty: W * H }); return { placed: false }; }
  const tiles = []; for (let dy = 0; dy < H; dy++) for (let dx = 0; dx < W; dx++) { const t = tileAt(w, best.x + dx, best.y + dy); t.kfloor = true; tiles.push((best.y + dy) * w.w + best.x + dx); }
  const crate = { x: best.x + W - 1, y: best.y + H - 1 }; tileAt(w, crate.x, crate.y).obj = { kind: 'dcrate', items: [] }; tileAt(w, best.sign.x, best.sign.y).obj = { kind: 'ksign' };
  const stop = vanStop(state);
  state.lineRev = (state.lineRev || 0) + 1; state.beltRev = (state.beltRev || 0) + 1;
  return { placed: true, x: best.x, y: best.y, w: W, h: H, tiles, crate, sign: best.sign, stop };
}

// ---------- land ----------
function pay(state, cost) { if (cost == null || state.money < cost) return false; state.money -= cost; return true; }
// Claim a plot with a deed the cart delivered (paid for when ordered).
export function claimLand(state, cx, cy) {
  if (!(state.deeds > 0)) return fail('No deed to claim with');
  if (!chunkInRange(cx, cy) || ownsChunk(state.world, cx, cy)) return fail('Cannot claim that');
  if (!buyableChunks(state.world).some(c => c.cx === cx && c.cy === cy)) return fail('Must touch land you own');
  state.deeds--; state.world.chunks.push(chunkKey(cx, cy));
  return { ok: true, msg: 'Plot claimed: the trees come down' };
}

// ---------- chest ----------
export function moveSlot(state, from, fi, to, ti) {
  const a = from.slots[fi], b = to.slots[ti];
  if (!a) return;
  if (a === b) return;
  /* Build 800: the pockets use this too. A stack with no room left changes places; bottles, birds and pictures are never one pile */
  if (b && itemKey(a) === itemKey(b) && stackable(a) && stackMax(to, b) > b.qty) { const take = Math.min(stackMax(to, b) - b.qty, a.qty); if (a.made != null && b.made != null) b.made = (b.made * b.qty + a.made * take) / (b.qty + take); if (a.fz) b.fz = Math.max(b.fz || 0, a.fz); b.qty += take; a.qty -= take; if (!a.qty) from.slots[fi] = null; return; }
  from.slots[fi] = b; to.slots[ti] = a;
}
export function quickMove(state, from, fi, to) { const it = from.slots[fi]; if (!it || it.kind === 'tool') return; const left = addItem(to, it); from.slots[fi] = left ? { ...it, qty: left } : null; }
// Move n of a stack (default one) from one inventory to the other; tools stay where they are.
export function moveSome(state, from, fi, to, n = 1) {
  const it = from.slots[fi]; if (!it) return fail('');
  /* Build 804 (Cillian): tools go in a chest too; in co-op there are more tools than racks */
  if (it.kind === 'bcrate' && to === state.inventory) { if (state.carrying) return fail('Hands full: put down what you carry first'); if (state.barrow?.held && from === state.barrow.slots) state.barrow.held = false; state.carrying = 'birds'; state.carriedBirds = { birds: it.birds || [] }; from.slots[fi] = null; return { ok: true, msg: 'The crate in your arms: click a coop to let them in, or the barrow to set it back', float: 'Crate in your arms' }; }   /* Build 739 (Cillian: three pockets free and it said they were full): a crate of birds rides in your arms, never a pocket */
  const take = Math.min(n, it.qty), left = addItem(to, { ...it, qty: take });
  const moved = take - left; if (!moved) return fail(to === state.inventory ? 'Your pockets are full' : 'The chest is full');
  removeFromSlot(from, fi, moved);
  return { ok: true, msg: '', moved };
}
// Click a chest holding something: the whole stack goes in (the chest by the porch unless another is given).
export function stash(state, slotIndex, to = state.chest) {
  const it = state.inventory.slots[slotIndex]; if (!it) return fail('');
  const name = it.kind === 'seed' ? `${state.species[it.species]?.name || '?'} seeds` : it.kind === 'tool' ? TOOL_WORD[it.tool] || 'tool' : it.kind === 'crop' ? state.species[it.species]?.name || 'crop' : it.kind;
  const r = moveSome(state, state.inventory, slotIndex, to, Infinity);
  if (!r.ok) return r;
  return { ok: true, msg: '', float: `${r.moved} ${name} stored`, moved: r.moved };
}

// ---------- breeder ----------
// Pick a parent from an inventory slot holding a crop or seed; consumes one.
export function setBreederParent(state, which, slotIndex, bench = state.breeder) {
  const it = state.inventory.slots[slotIndex];
  if (!it || (it.kind !== 'crop' && it.kind !== 'seed')) return fail('Needs a crop or a seed');
  if (bench.running && !benchHasRoom(state, bench)) return fail('Breeder is busy');
  const cur = bench[which];
  if (cur && it.qty > 1 && !hasRoom(state.inventory, cur)) return fail('No pocket free for the parent it replaces');   // Build 393: never lose the one it replaces
  removeFromSlot(state.inventory, slotIndex, 1); if (cur) addItem(state.inventory, cur);
  bench[which] = { kind: it.kind, species: it.species, q: it.q || 0, qty: 1 };
  return { ok: true };
}
// Build 115: a compost bag on the bench's third slot. Only its Mutation counts there (its other stats are for beds):
// the cross's mutation chances are multiplied by 1 + Mutation × mutationBonusPerPoint. Used up when the cross starts.
export const bagBonus = bag => 1 + (bag?.fert?.stats?.mutation || 0) * CONFIG.fertiliser.mutationBonusPerPoint;
export const benchBonus = (state, bench = state.breeder) => bagBonus(bench.bag);
export function setBreederBag(state, slotIndex, bench = state.breeder) {
  const it = state.inventory.slots[slotIndex];
  if (!it || it.kind !== 'fert') return fail('Needs a compost bag');
  if (!(it.fert?.stats?.mutation > 0)) return fail('This bag has no Mutation in it: on the bench only Mutation counts');
  if (bench.running && !benchHasRoom(state, bench)) return fail('Breeder is busy');
  const was = bench.bag; if (was && it.qty > 1 && !hasRoom(state.inventory, was)) return fail('No pocket free for the bag it replaces');   // Build 393
  bench.bag = { ...it, qty: 1 }; removeFromSlot(state.inventory, slotIndex, 1); if (was) addItem(state.inventory, was);
  return { ok: true };
}
// The seed book's checklist (Build 116): six finite lists of what a crop can be, and the first known species showing
// each. Species are endless; these categories are not, so they can be completed.
// Build 166: the beginner's notebook: the first things to do, in order, each ticked off by doing it (and skipped if
// already done). guide: { hidden, small, ordered }.
export const GUIDE_STEPS = [
  { key: 'tools', title: 'Take your tools', hint: 'The hoe and the watering can hang on the rack by the house. Click the rack.' },
  { key: 'seeds', title: 'Get some seeds', hint: 'Seeds come from the market: walk to the MARKET sign at the end of the track (an hour\'s walk) and buy from the seed merchant. Carrots are cheap and quick.' },
  { key: 'hoe', title: 'Hoe a bed', hint: 'With the hoe in hand, click a patch of grass near the house.' },
  { key: 'plant', title: 'Plant your seeds', hint: 'Pick the seeds in your pocket bar (1–5), then click the hoed bed.' },
  { key: 'water', title: 'Water the bed', hint: 'Fill the can at the well (click it with the can), then click the bed. Dry beds don\'t grow.' },
  { key: 'harvest', title: 'Harvest a crop', hint: 'When the plant is ripe an arrow bobs over it: click it. Keep the beds watered meanwhile.' },
  { key: 'sell', title: 'Sell something', hint: 'Drop crops in the crate by the porch: the cart buys them overnight. Or take them down the track to your own stall at the market, set your prices and haggle: it pays more.' },
  { key: 'sleep', title: 'Sleep', hint: 'Click your bed in the house to end the day. The crate is paid for overnight.' },
  { key: 'order', title: 'Order from the catalogue', hint: 'The DELIVERY sign by the track is the catalogue: click it and order something (another seed tray, a better can, a sprinkler). It comes on tonight\'s cart.' },
];
export function guideDone(state, key) {
  const tiles = state.world.tiles, inv = [...state.inventory.slots, ...(state.chest?.slots || [])];
  switch (key) {
    case 'tools': return !state.rack?.hoe || !state.rack?.can;
    case 'seeds': return inv.some(i => i?.kind === 'seed') || tiles.some(t => t.crop) || state.stats.harvests > 0;
    case 'hoe': return tiles.some(t => t.tilled);
    case 'plant': return tiles.some(t => t.crop) || state.stats.harvests > 0;
    case 'water': return tiles.some(t => t.crop && (t.moisture || 0) >= CONFIG.soil.growMin) || state.stats.harvests > 0;
    case 'harvest': return state.stats.harvests > 0;
    case 'sell': return state.stats.sold > 0;
    case 'sleep': return state.stats.days > 1;
    case 'order': return !!state.guide?.ordered || state.orders.length > 0;
  }
  return true;
}
// Build 752: a first step once done stays done (hanging the tools back put the notebook back to the start: Cillian), kept on the
// farm so every friend's notebook is the same; a farm already into the goals has the basics done
export function guideTick(state) {
  const G = state.guide || (state.guide = {}); if (G.basics) return; const done = G.done || (G.done = []);
  if (state.goals && (state.goals.chapter > 0 || state.goals.done?.length)) { G.basics = true; return; }
  for (const st of GUIDE_STEPS) if (!done.includes(st.key) && guideDone(state, st.key)) done.push(st.key);
  if (GUIDE_STEPS.every(st => done.includes(st.key))) G.basics = true;
}
// the step you're on (its index), or -1 when the basics are done
export const guideStep = state => { const G = state.guide; if (G?.basics) return -1; const d = G?.done || []; return GUIDE_STEPS.findIndex(st => !d.includes(st.key)); };
export function discoveryChecklist(state) {
  const known = Object.values(state.species).filter(sp => state.discovered.includes(sp.id) || sp.sterile);
  const cats = [
    { key: 'family', label: 'Families', all: FAMILIES, of: g => [g.family] },
    { key: 'shape', label: 'Shapes', all: ARCHETYPES, of: g => [g.archetype] },
    { key: 'skin', label: 'Skins', all: SURFACES, of: g => [shownSurface(g)] },
    { key: 'pattern', label: 'Patterns', all: PATTERNS, of: g => [g.pattern] },
    { key: 'colour', label: 'Colours', all: COLOUR_NAMES, of: g => [colourWord({ ...g, traits: {} })] },
    { key: 'trait', label: 'Rare traits', all: RARE_TRAITS, of: g => RARE_TRAITS.filter(t => g.traits?.[t]) },
  ];
  for (const c of cats) { c.found = {}; for (const sp of known) for (const v of c.of(sp.genome)) if (c.all.includes(v) && !c.found[v]) c.found[v] = sp.id; }
  return cats;
}
export function clearBreederBag(state, bench = state.breeder) { const b = bench.bag; if (b) { if (!hasRoom(state.inventory, b)) return fail('No pocket free'); addItem(state.inventory, b); bench.bag = null; } return { ok: true }; }   // Build 393: kept on the bench if there is no room
// The odds of a pair, worked out from the rules (exact, not sampled): the chance of each kind of mutation, and of each
// rare trait in the child, at a given bonus. For the bench to show before and after a bag.
export function breedOdds(A, B, bonus = 1) {
  const G = CONFIG.genetics, m = Math.min(0.6, G.mutationChance * bonus), cf = A.genome.family !== B.genome.family;
  const traits = {};
  for (const t of RARE_TRAITS) {
    const n = (A.genome.traits?.[t] ? 1 : 0) + (B.genome.traits?.[t] ? 1 : 0);
    traits[t] = { p: n === 2 ? G.rareInheritBoth : n === 1 ? G.rareInheritOne : cf ? G.rareGainChance * G.rareGainCrossFamilyBonus * bonus : 0, inherited: n > 0 };
  }
  return { shape: m, colour: 1 - (1 - m) ** 2, pattern: m, skin: m, any: 1 - (1 - m) ** (GENES.length - 1), traits, crossFamily: cf };
}
export function clearBreederParent(state, which, bench = state.breeder) { const cur = bench[which]; if (cur) { if (!hasRoom(state.inventory, cur)) return fail('No pocket free'); addItem(state.inventory, cur); bench[which] = null; } return { ok: true }; }   // Build 393: kept on the bench if there is no room
// the same pair rolls the same dice whichever way round they sit on the bench
const breedSeed = (state, A, B) => hashString(`${[A.id, B.id].sort().join("|")}|${state.seed}|${state.stats.breeds}|${dayOf(state)}`);
const breedOrder = (A, B) => A.id < B.id ? [A, B] : [B, A];   // and the genomes meet the dice in a fixed order too; only the name keeps the bench order
// What the bench says before you commit: the instability of this pairing (the roll itself stays hidden).
export function breedPreview(state, bonus = 1, b = state.breeder) {
  if (!b.a || !b.b) return null;
  const A = state.species[b.a.species], B = state.species[b.b.species];
  const seed = breedSeed(state, A, B);
  const [P, Q] = breedOrder(A, B), res = cross(P.genome, Q.genome, seed, { mutationBonus: bonus });
  return { instability: res.instability, crossFamily: res.crossFamily, cost: breedCost(state, A, B), sterile: A.sterile || B.sterile };
}
export const benchGlasses = state => 1 + Math.min(1, state.breeder.level || 0);   // how many pairs a night
export const benchHasRoom = (state, bench = state.breeder) => benchGlasses(state) > 1 && !bench.queue;   // a second glass free while the first is under way
export function startBreed(state, mutationBonus = null, b = state.breeder) {
  mutationBonus = mutationBonus ?? benchBonus(state, b);
  if (b.running && !benchHasRoom(state, b)) return fail('Already breeding');
  if (!b.a || !b.b) return fail('Needs two parents');
  const A = state.species[b.a.species], B = state.species[b.b.species];
  if (A.sterile || B.sterile) return fail('Sterile plants cannot breed');
  const cost = breedCost(state, A, B);
  if (!pay(state, cost)) return fail(`Needs $${cost}`);
  const seed = breedSeed(state, A, B);
  const run = { a: A.id, b: B.id, seed, mutationBonus, startedDay: dayOf(state) };
  if (b.running) b.queue = run; else b.running = run;
  b.a = null; b.b = null; b.bag = null;   // the bag goes into this cross
  state.stats.breeds++;
  return { ok: true, msg: b.queue ? 'Under the second glass… results in the morning' : 'Breeding… results in the morning' };
}
// One cross the way the breeder does it: the parents in a fixed order, the child named after both, sterile marked, a
// name already taken given a variant word. The breeding lab calls this too, so it shows what the game would give.
// species: id → species (for names already taken). Returns { res, sp } (sp null when it withered or reverted).
export function breedChild(A, B, seed, { mutationBonus = 1, species = {}, day = 1 } = {}) {
  const [P, Q] = breedOrder(A, B), res = cross(P.genome, Q.genome, seed, { mutationBonus });
  if (res.outcome !== 'success' && res.outcome !== 'sterile') return { res, sp: null };
  const sterile = res.outcome === 'sterile';
  let sp = makeSpecies(res.child, { sterile, parents: [A.id, B.id], discoveredDay: day, name: blendName(A.name, B.name) }); sp.blended = true;
  if (sterile) sp = { ...sp, id: sp.id + '_s', name: sp.name + ' (sterile)' };
  if (!species[sp.id]) {
    const names = new Set(Object.values(species).map(s => s.name));
    if (names.has(sp.name)) { const v = `${variantWord(sp.genome)} ${sp.name}`; let name = v; for (let k = 2; names.has(name); k++) name = `${v} ${ROMAN[k] || k}`; sp.name = name; }
  }
  return { res, sp };
}
export function resolveBreed(state, bench = state.breeder) {
  const run = bench.running; if (!run) return null;
  const A = state.species[run.a], B = state.species[run.b];
  const { res, sp } = breedChild(A, B, run.seed, { mutationBonus: run.mutationBonus, species: state.species, day: dayOf(state) });
  const out = { outcome: res.outcome, instability: res.instability, mutations: res.mutations, parents: [A.name, B.name], species: null, seeds: 0, isNew: false };
  const r = makeRng(run.seed ^ 0x9e3779b9);
  if (sp) {
    const sterile = res.outcome === 'sterile';
    if (!state.species[sp.id]) {
      state.species[sp.id] = sp;
      if (!sterile) { state.discovered.push(sp.id); state.stats.discoveries++; out.isNew = true; }
    }
    const [lo, hi] = CONFIG.genetics.breederSeedsOnSuccess;
    out.seeds = sterile ? 1 : r.int(lo, hi);
    out.species = sp.id;
  } else if (res.outcome === 'revert') {
    out.species = A.id; out.seeds = 2;
  }
  bench.running = null;
  bench.lastResult = out;
  // the seeds wait on the bench until you go and take them
  const waiting = out.seeds ? { species: out.species, seeds: out.seeds, outcome: out.outcome } : null;
  if (waiting) { if (!bench.result) bench.result = waiting; else if (!bench.result2) bench.result2 = waiting; else (bench.more = bench.more || []).push(waiting); }   /* 796: `more`: seeds left on the bench are kept, not overwritten by the next night's */
  return out;
}
export function takeBreedResult(state, b = state.breeder) {
  const which = b.result ? 'result' : b.result2 ? 'result2' : null, r = which && b[which]; if (!r) return fail('Nothing on the bench');
  const left = addItem(state.inventory, { kind: 'seed', species: r.species, qty: r.seeds });
  if (left === r.seeds) return fail('Your pockets are full');
  const got = r.seeds - left; if (left) r.seeds = left; else { b[which] = null; if (which === 'result' && b.result2) { b.result = b.result2; b.result2 = null; } if (b.more?.length) { b[b.result ? 'result2' : 'result'] = b.more.shift(); if (!b.more.length) delete b.more; } }
  return { ok: true, msg: '', float: `+${got} ${state.species[r.species]?.name || ''} seeds`, seeds: got };
}

// ---------- compost ----------
// The bin is filled by hand, one plant at a time (crops or the withered plants the hoe clears). The lid shuts when you
// sleep; by morning the heap is fertiliser, one bag per three plants, its stats drawn from what went in.
export const COMPOSTABLE = ['crop', 'seed', 'withered', 'pulled'];   // Build 633: spare seeds rot down as their crop
export const compostable = (state, it) => !!it && (COMPOSTABLE.includes(it.kind) || isSpoiled(it, state.minutes) || isPoor(it));   // Build 252: and what has gone mouldy; Build 258: and what nobody would buy
export const compostCount = (state, cp = state.compost) => cp.inputs.reduce((s, i) => s + i.qty, 0);
export const compostTier = state => CONFIG.fertiliser.compostTiers[Math.min(CONFIG.fertiliser.compostTiers.length - 1, state?.compost?.level || 0)];
export const compostCap = state => compostTier(state).max;
export const compostBags = (n, state = null) => Math.max(1, Math.round(n / compostTier(state).perBag));
export const compostLevel = (state, cp = state.compost) => cp.ready ? 2 : cp.running || cp.inputs.length ? 1 : 0;   // for the sprite
export const compostPreview = (state, cp = state.compost) => cp.inputs.length ? makeCompost(cp.inputs, state.species) : null;
export function canCompost(state, cp = state.compost) {
  if (cp.ready) return fail('Take the compost out first');
  if (cp.running) return fail('The lid is shut until morning');
  if (compostCount(state, cp) >= compostCap(state)) return fail('The bin is full');
  return { ok: true };
}
export function addToCompost(state, slotIndex, n = 1, cp = state.compost) {
  const it = state.inventory.slots[slotIndex];
  if (!compostable(state, it)) return fail('Only crops, seeds, pulled or withered plants and spoiled food rot down');
  const chk = canCompost(state, cp); if (!chk.ok) return chk;
  const room = compostCap(state) - compostCount(state, cp);
  const take = removeFromSlot(state.inventory, slotIndex, Math.min(n, room));
  const species = it.kind === 'crop' || it.kind === 'seed' ? it.species : null, q = it.q || 0, u = it.kind === 'crop' && it.u ? 1 : 0, sd = it.kind === 'seed' ? 1 : 0;   // Build 405: unripe stays unripe, in the heap and out of it   // Build 633: a seed counts as one of its crop, and comes back out a seed
  const have = cp.inputs.find(i => i.species === species && (i.q || 0) === q && (i.u || 0) === u && (i.sd || 0) === sd);
  if (have) have.qty += take.qty; else cp.inputs.push({ species, q, qty: take.qty, ...(u ? { u: 1 } : {}), ...(sd ? { sd: 1 } : {}) });
  const name = species ? (state.species[species]?.name || 'crop') + (sd ? ' seed' : '') : it.kind === 'pulled' ? 'plant' : it.kind === 'withered' ? 'withered plant' : 'spoiled food';
  return { ok: true, msg: '', float: `+${take.qty} ${name}`, added: take.qty, full: compostCount(state, cp) >= compostCap(state) };
}
// Take one plant back out of the heap (before the lid shuts).
export function takeFromCompost(state, index, cp = state.compost) {
  const inp = cp.inputs[index]; if (!inp) return fail('');
  if (cp.running || cp.ready) return fail('The lid is shut');
  const item = inp.species ? (inp.sd ? { kind: 'seed', species: inp.species, qty: 1 } : { kind: 'crop', species: inp.species, q: inp.q || 0, qty: 1, ...(inp.u ? { u: 1 } : {}) }) : { kind: 'withered', qty: 1 };   // Build 633: a seed comes back a seed
  if (addItem(state.inventory, item)) return fail('Your pockets are full');
  inp.qty--; if (inp.qty <= 0) cp.inputs.splice(index, 1);
  return { ok: true, msg: '' };
}
export function startCompost(state, readyAt = null, cp = state.compost) {
  const n = compostCount(state, cp);
  if (cp.running || cp.ready) return fail('The bin is busy');
  if (n < CONFIG.fertiliser.compostMinInputs) return fail(`Needs at least ${CONFIG.fertiliser.compostMinInputs} plants`);
  const fert = makeCompost(cp.inputs, state.species);
  cp.running = { readyAt: readyAt ?? state.minutes + CONFIG.fertiliser.compostHours * 60, fert, count: compostBags(n, state) };
  cp.inputs = [];
  if (!state.fertBook.some(f => f.id === fert.id)) state.fertBook.push({ ...fert, firstDay: dayOf(state) });
  return { ok: true, msg: `Composting ${n} plants` };
}
export function takeCompost(state, cp = state.compost) {
  if (!cp.ready) return fail('Nothing ready');
  const n = Math.max(1, cp.readyCount || 1), left = addItem(state.inventory, { kind: 'fert', fert: cp.ready, qty: n });
  if (left === n) return fail('Your pockets are full');
  const got = n - left, nm = cp.ready.name; if (left) cp.readyCount = left; else { cp.ready = null; cp.readyCount = 0; }
  state.stats.composted = (state.stats.composted || 0) + got;   // Build 323: counted for the notebook's goals
  return { ok: true, msg: '', float: `+${got} ${nm || ''}`.trim(), taken: got };
}
export { salePrice, breedCost, seedBookBonus, countItem, removeByKey, addItem, buyableChunks, chunkOrigin };

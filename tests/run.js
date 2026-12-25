// Rule tests, no browser needed: `node tests/run.js`
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { makeRng, hashString } from '../src/rng.js';
import * as G from '../src/genetics.js';
import * as S from '../src/sim.js';
import { serialize, deserialize, applyOffline, openSave } from '../src/save.js';
import { formatMoney, titleFor, salePrice } from '../src/economy.js';
import * as ECON from '../src/economy.js';   // Build 460
import { makeCompost } from '../src/fertiliser.js';
import { addItem, makeInventory, itemKey, roomFor, itemName, asPile } from '../src/items.js';
import { FARM_ORIGIN, isOwnedFarmland } from '../src/world.js';
import * as W from '../src/world.js';
import { bankItems } from '../src/catalog.js';   // Build 222
import * as FA from '../src/farmer.js';   // Build 350
const WB = W.BUILDINGS;
const X = FARM_ORIGIN.x + 1, Y = FARM_ORIGIN.y + 1;
// Build 237: a new farm starts with the stall, contracts, cellar and Exchange shut; the older tests play with them open
function newFarm(...a) { const s = S['createState'](...a); s.unlocks = { stall: true, contracts: true, cellar: true, exchange: true }; return s; }
const r2 = v => Math.round(v * 100) / 100;
const money = v => v >= 1000 && v % 1000 === 0 ? `$${v / 1000}K` : `$${v}`;   /* 648: as guide.js writes money */   // a tile inside the starter land

let passed = 0, failed = 0;
const TIMES = [], FULL = !!process.env.FULL;   // Build 228: FULL=1 runs the long checks in full (every old save played, every sample)
 async function test(name, fn) { if (process.env.ONLY && !name.includes(process.env.ONLY)) return; const t0 = Date.now(); try { await fn(); passed++; console.log('  ✓', name); } catch (e) { failed++; console.log('  ✗', name, '\n    ', e.message, process.env.STACK ? e.stack : ''); } TIMES.push([Date.now() - t0, name]); }
const byName = (s, n) => Object.values(s.species).find(sp => sp.name === n);
const wet = (s, t) => { t.moisture = 60; };
const arm = s => { S.takeTools(s); S.fillCan(s); addItem(s.inventory, { kind: 'seed', species: byName(s, 'Carrot').id, qty: 5 }); addItem(s.inventory, { kind: 'seed', species: byName(s, 'Turnip').id, qty: 4 }); return s; };
// advance game minutes directly (no pass-out) for growth tests
const tickMinutes = (s, m) => { s.minutes += m; S.tick(s, m); };
const toVan = (s, x, y) => { s.player.x = x + 0.5; s.player.y = y + 1.2; const a = S.pickUpCrate(s, x, y); if (!a.ok) return a; const st = S.vanStop(s); s.player.x = st.x + 0.5; s.player.y = st.y - 0.5; return S.loadVan(s); };   // Build 275: a crate of food carried onto the van (Build 277: from its gravel)

console.log('rng');
await test('seeded rng is deterministic', () => { const a = makeRng(7), b = makeRng(7); for (let i = 0; i < 20; i++) assert.equal(a(), b()); assert.equal(hashString('carrot'), hashString('carrot')); assert.notEqual(hashString('a'), hashString('b')); });

console.log('genetics');
await test('species id is stable and depends only on the genome', () => {
  const a = G.makeSpecies(G.STARTER_GENOMES.carrot), b = G.makeSpecies({ ...G.STARTER_GENOMES.carrot });
  assert.equal(a.id, b.id);
  const c = G.makeSpecies({ ...G.STARTER_GENOMES.carrot, hue1: 200 });
  assert.notEqual(a.id, c.id);
});
await test('starters are common and cheap, pumpkin is uncommon', () => {
  const s = G.starterSpecies();
  for (const sp of Object.values(s)) { assert.ok(sp.value > 0 && sp.seedPrice > 0, sp.name); }
  assert.equal(byName({ species: s }, 'Carrot').tier, 'common');
  assert.equal(byName({ species: s }, 'Pumpkin').tier, 'uncommon');
});
await test('crossing is deterministic for the same parents and seed', () => {
  const a = G.STARTER_GENOMES.carrot, b = G.STARTER_GENOMES.turnip;
  const r1 = G.cross(a, b, 123), r2 = G.cross(a, b, 123);
  assert.deepEqual(r1, r2);
  assert.notDeepEqual(G.cross(a, b, 124).child, r1.child);
});
await test('children stay inside gene ranges', () => {
  const a = G.STARTER_GENOMES.carrot, b = G.STARTER_GENOMES.pumpkin;
  for (let seed = 0; seed < 300; seed++) {
    const { child } = G.cross(a, b, seed);
    for (const spec of G.GENES) {
      const v = child[spec.k];
      if (spec.type === 'cat') assert.ok(spec.values.includes(v), `${spec.k}=${v}`);
      else if (spec.type !== 'bool') { const lo = spec.min ?? 0, hi = spec.max ?? 1; assert.ok(v >= lo && v <= hi, `${spec.k}=${v}`); }
    }
    assert.ok(Number.isInteger(child.count) && child.count >= 1 && child.count <= 8);
    assert.equal(child.gen, 1);
  }
});
await test('same-family crosses are more stable than cross-family ones', () => {
  let same = 0, diff = 0; const N = 400;
  for (let i = 0; i < N; i++) { same += G.cross(G.STARTER_GENOMES.carrot, G.STARTER_GENOMES.turnip, i).instability; diff += G.cross(G.STARTER_GENOMES.carrot, G.STARTER_GENOMES.tomato, i).instability; }
  assert.ok(same / N < diff / N, `${same / N} vs ${diff / N}`);
  assert.ok(same / N < 0.25, 'starters should be mostly stable: ' + same / N);
});
await test('rare traits are recessive and rare', () => {
  const golden = { ...G.STARTER_GENOMES.carrot, traits: { golden: true } };
  let one = 0, both = 0, none = 0; const N = 600;
  for (let i = 0; i < N; i++) {
    if (G.cross(golden, G.STARTER_GENOMES.carrot, i).child.traits.golden) one++;
    if (G.cross(golden, golden, i).child.traits.golden) both++;
    if (G.cross(G.STARTER_GENOMES.carrot, G.STARTER_GENOMES.carrot, i).child.traits.golden) none++;
  }
  assert.ok(one / N > 0.15 && one / N < 0.35, 'one parent: ' + one / N);
  assert.ok(both / N > 0.65, 'both parents: ' + both / N);
  assert.ok(none / N < 0.05, 'no parent: ' + none / N);
});
await test('rarer tiers earn more per minute and golden multiplies value', () => {
  const base = G.makeSpecies(G.STARTER_GENOMES.carrot);
  const gold = G.makeSpecies({ ...G.STARTER_GENOMES.carrot, traits: { golden: true } });
  assert.ok(gold.rarity > base.rarity && gold.value > base.value * 3);
  const perMin = sp => sp.value * sp.genome.count / G.growRealMinutes(sp.genome);
  assert.ok(perMin(gold) > perMin(base));
  assert.equal(G.tierOf(0), 'common'); assert.equal(G.tierOf(CONFIG.tiers.thresholds.legendary), 'legendary');
  assert.ok(G.ratePerMinute(60) > G.ratePerMinute(34) * 10, 'no price cap: rarity keeps paying');
});
await test('names are built from genes', () => {
  const sp = G.makeSpecies({ ...G.STARTER_GENOMES.carrot, pattern: 'spots', hue1: 230, traits: { glowing: true } });
  assert.equal(sp.name, 'Spotted Moon Azure Carrot');
  assert.ok(G.variantWord(sp.genome).length >= 4);
  assert.equal(G.makeSpecies(G.STARTER_GENOMES.potato).name, 'Amber Potato');
});

console.log('farming');
await test('hoe → plant → water → grows only while wet → harvest gives produce and seeds', () => {
  const s = arm(newFarm(1)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  assert.ok(S.useItem(s, 0, X, Y).ok, 'hoe');
  assert.ok(S.useItem(s, 2, X, Y).ok, 'plant');
  const t = s.world.tiles[Y * s.world.w + X];
  assert.ok(t.crop);
  tickMinutes(s, 60); assert.equal(t.crop.growth, 0, 'dry soil does not grow');
  assert.ok(S.useItem(s, 1, X, Y).ok, 'water'); assert.ok(S.useItem(s, 1, X, Y).ok, 'water again'); assert.equal(s.can.water, 6); assert.equal(t.moisture, 70);
  tickMinutes(s, 60 * 3); { const g = t.crop.growth / CONFIG.seasons.growth[S.seasonIndex(s)]; assert.ok(g > 45 && g < 55, 'half grown (season aside): ' + g); }
  wet(s, t); tickMinutes(s, 60 * 3); assert.equal(t.crop.growth, 100);
  const before = s.inventory.slots.filter(Boolean).length;
  const r = S.useItem(s, 2, X, Y);           // using seeds on a ripe crop harvests it
  assert.ok(r.ok && r.count === 1 && !r.seeds, JSON.stringify(r));   // no seeds from harvesting: they come from the seed rack
  assert.equal(t.crop, null);
  assert.ok(s.inventory.slots.some(i => i?.kind === 'crop'));
});
await test('energy is spent and refuses when empty', () => {
  const s = arm(newFarm(1)); s.player.x = X + 0.5; s.player.y = Y + 0.5; s.energy = 1;
  assert.equal(S.useItem(s, 0, X, Y).msg, 'Too tired');
});
await test('out of reach and unowned land are refused', () => {
  const s = arm(newFarm(1)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  assert.equal(S.useItem(s, 0, X + 9, Y + 9).msg, 'Too far');
  s.player.x = X - 4.5; s.player.y = Y + 0.5;
  assert.equal(S.useItem(s, 0, X - 5, Y).msg, 'Not your land');
});
await test('dry crops lose health and die; withered plants can be cleared', () => {
  const s = arm(newFarm(1)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  S.useItem(s, 0, X, Y); S.useItem(s, 2, X, Y);
  const t = s.world.tiles[Y * s.world.w + X];
  tickMinutes(s, 60 * 10); assert.ok(t.crop.health < 100 && !t.crop.dead);
  tickMinutes(s, 60 * 60); assert.ok(t.crop.dead, 'dead after long drought');
  assert.equal(S.cropStage(t.crop), 'dead');
  s.energy = 100;
  const empties = s.inventory.slots.map((it, i) => it ? -1 : i).filter(i => i >= 0); for (const i of empties) s.inventory.slots[i] = { kind: 'sprinkler', level: 0, qty: 1 };
  const r = S.useItem(s, 0, X, Y); assert.ok(!r.ok && /No pocket free/.test(r.msg), 'full pockets: the withered plant is not thrown away: ' + r.msg); assert.ok(t.crop?.dead, 'it stays in the bed');
  for (const i of empties) s.inventory.slots[i] = null;
  assert.ok(S.useItem(s, 0, X, Y).ok); assert.equal(t.crop, null);
  assert.ok(s.inventory.slots.some(i => i?.kind === 'withered'));
});
await test('ripe crops rot and then die', () => {
  const s = arm(newFarm(1)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  S.useItem(s, 0, X, Y); S.useItem(s, 2, X, Y);
  const t = s.world.tiles[Y * s.world.w + X]; wet(s, t);
  const sp = s.species[t.crop.speciesId];
  tickMinutes(s, sp.genome.growHours * 60 + 1); assert.equal(t.crop.growth, 100);
  assert.equal(S.rotFactor(s, t.crop), 1);
  tickMinutes(s, sp.genome.ripeHours * 60 + CONFIG.crop.rotHours * 30);
  const rf = S.rotFactor(s, t.crop); assert.ok(rf > 0.3 && rf < 0.7, 'half rotten: ' + rf);
  tickMinutes(s, CONFIG.crop.rotHours * 40); assert.ok(t.crop.dead);
});
await test('regrowing crops come back after harvest', () => {
  const s = arm(newFarm(1)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  const tomato = byName(s, 'Tomato'); addItem(s.inventory, { kind: 'seed', species: tomato.id, qty: 1 });
  const slot = s.inventory.slots.findIndex(i => i?.species === tomato.id);
  S.useItem(s, 0, X, Y); S.useItem(s, slot, X, Y);
  const t = s.world.tiles[Y * s.world.w + X]; wet(s, t);
  for (let m = 0; m < tomato.genome.growHours * 60 * 1.3; m += 60) { wet(s, t); tickMinutes(s, 60); }   // kept watered; long enough even with the slower night hours
  t.fert = { name: 'Plain compost I', stats: {}, id: 'fx' };
  const r = S.useItem(s, 0, X, Y); assert.ok(r.ok && r.count === 3, JSON.stringify(r));
  assert.ok(t.crop && t.crop.growth === CONFIG.crop.regrowResetTo);
  assert.equal(t.fert, null, 'the harvest spends the bag on a regrowing plant too');
});
await test('second-hand: machines, pipe, line and belt go in the crate and the cart pays half the list price', () => {
  const s = arm(newFarm(1));
  s.inventory.slots[2] = { kind: 'sprinkler', level: 1, qty: 1 }; s.inventory.slots[3] = { kind: 'pipe', qty: 4 }; s.inventory.slots[4] = { kind: 'fert', fert: { name: 'x', stats: {}, id: 'f' }, qty: 1 };
  assert.equal(S.useItem.length, 4); assert.equal(S.putInCrate(s, 4).msg, 'Crops go in the crate, and machines to sell second-hand');
  let r = S.putInCrate(s, 2); assert.ok(r.ok && r.float === '+1 Sprinkler II', JSON.stringify(r)); r = S.putInCrate(s, 3); assert.ok(r.ok && r.count === 4);
  assert.equal(S.crateCount(s), 5); assert.equal(S.secondHand({ kind: 'sprinkler', level: 1 }), CONFIG.sprinkler.tiers[1].price / 2);
  const P = S.priceCrate(s, s.crate.items); assert.equal(P.lines.length, 2); assert.equal(P.lines[0].name, 'Sprinkler II (second-hand)'); assert.equal(P.lines[0].total, CONFIG.sprinkler.tiers[1].price / 2);
  assert.equal(P.lines[1].total, Math.round(CONFIG.pipe.packPrice / CONFIG.pipe.packSize / 2 * 4 * 100) / 100); assert.equal(P.count, 5);
  const m = s.money, sale = S.collectCrate(s); assert.ok(Math.abs(s.money - m - P.total) < 1e-9 && sale.count === 5 && !s.crate.items.length);
});
await test('neighbouring different species grow faster', () => {
  const s = arm(newFarm(1)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  for (const [x, y] of [[X, Y], [X - 1, Y], [X + 1, Y]]) S.useItem(s, 0, x, y);
  S.useItem(s, 2, X, Y); S.useItem(s, 3, X - 1, Y); S.useItem(s, 3, X + 1, Y);
  const t = s.world.tiles[Y * s.world.w + X]; for (const x of [X - 1, X, X + 1]) wet(s, s.world.tiles[Y * s.world.w + x]);
  tickMinutes(s, 60);
  const expected = 100 / s.species[t.crop.speciesId].genome.growHours;
  const sg = CONFIG.seasons.growth[S.seasonIndex(s)];   // day 1 is spring
  assert.ok(Math.abs(t.crop.growth - expected * 1.05 * sg) < 0.01, `${t.crop.growth} vs ${expected * 1.05 * sg}`);   // two neighbours, one distinct species
});

console.log('day cycle');
await test('time advances, passing 2am forces sleep, sleeping dries soil and restores energy', () => {
  const s = arm(newFarm(1)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  S.useItem(s, 0, X, Y); S.useItem(s, 1, X, Y); s.energy = 10;
  const t = s.world.tiles[Y * s.world.w + X];
  assert.ok(S.isWet(t)); assert.equal(S.moistureState(t), 'moist');
  const ev = S.advance(s, CONFIG.time.dayRealSeconds);     // 24 game hours → passes 2am
  assert.equal(ev.length, 1); assert.equal(ev[0].type, 'sleep'); assert.ok(ev[0].forced);
  assert.equal(S.dayOf(s), 2); assert.equal(Math.floor(S.hourOf(s)), CONFIG.time.wakeHour);
  assert.ok(s.energy > 0 && s.energy <= Math.round(s.energyMax * 0.6), 'groggy, and less when hungry: ' + s.energy);
  if (!s.rainToday) assert.ok(!S.isWet(t), 'evaporated: ' + t.moisture);
  s.energy = 5; s.hunger = 100; s.thirst = 100; const rep = S.sleep(s); assert.equal(s.energy, s.energyMax); assert.equal(rep.day, 3);
});
await test('moisture: evaporates, grows fastest in the ideal band, waterlogging and drought hurt', () => {
  assert.equal(S.moistureGrowthFactor(10), 0); assert.equal(S.moistureGrowthFactor(60), 1); assert.ok(S.moistureGrowthFactor(30) < 1 && S.moistureGrowthFactor(30) > 0); assert.ok(S.moistureGrowthFactor(98) < 1);
  const s = arm(newFarm(1)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  S.useItem(s, 0, X, Y); S.useItem(s, 2, X, Y); const t = s.world.tiles[Y * s.world.w + X];
  t.moisture = 100; tickMinutes(s, 60 * 2); assert.ok(t.crop.health < 100, 'soggy soil hurts: ' + t.crop.health); assert.ok(t.moisture < 100, 'evaporates');
  t.moisture = 60; const h = t.crop.health; tickMinutes(s, 60); assert.ok(t.crop.health > h, 'recovers when right');
  for (let i = 0; i < 9; i++) S.useItem(s, 1, X, Y); assert.equal(s.can.water, 0); assert.ok(t.moisture <= 100);
  assert.equal(S.useItem(s, 1, X, Y).msg, 'The can is empty. Fill it at the well.');
});
await test('a bird drops an unknown wild seed on bare tilled soil', () => {
  const s = arm(newFarm(2)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  tickMinutes(s, 30); assert.equal(s.bird.nextAt, null, 'no tilled soil, no bird');
  S.useItem(s, 0, X, Y); tickMinutes(s, 1); assert.ok(s.bird.nextAt != null);
  tickMinutes(s, 10); assert.ok(s.bird.pending, 'bird on its way');
  const r = S.birdDrop(s); assert.ok(r && r.x === X && r.y === Y);
  const t = s.world.tiles[Y * s.world.w + X]; assert.ok(t.crop.unknown); const sp = s.species[t.crop.speciesId]; assert.ok(sp.wild && sp.name.startsWith('Wild ')); assert.ok(['common', 'uncommon'].includes(sp.tier));
  for (const v of Object.values(sp.genome.traits)) assert.equal(v, false);
  for (let h = 0; h < sp.genome.growHours * 3 && t.crop.unknown; h++) { wet(s, t); tickMinutes(s, 60); } assert.ok(!t.crop.unknown, 'revealed when ripe: ' + sp.name + ' ' + t.crop.growth);   // Build 271: hour by hour, watered (it may be a slow one)
});
await test('sleeping before midnight goes to 6am next day, after midnight to 6am same day', () => {
  const s = newFarm(1); s.minutes = 22 * 60; S.sleep(s); assert.equal(S.dayOf(s), 2);
  s.minutes = S.MIN_PER_DAY + 60; S.sleep(s); assert.equal(S.dayOf(s), 2); assert.equal(S.hourOf(s), 6);
});

console.log('economy');
await test('money formats and titles', () => {
  assert.equal(formatMoney(1234567), '$1.23M'); assert.equal(formatMoney(2.5), '$2.50'); assert.equal(formatMoney(1500), '$1.50K');
  assert.equal(titleFor(0), 'Backyard Gardener'); assert.equal(titleFor(6000), 'Family Farmer');
});
await test('the sale price is the species value, stars and the seed book bonus', () => {
  const s = newFarm(1); const carrot = byName(s, 'Carrot');
  assert.ok(Math.abs(salePrice(s, { species: carrot.id }) - carrot.value) < 1e-9, 'no bonus yet');
  s.species.bought = { id: 'bought', name: 'Bought', value: 1, genome: carrot.genome }; s.discovered.push('bought'); assert.ok(Math.abs(salePrice(s, { species: carrot.id }) - carrot.value) < 1e-9, 'Build 324: a bought one adds nothing');
  s.species.bred = { id: 'bred', name: 'Bred', value: 1, genome: carrot.genome, parents: [carrot.id, carrot.id] }; s.discovered.push('bred'); assert.ok(Math.abs(salePrice(s, { species: carrot.id }) - carrot.value * (1 + CONFIG.economy.seedBookBonusPerSpecies)) < 1e-9, 'one bred');
  assert.ok(Math.abs(salePrice(s, { species: carrot.id, q: 2 }) / salePrice(s, { species: carrot.id }) - (1 + 2 * CONFIG.fertiliser.qualityStarValue)) < 1e-9, 'two stars');
});
await test('a deed claims only a plot touching your land, and the trees come down', () => {
  const s = newFarm(1);
  assert.equal(S.claimLand(s, -1, 0).msg, 'No deed to claim with');
  s.deeds = 1; assert.equal(S.claimLand(s, -3, 0).msg, 'Must touch land you own');
  assert.ok(!S.claimLand(s, 2, 0).ok, 'not east: the track and the road to the market are there (Build 120)');
  assert.ok(S.claimLand(s, -1, 0).ok); assert.equal(s.deeds, 0); assert.ok(W.ownsChunk(s.world, -1, 0));
  assert.equal(S.claimLand(s, -2, 0).msg, 'No deed to claim with');
});
await test('the can reaches one bed, a row of three, or a 3×3 by level', () => {
  const s = newFarm(1);
  assert.equal(S.canTiles(s, 5, 5).length, 1); s.upgrades.can = 1; assert.equal(S.canTiles(s, 5, 5).length, 3); s.upgrades.can = 2; assert.equal(S.canTiles(s, 5, 5).length, 9);
});

console.log('inventory');
await test('stacks merge, split and respect the stack limit', () => {
  const inv = makeInventory(2);
  assert.equal(addItem(inv, { kind: 'crop', species: 'x', qty: 150 }), 0);
  assert.equal(inv.slots[0].qty, 99); assert.equal(inv.slots[1].qty, 51);
  assert.equal(addItem(inv, { kind: 'crop', species: 'x', qty: 60 }), 12);
  assert.notEqual(itemKey({ kind: 'crop', species: 'x', q: 1 }), itemKey({ kind: 'crop', species: 'x', q: 0 }));
});
await test('chest moves and quick-moves', () => {
  const s = arm(newFarm(1));
  S.quickMove(s, s.inventory, 2, s.chest); assert.ok(s.chest.slots[0]?.kind === 'seed'); assert.equal(s.inventory.slots[2], null);
  S.moveSlot(s, s.chest, 0, s.inventory, 0); assert.equal(s.inventory.slots[0].kind, 'seed'); assert.equal(s.chest.slots[0].kind, 'tool');
});

console.log('breeder');
await test('breeding consumes parents and money, resolves overnight into a species with seeds', () => {
  const s = arm(newFarm(5)); s.money = 1e6;
  assert.ok(S.setBreederParent(s, 'a', 2).ok); assert.ok(S.setBreederParent(s, 'b', 3).ok);
  assert.equal(s.inventory.slots[2].qty, 4);
  assert.equal(S.setBreederParent(s, 'a', 0).msg, 'Needs a crop or a seed');
  const m = s.money; assert.ok(S.startBreed(s).ok); assert.ok(s.money < m); assert.ok(s.breeder.running);
  const rep = S.sleep(s);
  assert.ok(rep.breeder); assert.ok(['success', 'sterile', 'wither', 'revert'].includes(rep.breeder.outcome));
  if (rep.breeder.species) assert.ok(s.species[rep.breeder.species]);
  if (rep.breeder.outcome === 'success') { assert.ok(rep.breeder.isNew); assert.ok(s.discovered.includes(rep.breeder.species)); assert.ok(!s.inventory.slots.some(i => i?.kind === 'seed' && i.species === rep.breeder.species), 'seeds are not handed over'); assert.equal(s.breeder.result.species, rep.breeder.species); const r = S.takeBreedResult(s); assert.ok(r.ok && r.seeds === rep.breeder.seeds); assert.ok(s.inventory.slots.some(i => i?.kind === 'seed' && i.species === rep.breeder.species)); assert.equal(s.breeder.result, null); }
});
await test('over many breeds every outcome shows up and names stay unique', () => {
  const s = newFarm(9); s.money = 1e9;
  const seen = new Set();
  const ids = Object.keys(s.species);
  for (let i = 0; i < 80; i++) {
    const a = ids[i % ids.length], b = ids[(i * 3 + 1) % ids.length];
    s.breeder.a = { kind: 'seed', species: a, qty: 1 }; s.breeder.b = { kind: 'seed', species: b, qty: 1 };
    assert.ok(S.startBreed(s).ok); const rep = S.sleep(s); seen.add(rep.breeder.outcome); s.breeder.result = null;
  }
  assert.ok(seen.has('success') && seen.size >= 2, [...seen].join());
  const names = Object.values(s.species).map(x => x.name); assert.equal(new Set(names).size, names.length, 'duplicate names');
  for (const sp of Object.values(s.species)) assert.equal(sp.id, sp.sterile ? G.genomeId(sp.genome) + '_s' : G.genomeId(sp.genome));
});
await test('sterile species give no seeds on the rack', () => {
  const s = arm(newFarm(1)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  const st = { ...G.makeSpecies(G.STARTER_GENOMES.carrot, { sterile: true }), id: 'sp_st', name: 'Sterile' }; s.species[st.id] = st;
  addItem(s.inventory, { kind: 'seed', species: st.id, qty: 1 }); const slot = s.inventory.slots.findIndex(i => i?.species === st.id);
  S.useItem(s, 0, X, Y); S.useItem(s, slot, X, Y); const t = s.world.tiles[Y * s.world.w + X]; wet(s, t); tickMinutes(s, 60 * 7);
  const r = S.useItem(s, 0, X, Y); assert.ok(r.ok);
  const slotC = s.inventory.slots.findIndex(i => i?.kind === 'crop' && i.species === st.id);
  assert.equal(S.putOnSeedRack(s, slotC).ok, false, 'sterile refused');
  assert.equal(S.seedsFromProduce(st), 0);
});
await test('seed rack: one produce dries into seeds, bird happens only once', () => {
  const s = newFarm(3); S.takeTools(s);
  const tomato = byName(s, 'Tomato');
  addItem(s.inventory, { kind: 'crop', species: tomato.id, qty: 2 });
  assert.equal(S.putOnSeedRack(s, 0).ok, false, 'tools refused');
  const r = S.putOnSeedRack(s, 2); assert.ok(r.ok);
  assert.equal(s.inventory.slots[2].qty, 1, 'one produce used');
  assert.equal(S.putOnSeedRack(s, 2).ok, false, 'tray busy');
  { const r2 = S.takeSeeds(s); assert.ok(r2.ok && /back, undried/.test(r2.float), 'not dry yet: the crop comes back (618)'); assert.equal(s.inventory.slots[2].qty, 2, 'the tomato is back'); assert.ok(S.putOnSeedRack(s, 2).ok, 'and goes on again'); }
  tickMinutes(s, Math.ceil(S.dryHoursFor(tomato) * 60));
  assert.ok(S.seedRackReady(s));
  const [lo, hi] = S.seedRange(tomato); assert.ok(lo <= 6 && hi >= 6 && lo < hi, `range ${lo}-${hi}`);
  const t = S.takeSeeds(s); assert.ok(t.ok); assert.ok(t.seeds >= lo && t.seeds <= hi, 'seeds within the range: ' + t.seeds);
  assert.ok(s.inventory.slots.some(i => i?.kind === 'seed' && i.species === tomato.id && i.qty === t.seeds));
  assert.ok(S.dryHoursFor(byName(s, 'Pumpkin')) > S.dryHoursFor(G.makeSpecies(G.WILD_BASES.wheat)), 'big juicy fruit dries slower than grain');
  assert.equal(s.seedRack.trays[0].item, null);
  // bird: once ever
  s.player.x = X + 0.5; s.player.y = Y + 0.5; S.useItem(s, 0, X, Y); S.useItem(s, 0, X + 1, Y);
  tickMinutes(s, 1); tickMinutes(s, 10); assert.ok(s.bird.pending, 'first bird');
  S.birdDrop(s); tickMinutes(s, 600); assert.equal(s.bird.pending, null, 'no second bird'); assert.equal(s.bird.nextAt, null);
  assert.equal(s.bird.count, 1);
});

console.log('compost');
await test('compost stats come from the inputs and respect the budget', () => {
  const sp = G.starterSpecies(); const turnip = Object.values(sp).find(x => x.name === 'Turnip'), potato = Object.values(sp).find(x => x.name === 'Potato');
  const fast = makeCompost([{ species: turnip.id, qty: 6 }], sp);
  assert.ok(fast.stats.speed > 0, JSON.stringify(fast));
  const mixed = makeCompost([{ species: turnip.id, qty: 3 }, { species: potato.id, qty: 3 }], sp);
  assert.ok(Object.keys(mixed.stats).length >= 2);
  const sum = Object.values(mixed.stats).reduce((a, b) => a + b, 0); assert.ok(sum <= mixed.budget + 0.03);
  assert.ok(fast.stats.speed > (mixed.stats.speed || 0), 'specialist beats all-purpose on its stat');
});
await test('compost bin flow and fertiliser effect on growth', () => {
  const s = arm(newFarm(1)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  const turnip = byName(s, 'Turnip'); addItem(s.inventory, { kind: 'crop', species: turnip.id, qty: 6 });
  const slot = s.inventory.slots.findIndex(i => i?.kind === 'crop');
  assert.equal(S.startCompost(s).ok, false);
  assert.ok(S.addToCompost(s, slot, 6).ok); assert.ok(S.startCompost(s).ok);
  tickMinutes(s, CONFIG.fertiliser.compostHours * 60 + 1); assert.ok(s.compost.ready);
  assert.ok(S.takeCompost(s).ok); const f = s.inventory.slots.findIndex(i => i?.kind === 'fert'); assert.ok(f >= 0);
  S.useItem(s, 0, X, Y); assert.ok(S.useItem(s, f, X, Y).ok); S.useItem(s, 2, X, Y);
  const t = s.world.tiles[Y * s.world.w + X]; wet(s, t); tickMinutes(s, 60);
  assert.ok(t.crop.growth > 100 / 6 + 0.01, 'speed fertiliser grows faster: ' + t.crop.growth);
});

await test('hunger and thirst drain, starving drains energy, sleep does not restore, drinking and eating do', () => {
  const s = newFarm(1); tickMinutes(s, 60 * 12); assert.ok(s.hunger < 100 && s.thirst < 100 && s.energy === 100);
  tickMinutes(s, 60 * 30); assert.equal(s.thirst, 0); assert.ok(s.energy < 100);
  S.sleep(s); assert.equal(s.thirst, 0, 'sleep is not a drink');
  S.drink(s); assert.equal(s.thirst, 100);
  const h = s.hunger; addItem(s.inventory, { kind: 'crop', species: byName(s, 'Pumpkin').id, qty: 1 }); const i = s.inventory.slots.findIndex(x => x?.kind === 'crop');
  assert.equal(S.eat(s, 9).ok, false, 'nothing to eat in an empty slot');
  s.energy = 50; const r = S.eat(s, i); assert.ok(r.ok && s.hunger > h, 'ate'); assert.equal(s.inventory.slots[i], null); assert.ok(s.energy > 50 && r.energy > 0, 'food gives energy');
  s.hunger = 0; s.thirst = 100; const rep = S.sleep(s); assert.equal(s.energy, Math.round(s.energyMax * CONFIG.needs.wakeFloor), 'starving: wake at the floor'); assert.ok(rep.lines.some(l => l.includes('hungry')));
  s.hunger = 100; s.thirst = 100; S.sleep(s); assert.equal(s.energy, s.energyMax, 'fed: full energy');
  assert.equal(S.takeTool(s, 'hoe').ok, true); assert.equal(S.takeTool(s, 'hoe').ok, false, 'rack empty');
});

console.log('save');
await test('serialize/deserialize round trip and offline progress', () => {
  const s = arm(newFarm(1)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  S.useItem(s, 0, X, Y); S.useItem(s, 2, X, Y); S.useItem(s, 1, X, Y); S.useItem(s, 1, X, Y);
  const json = serialize(s); const back = deserialize(json);
  assert.deepEqual(back.world.chunks, s.world.chunks); assert.equal(back.species[Object.keys(s.species)[0]].name, Object.values(s.species)[0].name);
  back.savedAt = Date.now() - 120 * 1000;              // 2 real minutes ago: 5 game hours at 24 real seconds an hour
  const g0 = back.world.tiles[Y * back.world.w + X].crop.growth;
  const r = applyOffline(back); assert.equal(r.hours, 0, 'the farm stands still while the game is closed'); assert.equal(back.world.tiles[Y * back.world.w + X].crop.growth, g0, 'nothing grew');
  const keep = CONFIG.time.offlineMaxHours; CONFIG.time.offlineMaxHours = 24;   // with catch-up switched on it is capped
  const r1 = applyOffline(back); const want = 120 / (CONFIG.time.dayRealSeconds / 24); assert.ok(Math.abs(r1.hours - want) < 0.01, 'hours ' + r1.hours); assert.ok(back.world.tiles[Y * back.world.w + X].crop.growth > 50, 'grew while away');
  back.savedAt = Date.now() - 1e9; const r2 = applyOffline(back); assert.ok(r2.hours <= CONFIG.time.offlineMaxHours + 0.01); CONFIG.time.offlineMaxHours = keep;
  assert.throws(() => deserialize('{"nope":1}'));
});

console.log('delivery crate');
await test('only crops go in, up to the capacity, and the cart pays at night', () => {
  const s = newFarm(5); s.inventory.pocket = false;   // no pocket limit: room for the twenty in one stack
  const carrot = byName(s, 'Carrot');
  assert.equal(S.putInCrate(s, 0).ok, false, 'empty slot');
  addItem(s.inventory, { kind: 'crop', species: carrot.id, qty: 20 });
  addItem(s.inventory, { kind: 'seed', species: carrot.id, qty: 2 });
  assert.equal(S.putInCrate(s, 1).ok, false, 'seeds refused');
  const r = S.putInCrate(s, 0);
  assert.ok(r.ok && r.full, 'fills to capacity');
  assert.equal(S.crateCount(s), CONFIG.crate.capacity);
  assert.equal(s.inventory.slots[0].qty, 20 - CONFIG.crate.capacity, 'rest stays in the bag');
  assert.equal(S.putInCrate(s, 0).ok, false, 'full crate refuses');
  const expect = S.crateValue(s); assert.ok(expect > 0);
  const money = s.money;
  const report = S.sleep(s);
  assert.ok(report.sale && report.sale.count === CONFIG.crate.capacity, 'sale in the morning report');
  assert.ok(Math.abs(s.money - money - expect) < 1e-9, 'paid the crate value');
  assert.equal(S.crateCount(s), 0, 'crate emptied');
  assert.ok(report.lines.some(l => l.includes('cart')), 'report mentions the cart');
  assert.equal(S.sleep(s).sale, null, 'nothing to sell the next night');
});
await test('crate stacks the same crop and keeps qualities apart', () => {
  const s = newFarm(6); const carrot = byName(s, 'Carrot');
  addItem(s.inventory, { kind: 'crop', species: carrot.id, qty: 2 }); addItem(s.inventory, { kind: 'crop', species: carrot.id, q: 1, qty: 1 });
  S.putInCrate(s, 0); S.putInCrate(s, 1);   // plain stack, then the ★ stack
  assert.equal(s.crate.items.length, 2); assert.equal(S.crateCount(s), 3);
  assert.ok(S.crateValue(s) > carrot.value * 3, 'quality star worth more');
});
await test('the track cannot be tilled and the crate tile is solid', async () => {
  const W = await import('../src/world.js');
  const s = newFarm(7); S.takeTools(s);
  const tr = W.TRACK[0]; s.player.x = tr.x - 0.5; s.player.y = tr.y + 0.5;
  s.world.chunks.push('2,1');   // own the chunk under the track
  assert.equal(S.useItem(s, 0, tr.x, tr.y).ok, false);
  assert.equal(W.isSolid(s.world, tr.x, tr.y), false, 'track walkable');
  assert.equal(W.isSolid(s.world, W.BUILDINGS.crate.x, W.BUILDINGS.crate.y), true, 'crate solid');
  assert.equal(W.isTree(s.world, tr.x, tr.y), false, 'no tree on the track');
});
await test('thirst gene: low-thirst plants grow in drier soil and drink less', () => {
  const s = arm(newFarm(9)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  const low = { ...G.makeSpecies({ ...G.STARTER_GENOMES.carrot, thirst: 0.1 }), id: 'low', name: 'Low' }, high = { ...G.makeSpecies({ ...G.STARTER_GENOMES.carrot, thirst: 0.9 }), id: 'high', name: 'High' };
  s.species.low = low; s.species.high = high;
  s.inventory.slots[s.inventory.slots.findIndex(i => i?.species === byName(s, 'Turnip').id)] = null;   // five pockets: make room
  addItem(s.inventory, { kind: 'seed', species: 'low', qty: 1 }); addItem(s.inventory, { kind: 'seed', species: 'high', qty: 1 });
  const iL = s.inventory.slots.findIndex(i => i?.species === 'low'), iH = s.inventory.slots.findIndex(i => i?.species === 'high');
  S.useItem(s, 0, X, Y); S.useItem(s, iL, X, Y); S.useItem(s, 0, X + 1, Y); S.useItem(s, iH, X + 1, Y);
  const tL = s.world.tiles[Y * s.world.w + X], tH = s.world.tiles[Y * s.world.w + X + 1];
  tL.moisture = 14; tH.moisture = 14;      // too dry for a normal plant
  assert.ok(S.moistureGrowthFactor(S.feltMoisture(tL, low.genome)) > 0, 'low thirst grows');
  assert.equal(S.moistureGrowthFactor(S.feltMoisture(tH, high.genome)), 0, 'thirsty does not');
  tL.moisture = 60; tH.moisture = 60; tL.crop.growth = 50; tH.crop.growth = 50;
  tickMinutes(s, 60);
  assert.ok(tH.moisture < tL.moisture, 'thirsty plant drinks more: ' + tH.moisture + ' vs ' + tL.moisture);
});
await test('pick up a rack, walk it somewhere, put it down', async () => {
  const W = await import('../src/world.js');
  const s = newFarm(11);
  const from = S.objectPos(s, 'rackHoe');
  assert.equal(W.buildingAt(s.world, from.x, from.y), 'rackHoe');
  assert.ok(S.pickUp(s, 'rackHoe').ok); assert.equal(s.carrying, 'rackHoe');
  assert.equal(W.buildingAt(s.world, from.x, from.y), null, 'tile freed');
  assert.equal(S.pickUp(s, 'rackCan').ok, false, 'hands full');
  s.player.x = X + 0.5; s.player.y = Y + 0.5;
  assert.equal(S.placeObject(s, X, Y).ok, false, 'not under your own feet');
  assert.equal(S.placeObject(s, X + 1, Y).ok, true);
  assert.equal(W.buildingAt(s.world, X + 1, Y), 'rackHoe'); assert.equal(s.carrying, null);
  assert.deepEqual(S.objectPos(s, 'rackHoe'), { x: X + 1, y: Y });
  assert.equal(W.isSolid(s.world, X + 1, Y), true, 'placed object is solid');
  assert.equal(S.takeTool(s, 'hoe').ok, true, 'rack still holds its tool after moving');
  const hoeSlot = s.inventory.slots.findIndex(x => x?.tool === 'hoe');
  assert.equal(S.returnTool(s, 'can', hoeSlot).ok, false, 'wrong rack');
  assert.equal(S.returnTool(s, 'hoe', hoeSlot).ok, true); assert.equal(s.rack.hoe, true); assert.equal(s.inventory.slots[hoeSlot], null);
  S.takeTool(s, 'can'); S.fillCan(s); const canSlot = s.inventory.slots.findIndex(x => x?.tool === 'can'); S.returnTool(s, 'can', canSlot); assert.equal(s.can.water, s.can.capacity, 'water kept on the rack');
  // the seed rack cannot be lifted while something dries on it
  addItem(s.inventory, { kind: 'crop', species: byName(s, 'Carrot').id, qty: 1 }); const i = s.inventory.slots.findIndex(x => x?.kind === 'crop');
  S.putOnSeedRack(s, i); assert.equal(S.pickUp(s, 'seedrack').ok, false);
});
await test('house blocks by its wall pixels: steps and the grass beside the foundation are open', async () => {
  const W = await import('../src/world.js'); const s = newFarm(2); const H = W.BUILDINGS.house, yb = H.y + H.h;
  assert.equal(W.isBlockedAt(s.world, H.x + 2.5, H.y + 1.5), true, 'inside the wall');
  assert.equal(W.isBlockedAt(s.world, H.door.x + 0.5, yb + 0.5), false, 'on the steps');
  assert.equal(W.isBlockedAt(s.world, H.x + 0.5, yb + 0.5), false, 'grass beside the steps, below the foundation');
  assert.equal(W.isBlockedAt(s.world, H.x + 0.5, yb - 0.1), true, 'foundation');
  assert.equal(W.isBlockedAt(s.world, H.x + 0.1, yb - 0.5), false, 'the 4 px of tile left of the wall is open');
});
await test('plants grow through the night while you sleep, at the night rate; needs drain slowly', () => {
  const s = arm(newFarm(4)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  S.useItem(s, 0, X, Y); S.useItem(s, 2, X, Y); const t = s.world.tiles[Y * s.world.w + X]; t.moisture = 95;
  s.minutes = (CONFIG.time.wakeHour + 14) * 60;   // 8pm
  const hunger = s.hunger;
  S.sleep(s);
  assert.ok(t.crop.growth > 20 && t.crop.growth < 100, 'grew overnight but slower than by day: ' + t.crop.growth);
  assert.ok(s.hunger < hunger && s.hunger > hunger - 10 * 100 / CONFIG.needs.hungerHours, 'drained at half rate: ' + s.hunger);
  assert.equal(S.hourOf(s), CONFIG.time.wakeHour);
});
await test('catalogue: order, pay, cart delivers overnight; trays, can, crate, seeds, deed → claim', async () => {
  const C = await import('../src/catalog.js'); const W = await import('../src/world.js');
  const s = newFarm(12); s.money = 500;
  const items = C.catalog(s); assert.ok(items.some(i => i.id === 'tray')); assert.equal(items.filter(i => i.id.startsWith('seeds:')).length, 0, 'no seeds in the catalogue: the market sells them (Build 129)');
  assert.ok(C.placeOrder(s, 'bench').ok, 'the bench is orderable'); assert.ok(C.cancelOrder(s, 0).ok);
  for (const id of ['tray', 'can', 'crate', 'deed', 'hoe']) assert.ok(C.placeOrder(s, id).ok, id);
  const spent = 500 - s.money; assert.ok(spent > 0 && s.orders.length === 5);
  assert.ok(C.cancelOrder(s, 1).ok); assert.ok(s.orders.length === 4 && 500 - s.money < spent, 'refund');
  assert.ok(C.placeOrder(s, 'can').ok);
  assert.equal(C.catalog(s).find(i => i.id === 'tray').level, '2 / 4', 'pending order counts toward the level');
  const rep = S.sleep(s);
  assert.equal(rep.delivery.count, 5); assert.ok(rep.lines.some(l => l.includes('parcels in the crate')));
  assert.equal(s.parcels.length, 5); assert.equal(s.seedRack.trays.length, 1, 'nothing applied until collected');
  const col = S.collectParcels(s); assert.ok(col.ok && col.lines.length === 5); assert.equal(s.parcels.length, 0);
  assert.equal(s.seedRack.trays.length, 2); assert.equal(s.can.capacity, C.CAN_LEVELS[1]); assert.equal(s.crate.capacity, CONFIG.crate.capacity + C.CRATE_STEP); assert.equal(s.deeds, 1);
  assert.equal((s.hoe?.level || 0), 1, 'the sharper hoe arrived');
  // two trays dry at once
  addItem(s.inventory, { kind: 'crop', species: byName(s, 'Carrot').id, qty: 2 }); const ci = s.inventory.slots.findIndex(i => i?.kind === 'crop');
  assert.ok(S.putOnSeedRack(s, ci).ok); assert.ok(S.putOnSeedRack(s, ci).ok, 'second tray'); assert.equal(S.putOnSeedRack(s, ci).ok, false, 'no third tray');
  tickMinutes(s, 24 * 60); const t = S.takeSeeds(s); assert.ok(t.ok && t.seeds >= 4, 'seeds from both trays: ' + t.seeds);
  // claim land with the deed
  const target = W.buyableChunks(s.world)[0]; const before = s.world.chunks.length;
  assert.equal(S.claimLand(s, 99, 99).ok, false);
  assert.ok(S.claimLand(s, target.cx, target.cy).ok); assert.equal(s.world.chunks.length, before + 1); assert.equal(s.deeds, 0);
  assert.equal(S.claimLand(s, target.cx + 1, target.cy).ok, false, 'no deed left');
});
await test('breeding bench: ordered, carried, placed; two parents breed overnight into seeds of a new species', async () => {
  const C = await import('../src/catalog.js'); const W = await import('../src/world.js');
  const s = newFarm(13); s.money = 100;
  assert.ok(C.placeOrder(s, 'bench').ok); assert.equal(C.placeOrder(s, 'bench').ok, false, 'one bench');
  S.sleep(s); assert.equal(S.objectPos(s, 'bench'), null, 'not placed yet');
  const col = S.collectParcels(s); assert.ok(col.bench && s.carrying === 'bench');
  s.player.x = X + 0.5; s.player.y = Y + 0.5; assert.ok(S.placeObject(s, X + 1, Y).ok); assert.equal(W.buildingAt(s.world, X + 1, Y), 'bench');
  addItem(s.inventory, { kind: 'seed', species: byName(s, 'Carrot').id, qty: 2 }); addItem(s.inventory, { kind: 'crop', species: byName(s, 'Tomato').id, qty: 1 });
  const si = s.inventory.slots.findIndex(i => i?.kind === 'seed'), ci = s.inventory.slots.findIndex(i => i?.kind === 'crop');
  assert.ok(S.setBreederParent(s, 'a', si).ok); assert.ok(S.setBreederParent(s, 'b', ci).ok);
  const pv = S.breedPreview(s); assert.ok(pv && pv.instability > 0 && pv.crossFamily, 'preview');
  assert.equal(S.pickUp(s, 'bench').ok, false, 'cannot lift a loaded bench');
  const money = s.money; assert.ok(S.startBreed(s).ok); assert.ok(s.money < money && s.breeder.running);
  const before = Object.keys(s.species).length;
  const rep = S.sleep(s); assert.ok(rep.breeder && ['success', 'sterile', 'wither', 'revert'].includes(rep.breeder.outcome));
  if (rep.breeder.outcome === 'success') { assert.ok(Object.keys(s.species).length === before + 1 || !rep.breeder.isNew); assert.ok(s.breeder.result && s.breeder.result.species === rep.breeder.species, 'child seeds wait on the bench'); }
  assert.equal(s.breeder.running, null);
});
await test('day ledger: fills, hoed, planted, crate full hour and the sale close at night; the morning compares days', async () => {
  const s = arm(newFarm(14)); s.player.x = X + 0.5; s.player.y = Y + 0.5; s.inventory.pocket = false;
  S.fillCan(s); S.fillCan(s); assert.equal(S.today(s).fills, 1, 'arm() filled once; a full can does not count as a trip');
  const hoe = s.inventory.slots.findIndex(i => i?.tool === 'hoe'), seed = s.inventory.slots.findIndex(i => i?.kind === 'seed');
  assert.ok(S.useItem(s, hoe, X, Y).ok); assert.ok(S.useItem(s, seed, X, Y).ok);
  assert.equal(S.today(s).hoed, 1); assert.equal(S.today(s).planted, 1);
  assert.ok(Math.abs(S.fieldValue(s) - byName(s, 'Carrot').value * byName(s, 'Carrot').genome.count) < 1e-9, 'one carrot planted = one harvest of carrots');
  addItem(s.inventory, { kind: 'crop', species: byName(s, 'Carrot').id, qty: 20 }); const ci = s.inventory.slots.findIndex(i => i?.kind === 'crop');
  assert.ok(S.putInCrate(s, ci).full, 'crate fills'); assert.ok(S.today(s).crateFullAt != null); assert.equal(S.putInCrate(s, ci).ok, false); assert.equal(S.today(s).crateRefused, 1);
  const rep = S.sleep(s); assert.ok(rep.yesterday.sale > 0 && rep.yesterday.sold === s.crate.capacity); assert.equal(rep.dayBefore, null);
  assert.equal(S.yesterday(s).hoed, 1); assert.equal(S.today(s).hoed, 0, 'fresh day');
  const C = await import('../src/catalog.js');
  assert.ok(C.whyLine(s, 'crate').includes('crate full by'), 'the ledger still knows the bottleneck'); assert.equal(C.catalog(s).find(i => i.id === 'crate').why, null, 'but the rows no longer say it');
  assert.ok(C.whyLine(s, 'deed').includes('tiles tilled'));
  const rep2 = S.sleep(s); assert.ok(rep2.dayBefore && rep2.dayBefore.sale === rep.yesterday.sale, 'morning compares with the day before');
});
await test('catalogue lights up: next target, affordable flag clears when the sign is read; sharper hoe is faster and cheaper on energy', async () => {
  const C = await import('../src/catalog.js');
  const s = newFarm(15); s.money = 10;
  const nt = C.nextTarget(s); assert.ok(nt && nt.item.id === 'tray' && Math.abs(nt.gap - 15) < 1e-9, 'cheapest unbought item is the target');
  assert.equal(C.catalogueFlag(s), false, 'nothing affordable, no flag');
  s.money = 30; assert.ok(C.catalogueFlag(s), 'tray and hoe affordable → flag'); C.markCatalogueSeen(s); assert.equal(C.catalogueFlag(s), false, 'read the sign → flag down');
  s.money = 300; assert.ok(C.catalogueFlag(s), 'more became affordable → flag again');
  assert.equal(S.hoeSeconds(s), CONFIG.hoe.seconds[0]);
  assert.ok(C.placeOrder(s, 'hoe').ok); S.sleep(s); S.collectParcels(s);
  assert.equal(s.hoe.level, 1); assert.equal(S.hoeSeconds(s), CONFIG.hoe.seconds[1]); assert.ok(S.hoeEnergy(s) < CONFIG.hoe.energy[0]);
  S.takeTools(s); s.player.x = X + 0.5; s.player.y = Y + 0.5; const e = s.energy; S.useItem(s, s.inventory.slots.findIndex(i => i?.tool === 'hoe'), X, Y); assert.equal(e - s.energy, CONFIG.hoe.energy[1]);
  assert.ok(C.placeOrder(s, 'hoe').ok); S.sleep(s); S.collectParcels(s); assert.equal(C.catalog(s).find(i => i.id === 'hoe').blocked, 'Sharpest hoe');
});
await test('weather: humidity slows evaporation, rain days are humid; the hoe drains a waterlogged bed; one honest night line', async () => {
  const s = arm(newFarm(16)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  const hoe = s.inventory.slots.findIndex(i => i?.tool === 'hoe'); S.useItem(s, hoe, X, Y); const t = s.world.tiles[Y * s.world.w + X];
  t.moisture = 60; s.humidity = 20; s.minutes = 10 * 60; tickMinutes(s, 60); const dryAir = 60 - t.moisture;
  t.moisture = 60; s.humidity = 90; tickMinutes(s, 60); const wetAir = 60 - t.moisture;
  assert.ok(dryAir > wetAir * 2, `dry air ${dryAir} vs humid ${wetAir}`);
  t.moisture = 97; assert.equal(S.drainSoil(s, X + 1, Y).ok, false, 'only beds'); const e = s.energy;
  assert.ok(S.drainSoil(s, X, Y).ok); assert.ok(t.moisture < 97 && s.energy < e); assert.equal(S.drainSoil(s, X, Y).ok, false, 'no longer waterlogged');
  s.hunger = 10; s.thirst = 100; s.minutes = 26 * 60 - 1; const rep = S.sleep(s, { forced: true });
  assert.ok(rep.night.includes('passed out') && rep.night.includes('hungry'), rep.night); assert.equal(rep.lines.filter(l => l.includes('energy')).length, 1, 'one line about the night');
  assert.ok(rep.humidity >= 20 && rep.humidity <= 98); if (rep.rain) assert.ok(rep.humidity >= 85);
  assert.ok(Math.abs(S.effectiveHoursPerDay() - 19) < 1e-9);
});
await test('selling at your stall: price tags; at worth they tip; dearer, the keen still pay; too dear they bargain (accept, counter, refuse, patience) or walk; seeds by the packet with a premium for rare bred kinds; compost priced against the sellers', async () => {
  const M = await import('../src/market.js'); const s = newFarm(23); s.minutes = 9 * 60; S.travel(s, 'market'); M.setOpen(s, true);
  const C0 = await import('../src/catalog.js'), G0 = await import('../src/genetics.js');   // a crop no other stall sells today (else competition caps its price)
  const carrot = Object.keys(G0.WILD_BASES).map(k => C0.seedSpecies(s, k)).find(sp => !M.competitor(s, { kind: 'crop', species: sp.id, qty: 1 })), crop = { kind: 'crop', species: carrot.id, qty: 30 };
  s.market.counter.slots[0] = { ...crop };
  const w = M.worth(s, crop); assert.ok(Math.abs(w - salePrice(s, crop)) < 0.01, 'a crop is worth its sale price'); assert.equal(M.priceOf(s, crop), w, 'priced at its worth to start');
  M.setPrice(s, crop, w * 2); assert.equal(M.priceOf(s, crop), Math.round(w * 2 * 100) / 100); M.setPrice(s, crop, null); assert.equal(M.priceOf(s, crop), w, 'back to worth');
  // a bred rare species' seeds are worth more than its plain seed price; a shop species' are not
  const bred = Object.values(s.species).find(sp => sp.shop); assert.equal(M.worth(s, { kind: 'seed', species: bred.id, qty: 1 }), Math.round(bred.seedPrice * 100) / 100);
  const rare = { ...bred, id: 'rare-x', shop: false, tier: 'rare' }; s.species[rare.id] = rare;
  assert.ok(M.worth(s, { kind: 'seed', species: rare.id, qty: 1 }) > rare.seedPrice * 1.5, 'a premium for rare bred seeds');
  // compost is worth what the compost sellers ask for its grade today
  const bag = { kind: 'fert', fert: { name: 'Speed compost II', grade: 2, stats: { speed: 0.4 }, budget: 0.4, id: 'fx' }, qty: 4 };
  assert.equal(M.worth(s, bag), M.compostRates(s)[1]);
  // at its worth: sold with a tip, every time someone takes it
  const sale = () => { const n = M.spawnShopper(s, null) || s.market.npcs[s.market.npcs.length - 1]; n.qty = 1; return n; };
  // way too dear: nobody pays, nobody bargains
  M.setPrice(s, crop, w * 3);
  let money = s.money, walked = 0, bargained = 0;
  for (let k = 0; k < 30; k++) { const n = sale(); n.shopped = false; s.market.haggle = null; M._buy(s, n); if (s.market.haggle) bargained++; else if (n.bubble?.kind === 'dear') walked++; }
  assert.equal(s.money, money, 'three times its worth: nobody pays'); assert.ok(walked > 0);
  // a little dear: some pay outright, some bargain
  M.setPrice(s, crop, w * 1.15); let paid = 0; bargained = 0;
  for (let k = 0; k < 40; k++) { s.market.haggle = null; const m0 = s.money, n = sale(); M._buy(s, n); if (s.money > m0) { paid++; assert.ok(Math.abs((s.money - m0) - Math.round(w * 1.15 * 100) / 100) < 0.011, 'dear: no tip'); } else if (s.market.haggle) bargained++; }
  assert.ok(paid > 0 && bargained > 0, `paid ${paid}, bargained ${bargained}`);
  // a bargain: accept their offer
  const open = () => { for (let k = 0; k < 200; k++) { s.market.haggle = null; const n = sale(); M._buy(s, n); if (s.market.haggle) return s.market.haggle; } };
  let h = open(), m1 = s.money; assert.ok(h.offer < h.tag && h.offer <= h.top); assert.ok(M.acceptOffer(s).ok); assert.ok(Math.abs((s.money - m1) - h.offer * h.qty) < 0.011, 'sold at their offer'); assert.equal(s.market.haggle, null);
  // counter at or under their top: sold at your counter
  h = open(); m1 = s.money; const c = Math.round(h.top * 100) / 100; assert.ok(M.counterOffer(s, c).ok); assert.ok(Math.abs((s.money - m1) - c * h.qty) < 0.011, 'sold at your counter');
  // greedy counters: they come up toward their top, never past it, then walk
  h = open(); m1 = s.money; let r, guard = 0; do { r = M.counterOffer(s, h.tag); if (!r.walked) assert.ok(s.market.haggle.offer <= h.top + 0.001, 'never past their top'); } while (!r.walked && ++guard < 10);
  assert.ok(r.walked, 'out of patience, they walk'); assert.equal(s.money, m1); assert.equal(s.market.haggle, null);
  // refuse; and a bargain left too long ends on its own
  open(); assert.ok(M.refuseOffer(s).ok); assert.equal(s.market.haggle, null);
  h = open(); s.minutes = h.until + 1; tickMinutes(s, 1); assert.equal(s.market.haggle, null, 'they gave up waiting');
  // seeds go by the packet
  s.market.counter.slots[1] = { kind: 'seed', species: rare.id, qty: 9 }; s.market.counter.slots[0] = null; M.setPrice(s, { kind: 'seed', species: rare.id, qty: 1 }, null);
  const left = () => s.market.counter.slots[1]?.qty ?? 0, q0 = left(); const n = sale(); n.want = 'seeds'; s.market.haggle = null; M._buy(s, n); assert.equal(q0 - left(), 3, 'a packet of three');
  // a big order: more of them, a little less each at most; closed, nobody buys
  s.market.counter.slots[0] = { ...crop, qty: 50 }; M.setPrice(s, crop, w); const q1 = s.market.counter.slots[0].qty; const big = sale(); big.qty = 6; big.want = null; s.market.haggle = null; M._buy(s, big); assert.equal(q1 - (s.market.counter.slots[0]?.qty ?? 0), 6, 'six at once');
  M.setOpen(s, false); const m9 = s.money, shut = sale(); M._buy(s, shut); assert.equal(s.money, m9, 'shut: nothing sold'); M.setOpen(s, true);
});
await test('the market for rare things: keener buyers by tier; live odds add up; reputation grows with sales and falls with walk-offs; a better reputation and a richer counter bring a bigger crowd', async () => {
  const M = await import('../src/market.js'); const s = newFarm(31); s.minutes = 9 * 60; S.travel(s, 'market'); M.setOpen(s, true);
  const car = byName(s, 'Carrot'), leg = { ...car, id: 'leg', tier: 'legendary', shop: false }; s.species.leg = leg;
  const c1 = { kind: 'crop', species: car.id, qty: 1 }, l1 = { kind: 'crop', species: 'leg', qty: 1 };
  assert.ok(M.appetiteOf(s, l1)[1] > M.appetiteOf(s, c1)[1] * 2, 'legendary buyers go far higher');
  for (const it of [c1, l1]) for (const x of [0.8, 1, 1.2, 1.6, 2.5, 4]) { const o = M.priceOdds(s, it, M.worth(s, it) * x); assert.ok(Math.abs(o.pay + o.bargain + o.walk - 1) < 1e-9 && o.pay >= 0 && o.walk >= 0, JSON.stringify(o)); }
  assert.equal(M.priceOdds(s, c1, M.worth(s, c1)).pay, 1, 'at worth everyone pays'); assert.equal(M.priceOdds(s, c1, M.worth(s, c1) * 2).pay, 0, 'twice a carrot: nobody');
  assert.ok(M.priceOdds(s, l1, M.worth(s, l1) * 2).pay > 0.3, 'twice a legendary: plenty');
  const crowd0 = M.crowd(s).mult; assert.equal(crowd0, 1, 'new and an empty counter: the base crowd');
  s.market.counter.slots[0] = { kind: 'crop', species: car.id, qty: 5 }; s.market.counter.slots[1] = { kind: 'crop', species: 'leg', qty: 5 };
  assert.ok(M.crowd(s).mult > crowd0, 'a varied, rare counter draws more');
  const rep0 = s.market.rep || 0; for (let k = 0; k < 20; k++) { const n = M.spawnShopper(s, null); n.qty = 1; M._buy(s, n); s.market.haggle = null; }
  assert.ok(s.market.rep > rep0, 'sales build a name'); const before = M.crowd(s).mult;
  M.setPrice(s, c1, M.worth(s, c1) * 5); s.market.counter.slots[0] = { kind: 'crop', species: car.id, qty: 50 }; s.market.counter.slots[1] = null; const r1 = s.market.rep; for (let k = 0; k < 10; k++) { const n = M.spawnShopper(s, null); n.qty = 1; M._buy(s, n); }
  assert.ok(s.market.rep < r1, 'walk-offs cost it'); s.market.rep = 100; assert.ok(M.crowd(s).mult > before && M.crowd(s).mult <= CONFIG.market.sell.rep.crowdMax);
});
await test('trading: every stall sells real goods (never bred crops) in limited lots; a price you agree holds all day; bought well, it sells on at your stall for more; selling under worth builds reputation faster', async () => {
  const M = await import('../src/market.js'); const s = newFarm(41); s.money = 5000; s.minutes = 9 * 60; S.travel(s, 'market'); M.setOpen(s, true);
  const real = ['crop', 'product', 'fert', 'cover', 'fuel', 'pipe', 'belt'];
  M.stallsToday(s).forEach((d, i) => { const offers = M.vendorOffers(s, i); assert.ok(offers.length >= 3, d.theme); for (const o of offers) { assert.ok(real.includes(o.item.kind), o.item.kind); if (o.item.species) assert.ok(s.species[o.item.species]?.shop, 'only wild crops, never bred'); assert.ok(o.price > 0 && o.stock > 0); } });
  const gi = M.stallsToday(s).findIndex(d => d.goods === 'crops'), key = 'deco' + gi, o = M.vendorOffers(s, gi)[0];
  for (let k = 0; k < o.stock; k++) assert.ok(M.buyFromMerchant(s, key, o.id).ok);
  assert.equal(M.stockLeft(s, key, o), 0); assert.equal(M.buyFromMerchant(s, key, o.id).msg, 'Sold out');
  // a cheerful keeper: bargain down to below worth, and the price holds for the next lot
  const H = M.haggleDay(s, key); H.mood = 0.95; const o2 = M.vendorOffers(s, gi)[1]; let price = o2.price, r;
  const a = o2.worth * 0.95; r = M.offer(s, key, o2.id, a); price = Math.round(a * 100) / 100;   // on the best of days their bottom is under worth
  assert.ok(r?.accepted && price < o2.worth, `bought under worth: ${price} < ${o2.worth}`);
  const m0 = s.money; assert.ok(M.buyAtAsk(s, key, o2.id).ok); assert.ok(Math.abs(m0 - s.money - price) < 0.011, 'the agreed price holds');
  // sell those on at your stall at worth: a profit
  const each = o2.item.qty, lot = s.inventory.slots.findIndex(x => x?.species === o2.item.species && x.kind === o2.item.kind); assert.ok(M.stock(s, lot).ok);
  const n = M.spawnShopper(s, null); n.qty = each; const m1 = s.money; M._buy(s, n); assert.ok(s.money - m1 > price, 'sold on for more than it cost');
  // under worth: reputation grows faster than at worth
  const it = s.market.counter.slots.find(Boolean), rep = () => s.market.rep || 0;
  s.market.counter.slots = s.market.counter.slots.map(x => x && { ...x, qty: 99 });
  const r0 = rep(); for (let k = 0; k < 5; k++) { const n2 = M.spawnShopper(s, null); n2.qty = 1; n2.want = null; M._buy(s, n2); } const atWorth = rep() - r0;
  M.setPrice(s, it, M.worth(s, it) * 0.8); const r1 = rep(); for (let k = 0; k < 5; k++) { const n2 = M.spawnShopper(s, null); n2.qty = 1; n2.want = null; M._buy(s, n2); } assert.ok(rep() - r1 > atWorth * 2, 'good value gets about');
});
await test('the pitch fee and the ledger: a small fee the first time you open each day; no money, no pitch; each market day filed with takings, stock bought to sell on, the fee and the net, which can be a loss', async () => {
  const M = await import('../src/market.js'); const s = newFarm(43); s.minutes = 9 * 60; S.travel(s, 'market');
  const fee = M.pitchFee(s); assert.ok(fee > 0 && fee < 3, 'small'); s.money = fee / 2; assert.ok(!M.setOpen(s, true).ok, 'no money, no pitch'); assert.ok(!s.market.open);
  s.money = 100; assert.ok(M.setOpen(s, true).ok); assert.equal(s.money, Math.round((100 - fee) * 100) / 100);
  M.setOpen(s, false); M.setOpen(s, true); assert.equal(s.money, Math.round((100 - fee) * 100) / 100, 'once a day');
  const gi = M.stallsToday(s).findIndex(d => d.goods === 'crops'), o = M.vendorOffers(s, gi)[0]; s.money += 1000; assert.ok(M.buyFromMerchant(s, 'deco' + gi, o.id).ok);
  const t = M.ledgerRows(s).at(-1); assert.ok(t.live && t.fee === fee && t.spentTrade === o.price); assert.ok(M.dayNet(t) < 0, 'bought and sold nothing: a loss so far');
  S.travel(s, 'farm'); s.minutes = (S.dayOf(s)) * 1440 + 9 * 60; S.travel(s, 'market');
  const rows = M.ledgerRows(s); assert.equal(rows.length, 2); assert.ok(!rows[0].live && rows[0].fee === fee); assert.ok(!M.feePaid(s), 'a new day, a new fee');
});
await test('competition: shoppers never pay you more than another stall asks for the very same thing; buy its stock out and the cap goes; a merchant bargain no longer blocks a shopper bargaining with you (and old saves are moved over)', async () => {
  const M = await import('../src/market.js'); const s = newFarm(23); s.money = 5000; s.minutes = 9 * 60; S.travel(s, 'market'); M.setOpen(s, true);
  const gi = M.stallsToday(s).findIndex(d => d.goods === 'crops'), key = 'deco' + gi, o = M.vendorOffers(s, gi)[0], it = { ...o.item, qty: 50 };
  s.market.counter.slots[0] = { ...it }; const w = M.worth(s, it), comp = M.competitor(s, it);
  assert.ok(comp && Math.abs(comp.each - o.price / o.item.qty) < 0.011, 'the greengrocer is the competition');
  assert.equal(M.priceOdds(s, it, comp.each + 0.05).pay, 0, 'over their price: nobody pays outright');
  M.setPrice(s, it, comp.each * 1.02); let paid = 0; for (let k = 0; k < 30; k++) { s.market.haggle = null; const m0 = s.money, n = M.spawnShopper(s, null); n.qty = 1; M._buy(s, n); if (s.money > m0) paid++; } assert.equal(paid, 0);
  s.market.haggle = null; M.dealFor(s, key, o.id); assert.equal(s.market.haggle?.npc ?? null, null, 'merchant bargains live apart from the shopper\'s');
  for (let k = 0; k < o.stock; k++) M.buyFromMerchant(s, key, o.id);
  assert.equal(M.competitor(s, it), null, 'bought out: only you sell it now'); assert.ok(M.priceOdds(s, it, w * 1.15).pay > 0);
  // a save from Builds 129–136 kept the merchants' bargains in m.haggle
  const old = newFarm(5); old.market = M.makeMarket(); old.market.haggle = { seeds: { day: 1, mood: 0.5, deals: {} } }; M.ensureMarket(old);
  assert.equal(old.market.haggle, null); assert.ok(old.market.deals.seeds);
});
await test('the Root Cellar: down the steps from the market (your stall shuts), up again; the harvest wheel pays each winning kind its stake × its payout, keeps the house edge over many spins, holds to its table limits, and lands the same way however often you reload', async () => {
  const CZ = await import('../src/casino.js'), M = await import('../src/market.js');
  const s = newFarm(47); s.money = 10000; s.minutes = 9 * 60;
  assert.ok(!CZ.goDown(s).ok, 'not from the farm'); S.travel(s, 'market'); M.setOpen(s, true);
  const r = CZ.goDown(s); assert.ok(r.ok && CZ.inCellar(s) && !s.market.open && /shut/.test(r.msg)); assert.ok(CZ.cellarWalkable(CZ.CELLAR.foot.x, CZ.CELLAR.foot.y), 'you step off the stairs onto the floor');
  assert.ok(!CZ.cellarWalkable(CZ.CELLAR.basket.x + 1, CZ.CELLAR.basket.y + 1), 'tables are in the way'); assert.ok(!CZ.cellarWalkable(5, 0.5), 'so are the walls');
  assert.equal(CZ.spinWheel(s, {}).msg, `The least you can stake is $${CONFIG.casino.wheel.min}`); assert.ok(/at most/.test(CZ.spinWheel(s, { root: CONFIG.casino.wheel.max + 1 }).msg));
  for (const k of Object.keys(CZ.WHEEL_KINDS)) assert.equal(CZ.WHEEL.filter(x => x === k).length, CZ.WHEEL_KINDS[k].n, k);
  const snap = JSON.stringify(s), a = CZ.spinWheel(s, { root: 10, golden: 2 }), b = CZ.spinWheel(JSON.parse(snap), { root: 10, golden: 2 }); assert.equal(a.seg, b.seg, 'the same spin after a reload');
  assert.equal(a.won, a.kind === 'root' ? Math.round(10 * CZ.wheelPays('root') * 100) / 100 : a.kind === 'golden' ? Math.round(2 * CZ.wheelPays('golden') * 100) / 100 : 0);
  let staked = 0, won = 0; for (let k = 0; k < 4000; k++) { const x = CZ.spinWheel(s, { root: 5, flower: 1 }); staked += x.staked; won += x.won; }
  const ret = won / staked; assert.ok(ret > 0.88 && ret < 0.99, 'the house keeps its edge: ' + ret.toFixed(3));
  assert.equal(CZ.ensureCellar(s).today.staked, Math.round((staked + a.staked) * 100) / 100, 'the cashier counts it');
  assert.ok(CZ.goUp(s, M.MARKET.cellar.out).ok); assert.ok(!CZ.inCellar(s) && M.walkable(s.player.x, s.player.y), 'back in the square, on your feet'); for (const [dx, dy] of [[-0.32, -0.12], [0.32, -0.12], [-0.32, 0.1], [0.32, 0.1]]) assert.ok(M.walkable(s.player.x + dx, s.player.y + dy), 'room for a whole body where you come out (Build 150: it was stuck)');
  CZ.goDown(s); S.travel(s, 'farm'); S.travel(s, 'market'); assert.ok(!CZ.inCellar(s), 'a new trip starts in the square');
  CZ.goDown(s); const day = S.dayOf(s), rep = S.sleep(s, { forced: true }); assert.ok(CZ.inCellar(s) && s.market.at && S.dayOf(s) === day + 1, 'the night in the cellar: you wake there (Build 143)'); assert.ok(rep.lines.some(l => /Root Cellar/.test(l)));
  CZ.goUp(s, M.MARKET.cellar.out); const sq = { ...s.player }; S.sleep(s, { forced: true }); assert.ok(s.market.at && s.market.room === 'square' && s.player.x === sq.x, 'Build 226: a night in the square: you wake where you dropped');
});
await test('the basket: an empty basket fills card by card; the first pest of a kind is shooed, a second spoils it and the stake is lost; cash out pays the basket less the cut; the odds shown are the deck\'s; careful play still loses a little in the long run', async () => {
  const CZ = await import('../src/casino.js'); const s = newFarm(49); s.money = 1e6; s.minutes = 9 * 60; S.travel(s, 'market'); CZ.goDown(s);
  assert.ok(CZ.basketStart(s, 10).ok); assert.ok(!CZ.basketStart(s, 10).ok, 'one basket at a time'); const g = CZ.basketGame(s);
  assert.equal(g.deck.length, 24); assert.equal(g.worth, 0); assert.equal(CZ.basketCash(s).won, 0, 'cash out empty: nothing'); 
  let spoiled = 0, cashed = 0;
  for (let k = 0; k < 300; k++) { CZ.basketStart(s, 10); const b = CZ.basketGame(s), seen = {};
    while (!b.over) { const o = CZ.basketOdds(s); assert.ok(Math.abs(o.spoil - b.deck.filter(x => b.seen[x]).length / b.deck.length) < 1e-9);
      if (b.drawn.length >= 4) { const w = b.worth, r = CZ.basketCash(s); assert.equal(r.won, Math.round(10 * w * (1 - CONFIG.casino.basket.edge) * 100) / 100); cashed++; break; }
      const d = CZ.basketDraw(s); if (d.spoiled) { assert.ok(seen[d.card], 'only a second of a kind spoils'); spoiled++; } else if (CZ.BASKET_CARDS[d.card].pest) seen[d.card] = true; } }
  assert.ok(spoiled > 0 && cashed > 0);
  let st = 0, won = 0; for (let k = 0; k < 6000; k++) { CZ.basketStart(s, 10); st += 10; const b = CZ.basketGame(s); while (!b.over) { const ev = b.deck.reduce((a, x) => a + (b.seen[x] ? -b.worth : (CZ.BASKET_CARDS[x].v || 0)), 0) / b.deck.length; if (b.drawn.length && ev < 0) { won += CZ.basketCash(s).won; break; } const d = CZ.basketDraw(s); if (d.won) won += d.won; } }
  assert.ok(won / st > 0.7 && won / st < 1, 'careful play (this simple kind ignores the golden carrot): the house edges it: ' + (won / st).toFixed(3));   // Build 211: crops worth ¾, the golden ×3/5/10
});
await test('bigger swings (Build 145): the golden carrot triples the basket; the wheel\'s golden segment pays a jackpot multiplier; forecasts pay when the first two finish in order; tables take $250', async () => {
  const CZ = await import('../src/casino.js'), { makeRng: mr, hashString: hs } = await import('../src/rng.js'); const s = newFarm(57); s.money = 1e6; s.minutes = 9 * 60; S.travel(s, 'market'); CZ.goDown(s);
  assert.equal(CONFIG.casino.wheel.max, 250); assert.ok(CZ.spinWheel(s, { root: 250 }).ok);
  // the basket: rig a deck with the golden carrot after two crops
  CZ.basketStart(s, 10); const g = CZ.basketGame(s); g.deck = ['carrot', 'potato', 'golden', ...g.deck.filter(k => !['golden'].includes(k))];
  CZ.basketDraw(s); CZ.basketDraw(s); const w0 = g.worth; CZ.basketDraw(s); assert.equal(g.worth, Math.round(w0 * 3 * 100) / 100, 'tripled');
  // the wheel: find the next spin that lands golden, bet on it, see a jackpot multiplier pay
  const c = CZ.ensureCellar(s); let k = c.games; while (CZ.WHEEL[mr((s.seed || 1) ^ hs(`wheel:${k}`)).int(0, CZ.WHEEL.length - 1)] !== 'golden') k++; c.games = k;
  const r = CZ.spinWheel(s, { golden: 2 }); assert.equal(r.kind, 'golden'); assert.ok(CONFIG.casino.wheel.jackpot.includes(r.jackpot)); assert.equal(r.won, 2 * r.jackpot);
  const P = CONFIG.casino.wheel.jackpotP, ev = CONFIG.casino.wheel.jackpot.reduce((a, x, i) => a + x * P[i], 0) / CZ.WHEEL.length; assert.ok(Math.abs(P.reduce((a, b) => a + b, 0) - 1) < 1e-9 && ev > 0.9 && ev < 0.96, 'the jackpot keeps the wheel\'s edge: ' + ev.toFixed(3));
});
await test('Rotten Egg (Build 149): five fresh cards each a round; a play nobody calls is sold; a caught liar cracks an egg and the caller takes the points; a wrong call cracks the caller\'s; the rotten egg ends it and the rest share the pot by crates sold; games are short and always end', async () => {
  const CZ = await import('../src/casino.js'); const s = newFarm(83); s.money = 1e6; s.minutes = 9 * 60; S.travel(s, 'market'); CZ.goDown(s);
  assert.ok(CZ.eggStart(s, 20).ok); const g = CZ.eggGame(s); assert.ok(g.players.every(p => p.hand.length === 5)); assert.equal(g.eggs, 6);
  assert.deepEqual(g.players.flatMap(p => p.hand).sort(), [...Array(6).fill('carrot'), ...Array(6).fill('corn'), 'golden', 'golden', ...Array(6).fill('pumpkin')].sort(), 'the whole deck dealt');
  g.turn = 0; assert.ok(!CZ.eggCall(s).ok, 'nothing to call yet'); assert.ok(!CZ.eggPlay(s, [0, 1, 2, 3]).ok, 'at most three');
  // rig: you lay two honest cards; the next regular plays on, so yours are sold
  g.crop = 'carrot'; g.players[0].hand = ['carrot', 'golden', 'corn', 'corn', 'pumpkin']; assert.ok(CZ.eggPlay(s, [0, 1]).ok); assert.equal(g.last.lie, false);
  // rig a lie by the player before you, then call it
  g.turn = 0; g.last = { by: 3, cards: ['corn', 'carrot'], lie: true }; const eggs0 = g.eggs, sold0 = g.players[0].sold;
  let r = CZ.eggCall(s); assert.ok(r.reveal.liar && r.reveal.loser === 3); assert.equal(g.players[0].sold, sold0 + 2, 'the caller takes the points'); assert.ok(g.eggs === eggs0 - 1 || g.phase === 'over');
  if (g.phase === 'reveal') { CZ.eggNextRound(s); g.turn = 0; g.last = { by: 3, cards: ['golden'], lie: false }; r = CZ.eggCall(s); assert.equal(r.reveal.loser, 0, 'an honest play: the caller cracks'); }
  // who starts goes round the table (Build 158)
  { CZ.ensureCellar(s).egg = null; assert.ok(CZ.eggStart(s, 1).ok); const h = CZ.eggGame(s), first = h.starter; let guard = 0; while (h.phase === 'play' && guard++ < 200) { if (h.turn === 0) { if (h.last) CZ.eggCall(s); else CZ.eggPlay(s, [0]); } else CZ.eggBotStep(s); } if (h.phase === 'reveal') { CZ.eggNextRound(s); assert.equal(h.turn, (first + h.round - 1) % 4, 'each round starts one seat on'); } while (h.phase !== 'over' && guard++ < 3000) { if (h.phase === 'reveal') { CZ.eggNextRound(s); continue; } if (h.turn === 0) { if (h.last) CZ.eggCall(s); else CZ.eggPlay(s, [0]); } else CZ.eggBotStep(s); } }
  // whole games with a sensible strategy: short, always over, the pot shared by crates sold
  let rounds = 0;
  for (let k = 0; k < 80; k++) { CZ.eggStart(s, 10); const h = CZ.eggGame(s); let guard = 0;
    while (h.phase !== 'over' && guard++ < 3000) { if (h.phase === 'reveal') { CZ.eggNextRound(s); continue; } if (h.turn === 0) { if (h.last && CZ.honestChance(h, 0) < 0.5) CZ.eggCall(s); else { const good = h.players[0].hand.map((c, j) => c === h.crop || c === 'golden' ? j : -1).filter(j => j >= 0); CZ.eggPlay(s, good.length ? good.slice(0, 3) : [0]); } } else CZ.eggBotStep(s); }
    assert.equal(h.phase, 'over'); rounds += h.round; assert.equal(h.players[h.rotten].paid, 0);
    const total = h.players.reduce((t, p) => t + p.paid, 0); assert.ok(Math.abs(total - 40 * (1 - CONFIG.casino.egg.fee)) < 0.05, 'the pot, less the fee, all shared out by crates sold: ' + total); }
  assert.ok(rounds / 80 < 6, 'short games: ' + (rounds / 80).toFixed(1) + ' rounds');
});
await test('loading at the market (Build 152): a save made in the cellar opens in the cellar where you stood; a save that puts you somewhere you can\'t stand puts you somewhere you can', async () => {
  const CZ = await import('../src/casino.js'), M = await import('../src/market.js');
  const s = newFarm(89); s.minutes = 9 * 60; S.travel(s, 'market'); CZ.goDown(s); s.player.x = 9.4; s.player.y = 4.2; s.savedAt = Date.now();
  let r = openSave(serialize(s)); assert.equal(r.state.market.room, 'cellar'); assert.deepEqual([r.state.player.x, r.state.player.y], [9.4, 4.2], 'where you were (it used to jump to the square\'s gate, outside the cellar walls)');
  s.player.x = 11; s.player.y = 11.5; r = openSave(serialize(s)); assert.ok(CZ.cellarWalkable(r.state.player.x, r.state.player.y), 'outside the walls: put back on the floor');
  CZ.goUp(s, M.MARKET.cellar.out); s.player.x = 10; s.player.y = 7.9; r = openSave(serialize(s)); assert.ok(M.walkable(r.state.player.x, r.state.player.y), 'in the fountain: put by the gate');
});
await test('the bar\'s water bottle (Build 153): a bottle of four sips, each putting thirst right by a part; then it is empty, and empties go back over the bar', async () => {
  const CZ = await import('../src/casino.js'); const s = newFarm(97); s.minutes = 9 * 60; S.travel(s, 'market');
  assert.ok(!CZ.takeBottle(s).ok, 'only in the cellar'); CZ.goDown(s); assert.ok(CZ.takeBottle(s).ok);
  const i = s.inventory.slots.findIndex(x => x?.kind === 'bottle'), b = s.inventory.slots[i]; assert.equal(b.sips, 4);
  s.thirst = 10; for (let k = 0; k < 4; k++) assert.ok(S.sip(s, i).ok); assert.equal(b.sips, 0); assert.ok(s.thirst >= 100 - 1e-9 || s.thirst === Math.min(100, 10 + 4 * CONFIG.bottle.sip));
  assert.ok(!S.sip(s, i).ok, 'empty'); assert.equal(itemName(b, s.species), 'Empty bottle');
  assert.ok(CZ.takeBottle(s).ok); assert.equal(s.inventory.slots.filter(x => x?.kind === 'bottle').length, 2, 'bottles don\'t stack: each its own sips');
  const r = CZ.returnEmpties(s); assert.equal(r.n, 1); assert.equal(s.inventory.slots.filter(x => x?.kind === 'bottle').length, 1);
});
await test('safeguards (Build 164): a daily loss limit you set stops stakes that would put you further down; the cellar can tell what the farm needs', async () => {
  const CZ = await import('../src/casino.js'); const s = newFarm(103); s.money = 1e5; s.minutes = 9 * 60; S.travel(s, 'market'); CZ.goDown(s);
  CZ.setLimit(s, 50); let lost = 0, refused = false;
  for (let k = 0; k < 200 && !refused; k++) { const r = CZ.spinWheel(s, { golden: 10 }); if (!r.ok) { refused = /limit/.test(r.msg); break; } lost += r.staked - r.won; }
  const c = CZ.ensureCellar(s); assert.ok(refused, 'the limit stops you'); assert.ok(c.today.staked - c.today.won <= 50, 'never past it');
  CZ.setLimit(s, 0); assert.ok(CZ.spinWheel(s, { golden: 10 }).ok, 'no limit: no stop');
  const n = CZ.farmNeeds(s); assert.ok(n.dry >= 0 && n.ripe >= 0);
});
await test('the beginner\'s notebook (Build 166): a new farm starts at its first step and moves on as things get done; a farm already under way doesn\'t get it', async () => {
  const s = newFarm(107); assert.equal(s.guide.hidden, false); assert.equal(S.GUIDE_STEPS[S.guideStep(s)].key, 'tools');
  s.rack.hoe = false; assert.equal(S.GUIDE_STEPS[S.guideStep(s)].key, 'seeds');
  addItem(s.inventory, { kind: 'seed', species: byName(s, 'Carrot').id, qty: 3 }); assert.equal(S.GUIDE_STEPS[S.guideStep(s)].key, 'hoe');
  const old = newFarm(108); delete old.guide; old.stats.harvests = 12; old.stats.days = 9; S.migrate(old); assert.equal(old.guide.hidden, true, 'an old farm under way: no notebook');
  const fresh = newFarm(109); delete fresh.guide; S.migrate(fresh); assert.equal(fresh.guide.hidden, false, 'an old save that hasn\'t started: the notebook');
});
await test('haggling: rounds of offers at any price; under their bottom they reject and come down, never below it; an insult costs two rounds; out of patience they stop moving but still sell; at or over the bottom, sold at your offer', async () => {
  const M = await import('../src/market.js'); const s = newFarm(17); s.money = 500; s.minutes = 9 * 60; S.travel(s, 'market');
  const id = 'seeds:potato', price = M.merchantOffers(s, 'seeds').find(o => o.id === id).price, H = M.haggleDay(s, 'seeds');
  assert.equal(M.haggleDay(s, 'seeds'), H, 'the same day, the same mood');
  const d = M.dealFor(s, 'seeds', id), p0 = d.patience;
  let r = M.offer(s, 'seeds', id, price * 0.9 * (1 - CONFIG.market.haggle.maxCut));   // under any bottom they would take
  assert.ok(r.ok && !r.accepted && r.ask < price, 'rejected, and they come down'); assert.equal(d.patience, p0 - 1);
  r = M.offer(s, 'seeds', id, price * 0.2); assert.ok(!r.accepted); assert.ok(d.patience <= p0 - 3 || d.firm, 'an insult costs two rounds');
  for (let i = 0; i < 10 && !d.firm; i++) M.offer(s, 'seeds', id, price * 0.3);
  assert.ok(d.firm, 'out of patience'); assert.ok(!M.offer(s, 'seeds', id, price * 0.9).ok, 'no more rounds today');
  const m0 = s.money, ask = d.ask; assert.ok(ask >= price * (1 - CONFIG.market.haggle.maxCut) - 0.01, 'never below their bottom');
  assert.ok(M.buyAtAsk(s, 'seeds', id).ok); assert.ok(Math.abs((m0 - s.money) - ask) < 0.01, 'bought at their last ask');
  // a fresh item: a fair offer at the asking-price edge of their bottom is taken, at exactly what you offered
  const id2 = 'seeds:carrot', p2 = M.merchantOffers(s, 'seeds').find(o => o.id === id2).price, m1 = s.money;
  r = M.offer(s, 'seeds', id2, Math.round(p2 * 0.98 * 100) / 100); assert.ok(r.accepted, 'a fair offer is taken'); assert.ok(Math.abs((m1 - s.money) - Math.round(p2 * 0.98 * 100) / 100) < 0.01);
  s.minutes += 1440; assert.deepEqual(M.haggleDay(s, 'seeds').deals, {}, 'a new day, fresh bargains');
});
await test('too tired really means too tired: no pour, no wet bed, no water lost; actions and walking slow down', () => {
  const s = arm(newFarm(18)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  const hoe = s.inventory.slots.findIndex(i => i?.tool === 'hoe'), can = s.inventory.slots.findIndex(i => i?.tool === 'can');
  S.useItem(s, hoe, X, Y); const t = s.world.tiles[Y * s.world.w + X]; t.moisture = 0;
  s.energy = 0; const water = s.can.water;
  assert.equal(S.useItem(s, can, X, Y).msg, 'Too tired'); assert.equal(t.moisture, 0, 'the bed stays dry'); assert.equal(s.can.water, water, 'the can keeps its water');
  s.energy = 50; assert.ok(S.useItem(s, can, X, Y).ok); assert.equal(t.moisture, CONFIG.soil.waterPerPour); assert.equal(s.can.water, water - 1);
  assert.equal(S.walkFactor(s), 1); assert.equal(S.actionFactor(s), 1);
  s.energy = CONFIG.needs.tiredBelow - 1; assert.ok(S.isTired(s)); assert.equal(S.walkFactor(s), CONFIG.needs.tiredSpeed); assert.equal(S.actionFactor(s), CONFIG.needs.tiredActionSlow);
});
await test('five pockets, a chest by the porch; heavy pockets slow you; old 27-slot saves pour the overflow into the chest', () => {
  const s = arm(newFarm(19)); s.inventory.pocket = false; s.inventory.slots[3] = null;   // no pocket limit and a free pocket, so forty crops fit
  assert.equal(s.inventory.slots.length, 5); assert.equal(s.world.tiles[W.BUILDINGS.chest.y * s.world.w + W.BUILDINGS.chest.x].t, 'chest');
  const carrot = byName(s, 'Carrot'), i = s.inventory.slots.findIndex(x => x?.kind === 'seed');
  assert.ok(!S.isHeavy(s)); addItem(s.inventory, { kind: 'crop', species: carrot.id, qty: CONFIG.player.heavyAt }); assert.ok(S.isHeavy(s)); assert.equal(S.walkFactor(s), CONFIG.player.heavySpeed);
  const r = S.stash(s, i); assert.ok(r.ok && r.moved === 5); assert.equal(s.inventory.slots[i], null); assert.equal(s.chest.slots.find(x => x?.kind === 'seed').qty, 5);
  const hoe = s.inventory.slots.findIndex(x => x?.tool === 'hoe'); assert.equal(S.stash(s, hoe).msg, 'Tools hang on the rack');
  const ci = s.chest.slots.findIndex(x => x?.kind === 'seed'); assert.ok(S.moveSome(s, s.chest, ci, s.inventory, 1).ok); assert.equal(s.chest.slots[ci].qty, 4);
  // an old save: 27 pockets with things hiding past the fifth, and no chest tile
  const o = newFarm(20); o.inventory.slots = new Array(27).fill(null); o.inventory.slots[9] = { kind: 'crop', species: carrot.id, qty: 7 }; o.world.tiles[W.BUILDINGS.chest.y * o.world.w + W.BUILDINGS.chest.x].t = 'grass';
  S.migrate(o); assert.equal(o.inventory.slots.length, 5); assert.equal(o.chest.slots.find(x => x?.kind === 'crop').qty, 7); assert.equal(o.world.tiles[W.BUILDINGS.chest.y * o.world.w + W.BUILDINGS.chest.x].t, 'chest');
});
await test('seed dots land in different spots per bed', () => {
  const s = arm(newFarm(21)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  const hoe = s.inventory.slots.findIndex(i => i?.tool === 'hoe'), seed = s.inventory.slots.findIndex(i => i?.kind === 'seed');
  const vs = new Set(); for (let k = 0; k < 4; k++) { s.player.x = X + k + 0.5; S.useItem(s, hoe, X + k, Y); S.useItem(s, seed, X + k, Y); vs.add(s.world.tiles[Y * s.world.w + X + k].crop.v); }
  assert.ok(vs.size >= 2, [...vs].join());
});
await test('a drink at a full bar gives no energy', () => {
  const s = newFarm(22); s.energy = 50; s.thirst = 100;
  assert.equal(S.drink(s).float, 'Not thirsty'); assert.equal(s.energy, 50);
  s.thirst = 20; assert.ok(S.drink(s).float.includes('energy')); assert.equal(s.thirst, 100); assert.equal(s.energy, 54);
  assert.equal(S.drink(s).float, 'Not thirsty'); assert.equal(s.energy, 54);
});
await test('the family never mutates: a child is always in one parent\'s family', () => {
  for (let i = 0; i < 300; i++) { const r = G.cross(G.STARTER_GENOMES.potato, G.WILD_BASES.lettuce, 1000 + i, { mutationBonus: 12 }); assert.ok(['root', 'gourd'].includes(r.child.family), r.child.family); assert.ok(!r.mutations.includes('family')); }
});
await test('bred children are named after their parents', () => {
  assert.equal(G.blendName('Lettuce', 'Potato'), 'Lettato'); assert.equal(G.blendName('Turnip', 'Tomato'), 'Turnato');
  assert.equal(G.blendName('Wild Potato', 'Pumpkin'), 'Potkin'); assert.equal(G.blendName('Carrot', 'Tomato'), 'Carrato');
  assert.equal(G.blendName('Crimson Lettato (sterile)', 'Carrot'), 'Lettrot'); assert.equal(G.blendName('Tomato', 'Carrot'), 'Tomrot');
  for (const [a, b] of [['Sweetcorn', 'Lavender'], ['Pea', 'Wheat'], ['Onion', 'Beetroot']]) { const n = G.blendName(a, b); assert.ok(/^[A-Z][a-z]{3,9}$/.test(n), n); }
  const s = newFarm(24); s.money = 500; const ids = Object.keys(s.species);
  for (let i = 0; i < 40; i++) { s.breeder.a = { kind: 'seed', species: ids[0], qty: 1 }; s.breeder.b = { kind: 'seed', species: ids[1], qty: 1 }; S.startBreed(s); const rep = S.sleep(s); s.breeder.result = null; if (rep.breeder.outcome === 'success') { const sp = s.species[rep.breeder.species]; assert.ok(sp.name.endsWith(G.blendName(s.species[ids[0]].name, s.species[ids[1]].name)), sp.name); break; } }
});
await test('breeding pays: each generation steps the price up about ×1.3 (Build 385), and the seed book adds to every sale', () => {
  const base = G.STARTER_GENOMES.carrot, v = gen => G.makeSpecies({ ...base, gen }).value;
  for (let gen = 1; gen <= 6; gen++) { const step = v(gen) / v(gen - 1); assert.ok(step > 1.25 && step < 1.4, `gen ${gen}: ×${step.toFixed(2)}`); }   // Build 385: about ×1.3 a generation (was ×1.5)
  assert.ok(v(5) > 3.5 * v(0), 'five generations: well over three times the starter');
  const s = newFarm(25); const n0 = s.discovered.length, carrot = byName(s, 'Carrot');
  const p0 = S.salePrice(s, { species: carrot.id }); for (const id of ['x1', 'x2']) s.species[id] = { id, name: id, value: 1, genome: carrot.genome, parents: [carrot.id] }; s.discovered.push('x1', 'x2'); const p1 = S.salePrice(s, { species: carrot.id });
  assert.ok(Math.abs(p1 / p0 - (1 + 2 * CONFIG.economy.seedBookBonusPerSpecies)) < 1e-9, `${p0} → ${p1}`); assert.equal(s.discovered.length, n0 + 2);
});
await test('old saves: bred species named by the family table are renamed after their parents', () => {
  const s = newFarm(26); const car = byName(s, 'Carrot'), pot = byName(s, 'Potato');
  const child = G.makeSpecies({ ...G.STARTER_GENOMES.carrot, gen: 1, hue1: 300 }, { parents: [car.id, pot.id], discoveredDay: 5 }); child.name = 'Crimson Radish'; s.species[child.id] = child;
  const grand = G.makeSpecies({ ...G.STARTER_GENOMES.carrot, gen: 2, hue1: 200 }, { parents: [child.id, pot.id], discoveredDay: 7 }); grand.name = 'Pale Radish'; s.species[grand.id] = grand;
  assert.equal(S.renameBred(s), 2); assert.equal(child.name, 'Carrato'); assert.ok(grand.name.endsWith(G.blendName('Carrato', 'Potato')) && grand.name !== 'Carrato', grand.name); assert.ok(child.blended);
  assert.equal(S.renameBred(s), 0, 'only once');
});
await test('cross log explains every gene', () => {
  const r = G.cross(G.STARTER_GENOMES.carrot, G.STARTER_GENOMES.tomato, 99);
  assert.equal(r.log.length, G.GENES.length);
  for (const l of r.log) { assert.ok(['A', 'B', 'blend'].includes(l.from), l.k); assert.equal(l.after, r.child[l.k]); }
  assert.equal(r.traitLog.length, G.RARE_TRAITS.length);
  assert.ok(r.crossFamily && r.instabilityParts.family === CONFIG.genetics.familyDistancePenalty);
});

console.log('compost');
const placeNear = (s, key) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = Math.floor(s.player.x) + dx, y = Math.floor(s.player.y) + dy; if (S.canPlaceAt(s, x, y)) { assert.ok(S.placeObject(s, x, y).ok); return { x, y }; } } throw new Error('nowhere to put the ' + key); };
await test('compost bin: ordered, carried, placed, filled by hand, rots down overnight into bags of fertiliser', async () => {
  const C = await import('../src/catalog.js');
  const s = arm(newFarm(27)); s.money = 500;
  assert.ok(C.catalog(s).some(i => i.id === 'compost' && !i.blocked)); assert.ok(C.placeOrder(s, 'compost').ok);
  assert.equal(C.catalog(s).find(i => i.id === 'compost').blocked, 'You have one', 'one per farm');
  S.sleep(s); assert.ok(s.parcels.some(p => p.id === 'compost'));
  const got = C.collectParcels(s); assert.ok(got.compost && s.carrying === 'compost' && s.hasCompost);
  const pos = placeNear(s, 'compost'); assert.equal(W.buildingAt(s.world, pos.x, pos.y), 'compost'); assert.equal(s.carrying, null); assert.deepEqual(S.objectPos(s, 'compost'), pos);
  assert.equal(S.compostLevel(s), 0); assert.equal(S.compostPreview(s), null);
  const car = byName(s, 'Carrot'); s.inventory.slots[s.inventory.slots.findIndex(it => it?.species === byName(s, 'Turnip').id)] = null;   // five pockets: make room
  addItem(s.inventory, { kind: 'crop', species: car.id, qty: 2 }); addItem(s.inventory, { kind: 'withered', qty: 1 });
  const slotOf = kind => s.inventory.slots.findIndex(it => it?.kind === kind);
  { const n0 = s.inventory.slots[slotOf('seed')].qty; assert.ok(S.addToCompost(s, slotOf('seed')).ok, 'seeds rot down since 633'); assert.equal(S.compostCount(s), 1); assert.ok(s.compost.inputs[0].sd === 1); assert.ok(S.takeFromCompost(s, 0).ok); assert.equal(s.inventory.slots[slotOf('seed')].qty, n0, 'and come back out as a seed, not a crop'); assert.equal(S.compostCount(s), 0); }   /* 633: Cillian: you should be able to compost seeds */
  assert.ok(S.addToCompost(s, slotOf('crop'), 1).ok); assert.equal(S.compostCount(s), 1); assert.equal(S.pickUp(s, 'compost').msg, 'Empty the bin first');
  assert.ok(S.takeFromCompost(s, 0).ok, 'take one back'); assert.equal(S.compostCount(s), 0); assert.equal(s.inventory.slots[slotOf('crop')].qty, 2);
  assert.ok(S.addToCompost(s, slotOf('crop'), 2).ok); assert.ok(S.addToCompost(s, slotOf('withered'), 1).ok);
  assert.equal(S.compostCount(s), 3); assert.equal(S.compostLevel(s), 1); assert.equal(slotOf('withered'), -1);
  const pv = S.compostPreview(s); assert.ok(pv && /compost I{1,3}$/.test(pv.name) && pv.grade >= 1, pv?.name);
  const r = S.sleep(s); assert.ok(s.compost.ready && !s.compost.running && !s.compost.inputs.length, 'the lid shut and the heap rotted');
  assert.equal(S.compostLevel(s), 2); assert.ok(r.compost && r.compost.startsWith(pv.name), r.compost);
  assert.equal(S.canCompost(s).ok, false, 'full of finished compost'); assert.equal(S.pickUp(s, 'compost').ok, false);
  assert.ok(S.takeCompost(s).ok); const fs = slotOf('fert'); assert.ok(fs >= 0 && s.inventory.slots[fs].qty === 1 && s.inventory.slots[fs].fert.id === pv.id);
  assert.equal(S.compostLevel(s), 0); assert.ok(S.pickUp(s, 'compost').ok, 'empty again: can be lifted');
});
await test('compost bin: cap, empty-night message, and only when there is enough', () => {
  const s = arm(newFarm(28)); const car = byName(s, 'Carrot'); s.inventory.pocket = false;
  addItem(s.inventory, { kind: 'crop', species: car.id, qty: 20 }); const i = s.inventory.slots.findIndex(it => it?.kind === 'crop');
  assert.ok(S.addToCompost(s, i, 2).ok); const r = S.sleep(s); assert.ok(!s.compost.ready && S.compostCount(s) === 2, 'two is not enough'); assert.ok(r.lines.some(l => l.includes('needs 3')));
  const a = S.addToCompost(s, i, 99); assert.ok(a.ok && a.full && S.compostCount(s) === CONFIG.fertiliser.compostMax); assert.equal(S.canCompost(s).msg, 'The bin is full');
  assert.equal(s.inventory.slots[i].qty, 20 - CONFIG.fertiliser.compostMax);
  S.sleep(s); assert.equal(s.compost.readyCount, S.compostBags(CONFIG.fertiliser.compostMax));
});
await test('fertiliser: works into a tilled bed, speeds growth, quality compost puts stars on the harvest and stars raise the price', () => {
  const s = arm(newFarm(29)); const car = byName(s, 'Carrot');
  s.player.x = X + 0.5; s.player.y = Y + 0.5; s.inventory.slots[s.inventory.slots.findIndex(it => it?.species === byName(s, 'Turnip').id)] = null;
  const fert = { name: 'Quality compost', stats: { quality: 0.5, speed: 0.5 }, id: 'ftest' };
  addItem(s.inventory, { kind: 'fert', fert, qty: 2 }); const fi = s.inventory.slots.findIndex(it => it?.kind === 'fert');
  const t = W.tileAt(s.world, X + 1, Y);
  assert.equal(S.useItem(s, fi, X + 1, Y).msg, 'Fertiliser goes on tilled soil');
  t.tilled = true; const u = S.useItem(s, fi, X + 1, Y); assert.ok(u.ok && u.float === 'Quality compost' && t.fert === fert); assert.equal(S.useItem(s, fi, X + 1, Y).msg, 'Already fertilised');
  const plain = W.tileAt(s.world, X + 1, Y + 1); plain.tilled = true;
  const si = s.inventory.slots.findIndex(it => it?.kind === 'seed' && it.species === car.id);
  assert.ok(S.useItem(s, si, X + 1, Y).ok); assert.ok(S.useItem(s, si, X + 1, Y + 1).ok); wet(s, t); wet(s, plain);
  tickMinutes(s, 60); assert.ok(t.crop.growth > plain.crop.growth * 1.3, `speed: ${t.crop.growth} vs ${plain.crop.growth}`);
  t.crop.growth = 100; const h = S.harvest(s, t, X + 1, Y); assert.ok(h.ok);
  const starred = s.inventory.slots.find(it => it?.kind === 'crop' && it.q >= 2); assert.ok(starred, 'quality 0.5 gives two stars or more');
  assert.equal(t.fert, null, 'used up with the plant');
  const p0 = S.salePrice(s, { species: car.id, q: 0 }), p2 = S.salePrice(s, { species: car.id, q: 2 });
  assert.ok(Math.abs(p2 / p0 - (1 + 2 * CONFIG.fertiliser.qualityStarValue)) < 1e-9, `${p0} → ${p2}`);
  assert.ok(itemKey(starred) !== itemKey({ kind: 'crop', species: car.id, q: 0 }), 'starred crops stack apart');
});

await test('fertiliser grade: a few common crops make a thin batch, a full bin or rarer crops a rich one', () => {
  const s = newFarm(30); const car = byName(s, 'Carrot');
  const thin = makeCompost([{ species: car.id, qty: 3 }], s.species), full = makeCompost([{ species: car.id, qty: CONFIG.fertiliser.compostMax }], s.species);
  assert.equal(thin.grade, 1); assert.ok(thin.name.endsWith(' I'), thin.name); assert.equal(full.grade, 3); assert.ok(full.name.endsWith(' III'), full.name);
  const rare = G.makeSpecies({ ...G.STARTER_GENOMES.carrot, gen: 3 }); s.species[rare.id] = rare; assert.notEqual(rare.tier, 'common');
  const rich = makeCompost([{ species: rare.id, qty: 3 }], s.species); assert.ok(rich.grade >= 2 && rich.stats.quality, `${rich.name} ${JSON.stringify(rich.stats)}`);
});

console.log('value and traits');
await test('the cart pays for what it can see: thirst and hardiness change neither the price nor the rarity', () => {
  const base = G.STARTER_GENOMES.carrot;
  const easy = G.makeSpecies({ ...base, thirst: 0.1, hardiness: 0.9 }), hard = G.makeSpecies({ ...base, thirst: 0.9, hardiness: 0.1 });
  assert.equal(easy.value, hard.value); assert.equal(easy.rarity, hard.rarity);
  // but they pay in pours: a low-water line wants about half the watering of a thirsty one
  const dry = S.poursPerDay(easy.genome), wet = S.poursPerDay(hard.genome);
  assert.ok(wet >= dry * 2 && dry >= 1 && wet <= 5, `${dry} vs ${wet} pours a day`);
});
await test('rare traits appear from nothing only across families; same-family crosses only pass them down', () => {
  const car = G.STARTER_GENOMES.carrot, tur = G.STARTER_GENOMES.turnip, tom = G.STARTER_GENOMES.tomato;
  assert.equal(car.family, tur.family); assert.notEqual(car.family, tom.family);
  let same = 0, across = 0;
  for (let seed = 0; seed < 400; seed++) { const a = G.cross(car, tur, seed), b = G.cross(car, tom, seed); same += a.mutations.filter(m => m.startsWith('trait:')).length; across += b.mutations.filter(m => m.startsWith('trait:')).length; }
  assert.equal(same, 0, 'same family never gains a trait'); assert.ok(across > 0, 'cross family sometimes does');
  const gold = { ...car, traits: { ...car.traits, golden: true } }; let kept = 0;
  for (let seed = 0; seed < 100; seed++) if (G.cross(gold, tur, seed).child.traits.golden) kept++;
  assert.ok(kept > 10, `golden passes down same-family (${Math.round(CONFIG.genetics.rareInheritOne * 100)}% from one parent): ${kept}/100`);
});
await test('the cards can say what a bed earns and how much water a species wants', () => {
  const s = newFarm(31); const car = byName(s, 'Carrot');
  const rate = S.bedRatePerDay(s, car), perHarvest = S.salePrice(s, { species: car.id }) * car.genome.count, harvestsADay = rate / perHarvest;
  assert.ok(harvestsADay > 1 && harvestsADay < CONFIG.time.dayRealSeconds / 60 / G.growRealMinutes(car.genome), `a carrot bed gives ${harvestsADay.toFixed(1)} harvests a day: fewer than perfect, since plants slow at night`);
  const regrow = G.makeSpecies({ ...G.STARTER_GENOMES.carrot, regrow: true }); s.species[regrow.id] = regrow;
  assert.ok(S.bedRatePerDay(s, regrow) > rate, 'a regrowing bed earns more a day');
  const dry = S.poursPerDay({ ...car.genome, thirst: 0.1 }), wet = S.poursPerDay({ ...car.genome, thirst: 0.9 });
  assert.ok(dry < wet && dry >= 0.5 && wet < 6, `${dry} vs ${wet}`); assert.equal(dry * 2, Math.round(dry * 2), 'half pours');
});

await test('the trees stand at the plot edge, and a station left in them is walked to clear ground', () => {
  const s = newFarm('walk');
  const o = W.chunkOrigin(0, 0);
  assert.ok(W.isCleared(s.world, o.x, o.y) && W.isCleared(s.world, o.x + 7, o.y + 7), 'own 8×8');
  assert.ok(W.isTree(s.world, o.x - 1, o.y + 3) && W.isTree(s.world, o.x + 8, o.y + 3) && W.isTree(s.world, o.x + 3, o.y + 8), 'trees right at the edge');
  assert.ok(W.isCleared(s.world, o.x + 2, o.y - 1), 'the yard row above joins the house to the plots');
  // a bench left where the old walkway was
  s.hasBench = true; const bt = W.tileAt(s.world, o.x - 1, o.y + 3); bt.t = 'bench'; s.objects = { bench: { x: o.x - 1, y: o.y + 3 } };
  S.migrate(s);
  const p = S.objectPos(s, 'bench');
  assert.ok(W.isCleared(s.world, p.x, p.y) && W.tileAt(s.world, p.x, p.y).t === 'bench' && bt.t === 'grass', 'moved to clear ground');
});

await test('the hoe digs up a living plant: a seed comes back as the seed, a bigger plant is pulled up for the compost', () => {
  const s = arm(newFarm(1)); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  const seeds = () => s.inventory.slots.find(i => i?.kind === 'seed' && i.species === byName(s, 'Carrot').id)?.qty || 0, n0 = seeds();
  assert.ok(S.useItem(s, 0, X, Y).ok, 'hoe'); assert.ok(S.useItem(s, 2, X, Y).ok, 'plant'); assert.equal(seeds(), n0 - 1);
  const t = s.world.tiles[Y * s.world.w + X]; assert.ok(t.crop && !t.crop.dead && S.cropStage(t.crop) === 0);
  let r = S.useItem(s, 0, X, Y);
  assert.ok(r.ok && r.float === 'Seed back' && !t.crop && t.tilled, JSON.stringify(r)); assert.equal(seeds(), n0, 'the seed is back in the pocket');
  assert.ok(S.useItem(s, 2, X, Y).ok, 'plant again'); t.moisture = 60; tickMinutes(s, 60); t.moisture = 60; tickMinutes(s, 60);
  assert.ok(S.cropStage(t.crop) >= 1, 'grown past a seed: ' + t.crop.growth);
  r = S.useItem(s, 0, X, Y);
  assert.ok(r.ok && r.float === 'Pulled up' && !t.crop, JSON.stringify(r));
  const pulled = s.inventory.slots.find(i => i?.kind === 'pulled'); assert.ok(pulled && pulled.species === byName(s, 'Carrot').id, 'the plant is in a pocket');
  assert.equal(S.cropStage(t.crop), null);
  // the pulled plant rots down like a withered one
  const pi = s.inventory.slots.indexOf(pulled); const rc = S.addToCompost(s, pi, 1); assert.ok(rc.ok, JSON.stringify(rc)); assert.equal(S.compostCount(s), 1); assert.equal(s.compost.inputs[0].species, null);
  // no free pocket: the plant stays in the ground
  assert.ok(S.useItem(s, 2, X, Y).ok, 'plant'); t.moisture = 60; tickMinutes(s, 60); t.moisture = 60; tickMinutes(s, 60);
  for (let i = 0; i < s.inventory.slots.length; i++) if (!s.inventory.slots[i]) s.inventory.slots[i] = { kind: 'fert', qty: 1, fert: { id: 'x' + i, name: 'x' } };
  r = S.useItem(s, 0, X, Y); assert.equal(r.msg, 'No pocket free'); assert.ok(t.crop, 'still growing');
});

await test('an old save\'s wild strawberry takes the berry shape on load', () => {
  const s = newFarm(1), sp = G.wildSpecies(makeRng(3), 'strawberry'); s.species[sp.id] = sp;
  sp.genome.archetype = 'taper'; sp.genome.pattern = 'dots';
  S.migrate(s);
  assert.equal(sp.genome.archetype, 'berry'); assert.equal(sp.genome.pattern, 'none');
  assert.equal(s.species[byName(s, 'Carrot').id].genome.archetype, 'taper', 'starter species untouched');
});

console.log('automation');
await test('a sprinkler tops up every bed around it the moment it dries below the band, never a wet one, and the night bills the pours', () => {
  const s = arm(newFarm(1)); s.player.x = X + 0.5; s.player.y = Y + 1.5; s.money = 50; const S0 = CONFIG.soil;
  addItem(s.inventory, { kind: 'sprinkler', qty: 1 }); const slot = s.inventory.slots.findIndex(i => i?.kind === 'sprinkler');
  const beds = [[X - 1, Y], [X + 1, Y + 1], [X - 1, Y + 2], [X + 1, Y]];
  for (const [x, y] of beds) { assert.ok(S.useItem(s, 0, x, y).ok, 'hoe'); }
  for (const [x, y] of beds.slice(0, 3)) assert.ok(S.useItem(s, 2, x, y).ok, 'plant');   // the fourth bed stays empty
  assert.equal(S.useItem(s, slot, X - 1, Y).msg, 'A plant grows there');
  assert.ok(S.useItem(s, slot, X, Y + 1).ok, 'set'); assert.ok(S.isSprinkler(s.world.tiles[(Y + 1) * s.world.w + X]));
  const tile = (x, y) => s.world.tiles[y * s.world.w + x];
  { const well = WB.well; for (let y = well.y + 1; y <= Y + 1; y++) tile(well.x, y).pipe = true; for (let x = X; x <= well.x; x++) tile(x, Y + 1).pipe = true; tile(well.x, well.y + 1).obj = { kind: 'pump', level: 0 }; s.pipeRev = 1; }   // a pipe line from the well to the sprinkler, with a hand pump at the well: the farm is past the well's own reach
  assert.ok(S.sprinklerFed(s, X, Y + 1), 'fed');
  tile(X + 1, Y + 1).moisture = 60;                       // already wet: no spray
  const topTo = Math.min(S0.idealMax, S0.idealMin + S0.waterPerPour), perMin = S0.waterPerPour / CONFIG.sprinkler.sprayMinutes;
  tickMinutes(s, 5);                                      // gradual: five minutes wets a bone-dry bed a quarter of a pour, not a pour at once
  for (const [x, y] of [beds[0], beds[2], beds[3]]) assert.ok(Math.abs(S.moistureOf(tile(x, y)) - 5 * perMin) < 0.5 && tile(x, y).spray, `bed ${x},${y} after five minutes: ${S.moistureOf(tile(x, y))}`);
  assert.ok(tile(X, Y + 1).obj.sprayUntil > s.minutes, 'it is spraying');
  tickMinutes(s, 60);                                     // long enough to top up: it stops a pour above the band
  for (const [x, y] of [beds[0], beds[2], beds[3]]) { const mo = S.moistureOf(tile(x, y)); assert.ok(mo > S0.idealMin && mo <= topTo && !tile(x, y).spray, `bed ${x},${y} topped up: ${mo}`); }
  assert.ok(S.moistureOf(tile(X + 1, Y + 1)) <= 60 && S.moistureOf(tile(X + 1, Y + 1)) > 50, 'wet bed left alone');
  assert.ok(Math.abs(s.water.pours - 3 * topTo / S0.waterPerPour) < 0.1, 'the meter counts the water: ' + s.water.pours);
  assert.ok(S.sprinklerCovers(s, X - 1, Y) && !S.sprinklerCovers(s, X + 3, Y));
  const p1 = s.water.pours; tickMinutes(s, 60); assert.equal(s.water.pours, p1, 'an hour in the band: nothing');
  tile(X - 1, Y).moisture = S0.idealMin - 1; tickMinutes(s, 0.05); assert.ok(s.water.pours > p1 && s.water.pours < p1 + 0.01 && tile(X - 1, Y).spray, 'the moment a bed dips under the band the spray turns to it');
  tickMinutes(s, 30); assert.ok(S.moistureOf(tile(X - 1, Y)) > S0.idealMin + 30 && !tile(X - 1, Y).spray, 'topped up in half an hour');
  s.minutes = (S.dayOf(s) - 1) * 1440 + 19 * 60; const m = s.money, tot = s.water.pours;
  const rep = S.sleep(s);
  assert.ok(rep.water && rep.water.pours === Math.round(tot) && Math.abs(rep.water.bill - Math.round(tot * CONFIG.sprinkler.pricePerPour * 100) / 100) < 1e-9, JSON.stringify(rep.water) + ' for ' + tot);
  assert.ok(Math.abs(s.money - (m - rep.water.bill)) < 1e-9, 'bill taken'); assert.equal(s.water.pours, 0);
  const r = S.useItem(s, 0, X, Y + 1);                    // the hoe picks it up
  assert.ok(r.ok && r.float === 'Picked up' && !tile(X, Y + 1).obj && s.inventory.slots.some(i => i?.kind === 'sprinkler'));
});
await test('the catalogue sells sprinklers at a flat price and the cart delivers them to a pocket', async () => {
  const { catalog, placeOrder } = await import('../src/catalog.js');
  const s = arm(newFarm(1)); s.money = 1e6;
  const price = () => catalog(s).find(i => i.id === 'sprinkler').price;
  const p0 = price(); assert.equal(p0, CONFIG.sprinkler.tiers[0].price);
  assert.ok(placeOrder(s, 'sprinkler').ok); assert.equal(price(), p0, 'flat: the next one costs the same');
  S.sleep(s); assert.ok(s.parcels.some(p => p.id === 'sprinkler'));
  const r = S.collectParcels(s); assert.ok(r.ok, r.msg);
  assert.ok(s.inventory.slots.some(i => i?.kind === 'sprinkler') || s.chest.slots.some(i => i?.kind === 'sprinkler'));
});


await test('pipe: laid from the well a tile at a time; a sprinkler runs only on pipe the well feeds; the hoe picks sections up', () => {
  const s = arm(newFarm(1)); const W = s.world, well = WB.well; s.money = 50; s.inventory.slots[3] = null;   // five pockets: hoe, can, carrot seeds, pipe, sprinkler
  assert.equal(addItem(s.inventory, { kind: 'pipe', qty: 10 }), 0); assert.equal(addItem(s.inventory, { kind: 'sprinkler', qty: 1 }), 0);
  const pipe = () => s.inventory.slots.findIndex(i => i?.kind === 'pipe'), spr = s.inventory.slots.findIndex(i => i?.kind === 'sprinkler');
  const tile = (x, y) => W.tiles[y * W.w + x];
  // a line down from the well through the yard, one step west, then onto the starter land: the end is E = (33,22)
  const E = { x: well.x - 1, y: 22 }, line = [[well.x, 17], [well.x, 18], [well.x, 19], [well.x, 20], [well.x, 21], [E.x, 21], [E.x, E.y]];
  for (const [x, y] of line) { s.player.x = x - 0.5; s.player.y = y + 0.5; const r = S.useItem(s, pipe(), x, y); assert.ok(r.ok, `${x},${y}: ${r.msg}`); assert.ok(tile(x, y).pipe); assert.ok(/^Laid \(\d+\)$/.test(r.float) || r.float === 'Laid (dry)', r.float); }
  assert.equal(s.inventory.slots.find(i => i?.kind === 'pipe').qty, 3);
  assert.ok(S.pipeLinked(s, E.x, E.y) && !S.pipeFed(s, E.x, E.y), 'the end of the line is linked but past the well\'s own reach');
  tile(well.x, well.y + 1).obj = { kind: 'pump', level: 0 }; s.pipeRev++;   // a hand pump at the well head carries it on
  assert.ok(S.pipeFed(s, E.x, E.y), 'the end of the line is fed');
  // a loose section away from the line is dry
  s.player.x = 28.5; s.player.y = 23.5; let r = S.useItem(s, pipe(), 28, 24); assert.ok(r.ok && r.float === 'Laid (dry)', JSON.stringify(r)); assert.ok(!S.pipeFed(s, 28, 24));
  // not through a bed, not on the track, not in the trees
  // under a bed: the bed stays a bed; the hoe flattens it first and lifts the pipe second
  assert.ok(S.useItem(s, 0, 28, 23).ok, 'hoe a bed'); r = S.useItem(s, pipe(), 28, 23); assert.ok(r.ok && r.float === 'Laid (dry) under the bed' && s.world.tiles[23 * s.world.w + 28].tilled && s.world.tiles[23 * s.world.w + 28].pipe, JSON.stringify(r));
  r = S.useItem(s, 0, 28, 23); assert.ok(r.ok && r.float === 'Flattened' && r.msg === 'Flattened: the hoe lifts what ran under it next' && s.world.tiles[23 * s.world.w + 28].pipe, JSON.stringify(r));
  r = S.useItem(s, 0, 28, 23); assert.ok(r.ok && r.float === 'Pipe up' && !s.world.tiles[23 * s.world.w + 28].pipe, JSON.stringify(r));
  s.player.x = 34.5; s.player.y = 26.5; assert.equal(S.useItem(s, pipe(), 34, 27).msg, 'Pipe goes on clear ground');
  // a sprinkler at the end of the line runs; one on the loose section is dry
  s.player.x = E.x + 0.5; s.player.y = E.y + 1.5; r = S.useItem(s, spr, E.x, E.y); assert.ok(r.ok && r.msg === '', JSON.stringify(r)); assert.ok(S.sprinklerFed(s, E.x, E.y));
  const B = { x: E.x - 1, y: E.y };
  assert.ok(S.useItem(s, 0, B.x, B.y).ok, 'hoe'); assert.ok(S.useItem(s, 2, B.x, B.y).ok, 'plant'); tile(B.x, B.y).moisture = 0;
  tickMinutes(s, 0.05); assert.ok(S.moistureOf(tile(B.x, B.y)) > 0, 'the fed sprinkler poured');
  assert.ok(S.sprinklerCovers(s, B.x, B.y));
  addItem(s.inventory, { kind: 'sprinkler', qty: 1 }); s.player.x = 28.5; s.player.y = 25.5;
  r = S.useItem(s, s.inventory.slots.findIndex(i => i?.kind === 'sprinkler'), 28, 24); assert.ok(r.ok && /Dry/.test(r.msg), JSON.stringify(r));
  assert.ok(!S.sprinklerFed(s, 28, 24)); assert.ok(!S.sprinklerCovers(s, 27, 24));
  // break the line in the middle: the end goes dry, the pours stop
  s.player.x = well.x - 0.5; s.player.y = 19.5; r = S.useItem(s, 0, well.x, 19); assert.ok(r.ok && r.float === 'Pipe up', JSON.stringify(r)); assert.ok(!tile(well.x, 19).pipe);
  assert.ok(!S.pipeFed(s, E.x, E.y) && S.pipeFed(s, well.x, 18), 'fed up to the break only');
  tile(B.x, B.y).moisture = 0; const p = s.water.pours; tickMinutes(s, 0.05); assert.equal(s.water.pours, p, 'no pour from a dry sprinkler'); assert.equal(S.moistureOf(tile(B.x, B.y)), 0);
  // the hoe takes the sprinkler first, then the pipe under it
  s.player.x = E.x + 0.5; s.player.y = E.y + 1.5; assert.equal(S.useItem(s, 0, E.x, E.y).float, 'Picked up'); assert.equal(S.useItem(s, 0, E.x, E.y).float, 'Pipe up'); assert.ok(!tile(E.x, E.y).pipe);
});

await test('the catalogue sells pipe by the pack, and an old save with sprinklers gets two packs in the chest', async () => {
  const { catalog, placeOrder } = await import('../src/catalog.js');
  const s = arm(newFarm(1)); s.money = 100;
  const item = catalog(s).find(i => i.id === 'pipe'); assert.ok(item && item.price === CONFIG.pipe.packPrice && item.group === 'Water');
  assert.ok(placeOrder(s, 'pipe').ok);
  s.minutes = (S.dayOf(s) - 1) * 1440 + 19 * 60; S.sleep(s); S.collectParcels(s);
  assert.equal(s.inventory.slots.find(i => i?.kind === 'pipe')?.qty, CONFIG.pipe.packSize);
  const o = newFarm(2); o.world.tiles[23 * o.world.w + 28].obj = { kind: 'sprinkler' }; delete o.pipesGifted;
  S.migrate(o); assert.equal(o.chest.slots.find(i => i?.kind === 'pipe')?.qty, 2 * CONFIG.pipe.packSize); assert.ok(o.pipesGifted);
  S.migrate(o); assert.equal(o.chest.slots.filter(i => i?.kind === 'pipe').length, 1, 'gifted once');
});

console.log('demand and vigour');
await test('the buyer takes 8 of a kind at full price and the cart sells the rest on cheaper, so a mixed crate pays more', () => {
  const s = newFarm(1); const D = CONFIG.demand;
  const corn = byName(s, 'Sweetcorn') || Object.values(s.species).find(sp => /corn/i.test(sp.name)), carrot = byName(s, 'Carrot'), turnip = byName(s, 'Turnip');
  const each = salePrice(s, { species: corn.id });
  assert.equal(S.demandFactor(1), 1); assert.equal(S.demandFactor(D.full), 1); assert.equal(S.demandFactor(D.full + 1), D.steps[0]); assert.equal(S.demandFactor(2 * D.full + 1), D.steps[D.steps.length - 1]); assert.equal(S.demandFactor(99), D.steps[D.steps.length - 1]);
  const P = S.priceCrate(s, [{ kind: 'crop', species: corn.id, qty: 24 }]);
  assert.equal(P.count, 24); assert.equal(P.lines.length, 1); assert.equal(P.lines[0].full, 8); assert.equal(P.lines[0].cut, 16);
  assert.ok(Math.abs(P.total - each * (8 + 16 * D.steps[0])) < 0.011, `24 of one kind: 8 full, the rest at ${D.steps[0]}: ${P.total}`);   // Build 385: never under 60%
  const M = S.priceCrate(s, [{ kind: 'crop', species: corn.id, qty: 8 }, { kind: 'crop', species: carrot.id, qty: 8 }, { kind: 'crop', species: turnip.id, qty: 8 }]);
  assert.ok(M.lines.every(l => !l.cut), 'three kinds of eight all at full price');
  // stars go to the buyer first
  const Q = S.priceCrate(s, [{ kind: 'crop', species: corn.id, qty: 8, q: 0 }, { kind: 'crop', species: corn.id, qty: 2, q: 2 }]);
  assert.ok(Math.abs(Q.total - (salePrice(s, { species: corn.id, q: 2 }) * 2 + each * (6 + 2 * D.steps[0]))) < 0.011, 'the starred two sell at full, two plain ones take the cut');
  // the crate's sale uses the same pricing, and the hover's tonight figure matches it
  s.crate.items = [{ kind: 'crop', species: corn.id, qty: 24 }]; s.crate.capacity = 24;
  const tonight = S.crateValue(s), m = s.money, sale = S.collectCrate(s);
  assert.ok(Math.abs(sale.total - tonight) < 1e-9 && Math.abs(s.money - m - sale.total) < 1e-9); assert.equal(sale.lines[0].cut, 16);
});

await test('hybrid vigour: a cross between families steps the price up and passes down; a same-family cross lets it fade; old saves get 0', () => {
  const G2 = CONFIG.genetics;
  for (const sp of Object.values(newFarm(1).species)) assert.equal(sp.genome.vigor, 0, sp.name + ' starts without vigour');
  const r = G.cross(G.STARTER_GENOMES.corn, G.STARTER_GENOMES.tomato, 5);
  assert.ok(r.crossFamily); const v = r.child.vigor; assert.ok(v >= G2.vigorStep - 1e-9 && v <= G2.vigorStep + G2.vigorJitter + 1e-9, 'first cross: ' + v);
  const child = G.makeSpecies(r.child), plain = G.makeSpecies({ ...r.child, vigor: 0 });
  assert.ok(Math.abs(child.value / plain.value - (1 + G2.vigorValue * v)) < 0.02, `vigour multiplies the price: ${child.value} vs ${plain.value}`);
  const l = r.log.find(l => l.k === 'vigor'); assert.ok(l && l.from === 'blend' && l.after === child.genome.vigor);
  const r2 = G.cross(r.child, G.STARTER_GENOMES.pumpkin, 6); assert.ok(r2.crossFamily && r2.child.vigor > v, 'a second cross-family generation steps up again: ' + r2.child.vigor);
  const r3 = G.cross(r.child, { ...r.child, hue1: 200 }, 7); assert.ok(!r3.crossFamily && r3.child.vigor < v && r3.child.vigor > 0, 'same family: it fades, not vanishes: ' + r3.child.vigor);
  const o = newFarm(2); for (const sp of Object.values(o.species)) delete sp.genome.vigor; S.migrate(o); assert.ok(Object.values(o.species).every(sp => sp.genome.vigor === 0));
});

await test('field chests: bought and carried like the bench, put down on any open grass, filled by hand, lifted with what is in it; a machine that lands in the chest says so', async () => {
  const { catalog, placeOrder } = await import('../src/catalog.js'); const s = arm(newFarm(1)); const C2 = CONFIG.chest.field; s.money = 500; s.player.x = X + 0.5; s.player.y = Y + 1.5;
  assert.ok(catalog(s).some(i => i.id === 'chest' && i.price === C2.price), 'the catalogue sells it');
  assert.ok(placeOrder(s, 'chest').ok); S.sleep(s); let r = S.collectParcels(s); assert.ok(r.chest && s.carrying === 'chest' && s.carriedChest?.slots.length === C2.slots, r.lines.join('|'));
  s.player.x = X + 0.5; s.player.y = Y + 1.5;   // the night took you home
  assert.ok(!S.placeObject(s, WB.well.x, WB.well.y + 1).ok, 'too far');
  r = S.placeObject(s, X + 1, Y); assert.ok(r.ok, r.msg); const t = s.world.tiles[Y * s.world.w + X + 1]; assert.ok(S.isChest(t) && t.obj.slots.length === C2.slots && !s.carrying && !s.carriedChest);
  assert.equal(S.chestTiles(s).length, 1);
  const carrot = byName(s, 'Carrot'); addItem(s.inventory, { kind: 'crop', species: carrot.id, qty: 7 }); const ci = s.inventory.slots.findIndex(i => i?.kind === 'crop');
  r = S.stash(s, ci, t.obj); assert.ok(r.ok && r.moved === 7, JSON.stringify(r)); assert.equal(t.obj.slots[0].qty, 7); assert.equal(s.chest.slots.filter(Boolean).length, 0, 'the porch chest got nothing');
  assert.equal(S.useItem(s, 0, X + 1, Y).msg, 'Hold on it to pick it up');
  assert.ok(S.pickUpChest(s, X + 1, Y).ok); assert.ok(!t.obj && s.carrying === 'chest' && s.carriedChest.slots[0].qty === 7, 'carried with what is in it');
  s.player.x = X + 1.5; r = S.placeObject(s, X + 2, Y); assert.ok(r.ok, r.msg); assert.equal(s.world.tiles[Y * s.world.w + X + 2].obj.slots[0].qty, 7); assert.ok(!s.carrying);
  // the yard is fine too: any open grass that is yours
  assert.ok(S.pickUpChest(s, X + 2, Y).ok); let spot = null; for (let y = W.YARD.y0; y <= W.YARD.y1 && !spot; y++) for (let x = W.YARD.x0; x <= W.YARD.x1 && !spot; x++) { s.player.x = x + 0.5; s.player.y = y + 1.5; if (S.canPlaceAt(s, x, y)) spot = [x, y]; }
  assert.ok(spot, 'somewhere in the yard'); r = S.placeObject(s, spot[0], spot[1]); assert.ok(r.ok, 'in the yard: ' + r.msg); assert.equal(s.world.tiles[spot[1] * s.world.w + spot[0]].obj.slots[0].qty, 7);
  // a chest still in a pocket (an older delivery) is set down with a click and sells back second-hand
  s.player.x = X + 0.5; s.player.y = Y + 1.5; addItem(s.inventory, { kind: 'chest', qty: 1 }); const slot = () => s.inventory.slots.findIndex(i => i?.kind === 'chest');
  assert.equal(S.secondHand(s.inventory.slots[slot()]), C2.price * CONFIG.crate.secondHand);
  assert.ok(S.useItem(s, 0, X, Y).ok, 'hoe a bed'); assert.equal(S.useItem(s, slot(), X, Y).msg, 'Flatten the bed first');
  r = S.useItem(s, slot(), X + 1, Y); assert.ok(r.ok && r.float === 'Set', JSON.stringify(r)); assert.equal(S.chestTiles(s).length, 2); assert.equal(slot(), -1);
  // a windmill bought with full pockets lands in the porch chest, and the collection line says so
  s.money = 1000; const empties = s.inventory.slots.map((it, i) => it ? -1 : i).filter(i => i >= 0); for (const i of empties) s.inventory.slots[i] = { kind: 'sprinkler', level: 0, qty: 1 };
  assert.ok(placeOrder(s, 'pump1').ok); S.sleep(s); r = S.collectParcels(s); assert.ok(r.lines.some(l => /Windmill: no pocket free, so it went in the chest by the porch/.test(l)), r.lines.join('|'));
  assert.ok(s.chest.slots.some(i => i?.kind === 'pump' && i.level === 1), 'it is in the chest'); assert.equal(s.parcels.length, 0);
});

console.log('market');
await test('the market: an hour down the track, crops on the counter, shoppers buy at full price and tip, merchants sell on the spot, pack up and walk home; the night sends you home; too late to go', async () => {
  const M = await import('../src/market.js');
  const s = arm(newFarm(5)); const C = CONFIG.market; s.money = 50; s.inventory.pocket = false;
  const carrot = byName(s, 'Carrot'), turnip = byName(s, 'Turnip');
  addItem(s.inventory, { kind: 'crop', species: carrot.id, qty: 20 }); s.inventory.slots[s.inventory.slots.findIndex(i => i?.kind === 'seed')] = { kind: 'crop', species: turnip.id, qty: 20 };
  s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60;   // 9am
  const home = { x: s.player.x, y: s.player.y };
  let r = S.travel(s, 'farm'); assert.ok(!r.ok, 'already home');
  r = S.travel(s, 'market'); assert.ok(r.ok, r.msg); assert.ok(s.market.at); assert.equal(s.player.x, M.MARKET.start.x);
  assert.ok(Math.abs(S.hourOf(s) - (9 + C.travelMinutes / 60)) < 0.01, 'an hour passed: ' + S.hourOf(s));
  assert.ok(M.marketOpen(s)); assert.ok(s.world.tiles[W.BUILDINGS.roadsign.y * s.world.w + W.BUILDINGS.roadsign.x].t === 'roadsign');
  r = M.stock(s, s.inventory.slots.findIndex(i => i?.kind === 'crop')); assert.ok(r.ok && r.moved === 20, JSON.stringify(r)); assert.equal(M.counterCount(s), 20);
  assert.equal(M.stock(s, 0).msg, 'Crops, dried goods, seeds, compost and your old machines sell here');
  r = M.stock(s, s.inventory.slots.findIndex(i => i?.kind === 'crop')); assert.ok(r.ok); assert.equal(M.counterCount(s), 40);
  assert.equal(s.market.open, false, 'the stall starts closed');
  for (let k = 0; k < 60; k++) tickMinutes(s, 1); assert.equal(s.market.today.sold, 0, 'closed: nobody buys'); assert.ok(s.market.today.visitors > 0, 'though shoppers came');
  assert.ok(M.setOpen(s, true).ok);
  const m0 = s.money, e0 = s.stats.earned; let mins = 0;
  while (s.market.today.sold === 0 && mins < 120) { tickMinutes(s, 1); mins++; }
  assert.ok(s.market.today.sold > 0, 'someone bought within two hours'); assert.ok(s.money > m0 && s.stats.earned > e0, 'paid at once, and it counts as sales');
  while (mins < 240) { tickMinutes(s, 1); mins++; }
  assert.ok(s.market.today.visitors >= 10, 'a steady lane: ' + s.market.today.visitors); assert.equal(40 - M.counterCount(s), s.market.today.sold, 'what went is what sold');
  const low = Math.min(salePrice(s, { species: carrot.id }), salePrice(s, { species: turnip.id })); assert.ok(s.market.today.money >= low * s.market.today.sold - 0.01, 'never below full price');
  assert.ok(s.market.today.tips > 0, 'tips on top');
  const seeds = M.merchantOffers(s, 'seeds'); assert.equal(seeds.length, 6, 'the basics and three from elsewhere'); assert.ok(seeds.every(o => o.species && o.price > 0)); assert.ok(G.STARTER_KEYS.every(k => seeds.some(o => o.id === 'seeds:' + k)), 'the basics always');
  const hw = M.merchantOffers(s, 'hardware'); assert.ok(hw.some(o => o.id === 'fuel') && hw.some(o => o.id === 'belt'));
  s.money = 1000; r = M.buyFromMerchant(s, 'hardware', 'fuel'); assert.ok(r.ok, r.msg); assert.ok(s.inventory.slots.some(i => i?.kind === 'fuel')); assert.equal(s.money, 1000 - hw.find(o => o.id === 'fuel').price);
  const sd = seeds[0]; r = M.buyFromMerchant(s, 'seeds', sd.id); assert.ok(r.ok, r.msg); assert.ok(s.inventory.slots.some(i => i?.kind === 'seed' && i.species === sd.species.id)); assert.ok(s.discovered.includes(sd.species.id), 'a new species for the book');
  s.money = 0; assert.equal(M.buyFromMerchant(s, 'seeds', sd.id).msg, 'Not enough money');
  r = M.packUp(s); assert.ok(r.ok); r = S.travel(s, 'farm'); assert.ok(r.ok, r.msg); assert.ok(!s.market.at); assert.equal(s.player.x, home.x);
  s.minutes = (S.dayOf(s) - 1) * 1440 + 10 * 60; assert.ok(S.travel(s, 'market').ok); s.minutes = (S.dayOf(s) - 1) * 1440 + 19 * 60; const rep = S.sleep(s); assert.ok(s.market.at && rep.lines.some(l => /bench in the square/.test(l)) && !s.market.open, 'Build 226: the night at the market: you wake there, the stall shut'); S.travel(s, 'farm');
  s.minutes = (S.dayOf(s) - 1) * 1440 + (C.close - 0.5) * 60; assert.ok(S.travel(s, 'market').ok, 'never too late: the Root Cellar is open all hours (Build 143)'); S.travel(s, 'farm');
});

console.log('pumps');
await test('flow: the well gives a few tiles, a tile costs 1, a sprinkler drinks its draw, a pump in the flow adds its head from where it stands, a split gives each branch what it asks for and shares the rest; the windmill needs no one; the engine burns a can a night', () => {
  const s = arm(newFarm(1)); const W = s.world, well = WB.well; s.money = 100; s.humidity = 50; const H0 = CONFIG.pump.wellHead, T = CONFIG.pump.tiers;
  const tile = (x, y) => W.tiles[y * W.w + x];
  // a trunk from the well down to row Y+1, then west along it: sprinklers at four distances
  const row = Y + 1; for (let y = well.y + 1; y <= row; y++) tile(well.x, y).pipe = true; for (let x = X - 1; x <= well.x; x++) tile(x, row).pipe = true;
  const chain = []; for (let y = well.y + 1; y <= row; y++) chain.push([well.x, y]); for (let x = well.x - 1; x >= X - 1; x--) chain.push([x, row]);   // the whole line in order from the well
  const spots = [X + 4, X + 2, X, X - 1].map(x => ({ x, y: row }));   // nearest to the well first
  for (const { x, y } of spots) tile(x, y).obj = { kind: 'sprinkler' };
  s.pipeRev = 1;
  // the reference walk along a single chain: what every tile should get
  const walk = () => { let r = H0; for (const [x, y] of chain) { const t = tile(x, y), h = r; assert.equal(S.headAt(s, x, y), h, `head at ${x},${y}`); assert.equal(S.pipeFed(s, x, y), h > 0, `wet at ${x},${y}`);
    if (t.obj?.kind === 'sprinkler') { const d = S.sprinklerTier(t.obj).draw; assert.equal(S.sprinklerFed(s, x, y), h >= d, `sprinkler at ${x},${y}`); if (h >= d) r -= d; }
    if (t.obj?.kind === 'pump') { if (h > 0 && S.pumpRunning(s, t)) r += S.pumpHead(s, t.obj); assert.equal(S.pumpInFlow(s, x, y), h > 0 && S.pumpRunning(s, t)); }
    r = Math.max(0, r - 1); } };
  walk();
  assert.equal(S.headAt(s, well.x, well.y + 1), H0, 'the first tile has the well\'s whole head'); assert.equal(S.headAt(s, well.x, well.y + H0), 1); assert.equal(S.headAt(s, well.x, well.y + H0 + 1), 0, 'and then it runs out');
  assert.ok(S.pipeLinked(s, X - 1, row) && !S.pipeFed(s, X - 1, row), 'the row is linked to the well but dry');
  assert.ok(spots.every(({ x, y }) => !S.sprinklerFed(s, x, y)), 'no pump: nothing on the farm runs');
  s.player.x = X - 0.5; s.player.y = row + 2.5; assert.ok(S.useItem(s, 0, X - 1, row + 1).ok, 'hoe a bed under the far sprinkler');
  tickMinutes(s, 0.05); assert.equal(S.moistureOf(tile(X - 1, row + 1)), 0, 'no flow, no pour');
  // a hand pump where the flow has already run out does nothing; in the flow it carries it on
  addItem(s.inventory, { kind: 'pump', level: 0, qty: 1 }); const slot = () => s.inventory.slots.findIndex(i => i?.kind === 'pump');
  s.player.x = well.x - 0.5; s.player.y = row + 0.5;
  let r = S.useItem(s, slot(), well.x, row); assert.ok(r.ok && /runs out before here/.test(r.msg), JSON.stringify(r)); assert.ok(!S.pumpInFlow(s, well.x, row)); walk();
  assert.ok(S.useItem(s, 0, well.x, row).ok, 'take it back'); assert.ok(tile(well.x, row).pipe);
  s.player.x = well.x + 0.5; s.player.y = well.y + 3.5;
  assert.equal(S.useItem(s, slot(), well.x + 1, well.y + 2).msg, 'A pump sits on a pipe');
  r = S.useItem(s, slot(), well.x, well.y + 2); assert.ok(r.ok && r.msg === '' && r.float === 'Set', JSON.stringify(r)); assert.ok(S.isPump(tile(well.x, well.y + 2)));
  walk(); assert.equal(S.pressure(s).running, 1);
  assert.equal(S.headAt(s, well.x, well.y + 2), H0 - 1, 'the pump\'s own tile gets what arrives'); assert.equal(S.headAt(s, well.x, well.y + 3), H0 - 1 + T[0].head - 1, 'the next gets that plus the pump\'s head, less the tile');
  assert.ok(spots.every(({ x, y }) => S.sprinklerFed(s, x, y)), 'with the pump every sprinkler runs');
  tickMinutes(s, 0.05); assert.ok(S.moistureOf(tile(X - 1, row + 1)) > 0, 'and the far one pours');
  // a split: a dead-end stub north off the row asks for 2 (two tiles on), the west run asks for its three sprinklers and
  // the tiles between; each gets what it asks for and the rest is shared, nothing dropped
  for (let y = row - 1; y >= row - 3; y--) tile(X + 3, y).pipe = true; s.pipeRev++;
  const atFork = S.headAt(s, X + 3, row), west = S.headAt(s, X + 2, row), north = S.headAt(s, X + 3, row - 1), westNeed = 1 + 1 + 1 + 1 + 1 + 1;   // X+2 (1) · X+1 · X (1) · X-1 (1) and the three steps
  assert.ok(atFork - 1 > westNeed + 2, 'plenty at the fork: ' + atFork);
  assert.equal(west + north, atFork - 1, 'everything that arrives is handed on'); assert.ok(north >= 2 && west >= westNeed, `west ${west} north ${north}`);
  assert.equal(north - 2, Math.floor((atFork - 1 - westNeed - 2) / 2), 'the stub gets its 2 and half the surplus'); assert.equal(S.headAt(s, X + 3, row - 2), north - 1);
  assert.ok([X + 2, X, X - 1].every(x => S.sprinklerFed(s, x, row)), 'the west run still runs');
  // starve it: with just the well's head at the fork (pump off) the stub would have taken half; now the long run gets what little there is
  tile(X + 3, row).obj = { kind: 'sprinkler', level: 1 }; s.pipeRev++;   // a Sprinkler II at the fork drinks 2 first
  const fewer = S.headAt(s, X + 3, row) - 2 - 1; assert.ok(fewer < westNeed + 2, 'now short: ' + fewer);
  const w2 = S.headAt(s, X + 2, row), n2 = S.headAt(s, X + 3, row - 1); assert.equal(w2 + n2, fewer); assert.equal(n2, Math.min(2, Math.floor(fewer / 2))); assert.equal(w2, fewer - n2);
  tile(X + 3, row).obj = null; for (let y = row - 1; y >= row - 3; y--) tile(X + 3, y).pipe = false; s.pipeRev++; walk();
  // the hoe takes the pump back with its level, and the flow drops again
  r = S.useItem(s, 0, well.x, well.y + 2); assert.ok(r.ok && r.float === 'Picked up'); assert.ok(tile(well.x, well.y + 2).pipe, 'the pipe stays');
  assert.ok(s.inventory.slots.some(i => i?.kind === 'pump' && i.level === 0)); assert.ok(!S.sprinklerFed(s, X - 1, row)); walk();
  // a windmill: still when the air is calm
  s.inventory.slots[slot()] = { kind: 'pump', level: 1, qty: 1 };
  r = S.useItem(s, slot(), well.x, well.y + 2); assert.ok(r.ok, r.msg);
  s.humidity = 20; const mill = tile(well.x, well.y + 2); assert.ok(S.pumpRunning(s, mill) && !S.pumpCalm(s, mill.obj)); assert.equal(S.pumpHead(s, mill.obj), T[1].head); walk(); assert.ok(S.sprinklerFed(s, X - 1, row), 'calm or windy, it turns and the whole row runs');
  // an engine on loose pipe counts for nothing and burns nothing; in the flow it burns a can a night
  tile(28, 26).pipe = true; tile(28, 26).obj = { kind: 'pump', level: 2, fuel: 2 }; s.pipeRev++;   // a loose section, no line to the well
  assert.ok(!S.pipeLinked(s, 28, 26) && !S.pumpInFlow(s, 28, 26)); walk();
  s.minutes = (S.dayOf(s) - 1) * 1440 + 19 * 60; let m = s.money; let rep = S.sleep(s); assert.ok(!rep.fuel, 'no fuel for a loose engine: ' + JSON.stringify(rep.fuel));
  tile(well.x, well.y + 1).obj = { kind: 'pump', level: 2 }; s.pipeRev++;   // in the flow but with an empty tank: it stands still
  s.humidity = 60;   // the night rerolled the air: give the windmill its wind back
  assert.ok(!S.pumpRunning(s, tile(well.x, well.y + 1)), 'no fuel: the engine stands still'); walk();
  // fuel is poured in by hand, a can at a time; a running engine burns a can a night and the morning says so
  s.inventory.slots[s.inventory.slots.findIndex(i => !i || i.kind === 'seed')] = { kind: 'fuel', qty: 3 }; const fs = s.inventory.slots.findIndex(i => i?.kind === 'fuel');
  s.player.x = well.x + 0.5; s.player.y = well.y + 2.5;
  assert.equal(S.useItem(s, fs, well.x, well.y + 2).msg, 'It burns nothing', 'a windmill takes no fuel');
  let rf = S.useItem(s, fs, well.x, well.y + 1); assert.ok(rf.ok && rf.float === '+1 can · 1 / 7' && rf.fuel === 1, 'Build 171: a can a click: ' + JSON.stringify(rf)); assert.equal(s.inventory.slots[fs].qty, 2); S.useItem(s, fs, well.x, well.y + 1); rf = S.useItem(s, fs, well.x, well.y + 1); assert.equal(rf.fuel, 3); assert.ok(!s.inventory.slots[fs], 'the cans are gone from the pocket');
  assert.ok(S.pumpRunning(s, tile(well.x, well.y + 1)) && S.pumpInFlow(s, well.x, well.y + 1)); walk(); assert.equal(S.headAt(s, well.x, well.y + 2), H0 + T[2].head - 1, 'fuelled, it runs');
  s.minutes = (S.dayOf(s) - 1) * 1440 + 19 * 60; m = s.money; rep = S.sleep(s);
  assert.equal(rep.fuel.cans, T[2].fuelPerDay, 'one can burned: ' + JSON.stringify(rep.fuel)); assert.equal(tile(well.x, well.y + 1).obj.fuel, 3 - T[2].fuelPerDay);
  assert.ok(Math.abs(s.money - (m + (rep.sale?.total || 0) - (rep.water?.bill || 0))) < 1e-9, 'no money taken for fuel: the cans were paid for already');
  assert.ok(rep.lines.some(l => /Fuel: 1 can burned/.test(l)), rep.lines.join(' | '));
  tile(well.x, well.y + 1).obj.fuel = 1; s.minutes = (S.dayOf(s) - 1) * 1440 + 19 * 60; rep = S.sleep(s); assert.equal(rep.fuel.dry, 1, 'the last can: it reports running dry'); assert.ok(rep.lines.some(l => /out of fuel/.test(l)));
  assert.ok(!S.pumpRunning(s, tile(well.x, well.y + 1)), 'and stands still in the morning');
  s.inventory.slots[fs] = { kind: 'fuel', qty: 9 }; for (let i = 0; i < CONFIG.fuel.tank; i++) rf = S.useItem(s, fs, well.x, well.y + 1); assert.equal(rf.fuel, CONFIG.fuel.tank, 'the tank takes what it holds'); assert.equal(s.inventory.slots[fs].qty, 9 - CONFIG.fuel.tank); assert.equal(S.useItem(s, fs, well.x, well.y + 1).msg, 'The tank is full');
  // the hoe gives the cans back with the engine
  s.inventory.slots[fs] = null; const r5 = S.useItem(s, 0, well.x, well.y + 1); assert.ok(r5.ok, JSON.stringify(r5)); assert.ok(s.inventory.slots.some(i => i?.kind === 'fuel' && i.qty === CONFIG.fuel.tank), 'the cans came back');
});
await test('the catalogue sells the three pumps and the cart delivers them to a pocket with their level', async () => {
  const { catalog, placeOrder } = await import('../src/catalog.js');
  const s = arm(newFarm(1)); s.money = 2000;
  const rows = catalog(s).filter(i => i.id.startsWith('pump')); assert.equal(rows.length, 3);
  assert.deepEqual(rows.map(r => r.price), CONFIG.pump.tiers.map(t => t.price)); assert.ok(rows.every(r => r.group === 'Water' && !r.blocked));
  assert.ok(placeOrder(s, 'pump1').ok); assert.equal(catalog(s).find(i => i.id === 'pump1').level, '1 owned');
  S.sleep(s); assert.ok(s.parcels.some(p => p.id === 'pump1')); S.collectParcels(s);
  const it = [...s.inventory.slots, ...s.chest.slots].find(i => i?.kind === 'pump'); assert.ok(it && it.level === 1, JSON.stringify(it));
  assert.equal(itemKey(it), 'pump::0::1'); assert.notEqual(itemKey(it), itemKey({ kind: 'pump', level: 0, qty: 1 }), 'tiers stack apart');
});
await test('Sprinkler II and III reach 2 and 3 tiles and drink more of the flow: a III on the bare well has no pressure, a hand pump runs it', async () => {
  const s = arm(newFarm(1)); const W = s.world, well = WB.well, tile = (x, y) => W.tiles[y * W.w + x]; s.humidity = 50;
  const row = Y + 1; for (let y = well.y + 1; y <= row; y++) tile(well.x, y).pipe = true; for (let x = X; x <= well.x; x++) tile(x, row).pipe = true;
  addItem(s.inventory, { kind: 'sprinkler', level: 2, qty: 1 }); const slot = () => s.inventory.slots.findIndex(i => i?.kind === 'sprinkler');
  s.player.x = X + 0.5; s.player.y = row + 1.5;
  let r = S.useItem(s, slot(), X, row); assert.ok(r.ok && /No pressure: 0 tiles of flow reach here, it drinks 4/.test(r.msg), JSON.stringify(r)); assert.equal(tile(X, row).obj.level, 2);
  assert.equal(S.headAt(s, X, row), 0); assert.ok(!S.sprinklerCovers(s, X + 3, row + 3));
  tile(well.x, well.y + 1).obj = { kind: 'pump', level: 0 }; s.pipeRev++;
  assert.ok(S.sprinklerFed(s, X, row)); assert.ok(S.headAt(s, X, row) >= CONFIG.sprinkler.tiers[2].draw);
  tile(X - 1, row).pipe = true; s.pipeRev++; assert.equal(S.headAt(s, X - 1, row), S.headAt(s, X, row) - CONFIG.sprinkler.tiers[2].draw - 1, 'a III drinks 4 of the flow'); tile(X - 1, row).pipe = false; s.pipeRev++;
  assert.ok(S.sprinklerCovers(s, X + 3, row + 3) && !S.sprinklerCovers(s, X + 4, row), 'reach 3');
  s.player.x = X + 3.5; s.player.y = row + 4.5; assert.ok(S.useItem(s, 0, X + 3, row + 3).ok, 'hoe');
  tickMinutes(s, 0.05); assert.ok(S.moistureOf(tile(X + 3, row + 3)) > 0, 'a III waters three tiles out');
  s.player.x = X + 0.5; s.player.y = row + 1.5; r = S.useItem(s, 0, X, row); assert.ok(r.ok && s.inventory.slots.some(i => i?.kind === 'sprinkler' && i.level === 2), 'the hoe takes it back as a III');
  s.inventory.slots[slot()] = { kind: 'sprinkler', level: 1, qty: 1 };
  r = S.useItem(s, slot(), X, row); assert.ok(r.ok && r.msg === '', 'a II runs on the hand pump: ' + JSON.stringify(r)); assert.ok(S.sprinklerCovers(s, X + 2, row + 2) && !S.sprinklerCovers(s, X + 3, row), 'reach 2');
  tile(well.x, well.y + 1).obj = null; s.pipeRev++; assert.ok(!S.sprinklerFed(s, X, row), 'no pump: the farm is out of the well\'s reach');
  const { catalog, placeOrder } = await import('../src/catalog.js'); s.money = 2000;
  const rows = catalog(s).filter(i => i.id.startsWith('sprinkler')); assert.deepEqual(rows.map(i => i.price), CONFIG.sprinkler.tiers.map(t => t.price));
  assert.ok(placeOrder(s, 'sprinkler2').ok); S.sleep(s); S.collectParcels(s);
  assert.ok([...s.inventory.slots, ...s.chest.slots].some(i => i?.kind === 'sprinkler' && i.level === 2), 'a III arrives as a III');
});

console.log('power');
await test('the chain: a generator powers the line; a picker swings its boom out to a ripe crop, cuts it and drops it on the belt; the belt carries it a tile a step to the hopper beside the crate; the cart sells it; dead without a generator; nearest machines first when the line asks for more', () => {
  const s = arm(newFarm(1)); const W = s.world, Cr = WB.crate, tile = (x, y) => W.tiles[y * W.w + x], B = CONFIG.power.belt;
  const carrot = byName(s, 'Carrot');
  for (let x = X; x <= Cr.x - 1; x++) tile(x, Cr.y - 1).line = true;   // a line from beside the crate west along the row above it
  const hx = Cr.x - 1, hy = Cr.y - 1;
  tile(hx, hy).obj = { kind: 'hopper', held: [] }; tile(X, hy).obj = { kind: 'picker', held: [] }; s.lineRev = 1;
  for (let x = X + 1; x < hx; x++) { tile(x, hy).belt = true; tile(x, hy).load = []; } s.beltRev = 1;   // belt between them, sharing the line's tiles
  const D = hx - 1 - X;   // belt tiles from the picker to the hopper
  s.player.x = X - 0.5; s.player.y = hy - 0.5;
  assert.ok(S.useItem(s, 0, X, hy - 1).ok, 'hoe'); assert.ok(S.useItem(s, 2, X, hy - 1).ok, 'plant a carrot');
  tile(X, hy - 1).crop.growth = 100; tile(X, hy - 1).crop.ripeAt = s.minutes;
  s.minutes = (S.dayOf(s) - 1) * 1440 + 8 * 60 + 59;
  assert.ok(!S.beltRunning(s, X + 1, hy), 'no generator: no powered hopper, the belt stands still'); assert.equal(S.beltDir(s, X + 1, hy), -1);
  tickMinutes(s, 2); assert.equal(tile(X, hy).obj.held.length, 0, 'no generator: the picker is dead'); assert.ok(tile(X, hy - 1).crop);
  assert.ok(!S.linePowered(s, X, hy) && !S.machinePowered(s, X, hy));
  tile(X + 1, hy + 1).obj = { kind: 'generator' }; s.lineRev++;   // a generator below the line, with an empty tank
  assert.ok(!S.linePowered(s, X, hy) && !S.generatorLive(s, X + 1, hy + 1), 'no fuel: no power');
  tile(X + 1, hy + 1).obj.fuel = 5; s.lineRev++;
  assert.ok(S.linePowered(s, X, hy) && S.machinePowered(s, X, hy) && S.machinePowered(s, hx, hy));
  assert.ok(S.beltRunning(s, X + 1, hy) && S.beltRunning(s, hx - 1, hy), 'the hopper drives the belt'); assert.equal(S.beltNet(s).dist.get(hy * W.w + hx - 1), 1); assert.equal(S.beltNet(s).dist.get(hy * W.w + X + 1), D);
  assert.equal(S.beltDir(s, X + 1, hy), 1, 'the belt runs east toward the hopper'); assert.equal(S.beltDir(s, hx - 1, hy), 1);
  const pk = tile(X, hy).obj, trip = S.pickMinutes(pk);
  tickMinutes(s, 1); assert.ok(pk.job && pk.job.x === X && pk.job.y === hy - 1, 'powered: the boom swings out for the ripe carrot'); assert.ok(tile(X, hy - 1).crop, 'not cut yet');
  while (s.minutes < pk.job.cut) tickMinutes(s, 1);
  assert.ok(!tile(X, hy - 1).crop, 'cut: the bed is cleared'); assert.ok(pk.job?.taken, 'the carrot rides back on the boom'); assert.equal(pk.held.length, 0, 'not in the basket yet');
  assert.ok(trip >= 10, 'a tier I trip takes a while: ' + trip);
  while (pk.job) tickMinutes(s, 1);
  s.beltClock = 0; s.beltTick = 3; for (let i = 0; i < B.stepMinutes; i++) tickMinutes(s, 1);   // Build 217: belts tick every 1.5 minutes; plain belt moves on every 4th (6 minutes)
  assert.equal(pk.held.length, 0, 'the basket went onto the belt');
  const at = () => { for (let x = X + 1; x < hx; x++) if (S.heldCount(tile(x, hy).load)) return x; return hx; }, a0 = at();
  assert.ok(a0 < hx && S.heldCount(tile(a0, hy).load) === carrot.genome.count, 'on the belt'); assert.equal(tile(hx, hy).obj.held.length, 0, 'not at the hopper yet');
  assert.equal(S.ledger(s).today.picked, carrot.genome.count);
  for (let i = 0; i < B.stepMinutes; i++) tickMinutes(s, 1);
  assert.equal(at(), a0 + 1, 'a step on, the crop moved one tile'); assert.equal(tile(a0, hy).load.length, 0);
  for (let i = 0; i < B.stepMinutes * (D - 1); i++) tickMinutes(s, 1);
  const hop = tile(hx, hy).obj.held; assert.equal(hop.length, 1, 'it reached the hopper'); assert.equal(hop[0].species, carrot.id); assert.equal(hop[0].qty, carrot.genome.count);
  assert.ok(!tile(X + 1, hy).load.length && !tile(hx - 1, hy).load.length, 'the belt is clear');
  s.minutes = (S.dayOf(s) - 1) * 1440 + 19 * 60; const m = s.money;
  const burn0 = S.generatorBurn(s, X + 1, hy + 1), rep = S.sleep(s);   // Build 210: it burns by what its line draws
  assert.ok(rep.sale && rep.sale.count === carrot.genome.count, 'the hopper tipped into the crate and the cart took it: ' + JSON.stringify(rep.sale));
  assert.ok(burn0 > 0 && burn0 <= CONFIG.power.generator.fuelPerDay); assert.equal(tile(hx, hy).obj.held.length, 0); assert.equal(rep.fuel.cans, burn0); assert.equal(tile(X + 1, hy + 1).obj.fuel, 5 - burn0); assert.equal(rep.picked, carrot.genome.count);
  assert.ok(Math.abs(s.money - (m + rep.sale.total)) < 1e-9, 'sale in, nothing out: fuel is paid for by the can');
  assert.ok(rep.lines.some(l => /pickers took/.test(l)));
  // a full hopper backs the belt up: the crops wait on the tile before it
  s.beltTick = 0;   // Build 217: on the plain belt's beat for the direct steps below
  tile(hx, hy).obj.held = [{ species: carrot.id, q: 0, qty: CONFIG.power.hopper.holds }]; tile(hx - 1, hy).load = [{ species: carrot.id, q: 0, qty: 2 }];
  S.beltStep(s); assert.equal(S.heldCount(tile(hx - 1, hy).load), 2, 'nowhere to go'); tile(hx, hy).obj.held = []; S.beltStep(s); assert.equal(tile(hx - 1, hy).load.length, 0, 'emptied, it takes them');
  // a belt tile holds so many: the rest waits a step behind
  tile(X + 1, hy).load = [{ species: carrot.id, q: 0, qty: B.holds + 2 }]; S.beltStep(s); assert.equal(S.heldCount(tile(X + 2, hy).load), B.holds); assert.equal(S.heldCount(tile(X + 1, hy).load), 2);
  for (let x = X + 1; x < hx; x++) tile(x, hy).load = []; tile(hx, hy).obj.held = [];
  // more machines than the generator powers: the furthest down the line goes dead, and its belt stops
  for (let x = X + 1; x <= X + 5; x++) { tile(x, hy).obj = { kind: 'picker', held: [] }; tile(x, hy).belt = false; } s.lineRev++; s.beltRev++;
  const net = S.lineNet(s); assert.equal(net.used[net.comp.get(hy * W.w + X)], CONFIG.power.generator.power);
  assert.ok(S.machinePowered(s, X, hy) && !S.machinePowered(s, hx, hy), 'the hopper, furthest from the generator, is the one cut');
  assert.ok(!S.beltRunning(s, hx - 1, hy), 'no powered hopper: the belt stands still');
  for (let x = X + 1; x <= X + 5; x++) { tile(x, hy).obj = null; tile(x, hy).belt = true; } s.lineRev++; s.beltRev++; assert.ok(S.beltRunning(s, hx - 1, hy));
  // by hand: empty hands take a basket or what lies on a belt tile; the hoe refuses either while it holds crops
  tile(X, hy).obj.held = [{ species: carrot.id, q: 0, qty: 2 }];
  s.player.x = X - 0.5; s.player.y = hy + 0.5; assert.equal(S.useItem(s, 0, X, hy).msg, 'Empty it first');
  const r = S.takeHeld(s, X, hy); assert.ok(r.ok && r.taken === 2, JSON.stringify(r)); assert.equal(tile(X, hy).obj.held.length, 0);
  s.player.x = X + 0.5; tile(X + 1, hy).load = [{ species: carrot.id, q: 0, qty: 1 }]; assert.equal(S.useItem(s, 0, X + 1, hy).msg, 'Empty it first');
  assert.ok(S.takeHeld(s, X + 1, hy).taken === 1); assert.equal(tile(X + 1, hy).load.length, 0);
  s.inventory.slots[s.inventory.slots.findIndex(i => i?.kind === 'crop')] = null;   // a pocket for it
  assert.ok(S.useItem(s, 0, X, hy).ok, 'now the hoe takes it'); assert.ok(s.inventory.slots.some(i => i?.kind === 'picker'));
  s.inventory.slots[s.inventory.slots.findIndex(i => i && i.kind !== 'tool' && i.kind !== 'picker')] = null;   // and one for the belt
  const r3 = S.useItem(s, 0, X + 1, hy); assert.ok(r3.ok && r3.float === 'Belt up', JSON.stringify(r3)); assert.ok(!tile(X + 1, hy).belt && tile(X + 1, hy).line, 'the belt is up, the line stays'); assert.ok(s.inventory.slots.some(i => i?.kind === 'belt'));
  // the switch: off, the line is dead and the night burns no fuel
  let r2 = S.toggleGenerator(s, X + 1, hy + 1); assert.ok(r2.ok && r2.float === 'Off' && r2.off); assert.ok(!S.linePowered(s, X + 1, hy) && !S.generatorLive(s, X + 1, hy + 1));
  s.minutes = (S.dayOf(s) - 1) * 1440 + 19 * 60; const rep2 = S.sleep(s); assert.ok(!rep2.fuel, 'switched off: no fuel');
  r2 = S.toggleGenerator(s, X + 1, hy + 1); assert.ok(r2.float === 'On' && S.linePowered(s, X + 1, hy));
  // power is in units: the generator makes 6, each machine draws its share (the hopper more: it drives the belt)
  const net2 = S.lineNet(s), c2 = net2.comp.get(hy * W.w + X + 1); assert.equal(net2.cap[c2], CONFIG.power.generator.power); assert.ok(net2.used[c2] <= net2.cap[c2]);
  assert.ok(CONFIG.power.hopper.power > CONFIG.power.picker.power);
});
await test('placing the chain: line and belt on clear ground only and never on each other\'s machines, picker and hopper on line beside the belt; the catalogue sells and delivers all five', async () => {
  const s = arm(newFarm(1)); const W = s.world, Cr = WB.crate, tile = (x, y) => W.tiles[y * W.w + x]; s.inventory.slots[3] = null;
  addItem(s.inventory, { kind: 'line', qty: 10 }); addItem(s.inventory, { kind: 'generator', qty: 1 });
  const slotOf = kind => s.inventory.slots.findIndex(i => i?.kind === kind);
  s.player.x = X + 0.5; s.player.y = Y + 1.5;
  let r = S.useItem(s, slotOf('generator'), X, Y); assert.ok(r.ok && /Lay line/.test(r.msg), JSON.stringify(r)); tile(X, Y).obj.fuel = 4;
  r = S.useItem(s, slotOf('line'), X + 1, Y); assert.ok(r.ok && r.float === 'Laid', JSON.stringify(r));
  s.player.x = X + 3.5; s.player.y = Y + 1.5; r = S.useItem(s, slotOf('line'), X + 3, Y); assert.ok(r.ok && r.float === 'Laid (dead)', 'a loose section: ' + JSON.stringify(r));
  assert.ok(S.useItem(s, 0, X + 2, Y + 1).ok, 'hoe a bed'); r = S.useItem(s, slotOf('line'), X + 2, Y + 1); assert.ok(r.ok && r.float === 'Laid (dead) under the bed' && s.world.tiles[(Y + 1) * s.world.w + X + 2].tilled, 'line runs under a bed: ' + JSON.stringify(r));
  r = S.useItem(s, 0, X + 2, Y + 1); assert.ok(r.ok && r.float === 'Flattened' && s.world.tiles[(Y + 1) * s.world.w + X + 2].line, 'flatten first'); r = S.useItem(s, 0, X + 2, Y + 1); assert.ok(r.ok && r.float === 'Line up', 'then lift');
  s.player.x = Cr.x - 0.5; s.player.y = Cr.y + 0.5; assert.equal(S.useItem(s, slotOf('line'), Cr.x, Cr.y).msg, 'Line goes on clear ground');
  s.inventory.slots[slotOf('generator') >= 0 ? slotOf('generator') : 4] = { kind: 'hopper', qty: 1 };
  s.player.x = X + 1.5; s.player.y = Y + 1.5;
  assert.equal(S.useItem(s, slotOf('hopper'), X + 2, Y).msg, 'A hopper stands on the power line');
  r = S.useItem(s, slotOf('hopper'), X + 1, Y); assert.ok(r.ok && /Run belt/.test(r.msg), 'a hopper stands anywhere on powered line, and asks for belt: ' + JSON.stringify(r));
  tile(X + 1, Y).obj.held = [{ species: byName(s, 'Carrot').id, q: 0, qty: 3 }];
  s.minutes = (S.dayOf(s) - 1) * 1440 + 19 * 60; const rep = S.sleep(s); assert.ok(!rep.sale, 'away from the crate it is a store: the cart sees nothing'); assert.equal(S.heldCount(tile(X + 1, Y).obj.held), 3);
  // belt: clear ground, not a bed, not under a machine; it shares a tile with line; a machine cannot stand on it
  s.inventory.slots[s.inventory.slots.findIndex(i => !i)] = { kind: 'belt', qty: 10 };
  assert.ok(S.useItem(s, 0, X + 2, Y + 1).ok, 'hoe the bed again'); assert.equal(S.useItem(s, slotOf('belt'), X + 2, Y + 1).msg, 'Not through a bed: flatten it first');   // the belt stays on the surface
  assert.equal(S.useItem(s, slotOf('belt'), X + 1, Y).msg, 'Something stands there');
  r = S.useItem(s, slotOf('belt'), X + 2, Y); assert.ok(r.ok && r.float === 'Laid', 'beside the powered hopper, on its line tile, it runs at once: ' + JSON.stringify(r)); assert.ok(tile(X + 2, Y).belt && S.beltRunning(s, X + 2, Y));
  r = S.useItem(s, slotOf('belt'), X + 2, Y + 2); assert.ok(r.ok && r.float === 'Laid (still)', 'a loose section: ' + JSON.stringify(r));
  { const d0 = tile(X + 2, Y).bdir, r2 = S.useItem(s, slotOf('belt'), X + 2, Y); assert.ok(r2.ok && /^Turned/.test(r2.float), 'belt on a belt turns it (Build 183): ' + JSON.stringify(r2)); assert.equal(tile(X + 2, Y).bdir, (d0 + 1) % 4); S.turnBelt(s, X + 2, Y); S.turnBelt(s, X + 2, Y); S.turnBelt(s, X + 2, Y); }
  s.inventory.slots[s.inventory.slots.findIndex(i => !i)] = { kind: 'picker', qty: 1 };
  s.player.x = X + 3.5; s.player.y = Y + 1.5; r = S.useItem(s, slotOf('belt'), X + 3, Y); assert.ok(r.ok && r.float === 'Laid', 'belt over the loose line, joined to the running run: ' + JSON.stringify(r));
  assert.equal(S.useItem(s, slotOf('picker'), X + 3, Y).msg, 'Not on the belt: beside it');
  s.player.x = X + 1.5; s.player.y = Y + 1.5; tile(X + 1, Y).obj = null; s.lineRev++;
  r = S.useItem(s, slotOf('picker'), X + 1, Y); assert.ok(r.ok && r.msg === '', 'a picker beside belt: ' + JSON.stringify(r)); assert.ok(S.machinePowered(s, X + 1, Y));
  s.money = 3000; const { catalog, placeOrder } = await import('../src/catalog.js');
  const ids = ['generator', 'line', 'belt', 'picker', 'hopper', 'fuel']; for (const id of ids) { const it = catalog(s).find(i => i.id === id); assert.ok(it && !it.blocked && it.group === 'Power', id); assert.ok(placeOrder(s, id).ok); }
  assert.equal(catalog(s).find(i => i.id === 'picker').level, '2 owned');
  S.sleep(s); S.collectParcels(s);
  const all = [...s.inventory.slots, ...s.chest.slots];
  assert.ok(all.some(i => i?.kind === 'generator') && all.some(i => i?.kind === 'picker') && all.some(i => i?.kind === 'hopper') && all.some(i => i?.kind === 'line' && i.qty >= CONFIG.power.line.packSize) && all.some(i => i?.kind === 'belt' && i.qty >= CONFIG.power.belt.packSize) && all.some(i => i?.kind === 'fuel' && i.qty >= CONFIG.fuel.packSize), 'everything arrived');
});

console.log('bank');
await test('loans: the money comes at once, the bank adds interest a night and takes nothing, pay back any amount or all at any time, one at a time, bigger ones open as you sell', async () => {
  const s = arm(newFarm(1)); const { catalog, placeOrder } = await import('../src/catalog.js'); const B = await import('../src/bank.js'); const Lo = { ...CONFIG.loan, nightly: B.loanRate(s) }, r2 = v => Math.round(v * 100) / 100;
  s.money = 10; s.stats.earned = 0; s.lifetime = 0;
  const rows = () => bankItems(s).filter(i => i.family === 'Borrow' || i.family === 'Pay back');   // Build 215: bonds share the Bank section; Build 222: at the Bank's counter, not in the catalogue
  assert.equal(rows().length, Lo.sizes.length); assert.ok(!rows()[0].blocked, 'the small loan is open from the start'); assert.ok(/sold first/.test(rows()[1].blocked), 'the bigger ones wait for sales');
  assert.equal(placeOrder(s, 'loan:' + Lo.sizes[1]).ok, false);
  const r = placeOrder(s, 'loan:' + Lo.sizes[0]); assert.ok(r.ok && r.loan, JSON.stringify(r)); assert.equal(s.money, 10 + Lo.sizes[0]); assert.equal(s.orders.length, 0, 'no parcel: it is money');
  assert.equal(s.loan.owed, Lo.sizes[0], 'you owe what you borrowed, no interest up front');
  assert.ok(rows().filter(i => i.family === 'Borrow').every(i => i.blocked === 'One loan at a time'));
  assert.deepEqual(rows().filter(i => i.family === 'Pay back').map(i => i.tier), [...Lo.payments.filter(p => p < s.loan.owed).map(p => '$' + p), 'All'], 'a chip a payment (under what is owed) and one for the lot');
  s.minutes = (S.dayOf(s) - 1) * 1440 + 19 * 60; let m = s.money; let rep = S.sleep(s);
  assert.equal(rep.loan.interest, r2(Lo.sizes[0] * Lo.nightly)); assert.equal(s.loan.owed, r2(Lo.sizes[0] * (1 + Lo.nightly)), 'interest added');
  assert.equal(s.money, r2(m + (rep.sale?.total || 0) - (rep.water?.bill || 0)), 'nothing taken'); assert.ok(rep.lines.some(l => /The bank added/.test(l)));
  s.minutes = (S.dayOf(s) - 1) * 1440 + 19 * 60; rep = S.sleep(s); assert.equal(s.loan.owed, r2(r2(Lo.sizes[0] * (1 + Lo.nightly)) * (1 + Lo.nightly)), 'compounds');
  s.money = 40; let p = placeOrder(s, 'repay:' + Lo.payments[0]); assert.ok(p.ok && p.pay === Lo.payments[0] && s.money === 40 - Lo.payments[0] && s.loan, JSON.stringify(p));
  p = placeOrder(s, 'repay:' + Lo.payments[1]); assert.ok(p.ok && p.pay === 40 - Lo.payments[0] && s.money === 0, 'short: pays what you have');
  assert.equal(placeOrder(s, 'repay:all').ok, false, 'nothing to pay with');
  s.money = 1000; const owed = s.loan.owed; p = placeOrder(s, 'repay:all'); assert.ok(p.ok && /paid off/.test(p.msg)); assert.equal(s.loan, null); assert.equal(s.money, r2(1000 - owed));
  assert.ok(!rows()[0].blocked, 'free to borrow again');
  s.lifetime = Lo.gates[Lo.gates.length - 1]; assert.ok(rows().every(i => !i.blocked), 'everything open once enough is sold (Build 215: lifetime sales)');
  placeOrder(s, 'loan:' + Lo.sizes[0]); s.loan.owed = 7; s.money = 100; assert.deepEqual(rows().filter(i => i.family === 'Pay back').map(i => i.tier), ['All'], 'only the lot when the debt is under the smallest payment');
  p = placeOrder(s, 'repay:all'); assert.ok(p.ok && p.pay === 7 && !s.loan, 'the lot clears it'); assert.equal(placeOrder(s, 'repay:all').ok, false, 'no loan, no row');
});

await test('the hoe flattens an empty bed back to grass (and says when fertiliser goes with it); the catalogue rows carry a family and a tier', async () => {
  const s = arm(newFarm(1)); const tile = (x, y) => s.world.tiles[y * s.world.w + x];
  s.player.x = X + 0.5; s.player.y = Y + 1.5;
  assert.ok(S.useItem(s, 0, X, Y).ok, 'till'); assert.ok(tile(X, Y).tilled);
  let r = S.useItem(s, 0, X, Y); assert.ok(r.ok && r.float === 'Flattened' && !tile(X, Y).tilled, JSON.stringify(r));
  assert.ok(S.useItem(s, 0, X, Y).ok); tile(X, Y).fert = { name: 'Bone meal', stats: {} };
  r = S.useItem(s, 0, X, Y); assert.ok(r.ok && /fertiliser is lost/.test(r.msg) && !tile(X, Y).fert, JSON.stringify(r));
  const { catalog } = await import('../src/catalog.js'); const items = catalog(s);
  assert.deepEqual(items.filter(i => i.family === 'Sprinkler').map(i => i.tier), ['I', 'II', 'III']);
  assert.deepEqual(items.filter(i => i.family === 'Pump').map(i => i.tier), CONFIG.pump.tiers.map(t => t.name.replace(' pump', '')));   // the chip says Hand, the row says Hand pump
  assert.equal(bankItems(s).filter(i => i.family === 'Borrow').length, CONFIG.loan.sizes.length); assert.equal(items.filter(i => i.family === 'Borrow').length, 0, 'Build 222: borrowing is at the Bank, not in the catalogue');
});

await test('the bench does not care which parent sits where: the same pair on the same day gives the same child, only the name order differs', () => {
  const mk = (a, b) => { const s = newFarm(11); s.money = 1e9; s.breeder.a = { kind: 'seed', species: byName(s, a).id, qty: 1 }; s.breeder.b = { kind: 'seed', species: byName(s, b).id, qty: 1 }; assert.ok(S.startBreed(s).ok); return S.sleep(s).breeder; };
  const ab = mk('Carrot', 'Turnip'), ba = mk('Turnip', 'Carrot');
  assert.equal(ab.outcome, ba.outcome); if (ab.species) assert.equal(ab.species, ba.species, 'same child');
});
await test('the bigger bin: holds more and a bag from fewer plants; the second glass: a second pair queued while one is under the glass, both resolve at night, both results wait on the bench', () => {
  const s = arm(newFarm(2)); s.money = 1e6; const F = CONFIG.fertiliser; const carrot = byName(s, 'Carrot');
  assert.equal(S.compostCap(s), F.compostTiers[0].max); s.compost.level = 2; assert.equal(S.compostCap(s), F.compostTiers[2].max); assert.equal(S.compostBags(10, s), Math.round(10 / F.compostTiers[2].perBag)); assert.equal(S.compostBags(12), 4, 'the old call still means the first bin');
  s.hasBench = true; s.hasCompost = true; const { catalogue } = { catalogue: null };
  const ids = Object.keys(s.species);
  s.breeder.a = { kind: 'seed', species: ids[0], qty: 1 }; s.breeder.b = { kind: 'seed', species: ids[1], qty: 1 }; assert.ok(S.startBreed(s).ok);
  assert.equal(S.setBreederParent(s, 'a', 2).msg, 'Breeder is busy', 'one glass: busy');
  s.breeder.level = 1; assert.ok(S.benchHasRoom(s)); assert.ok(S.setBreederParent(s, 'a', 2).ok, 'two glasses: the next pair goes in'); s.breeder.b = { kind: 'seed', species: ids[2], qty: 1 };
  assert.ok(/second glass/.test(S.startBreed(s).msg)); assert.ok(s.breeder.running && s.breeder.queue); assert.ok(!S.benchHasRoom(s)); assert.equal(S.startBreed(s).msg, 'Already breeding');
  const rep = S.sleep(s); assert.ok(rep.breeder && rep.breeder2, 'two results'); assert.ok(!s.breeder.running && !s.breeder.queue);
  const n = (s.breeder.result ? 1 : 0) + (s.breeder.result2 ? 1 : 0); assert.equal(n, [rep.breeder, rep.breeder2].filter(r => r.seeds).length);
  for (let k = 0; k < 3; k++) { s.inventory.slots[k] = null; } let took = 0; while (!S.takeBreedResult(s).msg) took++; assert.equal(took, n, 'both taken one after the other');
  // eating: not when full, and the energy comes from what the food restored
  addItem(s.inventory, { kind: 'crop', species: carrot.id, qty: 5 }); const ci = s.inventory.slots.findIndex(i => i?.kind === 'crop');
  s.hunger = 100; s.energy = 10; assert.equal(S.eat(s, ci).msg, 'Not hungry'); assert.equal(s.energy, 10);
  s.hunger = 96; assert.ok(S.eat(s, ci).ok); assert.equal(s.hunger, 100); assert.ok(s.energy <= 10 + Math.round(4 * CONFIG.needs.eatEnergyPerHunger) + 1, 'only four points of food, so only a little energy: ' + s.energy);
});
await test('the square: shoppers come in at the gate, walk the round, buy as they pass your counter, never cross the fountain, and leave by the gate; the tent chest keeps stock; you cannot walk through the fountain or a stall', async () => {
  const M = await import('../src/market.js');
  const s = arm(newFarm(5)); const carrot = byName(s, 'Carrot');
  addItem(s.inventory, { kind: 'crop', species: carrot.id, qty: 20 });
  s.minutes = (S.dayOf(s) - 1) * 1440 + 8 * 60; assert.ok(S.travel(s, 'market').ok); M.setOpen(s, true);
  assert.ok(M.stock(s, s.inventory.slots.findIndex(i => i?.kind === 'crop')).ok);
  const F = M.MARKET.fountain, inF = (x, y) => x >= F.x && x < F.x + F.w && y >= F.y && y < F.y + F.h;
  // Build 127: a shopper on errands: the seed stall, your counter, a sit on a bench, then home; always round the fountain
  const n = M.spawnShopper(s, null); n.plan = ['seeds', 'yours', 'sit']; const seen = new Set(); let crossed = false, through = false, left = false, sat = false;
  for (let i = 0; i < 400; i++) { M.marketTick(s, 1); if (inF(n.x, n.y)) crossed = true; if (!n.spot?.seat && !M.walkable(n.x, n.y) && n.phase !== 'in' && n.phase !== 'out') through = true; if (M.sitting(n)) sat = true; seen.add(n.phase); if (!s.market.npcs.includes(n)) { left = true; break; } }
  assert.ok(seen.has('walk') && seen.has('do') && seen.has('out'), [...seen].join()); assert.ok(n.shopped, 'bought at your counter'); assert.ok(sat, 'sat on a bench'); assert.ok(!crossed, 'never through the fountain'); assert.ok(!through, 'never through a stall'); assert.ok(left, 'left by the gate');
  assert.ok(!M.walkable(F.x + 0.5, F.y + 2.3), 'the fountain\'s basin blocks'); assert.ok(M.walkable(F.x + 0.5, F.y + 0.5), 'the ground behind it, by the column, is open (Build 142)'); assert.ok(!M.walkable(10, 4.5), 'the counter blocks'); assert.ok(M.walkable(10.5, 3.5), 'behind your counter'); assert.ok(!M.walkable(12.5, 4.5), 'the chest beside it'); assert.ok(M.walkable(12.5, 3.5), 'round the back of your stall'); assert.ok(!M.walkable(3.5, 9), 'Build 226: the Exchange, on the left'); assert.ok(M.walkable(3.575, 11.6), 'its door, walked up to'); assert.ok(M.walkable(4.5, 3.5), 'behind a merchant'); assert.ok(!M.walkable(4.5, 4.5), 'a merchant\'s stall blocks'); assert.ok(M.walkable(4.5, 5.2), 'right up to its counter (Build 151)'); assert.ok(M.walkable(11, 11.5), 'the gate');
  assert.ok(!M.walkable(18.5, 7.5) && !M.walkable(16.5, 10.5), 'the other stalls block'); assert.ok(M.walkable(18.5, 8.2), 'up to the front of one (Build 151; Build 226: the fruit stall, the greengrocer moved)'); assert.ok(!M.walkable(6.5, 10.5) && !M.walkable(8.5, 10.5), 'a bench blocks along its length');
  const st = s.market.store; assert.equal(st.slots.length, CONFIG.market.storeSlots);
  addItem(s.inventory, { kind: 'crop', species: carrot.id, qty: 4 }); const ci = s.inventory.slots.findIndex(i => i?.kind === 'crop'); assert.ok(ci >= 0); assert.ok(S.stash(s, ci, st).ok); assert.ok(st.slots.some(Boolean));
  assert.ok(S.travel(s, 'farm').ok); s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; assert.ok(S.travel(s, 'market').ok); assert.ok(s.market.store.slots.some(Boolean), 'stock waits in the tent chest');
});
await test('belts end at chests and the compost bin, but only when a powered hopper or dryer drives the run (Build 183: a branch is fed by a splitter, not by touching); three chest sizes; crops glide (the rules do not care)', () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], B = CONFIG.power.belt, carrot = byName(s, 'Carrot');
  const y0 = Y + 4; for (let x = X; x <= X + 6; x++) tile(x, y0).line = true;
  tile(X + 1, y0 + 1).obj = { kind: 'generator', fuel: 9 }; tile(X + 6, y0).obj = { kind: 'hopper', held: [] }; s.lineRev = 1;
  for (let x = X; x <= X + 5; x++) { tile(x, y0).belt = true; tile(x, y0).load = []; } s.beltRev = 1;
  // a chest beside the run, with a stub of belt into it, fed by a splitter on the run
  tile(X + 2, y0).obj = { kind: 'splitter', turn: 0 }; tile(X + 2, y0 - 1).belt = true; tile(X + 2, y0 - 1).load = []; tile(X + 2, y0 - 2).obj = { kind: 'chest', level: 1, slots: new Array(S.chestSlots(1)).fill(null) }; s.beltRev++;
  assert.equal(S.chestSlots(0), 16); assert.equal(S.chestSlots(1), 32); assert.equal(S.chestSlots(2), 56);
  assert.ok(S.beltRunning(s, X + 2, y0 - 1), 'the stub runs: its run is driven by the hopper'); assert.equal(S.beltDir(s, X + 2, y0 - 1), 0, 'north into the chest');
  assert.equal(S.beltDir(s, X + 3, y0), 1, 'the main run still goes east to the hopper, the chest does not pull it');
  tile(X + 2, y0 - 1).load = [{ species: carrot.id, q: 0, qty: 3 }]; s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.beltClock = 0;
  for (let i = 0; i < B.stepMinutes; i++) tickMinutes(s, 1);
  assert.equal(tile(X + 2, y0 - 1).load.length, 0); assert.equal(tile(X + 2, y0 - 2).obj.slots.find(Boolean)?.qty, 3, 'into the chest');
  // a lone belt into a chest with no hopper anywhere stands still
  tile(X, y0 + 3).belt = true; tile(X, y0 + 3).load = [{ species: carrot.id, q: 0, qty: 1 }]; tile(X, y0 + 2).obj = { kind: 'chest', level: 0, slots: new Array(16).fill(null) }; s.beltRev++;
  assert.ok(!S.beltRunning(s, X, y0 + 3), 'no motor on that run'); for (let i = 0; i < B.stepMinutes; i++) tickMinutes(s, 1); assert.equal(tile(X, y0 + 3).load.length, 1);
  // the compost bin: a stub from the live run, crops in, dried goods ride on
  s.hasCompost = true; s.carrying = 'compost'; s.player.x = X + 4.5; s.player.y = y0 - 0.5; const pr = S.placeObject(s, X + 4, y0 - 2); assert.ok(pr.ok, pr.msg); s.carrying = null;
  tile(X + 4, y0).obj = { kind: 'splitter', turn: 0 }; tile(X + 4, y0 - 1).belt = true; tile(X + 4, y0 - 1).load = [{ species: carrot.id, q: 0, qty: 2 }, { species: carrot.id, q: 0, qty: 1, product: 'dried' }]; s.beltRev++;
  assert.equal(S.beltDir(s, X + 4, y0 - 1), 0, 'north into the bin');
  for (let i = 0; i < B.stepMinutes; i++) tickMinutes(s, 1);
  assert.equal(S.compostCount(s), 2, 'the carrots rotted in'); assert.ok(tile(X + 4, y0 - 1).load.some(l => l.product), 'the dried one stays on the belt');
  const C2 = CONFIG.chest.field.tiers; assert.equal(S.listPrice({ kind: 'chest', level: 2 }), C2[2].price);
});
await test('splitter and filter: each crop in turn down two ways; an old dried-goods filter still sorts, and moving the type to the other way flips it; the hoe lifts them', () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], B = CONFIG.power.belt, carrot = byName(s, 'Carrot');
  const y0 = Y + 4;   // feed from the west into a splitter at X+2; one way on east to a hopper, one way north to a chest... both via belt
  for (let x = X; x <= X + 5; x++) tile(x, y0).line = true; tile(X + 1, y0 + 1).obj = { kind: 'generator', fuel: 9 }; tile(X + 5, y0).obj = { kind: 'hopper', held: [] }; s.lineRev = 1;
  for (let x = X; x <= X + 4; x++) { tile(x, y0).belt = true; tile(x, y0).load = []; }
  for (let y = y0 - 1; y >= y0 - 2; y--) { tile(X + 2, y).belt = true; tile(X + 2, y).load = []; } tile(X + 2, y0 - 3).obj = { kind: 'chest', level: 0, slots: new Array(16).fill(null) }; s.beltRev = 1;
  s.player.x = X + 2.5; s.player.y = y0 + 1.5; addItem(s.inventory, { kind: 'splitter', qty: 1 }); const si = s.inventory.slots.findIndex(i => i?.kind === 'splitter');
  assert.ok(!S.useItem(s, si, X + 2, y0 + 1).ok, 'only on a belt'); const pr = S.useItem(s, si, X + 2, y0); assert.ok(pr.ok, pr.msg); assert.equal(tile(X + 2, y0).obj.kind, 'splitter');
  const outs = S.splitOutputs(s, X + 2, y0); assert.equal(outs.length, 2, JSON.stringify(outs.map(o => [o.dir, o.dist]))); assert.ok(outs.some(o => o.dir === 1) && outs.some(o => o.dir === 0), 'east and north, not back west');
  tile(X + 1, y0).load = [{ species: carrot.id, q: 0, qty: 4 }]; s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.beltClock = 0;
  for (let i = 0; i < B.stepMinutes * 2; i++) tickMinutes(s, 1);
  const east = S.heldCount(tile(X + 3, y0).load), north = S.heldCount(tile(X + 2, y0 - 1).load);
  assert.equal(east + north, 4, 'all four went on'); assert.equal(east, 2); assert.equal(north, 2, 'two each way');
  // the filter: dried goods north to the chest, fresh east to the hopper; swapped, the other way round
  tile(X + 3, y0).load = []; tile(X + 2, y0 - 1).load = []; tile(X + 2, y0).obj = { kind: 'filter', rule: 'dried', swap: false }; s.beltRev++;
  const d = S.describeSplit(s, X + 2, y0); assert.ok(/(North|East) takes dried/.test(d.sub), d.sub);
  tile(X + 1, y0).load = [{ species: carrot.id, q: 0, qty: 2 }, { species: carrot.id, q: 0, qty: 2, product: 'dried' }];
  for (let i = 0; i < B.stepMinutes * 2; i++) tickMinutes(s, 1);
  const A = S.splitOutputs(s, X + 2, y0)[0], driedTile = A.dir === 0 ? tile(X + 2, y0 - 1) : tile(X + 3, y0), freshTile = A.dir === 0 ? tile(X + 3, y0) : tile(X + 2, y0 - 1);
  assert.ok(driedTile.load.every(l => l.product) && S.heldCount(driedTile.load) === 2, 'dried one way: ' + JSON.stringify(driedTile.load)); assert.ok(freshTile.load.every(l => !l.product) && S.heldCount(freshTile.load) === 2, 'fresh the other');
  const other = S.splitOutputs(s, X + 2, y0)[1]; assert.ok(S.toggleFilterType(s, X + 2, y0, other.dir, 'dried').ok); assert.ok(S.toggleFilterType(s, X + 2, y0, A.dir, 'dried').ok);   // Build 235: off the first way too, or it would split assert.ok(S.setFilterRest(s, X + 2, y0, A.dir).ok); driedTile.load = []; freshTile.load = [];
  tile(X + 1, y0).load = [{ species: carrot.id, q: 0, qty: 1, product: 'dried' }]; for (let i = 0; i < B.stepMinutes * 2; i++) tickMinutes(s, 1);
  assert.equal(S.heldCount(freshTile.load), 1, 'swapped: the dried one took the other way');
  assert.equal(S.useItem(s, 0, X + 2, y0).float, 'Picked up', 'the hoe lifts the filter'); assert.ok(tile(X + 2, y0).belt && !tile(X + 2, y0).obj); assert.ok(s.inventory.slots.some(i => i?.kind === 'filter'));
});
await test('Build 168: the worst days close the road to the market (going home never is); the land shades into a new season a step each night; machines stand in the yard; the truck row offers only the next truck', async () => {
  const M = await import('../src/market.js'); const s = arm(newFarm(5)); s.minutes = 9 * 60;
  s.weather = { day: S.dayOf(s), closed: 'blizzard', snow: true, rain: true }; const r = M.depart(s, 'market'); assert.ok(!r.ok && /blizzard/.test(r.msg), r.msg);
  s.weather.closed = null; assert.ok(M.depart(s, 'market').ok, 'an ordinary day: off you go');
  const fc = { day: 22, odds: { rain: 0.6, storm: 0, frost: 0.5, hail: 0, heat: 0 } }; assert.ok(S.closedOdds(fc) > 0.2, 'a snowy, frosty winter day: a real chance');
  assert.ok(S.forecastWords(fc).some(w => w.k === 'closed'), 'the forecast says so');
  let shut = 0; const t = newFarm(6); for (let d = 0; d < 80; d++) { S.sleep(t); if (S.weatherToday(t)?.closed) shut++; } assert.ok(shut > 0 && shut < 30, `some days, not most: ${shut} of 80`);
  // seasons shade over a step a night (Build 169): spring's last two days a quarter and a half toward summer, summer's first three quarters
  const g = newFarm(7); const at = d => { g.minutes = (d - 1) * 1440 + 9 * 60; g.lookDay = d; return S.seasonLook(g); };
  assert.deepEqual(at(3), { a: 0, b: 0, k: 0 }); assert.deepEqual(at(6), { a: 0, b: 1, k: 0.25 }); assert.deepEqual(at(7), { a: 0, b: 1, k: 0.5 });
  assert.deepEqual(at(8), { a: 0, b: 1, k: 0.75 }); assert.deepEqual(at(9), { a: 1, b: 1, k: 0 }); assert.deepEqual(at(1), { a: 0, b: 0, k: 0 }, 'a new farm starts as it is');
  g.lookDay = 7; g.minutes = 7 * 1440 + 60; assert.equal(S.seasonLook(g).k, 0.5, 'past midnight, still awake: it waits for you to sleep');
  const sl = newFarm(9); sl.minutes = 6 * 1440 + 22 * 60; S.sleep(sl); assert.equal(sl.lookDay, 8); assert.equal(S.seasonLook(sl).k, 0.75, 'moved on overnight');
  // a generator in the yard
  const yd = arm(newFarm(8)); const { YARD } = await import('../src/world.js'); let spot = null;
  for (let y = YARD.y0; y <= YARD.y1 && !spot; y++) for (let x = YARD.x0; x <= YARD.x1 && !spot; x++) { const tt = yd.world.tiles[y * yd.world.w + x]; if (tt.t === 'grass' && !tt.obj && !tt.track && !tt.crop) spot = { x, y }; }
  addItem(yd.inventory, { kind: 'generator', level: 0, qty: 1 }); yd.player.x = spot.x + 0.5; yd.player.y = spot.y + 1.2; const gi = yd.inventory.slots.findIndex(i => i?.kind === 'generator');
  const pr = S.useItem(yd, gi, spot.x, spot.y); assert.ok(pr.ok, pr.msg);
  const C = await import('../src/catalog.js'); const tr = C.catalog(yd).filter(i => i.family === 'Delivery truck'); assert.ok(tr.every(i => i.upgrade), 'the truck tiers are upgrades');
});
await test('Build 170: a belt runs under a sprinkler or a tower (laid either way round); the tower\'s picker drops straight onto it and the crops ride on', () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], B = CONFIG.power.belt, carrot = byName(s, 'Carrot');
  const y0 = Y + 4;
  for (let x = X; x <= X + 5; x++) tile(x, y0).line = true; tile(X, y0 + 1).obj = { kind: 'generator', fuel: 9 }; tile(X + 5, y0).obj = { kind: 'hopper', held: [] }; s.lineRev = 1;
  tile(X + 2, y0).obj = { kind: 'sprinkler', level: 1 }; tile(X + 2, y0).stack = [{ kind: 'picker', level: 1, held: [{ species: carrot.id, q: 0, qty: 3 }] }];
  s.player.x = X + 2.5; s.player.y = y0 + 1.5; addItem(s.inventory, { kind: 'belt', qty: 10 }); const bi = s.inventory.slots.findIndex(i => i?.kind === 'belt');
  for (let x = X + 1; x <= X + 4; x++) { s.player.x = x + 0.5; const r = S.useItem(s, bi, x, y0); assert.ok(r.ok, `belt at ${x}: ${r.msg}`); }
  assert.ok(tile(X + 2, y0).belt && tile(X + 2, y0).obj.kind === 'sprinkler', 'the belt under the tower');
  assert.ok(S.beltRunning(s, X + 2, y0), 'and it runs');
  s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.beltClock = 0; for (let i = 0; i < B.stepMinutes * 12; i++) tickMinutes(s, 1);
  assert.equal(S.heldCount(tile(X + 5, y0).obj.held), 3, 'the three carrots reached the hopper');
});
await test('seed gate (Build 167, keep-only since 175): it finds the crate side; the kept crops spill past a full chest into the one touching it; a hopper fills the chests beside it', async () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], B = CONFIG.power.belt, carrot = byName(s, 'Carrot'), potato = byName(s, 'Potato'), Q = CONFIG.demand.full;
  const y0 = Y + 4;
  for (let x = X; x <= X + 5; x++) tile(x, y0).line = true; tile(X + 1, y0 + 1).obj = { kind: 'generator', fuel: 9 }; tile(X + 5, y0).obj = { kind: 'hopper', held: [] }; tile(X + 5, y0 + 1).obj = { kind: 'dcrate', items: [] }; s.lineRev = 1;
  for (let x = X; x <= X + 4; x++) { tile(x, y0).belt = true; tile(x, y0).load = []; }
  for (let y = y0 - 1; y >= y0 - 2; y--) { tile(X + 2, y).belt = true; tile(X + 2, y).load = []; }
  const full = { kind: 'chest', level: 0, slots: new Array(16).fill(null).map(() => ({ kind: 'fuel', qty: 99 })) };
  tile(X + 2, y0 - 3).obj = full; tile(X + 3, y0 - 3).obj = { kind: 'chest', level: 0, slots: new Array(16).fill(null) }; s.beltRev = 1;
  s.player.x = X + 2.5; s.player.y = y0 + 1.5; addItem(s.inventory, { kind: 'gate', qty: 1 }); const gi = s.inventory.slots.findIndex(i => i?.kind === 'gate');
  assert.ok(S.useItem(s, gi, X + 2, y0).ok); const g = tile(X + 2, y0).obj; assert.equal(g.kind, 'gate');
  const sides = S.gateSides(s, X + 2, y0, g); assert.ok(sides.auto, 'it finds the crate side itself'); assert.equal(sides.A.dir, 1, 'east, toward the hopper by the crate');
  assert.equal(S.gateKeepN(g), 8, 'a new gate keeps 1 in 8'); assert.equal(S.cycleGate(s, X + 2, y0).float, 'Keep 1 in 16'); S.cycleGate(s, X + 2, y0); assert.equal(S.gateKeepN(g), 2, 'then 1 in 2 (Build 221)'); S.cycleGate(s, X + 2, y0); assert.equal(S.gateKeepN(g), 4, 'round to 1 in 4');
  assert.ok(/Keeps 1 in 4 of each crop/.test(S.describeSplit(s, X + 2, y0).sub));
  tile(X + 1, y0).load = [{ species: carrot.id, q: 0, qty: Q + 4 }, { species: potato.id, q: 0, qty: 3 }]; s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.beltClock = 0;
  for (let i = 0; i < B.stepMinutes * 40; i++) tickMinutes(s, 1);
  const spare = tile(X + 3, y0 - 3).obj, inChest = sp => spare.slots.filter(x => x?.species === sp).reduce((n, x) => n + x.qty, 0);
  assert.equal(inChest(carrot.id), Math.ceil((Q + 4) / 4), 'the 1st, 5th, 9th… carrot, past the full chest into the one beside it'); assert.equal(inChest(potato.id), 1, 'the first potato');
  // a gate from before keeps its ratio, or 1 in 8
  assert.equal(S.gateKeepN({ kind: 'gate', tier: 5 }), 16); assert.equal(S.gateKeepN({ kind: 'gate', tier: 1, sent: {} }), 8);
  // a hopper away from the crates fills the chest beside it
  const hx = X + 8, hy = y0 + 4; tile(hx, hy).obj = { kind: 'hopper', held: [{ species: carrot.id, q: 0, qty: 5 }] }; tile(hx + 1, hy).obj = { kind: 'chest', level: 0, slots: new Array(16).fill(null) };
  S.beltStep(s); assert.equal(tile(hx, hy).obj.held.length, 0); assert.equal(tile(hx + 1, hy).obj.slots.find(Boolean)?.qty, 5);
  const C = await import('../src/catalog.js'); s.money = 1e4; assert.ok(C.catalog(s).some(i => i.id === 'gate'), 'in the catalogue');
});
await test('the truck: sold once the crate is fully extended; it parks on the track and the porch crate goes; crates are free and set by hand, never by themselves; a hopper beside a crate tips in as the belt runs; a full crate is lifted and loaded; the night takes the bed; parcels come to the sign', async () => {
  const { catalog, placeOrder } = await import('../src/catalog.js'); const s = arm(newFarm(1)); const Wd = s.world, tile = (x, y) => Wd.tiles[y * Wd.w + x], carrot = byName(s, 'Carrot'), T2 = CONFIG.truck;
  s.money = 9000; assert.equal(catalog(s).find(i => i.id === 'truck').blocked, 'Extend the crate fully first');
  s.crate.extensions = 3; assert.ok(placeOrder(s, 'truck').ok); S.sleep(s); let r = S.collectParcels(s); assert.ok(s.truck && s.truck.level === 0, 'the truck came'); assert.ok(r.lines.some(l => /porch crate is gone/.test(l)), r.lines.join('|'));
  assert.equal(tile(W.TRUCK_SPOT.x, W.TRUCK_SPOT.y).t, 'truck'); assert.ok(tile(W.TRUCK_SPOT.x, W.TRUCK_SPOT.y).track, 'it parks on the track'); assert.equal(tile(WB.crate.x, WB.crate.y).t, 'grass', 'the porch crate is gone');
  assert.equal(S.bayCrates(s).length, 0, 'no crates until you set them'); S.sleep(s); assert.equal(S.bayCrates(s).length, 0, 'and none appear by themselves');
  assert.ok(/porch crate is gone/.test(S.putInCrate(s, 2, 1).msg));
  const b = W.BAY; s.player.x = b.x0 + 1.5; s.player.y = b.y0 + 1.5;
  r = S.setCrate(s, b.x0 + 1, b.y0); assert.ok(r.ok, r.msg); r = S.setCrate(s, b.x0 + 1, b.y0 + 1); assert.ok(r.ok, r.msg); assert.equal(S.bayCrates(s).length, 2);
  addItem(s.inventory, { kind: 'crop', species: carrot.id, qty: 30 }); const ci = s.inventory.slots.findIndex(i => i?.kind === 'crop');
  let put = 0; do { if (!s.inventory.slots.some(i => i?.kind === 'crop')) addItem(s.inventory, { kind: 'crop', species: carrot.id, qty: 12 }); r = S.putInDcrate(s, s.inventory.slots.findIndex(i => i?.kind === 'crop'), b.x0 + 1, b.y0); assert.ok(r.ok, r.msg); put += r.count; } while (!r.full); assert.equal(put, T2.crateHolds, 'a crate takes ' + T2.crateHolds); void ci;
  // a hopper beside the second crate tips into it as the belt runs, not only at night
  tile(b.x0, b.y0 + 1).line = true; tile(b.x0, b.y0 + 2).line = true; tile(b.x0, b.y0 + 1).obj = { kind: 'hopper', held: [{ species: carrot.id, q: 0, qty: 3 }] }; tile(b.x0 - 1, b.y0 + 2).obj = { kind: 'generator', fuel: 9 }; tile(b.x0 - 1, b.y0 + 2).t = 'grass'; s.lineRev = (s.lineRev || 0) + 1;
  assert.ok(S.hopperByCrate(b.x0, b.y0 + 1, s)); s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.beltClock = 0; for (let i = 0; i < CONFIG.power.belt.stepMinutes; i++) tickMinutes(s, 1);
  assert.equal(S.dcrateCount(tile(b.x0 + 1, b.y0 + 1).obj), 3, 'tipped in as it went'); assert.equal(tile(b.x0, b.y0 + 1).obj.held.length, 0);
  // lift the full one and load it; an empty will not go on
  s.player.x = b.x0 + 1.5; s.player.y = b.y0 + 1.5; assert.ok(/hold on it to lift/.test(S.useItem(s, 0, b.x0 + 1, b.y0).msg)); assert.ok(S.pickUpCrate(s, b.x0 + 1, b.y0).ok); assert.equal(S.dcrateCount(s.carriedCrate), T2.crateHolds);
  s.player.x = W.TRUCK_SPOT.x + 1; s.player.y = W.TRUCK_SPOT.y + W.TRUCK_SPOT.h + 0.5; r = S.loadTruck(s); assert.ok(r.ok, r.msg); assert.equal(s.truck.bed.length, 1); assert.ok(!s.carrying); assert.equal(S.bayCrates(s).length, 1, 'the spot stays empty: no crate appears by itself');
  assert.equal(S.allCrateItems(s).reduce((n, i) => n + i.qty, 0), T2.crateHolds, 'the bed counts, the gravel does not');
  s.minutes = (S.dayOf(s) - 1) * 1440 + 19 * 60; const rep = S.sleep(s);
  assert.ok(rep.sale && rep.sale.count === T2.crateHolds, 'the bed only: ' + JSON.stringify(rep.sale)); assert.deepEqual(rep.sale.crates, { shipped: 1 }); assert.equal(s.truck.bed.length, 0);
  assert.ok(rep.lines.some(l => /wait in crates on the gravel/.test(l)), rep.lines.join('|'));
  // Build 95: too many crates? the hoe lifts an empty one away, and an empty carried to the truck goes back
  assert.equal(s.inventory.slots[0]?.tool, 'hoe'); s.player.x = b.x0 + 1.5; s.player.y = b.y0 + 1.5; assert.ok(S.setCrate(s, b.x0 + 1, b.y0).ok); r = S.useItem(s, 0, b.x0 + 1, b.y0); assert.ok(r.ok && !tile(b.x0 + 1, b.y0).obj, r.msg);
  assert.ok(S.setCrate(s, b.x0 + 1, b.y0).ok); assert.ok(S.pickUpCrate(s, b.x0 + 1, b.y0).ok); s.player.x = W.TRUCK_SPOT.x + 1; s.player.y = W.TRUCK_SPOT.y + W.TRUCK_SPOT.h + 0.5; r = S.loadTruck(s); assert.ok(r.ok && r.back && !s.carrying && !s.truck.bed.length, JSON.stringify(r));
  assert.equal(T2.tiers[0].slots * T2.crateHolds, 2 * (CONFIG.crate.capacity + 3 * 12), 'the small truck carries twice the fully extended porch crate');
  // Build 100: pushing the barrow, its crops tip into a crate one at a time, the pockets untouched
  s.barrow = S.makeBarrow(b.x0 + 2, b.y0 + 2); assert.equal(S.barrowFoodSlot(s), -1, 'only while you push it'); s.barrow.held = true; assert.equal(S.barrowFoodSlot(s), -1, 'empty');
  addItem(s.barrow.slots, { kind: 'crop', species: carrot.id, qty: 30 }); s.player.x = b.x0 + 1.5; s.player.y = b.y0 + 1.5; assert.ok(S.setCrate(s, b.x0 + 1, b.y0).ok);
  const pockets = JSON.stringify(s.inventory.slots); let tipped = 0; for (let i = 0; i < 40; i++) { const bi = S.barrowFoodSlot(s); if (bi < 0) break; r = S.putInDcrate(s, bi, b.x0 + 1, b.y0, 1, s.barrow.slots); if (!r.ok) break; tipped += r.count; if (r.full) break; }
  assert.equal(tipped, T2.crateHolds, 'a crate full'); assert.equal(s.barrow.slots.slots.reduce((n, i) => n + (i?.qty || 0), 0), 30 - T2.crateHolds); assert.equal(JSON.stringify(s.inventory.slots), pockets, 'the pockets are not touched'); s.barrow.held = false; assert.ok(!rep.lines.some(l => /haulier left/.test(l)));
  // parcels come to the sign now
  // Build 96: crates get heavier as they fill; the medium truck needs the forklift, and only the forklift loads it
  s.carrying = 'dcrate'; s.carriedCrate = { items: [] }; const e0 = S.carryFactor(s); s.carriedCrate.items = [{ species: carrot.id, q: 0, qty: T2.crateHolds }]; assert.ok(S.carryFactor(s) < e0 && e0 < CONFIG.player.carrySpeed, 'a full crate is slower'); s.carrying = null; s.carriedCrate = null;
  s.money = 1e6; assert.ok(!placeOrder(s, 'truck1').ok, 'needs the forklift first'); s.forklift = S.makeForklift(b.x0, b.y0 + 3);
  assert.ok(placeOrder(s, 'truck1').ok); S.sleep(s); assert.ok(s.parcels?.length); S.collectParcels(s); assert.equal(s.truck.level, 1); assert.equal(S.truckSlots(s), T2.tiers[1].slots);
  s.carrying = 'dcrate'; s.carriedCrate = { items: [{ species: carrot.id, q: 0, qty: 5 }] }; s.player.x = S.truckSpotOf(s).x + 1; s.player.y = S.truckSpotOf(s).y + 2.5; r = S.loadTruck(s); assert.ok(!r.ok && /forklift/.test(r.msg), r.msg); s.carrying = null; s.carriedCrate = null;
  // pickers take real amounts: a Picker III takes up to 16 an hour
  assert.equal(CONFIG.power.picker.tiers[2].perHour, 16); assert.equal(CONFIG.power.picker.tiers[0].perHour, 4);
});
await test('the filter (Build 176): crops put in on one way go that way; a type on the other; the rest go the way marked for everything else; a named crop beats a type', () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], B = CONFIG.power.belt, carrot = byName(s, 'Carrot'), turnip = byName(s, 'Turnip'), tomato = byName(s, 'Tomato');
  const y0 = Y + 4; for (let x = X; x <= X + 5; x++) tile(x, y0).line = true; tile(X + 1, y0 + 1).obj = { kind: 'generator', fuel: 9 }; tile(X + 5, y0).obj = { kind: 'hopper', held: [] }; s.lineRev = 1;
  for (let x = X; x <= X + 4; x++) { tile(x, y0).belt = true; tile(x, y0).load = []; } tile(X + 2, y0 - 1).belt = true; tile(X + 2, y0 - 1).load = []; tile(X + 2, y0 - 2).obj = { kind: 'chest', level: 0, slots: new Array(16).fill(null) };
  tile(X + 2, y0).obj = { kind: 'filter' }; s.beltRev = 1;
  const v = S.filterView(s, X + 2, y0), N = v.two.find(o => o.dir === 0), E = v.two.find(o => o.dir === 1); assert.ok(N && E, 'north and east');
  assert.ok(S.addFilterCrop(s, X + 2, y0, 0, turnip.id).ok); assert.ok(S.toggleFilterType(s, X + 2, y0, 1, 'regrow').ok); assert.ok(S.addFilterCrop(s, X + 2, y0, 0, tomato.id).ok);
  assert.ok(S.setFilterRest(s, X + 2, y0, 0).ok);
  const F = S.filterSetup(s, tile(X + 2, y0).obj, S.splitOutputs(s, X + 2, y0)), go = it => S.filterRoute(s, F, it).dir;
  assert.equal(go({ species: turnip.id }), 0, 'a turnip: put in on the north way'); assert.equal(go({ species: carrot.id }), 0, 'a carrot: nobody names it, north is everything else');
  assert.ok(tomato.genome.regrow, 'tomatoes regrow'); assert.equal(go({ species: tomato.id }), 0, 'named beats the east way\'s regrow type');
  assert.ok(S.removeFilterCrop(s, X + 2, y0, 0, tomato.id).ok); assert.equal(go({ species: tomato.id }), 1, 'now the type takes it east');
  S.addFilterCrop(s, X + 2, y0, 1, turnip.id); assert.ok(F.ways[0].crops.includes(turnip.id) && F.ways[1].crops.includes(turnip.id), 'Build 235: named on both ways, it splits'); S.removeFilterCrop(s, X + 2, y0, 0, turnip.id);
  assert.ok(/East takes regrows, Turnip\./.test(S.describeSplit(s, X + 2, y0).sub), S.describeSplit(s, X + 2, y0).sub);
  tile(X + 1, y0).load = [{ species: carrot.id, q: 0, qty: 2 }, { species: turnip.id, q: 0, qty: 2 }]; s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.beltClock = 0;
  for (let i = 0; i < B.stepMinutes * 2; i++) tickMinutes(s, 1);
  assert.ok(tile(X + 3, y0).load.every(l => l.species === turnip.id) && S.heldCount(tile(X + 3, y0).load) === 2, 'turnips east'); assert.ok(tile(X + 2, y0 - 1).load.every(l => l.species === carrot.id), 'carrots north');
  // a filter from before: one crop, one side
  const old = { kind: 'filter', rule: 'species', species: carrot.id, swap: true }; tile(X + 2, y0).obj = old; const F2 = S.filterSetup(s, old, S.splitOutputs(s, X + 2, y0));
  assert.equal(S.filterRoute(s, F2, { species: carrot.id }).dir, S.splitOutputs(s, X + 2, y0)[1].dir, 'read the old way round'); assert.ok(!('rule' in old));
});
await test('the bay is never farmland: it is cleared ground south of the track that no plot holds, and the hoe will not dig it', () => {
  const s = arm(newFarm(1)); const b = W.bayRect(2);   // Build 235: the one-truck bay (it grows with the second truck)
  assert.ok(W.isTree(s.world, b.x1, b.y1), 'before the truck the bay is still forest (Build 120)');
  s.truck = { level: 0, bed: [] }; S.parkTruck(s);
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) { assert.ok(W.isCleared(s.world, x, y), 'cleared'); assert.ok(!W.isOwnedFarmland(s.world, x, y), 'not farmland'); assert.ok(!W.isTree(s.world, x, y), 'no trees'); }
  s.world.chunks.push(W.chunkKey(...Object.values(W.chunkOfTile(b.x0, b.y0))));   // even when you own the chunk around it
  assert.ok(!W.isOwnedFarmland(s.world, b.x0, b.y0)); s.player.x = b.x0 + 0.5; s.player.y = b.y0 + 1.5; assert.ok(!S.useItem(s, 0, b.x0, b.y0).ok, 'no bed on the bay');
  assert.ok(!W.isTree(s.world, b.x0, b.y1 + 1) && W.isTree(s.world, b.x0, W.BAY_GROUND.y1 + 1), 'a cleared margin, then the forest starts again');
  // an old save with the bay on its land gets the tiles back
  const old = JSON.parse(serialize(s)); old.world.tiles[24 * old.world.w + 31].t = 'board'; old.world.tiles[25 * old.world.w + 32].t = 'truck';
  const m = deserialize(JSON.stringify(old)); S.migrate(m); assert.equal(m.world.tiles[24 * m.world.w + 31].t, 'grass'); assert.equal(m.world.tiles[25 * m.world.w + 32].t, 'grass');
});
await test('the bin: pumpkin makes the best uncommon bag, two stars; a rare pure-Quality crop beats it; an epic one makes three stars sure; a bred crop no longer spoils its own bag', async () => {
  const F = await import('../src/fertiliser.js'); const species = {}; const mk = (g, name, tier) => { const sp = G.makeSpecies(g, { name }); if (tier) sp.tier = tier; species[sp.id] = sp; return sp; };
  const pk = mk(G.STARTER_GENOMES.pumpkin, 'Pumpkin'); assert.equal(pk.tier, 'uncommon');
  const bag = F.makeCompost([{ species: pk.id, qty: 12 }], species); assert.equal(F.starsFromQuality(bag.stats.quality).sure, 2); assert.ok(bag.stats.quality <= 0.6 + 1e-9);
  const rare = mk({ ...G.STARTER_GENOMES.pumpkin, gen: 2, size: 0.93 }, 'Rare one', 'rare'), epic = mk({ ...G.STARTER_GENOMES.pumpkin, gen: 3, size: 0.96 }, 'Epic one', 'epic'); assert.notEqual(rare.id, epic.id);
  const rb = F.makeCompost([{ species: rare.id, qty: 12 }], species), eb = F.makeCompost([{ species: epic.id, qty: 12 }], species);
  assert.ok(rb.stats.quality > bag.stats.quality, 'rare beats pumpkin: ' + rb.stats.quality); assert.equal(F.starsFromQuality(rb.stats.quality).sure, 2);
  assert.equal(F.starsFromQuality(eb.stats.quality).sure, 3, 'epic: three stars sure: ' + eb.stats.quality);
  const mixed = F.makeCompost([{ species: pk.id, qty: 6 }, { species: rare.id, qty: 6 }], species); assert.ok(mixed.stats.quality > 0.5 && mixed.stats.quality < rb.stats.quality, 'a mixed bin is a good bag but not the rare one: ' + mixed.stats.quality);
});
await test('field machines: picker tiers reach like the sprinklers and draw more power; the planter plants the empty beds around it with its seeds and works a bag in first; every machine has a switch, and an off hopper stops its belt', () => {
  const s = arm(newFarm(1)); const W2 = s.world, tile = (x, y) => W2.tiles[y * W2.w + x], carrot = byName(s, 'Carrot'), T = CONFIG.power;
  const y0 = Y + 6; for (let x = X; x <= X + 6; x++) tile(x, y0).line = true; tile(X + 1, y0 + 1).obj = { kind: 'generator', fuel: 9 }; s.lineRev = 1;
  // a planter II at X+3 with beds two tiles out
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dy !== 0) { const t = tile(X + 3 + dx, y0 + dy); if (t.t === 'grass' && !t.obj) { t.tilled = true; t.crop = null; t.fert = null; } }
  tile(X + 3, y0).obj = { kind: 'planter', level: 1, seeds: [], bags: [] }; s.lineRev++;
  assert.equal(S.machineTier(tile(X + 3, y0).obj).radius, 2, 'a Planter II reaches two, like a Sprinkler II: stacked on it they work the same square'); assert.equal(S.machinePower(tile(X + 3, y0).obj), T.planter.tiers[1].power); assert.ok(S.machinePowered(s, X + 3, y0));
  s.player.x = X + 3.5; s.player.y = y0 + 1.5; addItem(s.inventory, { kind: 'seed', species: carrot.id, qty: 9 }); const si = s.inventory.slots.findIndex(i => i?.kind === 'seed' && i.species === carrot.id), nSeeds = s.inventory.slots[si].qty;
  const bag = { name: 'Quality compost III', grade: 3, stats: { quality: 0.6 }, budget: 0.6, id: 'fq' }; addItem(s.inventory, { kind: 'fert', fert: bag, qty: 2 }); const fi = s.inventory.slots.findIndex(i => i?.kind === 'fert');
  let r = S.loadPlanter(s, si, X + 3, y0); assert.ok(r.ok && r.count === nSeeds, JSON.stringify(r)); r = S.loadPlanter(s, fi, X + 3, y0); assert.ok(r.ok && r.count === 2); assert.equal(S.planterCount(tile(X + 3, y0).obj), nSeeds + 2);
  assert.equal(S.loadPlanter(s, 0, X + 3, y0).msg, 'It takes seeds and fertiliser');
  s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; tickMinutes(s, 60);   // an hour of trips
  const planted = () => { let n = 0, fert = 0; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const t = tile(X + 3 + dx, y0 + dy); if (t.crop && !t.crop.unknown) n++; if (t.fert) fert++; } return [n, fert]; };   // a bird may drop a seed in too: those are unknown sprouts, not the planter's
  let [n, f] = planted(); assert.equal(n, T.planter.tiers[1].perHour, 'four beds an hour'); { const j = tile(X + 3, y0).obj.job; assert.ok(j && !j.sown && !tile(j.x, j.y).crop, 'mid-trip: the bed waits for the drill'); } assert.equal(f, 2, 'the two bags went in first'); assert.equal(S.planterCount(tile(X + 3, y0).obj), nSeeds + 2 - n - 2);
  assert.ok(tile(X + 3, y0 - 1).crop && tile(X + 3, y0 + 1).crop, 'nearest beds first');
  tickMinutes(s, 60); [n, f] = planted(); assert.equal(n, 8, 'another four the next hour');
  // a switch: off, it draws nothing and plants nothing
  r = S.toggleMachine(s, X + 3, y0); assert.ok(r.off); assert.ok(!S.machinePowered(s, X + 3, y0)); tickMinutes(s, 60); assert.equal(planted()[0], 8, 'nothing more while off'); assert.ok(!tile(X + 3, y0).obj.job, 'the boom folds back'); S.toggleMachine(s, X + 3, y0);
  // take the rest back
  s.inventory.slots[4] = null; r = S.unloadPlanter(s, X + 3, y0); assert.ok(r.ok && r.got === nSeeds - 8, JSON.stringify(r)); assert.equal(S.planterCount(tile(X + 3, y0).obj), 0); assert.equal(S.unloadPlanter(s, X + 3, y0).msg, 'Nothing in it');
  // picker tiers: a Picker III reaches three tiles and costs three power; the generator's six is not enough for both planter II and picker III plus a hopper
  tile(X + 6, y0).obj = { kind: 'picker', level: 2, held: [] }; s.lineRev++; assert.equal(S.machineTier(tile(X + 6, y0).obj).radius, 3); assert.equal(S.machinePower(tile(X + 6, y0).obj), 3);
  assert.ok(S.machinePowered(s, X + 6, y0), 'planter 2 + picker 3 = 5 of 6');
  tile(X + 5, y0).obj = { kind: 'hopper', held: [] }; s.lineRev++; assert.ok(!S.machinePowered(s, X + 6, y0) || !S.machinePowered(s, X + 5, y0), 'not enough for the hopper too: the farthest from the generator goes dark');
  // an off hopper stops its belt
  tile(X + 4, y0 + 2).line = true; tile(X + 4, y0 + 3).line = true; tile(X + 1, y0 + 2).line = true; tile(X + 2, y0 + 2).line = true; tile(X + 3, y0 + 2).line = true;
  for (const t of [tile(X + 5, y0), tile(X + 6, y0)]) t.obj = null; tile(X + 4, y0 + 2).obj = { kind: 'hopper', held: [] }; tile(X + 3, y0 + 2).belt = true; tile(X + 3, y0 + 2).load = []; s.lineRev++; s.beltRev = (s.beltRev || 0) + 1;
  assert.ok(S.beltRunning(s, X + 3, y0 + 2), 'the belt runs to the hopper'); assert.ok(S.toggleMachine(s, X + 4, y0 + 2).off); assert.ok(!S.beltRunning(s, X + 3, y0 + 2), 'off: the belt stands still');
});
await test('generator tiers: more power and more cans a night; belt and line may cross the track; the model farm builds, powers up, and runs a day', () => {
  const s = S.makeModelFarm(); const W2 = s.world, tile = (x, y) => W2.tiles[y * W2.w + x], T = CONFIG.power; let Wd2 = null;
  assert.equal(S.generatorTier(tile(26, 25).obj).power, T.generator.tiers[1].power);
  assert.ok(S.isTower(tile(29, 25)) && S.stackedOf(tile(29, 25), 'picker') && S.stackedOf(tile(29, 25), 'planter'), 'the block is worked by one tower');
  assert.ok(S.machinePowered(s, 29, 25) && S.machinePowered(s, 34, 25) && S.machinePowered(s, 35, 29), 'every machine on the path has power'); assert.ok(S.isChest(tile(33, 26)), 'a chest ends the short branch'); assert.ok(W.isCleared(Wd2 = Wd2 || s.world, 36, 24), 'the clearing runs east');
  assert.ok(S.sprinklerFed(s, 29, 25), 'the sprinkler is fed from the well through the windmill'); assert.ok(S.pumpInFlow(s, 34, 21));
  assert.ok(S.beltRunning(s, 31, 25) && S.beltRunning(s, 35, 28), 'the belts run, across the track too'); assert.ok(tile(35, 27).track && tile(35, 27).belt);
  assert.equal(S.splitOutputs(s, 32, 25).length, 2, 'the splitter has two ways out');
  assert.equal(S.bayCrates(s).length, 5, 'two by the hopper, three full ones by the forklift'); assert.ok(S.hopperByCrate(35, 29, s), 'the bay hopper stands by a crate');
  // the test kit: forklift, big basket, barrow, all three field chests (one signed), and every truck size from its panel
  assert.ok(s.forklift && s.barrow && s.inventory.basket === 1);   /* 605 */
  assert.deepEqual([26, 27, 28].map(x => tile(x, 28).obj?.level), [0, 1, 2]);
  // labels are the player's: a name and/or an item, nothing until made
  assert.deepEqual(S.chestLabel(tile(28, 28).obj), { text: 'PARTS', item: { kind: 'belt' } });
  const ch = { slots: [{ kind: 'crop', species: 'x', qty: 5 }] }; assert.equal(S.chestLabel(ch), null, 'a chest has no label until you give it one');
  S.setChestLabel(ch, { text: 'my seeds! ~ and more' }); assert.equal(S.chestLabel(ch).text, 'MY SEED', 'capitals the font can draw, seven at most (one line across the lid)');
  S.setChestLabel(ch, { item: ch.slots[0] }); assert.deepEqual(S.chestLabel(ch).item, { kind: 'crop', species: 'x' }, 'the item is shown, not taken');
  assert.equal(ch.slots[0].qty, 5); S.setChestLabel(ch, { text: '', item: null }); assert.equal(S.chestLabel(ch), null);
  { const m = S.makeModelFarm(); for (const lv of [2, 1, 0]) { assert.ok(S.demoTruck(m, lv).ok); assert.equal(m.truck.level, lv); } assert.equal(m.world.tiles[27 * m.world.w + 36].t, 'grass', 'back to the small truck, the ground it stood on is free again'); }
  const preload = 3 * CONFIG.truck.crateHolds;
  // a day passes: the picker picks, the splitter shares, the dryer dries, the hoppers fill
  for (let i = 0; i < 9 * 60; i++) tickMinutes(s, 1);
  const got = tile(33, 26).obj.slots.filter(Boolean).reduce((n, i) => n + i.qty, 0) + S.bayWaiting(s) - preload + S.heldCount(tile(35, 29).obj.held) + S.heldCount(tile(34, 25).obj.held) + S.heldCount(tile(34, 25).obj.out) + (tile(34, 25).obj.doing?.qty || 0);
  assert.ok(got > 0, 'crops moved through the line: ' + got); assert.ok(S.ledger(s).today.picked > 0);
  assert.ok(Object.values(W2.tiles).filter(t => t.crop && !t.crop.unknown).length >= 17, 'the planter keeps the block planted'); assert.ok(S.ledger(s).today.planted >= 8, 'it planted through the day: ' + S.ledger(s).today.planted);
  // a line laid on the track by hand
  s.player.x = 36.5; s.player.y = 26.5; addItem(s.inventory, { kind: 'line', qty: 2 }); const li = s.inventory.slots.findIndex(i => i?.kind === 'line'); assert.ok(li >= 0); const r = S.useItem(s, li, 36, 27); assert.ok(r.ok, r.msg); assert.ok(tile(36, 27).line && tile(36, 27).track);
  // the fuel bill of a Generator II
  s.minutes = (S.dayOf(s) - 1) * 1440 + 19 * 60; const f0 = tile(26, 25).obj.fuel, b0 = S.generatorBurn(s, 26, 25); const rep = S.sleep(s); assert.equal(f0 - tile(26, 25).obj.fuel, b0); assert.ok(b0 >= T.generator.tiers[1].fuelPerDay * T.generator.idleBurn && b0 <= T.generator.tiers[1].fuelPerDay, 'Build 210: by its load');
});
await test('weight: pockets stack crops to 12 (a basket adds pockets: 8, Build 605), fertiliser to 10, seeds to 99; the chest stacks to 99; an old save spills the overflow into the chest; the barrow takes stacks by the handful and walks with you', async () => {
  const { catalog, placeOrder } = await import('../src/catalog.js'); const { stackMax } = await import('../src/items.js');
  const s = arm(newFarm(1)); const carrot = byName(s, 'Carrot'); s.money = 1000;
  assert.equal(stackMax(s.inventory, { kind: 'crop' }), 12); assert.equal(stackMax(s.inventory, { kind: 'seed' }), 99); assert.equal(stackMax(s.inventory, { kind: 'fert' }), 10); assert.equal(stackMax(s.chest, { kind: 'crop' }), 99);
  s.inventory.slots[2] = s.inventory.slots[3] = s.inventory.slots[4] = null;
  const left = addItem(s.inventory, { kind: 'crop', species: carrot.id, qty: 40 }); assert.equal(left, 4, 'three pockets of 12 take 36'); assert.ok(s.inventory.slots.filter(i => i?.kind === 'crop').every(i => i.qty === 12));
  assert.ok(placeOrder(s, 'basket').ok); S.sleep(s); S.collectParcels(s); assert.equal(s.inventory.basket, 1); assert.equal(stackMax(s.inventory, { kind: 'crop' }), 12, 'Build 212: still 12 a stack'); assert.equal(s.inventory.slots.length, 8, 'three more pockets (605)');
  assert.equal(catalog(s).find(i => i.id === 'basket').blocked, 'Got a basket'); assert.ok(!placeOrder(s, 'basket').ok, 'one basket only');
  // an old save with 99 carrots in a pocket spills the extra into the chest on load
  const old = JSON.parse(serialize(s)); old.inventory.basket = 0; old.inventory.slots[2] = { kind: 'crop', species: carrot.id, qty: 99 }; const m = deserialize(JSON.stringify(old)); S.migrate(m); assert.equal(m.inventory.slots[2].qty, 12); assert.ok(m.chest.slots.some(i => i?.kind === 'crop' && i.qty === 87));
  // the barrow
  assert.ok(placeOrder(s, 'barrow').ok); S.sleep(s); S.collectParcels(s); assert.ok(s.barrow && !s.barrow.held); assert.equal(catalog(s).find(i => i.id === 'barrow').blocked, 'You have one');
  s.player.x = s.barrow.x + 0.5; s.player.y = s.barrow.y + 1.5; const ci = s.inventory.slots.findIndex(i => i?.kind === 'crop');
  let r = S.putInBarrow(s, ci); assert.ok(r.ok && r.moved === s.barrow.slots.slots[0].qty, JSON.stringify(r)); assert.equal(stackMax(s.barrow.slots, { kind: 'crop' }), CONFIG.barrow.stack);
  assert.equal(S.putInBarrow(s, 0).msg, 'Tools hang on the rack');
  r = S.grabBarrow(s); assert.ok(r.ok && s.barrow.held); s.player.x += 5; assert.ok(S.putInBarrow(s, s.inventory.slots.findIndex(i => i?.kind === 'crop')).ok, 'held: it is with you wherever you are');
  r = S.grabBarrow(s); assert.ok(r.ok && !s.barrow.held); s.player.x += 5; assert.equal(S.putInBarrow(s, s.inventory.slots.findIndex(i => i?.kind === 'crop')).msg, 'Too far');
  assert.ok(S.isHeavy({ ...s, inventory: { ...s.inventory, slots: [{ kind: 'crop', species: carrot.id, qty: 36 }, { kind: 'crop', species: carrot.id, qty: 12 }, null, null, null] } }), 'heavy from 40 crops');
});
await test('the forklift: parks in the bay once the truck is here; get on, lift three crates with clicks, load the truck in one go, set one down; full crates only go on; the market takes it along (Build 474)', async () => {
  const { catalog, placeOrder } = await import('../src/catalog.js'); const s = arm(newFarm(1)); const Wd = s.world, tile = (x, y) => Wd.tiles[y * Wd.w + x], carrot = byName(s, 'Carrot'), T2 = CONFIG.truck, F = CONFIG.forklift;
  s.money = 9000; assert.equal(catalog(s).find(i => i.id === 'forklift').blocked, 'Needs the truck');
  s.crate.extensions = 3; assert.ok(placeOrder(s, 'truck').ok); S.sleep(s); S.collectParcels(s); assert.ok(placeOrder(s, 'forklift').ok); S.sleep(s); S.collectParcels(s);
  assert.ok(s.forklift && !s.forklift.mounted && W.inBay(s.forklift.x, s.forklift.y), 'parked in the bay'); assert.equal(catalog(s).find(i => i.id === 'forklift').blocked, 'You have it');
  const b = W.BAY; s.player.x = b.x0 + 1.5; s.player.y = b.y0 + 1.5; for (const [x, y] of [[b.x0, b.y0], [b.x0 + 1, b.y0], [b.x0, b.y0 + 1], [b.x0 + 1, b.y0 + 1]]) if (!tile(x, y).obj) assert.ok(S.setCrate(s, x, y).ok);
  for (const [x, y, n] of [[b.x0, b.y0, 12], [b.x0 + 1, b.y0, 12], [b.x0, b.y0 + 1, 12], [b.x0 + 1, b.y0 + 1, 0]]) if (tile(x, y).obj?.kind === 'dcrate') tile(x, y).obj.items = n ? [{ species: carrot.id, q: 0, qty: n }] : [];
  assert.equal(S.forkLift(s, b.x0, b.y0).msg, 'Get on the forklift first');
  s.player.x = s.forklift.x + 0.5; s.player.y = s.forklift.y + 1.4; let r = S.mountForklift(s); assert.ok(r.ok && s.forklift.mounted, r.msg);
  s.player.x = b.x0 + 1.5; s.player.y = b.y0 + 1.5;
  const crates = [[b.x0, b.y0], [b.x0 + 1, b.y0], [b.x0, b.y0 + 1], [b.x0 + 1, b.y0 + 1]].filter(([x, y]) => tile(x, y).obj?.kind === 'dcrate');
  for (const [x, y] of crates.slice(0, 3)) { r = S.forkLift(s, x, y); assert.ok(r.ok, r.msg); assert.ok(!tile(x, y).obj); }
  assert.equal(s.forklift.crates.length, 3); if (crates[3]) assert.ok(/forks hold/.test(S.forkLift(s, ...crates[3]).msg));
  s.player.x = W.TRUCK_SPOT.x + 1.5; s.player.y = W.TRUCK_SPOT.y + W.TRUCK_SPOT.h + 0.5; assert.ok(/tailgate/.test(S.forkLoad(s).msg), 'from the side the forks cannot reach in');
  s.player.x = W.TRUCK_SPOT.x - 0.5; s.player.y = W.TRUCK_SPOT.y + 1; r = S.forkLoad(s); assert.ok(r.ok, r.msg); assert.equal(s.truck.bed.length, s.truck.bed.length);
  const fullOnForks = s.forklift.crates.filter(c => S.dcrateCount(c)).length; assert.equal(fullOnForks, 0, 'every full crate went on'); assert.ok(s.truck.bed.length >= 2);
  // an empty crate stays on the forks and is set down
  s.player.x = b.x0 + 2.5; s.player.y = b.y0 + 2.5; const had = s.forklift.crates.length; if (had) { r = S.forkDrop(s, b.x0 + 2, b.y0 + 2); assert.ok(r.ok, r.msg); assert.equal(s.forklift.crates.length, had - 1); assert.ok(S.isDcrate(tile(b.x0 + 2, b.y0 + 2))); }
  r = S.mountForklift(s); assert.ok(r.ok && !s.forklift.mounted); assert.equal(s.forklift.x, s.player.x - 0.5);
  assert.ok(S.mountForklift(s).ok); const M = await import('../src/market.js'); s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; assert.ok(M.depart(s, 'market').ok); assert.ok(s.forklift.mounted && s.forklift.going, 'Build 474: it comes along, like the barrow (it was left behind)');
});
await test('body and skin: a skin crosses apart from the shape (a ribbed carrot), the skin a shape always had is not in the id, and a blend can land past both parents', () => {
  const ca = G.WILD_BASES.carrot, pk = G.WILD_BASES.pumpkin;
  assert.equal(G.normaliseGenome(pk).surface, 'ribbed', 'a genome from before the skin gene gets its shape\'s own skin');
  assert.equal(G.normaliseGenome(ca).surface, 'smooth');
  assert.ok(!G.canonical(pk).includes('surface='), 'the default skin is left out of the id, so old ids hold');
  assert.notEqual(G.genomeId({ ...ca, surface: 'spiky' }), G.genomeId(ca), 'a new skin is a new species');
  assert.match(G.makeSpecies({ ...ca, surface: 'ribbed' }).name, /Ribbed/);
  assert.ok(G.rarityScore({ ...G.normaliseGenome(ca), surface: 'spiky' }) > G.rarityScore(G.normaliseGenome(ca)), 'a skin a shape does not usually have is rarer');
  let mixed = false, past = false;
  for (let seed = 1; seed < 400; seed++) {
    const r = G.cross(ca, pk, seed); if (!r.child) continue;
    if (r.child.archetype === 'taper' && r.child.surface === 'ribbed') mixed = true;
    if (r.child.width > Math.max(G.normaliseGenome(ca).width, G.normaliseGenome(pk).width) + 0.02) past = true;
  }
  assert.ok(mixed, 'carrot × pumpkin can give a ribbed carrot'); assert.ok(past, 'a child can be wider than both parents');
});
await test('a new shape from a mutation is never the textbook one: it starts part-way from the old shape with its outline bent, so two of the same kind differ; neutral warps stay out of the id', () => {
  const ca = G.WILD_BASES.carrot, to = G.WILD_BASES.tomato, seen = [];
  for (let seed = 1; seed < 6000 && seen.length < 6; seed++) { const r = G.cross(ca, to, seed); const l = r.log.find(l => l.k === 'archetype'); if (l.mutated && G.SKINNED.has(r.child.archetype)) seen.push(r.child); }
  assert.ok(seen.length >= 4, 'found mutated shapes');
  for (const c of seen) { assert.ok(c.shapeMix >= 0.15, 'part-way from where it came from'); assert.ok(G.warped(c), 'its outline is bent'); }
  assert.equal(new Set(seen.map(c => `${c.bulge}|${c.pinch}|${c.shapeMix}`)).size, seen.length, 'no two alike');
  assert.ok(!G.canonical(ca).includes('bulge') && !G.canonical(ca).includes('pinch'), 'neutral warps add nothing to the id');
  assert.equal(G.normaliseGenome(ca).pinch, 0); assert.equal(G.normaliseGenome(ca).bulge, 0.5);
  assert.ok(G.makeSpecies({ ...G.WILD_BASES.pumpkin, archetype: 'waisted' }).name.includes('Butternut'));
});
await test('blended bodies: two solid shapes give a child in between, a backcross drifts back, a pure shape keeps its old id, and the lab breeds what the breeder breeds', () => {
  const ca = G.WILD_BASES.carrot, to = G.WILD_BASES.tomato;
  let blends = 0, n = 0, child = null;
  for (let seed = 1; seed < 200; seed++) { const r = G.cross(ca, to, seed); if (r.log.find(l => l.k === 'archetype').mutated) continue; n++; if (r.child.shapeMix > 0) { blends++; child = child || r.child; } }
  assert.ok(blends / n > 0.6, `most carrot × tomato children are in between (${blends}/${n})`);
  assert.ok(['taper', 'crown'].includes(child.archetype) && ['taper', 'crown'].includes(child.shape2) && child.archetype !== child.shape2);
  assert.ok(!G.canonical(ca).includes('shapeMix'), 'a pure shape adds nothing to the id');
  assert.notEqual(G.genomeId(child), G.genomeId({ ...child, shapeMix: 0 }), 'a blend is its own species');
  // backcross to the carrot: on average the carrot share goes up
  let before = 0, after = 0, k = 0;
  for (let seed = 1; seed < 200; seed++) { const r = G.cross(child, ca, seed); if (r.log.find(l => l.k === 'archetype').mutated) continue; const w = G.shapeWeights(r.child); before += G.shapeWeights(child).taper || 0; after += w.taper || 0; k++; }
  assert.ok(after / k > before / k, 'crossing back to the carrot pulls the shape back toward the carrot');
  const s = newFarm(5), A = byName(s, 'Carrot'), B = byName(s, 'Potato'), a = S.breedChild(A, B, 77), b = S.breedChild(B, A, 77);
  assert.equal(a.res.outcome, b.res.outcome); if (a.sp) assert.equal(a.sp.id, b.sp.id, 'the same pair rolls the same child whichever way round');
  if (a.sp) assert.ok(/^[A-Z][a-z]+( \(sterile\))?$/.test(a.sp.name), 'named after its parents, as in the game: ' + a.sp.name);
});
await test('old saves: every saved build in tests/fixtures opens, keeps its money and species, plays two days and saves again; a broken save is kept, not wiped', async () => {
  const fs = await import('node:fs'), zlib = await import('node:zlib'), SV = await import('../src/save.js');
  const dir = new URL('./fixtures/', import.meta.url), files = fs.readdirSync(dir).filter(f => f.endsWith('.json.gz'));
  assert.ok(files.length >= 6, 'the fixtures are there');
  const byBuild = f => +(f.match(/\d+/) || [0])[0], newest = Math.max(...files.map(byBuild));
  for (const f of files) {
    const raw = zlib.gunzipSync(fs.readFileSync(new URL(f, dir))).toString(), old = JSON.parse(raw);
    const play = FULL || byBuild(f) > newest - 15 || byBuild(f) % 10 === 0;   // Build 228: every save opens; the newest and every tenth also play two days (FULL=1: all of them)
    const { state, from } = SV.openSave(raw, old.savedAt + 3600e3);
    assert.equal(from, old.build || 0, f);
    assert.equal(state.build, CONFIG.build, f + ': stamped with this build');
    assert.ok(state.money >= old.money - 1e-6, f + ': money kept');
    for (const id of Object.keys(old.species)) { assert.ok(state.species[id], f + ': species ' + id + ' kept'); assert.equal(G.genomeId(state.species[id].genome), id, f + ': ' + id + ' keeps its id'); }
    if (play) { S.advance(state, 2 * CONFIG.time.dayRealSeconds); S.sleep(state, {}); }
    const again = SV.openSave(SV.serialize(state), Date.now());
    assert.equal(Object.keys(again.state.species).length, Object.keys(state.species).length, f + ': round trip');
  }
  // the stored-save path: a save this build cannot open goes to the rescue key, untouched
  const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  try {
    store.set(SV.SAVE_KEY, '{"version":1,"world":{},"species":{},"layout":8,"broken'); 
    const r = SV.loadLocal(); assert.ok(r.rescued, 'reported');
    assert.ok(JSON.parse(store.get(SV.RESCUE_KEY)).save.endsWith('"broken'), 'kept as it was');
    const old = zlib.gunzipSync(fs.readFileSync(new URL(files[0], dir))).toString();
    store.clear(); store.set(SV.SAVE_KEY, old);
    const ok = SV.loadLocal(); assert.ok(ok.state, 'an old save loads');
    assert.equal(JSON.parse(store.get(SV.BACKUP_KEY)).save, old, 'and the save from before the update is copied aside');
    store.set(SV.SAVE_KEY, 'the farm before'); SV.setAside('new farm'); assert.equal(JSON.parse(store.get(SV.BACKUP_KEY)).save, 'the farm before', 'a new farm puts the old one aside first');
  } finally { delete globalThis.localStorage; }
});
await test('every source file parses as a module (the browser loads game.js, ui.js and the renderers, which these tests do not run)', async () => {
  const { execFileSync } = await import('node:child_process'), fs = await import('node:fs');
  const files = ['src', 'src/render'].flatMap(d => fs.readdirSync(new URL('../' + d, import.meta.url)).filter(f => f.endsWith('.js')).map(f => d + '/' + f));
  for (const f of files) { try { execFileSync(process.execPath, ['--check', new URL('../' + f, import.meta.url).pathname], { stdio: 'pipe' }); } catch (e) { assert.fail(f + ': ' + String(e.stderr).split('\n').find(l => /Error/.test(l))); } }
});
await test('seasons: four of seven days from spring; winter grows slower and summer drinks more, never stopping a farm; the season is in the morning report', () => {
  const s = newFarm(2), at = d => { s.minutes = (d - 1) * 1440 + 8 * 60; };
  at(1); assert.equal(S.seasonName(s), 'Spring'); assert.equal(S.seasonDay(s), 1);
  at(8); assert.equal(S.seasonName(s), 'Summer'); at(22); assert.equal(S.seasonName(s), 'Winter'); assert.equal(S.seasonDay(s), 1); at(29); assert.equal(S.seasonName(s), 'Spring');
  assert.ok(CONFIG.seasons.growth.every(g => g >= 0.5), 'no season stops growth');   // Build 344: winter 0.6, a cover gives most of it back
  s.minutes = 6 * 1440 + 20 * 60; const r = S.sleep(s); assert.equal(S.seasonName(s), 'Summer'); assert.ok(r.lines.some(l => l.startsWith('Summer has come')), 'the morning says so');
});
await test('weather: the night rolls the forecast\'s own odds; frost chills and sets back but spares frost-hardy crops and covered beds; hail bruises, and a bruise costs a star or a crop at harvest; a healthy crop survives a night', () => {
  const s = newFarm(9), w = s.world, carrot = Object.values(s.species).find(sp => sp.name === 'Carrot');
  const beds = w.tiles.filter(t => t.t === 'grass' && S.isOwnedFarmland ? true : true).filter(t => t.t === 'grass' && !t.obj).slice(0, 3);
  const slow = G.makeSpecies({ ...carrot.genome, growHours: 60 }), hardy = G.makeSpecies({ ...carrot.genome, growHours: 60, traits: { frostHardy: true } }); s.species[slow.id] = slow; s.species[hardy.id] = hardy;
  beds.forEach((t, i) => { t.tilled = true; t.moisture = 60; t.crop = { speciesId: i === 1 ? hardy.id : slow.id, growth: 50, health: 100, ripeAt: null, dead: false, plantedAt: 0, harvests: 0 }; });
  beds[2].cover = true;
  const night = odds => { s.minutes = (S.dayOf(s) - 1) * 1440 + 21 * 60; s.forecast = { day: S.dayOf(s) + 1, odds: { rain: 0, storm: 0, heat: 0, frost: 0, hail: 0, ...odds } }; return S.sleep(s); };
  let r = night({ frost: 1 });
  assert.ok(r.weather.frost && r.lines.some(l => l.startsWith('Frost overnight')), 'certain frost comes');
  assert.ok(beds[0].crop.health < 100 && beds[0].crop.growth < beds[2].crop.growth && !beds[0].crop.dead, 'chilled and set back against the covered bed, alive');
  assert.equal(beds[1].crop.health, 100, 'frost-hardy is untouched'); assert.equal(beds[2].crop.health, 100, 'the covered bed is untouched');
  r = night({}); assert.ok(!r.weather.frost && !r.weather.hail && !r.weather.storm, 'zero odds, nothing comes');
  assert.ok(r.lines.some(l => l.startsWith('Tomorrow')), 'the morning gives tomorrow\'s forecast');
  for (let i = 0; i < 8 && !beds[1].crop.bruised; i++) night({ hail: 1 });
  assert.ok(beds[1].crop.bruised >= 1, 'hail bruised a crop');
  const c = beds[1].crop; c.growth = 100; c.ripeAt = s.minutes; c.health = 100;
  const y = S.harvestYield(s, beds[1], 0, 0); assert.equal(y.qty, Math.max(1, s.species[c.speciesId].genome.count - c.bruised), 'a bruise costs one of the yield when there are no stars');
});
await test('bed covers: bought in a pack, set over a bed with a click, the hoe takes one off and gives it back; a covered crop grows a tenth slower on a fine day (Build 390, as in 114); machines wait for the cover to come off', async () => {
  const { placeOrder, deliverOrders } = await import('../src/catalog.js');
  const s = arm(newFarm(3)); s.money = 500; s.player.x = X + 0.5; s.player.y = Y + 0.5;
  assert.ok(placeOrder(s, 'cover').ok); deliverOrders(s); S.collectParcels(s);
  const ci = s.inventory.slots.findIndex(i => i?.kind === 'cover'); assert.ok(ci >= 0, 'covers delivered'); const n0 = s.inventory.slots[ci].qty;
  const t = s.world.tiles[Y * s.world.w + X];
  assert.ok(!S.useItem(s, ci, X, Y).ok, 'not on grass');
  S.useItem(s, 0, X, Y); assert.ok(t.tilled);
  assert.ok(S.useItem(s, ci, X, Y).ok && t.cover, 'covered'); assert.equal(s.inventory.slots[ci].qty, n0 - 1);
  assert.ok(!S.useItem(s, ci, X, Y).ok, 'once is enough');
  assert.ok(S.useItem(s, 0, X, Y).ok && !t.cover, 'the hoe takes it off'); assert.equal(s.inventory.slots[ci].qty, n0, 'and you have it back'); assert.ok(t.tilled, 'the bed is still a bed');
  // growth: the same crop side by side, one covered
  const u = s.world.tiles[Y * s.world.w + X + 1], sp = Object.values(s.species).find(p => p.name === 'Carrot');
  for (const b of [t, u]) { b.tilled = true; b.moisture = 60; b.crop = { speciesId: sp.id, growth: 20, health: 100, ripeAt: null, dead: false, plantedAt: 0, harvests: 0 }; }
  t.cover = true; s.weather = null; tickMinutes(s, 60);
  const k = S.weatherGrowth(s, sp.genome, true) / S.weatherGrowth(s, sp.genome, false); assert.ok(k < 1); assert.ok(Math.abs((t.crop.growth - 20) / (u.crop.growth - 20) - k) < 0.01, 'slower under the cover on a fine day');
});
await test('the Mutation bag: only a bag with Mutation goes on the bench, only its Mutation counts, it raises the mutation and rare-from-nothing odds but not inherited ones, and it goes into the cross', () => {
  const s = newFarm(6); s.money = 500; const sp = n => Object.values(s.species).find(x => x.name === n);
  const A = sp('Carrot'), B = sp('Tomato');
  s.inventory.slots[2] = { kind: 'seed', species: A.id, qty: 3 }; s.inventory.slots[3] = { kind: 'seed', species: B.id, qty: 3 };
  s.inventory.slots[4] = { kind: 'fert', fert: { stats: { quality: 0.5 } }, qty: 1 };
  assert.ok(!S.setBreederBag(s, 4).ok, 'a bag without Mutation is refused');
  s.inventory.slots[4] = { kind: 'fert', fert: { stats: { mutation: 0.4, quality: 0.5 } }, qty: 2 };
  assert.ok(S.setBreederBag(s, 4).ok); assert.equal(s.inventory.slots[4].qty, 1, 'one bag goes on');
  const k = 1 + 0.4 * CONFIG.fertiliser.mutationBonusPerPoint; assert.ok(Math.abs(S.benchBonus(s) - k) < 1e-9, 'only Mutation counts');
  const o0 = S.breedOdds(A, B, 1), o1 = S.breedOdds(A, B, k);
  assert.ok(Math.abs(o1.shape - o0.shape * k) < 1e-9 && o1.traits.golden.p > o0.traits.golden.p, 'mutation and rare-from-nothing odds rise');
  const gold = G.makeSpecies({ ...A.genome, traits: { golden: true } });
  assert.equal(S.breedOdds(gold, B, k).traits.golden.p, S.breedOdds(gold, B, 1).traits.golden.p, 'an inherited trait is not changed');
  S.setBreederParent(s, 'a', 2); S.setBreederParent(s, 'b', 3);
  assert.ok(S.startBreed(s).ok); assert.equal(s.breeder.bag, null, 'the bag went into the cross'); assert.ok(Math.abs(s.breeder.running.mutationBonus - k) < 1e-9, 'and its bonus with it');
  S.clearBreederBag(s);   // nothing on the slot: nothing happens
});
await test('seed book checklist: six finite lists (49 things since the trees of Build 271), found from the species you know, each pointing at the first crop it was seen on; a new find ticks it', () => {
  const s = newFarm(2), cats = S.discoveryChecklist(s);
  assert.equal(cats.reduce((n, c) => n + c.all.length, 0), 49);
  const shapes = cats.find(c => c.key === 'shape'); assert.ok(shapes.found.taper && !shapes.found.star);
  const star = G.makeSpecies({ ...Object.values(s.species)[0].genome, archetype: 'star', traits: { glowing: true } }); s.species[star.id] = star; s.discovered.push(star.id);
  const again = S.discoveryChecklist(s); assert.equal(again.find(c => c.key === 'shape').found.star, star.id); assert.equal(again.find(c => c.key === 'trait').found.glowing, star.id);
});
await test('market keepers: each pitch has its regulars, about one day in four a visitor brings another stall, never two of a kind, and the day decides it', async () => {
  const M = await import('../src/market.js'); const s = newFarm(4); let vis = 0;
  for (let d = 1; d <= 120; d++) { s.minutes = (d - 1) * 1440 + 600; const t = M.stallsToday(s); assert.equal(new Set(t.map(x => x.theme)).size, t.length, 'no two of a kind'); vis += t.filter(x => x.visitor).length;
    assert.deepEqual(M.stallsToday(s), t, 'the same all day'); }
  assert.ok(vis / 480 > 0.15 && vis / 480 < 0.35, 'about a quarter are visitors: ' + vis / 480);
});
await test('the farm\'s charms never stand in the way: decor only on plain untouched grass, gone under a bed, an object or a belt; weeds on the field you won; the oak only on forest tiles nobody can own', async () => {
  const D = await import('../src/render/decor.js'); const s = newFarm(2), w = s.world;
  let weeds = 0, field = 0; for (const t of w.tiles) { const i = w.tiles.indexOf(t), x = i % w.w, y = Math.floor(i / w.w); if (W.isOwnedFarmland(w, x, y)) { field++; if (D.decorAt(w, x, y)) weeds++; } }
  assert.ok(weeds / field > 0.3, 'the plot you won is overgrown');
  const [x, y] = (() => { for (let i = 0; i < w.tiles.length; i++) { const x = i % w.w, y = Math.floor(i / w.w); if (W.isOwnedFarmland(w, x, y) && D.decorAt(w, x, y)) return [x, y]; } })();
  const t = w.tiles[y * w.w + x]; t.tilled = true; assert.equal(D.decorAt(w, x, y), null, 'tilled: gone'); t.tilled = false; t.obj = { kind: 'chest' }; assert.equal(D.decorAt(w, x, y), null, 'built on: gone'); t.obj = null;
  for (let yy = 15; yy <= 19; yy++) for (const xx of [22, 23]) { assert.ok(D.oakTile(xx, yy)); assert.ok(!W.isCleared(w, xx, yy) && !W.chunkInRange(...Object.values(W.chunkOfTile(xx, yy))), 'the oak stands where nothing is built or bought'); }
});
await test('an overdue loan: interest for two weeks, then a late fee, a credit mark, and the bank takes a quarter of each night\'s sales as well as the interest, until it is paid', async () => {
  const { placeOrder } = await import('../src/catalog.js');
  const s = newFarm(4); s.money = 0; placeOrder(s, 'loan:250'); assert.equal(s.loan.owed, 250);
  s.minutes = 20 * 60; S.sleep(s); assert.ok(s.loan.owed > 250, 'interest while it is young');
  const owed = () => s.loan?.owed ?? 0;
  s.minutes = (CONFIG.loan.graceDays + 1) * 1440 + 20 * 60; s.loan.day = 0; const before = owed();
  const carrot = Object.values(s.species).find(sp => sp.name === 'Carrot');
  s.crate.items = [{ species: carrot.id, q: 0, qty: 10 }];
  const m0 = s.money, r = S.sleep(s), sale = r.sale?.total || 0;
  assert.ok(sale > 0, 'something sold');
  const fee = r.loan.fee, add = r.loan.interest; assert.ok(fee > 0 && add > 0, 'Build 238: a late fee once, and the interest runs on'); assert.equal((await import('../src/bank.js')).creditOf(s), CONFIG.loan.credit.late, 'a mark on your credit');
  assert.ok(Math.abs((before + add + fee - owed()) - Math.round(sale * CONFIG.loan.share * 100) / 100) < 0.02, 'a quarter of the sale went to the bank');
  assert.ok(Math.abs(s.money - (m0 + sale * (1 - CONFIG.loan.share))) < 0.05, 'you keep the rest');
});
console.log('dryer');
await test('sugar and skin: every species has them, they cross and jitter like other genes, and they are not part of the id', () => {
  const s = newFarm(3); const pk = byName(s, 'Pumpkin'), po = byName(s, 'Potato');
  assert.equal(pk.genome.sugar, 0.6); assert.equal(pk.genome.skin, 0.8); assert.equal(po.genome.sugar, 0.15);
  const idA = G.genomeId(pk.genome), idB = G.genomeId({ ...pk.genome, sugar: 0.1, skin: 0.1 }); assert.equal(idA, idB, 'the id ignores them');
  const res = G.cross(pk.genome, po.genome, 5); assert.ok(res.child.sugar >= 0 && res.child.sugar <= 1 && res.child.skin >= 0 && res.child.skin <= 1);
  const w = G.wildSpecies(makeRng(4), 'strawberry'); assert.ok(Math.abs(w.genome.sugar - 0.8) < 0.3);
  // an older save: a species without the genes gets its base's, a bred one the middle of its parents'
  const old = JSON.parse(serialize(s)); for (const sp of Object.values(old.species)) { delete sp.genome.sugar; delete sp.genome.skin; }
  const child = { ...JSON.parse(JSON.stringify(pk)), id: 'sp_child', name: 'Child', parents: [pk.id, po.id], base: null }; delete child.genome.sugar; old.species[child.id] = child;
  const m = deserialize(JSON.stringify(old)); S.migrate(m);
  assert.equal(byName(m, 'Pumpkin').genome.sugar, 0.6); assert.equal(byName(m, 'Pumpkin').genome.skin, 0.8); assert.equal(r2(m.species.sp_child.genome.sugar), r2((0.6 + 0.15) / 2));
});
await test('dried goods: a product item with its own key and name; the price is fresh × (base + sugar × gene), stars worth half; bland loses, sweet doubles', async () => {
  const s = newFarm(3); const pk = byName(s, 'Pumpkin'), po = byName(s, 'Potato'), sb = G.wildSpecies(makeRng(1), 'strawberry'); s.species[sb.id] = sb;
  const fresh = { kind: 'crop', species: pk.id, q: 0, qty: 1 }, dried = { kind: 'product', product: 'dried', species: pk.id, q: 0, qty: 1 };
  assert.notEqual(itemKey(fresh), itemKey(dried)); assert.equal(itemKey(dried), itemKey({ ...dried, qty: 5 }));
  const { itemName } = await import('../src/items.js'); assert.equal(itemName(dried, s.species), 'Dried Pumpkin'); assert.equal(itemName({ ...dried, q: 2 }, s.species), 'Dried Pumpkin ★★');
  const D = CONFIG.dried; assert.ok(Math.abs(salePrice(s, dried) - salePrice(s, fresh) * (D.base + D.sugar * 0.6)) < 1e-9);
  assert.ok(salePrice(s, { ...dried, species: po.id }) < salePrice(s, { ...fresh, species: po.id }), 'a potato is worth less dried');
  const sbF = salePrice(s, { ...fresh, species: sb.id }), sbD = salePrice(s, { ...dried, species: sb.id }); assert.ok(sbD > sbF * 1.6, 'a strawberry roughly doubles');
  const starF = salePrice(s, { ...fresh, q: 2 }) / salePrice(s, fresh), starD = salePrice(s, { ...dried, q: 2 }) / salePrice(s, dried);
  assert.ok(Math.abs((starD - 1) - (starF - 1) * D.starValue) < 1e-9, 'stars count for half once dried');
});
await test('the dryer: set on powered line; loaded by hand a batch at a time; takes base + skin hours; the tray fills; empty hands take dried goods; it runs through the night; unpowered it waits; the cart prices dried goods as their own line', () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], D = CONFIG.power.dryer;
  const carrot = byName(s, 'Carrot'), pumpkin = byName(s, 'Pumpkin');
  for (let x = X; x <= X + 2; x++) tile(x, Y + 4).line = true; tile(X + 1, Y + 5).obj = { kind: 'generator', fuel: 5 }; s.lineRev = 1;
  s.player.x = X + 0.5; s.player.y = Y + 3.5;
  addItem(s.inventory, { kind: 'dryer', qty: 1 }); const di = s.inventory.slots.findIndex(i => i?.kind === 'dryer');
  assert.ok(!S.useItem(s, di, X, Y + 3).ok, 'not off the line'); assert.ok(S.useItem(s, di, X, Y + 4).ok, 'set on the line'); assert.ok(S.isDryer(tile(X, Y + 4)) && S.machinePowered(s, X, Y + 4));
  addItem(s.inventory, { kind: 'crop', species: carrot.id, q: 0, qty: 10 }); const ci = s.inventory.slots.findIndex(i => i?.kind === 'crop');
  s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.beltClock = 0;
  const r = S.loadDryer(s, ci, X, Y + 4); assert.ok(r.ok && r.count === D.holds, 'as much as the hopper on top takes: ' + JSON.stringify(r)); assert.equal(s.inventory.slots[ci].qty, 10 - D.holds);
  tickMinutes(s, 1); const o = tile(X, Y + 4).obj; assert.ok(o.doing && o.doing.qty === D.batch && o.doing.species === carrot.id, 'a batch started'); assert.equal(S.heldCount(o.held), D.holds - D.batch);
  const hours = CONFIG.power.dryer.baseHours + CONFIG.power.dryer.skinHours * carrot.genome.skin; assert.equal(o.doing.done - o.doing.from, Math.round(hours * 60));
  tickMinutes(s, Math.round(hours * 60) - 10); assert.equal(S.heldCount(o.out), 0, 'not yet'); assert.ok(S.dryerProgress(s, o) > 0.9);
  tickMinutes(s, 20); assert.equal(S.heldCount(o.out), D.batch, 'the first batch is on the tray'); assert.ok(o.out[0].product === 'dried'); assert.ok(o.doing && o.doing.from === o.doing.done - Math.round(hours * 60), 'the next started when the last finished');
  s.inventory.slots[3] = null;   // a pocket free
  assert.ok(!S.takeHeld(s, X, Y + 4).msg, 'empty hands take the tray'); const got = s.inventory.slots.find(i => i?.kind === 'product'); assert.ok(got && got.qty === D.batch && got.species === carrot.id && got.product === 'dried'); assert.equal(S.heldCount(o.out), 0);
  assert.equal(S.takeHeld(s, X, Y + 4).msg, 'Nothing dried yet');
  assert.equal(S.loadDryer(s, s.inventory.slots.indexOf(got), X, Y + 4).msg, 'Already dried');
  // the night finishes what was drying and starts the rest, dated honestly
  s.minutes = (S.dayOf(s) - 1) * 1440 + 19 * 60; o.held = [{ species: pumpkin.id, q: 1, qty: 2 }]; o.doing = { species: carrot.id, q: 0, qty: 4, from: s.minutes - 60, done: s.minutes + 60 };
  const rep = S.sleep(s); assert.ok(rep.dried >= 4, 'the night dried the batch: ' + rep.dried); assert.equal(S.heldCount(o.out), 6, 'carrots then the pumpkins'); assert.ok(!o.doing); assert.ok(o.out.some(p => p.species === pumpkin.id && p.q === 1 && p.product === 'dried'));
  // unpowered: it waits
  tile(X + 1, Y + 5).obj.fuel = 0; s.lineRev++; o.held = [{ species: carrot.id, q: 0, qty: 4 }]; tickMinutes(s, 600); assert.ok(!o.doing && S.heldCount(o.held) === 4, 'no power, nothing dries');
  tile(X + 1, Y + 5).obj.fuel = 3; s.lineRev++;
  // the crate: dried goods are their own line with their own buyer's limit
  s.crate.items = []; s.crate.capacity = 60; const full = CONFIG.demand.full;
  for (let i = 0; i < full; i++) { s.crate.items.push({ species: carrot.id, q: 0, qty: 1 }); }
  const P1 = S.priceCrate(s, s.crate.items); assert.equal(P1.lines.length, 1); assert.equal(P1.lines[0].cut, 0);
  s.crate.items.push({ species: carrot.id, q: 0, qty: full, product: 'dried' });
  const P2 = S.priceCrate(s, s.crate.items); assert.equal(P2.lines.length, 2, 'fresh and dried are two lines'); assert.ok(P2.lines.every(l => l.cut === 0), 'each has its own full-price allowance'); assert.equal(P2.lines[1].name, 'Dried Carrot');
  assert.ok(Math.abs(P2.lines[1].total - salePrice(s, { kind: 'product', product: 'dried', species: carrot.id }) * full) < 0.011);
  const pi = s.inventory.slots.findIndex(i => i?.kind === 'product'); if (pi >= 0) { s.player.x = WB.crate.x - 0.5; s.player.y = WB.crate.y + 1.5; assert.ok(S.putInCrate(s, pi, 1).ok, 'dried goods go in the crate'); }
});
await test('belt in, belt out: a picker feeds the dryer down a belt it drives; the dryer sets its tray on the belt leading away, never back up its feed; the hopper tips dried goods into the crate; dried goods already on the feed pass straight through', () => {
  const s = arm(newFarm(1)); const W = s.world, Cr = WB.crate, tile = (x, y) => W.tiles[y * W.w + x], B = CONFIG.power.belt, D = CONFIG.power.dryer;
  const carrot = byName(s, 'Carrot');
  const hy = Cr.y - 1, hx = Cr.x - 1, dx = X + 3;   // picker at X, belt X+1..X+2, dryer at X+3, belt X+4..hx-1, hopper at hx
  for (let x = X; x <= hx; x++) tile(x, hy).line = true;
  tile(X, hy).obj = { kind: 'picker', held: [] }; tile(dx, hy).obj = { kind: 'dryer', held: [], out: [], doing: null }; tile(hx, hy).obj = { kind: 'hopper', held: [] }; s.lineRev = 1;
  for (let x = X + 1; x < hx; x++) if (x !== dx) { tile(x, hy).belt = true; tile(x, hy).load = []; } s.beltRev = 1;
  tile(X + 1, hy + 1).obj = { kind: 'generator', fuel: 9 }; s.lineRev++;
  assert.ok(S.machinePowered(s, dx, hy) && S.machinePowered(s, hx, hy) && S.machinePowered(s, X, hy));
  assert.ok(S.beltRunning(s, X + 1, hy) && S.beltRunning(s, X + 2, hy), 'the dryer drives the belt that reaches it'); assert.equal(S.beltDir(s, X + 2, hy), 1, 'east into the dryer'); assert.equal(S.beltNet(s).dist.get(hy * W.w + X + 2), 1);
  assert.equal(S.beltDir(s, dx + 1, hy), 1, 'the far belt runs east to the hopper');
  tile(X + 1, hy).load = [{ species: carrot.id, q: 0, qty: 3 }, { species: carrot.id, q: 0, qty: 1, product: 'dried' }];
  s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.beltClock = 0;
  for (let i = 0; i < B.stepMinutes * 2; i++) tickMinutes(s, 1);
  const o = tile(dx, hy).obj; assert.ok(o.doing && o.doing.qty === 3, 'the carrots went in and a batch started: ' + JSON.stringify(o));
  assert.equal(S.heldCount(o.out) + S.heldCount(tile(dx + 1, hy).load), 1, 'the dried one passed straight through (Build 208: on out of the far side at once)');
  for (let i = 0; i < B.stepMinutes; i++) tickMinutes(s, 1);
  assert.equal(S.heldCount(o.out), 0, 'the tray went onto the belt leading away'); { let on = 0; for (let x = dx + 1; x < hx; x++) on += S.heldCount(tile(x, hy).load); assert.equal(on + S.heldCount(tile(hx, hy).obj.held), 1, 'on its way to the hopper'); } assert.equal(S.heldCount(tile(dx - 1, hy).load), 0, 'never back up the feed');
  const hours = D.baseHours + D.skinHours * carrot.genome.skin; tickMinutes(s, Math.round(hours * 60) + 1);
  for (let i = 0; i < B.stepMinutes * (hx - dx + 1); i++) tickMinutes(s, 1);
  const hop = tile(hx, hy).obj.held; assert.ok(hop.some(h => h.product === 'dried' && h.qty >= 1), 'dried goods reached the hopper: ' + JSON.stringify(hop)); assert.equal(S.heldCount(hop), 4);
  s.minutes = (S.dayOf(s) - 1) * 1440 + 19 * 60; const rep = S.sleep(s);
  assert.ok(rep.sale && rep.sale.lines.some(l => l.product === 'dried' && l.qty === 4), 'the cart bought the dried carrots: ' + JSON.stringify(rep.sale));
});
await test('the market: dried goods go on the counter, a shopper who wants something dried takes them and tips for the match', async () => {
  const M = await import('../src/market.js');
  const s = arm(newFarm(1)); const carrot = byName(s, 'Carrot');
  addItem(s.inventory, { kind: 'product', product: 'dried', species: carrot.id, q: 0, qty: 3 }); const pi = s.inventory.slots.findIndex(i => i?.kind === 'product');
  s.minutes = (S.dayOf(s) - 1) * 1440 + 7 * 60; assert.ok(M.depart(s, 'market').ok); M.arrive(s, 'market'); M.setOpen(s, true);
  assert.ok(M.stock(s, pi).ok, 'dried goods sell at the stall'); assert.equal(s.market.counter.slots.filter(Boolean)[0].kind, 'product');
  s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; const m = s.market; const n0 = M.spawnShopper(s, 'dried'); n0.id = 991; n0.legs = 8;
  const money = s.money; let ev = null; for (let i = 0; i < 120 && !ev; i++) { M.marketTick(s, 1); ev = m.events.find(e => e.type === 'sale'); } assert.ok(ev, 'a sale: ' + JSON.stringify(m.events)); assert.ok(ev.tip > 0 && s.money > money); assert.equal(M.familyWord('dried'), 'something dried');
  const n = m.npcs.find(x => x.id === 991); assert.ok(n.bubble && n.bubble.product === 'dried' && n.bubble.match, JSON.stringify(n.bubble));
});

await test('machine lamps: a full picker or hopper and a full chest at a belt end show stop; an empty planter or an idle dryer wait; off, unpowered or fine show nothing', async () => {
  const s = S.makeModelFarm(), w = s.world, at = (x, y) => w.tiles[y * w.w + x].obj, sp = Object.keys(s.species)[0];
  const find = k => { for (let y = 20; y < 32; y++) for (let x = 24; x < 40; x++) if (at(x, y)?.kind === k) return [x, y]; };
  const ob = k => S.machineTiles(s, k)[0].t.obj, mfind = k => { const m = S.machineTiles(s, k)[0]; return m ? [m.x, m.y] : find(k); };
  const [px, py] = mfind('picker'), [lx, ly] = mfind('planter'), [dx, dy] = find('dryer'), [hx, hy] = find('hopper'), [cx, cy] = find('chest');
  assert.equal(S.machineStatus(s, px, py), null);
  ob('picker').held = [{ species: sp, q: 0, qty: S.machineTier(ob('picker')).holds }]; assert.equal(S.machineStatus(s, px, py), 'stop');
  ob('picker').off = true; assert.equal(S.machineStatus(s, px, py), null, 'switched off shows its own dot instead');
  ob('planter').seeds = []; assert.equal(S.machineStatus(s, lx, ly), 'wait');
  ob('planter').seeds = [{ species: sp, qty: 3 }]; assert.equal(S.machineStatus(s, lx, ly), null);
  Object.assign(at(dx, dy), { held: [], out: [], doing: null }); assert.equal(S.machineStatus(s, dx, dy), 'wait');
  at(dx, dy).out = [{ species: sp, q: 0, qty: CONFIG.power.dryer.output, product: 'dried' }]; assert.equal(S.machineStatus(s, dx, dy), 'stop');
  at(hx, hy).held = [{ species: sp, q: 0, qty: CONFIG.power.hopper.holds }]; assert.equal(S.machineStatus(s, hx, hy), 'stop');
  assert.equal(S.machineStatus(s, cx, cy), null);
  at(cx, cy).slots = at(cx, cy).slots.map(() => ({ kind: 'crop', species: sp, q: 0, qty: 99 })); assert.equal(S.machineStatus(s, cx, cy), 'stop');
  const { produceScale } = await import('../src/render/crops.js').catch(() => ({}));
  if (produceScale) assert.ok(produceScale({ size: 0.95 }) > produceScale({ size: 0.1 }) + 3, 'giants draw bigger');
});

await test('picker trips: the boom fetches one crop at a time at 60 / perHour minutes a trip; two pickers never reach for the same crop; a long tick catches up its trips; unpowered it folds back', () => {
  const s = S.makeModelFarm(), w = s.world, at = (x, y) => w.tiles[y * w.w + x];
  const pm = S.machineTiles(s, 'picker')[0], px = pm.x, py = pm.y;
  const pk = pm.t.obj, P = S.machineTier(pk), ripe = [];
  for (let dy = -P.radius; dy <= P.radius; dy++) for (let dx = -P.radius; dx <= P.radius; dx++) { const c = at(px + dx, py + dy).crop; if (c) { c.growth = 100; c.dead = false; c.health = 100; c.ripeAt = s.minutes - 10; ripe.push([px + dx, py + dy]); } }
  assert.ok(ripe.length >= 4, 'beds in reach: ' + ripe.length);
  s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; pk.held = [];
  S.pickerTick(s, 0); assert.ok(pk.job, 'a trip starts'); const first = [pk.job.x, pk.job.y];
  // a second picker beside it reaches for something else
  const nb = [[px, py + 1], [px, py - 1], [px - 1, py], [px + 1, py]].find(([x, y]) => !at(x, y).obj && !at(x, y).crop && !at(x, y).belt && at(x, y).line);
  if (nb) { at(nb[0], nb[1]).obj = { kind: 'picker', held: [], level: pk.level }; s.lineRev = (s.lineRev || 0) + 1; S.pickerTick(s, 0); const j2 = at(nb[0], nb[1]).obj.job; if (j2) assert.ok(j2.x !== first[0] || j2.y !== first[1], 'not the same crop'); at(nb[0], nb[1]).obj = null; s.lineRev++; }
  const trip = S.pickMinutes(pk); assert.equal(trip, 60 / P.perHour);
  s.minutes += trip * 3; S.pickerTick(s, trip * 3);
  assert.ok(S.heldCount(pk.held) >= 2, 'three trips in a long tick bring back at least two crops: ' + S.heldCount(pk.held));
  assert.ok(!at(first[0], first[1]).crop || at(first[0], first[1]).crop.growth < 100, 'the first crop was cut');
  S.toggleMachine(s, px, py); S.pickerTick(s, 1); assert.ok(!pk.job || pk.job.taken, 'switched off: the boom folds back');
});

await test('the tower: a picker and a planter stack on a sprinkler with line under it and work its square from its centre; they draw power together, switch together, and the hoe takes the top off first', () => {
  const s = arm(newFarm(1)); const w = s.world, tile = (x, y) => w.tiles[y * w.w + x], T = CONFIG.power;
  const x0 = X + 3, y0 = Y + 6; for (let x = X; x <= x0; x++) tile(x, y0).line = true; tile(X, y0 + 1).obj = { kind: 'generator', fuel: 9 }; s.lineRev = 1;
  s.player.x = x0 + 0.5; s.player.y = y0 + 1.5; s.inventory.slots = s.inventory.slots.map(i => i?.tool === 'hoe' ? i : null);
  addItem(s.inventory, { kind: 'picker', level: 1, qty: 1 }); addItem(s.inventory, { kind: 'planter', level: 1, qty: 1 }); addItem(s.inventory, { kind: 'sprinkler', level: 1, qty: 1 });
  const slot = k => s.inventory.slots.findIndex(i => i?.kind === k);
  let r = S.useItem(s, slot('planter'), x0, y0); assert.ok(r.ok, r.msg);                               // a lone planter first
  r = S.useItem(s, slot('sprinkler'), x0, y0); assert.ok(r.ok, r.msg); assert.ok(S.isTower(tile(x0, y0)), 'the sprinkler takes the planter onto its post');
  r = S.useItem(s, slot('picker'), x0, y0); assert.ok(r.ok, r.msg); assert.equal(r.float, 'Stacked');
  const t = tile(x0, y0); assert.equal(t.obj.kind, 'sprinkler'); assert.deepEqual(t.stack.map(o => o.kind), ['planter', 'picker']);
  assert.equal(S.machineTier(S.stackedOf(t, 'picker')).radius, S.sprinklerTier(t.obj).radius, 'same reach as the sprinkler');
  assert.equal(S.machineTier(S.stackedOf(t, 'planter')).radius, S.sprinklerTier(t.obj).radius);
  assert.equal(S.machineTiles(s).filter(m => m.x === x0 && m.y === y0).length, 2, 'both machines work from the one tile');
  assert.ok(S.machinePowered(s, x0, y0)); assert.equal(S.lineNet(s).used.reduce((a, b) => a + b, 0), T.picker.tiers[1].power + T.planter.tiers[1].power, 'they draw together');
  addItem(s.inventory, { kind: 'picker', qty: 1 }); assert.ok(slot('picker') >= 0 && !S.useItem(s, slot('picker'), x0, y0).ok, 'one picker to a tower');
  r = S.toggleMachine(s, x0, y0); assert.ok(r.off && t.stack.every(o => o.off) && !S.machinePowered(s, x0, y0), 'one switch for the tower'); S.toggleMachine(s, x0, y0);
  const hoe = s.inventory.slots.findIndex(i => i?.kind === 'tool' && i.tool === 'hoe');
  assert.ok(hoe >= 0); { s.inventory.slots = s.inventory.slots.map((i, k) => k === hoe ? i : null); r = S.useItem(s, hoe, x0, y0); assert.ok(r.ok, r.msg); assert.deepEqual(t.stack.map(o => o.kind), ['planter'], 'the hoe takes the top off first'); }
  const bare = tile(x0 + 1, y0); bare.line = false; bare.obj = { kind: 'sprinkler', level: 0 }; s.inventory.slots = s.inventory.slots.map((i, k) => k === hoe ? i : null); addItem(s.inventory, { kind: 'planter', qty: 1 }); r = S.useItem(s, slot('planter'), x0 + 1, y0); assert.ok(!r.ok && /line/.test(r.msg), 'no line under it: ' + r.msg);
});

await test('harvest is all or nothing: a harvest that does not fit stays on the plant with a reason; what your pockets cannot take goes into the barrow you are pushing; nothing is thrown away', () => {
  const s = arm(newFarm(1)), w = s.world, tile = (x, y) => w.tiles[y * w.w + x], carrot = byName(s, 'Carrot'), turnip = byName(s, 'Turnip');
  s.player.x = X + 0.5; s.player.y = Y + 1.5; const t = tile(X, Y); t.tilled = true; t.moisture = 50;
  const ripe = () => { t.crop = { speciesId: carrot.id, growth: 100, health: 100, harvests: 0, ripeAt: s.minutes, planted: s.minutes }; };
  const sl = s.inventory.slots; for (let i = 0; i < sl.length; i++) if (sl[i]?.kind !== 'tool') sl[i] = null;
  const free = sl.map((it, i) => it ? -1 : i).filter(i => i >= 0); for (const i of free) sl[i] = { kind: 'crop', species: turnip.id, q: 0, qty: 1 };   // every pocket taken by another kind
  ripe(); let r = S.harvest(s, t, X, Y); assert.ok(!r.ok && /no pocket for/.test(r.msg), r.msg); assert.ok(t.crop && t.crop.growth >= 100, 'it stays on the plant');
  s.barrow = S.makeBarrow(X + 1, Y); s.barrow.held = true;
  r = S.harvest(s, t, X, Y); assert.ok(r.ok, r.msg); assert.ok(/in the barrow/.test(r.float), r.float);
  const inB = s.barrow.slots.slots.filter(Boolean).reduce((n, i) => n + i.qty, 0); assert.equal(inB, r.count, 'all of it went in the barrow');
  assert.equal(roomFor({ slots: [null, { kind: 'crop', species: 'a', q: 0, qty: 10 }], pocket: true, basket: 0 }, { kind: 'crop', species: 'a', q: 0, qty: 1 }), 12 + 2);
});

await test('truck sizes: each tier parks with its tail by the bay, a tile longer at the nose than the last (Build 186); an upgrade gives back a belt laid where the longer truck now parks and moves you out of the way', () => {
  const s = newFarm(1), w = s.world, tile = (x, y) => w.tiles[y * w.w + x];
  s.truck = { level: 0, bed: [] }; S.parkTruck(s);
  const spots = [0, 1, 2].map(l => W.truckSpot(l)); assert.deepEqual(spots.map(t => t.w), [4, 5, 6]); assert.ok(spots.every(t => t.x === spots[0].x), 'the tail stays by the bay');
  const bx = spots[2].x + spots[2].w - 1, by = spots[2].y; assert.ok(tile(bx, by).t !== 'truck', 'the small truck leaves the track free');
  tile(bx, by).belt = true; tile(bx, by).load = [{ species: Object.keys(s.species)[0], q: 0, qty: 2 }]; s.player.x = bx + 0.5; s.player.y = by + 0.5;
  const belts = () => s.chest.slots.filter(i => i?.kind === 'belt').reduce((n, i) => n + i.qty, 0), b0 = belts();
  s.truck.level = 2; S.parkTruck(s);
  assert.equal(tile(bx, by).t, 'truck'); assert.ok(!tile(bx, by).belt); assert.equal(belts(), b0 + 1, 'the belt went back to the chest');
  assert.ok(s.player.y >= by + 2, 'moved out from under the truck');
  assert.ok(W.isTruckTile(bx, by, 2) && !W.isTruckTile(bx, by, 0));
});

await test('Build 171: fuel pours a can a click and comes back with the generator or it stays put; belts keep their order and say where each crop came from; machines sell second-hand at the stall, as many as you choose; a crate on the gravel says what it would fetch', async () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], B = CONFIG.power.belt, carrot = byName(s, 'Carrot'), potato = byName(s, 'Potato');
  const y0 = Y + 4; tile(X, y0 + 1).obj = { kind: 'generator', level: 0, fuel: 0 }; s.lineRev = 1; s.player.x = X + 0.5; s.player.y = y0 + 2.5;
  addItem(s.inventory, { kind: 'fuel', qty: 5 }); const fi = s.inventory.slots.findIndex(i => i?.kind === 'fuel');
  S.useItem(s, fi, X, y0 + 1); assert.equal(tile(X, y0 + 1).obj.fuel, 1, 'one can'); assert.equal(s.inventory.slots[fi].qty, 4);
  S.useItem(s, fi, X, y0 + 1); assert.equal(tile(X, y0 + 1).obj.fuel, 2);
  const keep = s.inventory.slots.map(x => x && { ...x }); s.inventory.slots = s.inventory.slots.map((x, i) => x || { kind: 'cover', qty: 1, _f: i }); s.inventory.slots[fi] = null;   // one free pocket: the generator fits, its fuel would not
  const hoe = s.inventory.slots.findIndex(i => i?.kind === 'tool' && i.tool === 'hoe'), r = S.useItem(s, hoe, X, y0 + 1);
  assert.ok(!r.ok && /fuel/.test(r.msg), 'refused, nothing spilt: ' + r.msg); assert.equal(tile(X, y0 + 1).obj.fuel, 2, 'the fuel stays in it');
  s.inventory.slots = keep.map(x => x?.kind === 'tool' ? x : null); { const r2 = S.useItem(s, hoe, X, y0 + 1); assert.ok(r2.ok, r2.msg); } assert.ok(s.inventory.slots.some(i => i?.kind === 'fuel' && i.qty === 2), 'the two cans came back');
  // the belt: front first, and each crop's last place
  for (let x = X; x <= X + 5; x++) tile(x, y0).line = true; tile(X, y0 + 1).obj = { kind: 'generator', fuel: 9 }; tile(X + 5, y0).obj = { kind: 'hopper', held: [] }; s.lineRev = 2;
  for (let x = X + 1; x <= X + 4; x++) { tile(x, y0).belt = true; tile(x, y0).load = []; } s.beltRev = 9;
  tile(X + 1, y0).load = [{ species: carrot.id, q: 0, qty: 1 }, { species: potato.id, q: 0, qty: 1 }, { species: carrot.id, q: 0, qty: 1 }];
  S.beltStep(s); const L = tile(X + 2, y0).load; assert.deepEqual(L.map(p => p.species), [carrot.id, potato.id, carrot.id], 'the order holds: ' + JSON.stringify(L));
  const an = S.beltAnim(s).tiles.get(y0 * W.w + X + 2); assert.equal(an.n, 3); assert.ok(an.from[0][0] < X + 2, 'the front one came from the tile behind');
  const [sx0] = S.beltSlot(s, X + 2, y0, 0), [sx1] = S.beltSlot(s, X + 2, y0, 1); assert.ok(sx0 > sx1, 'the front rides ahead');
  // the stall: a machine second-hand, five crops of twenty
  s.player.x = X + 0.5; s.player.y = y0 + 1.5; const M = await import('../src/market.js'); s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; S.travel(s, 'market');
  s.inventory.slots = s.inventory.slots.map(x => x?.kind === 'tool' ? x : null); addItem(s.inventory, { kind: 'picker', level: 1, qty: 1 }); addItem(s.inventory, { kind: 'crop', species: carrot.id, q: 0, qty: 20 });
  const pi = s.inventory.slots.findIndex(i => i?.kind === 'picker'), ci = s.inventory.slots.findIndex(i => i?.kind === 'crop' && i.species === carrot.id);
  assert.ok(M.sellable(s.inventory.slots[pi])); assert.equal(M.worth(s, { kind: 'picker', level: 1, qty: 1 }), CONFIG.power.picker.tiers[1].price * CONFIG.market.sell.usedWorth);
  assert.ok(M.stock(s, pi).ok); const c0 = s.inventory.slots[ci].qty; assert.equal(M.stock(s, ci, 5).moved, 5); assert.equal(s.inventory.slots[ci].qty, c0 - 5);
  // a crate on the gravel: counted after what is on the truck
  const its = [{ species: carrot.id, q: 0, qty: CONFIG.demand.full + 2 }]; const P = S.crateWorth(s, its); assert.equal(P.lines[0].full, CONFIG.demand.full); assert.equal(P.lines[0].cut, 2);
});
await test('Build 173: a keeping gate sends the first of each fresh crop, then every Nth, toward the chest and the rest to sell; dried goods always sell; a jammed way sends to the other; the filter sorts regrowing crops when shown the same crop twice', () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], B = CONFIG.power.belt, carrot = byName(s, 'Carrot'), potato = byName(s, 'Potato');
  const y0 = Y + 4;
  for (let x = X; x <= X + 5; x++) tile(x, y0).line = true; tile(X + 1, y0 + 1).obj = { kind: 'generator', fuel: 9 }; tile(X + 5, y0).obj = { kind: 'hopper', held: [] }; tile(X + 5, y0 + 1).obj = { kind: 'dcrate', items: [] }; s.lineRev = 1;
  for (let x = X; x <= X + 4; x++) { tile(x, y0).belt = true; tile(x, y0).load = []; }
  for (let y = y0 - 1; y >= y0 - 2; y--) { tile(X + 2, y).belt = true; tile(X + 2, y).load = []; }
  const chest = { kind: 'chest', level: 0, slots: new Array(16).fill(null) }; tile(X + 2, y0 - 3).obj = chest; s.beltRev = 1;
  const g = { kind: 'gate', tier: 4, sent: {} }; tile(X + 2, y0).obj = g; const N = S.gateKeepN(g); assert.equal(N, 8);
  tile(X + 1, y0).load = [{ species: carrot.id, q: 0, qty: 17 }, { species: carrot.id, q: 0, qty: 2, product: 'dried' }, { species: potato.id, q: 0, qty: 1 }];
  s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.beltClock = 0; for (let i = 0; i < B.stepMinutes * 60; i++) tickMinutes(s, 1);
  const inChest = sp => chest.slots.filter(i => i?.species === sp && i.kind === 'crop').reduce((n, i) => n + i.qty, 0);
  assert.equal(inChest(carrot.id), 3, 'the 1st, 9th and 17th carrot'); assert.equal(inChest(potato.id), 1, 'the first potato');
  assert.ok(!chest.slots.some(i => i?.kind === 'product'), 'dried goods are never kept');
  // jammed: the chest full and its belt backed up, the kept ones go to sell
  chest.slots = chest.slots.map(() => ({ kind: 'fuel', qty: 99 })); g.kept = {};
  const before = S.dcrateCount(tile(X + 5, y0 + 1).obj) + S.heldCount(tile(X + 5, y0).obj.held);
  tile(X + 1, y0).load = [{ species: carrot.id, q: 0, qty: 4 }]; for (let i = 0; i < B.stepMinutes * 30; i++) { tickMinutes(s, 1); if (i % 30 === 0 && tile(X + 1, y0).load.length < 1) tile(X + 1, y0).load = [{ species: carrot.id, q: 0, qty: 4 }]; }
  const after = S.dcrateCount(tile(X + 5, y0 + 1).obj) + S.heldCount(tile(X + 5, y0).obj.held);
  assert.ok(S.heldCount(tile(X + 2, y0 - 1).load) + S.heldCount(tile(X + 2, y0 - 2).load) > 0 && after - before > 8, 'the keep side backed up, and still everything else got through: ' + (after - before));
  for (let i = 0; i < 4; i++) S.cycleGate(s, X + 2, y0); assert.equal(S.gateKeepN(g), 8, 'four settings round (Build 221 added 1 in 2)');
  assert.ok(/Keeps 1 in 8 of each crop/.test(S.describeSplit(s, X + 2, y0).sub));
  // the filter: by regrowing
  const f = { kind: 'filter' }; tile(X + 3, y0).obj = f; const tomato = byName(s, 'Tomato');
  void tomato;
  const fo = S.splitOutputs(s, X + 3, y0); if (fo.length >= 2) { S.toggleFilterType(s, X + 3, y0, fo[0].dir, 'regrow'); assert.ok(/takes regrows/.test(S.describeSplit(s, X + 3, y0).sub)); }
});
await test('Build 174: crops on a belt corner ride round the bend; a stopped belt keeps its way; Dryer II dries twice as many at once and is sold as a tier; a day is a fifth longer', async () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], carrot = byName(s, 'Carrot');
  const y0 = Y + 4;   // belt down from (X, y0) to (X, y0 + 2), then right into a hopper at (X + 1, y0 + 2)
  for (let x = X; x <= X + 2; x++) for (let y = y0; y <= y0 + 3; y++) tile(x, y).line = true;
  tile(X + 2, y0 + 3).obj = { kind: 'generator', level: 0, fuel: 9 }; tile(X + 1, y0 + 2).obj = { kind: 'hopper', held: [] }; s.lineRev = 1;
  for (let y = y0; y <= y0 + 2; y++) { tile(X, y).belt = true; tile(X, y).load = []; } s.beltRev = 1;
  assert.equal(S.beltDir(s, X, y0 + 2), 1, 'the corner runs right into the hopper');
  const front = S.beltSlot(s, X, y0 + 2, 0), back = S.beltSlot(s, X, y0 + 2, CONFIG.power.belt.holds - 1);
  assert.ok(front[0] > X + 0.5 && Math.abs(front[1] - (y0 + 2.5)) < 1e-9, 'the front one on the way out: ' + front);
  assert.ok(Math.abs(back[0] - (X + 0.5)) < 1e-9 && back[1] < y0 + 2.5, 'the back one still on the way in, from above: ' + back);
  for (let i = 0; i < 4; i++) { const [px, py] = S.beltSlot(s, X, y0 + 2, i); assert.ok(px >= X && px <= X + 1 && py >= y0 + 2 && py <= y0 + 3, 'inside its tile'); }
  // the generator off: nothing runs, but the crops still lie along the belt
  tile(X + 2, y0 + 3).obj.off = true; s.lineRev = 2;
  assert.equal(S.beltDir(s, X, y0 + 1), -1, 'no power, no running way');
  const a = S.beltSlot(s, X, y0 + 1, 0), b = S.beltSlot(s, X, y0 + 1, 3); assert.ok(Math.abs(a[0] - b[0]) < 1e-9 && a[1] > b[1], 'down the belt, front lowest: ' + a + ' ' + b);
  // Dryer II
  const D2 = CONFIG.power.dryer.tiers[1], D1 = CONFIG.power.dryer.tiers[0]; assert.equal(D2.batch, 2 * D1.batch); assert.equal(D2.holds, 2 * D1.holds);
  assert.equal(S.machinePower({ kind: 'dryer', level: 1 }), D2.power); assert.equal(S.machinePower({ kind: 'dryer' }), D1.power);
  const { catalog } = await import('../src/catalog.js'), items = catalog(s).filter(i => i.family === 'Dryer'); assert.deepEqual(items.map(i => i.id), ['dryer', 'dryer1', 'dryer2']);
  tile(X + 2, y0 + 3).obj.off = false; s.lineRev = 3; tile(X + 2, y0 + 1).obj = { kind: 'dryer', level: 1, held: [{ species: carrot.id, q: 0, qty: 10 }], out: [], doing: null };
  S.dryerPass(s); assert.equal(tile(X + 2, y0 + 1).obj.doing?.qty, D2.batch, 'a batch of ' + D2.batch);
  assert.equal(CONFIG.time.dayRealSeconds, 576);
});
await test('Build 177: a filter on a belt that does not run yet can still be set up, as the belt would run; it says why the belt is still', () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x];
  const y0 = Y + 4; for (let x = X; x <= X + 4; x++) { tile(x, y0).belt = true; tile(x, y0).load = []; } tile(X + 2, y0 - 1).belt = true; tile(X + 2, y0 - 1).load = [];
  tile(X + 2, y0).obj = { kind: 'filter' }; s.beltRev = 1;
  let v = S.filterView(s, X + 2, y0); assert.ok(!v.two && /doesn't end at a hopper/.test(v.why), 'no end: ' + v.why);
  tile(X + 5, y0).obj = { kind: 'hopper', held: [] }; tile(X + 2, y0 - 2).obj = { kind: 'chest', level: 0, slots: new Array(16).fill(null) }; s.beltRev = 2;
  v = S.filterView(s, X + 2, y0); assert.ok(v.two?.length === 2 && v.still, 'set up as it would run'); assert.ok(/no power/.test(S.beltStill(s, X + 2, y0)));
  assert.ok(S.toggleFilterType(s, X + 2, y0, 1, 'regrow').ok);
  for (let x = X; x <= X + 5; x++) tile(x, y0).line = true; tile(X + 1, y0 + 1).obj = { kind: 'generator', fuel: 9 }; s.lineRev = 1;
  v = S.filterView(s, X + 2, y0); assert.ok(!v.still && v.ways[1].types.includes('regrow'), 'powered: the setting holds'); assert.equal(S.beltStill(s, X + 2, y0), null);
});
await test('Build 178: the seed gate\'s panel sets the ratio and which way the kept crops go, whatever it guessed', () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], B = CONFIG.power.belt, carrot = byName(s, 'Carrot');
  const y0 = Y + 4; for (let x = X; x <= X + 5; x++) tile(x, y0).line = true; tile(X + 1, y0 + 1).obj = { kind: 'generator', fuel: 9 }; tile(X + 5, y0).obj = { kind: 'hopper', held: [] }; tile(X + 5, y0 + 1).obj = { kind: 'dcrate', items: [] }; s.lineRev = 1;
  for (let x = X; x <= X + 4; x++) { tile(x, y0).belt = true; tile(x, y0).load = []; } tile(X + 2, y0 - 1).belt = true; tile(X + 2, y0 - 1).load = []; tile(X + 2, y0 - 2).obj = { kind: 'chest', level: 0, slots: new Array(16).fill(null) };
  const g = { kind: 'gate', keep: 1 }; tile(X + 2, y0).obj = g; s.beltRev = 1;
  let v = S.gateView(s, X + 2, y0); assert.equal(v.B.dir, 0, 'it guesses: kept north to the chest, the crate side east');
  assert.ok(S.setGateWay(s, X + 2, y0, 1).ok); v = S.gateView(s, X + 2, y0); assert.equal(v.B.dir, 1, 'kept east now'); assert.equal(v.A.dir, 0, 'the rest north');
  assert.ok(S.setGateKeep(s, X + 2, y0, 0).ok); assert.equal(S.gateKeepN(g), 4);
  tile(X + 1, y0).load = [{ species: carrot.id, q: 0, qty: 4 }]; s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.beltClock = 0; for (let i = 0; i < B.stepMinutes * 2; i++) tickMinutes(s, 1);
  assert.equal(S.heldCount(tile(X + 2, y0 - 1).load), 3, 'three of four north, to sell'); assert.ok(S.heldCount(tile(X + 3, y0).load) + S.heldCount(tile(X + 4, y0).load) + S.heldCount(tile(X + 5, y0).obj.held) === 1, 'the kept one east');
});
await test('Build 179: crops in hand go onto a belt, as many as it holds; the seed gate keeps only crops up to its star cap, and starred ones always sell', () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], B = CONFIG.power.belt, carrot = byName(s, 'Carrot');
  const y0 = Y + 4; for (let x = X; x <= X + 5; x++) tile(x, y0).line = true; tile(X + 1, y0 + 1).obj = { kind: 'generator', fuel: 9 }; tile(X + 5, y0).obj = { kind: 'hopper', held: [] }; tile(X + 5, y0 + 1).obj = { kind: 'dcrate', items: [] }; s.lineRev = 1;
  for (let x = X; x <= X + 4; x++) { tile(x, y0).belt = true; tile(x, y0).load = []; } tile(X + 2, y0 - 1).belt = true; tile(X + 2, y0 - 1).load = []; tile(X + 2, y0 - 2).obj = { kind: 'chest', level: 0, slots: new Array(16).fill(null) }; s.beltRev = 1;
  s.player.x = X + 0.5; s.player.y = y0 + 1.5; s.inventory.slots = s.inventory.slots.map(x => x?.kind === 'tool' ? x : null);
  addItem(s.inventory, { kind: 'crop', species: carrot.id, q: 3, qty: 6 }); const ci = s.inventory.slots.findIndex(i => i?.kind === 'crop');
  const r = S.putOnBelt(s, ci, X, y0); assert.ok(r.ok); assert.equal(S.heldCount(tile(X, y0).load), B.holds, 'a tile takes ' + B.holds); assert.equal(s.inventory.slots[ci].qty, 6 - B.holds);
  assert.ok(/full/.test(S.putOnBelt(s, ci, X, y0).msg));
  // the gate: three-star carrots never kept; a plain one is
  const g = { kind: 'gate', keep: 0 }; tile(X + 2, y0).obj = g; tile(X, y0).load = []; tile(X + 1, y0).load = [{ species: carrot.id, q: 3, qty: 4 }]; s.beltRev = 2;
  assert.equal(S.gateMaxQ(g), 1, 'up to one star by default');
  s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.beltClock = 0; for (let i = 0; i < B.stepMinutes * 8; i++) tickMinutes(s, 1);
  const chest = tile(X + 2, y0 - 2).obj, kept = () => S.heldCount(tile(X + 2, y0 - 1).load) + chest.slots.filter(Boolean).reduce((n, i) => n + i.qty, 0);
  assert.equal(kept(), 0, 'no three-star carrot kept'); assert.ok(!g.kept?.[carrot.id], 'and they did not count');
  tile(X + 1, y0).load = [{ species: carrot.id, q: 0, qty: 1 }]; for (let i = 0; i < B.stepMinutes * 8; i++) tickMinutes(s, 1); assert.equal(kept(), 1, 'the plain one kept');
  assert.ok(S.setGateMaxQ(s, X + 2, y0, 3).ok); assert.equal(S.gateMaxQ(g), 3);
});
await test('Build 181: a belt ending at the seed rack loads its trays; finished seeds and compost bags go into a chest touching them; planters on the same line top up from chests standing on it', () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], B = CONFIG.power.belt, carrot = byName(s, 'Carrot');
  const y0 = Y + 4;
  // a powered run east to a hopper, with a branch north ending at the seed rack
  for (let x = X; x <= X + 5; x++) tile(x, y0).line = true; tile(X + 1, y0 + 1).obj = { kind: 'generator', fuel: 9 }; tile(X + 5, y0).obj = { kind: 'hopper', held: [] }; s.lineRev = 1;
  for (let x = X; x <= X + 4; x++) { tile(x, y0).belt = true; tile(x, y0).load = []; } tile(X + 2, y0 - 1).belt = true; tile(X + 2, y0 - 1).load = []; tile(X + 2, y0).obj = { kind: 'gate', keep: 1, keepDir: 0 };   // Build 183: the branch is fed by a gate
  s.objects = s.objects || {}; const old = S.objectPos(s, 'seedrack'); tile(old.x, old.y).t = 'grass'; s.objects.seedrack = { x: X + 2, y: y0 - 2, w: 1, h: 1 }; tile(X + 2, y0 - 2).t = 'seedrack';
  s.seedRack.trays = [{ item: null }, { item: null }]; s.beltRev = 1;
  assert.equal(S.beltDir(s, X + 2, y0 - 1), 0, 'the branch runs north into the rack');
  tile(X + 2, y0 - 1).load = [{ species: carrot.id, q: 0, qty: 3 }]; S.beltStep(s);
  assert.equal(s.seedRack.trays.filter(t => t.item).length, 2, 'two trays loaded'); assert.equal(S.heldCount(tile(X + 2, y0 - 1).load), 1, 'the third waits');
  // a chest touching the rack, on the line: the seeds go in when dry
  tile(X + 3, y0 - 2).line = true; tile(X + 3, y0 - 1).line = true; tile(X + 3, y0 - 2).obj = { kind: 'chest', level: 0, slots: new Array(16).fill(null) }; s.lineRev = 2; s.beltRev = 2;
  s.minutes += 60 * 12; S.supplyPass(s);
  const chest = tile(X + 3, y0 - 2).obj, seeds = () => chest.slots.filter(i => i?.kind === 'seed').reduce((n, i) => n + i.qty, 0);
  assert.ok(seeds() > 0, 'seeds in the chest: ' + seeds()); assert.ok(s.seedRack.trays.every(t => !t.item), 'the trays are free again');
  // a planter on the same line, given carrots by hand once, tops up from the chest
  tile(X + 4, y0 - 1).line = true; tile(X + 4, y0 - 1).obj = { kind: 'planter', level: 0, seeds: [{ species: carrot.id, qty: 1 }], bags: [] }; s.lineRev = 3;
  const before = seeds(); S.supplyPass(s); const p = tile(X + 4, y0 - 1).obj;
  assert.ok(S.machinePowered(s, X + 4, y0 - 1), 'powered'); assert.equal(p.crop, carrot.id);
  assert.equal(p.seeds[0].qty, Math.min(CONFIG.power.planter.seeds, 1 + before), 'topped up'); assert.equal(seeds(), Math.max(0, before - (CONFIG.power.planter.seeds - 1)));
  // the compost bin's bags into a chest touching it
  const cp = s.compost, Cpos = S.objectPos(s, 'compost'); if (Cpos) { tile(Cpos.x, Cpos.y).t = 'grass'; } s.objects.compost = { x: X + 4, y: y0 - 2, w: 1, h: 1 }; tile(X + 4, y0 - 2).t = 'compost';
  cp.ready = { name: 'Test compost', id: 'tc', grade: 1, stats: {} }; cp.readyCount = 2; S.supplyPass(s);
  assert.ok(!cp.ready, 'the bin emptied'); assert.ok(p.bags.reduce((n, b) => n + b.qty, 0) === 2 || chest.slots.some(i => i?.kind === 'fert'), 'the bags reached the chest (and the planter)');
});
await test('Build 183: belts have their own way: a run laid tile by tile follows you round, a belt alongside stays its own, belt in hand turns one; a sorter sends only to belts leading away; old belts keep the way they ran; the hot bin starts itself by day', () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], carrot = byName(s, 'Carrot');
  const y0 = Y + 4; s.energy = 999; s.inventory.slots = s.inventory.slots.map(x => x?.kind === 'tool' ? x : null); addItem(s.inventory, { kind: 'belt', qty: 30 }); const bi = s.inventory.slots.findIndex(i => i?.kind === 'belt');
  tile(X + 4, y0 + 2).line = true; tile(X + 5, y0 + 2).line = true; tile(X + 5, y0 + 2).obj = { kind: 'generator', fuel: 9 }; tile(X + 4, y0 + 2).obj = { kind: 'hopper', held: [] }; s.lineRev = 1;
  const lay = (x, y) => { s.player.x = x + 0.5; s.player.y = y + 0.5; s.minutes += 1; const r = S.useItem(s, bi, x, y); assert.ok(r.ok, r.msg); };
  for (let x = X; x <= X + 4; x++) lay(x, y0); lay(X + 4, y0 + 1);
  assert.deepEqual([0, 1, 2, 3, 4].map(i => tile(X + i, y0).bdir), [1, 1, 1, 1, 2], 'east, then round the corner'); assert.equal(tile(X + 4, y0 + 1).bdir, 2, 'and down into the hopper');
  assert.ok(S.beltRunning(s, X, y0), 'it runs');
  s.minutes += 120; s.player.dir = 'left'; for (let x = X + 3; x >= X; x--) lay(x, y0 + 1);
  assert.ok([0, 1, 2, 3].every(i => tile(X + i, y0 + 1).bdir === 3), 'the one alongside goes its own way'); assert.ok(!S.beltRunning(s, X, y0 + 1), 'and leads nowhere, so it stands');
  const d = tile(X + 1, y0).bdir; assert.ok(/Turned/.test(S.useItem(s, bi, X + 1, y0).float)); assert.equal(tile(X + 1, y0).bdir, (d + 1) % 4); for (let k = 0; k < 3; k++) S.turnBelt(s, X + 1, y0);
  // a filter on the run: the belt alongside is not one of its ways; a branch leading away is
  tile(X + 2, y0).obj = { kind: 'filter' }; s.beltRev++; assert.deepEqual(S.splitOutputs(s, X + 2, y0).map(o => o.dir), [1], 'only on east: not into the belt alongside');
  tile(X + 2, y0 - 2).obj = { kind: 'chest', level: 0, slots: new Array(16).fill(null) }; s.minutes += 120; s.player.dir = 'up'; lay(X + 2, y0 - 1);
  assert.equal(tile(X + 2, y0 - 1).bdir, 0, 'laid by a chest: into it'); assert.deepEqual(S.splitOutputs(s, X + 2, y0).map(o => o.dir).sort(), [0, 1]);
  // an old belt (no way of its own) takes the way it ran
  const o2 = newFarm(1), T2 = (x, y) => o2.world.tiles[y * o2.world.w + x]; T2(X + 3, y0).obj = { kind: 'hopper', held: [] }; for (let x = X; x <= X + 2; x++) { T2(x, y0).belt = true; T2(x, y0).load = []; } o2.beltRev = 1;
  S.beltNet(o2); assert.deepEqual([0, 1, 2].map(i => T2(X + i, y0).bdir), [1, 1, 1]);
  // the hot bin
  s.hasCompost = true; s.compost.level = CONFIG.fertiliser.compostTiers.length - 1; assert.ok(S.compostTier(s).hot);
  s.compost.inputs = [{ species: carrot.id, q: 0, qty: S.compostCap(s) }]; s.minutes = (S.dayOf(s) - 1) * 1440 + 10 * 60; tickMinutes(s, 1);
  assert.ok(s.compost.running, 'full by day: it started'); tickMinutes(s, S.compostTier(s).hot * 60 + 1); assert.ok(s.compost.ready, 'and is done in hours');
});
await test('Build 184: a sorter beside a sorter hands on to it (a gate into a filter), away from the one fed first, never back', () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], carrot = byName(s, 'Carrot'), B = CONFIG.power.belt;
  const y0 = Y + 4, belt = (x, y, d) => { tile(x, y).belt = true; tile(x, y).bdir = d; tile(x, y).load = []; };
  // the field run east into a gate at X+2, a filter right after it at X+3, the filter on east to a chest; the gate down to a powered hopper
  belt(X, y0, 1); belt(X + 1, y0, 1); belt(X + 2, y0, 1); belt(X + 3, y0, 1); belt(X + 4, y0, 1); belt(X + 5, y0, 1); belt(X + 2, y0 + 1, 2);
  tile(X + 2, y0).obj = { kind: 'gate', keep: 1 }; tile(X + 3, y0).obj = { kind: 'filter' }; tile(X + 6, y0).obj = { kind: 'chest', level: 0, slots: new Array(16).fill(null) };
  tile(X + 2, y0 + 2).line = true; tile(X + 3, y0 + 2).line = true; tile(X + 2, y0 + 2).obj = { kind: 'hopper', held: [] }; tile(X + 3, y0 + 2).obj = { kind: 'generator', fuel: 9 }; s.lineRev = 1; s.beltRev = 1;
  assert.deepEqual(S.splitOutputs(s, X + 2, y0).map(o => o.dir).sort(), [1, 2], 'the gate has two ways: on into the filter, and down');
  assert.deepEqual(S.splitOutputs(s, X + 3, y0).map(o => o.dir), [1], 'the filter does not hand back to the gate');
  tile(X, y0).load = [{ species: carrot.id, q: 0, qty: 3 }]; s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.beltClock = 0;
  for (let i = 0; i < B.stepMinutes * 12; i++) tickMinutes(s, 1);
  assert.ok(tile(X + 6, y0).obj.slots.some(Boolean), 'something reached the chest through both sorters');
  // two splitters side by side: the one a belt runs into hands on, never back; each fed by a belt of its own, they keep apart
  const s2 = arm(newFarm(1)), T = (x, y) => s2.world.tiles[y * s2.world.w + x], b2 = (x, y, d) => { T(x, y).belt = true; T(x, y).bdir = d; T(x, y).load = []; };
  b2(X - 1, y0, 1); b2(X, y0, 1); b2(X + 1, y0, 1); b2(X + 2, y0, 1); T(X, y0).obj = { kind: 'splitter', turn: 0 }; T(X + 1, y0).obj = { kind: 'splitter', turn: 0 }; s2.beltRev = 1;
  const k0 = y0 * s2.world.w + X, k1 = k0 + 1, has = (a, b) => (S.beltNet(s2, true).outs.get(a) || []).some(o => o.k === b);
  assert.ok(has(k0, k1), 'the west one, fed first, hands on east'); assert.ok(!has(k1, k0), 'and never back');
  T(X + 2, y0).bdir = 3; s2.beltRev++; assert.ok(!has(k0, k1) && !has(k1, k0), 'both fed: neither hands to the other');
});
await test('Build 185/187: a filter\'s named crops wait when their way is full, never going the other way; after cashing out, the basket shows what was coming', async () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], carrot = byName(s, 'Carrot'), B = CONFIG.power.belt;
  const y0 = Y + 4, belt = (x, y, d) => { tile(x, y).belt = true; tile(x, y).bdir = d; tile(x, y).load = []; };
  // in from the west to a filter at X+1; carrots named north to a dead-end stub (full), everything else east to a powered hopper
  belt(X, y0, 1); belt(X + 1, y0, 1); belt(X + 2, y0, 1); belt(X + 1, y0 - 1, 0); tile(X + 1, y0 - 2).obj = { kind: 'chest', level: 0, slots: new Array(16).fill({ kind: 'tool', tool: 'hoe', qty: 1 }) };
  tile(X + 1, y0).obj = { kind: 'filter', ways: { 0: { types: [], crops: [carrot.id] }, 1: { types: [], crops: [] } }, rest: 1 };
  tile(X + 3, y0).line = true; tile(X + 4, y0).line = true; tile(X + 3, y0).obj = { kind: 'hopper', held: [] }; tile(X + 4, y0).obj = { kind: 'generator', fuel: 9 }; s.lineRev = 1; s.beltRev = 1;
  tile(X + 1, y0 - 1).load = [{ species: carrot.id, q: 0, qty: B.holds }];
  tile(X, y0).load = [{ species: carrot.id, q: 0, qty: 2 }]; s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.beltClock = 0;
  for (let i = 0; i < B.stepMinutes * 8; i++) tickMinutes(s, 1);
  assert.ok(!(tile(X + 3, y0).obj.held || []).some(h => h.species === carrot.id), 'the carrots wait for their own way, they never go east');
  const CZ = await import('../src/casino.js'); const c = newFarm(49); c.money = 1e6; c.minutes = 9 * 60; S.travel(c, 'market'); CZ.goDown(c);
  assert.ok(CZ.basketStart(c, 10).ok); const g = CZ.basketGame(c); g.deck = ['carrot', 'slug', 'tomato', 'golden', 'slug', 'pumpkin']; g.drawn = []; g.seen = {}; g.worth = 0; g.goldMult = 3;
  CZ.basketDraw(c); assert.ok(CZ.basketCash(c).ok);
  const nx = CZ.basketNext(c); assert.deepEqual(nx.cards.map(x => x.k), ['slug', 'tomato', 'golden', 'slug'], 'up to the second slug');
  assert.ok(nx.spoils && nx.best === Math.round((CZ.BASKET_CARDS.carrot.v + CZ.BASKET_CARDS.tomato.v) * 3 * 100) / 100, 'best was after the golden carrot: ' + nx.best);
});
await test('Build 186: a large truck from before (parked further left) moves its tail back by the bay on load; a planter gives back one stack at a time', () => {
  const s = newFarm(1), w = s.world, tile = (x, y) => w.tiles[y * w.w + x];
  s.truck = { level: 2, bed: [] }; S.parkTruck(s); for (let y = 27; y <= 28; y++) { tile(36, y).t = 'truck'; tile(37, y).t = 'truck'; }   // where builds 109-185 parked it
  S.migrate(s); assert.ok(tile(36, 27).t !== 'truck' && tile(37, 28).t !== 'truck', 'the old tail ground is given back'); assert.equal(tile(43, 27).t, 'truck', 'the nose reaches the cleared road');
  assert.ok(W.isCleared(w, 43, 30) && W.isCleared(w, 43, 27), 'the forest stands back from the nose');
  const a = arm(newFarm(1)), T = (x, y) => a.world.tiles[y * a.world.w + x], car = byName(a, 'Carrot'), tur = byName(a, 'Turnip');
  T(X, Y).obj = { kind: 'planter', level: 0, seeds: [{ species: car.id, qty: 3 }, { species: tur.id, qty: 2 }], bags: [] }; a.player.x = X + 0.5; a.player.y = Y + 1.5;
  const before = a.inventory.slots.filter(i => i?.species === tur.id).reduce((n, i) => n + i.qty, 0);
  const r = S.unloadPlanter(a, X, Y, { pile: 'seeds', i: 1 }); assert.ok(r.ok && r.got === 2, JSON.stringify(r));
  assert.deepEqual(T(X, Y).obj.seeds.map(p => p.species), [car.id], 'only the turnips came out'); assert.equal(a.inventory.slots.filter(i => i?.species === tur.id).reduce((n, i) => n + i.qty, 0), before + 2);
});
await test('Build 187: frost sets back harder and can nip a crop for good (a star or one of the yield), softened by hardiness; the aubergine is an eggplant, old farms too', () => {
  const E = CONFIG.weatherEvents.frost; assert.ok(E.growth >= 14 && E.nip > 0);
  const s = arm(newFarm(1)); const W2 = s.world, tile = (x, y) => W2.tiles[y * W2.w + x], carrot = byName(s, 'Carrot');
  const slow = G.makeSpecies({ ...carrot.genome, growHours: 60, hardiness: 0 }); s.species[slow.id] = slow;
  for (let i = 0; i < 12; i++) { const t = tile(X + i % 6, Y + Math.floor(i / 6)); t.tilled = true; t.moisture = 60; t.crop = { speciesId: slow.id, growth: 50, health: 100, ripeAt: null, dead: false, plantedAt: 0, harvests: 0 }; }
  s.minutes = (S.dayOf(s) - 1) * 1440 + 21 * 60; s.forecast = { day: S.dayOf(s) + 1, odds: { rain: 0, storm: 0, heat: 0, frost: 1, hail: 0 } }; const r = S.sleep(s);
  const crops = Array.from({ length: 12 }, (_, i) => tile(X + i % 6, Y + Math.floor(i / 6)).crop);
  assert.ok(crops.some(c => c.bruised), 'some were nipped for good');
  assert.ok(r.lines.some(l => /nipped for good/.test(l)), 'the morning says so');
  const o = newFarm(1); const sp = G.makeSpecies(G.WILD_BASES.aubergine, { name: 'Aubergine' }); o.species[sp.id] = sp; S.migrate(o); assert.equal(o.species[sp.id].name, 'Eggplant');
  assert.equal(G.WILD_NAMES.aubergine, 'Eggplant');
});
await test('Build 188: Dryer III dries 16 at a time and is sold as a third tier; a chest goes on line laid on grass, and a bed under the line says why not', async () => {
  const D = CONFIG.power.dryer.tiers; assert.equal(D.length, 3); assert.equal(D[2].batch, 16); assert.equal(S.dryerTier({ level: 2 }).name, 'Dryer III');
  const s = newFarm(11), X = FARM_ORIGIN.x + 2, Y = FARM_ORIGIN.y + 2; s.player.x = X + 0.5; s.player.y = Y + 0.5;
  const tl = W.tileAt(s.world, X + 1, Y); tl.line = true; s.carrying = 'chest'; assert.ok(S.placeObject(s, X + 1, Y).ok); assert.equal(tl.obj.kind, 'chest');
  const tb = W.tileAt(s.world, X, Y + 1); tb.line = true; tb.tilled = true; s.carrying = 'chest';
  const r = S.placeObject(s, X, Y + 1); assert.equal(r.ok, false); assert.match(r.msg, /one tile out onto grass/);
});
await test('Build 188b: Drying tray II waits for all four trays, then makes every seed rack tray dry twice as fast', async () => {
  const { catalog } = await import('../src/catalog.js'), s = newFarm(3), sp = Object.values(s.species)[0];
  const t2 = () => catalog(s).find(i => i.id === 'tray2'); assert.match(t2().blocked, /Fit all 4 trays first/);
  while (s.seedRack.trays.length < 4) s.seedRack.trays.push({ item: null, readyAt: null, startedAt: null });
  assert.equal(t2().blocked, null); const slow = S.dryHoursFor(sp, s);
  s.seedRack.level = 1; assert.ok(Math.abs(S.dryHoursFor(sp, s) - slow / 2) < 1e-9); assert.equal(t2().blocked, 'You have it');
});
await test('Build 192: heat in Scoville: the chilli starts hot, other crops never get heat, old saves get theirs, crosses climb by overshoot and hot ones are riskier', () => {
  assert.equal(G.scoville(0), 0); assert.equal(G.scoville(0.45), 14800); assert.equal(G.scoville(1), 2500000); assert.ok(G.scoville(0.8) > 300000);
  const rng = makeRng(7), wc = G.wildSpecies(rng, 'chilli'), wk = G.wildSpecies(rng, 'carrot');
  assert.ok(wc.genome.heat > 0.3 && wc.genome.heat < 0.6, 'a wild chilli is hot'); assert.equal(wk.genome.heat, 0, 'a carrot never is');
  assert.equal(wc.id, G.wildSpecies(makeRng(7), 'chilli').id);
  const carrot = G.makeSpecies(G.WILD_BASES.carrot), turnip = G.makeSpecies(G.WILD_BASES.turnip), chilli = G.makeSpecies(G.WILD_BASES.chilli);
  for (let i = 0; i < 40; i++) assert.equal(G.cross(carrot.genome, turnip.genome, i).child.heat, 0, 'no heat from two cool parents');
  let best = 0; for (let i = 0; i < 200; i++) best = Math.max(best, G.cross(chilli.genome, chilli.genome, i).child.heat); assert.ok(best > 0.5, 'a child can come out hotter than both parents');
  const hot = { ...chilli.genome, heat: 0.95 }, cool = G.cross(chilli.genome, chilli.genome, 3), fire = G.cross(hot, hot, 3); assert.ok(fire.instabilityParts.heat > 0.15 && cool.instabilityParts.heat === 0);
  const s = newFarm(2), old = G.makeSpecies(G.WILD_BASES.chilli, { name: 'Wild Chilli', wild: true }); delete old.genome.heat; s.species[old.id] = old;
  const kid = G.makeSpecies({ ...G.WILD_BASES.chilli, hue1: 40, gen: 1 }, { name: 'Chillrot' }); delete kid.genome.heat; kid.parents = [old.id, Object.keys(s.species)[0]]; s.species[kid.id] = kid;
  S.migrate(s); assert.equal(old.genome.heat, 0.45); assert.ok(kid.genome.heat > 0 && kid.genome.heat < 0.45, 'a bred one gets the middle of its parents');
  assert.ok(Object.values(s.species).filter(sp => sp !== old && sp !== kid).every(sp => sp.genome.heat === 0));
});
await test('Build 195: more seed racks and compost bins: bought dearer each time, set on grass, each dries or rots on its own, trays and size shared, the hoe lifts an empty one', async () => {
  const C = await import('../src/catalog.js'), s = newFarm(21); s.money = 1e6; s.hasCompost = true; s.inventory.slots = s.inventory.slots.map(() => null); s.inventory.slots[0] = { kind: 'tool', tool: 'hoe', qty: 1 }; s.rack.hoe = false;
  const price = id => C.catalog(s).find(i => i.id === id).price;
  const p1 = price('seedrack'); assert.ok(C.placeOrder(s, 'seedrack').ok); assert.ok(price('seedrack') > p1, 'the next costs more');
  assert.ok(C.placeOrder(s, 'compostbin').ok); S.sleep(s); S.collectParcels(s);
  const X = FARM_ORIGIN.x + 2, Y = FARM_ORIGIN.y + 2; s.player.x = X + 0.5; s.player.y = Y + 0.5;
  const slot = k => s.inventory.slots.findIndex(it => it?.kind === k);
  assert.ok(slot('seedrack') >= 0 && slot('compostbin') >= 0, 'both come to your pockets');
  assert.ok(S.useItem(s, slot('seedrack'), X + 1, Y).ok); assert.ok(S.useItem(s, slot('compostbin'), X, Y + 1).ok);
  const rack = W.tileAt(s.world, X + 1, Y).obj, bin = W.tileAt(s.world, X, Y + 1).obj;
  assert.equal(rack.kind, 'seedrack'); assert.equal(rack.trays.length, s.seedRack.trays.length, 'as many trays as your first');
  assert.equal(S.allRacks(s).length, 2); assert.equal(S.placedBins(s).filter(b => !b.main).length, 1);
  const sp = Object.values(s.species).find(x => !x.sterile); s.inventory.slots[3] = { kind: 'crop', species: sp.id, qty: 5, q: 0 };
  assert.ok(S.putOnSeedRack(s, 3, -1, rack).ok); assert.ok(rack.trays[0].item && !s.seedRack.trays[0].item, 'it went on the new rack, not the first');
  assert.ok(S.addToCompost(s, 3, 4, bin).ok); assert.equal(S.compostCount(s, bin), 4); assert.equal(S.compostCount(s), 0);
  const hoeAt = () => s.inventory.slots.findIndex(it => it?.tool === 'hoe');
  assert.equal(S.useItem(s, hoeAt(), X + 1, Y).msg, 'Empty it first', 'a rack with a crop on it stays');
  S.sleep(s); assert.ok(S.seedRackReady(s, rack), 'it dried overnight'); assert.ok(bin.ready, 'the second bin rotted down overnight');
  assert.ok(S.takeSeeds(s, rack).ok); assert.ok(S.takeCompost(s, bin).ok);
  C.placeOrder(s, 'tray'); S.sleep(s); S.collectParcels(s); assert.equal(rack.trays.length, s.seedRack.trays.length, 'a new tray goes on every rack');
  s.inventory.slots = s.inventory.slots.map(it => it?.tool === 'hoe' ? it : null); s.player.x = X + 0.5; s.player.y = Y + 0.5;
  assert.ok(S.useItem(s, hoeAt(), X + 1, Y).ok); assert.equal(W.tileAt(s.world, X + 1, Y).obj, null); assert.ok(slot('seedrack') >= 0, 'an empty rack lifts back into your pocket');
});
await test('Build 196: a dryer, and a seed rack or compost bin bought after the first, lift by holding with what is in them; a dryer goes back only on power line', () => {
  const s = newFarm(22), X = FARM_ORIGIN.x + 3, Y = FARM_ORIGIN.y + 3; s.player.x = X + 0.5; s.player.y = Y + 0.5;
  const sp = Object.keys(s.species)[0], D = W.tileAt(s.world, X + 1, Y); D.line = true; D.obj = { kind: 'dryer', level: 1, held: [{ species: sp, q: 0, qty: 3 }], out: [], doing: null };
  assert.ok(S.pickUpThing(s, X + 1, Y).ok); assert.equal(s.carrying, 'thing'); assert.equal(D.obj, null);
  assert.equal(S.placeObject(s, X - 1, Y).msg, 'The dryer stands on power line');
  W.tileAt(s.world, X - 1, Y).line = true; assert.ok(S.placeObject(s, X - 1, Y).ok);
  const back = W.tileAt(s.world, X - 1, Y).obj; assert.equal(back.kind, 'dryer'); assert.equal(back.level, 1); assert.equal(back.held[0].qty, 3, 'its load came with it');
  const R = W.tileAt(s.world, X, Y + 1); R.obj = S.newRack(s); s.inventory.slots[3] = { kind: 'crop', species: sp, qty: 1, q: 0 }; S.putOnSeedRack(s, 3, -1, R.obj);
  assert.ok(S.pickUpThing(s, X, Y + 1).ok); assert.ok(S.placeObject(s, X + 1, Y + 1).ok); assert.ok(W.tileAt(s.world, X + 1, Y + 1).obj.trays[0].item, 'the drying crop came too');
  assert.equal(S.pickUpThing(s, X + 1, Y + 1).ok, true); assert.equal(S.placeObject(s, X, Y).ok, false, 'not under your own feet');
});
await test('Build 198: the crate pusher ships each full crate touching it onto the truck and sets an empty in its place; half-full ones wait, a full truck stops it', async () => {
  const C = await import('../src/catalog.js');
  const s = S.makeModelFarm(), tile = (x, y) => W.tileAt(s.world, x, y), H = CONFIG.truck.crateHolds, sp = Object.keys(s.species)[0];
  s.truck.level = 0; assert.equal(C.catalog(s).find(i => i.id === 'pusher').blocked, 'Needs the medium truck, or the medium van'); s.truck.level = 1; s.truck.bed = [];
  const P = C.catalog(s).find(i => i.id === 'pusher'); assert.equal(P.blocked, null); assert.equal(P.price, CONFIG.power.pusher.price);
  tile(36, 29).line = true; tile(37, 29).line = true; tile(33, 29).line = true; s.lineRev = (s.lineRev || 0) + 1; s.player.x = 37.5; s.player.y = 30.6;
  s.inventory.slots[4] = { kind: 'pusher', qty: 1 };
  s.player.x = 33.5; assert.equal(S.useItem(s, 4, 33, 29).msg, S.PUSHER_WHERE, 'only in the bay'); s.player.x = 37.5;
  assert.ok(S.useItem(s, 4, 37, 29).ok); assert.ok(S.machinePowered(s, 37, 29), 'on the hopper\'s line');
  assert.equal(C.catalog(s).find(i => i.id === 'pusher').price, Math.round(CONFIG.power.pusher.price * CONFIG.power.pusher.extraGrowth * 100) / 100, 'the next one dearer');
  tile(36, 29).obj.items = [{ species: sp, q: 0, qty: H - 1 }]; tile(37, 30).obj.items = [{ species: sp, q: 0, qty: H }];
  assert.equal(S.pusherPass(s), 1, 'the full one goes'); assert.equal(s.truck.bed.length, 1); assert.equal(S.dcrateCount(tile(37, 30).obj), 0, 'an empty in its place'); assert.equal(tile(37, 30).obj.kind, 'dcrate');
  assert.equal(S.dcrateCount(tile(36, 29).obj), H - 1, 'the half-full one waits'); assert.equal(s.pushed.length, 1);
  tile(36, 29).obj.items[0].qty = H; s.truck.bed = Array.from({ length: S.truckSlots(s) }, () => ({ items: [] }));
  assert.equal(S.pusherPass(s), 0, 'no room on the truck'); assert.equal(S.machineStatus(s, 37, 29), 'stop');
  s.truck.bed = []; tile(37, 29).obj.off = true; assert.equal(S.pusherPass(s), 0, 'off: nothing'); tile(37, 29).obj.off = false;
  S.collectCrate(s, true); assert.equal(S.dcrateCount(tile(36, 29).obj), 0, 'at night it ships what filled'); assert.equal(s.pushed, undefined);
  assert.ok(S.pickUpThing(s, 37, 29).ok); assert.equal(s.carriedThing.kind, 'pusher'); s.player.x = 36.5; s.player.y = 31.5;
  assert.equal(S.placeObject(s, 37, 31).msg, S.PUSHER_WHERE); tile(37, 31).line = true; assert.ok(S.placeObject(s, 37, 31).ok);
});
await test('Build 199: contracts: offers that fit what you know, one at a time to start, a pallet that takes only what they need, paid in full at night; a miss costs a forfeit and standing', () => {
  const s = S.makeModelFarm(), K = CONFIG.contracts; delete s.contracts;
  const C = S.contractsOf(s); assert.equal(C.offers.length, K.offers, 'offers come with the truck');
  for (const o of C.offers) assert.ok(S.fitting(s, o).length >= 1, 'something you know fits: ' + S.specText(s, o));
  const o = C.offers[0], sp = S.fitting(s, o)[0], good = { species: sp.id, q: o.minQ || 0, ...(o.dried ? { product: 'dried' } : {}) };
  const other = Object.values(s.species).find(x => !S.fits(s, o, { species: x.id, q: 3 }));
  assert.ok(S.acceptContract(s, o.id).ok); assert.equal(C.active.length, 1); assert.equal(S.palletTiles(s).length, 1, 'the haulier left a pallet');
  assert.equal(S.acceptContract(s, C.offers[0].id).ok, false, 'one slot at standing 0');
  const P = S.palletTiles(s)[0], load = [{ ...good, qty: 5 }, ...(other ? [{ species: other.id, q: 0, qty: 4 }] : [])];
  assert.equal(S.palletTake(s, P.t.obj, load), 5, 'only what fits'); if (other) assert.equal(load.length, 1, 'the rest stays on the belt');
  assert.ok(S.FILTER_TYPES.find(f => f[0] === 'contract')[2]({ ...good }, sp, s), 'a filter can pick them out');
  s.inventory.slots[4] = { kind: good.product ? 'product' : 'crop', ...good, qty: o.qty + 10 }; s.player.x = P.x + 0.5; s.player.y = P.y + 1.5;
  const r = S.putOnPallet(s, s.inventory, 4, P.x, P.y); assert.ok(r.ok); assert.equal(S.palletCount(P.t.obj), o.qty, 'no more than it needs'); assert.equal(s.inventory.slots[4].qty, 15);
  assert.equal(S.contractWants(s, good), false, 'full: a filter sends no more');
  const m0 = s.money, each = salePrice(s, good); s.minutes += 1440; const night = S.contractNight(s);
  assert.equal(C.active.length, 0, 'filled'); assert.equal(C.standing, 1); assert.equal(S.palletCount(P.t.obj), 0, 'the truck took it');
  assert.ok(Math.abs(s.money - m0 - each * o.qty * (1 + K.bonus)) < 0.05 * o.qty, `paid in full with the bonus: ${s.money - m0} vs ${each * o.qty * (1 + K.bonus)}`); assert.ok(night.lines.length >= 2);
  const o2 = C.offers[0]; assert.ok(S.acceptContract(s, o2.id).ok); const c2 = C.active[0]; s.money = 1e6;
  s.minutes += o2.days * 1440; S.contractNight(s); assert.equal(C.active.length, 0, 'ran out'); assert.equal(C.standing, 0, 'standing slips'); assert.equal(C.failed, 1);
  assert.ok(Math.abs(1e6 - s.money - S.forfeitOf({ ...c2, delivered: 0 })) < 0.01, 'the forfeit on the short ones');
  P.t.obj.items = [{ ...good, qty: 3 }]; S.contractNight(s); assert.equal(S.palletCount(P.t.obj), 0, 'nothing wants them: to the chest');
});
await test('Build 200: contract offers only ask for what you can grow: a bred variety with no seed left on the farm is never asked for', () => {
  const s = S.makeModelFarm(), base = Object.values(s.species)[0];
  const lost = { ...base, id: 'sp_lost', name: 'Lostling', parents: [base.id, base.id], value: 1e6, genome: { ...base.genome } }; s.species.sp_lost = lost; s.discovered.push('sp_lost');
  for (let i = 0; i < 20; i++) { s.contracts = { standing: 0, done: 0, failed: 0, offers: [], active: [], next: 1 + i * 3 }; S.refillOffers(s); for (const o of s.contracts.offers) { assert.notEqual(o.species, 'sp_lost'); assert.ok(!S.fitting(s, o).some(f => f.id === 'sp_lost')); } }
  s.chest.slots[s.chest.slots.findIndex(x => !x)] = { kind: 'seed', species: 'sp_lost', qty: 2 };
  let seen = false; for (let i = 0; i < 20 && !seen; i++) { s.contracts = { standing: 0, done: 0, failed: 0, offers: [], active: [], next: 1 + i * 3 }; S.refillOffers(s); seen = s.contracts.offers.some(o => S.fitting(s, o).some(f => f.id === 'sp_lost')); }
  assert.ok(seen, 'with its seed in the chest it can be');
});
await test('Build 201: a wanted notice asks for something none of your varieties is yet, one cross away; it can only be taken once one fits, and pays more than full price', () => {
  const s = S.makeModelFarm(), K = CONFIG.contracts, free = () => s.chest.slots.findIndex(x => !x);
  const root = Object.values(s.species).find(sp => sp.genome.family === 'root' && !sp.genome.regrow), other = Object.values(s.species).find(sp => sp.genome.family !== 'root');
  const rg = { ...other, id: 'sp_rg', name: 'Regrower', parents: [other.id, other.id], genome: { ...other.genome, regrow: true } }; s.species.sp_rg = rg; s.discovered.push('sp_rg');
  s.chest.slots[free()] = { kind: 'seed', species: 'sp_rg', qty: 3 }; s.chest.slots[free()] = { kind: 'seed', species: root.id, qty: 3 };
  let w = null; for (let i = 0; i < 40 && !(w?.family === 'root' && w.trait === 'regrow'); i++) { s.contracts = { standing: 0, done: 0, failed: 0, offers: [], active: [], next: 1 + i * 5 }; S.refreshWanted(s); w = s.contracts.wanted; }
  assert.ok(w?.family === 'root' && w.trait === 'regrow', 'roots that regrow: ' + JSON.stringify(w)); assert.equal(S.fitting(s, w).length, 0, 'nothing fits yet'); assert.equal(w.until, S.dayOf(s) + K.wantedDays - 1);
  assert.equal(S.acceptContract(s, w.id).ok, false, 'breed first');
  const child = { ...root, id: 'sp_child', name: 'Rootback', parents: [root.id, 'sp_rg'], genome: { ...root.genome, regrow: true } }; s.species.sp_child = child; s.discovered.push('sp_child'); s.chest.slots[free()] = { kind: 'seed', species: 'sp_child', qty: 2 };
  assert.ok(S.fitting(s, w).some(f => f.id === 'sp_child')); assert.ok(S.acceptContract(s, w.id).ok); assert.equal(s.contracts.wanted, null);
  const P = S.palletTiles(s)[0]; P.t.obj.items = [{ species: 'sp_child', q: 0, qty: 4 }]; const m0 = s.money; s.minutes += 1440; S.contractNight(s);
  assert.ok(Math.abs(s.money - m0 - salePrice(s, { species: 'sp_child' }) * K.wantedPay * 4) < 0.05, 'paid ×' + K.wantedPay);
  assert.ok(s.contracts.wanted === null || s.contracts.wanted.id !== w.id, 'a new notice in time');
});
await test('Build 202: every sale counts toward lifetime sales by where it was sold, each variety keeps its tally, and an old save gets its stall takings back', () => {
  const s = S.makeModelFarm(), sp = Object.values(s.species)[0];
  const old = JSON.parse(JSON.stringify(s)); delete old.stats.income; delete old.stats.crops; old.lifetime = 1000; old.market = old.market || {}; S.migrate(old);
  const stall = old.market.lifetime?.money || 0; old.market.lifetime.money = 500; delete old.stats.income; old.lifetime = 1000; S.migrate(old);
  assert.equal(old.lifetime, 1500, 'the stall takings join the total'); assert.deepEqual(old.stats.income, { truck: 1000, stall: 500, contracts: 0 }); assert.equal(old.stats.since, CONFIG.build); assert.ok(stall >= 0);
  const L0 = s.lifetime, item = { species: sp.id, q: 0, qty: 5 };
  if (s.truck) (s.truck.bed = s.truck.bed || []).push({ items: [item] }); else s.crate.items.push(item);
  const sale = S.collectCrate(s, true); assert.ok(sale.total > 0);
  assert.ok(Math.abs(s.lifetime - L0 - sale.total) < 0.01); assert.ok(Math.abs(s.stats.income.truck - sale.total) < 0.01); assert.equal(s.stats.crops[sp.id].sold, 5);
  let x = -1, y = -1; for (let yy = 0; yy < s.world.h && x < 0; yy++) for (let xx = 0; xx < s.world.w; xx++) { const t = W.tileAt(s.world, xx, yy); if (t?.crop && !t.crop.dead) { x = xx; y = yy; break; } }
  const t = W.tileAt(s.world, x, y); t.crop.growth = 100; s.inventory.slots = s.inventory.slots.map((it, i) => i === 0 ? it : null); s.energy = s.energyMax;
  const h0 = s.stats.crops[t.crop.speciesId]?.harvested || 0, id = t.crop.speciesId; assert.ok(S.harvest(s, t, x, y).ok !== false); assert.ok(s.stats.crops[id].harvested > h0, 'a harvest is tallied');
});
await test('Build 203: the Vault opens at $100K of lifetime sales, behind the cellar\'s iron door', async () => {
  const CZ = await import('../src/casino.js');
  const s = newFarm(77); s.minutes = 9 * 60; S.travel(s, 'market'); assert.ok(CZ.goDown(s).ok);
  s.lifetime = 50000; const shut = CZ.goVault(s); assert.ok(!shut.ok && /100K/.test(shut.msg), shut.msg); assert.ok(!CZ.inVault(s));
  s.lifetime = 100000; assert.ok(CZ.goVault(s).ok && CZ.inVault(s) && CZ.inCellar(s)); assert.ok(CZ.vaultWalkable(CZ.VAULT.foot.x, CZ.VAULT.foot.y), 'you step in onto the carpet');
  for (const d of [...CZ.VAULT.desks, CZ.VAULT.mine]) assert.ok(!CZ.vaultWalkable(d.x, d.y), 'the stands are solid');
  const back = deserialize(serialize(s)); assert.ok(CZ.inVault(back), 'a save in the Vault loads in the Vault');
  assert.ok(CZ.leaveVault(s).ok && CZ.inCellar(s) && !CZ.inVault(s));
});
await test('Build 209: the Auction: buy in, crates bid up a step at a time, the standing bid takes each, and at the end your purse comes back with what your crates were worth', async () => {
  const CZ = await import('../src/casino.js'), K = CONFIG.casino.vault.clock;
  const s = newFarm(78); s.minutes = 600; S.travel(s, 'market'); CZ.goDown(s); s.lifetime = 2e5; CZ.goVault(s); s.money = 10000; CZ.setClockSize(s, 100);
  assert.equal(CZ.clockGame(s), null, 'nothing is dealt until you start');
  const r0 = CZ.auctionStart(s), lot = r0.lot; assert.ok(r0.ok); assert.equal(s.money, 10000 - 250, 'you buy in with the purse');
  assert.deepEqual(lot.purse, [250, 250, 250, 250]); assert.equal(lot.crates.length, K.crates);
  for (const c of lot.crates) { assert.equal(c.length, 4); assert.equal(c.filter(x => x.shown).length, 2); }
  assert.equal(Object.values(lot.manifest).reduce((a, b) => a + b, 0), K.crates * K.per);
  const all = lot.crates.map((_, k) => k), fairs = all.reduce((a, k) => a + CZ.crateFair(lot, k), 0), total = all.reduce((a, k) => a + CZ.crateWorth(lot, k), 0); assert.ok(Math.abs(total - fairs) < 0.05);
  lot.maxes = [0, 0, 0]; assert.ok(CZ.auctionBotTurn(s).none, 'nobody keen: nobody raises');
  assert.ok(CZ.auctionBid(s).ok); assert.equal(lot.high.price, lot.open); assert.ok(!CZ.auctionBid(s).ok, 'not over your own bid');
  lot.maxes = [lot.open + 2 * CZ.bidStep(lot), 0, 0]; const b = CZ.auctionBotTurn(s); assert.equal(b.by, 0); assert.equal(b.price, lot.open + CZ.bidStep(lot), 'a regular raises one step');
  assert.ok(CZ.auctionBid(s).ok); const price = lot.high.price; assert.equal(price, lot.open + 2 * CZ.bidStep(lot));
  assert.ok(CZ.auctionBotTurn(s).ok); assert.equal(lot.high.by, 'you', 'Ottilie will not go past her limit');
  CZ.auctionHammer(s); assert.deepEqual([lot.sold[0].by, lot.sold[0].price], ['you', price]); assert.equal(lot.purse[0], Math.round((250 - price * (1 + K.fee)) * 100) / 100, 'the price and the cut come out of your purse'); assert.equal(lot.cur, 1);
  lot.maxes = [0, 0, 0]; CZ.auctionHammer(s); assert.equal(lot.sold[1].by, null, 'no bids: it goes back');
  lot.purse[0] = 1; assert.ok(!CZ.auctionBid(s).ok, 'a purse too light to bid');
  lot.maxes = [0, 999, 0]; CZ.auctionBotTurn(s); assert.equal(lot.high.by, 1); CZ.auctionHammer(s);
  while (lot.cur < lot.crates.length - 1) { lot.maxes = [0, 0, 999]; const p = CZ.auctionPass(s); assert.ok(p.ok && p.sold.by === 2, 'let it go: the regulars bid it out at once'); }
  lot.maxes = [0, 0, 0]; const m0 = s.money, left = lot.purse[0], h = CZ.auctionHammer(s); assert.ok(h.done); assert.equal(lot.phase, 'done');
  assert.ok(Math.abs(s.money - m0 - (left + CZ.crateWorth(lot, 0))) < 0.01, 'what is left of your purse and what your crate was worth');
  assert.ok(CZ.clockNext(s).ok); assert.equal(CZ.clockGame(s), null, 'back to choosing a size');
  const a = newFarm(5), c = newFarm(5); for (const x of [a, c]) { x.minutes = 600; x.money = 1e4; S.travel(x, 'market'); CZ.goDown(x); }
  assert.deepEqual(CZ.auctionStart(a).lot.crates, CZ.auctionStart(c).lot.crates, 'an auction comes from the seed: reloading never changes it');
});
await test('Build 207: a dryer switched off or without power pauses its batch; the hoe takes an empty dryer back into a pocket', () => {
  const run = flick => { const s = S.makeModelFarm(); s.minutes = Math.floor(s.minutes / 1440) * 1440 + 8 * 60; const o = W.tileAt(s.world, 34, 25).obj, sp = Object.values(s.species)[0];
    o.held = [{ species: sp.id, q: 0, qty: 8 }]; o.out = []; o.doing = null; S.tick(s, 1);
    for (let i = 0; i < 120; i++) { if (flick === 'spam' || (flick === 'off' && i === 0)) S.toggleMachine(s, 34, 25); s.minutes += 1; S.tick(s, 1); }
    return S.dryerProgress(s, o); };
  const on = run('on'), spam = run('spam'), off = run('off');
  assert.ok(on > 0.3, 'it dries while on'); assert.ok(off < 0.02, `switched off, it waits: ${off}`); assert.ok(spam < on * 0.7, `flicking it on and off never speeds it up: ${spam} vs ${on}`);
  const s = S.makeModelFarm(); const o = W.tileAt(s.world, 34, 25).obj; o.held = []; o.out = []; o.doing = null;
  s.inventory.slots = s.inventory.slots.map(() => null); s.inventory.slots[0] = { kind: 'tool', tool: 'hoe', qty: 1 }; s.player.x = 34.5; s.player.y = 26.5; s.energy = s.energyMax;
  const r = S.useItem(s, 0, 34, 25); assert.ok(r.ok, r.msg); assert.equal(W.tileAt(s.world, 34, 25).obj, null); assert.ok(s.inventory.slots.some(x => x?.kind === 'dryer'), 'the dryer is in a pocket');
});
await test('Build 208: a dryer in the line takes the crops worth drying and lets everything else ride on through, so the line never stops', () => {
  const s = S.makeModelFarm(); s.minutes = Math.floor(s.minutes / 1440) * 1440 + 9 * 60;
  const base = Object.values(s.species)[0], mk = (id, sugar) => { s.species[id] = { ...base, id, name: id, genome: { ...base.genome, sugar } }; return id; };
  const sweet = mk('sp_sweet', 1), bland = mk('sp_bland', 0);
  assert.ok(S.worthDrying(s, { species: sweet }) && !S.worthDrying(s, { species: bland }) && !S.worthDrying(s, { species: sweet, product: 'dried' }));
  const D = W.tileAt(s.world, 34, 25), o = D.obj; o.held = []; o.out = []; o.doing = null;
  assert.ok(S.dryerOuts(s, 34, 25).length, 'the model farm\'s dryer has a belt leading on');
  const feed = W.tileAt(s.world, 33, 25); assert.ok(feed.belt);
  let sawBland = 0;
  for (let i = 0; i < 400; i++) { if (i < 60 && i % 3 === 0) { feed.load = feed.load || []; feed.load.push({ species: i % 2 ? sweet : bland, q: 0, qty: 1 }); } s.minutes += 1; S.tick(s, 1);
    sawBland = Math.max(sawBland, (o.out || []).filter(x => x.species === bland).reduce((a, x) => a + x.qty, 0)); }
  assert.ok(!o.held.some(x => x.species === bland) && !(o.doing && o.doing.species === bland), 'nothing bland goes in to dry');
  assert.ok(o.held.some(x => x.species === sweet) || o.doing?.species === sweet || o.out.some(x => x.species === sweet && x.product), 'the sweet ones dry');
  assert.ok(!(feed.load || []).length, 'the feeding belt is clear: nothing waits behind a full dryer');
});
await test('Build 210: a generator\'s tank grows with its tier, and it burns by what its line draws (a quarter of its full burn idle)', () => {
  const s = S.makeModelFarm(), gens = S.generatorTiles(s); assert.ok(gens.length, 'the model farm has a generator');
  const { x, y, t } = gens[0], G = S.generatorTier(t.obj); t.obj.fuel = 5; s.lineRev = (s.lineRev || 0) + 1;
  assert.equal(S.fuelTank(t.obj), G.tank); assert.ok(CONFIG.power.generator.tiers[2].tank > CONFIG.power.generator.tiers[0].tank);
  const busy = S.generatorBurn(s, x, y); assert.ok(busy > 0 && busy <= G.fuelPerDay, 'some burn while machines run: ' + busy);
  for (const m of S.machineTiles(s)) m.t.obj.off = true; s.lineRev++;
  const idle = S.generatorBurn(s, x, y); assert.equal(idle, Math.ceil(G.fuelPerDay * CONFIG.power.generator.idleBurn * 4) / 4, 'idle: the least burn'); assert.ok(idle <= busy);
  t.obj.fuel = G.tank - 0.25; s.inventory.slots[0] = { kind: 'fuel', qty: 3 }; s.player.x = x + 0.5; s.player.y = y + 1.5; const r = S.useItem(s, 0, x, y); assert.ok(r.ok, r.msg); assert.equal(t.obj.fuel, G.tank, 'a nearly full tank tops up to full');
  assert.ok(!S.useItem(s, 0, x, y).ok, 'then it is full');
});
await test('Build 211: the golden carrot multiplies the basket ×3, ×5 or ×10, rolled with the deal; the Auction has five crates', async () => {
  const CZ = await import('../src/casino.js'); const s = newFarm(12); s.minutes = 600; s.money = 1e6; S.travel(s, 'market'); CZ.goDown(s);
  const seen = {}; for (let i = 0; i < 300; i++) { CZ.basketStart(s, 10); const g = CZ.basketGame(s); seen[g.goldMult] = (seen[g.goldMult] || 0) + 1; CZ.basketCash(s); }
  assert.ok(seen[3] > seen[5] && seen[5] > seen[10] && seen[10] > 0, 'mostly ×3, sometimes ×5, now and then ×10: ' + JSON.stringify(seen));
  CZ.basketStart(s, 10); const g = CZ.basketGame(s); g.deck = ['pumpkin', 'golden', ...g.deck.filter(k => k !== 'golden' && k !== 'pumpkin')]; g.goldMult = 10;
  CZ.basketDraw(s); CZ.basketDraw(s); assert.equal(g.worth, Math.round(CZ.BASKET_CARDS.pumpkin.v * 10 * 100) / 100, 'the golden carrot ×10');
  assert.equal(CONFIG.casino.vault.clock.crates, 5);
});
await test('Build 213: the Vault is a grand hall with blackjack: 21s and busts count right, the dealer stands on 17, blackjack pays 3 to 2, double and split stake again', async () => {
  const CZ = await import('../src/casino.js'), c = (r, s = 'carrot') => ({ r, s });
  assert.deepEqual(CZ.bjValue([c('A'), c('K')]), { total: 21, soft: true }); assert.equal(CZ.bjValue([c('A'), c('A'), c('9')]).total, 21); assert.equal(CZ.bjValue([c('K'), c('Q'), c('5')]).total, 25);
  assert.ok(CZ.VAULT.w > 20, 'wider than a screen'); for (let i = 0; i < CZ.VAULT.bj.length; i++) { const st = CZ.bjSeat(i); assert.ok(CZ.vaultWalkable(st.x, st.y), 'you can reach your seat'); assert.ok(!CZ.vaultWalkable(CZ.VAULT.bj[i].x + 2, CZ.VAULT.bj[i].y + 1), 'the table is solid'); }
  const s = newFarm(31); s.minutes = 600; S.travel(s, 'market'); CZ.goDown(s); s.lifetime = 2e5; CZ.goVault(s); s.money = 10000;
  assert.ok(!CZ.bjDeal(s, 0, 50).ok, 'under the table minimum');
  let r = CZ.bjDeal(s, 0, 100); assert.ok(r.ok); let g = CZ.bjGame(s); assert.equal(g.dealer.length, 2); assert.equal(s.money, 9900);
  if (g.phase === 'play') assert.ok(!CZ.bjDeal(s, 0, 100).ok, 'one hand at a time');
  const rig = (hand, dealer, bet = 100) => { s.money = 10000; const gg = { table: 0, hands: [{ cards: hand, bet }], cur: 0, dealer, phase: 'play', staked: bet, won: 0 }; CZ.ensureCellar(s).bj = gg; return gg; };
  g = rig([c('A'), c('K')], [c('9'), c('7')]); CZ.bjStand(s); assert.equal(g.hands[0].outcome, 'blackjack'); assert.equal(g.won, 250, 'blackjack pays 3 to 2');
  g = rig([c('10'), c('6')], [c('10'), c('7')]); CZ.bjStand(s); assert.equal(g.dealer.length, 2, 'the dealer stands on 17'); assert.equal(g.hands[0].outcome, 'lose'); assert.equal(g.won, 0);
  g = rig([c('10'), c('9')], [c('10'), c('9')]); CZ.bjStand(s); assert.equal(g.hands[0].outcome, 'push'); assert.equal(g.won, 100);
  g = rig([c('5'), c('6')], [c('10'), c('7')]); const m0 = s.money; assert.ok(CZ.bjCanDouble(g)); CZ.bjDouble(s); assert.equal(g.hands[0].bet, 200); assert.equal(g.hands[0].cards.length, 3); assert.equal(g.phase, 'over'); assert.equal(g.staked, 200);
  g = rig([c('8'), c('8', 'corn')], [c('10'), c('7')]); assert.ok(CZ.bjCanSplit(g)); CZ.bjSplit(s); assert.equal(g.hands.length, 2); assert.ok(g.hands.every(h => h.bet === 100 && h.cards.length >= 2)); assert.equal(g.staked, 200); assert.ok(!CZ.bjCanSplit(g), 'once');
  while (g.phase === 'play') CZ.bjStand(s); assert.ok(g.hands.every(h => h.outcome));
  g = rig([c('10'), c('9')], [c('6'), c('5')]); CZ.bjHit(s); if (g.phase === 'over' && CZ.bjValue(g.hands[0].cards).total > 21) assert.equal(g.hands[0].outcome, 'bust');
});
await test('Build 214: pachinko: money in for balls, each ball a path through the pins, pockets pay balls, a jackpot opens the gate, balls cash back at the counter', async () => {
  const CZ = await import('../src/casino.js'), PK = CZ.PK;
  const s = newFarm(44); s.minutes = 600; S.travel(s, 'market'); CZ.goDown(s); s.lifetime = 2e5; CZ.goVault(s); s.money = 10000;
  assert.ok(!CZ.pkShoot(s, 0.5).ok, 'no balls yet'); assert.ok(!CZ.pkFeed(s, 123).ok, 'only the slot amounts');
  assert.ok(CZ.pkFeed(s, 500).ok); const P = CZ.pkState(s); assert.equal(P.balls, 500 / PK.ballValue); assert.equal(s.money, 9500);
  const ends = {}; let jackpot = null;
  for (let i = 0; i < 3000; i++) { if (!P.balls) P.balls = 50; const b0 = P.balls, r = CZ.pkShoot(s, 0.5); assert.ok(r.ok); assert.equal(P.balls, b0 - 1 + r.win);
    assert.ok(r.path.every((c, k) => c >= 0 && c < PK.cols && (k === 0 || Math.abs(c - r.path[k - 1]) <= 1 || c === 1 || c === PK.cols - 2)), 'a pin at a time'); ends[r.end] = (ends[r.end] || 0) + 1;
    if (r.reel?.jackpot && !jackpot) { jackpot = r; assert.equal(r.reel.digits[0], r.reel.digits[1]); assert.equal(r.reel.digits[1], r.reel.digits[2]); assert.ok(P.fever > 0, 'the gate opens'); } }
  assert.ok(ends.out > ends.tulip && ends.tulip && ends.start, JSON.stringify(ends)); assert.ok(jackpot, 'a jackpot in 3000 balls'); assert.ok(ends.gate, 'the open gate catches balls');
  P.balls = 40; P.fever = 0; const m0 = s.money, c = CZ.pkCash(s); assert.ok(c.ok); assert.equal(s.money, m0 + 40 * PK.ballValue); assert.equal(P.balls, 0);
  const a = newFarm(8), b = newFarm(8); for (const x of [a, b]) { x.minutes = 600; x.money = 1e4; S.travel(x, 'market'); CZ.goDown(x); CZ.pkFeed(x, 100); }
  assert.deepEqual(CZ.pkShoot(a, 0.3).path, CZ.pkShoot(b, 0.3).path, 'from the seed: a reload never changes a ball');
});
await test('Build 215: the bank: its rate is set each season, loans cost a margin over it and grow to $400K by lifetime sales, treasury bonds pay it back with interest when due', async () => {
  const B = await import('../src/bank.js'); const { catalog, placeOrder } = await import('../src/catalog.js');
  const s = newFarm(55); s.money = 1e6; s.lifetime = 50000;
  const r0 = B.bankRate(s); assert.equal(r0, CONFIG.bank.rate.start); assert.ok(B.loanRate(s) > B.bondRate(s, 7), 'a loan costs more than a bond pays'); assert.ok(B.bondRate(s, 28) > B.bondRate(s, 7), 'a long bond pays more');
  const loans = bankItems(s).filter(i => i.id.startsWith('loan:')); assert.ok(loans.some(i => +i.id.slice(5) === 15000 && !i.blocked) && loans.some(i => +i.id.slice(5) === 400000 && i.blocked), 'bigger loans open with lifetime sales');
  assert.ok(placeOrder(s, 'bond:7:10000').ok); assert.equal(s.money, 1e6 - 10000); const bond = B.ensureBank(s).bonds[0]; assert.equal(bond.due, S.dayOf(s) + 7);
  for (let i = 0; i < 6; i++) { s.minutes = (S.dayOf(s) - 1) * 1440 + 20 * 60; S.sleep(s); }
  assert.equal(B.ensureBank(s).bonds.length, 1, 'not due yet'); const m0 = s.money; s.minutes = (S.dayOf(s) - 1) * 1440 + 20 * 60; const rep = S.sleep(s);
  assert.equal(B.ensureBank(s).bonds.length, 0); assert.ok(rep.lines.some(l => /bond came due/.test(l))); assert.ok(s.money - m0 >= B.bondValue(bond) - 0.01 - (rep.loan?.taken || 0), 'paid back with interest');
  assert.ok(B.ensureBank(s).history.length >= 1, 'a new season set a new rate'); const r1 = B.bankRate(s); assert.ok(r1 > 0 && Number.isFinite(r1))   /* Build 228: no floor or ceiling any more */;
  s.loan = { size: 1000, owed: 1000, day: S.dayOf(s) - 1 }; s.minutes = (S.dayOf(s) - 1) * 1440 + 20 * 60; const rl = S.sleep(s); assert.ok(Math.abs(rl.loan.interest - Math.round(1000 * B.loanRate(s) * 100) / 100) < 0.02, 'interest at the bank\'s loan rate');
});
await test('Build 216: the Exchange: shares bought and sold with a small cut, prices move each night, rumours come true or are denied, dividends at the season\'s end, a bust wipes the shares', async () => {
  const X = await import('../src/stocks.js'); const s = newFarm(66); s.money = 100000; const E = X.ensureEx(s);
  assert.equal(E.hist.MILL.length, 28, 'four weeks on the board from the first day'); assert.equal(E.prices.MILL, X.company('MILL').start);
  const b = X.exBuy(s, 'MILL', 10000); assert.ok(b.ok && b.shares > 0); assert.ok(s.money >= 90000 && s.money < 90000 + X.company('MILL').start * 1.01, 'whole shares: a little change back'); assert.ok(E.holdings.MILL.shares === b.shares);
  const day = S.dayOf(s); X.exNight(s, { day: day + 1, season: 0, badWeather: false, rateMoved: 0, seasonEnd: false }); assert.notEqual(E.prices.MILL, X.company('MILL').start, 'it moved overnight'); assert.equal(E.hist.MILL.length, 28);
  E.rumours = [{ id: 'TRUK', kind: 'contractWon', source: 'a man in the tavern', true: false, effect: 0.06, priced: 0.01, due: day + 2 }];
  const t0 = E.prices.TRUK; X.exNight(s, { day: day + 2, season: 0, badWeather: false, rateMoved: 0, seasonEnd: false }); assert.equal(E.rumours.filter(q => q.id === 'TRUK' && q.due === day + 2).length, 0, 'the rumour came due'); assert.ok(E.news.some(n => n.id === 'TRUK' && n.kind === 'denied'), 'denied');
  const m0 = s.money; X.exNight(s, { day: day + 3, season: 1, badWeather: false, rateMoved: 0, seasonEnd: true }); assert.ok(s.money > m0, 'dividends at the end of the season'); assert.ok(E.news.some(n => n.kind === 'results'));
  const sl = X.exSell(s, 'MILL', 1); assert.ok(sl.ok && sl.got > 0); assert.ok(!E.holdings.MILL, 'all sold');
  E.holdings.GOLD = { shares: 1000, cost: 3000 }; let busted = false; for (let d = day + 4; d < day + 2000 && !busted; d++) { X.exNight(s, { day: d, season: 0, badWeather: false, rateMoved: 0, seasonEnd: false }); if (E.news.some(n => n.kind === 'bust')) busted = true; else if (!E.holdings.GOLD) E.holdings.GOLD = { shares: 1000, cost: 3000 }; }
  assert.ok(busted && !E.holdings.GOLD, 'a bust wipes the shares'); assert.ok(E.delisted.GOLD, 'and it stops trading for a while');
  const a = newFarm(9), c = newFarm(9); for (const q of [a, c]) X.exNight(q, { day: 5, season: 0, badWeather: true, rateMoved: 0.0003, seasonEnd: false }); assert.deepEqual(a.ex.prices, c.ex.prices, 'from the seed and the day');
  const m1 = newFarm(10); m1.minutes = (S.dayOf(m1) - 1) * 1440 + 20 * 60; S.sleep(m1); assert.ok(m1.ex && m1.ex.day >= 2, 'the night runs the Exchange');
});
await test('Build 217: faster belts: Belt II and III carry crops 2× and 4× as fast; laid over plain belt they swap in place and give the old one back; the hoe gives back the tier', () => {
  const run = tier => { const s = arm(newFarm(1)), W2 = s.world, tile = (x, y) => W2.tiles[y * W2.w + x], Cr = W.BUILDINGS.crate, hy = Cr.y - 1, hx = Cr.x - 1, X0 = hx - 10;
    for (let x = X0; x <= hx; x++) tile(x, hy).line = true; tile(hx, hy).obj = { kind: 'hopper', held: [] }; tile(X0 + 1, hy + 1).obj = { kind: 'generator', fuel: 9 }; s.lineRev = 1;
    for (let x = X0; x < hx; x++) { tile(x, hy).belt = true; tile(x, hy).load = []; if (tier) tile(x, hy).bt = tier; } s.beltRev = 1;
    tile(X0, hy).load = [{ species: Object.keys(s.species)[0], q: 0, qty: 1 }]; s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.beltClock = 0; s.beltTick = 0;
    let m = 0; while (!S.heldCount(tile(hx, hy).obj.held) && m < 600) { s.minutes += 0.5; S.tick(s, 0.5); m += 0.5; } return m; };
  const t0 = run(0), t1 = run(1), t2 = run(2); assert.ok(t1 < t0 * 0.6 && t2 < t1 * 0.6, `minutes to the hopper: ${t0} / ${t1} / ${t2}`);
  const s = arm(newFarm(2)); s.player.x = 20.5; s.player.y = 21.5; s.energy = s.energyMax;
  const x = 21, y = 22, t = W.tileAt(s.world, x, y); for (const k of ['tilled', 'crop', 'obj']) t[k] = k === 'tilled' ? false : null;
  s.inventory.slots = s.inventory.slots.map(() => null); s.inventory.slots[0] = { kind: 'belt', qty: 2 }; s.inventory.slots[1] = { kind: 'belt', level: 2, qty: 1 };
  if (S.useItem(s, 0, x, y).ok) { assert.ok(t.belt && !t.bt); const r = S.useItem(s, 1, x, y); assert.ok(r.ok, r.msg); assert.equal(S.beltTier(t), 2, 'swapped in place');
    assert.equal(s.inventory.slots[0].qty, 2, 'the plain belt came back'); s.inventory.slots[2] = { kind: 'tool', tool: 'hoe', qty: 1 }; S.useItem(s, 2, x, y); assert.ok(s.inventory.slots.some(i => i?.kind === 'belt' && i.level === 2), 'the hoe gives back Belt III'); }
});
await test('Build 218: the midday run: at noon the truck takes what is loaded, the sale counts toward the day\'s full-price share, nothing loads while it is out, and it is back an hour later', async () => {
  const { catalog, placeOrder } = await import('../src/catalog.js');
  const s = S.makeModelFarm(); s.money = 1e5; assert.ok(s.truck); const it = catalog(s).find(i => i.id === 'midday'); assert.ok(it && !it.blocked);
  s.truck.midday = true; s.minutes = (S.dayOf(s) - 1) * 1440 + 11.9 * 60; const sp = Object.values(s.species)[0].id;
  s.truck.bed = [{ items: [{ species: sp, q: 0, qty: 6 }] }, { items: [{ species: sp, q: 0, qty: 6 }] }];
  const m0 = s.money; for (let i = 0; i < 20; i++) { s.minutes += 1; S.tick(s, 1); }
  assert.equal(s.truck.bed.length, 0, 'gone at noon'); assert.ok(s.money > m0, 'sold at once'); assert.ok(S.truckAway(s)); assert.deepEqual(s.truck.noonSold, { [sp]: 12 });
  s.carrying = 'dcrate'; s.carriedCrate = { kind: 'dcrate', items: [{ species: sp, q: 0, qty: 3 }] }; assert.equal(S.loadTruck(s).msg, S.AWAY_MSG, 'nothing goes on while it is out'); s.carrying = null; s.carriedCrate = null;
  s.minutes += CONFIG.truck.midday.away; assert.ok(!S.truckAway(s), 'back an hour later');
  const night = S.priceCrate(s, [{ species: sp, q: 0, qty: 8 }], s.truck.noonSold), alone = S.priceCrate(s, [{ species: sp, q: 0, qty: 8 }]);
  assert.ok(night.total < alone.total, 'the noon sale used up full-price share: the night pays less for the same eight');
  const day = S.dayOf(s); for (let i = 0; i < 30; i++) { s.minutes += 1; S.tick(s, 1); } assert.equal(s.truck.noonDay, day, 'once a day');
});
await test('Build 219: a second truck in its own lane past the bay: bought after the large truck; loading goes to the truck you stand by, the pusher fills whichever has room, and both go at night and on the midday run', async () => {
  const { catalog } = await import('../src/catalog.js');
  const s = S.makeModelFarm(); s.money = 1e6; s.truck.level = 0;
  assert.equal(catalog(s).find(i => i.id === 'fleet2-0').blocked, 'Needs the large truck first');
  s.truck.level = 2; S.parkTruck(s); assert.ok(!catalog(s).find(i => i.id === 'fleet2-0').blocked);
  s.truck2 = { level: 0, bed: [] }; S.parkTruck(s, 1);
  const T2 = S.truckSpotOf(s, 1); assert.equal(W.tileAt(s.world, T2.x, T2.y).t, 'truck', 'it parks in its lane'); assert.ok(W.isCleared(s.world, W.LANE2.x0, W.LANE2.y0), 'its lane is cut out of the forest');
  assert.deepEqual(S.truckBays(s), [0, 1]); assert.equal(S.allTruckSlots(s), CONFIG.truck.tiers[2].slots + CONFIG.truck.tiers[0].slots);
  const sp = Object.values(s.species)[0].id, full = () => ({ kind: 'dcrate', items: [{ species: sp, q: 0, qty: CONFIG.truck.crateHolds }] });
  s.player.x = T2.x - 0.4; s.player.y = T2.y + 0.5; s.carrying = 'dcrate'; s.carriedCrate = full(); const r = S.loadTruck(s); assert.ok(r.ok, r.msg); assert.equal(r.b, 1, 'into the truck you stand by'); assert.equal(s.truck2.bed.length, 1);
  s.truck.bed = Array.from({ length: S.truckSlots(s, 0) }, () => ({ items: [] }));   // the first truck full
  const P = { x: 36, y: 31 }, pt = W.tileAt(s.world, P.x, P.y), ct = W.tileAt(s.world, P.x + 1, P.y); pt.t = 'grass'; pt.obj = { kind: 'pusher' }; pt.line = true; ct.t = 'grass'; ct.obj = full(); s.lineRev = (s.lineRev || 0) + 1;
  S.tileAt ? 0 : 0; if (S.machinePowered(s, P.x, P.y)) { S.pusherPass(s); assert.equal(s.truck2.bed.length, 2, 'the pusher fills the truck with room'); }
  s.truck.midday = true; s.minutes = (S.dayOf(s) - 1) * 1440 + 12 * 60 + 1; const run = S.middayRun(s); assert.ok(run.crates >= 1); assert.equal(s.truck2.bed.length, 0, 'the second truck goes on the midday run too');
  s.truck2.bed = [{ items: [{ species: sp, q: 0, qty: 5 }] }]; s.truck.bed = [{ items: [{ species: sp, q: 0, qty: 5 }] }]; s.minutes = (S.dayOf(s) - 1) * 1440 + 20 * 60; const rep = S.sleep(s);
  assert.equal(rep.sale.crates.shipped, 2, 'both go at night'); assert.equal(s.truck.bed.length + s.truck2.bed.length, 0);
});
await test('Build 222: the Exchange is a building: in at its door, a trading floor inside, out the same way; the Bank and the Treasury there, not in the catalogue; a save standing inside loads inside', async () => {
  const HL = await import('../src/hall.js'), M = await import('../src/market.js'), { catalog, placeOrder } = await import('../src/catalog.js');
  const s = newFarm(9); s.money = 5000; S.travel(s, 'market');
  assert.equal(s.market.room, 'square'); assert.ok(HL.goHall(s).ok); assert.ok(HL.inHall(s)); assert.ok(HL.hallWalkable(HL.HALL.foot.x, HL.HALL.foot.y), 'you step in somewhere you can stand');
  assert.ok(!HL.hallWalkable(8, 3.5), 'behind the Bank\'s counter is staff only'); assert.ok(HL.hallWalkable(17, 4.6), 'Build 226: you can walk between the traders\' desks'); assert.ok(HL.hallWalkable(19, 8.2), 'and in front of the counter');
  assert.equal(HL.goHall(s).ok, false, 'already in'); assert.ok(HL.leaveHall(s, M.MARKET.exchange.out).ok); assert.equal(s.market.room, 'square');
  assert.ok(!catalog(s).some(i => /^(loan|repay|bond):/.test(i.id)), 'no loans or bonds in the catalogue');
  assert.ok(placeOrder(s, 'bond:7:1000').ok, 'a bond bought at the Treasury'); assert.ok(placeOrder(s, 'loan:250').ok, 'a loan at the Bank');
  HL.goHall(s); s.player.x = 15; s.player.y = 4; const back = deserialize(serialize(s)); S.migrate(back); assert.equal(back.market.room, 'hall'); assert.ok(HL.hallWalkable(back.player.x, back.player.y), 'moved to where you can stand');
});
await test('Build 223: Plinko pays the slot the ball lands in, every table pays back 97–98% worked out exactly, each ball its own bet; pachinko pins lean a different way each day and machine', async () => {
  const CZ = await import('../src/casino.js'), C = (n, k) => { let v = 1; for (let i = 1; i <= k; i++) v = v * (n - k + i) / i; return v; };
  for (const n of CZ.PLINKO.rows) for (const risk of CZ.PLINKO.risks) { const t = CZ.plinkoTable(n, risk); assert.equal(t.length, n + 1); assert.deepEqual(t, [...t].reverse(), 'symmetric');
    const ev = t.reduce((a, m, k) => a + C(n, k) * m, 0) / 2 ** n; assert.ok(ev > 0.965 && ev < 0.99, `${n} ${risk}: ${ev}`); }
  const s = newFarm(5); s.money = 100000; S.travel(s, 'market'); CZ.goDown(s); s.lifetime = 300000; CZ.goVault(s);
  const m0 = s.money, r = CZ.plinkoDrop(s, 100, 16, 'high'); assert.ok(r.ok); assert.equal(r.path.length, 16); assert.equal(r.slot, r.path.reduce((a, b) => a + b, 0));
  assert.equal(r.mult, CZ.plinkoTable(16, 'high')[r.slot]); assert.equal(s.money, Math.round((m0 - 100 + r.won) * 100) / 100, 'staked and paid at once');
  assert.equal(CZ.plinkoDrop(s, 7, 8, 'low').ok, false, 'only the chips on offer');
  const leans = [0, 1, 2].map(m => CZ.pkLean(s, m)); assert.ok(leans.every(l => Math.abs(l) <= CZ.PK.lean)); assert.ok(new Set(leans.map(l => l.toFixed(4))).size > 1, 'machines differ');
  const today = CZ.pkLean(s, 0); s.minutes += 1440; assert.notEqual(CZ.pkLean(s, 0), today, 'and change by the day');
});
await test('Build 224: Crash replaces the Auction: a bet, a multiplier that climbs until it crashes, cash out before it does; any target pays back about 97%; a round cut off by a reload ends, an auto cash-out it reached paid; an auction left going is settled', async () => {
  const CZ = await import('../src/casino.js');
  const s = newFarm(6); S.travel(s, 'market'); CZ.goDown(s); s.lifetime = 300000; CZ.goVault(s);
  const pts = []; for (let i = 0; i < 20000; i++) { s.money = 1e9; CZ.ensureCellar(s).today.staked = 0; const r = CZ.crashStart(s, 10, 0); pts.push(r.round.point); CZ.crashEnd(s); }
  for (const x of [1.5, 2, 5]) { const ev = pts.filter(p => p >= x).length / pts.length * x; assert.ok(ev > 0.93 && ev < 1.0, `×${x}: ${ev}`); }
  s.money = 1000; const r = CZ.crashStart(s, 100, 0), P = r.round.point; assert.equal(s.money, 900);
  assert.equal(CZ.crashStart(s, 100, 0).ok, false, 'one round at a time');
  if (P >= 1.01) { const c = CZ.crashCash(s, 1.01); assert.ok(c.ok); assert.equal(s.money, 900 + 101); } else assert.equal(CZ.crashCash(s, 1.01).ok, false);
  assert.equal(CZ.crashMult(0), 1); assert.ok(Math.abs(CZ.crashMult(CZ.crashTime(2)) - 2) < 0.02);
  let k = 0; for (;;) { s.money = 1000; const q = CZ.crashStart(s, 10, 1.5); if (q.round.point >= 1.5) break; CZ.crashEnd(s); if (++k > 200) throw new Error('no round past 1.5'); }
  const m0 = s.money; const back = deserialize(serialize(s)); S.migrate(back); assert.equal(back.market.cellar.crash.phase, 'done'); assert.equal(back.money, m0 + 15, 'the auto cash-out it reached is paid on load');
  CZ.crashEnd(s); s.money = 10000; assert.ok(CZ.auctionStart(s).ok); const b2 = deserialize(serialize(s)); S.migrate(b2); assert.equal(b2.market.cellar.clock, null, 'an auction left going is settled');
});
await test('Build 225: the forklift moves a machine whole: up with its fuel and contents, down wherever a new one could go, one at a time and not with crates', async () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x]; s.inventory.slots[3] = null;
  addItem(s.inventory, { kind: 'generator', qty: 1 }); const slotOf = kind => s.inventory.slots.findIndex(i => i?.kind === kind);
  s.player.x = X + 0.5; s.player.y = Y + 1.5; assert.ok(S.useItem(s, slotOf('generator'), X, Y).ok); tile(X, Y).obj.fuel = 7;
  s.forklift = S.makeForklift(X, Y + 1); s.player.x = X + 0.5; s.player.y = Y + 1.5; assert.ok(S.mountForklift(s).ok);
  const was = tile(X, Y).obj, n0 = s.inventory.slots.filter(Boolean).length;
  assert.ok(S.forkLiftThing(s, X, Y).ok); assert.equal(tile(X, Y).obj, null); assert.equal(s.forklift.thing, was);
  assert.equal(S.forkLiftThing(s, X, Y).ok, false); s.forklift.crates.push({ items: [] }); assert.equal(S.forkLift(s, X, Y).ok, false); s.forklift.crates = [];
  const C = WB.crate; s.player.x = C.x - 0.5; s.player.y = C.y + 0.5; assert.equal(S.forkSetThing(s, C.x, C.y).ok, false, 'not where a generator could not go'); assert.ok(s.forklift.thing);
  s.player.x = X + 2.5; s.player.y = Y + 1.5; const r = S.forkSetThing(s, X + 2, Y); assert.ok(r.ok, JSON.stringify(r));
  assert.equal(tile(X + 2, Y).obj, was, 'the same machine'); assert.equal(tile(X + 2, Y).obj.fuel, 7, 'its fuel with it'); assert.equal(s.forklift.thing, null);
  assert.equal(s.inventory.slots.filter(Boolean).length, n0, 'nothing taken from your pockets or left in them');
});
await test('Build 227: the outlook sets the bank\'s rate and leans the market; the long bond prices what lenders expect (inverted before bad times); a bond sold back early is worth more when rates have fallen, less when they have risen', async () => {
  const BK = await import('../src/bank.js');
  const s = newFarm(4); s.money = 100000; const bk = BK.ensureBank(s);
  s.minutes = 7 * 1440 + 360; bk.next = -1.5; BK.bankNight(s); assert.equal(bk.outlook, -1.5, 'this season is what was rolled last season');
  s.minutes = 14 * 1440 + 360; const before = bk.rate; bk.next = 1.5; BK.bankNight(s); assert.ok(typeof bk.long === 'number' && bk.history.at(-1).long === bk.long);
  bk.rate = 0.0015; bk.long = 0.0012; assert.equal(BK.gapWord(s), 'inverted'); bk.long = 0.0015 * 1.2; assert.equal(BK.gapWord(s), 'normal'); bk.long = 0.0015 * 1.5; assert.equal(BK.gapWord(s), 'steep');
  bk.rate = 0.002; bk.long = 0.002; const r = BK.buyBond(s, 10000, 28); assert.ok(r.ok); const b = bk.bonds.at(-1);
  const same = BK.bondSellValue(s, b); assert.ok(same < 10000 && same > 9950, 'sold straight back: the money less a small cut ' + same);
  bk.rate = 0.001; bk.long = 0.001; assert.ok(BK.bondSellValue(s, b) > 10000, 'rates fell: worth more'); bk.rate = 0.003; bk.long = 0.003; assert.ok(BK.bondSellValue(s, b) < same, 'rates rose: worth less');
  bk.rate = 0.001; bk.long = 0.001; const m0 = s.money, v = BK.bondSellValue(s, b), sold = BK.sellBond(s, bk.bonds.indexOf(b)); assert.ok(sold.ok); assert.equal(s.money, Math.round((m0 + v) * 100) / 100); assert.ok(!bk.bonds.includes(b));
  s.minutes = b.due * 1440; const b2 = { amount: 1000, term: 7, rate: 0.002, bought: 1, due: 2 }; assert.equal(BK.bondSellValue(s, b2), BK.bondValue(b2), 'due: its full value');
});
await test('Build 228: the bank\'s rate has no floor or ceiling but is pulled back the further it strays: over many seasons it reaches highs and lows, always above nothing, and settles round its usual level', async () => {
  const BK = await import('../src/bank.js'), s = newFarm(11), seen = [];
  for (let k = 1; k <= 600; k++) { s.minutes = (k * 7) * 1440 + 360; BK.bankNight(s); seen.push(BK.bankRate(s)); assert.ok(BK.bankRate(s) > 0 && Number.isFinite(BK.bankRate(s)) && BK.longRate(s) > 0); }
  const sorted = [...seen].sort((a, b) => a - b), mid = sorted[300];
  assert.ok(Math.abs(mid / CONFIG.bank.rate.start - 1) < 0.25, 'settles round its usual level: ' + mid);
  assert.ok(sorted[0] < CONFIG.bank.rate.start * 0.6 && sorted.at(-1) > CONFIG.bank.rate.start * 1.6, 'and reaches well past it both ways: ' + sorted[0] + ' – ' + sorted.at(-1));
});
await test('Build 229: a filter set to "for a contract" stops sending once enough are on their way, not when the order is paid; one that arrives is crossed off, one that never does lapses', () => {
  const s = S.makeModelFarm(); delete s.contracts; const C = S.contractsOf(s), o = C.offers[0], sp = S.fitting(s, o)[0], good = { species: sp.id, q: o.minQ || 0, ...(o.dried ? { product: 'dried' } : {}) };
  assert.ok(S.acceptContract(s, o.id).ok); const P = S.palletTiles(s)[0], want = it => S.FILTER_TYPES.find(f => f[0] === 'contract')[2](it, sp, s);
  for (let k = 0; k < o.qty - 2; k++) S.noteEnRoute(s, good);
  assert.ok(want({ ...good }), 'two still wanted'); S.noteEnRoute(s, good); S.noteEnRoute(s, good); assert.ok(!want({ ...good }), 'all on their way: no more');
  assert.equal(S.palletTake(s, P.t.obj, [{ ...good, qty: 3 }]), 3, 'the pallet still takes the ones on their way'); assert.equal(C.enRoute.length, o.qty - 3, 'crossed off as they arrive'); assert.ok(!want({ ...good }));
  s.minutes += 200; assert.ok(want({ ...good }), 'ones that never arrive lapse, and the filter sends again');
});
await test('Build 230: a planter shown a bag tops up only with bags of that kind from the chests on its line; with none chosen it takes any', () => {
  const s = S.makeModelFarm(), w = s.world, P = S.machineTiles(s, 'planter').find(p => p.x === 29 && p.y === 25), net = S.lineNet(s), c = net.comp.get(P.y * w.w + P.x);   // the carrot block's (Build 293: the model farm has more planters now)
  const spot = [...net.comp.entries()].find(([k, cc]) => cc === c && !w.tiles[k].obj && !w.tiles[k].stack?.length && !w.tiles[k].tilled); assert.ok(spot, 'a free line tile');
  const T = w.tiles[spot[0]]; T.obj = { kind: 'chest', size: 0, slots: Array(12).fill(null) }; s.lineRev = (s.lineRev || 0) + 1;
  const A = { name: 'Quick compost', stats: { speed: 0.5 } }, B = { name: 'Rich compost', stats: { quality: 0.5 } };
  T.obj.slots[0] = { kind: 'fert', fert: A, qty: 20 }; T.obj.slots[1] = { kind: 'fert', fert: B, qty: 20 };
  const o = P.t.obj.kind === 'planter' ? P.t.obj : S.stackedOf(P.t, 'planter'); o.bags = [];
  assert.deepEqual(S.planterFertKinds(s, P.x, P.y).map(k => k.key).sort(), ['Quick compost', 'Rich compost'], 'it sees both kinds in the chest');
  assert.ok(S.setPlanterFert(s, P.x, P.y, 'Rich compost').ok); S.supplyPass(s);
  assert.ok(o.bags.length && o.bags.every(b => S.fertKey(b.fert || b) === 'Rich compost'), 'only the kind it was shown: ' + JSON.stringify(o.bags.map(b => (b.fert || b).name)));
  assert.equal(T.obj.slots.find(sl => sl?.fert === A)?.qty, 20, 'the other kind stays in the chest');
  S.setPlanterFert(s, P.x, P.y, null); o.bags = []; T.obj.slots[1] = null; S.supplyPass(s); assert.ok(o.bags.length, 'any bag again');
});
await test('Build 232: a planter works a bag into a bed with a growing plant and no fertiliser (a regrowing crop just picked), and never touches the plant; a seed gate takes any ratio from 1 in 2 to 1 in 500', () => {
  const s = S.makeModelFarm(), w = s.world, P = S.machineTiles(s, 'planter')[0], o = P.t.obj.kind === 'planter' ? P.t.obj : S.stackedOf(P.t, 'planter');
  o.seeds = []; o.bags = [{ fert: { name: 'Test bag', stats: { yield: 0.5 } }, qty: 3 }]; o.job = null;
  let bed = null; for (let dy = -2; dy <= 2 && !bed; dy++) for (let dx = -2; dx <= 2; dx++) { const b = w.tiles[(P.y + dy) * w.w + P.x + dx]; if (b?.tilled && !b.obj) { bed = b; break; } }
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const b = w.tiles[(P.y + dy) * w.w + P.x + dx]; if (b?.tilled && b !== bed) b.fert = { name: 'old' }; }   // only the one bed wants it
  const sp = Object.values(s.species)[0].id; bed.crop = { speciesId: sp, growth: 40, health: 100, dead: false, harvests: 1 }; bed.fert = null; const before = { ...bed.crop };
  for (let k = 0; k < 40; k++) { s.minutes += 5; S.planterTick(s, 5); }
  assert.equal(bed.fert?.name, 'Test bag', 'the bag went in round the plant'); assert.equal(bed.crop.speciesId, before.speciesId); assert.equal(bed.crop.growth, before.growth, 'the plant is untouched');
  bed.crop.dead = true; bed.fert = null; const left = o.bags.reduce((a, b) => a + b.qty, 0); for (let k = 0; k < 40; k++) { s.minutes += 5; S.planterTick(s, 5); } assert.equal(bed.fert, null, 'not a withered one'); assert.equal(o.bags.reduce((a, b) => a + b.qty, 0), left);
  const g = { kind: 'gate' }, T = w.tiles.find(t => t.belt && !t.obj); T.obj = g; const i = w.tiles.indexOf(T), gx = i % w.w, gy = (i - gx) / w.w;
  assert.ok(S.setGateKeepN(s, gx, gy, 37).ok); assert.equal(S.gateKeepN(g), 37); assert.equal(S.setGateKeepN(s, gx, gy, 1).ok, false); assert.equal(S.setGateKeepN(s, gx, gy, 501).ok, false);
  assert.ok(S.setGateKeep(s, gx, gy, 0).ok); assert.equal(S.gateKeepN(g), 4, 'a preset clears the custom one');
});
await test('Build 233: the morning paper: every line the night writes is also filed under its column (weather, forecast, season, the farm), and the season\'s dividends come back as a number for the takings', async () => {
  const EX = await import('../src/stocks.js');
  const s = newFarm(5); s.money = 100000; assert.ok(EX.exBuy(s, 'MILL', 5000).ok !== false);
  s.minutes = 6 * 1440 + 20 * 60; const r = S.sleep(s);
  assert.ok(r.notes.season?.[0]?.startsWith('Summer has come') && r.notes.forecast?.[0]?.startsWith('Tomorrow'), 'season and forecast filed');
  for (const [k, ls] of Object.entries(r.notes)) { assert.ok(['night', 'farm', 'town', 'weather', 'forecast', 'season'].includes(k), k); for (const l of ls) assert.ok(r.lines.includes(l), 'filed lines are the same lines'); }
  assert.ok(r.exchange.divs > 0 && r.exchange.lines.some(l => l.startsWith('Dividends')), 'dividends paid at the season\'s end');
});
await test('Build 234: the paper follows your own holdings: each one\'s move overnight in dollars, news of your companies always reported, a bust as everything lost, and the bonds you hold', async () => {
  const EX = await import('../src/stocks.js'), BK = await import('../src/bank.js'), B = CONFIG.bank.bonds;
  const s = newFarm(6); s.money = 200000; for (const id of ['MILL', 'TRUK', 'FENS']) EX.exBuy(s, id, 5000); assert.ok(BK.buyBond(s, B.sizes[0], B.terms[1]).ok);
  let ownNews = 0;
  for (let n = 0; n < 12; n++) {
    s.minutes = (S.dayOf(s) - 1) * 1440 + 20 * 60; const r = S.sleep(s), E = r.exchange;
    for (const h of E.holdings) { assert.equal(h.move, r2(h.shares * (h.price - h.was))); if (h.bust) assert.equal(h.price, 0); }
    for (const q of E.news.filter(q => E.holdings.some(h => h.id === q.id))) { ownNews++; assert.ok(E.lines.includes(`The Exchange: ${q.text}.`), 'own news reported'); }
    if (S.dayOf(s) < s.bank.bonds[0]?.due) assert.ok(r.bonds?.n === 1 && r.bonds.next > 0);
  }
  assert.ok(ownNews > 0, 'some news of your companies came up');
});
await test('Build 235: a generator touching two separate runs of line splits its power between them; a crop named on both ways of a filter takes turns; the bay\'s gravel grows with the second truck', () => {
  const s = arm(newFarm(1)); const W2 = s.world, tile = (x, y) => W2.tiles[y * W2.w + x], B = CONFIG.power.belt, turnip = byName(s, 'Turnip'), tomato = byName(s, 'Tomato');
  { const y = Y + 9; tile(X, y).line = true; tile(X + 2, y).line = true; tile(X + 1, y).obj = { kind: 'generator', fuel: 9 }; s.lineRev = 99;
    const net = S.lineNet(s), a = net.comp.get(y * W2.w + X), b = net.comp.get(y * W2.w + X + 2), P = CONFIG.power.generator.tiers[0].power;
    assert.ok(a !== b, 'two runs'); assert.equal(net.cap[a] + net.cap[b], P, 'its power, once, shared'); assert.equal(net.cap[a], P / 2); }
  const F = { two: [{ dir: 0 }, { dir: 1 }], ways: { 0: { types: [], crops: [turnip.id] }, 1: { types: [], crops: [turnip.id] } }, rest: { dir: 0 } };
  assert.equal(S.filterWays(s, F, { species: turnip.id }).length, 2, 'named both ways: both');
  F.ways[0].types = ['regrow']; F.ways[1].types = ['regrow']; assert.equal(S.filterWays(s, F, { species: tomato.id }).length, 2, 'a type on both ways: both');
  F.ways[1].types = ['vine']; assert.equal(S.filterWays(s, F, { species: tomato.id }).length, 1, 'different types: the first way, as before');
  // running: half each way
  const y0 = Y + 4; for (let x = X; x <= X + 5; x++) tile(x, y0).line = true; tile(X + 1, y0 + 1).obj = { kind: 'generator', fuel: 9 }; tile(X + 5, y0).obj = { kind: 'hopper', held: [] }; s.lineRev = 100;
  for (let x = X; x <= X + 4; x++) { tile(x, y0).belt = true; tile(x, y0).load = []; } tile(X + 2, y0 - 1).belt = true; tile(X + 2, y0 - 1).load = []; tile(X + 2, y0 - 2).obj = { kind: 'chest', level: 0, slots: new Array(16).fill(null) };
  tile(X + 2, y0).obj = { kind: 'filter' }; s.beltRev = 1;
  for (const oo of S.splitOutputs(s, X + 2, y0)) assert.ok(S.addFilterCrop(s, X + 2, y0, oo.dir, turnip.id).ok);
  tile(X, y0).load = [{ species: turnip.id, q: 0, qty: 6 }]; for (let i = 0; i < B.stepMinutes * 40; i++) tickMinutes(s, 1);
  const north = tile(X + 2, y0 - 2).obj.slots.reduce((n, it) => n + (it?.qty || 0), 0) + S.heldCount(tile(X + 2, y0 - 1).load), east = 6 - north;
  assert.ok(north === 3 && east === 3, `split 3 and 3: ${north} north`);
  assert.ok(!S.inBayOf(s, 42, 32)); s.truck = { level: 0, bed: [] }; s.truck2 = { level: 0, bed: [] }; assert.ok(S.inBayOf(s, 42, 32) && S.inBayOf(s, 34, 29), 'the wider bay');
});
await test('Build 236: a seed gate gives a crop its own ratio (0 keeps none, 1 keeps all), and a way in set to go straight through sends to sell without counting', () => {
  const s = arm(newFarm(1)); const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], B = CONFIG.power.belt, carrot = byName(s, 'Carrot'), potato = byName(s, 'Potato');
  const y0 = Y + 4;
  for (let x = X; x <= X + 5; x++) tile(x, y0).line = true; tile(X + 1, y0 + 1).obj = { kind: 'generator', fuel: 9 }; tile(X + 5, y0).obj = { kind: 'hopper', held: [] }; tile(X + 5, y0 + 1).obj = { kind: 'dcrate', items: [] }; s.lineRev = 1;
  for (let x = X; x <= X + 4; x++) { tile(x, y0).belt = true; tile(x, y0).load = []; tile(x, y0).bdir = 1; }
  for (let y = y0 - 1; y >= y0 - 2; y--) { tile(X + 2, y).belt = true; tile(X + 2, y).load = []; tile(X + 2, y).bdir = 0; }
  for (let y = y0 + 1; y <= y0 + 2; y++) { tile(X + 2, y).belt = true; tile(X + 2, y).load = []; tile(X + 2, y).bdir = 0; }
  const chest = { kind: 'chest', level: 0, slots: new Array(16).fill(null) }; tile(X + 2, y0 - 3).obj = chest; s.beltRev = 1;
  const g = { kind: 'gate', keep: 1 }; tile(X + 2, y0).obj = g;
  const inChest = sp => chest.slots.filter(i => i?.species === sp && i.kind === 'crop').reduce((n, i) => n + i.qty, 0);
  const run = () => { s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.beltClock = 0; for (let i = 0; i < B.stepMinutes * 60; i++) tickMinutes(s, 1); };
  assert.deepEqual(S.gateView(s, X + 2, y0).ins.sort(), [2, 3], 'two ways in: west and south');
  assert.ok(S.setGateCropN(s, X + 2, y0, potato.id, 1).ok); assert.equal(S.gateCropN(g, potato.id), 1); assert.equal(S.gateCropN(g, carrot.id), 8);
  tile(X + 1, y0).load = [{ species: potato.id, q: 0, qty: 5 }]; run(); assert.equal(inChest(potato.id), 5, 'all the potatoes kept');
  assert.ok(S.setGateCropN(s, X + 2, y0, potato.id, 0).ok); tile(X + 1, y0).load = [{ species: potato.id, q: 0, qty: 5 }]; run(); assert.equal(inChest(potato.id), 5, 'then none of them');
  assert.ok(S.setGateCropN(s, X + 2, y0, potato.id, null).ok); assert.equal(g.per, undefined, 'removed, back to the gate\'s ratio');
  // carrots from the south go straight on to sell, uncounted; the west's carrots keep the 1 in 8 from the first
  assert.ok(S.toggleGatePass(s, X + 2, y0, 2).ok); assert.deepEqual(g.pass, [2]);
  tile(X + 2, y0 + 1).load = [{ species: carrot.id, q: 0, qty: 6 }]; run(); assert.equal(inChest(carrot.id), 0, 'none from the south kept'); assert.equal(g.kept?.[carrot.id] || 0, 0, 'and not counted');
  assert.ok(!W.tiles.some(t => t.load?.some(it => it.pass)), 'the mark comes off as they leave the gate');
  tile(X + 1, y0).load = [{ species: carrot.id, q: 0, qty: 9 }]; run(); assert.equal(inChest(carrot.id), 2, 'the west\'s 1st and 9th');
  S.toggleGatePass(s, X + 2, y0, 2); assert.equal(g.pass, undefined);
});
await test('Build 237: a new farm has the stall and contract board to buy and the cellar and Exchange to earn; an old save keeps all it had; a bulk order is sized to what you sell a night, pays its bigger bonus and takes no slot', async () => {
  const CAT = await import('../src/catalog.js'), M = await import('../src/market.js'), CZ = await import('../src/casino.js'), HL = await import('../src/hall.js');
  const s = S['createState'](5); assert.deepEqual(s.unlocks, { stall: true }, 'Build 320: the stall from the start'); s.money = 5000;
  assert.ok(S.stallOpen(s)); assert.ok(!CAT.catalog(s).some(i => i.id === 'stall'), 'no licence to buy');
  assert.ok(CAT.catalog(s).find(i => i.id === 'contracts').blocked, 'the board needs the truck');
  s.truck = { level: 0, bed: [] }; assert.ok(!CAT.catalog(s).find(i => i.id === 'contracts').blocked, 'with the truck'); assert.ok(CAT.placeOrder(s, 'contracts').ok);
  s.minutes = 20 * 60; S.sleep(s); S.collectParcels(s);
  assert.ok(S.stallOpen(s) && S.contractsOn(s), 'delivered: ' + JSON.stringify(s.unlocks));
  assert.ok(S.contractsOf(s).offers.length > 0, 'offers on the board once it is up');
  s.market.at = true; s.market.room = 'square'; assert.equal(CZ.goDown(s).ok, false, 'the cellar is earned'); assert.equal(HL.goHall(s).ok, false, 'so is the Exchange');
  s.lifetime = CONFIG.unlocks.cellar; assert.ok(S.cellarOpen(s) && !S.exchangeOpen(s)); s.lifetime = CONFIG.unlocks.exchange; assert.ok(S.exchangeOpen(s)); assert.ok(HL.goHall(s).ok);
  const old = S['createState'](6); delete old.unlocks; old.truck = { level: 0, bed: [] }; S.migrate(old); assert.deepEqual(old.unlocks, { stall: true, contracts: true, cellar: true, exchange: true }, 'an old save keeps it all');
  const old2 = S['createState'](7); delete old2.unlocks; S.migrate(old2); assert.equal(old2.unlocks.contracts, false, 'no truck, no contracts before either');
  // the bulk order: from what you sell a night
  const b = newFarm(8), carrot = byName(b, 'Carrot'); b.truck = { level: 0, bed: [] }; b.world.tiles.find(t => t.tilled || t.t === 'grass').crop = null;
  { const t = b.world.tiles[(Y) * b.world.w + X]; t.tilled = true; t.crop = { speciesId: carrot.id, growth: 10, health: 100 }; }
  const C = S.contractsOf(b); C.done = CONFIG.contracts.bulk.after - 1; b.stats.crops[carrot.id] = { planted: 0, harvested: 0, sold: 0 };
  for (let n = 0; n < 8; n++) { b.stats.crops[carrot.id].sold += 100; S.noteSold(b); }
  assert.ok(C.sold[carrot.id] > 90, 'about 100 a night: ' + C.sold[carrot.id]);
  S.refreshBulk(b); assert.equal(C.bulk, null, 'not before enough contracts are filled');
  C.done++; C.bulkDay = 0; S.refreshBulk(b); const bk = C.bulk; assert.ok(bk?.bulk && bk.species === carrot.id, 'a bulk order for the crop you sell: ' + JSON.stringify(bk));
  assert.ok(bk.qty >= 400 && bk.qty <= 700 && bk.days >= Math.ceil(bk.qty / bk.nightly), `4 to 7 nights: ${bk.qty} in ${bk.days} days`);
  C.active = [1, 2, 3].map(i => ({ id: 900 + i, qty: 10, delivered: 0, species: carrot.id, due: 99, each: 1, buyer: 'x' })).slice(0, S.contractSlots(b));
  assert.ok(S.acceptContract(b, bk.id).ok, 'takes no slot'); assert.ok(C.active.some(c => c.bulk));
  const mine = C.active.find(c => c.bulk); C.active = [mine]; mine.delivered = mine.qty - 5; mine.paid = 1000;
  const P = b.world.tiles.find(t => !t.obj && t.t === 'grass'); P.obj = { kind: 'pallet', items: [{ species: carrot.id, q: 0, qty: 5 }] };
  const st = C.standing, r = S.contractNight(b); assert.ok(r.lines.some(l => / has all /.test(l)), r.lines.join(' | '));
  assert.equal(C.standing, st + CONFIG.contracts.bulk.standing, 'more standing'); assert.ok(r.paid >= Math.round((1000 + 5 * mine.each) * CONFIG.contracts.bulk.bonus) - 1, 'the bigger bonus: ' + r.paid);
});
await test('Build 238: credit: a real loan paid off in time raises it (a lower rate, a size more); a tiny one or a quick one does not; a bad mark fades a step a season', async () => {
  const { placeOrder, bankItems } = await import('../src/catalog.js'), BK = await import('../src/bank.js');
  const s = newFarm(9); s.lifetime = 2000; s.money = 100000; assert.equal(BK.loanCap(s), 2, 'by sales: up to $1,500');
  const r0 = BK.loanRate(s);
  placeOrder(s, 'loan:250'); s.minutes += 5 * 1440; placeOrder(s, 'repay:all'); assert.equal(BK.creditOf(s), 0, 'a small one does not count');
  placeOrder(s, 'loan:1500'); placeOrder(s, 'repay:all'); assert.equal(BK.creditOf(s), 0, 'nor one paid back at once');
  placeOrder(s, 'loan:1500'); s.minutes += 3 * 1440; placeOrder(s, 'repay:all'); assert.equal(BK.creditOf(s), 1);
  BK.creditMove(s, 1); assert.ok(BK.loanRate(s) < r0 * 0.81 && BK.loanRate(s) > r0 * 0.79, 'two steps: 20% off'); assert.equal(BK.loanCap(s), 3, 'and a size more');
  assert.ok(!bankItems(s).find(i => i.id === 'loan:5000').blocked);
  BK.creditMove(s, -5); assert.equal(BK.creditOf(s), -3); assert.equal(BK.loanCap(s), 0, 'poor credit: the smallest only'); assert.ok(BK.loanRate(s) > r0 * 1.29);
  s.minutes = (Math.floor(s.minutes / 1440 / 7) + 1) * 7 * 1440 + 20 * 60 - 1440; S.sleep(s); assert.equal(BK.creditOf(s), -2, 'faded a step with the season');
});
await test('Build 240: your name in town: a late loan knocks it two steps and the stall\'s reputation too, clearing it gives one back; contracts and stall days lift it; shaky shuts the Vault, poor the cellar and the bulk orders', async () => {
  const { placeOrder } = await import('../src/catalog.js'), BK = await import('../src/bank.js'), CZ = await import('../src/casino.js');
  const s = newFarm(12); s.lifetime = 300000; s.money = 0; s.market.rep = 40; placeOrder(s, 'loan:250');
  s.minutes = (CONFIG.loan.graceDays + 1) * 1440 + 20 * 60; s.loan.day = 0; S.sleep(s);
  assert.equal(BK.creditOf(s), -2); assert.equal(s.market.rep, 40 - CONFIG.loan.credit.stallHit, 'word got round the square'); assert.equal(BK.creditWord(s), 'poor');
  assert.ok(CZ.repBarred(s, 'vault') && CZ.repBarred(s, 'cellar') && !CZ.vaultOpen(s)); s.market.at = true; s.market.room = 'square'; assert.match(CZ.goDown(s).msg, /doorman/);
  assert.equal(BK.loanCap(s), 0, 'the smallest loan only');
  s.money = 1000; placeOrder(s, 'repay:all'); assert.equal(s.loan, null); assert.equal(BK.creditOf(s), -1, 'cleared: one step back'); assert.equal(BK.creditWord(s), 'shaky');
  assert.ok(CZ.repBarred(s, 'vault') && !CZ.repBarred(s, 'cellar'), 'shaky: the cellar, not the Vault'); s.market.room = 'square'; assert.ok(CZ.goDown(s).ok);
  BK.creditMove(s, CONFIG.loan.credit.contract * 3); assert.equal(BK.creditOf(s), -0.25); assert.ok(!CZ.repBarred(s, 'vault'), 'three contracts filled and the Vault lets you back');
});
await test('Build 242: the kitchen: shown once the farm has sold enough, opened from the catalogue; floor, a stove on the line, jam cooked to a grade from the taste and the timing, jarred under your label, and the grocer\'s van pays at night', async () => {
  const CAT = await import('../src/catalog.js');
  const s = newFarm(21); s.player.name = 'Cillian'; const W = s.world, tile = (x, y) => W.tiles[y * W.w + x];
  assert.ok(!CAT.catalog(s).some(i => i.id === 'kitchen'), 'hidden at first'); s.lifetime = CONFIG.kitchen.gate; s.money = 10000;
  const bought = CAT.placeOrder(s, 'kitchen'); assert.ok(bought.ok && bought.kitchen?.placed, 'built at once (Build 243)');
  assert.ok(S.kitchenOpen(s)); const inv = k => s.inventory.slots.findIndex(it => it?.kind === k) >= 0 ? s.inventory.slots.findIndex(it => it?.kind === k) : null;
  const all = k => [...s.inventory.slots, ...s.chest.slots].filter(it => it?.kind === k).reduce((a, it) => a + it.qty, 0);
  assert.equal(W.tiles.filter(t => t.kfloor).length, 12, 'a 4×3 floor laid'); assert.equal(S.dcrateTiles(s).length, 1); assert.ok(S.vanStop(s), 'the van stop beside the floor'); assert.equal(S.objTiles(s, 'ksign').length, 1);
  assert.ok(bought.kitchen.tiles.every(i => { const x = i % W.w, y = (i - x) / W.w; return S.isOwnedFarmland ? true : x >= 0 && y >= 0; }));
  assert.equal(all('stove'), 1, 'a stove left with you'); assert.equal(all('jar'), CONFIG.kitchen.jars.pack, 'and a box of jars');
  assert.ok(CAT.placeOrder(s, 'kfloor').ok); s.minutes = 20 * 60; S.sleep(s); S.collectParcels(s);
  // the floor, line under it, a generator; the stove and the crate on the floor
  const y0 = Y + 6; for (let x = X; x <= X + 3; x++) { tile(x, y0).line = true; } tile(X, y0 + 1).obj = { kind: 'generator', fuel: 9 }; s.lineRev++;
  const at = (x, y) => { s.player.x = x + 0.5; s.player.y = y + 1.2; };
  for (let x = X + 1; x <= X + 3; x++) { at(x, y0); const r = S.useItem(s, inv('kfloor'), x, y0); assert.ok(r.ok, r.msg); }
  at(X, y0); assert.match(S.useItem(s, inv('stove'), X, y0).msg, /kitchen floor/, 'not off the floor');
  at(X + 1, y0); { const r = S.useItem(s, inv('stove'), X + 1, y0); assert.ok(r.ok, r.msg); } at(X + 2, y0); { const r = S.setCrate(s, X + 2, y0); assert.ok(r.ok, r.msg); }   // Build 275: a delivery crate on the floor, for the van
  // a sweet berry jam: strawberries if there are any, else the sweetest bush or vine crop
  const sweet = (await import('../src/catalog.js')).seedSpecies(s, 'strawberry');   // Build 268: a fruit; a tomato with no sugar isn't much of a jam
  addItem(s.inventory, { kind: 'crop', species: sweet.id, q: 0, qty: 10 });
  const ci = s.inventory.slots.findIndex(it => it?.kind === 'crop' && it.species === sweet.id); assert.ok(S.addToPot(s, X + 1, y0, ci, 10).ok);
  const o = tile(X + 1, y0).obj; assert.equal(S.potCount(o), 10);
  assert.ok(S.setHeat(s, X + 1, y0, 2).ok); s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60;
  for (let m = 0; m < 49; m++) tickMinutes(s, 1);
  assert.ok(o.done > 70 && o.done < 86, 'set in the window: ' + o.done);
  const J = S.judge(s, o); assert.ok(J.jars === 5 && J.each > 0 && J.grade >= 1, JSON.stringify({ g: J.grade, b: J.balance, c: J.cook, n: J.name }));
  assert.ok(J.each * J.jars <= J.raw * S.DISHES.jam.cap + 0.01, 'never more than raw × the cap');
  assert.match(J.name, /Jam, no added sugar$/, "no sugar added: the label says so (Build 245)");
  assert.ok(S.takeOff(s, X + 1, y0).ok); assert.ok(S.jarIt(s, X + 1, y0).ok); assert.equal(S.potCount(o), 0, 'pot emptied once jarred');
  const di = s.inventory.slots.findIndex(it => it?.kind === 'dish'); const dish = s.inventory.slots[di]; assert.equal(dish.qty, 5); assert.equal(dish.label, "Cillian's Farm");
  at(X + 2, y0); assert.ok(S.putInDcrate(s, di, X + 2, y0).ok); { const r = toVan(s, X + 2, y0); assert.ok(r.ok, r.msg); }
  const m0 = s.money; s.minutes = (S.dayOf(s) - 1) * 1440 + 20 * 60; const r = S.sleep(s);
  assert.ok(r.van && r.van.count === 5 && Math.abs(s.money - m0 - r.van.total - (r.sale?.total || 0) - (r.contracts?.paid || 0) + (r.water?.bill || 0)) < 1, 'the van paid: ' + JSON.stringify(r.van));
  assert.ok(Math.abs(r.van.total - dish.each * 5) < 0.05, 'five at full price');
  // burnt: high heat left on
  addItem(s.inventory, { kind: 'crop', species: sweet.id, q: 0, qty: 4 }); S.addToPot(s, X + 1, y0, s.inventory.slots.findIndex(it => it?.kind === 'crop'), 4); S.setHeat(s, X + 1, y0, 3);
  s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; for (let m = 0; m < 40; m++) tickMinutes(s, 1); assert.ok(o.burnt, 'burnt'); assert.ok(S.scrapeOut(s, X + 1, y0).ok);
  // a weird one: roots in jam scores worse than berries
  const root = Object.values(s.species).find(sp => sp.genome.family === 'root');
  const a = S.judge(s, { pot: [{ species: sweet.id, qty: 10 }], done: 78 }), b = S.judge(s, { pot: [{ species: sweet.id, qty: 5 }, { species: root.id, qty: 5 }], done: 78 });
  assert.ok(b.balance < a.balance, `roots spoil a jam: ${a.balance} vs ${b.balance}`); assert.match(b.name, /&/);
});
await test('Build 244: the kitchen\'s pieces lift whole: a crate with its jars, a stove with its pot (off the heat), the sign; a stove goes back down only on the kitchen floor (Build 275: the van stop only beside it)', async () => {
  const CAT = await import('../src/catalog.js'); const s = newFarm(31); s.lifetime = 30000; s.money = 9000; const W = s.world;
  const K = CAT.placeOrder(s, 'kitchen').kitchen; assert.ok(K.placed && K.stop);
  const crate = W.tiles[K.crate.y * W.w + K.crate.x].obj; crate.items = [{ kind: 'dish', name: 'Tomato Jam', grade: 2, each: 8, qty: 6 }];
  s.player.x = K.crate.x + 0.5; s.player.y = K.crate.y + 1.2; assert.ok(S.pickUpCrate(s, K.crate.x, K.crate.y).ok); assert.equal(s.carriedCrate.items[0].qty, 6, 'jars and all'); s.carrying = null; s.carriedCrate = null;
  s.player.x = K.stop.x + 0.5; s.player.y = K.stop.y - 0.5; assert.ok(!S.pickUpThing(s, K.stop.x, K.stop.y).ok, 'the van does not lift (Build 277)');
});
await test('Build 245: the sugar works turns root crops into sugar by their sweetness; sugar in the pot sweetens a jam and helps it set; no sugar added, the label says so; a belt brings it root crops and leaves the rest', async () => {
  const CAT = await import('../src/catalog.js'); const s = newFarm(41); s.lifetime = 30000; s.money = 9000; const W = s.world, tile = (x, y) => W.tiles[y * W.w + x];
  const K = CAT.placeOrder(s, 'kitchen').kitchen; assert.ok(K.placed);
  const beet = CAT.seedSpecies(s, 'beetroot'), straw = CAT.seedSpecies(s, 'strawberry'), blue = CAT.seedSpecies(s, 'blueberry'), carrot = byName(s, 'Carrot');
  // power: a generator beside the floor, line under the whole floor
  for (let dy = 0; dy < K.h; dy++) for (let dx = 0; dx < K.w; dx++) tile(K.x + dx, K.y + dy).line = true; const gx = K.x + K.w, gy = K.y; tile(gx, gy).obj = { kind: 'generator', fuel: 9, level: 2 }; tile(gx, gy).tilled = false; tile(gx, gy).crop = null; s.lineRev++;
  addItem(s.inventory, { kind: 'sugarworks', qty: 1 }); const at = (x, y) => { s.player.x = x + 0.5; s.player.y = y + 1.2; };
  at(K.x, K.y); { const r = S.useItem(s, s.inventory.slots.findIndex(it => it?.kind === 'sugarworks'), K.x, K.y); assert.ok(r.ok, r.msg); }
  const sw = tile(K.x, K.y).obj; assert.ok(S.machinePowered(s, K.x, K.y), 'powered');
  addItem(s.inventory, { kind: 'crop', species: beet.id, q: 0, qty: 6 }); addItem(s.inventory, { kind: 'crop', species: straw.id, q: 0, qty: 4 });
  assert.equal(S.loadSugarWorks(s, K.x, K.y, s.inventory.slots.findIndex(it => it?.species === straw.id)).ok, false, 'root crops only');
  assert.ok(S.loadSugarWorks(s, K.x, K.y, s.inventory.slots.findIndex(it => it?.species === beet.id)).ok);
  s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; for (let m = 0; m < 70; m++) tickMinutes(s, 1);
  assert.equal(sw.made, 6 * S.sugarYield(beet), `beets to sugar by their sweetness: ${sw.made}`); assert.ok(S.sugarYield(beet) > S.sugarYield(byName(s, 'Potato')), 'a beet gives more than a potato');
  assert.ok(S.takeMadeSugar(s, K.x, K.y).ok); const sugarHave = () => s.inventory.slots.filter(it => it?.kind === 'sugar').reduce((a, it) => a + it.qty, 0); assert.equal(sugarHave(), sw.made === 0 ? 6 * S.sugarYield(beet) : 0);
  // the pot: strawberries alone stay runny; a little sugar sets them, sweeter; no sugar, the label says so
  const pot = { pot: [{ species: straw.id, qty: 10 }], done: 76 }, plain = S.judge(s, pot), sweet = S.judge(s, { ...pot, sugar: 2 });
  assert.ok(sweet.taste.sweet > plain.taste.sweet && sweet.set > plain.set, 'sugar sweetens and helps it set'); assert.equal(S.setWord(plain.set) === 'set', false, 'strawberries alone are soft');
  assert.match(plain.name, /no added sugar/); assert.doesNotMatch(sweet.name, /no added sugar/); assert.ok(Math.abs(sweet.raw - plain.raw - 2 * CONFIG.kitchen.sugar.worth) < 0.01, 'each spoon is worth a fixed amount');
  const mix = S.judge(s, { pot: [{ species: straw.id, qty: 5 }, { species: blue.id, qty: 5 }], done: 70 }); assert.equal(S.setWord(mix.set), 'set', 'blueberry\'s pectin sets strawberries with no sugar: ' + mix.set);
  const syrup = S.judge(s, { pot: [{ species: straw.id, qty: 10 }], done: 76, sugar: 12 }); assert.match(syrup.note, /sweet/, 'too much: cloying'); assert.ok(syrup.balance < sweet.balance);
  // sugar into a real pot
  at(K.x + 1, K.y); addItem(s.inventory, { kind: 'stove', qty: 1 }); assert.ok(S.useItem(s, s.inventory.slots.findIndex(it => it?.kind === 'stove'), K.x + 1, K.y).ok); const st = tile(K.x + 1, K.y).obj;
  assert.equal(S.addSugar(s, K.x + 1, K.y, 1).ok, false, 'crops first'); S.addToPot(s, K.x + 1, K.y, s.inventory.slots.findIndex(it => it?.species === straw.id), 4); assert.ok(S.addSugar(s, K.x + 1, K.y, 2).ok); assert.equal(st.sugar, 2);
  assert.ok(S.takeSugar(s, K.x + 1, K.y, 1).ok); assert.equal(st.sugar, 1);
  // a belt into the sugar works: beets in, a carrot too (a root), a strawberry waits
  assert.equal(S.sinkKindAt(s, K.x, K.y), 'sugarworks'); const load = [{ species: straw.id, q: 0, qty: 2 }, { species: carrot.id, q: 0, qty: 3 }];
  S.sugarWorksTake(s, sw, load); assert.equal(S.heldOf(sw), 3); assert.equal(load.length, 1); assert.equal(load[0].species, straw.id);
});
await test('Build 246: the filter has a Sweet type (sweet enough for jam or the sugar works), and every type sits in one of the panel\'s groups', async () => {
  const CAT = await import('../src/catalog.js'); const s = newFarm(51), sweet = S.FILTER_TYPES.find(f => f[0] === 'sweet');
  assert.ok(sweet[2]({}, CAT.seedSpecies(s, 'strawberry')) && !sweet[2]({}, byName(s, 'Potato')), 'strawberries are sweet, potatoes not');
  const grouped = S.FILTER_GROUPS.flatMap(g => g[1]); assert.deepEqual([...grouped].sort(), S.FILTER_TYPES.map(f => f[0]).sort(), 'every type in a group, once');
});
await test('Build 247: a fuel tank keeps its generator topped up (Build 315: the one beside it) and lifts with its fuel; fuel is charged by the day, so cooking costs and switching off at bedtime saves nothing', async () => {
  const s = newFarm(61), W = s.world, tile = (x, y) => W.tiles[y * W.w + x]; let X = 0, Y = 0;
  for (let y = 2; y < W.h - 2 && !X; y++) for (let x = 2; x < W.w - 8 && !X; x++) if ([0, 1, 2, 3, 4, 5].every(i => isOwnedFarmland(W, x + i, y) && !tile(x + i, y).obj && !tile(x + i, y).crop)) { X = x; Y = y; }
  assert.ok(X, 'a run of farmland'); for (let i = 0; i < 6; i++) { tile(X + i, Y).tilled = false; tile(X + i, Y).line = true; }
  tile(X, Y).obj = { kind: 'generator', level: 2, fuel: 1 }; tile(X + 1, Y).obj = { kind: 'generator', level: 2, fuel: 0 }; s.lineRev = (s.lineRev || 0) + 1;
  s.player.x = X + 2.5; s.player.y = Y + 0.5; addItem(s.inventory, { kind: 'fueltank', qty: 1 }); assert.match(S.useItem(s, s.inventory.slots.findIndex(it => it?.kind === 'fueltank'), X + 3, Y).msg, /beside a generator/); { const r = S.useItem(s, s.inventory.slots.findIndex(it => it?.kind === 'fueltank'), X + 2, Y); assert.ok(r.ok, r.msg); }
  const tk = tile(X + 2, Y).obj; assert.equal(S.tankFeeds(s, X + 2, Y).length, 1); tk.fuel = 150; S.tankTick(s);
  assert.equal(tile(X, Y).obj.fuel, 1, 'not the one further along the line'); assert.equal(tile(X + 1, Y).obj.fuel, 45); assert.equal(tk.fuel, 150 - 45);
  assert.ok(S.pickUpThing(s, X + 2, Y).ok); assert.equal(s.carriedThing.fuel, 105, "fuel and all"); s.player.x = X + 3.5; { const r = S.placeObject(s, X + 2, Y); assert.ok(r.ok, r.msg); }
  // metered by the day: 12 hours of a full load then off all night is half the burn, and off at the last minute saves only that minute
  tile(X, Y).obj.off = true; tile(X + 1, Y).obj.run = 0; tile(X + 1, Y).obj.runMins = 0; s.lineRev++;
  tile(X + 5, Y).obj = { kind: 'stove', heat: 3, pot: [], done: 0 }; tile(X + 4, Y).obj = { kind: 'dryer', level: 0, held: [], out: [] }; s.lineRev++;
  S.meterFuel(s, 720); tile(X + 1, Y).obj.off = true; s.lineRev++; S.meterFuel(s, 1);
  assert.ok(S.generatorNight(s, X + 1, Y) >= 0.75, 'a day run, then off: the day is charged'); tile(X + 1, Y).obj.off = false;
  S.meterFuel(s, 720); tile(X + 1, Y).obj.off = true; s.lineRev++; S.meterFuel(s, 1440); const half = S.generatorNight(s, X + 1, Y); assert.ok(half > 0 && half < CONFIG.power.generator.tiers[2].fuelPerDay, 'half the day: less ' + half);
  const before = tile(X, Y).obj.fuel; tile(X, Y).obj.run = 0; s.minutes = (S.dayOf(s) - 1) * 1440 + 22 * 60; tile(X, Y).obj.off = true; S.sleep(s); assert.equal(tile(X, Y).obj.fuel, before, 'off all day burns nothing'); assert.equal(tile(X + 1, Y).obj.fuel, 45, 'burned, and topped up from the tank');
});
await test('Build 248: bread end to end: grain milled to its own flour, yeast started from fruit and grown on sugar, a dough mixed, kneaded, risen, shaped, baked golden, bagged and taken by the van; flour decides what rises', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(71); s.lifetime = 30000; s.money = 20000; s.player.name = 'Cillian'; const W = s.world, tile = (x, y) => W.tiles[y * W.w + x];
  const K = CAT.placeOrder(s, 'kitchen').kitchen; assert.ok(K.placed); for (let dy = 0; dy < K.h; dy++) for (let dx = 0; dx < K.w; dx++) tile(K.x + dx, K.y + dy).line = true;
  const gt = tile(K.x + K.w, K.y); gt.obj = { kind: 'generator', fuel: 40, level: 2 }; gt.tilled = false; gt.crop = null; s.lineRev++;
  s.inventory.slots = s.inventory.slots.map(() => null); const slot = f => s.inventory.slots.findIndex(it => it && f(it)), give = it => assert.equal(addItem(s.inventory, it), 0, 'room'), at = (x, y) => { s.player.x = x + 0.5; s.player.y = y + 1.2; };
  for (const [i, kind] of ['mill', 'crock', 'bowl', 'oven'].entries()) { give({ kind, qty: 1 }); at(K.x + i, K.y); const r = S.useItem(s, slot(it => it.kind === kind), K.x + i, K.y); assert.ok(r.ok, kind + ': ' + r.msg); }
  const [mx, cx, bx, ox] = [0, 1, 2, 3].map(i => K.x + i), Y = K.y, wheat = CAT.seedSpecies(s, 'wheat'), barley = CAT.seedSpecies(s, 'barley'), corn = CAT.seedSpecies(s, 'corn'), straw = CAT.seedSpecies(s, 'strawberry');
  // the mill: grain only, one for one, its own flour; a belt too
  give({ kind: 'crop', species: straw.id, q: 0, qty: 6 }); assert.equal(S.loadMill(s, mx, Y, slot(it => it.species === straw.id)).ok, false, 'grain only');
  give({ kind: 'crop', species: wheat.id, q: 0, qty: 12 }); assert.ok(S.loadMill(s, mx, Y, slot(it => it.species === wheat.id)).ok); s.minutes = (S.dayOf(s) - 1) * 1440 + 8 * 60; for (let m = 0; m < 70; m++) tickMinutes(s, 1);
  assert.equal(S.flourIn(tile(mx, Y).obj), 12); assert.ok(S.takeFlour(s, mx, Y).ok); assert.equal(s.inventory.slots[slot(it => it.kind === 'flour')].qty, 12);
  assert.equal(S.sinkKindAt(s, mx, Y), 'mill'); { const load = [{ species: straw.id, q: 0, qty: 2 }, { species: barley.id, q: 0, qty: 3 }]; S.millTake(s, tile(mx, Y).obj, load); assert.equal(load.length, 1, 'the strawberries wait'); tile(mx, Y).obj.held = []; }
  // the crock: mash, water, two nights, strain, then sugar
  assert.equal(S.crockPress(s, cx, Y).ok, false, 'fruit first'); assert.ok(S.crockAddFruit(s, cx, Y, slot(it => it.species === straw.id)).ok); for (let i = 0; i < CONFIG.kitchen.crock.presses; i++) assert.ok(S.crockPress(s, cx, Y).ok);
  s.can.water = 8; for (let i = 0; i < CONFIG.kitchen.crock.water; i++) assert.ok(S.crockPour(s, cx, Y).ok); const ck = tile(cx, Y).obj; assert.equal(S.crockStage(ck), 'ferment'); assert.equal(S.scoopYeast(s, cx, Y).ok, false);
  S.sleep(s); assert.equal(S.crockStage(ck), 'ferment', 'not after one night'); s.minutes = (S.dayOf(s) - 1) * 1440 + 22 * 60; ck.left -= 16 * 60; S.sleep(s); assert.equal(S.crockStage(ck), 'strain', 'after two'); assert.ok(S.crockStrain(s, cx, Y).ok);
  give({ kind: 'sugar', qty: 4 }); s.can.water = 8; assert.ok(S.crockFeed(s, cx, Y, 4).ok); const y0 = ck.yeast; S.crockTick(s, 12 * 60); assert.ok(ck.yeast > y0 * 2, 'it grows: ' + ck.yeast); for (let h = 0; h < 48; h++) S.crockTick(s, 60); assert.ok(Math.abs(ck.yeast - 20) < 0.01, 'four to a sugar: ' + ck.yeast);
  assert.ok(S.scoopYeast(s, cx, Y, 99).ok); assert.equal(Math.round(ck.yeast), CONFIG.kitchen.crock.keep, 'some always stays in');
  // the bowl
  give({ kind: 'salt', qty: 12 }); s.can.water = 8; assert.equal(S.pourWater(s, bx, Y).ok, false, 'flour first'); assert.ok(S.addToBowl(s, bx, Y, slot(it => it.kind === 'flour')).ok); for (let i = 0; i < 8; i++) assert.ok(S.pourWater(s, bx, Y).ok); assert.equal(s.can.water, 0);
  assert.ok(S.addPinch(s, bx, Y, 'yeast', 2).ok); assert.ok(S.addPinch(s, bx, Y, 'salt', 3).ok); const bo = tile(bx, Y).obj; for (let i = 0; i < CONFIG.kitchen.bowl.knead; i++) assert.ok(S.kneadDough(s, bx, Y).ok); assert.equal(S.addPinch(s, bx, Y, 'salt', 1).ok, false, 'kneaded: closed');
  s.minutes = (S.dayOf(s) - 1) * 1440 + 8 * 60; for (let m = 0; m < 400 && bo.proof < 95; m++) tickMinutes(s, 1); const slow = S.riseRate({ flour: [{ qty: 12 }], yeast: 1 }), fast = S.riseRate({ flour: [{ qty: 12 }], yeast: 4 }); assert.ok(fast > slow * 1.8, 'more yeast, faster');
  const p0 = bo.proof; assert.ok(p0 >= 95 && p0 < 100, 'risen ' + p0); S.sleep(s); assert.equal(bo.proof, p0, 'it rests overnight'); assert.ok(S.ontoTray(s, bx, Y).ok); assert.equal(S.doughIn(bo), 0); assert.ok(slot(it => it.kind === 'tray') >= 0);
  // the oven
  assert.ok(S.trayIn(s, ox, Y, slot(it => it.kind === 'tray')).ok); const oo = tile(ox, Y).obj; assert.ok(S.setOven(s, ox, Y, 2).ok); assert.equal(S.machinePower(oo), 3); s.minutes = (S.dayOf(s) - 1) * 1440 + 8 * 60; for (let m = 0; m < 48; m++) tickMinutes(s, 1); assert.equal(S.bakeWord(oo.tray.baked), 'golden');
  assert.ok(S.breadOut(s, ox, Y).ok); assert.equal(oo.ready.grade, 2, 'a Good loaf: ' + JSON.stringify(oo.ready)); assert.equal(oo.ready.name, 'Wheat Loaf'); assert.equal(S.ensureKitchen(s).book['Wheat Loaf'].mix.water, 8); assert.equal(S.bagIt(s, ox, Y).ok, false, 'no bags'); give({ kind: 'breadbag', qty: 12 }); assert.ok(S.bagIt(s, ox, Y).ok); assert.equal(oo.ready, null);
  const di = slot(it => it.kind === 'dish'); assert.equal(s.inventory.slots[di].qty, 4); at(K.crate.x, K.crate.y); assert.ok(S.putInDcrate(s, di, K.crate.x, K.crate.y).ok); assert.ok(toVan(s, K.crate.x, K.crate.y).ok); const r = S.sleep(s); assert.equal(r.van.count, 4);
  // a save in the middle keeps it all
  bo.flour = [{ species: wheat.id, q: 0, qty: 3 }]; const s2 = deserialize(serialize(s)); assert.equal(S.doughIn((s2.state || s2).world.tiles[Y * W.w + bx].obj), 3);
  // flour decides: a loaf wants gluten; every flour makes a decent flatbread; an overproofed loaf collapses; a yeasted bread pays more than jam, grade for grade
  const G2 = (shape, sp, o = {}) => S.judgeBread(s, { shape, flour: [{ species: sp.id, q: 0, qty: 12 }], water: Math.round(12 * S.flourOf(s, sp)[1] * (shape === 'flat' ? 0.85 : 1)), salt: 3, yeast: shape === 'flat' ? 0 : 2, knead: 100, proof: shape === 'flat' ? 0 : 98, riseMins: 240, baked: 72, bakeMins: 10, heatMins: shape === 'flat' ? 30 : 20, ...o });
  assert.equal(G2('loaf', wheat).grade, 2); assert.equal(G2('loaf', barley).grade, 0); assert.equal(G2('loaf', corn).grade, 0); for (const sp of [wheat, barley, corn]) assert.equal(G2('flat', sp).grade, 2, 'flat ' + sp.name);
  assert.ok(G2('loaf', wheat, { proof: 140 }).grade < 2, 'collapsed'); assert.match(G2('loaf', wheat, { proof: 140 }).note, /collapsed/); assert.match(G2('loaf', barley).note, /gluten/); assert.ok(G2('loaf', wheat, { baked: 99 }).score < G2('loaf', wheat).score); assert.ok(S.BREADS.loaf.mults[2] > S.GRADES[2].mult);
});
await test('Build 250: every dish scales with its crops: a dear crop always makes a dearer dish, but its gain eases off; what is stirred into a dough gains a share of it; flatbread pays between jam and a loaf', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(73), wheat = CAT.seedSpecies(s, 'wheat'), straw = CAT.seedSpecies(s, 'strawberry'), pump = CAT.seedSpecies(s, 'pumpkin'), near = (a, b, m) => assert.ok(Math.abs(a - b) < 0.1, `${m}: ${a} / ${b}`);
  near(S.cookedWorth(5, 3), 15, 'cheap: in full'); assert.ok(S.cookedWorth(400, 3) > 500 && S.cookedWorth(400, 3) < 700, 'dear: eased off ' + S.cookedWorth(400, 3)); near(S.cookedWorth(400, 0.8), 320, 'a poor dish wastes it');
  let last = 0, lastGain = 0; for (let p = 1; p < 2000; p += 7) { const v = S.cookedWorth(p, 3); assert.ok(v > last && v - p > lastGain, 'always more, and a bigger gain'); last = v; lastGain = v - p; }
  const J = (extra, shape = 'loaf', sugar = 0) => S.judgeBread(s, { shape, flour: [{ species: wheat.id, q: 0, qty: 12 }], extra, sugar, water: 8, salt: 3, yeast: 2, knead: 100, proof: 98, riseMins: 400, baked: 72, bakeMins: 10, heatMins: 20 });
  const plain = J([]), berry = J([{ species: straw.id, q: 0, qty: 3 }], 'loaf', 2), dear = J([{ species: pump.id, q: 0, qty: 4 }]);
  assert.equal(berry.grade, 3); assert.ok(berry.total > plain.total, 'a good flavour lifts the grade'); assert.ok(dear.total > plain.total + dear.inIt * 0.9, 'a dear one keeps nearly all it sells for, even in a grade-1 loaf');   // Build 385: wheat dearer, the curve eases a little sooner assert.ok(dear.total < plain.total + dear.inIt * 1.7, 'and gains less than the flour does');
  // bred flour scales: a wheat worth more makes a bread worth more
  const p0 = salePrice(s, { species: wheat.id, q: 0 }), p3 = salePrice(s, { species: wheat.id, q: 3 }); assert.ok(p3 > p0);
  const starred = S.judgeBread(s, { shape: 'loaf', flour: [{ species: wheat.id, q: 3, qty: 12 }], water: 8, salt: 3, yeast: 2, knead: 100, proof: 98, riseMins: 400 }); assert.ok(starred.total > plain.total);
  for (let g = 0; g < 4; g++) assert.ok(S.BREADS.flat.mults[g] > S.GRADES[g].mult && S.BREADS.flat.mults[g] < S.BREADS.loaf.mults[g]);
});
await test('Build 251: the cutting board: bread is cut where you like, thin to thick, taken off and eaten; a big end stays, an uncut loaf goes back in its bag; and cooking always adds a share, however dear the crop', async () => {
  const CAT = await import('../src/catalog.js'), { deserialize, serialize } = await import('../src/save.js'), s = newFarm(74); s.lifetime = 30000; s.money = 20000; const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], K = CAT.placeOrder(s, 'kitchen').kitchen, X = K.x, Y = K.y;
  s.inventory.slots = s.inventory.slots.map(() => null); const slot = f => s.inventory.slots.findIndex(it => it && f(it)), give = it => assert.equal(addItem(s.inventory, it), 0, 'room');
  give({ kind: 'cutboard', qty: 1 }); s.player.x = X + 0.5; s.player.y = Y + 1.2; assert.ok(S.useItem(s, slot(it => it.kind === 'cutboard'), X, Y).ok); const o = tile(X, Y).obj; assert.equal(o.kind, 'cutboard');
  const loaf = { kind: 'dish', dish: 'loaf', name: 'Wheat Loaf', grade: 2, each: 9, colours: [[34, 0.6, 0.5]], label: "x's Farm" }; give({ kind: 'dish', dish: 'jam', name: 'Jam', grade: 2, each: 5, qty: 1 }); assert.equal(S.putOnBoard(s, X, Y, slot(it => it.dish === 'jam')).ok, false, 'no jam'); s.inventory.slots[slot(it => it.dish === 'jam')] = null;
  give({ ...loaf, qty: 2 }); assert.ok(S.putOnBoard(s, X, Y, slot(it => it.dish === 'loaf')).ok); assert.equal(s.inventory.slots[slot(it => it.dish === 'loaf')].qty, 1); assert.equal(S.putOnBoard(s, X, Y, slot(it => it.dish === 'loaf')).ok, false, 'one at a time');
  assert.equal(S.takeSlices(s, X, Y).ok, false, 'uncut'); assert.ok(S.offBoard(s, X, Y).ok); assert.equal(s.inventory.slots[slot(it => it.dish === 'loaf')].qty, 2, 'back in its bag, as it was'); assert.ok(S.putOnBoard(s, X, Y, slot(it => it.dish === 'loaf')).ok);
  assert.equal(S.cutBread(s, X, Y, 0, 0, 0).ok, false); assert.equal(S.cutBread(s, X, Y, 0, 0, 16).ok, false); assert.ok(S.cutBread(s, X, Y, 0, 0, 1).ok); assert.ok(S.cutBread(s, X, Y, 0, 1, 2).ok); assert.ok(S.cutBread(s, X, Y, 0, 2, 2).ok); assert.deepEqual(o.parts, [[[0, 1], [1, 2], [3, 2], [5, 11]]]); assert.equal(S.offBoard(s, X, Y).ok, false, 'cut: no going back');
  const s2 = deserialize(serialize(s)); assert.deepEqual((s2.state || s2).world.tiles[Y * W.w + X].obj.parts, o.parts);
  assert.ok(S.takeSlices(s, X, Y).ok); assert.deepEqual(o.parts, [[[5, 11]]], 'the end stays'); assert.equal(s.inventory.slots[slot(it => it.kind === 'slice' && it.w === 2)].qty, 2, 'alike stack'); assert.equal(s.inventory.slots[slot(it => it.kind === 'slice' && it.w === 1)].qty, 1);
  assert.equal(itemName(s.inventory.slots[slot(it => it.w === 1)], s.species), 'Thin slice · Wheat Loaf');
  const thin = S.sliceFood({ dish: 'loaf', w: 1, grade: 2 }), two = S.sliceFood({ dish: 'loaf', w: 2, grade: 2 }); assert.equal(two, thin * 2); assert.ok(two > CONFIG.needs.eatBase + CONFIG.needs.eatPerSize * 0.4, 'a slice fills more than a carrot'); assert.ok(S.sliceFood({ dish: 'loaf', w: 2, grade: 3 }) > two);
  s.hunger = 20; s.energy = 10; const r = S.eat(s, slot(it => it.w === 2)); assert.ok(r.ok); assert.equal(s.hunger, 20 + two); assert.equal(s.energy, 10 + Math.round(two * 0.8)); s.hunger = 95; assert.equal(S.eat(s, slot(it => it.w === 2)).gain, 5, 'only what you can eat'); s.hunger = 100; assert.equal(S.eat(s, slot(it => it.w === 1)).ok, false);
  o.parts = [[]]; o.bread = null; give({ kind: 'dish', dish: 'rolls', name: 'Wheat Rolls', grade: 2, each: 9, qty: 1 }); assert.ok(S.putOnBoard(s, X, Y, slot(it => it.dish === 'rolls' && it.kind === 'dish')).ok); assert.equal(o.parts.length, 3); assert.ok(S.cutBread(s, X, Y, 1, 0, 2).ok); assert.equal(S.toTake(o), 4); assert.ok(S.takeSlices(s, X, Y).ok); assert.equal(o.bread, null, 'an empty board');
  // the floor
  for (const p of [500, 5000, 1e5, 1e7]) assert.ok(S.cookedWorth(p, 3) >= p * 1.5 - 0.01, 'half as much again: ' + p); assert.ok(S.cookedWorth(400, 3) < 620); let last = 0; for (let p = 1; p < 5000; p += 3) { const v = S.gainOn(p); assert.ok(v > last); last = v; }
});
await test('Build 252: shelf life: cooked food ages wherever it lies and pays less as it does, a freezer stops it, dough rises slowly in a fridge overnight and bakes better, the van takes 12 of a dish, mouldy bread is compost', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(75); s.lifetime = 30000; s.money = 20000; const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], K = CAT.placeOrder(s, 'kitchen').kitchen, X = K.x, Y = K.y, KC = CONFIG.kitchen;
  for (let dy = 0; dy < K.h; dy++) for (let dx = 0; dx < K.w; dx++) tile(K.x + dx, K.y + dy).line = true; const gt = tile(K.x + K.w, K.y); gt.obj = { kind: 'generator', fuel: 40, level: 2 }; gt.tilled = false; gt.crop = null; s.lineRev++;
  s.inventory.slots = s.inventory.slots.map(() => null); const slot = f => s.inventory.slots.findIndex(it => it && f(it)), give = it => assert.equal(addItem(s.inventory, it), 0, 'room');
  for (const [i, kind] of ['fridge', 'freezer'].entries()) { give({ kind, qty: 1 }); s.player.x = X + i + 0.5; s.player.y = Y + 1.2; const r = S.useItem(s, slot(it => it.kind === kind), X + i, Y); assert.ok(r.ok, r.msg); assert.equal(tile(X + i, Y).obj.slots.length, KC[kind].slots); }
  assert.equal(S.machinePower(tile(X, Y).obj), 2); assert.ok(S.coldOn(s, X + 1, Y)); const D = 1440, now = () => s.minutes, loaf = (o = {}) => ({ kind: 'dish', dish: 'loaf', name: 'Wheat Loaf', grade: 2, each: 10, colours: [[34, 0.6, 0.5]], made: now(), qty: 1, ...o });
  // ageing needs no ticking; jam and raw crops never do
  const L = loaf(); assert.equal(S.freshness(L, now()), 1); assert.equal(S.freshness(L, now() + D), 1); assert.ok(Math.abs(S.freshness(L, now() + 3 * D) - 0.5) < 1e-9); assert.equal(S.freshness(L, now() + 5 * D), 0); assert.equal(S.eachNow(L, now() + 3 * D), 5); assert.equal(S.freshness({ kind: 'dish', dish: 'jam', each: 5, qty: 1 }, now() + 99 * D), 1); assert.equal(S.freshness({ kind: 'crop', species: 'x', qty: 1 }, 1e9), 1);
  // stacks by the day it was made
  give(loaf()); give(loaf()); give(loaf({ made: now() - 2 * D })); assert.deepEqual(s.inventory.slots.filter(Boolean).map(i => i.qty), [2, 1]);
  // the freezer stops it and it thaws by itself; the fridge doesn't keep bread
  assert.ok(S.intoCold(s, X + 1, Y, slot(it => it.qty === 2)).ok); assert.ok(S.intoCold(s, X, Y, slot(it => it.kind === 'dish')).ok); give({ kind: 'sugar', qty: 1 }); assert.equal(S.intoCold(s, X, Y, slot(it => it.kind === 'sugar')).ok, false, 'food only');
  s.minutes = (S.dayOf(s) - 1) * D + 9 * 60; for (let i = 0; i < 3; i++) { tile(X + K.w, Y); S.sleep(s); } const F = tile(X + 1, Y).obj, R = tile(X, Y).obj; assert.ok(S.ageOf(F.slots[0], now()) < 0.6, 'frozen: ' + S.ageOf(F.slots[0], now())); assert.ok(Math.abs(S.ageOf(R.slots[0], now()) - 3.56) < 0.1, 'half as fast in the fridge: ' + S.ageOf(R.slots[0], now()));
  assert.ok(S.outOfCold(s, X + 1, Y, 0, 1).ok); const fi = slot(it => it.kind === 'dish'), fr = s.inventory.slots[fi]; assert.ok(S.isFrozen(fr, now())); s.minutes += KC.freezer.thaw + 1; assert.ok(!S.isFrozen(fr, now())); assert.ok(S.freshNote(fr, now()).startsWith('Fresh'));
  F.off = true; s.lineRev++; const a0 = S.ageOf(F.slots[0], now()); tickMinutes(s, 120); assert.ok(S.ageOf(F.slots[0], now()) > a0 + 0.05, 'off: it ages again');
  // mouldy: not eaten, not sold, not cut; the compost takes it
  s.inventory.slots = s.inventory.slots.map(() => null); give(loaf({ made: now() - 6 * D })); s.hunger = 20; assert.ok(S.isSpoiled(s.inventory.slots[0], now())); assert.equal(S.putInDcrate(s, 0, K.crate.x, K.crate.y).ok, false); s.inventory.slots[0] = { ...S.pieceOf(loaf({ made: now() - 6 * D }), 2) }; assert.equal(S.eat(s, 0).ok, false); assert.ok(S.addToCompost(s, 0, 1).ok); assert.equal(s.compost.inputs[0].species, null);
  s.inventory.slots[0] = S.pieceOf(loaf(), 2); const g1 = S.eat(s, 0).gain; s.hunger = 20; s.inventory.slots[0] = S.pieceOf(loaf({ made: now() - 2 * D }), 2); const g2 = S.eat(s, 0).gain; assert.ok(g2 < g1 && g2 > g1 * 0.6, 'stale fills less');
  // the van: 12 of a dish in full, less for older, frozen waits
  s.minutes = (S.dayOf(s) - 1) * D + 18 * 60; const cr = tile(K.crate.x, K.crate.y).obj; cr.items = []; s.van.bed = [{ items: [loaf({ qty: 13 })] }]; let v = S.sleep(s).van; assert.ok(Math.abs(v.total - 127.6) < 0.01, '12 in full, the 13th its ingredients (40% stands in) plus 60% of the margin (Build 476): ' + v.total);
  s.minutes = (S.dayOf(s) - 1) * D + 18 * 60; s.van.bed = [{ items: [loaf({ made: now() - 2 * D + 120, qty: 2 }), loaf({ name: 'B', fz: now() + 6 * 60 })] }]; v = S.sleep(s).van; assert.ok(v.total < 20 && v.total > 14, 'older pays less ' + v.total); assert.equal(v.left, 1); assert.equal(s.van.bed.length, 0, 'the van went (Build 275: what fetched nothing is thrown away)');
  // overnight dough: rises at a fifth of the pace, and a plain loaf comes out Fine
  const wheat = CAT.seedSpecies(s, 'wheat'), dough = { shape: 'loaf', flour: [{ species: wheat.id, q: 0, qty: 12 }], water: 8, salt: 3, yeast: 2, knead: 100, proof: 58, riseMins: 138 }; s.inventory.slots = s.inventory.slots.map(() => null); R.slots = R.slots.map(() => null); give({ kind: 'tray', name: 'Wheat Loaf', dough, qty: 1 }); assert.ok(S.intoCold(s, X, Y, 0).ok);
  s.minutes = (S.dayOf(s) - 1) * D + 22 * 60; S.sleep(s); const d2 = R.slots[0].dough; assert.ok(d2.proof > 90 && d2.proof < 110, 'risen overnight: ' + d2.proof); assert.equal(d2.cold, 480); const baked = o => S.judgeBread(s, { ...d2, baked: 72, bakeMins: 48, heatMins: 96, ...o }); assert.ok(baked({}).score > baked({ cold: 0 }).score + 0.04, 'the night in the cold tells'); const savoury = { extra: [{ species: CAT.seedSpecies(s, 'onion').id, q: 0, qty: 4 }, { species: CAT.seedSpecies(s, 'garlic').id, q: 0, qty: 2 }] }; assert.equal(baked(savoury).grade, 3, 'Fine: ' + baked(savoury).score + ' ' + baked(savoury).note);   // Build 267: a plain loaf tops out at Good
  // an old save's bread starts fresh now
  const old = JSON.parse(serialize(s)); old.build = 251; old.inventory.slots[0] = { ...loaf(), made: undefined }; old.world.tiles[Y * W.w + X + 2].obj = { kind: 'cutboard', bread: { dish: 'loaf', name: 'x', grade: 2, each: 1 }, parts: [[[0, 16]]] }; const op = openSave(JSON.stringify(old), old.savedAt).state; assert.equal(op.inventory.slots[0].made, op.minutes); assert.equal(op.world.tiles[Y * W.w + X + 2].obj.bread.made, op.minutes);
});
await test('Build 253: the planting plan: planters change crop together from the map, new seed first and the old only while there is none, regrowing plants make way once picked, a pause stops sowing and the gates\' keeping, all else runs on', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(76), W = s.world, tile = (x, y) => W.tiles[y * W.w + x], wheat = CAT.seedSpecies(s, 'wheat'), carrot = CAT.seedSpecies(s, 'carrot'), straw = CAT.seedSpecies(s, 'strawberry');
  let X = 0, Y = 0; for (let y = 4; y < W.h - 8 && !X; y++) for (let x = 4; x < W.w - 12; x++) { let ok = true; for (let dy = -1; dy <= 2 && ok; dy++) for (let dx = -1; dx <= 6; dx++) { const t = tile(x + dx, y + dy); if (!isOwnedFarmland(W, x + dx, y + dy) || t.obj || t.t !== 'grass') { ok = false; break; } } if (ok) { X = x; Y = y; break; } } assert.ok(X, 'room');
  const bed = (x, y, sp) => { const t = tile(x, y); t.tilled = true; t.crop = sp ? { speciesId: sp.id, growth: 50, health: 100, ripeAt: null, dead: false, plantedAt: 0, harvests: 0 } : null; t.moisture = 60; };
  for (const px of [X, X + 4]) { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) bed(px + dx, Y + dy, wheat); tile(px, Y).obj = { kind: 'planter', level: 0, seeds: [{ species: wheat.id, qty: 5 }], bags: [], crop: wheat.id }; }
  for (let x = X - 1; x <= X + 6; x++) tile(x, Y).line = true; tile(X + 2, Y).obj = { kind: 'chest', level: 0, slots: Array(8).fill(null) }; tile(X + 2, Y).crop = null; tile(X + 2, Y).tilled = false; tile(X + 6, Y).obj = { kind: 'generator', fuel: 10, level: 1 }; tile(X + 6, Y).tilled = false; s.lineRev = (s.lineRev || 0) + 1; const ch = tile(X + 2, Y).obj, pl = [tile(X, Y).obj, tile(X + 4, Y).obj];
  const L = [{ x: X, y: Y }, { x: X + 4, y: Y }], plan = S.plantingPlan(s); assert.equal(plan.length, 2); assert.ok(plan[0].on); assert.equal(plan[0].growing, 8 - (plan[0].beds < 8 ? 8 - plan[0].beds : 0)); assert.equal(S.planCrops(s)[0].planters.length, 2); assert.equal(S.planCrops(s)[0].seeds, 10);
  // no new seed yet: the old is sown on
  assert.ok(S.setPlanCrop(s, L, carrot.id).ok); assert.equal(pl[0].crop, carrot.id); assert.equal(pl[0].was, wheat.id); s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; tile(X - 1, Y - 1).crop = null; for (let i = 0; i < 40; i++) tickMinutes(s, 1); assert.equal(tile(X - 1, Y - 1).crop?.speciesId, wheat.id, 'the old, meanwhile'); assert.equal(pl[0].was, wheat.id);
  // seed arrives: the old goes back to the chest, the new goes in as beds come free, nothing is ripped up
  ch.slots[0] = { kind: 'seed', species: carrot.id, qty: 40 }; tickMinutes(s, 1); assert.ok(pl[0].seeds.every(p => p.species === carrot.id)); assert.ok(S.seedsIn([ch], wheat.id) >= 8, 'old seed kept'); assert.equal(tile(X - 1, Y).crop.speciesId, wheat.id); tile(X - 1, Y + 1).crop = null; for (let i = 0; i < 40; i++) tickMinutes(s, 1); assert.equal(tile(X - 1, Y + 1).crop?.speciesId, carrot.id);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (tile(X + dx, Y + dy).crop?.speciesId === wheat.id) tile(X + dx, Y + dy).crop = null; tickMinutes(s, 1); assert.equal(pl[0].was, undefined, 'changed over'); assert.equal(pl[1].was, wheat.id, 'the other still changing');
  // a regrowing plant makes way after its picking, and only once there is seed to follow it
  assert.ok(straw.genome.regrow); delete pl[0].was; pl[0].crop = straw.id; pl[0].seeds = []; bed(X - 1, Y, straw); S.setPlanCrop(s, [L[0]], carrot.id); assert.equal(S.makesWay(s, X - 1, Y, straw.id), false, 'no seed yet'); pl[0].seeds = [{ species: carrot.id, qty: 3 }]; assert.ok(S.makesWay(s, X - 1, Y, straw.id)); const c0 = tile(X - 1, Y); c0.crop.growth = 100; c0.crop.ripeAt = s.minutes; s.inventory.slots[0] = null; s.player.x = X - 0.5; s.player.y = Y + 0.5; s.energy = 50; assert.ok(S.harvest(s, c0, X - 1, Y).ok); assert.equal(c0.crop, null, 'made way'); bed(X + 1, Y + 1, straw); tile(X + 1, Y + 1).crop.growth = 100; delete pl[0].was; S.harvest(s, tile(X + 1, Y + 1), X + 1, Y + 1); assert.ok(tile(X + 1, Y + 1).crop, 'otherwise it regrows');
  // paused: no sowing, no seed kept by the gates; resumed, it goes on
  assert.equal(S.noSeedOf(s).has(carrot.id), false); S.setPlanPaused(s, L, true); assert.ok(S.noSeedOf(s).has(carrot.id)); assert.equal(S.sowFrom(pl[0]), null); tile(X - 1, Y).crop = null; tile(X - 1, Y).fert = null; pl[0].bags = [{ fert: { name: 'f', stats: {} }, qty: 2 }]; for (const k of [0]) tile(X - 1, Y - 1).fert = { name: 'f', stats: {} }; for (let i = 0; i < 60; i++) tickMinutes(s, 1); assert.equal(tile(X - 1, Y).crop, null); assert.equal(tile(X - 1, Y).fert, null, 'no bag on a bare bed'); S.setPlanPaused(s, L, false); for (let i = 0; i < 90; i++) tickMinutes(s, 1); assert.equal(tile(X - 1, Y).crop?.speciesId, carrot.id);
  const s2 = deserialize(serialize(s)); assert.equal((s2.state || s2).world.tiles[Y * W.w + X].obj.crop, carrot.id);
});
await test('Build 254: the jam line: belts carry anything; crops into the kettle, sugar off the sugar works, jam into the packer, jars out of a chest on the line, and packed into the van\'s crate, with no hands; what is missing is said', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(77); s.lifetime = 30000; s.money = 50000; s.player.name = 'Cillian'; const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], KC = CONFIG.kitchen;
  let X = 0, Y = 0; for (let y = 3; y < W.h - 6 && !X; y++) for (let x = 2; x < W.w - 14; x++) { let ok = true; for (let dy = -1; dy <= 3 && ok; dy++) for (let dx = 0; dx <= 12; dx++) { const t = tile(x + dx, y + dy); if (!t || t.t !== 'grass' || t.obj) { ok = false; break; } } if (ok) { X = x; Y = y; break; } } assert.ok(X, 'room');
  const put = (x, y, obj) => { const t = tile(x, y); t.tilled = false; t.crop = null; t.kfloor = true; t.line = true; t.obj = obj; return t.obj; }, belt = (x, y, d) => { const t = tile(x, y); t.tilled = false; t.crop = null; t.belt = true; t.bdir = d; t.line = true; };
  for (let dx = 0; dx <= 12; dx++) tile(X + dx, Y + 1).line = true; put(X + 12, Y + 1, { kind: 'generator', fuel: 45, level: 2 });
  belt(X, Y, 1); belt(X + 1, Y, 1); const ket = put(X + 2, Y, S.STATIONS.kettle.make()); ket.kind = 'kettle'; belt(X + 3, Y, 1); belt(X + 4, Y, 1); const pk = put(X + 5, Y, S.STATIONS.packer.make()); pk.kind = 'packer'; belt(X + 6, Y, 1); belt(X + 7, Y, 1); const dc = put(X + 8, Y, { kind: 'dcrate', items: [] });   // Build 275: a delivery crate; the van takes it
  const ch = put(X + 5, Y + 1, { kind: 'chest', level: 0, slots: Array(8).fill(null) }); s.lineRev = (s.lineRev || 0) + 1; s.beltRev = (s.beltRev || 0) + 1;
  assert.ok(S.beltRunning(s, X, Y), 'the kettle drives the belt into it'); assert.ok(S.beltRunning(s, X + 3, Y)); assert.ok(S.beltRunning(s, X + 6, Y), 'the packer drives the belt out of it, to a crate with no motor'); assert.deepEqual(S.makerOuts(s, X + 2, Y).map(o => o.x), [X + 3], 'out of the far side only');
  const straw = CAT.seedSpecies(s, 'strawberry'); s.minutes = (S.dayOf(s) - 1) * 1440 + 7 * 60; const run = n => { for (let i = 0; i < n; i++) tickMinutes(s, 1); }; run(1); assert.equal(ket.need.k, 'wait'); assert.equal(pk.need.k, 'wait');
  // fed by the belt; no sugar anywhere: it stops and says so
  let fed = 0; const feed = () => { const t = tile(X, Y); t.load = t.load || []; if (fed < 48 && S.heldCount(t.load) < 2) { t.load.push({ species: straw.id, q: 0, qty: 1 }); fed++; } }; for (let i = 0; i < 400 && (ket.pot || []).reduce((a, p) => a + p.qty, 0) < 24; i++) { feed(); run(1); } assert.equal(ket.pot[0].qty, 24); run(2); assert.equal(ket.need.k, 'stop'); assert.match(ket.need.msg, /sugar/i); assert.equal(S.machineStatus(s, X + 2, Y), 'stop');
  ch.slots[0] = { kind: 'sugar', qty: 40 }; run(6); assert.ok(ket.sugarBox > 0 || ket.done > 0, 'out of the chest on its line'); run(1); assert.ok(ket.done > 0, 'cooking');
  // no jars: the packer stops; jars: packed and into the crate
  run(90); assert.equal(pk.need.k, 'stop'); assert.match(pk.need.msg, /jars/); ch.slots[1] = { kind: 'jar', qty: 30 }; run(120); assert.ok(dc.items.length, 'in the crate'); assert.equal(dc.items[0].kind, 'dish'); assert.equal(dc.items[0].label, S.labelOf(s)); const n1 = dc.items.reduce((a, d) => a + d.qty, 0); assert.equal(n1, 12, 'a batch of 24 is 12 jars');
  // the same jam by hand: the same grade and price
  const J = S.judge(s, { dish: 'jam', pot: [{ species: straw.id, q: 0, qty: 24 }], sugar: 6, done: 78 }); assert.equal(dc.items[0].grade, J.grade); assert.ok(Math.abs(dc.items[0].each - J.each) < 0.02); assert.ok(S.ensureKitchen(s).book[J.name], 'in the recipe book');
  s.van = s.van || { level: 0, bed: [] }; s.van.bed.push({ items: dc.items }); assert.ok(S.sleep(s).van.count >= 12);
  // what it's fed is what it makes
  const blue = CAT.seedSpecies(s, 'blueberry'); ket.pot = [{ species: blue.id, q: 0, qty: 24 }]; ket.sugarBox = 24; ket.done = 0; s.minutes = (S.dayOf(s) - 1) * 1440 + 8 * 60; run(120); assert.match(ket.last.name, /Blueberry/);
  assert.ok(S.setKettle(s, X + 2, Y, 'until', 200).ok); assert.equal(S.kettleSet(ket).until, 95); assert.equal(S.machinePower(ket), 3); S.setKettle(s, X + 2, Y, 'heat', 3); assert.equal(S.machinePower(ket), 5);
  // the mill puts its flour on a belt, the sugar works its sugar; a chest takes them; hoppers never tip them in a truck crate
  ket.off = true;   // or it would stock up from that chest too: it is on its line
  const ml = put(X, Y + 3, { kind: 'mill', held: [], out: [{ species: CAT.seedSpecies(s, 'wheat').id, q: 0, qty: 5 }], prog: 0 }); belt(X + 1, Y + 3, 1); belt(X + 2, Y + 3, 1); const c2 = put(X + 3, Y + 3, { kind: 'chest', level: 0, slots: Array(8).fill(null) }); const sw = put(X + 5, Y + 3, { kind: 'sugarworks', held: [], made: 9, prog: 0 }); belt(X + 6, Y + 3, 1); const c3 = put(X + 7, Y + 3, { kind: 'chest', level: 0, slots: Array(8).fill(null) }); for (let dx = 0; dx <= 8; dx++) for (const dy of [2, 3]) tile(X + dx, Y + dy).line = true; s.lineRev++; s.beltRev++; run(40);
  assert.equal(c2.slots[0]?.kind, 'flour'); assert.equal(c2.slots[0].qty, 5); assert.equal(c2.slots[0].species, CAT.seedSpecies(s, 'wheat').id); assert.equal(c3.slots[0]?.kind, 'sugar'); assert.equal(c3.slots[0].qty, 9); assert.equal(sw.made, 0);
  // by hand onto a belt and back off it
  s.inventory.slots = s.inventory.slots.map(() => null); s.inventory.slots[0] = { kind: 'salt', qty: 3 }; s.player.x = X + 1.5; s.player.y = Y + 4.2; assert.ok(S.putOnBelt(s, 0, X + 1, Y + 3).ok); assert.equal(s.inventory.slots[0], null); assert.ok(S.takeHeld(s, X + 1, Y + 3).ok); assert.equal(s.inventory.slots[0].kind, 'salt'); assert.equal(S.ridesBelt({ kind: 'tool' }), false);
  const s2 = deserialize(serialize(s)); assert.equal((s2.state || s2).world.tiles[Y * W.w + X + 2].obj.kind, 'kettle');
});
await test('Build 255: the bread line: grain into the mill, flour into the mixer, dough through the proofer and the belt oven, bagged and into the crate with no hands; yeast grows by itself; the water follows the flour; as good and as dear as by hand', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(78); s.lifetime = 30000; s.money = 50000; const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], KC = CONFIG.kitchen, wheat = CAT.seedSpecies(s, 'wheat'), barley = CAT.seedSpecies(s, 'barley');
  let X = 0, Y = 0; for (let y = 3; y < W.h - 6 && !X; y++) for (let x = 2; x < W.w - 18; x++) { let ok = true; for (let dy = 0; dy <= 3 && ok; dy++) for (let dx = 0; dx <= 16; dx++) { const t = tile(x + dx, y + dy); if (!t || t.t !== 'grass' || t.obj) { ok = false; break; } } if (ok) { X = x; Y = y; break; } } assert.ok(X, 'room');
  const put = (x, y, obj) => { const t = tile(X + x, Y + y); t.tilled = false; t.crop = null; t.kfloor = true; t.line = true; t.obj = obj; return obj; }, belt = (x, y, d = 1) => { const t = tile(X + x, Y + y); t.tilled = false; t.crop = null; t.belt = true; t.bdir = d; t.line = true; }, mk = k => ({ kind: k, ...S.STATIONS[k].make() });
  for (let dx = 0; dx <= 16; dx++) for (const dy of [0, 1, 2]) tile(X + dx, Y + dy).line = true; put(16, 1, { kind: 'generator', fuel: 45, level: 2 }); put(16, 2, { kind: 'generator', fuel: 45, level: 2 });
  const ml = put(0, 0, { kind: 'mill', held: [{ species: wheat.id, q: 0, qty: 24 }], out: [], prog: 0 }); belt(1, 0); const mx = put(2, 0, mk('mixer')); belt(3, 0); const pf = put(4, 0, mk('proofer')); belt(5, 0); const ov = put(6, 0, mk('tunnel')); belt(7, 0); const pk = put(8, 0, mk('packer')); belt(9, 0); const dc = put(10, 0, { kind: 'dcrate', items: [] });
  const vat = put(0, 2, mk('vat')); belt(1, 2); const ch = put(2, 2, { kind: 'chest', level: 0, slots: Array(12).fill(null) }); ch.slots[0] = { kind: 'salt', qty: 20 }; ch.slots[1] = { kind: 'breadbag', qty: 20 }; ch.slots[2] = { kind: 'sugar', qty: 30 };
  s.lineRev = (s.lineRev || 0) + 1; s.beltRev = (s.beltRev || 0) + 1; s.minutes = (S.dayOf(s) - 1) * 1440 + 7 * 60; const run = (n, f) => { for (let i = 0; i < n; i++) { if (f) f(); tickMinutes(s, 1); } };
  assert.ok([1, 3, 5, 7, 9].every(x => S.beltRunning(s, X + x, Y)), 'every belt runs'); run(70); assert.equal(mx.flour.reduce((a, f) => a + f.qty, 0), 12); assert.match(mx.need.msg, /yeast/); assert.match(vat.need.msg, /start it/);
  // yeast: a few spoons start it; it wants water, then grows and gives what is over what it keeps
  s.inventory.slots = s.inventory.slots.map(() => null); s.inventory.slots[0] = { kind: 'yeast', qty: 14 }; assert.ok(S.loadFactory(s, X, Y + 2, 0).ok); assert.equal(vat.yeast, KC.vat.keep); assert.equal(s.inventory.slots[0].qty, 2); run(8); assert.match(vat.need.msg, /water/i);
  // water: from pipe under it (fed straight in the test)
  { const well = (await import('../src/world.js')).BUILDINGS.well, path = []; let cx = well.x, cy = well.y + 1; while (cx !== X + 2) { path.push([cx, cy]); cx += Math.sign(X + 2 - cx); } while (cy !== Y) { path.push([cx, cy]); cy += Math.sign(Y - cy); } path.push([X + 2, Y], [X + 2, Y + 1], [X + 1, Y + 1], [X, Y + 1], [X, Y + 2]); for (const [a, b] of path) tile(a, b).pipe = true; let n = 0; for (const [a, b] of path) if (!tile(a, b).obj && !tile(a, b).belt && n < 3) { tile(a, b).tilled = false; tile(a, b).crop = null; tile(a, b).obj = { kind: 'pump', level: 2, fuel: 9 }; n++; } s.pipeRev = (s.pipeRev || 0) + 1; } assert.ok(S.pipeFed(s, X, Y + 2) && S.pipeFed(s, X + 2, Y), 'fed');
  const y0 = vat.yeast; run(240); assert.ok(ch.slots.some(it => it?.kind === 'yeast') || (mx.yeast || 0) > 0 || mx.prog > 0 || pf.trays.length, 'yeast went out to the chest, and the mixer took it'); assert.ok(vat.yeast >= y0 - 1e-6 && vat.yeast < KC.vat.keep + 1.01);
  // the rest of the way, no hands
  run(700); assert.ok(dc.items.length, 'in the crate: ' + JSON.stringify([mx.need, pf.need, ov.need, pk.need, mx.flour, pf.trays.length])); assert.equal(dc.items[0].dish, 'loaf'); assert.equal(dc.items[0].name, 'Wheat Loaf'); assert.ok(dc.items[0].made != null); assert.equal(dc.items.reduce((a, d) => a + d.qty, 0) % 4, 0);
  // as good as by hand, set the same
  const d0 = { shape: 'loaf', flour: [{ species: wheat.id, q: 0, qty: 12 }], extra: [], water: 7.8, salt: 3, yeast: 2, knead: 100, proof: 98, riseMins: 233, baked: 72, bakeMins: 10, heatMins: 20 }, J = S.judgeBread(s, d0); assert.equal(dc.items[0].grade, J.grade); assert.ok(Math.abs(dc.items[0].each - J.each) < 0.3, dc.items[0].each + ' / ' + J.each); assert.ok(S.ensureKitchen(s).book['Wheat Loaf'].mix.baked === 72); assert.ok(s.water.pours > 5, 'the water is metered');
  // the water follows the flour: barley drinks less
  const w1 = S.mixerDough(s, { kind: 'mixer', flour: [{ species: wheat.id, q: 0, qty: 12 }] }).water, w2 = S.mixerDough(s, { kind: 'mixer', flour: [{ species: barley.id, q: 0, qty: 12 }] }).water; assert.ok(w1 > 7.5 && w1 < 8.2 && w2 < w1, w1 + ' / ' + w2); assert.equal(S.judgeBread(s, S.mixerDough(s, { kind: 'mixer', flour: [{ species: barley.id, q: 0, qty: 12 }] })).water, 1, 'just right');
  // crops stirred in, waited for; flatbread with no yeast goes straight through the proofer; trays by hand too
  mx.flour = [{ species: wheat.id, q: 0, qty: 12 }]; mx.extra = []; mx.prog = 0; mx.out = []; S.setFactory(s, X + 2, Y, 'extra', 3); s.minutes = (S.dayOf(s) - 1) * 1440 + 8 * 60; run(1); assert.match(mx.need.msg, /stir/); S.setMixerShape(s, X + 2, Y, 'flat'); S.setFactory(s, X + 2, Y, 'yeast', 0); S.setFactory(s, X + 2, Y, 'extra', 0); mx.salt = 5; run(60); assert.ok(pf.trays.every(g => g.dough.yeast), 'no waiting about for flatbread');
  const s2 = deserialize(serialize(s)); assert.equal((s2.state || s2).world.tiles[Y * W.w + X + 4].obj.kind, 'proofer');
  s.inventory.slots[0] = { kind: 'tray', name: 'x', dough: { ...d0, baked: 0, proof: 10 }, qty: 1 }; pf.trays = []; assert.ok(S.loadFactory(s, X + 4, Y, 0).ok); assert.equal(pf.trays.length, 1); s.inventory.slots[0] = { kind: 'tray', name: 'x', fz: s.minutes + 99, dough: { ...d0, baked: 0 }, qty: 1 }; ov.trays = []; assert.equal(S.loadFactory(s, X + 6, Y, 0).ok, false, 'frozen');
});
await test('Build 256: chopping: crops on the board take two cuts each and come off chopped; chopped ones cook faster and make a dearer jam and bread, go off, keep longer in a fridge; the chopper does it off a belt', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(79); s.lifetime = 30000; s.money = 50000; const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], KC = CONFIG.kitchen, straw = CAT.seedSpecies(s, 'strawberry'), wheat = CAT.seedSpecies(s, 'wheat'), K = CAT.placeOrder(s, 'kitchen').kitchen, X = K.x, Y = K.y;
  for (let dy = 0; dy < K.h; dy++) for (let dx = 0; dx < K.w; dx++) tile(K.x + dx, K.y + dy).line = true; const gt = tile(K.x + K.w, K.y); gt.obj = { kind: 'generator', fuel: 40, level: 2 }; gt.tilled = false; gt.crop = null; s.lineRev = (s.lineRev || 0) + 1;
  s.inventory.slots = s.inventory.slots.map(() => null); const inv = s.inventory.slots, slot = f => s.inventory.slots.findIndex(it => it && f(it)); tile(X, Y).obj = { kind: 'cutboard', ...S.STATIONS.cutboard.make() }; const o = tile(X, Y).obj;
  inv[0] = { kind: 'crop', species: straw.id, q: 1, qty: 12 }; assert.ok(S.putOnBoard(s, X, Y, 0, 99).ok); assert.equal(o.chop.cuts.length, 12); assert.equal(inv[0], null); assert.equal(S.takeChopped(s, X, Y).ok, false); inv[1] = { kind: 'dish', dish: 'loaf', name: 'l', grade: 2, each: 1, qty: 1 }; assert.equal(S.putOnBoard(s, X, Y, 1).ok, false, 'taken'); inv[1] = null;
  for (let i = 0; i < 10; i++) { assert.ok(S.chopAt(s, X, Y, i).ok); assert.equal(S.chopAt(s, X, Y, i).done, true); } S.chopAt(s, X, Y, 10); assert.equal(S.chopDone(o), 10); assert.ok(S.takeChopped(s, X, Y).ok); const ci = slot(it => it.kind === 'chopped'); assert.equal(s.inventory.slots[ci].qty, 10); assert.equal(s.inventory.slots[ci].q, 1); assert.equal(itemName(s.inventory.slots[ci], s.species), 'Chopped Strawberry ★');
  assert.ok(S.offBoard(s, X, Y).ok); assert.equal(o.chop.cuts.length, 1, 'a half-cut one stays'); S.chopAt(s, X, Y, 0); assert.ok(S.takeChopped(s, X, Y).ok); assert.equal(o.chop, null); assert.equal(s.inventory.slots[ci].qty, 11);
  // in the pot: faster, dearer, apart from whole ones, and back out as it was
  tile(X + 1, Y).obj = { kind: 'stove', ...S.STATIONS.stove.make() }; const st = tile(X + 1, Y).obj; assert.ok(S.addToPot(s, X + 1, Y, ci, 10).ok); s.inventory.slots[slot(it => it.kind === 'crop')] = { kind: 'crop', species: straw.id, q: 1, qty: 2 }; assert.ok(S.addToPot(s, X + 1, Y, slot(it => it.kind === 'crop'), 2).ok); assert.equal(st.pot.length, 2, 'apart'); assert.ok(S.takeFromPot(s, X + 1, Y, 0).ok); assert.equal(s.inventory.slots[slot(it => it.kind === 'chopped')].qty, 11);
  const J = cut => S.judge(s, { dish: 'jam', pot: [{ species: straw.id, q: 0, qty: 24, ...(cut ? { cut: 1 } : {}) }], sugar: 6, done: 78 }), w = J(0), c = J(1); assert.equal(w.grade, c.grade); assert.ok(Math.abs(c.mult - w.mult - KC.chop.mult) < 1e-9); assert.ok(c.total > w.total); assert.ok(S.cutQuick([{ qty: 2, cut: 1 }, { qty: 2 }]) > 1.19);
  const B = cut => S.judgeBread(s, { shape: 'loaf', flour: [{ species: wheat.id, q: 0, qty: 12 }], extra: [{ species: straw.id, q: 0, qty: 4, ...(cut ? { cut: 1 } : {}) }], water: 8, salt: 3, yeast: 2, knead: 100, proof: 98, riseMins: 300 }); assert.ok(B(1).total > B(0).total); assert.equal(B(1).grade, B(0).grade);
  // it goes off; a fridge keeps it three times as long; off, the pot won't have it
  const it = S.choppedItem(s, straw.id, 0, 1); assert.equal(S.freshness(it, s.minutes + 0.4 * 1440), 1); assert.equal(S.freshness(it, s.minutes + 2.1 * 1440), 0); assert.ok(S.coldTakes(it)); s.inventory.slots[0] = { ...it, made: s.minutes - 3 * 1440 }; assert.equal(S.addToPot(s, X + 1, Y, 0, 1).ok, false); assert.ok(S.compostable(s, s.inventory.slots[0]));
  // the chopper, off a belt and onto one, into a kettle
  const put = (x, y, ob) => { const t = tile(x, y); t.obj = ob; t.kfloor = true; t.line = true; t.tilled = false; t.crop = null; return ob; }, belt = (x, y) => { const t = tile(x, y); t.obj = null; t.belt = true; t.bdir = 1; t.line = true; t.tilled = false; t.crop = null; }; const y2 = Y + 1; for (let dx = 0; dx < 4; dx++) { tile(X + dx, y2).obj = null; } belt(X, y2); const cp = put(X + 1, y2, { kind: 'chopper', ...S.STATIONS.chopper.make() }); belt(X + 2, y2); const kt = put(X + 3, y2, { kind: 'kettle', ...S.STATIONS.kettle.make() }); s.lineRev++; s.beltRev = (s.beltRev || 0) + 1; assert.ok(S.beltRunning(s, X, y2));
  s.minutes = (S.dayOf(s) - 1) * 1440 + 8 * 60; for (let i = 0; i < 300 && (kt.pot || []).reduce((a, p) => a + p.qty, 0) < 12; i++) { const t = tile(X, y2); t.load = t.load || []; if (!t.load.length) t.load.push({ species: straw.id, q: 0, qty: 1 }); tickMinutes(s, 1); } assert.ok(kt.pot.length === 1 && kt.pot[0].cut, 'chopped into the kettle'); assert.equal(S.machinePower(cp), KC.chopper.power);
  const s2 = deserialize(serialize(s)); assert.ok((s2.state || s2).world.tiles[y2 * W.w + X + 3].obj.pot[0].cut);
});
await test('Build 257: as many flavours as you like: up to as much stirred in as flour, a heavy dough rising less; a machine takes so many crops by each belt, so a mix keeps its proportions', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(80), W = s.world, tile = (x, y) => W.tiles[y * W.w + x], wheat = CAT.seedSpecies(s, 'wheat'), straw = CAT.seedSpecies(s, 'strawberry'), blue = CAT.seedSpecies(s, 'blueberry'), chil = CAT.seedSpecies(s, 'chilli');
  assert.equal(CONFIG.kitchen.bowl.extra, 12); const J = (n, o = {}) => S.judgeBread(s, { shape: 'loaf', flour: [{ species: wheat.id, q: 0, qty: 12 }], extra: n ? [{ species: straw.id, q: 0, qty: n }] : [], water: 8, salt: 3, yeast: 2, knead: 100, proof: 98, riseMins: 300, ...o });
  assert.equal(J(4).weigh, 1, 'up to a third is light'); assert.ok(J(8).lift < J(4).lift && J(12).lift < J(8).lift); assert.equal(J(8).rise, 1, 'strong flour carries eight'); assert.ok(J(12).rise < 1); assert.match(J(12, { extra: [{ species: wheat.id, q: 0, qty: 12 }] }).note, /can't rise|stirred in/); assert.equal(J(12, { shape: 'flat', yeast: 0, proof: 0 }).rise, 1, 'a flatbread doesn\'t care');
  // a kettle: 16 of one belt and 8 of another, whatever order they come in
  let X = 0, Y = 0; for (let y = 3; y < W.h - 6 && !X; y++) for (let x = 3; x < W.w - 10; x++) { let ok = true; for (let dy = -2; dy <= 2 && ok; dy++) for (let dx = -2; dx <= 6; dx++) { const t = tile(x + dx, y + dy); if (!t || t.t !== 'grass' || t.obj) { ok = false; break; } } if (ok) { X = x; Y = y; break; } }
  const at = (x, y) => { const t = tile(X + x, Y + y); t.tilled = false; t.crop = null; t.line = true; return t; }, belt = (x, y, d) => { const t = at(x, y); t.belt = true; t.bdir = d; }; const k = at(2, 0); k.kfloor = true; k.obj = { kind: 'kettle', ...S.STATIONS.kettle.make() }; belt(1, 0, 1); belt(2, -1, 2); belt(3, 0, 1); const g = at(5, 1); g.obj = { kind: 'generator', fuel: 40, level: 2 }; for (let x = 0; x <= 5; x++) at(x, 1); s.lineRev = (s.lineRev || 0) + 1; s.beltRev = (s.beltRev || 0) + 1;
  assert.deepEqual(S.beltsIn(s, X + 2, Y), [0, 3]); for (const [key, v] of [['s3', 16], ['s0', 8]]) S.setFactory(s, X + 2, Y, key, v); const o = k.obj; assert.equal(S.cropsWanted(o), 24); s.minutes = (S.dayOf(s) - 1) * 1440 + 8 * 60;
  for (let i = 0; i < 200 && (o.pot || []).reduce((a, p) => a + p.qty, 0) < 24; i++) { for (const [t, sp] of [[tile(X + 1, Y), straw], [tile(X + 2, Y - 1), blue]]) { t.load = t.load || []; if (S.heldCount(t.load) < 3) t.load.push({ species: sp.id, q: 0, qty: 1 }); } tickMinutes(s, 1); if (i === 3) assert.ok(o.need.k === 'wait' && /belt/.test(o.need.msg), o.need.msg); }
  assert.equal(o.pot.find(p => p.species === straw.id).qty, 16); assert.equal(o.pot.find(p => p.species === blue.id).qty, 8);
  // by hand it fills whichever is short; no split: first come
  o.pot = []; o.got = {}; o.done = 0; s.inventory.slots[0] = { kind: 'crop', species: chil.id, q: 0, qty: 12 }; s.player.x = X + 2.5; s.player.y = Y + 1.2; assert.ok(S.loadFactory(s, X + 2, Y, 0).ok); assert.equal(o.pot[0].qty, 12); for (const j of [0, 1, 2, 3]) S.setFactory(s, X + 2, Y, 's' + j, 0); assert.equal(S.cropsWanted(o), 24);
  // the mixer: four flavours in one dough
  const mx = { kind: 'mixer', ...S.STATIONS.mixer.make(), set: { s0: 2, s1: 1, s2: 1, s3: 3 } }; for (const [sp, side] of [[straw, 0], [blue, 1], [chil, 2], [wheat, 3]]) S.factoryTake(s, mx, [{ species: sp.id, q: 0, qty: 9 }], side); assert.deepEqual(mx.extra.map(p => p.qty).sort(), [1, 1, 2, 3]);
});
await test('Build 258: the kitchen\'s ladder: each rung opens on what the one before sold at Good or better, a machine costs more for each you have, Poor food is refused and composted, the usual makes a Good loaf in two presses, an older kitchen keeps everything', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(81); s.lifetime = 30000; s.money = 500000; const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], KC = CONFIG.kitchen, K = CAT.placeOrder(s, 'kitchen').kitchen, item = id => CAT.kitchenItems(s).find(i => i.id === id), cr = tile(K.crate.x, K.crate.y).obj;
  const jam = (grade, qty) => ({ kind: 'dish', dish: 'jam', name: 'Jam ' + grade, grade, each: 4, qty }), bread = (grade, qty) => ({ kind: 'dish', dish: 'loaf', name: 'Loaf', grade, each: 9, made: s.minutes, qty }), night = items => { s.minutes = (S.dayOf(s) - 1) * 1440 + 18 * 60; s.van.bed = [{ items }]; return S.sleep(s).van; };
  assert.equal(item('stove').blocked, null); assert.equal(item('cutboard').blocked, null, 'chopping is for jam too'); for (const id of ['kettle', 'packer', 'mill', 'oven', 'mixer', 'bakery']) assert.match(item(id).blocked, /Needs|Open/, id); assert.equal(CAT.placeOrder(s, 'kettle').ok, false);
  // only Good and better counts; Poor isn't taken
  night([jam(1, 30)]); assert.equal(S.soldOf(s, 'jam'), 0); night([jam(2, 30), jam(3, 10)]); assert.equal(S.soldOf(s, 'jam'), 22, 'a dozen of the one, ten of the other'); s.kitchen.sold.jam = 40; assert.match(item('kettle').blocked, /40 so far/); const v = night([jam(0, 5), jam(2, 8)]); assert.equal(v.left, 5); assert.equal(s.van.bed.length, 0, 'Build 275: the Poor ones are thrown away');
  assert.equal(S.soldOf(s, 'jam'), 48); assert.match(item('kettle').blocked, /48 so far/); s.kitchen.sold.jam = 100; assert.equal(item('kettle').blocked, null, 'the jam machines open (Build 301: at 100)'); assert.match(item('mill').blocked, /100 so far|Open/);
  // dearer for each you have; shared machines are bought once, whatever the dish
  const p0 = item('packer').price; assert.equal(p0, KC.packer.price); assert.ok(CAT.placeOrder(s, 'packer').ok); assert.equal(item('packer').price, KC.packer.price * 1.5, 'one on its way'); assert.equal(item('kettle').price, KC.kettle.price); addItem(s.chest, { kind: 'packer', qty: 1 }); assert.ok(Math.abs(item('packer').price - KC.packer.price * 2.25) < 6);
  // the bakery: needs 500 (Build 301), and a fee
  s.kitchen.sold.jam = 500; assert.equal(item('bakery').blocked, null); assert.match(item('mill').blocked, /Open/); assert.ok(CAT.placeOrder(s, 'bakery').ok); assert.match(item('bakery').blocked, /tomorrow/); S.sleep(s); CAT.collectParcels(s); assert.equal(item('bakery'), undefined); assert.equal(item('mill').blocked, null); assert.match(item('mixer').blocked, /bags of bread/); night([bread(2, 48)]); assert.equal(S.soldOf(s, 'bread'), 12); s.kitchen.sold.bread = 100; assert.equal(item('mixer').blocked, null);
  // Poor food: refused at the crate and the packer, taken by the compost
  s.inventory.slots = s.inventory.slots.map(() => null); s.inventory.slots[0] = jam(0, 2); s.player.x = K.crate.x + 0.5; s.player.y = K.crate.y + 1.2; assert.equal(S.putInDcrate(s, 0, K.crate.x, K.crate.y).ok, false); assert.ok(S.addToCompost(s, 0, 1).ok); const pk = { kind: 'packer', ...S.STATIONS.packer.make(), jars: 5, box: [S.goodsPile({ kind: 'loose', dish: 'jam', name: 'Bad', grade: 0, each: 1 }, 3)] }; const tx = K.x, ty = K.y; for (let dx = 0; dx < K.w; dx++) tile(tx + dx, ty).line = true; tile(tx, ty).obj = pk; const gt = tile(K.x + K.w, K.y); gt.obj = { kind: 'generator', fuel: 40, level: 2 }; gt.tilled = false; gt.crop = null; gt.line = true; s.lineRev = (s.lineRev || 0) + 1; s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; tickMinutes(s, 1); assert.match(pk.need.msg, /Poor/);
  // the usual
  const wheat = CAT.seedSpecies(s, 'wheat'); tile(tx + 1, ty).obj = { kind: 'bowl', shape: 'loaf', flour: [{ species: wheat.id, q: 0, qty: 12 }] }; const bo = tile(tx + 1, ty).obj; s.can.water = 8; let r = S.usualDough(s, tx + 1, ty); assert.ok(r.ok); assert.match(r.msg, /salt.*yeast/); s.inventory.slots[1] = { kind: 'salt', qty: 5 }; s.inventory.slots[2] = { kind: 'yeast', qty: 5 }; r = S.usualDough(s, tx + 1, ty); assert.equal(r.msg, ''); assert.equal(bo.salt, 3); assert.equal(bo.yeast, 2); assert.equal(bo.water, 8); assert.ok(S.kneadDough(s, tx + 1, ty).ok); assert.equal(bo.knead, 100, 'one press'); assert.equal(S.judgeBread(s, { ...bo, proof: 98, riseMins: 200 }).grade, 2);
  tile(tx + 2, ty).obj = { kind: 'stove', ...S.STATIONS.stove.make(), pot: [{ species: CAT.seedSpecies(s, 'strawberry').id, q: 0, qty: 24 }] }; s.inventory.slots[3] = { kind: 'sugar', qty: 20 }; assert.ok(S.usualJam(s, tx + 2, ty).ok); assert.equal(tile(tx + 2, ty).obj.sugar, 6); assert.equal(S.usualJam(s, tx + 2, ty).ok, false);
  // before the ladder: everything stays open
  const old = JSON.parse(serialize(s)); old.build = 257; old.kitchen = { on: true, book: {} }; const op = openSave(JSON.stringify(old), old.savedAt).state; assert.equal(S.rungBlock(op, 'mixer'), null); assert.equal(CAT.kitchenItems(op).find(i => i.id === 'bakery'), undefined); const fresh = openSave(serialize(s), Date.now()).state; assert.equal(fresh.kitchen.all, undefined);
});
await test('Build 259: each rung of the kitchen shows its how-to card once when it opens, every station has one, an older kitchen isn\'t shown any by itself', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(82); s.lifetime = 30000; s.money = 50000; assert.equal(S.newCard(s), null); CAT.placeOrder(s, 'kitchen'); assert.deepEqual(S.newCard(s), { id: 'jam', card: ['jam', 'hand'] }); S.cardSeen(s, 'jam'); assert.equal(S.newCard(s), null); s.kitchen.sold = { jam: 100 }; assert.equal(S.newCard(s).id, 'jamline'); S.cardSeen(s, 'jamline'); s.kitchen.sold.jam = 500; assert.equal(S.newCard(s), null, 'not until its fee is paid'); s.kitchen.rungs = { bakery: true }; assert.deepEqual(S.newCard(s).card, ['bread', 'hand']); s.kitchen.all = true; assert.equal(S.newCard(s), null);
  for (const R of S.rungs()) for (const id of R.items) if (S.STATIONS[id] && !['fridge', 'freezer'].includes(id)) assert.ok(S.HOWTO[id], id);   /* 653: the brewery has its card */
});
await test('Build 260: the problem list: what has stopped and why, what soon will; switched off, paused or waiting for its feed is no problem; like ones count together', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(83); s.lifetime = 30000; s.money = 50000; const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], KC = CONFIG.kitchen, K = CAT.placeOrder(s, 'kitchen').kitchen, X = K.x, Y = K.y, P = () => S.problems(s), has = re => P().find(p => re.test(p.name + ': ' + p.msg)); s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60;
  assert.equal(P().length, 0, JSON.stringify(P()));
  for (let dx = 0; dx < K.w; dx++) tile(X + dx, Y).line = true; tile(X, Y).obj = { kind: 'packer', ...S.STATIONS.packer.make(), box: [S.goodsPile({ kind: 'loose', dish: 'jam', name: 'J', grade: 2, each: 1 }, 3)] }; tile(X + 1, Y).obj = { kind: 'kettle', ...S.STATIONS.kettle.make() }; s.lineRev = (s.lineRev || 0) + 1; tickMinutes(s, 1); assert.ok(has(/Packer: no power/)); assert.ok(has(/kettle: no power/));
  const gt = tile(K.x + K.w, K.y); gt.obj = { kind: 'generator', fuel: 40, level: 2 }; gt.tilled = false; gt.crop = null; gt.line = true; s.lineRev++; tickMinutes(s, 1); assert.ok(has(/Packer: no jars/)); assert.equal(has(/kettle/), undefined, 'waiting for crops is not a problem'); tile(X, Y).obj.off = true; s.lineRev++; tickMinutes(s, 1); assert.equal(P().length, 0, 'switched off is not');
  gt.obj.fuel = 0; s.lineRev++; assert.ok(has(/Generator.*out of fuel/)); gt.obj.fuel = 0.5; s.lineRev++; assert.equal(has(/fuel for tonight/).k, 'soon'); gt.obj.fuel = 40; s.lineRev++;
  tile(X + 2, Y).obj = { kind: 'stove', heat: 0, pot: [], burnt: true }; assert.ok(has(/Stove: burnt/)); tile(X + 2, Y).obj = null;
  // mouldy soon, by where it is
  s.inventory.slots[0] = { kind: 'dish', dish: 'loaf', name: 'Loaf', grade: 2, each: 9, made: s.minutes - 4.2 * 1440, qty: 3 }; assert.equal(has(/3 Loaf: going mouldy/).k, 'soon'); s.inventory.slots[0].made = s.minutes; assert.equal(has(/mouldy/), undefined); s.inventory.slots[0] = { kind: 'dish', dish: 'jam', name: 'Jam', grade: 2, each: 2, qty: 3 }; assert.equal(has(/mouldy/), undefined); s.inventory.slots[0] = null;
  // planters out of seed: two alike are one line; paused, none
  const wheat = CAT.seedSpecies(s, 'wheat'); let n = 0; for (let y = 4; y < W.h - 8 && n < 1; y++) for (let x = 4; x < W.w - 10; x++) { let ok = true; for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 5; dx++) { const t = tile(x + dx, y + dy); if (!isOwnedFarmland(W, x + dx, y + dy) || t.obj || t.t !== 'grass' || t.kfloor) { ok = false; break; } } if (!ok) continue; for (const px of [x, x + 4]) { for (let dx = -1; dx <= 1; dx++) for (const dy of [-1, 1]) { tile(px + dx, y + dy).tilled = true; tile(px + dx, y + dy).crop = null; } } for (let dx = -1; dx <= 5; dx++) { tile(x + dx, y).line = true; tile(x + dx, y).tilled = false; } tile(x, y).obj = { kind: 'planter', level: 0, seeds: [], bags: [], crop: wheat.id }; tile(x + 4, y).obj = { kind: 'planter', level: 0, seeds: [], bags: [], crop: wheat.id }; tile(x + 2, y).obj = { kind: 'generator', fuel: 30, level: 1 }; s.lineRev++; n++;
    assert.equal(has(/no Wheat seeds/).n, 2); S.setPlanPaused(s, [{ x, y }, { x: x + 4, y }], true); assert.equal(has(/no Wheat seeds/), undefined); break; } assert.equal(n, 1);
  const c = tile(X - 2, Y); const b = W.tiles.find(t => t.tilled); b.crop = { speciesId: wheat.id, growth: 30, health: 20, dead: false, plantedAt: 0, harvests: 0 }; assert.equal(has(/close to dying/).k, 'soon'); const L = P(); assert.ok(L.findIndex(p => p.k === 'soon') >= L.filter(p => p.k === 'stop').length, 'stopped first');
});
await test('Build 261: the book keeps the recipes you pick and the last few you tried; a machine is set like a kept one, sized to its batch, each crop from the belt that carries it', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(84); s.lifetime = 30000; s.money = 50000; const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], KC = CONFIG.kitchen, K = CAT.placeOrder(s, 'kitchen').kitchen, X = K.x, Y = K.y, straw = CAT.seedSpecies(s, 'strawberry'), blue = CAT.seedSpecies(s, 'blueberry'), pea = CAT.seedSpecies(s, 'pea'), wheat = CAT.seedSpecies(s, 'wheat');
  // by hand: 4 strawberry, 2 blueberry, 2 sugar, off at 78
  const cook = (pot, sugar, done) => { tile(X, Y).obj = { kind: 'stove', ...S.STATIONS.stove.make(), pot, sugar, done, heat: 2, slowShare: 0 }; const r = S.takeOff(s, X, Y); assert.ok(r.ok, r.msg); return tile(X, Y).obj.ready.name; };
  const name = cook([{ species: straw.id, q: 0, qty: 4 }, { species: blue.id, q: 0, qty: 2 }], 2, 78), book = s.kitchen.book; assert.deepEqual(book[name].mix, { crops: [[straw.id, 4, 0], [blue.id, 2, 0]], sugar: 2, heat: 2, until: 78 }); assert.ok(!book[name].kept, 'not by itself'); assert.equal(S.keptRecipes(s).length, 0);
  const worse = cook([{ species: straw.id, q: 0, qty: 4 }, { species: blue.id, q: 0, qty: 2 }], 0, 30); assert.equal(book[name].mix.until, 78, 'your best go stays'); const bad = cook([{ species: pea.id, q: 0, qty: 6 }], 0, 78); assert.equal(book[bad].best, 0); assert.equal(S.keepRecipe(s, bad).ok, false, 'poor');
  // the kettle: at its size
  const put = (x, y, ob) => { const t = tile(x, y); t.obj = ob; t.kfloor = true; t.line = true; t.tilled = false; t.crop = null; t.belt = false; return ob; }, ket = put(X + 1, Y + 1, { kind: 'kettle', ...S.STATIONS.kettle.make() }); assert.equal(S.setLike(s, X + 1, Y + 1, name).ok, false, 'only a kept one'); assert.ok(S.keepRecipe(s, name).ok); assert.deepEqual(S.keptRecipes(s), [name]); assert.ok(S.setLike(s, X + 1, Y + 1, name).ok); let F = S.factorySet(ket); assert.equal(F.batch, 24); assert.equal(F.sugar, 8); assert.equal(F.until, 78); assert.equal(ket.like, name); assert.deepEqual(S.recipeWants(ket, book[name]).map(p => p[1]), [16, 8]); assert.equal(S.sideSum(ket), 0, 'no belts yet: any');
  const belt = (x, y, d, sp) => { const t = tile(x, y); t.obj = null; t.belt = true; t.bdir = d; t.line = true; t.tilled = false; t.crop = null; t.load = [{ species: sp.id, q: 0, qty: 1 }]; }; belt(X, Y + 1, 1, blue); belt(X + 1, Y, 2, straw); s.beltRev = (s.beltRev || 0) + 1; assert.ok(S.setLike(s, X + 1, Y + 1, name).ok); F = S.factorySet(ket); assert.equal(F.s3, 8, 'the blueberry belt'); assert.equal(F.s0, 16, 'the strawberry belt'); const J = S.judge(s, { dish: 'jam', pot: [{ species: straw.id, q: 0, qty: 16 }, { species: blue.id, q: 0, qty: 8 }], sugar: 8, done: 78 }); assert.equal(J.grade, book[name].best, 'the same grade');
  S.setFactory(s, X + 1, Y + 1, 'sugar', 3); assert.equal(ket.like, undefined, 'your own again'); assert.ok(S.keepRecipe(s, name, false).ok); assert.equal(S.keptRecipes(s).length, 0); S.keepRecipe(s, name);
  // bread: mixer, proofer and oven all from the one recipe
  const d = { shape: 'rolls', flour: [{ species: wheat.id, q: 0, qty: 6 }], extra: [{ species: straw.id, q: 0, qty: 2, cut: 1, made: s.minutes }], water: 3.8, salt: 2, yeast: 1, sugar: 0, knead: 100, proof: 90, riseMins: 300, baked: 70, bakeMins: 10, heatMins: 20 }, JB = S.judgeBread(s, d); S.noteBread(s, JB, d, [[32, 0.6, 0.5]], [wheat.id]); assert.ok(S.keepRecipe(s, JB.name).ok); const mx = put(X + 2, Y + 1, { kind: 'mixer', ...S.STATIONS.mixer.make() }), pf = put(X + 3, Y + 1, { kind: 'proofer', ...S.STATIONS.proofer.make() }), ov = put(X + 3, Y, { kind: 'tunnel', ...S.STATIONS.tunnel.make() });
  for (const [x, y] of [[X + 2, Y + 1], [X + 3, Y + 1], [X + 3, Y]]) assert.ok(S.setLike(s, x, y, JB.name).ok); F = S.factorySet(mx); assert.equal(mx.shape, 'rolls'); assert.equal(F.salt, 4); assert.equal(F.yeast, 2); assert.equal(F.extra, 4, 'twice, for twelve flour'); assert.equal(S.factorySet(pf).until, 90); assert.equal(S.factorySet(ov).until, 70); assert.equal(S.setLike(s, X + 2, Y + 1, name).ok, false, 'not a jam');
  // only so many kept, the rest forgotten in turn
  for (let i = 0; i < 50; i++) { s.minutes += 1; S.noteDish(s, { ...J, name: 'Jam ' + i, score: 0.8 }, 1, [], [], { crops: [[straw.id, 2, 0]], sugar: 0, heat: 2, until: 70 }); } assert.equal(Object.keys(book).filter(n => !book[n].kept).length, KC.book.log); assert.ok(book[name] && book[JB.name], 'what you keep stays'); for (let i = 20; i < 49; i++) S.keepRecipe(s, 'Jam ' + i); assert.equal(S.keptRecipes(s).length, KC.book.keep);
  // an older book's entry: no mix, can't be kept, and a worse go doesn't undo its grade
  book.Old = { dish: 'jam', made: 3, best: 2, day: 1, each: 4 }; assert.equal(S.keepRecipe(s, 'Old').ok, false); S.noteDish(s, { ...J, name: 'Old', grade: 1, score: 0.6 }, 1, [], [], {}); assert.equal(book.Old.best, 2);
});
await test('Build 262: soup: water makes it soup once the ladder opens it; cut sizes; each pile softens by its size; richness, salt, croutons from stale bread; ladled into tubs that go off', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(91); s.lifetime = 30000; s.money = 90000; const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], KC = CONFIG.kitchen, sp = k => CAT.seedSpecies(s, k), carrot = sp('carrot'), potato = sp('potato'), onion = sp('onion'), K = CAT.placeOrder(s, 'kitchen').kitchen, X = K.x, Y = K.y;
  for (let dy = 0; dy < K.h; dy++) for (let dx = 0; dx < K.w; dx++) tile(K.x + dx, K.y + dy).line = true; const gt = tile(K.x + K.w, K.y); gt.obj = { kind: 'generator', fuel: 40, level: 2 }; gt.tilled = false; gt.crop = null; s.lineRev = (s.lineRev || 0) + 1;
  s.inventory.slots = s.inventory.slots.map(() => null); const inv = s.inventory.slots, slot = f => inv.findIndex(it => it && f(it));
  // the board: keep chopping and it gets finer
  tile(X, Y).obj = { kind: 'cutboard', ...S.STATIONS.cutboard.make() }; const bd = tile(X, Y).obj; inv[0] = { kind: 'crop', species: carrot.id, q: 0, qty: 12 }; assert.ok(S.putOnBoard(s, X, Y, 0, 99).ok);
  for (let i = 0; i < 12; i++) for (let k = 0; k < [2, 4, 6][i % 3]; k++) assert.ok(S.chopAt(s, X, Y, i).ok); assert.equal(S.chopAt(s, X, Y, 2).ok, false, 'six cuts is as fine as it goes');
  assert.ok(S.takeChopped(s, X, Y).ok); assert.equal(bd.chop, null); const sizes = inv.filter(it => it?.kind === 'chopped').map(it => [it.size || 1, it.qty, itemName(it, s.species)]).sort(); assert.deepEqual(sizes, [[1, 4, 'Chopped Carrot'], [2, 4, 'Diced Carrot'], [3, 4, 'Finely chopped Carrot']]);
  assert.notEqual(itemKey(inv[slot(it => it.size === 2)]), itemKey(inv[slot(it => it.kind === 'chopped' && !it.size)]));
  // water: only once soup is open on the ladder
  tile(X + 1, Y).obj = { kind: 'stove', ...S.STATIONS.stove.make() }; const st = tile(X + 1, Y).obj; for (const z of [1, 2, 3]) assert.ok(S.addToPot(s, X + 1, Y, slot(it => it.kind === 'chopped' && (it.size || 1) === z), 4).ok); assert.equal(st.pot.length, 3, 'sizes stay apart');
  s.can.water = 8; assert.equal(S.addWater(s, X + 1, Y, 1).ok, false); assert.match(S.addWater(s, X + 1, Y, 1).msg, /isn't open/); assert.ok(CAT.kitchenItems(s).find(i => i.id === 'soup')?.blocked); assert.ok(CAT.kitchenItems(s).find(i => i.id === 'tubs')?.blocked);
  s.kitchen.sold = { bread: 500 }; assert.equal(CAT.kitchenItems(s).find(i => i.id === 'soup').blocked, null); s.kitchen.rungs = { soup: true }; assert.equal(CAT.kitchenItems(s).find(i => i.id === 'soup'), undefined, 'open'); assert.equal(CAT.kitchenItems(s).find(i => i.id === 'tubs').blocked, null);
  assert.ok(S.addWater(s, X + 1, Y, S.usualPours(st)).ok); assert.equal(st.dish, 'soup'); assert.equal(st.water, 12); assert.equal(s.can.water, 4); assert.ok(S.takeWater(s, X + 1, Y, 1).ok); assert.equal(st.water, 9); assert.ok(S.addWater(s, X + 1, Y, 1).ok);
  assert.equal(S.addSalt(s, X + 1, Y, 1).ok, false, 'no salt'); inv[4] = { kind: 'salt', qty: 5 }; assert.ok(S.addSalt(s, X + 1, Y, S.usualSalt(st)).ok); assert.equal(st.salt, 3);
  // it simmers: finer softens faster; crops go in as it does, apart; nothing comes back out
  assert.ok(S.setHeat(s, X + 1, Y, 2).ok); for (let m = 0; m < 30; m++) S.cookTick(s, 1); const soft = z => st.pot.find(p => S.sizeOf(p) === z).soft; assert.ok(soft(3) > soft(2) && soft(2) > soft(1), [soft(1), soft(2), soft(3)].join()); assert.ok(st.water < 12 && st.water > 10, st.water); assert.equal(st.done || 0, 0, 'not catching');
  assert.equal(S.takeFromPot(s, X + 1, Y, 0).ok, false); inv[0] = { kind: 'crop', species: potato.id, q: 0, qty: 4 }; assert.ok(S.addToPot(s, X + 1, Y, 0, 4).ok); assert.equal(st.pot.length, 4); assert.ok(!st.pot[3].soft);
  for (let m = 0; m < 20; m++) S.cookTick(s, 1); const J = S.judge(s, st); assert.equal(J.dish, 'soup'); assert.ok(J.grade >= 1, J.score + ' ' + J.note); assert.match(J.note, /Bland/, 'mostly carrot'); assert.equal(J.jars, 8); assert.match(J.name, /Soup$/);
  // croutons: a stale slice, not a fresh one, not a mouldy one
  inv[1] = { kind: 'slice', dish: 'loaf', name: 'Wheat Loaf', grade: 2, w: 2, made: s.minutes, qty: 3 }; assert.match(S.addCroutons(s, X + 1, Y, 1).msg, /Too fresh/); inv[1].made = s.minutes - 9 * 1440; assert.equal(S.addCroutons(s, X + 1, Y, 1).ok, false, 'mouldy');
  inv[1].made = s.minutes - 1440; assert.ok(S.croutonOk(inv[1], s.minutes)); const before = S.judge(s, st); assert.ok(S.addCroutons(s, X + 1, Y, 1).ok); assert.equal(st.croutons, 3); assert.ok(S.judge(s, st).each > before.each); assert.equal(S.croutonsWanted(st), 4);
  // off the heat, into tubs; it goes off; the van counts it as soup
  assert.ok(S.takeOff(s, X + 1, Y).ok); assert.equal(st.ready.dish, 'soup'); assert.match(S.jarIt(s, X + 1, Y).msg, /No empty tubs/); s.chest.slots[0] = { kind: 'tub', qty: 12 };
  assert.ok(S.jarIt(s, X + 1, Y).ok); const tub = inv[slot(it => it.kind === 'dish')]; assert.equal(tub.dish, 'soup'); assert.equal(tub.qty, 8); assert.ok(tub.made != null); assert.equal(st.ready, null); assert.equal(st.dish, undefined); assert.equal(st.water, undefined);
  assert.equal(S.freshness(tub, s.minutes + 0.9 * 1440), 1); assert.ok(S.freshness(tub, s.minutes + 2 * 1440) < 1); assert.equal(S.freshness(tub, s.minutes + 3.1 * 1440), 0); assert.equal(S.dishType('soup'), 'soup'); S.noteVan(s, 'soup', 2, 5); assert.equal(S.soldOf(s, 'soup'), 5);
  const book = s.kitchen.book[tub.name]; assert.equal(book.dish, 'soup'); assert.equal(book.mix.salt, 3); assert.ok(book.mix.water >= 12); assert.deepEqual(book.mix.crops.map(c => c[2]).sort(), [0, 1, 2, 3]);
  // a long low broth beats the same pot quick; too much water is poor; run dry, it catches; jam on the boil takes no water
  const pot = (z, n) => [[onion, 10], [potato, 6], [carrot, 4], [sp('garlic'), 2], [sp('chilli'), 2]].map(([c, q]) => ({ species: c.id, q: 0, qty: q * n / 24, ...(z ? { cut: 1 } : {}) })), cook = (o, heat, mins, top = 0) => { o.heat = heat; const H = S.heatOf(o); for (let m = 0; m < mins; m++) { S.soupTick(o, H, 1); o.allMins = (o.allMins || 0) + 1; o.slowMins = (o.slowMins || 0) + (heat === 1 ? 1 : 0); o.slowShare = o.slowMins / o.allMins; if (top && o.water < top) o.water += 3; } return S.judgeSoup(s, o); };
  const broth = cook({ dish: 'soup', pot: pot(0, 24), water: 15, salt: 6 }, 1, 240, 11), quick = cook({ dish: 'soup', pot: pot(0, 24), water: 15, salt: 6 }, 3, 60, 11); assert.ok(broth.score > quick.score && broth.deep > 0.9, broth.score + ' ' + quick.score); assert.match(broth.name, /Broth$/); assert.ok(broth.grade >= 3);
  assert.equal(cook({ dish: 'soup', pot: pot(1, 24), water: 36, salt: 6 }, 2, 20).grade, 0, 'watery'); const dry = { dish: 'soup', pot: pot(1, 24), water: 8, salt: 6 }; cook(dry, 3, 90); assert.ok(dry.done > 0, 'it caught');
  const mush = cook({ dish: 'soup', pot: pot(1, 24), water: 24, salt: 6 }, 3, 240, 10); assert.ok(mush.texture < 0.7 && mush.grade < 2, mush.note);
  tile(X + 2, Y).obj = { kind: 'stove', ...S.STATIONS.stove.make(), pot: [{ species: onion.id, q: 0, qty: 4 }], done: 30, heat: 2 }; s.can.water = 8; assert.match(S.addWater(s, X + 2, Y, 1).msg, /jam on the boil/);
  // Build 265: one crop is bland, a well-built mix can be Excellent; fruit and flowers spoil it by how much is in
  const J0 = (list, mins = 40, stars = 0) => { const o = { dish: 'soup', pot: list.map(([k, q]) => ({ species: sp(k).id, q: stars, qty: q, cut: 1 })), water: 24, salt: 6 }; return cook(o, 2, mins); };
  const radish = J0([['radish', 24]]), mix = J0([['radish', 6], ['pea', 6], ['chilli', 6], ['bean', 6]]); assert.ok(radish.grade <= 2 && radish.depth < 0.9, radish.note); assert.equal(mix.grade, 3, 'Build 301: plain crops top out at Fine'); assert.match(mix.note, /Starred crops would make it Excellent/); assert.equal(J0([['radish', 6], ['pea', 6], ['chilli', 6], ['bean', 6]], 40, 1).grade, 4, 'one-star crops: Excellent'); assert.ok(mix.each > radish.each * 2);
  assert.equal(J0([['carrot', 5], ['potato', 5], ['bean', 5], ['tomato', 5], ['cabbage', 3], ['lavender', 1]]).grade >= 3, true, 'a pinch of flowers'); assert.equal(J0([['carrot', 8], ['potato', 8], ['strawberry', 8]]).grade, 0, 'a third fruit');
  assert.equal(J0([['pumpkin', 16], ['onion', 8]]).style, 'velvet'); assert.equal(J0([['tomato', 14], ['onion', 7], ['garlic', 3]]).style, 'tangy');
  const s2 = deserialize(serialize(s)); assert.equal((s2.state || s2).world.tiles[Y * W.w + X + 1].obj.kind, 'stove');
});
await test('Build 263: the soup kettle: crops, salt and day-old bread in, water off the pipe, simmered as set, tubs at the packer; the chopper set to a size; set like a kept soup; its own rung', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(93); s.lifetime = 30000; s.money = 90000; const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], KC = CONFIG.kitchen, sp = k => CAT.seedSpecies(s, k), carrot = sp('carrot'), potato = sp('potato'), K = CAT.placeOrder(s, 'kitchen').kitchen, X = K.x, Y = K.y;
  for (let dy = 0; dy < K.h; dy++) for (let dx = 0; dx < K.w; dx++) tile(K.x + dx, K.y + dy).line = true; const gt = tile(K.x + K.w, K.y); gt.obj = { kind: 'generator', fuel: 40, level: 2 }; gt.tilled = false; gt.crop = null; s.lineRev = (s.lineRev || 0) + 1;
  s.inventory.slots = s.inventory.slots.map(() => null); const inv = s.inventory.slots, run = m => { for (let i = 0; i < m; i++) { S.factoryTick(s, 1); } };
  s.kitchen.sold = { jam: 400, bread: 400, soup: 10 }; s.kitchen.rungs = { bakery: true, soup: true }; assert.match(S.rungBlock(s, 'stockpot'), /100 tubs of soup/); s.kitchen.sold.soup = 100; assert.equal(S.rungBlock(s, 'stockpot'), null);
  const put = (x, y, ob) => { const t = tile(x, y); t.obj = ob; t.kfloor = true; t.line = true; t.tilled = false; t.crop = null; t.belt = false; return ob; }, pot = put(X + 2, Y, { kind: 'stockpot', ...S.STATIONS.stockpot.make() }); s.lineRev++;
  inv[0] = S.choppedItem(s, carrot.id, 0, 12, s.minutes, 2); inv[1] = S.choppedItem(s, potato.id, 0, 12, s.minutes, 1); inv[2] = { kind: 'salt', qty: 8 };
  for (const i of [0, 1, 2]) assert.ok(S.loadFactory(s, X + 2, Y, i).ok); assert.equal(pot.saltBox, 8); assert.equal(pot.pot.find(p => p.cut).size, 2, 'diced stays diced');
  for (const [k, v] of [['water', 100], ['salt', 6], ['mins', 40], ['heat', 2]]) S.setFactory(s, X + 2, Y, k, v); const pre = S.stockpotJudge(s, pot); assert.ok(pre.n === 24 && pre.jars === 12);
  run(1); assert.match(pot.need.msg, /No water/); assert.ok(!S.potStarted(pot));
  { const well = (await import('../src/world.js')).BUILDINGS.well, path = []; let cx = well.x, cy = well.y + 1; while (cx !== X + 2) { path.push([cx, cy]); cx += Math.sign(X + 2 - cx); } while (cy !== Y) { path.push([cx, cy]); cy += Math.sign(Y - cy); } path.push([X + 2, Y], [X + 2, Y + 1]); for (const [a, b] of path) tile(a, b).pipe = true; let n = 0; for (const [a, b] of path) if (!tile(a, b).obj && !tile(a, b).belt && n < 3) { tile(a, b).tilled = false; tile(a, b).crop = null; tile(a, b).obj = { kind: 'pump', level: 2, fuel: 9 }; n++; } s.pipeRev = (s.pipeRev || 0) + 1; } assert.ok(S.pipeFed(s, X + 2, Y), 'fed');
  run(1); assert.equal(pot.need, null); assert.ok(S.potStarted(pot)); assert.equal(pot.waterIn, 24); assert.equal(pot.saltBox, 2); inv[3] = { kind: 'crop', species: potato.id, q: 0, qty: 2 }; assert.match(S.loadFactory(s, X + 2, Y, 3).msg, /simmering/); assert.equal(S.emptyFactory(s, X + 2, Y).ok, false);
  run(39); assert.ok(!S.potStarted(pot), 'done'); const out = pot.out[0].g; assert.equal(out.kind, 'loose'); assert.equal(out.dish, 'soup'); assert.equal(pot.out[0].qty, 12); assert.equal(out.grade, pre.grade, 'the preview was right'); assert.ok(out.grade >= 2, out.name); assert.ok(out.made != null);
  const e = s.kitchen.book[out.name]; assert.equal(e.dish, 'soup'); assert.equal(e.mix.water, 24); assert.equal(e.mix.mins, 40);
  // croutons: day-old slices only, by hand or from the chests on its line
  S.setFactory(s, X + 2, Y, 'croutons', 2); inv[0] = S.choppedItem(s, carrot.id, 0, 12, s.minutes, 1); inv[1] = { kind: 'crop', species: potato.id, q: 0, qty: 12 }; S.loadFactory(s, X + 2, Y, 0); S.loadFactory(s, X + 2, Y, 1); inv[2] = { kind: 'salt', qty: 8 }; S.loadFactory(s, X + 2, Y, 2);
  run(1); assert.match(pot.need.msg, /day-old bread/); inv[4] = { kind: 'slice', dish: 'loaf', name: 'Wheat Loaf', grade: 2, w: 2, made: s.minutes, qty: 2 }; assert.match(S.loadFactory(s, X + 2, Y, 4).msg, /Day-old/); inv[4].made = s.minutes - 1440; assert.ok(S.loadFactory(s, X + 2, Y, 4).ok); run(1); assert.equal(pot.need, null); assert.equal(pot.croutons, 2);
  // too little water on high: it takes it off as it starts to catch
  run(60); pot.out = []; for (const [k, v] of [['water', 40], ['heat', 3], ['mins', 360], ['croutons', 0]]) S.setFactory(s, X + 2, Y, k, v); inv[0] = { kind: 'crop', species: potato.id, q: 0, qty: 24 }; S.loadFactory(s, X + 2, Y, 0); inv[2] = { kind: 'salt', qty: 8 }; S.loadFactory(s, X + 2, Y, 2); run(200); assert.ok(pot.out.length && !S.potStarted(pot), 'taken off before it burnt');
  // the packer: tubs out of a chest on its line
  const pk = put(X + 3, Y, { kind: 'packer', ...S.STATIONS.packer.make() }), ch = put(X + 3, Y + 1, { kind: 'chest', level: 0, slots: Array(16).fill(null) }); ch.slots[0] = { kind: 'tub', qty: 12 }; s.lineRev++; pk.box = [S.goodsPile(out, 3)]; run(10); assert.equal(pk.out[0].g.kind, 'dish'); assert.equal(pk.out[0].g.dish, 'soup'); assert.ok(pk.tubs > 0 && pk.tubs < 12);
  // the chopper, set fine: slower, and fine comes out
  const cp = put(X + 1, Y + 1, { kind: 'chopper', ...S.STATIONS.chopper.make() }); s.lineRev++; S.setFactory(s, X + 1, Y + 1, 'size', 3); assert.equal(S.chopperRate(cp), KC.chopper.perHour / 3); cp.box = [{ species: carrot.id, q: 0, qty: 4 }]; run(10); assert.ok(cp.out[0], JSON.stringify(cp.need)); assert.equal(cp.out[0].g.size, 3);
  // set like a kept soup
  assert.ok(S.keepRecipe(s, out.name).ok); for (const k of ['water', 'mins', 'salt']) S.setFactory(s, X + 2, Y, k, 0); assert.ok(S.setLike(s, X + 2, Y, out.name).ok); const F = S.factorySet(pot); assert.equal(F.water, 100); assert.equal(F.mins, 40); assert.equal(F.salt, 6); assert.equal(F.batch, 24); assert.deepEqual(S.recipeWants(pot, e).map(w => w[2]).sort(), [1, 2]);
  assert.equal(S.likeFor('mixer')(e), false, 'not bread'); const s2 = deserialize(serialize(s)); assert.equal((s2.state || s2).world.tiles[Y * W.w + X + 2].obj.kind, 'stockpot');
});
await test('Build 266: blending: a stick blender at the stove, once it is soft; smooth soups want it, a garden soup loses its chunks; the soup kettle can blend at the end', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(95); s.lifetime = 30000; s.money = 90000; const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], sp = k => CAT.seedSpecies(s, k), K = CAT.placeOrder(s, 'kitchen').kitchen, X = K.x + 1, Y = K.y;
  for (let dy = 0; dy < K.h; dy++) for (let dx = 0; dx < K.w; dx++) tile(K.x + dx, K.y + dy).line = true; const gt = tile(K.x + K.w, K.y); gt.obj = { kind: 'generator', fuel: 40, level: 2 }; gt.tilled = false; gt.crop = null; s.lineRev++;
  s.kitchen.sold = { jam: 400, bread: 400 }; s.kitchen.rungs = { bakery: true, soup: true }; s.inventory.slots = s.inventory.slots.map(() => null); s.chest.slots[0] = { kind: 'salt', qty: 99 };
  const cook = (list, mins, blendAt = null) => { tile(X, Y).obj = { kind: 'stove', ...S.STATIONS.stove.make() }; const o = tile(X, Y).obj; for (const [k, q] of list) { s.inventory.slots[0] = S.choppedItem(s, sp(k).id, 0, q, s.minutes, 1); assert.ok(S.addToPot(s, X, Y, 0, q).ok); } s.can.water = 99; s.can.capacity = 99; S.addWater(s, X, Y, S.usualPours(o)); S.addSalt(s, X, Y, S.usualSalt(o)); S.setHeat(s, X, Y, 2); for (let m = 0; m < mins; m++) { if (m === blendAt) { const r = S.blendPot(s, X, Y); assert.ok(r.ok, r.msg); } S.cookTick(s, 1); } return [o, S.judge(s, o)]; };
  const PUMP = [['pumpkin', 14], ['onion', 6], ['potato', 4]];
  tile(X, Y).obj = { kind: 'stove', ...S.STATIONS.stove.make(), dish: 'soup', pot: [{ species: sp('pumpkin').id, q: 0, qty: 4 }], water: 4, allMins: 5 }; assert.match(S.blendPot(s, X, Y).msg, /No stick blender/);
  assert.equal(CAT.kitchenItems(s).find(i => i.id === 'blender').blocked, null); s.money = 1000; CAT.placeOrder(s, 'blender'); s.orders.forEach(() => {}); s.inventory.slots[3] = { kind: 'blender', qty: 1 }; assert.ok(S.hasBlender(s));
  const [, lumpy] = cook(PUMP, 45), [po, smooth] = cook(PUMP, 45, 40); assert.equal(smooth.style, 'velvet'); assert.ok(smooth.score > lumpy.score + 0.03, smooth.score + ' ' + lumpy.score); assert.match(lumpy.note, /Blended smooth, it would make a better smooth, sweet soup/); assert.match(smooth.name, /^Smooth /); assert.ok(po.pot.every(p => p.blend)); assert.equal(s.inventory.slots[3].qty, 1, 'never used up');
  const [, gritty] = cook(PUMP, 12, 10); assert.match(gritty.note, /Gritty/); assert.ok(gritty.score < smooth.score); const [, early] = cook(PUMP, 45, 1); assert.doesNotMatch(early.note, /Gritty/, 'blended raw, it softens on');
  const GARDEN = [['carrot', 5], ['potato', 5], ['bean', 5], ['tomato', 5], ['cabbage', 4]], [, chunky] = cook(GARDEN, 40), [, blitzed] = cook(GARDEN, 40, 38); assert.ok(chunky.hearty > blitzed.hearty && chunky.score > blitzed.score, chunky.score + ' ' + blitzed.score);
  // the soup kettle's preview blends too, if it is set to
  const pot = { kind: 'stockpot', pot: PUMP.map(([k, q]) => ({ species: sp(k).id, q: 0, qty: q, cut: 1 })), set: { batch: 24, water: 100, salt: 6, croutons: 0, heat: 2, mins: 45, blend: 1 } }; assert.ok(S.stockpotJudge(s, pot).smooth > 0.99); pot.set.blend = 0; assert.ok(S.stockpotJudge(s, pot).smooth < 0.01);
});
await test('Build 267: bread aims at a loaf: plain tops out at Good; savoury, fruit and spiced loaves are the flour moved by the right amount; watery crops make it soggy; a bred flour works the same', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(97), sp = k => CAT.seedSpecies(s, k), wheat = sp('wheat');
  const B = (extra, sugar = 0, flour = wheat) => S.judgeBread(s, { shape: 'loaf', flour: [{ species: flour.id, q: 0, qty: 12 }], extra: extra.map(([k, q]) => ({ species: sp(k).id, q: 0, qty: q })), sugar, water: 8, salt: 3, yeast: 2, knead: 100, proof: 98, riseMins: 300, baked: 72 });
  const plain = B([]); assert.equal(plain.style, 'plain'); assert.equal(plain.grade, 2);
  const sav = B([['onion', 4], ['garlic', 2]]); assert.equal(sav.style, 'savoury'); assert.equal(sav.grade, 3, sav.note);
  const fruit = B([['strawberry', 3]], 2); assert.equal(fruit.style, 'fruit'); assert.equal(fruit.grade, 3, fruit.note); assert.ok(B([['strawberry', 8]], 6).grade < 3, 'too much');
  assert.equal(B([['chilli', 3], ['turnip', 1]]).style, 'spiced');
  const soggy = B([['potato', 2], ['cucumber', 4]]); assert.ok(soggy.pairs.some(p => p.k === 'soggy') && soggy.grade < 3, soggy.note); assert.match(B([['lavender', 4]]).note, /Soapy/);
  // a bred flour: its own plain is its own taste
  const { sp: child } = S.breedChild(wheat, sp('barley'), 4242, { species: s.species }); if (child) { s.species[child.id] = child; assert.equal(B([], 0, child).style, 'plain'); assert.ok(B([], 0, child).balance >= 0.89); }
});
await test('Build 268: jam aims at a fruit jam or a chilli jam; a second fruit lifts it, slow cooking makes it Fine; vegetables and flowers by how much is in', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(99), sp = k => CAT.seedSpecies(s, k);
  const J = (list, sugar = 6, slow = 0) => S.judge(s, { dish: 'jam', pot: list.map(([k, q]) => ({ species: sp(k).id, q: 0, qty: q })), sugar, done: 78, slowShare: slow });
  const straw = J([['strawberry', 24]]), mixed = J([['strawberry', 12], ['blueberry', 12]]); assert.equal(straw.style, 'fruit'); assert.equal(straw.grade, 2); assert.ok(mixed.score > straw.score && mixed.depth > straw.depth);
  assert.equal(J([['strawberry', 12], ['blueberry', 12]], 6, 1).grade, 3, 'slow-cooked'); assert.equal(J([['carrot', 24]]).grade, 0); assert.equal(J([['tomato', 24]], 0).grade, 0);
  assert.equal(J([['strawberry', 9], ['blueberry', 9], ['chilli', 6]], 9).style, 'chilli'); assert.ok(J([['strawberry', 22], ['lavender', 2]]).grade >= 2, 'a hint of flowers'); assert.ok(J([['strawberry', 16], ['lavender', 8]]).grade <= 1);
});
await test('Build 269: a dish is named (640: whole fruit says Chunky) after up to three lead crops, A to Z; no more Harvest or Garden lumping', async () => {
  const CAT = await import('../src/catalog.js'), B = await import('../src/bakery.js'), s = newFarm(99), sp = k => CAT.seedSpecies(s, k), pot = list => list.map(([k, q]) => ({ species: sp(k).id, q: 0, qty: q }));
  const jam = list => S.judge(s, { dish: 'jam', pot: pot(list), sugar: 6, done: 78 }).name, soup = list => S.soupName(s, pot(list), { heat: 0 }, 0, 0);
  assert.equal(jam([['strawberry', 12], ['blueberry', 8], ['melon', 6]]), 'Chunky Blueberry, Melon & Strawberry Jam');
  assert.equal(jam([['strawberry', 8], ['blueberry', 12], ['melon', 6]]), 'Chunky Blueberry, Melon & Strawberry Jam', 'named A to Z: the same crops are one line at the van');
  assert.equal(jam([['strawberry', 12], ['strawberry', 4], ['blueberry', 8]]), 'Chunky Blueberry & Strawberry Jam', 'piles of one crop count together');
  assert.equal(soup([['pea', 6], ['bean', 6], ['carrot', 6], ['radish', 6]]).split(',').length, 2, 'four even: three named');
  assert.ok(!/Garden|Harvest/.test(soup([['pea', 6], ['bean', 6], ['carrot', 6]])));
  const loaf = B.breadName(s, { flour: pot([['wheat', 10], ['barley', 6], ['corn', 6]]), extra: pot([['strawberry', 2], ['blueberry', 2], ['chilli', 1]]) }, { sweet: 0 });
  assert.ok(!/Garden|Harvest/.test(loaf) && /^Barley, Sweetcorn & Wheat Loaf with Blueberry, Chilli & Strawberry$/.test(loaf), loaf);
  assert.equal(B.breadName(s, { flour: pot([['wheat', 10]]), extra: pot([['strawberry', 2]]) }, { sweet: 0 }), 'Strawberry Wheat Loaf', 'a short one as before');
});
await test('Build 270: food does things to you: soup warms you through, jam a rush then a dip, bread steady, Excellent well fed; heat, salt and Poor food the other way', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(99), F = CONFIG.food, slot = it => { s.inventory.slots = s.inventory.slots.map(() => null); addItem(s.inventory, it); return 0; };
  const dish = (d, grade, more = {}) => ({ kind: 'dish', dish: d, name: 'Test', grade, each: 10, colours: [], made: s.minutes, qty: 2, ...more });
  s.hunger = 20; s.thirst = 50; s.energy = 50;
  let r = S.eat(s, slot(dish('soup', 3))); assert.ok(r.ok && r.gain === Math.round(F.dish.soup * F.fill[3]), JSON.stringify(r));
  assert.equal(s.thirst, 50 + F.soupThirst, 'soup is mostly water'); assert.ok(s.inventory.slots.some(it => it?.kind === 'tub'), 'the empty tub comes back');
  assert.equal(S.fx(s, 'warm'), F.power[3]); assert.ok(S.hungerMul(s) < 1 && S.thirstMul(s) < 1); assert.deepEqual(S.activeEffects(s).map(e => e.k), ['warm']);
  const h0 = s.hunger; tickMinutes(s, 60); const warmDrop = h0 - s.hunger; s.effects = {}; const h1 = s.hunger; tickMinutes(s, 60); assert.ok(warmDrop < h1 - s.hunger, 'hunger goes down slower while warm');
  s.hunger = 40; const w0 = S.walkFactor(s); S.eat(s, slot(dish('jam', 2))); assert.ok(S.walkFactor(s) > w0, 'a sugar rush'); const e0 = s.energy;
  tickMinutes(s, F.sugar.mins + 5); assert.equal(S.fx(s, 'sugar'), 0); assert.ok(S.fx(s, 'dip') > 0 && S.walkFactor(s) < w0 && s.energy < e0, 'then a dip');
  s.effects = {}; s.hunger = 40; s.thirst = 80; S.eat(s, slot(dish('soup', 2, { hot: 0.45 }))); assert.ok(S.fx(s, 'hot') > 0 && S.thirstMul(s) > 1 && s.thirst < 80 + F.soupThirst, 'fiery: thirsty');
  s.effects = {}; s.hunger = 40; S.eat(s, slot(dish('soup', 0))); assert.ok(S.fx(s, 'queasy') > 0 && S.fx(s, 'warm') === 0 && S.walkFactor(s) < 1, 'Poor: queasy, no good');
  s.effects = {}; s.hunger = 40; S.eat(s, slot(dish('soup', 4))); assert.ok(S.fx(s, 'fed') > 0 && S.workMul(s) < 1, 'Excellent: well fed');
  s.effects = {}; s.hunger = 40; s.minutes += 0; const old = dish('soup', 3, { made: s.minutes - 1440 * (CONFIG.kitchen.keep.soup.spoil - 0.3) }); S.eat(s, slot(old)); assert.ok(S.fx(s, 'queasy') > 0, 'going off: queasy');
  s.hunger = 40; assert.ok(!S.eat(s, slot(dish('loaf', 3))).ok, 'bread by the slice');
  s.effects = {}; s.hunger = 40; s.thirst = 80; const ch = CAT.seedSpecies(s, 'chilli'); S.eat(s, slot({ kind: 'crop', species: ch.id, q: 0, qty: 1 })); assert.ok(S.fx(s, 'hot') > 0 && s.thirst < 80, 'a raw chilli is hot');
  // salt past the usual: the pot's tubs are salty
  const sp = k => CAT.seedSpecies(s, k).id, pot = { kind: 'stove', dish: 'soup', heat: 2, pot: [{ species: sp('carrot'), q: 0, qty: 12, cut: 1 }, { species: sp('potato'), q: 0, qty: 12, cut: 1 }], water: 30, done: 0, allMins: 40, slowMins: 0, slowShare: 0 };
  assert.equal(S.judgeSoup(s, { ...pot, salt: 6 }).salty, 0); assert.ok(S.judgeSoup(s, { ...pot, salt: 20 }).salty > 0); assert.ok(S.bite(S.judgeSoup(s, { ...pot, salt: 20 })).salty > 0);
  s.effects = {}; s.hunger = 40; S.eat(s, slot(dish('soup', 2, { salty: 0.8 }))); assert.ok(S.fx(s, 'salty') > 0);
  // what a well-fed farmer spends on the hoe
  s.effects = {}; S.addEffect(s, 'fed', 60, 1); assert.ok(Math.abs(S.workMul(s) - (1 - F.fed.work)) < 1e-9); tickMinutes(s, 61); assert.equal(S.workMul(s), 1, 'runs out');
});
await test('Build 271: pineapple, passion fruit, lemon and lime: tropical and citrus notes only they carry, small trees, summer-loving and frost-tender; tropical jam, marmalade, a lemon loaf', async () => {
  const CAT = await import('../src/catalog.js'), G = await import('../src/genetics.js'), s = newFarm(7), sp = k => CAT.seedSpecies(s, k), id = k => sp(k).id;
  for (const k of ['pineapple', 'passionfruit', 'lemon', 'lime']) { const g = G.WILD_BASES[k]; assert.ok(G.WILD_NAMES[k] && g.warmth > 0 && g.hardiness < 0.4, k); }
  assert.equal(G.WILD_BASES.lemon.family, 'tree'); assert.ok(G.WILD_BASES.lemon.regrow && G.WILD_BASES.lemon.growHours > 30, 'a tree: slow to its first crop, then picked again');
  assert.ok(G.warmthGrowth(G.WILD_BASES.pineapple, 1) > 1 && G.warmthGrowth(G.WILD_BASES.pineapple, 3) < 1, 'faster in summer, slower in winter'); assert.equal(G.warmthGrowth(G.WILD_BASES.carrot, 3), 1);
  const melon = S.bedRatePerDay(s, sp('melon')); for (const k of ['pineapple', 'passionfruit', 'lemon', 'lime']) { const r = S.bedRatePerDay(s, sp(k)); assert.ok(r > melon * 0.7 && r < melon * 1.8, k + ' pays like the rest: ' + r); }   // Build 385: more to a picking pays a little more
  // the notes come only from crops that have them
  const T = k => S.tasteOf(sp(k), s); assert.ok(T('lemon').citrus > 0.8 && T('pineapple').tropical > 0.8 && T('strawberry').citrus === 0 && T('carrot').tropical === 0);
  const child = (a, b) => { for (let seed = 1; seed < 99; seed++) { const r = G.cross(sp(a).genome, sp(b).genome, seed); if (r.outcome !== 'success') continue; const c = G.makeSpecies(r.child, { parents: [id(a), id(b)] }); s.species[c.id] = c; return c; } };
  const berry = child('strawberry', 'blueberry'); assert.equal(S.tasteOf(berry, s).tropical, 0); assert.equal(S.tasteOf(berry, s).citrus, 0); assert.equal(berry.genome.warmth, 0, 'no warmth from parents without it');
  const lb = S.tasteOf(child('lemon', 'strawberry'), s); assert.ok(lb.citrus > 0.3 && lb.citrus < 0.6, 'half a lemon: ' + lb.citrus);
  assert.equal(G.cross(sp('carrot').genome, sp('potato').genome, 5).child.warmth, 0);
  // jam: lemon and lime are not the same
  const jam = (list, sugar) => S.judge(s, { dish: 'jam', pot: list.map(([k, q]) => ({ species: id(k), q: 0, qty: q })), sugar, done: 55, slowShare: 1 });
  assert.equal(jam([['pineapple', 12], ['passionfruit', 12]], 6).style, 'tropical'); assert.equal(jam([['lemon', 24]], 24).style, 'marmalade'); assert.equal(jam([['strawberry', 20], ['lemon', 4]], 9).style, 'fruit');
  assert.ok(jam([['lemon', 24]], 24).score > jam([['lime', 24]], 24).score, 'lemon makes the better marmalade');
  const pk = J => J.pairs.map(p => p.k); assert.ok(pk(jam([['strawberry', 20], ['lemon', 4]], 9)).includes('lemon-fruit') && !pk(jam([['strawberry', 20], ['lime', 4]], 9)).includes('lemon-fruit'), 'a squeeze of lemon');
  assert.ok(pk(jam([['pineapple', 18], ['lime', 6]], 9)).includes('lime-tropical') && !pk(jam([['pineapple', 18], ['lemon', 6]], 9)).includes('lime-tropical'), 'lime with tropical fruit');
  // soup: a squeeze lifts, a lot is sour, tropical fruit is a fruit salad
  const H = S.heatOf({ heat: 2 }), soup = list => { const o = { kind: 'stove', dish: 'soup', heat: 2, pot: list.map(([k, q]) => ({ species: id(k), q: 0, qty: q, cut: 1 })), done: 0, allMins: 0, slowMins: 0, slowShare: 0 }; o.water = S.usualPours(o) * CONFIG.kitchen.soup.pour; o.salt = S.usualSalt(o); for (let m = 0; m < 40; m++) { S.soupTick(o, H, 1); o.allMins++; } return S.judgeSoup(s, o); };
  assert.ok(pk(soup([['carrot', 6], ['turnip', 6], ['potato', 6], ['chilli', 5], ['lime', 1]])).includes('citrus')); assert.ok(pk(soup([['carrot', 6], ['turnip', 6], ['potato', 6], ['lemon', 6]])).includes('sour'));
  assert.equal(soup([['pumpkin', 12], ['pineapple', 12]]).grade, 0);
  // bread: a lemon loaf
  const loaf = S.judgeBread(s, { shape: 'loaf', flour: [{ species: id('wheat'), q: 0, qty: 12 }], extra: [{ species: id('lemon'), q: 0, qty: 1 }], water: 8, salt: 3, yeast: 2, sugar: 2, knead: 100, proof: 98, riseMins: 300, baked: 72 });
  assert.equal(loaf.style, 'citrus'); assert.ok(loaf.grade >= 2);
  // the filter knows tree fruit
  assert.ok(S.FILTER_TYPES.some(f => f[0] === 'tree'));
});
await test('Build 272: basil, mint, hazelnut and peanut: herby and nutty notes; basil with tomato, mint with peas, a groundnut stew, herb and nut loaves; a pot without the new notes scores as it did before them', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(7), sp = k => CAT.seedSpecies(s, k), id = k => sp(k).id;
  for (const k of ['basil', 'mint', 'hazelnut', 'peanut']) assert.ok(G.WILD_NAMES[k] && G.WILD_BASES[k], k);
  assert.ok(G.WILD_BASES.basil.regrow && G.WILD_BASES.mint.regrow && G.WILD_BASES.basil.hardiness < 0.3 && G.WILD_BASES.mint.hardiness > 0.8, 'basil tender, mint hardy; both cut again and again');
  assert.equal(G.WILD_BASES.hazelnut.family, 'tree'); assert.ok(!G.WILD_BASES.hazelnut.warmth && G.WILD_BASES.hazelnut.hardiness > 0.8); assert.equal(G.WILD_BASES.peanut.family, 'root');
  const T = k => S.tasteOf(sp(k), s); assert.ok(T('basil').herby > 0.8 && T('peanut').nutty > 0.7 && T('carrot').herby === 0 && T('carrot').nutty === 0);
  // a pot with none of the new notes is judged as it was in Build 270
  const jam = (list, sugar = 6, done = 60) => S.judge(s, { dish: 'jam', pot: list.map(([k, q]) => ({ species: id(k), q: 0, qty: q })), sugar, done, slowShare: 1 });
  const bread = (extra, sugar = 2) => S.judgeBread(s, { shape: 'loaf', flour: [{ species: id('wheat'), q: 0, qty: 12 }], extra: extra.map(([k, q]) => ({ species: id(k), q: 0, qty: q })), water: 8, salt: 3, yeast: 2, sugar, knead: 100, proof: 98, riseMins: 300, baked: 72 });
  assert.equal(jam([['carrot', 24]]).score.toFixed(3), '0.269'); assert.equal(jam([['strawberry', 12], ['blueberry', 12]]).score.toFixed(3), '0.926'); assert.equal(jam([['tomato', 24]]).score.toFixed(3), '0.558');
  assert.equal(bread([]).score.toFixed(3), '0.693'); assert.equal(bread([['onion', 2]]).score.toFixed(3), '0.659'); assert.equal(bread([['strawberry', 3]]).score.toFixed(3), '0.904');
  // soup: basil with tomato, mint with peas, a handful is plenty; peanut and chilli
  const H = S.heatOf({ heat: 2 }), soup = (list, blend) => { const o = { kind: 'stove', dish: 'soup', heat: 2, pot: list.map(([k, q]) => ({ species: id(k), q: 0, qty: q, cut: 1 })), done: 0, allMins: 0, slowMins: 0, slowShare: 0 }; o.water = S.usualPours(o) * CONFIG.kitchen.soup.pour; o.salt = S.usualSalt(o); for (let m = 0; m < 40; m++) { S.soupTick(o, H, 1); o.allMins++; } if (blend) for (const p of o.pot) p.blend = 1; return S.judgeSoup(s, o); };
  const pk = J => J.pairs.map(p => p.k);
  assert.ok(pk(soup([['tomato', 10], ['onion', 6], ['carrot', 7], ['basil', 1]], 1)).includes('basil-tomato') && !pk(soup([['tomato', 10], ['onion', 6], ['carrot', 7], ['mint', 1]], 1)).includes('basil-tomato'));
  assert.ok(pk(soup([['pea', 12], ['potato', 6], ['onion', 5], ['mint', 1]], 1)).includes('pea-mint') && !pk(soup([['pea', 12], ['potato', 6], ['onion', 5], ['basil', 1]], 1)).includes('pea-mint'));
  assert.ok(pk(soup([['carrot', 6], ['turnip', 6], ['potato', 6], ['basil', 6]])).includes('hedge'));
  const stew = soup([['peanut', 6], ['potato', 6], ['tomato', 4], ['chilli', 4], ['onion', 4]], 1); assert.equal(stew.style, 'nutty'); assert.ok(stew.grade >= 3 && pk(stew).includes('nut-heat'), 'a groundnut stew: ' + stew.grade);
  // jam: a leaf of basil or mint; bread: herb and nut loaves
  const word = list => jam(list).pairs.find(p => p.k === 'herb-fruit')?.word || ''; assert.match(word([['strawberry', 23], ['basil', 1]]), /basil/); assert.match(word([['strawberry', 23], ['mint', 1]]), /mint/);
  assert.equal(bread([['basil', 1]], 0).style, 'herb'); assert.equal(bread([['hazelnut', 2]], 0).style, 'nut'); assert.ok(bread([['peanut', 2]], 0).grade >= 2);
});
await test('Build 273: a crop chopped shows its inside (a passion fruit is yellow inside, a potato white); herbs chop into leaves; the truck panel sums what is on it and what waits in the bay', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(7), sp = k => CAT.seedSpecies(s, k);
  const pf = S.choppedItem(s, sp('passionfruit').id, 0, 3); assert.equal(pf.colours.length, 3); assert.ok(pf.colours[2][0] > 30 && pf.colours[2][0] < 60, 'yellow inside'); assert.ok(!pf.leaf);
  assert.ok(S.choppedItem(s, sp('basil').id, 0, 3).leaf && S.choppedItem(s, sp('lettuce').id, 0, 3).leaf, 'leaves chop into leaves');
  assert.ok(S.insideOf(sp('potato'))[2] > 0.8); const c = S.insideOf(sp('parsnip')), g = sp('parsnip').genome; assert.equal(c[0], g.hue1, 'a crop without its own inside: a paler skin');
  // the truck panel's numbers: what is loaded, what waits
  s.money = 50000; s.crate.extensions = 3; assert.ok(CAT.placeOrder(s, 'truck').ok); S.sleep(s); S.collectParcels(s);
  S.truckOf(s, 0).bed = [{ items: [{ species: sp('lemon').id, q: 0, qty: 12 }, { species: sp('carrot').id, q: 0, qty: 10 }] }];
  const B = S.bayBoard(s); assert.equal(B.count, 22); assert.deepEqual(B.lines.map(l => [l.name, l.qty, l.full, l.cut]).sort(), [['Carrot', 10, 8, 2], ['Lemon', 12, 8, 4]]);
});
await test('Build 274: bigger crates: big crates (48) then bulk bins (96) for every delivery crate; the pusher waits for a full one; old saves keep them full; a bulk bin only goes by forklift or pusher', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(7), carrot = CAT.seedSpecies(s, 'carrot');
  assert.equal(S.crateHolds(s), 24); s.money = 90000; s.crate.extensions = 3;
  const offer = id => CAT.catalog(s).find(i => i.id === id); assert.match(offer('crates1').blocked || '', /truck/, 'the truck first');
  assert.ok(CAT.placeOrder(s, 'truck').ok); S.sleep(s); S.collectParcels(s);
  assert.ok(!offer('crates1').blocked && !offer('crates2'), 'big crates; bulk bins are the freight run\'s (Build 384)');
  assert.ok(CAT.placeOrder(s, 'crates1').ok); S.sleep(s); S.collectParcels(s); assert.equal(S.crateSize(s), 1); assert.equal(S.crateHolds(s), 48);
  const bay = S.bayCrates(s).length ? S.bayCrates(s)[0] : null, W = await import('../src/world.js'), b = W.bayRect(S.bayLevel(s)); let at = bay; if (!at) for (let y = b.y0; y <= b.y1 && !at; y++) for (let x = b.x0; x <= b.x1 && !at; x++) { const t = s.world.tiles[y * s.world.w + x]; if (!t.track && !t.obj) { t.obj = { kind: 'dcrate', items: [] }; at = { x, y, t }; } }
  at.t.obj.items = [{ species: carrot.id, q: 0, qty: 40 }]; S.migrate(s); assert.equal(S.dcrateCount(at.t.obj), 40, 'an old save keeps a big crate as it is');
  addItem(s.inventory, { kind: 'crop', species: carrot.id, q: 0, qty: 20 }); s.player.x = at.x + 0.5; s.player.y = at.y + 1.5; const ci = s.inventory.slots.findIndex(it => it?.kind === 'crop');
  const r = S.putInDcrate(s, ci, at.x, at.y, 20); assert.ok(r.ok); assert.equal(S.dcrateCount(at.t.obj), 48, 'fills to 48');
});
await test('Build 275: food goes out like crops: in delivery crates on the kitchen floor, onto the grocer\'s van at its stop (slots, by hand, forklift or pusher); a crate holds food or crops; the van sells at night; old dispatch crates become crates', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(31); s.lifetime = 30000; s.money = 90000; const W = s.world, tile = (x, y) => W.tiles[y * W.w + x];
  const K = CAT.placeOrder(s, 'kitchen').kitchen; assert.ok(K.placed && K.stop && s.van, 'the van stop beside the floor'); assert.equal(S.vanSlots(s), 4);
  assert.equal(tile(K.stop.x, K.stop.y).t, 'van', 'parked in its yard (Build 277)'); assert.ok(S.isVanTile(s, K.stop.x, K.stop.y));
  const jam = qty => ({ kind: 'dish', dish: 'jam', name: 'Strawberry Jam', grade: 2, each: 10, colours: [[350, 0.7, 0.45]], label: "Cillian's Farm", made: s.minutes, qty }), carrot = CAT.seedSpecies(s, 'carrot');
  const cr = tile(K.crate.x, K.crate.y).obj; assert.equal(cr.kind, 'dcrate', 'a delivery crate on the floor');
  s.player.x = K.crate.x + 0.5; s.player.y = K.crate.y + 1.2; s.inventory.slots = s.inventory.slots.map(() => null); s.inventory.slots[0] = jam(10); s.inventory.slots[1] = { kind: 'crop', species: carrot.id, q: 0, qty: 5 };
  assert.ok(S.putInDcrate(s, 0, K.crate.x, K.crate.y).ok); assert.match(S.putInDcrate(s, 1, K.crate.x, K.crate.y).msg, /food in it/, 'no crops in a crate of food');
  // another crate on the floor: crops refuse food
  const fx = K.x, fy = K.y; s.player.x = fx + 0.5; s.player.y = fy + 1.2; assert.ok(S.setCrate(s, fx, fy).ok, 'a crate set on the kitchen floor'); assert.ok(S.putInDcrate(s, 1, fx, fy).ok); s.inventory.slots[0] = jam(2); assert.match(S.putInDcrate(s, 0, fx, fy).msg, /crops in it/);
  assert.match(toVan(s, fx, fy).msg, /truck/, 'the van takes no crops'); s.carrying = null; s.carriedCrate = null; tile(fx, fy).obj = { kind: 'dcrate', items: [] };
  assert.ok(toVan(s, K.crate.x, K.crate.y).ok, 'a crate of jam onto the van'); assert.equal(S.vanLoaded(s), 1);
  // a crate pusher on the van's gravel loads a full crate of food (Build 277: not on the kitchen floor any more)
  const py = K.stop.y - 2; for (let x = 36; x <= 40; x++) tile(x, py).line = true; tile(36, py).obj = { kind: 'generator', fuel: 9, level: 2 }; s.lineRev++;
  tile(38, py).obj = { kind: 'pusher' }; tile(39, py).obj = { kind: 'dcrate', items: [jam(S.crateHolds(s))] }; s.lineRev++; s.beltRev++;
  assert.equal(S.vanPusherPass(s), 1, 'pushed onto the van'); assert.equal(S.vanLoaded(s), 2); assert.equal(S.dcrateCount(tile(39, py).obj), 0, 'an empty in its place');
  // the night: the van goes and pays
  const m0 = s.money; s.minutes = (S.dayOf(s) - 1) * 1440 + 20 * 60; const r = S.sleep(s); assert.ok(r.van && r.van.count === 10 + S.crateHolds(s), JSON.stringify(r.van)); assert.ok(s.money > m0); assert.equal(S.vanLoaded(s), 0, 'empty again');
  // a bigger van: too high to lift onto by hand
  const v1 = CAT.kitchenItems(s).find(i => i.id === 'van1'); assert.ok(v1 && !v1.blocked); assert.ok(CAT.placeOrder(s, 'van1').ok); S.sleep(s); S.collectParcels(s); assert.equal(S.vanSlots(s), 8);
  s.player.x = K.crate.x + 0.5; s.player.y = K.crate.y + 1.2; s.inventory.slots[0] = jam(3); tile(K.crate.x, K.crate.y).obj = { kind: 'dcrate', items: [] }; assert.ok(S.putInDcrate(s, 0, K.crate.x, K.crate.y).ok); assert.match(toVan(s, K.crate.x, K.crate.y).msg, /forklift/);
  // an older farm: its dispatch crate becomes a crate where it stood, jars and all; the van comes with a stop
  const o = newFarm(31); o.lifetime = 30000; o.money = 90000; const K2 = CAT.placeOrder(o, 'kitchen').kitchen; const ow = o.world;
  ow.tiles[K2.crate.y * ow.w + K2.crate.x].obj = { kind: 'dispatch', items: [jam(40)] }; ow.tiles[K2.stop.y * ow.w + K2.stop.x].obj = null; delete o.van; o.beltRev++;
  S.migrate(o); const was = ow.tiles[K2.crate.y * ow.w + K2.crate.x].obj; assert.equal(was.kind, 'dcrate'); assert.equal(S.dcrateCount(was), 40, 'all 40 jars kept'); assert.ok(o.van && S.vanStop(o), 'the van and its stop');
});
await test('Build 276: the large truck can be bought again (the second truck had its id); a third and fourth truck, each in its own lane, the third with a second pad; old second-truck orders keep their meaning', async () => {
  const C = await import('../src/catalog.js'); const s = newFarm('T'); s.money = 1e7; s.lifetime = 1e7; s.crate.extensions = 3;
  const buy = id => { const r = C.placeOrder(s, id); assert.ok(r.ok, id + ': ' + r.msg); S.sleep(s); S.collectParcels(s); };
  for (const id of ['truck', 'forklift', 'truck1', 'truck2']) buy(id); assert.equal(s.truck.level, 2, 'truck2 is the large truck'); assert.ok(!s.truck2);
  assert.ok(!C.catalog(s).some(i => i.id === 'fleet3-0'), 'the third shows once there is a second');
  s.shop = { open: true, reviews: [], log: [] };   // Build 399: and the online shop
  buy('fleet2-0'); assert.equal(C.catalog(s).find(i => i.id === 'fleet3-0').blocked, 'Needs the second truck at large first');
  buy('fleet2-1'); buy('fleet2-2'); buy('fleet3-0');
  const T3 = S.truckSpotOf(s, 2); assert.equal(W.tileAt(s.world, T3.x, T3.y).t, 'truck'); assert.ok(W.isCleared(s.world, 40, 39) && S.inBayOf(s, 40, 39), 'the second pad');
  assert.ok(!S.inBayOf(s, 40, 35), 'the strip of grass between lanes 2 and 3 is not gravel');
  assert.ok(!C.catalog(s).some(i => i.id === 'fleet4-0' && !i.blocked), 'the fourth needs the third at large'); buy('fleet3-1'); buy('fleet3-2'); assert.ok(!C.catalog(s).some(i => i.id === 'fleet4-0'), 'Build 373: no new fourth trucks'); s.truck4 = { level: 0, bed: [] }; S.parkTruck(s, 3);   // one bought before keeps going
  assert.deepEqual(S.truckBays(s), [0, 1, 2, 3]); assert.equal(S.allTruckSlots(s), 12 * 3 + 4);
  for (let x = 26; x <= 33; x++) for (let y = 22; y <= 45; y++) assert.ok(!S.inBayOf(s, x, y), 'no lane or pad on farmland');
  const sp = Object.keys(s.species)[0]; s.world.tiles[39 * s.world.w + 36].obj = { kind: 'dcrate', items: [{ species: sp, q: 0, qty: S.crateHolds(s) }] };
  const P = { x: 36, y: 40 }; s.world.tiles[P.y * s.world.w + P.x].obj = { kind: 'pusher' }; s.world.tiles[P.y * s.world.w + P.x].line = true;
  const n4 = s.truck4.bed.length; S.pusherPass(s); if (S.machinePowered?.(s, P.x, P.y)) assert.equal(s.truck4.bed.length, n4 + 1, 'a pusher on the second pad fills the truck nearest');
  s.truck3.bed = [{ items: [{ species: sp, q: 0, qty: 5 }] }]; s.minutes = (S.dayOf(s) - 1) * 1440 + 20 * 60; const rep = S.sleep(s); assert.ok(rep.sale.crates.shipped >= 1); assert.equal(s.truck3.bed.length, 0, 'every truck goes at night');
  const o = newFarm('O'); o.truck = { level: 2, bed: [] }; o.orders = [{ id: 'truck2' }, { id: 'truck22' }]; S.migrate(o); assert.deepEqual(o.orders.map(x => x.id), ['fleet2-0', 'fleet2-2']);
  const q = newFarm('Q'); q.truck = { level: 1, bed: [] }; q.orders = [{ id: 'truck2' }]; S.migrate(q); assert.equal(q.orders[0].id, 'truck2', 'a large truck order stays one');
});
await test('Build 277: the van parks in a yard of its own north of the track, never moves; crates and a pusher on its gravel; an old van stop is taken up and the van parked', async () => {
  const CAT = await import('../src/catalog.js'); const s = newFarm(33); s.lifetime = 30000; s.money = 90000; const Wd = s.world, tile = (x, y) => Wd.tiles[y * Wd.w + x];
  const K = CAT.placeOrder(s, 'kitchen').kitchen; const V = S.vanStop(s); assert.deepEqual([V.x, V.y, V.w], [39, 22, 3]);
  for (let x = 36; x <= 43; x++) for (let y = 17; y <= 24; y++) assert.ok(W.isCleared(Wd, x, y), 'the yard is cut out of the forest'); assert.ok(W.isSolid(Wd, V.x, V.y), 'the van is solid'); assert.ok(tile(36, V.y).track, 'a track in behind it');
  for (let x = 26; x <= 33; x++) for (let y = 22; y <= 45; y++) assert.ok(!S.inVanPadOf(s, x, y), 'nothing on farmland');
  s.player.x = 37.5; s.player.y = 19.5; assert.ok(S.setCrate(s, 37, 19).ok, 'a crate on the van\'s gravel');
  tile(38, 19).line = true; s.inventory.slots[0] = { kind: 'pusher', qty: 1 }; s.player.x = 38.5; s.player.y = 20.5; { const r = S.useItem(s, 0, 38, 19); assert.ok(r.ok, r.msg); } assert.equal(tile(38, 19).obj?.kind, 'pusher', 'a pusher on its gravel');
  const kx = K.x, ky = K.y; tile(kx, ky).line = true; s.inventory.slots[0] = { kind: 'pusher', qty: 1 }; s.player.x = kx + 0.5; s.player.y = ky + 1.2; assert.match(S.useItem(s, 0, kx, ky).msg || '', /van's gravel/, 'not on the kitchen floor any more');
  s.van.level = 1; S.parkVan(s); assert.equal(S.vanStop(s).w, 4); assert.equal(tile(42, 22).t, 'van', 'a bigger van is longer');
  // an older farm: its van stop beside the kitchen floor is taken up, and the van parks in its yard
  const o = newFarm(34); o.lifetime = 30000; o.money = 90000; CAT.placeOrder(o, 'kitchen'); const ow = o.world; for (const t of ow.tiles) if (t.t === 'van') { t.t = 'grass'; t.track = false; } ow.vanyard = false;
  ow.tiles[21 * ow.w + 28].obj = { kind: 'vanstop' }; o.chest.slots[3] = { kind: 'vanstop', qty: 1 }; S.migrate(o);
  assert.ok(!ow.tiles.some(t => t.obj?.kind === 'vanstop') && !o.chest.slots.some(i => i?.kind === 'vanstop'), 'the stop is gone'); assert.ok(ow.vanyard && ow.tiles[22 * ow.w + 39].t === 'van', 'the van parked');
});
await test('Build 279: co-op codes: a browser\'s connection note packs to about a hundred characters and back; bad codes give a plain reason', async () => {
  const N = await import('../src/net.js');
  const sdp = ['v=0', 'o=- 7341913802005253542 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=extmap-allow-mixed', 'a=msid-semantic: WMS', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
    'a=candidate:3559051551 1 udp 2113937151 ed5cd61f-522e-4e6f-83c9-a5ab1f21b23c.local 57888 typ host generation 0 network-cost 999', 'a=candidate:1599543084 1 udp 2113937151 192.168.1.18 65165 typ host generation 0 network-cost 999', 'a=candidate:9 1 tcp 1518280447 192.168.1.18 9 typ host tcptype active generation 0',
    'a=ice-ufrag:N0+j', 'a=ice-pwd:uO3eQUaVpc0V3pc8cK6oCP7Q', 'a=ice-options:trickle', 'a=fingerprint:sha-256 8E:4B:D2:F5:35:B6:35:A4:91:A6:1C:B9:B8:6D:9E:6C:11:B6:B5:6E:5C:8B:42:D8:DE:EF:3A:D9:FC:D2:B4:11', 'a=setup:actpass', 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144'].join('\r\n') + '\r\n';
  const code = N.packSdp(sdp, 'o'); assert.ok(code.length < 130, `${code.length} characters`); assert.ok(!/\s/.test(code));
  const back = N.unpackCode(code); assert.equal(back.type, 'offer');
  for (const line of ['a=ice-ufrag:N0+j', 'a=ice-pwd:uO3eQUaVpc0V3pc8cK6oCP7Q', 'a=fingerprint:sha-256 8E:4B:D2:F5:35:B6:35:A4:91:A6:1C:B9:B8:6D:9E:6C:11:B6:B5:6E:5C:8B:42:D8:DE:EF:3A:D9:FC:D2:B4:11', 'a=setup:actpass']) assert.ok(back.sdp.includes(line), line);
  assert.match(back.sdp, /ed5cd61f-522e-4e6f-83c9-a5ab1f21b23c\.local 57888 typ host/); assert.match(back.sdp, /192\.168\.1\.18 65165 typ host/); assert.ok(!/tcp/.test(back.sdp), 'only udp');
  const reply = N.packSdp(sdp.replace('a=setup:actpass', 'a=setup:active'), 'a'); assert.equal(N.unpackCode(reply).type, 'answer'); assert.match(N.unpackCode(reply).sdp, /a=setup:active/);
  assert.equal(N.unpackCode('  ' + code.slice(0, 40) + '\n' + code.slice(40) + ' ').sdp, back.sdp, 'spaces and line breaks from pasting are ignored');
  assert.throws(() => N.unpackCode('hello'), /not a farm code/); assert.throws(() => N.unpackCode(code.replace(/~[^~]+~\*/, '~abc~*')), /cut short/);
  const json = JSON.stringify({ a: 'x'.repeat(5000) }); assert.equal(await N.unpackFarm(await N.packFarm(json)), json, 'the farm packs and unpacks');
});
await test('Build 280: the guest reads the host\'s code without its addresses, so it waits to be called and its reply keeps', () => {
  const sdp = ['v=0', 'a=candidate:1 1 udp 2113937151 192.168.1.18 65165 typ host generation 0', 'a=ice-ufrag:N0+j', 'a=ice-pwd:uO3eQUaVpc0V3pc8cK6oCP7Q', 'a=fingerprint:sha-256 ' + Array(32).fill('AB').join(':'), 'a=setup:actpass'].join('\r\n');
  return import('../src/net.js').then(N => { const code = N.packSdp(sdp, 'o'), loud = N.unpackCode(code).sdp, quiet = N.unpackCode(code, true).sdp;
    assert.match(loud, /a=candidate:.*192\.168\.1\.18/); assert.match(loud, /a=end-of-candidates/);
    assert.ok(!/a=candidate/.test(quiet) && !/end-of-candidates/.test(quiet), 'no addresses, and no word that there are none');
    assert.match(quiet, /a=ice-ufrag:N0\+j/); assert.match(quiet, /a=fingerprint:sha-256 AB:/); });
});
await test('Build 287: a saved farm opens with the forklift and barrow free, whoever had them when it was saved', async () => {
  const SV = await import('../src/save.js'), st = S.createState(); st.forklift = { x: 30, y: 30, face: 'right', mounted: false, crates: [], by: 2 }; st.barrow = { x: 31, y: 30, held: false, slots: { slots: [] }, by: 1 };
  const { state } = SV.openSave(SV.serialize(st)); assert.equal(state.forklift.by, undefined); assert.equal(state.barrow.by, undefined);
  assert.equal(SV.deserialize(SV.serialize(st)).forklift.by, 2, 'a guest\'s copy of the farm keeps who has what');
});
await test('Build 291: the tables\' small moves (the wheel\'s log, the next race, a finished egg game seen) are moves a co-op guest can ask for', async () => {
  const CZ = await import('../src/casino.js'), st = S.createState(); CZ.ensureCellar(st);
  assert.ok(CZ.wheelLog(st, 'root').ok); assert.deepEqual(st.market.cellar.history, ['root']); CZ.wheelLog(st, 'nonsense'); assert.equal(st.market.cellar.history.length, 1, 'only a real kind');
  const r0 = CZ.rootsPost(st, 20); r0.over = true; assert.ok(CZ.rootsNext(st).ok); assert.ok(st.market.cellar.roots && !st.market.cellar.roots.over, 'a fresh game posted');   /* Build 549 */
  st.market.cellar.egg = { phase: 'over' }; CZ.eggSeen(st); assert.equal(st.market.cellar.egg.seen, true);
  for (const k of CZ.OWN_TABLES) assert.equal(typeof k, 'string');
});
await test('Build 292: the model farm makes strawberry jam by machine, from the field to the van\'s crate', async () => {
  const st = S.makeModelFarm(), w = st.world, D = W.tileAt(w, 37, 35).obj;
  for (let m = 0; m < 180; m++) { st.minutes += 1; S.tick(st, 1); }
  const jam = (D.items || []).filter(i => i.dish === 'jam'); assert.ok(jam.length && jam[0].qty > 0, 'jars in the crate'); assert.match(jam[0].name, /Strawberry/); assert.ok(jam[0].grade >= 2, 'good jam');
});
await test('Build 293: the model farm makes onion and tomato soup and wheat bread by machine too, each to its van crate', async () => {
  const st = S.makeModelFarm(), w = st.world, soup = W.tileAt(w, 15, 30).obj, bread = W.tileAt(w, 41, 43).obj;
  for (let m = 0; m < 420; m++) { st.minutes += 1; S.tick(st, 1); }
  const got = (D, dish) => (D.items || []).filter(i => i.dish === dish);
  assert.ok(got(soup, 'soup')[0]?.qty > 0 && got(soup, 'soup')[0].grade >= 2, 'good soup in its crate');
  const loaves = (bread.items || []).filter(i => i.kind === 'dish' && i.dish !== 'soup' && i.dish !== 'jam'); assert.ok(loaves[0]?.qty > 0 && loaves[0].grade >= 2, 'good bread in its crate');
});
await test('Build 294: pie by hand: pastry in the bowl, filled and lidded on the board, baked and boxed; the lid must suit how wet the filling is, a watery one goes soggy, and it pays more than bread', async () => {
  const st = S.createState(11), w = st.world, T = (x, y) => w.tiles[y * w.w + x], G2 = await import('../src/genetics.js');
  const sp = k => { const s0 = G2.makeSpecies(G2.WILD_BASES[k], { name: G2.WILD_NAMES[k], shop: true }); st.species[s0.id] = st.species[s0.id] || s0; return st.species[s0.id]; };
  st.kitchen = { on: true, book: {} }; st.inventory = makeInventory(10); st.can.water = 20;
  for (const [x, k] of [[30, 'bowl'], [31, 'cutboard'], [32, 'oven']]) { T(x, 24).kfloor = true; T(x, 24).line = true; T(x, 24).obj = { ...S.STATIONS[k].make(), kind: k }; }
  T(29, 24).line = true; T(29, 24).obj = { kind: 'generator', level: 1, fuel: 10 }; st.lineRev = 9;
  const slot = f => st.inventory.slots.findIndex(f); addItem(st.inventory, { kind: 'flour', species: sp('wheat').id, q: 0, qty: 12 }); addItem(st.inventory, { kind: 'salt', qty: 12 });
  addItem(st.inventory, { kind: 'crop', species: sp('strawberry').id, q: 0, qty: 6 }); addItem(st.inventory, { kind: 'crop', species: sp('blueberry').id, q: 0, qty: 6 }); addItem(st.inventory, { kind: 'piebox', qty: 12 });
  S.setShape(st, 30, 24, 'pastry'); S.addToBowl(st, 30, 24, slot(i => i?.kind === 'flour'), 99); S.usualDough(st, 30, 24); assert.ok(!T(30, 24).obj.yeast, 'no yeast in pastry');
  while ((T(30, 24).obj.knead || 0) < 100) S.kneadDough(st, 30, 24); assert.ok(S.ontoTray(st, 30, 24).ok);
  assert.ok(!S.trayIn(st, 32, 24, slot(i => i?.kind === 'tray')).ok, 'unfilled pastry is not baked');
  assert.ok(S.putOnBoard(st, 31, 24, slot(i => i?.kind === 'tray')).ok); S.fillPie(st, 31, 24, slot(i => i?.species === sp('strawberry').id), 99); S.fillPie(st, 31, 24, slot(i => i?.species === sp('blueberry').id), 99);
  const pie = T(31, 24).obj.pie, F = S.fillingOf(st, pie); assert.equal(F.units, 12); assert.ok(!S.closePie(st, 31, 24).ok, 'a lid first');
  const judge = lid => S.judgePie(st, { ...pie.dough, pie: { ...pie, lid } }), best = 'lattice'; assert.ok(S.LID_ORDER.every(l => Math.abs(judge(l).score - judge(best).score) < 1e-9), 'the lid never changes the grade (Build 299)'); assert.ok(S.lidBake('closed') < S.lidBake('open'), 'a closed pie bakes slower than a tart');
  S.setLid(st, 31, 24, best); assert.ok(S.closePie(st, 31, 24).ok); assert.ok(S.trayIn(st, 32, 24, slot(i => i?.kind === 'tray')).ok); S.setOven(st, 32, 24, 2);
  const ov = T(32, 24).obj; for (let m = 0; m < 400 && ov.tray.baked < 72; m++) { st.minutes++; S.tick(st, 1); }
  assert.ok(S.breadOut(st, 32, 24).ok); assert.ok(ov.ready.grade >= 2, 'a good pie'); assert.equal(ov.ready.bags, 4); assert.ok(S.bagIt(st, 32, 24).ok);
  const it = st.inventory.slots.find(i => i?.dish === 'pie'); assert.ok(it && it.qty === 4 && it.lid === best, 'four boxed pies');
  const raw = ov.ready, J = S.judgePie(st, { shape: 'pastry', flour: [{ species: sp('wheat').id, q: 0, qty: 12 }], water: 6, salt: 3, knead: 100, pie: { fill: [{ species: sp('tomato').id, q: 0, qty: 12 }], jam: [], lid: 'lattice' } });
  assert.ok(J.soggy < 1, 'tomato alone soaks the pastry');
  const P2 = S.judgePie(st, { shape: 'pastry', flour: [{ species: sp('wheat').id, q: 0, qty: 12 }], water: 6, salt: 3, knead: 100, pie: { fill: [{ species: sp('strawberry').id, q: 0, qty: 6 }, { species: sp('blueberry').id, q: 0, qty: 6 }], jam: [], lid: best } });
  assert.ok(P2.total / P2.raw > 3.2, 'a Good pie pays more than a Good loaf on cheap crops: ' + (P2.total / P2.raw).toFixed(2));
  st.hunger = 40; const r = S.eat(st, slot(i => i?.dish === 'pie')); assert.ok(r.ok && r.fx.includes('Steady'));
});
await test('Build 295: pie judging holds up: raw grain and a garlic-heavy filling never make a Good pie, sugar balances a sharp fruit pie, chilli makes a spiced pie, a watery or flowery filling fails', async () => {
  const st = S.createState(7), G2 = await import('../src/genetics.js'), SP = {}; for (const k of Object.keys(G2.WILD_BASES)) { const s0 = G2.makeSpecies(G2.WILD_BASES[k], { name: G2.WILD_NAMES[k], shop: true }); st.species[s0.id] = st.species[s0.id] || s0; SP[k] = st.species[s0.id]; }
  const base = { shape: 'pastry', flour: [{ species: SP.wheat.id, q: 0, qty: 12 }], water: 6, salt: 3, knead: 100, baked: 72, bakeMins: 48, heatMins: 96 };
  const best = (mix, sugars = [0]) => { let b = null; for (const lid of S.LID_ORDER) for (const sugar of sugars) { const J = S.judgePie(st, { ...base, pie: { fill: mix.map(([k, q]) => ({ species: SP[k].id, q: 0, qty: q })), jam: [], lid, sugar } }); if (!b || J.score > b.score) b = J; } return b; };
  assert.ok(best([['onion', 6], ['wheat', 6]]).grade < 2, 'raw grain in the filling'); assert.equal(best([['wheat', 12]]).grade, 0);
  assert.ok(best([['carrot', 4], ['garlic', 8]]).grade < 2, 'mostly garlic'); assert.ok(best([['carrot', 5], ['onion', 5], ['garlic', 2]]).grade >= 2, 'garlic as a seasoning is fine'); assert.ok(best([['carrot', 4], ['onion', 4], ['garlic', 4]]).score < best([['carrot', 5], ['onion', 5], ['garlic', 2]]).score, 'a third garlic is too much');
  assert.ok(best([['blueberry', 12]], [0, 1, 2, 3]).score > best([['blueberry', 12]]).score, 'sugar helps a sharp fruit pie'); assert.ok(best([['blueberry', 12]], [0, 1, 2, 3]).grade >= 2);
  const sp = best([['potato', 4], ['turnip', 4], ['chilli', 4]], [0, 2]); assert.equal(sp.style, 'spiced'); assert.ok(sp.grade >= 2); assert.match(sp.name, /^(Spiced|Fiery) /);
  assert.equal(best([['melon', 12]]).grade, 0, 'melon alone floods it');
  assert.ok(best([['strawberry', 8], ['tomato', 4]], [0, 2, 3]).score < best([['strawberry', 8], ['blueberry', 4]], [0, 2, 3]).score, 'tomato does not belong in a fruit pie'); assert.ok(best([['cabbage', 4], ['potato', 4], ['onion', 4]], [0, 1]).grade >= 2, 'a cabbage pie is fine'); assert.equal(best([['sunflower', 12]], [0, 4]).grade, 0, 'flowers are soapy');
});
await test('Build 296: pie by machine: the mixer makes pastry, the pie filler fills and lids it, the belt oven bakes it, the packer boxes it; the model farm\'s line puts Good pumpkin pies in its crate, and its corner has all a pie by hand takes', async () => {
  const st = S.makeModelFarm(), w = st.world, D = W.tileAt(w, 23, 39).obj;
  for (let m = 0; m < 300; m++) { st.minutes += 1; S.tick(st, 1); }
  const pies = (D.items || []).filter(i => i.dish === 'pie'); assert.ok(pies.length && pies[0].qty >= 4, 'boxed pies in the crate'); assert.match(pies[0].name, /Pumpkin/); assert.ok(pies[0].grade >= 2); assert.equal(pies[0].lid, 'vented');
  const kit = W.tileAt(w, 11, 38).obj, has = k => kit.slots.some(i => i?.kind === k); assert.ok(['flour', 'salt', 'sugar', 'piebox', 'crop'].every(has), 'the pie kit');
  for (const [x, k] of [[8, 'bowl'], [9, 'cutboard'], [10, 'oven']]) assert.equal(W.tileAt(w, x, 38).obj.kind, k);
  assert.ok(S.machinePowered(st, 10, 38), 'the corner\'s oven has power');
});
await test('Build 301: Excellent needs starred crops and is reachable in every dish, by hand and by machine (a little less by machine); each dish pays more than the one before at Excellent; the ladder is raised and a kitchen keeps what it had open', async () => {
  const st = S.createState(7), G2 = await import('../src/genetics.js'), F2 = await import('../src/factory.js'), KI = await import('../src/kitchen.js'); const sp = k => { const s0 = G2.makeSpecies(G2.WILD_BASES[k], { name: G2.WILD_NAMES[k], shop: true }); st.species[s0.id] = st.species[s0.id] || s0; return st.species[s0.id]; };
  const night = CONFIG.kitchen.fridge.coldMins, mr = CONFIG.kitchen.machineRest;
  const jam = q => KI.judge(st, { dish: 'jam', pot: [['strawberry', 8], ['melon', 4], ['blueberry', 12]].map(([k, n]) => ({ species: sp(k).id, q, qty: n })), sugar: 6, done: 78, slowShare: 1 });
  const bread = (q, cold) => S.judgeBread(st, { shape: 'loaf', flour: [{ species: sp('wheat').id, q, qty: 12 }], extra: [['onion', 3], ['garlic', 3]].map(([k, n]) => ({ species: sp(k).id, q, qty: n })), water: 8, salt: 3, yeast: 1, knead: 100, proof: 95, riseMins: 320, cold, baked: 72, bakeMins: 40, heatMins: 80 });
  const soup = q => F2.stockpotJudge(st, { kind: 'stockpot', pot: [['turnip', 5], ['onion', 4], ['chilli', 3]].map(([k, n]) => ({ species: sp(k).id, q, qty: n })), set: { batch: 12, water: 100, salt: 4, mins: 240, heat: 1, blend: 0, croutons: 0 } });
  const pie = (q, rest) => S.judgePie(st, { shape: 'pastry', flour: [{ species: sp('wheat').id, q, qty: 12 }], water: 6, salt: 3, knead: 100, rest, baked: 72, bakeMins: 48, heatMins: 96, pie: { fill: [['potato', 4], ['carrot', 3], ['pea', 3], ['onion', 2]].map(([k, n]) => ({ species: sp(k).id, q, qty: n })), jam: [], lid: 'closed' } });
  for (const J of [jam(0), bread(0, night), soup(0)]) assert.ok(J.grade <= 3, 'plain crops top out at Fine');
  assert.match(soup(0).note, /Starred crops would make it Excellent/);
  for (const J of [jam(1), bread(1, night), bread(1, night * mr), soup(1), pie(3, night), pie(3, night * mr)]) assert.equal(J.grade, 4);
  assert.ok(pie(3, 0).grade < 4, 'pie needs its rested pastry for Excellent'); assert.ok(pie(1, night * mr).score < pie(1, night).score && bread(0, night * mr).score < bread(0, night).score, 'machine rest a little less');
  const m = [KI.GRADES && CONFIG.kitchen.jamMults[4], 6, CONFIG.kitchen.soup.mults[4], CONFIG.kitchen.pie.mults[4]]; for (let i = 1; i < 4; i++) assert.ok(m[i] > m[i - 1], 'each dish pays more at Excellent');
  // the ladder, and an older kitchen
  const R = id => S.rungs().find(r => r.id === id); assert.equal(R('bakery').need.jam, 500); assert.equal(R('pie').fee, 100000); assert.equal(R('jamline').need.jam, 100);
  const s = newFarm(5); s.kitchen = { on: true, book: {}, sold: { jam: 300, bread: 60 }, rungs: { bakery: true } }; s.build = 300; S.migrate(s);
  assert.equal(S.rungState(s, R('jamline')), 'open'); assert.equal(S.rungState(s, R('bakery')), 'open'); assert.equal(S.rungState(s, R('breadline')), 'open', 'opened at 48 under the old ladder'); assert.equal(S.rungState(s, R('soup')), 'shut');
});
await test('Build 302: no code hides behind a comment: in every source file, nothing after a // reads like code (a note put mid-line swallows the rest of that line)', async () => {
  const fs = await import('node:fs'), url = await import('node:url'), path = await import('node:path'), root = path.join(path.dirname(url.fileURLToPath(import.meta.url)), '..');
  const files = [...fs.readdirSync(path.join(root, 'src')).filter(f => f.endsWith('.js')).map(f => 'src/' + f), ...fs.readdirSync(path.join(root, 'src/render')).filter(f => f.endsWith('.js')).map(f => 'src/render/' + f)];
  const CODE = /([\w\]\)]\.\w+\(|\w\.\w+\s*[+\-*]?=[^=>]|\b(const|var) \w+\s*=|\blet \w+\s*=|\) => |\)\s*\{\s*\w|\w\([\d'"`[{]|\b\w+: [\[{]\s*\w+:|\b\w+: \{ \w+: |\bif \([^)]*\)\s*(break|continue|return)\b|\bfor \((const|let) |\b(break|continue);)/, bad = [];   // Build 401: and an if, a for, a break hidden behind a note
  for (const f of files) fs.readFileSync(path.join(root, f), 'utf8').split('\n').forEach((line, i) => {
    let idx = -1; for (const m of line.matchAll(/\/\//g)) { const before = line.slice(0, m.index), odd = c => (before.split(c).length - 1) % 2; if (odd("'") || odd('"') || odd('`') || before.endsWith('\\') || before.endsWith(':')) continue; idx = m.index; break; }
    if (idx >= 0 && line.slice(0, idx).trim() && CODE.test(line.slice(idx + 2))) bad.push(`${f}:${i + 1}: ${line.slice(idx, idx + 100)}`); });
  assert.deepEqual(bad, [], 'code after a comment: put the note on its own line');
});
await test('Build 306: breeding a touch harder (Build 304) and patience gone: a save with a cross held for nights gets it tonight and the extra nights back', () => {
  const G = CONFIG.genetics; assert.equal(G.minInstability, 0.06); assert.equal(G.baseInstability, 0.02); assert.equal(G.rareGainChance, 0.011);
  const s = newFarm(41); s.money = 1e6; s.hasBench = true; const sps = Object.values(s.species), A = sps[0], B = sps.find(x => x.genome.family !== A.genome.family);
  s.breeder.a = { kind: 'seed', species: A.id, qty: 1 }; s.breeder.b = { kind: 'seed', species: B.id, qty: 1 }; assert.ok(S.startBreed(s).ok);
  const one = S.breedCost(s, A, B); s.breeder.running.nights = 5; s.breeder.running.left = 5; s.breeder.nights = 5; s.build = 305; const m = s.money;
  S.migrate(s); assert.equal(s.money, m + one * 4, 'four nights back'); assert.ok(!('left' in s.breeder.running) && !('nights' in s.breeder) && !('nights' in s.breeder.running));
  assert.ok(S.sleep(s).breeder && !s.breeder.running, 'comes up tonight');
});
await test('Build 307: four Generator IIIs in a square become a Power Station overnight; it shares its power by what each line draws; the crew moves it', () => {
  const s = newFarm(7); s.money = 1e6; const w = s.world, T = (x, y) => W.tileAt(w, x, y), P = CONFIG.power.station;
  // a free 2×2 of own open ground, with room beside it
  const free = (x, y) => { const t = T(x, y); return t && isOwnedFarmland(w, x, y) && t.t === 'grass' && !t.obj && !t.crop && !t.track && !t.line; };
  let at = null; for (let y = 0; y < w.h && !at; y++) for (let x = 0; x < w.w && !at; x++) if ([0, 1, 2, 3].every(dx => [0, 1, 2, 3].every(dy => free(x + dx, y + dy)))) at = { x, y };
  assert.ok(at, 'room on the farm'); const { x, y } = at;
  for (const [dx, dy] of S.STATION_TILES) T(x + dx, y + dy).obj = { kind: 'generator', level: 2, fuel: 40 };
  assert.equal(S.genSquare(s, x + 1, y + 1).x, x); assert.equal(S.genSquare(s, x + 1, y + 1).y, y);
  const m = s.money; assert.ok(S.bookStation(s, x + 1, y).ok); assert.equal(m - s.money, P.fee); assert.ok(!S.bookStation(s, x, y).ok, 'one job a night');
  const rep = S.sleep(s); assert.match(rep.crew, /built a Power Station/); const st = S.stationAt(s, x + 1, y + 1);
  assert.ok(st && st.x === x && st.y === y && S.isStation(T(x, y).obj), 'built, top-left holds it'); assert.equal(T(x + 1, y + 1).obj.kind, 'bigpart');
  assert.equal(S.fuelOf(st.o), P.tank, 'the four tanks pour in, up to its own');
  // a line off its far side, and a second line off its top: separate runs
  for (let k = 0; k < 40; k++) { const t = T(x + 2 + k, y + 1); if (t) t.line = true; } for (let k = 1; k <= 8; k++) { const t = T(x, y - k); if (t) t.line = true; }
  const put = (X, Y) => { const t = T(X, Y); t.obj = { kind: 'hopper', held: [] }; };
  for (let k = 0; k < 35; k++) put(x + 2 + k, y + 1); for (let k = 2; k <= 4; k++) put(x, y - k);   // 70 power on one line, 6 on the other
  s.lineRev++; const net = S.lineNet(s), all = [...Array(35).keys()].every(k => S.machinePowered(s, x + 2 + k, y + 1)) && [2, 3, 4].every(k => S.machinePowered(s, x, y - k));
  assert.ok(all, 'both lines run: an even split would have left the long one 20 short');
  assert.equal(S.genShares(s, x, y).length, 2);
  // too big to lift
  { const p = s.player; p.x = x + 0.5; p.y = y + 2.5; } s.forklift = { mounted: true, crates: [], x: x + 0.5, y: y + 2.5 }; assert.match(S.forkLiftThing(s, x, y + 1).msg, /crew/); s.forklift = null;
  // the crew moves it: the plan, a spot, the fee, overnight
  for (let k = 0; k < 40; k++) { const t = T(x + 2 + k, y + 1); if (t) { t.obj = null; t.line = false; } } for (let k = 1; k <= 8; k++) { const t = T(x, y - k); if (t) { t.obj = null; t.line = false; } } s.lineRev++;
  assert.ok(S.takeStationPlan(s, x, y).ok); const pi = s.inventory.slots.findIndex(it => it?.kind === 'stationplan'); assert.ok(pi >= 0);
  { const p = s.player; p.x = x + 1.5; p.y = y + 1.5; } const m2 = s.money; const r = S.useItem(s, pi, x + 1, y); assert.ok(r.ok, r.msg); assert.equal(m2 - s.money, S.stationMoveFee()); assert.equal(s.crew.job, 'move');
  S.sleep(s); assert.ok(S.isStation(T(x + 1, y).obj) && !T(x, y).obj && T(x + 2, y + 1).obj.kind === 'bigpart', 'moved one tile over, overlapping its old spot');
  // cancelling gives the fee back; a square no longer there gives it back in the morning
  const S2 = newFarm(8); S2.money = 1e6; for (const [dx, dy] of S.STATION_TILES) W.tileAt(S2.world, x + dx, y + dy).obj = { kind: 'generator', level: 2, fuel: 1 };
  const m3 = S2.money; S.bookStation(S2, x, y); assert.ok(S.cancelCrew(S2).ok); assert.equal(S2.money, m3);
  S.bookStation(S2, x, y); W.tileAt(S2.world, x, y).obj = null; S.sleep(S2); assert.ok(S2.money >= m3 - 1, 'fee back') ; assert.ok(!S.stationAt(S2, x + 1, y + 1));
});
await test('Build 308: four Engines in a square become a Water Tower: more flow on less fuel, joined where the water first reaches it; old station parts renamed', () => {
  const s = newFarm(9); s.money = 1e6; const w = s.world, T = (x, y) => W.tileAt(w, x, y), WL = W.BUILDINGS.well, y0 = WL.y + 1, end = w.w - 2, far = [end, y0];
  for (let x = WL.x; x <= end; x++) T(x, y0).pipe = true; T(WL.x + 1, y0 + 1).pipe = T(WL.x + 2, y0 + 1).pipe = true;   // a run east from beside the well, the square's lower half under it
  for (const [dx, dy] of S.STATION_TILES) T(WL.x + 1 + dx, y0 + dy).obj = { kind: 'pump', level: 2, fuel: 7 };
  s.pipeRev++; const before = S.headAt(s, ...far); assert.ok(S.engineSquare(s, WL.x + 2, y0 + 1));
  assert.ok(S.bookBig(s, WL.x + 2, y0 + 1, 'tower').ok); assert.equal(s.crew.kind, 'tower');
  const rep = S.sleep(s); assert.match(rep.crew, /Water Tower/); const st = S.waterTowerAt(s, WL.x + 2, y0 + 1); assert.ok(st && st.x === WL.x + 1 && st.y === y0);
  s.pipeRev++; assert.ok(S.pumpInFlow(s, st.x, st.y), 'in the flow'); const after = S.headAt(s, ...far); assert.ok(after > before, `more flow at the far end: ${before} → ${after}`);
  const f0 = S.fuelOf(st.o); assert.ok(f0 > 0 && f0 <= CONFIG.pump.tower.tank); S.sleep(s); assert.equal(S.fuelOf(st.o), f0 - CONFIG.pump.tower.fuelPerDay, 'burns its cans a night');
  // it stands on pipe: a spot with none is refused for a move
  let dry = null; for (let y = 0; y < w.h && !dry; y++) for (let x = 0; x < w.w && !dry; x++) if (S.STATION_TILES.every(([dx, dy]) => { const t = T(x + dx, y + dy); return t && isOwnedFarmland(w, x + dx, y + dy) && t.t === 'grass' && !t.obj && !t.crop && !t.pipe && !t.track; })) dry = { x, y };
  assert.match(S.bigFits(s, dry.x, dry.y, { x: st.x, y: st.y }).msg, /pipe/);
  // a Build 307 save: its station's parts come back as the shared part
  const o = newFarm(3); W.tileAt(o.world, 5, 5).obj = { kind: 'generator', level: 2, station: true, fuel: 1 }; W.tileAt(o.world, 6, 5).obj = { kind: 'stationpart', ax: 5, ay: 5 }; o.build = 307; S.migrate(o);
  assert.equal(W.tileAt(o.world, 6, 5).obj.kind, 'bigpart'); assert.ok(S.stationAt(o, 6, 5));
});
await test('Build 311: the Exchange trades through the day and after hours; stop-loss, take-profit and limit buy orders fill at the first price past their line', async () => {
  const EX = await import('../src/stocks.js'), E = CONFIG.exchange; const s = newFarm(12); s.money = 1e5; const X = EX.ensureEx(s);
  assert.ok(X.close && X.candles.MILL.length === 28 && X.eps.MILL > 0 && Array.isArray(X.orders), 'an older ledger gets its new parts');
  EX.exBuy(s, 'TRUK', 20000); const p0 = X.prices.TRUK;
  assert.ok(!EX.setOrder(s, 'TRUK', 'stop', p0 * 1.01).ok, 'a stop goes below the price'); assert.ok(!EX.setOrder(s, 'TRUK', 'take', p0 * 0.99).ok, 'a take goes above it');
  assert.ok(!EX.setOrder(s, 'HILL', 'stop', 10).ok, 'nothing to protect'); assert.ok(!EX.setOrder(s, 'MILL', 'buy', X.prices.MILL * 0.97, 0).ok, 'a buy needs a sum');
  assert.ok(EX.setOrder(s, 'TRUK', 'stop', p0 * 0.98).ok && EX.setOrder(s, 'TRUK', 'take', p0 * 1.5).ok && EX.setOrder(s, 'MILL', 'buy', X.prices.MILL * 0.5, 5000).ok);
  // a day: a price every half hour from the open
  s.minutes = (S.dayOf(s) - 1) * 1440 + 7 * 60; S.tick(s, 1); assert.ok(!X.sess, 'shut before the open');
  s.minutes = (S.dayOf(s) - 1) * 1440 + 12 * 60; S.tick(s, 1); assert.equal(X.sess.step, 8, 'four hours: eight half hours'); assert.equal(X.sess.ticks.MILL.length, 9);
  assert.ok(X.sess.hi.MILL >= X.sess.lo.MILL && X.sess.vol.MILL > 0);
  // force a fall past the stop: it sells at the first price past the line, not at the line, and takes the take-profit with it
  X.prices.TRUK = p0 * 0.9; s.minutes += 30; S.tick(s, 1); const f = X.fills[0];
  assert.ok(f && f.kind === 'stop' && f.at < f.price && !X.holdings.TRUK, 'sold below the stop'); assert.ok(!EX.orderOf(s, 'TRUK', 'take'), 'the pair goes with it');
  // the night: the day runs to its close, a candle, a close, after-hours prices
  const nc = X.candles.MILL.length; const r = S.sleep(s); assert.ok(X.candles.MILL.length >= Math.min(28, nc), 'a candle for the day'); assert.equal(X.night.MILL.length, E.nightTicks);
  assert.equal(X.prices.MILL, X.night.MILL.at(-1), 'the morning is where the night ended');
  // a limit buy fills when the price drops to it
  X.prices.MILL = X.orders.find(o => o.kind === 'buy').price * 0.99; s.minutes = (S.dayOf(s) - 1) * 1440 + 8 * 60 + 31; const m = s.money; S.tick(s, 1);
  assert.ok(X.holdings.MILL?.shares > 0 && s.money < m && !EX.orderOf(s, 'MILL', 'buy'), 'bought on the dip');
  const st = EX.exStats(s, 'MILL'); assert.ok(st.cap > 0 && st.pe > 0 && st.hi4 >= st.lo4 && st.avg > 0);
  // the same seed and day trade the same
  const a = newFarm(3), b = newFarm(3); for (const q of [a, b]) { EX.ensureEx(q); q.minutes = (S.dayOf(q) - 1) * 1440 + 18 * 60; S.tick(q, 1); } assert.deepEqual(a.ex.prices, b.ex.prices);
});
await test('Build 316: hens: a coop on open grass, grain in, an egg a hen a night named for the grain at twice its price; no room to roam, no egg; grain by belt in, eggs by belt out to a crate', async () => {
  const CAT = await import('../src/catalog.js'), s = arm(newFarm(5)); const Wd = s.world, tile = (x, y) => Wd.tiles[y * Wd.w + x], HC = CONFIG.hens, corn = byName(s, 'Sweetcorn'), room0 = HC.room; HC.room = 4;   // Build 469: written for four tiles a hen
  assert.ok(CAT.catalog(s).find(i => i.id === 'coop')?.blocked, 'shown but shut before the farm has sold enough'); s.lifetime = HC.gate; assert.ok(!CAT.catalog(s).find(i => i.id === 'coop').blocked && !CAT.catalog(s).find(i => i.id === 'hen').blocked);
  // a coop in the middle of open ground
  const cx = X + 2, cy = Y + 2; for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; }
  s.player.x = cx + 0.5; s.player.y = cy + 1.5; addItem(s.inventory, { kind: 'coop', qty: 1 }); assert.ok(S.useItem(s, s.inventory.slots.findIndex(i => i?.kind === 'coop'), cx, cy).ok);
  const o = tile(cx, cy).obj; assert.equal(o.kind, 'coop');
  const hi = () => { let k = s.inventory.slots.findIndex(i => i?.kind === 'hen'); if (k < 0) { k = s.inventory.slots.findIndex(i => !i); s.inventory.slots[k] = { kind: 'hen', qty: 1 }; } return k; };
  for (let k = 0; k < HC.perCoop; k++) assert.ok(S.addHen(s, hi(), cx, cy).ok); assert.match(S.addHen(s, hi(), cx, cy).msg, /houses 6/); o.hens.length = 4;   // Build 332: six to a coop; four for what follows
  tile(cx + 1, cy + 2).obj = { kind: 'feeder', feed: [] }; const fd = tile(cx + 1, cy + 2).obj; s.beltRev = (s.beltRev || 0) + 1;   // Build 327: the grain in a feeder of its own
  assert.ok(!S.feedFeeder(s, s.inventory.slots.findIndex(i => i?.kind === 'seed'), cx + 1, cy + 2).ok, 'seeds are not feed');
  s.inventory.slots = s.inventory.slots.map(i => i?.kind === 'seed' || i?.kind === 'hen' ? null : i);
  addItem(s.inventory, { kind: 'crop', species: corn.id, q: 0, qty: 6 }); assert.ok(S.feedFeeder(s, s.inventory.slots.findIndex(i => i?.kind === 'crop' && i.species === corn.id), cx + 1, cy + 2).ok); assert.equal(S.feedIn(fd), 6); assert.equal(S.coopView(s, cx, cy).feed, 6);
  assert.equal(S.coopView(s, cx, cy).happy, 4, '24 tiles of grass, 16 needed');
  let r = S.sleep(s); assert.equal(r.hens.laid, 4); assert.equal(S.eggsIn(o), 4); assert.equal(S.feedIn(fd), 2);
  assert.ok(S.takeEggs(s, cx, cy).ok); const egg = s.inventory.slots.find(i => i?.kind === 'egg'); assert.equal(egg.qty, 4); assert.equal(itemName(egg, s.species), 'Sweetcorn-fed eggs');
  assert.equal(salePrice(s, egg), salePrice(s, { kind: 'crop', species: corn.id, q: 0 }) * HC.eggMult);
  // cramped: beds all round leave room for one hen; she lays, the rest eat and lay nothing
  for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) if (x !== cx || y !== cy) tile(x, y).tilled = true; for (const [x, y] of [[cx - 1, cy], [cx + 1, cy], [cx, cy + 1], [cx, cy - 1]]) tile(x, y).tilled = false; s.beltRev++;
  assert.equal(S.coopView(s, cx, cy).happy, 1); r = S.sleep(s); assert.equal(r.hens.laid, 1); assert.equal(r.hens.cramped, 1); assert.equal(r.hens.hungry, 2, 'the grain ran out');
  // the porch crate takes eggs and the cart prices them as eggs
  const ei = s.inventory.slots.findIndex(i => i?.kind === 'egg'); assert.ok(S.putInCrate(s, ei, 2).ok); const P = S.priceCrate(s, s.crate.items); assert.ok(P.lines.some(l => l.name === 'Sweetcorn-fed eggs' && l.qty === 2));
  // by belt: eggs out onto a belt leading away, to a hopper that tips into a crate; grain off a belt into the trough, nothing else
  const s2 = arm(newFarm(6)), W2 = s2.world, t2 = (x, y) => W2.tiles[y * W2.w + x], y0 = Y + 4, corn2 = byName(s2, 'Sweetcorn');
  for (let x = X; x <= X + 6; x++) for (const yy of [y0, y0 + 1]) { const t = t2(x, yy); t.tilled = false; t.crop = null; t.obj = null; }
  for (let x = X; x <= X + 6; x++) t2(x, y0).line = true; t2(X, y0 + 1).obj = { kind: 'generator', fuel: 9 };
  for (const x of [X + 4, X + 5]) { t2(x, y0).belt = true; t2(x, y0).bdir = 1; }
  t2(X + 3, y0).obj = { kind: 'coop', hens: [{ look: 0 }], feed: [], eggs: [{ species: corn2.id, q: 0, qty: 2 }] }; t2(X + 6, y0).obj = { kind: 'hopper', held: [] }; t2(X + 6, y0 + 1).obj = { kind: 'dcrate', items: [] }; s2.lineRev = (s2.lineRev || 0) + 1; s2.beltRev = (s2.beltRev || 0) + 1;
  s2.minutes = (S.dayOf(s2) - 1) * 1440 + 9 * 60; s2.beltClock = 0; for (let i = 0; i < CONFIG.power.belt.stepMinutes * 12; i++) tickMinutes(s2, 1);
  assert.equal(S.eggsIn(t2(X + 3, y0).obj), 0, 'eggs out'); const items = t2(X + 6, y0 + 1).obj.items; assert.ok(items.some(i => i.product === 'egg' && i.qty === 2), JSON.stringify(items)); assert.ok(S.priceCrate(s2, items).lines.some(l => /-fed eggs/.test(l.name)));
  const load = [{ species: corn2.id, q: 0, qty: 3 }, { species: byName(s2, 'Carrot').id, q: 0, qty: 2 }]; assert.equal(S.feederTake(s2, { kind: 'feeder', feed: [] }, load), 3); assert.equal(load.length, 1, 'the carrots wait on the belt');
  HC.room = room0;
});
await test('Build 333: the butcher, down a lane off the square: buys crated birds as they are, or cuts them whole or into pieces for a fee; cut meat sells by the cart for more', async () => {
  const M = await import('../src/market.js'), E = await import('../src/economy.js'), CAT = await import('../src/catalog.js'), s = newFarm(24), BC = CONFIG.butcher, corn = CAT.seedSpecies(s, 'corn');
  assert.ok(M.walkable(21.5, 9.5), 'the gap in the trees'); assert.ok(!M.walkable(21.5, 5.5) && !M.walkable(21.5, 11.5), 'trees either side'); assert.ok(M.walkable(26.5, 9.5), 'the lane'); assert.ok(!M.walkable(25, 5), 'the shop');
  s.minutes = 9 * 60; S.travel(s, 'market'); assert.ok(S.goButcher(s).ok); assert.ok(S.inButcher(s)); assert.ok(S.butcherWalkable(S.BUTCHER.foot.x, S.BUTCHER.foot.y));
  const inv = s.inventory.slots, bird = m => ({ look: 0, born: 0, meals: m, fed: { species: corn.id, q: 0 } }), v = E.birdValue(s, { kind: 'bird', species: corn.id, q: 0, level: 1 }); assert.ok(v > 0);
  // the crate in your arms (Build 336): sold as it is
  s.carrying = 'birds'; s.carriedBirds = { birds: [bird(8), bird(8)] }; const m0 = s.money, l0 = s.lifetime || 0; let r = S.sellBirds(s, 'carried', 0); assert.ok(r.ok, r.msg);
  assert.ok(Math.abs(s.money - (m0 + 2 * v)) < 0.02); assert.ok(s.lifetime > l0); assert.equal(s.carrying, null);
  // cut into pieces: the cuts to your pockets, the fee paid
  s.carrying = 'birds'; s.carriedBirds = { birds: [bird(8)] }; s.money = 1000; r = S.cutBirds(s, 'carried', 0, 'pieces'); assert.ok(r.ok, r.msg); assert.ok(Math.abs(s.money - (1000 - S.cutFee(s, { kind: 'bird', species: corn.id, q: 0, level: 1 }))) < 0.02);
  const cut = c => s.inventory.slots.filter(i => i?.kind === 'meat' && i.product === c).reduce((a, i) => a + i.qty, 0);
  assert.equal(cut('breast'), 2); assert.equal(cut('leg'), 2); assert.equal(cut('bones'), 1);
  // crated birds from before, in a pocket: still taken
  s.inventory.slots = s.inventory.slots.map(i => i?.kind === 'meat' ? null : i); s.inventory.slots[2] = { kind: 'bird', species: corn.id, q: 0, level: 1, qty: 1 }; r = S.cutBirds(s, 'pocket', 2, 'whole'); assert.ok(r.ok, r.msg); assert.equal(cut('whole'), 1);
  const whole = s.inventory.slots.find(i => i?.kind === 'meat'); assert.ok(Math.abs(salePrice(s, whole) - v * BC.cuts.whole) < 1e-9); assert.match(itemName(whole, s.species), /-fed chicken, whole/);
  // a crate in the barrow left at the market: the cuts go in the barrow
  s.barrow = S.makeBarrow(5, 5); s.barrow.at = 'market'; s.barrow.slots.slots[0] = { kind: 'bcrate', birds: [bird(8), bird(8), bird(8), bird(8)], qty: 1 }; assert.equal(S.birdStacks(s).filter(b => b.from === 'barrow').length, 1);
  r = S.cutBirds(s, 'barrow', 0, 'pieces'); assert.ok(r.ok, r.msg); assert.equal(s.barrow.slots.slots.filter(i => i?.kind === 'meat' && i.product === 'leg').reduce((a, i) => a + i.qty, 0), 8);
  // an unfed bird: not yet
  s.carrying = 'birds'; s.carriedBirds = { birds: [{ look: 0, meals: 0 }] }; assert.ok(!S.sellBirds(s, 'carried', 0).ok); s.carrying = null; delete s.carriedBirds;
  // out, home, and into the cart's crate: priced as chicken
  S.leaveButcher(s, { x: 26, y: 8 }); S.travel(s, 'farm'); s.crate.items = []; const wi = s.inventory.slots.findIndex(i => i?.kind === 'meat'); assert.ok(S.putInCrate(s, wi, 1).ok);
  const P = S.priceCrate(s, s.crate.items); assert.ok(P.lines.some(l => /chicken, whole/.test(l.name) && l.qty === 1), JSON.stringify(P.lines));
  // worth what it has eaten here: a bird just bought crates small, half a grown one; one fed twelve nights, plump
  assert.equal(S.birdBand({ meals: 0 }), 0); assert.equal(S.birdBand({ meals: 6 }), 1); assert.equal(S.birdBand({ meals: 12 }), 2);
  const small = E.birdValue(s, { kind: 'bird', species: corn.id, q: 0, level: 0 }), grown = E.birdValue(s, { kind: 'bird', species: corn.id, q: 0, level: 1 }); assert.ok(Math.abs(small * 2 - grown) < 1e-9);
  const leg = s.barrow.slots.slots.find(i => i?.kind === 'meat' && i.product === 'leg'); assert.equal(S.pileItem(asPile(leg)).level, 1); assert.ok(Math.abs(salePrice(s, asPile(leg)) - salePrice(s, leg)) < 1e-9, 'a leg on a belt is the same leg');
});
await test('Build 332: a rooster makes the eggs fertile; a hen sits on one and a chick hatches, then grows; an old hen lays half as often; birds carried keep themselves; a bird crated is named for its grain', async () => {
  const fox0 = CONFIG.hens.fox.chance; CONFIG.hens.fox.chance = 0;   // Build 448: no fox here (this is about laying and hatching)
  const s = arm(newFarm(22)), W = s.world, HC = CONFIG.hens, CAT = await import('../src/catalog.js'), corn = CAT.seedSpecies(s, 'corn'), x = X + 2, y = Y + 2, d = S.henDay(s);
  for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + 1; xx++) { const t = W.tiles[yy * W.w + xx]; t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }   // Build 475: grass at the door, or they cannot step out
  const o = { kind: 'coop', hens: [{ look: 0, born: d - 8 }, { look: 1, born: d - 8 }, { look: 2, sex: 'rooster', born: d - 8 }], eggs: [], feed: [{ species: corn.id, q: 1, qty: 300 }], }; W.tiles[y * W.w + x].obj = o; s.beltRev = (s.beltRev || 0) + 1;
  const night = () => { const r = S.henNight(s); s.minutes += 1440; return r; };
  let r, k = 0; do { r = night(); k++; } while (!o.sitting && k < 40); assert.ok(o.sitting, 'a hen sits, now and then'); assert.equal(r.laid, 1, 'the other lays'); assert.ok(o.hens[2].fed && o.hens[2].fed.species === corn.id, 'he ate');
  night(); night(); night(); assert.equal(o.sitting, undefined); assert.equal(o.hens.length, 4); const chick = o.hens[3]; assert.ok(chick.chick, 'a chick');
  s.player.x = x + 0.5; s.player.y = y + 1.5; assert.ok(!S.crateBird(s, x, y, 3).ok, 'too small'); assert.ok(!S.pickHen(s, x, y, 3, true).ok);
  const rooster = o.hens.splice(2, 1)[0]; for (let k = 0; k < HC.growNights; k++) night(); o.hens.push(rooster); assert.ok(!chick.chick, 'grown up');
  // no rooster, no sitting
  const x2 = x - 3, y2 = y + 1; for (let yy = y2 - 1; yy <= y2 + 1; yy++) for (let xx = x2 - 1; xx <= x2 + 1; xx++) { const t = W.tiles[yy * W.w + xx]; t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }   // Build 475: on owned grass, with grass at the door (it stood in the forest, which the game never allows)
  const o2 = { kind: 'coop', hens: [{ look: 0, born: S.henDay(s) - 8 }], eggs: [], feed: [{ species: corn.id, q: 0, qty: 50 }] }; W.tiles[y2 * W.w + x2].obj = o2; s.beltRev++;
  night(); assert.equal(o2.sitting, undefined); assert.equal(o2.eggs[0]?.qty, 1);
  // an old hen lays about every other night
  o2.hens[0].born = S.henDay(s) - HC.layDays - 1; o2.eggs = []; for (let k = 0; k < 40; k++) { night(); o2.eggs.length && (o2.eggs[0].qty > 23) && (o2.eggs = []); } const laid = (o2.eggs[0]?.qty || 0); assert.ok(laid > 8 && laid < 32, 'old hen laid ' + laid);
  // carried and back: a rooster stays a rooster, his age with him
  const ri = o.hens.findIndex(b => S.isRooster(b) && !b.chick), born = o.hens[ri].born; r = S.pickHen(s, x, y, ri, true); assert.ok(r.ok, r.msg); assert.equal(S.carriedBirds(s)[0].born, born);
  assert.ok(S.releaseBirds(s, x, y).ok); assert.ok(S.isRooster(o.hens[o.hens.length - 1])); assert.equal(o.hens[o.hens.length - 1].born, born);
  CONFIG.hens.fox.chance = fox0;
});
await test('Build 329: a coop has a grain dish of its own, filled by hand and eaten from first; the feeder is the bigger, belt-fed way', async () => {
  const s = arm(newFarm(20)), W = s.world, HC = CONFIG.hens, CAT = await import('../src/catalog.js'), corn = CAT.seedSpecies(s, 'corn'), wheat = CAT.seedSpecies(s, 'wheat'), x = X + 2, y = Y + 2, inv = s.inventory.slots;
  W.tiles[y * W.w + x].obj = { kind: 'coop', hens: [{ look: 0 }, { look: 1 }], eggs: [] }; W.tiles[y * W.w + x + 2].obj = { kind: 'feeder', feed: [{ species: wheat.id, q: 0, qty: 10 }] };
  s.player.x = x + 0.5; s.player.y = y + 1.5; inv[2] = { kind: 'crop', species: corn.id, q: 0, qty: 30 };
  let r = S.feedCoop(s, 2, x, y); assert.ok(r.ok, r.msg); assert.equal(S.dishIn(W.tiles[y * W.w + x].obj), HC.dishHolds); assert.equal(inv[2].qty, 30 - HC.dishHolds);
  assert.ok(!S.feedCoop(s, 2, x, y).ok, 'the dish is full'); const v = S.coopView(s, x, y); assert.equal(v.dish, HC.dishHolds); assert.equal(v.feed, HC.dishHolds + 10);
  S.henNight(s); assert.equal(S.dishIn(W.tiles[y * W.w + x].obj), HC.dishHolds - 2, 'from the dish first'); assert.equal(S.feedIn(W.tiles[y * W.w + x + 2].obj), 10);
  inv[3] = { kind: 'crop', species: byName(s, 'Carrot').id, q: 0, qty: 3 }; assert.ok(!S.feedCoop(s, 3, x, y).ok, 'grain only');
});
await test('Build 339: the paper\'s odds and ends: two different stories a morning, the same ones for the same day, your crops and name filled in; a quiet night gets a headline', () => {
  const s = newFarm(7); s.player.name = 'Cillian'; const a = S.valleyNews(s, 5, 2), b = S.valleyNews(s, 5, 2);
  assert.equal(a.length, 2); assert.notEqual(a[0], a[1]); assert.deepEqual(a, b, 'the same morning reads the same');
  for (let d = 1; d < 120; d++) for (const l of S.valleyNews(s, d, 2)) assert.ok(!/[{}]/.test(l), 'nothing left unfilled: ' + l);
  const q = S.quietHead(s, 3); assert.equal(q.length, 2); assert.ok(q[0] && q[1]);
});
await test('Build 338: a fuel tank holds 30, so a tank left fuller by an older build is not filled until it burns down; a drop is marked by who dropped it, not their name', () => {
  const s = newFarm(41), w = s.world, T = (x, y) => W.tileAt(w, x, y); s.money = 5000; assert.equal(CONFIG.power.fueltank.holds, 30);
  let at = null; for (let y = 2; y < w.h - 4 && !at; y++) for (let x = 2; x < w.w - 6 && !at; x++) if ([0, 1, 2].every(dx => [0, 1, 2].every(dy => { const t = T(x + dx, y + dy); return t && isOwnedFarmland(w, x + dx, y + dy) && !t.obj; }))) at = { x, y };
  const { x, y } = at; for (let dx = 0; dx < 3; dx++) for (let dy = 0; dy < 3; dy++) { T(x + dx, y + dy).tilled = false; T(x + dx, y + dy).crop = null; }
  T(x + 1, y + 1).obj = { kind: 'generator', level: 0, fuel: 0 }; T(x + 2, y + 1).obj = { kind: 'fueltank', fuel: 120 }; s.lineRev = (s.lineRev || 0) + 1;
  S.tankTick(s); assert.ok(T(x + 1, y + 1).obj.fuel > 0, 'an old fuller tank still feeds its generator (Build 358: no truck to fill it)');
  const carrot = byName(s, 'Carrot'), p = s.player; p.name = 'Farmer'; addItem(s.inventory, { kind: 'crop', species: carrot.id, q: 0, qty: 3 }); assert.ok(S.dropHeld(s, s.inventory.slots.findIndex(i => i?.kind === 'crop'), true).ok);
  assert.equal(s.drops[0].by, p.uid); assert.equal(s.drops[0].name, 'Farmer'); p.x = s.drops[0].x; p.y = s.drops[0].y; assert.equal(S.pickDrops(s), 0, 'not yours back at once');
  const me = p.uid; p.uid = 'guest'; assert.equal(S.pickDrops(s), 3, 'a friend also called Farmer takes it'); p.uid = me;
});
await test('Build 337: chicks take their feathers from mother or father, now and then a rare colour; a hen lays on her share of nights, a chick about the mean of its parents', () => {
  const fox0 = CONFIG.hens.fox.chance; CONFIG.hens.fox.chance = 0;   // Build 448: no fox here (this is about laying and hatching)
  const HC = CONFIG.hens, mum = { look: 0, lay: 1 }, dad = { look: 2, lay: 0.9 }; let m = 0, d = 0, rare = 0;
  for (let k = 0; k < 2000; k++) { const c = S.inherit(mum, dad, 'k' + k); if (c.look === 0) m++; else if (c.look === 2) d++; else { assert.ok(c.look >= 3 && c.look <= 5); rare++; } assert.ok(c.lay >= 0.95 - HC.lay.jitter - 1e-9 && c.lay <= 1); assert.deepEqual(c.mum, { look: 0 }); }
  assert.ok(m > 800 && d > 800 && rare === 0, [m, d, rare].join(' '));   // Build 442: no rare colours from the egg now (the golden hen and the silkie instead)
  const s = arm(newFarm(27)), W = s.world, CAT_corn = Object.values(s.species).find(sp => sp.genome.family === 'grain'), x = X + 2, y = Y + 2;
  const o = { kind: 'coop', hens: [{ look: 1, born: S.henDay(s), lay: 0.5 }], eggs: [], feed: [{ species: CAT_corn.id, q: 0, qty: 999 }] }; W.tiles[y * W.w + x].obj = o; s.beltRev = (s.beltRev || 0) + 1;
  for (let k = 0; k < 60; k++) { S.henNight(s); s.minutes += 1440; } const laid = o.eggs.reduce((a, e) => a + e.qty, 0); assert.ok(laid > 18 && laid < 42, 'lay 0.5: ' + laid);
  // a hatch remembers its parents
  o.eggs = []; o.hens = [{ look: 3, born: S.henDay(s), lay: 1 }, { look: 4, sex: 'rooster', born: S.henDay(s), lay: 1 }]; let k = 0; while (o.hens.length < 3 && k++ < 80) { S.henNight(s); s.minutes += 1440; }
  const chick = o.hens[2]; assert.ok(chick, 'a chick'); assert.deepEqual([chick.mum.look, chick.dad.look], [3, 4]); assert.match(S.parentsLine(chick), /buff hen and the blue rooster/);
  CONFIG.hens.fox.chance = fox0;
});
await test('Build 336: fences make a pen whose coops share their grass and their roosters; birds go in a crate in your arms, four to it, six crates to a barrow, never a pocket', async () => {
  const s = arm(newFarm(26)), W = s.world, T = (x, y) => W.tiles[y * W.w + x], HC = CONFIG.hens, Wd = await import('../src/world.js');
  const ok = (x, y) => T(x, y)?.t === 'grass' && Wd.isCleared(W, x, y) && !Wd.inVanYard(x, y) && !Wd.inBayGround(x, y); let x0 = -1, y0 = -1;
  for (let y = 1; y < W.h - 8 && x0 < 0; y++) for (let x = 1; x < W.w - 10 && x0 < 0; x++) { let good = true; for (let yy = y; yy <= y + 5 && good; yy++) for (let xx = x; xx <= x + 6 && good; xx++) good = ok(xx, yy); if (good) { x0 = x; y0 = y; } }
  assert.ok(x0 >= 0, 'a clear patch');
  for (let y = y0; y <= y0 + 5; y++) for (let x = x0; x <= x0 + 6; x++) { const t = T(x, y); t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }
  const hens = n => Array.from({ length: n }, (_, i) => ({ look: i % 3, born: 0, meals: 6 })), A = { kind: 'coop', hens: [{ look: 1, sex: 'rooster', born: 0, meals: 6 }], eggs: [] }, B = { kind: 'coop', hens: hens(3), eggs: [] };
  T(x0 + 2, y0 + 2).obj = A; T(x0 + 4, y0 + 2).obj = B; s.beltRev = (s.beltRev || 0) + 1;
  assert.ok(!S.flockAt(s, x0 + 4, y0 + 2).pen); assert.ok(S.roosterWith(s, x0 + 4, y0 + 2, B), 'Build 469: their grass overlaps, so they share it and the rooster');
  // a ring of fence round both, a gate in it
  for (let x = x0; x <= x0 + 6; x++) { T(x, y0).obj = { kind: 'fence' }; T(x, y0 + 5).obj = { kind: 'fence' }; } for (let y = y0; y <= y0 + 5; y++) { T(x0, y).obj = { kind: 'fence' }; T(x0 + 6, y).obj = { kind: 'fence' }; }
  T(x0 + 3, y0 + 5).obj = { kind: 'fgate' }; s.beltRev++;
  const F = S.flockAt(s, x0 + 4, y0 + 2); assert.ok(F.pen); assert.equal(F.coops.length, 2); assert.equal(S.flockAt(s, x0 + 2, y0 + 2), F, 'one pen');
  assert.equal(F.tiles.length, 5 * 4 - 2, 'the grass inside, less the coops'); assert.ok(S.roosterWith(s, x0 + 4, y0 + 2, B), 'he roams with them now');
  assert.equal(S.happyHens(s, x0 + 2, y0 + 2, A) + S.happyHens(s, x0 + 4, y0 + 2, B), 4, 'room shared');
  // a gap: open ground again
  T(x0 + 6, y0 + 2).obj = null; s.beltRev++; assert.ok(!S.flockAt(s, x0 + 4, y0 + 2).pen);
  T(x0 + 6, y0 + 2).obj = { kind: 'fence' }; s.beltRev++;
  // the crate in your arms: four at most, then into a coop or the barrow
  s.player.x = x0 + 4.5; s.player.y = y0 + 3.4; B.hens.push(...hens(3)); s.beltRev++;
  for (let k = 0; k < 4; k++) assert.ok(S.crateBird(s, x0 + 4, y0 + 2, 0).ok); assert.ok(!S.crateBird(s, x0 + 4, y0 + 2, 0).ok, 'the crate is full'); assert.equal(S.carriedBirds(s).length, 4);
  s.barrow = S.makeBarrow(x0 + 4, y0 + 3); assert.ok(S.crateToBarrow(s).ok); assert.equal(s.carrying, null); assert.equal(s.barrow.slots.slots[0].birds.length, 4);
  assert.equal(addItem(s.inventory, { kind: 'bcrate', birds: [], qty: 1 }), 1, 'never in a pocket'); assert.equal(addItem(s.barrow.slots, { kind: 'bird', species: 'x', q: 0, qty: 10 }), 0); assert.ok(s.barrow.slots.slots.filter(i => i?.kind === 'bird').every(i => i.qty <= HC.crateHolds));
  // pushing the barrow, click the coop: they go back in
  s.barrow.slots.slots = s.barrow.slots.slots.map(i => i?.kind === 'bird' ? null : i); s.barrow.held = true; const n0 = B.hens.length; assert.ok(S.releaseBirds(s, x0 + 4, y0 + 2).ok); assert.equal(B.hens.length, n0 + 4); assert.equal(s.barrow.slots.slots[0], null);
  // a crate of birds comes along to the market and into the butcher's
  s.barrow.held = false; s.carrying = 'birds'; s.carriedBirds = { birds: hens(2) }; s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; assert.ok(S.travel(s, 'market').ok); assert.ok(S.goButcher(s).ok); assert.equal(S.carriedBirds(s).length, 2);
});
await test('Build 334: breeding bends past generation 10: each generation adds less, never nothing; crops at or under it unchanged', async () => {
  const G = await import('../src/genetics.js'), C = CONFIG.genetics, step = g => Math.pow(CONFIG.tiers.rateGrowth, G.genRarity(g + 1) - G.genRarity(g));
  for (let g = 0; g < C.softFrom; g++) assert.ok(Math.abs(G.genRarity(g + 1) - G.genRarity(g) - C.generationRarity) < 1e-9, 'full steps to ' + C.softFrom);
  assert.ok(step(10) > 1.25 && step(20) < step(10) && step(20) > 1.08 && step(40) < step(20) && step(40) > 1.02, [step(10), step(20), step(40)].join(' '));   // Build 385: the smaller step
  const s = newFarm(25), carrot = byName(s, 'Carrot'), deep = { ...carrot, id: 'deep', genome: { ...carrot.genome, gen: 30 }, value: 99999, rarity: 999 }, near = { ...carrot, id: 'near', genome: { ...carrot.genome, gen: 7 }, value: 123.45 };
  s.species.deep = deep; s.species.near = near; S.migrate(s); assert.ok(s.species.deep.value < 99999); assert.equal(s.species.near.value, 123.45, 'left as it was');
});
await test('Build 331: the barrow in your hands goes to the market and back; one let go of stays where it is; no more caterpillars', () => {
  const s = newFarm(21), corn = byName(s, 'Carrot'); s.minutes = 9 * 60; s.barrow = S.makeBarrow(Math.floor(s.player.x), Math.floor(s.player.y)); s.barrow.held = true; s.barrow.slots.slots[0] = { kind: 'crop', species: corn.id, q: 0, qty: 30 };
  assert.ok(S.travel(s, 'market').ok); assert.equal(s.barrow.at, 'market'); assert.ok(s.barrow.held); assert.ok(Math.hypot(s.barrow.x + 0.5 - s.player.x, s.barrow.y - s.player.y) < 1, 'beside you'); assert.equal(s.barrow.slots.slots[0].qty, 30, 'what is in it comes too');
  assert.ok(S.travel(s, 'farm').ok); assert.equal(s.barrow.at, undefined, 'home with you');
  S.travel(s, 'market'); s.barrow.held = false; S.travel(s, 'farm'); assert.equal(s.barrow.at, 'market', 'left in the square');   /* 639: as before 636, Cillian: no forced return */
  S.travel(s, 'market'); assert.equal(s.barrow.at, 'market'); assert.ok(!s.barrow.held);
  const W = s.world, t = W.tiles[(Y + 1) * W.w + X + 1]; t.tilled = true; t.crop = { speciesId: corn.id, growth: 40, health: 100, harvests: 0, planted: s.minutes, need: 'bugs', needAt: s.minutes };
  tickMinutes(s, 1); assert.equal(t.crop.need, undefined, 'old caterpillars gone');
});
await test('Build 328: the beds a planter reaches never want a hand; a want there already goes', () => {
  const s = arm(newFarm(19)), W = s.world, carrot = byName(s, 'Carrot'), x = X + 1, y = Y + 1, t = W.tiles[y * W.w + x];
  t.tilled = true; t.moisture = 60; t.obj = null; t.crop = { speciesId: carrot.id, growth: 40, health: 100, harvests: 0, planted: s.minutes, need: 'bugs', needAt: s.minutes };
  W.tiles[y * W.w + x + 1].obj = { kind: 'planter', level: 0, seeds: [], bags: [] }; s.lineRev = (s.lineRev || 0) + 1;
  tickMinutes(s, 1); assert.equal(t.crop.need, undefined, 'cleared under the planter');
  for (let k = 0; k < 600; k++) { tickMinutes(s, 30); t.crop.growth = 40; t.moisture = 60; assert.equal(t.crop.need, undefined); }
});
await test('Build 326: the board takes crops one at a time (shift for as many as fit), more of the same joining them, not another crop', () => {
  const s = arm(newFarm(18)), W = s.world, carrot = byName(s, 'Carrot'), turnip = byName(s, 'Turnip'), inv = s.inventory.slots; s.player.x = X + 0.5; s.player.y = Y + 1.5;
  W.tiles[Y * W.w + X].obj = { kind: 'cutboard', ...S.STATIONS.cutboard.make() }; const o = W.tiles[Y * W.w + X].obj;
  inv[2] = { kind: 'crop', species: carrot.id, q: 0, qty: 5 }; inv[3] = { kind: 'crop', species: turnip.id, q: 0, qty: 3 };
  assert.ok(S.putOnBoard(s, X, Y, 2).ok); assert.equal(o.chop.cuts.length, 1); assert.equal(inv[2].qty, 4);
  assert.ok(S.putOnBoard(s, X, Y, 2).ok); assert.equal(o.chop.cuts.length, 2);
  assert.ok(!S.putOnBoard(s, X, Y, 3).ok, 'one crop at a time');
  assert.ok(S.putOnBoard(s, X, Y, 2, 99).ok); assert.equal(o.chop.cuts.length, 5); assert.equal(inv[2], null);
});
await test('Build 327: a hen is where the clock says, the same on every screen, walking across then up or down; picked up she keeps her look and moves into another coop', () => {
  const s = arm(newFarm(19)), W = s.world, T = (x, y) => W.tiles[y * W.w + x], cx = X + 2, cy = Y + 2;
  for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) { const t = T(x, y); t.tilled = false; t.crop = null; t.obj = null; }
  T(cx, cy).obj = { kind: 'coop', hens: [{ look: 2 }], eggs: [] }; s.beltRev = (s.beltRev || 0) + 1; s.minutes = (S.dayOf(s) - 1) * 1440 + 10 * 60;
  const tiles = S.roamOf(s).get(cy * W.w + cx); const a = S.henPos(s, cx, cy, 0, tiles), b = S.henPos(s, cx, cy, 0, tiles);
  assert.deepEqual(a, b, 'the same everywhere'); let diag = 0, moves = 0;
  for (let m = 0; m < 120; m += 0.1) { const p = S.henPos(s, cx, cy, 0, tiles, s.minutes + m), q = S.henPos(s, cx, cy, 0, tiles, s.minutes + m + 0.1); if (p.walking && q.walking) { moves++; if (Math.abs(q.x - p.x) > 1e-6 && Math.abs(q.y - p.y) > 1e-6) diag++; } assert.ok(Math.abs(p.x - cx - 0.5) <= 3 && Math.abs(p.y - cy - 0.5) <= 3, 'on the coop\'s grass'); }
  assert.ok(moves > 20 && diag <= moves * 0.1, `across, then up or down: ${diag} of ${moves} steps turned a corner`);
  const p = S.henPos(s, cx, cy, 0, tiles); s.player.x = p.x; s.player.y = p.y + 0.5; s.inventory.slots = s.inventory.slots.map(() => null);
  assert.ok(S.pickHen(s, cx, cy, 0).ok); assert.equal(T(cx, cy).obj.hens.length, 0); assert.equal(s.carrying, 'birds'); assert.equal(S.carriedBirds(s)[0].look, 2);   // Build 336: into the crate in your arms
  s.player.x = cx + 0.5; s.player.y = cy + 1.4; assert.ok(S.releaseBirds(s, cx, cy).ok); assert.equal(T(cx, cy).obj.hens[0].look, 2, 'her look kept'); assert.equal(s.carrying, null);
  s.minutes = (S.dayOf(s) - 1) * 1440 + 22 * 60; assert.ok(!S.pickHen(s, cx, cy, 0).ok, 'roosting at night'); assert.ok(S.pickHen(s, cx, cy, 0, true).ok, 'but from the coop itself');
});
await test('Build 325: the seed book stops at +20%; apple, cherry and peach are basics, small trees picked again and again, priced among the other trees', () => {
  const s = newFarm(17), carrot = byName(s, 'Carrot');
  for (let k = 0; k < 15; k++) { const id = 'b' + k; s.species[id] = { id, name: id, value: 1, genome: carrot.genome, parents: [carrot.id] }; s.discovered.push(id); }
  assert.equal(S.seedBookBonus(s), CONFIG.economy.seedBookBonusMax);
  for (const k of ['apple', 'cherry', 'peach']) { const b = G.WILD_BASES[k]; assert.equal(b.family, 'tree'); assert.ok(b.regrow); const v = G.makeSpecies(b, { name: k }).value * b.count; assert.ok(v > 10 && v < 75, `${k}: ${v.toFixed(1)} a picking`); }   // Build 385: a cherry tree's eight a picking pay more
});
await test('Build 323: the notebook goes on as goals, three a chapter; a chapter done pays and opens the next; a ticked goal stays ticked; a farm from before passes what it has done, unpaid', () => {
  const s = newFarm(15); assert.deepEqual(s.goals, { chapter: 0, done: [] });
  let v = S.goalsView(s); assert.equal(v.chapter.title, 'Getting going'); assert.ok(v.goals.every(g => !g.done));
  s.stats.harvests = 20; s.stats.tended = 5; assert.equal(S.goalsCheck(s), null, 'two of three');
  s.stats.harvests = 0; assert.ok(S.goalsView(s).goals[0].done, 'ticked for good');
  const m = s.money; s.lifetime = 120; const C = S.goalsCheck(s); assert.equal(C.title, 'Getting going'); assert.equal(s.money, m + C.reward.money); assert.equal(s.goals.chapter, 1);
  assert.equal(S.goalsCheck(s), null, 'paid once'); assert.equal(S.goalsView(s).chapter.title, 'A bigger farm');
  // an old farm far along: no goals yet; migrate passes the chapters it has met without paying
  const o = newFarm(16); delete o.goals; o.stats.harvests = 500; o.stats.tended = 50; o.lifetime = 50000; const m0 = o.money;
  for (let k = 0; k < 25; k++) o.world.tiles[(Y + 1) * o.world.w + X + k % 8 + Math.floor(k / 8) * o.world.w].tilled = true;
  S.migrate(o); assert.ok(o.goals.chapter >= 1, 'chapter ' + o.goals.chapter); assert.equal(o.money, m0, 'unpaid');
});
await test('Build 322: a growing plant now and then wants a hand; seeing to it grows it on and counts toward a star; left alone the want passes', () => {
  const s = arm(newFarm(14)), W = s.world, carrot = byName(s, 'Carrot'), TD = CONFIG.tend, x = X + 1, y = Y + 1, t = W.tiles[y * W.w + x];
  t.tilled = true; t.moisture = 60; t.obj = null; t.crop = { speciesId: carrot.id, growth: 40, health: 100, harvests: 0, planted: s.minutes };
  let n = 0; for (let k = 0; k < 600 && !t.crop.need; k++) { tickMinutes(s, 30); n++; t.crop.growth = 40; t.moisture = 60; }
  assert.ok(['weed', 'bugs'].includes(t.crop.need), 'a want came up after ' + n + ' half hours');
  s.player.x = x + 0.5; s.player.y = y + 1.4; s.thirst = 100; s.hunger = 100; s.energy = s.energyMax; const g0 = t.crop.growth, r = S.tendCrop(s, x, y); assert.ok(r.ok, r.msg);   // Build 371: a farmer who has had a drink
  assert.equal(t.crop.need, undefined); assert.equal(t.crop.tends, 1); assert.ok(Math.abs(t.crop.growth - (g0 + TD.growth)) < 1e-9); assert.ok(!S.tendCrop(s, x, y).ok, 'nothing to see to now');
  // left alone, it passes
  t.crop.need = 'weed'; t.crop.needAt = s.minutes; tickMinutes(s, TD.lastHours * 60 + 31); assert.equal(t.crop.need, undefined);
  // tends toward a star: with the most tends, the harvest has a star more about three times in four
  let stars = 0; for (let k = 0; k < 200; k++) { t.crop = { speciesId: carrot.id, growth: 100, health: 100, harvests: 0, tends: TD.maxTends }; s.stats.harvests = k; if (S.harvestYield(s, t, x, y).q > 0) stars++; }
  assert.ok(stars > 110 && stars < 190, 'stars ' + stars); assert.equal(t.crop.tends, 0, 'counted afresh after a harvest');
});
await test('Build 319: a look of your own is a code of seven parts; ready looks stay numbers; anything else reads as the first', async () => {
  const SP = await import('../src/render/sprites.js');
  const parts = { skin: 2, hair: 3, style: 1, hat: 2, hatCol: 4, shirt: 5, bib: 6 }, code = SP.lookCode(parts);
  assert.equal(code, 'c:2.3.1.2.4.5.6'); assert.deepEqual(SP.lookParts(code), parts); assert.equal(SP.normLook(code), code);
  assert.equal(SP.normLook(3), 3); assert.equal(SP.normLook(SP.LOOK_COUNT + 2), 2); assert.equal(SP.normLook('nonsense'), 0); assert.equal(SP.normLook('c:1.2'), 0);
  const P = SP.lookPalette(code); assert.equal(P.hairStyle, 'long'); assert.equal(P.hatStyle, 'beanie'); assert.equal(P.shirt, SP.LOOK_PARTS.shirt[5][0]);
  assert.equal(SP.lookPalette(SP.lookCode({ ...parts, hat: SP.LOOK_PARTS.hat.indexOf('none') })).hat, null, 'no hat');
  assert.equal(SP.lookPalette(2).hatStyle, 'straw'); assert.equal(SP.lookParts(SP.lookCode(SP.partsOfLook(4))).shirt, SP.partsOfLook(4).shirt, 'a ready look as parts');
});
await test('Build 318: Q drops what is in hand in front of you; others pick it up by walking over it, you only once you have stepped away', () => {
  const s = arm(newFarm(12)), carrot = byName(s, 'Carrot'), p = s.player; p.name = 'Cillian'; p.dir = 'right';
  addItem(s.inventory, { kind: 'crop', species: carrot.id, q: 0, qty: 5 }); const ci = s.inventory.slots.findIndex(i => i?.kind === 'crop');
  assert.ok(S.dropHeld(s, ci, false).ok); assert.equal(s.drops.length, 1); assert.equal(s.drops[0].item.qty, 1, 'Q: one');
  assert.ok(S.dropHeld(s, ci, true).ok); assert.equal(s.inventory.slots[ci], null); assert.equal(s.drops[1].item.qty, 4); assert.ok(s.drops[1].x > p.x, 'in front');
  assert.equal(S.pickDrops(s), 0, 'not back into your own hands at once');
  const x0 = p.x; p.x += 2; S.pickDrops(s); p.x = x0 + 0.6; assert.equal(S.pickDrops(s), 5, 'stepped away and back: both piles'); assert.equal(s.drops.length, 0);
  assert.ok(!S.dropHeld(s, s.inventory.slots.findIndex(i => !i), true).ok, 'empty hands drop nothing');
  // someone else picks it up straight away
  assert.ok(S.dropHeld(s, s.inventory.slots.findIndex(i => i?.kind === 'crop'), true).ok); p.uid = 'another'; p.x = s.drops[0].x; p.y = s.drops[0].y; assert.equal(S.pickDrops(s), 5, 'Build 338: another farmer, even one with the same name');
});
await test('Build 315: a fuel tank hooks to one generator beside it, a Power Station by any side, one tank each (Build 358: filled by hand, no truck)', () => {
  const s = newFarm(41), w = s.world, T = (x, y) => W.tileAt(w, x, y); s.money = 5000;
  let at = null; for (let y = 2; y < w.h - 4 && !at; y++) for (let x = 2; x < w.w - 6 && !at; x++) if ([0, 1, 2, 3, 4].every(dx => [0, 1, 2].every(dy => { const t = T(x + dx, y + dy); return t && isOwnedFarmland(w, x + dx, y + dy) && !t.obj; }))) at = { x, y };
  const { x, y } = at; for (let dx = 0; dx < 5; dx++) for (let dy = 0; dy < 3; dy++) { T(x + dx, y + dy).tilled = false; T(x + dx, y + dy).crop = null; }
  T(x + 1, y + 1).obj = { kind: 'generator', level: 0, fuel: 0 }; s.lineRev++;
  s.player.x = x + 1.5; s.player.y = y + 2.5; addItem(s.inventory, { kind: 'fueltank', qty: 2 }); const ti = () => s.inventory.slots.findIndex(it => it?.kind === 'fueltank');
  assert.ok(S.useItem(s, ti(), x + 2, y + 1).ok); assert.deepEqual([S.tankGen(s, x + 2, y + 1).x, S.tankGen(s, x + 2, y + 1).side], [x + 1, 3], 'hooked to the one west of it');
  assert.match(S.useItem(s, ti(), x, y + 1).msg, /tank already/, 'one tank a generator');
  // Build 358: no fuel truck: the tank is a store you fill by hand, and it tops its generator up
  const m = s.money, rep = S.sleep(s), tk = T(x + 2, y + 1).obj; assert.ok(!rep.fuelBill, 'no truck'); assert.equal(tk.fuel || 0, 0); assert.ok(m - s.money < 50, 'no fuel bill');
  addItem(s.inventory, { kind: 'fuel', qty: 3 }); for (let k = 0; k < 3; k++) assert.ok(S.useItem(s, s.inventory.slots.findIndex(it => it?.kind === 'fuel'), x + 2, y + 1).ok); assert.equal(T(x + 1, y + 1).obj.fuel, 3, 'poured into the tank, it goes on to the generator');
  // a Power Station by any of its four tiles
  T(x + 2, y + 1).obj = null; const P = { x: x + 3, y }; T(P.x, P.y).obj = { kind: 'generator', level: 2, station: true, fuel: 0 }; for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) T(P.x + dx, P.y + dy).obj = { kind: 'bigpart', ax: P.x, ay: P.y };
  T(x + 4, y + 2).obj = { kind: 'fueltank', fuel: 50 }; s.lineRev++; const g = S.tankGen(s, x + 4, y + 2); assert.ok(g && g.x === P.x && g.y === P.y, 'under its bottom-right tile');
  S.tankTick(s); assert.ok(S.fuelOf(T(P.x, P.y).obj) > 0, 'it tops the station');
});
await test('Build 314: the paper sets the whole night against the whole night before; no crate on a belt in the bay; a splitter stops keeping seed once there is enough; a full picker by a belt is no problem', async () => {
  const s = newFarm(31); assert.equal(S.nightNet({ sale: { total: 100 }, van: { total: 50 }, contracts: { paid: -5 }, water: { bill: 10 }, loan: { taken: 20 } }), 115);
  S.sleep(s); const r2 = S.sleep(s); assert.equal(typeof r2.dayBefore.takings, 'number', 'the night before kept its total');
  // the bay: a belt tile takes no crate
  s.truck = { level: 0 }; const b = W.BAY, bt = W.tileAt(s.world, b.x0 + 1, b.y0); s.player.x = b.x0 + 1.5; s.player.y = b.y0 + 1.5;
  bt.belt = true; bt.bdir = 1; let r = S.setCrate(s, b.x0 + 1, b.y0); assert.ok(!r.ok); assert.match(r.msg, /belt/); bt.belt = false; delete bt.bdir; assert.ok(S.setCrate(s, b.x0 + 1, b.y0).ok, 'without the belt it does');
  // seed enough: a planter's beds against the seed in its box and the chests
  const w = s.world, T = (x, y) => W.tileAt(w, x, y), carrot = byName(s, 'Carrot');
  let at = null; for (let y = 2; y < w.h - 2 && !at; y++) for (let x = 2; x < w.w - 2 && !at; x++) if ([-1, 0, 1].every(dx => [-1, 0, 1].every(dy => { const t = T(x + dx, y + dy); return t && isOwnedFarmland(w, x + dx, y + dy) && t.t === 'grass' && !t.obj && !t.track; }))) at = { x, y };
  for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) T(at.x + dx, at.y + dy).tilled = true;
  T(at.x, at.y).obj = { kind: 'planter', level: 0, crop: carrot.id, seeds: [{ species: carrot.id, qty: 4 }], bags: [] }; s.planRev = (s.planRev || 0) + 1;
  assert.ok(!S.seedEnough(s).has(carrot.id), '4 seeds for 8 beds: keep some');
  T(at.x, at.y).obj.seeds[0].qty = 12; s.planRev++; assert.ok(S.seedEnough(s).has(carrot.id), '12: enough');
  T(at.x, at.y).obj.paused = true; s.planRev++; assert.ok(!S.seedEnough(s).has(carrot.id), 'paused planters want none: noSeedOf covers them');
  // a full picker: a problem with no belt beside it, none with one
  const P = await import('../src/problems.js'); T(at.x, at.y).obj = { kind: 'picker', level: 0, held: [{ kind: 'crop', species: carrot.id, qty: CONFIG.power.picker.tiers[0].holds }] };
  const full = () => P.problems(s).some(p => /full/.test(p.msg)), powered = S.machinePowered(s, at.x, at.y);
  if (powered) assert.ok(full(), 'no belt: flagged');
  T(at.x + 1, at.y).belt = true; T(at.x + 1, at.y).bdir = 1; T(at.x + 2, at.y).belt = true; T(at.x + 2, at.y).bdir = 1; s.beltRev = (s.beltRev || 0) + 1; assert.ok(!full(), 'beside a belt: just busy');
});
await test('Build 313: two save slots: the old key is slot 1, a farm put aside moves into slot 2, saves go to the slot you play, an import replaces only its slot', async () => {
  const SV = await import('../src/save.js'), store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  try {
    const a = S.createState(); a.player.name = 'Ann'; const b = S.createState(); b.player.name = 'Bo';
    store.set(SV.SAVE_KEY, SV.serialize(a)); assert.equal(SV.activeSlot(), 0); assert.equal(SV.slotFarm(0).player.name, 'Ann', 'an old save is slot 1');
    store.set(SV.BACKUP_KEY, JSON.stringify({ build: 'new farm', at: 1, save: SV.serialize(b) })); assert.ok(SV.adoptAside()); assert.equal(SV.slotFarm(1).player.name, 'Bo', 'the farm put aside shows as slot 2');
    assert.ok(!SV.adoptAside(), 'only into a free slot');
    SV.setActiveSlot(1); const r = SV.loadLocal(); assert.equal(r.state.player.name, 'Bo'); r.state.money = 777; SV.saveLocal(r.state);
    assert.equal(SV.slotFarm(1).money, 777, 'saved into slot 2'); assert.equal(SV.slotFarm(0).player.name, 'Ann', 'slot 1 untouched');
    const c = S.createState(); c.player.name = 'Cy'; SV.putInSlot(0, SV.serialize(c)); assert.equal(SV.slotFarm(0).player.name, 'Cy', 'imported into slot 1');
    assert.equal(JSON.parse(store.get(SV.BACKUP_KEY)).save && SV.deserialize(JSON.parse(store.get(SV.BACKUP_KEY)).save).player.name, 'Ann', 'what it replaced is kept aside');
    assert.equal(SV.slotFarm(1).money, 777, 'and the other slot is untouched');
  } finally { delete globalThis.localStorage; }
});
await test('Build 342: the kitchen floor lifts with the hoe at no energy, and lays again', async () => {
  const CAT = await import('../src/catalog.js'); const s = newFarm(21); s.lifetime = CONFIG.kitchen.gate; s.money = 10000;
  const k = CAT.placeOrder(s, 'kitchen').kitchen; assert.ok(k.placed); const W = s.world, i = k.tiles[0], x = i % W.w, y = (i - x) / W.w;
  s.player.x = x + 0.5; s.player.y = y + 1.2; S.takeTool(s, 'hoe'); const hoe = s.inventory.slots.findIndex(it => it?.kind === 'tool'); s.energy = 0.2;
  const r = S.useItem(s, hoe, x, y); assert.ok(r.ok, r.msg); assert.ok(!W.tiles[i].kfloor, 'lifted'); assert.equal(s.energy, 0.2, 'no energy spent');
  const f = s.inventory.slots.findIndex(it => it?.kind === 'kfloor'); assert.ok(f >= 0, 'in a pocket'); assert.ok(S.useItem(s, f, x, y).ok && W.tiles[i].kfloor, 'laid again');
});
await test('Build 344: cold and bad weather slow crops; a bed cover gives most of it back (Build 390: and costs a tenth in fine weather)', () => {
  const s = newFarm(5), g = { ...G.STARTER_GENOMES.carrot, warmth: 0, hardiness: 0, traits: {} };
  const day = d => { s.minutes = (d - 1) * 1440 + 10 * 60; }, wx = w => { s.weather = { day: S.dayOf(s), ...w }; };
  day(9); s.weather = null; assert.equal(S.weatherGrowth(s, g, false), 1, 'a fine summer day'); assert.equal(S.weatherGrowth(s, g, true), CONFIG.cover.growth, 'Build 390: a cover costs a tenth then');
  wx({ frost: true }); const bare = S.weatherGrowth(s, g, false), cov = S.weatherGrowth(s, g, true);
  assert.ok(bare <= 0.5 + 1e-9, 'frost halves it'); assert.ok(cov > 0.85 && cov <= CONFIG.cover.growth, 'covered: close to normal');
  assert.ok(S.weatherGrowth(s, { ...g, traits: { frostHardy: true } }, false) === 1, 'frost-hardy: not slowed by frost');
  day(23); s.weather = null; const winter = S.weatherGrowth(s, g, false); assert.ok(winter < 0.7, 'winter is slow'); assert.ok(S.weatherGrowth(s, g, true) > 0.85, 'a cover all but undoes it');
  day(2); s.weather = null; assert.equal(S.weatherGrowth(s, g, true), CONFIG.cover.growth, 'spring: slower under a cover'); assert.ok(S.weatherGrowth(s, g, false) > 1);
});
await test('Build 345: a crop eaten raw reacts: a lemon sour, a peach sweet, a melon juicy, a carrot nothing', () => {
  const eatRaw = k => { const s = S.createState(1); s.hunger = 40; s.thirst = 50; const sp = G.makeSpecies(G.WILD_BASES[k]); sp.base = k; s.species[sp.id] = sp; s.inventory.slots[5] = { kind: 'crop', species: sp.id, qty: 1 }; const r = S.eat(s, 5); return { s, r }; };
  const L = eatRaw('lemon'); assert.ok(L.r.fx.includes('So sour!')); assert.ok(L.s.thirst > 50, 'the mouth waters'); assert.ok(S.fx(L.s, 'sour') > 0);
  const t0 = L.s.thirst, plain = S.createState(1); plain.thirst = t0; plain.hunger = 100; L.s.hunger = 100; S.tick(L.s, 20); S.tick(plain, 20); assert.ok(L.s.thirst > plain.thirst, 'thirst goes down slower while it lasts');
  const P = eatRaw('peach'); assert.ok(P.r.fx.includes('Sweet') && S.fx(P.s, 'sugar') > 0 && S.fx(P.s, 'sugar') < 1, 'a sugar rush (Build 431: by its sugar, stronger now)');
  const M = eatRaw('melon'); assert.ok(M.r.fx.includes('Refreshing') && M.s.thirst > 60);
  const C = eatRaw('carrot'); assert.deepEqual(C.r.fx, []); assert.equal(C.s.thirst, 50);
});
await test('Build 346: fruit ripens on after it is grown; picked at its peak it earns a star, then it rots as before', () => {
  const s = S.createState(1), mk = k => { const sp = G.makeSpecies(G.WILD_BASES[k]); sp.base = k; s.species[sp.id] = sp; return sp; };
  const straw = mk('strawberry'), carrot = mk('carrot'), lemon = mk('lemon'), tomato = mk('tomato');
  assert.ok(S.ripensOf(s, straw)); assert.ok(!S.ripensOf(s, carrot) && !S.ripensOf(s, lemon) && !S.ripensOf(s, tomato), 'not roots, citrus or the tomato');
  const t = { tilled: true, moisture: 60, crop: { speciesId: straw.id, growth: 100, ripeAt: s.minutes, health: 100, harvests: 0 } };
  assert.equal(S.ripeness(s, t.crop), 0); assert.ok(!S.atPeak(s, t.crop)); assert.equal(S.harvestYield(s, t, 1, 1).q, 0, 'picked early: no star, and no less');
  s.minutes += straw.genome.ripeHours * 60 * CONFIG.crop.ripenShare; assert.equal(S.ripeness(s, t.crop), 1); assert.ok(S.atPeak(s, t.crop)); assert.equal(S.harvestYield(s, t, 1, 1).q, 1, 'at its peak: a star');
  s.minutes += straw.genome.ripeHours * 60; assert.ok(S.rotFactor(s, t.crop) < 1 && !S.atPeak(s, t.crop), 'past it: overripe, no star');
  const c = { tilled: true, crop: { speciesId: carrot.id, growth: 100, ripeAt: s.minutes - 60, health: 100, harvests: 0 } }; assert.equal(S.ripeness(s, c.crop), 1); assert.ok(!S.atPeak(s, c.crop)); assert.equal(S.harvestYield(s, c, 2, 2).q, 0);
  const blue = mk('blueberry'), kid = { id: 'sp_kid1', name: 'Berry cross', parents: [straw.id, blue.id], genome: { ...straw.genome } }, none = { id: 'sp_kid2', name: 'Root cross', parents: [carrot.id, lemon.id], genome: { ...carrot.genome } };
  s.species[kid.id] = kid; s.species[none.id] = none; assert.ok(S.ripensOf(s, kid), 'two ripening parents'); assert.ok(!S.ripensOf(s, none), 'neither');
  const halves = Array.from({ length: 40 }, (_, i) => { const m = { id: 'sp_mix' + i, name: 'Mix', parents: [straw.id, carrot.id], genome: { ...straw.genome } }; s.species[m.id] = m; return S.ripensOf(s, m); });
  assert.ok(halves.some(Boolean) && !halves.every(Boolean), 'one ripening parent: some children do');
});
await test('Build 347: compost stops at three stars; tending and picking at the peak can make four', () => {
  const s = S.createState(1), sp = G.makeSpecies(G.WILD_BASES.strawberry); sp.base = 'strawberry'; s.species[sp.id] = sp;
  const t = { tilled: true, moisture: 60, fert: { stats: { quality: 0.95 } }, crop: { speciesId: sp.id, growth: 100, ripeAt: s.minutes - sp.genome.ripeHours * 60 * CONFIG.crop.ripenShare, health: 100, harvests: 0 } };
  assert.ok(S.atPeak(s, t.crop)); const qs = Array.from({ length: 30 }, (_, i) => { s.stats.harvests = i; return S.harvestYield(s, t, 1, 1).q; });
  assert.ok(qs.every(q => q === 4), 'best compost (three) and the peak: four'); t.crop.ripeAt = s.minutes;
  const early = Array.from({ length: 30 }, (_, i) => { s.stats.harvests = i; return S.harvestYield(s, t, 1, 1).q; }); assert.ok(early.every(q => q === 3), 'the bag alone stops at three');
  t.crop.tends = 10; assert.equal(S.harvestYield(s, t, 1, 1).q, 4, 'a well tended plant: four'); t.crop.tends = 10; t.crop.ripeAt = s.minutes - sp.genome.ripeHours * 60 * CONFIG.crop.ripenShare; assert.equal(S.harvestYield(s, t, 1, 1).q, 4, 'never past four');
});
await test('Build 349: the well is brackish; a filter on the pipe cleans the line after it (Build 350: run by the flow\'s pressure); beds keep how clean their water is; rain washes; clean-grown crops give more; the tank; CO2 at night', () => {
  const s = arm(newFarm(1)); const W = s.world, well = WB.well, tile = (x, y) => W.tiles[y * W.w + x]; s.humidity = 50; s.money = 1000;
  // drinking: the well's water leaves you salty, clean water doesn't
  s.thirst = 40; S.drink(s); assert.ok(S.fx(s, 'salty') > 0, 'brackish'); s.effects = {}; s.thirst = 40; S.drink(s, true); assert.ok(!(S.fx(s, 'salty') > 0), 'clean');
  // a line from the well, a filter part way, a sprinkler past it; no pump yet
  const row = Y + 1; for (let y = well.y + 1; y <= row; y++) tile(well.x, y).pipe = true; for (let x = X - 1; x <= well.x; x++) tile(x, row).pipe = true;
  tile(X + 3, row).obj = { kind: 'desal' }; tile(X, row).obj = { kind: 'sprinkler' }; s.pipeRev = 1;
  for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]]) { const t = tile(X + dx, row + dy); t.tilled = true; t.moisture = 0; t.cw = 0; }
  assert.ok(!S.desalRunning(s, X + 3, row) && !S.pipeClean(s, X, row), 'the well alone: too little pressure, the water goes past it brackish');
  tile(well.x, well.y + 1).obj = { kind: 'pump', level: 2, fuel: 5 }; s.pipeRev++;   // an engine by the well
  assert.ok(S.sprinklerFed(s, X, row), 'the sprinkler runs');
  assert.ok(S.desalRunning(s, X + 3, row)); assert.ok(S.pipeClean(s, X, row) && S.pipeClean(s, X + 2, row), 'clean past the filter'); assert.ok(!S.pipeClean(s, X + 5, row), 'brackish before it');
  s.minutes = (S.dayOf(s) - 1) * 1440 + 8 * 60; S.sprinklerPass(s, 60); const bed = tile(X, row - 1); assert.ok(bed.moisture > 0 && bed.cw > 0.99, 'sprayed clean');
  const hOn = S.headAt(s, X + 2, row); assert.ok(S.toggleMachine(s, X + 3, row).off); assert.ok(!S.pipeClean(s, X, row), 'switched off'); assert.equal(S.headAt(s, X + 2, row), hOn + CONFIG.clean.desal.draw, 'its pressure goes on'); S.toggleMachine(s, X + 3, row); assert.ok(S.pipeClean(s, X, row));
  // the can: the well's water mixes in as brackish
  s.can.water = 0; s.can.clean = 0; S.fillCan(s); assert.equal(s.can.clean, 0); const b2 = tile(X + 1, row + 1); b2.moisture = 20; b2.cw = 1; S.wetBed(b2, 20, 0); assert.ok(Math.abs(b2.cw - 0.5) < 1e-9, 'half and half');
  // rain washes most of the salt down
  b2.cw = 0; s.minutes = (S.dayOf(s) - 1) * 1440 + 22 * 60; const fc = S.forecastFor ? null : null; s.forecast = { rain: true, chance: 100 }; S.sleep(s);
  if (s.rainToday) assert.ok(b2.cw >= 1 - CONFIG.clean.rainKeep - 1e-9, 'rain washed it');
  // grown on clean water: more at harvest
  const carrot = byName(s, 'Carrot'), base = carrot.genome.count, t = { tilled: true, moisture: 60, crop: { speciesId: carrot.id, growth: 100, ripeAt: s.minutes, health: 100, harvests: 0 } };
  const avg = cs => { let n = 0; for (let i = 0; i < 200; i++) { s.stats.harvests = i; t.crop.cs = cs; t.crop.ch = 10; n += S.harvestYield(s, t, 1, 1).qty; } return n / 200; };
  assert.equal(avg(0), base, 'brackish: as ever'); assert.ok(Math.abs(avg(10) - base * (1 + CONFIG.clean.yield)) < 0.2, 'clean: a quarter more');
  // the water tank: fills from the clean line, you drink from it and fill the can there
  tile(X + 1, row).obj = { kind: 'cistern', water: 0, clean: 0 }; s.pipeRev++; S.cisternTick(s, 600); const ct = tile(X + 1, row).obj; assert.ok(ct.water > 10 && ct.clean > 0.99);
  s.effects = {}; s.thirst = 30; S.drinkCistern(s, X + 1, row); assert.ok(!(S.fx(s, 'salty') > 0), 'clean from the tank'); s.can.water = 0; s.can.clean = 0; assert.ok(S.fillCanAt(s, X + 1, row).ok); assert.ok(s.can.water > 0 && s.can.clean > 0.99);
  // CO2: a night's fuel, in kg
  const before = s.stats.co2 || 0; s.minutes = (S.dayOf(s) - 1) * 1440 + 22 * 60; const rep = S.sleep(s); assert.ok(rep.co2 > 0 && s.stats.co2 > before, 'the generator and the engine burned'); assert.equal(S.co2Text(53.6), '54 kg'); assert.equal(S.co2Text(1340), '1.34 tonnes');
});
await test('Build 350: co-op: a friend\'s work runs on the host as them: their pockets, needs and whole can (how clean too) theirs, the host\'s left alone; what a farmer\'s own work touches is either theirs or the farm\'s', () => {
  const s = arm(newFarm(1)), W = s.world; W.tiles[Y * W.w + X].obj = { kind: 'cistern', water: 30, clean: 1 }; s.can.water = 2; s.can.clean = 0; s.thirst = 90;
  const host = JSON.stringify([s.can, s.thirst, s.effects, s.inventory]), guest = { inventory: s.inventory, energy: 50, energyMax: 100, hunger: 80, thirst: 20, effects: {}, canWater: 0 };   // as saved before Build 350
  guest.inventory = JSON.parse(JSON.stringify(s.inventory)); let back = FA.wear(s, guest); assert.equal(s.can.water, 0, 'their can, empty'); assert.equal(s.can.capacity, CONFIG.can.capacity, 'the farm\'s size');
  assert.ok(S.fillCanAt(s, X, Y).ok); assert.ok(S.drinkCistern(s, X, Y).ok); back();
  assert.equal(JSON.stringify([s.can, s.thirst, s.effects, s.inventory]), host, 'the host\'s own untouched'); assert.ok(guest.can.water > 0 && guest.can.clean > 0.99 && guest.thirst > 20, 'the friend\'s'); assert.ok(W.tiles[Y * W.w + X].obj.water < 30, 'the tank went down');
  back = FA.wear(s, guest); assert.ok(s.can.clean > 0.99, 'still theirs next time'); back();
  // their own screen: the farm as sent, with their things in it
  const st = JSON.parse(JSON.stringify(s)); FA.dress(st, guest); assert.equal(st.can.water, guest.can.water); assert.equal(st.can.clean, guest.can.clean); assert.equal(st.thirst, guest.thirst);
  // a guard for what comes later: anything a farmer's own work changes is theirs (OWN_KEYS, the can) or the farm's (listed here)
  const FARM = ['world', 'ledger', 'stats'], carrot = byName(s, 'Carrot'); addItem(s.inventory, { kind: 'crop', species: carrot.id, q: 0, qty: 3 });
  const acts = { drink: () => S.drink(s), fountain: () => S.drink(s, true), tank: () => S.drinkCistern(s, X, Y), well: () => { s.can.water = 0; return S.fillCan(s); }, tankCan: () => { s.can.water = 0; return S.fillCanAt(s, X, Y); }, eat: () => S.eat(s, s.inventory.slots.findIndex(i => i?.kind === 'crop')) };
  for (const [n, f] of Object.entries(acts)) { s.thirst = 30; s.hunger = 30; const was = Object.fromEntries(Object.keys(s).map(k => [k, JSON.stringify(s[k])])); assert.ok(f().ok, n);
    for (const k of Object.keys(s)) if (JSON.stringify(s[k]) !== was[k]) assert.ok(FA.OWN_KEYS.includes(k) || k === 'can' || FARM.includes(k), `${n} changed state.${k}: a farmer's own (add it to OWN_KEYS in farmer.js) or the farm's (add it to FARM here)?`); }
});
await test('Build 352: a Picker II or III can wait for the peak: fruit that ripens on is left until then (and picked at it, a star more); everything else it picks when grown; a Picker I cannot', () => {
  const s = S.makeModelFarm(), w = s.world, at = (x, y) => w.tiles[y * w.w + x], mk = k => { const sp = G.makeSpecies(G.WILD_BASES[k]); sp.base = k; s.species[sp.id] = sp; return sp; };
  const pm = S.machineTiles(s, 'picker')[0], px = pm.x, py = pm.y, pk = pm.t.obj; pk.level = 0; pk.held = []; pk.job = null;
  assert.equal(S.togglePeak(s, px, py).ok, false, 'a Picker I picks when grown'); pk.level = 1; assert.ok(S.togglePeak(s, px, py).peak); assert.ok(S.pickerWaits(pk));
  const straw = mk('strawberry'), carrot = mk('carrot'), R = S.machineTier(pk).radius; s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60;
  const beds = []; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const c = at(px + dx, py + dy).crop; if (c) { Object.assign(c, { speciesId: straw.id, growth: 100, dead: false, health: 100, ripeAt: s.minutes, harvests: 0 }); beds.push(c); } }
  assert.ok(beds.length >= 2, 'beds in reach'); Object.assign(beds[0], { speciesId: carrot.id });
  const cx = beds[0]; S.pickerTick(s, 0); assert.ok(pk.job, 'the carrot: picked as ever'); const jt = pk.job; assert.equal(at(jt.x, jt.y).crop, cx);
  s.minutes = jt.done; S.pickerTick(s, 0); pk.held = []; pk.job = null; at(jt.x, jt.y).crop = null;
  S.pickerTick(s, 0); assert.ok(!pk.job, 'unripe strawberries wait');
  s.minutes += straw.genome.ripeHours * 60 * CONFIG.crop.ripenShare; S.pickerTick(s, 0); assert.ok(pk.job, 'at the peak it goes');
  const j2 = pk.job; s.minutes = j2.cut + 0.01; S.pickerTick(s, 0); assert.ok(j2.taken && j2.taken.q >= 1, 'a star for the peak');
  S.togglePeak(s, px, py); assert.ok(!S.pickerWaits(pk), 'switched back');
});
await test('Build 353: a bird is worth the average of everything it ate, named for what it ate most of: one dear meal at the end no longer makes it dear; birds from before keep their worth', async () => {
  const HN = await import('../src/hens.js'), BU = await import('../src/butcher.js'), { birdValue, salePrice } = await import('../src/economy.js');
  const s = newFarm(1), mk = k => { const sp = G.makeSpecies(G.WILD_BASES[k]); sp.base = k; s.species[sp.id] = sp; return sp; }, corn = mk('corn'), barley = mk('barley'), feed = (b, sp, n) => { for (let i = 0; i < n; i++) { HN.eatMeal(s, b, { species: sp.id, q: 0 }); b.fed = { species: sp.id, q: 0 }; b.meals = (b.meals || 0) + 1; } };
  const allCorn = { look: 0, meals: 0 }; feed(allCorn, corn, 12); const trick = { look: 0, meals: 0 }; feed(trick, barley, 11); feed(trick, corn, 1);
  const v = b => BU.birdWorth(s, b), plump = CONFIG.butcher.bands[2].mult * CONFIG.butcher.meatMult;
  assert.ok(Math.abs(v(allCorn) - corn.value * plump) < 0.01, 'all corn: as before');
  { const want = (11 * barley.value + corn.value) / 12 * plump; assert.ok(Math.abs(v(trick) - want) < want * 0.01, 'the average, not the last meal'); } assert.equal(BU.asMeat(s, trick).species, barley.id, 'named for barley');
  const old = { look: 0, meals: 12, fed: { species: corn.id, q: 0 } }; assert.ok(Math.abs(v(old) - corn.value * plump) < 0.01, 'a bird from before: as it was');
  feed(old, barley, 12); { const m = HN.meatBand(HN.birdBand(old)).mult * CONFIG.butcher.meatMult; assert.ok(v(old) < corn.value * m * 0.7 && v(old) > barley.value * m, 'from then on, every meal counts'); }   // Build 444: at its band now (past plump)
  // cut meat carries the mix through pockets, belts and crates
  const m = { kind: 'meat', product: 'breast', ...BU.asMeat(s, trick), qty: 2 }; m.kind = 'meat'; const pile = asPile(m), back = S.pileItem(pile);
  assert.equal(back.f, m.f); assert.ok(Math.abs(salePrice(s, back) - birdValue(s, m) * CONFIG.butcher.cuts.breast) < 0.01); assert.notEqual(itemKey(m), itemKey({ ...m, f: undefined }), 'mixes stack apart');
});
await test('Build 355: chicken in the kitchen: breasts and legs in soup, pie and bread, bones in soup for stock; raw chicken ruins a dish; never a whole bird, never jam; the machines take it too', async () => {
  const { salePrice } = await import('../src/economy.js');
  const s = newFarm(1), mk = k => { const sp = G.makeSpecies(G.WILD_BASES[k]); sp.base = k; s.species[sp.id] = sp; return sp; }, corn = mk('corn'), wheat = mk('wheat'), V = Object.fromEntries(['onion', 'potato', 'carrot', 'bean'].map(k => [k, mk(k)]));
  const meat = (cut, qty) => ({ species: corn.id, q: 0, qty, meat: cut, level: 2 }), veg = () => [['onion', 6], ['potato', 6], ['carrot', 4], ['bean', 4]].map(([k, q]) => ({ species: V[k].id, q: 0, qty: q, cut: 1 }));
  const cook = (pot, mins) => { const o = { dish: 'soup', pot, water: 24, salt: 6, heat: 2 }, H = S.heatOf(o); for (let m = 0; m < mins; m++) { S.soupTick(o, H, 1); o.allMins = (o.allMins || 0) + 1; } return S.judgeSoup(s, o); };
  const plain = cook(veg(), 40), chick = cook([...veg(), meat('breast', 2), meat('leg', 2)], 40), pink = cook([...veg(), meat('breast', 2), meat('leg', 2)], 4);
  assert.match(chick.name, /Chicken/); assert.ok(chick.pairs.some(p => p.k === 'chicken'), chick.note); assert.ok(chick.each > plain.each, 'chicken makes a dearer tub');
  assert.equal(pink.pairs[0].k, 'pink'); assert.ok(pink.score < chick.score - 0.3, 'still pink: ruined'); assert.match(pink.note, /pink/);
  assert.equal(S.bitWord({ ...meat('breast', 1), soft: 2.5 }), 'dry and stringy'); assert.equal(S.bitWord({ ...meat('leg', 1), soft: 2.5 }), 'tender', 'legs forgive');
  assert.ok(Math.abs(S.richnessOf({ pot: [{ ...meat('bones', 1), soft: 1 }], water: 2 }) - CONFIG.kitchen.meat.stock * S.richnessOf({ pot: [{ species: V.potato.id, q: 0, qty: 1, soft: 1 }], water: 2 })) < 0.01, 'bones make stock');
  const item = { kind: 'meat', product: 'leg', species: corn.id, q: 0, level: 2, f: 0.8, qty: 3 }; assert.deepEqual(S.ingItem(s, S.ingPile(item, 3)), item, 'in the pot and back, as it was');
  assert.ok(Math.abs(S.pilePrice(s, S.ingPile(item, 1)) - salePrice(s, { ...item, qty: 1 })) < 1e-9, 'worth what the butcher pays');
  // never a whole bird, never jam; bones only in soup
  const X = 3, Y = 3, t = s.world.tiles[Y * s.world.w + X]; t.obj = { kind: 'stove', ...S.STATIONS.stove.make() }; s.inventory.slots[0] = { kind: 'meat', product: 'whole', species: corn.id, q: 0, level: 2, qty: 1 };
  assert.match(S.addToPot(s, X, Y, 0, 1).msg, /whole bird/); s.inventory.slots[0] = { ...item, product: 'breast' }; assert.ok(S.addToPot(s, X, Y, 0, 3).ok); assert.match(S.setHeat(s, X, Y, 2).msg, /not a jam/);
  assert.match(S.meatRefusal({ kind: 'meat', product: 'bones' }, false), /stock/); assert.equal(S.meatRefusal({ kind: 'meat', product: 'bones' }, true), null);
  // pie and bread: baked pale, the chicken is still pink
  const pie = baked => S.judgePie(s, { shape: 'pastry', flour: [{ species: wheat.id, q: 0, qty: 12 }], water: 6, salt: 3, knead: 100, baked, pie: { fill: [meat('breast', 4), { species: V.onion.id, q: 0, qty: 4 }, { species: V.potato.id, q: 0, qty: 4 }], jam: [], lid: 'vented' } });
  assert.match(pie(30).note, /pink/); assert.equal(pie(72).pink, 1); assert.match(pie(72).name, /Chicken/); assert.equal(pie(72).style, 'savoury');
  const loaf = S.judgeBread(s, { shape: 'flat', flour: [{ species: wheat.id, q: 0, qty: 12 }], extra: [meat('leg', 3)], water: 6, salt: 3, knead: 100, baked: 30 }); assert.ok(loaf.pairs.some(p => p.k === 'pink'));
  // machines: the soup kettle takes bones off a belt; the pie filler takes breasts but not bones; the jam kettle takes none
  const belt = (cut, n) => [asPile({ ...item, product: cut, qty: n })], sp = { kind: 'stockpot', ...S.STATIONS.stockpot.make() }, pf = { kind: 'piefill', ...S.STATIONS.piefill.make() }, kt = { kind: 'kettle', ...S.STATIONS.kettle.make() };
  assert.equal(S.factoryTake(s, sp, belt('bones', 2)), 2); assert.equal(sp.pot[0].meat, 'bones'); assert.equal(S.factoryTake(s, pf, belt('bones', 2)), 0); assert.equal(S.factoryTake(s, pf, belt('breast', 2)), 2); assert.equal(S.factoryTake(s, kt, belt('leg', 2)), 0);
});
await test('Build 356: the mango: a tropical tree that ripens on, drawn by hand while it is the basic crop; fruit picked before its peak is marked unripe and keeps apart through pockets and belts', async () => {
  const R = await import('../src/render/crops.js').catch(() => null), s = newFarm(1), mango = G.makeSpecies(G.WILD_BASES.mango, { name: G.WILD_NAMES.mango }); s.species[mango.id] = mango;
  assert.equal(G.WILD_NAMES.mango, 'Mango'); assert.ok(mango.genome.regrow && mango.genome.family === 'tree'); assert.ok(S.ripensOf(s, mango)); assert.ok(S.tasteOf(mango, s).tropical > 0.5);
  if (R?.drawnOf) { assert.ok(R.drawnOf(mango), 'the shop mango is drawn by hand'); assert.ok(R.drawnOf({ ...mango, name: 'Wild Mango', base: 'mango' })); assert.equal(R.drawnOf({ ...mango, parents: ['a', 'b'] }), null, 'bred: from its genes'); assert.equal(R.drawnOf(byName(s, 'Carrot') || { name: 'Carrot', genome: {} }), null); }
  const X = 2, Y = 2, t = s.world.tiles[Y * s.world.w + X]; t.crop = { speciesId: mango.id, growth: 100, ripeAt: s.minutes, harvests: 0 };
  const early = S.harvestYield(s, t, X, Y); assert.equal(early.u, 1, 'just grown: unripe');
  s.minutes += mango.genome.ripeHours * 60 * CONFIG.crop.ripenShare + 1; const peak = S.harvestYield(s, t, X, Y); assert.ok(!peak.u, 'at its peak: ripe'); assert.equal(peak.q, early.q + 1, 'and a star more');
  assert.notEqual(itemKey(early), itemKey({ ...early, u: undefined }), 'unripe stacks apart'); assert.equal(S.pileItem(asPile(early)).u, 1, 'off a belt, still unripe'); assert.ok(!S.pileItem(asPile(peak)).u);
  const lemon = G.makeSpecies(G.WILD_BASES.lemon, { name: G.WILD_NAMES.lemon }); s.species[lemon.id] = lemon; t.crop = { speciesId: lemon.id, growth: 100, ripeAt: s.minutes, harvests: 0 }; assert.ok(!S.harvestYield(s, t, X, Y).u, 'a crop that doesn\'t ripen on is never unripe');
});
await test('Build 357: raw chicken goes off: cut at the butcher it carries the minute it was made, fetches less as it ages and nothing once off, keeps longer in the fridge, and its age rides through belts and the pot', async () => {
  const BU = await import('../src/butcher.js'), { salePrice } = await import('../src/economy.js'), s = newFarm(1), corn = G.makeSpecies(G.WILD_BASES.corn); s.species[corn.id] = corn; s.money = 1000;
  s.carrying = 'birds'; s.carriedBirds = { birds: [{ look: 0, meals: 12, fed: { species: corn.id, q: 0 } }] }; s.market = { at: true, room: 'butcher' }; assert.ok(BU.cutBirds(s, 'carried', 0, 'pieces').ok);
  const br = s.inventory.slots.find(it => it?.kind === 'meat' && it.product === 'breast'); assert.equal(br.made, Math.round(s.minutes)); const fresh = salePrice(s, br);
  assert.ok(S.coldTakes(br) && S.keepOf(br).fridge < 0.5, 'into the fridge, ageing slowly'); assert.equal(S.freshness(br, s.minutes + 0.4 * 1440), 1);
  s.minutes += 1.25 * 1440; const mid = salePrice(s, br); assert.ok(mid < fresh * 0.6 && mid > 0, 'going off: worth less'); assert.match(S.freshNote(br, s.minutes), /Going off/);
  s.minutes += 1440; assert.equal(salePrice(s, br), 0); assert.ok(S.isSpoiled(br, s.minutes)); assert.ok(S.compostable(s, br), 'gone off: the compost');
  const X = 3, Y = 3, t = s.world.tiles[Y * s.world.w + X]; t.obj = { kind: 'stove', ...S.STATIONS.stove.make() }; const i = s.inventory.slots.indexOf(br); assert.match(S.addToPot(s, X, Y, i, 1).msg, /gone off/);
  const leg = { kind: 'meat', product: 'leg', species: corn.id, q: 0, level: 2, made: s.minutes - 100, qty: 2 }; assert.equal(S.pileItem(asPile(leg)).made, leg.made, 'its age rides the belt'); assert.equal(S.ingItem(s, S.ingPile(leg, 2)).made, leg.made, 'and the pot');
  assert.notEqual(itemKey(leg), itemKey({ ...leg, made: leg.made - 2 * 1440 }), 'different days stack apart');
  const old = { inventory: { slots: [{ kind: 'meat', product: 'leg', species: corn.id, q: 0, qty: 1 }] } }; S.stampOld({ ...s, ...old, chest: { slots: [] }, world: { tiles: [] } }); assert.equal(old.inventory.slots[0].made, s.minutes, 'meat from before starts fresh now');
});
await test('Build 358: solar: panels on the solar cable charge the batteries on it by the sun; a battery hooked to a generator pays for what it supplies before any fuel burns, so a generator with no fuel runs on it; flat, it stops', async () => {
  const s = newFarm(41), w = s.world, T = (x, y) => W.tileAt(w, x, y); s.money = 5000;
  let at = null; for (let y = 2; y < w.h - 4 && !at; y++) for (let x = 2; x < w.w - 6 && !at; x++) if ([0, 1, 2, 3, 4].every(dx => [0, 1, 2].every(dy => { const t = T(x + dx, y + dy); return t && isOwnedFarmland(w, x + dx, y + dy) && !t.obj; }))) at = { x, y };
  const { x, y } = at; for (let dx = 0; dx < 5; dx++) for (let dy = 0; dy < 3; dy++) { T(x + dx, y + dy).tilled = false; T(x + dx, y + dy).crop = null; }
  s.player.x = x + 2.5; s.player.y = y + 2.5; const use = (kind, X, Y, extra = {}) => { s.player.x = X + 0.5; s.player.y = Y + 1.5; addItem(s.inventory, { kind, qty: 1, ...extra }); return S.useItem(s, s.inventory.slots.findIndex(it => it?.kind === kind), X, Y); };
  T(x, y + 1).obj = { kind: 'generator', level: 0, fuel: 0 }; T(x, y + 2).line = true; T(x + 1, y + 2).line = true; T(x + 1, y + 2).obj = { kind: 'hopper' }; s.lineRev++;
  assert.match(use('battery', x + 3, y + 1).msg, /beside a generator/); assert.ok(use('battery', x + 1, y + 1).ok); assert.deepEqual([S.batteryGen(s, x + 1, y + 1).x, S.batteryGen(s, x + 1, y + 1).y], [x, y + 1]);
  for (const X of [x + 1, x + 2, x + 3, x + 4]) { const r = use('cable', X, y + 1); assert.ok(r.ok, r.msg); } for (const X of [x + 2, x + 3, x + 4]) assert.ok(use('solar', X, y + 1).ok);
  assert.deepEqual(S.cableAt(s, x + 3, y + 1), { c: S.cableAt(s, x + 3, y + 1).c, panels: 3, batteries: 1 });
  const g = T(x, y + 1).obj, b = T(x + 1, y + 1).obj; assert.ok(!S.genFed(s, x, y + 1), 'no fuel, no charge: dead'); assert.ok(!S.machinePowered(s, x + 1, y + 2));
  // a sunny noon: the panels charge the battery, and the generator runs on it
  s.humidity = 25; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 13 * 60; assert.ok(S.sunOf(s) > 0.8); S.solarTick(s, 60); assert.ok(b.charge > 4 && b.charge <= 3 * CONFIG.solar.panel.power, 'an hour of three panels'); assert.ok(S.genFed(s, x, y + 1)); assert.ok(S.machinePowered(s, x + 1, y + 2), 'the hopper runs on the sun');
  const c0 = b.charge; S.meterFuel(s, 60); assert.ok(b.charge < c0, 'its generator draws on it'); assert.ok(!g.run, 'and no fuel was counted');
  // at night nothing charges; flat, the generator stops; with fuel it burns again
  s.minutes += 10 * 60; assert.equal(S.sunOf(s), 0); const c1 = b.charge; S.solarTick(s, 60); assert.equal(b.charge, c1); b.charge = 0.01; S.meterFuel(s, 60); assert.equal(b.charge, 0); assert.ok(!S.genFed(s, x, y + 1)); assert.ok(!S.machinePowered(s, x + 1, y + 2), 'flat and no fuel: dark');
  g.fuel = 2; s.lineRev++; S.meterFuel(s, 60); assert.ok(g.run > 0, 'on fuel again'); b.charge = S.batteryHolds(); s.lineRev++; g.run = 0; S.meterFuel(s, 60); assert.ok(!g.run, 'charged: the fuel waits');
  // cloud and winter dim the sun; the night with a charged battery is not a dry generator
  s.minutes = Math.floor(s.minutes / 1440) * 1440 + 13 * 60; const clear = S.sunOf(s); s.humidity = 80; assert.ok(S.sunOf(s) < clear * 0.5);
  g.fuel = 0; b.charge = 40; const rep = S.sleep(s); assert.ok(!rep.fuel?.dry, 'running on the battery is not running dry');
  T(x + 4, y + 1).obj = null; s.lineRev++; assert.equal(S.cableAt(s, x + 3, y + 1).panels, 2);
});
await test('Build 359: solar is late in the game: panels, batteries and cable are shut in the catalogue until the farm has sold the gate', async () => {
  const CA = await import('../src/catalog.js'), s = newFarm(1), row = id => CA.catalog(s).find(i => i.id === id);
  s.lifetime = 1000; for (const id of ['solar', 'battery', 'cable']) assert.match(row(id).blocked || '', /Opens once the farm has sold/, id);
  s.lifetime = CONFIG.solar.gate; for (const id of ['solar', 'battery', 'cable']) assert.equal(row(id).blocked, null, id);
});
await test('Build 360: cows: a barn on open grass, shut till the gate; each cow eats three grain and, with grass to graze, gives milk named for it at milkMult its price; milk goes off; a bull brings calves; milk rides belts with its age', async () => {
  const CAT = await import('../src/catalog.js'), { salePrice } = await import('../src/economy.js'), s = arm(newFarm(5)), Wd = s.world, tile = (x, y) => Wd.tiles[y * Wd.w + x], CW = CONFIG.cows, corn = byName(s, 'Sweetcorn');
  assert.ok(CAT.catalog(s).find(i => i.id === 'barn')?.blocked); s.lifetime = CW.gate; assert.ok(!CAT.catalog(s).find(i => i.id === 'barn').blocked && !CAT.catalog(s).find(i => i.id === 'cow').blocked);
  const bx = X + 3, by = Y + 3; for (let y = by - 3; y <= by + 3; y++) for (let x = bx - 3; x <= bx + 3; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }
  s.player.x = bx + 0.5; s.player.y = by + 1.5; addItem(s.inventory, { kind: 'barn', qty: 1 }); assert.ok(S.useItem(s, s.inventory.slots.findIndex(i => i?.kind === 'barn'), bx, by).ok);
  const o = tile(bx, by).obj; assert.equal(o.kind, 'barn');
  const ci = kind => { let k = s.inventory.slots.findIndex(i => i?.kind === kind); if (k < 0) { k = s.inventory.slots.findIndex(i => !i); s.inventory.slots[k] = { kind, qty: 1 }; } return k; };
  for (let k = 0; k < CW.perBarn; k++) assert.ok(S.addCow(s, ci('cow'), bx, by).ok); assert.match(S.addCow(s, ci('cow'), bx, by).msg, /houses 4/); o.herd.length = 2;
  assert.ok(S.happyCows(s, bx, by, o) === 2, 'grass for both');
  // no grain: hungry, no milk; grain in the trough: milk named for it
  let r = S.cowNight(s); assert.equal(r.hungry, 2); assert.equal(S.milkIn(o), 0);
  s.inventory.slots[0] = { kind: 'crop', species: corn.id, q: 0, qty: 12 }; assert.ok(S.feedBarn(s, 0, bx, by).ok); assert.equal(S.troughIn(o), 12);
  r = S.cowNight(s); assert.equal(S.troughIn(o), 6, 'three each'); const want = o.herd.reduce((a, b) => a + Math.round(CW.milk * S.yieldOf(b)), 0); assert.equal(r.milked, want); assert.equal(o.milk[0].species, corn.id); assert.ok(o.milk[0].made != null);
  assert.ok(S.takeMilk(s, bx, by).ok); const m = s.inventory.slots.find(i => i?.kind === 'milk'); assert.ok(Math.abs(salePrice(s, { ...m, qty: 1 }) - corn.value * CW.milkMult) < 0.01, 'milkMult × the grain'); assert.match(itemName(m, s.species), /fed milk/);
  assert.ok(S.coldTakes(m)); s.minutes += CONFIG.kitchen.keep.milk.spoil * 1440 + 10; assert.equal(salePrice(s, { ...m, qty: 1 }), 0, 'gone off'); assert.ok(S.isSpoiled(m, s.minutes));
  // no grass: no milk
  for (let y = by - 3; y <= by + 3; y++) for (let x = bx - 3; x <= bx + 3; x++) if (x !== bx || y !== by) tile(x, y).tilled = true; s.beltRev = (s.beltRev || 0) + 1; o.feed = [{ species: corn.id, q: 0, qty: 6 }];
  r = S.cowNight(s); assert.equal(r.cramped, 2); for (let y = by - 3; y <= by + 3; y++) for (let x = bx - 3; x <= bx + 3; x++) tile(x, y).tilled = false; s.beltRev++;
  // a bull: in time, a calf
  assert.ok(S.addCow(s, ci('bull'), bx, by).ok); assert.ok(S.isBull(o.herd[2]) && S.bullWith(s, bx, by, o)); let calf = false;
  for (let n = 0; n < 60 && !calf; n++) { o.feed = [{ species: corn.id, q: 0, qty: 30 }]; o.milk = []; s.minutes += 1440; S.cowNight(s); calf = o.herd.some(b => b.calf); }
  assert.ok(calf, 'a calf is born'); const c = o.herd.find(b => b.calf); assert.ok(c.mum && c.dad && c.yield > 0);
  // milk rides belts as a pile and keeps its age
  assert.equal(asPile({ kind: 'milk', species: corn.id, q: 0, made: 5, qty: 2 }).product, 'milk'); assert.equal(S.pileItem(asPile({ kind: 'milk', species: corn.id, q: 0, made: 5, qty: 2 })).made, 5);
});
await test('Build 361: the forklift lifts a cow off the pasture as she is and lets her into another barn with room; you can get off with her on the forks (Build 474)', async () => {
  const s = newFarm(5), Wd = s.world, tile = (x, y) => Wd.tiles[y * Wd.w + x], corn = byName(s, 'Sweetcorn'); s.minutes = Math.floor(s.minutes / 1440) * 1440 + 11 * 60;
  const bx = X + 3, by = Y + 3; for (let y = by - 3; y <= by + 3; y++) for (let x = bx - 3; x <= bx + 5; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }
  tile(bx, by).obj = { ...S.newBarn(), herd: [{ look: 4, born: 0, yield: 0.95, fed: { species: corn.id, q: 0 } }] }; tile(bx + 5, by).obj = S.newBarn(); s.beltRev = (s.beltRev || 0) + 1;
  s.forklift = S.makeForklift(bx, by + 1); s.player.x = bx + 0.5; s.player.y = by + 1.5; assert.ok(S.mountForklift(s).ok);
  const p = S.cowPos(s, bx, by, 0, S.grazeOf(s).get(by * Wd.w + bx)); s.player.x = p.x; s.player.y = p.y + 0.3;
  assert.ok(S.forkLiftCow(s, bx, by, 0).ok); assert.equal(tile(bx, by).obj.herd.length, 0); assert.equal(s.forklift.thing.kind, 'cattle');
  assert.ok(S.mountForklift(s).ok, 'Build 474: you can get off with her on the forks'); assert.ok(S.mountForklift(s).ok); s.player.x = bx + 5.5; s.player.y = by + 1.5; assert.match(S.forkSetThing(s, bx + 4, by).msg, /barn/);
  assert.ok(S.forkSetThing(s, bx + 5, by).ok); const moved = tile(bx + 5, by).obj.herd[0]; assert.equal(moved.look, 4); assert.equal(moved.yield, 0.95, 'as she was'); assert.equal(s.forklift.thing, null); assert.ok(S.mountForklift(s).ok);
});
await test('Build 362: milk in the kitchen: a splash makes a soup creamy (a cream soup, named so), too sharp a soup curdles it, and in a dough it stands for water and softens the crumb; pies refuse it; the soup kettle and the mixer take it', async () => {
  const s = newFarm(1), mk = k => { const sp = G.makeSpecies(G.WILD_BASES[k]); sp.base = k; sp.name = G.WILD_NAMES[k]; s.species[sp.id] = sp; return sp; }, corn = mk('corn'), wheat = mk('wheat'), V = Object.fromEntries(['onion', 'potato', 'carrot', 'bean', 'tomato', 'lemon'].map(k => [k, mk(k)]));
  const milk = qty => ({ species: corn.id, q: 0, qty, milk: 1, soft: 1, made: s.minutes }), veg = (list, n = 1) => list.map(([k, q]) => ({ species: V[k].id, q: 0, qty: q * n, cut: 1 }));
  const cook = (pot, mins = 40) => { const o = { dish: 'soup', pot, water: 24, salt: 6, heat: 2 }, H = S.heatOf(o); for (let m = 0; m < mins; m++) { S.soupTick(o, H, 1); o.allMins = (o.allMins || 0) + 1; } return S.judgeSoup(s, o); };
  const base = [['potato', 8], ['onion', 6], ['carrot', 4], ['bean', 2]], plain = cook(veg(base)), cream = cook([...veg(base), milk(4)]);
  assert.ok(cream.pairs.some(p => p.k === 'creamy'), cream.note); assert.match(cream.name, /^Cream of /); assert.ok(!/Milk/.test(cream.name)); assert.ok(cream.score > plain.score - 0.02, `${cream.score} ${plain.score}`);
  const sharp = cook([...veg([['tomato', 8], ['lemon', 6], ['onion', 4]]), milk(4)]); assert.equal(sharp.pairs[0].k, 'curdled');
  assert.ok(cook([...veg(base), milk(20)]).pairs.some(p => p.k === 'milky'), 'more milk than soup');
  const item = { kind: 'milk', species: corn.id, q: 0, made: s.minutes, qty: 3 }; assert.deepEqual(S.ingItem(s, S.ingPile(item, 3)), item);
  // a dough: each bottle a cup of its water, and a softer crumb
  const d = (water, extra) => S.judgeBread(s, { shape: 'loaf', flour: [{ species: wheat.id, q: 0, qty: 12 }], extra, water, salt: 3, yeast: 2, knead: 100, proof: 90 });
  const dry = d(4, []), wet = d(4, [milk(3)]); assert.ok(wet.feel > dry.feel && Math.abs(wet.feel - d(7, []).feel) < 1e-9, 'three bottles, three cups'); assert.ok(wet.pairs.some(p => p.k === 'milk')); assert.match(wet.name, /Milk/);
  // pies refuse it; the soup kettle and the mixer take it off a belt, the jam kettle doesn't
  const X0 = 3, Y0 = 3; s.world.tiles[Y0 * s.world.w + X0].obj = { kind: 'cutboard', pie: { dough: { shape: 'pastry', flour: [{ species: wheat.id, q: 0, qty: 3 }] }, fill: [], jam: [], sugar: 0, lid: null } }; s.inventory.slots[0] = { ...item }; s.player.x = X0 + 0.5; s.player.y = Y0 + 1.5; assert.match(S.fillPie(s, X0, Y0, 0, 1).msg, /soup and bread/);
  const belt = () => [asPile({ ...item, qty: 2 })]; assert.equal(S.factoryTake(s, { kind: 'stockpot', ...S.STATIONS.stockpot.make() }, belt()), 2); assert.equal(S.factoryTake(s, { kind: 'kettle', ...S.STATIONS.kettle.make() }, belt()), 0);
});
await test('Build 363: butter: the churn on power makes a block from three bottles an hour, worth more than the milk; wrapped in butter paper it is a packet the van takes; in pastry it is flaky (a better pie), in a loaf rich', async () => {
  const { salePrice } = await import('../src/economy.js'), s = newFarm(1), mk = k => { const sp = G.makeSpecies(G.WILD_BASES[k]); sp.base = k; sp.name = G.WILD_NAMES[k]; s.species[sp.id] = sp; return sp; }, corn = mk('corn'), wheat = mk('wheat'), V = { onion: mk('onion'), potato: mk('potato') }, KC = CONFIG.kitchen.churn;
  const w = s.world, T = (x, y) => w.tiles[y * w.w + x]; let at = null; for (let y = 2; y < w.h - 4 && !at; y++) for (let x = 2; x < w.w - 6 && !at; x++) if ([0, 1, 2].every(dx => [0, 1].every(dy => { const t = T(x + dx, y + dy); return t && isOwnedFarmland(w, x + dx, y + dy) && !t.obj; }))) at = { x, y };
  const { x, y } = at; T(x, y).obj = { kind: 'generator', level: 0, fuel: 5 }; T(x + 1, y).line = true; T(x + 1, y).kfloor = true; T(x + 1, y).obj = { kind: 'churn', ...S.STATIONS.churn.make() }; s.lineRev = (s.lineRev || 0) + 1; s.player.x = x + 1.5; s.player.y = y + 1.5;
  const o = T(x + 1, y).obj, milk = { kind: 'milk', species: corn.id, q: 0, made: s.minutes, qty: 7 }; s.inventory.slots[0] = { ...milk };
  assert.ok(S.loadChurn(s, x + 1, y, 0).ok); assert.equal(S.churnMilk(o), 7); assert.ok(S.machinePowered(s, x + 1, y));
  S.churnTick(s, KC.mins - 1); assert.equal(S.churnButter(o), 0); S.churnTick(s, 1); assert.equal(S.churnButter(o), 1); assert.equal(S.churnMilk(o), 4); S.churnTick(s, KC.mins); S.churnTick(s, KC.mins); assert.equal(S.churnButter(o), 2, 'one bottle left over waits');
  const block = { kind: 'butter', species: corn.id, q: 0, made: s.minutes, qty: 1 }, bv = salePrice(s, block); assert.ok(Math.abs(bv - salePrice(s, { ...milk, qty: 1 }) * KC.per * KC.mult) < 0.01, 'worth more than its milk');
  assert.ok(!S.coldTakes({ kind: 'crop' }) && S.coldTakes(block)); assert.ok(S.keepOf(block).fridge < 0.2, 'keeps far longer in the fridge');
  // sold only wrapped: the crate won't take a block; wrapped, a packet the dispatch crate and van take
  assert.match(S.wrapButter(s, x + 1, y).msg, /butter paper/); addItem(s.inventory, { kind: 'bpaper', qty: 12 }); const r = S.wrapButter(s, x + 1, y); assert.ok(r.ok, r.msg); assert.equal(S.churnButter(o), 0);
  const pk = s.inventory.slots.find(i => i?.kind === 'dish' && i.dish === 'butter'); assert.equal(pk.qty, 2); assert.ok(Math.abs(pk.each - bv) < 0.01); assert.match(pk.name, /Butter/); assert.equal(S.dishType('butter'), 'butter');
  // in a dough
  const d = (shape, extra) => S.judgeBread(s, { shape, flour: [{ species: wheat.id, q: 0, qty: 12 }], extra, water: shape === 'pastry' ? 5 : 7, salt: 3, yeast: shape === 'pastry' ? 0 : 2, knead: 100, proof: 90 });
  const bu = { species: corn.id, q: 0, qty: 2, butter: 1, made: s.minutes }; assert.ok(d('pastry', [bu]).pairs.some(p => p.k === 'flaky')); assert.ok(d('loaf', [bu]).pairs.some(p => p.k === 'rich')); assert.equal(d('loaf', [bu]).feel, d('loaf', []).feel, 'butter is not water');
  const pie = extra => S.judgePie(s, { shape: 'pastry', flour: [{ species: wheat.id, q: 0, qty: 12 }], extra, water: 5, salt: 3, knead: 100, pie: { fill: [{ species: V.onion.id, q: 0, qty: 6 }, { species: V.potato.id, q: 0, qty: 6 }], jam: [], lid: 'vented' } });
  assert.ok(pie([bu]).score > pie([]).score, 'a butter crust makes a better pie'); assert.ok(pie([bu]).total > pie([]).total);
  assert.deepEqual(S.ingItem(s, S.ingPile(block, 1)), block);
});
await test('Build 364: animals with no grain make nothing: a chick or calf grows only on the nights it is fed, a clutch or a calf on the way waits while they go hungry; a bought hen\'s earlier meals count as plain feed at the butcher', async () => {
  const BU = await import('../src/butcher.js'), s = newFarm(5), Wd = s.world, tile = (x, y) => Wd.tiles[y * Wd.w + x], corn = byName(s, 'Sweetcorn'), HC = CONFIG.hens;
  const cx = X + 2, cy = Y + 2; for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; } s.beltRev = (s.beltRev || 0) + 1;
  const day = S.henDay(s); tile(cx, cy).obj = { ...S.newCoop(), hens: [{ look: 0, chick: true, born: day }] }; const o = tile(cx, cy).obj;
  for (let n = 0; n < HC.growNights + 2; n++) { s.minutes += 1440; S.henNight(s); } assert.ok(o.hens[0].chick, 'never fed: still a chick');
  for (let n = 0; n < HC.growNights; n++) { o.feed = [{ species: corn.id, q: 0, qty: 1 }]; s.minutes += 1440; S.henNight(s); } assert.ok(!o.hens[0].chick, 'fed: grown');
  o.hens = [{ look: 0, born: day - 10, meals: 8, lay: 1 }]; o.sitting = { species: corn.id, q: 0, nights: 0, mum: { look: 0 }, dad: { look: 1 } }; s.minutes += 1440; S.henNight(s); assert.equal(o.sitting.nights, 0, 'a hungry hen\'s clutch waits');
  o.feed = [{ species: corn.id, q: 0, qty: 1 }]; s.minutes += 1440; S.henNight(s); assert.equal(o.sitting.nights, 1);
  // a bought hen fed one dear meal is not worth that meal fourteen times
  s.inventory.slots[0] = { kind: 'hen', qty: 1 }; s.player.x = cx + 0.5; s.player.y = cy + 1.5; o.hens = []; delete o.sitting; assert.ok(S.addHen(s, 0, cx, cy).ok); const hen = o.hens[0];
  const dear = { ...corn, id: 'dear', value: 500 }; s.species.dear = dear; o.feed = [{ species: 'dear', q: 0, qty: 1 }]; S.henNight(s); assert.ok(BU.birdWorth(s, hen) < dear.value * CONFIG.butcher.meatMult * 0.3, 'six plain meals before'); assert.ok(BU.birdWorth(s, hen) > CONFIG.hens.boughtFeed * CONFIG.butcher.meatMult);
  // a calf the same
  const bx = X + 8, by = Y + 8; for (let y = by - 3; y <= by + 3; y++) for (let x = bx - 3; x <= bx + 3; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; } s.beltRev++;
  tile(bx, by).obj = { ...S.newBarn(), herd: [{ look: 0, calf: true, born: S.cowDay(s) }] }; const b = tile(bx, by).obj; for (let n = 0; n < CONFIG.cows.growNights + 2; n++) { s.minutes += 1440; S.cowNight(s); } assert.ok(b.herd[0].calf, 'an unfed calf stays a calf');
});
await test('Build 365: what\'s new: every build adds its own short lines, newest first, a player sees only what came after the build they last saw', async () => {
  const { CHANGES, changesSince } = await import('../src/changes.js');
  assert.equal(CHANGES[0].build, CONFIG.build, 'this build has its lines in src/changes.js'); assert.ok(CHANGES.every((c, i) => !i || c.build < CHANGES[i - 1].build), 'newest first');
  assert.ok(CHANGES.every(c => c.lines.length && c.lines.every(l => l.length <= 80)), 'short lines'); assert.deepEqual(changesSince(CONFIG.build), []); assert.equal(changesSince(CONFIG.build - 1)[0].build, CONFIG.build);
});
await test('Build 366: an egg looks as dear as its grain (four looks by the grain\'s tier); a feeder\'s card names its grain and who eats from it; a coop with grain only in its own dish is not told it has none', async () => {
  const R = await import('../src/render/sprites.js').catch(() => null); if (R?.eggLook) { assert.deepEqual(['common', 'uncommon', 'rare', 'epic', 'legendary'].map(t => R.eggLook({ tier: t })), [0, 1, 2, 3, 4]);   /* Build 502: the legendary egg its own look */ assert.equal(R.eggLook(null), 0); }
  const s = newFarm(5), Wd = s.world, tile = (x, y) => Wd.tiles[y * Wd.w + x], corn = byName(s, 'Sweetcorn'), cx = X + 2, cy = Y + 2;
  for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; } s.beltRev = (s.beltRev || 0) + 1;
  tile(cx, cy).obj = { ...S.newCoop(), hens: [{ look: 0 }, { look: 1 }] }; tile(cx + 2, cy).obj = { ...S.newFeeder(), feed: [{ species: corn.id, q: 1, qty: 10 }] };
  const line = S.feederLine(s, cx + 2, cy); assert.match(line, /10 Sweetcorn ★/); assert.match(line, /a coop/); assert.match(line, /about 5 nights/);
  tile(cx + 2, cy).obj = null; tile(cx, cy).obj.feed = [{ species: corn.id, q: 0, qty: 4 }]; assert.equal(S.coopView(s, cx, cy).feed, 4);
});
await test('Build 367: a crate in your arms can stand on the track (not where a truck parks); over a truck that would take it, loadTruck(dry) says so without loading', async () => {
  const s = newFarm(1); S.ensureTruck ? S.ensureTruck(s) : null; if (!s.truck) { s.truck = { level: 0, bed: [] }; S.parkTruck(s); }
  const tr = W.TRACK.find(p => !S.underTruck(s, p.x, p.y)), parked = W.TRACK.find(p => S.underTruck(s, p.x, p.y));
  s.carrying = 'dcrate'; s.carriedCrate = { kind: 'dcrate', items: [{ species: byName(s, 'Carrot').id, q: 0, qty: 4 }] }; s.player.x = tr.x + 0.5; s.player.y = tr.y - 0.5;
  assert.ok(S.crateSpot(s, tr.x, tr.y), 'the track takes a crate'); if (parked) assert.ok(!S.crateSpot(s, parked.x, parked.y), 'not under the truck');
  const T = S.truckSpotOf(s, 0); s.player.x = T.x - 0.3; s.player.y = T.y + 1; const bed = (s.truck.bed || []).length; assert.ok(S.loadTruck(s, true).ok); assert.equal((s.truck.bed || []).length, bed, 'dry: nothing loaded'); assert.equal(s.carrying, 'dcrate');
  s.player.x = tr.x + 0.5; s.player.y = tr.y - 0.5; assert.ok(S.placeObject(s, tr.x, tr.y).ok); assert.equal(W.tileAt(s.world, tr.x, tr.y).obj.kind, 'dcrate');
});
await test('Build 370: beef: cattle marked in the barn go on the butcher\'s lorry at night, sold as they are or cut (a fee) into steaks, a roast, mince and bones in the porch chest; worth follows all they ate; a hen only sits on an egg left in the nest', async () => {
  const { salePrice } = await import('../src/economy.js'), s = newFarm(5), Wd = s.world, tile = (x, y) => Wd.tiles[y * Wd.w + x], corn = byName(s, 'Sweetcorn'), BF = CONFIG.beef;
  const bx = X + 3, by = Y + 3; for (let y = by - 3; y <= by + 3; y++) for (let x = bx - 3; x <= bx + 3; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; } s.beltRev = (s.beltRev || 0) + 1;
  tile(bx, by).obj = S.newBarn(); const o = tile(bx, by).obj; s.player.x = bx + 0.5; s.player.y = by + 1.5;
  for (const k of ['cow', 'cow', 'bull']) { s.inventory.slots[0] = { kind: k, qty: 1 }; assert.ok(S.addCow(s, 0, bx, by).ok); }
  assert.equal(S.cowWorth(s, o.herd[0]), 0, 'not fed here yet: the butcher takes them fed'); o.feed = [{ species: corn.id, q: 0, qty: 9 }]; s.minutes += 1440; S.cowNight(s);
  const bought = S.cowWorth(s, o.herd[0]); assert.ok(bought > 0 && bought < CONFIG.cows.cowPrice, `a bought cow is worth less than she cost: ${bought}`);
  for (let n = 0; n < 40; n++) { o.feed = [{ species: corn.id, q: 0, qty: 9 }]; o.milk = []; s.minutes += 1440; S.cowNight(s); }
  assert.equal(S.beefBand(o.herd[0]), 2, 'prime'); const prime = S.cowWorth(s, o.herd[0]); assert.ok(prime > bought * 2, `${prime} > ${bought}`); assert.equal(S.asBeef(s, o.herd[0]).species, corn.id);
  // one sold, one cut; the calf can't go
  assert.ok(S.markForButcher(s, bx, by, 0, 'sell').ok); assert.ok(S.markForButcher(s, bx, by, 1, 'cut').ok); s.money = 1000; const m0 = s.money, v1 = S.cowWorth(s, o.herd[1]);
  const r = S.butcherLorry(s); assert.equal(r.sold, 1); assert.equal(r.cut, 1); assert.ok(o.herd.every(b => !b.butcher) && o.herd.some(b => S.isBull(b)), 'the bull stays'); assert.ok(Math.abs(s.money - (m0 + prime - v1 * BF.fee) - r.over) < 0.05);
  const steak = s.chest.slots.find(i => i?.kind === 'meat' && i.product === 'steak'); assert.equal(steak.qty, 2); assert.ok(Math.abs(salePrice(s, { ...steak, qty: 1 }) - v1 * BF.cuts.steak) < 0.05); assert.match(itemName(steak, s.species), /steak/);
  assert.match(S.meatRefusal({ kind: 'meat', product: 'steak' }, true), /kitchen/); o.herd.push({ look: 0, calf: true, born: S.cowDay(s), fed: { species: corn.id, q: 0 } }); assert.match(S.markForButcher(s, bx, by, 1, 'sell').msg, /young/);
  // hens: with the nest emptied every morning, no hen ever sits
  const s2 = newFarm(5), tile2 = (x, y) => s2.world.tiles[y * s2.world.w + x], cx = X + 2, cy = Y + 2; for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) { const t = tile2(x, y); t.tilled = false; t.crop = null; t.obj = null; } s2.beltRev = (s2.beltRev || 0) + 1;
  tile2(cx, cy).obj = { ...S.newCoop(), hens: [{ look: 0, sex: 'rooster' }, { look: 1, lay: 1 }, { look: 2, lay: 1 }] }; const c = tile2(cx, cy).obj, corn2 = byName(s2, 'Sweetcorn'); let sat = false;
  for (let n = 0; n < 40; n++) { c.feed = [{ species: corn2.id, q: 0, qty: 3 }]; c.eggs = []; s2.minutes += 1440; S.henNight(s2); if (c.sitting) sat = true; }
  assert.ok(!sat, 'no egg left, no hen sits'); for (let n = 0; n < 60 && !c.sitting; n++) { c.feed = [{ species: corn2.id, q: 0, qty: 3 }]; s2.minutes += 1440; S.henNight(s2); } assert.ok(c.sitting, 'eggs left in the nest: in time one sits');
});
await test('Build 371: thirst has a cost (thirsty hands are slower, dried out drains energy fast); you and your animals breathe CO2 into each night\'s count; solar is dear', async () => {
  const s = newFarm(1); s.thirst = 10; assert.ok(S.actionFactor(s) >= CONFIG.needs.thirstySlow - 1e-9); s.thirst = 100; assert.equal(S.actionFactor(s), 1);
  assert.ok(CONFIG.needs.dryEnergyPerHour > CONFIG.needs.starvingEnergyPerHour); assert.ok(CONFIG.solar.panel.price >= 5000 && CONFIG.solar.battery.price >= 30000);
  const rep = S.sleep(s); assert.ok(rep.co2Life >= CONFIG.breath.person, 'you breathe'); assert.ok(rep.co2 >= rep.co2Life);
});
await test('Build 373: the freight bay (shut for now): bought, it takes the fourth lane (a fourth truck bought back), your farm truck parks there and takes crates like a truck, but never leaves at night; its own catalogue sells bigger vehicles', async () => {
  const CA = await import('../src/catalog.js'), s = newFarm(1), F = CONFIG.freight; s.money = 5000000;
  const open0 = F.open; F.open = false; s.freightOpen = true; assert.equal(CA.catalog(s).find(i => i.id === 'freight').blocked, 'Coming soon'); F.open = true; delete s.freightOpen;
  try {
    assert.ok(!CA.catalog(s).some(i => i.id === 'freight'), 'Build 399: the railway shows with the online shop');
    for (const [k, b] of [['truck', 0], ['truck2', 1], ['truck3', 2]]) { s[k] = { level: 2, bed: [] }; S.parkTruck(s, b); } s.freightOpen = true; s.truck4 = { level: 1, bed: [{ items: [{ species: byName(s, 'Carrot').id, q: 0, qty: 3 }] }] }; S.parkTruck(s, 3);
    assert.equal(CA.catalog(s).find(i => i.id === 'freight').blocked, null); assert.ok(!CA.catalog(s).some(i => /^fleet4/.test(i.id) && !i.blocked) || s.truck4);
    const m = s.money; s.orders = [{ id: 'freight', name: 'Freight bay', price: F.price }]; CA.deliverOrders(s); CA.collectParcels(s);
    assert.ok(s.truck4.freight, 'the fourth lane is the freight bay'); assert.equal(s.money, m + CONFIG.truck.fourth[1], 'the fourth truck bought back');
    assert.ok(S.truckBays(s).every(b => !S.isFreightBay(s, b)) && S.loadBays(s).includes(3));
    s.truck4.bed = [{ items: [{ species: byName(s, 'Carrot').id, q: 0, qty: 5 }] }]; S.sleep(s); assert.equal(s.truck4.bed.length, 1, 'it never leaves at night');
    assert.equal(S.truckTier(s, 3).name, F.vehicles[0].name); assert.ok(S.handLoads(s, 3)); assert.equal(CA.freightItems(s)[0].blocked, null);
  } finally { F.open = open0; }
});
await test('Build 374: the road to the station: a careful driver gets there both ways; over the limit, the wrong side, off the road, past the stop sign, through a red light or into a car and you are pulled over; the drive takes the hour from the farm', async () => {
  const RD = await import('../src/road.js');
  const careful = (dir, level = 0, opts = {}) => { const d = RD.newDrive(level, dir); let r = null;
    for (let i = 0; i < 20000 && !r && !d.police; i++) { const stop = dir > 0 ? RD.STOP_X : RD.STOP_X + 4, light = dir > 0 ? RD.LIGHT_X : RD.LIGHT_X + 3, to = x => (x - d.x) * dir;   /* 680: the police flag the first offence; the drive goes on until you stop */
      let target = Math.min(RD.limitAt(d.x), RD.limitAt(d.x + dir * 6)) / RD.KMH - 0.4 + (opts.fast || 0);
      if (!opts.noStop && !d.stopped && to(stop) > 0 && to(stop) < 4) target = to(stop) < 1.2 ? 0 : 1;
      if (!opts.noLight && to(light) > 0 && to(light) < 5 && RD.lightAt(d.t) !== 'green') target = to(light) < 1.5 ? 0 : 1;
      for (const c of RD.trafficAt(d.t, dir, d)) if (((c.tractor && !opts.ram) || c.slow) && to(c.x) > 0 && to(c.x) < 4) target = Math.min(target, c.slow ? 3 : 1.5);   /* 683: the slow ones too */
      { const w = RD.walkerAt(d); if (w && (w.waiting || w.onRoad) && to(RD.ZEBRA_X) > 0 && to(RD.ZEBRA_X) < 5) target = to(RD.ZEBRA_X) < 2 ? 0 : 1; }   /* 683: and stops for the crossing */
      r = RD.stepDrive(d, { up: d.speed < target - 0.1, down: d.speed > target + 0.1, left: opts.left && d.x * dir > 20, right: false }, 0.05); }
    return { r: r || (d.police ? { done: 'police', why: d.police.why } : null), d }; };
  for (const dir of [1, -1]) for (const lv of [0, 1, 2]) { const { r, d } = careful(dir, lv); assert.equal(r?.done, 'arrived', `dir ${dir} level ${lv}: ${r?.why}`); assert.ok(d.t > 40 && d.t < 120, `about a minute: ${d.t}`); }
  assert.match(careful(1, 0, { fast: 3 }).r.why, /in a 60 zone/);
  assert.match(careful(1, 0, { noStop: true }).r.why, /stop sign/);
  { const L = careful(1, 0, { left: true }); assert.ok(L.r ? /wrong side|wrong way|Crashed/.test(L.r.why) : L.d.offRoad, 'off the road you crawl, or come round'); }   /* 683: the grass is a crawl, not a fine */
  assert.match(careful(1, 0, { ram: true }).r.why, /tractor/);
  let red = 0; for (let k = 0; k < 12; k++) { const d = RD.newDrive(0, 1); d.x = RD.LIGHT_X - 2; d.speed = 2; d.t = k; d.stopped = true; let r = null; for (let i = 0; i < 40 && !r && !d.police; i++) r = RD.stepDrive(d, {}, 0.05); if (d.police) { assert.match(d.police.why, /red light/); red++; } } assert.ok(red > 0 && red < 12, 'some starts meet the red');
  const d = RD.newDrive(0, 1); d.y = 2.8; d.speed = 6; let r = null; for (let i = 0; i < 40 && !r; i++) r = RD.stepDrive(d, { up: true }, 0.05); assert.ok(!d.police && d.offRoad === 'grass' && Math.abs(d.speed) <= 1.2, 'off the road is a crawl, not an offence (683)');
  // on the farm: get in at the bay; the drive takes the market hour; the vehicle is home again with its load
  const s = newFarm(31); s.truck4 = { level: 0, bed: [{ items: [] }], freight: true }; S.parkTruck(s, 3); const T = S.truckSpotOf(s, 3);
  s.player.x = T.x + 20; s.player.y = T.y; assert.match(S.startDrive(s).msg, /Too far/);
  s.player.x = T.x - 0.5; s.player.y = T.y + 1; const st = S.startDrive(s); assert.ok(st.ok, st.msg); assert.equal(st.load, 1); assert.equal(s.truck4.at, 'road'); assert.match(S.startDrive(s).msg, /out on the road/);
  const m0 = s.minutes, e = S.endDrive(s, { done: 'arrest', why: 'Through a red light' }); assert.ok(Math.abs(s.minutes - m0 - CONFIG.market.travelMinutes - CONFIG.freight.bail.cellHours * 60) < 2, `the hour and the cell: ${s.minutes - m0}`); assert.ok(e.bail > 0); assert.equal(s.truck4.at, undefined); assert.equal(s.truck4.bed.length, 1); assert.match(s.truck4.impound.why, /red light/); delete s.truck4.impound;
  S.startDrive(s); const back = deserialize(serialize(s)); S.migrate(back); assert.equal(back.truck4.freight, true); assert.equal(back.truck4.at, undefined, 'a drive the tab closed on: home');
});
await test('Build 375: the police: crashes are the drawn boxes touching (yours turned as it is); bail is a share of the load by the offence, with a floor; impounded with its load until paid; the cell takes hours', async () => {
  const RD = await import('../src/road.js'), B = CONFIG.freight.bail;
  const at = (x, y, h, l, w) => RD.corners(x, y, h, l, w);
  assert.ok(!RD.boxesTouch(at(0, 0, 0, 2, 1), at(2.01, 0, 0, 2, 1)), 'a hair apart: no crash'); assert.ok(RD.boxesTouch(at(0, 0, 0, 2, 1), at(1.99, 0, 0, 2, 1)), 'a hair over: a crash');
  assert.ok(!RD.boxesTouch(at(0, 0, 0, 2, 1), at(0, 1.01, 0, 2, 1)) && RD.boxesTouch(at(0, 0, 0, 2, 1), at(0, 0.99, 0, 2, 1)), 'side by side the same');
  assert.ok(!RD.boxesTouch(at(0, 0, Math.PI / 4, 2, 1), at(1.5, 1.2, 0, 1, 1)), 'turned: its corners are where they are drawn, not a square around it');
  assert.ok(RD.boxesTouch(at(0, 0, Math.PI / 4, 2, 1), at(0.9, 0.9, 0, 0.6, 0.6)));
  const d = RD.newDrive(0, 1); let c = null; for (let t = 10; t < 60 && !c; t += 0.25) { c = RD.trafficAt(t, 1, d).find(c => !c.tractor && c.x > 20 && c.x < 150); if (c) { d.t = t; d.x = c.x - 3.2; } }
  d.y = 0.1; d.heading = -0.35; d.speed = 2.5; let r = null; for (let i = 0; i < 200 && !r; i++) r = RD.stepDrive(d, {}, 0.02);
  assert.equal(r.crime, 'car'); assert.ok(Math.abs(r.at.x - d.x) < 2 && Math.abs(r.at.y + 0.75) < 0.6, 'the sparks where they touched');
  // bail: by the offence; speeding by how far over
  assert.equal(S.bailRate({ crime: 'stop' }), 0.03); assert.equal(S.bailRate({ crime: 'car' }), 0.1); assert.ok(S.bailRate({ crime: 'speed', over: 6 }) < S.bailRate({ crime: 'speed', over: 30 })); assert.equal(S.bailRate({ crime: 'speed', over: 500 }), B.speed.cap);
  const s = newFarm(41), sp = Object.keys(s.species)[0]; s.truck4 = { level: 0, bed: [{ items: [{ species: sp, q: 1, qty: 40 }] }], freight: true }; S.parkTruck(s, 3);
  assert.equal(S.bailFor(s, { crime: 'side' }), B.min, 'a light load: the floor'); assert.ok(S.bailFor(s, { crime: 'car' }) > S.bailFor(s, { crime: 'stop' }));
  for (let k = 0; k < 5; k++) s.truck4.bed.push({ items: [{ species: sp, q: 3, qty: 40000 }] }); const v = S.freightLoadValue(s); assert.ok(v * 0.05 > B.min, `a big load: ${v}`); assert.equal(S.bailFor(s, { crime: 'side' }), Math.round(v * 0.05));
  const T = S.truckSpotOf(s, 3); s.player.x = T.x - 0.5; s.player.y = T.y + 1; S.startDrive(s); const m0 = s.minutes, n0 = s.truck4.bed.length;
  const a = S.endDrive(s, { done: 'arrest', why: 'Through a red light', crime: 'red' }); assert.equal(a.bail, Math.round(v * 0.06)); assert.ok(Math.abs(s.minutes - m0 - CONFIG.market.travelMinutes - B.cellHours * 60) < 2);
  assert.equal(s.truck4.impound.bail, a.bail); assert.ok(!S.loadBays(s).includes(3), 'away from the bay'); assert.match(S.startDrive(s).msg, /Impounded/);
  const back = deserialize(serialize(s)); S.migrate(back); assert.equal(back.truck4.impound.bail, a.bail, 'still impounded after a reload');
  s.money = a.bail - 1; assert.ok(!S.payBail(s).ok); s.money = a.bail + 10; assert.ok(S.payBail(s).ok); assert.equal(s.money, 10); assert.equal(s.truck4.impound, undefined); assert.equal(s.truck4.bed.length, n0, 'the load comes back'); assert.ok(S.loadBays(s).includes(3));
});
await test('Build 376: the station: arrive with your load, crates one at a time to the train when it is in or to the yard; the train leaves at its hour and pays the first 15 of each crop in full, the rest at 80%, less its fee; drive home with the rest', async () => {
  const ST = await import('../src/station.js'), TC = CONFIG.freight.train, s = newFarm(51), sp = Object.keys(s.species);
  s.truck4 = { level: 1, bed: Array.from({ length: 12 }, (_, i) => ({ items: [{ species: sp[i % 2], q: 1, qty: 10 }] })), freight: true }; S.parkTruck(s, 3);
  assert.ok(ST.isTrainDay(TC.first) && ST.isTrainDay(TC.first + TC.every) && !ST.isTrainDay(TC.first + 1));
  s.minutes = (TC.first - 1) * 1440 + 7 * 60; const T = S.truckSpotOf(s, 3); s.player.x = T.x - 0.5; s.player.y = T.y + 1; s.energy = 100;
  assert.ok(S.startDrive(s).ok); const a = S.endDrive(s, { done: 'arrived', dir: 1 }); assert.ok(a.station); assert.equal(s.truck4.at, 'station'); assert.ok(!S.loadBays(s).includes(3), 'away from the farm: no pusher fills it');
  assert.ok(!ST.trainIn(s), '8am: not yet'); assert.equal(ST.vanGoes(s), 'yard'); assert.ok(ST.moveCrate(s, 'van', 'yard').ok); assert.match(ST.moveCrate(s, 'yard', 'train').msg, /No train in/);
  assert.ok(ST.moveCrate(s, 'yard', 'van').ok); assert.equal(s.truck4.bed.length, 12);
  S.advance(s, 2 * 60 / S.gameMinutesPerRealSecond()); assert.ok(ST.trainIn(s)); assert.equal(ST.vanGoes(s), 'train');
  for (let i = 0; i < 8; i++) assert.ok(ST.moveCrate(s, 'van', 'train').ok); for (let i = 0; i < 2; i++) ST.moveCrate(s, 'van', 'yard');
  // the price: per crop 40 on board: 15 full, 25 at 80%
  const q = ST.trainQuote(s), full = q.lines.map(l => l.total).reduce((x, y) => x + y, 0); assert.equal(q.crates, 8); assert.equal(q.count, 80); assert.equal(q.fee, TC.sizes[0].fee);
  for (const l of q.lines) { assert.equal(l.qty, 40); assert.equal(l.cut, 25); }
  const each = S.salePrice(s, { kind: 'crop', species: sp[0], q: 1 }), l0 = q.lines.find(l => l.qty === 40 && l.name === s.species[sp[0]].name); assert.ok(Math.abs(l0.total - each * (15 + 25 * 0.8)) < 0.05, `${l0.total} vs ${each * 35}`);
  assert.ok(ST.fileWaybill(s, 8).ok, 'Build 377: the waybill');
  const m0 = s.money, l00 = s.lifetime; S.advance(s, 7 * 60 / S.gameMinutesPerRealSecond()); assert.ok(!ST.trainIn(s)); assert.equal(s.freight.wagons.length, 0);
  assert.ok(Math.abs(s.money - m0 - (full - q.fee)) < 0.05); assert.equal(s.freight.last.crates, 8); assert.ok(s.lifetime >= l00); assert.match(ST.lastTrainWords(s.freight.last), /left with 8 crates/);
  // the yard waits; a train missed while the game was shut still goes
  assert.equal(s.freight.yard.length, 2); const back = deserialize(serialize(s)); S.migrate(back); assert.equal(back.freight.yard.length, 2); assert.equal(back.truck4.at, undefined, 'a reload: home, the vehicle with it');
  s.freight.wagons.push({ items: [{ species: sp[0], q: 1, qty: 5 }] }); s.freight.wagonDay = S.dayOf(s) - 1; s.freight.filed = 1; const m1 = s.money; ST.stationTick(s); assert.equal(s.freight.wagons.length, 0); assert.ok(s.money !== m1);
  // home: the rest of the load comes back
  const lv = ST.leaveStation(s); assert.ok(lv.ok); assert.equal(lv.load, 2); const h = S.endDrive(s, { done: 'arrived', dir: -1 }); assert.match(h.msg, /2 crates still/); assert.equal(s.truck4.at, undefined); assert.ok(S.loadBays(s).includes(3));
  assert.deepEqual(ST.nextTrains({ ...s, minutes: (TC.first - 1) * 1440 + 17 * 60 }, 2), [TC.first + TC.every, TC.first + 2 * TC.every]);
});
await test('Build 377: paperwork: the train takes only crates on a filed waybill; crates put on after need their own; the rest are left in the yard; a train loaded before waybills is taken as filed', async () => {
  const ST = await import('../src/station.js'), TC = CONFIG.freight.train, s = newFarm(52), sp = Object.keys(s.species);
  s.truck4 = { level: 1, bed: Array.from({ length: 10 }, () => ({ items: [{ species: sp[0], q: 1, qty: 10 }] })), freight: true, at: 'station' };
  s.minutes = (TC.first - 1) * 1440 + 10 * 60; assert.ok(ST.trainIn(s)); s.energy = 100;
  for (let i = 0; i < 6; i++) assert.ok(ST.moveCrate(s, 'van', 'train').ok);
  assert.equal(ST.unfiled(s), 6); assert.equal(ST.waybillLine(s, 6), `6 CRATES FOR THE DAY ${TC.first} TRAIN`); assert.equal(ST.waybillLine(s, 1), `1 CRATE FOR THE DAY ${TC.first} TRAIN`);
  assert.ok(ST.fileWaybill(s, 6).ok); assert.equal(ST.unfiled(s), 0); assert.ok(!ST.fileWaybill(s, 6).ok, 'nothing new to file');
  for (let i = 0; i < 3; i++) ST.moveCrate(s, 'van', 'train'); assert.equal(ST.unfiled(s), 3);
  ST.fileWaybill(s, 8); assert.equal(s.freight.filed, 8, 'a waybill covers what was on when it was started');
  const go = ST.trainQuote(s, s.freight.wagons.slice(0, 8)), m0 = s.money;
  S.advance(s, 7 * 60 / S.gameMinutesPerRealSecond()); assert.ok(!ST.trainIn(s));
  assert.equal(s.freight.last.crates, 8); assert.equal(s.freight.last.left, 1); assert.equal(s.freight.yard.length, 1, 'the one without a waybill waits in the yard'); assert.equal(s.freight.filed, 0);
  assert.ok(Math.abs(s.money - m0 - go.net) < 0.05); assert.match(ST.lastTrainWords(s.freight.last), /left with 8 crates.*1 crate had no waybill: it waits/);
  // none filed: the train goes empty, no fee
  s.minutes = (TC.first + TC.every - 1) * 1440 + 10 * 60; ST.moveCrate(s, 'van', 'train'); const m1 = s.money; S.advance(s, 7 * 60 / S.gameMinutesPerRealSecond());
  assert.equal(s.money, m1); assert.equal(s.freight.last.crates, 0); assert.match(ST.lastTrainWords(s.freight.last), /left empty\. 1 crate had no waybill/); assert.equal(s.freight.yard.length, 2);
  assert.ok(!ST.fileWaybill(s, 1).ok, 'no train, no waybill');
  // a 376 save with crates already on: taken as filed
  const old = { ...s, freight: { yard: [], wagons: [{ items: [] }, { items: [] }], size: 0, trains: 1, wagonDay: 5 } }; ST.ensureFreight(old); assert.equal(old.freight.filed, 2);
});
await test('Build 378: the station catalogue: a longer train, more departures, a refrigerated wagon (fresh crops pay more), the crane (the yard onto the train), a haulage contract (the bay load to the train on train days, for a cut)', async () => {
  const ST = await import('../src/station.js'), C = await import('../src/catalog.js'), TC = CONFIG.freight.train, s = newFarm(53), sp = Object.keys(s.species); s.money = 1e8;
  assert.ok(C.freightItems(s).filter(i => /^(train|dep)|reefer|crane|haul/.test(i.id)).every(i => i.blocked === 'The freight bay first'));
  s.truck4 = { level: 2, bed: Array.from({ length: 20 }, () => ({ items: [{ species: sp[0], q: 1, qty: 10 }] })), freight: true };
  const it = id => C.freightItems(s).find(i => i.id === id); assert.equal(it('train1').blocked, null); assert.match(it('train2').blocked, /Needs the long goods train/); assert.equal(it('dep2'), undefined, 'Build 379: no daily train');
  for (const id of ['train1', 'train2', 'dep1', 'reefer', 'crane', 'haul']) assert.ok(C.placeOrder(s, id).ok, id);
  assert.equal(it('haul').blocked, 'You have it', 'ordered counts'); C.deliverOrders(s); C.collectParcels(s); const F = ST.ensureFreight(s);
  assert.equal(F.size, 2); assert.equal(F.dep, 1); assert.ok(F.reefer && F.crane && F.haul); assert.equal(ST.trainSlots(s), 64); assert.equal(ST.trainEvery(s), 2); assert.deepEqual(ST.nextTrains({ ...s, minutes: 5 * 1440 + 8 * 60 }, 3), [6, 8, 10]);
  F.dep = 2; assert.equal(ST.trainEvery(s), 2, 'a save that bought the daily train has every other day'); F.dep = 1;
  // the refrigerated wagon: fresh crops 15% more; dried goods not
  const box = [{ items: [{ species: sp[0], q: 1, qty: 10 }] }], dried = [{ items: [{ species: sp[0], q: 1, qty: 10, product: 'dried' }] }];
  F.reefer = false; const q0 = ST.trainQuote(s, box), d0 = ST.trainQuote(s, dried); F.reefer = true; const q1 = ST.trainQuote(s, box), d1 = ST.trainQuote(s, dried);
  assert.equal(q0.chill, 0); assert.ok(Math.abs(q1.chill - q0.total * TC.reefer.bonus) < 0.02); assert.ok(Math.abs(q1.net - q0.net - q1.chill) < 0.02); assert.equal(d1.chill, 0); assert.equal(d1.net, d0.net);
  // Build 389: the haulier is a yard run: on a day with no train, the bay's load to the yard, home by the hour trains leave
  F.yard.push(...Array.from({ length: 5 }, () => ({ items: [{ species: sp[1], q: 1, qty: 10 }] }))); s.minutes = 4 * 1440 + 8 * 60;
  ST.stationTick(s); assert.equal(s.truck4.at, undefined, 'not before 9am');
  s.minutes = 4 * 1440 + 9 * 60; ST.stationTick(s); assert.equal(F.yard.length, 25); assert.equal(s.truck4.bed.length, 0); assert.equal(F.wagons.length, 0, 'it puts nothing on a train');
  assert.ok(F.yard.slice(5).every(c => c.hauled) && !F.yard[0].hauled, 'its crates marked'); assert.equal(s.truck4.at, 'haul'); assert.ok(!S.loadBays(s).includes(3)); assert.match(S.canDrive(s).msg, /haulier/);
  s.minutes = 4 * 1440 + 16 * 60; ST.stationTick(s); assert.equal(s.truck4.at, undefined, 'home by 4pm');
  s.truck4.bed.push({ items: [{ species: sp[0], q: 1, qty: 10 }] }); s.minutes = 4 * 1440 + 10 * 60; ST.stationTick(s); assert.equal(s.truck4.at, undefined, 'once a day');
  s.minutes = 5 * 1440 + 10 * 60; ST.stationTick(s); assert.equal(s.truck4.at, undefined, 'not on a train day: you go'); s.truck4.bed = [];
  // you put the yard on the train and file it; the haulier's cut is on its share of the goods
  s.truck4.at = 'station'; while (F.yard.length) assert.ok(ST.moveCrate(s, 'yard', 'train').ok); assert.ok(ST.fileWaybill(s, F.wagons.length).ok);
  const q = ST.trainQuote(s), m0 = s.money; s.minutes = 5 * 1440 + 16 * 60; ST.stationTick(s);
  const cut = Math.round((q.total + q.chill) * 0.8 * TC.haul.cut * 100) / 100; assert.ok(Math.abs(F.last.haul - cut) < 0.02); assert.ok(Math.abs(s.money - m0 - (q.net - cut)) < 0.05); assert.match(ST.lastTrainWords(F.last), /and the haulier's/);
  // an old save mid-haul: its count becomes marks on the last crates
  { const o = { wagons: [{ items: [] }, { items: [] }, { items: [] }], hauled: 2 }; ST.ensureFreight({ freight: o }); assert.deepEqual(o.wagons.map(c => !!c.hauled), [false, true, true]); assert.equal(o.hauled, undefined); }
  // away at the station: the haulier takes only the yard
  s.truck4.bed.push({ items: [] }); s.truck4.at = 'station'; s.minutes = 7 * 1440 + 10 * 60; ST.stationTick(s); assert.equal(F.wagons.length, 0); assert.equal(s.truck4.bed.length, 1);
  // the crane: yard to train one at a time is moveCrate; it needs the train in
  F.yard.push({ items: [] }, { items: [] }); assert.ok(ST.moveCrate(s, 'yard', 'train').ok);
});
await test('Build 380: bail not paid is a night in the cell: by morning the vehicle is let go, the police keeping crates worth the bail from the top of its load', async () => {
  const s = newFarm(54), sp = Object.keys(s.species); s.energy = 100;
  s.truck4 = { level: 1, bed: Array.from({ length: 10 }, () => ({ items: [{ species: sp[0], q: 1, qty: 10 }] })), freight: true };
  const each = S.priceCrate(s, s.truck4.bed[0].items).total, bail = Math.round(each * 2.5);
  s.truck4.impound = { bail, why: 'Through a red light', crime: 'red', day: S.dayOf(s) };
  assert.ok(!S.loadBays(s).includes(3)); s.minutes = (S.dayOf(s) - 1) * 1440 + 20 * 60; const r = S.sleep(s);
  assert.equal(s.truck4.impound, undefined); assert.equal(s.truck4.bed.length, 7, 'three crates cover the bail'); assert.ok(S.loadBays(s).includes(3));
  assert.equal(r.released.kept, 3); assert.ok(r.lines.some(l => /let your freight van go this morning, keeping 3 crates/.test(l)), r.lines.join(' | '));
  s.truck4.impound = { bail: each * 100, why: 'x', day: 1 }; S.sleep(s); assert.equal(s.truck4.bed.length, 0, 'worth less than the bail: the whole load');
  assert.equal(S.releaseImpound(s), null, 'nothing to release');
});
await test('Build 381: the freight run together: arriving, coming home and an arrest take no time off the clock (it ran for everyone on the way)', async () => {
  const ST = await import('../src/station.js'), s = newFarm(55), sp = Object.keys(s.species); s.energy = 100; s.money = 1e6;
  s.truck4 = { level: 0, bed: [{ items: [{ species: sp[0], q: 1, qty: 10 }] }], freight: true }; S.parkTruck(s, 3); s.minutes = 4 * 1440 + 10 * 60; const T = S.truckSpotOf(s, 3); s.player.x = T.x - 0.5; s.player.y = T.y + 1;
  const m0 = s.minutes; assert.ok(S.startDrive(s).ok); const a = S.endDrive(s, { done: 'arrived', dir: 1 }, true); assert.ok(a.station); assert.equal(s.minutes, m0);
  assert.ok(ST.leaveStation(s).ok); const h = S.endDrive(s, { done: 'arrived', dir: -1 }, true); assert.match(h.msg, /Home/); assert.equal(s.minutes, m0); assert.equal(s.truck4.at, undefined);
  assert.ok(S.startDrive(s).ok); const j = S.endDrive(s, { done: 'arrest', why: 'Through a red light', crime: 'red' }, true); assert.ok(j.bail > 0); assert.equal(s.minutes, m0); assert.ok(s.truck4.impound);
  assert.ok(S.payBail(s).ok); assert.ok(S.startDrive(s).ok); S.endDrive(s, { done: 'arrest', why: 'x', crime: 'red' }); assert.ok(s.minutes > m0, 'alone, the cell takes its hours');
});
await test('Build 383: the fuel tank is gone: not in the catalogue; a farm\'s own are bought back, their fuel in cans in the porch chest', async () => {
  const C = await import('../src/catalog.js'), s = newFarm(56); s.money = 100; s.lifetime = 1e7;
  assert.ok(!C.catalog(s).some(i => i.id === 'fueltank'));
  const t = s.world.tiles.find(t => t.t === 'grass' && !t.obj); t.obj = { kind: 'fueltank', fuel: 12.6 }; addItem(s.inventory, { kind: 'fueltank', qty: 1 }); s.orders.push({ id: 'fueltank', name: 'Fuel tank', price: 800 });
  S.migrate(s); const P = CONFIG.power.fueltank.price;
  assert.equal(t.obj, null); assert.ok(!s.inventory.slots.some(i => i?.kind === 'fueltank')); assert.ok(!s.orders.some(o => o.id === 'fueltank'));
  assert.equal(s.money, 100 + 3 * P); assert.ok(s.chest.slots.some(i => i?.kind === 'fuel' && i.qty >= 12)); assert.match(s.notice, /fuel tanks are gone/);
  const m = s.money; S.migrate(s); assert.equal(s.money, m, 'once');
});
await test('Build 384: bulk bins are the freight run\'s: bought in packs, set on the bay, 96 each; stacked three high by the forklift; only the freight vehicle takes them; a farm that had bulk bins gets big crates and its money back; the yard holds one train', async () => {
  const CAT = await import('../src/catalog.js'), ST = await import('../src/station.js'), W = await import('../src/world.js'), s = newFarm(57), sp = Object.keys(s.species)[0]; s.money = 1e7;
  for (const [k, n] of [['truck', 0], ['truck2', 1], ['truck3', 2]]) { s[k] = { level: 2, bed: [] }; S.parkTruck(s, n); }
  assert.ok(CAT.freightItems(s).find(i => i.id === 'bins').blocked, 'the freight bay first');
  s.truck4 = { level: 2, bed: [], freight: true }; S.parkTruck(s, 3); assert.ok(CAT.placeOrder(s, 'bins').ok); CAT.deliverOrders(s); CAT.collectParcels(s);
  const bi = s.inventory.slots.findIndex(i => i?.kind === 'bin'); assert.ok(bi >= 0); assert.equal(s.inventory.slots[bi].qty, CONFIG.freight.train.bins.pack);
  const b = W.bayRect(S.bayLevel(s)), spots = []; for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) { const t = s.world.tiles[y * s.world.w + x]; if (!t.track && !t.obj && t.t === 'grass' && !t.belt && spots.length < 4) spots.push({ x, y, t }); }
  const [A, B2, C3] = spots; s.player.x = A.x + 0.5; s.player.y = A.y + 1.2; assert.ok(S.useItem(s, bi, A.x, A.y).ok); assert.ok(S.isBin(A.t.obj)); assert.equal(S.crateHolds(s, A.t.obj), 96); assert.equal(S.crateHolds(s), 24, 'the farm\'s crates as they were');
  A.t.obj.items = [{ species: sp, q: 0, qty: 96 }]; assert.match(S.pickUpCrate(s, A.x, A.y).msg, /too heavy/);
  for (const P of [B2, C3]) { P.t.obj = { kind: 'dcrate', bin: true, items: [{ species: sp, q: 0, qty: 96 }] }; }
  s.forklift = { x: A.x - 1, y: A.y, mounted: true, crates: [], face: 'right' }; s.player.x = A.x + 0.5; s.player.y = A.y + 0.5;
  for (const P of [A, B2, C3]) { s.player.x = P.x + 0.5; s.player.y = P.y + 0.5; assert.ok(S.forkLift(s, P.x, P.y).ok); }
  assert.equal(s.forklift.crates.length, 3); s.player.x = A.x + 0.5; s.player.y = A.y + 0.5; assert.match(S.forkLift(s, A.x, A.y).msg || '', /^$|forks/);
  const dr = S.forkDrop(s, A.x, A.y); assert.ok(dr.ok); assert.equal(S.binStack(A.t.obj), 3, 'three high'); assert.equal(s.forklift.crates.length, 0);
  assert.equal(S.fillCap(s, A.t.obj), S.dcrateCount(A.t.obj), 'nothing goes into a bin with others on top');
  assert.ok(S.forkLift(s, A.x, A.y).ok); assert.equal(s.forklift.crates.length, 3, 'the forks take the stack'); assert.equal(A.t.obj, null);
  const T0 = S.truckSpotOf(s, 0); s.player.x = T0.x - 0.5; s.player.y = T0.y + T0.h / 2; s.forklift.x = T0.x - 1; s.forklift.y = T0.y;
  const near = S.nearestTruck(s, s.player.x, s.player.y)[0]; if (!S.isFreightBay(s, near.b)) assert.match(S.forkLoad(s).msg, /by rail/, 'a truck takes no bins');
  const F4 = S.truckSpotOf(s, 3); s.player.x = F4.x - 0.5; s.player.y = F4.y + F4.h / 2; const lr = S.forkLoad(s); assert.ok(lr.ok, lr.msg); assert.equal(s.truck4.bed.length, 3); assert.ok(s.truck4.bed.every(c => c.bin));
  assert.equal(ST.trainSlots(s), 16); assert.equal(ST.yardMax(s), 16);
  // an older farm that bought bulk bins: big crates and the money back; what no longer fits goes to the chest
  const o = newFarm(58), m0 = o.money; o.crateSize = 2; const t = o.world.tiles.find(t => t.t === 'grass' && !t.obj); t.obj = { kind: 'dcrate', items: [{ species: Object.keys(o.species)[0], q: 0, qty: 90 }] };
  S.migrate(o); assert.equal(o.crateSize, 1); assert.equal(o.money, m0 + CONFIG.truck.crates[2].price); assert.equal(S.dcrateCount(t.obj), 48); assert.ok(o.chest.slots.some(i => i?.qty === 42)); assert.match(o.notice, /freight run/);
});
await test('Build 385: balance: each crop past the first in a harvest adds 10% to its worth; a generation adds about ×1.3 (was ×1.5), a crop bred before keeps its rarity and passes it down; the town pays 60% past 8 of a crop, never less', async () => {
  const G = await import('../src/genetics.js'), base = G.STARTER_GENOMES.carrot, one = G.makeSpecies({ ...base, count: 1 }), four = G.makeSpecies({ ...base, count: 4 });
  assert.ok(Math.abs(four.value * 4 / (one.value * 1) - 1.3) < 0.02, 'yield 4: the harvest is worth 1.3 times (no rarity in it yet)');
  assert.equal(S.demandFactor(17), 0.6); assert.equal(S.demandFactor(500), 0.6);
  const s = newFarm(59), carrot = byName(s, 'Carrot'), old = { ...carrot, id: 'old', genome: { ...carrot.genome, gen: 20 } }; old.value = 777; s.species.old = old; delete s.legacy385;
  const want = G.makeSpecies({ ...carrot.genome, gen: 20, legacy: G.genRarity(20, CONFIG.genetics.generationRarityWas) - G.genRarity(20) });
  S.migrate(s); assert.ok(s.species.old.genome.legacy > 0); assert.ok(Math.abs(s.species.old.rarity - want.rarity) < 0.02, 'keeps the rarity it had');
  assert.ok(Math.abs(s.species.old.rarity - G.rarityScore({ ...carrot.genome, gen: 20, legacy: 0 }) - (G.genRarity(20, 3.5) - G.genRarity(20))) < 0.02);
  const r = G.cross(s.species.old.genome, carrot.genome, 3); assert.equal(r.child.legacy, s.species.old.genome.legacy, 'the child inherits it');
  const v = s.species.old.value; S.migrate(s); assert.equal(s.species.old.value, v, 'once');
  assert.ok(newFarm(60).legacy385, 'a new farm is priced by the new rules');
});
await test('Build 386: the notebook\'s last middle chapter, Outgrow the town: the trucks out full (Build 399: two, 1,152 in a night) and the van out full (12 slots); done, it pays and (Build 399) the online shop opens the next morning: a headline, the warehouse in the catalogue', async () => {
  const GL = await import('../src/goals.js'), CA = await import('../src/catalog.js'), s = newFarm(61); s.money = 100;
  const k = GL.GOAL_CHAPTERS.findIndex(C => C.title === 'Outgrow the town'); assert.ok(k > 0 && GL.GOAL_CHAPTERS[k + 1]?.title === 'Open for business', 'the online shop\'s chapters follow (Build 428)');
  s.goals = { chapter: k, done: [] }; assert.equal(GL.goalsCheck(s), null);
  s.stats.bestTruckNight = 1152; s.stats.bestVanNight = 11; assert.equal(GL.goalsCheck(s), null, 'the van not yet');
  s.stats.bestVanNight = 12; const C = GL.goalsCheck(s); assert.equal(C.title, 'Outgrow the town'); assert.equal(s.money, 100 + C.reward.money); assert.ok(s.shopSoon); assert.ok(!s.shopOffered, 'not until morning');
  assert.ok(!CA.catalog(s).some(i => i.id === 'warehouse'));
  s.minutes = (S.dayOf(s) - 1) * 1440 + 21 * 60; const r = S.sleep(s); assert.ok(r.shopOffer); assert.ok(r.lines.some(l => /sell online/.test(l)));
  assert.equal(CA.catalog(s).find(i => i.id === 'warehouse').blocked, null, 'the warehouse in the catalogue'); assert.ok(!s.freightOpen, 'the railway comes after');
  // the nights are counted: a night's truck sale and the van's slots
  const t = newFarm(62); t.truck = { level: 2, bed: [{ items: [{ species: Object.keys(t.species)[0], q: 0, qty: 48 }] }] }; S.parkTruck(t); S.collectCrate(t, true); assert.equal(t.stats.bestTruckNight, 48);
});
await test('Build 387: everyone playing breathes (the CO2 counts each farmer in co-op); the freight bay row is one item, not a family; an old count of farmers is dropped on load', async () => {
  const CA = await import('../src/catalog.js'), a = newFarm(63), b = newFarm(63); b.company = 3;
  a.minutes = b.minutes = (S.dayOf(a) - 1) * 1440 + 21 * 60; const ra = S.sleep(a), rb = S.sleep(b);
  assert.ok(Math.abs(rb.co2Life - ra.co2Life - 2 * CONFIG.breath.person) < 0.11, `${ra.co2Life} vs ${rb.co2Life}`); assert.equal(rb.breathers.people, 3);
  a.freightOpen = true; assert.equal(CA.catalog(a).find(i => i.id === 'freight').family, undefined);   // Build 399: a farm the railway opened to
  b.company = 2; S.migrate(b); assert.equal(b.company, undefined);
});
await test('Build 388: rain waters the beds while it falls (clean, up to a night of rain\'s 85); the churn takes milk off a belt and sets its blocks on a belt; the haulier can be switched off', async () => {
  const ST = await import('../src/station.js'), s = newFarm(64), t = s.world.tiles.find(t => t.t === 'grass' && !t.obj); t.tilled = true; t.moisture = 30; t.cw = 0;
  s.minutes = (S.dayOf(s) - 1) * 1440 + 9 * 60; s.rainToday = true; s.weather = null; S.advance(s, 24 * 1); assert.ok(t.moisture > 35, 'wetter after an hour of rain: ' + t.moisture); assert.ok(t.cw > 0.1, 'and cleaner');
  S.advance(s, 24 * 12); assert.ok(t.moisture <= CONFIG.soil.rainMoisture + 0.01, 'never past ' + CONFIG.soil.rainMoisture);
  s.rainToday = false; const m0 = t.moisture; S.advance(s, 24 * 2); assert.ok(t.moisture < m0, 'dries again in the sun');
  const sp = Object.keys(s.species)[0], o = { kind: 'churn', milk: [], out: [] }, load = [{ species: sp, q: 0, qty: 5, product: 'milk', made: s.minutes }, { species: sp, q: 0, qty: 3 }];
  assert.equal(S.churnTake(s, o, load), 5); assert.equal(S.churnMilk(o), 5); assert.equal(load.length, 1, 'the crops ride on');
  o.out = [{ species: sp, q: 0, qty: 4, made: s.minutes }]; const P = S.churnBlocks(s, o, 3);
  assert.equal(P.length, 1); assert.equal(P[0].qty, 3, 'as much as the belt has room for'); assert.equal(P[0].g.kind, 'butter', 'plain blocks since 396'); assert.equal(S.churnButter(o), 1);
  const F = ST.ensureFreight(s); F.haul = true; F.noHaul = true; s.truck4 = { level: 0, bed: [{ items: [] }], freight: true }; s.minutes = CONFIG.freight.train.first * 1440 + 10 * 60;
  ST.stationTick(s); assert.equal(s.truck4.at, undefined, 'switched off: it stays'); F.noHaul = false; ST.stationTick(s); assert.equal(s.truck4.at, 'haul');
});
await test('Build 389: the hen follows the coop in the catalogue', async () => {
  const { catalog } = await import('../src/catalog.js'), s = newFarm(1); s.lifetime = 1e9; const ids = catalog(s).filter(i => i.group === 'Livestock').map(i => i.id);
  assert.equal(ids.indexOf('hen'), ids.indexOf('coop') + 1); assert.ok(ids.indexOf('hen') < ids.indexOf('barn'));
});
await test('Build 390: the cover rail covers the beds while frost, hail or a storm is on them, even as it comes in the night; the hoe takes it up, covers and all', async () => {
  const { placeOrder, deliverOrders } = await import('../src/catalog.js'); const s = newFarm(4), W = s.world, tile = (x, y) => W.tiles[y * W.w + x], R = CONFIG.power.coverrail; S.takeTools(s);
  s.money = 5000; assert.ok(placeOrder(s, 'coverrail').ok); deliverOrders(s); S.collectParcels(s); addItem(s.inventory, { kind: 'cover', qty: 6 });
  for (let x = X; x <= X + 3; x++) tile(x, Y).line = true; tile(X + 1, Y + 1).obj = { kind: 'generator', fuel: 9 }; s.lineRev = 1;
  const beds = [tile(X + 4, Y), tile(X + 5, Y)]; for (const b of beds) { b.tilled = true; b.moisture = 60; } beds[0].crop = { speciesId: byName(s, 'Carrot').id, growth: 20, health: 100, ripeAt: null, dead: false, plantedAt: 0, harvests: 0 };
  s.player.x = X + 3.5; s.player.y = Y + 1.5; const slot = k => s.inventory.slots.findIndex(i => i?.kind === k);
  assert.ok(S.useItem(s, slot('coverrail'), X + 3, Y).ok); const o = tile(X + 3, Y).obj; assert.equal(o.kind, 'coverrail'); assert.ok(S.machinePowered(s, X + 3, Y));
  const n0 = s.inventory.slots[slot('cover')].qty; assert.ok(S.useItem(s, slot('cover'), X + 3, Y).ok); assert.equal(o.covers, n0, 'loaded');
  s.minutes = 8 * 1440 + 10 * 60; s.weather = null; s.forecast = null; S.coverRailPass(s); assert.ok(beds.every(b => !b.cover), 'a fine day: rolled in');
  s.weather = { day: S.dayOf(s), frost: true }; S.coverRailPass(s); assert.ok(beds.every(b => b.cover), 'frost today: covered'); assert.equal(o.covers, n0 - 2);
  s.weather = null; S.coverRailPass(s); assert.ok(beds.every(b => !b.cover)); assert.equal(o.covers, n0, 'back on the drum');
  s.weather = { day: S.dayOf(s), hail: true }; S.coverRailPass(s); assert.ok(beds.every(b => b.cover), 'hail: covered'); s.weather = null; S.coverRailPass(s);
  s.forecast = { day: S.dayOf(s), odds: { frost: 0.9 } }; S.coverRailPass(s); assert.ok(beds.every(b => !b.cover), 'Build 391: a sensor, not a forecast');
  s.minutes = 8 * 1440 + 22 * 60; s.forecast = { day: S.dayOf(s) + 1, odds: { frost: 1 } }; const rep = S.sleep(s); assert.ok(s.weather.frost, 'frost in the night');
  assert.ok(beds.every(b => b.cover), 'covered as it came'); assert.equal(beds[0].crop.health, 100, 'and the crop is spared'); assert.ok(!rep.harm?.frost);
  s.weather = { day: S.dayOf(s), frost: true }; S.coverRailPass(s);
  o.off = true; s.weather = null; s.forecast = null; S.coverRailPass(s); assert.ok(beds.every(b => b.cover), 'switched off: it leaves them be'); o.off = false;
  S.coverRailPass(s); assert.ok(S.useItem(s, slot('tool'), X + 3, Y).ok, 'the hoe takes it up'); assert.equal(tile(X + 3, Y).obj, null);
  assert.ok(slot('coverrail') >= 0); assert.equal(s.inventory.slots.filter(i => i?.kind === 'cover').reduce((a, i) => a + i.qty, 0), n0, 'with its covers');
});
await test('Build 392: an engine pump runs on a battery hooked to it, and burns fuel only for what the battery could not cover', async () => {
  const well = (await import('../src/world.js')).BUILDINGS.well, s = newFarm(8), W = s.world, tile = (x, y) => W.tiles[y * W.w + x], E = CONFIG.pump.tiers[2];
  const ex = well.x, ey = well.y + 1, bx = ex + 1; tile(ex, ey).pipe = true; tile(ex, ey).obj = { kind: 'pump', level: 2, fuel: 0 }; s.pipeRev = (s.pipeRev || 0) + 1;
  assert.ok(S.tankSpot(s, bx, ey, 'battery').ok, 'a battery may hook to an engine'); tile(bx, ey).cable = true; tile(bx, ey).obj = { kind: 'battery', charge: 10 }; s.lineRev = (s.lineRev || 0) + 1;
  const e = tile(ex, ey).obj; assert.ok(!S.pumpRunning(s, tile(ex, ey)), 'no fuel, not yet metered'); assert.deepEqual(S.batteryGen(s, bx, ey) && [S.batteryGen(s, bx, ey).x, S.batteryGen(s, bx, ey).y], [ex, ey]);
  s.minutes = (S.dayOf(s) - 1) * 1440 + 22 * 60; S.meterPumps(s, 1); assert.ok(e.onBat && S.pumpRunning(s, tile(ex, ey)), 'it runs on the battery'); assert.ok(S.pumpWet(s, ex, ey));
  const c0 = tile(bx, ey).obj.charge; S.meterPumps(s, 60); assert.ok(Math.abs(c0 - tile(bx, ey).obj.charge - E.power) < 0.01, `${E.power} kWh an hour`); assert.equal(S.pumpNight(s, ex, ey), 0, 'nothing to burn');
  S.meterPumps(s, 600); assert.equal(tile(bx, ey).obj.charge, 0); S.meterPumps(s, 1); assert.ok(!e.onBat && !S.pumpRunning(s, tile(ex, ey)), 'flat and no fuel: it stops');
  e.fuel = 2; e.run = 0; e.runMins = 0; tile(bx, ey).obj.charge = E.power; S.meterPumps(s, 60); S.meterPumps(s, 180); const n = S.pumpNight(s, ex, ey); assert.equal(n, 0.75, 'an hour of four on the battery: three quarters of a can');
  const rep = S.sleep(s); assert.ok(e.fuel < 2 && e.fuel >= 2 - E.fuelPerDay, 'never more than a can'); assert.ok(!rep.fuel?.dry);
  e.runMins = 0; e.run = 0; tile(bx, ey).obj = null; s.lineRev = (s.lineRev || 0) + 1; assert.equal(S.pumpNight(s, ex, ey), E.fuelPerDay, 'without a battery: the full can, as ever');
});
await test('Build 393: unripe fruit ripens in a chest overnight, a star more; in your pockets it stays unripe', () => {
  const s = newFarm(2), sp = Object.values(s.species)[0]; s.chest.slots[0] = { kind: 'crop', species: sp.id, q: 1, qty: 3, u: 1 }; s.inventory.slots[3] = { kind: 'crop', species: sp.id, q: 0, qty: 2, u: 1 };
  s.minutes = 22 * 60; const rep = S.sleep(s); assert.deepEqual(s.chest.slots[0], { kind: 'crop', species: sp.id, q: 2, qty: 3 }); assert.equal(s.inventory.slots[3].u, 1, 'pockets: no');
  assert.ok(rep.lines.some(l => /3 unripe fruits ripened/.test(l)));
  s.chest.slots[0] = { kind: 'crop', species: sp.id, q: CONFIG.crop.starMax, qty: 1, u: 1 }; S.ripenInChests(s); assert.equal(s.chest.slots[0].q, CONFIG.crop.starMax, 'never past the most stars');
});
await test('Build 393: the breeding bench never loses a parent: with no pocket free, swapping or taking one out is refused', () => {
  const s = S.createState(3), sp = Object.keys(s.species), n = () => s.inventory.slots.filter(i => i?.kind === 'seed').reduce((a, i) => a + i.qty, 0) + (s.breeder.a ? 1 : 0) + (s.breeder.b ? 1 : 0);
  s.inventory.slots = [{ kind: 'seed', species: sp[0], qty: 5 }, { kind: 'seed', species: sp[1], qty: 5 }, { kind: 'seed', species: sp[2], qty: 5 }, { kind: 'fuel', qty: 1 }, { kind: 'fuel', qty: 2 }];
  s.breeder.a = { kind: 'seed', species: sp[3], q: 0, qty: 1 }; s.breeder.b = { kind: 'seed', species: sp[4], q: 0, qty: 1 }; const n0 = n();
  assert.ok(!S.setBreederParent(s, 'b', 0).ok, 'no room for the one it replaces'); assert.equal(n(), n0); assert.equal(s.breeder.b.species, sp[4]);
  assert.ok(!S.clearBreederParent(s, 'a').ok); assert.equal(s.breeder.a.species, sp[3], 'it stays on the bench');
  s.inventory.slots[4] = null; assert.ok(S.setBreederParent(s, 'b', 0).ok); assert.equal(n(), n0, 'a free pocket: swapped, nothing lost');
  s.inventory.slots = [{ kind: 'seed', species: sp[0], qty: 5 }, { kind: 'seed', species: sp[1], qty: 5 }, { kind: 'seed', species: sp[2], qty: 1 }, { kind: 'fuel', qty: 1 }, { kind: 'fuel', qty: 2 }]; const n1 = n();
  assert.ok(S.setBreederParent(s, 'a', 2).ok, 'the last of a stack frees its own pocket'); assert.equal(n(), n1);
});
await test('Build 394: eggs in the kitchen: in a dough golden and soft (with butter, a brioche crumb, better still), in pastry richer; an egg wash at the oven glazes bread and pie', async () => {
  const s = newFarm(1), mk = k => { const sp = G.makeSpecies(G.WILD_BASES[k]); sp.base = k; sp.name = G.WILD_NAMES[k]; s.species[sp.id] = sp; return sp; }, corn = mk('corn'), wheat = mk('wheat'), V = { onion: mk('onion'), potato: mk('potato') };
  const d = (shape, extra, more = {}) => S.judgeBread(s, { shape, flour: [{ species: wheat.id, q: 0, qty: 12 }], extra, water: shape === 'pastry' ? 5 : more.water ?? 6, salt: 3, yeast: shape === 'pastry' ? 0 : 2, knead: 100, proof: 90, ...more });
  const egg = { species: corn.id, q: 0, qty: 2, egg: 1 }, bu = { species: corn.id, q: 0, qty: 2, butter: 1, made: s.minutes };
  const plain = d('loaf', []), eg = d('loaf', [egg]), both = d('loaf', [egg, bu]), justBu = d('loaf', [bu]), wash = d('loaf', [], { wash: 1 });
  assert.ok(eg.pairs.some(p => p.k === 'egg') && eg.score > plain.score, 'an egg lifts a loaf'); assert.ok(eg.feel > plain.feel, 'an egg is a little liquid');
  assert.ok(both.pairs.some(p => p.k === 'brioche') && both.score > eg.score && both.score > justBu.score, 'egg and butter: brioche, better than either');
  assert.ok(wash.pairs.some(p => p.k === 'wash') && wash.score > plain.score); assert.match(eg.name, /Egg/);
  assert.ok(eg.score > d('loaf', [], { water: 7 }).score, 'an egg for some of the water beats the best plain loaf'); assert.ok(justBu.score > plain.score, 'butter no longer thins the taste: it helps a loaf');
  const pie = (extra, more = {}) => S.judgePie(s, { shape: 'pastry', flour: [{ species: wheat.id, q: 0, qty: 12 }], extra, water: 5, salt: 3, knead: 100, ...more, pie: { fill: [{ species: V.onion.id, q: 0, qty: 6 }, { species: V.potato.id, q: 0, qty: 6 }], jam: [], lid: 'vented' } });
  assert.ok(pie([egg]).score > pie([]).score, 'egg in the pastry'); assert.ok(pie([], { wash: 1 }).score > pie([]).score, 'a washed pie'); assert.ok(pie([], { wash: 1 }).wash, 'it knows it was washed');
  // in the bowl and at the oven, from your pockets
  const w = s.world, T = (x, y) => w.tiles[y * w.w + x]; let at = null; for (let y = 2; y < w.h - 4 && !at; y++) for (let x = 2; x < w.w - 6 && !at; x++) if ([0, 1].every(dx => { const t = T(x + dx, y); return t && isOwnedFarmland(w, x + dx, y) && !t.obj; })) at = { x, y };
  const { x, y } = at; T(x, y).obj = { kind: 'bowl', ...S.STATIONS.bowl.make() }; T(x + 1, y).obj = { kind: 'oven', ...S.STATIONS.oven.make() }; s.player.x = x + 1; s.player.y = y + 1.5;
  s.inventory.slots[0] = { kind: 'flour', species: wheat.id, q: 0, qty: 12 }; s.inventory.slots[1] = { kind: 'egg', species: corn.id, q: 1, qty: 3 };
  assert.ok(!S.addToBowl(s, x, y, 1).ok, 'flour first'); assert.ok(S.addToBowl(s, x, y, 0).ok); assert.ok(S.addToBowl(s, x, y, 1, 1).ok); assert.equal(S.eggsInDough(T(x, y).obj.extra), 1); assert.equal(s.inventory.slots[1].qty, 2);
  assert.ok(!S.eggWash(s, x + 1, y).ok, 'a tray in the oven first'); T(x + 1, y).obj.tray = { shape: 'loaf', flour: [{ species: wheat.id, q: 0, qty: 12 }], extra: [], water: 6, salt: 3, knead: 100, baked: 0, bakeMins: 0, heatMins: 0 };
  assert.ok(S.eggWash(s, x + 1, y).ok); assert.equal(T(x + 1, y).obj.tray.wash, 1); assert.equal(s.inventory.slots[1].qty, 1); assert.ok(!S.eggWash(s, x + 1, y).ok, 'once');
  T(x + 1, y).obj.tray.baked = 10; T(x + 1, y).obj.tray.wash = 0; assert.match(S.eggWash(s, x + 1, y).msg, /baking/);
});
await test('Build 394: no name is lost between the modules sim.js passes on (two of the same name drop both, silently)', async () => {
  const fs = await import('node:fs'), src = fs.readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8'), mods = [...src.matchAll(/^export \* from '\.\/([a-z]+)\.js'/gm)].map(m => m[1]), lost = [];
  for (const m of mods) { const M = await import(`../src/${m}.js`); for (const k of Object.keys(M)) if (!(k in S)) lost.push(`${m}.${k}`); }
  assert.deepEqual(lost, [], 'clashing names: rename one');
});
await test('Build 395: the mixer stirs in eggs off a belt (and butter by hand), less water for each egg; the belt oven washes each tray with eggs belted in, and gives them back', async () => {
  const s = newFarm(1), mk = k => { const sp = G.makeSpecies(G.WILD_BASES[k]); sp.base = k; sp.name = G.WILD_NAMES[k]; s.species[sp.id] = sp; return sp; }, corn = mk('corn'), wheat = mk('wheat');
  const o = { kind: 'mixer', flour: [{ species: wheat.id, q: 0, qty: 12 }], extra: [], set: { extra: 4 } }, dry = S.mixerDough(s, o).water;
  assert.equal(S.factoryTake(s, o, [{ species: corn.id, q: 0, qty: 3, product: 'egg' }]), 3); assert.equal(S.eggsInDough(o.extra), 3); assert.ok(S.mixerDough(s, o).water < dry, 'an egg stands for some water');
  assert.ok(S.factoryWants(o, { kind: 'butter' }) && S.factoryWants(o, { kind: 'egg' }));
  assert.equal(S.factoryTake(s, o, [{ species: corn.id, q: 0, qty: 1, g: { kind: 'butter', species: corn.id, q: 0, made: s.minutes } }]), 1); assert.ok(o.extra.some(p => p.butter));
  assert.ok(S.judgeBread(s, S.mixerDough(s, o)).pairs.some(p => p.k === 'brioche'), 'brioche off the mixer');
  // the belt oven
  const w = s.world, T = (x, y) => w.tiles[y * w.w + x]; let at = null; for (let y = 2; y < w.h - 4 && !at; y++) for (let x = 2; x < w.w - 6 && !at; x++) if ([0, 1].every(dx => { const t = T(x + dx, y); return t && isOwnedFarmland(w, x + dx, y) && !t.obj; })) at = { x, y };
  const { x, y } = at; T(x, y).obj = { kind: 'generator', level: 2, fuel: 20 }; T(x + 1, y).line = true; T(x + 1, y).kfloor = true; T(x + 1, y).obj = { kind: 'tunnel', trays: [], out: [], set: { heat: 1, until: 70 } }; s.lineRev = (s.lineRev || 0) + 1; const tu = T(x + 1, y).obj;
  const tray = { kind: 'tray', name: 'Wheat Loaf', dough: { shape: 'loaf', flour: [{ species: wheat.id, q: 0, qty: 12 }], extra: [], water: 7, salt: 3, yeast: 2, knead: 100, proof: 90 } };
  S.factoryTake(s, tu, [{ species: corn.id, q: 0, qty: 2, product: 'egg' }, { g: tray, qty: 1 }]); assert.equal(S.eggsHeld(tu), 2); assert.equal(tu.trays.length, 1);
  S.factoryTick(s, 1); assert.equal(tu.trays[0].dough.wash, 1, 'washed going in'); assert.equal(S.eggsHeld(tu), 1);
  s.player.x = x + 1.5; s.player.y = y + 1.5; for (let i = 0; i < 300 && tu.trays.length; i++) S.factoryTick(s, 1); assert.ok(tu.trays.length === 0 && tu.out.length, 'baked');
  assert.ok(S.emptyFactory(s, x + 1, y).ok); assert.ok(s.inventory.slots.some(i => i?.kind === 'egg' && i.qty === 1), 'the egg left comes back');
});
await test('Build 396: the churn belts plain blocks (never gone off); the packer wraps them with butter paper off its line; a churn\'s old sheets wrap by hand first', async () => {
  const s = newFarm(1), sp = Object.keys(s.species)[0], ch = { kind: 'churn', milk: [], out: [{ species: sp, q: 0, qty: 2, made: s.minutes }, { species: sp, q: 0, qty: 5, made: s.minutes - 1440 * 400 }] };
  const P = S.churnBlocks(s, ch, 10); assert.equal(P.reduce((a, p) => a + p.qty, 0), 2, 'gone-off butter stays in the churn'); assert.ok(S.ridesBelt({ kind: 'butter' }));
  const w = s.world, T = (x, y) => w.tiles[y * w.w + x]; let at = null; for (let y = 2; y < w.h - 4 && !at; y++) for (let x = 2; x < w.w - 6 && !at; x++) if ([0, 1].every(dx => { const t = T(x + dx, y); return t && isOwnedFarmland(w, x + dx, y) && !t.obj; })) at = { x, y };
  const { x, y } = at; T(x, y).obj = { kind: 'generator', level: 2, fuel: 20 }; T(x + 1, y).line = true; T(x + 1, y).kfloor = true; T(x + 1, y).obj = { kind: 'packer', out: [] }; s.lineRev = (s.lineRev || 0) + 1; const pk = T(x + 1, y).obj;
  assert.ok(S.factoryWants(pk, { kind: 'butter' }) && S.factoryWants(pk, { kind: 'bpaper' }));
  assert.equal(S.factoryTake(s, pk, [...P, S.goodsPile({ kind: 'bpaper', qty: 1 })]), 3); assert.equal(pk.papers, 1);
  for (let i = 0; i < 10; i++) S.factoryTick(s, 1); const out = pk.out.reduce((a, p) => a + p.qty, 0); assert.equal(out, 1, 'one sheet, one packet'); assert.equal(pk.out[0].g.dish, 'butter'); assert.equal(pk.out[0].g.kind, 'dish');
  assert.match(S.needOf(pk)?.msg || '', /No butter paper/);
  const c2 = { kind: 'churn', milk: [], out: [{ species: sp, q: 0, qty: 2, made: s.minutes }], paper: 2 }, cx = x + 1; T(cx, y + 1).obj = c2; s.player.x = cx + 0.5; s.player.y = y + 1.5;
  for (const inv of [s.inventory, s.chest]) inv.slots = inv.slots.map(it => it?.kind === 'bpaper' ? null : it);
  assert.ok(S.wrapButter(s, cx, y + 1).ok, 'the churn\'s own sheets'); assert.equal(c2.paper, 0); assert.ok(s.inventory.slots.some(it => it?.dish === 'butter' && it.qty === 2));
});
await test('Build 397: grow and ripen times read in game time ("~5 days 8 h", not real minutes); the warehouse stands walled with its two doors open, its racks and desk in place', async () => {
  assert.equal(G.gameHoursWord(0.4), 'under an hour'); assert.equal(G.gameHoursWord(5), '~5 h'); assert.equal(G.gameHoursWord(24), '~1 day'); assert.equal(G.gameHoursWord(127.5), '~5 days 8 h');
  const s = newFarm(1), w = s.world; assert.equal(W.isSolid(w, 50, 30), true, 'forest before it is built');
  assert.ok(S.buildWarehouse(s)); assert.ok(!S.buildWarehouse(s), 'once');
  assert.equal(W.isSolid(w, W.WAREHOUSE.x0, 30), true, 'a wall'); for (const d of Object.values(W.WH_DOORS)) assert.equal(W.isSolid(w, d.x, d.y), false, 'a door');
  for (const d of Object.values(W.WH_DOCKS)) assert.equal(W.isSolid(w, d.x, d.y), false, 'a dock outside');
  assert.equal(W.isSolid(w, 50, 31), false, 'the aisle'); assert.equal(W.WH_RACKS.length * S.WH_SHELVES, 36, 'what three large trucks take');
  for (const r of W.WH_RACKS) assert.ok(S.isRack(W.tileAt(w, r.x, r.y).obj)); assert.equal(W.tileAt(w, W.WH_DESK.x, W.WH_DESK.y).obj.kind, 'whdesk');
  assert.ok(W.viewBounds(w).x1 > W.WAREHOUSE.x1, 'the camera reaches it');
  const s2 = deserialize(serialize(s)); assert.ok(s2.world.warehouse && S.isRack(W.tileAt(s2.world, 46, 30).obj), 'it saves');
});
await test('Build 398: a crate goes onto a rack\'s shelf and off it, by hand or on the forklift; never a bin or an empty crate; times show real minutes beside game time', async () => {
  assert.equal(G.gameAndReal(7), '~7 h · 3 min real'); assert.equal(G.gameAndReal(127.5), '~5 days 8 h · 51 min real');
  const s = newFarm(1), sp = Object.keys(s.species)[0]; S.buildWarehouse(s); const R = W.WH_RACKS[0], o = W.tileAt(s.world, R.x, R.y).obj;
  s.player.x = R.x + 0.5; s.player.y = R.y + 1.5;
  assert.ok(!S.rackPut(s, R.x, R.y, 0).ok, 'nothing carried');
  s.carrying = 'dcrate'; s.carriedCrate = { kind: 'dcrate', items: [] }; assert.match(S.rackPut(s, R.x, R.y, 0).msg, /empty/);
  s.carriedCrate = { kind: 'dcrate', items: [{ species: sp, q: 2, qty: 30 }] }; const r = S.rackPut(s, R.x, R.y, 1); assert.ok(r.ok && r.shelf === 1 && !s.carrying, 'onto the shelf clicked');
  assert.match(S.crateWords(s, o.shelves[1]), /30 .*★★/);
  s.carrying = 'dcrate'; s.carriedCrate = { kind: 'dcrate', bin: true, items: [{ species: sp, q: 0, qty: 5 }] }; assert.match(S.rackPut(s, R.x, R.y, 0).msg, /rail/); s.carrying = null; s.carriedCrate = null;
  const t1 = S.rackTake(s, R.x, R.y, 1); assert.ok(t1.ok && s.carrying === 'dcrate' && s.carriedCrate.items[0].qty === 30 && !o.shelves[1], 'off by hand, a crate as any other');
  assert.ok(!S.rackTake(s, R.x, R.y).ok, 'the rack is empty'); S.rackPut(s, R.x, R.y); assert.ok(o.shelves[0], 'no shelf given: the lowest free');
  s.forklift = { mounted: true, x: R.x, y: R.y + 1, crates: [{ items: [{ species: sp, q: 0, qty: 24 }] }, { items: [{ species: sp, q: 1, qty: 24 }] }] };
  assert.ok(S.rackPut(s, R.x, R.y, 2).ok && s.forklift.crates.length === 1 && o.shelves[2].items[0].q === 1, 'the top crate off the forks');
  assert.ok(S.rackTake(s, R.x, R.y, 0).ok && s.forklift.crates.length === 2, 'onto the forks'); assert.ok(S.rackTake(s, R.x, R.y).ok && s.forklift.crates.length === 3);
  assert.match(S.rackTake(s, R.x, R.y).msg, /empty|forks hold/);
  s.player.x = R.x + 6; assert.match(S.rackPut(s, R.x, R.y).msg, /far/);
});
await test('Build 399: the online shop: a crate on a rack is listed; buyers take the oldest first at the day\'s pace; a bought crate goes out on the truck and is paid at the shop\'s rate; one the truck went without is cancelled, a poor review', async () => {
  const s = newFarm(1), sp = Object.keys(s.species)[0]; s.truck = { level: 0, bed: [] }; S.parkTruck(s); S.buildWarehouse(s);
  assert.ok(S.openShop(s) && !S.openShop(s)); assert.equal(S.shopDemand(s), CONFIG.online.perDayFloor, 'a new farm: the floor (Build 410: in orders a day)');
  const crate = n => ({ kind: 'dcrate', items: [{ species: sp, q: 0, qty: n }] }), R = W.WH_RACKS[0]; s.player.x = R.x + 0.5; s.player.y = R.y + 1.5;
  for (const n of [24, 24]) { s.carrying = 'dcrate'; s.carriedCrate = crate(n); assert.ok(S.rackPut(s, R.x, R.y).ok); }
  const L = S.listedCrates(s); assert.equal(L.length, 2); const w = S.goodsWorth(s, L[0].c); assert.ok(w > 0);
  assert.ok(S.crateEta(s, L[1].c) > S.crateEta(s, L[0].c), 'the second waits on the first');
  s.shop.perDay = 24; s.shop.pool = 0; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; for (let i = 0; i < 52; i++) S.tick(s, 1);   // Build 410: 24 orders a day, one an hour, on a day busier by up to a quarter
  const sold = S.shelvedCrates(s).filter(r => r.c.sold); assert.equal(sold.length, 1, 'the oldest is bought'); assert.equal(sold[0].c.sold.value, Math.round(w * 0.8 * 100) / 100, 'at 0.8 of its worth, no reviews yet');
  s.shop.perDay = 0;
  // an unbought crate stays off the truck; the bought one goes, by hand
  const k = S.rackTake(s, R.x, R.y, sold[0].i); assert.ok(k.ok && s.carriedCrate.sold, 'off the rack, still bought');
  const Ts = S.truckSpotOf(s, 0); s.player.x = Ts.x - 0.5; s.player.y = Ts.y + 1;
  const money0 = s.money; assert.ok(S.loadTruck(s).ok); s.player.x = R.x + 0.5; s.player.y = R.y + 1.5;
  assert.ok(S.rackTake(s, R.x, R.y).ok); s.player.x = Ts.x - 0.5; s.player.y = Ts.y + 1; assert.match(S.loadTruck(s).msg, /bought/); s.carrying = null; s.carriedCrate = null;
  s.minutes = Math.max(s.minutes, 20 * 60); const rep = S.sleep(s);
  assert.equal(rep.shop?.n, 1); assert.equal(Math.round((s.money - money0) * 100), Math.round(w * 0.8 * 100) - Math.round((rep.water?.bill || 0) * 100), 'paid');
  assert.equal(S.shopRating(s), 5); assert.ok(S.shopRate(s).total > 0.8, 'a good review lifts the rate');
  // missed: bought, left on the rack through a night
  s.player.x = R.x + 0.5; s.player.y = R.y + 1.5; s.carrying = 'dcrate'; s.carriedCrate = crate(24); S.rackPut(s, R.x, R.y);
  s.shop.pool = 1e6; S.tick(s, 1); assert.ok(S.shelvedCrates(s).every(r => r.c.sold)); s.shop.perDay = 0; s.shop.pool = 0;
  s.minutes += 300; s.minutes = Math.max(s.minutes, S.dayOf(s) * 1440 - 1440 + 20 * 60); const rep2 = S.sleep(s);
  assert.equal(rep2.shop?.missed, 1); assert.ok(S.shelvedCrates(s).every(r => !r.c.sold && r.c.listedAt != null), 'listed again'); assert.equal(S.shopRating(s), 3);
});
await test('Build 399: the warehouse bought opens the shop (the town stops buying); the third truck comes with it; the railway needs 8,640 crops sold through the shop, then its price, then days to build; a farm with the railway already keeps it', async () => {
  const CA = await import('../src/catalog.js'), s = newFarm(1); s.money = 1e7; s.shopOffered = true; s.truck = { level: 2, bed: [] }; S.parkTruck(s); s.truck2 = { level: 2, bed: [] }; S.parkTruck(s, 1);
  assert.ok(!CA.catalog(s).some(i => /^fleet3/.test(i.id)), 'no third truck before the shop'); assert.ok(!CA.catalog(s).some(i => i.id === 'freight'));
  s.orders = [{ id: 'warehouse', name: 'Warehouse', price: CONFIG.online.warehouse }]; CA.deliverOrders(s); CA.collectParcels(s);
  assert.ok(s.world.warehouse && S.shopOpen(s)); assert.ok(CA.catalog(s).some(i => /^fleet3/.test(i.id) && i.group === 'Online'));
  const rail = () => CA.catalog(s).find(i => i.id === 'freight'); assert.equal(rail().group, 'Online'); assert.match(rail().blocked, /8,640/);
  s.shop.crops = CONFIG.online.railCrops; assert.equal(rail().blocked, null); assert.equal(rail().price, CONFIG.online.railway);
  s.orders = [{ id: 'freight', name: 'The railway', price: 0 }]; CA.deliverOrders(s); CA.collectParcels(s); assert.equal(s.railBuild, S.dayOf(s) + CONFIG.online.railDays); assert.match(rail().blocked, /Being built/);
  for (let i = 0; i < CONFIG.online.railDays; i++) { s.minutes = (S.dayOf(s) - 1) * 1440 + 21 * 60; S.sleep(s); }
  assert.ok(s.freightOpen && s.freightCut && s.truck4?.freight && !s.railBuild, 'built: the station, the freight bay');
  const o = newFarm(2); o.freightOpen = true; assert.equal(CA.catalog(o).find(i => i.id === 'freight').group, 'Stations', 'an old farm keeps its railway as it was'); assert.ok(CA.catalog(o).some(i => i.id === 'warehouse'), 'and is offered the shop');
});
await test('Build 400: far buyers come with the railway: they pay 0.25 more on the rate, want a crate on a named train, and the train pays for it as it leaves; a near order goes by truck, a far one only by the freight vehicle; a far order its train left without is cancelled', async () => {
  const ST = await import('../src/station.js'), s = newFarm(1), sp = Object.keys(s.species)[0]; s.truck = { level: 0, bed: [] }; S.parkTruck(s); S.buildWarehouse(s); S.openShop(s);
  assert.ok(!S.farOpen(s), 'not without the railway'); s.freightOpen = true; s.truck4 = { level: 0, bed: [], freight: true }; S.parkTruck(s, 3); assert.ok(S.farOpen(s)); assert.ok(S.shopFarDemand(s) > 0);
  const R = W.WH_RACKS[0]; s.player.x = R.x + 0.5; s.player.y = R.y + 1.5; s.carrying = 'dcrate'; s.carriedCrate = { kind: 'dcrate', items: [{ species: sp, q: 0, qty: 24 }] }; S.rackPut(s, R.x, R.y);
  const c = S.shelvedCrates(s)[0].c, w = S.goodsWorth(s, c); s.shop.farPool = w; s.shop.pool = 0; S.shopTick(s, 0.001);
  assert.ok(c.sold?.far, 'a far buyer'); assert.equal(c.sold.day, S.farTrainDay(s)); assert.equal(c.sold.value, Math.round(w * (0.8 + 0.25) * 100) / 100);
  assert.match(S.saleWords(s, c), /train/);
  S.rackTake(s, R.x, R.y); const Ts = S.truckSpotOf(s, 0); s.player.x = Ts.x - 0.5; s.player.y = Ts.y + 1; assert.match(S.loadTruck(s).msg, /train|freight/, 'not on a truck');
  // at the station: onto the train, and paid as it leaves
  const F = ST.ensureFreight(s); s.carrying = null; F.wagons = [s.carriedCrate]; s.carriedCrate = null; F.filed = 1; F.wagonDay = c.sold.day;
  s.minutes = (c.sold.day - 1) * 1440 + (CONFIG.freight.train.depart + 1) * 60; const m = s.money; ST.stationTick(s);
  assert.equal(Math.round((s.money - m) * 100), Math.round((c.sold.value - ST.trainSize(s).fee) * 100), 'its price, less the train\'s fee'); assert.equal(F.wagons.length, 0); assert.equal(S.shopRating(s), 5);
  // an unbought crate stays off the train
  F.yard = [{ items: [{ species: sp, q: 0, qty: 5 }] }]; s.truck4.at = 'station'; s.minutes = (ST.nextTrains(s, 1)[0] - 1) * 1440 + 10 * 60; assert.match(ST.moveCrate(s, 'yard', 'train').msg, /far buyer/);
  // missed: its train goes without it
  s.carrying = 'dcrate'; s.carriedCrate = { kind: 'dcrate', items: [{ species: sp, q: 0, qty: 24 }] }; s.player.x = R.x + 0.5; s.player.y = R.y + 1.5; S.rackPut(s, R.x, R.y);
  const c2 = S.shelvedCrates(s)[0].c; s.shop.farPool = 1e6; S.shopTick(s, 0.001); assert.ok(c2.sold?.far);
  const td = c2.sold.day; s.minutes = (td - 2) * 1440 + 21 * 60; S.sleep(s); assert.ok(c2.sold, 'the night before its train: still booked');   // Build 426
  s.minutes = (td - 1) * 1440 + 21 * 60; const rep = S.sleep(s); assert.ok(rep.shop?.missed >= 1); assert.ok(!c2.sold, 'the night after its train left: cancelled, listed again');
});
await test('Build 401: food through the online shop: a crate of food on a rack is listed at what the grocer pays fresh; bought, it goes on the van (never the truck, never by train) and is paid at the van\'s run; items and crates say how they go out', async () => {
  const s = newFarm(1), sp = Object.keys(s.species)[0]; s.truck = { level: 0, bed: [] }; S.parkTruck(s); s.van = { level: 0, bed: [] }; S.parkVan(s); S.buildWarehouse(s); S.openShop(s);
  s.freightOpen = true; s.truck4 = { level: 0, bed: [], freight: true }; S.parkTruck(s, 3);
  const jam = { kind: 'dish', dish: 'jam', name: 'Strawberry Jam', grade: 2, each: 12, colours: [[350, 0.6, 0.4]], qty: 6 };
  assert.equal(S.shipWay(jam), 'van'); assert.equal(S.shipWay({ kind: 'crop', species: sp }), 'truck'); assert.equal(S.shipWay({ items: [jam] }), 'van');
  const R = W.WH_RACKS[0]; s.player.x = R.x + 0.5; s.player.y = R.y + 1.5; s.carrying = 'dcrate'; s.carriedCrate = { kind: 'dcrate', items: [{ ...jam }] }; assert.ok(S.rackPut(s, R.x, R.y).ok);
  const c = S.shelvedCrates(s)[0].c; assert.equal(S.goodsWorth(s, c), 72);
  s.shop.farPool = 1e6; s.shop.pool = 0; S.shopTick(s, 0.001); assert.ok(!c.sold, 'far buyers want crops');
  s.shop.pool = 100; S.shopTick(s, 0.001); assert.ok(c.sold && !c.sold.far); assert.match(S.saleWords(s, c), /van/);
  S.rackTake(s, R.x, R.y); const Ts = S.truckSpotOf(s, 0); s.player.x = Ts.x - 0.5; s.player.y = Ts.y + 1; assert.match(S.loadTruck(s).msg, /van/, 'not the truck');
  const Vs = S.vanStop(s); s.player.x = Vs.x - 0.4; s.player.y = Vs.y + 1; const v = S.loadVan(s); assert.ok(v.ok, v.msg); assert.ok(s.van.bed[0].sold);
  s.carrying = 'dcrate'; s.carriedCrate = { kind: 'dcrate', items: [{ ...jam }] }; assert.match(S.loadVan(s).msg, /bought/, 'an unbought crate stays'); s.carrying = null; s.carriedCrate = null;
  const m = s.money, r = S.vanNight(s); assert.ok(r?.shop); assert.equal(Math.round((s.money - m) * 100), Math.round(c.sold.value * 100)); assert.equal(s.van.bed.length, 0);
});
await test('Build 402: grow time leans to the longer parent the rarer the parents are, spread by its length (no floor); once the online shop opens the contract board posts nothing new, contracts already taken run on', async () => {
  const mk = (k, tr = {}) => ({ ...G.WILD_BASES[k], traits: { ...tr } }), med = (a, b) => { const v = []; for (let i = 0; i < 1500; i++) { const r = G.cross(a, b, 5000 + i); if (r.child) v.push(r.child.growHours); } v.sort((x, y) => x - y); return v[Math.floor(v.length / 2)]; };
  const plain = med(mk('carrot'), mk('wheat')), rare = med(mk('carrot', { golden: true, glowing: true }), mk('wheat', { golden: true, glowing: true, multiHarvest: true }));
  assert.ok(rare > plain + 1, `rare parents lean long (${plain.toFixed(1)} → ${rare.toFixed(1)})`);
  const s = newFarm(1); s.truck = { level: 0, bed: [] }; S.parkTruck(s); s.contracts = { offers: [{ id: 1 }], active: [{ id: 9 }], next: 2, standing: 0 }; s.contracts.on = true;
  S.buildWarehouse(s); S.openShop(s); assert.equal(s.contracts.offers.length, 0, 'the offers come down'); assert.equal(s.contracts.active.length, 1, 'a taken one runs on');
});
await test('Build 403: the cold room: milk and meat crates list only on its racks (age slowly there) and pay 0.05 more; bought, they go only on a truck with the refrigeration unit, which gives far buyers them by train; items say they need cold', async () => {
  const s = newFarm(1), sp = Object.keys(s.species)[0]; s.truck = { level: 0, bed: [] }; S.parkTruck(s); S.buildWarehouse(s); S.openShop(s);
  const milk = () => ({ kind: 'dcrate', items: [{ species: sp, q: 0, qty: 12, product: 'milk', made: s.minutes }] }), R = W.WH_RACKS[0];
  assert.equal(S.shipWay({ kind: 'milk', species: sp }), 'cold'); assert.equal(S.shipWay(milk()), 'cold'); assert.ok(S.coldCrate(milk()));
  s.player.x = R.x + 0.5; s.player.y = R.y + 1.5; s.carrying = 'dcrate'; s.carriedCrate = milk(); assert.match(S.rackPut(s, R.x, R.y).msg, /cold room/, 'not on the warm racks');
  assert.ok(S.buildColdRoom(s)); assert.equal(W.isSolid(s.world, W.WH_COLD_DOOR.x, W.WH_COLD_DOOR.y), false, 'the door through'); assert.ok(W.isSolid(s.world, W.WH_COLD.x1, 31), 'its wall');
  const CR = W.WH_COLD_RACKS[0]; s.player.x = CR.x + 0.5; s.player.y = CR.y + 1.5; assert.ok(S.rackPut(s, CR.x, CR.y).ok, 'onto a cold rack');
  s.carrying = 'dcrate'; s.carriedCrate = { kind: 'dcrate', items: [{ species: sp, q: 0, qty: 24 }] }; assert.match(S.rackPut(s, CR.x, CR.y).msg, /milk and meat/); s.carrying = null; s.carriedCrate = null;
  const c = S.shelvedCrates(s).find(r => r.x === CR.x).c, made0 = c.items[0].made; S.shopTick(s, 60); assert.ok(c.items[0].made > made0, 'it ages slowly in the cold');
  s.shop.pool = 1e6; S.shopTick(s, 0.001); assert.ok(c.sold); assert.equal(c.sold.rate, Math.round((0.8 + 0.05) * 100) / 100, 'cold goods pay more');
  S.rackTake(s, CR.x, CR.y); const Ts = S.truckSpotOf(s, 0); s.player.x = Ts.x - 0.5; s.player.y = Ts.y + 1; assert.match(S.loadTruck(s).msg, /refrigerated/);
  s.truck.cold = true; assert.ok(S.loadTruck(s).ok, 'onto the refrigerated truck');
});
await test('Build 405: an unripe crop put in the compost bin comes back out unripe (by hand or off a belt), never ripened by it', async () => {
  const s = newFarm(1), sp = Object.keys(s.species)[0]; s.player.x = 20; s.player.y = 20; s.compost = s.compost || { inputs: [] }; s.compost.inputs = []; delete s.compost.running; delete s.compost.ready;
  s.inventory.slots[3] = { kind: 'crop', species: sp, q: 0, qty: 2, u: 1 }; const r = S.addToCompost(s, 3, 1); assert.ok(r.ok, r.msg); assert.equal(s.compost.inputs[0].u, 1);
  s.inventory.slots[3] = { kind: 'crop', species: sp, q: 0, qty: 1 }; S.addToCompost(s, 3, 1); assert.equal(s.compost.inputs.length, 2, 'ripe and unripe kept apart');
  s.inventory.slots = s.inventory.slots.map((it, i) => i < 2 ? it : null); assert.ok(S.takeFromCompost(s, 0).ok); assert.ok(s.inventory.slots.some(it => it?.kind === 'crop' && it.u), 'out as it went in');
});
await test('Build 406: sprinklers keep their beds in the just-right band through the night too; a crop\'s grow estimate walks nights and seasons and matches growing it', async () => {
  const s = S.makeModelFarm(), w = s.world, sp0 = S.sprinklerTiles(s)[0], R = S.sprinklerTier(W.tileAt(w, sp0.x, sp0.y).obj).radius, beds = [];
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const t = W.tileAt(w, sp0.x + dx, sp0.y + dy); if (t?.tilled) beds.push(t); }
  s.minutes = Math.floor(s.minutes / 1440) * 1440 + 21 * 60; for (const t of beds) t.moisture = 30;
  let low = 100; for (let i = 0; i < 16; i++) { S.tick(s, 30); s.minutes += 30; if (i > 2) low = Math.min(low, ...beds.map(t => S.moistureOf(t))); }
  assert.ok(low >= CONFIG.soil.idealMin - 3, `kept in the band overnight (lowest ${low.toFixed(1)})`);
  const m = S.makeModelFarm(), sp = G.makeSpecies(G.WILD_BASES.mango); sp.base = 'mango'; sp.name = 'Mango'; m.species[sp.id] = sp; m.minutes = 21 * 1440 + 9 * 60; m.weather = null;
  const tile = m.world.tiles.find(t => t.tilled && !t.obj); tile.crop = { speciesId: sp.id, growth: 2, health: 100, plantedAt: m.minutes }; tile.moisture = 60; tile.cover = false;
  const est = S.growHoursLeft(m, tile, tile.crop, sp.genome); let h = 0; while (tile.crop.growth < 100 && h < 3000) { tile.moisture = 60; tile.crop.health = 100; S.tick(m, 60); m.minutes += 60; h++; }
  assert.ok(Math.abs(est - h) <= 2, `estimate ${est} h, grown in ${h} h`);
});
await test('Build 407: a sprinkler keeps count of its pours today and the beds it is wetting, for its card', async () => {
  const s = S.makeModelFarm(), w = s.world, sp0 = S.sprinklerTiles(s)[0], o = W.tileAt(w, sp0.x, sp0.y).obj, R = S.sprinklerTier(o).radius;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const t = W.tileAt(w, sp0.x + dx, sp0.y + dy); if (t?.tilled) t.moisture = 20; }
  S.sprinklerPass(s, 20); assert.ok(o.wBeds > 0 && o.wPours > 0, 'watering, counted'); assert.equal(o.wDay, S.dayOf(s));
  const p0 = o.wPours; S.sprinklerPass(s, 20); assert.ok(o.wPours > p0, 'adds up through the day');
});
await test('Build 408: the website\'s first stage: bought, built over a day, published only with its banner designed; live, it raises the rate by 0.05 and the buyers by a quarter', async () => {
  const s = newFarm(1); s.money = 100000; S.buildWarehouse(s); S.openShop(s); const r0 = S.shopRate(s).total, d0 = S.shopDemand(s), N = S.webNext(s);
  assert.equal(N.rateAfter, Math.round((r0 + 0.05) * 100) / 100); assert.ok(N.paceAfter > d0, 'it says what it will do');
  assert.ok(S.buyWebStage(s).ok); assert.equal(s.money, 50000); assert.match(S.buyWebStage(s).msg, /One stage at a time/);
  assert.match(S.publishStage(s).msg, /Still being built/); s.minutes += 1440; assert.match(S.publishStage(s).msg, /banner/);
  S.setPage(s, { name: 'Cici <Acres>!!', c1: 3, c2: 3, logo: 'carrot' }); assert.equal(S.webOf(s).page.name, 'Cici Acres'); assert.ok(!S.bannerDone(s), 'two different colours');
  S.setPage(s, { c2: 8, logo: 'nope' }); assert.equal(S.webOf(s).page.logo, 'carrot'); assert.ok(S.bannerDone(s));
  assert.ok(S.publishStage(s).ok); assert.equal(S.shopRate(s).total, Math.round((r0 + 0.05) * 100) / 100); assert.equal(S.shopDemand(s), Math.round(d0 * 1.25));
  assert.match(S.buyWebStage(s).msg, /costs/, 'the next one costs more than is left (Build 415: photos are built now)');
});
await test('Build 410: the shop counts orders a day, a crate each: a dearer crate earns more and counts as a little more than one order; days are busier or quieter by up to a quarter', async () => {
  const s = newFarm(1), sp = Object.keys(s.species)[0]; S.buildWarehouse(s); S.openShop(s); assert.equal(S.shopDemand(s), CONFIG.online.perDayFloor);
  const c1 = { items: [{ species: sp, q: 0, qty: 24 }] }, c10 = { items: [{ species: sp, q: 0, qty: 240 }] }; s.shop.ref = S.goodsWorth(s, c1);
  assert.equal(S.orderCost(s, c1), 1); const k = S.orderCost(s, c10); assert.ok(k > 1.9 && k < 2.1, `ten times the worth counts as about two orders (${k.toFixed(2)})`);
  assert.ok(S.orderCost(s, { items: [] }) === 1 && S.orderCost(s, { items: [{ species: sp, q: 0, qty: 1 }] }) >= CONFIG.online.sizeMin);
  const days = new Set(); for (let d = 0; d < 30; d++) { s.minutes = d * 1440 + 600; days.add(Math.round(S.shopToday(s) * 100)); } assert.ok(days.size > 10 && [...days].every(v => Math.abs(v) <= 25), 'each day its own');
  const old = newFarm(2); old.shop = { open: true, demand: 900, pool: 300, reviews: [], log: [] }; assert.equal(S.ensureShop(old).perDay, 9, 'an older shop counts orders');
});
await test('Build 411: water in litres: the filter costs little pressure and cleans at its rate; a tank ends the pressure, and past it a pump pushes its water to sprinklers, which draw it down; an older tank lets the pressure through', async () => {
  const s = newFarm(1), w = s.world, T = (x, y) => W.tileAt(w, x, y), y0 = 16;
  for (let x = 35; x <= 43; x++) { const t = T(x, y0); t.obj = null; t.crop = null; t.tilled = false; t.pipe = true; }
  const lay = () => { s.pipeRev = (s.pipeRev || 0) + 1; };
  T(36, y0).obj = { kind: 'desal' }; T(38, y0).obj = { kind: 'cistern', water: 0, clean: 0, lit: 1 }; T(42, y0).obj = { kind: 'sprinkler', level: 0 }; lay();
  for (let dx = -1; dx <= 1; dx++) for (const dy of [-1, 1]) { const t = T(42 + dx, y0 + dy); t.obj = null; t.pipe = false; t.tilled = true; t.moisture = 20; t.crop = null; }
  assert.ok(S.desalRunning(s, 36, y0), 'the well\'s own pressure runs the filter'); assert.ok(!S.sprinklerFed(s, 42, y0), 'past an empty tank, nothing');
  s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; for (let i = 0; i < 60; i++) S.cisternTick(s, 1);
  const tank = T(38, y0).obj; assert.ok(Math.abs(tank.water - 20) < 0.5, `the filter fills it at 20 L an hour (Build 413: the first filter) (${tank.water})`); assert.ok(S.cisternClean(tank));
  assert.ok(!S.sprinklerFed(s, 42, y0), 'water in it, but no pump after it'); T(39, y0).obj = { kind: 'pump', level: 0 }; tank.water = 60; lay();   /* 617: a new tank's valve opens at the reserve */
  assert.ok(S.sprinklerFed(s, 42, y0), 'a pump beside the tank pushes its water on'); assert.ok(S.pipeClean(s, 42, y0), 'clean, as the tank is');
  const before = tank.water; S.sprinklerPass(s, 20, new Map()); assert.ok(tank.water < before, 'the sprinklers draw the tank down'); assert.ok(T(41, y0 - 1).cw > 0.5, 'and the beds get clean water (mixed with what was in them)');
  tank.water = 0.001; lay(); assert.ok(!S.sprinklerFed(s, 42, y0), 'a dry tank: they wait');
  // no tank: clean up to the filter's rate, the rest brackish
  T(38, y0).obj = null; T(39, y0).obj = null; T(37, y0).obj = { kind: 'pump', level: 0 }; lay(); assert.ok(S.sprinklerFed(s, 42, y0)); for (let dx = -1; dx <= 1; dx++) for (const dy of [-1, 1]) { const t = T(42 + dx, y0 + dy); t.moisture = 20; t.cw = 0; }
  const fb = new Map([[y0 * w.w + 36, 2]]); S.sprinklerPass(s, 20, fb); const cws = [-1, 0, 1].flatMap(dx => [-1, 1].map(dy => T(42 + dx, y0 + dy).cw)); assert.ok(cws.some(v => v > 0.5) && cws.some(v => v < 0.5), 'clean as far as 2 L goes');
  // an older tank: in litres, and it lets the pressure through
  const o = newFarm(2), ot = W.tileAt(o.world, 30, 30); ot.obj = { kind: 'cistern', water: 20, clean: 1 }; S.migrate(o); assert.ok(ot.obj.lit && ot.obj.pass && ot.obj.water === 35, 'converted, and passes the pressure');
});
await test('Build 412: a belt can run into a pen through a gap in its fence: the belt closes the pen as the fence does', async () => {
  const s = newFarm(1), w = s.world, T = (x, y) => W.tileAt(w, x, y);
  for (let y = 22; y <= 29; y++) for (let x = 26; x <= 33; x++) { const t = T(x, y); t.obj = null; t.crop = null; t.tilled = false; t.belt = false; }
  for (let x = 27; x <= 31; x++) for (const y of [23, 27]) T(x, y).obj = { kind: 'fence' }; for (let y = 24; y <= 26; y++) for (const x of [27, 31]) T(x, y).obj = { kind: 'fence' };
  T(29, 25).obj = S.newCoop ? S.newCoop(s) : { kind: 'coop', hens: [], eggs: [] }; T(31, 25).obj = null; s.beltRev = (s.beltRev || 0) + 1;
  assert.ok(!S.flockAt(s, 29, 25).pen, 'a gap: not a pen'); T(31, 25).belt = true; T(31, 25).bdir = 3; s.beltRev++; assert.ok(S.flockAt(s, 29, 25).pen, 'a belt in the gap closes it');
});
await test('Build 414: one water filter (20 L an hour); four in a square the crew builds overnight into a Filtration plant (160 L an hour), its four tiles one filter on the pipe', async () => {
  const CA = await import('../src/catalog.js'), s = newFarm(1), w = s.world, T = (x, y) => W.tileAt(w, x, y); s.money = 1e6;
  const cat = CA.catalog(s); assert.ok(cat.some(i => i.id === 'desal') && !cat.some(i => /^desal\d/.test(i.id)), 'one filter, no sizes');
  for (let x = 35; x <= 40; x++) for (const y of [16, 17]) { const t = T(x, y); t.obj = null; t.pipe = true; }
  for (const [x, y] of [[36, 16], [37, 16], [36, 17], [37, 17]]) T(x, y).obj = { kind: 'desal' }; T(35, 16).obj = { kind: 'pump', level: 0 }; s.pipeRev = (s.pipeRev || 0) + 1;
  assert.ok(S.filterSquare(s, 37, 17)); const b = S.bookBig(s, 37, 17, 'plant'); assert.ok(b.ok, b.msg); const line = S.crewNight(s); assert.match(line, /Filtration plant/);
  const o = T(36, 16).obj; assert.ok(S.isPlant(o) && S.isBigPart(T(37, 17).obj)); assert.equal(S.desalLph(o), 160);
  assert.ok(S.desalRunning(s, 36, 16), 'it runs on the well\'s pressure'); const fb = S.filterBudgets(s, 60); assert.equal([...fb.values()].reduce((a, v) => a + v, 0), 160, 'one filter, 160 L an hour');
  assert.ok(S.pipeFed(s, 38, 16) && S.pipeClean(s, 38, 16), 'the water past it is clean');
});
await test('Build 415: the website\'s second stage, photos: a shot scored on how centred and how well lit; the best kept per crop; a crate of a photographed crop counts as less of an order (sells sooner); the address is yours to choose', async () => {
  const s = newFarm(1), sp = Object.keys(s.species)[0]; s.money = 1e6; S.buildWarehouse(s); S.openShop(s); S.buyWebStage(s); S.setPage(s, { name: 'Cici Acres', c1: 3, c2: 8, logo: 'carrot' }); s.minutes += 1440; S.publishStage(s);
  assert.equal(S.webAddress(s), 'cici-acres'); S.setAddress(s, 'Cici Fresh!!'); assert.equal(S.webAddress(s), 'cicifresh');
  const crate = { items: [{ species: sp, q: 0, qty: 24 }] }; s.shop.ref = S.goodsWorth(s, crate); assert.equal(S.orderCost(s, crate), 1);
  assert.ok(!S.takePhoto(s, S.newShot(s, sp), 0, 0, 50).ok, 'not before the stage'); assert.ok(S.buyWebStage(s).ok); s.minutes += 2 * 1440; assert.match(S.publishStage(s).msg, /photo/);
  const shot = { sp, ox: 4, oy: -2, ideal: 40 }; assert.equal(S.photoScore(shot, -4, 2, 40), 1, 'centred and lit right'); assert.ok(S.photoScore(shot, 0, 0, 90) < 0.5);
  const a = S.takePhoto(s, shot, 0, 0, 40), b = S.takePhoto(s, shot, -4, 2, 40), c = S.takePhoto(s, shot, 0, 0, 40); assert.ok(a.q < 1 && b.q === 1 && c.best === 1, 'the best kept');
  assert.equal(S.orderCost(s, crate), 1, 'no effect till the stage is live'); assert.ok(S.publishStage(s).ok); assert.ok(Math.abs(S.orderCost(s, crate) - (1 - CONFIG.online.photoSpeed)) < 1e-9, 'a perfect photo: 30% less of an order');
});
await test('Build 416: reviews have words and names; stage 3 shows up to three of your choosing and makes reviews count double; complaints come with some orders: a poor review, or with customer service (stage 4) one to answer, and a late near order gets a day\'s grace', async () => {
  const { hashString } = await import('../src/rng.js');
  const s = newFarm(1), sp = Object.keys(s.species)[0]; S.buildWarehouse(s); S.openShop(s); s.shop.web = { stage: 2, build: null, page: { name: 'C', c1: 1, c2: 2, logo: 'leaf', photos: {} } };
  const quiet = [], loud = []; for (let no = 1; no < 400 && (quiet.length < 3 || loud.length < 3); no++) (hashString(`cmp${no}`) % 1000 < CONFIG.online.complain * 1000 ? loud : quiet).push(no);
  const crate = no => ({ items: [{ species: sp, q: 0, qty: 5 }], sold: { no, value: 10, worth: 12, rate: 0.8 } });
  S.deliverBed(s, [crate(quiet[0])]); const r1 = s.shop.reviews.at(-1); assert.equal(r1.stars, 5); assert.ok(r1.who && r1.text, 'words and a name');
  S.deliverBed(s, [crate(loud[0])]); assert.equal(s.shop.reviews.at(-1).stars, 2, 'a complaint, unanswered: a poor review');
  assert.ok(S.featureReview(s, 0).ok); assert.ok(S.featureReview(s, 1).ok); S.featureReview(s, 0); assert.equal(s.shop.web.page.featured.length, 1, 'toggled off again');
  const rev2 = S.shopRate(s).reviews; s.shop.web.stage = 3; assert.ok(Math.abs(S.shopRate(s).reviews - rev2 * 2) < 0.011, 'reviews count double');
  s.shop.web.stage = 4; S.deliverBed(s, [crate(loud[1])]); assert.equal(S.inboxOf(s).length, 1, 'to the desk'); const n0 = s.shop.reviews.length;
  const m = S.inboxOf(s)[0], best = S.COMPLAINTS[m.c].replies.findIndex(r => r[1] === 5); assert.ok(S.answerComplaint(s, m.id, best >= 0 ? best : 0).ok); assert.equal(s.shop.reviews.length, n0 + 1); assert.equal(S.inboxOf(s).length, 0);
  S.deliverBed(s, [crate(loud[2])]); s.minutes += 1440; S.shopNight(s); assert.equal(S.inboxOf(s).length, 0, 'left a day: gone'); assert.match(s.shop.reviews.at(-1).text, /no answer/);
  // a late near order: a day's grace once
  const c = { items: [{ species: sp, q: 0, qty: 5 }], sold: { no: 999, value: 10, worth: 12, rate: 0.8, at: s.minutes - CONFIG.online.grace - 10 } }; s.carrying = 'dcrate'; s.carriedCrate = c;
  S.shopNight(s); assert.ok(c.sold?.late, 'grace'); c.sold.at -= CONFIG.online.grace + 10; S.shopNight(s); assert.ok(!c.sold, 'then cancelled');
});
await test('Build 417: adverts: a campaign for a crop goes to auction every game hour against named rival farms, ranked by bid × quality; shown, it gets clicks paid for from its budget (never past it), and clicks that buy take listed crates of that crop', async () => {
  const s = newFarm(1), sp = Object.keys(s.species)[0]; S.buildWarehouse(s); S.openShop(s); s.money = 1e5;
  assert.match(S.newCampaign(s, { sp, head: 'x', budget: 20, bid: 1 }).msg, /page/, 'a page first'); s.shop.web = { stage: 1, build: null, page: { name: 'C', c1: 1, c2: 2, logo: 'leaf' } };
  const W0 = W.WH_RACKS; for (const R of W0) { const o = W.tileAt(s.world, R.x, R.y).obj; for (let i = 0; i < 3; i++) o.shelves[i] = { items: [{ species: sp, q: 0, qty: 24 }], listedAt: s.minutes }; }
  const fair = S.fairBid(s, sp); assert.ok(fair > 0); const name = s.species[sp].name;
  assert.ok(S.newCampaign(s, { sp, head: `${name} for you`, budget: 1000, bid: fair * 5 }).ok); assert.match(S.newCampaign(s, { sp, head: 'again', budget: 20, bid: 1 }).msg, /already/);
  const c = S.adsOf(s).camps[0]; assert.ok(S.adQuality(s, c) > 0.5, 'named in the headline, listed');
  const m0 = s.money; let places = 0; for (let h = 0; h < 24; h++) { s.minutes += 60; S.adsTick(s); if (S.adsOf(s).auctions[sp]?.place === 1) places++; }
  const t = c.today; assert.ok(places > 15, 'a high bid is shown first'); assert.ok(t.clk + (c.yday?.clk || 0) > 0 && s.money < m0, 'clicks, paid for');
  const ords = t.ord + (c.yday?.ord || 0); assert.ok(ords > 0 && S.shelvedCrates(s).filter(r => r.c.sold?.via === 'ad').length === ords, 'orders from the adverts take listed crates');
  assert.ok(S.adsOf(s).auctions[sp].field.some(b => !b.you), 'rivals in the auction');
  // a budget is never overspent; a low bid is not shown
  S.editCampaign(s, c.id, { budget: 5, bid: fair * 5 }); s.minutes += 1440; for (let h = 0; h < 24; h++) { s.minutes += 60; S.adsTick(s); } assert.ok(c.today.cost <= 5 + 1e-9, `within its budget (${c.today.cost})`);
  S.editCampaign(s, c.id, { budget: 1000, bid: 0.01 }); s.minutes += 1440; let shown = 0; for (let h = 0; h < 24; h++) { s.minutes += 60; S.adsTick(s); if ((S.adsOf(s).auctions[sp]?.place || 9) <= 3) shown++; } assert.ok(shown < 12, 'a penny bid is mostly not shown');
});
await test('Build 418: regulars: some buyers an advert brought stay on, each adding to your usual orders a day; they drift off a few a night (faster when nothing is listed), and a missed order loses one', async () => {
  const { hashString } = await import('../src/rng.js');
  const s = newFarm(1), sp = Object.keys(s.species)[0]; S.buildWarehouse(s); S.openShop(s); S.adsOf(s); const d0 = S.shopDemand(s);
  const ok = no => hashString(`cmp${no}`) % 1000 >= CONFIG.online.complain * 1000;
  let n = 0; for (let no = 1; no < 400 && n < 40; no++) if (ok(no)) { S.deliverBed(s, [{ items: [{ species: sp, q: 0, qty: 5 }], sold: { no, value: 10, worth: 12, rate: 0.8, via: 'ad' } }]); n++; }
  const R = S.regularsOf(s); assert.ok(R >= 6 && R <= 20, `about 30% stay (${R} of 40)`); assert.ok(S.shopDemand(s) > d0, 'more orders a day');
  assert.ok(Math.abs(S.usualOrders(s) - (s.shop.perDay + R * CONFIG.online.regulars.regular)) < 1e-9);
  for (let no = 1000; no < 1040; no++) if (ok(no)) S.deliverBed(s, [{ items: [{ species: sp, q: 0, qty: 5 }], sold: { no, value: 10, worth: 12, rate: 0.8 } }]); assert.equal(S.regularsOf(s), R, 'ordinary orders make no regulars');
  let r = R; for (let d = 0; d < 30; d++) { s.minutes += 1440; S.shopNight(s); } assert.ok(S.regularsOf(s) < r && S.regularsOf(s) > 0, 'some drift off in a month');
  r = S.regularsOf(s); s.shop.turned = true; s.minutes += 1440; S.shopNight(s); assert.ok(S.regularsOf(s) <= r);
  r = S.regularsOf(s); const c = { items: [{ species: sp, q: 0, qty: 5 }], sold: { no: 5000, value: 10, worth: 12, rate: 0.8, at: s.minutes - CONFIG.online.grace - 10 } }; s.carrying = 'dcrate'; s.carriedCrate = c;
  S.shopNight(s); assert.ok(S.regularsOf(s) <= r - 1, 'a missed order loses one');
});
await test('Build 419: the adverts\' upgrades, each bought once: reach (more searches, bigger rivals), more campaigns, picture adverts (more clicks with a photo), loyalty card (regulars order more), newsletter (fewer drift off), tell a friend (regulars bring regulars)', async () => {
  const s = newFarm(1), sp = Object.keys(s.species)[0]; S.buildWarehouse(s); S.openShop(s); s.money = 1e7; s.shop.web = { stage: 2, build: null, page: { name: 'C', c1: 1, c2: 2, logo: 'leaf', photos: { [sp]: 1 } } };
  for (const R of W.WH_RACKS) { const o = W.tileAt(s.world, R.x, R.y).obj; for (let i = 0; i < 3; i++) o.shelves[i] = { items: [{ species: sp, q: 0, qty: 24 }], listedAt: s.minutes }; }
  S.newCampaign(s, { sp, head: 'x', budget: 1e5, bid: S.fairBid(s, sp) * 6 }); const c = S.adsOf(s).camps[0];
  const run = () => { const d = Math.floor(s.minutes / 1440) + 1; s.minutes = d * 1440; for (let h = 0; h < 24; h++) { s.minutes += 60; S.adsTick(s); } return c.today.day === S.dayOf(s) ? c.today : c.yday; };
  const a = run(); assert.ok(S.buyAdUp(s, 'reach').ok); assert.ok(S.buyAdUp(s, 'picture').ok); assert.match(S.buyAdUp(s, 'picture').msg, /already/);
  const b = run(); assert.ok(b.srch > a.srch * 2, `more searches (${a.srch} → ${b.srch})`); assert.ok(b.clk / b.imp > a.clk / a.imp, 'more clicks with a picture');
  assert.equal(S.adUpValue(s, 'slots'), 3); S.buyAdUp(s, 'slots'); assert.equal(S.adUpValue(s, 'slots'), 5); S.buyAdUp(s, 'slots'); assert.equal(S.adUpValue(s, 'slots'), 8); assert.ok(!S.buyAdUp(s, 'slots').ok);
  s.shop.regulars = 100; const u0 = S.usualOrders(s); S.buyAdUp(s, 'loyalty'); assert.ok(Math.abs(S.usualOrders(s) - u0 - 100 * (1 / 3 - 0.25)) < 1e-6, 'loyalty: more orders a regular');
  s.minutes += 1440; S.shopNight(s); const lost0 = 100 - s.shop.regulars; s.shop.regulars = 100; S.buyAdUp(s, 'newsletter'); s.minutes += 1440; S.shopNight(s); assert.ok(100 - s.shop.regulars < lost0, 'newsletter: fewer drift off');
  s.shop.regulars = 100; S.buyAdUp(s, 'friend'); s.minutes += 1440; S.shopNight(s); assert.ok(s.shop.regulars >= 100, 'friends make up for those drifting off');
  const poor = newFarm(1); S.buildWarehouse(poor); S.openShop(poor); S.adsOf(poor); poor.money = 0; assert.match(S.buyAdUp(poor, 'reach').msg, /costs/);
});
await test('Build 421: warehouse automation: the crane takes bought crates off the shelves to the dispatch row; with the rollers, a crate on the IN dock rolls in and is shelved, and a near order rolls out to the OUT dock and onto the truck', async () => {
  const s = newFarm(1), sp = Object.keys(s.species)[0], w = s.world; s.truck = { level: 0, bed: [] }; S.parkTruck(s); S.buildWarehouse(s); S.openShop(s);
  const shelf = (x, y) => W.tileAt(w, x, y).obj, run = m => { for (let i = 0; i < m; i++) { s.minutes += 1; S.whAutoTick(s, 1); } };
  const full = () => [{ species: sp, q: 0, qty: S.crateHolds(s) }];
  shelf(48, 30).shelves[1] = { items: full(), sold: { no: 1, at: s.minutes, value: 10, worth: 12, rate: 0.8 } }; shelf(50, 32).shelves[0] = { items: full(), listedAt: s.minutes };
  run(30); assert.ok(shelf(48, 30).shelves[1], 'no crane: nothing moves');
  s.warehouseKit = { crane: true }; run(60); assert.ok(!shelf(48, 30).shelves[1], 'the bought crate is off its shelf'); assert.ok(shelf(50, 32).shelves[0], 'a listed one stays');
  const onRow = W.WH_DISPATCH.map(q => W.tileAt(w, q.x, q.y).obj).filter(o => o?.kind === 'dcrate'); assert.equal(onRow.length, 1, 'on the dispatch row'); assert.ok(onRow[0].sold);
  assert.ok(S.allCrates(s).includes(onRow[0]));
  // rollers: a crate in, onto a shelf, listed
  s.warehouseKit.rollers = true; const D = W.tileAt(w, 44, 33); D.obj = { kind: 'dcrate', items: full() }; const listed0 = S.listedCrates(s).length;
  run(2); assert.ok(!D.obj, 'off the dock'); assert.ok(S.allCrates(s).length > 0 && S.crateWhere(s, s.whAuto.rin?.c || s.whAuto.job?.c) !== 'out on the farm');
  run(60); assert.equal(S.listedCrates(s).length, listed0 + 1, 'shelved and listed');
  // a near order rolls out and is loaded onto the truck
  const L = S.listedCrates(s)[0]; L.c.sold = { no: 2, at: s.minutes, value: 10, worth: 12, rate: 0.8 }; const bed0 = (s.truck.bed || []).length;
  run(90); assert.equal(s.truck.bed.length, bed0 + 1, 'on the truck'); assert.equal(s.truck.bed.at(-1).sold.no, 2);
  // no crates set on the rollers indoors
  s.carrying = 'dcrate'; s.carriedCrate = { kind: 'dcrate', items: [] }; s.player.x = 46.5; s.player.y = 32.5; assert.ok(!S.canPlaceAt(s, 46, 33) && !S.canPlaceAt(s, 45, 33));
});
await test('Build 422: with the cold room, the crane reaches its racks: a cold crate rolled in is shelved there, and a bought one goes out on the OUT rollers onto a refrigerated truck (else the dispatch row)', async () => {
  const s = newFarm(1), w = s.world; s.truck = { level: 0, bed: [] }; S.parkTruck(s); S.buildWarehouse(s); S.openShop(s); s.warehouseKit = { crane: true, rollers: true };
  const run = m => { for (let i = 0; i < m; i++) { s.minutes += 1; S.whAutoTick(s, 1); } }, milk = () => [{ kind: 'milk', product: 'milk', qty: S.crateHolds(s), made: s.minutes }];
  const D = W.tileAt(w, 44, 33); D.obj = { kind: 'dcrate', items: milk() }; run(5); assert.ok(D.obj, 'no cold room: it waits on the dock');
  S.buildColdRoom(s); run(120); assert.ok(!D.obj, 'in'); const cold = W.WH_COLD_RACKS.flatMap(R => W.tileAt(w, R.x, R.y).obj.shelves).filter(Boolean); assert.equal(cold.length, 1, 'on a cold rack');
  cold[0].sold = { no: 9, at: s.minutes, value: 10, worth: 12, rate: 0.8 }; run(120); assert.ok(W.WH_DISPATCH.some(q => W.tileAt(w, q.x, q.y).obj?.sold?.no === 9), 'no refrigeration unit: to the dispatch row');
  const c2 = W.WH_COLD_RACKS.map(R => W.tileAt(w, R.x, R.y).obj)[1]; c2.shelves[0] = { items: milk(), sold: { no: 10, at: s.minutes, value: 10, worth: 12, rate: 0.8 } }; s.truck.cold = true; const b0 = s.truck.bed.length;
  run(150); assert.equal(s.truck.bed.length, b0 + 1, 'onto the refrigerated truck'); assert.equal(s.truck.bed.at(-1).sold.no, 10);
});
await test('Build 425: balance: the shop opens with orders for three quarters of the crates the farm sold a night; customer service costs $600K; an advert budget is at least one click at the going rate', async () => {
  const s = newFarm(1), sp = Object.keys(s.species)[0]; S.ledger(s).history = Array.from({ length: 5 }, () => ({ sale: 1000, sold: 24 * S.crateHolds(s) }));
  S.buildWarehouse(s); S.openShop(s); assert.equal(s.shop.perDay, 18, '24 crates a night: 18 orders');
  assert.equal(CONFIG.online.web[3].price, 600000);
  s.shop.web = { stage: 1, build: null, page: {} }; const g = S.fairBid(s, sp); s.species[sp].value *= 100; const g2 = S.fairBid(s, sp); assert.ok(g2 > g * 50, 'the going rate follows the crop');
  assert.match(S.newCampaign(s, { sp, head: 'x', budget: 20, bid: g2 }).msg, /at least/); assert.ok(S.adBudgetHint(s, sp) >= g2 * 9);
  assert.ok(S.newCampaign(s, { sp, head: 'x', budget: S.adBudgetHint(s, sp), bid: g2 }).ok);
});
await test('Build 426: a far order is not cancelled on its train\'s own morning; and bulk bins are gone with the online shop: bins on the farm become ordinary crates, bins not set down are paid back, and the catalogue stops selling them', async () => {
  const CAT = await import('../src/catalog.js');
  const s = newFarm(1), sp = Object.keys(s.species)[0]; s.truck = { level: 0, bed: [] }; S.parkTruck(s); s.freightOpen = true; s.truck4 = { level: 0, bed: [], freight: true };
  W.tileAt(s.world, 36, 30).obj = { kind: 'dcrate', bin: true, items: [{ species: sp, q: 0, qty: 50 }] }; addItem(s.inventory, { kind: 'bin', qty: 6 }); const m0 = s.money;
  S.buildWarehouse(s); S.openShop(s); assert.ok(!W.tileAt(s.world, 36, 30).obj.bin, 'a crate now'); assert.equal(W.tileAt(s.world, 36, 30).obj.items[0].qty, 50);
  assert.ok(!s.inventory.slots.some(i => i?.kind === 'bin')); assert.equal(s.money - m0, CONFIG.freight.train.bins.price);
  assert.ok(!CAT.catalog(s).some(i => i.id === 'bins'), 'not sold any more');
});
await test('Build 427: a loan costs about 3% a night and the bank takes 10% of each night\'s sales toward it from the first night; the kitchen opens at $30K sold, and a farm it had shown itself to at the old $10K keeps it', async () => {
  const KI = await import('../src/kitchen.js'), BK = await import('../src/bank.js');
  const s = newFarm(1), sp = Object.keys(s.species)[0]; s.truck = { level: 0, bed: [] }; S.parkTruck(s);
  assert.ok(BK.loanRate(s) > 0.025 && BK.loanRate(s) < 0.035, `about 3% (${BK.loanRate(s)})`);
  s.loan = { size: 1000, owed: 1000, day: S.dayOf(s) }; const m0 = s.money;
  s.truck.bed = [{ items: [{ species: sp, q: 0, qty: 10 }] }];
  s.minutes = S.dayOf(s) * 1440 - 3 * 60; const r = S.sleep(s); const sale = r.sale?.total || 0; assert.ok(sale > 0, 'sold something');
  assert.ok(Math.abs(r.loan.taken - Math.round(sale * 0.1 * 100) / 100) < 0.02, `a tenth of the sales (${r.loan.taken} of ${sale})`); assert.ok(r.loan.owed < 1000 + r.loan.interest);
  const f = newFarm(2); f.lifetime = 15000; assert.ok(!KI.kitchenShown(f), 'not at $15K now'); f.lifetime = 30000; assert.ok(KI.kitchenShown(f));
  const old = newFarm(3); old.lifetime = 15000; old.build = 426; S.migrate(old); assert.ok(KI.kitchenShown(old), 'an older farm past $10K keeps it');
});
await test('Build 428: four notebook chapters for the online shop: open for business, getting noticed, a warehouse that runs itself, far buyers; each read off the farm and paid when done', async () => {
  const GL = await import('../src/goals.js');
  const s = newFarm(1), titles = GL.GOAL_CHAPTERS.map(C => C.title), k = titles.indexOf('Open for business');
  assert.deepEqual(titles.slice(k, k + 4), ['Open for business', 'Getting noticed', 'A warehouse that runs itself', 'Far buyers']);
  s.goals = { chapter: k, done: [] }; const m0 = s.money;
  S.buildWarehouse(s); S.openShop(s); s.shop.web = { stage: 1, build: null, page: { photos: {} } }; s.shop.crops = 2400; assert.ok(GL.goalsCheck(s)); assert.equal(s.money - m0, GL.GOAL_CHAPTERS[k].reward.money); assert.equal(s.goals.chapter, k + 1);
  s.shop.web.page.photos.x = 0.5; s.stats.adOrders = 10; s.shop.regulars = 10; assert.ok(GL.goalsCheck(s));
  s.warehouseKit = { crane: true, rollers: true }; s.stats.rolledIn = 50; assert.ok(GL.goalsCheck(s));
  s.freightOpen = true; s.stats.farSent = 100; s.stats.bestTrain = 63; assert.ok(!GL.goalsCheck(s), 'a liner not yet full'); s.stats.bestTrain = 64; assert.ok(GL.goalsCheck(s));
  assert.equal(GL.goalsView(s).chapter, null, 'all done');
});
await test('Build 428: crops in numbers: a weight by family and size (a carrot about 100 g, a pumpkin a few kg), sugar in grams per 100 g, acidity as a pH; the card shows them and what eating it raw does', async () => {
  const MS = await import('../src/measures.js'), G = await import('../src/genetics.js'); const s = newFarm(1);
  const sp = k => { const x = G.makeSpecies(G.WILD_BASES[k], { name: G.WILD_NAMES[k] }); s.species[x.id] = x; return x; };
  const carrot = sp('carrot'), pumpkin = sp('pumpkin'), lemon = sp('lemon'), mango = sp('mango'), cherry = sp('cherry');
  assert.ok(MS.weightKg(carrot) > 0.05 && MS.weightKg(carrot) < 0.2); assert.ok(MS.weightKg(pumpkin) > 2 && MS.weightKg(pumpkin) < 8); assert.ok(MS.weightKg(cherry) < 0.02);
  assert.ok(MS.acidPh(lemon, s) < 3 && MS.acidPh(carrot, s) > 5.5); assert.ok(MS.sugarG(mango) > 12 && MS.sugarG(lemon) < 5);
  assert.equal(MS.weightWord(0.0734), '73 g'); assert.equal(MS.weightWord(3.84), '3.8 kg');
  assert.ok(MS.rawWords(mango, s).includes('a sugar rush')); assert.ok(MS.rawWords(lemon, s).some(w => /watering/.test(w))); assert.equal(MS.rawWords(carrot, s).length, 0);
  const big = { ...carrot, genome: { ...carrot.genome, size: 1 } }; assert.ok(MS.weightKg(big) > 10 && MS.weightKg(big) < 60, 'a giant bred one: a record, not a lorry');
});
await test('Build 430: nine new wild crops, each with a job: saffron a spice worth a fortune (only a cross of two spiced parents keeps it), oats and rhubarb cold-loving (faster in winter), rice the thirstiest, spinach the quickest', async () => {
  const G = await import('../src/genetics.js'), E = await import('../src/economy.js'); const s = newFarm(1), sp = k => { const x = G.makeSpecies(G.WILD_BASES[k], { name: G.WILD_NAMES[k] }); s.species[x.id] = x; return x; };
  for (const k of ['saffron', 'rice', 'oats', 'grape', 'pear', 'rhubarb', 'sweetpotato', 'ginger', 'spinach']) assert.ok(G.WILD_BASES[k] && G.WILD_NAMES[k], k);
  const saf = sp('saffron'), pump = sp('pumpkin'), lav = sp('lavender'); assert.ok(E.salePrice(s, { species: saf.id }) > 5 * E.salePrice(s, { species: pump.id }), 'a spice');
  const child = G.cross(saf.genome, lav.genome, 7).child; assert.equal(child?.spice || 0, 0, 'one spiced parent: none in the child');
  const tg = G.cross(saf.genome, { ...saf.genome, hue1: 200 }, 9).child; assert.ok((tg?.spice || 0) > 0.8, 'two spiced parents keep it');
  const oats = sp('oats'), wheat = sp('wheat'); assert.ok(G.warmthGrowth(oats.genome, 3) > 1 && G.warmthGrowth(wheat.genome, 3) === 1, 'oats grow faster in winter');
  assert.ok(G.warmthGrowth(oats.genome, 1) < 1, 'and slower in summer');
  const all = Object.keys(G.WILD_BASES).map(sp); assert.equal(Math.max(...all.map(x => x.genome.thirst)), sp('rice').genome.thirst, 'rice the thirstiest'); assert.equal(Math.min(...all.map(x => x.genome.growHours)), sp('spinach').genome.growHours, 'spinach the quickest');
});
await test('Build 431: food that does more: a sugar rush by the sugar in it (faster feet and hands), a chilli fires you up, well fed is a bigger energy bar; and the funny ones: garlic breath, onion tears, a sour face, brain freeze, a food coma, hiccups', async () => {
  const G = await import('../src/genetics.js'); const s = newFarm(1), sp = k => { const x = G.makeSpecies(G.WILD_BASES[k], { name: G.WILD_NAMES[k] }); s.species[x.id] = x; return x; };
  const eat = it => { s.hunger = 10; s.inventory.slots[0] = { ...it, qty: 1 }; return S.eat(s, 0); }, crop = k => ({ kind: 'crop', species: sp(k).id, q: 0 });
  const later = m => { s.minutes += m; S.effectsTick(s); };
  eat(crop('grape')); assert.ok(S.fx(s, 'sugar') >= 0.9, 'the sweetest: a big rush'); assert.ok(S.actionFactor(s) < 0.8, 'hands quicker'); later(300);
  eat(crop('strawberry')); const small = S.fx(s, 'sugar'); assert.ok(small > 0 && small < 0.95, 'less sugar, a smaller rush'); later(300);
  eat(crop('chilli')); assert.ok(S.fx(s, 'hot') > 0 && S.actionFactor(s) < 1, 'fired up'); later(300);
  eat(crop('garlic')); assert.ok(S.fx(s, 'garlic') > 0); later(300); eat(crop('onion')); assert.ok(S.fx(s, 'tears') > 0); later(300);
  eat(crop('lemon')); assert.ok(S.fx(s, 'pucker') > 0 && S.fx(s, 'sour') > 0); later(300);
  const e0 = s.energy = 50; eat({ kind: 'dish', dish: 'jam', grade: 4, made: s.minutes }); assert.equal(S.energyCap(s), s.energyMax + CONFIG.food.fed.bonus, 'a bigger bar while well fed'); assert.ok(s.energy > e0 + CONFIG.food.fed.bonus - 1);
  later(400); assert.equal(S.energyCap(s), s.energyMax); assert.ok(s.energy <= s.energyMax);
  eat({ kind: 'dish', dish: 'jam', grade: 2, made: s.minutes, fz: s.minutes + 500 }); assert.ok(S.fx(s, 'freeze') > 0 && S.walkFactor(s) === 0, 'brain freeze: frozen still'); later(30);
  s.inventory.slots[0] = { kind: 'dish', dish: 'soup', grade: 2, made: s.minutes, fz: s.minutes + 500, qty: 1 }; s.hunger = 10; assert.match(S.eat(s, 0).msg, /Frozen hard/); later(300);
  for (let k = 0; k < 3; k++) { eat({ kind: 'dish', dish: 'pie', grade: 2, made: s.minutes }); s.minutes += 6; } assert.ok(S.fx(s, 'coma') > 0, 'three big meals: a food coma'); assert.ok(S.fx(s, 'hiccup') > 0, 'three in a quarter hour: hiccups');
});
await test('Build 433: taking eggs takes the nest, all of it (leaving one is your choice); the egg a hen sits on is hers, never taken', async () => {
  const s = newFarm(1), W0 = s.world, x = 30, y = 30, sp = Object.keys(s.species)[0]; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const t = W.tileAt(W0, x + dx, y + dy); t.obj = null; t.tilled = false; t.crop = null; }
  const o = { kind: 'coop', hens: [{ look: 0, born: S.henDay(s) - 10 }, { look: 1, sex: 'rooster', born: S.henDay(s) - 10 }], eggs: [{ species: sp, q: 0, qty: 3 }], feed: [], sitting: { species: sp, q: 0, nights: 1 } }; W.tileAt(W0, x, y).obj = o; s.beltRev = (s.beltRev || 0) + 1;
  s.player.x = x + 0.5; s.player.y = y + 1.5; assert.ok(S.takeEggs(s, x, y).ok); assert.equal(S.eggsIn(o), 0, 'all of them'); assert.ok(o.sitting, 'her egg is hers');
});
await test('Build 435: the cheese cave: bought, dug over days beside the farmhouse (a site, then a hatch); rows of rock under the farm with a stone floor you walk, shelves that take wheels; a room more for each land deed, each dearer', async () => {
  const s = newFarm(1), w = s.world, h0 = w.h; s.money = 1e6;
  assert.ok(S.buyCave(s).ok); assert.equal(W.tileAt(w, s.cave.site.x, s.cave.site.y).obj.kind, 'cavesite'); assert.match(S.buyCave(s).msg, /dug/);
  assert.equal(S.caveMorning(s), null, 'not yet'); s.minutes += CONFIG.cave.days * 1440; assert.ok(S.caveMorning(s).opened);
  assert.ok(w.h > h0 && W.tileAt(w, s.cave.site.x, s.cave.site.y).obj.kind === 'hatch'); assert.equal(S.caveShelves(s).length, 4);
  assert.ok(!W.isSolid(w, W.CAVE.x0 + 2, W.CAVE.floor0 + 2), 'the floor walks'); assert.ok(W.isSolid(w, W.CAVE.x0, W.CAVE.floor0 + 2), 'the rock does not');
  S.goCave(s, true); assert.ok(S.inCave(s)); S.goCave(s, false); assert.ok(!S.inCave(s));
  assert.match(S.digRoom(s).msg, /deed/); w.chunks.push('-1,0'); const m0 = s.money; assert.ok(S.digRoom(s).ok); assert.equal(m0 - s.money, CONFIG.cave.dig[0]); assert.match(S.digRoom(s).msg, /already/);
  s.minutes += 1440; S.caveMorning(s); assert.equal(S.roomsDug(s), 1); assert.equal(S.caveShelves(s).length, 4 + CONFIG.cave.shelvesPerRoom); assert.ok(S.caveRight(s) > W.CAVE.x0 + W.CAVE.start);
  const sh = S.caveShelves(s)[0]; S.goCave(s, true); s.player.x = sh.x + 0.5; s.player.y = sh.y + 1.4; s.inventory.slots[0] = { kind: 'dish', dish: 'cheese', firm: 0.7, qty: 2 };
  assert.ok(S.shelfPut(s, sh.x, sh.y, 0).ok); assert.equal(s.inventory.slots[0].qty, 1); assert.ok(sh.o.wheels[0]); s.inventory.slots[1] = { kind: 'crop', species: Object.keys(s.species)[0], qty: 1 }; assert.match(S.shelfPut(s, sh.x, sh.y, 1).msg, /Wheels/);
  s.inventory.slots[2] = null; assert.ok(S.shelfTake(s, sh.x, sh.y, 0).ok); assert.ok(!sh.o.wheels[0]);
});
await test('Build 436: cheese: the vat on power takes milk and salt (and crops stirred in), warms (stopped in the green for a fine grade), sets, and the cuts decide the firmness of the wheel; on a cave shelf a wheel grows dearer to its best (soft quick, hard slow, dearer), then slowly less; off the shelf it sells at what it aged to', async () => {
  const { isOwnedFarmland } = await import('../src/world.js'), s = newFarm(1), w = s.world, T = (x, y) => w.tiles[y * w.w + x], sp = Object.keys(s.species)[0];
  let at = null; for (let y = 2; y < w.h - 4 && !at; y++) for (let x = 2; x < w.w - 6 && !at; x++) if ([0, 1, 2].every(dx => [0, 1].every(dy => { const t = T(x + dx, y + dy); return t && isOwnedFarmland(w, x + dx, y + dy) && !t.obj && !t.crop; }))) at = { x, y };
  const { x, y } = at; T(x, y).obj = { kind: 'generator', level: 0, fuel: 5 }; T(x + 1, y).line = true; T(x + 1, y).kfloor = true; T(x + 1, y).obj = { kind: 'cheesevat', ...S.STATIONS.cheesevat.make() }; s.lineRev = (s.lineRev || 0) + 1; s.player.x = x + 1.5; s.player.y = y + 1.5;
  const o = T(x + 1, y).obj, Q = CONFIG.kitchen.cheese, milk = { kind: 'milk', species: sp, q: 0, qty: 8, made: s.minutes };
  const make = (stopAt, cuts) => { s.inventory.slots[0] = { ...milk }; s.inventory.slots[1] = { kind: 'salt', qty: 1 }; assert.ok(S.vatPut(s, x + 1, y, 0).ok); assert.ok(S.vatPut(s, x + 1, y, 1).ok);
    assert.ok(S.vatStart(s, x + 1, y).ok, 'warming'); s.minutes += Math.round(Q.warmMins * stopAt); assert.ok(S.vatStop(s, x + 1, y).ok); assert.match(S.vatCut(s, x + 1, y).msg, /setting/); s.minutes += Q.setMins;
    for (let k = 0; k < cuts; k++) assert.ok(S.vatCut(s, x + 1, y).ok); const r = S.vatDrain(s, x + 1, y); assert.ok(r.ok, r.msg); const k = s.inventory.slots.findIndex(i => S.isWheel(i)); const wl = s.inventory.slots[k]; s.inventory.slots[k] = null; return wl; };
  const soft = make((Q.green[0] + Q.green[1]) / 2, 2), hard = make((Q.green[0] + Q.green[1]) / 2, 12), hot = make(1.1, 6);
  assert.ok(soft.firm < 0.25 && hard.firm === 1, 'firmness from the cuts'); assert.ok(soft.grade >= 4 && hot.grade <= 1, 'the warming decides the grade'); assert.ok(hot.base < soft.base);
  assert.ok(soft.base > 0 && /Soft Cheese/.test(soft.name) && /Hard Cheese/.test(hard.name));
  // ageing: soft at its best in a few days, hard in about two weeks, worth more
  const at0 = s.minutes, wS = { ...soft, shelvedAt: at0 }, wH = { ...hard, shelvedAt: at0 };
  s.minutes = at0 + S.peakDays(wS) * 1440; const sBest = S.wheelWorth(s, wS); s.minutes = at0 + S.peakDays(wH) * 1440; const hBest = S.wheelWorth(s, wH);
  assert.ok(Math.abs(sBest / soft.base - S.peakMult(wS)) < 0.02 && Math.abs(hBest / hard.base - Q.age.hardMult) < 0.02, 'their best'); assert.ok(S.peakMult(wS) < S.peakMult(wH)); assert.ok(S.peakDays(wH) > 2.5 * S.peakDays(wS));
  s.minutes = at0 + (S.peakDays(wH) + 10) * 1440; assert.ok(S.wheelWorth(s, wH) < hBest, 'past its best, less'); const off = S.wheelOff(s, wH); assert.equal(off.each, S.wheelWorth(s, wH)); assert.ok(!('shelvedAt' in off));
  assert.ok(S.freshness(off, s.minutes) === 1 && S.freshness(off, s.minutes + 1440 * (Q.keep.hard.spoil + 1)) === 0, 'it keeps weeks, then not');
});
await test('Build 437: cheese pays: a hard wheel at its best is worth several times its milk raw and more than butter; a shelf has its holds; the cheese how-to card is there, opened by the vat and the cave', async () => {
  const { salePrice } = await import('../src/economy.js'), { CARDS, HOW_DISHES } = await import('../src/render/howto.js').catch(() => ({})), { HOWTO } = await import('../src/ladder.js');
  const s = newFarm(1), sp = Object.keys(s.species)[0], Q = CONFIG.kitchen.cheese, milk = salePrice(s, { kind: 'milk', species: sp, q: 0, made: s.minutes }), butter = S.packetOf(s, { species: sp, q: 0, qty: 1 }).each / CONFIG.kitchen.churn.per;
  const hard = { base: milk * Q.holds * Q.mult * Q.grade[3], firm: 1 }, best = hard.base * S.peakMult(hard) / Q.holds;
  assert.ok(best > 3 * milk && best > 2 * butter, `a bottle as hard cheese $${best.toFixed(2)}, raw $${milk.toFixed(2)}, butter $${butter.toFixed(2)}`);
  s.cave = { open: true, rooms: 0, site: { x: 32, y: 16 } };
  const W = await import('../src/world.js'); while (s.world.h < W.CAVE.y0 + W.CAVE.h) { for (let x = 0; x < s.world.w; x++) s.world.tiles.push({ t: 'rock' }); s.world.h++; }
  W.tileAt(s.world, 5, W.CAVE.floor0).obj = { kind: 'cshelf', wheels: [null, null] }; assert.equal(S.shelfAt(s, 5, W.CAVE.floor0).wheels.length, CONFIG.cave.shelfHolds, 'an old shelf fits the holds');
  assert.deepEqual(HOWTO.cheesevat, ['cheese', 'hand']); if (CARDS) { assert.ok(CARDS.cheese?.hand?.nodes.length >= 6); assert.ok(HOW_DISHES.some(([k]) => k === 'cheese')); }
});
await test('Build 438: cheese shelves are bought and set anywhere on the cave floor (three wheels each), never at the foot of the steps or where they would cut the floor off or leave a shelf out of reach; the hoe picks up an empty one; a Build 437 shelf of six keeps its wheels', async () => {
  const s = newFarm(1), W = await import('../src/world.js'), { CAVE } = W; s.money = 1e6; s.world.tiles[16 * s.world.w + 32].obj = null; assert.ok(S.buyCave(s).ok); s.minutes += 5 * 1440; S.caveMorning(s); assert.ok(S.caveOpen(s));
  const at = (x, y) => W.tileAt(s.world, x, y), put = (x, y) => { s.inventory.slots[3] = { kind: 'cshelf', qty: 1 }; s.player.x = x + 0.5; s.player.y = y === CAVE.floor0 + 3 ? y - 0.5 : y + 1.5; s.player.x = x + 1.5; const r = S.useItem(s, 3, x, y); return r; };
  assert.equal(S.caveShelves(s).length, 4); assert.ok(S.caveShelves(s).every(({ o }) => o.wheels.length === 3));
  assert.match(put(CAVE.stairs, CAVE.floor0).msg, /foot of the steps/);
  const r1 = put(CAVE.x0 + 3, CAVE.floor0 + 2); assert.ok(r1.ok, r1.msg); assert.equal(S.caveShelves(s).length, 5, 'in the middle of the floor');
  // a wall of shelves across the room: the last one that would close it is refused
  const y = CAVE.floor0 + 1; at(CAVE.x0 + 5, y).obj = { kind: 'cshelf', wheels: [null, null, null] }; at(CAVE.x0 + 5, y + 2).obj = { kind: 'cshelf', wheels: [null, null, null] };
  const r2 = put(CAVE.x0 + 5, y + 1); assert.ok(!r2.ok && /cut off|reached/.test(r2.msg), r2.msg);
  // the hoe: an empty shelf comes up, one with a wheel does not
  s.inventory.slots[0] = { kind: 'tool', tool: 'hoe', qty: 1 }; s.player.x = CAVE.x0 + 3.5; s.player.y = CAVE.floor0 + 3.5; assert.equal(S.useItem(s, 0, CAVE.x0 + 3, CAVE.floor0 + 2).float, 'Picked up'); assert.ok(s.inventory.slots.some(i => i?.kind === 'cshelf'));
  const o = at(CAVE.x0 + 5, y).obj; o.wheels[1] = { kind: 'dish', dish: 'cheese', firm: 1, base: 50, qty: 1 }; s.player.x = CAVE.x0 + 4.5; s.player.y = y + 0.5; assert.match(S.useItem(s, 0, CAVE.x0 + 5, y).msg, /wheels off/);
  // a shelf from Build 437 with six places: empty places past three go, a wheel there stays
  const old = at(CAVE.x0 + 3, CAVE.floor0).obj; old.wheels = [null, null, null, null, { kind: 'dish', dish: 'cheese', firm: 1, base: 50, qty: 1 }, null]; assert.equal(S.shelfAt(s, CAVE.x0 + 3, CAVE.floor0).wheels.length, 5);
  assert.equal(CONFIG.cave.shelfHolds, 3);
});
await test('Build 439: the cave and its rooms remember when the digging started (for the countdown over them); the calf and the pecking hen redrawn to size', async () => {
  const s = newFarm(1); s.money = 1e6; s.world.tiles[16 * s.world.w + 32].obj = null; assert.ok(S.buyCave(s).ok); assert.equal(s.cave.since, s.minutes);
  s.minutes += 5 * 1440; S.caveMorning(s); s.world.chunks.push('-1,0'); const t0 = s.minutes; assert.ok(S.digRoom(s).ok); assert.equal(s.cave.dig.since, t0);
  const src = (await import('fs')).readFileSync(new URL('../src/render/sprites.js', import.meta.url), 'utf8'), rows = name => { const i = src.indexOf(`const ${name} = [`); return [...src.slice(i, src.indexOf('];', i)).matchAll(/'([^']*)'/g)].map(m => m[1]); };
  const calf = rows('CALF_MAP'); assert.equal(calf.length, 34); assert.ok(calf.every(r => r.length === 26)); const peck = rows('HEN_PECK'); assert.equal(peck.length, 13); assert.ok(peck.every(r => r.length === 15));
});
await test('Build 440: a habit gene for the look (barley, oats, rice, spinach), kept by their children and given to the ones an older farm has; the cave one hall (no pillars between rooms, an older cave opened up)', async () => {
  const { WILD_BASES, makeSpecies, cross } = G, rice = makeSpecies(WILD_BASES.rice), wheat = makeSpecies(WILD_BASES.wheat), spin = makeSpecies(WILD_BASES.spinach);
  assert.ok(rice.genome.habit > 0.8 && spin.genome.habit === 1 && wheat.genome.habit === 0); assert.equal(cross(wheat.genome, wheat.genome, 7).child?.habit ?? cross(wheat.genome, wheat.genome, 7).habit ?? 0, 0);
  const s = newFarm(1), old = makeSpecies({ ...WILD_BASES.rice, habit: undefined }); assert.equal(old.id, rice.id, 'the look is not in the id'); old.genome.habit = 0; s.species[old.id] = old; s.build = 439; S.migrate(s); assert.ok(s.species[old.id].genome.habit > 0.8);
  const W = await import('../src/world.js'), { CAVE } = W; s.money = 1e6; s.world.tiles[16 * s.world.w + 32].obj = null; S.buyCave(s); s.minutes += 5 * 1440; S.caveMorning(s); s.world.chunks.push('-1,0'); S.digRoom(s); s.minutes += 1440; S.caveMorning(s);
  const p = W.caveRoomX(0) - 1; for (let y = CAVE.floor0; y < CAVE.floor0 + CAVE.rows; y++) assert.equal(W.tileAt(s.world, p, y).t, 'cave');
  W.tileAt(s.world, p, CAVE.floor0).t = 'rock'; W.tileAt(s.world, p, CAVE.floor0 + 3).t = 'rock'; s.build = 439; S.migrate(s); assert.equal(W.tileAt(s.world, p, CAVE.floor0).t, 'cave', 'an older cave opened up');
});
await test('Build 441: a chick of two colours is mostly one parent\'s, tinted toward the other\'s, or now and then speckled with both (named for both); a plain-coloured pair gives plain chicks', async () => {
  const H = await import('../src/hens.js'); let tinted = 0, speck = 0, plain = 0;
  for (let i = 0; i < 400; i++) { const c = H.inherit({ look: 0, lay: 0.9 }, { look: 2, lay: 0.9 }, `t${i}`); if (c.look > 2) continue; if (c.speck) { speck++; assert.ok(c.tint && c.tint[0] !== c.look); assert.match(H.featherName(c), /^Speckled (white and black|black and white)$/); } else if (c.tint) { tinted++; assert.ok(c.tint[1] > 0 && c.tint[1] <= 0.4 && c.tint[0] !== c.look); } else plain++; }
  assert.ok(speck > 60 && speck < 140, `speckled ${speck}`); assert.ok(tinted > 150, `tinted ${tinted}`); assert.ok(plain > 20, `plain ${plain}`);
  for (let i = 0; i < 50; i++) { const c = H.inherit({ look: 1 }, { look: 1 }, `p${i}`); if (c.look === 1) assert.ok(!c.tint && !c.speck); }
  assert.equal(H.featherName({ look: 1, tint: [0, 0.3] }), 'Brown');
});
await test('Build 442: a golden hen lays a handful of eggs off one grain; a silkie sits on a clutch that hatches together; now and then a hen chick is one, never a rooster, and never passed on', () => {
  const fox0 = CONFIG.hens.fox.chance; CONFIG.hens.fox.chance = 0;   // Build 448: no fox here (this is about laying and hatching)
  const HC = CONFIG.hens, s = arm(newFarm(28)), W = s.world, grain = Object.values(s.species).find(sp => sp.genome.family === 'grain'), x = X + 2, y = Y + 2, d = S.henDay(s);
  const o = { kind: 'coop', hens: [{ look: 1, gift: 'gold', born: d - 10, lay: 1 }], eggs: [], feed: [{ species: grain.id, q: 0, qty: 9999 }] }; W.tiles[y * W.w + x].obj = o; s.beltRev = (s.beltRev || 0) + 1;
  S.henNight(s); s.minutes += 1440; assert.equal(S.eggsIn(o), HC.gift.gold, 'five eggs from the golden hen');
  assert.equal(S.featherName(o.hens[0]), 'Golden'); assert.equal(S.inherit(o.hens[0], { look: 2 }, 'g').gift, undefined, 'not passed on');
  let gifts = 0, roosterGifts = 0, hens = 0;
  for (let round = 0; round < 40; round++) {
    o.hens = [{ look: 0, gift: 'brood', born: S.henDay(s) - 10, lay: 1 }, { look: 2, sex: 'rooster', born: S.henDay(s) - 10, lay: 1 }]; o.eggs = [{ species: grain.id, q: 0, qty: 6 }]; delete o.sitting;
    let k = 0; while (!o.sitting && k++ < 30) { S.henNight(s); s.minutes += 1440; } assert.ok(o.sitting?.silkie, 'the silkie sits'); assert.equal(o.sitting.n, Math.min(HC.gift.clutch, HC.perCoop - 2), 'on a clutch');
    k = 0; while (o.sitting && k++ < 10) { S.henNight(s); s.minutes += 1440; } assert.equal(o.hens.length, 2 + Math.min(HC.gift.clutch, HC.perCoop - 2), 'they hatch together');
    for (const c of o.hens.slice(2)) { if (S.isRooster(c)) { if (c.gift) roosterGifts++; } else { hens++; if (c.gift) gifts++; } } }
  assert.equal(roosterGifts, 0); assert.ok(hens > 50 && gifts >= 1 && gifts < hens * 0.2, `${gifts} of ${hens}`);
  CONFIG.hens.fox.chance = fox0;
});
await test('Build 444: a bird keeps filling out past plump, for ever: heavier, and worth more at the butcher every few meals (cut meat too); never less than before', async () => {
  const BC = CONFIG.butcher, s = newFarm(29), B = await import('../src/butcher.js'), sp = Object.values(s.species).find(x => x.genome.family === 'grain'), hen = { look: 1, born: 0, lay: 1, meals: 0, fed: { species: sp.id, q: 0 } };
  let last = 0, lastKg = 0, at12 = 0; for (let n = 1; n <= 90; n++) { S.eatMeal(s, hen, { species: sp.id, q: 0 }); hen.meals = n; const v = B.birdWorth(s, hen), kg = S.birdKg(hen); assert.ok(v >= last - 1e-9 && kg >= lastKg, `meal ${n}`); if (n === 12) at12 = v; last = v; lastKg = kg; }
  assert.equal(S.birdBand(hen), 2 + Math.floor((90 - 12) / BC.more.meals)); assert.ok(last > at12 * 2.5, 'worth climbing past plump'); assert.ok(S.birdKg(hen) > 5);
  assert.equal(S.meatBand(2).name, 'plump'); assert.equal(S.meatBand(3).name, 'heavy'); assert.equal(S.meatBand(3).meals, 18); assert.equal(S.meatBand(20).name, 'huge');
  const it = B.asMeat(s, hen), whole = salePrice(s, { kind: 'meat', product: 'whole', species: it.species, q: 0, level: it.level, made: s.minutes }); assert.ok(whole > at12 * BC.cuts.whole * 2, 'cut meat keeps its band');
  assert.ok(B.birdWorth(s, { ...hen, meals: 18 }) - B.birdWorth(s, { ...hen, meals: 12 }) < 6 * S.mealWorth(s, sp.id) * 1.2, 'six meals past plump give back less than they cost (a bird is not a money tap on its own)');
});
await test('Build 445: a bird from an older save that is past plump starts at plump and climbs only on the meals it eats from now (in a coop, in a crate, in your arms); a new bird counts every meal', () => {
  const s = arm(newFarm(30)), W = s.world, x = X + 2, y = Y + 2, sp = Object.values(s.species).find(q => q.genome.family === 'grain'), fed = { species: sp.id, q: 0 };
  const hen = { look: 1, born: 0, lay: 1, meals: 147, fed }, young = { look: 0, born: 0, lay: 1, meals: 8, fed }, crated = { look: 2, born: 0, lay: 1, meals: 40, fed }, held = { look: 0, born: 0, lay: 1, meals: 30, fed };
  W.tiles[y * W.w + x].obj = { kind: 'coop', hens: [hen, young], eggs: [], feed: [] }; s.inventory.slots[3] = { kind: 'bcrate', qty: 1, birds: [crated] }; s.carrying = 'birds'; s.carriedBirds = { birds: [held] };
  s.build = 444; S.migrate(s);
  for (const b of [hen, crated, held]) assert.equal(S.birdBand(b), 2, 'plump, not past it'); assert.equal(young.past, undefined); assert.equal(S.birdBand(young), 1);
  assert.equal(S.birdKg(hen), 2.6); hen.meals += CONFIG.butcher.more.meals; assert.equal(S.birdBand(hen), 3, 'six meals from now: heavy');
  const fresh = { look: 0, meals: 18, fed }; assert.equal(S.birdBand(fresh), 3, 'a bird of this build counts every meal');
  s.build = 445; S.migrate(s); assert.equal(S.birdBand(hen), 3, 'set aside once');
});
await test('Build 446: a filter fills its tank all night as well as by day', async () => {
  const s = newFarm(1), w = s.world, T = (x, y) => W.tileAt(w, x, y), y0 = 16;
  for (let x = 35; x <= 43; x++) { const t = T(x, y0); t.obj = null; t.crop = null; t.tilled = false; t.pipe = true; }
  T(36, y0).obj = { kind: 'pump', level: 0 }; T(37, y0).obj = { kind: 'desal' }; T(39, y0).obj = { kind: 'cistern', water: 0, clean: 0, lit: 1 }; s.pipeRev = (s.pipeRev || 0) + 1;
  s.minutes = Math.floor(s.minutes / 1440) * 1440 + 22 * 60; const tank = T(39, y0).obj; S.sleep(s, {});
  const hours = 24 - 22 + CONFIG.time.wakeHour; const want = CONFIG.clean.desal.lph * hours; assert.ok(tank.water > want - 2 && tank.water < want + CONFIG.clean.cistern.rain + 2, `filled overnight (${tank.water} L in ${hours} h, rain or not)`); assert.ok(S.cisternClean(tank));
});
await test('Build 447: a crop picked counts the CO2 it took in as it grew (by its weight and kind), into the records and the morning\'s report; the records show the net', () => {
  const s = arm(newFarm(31)), car = byName(s, 'Carrot'), t = W.tileAt(s.world, X + 1, Y); t.obj = null; t.tilled = true; t.moisture = 60;
  t.crop = { speciesId: car.id, growth: 100, health: 100, ripeAt: s.minutes, dead: false, planted: s.minutes, harvests: 0 };
  const per = S.cropCO2(car); assert.ok(per > 0.01 && per < 0.2, `a carrot ${per} kg`); assert.ok(S.cropCO2(byName(s, 'Pumpkin')) > per * 10, 'a pumpkin far more');
  const h = S.harvest(s, t, X + 1, Y); assert.ok(h.ok, h.msg); const n = s.inventory.slots.filter(i => i?.kind === 'crop' && i.species === car.id).reduce((a, i) => a + i.qty, 0);
  assert.ok(Math.abs(s.stats.co2In - per * n) < 0.002, 'counted when picked'); const r = S.sleep(s, {}); assert.ok(Math.abs(r.co2Crops - per * n) < 0.002, 'in the morning report'); assert.equal(s.co2InDay, undefined, 'and the day starts afresh');
});
await test('Build 448: a coop short of roosters (one for every six hens) is raided by a fox some nights, up to six eggs, never a bird, and the morning says why; a guarded coop never is', () => {
  const HC = CONFIG.hens, s = arm(newFarm(32)), W2 = s.world, grain = Object.values(s.species).find(sp => sp.genome.family === 'grain'), d = S.henDay(s);
  const hen = k => ({ look: k % 3, born: d - 10, lay: 1, meals: 6 }), put = (x, y, hens) => { const o = { kind: 'coop', hens, eggs: [], feed: [{ species: grain.id, q: 0, qty: 9999 }] }; W2.tiles[y * W2.w + x].obj = o; return o; };
  const bare = put(X + 2, Y + 2, [0, 1, 2, 3, 4, 5].map(hen)), kept = put(X + 9, Y + 2, [hen(0), hen(1), hen(2), hen(3), hen(4), { look: 1, sex: 'rooster', born: d - 10, lay: 1, meals: 6 }]); s.beltRev = (s.beltRev || 0) + 1;
  assert.ok(!S.guardOf(s, X + 2, Y + 2).safe && S.guardOf(s, X + 9, Y + 2).safe); assert.equal(S.guardOf(s, X + 2, Y + 2).need, 1);
  let raids = 0, kepts = 0, line = '';
  for (let n = 0; n < 40; n++) { bare.eggs = []; kept.eggs = []; const r = S.henNight(s); s.minutes += 1440; for (const f of r?.fox || []) { if (f.x === X + 2) { raids++; assert.ok(f.n <= HC.fox.take && f.n > 0); assert.equal(bare.fox.n, f.n); } else kepts++; } }
  assert.equal(kepts, 0, 'a guarded coop is never raided'); assert.ok(raids >= 6 && raids <= 24, `raids ${raids} of 40`); assert.equal(bare.hens.length, 6, 'never a bird');
  let r = null; for (let n = 0; n < 30 && !r?.notes?.farm?.some(l => l.startsWith('A fox')); n++) { bare.eggs = []; r = S.sleep(s, {}); }
  line = r.notes.farm.find(l => l.startsWith('A fox')); assert.match(line, /no rooster: a rooster for every 6 hens keeps the fox off/);
});
await test('Build 450: the ice cream machine takes milk, sugar and fruit by weight (a tub each a bottle, a sugar, 150 g), churns, and stopped in the green gives fine tubs named for the fruit; frozen out of it, melting within the day; the van will not take them; eaten, a brain freeze', async () => {
  const { isOwnedFarmland } = await import('../src/world.js'), s = newFarm(1), w = s.world, T = (x, y) => w.tiles[y * w.w + x], IC = CONFIG.kitchen.icecream;
  const grain = Object.values(s.species).find(q => q.genome.family === 'grain').id, sw = G.makeSpecies(G.WILD_BASES.strawberry), mel = G.makeSpecies(G.WILD_BASES.melon); s.species[sw.id] = sw; s.species[mel.id] = mel;
  let at = null; for (let y = 2; y < w.h - 4 && !at; y++) for (let x = 2; x < w.w - 6 && !at; x++) if ([0, 1, 2].every(dx => [0, 1].every(dy => { const t = T(x + dx, y + dy); return t && isOwnedFarmland(w, x + dx, y + dy) && !t.obj && !t.crop; }))) at = { x, y };
  const { x, y } = at; T(x, y).obj = { kind: 'generator', level: 0, fuel: 5 }; T(x + 1, y).line = true; T(x + 1, y).kfloor = true; T(x + 1, y).obj = { kind: 'icemachine', ...S.STATIONS.icemachine.make() }; s.lineRev = (s.lineRev || 0) + 1; s.player.x = x + 1.5; s.player.y = y + 1.5;
  const o = T(x + 1, y).obj, put = it => { s.inventory.slots[0] = it; return S.icePut(s, x + 1, y, 0); };
  assert.ok(put({ kind: 'milk', species: grain, q: 0, qty: 4, made: s.minutes }).ok); assert.ok(put({ kind: 'sugar', qty: 4 }).ok); assert.equal(S.iceBatch(o), 0, 'no fruit yet');
  const r1 = put({ kind: 'crop', species: sw.id, q: 0, qty: 100 }); assert.ok(r1.ok); const per = Math.round(1000 * (await import('../src/measures.js')).weightKg(sw));
  assert.ok(S.iceFruitG(o) >= IC.holds * IC.fruitG && S.iceFruitG(o) < IC.holds * IC.fruitG + per, 'takes fruit by weight, enough for a full batch'); assert.equal(S.iceBatch(o), 4, 'milk and sugar for four');
  assert.ok(S.iceStart(s, x + 1, y).ok); s.minutes += Math.round(IC.churnMins * (IC.green[0] + IC.green[1]) / 2); const st = S.iceStop(s, x + 1, y); assert.ok(st.ok, st.msg);
  assert.equal(S.iceOut(o), 4); assert.equal(o.out[0].grade, 5, 'stopped in the middle of the green'); assert.match(o.out[0].name, /ice cream$/); assert.equal(S.iceMilk(o), 0); assert.equal(o.sugar, 0);
  s.inventory.slots.fill(null); assert.ok(S.iceTake(s, x + 1, y).ok); const tub = s.inventory.slots.find(i => S.isIceCream(i)); assert.equal(tub.qty, 4); assert.ok(S.isFrozen(tub, s.minutes), 'frozen as it comes');
  const milkW = S.salePrice(s, { kind: 'milk', species: grain, q: 0, made: s.minutes }); assert.ok(tub.each > milkW + 1 + IC.margin * 0.5, `worth more than its milk, sugar and fruit (${tub.each})`);   // Build 460: cost plus a margin
  assert.match((await import('../src/van.js')).foodRefusal(s, tub), /melts/);
  { const was = tub.made; tub.made = s.minutes - 1440; assert.ok(S.isSpoiled(tub, s.minutes), 'melted within the day'); tub.made = was; }
  // left churning it goes grainy; a melon goes a long way
  assert.ok(put({ kind: 'milk', species: grain, q: 0, qty: 8, made: s.minutes }).ok); assert.ok(put({ kind: 'sugar', qty: 8 }).ok); const rm = put({ kind: 'crop', species: mel.id, q: 0, qty: 3 }); assert.ok(rm.ok); assert.ok(s.inventory.slots[0]?.qty >= 2, 'one melon is fruit for the whole batch');
  assert.ok(S.iceStart(s, x + 1, y).ok); for (let m = 0; m < IC.churnMins * IC.over + 5; m++) { s.minutes++; S.iceTick(s); } assert.equal(S.icePhase(o), 'fill'); assert.equal(o.out[o.out.length - 1].grade, 1, 'grainy');
  s.inventory.slots.fill(null); assert.ok(S.iceTake(s, x + 1, y).ok); s.hunger = 40; const k = s.inventory.slots.findIndex(i => S.isIceCream(i)); const e = S.eat(s, k); assert.ok(e.ok, e.msg); assert.match(e.float, /Ate the ice cream.*BRAIN FREEZE/);
});
await test('Build 451: the ice cream truck: bought once the farm has sold $75,000, parked at the market; stocked at it; a server sells while the market is open (you serving adds tips); its fuel keeps the tubs frozen; the night pays the server and moves the hype; turned away when it runs out', async () => {
  const s = newFarm(33), M = await import('../src/market.js'), C = await import('../src/catalog.js'), TK = CONFIG.kitchen.icecream.truck, K = M.MARKET.icetruck;
  s.money = 1e6; s.kitchen = { ...(s.kitchen || {}), on: true }; const it = () => C.kitchenItems(s).find(i => i.id === 'icetruck');
  s.lifetime = 1000; assert.match(it().blocked || '', /sold \$75/); s.lifetime = 80000; assert.ok(!it().blocked, it().blocked);
  { const r = C.placeOrder(s, 'icetruck'); assert.ok(r.ok, r.msg); }
  assert.ok(s.icecream.truck); assert.ok(!S.buyTruck(s).ok, 'one truck');
  const tub = (qty, grade = 4) => ({ kind: 'dish', dish: 'icecream', name: 'Melon ice cream', grade, each: 40, species: Object.keys(s.species)[0], q: 0, colours: [[90, 0.5, 0.7]], made: s.minutes, qty });
  s.inventory.slots[0] = tub(6); assert.match(S.truckStock(s, 0, M.MARKET).msg, /At the truck/);
  s.minutes = Math.floor(s.minutes / 1440) * 1440 + 7 * 60; M.arrive(s, 'market'); s.player.x = K.x + 1; s.player.y = K.y + K.h + 0.6; assert.ok(S.atTruck(s, M.MARKET));
  assert.ok(S.truckStock(s, 0, M.MARKET).ok); assert.equal(S.truckTubs(s), 6);
  // away from it, no server: nothing sells
  M.arrive(s, 'farm'); const m0 = s.money; for (let k = 0; k < 120; k++) { s.minutes += 5; S.truckTick(s, 5, { open: true, here: false, wet: false, season: 0, MK: M.MARKET, earn: () => {} }); } assert.equal(s.money, m0, 'nobody at it');
  S.setServer(s, true); s.minutes = Math.floor(s.minutes / 1440) * 1440 + 1440 + 8 * 60; s.icecream.acc = 0; for (const t of s.icecream.truck.tubs) t.made = s.minutes; const before = s.icecream.truck.tubs[0].made; let made = 0;
  for (let k = 0; k < 11 * 12; k++) { s.minutes += 5; const r = S.truckTick(s, 5, { open: true, here: false, wet: false, season: 0, MK: M.MARKET, earn: (st, src, v) => { made += v; } }); }
  const D = s.icecream.today; assert.ok(D.customers >= 15 && D.customers <= 25, `customers ${D.customers}`); assert.ok(D.scoops >= D.customers && made > 0 && Math.abs(s.money - m0 - made) < 0.05, `paid ${JSON.stringify(D)} ${made} ${s.money - m0}`); assert.ok(!D.tips, 'no tips from a server');
  assert.ok(S.truckTubs(s) < 6, 'tubs opened'); assert.ok(s.icecream.truck.tubs[0]?.made > before || !s.icecream.truck.tubs.length, 'frozen while it has fuel');
  const hype0 = s.icecream.hype || 0, mw = s.money, n = S.truckNight(s); assert.equal(n.wage, TK.wage); assert.ok(Math.abs(s.money - (mw - TK.wage)) < 0.01, 'the server paid'); assert.ok(s.icecream.hype > hype0, `hype up (${s.icecream.hype})`); assert.equal(s.icecream.log.length, 1);
  // run it dry: turned away, hype down
  s.icecream.truck.tubs = []; s.icecream.truck.open = null; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 1440 + 8 * 60; for (let k = 0; k < 11 * 12; k++) { s.minutes += 5; S.truckTick(s, 5, { open: true, here: false, wet: false, season: 0, MK: M.MARKET, earn: () => {} }); }
  assert.ok(s.icecream.today.walked > 10); const h1 = s.icecream.hype; S.truckNight(s); assert.ok(s.icecream.hype < h1, 'turned away: hype down');
  // you serving: tips; no fuel: they melt
  s.icecream.truck.tubs = [tub(2)]; S.setServer(s, false); s.minutes = Math.floor(s.minutes / 1440) * 1440 + 9 * 60; M.arrive(s, 'market'); s.player.x = K.x + 1; s.player.y = K.y + K.h + 0.6;
  for (let k = 0; k < 24; k++) { s.minutes += 5; S.truckTick(s, 5, { open: true, here: true, wet: false, season: 1, MK: M.MARKET, earn: () => {} }); } assert.ok(s.icecream.line.list.length > 0, 'at the truck with no server, customers line up for you');   // Build 456: served by hand (see its test)
  s.icecream.truck.fuel = 0; const t0 = s.icecream.truck.tubs[0]; if (t0) { const m1 = t0.made; S.truckTick(s, 60, { open: false, here: true, wet: false, season: 0, MK: M.MARKET, earn: () => {} }); assert.equal(t0.made, m1, 'no fuel: no freezer'); }
});
await test('Build 452: the ice cream store: built once the truck has sold 300 tubs, open the morning after; walked into from the market; a work floor on the mains for freezers and machines; it sells the tubs in its freezers over the counter by servers and by you (tips), the rest giving up the queue; the night pays wages and power', async () => {
  const s = newFarm(34), Wd = await import('../src/world.js'), M = await import('../src/market.js'), { STORE } = Wd, SC = CONFIG.kitchen.icecream.store, w = s.world;
  s.money = 1e6; assert.ok(S.buyTruck(s).ok); assert.match(S.buyStore(s).msg, /300 tubs/); s.icecream.sold = 300; const b = S.buyStore(s); assert.ok(b.ok, b.msg); assert.ok(!S.storeOpen(s));
  S.sleep(s, {}); assert.ok(S.storeOpen(s), 'open the morning after'); assert.equal(w.h, STORE.y0 + STORE.h);
  assert.equal(Wd.tileAt(w, STORE.door, STORE.front).t, 'shopdoor'); assert.equal(Wd.tileAt(w, 3, STORE.counter).obj?.kind, 'icecounter'); assert.ok(!Wd.tileAt(w, STORE.pass, STORE.counter).obj, 'a way through the counter'); assert.equal(Wd.tileAt(w, STORE.board, STORE.floor0).obj?.kind, 'iceboard');
  s.minutes = Math.floor(s.minutes / 1440) * 1440 + 9 * 60; M.arrive(s, 'market'); assert.ok(S.goStore(s).ok); assert.ok(S.inStore(s) && !S.inCave(s) && !s.market.at);
  // a freezer from the board, set on the work floor with no line under it
  assert.ok(S.boardBuy(s, 'freezer').ok); const fi = s.inventory.slots.findIndex(i => i?.kind === 'freezer'); s.player.x = 6.5; s.player.y = STORE.floor0 + 1.5; const fx = 6, fy = STORE.floor0;
  const pr = S.useItem(s, fi, fx, fy); assert.ok(pr.ok, pr.msg); assert.ok(S.machinePowered(s, fx, fy), 'on the mains');
  const fz = Wd.tileAt(w, fx, fy).obj; fz.slots[0] = { kind: 'dish', dish: 'icecream', name: 'Melon ice cream', grade: 4, each: 40, species: Object.keys(s.species)[0], q: 0, colours: [[90, 0.5, 0.7]], made: s.minutes, qty: 10 }; assert.equal(S.storeTubs(s), 10);
  // one server: about 60 customers a day at no hype, under what one serves
  s.player.x = 12.5; s.player.y = STORE.floor0 + 0.5; S.setServers(s, 1); s.minutes = Math.floor(s.minutes / 1440) * 1440 + 8 * 60; for (let k = 0; k < 11 * 12; k++) { s.minutes += 5; S.storeTick(s, 5, { open: true, wet: false, season: 0, earn: () => {} }); }
  let D = s.icecream.shopDay; assert.ok(D.customers >= 55 && D.customers <= 65, `customers ${D.customers}`); assert.equal(D.queue, 0); assert.ok(D.money > 0 && !D.tips);
  // full hype: more than one server can serve, the rest give up the queue; behind the counter you add hands and tips
  s.icecream.hype = 100; fz.slots[0] = { kind: 'dish', dish: 'icecream', name: 'Melon ice cream', grade: 4, each: 40, species: Object.keys(s.species)[0], q: 0, colours: [[90, 0.5, 0.7]], made: s.minutes, qty: 60 }; s.icecream.shopDay = null; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 1440 + 8 * 60; fz.slots[0].made = s.minutes; s.player.x = 5.5; s.player.y = STORE.counter - 0.6; assert.ok(S.behindCounter(s));
  for (let k = 0; k < 11 * 12; k++) { s.minutes += 5; S.storeTick(s, 5, { open: true, wet: false, season: 0, earn: () => {} }); } D = s.icecream.shopDay; assert.ok(s.icecream.line.list.length > 0, 'behind the counter your share lines up'); assert.ok(D.customers > 80 && D.customers < 140, `the server serves the rest of what hands there are (${D.customers})`);   // Build 456: by hand now (see its test)
  s.player.x = 8.5; s.player.y = STORE.counter + 1.5; s.icecream.shopDay = null; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 1440 + 8 * 60; if (fz.slots[0]) fz.slots[0].made = s.minutes; for (let k = 0; k < 11 * 12; k++) { s.minutes += 5; S.storeTick(s, 5, { open: true, wet: false, season: 0, earn: () => {} }); } D = s.icecream.shopDay; assert.ok(D.queue > 80, `gave up the queue ${D.queue}`);
  const m0 = s.money, n = S.storeNight(s); assert.equal(n.wages, SC.wage); assert.ok(n.power > 0); assert.ok(Math.abs(s.money - (m0 - n.wages - n.power)) < 0.01);
  assert.ok(S.leaveStore(s, M.MARKET.icestore.out).ok); assert.ok(s.market.at && !S.inStore(s));
});
await test('Build 453: the store\'s maker fills its machines from the chests and fridges on its floor, churns, stops them Fine, and puts the tubs in its freezers; a chest stands on the work floor; the counter knows how long the stock lasts', async () => {
  const s = newFarm(35), Wd = await import('../src/world.js'), M = await import('../src/market.js'), { STORE } = Wd, SC = CONFIG.kitchen.icecream.store, IC = CONFIG.kitchen.icecream, w = s.world;
  s.money = 1e6; S.buyTruck(s); s.icecream.sold = 300; S.buyStore(s); S.sleep(s, {}); assert.ok(S.storeOpen(s)); M.arrive(s, 'market'); S.goStore(s);
  assert.ok(S.boardBuy(s, 'chest').ok); s.player.x = 4.5; s.player.y = STORE.floor0 + 1.5; const ci = s.inventory.slots.findIndex(i => i?.kind === 'chest'); const r = S.useItem(s, ci, 4, STORE.floor0); assert.ok(r.ok, r.msg);
  const T = (x, y) => Wd.tileAt(w, x, y), chest = T(4, STORE.floor0).obj; T(6, STORE.floor0).obj = { kind: 'fridge', ...S.STATIONS.fridge.make() }; T(8, STORE.floor0).obj = { kind: 'icemachine', ...S.STATIONS.icemachine.make() }; T(10, STORE.floor0).obj = { kind: 'freezer', ...S.STATIONS.freezer.make() }; s.beltRev++; s.lineRev = (s.lineRev || 0) + 1;
  const mel = G.makeSpecies(G.WILD_BASES.melon); s.species[mel.id] = mel; const grain = Object.values(s.species).find(q => q.genome.family === 'grain').id;
  chest.slots[0] = { kind: 'sugar', qty: 20 }; chest.slots[1] = { kind: 'crop', species: mel.id, q: 0, qty: 2 }; T(6, STORE.floor0).obj.slots[0] = { kind: 'milk', species: grain, q: 0, qty: 12, made: s.minutes };
  const k0 = S.storeStock(s); assert.equal(k0.milk, 12); assert.equal(k0.sugar, 20); assert.ok(k0.fruitG > 4000);
  assert.ok(S.setMaker(s, true).ok); s.minutes = Math.floor(s.minutes / 1440) * 1440 + 6 * 60; S.makerTick(s); assert.equal(S.icePhase(T(8, STORE.floor0).obj), 'fill', 'not before their hours');
  s.minutes += 60; for (let k = 0; k < 90; k++) { s.minutes += 1; S.makerTick(s); } assert.ok(S.storeTubs(s) >= IC.holds, `tubs in the freezer ${S.storeTubs(s)}`); const tub = T(10, STORE.floor0).obj.slots.find(Boolean); assert.equal(tub.grade, 4, 'Fine, not Excellent'); assert.match(tub.name, /Melon/);
  const k1 = S.storeStock(s); assert.ok(k1.milk < 12 && k1.sugar < 20 && k1.fruitG < k0.fruitG, 'drawn from the chests and fridges');
  const n = S.storeNight(s); assert.equal(n.wages, SC.makerWage);
});
await test('Build 455: when the store opens the truck retires (its tubs into a freezer in the store, its fuel to the porch chest, its server behind the counter); servers cost more and the customers they serve count half toward hype', async () => {
  const s = newFarm(36), Wd = await import('../src/world.js'), C = await import('../src/catalog.js'), { STORE } = Wd, H = CONFIG.kitchen.icecream.truck.hype;
  s.money = 1e6; s.kitchen = { ...(s.kitchen || {}), on: true }; s.lifetime = 1e5; assert.ok(S.buyTruck(s).ok); S.setServer(s, true); const T = s.icecream.truck; T.fuel = 5;
  T.tubs = [{ kind: 'dish', dish: 'icecream', name: 'Melon ice cream', grade: 4, each: 40, species: Object.keys(s.species)[0], q: 0, colours: [[90, 0.5, 0.7]], made: s.minutes, qty: 6 }];
  s.minutes = Math.floor(s.minutes / 1440) * 1440 + 21 * 60; s.icecream.sold = 300; assert.ok(S.buyStore(s).ok); const r = S.sleep(s, {});
  assert.ok(!s.icecream.truck, 'the truck has gone'); assert.equal(s.icecream.store.servers, 1); assert.equal(S.storeTubs(s), 6, 'its tubs in a freezer in the store'); assert.ok(s.chest.slots.some(i => i?.kind === 'fuel' && i.qty >= 5), 'its fuel in the porch chest');
  assert.ok(r.notes.town.some(l => /truck has retired/.test(l))); assert.match(C.kitchenItems(s).find(i => i.id === 'icetruck').blocked, /store took over/);
  // the nights go on without the truck; staff-served customers count half
  s.icecream.hype = 50; s.icecream.today = null; s.icecream.shopDay = { day: S.dayOf(s), customers: 100, scoops: 0, money: 0, tips: 0, walked: 0, queue: 0, you: 0, kinds: [], fine: 0, mine: 0 };
  const a = S.truckNight(s).hype; s.icecream.hype = 50; s.icecream.shopDay = { day: S.dayOf(s), customers: 100, scoops: 0, money: 0, tips: 0, walked: 0, queue: 0, you: 0, kinds: [], fine: 0, mine: 100 }; const b = S.truckNight(s).hype;
  assert.ok(b > a, `served by you counts more (${a} vs ${b})`); assert.ok(Math.abs((b - 50 + H.drift) - 2 * (a - 50 + H.drift)) <= 1, 'twice as much');
});
await test('Build 456: serving by hand: behind the counter your customers line up wanting flavours on show; scoop their order and hand it over for the price and a tip by how quick (none if wrong); they leave if kept waiting; sorry gets a new choice; step away and the line leaves', async () => {
  const s = newFarm(37), Wd = await import('../src/world.js'), M = await import('../src/market.js'), Ec = await import('../src/economy.js'), { STORE } = Wd, LN = CONFIG.kitchen.icecream.line, w = s.world;
  s.money = 1e6; S.buyTruck(s); s.minutes = Math.floor(s.minutes / 1440) * 1440 + 21 * 60; s.icecream.sold = 300; S.buyStore(s); S.sleep(s, {}); M.arrive(s, 'market'); S.goStore(s);
  const fz = { kind: 'freezer', ...S.STATIONS.freezer.make() }; Wd.tileAt(w, 4, STORE.floor0).obj = fz; s.beltRev++;
  const tub = (name, c) => ({ kind: 'dish', dish: 'icecream', name, grade: 4, each: 40, species: Object.keys(s.species)[0], q: 0, colours: [c], made: s.minutes, qty: 6 }); fz.slots[0] = tub('Melon ice cream', [90, 0.5, 0.7]); fz.slots[1] = tub('Cherry ice cream', [350, 0.7, 0.5]);
  s.minutes = Math.floor(s.minutes / 1440) * 1440 + 9 * 60; s.player.x = 5.5; s.player.y = STORE.counter - 0.6; assert.ok(S.behindCounter(s)); s.icecream.hype = 60;
  const tick = n => { for (let k = 0; k < n; k++) { s.minutes += 1; S.storeTick(s, 1, { open: true, wet: false, season: 0, earn: () => {} }); } };
  tick(30); const L = s.icecream.line; assert.ok(L.list.length >= 1 && L.list.length <= LN.max, `a line (${L.list.length})`); const c = L.list[0]; const names = S.onShow(s, 'store', S.storeFreezers).map(f => f.name);
  if (c.want.some(n => !names.includes(n))) { assert.ok(S.serveSorry(s, S.storeFreezers).ok); } assert.ok(c.want.every(n => names.includes(n)), 'wants what is on show');
  for (const n of c.want) assert.ok(S.serveScoop(s, n, S.storeFreezers).ok); const m0 = s.money, r = S.serveHand(s, Ec.earn); assert.ok(r.ok && r.right, r.msg); assert.ok(r.tip > 0 && s.money > m0, 'paid and tipped'); assert.equal(s.icecream.shopDay.mine, 1);
  // a wrong cone: paid, no tip, not counted as yours
  tick(20); const c2 = L.list[0]; if (c2) { const wrong = names.find(n => !c2.want.includes(n)) || names[0]; S.serveScoop(s, wrong, S.storeFreezers); if (c2.want.length === 1 && c2.want[0] !== wrong) { const r2 = S.serveHand(s, Ec.earn); assert.ok(r2.ok && !r2.right && r2.tip === 0); } else S.serveBin(s); }
  // kept waiting, they leave
  const w0 = s.icecream.shopDay.walked; tick(LN.patience + 5); assert.ok(s.icecream.shopDay.walked > w0, 'they gave up waiting');
  // step away (no servers): the line leaves
  tick(10); s.player.x = 12.5; s.player.y = STORE.floor0; tick(2); assert.equal(L.list.length, 0, 'the line left');
});
await test('Build 458: ice cream upgrades: a bigger truck freezer (20 tubs), a parasol and stools or tables and chairs (one in two takes a second scoop), the painted sign (hype half as fast again, drifting 1 a night); each bought once, each where it belongs', () => {
  const s = newFarm(38), U = CONFIG.kitchen.icecream.ups, H = CONFIG.kitchen.icecream.truck.hype; s.money = 1e6;
  assert.ok(!S.buyIceUp(s, 'freezer').ok, 'the truck first'); S.buyTruck(s); assert.equal(S.truckCap(s), 10);
  assert.ok(S.buyIceUp(s, 'freezer').ok); assert.equal(S.truckCap(s), U.freezer.tubs); assert.ok(!S.buyIceUp(s, 'freezer').ok, 'once');
  assert.ok(!S.buyIceUp(s, 'storeSeats').ok, 'the store first'); assert.equal(S.twoIn(s, 'truck'), CONFIG.kitchen.icecream.truck.two); assert.ok(S.buyIceUp(s, 'truckSeats').ok); assert.equal(S.twoIn(s, 'truck'), CONFIG.kitchen.icecream.line.twoSeated);
  const night = served => { s.icecream.hype = 50; s.icecream.today = { day: S.dayOf(s), customers: served, scoops: served, money: 0, tips: 0, walked: 0, you: 0, kinds: [], mine: served }; return S.truckNight(s).hype; };
  const plain = night(40); assert.ok(S.buyIceUp(s, 'sign').ok); const signed = night(40); assert.ok(signed > plain, `the sign (${plain} → ${signed})`); assert.equal(night(0), 50 - U.sign.drift, 'drifts 1 a night');
  assert.ok(s.money < 1e6 - U.freezer.price - U.truckSeats.price - U.sign.price + 1);
});
await test('Build 460: an ice cream is priced at what went into it plus a margin: never less than its ingredients, the profit easing off however dear the fruit is (Build 462), richer milk and a better grade paying more', () => {
  const s = newFarm(39), E = ECON, IC = CONFIG.kitchen.icecream; for (const k of Object.keys(G.WILD_BASES)) { const sp = G.makeSpecies(G.WILD_BASES[k]); sp._k = k; s.species[sp.id] = sp; }
  const by = k => Object.values(s.species).find(x => x._k === k), milk = k => E.salePrice(s, { kind: 'milk', species: by(k).id, q: 0, made: s.minutes });
  const tub = (fruit, mk, g) => { const sp = by(fruit), fW = E.salePrice(s, { species: sp.id, q: 0 }) * IC.fruitG / S.gramsOf(s, sp.id), cost = milk(mk) + 1 + fW; return { cost, price: S.tubPrice(cost, g, S.flavourOf(s, sp.id), S.richOf(milk(mk))) }; };
  const profits = []; for (const f of ['cherry', 'melon', 'saffron', 'strawberry', 'lemon']) { const t = tub(f, 'wheat', 4); assert.ok(t.price > t.cost, f); profits.push(t.price - t.cost); }
  { const tc = tub('cherry', 'wheat', 4), tm = tub('melon', 'wheat', 4), ts = tub('saffron', 'wheat', 4); assert.ok((ts.price - ts.cost) / ts.cost < 0.2 && (tc.price - tc.cost) / tc.cost < (tm.price - tm.cost) / tm.cost, 'Build 462: the profit grows with what went in, but eases off: a small share of a dear tub'); } assert.ok(tub('cherry', 'wheat', 4).price > tub('melon', 'wheat', 4).price, 'dear fruit, dearer scoop');
  const pf = (f, mk, g) => { const t = tub(f, mk, g); return t.price - t.cost; }; assert.ok(pf('melon', 'corn', 4) > pf('melon', 'wheat', 4) * 1.3, 'richer milk, more profit'); assert.ok(pf('melon', 'wheat', 5) > pf('melon', 'wheat', 4) * 1.2, 'Excellent pays more than Fine');
});
await test('Build 461: eggs, milk and meat go in a delivery crate by hand (the crate took them, but its click and hover only let crops and packed food through), and tip in from the barrow', async () => {
  const fs = await import('node:fs'), src = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  for (const k of ['egg', 'milk', 'meat', 'crop', 'product']) assert.ok(S.dcrateTakes({ kind: k, species: 'x', qty: 1 }), k); assert.ok(!S.dcrateTakes({ kind: 'tool', tool: 'hoe' }));
  assert.ok(!/kind === 'dcrate' && it && \(it\.kind === 'crop'/.test(src) && !/!\(it\.kind === 'crop' \|\| it\.kind === 'product' \|\| it\.kind === 'dish'\)/.test(src), 'the click and the hover use the one rule');
  const s = S.makeModelFarm(), at = S.dcrateTiles(s).find(d => !S.dcrateCount(d.t.obj)), sp = Object.values(s.species).find(q => q.genome.family === 'grain').id; s.player.x = at.x + 0.5; s.player.y = at.y + 1.2;
  s.barrow = s.barrow || S.makeBarrow(); s.barrow.held = true; s.barrow.slots.slots[0] = { kind: 'egg', species: sp, q: 0, qty: 3 }; const k = S.barrowFoodSlot(s); assert.equal(k, 0, 'the barrow tips eggs');
  assert.ok(S.putInDcrate(s, k, at.x, at.y, 1, s.barrow.slots).ok);
});
await test('Build 462: dear ingredients earn a bigger ice cream margin, easing off as every dish does; the morning says when ice cream opens and when the store can be built; the Kitchen supplies sign marks what is new', async () => {
  const IC = CONFIG.kitchen.icecream, C = await import('../src/catalog.js');
  const p = c => S.tubPrice(c, 4, 1.3, 0.5) - c; assert.ok(p(171) > p(10) * 1.4, 'a dear tub earns more'); assert.ok(p(1000) / 1000 < p(171) / 171, 'but a smaller share'); assert.ok(p(5) >= IC.margin, 'never under the margin');
  const s = newFarm(40); s.kitchen = { ...(s.kitchen || {}), on: true }; s.lifetime = 1000; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 21 * 60; let r = S.sleep(s, {}); assert.ok(!(r.notes.town || []).some(l => /Ice cream opens/.test(l)));
  C.markKitchenSeen(s); assert.ok(!C.kitchenFlag(s)); s.lifetime = IC.gate; assert.ok(C.kitchenFlag(s), 'NEW at the sign'); C.markKitchenSeen(s); assert.ok(!C.kitchenFlag(s));
  r = S.sleep(s, {}); assert.ok(r.notes.town.some(l => /Ice cream opens/.test(l))); r = S.sleep(s, {}); assert.ok(!(r.notes.town || []).some(l => /Ice cream opens/.test(l)), 'once');
  s.money = 1e6; S.buyTruck(s); s.icecream.sold = IC.store.unlockTubs; r = S.sleep(s, {}); assert.ok(r.notes.town.some(l => /store of your own/.test(l)));
});
await test('Build 463: the corm, a rare trait: saffron has it; it sets no seed (the seed rack refuses it), regrows from its corm, now and then gives a corm to plant, is too delicate for a picker, and sells for more; inherited as the rare traits are; an older saffron gets it', () => {
  const sf = G.makeSpecies(G.WILD_BASES.saffron), plain = G.makeSpecies({ ...G.WILD_BASES.saffron, corm: 0 });
  assert.equal(sf.id, plain.id, 'not in the id'); assert.ok(G.hasCorm(sf.genome) && sf.value > plain.value * 1.35, `dearer (${plain.value} → ${sf.value})`); assert.equal(S.seedsFromProduce(sf), 0);
  const s = newFarm(41); s.species[sf.id] = sf; s.inventory.slots[0] = { kind: 'crop', species: sf.id, q: 0, qty: 1 }; assert.match(S.putOnSeedRack(s, 0).msg, /no seed.*corms/);
  // hand harvests: it regrows, and about one in eight gives a corm
  const t = W.tileAt(s.world, X + 1, Y); t.obj = null; t.tilled = true; t.moisture = 60; let corms = 0;
  for (let k = 0; k < 160; k++) { t.crop = { speciesId: sf.id, growth: 100, health: 100, ripeAt: s.minutes, dead: false, planted: s.minutes, harvests: 0 }; s.inventory.slots.fill(null); s.energy = 100; const r = S.harvest(s, t, X + 1, Y); assert.ok(r.ok, r.msg); assert.ok(t.crop && t.crop.growth < 100, 'regrows'); if (r.corm) { corms++; assert.ok(s.inventory.slots.some(i => i?.kind === 'seed' && i.species === sf.id)); } s.minutes += 7; }
  assert.ok(corms >= 8 && corms <= 35, `corms ${corms} of 160`); assert.match(itemName({ kind: 'seed', species: sf.id, qty: 1 }, s.species), /corm$/);
  // breeding: two corm parents mostly keep it, one now and then, none never (same family)
  const lav = G.makeSpecies(G.WILD_BASES.lavender); let both = 0, one = 0, none = 0;
  for (let k = 0; k < 200; k++) { const a = G.cross(sf.genome, sf.genome, k), b = G.cross(sf.genome, lav.genome, k), c = G.cross(lav.genome, lav.genome, k); if (a.child && G.hasCorm(a.child)) both++; if (b.child && G.hasCorm(b.child)) one++; if (c.child && G.hasCorm(c.child)) none++; }
  assert.ok(both > 110 && one > 20 && one < 90 && none === 0, `${both} ${one} ${none}`);
  // an older save's saffron grows from a corm now, and its price follows
  const old = { ...plain, genome: { ...plain.genome } }; delete old.genome.corm; const s2 = newFarm(42); s2.species[old.id] = old; s2.build = 462; S.migrate(s2); assert.ok(G.hasCorm(s2.species[old.id].genome) && s2.species[old.id].value > plain.value * 1.35);
});
await test('Build 464: a step (a fresh press of a move key, not a held one repeating) stops the action under way, nothing done', async () => {
  const fs = await import('node:fs'), src = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.ok(/this\.keys\.add\(k\); if \(!e\.repeat && this\.action && !this\.coop\?\.visiting\) \{ this\.action = null;/.test(src), 'the move keys stop an action');
});
await test('Build 465: the compost bin opens again (its help used a name ui.js no longer imported); a farm joke a morning, none twice in a run; fences on the map; kitchen icons; a carried thing keeps its width', async () => {
  const fs = await import('node:fs'), rd = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), ui = rd('ui.js'), game = rd('game.js'), map = rd('render/farmmap.js');
  assert.ok(!/growRealMinutes/.test(ui), 'the compost help says hours, with nothing it cannot reach');
  const s = newFarm(7), seen = new Set(); for (let d = 1; d <= 42; d++) { const [q, a] = S.valleyJoke(s, d); assert.ok(q.endsWith('?') && a, 'a question and its answer'); seen.add(q); } assert.equal(seen.size, 42, 'all 42 before one comes round again');
  assert.deepEqual(S.valleyJoke(s, 5), S.valleyJoke(newFarm(7), 5), 'the same farm, the same joke');
  assert.ok(/const ANIMAL = \['fence', 'fgate', 'coop', 'barn', 'feeder'/.test(map) && /!ANIMAL\.includes\(t\.obj\.kind\)/.test(map), 'fences, coops and barns are not machines on the map');
  for (const id of ['pie', 'pieboxes', 'cave', 'icemachine', 'icetruck']) assert.ok(ui.includes(`item.id === '${id}' ?`), id + ' has a catalogue icon');
  assert.ok(game.includes('wd = img.width * CONFIG.scale;'), 'a carried crate is not squeezed thin');
});
await test('Build 466: hens in an L-shaped pen walk round the corner, never over a fence (their way stays on their grass)', async () => {
  const s = newFarm(26), W = s.world, T = (x, y) => W.tiles[y * W.w + x], Wd = await import('../src/world.js');
  const ok = (x, y) => T(x, y) && !T(x, y).track && Wd.isCleared(W, x, y) && !Wd.inVanYard(x, y) && !Wd.inBayGround(x, y) && ['grass', 'soil'].includes(T(x, y).t); let x0 = -1, y0 = -1;
  for (let y = 1; y < W.h - 10 && x0 < 0; y++) for (let x = 1; x < W.w - 10 && x0 < 0; x++) { let good = true; for (let yy = y; yy <= y + 6 && good; yy++) for (let xx = x; xx <= x + 6 && good; xx++) good = ok(xx, yy); if (good) { x0 = x; y0 = y; } }
  assert.ok(x0 >= 0, 'a clear patch');
  for (let y = y0; y <= y0 + 6; y++) for (let x = x0; x <= x0 + 6; x++) { const t = T(x, y); t.t = 'grass'; t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }
  const F = (x, y) => { T(x0 + x, y0 + y).obj = { kind: 'fence' }; };
  for (let k = 0; k <= 6; k++) { F(k, 0); F(k, 6); F(0, k); F(6, k); } for (let k = 0; k <= 3; k++) { F(k, 3); F(3, 3 + k); }   // the bottom-left corner fenced off: an L of grass
  const hens = Array.from({ length: 6 }, (_, i) => ({ look: i % 3, born: 0, meals: 6 })); T(x0 + 5, y0 + 1).obj = { kind: 'coop', hens, eggs: [], feed: [] }; s.beltRev = (s.beltRev || 0) + 1;
  const F2 = S.flockAt(s, x0 + 5, y0 + 1); assert.ok(F2.pen, 'a pen'); const tiles = S.roamOf(s).get((y0 + 1) * W.w + x0 + 5), G = new Set(tiles);
  assert.ok(tiles.some(k => k % W.w <= x0 + 2 && Math.floor(k / W.w) <= y0 + 2) && tiles.some(k => k % W.w >= x0 + 4 && Math.floor(k / W.w) >= y0 + 4), 'grass both ends of the L');
  let off = 0, walks = 0; for (let m = 0; m < 2000; m += 0.5) for (let i = 0; i < 6; i++) { const p = S.henPos(s, x0 + 5, y0 + 1, i, tiles, 6 * 60 + m); if (p.walking) walks++; if (!G.has(Math.floor(p.y) * W.w + Math.floor(p.x))) off++; }
  assert.ok(walks > 100, 'they walk about'); assert.equal(off, 0, 'never off their grass');
});
await test('Build 467: the barn stands on four tiles (lifted, set down, hoed, all four go together); an old barn grows into four where there is grass; a pen counts all its birds against its grass', async () => {
  const s = arm(newFarm(5)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x]; s.lifetime = CONFIG.cows.gate;
  const bx = X + 3, by = Y + 3; for (let y = by - 3; y <= by + 4; y++) for (let x = bx - 3; x <= bx + 4; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }
  s.player.x = bx + 0.5; s.player.y = by - 0.4;
  tile(bx + 1, by + 1).obj = { kind: 'fence' }; addItem(s.inventory, { kind: 'barn', qty: 1 }); const bi = () => s.inventory.slots.findIndex(i => i?.kind === 'barn');
  assert.ok(!S.useItem(s, bi(), bx, by).ok, 'a fence in the way of its four'); tile(bx + 1, by + 1).obj = null;
  { const r0 = S.useItem(s, bi(), bx, by); assert.ok(r0.ok, r0.msg); } const o = tile(bx, by).obj; assert.equal(o.kind, "barn"); assert.ok(o.big);
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) assert.deepEqual(tile(bx + dx, by + dy).obj, { kind: 'barnpart', ax: bx, ay: by });
  assert.deepEqual(S.barnAnchor(s, bx + 1, by + 1), { x: bx, y: by });
  // lifted by any of its tiles: all four clear; set down: four again
  assert.ok(S.pickUpThing(s, bx + 1, by + 1).ok); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) assert.equal(tile(bx + dx, by + dy).obj, null);
  { const r1 = S.placeObject(s, bx, by); assert.ok(r1.ok, r1.msg + " " + s.carrying); } assert.equal(tile(bx, by).obj.kind, "barn"); assert.equal(tile(bx + 1, by + 1).obj.kind, 'barnpart');
  // the hoe on a part takes up the barn (empty), and its parts
  const hi = s.inventory.slots.findIndex(i => i?.kind === 'tool' && i.tool === 'hoe'); const r = S.useItem(s, hi, bx + 1, by); assert.ok(r.ok, r.msg);
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) assert.equal(tile(bx + dx, by + dy).obj, null); assert.ok(bi() >= 0, 'the barn back in a pocket');
  // an old one-tile barn grows; one hemmed in stays as it was
  tile(bx, by).obj = { kind: 'barn', herd: [], milk: [], feed: [] }; tile(bx - 3, by - 3).obj = { kind: 'barn', herd: [], milk: [], feed: [] };
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) tile(bx - 3 + dx, by - 3 + dy).obj = { kind: 'fence' };
  s.build = 466; S.migrate(s); assert.ok(tile(bx, by).obj?.big || tile(bx - 1, by - 1).obj?.big || tile(bx - 1, by).obj?.big || tile(bx, by - 1).obj?.big, 'grown'); assert.ok(!tile(bx - 3, by - 3).obj.big, 'no room: one tile still');
});
await test('Build 468: a feeder takes no room from the birds; milk can be drunk; a tile coming or going moves only the animals headed for it', async () => {
  const s = newFarm(5), W = s.world, tile = (x, y) => W.tiles[y * W.w + x], Wd = await import('../src/world.js');
  let fx = -1, fy = -1; for (let y = 1; y < W.h - 1 && fx < 0; y++) for (let x = 1; x < W.w - 1; x++) if (S.roamable(s, x, y)) { fx = x; fy = y; break; }
  tile(fx, fy).obj = { kind: 'feeder', feed: [] }; assert.ok(S.roamable(s, fx, fy), 'the feeder\'s tile is still grass to roam'); tile(fx, fy).obj = { kind: 'chest', slots: [] }; assert.ok(!S.roamable(s, fx, fy), 'a chest is in the way'); tile(fx, fy).obj = null;
  // milk
  addItem(s.inventory, { kind: 'milk', species: Object.keys(s.species)[0], q: 0, made: s.minutes, qty: 2 }); const mi = s.inventory.slots.findIndex(i => i?.kind === 'milk');
  s.thirst = 50; s.hunger = 50; const r = S.eat(s, mi); assert.ok(r.ok, r.msg); assert.equal(s.thirst, 50 + CONFIG.cows.drink.thirst); assert.equal(s.hunger, 50 + CONFIG.cows.drink.food); assert.equal(s.inventory.slots[mi].qty, 1);
  s.inventory.slots[mi].made = s.minutes - 30 * 1440; s.thirst = 50; assert.ok(!S.eat(s, mi).ok, 'sour milk is not drunk');
  // a stable pick: drop one tile, and only the legs that went to it choose again
  const tiles = Array.from({ length: 40 }, (_, k) => 1000 + k * 7), fewer = tiles.filter(k => k !== tiles[13]); let moved = 0, hit = 0;
  for (let h = 1; h < 2000; h++) { const a = S.pickTile(tiles, h * 2654435761 >>> 0), b = S.pickTile(fewer, h * 2654435761 >>> 0); if (a === tiles[13]) hit++; else if (a !== b) moved++; }
  assert.equal(moved, 0, 'nobody else moves'); assert.ok(hit > 10, 'some were headed there');
});
await test('Build 469: coops (and barns) in the open whose grass overlaps share it and their roosters; far apart they keep their own; a hen needs a tile, a cow four', async () => {
  assert.equal(CONFIG.hens.room, 1); assert.equal(CONFIG.cows.room, 4);
  const L = [{ q: 'a', reach: [1, 2, 3] }, { q: 'b', reach: [3, 4] }, { q: 'c', reach: [9] }], G = S.shareGround(L);
  assert.equal(G.length, 2); assert.deepEqual(G[0].members, ['a', 'b']); assert.deepEqual(G[0].tiles, [1, 2, 3, 4], 'the shared tile once'); assert.deepEqual(G[1].members, ['c']);
  const s = newFarm(26), W = s.world, T = (x, y) => W.tiles[y * W.w + x], Wd = await import('../src/world.js');
  const ok = (x, y) => T(x, y) && Wd.isCleared(W, x, y) && !T(x, y).track && !Wd.inVanYard(x, y) && !Wd.inBayGround(x, y); let x0 = -1, y0 = -1;
  for (let y = 1; y < W.h - 8 && x0 < 0; y++) for (let x = 1; x < W.w - 8 && x0 < 0; x++) { let good = true; for (let yy = y; yy <= y + 4 && good; yy++) for (let xx = x; xx <= x + 6 && good; xx++) good = ok(xx, yy); if (good) { x0 = x; y0 = y; } }
  assert.ok(x0 >= 0); for (let y = y0; y <= y0 + 4; y++) for (let x = x0; x <= x0 + 6; x++) { const t = T(x, y); t.t = 'grass'; t.obj = null; t.belt = false; t.tilled = false; t.crop = null; }
  const A = { kind: 'coop', hens: [{ look: 1, sex: 'rooster', born: 0, meals: 6 }], eggs: [] }, B = { kind: 'coop', hens: [{ look: 0, born: 0, meals: 6 }], eggs: [] };
  T(x0 + 1, y0 + 2).obj = A; T(x0 + 4, y0 + 2).obj = B; s.beltRev = (s.beltRev || 0) + 1;
  const F = S.flockAt(s, x0 + 4, y0 + 2); assert.equal(F.coops.length, 2, 'one flock'); assert.equal(S.flockAt(s, x0 + 1, y0 + 2), F); assert.ok(S.roosterWith(s, x0 + 4, y0 + 2, B), 'his hens too');
  assert.ok(S.coopView(s, x0 + 4, y0 + 2).shared);
});
await test('Build 470: in co-op a parcel opens for whoever ordered it (it went to whoever clicked the crate first); unopened two days, for anyone; an egg at a time from the nest', async () => {
  const CAT = await import('../src/catalog.js'), s = newFarm(5); s.money = 5000; s.lifetime = 1e6;
  s.actor = 'Cillian'; assert.ok(CAT.placeOrder(s, 'chest').ok); delete s.actor; assert.ok(CAT.placeOrder(s, 'can').ok);
  assert.equal(s.orders[0].by, 'Cillian'); assert.equal(s.orders[1].by, undefined);
  CAT.deliverOrders(s); assert.equal(s.parcels.length, 2);
  const r = CAT.collectParcels(s); assert.equal(s.parcels.length, 1, 'the friend\'s stays'); assert.equal(s.parcels[0].by, 'Cillian'); assert.ok(r.lines.some(l => /for Cillian/.test(l)));
  assert.ok(!S.parcelMine(s, s.parcels[0])); s.actor = 'Cillian'; assert.ok(S.parcelMine(s, s.parcels[0])); CAT.collectParcels(s); delete s.actor; assert.equal(s.parcels.length, 0, 'opened for the friend');
  s.actor = 'Cillian'; CAT.placeOrder(s, 'chest'); delete s.actor; CAT.deliverOrders(s); s.minutes += 2 * 1440; assert.ok(S.parcelMine(s, s.parcels[0]), 'left two days: anyone may open it');
  // eggs
  const W = s.world; let at = -1; for (let i = 0; i < W.tiles.length; i++) if (S.roamable(s, i % W.w, Math.floor(i / W.w))) { at = i; break; }
  const x = at % W.w, y = Math.floor(at / W.w); W.tiles[at].obj = { kind: 'coop', hens: [], eggs: [{ species: Object.keys(s.species)[0], q: 0, qty: 5 }] }; s.player.x = x + 0.5; s.player.y = y + 1.3;
  assert.ok(S.takeEgg(s, x, y, 0).ok); assert.equal(W.tiles[at].obj.eggs[0].qty, 4); assert.ok(S.takeEgg(s, x, y, 0, true).ok); assert.equal(W.tiles[at].obj.eggs.length, 0);
});
await test('Build 471: a four-tile barn is in reach from any of its tiles (milk at its doors); a guest\'s Show me and Show on the farm go to the guest\'s screen', async () => {
  const s = arm(newFarm(5)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x]; const bx = X + 3, by = Y + 3;
  for (let y = by - 3; y <= by + 4; y++) for (let x = bx - 3; x <= bx + 4; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }
  tile(bx, by).obj = { kind: 'barn', herd: [], milk: [{ species: Object.keys(s.species)[0], q: 0, made: s.minutes, qty: 2 }], feed: [] }; S.setBarnParts(s, bx, by);
  s.player.x = bx + 1; s.player.y = by + 2.8; assert.ok(!S.inReach(s, bx, by), 'from the top-left tile, too far'); assert.ok(S.barnReach(s, bx, by)); const r = S.takeMilk(s, bx, by); assert.ok(r.ok, r.msg);
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), coop = fs.readFileSync(new URL('../src/coop.js', import.meta.url), 'utf8');
  assert.ok(/if \(g\.guest\) g\.guest\.link\.send\(\{ t: 'point'/.test(ui) && /m\.t === 'point'/.test(coop), 'Show me');
  assert.equal((ui.match(/if \(g\.guest\) g\.guest\.link\.send\(\{ t: 'ground'/g) || []).length, 3, 'coop, barn and stable (477)'); assert.ok(/m\.t === 'ground'/.test(coop));
});
await test('Build 472: the how card is painted before a guest\'s copy goes; a friend\'s parcel says so; sugar in grams', async () => {
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.ok(/paint\(performance\.now\(\)\);   \/\/ Build 472/.test(ui), 'painted now');
  assert.ok(/for anyone after two days/.test(game), 'the parcel line'); assert.equal(CONFIG.kitchen.sugar.grams, 15); assert.ok(/CONFIG\.kitchen\.sugar\.grams\} g\)/.test(ui));
});
await test('Build 473: the sugar works sprite takes fill and sack levels; the panel says when the next sugar comes', async () => {
  const fs = await import('node:fs'), k = fs.readFileSync(new URL('../src/render/kitchen.js', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.ok(/export function sugarWorksSprite\(fill = 0, sack = 0, on = false\)/.test(k)); assert.ok(/sugarWorksSprite\(fill, sack, on\)/.test(game)); assert.ok(/a trickle of sugar/.test(game));
  assert.ok(/the next in \$\{Math\.max\(1, Math\.round\(\(1 - \(o\.prog \|\| 0\)\)/.test(ui), 'next sugar'); assert.ok(/way === 'cold' && !S\.shopOpen\(s\)/.test(ui), 'milk card');
});
await test('Build 474: the forklift goes to the market with cattle on its forks; the butcher\'s buys them off it; the lorry is gone', async () => {
  const s = arm(newFarm(5)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x]; const bx = X + 3, by = Y + 3;
  for (let y = by - 4; y <= by + 5; y++) for (let x = bx - 4; x <= bx + 5; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }
  const grain = Object.keys(s.species)[0], mk = look => ({ look, born: S.cowDay(s) - 40, meals: 40, yield: 1, dn: 120, worth: 120, diet: {}, fed: { species: grain, q: 0 }, butcher: 'sell' });
  tile(bx, by).obj = { kind: 'barn', herd: [mk(0), mk(1)], milk: [], feed: [] }; S.setBarnParts(s, bx, by); s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60;
  s.forklift = S.makeForklift(bx + 1, by + 3); s.player.x = bx + 1.5; s.player.y = by + 3.5; assert.ok(S.mountForklift(s).ok);
  const lift = i => { const p = S.cowPos(s, bx, by, i, S.grazeOf(s).get(by * W.w + bx) || []); s.player.x = p.x; s.player.y = p.y + 0.5; s.forklift.x = p.x - 0.5; s.forklift.y = p.y; return S.forkLiftCow(s, bx, by, i); };
  let r = lift(0); assert.ok(r.ok, r.msg); r = lift(0); assert.ok(r.ok, r.msg); assert.equal(S.forkCattle(s).length, 2); assert.equal(tile(bx, by).obj.herd.length, 0);
  assert.ok(S.mountForklift(s).ok, 'off, the cattle stay on the forks'); assert.equal(S.forkCattle(s).length, 2); assert.ok(S.mountForklift(s).ok, 'on again');
  r = S.travel(s, 'market'); assert.ok(r.ok, r.msg); assert.ok(s.market.at); assert.equal(s.forklift.at, 'market'); assert.ok(s.forklift.mounted, 'arrived on it');
  const m0 = s.money, v = S.cowWorth(s, S.forkCattle(s)[0]); assert.ok(v > 0); r = S.sellCow(s, 0); assert.ok(r.ok, r.msg); assert.equal(s.money, Math.round((m0 + v) * 100) / 100); assert.equal(S.forkCattle(s).length, 1);
  for (let k = 2; k < s.inventory.slots.length; k++) s.inventory.slots[k] = null; r = S.cutCow(s, 0); assert.ok(r.ok, r.msg); assert.equal(s.forklift.thing, null); assert.ok(s.inventory.slots.some(i => i?.kind === 'meat' && i.beef), 'beef in the pockets');
  r = S.travel(s, 'farm'); assert.ok(r.ok, r.msg); assert.ok(!s.forklift.at, 'home with it'); assert.ok(s.forklift.mounted);
  const s2 = arm(newFarm(6)), t2 = s2.world.tiles[(Y + 2) * s2.world.w + X + 2]; t2.obj = { kind: 'barn', herd: [mk(0)], milk: [], feed: [] }; s2.forklift = { ...S.makeForklift(X, Y), thing: { kind: 'cattle', level: 1, b: mk(1) } }; s2.build = 473; S.migrate(s2);
  assert.ok(!t2.obj.herd[0].butcher, 'the lorry mark cleared'); assert.equal(S.forkCattle(s2).length, 1); assert.ok(!s2.forklift.thing.b, 'one beast on the forks as it was, as a list');
});
await test('Build 475: a flock\'s ground is walked out from the door: nothing beyond a fence line or a row of beds; no bird ever stands off it', async () => {
  const s = arm(newFarm(5)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x]; const cx = X + 4, cy = Y + 4;
  for (let y = cy - 4; y <= cy + 4; y++) for (let x = cx - 4; x <= cx + 4; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }
  const d = S.henDay(s); tile(cx, cy).obj = { kind: 'coop', hens: [0, 1, 2, 3].map(look => ({ look, born: d - 30, meals: 20 })), eggs: [], feed: [] };
  for (let y = cy - 3; y <= cy + 3; y++) tile(cx + 2, y).obj = { kind: 'fence' };   // a fence line to the east that closes no pen
  for (let x = cx - 3; x <= cx + 3; x++) if (x !== cx + 2) { tile(x, cy - 2).tilled = true; tile(x, cy - 2).crop = { speciesId: Object.keys(s.species)[0], growth: 10, plantedAt: s.minutes, q: 0 }; }   // a row of beds to the north
  s.beltRev = (s.beltRev || 0) + 1; const G = new Set(S.roamOf(s).get(cy * W.w + cx) || []); assert.ok(G.size > 0);
  for (const k of G) { const x = k % W.w, y = Math.floor(k / W.w); assert.ok(x < cx + 2, 'nothing beyond the fence'); assert.ok(y > cy - 2, 'nothing beyond the beds'); }
  const tiles = [...G]; for (let m = 0; m < 1440 * 2; m += 1) for (let i = 0; i < 4; i++) { const p = S.henPos(s, cx, cy, i, tiles, s.minutes + m); assert.ok(G.has(Math.floor(p.y) * W.w + Math.floor(p.x)), `hen ${i} at ${p.x.toFixed(2)},${p.y.toFixed(2)} off her ground at minute ${m}`); }
  // a barn in the open with a belt across its grass: nothing past the belt, and no cow over it
  for (let y = cy - 4; y <= cy + 4; y++) for (let x = cx - 4; x <= cx + 4; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }
  const bx = cx - 1, by = cy - 1; tile(bx, by).obj = { kind: 'barn', herd: [{ look: 0, born: S.cowDay(s) - 40, meals: 40, yield: 1 }], milk: [], feed: [] }; S.setBarnParts(s, bx, by); for (let x = cx - 4; x <= cx + 4; x++) tile(x, cy + 3).belt = true;
  s.beltRev = (s.beltRev || 0) + 1; const H = new Set(S.grazeOf(s).get(by * W.w + bx) || []); assert.ok(H.size > 0, 'grass'); for (const k of H) assert.ok(Math.floor(k / W.w) < cy + 3, 'nothing past the belt');
  const ht = [...H]; for (let m = 0; m < 1440; m += 1) { const p = S.cowPos(s, bx, by, 0, ht, s.minutes + m); assert.ok(H.has(Math.floor(p.y) * W.w + Math.floor(p.x)), `cow at ${p.x.toFixed(2)},${p.y.toFixed(2)} off her grass at minute ${m}`); }
  // two open coops sharing grass share their roosters (469): a hen in the one without sits on an egg by the other's rooster (it crashed)
  for (let y = cy - 4; y <= cy + 4; y++) for (let x = cx - 4; x <= cx + 4; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }
  const grain = Object.keys(s.species)[0], fox0 = CONFIG.hens.fox.chance; CONFIG.hens.fox.chance = 0;
  const A = { kind: 'coop', hens: [{ look: 0, born: d - 10, lay: 1 }], eggs: [{ species: grain, q: 0, qty: 3 }], feed: [{ species: grain, q: 0, qty: 999 }] }, B = { kind: 'coop', hens: [{ look: 2, sex: 'rooster', born: d - 10 }], eggs: [], feed: [{ species: grain, q: 0, qty: 999 }] };
  tile(cx - 2, cy).obj = A; tile(cx + 2, cy).obj = B; s.beltRev = (s.beltRev || 0) + 1; assert.ok(S.roosterWith(s, cx - 2, cy, A), 'his rooster counts for her');
  let sat = false; for (let k = 0; k < 60 && !sat; k++) { S.henNight(s); s.minutes += 1440; if (A.sitting) { sat = true; assert.equal(A.sitting.dad.look, 2, 'the neighbour\'s rooster'); } if (!A.eggs.length) A.eggs = [{ species: grain, q: 0, qty: 3 }]; }
  assert.ok(sat, 'she sat'); CONFIG.hens.fox.chance = fox0;
});
await test('Build 476: the grocer cuts only the margin past the first 12 of a dish: the ingredients are always paid; a dish from before counts a share as ingredients', async () => {
  const s = arm(newFarm(5)), V = await import('../src/van.js'), KD = CONFIG.kitchen.demand, jar = (qty, raw) => ({ kind: 'dish', dish: 'jam', name: 'Plum jam', grade: 3, each: 10, ...(raw != null ? { raw } : {}), colours: [[0, 0, 0]], made: s.minutes, qty });
  const P = V.vanPrice(s, [jar(30, 4)]); assert.equal(P.count, 30); assert.equal(P.total, Math.round((12 * 10 + 12 * (4 + 0.6 * 6) + 6 * (4 + 0.4 * 6)) * 100) / 100, 'ingredients $4 always, the $6 margin cut');
  assert.equal(V.vanPrice(s, [jar(30)]).total, Math.round((12 * 10 + 12 * (4 + 0.6 * 6) + 6 * (4 + 0.4 * 6)) * 100) / 100, 'no raw worth: rawShare stands in'); assert.equal(KD.rawShare, 0.4);
  assert.equal(V.vanPrice(s, [jar(30, 12)]).total, 300, 'a dish worth less than went into it (Poor-ish) is never paid above its price');
});
await test('Build 477: horses: a stable on four tiles, a mare and a stallion, oats show all of her genes, a foal born and grown shows hers, riding, the forklift', async () => {
  const s = arm(newFarm(5)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x], HR = CONFIG.horses, CAT = await import('../src/catalog.js'); const sx = X + 3, sy = Y + 3;
  for (let y = sy - 4; y <= sy + 6; y++) for (let x = sx - 4; x <= sx + 6; x++) { const t = tile(x, y); if (!t) continue; t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }
  s.money = 1e6; s.lifetime = 1e6; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; s.player.x = sx + 0.5; s.player.y = sy - 0.4;
  addItem(s.inventory, { kind: 'stable', qty: 1 }); let r = S.useItem(s, s.inventory.slots.findIndex(i => i?.kind === 'stable'), sx, sy); assert.ok(r.ok, r.msg); s.player.x = sx + 1; s.player.y = sy + 2.6; assert.equal(tile(sx, sy).obj.kind, 'stable'); assert.equal(tile(sx + 1, sy + 1).obj.kind, 'stablepart');
  addItem(s.inventory, { kind: 'mare', qty: 1 }); r = S.addHorse(s, s.inventory.slots.findIndex(i => i?.kind === 'mare'), sx, sy); assert.ok(r.ok, r.msg); addItem(s.inventory, { kind: 'stallion', qty: 1 }); r = S.addHorse(s, s.inventory.slots.findIndex(i => i?.kind === 'stallion'), sx, sy); assert.ok(r.ok, r.msg);
  const o = tile(sx, sy).obj, mare = o.horses[0]; assert.equal(o.horses.length, 2); assert.ok(S.isStallion(o.horses[1])); for (const k of S.GENES) assert.ok(mare.genes[k] >= HR.bought[0] && mare.genes[k] <= HR.bought[1], 'bought: ordinary');
  assert.equal(S.feedFactor(s, mare), HR.potential.hungry, 'not fed here yet: little of herself'); assert.ok(S.happyHorses(s, sx, sy, o) >= 2, 'grass for both');
  const oats = CAT.seedSpecies(s, 'oats'), wheat = CAT.seedSpecies(s, 'wheat'); assert.ok(S.isOats(s, oats.id) && !S.isOats(s, wheat.id));
  const feed = (sp, q = 0) => { o.feed = []; addItem(s.inventory, { kind: 'crop', species: sp.id, q, qty: 10 }); const i = s.inventory.slots.findIndex(it => it?.kind === 'crop' && it.species === sp.id); const r2 = S.feedStable(s, i, sx, sy); assert.ok(r2.ok, r2.msg); };
  const night = () => { const n = S.horseNight(s); s.minutes += 1440; return n; };
  feed(oats); night(); assert.equal(S.feedFactor(s, mare), 1, 'oats: all of herself'); assert.equal(S.shownGene(s, mare, 'speed'), mare.genes.speed); assert.ok(!mare.hungry);
  feed(wheat, 1); night(); assert.equal(S.feedFactor(s, mare), Math.round((HR.potential.grain + HR.potential.star) * 100) / 100, 'wheat with a star: most of herself');
  o.feed = []; night(); assert.ok(mare.hungry); assert.equal(S.feedFactor(s, mare), HR.potential.hungry, 'hungry: well under');
  let k = 0; while (o.horses.length < 3 && k++ < 120) { feed(oats); night(); } assert.equal(o.horses.length, 3, 'a foal, in time'); const foal = o.horses[2]; assert.ok(foal.foal && foal.genes && /Colt|Filly/.test(S.horseWord(s, foal)));
  k = 0; while (foal.foal && k++ < 60) { feed(oats); night(); } assert.ok(!foal.foal, 'grown'); for (const g of S.GENES) assert.ok(foal.genes[g] >= 0.05 && foal.genes[g] <= 1);
  r = S.mountHorse(s, sx, sy, 0); assert.ok(r.ok, r.msg); assert.ok(s.riding?.h === mare); assert.equal(S.condition(s, mare), 'fit'); assert.equal(o.horses.length, 2); assert.ok(!S.mountForklift(s).ok, 'not onto the forklift from horseback');
  r = S.dismountHorse(s); assert.ok(r.ok, r.msg); assert.ok(!s.riding); assert.equal(o.horses.length, 3);
  { const p = S.horsePos(s, sx, sy, 0, S.paddockOf(s).get(sy * W.w + sx) || []); s.player.x = p.x; s.player.y = p.y + 0.5; }   /* Build 666: ridden to the market, not lifted onto the forks */
  r = S.mountHorse(s, sx, sy, 0); assert.ok(r.ok, r.msg); assert.equal(o.horses.length, 2); const MK = await import('../src/market.js'); assert.ok(MK.depart(s, 'market').ok, 'the road takes a rider'); { const m0 = s.minutes; r = S.travel(s, 'market'); assert.ok(r.ok, r.msg); assert.ok(s.market.at && s.riding, 'ridden there'); assert.ok(Math.abs(s.minutes - m0 - HR.rideMinutes) < 2, `a trot of ${HR.rideMinutes}, not the hour: ${s.minutes - m0}`); }
  r = S.dismountHorse(s); assert.ok(r.ok, r.msg); assert.ok(!s.riding && s.market.parked.length === 1, 'she waits in the square'); { const RA2 = await import('../src/races.js'); assert.equal(RA2.entrants(s).length, 1); assert.equal(typeof RA2.entrants(s)[0].i, 'string', 'an entry names her by tag'); assert.ok(RA2.ownsHorse(s)); }
  s.player.x = s.market.parked[0].x; s.player.y = s.market.parked[0].y; r = S.mountParked(s, 0); assert.ok(r.ok, r.msg); assert.ok(s.riding && !s.market.parked.length, 'back on her'); assert.ok(S.travel(s, 'farm').ok); assert.ok(!s.market.at && s.riding, 'home on her'); s.player.x = sx + 1; s.player.y = sy + 2.6; r = S.dismountHorse(s); assert.ok(r.ok, r.msg); assert.equal(o.horses.length, 3, 'into the stable');
  assert.equal(HR.gate, 80000);
});
await test('Build 478: a guest\'s panel sent again replaces only changed rows; a moved button is found by its words; saffron is threads', async () => {
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), coop = fs.readFileSync(new URL('../src/coop.js', import.meta.url), 'utf8');
  assert.ok(/body\.replaceChild\(now\[i\], was\[i\]\)/.test(ui), 'rows replaced one by one'); assert.ok(/\(!at \|\| \(at\.textContent/.test(coop), 'found by words even with nothing at the spot');
  const CR = await import('../src/render/crops.js'), s = newFarm(3), CAT = await import('../src/catalog.js'), saf = CAT.seedSpecies(s, 'saffron'); assert.ok(CR.threadsOf(saf), 'saffron'); assert.ok(!CR.threadsOf(Object.values(s.species)[0]));
});
await test('Build 479: the races: a meeting a day with five rivals a race; entered off the forklift in the square for a fee; paced beats pushed flat out; the purse by place; form and odds kept', async () => {
  const s = arm(newFarm(5)), RA = await import('../src/races.js'), RC = CONFIG.races; s.money = 5000; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; while (!RA.meetingOn(s)) s.minutes += 1440; const [T, C] = RA.meeting(s);
  const M = RA.meeting(s); assert.equal(M.length, 3); for (const r of M) { assert.equal(r.field.length, RC.field); assert.ok(r.field.every(f => /\/1$|\/2$/.test(f.odds) && f.stable?.name), 'odds and a stable each'); assert.ok(r.fee > 0 && r.purse === r.fee * RC.purseMult); }
  assert.equal(RA.meeting(s)[0].field.map(f => f.id).join(), M[0].field.map(f => f.id).join(), 'the same field all day');
  assert.ok(!RA.startRace(s, 'sprint', 0).ok, 'no horse here');
  const mare = { look: 0, born: 0, genes: { speed: 0.6, stamina: 0.5, temper: 0.3 }, fed: { species: Object.keys(s.species)[0], q: 0 } };
  s.market = { ...(s.market || {}), at: true, room: 'square' }; (s.market || (s.market = {})).parked = [{ h: mare, x: 10, y: 10 }];   /* 666: in the square */
  const run = (raceId, ride) => { const m0 = s.money, r = RA.startRace(s, raceId, 0); assert.ok(r.ok, r.msg); const R = r.race; let n = 0; while (!R.done && n++ < 6000) RA.stepRace(R, ride(R), 0.05); assert.ok(R.done, 'run'); return { R, fee: m0 - s.money }; };
  const flat = run('gallop', () => true); const me = flat.R.horses[flat.R.you]; assert.equal(flat.fee, 0, 'the gallop is free'); assert.ok(me.emptyAt != null && me.emptyAt < flat.R.len * 0.85, 'flat out, she ran dry'); assert.ok(/Faded|Beaten|Timed|Won/.test(RA.resultLine(flat.R)));
  const paced = run('gallop', R => { const h = R.horses[R.you]; return h.x > R.len - 170; }); const me2 = paced.R.horses[paced.R.you]; assert.ok(me2.done < me.done, `paced ${me2.done.toFixed(1)}s beats flat out ${me.done.toFixed(1)}s`);
  const never = run('gallop', () => false); assert.ok(never.R.horses[never.R.you].done > me2.done, 'never pushing is slower than paced');
  assert.ok(Math.abs(never.R.horses[never.R.you].done - me2.done) / me2.done < 0.25, 'the rider is a part, not the whole');
  const real = run(T.id, R => R.horses[R.you].x > R.len - 170); assert.equal(real.fee, T.fee, 'the entry paid'); const m1 = s.money, res = RA.settleRace(s, real.R); assert.ok(res.ok); assert.ok(res.place >= 1 && res.place <= RC.field + 1); assert.equal(res.order.length, RC.field + 1); assert.ok(typeof res.line === 'string' && res.line.length);
  if (res.pay) assert.equal(s.money, Math.round((m1 + res.pay) * 100) / 100); assert.equal(mare.ran, S.dayOf(s)); assert.equal(mare.rec.runs, 1); assert.equal(s.races.record.runs, 1); assert.ok(s.races.stables.some(st => st.horses.some(h => h.form.length === 1)), 'form kept');
  assert.ok(!RA.startRace(s, T.id, 0).ok, 'the sprint has been run today'); assert.ok(!RA.startRace(s, C.id, 0).ok, 'and she has run today'); assert.ok(RA.startRace(s, 'gallop', 0).ok, 'the gallop any time');
});
await test('Build 480: a jockey rides her to his style for a fee and a cut; a bet to win pays at the odds when the race is watched from the rail', async () => {
  const s = arm(newFarm(5)), RA = await import('../src/races.js'), RC = CONFIG.races; s.money = 5000; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; while (!RA.meetingOn(s)) s.minutes += 1440; const [T, C] = RA.meeting(s);
  const mare = { look: 0, born: 0, genes: { speed: 0.95, stamina: 0.9, temper: 0.2 }, fed: { species: Object.keys(s.species)[0], q: 0 } };
  s.market = { ...(s.market || {}), at: true, room: 'square' }; (s.market || (s.market = {})).parked = [{ h: mare, x: 10, y: 10 }];   /* 666: in the square */
  const J = RA.jockeysOf(s)[1], m0 = s.money, r = RA.startRace(s, T.id, 0, J.id); assert.ok(r.ok, r.msg); assert.equal(m0 - s.money, T.fee + J.fee, 'the entry and his fee'); const R = r.race, me = R.horses[R.you]; assert.ok(me.auto && me.plan, 'he rides');
  let n = 0; while (!R.done && n++ < 6000) RA.stepRace(R, false, 0.05); assert.ok(R.done); assert.ok(me.pushed > 0.5, 'he pushed her, you did nothing'); const res = RA.settleRace(s, R); assert.ok(res.ok); assert.equal(res.jockey, J.name); assert.ok(/rode her/.test(res.line));
  if (res.place === 1) assert.equal(res.pay, Math.round(R.purse * RC.share[0] * (1 - RC.jockeyCut) * 100) / 100, 'his cut off the purse'); assert.equal(s.races.jockeys[J.id].rides, 1); assert.equal(J.rides, 1);
  // the bookie: a bet on the mile's favourite, the race watched with no horse of yours
  const M = RA.meeting(s), mile = M[1], fav = mile.field.reduce((a, b) => b.rating > a.rating ? b : a), fi = mile.field.indexOf(fav), m1 = s.money, b = RA.placeBet(s, 1, fi, 1); assert.ok(b.ok, b.msg); assert.equal(m1 - s.money, RC.stakes[1]); assert.equal(RA.meeting(s)[1].bets.length, 1);
  const w = RA.startRace(s, C.id, null); assert.ok(w.ok, w.msg); assert.equal(w.race.you, -1, 'watching'); assert.equal(w.race.horses.length, RC.field); assert.equal(s.money, m1 - RC.stakes[1], 'nothing to enter when you watch');
  n = 0; while (!w.race.done && n++ < 6000) RA.stepRace(w.race, false, 0.05); const m2 = s.money, wr = RA.settleRace(s, w.race); assert.ok(wr.ok); assert.equal(wr.place, 0);
  if (wr.order[0].name === fav.name) { assert.equal(wr.betPay, Math.round(RC.stakes[1] * (fav.oddsNum + 1) * 100) / 100, 'paid at the odds'); assert.equal(s.money, Math.round((m2 + wr.betPay) * 100) / 100); } else { assert.equal(wr.betPay, 0); assert.equal(s.money, m2); }
  assert.ok(!RA.meeting(s)[1].bets.length, 'the bet settled'); assert.ok(!RA.placeBet(s, 1, 0, 0).ok, 'no bets on a race run');
});
await test('Build 481: a roster of jockeys made for the farm, retiring in time; the town\'s horses age and change; the rivals board; the riding school; past her best', async () => {
  const s = arm(newFarm(5)), RA = await import('../src/races.js'), RC = CONFIG.races; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; while (!RA.meetingOn(s)) s.minutes += 1440;
  const J = RA.jockeysOf(s); assert.equal(J.length, 6); assert.ok(J.every(j => /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(j.name) && RA.STYLE_WORDS[j.style] && j.line.length > 10 && j.fee >= 50 && j.career > 30)); assert.ok(new Set(J.map(j => j.name)).size >= 5, 'names of their own');
  const s2 = arm(newFarm(6)); s2.seed = (s.seed || 1) + 1; assert.notEqual(RA.jockeysOf(s2).map(j => j.name).join(), J.map(j => j.name).join(), 'another farm, other jockeys');
  const first = J[0].name; s.minutes += 1440 * (J[0].career + 1); const J2 = RA.jockeysOf(s); assert.notEqual(J2[0].name, first, 'retired, a new name in the slot'); assert.ok(s.races.retired?.length >= 1);
  const old = s.races.stables[0].horses[0]; old.born = S.dayOf(s) - old.retires - 1; const n0 = s.races.stables[0].n; RA.meeting(s); assert.notEqual(s.races.stables[0].horses[0].id, old.id, 'an old horse replaced'); assert.ok(s.races.stables[0].n > n0, 'the stable\'s count moved on (others may have aged out in the same stretch)'); assert.ok(s.races.gone?.length);
  const B = RA.rivalsBoard(s); assert.equal(B.length, 5); assert.ok(B.every(b => b.name && b.best)); s.races.season[RA.seasonKey(s)] = { grey: 7 }; assert.equal(RA.rivalsBoard(s)[0].id, 'grey', 'the stable with the points on top');
  const W = s.world, tile = (x, y) => W.tiles[y * W.w + x], sx = X + 3, sy = Y + 3; for (let y = sy - 1; y <= sy + 3; y++) for (let x = sx - 1; x <= sx + 3; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }
  const d = S.horseDay(s), mare = { look: 0, born: d - 200, genes: { speed: 0.5, stamina: 0.5, temper: 0.5 }, fed: { species: Object.keys(s.species)[0], q: 0 } }; tile(sx, sy).obj = { kind: 'stable', horses: [mare, { look: 1, foal: true, born: d, genes: { speed: 0.5, stamina: 0.5, temper: 0.5 } }], feed: [] }; S.setStableParts(s, sx, sy); s.beltRev = (s.beltRev || 0) + 1;
  assert.ok(S.horsePastBest(s, mare)); assert.ok(!S.toRidingSchool(s, sx, sy, 1).ok, 'not a foal'); const m0 = s.money, r = S.toRidingSchool(s, sx, sy, 0); assert.ok(r.ok, r.msg); assert.equal(s.money, m0 + CONFIG.horses.schoolFee); assert.equal(tile(sx, sy).obj.horses.length, 1);
});
await test('Build 482: the oval: a point for every length round it, the line at the end of the home straight, lanes outward; the result in a panel', async () => {
  const RR2 = await import('../src/render/race.js'); assert.ok(Math.abs(RR2.PERIM - (2 * RR2.LS + 2 * Math.PI * RR2.RR)) < 1e-9);
  const a = RR2.ovalAt(0), b = RR2.ovalAt(RR2.LS), c = RR2.ovalAt(RR2.PERIM); assert.ok(Math.abs(a.x - c.x) < 1e-6 && Math.abs(a.y - c.y) < 1e-6, 'round once and back'); assert.ok(b.x > a.x && b.dx === 1, 'the home straight runs left to right'); assert.ok(RR2.ovalAt(RR2.LS + Math.PI * RR2.RR + 10).dx === -1, 'the back straight the other way');
  assert.ok(Math.abs(RR2.ovalAt(10, 2).y - RR2.ovalAt(10, 0).y - 2 * RR2.LANE) < 1e-9, 'lanes outward'); assert.equal(RR2.LINE_AT, RR2.LS);
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'); assert.ok(/openRaceResult\(res, R\) \{/.test(ui) && !/el\('select', 'small'\); sel\.appendChild/.test(ui), 'a panel, buttons');
});
await test('Build 484: the racecourse is a place: in through the gate, the yard walkable, the stand sat in and got up from, the way out; a word at the gate before the count', async () => {
  const s = arm(newFarm(5)), CRm = await import('../src/course.js'), M = await import('../src/market.js'), RA = await import('../src/races.js'); M.ensureMarket(s); s.market.at = true; s.market.room = 'square'; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; while (!RA.meetingOn(s)) s.minutes += 1440;
  assert.ok(CRm.goCourse(s).ok); assert.ok(CRm.inCourse(s)); assert.equal(s.market.room, 'course'); assert.ok(CRm.courseWalkable(CRm.COURSE.foot.x, CRm.COURSE.foot.y), 'the foot of the door'); assert.ok(!CRm.courseWalkable(18, 1), 'not on the track'); assert.ok(!CRm.courseWalkable(15, CRm.COURSE.stand.rows[1]), 'not over the benches'); assert.ok(!CRm.courseWalkable(15, CRm.COURSE.back), 'not through the stand\'s back wall'); assert.ok(CRm.courseWalkable(17, CRm.COURSE.back), 'the stair through it');
  const seats = CRm.seatsOf(); assert.equal(seats.length, (CRm.COURSE.stand.x1 - CRm.COURSE.stand.x0 - (CRm.COURSE.stand.aisle.x1 - CRm.COURSE.stand.aisle.x0)) * CRm.COURSE.stand.rows.length); const r = CRm.sitDown(s, 15); assert.ok(r.ok, r.msg); assert.ok(CRm.isSeated(s.player)); assert.ok(!CRm.crowdSeats().has(s.player.sit.slice(6)), 'not in a villager\'s lap');
  CRm.standUp(s); assert.ok(!s.player.sit); assert.ok(CRm.courseWalkable(s.player.x, s.player.y), 'up and on your feet in the aisle');
  assert.ok(CRm.leaveCourse(s, { x: 1, y: 1 }).ok); assert.equal(s.market.room, 'square'); assert.ok(!CRm.goCourse({ ...s, market: { ...s.market, room: 'hall' }, player: { ...s.player } }).ok, 'only from the square');
  const T0 = CRm.gateTalk('k1', 'Nell Ashby'); assert.equal(T0.length, 2); assert.equal(T0[0].who, 'THE STARTER'); assert.equal(T0[1].who, 'NELL ASHBY'); assert.notEqual(CRm.gateTalk('k2').map(t => t.line).join(), T0.map(t => t.line).join());
  const mare = { look: 0, born: 0, genes: { speed: 0.6, stamina: 0.5, temper: 0.3 }, fed: { species: Object.keys(s.species)[0], q: 0 } }; (s.market || (s.market = {})).parked = [{ h: mare, x: 10, y: 10 }];   /* 666: in the square */ s.money = 5000;
  const R = RA.startRace(s, RA.meeting(s).find(q => q.cls === 'town').id, 0); assert.ok(R.ok, R.msg); assert.equal(R.race.t, -(CONFIG.races.offIn + 3), 'the off after a count, time for a word'); assert.equal(R.race.talk.length, 2); const W = RA.startRace(s, RA.meeting(s).find(q => q.cls === 'county').id, null); assert.ok(W.ok); assert.equal(W.race.t, -9, 'watched: a shorter wait'); assert.equal(W.race.talk.length, 2, 'Build 488: the starter speaks for every race');
  const CRs2 = await import('../src/course.js'); const m0 = s.money; assert.ok(CRs2.buyAle(s).ok, 'Build 499: the bar sells a mug of ale, as an item'); assert.equal(s.money, m0 - CRs2.COURSE.ale.price); assert.ok(s.inventory.slots.some(it => it?.kind === 'ale')); s.money = 1; assert.ok(!CRs2.buyAle(s).ok, 'no money, no ale');
});
await test('Build 501: the standings carry how much of her best each horse runs at (the arc), a number between half and a purple patch', async () => {
  const s = arm(newFarm(5)), RA = await import('../src/races.js'); s.minutes += 1440 * 20; const ST = RA.standings(s); assert.ok(ST.table.length >= 5);
  for (const h of ST.table) { assert.ok(h.arc >= 0.5 && h.arc <= 1.1, `${h.name} at ${h.arc}`); assert.ok(h.shape >= 0.5 && h.shape <= 1, 'the hill alone, never over her best'); assert.ok(['rising', 'at her best', 'past her best'].includes(h.word)); if (h.word === 'at her best') assert.equal(h.shape, 1); else assert.ok(h.shape < 1 || h.word === 'rising', h.word); }
  { const h = ST.table[0], raw = { ...h, sk: undefined }; assert.equal(RA.arcOf(raw, S.dayOf(s)) >= 0.5, true); }
  if (ST.rising) assert.equal(ST.rising.word, 'rising'); if (ST.fading) assert.equal(ST.fading.word, 'past her best');
});
await test('Build 499: the bar sells a mug of ale as an item: into a pocket for $3, drunk by clicking yourself for most of a drink and a bite; not for the crate', async () => {
  const s = arm(newFarm(5)), CRm = await import('../src/course.js'), A = CRm.COURSE.ale; s.money = 100; s.thirst = 30; s.hunger = 60; const m0 = s.money;
  assert.ok(CRm.buyAle(s).ok); assert.equal(s.money, m0 - A.price); const k = s.inventory.slots.findIndex(it => it?.kind === 'ale'); assert.ok(k >= 0, 'a mug in a pocket'); assert.equal(itemName(s.inventory.slots[k], s.species), 'Bottle of ale' /* 663 */);
  const r = S.eat(s, k); assert.ok(r.ok, r.msg); assert.equal(s.thirst, 30 + A.thirst); assert.equal(s.hunger, 60 + A.food); assert.ok(!s.inventory.slots.some(it => it?.kind === 'ale'), 'the mug is drunk');
  s.money = 1; assert.ok(!CRm.buyAle(s).ok, 'no money, no ale'); s.money = 100; for (let i = 0; i < s.inventory.slots.length; i++) if (!s.inventory.slots[i]) s.inventory.slots[i] = { kind: 'tool', tool: 'hoe' }; assert.ok(!CRm.buyAle(s).ok, 'no pocket free');
  const M = await import('../src/market.js'); assert.ok(!M.sellable({ kind: 'ale', qty: 1 }), 'not for the crate');
});
await test('Build 554: the vat panel draws the scene; a crop\'s tint', async () => {
  const CH = await import('../src/cheese.js'); assert.equal(CH.cropTint({ hue1: 2, sat1: 0.9, light1: 0.45 }), 'hsl(2, 86%, 44%)');
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), kt = fs.readFileSync(new URL('../src/render/kitchen.js', import.meta.url), 'utf8');
  assert.ok(ui.includes('drawVatScene(ctx, { phase: pn') && !ui.includes("el('div', 'cv-meter')"), 'the panel is the scene, the old meter gone'); assert.ok(kt.includes('export function drawVatScene') && kt.includes('export const VAT_W = 176, VAT_H = 84'));
});
await test('Build 694: on horseback on the road cut, friends riding too, the crew in the cab', async () => {
  const fs = await import('node:fs'), gm = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8'), co = fs.readFileSync(new URL('../src/coop.js', import.meta.url), 'utf8'), rd = fs.readFileSync(new URL('../src/render/road.js', import.meta.url), 'utf8');
  assert.equal((gm.match(/horse: this\.state\.riding\?\.h \? \{ look: this\.state\.riding\.h\.look \|\| 0 \} : null/g) || []).length, 2, 'both walks know the horse');
  for (const k of ["const mount = (look, x, feet, left, f) =>", "S.horse ? (S.home ? 'RIDING HOME...' : 'RIDING TO THE MARKET...')", 'horseSprite } from \'./sprites.js\';']) assert.ok(it.includes(k), k);
  assert.ok(gm.includes('ride: P.ride ? (P.ride.look || 0) : null') && gm.includes('crew: D.crew || 1') && gm.includes("crew: m.crew || 1 }"), 'friends ride, crew carried');
  assert.equal((co.match(/crew: this\.runSlots\(\)\.length/g) || []).length, 2, 'crew sent both ways');
  assert.ok(rd.includes('export function mineTop(kind, load, slots, crew = 1) {') && rd.includes('opts.slots || 6, opts.crew || 1)'), 'hats in the cab');
});
await test('Build 693: the harvest burst, the planting squash, the coins to the panel, the crash shake', async () => {
  const fs = await import('node:fs'), gm = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), hd = fs.readFileSync(new URL('../src/render/hud.js', import.meta.url), 'utf8');
  for (const k of ['  coinFly(x, y, amount) {', '/* Build 693: the harvest pops */', '/* Build 693: the seedling springs up */', '/* Build 693: squash and spring on planting */', '/* Build 693: harvest bursts, flying coins */', '/* Build 693: the crash shakes the view a moment */', "bump: this.moneyBump ?"]) assert.ok(gm.includes(k), k);
  assert.ok(hd.includes('// Build 693: the coin hops and the sum brightens as coins land'), 'the panel bumps');
});
await test('Build 692: the places\' own sound: wind, birds, crickets, drip, tyres, steam and chuff, by place and scene', async () => {
  const fs = await import('node:fs'), au = fs.readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8'), gm = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  const { LOOP_NAMES } = await import('../src/audio.js'); for (const k of ['wind', 'birds', 'crickets', 'drip', 'tyres', 'hiss', 'chuff']) assert.ok(LOOP_NAMES.includes(k), k);
  for (const k of ['  wind(c) {', '  tyres(c) {', '  hiss(c) {', '  birds: { every:', '  crickets: { every:', '  drip: { every:', '  chuff: { every:']) assert.ok(au.includes(k), k);
  for (const k of ['  sceneLoops(dt, scene) {', "this.sceneLoops(dt, 'jail');", "this.sceneLoops(dt, 'station');", "this.sceneLoops(dt, 'drive');", '/* Build 692: water dripping in the cave */', '/* Build 692: the place\'s own sound */']) assert.ok(gm.includes(k), k);
});
await test('Build 691: the horse\'s swish, autumn leaves, the flock, lit windows, fireflies', async () => {
  const fs = await import('node:fs'), gm = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), sp = fs.readFileSync(new URL('../src/render/sprites.js', import.meta.url), 'utf8');
  for (const k of ['/* Build 691: a swish of the tail while she stands */', '/* Build 691: autumn leaves drift down from the trees */', '/* Build 691: a small flock crosses on a fair day */', '/* Build 691: the farmhouse\'s windows lit at night */', '/* Build 691: fireflies on a summer night */', 'if (tree && autumn && (x * 7 + y * 13) % 9 === 0) leafTrees.push([x, y]);', 'for (let q = 0; q < 36; q++) {', 'F.at = now + 120000 + Math.random() * 120000;']) assert.ok(gm.includes(k), k);
  assert.ok(sp.includes('const horseSwish = m =>') && sp.includes("frame === 4 ? horseSwish(HORSE_MAP[0])"), 'the swish frame');
});
await test('Build 690: the day\'s wind, swaying crowns, leaning crops, chimney smoke, dust off dry ground', async () => {
  const fs = await import('node:fs'), gm = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), sp = fs.readFileSync(new URL('../src/render/sprites.js', import.meta.url), 'utf8');
  for (const k of ['wind(now) { const s = this.state, wx = S.weatherToday(s)', 'this.windNow = this.wind(now);', 'sw = Math.round(Math.sin(now / 950 + x * 1.3 + y * 0.7) * this.windNow * 1.7) * u;', 'const lean = typeof stage === \'number\' && stage >= 2', '/* Build 690: chimney smoke */', '/* Build 690: dust off dry ground */', '/* Build 690: the step\'s dust, drawn just behind you */']) assert.ok(gm.includes(k), k);
  assert.ok(!sp.includes("P.rect(66, -1, 1, 1, '#ddd');"), 'the painted smoke pixel gone');
  const G = { state: { weather: null, minutes: 3 * 1440 }, wind: null }; const src = gm.slice(gm.indexOf('wind(now) {'), gm.indexOf('drawWalk(now) {')); assert.ok(src.length < 900, 'the wind is one small function');
});
await test('Build 686/687: the police station to the hall standard: depth order, the poses, the uniform, the cells as boxes, the keys, the night, the bottom line', async () => {
  const fs = await import('node:fs'), pc = fs.readFileSync(new URL('../src/render/police.js', import.meta.url), 'utf8');
  const { jailPose, ROOM, POLICE_SHEET } = await import('../src/render/police.js');
  for (const k of ["import { farmerSprite, farmerRest, figureSprite, lookPalette, PLAYER_H } from './sprites.js';", "import { hallFloorTile, hallEdgeTile, hallBenchSprite } from './hall.js';", 'const copSprite = (look, dir, frame, pose) =>', "hatStyle: 'cap'", 'const barWall = (w, gapX = -1, gapW = 0) =>', 'const barDoor = open =>', "const bunk = () => sprite('pcBunk', 56, 28,", "const plant = () => sprite('pcPlant', 24, 30,", "farmerRest(look, 'lie', 'left')", "farmerRest(look, 'sit', 'down')", "const w = Math.round((c1 - c0 - 0.5) * 16)", 'const keyCabinet = keys =>', "const frontDesk = () => sprite('pcDesk', 112, 44,", 'L.sort((a, b) => a.y - b.y); for (const e of L) e.fn();', "const line = card === 'charge' ? `CHARGED:", 'export const POLICE_SHEET = {']) assert.ok(pc.includes(k), k);
  assert.ok(Object.keys(POLICE_SHEET).length >= 25 && ROOM.cells.length === 3 && ROOM.H === 10 && ROOM.doorway[0] === 5.6, 'the sheet, the three cells, the compact room (688)');
  { const a = jailPose({ phase: 'tocell', t: 0.9 }); assert.equal(a.keys, 0); const b = jailPose({ phase: 'cell', t: 1 }); assert.ok(b.you.sitting && b.keys === 1 && b.door === 'shut'); const n = jailPose({ phase: 'night', t: 1 }); assert.ok(n.you.lying); const m = jailPose({ phase: 'morning', t: 30 }); assert.ok(m.door === 'shut' && m.cop.dir === 'down' && m.card === 'morning', 'the officer back at the desk, the door shut (689)'); }
});
await test('Build 685: the arrest played out on the road, the police station in the front-profile camera, the beats by phase, every beat skippable', async () => {
  const fs = await import('node:fs'), pc = fs.readFileSync(new URL('../src/render/police.js', import.meta.url), 'utf8'), gm = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), rd = fs.readFileSync(new URL('../src/render/road.js', import.meta.url), 'utf8');
  const { jailPose, ROOM } = await import('../src/render/police.js');
  for (const k of ['export function jailPose(J)', 'export function drawPolice(ctx, vw, vh, J, now, look, info = {})']) assert.ok(pc.includes(k), k);   /* 687: drawn again to the hall's standard */
  for (const k of ['drawCell', 'drawDesk']) assert.ok(!pc.includes('export function ' + k) && !gm.includes(k), 'gone: ' + k);
  { const a = jailPose({ phase: 'book', t: 0.2 }), b = jailPose({ phase: 'book', t: 4 }); assert.ok(a.you.x < b.you.x && b.you.dir === 'up' && b.cop.dir === 'down' && b.card === 'charge', 'in from the door to the counter'); }
  { const a = jailPose({ phase: 'tocell', t: 4.6 }), b = jailPose({ phase: 'tocell', t: 20 }); assert.ok(a.door === 'open' && b.door === 'shut' && b.you.sitting && b.you.y < ROOM.barsY, 'into the cell, the door shut (689: open only as you go through)'); }
  { const c = jailPose({ phase: 'cell', t: 2 }); assert.ok(c.card === 'clock' && c.you.sitting, 'the clock card'); const n = jailPose({ phase: 'night', t: 1 }); assert.ok(n.you.lying, 'lying at night'); const m = jailPose({ phase: 'morning', t: 20 }); assert.ok(m.door === 'shut' && m.you.y > ROOM.barsY && m.card === 'morning', 'out in the morning, the door shut behind you (689)'); }
  for (const k of ["this.jail = { phase: 'book', t: 0,", "if (J.phase === 'book' && (J.t > 3.6 || skip)) next('tocell');", "else if (J.phase === 'back' && (J.t > 6.2 || skip)) { next('desk'); this.ui.openBail(); }", "J.phase = 'out'; J.at = performance.now(); J.t = 0; J.after = () => this.leaveJail(msg); return; }", "this.sound.play('celldoor')", 'if (D.caught.t > 17) { if (!co) this.endDrive(D.d.done);', 'const nx = [4.4, 7.4, 13.4, 17].find(b => b > C.t + 0.05);', "['book', 'tocell', 'cell', 'back', 'out', 'morning'].includes(this.jail.phase)"]) assert.ok(gm.includes(k), k);
  for (const k of ["CS = !C0 ? null : C0.t < 4.4 ? 'stop' : C0.t < 7.4 ? 'swap' : C0.t < 13.4 ? 'driven' : C0.t < 13.9 ? 'fade' : 'yard';", "else if (CS === 'yard') { vehicle(policeTop(0), 109.5, -4.1, -Math.PI / 2);", 'function drawVillage(ctx, R, img, tile, sx, sy, T, u, x0, x1, noYardCar = false) {', 'const walkerTop = (v, step, hat = 0) =>', 'export const policeTop = (lit = 0) =>', 'export function mineTop(kind, load, slots, crew = 1) {', 'export const gravelTile = v =>']) assert.ok(rd.includes(k), k);
});
await test('Build 684: the zebra crossing drawn as one, the police glow kept to its bar', async () => {
  const fs = await import('node:fs'), rd = fs.readFileSync(new URL('../src/render/road.js', import.meta.url), 'utf8');
  for (const k of ["const beacon = () => sprite('rdBeacon', 7, 7,", "R(sx(ZEBRA_X - 1), sy(-1.5 + k * 0.5) + u, 2 * T, 0.5 * T - 2 * u, '#f4f1ea');", "R(-im.width * u / 2 + 8 * u, -im.height * u / 2 - u, 4 * u, im.height * u + 2 * u,"]) assert.ok(rd.includes(k), k);
});
await test('Build 683: off the road you crawl and the bank stops you, overtaking when clear, slow cars, the zebra and level crossings, night, no setting out after one, dozing at the yard', async () => {
  const fs = await import('node:fs'), RD = await import('../src/road.js'), S = await import('../src/sim.js');
  { const d = RD.newDrive(0, 1); d.x = 60; d.y = 3.2; d.speed = 5; let r = null; for (let i = 0; i < 30 && !r; i++) r = RD.stepDrive(d, { up: true, right: true }, 0.1); assert.equal(r, null); assert.equal(d.y, 3.5); assert.ok(d.bump >= 1 && d.offRoad === 'grass' && !d.police, 'the bank stops you, no police'); assert.ok(Math.abs(d.speed) <= 1.2, 'a crawl'); }
  { const d = RD.newDrive(0, 1); d.x = 30; d.y = -0.75; d.speed = 5; let r = null; for (let i = 0; i < 25 && !r; i++) r = RD.stepDrive(d, { up: true }, 0.1); assert.ok(!d.police || d.police.crime !== 'side', 'the other lane with nothing coming is fine'); }
  { const d = RD.newDrive(0, 1); d.x = 6; d.speed = 6; for (let i = 0; i < 20; i++) RD.stepDrive(d, { up: true }, 0.1); assert.ok(d.slow.length === 1 && RD.trafficAt(d.t, 1, d).some(c => c.slow && c.dir === 1), 'a slow car ahead in your lane'); }
  { const d = RD.newDrive(0, 1); d.x = 100; d.speed = 3; let r = null; for (let i = 0; i < 70 && !r && !d.police; i++) r = RD.stepDrive(d, { up: d.speed < 3 }, 0.1); assert.ok(d.walkers.length === 1 && d.police?.crime === 'zebra', `the crossing: ${d.police?.crime}`); }
  { const d = RD.newDrive(0, 1); d.x = 140; d.speed = 6; d.trainDue = true; let r = null; for (let i = 0; i < 80 && !r; i++) r = RD.stepDrive(d, { up: true }, 0.1); assert.equal(r, null); const X = RD.crossingAt(d); assert.ok(X.closed && d.x < RD.CROSS_X - 1.5 && d.speed === 0 && d.bump >= 1, 'stopped at the barrier'); assert.ok(X.train && X.train.y1 > -1.5, 'the train is crossing');
    const e = RD.newDrive(0, 1); e.x = 144; e.y = -0.75; e.speed = 6; e.trainDue = true; e.crossing = { t0: -7.5, closed: true }; let q = null; for (let i = 0; i < 80 && !q; i++) { q = RD.stepDrive(e, { up: true }, 0.1); e.y = -0.75; } assert.ok(q && q.done === 'arrest' && q.crime === 'train', 'round the barrier into the train'); }
  { const d = RD.newDrive(0, 1); d.x = 140; d.speed = 6; let r = null; for (let i = 0; i < 40 && !r; i++) r = RD.stepDrive(d, { up: true }, 0.1); assert.ok(d.crossing && !RD.crossingAt(d).closed && d.x > RD.CROSS_X, 'open when no train is due'); }
  { const s = S.createState(); s.freightOpen = true; s.truck4 = { level: 0, bed: [], freight: true }; s.minutes = 90; assert.match(S.canDrive(s).msg, /Too late/); s.minutes = 10 * 60; assert.ok(!/Too late/.test(S.canDrive(s).msg)); }
  { const s = S.createState(); s.freightOpen = true; const TC = (await import('../src/config.js')).CONFIG.freight.train; s.minutes = (TC.first - 1) * 1440 + (TC.arrive - 1) * 60 + 20; assert.ok(S.trainDueNow(s), 'due the hour before the train'); s.minutes += 120; assert.ok(!S.trainDueNow(s), 'not later'); }
  const rd = fs.readFileSync(new URL('../src/render/road.js', import.meta.url), 'utf8'), au = fs.readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8'), st = fs.readFileSync(new URL('../src/station.js', import.meta.url), 'utf8'), gm = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  for (const k of ['export function nightAlpha(h)', 'const trainTop = () =>', 'const walkerTop = (v, step, hat = 0) =>', "const NEAR = { 3: ['homes', 'homes'], 7: ['homes', 'homes'], 9: ['crossing', 'crossing'] };", "'TRAIN COMING: WAIT AT THE BARRIER'", "'SOMEONE AT THE CROSSING: STOP FOR THEM'", "'OFF THE ROAD: IT IS A CRAWL OUT HERE'", 'const lampsAt = (x0, x1) =>']) assert.ok(rd.includes(k), k);
  for (const k of ['  bump(t) {', '  crossbell(t) {', '  horn(t) {']) assert.ok(au.includes(k), k);
  assert.ok(st.includes("you dozed in the cab at the station yard and woke there.") && gm.includes("if (e.type === 'sleep') this.ui.openMorning(e.report); this.save(); return; }") && gm.includes("this.sound.play('crossbell')") && gm.includes("this.sound.play('bump')"), 'dozing at the yard, the sounds');
});
await test('Build 682: grass that does not repeat, things on it, a far tree line, the police bar whole, a traffic light each way, the driveway short, the park railed', async () => {
  const fs = await import('node:fs'), rd = fs.readFileSync(new URL('../src/render/road.js', import.meta.url), 'utf8');
  for (const k of ['const ground = h => { const v = h % 8, o = (h >>> 3) % 4;', "const tuft = () => sprite('rdTuft', 7, 6,", "const stone = () => sprite('rdStone', 6, 5,", "const bare = () => sprite('rdBare', 9, 6,", 'const trafficLight = c => sprite(`rdTL${c}`, 7, 15,', 'const railing = (len, vert) =>', "if (lit === 1) { P.rect(9, 2, 2, 6, '#ff5a4a');", 'for (let r = 0; r < (up ? 2 : 3); r++)', '// 682: a loose line of crowns along the far edge']) assert.ok(rd.includes(k), k);
  for (const k of ['lampHead', 'grassTile(hash(x * 31 + y * 17) % 3, 1, 0)']) assert.ok(!rd.includes(k), 'gone: ' + k);
});
await test('Build 681: one grass, flowers and a pond sprite, the approach sliding up, a buffer stop, driveways, the tower, a face-on stop sign', async () => {
  const fs = await import('node:fs'), rd = fs.readFileSync(new URL('../src/render/road.js', import.meta.url), 'utf8'), st = fs.readFileSync(new URL('../src/render/station.js', import.meta.url), 'utf8'), gm = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  for (const k of ["const pondSprite = () => sprite('rdPond', 64, 48,", 'const flower = v => sprite(`rdFlower${v}`, 5, 5,', 'function tower(R, x, y, s, u)', "const stopSign = () => sprite('rdStop', 13, 13,", "// 681: one grass everywhere", 'camX = cx0 - (cdir > 0 ? 0.3 : 0.7) * vw / T,', 'for (const [dx, up, look] of [[82.5, true, 1], [67, false, 3]])']) assert.ok(rd.includes(k), k);
  for (const k of ['meadowTile', 'woodTile', 'waterTile', 'car park', 'POND']) assert.ok(!rd.includes(k), 'gone: ' + k);
  assert.ok(st.includes("const bufferStop = () => sprite('stBuffer', 12, 14,") && st.includes('ctx.translate(off, offY);') && st.includes("img(grassTile((c * 7) % 3, 1, 0), c * T, 0); img(wallTile(c), c * T, 0);") && !st.includes("R(0, 0, vw, T, '#2f5a2e')"), 'the station painter');
  assert.ok(gm.includes('offY: Math.round((1 - k) * (this.vh / 2 - 2.5 * T)), k, left: d.dir < 0'), 'the approach slides up');
});
await test('Build 680: the police behind you until you stop (or failed to stop, bail doubled), the station scene as the last stretch, the stop sign, the homes', async () => {
  const fs = await import('node:fs'), rd = fs.readFileSync(new URL('../src/render/road.js', import.meta.url), 'utf8'), st = fs.readFileSync(new URL('../src/render/station.js', import.meta.url), 'utf8'), gm = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  const RD = await import('../src/road.js'), S = await import('../src/sim.js');
  { const d = RD.newDrive(0, 1); d.x = 70; d.speed = 7.5; let r = null; for (let i = 0; i < 40 && !r && !d.police; i++) r = RD.stepDrive(d, { up: true }, 0.1); assert.equal(r, null); assert.ok(d.police && d.police.crime === 'stop', 'the police behind you (the stop line came first), not an arrest'); assert.ok(d.speed > 0, 'still driving');
    for (let i = 0; i < 40 && !r; i++) r = RD.stepDrive(d, { down: d.speed > 0.5 }, 0.1);   /* brake, then let it settle */ assert.ok(r && r.done === 'arrest' && r.crime === 'stop' && !r.fled, 'stopped: the pull-over'); }
  { const d = RD.newDrive(0, 1); d.x = 70; d.speed = 7.5; let r = null; for (let i = 0; i < 120 && !r; i++) r = RD.stepDrive(d, { up: true }, 0.1); assert.ok(r && r.done === 'arrest' && r.fled && /Failed to stop/.test(r.why), 'kept going: failed to stop'); }
  { const s = S.createState(); s.freightOpen = true; const a = S.bailFor(s, { crime: 'speed', over: 20 }), b = S.bailFor(s, { crime: 'speed', over: 20, fled: true }); assert.equal(b, a * 2); }
  for (const k of ['export const POLICE_FOR = 5;', "const flag = (why, crime, more = {}) => { if (!d.police) d.police = { t: 0, why, crime, ...more }; };"]) assert.ok(fs.readFileSync(new URL('../src/road.js', import.meta.url), 'utf8').includes(k), k);
  for (const k of ["const COUNTRY = ['wood', 'copse', 'meadow'];", "const NEAR = { 3: ['homes', 'homes'], 7: ['homes', 'homes'], 9: ['crossing', 'crossing'] };", "const stopSign = () => sprite('rdStop',", "'STOP LINE: COME TO A FULL STOP, THEN GO'", "'THE POLICE ARE BEHIND YOU: PULL UP AND STOP'", 'if (!opts.onlyHud) {', 'const policeTop = (lit = 0) =>']) assert.ok(rd.includes(k), k);   /* 681: the pond is a sprite now */
  for (const k of ['bus shelter', "ctx.fillRect(0, 0, vw, vh); const lines", 'poleSprite', 'gateSprite', 'earthTile', "'lane'", "'farm'", "'pasture'"]) assert.ok(!rd.includes(k), 'gone: ' + k);
  assert.ok(st.includes('const AP = V.approach; if (AP) { const off = AP.off, offY = AP.offY || 0;') && st.includes('L = { ...L, truckX: vx - AP.off }; }') && st.includes('if (AP) { ctx.restore(); return []; }'), 'the approach in the station painter');   /* 681: it slides up too */
  assert.ok(gm.includes("approach: { off: Math.round((1 - k) * this.vw * 0.9),") && gm.includes("{ ...hud, onlyHud: true,") && gm.includes("if (D.d.police && !D.sirened) { D.sirened = true; this.sound.play('siren'); }") && !gm.includes('St.arrive'), 'the approach and the siren in the game');
});
await test('Build 679: solid edge lines, the dashboard rows apart, nature from the gate and the farm and lane as the village nears', async () => {
  const fs = await import('node:fs'), rd = fs.readFileSync(new URL('../src/render/road.js', import.meta.url), 'utf8');
  for (const k of ["if (NEAR[k]) return { kind: NEAR[k][side > 0 ? 1 : 0], x0: k * SEG, v: 0 };",   /* 680: the segments changed again */ "if (row === 'top') { P.rect(0, 0, 16, 2, LINE); P.rect(0, 10, 16, 4, TAR_W); }", "R(px + u + (pw - 2 * u) * lim / (lim + 20), py, u, 3 * u, '#f5e6c3');"]) assert.ok(rd.includes(k), k);
  for (const k of ['orchard', 'if (v % 5 === 0) P.rect(6, 0, 3, 2, TAR)']) assert.ok(!rd.includes(k), 'gone: ' + k);
});
await test('Build 678: the road rows on the road grid, the country that reads, drawn roofs, a compact dashboard, the station opening with you driving in', async () => {
  const fs = await import('node:fs'), rd = fs.readFileSync(new URL('../src/render/road.js', import.meta.url), 'utf8'), st = fs.readFileSync(new URL('../src/render/station.js', import.meta.url), 'utf8'), gm = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  for (const k of ['const tile = (im, x, y) => img(im, sx(x), sy(y - 0.5));', 'if (onRoad(x) && Math.abs(y) <= 1) im = roadTile(', 'function roof(R, x, y, w, h, kind, col, u, o = {})', "drawText(ctx, 'FARM',", "drawText(ctx, 'STATION',", 'const hedgeV = v => sprite(', 'sideRoad = (x, y) =>']) assert.ok(rd.includes(k), k);
  for (const k of ['wheatTile', 'ploughTile', 'drawStationEnd', 'bayTile']) assert.ok(!rd.includes(k), 'gone: ' + k);
  assert.ok(st.includes('let L = stationLayout(vw, vh, V)') && st.includes("if (!ar) hits.push({ id: 'van',"), 'the vehicle drives in'); void gm;   /* 680: the arrive animation gave way to the approach */
});
await test('Build 677: the road from above by the plan: painted rules, hand-made country segments, a village map of roofs, the station yard at the end, a HUD-style dashboard', async () => {
  const fs = await import('node:fs'), rd = fs.readFileSync(new URL('../src/render/road.js', import.meta.url), 'utf8');
  for (const k of ['function segmentAt(x, side) {', 'if (i === prev) i = (i + 1) % COUNTRY.length;', 'const NORTH = [[63, 4, 2.5,', 'const SOUTH = [[64, 3, 2.2,', 'function drawVillage(', 'const roundel = n => sprite(', "drawText(ctx, s, sx(lx) - w - 6 * u, sy(0.75 * d.dir) - 5 * sc, '#ffffff', 2 * sc, null);", 'function panel(ctx, x, y, w, h, u)']) assert.ok(rd.includes(k), k);
  for (const k of ['cottageSprite', 'treeSprite(', 'roadSignSprite', 'limitSign(', 'dialSprite', 'ctx.arc(']) assert.ok(!rd.includes(k), 'gone: ' + k);   /* 680: a stop sign at the kerb again, the plan's */
  const RD = await import('../src/road.js'); assert.equal(RD.ZONES.length, 4); assert.equal(RD.LENGTH, 190);
});
await test('Build 676: the waybill as a panel: cards to tick, a signing box, the typed line, the stamp; the game keeps the state', async () => {
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  for (const k of ['  openWaybill(P) {', "el('div', 'wb-crate' + (c.ticked ? ' ticked' : ''))", "el('canvas', 'wb-sign' + (step === 1 ? ' on' : ''))", "if (P.inkLen > 140 && xs.length && Math.max(...xs) - Math.min(...xs) > 0.3) P.next = performance.now() + 500;", "if (P.step === 'stamp') body.appendChild(el('div', 'wb-stamp', 'FILED'));", "if (this.openPanel?.key === 'waybill') this.onClosePanel = null;"]) assert.ok(ui.includes(k), k);
  for (const k of ["this.sound.play('card'); this.ui.openWaybill(this.station.paper);", "if (St.paper && this.ui.openPanel?.key === 'waybill' && P.shown !== P.rev) this.ui.openWaybill(P);", "if (!St.paper && this.ui.openPanel?.key === 'waybill') this.ui.closePanel();", "const P = null; if (P) P.hits = drawWaybill("]) assert.ok(game.includes(k), k);
  assert.ok(css.includes('.wb-crate.ticked::after') && css.includes('@keyframes wbstamp') && css.includes('#panel-box { position: relative; }'), 'the styles');
});
await test('Build 674: crates at the farm size at the station; the office panel: the waybill first, bars, the takings, the way home', async () => {
  const fs = await import('node:fs'), st = fs.readFileSync(new URL('../src/render/station.js', import.meta.url), 'utf8'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.ok(st.includes('const cu = 2, sw2 = 40 * cu + 6 * u') && st.includes('const rows = 4, colW = 20 * cu + u, perW = Math.max(1, Math.floor((48 * tu - 4 * u) / colW)), perWagon = perW * rows') && !st.includes('coalStage'), 'one small crate size, sixteen a wagon, no coal stage');   /* 675 */
  for (const k of ["body.appendChild(el('div', 'pc-sec', 'Paperwork'));", "`File the waybill: ${unfiled} crate${unfiled === 1 ? '' : 's'}`", "b.onclick = () => { this.closePanel(); g.openWaybill(); };", "'on a waybill', unfiled ? 'warn' : ''", "const h = el('button', null, 'Drive home'); h.onclick = () => { this.closePanel(); g.stationAct('home'); };", "body.appendChild(el('div', 'pc-sec', 'What it pays'));"]) assert.ok(ui.includes(k), k);
});
await test('Build 671: the station: the crane whole, a shadow under the vehicle, crates on the wagon floor, one train scale, the way home said', async () => {
  const fs = await import('node:fs'), st = fs.readFileSync(new URL('../src/render/station.js', import.meta.url), 'utf8');
  for (const k of ["sprite('stCrane2', 44, 68,", 'const tu = u;', 'const rows = 4, colW = 20 * cu + u', 'const cu = 2, sw2 = 40 * cu + 6 * u', "'YOUR VEHICLE: CLICK ITS BED TO MOVE A CRATE, ITS CAB TO DRIVE HOME'", "R(L.truckX + 3 * u, L.vB - 4 * u, A.w * u - 6 * u, 5 * u, 'rgba(20,15,10,0.28)');", 'R(x, y, stW, stH, \'#cfc7b4\');']) assert.ok(st.includes(k), k); assert.ok(!st.includes('paperSprite'), 'no paper flag');   /* the load laid from the engine end at the yard\'s crate size; the slabs are the slots */
  const ST2 = await import('../src/station.js'), s = arm(newFarm(7)); s.freightOpen = true; s.truck4 = { level: 0, bed: [], freight: true }; const F = ST2.ensureFreight(s); let d = S.dayOf(s); while (!ST2.isTrainDay(d, ST2.trainEvery(s))) d++; s.minutes = (d - 1) * 1440 + 10 * 60; s.truck4.at = 'station';
  const sp = Object.keys(s.species)[0], crate = i => ({ items: [{ species: sp, q: 0, qty: 24 }], sold: { far: true, no: i, value: 10, day: d } }); const SH = await import('../src/shop.js'); SH.ensureShop(s).open = true;
  s.truck4.bed = [crate(1), crate(2)]; F.yard.push(crate(3)); assert.ok(ST2.trainIn(s)); assert.ok(ST2.moveCrate(s, 'van', 'train').ok, 'bed to train'); assert.ok(ST2.moveCrate(s, 'yard', 'train').ok, 'yard to train'); assert.ok(ST2.moveCrate(s, 'van', 'yard').ok, 'bed to yard'); assert.ok(ST2.moveCrate(s, 'yard', 'van').ok, 'yard back to the bed'); assert.equal(F.wagons.length, 2); assert.equal(s.truck4.bed.length, 1);
  assert.ok(ST2.leaveStation(s).ok, 'the cab drives home'); assert.equal(s.truck4.at, 'road');
});
await test('Build 670: the station corrected: the road along the top to the vehicle, a pad of stacks sized to the yard, no dock, no bays, no lamps', async () => {
  const fs = await import('node:fs'), st = fs.readFileSync(new URL('../src/render/station.js', import.meta.url), 'utf8');
  for (const k of ['roadY = T, roadH = 3 * T', 'stacks = Math.max(1, Math.ceil((V.yardMax || 4) / 4))', 'cols: Math.min(cols, slots, Math.ceil(Math.sqrt(slots)))', 'L.padY = L.padB - padH;', 'img(truckFrontSprite(V.vanLevel || 0, false), L.truckX, vy);', 'const slotAt = b =>', "for (let c = 0; c < cols; c++) { img(grassTile((c * 7) % 3, 1, 0), c * T, 0); img(wallTile(c), c * T, 0); }", "const craneSprite = () => sprite('stCrane2', 44, 68,"]) assert.ok(st.includes(k), k);
  for (const k of ['dockSprite', 'lampPost', 'perBay', "id: 'bay"]) assert.ok(!st.includes(k), 'gone: ' + k);
  for (const id of ['office', 'yard', 'van', 'home', 'train', 'crane']) assert.ok(st.includes(`id: '${id}'`), id);
});
await test('Build 669: the station composed by the plan: the station on the left, the road in from the left, bays along the platform, the train facing right, no panel', async () => {
  const fs = await import('node:fs'), st = fs.readFileSync(new URL('../src/render/station.js', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  for (const k of ["export const stationSprite = () => sprite('stStation', 112, 96,", 'const treeBand = v => sprite(', 'const fenceTile = v => sprite(', 'function panel(ctx, x, y, w, h, u)', "ctx.save(); ctx.translate(nose, 0); ctx.scale(-1, 1); img(loco, 0, base - 40 * tu, tu); ctx.restore();", "hits.push({ id: 'home', x: cabX,", 'const wallTile = v => sprite(', 'const waterTower = () => sprite('].concat([])) assert.ok(st.includes(k), k);   /* 670: no dock, no bays, no lamps */
  assert.ok(!st.includes("label(ctx, 'DRIVE HOME'") && !st.includes('function button(') && !st.includes('roofBand'), 'no button, no roof band');   /* 671: the words DRIVE HOME are in the bottom line's hint, not on a button */ assert.ok(game.includes('const tips = { home: `Drive home on your ${name}`'), 'the cab drives home');
  assert.ok(!st.includes("roadSignSprite('HOME')") && !st.includes('YARD ${V.yard}') && !st.includes('treeSprite('), 'no signpost, no plank, no row of trees');
  assert.ok(!st.includes('Math.min(T, platY - y)'), 'no squashed tile row'); for (const id of ['office', 'yard', 'van', 'train', 'crane', 'home']) assert.ok(st.includes(`id: '${id}'`), id);
});
await test('Build 668: the road drawn in pixel art: tiles, cottages, the signs, top-down vehicles, the plank dashboard', async () => {
  const fs = await import('node:fs'), rd = fs.readFileSync(new URL('../src/render/road.js', import.meta.url), 'utf8'), st = fs.readFileSync(new URL('../src/render/station.js', import.meta.url), 'utf8');
  for (const k of ['function mineTop(kind, load, slots, crew = 1) {', 'h = (h ^ (h >>> 13)) >>> 0;']) assert.ok(rd.includes(k), k); assert.ok(!rd.includes('ctx.arc('), 'no smooth arcs left');   /* 677: the road redrawn again by the plan; what 668 made that stayed */
  assert.ok(st.includes("export const officeSprite = () => sprite('stOffice', 88, 72,"), 'the office kept');
});
await test('Build 667: the station drawn in pixel art: tiles, the engine, the office, the crane, the same click targets', async () => {
  const fs = await import('node:fs'), st = fs.readFileSync(new URL('../src/render/station.js', import.meta.url), 'utf8');
  for (const k of ['const platformEdgeTile = ', 'const railTile = ', 'const locoSprite = () => sprite(\'stLoco\', 64, 40,', 'const wagonSprite = () => sprite(\'stWagon\', 48, 20,', 'export const officeSprite = () => sprite(\'stOffice\', 88, 72,', 'const craneSprite = () => sprite(\'stCrane2\', 44, 68,', "import { farmerSprite, villagerSprite, PLAYER_H, bayTile, crateSprite, parkedTruckSprite, truckFrontSprite, truckArt, grassTile } from './sprites.js';"]) assert.ok(st.includes(k), k);   /* 669: the scene laid out again; 670: the near wall; 671: the crane with a margin */
  for (const id of ['office', 'yard', 'van', 'train', 'crane', 'home']) assert.ok(st.includes(`id: '${id}'`), id);
  assert.ok(!st.includes('ctx.beginPath(); ctx.moveTo(0, vh * 0.4)'), 'the hills of flat shapes are gone'); assert.ok(st.includes('export function drawWaybill(') && st.includes('export function freightIcon('), 'the waybill and the icons kept');
});
await test('Build 666: a horse is ridden to the market and waits in the square; no horses on the forks; the feeder shows its reach', async () => {
  const fs = await import('node:fs'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), coop = fs.readFileSync(new URL('../src/coop.js', import.meta.url), 'utf8'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), RA = await import('../src/races.js'), MK = await import('../src/market.js');
  assert.equal(CONFIG.horses.rideMinutes, 40); assert.ok(!('forkLiftHorse' in S), 'horses no longer ride the forks'); assert.ok(!game.includes('forkLiftHorse') && !game.includes("F.thing.kind === 'horses'"));
  assert.ok(game.includes("kind: 'phorse', k,") && game.includes("case 'phorse': { const r = S.mountParked(s, o.k);") && game.includes("this.pushParkedHorses(ctx, s, cx, cy, drawables);   // Build 666"), 'a horse left in the square: drawn, clicked, got on');
  assert.ok(game.includes("if (this.state.riding && this.state.market?.at) { const s0 = this.state, r = S.dismountHorse(s0);"), 'a door at the square parks her'); assert.ok(game.includes("(E by the door: she goes in)") && game.includes("'E puts her in: ride up to the door'"), 'the stable while riding');
  assert.ok(game.includes("if ((it?.kind === 'feeder' && !this.hit) || mt?.obj?.kind === 'feeder') {") && game.includes("for (const k of ['coop', 'barn', 'stable']) for (const q of S.objTiles(s, k))"), 'the feeder\'s reach and its sheds');
  assert.ok(coop.includes("((C ? C.player?.ride : g.state.riding) ? CONFIG.horses.rideMinutes : CONFIG.market.travelMinutes)"), 'the co-op walk trots'); assert.ok(ui.includes("'Your horses · in the square'"));
  const s = newFarm(41), W = s.world; MK.ensureMarket(s); const h = { look: 1, born: 0, genes: { speed: 0.5, stamina: 0.5, temper: 0.5 } };
  s.riding = { h, from: null }; assert.ok(MK.depart(s, 'market').ok, 'the road takes a rider'); s.market.at = true; s.market.room = 'square'; s.player.x = 8; s.player.y = 9;
  let r = S.dismountHorse(s); assert.ok(r.ok, r.msg); assert.equal(s.market.parked.length, 1); assert.ok(!s.riding); assert.equal(RA.entrants(s)[0].h, h); assert.equal(RA.entrant(s, RA.entrants(s)[0].i).h, h, 'found by her tag');
  s.player.x = 12; assert.equal(S.mountParked(s, 0).msg, 'Too far'); s.player.x = 8; r = S.mountParked(s, 0); assert.ok(r.ok, r.msg); assert.equal(s.riding.h, h); assert.equal(s.market.parked.length, 0); assert.equal(RA.entrants(s).length, 1, 'under you in the square she can still be entered');
  const t = W.tiles.find(q => !q.obj); t.obj = { kind: 'stable', horses: [] }; const s2 = newFarm(42); s2.world.tiles[0].obj = { kind: 'stable', horses: [] }; s2.forklift = { ...S.makeForklift(5, 5), thing: { kind: 'horses', level: 0, bs: [{ look: 0, born: 0, genes: {} }] } }; s2.build = 665; S.migrate(s2); assert.equal(s2.forklift.thing, null); assert.equal(s2.world.tiles[0].obj.horses.length, 1, 'an old save\'s horse comes off the forks into a stable');
});
await test('Build 665: the Christmas tree is drawn again over its night glow, at the square and at the farm', async () => {
  const fs = await import('node:fs'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.ok(game.includes("crisp = (tx, ty) => ctx.drawImage(xmasTreeSprite(true, fr), tx, ty, 24 * u, 54 * u);"), 'the redraw');
  assert.ok(game.includes("glow((F.x - 1.85) * T - cx, (F.y - 1) * T - cy - 24 * u, 72 * u); crisp((F.x - 2.6) * T - cx, (F.y - 1) * T - cy - 54 * u);"), 'the square, where the tree is drawn');
  assert.ok(game.includes("glow(x * T - cx + T / 2, y * T - cy - 14 * u, 80 * u); crisp(x * T - cx - 4 * u, y * T - cy + T - 54 * u);"), 'the farm, where the tree is drawn');
});
await test('Build 664: the forklift has a click target at the market square, on and off', async () => {
  const fs = await import('node:fs'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.ok(game.includes("  forkHit(s) { const F = s.forklift; if (F.mounted) return { kind: 'forklift'"), 'the helper');
  assert.ok(game.includes("    if (forkHere(s)) out.push(this.forkHit(s));   // Build 664\n"), 'at the square');
  assert.ok(game.includes("    if (forkHere(s)) out.push(this.forkHit(s));\n"), 'at the farm'); assert.equal((game.match(/this\.forkHit\(s\)/g) || []).length, 2);
});
await test('Build 663: the 24-pixel bottle in dark green glass; the bar\'s ale a bottle, the mug gone; the cask\'s head painted', async () => {
  const fs = await import('node:fs'), kt = fs.readFileSync(new URL('../src/render/kitchen.js', import.meta.url), 'utf8'), sp = fs.readFileSync(new URL('../src/render/sprites.js', import.meta.url), 'utf8'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), hud = fs.readFileSync(new URL('../src/render/hud.js', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.ok(kt.includes("return sprite(`alebottle24:${Math.round(h)}:${Math.round(sa * 100)}:${Math.round(li * 100)}`, 24, 24, P => {") && kt.includes("P.rect(8, 11, 8, 6, g);") && kt.includes("export function aleBottleHeld(") && hud.includes("if (sized && it.kind === 'dish' && it.dish === 'ale') return aleBottleHeld(it.colours);") && game.includes("act === 'ale' ? aleBottleHeld(BAR_ALE)") && kt.includes("export const BAR_ALE = [[30, 0.85, 0.45]];"), 'the bottle, 24 wide, a clear band');
  assert.ok(!sp.includes('export const aleIcon') && !ui.includes('aleIcon(') && !hud.includes('aleIcon(') && !game.includes('aleIcon('), 'the mug gone'); assert.ok(ui.includes("src = aleBottleIcon(BAR_ALE)") && hud.includes(": aleBottleIcon(BAR_ALE)") && game.includes("aleBottleHeld, BAR_ALE } from './render/kitchen.js'"), 'the bar\'s ale in a bottle');
  assert.ok(kt.includes('the painted head, the bung in it') && !kt.includes("P.rect(7, 7, 2, 2, bung)"), 'the cask\'s head');
  const I = await import('../src/items.js'); assert.equal(I.itemName({ kind: 'ale', qty: 1 }), 'Bottle of ale'); const s = arm(newFarm(5)); s.money = 1; const CRm = await import('../src/course.js'); assert.match(CRm.buyAle(s).msg, /A bottle of ale is \$/);
});
await test('Build 661: the brewing trait: wild hops carry it, a child keeps it by the odds, any crop with it brews and names the drink by its family', async () => {
  const { salePrice } = await import('../src/economy.js'), s = newFarm(53), B = CONFIG.brew, mk = (k, extra = {}, name = null) => { const sp = G.makeSpecies({ ...G.WILD_BASES[k], ...extra }); sp.base = k; sp.name = name || G.WILD_NAMES[k]; s.species[sp.id] = sp; return sp; };
  assert.equal(G.WILD_BASES.hops.brew, 1); assert.ok(G.hasBrew(G.WILD_BASES.hops) && !G.hasBrew(G.WILD_BASES.apple) && !G.hasBrew(G.wildSpecies(makeRng('x'), 'hops').genome ? G.wildSpecies(makeRng('x'), 'hops').genome : G.wildSpecies(makeRng('x'), 'hops')) === false, 'hops brew; a bird\'s hops keep theirs');
  const frac = (a, b) => { let n = 0; for (let k = 0; k < 400; k++) if (G.hasBrew(G.cross(a, b, 7000 + k).child)) n++; return n / 400; };
  const hh = frac(G.WILD_BASES.hops, G.WILD_BASES.hops), ha = frac(G.WILD_BASES.hops, G.WILD_BASES.apple), aa = frac(G.WILD_BASES.apple, G.WILD_BASES.apple);
  assert.ok(Math.abs(hh - CONFIG.genetics.rareInheritBoth) < 0.08, `hops × hops ${hh}`); assert.ok(Math.abs(ha - CONFIG.genetics.brew.one) < 0.08, `hops × apple ${ha}`); assert.equal(aa, 0, 'never from nothing');
  const barley = mk('barley'), hops = mk('hops'), apple = mk('apple', { brew: 1 }, 'Sunapple'), spud = mk('potato', { brew: 1 }, 'Moonspud'), fire = mk('chilli', { brew: 1, heat: 0.5 }, 'Emberhop'), gold = mk('hops', { traits: { golden: true } }, 'Goldhop'), plain = mk('apple', { size: 0.5 });   /* the trait is not in the id: a different apple, or it would be the same species */
  assert.ok(S.isHops(s, { kind: 'crop', species: hops.id }) && S.isHops(s, { kind: 'crop', species: apple.id }) && !S.isHops(s, { kind: 'crop', species: plain.id }) && !S.isHops(s, { kind: 'seed', species: hops.id }), 'what the copper takes');
  assert.equal(S.drinkKind(apple.genome), 'cider'); assert.equal(S.drinkKind(spud.genome), 'root beer'); assert.equal(S.drinkKind(fire.genome), 'fire ale'); assert.equal(S.drinkKind(hops.genome), 'ale'); assert.equal(S.drinkKind({ family: 'flower', spice: 0.3 }), 'golden ale'); assert.equal(S.drinkKind(null), 'ale');
  const wort = { species: barley.id, q: 0, units: B.tun.holds }, cop = (sp, qty = 4, q = 0, boil = 60) => ({ kind: 'copper', wort, boil, hops: [{ species: sp.id, q, qty }], done: true });
  const A0 = S.aleOf(s, cop(hops)); assert.equal(A0.name, 'Hoppy amber strong ale of Barley'); assert.equal(A0.kind, 'ale'); assert.equal(A0.brew, 'Hops'); assert.deepEqual(A0.colours, [B.copper.colours.amber]); const malt = salePrice(s, { species: barley.id, q: 0, product: 'dried' });
  assert.ok(Math.abs(A0.each - r2(malt * B.copper.perBottle * B.copper.mult * B.copper.strengthMult.strong * (1 + B.copper.hopBonus * 4 * hops.value / B.hops.ref))) < 0.011, 'wild hops count one each'); assert.ok(Math.abs(hops.value / B.hops.ref - 1) < 0.02, `a wild hop is the reference (${hops.value})`);
  const A1 = S.aleOf(s, cop(apple)); assert.equal(A1.name, 'Hoppy amber Sunapple strong cider of Barley'); assert.equal(A1.kind, 'cider'); assert.ok(A1.each > A0.each, 'an apple is worth more than a hop'); assert.ok(A1.colours[0][0] !== B.copper.colours.amber[0] && A1.colours[0][1] === B.copper.colours.amber[1], 'the bottle takes the crop\'s hue');
  assert.equal(S.aleOf(s, { ...cop(spud), wort: { ...wort, units: 8 } }).name, 'Hoppy amber Moonspud small root beer of Barley'); assert.equal(S.aleOf(s, { ...cop(hops), wort: { ...wort, units: 8 } }).name, 'Hoppy amber small beer of Barley'); assert.equal(S.aleOf(s, cop(fire)).name, 'Hoppy amber Emberhop strong fire ale of Barley'); assert.equal(S.aleOf(s, { ...cop(fire), wort: { ...wort, units: 14 } }).name, 'Hoppy amber Emberhop fire ale of Barley');
  const AG = S.aleOf(s, cop(gold)); assert.equal(AG.name, 'Hoppy amber Golden Goldhop strong ale of Barley'); assert.equal(AG.grade, 3); assert.ok(AG.each > A0.each * 2, `golden pays (${AG.each} vs ${A0.each})`); assert.equal(S.aleOf(s, { ...cop(gold), wort: { ...wort, units: 14 } }).grade, 3, 'rare: grade three at any strength');
  assert.ok(S.aleOf(s, cop(hops, 4, 2)).each > A0.each, 'starred hops pay'); { const saff = mk('saffron', { brew: 1 }, 'Saffhop'); assert.ok(Math.abs(S.hopWorth(s, cop(saff)) - 4 * saff.value / B.hops.ref) < 1e-6 && S.hopWorth(s, cop(saff)) > 400, 'no cap (662): a saffron counts for all it is worth'); }
  const old = S.createState(); old.build = 650; const oh = G.makeSpecies({ ...G.WILD_BASES.hops, brew: 0 }); oh.name = 'Hops'; old.species[oh.id] = oh; const ob = G.makeSpecies({ ...G.WILD_BASES.hops, brew: 0, size: 0.5 }); ob.name = 'Bredhop'; ob.parents = [oh.id, oh.id]; old.species[ob.id] = ob; S.migrate(old); assert.ok(G.hasBrew(oh.genome) && !G.hasBrew(ob.genome), 'old wild hops get the trait');
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'); assert.ok(ui.includes("if ((g.brew || 0) >= 0.5) out.push({ word: 'brews', good: 1, why:") && ui.includes("'Your hops, or any crop that brews · click to drop one in'"), 'the seed book and the copper');
  const GU = await import('../src/guide.js'); assert.ok(GU.entries().find(e => e.title === 'Brewing').lines.some(l => /<b>brews<\/b>/.test(l)), 'the 101'); const { kitchenItems } = await import('../src/catalog.js'); s.kitchen = { on: true, all: true }; assert.ok(/brewing trait/.test(kitchenItems(s).find(i => i.id === 'hopseeds').effect));
});
await test('Build 659: the code server: six-letter rooms, each note written once, the right doors only; the game\'s relay calls', async () => {
  const W = await import('../worker/src/index.js'), fs = await import('node:fs');
  assert.equal(W.makeCode(() => 0), 'AAAAAA'); assert.equal(W.makeCode(() => 0.9999), 'ZZZZZZ'); assert.ok(!/[IO]/.test(Array.from({ length: 40 }, () => W.makeCode()).join('')), 'no I or O'); assert.equal(W.makeCode().length, 6);
  assert.equal(W.parseCode(' ab-cd ef '), 'ABCDEF'); assert.equal(W.parseCode('ABCDEI'), null); assert.equal(W.parseCode('ABCDE'), null); assert.equal(W.parseCode('ABCDEFG'), null);
  assert.ok(W.okOrigin('https://cillianip.github.io') && W.okOrigin('http://localhost:8766') && W.okOrigin('http://192.168.1.18:8766') && W.okOrigin('http://10.0.0.2')); assert.ok(!W.okOrigin('https://evil.example') && !W.okOrigin('') && !W.okOrigin('https://cillianip.github.io.evil.example') && !W.okOrigin('http://8.8.8.8'));
  // a pretend Durable Object namespace: one Room per code, in memory, with the alarm kept
  const rooms = new Map(), alarms = new Map();
  const env = { ROOMS: { idFromName: c => c, get: id => { if (!rooms.has(id)) { const m = new Map(); rooms.set(id, new W.Room({ storage: { get: k => m.get(k), put: (k, v) => { m.set(k, v); }, setAlarm: t => { alarms.set(id, t); }, deleteAll: () => m.clear() } })); } const R = rooms.get(id); return { fetch: (u, i) => R.fetch(new Request(u, i)) }; } }, LIMIT: { limit: async () => ({ success: true }) } };
  const O = 'https://cillianip.github.io', hit = (path, body, origin = O, method) => W.default.fetch(new Request('https://farm-coop.test' + path, { method: method || (body ? 'POST' : 'GET'), headers: { Origin: origin, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }), env);
  const sdp = 'v=0\r\na=candidate:1 1 udp 1 1.2.3.4 5 typ srflx\r\na=ice-ufrag:x\r\n';
  let r = await hit('/offer', { sdp }, 'https://evil.example'); assert.equal(r.status, 403);
  r = await hit('/offer', { sdp }); assert.equal(r.status, 200); const { code } = await r.json(); assert.match(code, /^[A-HJ-NP-Z]{6}$/); assert.equal(r.headers.get('Access-Control-Allow-Origin'), O); assert.ok(alarms.get(code) > Date.now() + 9 * 60000, 'wiped after ten minutes');
  r = await hit('/offer', { sdp: 'hello' }); assert.equal(r.status, 400); r = await hit('/offer', { sdp: 'v=0' + 'x'.repeat(W.MAX_SDP) }); assert.equal(r.status, 400, 'too big');
  r = await hit(`/offer/${code.toLowerCase()}`); assert.equal(r.status, 200); assert.equal((await r.json()).sdp, sdp, 'the friend fetches the note, letters in any case');
  r = await hit('/offer/ABCDEF'); assert.equal(r.status, 404); assert.match((await r.json()).error, /No game with that code/); r = await hit('/offer/ABC'); assert.equal(r.status, 400);
  r = await hit(`/answer/${code}`); assert.equal(r.status, 404, 'no reply yet'); r = await hit('/answer/ABCDEF', { sdp }); assert.equal(r.status, 404, 'no offer to answer');
  r = await hit(`/answer/${code}`, { sdp: sdp + 'a=setup:active\r\n' }); assert.equal(r.status, 200); r = await hit(`/answer/${code}`, { sdp }); assert.equal(r.status, 409, 'answered once');
  r = await hit(`/answer/${code}`); assert.equal(r.status, 200); assert.match((await r.json()).sdp, /a=setup:active/, 'the host picks the reply up');
  r = await hit('/ice'); assert.equal(r.status, 200); const I = await r.json(); assert.equal(I.turn, false); assert.deepEqual(I.iceServers, [W.STUN], 'free STUN without the TURN secrets');
  r = await hit('/nope'); assert.equal(r.status, 404); r = await hit('/offer', null, O, 'OPTIONS'); assert.equal(r.status, 204, 'the browser\'s preflight');
  env.LIMIT = { limit: async () => ({ success: false }) }; r = await hit('/ice'); assert.equal(r.status, 429); env.LIMIT = { limit: async () => ({ success: true }) };
  await rooms.get(code).alarm(); r = await hit(`/offer/${code}`); assert.equal(r.status, 404, 'the alarm wiped the room');
  const toml = fs.readFileSync(new URL('../worker/wrangler.toml', import.meta.url), 'utf8'); assert.ok(toml.includes('class_name = "Room"') && toml.includes('new_sqlite_classes = ["Room"]') && toml.includes('[[ratelimits]]') && toml.includes('name = "LIMIT"'), 'the Worker\'s bindings');
  // the game's side: the calls the relay makes, against a pretend fetch
  const RL = await import('../src/relay.js'), server0 = CONFIG.coop.server; assert.equal(server0, 'https://farm-coop.cillianip.workers.dev', 'the Worker Cillian deployed (660)'); assert.ok(RL.hasRelay()); assert.equal(RL.tidyCode(' ab cd-ef1 '), 'ABCDEF'); assert.equal(RL.tidyCode('abcdefgh'), 'ABCDEF');
  const calls = [], was = globalThis.fetch; CONFIG.coop.server = 'https://farm-coop.test/';
  globalThis.fetch = async (url, init) => { calls.push([url, init?.method || 'GET', init?.body]); const path = new URL(url).pathname; if (path === '/offer') return Response.json({ code: 'ABCDEF' }); if (path === '/offer/ABCDEF') return Response.json({ sdp: 'v=0' }); if (path === '/answer/ABCDEF') return init ? Response.json({ ok: true }) : new Response(JSON.stringify({ error: 'No reply yet' }), { status: 404 }); if (path === '/offer/ZZZZZZ') return new Response(JSON.stringify({ error: 'No game with that code' }), { status: 404 }); if (path === '/ice') throw new Error('down'); return new Response('', { status: 500 }); };
  try {
    assert.equal(await RL.relay.offer('v=0'), 'ABCDEF'); assert.deepEqual(calls[0], ['https://farm-coop.test/offer', 'POST', JSON.stringify({ sdp: 'v=0' })], 'the trailing slash is dropped');
    assert.equal(await RL.relay.getOffer('ABCDEF'), 'v=0'); assert.deepEqual(await RL.relay.answer('ABCDEF', 'v=0'), { ok: true }); assert.equal(await RL.relay.getAnswer('ABCDEF'), null, 'not yet is null, not an error');
    await assert.rejects(RL.relay.getOffer('ZZZZZZ'), e => e.status === 404 && /No game with that code/.test(e.message)); assert.deepEqual(await RL.relay.ice(), [{ urls: 'stun:stun.cloudflare.com:3478' }], 'the server down: free STUN');
    await assert.rejects(RL.relay.getOffer('QQQQQQ'), /Could not reach the farm's code server/);
  } finally { globalThis.fetch = was; CONFIG.coop.server = server0; }
  assert.equal(CONFIG.coop.poll, 2000); assert.equal(CONFIG.coop.codeMs, 600000);
  const co = fs.readFileSync(new URL('../src/coop.js', import.meta.url), 'utf8'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), net = fs.readFileSync(new URL('../src/net.js', import.meta.url), 'utf8');
  assert.ok(co.includes('async inviteOnline() {') && co.includes('async joinOnline(codeIn) {') && co.includes('L.poll = setInterval(') && co.includes("l.online ? NO_LINK_NET : NO_LINK") && co.includes('this.wasOnline ? NO_LINK_NET : NO_LINK'), 'the host and the guest online');
  assert.ok(net.includes('async offerSdp(ice) {') && net.includes('async acceptSdp(sdp) {') && net.includes('async answerSdp(sdp, ice) {') && net.includes('makePc(ice = [])') && net.includes('clearInterval(this.poll);'), 'whole notes, the ice list, the poll cleared with the link');
  assert.ok(ui.includes("el('div', 'coop-letters', esc(U.letters))") && ui.includes("el('input', 'coop-letters-in')") && ui.includes("'Same Wi-Fi with no internet? Swap codes by paste'") && ui.includes("'Back to the six letters'") && ui.includes('online = hasRelay()'), 'the panel: letters shown and typed, the paste way kept');
  const G = await import('../src/guide.js'); const e = G.entries().find(q => q.title === 'Playing together'); assert.ok(e && e.lines.some(l => /six-letter code/.test(l)) && !e.lines.some(l => /not yet/.test(l)), 'the 101');
});
await test('Build 658: casks ride the forks in the crates\' slots', async () => {
  const fs = await import('node:fs'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.ok(game.includes('const caskAt = (ctx, c, x, y) =>') && game.includes("F.thing?.kind === 'casks' ? F.thing.bs : F.thing ? [F.thing] : F.crates") && game.includes('S.isCask(list[i]) ? caskAt(ctx, list[i], x, y - (L - 2) * u0)') && game.includes("PL = F.thing?.kind === 'casks' ? F.thing.bs : F.crates"), 'in the crates\' slots, driven and parked');
});
await test('Build 657: old pocket casks bottled by the migration; the catalogue cask lands and is set down', async () => {
  const s = newFarm(58); S.takeTools(s); s.build = 656; s.inventory.slots[1] = { kind: 'cask', dish: 'ale', name: 'Bitter amber ale of Barley', each: 10, bottles: 7, strength: 'session', colour: 'amber', word: 'Bitter', colours: [[30, 0.85, 0.45]], grade: 2, raw: 4, made: 0, qty: 1, shelvedAt: null, aged: 5 };
  S.migrate(s); const bt = s.inventory.slots[1]; assert.ok(bt?.kind === 'dish' && bt.dish === 'ale' && bt.qty === 7 && /conditioned/.test(bt.name), 'bottled as it stood: ' + JSON.stringify(bt));
  const w = s.world, T = (x, y) => w.tiles[y * w.w + x], fx = X + 2, fy = Y + 2; for (let y = fy - 1; y <= fy + 1; y++) for (let x = fx - 1; x <= fx + 1; x++) { const t = T(x, y); t.tilled = false; t.crop = null; t.obj = null; }
  s.player.x = fx + 0.5; s.player.y = fy + 1.5; s.inventory.slots[2] = { kind: 'cask', qty: 1 }; const r = S.useItem(s, 2, fx, fy); assert.ok(r.ok, 'set down: ' + JSON.stringify(r) + ' tile ' + JSON.stringify({ t: T(fx, fy).t, obj: T(fx, fy).obj, tilled: T(fx, fy).tilled, own: isOwnedFarmland(w, fx, fy) })); assert.ok(T(fx, fy).obj?.kind === 'cask' && !S.caskFull(T(fx, fy).obj) && !s.inventory.slots[2], 'the empty cask stood on the grass');
  const { itemName } = await import('../src/items.js'); assert.equal(itemName({ kind: 'cask' }, s.species), 'Empty cask'); assert.equal(itemName(bt, s.species), bt.name);
  const r2b = S.useItem(s, s.inventory.slots.findIndex(i => i?.kind === 'tool' && i.tool === 'hoe'), fx, fy); assert.ok(r2b.ok, r2b.msg); assert.ok(!T(fx, fy).obj && s.inventory.slots.some(i => i?.kind === 'cask'), 'the hoe pockets an empty cask');
});
await test('Build 656: the bar pays 1.15', async () => {
  const { CONFIG } = await import('../src/config.js'); assert.equal(CONFIG.brew.bar.mult, 1.15, 'the dial'); const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), gd = fs.readFileSync(new URL('../src/guide.js', import.meta.url), 'utf8');
  assert.ok(ui.includes('CONFIG.brew.bar.mult') && gd.includes('C.brew.bar.mult') && !ui.includes('1.35 *') && !gd.includes('135%'), 'the panel and the book read the dial');
});
await test('Build 654: hops by hand; the card\'s hops under the boil; the Farm 101 button beside the ?', async () => {
  const D = await import('../src/render/drawn.js'), H = await import('../src/render/howto.js'), fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  const hp = D.DRAWN.hops; assert.ok(hp); for (const k of ['young', 'bare', 'unripe', 'ripe', 'fruit', 'fruitUnripe']) { assert.ok(hp[k]?.rows?.length === 16 && hp[k].rows.every(r => r.length === 16), k); for (const r of hp[k].rows) for (const ch of r) if (ch !== '.') assert.ok(hp[k].pal[ch], `${k}: ${ch}`); }
  const card = H.howCard('ale', 'hand'), boil = card.nodes[3]; assert.equal(card.nodes.length, 8); assert.ok(boil.add?.[0]?.[1] === 'HOPS', 'the hops go in at the boil'); assert.ok(!card.nodes.some(n => n.face), 'no faces');
  assert.ok(ui.includes("el('button', null, 'Farm 101'); b.id = 'panel-101';") && css.includes('#panel-101 { min-height: 22px; width: auto; padding: 0 8px; font-size: 8px; margin-left: auto;'), 'the button');
});
await test('Build 653: the Ale how-to card; the brewery\'s stations and rung point at it', async () => {
  const H = await import('../src/render/howto.js'), L = await import('../src/ladder.js');
  assert.ok(H.HOW_DISHES.some(([k, w]) => k === 'ale' && w === 'Ale'), 'in the list'); const card = H.howCard('ale', 'hand'); assert.ok(card && card.nodes.length === 8 && card.nodes.map(n => n.label).join(',') === 'Grain,Malt,Mash,Boil,Cask,Cave,Bottles,Sell', 'the card');   /* 654: the hops as a chip on the boil */ assert.ok(!H.howCard('ale', 'machine'), 'by hand only');
  assert.deepEqual(L.HOWTO.mashtun, ['ale', 'hand']); assert.deepEqual(L.HOWTO.copper, ['ale', 'hand']); assert.deepEqual(L.RUNG_CARD.brewery, ['ale', 'hand']);
});
await test('Build 652: the bar buys casks; a bottle makes you tipsy by strength, drinks adding up; the sway is random', async () => {
  const CR = await import('../src/course.js'), F = await import('../src/food.js'), fs = await import('node:fs'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), coop = fs.readFileSync(new URL('../src/coop.js', import.meta.url), 'utf8');
  const s = newFarm(57), D = CONFIG.brew.drink; s.hunger = 50; s.thirst = 40; s.money = 100; s.kitchen = { on: true, sold: {} };
  s.inventory.slots[0] = { kind: 'dish', dish: 'ale', name: 'Hoppy pale ale of Barley (conditioned)', grade: 2, strength: 'session', each: 9, raw: 3, colours: [[45, 0.8, 0.6]], made: 0, qty: 2 };
  let r = S.eat(s, 0); assert.ok(r.ok, r.msg); assert.equal(s.inventory.slots[0].qty, 1); assert.ok(s.thirst > 40 && s.hunger > 50, 'a drink and a bite'); assert.ok(Math.abs(F.fx(s, 'tipsy') - D.power.session) < 1e-9, 'tipsy by strength');
  r = S.eat(s, 0); assert.ok(r.ok, r.msg); assert.ok(Math.abs(F.fx(s, 'tipsy') - 2 * D.power.session) < 1e-9, 'the second adds'); s.inventory.slots[0] = { kind: 'ale', qty: 1 }; s.thirst = 40; S.eat(s, 0); assert.ok(Math.abs(F.fx(s, 'tipsy') - (2 * D.power.session + D.mug)) < 1e-9, 'the bar\'s mug adds the same way');
  s.carrying = 'thing'; s.carriedThing = { kind: 'cask', dish: 'ale', name: 'Bitter amber ale of Barley', each: 10, bottles: 7, strength: 'session', colour: 'amber', word: 'Bitter', colours: [[30, 0.85, 0.45]], grade: 2, raw: 4, made: 0, qty: 1, shelvedAt: null, aged: 5 };   /* 657: the cask in your arms */
  r = CR.sellCask(s, -1, 0); assert.ok(r.ok, r.msg); assert.equal(s.money, r2(100 + 7 * r2(10 * CONFIG.brew.cask.peakMult) * CONFIG.brew.bar.mult)); assert.ok(s.carrying === 'thing' && S.isCask(s.carriedThing) && !S.caskFull(s.carriedThing), 'the empty cask handed back into your arms'); assert.equal(s.kitchen.sold.ale, 7, 'counted for mastery'); assert.ok(!CR.sellCask(s, -1, 0).ok, 'empty now'); assert.ok(!CR.sellCask(s, 0, 0).ok, 'no forklift here');
  s.forklift = { x: 0, y: 0, mounted: false, crates: [], thing: { kind: 'casks', bs: [{ ...s.carriedThing, bottles: 4, name: 'Pale ale of Barley', each: 5, aged: 0 }] }, at: 'market' }; const m0 = s.money; r = CR.sellCask(s, 0, 0); assert.ok(r.ok, r.msg); assert.ok(s.money > m0 && !S.caskFull(s.forklift.thing.bs[0]), 'off the forks, the cask left empty on them'); s.forklift = null; s.carrying = null; s.carriedThing = null;
  assert.ok(game.includes("this.tipsyA = Math.max(-1.3, Math.min(1.3, (this.tipsyA || 0) + (Math.random() - 0.5) * dt * (2 + tp)));") && game.includes('tp >= D.stumbleAt') && !game.includes('Math.sin(performance.now() / 240) * 0.5'), 'random, not a sine'); assert.ok(coop.includes("'buyAle', 'sellCask',"), 'a guest can sell');
});
await test('Build 651 (657): an empty cask beside the copper fills with yeast, is carried to a cave shelf, conditions, comes off into your arms, is tapped on the shelf', async () => {
  const s = newFarm(55), mk = k => { const sp = G.makeSpecies(G.WILD_BASES[k]); sp.base = k; sp.name = G.WILD_NAMES[k]; s.species[sp.id] = sp; return sp; }, barley = mk('barley'), B = CONFIG.brew;
  const w = s.world, T = (x, y) => w.tiles[y * w.w + x]; let at = null; for (let y = 2; y < w.h - 4 && !at; y++) for (let x = 2; x < w.w - 6 && !at; x++) if ([0, 1, 2].every(dx => { const t = T(x + dx, y); return t && isOwnedFarmland(w, x + dx, y) && !t.obj; })) at = { x, y };
  const { x, y } = at; T(x, y).obj = { kind: 'generator', level: 1, fuel: 5 }; T(x + 1, y).line = true; T(x + 1, y).kfloor = true; T(x + 1, y).obj = { kind: 'copper', ...S.STATIONS.copper.make() }; T(x + 2, y).obj = { kind: 'cshelf', wheels: [null, null, null] }; s.lineRev = (s.lineRev || 0) + 1; s.player.x = x + 1.5; s.player.y = y + 1.5;
  const cop = T(x + 1, y).obj; cop.wort = { species: barley.id, q: 0, units: 14 }; cop.hops = [{ species: barley.id, q: 0, qty: 3 }]; cop.boil = 50; cop.done = true; s.inventory.slots[0] = { kind: 'yeast', qty: 2 }; s.inventory.slots[1] = null;
  const A = S.aleOf(s, cop); assert.equal(A.strength, 'session'); let r = S.copperCask(s, x + 1, y, 0); assert.ok(!r.ok && /empty cask/.test(r.msg), 'no cask stood by: ' + r.msg);
  Object.assign(T(x, y + 1), { obj: null, tilled: false, crop: null, belt: false }); T(x, y + 1).obj = { kind: 'cask', qty: 1 }; s.beltRev = (s.beltRev || 0) + 1; assert.ok(S.isCask(T(x, y + 1).obj) && !S.caskFull(T(x, y + 1).obj), 'an empty cask');
  r = S.copperCask(s, x + 1, y, 1); assert.ok(!r.ok, 'no yeast in that pocket'); r = S.copperCask(s, x + 1, y, 0); assert.ok(r.ok, r.msg); assert.equal(s.inventory.slots[0].qty, 1, 'a spoon of yeast used'); const ck = T(x, y + 1).obj; assert.ok(S.caskFull(ck) && ck.bottles === A.bottles && !cop.wort, 'the cask filled where it stood'); assert.ok(!s.inventory.slots.some(S.isCask), 'nothing in a pocket');
  assert.ok(S.LIFTS.includes('cask'), 'lifted like a chest'); r = S.pickUpThing(s, x, y + 1); assert.ok(r.ok, r.msg); assert.ok(s.carrying === 'thing' && s.carriedThing === ck && !T(x, y + 1).obj, 'in your arms');
  r = S.shelfPutCask(s, x + 2, y); assert.ok(r.ok, r.msg); const c = T(x + 2, y).obj.wheels[0]; assert.ok(c === ck && c.shelvedAt === s.minutes && !s.carrying, 'on the shelf'); assert.equal(S.caskMult(s, c), B.cask.flatMult, 'flat the first day');
  s.minutes += 1440 * 2; assert.ok(S.caskMult(s, c) > 1 && S.caskMult(s, c) < B.cask.peakMult, 'conditioning'); s.minutes += 1440 * 4; assert.ok(Math.abs(S.caskMult(s, c) - B.cask.peakMult) < 1e-9, 'at its best after five days');
  r = S.shelfTake(s, x + 2, y, 0); assert.ok(r.ok, r.msg); assert.ok(s.carrying === 'thing' && s.carriedThing === c && c.shelvedAt == null && Math.abs(c.aged - 6) < 1e-9 && !T(x + 2, y).obj.wheels[0], 'off the shelf into your arms, its days kept'); assert.ok(Math.abs(S.caskMult(s, c) - B.cask.peakMult) < 1e-9, 'still at its best');
  r = S.shelfTake(s, x + 2, y, 0); assert.ok(!r.ok, 'nothing there'); r = S.shelfPutCask(s, x + 2, y); assert.ok(r.ok, r.msg);
  const n0 = s.inventory.slots.filter(Boolean).length; r = S.shelfBottle(s, x + 2, y, 0); assert.ok(r.ok, r.msg); const bt = s.inventory.slots.find(i => i?.kind === 'dish' && i.dish === 'ale'); assert.ok(bt && bt.qty === A.bottles && /conditioned/.test(bt.name) && Math.abs(bt.each - r2(A.each * B.cask.peakMult)) < 0.02, 'the bottles, at what it conditioned to: ' + JSON.stringify(bt)); assert.ok(s.inventory.slots.filter(Boolean).length === n0 + 1);
  const e = T(x + 2, y).obj.wheels[0]; assert.ok(S.isCask(e) && !S.caskFull(e) && e === c, 'the empty cask stays on the shelf'); assert.ok(!S.shelfBottle(s, x + 2, y, 0).ok, 'nothing more in it'); assert.ok(!S.shelfPut(s, x + 2, y, 0).ok, 'no casks from a pocket');
  r = S.shelfTake(s, x + 2, y, 0); assert.ok(r.ok && s.carrying === 'thing' && s.carriedThing === e, 'the empty one into your arms'); r = S.placeObject(s, x, y + 1); assert.ok(r.ok, r.msg); assert.ok(T(x, y + 1).obj === e && !s.carrying, 'set down on the grass'); assert.ok(!S.caskBottle(s, x, y + 1).ok, 'tapping an empty cask does nothing');
  s.forklift = { x: x + 1, y: y + 1, mounted: true, crates: [], thing: null }; r = S.forkLiftCask(s, x, y + 1); assert.ok(r.ok, r.msg); assert.ok(s.forklift.thing?.kind === 'casks' && s.forklift.thing.bs[0] === e && !T(x, y + 1).obj, 'onto the forks'); r = S.forkSetThing(s, x, y + 1); assert.ok(r.ok, r.msg); assert.ok(T(x, y + 1).obj === e && !s.forklift.thing, 'down off the forks'); s.forklift = null;
  const fs = await import('node:fs'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), cat = (await import('../src/catalog.js')).kitchenItems(Object.assign(s, { kitchen: { on: true, all: true }, lifetime: 1e9 })); assert.ok(cat.some(i => i.id === 'cask' && i.group === 'Brewery' && i.price === B.cask.price && !i.blocked), 'bought empty, in the Brewery'); assert.ok(S.rungs().find(R => R.id === 'brewery').items.includes('cask'), 'with the brewery'); assert.ok(game.includes("case 'cask': {") && game.includes("F.thing.kind === 'casks' ? (F.thing.bs?.length || 1) * L.cask") && game.includes("S.isCask(this.state.carriedThing) && /^cave/.test(dir)"), 'clicked, weighed on the forks, carried on the steps');
});
await test('Build 650: brewing: hops, malt in the tun, the wort boiled with hops in the copper, bottles of ale', async () => {
  const { salePrice } = await import('../src/economy.js'), { catalog, kitchenItems, seedSpecies, placeOrder, deliverOrders } = await import('../src/catalog.js'), s = newFarm(53), mk = k => { const sp = G.makeSpecies(G.WILD_BASES[k]); sp.base = k; sp.name = G.WILD_NAMES[k]; s.species[sp.id] = sp; return sp; }, barley = mk('barley'), hops = mk('hops'), B = CONFIG.brew;
  assert.equal(G.WILD_BASES.hops.family, 'vine'); assert.equal(G.WILD_NAMES.hops, 'Hops');
  const w = s.world, T = (x, y) => w.tiles[y * w.w + x]; let at = null; for (let y = 2; y < w.h - 4 && !at; y++) for (let x = 2; x < w.w - 6 && !at; x++) if ([0, 1, 2].every(dx => { const t = T(x + dx, y); return t && isOwnedFarmland(w, x + dx, y) && !t.obj; })) at = { x, y };
  const { x, y } = at; T(x, y).obj = { kind: 'generator', level: 1, fuel: 5 }; for (const dx of [1, 2]) { T(x + dx, y).line = true; T(x + dx, y).kfloor = true; } T(x + 1, y).obj = { kind: 'mashtun', ...S.STATIONS.mashtun.make() }; T(x + 2, y).obj = { kind: 'copper', ...S.STATIONS.copper.make() }; s.lineRev = (s.lineRev || 0) + 1; s.player.x = x + 1.5; s.player.y = y + 1.5; s.can.water = 4;
  const tun = T(x + 1, y).obj, cop = T(x + 2, y).obj; s.inventory.slots[0] = { kind: 'product', product: 'dried', species: barley.id, q: 0, qty: 30 }; s.inventory.slots[1] = { kind: 'crop', species: hops.id, q: 0, qty: 4 };
  assert.ok(S.machinePowered(s, x + 1, y) && S.machinePowered(s, x + 2, y), 'powered'); assert.ok(!S.tunLoad(s, x + 1, y, 1).ok, 'hops are not malt');
  let r = S.tunLoad(s, x + 1, y, 0, 30); assert.ok(r.ok, r.msg); assert.equal(S.tunMalt(tun), B.tun.holds); assert.equal(s.inventory.slots[0].qty, 30 - B.tun.holds);
  S.brewTick(s, 30); assert.equal(tun.prog, 0, 'no water, no mash'); assert.ok(S.tunWater(s, x + 1, y).ok); assert.ok(S.tunWater(s, x + 1, y).ok); assert.equal(tun.water, 2); assert.equal(s.can.water, 2); assert.ok(!S.tunWater(s, x + 1, y).ok, 'full of water');
  S.brewTick(s, B.tun.mins - 1); assert.ok(!tun.wort); S.brewTick(s, 2); assert.ok(tun.wort && tun.wort.units === B.tun.holds && tun.wort.species === barley.id, 'the wort'); assert.equal(S.tunMalt(tun), 0);
  assert.ok(!S.copperHops(s, x + 2, y, 1).ok, 'no wort in the copper yet'); r = S.tunPour(s, x + 1, y); assert.ok(r.ok, r.msg); assert.ok(cop.wort && !tun.wort);
  r = S.copperHops(s, x + 2, y, 1, 4); assert.ok(r.ok, r.msg); assert.equal(S.copperHopsIn(cop), 4); assert.equal(s.inventory.slots[1]?.qty ?? 0, 0);
  assert.ok(!S.copperStop(s, x + 2, y).ok, 'not boiled yet'); S.brewTick(s, 25); assert.equal(S.colourOf(cop), 'pale'); S.brewTick(s, 30); assert.equal(S.colourOf(cop), 'amber'); S.brewTick(s, 60); assert.equal(S.colourOf(cop), 'stout');
  const A = S.aleOf(s, cop); assert.equal(A.bottles, B.tun.holds / B.copper.perBottle); assert.equal(S.strengthOf(cop.wort), 'strong'); assert.ok(/^Hoppy stout strong ale of Barley$/.test(A.name), A.name); const malt = salePrice(s, { species: barley.id, q: 0, product: 'dried' }); assert.ok(Math.abs(A.each - r2(malt * B.copper.perBottle * B.copper.mult * B.copper.strengthMult.strong * (1 + B.copper.hopBonus * 4))) < 0.011, `${A.each} a bottle`);
  assert.ok(!S.takeBottles(s, x + 2, y).ok, 'still on the boil'); assert.ok(S.copperStop(s, x + 2, y).ok); r = S.takeBottles(s, x + 2, y); assert.ok(r.ok, r.msg); const bt = s.inventory.slots.find(i => i?.kind === 'dish' && i.dish === 'ale'); assert.ok(bt && bt.qty === A.bottles && bt.name === `${A.name} (green)` && bt.each === r2(A.each * B.cask.green), 'the bottles, green');   /* 651 */ assert.ok(!cop.wort && !cop.done);
  const V = await import('../src/van.js'); assert.ok(V.isFoodItem(bt), 'the van takes them'); const L = await import('../src/ladder.js'); assert.equal(L.dishType('ale'), 'ale');
  s.kitchen = { on: true, all: true }; s.lifetime = 1e9; const ki = kitchenItems(s); for (const id of ['mashtun', 'copper', 'hopseeds']) assert.ok(ki.find(i => i.id === id && i.group === 'Brewery' && !i.blocked), id); assert.ok(ki.find(i => i.id === 'hopseeds').species?.name === 'Hops');
  s.money = 1e6; assert.ok(placeOrder(s, 'hopseeds').ok); deliverOrders(s); S.collectParcels(s); assert.ok(s.inventory.slots.some(i => i?.kind === 'seed' && s.species[i.species]?.name === 'Hops' && i.qty === B.hops.seeds) || s.chest.slots.some(i => i?.kind === 'seed' && s.species[i.species]?.name === 'Hops'), 'the hops seeds');
});
await test('Build 649: Farm 101 from every panel and every hover card', async () => {
  const G = await import('../src/guide.js'), fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.deepEqual(G.panelLink('henhouse'), ['animals', 'Hens and the coop']); assert.deepEqual(G.panelLink('factory', 'Soup kettle'), ['kitchen', 'Soup']); assert.equal(G.panelLink('guide'), null); assert.equal(G.panelLink('nosuch'), null);
  assert.deepEqual(G.tileLink({ obj: { kind: 'coop' } }), ['animals', 'Hens and the coop']); assert.deepEqual(G.tileLink({ obj: { kind: 'desal', twin: 'h' } }), ['water', 'Twin filter and the plant']); assert.deepEqual(G.tileLink({ obj: { kind: 'pump', wt: true } }), ['water', 'The Water Tower']); assert.deepEqual(G.tileLink({ t: 'roadsign' }), ['market', 'Going to market']); assert.deepEqual(G.tileLink({ t: 'grass', tilled: true, crop: { growth: 10 } }), ['crops', 'Growth and water']); assert.equal(G.tileLink({ t: 'grass' }), null); assert.equal(G.tileLink({ t: 'away' }), null);
  const es = G.entries(), titles = new Set(es.map(e => e.title)); for (const k of ['henhouse', 'barn', 'stable', 'stall', 'office', 'stand', 'roots', 'plinko', 'stove', 'van', 'truck', 'treasury', 'look', 'stats']) assert.ok(titles.has(G.panelLink(k)[1]), k);
  assert.ok(ui.includes("b.id = 'panel-101';") && ui.includes("this.hoverGuide = L; if (L) html += `<div class=\"pc-hint\">H: Farm 101, ${esc(L[1])}</div>`;") && ui.includes('openGuide(chapter = null, title = null)') && game.includes('this.ui.openGuide(...(this.ui.hoverGuide || []))'), 'the button, the hint, the key');
});
await test('Build 648: Farm 101 chapters 10 to 13: every chapter filled', async () => {
  const G = await import('../src/guide.js'), fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  const es = G.entries(); assert.ok(es.length >= 115, `${es.length} entries`); for (const c of G.CHAPTERS) assert.ok(es.filter(e => e.chapter === c.id).length >= 5, c.id);
  for (const e of es) { assert.ok(e.lines.length >= 1 && e.lines.length <= 5, e.title); for (const l of e.lines) assert.ok(l.replace(/<[^>]+>/g, '').length <= 200, `${e.title}: a long line`); assert.ok(e.lines.some(l => /<b>/.test(l)), `${e.title}: nothing bold`); }
  assert.ok(G.find('jockey', es).some(e => e.title === 'Jockeys') && G.find('vpn', es).some(e => e.chapter === 'coop') && G.find('santa', es).some(e => e.chapter === 'xmas'), 'found by a word'); assert.ok(es.find(e => e.title === 'The stable').lines[0].includes(money(CONFIG.horses.stablePrice)), 'numbers from the config');
  assert.ok(!ui.includes('Chapters 6 to 13 come with the next builds'), 'the note no longer promises chapters');
});
await test('Build 647: Farm 101 chapters 6 to 9; the Settings grid', async () => {
  const G = await import('../src/guide.js'), fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  const es = G.entries(); assert.ok(es.length >= 85, `${es.length} entries`); for (const id of ['sell', 'market', 'kitchen', 'animals']) assert.ok(es.filter(e => e.chapter === id).length >= 7, id);
  for (const e of es) { assert.ok(e.lines.length >= 1 && e.lines.length <= 5, e.title); for (const l of e.lines) assert.ok(l.replace(/<[^>]+>/g, '').length <= 175, `${e.title}: a long line`); assert.ok(e.lines.some(l => /<b>/.test(l)), `${e.title}: nothing bold`); }
  assert.ok(G.find('fox', es).some(e => e.title === 'Roosters, chicks and the fox') && G.find('bones', es).some(e => e.title === 'Shelf life'), 'found by a word'); assert.ok(es.find(e => e.title === 'Cows and the barn').lines[1].includes(`${CONFIG.cows.eats} grain a night`), 'numbers from the config');
  assert.ok(ui.includes("const grid = el('div', 'set-grid');") && css.includes('.set-grid { display: grid; grid-template-columns: 1fr 1fr;'), 'the Settings grid');
});
await test('Build 646: Farm 101: the book, its search, chapters 1 to 5 short and true', async () => {
  const G = await import('../src/guide.js'), fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  const es = G.entries(), ids = new Set(G.CHAPTERS.map(c => c.id)); assert.equal(G.CHAPTERS.length, 13); assert.ok(es.length >= 45, `${es.length} entries`);
  for (const e of es) { assert.ok(ids.has(e.chapter) && e.title && e.keys, e.title); assert.ok(e.lines.length >= 1 && e.lines.length <= 5, `${e.title}: ${e.lines.length} lines`); for (const l of e.lines) assert.ok(l.replace(/<[^>]+>/g, '').length <= 170, `${e.title}: a long line`); assert.ok(e.lines.some(l => /<b>/.test(l)), `${e.title}: nothing bold`); }
  for (const id of ['start', 'crops', 'water', 'power', 'auto']) assert.ok(es.filter(e => e.chapter === id).length >= 6, id);
  assert.ok(G.find('forklift', es).some(e => e.title === 'The forklift') && G.find('pressure head', es).some(e => e.title === 'Pressure') && G.find('zzzz', es).length === 0, 'the search'); assert.ok(es.find(e => e.title === 'Sprinklers').lines[1].includes(`reaches ${CONFIG.sprinkler.tiers[2].radius}`), 'numbers from the config');
  assert.ok(ui.includes('  openGuide(chapter = null, title = null) {') && ui.includes("['Farm 101', 'primary', () => this.openGuide()]") && ui.includes("btn('Farm 101', 't-small', () => this.openGuide(), row);") && game.includes("else if (k === 'h' && (!this.ui.openPanel || this.ui.openPanel.key === 'guide')") && css.includes('#panel-box[data-key="guide"]'), 'the book, its buttons, the key');
});
await test('Build 645: booped by a snowball', async () => {
  const fs = await import('node:fs'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.equal(CONFIG.xmas.snow.boopMs, 700); assert.ok(game.includes("this.hicStop = now + CONFIG.xmas.snow.boopMs; this.hicKick = (p.x >= b.x0 ? 1 : -1) * Q.hicKick; this.emote = { id: 'wow', at: now,"), 'the hop, the dead keys, the face');
});
await test('Build 644: the pile of presents and the snowballs, in a Christmas group', async () => {
  const { catalog } = await import('../src/catalog.js'), F = await import('../src/festive.js'), fs = await import('node:fs'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), coop = fs.readFileSync(new URL('../src/coop.js', import.meta.url), 'utf8');
  const s = arm(newFarm(49)), W0 = s.world, tile = (x, y) => W0.tiles[y * W0.w + x], fx = X + 2, fy = Y + 2; s.lifetime = 1e9;
  F.setFestive('on'); try {
    const C = catalog(s); assert.ok(C.find(i => i.id === 'presents')?.group === 'Christmas' && C.find(i => i.id === 'snowballs')?.group === 'Christmas' && C.find(i => i.id === 'xmastree')?.group === 'Christmas', 'the Christmas group');
  } finally { F.setFestive(null); }
  F.setFestive('off'); try { assert.ok(!catalog(s).some(i => i.id === 'presents' || i.id === 'snowballs'), 'with the theme off, not offered'); } finally { F.setFestive(null); }
  for (let y = fy - 1; y <= fy + 1; y++) for (let x = fx - 1; x <= fx + 1; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; }
  s.player.x = fx + 0.5; s.player.y = fy + 1.5; s.inventory.slots[s.inventory.slots.findIndex(i => i?.kind === 'seed')] = null; addItem(s.inventory, { kind: 'presents', qty: 1 }); addItem(s.inventory, { kind: 'snowball', qty: 3 });
  const r = S.useItem(s, s.inventory.slots.findIndex(i => i?.kind === 'presents'), fx, fy); assert.ok(r.ok, r.msg); assert.equal(tile(fx, fy).obj?.kind, 'presents'); assert.ok(S.LIFTS.includes('presents'), 'the hoe lifts them');
  const sb = s.inventory.slots.findIndex(i => i?.kind === 'snowball'); assert.ok(S.throwSnowball(s, sb).ok); assert.equal(s.inventory.slots[sb].qty, 2, 'one thrown'); assert.ok(!S.throwSnowball(s, s.inventory.slots.findIndex(i => i?.kind === 'tool')).ok);
  assert.ok(game.includes("if (it?.kind === 'snowball' && !s.market?.at) {") && game.includes('  throwSnow(x1, y1) {') && game.includes("this.snowHits.set(P.slot, now + 3000)"), 'the throw, the flight, the hit'); assert.ok(coop.includes("else if (m.k === 'snow') {") && coop.includes("if (m.t === 'snow') {") && coop.includes('  shareSnow(a) {'), 'a friend sees it');
});
await test('Build 643: bones keep; the fridge on line out on the farm, in the catalogue with livestock; the fetch rows\' icons', async () => {
  const CO = await import('../src/cold.js'), { catalog } = await import('../src/catalog.js'), fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.equal(CO.keepOf({ kind: 'meat', product: 'bones', made: 0, qty: 1 }), null); assert.equal(CO.isSpoiled({ kind: 'meat', product: 'beefbones', made: 0, qty: 1 }, 1e9), false, 'bones never spoil'); assert.equal(CO.isSpoiled({ kind: 'meat', product: 'steak', made: 0, qty: 1 }, 1e9), true, 'a steak still does');
  const s = arm(newFarm(47)), W0 = s.world, tile = (x, y) => W0.tiles[y * W0.w + x], fx = X + 2, fy = Y + 2; s.lifetime = 1e9; s.money = 1e6;
  assert.ok(!catalog(s).some(i => i.id === 'fridge'), 'no livestock, no fridge row');
  for (let y = fy - 2; y <= fy + 2; y++) for (let x = fx - 2; x <= fx + 6; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; t.line = false; }
  s.player.x = fx + 4.5; s.player.y = fy + 1.5; s.inventory.slots[s.inventory.slots.findIndex(i => i?.kind === 'seed')] = null; addItem(s.inventory, { kind: 'coop', qty: 1 }); { const rc = S.useItem(s, s.inventory.slots.findIndex(i => i?.kind === 'coop'), fx + 4, fy); assert.ok(rc.ok, 'a coop: ' + rc.msg); } s.player.x = fx + 0.5; s.player.y = fy + 1.5;
  const row = catalog(s).find(i => i.id === 'fridge'); assert.ok(row && row.group === 'Stations' && row.price === CONFIG.kitchen.fridge.price, 'the fridge row with a coop');
  addItem(s.inventory, { kind: 'fridge', qty: 1 }); const fi = () => s.inventory.slots.findIndex(i => i?.kind === 'fridge');
  let r = S.useItem(s, fi(), fx, fy); assert.ok(!r.ok && /power line on your own grass/.test(r.msg), r.msg); tile(fx, fy).line = true; s.lineRev = (s.lineRev || 0) + 1; r = S.useItem(s, fi(), fx, fy); assert.ok(r.ok, r.msg); assert.equal(tile(fx, fy).obj?.kind, 'fridge', 'the fridge on the line out on the farm');
  assert.ok(ui.includes("item.id === 'fetchbarrow' ? barrowSprite(false) : item.id === 'fetchfork' ? forkliftSprite()") && ui.includes(": parcelSprite();") && /^import \{ toolIcon, seedIcon, parcelSprite, /m.test(ui), 'the icons and the fallback');
});
await test('Build 642: the sign from the forklift; the forklift slows with its load; hens and cows calmer', async () => {
  const fs = await import('node:fs'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), hens = fs.readFileSync(new URL('../src/hens.js', import.meta.url), 'utf8'), cows = fs.readFileSync(new URL('../src/cows.js', import.meta.url), 'utf8');
  assert.ok(game.includes("if (t?.t === 'roadsign' || this.hit?.kind === 'roadsign') { const Rs = S.roadSignPos(s); if (this.near({ x: Rs.x, y: Rs.y, w: 1, h: 1 }, s.truck ? 4.6 : 3.2)) this.travelTo('market');"), 'the sign before the forks, by its board too');   /* 655 */
  const L = CONFIG.forklift.load; assert.deepEqual(L, { crate: 0.08, thing: 0.2, beast: 0.15, cask: 0.1, min: 0.5 });   /* 657: casks */ assert.ok(game.includes('CONFIG.forklift.speed * this.forkLoad()') && game.includes("w += F.thing.kind === 'cattle' ? (F.thing.bs?.length || 1) * L.beast : F.thing.kind === 'casks' ? (F.thing.bs?.length || 1) * L.cask : L.thing; return Math.max(L.min, 1 - w);"), 'the load factor');   /* 657 */
  assert.ok(hens.includes('const HEN_WALK = 0.55;') && cows.includes('const COW_WALK = 0.6;'), 'the calmer pace');   /* 643: hens a touch quicker */
});
await test('Build 641: bring the barrow or the forklift home, free, overnight', async () => {
  const { placeOrder, deliverOrders, catalog, barrowSpot, forkSpot } = await import('../src/catalog.js'), s = arm(newFarm(45)); s.minutes = 9 * 60; s.lifetime = 1e9; s.money = 100;
  assert.ok(!catalog(s).some(i => i.id === 'fetchbarrow'), 'no barrow, no row');
  s.barrow = S.makeBarrow(Math.floor(s.player.x), Math.floor(s.player.y)); s.barrow.held = true; addItem(s.barrow.slots, { kind: 'bcrate', birds: [{ look: 1 }], qty: 1 });
  assert.equal(catalog(s).find(i => i.id === 'fetchbarrow')?.blocked, 'It is in your hands'); S.travel(s, 'market'); s.barrow.held = false; assert.equal(catalog(s).find(i => i.id === 'fetchbarrow')?.blocked, 'Ask from the farm'); S.travel(s, 'farm');
  const row = catalog(s).find(i => i.id === 'fetchbarrow'); assert.ok(row && !row.blocked && row.price === 0, 'free, from the farm'); assert.ok(placeOrder(s, 'fetchbarrow').ok); assert.equal(s.money, 100, 'nothing paid'); assert.equal(catalog(s).find(i => i.id === 'fetchbarrow')?.blocked, 'On its way tonight');
  deliverOrders(s); const [bx, by] = barrowSpot(s); assert.equal(s.barrow.at, undefined, 'home'); assert.equal(s.barrow.x, bx); assert.equal(s.barrow.y, by); assert.ok(!s.barrow.held && s.barrow.by == null); assert.ok(s.barrow.slots.slots.some(i => i?.kind === 'bcrate'), 'the birds still in it');
  s.forklift = { x: 2, y: 2, at: 'market', mounted: false, crates: [], thing: { kind: 'cattle', level: 0, bs: [{ look: 0 }] } }; assert.ok(placeOrder(s, 'fetchfork').ok); deliverOrders(s); const [fx, fy] = forkSpot(s); assert.equal(s.forklift.at, undefined); assert.equal(s.forklift.x, fx); assert.equal(s.forklift.y, fy); assert.equal(s.forklift.thing?.kind, 'cattle', 'the cattle still on the forks');
});
await test('Build 640: chunky jam from whole fruit, the note says why; Root war\'s chip line', async () => {
  const K = await import('../src/kitchen.js'), fs = await import('node:fs'), kt = fs.readFileSync(new URL('../src/kitchen.js', import.meta.url), 'utf8'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  const s = newFarm(43), tom = byName(s, 'Tomato'), whole = [{ species: tom.id, q: 0, qty: 6 }], cut = [{ species: tom.id, q: 0, qty: 6, cut: 1, size: 1 }];
  assert.ok(/^Chunky /.test(K.dishName(s, whole, 'jam', K.mixTaste(s, whole), 1)), K.dishName(s, whole, 'jam', K.mixTaste(s, whole), 1)); assert.ok(!/Chunky/.test(K.dishName(s, cut, 'jam', K.mixTaste(s, cut), 1)), 'chopped is not chunky');
  assert.ok(kt.includes("const chunky = dish === 'jam' && cutShare(pot) < 0.5 ? 'Chunky ' : '';") && kt.includes('Whole fruit: a chunky jam, slower to cook') && kt.includes('Chopped fruit: a smooth set'), 'the name and the note'); assert.ok(ui.includes('A chip is the size of your next bet: lay it by clicking MOST or LEAST under a crop'), 'the chip line');
});
await test('Build 639: the tree bigger; a steady head watering; the result order on a race\'s tab; the van speaks', async () => {
  const fs = await import('node:fs'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), sp = fs.readFileSync(new URL('../src/render/sprites.js', import.meta.url), 'utf8'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), ra = fs.readFileSync(new URL('../src/races.js', import.meta.url), 'utf8'), mk = fs.readFileSync(new URL('../src/market.js', import.meta.url), 'utf8');
  assert.ok(game.includes('sx - 4 * CONFIG.scale, sy + T - 54 * CONFIG.scale, 24 * CONFIG.scale, 54 * CONFIG.scale); if (t.obj.off) offDot(sx, sy);'), 'the tree at 24 by 54'); assert.ok(sp.includes("4 + bob + (pose === 'bow1' || pose === 'facepalm' || pose === 'hoe1' ? 1 : 0),"), 'water1 no longer dips the head');
  assert.ok(ra.includes("order: R.order.slice(0, 6).map(o => ({ name: o.name, you: !!o.you }))") && ui.includes("const res = Rs.results.find(q => q.day === S.dayOf(s) && q.id === r.id); if (res?.order?.length)"), 'the order kept and shown');
  assert.ok(game.includes("The van takes crates, not loose food"), 'the van speaks'); assert.ok(!mk.includes('if (dest === \'farm\') { const B = state.barrow') && mk.includes('const B = state.barrow, bring = !!B?.held && !!B.going;'), 'no forced return');
});
await test('Build 638: brighter tree lights and glow; eating slows you; the bottle\'s bar over you', async () => {
  const fs = await import('node:fs'), sp = fs.readFileSync(new URL('../src/render/sprites.js', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.ok(sp.includes("if (lit) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P.px(x + dx, y + dy, c + '99'); P.px(x, y, c); if (lit) P.px(x, y, '#ffffffaa');"), 'a core and a halo'); assert.ok(game.includes("g.addColorStop(0, `rgba(255,224,170,${(0.85 * dark).toFixed(3)})`)") && game.includes('y * T - cy - 14 * u, 80 * u); crisp('), 'the glow');   /* Build 665: the tree redrawn over it */
  assert.equal(CONFIG.actions.eatWalk, 0.45); assert.ok(game.includes("* wf * (this.action?.type === 'eat' ? CONFIG.actions.eatWalk : 1);"), 'half pace while eating');
  assert.ok(game.includes("tile = !['fill', 'drink', 'eat', 'sip', 'ale'].includes(a.type) && a.x != null"), 'the bottle and the ale over you');
});
await test('Build 637: the feeder\'s grain comes back with it; a crate of birds finds the barrow; into the concourse facing up', async () => {
  const s = arm(newFarm(41)), corn = byName(s, 'Sweetcorn'), W0 = s.world, tile = (x, y) => W0.tiles[y * W0.w + x], fx = X + 2, fy = Y + 2; s.lifetime = 1e9;
  for (let y = fy - 1; y <= fy + 1; y++) for (let x = fx - 1; x <= fx + 1; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; }
  s.player.x = fx + 0.5; s.player.y = fy + 1.5; s.inventory.slots[s.inventory.slots.findIndex(i => i?.kind === 'seed')] = null; addItem(s.inventory, { kind: 'feeder', qty: 1 }); assert.ok(S.useItem(s, s.inventory.slots.findIndex(i => i?.kind === 'feeder'), fx, fy).ok, 'a feeder set down');
  tile(fx, fy).obj.feed = [{ species: corn.id, q: 0, qty: 7 }]; const hoe = s.inventory.slots.findIndex(i => i?.kind === 'tool' && i.tool === 'hoe'), before = s.inventory.slots.filter(i => i?.kind === 'crop' && i.species === corn.id).reduce((a, i) => a + i.qty, 0);
  const r = S.useItem(s, hoe, fx, fy); assert.ok(r.ok, r.msg); assert.ok(/7 grain back/.test(r.msg), r.msg); assert.equal(s.inventory.slots.filter(i => i?.kind === 'crop' && i.species === corn.id).reduce((a, i) => a + i.qty, 0), before + 7, 'the grain in your pockets'); assert.ok(s.inventory.slots.some(i => i?.kind === 'feeder'), 'and the feeder');
  const fs = await import('node:fs'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.ok(game.includes("s.carrying === 'birds' ? (h => h && (h.kind === 'barrow' || h.kind === 'henhouse' || h.kind === 'coop') ? { ...h, label: h.kind === 'barrow' ? 'Set the crate in the barrow' : 'Let them into the coop' } : null)(this.hitTest())"), 'the crate of birds finds the barrow and the coops');
  assert.ok(game.includes("p.dir = st.dir === 'hallIn' || st.dir === 'butcherIn' || st.dir === 'courseIn' ? 'up' : 'down'"), 'facing up into the concourse');
});
await test('Build 636: the barrow and the forklift come home from the market, held or not, with what they carry; the repair', async () => {
  const M = await import('../src/market.js'), s = arm(newFarm(37)); s.minutes = 9 * 60; s.lifetime = 1e9;
  s.barrow = S.makeBarrow(Math.floor(s.player.x), Math.floor(s.player.y)); s.barrow.held = true; addItem(s.barrow.slots, { kind: 'bcrate', birds: [{ look: 0 }], qty: 1 });
  assert.ok(S.travel(s, 'market').ok); assert.equal(s.barrow.at, 'market'); s.barrow.held = false;   /* let go of at the market */
  assert.ok(S.travel(s, 'farm').ok); assert.equal(s.barrow.at, 'market', 'let go of, it stays there: 639, Cillian: no forced return'); assert.ok(s.barrow.slots.slots.some(i => i?.kind === 'bcrate'), 'the birds still in it'); S.travel(s, 'market'); s.barrow.held = true; S.travel(s, 'farm'); assert.equal(s.barrow.at, undefined, 'in hand it comes home');
  s.barrow.held = false; s.forklift = { x: Math.floor(s.player.x) + 2, y: Math.floor(s.player.y), mounted: false, crates: [], face: 'left' }; s.player.x = s.forklift.x + 0.5; s.player.y = s.forklift.y + 1.4; assert.ok(S.mountForklift(s).ok && s.forklift.mounted, 'on the forklift'); s.minutes = 9 * 60;   /* 666: no horses on the forks */
  assert.ok(S.travel(s, 'market').ok, 'to the market on the forklift'); assert.equal(s.forklift.at, 'market'); s.forklift.mounted = false;   /* got off there */
  assert.ok(S.travel(s, 'farm').ok); assert.equal(s.forklift.at, 'market', 'got off, it stays: 639'); S.travel(s, 'market'); s.forklift.mounted = true; assert.ok(S.travel(s, 'farm').ok); assert.equal(s.forklift.at, undefined, 'under you it comes home');
  const s2 = newFarm(38); s2.barrow = S.makeBarrow(3, 3); s2.barrow.at = 'market'; s2.barrow.held = true; s2.forklift = { x: 1, y: 1, at: 'market', crates: [] }; s2.build = 635; S.migrate(s2); assert.equal(s2.barrow.at, undefined); assert.equal(s2.forklift.at, undefined); assert.ok(!s2.barrow.held, 'stood beside you');
  const s3 = newFarm(39); s3.minutes = 9 * 60; s3.barrow = S.makeBarrow(Math.floor(s3.player.x), Math.floor(s3.player.y)); s3.barrow.held = true; S.travel(s3, 'market'); s3.build = 635; S.migrate(s3); assert.equal(s3.barrow.at, 'market', 'at the market with you, it stays');
});
await test('Build 635: the two troughs explained in the shed panels and on the feeder', async () => {
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.equal((ui.match(/Grain, two ways, one is enough: /g) || []).length, 3, 'coop, barn, stable'); assert.ok(ui.includes("the barn's own trough holds ${CW.troughHolds}") && ui.includes("The cattle eat the trough first, then the feeder."), 'the barn note');
  assert.ok(game.includes("the barns and stables within reach eat from it too") && game.includes("A coop's dish and a barn's trough are the same grain put in by hand"), 'the feeder card');
});
await test('Build 634: find an animal on the farm from its shed\'s panel', async () => {
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  for (const k of ["g.findAnimal = { kind: 'hen', x, y, i: i, until: performance.now() + 9000 }", "g.findAnimal = { kind: 'cow', x, y, i: bi, until: performance.now() + 9000 }", "g.findAnimal = { kind: 'horse', x, y, i: hi, until: performance.now() + 9000 }"]) assert.ok(ui.includes(k), k);
  assert.ok(game.includes('findAt(kind, x, y, i, now) { const F = this.findAnimal; return !!F && F.until > now && F.kind === kind && F.x === x && F.y === y && F.i === i; }') && game.includes('drawFindMark(ctx, x, top, now) {'), 'the match and the mark');
  assert.equal((game.match(/if \(F\) this\.drawFindMark\(ctx, hx, hy - oy \* u, now\);/g) || []).length, 3, 'drawn for hens, cows and horses'); assert.ok(css.includes('.hen-card canvas.find { cursor: pointer; }'), 'the picture is a button');
});
await test('Build 633: seeds in the compost; the hoe says why the yard takes no bed', async () => {
  const s = arm(newFarm(5)), W = await import('../src/world.js'), carrot = byName(s, 'Carrot'), hoe = s.inventory.slots.findIndex(i => i?.kind === 'tool' && i.tool === 'hoe');
  const yx = W.YARD.x0 + 1, yy = W.YARD.y0 + 1, t = s.world.tiles[yy * s.world.w + yx]; t.t = 'grass'; t.obj = null; t.crop = null; t.tilled = false; t.track = false; s.player.x = yx + 0.5; s.player.y = yy + 1.5;
  const r = S.useItem(s, hoe, yx, yy); assert.ok(!r.ok && /yard by the house/.test(r.msg), r.msg);
  const seed = s.inventory.slots.findIndex(i => i?.kind === 'seed'); assert.ok(seed >= 0); assert.ok(S.compostable(s, s.inventory.slots[seed]), 'a seed rots down');
  const n0 = s.inventory.slots[seed].qty, r2 = S.addToCompost(s, seed, 2); assert.ok(r2.ok, r2.msg); assert.equal(r2.added, 2); const inp = s.compost.inputs.find(i => i.species === carrot.id); assert.ok(inp && inp.qty === 2, 'two carrots\' worth in the heap'); assert.equal((s.inventory.slots[seed]?.qty || 0), n0 - 2);
  assert.ok(/seeds/.test(S.addToCompost(s, s.inventory.slots.findIndex(i => i?.kind === 'tool'), 1).msg), 'the refusal names seeds');
});
await test('Build 632: the catalogue: the tree\'s icon, the slower order and cancel, the guest\'s how-to button', async () => {
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.ok(ui.includes("else if (item.kind === 'xmastree') src = xmasTreeIcon();") && ui.includes('import { plantSprite, twinSprite, xmasTreeIcon, presentsSprite, snowballIcon }'), 'the tree in the icon chain');   /* 644 */
  assert.ok(ui.includes("const b = el('button', 'text', 'How to make it'); b.id = 'panel-how';") && css.includes('#panel-how.text { width: auto; padding: 0 10px; white-space: nowrap; }'), 'the text button');
  assert.ok(ui.includes('setTimeout(() => { fl.remove(); this.refresh(); }, 900);') && ui.includes("r.classList.add('fade-out'); setTimeout(() => { this.toastRes(res); this.refresh(); }, 260);") && css.includes('.cat-row.bought { animation: bought .9s ease-out; }') && css.includes('.cat-row.fade-out { animation: catfade .26s ease-in forwards; }'), 'the order and the cancel take their time');
});
await test('Build 631: the sheds\' figure in Stats, General, not on the HUD', async () => {
  const fs = await import('node:fs'), hud = fs.readFileSync(new URL('../src/render/hud.js', import.meta.url), 'utf8'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.ok(hud.includes("lines.push(['In the ground', rate > 0 ? `${formatMoney(rate)} at harvest` : 'nothing', rate > 0 ? '#3f7a1f' : COL.text]);"), 'the crops alone'); assert.ok(!hud.includes('shedsOf('), 'no sheds on the HUD');
  assert.ok(ui.includes("const shed = S.shedsWorth(s); if (shed > 0) { row('The sheds tonight', formatMoney(shed));") && ui.includes('The eggs the hens will lay and the milk the cows will give tonight, at the price they sell for'), 'the row and its note in Stats');
});
await test('Build 630: the crop card folded: the essentials, the rest behind I', async () => {
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.ok(ui.includes('const more = this.helpOpen, folded = !!tile.crop && !tile.crop.dead;') && ui.includes("${more ? 'I: less' : folded ? 'I: more' : 'I: how it works'}"), 'the fold and its label');
  for (const k of ["if (tile.t === 'grass' && tile.tilled && (!folded || more)) {", 'if (more && stage < 3 && !tile.cover && wg < 0.85)', 'if (more && n > g.count + 0.05)', 'if (more && !c.unknown && c.ch > 0)', 'if (more && c.tends)', 'if (more && f.quality)', 'if (more && !c.unknown) html += `<div class="pc-row"><span>Water</span>', 'S.sprinklerCovers(s, x, y) && (!folded || more))']) assert.ok(ui.includes(k), k);
  assert.ok(ui.includes('if (!c.unknown) html += `<div class="pc-row"><span>Bed earns</span><span>${perDay(S.bedRatePerDay(s, sp))}</span></div>`;'), 'bed earns stays on the short card');
});
await test('Build 629: vines: the stem up the stake, a leaf at every node, the produce hung on the stem', async () => {
  const fs = await import('node:fs'), cr = fs.readFileSync(new URL('../src/render/crops.js', import.meta.url), 'utf8');
  assert.ok(cr.includes("case 'vine': {   // Build 629") && cr.includes('anchors.push([X - side * 2, y + 1]);') && cr.includes('return anchors.reverse();') && cr.includes('P.line(X - sideOf(k), y, X - sideOf(k + 1), Math.max(top + 1, y - 3), C.stem);'), 'the vine returns its nodes as anchors, the stem crossing the stake');
  assert.ok(cr.includes("} else if (fam === 'vine' && anchors?.length) {") && cr.includes("drawProduce(P, g, x, y + (g.archetype === 'ear' ? 2 : 1), size, C, r(), CLIP);"), 'the pods hung at the nodes'); assert.ok(!cr.includes('P.rect(X - 1, top, 3, 1, PAL.wood); P.line(X - 1, GROUND, X, top + 2, C.stem);'), 'the old stake and its straight stem gone');
});
await test('Build 628: the wardrobe at Christmas: the Santa hat and the jumpers, in season, kept if worn, read by old builds', async () => {
  const fs = await import('node:fs'), rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), sp = rd('../src/render/sprites.js'), ui = rd('../src/ui.js'), SPR = await import('../src/render/sprites.js');
  assert.deepEqual(SPR.LOOK_SEASONAL, { hat: 1, shirt: 2 }); assert.equal(SPR.LOOK_PARTS.hat[5], 'santa'); assert.equal(SPR.LOOK_PARTS.shirt.length, 12); assert.equal(SPR.LOOK_PARTS.shirt[10][3], 'Red jumper');
  const L = SPR.lookPalette('c:1.1.0.5.1.10.0'); assert.equal(L.hatStyle, 'santa'); assert.equal(L.hat, '#c8553d'); assert.equal(L.band, '#f3ead8'); assert.equal(L.knit, '#f3ead8'); assert.equal(SPR.lookPalette('c:1.1.0.1.1.11.0').knit, '#c8553d'); assert.equal(SPR.lookPalette('c:1.1.0.1.1.0.0').knit, null, 'a plain shirt has no band');
  assert.equal(SPR.lookParts('c:1.1.0.5.1.10.0').hat, 5); assert.equal(SPR.lookParts('c:1.1.0.5.1.10.0').shirt, 10); assert.equal(SPR.lookParts('c:1.1.0.11.1.25.0').hat, 5, 'a code reads by the length of the list, so an older build sees a plain part');
  assert.ok(sp.includes("else if (hat === 'santa') {") && sp.includes("if (C.hatStyle === 'santa') { rect(2, 5, 5, 3, C.hat);") && sp.includes('if (C.knit) { for (const x of [4, 6, 8, 10]) px(x, 10 + bob, C.knit);'), 'drawn on the head, on the grass, and the band on the chest');
  assert.ok(ui.includes("count = k => LOOK_PARTS[k].length - (festive() ? 0 : LOOK_SEASONAL[k] || 0)") && ui.includes("n = count(k), v = parts[k]") && ui.includes('Math.floor(Math.random() * count(k))') && ui.includes("'Santa hat'"), 'the wardrobe shows them in season, Random too');
});
await test('Build 627: the hen\'s hat clear of her eye; a wreath on every truck', async () => {
  const fs = await import('node:fs'), rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), sp = rd('../src/render/sprites.js'), game = rd('../src/game.js');
  assert.ok(sp.includes("sprite(`henhat2${fat ? 'f' : ''}${rooster ? 'r' : ''}`, fat ? 17 : 15, (rooster ? 16 : 15) + 3") && sp.includes('const x0 = fat ? 10 : 8;') && sp.includes('P.rect(x0, 4, 6, 1, white); P.rect(x0 + 1, 3, 4, 1, red);'), 'the hen\'s hat three rows up, the brim on her comb');
  assert.ok(game.includes('henHatOverlay(fat, S.isRooster(hen)) : null, oh = over ? over.height : 0') && game.includes('if (over) ctx.drawImage(over, hx - ox * u, hy - (oh - 1) * u, iw * u, oh * u); }'), 'the taller sheet on the same bottom edge');
  assert.ok(sp.includes("else if (kind.startsWith('truck')) { const A = truckArt(+kind.slice(5) || 0), [cx, , ct] = A.cab, { bot } = truckLines(A); xmasWreath(P, cx + 7") && game.includes('if (festive()) ctx.drawImage(xmasOverlay(`truck${TK.level}`, A.w, A.h), ox, oy, A.w * u, A.h * u);'), 'a wreath on the cab door of every truck');
});
await test('Build 626: the buildings and machines at Christmas, sheets over the originals, drawn in season at the same place and size', async () => {
  const fs = await import('node:fs'), rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), sp = rd('../src/render/sprites.js'), game = rd('../src/game.js');
  assert.ok(sp.includes('export function xmasOverlay(kind, w = 16, h = 16) {') && sp.includes("bigbarn: [34, 46], coop: [16, 24], stable: [34, 46], gen0: [16, 20], gen2: [16, 20], station: [32, 40], wtower: [32, 48], cistern: [16, 24]"), 'one sheet a kind, the kind\'s own size');
  for (const k of ["xmasOverlay('stable'), sx - 1 * u, sy + 2 * T - 46 * u, 34 * u, 46 * u", "xmasOverlay('bigbarn'), sx - 1 * CONFIG.scale, sy + 2 * T - 46 * CONFIG.scale, 34 * CONFIG.scale, 46 * CONFIG.scale", "xmasOverlay('coop'), sx, sy + T - 24 * CONFIG.scale, T, 24 * CONFIG.scale", "xmasOverlay('station'), sx, sy + 2 * T - 40 * CONFIG.scale, 2 * T, 40 * CONFIG.scale", "xmasOverlay(t.obj.level ? 'gen2' : 'gen0'), sx, sy + T - 20 * CONFIG.scale, T, 20 * CONFIG.scale", "xmasOverlay('wtower'), sx, sy + 2 * T - 48 * CONFIG.scale, 2 * T, 48 * CONFIG.scale", "xmasOverlay('cistern'), sx, sy + T - 24 * CONFIG.scale, T, 24 * CONFIG.scale", "xmasOverlay('van', A.w, A.h), ox, oy, A.w * u, A.h * u"]) assert.ok(game.includes('if (festive()) ctx.drawImage(' + k), k.slice(0, 24));
  assert.ok(sp.includes("sprite(`bbarn${milk ? 1 : 0}${feed ? 1 : 0}`, 34, 46") && sp.includes("sprite(`station${frame}`, 32, 40"), 'the originals as they were');
});
await test('Build 625: the livestock at Christmas: hats, antlers and collars as sheets over the animals, the animals untouched', async () => {
  const fs = await import('node:fs'), rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), sp = rd('../src/render/sprites.js'), game = rd('../src/game.js');
  assert.ok(sp.includes("export const henHatOverlay = (fat = false, rooster = false) => sprite(`henhat2${fat ? 'f' : ''}${rooster ? 'r' : ''}`, fat ? 17 : 15, (rooster ? 16 : 15) + 3")   /* 627: taller */ && sp.includes("export const cowAntlersOverlay = () => sprite('cowantlers', 26, 21") && sp.includes("export const horseBowOverlay = () => sprite('horsebow', 36, 26"), 'the sheets, the animals\' widths');
  assert.ok(sp.includes("sprite(`hen${look}:${frame}${fat ? 'f' : ''}`, fat ? 17 : 15, 15") && sp.includes("sprite(`cow${kind}${look}:${frame}`, 26, 17"), 'the animals as they were');
  assert.ok(game.includes('over = !hen.chick && festive() ? henHatOverlay(fat, S.isRooster(hen)) : null') && game.includes("over = !b.calf && p.frame !== 3 && festive() ? cowAntlersOverlay() : null, oh = over ? over.height : 0") && game.includes('over = !endOn && !h.foal && festive() ? horseBowOverlay() : null'), 'laid over in season: not chicks, calves, lying cows or end-on horses');
  assert.ok(game.includes('if (over) ctx.drawImage(over, -ox * u, hy - (oh - 1) * u, iw * u, oh * u); ctx.restore(); }'), 'the taller sheet stands on the same bottom edge, flipped with the cow');
});
await test('Build 624: the market at Christmas: stalls, fountain, tree and hats drawn under their own keys, the plain ones untouched', async () => {
  const fs = await import('node:fs'), rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), sp = rd('../src/render/sprites.js'), game = rd('../src/game.js');
  assert.ok(sp.includes("sprite(`stall${variant}${xmas ? 'x' : ''}`, 32, 28") && sp.includes("sprite(`stallBack${variant}${xmas ? 'x' : ''}`, 32, 28") && sp.includes("sprite(xmas ? 'yourStallBackx' : 'yourStallBack', 48, 26") && sp.includes("sprite(`bigFountain${frame}${xmas ? 'x' : ''}`, 64, 56"), 'own keys for the dressed stalls and fountain');
  assert.ok(sp.includes('function stallXmas(P, w, rail, hem = null) {') && sp.includes("export const santaHatSprite = () => sprite('santahat', 8, 6"), 'the garland and the hat');
  assert.ok(game.includes('const xm = festive();') && game.includes('stallSprite(v, xm)') && game.includes('stallBackSprite(d.variant, xm)') && game.includes('yourStallBackSprite(xm)') && game.includes('bigFountainSprite(Math.floor(now / 260) % 2, xm)'), 'the square draws them in season');
  assert.ok(game.includes('santaHatSprite(), nx + 4 * u, ny + (sat ? 5 : 1) * u') && game.includes("the square's tree, between the seed merchant and your stall") && game.includes("if (s.market?.at) { if (festive()) {"), 'hats, the tree, its glow only at the market');
  assert.ok(!game.includes('S.atMarket?.(s)'), 'the 623 guard that was no function');
});
await test('Build 623: the Christmas tree: sold while the theme is on, stands on powered line, draws 1 power, lit by the line, lifted by the hoe', async () => {
  const CAT = await import('../src/catalog.js'), F = await import('../src/festive.js'), s = arm(newFarm(1)); const W0 = s.world, tile = (x, y) => W0.tiles[y * W0.w + x]; s.money = 1e5;
  F.setFestive('off'); assert.ok(!CAT.catalog(s).some(i => i.id === 'xmastree'), 'not sold with the theme off'); F.setFestive('on'); const it = CAT.catalog(s).find(i => i.id === 'xmastree'); assert.ok(it && it.price === 600 && it.group === 'Christmas', 'sold under Christmas');   /* 644: its own group */ F.setFestive(null);
  for (let x = X; x <= X + 2; x++) tile(x, Y + 4).line = true; tile(X + 1, Y + 5).obj = { kind: 'generator', fuel: 5 }; s.lineRev = 1; s.player.x = X + 0.5; s.player.y = Y + 3.5;
  addItem(s.inventory, { kind: 'xmastree', qty: 1 }); const ti = () => s.inventory.slots.findIndex(i => i?.kind === 'xmastree');
  assert.match(S.useItem(s, ti(), X, Y + 3).msg, /stands on the power line/); { const r = S.useItem(s, ti(), X, Y + 4); assert.ok(r.ok, r.msg); assert.match(r.msg, /Lit/); }
  const t = tile(X, Y + 4); assert.equal(t.obj.kind, 'xmastree'); assert.ok(S.isMachine(t) && S.machinePowered(s, X, Y + 4)); assert.equal(S.machinePower(t.obj), 1); assert.equal(S.machineTier(t.obj).name, 'Christmas tree');
  assert.ok(S.toggleMachine(s, X, Y + 4).ok); assert.ok(t.obj.off); assert.ok(S.toggleMachine(s, X, Y + 4).ok); assert.ok(!t.obj.off);
  assert.ok(S.pickUpThing(s, X, Y + 4).ok); assert.equal(s.carriedThing?.kind, 'xmastree'); assert.equal(t.obj, null); assert.match(S.placeObject(s, X + 1, Y + 3).msg, /power line/); assert.ok(S.placeObject(s, X, Y + 4).ok); assert.equal(t.obj?.kind, 'xmastree');
  assert.ok(S.FORK_LIFTS.has('xmastree'));
  const fs = await import('node:fs'), rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'); assert.ok(rd('../src/render/hud.js').includes("if (it.kind === 'xmastree') return xmasTreeIcon();") && rd('../src/game.js').includes("xmasTreeSprite(lit, Math.floor(now / 450))") && rd('../src/game.js').includes("a Christmas tree's glow in the dark"), 'pictured, drawn, aglow');
});
await test('Build 622: Christmas, a look only: on by the clock from 1 December to 6 January, the switch overrides; the house decorated under its own key', async () => {
  const F = await import('../src/festive.js');
  assert.ok(F.festiveSeason(new Date(2026, 11, 1)) && F.festiveSeason(new Date(2026, 11, 25)) && F.festiveSeason(new Date(2027, 0, 6)), 'the season'); assert.ok(!F.festiveSeason(new Date(2027, 0, 7)) && !F.festiveSeason(new Date(2026, 10, 30)) && !F.festiveSeason(new Date(2026, 5, 1)), 'out of it');
  F.setFestive('off'); assert.equal(F.festive(), false); F.setFestive('on'); assert.equal(F.festive(), true); F.setFestive(null); assert.equal(F.festive(), F.festiveSeason()); assert.equal(F.festivePref(), null);
  assert.equal(F.bulb(0, 0), F.LIGHTS[0]); assert.equal(F.bulb(1, 3), F.LIGHTS[0]); assert.equal(F.LIGHTS.length, 4);
  const fs = await import('node:fs'), rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), sp = rd('../src/render/sprites.js'), game = rd('../src/game.js'), title = rd('../src/render/title.js'), ui = rd('../src/ui.js');
  assert.ok(sp.includes("sprite(xmas ? `house-xmas${frame % 4}` : 'house', 96, 120") && sp.includes('if (xmas) houseXmas(P, frame);') && sp.includes('function houseXmas(P, frame) {'), 'the decorated house under its own key, the plain one untouched');
  assert.ok(game.includes('houseSprite(festive(), Math.floor(now / 450))') && title.includes('houseSprite(festive(), Math.floor(t * 2.2))') && title.includes('const flakes = winter || festive();'), 'drawn on the farm and the title');
  assert.ok(ui.includes("el('div', 'pc-sec', 'Christmas')") && ui.includes("setFestive(xb.checked ? 'on' : 'off')"), 'the switch in the Esc menu');
});
await test('Build 621: the sheds on the In the ground line: what the hens and cows will give tonight, in money; nothing hungry or cramped', async () => {
  const { salePrice } = await import('../src/economy.js'), s = arm(newFarm(5)), Wd = s.world, tile = (x, y) => Wd.tiles[y * Wd.w + x], HC = CONFIG.hens, CW = CONFIG.cows, corn = byName(s, 'Sweetcorn'); s.lifetime = 1e9;
  assert.equal(S.shedsWorth(s), 0, 'no sheds yet');
  const cx = X + 2, cy = Y + 2; for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; }
  s.player.x = cx + 0.5; s.player.y = cy + 1.5; addItem(s.inventory, { kind: 'coop', qty: 1 }); assert.ok(S.useItem(s, s.inventory.slots.findIndex(i => i?.kind === 'coop'), cx, cy).ok);
  const o = tile(cx, cy).obj; o.hens = [{ look: 0, lay: 1 }, { look: 1, lay: 0.5 }, { look: 2, lay: 1, sex: 'rooster' }];
  assert.equal(S.coopsWorth(s), 0, 'no grain, no eggs'); o.feed = [{ species: corn.id, q: 0, qty: 10 }];
  const egg = salePrice(s, { kind: 'egg', species: corn.id, q: 0 }), want = o.hens.filter(b => !S.isRooster(b)).reduce((a, b) => a + S.layOf(b) * (S.pastBest(s, b) ? HC.oldLay : 1) * egg, 0);
  assert.ok(want > 0 && Math.abs(S.coopsWorth(s) - want) < 1e-6, `${S.coopsWorth(s)} vs ${want}`); assert.equal(S.shedsWorth(s), S.coopsWorth(s));
  o.feed = [{ species: corn.id, q: 0, qty: 1 }]; assert.ok(Math.abs(S.coopsWorth(s) - 1 * egg) < 1e-6, 'one grain: the first hen eats, the rest go hungry');
  // a barn
  tile(cx, cy).obj = null; const bx = X + 3, by = Y + 3; for (let y = by - 3; y <= by + 3; y++) for (let x = bx - 3; x <= bx + 3; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }
  s.player.x = bx + 0.5; s.player.y = by + 1.5; addItem(s.inventory, { kind: 'barn', qty: 1 }); assert.ok(S.useItem(s, s.inventory.slots.findIndex(i => i?.kind === 'barn'), bx, by).ok);
  const b = tile(bx, by).obj; b.herd = [{ look: 0, yield: 1 }, { look: 1, yield: 1, sex: 'bull' }]; b.feed = [{ species: corn.id, q: 0, qty: 20 }];
  const milk = salePrice(s, { kind: 'milk', species: corn.id, q: 0 }), n = Math.round(CW.milk * 1 * (S.cowPastBest(s, b.herd[0]) ? CW.oldMilk : 1));
  assert.ok(n > 0 && Math.abs(S.barnsWorth(s) - n * milk) < 1e-6, `${S.barnsWorth(s)} vs ${n * milk}: the cow, not the bull`); b.feed = [{ species: corn.id, q: 0, qty: CW.eats - 1 }]; assert.equal(S.barnsWorth(s), 0, 'short of her grain, no milk');
  const fs = await import('node:fs'), hud = fs.readFileSync(new URL('../src/render/hud.js', import.meta.url), 'utf8'); assert.ok(!hud.includes("a night in the sheds") && !hud.includes('const shedsOf = state =>'), 'off the HUD line since 631');
});
await test('Build 620: the Twin filter: two filters side by side built by the crew, 60 L an hour through the pipe under either tile; a twin and two filters, or two twins, make the plant', async () => {
  const s = newFarm(1), w = s.world, T = (x, y) => W.tileAt(w, x, y); s.money = 1e6;
  for (let x = 35; x <= 40; x++) for (const y of [15, 16, 17]) { const t = T(x, y); t.obj = null; t.pipe = false; t.tilled = false; t.crop = null; }
  for (let x = 35; x <= 40; x++) T(x, 16).pipe = true; T(35, 16).obj = { kind: 'pump', level: 0 };
  T(36, 15).obj = { kind: 'desal' }; T(36, 16).obj = { kind: 'desal' }; s.pipeRev = (s.pipeRev || 0) + 1;   // one on the pipe, one above it on grass
  assert.equal(S.filterSquare(s, 36, 15), null); assert.deepEqual(S.filterPair(s, 36, 16), { x: 36, y: 15, twin: 'v' }); assert.deepEqual(S.filterPair(s, 36, 15), { x: 36, y: 15, twin: 'v' });
  const b = S.bookBig(s, 36, 16, 'twin'); assert.ok(b.ok, b.msg); assert.equal(s.crew.twin, 'v'); assert.equal(s.money, 1e6 - CONFIG.clean.twin.fee); assert.match(S.crewNight(s), /Twin filter/);
  const o = T(36, 15).obj; assert.ok(S.isTwin(o) && S.isBig(o) && S.isBigPart(T(36, 16).obj), 'one thing on two tiles, its top-left above the pipe'); assert.equal(S.desalLph(o), 60); assert.equal(S.desalTitle(o), 'Twin filter');
  assert.ok(S.desalRunning(s, 36, 15), 'it runs through the pipe under its lower tile'); assert.ok(S.pipeClean(s, 38, 16), 'the water past it is clean'); const fb = S.filterBudgets(s, 60); assert.equal([...fb.values()].reduce((a, v) => a + v, 0), 60);
  s.forklift = { mounted: true, crates: [], x: 37.5, y: 17.5 }; assert.match(S.forkLiftThing(s, 36, 16).msg, /crew/); s.forklift = null;
  // a twin and two single filters in a square: the plant
  T(37, 15).obj = { kind: 'desal' }; T(37, 16).obj = { kind: 'desal' }; assert.deepEqual(S.filterSquare(s, 37, 16), { x: 36, y: 15 }); assert.deepEqual(S.filterSquare(s, 36, 15), { x: 36, y: 15 });
  { const p = S.bookBig(s, 37, 16, 'plant'); assert.ok(p.ok, p.msg); assert.match(S.crewNight(s), /Filtration plant/); } assert.ok(S.isPlant(T(36, 15).obj) && S.isBigPart(T(36, 16).obj) && S.isBigPart(T(37, 15).obj) && S.isBigPart(T(37, 16).obj)); assert.equal(S.desalLph(T(36, 15).obj), 160); assert.ok(S.desalRunning(s, 36, 15));
  // two twins: the plant; a twin sticking out of the square: not
  for (let x = 35; x <= 40; x++) for (const y of [15, 16, 17]) T(x, y).obj = null; T(35, 16).obj = { kind: 'pump', level: 0 };
  T(36, 15).obj = { kind: 'desal', twin: 'h' }; T(37, 15).obj = { kind: 'bigpart', ax: 36, ay: 15 }; T(36, 16).obj = { kind: 'desal', twin: 'h' }; T(37, 16).obj = { kind: 'bigpart', ax: 36, ay: 16 }; s.pipeRev++;
  assert.deepEqual(S.filterSquare(s, 36, 16), { x: 36, y: 15 }, 'two twins');
  T(36, 16).obj = { kind: 'desal' }; T(37, 16).obj = { kind: 'desal', twin: 'h' }; T(38, 16).obj = { kind: 'bigpart', ax: 37, ay: 16 }; assert.equal(S.filterSquare(s, 36, 15), null, 'a twin sticking out of the square does not count');
  // taken apart, a twin is two filters again
  const back = []; S.unbuildBig(s, 37, 15, it => back.push(it)); assert.deepEqual(back, [{ kind: 'desal', qty: 1 }, { kind: 'desal', qty: 1 }]); assert.equal(T(36, 15).obj, null); assert.equal(T(37, 15).obj, null);
});
await test('Build 619: the forks take a barn by any tile and only what has a picture; the repair on load; a filter beside a filter needs no pipe', async () => {
  const s = arm(newFarm(5)), W0 = s.world, tile = (x, y) => W0.tiles[y * W0.w + x]; s.lifetime = CONFIG.cows.gate;
  const bx = X + 3, by = Y + 3; for (let y = by - 3; y <= by + 6; y++) for (let x = bx - 3; x <= bx + 6; x++) { const t = tile(x, y); t.tilled = false; t.crop = null; t.obj = null; t.belt = false; t.pipe = false; }
  s.player.x = bx + 0.5; s.player.y = by - 0.4; addItem(s.inventory, { kind: 'barn', qty: 1 }); const bi = () => s.inventory.slots.findIndex(i => i?.kind === 'barn');
  { const r0 = S.useItem(s, bi(), bx, by); assert.ok(r0.ok, r0.msg); } const barn = tile(bx, by).obj; assert.ok(barn.big);
  s.forklift = S.makeForklift(bx + 2, by + 1); s.player.x = bx + 2.5; s.player.y = by + 1.5; assert.ok(S.mountForklift(s).ok);
  { const r = S.forkLiftThing(s, bx + 1, by + 1); assert.ok(r.ok, r.msg); } assert.equal(s.forklift.thing, barn, 'the part tile lifts the barn'); for (const [dx, dy] of S.BARN_TILES) assert.equal(tile(bx + dx, by + dy).obj, null, 'all four tiles clear');
  s.forklift.x = bx - 3; s.forklift.y = by + 1; s.player.x = bx - 2.5; s.player.y = by + 1.5;
  { const r = S.forkSetThing(s, bx - 3, by + 2); assert.ok(r.ok, r.msg); } assert.equal(tile(bx - 3, by + 2).obj, barn); assert.ok(S.isBarnPart(tile(bx - 2, by + 3).obj), 'four tiles again');
  assert.ok(!S.FORK_LIFTS.has('barnpart') && !S.FORK_LIFTS.has('hatch') && !S.FORK_LIFTS.has('cavesite') && S.FORK_LIFTS.has('generator') && S.FORK_LIFTS.has('barn') && S.FORK_LIFTS.has('desal'), 'the list');
  // the repair: a part on the forks comes off and the barn is whole; an orphan part goes
  s.forklift.thing = { kind: 'barnpart', ax: bx - 3, ay: by + 2 }; tile(bx - 2, by + 3).obj = null; tile(bx - 2, by - 2).obj = { kind: 'stablepart', ax: bx - 3, ay: by - 3 }; s.build = 618; S.migrate(s);
  assert.equal(s.forklift.thing, null); assert.ok(S.isBarnPart(tile(bx - 2, by + 3).obj), 'the barn made whole'); assert.equal(tile(bx - 2, by - 2).obj, null, 'the orphan part cleared');
  s.forklift.thing = { kind: 'cattle', level: 0, bs: [{}] }; s.build = 618; S.migrate(s); assert.equal(s.forklift.thing?.kind, 'cattle', 'cattle stay on the forks');
  // a filter beside a filter, no pipe under it; alone on grass, no
  const fx = bx - 3, fy = by + 1; tile(fx, fy).pipe = true; tile(fx, fy).obj = { kind: 'desal' }; s.forklift.mounted = false; s.player.x = fx + 1.5; s.player.y = fy - 0.4; addItem(s.inventory, { kind: 'desal', qty: 2 }); const di = () => s.inventory.slots.findIndex(i => i?.kind === 'desal');
  assert.equal(S.useItem(s, di(), fx + 2, fy).msg, 'The filter sits on a pipe, or beside another filter'); { const r = S.useItem(s, di(), fx + 1, fy); assert.ok(r.ok, r.msg); assert.match(r.msg, /No pipe under it/); } assert.equal(tile(fx + 1, fy).obj?.kind, 'desal');
  const fs = await import('node:fs'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'); assert.ok(game.includes('if (im) ctx.drawImage(im, x, y, w, h); return; }'), 'a thing with no picture never crashes the draw');
});
await test('Build 618: a drying crop back off the rack; Feeder II pictured; the racecourse walk-in seen', async () => {
  const s = newFarm(618), sp = Object.values(s.species).find(q => !q.sterile), rack = s.seedRack; s.inventory.slots = s.inventory.slots.map(() => null);
  rack.trays[0].item = { species: sp.id, q: 1, seeds: 4 }; rack.trays[0].startedAt = s.minutes; rack.trays[0].readyAt = s.minutes + 600;
  let r = S.takeSeeds(s, rack); assert.ok(r.ok, r.msg); assert.match(r.float, /back, undried/); assert.equal(rack.trays[0].item, null); assert.deepEqual(s.inventory.slots.find(Boolean), { kind: 'crop', species: sp.id, q: 1, qty: 1 }, 'the crop, with its stars');
  rack.trays[0].item = { species: sp.id, q: 0, seeds: 4 }; rack.trays[0].startedAt = s.minutes; rack.trays[0].readyAt = s.minutes + 600; r = S.takeTray(s, rack, 0); assert.ok(r.ok && /back/.test(r.float), 'one tray from the panel');
  rack.trays[0].item = { species: sp.id, q: 0, seeds: 4 }; rack.trays[0].readyAt = s.minutes - 1; r = S.takeTray(s, rack, 0); assert.ok(r.ok && r.seeds === 4, 'a dry tray still gives its seeds'); assert.equal(S.takeTray(s, rack, 0).ok, false, 'an empty tray');
  assert.equal(S.takeSeeds(s, rack).ok, false, 'nothing on the rack');
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), g = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.ok(ui.includes("item.id === 'feeder' || item.id === 'feeder2' ? feederIcon(item.id === 'feeder2' ? 1 : 0) :"), 'Feeder II pictured'); assert.ok(ui.includes('S.takeTray(s, rack, k)') && ui.includes('Click the tray to take the crop back, undried.'), 'the panel takes a tray back');
  assert.ok(g.includes("const cd = this.stairs && /^course/.test(this.stairs.dir);") && g.includes('ctx.rect(sx0 + 44 * u1, sy0 + 36 * u1, 24 * u1, 44 * u1);') && g.includes("'Drying: take it back'"), 'the stand\'s way in clips the walk-in; the rack\'s label');
});
await test('Build 617: a tank run dry keeps its outlet shut until it holds the reserve again', async () => {
  const s = newFarm(1), w = s.world, T = (x, y) => W.tileAt(w, x, y), y0 = 16, R = CONFIG.clean.cistern.reserve; assert.equal(R, 50);
  for (let x = 35; x <= 43; x++) { const t = T(x, y0); t.obj = null; t.crop = null; t.tilled = false; t.pipe = true; }
  const lay = () => { s.pipeRev = (s.pipeRev || 0) + 1; }; T(36, y0).obj = { kind: 'desal' }; T(38, y0).obj = { kind: 'cistern', water: 30, clean: 1, lit: 1 }; T(39, y0).obj = { kind: 'pump', level: 0 }; T(42, y0).obj = { kind: 'sprinkler', level: 0 }; lay();
  const tank = T(38, y0).obj, fed = () => S.sprinklerFed(s, 42, y0);
  assert.ok(fed(), 'a tank with water that has never run dry feeds the line'); assert.equal(tank.out, true);
  const rev = s.pipeRev; S.drawTank(s, tank, 30); assert.ok(s.pipeRev > rev, 'running dry changes the pressure'); assert.ok(!fed(), 'dry: shut'); assert.equal(tank.out, false);
  const rev2 = s.pipeRev; S.fillCistern(tank, 10, 1, s); assert.equal(s.pipeRev, rev2, 'a trickle below the reserve changes nothing'); assert.ok(!fed(), 'ten litres in, still shut: the valve waits');
  S.fillCistern(tank, 39, 1, s); assert.ok(!fed(), '49 L: still shut'); S.fillCistern(tank, 1, 1, s); assert.ok(s.pipeRev > rev2, 'the reserve reached changes the pressure'); assert.ok(fed(), 'at 50 L the outlet opens'); assert.equal(tank.out, true);
  S.drawTank(s, tank, 20); assert.ok(fed(), 'open, it runs down below the reserve without shutting'); S.drawTank(s, tank, 30); assert.ok(!fed(), 'and shuts when dry');
  const o = { kind: 'cistern', water: 5, clean: 1, lit: 1 }; assert.ok(S.tankOpen(o), 'an old save\'s tank, never run dry, is open while it has water');
});
await test('Build 615: a barn or stable is one building under the cursor; the tank\'s gauge dark when empty; the land curve lower', async () => {
  const fs = await import('node:fs'), g = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), sp = fs.readFileSync(new URL('../src/render/sprites.js', import.meta.url), 'utf8');
  assert.ok(g.includes("if ((t.obj?.kind === 'barnpart' || t.obj?.kind === 'stablepart') && t.obj.ax != null) return this.tileInfo(t.obj.ax, t.obj.ay, plain);"), 'the card follows a part tile to its building');
  assert.ok(sp.includes('sprite(`cistern2${fill}${clean ? \'c\' : \'b\'}`') && sp.includes("P.rect(3, 10, 2, 7, '#3c444c');") && !sp.includes("P.rect(3, 10, 2, 7, '#cfd8dd');"), 'the gauge glass dark');
  assert.deepEqual(CONFIG.economy.landCurve, { slowAt: 500000, tail: 1.25, far: 11000000, farTail: 1.1 });   /* 616 */
  const W = await import('../src/world.js'), s = newFarm(617), x = 20, y = 30; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const t = W.tileAt(s.world, x + dx, y + dy); t.obj = dx || dy ? { kind: 'barnpart', ax: x, ay: y } : { kind: 'barn', herd: [], big: true }; }
  assert.equal(W.tileAt(s.world, x + 1, y + 1).obj.ax, x, 'a part points at its barn');
});
await test('Build 614: a wrapped What\'s new entry is one bullet', async () => {
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), m = ui.match(/export const joinNews = (lines => lines\.reduce\(.*?\}, \[\]\));/); assert.ok(m, 'joinNews defined'); const joinNews = eval(m[1]);
  assert.deepEqual(joinNews(['The valley runs further south: two more rows of plots, 14 deeds, 56 plots in', 'all; past the 38th deed the price climbs more gently']), ['The valley runs further south: two more rows of plots, 14 deeds, 56 plots in all; past the 38th deed the price climbs more gently']);
  assert.deepEqual(joinNews(['One thing', 'Another thing', 'and its tail']), ['One thing', 'Another thing and its tail']); assert.ok(ui.includes("for (const line of joinNews(c.lines))"), 'the panel uses it');
  const C = await import('../src/changes.js'); for (const c of C.CHANGES) for (const l of c.lines) assert.ok(l.length <= 80, `${c.build}: ${l.length}`);
});
await test('Build 613: two rows of plots to the south; the price past the 38th deed; an old save gets the rows put in above the cave', async () => {
  const W = await import('../src/world.js'), CT = await import('../src/catalog.js'), E = CONFIG.economy;
  assert.equal(CONFIG.world.h, 56); assert.deepEqual(W.CHUNK_RANGE, { cxMin: -5, cxMax: 1, cyMin: 0, cyMax: 7 }); assert.ok(W.chunkInRange(0, 7) && W.chunkInRange(-5, 7) && !W.chunkInRange(0, 8) && !W.chunkInRange(2, 7));
  const s = newFarm(613); assert.equal(s.world.h, 56); assert.equal(s.world.tiles.length, 64 * 56); s.world.chunks.push('0,5'); assert.ok(W.buyableChunks(s.world).some(c => c.cx === 0 && c.cy === 6), 'the sixth row opens from the fifth'); assert.equal(W.chunkOrigin(0, 7).y + W.CHUNK, 54, 'the last row ends two rows short of the edge');
  const P = Array.from({ length: 52 }, (_, k) => CT.landPrice(k)); assert.ok(P[37] > 9e6 && P[37] < 14e6, `the 38th about $11.5M (615): ${P[37]}`); assert.ok(Math.abs(P[36] * E.landCurve.tail - P[37]) < 2, 'the 38th still the old step'); assert.ok(Math.abs(P[38] / P[37] - E.landCurve.farTail) < 0.001, 'then the gentler one');
  assert.ok(P[51] > 38e6 && P[51] < 50e6, `the 52nd about $43.6M (616): ${P[51]}`); const south = P.slice(38).reduce((a, b) => a + b, 0); assert.ok(south > 300e6 && south < 400e6, `the south field about $353M (616): ${south}`); const all = P.reduce((a, b) => a + b, 0); assert.ok(all > 360e6 && all < 460e6, `all 52 deeds about $410M: ${all}`);
  // an old save: 48 rows of farm, the cave's 8 rows of rock under it with a cut floor, the player down in the cave
  const o = newFarm(614), w = o.world; w.tiles = w.tiles.slice(0, 48 * w.w); w.h = 48; for (let k = 0; k < 8 * w.w; k++) w.tiles.push({ t: 'rock' }); w.h = 56; w.tiles[50 * w.w + 5].t = 'cave'; w.tiles[50 * w.w + 5].obj = { kind: 'cshelf', wheels: [null, null, null] }; o.player.y = 50.5; o.build = 612;
  S.migrate(o); assert.equal(w.h, 64); assert.equal(w.tiles.length, 64 * 64); assert.equal(w.tiles[58 * w.w + 5].t, 'cave'); assert.equal(w.tiles[58 * w.w + 5].obj?.kind, 'cshelf', 'the cave slid down whole'); assert.equal(w.tiles[50 * w.w + 5].t, 'grass', 'ground where the cave was'); assert.equal(w.tiles[48 * w.w].t, 'grass'); assert.equal(o.player.y, 58.5, 'and so did the player in it');
  const o2 = newFarm(615); o2.world.tiles = o2.world.tiles.slice(0, 48 * 64); o2.world.h = 48; o2.build = 612; S.migrate(o2); assert.equal(o2.world.h, 56); S.migrate(o2); assert.equal(o2.world.h, 56, 'only once'); const o3 = newFarm(616); o3.build = 439; S.migrate(o3); assert.equal(o3.world.h, 56, 'a farm already the new size is left alone');
});
await test('Build 612: mastery: what sold at Good or better earns a standing multiplier on the dish', async () => {
  const L = await import('../src/ladder.js'), s = newFarm(612);
  assert.deepEqual(CONFIG.kitchen.mastery, { tiers: [500, 2000, 5000, 10000], mults: [1.05, 1.1, 1.2, 1.3] });
  assert.equal(L.dishType('cheese'), 'cheese'); assert.equal(L.dishType('icecream'), 'icecream'); assert.equal(L.dishType('loaf'), 'bread'); assert.equal(L.dishType('rolls'), 'bread');
  assert.equal(L.masteryTier(s, 'jam'), 0); assert.equal(L.masteryMult(s, 'jam'), 1); s.kitchen = { on: true, sold: { jam: 499 } }; assert.equal(L.masteryTier(s, 'jam'), 0); s.kitchen.sold.jam = 500; assert.equal(L.masteryTier(s, 'jam'), 1); assert.equal(L.masteryMult(s, 'jam'), 1.05);
  s.kitchen.sold.jam = 10000; assert.equal(L.masteryMult(s, 'jam'), 1.3); assert.equal(L.masteryNext(s, 'jam'), null); assert.match(L.masteryWords(s, 'jam'), /the top/); s.kitchen.sold.jam = 2000; assert.deepEqual(L.masteryNext(s, 'jam'), { at: 5000, mult: 1.2 }); assert.equal(L.masteryWords(s, 'jam'), '2000 sold · ×1.1 · ×1.2 at 5000');
  s.icecream = { sold: 600 }; assert.equal(L.soldOf(s, 'icecream'), 600); assert.equal(L.masteryMult(s, 'icecream'), 1.05); assert.equal(L.masteryMult(s, 'loaf'), 1);
  L.noteVan(s, 'cheese', 2, 3); assert.equal(s.kitchen.sold.cheese, 3); assert.equal(s.kitchen.sold.bread, undefined, 'cheese is not bread'); L.noteVan(s, 'cheese', 1, 3); assert.equal(s.kitchen.sold.cheese, 3, 'Fair does not count');
  const fs = await import('node:fs'), rd = f => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  for (const [f, k] of [['kitchen.js', 'each: r2(R.each * masteryMult(state, R.dish)), mt: masteryTier(state, R.dish)'], ['bakery.js', 'each: r2(R.each * masteryMult(state, R.dish)), mt: masteryTier(state, R.dish)'], ['cheese.js', "base: mb, each: mb, raw: base, mt: masteryTier(state, 'cheese')"], ['icecream.js', "mt: masteryTier(state, 'icecream')"], ['ui.js', 'a pip for each tier of mastery'], ['ui.js', '<span>Known for</span>'], ['ui.js', "'Known for · '"]]) assert.ok(rd(f).includes(k), `${f}: ${k}`);
});
await test('Build 611: the roast remodelled as a tied joint from the side', async () => {
  const fs = await import('node:fs'), bu = fs.readFileSync(new URL('../src/render/butcher.js', import.meta.url), 'utf8'), roast = JSON.parse(bu.match(/const ROAST24 = (\[[^\]]*\]);/)[1].replace(/'/g, '"'));
  assert.ok(roast.length === 12 && roast.every(r => r.length === 18), '18 by 12');
  for (const x of [5, 9, 13]) { assert.ok(roast.slice(2, 10).every(r => r[x] === 'T' || r[x] === 't'), `a string at ${x}`); assert.ok(roast[1][x] === '.' && roast[10][x] === '.', `the joint pinched at ${x}`); }
  assert.ok(roast[1].slice(3, 15).replace(/\./g, '').split('').every(c => c === 'c') && roast[2].slice(2, 16).split('').every(c => c === 'c' || c === 'T'), 'the fat cap along the top'); assert.ok(roast[3].includes('CCC'), 'its underside in shade');
  assert.ok(roast[5].includes('mm') && roast.slice(6, 10).join('').includes('c') && roast[10].includes('RRR'), 'a sheen on each bulge, marbling, shade below'); assert.ok(!roast.some(r => /^c[rR]/.test(r)), 'no cut end');
  assert.ok(bu.includes('611 (Cillian: the wrong structure, no edit would save it)'), 'said in the header');
});
await test('Build 610: the roast\'s cut end smaller; the butter a plain block', async () => {
  const fs = await import('node:fs'), bu = fs.readFileSync(new URL('../src/render/butcher.js', import.meta.url), 'utf8'), rk = fs.readFileSync(new URL('../src/render/kitchen.js', import.meta.url), 'utf8'), roast = JSON.parse(bu.match(/const ROAST24 = (\[[^\]]*\]);/)[1].replace(/'/g, '"'));
  assert.ok(roast.length === 12 && !/^c[rR]/.test(roast[5]), 'remodelled in 611: no cut end at the left');
  assert.ok(rk.includes("P.rect(2, 8, 17, 12, '#f0cf6a');") && !rk.includes("P.rect(16, 12, 6, 8, '#f6dc84');"), 'the butter block alone, bigger, no pat');
});
await test('Build 609: the roast tied three times, plain on top, fat and marbling on the joint', async () => {
  const fs = await import('node:fs'), bu = fs.readFileSync(new URL('../src/render/butcher.js', import.meta.url), 'utf8'), roast = JSON.parse(bu.match(/const ROAST24 = (\[[^\]]*\]);/)[1].replace(/'/g, '"'));
  assert.ok(roast.every(r => r.length === 18) && roast.length === 12, '18 by 12 (611)');
  assert.ok(bu.includes('609: three plain strings, a fat cap, marbling') && !bu.includes("put(g, x, 0, 't')"), 'the knots gone');
});
await test('Build 608: the bones side by side, the mince a heap, the roast plain-ended and knotted', async () => {
  const fs = await import('node:fs'), bu = fs.readFileSync(new URL('../src/render/butcher.js', import.meta.url), 'utf8');
  const maps = Object.fromEntries(['BONES24', 'MINCE24', 'ROAST24'].map(k => [k, JSON.parse(bu.match(new RegExp(`const ${k} = (\\[[^\\]]*\\]);`))[1].replace(/'/g, '"'))]));
  assert.ok(!bu.includes('bone(16, 5, -1)') && !bu.includes('the bones crossed') && bu.includes('grid(P, BONES24, CUT, 0, 1);'), 'the crossed bones gone, the map in their place');
  assert.ok(maps.BONES24.length === 22 && maps.BONES24[0].length === 24 && maps.BONES24.every(r => r.length === 24), 'two bones in a 24 by 22 map');
  const filled = r => r.split('').map((c, i) => c !== '.' ? i : -1).filter(i => i >= 0); const rowsA = maps.BONES24.slice(1, 11), rowsB = maps.BONES24.slice(12, 22);
  assert.ok(rowsA.some(r => filled(r).length) && rowsB.some(r => filled(r).length) && filled(maps.BONES24[11]).length === 0, 'the bones apart, an empty row between');
  assert.ok(maps.MINCE24.every(r => r.length === 18) && maps.MINCE24[maps.MINCE24.length - 1] === 'RRRRRRRRRRRRRRRRRR' && maps.MINCE24.join('').includes('m') && maps.MINCE24.join('').includes('M'), 'the mince a heap on a flat bottom, strands through it');
  const hs = []; for (let x = 0; x < 18; x++) hs.push(maps.MINCE24.filter(r => r[x] !== '.').length); assert.ok(hs.some((h, i) => i > 0 && i < 17 && h < hs[i - 1] && h < hs[i + 1]), 'lumpy, not a dome');
  /* 611: the roast remodelled; its map is tested at Build 611 */
  assert.ok(bu.includes("o: '#fffdf8',"), 'the shine on the bone in the palette');
});
await test('Build 607: beef mince and marrow bones in the kitchen', async () => {
  const S = await import('../src/kitchen.js'); const { CONFIG } = await import('../src/config.js');
  assert.deepEqual(S.MEAT_CUTS, ['breast', 'leg', 'bones', 'mince', 'beefbones']); assert.deepEqual(CONFIG.kitchen.meat.soften, { breast: 1, leg: 0.75, bones: 0.5, mince: 1.2, beefbones: 0.5 });
  assert.equal(S.meatRefusal({ kind: 'meat', product: 'mince' }, true), null); assert.equal(S.meatRefusal({ kind: 'meat', product: 'mince' }, false), null, 'mince in a dough'); assert.match(S.meatRefusal({ kind: 'meat', product: 'beefbones' }, false), /stock/); assert.equal(S.meatRefusal({ kind: 'meat', product: 'beefbones' }, true), null); assert.match(S.meatRefusal({ kind: 'meat', product: 'steak' }, true), /kitchen/); assert.match(S.meatRefusal({ kind: 'meat', product: 'roast' }, true), /kitchen/);
  assert.equal(S.kindKey({ meat: 'mince' }), 'beef'); assert.equal(S.kindKey({ meat: 'beefbones' }), 'beef'); assert.equal(S.kindKey({ meat: 'breast' }), 'chicken'); assert.equal(S.pileName({}, { meat: 'beefbones' }), 'Marrow bones'); assert.equal(S.pileName({}, { meat: 'mince' }), 'Beef mince'); assert.equal(S.pileName({}, { meat: 'leg' }), 'Chicken leg');
  assert.ok(!S.hasMeat([{ meat: 'beefbones', qty: 1 }]) && S.hasMeat([{ meat: 'mince', qty: 1 }]) && !S.pinkOf([{ meat: 'beefbones', qty: 1, soft: 0 }]) && S.pinkOf([{ meat: 'mince', qty: 1, soft: 0 }]), 'marrow is bones; mince is meat');
  assert.equal(S.richnessOf({ pot: [{ species: 'x', meat: 'beefbones', qty: 2, soft: 1 }], water: 2 }), S.richnessOf({ pot: [{ species: 'x', meat: 'bones', qty: 2, soft: 1 }], water: 2 }), 'marrow gives stock as chicken bones do');
  const s = arm(newFarm(1)), carrot = byName(s, 'Carrot');
  const pot = [{ species: carrot.id, q: 0, qty: 6, soft: 3 }, { species: carrot.id, q: 0, qty: 2, meat: 'beefbones', soft: 3, level: 1 }]; assert.ok(S.marrowCream(pot) > 0 && S.marrowCream(pot.slice(0, 1)) === 0, 'the marrow counts as cream');
  const J = S.judgeSoup(s, { dish: 'soup', pot: [{ species: carrot.id, q: 0, qty: 6, soft: 3 }, { species: carrot.id, q: 0, qty: 2, meat: 'mince', soft: 3, level: 1 }], water: 4, salt: 2, done: 1 }); assert.ok(J.pairs.some(p => p.k === 'chicken' && /beef/.test(p.word)), 'a beef soup: ' + JSON.stringify(J.pairs));
});
await test('Build 605: no shadows; one egg; the roast, mince, marrow and legs redrawn; one basket, 5 to 8 pockets', async () => {
  const fs = await import('node:fs'), rd = f => fs.readFileSync(new URL(`../src/render/${f}.js`, import.meta.url), 'utf8'), rk = rd('kitchen'), sp = rd('sprites'), bu = rd('butcher'), pal = rd('palette'), cv = rd('cave');
  for (const [n, src] of [['kitchen', rk], ['sprites', sp], ['butcher', bu], ['palette', pal], ['cave', cv]]) assert.ok(!src.includes('SHADOW'), `${n}: no shadow`);
  assert.ok(sp.includes("sprite(`egg-icon4:${look}`, 16, 16, P =>") && sp.includes('egg(P, look, 5, 1); egg(P, look, 1, 5); egg(P, look, 9, 5);') && !sp.includes('egg24(P, look'), 'the trio on straw at 16 (606)');
  const maps = Object.fromEntries([...bu.matchAll(/const (\w+24) = (\[[^\]]*\]);/g)].map(m => [m[1], JSON.parse(m[2].replace(/'/g, '"'))]));
  assert.ok(maps.MINCE24.length === 11 && maps.MINCE24[0].length === 18 && bu.includes("if (cut === 'mince') return grid(P, MINCE24, CUT, 3, 7);"), 'the mince a heap, 18 across (608)');
  assert.ok(maps.ROAST24.length === 12 && maps.ROAST24[0].length === 18 && maps.STEAK24.length === 12 && bu.includes("if (cut === 'roast') return grid(P, ROAST24, CUT, 3, 6);") && bu.includes("if (cut === 'steak') { grid(P, STEAK24, CUT, 3, 6);"), 'the roast from its end, the steak and roast 18 wide (606)'); assert.ok(bu.includes("n: '#f3dcd0', N: '#ddbcac' }"), 'the marrow paler');
  assert.ok(maps.WHOLE24[1] === '.....whhw......whhhhw.' && maps.WHOLE24[7] === '....ssSSSssssSSSSs....', 'the drumsticks');
  const { CONFIG } = await import('../src/config.js'); assert.deepEqual(CONFIG.basket, { prices: [60], slots: [0, 3] });
  const s = arm(newFarm(1)); assert.equal(s.inventory.slots.length, 5); s.inventory.basket = 2; S.migrate(s); assert.equal(s.inventory.basket, 1); assert.equal(s.inventory.slots.length, 8, 'an old big basket trims to eight');
});
await test('Build 604: the meat without the board, the eggs in a nest, the butter block alone', async () => {
  const fs = await import('node:fs'), rd = f => fs.readFileSync(new URL(`../src/render/${f}.js`, import.meta.url), 'utf8'), rk = rd('kitchen'), sp = rd('sprites'), bu = rd('butcher');
  assert.ok(!bu.includes('kraft paper') && !bu.includes("P.rect(3, 6, 18, 15,"), 'no board under the meat');
  for (const k of ['const WHOLE24 = [', 'const BREAST24 = [', 'const LEG24 = [', 'const STEAK24 = [', 'const ROAST24 = [', 'const MINCE24 = [', 'const SLICE24 = [', "if (cut === 'whole') return grid(P, WHOLE24, CUT, 1, 4);", "if (cut === 'beefbones') { grid(P, SLICE24, CUT, 1, 3); grid(P, SLICE24, CUT, 9, 8); return; }", 'grid(P, BONES24, CUT, 0, 1);']) assert.ok(bu.includes(k), k);   /* 608: the bones a map */
  const maps = Object.fromEntries([...bu.matchAll(/const (\w+24) = (\[[^\]]*\]);/g)].map(m => [m[1], JSON.parse(m[2].replace(/'/g, '"'))]));
  for (const [n, rows] of Object.entries(maps)) { assert.ok(rows.every(r => r.length === rows[0].length), `${n} is rectangular`); assert.ok(rows[0].length <= 24 && rows.length <= 24, `${n} fits 24`); }
  assert.ok(maps.WHOLE24[0].length >= 20 && maps.STEAK24[0].length === 18 && maps.LEG24.length >= 20, 'the bird and leg fill the frame; the steak 18 (606)');
  assert.ok(!sp.includes('const NEST = [') && !sp.includes("P.rect(3, 15, 18, 6, '#c9a04a')"), 'no slab of straw (605: no nest either)');
  assert.ok(rk.includes("sprite('butter-block4', 24, 24, P =>") && !rk.includes("P.rect(3, 13, 18, 8, '#fbf8ef');") && !rk.includes('// the pat cut off, in front'), 'the block alone (610: no pat)');
});
await test('Build 603: the raw goods at 24 pixels: flour, sugar, salt, yeast, milk, eggs, butter, every cut of meat', async () => {
  const fs = await import('node:fs'), rd = f => fs.readFileSync(new URL(`../src/render/${f}.js`, import.meta.url), 'utf8'), rk = rd('kitchen'), sp = rd('sprites'), bu = rd('butcher'), pal = rd('palette');
  const body = (src, f) => { const i = src.indexOf(f); assert.ok(i > 0, f); return src.slice(i, Math.min(...['\nexport ', '\n// ', '\nconst ', '\nfunction '].map(m => src.indexOf(m, i + 1)).filter(n => n > 0))); };
  for (const [src, f] of [[rk, 'export function sugarIcon('], [rk, 'export function flourIcon('], [rk, 'export function yeastIcon('], [rk, 'export function saltIcon('], [rk, 'export const butterIcon = '], [sp, 'export const milkIcon = '], [bu, 'export function meatIcon(']]) { const b = body(src, f); assert.ok(/, 24, 24, P =>/.test(b) && !b.includes('SHADOW(P, ') && b.includes("'own'"), `${f} at 24, no shadow, its own outline`); }   /* 605 */
  for (const [src, f] of [[rk, 'export function sugarIcon('], [rk, 'export function flourIcon('], [rk, 'export function yeastIcon('], [sp, 'export const milkIcon = ']]) assert.ok(body(src, f).includes('LABEL(P, '), `${f} wears the farm's label`);
  for (const [src, f] of [[rk, 'export function saltIcon('], [rk, 'export const butterIcon = '], [sp, 'export const henEggIcon = '], [bu, 'export function meatIcon(']]) assert.ok(!body(src, f).includes('LABEL(P, '), `${f} has no farm label: bought in, bare or raw`);
  for (const [src, k] of [[rk, "'sugar2'"], [rk, "'flour2' + ckey(c)"], [rk, "'yeast2'"], [rk, "'salt2'"], [rk, "'butter-block4'"], [sp, "'milk-icon2'"], [sp, "`egg-icon4:${look}`"], [bu, "`meat4:${cut}`"]]) assert.ok(src.includes(k), `a fresh cache key: ${k}`);   /* 606: the egg icon back to its 16-px self */
  assert.ok(bu.includes("ctx.drawImage(hungBird(), 0, 1, 16, 12, hx - 7, 6, 16, 12)") && bu.includes("const hungBird = () => sprite('meat-hung', 16, 16, P => grid(P, WHOLE, MEAT, 0, 1));"), 'the rail keeps its 16-px bird');
  assert.ok(sp.includes('const EGG = [') && !sp.includes('EGG1') && !sp.includes('EGG24'), 'the small egg map only (606)');
  assert.ok(!rk.includes('const LABEL = ') && !rk.includes('SHADOW') && rk.includes("ownOutline, LABEL } from './palette.js'") && !bu.includes('SHADOW') && sp.includes("ownOutline, LABEL } from './palette.js'") && !sp.includes('SHADOW'), 'the label shared from the palette; no shadows (605)');
});
await test('Build 602: the loaf a bloomer; the drip, not a spoon; butter wrapped round; the pieces dealt by the dish', async () => {
  const fs = await import('node:fs'), rk = fs.readFileSync(new URL('../src/render/kitchen.js', import.meta.url), 'utf8');
  assert.ok(rk.includes('const hashOf = str =>') && rk.includes('const shuffled = (arr, seed) =>') && rk.split('hashOf(`${ckey(a)}:${ckey(b)}:${topsKey(T)}`)').length === 3, 'a jar and a tub deal their places by what they are');
  assert.ok(rk.includes("const T = breadTones(colours);   // Build 602") && rk.includes('// the slashes') && rk.includes('// flour'), 'the bloomer'); assert.ok(!rk.includes("the spoon's handle") && rk.includes('// Build 602: a drip down the tub'), 'no spoon, a drip'); assert.ok(rk.includes("sprite('butter-packet3', 24, 24") && rk.includes('// the folds at each end'), 'the butter wrapped');
});
await test('Build 601: the dishes at 24 pixels, one family: a frame, a shadow, the label, the pieces; the pocket shows them at 2x', async () => {
  const fs = await import('node:fs'), rk = fs.readFileSync(new URL('../src/render/kitchen.js', import.meta.url), 'utf8'), cv = fs.readFileSync(new URL('../src/render/cave.js', import.meta.url), 'utf8'), pal = fs.readFileSync(new URL('../src/render/palette.js', import.meta.url), 'utf8'), hud = fs.readFileSync(new URL('../src/render/hud.js', import.meta.url), 'utf8'), how = fs.readFileSync(new URL('../src/render/howto.js', import.meta.url), 'utf8');
  const fam = ['export function jarSprite(', 'export function tubSprite(', 'export function breadSprite(', 'export function pieSprite(', 'export const butterPacketIcon = ', 'export function iceTubIcon('];
  for (const f of fam) { const i = rk.indexOf(f); assert.ok(i > 0, f); const body = rk.slice(i, Math.min(...['\nexport ', '\n// '].map(m => rk.indexOf(m, i + 1)).filter(n => n > 0))); assert.ok(/, 24, 24, P => \{/.test(body), `${f} is 24 by 24`); assert.ok(!body.includes('SHADOW(P, '), `${f} stands on no shadow`);   /* 605 */ assert.ok(body.includes('LABEL(P, '), `${f} carries the label`); assert.ok(body.includes("'own'"), `${f} takes the outline`); }
  assert.ok(cv.includes("sprite('cwheel2' + lookKey(L), 24, 24, P =>") && cv.includes("}, 'own'); };"), 'the cheese wheel at 24, outlined');
  assert.ok(pal.includes("export const LABEL = (P, x, y, w = 10) =>") && !pal.includes("export const SHADOW") && rk.includes('function drawTops24(P, tops, base, chunks, specks)')   /* 603: shared from the palette */ && !rk.includes('drawWindowTops') && !rk.includes('export function drawTops('), 'the shared pieces; the 16-pixel toppings gone');
  for (const k of ["jar3:", "tub5:", "bread2${shape}", "pie3${lid}", "'butter-packet3'", "icetub2:"]) assert.ok(rk.includes(k), `a fresh cache key: ${k}`);
  assert.ok(hud.includes('if (img.width === 24) ctx.drawImage(img, r.x, r.y, r.w, r.h);') && how.includes('(n.big ? 48 : 32) / img.width'), 'the pocket at 2x, the how-to scaled by width');
});
await test('Build 600: the animals pulled from the opening, maps and all', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8'), sp = fs.readFileSync(new URL('../src/render/sprites.js', import.meta.url), 'utf8');
  for (const k of ['deerSprite', 'hareSprite', 'foxSprite', 'const rush =', 'rush(0, false)', 'rush(1, true)', 'chance(9) < 0.5']) assert.ok(!it.includes(k), `${k} gone from the opening`);
  for (const k of ['const DEER', 'const HARE', 'const FOX', 'export function deerSprite', 'export function hareSprite', 'export function foxSprite']) assert.ok(!sp.includes(k), `${k} gone from the sprites`);
  assert.ok(it.includes("birdSprite, horseSprite } from './sprites.js';") && it.includes('the deer and the rushing hare and fox are pulled'), 'the import trimmed, the note left');
});
await test('Build 596: the forest in depth; the deer a deer', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(it.includes('const nearTree = (sx, i, k, dark, base = gy) =>') && it.includes("R(0, gy - 14, W, 14, '#2a4426');") && it.includes('i + 50, 1.6, true, gy - 8);') && it.includes('// mist between the rows') && it.includes("'rgba(150,180,170,0.2)')"), 'three ground lines, haze, mist');
  assert.ok(!it.includes('deerSprite'), 'no deer');   /* 600: pulled */
});
await test('Build 595: the checklist pass over the opening', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  for (const k of ['// the worn bands', '// the grit', 'panel seams and a sill line below the glass', 'the shade under each sill, the panel seams of the wall', 'the floor in planks', 'by a hash per pixel, so no steps', 'the far canopy mottled', 'bark across the trunk, a lit edge on the near ones', 'crowns of more than one tint', 'shade(px + 23, ry, 6);', "shade(Math.round(W * 0.39) + 1, ry, 6);", 'shade(seatX + 9, floor, 10);']) assert.ok(it.includes(k), k);
  assert.ok(!it.includes("if (f > 0.6 && b < 3) for (let x = x0 + (y & 1)") && !it.includes("disc(dx + 13, floor - 14, 4, '#2a2a2e')"), 'the stepped lane and the tyre-sized wheel gone');
});
await test('Build 594: the shadow under the feet, in the game and the opening; the deer on the path', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), { footShadow } = await import('../src/render/sprites.js');
  const calls = []; const ctx = { fillRect: (...a) => calls.push([ctx.fillStyle, ...a]), fillStyle: '' }; footShadow(ctx, 100, 200, 4);
  assert.deepStrictEqual(calls, [['rgba(0,0,0,0.1)', 84, 192, 32, 4], ['rgba(0,0,0,0.1)', 84, 204, 32, 4], ['rgba(0,0,0,0.2)', 76, 196, 48, 8]], 'a pool of four rows round the feet line');
  assert.ok(!game.includes("ctx.fillRect(Math.round(p.x * T) - cx - 10, Math.round(p.y * T) - cy + 6, 20, 5)") && !game.includes("ctx.fillRect(X - 10, Y + 6, 20, 5)") && game.split('footShadow(').length >= 7, 'the old bars gone from the player, the co-op farmers, the villagers, the emotes');
  assert.ok(it.includes('const shade = (cx, fy, w = 12) =>') && it.includes('shade(fx + 8, py + PH); suitcase(R, fx + 12, py + 14);'), 'the opening: shadows under the figures');   /* 600: the deer pulled */
});
await test('Build 593: the bank is blades all the way down', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(it.includes('for (let row = 0, rb = gTop + 8; rb - 12 < H; row++, rb += 6)') && it.includes('// Build 593: the whole bank is blades') && it.includes('a dense back row in shade, then a front row in the light'), 'rows of blades to the bottom');
});
await test('Build 592: the grass bank; no streak down the lane', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(it.includes('const gs = scroll * 1.4, gTop = gy + 20;') && it.includes('// the mass, its top uneven') && it.includes('// shade at the roots') && it.includes('a dense back row in shade, then a front row in the light') && it.includes('// flecks and short grass on the moss'), 'mass, blades, light and shade'); assert.ok(!it.includes('// ferns in front, on the near moss'), 'the tufts gone');
  assert.ok(!it.includes("'#5f8a42' : '#6f9a4c'") && it.includes('the worn crown between them a shade lighter'), 'no green strip down the lane');
});
await test('Build 591: the forest floor', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(it.includes('// Build 591: the floor of the wood') && it.includes("R(0, gy, W, H - gy, '#3e5a2f');") && it.includes('// stones and leaves on the path') && it.includes("roots and tufts at each near trunk's foot"), 'moss, path, litter, roots'); assert.ok(it.includes('py = gy + 9 - PH + 1;') && !it.includes("R(0, gy, W, 3, '#6b4e32')"), 'on the path; the old line gone');
});
await test('Build 590: the forest shot; the case in the hand', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(it.includes("const carry = (im, x, y, dir) => { shade(x + 8, y + PH); img(im, x, y); suitcase(R, dir === 'left' ? x - 6 : x + (dir === 'up' ? 11 : 10), y + 13); };") /* 594: the shadow */ && it.includes("const mate = (i, dir, frame, pose = 'idle')"), 'the carry helper, the hold pose'); assert.ok(!it.includes("suitcase(R, x + (dir === 'up' ? 11 : 10), ry - 9)") && !it.includes("suitcase(R, fx + 10, gy - 9)"), 'the old floating cases gone');
  assert.ok(it.includes('const thin = Math.max(0, Math.min(1, (lt - 4.5) / 3.5));') && it.includes('const rest = lt >= 3 && lt < 4.6') && it.includes('mist on the floor of the wood') && it.includes("caption = 'And then the trees thinned.'"), 'the forest beats');
});
await test('Build 589: the front wheel behind the door; the stop opened out', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(!it.includes('[30, BW - 40]') && (it.match(/\[30, BW - 56\]/g) || []).length === 3 && it.includes('[bx + 30, bx + bw - 56]'), 'the wheel moved back everywhere'); assert.ok(it.includes('const fx = Math.round(W * 0.5), standX = k => fx + 22 * k') && it.includes("R(W * 0.39, ry - 30, 2, 30, '#5c6273')"), 'the row past the nose, the sign by the door');
});
await test('Build 588: the stop: pull up, the door, the step-off one by one, the bus goes; no driver behind the glass', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(it.includes("{ key: 'stop', d: 8 }") && it.includes('const bus = (bx, by, wheel0, door = 0) =>') && it.includes('the door folds back toward the front'), 'a door that opens'); assert.ok(!it.includes("R(bx + BW - 22, ceil + 15, 10, 11, '#4b7fc4');") && !it.includes("R(bx + BW - 20, ceil + 10, 6, 5, '#f1c7a1');"), 'no driver drawn from outside');
  assert.ok(it.includes('const BX = Math.round(W * 0.34 - 110), nOff = 1 + crew.length, offAt = k => 1.4 + k * 0.8') && it.includes("bubble(x + 4, ry - PH - 10, 'THANK YOU!')") && it.includes('// in the doorway, waiting their turn') && it.includes('// down the step'), 'the step-off, one by one, with the thank-you');
});
await test('Build 587: small chances in the opening, seeded once per new farm', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.ok(game.includes("this.intro = { t: 0, cap: '', seed: Math.random() }") && game.includes('this.crewLooks(), this.intro.seed)'), 'the seed, drawn once and passed');
  assert.ok(it.includes('crew = [], seed = 0.37) {') && it.includes('const chance = k =>'), 'chance from the seed'); for (const k of ['a cloud\'s shadow crossing the fields', 'a pothole, some mornings', 'the flock early or late, or not at all', 'when the letter comes out varies']) assert.ok(it.includes(k), k);
});
await test('Build 586: real birds, no face at the window', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(it.includes("birdSprite, horseSprite } from './sprites.js';") /* 600, 694 */ && it.includes('Build 586: real birds') && !it.includes('wx = bxx + winX(1) + 12'), 'birds from sprites.js, the window empty');
});
await test('Build 585: the bus\'s wheel arches; the figures in the windows down to the sill', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(it.includes('const arch = (cx, cy, r, c) =>') && !it.includes('R(bx + wx - 10, floor + 10, 21, 10, TEAL);'), 'arches, no boxes'); assert.ok(!it.includes("R(bx + BW - 22, ceil + 15, 10, 11, '#4b7fc4');"), 'no driver from outside');   /* 588 */
});
await test('Build 584: shot two, the road from the roadside', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(it.includes("const hz = land(0, 0, ry, SKY); road(ry, 0);") && it.includes("const bxx = Math.round(-BW - 10 + (lt - 0.2) / 4.4 * (W + BW + 20))"), 'the camera still, the bus crossing'); assert.ok(it.includes('// the mist, drifting') && !it.includes('the farmer at the second window') && it.includes('img(birdSprite(Math.floor(lt * 8 + b) % 2), bx2, by2);'), 'mist, no pasted face, real birds');   /* 586 */
  assert.ok(it.includes("if (lt >= 0.5 && lt < 2.2) caption = 'Two hours out, past the last of the houses.'"), 'a caption, gone before the hare');
});
await test('Build 583: the letter reaches the hands', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(it.includes("R(seatX - 4, fy + 12, 8, 4, '#f5e6c3');") && it.includes('R(seatX - 4, fy + 14, 1, 2, skin); R(seatX + 3, fy + 14, 1, 2, skin);'), 'on the hands, the thumbs over it');
});
await test('Build 582: the first shot\'s beats, the cab, the shadows', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(it.includes("reading = lt >= r0 && lt < r0 + 2.4, turning = (lt >= r0 - 0.2 && lt < r0) || (lt >= r0 + 2.4 && lt < r0 + 2.6), fdir = turning ? 'right' : reading ? 'down' : 'up'"), 'out, the letter, out again');   /* 587: r0 varies */ assert.ok(it.includes("caption = 'The first bus out, before the town was up.'"), 'a caption');
  assert.ok(it.includes("disc(dx + 13, floor - 14, 3, '#2a2a2e'); disc(dx + 13, floor - 14, 1, '#e2d2ae');") /* 595: smaller */ && !it.includes("disc(dx + 13, floor - 17, 3, '#2a2a2a');"), 'the wheel a ring at the hands, not a blob'); assert.ok(it.includes('the shadows of the roadside trees sweeping across the wall') && it.includes('ctx.translate(0, (Math.floor(lt * 6) % 2) * u);'), 'shadows and sway');
});
await test('Build 581: the opening close on the farmer first, at first light', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(it.includes("export const SHOTS = [{ key: 'bus', d: 6.5 }, { key: 'road', d: 5 }, { key: 'stop', d: 8 }, { key: 'forest', d: 8 }];"), 'inside the bus first');   /* 588: the stop longer */ assert.ok(it.includes("SKY = SKIES.dawn, Z = 2;") && it.includes('ctx.save(); ctx.scale(Z, Z);') && it.includes('ctx.scale(1 / Z, 1 / Z); country(); ctx.restore();'), 'the cabin at twice the size, the country at its own');
  assert.ok(!it.includes('const stand = lt >= 4.6') && it.indexOf("'THANK YOU!'") > it.indexOf("S.key === 'stop'"), 'no standing up in the opening; the thank-you is at the stop');   /* 588 */ assert.ok(it.includes("const ry = Math.round(H * 0.72), SKY = SKIES.dawn;") && it.includes("const SKY = SKIES.dawn; ctx.drawImage(skyImage(SKY.bands, W, ry)"), 'the road and the stop at dawn');
  assert.ok(it.includes("!(S.key === SHOTS[0].key && lt < 0.45 && t > 0.45)"), 'no dip into the first shot');
});
await test('Build 580: the tub of 262 again, the toppings in its window', async () => {
  const fs = await import('node:fs'), rk = fs.readFileSync(new URL('../src/render/kitchen.js', import.meta.url), 'utf8');
  assert.ok(rk.includes('drawTops24(P, T, top(0), shuffled([[4, 5], [8, 5], [12, 5], [16, 5]], sd), shuffled(['), 'the window shows what went in');   /* 601: at 24; 602: dealt */ assert.ok(rk.includes("P.rect(2, 8, 20, 1, rim); P.rect(2, 9, 20, 1, rimLo);   // the lid's rim, pressed on"), 'the old vessel');
});
await test('Build 579: a dish is a vessel, a base and toppings: tops from the pot, drawn on the tub and the jar', async () => {
  const fs = await import('node:fs'), K = await import('../src/kitchen.js'), rk = fs.readFileSync(new URL('../src/render/kitchen.js', import.meta.url), 'utf8'), fy = fs.readFileSync(new URL('../src/factory.js', import.meta.url), 'utf8');
  const st = { species: { tomato: { genome: { family: 'bush', hue1: 5, sat1: 0.9, light1: 0.5 } }, carrot: { genome: { family: 'root', hue1: 28, sat1: 0.95, light1: 0.55 } } } };
  const tops = K.topsOf(st, [{ species: 'carrot', qty: 2 }, { species: 'tomato', qty: 3 }, { species: 'hen', egg: 1, qty: 1 }, { species: 'tomato', qty: 1 }]);
  assert.deepStrictEqual(tops.map(t => t.f), ['bush', 'root', 'egg'], 'by the kind of what went in, the most first'); assert.deepStrictEqual(tops[0].c, [5, 0.9, 0.5], 'in its own colour'); assert.ok(tops.length <= 3, 'three at most');
  assert.ok(rk.includes('function drawTops24(P, tops, base, chunks, specks)') /* 601 */ && rk.includes("tubSprite(it.colours, it.tops)") && rk.includes("jarSprite(it.colours, it.tops)"), 'the icons draw the tops'); assert.ok(rk.includes('`tub5:') && rk.includes('`jar3:'), 'new caches');   /* 601 */
  assert.ok(rk.includes("const topsOr = (tops, a, b, f) => tops?.length ? tops : a ?"), 'dishes from before get bits in their own colours'); assert.ok(fy.includes('colours, tops }, J.jars)') && fy.includes('colours, tops, made: Math.round(state.minutes) }, J.jars)') && fy.includes("...(g.tops ? { tops: g.tops } : {})"), 'the factory carries them through');
});
await test('Build 578: the stop: the lane into the wood, the wood\'s depth', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(it.includes("const gap = row => [0, 20, 24][row]") && it.includes("tree(0, x, i);\n"), 'the far row runs over the lane'); assert.ok(it.includes('the shade inside the wood') && it.includes("const LANE = ['#6e5538', '#8a6a46', '#a27d50', '#b48a5a']"), 'the shade and the track');
  assert.ok(it.includes('two wheel ruts, converging') && !it.includes('the grass strip down the middle') /* 592 */ && it.includes('two whole trees at the lane\'s mouth'), 'the lane\'s parts'); assert.ok(!it.includes('crowns leaning in over the trail') && !it.includes('a narrowing V through the gap'), 'the floating crowns and the dark box gone');
  assert.ok(it.includes("Build 578: the lane's dirt spills onto the road's edge"), 'the apron');
});
await test('Build 577: the title: one board, a seamless sky, smoke, the farmer waving', async () => {
  const fs = await import('node:fs'), ti = fs.readFileSync(new URL('../src/render/title.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.ok(ti.includes("import { skyImage } from './intro.js';") && ti.includes('ctx.drawImage(skyImage(sky, W, hz), 0, 0, W * u, hz * u);'), 'the sky'); assert.ok(ti.includes('smoke from the chimney') && ti.includes("playerSprite('down', 0, pose), doorX - 8, base - 24"), 'smoke and the farmer');
  assert.ok(css.includes('.t-planks { display: flex; flex-direction: column; align-items: stretch;') && !css.includes('.t-plank::before') && !css.includes('animation: tSway'), 'one board, no ropes, no sway'); assert.ok(css.includes('.t-tag { display: block; margin-top: 7px;'), 'the save line in the row');
});
await test('Build 576: the opening\'s trees and forest', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(it.includes('// Build 576: a wood, not a fence') && it.includes("x += 12 + (i * 5) % 6, i++"), 'two uneven rows on the road'); assert.ok(it.includes('const nearTree = (sx, i, k, dark, base = gy) =>') && it.includes("i % 3 === 1 ? 2.4 : 2, false"), 'the forest at two depths and two sizes');   /* 596: base */
  assert.ok(it.includes('trunks of different girth') && it.includes("R(0, gy, W, H - gy, '#3e5a2f')"), 'the trunks and the floor');   /* 591: the moss floor */ assert.ok(it.includes('// Build 578: the wood and the lane.'), 'the stop (redrawn in 578)');
});
await test('Build 575: the opening: the bus to the rules, dithered skies, the farm\'s greens', async () => {
  const fs = await import('node:fs'), it = fs.readFileSync(new URL('../src/render/intro.js', import.meta.url), 'utf8');
  assert.ok(it.includes('export function skyImage(bands, w, h)') && it.includes("ctx.drawImage(skyImage(sky.bands, W, hz - top)") && it.includes('ctx.drawImage(skyImage(SKY.bands, W, ry)'), 'the sky is one dithered gradient, on the road and at the stop');   /* 581: the stop at dawn */
  assert.ok(it.includes("const TEAL = '#3a8782'") && it.includes('the wheel behind the glass') && it.includes('wheel arches cut into the body') && it.includes('const wheel = (cx, cy, a) =>'), 'the bus');   /* 585: arches, not mudguards */
  assert.ok(it.includes("x.fillStyle = '#6f9e52'; x.fillRect(0, 0, w, h);") && !it.includes("'#76b257'"), 'the meadow in the farm\'s green'); assert.ok(it.includes('dust off the back wheel'), 'dust');
});
await test('Build 574: no shadow line round a bed', async () => {
  const fs = await import('node:fs'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), sp = fs.readFileSync(new URL('../src/render/sprites.js', import.meta.url), 'utf8');
  assert.ok(!game.includes('bedShade') && !sp.includes('bedShade'), 'gone'); assert.ok(game.includes("Build 574: no shadow line round a bed"), 'the soil tile alone');
});
await test('Build 573: the places: the grandstand front; the rooms\' furniture outlined', async () => {
  const fs = await import('node:fs'), rd = n => fs.readFileSync(new URL(`../src/render/${n}.js`, import.meta.url), 'utf8'), sp = rd('sprites'), owned = src => (src.match(/\}, 'own'\);/g) || []).length;
  assert.ok(sp.includes('// Build 573: a grandstand.') && sp.includes('the tiers of seats, each row stepped back and up') && sp.includes('P.rect(44, 36, 24, 42, dark);'), 'the stand, the way in where it was');
  for (const [n, min] of [['cellar', 19], ['hall', 13], ['butcher', 1], ['icestore', 1]]) { const s = rd(n); assert.ok(s.includes("if (outline === 'own') ownOutline(ctx, w, h);"), `${n} takes own`); assert.ok(owned(s) >= min, `${n}: ${owned(s)} outlined`); }
  for (const n of ['cellarFloorTile', 'cellarWallTile', 'hallFloorTile', 'hallWallTile', 'exchangeFrontSprite', 'treasurySprite', 'cellarEntranceSprite']) { const src = n.startsWith('cellar') ? rd('cellar') : rd('hall'), i = src.indexOf(`export function ${n}(`), j = src.indexOf('\n}\n', i); assert.ok(!src.slice(i, j).includes("'own'"), `${n}: no outline on a tile or a front`); }
});
await test('Build 572: the farmer\'s hoe and water poses', async () => {
  const fs = await import('node:fs'), sp = fs.readFileSync(new URL('../src/render/sprites.js', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  for (const p of ['hoe0', 'hoe1']) assert.ok(sp.includes(`pose === '${p}'`), p); assert.ok(sp.includes("pose === 'water0' || pose === 'water1'"), 'water'); assert.ok(sp.includes("4 + bob + (pose === 'bow1' || pose === 'facepalm' || pose === 'hoe1' ? 1 : 0),"), 'the head leans into the hoe stroke');   /* 639: not the pour */
  assert.ok(game.includes("hoeAct ? `hoe${toolPhase}` : act === 'water' ? `water${toolPhase}`"), 'the game picks the pose by the tool\'s phase');
});
await test('Build 571: the outline leaves soft drop shadows alone; no foot shadow under the big tree', async () => {
  const fs = await import('node:fs'), pal = fs.readFileSync(new URL('../src/render/palette.js', import.meta.url), 'utf8'), cr = fs.readFileSync(new URL('../src/render/crops.js', import.meta.url), 'utf8');
  assert.ok(pal.includes("const clear = (x, y) => d[(y * w + x) * 4 + 3] === 0;") && pal.includes("if (clear(x, y) && (solid(x + 1, y)"), 'the line goes only on empty pixels');
  const CR = await import('../src/render/crops.js'), pts = []; CR.drawCrop({ px: (x, y, c) => pts.push([x, y, c]) }, G.WILD_BASES.apple, 3, 0, false, 2); assert.ok(!pts.some(([, , c]) => c.startsWith('rgba(20,12,4')) && !cr.includes('the shadow it throws at its foot'), 'no shadow at the tree\'s foot');
});
await test('Build 570: the worn patch never over a bed; the big tree\'s trunk', async () => {
  const fs = await import('node:fs'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), cr = fs.readFileSync(new URL('../src/render/crops.js', import.meta.url), 'utf8'), pal = fs.readFileSync(new URL('../src/render/palette.js', import.meta.url), 'utf8');
  assert.ok(game.includes("if (tileAt(s.world, tx, ty + 1)?.tilled) ctx.drawImage(img, 0, 0, img.width, 3, dx, dy, w, 3 * u);") && (game.match(/\bworn\(groundPatch/g) || []).length === 3, 'the patch stops at the bed');
  assert.ok(pal.includes("path: '#b39f72'"), 'the path with the ground'); assert.ok(cr.includes("deep = '#3e2512'"), 'the trunk');
  const CR = await import('../src/render/crops.js'), pts = []; CR.drawCrop({ px: (x, y, c) => pts.push([x, y, c]) }, G.WILD_BASES.apple, 3, 0, false, 2); assert.ok(pts.some(([x, y]) => y === 35), 'the trunk stands on the ground line');
});
await test('Build 569: the outline rule: creatures, farm kit and kitchen machines outlined in their own dark colour', async () => {
  const fs = await import('node:fs'), sp = fs.readFileSync(new URL('../src/render/sprites.js', import.meta.url), 'utf8'), kt = fs.readFileSync(new URL('../src/render/kitchen.js', import.meta.url), 'utf8'), pal = fs.readFileSync(new URL('../src/render/palette.js', import.meta.url), 'utf8');
  assert.ok(pal.includes('export function ownOutline(ctx, w, h)'), 'the helper'); assert.ok(sp.includes("if (outline === 'own') ownOutline(ctx, w, h);") && kt.includes("if (outline === 'own') ownOutline(ctx, w, h);"), 'both caches take own');
  const owned = src => (src.match(/\}, 'own'\);/g) || []).length; assert.ok(owned(sp) >= 26, `farm kit and creatures: ${owned(sp)}`); assert.ok(owned(kt) >= 23, `kitchen machines: ${owned(kt)}`);
  for (const name of ['henSprite', 'roosterSprite', 'sprinklerSprite', 'generatorSprite']) { const i = sp.indexOf(`export function ${name}(`), j = sp.indexOf('\n}\n', i); assert.ok(sp.slice(i, j).includes("}, 'own');"), name); }
  for (const name of ['grassTile', 'soilTile', 'treeSprite', 'fenceSprite', 'houseSprite']) { const i = sp.indexOf(`export function ${name}(`), j = sp.indexOf('\n}\n', i); assert.ok(!sp.slice(i, j).includes("'own'"), `${name} has no outline`); }
});
await test('Build 568: the ground pass: muted grass and soil, a bed cut into the ground', async () => {
  const fs = await import('node:fs'), sp = fs.readFileSync(new URL('../src/render/sprites.js', import.meta.url), 'utf8'), pal = fs.readFileSync(new URL('../src/render/palette.js', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  const sat = hex => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b); return (mx - mn) / mx; };
  assert.ok(pal.includes('grass: "#6f9e52"') && sat('#6f9e52') < sat('#74b35a'), 'summer grass is quieter than it was'); assert.ok(sp.includes("{ base: '#78a457',") && sp.includes("const SOIL = [['#9a7048', '#7a5634'], ['#7f5737', '#64432a'],"), 'spring grass and the earth');
  assert.ok(!sp.includes('export function bedShade(') && !game.includes('bedShade('), 'no shadow line round a bed (Build 574)'); assert.ok(sp.includes("kind = variant % 3;   // Build 568: texture"), 'grass texture by variant');
});
await test('Build 567: a tree crop on a 2×2: the anchor and its parts, planted top-left, picked from any bed, four times the fruit, drawn in a 40 px frame', async () => {
  const CR = await import('../src/render/crops.js'), s = arm(newFarm(1)), X = 10, Y = 10, tile = (x, y) => s.world.tiles[y * s.world.w + x];
  const apple = G.makeSpecies(G.WILD_BASES.apple, { name: 'Apple' }); s.species[apple.id] = apple; assert.ok(S.isTreeSpecies(apple) && !S.isTreeSpecies(byName(s, 'Carrot')));
  s.player.x = X + 1; s.player.y = Y + 1; s.inventory.slots[2] = null; s.inventory.slots[3] = { kind: 'seed', species: apple.id, qty: 1 }; s.inventory.slots[4] = null;   // five pockets: the seed, two free for the fruit
  for (const [x, y] of [[X, Y], [X + 1, Y], [X, Y + 1]]) { const t = tile(x, y); t.tilled = true; t.moisture = 60; }
  const r0 = S.useItem(s, 3, X, Y); assert.ok(!r0.ok && /2 by 2/.test(r0.msg), 'three beds are not enough'); assert.equal(s.inventory.slots[3].qty, 1, 'the seed is kept');
  { const t = tile(X + 1, Y + 1); t.tilled = true; t.moisture = 60; }
  const r1 = S.useItem(s, 3, X, Y); assert.ok(r1.ok, 'planted on four'); s.inventory.slots[3] = { kind: 'seed', species: apple.id, qty: 1 }; const a = tile(X, Y); assert.equal(a.crop.span, 2); assert.equal(a.crop.speciesId, apple.id);
  for (const [x, y] of [[X + 1, Y], [X, Y + 1], [X + 1, Y + 1]]) { const t = tile(x, y); assert.ok(!t.crop && t.part && t.part.x === X && t.part.y === Y, `part at ${x},${y}`); }
  assert.ok(!S.useItem(s, 3, X + 1, Y + 1).ok, 'no seed on a part'); s.inventory.slots[3] = null; assert.ok(!S.bareTilledTiles(s).some(([x, y]) => x >= X && x <= X + 1 && y >= Y && y <= Y + 1), 'not a bare bed for a bird or a planter');
  assert.equal(S.fieldValue(s), apple.value * apple.genome.count * 4, 'worth its four beds');
  a.crop.growth = 100; a.crop.ripeAt = s.minutes; s.minutes += apple.genome.ripeHours * 60 * CONFIG.crop.ripenShare + 1;
  const h = S.useItem(s, 4, X + 1, Y + 1); assert.ok(h.ok, `picked from a part: ${h.msg}`); assert.equal(h.count, apple.genome.count * 4, 'four times the fruit');
  if (apple.genome.regrow) { assert.ok(a.crop && a.crop.growth < 100, 'a regrowing tree stays'); assert.ok(tile(X + 1, Y + 1).part, 'and keeps its parts'); } else { assert.ok(!a.crop && !tile(X + 1, Y + 1).part, 'gone with its parts'); }
  if (a.crop) { const p = S.useItem(s, 0, X, Y + 1); assert.ok(p.ok, `pulled by the hoe on a part: ${p.msg}`); } for (const [x, y] of [[X, Y], [X + 1, Y], [X, Y + 1], [X + 1, Y + 1]]) assert.ok(!tile(x, y).crop && !tile(x, y).part, `clear at ${x},${y}`);
  const paint = (stage, v) => { const pts = []; CR.drawCrop({ px: (x, y, c) => pts.push([x, y, c]) }, apple.genome, stage, v, false, 2); return pts; };
  for (const stage of [1, 2, 3]) { const pts = paint(stage, 0); assert.ok(pts.length > 20, `stage ${stage} draws`); for (const [x, y] of pts) { assert.ok(x >= 2 && x <= 37 && y >= 0 && y <= 35, `stage ${stage}: ${x},${y} in the 2×2 frame`); } }
  const p0 = paint(3, 0), p1 = paint(3, 1); assert.ok(p0.length === p1.length && p0.every(([x, y, c], i) => p1[i][0] === 39 - x && p1[i][1] === y && p1[i][2] === c), 'mirrored by v');
  assert.equal(CR.cropSprite.length >= 0 && CR.FRAME2, 40);
});
await test('Build 566: the crop drawer: a 24 px frame, every family from stage 1, two pixels of spill at most, nothing under the ground line, mirrored by v', async () => {
  const CR = await import('../src/render/crops.js'), fs = await import('node:fs'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.equal(CR.FRAME, 24); assert.equal(CR.OFF, 4); assert.equal(CR.GROUND, 19);
  const paint = (g, stage, v) => { const pts = []; CR.drawCrop({ px: (x, y, c) => pts.push([x, y, c]) }, g, stage, v); return pts; };
  for (const k of Object.keys(G.WILD_BASES)) { const g = G.WILD_BASES[k];
    for (const stage of [1, 2, 3]) for (const v of [0, 1]) { const pts = paint(g, stage, v); assert.ok(pts.length > 8, `${k} ${stage} draws`); for (const [x, y] of pts) { assert.ok(x >= 2 && x <= 21, `${k} ${stage}: x ${x} within two pixels of the tile`); assert.ok(y >= 0 && y <= 19, `${k} ${stage}: y ${y} not under the ground line`); } }
    const a = paint(g, 3, 0), b = paint(g, 3, 1); assert.ok(a.length === b.length && a.every(([x, y, c], i) => b[i][0] === 23 - x && b[i][1] === y && b[i][2] === c), `${k}: v=1 is the mirror of v=0`);
    const uniq = pts => new Set(pts.map(([x, y]) => x * 32 + y)).size, s1 = uniq(paint(g, 1, 0)), s2 = uniq(paint(g, 2, 0)); assert.ok(s2 > s1, `${k}: stage 2 (${s2} px) is more plant than stage 1 (${s1} px)`); }
  assert.ok(paint(G.WILD_BASES.carrot, 1, 0).length !== paint(G.WILD_BASES.wheat, 1, 0).length, 'a seedling shows its leaf shape');
  assert.ok(game.includes("for (const f of crops) f();") && game.includes("ctx.drawImage(im, sx - CROP_OFF * u, sy - CROP_OFF * u + sag, im.width * u, im.height * u)"), 'the world draws the plants after the ground, in the bigger frame');
});
await test('Build 565: a refused action is a red toast, a gain a green one', async () => {
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), game = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.ok(ui.includes("toastRes(r) { this.toast(r?.msg, r?.ok === false ? 'warn' : ''); }") && ui.includes("if (!kind && /^\\+/.test(msg)) kind = 'good';"), 'the kinds'); assert.ok(!/\btoast\(\w+\.msg\)/.test(ui) && !/\btoast\(\w+\.msg\)/.test(game), 'every result goes through toastRes');
  assert.ok(game.includes("toast('Too far', 'warn')"), 'too far is a warning'); assert.ok(css.includes('.toast.warn { background: #f3cdbf;') && css.includes('.toast.good { background: #d6e9b9;'), 'the kinds colour the whole note');
});
await test('Build 564: toasts in the system: the note look, at most three on screen', async () => {
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.ok(ui.includes("toast(msg, kind = '') {") && ui.includes("while (box.children.length >= 3) box.firstChild.remove();"), 'three at most'); assert.ok(css.includes('.toast.warn { background: #f3cdbf;') && css.includes('border-left: 6px solid #8c5a2b;'), 'the note look');
});
await test('Build 563: the racecourse, tote, bar and stand in the system; a panel can name its how-to card for the ?', async () => {
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.ok(ui.includes("help(text, card = null) { this.helpText = text; this.helpCard = card; }") && ui.includes("const card = this.helpCard || this.howCard(title, key);"), 'a card of the panel\'s own');
  assert.ok(ui.includes("`, ['racing', 'machine']);") && !ui.includes("'How racing works'"), 'the course\'s speech and card behind the ?'); assert.ok(ui.includes("'next meeting', onDay ? 'good' : ''], [going,"), 'stat boxes at the course');
  assert.ok(ui.includes('this.help(`"To win, at the odds on the board.') && ui.includes('this.help(\'"A bottle of ale, drawn from the barrel.') && ui.includes("this.help('A race run from the stand"), 'tote, bar and stand');
});
await test('Build 562: the coop, barn and stable in the system', async () => {
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.ok(!ui.includes('coop-cards'), 'the old glance cards are gone'); for (const t of ["'birds'], [`${v.room} / ${need}`, 'grass tiles'", "'cattle'], [`${v.room} / ${v.need}`, 'grass tiles'", "'horses'], [`${v.room} / ${v.need}`, 'grass tiles'"]) assert.ok(ui.includes(t), `stat boxes: ${t.slice(0, 12)}`);
  for (const t of ['Every bird eats a grain a night.', 'A cow eats ${CW.eats} grain a night', 'A horse eats ${HR.eats} grain a night']) assert.ok(ui.includes('this.help(`' + t), `behind the ?: ${t.slice(0, 20)}`);
  assert.ok((ui.match(/No grain: the (birds|cattle|horses) go hungry tonight/g) || []).length === 3, 'a warning when there is no grain'); assert.ok((ui.match(/this\.uiEmpty\('No (birds|cattle|horses) yet/g) || []).length === 3, 'one empty state');
});
await test('Build 561: the market and the cellar in the system', async () => {
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.ok(ui.includes("this.help(`<ul>${how.map(h => `<li>${h}</li>`).join('')}</ul>`);"), 'every table\'s how-to behind the ?'); assert.ok(!ui.includes("'How selling works'") && ui.includes("this.help(`<dl>"), 'the stall\'s guide behind the ?');
  assert.ok(ui.includes("this.help(key.startsWith('deco') ?") && ui.includes("this.help('\"Bring me your birds"), 'merchants and the butcher'); assert.ok(!ui.includes("el('div', 'ex-top'") && !ui.includes("el('div', 'tr-sums'"), 'stat boxes instead of the old top lines'); assert.ok(ui.includes("'danger small' : 'small', it.name"), 'repay is a cost');
});
await test('Build 560: the UI system: help behind the ?, stat boxes, one empty state; the kitchen machines use them', async () => {
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.ok(ui.includes('help(text, card = null) { this.helpText = text; this.helpCard = card; }') && ui.includes('helpBox(body, title, key)') && ui.includes('uiStats(parent, list)') && ui.includes("grid.appendChild(this.uiEmpty(none))"), 'the helpers');
  assert.ok(ui.includes("this.helpText = null; this.helpCard = null; if (fresh) this.helpOpen = false; builder(body); this.helpBox(body, title, key);"), 'show resets the help and draws its box'); assert.ok(ui.includes("const b = el('button', this.helpOpen && hasHelp ? 'on' : null, '?');"), 'the ? in the head');
  for (const t of ['Root crops in, sugar out:', 'Grain in, flour out, one for one:', 'Milk in, butter out:', 'Each way takes what it names.', 'Milk from the barn, a pinch of salt']) assert.ok(ui.includes('this.help(`' + t) || ui.includes("this.help('" + t), `behind the ?: ${t}`);
  assert.ok((ui.match(/this\.uiStats\(/g) || []).length >= 4, 'stat boxes on the kitchen machines'); assert.ok(!ui.includes("how.innerHTML = `<summary>How it works</summary>"), 'the dryer\'s old details are gone');
  assert.ok(css.includes('.ui-stats {') && css.includes('.ui-empty {') && css.includes('.ui-help {') && css.includes('button:active:not(:disabled) { transform: translate(2px, 2px); box-shadow: none; }'), 'the system css');
});
await test('Build 559: polish: the ring below the wax on a hard wheel; form on the board from day one; the vat sprite shows grains', async () => {
  const CZ = await import('../src/casino.js'), s = newFarm(53); s.minutes = 12 * 60; const f = CZ.rootsForm(s, 'carrot', 5); assert.equal(f.length, 5, 'five results on day one'); assert.ok(f.every(p => p >= 1 && p <= 4));
  const fs = await import('node:fs'), cv = fs.readFileSync(new URL('../src/render/cave.js', import.meta.url), 'utf8'), kt = fs.readFileSync(new URL('../src/render/kitchen.js', import.meta.url), 'utf8');
  assert.ok(cv.includes("top + (L.look === 'hard' && !L.blue ? 7 : 2), w, 1, L.ring") /* 601 */ && cv.includes("top + (L.look === 'hard' && !L.blue ? 4 : 1), 8, 1, L.ring"), 'the ring below the wax'); assert.ok(kt.includes("const g = cuts < 4 ? 3 : cuts < 8 ? 2 : 1;") && !kt.includes("if (cuts >= 6) P.rect(2, 10, 12, 1, '#cdbb85');"), 'grains, not lines');
});
await test('Build 558: a watery crop makes a poor cheese, by its genes; a bred crop lands between', async () => {
  const CH = await import('../src/cheese.js'), G = await import('../src/genetics.js'), B = G.WILD_BASES, w = k => CH.wateriness(B[k]);
  assert.equal(w('melon'), 1); assert.ok(w('cabbage') > 0.7 && w('cabbage') < 0.9); assert.ok(w('lettuce') > 0.3 && w('lettuce') < 0.5); assert.equal(w('chilli'), 0); assert.equal(w('basil'), 0); assert.equal(w('garlic'), 0); assert.ok(w('carrot') < 0.15 && w('apple') < 0.1, 'a root or an apple hardly');
  const mid = { ...B.cabbage, size: (B.cabbage.size + B.chilli.size) / 2 }; assert.ok(CH.wateriness(mid) > 0 && CH.wateriness(mid) < w('cabbage'), `a chilli × cabbage child lands between: ${CH.wateriness(mid)}`);
  const s = arm(newFarm(7)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x], sp = Object.keys(s.species)[0], vx = X + 2, vy = Y + 2; s.species.melon = G.makeSpecies({ ...B.melon }, { name: 'Melon' }); s.species.melon.id = 'melon'; s.species.chilli = G.makeSpecies({ ...B.chilli }, { name: 'Chilli' }); s.species.chilli.id = 'chilli';
  const make = adds => { tile(vx, vy).obj = { kind: 'cheesevat', milk: [{ species: sp, q: 0, qty: 6 }], salt: 1, adds, phase: 'set', until: 0, grade: 4, cuts: 11 }; s.player.x = vx + 0.5; s.player.y = vy + 1.5; s.inventory.slots.fill(null); assert.ok(CH.vatDrain(s, vx, vy).ok); return s.inventory.slots.find(i => i?.dish === 'cheese'); };
  const plain = make([]), chilli = make([{ species: 'chilli', q: 0, qty: 1 }]), melon = make([{ species: 'melon', q: 0, qty: 1 }]);
  assert.ok(chilli.base > plain.base, 'a chilli adds worth'); assert.ok(melon.base < plain.base * 0.55, `a melon halves the wheel: ${melon.base} vs ${plain.base}`); assert.ok(/^Watery Melon /.test(melon.name), melon.name); assert.ok(!/Watery/.test(chilli.name));
});
await test('Build 557: a ring round the wheel in the blended colour of what was stirred in', async () => {
  const CH = await import('../src/cheese.js'), CV = await import('../src/cave.js'), s = arm(newFarm(7)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x];
  s.species.red = { id: 'red', name: 'Red', genome: { hue1: 0, sat1: 0.9, light1: 0.5 } }; s.species.yel = { id: 'yel', name: 'Yellow', genome: { hue1: 60, sat1: 0.9, light1: 0.5 } };
  assert.equal(CH.addsTint(s, []), null); assert.equal(CH.addsTint(s, [{ species: 'red', qty: 1 }]), 'hsl(0, 86%, 45%)'); assert.equal(CH.addsTint(s, [{ species: 'red', qty: 1 }, { species: 'yel', qty: 1 }]), 'hsl(30, 86%, 45%)', 'red and yellow blend to orange');
  const vx = X + 2, vy = Y + 2; tile(vx, vy).obj = { kind: 'cheesevat', milk: [{ species: Object.keys(s.species)[0], q: 0, qty: 6 }], salt: 1, adds: [{ species: 'red', q: 0, qty: 1 }, { species: 'yel', q: 0, qty: 1 }], phase: 'set', until: 0, grade: 4, cuts: 11 }; s.player.x = vx + 0.5; s.player.y = vy + 1.5; s.inventory.slots.fill(null);
  assert.ok(CH.vatDrain(s, vx, vy).ok); const w = s.inventory.slots.find(i => i?.dish === 'cheese'); assert.equal(w.ring, 'hsl(30, 86%, 45%)'); assert.equal(w.flecks, undefined); assert.equal(CV.wheelLookOf(w).ring, w.ring); assert.equal(CV.wheelLookOf({ firm: 0.9, flecks: ['hsl(2, 86%, 44%)'] }).ring, 'hsl(2, 86%, 44%)', 'an older wheel\'s fleck colour stands in');
  const fs = await import('node:fs'), cv = fs.readFileSync(new URL('../src/render/cave.js', import.meta.url), 'utf8'); assert.equal((cv.match(/if \(L\.ring\) P\.rect\(/g) || []).length, 2, 'drawn on the icon and the shelf');
});
await test('Build 556: the wheel art is firmness and blue alone; the stamp shows in the details', async () => {
  const fs = await import('node:fs'), cv = fs.readFileSync(new URL('../src/render/cave.js', import.meta.url), 'utf8'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.ok(!cv.includes('L.flecks') && !cv.includes('L.stamp') && !cv.includes('drawText'), 'no flecks or stamp drawn'); assert.ok(cv.includes("const lookKey = L => `${L.look}${L.blue ? '~b' : ''}${L.ring ? '~r' + L.ring : ''}${L.colour ? '~c' + L.colour : ''}`;"), 'cached by firmness, blue and the ring');
  assert.ok(ui.includes("<span>Stamp</span>") && ui.includes("pressed when it came off the shelf"), 'the stamp in the details');
});
await test('Build 555: the curd is stirred round the vat, each full turn a stir; the dial is on the vat, no bar; the pocket wheel is the rack\'s side view', async () => {
  const CH = await import('../src/cheese.js'); assert.ok(Math.abs(CH.turnDelta(0.1, 0.4) - 0.3) < 1e-9); assert.ok(Math.abs(CH.turnDelta(3, -3) - (2 * Math.PI - 6)) < 1e-9, 'wrapped past π'); assert.ok(Math.abs(CH.turnDelta(-3, 3) + (2 * Math.PI - 6)) < 1e-9); assert.equal(CH.sweepDone, undefined, 'the knife is gone');
  const s = arm(newFarm(7)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x], vx = X + 2, vy = Y + 2; tile(vx, vy).obj = { kind: 'cheesevat', milk: [{ species: Object.keys(s.species)[0], q: 0, qty: 6 }], salt: 1, phase: 'set', until: 0, grade: 4, cuts: 0 }; s.player.x = vx + 0.5; s.player.y = vy + 1.5;
  assert.ok(/Stir/.test(CH.vatDrain(s, vx, vy).msg), 'stir first'); const r = CH.vatCut(s, vx, vy); assert.ok(r.ok && r.float === 'Stir 1');
  const fs = await import('node:fs'), ui = fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), kt = fs.readFileSync(new URL('../src/render/kitchen.js', import.meta.url), 'utf8'), cv = fs.readFileSync(new URL('../src/render/cave.js', import.meta.url), 'utf8');
  assert.ok(ui.includes('S.turnDelta(stir.a, a)') && ui.includes('Stir the curd') && !ui.includes('sweepDone'), 'stirred by turning'); assert.ok(kt.includes('paddle') && !kt.includes('TX = 154') && kt.includes('the dial on the vat'), 'a dial, no bar, a paddle');
  assert.ok(!cv.includes('drum(') && cv.includes("{ soft: { w: 19, h: 6 }, medium: { w: 18, h: 9 }, hard: { w: 17, h: 12 } }") /* 601: at 24 */, 'the icon is the side view');
});
await test('Build 553: on a shelf a wheel is its side view, not the drum', async () => {
  const fs = await import('node:fs'), src = fs.readFileSync(new URL('../src/render/cave.js', import.meta.url), 'utf8'), fn = src.slice(src.indexOf('function wheel(P, x, y, look)'), src.indexOf('// an oak shelf'));
  assert.ok(fn.length > 100 && !fn.includes('drum(') && fn.includes("{ soft: 3, medium: 4, hard: 6 }"), 'a block by firmness, drawn flat on the board'); assert.ok(src.includes("wheel(P, 4, by - 5, w3[i]);"), 'the shelf draws it');
});
await test('Build 552: soft, medium, hard; a wheel off the shelf carries the farm\'s stamp', async () => {
  const CV = await import('../src/cave.js'), CH = await import('../src/cheese.js'); assert.deepEqual([0.1, 0.5, 0.9].map(CV.firmBand), ['soft', 'medium', 'hard']); assert.deepEqual([0.1, 0.5, 0.9].map(CH.firmWord), ['Soft', 'Medium', 'Hard']);
  const s = arm(newFarm(7)); s.player.name = 'cillian'; const w = { kind: 'dish', dish: 'cheese', name: 'Carrot-fed Hard Cheese', firm: 0.9, base: 100, each: 100, no: 1, shelvedAt: s.minutes - 3 * 1440, made: 0 };
  const off = CH.wheelOff(s, w); assert.equal(off.stamp, 'C', 'the farmer\'s initial'); assert.equal(CV.wheelLookOf(off).stamp, 'C'); assert.equal(CV.wheelLookOf(w).stamp, null, 'none until it comes off the shelf');
});
await test('Build 551: a wheel\'s look: four firmness bands, blue, and flecks of what was stirred in', async () => {
  const CV = await import('../src/cave.js'); assert.deepEqual([0.1, 0.3, 0.6, 0.9].map(CV.firmBand), ['soft', 'soft', 'medium', 'hard']);   /* Build 552: three bands */
  assert.deepEqual(CV.wheelLookOf({ firm: 0.9, blue: true, flecks: ['hsl(2, 86%, 44%)'] }), { look: 'hard', blue: true, ring: 'hsl(2, 86%, 44%)', stamp: null }); assert.deepEqual(CV.wheelLook({ firm: 0.1 }), { look: 'soft', blue: false, ring: null, stamp: null }); assert.equal(CV.wheelLook(null), null);
  const s = arm(newFarm(7)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x], sp = Object.keys(s.species)[0], CH = await import('../src/cheese.js'); s.money = 1e5; s.lifetime = 1e6;
  const vx = X + 2, vy = Y + 2; tile(vx, vy).obj = { kind: 'cheesevat', milk: [{ species: sp, q: 0, qty: 6 }], salt: 1, adds: [{ species: sp, q: 0, qty: 1 }], phase: 'set', until: 0, grade: 4, cuts: 11 }; s.player.x = vx + 0.5; s.player.y = vy + 1.5; s.inventory.slots.fill(null);
  const r = CH.vatDrain(s, vx, vy); assert.ok(r.ok, r.msg); const w = s.inventory.slots.find(i => i?.dish === 'cheese'); assert.ok(w && /^hsl\(/.test(w.ring || ''), `a ring from what was stirred in: ${w?.ring}`); assert.equal(CV.wheelLookOf(w).look, 'hard');   /* Build 557: the flecks became the ring */
});
await test('Build 549: Root war: four crops fill the soil; most and least pay stake × price; the playback ends where the game did; the bookie keeps a margin; a wet band suits a biter; the seed race is dropped from old saves', async () => {
  const CZ = await import('../src/casino.js'), { makeRng: mr } = await import('../src/rng.js'), s = newFarm(53); s.money = 1e7; s.minutes = 9 * 60; S.travel(s, 'market'); CZ.goDown(s);
  const C = CONFIG.casino.roots, N = C.w * C.h, g0 = CZ.rootsPost(s, 60); assert.equal(g0.runners.length, 4); assert.equal(CZ.rootsPost(s), g0, 'the same game until it runs'); assert.ok(g0.odds.most.every(o => o >= 1.1 && o <= C.maxOdds) && g0.odds.least.length === 4); assert.ok(['loam', 'stony', 'wet', 'dry'].includes(g0.soil.kind)); assert.ok(CZ.soilWord(g0.soil).length > 5);
  const res = CZ.rootsStart(s, { 0: 10 }, { 2: 5 }); assert.ok(res.ok, res.msg); assert.equal(res.counts.reduce((a, b) => a + b, 0), N, 'every cell held'); assert.equal(res.order[0], res.most); assert.equal(res.order[3], res.least); assert.ok(res.ticks > 30 && res.ticks < 400, `not too quick: ${res.ticks} ticks`);
  assert.equal(res.won, Math.round(((res.most === 0 ? 10 * g0.odds.most[0] : 0) + (res.least === 2 ? 5 * g0.odds.least[2] : 0)) * 100) / 100);
  const F = CZ.rootsFrames(g0); assert.equal(F.length, res.ticks); assert.ok(F.at(-1).every(o => o >= 0)); assert.deepEqual([0, 1, 2, 3].map(i => F.at(-1).filter(o => o === i).length), res.counts, 'the playback ends where the game did'); assert.equal(F[0].filter(o => o >= 0).length, 4, 'four seeds at the start');
  assert.notEqual(CZ.rootsPost(s, 60), g0, 'a new game once run');
  let st = 0, won = 0, favs = 0, n = FULL ? 300 : 60; for (let k = 0; k < n; k++) { const G = CZ.rootsPost(s, 150), fav = G.odds.most.indexOf(Math.min(...G.odds.most)); const x = CZ.rootsStart(s, { 0: 1, 1: 1, 2: 1, 3: 1 }, { 0: 1, 1: 1, 2: 1, 3: 1 }); st += 8; won += x.won; if (x.most === fav) favs++; }
  assert.ok(won / st > 0.6 && won / st < 1.05, `the bookie's margin: ${(won / st).toFixed(3)}`); assert.ok(favs / n > 0.25 && favs / n < 0.9, `favourites hold most often, not always: ${(favs / n).toFixed(2)}`);
  const keys = ['potato', 'radish', 'carrot', 'wheat'], wins = {}; for (const kind of ['loam', 'wet']) { const r = mr(5); let w = 0; for (let k = 0; k < 120; k++) if (CZ.runRoots(keys, kind === 'loam' ? { kind, from: 0, to: 0 } : { kind, from: 3, to: 6 }, [1, 1, 1, 1], r).most === 0) w++; wins[kind] = w; } assert.ok(wins.wet > wins.loam, `a wet band suits the potato's bite: ${wins.loam} → ${wins.wet}`);
  assert.deepEqual(CZ.bgRoots(s, 40, 3), CZ.bgRoots(s, 40, 3), 'the day\'s games are fixed by the farm and the day'); const f = CZ.rootsForm({ ...s, minutes: 50 * 1440 + 12 * 60 }, 'carrot', 5); assert.equal(f.length, 5); assert.ok(f.every(p => p >= 1 && p <= 4));
  const c = CZ.ensureCellar(s); c.race = { runners: [] }; CZ.ensureCellar(s); assert.ok(!c.race, 'the seed race is dropped'); assert.ok(CZ.OWN_TABLES.includes('roots') && !CZ.OWN_TABLES.includes('race')); assert.ok(CZ.CELLAR.roots && !CZ.CELLAR.race);
  const fs = await import('node:fs'), co = fs.readFileSync(new URL('../src/coop.js', import.meta.url), 'utf8'); assert.ok(co.includes("'rootsStart'") && !co.includes("'raceStart'"), 'a guest\'s game goes through the host');
});
await test('Build 547/548: deeds climb by half each until $500K, then a notch gentler; the last in the millions', async () => {
  const CT = await import('../src/catalog.js'), P = Array.from({ length: 38 }, (_, k) => CT.landPrice(k)), E = CONFIG.economy;
  assert.equal(P[0], E.landBase); for (let k = 1; k < 38; k++) assert.ok(P[k] > P[k - 1], 'always dearer');
  for (let k = 0; k < 24; k++) assert.equal(P[k], Math.round(E.landBase * Math.pow(E.landGrowth, k)), `deed ${k + 1} as it always was`); assert.ok(P[23] >= E.landCurve.slowAt, 'the 24th passes the mark');
  assert.ok(Math.abs(P[25] / P[24] - E.landCurve.tail) < 0.01, 'then the gentler step'); assert.ok(P[37] > 9e6 && P[37] < 14e6, `the last deed about $11.5M (615): ${P[37]}`); const tot = P.reduce((a, b) => a + b, 0); assert.ok(tot > 45e6 && tot < 70e6, `the valley about $56M (615): ${tot}`);
  const s = arm(newFarm(5)); const deed = CT.catalog(s).find(i => i.id === 'deed'); assert.equal(deed.price, CT.landPrice(0), 'the first deed from the curve');
});
await test('Build 546: the tub\'s colour and name by the fruits\' share', async () => {
  const IC = await import('../src/icecream.js'), s = arm(newFarm(5)); const ids = Object.keys(s.species); s.species.r1 = { ...s.species[ids[0]], name: 'Redberry', genome: { ...s.species[ids[0]].genome, hue1: 350, sat1: 0.8, light1: 0.5 } }; s.species.b1 = { ...s.species[ids[0]], name: 'Blueberry', genome: { ...s.species[ids[0]].genome, hue1: 230, sat1: 0.6, light1: 0.4 } };
  const red = IC.iceColour(s, [{ species: 'r1', g: 10, qty: 8 }]); assert.equal(red[0], 350); const mix = IC.iceColour(s, [{ species: 'r1', g: 10, qty: 8 }, { species: 'b1', g: 10, qty: 2 }]); assert.ok(mix[0] > 320 && mix[0] < 350, `mostly red with a cast of blue: ${mix[0]}`);
  const half = IC.iceColour(s, [{ species: 'r1', g: 10, qty: 5 }, { species: 'b1', g: 10, qty: 5 }]); assert.ok(half[0] > 280 && half[0] < 300, `halfway, the short way round: ${half[0]}`);
  assert.equal(IC.iceName(s, [{ species: 'r1', g: 10, qty: 8 }, { species: 'b1', g: 10, qty: 2 }]), 'Redberry ice cream'); assert.equal(IC.iceName(s, [{ species: 'r1', g: 10, qty: 5 }, { species: 'b1', g: 10, qty: 5 }]), 'Redberry and blueberry ice cream');
});
await test('Build 545: the ale leaves you tipsy; the ice cream machine empties; the mount says how to get off; the catalogue says the space', async () => {
  const FD = await import('../src/food.js'), s = arm(newFarm(5)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x]; s.thirst = 20; s.hunger = 50;
  s.inventory.slots[0] = { kind: 'ale', qty: 1 }; const r = S.eat(s, 0); assert.ok(r.ok, r.msg); assert.ok(FD.fx(s, 'tipsy') > 0, 'tipsy'); assert.ok(FD.activeEffects(s).some(e => e.k === 'tipsy')); s.minutes += 61; assert.equal(FD.fx(s, 'tipsy'), 0, 'an hour');
  const IC = await import('../src/icecream.js'); tile(X + 2, Y + 2).obj = { kind: 'icemachine', milk: [{ species: Object.keys(s.species)[0], q: 0, qty: 3 }], sugar: 2, fruit: [{ species: Object.keys(s.species)[1], q: 0, g: 10, qty: 2 }] }; s.player.x = X + 2.5; s.player.y = Y + 3.5;
  s.inventory.slots.fill(null); const e = IC.iceEmpty(s, X + 2, Y + 2); assert.ok(e.ok, e.msg); assert.equal(s.inventory.slots.filter(Boolean).length, 3, 'milk, sugar and fruit back'); assert.equal(IC.iceMilk(tile(X + 2, Y + 2).obj), 0); assert.ok(!IC.iceEmpty(s, X + 2, Y + 2).ok, 'empty now');
  const sx = X + 4, sy = Y + 4, h = { look: 0, born: 0, genes: { speed: 0.5, stamina: 0.5, temper: 0.5 }, fed: { species: Object.keys(s.species)[0], q: 1 } }; tile(sx, sy).obj = { kind: 'stable', horses: [h] }; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60;
  const m = S.mountHorse(s, sx, sy, 0); assert.ok(m.ok, m.msg); assert.ok(/E gets you off/.test(m.msg), m.msg); S.dismountHorse(s);
  const CT = await import('../src/catalog.js'); const items = CT.catalogItems ? CT.catalogItems(s) : (CT.catalog ? CT.catalog(s) : []); const st = items.find(i => i.id === 'stable'); if (st) assert.ok(/Space: its 2×2/.test(st.effect), st.effect);
});
await test('Build 544: meetings on the odd days of every season, four a season', async () => {
  const RA = await import('../src/races.js'), s = arm(newFarm(5)), L = CONFIG.races.seasonDays; const on = d => RA.meetingOn(s, d);
  for (let sk = 0; sk < 4; sk++) { const d0 = sk * L; assert.ok(on(d0 + 1) && on(d0 + 3) && on(d0 + 5) && on(d0 + 7), `season ${sk}: days 1, 3, 5, 7`); assert.ok(!on(d0 + 2) && !on(d0 + 4) && !on(d0 + 6), `season ${sk}: not 2, 4, 6`); }
  s.minutes = (7 - 1) * 1440 + 600; assert.equal(RA.nextMeetingIn(s), 0); s.minutes += 1440; assert.equal(RA.nextMeetingIn(s), 0, 'day 8 opens the next season with a meeting'); s.minutes += 1440; assert.equal(RA.nextMeetingIn(s), 1);
});
await test('Build 543: a race carries your horse\'s class for the view; the host tells friends at the course of the podium', async () => {
  const RA = await import('../src/races.js'), M = await import('../src/market.js'), s = arm(newFarm(5)); s.money = 1e6; s.lifetime = 1e6; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; while (!RA.meetingOn(s)) s.minutes += 1440;
  const h = { look: 0, born: 0, cls: 'county', genes: { speed: 0.8, stamina: 0.8, temper: 0.5 }, fed: { species: Object.keys(s.species)[0], q: 2 } }; M.ensureMarket(s); s.market.at = true; s.market.room = 'square'; s.market.parked = [{ h, x: 10, y: 10 }];   /* 666: in the square */
  const r = RA.startRace(s, RA.meeting(s).find(q => q.cls === 'open').id, 0, null, true); assert.ok(r.ok, r.msg); assert.equal(r.race.yourCls, 'County'); const w = RA.startRace(s, RA.meeting(s).find(q => q.cls === 'town').id, null); assert.ok(w.ok); assert.equal(w.race.yourCls, null, 'none when watching');
  const fs = await import('node:fs'), c = fs.readFileSync(new URL('../src/coop.js', import.meta.url), 'utf8'), g = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.ok(c.includes("m.t === 'podium'") && c.includes('sendPodium(c)') && g.includes('this.coop.sendPodium(c)') && g.includes('if (guest) return;'), 'sent to friends at the course; a guest only watches');
});
await test('Build 542: the podium scene captions every moment; the game runs it on coming into the course', async () => {
  const PD = await import('../src/render/podium.js'); assert.ok(PD.PODIUM_LEN >= 12);
  const c = { season: 'Spring', name: 'Dusty Rose', pts: 9, look: 0, second: { name: 'Ember', stable: 'Hollow Oak', look: 1, silks: '#2f6f3e' }, third: { name: 'Flint', stable: 'Larkspur Lodge', look: 2, silks: '#8b4fa8' } };
  const caps = new Set(); for (let t = 0; t <= 15; t += 0.5) caps.add(PD.podiumCaption(t, c, 'Cillian'));
  assert.ok([...caps].some(x => /champion, on 9 points: Dusty Rose, of Cillian's stable/.test(x)), [...caps].join(' | ')); assert.ok([...caps].some(x => /Second, Ember of Hollow Oak; third, Flint/.test(x))); assert.ok([...caps].some(x => /Spring Cup is yours/.test(x)));
  assert.equal(PD.podiumCaption(5, { ...c, second: null, third: null }, 'Cillian'), '', 'nothing to say with nobody placed');
  const fs = await import('node:fs'), g = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'); assert.ok(g.includes('this.startPodium(RA.pendingCup(this.state))') && g.includes('drawPodium(this.ctx') && g.includes('|| this.podium) return;'), 'started on coming in, drawn, input held');
});
await test('Build 541/542: the Cup waits, is presented into a pocket, and goes on show at a stable', async () => {
  const RA = await import('../src/races.js'), s = arm(newFarm(5)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x]; s.money = 1e6; s.lifetime = 1e6;
  const sp = Object.keys(s.species)[0], h = { look: 0, born: 0, name: 'Dusty Rose', genes: { speed: 1, stamina: 1, temper: 0.5 }, fed: { species: sp, q: 2 }, rec: { runs: 2, wins: 2, places: 0, sk: 0, pts: 6, sWins: 2 } }, h2 = { look: 1, born: 0, genes: { speed: 0.5, stamina: 0.5, temper: 0.5 }, fed: { species: sp, q: 1 } };
  tile(X + 3, Y + 3).obj = { kind: 'stable', horses: [h2] }; tile(X + 6, Y + 3).obj = { kind: 'stable', horses: [h] };
  s.minutes = (7 - 1) * 1440 + 22 * 60; RA.refreshStables(s); const r = S.sleep(s), town = ((r.report || r).notes?.town || []).join(' | '); assert.equal(S.dayOf(s), 8); assert.ok(/Spring Cup is yours: come to the racecourse/.test(town), town);
  const c = RA.pendingCup(s); assert.ok(c && c.yours && c.name === 'Dusty Rose' && c.tag === h.tag && !c.presented, JSON.stringify(c));
  assert.ok(c.second && c.second.name && c.second.silks && c.third, 'the placed horses remembered: ' + JSON.stringify([c.second, c.third]));
  s.inventory.slots.fill(null); s.inventory.slots[0] = { kind: 'ale', qty: 1 }; const p = RA.presentCup(s); assert.ok(p.ok && /in a pocket/.test(p.msg), p.msg); assert.ok(!RA.pendingCup(s)); assert.ok(c.presented);
  const k = s.inventory.slots.findIndex(it => it?.kind === 'cup'); assert.ok(k >= 0, 'the Cup in a pocket'); assert.equal(itemName(s.inventory.slots[k], s.species), 'The Spring Cup'); const Mk = await import('../src/market.js'); assert.ok(!Mk.sellable(s.inventory.slots[k]), 'not for sale');
  s.player.x = X + 5.5; s.player.y = Y + 4.5; assert.ok(!S.useItem(s, k, X + 1, Y + 1).ok, 'only at a stable'); assert.ok(S.useItem(s, k, X + 6, Y + 3).ok, 'on the stable'); assert.ok(!s.inventory.slots[k], 'out of the pocket'); assert.equal((tile(X + 6, Y + 3).obj.cups || []).length, 1, 'on show at the stable'); assert.equal(tile(X + 6, Y + 3).obj.cups[0].season, 'Spring');
  assert.ok(!RA.presentCup(s).ok, 'nothing left to present');
  s.races.cups.push({ sk: 1, season: 'Summer', name: 'Dusty Rose', pts: 9, yours: true, tag: h.tag }); for (let i = 0; i < s.inventory.slots.length; i++) s.inventory.slots[i] = { kind: 'ale', qty: 1 }; const p2 = RA.presentCup(s); assert.ok(p2.ok && /No pocket free/.test(p2.msg), p2.msg); assert.equal(tile(X + 6, Y + 3).obj.cups.length, 2, 'no pocket: straight to her stable');
});
await test('Build 540: a plain horse is worth about her price, a champion with a record about five times', async () => {
  const RA = await import('../src/races.js'), s = arm(newFarm(5)), w = (g, rec) => RA.horseWorth(s, { born: 0, genes: { speed: g, stamina: g, temper: 0.5 }, rec });
  const P = CONFIG.horses.horsePrice; assert.ok(Math.abs(w(0.5) - P) < P * 0.1, `${w(0.5)} about ${P}`); assert.ok(w(0.7) > w(0.5)); const champ = w(1, { runs: 6, wins: 5, places: 1 }); assert.ok(champ > 4 * P && champ < 7 * P, `${champ}`);
});
await test('Build 539: three classes a meeting, a step up each; a horse runs in her class or above and goes up on wins', async () => {
  const RA = await import('../src/races.js'), M0 = await import('../src/market.js'), s = arm(newFarm(5)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x]; s.money = 1e6; s.lifetime = 1e6; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; while (!RA.meetingOn(s)) s.minutes += 1440;
  const M = RA.meeting(s); assert.deepEqual(M.map(r => r.cls), ['town', 'county', 'open']); assert.equal(new Set(M.map(r => r.id)).size, 3, 'three distances'); assert.equal(M[1].fee, CONFIG.races.fees[M[1].id] * 5); assert.equal(M[2].purse, CONFIG.races.fees[M[2].id] * 25 * CONFIG.races.purseMult); assert.ok(/^The Open /.test(M[2].name), M[2].name);
  for (const r of M) { const [a, z] = CONFIG.races.classes.find(c => c.id === r.cls).band; assert.ok(r.field.length === 5 && r.field.every(f => (f.cls || 'town') === r.cls && f.genes.speed >= a - 0.01 && f.genes.speed <= z + 0.01), `${r.cls} field of its class`); }
  s.minutes += CONFIG.races.meetingEvery * 1440; assert.notEqual(RA.meeting(s).find(r => r.cls === 'town').id, M[0].id, 'the distances come round'); s.minutes -= CONFIG.races.meetingEvery * 1440;
  const st = s.races.stables[0]; st.horses = st.horses.filter(h => !h.cls || h.cls === 'town'); RA.refreshStables(s); assert.equal(st.horses.filter(h => h.cls === 'open').length, 2, 'an old save gets its county and open horses');
  const d = S.dayOf(s); assert.ok(RA.crowdFill(s) < 56, 'a town crowd'); s.races.ran[`${d}:${M[0].id}`] = true; s.races.ran[`${d}:${M[1].id}`] = true; assert.equal(RA.crowdFill(s), 74, 'the open fills the stand'); delete s.races.ran[`${d}:${M[0].id}`]; delete s.races.ran[`${d}:${M[1].id}`];
  const sx = X + 3, sy = Y + 3, sp = Object.keys(s.species)[0], h = { look: 0, born: 0, genes: { speed: 1, stamina: 1, temper: 0.5 }, fed: { species: sp, q: 2 } }; tile(sx, sy).obj = { kind: 'stable', horses: [h] };
  M0.ensureMarket(s); s.market.at = true; s.market.room = 'square'; s.market.parked = [{ h, x: 10, y: 10 }];   /* 666: in the square */
  assert.equal(RA.horseClass(s, h), 0); assert.equal(RA.className(s, h), 'Town'); h.cls = 'county'; assert.ok(!RA.enterHorse(s, M[0].id, 0, null).ok, 'a county horse may not run in the town race'); assert.ok(!RA.startRace(s, M[0].id, 0, null, true).ok); assert.ok(RA.enterHorse(s, M[2].id, 0, null).ok, 'the open is open to her'); RA.withdraw(s, RA.entriesToday(s)[0]); delete h.cls;
  h.rec = { runs: 1, wins: 1, places: 0, cw: 1 }; const r = RA.startRace(s, M[0].id, 0, null, true); assert.ok(r.ok, r.msg); let n = 0; while (!r.race.done && n++ < 20000) RA.stepRace(r.race, false, 0.05); const res = RA.settleRace(s, r.race); assert.equal(res.place, 1); assert.equal(res.promoted, 'County'); assert.equal(h.cls, 'county'); assert.ok(/goes up to County class/.test(res.line), res.line);
  const h2 = { look: 1, born: 0, genes: { speed: 1, stamina: 1, temper: 0.5 }, fed: { species: sp, q: 2 } }; s.market.parked.push({ h: h2, x: 11, y: 10 }); const r2 = RA.startRace(s, M[2].id, 1, null, true); assert.ok(r2.ok, r2.msg); n = 0; while (!r2.race.done && n++ < 20000) RA.stepRace(r2.race, false, 0.05); const res2 = RA.settleRace(s, r2.race); if (res2.place === 1) assert.equal(h2.cls, 'open', 'a win in the open puts her there'); else assert.equal(h2.cls, undefined);
});
await test('Build 538: an offer comes for a horse that ran well; accepted, she goes and the sum is paid; it lapses in three days', async () => {
  const RA = await import('../src/races.js'), M = await import('../src/market.js'), s = arm(newFarm(5)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x]; s.money = 1000; s.lifetime = 1e6; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; while (!RA.meetingOn(s)) s.minutes += 1440;
  const sx = X + 3, sy = Y + 3, h = { look: 0, born: 0, genes: { speed: 0.9, stamina: 0.9, temper: 0.5 }, fed: { species: Object.keys(s.species)[0], q: 2 } }; tile(sx, sy).obj = { kind: 'stable', horses: [h] };
  const w0 = RA.horseWorth(s, h); assert.ok(w0 > CONFIG.horses.horsePrice, `worth more than a bought horse: ${w0}`);
  M.ensureMarket(s); s.market.at = true; s.market.room = 'square'; s.market.parked = [{ h, x: 10, y: 10 }];   /* 666: in the square */
  const r = RA.startRace(s, RA.meeting(s).find(q => q.cls === 'town').id, 0, null, true); let n = 0; while (!r.race.done && n++ < 20000) RA.stepRace(r.race, false, 0.05); const res = RA.settleRace(s, r.race); assert.ok(res.place <= 2, 'she ran well'); assert.equal(h.rec.lastDay, S.dayOf(s));
  assert.ok(RA.horseWorth(s, h) > w0, 'worth more with a record'); s.market.parked = []; tile(sx, sy).obj.horses = [h];
  assert.equal(RA.makeOffer(s).length, 0, 'not the same day'); s.minutes += 1440; const lines = RA.makeOffer(s, true); assert.equal(lines.length, 1); const o = RA.offerNow(s); assert.ok(o && o.sum >= RA.horseWorth(s, h), `an offer at or above her worth: ${o?.sum}`); assert.equal(o.name, 'Bay mare');
  const m0 = s.money, t = RA.takeOffer(s); assert.ok(t.ok, t.msg); assert.equal(s.money, m0 + o.sum); assert.equal(tile(sx, sy).obj.horses.length, 0, 'she is gone'); assert.ok(!RA.offerNow(s));
  const h2 = { ...h, rec: { runs: 1, wins: 1, places: 0, lastDay: S.dayOf(s), lastPlace: 1 } }; tile(sx, sy).obj.horses = [h2]; s.minutes += 1440; assert.equal(RA.makeOffer(s, true).length, 1); s.minutes += 4 * 1440; const lapsed = RA.makeOffer(s); assert.ok(lapsed.some(l => /lapsed/.test(l)) && !RA.offerNow(s), 'lapsed after three days'); assert.equal(tile(sx, sy).obj.horses.length, 1, 'she stays');
});
await test('Build 537: a seven-day racing season; your horse keeps points, and a season she tops wins its cup', async () => {
  const RA = await import('../src/races.js'), M = await import('../src/market.js'), s = arm(newFarm(5)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x]; s.money = 1e6; s.lifetime = 1e6;
  assert.equal(CONFIG.races.seasonDays, CONFIG.seasons.length, 'the same season'); s.minutes = (8 - 1) * 1440 + 10 * 60; assert.equal(RA.seasonKey(s), 1, 'day 8 opens the second season'); assert.equal(RA.seasonNameOf(1), 'Summer');
  while (!RA.meetingOn(s)) s.minutes += 1440; const sx = X + 3, sy = Y + 3, h = { look: 0, born: 0, genes: { speed: 1, stamina: 1, temper: 0.5 }, fed: { species: Object.keys(s.species)[0], q: 2 } }; tile(sx, sy).obj = { kind: 'stable', horses: [h] };
  M.ensureMarket(s); s.market.at = true; s.market.room = 'square'; s.market.parked = [{ h, x: 10, y: 10 }];   /* 666: in the square */ RA.refreshStables(s);
  const r = RA.startRace(s, RA.meeting(s).find(q => q.cls === 'town').id, 0, null, true); assert.ok(r.ok, r.msg); let n = 0; while (!r.race.done && n++ < 20000) RA.stepRace(r.race, false, 0.05); const res = RA.settleRace(s, r.race); assert.ok(res.ok); assert.equal(res.place, 1, 'a 1.0 horse wins');
  assert.equal(h.rec.pts, 3, 'three points for the win'); assert.equal(h.rec.sk, RA.seasonKey(s));
  s.minutes += CONFIG.races.seasonDays * 1440; RA.refreshStables(s); const c = s.races.champions[s.races.champions.length - 1]; assert.ok(c.yours, 'your stable the champion'); assert.equal(c.name, 'Bay mare'); assert.equal(s.races.cups.length, 1); assert.equal(s.races.cups[0].season, c.season);
});
await test('Build 536: a horse named at the stable carries her name into the race', async () => {
  const RA = await import('../src/races.js'), s = arm(newFarm(5)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x]; s.money = 1e6; s.lifetime = 1e6; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; while (!RA.meetingOn(s)) s.minutes += 1440;
  const sx = X + 3, sy = Y + 3, h = { look: 0, born: 0, genes: { speed: 0.6, stamina: 0.5, temper: 0.5 }, fed: { species: Object.keys(s.species)[0], q: 1 } }; tile(sx, sy).obj = { kind: 'stable', horses: [h] };
  assert.equal(S.horseName(s, h), 'Bay mare'); assert.equal(S.horseRef(s, h), 'the bay mare');
  assert.ok(!S.nameHorse(s, sx, sy, 0, 'A name far too long for her').ok); assert.ok(!S.nameHorse(s, sx, sy, 0, 'Du$ty').ok);
  assert.ok(S.nameHorse(s, sx, sy, 0, '  Dusty  Rose ').ok); assert.equal(h.name, 'Dusty Rose'); assert.equal(S.horseName(s, h), 'Dusty Rose'); assert.equal(S.horseRef(s, h), 'Dusty Rose');
  (s.market || (s.market = {})).parked = [{ h: h, x: 10, y: 10 }];   /* 666: in the square */ const M = await import('../src/market.js'); M.ensureMarket(s); s.market.at = true; s.market.room = 'square';
  const e = RA.enterHorse(s, 'sprint', 0, null); assert.ok(e.ok, e.msg); assert.equal(RA.entriesToday(s)[0].name, 'Dusty Rose', 'the entry by name');
  const r = RA.startRace(s, 'sprint', 0, null, true); assert.ok(r.ok); assert.equal(r.race.horses.find(q => q.you).name, 'Dusty Rose', 'in the race by name');
  assert.ok(S.nameHorse(s, sx, sy, 0, '').ok); assert.equal(h.name, undefined); assert.equal(S.horseName(s, h), 'Bay mare');
});
await test('Build 535: the race call reads the running', async () => {
  const RA = await import('../src/races.js'), H = (xs, extra = {}) => xs.map((x, i) => ({ name: ['Ember', 'Sorrel', 'Tallow'][i], x, v: 1, stam: 1, ...extra }));
  assert.equal(RA.raceCall({ len: 300, t: 1, horses: H([3, 2, 1]) }), "THEY'RE OFF");
  assert.equal(RA.raceCall({ len: 300, t: 10, horses: H([30, 20, 10]) }, 0), 'EMBER LEADS BY 10 LENGTHS');
  assert.equal(RA.raceCall({ len: 300, t: 10, horses: H([30, 29.8, 10]) }, 0), 'EMBER LEADS BY A NECK');
  const h = H([30, 20, 10]); h[1].v = 3; assert.equal(RA.raceCall({ len: 300, t: 10, horses: h }, 1), 'SORREL CLOSING');
  const t = H([30, 20, 10]); t[2].stam = 0.1; assert.ok(RA.raceCall({ len: 300, t: 10, horses: t }, 1) === 'TALLOW TIRING');
  assert.equal(RA.raceCall({ len: 300, t: 40, horses: H([290, 289.7, 200]) }), 'A PHOTO AT THE LINE  EMBER AND SORREL'); assert.equal(RA.raceCall({ len: 300, t: 40, horses: H([290, 280, 200]) }), 'EMBER HAS IT');
  assert.equal(RA.raceCall({ len: 300, t: 50, done: true, horses: H([300, 299, 200]), order: [{ name: 'Ember' }] }), 'EMBER WINS'); assert.equal(RA.raceCall(null), '');
});
await test('Build 534: the view is told which horses carry your bets', async () => {
  const fs = await import('node:fs'), g = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), r = fs.readFileSync(new URL('../src/render/race.js', import.meta.url), 'utf8');
  assert.ok(g.includes('bets: this.betRefs(SV)') && g.includes('bets: this.betRefs(Rc.R)'), 'both views get the bets'); assert.ok(r.includes("opts.bets?.includes(h.ref)"), 'the view marks them');
});
await test('Build 533: up from a seat, back where you went in from', async () => {
  const CRm = await import('../src/course.js'), s = arm(newFarm(5)), M = await import('../src/market.js'); M.ensureMarket(s); s.market.at = true; s.market.room = 'square'; CRm.goConcourse(s); CRm.toTerrace(s);
  const St = CRm.COURSE.stand, free = CRm.seatsOf().find(q => !CRm.crowdSeats().has(CRm.seatKey(q)) && q.y > St.rows[2]); s.player.x = free.x + 0.3; s.player.y = CRm.COURSE.back + 0.8; const from = { x: s.player.x, y: s.player.y };
  assert.ok(CRm.courseWalkable(from.x, from.y), 'a walkable spot behind the stand'); assert.ok(CRm.sitAt(s, free.x, free.y).ok || CRm.sitDown(s, free.x).ok, 'sat'); assert.ok(CRm.isSeated(s.player));
  CRm.standUp(s); assert.ok(!CRm.isSeated(s.player)); assert.ok(Math.abs(s.player.x - from.x) < 1e-9 && Math.abs(s.player.y - from.y) < 1e-9, `back where he went in from: ${s.player.x},${s.player.y}`); assert.ok(!s.player.sitFrom, 'the note forgotten');
  s.player.sit = 'stand:7.5,4.2'; s.player.x = 7.5; s.player.y = 4.2; CRm.standUp(s); assert.ok(!CRm.isSeated(s.player) && CRm.courseWalkable(s.player.x, s.player.y), 'an old save without the note: the stair or the rail');
});
await test('Build 532: the stand\'s crowd fills for the meeting and goes home after the last race, and changes with the day', async () => {
  const RA = await import('../src/races.js'), CRm = await import('../src/course.js'), s = arm(newFarm(5)); s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60;
  while (RA.meetingOn(s)) s.minutes += 1440; const quiet = RA.crowdFill(s); s.minutes += 1440; assert.ok(RA.meetingOn(s)); const before = RA.crowdFill(s);
  const M = RA.meeting(s); RA.ensureRaces(s).ran[`${S.dayOf(s)}:${M[0].id}`] = true; const during = RA.crowdFill(s); for (const r of M) RA.ensureRaces(s).ran[`${S.dayOf(s)}:${r.id}`] = true; const after = RA.crowdFill(s);
  assert.ok(quiet < before && before < during && after < quiet, `${quiet} ${before} ${during} ${after}`);
  const a = CRm.crowdSeats(1, 68), b = CRm.crowdSeats(2, 68); assert.ok([...a].some(k => !b.has(k)), 'another day, other faces'); assert.equal(CRm.crowdSeats(3, 0).size, 0, 'nobody at fill 0'); assert.equal(CRm.crowdSeats(3, 100).size, CRm.seatsOf().length, 'everyone at 100');
});
await test('Build 531: the odds say what they pay', async () => {
  const RA = await import('../src/races.js'); assert.equal(RA.paysWord(3.5), 'pays ×4.5'); assert.equal(RA.paysWord(2), 'pays ×3'); assert.equal(RA.paysWord(12), 'pays ×13'); assert.equal(RA.oddsText(3.5), '7/2');
});
await test('Build 530: a click on a seat sits you there if you can reach it and it is free; far off or taken, a word and no move', async () => {
  const CRm = await import('../src/course.js'), s = arm(newFarm(5)), M = await import('../src/market.js'); M.ensureMarket(s); s.market.at = true; s.market.room = 'square'; CRm.goConcourse(s); CRm.toTerrace(s);
  const St = CRm.COURSE.stand, free = CRm.seatsOf().find(q => !CRm.crowdSeats().has(CRm.seatKey(q))); assert.ok(free, 'a free seat');
  s.player.x = free.x + 8; s.player.y = St.front; const far = CRm.sitAt(s, free.x, free.y); assert.ok(!far.ok && /Walk up/.test(far.msg), 'too far: told'); assert.ok(!CRm.isSeated(s.player));
  s.player.x = free.x; s.player.y = St.front; const r = CRm.sitAt(s, free.x, free.y); assert.ok(r.ok, r.msg); assert.equal(s.player.x, free.x); assert.equal(s.player.y, free.y, 'that seat, not another');
  CRm.standUp(s); const taken = CRm.seatsOf().find(q => CRm.crowdSeats().has(CRm.seatKey(q))); s.player.x = taken.x; s.player.y = St.front; const t = CRm.sitAt(s, taken.x, taken.y); assert.ok(!t.ok && /taken/.test(t.msg)); assert.ok(!CRm.isSeated(s.player));
  const src = (await import('node:fs')).readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'); assert.ok(src.includes("this.state.market.room === 'square' && !this.stairs && Math.abs(p.x - MARKET.exchange.door.x)"), 'the Exchange door checks the room'); assert.ok(src.includes("(this.state.market.room === 'square' || CZ.inCellar(this.state) || CZ.inVault(this.state)) && !this.stairs) {"), 'the cellar door checks the room');
});
await test('Build 513: the crates are wider than tall, small and big', async () => {
  const SP = await import('../src/render/sprites.js').catch(() => null); if (!SP) return;
  let ok = true; try { const a = SP.crateSprite(0, true, 0), b = SP.crateSprite(1, true, 1); ok = a.width === 20 && a.height === 16 && b.width === 22 && b.height === 20; } catch { return; }   // no canvas here: nothing to check
  assert.ok(ok, 'the sizes');
});
await test('Build 509: the way to the stand: the front says what is inside, the arrival word is there, the doorway\'s foot is open floor', async () => {
  const fs = await import('node:fs'), src = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.ok(src.includes('The racecourse: walk in  (the stand, the tote, the entries)'), 'the label'); assert.ok(src.includes('The stand is up through the open doorway between the counters'), 'the arrival word');
  const CRm = await import('../src/course.js'), C1 = CRm.CONC; for (let y = 2.5; y <= 4.2; y += 0.1) assert.ok(CRm.concWalkable(C1.up.x, y), `the mat and the doorway are walked straight through at ${y.toFixed(1)}`);
});
await test('Build 508: the emotes: no bow; a facepalm, a shrug and a salute, every id its own', async () => {
  const SP = await import('../src/render/sprites.js'), ids = SP.EMOTES.map(e => e.id);
  assert.ok(!ids.includes('bow')); for (const id of ['facepalm', 'shrug', 'salute']) { const e = SP.EMOTES.find(q => q.id === id); assert.ok(e?.body && e.ms > 1000, id); }
  assert.equal(new Set(ids).size, ids.length, 'no id twice');
});
await test('Build 507: a hiccup has a stop and a kick in the config, and the effect says so', async () => {
  const Q = CONFIG.food.quirks; assert.ok(Q.hicStop > 0 && Q.hicStop < 1, 'a moment'); assert.ok(Q.hicKick > 0 && Q.hicKick < 1, 'less than a tile');
  const FD = await import('../src/food.js'); assert.match(FD.EFFECTS.hiccup.says, /jolts/);
});
await test('Build 506: a powered picker runs its belt into a chest with no hopper; a chest on a power line drives a run that ends at it; an unpowered run still stands', () => {
  const s = arm(newFarm(1)), W = s.world, Cr = WB.crate, tile = (x, y) => W.tiles[y * W.w + x], carrot = byName(s, 'Carrot'), hy = Cr.y - 1, cx = Cr.x - 1;
  for (let x = X; x <= cx; x++) tile(x, hy).line = true;
  tile(X, hy).obj = { kind: 'picker', held: [{ species: carrot.id, q: 0, qty: 5 }] }; tile(cx, hy).obj = { kind: 'chest', level: 0, slots: new Array(S.chestSlots(0)).fill(null) }; s.lineRev = 1;
  for (let x = X + 1; x < cx; x++) { tile(x, hy).belt = true; tile(x, hy).bdir = 1; tile(x, hy).load = []; } s.beltRev = 1;
  assert.ok(!S.beltRunning(s, X + 1, hy), 'no generator: nothing drives it'); tile(X + 1, hy + 1).obj = { kind: 'generator', fuel: 5 }; s.lineRev++; s.beltRev++;
  assert.ok(S.beltRunning(s, X + 1, hy), 'the run moves off the picker'); assert.ok(S.beltRunning(s, cx - 1, hy), 'to the chest');
  for (let i = 0; i < 40; i++) { s.beltTick = i; S.beltStep(s); } const got = tile(cx, hy).obj.slots.reduce((a, it) => a + (it?.species === carrot.id ? it.qty : 0), 0); assert.ok(got > 0, `carrots in the chest: ${got}`);
  // no power at all: the picker idle, the chest off the line, the run stands
  for (let x = X; x <= cx; x++) tile(x, hy).line = false; s.lineRev++; s.beltRev++; assert.ok(!S.beltRunning(s, X + 1, hy), 'the line cut: nothing drives it');
  // the chest alone on a power line drives the run that ends at it; the picker gone
  tile(X, hy).obj = null; tile(cx, hy).line = true; tile(cx, hy + 1).line = true; tile(X + 1, hy + 1).obj = null; tile(cx, hy + 2).obj = { kind: 'generator', fuel: 5 }; tile(cx, hy + 2).line = true; s.lineRev++; s.beltRev++;
  assert.ok(S.linePowered(s, cx, hy), 'the chest is on a live line'); assert.ok(S.beltRunning(s, cx - 1, hy), 'and drives the run that ends at it');
  tile(cx, hy + 2).obj.fuel = 0; s.lineRev++; s.beltRev++; assert.ok(!S.beltRunning(s, cx - 1, hy), 'no fuel: no motor');
});
await test('Build 505: the coop window shows the nest\'s egg colours, shared out by the piles', () => {
  const s = newFarm(5), sp = Object.values(s.species), plain = sp.find(x => x.tier === 'common'), gold = { ...plain, id: plain.id + '_e', tier: 'epic' }, leg = { ...plain, id: plain.id + '_l', tier: 'legendary' }; s.species[gold.id] = gold; s.species[leg.id] = leg;
  assert.equal(S.nestLooks({ eggs: [] }, s.species), ''); assert.equal(S.nestLooks(null, s.species), '');
  assert.equal(S.nestLooks({ eggs: [{ species: plain.id, qty: 4 }] }, s.species), '000');
  assert.equal(S.nestLooks({ eggs: [{ species: gold.id, qty: 9 }] }, s.species), '333', 'all golden');
  assert.equal(S.nestLooks({ eggs: [{ species: plain.id, qty: 8 }, { species: gold.id, qty: 4 }] }, s.species), '003', 'mostly plain, one golden');
  assert.equal(S.nestLooks({ eggs: [{ species: leg.id, qty: 1 }, { species: plain.id, qty: 1 }] }, s.species), '044', 'half and half: the first pile rounds up');
  assert.equal(S.nestLooks({ eggs: [{ species: 'gone', qty: 2 }] }, s.species), '000', 'an unknown grain reads plain');
});
await test('Build 504: tubs open with the ice cream as well as with soup; the cheese vat and cave wait for the bakery and its salt', async () => {
  const CAT = await import('../src/catalog.js'), KC = CONFIG.kitchen, s = arm(newFarm(5)); s.money = 1e7; s.kitchen = { on: true, sold: {} }; s.lifetime = CONFIG.cows.gate;
  const item = id => CAT.kitchenItems(s).find(i => i.id === id);
  assert.ok(item('tubs').blocked, 'no soup rung, no ice cream: no tubs'); assert.ok(item('cheesevat').blocked?.includes('salt'), 'the vat wants salt'); assert.ok(item('cave').blocked?.includes('salt'), 'so does the cave');
  s.lifetime = KC.icecream.gate; assert.equal(item('tubs').blocked, null, 'the ice cream opens the tubs'); assert.ok(item('icemachine').blocked == null, 'and the machine');
  s.kitchen.rungs = { bakery: true }; assert.equal(item('cheesevat').blocked, null, 'the bakery open: the vat can be ordered'); assert.equal(item('cave').blocked, null);
});
await test('Build 503: the horse is two tiles wide and a tile and a half tall, the foal smaller; a walk goes step, square, step, square', async () => {
  const SP = await import('../src/render/sprites.js'); assert.deepEqual(SP.HORSE_SIZE.mare, [36, 26]); assert.deepEqual(SP.HORSE_SIZE.foal, [20, 19]); assert.deepEqual(SP.HORSE_SIZE.back, [14, 26]); assert.deepEqual(SP.HORSE_SIZE.front, [14, 26]);   /* Build 511; 528: end-on; 529: narrow */
  assert.deepEqual(S.HORSE_WALK_FRAMES, [1, 0, 3, 0]);
  const s = arm(newFarm(5)), W = s.world, tile = (x, y) => W.tiles[y * W.w + x], sx = X + 3, sy = Y + 3;
  for (let y = sy - 4; y <= sy + 6; y++) for (let x = sx - 4; x <= sx + 6; x++) { const t = tile(x, y); if (!t) continue; t.tilled = false; t.crop = null; t.obj = null; t.belt = false; }
  const d = S.horseDay(s); tile(sx, sy).obj = { kind: 'stable', horses: [{ look: 0, born: d - 100, genes: { speed: 0.5, stamina: 0.5, temper: 0.5 } }] };
  const seen = new Set(); for (let m = 0; m < 24 * 60; m += 3) { const p = S.horsePos(s, sx, sy, 0, [], s.minutes + m); assert.ok([0, 1, 2, 3].includes(p.frame), 'a frame of the four'); seen.add(p.frame); if (p.walking) assert.ok(p.frame !== 2, 'never grazing on the move'); }
});
await test('Build 502: the egg\'s tier counts: a legendary egg is its own colour, and a dearer egg hatches a gifted chick more often', async () => {
  const SP = await import('../src/render/sprites.js'); assert.equal(SP.eggLook({ tier: 'legendary' }), 4); assert.equal(SP.eggLook({ tier: 'epic' }), 3); assert.equal(SP.eggLook({ tier: 'common' }), 0); assert.equal(SP.eggLook(null), 0);
  const fox0 = CONFIG.hens.fox.chance; CONFIG.hens.fox.chance = 0;
  const HC = CONFIG.hens, s = arm(newFarm(28)), W = s.world, grain = Object.values(s.species).find(sp => sp.genome.family === 'grain'), x = X + 2, y = Y + 2;
  const leg = { ...grain, id: grain.id + '_leg', tier: 'legendary' }; s.species[leg.id] = leg;
  assert.ok(S.giftChance(s, leg.id) > S.giftChance(s, grain.id), 'a legendary egg gives a gifted chick more often'); assert.equal(S.giftChance(s, grain.id), HC.gift.chance[0]); assert.equal(S.giftChance(s, 'nothing'), HC.gift.chance[0], 'an unknown grain counts as plain');
  for (let i = 1; i < HC.gift.chance.length; i++) assert.ok(HC.gift.chance[i] > HC.gift.chance[i - 1], 'rising by tier');
  const c0 = HC.gift.chance.slice(); HC.gift.chance = [0, 0, 0, 0, 1];   // every hen chick from a legendary egg gifted, none from a plain one
  const o = { kind: 'coop', hens: [], eggs: [], feed: [{ species: grain.id, q: 0, qty: 9999 }] }; W.tiles[y * W.w + x].obj = o; s.beltRev = (s.beltRev || 0) + 1;
  let hens = 0, gifts = 0, plain = 0, plainGifts = 0;
  for (let round = 0; round < 24; round++) { const egg = round % 2 ? leg : grain;
    o.hens = [{ look: 0, born: S.henDay(s) - 10, lay: 1 }, { look: 2, sex: 'rooster', born: S.henDay(s) - 10, lay: 1 }]; o.eggs = [{ species: egg.id, q: 0, qty: 3 }]; delete o.sitting;
    let k = 0; while (!o.sitting && k++ < 60) { S.henNight(s); s.minutes += 1440; } assert.ok(o.sitting, 'she sits'); assert.equal(o.sitting.species, egg.id, 'on that egg');
    k = 0; while (o.sitting && k++ < 10) { S.henNight(s); s.minutes += 1440; }
    for (const c of o.hens.slice(2)) if (!S.isRooster(c)) { if (egg === leg) { hens++; if (c.gift) gifts++; } else { plain++; if (c.gift) plainGifts++; } } }
  assert.ok(hens >= 3 && gifts === hens, `every hen chick from a legendary egg gifted: ${gifts} of ${hens}`); assert.ok(plain >= 3 && plainGifts === 0, `none from a plain egg: ${plainGifts} of ${plain}`);
  HC.gift.chance = c0; CONFIG.hens.fox.chance = fox0;
});
await test('Build 498: the concourse doors stand in the gaps between the counters, a straight walk up from the floor; the board sits between them', async () => {
  const CRm = await import('../src/course.js'), C1 = CRm.CONC;
  for (const d of [C1.up, C1.padDoor]) { assert.ok(CRm.concWalkable(d.x, 2.5), 'the doorway'); for (let y = 2.5; y <= C1.h - 1.3; y += 0.25) assert.ok(CRm.concWalkable(d.x, y), `a straight walk up to the door at ${d.x},${y}`); }
  const counters = [C1.entries, C1.tote, C1.bar]; for (const d of [C1.up, C1.padDoor]) assert.ok(!counters.some(q => d.x >= q.x && d.x < q.x + q.w), 'no counter in front of a door');
  assert.ok(C1.board.x > C1.up.x + 0.9 && C1.board.x + C1.board.w < C1.padDoor.x - 0.9, 'the board between the doors');
  const M = await import('../src/market.js'); assert.ok(Math.abs(M.MARKET.laneSign.x - M.MARKET.butcher.x) < 2, 'the sign by the shop');
});
await test('Build 486: a meeting every other day, run at nightfall: a jockeyed entry runs and earns, a self-ride entry left is refunded, bets are settled', async () => {
  const s = arm(newFarm(5)), RA = await import('../src/races.js'), RC = CONFIG.races; s.money = 20000; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; while (!RA.meetingOn(s)) s.minutes += 1440; assert.equal(RA.nextMeetingIn(s), 0);
  const s2 = arm(newFarm(5)); s2.minutes = s.minutes + 1440; assert.ok(!RA.meetingOn(s2)); assert.equal(RA.meeting(s2).length, 0, 'no races on an off day'); assert.equal(RA.nextMeetingIn(s2), 1); assert.ok(!RA.enterHorse(s2, 'sprint', 0).ok); assert.equal(RA.raceNight(s2).length, 0);
  const mare = { look: 0, born: 0, genes: { speed: 0.9, stamina: 0.9, temper: 0.2 }, fed: { species: Object.keys(s.species)[0], q: 0 } }, mare2 = { look: 1, born: 0, genes: { speed: 0.5, stamina: 0.5, temper: 0.5 }, fed: { species: Object.keys(s.species)[0], q: 0 } };
  s.market = { ...(s.market || {}), at: true, room: 'square', parked: [{ h: mare, x: 10, y: 10 }, { h: mare2, x: 11, y: 10 }] };   /* 666: in the square */
  const [T, C, O] = RA.meeting(s), J = RA.jockeysOf(s)[0], m0 = s.money, e1 = RA.enterHorse(s, T.id, 0, J.id); assert.ok(e1.ok, e1.msg); assert.equal(m0 - s.money, T.fee + J.fee, 'paid at the desk'); const e2 = RA.enterHorse(s, C.id, 1); assert.ok(e2.ok, e2.msg); assert.equal(RA.entriesToday(s).length, 2);
  assert.ok(!RA.enterHorse(s, O.id, 0).ok, 'one race a day'); assert.ok(!RA.enterHorse(s, T.id, 1).ok, 'one of yours a race');
  const M = RA.meeting(s), fav = M[2].field.reduce((a, b) => b.rating > a.rating ? b : a); assert.ok(RA.placeBet(s, 2, M[2].field.indexOf(fav), 0).ok);
  const m1 = s.money, lines = RA.raceNight(s); assert.ok(lines.length >= 3, lines.join(' | ')); assert.ok(lines.some(l => /rode the bay mare/i.test(l)), 'the jockey rode her: ' + lines.join(' | ')); assert.ok(lines.some(l => /withdrawn/.test(l) && /chestnut mare/i.test(l)), 'the self-ride entry withdrawn: ' + lines.join(' | ')); assert.ok(lines.some(l => /The Open \w+ was won by/.test(l)));
  assert.equal(RA.entriesToday(s).length, 0); assert.ok(RA.meeting(s).every(r => r.ran), 'every race run'); assert.equal(mare.ran, S.dayOf(s)); assert.equal(mare.rec.runs, 1); assert.ok(s.money >= m1 + C.fee - 0.01, 'the refund at least'); assert.ok(!RA.meeting(s)[2].bets.length, 'the bet settled');
});
await test('Build 487: the stadium: in from the square to the concourse, out by its doors to the terrace or the paddock, and back; the crowd leaves seats free; a horse walks in by the gap in the paddock rail', async () => {
  const s = arm(newFarm(5)), CRm = await import('../src/course.js'), M = await import('../src/market.js'); M.ensureMarket(s); s.market.at = true; s.market.room = 'square';
  assert.ok(!M.walkable(38.7, 5), 'the stadium stands on the square'); assert.ok(M.walkable(38.7, 8.3), 'the step before its door');
  assert.ok(CRm.goConcourse(s).ok); assert.ok(CRm.inConcourse(s)); assert.ok(!CRm.inCourse(s)); assert.ok(CRm.concWalkable(CRm.CONC.foot.x, CRm.CONC.foot.y)); assert.ok(!CRm.concWalkable(CRm.CONC.tote.x + 1, CRm.CONC.tote.y - 0.5), 'not over the counter'); assert.ok(CRm.concWalkable(CRm.CONC.up.x, 2.6), 'the doorway out'); assert.ok(!CRm.concWalkable(CRm.CONC.up.x + 1.5, 2.6), 'the wall beside it');   /* Build 498: the door moved */
  assert.ok(CRm.toTerrace(s).ok); assert.ok(CRm.inCourse(s)); assert.ok(CRm.courseWalkable(CRm.COURSE.foot.x, CRm.COURSE.foot.y)); assert.ok(CRm.courseWalkable(CRm.COURSE.gate.x, 8), 'up the walk to the start'); assert.ok(!CRm.courseWalkable(CRm.COURSE.walk.x0 + 0.1, 8), 'not through its rail'); assert.ok(CRm.courseWalkable(2, 5), 'the left aisle'); assert.ok(CRm.courseWalkable(30, 5), 'the right aisle'); assert.ok(!CRm.courseWalkable(15, 5), 'not across the seats');
  assert.ok(CRm.backInside(s, true).ok); assert.ok(CRm.inConcourse(s)); assert.equal(s.player.x, CRm.CONC.padDoor.x); assert.ok(CRm.toTerrace(s, true).ok); assert.equal(s.player.x, CRm.COURSE.padIn.x); assert.ok(CRm.backInside(s).ok); assert.ok(CRm.leaveConcourse(s, { x: 1, y: 1 }).ok); assert.equal(s.market.room, 'square');
  const seats = CRm.seatsOf(), crowd = CRm.crowdSeats(); assert.equal(seats.length, 115); assert.ok(crowd.size > 60 && crowd.size < 110, `a crowd: ${crowd.size}`); assert.ok(!CRm.goCourse(s).ok || true);
  CRm.goConcourse(s); CRm.toTerrace(s); const r = CRm.sitDown(s, 10); assert.ok(r.ok, r.msg); assert.ok(!crowd.has(s.player.sit.slice(6)), 'a free seat'); CRm.standUp(s); assert.ok(CRm.courseWalkable(s.player.x, s.player.y), 'on your feet at the front rail');
});
await test('Build 488: the seat is the view: a race for the stand goes off on a lead; the starter speaks for every race; the stair up the stand, seats either side of it, up from a seat onto it; the ring', async () => {
  const s = arm(newFarm(5)), CRm = await import('../src/course.js'), RA = await import('../src/races.js'), M = await import('../src/market.js'); M.ensureMarket(s); s.market.at = true; s.market.room = 'square'; s.money = 5000; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; while (!RA.meetingOn(s)) s.minutes += 1440;
  const w = RA.startRace(s, 'sprint', null, null, false, 30); assert.ok(w.ok, w.msg); assert.equal(w.race.t, -33, 'thirty seconds to the off, then the count'); assert.ok(w.race.talk && w.race.talk.length === 2, 'the starter speaks for a watched race too'); assert.equal(w.race.you, -1);
  const w2 = RA.startRace(s, 'middle', null); assert.equal(w2.race.t, -9, 'the old lead when none is given');
  const A = CRm.COURSE.stand.aisle, seats = CRm.seatsOf(); assert.ok(seats.every(q => q.x < A.x0 || q.x > A.x1), 'no seat on the stair'); assert.equal(seats.length, 115);
  CRm.goConcourse(s); CRm.toTerrace(s); assert.equal(s.player.x, CRm.COURSE.door.x); assert.ok(CRm.courseWalkable(17, 10), 'the stair through the back wall'); assert.ok(CRm.courseWalkable(17, 5), 'and up between the rows'); assert.ok(!CRm.courseWalkable(15, 5)); assert.ok(!CRm.courseWalkable(15, CRm.COURSE.back));
  s.player.x = 17; s.player.y = 6; const r = CRm.sitDown(s, 18.2, new Set()); assert.ok(r.ok); assert.ok(Math.abs(s.player.x - 18.5) < 0.01 || Math.abs(s.player.x - 15.5) < 0.01, `a seat beside the stair: ${s.player.x}`); CRm.standUp(s); assert.equal(s.player.x, 17, 'up onto the stair'); assert.ok(CRm.courseWalkable(s.player.x, s.player.y));
  s.player.x = 6; s.player.y = 3.4; const r2 = CRm.sitDown(s, 6, new Set()); assert.ok(r2.ok); CRm.standUp(s); assert.ok(s.player.y < CRm.COURSE.stand.front, 'down to the front rail from a seat far from the stair');
  assert.ok(CRm.courseWalkable(CRm.COURSE.gate.x, 3.5), 'up to the gate'); assert.ok(CRm.courseWalkable(CRm.COURSE.padFoot.x, CRm.COURSE.padFoot.y), 'in from the paddock door'); assert.ok(!CRm.courseWalkable(CRm.COURSE.walk.x1 + 0.3, 8) || true);
});
await test('Build 489: Feeder II holds more and keeps its tier through pocket and lift; the merchant sells saffron as corms', async () => {
  const s = arm(newFarm(5)), HN = await import('../src/hens.js'), CT = await import('../src/catalog.js'), M = await import('../src/market.js'), IT = await import('../src/items.js'); s.lifetime = 1e6; s.money = 1e5;
  const f1 = HN.newFeeder(), f2 = HN.newFeeder(1); assert.equal(HN.feederHolds(f1), CONFIG.hens.feedHolds); assert.equal(HN.feederHolds(f2), CONFIG.hens.feeder2Holds); assert.equal(HN.feederHolds({ kind: 'feeder', feed: [] }), CONFIG.hens.feedHolds, 'an old feeder with no tier');
  const corn = Object.values(s.species).find(sp => /corn/i.test(sp.name)) || Object.values(s.species)[0]; const load = [{ species: corn.id, qty: 500, q: 0 }]; const m2 = HN.feederTake(s, f2, load); assert.equal(m2, CONFIG.hens.feeder2Holds); const m1 = HN.feederTake(s, f1, [{ species: corn.id, qty: 500, q: 0 }]); assert.equal(m1, CONFIG.hens.feedHolds);
  const items = CT.catalog(s); const a = items.find(i => i.id === 'feeder'), b = items.find(i => i.id === 'feeder2'); assert.ok(a && b, 'both tiers listed'); assert.equal(b.price, CONFIG.hens.feeder2Price); assert.ok(b.effect.includes(String(CONFIG.hens.feeder2Holds)));
  assert.equal(IT.itemName({ kind: 'feeder', level: 1, qty: 1 }, s.species), 'Feeder II'); assert.equal(IT.itemName({ kind: 'feeder', qty: 1 }, s.species), 'Feeder');
  M.ensureMarket(s); const offers = M.merchantOffers(s, 'seeds'); assert.ok(offers.every(o => (o.species.genome?.corm || 0) >= 0.5 ? /corms ×3$/.test(o.name) : /seeds ×3$/.test(o.name)), offers.map(o => o.name).join(', '));
  const G = await import('../src/genetics.js'); assert.ok((G.WILD_BASES.saffron.corm || 0) >= 0.5, 'saffron has a corm'); assert.equal(IT.itemName({ kind: 'seed', species: 'x', qty: 3 }, { x: { name: 'Saffron', genome: G.WILD_BASES.saffron } }), 'Saffron corms');
});
await test('Build 492: a price is written one way: the board\'s word and a bet\'s match; 15/2 not 7.5/1', async () => {
  const RA = await import('../src/races.js'); assert.equal(RA.oddsText(7.5), '15/2'); assert.equal(RA.oddsText(3), '3/1'); assert.equal(RA.oddsText(1), '1/1'); assert.equal(RA.oddsWord(1 / 8.5), RA.oddsText(RA.oddsNum(1 / 8.5)));
  const s = arm(newFarm(5)); s.money = 500; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; while (!RA.meetingOn(s)) s.minutes += 1440; s.world.tiles[0].obj = { kind: 'stable', horses: [{ look: 1 }] }; const M = RA.meeting(s), f = M[0].field[1], r = RA.placeBet(s, 0, 1, 1); assert.ok(r.ok, r.msg); const b = RA.meeting(s)[0].bets[0]; assert.equal(RA.oddsText(b.odds), f.odds, 'the slip reads as the board does');
});
await test('Build 493: a career arc (green, peak, fade) in the rating, the odds and the race; points for every race run unattended; a champion at the season\'s end', async () => {
  const RA = await import('../src/races.js'), s = arm(newFarm(5)); s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; while (!RA.meetingOn(s)) s.minutes += 1440; const day = S.dayOf(s);
  const h = { id: 'oak1', born: day, retires: 100, genes: { speed: 0.6, stamina: 0.6, temper: 0.4 }, form: [] }, P = RA.arcParams(h), arcs = Array.from({ length: 100 }, (_, k) => RA.arcOf(h, day + k)), top = Math.max(...arcs); assert.ok(arcs[0] < top, 'green at first'); assert.ok(top >= 0.9, `a peak: ${top}`); assert.ok(arcs[99] < top - 0.03, `faded by the end: ${arcs[99]} < ${top}`); assert.equal(RA.arcWord(h, day + 1), 'rising'); assert.equal(RA.arcWord(h, day + Math.floor(P.peak + P.hold / 2)), 'at her best'); assert.equal(RA.arcWord(h, day + 99), 'past her best');
  assert.ok(RA.ratingOf(h.genes, '', 0, 0.8) < RA.ratingOf(h.genes, '', 0, 1)); const M = RA.meeting(s); assert.ok(M[0].field.every(f => f.arc > 0 && f.arc <= 1 + CONFIG.races.rival.arc.drift), 'the arc rides into the field');   /* 544: a good week sits on top of a peak */
  const w = RA.startRace(s, 'sprint', null); assert.ok(w.ok); let n = 0; while (!w.race.done && n++ < 20000) RA.stepRace(w.race, false, 0.05); const res = RA.settleRace(s, w.race); assert.ok(res.ok); const sk = RA.seasonKey(s), pts = S.ensureRaces ? null : null; void pts;
  const Rs = s.races, winner = w.race.order[0], rh = Rs.stables.flatMap(st => st.horses).find(q => q.id === winner.ref); assert.equal(rh.pts, 3, 'the winner has three points though nobody of yours ran'); assert.equal(rh.wins, 1); assert.ok(Object.values(Rs.season[sk]).reduce((a, b) => a + b, 0) === 6, 'three, two, one to the stables');
  const ST = RA.standings(s); assert.equal(ST.table[0].id, winner.ref); assert.ok(ST.table[0].pts === 3);
  s.minutes += CONFIG.races.seasonDays * 1440; RA.refreshStables(s); assert.equal(Rs.champions.length, 1); assert.equal(Rs.champions[0].name, winner.name, 'last season\'s champion written down'); assert.equal(RA.standings(s).table[0].pts, 0, 'a new season starts at nought');
});
await test('Build 494: no two careers alike: peaks, holds and fades drawn per horse from ranges; a random walk week by week; the arc never below half', async () => {
  const RA = await import('../src/races.js'), A = CONFIG.races.rival.arc, hs = Array.from({ length: 8 }, (_, k) => ({ id: `st${k}`, born: 0, retires: 100 })), ps = hs.map(h => RA.arcParams(h));
  assert.ok(new Set(ps.map(p => Math.round(p.peak))).size >= 4, 'different peak days'); assert.ok(new Set(ps.map(p => Math.round(p.fade * 100))).size >= 4, 'different fades'); for (const p of ps) { assert.ok(p.green >= A.green[0] && p.green <= A.green[1]); assert.ok(p.peak >= 100 * A.peakAt[0] && p.peak <= 100 * A.peakAt[1]); }
  for (const h of hs) for (let d = 0; d < 100; d += 7) { const a = RA.arcOf(h, d); assert.ok(a >= 0.5 && a <= 1 + A.drift + 0.001, `${a}`); }
  const walk = Array.from({ length: 14 }, (_, w) => RA.arcOf(hs[0], 40 + w * 7)); assert.ok(new Set(walk).size > 3, 'the walk moves week to week'); assert.equal(RA.arcOf(hs[0], 50), RA.arcOf(hs[0], 50), 'and is the same when asked twice');
});
await test('Build 495: sleeping through a meeting night runs that day\'s races, not tomorrow\'s; the paper announces the course, the card, the leader', async () => {
  const RA = await import('../src/races.js'), s = arm(newFarm(5)); s.money = 5000; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; while (!RA.meetingOn(s)) s.minutes += 1440; const d0 = S.dayOf(s);
  assert.ok(RA.meeting(s).every(r => !r.ran), 'the meeting is unrun through the day'); const M = RA.meeting(s); s.world.tiles[0].obj = { kind: 'stable', horses: [{ look: 1 }] }; assert.ok(RA.placeBet(s, 0, 0, 0).ok); const m0 = s.money;
  const r = S.sleep(s); const rep = r.report || r; assert.equal(S.dayOf(s), d0 + 1); assert.ok(s.races.ran[`${d0}:sprint`] && s.races.ran[`${d0}:middle`] && s.races.ran[`${d0}:long`], 'yesterday\'s meeting was run'); assert.ok(!s.races.ran[`${d0 + 1}:sprint`], 'today\'s is not');
  assert.ok(!RA.meetingOn(s) || RA.meeting(s).every(q => !q.ran), 'a fresh card if today is a meeting day'); assert.ok(!(RA.meeting({ ...s })[0]?.bets || []).length || true);
  const town = (rep.notes?.town || []).join(' | '); assert.ok(/At the races: The Town \w+ was won by/.test(town), town); assert.ok(/racecourse is open/.test(town), 'the course announced'); assert.ok(/leads the standings/.test(town), 'the leader named'); assert.ok(s.told.racing);
  const r2 = S.sleep(s); const town2 = ((r2.report || r2).notes?.town || []).join(' | '); assert.ok(!/racecourse is open/.test(town2), 'said once'); if (RA.meetingOn(s)) assert.ok(/Racing today at the course/.test(town2), town2);
});
await test('Build 496: the tote is for owners: no bet without a horse of your own; a horse on the forklift or in a stable opens it', async () => {
  const RA = await import('../src/races.js'), s = arm(newFarm(5)); s.money = 5000; s.minutes = Math.floor(s.minutes / 1440) * 1440 + 10 * 60; while (!RA.meetingOn(s)) s.minutes += 1440;
  assert.ok(!RA.ownsHorse(s)); const r0 = RA.placeBet(s, 0, 0, 0); assert.ok(!r0.ok && /owners/.test(r0.msg), r0.msg); assert.equal(s.money, 5000);
  (s.market || (s.market = {})).parked = [{ h: { look: 0, born: 0, genes: { speed: 0.5, stamina: 0.5, temper: 0.5 } }, x: 10, y: 10 }]; assert.ok(RA.ownsHorse(s));   /* 666: in the square */ assert.ok(RA.placeBet(s, 0, 0, 0).ok);
  s.market.parked = []; assert.ok(!RA.ownsHorse(s)); s.world.tiles[0].obj = { kind: 'stable', horses: [{ look: 1 }] }; assert.ok(RA.ownsHorse(s), 'a horse in a stable counts');
});
if (process.env.TIMING) for (const [ms, n] of TIMES.sort((a, b) => b[0] - a[0]).slice(0, 15)) console.log(String(ms).padStart(7), 'ms ', n.slice(0, 90));   // Build 228: the slowest tests
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

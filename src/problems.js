// The problem list (Build 260): everything on the farm that has stopped, and why, and what is about to go wrong. Read off
// the farm as it is, nothing stored. Waiting for its feed is a machine's normal life, so it isn't a problem; switched off
// by you isn't either, nor is full while the belt beside it is only slow (Build 314). k: 'stop' (it has stopped) or
// 'soon' (it will). Like ones nearby are one line with a count.
import { CONFIG } from './config.js';
import { itemName } from './items.js';
import { BUILDINGS, vanSpotOf } from './world.js';
import { pumpWet, machineTiles, machinePowered, linePowered, machineStatus, generatorTiles, generatorTier, generatorBurn, fuelOf, genFed, chargeOf, genBattery, pumpTiles, pumpTier, pipeFed, objTiles, chestTiles, heldCount, beltNet, stackedOf } from './sim.js';
import { FACTORY, factoryTiles } from './factory.js';
import { plantingPlan } from './planting.js';
import { keepOf, ageOf, isFrozen, isSpoiled, coldTiles, coldOn } from './cold.js';
import { dispatchCount } from './kitchen.js';
import { FAULTS, broken } from './faults.js';   // Build 782
import { coopTiles, coopFeed, happyHens } from './hens.js';
import { barnTiles, barnFeed, happyCows } from './cows.js';
import { stableTiles, stableFeed, happyHorses } from './horses.js';   // Build 477

const sum = list => (list || []).reduce((a, it) => a + it.qty, 0);
export function problems(state) {
  const net = beltNet(state), W = state.world.w, beltBeside = (x, y) => [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => net.dist.has((y + dy) * W + x + dx));
  const out = [], add = (k, icon, name, msg, x, y, key = name + msg) => { const have = out.find(p => p.key === key && Math.hypot(p.x - x, p.y - y) < 14); if (have) have.n++; else out.push({ k, icon, name, msg, x, y, n: 1, key }); };
  if (state.fault) { const F = state.fault, D = FAULTS[F.kind], o = stackedOf(state.world.tiles[F.y * W + F.x], F.kind); add('stop', F.kind === 'picker' || F.kind === 'planter' ? o : state.world.tiles[F.y * W + F.x].obj || { kind: F.kind === 'inlet' ? 'pipe' : F.kind }, D.name, `${D.says}: click it to mend it`, F.x, F.y); }   // Build 782: what broke, before all it stops
  // power and fuel first: they explain most of the rest
  for (const { x, y, t } of generatorTiles(state)) { const o = t.obj; if (o.off || broken(state, x, y, 'generator')) continue; const nm = generatorTier(o).name; if (!genFed(state, x, y, o)) add('stop', o, nm, 'out of fuel', x, y); else if (fuelOf(o) && !chargeOf(genBattery(state, x, y)) && fuelOf(o) <= generatorBurn(state, x, y)) add('soon', o, nm, `fuel for tonight only (${Math.round(fuelOf(o) * 4) / 4} left)`, x, y, nm + 'low'); }
  for (const { x, y, t } of pumpTiles(state)) { const o = t.obj; if (pumpTier(o).fuelPerDay && pumpWet(state, x, y) && !fuelOf(o) && !o.onBat) add('stop', o, pumpTier(o).name, 'out of fuel', x, y); }   // Build 392: not while its battery runs it
  for (const { x, y, t } of machineTiles(state)) {
    const o = t.obj, nm = itemName(o, state.species); if (o.off || FACTORY.includes(o.kind) || (o.kind === 'stove' || o.kind === 'oven') && !o.heat) continue;
    if (!machinePowered(state, x, y)) { if (['fridge', 'freezer'].includes(o.kind) ? o.slots.some(Boolean) : true) add('stop', o, nm, linePowered(state, x, y) ? 'no power: the generators run all they can' : 'no power: nothing feeds its line', x, y); continue; }
    // Build 314: full behind a busy belt or a full truck is how a line runs, so full is only a problem with no belt to take it
    if ((o.kind === 'picker' || o.kind === 'dryer') && machineStatus(state, x, y) === 'stop' && !beltBeside(x, y)) add('stop', o, nm, 'full: no belt beside it takes its crops', x, y);
    else if (o.kind === 'mill' && sum(o.out) >= CONFIG.kitchen.mill.out) add('stop', o, nm, 'full of flour', x, y);
    else if (o.kind === 'sugarworks' && (o.made || 0) >= CONFIG.kitchen.sugarworks.out) add('stop', o, nm, 'full of sugar', x, y);
  }
  for (const { x, y, t } of factoryTiles(state)) { const o = t.obj; if (!o.off && o.need?.k === 'stop') add('stop', o, itemName(o, state.species), o.need.msg[0].toLowerCase() + o.need.msg.slice(1), x, y); }
  for (const p of plantingPlan(state)) { if (p.off || !p.on || p.paused || !p.crop || p.box || p.store || p.o.seeds?.length) continue; const free = []; for (let dy = -p.r; dy <= p.r; dy++) for (let dx = -p.r; dx <= p.r; dx++) { const b = state.world.tiles[(p.y + dy) * state.world.w + p.x + dx]; if (b?.tilled && !b.crop && !b.obj) free.push(b); } if (free.length) add('stop', { kind: 'planter', level: p.o.level }, 'Planter', `no ${state.species[p.crop]?.name || ''} seeds in the chests on its line`, p.x, p.y); }
  for (const { x, y, t } of barnTiles(state)) { const o = t.obj, n = o.herd.filter(b => !b.calf).length; if (!n) continue;   // Build 360: cows short of grain or grass give no milk
    const eat = o.herd.reduce((a, b) => a + (b.calf ? 1 : CONFIG.cows.eats), 0); if (barnFeed(state, x, y, o) < eat) add('stop', o, 'Barn', `not enough grain for tonight (${barnFeed(state, x, y, o)} of ${eat}): some go without milk`, x, y); else { const ok = happyCows(state, x, y, o); if (ok < n) add('stop', o, 'Barn', `grass for ${ok} of ${n}: clear the ground around it`, x, y); } }
  for (const { x, y, t } of stableTiles(state)) { const o = t.obj, n = o.horses.length; if (!n) continue;   // Build 477: horses short of grain show little of themselves; short of grass, no foals
    const eat = o.horses.reduce((a, h) => a + (h.foal ? 1 : CONFIG.horses.eats), 0); if (stableFeed(state, x, y, o) < eat) add('stop', o, 'Stable', `not enough grain for tonight (${stableFeed(state, x, y, o)} of ${eat}): a hungry horse shows little of herself`, x, y); else { const ok = happyHorses(state, x, y, o); if (ok < n) add('soon', o, 'Stable', `grass for ${ok} of ${n}: clear the ground around it`, x, y); } }
  for (const { x, y, t } of coopTiles(state)) { const o = t.obj, n = o.hens.length; if (!n) continue;   // Build 316: hens with no grain, or no room to roam, lay nothing
    if (!coopFeed(state, x, y, o)) add('stop', o, 'Coop', `no grain in its dish or a feeder near it: no eggs tonight`, x, y); else { const ok = happyHens(state, x, y, o); if (ok < n) add('stop', o, 'Coop', `room to roam for ${ok} of ${n} hens: clear the grass around it`, x, y); } }
  for (const kind of ['stove', 'oven']) for (const { x, y, t } of objTiles(state, kind)) if (t.obj.burnt) add('stop', t.obj, itemName(t.obj, state.species), 'burnt: scrape it out', x, y);
  { const st = state.van ? { ...vanSpotOf(state.van.level), t: { obj: { kind: 'van' } } } : null; if (st && (state.van.bed?.length || 0) >= CONFIG.kitchen.van.tiers[Math.min(2, state.van.level || 0)].slots && objTiles(state, 'dcrate').some(({ t }) => (t.obj.items || []).some(it => it.kind === 'dish') && (t.obj.items || []).reduce((a, it) => a + it.qty, 0) >= CONFIG.truck.crates[Math.min(2, state.crateSize || 0)].holds)) add('stop', st.t.obj, 'The van', 'full: full crates of food wait for tomorrow', st.x, st.y); }   // Build 275: the van, not a dispatch crate (Build 277: where it parks)
  // food about to go mouldy, wherever it is kept (a freezer's is safe while it has power)
  const spoil = (items, x, y, where, scale = 1) => { let n = 0, it0 = null; for (const it of items) { const P = it && keepOf(it); if (!P || isFrozen(it, state.minutes) || isSpoiled(it, state.minutes)) continue; if ((P.spoil - ageOf(it, state.minutes)) / (scale === 'fridge' ? Math.max(0.1, P.fridge) : 1) <= 1) { n += it.qty; it0 = it0 || it; } } if (n) add('soon', it0, `${n} ${itemName(it0, state.species)}${n > it0.qty ? ' and more' : ''}`, `going mouldy within a day, ${where}`, x, y, 'spoil' + where + x + y); };
  spoil(state.inventory.slots, state.player.x, state.player.y, 'in your pockets'); spoil(state.chest.slots, BUILDINGS.chest.x, BUILDINGS.chest.y, 'in the porch chest'); for (const { x, y, t } of chestTiles(state)) spoil(t.obj.slots, x, y, 'in a chest'); for (const { x, y, t } of coldTiles(state)) if (!(t.obj.kind === 'freezer' && coldOn(state, x, y))) spoil(t.obj.slots, x, y, `in the ${t.obj.kind}`, t.obj.kind === 'fridge' && coldOn(state, x, y) ? 'fridge' : 1); for (const { x, y, t } of objTiles(state, 'dispatch')) spoil(t.obj.items || [], x, y, 'in the dispatch crate');
  // crops dying of thirst or damp
  const w = state.world; let sick = null, ns = 0; for (let k = 0; k < w.tiles.length; k++) { const c = w.tiles[k].crop; if (c && !c.dead && c.growth < 100 && c.health < 40) { ns++; sick = sick ?? k; } } if (ns) add('soon', { kind: 'withered' }, `${ns} ${ns === 1 ? 'plant' : 'plants'}`, 'close to dying', sick % w.w, Math.floor(sick / w.w));
  return out.sort((a, b) => (a.k === 'stop' ? 0 : 1) - (b.k === 'stop' ? 0 : 1));
}

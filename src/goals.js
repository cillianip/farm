// Build 323: the notebook's goals, after the basics. Chapters of three, in order; each goal is read off the farm (n of
// `of`) and ticked for good once reached, so a goal never comes undone. A chapter done pays its reward and opens the next.
// They point the way up: a bigger farm, new crops, water and power working for you, the truck, a real farm. Build 429: a
// guide to growing the farm, so the rewards are a small nudge each, never a pay day (Cillian)
import { addItem } from './items.js';
import { ledger, objTiles, machineTiles, generatorTiles } from './sim.js';
import { kitchenOpen } from './kitchen.js';
import { CONFIG } from './config.js';

const count = (state, f) => state.world.tiles.reduce((n, t) => n + (f(t) ? 1 : 0), 0);
const bestNight = state => { const L = ledger(state); return Math.max(0, ...[L.yesterday, ...(L.history || [])].filter(Boolean).map(D => D.sale || 0)); };
const bredHarvested = state => Object.entries(state.stats.crops || {}).some(([id, c]) => state.species[id]?.parents?.length && (c.harvested || 0) > 0) ? 1 : 0;
// each goal: key, title, hint, and how far along (have, of)
export const GOAL_CHAPTERS = [
  { title: 'Getting going', reward: { money: 25 }, goals: [
    { key: 'harvest20', title: 'Harvest 20 crops', hint: 'Keep the beds watered and pick what ripens.', of: 20, have: s => s.stats.harvests || 0 },
    { key: 'tend5', title: 'Tend 5 plants', hint: 'A weed by a plant you sowed by hand: click it to see to it. It grows on, and may ripen with a star.', of: 5, have: s => s.stats.tended || 0 },
    { key: 'earn100', title: 'Earn $100', hint: 'The cart buys what is in the crate overnight; your stall at the market pays more.', of: 100, have: s => Math.floor(s.lifetime || 0), money: true } ] },
  { title: 'A bigger farm', reward: { money: 50 }, goals: [
    { key: 'beds20', title: 'Have 20 beds', hint: 'Hoe more of your land. More beds, more to sell.', of: 20, have: s => count(s, t => t.tilled) },
    { key: 'tray2', title: 'Dry two crops at once', hint: 'A Drying tray from the catalogue: the seed rack takes two.', of: 2, have: s => s.seedRack?.trays?.length || 1 },
    { key: 'plot', title: 'Claim a plot of land', hint: 'A Land deed from the catalogue, then click the plot you want.', of: 1, have: s => Math.max(0, s.world.chunks.length - CONFIG.world.startChunks) } ] },
  { title: 'New crops', reward: { money: 75 }, goals: [
    { key: 'breed', title: 'Breed a cross', hint: 'Two crops on the breeding bench (E by it): a child by morning, seeds to plant.', of: 1, have: s => s.stats.breeds || 0 },
    { key: 'grownBred', title: 'Harvest a crop you bred', hint: 'Plant the bench\'s seeds and grow them on.', of: 1, have: bredHarvested },
    { key: 'stall', title: 'Sell at your stall', hint: 'Take crops to the market, open your stall and haggle with the shoppers.', of: 1, have: s => (s.stats.income?.stall || 0) > 0 ? 1 : 0 } ] },
  { title: 'Water that works for you', reward: { money: 100 }, goals: [
    { key: 'pipe10', title: 'Lay 10 pipe', hint: 'From beside the well. Pipe can run under beds.', of: 10, have: s => count(s, t => t.pipe) },
    { key: 'sprink3', title: 'Set 3 sprinklers', hint: 'On fed pipe: each waters the beds around it every morning.', of: 3, have: s => objTiles(s, 'sprinkler').length + count(s, t => t.stack?.some(o => o.kind === 'sprinkler')) },
    { key: 'compost', title: 'Make compost', hint: 'Withered plants and spare crops in the compost bin; a bag by morning, for faster, bigger or starrier crops.', of: 1, have: s => (s.stats.composted || 0) > 0 || s.compost?.ready ? 1 : 0 } ] },
  { title: 'Power and belts', reward: { money: 150, item: { kind: 'fuel', qty: 10 } }, goals: [
    { key: 'gen', title: 'Run a generator', hint: 'A Generator and power line from the catalogue; fuel in the generator.', of: 1, have: s => generatorTiles(s).some(g => (g.t.obj.fuel || 0) > 0) ? 1 : 0 },
    { key: 'picker', title: 'Set a picker', hint: 'On powered line by your beds: it picks what ripens.', of: 1, have: s => machineTiles(s, 'picker').length },
    { key: 'belt10', title: 'Lay 10 belt', hint: 'From beside the pickers to a hopper by the crate: the crops ride to it.', of: 10, have: s => count(s, t => t.belt) } ] },
  { title: 'The truck', reward: { money: 300 }, goals: [
    { key: 'truck', title: 'Get the truck', hint: 'Extend the porch crate fully, then the truck is in the catalogue.', of: 1, have: s => s.truck ? 1 : 0 },
    { key: 'night1k', title: 'Sell $1,000 in a day', hint: 'More beds, better crops, more crates on the truck.', of: 1000, have: s => Math.floor(bestNight(s)), money: true },
    { key: 'stall100', title: 'Sell 100 at your stall', hint: 'The road sign goes to market. Put crops on your counter, set a price and open.', of: 100, have: s => s.market?.lifetime?.sold || 0 } ] },
  { title: 'A real farm', reward: { money: 600 }, goals: [
    { key: 'earn10k', title: 'Earn $30,000', hint: 'All told, from every sale. The kitchen opens there.', of: 30000, have: s => Math.floor(s.lifetime || 0), money: true },
    { key: 'plots10', title: 'Own 10 plots', hint: 'Land deeds: each one dearer than the last.', of: 10, have: s => s.world.chunks.length },
    { key: 'kitchen', title: 'Open the kitchen', hint: 'In the catalogue once the farm has sold enough: cooking pays far more than the crops it uses.', of: 1, have: s => kitchenOpen(s) ? 1 : 0 } ] },
  // Build 386: the last of the middle game: a farm that fills every truck and the van has outgrown the town. Done, the
  // railway opens to it the next morning (the freight bay in the catalogue). Build 399: two trucks, not three, and what it
  // opens is the online shop (the warehouse in the catalogue); the railway comes after, as the shop's upgrade
  { title: 'Outgrow the town', reward: { money: 2000, shop: true }, goals: [
    { key: 'trucksFull', title: 'Send the trucks out full', hint: 'Two large trucks, every slot a full big crate: 1,152 crops gone in one night.', of: 1152, have: s => s.stats.bestTruckNight || 0 },
    { key: 'vanFull', title: 'Send the van out full', hint: 'The large van, all 12 of its slots loaded with food, in one night.', of: 12, have: s => s.stats.bestVanNight || 0 } ] },
  // Build 428: the online shop's chapters: open it, get noticed, let the warehouse run itself, then the railway's far buyers
  { title: 'Open for business', reward: { money: 5000 }, goals: [
    { key: 'warehouse', title: 'Build the warehouse', hint: 'In the catalogue under Online. Crates on its racks are listed for sale.', of: 1, have: s => s.world.warehouse ? 1 : 0 },
    { key: 'page', title: 'Put your page live', hint: 'At the shop\'s desk, Website: buy the first stage, design your banner, publish it.', of: 1, have: s => (s.shop?.web?.stage || 0) >= 1 ? 1 : 0 },
    { key: 'online2400', title: 'Sell 2,400 crops online', hint: 'Fifty big crates. On time, buyers leave five stars.', of: 2400, have: s => s.shop?.crops || 0 } ] },
  { title: 'Getting noticed', reward: { money: 8000 }, goals: [
    { key: 'photo', title: 'Photograph a crop', hint: 'Website stage 2: a crop with a good photo sells sooner.', of: 1, have: s => Object.keys(s.shop?.web?.page?.photos || {}).length ? 1 : 0 },
    { key: 'adBuyer', title: 'Win 10 buyers with adverts', hint: 'At the desk, Adverts: a campaign for a crop you have listed.', of: 10, have: s => s.stats.adOrders || 0 },
    { key: 'regulars10', title: 'Have 10 regulars', hint: 'Some buyers your adverts bring stay on, if their crates come on time.', of: 10, have: s => s.shop?.regulars || 0 } ] },
  { title: 'A warehouse that runs itself', reward: { money: 12000 }, goals: [
    { key: 'crane', title: 'Put in the crane', hint: 'In the catalogue under Online: it brings bought crates down for you.', of: 1, have: s => s.warehouseKit?.crane ? 1 : 0 },
    { key: 'rollers', title: 'Put in the rollers', hint: 'Through both doors: crates in at the IN dock, near orders out to the truck.', of: 1, have: s => s.warehouseKit?.rollers ? 1 : 0 },
    { key: 'rolled50', title: 'Roll 50 crates in', hint: 'Set full crates on the IN dock, or a hopper beside it fills them.', of: 50, have: s => s.stats.rolledIn || 0 } ] },
  { title: 'Far buyers', reward: { money: 20000 }, goals: [
    { key: 'railway', title: 'Open the railway', hint: 'Sell 8,640 crops online, then buy it: it is built in three days.', of: 1, have: s => s.freightOpen ? 1 : 0 },
    { key: 'far100', title: 'Send 100 crates to far buyers', hint: 'Each far order names its train: on board by 4pm on its day.', of: 100, have: s => s.stats.farSent || 0 },
    { key: 'liner', title: 'Fill a freight liner', hint: 'The biggest train: 64 crates for far buyers on one departure.', of: 64, have: s => s.stats.bestTrain || 0 } ] },
];
export const ensureGoals = state => state.goals || (state.goals = { chapter: 0, done: [] });
// where you are: the chapter (null when all are done) and each of its goals with how far along it is
export function goalsView(state) {
  const G = ensureGoals(state), C = GOAL_CHAPTERS[G.chapter]; if (!C) return { chapter: null, n: GOAL_CHAPTERS.length };
  return { chapter: C, index: G.chapter, n: GOAL_CHAPTERS.length, goals: C.goals.map(g => { const done = G.done.includes(g.key), have = done ? g.of : Math.min(g.of, g.have(state)); return { ...g, have, done: done || have >= g.of }; }) };
}
// tick off what is reached; a chapter all ticked pays and the next opens. Returns the chapter just finished, or null.
export function goalsCheck(state, quiet = false) {
  const G = ensureGoals(state), C = GOAL_CHAPTERS[G.chapter]; if (!C) return null;
  for (const g of C.goals) if (!G.done.includes(g.key) && g.have(state) >= g.of) G.done.push(g.key);
  if (!C.goals.every(g => G.done.includes(g.key))) return null;
  G.chapter++; if (quiet) return C;
  const R = C.reward; if (R.money) state.money = Math.round((state.money + R.money) * 100) / 100;
  if (R.item) { const left = addItem(state.inventory, { ...R.item }); if (left) addItem(state.chest, { ...R.item, qty: left }); }
  if (R.freight) state.freightSoon = true;   // Build 386: the railway opens in the morning
  if (R.shop) state.shopSoon = true;   // Build 399: the online shop, in the morning
  return C;
}
// a farm from before the goals: the chapters it has already done are passed by, without their rewards
export function catchUpGoals(state) { if (state.goals) return; ensureGoals(state); for (let k = 0; k < GOAL_CHAPTERS.length; k++) if (!goalsCheck(state, true)) break; }

// The hens (Build 316, the first slice of livestock). A coop stands on open grass and houses up to `perCoop` hens and a
// nest box. Build 327: the grain is in a feeder of its own, a trough on the grass within `feedReach` of the coop. Each
// night every hen eats one grain from the nearest feeder with some and, if she has room to roam, lays one egg named for
// what she ate (corn-fed, wheat-fed): an egg sells for `eggMult` times that grain, stars and all. Room to roam is the open
// grass within `radius` of the coop (no beds, no machines), `room` tiles a hen; coops close together share it, the first
// one claiming a tile. A hen without room eats and lays nothing. Grain comes to a feeder by hand or by belt, and eggs go
// out onto a belt beside the coop that leads away. By day each hen walks her own way round, the same on every screen, and
// can be picked up and carried to another coop. Hens never die. Build 329: a coop has a grain dish of its own, filled by hand
// (`dishHolds`) and eaten from first: the feeder is the automated way, a bigger trough a belt can fill. Build 332: roosters
// and chicks. A coop with a grown rooster lays fertile eggs; with hatching on, one hen at a time sits on an egg instead of
// laying, and a chick (a hen or a rooster, even odds) comes out `hatchNights` later if there is room, grown `growNights`
// after. A hen past `layDays` lays half as often. Every bird remembers the grain it ate last, for the butcher.
// A bird is { look, sex?: 'rooster', chick?, born (day), fed?: { species, q } }.
import { CONFIG } from './config.js';
import { tileAt, isCleared, inVanYard, inBayGround } from './world.js';
import { addItem, removeFromSlot } from './items.js';
import { objTiles, inReach } from './sim.js';
import { hashString } from './rng.js';
import { salePrice } from './economy.js';   // Build 621

const H = () => CONFIG.hens;
const fail = msg => ({ ok: false, msg });
const sum = list => (list || []).reduce((a, it) => a + it.qty, 0);
const addPile = (list, it, n) => { const have = list.find(p => p.species === it.species && (p.q || 0) === (it.q || 0)); if (have) have.qty += n; else list.push({ species: it.species, q: it.q || 0, qty: n }); };
export const coopTiles = state => objTiles(state, 'coop');
export const newCoop = () => ({ kind: 'coop', hens: [], eggs: [] });
export const feederTiles = state => objTiles(state, 'feeder');
export const newFeeder = (level = 0) => ({ kind: 'feeder', feed: [], level });
export const feederHolds = o => (o?.level || 0) >= 1 ? H().feeder2Holds : H().feedHolds;   // Build 489: Feeder II holds more
export const feedIn = o => sum(o?.feed);
export const dishIn = o => sum(o?.feed);   // a coop's own dish: the same list, kept on the coop
export const eggsIn = o => sum(o?.eggs);
export const henFood = (state, it) => it?.kind === 'crop' && !it.product && state.species[it.species]?.genome.family === 'grain';
export const henLook = (x, y, n) => hashString(`hen${x},${y},${n}`) % 3;   // a bird bought: one of the three common colours
// Build 337: two genes. Feathers: a chick's are her mother's or her father's, now and then (till Build 442) one of the rare three. Laying:
// how many of her nights a hen lays, the mean of her parents' give or take a little, so a good layer and a rooster from
// one breed better layers. A bird remembers its parents' feathers and sexes.
export const FEATHERS = ['White', 'Brown', 'Black', 'Buff', 'Blue', 'Red'];
export const GIFTS = { gold: 'Golden', brood: 'Silkie' };   // Build 442: the two rare hens, never passed on: a golden hen lays `gift.gold` eggs a night, a silkie sits on up to `gift.clutch` at once
// Build 502: the chance a hen chick is one, by the tier of the egg she hatched from (the grain its hen ate): a plain egg
// `gift.chance[0]`, a legendary one `gift.chance[4]`. Cillian: the egg's tier should count for something in the chick
export const TIERS = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
// Build 505: what the nest window shows: the looks (egg tiers, 0 plain to 4 legendary) of up to three eggs, shared out by
// the piles' sizes, biggest first, as a string of digits ('' with no eggs; '333' a nest of golden eggs; '003' mostly plain)
export function nestLooks(o, species) {
  const piles = (o?.eggs || []).filter(p => p.qty > 0).map(p => ({ look: Math.max(0, TIERS.indexOf(species?.[p.species]?.tier)), qty: p.qty })).sort((a, b) => b.qty - a.qty), n = piles.reduce((a, p) => a + p.qty, 0); if (!n) return '';
  const out = []; for (const p of piles) { const k = Math.max(1, Math.round(p.qty / n * 3)); for (let i = 0; i < k && out.length < 3; i++) out.push(p.look); }
  while (out.length < 3) out.push(piles[0].look); return out.sort().join('');
}
export const giftChance = (state, species) => { const c = H().gift.chance, a = Array.isArray(c) ? c : [c]; return a[Math.min(a.length - 1, Math.max(0, TIERS.indexOf(state.species?.[species]?.tier)))]; };
export const featherName = b => b.gift ? GIFTS[b.gift] : b.speck && b.tint ? `Speckled ${FEATHERS[(b.look || 0) % FEATHERS.length].toLowerCase()} and ${FEATHERS[b.tint[0] % FEATHERS.length].toLowerCase()}` : FEATHERS[(b.look || 0) % FEATHERS.length];   // Build 441: a speckled one named for both
export const layOf = b => b.lay ?? H().lay.old;
const boughtLay = (x, y, n) => { const [a, z] = H().lay.bought; return Math.round((a + (z - a) * (hashString(`lay${x},${y},${n}`) % 1000) / 1000) * 100) / 100; };
export function inherit(mum, dad, key) {
  const h = k => hashString(`${key}:${k}`) % 10000 / 10000, L = H().lay;
  const side = h('side') < 0.5, look = side ? mum.look || 0 : dad.look || 0, other = side ? dad.look || 0 : mum.look || 0;   // Build 442: no more rare colours from the eggs (a bird that has one passes it on); the rare ones now are the golden hen and the silkie
  const lay = Math.round(Math.min(1, Math.max(L.min, (layOf(mum) + layOf(dad)) / 2 + (h('lay') * 2 - 1) * L.jitter)) * 100) / 100;
  const t = Math.floor(h('tint') * 5) / 10, mix = other === look ? {} : h('speck') < H().speckled ? { tint: [other, 0.2], speck: true } : t ? { tint: [other, t] } : {};   // Build 441: mostly one parent's colour, a little of the other's; now and then speckled with both
  return { look, ...mix, lay, mum: { look: mum.look || 0 }, dad: { look: dad.look || 0 } };
}
export const henDay = state => Math.floor((state.minutes || 0) / 1440);
export const isRooster = b => b?.sex === 'rooster';
export const hasRooster = o => o.hens.some(b => isRooster(b) && !b.chick);
export const birdAge = (state, b) => b.born == null ? 0 : henDay(state) - b.born;
export const pastBest = (state, b) => !isRooster(b) && !b.chick && birdAge(state, b) >= H().layDays;
// Build 353: what a bird ate, for the butcher: every meal counts, not just the last. `diet` counts meals by grain (the one
// it ate most of names it), `worth` adds up what they were worth (stars and all) over `dn` meals. A bird from before
// starts as if every meal it had was its last.
export const mealWorth = (state, species, q = 0) => (state.species[species]?.value || 0) * (1 + (q || 0) * CONFIG.fertiliser.qualityStarValue);
export function eatMeal(state, b, g) {
  if (!b.dn && b.fed) { const n = Math.max(1, b.meals || 1); b.dn = n; b.worth = mealWorth(state, b.fed.species, b.fed.q) * n; b.diet = { [b.fed.species]: n }; }
  b.dn = (b.dn || 0) + 1; b.worth = Math.round(((b.worth || 0) + mealWorth(state, g.species, g.q)) * 1000) / 1000; (b.diet || (b.diet = {}))[g.species] = (b.diet[g.species] || 0) + 1;
}
// Build 445: the meals that count toward its band and weight: a bird from before Build 444 past plump had those set aside (`past`), so it climbs from plump on the meals it eats from then
export const mealsCounted = b => Math.max(0, (b.meals || 0) - (b.past || 0));
export const birdBand = b => { const B = CONFIG.butcher.bands, L = B.length - 1, m = mealsCounted(b); let k = 0; B.forEach((x, i) => { if (m >= x.meals) k = i; }); return k < L ? k : L + Math.floor((m - B[L].meals) / CONFIG.butcher.more.meals); };   // Build 333: small, grown, plump, by the meals eaten here (Build 444: and on past plump)
export { meatBand } from './economy.js';
export const parentsLine = b => b.mum && b.dad ? `child of the ${FEATHERS[b.mum.look % FEATHERS.length].toLowerCase()} hen and the ${FEATHERS[b.dad.look % FEATHERS.length].toLowerCase()} rooster` : '';   // Build 337
// Build 372: what a bird weighs, by how well it has eaten here: a chick, then filling out to plump
export const birdKg = b => Math.round((b.chick ? 0.3 + 0.1 * (b.gn || 0) : 0.8 + 0.15 * Math.min(12, b.meals || 0) + 0.05 * Math.max(0, mealsCounted(b) - 12)) * 10) / 10;   // Build 444: and heavier past plump
export const birdWord = (state, b) => b.chick ? 'Chick' : isRooster(b) ? 'Rooster' : pastBest(state, b) ? 'Old hen' : 'Hen';
// Room to roam: open grass near each coop, each tile to the first coop that reaches it. Cached for ten game minutes.
// Build 336: or a pen. Fences (and their gates) closing off a patch of ground make a pen: every coop inside it shares all
// its grass, and the birds of all of them roam it together, so a rooster in the pen fertilises every hen in it. A coop
// in the open keeps to its own patch, and only its own rooster counts: keep roosters apart from hens with a fence, or
// in a coop of their own. Only fence closes a pen (the woods, a building or the edge leave it open); ground bigger than
// `penMax` tiles isn't a pen.
const ROAM = new WeakMap();
export const isFence = o => o?.kind === 'fence' || o?.kind === 'fgate';
// Build 468: a feeder's tile is still grass to roam: they eat at it, it takes no room from them
export const roamable = (state, x, y) => { const t = tileAt(state.world, x, y); return !!t && t.t === 'grass' && isCleared(state.world, x, y) && !t.tilled && (!t.obj || t.obj.kind === 'feeder') && !t.belt && !t.track && !t.crop && !t.kfloor && !inVanYard(x, y) && !inBayGround(x, y); };   // grass: not the gravel of the bay or the van's yard
function penFrom(state, x0, y0) {   // the ground a coop stands in, up to the fences: a pen only if fences close it off all round, and in time
  const w = state.world, seen = new Set([y0 * w.w + x0]), todo = [[x0, y0]], max = H().penMax;
  while (todo.length) { const [x, y] = todo.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = ny * w.w + nx, t = tileAt(w, nx, ny); if (seen.has(k) || (t && (isFence(t.obj) || t.belt))) continue;   // Build 412: a belt closes a pen too (birds don't cross belts), so one can run in through a gap in the fence
      if (!t || t.t !== 'grass' || !isCleared(w, nx, ny)) return null; seen.add(k); if (seen.size > max) return null; todo.push([nx, ny]); } }
  return seen;
}
// Build 469: the open ground of coops (or barns) joined wherever their reach overlaps: [{ members, tiles }], in the order set down
export function shareGround(list) {
  const up = list.map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, owner = new Map();
  list.forEach(({ reach }, i) => { for (const k of reach) { if (owner.has(k)) { const a = find(owner.get(k)), b = find(i); if (a !== b) up[Math.max(a, b)] = Math.min(a, b); } else owner.set(k, i); } });
  const groups = new Map(); list.forEach(({ q, reach }, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, { members: [], tiles: [], seen: new Set() }); const g = groups.get(r); g.members.push(q); for (const k of reach) if (!g.seen.has(k)) { g.seen.add(k); g.tiles.push(k); } });
  return [...groups.values()].map(({ members, tiles }) => ({ members, tiles }));
}
// Build 475: the ground is walked out from the door, tile to tile over open grass, never across a fence, a belt, a bed
// or a tree line: a square round the coop took in grass a bird could not get to (beyond a fence that closes no pen, past
// a row of beds), and with no way to it she walked straight through whatever lay between. `inside`: where she may go;
// `avoid`: ground already another flock's
export function reachFrom(state, starts, inside, avoid = null) {
  const w = state.world, seen = new Set(), out = [], q = [];
  const take = (x, y) => { const k = y * w.w + x; if (seen.has(k) || x < 0 || x >= w.w || y < 0 || y >= w.h || avoid?.has(k) || !inside(x, y) || !roamable(state, x, y)) return; seen.add(k); q.push(k); out.push(k); };
  for (const [x, y] of starts) take(x, y);
  for (let i = 0; i < q.length; i++) { const k = q[i], x = k % w.w, y = Math.floor(k / w.w); take(x + 1, y); take(x - 1, y); take(x, y + 1); take(x, y - 1); }
  return out;
}
export const doorsOf = (x, y, w = 1, h = 1) => { const out = []; for (let dy = -1; dy <= h; dy++) for (let dx = -1; dx <= w; dx++) if (dx < 0 || dy < 0 || dx >= w || dy >= h) out.push([x + dx, y + dy]); return out; };   // the tiles round a thing, corners too, where its animals step out
export function flocksOf(state) {
  const w = state.world, key = `${state.beltRev || 0}:${Math.floor((state.minutes || 0) / 10)}`, c = ROAM.get(state); if (c?.key === key && c.w === w) return c;
  const used = new Set(), map = new Map(), flock = new Map(), R = H().radius, coops = coopTiles(state);
  for (const { x, y } of coops) { const ck = y * w.w + x; if (flock.has(ck)) continue; const pen = penFrom(state, x, y); if (!pen) continue;
    const F = { pen: true, coops: coops.filter(q => pen.has(q.y * w.w + q.x)), tiles: reachFrom(state, doorsOf(x, y), (nx, ny) => pen.has(ny * w.w + nx)) };   // Build 475: the pen's grass she can walk to
    for (const q of F.coops) { flock.set(q.y * w.w + q.x, F); map.set(q.y * w.w + q.x, F.tiles); } for (const k of F.tiles) used.add(k); }
  // Build 469: coops in the open whose grass overlaps share it, as a pen without the fence (it went to the one set down first)
  const open = coops.filter(({ x, y }) => !flock.has(y * w.w + x)).map(q => ({ q, reach: reachFrom(state, doorsOf(q.x, q.y), (nx, ny) => Math.abs(nx - q.x) <= R && Math.abs(ny - q.y) <= R, used) }));   // Build 475: walked out from the door
  for (const F of shareGround(open)) { const G = { pen: false, coops: F.members, tiles: F.tiles }; for (const q of F.members) { flock.set(q.y * w.w + q.x, G); map.set(q.y * w.w + q.x, F.tiles); } }
  const out = { key, w, map, flock }; ROAM.set(state, out); return out;
}
export const roamOf = state => flocksOf(state).map;
export const flockAt = (state, x, y) => flocksOf(state).flock.get(y * state.world.w + x) || { pen: false, coops: [], tiles: [] };
export const roomAt = (state, x, y) => flockAt(state, x, y).tiles.length;
// how many of a coop's birds have room: in a pen the room is shared, the coops in their order
export function happyHens(state, x, y, o) {
  const F = flockAt(state, x, y), all = Math.floor(F.tiles.length / H().room); if (!F.pen && F.coops.length < 2) return Math.min(o.hens.length, all);
  let before = 0; for (const q of F.coops) { if (q.x === x && q.y === y) break; before += q.t.obj.hens.length; } return Math.max(0, Math.min(o.hens.length, all - before));
}
export const flockBirds = (state, x, y) => flockAt(state, x, y).coops.reduce((a, q) => a + q.t.obj.hens.length, 0);
// Build 448: the fox. A flock (a coop on open ground, or every coop in a pen) is guarded with a grown rooster for every
// `fox.perRooster` grown hens; short of that, some nights (`fox.chance`) a fox raids one of its nests and takes up to
// `fox.take` eggs. Never a bird. The coop keeps the marks (`o.fox`) for the day after
export function guardOf(state, x, y) { const F = flockAt(state, x, y), list = F.coops.length ? F.coops.map(q => q.t.obj) : [tileAt(state.world, x, y)?.obj].filter(Boolean), birds = list.flatMap(o => o.hens || []).filter(b => !b.chick), hens = birds.filter(b => !isRooster(b)).length, roosters = birds.length - hens, need = Math.ceil(hens / H().fox.perRooster); return { hens, roosters, need, safe: roosters >= need, pen: !!F.pen }; }
export const foxWords = g => `${g.hens} ${g.hens === 1 ? 'hen' : 'hens'} and ${g.roosters ? `${g.roosters} ${g.roosters === 1 ? 'rooster' : 'roosters'}` : 'no rooster'}${g.pen ? ' in the pen' : ''}: a rooster for every ${H().fox.perRooster} hens keeps the fox off`;
function foxNight(state, day) {
  const out = [], seen = new Set();
  for (const { x, y } of coopTiles(state)) { const F = flockAt(state, x, y), k = F.coops.length ? F.coops.map(q => `${q.x},${q.y}`).sort()[0] : `${x},${y}`; if (seen.has(k)) continue; seen.add(k);
    const g = guardOf(state, x, y); if (!g.hens || g.safe || hashString(`fox${k}:${day}`) % 1000 >= H().fox.chance * 1000) continue;
    const coops = F.coops.length ? F.coops : [{ x, y, t: tileAt(state.world, x, y) }], hit = [...coops].sort((a, b) => eggsIn(b.t.obj) - eggsIn(a.t.obj))[0], o = hit.t.obj;
    let n = Math.min(H().fox.take, eggsIn(o)), took = 0; while (n > 0 && o.eggs.length) { const e = o.eggs[0], k2 = Math.min(n, e.qty); e.qty -= k2; n -= k2; took += k2; if (!e.qty) o.eggs.shift(); }
    o.fox = { day, n: took }; out.push({ x: hit.x, y: hit.y, n: took, ...g }); }
  return out;
}
export const roosterWith = (state, x, y, o) => { const F = flockAt(state, x, y); return F.pen || F.coops.length > 1 ? F.coops.some(q => hasRooster(q.t.obj)) : hasRooster(o); };   // a grown rooster roams with these hens
// what a coop shows when you hover it
// the feeders a coop's hens eat from: within feedReach, the nearest first (and grain left in a coop's own trough, from before)
export function feedersFor(state, x, y) {
  const R = H().feedReach; return feederTiles(state).filter(f => Math.max(Math.abs(f.x - x), Math.abs(f.y - y)) <= R).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
}
const sources = (state, x, y, o) => [...(o.feed?.length ? [o.feed] : []), ...feedersFor(state, x, y).map(f => f.t.obj.feed)];
export const coopFeed = (state, x, y, o) => sources(state, x, y, o).reduce((a, l) => a + sum(l), 0);
export function coopView(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'coop') return null;
  const n = o.hens.length, room = roomAt(state, x, y), happy = happyHens(state, x, y, o), feed = coopFeed(state, x, y, o);
  return { hens: n, room, happy, need: (flockAt(state, x, y).coops.length > 1 ? flockBirds(state, x, y) : n) * H().room, shared: flockAt(state, x, y).coops.length > 1, feed, dish: dishIn(o), rooster: roosterWith(state, x, y, o), pen: flockAt(state, x, y).pen, penTiles: flockAt(state, x, y).tiles.length, penBirds: flockBirds(state, x, y), penCoops: flockAt(state, x, y).coops.length, sitting: o.sitting ? H().hatchNights - o.sitting.nights : 0, feeders: feedersFor(state, x, y).length, eggs: eggsIn(o), nights: n ? Math.floor(feed / n) : null };
}
// which coops a feeder feeds
export const coopsFed = (state, x, y) => coopTiles(state).filter(c => Math.max(Math.abs(c.x - x), Math.abs(c.y - y)) <= H().feedReach);
// Build 366: a feeder's card: the grain in it by name, the coops and barns that eat from it, and about how long it lasts
// if they ate from it alone (a coop's own dish and nearer feeders go first, so it is a rough guide)
export function feederLine(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj, f = feedIn(o), coops = coopsFed(state, x, y), barns = objTiles(state, 'barn').filter(c => Math.max(Math.abs(c.x - x), Math.abs(c.y - y)) <= CONFIG.cows.feedReach);
  const kinds = (o?.feed || []).map(p => `${p.qty} ${state.species[p.species]?.name || '?'}${p.q ? ' ' + '★'.repeat(p.q) : ''}`).join(', ');
  const eat = coops.reduce((a, c) => a + c.t.obj.hens.length, 0) + barns.reduce((a, b) => a + b.t.obj.herd.reduce((k, c) => k + (c.calf ? 1 : CONFIG.cows.eats), 0), 0), who = [coops.length ? `${coops.length === 1 ? 'a coop' : coops.length + ' coops'}` : '', barns.length ? `${barns.length === 1 ? 'a barn' : barns.length + ' barns'}` : ''].filter(Boolean).join(' and ');
  return `${f} / ${feederHolds(o)} grain${kinds ? `: ${kinds}` : ''}. ${who ? `Feeds ${who}${eat && f ? `: about ${Math.floor(f / eat)} ${Math.floor(f / eat) === 1 ? 'night' : 'nights'} on its own` : ''}.` : `Nothing to feed within ${H().feedReach}.`}${f ? '' : ' Empty: fill it with grain, or end a belt at it.'}`;
}
// by hand: grain into a feeder, a hen into the coop, the eggs into your pockets
export function feedFeeder(state, slotIndex, x, y, n = Infinity) {
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'feeder') return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  if (!henFood(state, it)) return fail('Hens eat grain: corn, wheat, barley and what is bred from them');
  const room = feederHolds(o) - feedIn(o); if (room <= 0) return fail('The feeder is full');
  const take = Math.min(n, it.qty, room); addPile(o.feed, it, take); removeFromSlot(state.inventory, slotIndex, take);
  return { ok: true, msg: coopsFed(state, x, y).length ? '' : `It feeds the hens of a coop within ${H().feedReach} of it`, float: `+${take} grain` };
}
export function feedCoop(state, slotIndex, x, y, n = Infinity) {   // Build 329: by hand, into the coop's own dish
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'coop') return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  if (!henFood(state, it)) return fail('Hens eat grain: corn, wheat, barley and what is bred from them');
  const room = H().dishHolds - dishIn(o); if (room <= 0) return fail(`The dish holds ${H().dishHolds}: a feeder holds more`);
  o.feed = o.feed || []; const take = Math.min(n, it.qty, room); addPile(o.feed, it, take); removeFromSlot(state.inventory, slotIndex, take);
  return { ok: true, msg: '', float: `+${take} grain` };
}
export function addHen(state, slotIndex, x, y) {
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'coop' || (it?.kind !== 'hen' && it?.kind !== 'rooster')) return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  if (o.hens.length >= H().perCoop) return fail(`A coop houses ${H().perCoop} birds`);
  removeFromSlot(state.inventory, slotIndex, 1); o.born = (o.born || 0) + 1;
  o.hens.push({ inAt: state.minutes, look: it.level != null ? it.level % 3 : henLook(x, y, o.born), ...(it.kind === 'rooster' ? { sex: 'rooster' } : {}), born: it.born ?? henDay(state) - H().boughtAge, meals: it.meals ?? CONFIG.butcher.bands[1].meals, lay: it.lay ?? boughtLay(x, y, o.born), ...(it.meals == null ? { dn: CONFIG.butcher.bands[1].meals, worth: CONFIG.butcher.bands[1].meals * H().boughtFeed, diet: {} } : {}),   /* Build 364: the meals she had before your farm count as plain feed, so one dear meal can't make her dear */   // Build 335: bought grown
    ...(it.fed ? { fed: it.fed } : {}) });   // Build 332: as she was, or bought grown
  const happy = happyHens(state, x, y, o);
  return { ok: true, msg: happy < o.hens.length ? `Not enough room to roam for ${o.hens.length} birds: clear the grass around the coop` : coopFeed(state, x, y, o) ? '' : 'Hens need grain: click the coop with some, or set a feeder by it', float: it.kind === 'rooster' ? 'The rooster moves in' : 'A hen moves in' };
}
// Build 470: one egg from the nest (k: which of its kinds), or that kind's whole lot with all
export function takeEgg(state, x, y, k, all = false) {
  const o = tileAt(state.world, x, y)?.obj, e = o?.kind === 'coop' && o.eggs[k]; if (!e) return fail('');
  const n = all ? e.qty : 1, left = addItem(state.inventory, { kind: 'egg', species: e.species, q: e.q || 0, qty: n }), got = n - left; if (!got) return fail('No room in your pockets');
  e.qty -= got; if (!e.qty) o.eggs.splice(k, 1); return { ok: true, msg: '', float: `+${got} ${got === 1 ? 'egg' : 'eggs'}` };
}
export function takeEggs(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'coop') return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  if (!eggsIn(o)) return fail(o.hens.length ? 'No eggs yet: hens lay in the night' : 'No birds yet: hens come from the catalogue');
  let got = 0; for (const e of o.eggs) { const left = addItem(state.inventory, { kind: 'egg', species: e.species, q: e.q || 0, qty: e.qty }); got += e.qty - left; e.qty = left; }   // Build 433: all of them: leaving one is your choice
  o.eggs = o.eggs.filter(e => e.qty > 0);
  return got ? { ok: true, msg: '', float: `+${got} ${got === 1 ? 'egg' : 'eggs'}` } : fail('No room in your pockets');
}
// off a belt: the grain a feeder has room for; anything else waits on the belt
export function feederTake(state, o, load) {
  let moved = 0; o.feed = o.feed || [];
  for (let i = 0; i < load.length; i++) { const it = load[i]; if (!henFood(state, { kind: 'crop', ...it })) continue; const room = feederHolds(o) - feedIn(o); if (room <= 0) break;
    const take = Math.min(room, it.qty); addPile(o.feed, it, take); it.qty -= take; moved += take; if (!it.qty) { load.splice(i, 1); i--; } }
  return moved;
}
// Build 327: where a hen is this moment, from the clock alone, so every screen sees her in the same place. Each leg of her
// day she walks from where she stood to a new spot on the coop's grass (across first, then up or down, side on as a hen
// walks), then stands and pecks. In the coop from evening to morning.
export const HEN_LEG = 12;   // game minutes a leg: walking the first `walk` of it
const HEN_WALK = 0.55;   // Build 642: slower, 0.4 before. Cillian: hens and cows ran (643: a touch quicker than 0.7)
export const hensOut = state => { const h = (state.minutes / 60) % 24; return h >= 6 && h < 20; };
// Build 466: the ground a bird may stand on (its roam, or its pen's grass), and the way she walks across it from one spot to
// the next: across then up or down as before when that stays on her ground, else up or down then across, else the way a
// search finds through it, tile by tile. A fence is never on her ground, so she never walks through one.
const GROUND = new WeakMap(), WAYS = new Map();
// Build 468: which of her tiles a leg goes to: the one this leg's number scores highest, so when a tile comes or goes only
// the birds headed for it choose again (it was the tile at hash mod count, and any change sent every bird somewhere new)
export function pickTile(tiles, h) { let best = -1, bk = tiles[0]; for (const k of tiles) { let v = Math.imul(k ^ h, 0x9e3779b1); v ^= v >>> 15; v = Math.imul(v, 0x85ebca77); v ^= v >>> 13; v >>>= 0; if (v > best) { best = v; bk = k; } } return bk; }
export const birdGround = tiles => { let g = GROUND.get(tiles); if (!g) GROUND.set(tiles, g = new Set(tiles)); return g; };
export function henWay(state, tiles, a, b) {
  if (!tiles?.length) return [a, b];
  const W = state.world.w, G = birdGround(tiles), on = (x, y) => G.has(Math.floor(y) * W + Math.floor(x));
  const clear = (x0, y0, x1, y1) => { const sx = Math.sign(x1 - x0), sy = Math.sign(y1 - y0); for (let x = Math.floor(x0); ; x += sx) { if (!on(x + 0.5, y0)) return false; if (x === Math.floor(x1) || !sx) break; } for (let y = Math.floor(y0); ; y += sy) { if (!on(x1, y + 0.5)) return false; if (y === Math.floor(y1) || !sy) break; } return true; };
  if (clear(a.x, a.y, b.x, b.y)) return [a, { x: b.x, y: a.y }, b];
  if (clear(b.x, b.y, a.x, a.y)) return [a, { x: a.x, y: b.y }, b];
  const key = `${Math.floor(a.x)},${Math.floor(a.y)}>${Math.floor(b.x)},${Math.floor(b.y)}`; let way = WAYS.get(tiles)?.get(key);
  if (!way) { const from = Math.floor(a.y) * W + Math.floor(a.x), to = Math.floor(b.y) * W + Math.floor(b.x), back = new Map([[from, -1]]), q = [from];
    for (let qi = 0; qi < q.length && !back.has(to); qi++) { const k = q[qi]; for (const nk of [k - W, k + 1, k + W, k - 1]) if (G.has(nk) && !back.has(nk) && Math.abs((nk % W) - (k % W)) <= 1) { back.set(nk, k); q.push(nk); } }
    way = []; if (back.has(to)) for (let k = back.get(to); k !== from && k !== -1; k = back.get(k)) way.unshift({ x: k % W + 0.5, y: Math.floor(k / W) + 0.65 });
    if (!WAYS.has(tiles)) { if (WAYS.size > 200) WAYS.clear(); WAYS.set(tiles, new Map()); } WAYS.get(tiles).set(key, way); }
  // tile to tile: across to each tile's middle, then up or down, so every leg stays on her ground
  const out = [a]; let cur = a; for (const m of [...way, b]) { if (Math.abs(m.x - cur.x) > 0.001 && Math.abs(m.y - cur.y) > 0.001) out.push(Math.floor(m.y) === Math.floor(cur.y) || !on(m.x, cur.y) ? { x: cur.x, y: m.y } : { x: m.x, y: cur.y }); out.push(m); cur = m; }
  return out;
}
export function henPos(state, cx, cy, i, tiles, minutes = state.minutes) {
  const w = state.world, t = minutes + (hashString(`${cx},${cy},${i}`) % 100) / 100 * HEN_LEG, L = Math.floor(t / HEN_LEG), f = t / HEN_LEG - L;
  const spot = l => { if (!tiles?.length) return { x: cx + 0.5, y: cy + 1.1 }; const h = hashString(`hen${cx},${cy},${i},${l}`), k = pickTile(tiles, h); return { x: k % w.w + 0.25 + ((h >>> 8) % 50) / 100, y: Math.floor(k / w.w) + 0.45 + ((h >>> 16) % 45) / 100 }; };   // Build 466: >>> (a big hash went negative and stood her a quarter tile over, on a fence)
  const a = spot(L - 1), b = spot(L), dx = b.x - a.x, dy = b.y - a.y, pts = henWay(state, tiles, a, b), d = pts.reduce((s2, q, j) => j ? s2 + Math.abs(q.x - pts[j - 1].x) + Math.abs(q.y - pts[j - 1].y) : 0, 0);
  let x = b.x, y = b.y, walking = false, prog = 0, face = dx > 0.05 ? 1 : dx < -0.05 ? -1 : (hashString(`f${cx},${cy},${i},${L}`) % 2 ? 1 : -1);
  if (f < HEN_WALK && d > 0.05) { prog = f / HEN_WALK * d; walking = true; let left = prog;   // Build 466: along her way, leg by leg (each straight across or up and down)
    for (let j = 1; j < pts.length; j++) { const p0 = pts[j - 1], p1 = pts[j], seg = Math.abs(p1.x - p0.x) + Math.abs(p1.y - p0.y); if (left <= seg || j === pts.length - 1) { const u = seg ? Math.min(1, left / seg) : 1; x = p0.x + (p1.x - p0.x) * u; y = p0.y + (p1.y - p0.y) * u; if (Math.abs(p1.x - p0.x) > 0.01) face = p1.x > p0.x ? 1 : -1; break; } left -= seg; } }
  const step = Math.floor(prog * 6) % 2, h2 = hashString(`p${cx},${cy},${i},${L}`), hr = (minutes / 60) % 24, still = Math.max(0, (f - HEN_WALK) / (1 - HEN_WALK));
  // Build 428: standing, she does one thing a leg: pecks (most often), scratches the ground, has a flap, preens, or at midday bathes in the dust
  const k = h2 % 10, act = walking ? 'walk' : k < 4 ? 'peck' : k < 6 ? 'scratch' : k === 6 ? 'flap' : k === 7 ? 'preen' : hr >= 11 && hr < 16 ? 'dust' : 'peck';
  const frame = walking ? step : act === 'peck' ? (h2 % 3 !== 0 && Math.floor(t * 0.6) % 3 === 0 ? 2 : 0) : act === 'scratch' ? (Math.floor(t * 0.8) % 2 ? 5 : 0) : act === 'flap' ? (still < 0.15 && Math.floor(t * 3) % 2 ? 3 : 0) : act === 'preen' ? (Math.floor(t * 0.3) % 4 ? 6 : 0) : act === 'dust' ? (still > 0.08 && still < 0.92 ? 4 : 0) : 0;
  return { x, y, face, walking, frame, bob: walking ? step : 0, act };
}
// Build 336: a bird picked up goes in the crate you carry in your arms, four at most, each bird as it is (age, meals, what
// it ate). Click a coop to let them in, the barrow to set the crate in it, or take them to the butcher at the market.
export const carriedBirds = state => state.carrying === 'birds' ? state.carriedBirds?.birds || [] : [];
function intoCrate(state, bird) {
  if (state.carrying && state.carrying !== 'birds') return fail('Your hands are full');
  if (state.barrow?.held) return fail('Let go of the barrow first: a crate of birds takes both arms');
  const n = carriedBirds(state).length; if (n >= H().crateHolds) return fail(`The crate is full: ${H().crateHolds} birds. Let them into a coop, or set the crate in the barrow`);
  if (state.carrying !== 'birds') { state.carrying = 'birds'; state.carriedBirds = { birds: [] }; }
  state.carriedBirds.birds.push(bird); return null;
}
export function pickHen(state, x, y, i, atCoop = false) {   // atCoop: from the coop's panel, by the coop (roosting or not)
  const o = tileAt(state.world, x, y)?.obj, hen = o?.kind === 'coop' && o.hens[i]; if (!hen) return fail('');
  if (atCoop) { if (!inReach(state, x, y)) return fail('Too far'); }
  else { if (!hensOut(state)) return fail('She is roosting in the coop'); const p = henPos(state, x, y, i, roamOf(state).get(y * state.world.w + x) || []); if (Math.hypot(p.x - state.player.x, p.y - state.player.y) > CONFIG.player.reach + 0.6) return fail('Too far'); }
  if (hen.chick) return fail('Too small: leave the chick with the hens');
  const e = intoCrate(state, { ...hen }); if (e) return e;
  o.hens.splice(i, 1); return { ok: true, msg: '', float: `Into the crate · ${carriedBirds(state).length} / ${H().crateHolds}` };
}
export const crateBird = (state, x, y, i) => pickHen(state, x, y, i, true);
export function setHatch(state, x, y, on) {   // Build 332's switch: hatching is natural now (Build 336), so this only tidies the old flag away
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'coop') return fail(''); delete o.hatch; return { ok: true, msg: '' };
}
// the birds of the crate in your arms, or of the crates in the barrow you push, into a coop while it has room
export function releaseBirds(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'coop') return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  const room = () => H().perCoop - o.hens.length; let n = 0;
  if (state.carrying === 'birds') { const B = state.carriedBirds.birds; while (B.length && room() > 0) { o.hens.push(Object.assign(B.shift(), { inAt: state.minutes })); n++; } if (!B.length) { state.carrying = null; delete state.carriedBirds; } }
  else if (state.barrow?.held) { const S = state.barrow.slots.slots; S.forEach((it, k) => { if (it?.kind !== 'bcrate') return; while (it.birds.length && room() > 0) { o.hens.push(Object.assign(it.birds.shift(), { inAt: state.minutes })); n++; } if (!it.birds.length) S[k] = null; }); }
  if (!n) return fail(room() <= 0 ? `A coop houses ${H().perCoop} birds` : 'No birds to let in');
  return { ok: true, msg: room() <= 0 && (carriedBirds(state).length || state.barrow?.slots.slots.some(i => i?.kind === 'bcrate')) ? 'The coop is full: the rest stay crated' : '', float: `${n === 1 ? 'A bird' : n + ' birds'} let in` };
}
// the crate in your arms into the barrow, a slot a crate
export function crateToBarrow(state) {
  const b = state.barrow; if (state.carrying !== 'birds' || !b) return fail('');
  if (Math.hypot(state.player.x - b.x - 0.5, state.player.y - b.y - 0.5) > CONFIG.player.reach + 0.6) return fail('Too far');
  const k = b.slots.slots.findIndex(i => !i); if (k < 0) return fail('The barrow is full');
  b.slots.slots[k] = { kind: 'bcrate', birds: state.carriedBirds.birds, qty: 1 }; state.carrying = null; delete state.carriedBirds;
  return { ok: true, msg: '', float: 'Crate in the barrow' };
}
// The night: each bird eats a grain from the nearest source with some (and remembers it). The hens with room lay its egg
// while the nest box has room, an old hen every other night; with hatching on and a grown rooster about, one hen sits on an
// egg instead; the clutch hatches, the chicks grow.
export function henNight(state) {
  let laid = 0, hungry = 0, cramped = 0, full = 0, hatched = 0, grown = 0; const day = henDay(state), HC = H();
  for (const { x, y, t } of coopTiles(state)) {
    const o = t.obj, happy = happyHens(state, x, y, o), src = sources(state, x, y, o), sitting = o.sitting; let broody = sitting ? 1 : 0, sat = false, left = eggsIn(o);   // Build 370: left: the eggs that were in the nest before tonight   // Build 364: a clutch only comes on while the hen on it is fed
    o.hens.forEach((b, i) => {
      const list = src.find(l => l.length), g = list?.[0]; if (!g) { if (!b.chick && !isRooster(b)) hungry++; return; }
      g.qty--; if (!g.qty) list.shift(); eatMeal(state, b, g); b.fed = { species: g.species, q: g.q || 0 }; b.meals = (b.meals || 0) + 1;
      if (b.chick) b.gn = (b.gn ?? Math.max(0, day - (b.born ?? day) - 1)) + 1;   // Build 364: a chick grows only on the nights it is fed
      if (b.chick || isRooster(b)) return;
      if (i >= happy) { cramped++; return; }
      if (broody && (!sitting.silkie || b.gift === 'brood' || !o.hens.some(q => q.gift === 'brood' && !q.chick))) { broody--; sat = true; return; }   // she is sitting on the clutch (Build 442: a silkie's, she sits it herself)
      if (hashString(`lay${x},${y},${i},${day}`) % 1000 >= layOf(b) * (pastBest(state, b) ? HC.oldLay : 1) * 1000) return;   // Build 337: her laying gene (and age)
      // Build 370: she sits on an egg left in the nest: take them all and none hatch
      const silkie = o.hens.some(q => q.gift === 'brood' && !q.chick);   // Build 442: with a silkie in the coop she is the one who sits, and more often
      if (!o.sitting && left > 0 && eggsIn(o) > 0 && o.hens.length < HC.perCoop && (!silkie || b.gift === 'brood') && roosterWith(state, x, y, o) && hashString(`brood${x},${y},${day}`) % 100 < (silkie ? HC.gift.broody : HC.broody) * 100) { const F = flockAt(state, x, y), dads = (F.coops.length ? F.coops.map(q => q.t.obj) : [o]).flatMap(c => c.hens.filter(r => isRooster(r) && !r.chick)), dad = dads[hashString(`dad${x},${y},${day}`) % dads.length];   // Build 475: coops sharing open ground share their roosters too (469), so the father is found there as well (it looked only in a pen and crashed)
        const egg = o.eggs[0], n = b.gift === 'brood' ? Math.max(1, Math.min(HC.gift.clutch, left, eggsIn(o), HC.perCoop - o.hens.length)) : 1, first = { species: egg.species, q: egg.q || 0 }; for (let k = 0; k < n; k++) { const e = o.eggs[0]; e.qty--; left--; if (!e.qty) o.eggs.shift(); }
        o.sitting = { ...first, ...(n > 1 ? { n } : {}), ...(b.gift === 'brood' ? { silkie: true } : {}), nights: 0, mum: { look: b.look || 0, lay: layOf(b) }, dad: { look: dad.look || 0, lay: layOf(dad) } }; return; }   // Build 336: natural: a rooster about, room for a chick, and now and then
      if (eggsIn(o) >= HC.nestHolds) { full++; return; }
      const k = b.gift === 'gold' ? Math.min(HC.gift.gold, HC.nestHolds - eggsIn(o)) : 1; addPile(o.eggs, g, k); laid += k;   // Build 442: a golden hen lays a handful off the one grain
    });
    if (sitting && sat) { sitting.nights++; if (sitting.nights >= HC.hatchNights) { delete o.sitting; for (let k = 0; k < (sitting.n || 1) && o.hens.length < HC.perCoop; k++) { o.born = (o.born || 0) + 1; const key = `${x},${y},${o.born}`, rooster = hashString(`sex${key}`) % 2, gift = !rooster && hashString(`gift${key}`) % 10000 / 10000 < giftChance(state, sitting.species) ? (hashString(`which${key}`) % 2 ? 'gold' : 'brood') : null;   // Build 442: a silkie's clutch hatches together; a hen chick, now and then, a golden hen or a silkie (Build 502: more often from a dearer egg)
      o.hens.push({ ...inherit(sitting.mum || { look: henLook(x, y, o.born) }, sitting.dad || { look: henLook(x, y, o.born + 1) }, key), ...(rooster ? { sex: 'rooster' } : {}), ...(gift ? { gift } : {}), chick: true, born: day, fed: { species: sitting.species, q: sitting.q } }); hatched++; } } }
    for (const b of o.hens) if (b.chick && (b.gn ?? 0) >= HC.growNights) { delete b.chick; delete b.gn; grown++; }
  }
  const fox = foxNight(state, day);   // Build 448: after the laying, so a raid finds the night's eggs
  if (laid) state.stats.eggs = (state.stats.eggs || 0) + laid;   // Build 797
  return laid || hungry || cramped || full || hatched || grown || fox.length ? { laid, hungry, cramped, full, hatched, grown, ...(fox.length ? { fox } : {}) } : null;
}

// Build 621: what the coops will give tonight, in money, for the HUD's 'In the ground' line: each bird eats in turn from
// the dish and the feeders near, then a hen with room lays by her gene, an egg named for the grain and worth eggMult × it
export function coopsWorth(state) {
  let v = 0; const HC = H();
  for (const { x, y, t } of coopTiles(state)) {
    const o = t.obj, happy = happyHens(state, x, y, o), src = sources(state, x, y, o), g = src.find(l => l.length)?.[0]; if (!g) continue;
    let grain = src.reduce((a, l) => a + l.reduce((b, p) => b + (p.qty || 0), 0), 0), room = HC.nestHolds - eggsIn(o); const each = salePrice(state, { kind: 'egg', species: g.species, q: g.q || 0 });
    o.hens.forEach((b, i) => { if (grain <= 0) return; grain--; if (b.chick || isRooster(b) || i >= happy || room <= 0) return; const p = layOf(b) * (pastBest(state, b) ? HC.oldLay : 1); v += p * each; room -= p; });
  }
  return v;
}

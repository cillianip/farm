// The cows (Build 360, the second animal). A barn stands on open grass and houses up to `perBarn` cows and a churn. Each
// night every cow eats `eats` grain from the barn's own trough (filled by hand) or a feeder within `feedReach`, and a cow
// that ate her fill and has room to graze gives `milk` bottles × her yield gene, named for the grain she ate: a bottle sells
// for `milkMult` times that grain. Milk goes off like anything fresh (it keeps longer in the fridge). Room to graze is the
// open grass within `radius` of the barn, `room` tiles a cow, or a fenced pasture shared by every barn in it, as the hens'
// pens are. With a grown bull grazing with them, now and then a cow is in calf, and `calfNights` later a calf is born (a
// heifer or a bull calf, even odds) while the barn has room, grown `growNights` after. A cow past `milkDays` gives less.
// A cow is { look, sex?: 'bull', calf?, born (day), yield, fed?, meals, ... }: the barn keeps them in `herd`.
import { CONFIG } from './config.js';
import { tileAt, isCleared } from './world.js';
import { addItem, removeFromSlot } from './items.js';
import { objTiles, inReach } from './sim.js';
import { hashString } from './rng.js';
import { roamable, isFence, feederTiles, henFood, eatMeal, mealWorth, henWay, pickTile, shareGround, reachFrom, doorsOf } from './hens.js';
import { formatMoney, earn, salePrice } from './economy.js';

const C = () => CONFIG.cows;
const fail = msg => ({ ok: false, msg });
const sum = list => (list || []).reduce((a, it) => a + it.qty, 0);
const addPile = (list, it, n) => { const have = list.find(p => p.species === it.species && (p.q || 0) === (it.q || 0)); if (have) have.qty += n; else list.push({ species: it.species, q: it.q || 0, qty: n }); };
export const barnTiles = state => objTiles(state, 'barn');
export const newBarn = () => ({ kind: 'barn', herd: [], milk: [], feed: [] });
// Build 467: the barn stands on four tiles (2×2): the barn on its top-left tile, a 'barnpart' on the other three pointing
// back to it (o.big). A barn from before it that had no room to grow stays on its one tile, as it was.
export const BARN_TILES = [[0, 0], [1, 0], [0, 1], [1, 1]];
export const isBarnPart = o => o?.kind === 'barnpart';
// Build 471: in reach of a four-tile barn is in reach of any of its tiles (it measured from the top-left one, so at its doors
// you were too far to take the milk)
export const barnReach = (state, x, y) => tileAt(state.world, x, y)?.obj?.big ? BARN_TILES.some(([dx, dy]) => inReach(state, x + dx, y + dy)) : inReach(state, x, y);
export function barnAnchor(state, x, y) { const o = tileAt(state.world, x, y)?.obj; return o?.kind === 'barn' ? { x, y } : isBarnPart(o) ? { x: o.ax, y: o.ay } : null; }
export function barnFits(state, x, y, ok) { for (const [dx, dy] of BARN_TILES) if (!ok(x + dx, y + dy, tileAt(state.world, x + dx, y + dy))) return false; return true; }
export function setBarnParts(state, x, y) { const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'barn') return; o.big = true; for (const [dx, dy] of BARN_TILES) if (dx || dy) { const t = tileAt(state.world, x + dx, y + dy); t.tilled = false; t.fert = null; t.obj = { kind: 'barnpart', ax: x, ay: y }; } }
export function clearBarnParts(state, x, y) { for (const [dx, dy] of BARN_TILES) { const t = tileAt(state.world, x + dx, y + dy); if (isBarnPart(t?.obj) && t.obj.ax === x && t.obj.ay === y) t.obj = null; } }
// an old one-tile barn grows into four where three tiles beside it are free grass (it may move up or left a tile to fit)
export function growBarn(state, x, y) {
  const free = (tx, ty, t) => (tx === x && ty === y) || (t && !t.obj && !t.belt && !t.crop && !t.track && !t.kfloor && t.t === 'grass');
  for (const [ox, oy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const ax = x + ox, ay = y + oy; if (!barnFits(state, ax, ay, free)) continue;
    const o = tileAt(state.world, x, y).obj; tileAt(state.world, x, y).obj = null; tileAt(state.world, ax, ay).obj = o; setBarnParts(state, ax, ay); return true; }
  return false;
}
export const troughIn = o => sum(o?.feed);
export const milkIn = o => sum(o?.milk);
export const cowFood = henFood;   // grain: corn, wheat, barley and what is bred from them
// Coats: a calf's is her mother's or her father's, now and then one of the rare three. Yield: how much of a full milking
// she gives, the mean of her parents' give or take a little.
export const COATS = ['Black and white', 'Brown', 'Red', 'Silver', 'Cream', 'Ginger'];
export const coatName = b => COATS[(b.look || 0) % COATS.length];
export const yieldOf = b => b.yield ?? C().yield.bought[0];
const boughtYield = (x, y, n) => { const [a, z] = C().yield.bought; return Math.round((a + (z - a) * (hashString(`yield${x},${y},${n}`) % 1000) / 1000) * 100) / 100; };
export const cowLook = (x, y, n) => hashString(`cow${x},${y},${n}`) % 3;
export function inheritCow(mum, dad, key) {
  const h = k => hashString(`${key}:${k}`) % 10000 / 10000, Y = C().yield;
  const look = h('rare') < C().rareCoat ? 3 + Math.floor(h('which') * 3) : h('side') < 0.5 ? mum.look || 0 : dad.look || 0;
  const yld = Math.round(Math.min(1, Math.max(Y.min, (yieldOf(mum) + yieldOf(dad)) / 2 + (h('yield') * 2 - 1) * Y.jitter)) * 100) / 100;
  return { look, yield: yld, mum: { look: mum.look || 0 }, dad: { look: dad.look || 0 } };
}
export const cowDay = state => Math.floor((state.minutes || 0) / 1440);
export const isBull = b => b?.sex === 'bull';
export const hasBull = o => o.herd.some(b => isBull(b) && !b.calf);
export const cowAge = (state, b) => b.born == null ? 0 : Math.max(0, cowDay(state) - b.born);
export const cowPastBest = (state, b) => !isBull(b) && !b.calf && cowAge(state, b) >= C().milkDays;
// Build 372: what a beast weighs, by how long it has been fed here: a calf, then up to prime
export const cowKg = b => Math.round(b.calf ? 40 + 25 * (b.gn || 0) : (isBull(b) ? 480 : 400) + 6 * Math.min(40, b.meals || 0));
export const cowWord = (state, b) => b.calf ? (isBull(b) ? 'Bull calf' : 'Calf') : isBull(b) ? 'Bull' : cowPastBest(state, b) ? 'Old cow' : 'Cow';
export const parentsOfCow = b => b.mum && b.dad ? `calf of the ${COATS[b.mum.look % COATS.length].toLowerCase()} cow and the ${COATS[b.dad.look % COATS.length].toLowerCase()} bull` : '';
// Room to graze, as the hens': a fenced pasture (up to `penMax` tiles) is shared by every barn in it; a barn in the open
// keeps the grass within `radius` that no barn before it has claimed. Cached for ten game minutes.
const ROAM = new WeakMap();
function pastureFrom(state, x0, y0) {
  const w = state.world, seen = new Set([y0 * w.w + x0]), todo = [[x0, y0]], max = C().penMax;
  while (todo.length) { const [x, y] = todo.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = ny * w.w + nx, t = tileAt(w, nx, ny); if (seen.has(k) || (t && isFence(t.obj))) continue; if (!t || t.t !== 'grass' || !isCleared(w, nx, ny)) return null; seen.add(k); if (seen.size > max) return null; todo.push([nx, ny]); } }
  return seen;
}
export function herdsOf(state) {
  const w = state.world, key = `${state.beltRev || 0}:${Math.floor((state.minutes || 0) / 10)}`, c = ROAM.get(state); if (c?.key === key && c.w === w) return c;
  const used = new Set(), map = new Map(), herd = new Map(), R = C().radius, barns = barnTiles(state);
  for (const { x, y } of barns) { const bk = y * w.w + x; if (herd.has(bk)) continue; const pen = pastureFrom(state, x, y); if (!pen) continue;
    const F = { pen: true, barns: barns.filter(q => pen.has(q.y * w.w + q.x)), tiles: reachFrom(state, doorsOf(x, y, tileAt(w, x, y)?.obj?.big ? 2 : 1, tileAt(w, x, y)?.obj?.big ? 2 : 1), (nx, ny) => pen.has(ny * w.w + nx)) };   // Build 475: the pasture's grass they can walk to
    for (const q of F.barns) { herd.set(q.y * w.w + q.x, F); map.set(q.y * w.w + q.x, F.tiles); } for (const k of F.tiles) used.add(k); }
  // Build 469: barns in the open whose grass overlaps share it, as the coops'
  const open = barns.filter(({ x, y }) => !herd.has(y * w.w + x)).map(q => { const B = q.t.obj.big ? 1 : 0; return { q, reach: reachFrom(state, doorsOf(q.x, q.y, 1 + B, 1 + B), (nx, ny) => nx >= q.x - R && nx <= q.x + R + B && ny >= q.y - R && ny <= q.y + R + B, used) }; });   // Build 475: walked out from the door
  for (const F of shareGround(open)) { const G = { pen: false, barns: F.members, tiles: F.tiles }; for (const q of F.members) { herd.set(q.y * w.w + q.x, G); map.set(q.y * w.w + q.x, F.tiles); } }
  const out = { key, w, map, herd }; ROAM.set(state, out); return out;
}
export const grazeOf = state => herdsOf(state).map;
export const herdAt = (state, x, y) => herdsOf(state).herd.get(y * state.world.w + x) || { pen: false, barns: [], tiles: [] };
export const grassAt = (state, x, y) => herdAt(state, x, y).tiles.length;
export function happyCows(state, x, y, o) {
  const F = herdAt(state, x, y), all = Math.floor(F.tiles.length / C().room); if (!F.pen && F.barns.length < 2) return Math.min(o.herd.length, all);
  let before = 0; for (const q of F.barns) { if (q.x === x && q.y === y) break; before += q.t.obj.herd.length; } return Math.max(0, Math.min(o.herd.length, all - before));
}
export const bullWith = (state, x, y, o) => { const F = herdAt(state, x, y); return F.pen || F.barns.length > 1 ? F.barns.some(q => hasBull(q.t.obj)) : hasBull(o); };
// the feeders a barn's cows eat from (the hens' feeders: a feeder within reach feeds coops and barns alike), its own trough first
export const barnFeeders = (state, x, y) => feederTiles(state).filter(f => Math.max(Math.abs(f.x - x), Math.abs(f.y - y)) <= C().feedReach).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
const sources = (state, x, y, o) => [...(o.feed?.length ? [o.feed] : []), ...barnFeeders(state, x, y).map(f => f.t.obj.feed)];
export const barnFeed = (state, x, y, o) => sources(state, x, y, o).reduce((a, l) => a + sum(l), 0);
export function barnView(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'barn') return null; const F = herdAt(state, x, y), n = o.herd.length, feed = barnFeed(state, x, y, o), eat = o.herd.reduce((a, b) => a + (b.calf ? 1 : C().eats), 0);
  return { cows: n, room: F.tiles.length, happy: happyCows(state, x, y, o), shared: F.barns.length > 1, need: (F.barns.length > 1 ? F.barns.reduce((a, q) => a + q.t.obj.herd.length, 0) : n) * C().room, feed, trough: troughIn(o), bull: bullWith(state, x, y, o), pen: F.pen, penBarns: F.barns.length, expecting: o.expecting ? C().calfNights - o.expecting.nights : 0, feeders: barnFeeders(state, x, y).length, milk: milkIn(o), eat, nights: eat ? Math.floor(feed / eat) : null };
}
// by hand: grain into the trough, a cow into the barn, the milk into your pockets
export function feedBarn(state, slotIndex, x, y, n = Infinity) {
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'barn') return fail('');
  if (!barnReach(state, x, y)) return fail('Too far');
  if (!cowFood(state, it)) return fail('Cows eat grain here: corn, wheat, barley and what is bred from them');
  const room = C().troughHolds - troughIn(o); if (room <= 0) return fail(`The trough holds ${C().troughHolds}: a feeder holds more`);
  o.feed = o.feed || []; const take = Math.min(n, it.qty, room); addPile(o.feed, it, take); removeFromSlot(state.inventory, slotIndex, take);
  return { ok: true, msg: '', float: `+${take} grain` };
}
export function addCow(state, slotIndex, x, y) {
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'barn' || (it?.kind !== 'cow' && it?.kind !== 'bull')) return fail('');
  if (!barnReach(state, x, y)) return fail('Too far');
  if (o.herd.length >= C().perBarn) return fail(`A barn houses ${C().perBarn} cattle`);
  removeFromSlot(state.inventory, slotIndex, 1); o.born = (o.born || 0) + 1;
  const BF = CONFIG.beef;   // Build 370: a bought beast's meals before your farm count as plain feed
  o.herd.push({ inAt: state.minutes, look: it.level != null ? it.level % 3 : cowLook(x, y, o.born), ...(it.kind === 'bull' ? { sex: 'bull' } : {}), born: it.born ?? cowDay(state) - C().boughtAge, meals: it.meals ?? BF.boughtNights, ...(it.meals == null ? { dn: BF.boughtNights * C().eats, worth: BF.boughtNights * C().eats * BF.boughtFeed, diet: {} } : {}), yield: it.yield ?? boughtYield(x, y, o.born), ...(it.fed ? { fed: it.fed } : {}) });
  return { ok: true, msg: happyCows(state, x, y, o) < o.herd.length ? `Not enough grass for ${o.herd.length}: each wants ${C().room} tiles of open grass near the barn` : barnFeed(state, x, y, o) ? '' : 'Cows need grain: click the barn with some, or set a feeder by it', float: it.kind === 'bull' ? 'The bull moves in' : 'A cow moves in' };
}
export function takeMilk(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'barn') return fail('');
  if (!barnReach(state, x, y)) return fail('Too far');
  if (!milkIn(o)) return fail(o.herd.length ? 'No milk yet: the cows are milked in the night' : 'No cattle yet: cows come from the catalogue');
  let got = 0; for (const m of o.milk) { const left = addItem(state.inventory, { kind: 'milk', species: m.species, q: m.q || 0, made: m.made, qty: m.qty }); got += m.qty - left; m.qty = left; }
  o.milk = o.milk.filter(m => m.qty > 0);
  return got ? { ok: true, msg: '', float: `+${got} ${got === 1 ? 'bottle' : 'bottles'}` } : fail('No room in your pockets');
}
// Where a cow is this moment, from the clock alone, as the hens: a slow amble to a new spot of the pasture, then grazing.
// In the barn from evening to morning.
export const COW_LEG = 40;   // game minutes a leg: walking the first `walk` of it
const COW_WALK = 0.6;   // Build 642: slower, 0.3 before
export const cowsOut = state => { const h = (state.minutes / 60) % 24; return h >= 6 && h < 19; };
export function cowPos(state, bx, by, i, tiles, minutes = state.minutes) {
  const w = state.world, t = minutes + (hashString(`c${bx},${by},${i}`) % 100) / 100 * COW_LEG, L = Math.floor(t / COW_LEG), f = t / COW_LEG - L;
  const spot = l => { if (!tiles?.length) return { x: bx + (tileAt(w, bx, by)?.obj?.big ? 1 : 0.5), y: by + (tileAt(w, bx, by)?.obj?.big ? 2.2 : 1.2) }; const h = hashString(`cow${bx},${by},${i},${l}`), k = pickTile(tiles, h); return { x: k % w.w + 0.3 + ((h >>> 8) % 40) / 100, y: Math.floor(k / w.w) + 0.55 + ((h >>> 16) % 35) / 100 }; };   // Build 467: >>> (a big hash stood her over her tile's edge)
  const a = spot(L - 1), b = spot(L), dx = b.x - a.x, dy = b.y - a.y, pts = henWay(state, tiles, a, b), d = pts.reduce((s2, q, j) => j ? s2 + Math.abs(q.x - pts[j - 1].x) + Math.abs(q.y - pts[j - 1].y) : 0, 0);
  let x = b.x, y = b.y, walking = false, prog = 0, face = dx > 0.05 ? 1 : dx < -0.05 ? -1 : (hashString(`cf${bx},${by},${i},${L}`) % 2 ? 1 : -1);
  if (f < COW_WALK && d > 0.05) { prog = f / COW_WALK * d; walking = true; let left = prog;   // Build 467: round a pasture's corners, as the hens (never over a fence)
    for (let j = 1; j < pts.length; j++) { const p0 = pts[j - 1], p1 = pts[j], seg = Math.abs(p1.x - p0.x) + Math.abs(p1.y - p0.y); if (left <= seg || j === pts.length - 1) { const u = seg ? Math.min(1, left / seg) : 1; x = p0.x + (p1.x - p0.x) * u; y = p0.y + (p1.y - p0.y) * u; if (Math.abs(p1.x - p0.x) > 0.01) face = p1.x > p0.x ? 1 : -1; break; } left -= seg; } }
  const step = Math.floor(prog * 4) % 2, h = hashString(`g${bx},${by},${i},${L}`), hr = (minutes / 60) % 24, k = h % 6;
  // Build 428: standing, she grazes (most often), stands, swishes her tail, or at midday lies down to chew
  const act = walking ? 'walk' : k < 3 ? 'graze' : k === 3 ? 'stand' : k === 4 && hr >= 11 && hr < 16 ? 'lie' : 'swish';
  return { x, y, face, walking, frame: walking ? step : act === 'graze' ? 2 : act === 'lie' ? 3 : act === 'swish' ? (Math.floor(t * 0.5) % 2 ? 4 : 0) : 0, act };
}
// The night: each animal eats from the nearest source with grain (a calf one, a grown one `eats`). A cow that ate her fill
// with grass to graze gives her milk into the churn while it has room; with a bull about, now and then one is in calf.
export function cowNight(state) {
  let milked = 0, hungry = 0, cramped = 0, full = 0, born = 0, grown = 0; const day = cowDay(state), CC = C();
  for (const { x, y, t } of barnTiles(state)) {
    const o = t.obj, happy = happyCows(state, x, y, o), src = sources(state, x, y, o); let fedMum = false; o.milk = o.milk || [];   // Build 364: a calf on the way only comes on while the cows are fed
    o.herd.forEach((b, i) => {
      const want = b.calf ? 1 : CC.eats; let ate = 0, g = null;
      for (let k = 0; k < want; k++) { const list = src.find(l => l.length), p = list?.[0]; if (!p) break; p.qty--; if (!p.qty) list.shift(); eatMeal(state, b, p); g = { species: p.species, q: p.q || 0 }; ate++; }
      if (g) { b.fed = g; b.meals = (b.meals || 0) + 1; }
      if (b.calf && ate >= want) b.gn = (b.gn ?? Math.max(0, day - (b.born ?? day) - 1)) + 1;   // Build 364: a calf grows only on the nights it is fed
      if (b.calf || isBull(b)) return;
      if (ate < want) { hungry++; return; }
      fedMum = true;
      if (i >= happy) { cramped++; return; }
      const n = Math.max(0, Math.round(CC.milk * yieldOf(b) * (cowPastBest(state, b) ? CC.oldMilk : 1)));
      const room = CC.churnHolds - milkIn(o); if (room <= 0) { full++; } else if (n) { const k = Math.min(n, room); const h = o.milk.find(m => m.species === g.species && (m.q || 0) === g.q && Math.floor((m.made || 0) / 1440) === day); if (h) h.qty += k; else o.milk.push({ species: g.species, q: g.q, qty: k, made: Math.round(state.minutes) }); milked += k; }
      if (!o.expecting && o.herd.length < CC.perBarn && bullWith(state, x, y, o) && hashString(`calve${x},${y},${day}`) % 100 < CC.calve * 100) { const F = herdAt(state, x, y), dads = (F.pen || F.barns.length > 1 ? F.barns.map(q => q.t.obj) : [o]).flatMap(c => c.herd.filter(r => isBull(r) && !r.calf)), dad = dads[hashString(`bull${x},${y},${day}`) % dads.length];
        o.expecting = { nights: 0, species: g.species, q: g.q, mum: { look: b.look || 0, yield: yieldOf(b) }, dad: { look: dad.look || 0, yield: yieldOf(dad) } }; }
    });
    if (o.expecting && fedMum) { const e = o.expecting; e.nights++; if (e.nights >= CC.calfNights) { delete o.expecting; if (o.herd.length < CC.perBarn) { o.born = (o.born || 0) + 1; o.herd.push({ ...inheritCow(e.mum, e.dad, `${x},${y},${o.born}`), ...(hashString(`csex${x},${y},${o.born}`) % 2 ? { sex: 'bull' } : {}), calf: true, born: day, fed: { species: e.species, q: e.q } }); born++; } } }
    for (const b of o.herd) if (b.calf && (b.gn ?? 0) >= CC.growNights) { delete b.calf; delete b.gn; grown++; }
  }
  if (milked) state.stats.milk = (state.stats.milk || 0) + milked;   // Build 797
  return milked || hungry || cramped || full || born || grown ? { milked, hungry, cramped, full, born, grown } : null;
}

// ---------- beef (Build 370) ----------
// A beast as beef: named for the grain it ate most of, worth the average of all it ate, by its band (nights fed here)
const BF = () => CONFIG.beef;
export const beefBand = b => { let k = 0; BF().bands.forEach((x, i) => { if ((b.meals || 0) >= x.nights) k = i; }); return k; };
export function asBeef(state, b) {
  const main = Object.entries(b.diet || {}).sort((a, c) => c[1] - a[1])[0]?.[0] || b.fed?.species; if (!main) return null;
  const base = mealWorth(state, main), avg = b.dn ? b.worth / b.dn : base, f = base ? Math.round(avg / base * 100) / 100 : 1;
  return { species: main, q: 0, level: beefBand(b), ...(f !== 1 ? { f } : {}) };
}
export const beefValue = (state, it) => { const sp = state.species[it.species]; return sp ? sp.value * BF().mult * BF().bands[Math.min(BF().bands.length - 1, it.level ?? 1)].mult * (it.f ?? 1) * (1 + (it.q || 0) * CONFIG.fertiliser.qualityStarValue) : 0; };
export const cowWorth = (state, b) => { const m = asBeef(state, b); return m ? Math.round(beefValue(state, m) * 100) / 100 : 0; };
// mark a beast in the barn for the butcher's lorry tonight: 'sell' as it is, 'cut' into beef; the same again unmarks it
export function markForButcher(state, x, y, i, way) {
  const o = tileAt(state.world, x, y)?.obj, b = o?.kind === 'barn' && o.herd[i]; if (!b) return fail('');
  if (b.calf) return fail('Too young: leave the calf with the herd'); if (!asBeef(state, b)) return fail('Not fed on your farm yet');
  if (b.butcher === way) { delete b.butcher; return { ok: true, msg: 'Kept on the farm' }; }
  b.butcher = way; return { ok: true, msg: way === 'sell' ? `The butcher's lorry takes ${cowWord(state, b).toLowerCase() === 'bull' ? 'him' : 'her'} tonight: ${formatMoney(cowWorth(state, b))}` : `Cut tonight for ${formatMoney(cowWorth(state, b) * BF().fee)}; the beef comes back to the porch chest` };
}
// Build 474: cattle come to the butcher's at the market on the forklift (three to the forks), as birds come in the barrow.
// With it parked in the square, the counter lists them: sold as they are, or cut into beef for a fee, the cuts into your
// pockets and what will not fit bought at the cut price. The lorry is gone.
export const forkCattle = state => state.forklift?.thing?.kind === 'cattle' ? state.forklift.thing.bs || [] : [];
const offForks = (state, i) => { const F = state.forklift, bs = forkCattle(state), b = bs[i]; if (!b || F.at !== 'market') return null; bs.splice(i, 1); if (!bs.length) F.thing = null; else F.thing.level = bs[0].look || 0; return b; };
export function sellCow(state, i) {
  const b = forkCattle(state)[i]; if (!b || state.forklift.at !== 'market') return fail(''); if (!asBeef(state, b)) return fail('Not fed on your farm yet: the butcher buys them fed');
  const v = cowWorth(state, b); offForks(state, i);
  state.money = Math.round((state.money + v) * 100) / 100; earn(state, 'butcher', v); state.stats.cattleSold = (state.stats.cattleSold || 0) + 1;
  return { ok: true, msg: `The butcher pays ${formatMoney(v)} for the ${cowWord(state, b).toLowerCase()}`, float: `+${formatMoney(v)}` };
}
export function cutCow(state, i) {
  const b = forkCattle(state)[i]; if (!b || state.forklift.at !== 'market') return fail(''); const m = asBeef(state, b); if (!m) return fail('Not fed on your farm yet: the butcher cuts them fed');
  const v = beefValue(state, m), fee = Math.round(v * BF().fee * 100) / 100; if (state.money < fee) return fail(`The cutting is ${formatMoney(fee)}`);
  const outs = BF().pieces.map(([k, n]) => ({ kind: 'meat', product: k, beef: 1, species: m.species, q: 0, level: m.level, ...(m.f ? { f: m.f } : {}), made: Math.round(state.minutes), qty: n }));
  offForks(state, i); let over = 0;   // the cuts into your pockets; what will not fit he buys at the cut price, as the lorry did
  for (const o of outs) { const left = addItem(state.inventory, o); if (left) over += Math.round(v * BF().cuts[o.product] * left * 100) / 100; }
  over = Math.round(over * 100) / 100; if (over) earn(state, 'butcher', over);
  state.money = Math.round((state.money - fee + over) * 100) / 100; state.stats.cattleCut = (state.stats.cattleCut || 0) + 1;
  return { ok: true, msg: `Cut into beef: steaks, a roast, mince and bones, ${formatMoney(fee)}${over ? `. What would not fit in your pockets he bought for ${formatMoney(over)}` : ''}`, float: over > fee ? `+${formatMoney(over - fee)}` : `-${formatMoney(fee - over)}` };
}
// The night: the lorry takes the marked cattle (Build 474: no longer called). Sold: paid. Cut: the fee paid (or sold as they are, short of it), the cuts
// into the porch chest; what doesn't fit he buys at the cut price.
export function butcherLorry(state) {
  let sold = 0, cut = 0, pay = 0, fees = 0, over = 0; const day = cowDay(state);
  for (const { t } of barnTiles(state)) { const o = t.obj, keep = [];
    for (const b of o.herd) { if (!b.butcher) { keep.push(b); continue; } const m = asBeef(state, b), v = m ? beefValue(state, m) : 0;
      if (b.butcher === 'cut' && state.money >= v * BF().fee) { const fee = Math.round(v * BF().fee * 100) / 100; state.money = Math.round((state.money - fee) * 100) / 100; fees += fee; cut++;
        for (const [k, n] of BF().pieces) { const it = { kind: 'meat', product: k, beef: 1, species: m.species, q: 0, level: m.level, ...(m.f ? { f: m.f } : {}), made: Math.round(state.minutes), qty: n }, left = addItem(state.chest, it); if (left) { const p = Math.round(v * BF().cuts[k] * left * 100) / 100; state.money = Math.round((state.money + p) * 100) / 100; earn(state, 'butcher', p); over += p; } } }
      else { state.money = Math.round((state.money + v) * 100) / 100; earn(state, 'butcher', v); pay += v; sold++; } }
    o.herd = keep; }
  return sold || cut ? { sold, cut, pay: Math.round(pay * 100) / 100, fees: Math.round(fees * 100) / 100, over: Math.round(over * 100) / 100, day } : null;
}

// Build 621: what the barns will give tonight, in money: each cow eats her grain in turn, then with room gives milk by her yield
export function barnsWorth(state) {
  let v = 0; const CC = C();
  for (const { x, y, t } of barnTiles(state)) {
    const o = t.obj, happy = happyCows(state, x, y, o), src = sources(state, x, y, o), g = src.find(l => l.length)?.[0]; if (!g) continue;
    let grain = src.reduce((a, l) => a + l.reduce((b, p) => b + (p.qty || 0), 0), 0), room = CC.churnHolds - milkIn(o); const each = salePrice(state, { kind: 'milk', species: g.species, q: g.q || 0 });
    o.herd.forEach((b, i) => { const want = b.calf ? 1 : CC.eats; if (grain < want) { grain = 0; return; } grain -= want; if (b.calf || isBull(b) || i >= happy || room <= 0) return; const n = Math.min(room, Math.max(0, Math.round(CC.milk * yieldOf(b) * (cowPastBest(state, b) ? CC.oldMilk : 1)))); v += n * each; room -= n; });
  }
  return v;
}

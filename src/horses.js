// Horses (Build 477, the third animal, part one: the stable and breeding). A stable stands on four tiles of open grass and
// houses up to `perStable` horses. Their paddock is the grass round it, walked out from the door as the barn's is, or a
// fenced field. Each night a horse eats `eats` grain from the trough or a feeder: oats are her feed, other grain will do.
// Her genes, speed, stamina and temper (0..1), are fixed at birth: every one comes from one parent, the other, or a blend,
// with a mutation now and then, as the crops' do. A foal's genes stay hidden until she is grown. What she has eaten lately
// sets how much of them she shows (`potential`: oats all of it, other grain most, stars a touch over, hungry well under).
// Condition is a word, from the last day she was ridden or raced: fit, fresh, or soft. She never dies.
// A horse is { look, sex?: 'stallion', foal?, born (day), genes: { speed, stamina, temper }, fed?, hungry?, worked?, ... }
import { unhitchHcart, rehitchHcart } from './hcart.js';   // Build 805
import { CONFIG } from './config.js';
import { tileAt, isCleared } from './world.js';
import { removeFromSlot } from './items.js';
import { objTiles, inReach } from './sim.js';
import { hashString } from './rng.js';
import { roamable, isFence, feederTiles, henFood, eatMeal, henWay, pickTile, shareGround, reachFrom, doorsOf } from './hens.js';

const H = () => CONFIG.horses;
const fail = msg => ({ ok: false, msg });
const r2 = v => Math.round(v * 100) / 100;
const sum = list => (list || []).reduce((a, it) => a + it.qty, 0);
const addPile = (list, it, n) => { const have = list.find(p => p.species === it.species && (p.q || 0) === (it.q || 0)); if (have) have.qty += n; else list.push({ species: it.species, q: it.q || 0, qty: n }); };
export const stableTiles = state => objTiles(state, 'stable');
export const newStable = () => ({ kind: 'stable', horses: [], feed: [] });
export const STABLE_TILES = [[0, 0], [1, 0], [0, 1], [1, 1]];
export const isStablePart = o => o?.kind === 'stablepart';
export const stableReach = (state, x, y) => STABLE_TILES.some(([dx, dy]) => inReach(state, x + dx, y + dy));
export function stableAnchor(state, x, y) { const o = tileAt(state.world, x, y)?.obj; return o?.kind === 'stable' ? { x, y } : isStablePart(o) ? { x: o.ax, y: o.ay } : null; }
export function stableFits(state, x, y, ok) { for (const [dx, dy] of STABLE_TILES) if (!ok(x + dx, y + dy, tileAt(state.world, x + dx, y + dy))) return false; return true; }
export function setStableParts(state, x, y) { const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'stable') return; o.big = true; for (const [dx, dy] of STABLE_TILES) if (dx || dy) { const t = tileAt(state.world, x + dx, y + dy); t.tilled = false; t.fert = null; t.obj = { kind: 'stablepart', ax: x, ay: y }; } }
export function clearStableParts(state, x, y) { for (const [dx, dy] of STABLE_TILES) { const t = tileAt(state.world, x + dx, y + dy); if (isStablePart(t?.obj) && t.obj.ax === x && t.obj.ay === y) t.obj = null; } }
export const stableTroughIn = o => sum(o?.feed);
export const horseFood = henFood;   // grain: oats are her feed; corn, wheat, barley will do
export const isOats = (state, species) => /\boats?\b/i.test(state.species[species]?.name || '');
// ---------- genes, coats, words ----------
export const GENES = ['speed', 'stamina', 'temper'];
export const GENE_WORDS = { speed: 'Speed', stamina: 'Stamina', temper: 'Temper' };
export const HORSE_COATS = ['Bay', 'Chestnut', 'Grey', 'Black', 'Palomino', 'Dun'];
export const horseCoat = h => HORSE_COATS[(h.look || 0) % HORSE_COATS.length];
// Build 536 (Cillian): a horse can be named. horseName: her name, or her coat and what she is ('Bay mare'); horseRef: the
// same with 'the' for a sentence ('Dusty' / 'the bay mare'). nameHorse: up to 14 letters, digits, spaces, hyphens, apostrophes; empty clears
export const horseName = (state, h) => (h?.name && String(h.name).trim()) || `${horseCoat(h)} ${horseWord(state, h).toLowerCase()}`;
export const horseRef = (state, h) => (h?.name && String(h.name).trim()) || `the ${horseCoat(h).toLowerCase()} ${horseWord(state, h).toLowerCase()}`;
export function nameHorse(state, x, y, i, name) {
  const o = tileAt(state.world, x, y)?.obj, h = o?.kind === 'stable' && o.horses[i]; if (!h) return fail('');
  const n = String(name || '').replace(/\s+/g, ' ').trim(); if (n.length > 14) return fail('A name of up to 14 letters'); if (n && !/^[A-Za-z0-9 '\-]+$/.test(n)) return fail('Letters, digits, spaces, hyphens and apostrophes only');
  if (n) h.name = n; else delete h.name; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: n ? `${n} it is` : 'Her name is gone: her coat again' };
}
export const horseDay = state => Math.floor((state.minutes || 0) / 1440);
export const isStallion = h => h?.sex === 'stallion';
export const hasStallion = o => o.horses.some(h => isStallion(h) && !h.foal);
export const horseAge = (state, h) => h.born == null ? 0 : Math.max(0, horseDay(state) - h.born);
export const horsePastBest = (state, h) => !h.foal && horseAge(state, h) >= H().oldDays;
export const horseWord = (state, h) => h.foal ? (isStallion(h) ? 'Colt' : 'Filly') : isStallion(h) ? (horsePastBest(state, h) ? 'Old stallion' : 'Stallion') : horsePastBest(state, h) ? 'Old mare' : 'Mare';
export const horseKg = h => Math.round(h.foal ? 60 + 30 * (h.gn || 0) : (isStallion(h) ? 560 : 500));
export const parentsOfHorse = h => h.mum && h.dad ? `foal of the ${HORSE_COATS[h.mum.look % HORSE_COATS.length].toLowerCase()} mare and the ${HORSE_COATS[h.dad.look % HORSE_COATS.length].toLowerCase()} stallion` : '';
const roll = (key, k) => hashString(`${key}:${k}`) % 10000 / 10000;
export const horseLook = (x, y, n) => hashString(`horse${x},${y},${n}`) % 3;
// a bought horse: grown, ordinary, a little random: each gene somewhere in `bought`
export function boughtGenes(key) { const [a, z] = H().bought, g = {}; for (const k of GENES) g[k] = r2(a + (z - a) * roll(key, k)); return g; }
// a foal: every gene from one parent, the other, or a blend, with a mutation now and then (up or down by `mutateBy`);
// her coat her mother's or her father's, now and then one of the rare three
export function inheritHorse(mum, dad, key) {
  const g = {}; for (const k of GENES) { const r = roll(key, k), a = mum.genes?.[k] ?? 0.5, b = dad.genes?.[k] ?? 0.5; let v = r < 0.35 ? a : r < 0.7 ? b : (a + b) / 2; if (roll(key, 'm' + k) < H().mutate) v += (roll(key, 'd' + k) * 2 - 1) * H().mutateBy; g[k] = r2(Math.min(1, Math.max(0.05, v))); }
  const look = roll(key, 'rare') < H().rareCoat ? 3 + Math.floor(roll(key, 'which') * 3) : roll(key, 'side') < 0.5 ? mum.look || 0 : dad.look || 0;
  return { look, genes: g, mum: { look: mum.look || 0 }, dad: { look: dad.look || 0 } };
}
// ---------- feed: how much of herself she shows ----------
export function feedFactor(state, h) { const F = H().potential; if (!h.fed || h.hungry) return F.hungry; const base = isOats(state, h.fed.species) ? F.oats : F.grain; return r2(Math.min(F.max, base + (h.fed.q || 0) * F.star)); }
export const kmh = v => { const C = CONFIG.races; return Math.round((C.top + C.topS * v) * C.kmh); };   // Build 829 (Cillian: km/h, not out of 100): her racing speed for a speed gene, or for what she shows of it
export const shownGene = (state, h, k) => r2((h.genes?.[k] ?? 0) * feedFactor(state, h));
export function feedWord(state, h) {
  const f = feedFactor(state, h), pct = Math.round(f * 100); if (!h.fed) return 'Not fed here yet: she shows little of herself';
  if (h.hungry) return `Went hungry last night: ${pct}% of herself`;
  const sp = state.species[h.fed.species]?.name || 'grain', stars = h.fed.q ? ' ' + '★'.repeat(h.fed.q) : '';
  return `On ${sp}${stars}: ${pct}% of herself${f >= 1 ? (f > 1 ? ', and a touch over' : ', all of it') : isOats(state, h.fed.species) ? '' : ' (oats would show all of it)'}`;
}
// ---------- condition: fit, fresh or soft, from the last day she worked ----------
// Build 483: the same, short, for the card
export function feedShort(state, h) { const f = feedFactor(state, h), pct = Math.round(f * 100); if (!h.fed) return 'Not fed here yet'; if (h.hungry) return `Hungry: ${pct}% of herself`; const sp = state.species[h.fed.species]?.name || 'grain', stars = h.fed.q ? ' ' + '★'.repeat(h.fed.q) : ''; return `${sp}${stars}: ${pct}%${isOats(state, h.fed.species) || f >= 1 ? '' : ' (oats: all)'}`; }
export function condition(state, h) { if (h.foal) return 'growing'; const d = horseDay(state) - (h.worked ?? -9999); return d <= H().fitDays ? 'fit' : d <= H().softDays ? 'fresh' : 'soft'; }
export const conditionWord = c => c === 'fit' ? 'Fit: ridden lately' : c === 'fresh' ? 'Fresh: a ride would do her good' : c === 'soft' ? 'Soft: standing too long, a few days of riding to come back' : 'Growing';
// ---------- the paddock: grass, as the barn's pasture ----------
const ROAM = new WeakMap();
function fieldFrom(state, x0, y0) {
  const w = state.world, seen = new Set([y0 * w.w + x0]), todo = [[x0, y0]], max = H().penMax;
  while (todo.length) { const [x, y] = todo.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = ny * w.w + nx, t = tileAt(w, nx, ny); if (seen.has(k) || (t && isFence(t.obj))) continue; if (!t || t.t !== 'grass' || !isCleared(w, nx, ny)) return null; seen.add(k); if (seen.size > max) return null; todo.push([nx, ny]); } }
  return seen;
}
export function paddocksOf(state) {
  const w = state.world, key = `${state.beltRev || 0}:${Math.floor((state.minutes || 0) / 10)}`, c = ROAM.get(state); if (c?.key === key && c.w === w) return c;
  const used = new Set(), map = new Map(), pad = new Map(), R = H().radius, stables = stableTiles(state);
  for (const { x, y } of stables) { const sk = y * w.w + x; if (pad.has(sk)) continue; const pen = fieldFrom(state, x, y); if (!pen) continue;
    const F = { pen: true, stables: stables.filter(q => pen.has(q.y * w.w + q.x)), tiles: reachFrom(state, doorsOf(x, y, 2, 2), (nx, ny) => pen.has(ny * w.w + nx)) };
    for (const q of F.stables) { pad.set(q.y * w.w + q.x, F); map.set(q.y * w.w + q.x, F.tiles); } for (const k of F.tiles) used.add(k); }
  const open = stables.filter(({ x, y }) => !pad.has(y * w.w + x)).map(q => ({ q, reach: reachFrom(state, doorsOf(q.x, q.y, 2, 2), (nx, ny) => nx >= q.x - R && nx <= q.x + R + 1 && ny >= q.y - R && ny <= q.y + R + 1, used) }));
  for (const F of shareGround(open)) { const G = { pen: false, stables: F.members, tiles: F.tiles }; for (const q of F.members) { pad.set(q.y * w.w + q.x, G); map.set(q.y * w.w + q.x, F.tiles); } }
  const out = { key, w, map, pad }; ROAM.set(state, out); return out;
}
export const paddockOf = state => paddocksOf(state).map;
export const paddockAt = (state, x, y) => paddocksOf(state).pad.get(y * state.world.w + x) || { pen: false, stables: [], tiles: [] };
export function happyHorses(state, x, y, o) {
  const F = paddockAt(state, x, y), all = Math.floor(F.tiles.length / H().room); if (!F.pen && F.stables.length < 2) return Math.min(o.horses.length, all);
  let before = 0; for (const q of F.stables) { if (q.x === x && q.y === y) break; before += q.t.obj.horses.length; } return Math.max(0, Math.min(o.horses.length, all - before));
}
export const stallionWith = (state, x, y, o) => { const F = paddockAt(state, x, y); return F.pen || F.stables.length > 1 ? F.stables.some(q => hasStallion(q.t.obj)) : hasStallion(o); };
export const stableFeeders = (state, x, y) => feederTiles(state).filter(f => Math.max(Math.abs(f.x - x), Math.abs(f.y - y)) <= H().feedReach).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
const sources = (state, x, y, o) => [...(o.feed?.length ? [o.feed] : []), ...stableFeeders(state, x, y).map(f => f.t.obj.feed)];
export const stableFeed = (state, x, y, o) => sources(state, x, y, o).reduce((a, l) => a + sum(l), 0);
export function stableView(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'stable') return null; const F = paddockAt(state, x, y), n = o.horses.length, feed = stableFeed(state, x, y, o), eat = o.horses.reduce((a, h) => a + (h.foal ? 1 : H().eats), 0);
  return { horses: n, room: F.tiles.length, happy: happyHorses(state, x, y, o), shared: F.stables.length > 1, need: (F.stables.length > 1 ? F.stables.reduce((a, q) => a + q.t.obj.horses.length, 0) : n) * H().room, feed, trough: stableTroughIn(o), feeders: stableFeeders(state, x, y).length, stallion: stallionWith(state, x, y, o), pen: F.pen, penStables: F.stables.length, expecting: o.expecting ? H().foalNights - o.expecting.nights : 0, eat, nights: eat ? Math.floor(feed / eat) : 0 };
}
// by hand: grain into the trough, a horse into the stable
export function feedStable(state, slotIndex, x, y, n = Infinity) {
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'stable') return fail('');
  if (!stableReach(state, x, y)) return fail('Too far');
  if (!horseFood(state, it)) return fail('Horses eat grain here, oats best: corn, wheat and barley will do');
  const room = H().troughHolds - stableTroughIn(o); if (room <= 0) return fail(`The trough holds ${H().troughHolds}: a feeder holds more`);
  o.feed = o.feed || []; const take = Math.min(n, it.qty, room); addPile(o.feed, it, take); removeFromSlot(state.inventory, slotIndex, take);
  return { ok: true, msg: '', float: `+${take} grain` };
}
export function addHorse(state, slotIndex, x, y) {
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'stable' || (it?.kind !== 'mare' && it?.kind !== 'stallion')) return fail('');
  if (!stableReach(state, x, y)) return fail('Too far');
  if (o.horses.length >= H().perStable) return fail(`A stable houses ${H().perStable} horses`);
  removeFromSlot(state.inventory, slotIndex, 1); o.born = (o.born || 0) + 1; const key = `${x},${y},${o.born}`;
  o.horses.push({ inAt: state.minutes, look: it.level != null ? it.level % 3 : horseLook(x, y, o.born), ...(it.kind === 'stallion' ? { sex: 'stallion' } : {}), born: it.born ?? horseDay(state) - H().boughtAge, genes: it.genes || boughtGenes(key) });
  return { ok: true, msg: happyHorses(state, x, y, o) < o.horses.length ? `Not enough grass for ${o.horses.length}: each wants ${H().room} tiles of open grass by the stable` : stableFeed(state, x, y, o) ? '' : 'Horses need grain, oats best: click the stable with some, or set a feeder by it', float: it.kind === 'stallion' ? 'The stallion moves in' : 'A mare moves in' };
}
// Where a horse is this moment, from the clock alone, as the cows: a walk to a new spot of the paddock, then grazing.
export const HORSE_LEG = 30;
const HORSE_WALK = 0.35;
export const horsesOut = state => { const h = (state.minutes / 60) % 24; return h >= 6 && h < 19; };
export const HORSE_WALK_FRAMES = [1, 0, 3, 0];   // Build 503: a step, square, the other step, square
export function horsePos(state, sx, sy, i, tiles, minutes = state.minutes) {
  const w = state.world, t = minutes + (hashString(`h${sx},${sy},${i}`) % 100) / 100 * HORSE_LEG, L = Math.floor(t / HORSE_LEG), f = t / HORSE_LEG - L;
  const spot = l => { if (!tiles?.length) return { x: sx + 1, y: sy + 2.2 }; const h = hashString(`horse${sx},${sy},${i},${l}`), k = pickTile(tiles, h); return { x: k % w.w + 0.3 + ((h >>> 8) % 40) / 100, y: Math.floor(k / w.w) + 0.55 + ((h >>> 16) % 35) / 100 }; };
  const a = spot(L - 1), b = spot(L), dx = b.x - a.x, pts = henWay(state, tiles, a, b), d = pts.reduce((s2, q, j) => j ? s2 + Math.abs(q.x - pts[j - 1].x) + Math.abs(q.y - pts[j - 1].y) : 0, 0);
  let x = b.x, y = b.y, walking = false, prog = 0, face = dx > 0.05 ? 1 : dx < -0.05 ? -1 : (hashString(`hf${sx},${sy},${i},${L}`) % 2 ? 1 : -1);
  if (f < HORSE_WALK && d > 0.05) { prog = f / HORSE_WALK * d; walking = true; let left = prog;
    for (let j = 1; j < pts.length; j++) { const p0 = pts[j - 1], p1 = pts[j], seg = Math.abs(p1.x - p0.x) + Math.abs(p1.y - p0.y); if (left <= seg || j === pts.length - 1) { const u = seg ? Math.min(1, left / seg) : 1; x = p0.x + (p1.x - p0.x) * u; y = p0.y + (p1.y - p0.y) * u; if (Math.abs(p1.x - p0.x) > 0.01) face = p1.x > p0.x ? 1 : -1; break; } left -= seg; } }
  const step = HORSE_WALK_FRAMES[Math.floor(prog * 4) % 4], h = hashString(`hg${sx},${sy},${i},${L}`), k = h % 5, act = walking ? 'walk' : k < 3 ? 'graze' : 'stand';   // Build 503: a four-beat walk
  return { x, y, face, walking, prog, frame: walking ? step : act === 'graze' ? 2 : 0, act };
}
// The night: each horse eats from the nearest source with grain (a foal one, a grown one `eats`); hungry, she shows little
// of herself tomorrow. With a stallion grazing with them, now and then a fed mare is in foal; `foalNights` later a foal is
// born while the stable has room, grown `growNights` fed nights after, her genes shown from then.
export function horseNight(state) {
  let hungry = 0, cramped = 0, born = 0, grown = 0; const day = horseDay(state), HC = H();
  for (const { x, y, t } of stableTiles(state)) {
    const o = t.obj, happy = happyHorses(state, x, y, o), src = sources(state, x, y, o); let fedMum = false;
    o.horses.forEach((h, i) => {
      const want = h.foal ? 1 : HC.eats; let ate = 0, g = null;
      for (let k = 0; k < want; k++) { const list = src.find(l => l.length), p = list?.[0]; if (!p) break; p.qty--; if (!p.qty) list.shift(); eatMeal(state, h, p); g = { species: p.species, q: p.q || 0 }; ate++; }
      if (g) { h.fed = g; h.meals = (h.meals || 0) + 1; } h.hungry = ate < want;
      if (h.foal && ate >= want) h.gn = (h.gn ?? 0) + 1;
      if (h.hungry) { hungry++; return; }
      if (h.foal || isStallion(h)) return;
      if (i >= happy) { cramped++; return; }
      fedMum = true;
      if (!o.expecting && o.horses.length < HC.perStable && stallionWith(state, x, y, o) && hashString(`foal${x},${y},${day}`) % 100 < HC.foal * 100) { const F = paddockAt(state, x, y), dads = (F.stables.length ? F.stables.map(q => q.t.obj) : [o]).flatMap(c => c.horses.filter(r => isStallion(r) && !r.foal)), dad = dads[hashString(`sire${x},${y},${day}`) % dads.length];
        o.expecting = { nights: 0, mum: { look: h.look || 0, genes: h.genes }, dad: { look: dad.look || 0, genes: dad.genes } }; }
    });
    if (o.expecting && fedMum) { const e = o.expecting; e.nights++; if (e.nights >= HC.foalNights) { delete o.expecting; if (o.horses.length < HC.perStable) { o.born = (o.born || 0) + 1; o.horses.push({ ...inheritHorse(e.mum, e.dad, `${x},${y},${o.born}`), ...(hashString(`hsex${x},${y},${o.born}`) % 2 ? { sex: 'stallion' } : {}), foal: true, born: day }); born++; } } }
    for (const h of o.horses) if (h.foal && (h.gn ?? 0) >= HC.growNights) { delete h.foal; delete h.gn; grown++; }
  }
  return hungry || cramped || born || grown ? { hungry, cramped, born, grown } : null;
}
// Build 481: the riding school: how a horse leaves the farm. A grown horse goes for a small fee, kindly, and is gone;
// she never dies, and she is never meat
export function toRidingSchool(state, x, y, i) {
  const o = tileAt(state.world, x, y)?.obj, h = o?.kind === 'stable' && o.horses[i]; if (!h) return fail(''); if (h.foal) return fail('Too young: the school takes them grown');
  o.horses.splice(i, 1); const fee = H().schoolFee; state.money = Math.round((state.money + fee) * 100) / 100; state.stats.horsesSchooled = (state.stats.horsesSchooled || 0) + 1; state.beltRev = (state.beltRev || 0) + 1;
  return { ok: true, msg: `${(r => r[0].toUpperCase() + r.slice(1))(horseRef(state, h))} goes to the riding school: $${fee}, and a good home`, float: `+$${fee}` };   /* Build 536: by name */
}
// ---------- riding: a faster walk round the farm, and work that keeps her fit ----------
export const ridden = state => state.riding?.h || null;
export function mountHorse(state, x, y, i) {
  const o = tileAt(state.world, x, y)?.obj, h = o?.kind === 'stable' && o.horses[i]; if (!h) return fail('');
  if (state.riding) return fail('You are riding already'); if (state.carrying) return fail('Put down what you carry first'); if (state.forklift?.mounted) return fail('Get off the forklift first'); if (state.barrow?.held) return fail('Let go of the barrow first');
  if (h.foal) return fail('Too young to ride: a foal'); if (!horsesOut(state)) return fail('The horses are in the stable for the night');
  o.horses.splice(i, 1); h.worked = horseDay(state); state.riding = { h, from: { x, y } }; state.beltRev = (state.beltRev || 0) + 1;
  const told = state.told || (state.told = {}); if ((told.ride || 0) < 3) told.ride = (told.ride || 0) + 1;   // Build 545: the first three rides say how to get off
  return { ok: true, msg: told.ride <= 3 ? 'E gets you off her, wherever you are' : '', float: `Up on the ${horseWord(state, h).toLowerCase()}` };
}
// Build 666: horses go to the market ridden, not on the forks. Off her in the square and she waits where you got off (state.market.parked);
// click her to get back on. The square's horses, parked or under you, are what the course's office can enter
export function mountParked(state, k) {
  const m = state.market, p = m?.at && m.parked?.[k]; if (!p) return fail('');
  if (state.riding) return fail('You are riding already'); if (state.carrying) return fail('Put down what you carry first'); if (state.forklift?.mounted) return fail('Get off the forklift first'); if (state.barrow?.held) return fail('Let go of the barrow first');
  if (Math.hypot(state.player.x - p.x, state.player.y - p.y) > CONFIG.player.reach + 1) return fail('Too far');
  m.parked.splice(k, 1); state.riding = { h: p.h, from: p.from || null }; rehitchHcart(state); state.beltRev = (state.beltRev || 0) + 1;
  return { ok: true, msg: '', float: `Up on the ${horseWord(state, p.h).toLowerCase()}` };
}
export const squareHorses = state => [...(state.market?.parked || []).map(p => p.h), ...(state.riding?.h && state.market?.at ? [state.riding.h] : [])];
export const horseTag = (state, h) => h.tag || (h.tag = `hq${state.horseTags = (state.horseTags || 0) + 1}`);
// off her: in the square she waits where you got off (666); on the farm she grazes where you got off (703)
export function dismountHorse(state) {
  const h = ridden(state); if (!h) return fail(''); unhitchHcart(state, h);   /* 805: her cart stands where she stops */
  if (state.market?.at) { const m = state.market; (m.parked || (m.parked = [])).push({ h, x: state.player.x, y: state.player.y, from: state.riding.from || null }); delete state.riding; state.beltRev = (state.beltRev || 0) + 1; return { ok: true, msg: '', float: 'She waits here' }; }   // Build 666: in the square she stands where you got off
  (state.loose || (state.loose = [])).push({ h, x: state.player.x, y: state.player.y, from: state.riding.from || null }); delete state.riding; state.beltRev = (state.beltRev || 0) + 1;   // Build 703: on the farm too, she grazes where you got off
  const told = state.told || (state.told = {}); if ((told.loose || 0) < 2) { told.loose = (told.loose || 0) + 1; return { ok: true, msg: 'She grazes here: click her to get back on. Ride her to a stable and click it to put her in; at night she walks home', float: 'She waits here' }; }
  return { ok: true, msg: '', float: 'She waits here' };
}
// Build 703 (Cillian: getting off and putting her in the stable were one action, and you could only get off at a stable): off her
// anywhere and she grazes where you left her (state.loose, the farm's like the square's parked); a click on her gets you back on;
// riding, a click on a stable puts her in; at nightfall's sleep a horse left out walks home: to her own stable, else one with room
export function mountLoose(state, k) {
  const p = state.loose?.[k]; if (!p) return fail(''); if (state.market?.at) return fail('');
  if (state.riding) return fail('You are riding already'); if (state.carrying) return fail('Put down what you carry first'); if (state.forklift?.mounted) return fail('Get off the forklift first'); if (state.barrow?.held) return fail('Let go of the barrow first');
  if (Math.hypot(state.player.x - p.x, state.player.y - p.y) > CONFIG.player.reach + 1) return fail('Too far');
  state.loose.splice(k, 1); p.h.worked = horseDay(state); state.riding = { h: p.h, from: p.from || null }; rehitchHcart(state); state.beltRev = (state.beltRev || 0) + 1;
  return { ok: true, msg: '', float: `Up on the ${horseWord(state, p.h).toLowerCase()}` };
}
export function stableHorse(state, x, y) {
  const h = ridden(state); if (!h || state.market?.at) return fail(''); const a = stableAnchor(state, x, y), o = a && tileAt(state.world, a.x, a.y)?.obj; if (o?.kind !== 'stable') return fail('');
  if (!stableReach(state, a.x, a.y)) return fail('Ride closer to the stable');
  if (o.horses.length >= H().perStable) return fail(`The stable is full (${o.horses.length} of ${H().perStable}): ride her to one with room`);
  unhitchHcart(state); o.horses.push(Object.assign(h, { inAt: state.minutes })); delete state.riding; state.beltRev = (state.beltRev || 0) + 1;
  return { ok: true, msg: '', float: `${horseName(state, h)} is in` };
}
export function looseHome(state) {
  const left = []; let home = 0;
  for (const p of state.loose || []) { const all = stableTiles(state), own = p.from && all.find(q => q.x === p.from.x && q.y === p.from.y && q.t.obj.horses.length < H().perStable), into = own || all.find(q => q.t.obj.horses.length < H().perStable);
    if (into) { into.t.obj.horses.push(Object.assign(p.h, { inAt: state.minutes })); home++; } else left.push(p); }
  if (state.loose) state.loose = left; return home;
}

// The hens (Build 316, the first slice of livestock). A coop stands on open grass and houses up to `perCoop` hens and a
// nest box. Build 327: the grain is in a feeder of its own, a trough on the grass within `feedReach` of the coop. Each
// night every hen eats one grain from the nearest feeder with some and, if she has room to roam, lays one egg named for
// what she ate (corn-fed, wheat-fed): an egg sells for `eggMult` times that grain, stars and all. Room to roam is the open
// grass within `radius` of the coop (no beds, no machines), `room` tiles a hen; coops close together share it, the first
// one claiming a tile. A hen without room eats and lays nothing. Grain comes to a feeder by hand or by belt, and eggs go
// out onto a belt beside the coop that leads away. By day each hen walks her own way round, the same on every screen, and
// can be picked up and carried to another coop. Hens never die. Build 329: a coop has a grain dish of its own, filled by hand
// (`dishHolds`) and eaten from first: the feeder is the automated way, a bigger trough a belt can fill.
import { CONFIG } from './config.js';
import { tileAt, isCleared, inVanYard, inBayGround } from './world.js';
import { addItem, removeFromSlot } from './items.js';
import { objTiles, inReach } from './sim.js';
import { hashString } from './rng.js';

const H = () => CONFIG.hens;
const fail = msg => ({ ok: false, msg });
const sum = list => (list || []).reduce((a, it) => a + it.qty, 0);
const addPile = (list, it, n) => { const have = list.find(p => p.species === it.species && (p.q || 0) === (it.q || 0)); if (have) have.qty += n; else list.push({ species: it.species, q: it.q || 0, qty: n }); };
export const coopTiles = state => objTiles(state, 'coop');
export const newCoop = () => ({ kind: 'coop', hens: [], eggs: [] });
export const feederTiles = state => objTiles(state, 'feeder');
export const newFeeder = () => ({ kind: 'feeder', feed: [] });
export const feedIn = o => sum(o?.feed);
export const dishIn = o => sum(o?.feed);   // a coop's own dish: the same list, kept on the coop
export const eggsIn = o => sum(o?.eggs);
export const henFood = (state, it) => it?.kind === 'crop' && !it.product && state.species[it.species]?.genome.family === 'grain';
export const henLook = (x, y, n) => hashString(`hen${x},${y},${n}`) % 3;
// Room to roam: open grass near each coop, each tile to the first coop that reaches it. Cached for ten game minutes.
const ROAM = new WeakMap();
export const roamable = (state, x, y) => { const t = tileAt(state.world, x, y); return !!t && t.t === 'grass' && isCleared(state.world, x, y) && !t.tilled && !t.obj && !t.belt && !t.track && !t.crop && !t.kfloor && !inVanYard(x, y) && !inBayGround(x, y); };   // grass: not the gravel of the bay or the van's yard
export function roamOf(state) {
  const w = state.world, key = `${state.beltRev || 0}:${Math.floor((state.minutes || 0) / 10)}`, c = ROAM.get(state); if (c?.key === key && c.w === w) return c.map;
  const used = new Set(), map = new Map(), R = H().radius;
  for (const { x, y } of coopTiles(state)) { const mine = []; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const k = (y + dy) * w.w + x + dx; if ((dx || dy) && !used.has(k) && roamable(state, x + dx, y + dy)) { used.add(k); mine.push(k); } } map.set(y * w.w + x, mine); }
  ROAM.set(state, { key, w, map }); return map;
}
export const roomAt = (state, x, y) => (roamOf(state).get(y * state.world.w + x) || []).length;
export const happyHens = (state, x, y, o) => Math.min(o.hens.length, Math.floor(roomAt(state, x, y) / H().room));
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
  return { hens: n, room, happy, need: n * H().room, feed, dish: dishIn(o), feeders: feedersFor(state, x, y).length, eggs: eggsIn(o), nights: n ? Math.floor(feed / n) : null };
}
// which coops a feeder feeds
export const coopsFed = (state, x, y) => coopTiles(state).filter(c => Math.max(Math.abs(c.x - x), Math.abs(c.y - y)) <= H().feedReach);
// by hand: grain into a feeder, a hen into the coop, the eggs into your pockets
export function feedFeeder(state, slotIndex, x, y, n = Infinity) {
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'feeder') return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  if (!henFood(state, it)) return fail('Hens eat grain: corn, wheat, barley and what is bred from them');
  const room = H().feedHolds - feedIn(o); if (room <= 0) return fail('The feeder is full');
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
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'coop' || it?.kind !== 'hen') return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  if (o.hens.length >= H().perCoop) return fail(`A coop houses ${H().perCoop} hens`);
  removeFromSlot(state.inventory, slotIndex, 1); o.born = (o.born || 0) + 1; o.hens.push({ look: it.level != null ? it.level % 3 : henLook(x, y, o.born) });
  const happy = happyHens(state, x, y, o);
  return { ok: true, msg: happy < o.hens.length ? `Not enough room to roam for ${o.hens.length} hens: clear the grass around the coop` : coopFeed(state, x, y, o) ? '' : 'She needs grain: click the coop with some, or set a feeder by it', float: 'A hen moves in' };
}
export function takeEggs(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'coop') return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  if (!eggsIn(o)) return fail(o.hens.length ? 'No eggs yet: hens lay in the night' : 'No hens yet: they come from the catalogue');
  let got = 0; for (const e of o.eggs) { const left = addItem(state.inventory, { kind: 'egg', species: e.species, q: e.q || 0, qty: e.qty }); got += e.qty - left; e.qty = left; }
  o.eggs = o.eggs.filter(e => e.qty > 0);
  return got ? { ok: true, msg: '', float: `+${got} ${got === 1 ? 'egg' : 'eggs'}` } : fail('No room in your pockets');
}
// off a belt: the grain a feeder has room for; anything else waits on the belt
export function feederTake(state, o, load) {
  let moved = 0; o.feed = o.feed || [];
  for (let i = 0; i < load.length; i++) { const it = load[i]; if (!henFood(state, { kind: 'crop', ...it })) continue; const room = H().feedHolds - feedIn(o); if (room <= 0) break;
    const take = Math.min(room, it.qty); addPile(o.feed, it, take); it.qty -= take; moved += take; if (!it.qty) { load.splice(i, 1); i--; } }
  return moved;
}
// Build 327: where a hen is this moment, from the clock alone, so every screen sees her in the same place. Each leg of her
// day she walks from where she stood to a new spot on the coop's grass (across first, then up or down, side on as a hen
// walks), then stands and pecks. In the coop from evening to morning.
export const HEN_LEG = 12;   // game minutes a leg: walking the first `walk` of it
const HEN_WALK = 0.4;
export const hensOut = state => { const h = (state.minutes / 60) % 24; return h >= 6 && h < 20; };
export function henPos(state, cx, cy, i, tiles, minutes = state.minutes) {
  const w = state.world, t = minutes + (hashString(`${cx},${cy},${i}`) % 100) / 100 * HEN_LEG, L = Math.floor(t / HEN_LEG), f = t / HEN_LEG - L;
  const spot = l => { if (!tiles?.length) return { x: cx + 0.5, y: cy + 1.1 }; const h = hashString(`hen${cx},${cy},${i},${l}`), k = tiles[h % tiles.length]; return { x: k % w.w + 0.25 + ((h >> 8) % 50) / 100, y: Math.floor(k / w.w) + 0.45 + ((h >> 16) % 45) / 100 }; };
  const a = spot(L - 1), b = spot(L), dx = b.x - a.x, dy = b.y - a.y, d = Math.abs(dx) + Math.abs(dy);
  let x = b.x, y = b.y, walking = false, prog = 0, face = dx > 0.05 ? 1 : dx < -0.05 ? -1 : (hashString(`f${cx},${cy},${i},${L}`) % 2 ? 1 : -1);
  if (f < HEN_WALK && d > 0.05) { prog = f / HEN_WALK * d; walking = true; if (prog < Math.abs(dx)) { x = a.x + Math.sign(dx) * prog; y = a.y; } else { x = b.x; y = a.y + Math.sign(dy) * (prog - Math.abs(dx)); } }
  const step = Math.floor(prog * 6) % 2, peck = !walking && hashString(`p${cx},${cy},${i},${L}`) % 3 !== 0 && Math.floor(t * 0.6) % 3 === 0;
  return { x, y, face, walking, frame: walking ? step : peck ? 2 : 0, bob: walking ? step : 0 };
}
// Build 327: a hen picked up and carried, to another coop (her look kept on the item, as its level)
export function pickHen(state, x, y, i, atCoop = false) {   // atCoop: from the coop's panel, by the coop (roosting or not)
  const o = tileAt(state.world, x, y)?.obj, hen = o?.kind === 'coop' && o.hens[i]; if (!hen) return fail('');
  if (atCoop) { if (!inReach(state, x, y)) return fail('Too far'); }
  else { if (!hensOut(state)) return fail('She is roosting in the coop'); const p = henPos(state, x, y, i, roamOf(state).get(y * state.world.w + x) || []); if (Math.hypot(p.x - state.player.x, p.y - state.player.y) > CONFIG.player.reach + 0.6) return fail('Too far'); }
  if (addItem(state.inventory, { kind: 'hen', level: hen.look || 0, qty: 1 })) return fail('No pocket free');
  o.hens.splice(i, 1); return { ok: true, msg: '', float: 'Picked her up' };
}
// The night: each hen eats a grain from the nearest feeder with some, and the ones with room lay its egg while the nest box has room
export function henNight(state) {
  let laid = 0, hungry = 0, cramped = 0, full = 0;
  for (const { x, y, t } of coopTiles(state)) {
    const o = t.obj, happy = happyHens(state, x, y, o), src = sources(state, x, y, o);
    o.hens.forEach((_, i) => {
      const list = src.find(l => l.length), g = list?.[0]; if (!g) { hungry++; return; }
      g.qty--; if (!g.qty) list.shift();
      if (i >= happy) { cramped++; return; }
      if (eggsIn(o) >= H().nestHolds) { full++; return; }
      addPile(o.eggs, g, 1); laid++;
    });
  }
  return laid || hungry || cramped || full ? { laid, hungry, cramped, full } : null;
}

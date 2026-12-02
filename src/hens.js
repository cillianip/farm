// The hens (Build 316, the first slice of livestock). A coop stands on open grass and houses up to `perCoop` hens; it has
// a trough of grain and a nest box. Each night every hen eats one grain from the trough and, if she has room to roam,
// lays one egg named for what she ate (corn-fed, wheat-fed): an egg sells for `eggMult` times that grain, stars and all.
// Room to roam is the open grass within `radius` of the coop (no beds, no machines), `room` tiles a hen; coops close
// together share it, the first one claiming a tile. A hen without room eats and lays nothing. Grain comes by hand or by
// belt (the coop is the end of a belt), and eggs go out onto a belt beside the coop that leads away. Hens never die.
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
export const newCoop = () => ({ kind: 'coop', hens: [], feed: [], eggs: [] });
export const feedIn = o => sum(o?.feed);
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
export function coopView(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'coop') return null;
  const n = o.hens.length, room = roomAt(state, x, y), happy = happyHens(state, x, y, o), feed = feedIn(o);
  return { hens: n, room, happy, need: n * H().room, feed, eggs: eggsIn(o), nights: n ? Math.floor(feed / n) : null };
}
// by hand: grain into the trough, a hen into the coop, the eggs into your pockets
export function feedCoop(state, slotIndex, x, y, n = Infinity) {
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'coop') return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  if (!henFood(state, it)) return fail('Hens eat grain: corn, wheat, barley and what is bred from them');
  const room = H().feedHolds - feedIn(o); if (room <= 0) return fail('The trough is full');
  const take = Math.min(n, it.qty, room); addPile(o.feed, it, take); removeFromSlot(state.inventory, slotIndex, take);
  return { ok: true, msg: o.hens.length ? '' : 'Grain in. Hens come from the catalogue', float: `+${take} grain` };
}
export function addHen(state, slotIndex, x, y) {
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'coop' || it?.kind !== 'hen') return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  if (o.hens.length >= H().perCoop) return fail(`A coop houses ${H().perCoop} hens`);
  removeFromSlot(state.inventory, slotIndex, 1); o.hens.push({ look: henLook(x, y, (o.born = (o.born || 0) + 1)) });
  const happy = happyHens(state, x, y, o);
  return { ok: true, msg: happy < o.hens.length ? `Not enough room to roam for ${o.hens.length} hens: clear the grass around the coop` : feedIn(o) ? '' : 'She needs grain in the trough', float: 'A hen moves in' };
}
export function takeEggs(state, x, y) {
  const o = tileAt(state.world, x, y)?.obj; if (o?.kind !== 'coop') return fail('');
  if (!inReach(state, x, y)) return fail('Too far');
  if (!eggsIn(o)) return fail(o.hens.length ? 'No eggs yet: hens lay in the night' : 'No hens yet: they come from the catalogue');
  let got = 0; for (const e of o.eggs) { const left = addItem(state.inventory, { kind: 'egg', species: e.species, q: e.q || 0, qty: e.qty }); got += e.qty - left; e.qty = left; }
  o.eggs = o.eggs.filter(e => e.qty > 0);
  return got ? { ok: true, msg: '', float: `+${got} ${got === 1 ? 'egg' : 'eggs'}` } : fail('No room in your pockets');
}
// off a belt: the grain the trough has room for; anything else waits on the belt
export function coopTake(state, o, load) {
  let moved = 0; o.feed = o.feed || [];
  for (let i = 0; i < load.length; i++) { const it = load[i]; if (!henFood(state, { kind: 'crop', ...it })) continue; const room = H().feedHolds - feedIn(o); if (room <= 0) break;
    const take = Math.min(room, it.qty); addPile(o.feed, it, take); it.qty -= take; moved += take; if (!it.qty) { load.splice(i, 1); i--; } }
  return moved;
}
// The night: each hen eats a grain, and the ones with room lay its egg while the nest box has room
export function henNight(state) {
  let laid = 0, hungry = 0, cramped = 0, full = 0;
  for (const { x, y, t } of coopTiles(state)) {
    const o = t.obj, happy = happyHens(state, x, y, o);
    o.hens.forEach((_, i) => {
      const g = o.feed[0]; if (!g) { hungry++; return; }
      g.qty--; if (!g.qty) o.feed.shift();
      if (i >= happy) { cramped++; return; }
      if (eggsIn(o) >= H().nestHolds) { full++; return; }
      addPile(o.eggs, g, 1); laid++;
    });
  }
  return laid || hungry || cramped || full ? { laid, hungry, cramped, full } : null;
}

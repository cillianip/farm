// Shelf life and cold (Build 252). Whole crops, dried, ground and sealed things keep for ever; what is cooked or cut goes
// off. A thing that does carries `made`, the minute it was made: its age is the clock less that, so it ages wherever it
// is (pockets, chests, crates) without anything having to tick. Cold storage moves `made` along instead: all the way in a
// freezer, part of it in a fridge. Frozen things carry `fz`, the minute they will have thawed if they come out now.
// Shaped dough in a fridge goes on rising, slowly, and tastes better for the hours it has been there.
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { makeInventory } from './items.js';
import { objTiles, chestTiles, machinePowered, moveSome } from './sim.js';
import { riseRate } from './bakery.js';

const K = () => CONFIG.kitchen, DAY = 1440;
const fail = msg => ({ ok: false, msg });
// how long it keeps, or null for what keeps for ever: {fresh, spoil} in days, fridge: how fast it ages in one
export const keepOf = it => (it?.kind === 'dish' || it?.kind === 'slice') && it.dish === 'cheese' ? null : keepOf0(it);   // Build 808 (Cillian: it goes mouldy and it ages: contradicting): a cheese has one clock, the shelf's. Off the shelf it keeps
const keepOf0 = it => it?.kind === 'layer' || it?.kind === 'icing' || it?.kind === 'cake' ? K().keep[it.kind] : it?.kind === 'slice' ? K().keep.slice : it?.kind === 'chopped' ? K().keep.chopped : it?.kind === 'meat' ? (it.product === 'bones' || it.product === 'beefbones' ? null : K().keep.meat) :   /* Build 643: bones keep for ever. Cillian */ it?.kind === 'milk' ? K().keep.milk : it?.kind === 'butter' ? K().keep.butter : it?.kind === 'dish' || it?.kind === 'loose' ? K().keep[it.dish] || null : null;
export const ageOf = (it, now) => it?.made == null ? 0 : Math.max(0, now - it.made) / DAY;   // in days
// 1 fresh, falling to 0 as it spoils: the share of its price it still fetches, like a crop past ripe
export function freshness(it, now) { const P = keepOf(it); if (!P) return 1; const a = ageOf(it, now); return a <= P.fresh ? 1 : Math.max(0, 1 - (a - P.fresh) / (P.spoil - P.fresh)); }
export const isPoor = it => (it?.kind === 'dish' || it?.kind === 'loose') && it.grade === 0;   // Build 258: nobody buys it
export const isSpoiled = (it, now) => !!keepOf(it) && freshness(it, now) <= 0;
export const isFrozen = (it, now) => !!it?.fz && it.fz > now;
export const freshWord = (f, it = null) => f >= 1 ? 'Fresh' : f > 0.6 ? 'Past its best' : f > 0 ? (it?.kind === 'meat' ? 'Going off' : 'Stale') : it?.kind === 'meat' ? 'Gone off' : 'Mouldy';   // Build 357: raw chicken goes off, it doesn't go mouldy
export const eachNow = (it, now) => Math.round((it.each || 0) * freshness(it, now) * 100) / 100;
const hrs = d => { const h = Math.max(1, Math.round(d * 24)); return h < 36 ? `${h} h` : `${Math.round(h / 24)} days`; };
// one line for its card: how it stands and how long that lasts
export function freshNote(it, now) {
  const P = keepOf(it); if (isFrozen(it, now)) return `Frozen. Out of the freezer it thaws in about ${Math.max(1, Math.round((it.fz - now) / 60))} h.`; if (!P) return '';
  const a = ageOf(it, now), f = freshness(it, now); return f >= 1 ? `Fresh for another ${hrs(P.fresh - a)}` : f > 0 ? `${freshWord(f, it)}: ${Math.round(f * 100)}% of its price, ${it.kind === 'meat' ? 'off' : 'mouldy'} in ${hrs(P.spoil - a)}` : `${freshWord(0, it)}: only the compost wants it`;
}
// for the bar on its slot: {f, frozen}, or null for what keeps
export const freshLook = (it, now) => isFrozen(it, now) ? { f: 1, frozen: true } : keepOf(it) ? { f: freshness(it, now), frozen: false } : null;

// ---------- the fridge and the freezer ----------
export const COLD = ['fridge', 'freezer'];
export const coldTiles = state => COLD.flatMap(k => objTiles(state, k));
export const coldInv = kind => ({ ...makeInventory(K()[kind].slots) });
export const coldTakes = it => it?.kind === 'layer' || it?.kind === 'cake' || it?.kind === 'icing' || it?.kind === 'meat' || it?.kind === 'milk' || it?.kind === 'butter' || it?.kind === 'dish' || it?.kind === 'loose' || it?.kind === 'slice' || it?.kind === 'chopped' || it?.kind === 'tray';
export const coldCount = o => (o?.slots || []).filter(Boolean).length;
export const coldOn = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; return !!o && !o.off && machinePowered(state, x, y); };
export function intoCold(state, x, y, slotIndex, n = Infinity) {
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (!COLD.includes(o?.kind) || !it) return fail(''); if (!coldTakes(it)) return fail('For cooked food, bread, trays of dough and meat: raw crops keep as they are');
  if (isSpoiled(it, state.minutes)) return fail('It has gone mouldy: that is for the compost');
  const r = moveSome(state, state.inventory, slotIndex, o, n); return r.ok ? { ok: true, msg: '', float: `+${r.moved}` } : fail(o.kind === 'fridge' ? 'The fridge is full' : 'The freezer is full');
}
export function outOfCold(state, x, y, i, n = Infinity) { const o = tileAt(state.world, x, y)?.obj; if (!COLD.includes(o?.kind)) return fail(''); return moveSome(state, o, i, state.inventory, n); }
export const coldRise = d => riseRate(d) * K().fridge.rise;   // % a minute
export function coldTick(state, dtMinutes) {
  for (const { x, y, t } of coldTiles(state)) {
    const o = t.obj; if (!coldOn(state, x, y)) continue; const C = K()[o.kind];
    for (const it of o.slots) { if (!it) continue;
      if (o.kind === 'freezer') { if (it.made != null) it.made += dtMinutes; it.fz = state.minutes + C.thaw; continue; }
      if (it.made != null) it.made += dtMinutes * (1 - (keepOf(it)?.fridge ?? 1));
      const d = it.dough; if (d?.yeast && (d.knead || 0) >= 100 && !isFrozen(it, state.minutes)) { d.proof = Math.min(150, (d.proof || 0) + coldRise(d) * dtMinutes); d.riseMins = (d.riseMins || 0) + dtMinutes; d.cold = (d.cold || 0) + dtMinutes; }
      else if (d?.shape === 'pastry' && !isFrozen(it, state.minutes)) d.rest = (d.rest || 0) + dtMinutes; }   // Build 301: pastry rests in the cold before it is filled
  }
  if (Math.floor((state.minutes - dtMinutes) / 60) !== Math.floor(state.minutes / 60)) for (const slots of [state.inventory.slots, state.chest.slots, ...chestTiles(state).map(c => c.t.obj.slots), ...objTiles(state, 'fridge').map(c => c.t.obj.slots)]) for (const it of slots) if (it?.fz && it.fz <= state.minutes) delete it.fz;   // thawed: it stacks with the rest again
}
// a save from before: what would go off starts fresh now
export function stampOld(state) {
  const now = state.minutes || 0, walk = v => { if (!v || typeof v !== 'object') return; if (Array.isArray(v)) { v.forEach(walk); return; } if (v.kind === 'meat' || v.kind === 'milk' || v.kind === 'butter' || (typeof v.product === 'string' && (v.product.startsWith('m:') || v.product === 'milk') && v.species != null)) { if (v.made == null) v.made = now; return; } if (v.kind === 'dish' || v.kind === 'slice' || v.kind === 'chopped') { if (keepOf(v) && v.made == null) v.made = now; return; } if (v.dish && v.bags != null && v.made == null) v.made = now; if (v.kind === 'cutboard' && v.bread && v.bread.made == null) v.bread.made = now; for (const k in v) if (v[k] && typeof v[k] === 'object') walk(v[k]); };
  walk(state.inventory); walk(state.chest); walk(state.barrow); walk(state.hcart); walk(state.carrying); walk(state.carriedThing); walk(state.carriedChest); for (const t of state.world.tiles) if (t?.obj) walk(t.obj);
}

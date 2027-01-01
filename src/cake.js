// Cakes, part one (Build 834): batter and icing in the mixing bowl, layers out of the oven. A mix is its own thing on the
// bowl (`o.mix`), so a dough and a cake never meet. Everything in it keeps what it is worth (`raw`) and how much of that the
// grade multiplies (`gain`), so the cake it ends up on can be priced whole when it is sold.
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { addItem, removeFromSlot, hasRoom } from './items.js';
import { isSpoiled } from './cold.js';
import { sugAdd, sugarLift, sugFirst, spoonWorth, grabSugar, giveSugar } from './sugar.js';
import { gradeFor, gainOn, pilePrice, ingItem, ingPile, addPile, GRADES } from './kitchen.js';
import { flourItem, flourTint, mixTint, ovenHeat, bakeScore } from './bakery.js';
import { WILD_NAMES } from './genetics.js';

const C = () => CONFIG.kitchen.cake, fail = msg => ({ ok: false, msg }), r2 = v => Math.round(v * 100) / 100;
const sum = list => (list || []).reduce((a, it) => a + it.qty, 0), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const bowlAt = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; return o?.kind === 'bowl' ? o : null; };
const has = (list, k) => (list || []).reduce((a, it) => a + (it[k] ? it.qty : 0), 0);
// nothing of this shows until the rung is open, and no rung opens it yet
export const cakesOpen = state => !!state.kitchen?.rungs?.cake;
export const tinsOwned = state => !!state.kitchen?.tins;
export const MIXES = { batter: { name: 'Cake', word: 'batter' }, icing: { name: 'Icing', word: 'icing' } };
export const mixIn = o => o?.mix ? sum(o.mix.flour) + sum(o.mix.extra) + (o.mix.sugar || 0) : 0;
export const layersOf = m => Math.min(C().tins.holds, Math.floor(sum(m?.flour) / C().perLayer));

// ---------- colours ----------
// what a crop dyes icing: the basic ones by hand, a bred one as its parents do when they agree
export function dyeOf(state, sp, depth = 0) {
  if (!sp || depth > 20) return null; const plain = sp.name?.replace(/^Wild /, '').replace(/ \(sterile\)$/, ''), key = Object.keys(WILD_NAMES).find(k => WILD_NAMES[k] === plain) || sp.base; if (C().dyes[key]) return C().dyes[key];
  const ps = (sp.parents || []).map(id => dyeOf(state, state.species[id], depth + 1)); return ps.length && ps[0] && ps.every(d => d === ps[0]) ? ps[0] : null;
}
// the colour an icing comes out: cream till there is a crop a block in it; a lot of blueberry goes from lilac to purple
export function icingColour(state, m) {
  const d = (m?.extra || []).filter(it => it.species && !it.butter && !it.milk), n = sum(d), b = has(m?.extra, 'butter'); if (!n || n < b) return 'cream';
  const c = dyeOf(state, state.species[d[0].species]); return c === 'lilac' && n >= 2 * b ? 'purple' : c || 'cream';
}
export const icingHue = k => C().colours[k] || C().colours.cream;

// ---------- how good it is ----------
const band = (v, [lo, hi], slope) => v < lo ? clamp(1 - slope * (lo - v) / lo, 0.1) : v > hi ? clamp(1 - slope * (v - hi) / Math.max(1, hi), 0.1) : 1;
// what it holds against what it wants: for a batter by the flour, for an icing by the butter
export function mixWants(m) {
  const B = C()[m.type], by = m.type === 'batter' ? sum(m.flour) : has(m.extra, 'butter'), have = { egg: has(m.extra, 'egg'), butter: has(m.extra, 'butter'), sugar: m.sugar || 0, milk: has(m.extra, 'milk') };
  return Object.entries(B.wants).map(([k, r]) => { const lo = Math.ceil(r[0] * by - 1e-9), hi = Math.max(lo, Math.floor(r[1] * by + 1e-9)); return { k, name: { egg: 'Eggs', butter: 'Butter', sugar: 'Sugar', milk: 'Milk' }[k], have: have[k], lo, hi, good: by ? band(have[k], [lo, hi], 1.1) : 0, ok: by > 0 && have[k] >= lo && have[k] <= hi }; });
}
export function judgeMix(state, m) {
  const batter = m.type === 'batter', wants = mixWants(m), all = [...(m.flour || []), ...(m.extra || [])], n = sum(all), sugs = sugFirst(m.sugs, m.sugar || 0), inOven = (m.baked || 0) > 0;
  const mix = wants.reduce((a, w) => a * w.good, 1), bake = inOven ? bakeScore(m.baked) : 1, heat = inOven && m.bakeMins ? clamp(1 - 0.15 * Math.abs(m.heatMins / m.bakeMins - C().heat), 0.6) : 1, craft = mix * bake * heat;
  const stars = n ? all.reduce((a, it) => a + (it.q || 0) * it.qty, 0) / n / 3 : 0, score = n ? Math.min(1, 0.33 + 0.53 * craft + 0.1 * stars + sugarLift(m.sugs, m.sugar || 0, n)) : 0, grade = gradeFor(score, stars);
  const priced = [...all.map(it => [pilePrice(state, it), it.qty]), ...sugs.map(p => [spoonWorth(state, p), p.qty])], raw = r2(priced.reduce((a, [p, q]) => a + p * q, 0)), gain = r2(priced.reduce((a, [p, q]) => a + gainOn(p) * q, 0));
  const makes = batter ? layersOf(m) : has(m.extra, 'butter') * C().icing.perButter, colour = batter ? null : icingColour(state, m);
  return { wants, mix, bake, heat, craft, stars, score, grade, mult: C().mults[grade], raw, gain, makes, colour, name: batter ? batterName(state, m) : `${icingHue(colour).name} icing`, note: mixNote(m, wants, { bake, heat, inOven, grade }), n };
}
export const cakeWorth = (raw, gain, grade) => { const m = C().mults[grade]; return r2(m < 1 ? raw * m : raw + (m - 1) * gain); };   // as cookedWorth, for a pile already added up
const batterName = (state, m) => { const f = [...(m.flour || [])].sort((a, b) => b.qty - a.qty)[0]; return f ? `${state.species[f.species]?.name || '?'} cake` : 'Cake'; };
function mixNote(m, wants, { bake, heat, inOven, grade }) {
  if (m.type === 'batter' ? !sum(m.flour) : !has(m.extra, 'butter')) return m.type === 'batter' ? 'Flour first.' : 'Butter first.'; if ((m.baked || 0) >= 100) return 'Burnt black.';
  if (inOven && bake < 1) return m.baked < CONFIG.kitchen.oven.window[0] ? 'Still wet in the middle: longer in the oven.' : 'Too dark: out sooner.'; if (inOven && heat < 0.95) return m.heatMins / m.bakeMins > C().heat ? 'The oven was too hot for it.' : 'The oven was too cool for it.';
  const w = [...wants].filter(w => !w.ok).sort((a, b) => a.good - b.good)[0]; if (w) return w.have < w.lo ? `It wants more ${w.name.toLowerCase()}.` : `Too much ${w.name.toLowerCase()}.`;
  return grade >= 4 ? 'As good as it gets.' : grade === 3 ? 'Just right. More stars in it would make it Excellent.' : 'Just right. Starred things in it would lift it.';
}

// ---------- the bowl ----------
const free = o => !(o.knead > 0) && !sum(o.flour);
export function setMix(state, x, y, type) {   // null: back to dough
  const o = bowlAt(state, x, y); if (!o || (type && !MIXES[type])) return fail(''); if ((o.mix?.type || null) === type) return { ok: true, msg: '' }; if (!cakesOpen(state)) return fail('');
  if (type && !free(o)) return fail('There is dough in the bowl'); if (mixIn(o)) return fail('Take out what is in the bowl first'); if (type) o.mix = { type }; else delete o.mix; return { ok: true, msg: '' };
}
export const mixTakes = (state, o, it) => {
  const m = o?.mix; if (!m || !it || (m.stir || 0) >= 100) return false; if (it.kind === 'sugar' || it.kind === 'butter' || it.kind === 'milk') return true;
  return m.type === 'batter' ? it.kind === 'flour' || it.kind === 'egg' : it.kind === 'crop' && !!dyeOf(state, state.species[it.species]);
};
export function addToMix(state, x, y, slotIndex, n = 1) {
  const o = bowlAt(state, x, y), m = o?.mix, it = state.inventory.slots[slotIndex]; if (!m || !it) return fail(''); if (m.stir >= 100) return fail('It is mixed: what is in stays in'); if (isSpoiled(it, state.minutes)) return fail('It has gone off: that is for the compost');
  if (!mixTakes(state, o, it)) return fail(m.type === 'batter' ? 'Flour, eggs, butter, sugar or milk' : it.kind === 'crop' ? 'That one gives no colour: root, saffron, carrot, spinach or blueberry do' : 'Butter, sugar, milk, or a crop for its colour');
  if (it.kind === 'sugar') return addMixSugar(state, x, y, it);
  if (it.kind === 'flour') { const k = Math.min(n, it.qty, C().batter.flour - sum(m.flour)); if (k <= 0) return fail(`${C().batter.flour} flour fills every tin`); addPile(m.flour = m.flour || [], { species: it.species, q: it.q || 0, qty: k }, state.minutes); removeFromSlot(state.inventory, slotIndex, k); return { ok: true, msg: '', float: `+${k} flour` }; }
  if (it.kind === 'crop') { const d = (m.extra || []).find(p => !p.butter && !p.milk), c = dyeOf(state, state.species[it.species]); if (d && dyeOf(state, state.species[d.species]) !== c) return fail('One colour to a bowl'); }
  const k = Math.min(n, it.qty, C().extra - sum(m.extra)); if (k <= 0) return fail('The bowl is full'); addPile(m.extra = m.extra || [], it.kind === 'crop' ? { species: it.species, q: it.q || 0, qty: k } : ingPile(it, k), state.minutes); removeFromSlot(state.inventory, slotIndex, k); return { ok: true, msg: '', float: `+${k}` };
}
export function addMixSugar(state, x, y, want = null) {
  const m = bowlAt(state, x, y)?.mix; if (!m) return fail(''); if (m.stir >= 100) return fail('It is mixed: what is in stays in'); if ((m.sugar || 0) >= C().sugarMax) return fail('Plenty in'); const it = grabSugar(state, want); if (!it) return fail('No sugar: the sugar works makes it from root crops');
  sugAdd(m, 'sugs', it, 1); m.sugar = (m.sugar || 0) + 1; return { ok: true, msg: '' };
}
export function takeFromMix(state, x, y, part, i = 0) {
  const m = bowlAt(state, x, y)?.mix; if (!m) return fail(''); if (m.stir >= 100) return fail('It is mixed: what is in stays in');
  if (part === 'sugar') return m.sugar && giveSugar(state, m, 'sugar', 'sugs', 1) ? { ok: true, msg: '' } : fail(m.sugar ? 'No pocket free' : '');
  const p = ['flour', 'extra'].includes(part) && m[part]?.[i]; if (!p) return fail(''); const left = addItem(state.inventory, part === 'flour' ? flourItem(state, p) : ingItem(state, p)); if (left === p.qty) return fail('No pocket free'); if (left) p.qty = left; else m[part].splice(i, 1); return { ok: true, msg: '' };
}
export function stirMix(state, x, y) {
  const m = bowlAt(state, x, y)?.mix; if (!m) return fail(''); if (m.stir >= 100) return fail('Mixed smooth');
  if (m.type === 'batter') { if (sum(m.flour) < C().perLayer) return fail(`${C().perLayer} flour a layer at least`); } else if (!has(m.extra, 'butter')) return fail('Butter first');
  const w = mixWants(m).find(w => w.lo > 0 && !w.have); if (w) return fail(`No ${w.name.toLowerCase()} in it yet`);
  m.stir = Math.min(100, (m.stir || 0) + 100 / C().strokes); return { ok: true, msg: m.stir >= 100 ? (m.type === 'batter' ? 'Smooth batter: pour it into the tins' : 'Smooth icing: scoop it out') : '' };
}
// out of the bowl: batter into tins for the oven, icing into tubs
export function mixOut(state, x, y) {
  const o = bowlAt(state, x, y), m = o?.mix; if (!m) return fail(''); if (!(m.stir >= 100)) return fail('Mix it first'); const J = judgeMix(state, m);
  let it; if (m.type === 'batter') { if (!tinsOwned(state)) return fail('No cake tins: order a set at the Kitchen supplies sign'); const { type, stir, ...d } = m; it = { kind: 'caketin', name: J.name, cake: { type: 'batter', ...d, layers: J.makes }, tint: mixTint(state, m.flour), qty: 1 }; }
  else it = { kind: 'icing', colour: J.colour, name: J.name, grade: J.grade, raw: r2(J.raw / J.makes), gain: r2(J.gain / J.makes), sc: r2(J.score), st: r2(J.stars), made: state.minutes, qty: J.makes };
  if (!hasRoom(state.inventory, it)) return fail('No pocket free'); addItem(state.inventory, it); o.mix = { type: m.type }; return { ok: true, msg: m.type === 'batter' ? `${J.makes} ${J.makes === 1 ? 'tin' : 'tins'} filled: into the oven` : '', float: m.type === 'batter' ? 'Into the tins' : `${J.makes} icing` };
}
export function emptyMix(state, x, y) { const o = bowlAt(state, x, y); if (!mixIn(o)) return fail(''); const it = { kind: 'withered', qty: Math.max(1, Math.ceil((sum(o.mix.flour) + sum(o.mix.extra)) / 4)) }; if (!hasRoom(state.inventory, it)) return fail('No pocket free'); addItem(state.inventory, it); o.mix = { type: o.mix.type }; return { ok: true, msg: 'Thrown out: it will do for the compost' }; }

// ---------- the oven ----------
export const isCakeTray = d => d?.type === 'batter';
export function tinIn(state, x, y, slotIndex) {
  const o = tileAt(state.world, x, y)?.obj, it = state.inventory.slots[slotIndex]; if (o?.kind !== 'oven' || it?.kind !== 'caketin') return fail(''); if (o.burnt) return fail('Scrape it out first'); if (o.tray || o.ready) return fail(o.ready ? 'Bag what is in it first' : 'There is a tray in it');
  o.tray = { ...it.cake, baked: 0, bakeMins: 0, heatMins: 0 }; removeFromSlot(state.inventory, slotIndex, 1); return { ok: true, msg: '', float: 'In the oven' };
}
export function tinOut(state, o) { const { baked, bakeMins, heatMins, ...d } = o.tray; if (addItem(state.inventory, { kind: 'caketin', name: judgeMix(state, d).name, cake: d, tint: mixTint(state, d.flour), qty: 1 })) return fail('No pocket free'); o.tray = null; return { ok: true, msg: '' }; }
export function layersOut(state, o) {   // with no pocket free the heat still goes off, so nothing burns while you make room
  const d = o.tray, J = judgeMix(state, d), n = d.layers, k = clamp(d.baked / 100), [h, s, l] = mixTint(state, d.flour), it = { kind: 'layer', name: J.name, grade: J.grade, raw: r2(J.raw / n), gain: r2(J.gain / n), sc: r2(J.score), st: r2(J.stars), tint: [Math.max(20, h - 6 * k), Math.min(0.8, s + 0.18 * k), Math.max(0.25, l - 0.24 * k)].map(r2), made: state.minutes, qty: n };
  o.heat = 0; state.lineRev = (state.lineRev || 0) + 1; if (!hasRoom(state.inventory, it)) return { ok: true, msg: 'No pocket free: the heat is off, so they can wait in there' };
  addItem(state.inventory, it); o.tray = null; return { ok: true, msg: `${GRADES[J.grade].word} ${J.name}: ${n} ${n === 1 ? 'layer' : 'layers'}` };
}

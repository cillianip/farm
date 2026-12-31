// Build 436: cheese. The cheese vat stands on the kitchen floor, on the power line. Fill it with milk and a pinch of salt (and
// up to `adds` crops stirred in: herbs, a chilli, saffron), warm it and stop it in the green (how well it sets is its grade),
// let it set, then stir the curd (Build 555: it was cut; the count is still `cuts` in a save): a few stirs leave big curds and
// a soft cheese, many a hard one (its firmness, 0 to 1). Drained
// into the mould it is a wheel. On a shelf in the cave a wheel ages and grows dearer, up to its best (a soft cheese in a few
// days, a hard one in a couple of weeks), slowly less after; now and then one turns blue. Off the shelf it is food: the van
// and the shop take it, worth what it had aged to, and it keeps for good (Build 808: only the shelf changes it).
import { masteryMult, masteryTier } from './ladder.js';   /* Build 612: mastery */
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { addItem, removeFromSlot } from './items.js';
import { inReach, machinePowered } from './sim.js';
import { salePrice } from './economy.js';
import { isSpoiled } from './cold.js';
import { hashString } from './rng.js';
import { caveShelves, firmBand } from './cave.js';
import { noteBatch } from './kitchen.js';   // Build 821

const Q = () => CONFIG.kitchen.cheese, fail = msg => ({ ok: false, msg }), r2 = v => Math.round(v * 100) / 100, sum = l => (l || []).reduce((a, it) => a + it.qty, 0);
const vatAt = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; return o?.kind === 'cheesevat' ? o : null; };
export const vatMilk = o => sum(o?.milk);
// where it is: filling, warming, setting, ready to cut (worked out from the clock, so it runs while you are away)
export function vatPhase(state, o) { if (!o?.phase || o.phase === 'fill') return 'fill'; if (o.phase === 'warm') return 'warm'; if (o.phase === 'set') return state.minutes >= o.until ? 'cut' : 'set'; return o.phase; }
export const vatTemp = (state, o) => o?.phase === 'warm' ? Math.min(Q().overheat, (state.minutes - o.from) / Q().warmMins) : o?.temp ?? 0;
// fill: milk (never gone off), the salt, a crop stirred in
export function vatPut(state, x, y, slotIndex) {
  const o = vatAt(state, x, y), it = state.inventory.slots[slotIndex]; if (!o) return fail(''); if (!inReach(state, x, y)) return fail('Too far');
  if (vatPhase(state, o) !== 'fill') return fail('Not while it is on the go');
  if (it?.kind === 'milk') { if (isSpoiled(it, state.minutes)) return fail('It has gone off: that is for the compost'); const room = Q().holds - vatMilk(o); if (room <= 0) return fail(`The vat holds ${Q().holds} bottles`);
    const k = Math.min(room, it.qty); o.milk = o.milk || []; const h = o.milk.find(m => m.species === it.species && (m.q || 0) === (it.q || 0)); if (h) h.qty += k; else o.milk.push({ species: it.species, q: it.q || 0, qty: k }); removeFromSlot(state.inventory, slotIndex, k); return { ok: true, msg: '', float: `+${k} milk` }; }
  if (it?.kind === 'salt') { if (o.salt) return fail('It has its salt'); removeFromSlot(state.inventory, slotIndex, 1); o.salt = 1; return { ok: true, msg: '', float: 'A pinch of salt' }; }
  if (it?.kind === 'crop') { o.adds = o.adds || []; if (sum(o.adds) >= Q().adds) return fail(`Up to ${Q().adds} crops stirred in`); const h = o.adds.find(a => a.species === it.species && (a.q || 0) === (it.q || 0)); if (h) h.qty++; else o.adds.push({ species: it.species, q: it.q || 0, qty: 1 }); removeFromSlot(state.inventory, slotIndex, 1); return { ok: true, msg: '', float: `+1 ${state.species[it.species]?.name || 'crop'}` }; }
  return fail('Milk, salt, or a crop to stir in');
}
export function vatStart(state, x, y) {
  const o = vatAt(state, x, y); if (!o) return fail(''); if (vatPhase(state, o) !== 'fill') return fail('');
  if (vatMilk(o) < Q().minMilk) return fail(`At least ${Q().minMilk} bottles of milk`); if (!o.salt) return fail('A pinch of salt first (from the Kitchen supplies sign)');
  if (!machinePowered(state, x, y)) return fail('No power: the vat warms on the power line');
  o.phase = 'warm'; o.from = state.minutes; return { ok: true, msg: 'Warming: stop it in the green' };
}
// how well it set, from where you stopped the warming: the middle of the green the best
export function setGrade(temp) {
  const [a, b] = Q().green, mid = (a + b) / 2, d = Math.abs(temp - mid);
  if (temp < 0.2) return 0; if (temp >= 1) return 1; if (d <= 0.02) return 5; if (temp >= a && temp <= b) return 4; if (d <= (b - a) / 2 + 0.1) return 3; if (d <= (b - a) / 2 + 0.25) return 2; return 1;
}
export function vatStop(state, x, y) {
  const o = vatAt(state, x, y); if (!o || o.phase !== 'warm') return fail(''); const temp = vatTemp(state, o);
  o.temp = r2(temp); o.grade = setGrade(temp); o.phase = 'set'; o.until = state.minutes + Q().setMins; delete o.from;
  return { ok: true, msg: o.grade >= 4 ? 'Just right: it is setting' : temp >= 1 ? 'Too hot: it will be rubbery' : temp < 0.2 ? 'Barely warm: it hardly sets' : 'It is setting' };
}
// the warming runs over: left on, it overheats
export function vatTick(state) { for (const t of state.world.tiles) { const o = t.obj; if (o?.kind === 'cheesevat' && o.phase === 'warm' && state.minutes - o.from >= Q().warmMins * Q().overheat) { o.temp = Q().overheat; o.grade = 1; o.phase = 'set'; o.until = state.minutes + Q().setMins; delete o.from; } } }
export function vatCut(state, x, y) {
  const o = vatAt(state, x, y); if (!o) return fail(''); if (vatPhase(state, o) !== 'cut') return fail(vatPhase(state, o) === 'set' ? 'Still setting' : ''); if (!inReach(state, x, y)) return fail('Too far');
  if ((o.cuts || 0) >= Q().cuts) return fail('Stirred as far as it goes'); o.cuts = (o.cuts || 0) + 1; return { ok: true, msg: '', float: `Stir ${o.cuts}` };
}
// Build 555: stirring round the vat: the turn from one mouse angle to the next, wrapped to (-π, π], so the panel can add
// up a full circle
export const turnDelta = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d <= -Math.PI) d += 2 * Math.PI; return d; };
// Build 557 (Cillian: a ring of colour round the wheel, blended from what was stirred in): the crops' hues as a weighted
// vector mean (so red and yellow give orange, not green), their saturation and lightness averaged; an hsl string, or null
export function addsTint(state, adds) {
  const A = (adds || []).filter(a => a.qty > 0 && state.species[a.species]?.genome), tot = A.reduce((t, a) => t + a.qty, 0); if (!tot) return null;
  let x = 0, y = 0, sat = 0, lig = 0; for (const a of A) { const g = state.species[a.species].genome, w = a.qty / tot, h = (g.hue1 || 0) * Math.PI / 180; x += Math.cos(h) * w; y += Math.sin(h) * w; sat += (g.sat1 ?? 0.6) * w; lig += (g.light1 ?? 0.5) * w; }
  const hue = ((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360; return `hsl(${Math.round(hue)}, ${Math.round((0.45 + 0.45 * sat) * 100)}%, ${Math.round((0.3 + 0.3 * lig) * 100)}%)`;
}
// Build 554: the colour of a crop, for the bits stirring in the vat
export const cropTint = g => `hsl(${Math.round(g.hue1 || 0)}, ${Math.round((0.45 + 0.45 * (g.sat1 ?? 0.6)) * 100)}%, ${Math.round((0.3 + 0.3 * (g.light1 ?? 0.5)) * 100)}%)`;
// firmness from the cuts: few, soft; many, hard
export const firmOf = cuts => r2(Math.max(0.05, Math.min(1, cuts / Q().cuts)));
export const firmWord = f => f < 1 / 3 ? 'Soft' : f < 2 / 3 ? 'Medium' : 'Hard';   // Build 552: soft, medium, hard
// Build 558 (Cillian: bad ingredients make a bad cheese, as in the dishes): how watery a crop is, from its genes, so a bred
// crop between a chilli and a cabbage lands between them: its size past 0.3, in full for a gourd or a vine (melon, cabbage,
// cucumber, a big pumpkin), half for the rest (a carrot or an apple hardly at all). 0 is fine in cheese, 1 ruins it
export const wateriness = g => Math.max(0, Math.min(1, ((g?.size ?? 0.3) - 0.3) / 0.5)) * (g?.family === 'gourd' || g?.family === 'vine' ? 1 : 0.5);
export const addsWatery = (state, adds) => (adds || []).reduce((m, a) => Math.max(m, wateriness(state.species[a.species]?.genome)), 0);   // the worst of what went in
// a wheel's worth when fresh: its milk, by grade, and what was stirred in. A watery crop brings less (× 1 − its wateriness)
// and the wettest one drags the whole wheel down by half of it: a melon halves a wheel
function freshWorth(state, milk, grade, adds) {
  const m = milk.reduce((a, b) => a + salePrice(state, { kind: 'milk', species: b.species, q: b.q || 0, made: state.minutes }) * b.qty, 0);
  const a = (adds || []).reduce((t, b) => t + salePrice(state, { species: b.species, q: b.q || 0 }) * b.qty * (1 - wateriness(state.species[b.species]?.genome)), 0);
  return r2((m * Q().mult + a * Q().addValue) * Q().grade[grade ?? 2] * (1 - Q().wateryCut * addsWatery(state, adds)));
}
// Build 821: what Statistics knows of your cheese: made by grade and firmness, turned blue, the oldest and the dearest, wedges eaten
export const cheeseStats = state => state.stats.cheese || (state.stats.cheese = {});
export const bestWheel = (state, w) => { const C = cheeseStats(state); if (!(C.best?.each >= w.each)) C.best = { name: w.name, each: w.each }; if ((w.aged || 0) > (C.oldest || 0)) C.oldest = w.aged; };
export function vatDrain(state, x, y) {
  const o = vatAt(state, x, y); if (!o) return fail(''); if (vatPhase(state, o) !== 'cut') return fail(''); if (!(o.cuts > 0)) return fail('Stir the curd first: a little for a soft cheese, a lot for a hard one');
  const lead = [...o.milk].sort((a, b) => b.qty - a.qty)[0], firm = firmOf(o.cuts), adds = (o.adds || []).map(a => state.species[a.species]?.name).filter(Boolean);
  const no = (state.cheeseNo = (state.cheeseNo || 0) + 1), base = freshWorth(state, o.milk, o.grade, o.adds);
  const name = `${addsWatery(state, o.adds) >= Q().wateryWord ? 'Watery ' : ''}${adds.length ? adds.join(' & ') + ' ' : ''}${state.species[lead.species]?.name || 'Grain'}-fed ${firmWord(firm)} Cheese`;   // Build 558: a wet one is called so
  const ring = addsTint(state, o.adds);   // Build 557: the ring of colour round the wheel, blended from what was stirred in
  const mb = r2(base * masteryMult(state, 'cheese'));   // Build 612: mastery, on the base the ageing multiplies
  const wheel = { kind: 'dish', dish: 'cheese', name, grade: o.grade, firm, base: mb, each: mb, raw: base, mt: masteryTier(state, 'cheese'), aged: 0, no, species: lead.species, q: lead.q || 0, made: state.minutes, colours: [[46, 0.7, 0.55 + 0.25 * (1 - firm)]], ...(ring ? { ring } : {}), qty: 1 };
  if (addItem(state.inventory, wheel)) return fail('Pockets full');
  { const C = cheeseStats(state); C.made = C.made || [0, 0, 0, 0, 0, 0]; C.made[o.grade ?? 2]++; C.firm = C.firm || [0, 0, 0]; C.firm[['soft', 'medium', 'hard'].indexOf(firmBand(firm))]++; bestWheel(state, wheel); noteBatch(state, { name, grade: o.grade ?? 2, each: base }, 1, null, null, false, 'cheese'); }
  Object.assign(o, { milk: [], salt: 0, adds: [], phase: 'fill', cuts: 0 }); delete o.grade; delete o.temp; delete o.until;
  return { ok: true, msg: '', float: `A ${firmWord(firm).toLowerCase()} wheel` };
}
// ---------- ageing ----------
// when a wheel is at its best, and how much more it is worth then: by its firmness
export const peakDays = w => Q().age.soft + (Q().age.hard - Q().age.soft) * (w.firm ?? 0.5);
export const peakMult = w => Q().age.softMult + (Q().age.hardMult - Q().age.softMult) * (w.firm ?? 0.5);
export const wheelDays = (state, w) => (w.aged || 0) + (w.shelvedAt != null ? (state.minutes - w.shelvedAt) / 1440 : 0);
export function ageMult(w, days) { const P = peakDays(w), M = peakMult(w); if (days <= P) return 1 + (M - 1) * (days / P); return Math.max(M * Q().age.floor, M * (1 - Q().age.fall * (days - P))); }
export const wheelWorth = (state, w) => r2((w.base ?? w.each ?? 0) * ageMult(w, wheelDays(state, w)) * (w.blue ? Q().blue.mult : 1));
export function wheelAgeWords(state, w) { const d = wheelDays(state, w), P = peakDays(w); return `${Math.floor(d)} ${Math.floor(d) === 1 ? 'day' : 'days'}${d >= P - 0.05 ? d > P + 1 ? ' · past its best' : ' · at its best' : ` · best in ${Math.ceil(P - d)}`}`; }
// off the shelf: what it had aged to becomes its price
export function wheelOff(state, w) { const d = wheelDays(state, w), out = { ...w, aged: r2(d), each: wheelWorth(state, w), made: state.minutes }; delete out.shelvedAt; out.name = `${(w.name || 'Cheese').replace(/ \((young|mature|at its best|vintage|ripe)\)$/, '')}${d >= 1 ? ` (${d >= peakDays(w) * 1.25 ? 'vintage' : d >= peakDays(w) * 0.8 ? 'at its best' : 'young'})` : ''}`; if (w.blue && !/^Blue /.test(out.name)) out.name = 'Blue ' + out.name; out.stamp = (String(state.player?.name || '').trim()[0] || 'F').toUpperCase(); return out; }   /* Build 552: off the shelf it carries the farm's stamp */
// each morning, a wheel on a shelf may turn blue: more likely the longer it has aged (never a fresh soft one)
export function cheeseMorning(state) {
  let blued = 0; const B = Q().blue, day = Math.floor(state.minutes / 1440);
  for (const { o } of caveShelves(state)) for (const w of o.wheels) { if (!w || w.blue || (w.firm ?? 0) < B.minFirm) continue; const p = Math.min(B.max, B.perDay * wheelDays(state, w)); if ((hashString(`blue${w.no}:${day}`) % 10000) / 10000 < p) { w.blue = true; blued++; } }
  if (blued) { const C = cheeseStats(state); C.blued = (C.blued || 0) + blued; }
  return blued;
}

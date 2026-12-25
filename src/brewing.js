// Build 650: brewing, build one of four (the plan agreed 21 Dec: brewing after the 101). Malt is a grain dried in the dryer.
// The mash tun on the kitchen floor takes malt and water from the can and, with power, mashes them into wort over `mins`.
// The wort is poured into the copper, hops go in, and it boils: how long it boils sets the colour (pale, amber, stout), how
// much malt went in sets the strength (small beer, ale, strong ale), the hops set the bitterness word. Stopped, it is
// bottled straight from the copper: a dish the van takes. Build two: casks that condition in the cave. Build three: the
// bar buys casks, and drinking your own gives a random wander. Build four: the card, the 101 and polish.
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { addItem, removeFromSlot } from './items.js';
import { objTiles, machinePowered, inReach } from './sim.js';
import { salePrice } from './economy.js';
import { labelOf } from './kitchen.js';
import { masteryMult, masteryTier } from './ladder.js';
import { hasBrew } from './genetics.js';   // Build 661

export const isCask = it => it?.kind === 'cask';
// Build 657 (Cillian: a cask is a thing you carry, like a chest that keeps what is in it, and you get it back). An empty cask is
// `{ kind: 'cask' }`; filled, it carries the ale's fields and `bottles`; tapped or sold, it is emptied out and stays yours
export const caskFull = c => isCask(c) && !!c.bottles;
export function caskEmptyOut(c) { for (const k of Object.keys(c)) if (k !== 'kind') delete c[k]; c.qty = 1; return c; }
export const tipsyNow = state => { const e = state.effects?.tipsy; return e && e.until > state.minutes ? e.power : 0; };   // Build 652: what is on you, for the next drink to add to

const B = () => CONFIG.brew;
const fail = msg => ({ ok: false, msg });
const sum = list => (list || []).reduce((a, it) => a + it.qty, 0), r2 = v => Math.round(v * 100) / 100;
export const tunTiles = state => objTiles(state, 'mashtun');
export const copperTiles = state => objTiles(state, 'copper');
export const tunMalt = o => sum(o?.malt);
export const copperHopsIn = o => sum(o?.hops);
export const isMalt = (state, it) => it?.kind === 'product' && it.product === 'dried' && state.species[it.species]?.genome?.family === 'grain';
// Build 661: hops, or any crop bred to carry the brewing trait (it was wild hops alone, so bred hops did nothing)
export const isHops = (state, it) => it?.kind === 'crop' && hasBrew(state.species[it.species]?.genome);
// what the crop in the copper makes of the drink: the most of it names it; each counts as its worth over a wild hop's toward the bonus
export const brewCropOf = (state, o) => { const h = (o?.hops || []).slice().sort((a, b) => b.qty - a.qty)[0]; return h ? state.species[h.species] || null : null; };
const worthOf = (state, h) => { const sp = state.species[h.species]; return sp ? (sp.value || 0) * (1 + (h.q || 0) * CONFIG.fertiliser.qualityStarValue) : 0; };
export const hopWorth = (state, o) => (o?.hops || []).reduce((a, h) => a + h.qty * worthOf(state, h) / B().hops.ref, 0);   /* 662: no cap */
export const drinkKind = g => !g ? 'ale' : (g.spice || 0) >= 0.05 ? 'golden ale' : (g.heat || 0) >= B().fireHeat ? 'fire ale' : B().kinds[g.family] || 'ale';
const traitWord = sp => sp?.genome?.traits?.golden ? 'Golden ' : sp?.genome?.traits?.glowing ? 'Glowing ' : '';
const hueMix = (a, b) => { let d = b - a; if (d > 180) d -= 360; if (d < -180) d += 360; return ((a + d * 0.5) % 360 + 360) % 360; };
const at = (state, x, y, kind) => { const o = tileAt(state.world, x, y)?.obj; return o?.kind === kind ? o : null; };

// malt in by hand, water from the can
export function tunLoad(state, x, y, slotIndex, n = Infinity) {
  const o = at(state, x, y, 'mashtun'), it = state.inventory.slots[slotIndex]; if (!o) return fail('');
  if (!isMalt(state, it)) return fail('Malt goes in the tun: a grain dried in the dryer'); if (o.wort) return fail('Pour the wort into the copper first'); if (!inReach(state, x, y)) return fail('Too far');
  const room = B().tun.holds - tunMalt(o); if (room <= 0) return fail(`The tun holds ${B().tun.holds} malt`);
  const take = Math.min(n, it.qty, room); removeFromSlot(state.inventory, slotIndex, take); o.malt = o.malt || [];
  const h = o.malt.find(m => m.species === it.species && (m.q || 0) === (it.q || 0)); if (h) h.qty += take; else o.malt.push({ species: it.species, q: it.q || 0, qty: take });
  return { ok: true, msg: '', float: `+${take} malt` };
}
export function tunWater(state, x, y) {
  const o = at(state, x, y, 'mashtun'); if (!o) return fail(''); if (!inReach(state, x, y)) return fail('Too far'); if (o.wort) return fail('Pour the wort into the copper first');
  if ((o.water || 0) >= B().tun.water) return fail('Full of water'); if ((state.can?.water || 0) <= 0) return fail('The can is empty. Fill it at the well.');
  state.can.water--; o.water = (o.water || 0) + 1; return { ok: true, msg: '', float: 'Water in' };
}
// the tick: the tun mashes with power; the copper boils with power
export function brewTick(state, dtMinutes) {
  const T = B().tun;
  for (const { x, y, t } of tunTiles(state)) { const o = t.obj, ready = tunMalt(o) >= T.per && (o.water || 0) >= T.water; if (o.off || o.wort || !ready || !machinePowered(state, x, y)) { if (!ready) o.prog = 0; continue; }
    o.prog = (o.prog || 0) + dtMinutes; if (o.prog < T.mins) continue; o.prog = 0;
    const lead = o.malt.slice().sort((a, b) => b.qty - a.qty)[0]; o.wort = { species: lead.species, q: Math.min(...o.malt.map(m => m.q || 0)), units: tunMalt(o) }; o.malt = []; o.water = 0; }
  for (const { x, y, t } of copperTiles(state)) { const o = t.obj; if (o.off || !o.wort || o.done || !machinePowered(state, x, y)) continue; o.boil = (o.boil || 0) + dtMinutes; }
}
// the wort into the nearest copper with room
export function tunPour(state, x, y) {
  const o = at(state, x, y, 'mashtun'); if (!o) return fail(''); if (!o.wort) return fail('Nothing mashed yet'); if (!inReach(state, x, y)) return fail('Too far');
  const K = copperTiles(state).map(c => ({ ...c, d: Math.hypot(c.x - x, c.y - y) })).filter(c => !c.t.obj.wort).sort((a, b) => a.d - b.d)[0]; if (!K) return fail('No copper with room: bottle what is in it first');
  Object.assign(K.t.obj, { wort: o.wort, boil: 0, hops: [], done: false }); o.wort = null; return { ok: true, msg: 'The wort is in the copper', float: 'Poured' };
}
export function copperHops(state, x, y, slotIndex, n = 1) {
  const o = at(state, x, y, 'copper'), it = state.inventory.slots[slotIndex]; if (!o) return fail(''); if (!isHops(state, it)) return fail('Hops go in the copper, or a crop bred to carry their brewing trait'); if (!o.wort) return fail('Wort first: the tun mashes it'); if (o.done) return fail('Boiled: take the bottles'); if (!inReach(state, x, y)) return fail('Too far');
  const room = B().copper.hops - copperHopsIn(o); if (room <= 0) return fail(`The copper takes ${B().copper.hops} hops`); const take = Math.min(n, it.qty, room); removeFromSlot(state.inventory, slotIndex, take); o.hops = o.hops || [];
  const h = o.hops.find(m => m.species === it.species && (m.q || 0) === (it.q || 0)); if (h) h.qty += take; else o.hops.push({ species: it.species, q: it.q || 0, qty: take }); return { ok: true, msg: '', float: `+${take} hops` };
}
export const colourOf = o => (o?.boil || 0) < B().copper.pale ? 'pale' : (o?.boil || 0) < B().copper.amber ? 'amber' : 'stout';
export const strengthOf = w => (w?.units || 0) >= B().copper.strong ? 'strong' : (w?.units || 0) >= B().copper.session ? 'session' : 'small';
export const hopWord = o => { const n = copperHopsIn(o); return n >= B().copper.hops ? 'Bitter' : n >= 3 ? 'Hoppy' : n ? 'Mild' : 'Flat'; };
export function copperStop(state, x, y) {
  const o = at(state, x, y, 'copper'); if (!o) return fail(''); if (!o.wort) return fail('Nothing in it'); if (o.done) return fail('Boiled: take the bottles'); if (!inReach(state, x, y)) return fail('Too far');
  if ((o.boil || 0) < B().copper.minBoil) return fail(`Not boiled yet: give it ${B().copper.minBoil} minutes`); o.done = true; return { ok: true, msg: '', float: 'Off the boil' };
}
// what the copper holds, as the bottles it would give
export function aleOf(state, o) {
  const K = B().copper, w = o.wort; if (!w) return null; const sp = state.species[w.species], grain = salePrice(state, { species: w.species, q: w.q || 0, product: 'dried' }), colour = colourOf(o), strength = strengthOf(w), hops = copperHopsIn(o), word = hopWord(o);
  // Build 661: the crop in the copper: its worth toward the bonus, its family the kind, its name in the drink's, its colour in the bottle, a rare trait grade three
  const H = brewCropOf(state, o), bred = H && H.name !== 'Hops', kindBase = drinkKind(H?.genome), rare = !!(H?.genome?.traits?.golden || H?.genome?.traits?.glowing);
  const bottles = Math.max(1, Math.round(w.units / K.perBottle)), base = grain * K.perBottle, each = r2(base * K.mult * K.strengthMult[strength] * (1 + K.hopBonus * hopWorth(state, o)) * (hops ? 1 : K.flat));
  const kind = strength === 'strong' ? `strong ${kindBase}` : strength === 'small' ? (kindBase === 'ale' ? 'small beer' : `small ${kindBase}`) : kindBase, name = `${word} ${colour} ${bred ? traitWord(H) + H.name + ' ' : ''}${kind} of ${sp?.name || 'grain'}`;
  const [ch, cs, cl] = K.colours[colour], colours = [bred ? [hueMix(ch, H.genome.hue1 || 0), cs, cl] : [ch, cs, cl]], grade = !hops ? 1 : rare || strength === 'strong' ? 3 : 2;
  return { bottles, each, name, colours, grade, raw: r2(base), colour, strength, word, hops, brew: H?.name || null, kind: kindBase };
}
// Build 651: the cask. A spoon of yeast from the crock and the copper's brew goes into a cask, a thing for a cave shelf
export function copperCask(state, x, y, slotIndex) {
  const o = at(state, x, y, 'copper'), it = state.inventory.slots[slotIndex]; if (!o) return fail(''); if (it?.kind !== 'yeast') return fail('A spoon of yeast from the crock fills a cask'); if (!o.wort) return fail('Nothing in it'); if (!o.done) return fail('Still on the boil: stop it first'); if (!inReach(state, x, y)) return fail('Too far');
  const empties = objTiles(state, 'cask').filter(q => !caskFull(q.t.obj) && inReach(state, q.x, q.y)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));   /* Build 657: the nearest empty cask stood within reach */
  if (!empties.length) return fail('Set an empty cask down beside the copper first');
  const A = aleOf(state, o), cask = empties[0].t.obj; Object.assign(cask, { dish: 'ale', brewKind: A.kind, name: A.name, each: A.each, bottles: A.bottles, strength: A.strength, colour: A.colour, word: A.word, colours: A.colours, grade: A.grade, raw: A.raw, brew: A.brew, made: Math.round(state.minutes), aged: 0, shelvedAt: null, qty: 1 });
  removeFromSlot(state.inventory, slotIndex, 1);
  o.wort = null; o.hops = []; o.boil = 0; o.done = false; return { ok: true, msg: `A cask of ${A.name}: carry it to a shelf in the cave to condition`, float: 'Casked' };
}
export const caskDays = (state, c) => (c.aged || 0) + (c.shelvedAt != null ? (state.minutes - c.shelvedAt) / 1440 : 0);
export const caskPeak = c => B().cask.peak[c.strength] || B().cask.peak.session;
// Build 695: ageing by kind. Wine and strong ale keep climbing past their peak, slowly, to a cap; the rest peak and hold. Every cask
// passes the stages (young, conditioned at the peak, aged at twice it, vintage at four times, reserve at eight); for the climbers each is worth more
export const caskClimbs = c => c.strength === 'strong' || c.brewKind === 'wine' || /\bwine\b/.test(c.name || '');
export const caskStage = (state, c) => { const d = caskDays(state, c), r = d / caskPeak(c); let st = 'young'; for (const [id, k] of B().cask.stages) if (r >= k) st = id; return d < B().cask.flatDays ? 'flat' : st; };
export const STAGE_TIER = { flat: 'common', young: 'common', conditioned: 'uncommon', aged: 'rare', vintage: 'epic', reserve: 'legendary' };
export const caskMult = (state, c) => { const K = B().cask, d = caskDays(state, c), P = caskPeak(c); if (d < K.flatDays) return K.flatMult; const up = 1 + (K.peakMult - 1) * Math.min(1, d / P); return d > P && caskClimbs(c) ? Math.min(K.cap, K.peakMult + K.climb * (d - P)) : up; };
export const caskWorth = (state, c) => r2((c.each || 0) * caskMult(state, c));   // a bottle, now
export const caskWords = (state, c) => { const d = caskDays(state, c), P = caskPeak(c), st = caskStage(state, c), next = B().cask.stages.find(([, k]) => k * P > d); return d < B().cask.flatDays ? 'flat, not a day in' : d < P ? `conditioning, ${Math.ceil(P - d)} ${Math.ceil(P - d) === 1 ? 'day' : 'days'} to its best` : `${st}${caskClimbs(c) ? ', still gaining' : ', at its best'}${next ? `; ${next[0]} at day ${Math.ceil(next[1] * P)}` : ''}`; };
// off the shelf: the bottles, priced at what it conditioned to
export function caskOff(state, c) {
  const d = caskDays(state, c), K = B().cask, word = caskStage(state, c);
  return { kind: 'dish', dish: 'ale', name: `${c.name} (${word})`, stage: word, days: Math.floor(d), grade: d < K.flatDays ? 1 : c.grade, strength: c.strength, each: r2(caskWorth(state, c) * masteryMult(state, 'ale')), mt: masteryTier(state, 'ale'), raw: c.raw, colours: c.colours, label: labelOf(state), made: Math.round(state.minutes), qty: c.bottles };
}
// Build 657: a cask tapped where it stands, on the ground: its bottles into your pockets, the cask left empty
export function caskBottle(state, x, y) {
  const c = tileAt(state.world, x, y)?.obj; if (!isCask(c)) return fail(''); if (!caskFull(c)) return fail('The cask is empty'); if (!inReach(state, x, y)) return fail('Too far');
  const it = caskOff(state, c), n = it.qty, left = addItem(state.inventory, it); if (left === n) return fail('No pocket free for the bottles'); if (left) addItem(state.chest, { ...it, qty: left });
  caskEmptyOut(c); return { ok: true, msg: `${n} bottles of ${it.name}${left ? `; ${left} to the porch chest` : ''}. The cask is empty again`, float: `+${n} ale` };
}
export function takeBottles(state, x, y) {
  const o = at(state, x, y, 'copper'); if (!o) return fail(''); if (!o.wort) return fail('Nothing in it'); if (!o.done) return fail('Still on the boil: stop it first'); if (!inReach(state, x, y)) return fail('Too far');
  const A = aleOf(state, o), it = { kind: 'dish', dish: 'ale', name: `${A.name} (green)`, grade: A.grade, strength: A.strength, each: r2(A.each * B().cask.green * masteryMult(state, 'ale')), mt: masteryTier(state, 'ale'), raw: A.raw, colours: A.colours, label: labelOf(state), made: Math.round(state.minutes), qty: A.bottles };
  const left = addItem(state.inventory, it); if (left === A.bottles) return fail('No pocket free for the bottles'); if (left) addItem(state.chest, { ...it, qty: left });
  o.wort = null; o.hops = []; o.boil = 0; o.done = false; return { ok: true, msg: `${A.bottles} bottles of ${A.name}, green: a cask in the cave would have made more of it${left ? `; ${left} to the porch chest` : ''}`, float: `+${A.bottles} ale` };
}

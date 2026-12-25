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
import { labelOf, characterOf, tasteOf } from './kitchen.js';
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
// Build 696: two routes. Malt is a dried crop of a brewed family (grain an ale, a root a root beer, a flower a mead); fresh fruit of a pressed family
// (the vine a wine, a tree, bush or gourd a cider) is pressed. A crop that carries the hops' trait is a hop either way, for the copper
const famOf = (state, id) => state.species[id]?.genome?.family;
export const isMalt = (state, it) => it?.kind === 'product' && it.product === 'dried' && !!B().brewed[famOf(state, it.species)];
// Build 698 (Cillian: like cooking, down to the crop): only fruit ferments. Its fruit is the kitchen's taste, tart + tropical + citrus; a bred crop's is its parents', so a fruity cross presses
export const pressFruit = (state, id) => { const c = characterOf(state, state.species[id]); return Math.round(((c[0] || 0) + (c[4] || 0) + (c[5] || 0)) * 100) / 100; };
const pressFam = (state, it) => it?.kind === 'crop' && !!B().pressed[famOf(state, it.species)] && !hasBrew(state.species[it.species]?.genome);
export const isPress = (state, it) => pressFam(state, it) && pressFruit(state, it.species) >= B().press.fruit;
// Build 661: hops, or any crop bred to carry the brewing trait (it was wild hops alone, so bred hops did nothing). 696: it flavours, the crop brewed from names the drink
export const isHops = (state, it) => it?.kind === 'crop' && hasBrew(state.species[it.species]?.genome);
// what the crop in the tun makes: the route, the kind, and for a press its colour from the fruit's hue
export const pressColour = (state, id) => { const sp = state.species[id], h = sp?.genome?.hue1 ?? 40, red = h < 15 || h >= 200, rose = !red && h < 32;   /* reds, blues and purples dark; oranges rosé or pink; yellows and greens white or golden */ return B().pressed[sp?.genome?.family] === 'wine' ? (red ? 'red' : rose ? 'rose' : 'white') : h >= 200 && h < 330 ? 'dark' : (red || rose ? 'pink' : 'golden'); };   /* 711: a blue or purple skin makes a dark cider */
// Build 700 (Cillian: kinds of wine, rarer ones sell more; found by breeding, with clues): a wine's style is the fruit's own strongest
// note (the kitchen's taste: grassy, tropical, crisp, floral, else plain), its colour the skin; together they rank it, common to legendary
export const WINE_STYLES = ['plain', 'grassy', 'tropical', 'crisp', 'floral'], WINE_COLOURS = ['red', 'rose', 'white'], WINE_RANKS = ['everyday', 'uncommon', 'rare', 'very rare', 'rarest'];   /* Build 702 (Cillian: the rank is the ageing's): plain words for how rare a wine is, not the crop ranks */
export const wineStyleOf = (state, id, kind = 'wine') => { const t = tasteOf(state.species[id], state), sp = B().press.cider.spiced; if (kind === 'cider' && (t[sp[1]] || 0) >= sp[2]) return sp[0]; for (const [st, k, v] of B().press.styles) if ((t[k] || 0) >= v) return st; return 'plain'; };   /* 711: a cider can be spiced, by its heat */
export const CIDER_STYLES = ['plain', 'grassy', 'tropical', 'crisp', 'floral', 'spiced'], CIDER_COLOURS = ['golden', 'pink', 'dark'];
export const kindRank = (kind, style, colour) => { if (BREW_KINDS.includes(kind)) return brewRank(kind, style, colour); if (kind !== 'cider') return wineRank(style, colour); return B().press.cider.wild.includes(`${style} ${colour}`) ? 0 : 1; };   /* 714 (Cillian: a step only for what is harder to get): a cider a wild fruit makes is everyday, one that takes a cross uncommon */
export const LIST_OF = { wine: 'wines', cider: 'ciders', ale: 'ales', 'root beer': 'rootbeers', mead: 'meads' };   /* 712: where each list is kept */
export const kindsFound = (state, kind = 'wine') => Object.keys(state[LIST_OF[kind]] || {}).length;
// Build 712 (Cillian: hops matter, a rarity of their own): a brewed drink's body is its malt's taste, its aroma the hop's own; rarity is the two steps added, never which crops were paired
export const BREW_KINDS = ['ale', 'root beer', 'mead'], AROMAS = ['herbal', 'citrus', 'tropical', 'floral', 'spicy'];
export const bodiesOf = kind => { const p = B().ale.plain[kind] || 'malty'; return [p, ...['sweet', 'nutty', 'zesty', 'floral', 'fruity'].filter(b => b !== p)]; };   /* the list's rows: the plain word, then the rest */
export const bodyOf = (state, id, kind = 'ale') => { const t = tasteOf(state.species[id], state); for (const [b, k, v] of B().ale.bodies) if ((t[k] || 0) >= v) return b; return B().ale.plain[kind] || 'malty'; };
export const aromaOf = (state, id) => { const t = tasteOf(state.species[id], state); for (const [a, k, v] of B().ale.aromas) if ((t[k] || 0) >= v) return a; return 'herbal'; };
export const bodyStep = (kind, body) => B().ale.bodyStep[kind]?.[body] ?? 1;
export const brewRank = (kind, body, aroma) => Math.min(4, bodyStep(kind, body) + (aroma ? B().ale.aromaStep[aroma] ?? 1 : 0));
const noteList = (state, kind, key, colours) => { const L = state[LIST_OF[kind]] = state[LIST_OF[kind]] || {}; L[key] = L[key] || { at: Math.round(state.minutes), c: colours?.[0] || null }; };   /* 714: and the first one's colour, for the list */
export const listColour = (state, kind, key) => { const v = state[LIST_OF[kind]]?.[key]; return v && typeof v === 'object' ? v.c : null; };
export const wineRank = (style, colour) => Math.min(4, (B().press.skinStep[colour] ?? 0) + (B().press.tasteStep[style] ?? 0));   /* 709: skin + taste */
export const wineWords = (style, colour) => `${style && style !== 'plain' ? style + ' ' : ''}${colour === 'rose' ? 'rosé' : colour}`;
export const winesFound = state => Object.keys(state.wines || {}).length;
export function makingOf(state, o) {
  const id = o?.wort?.species || o?.malt?.[0]?.species; if (!id) return null; const sp = state.species[id], fam = famOf(state, id), press = !!(o.wort ? o.wort.press : o.press);
  const kind = press ? B().pressed[fam] || 'wine' : B().brewed[fam] || 'ale', colour = press ? pressColour(state, id) : null, style = kind === 'wine' || kind === 'cider' ? wineStyleOf(state, id, kind) : null, rank = style ? kindRank(kind, style, colour) : null;   /* 711: cider too */
  return { press, kind, colour, style, rank, from: sp?.name || 'crop', words: `${colour ? (style ? wineWords(style, colour) : colour) + ' ' : ''}${kind}, from ${sp?.name || 'a crop'}` };
}
// what the crop in the copper makes of the drink: the most of it names it; each counts as its worth over a wild hop's toward the bonus
export const brewCropOf = (state, o) => { const h = (o?.hops || []).slice().sort((a, b) => b.qty - a.qty)[0]; return h ? state.species[h.species] || null : null; };
const worthOf = (state, h) => { const sp = state.species[h.species]; return sp ? (sp.value || 0) * (1 + (h.q || 0) * CONFIG.fertiliser.qualityStarValue) : 0; };
export const hopWorth = (state, o) => (o?.hops || []).reduce((a, h) => a + h.qty * worthOf(state, h) / B().hops.ref, 0);   /* 662: no cap */
export const drinkKind = (g, base = 'ale') => !g ? base : (g.spice || 0) >= 0.05 ? `golden ${base}` : (g.heat || 0) >= B().fireHeat ? `fire ${base}` : base;   /* 696: the hop adds fire or gold to the kind its malt names */
const hueMix = (a, b) => { let d = b - a; if (d > 180) d -= 360; if (d < -180) d += 360; return ((a + d * 0.5) % 360 + 360) % 360; };
const at = (state, x, y, kind) => { const o = tileAt(state.world, x, y)?.obj; return o?.kind === kind ? o : null; };

// malt in by hand, water from the can
export function tunLoad(state, x, y, slotIndex, n = Infinity) {
  const o = at(state, x, y, 'mashtun'), it = state.inventory.slots[slotIndex]; if (!o) return fail('');
  const malt = isMalt(state, it), press = isPress(state, it); if (!malt && !press) return fail(it?.kind === 'crop' && B().brewed[famOf(state, it.species)] ? 'Dry it in the dryer first: a dried grain, root or flower is malt' : it?.kind === 'product' && B().pressed[famOf(state, it.species)] ? 'Fruit goes in fresh: the tun presses it' : pressFam(state, it) ? `Not enough fruit in ${state.species[it.species]?.name || 'it'} to ferment` : 'The tun takes a dried grain, root or flower, or fresh fruit to press');
  if (o.wort) return fail(o.wort.press ? 'Juice in it: fill a cask with a spoon of yeast' : 'Pour the wort into the copper first'); if (!inReach(state, x, y)) return fail('Too far');
  const other = (o.malt || []).find(m => m.species !== it.species); if (other) return fail(`One crop to a tun: ${state.species[other.species]?.name || 'another'} is in it`);   /* Build 696: no mixing */
  const room = B().tun.holds - tunMalt(o); if (room <= 0) return fail(`The tun holds ${B().tun.holds}`);
  const take = Math.min(n, it.qty, room); removeFromSlot(state.inventory, slotIndex, take); o.malt = o.malt || []; o.press = press;
  const h = o.malt.find(m => m.species === it.species && (m.q || 0) === (it.q || 0)); if (h) h.qty += take; else o.malt.push({ species: it.species, q: it.q || 0, qty: take });
  return { ok: true, msg: '', float: press ? `+${take} fruit` : `+${take} malt` };
}
export function tunWater(state, x, y) {
  const o = at(state, x, y, 'mashtun'); if (!o) return fail(''); if (!inReach(state, x, y)) return fail('Too far'); if (o.wort) return fail('Pour the wort into the copper first');
  if (o.press && o.malt?.length) return fail('Fruit needs no water: the tun presses it'); if ((o.water || 0) >= B().tun.water) return fail('Full of water'); if ((state.can?.water || 0) <= 0) return fail('The can is empty. Fill it at the well.');
  state.can.water--; o.water = (o.water || 0) + 1; return { ok: true, msg: '', float: 'Water in' };
}
// the tick: the tun mashes with power; the copper boils with power
export function brewTick(state, dtMinutes) {
  const T = B().tun;
  for (const { x, y, t } of tunTiles(state)) { const o = t.obj, ready = tunMalt(o) >= T.per && (o.press || (o.water || 0) >= T.water); if (o.off || o.wort || !ready || !machinePowered(state, x, y)) { if (!ready) o.prog = 0; continue; }
    o.prog = (o.prog || 0) + dtMinutes; if (o.prog < T.mins) continue; o.prog = 0;
    const lead = o.malt.slice().sort((a, b) => b.qty - a.qty)[0]; o.wort = { species: lead.species, q: Math.min(...o.malt.map(m => m.q || 0)), units: tunMalt(o), ...(o.press ? { press: true } : {}) }; o.malt = []; o.water = 0; o.press = false; }
  for (const { x, y, t } of copperTiles(state)) { const o = t.obj; if (o.off || !o.wort || o.done || !machinePowered(state, x, y)) continue; o.boil = (o.boil || 0) + dtMinutes; }
}
// the wort into the nearest copper with room
export function tunPour(state, x, y) {
  const o = at(state, x, y, 'mashtun'); if (!o) return fail(''); if (!o.wort) return fail('Nothing mashed yet'); if (o.wort.press) return fail('Juice is never boiled: a spoon of yeast fills a cask straight from the tun'); if (!inReach(state, x, y)) return fail('Too far');
  const K = copperTiles(state).map(c => ({ ...c, d: Math.hypot(c.x - x, c.y - y) })).filter(c => !c.t.obj.wort).sort((a, b) => a.d - b.d)[0]; if (!K) return fail('No copper with room: bottle what is in it first');
  Object.assign(K.t.obj, { wort: o.wort, boil: 0, hops: [], done: false }); o.wort = null; return { ok: true, msg: 'The wort is in the copper', float: 'Poured' };
}
export function copperHops(state, x, y, slotIndex, n = 1) {
  const o = at(state, x, y, 'copper'), it = state.inventory.slots[slotIndex]; if (!o) return fail(''); if (!isHops(state, it)) return fail('Hops go in the copper, or a crop bred to carry their brewing trait'); if (!o.wort) return fail('Wort first: the tun mashes it'); if (o.done) return fail('Boiled: take the bottles'); if (!inReach(state, x, y)) return fail('Too far');
  const other = (o.hops || []).find(h => h.species !== it.species); if (other) return fail(`One hop to a copper: ${state.species[other.species]?.name || 'another'} is in it`);   /* Build 696 */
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
  // Build 661: the crop in the copper: its worth toward the bonus, its family the kind, a rare trait grade three. 714 (Cillian: the colour reads it as a different drink): the bottle takes the malt's colour, halfway from the boil's, as wine takes its fruit's
  const H = brewCropOf(state, o), bk = B().brewed[sp?.genome?.family] || 'ale', kindBase = drinkKind(H?.genome, bk), rare = !!(H?.genome?.traits?.golden || H?.genome?.traits?.glowing);
  const body = bodyOf(state, w.species, bk), aroma = H ? aromaOf(state, H.id) : null, rank = brewRank(bk, body, aroma);   /* 712: the malt's body, the hop's aroma, the rarity they add up to */
  const bottles = Math.max(1, Math.round(w.units / K.perBottle)), base = grain * K.perBottle, each = r2(base * K.mult * K.strengthMult[strength] * (1 + K.hopBonus * hopWorth(state, o)) * (hops ? 1 : K.flat) * (B().press.rankMult[rank] || 1));
  const kind = strength === 'strong' ? `strong ${kindBase}` : strength === 'small' ? (kindBase === 'ale' ? 'small beer' : `light ${kindBase}`) : kindBase, name = `${word} ${colour} ${body} ${kind}${aroma ? `, ${aroma}-hopped,` : ''} of ${sp?.name || 'grain'}`;   /* 712: the hop's taste in the name; its own name on the card */
  const [ch, cs, cl] = K.colours[colour], colours = [[Math.round(hueMix(ch, sp?.genome?.hue1 ?? ch)), cs, cl]], grade = !hops ? 1 : rare || strength === 'strong' ? 3 : 2;
  return { bottles, each, name, colours, grade, raw: r2(base), colour, strength, word, hops, brew: H?.name || null, kind: kindBase, crop: w.species, units: w.units, base: bk, style: body, rank, ...(aroma ? { aroma, hop: H.id } : {}) };
}
// Build 651: the cask. A spoon of yeast from the crock and the copper's brew goes into a cask, a thing for a cave shelf
export function copperCask(state, x, y, slotIndex) {
  const o = at(state, x, y, 'copper'), it = state.inventory.slots[slotIndex]; if (!o) return fail(''); if (it?.kind !== 'yeast') return fail('A spoon of yeast from the crock fills a cask'); if (!o.wort) return fail('Nothing in it'); if (!o.done) return fail('Still on the boil: stop it first'); if (!inReach(state, x, y)) return fail('Too far');
  const empties = objTiles(state, 'cask').filter(q => !caskFull(q.t.obj) && inReach(state, q.x, q.y)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));   /* Build 657: the nearest empty cask stood within reach */
  if (!empties.length) return fail('Set an empty cask down beside the copper first');
  const A = aleOf(state, o), cask = empties[0].t.obj; Object.assign(cask, { dish: 'ale', brewKind: A.kind, name: A.name, each: A.each, bottles: A.bottles, strength: A.strength, colour: A.colour, word: A.word, colours: A.colours, grade: A.grade, raw: A.raw, brew: A.brew, made: Math.round(state.minutes), aged: 0, shelvedAt: null, qty: 1, crop: A.crop, units: A.units, style: A.style, rank: A.rank, ...(A.aroma ? { aroma: A.aroma, hop: A.hop } : {}) });
  if (A.aroma) noteList(state, A.base, `${A.style} ${A.aroma}`, A.colours);   /* 712: the ale, root beer and mead lists */
  removeFromSlot(state.inventory, slotIndex, 1);
  o.wort = null; o.hops = []; o.boil = 0; o.done = false; return { ok: true, msg: `A cask of ${A.name}: carry it to a shelf in the cave to condition`, float: 'Casked' };
}
// Build 707 (Cillian: generated, then sorted, like everything else in the game): the drink takes its fruit's own skin colour, drawn halfway
// to its kind's colour so a red stays a red and a rosé a rosé; a look only, the kind still comes from which band the skin falls in
export const drinkTint = (colour, hue) => { const ref = B().press.colours[colour] || B().press.colours.red; return hue == null ? ref : [Math.round(hueMix(ref[0], hue)), ref[1], ref[2]]; };
// Build 696: the press. Fresh fruit pressed in the tun: a bottle is `press.per` fruit at `press.mult` of its fresh price, by strength; its colour from the fruit
export function juiceOf(state, o) {
  const w = o?.wort; if (!w?.press) return null; const P = B().press, K = B().copper, sp = state.species[w.species], M = makingOf(state, o), strength = strengthOf(w);
  const fruit = salePrice(state, { kind: 'crop', species: w.species, q: w.q || 0 }), bottles = Math.max(1, Math.round(w.units / P.per)), base = fruit * P.per, each = r2(base * P.mult * K.strengthMult[strength]);
  const rare = !!(sp?.genome?.traits?.golden || sp?.genome?.traits?.glowing), cw = M.style ? wineWords(M.style, M.colour) : M.colour, lead = strength === 'strong' ? 'strong ' : strength === 'small' ? 'light ' : '', rm = M.style ? P.rankMult[M.rank] || 1 : 1;   /* 700: a rarer wine pays more */
  return { bottles, each: r2(each * rm), name: `${lead}${cw} ${M.kind} of ${sp?.name || 'fruit'}`, colours: [drinkTint(M.colour, sp?.genome?.hue1)], grade: rare || strength === 'strong' ? 3 : 2, raw: r2(base), colour: M.colour, strength, word: '', hops: 0, brew: null, kind: M.kind, crop: w.species, units: w.units, ...(M.style ? { style: M.style, rank: M.rank } : {}) };
}
export function tunCask(state, x, y, slotIndex) {
  const o = at(state, x, y, 'mashtun'), it = state.inventory.slots[slotIndex]; if (!o) return fail(''); if (it?.kind !== 'yeast') return fail('A spoon of yeast from the crock fills a cask'); if (!o.wort?.press) return fail(o.wort ? 'Wort goes to the copper for the boil' : 'Nothing pressed yet'); if (!inReach(state, x, y)) return fail('Too far');
  const empties = objTiles(state, 'cask').filter(q => !caskFull(q.t.obj) && inReach(state, q.x, q.y)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)); if (!empties.length) return fail('Set an empty cask down beside the tun first');
  const A = juiceOf(state, o), cask = empties[0].t.obj; Object.assign(cask, { dish: 'ale', brewKind: A.kind, name: A.name, each: A.each, bottles: A.bottles, strength: A.strength, colour: A.colour, word: '', colours: A.colours, grade: A.grade, raw: A.raw, brew: null, made: Math.round(state.minutes), aged: 0, shelvedAt: null, qty: 1, crop: A.crop, units: A.units, ...(A.style ? { style: A.style, rank: A.rank } : {}) });
  if (A.style) noteList(state, A.kind === 'cider' ? 'cider' : 'wine', `${A.style} ${A.colour}`, A.colours);   /* 711: the cider list too */   /* 700: the wine list, the first time each is made */
  removeFromSlot(state.inventory, slotIndex, 1); o.wort = null; return { ok: true, msg: `A cask of ${A.name}: carry it to a shelf in the cave to age`, float: 'Casked' };
}
export const caskDays = (state, c) => (c.aged || 0) + (c.shelvedAt != null ? (state.minutes - c.shelvedAt) / 1440 : 0);
export const caskPeak = c => B().cask.peak[c.strength] || B().cask.peak.session;
// Build 695: ageing by kind. Wine and strong ale keep climbing past their peak, slowly, to a cap; the rest peak and hold. Every cask
// passes the stages (young, conditioned at the peak, aged at twice it, vintage at four times, reserve at eight); for the climbers each is worth more
export const caskClimbs = c => c.strength === 'strong' || c.brewKind === 'wine' || c.brewKind === 'cider' || /\b(wine|cider)\b/.test(c.name || '');   /* 711 (Cillian: cider matures like wine) */
export const caskStage = (state, c) => { const d = caskDays(state, c), r = d / caskPeak(c); let st = 'young'; for (const [id, k] of B().cask.stages) if (r >= k) st = id; return d < B().cask.flatDays ? 'flat' : st; };
export const STAGE_TIER = { flat: 'common', young: 'common', conditioned: 'uncommon', aged: 'rare', vintage: 'epic', reserve: 'legendary' };
// Build 705: past the peak a climber steps up stage by stage (conditioned 1.6, aged 2.0, vintage 2.6, reserve 3.4), straight lines between, holding at reserve
export const climbMult = r => { const S = B().cask.steps; if (r <= S[0][0]) return S[0][1]; for (let i = 1; i < S.length; i++) if (r <= S[i][0]) return S[i - 1][1] + (S[i][1] - S[i - 1][1]) * (r - S[i - 1][0]) / (S[i][0] - S[i - 1][0]); return S[S.length - 1][1]; };
export const caskMult = (state, c) => { const K = B().cask, d = caskDays(state, c), P = caskPeak(c); if (d < K.flatDays) return K.flatMult; const up = 1 + (K.peakMult - 1) * Math.min(1, d / P); return d > P && caskClimbs(c) ? climbMult(d / P) : up; };
export const caskBestMult = c => caskClimbs(c) ? B().cask.steps[B().cask.steps.length - 1][1] : B().cask.peakMult;
export const caskWorth = (state, c) => r2((c.each || 0) * caskMult(state, c));   // a bottle, now
export const caskWords = (state, c) => { const d = caskDays(state, c), P = caskPeak(c), st = caskStage(state, c), next = B().cask.stages.find(([, k]) => k * P > d); return d < B().cask.flatDays ? 'flat, not a day in' : d < P ? `conditioning, ${Math.ceil(P - d)} ${Math.ceil(P - d) === 1 ? 'day' : 'days'} to its best` : `${st}${caskClimbs(c) && st !== 'reserve' ? ', still gaining' : ', at its best'}${next ? `; ${next[0]} at day ${Math.ceil(next[1] * P)}` : ''}`; };
// off the shelf: the bottles, priced at what it conditioned to
export function caskOff(state, c) {
  const d = caskDays(state, c), K = B().cask, word = caskStage(state, c);
  return { kind: 'dish', dish: 'ale', name: `${c.name} (${word})`, ...(c.brewKind ? { brewKind: c.brewKind } : {}), ...(c.style ? { style: c.style, rank: c.rank || 0 } : {}), ...(c.aroma ? { aroma: c.aroma, hop: c.hop } : {}), stage: word, days: Math.floor(d), ...(c.crop ? { crop: c.crop, units: c.units } : {}), best: r2((c.each || 0) * caskBestMult(c) * masteryMult(state, 'ale')), grade: d < K.flatDays ? 1 : c.grade, strength: c.strength, each: r2(caskWorth(state, c) * masteryMult(state, 'ale')), mt: masteryTier(state, 'ale'), raw: c.raw, colours: c.colours, label: labelOf(state), made: Math.round(state.minutes), qty: c.bottles };
}
// Build 657: a cask tapped where it stands, on the ground: its bottles into your pockets, the cask left empty
export function caskBottle(state, x, y) {
  const c = tileAt(state.world, x, y)?.obj; if (!isCask(c)) return fail(''); if (!caskFull(c)) return fail('The cask is empty'); if (!inReach(state, x, y)) return fail('Too far');
  const it = caskOff(state, c), n = it.qty, left = addItem(state.inventory, it); if (left === n) return fail('No pocket free for the bottles'); if (left) addItem(state.chest, { ...it, qty: left });
  caskEmptyOut(c); return { ok: true, msg: `${n} bottles of ${it.name}${left ? `; ${left} to the porch chest` : ''}. The cask is empty again`, float: `+${n} ale` };
}
export function takeBottles(state, x, y) {
  const o = at(state, x, y, 'copper'); if (!o) return fail(''); if (!o.wort) return fail('Nothing in it'); if (!o.done) return fail('Still on the boil: stop it first'); if (!inReach(state, x, y)) return fail('Too far');
  const A = aleOf(state, o), it = { kind: 'dish', dish: 'ale', name: `${A.name} (green)`, grade: A.grade, strength: A.strength, each: r2(A.each * B().cask.green * masteryMult(state, 'ale')), mt: masteryTier(state, 'ale'), raw: A.raw, colours: A.colours, label: labelOf(state), made: Math.round(state.minutes), qty: A.bottles, brewKind: A.kind, crop: A.crop, units: A.units, style: A.style, rank: A.rank, ...(A.aroma ? { aroma: A.aroma, hop: A.hop } : {}) };
  const left = addItem(state.inventory, it); if (left === A.bottles) return fail('No pocket free for the bottles'); if (left) addItem(state.chest, { ...it, qty: left });
  if (A.aroma) noteList(state, A.base, `${A.style} ${A.aroma}`, A.colours); o.wort = null; o.hops = []; o.boil = 0; o.done = false; return { ok: true, msg: `${A.bottles} bottles of ${A.name}, green: a cask in the cave would have made more of it${left ? `; ${left} to the porch chest` : ''}`, float: `+${A.bottles} ale` };
}

// Contracts (Build 199): buyers who want a lot of one kind of thing, at full price with no limit, by a day.
// Offers come with the haulier each morning and are pinned on the board in the loading bay; each is drawn from a
// variety you know (one you grow, have seed of, or found), so something you have always fits. What is wanted is
// written as a spec: a variety by name, a family, a trait (regrows, frost-hardy, golden…), heat, dried, and stars.
// Accept one and the haulier leaves a contract pallet in the bay. Only crops a contract still needs go on it: by hand,
// off a belt that ends at it, or from a hopper beside it. Each night the truck takes what is on the pallet (it uses no
// crate slot): every crop is paid in full, and a contract filled in time pays a bonus and raises your standing.
// Miss the day and you pay a forfeit on what was short, and standing drops. Standing brings bigger orders and more at once.
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';
import { tileAt, BAY } from './world.js';
import { addItem } from './items.js';
import { salePrice, formatMoney } from './economy.js';
import { dayOf, inBayOf, objTiles, chestTiles } from './sim.js';
import { scoville } from './genetics.js';

const K = () => CONFIG.contracts;
const BUYERS = { any: ['A grocer', 'A greengrocer chain', 'A hotel kitchen', 'A school kitchen', 'A hospital kitchen'], root: ['A soup kitchen', 'A crisp maker'], gourd: ['A restaurant', 'A soup kitchen'], vine: ['A juice bar', 'A pickling works'],
  grain: ['A bakery', 'A mill', 'A brewer'], bush: ['A preserves maker', 'A juice bar'], flower: ['A florist', 'A perfumer'], heat: ['A hot sauce maker', 'A spice merchant'], dried: ['A trail-mix maker', 'A spice merchant'] };
export const TRAIT_WORDS = { regrow: 'that regrow', frostHardy: 'that are frost-hardy', golden: 'that are golden', glowing: 'that glow', bounty: 'with bounty' };
const FAMILY_WORDS = { root: 'roots', gourd: 'gourds', vine: 'vine fruit', grain: 'grain', bush: 'berries', flower: 'flowers' };
const hasTrait = (sp, k) => k === 'regrow' ? !!sp?.genome.regrow : k === 'bounty' ? !!sp?.genome.traits?.multiHarvest : !!sp?.genome.traits?.[k];

export function contractsOf(state) {
  const C = state.contracts || (state.contracts = { standing: 0, done: 0, failed: 0, offers: [], active: [], next: 1 });
  if (state.truck && !C.offers.length && C.offerDay !== dayOf(state)) refillOffers(state);   // the first offers come with the truck
  return C;
}
export const contractTier = state => Math.min(K().qty.length - 1, Math.floor((state.contracts?.standing || 0) / K().tierEvery));
export const contractSlots = state => K().slotsAt.filter(n => (state.contracts?.standing || 0) >= n).length;

// does a crop (a pile entry or an item) fit this contract's spec?
export function fits(state, c, it) {
  if (!it || (it.kind && it.kind !== 'crop' && it.kind !== 'product')) return false;
  const sp = state.species[it.species]; if (!sp) return false;
  if (!!(it.product || it.kind === 'product') !== !!c.dried) return false;
  if ((it.q || 0) < (c.minQ || 0)) return false;
  if (c.species && it.species !== c.species) return false;
  if (c.family && sp.genome.family !== c.family) return false;
  if (c.trait && !hasTrait(sp, c.trait)) return false;
  if (c.minHeat && !((sp.genome.heat || 0) >= c.minHeat)) return false;
  return true;
}
export function specText(state, c) {
  const what = c.species ? (state.species[c.species]?.name || 'crops') : c.family ? FAMILY_WORDS[c.family] : 'crops';
  const bits = [`${c.qty} ${c.dried ? 'dried ' : ''}${what}`];
  if (c.trait) bits.push(TRAIT_WORDS[c.trait]);
  if (c.minHeat) bits.push(`over ${scoville(c.minHeat).toLocaleString('en-US')} Scoville`);
  if (c.minQ) bits.push(`${c.minQ} ${c.minQ === 1 ? 'star' : 'stars'} or better`);
  return bits.join(', ').replace(', that', ' that').replace(', with', ' with').replace(', over', ' over');
}
// the varieties you know that fit: what you could grow for it
export const fitting = (state, c) => knownPool(state).filter(sp => fits(state, { ...c, minQ: 0 }, { species: sp.id, q: 0, ...(c.dried ? { product: 'dried' } : {}) }));
// What you can grow for it: varieties in the ground, or with seed anywhere on the farm (pockets, chests, the barrow,
// planters, drying on a rack), and the plain ones the seed merchant sells. A bred variety you have lost the seed of is
// never asked for. Sterile ones can't be multiplied, so they are left out too.
function knownPool(state) {
  const grown = new Set(), add = id => id && grown.add(id);
  for (const t of state.world.tiles) { if (t.crop && !t.crop.dead) add(t.crop.speciesId); for (const o of [t.obj, ...(t.stack || [])]) { for (const sd of o?.seeds || []) add(sd.species); for (const T of o?.trays || []) add(T.item?.species); } }
  for (const T of state.seedRack?.trays || []) add(T.item?.species);
  for (const inv of [state.inventory, state.chest, state.barrow?.slots, ...chestTiles(state).map(c => c.t.obj)]) for (const it of inv?.slots || []) if (it?.kind === 'seed') add(it.species);
  const ok = sp => !sp.sterile && (grown.has(sp.id) || (!sp.parents && state.discovered.includes(sp.id)));
  return Object.values(state.species).filter(ok).sort((a, b) => (grown.has(b.id) - grown.has(a.id)) || a.id.localeCompare(b.id)).map(sp => Object.assign(Object.create(sp), { grown: grown.has(sp.id) }));
}
function makeOffer(state, r) {
  const pool = knownPool(state); if (!pool.length) return null;
  const weigh = sp => sp.value * (sp.grown ? 4 : 1);   // mostly what you grow, and the dearer the likelier: an order worth taking
  let roll = r() * pool.reduce((a, sp) => a + weigh(sp), 0), sp = pool[pool.length - 1]; for (const p of pool) { roll -= weigh(p); if (roll <= 0) { sp = p; break; } }
  const tier = contractTier(state), g = sp.genome, c = {};
  const kinds = ['species', 'family'];
  for (const k of Object.keys(TRAIT_WORDS)) if (hasTrait(sp, k)) kinds.push('trait:' + k, 'trait:' + k);
  if ((g.heat || 0) >= 0.3) kinds.push('heat', 'heat');
  const pick = r.pick(kinds);
  if (pick === 'species') c.species = sp.id; else if (pick === 'family') c.family = g.family; else if (pick === 'heat') c.minHeat = Math.floor(g.heat * 20) / 20; else c.trait = pick.slice(6);
  if (state.world.tiles.some(t => t.obj?.kind === 'dryer') && r.chance(K().driedShare)) c.dried = true;
  c.buyer = r.pick(r.chance(0.6) ? BUYERS[c.dried ? 'dried' : c.minHeat ? 'heat' : c.species || c.family ? g.family : 'any'] || BUYERS.any : BUYERS.any);
  c.minQ = tier >= 2 && r.chance(0.5) ? (tier >= 4 && r.chance(0.4) ? 2 : 1) : 0;
  c.qty = Math.max(10, Math.round(K().qty[tier] * r.range(0.8, 1.2) / 5) * 5);
  c.days = Math.max(K().days[tier], Math.ceil(g.growHours / 24) + 3);
  c.each = Math.round(salePrice(state, { species: sp.id, q: c.minQ, ...(c.dried ? { product: 'dried' } : {}) }) * 100) / 100;   // what one of the variety it came from fetches
  return c;
}
export function refillOffers(state) {
  const C = state.contracts, day = dayOf(state); C.offerDay = day;
  C.offers = C.offers.filter(o => o.until >= day);
  const r = makeRng(hashString(`contracts:${state.seed}:${day}:${C.next}`));
  for (let guard = 0; C.offers.length < K().offers && guard < 6; guard++) { const o = makeOffer(state, r); if (!o) break; C.offers.push({ ...o, id: C.next++, until: day + K().offerDays - 1 }); }
}

// ---------- the pallet ----------
export const palletTiles = state => objTiles(state, 'pallet');
export const palletCount = o => (o?.items || []).reduce((n, it) => n + it.qty, 0);
const pileKey = it => `${it.species}:${it.q || 0}${it.product ? ':' + it.product : ''}`;
// what each active contract still needs once the pallets' loads are counted against them, oldest first
function stillNeeds(state) {
  const C = contractsOf(state), need = new Map(C.active.map(c => [c.id, c.qty - c.delivered]));
  for (const { t } of palletTiles(state)) for (const it of t.obj.items || []) { let left = it.qty; for (const c of C.active) { if (!left) break; if (!fits(state, c, it)) continue; const k = Math.min(need.get(c.id), left); need.set(c.id, need.get(c.id) - k); left -= k; } }
  return need;
}
// how many of each contract's crops sit on the pallets now, not yet taken
export const onPallets = state => { const need = stillNeeds(state); return new Map((state.contracts?.active || []).map(c => [c.id, c.qty - c.delivered - need.get(c.id)])); };
export function palletRoomFor(state, it) { const C = state.contracts; if (!C?.active.length) return 0; const need = stillNeeds(state); return C.active.reduce((n, c) => n + (fits(state, c, it) ? need.get(c.id) : 0), 0); }
export const contractWants = (state, it) => palletRoomFor(state, it) > 0;
// as much of each pile as the contracts still want goes onto the pallet; the rest stays where it was
export function palletTake(state, pallet, load) {
  let moved = 0; pallet.items = pallet.items || [];
  for (let i = 0; i < load.length; i++) {
    const it = load[i], take = Math.min(it.qty, palletRoomFor(state, it)); if (take <= 0) continue;
    const key = pileKey(it), have = pallet.items.find(p => pileKey(p) === key);
    if (have) have.qty += take; else pallet.items.push({ species: it.species, q: it.q || 0, qty: take, ...(it.product ? { product: it.product } : {}) });
    it.qty -= take; moved += take; if (!it.qty) { load.splice(i, 1); i--; }
  }
  return moved;
}
export function putOnPallet(state, inv, slotIndex, x, y) {
  const t = tileAt(state.world, x, y), it = inv.slots[slotIndex]; if (t?.obj?.kind !== 'pallet' || !it) return { ok: false, msg: '' };
  if (it.kind !== 'crop' && it.kind !== 'product') return { ok: false, msg: 'Only crops and dried goods go on the pallet' };
  const pile = [{ species: it.species, q: it.q || 0, qty: it.qty, ...(it.product ? { product: it.product } : {}) }], n = palletTake(state, t.obj, pile);
  if (!n) return { ok: false, msg: state.contracts?.active.length ? 'None of your contracts wants that' : 'No contract on: take one at the board' };
  it.qty -= n; if (!it.qty) inv.slots[slotIndex] = null;
  return { ok: true, msg: '', float: `+${n} for contracts`, count: n };
}
// a free spot on the bay's gravel for the haulier to leave a pallet
function freeBaySpot(state) {
  for (let y = BAY.y0; y <= BAY.y1; y++) for (let x = BAY.x1; x >= BAY.x0; x--) { const t = tileAt(state.world, x, y); if (t && t.t === 'grass' && !t.obj && !t.belt && !t.track && inBayOf(state, x, y)) return { x, y }; }
  return null;
}
const hasPallet = state => palletTiles(state).length || state.carriedThing?.kind === 'pallet' || [state.inventory, state.chest].some(inv => inv.slots.some(it => it?.kind === 'pallet'));

// ---------- taking one, giving one up, the night ----------
export function acceptContract(state, id) {
  const C = contractsOf(state), i = C.offers.findIndex(o => o.id === id); if (i < 0) return { ok: false, msg: 'That offer has gone' };
  if (C.active.length >= contractSlots(state)) return { ok: false, msg: `You can run ${contractSlots(state) === 1 ? 'one contract' : contractSlots(state) + ' contracts'} at a time: standing brings more` };
  const o = C.offers.splice(i, 1)[0], day = dayOf(state);
  C.active.push({ ...o, due: day + o.days - 1, delivered: 0, paid: 0, took: day });
  let msg = `${o.buyer}: ${specText(state, o)} by day ${day + o.days - 1}.`;
  if (!hasPallet(state)) { const at = freeBaySpot(state); if (at) { tileAt(state.world, at.x, at.y).obj = { kind: 'pallet', items: [] }; state.beltRev = (state.beltRev || 0) + 1; msg += ' The haulier left a contract pallet in the bay.'; } else { addItem(state.chest, { kind: 'pallet', qty: 1 }); msg += ' The bay is full: the contract pallet is in the chest.'; } }
  return { ok: true, msg };
}
export function giveUpContract(state, id) {
  const C = contractsOf(state), i = C.active.findIndex(c => c.id === id); if (i < 0) return { ok: false, msg: '' };
  const c = C.active[i], fee = forfeitOf(c);
  C.active.splice(i, 1); state.money = Math.max(0, Math.round((state.money - fee) * 100) / 100); C.standing = Math.max(0, C.standing - 1); C.failed++;
  return { ok: true, msg: `Contract dropped: ${formatMoney(fee)} forfeit, and your standing slips.` };
}
export const forfeitOf = c => Math.round(Math.max(0, c.qty - c.delivered) * c.each * K().forfeit * 100) / 100;
export const contractValue = c => Math.round(c.qty * c.each * 100) / 100;
// The night (after the truck's sale): the pallets' loads go to the contracts that want them and are paid in full; a
// contract filled pays its bonus; one past its day fails. Anything on a pallet no contract wants goes to the farm chest.
export function contractNight(state) {
  const C = state.contracts; if (!C) return null;
  const out = { paid: 0, n: 0, lines: [] }, day = dayOf(state) - 1;   // the day just ended
  for (const { t } of palletTiles(state)) {
    for (const it of t.obj.items || []) for (const c of C.active) {
      if (!it.qty) break; if (!fits(state, c, it)) continue;
      const k = Math.min(it.qty, c.qty - c.delivered); if (k <= 0) continue;
      const pay = Math.round(salePrice(state, it) * k * 100) / 100; c.delivered += k; c.paid = Math.round((c.paid + pay) * 100) / 100; it.qty -= k; out.paid += pay; out.n += k;
    }
    t.obj.items = (t.obj.items || []).filter(it => it.qty > 0);
    for (const it of t.obj.items.splice(0)) { const left = addItem(state.chest, { kind: it.product ? 'product' : 'crop', species: it.species, q: it.q || 0, qty: it.qty, ...(it.product ? { product: it.product } : {}) }); if (left) t.obj.items.push({ ...it, qty: left }); }
  }
  out.paid = Math.round(out.paid * 100) / 100;
  if (out.n) out.lines.push(`The truck took ${out.n} off the contract pallet: +${formatMoney(out.paid)}.`);
  for (const c of C.active.slice()) {
    if (c.delivered >= c.qty) { const bonus = Math.round(c.paid * K().bonus * 100) / 100; out.paid += bonus; C.standing++; C.done++; C.active.splice(C.active.indexOf(c), 1); out.lines.push(`${c.buyer} has all ${c.qty}: contract done, +${formatMoney(bonus)} bonus. Standing ${C.standing}.`); }
    else if (day >= c.due) { const fee = forfeitOf(c); out.paid -= fee; C.standing = Math.max(0, C.standing - 1); C.failed++; C.active.splice(C.active.indexOf(c), 1); out.lines.push(`${c.buyer}'s contract ran out ${c.qty - c.delivered} short: ${formatMoney(fee)} forfeit, and your standing slips.`); }
  }
  out.paid = Math.round(out.paid * 100) / 100;
  state.money = Math.max(0, Math.round((state.money + out.paid) * 100) / 100);
  if (state.truck) { refillOffers(state); if (C.offers.length) out.lines.push(`${C.offers.length} ${C.offers.length === 1 ? 'contract offer is' : 'contract offers are'} on the board in the bay.`); }
  return out;
}

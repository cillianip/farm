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
import { salePrice, formatMoney, earn, tally } from './economy.js';
import { dayOf, inBayOf, objTiles, chestTiles, contractsOn } from './sim.js';
import { scoville } from './genetics.js';
import { creditMove, creditOf } from './bank.js';
import { shopOpen } from './shop.js';   // Build 402

const K = () => CONFIG.contracts;
const BUYERS = { any: ['A grocer', 'A greengrocer chain', 'A hotel kitchen', 'A school kitchen', 'A hospital kitchen'], root: ['A soup kitchen', 'A crisp maker'], gourd: ['A restaurant', 'A soup kitchen'], vine: ['A juice bar', 'A pickling works'],
  grain: ['A bakery', 'A mill', 'A brewer'], bush: ['A preserves maker', 'A juice bar'], flower: ['A florist', 'A perfumer'], heat: ['A hot sauce maker', 'A spice merchant'], dried: ['A trail-mix maker', 'A spice merchant'], tree: ['A juice bar', 'A marmalade maker'] };
export const TRAIT_WORDS = { regrow: 'that regrow', frostHardy: 'that are frost-hardy', golden: 'that are golden', glowing: 'that glow', bounty: 'with bounty' };
const TRAIT_AND = { regrow: 'and regrow', frostHardy: 'and are frost-hardy', golden: 'and are golden', glowing: 'and glow', bounty: 'and have bounty' };
const FAMILY_WORDS = { root: 'roots', gourd: 'gourds', vine: 'vine fruit', grain: 'grain', bush: 'berries', flower: 'flowers', tree: 'tree fruit' };
const hasTrait = (sp, k) => k === 'regrow' ? !!sp?.genome.regrow : k === 'bounty' ? !!sp?.genome.traits?.multiHarvest : !!sp?.genome.traits?.[k];

// Build 402: once the online shop is open the board posts nothing new (buyers order through the shop); contracts taken
// before run on to their date as they always did
const posting = state => contractsOn(state) && !shopOpen(state);
export function contractsOf(state) {
  const C = state.contracts || (state.contracts = { standing: 0, done: 0, failed: 0, offers: [], active: [], next: 1 });
  if (posting(state) && !C.offers.length && C.offerDay !== dayOf(state)) refillOffers(state);   // the first offers come with the board (Build 237: bought, after the truck)
  if (posting(state) && !C.wanted && C.wantedDay !== dayOf(state)) refreshWanted(state);   // and the first wanted notice
  if (posting(state) && C.bulkDay !== dayOf(state)) refreshBulk(state);   // Build 237: and, once you've filled a few, a bulk order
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
  if (c.trait2 && !hasTrait(sp, c.trait2)) return false;
  if (c.minHeat && !((sp.genome.heat || 0) >= c.minHeat)) return false;
  return true;
}
export function specText(state, c) {
  const what = c.species ? (state.species[c.species]?.name || 'crops') : c.family ? FAMILY_WORDS[c.family] : 'crops';
  const bits = [`${c.qty} ${c.dried ? 'dried ' : ''}${what}`];
  if (c.trait) bits.push(TRAIT_WORDS[c.trait] + (c.trait2 ? ' ' + TRAIT_AND[c.trait2] : ''));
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

// ---------- bulk orders ----------
// Build 237: once you have filled `bulk.after` contracts, one bulk order at a time goes up on the board: a crop you sell
// every night, `bulk.nights` nights of what you sell of it, with a few nights over to do it in. Paid in full like any
// contract, with a bigger bonus (and more standing) when it is filled; it doesn't take one of your contract slots.
// What you sell of each crop a night is kept as a running average (C.sold), from the farm's own tally.
export function noteSold(state) {
  const C = state.contracts; if (!C) return; const now = Object.fromEntries(Object.entries(state.stats?.crops || {}).map(([id, c]) => [id, c.sold || 0]));
  if (C.soldAt) { const k = K().bulk.keep; C.sold = C.sold || {}; for (const id of new Set([...Object.keys(now), ...Object.keys(C.sold)])) { const v = (C.sold[id] || 0) * k + Math.max(0, (now[id] || 0) - (C.soldAt[id] || 0)) * (1 - k); if (v >= 0.5) C.sold[id] = Math.round(v * 10) / 10; else delete C.sold[id]; } }
  C.soldAt = now;
}
export const bulkOpen = state => (state.contracts?.done || 0) >= K().bulk.after;
export function refreshBulk(state) {
  const C = state.contracts, day = dayOf(state), B = K().bulk; C.bulkDay = day;
  if (C.bulk && C.bulk.until >= day) return;
  C.bulk = null; if (!bulkOpen(state) || C.active.some(c => c.bulk) || creditOf(state) <= CONFIG.loan.credit.cellar) return;   // Build 240: no wholesaler deals with a farm of poor name
  const r = makeRng(hashString(`bulk:${state.seed}:${day}:${C.next}`)), pool = knownPool(state).filter(sp => sp.grown && (C.sold?.[sp.id] || 0) * B.nights[1] >= B.min);   // only a crop you sell enough of to fill one
  if (!pool.length) return;
  const weigh = sp => C.sold[sp.id] * sp.value;
  let roll = r() * pool.reduce((a, sp) => a + weigh(sp), 0), sp = pool[pool.length - 1]; for (const p of pool) { roll -= weigh(p); if (roll <= 0) { sp = p; break; } }
  const nightly = C.sold[sp.id], nights = r.range(B.nights[0], B.nights[1]);
  const qty = Math.max(B.min, Math.round(nightly * nights / 50) * 50), each = Math.round(salePrice(state, { species: sp.id }) * 100) / 100;
  C.bulk = { bulk: true, species: sp.id, qty, each, bonus: B.bonus, buyer: r.pick(['A wholesaler', 'A supermarket chain', 'A food distributor', 'A cannery', 'An army quartermaster']), id: C.next++,
    days: Math.ceil(qty / Math.max(1, nightly)) + B.slack, until: day + B.onBoard - 1, nightly };
}

// ---------- wanted notices ----------
// Build 201: one notice at a time asks for something none of your varieties is yet, one cross away: a family with a
// trait some other variety of yours has (roots that regrow), two traits you have apart in one variety, or more heat than
// your hottest. It stays pinned for a fortnight and can only be taken once something you grow fits, so you breed first
// and commit after. It pays `wantedPay` times full price, and the usual bonus.
function wantedChoices(state) {
  const P = knownPool(state), out = [], traits = Object.keys(TRAIT_WORDS).filter(k => P.some(sp => hasTrait(sp, k))), fams = [...new Set(P.map(sp => sp.genome.family))];
  const best = f => Math.max(0, ...P.filter(f).map(sp => sp.value));
  for (const k of traits) for (const f of fams) if (!P.some(sp => sp.genome.family === f && hasTrait(sp, k))) out.push({ family: f, trait: k, ref: Math.max(best(sp => sp.genome.family === f), best(sp => hasTrait(sp, k))) });
  for (let i = 0; i < traits.length; i++) for (let j = i + 1; j < traits.length; j++) if (!P.some(sp => hasTrait(sp, traits[i]) && hasTrait(sp, traits[j]))) out.push({ trait: traits[i], trait2: traits[j], ref: Math.max(best(sp => hasTrait(sp, traits[i])), best(sp => hasTrait(sp, traits[j]))) });
  const hot = Math.max(0, ...P.map(sp => sp.genome.heat || 0)); if (hot >= 0.3 && hot < 0.95) out.push({ minHeat: Math.min(1, Math.ceil((hot + 0.04) * 20) / 20), ref: best(sp => (sp.genome.heat || 0) === hot), heat: true });
  return out;
}
export function refreshWanted(state) {
  const C = state.contracts, day = dayOf(state); C.wantedDay = day;
  if (C.wanted && C.wanted.until >= day) return;
  C.wanted = null;
  const r = makeRng(hashString(`wanted:${state.seed}:${day}:${C.next}`)), opts = wantedChoices(state); if (!opts.length) return;
  const w = r.pick(opts), tier = contractTier(state), { ref, heat, ...spec } = w;
  C.wanted = { ...spec, wanted: true, id: C.next++, buyer: r.pick(heat ? BUYERS.heat : spec.family ? BUYERS[spec.family] : BUYERS.any), qty: Math.max(10, Math.round(K().qty[tier] * K().wantedQty / 5) * 5), days: K().days[tier] + 2, each: Math.round(ref * K().wantedPay * 100) / 100, premium: K().wantedPay, until: day + K().wantedDays - 1 };
}
// which of your varieties have each half of what a notice wants: the parents to cross
export function wantedHalves(state, w) {
  const P = knownPool(state), names = f => [...new Set(P.filter(f).sort((a, b) => b.value - a.value).map(sp => sp.name))].slice(0, 3);
  if (w.minHeat) return [['Your hottest', names(sp => (sp.genome.heat || 0) >= 0.3)]];
  const cap = ([h, ns]) => [h[0].toUpperCase() + h.slice(1), ns];
  return [[w.family ? FAMILY_WORDS[w.family][0].toUpperCase() + FAMILY_WORDS[w.family].slice(1) : TRAIT_WORDS[w.trait].replace(/^(that|with) /, '').replace(/^are /, ''), names(sp => w.family ? sp.genome.family === w.family : hasTrait(sp, w.trait))],
    [w.family ? TRAIT_WORDS[w.trait].replace(/^(that|with) /, '').replace(/^are /, '') : TRAIT_WORDS[w.trait2].replace(/^(that|with) /, '').replace(/^are /, ''), names(sp => hasTrait(sp, w.family ? w.trait : w.trait2))]].map(cap);
}

// ---------- the pallet ----------
export const palletTiles = state => objTiles(state, 'pallet');
export const palletCount = o => (o?.items || []).reduce((n, it) => n + it.qty, 0);
const pileKey = it => `${it.species}:${it.q || 0}${it.product ? ':' + it.product : ''}`;
// what each active contract still needs once the pallets' loads are counted against them, oldest first
// Build 229: crops a filter has sent off toward the pallets and not yet arrived, so the filter stops once enough are on their way
// (not when the contract is paid). An entry that never arrives (the belt was changed) lapses after EN_ROUTE_MINS.
const EN_ROUTE_MINS = 180;
export function noteEnRoute(state, it) { const C = state.contracts; if (!C) return; C.enRoute = (C.enRoute || []).filter(e => state.minutes - e.t < EN_ROUTE_MINS); C.enRoute.push({ species: it.species, q: it.q || 0, ...(it.product ? { product: it.product } : {}), qty: 1, t: state.minutes }); }
function stillNeeds(state, onTheWay = false) {
  const C = contractsOf(state), need = new Map(C.active.map(c => [c.id, c.qty - c.delivered]));
  const coming = onTheWay ? (C.enRoute || []).filter(e => state.minutes - e.t < EN_ROUTE_MINS) : [];
  for (const it of [...palletTiles(state).flatMap(({ t }) => t.obj.items || []), ...coming]) { let left = it.qty; for (const c of C.active) { if (!left) break; if (!fits(state, c, it)) continue; const k = Math.min(need.get(c.id), left); need.set(c.id, need.get(c.id) - k); left -= k; } }
  return need;
}
// how many of each contract's crops sit on the pallets now, not yet taken
export const onPallets = state => { const need = stillNeeds(state); return new Map((state.contracts?.active || []).map(c => [c.id, c.qty - c.delivered - need.get(c.id)])); };
export function palletRoomFor(state, it, onTheWay = false) { const C = state.contracts; if (!C?.active.length) return 0; const need = stillNeeds(state, onTheWay); return C.active.reduce((n, c) => n + (fits(state, c, it) ? need.get(c.id) : 0), 0); }
export const contractWants = (state, it) => palletRoomFor(state, it, true) > 0;   // Build 229: counting what's already on its way
// as much of each pile as the contracts still want goes onto the pallet; the rest stays where it was
export function palletTake(state, pallet, load) {
  let moved = 0; pallet.items = pallet.items || [];
  for (let i = 0; i < load.length; i++) {
    const it = load[i], take = Math.min(it.qty, palletRoomFor(state, it)); if (take <= 0) continue;
    const key = pileKey(it), have = pallet.items.find(p => pileKey(p) === key);
    if (have) have.qty += take; else pallet.items.push({ species: it.species, q: it.q || 0, qty: take, ...(it.product ? { product: it.product } : {}) });
    { const C = state.contracts; if (C?.enRoute?.length) { let n = take; C.enRoute = C.enRoute.filter(e => !(n > 0 && pileKey(e) === key && n-- > 0)); } }   // Build 229: arrived: off the list
    it.qty -= take; moved += take; if (!it.qty) { load.splice(i, 1); i--; }
  }
  return moved;
}
export function putOnPallet(state, inv, slotIndex, x, y) {
  const t = tileAt(state.world, x, y), it = inv.slots[slotIndex]; if (t?.obj?.kind !== 'pallet' || !it) return { ok: false, msg: '' };
  if (it.kind !== 'crop' && it.kind !== 'product') return { ok: false, msg: 'Only crops and dried goods go on the pallet' };
  const pile = [{ species: it.species, q: it.q || 0, qty: it.qty, ...(it.product ? { product: it.product } : {}) }], n = palletTake(state, t.obj, pile);
  if (!n) { const C = state.contracts, wanting = (C?.active || []).filter(c => fits(state, c, pile[0]));   // Build 226: a contract that takes this but has all it needs is full, not uninterested
    return { ok: false, msg: wanting.length ? (wanting.length === 1 ? 'That contract is full' : 'Those contracts are full') : C?.active.length ? 'None of your contracts wants that' : 'No contract on: take one at the board' }; }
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
  const C = contractsOf(state), i = C.offers.findIndex(o => o.id === id), isW = C.wanted?.id === id, isB = C.bulk?.id === id; if (i < 0 && !isW && !isB) return { ok: false, msg: 'That offer has gone' };
  if (!contractsOn(state)) return { ok: false, msg: 'You need the contract board first' };
  if (shopOpen(state)) return { ok: false, msg: 'The board takes no new contracts now: buyers order through the online shop' };   // Build 402
  if (isW && !fitting(state, C.wanted).length) return { ok: false, msg: 'Nothing you grow fits it yet: breed one first' };
  if (isB && C.active.some(c => c.bulk)) return { ok: false, msg: 'One bulk order at a time' };
  if (!isB && C.active.filter(c => !c.bulk).length >= contractSlots(state)) return { ok: false, msg: `You can run ${contractSlots(state) === 1 ? 'one contract' : contractSlots(state) + ' contracts'} at a time: standing brings more` };
  const o = isW ? C.wanted : isB ? C.bulk : C.offers.splice(i, 1)[0], day = dayOf(state); if (isW) C.wanted = null; if (isB) C.bulk = null;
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
      const pay = Math.round(salePrice(state, it) * (c.premium || 1) * k * 100) / 100; c.delivered += k; c.paid = Math.round((c.paid + pay) * 100) / 100; it.qty -= k; out.paid += pay; out.n += k; earn(state, 'contracts', pay); tally(state, it.species, 'sold', k); state.stats.sold = (state.stats.sold || 0) + k;
    }
    t.obj.items = (t.obj.items || []).filter(it => it.qty > 0);
    for (const it of t.obj.items.splice(0)) { const left = addItem(state.chest, { kind: it.product ? 'product' : 'crop', species: it.species, q: it.q || 0, qty: it.qty, ...(it.product ? { product: it.product } : {}) }); if (left) t.obj.items.push({ ...it, qty: left }); }
  }
  out.paid = Math.round(out.paid * 100) / 100;
  if (out.n) out.lines.push(`The truck took ${out.n} off the contract pallet: +${formatMoney(out.paid)}.`);
  for (const c of C.active.slice()) {
    if (c.delivered >= c.qty) { const bonus = Math.round(c.paid * (c.bonus ?? K().bonus) * 100) / 100; out.paid += bonus; earn(state, 'contracts', bonus); C.standing += c.bulk ? K().bulk.standing : 1; C.done++; creditMove(state, c.bulk ? CONFIG.loan.credit.bulk : CONFIG.loan.credit.contract); C.active.splice(C.active.indexOf(c), 1); out.lines.push(`${c.buyer} has all ${c.qty}: contract done, +${formatMoney(bonus)} bonus. Standing ${C.standing}.`); }
    else if (day >= c.due) { const fee = forfeitOf(c); out.paid -= fee; C.standing = Math.max(0, C.standing - 1); C.failed++; C.active.splice(C.active.indexOf(c), 1); out.lines.push(`${c.buyer}'s contract ran out ${c.qty - c.delivered} short: ${formatMoney(fee)} forfeit, and your standing slips.`); }
  }
  out.paid = Math.round(out.paid * 100) / 100;
  state.money = Math.max(0, Math.round((state.money + out.paid) * 100) / 100);
  noteSold(state);   // Build 237: what you sell of each crop a night, for the size of a bulk order
  if (posting(state)) { const had = C.wanted?.id; refreshWanted(state); if (C.wanted && C.wanted.id !== had) out.lines.push(`A wanted notice is up on the board: ${specText(state, C.wanted)}.`); }
  if (posting(state)) { const hb = C.bulk?.id; refreshBulk(state); if (C.bulk && C.bulk.id !== hb) out.lines.push(`A bulk order is up on the board: ${specText(state, C.bulk)}, ${formatMoney(contractValue(C.bulk))} all told.`); }
  if (posting(state)) { refillOffers(state); if (C.offers.length) out.lines.push(`${C.offers.length} ${C.offers.length === 1 ? 'contract offer is' : 'contract offers are'} on the board in the bay.`); }
  return out;
}

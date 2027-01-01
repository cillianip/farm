// The kitchen's ladder (Build 258): each rung opens on what the one before has sold, and only what sold at Good or better
// counts (until Build 796 only the first dozen of a kind a night did): make it by hand, prove it sells, automate it, and that pays for the next dish. A machine costs more for each one
// you have; machines two dishes share are bought once. A kitchen opened before this build has every rung it had.
import { CONFIG } from './config.js';
import { objTiles } from './sim.js';
import { known } from './known.js';

const K = () => CONFIG.kitchen;
export const GOOD = 2;   // the grade that counts
export const dishType = dish => dish === 'jam' || dish === 'soup' || dish === 'pie' || dish === 'butter' || dish === 'cheese' || dish === 'icecream' || dish === 'ale' ? dish : 'bread';   // 650: ale too   // Build 363: butter is its own; 612: cheese and ice cream theirs
export const soldOf = (state, type) => type === 'icecream' ? (state.icecream?.sold || 0) : (state.kitchen?.sold?.[type] || 0);   // 612: ice cream counts the tubs its truck and store sold
// Build 612 (Cillian): mastery. The sold count of a dish earns a standing multiplier on every one made from then on, by tiers,
// never lost; the grade is this jar, mastery is you. Applied to `each` when the dish is made, so it flows through the van, the
// shop, the truck and the train unchanged; the item carries `mt`, the tier it was made under, for the pips on its icon
export const MASTERY_TYPES = ['jam', 'bread', 'soup', 'pie', 'cheese', 'icecream'];
export const masteryTier = (state, dish) => { const M = K().mastery, n = soldOf(state, dishType(dish)); let t = 0; while (t < M.tiers.length && n >= M.tiers[t]) t++; return t; };
export const masteryMult = (state, dish) => { const t = masteryTier(state, dish); return t ? K().mastery.mults[t - 1] : 1; };
export const masteryNext = (state, dish) => { const M = K().mastery, t = masteryTier(state, dish); return t < M.tiers.length ? { at: M.tiers[t], mult: M.mults[t] } : null; };
export const masteryWords = (state, dish) => { const n = soldOf(state, dishType(dish)), m = masteryMult(state, dish), nx = masteryNext(state, dish); return `${n} sold` + (m > 1 ? ` · ×${m}` : '') + (nx ? ` · ×${nx.mult} at ${nx.at}` : ' · the top'); };
export const rungs = () => K().ladder;
const metNeed = (state, R) => (!R.need || Object.entries(R.need).every(([t, n]) => soldOf(state, t) >= n)) && (!R.people || known(state) >= R.people) && (!R.stall || !!state.unlocks?.stall);   // Build 836: cakes want customers too
// open: its things can be ordered. ready: its need is met but its fee isn't paid
export function rungState(state, R) { if (!state.kitchen?.on) return 'shut'; if (state.kitchen.all && !R.people || state.kitchen.rungs?.[R.id] && (R.fee || !R.need || state.kitchen.rungs[R.id] === true)) return 'open'; if (!metNeed(state, R)) return 'shut'; return R.fee && !state.kitchen.rungs?.[R.id] ? 'ready' : 'open'; }
export const rungOf = id => rungs().find(R => R.items.includes(id)) || null;
const typeWord = { jam: 'jars of jam', bread: 'bags of bread', soup: 'tubs of soup', pie: 'pies', ale: 'bottles of ale' };
export const needWords = (state, R) => Object.entries(R.need || {}).map(([t, n]) => `${n} ${typeWord[t]} sold at Good or better (${Math.min(n, soldOf(state, t))} so far)`).concat(R.stall && !state.unlocks?.stall ? ['a market stall licence'] : [], R.people && known(state) < R.people ? [`${R.people} people who know your farm (${Math.floor(known(state))} so far)`] : []).join(', ');
// why a thing can't be ordered yet, or null
export function rungBlock(state, id) { const R = rungOf(id); if (!R) return null; const st = rungState(state, R); return st === 'open' ? null : st === 'ready' ? `Open ${R.name} first` : `Needs ${needWords(state, R)}`; }
// Build 259: which how-to card each thing belongs to, and the first card you haven't been shown of a rung that is open
export const HOWTO = { caketable: ['cake', 'hand'], churn: ['butter', 'hand'], cheesevat: ['cheese', 'hand'], stove: ['jam', 'hand'], sugarworks: ['jam', 'hand'], cutboard: ['jam', 'hand'], kettle: ['jam', 'machine'], packer: ['jam', 'machine'], chopper: ['jam', 'machine'], mill: ['bread', 'hand'], crock: ['bread', 'hand'], bowl: ['bread', 'hand'], oven: ['bread', 'hand'], mixer: ['bread', 'machine'], proofer: ['bread', 'machine'], tunnel: ['bread', 'machine'], vat: ['bread', 'machine'], tubs: ['soup', 'hand'], stockpot: ['soup', 'machine'], mashtun: ['ale', 'hand'], copper: ['ale', 'hand'], hopseeds: ['ale', 'hand'] ,   /* 653 */ piefill: ['pie', 'machine']};
export const RUNG_CARD = { jam: ['jam', 'hand'], jamline: ['jam', 'machine'], bakery: ['bread', 'hand'], breadline: ['bread', 'machine'], brewery: ['ale', 'hand'], soup: ['soup', 'hand'], soupline: ['soup', 'machine'], pie: ['pie', 'hand'], cake: ['cake', 'hand'], pieline: ['pie', 'machine'] };
export function newCard(state) { if (!state.kitchen?.on || state.kitchen.all) return null; const seen = state.kitchen.cards || {}, R = rungs().find(R => RUNG_CARD[R.id] && !seen[R.id] && rungState(state, R) === 'open'); return R ? { id: R.id, card: RUNG_CARD[R.id], name: R.title || R.name } : null; }
export function cardSeen(state, id) { if (state.kitchen) state.kitchen.cards = { ...(state.kitchen.cards || {}), [id]: true }; }
// what the next of a machine costs: more for each you have, set out, in hand, in a chest or on its way
export function machinesOwned(state, kind) {
  const inInv = inv => (inv?.slots || []).reduce((a, it) => a + (it?.kind === kind ? it.qty : 0), 0);
  let n = objTiles(state, kind).length + inInv(state.inventory) + inInv(state.chest) + (state.carriedThing?.kind === kind ? 1 : 0) + (state.orders || []).filter(o => o.id === kind).length + (state.parcels || []).filter(p => p.id === kind).length;
  for (const t of state.world.tiles) if (t?.obj?.kind === 'chest') n += inInv(t.obj); return n;
}
export const machinePrice = (state, kind) => Math.round(K()[kind].price * Math.pow(K().copyGrowth, machinesOwned(state, kind)) / 10) * 10;
// the count, by type, of what sold at Good or better
export function noteVan(state, dish, grade, n) { if (grade < GOOD) return; const S = state.kitchen.sold = state.kitchen.sold || {}, t = dishType(dish); S[t] = (S[t] || 0) + n; }

// The kitchen's ladder (Build 258): each rung opens on what the one before has sold, and only what sold at Good or better
// and at full price (the first dozen of a kind a night) counts, so a few kinds climb it faster than a heap of one: make it by hand, prove it sells, automate it, and that pays for the next dish. A machine costs more for each one
// you have; machines two dishes share are bought once. A kitchen opened before this build has every rung it had.
import { CONFIG } from './config.js';
import { objTiles } from './sim.js';

const K = () => CONFIG.kitchen;
export const GOOD = 2;   // the grade that counts
export const dishType = dish => dish === 'jam' || dish === 'soup' || dish === 'pie' || dish === 'butter' ? dish : 'bread';   // Build 363: butter is its own
export const soldOf = (state, type) => state.kitchen?.sold?.[type] || 0;
export const rungs = () => K().ladder;
const metNeed = (state, R) => !R.need || Object.entries(R.need).every(([t, n]) => soldOf(state, t) >= n);
// open: its things can be ordered. ready: its need is met but its fee isn't paid
export function rungState(state, R) { if (!state.kitchen?.on) return 'shut'; if (state.kitchen.all || state.kitchen.rungs?.[R.id] && (R.fee || !R.need || state.kitchen.rungs[R.id] === true)) return 'open'; if (!metNeed(state, R)) return 'shut'; return R.fee && !state.kitchen.rungs?.[R.id] ? 'ready' : 'open'; }
export const rungOf = id => rungs().find(R => R.items.includes(id)) || null;
const typeWord = { jam: 'jars of jam', bread: 'bags of bread', soup: 'tubs of soup', pie: 'pies' };
export const needWords = (state, R) => Object.entries(R.need || {}).map(([t, n]) => `${n} ${typeWord[t]} sold at Good or better and at full price (${Math.min(n, soldOf(state, t))} so far)`).join(', ');
// why a thing can't be ordered yet, or null
export function rungBlock(state, id) { const R = rungOf(id); if (!R) return null; const st = rungState(state, R); return st === 'open' ? null : st === 'ready' ? `Open ${R.name} first` : `Needs ${needWords(state, R)}`; }
// Build 259: which how-to card each thing belongs to, and the first card you haven't been shown of a rung that is open
export const HOWTO = { churn: ['butter', 'hand'], cheesevat: ['cheese', 'hand'], stove: ['jam', 'hand'], sugarworks: ['jam', 'hand'], cutboard: ['jam', 'hand'], kettle: ['jam', 'machine'], packer: ['jam', 'machine'], chopper: ['jam', 'machine'], mill: ['bread', 'hand'], crock: ['bread', 'hand'], bowl: ['bread', 'hand'], oven: ['bread', 'hand'], mixer: ['bread', 'machine'], proofer: ['bread', 'machine'], tunnel: ['bread', 'machine'], vat: ['bread', 'machine'], tubs: ['soup', 'hand'], stockpot: ['soup', 'machine'] , piefill: ['pie', 'machine']};
export const RUNG_CARD = { jam: ['jam', 'hand'], jamline: ['jam', 'machine'], bakery: ['bread', 'hand'], breadline: ['bread', 'machine'], soup: ['soup', 'hand'], soupline: ['soup', 'machine'], pie: ['pie', 'hand'], pieline: ['pie', 'machine'] };
export function newCard(state) { if (!state.kitchen?.on || state.kitchen.all) return null; const seen = state.kitchen.cards || {}, R = rungs().find(R => RUNG_CARD[R.id] && !seen[R.id] && rungState(state, R) === 'open'); return R ? { id: R.id, card: RUNG_CARD[R.id] } : null; }
export function cardSeen(state, id) { if (state.kitchen) state.kitchen.cards = { ...(state.kitchen.cards || {}), [id]: true }; }
// what the next of a machine costs: more for each you have, set out, in hand, in a chest or on its way
export function machinesOwned(state, kind) {
  const inInv = inv => (inv?.slots || []).reduce((a, it) => a + (it?.kind === kind ? it.qty : 0), 0);
  let n = objTiles(state, kind).length + inInv(state.inventory) + inInv(state.chest) + (state.carriedThing?.kind === kind ? 1 : 0) + (state.orders || []).filter(o => o.id === kind).length + (state.parcels || []).filter(p => p.id === kind).length;
  for (const t of state.world.tiles) if (t?.obj?.kind === 'chest') n += inInv(t.obj); return n;
}
export const machinePrice = (state, kind) => Math.round(K()[kind].price * Math.pow(K().copyGrowth, machinesOwned(state, kind)) / 10) * 10;
// the van's count, by type, of what sold at Good or better and at full price
export function noteVan(state, dish, grade, n) { if (grade < GOOD) return; const S = state.kitchen.sold = state.kitchen.sold || {}, t = dishType(dish); S[t] = (S[t] || 0) + n; }

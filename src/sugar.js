// Sugar that remembers its crop (Build 796, Cillian: sugar like flour). A pile of sugar carries the root it was boiled from and
// its stars. What holds sugar keeps its old count (`sugar`, `sugarBox`, `made`) and, beside it, the piles of the kinds in it;
// whatever the piles don't account for is plain sugar, as all of it was before this build. Kinds are used first in, first out.
import { CONFIG } from './config.js';
import { addItem, removeFromSlot } from './items.js';
import { pilePrice, cookedWorth, sugarYield } from './kitchen.js';
import { flourTint } from './bakery.js';

const Z = () => CONFIG.kitchen.sugar, r2 = v => Math.round(v * 100) / 100;
export const sugarItem = (state, p) => p?.species && state.species[p.species] ? { kind: 'sugar', species: p.species, q: p.q || 0, qty: p.qty, tint: flourTint(state, state.species[p.species]) } : { kind: 'sugar', qty: p?.qty || 0 };
// what a spoon is worth: its root's price shared between the spoons it makes, never under plain sugar's
export const spoonWorth = (state, p) => p?.species && state.species[p.species] ? Math.max(Z().worth, r2(pilePrice(state, p) / sugarYield(state.species[p.species]))) : Z().worth;
// k spoons of a kind into the piles beside a count (plain sugar needs none)
export function sugAdd(o, key, it, k) { if (!it?.species || k <= 0) return; const L = o[key] = o[key] || [], q = it.q || 0, h = L.find(p => p.species === it.species && (p.q || 0) === q); if (h) h.qty += k; else L.push({ species: it.species, q, qty: k }); }
// the kinds in the first n spoons, without taking them: [{ species, q, qty }], plain sugar last and nameless
export function sugFirst(list, n) { const out = []; for (const p of list || []) { if (n <= 0) break; const k = Math.min(n, p.qty); out.push({ species: p.species, q: p.q || 0, qty: k }); n -= k; } if (n > 1e-9) out.push({ qty: n }); return out; }
// n spoons used: off the piles (the count is the caller's own to take from); the kinds that went
export function sugTake(o, key, n) { const got = sugFirst(o[key], n); if (!o[key]) return got; let m = n; for (const p of o[key]) { const k = Math.min(m, p.qty); p.qty -= k; m -= k; } o[key] = o[key].filter(p => p.qty > 1e-9); if (!o[key].length) delete o[key]; return got; }
export const named = list => (list || []).filter(p => p.species).map(p => ({ ...p }));
export const sugarItems = (state, list, n) => sugFirst(list, n).map(p => sugarItem(state, p));
// what n spoons add up to
export const sugarRaw = (state, list, n) => sugFirst(list, n).reduce((a, p) => a + spoonWorth(state, p) * p.qty, 0);
export const sugarCooked = (state, list, n, mult, share = 1) => sugFirst(list, n).reduce((a, p) => a + cookedWorth(spoonWorth(state, p), mult, share) * p.qty, 0);
export const sugarHeat = (state, list, n, crops) => crops ? sugFirst(list, n).reduce((a, p) => a + (state.species[p.species]?.genome.heat || 0) * p.qty, 0) / crops * Z().heat : 0;
// its stars in the dish's score: `star` for each star a spoon has on average, in full from the usual spoon to four crops
export const sugarLift = (list, n, crops) => n && crops ? sugFirst(list, n).reduce((a, p) => a + (p.q || 0) * p.qty, 0) / n * Z().star * Math.min(1, n * 4 / crops) : 0;
export const sugarLead = (list, n) => named(sugFirst(list, n)).sort((a, b) => b.qty - a.qty)[0]?.species || null;
// a spoon out of your pockets or the porch chest: of one kind if asked for ({ species, q }), or the first there is
export function grabSugar(state, want = null) {
  for (const inv of [state.inventory, state.chest]) { const i = inv.slots.findIndex(it => it?.kind === 'sugar' && (!want || ((it.species || '') === (want.species || '') && (it.q || 0) === (want.q || 0)))); if (i >= 0) { const { qty, ...it } = inv.slots[i]; removeFromSlot(inv, i, 1); return it; } } return null;
}
// the kinds to hand, pockets and porch chest together
export function sugarHand(state) { const out = []; for (const inv of [state.inventory, state.chest]) for (const it of inv.slots) { if (it?.kind !== 'sugar') continue; const h = out.find(p => (p.species || '') === (it.species || '') && (p.q || 0) === (it.q || 0)); if (h) h.qty += it.qty; else out.push({ ...it }); } return out; }
// up to n spoons back to your pockets, the last kind put in first; how many went
export function giveSugar(state, o, count, key, n = Infinity) {
  let moved = 0, want = Math.min(n, o[count] || 0); const plain = () => (o[count] || 0) - (o[key] || []).reduce((a, p) => a + p.qty, 0);
  while (want > 0) { const L = o[key] || [], p = plain() >= 1 ? null : L[L.length - 1], k = Math.min(want, p ? p.qty : Math.max(plain(), L.length ? 0 : want)); if (!(k > 0)) break;
    const left = addItem(state.inventory, sugarItem(state, { ...(p || {}), qty: k })), went = k - left; if (p) { p.qty -= went; if (!(p.qty > 0)) L.pop(); if (!L.length) delete o[key]; } o[count] -= went; want -= went; moved += went; if (left) break; }
  return moved;
}

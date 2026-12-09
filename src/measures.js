// Build 428: a crop in numbers anyone knows, read off its genes: how much one weighs (by its family and size, fitted to the
// wild crops: a carrot ~70 g, a pumpkin ~5 kg; a giant bred one can set a record), its sugar in grams per 100 g, and its
// acidity as a pH (a lemon ~2.5, a carrot ~6). Heat is already in Scoville. And what it does to you eaten raw.
import { CONFIG } from './config.js';
import { tasteOf } from './kitchen.js';

const W = { root: [0.3, 4], bush: [0.29, 4.2], gourd: [0.35, 2.6], grain: [0.22, 1], flower: [0.17, 3.7], vine: [0.6, 4.5], tree: [0.6, 4.5] };
export const weightKg = sp => { const g = sp.genome, [F, E] = W[g.family] || [0.2, 3]; return F * Math.pow(10, E * ((g.size ?? 0.5) - 0.5)); };
export const sugarG = sp => 20 * Math.pow(Math.min(1, Math.max(0, sp.genome.sugar ?? 0.4)), 1.6);
export const acidPh = (sp, state = null) => Math.max(2, Math.min(7, 6.5 - 5 * (tasteOf(sp, state).tart || 0)));
export const weightWord = kg => kg >= 1 ? `${kg.toFixed(kg >= 10 ? 0 : 1)} kg` : `${Math.max(1, Math.round(kg * 1000))} g`;
export const sourWord = ph => ph < 3 ? 'very sour' : ph < 4 ? 'sour' : ph < 5 ? 'tangy' : 'mild';
export const sweetWord = g => g >= 14 ? 'very sweet' : g >= 9 ? 'sweet' : g >= 4 ? 'a little sweet' : 'not sweet';
// what eating one raw does (the same thresholds as eating it)
export function rawWords(sp, state = null) {
  const R = CONFIG.food.raw, t = tasteOf(sp, state), out = [];
  if ((t.sweet || 0) >= R.sweet.at) out.push('a sugar rush'); if ((t.tart || 0) >= R.sour.at) out.push('a watering mouth (thirst slower)');
  if ((sp.genome.heat || 0) >= CONFIG.food.hot.at) out.push('fired up (quicker hands, thirsty)');
  if ((t.tart || 0) >= CONFIG.food.quirks.pucker.at) out.push('a sour face'); if (/garlic/i.test(sp.name || '')) out.push('garlic breath (animals keep away)'); if (/onion/i.test(sp.name || '')) out.push('onion tears');   // Build 431
  return out;
}

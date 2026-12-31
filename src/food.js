// Build 270: what eating does to you. A dish leaves an effect for a while: good ones from good cooking (soup warms you
// through, bread keeps you steady, jam gives a sugar rush and then a dip, an Excellent dish leaves you well fed), bad ones
// from heat, salt and food that is Poor or going off. Each runs on game minutes; it shows as an icon by the bars and a sign
// on you. They work through the bars you already have: how fast hunger and thirst go down, how fast you walk, what work costs.
import { CONFIG } from './config.js';
import { freshness } from './cold.js';

const F = () => CONFIG.food;
export const EFFECTS = {
  warm: { name: 'Warmed through', good: true, says: 'Hunger and thirst go down slower' },
  steady: { name: 'Steady', good: true, says: 'Hunger goes down slower' },
  sugar: { name: 'Sugar rush', good: true, says: 'You walk and work faster. A dip follows' },
  sour: { name: 'Mouth watering', good: true, says: 'Thirst goes down slower' },   // Build 345: from a sour crop, raw
  fed: { name: 'Well fed', good: true, says: 'Work costs half the energy, and your energy bar is bigger' },
  dip: { name: 'Sugar dip', good: false, says: 'You walk a little slower' },
  hot: { name: 'Fired up', good: true, says: 'You work faster; thirst goes down faster' },   // Build 431: a chilli fires you up
  salty: { name: 'Too salty', good: false, says: 'Thirst goes down faster' },
  queasy: { name: 'Queasy', good: false, says: 'You walk slower' },
  // Build 431: the funny ones, short and harmless
  garlic: { name: 'Garlic breath', good: false, says: 'Hens and cows keep their distance' },
  tears: { name: 'Onion tears', good: false, says: 'Your eyes are watering' },
  pucker: { name: 'Sour face', good: false, says: 'That was very sour' },
  freeze: { name: 'Brain freeze', good: false, says: 'You can\'t move for a moment' },
  coma: { name: 'Food coma', good: false, says: 'Three big meals: you walk at half pace and yawn' },
  hiccup: { name: 'Hiccups', good: false, says: 'Ate too fast: hic! Every hic stops you a moment and jolts you sideways' },   // Build 507
  tipsy: { name: 'Tipsy', good: false, says: 'The ale: your feet wander a little for a while' },   // Build 545
};
export const ORDER = ['fed', 'warm', 'steady', 'sugar', 'sour', 'dip', 'hot', 'salty', 'queasy', 'garlic', 'tears', 'pucker', 'freeze', 'coma', 'hiccup', 'tipsy'];
const effs = state => state.effects || (state.effects = {});
// how strong an effect is now (0 when it isn't on you)
export const fx = (state, k) => { const e = state.effects?.[k]; return e && e.until > state.minutes ? e.power : 0; };
// what is on you, in order: { k, name, good, says, power, left (minutes), share (of its time still to run) }
// Build 819 (Cillian: stronger drinks another kind of tipsy): small beer I, ale and the bar's mug II, strong III; drinks add up
export const tipsyLevel = p => { const L = CONFIG.brew.drink.levels; return !(p > 0) ? 0 : p >= L[1] - 1e-9 ? 3 : p >= L[0] - 1e-9 ? 2 : 1; };
export const tipsyOf = state => tipsyLevel(fx(state, 'tipsy'));
export const tipsyWord = state => ['', 'Tipsy I', 'Tipsy II', 'Tipsy III'][tipsyOf(state)];
const TIPSY_SAYS = ['', 'Rosy cheeks, and your feet wander a little', 'You stumble now and then, and the edges go soft', 'Seeing double. Was that tree always a cow?'];
export const activeEffects = state => ORDER.filter(k => fx(state, k) > 0).map(k => { const e = state.effects[k], left = e.until - state.minutes; return { k, ...EFFECTS[k], ...(k === 'tipsy' ? { name: tipsyWord(state), says: TIPSY_SAYS[tipsyOf(state)] } : {}), power: e.power, from: e.from, left, share: Math.max(0, Math.min(1, left / Math.max(1, e.until - e.from))) }; });
// a fresh dose: as long again from now, and the stronger of the two
export function addEffect(state, k, mins, power = 1) {
  if (!(mins > 0) || !(power > 0)) return; const E = effs(state), now = state.minutes, was = fx(state, k) ? E[k] : null;
  E[k] = { from: now, until: Math.max(now + mins, was?.until || 0), power: Math.round(Math.max(power, was?.power || 0) * 100) / 100 };
}
// each tick: what has run out goes; a sugar rush that ends leaves a dip
export function effectsTick(state) {
  const E = state.effects; if (!E) return;
  for (const k of Object.keys(E)) { if (E[k].until > state.minutes) continue; const p = E[k].power; delete E[k];
    if (k === 'sugar') { addEffect(state, 'dip', F().dip.mins, p); state.energy = Math.max(0, state.energy - F().dip.energy * p); }
    if (k === 'tipsy') { const D = CONFIG.brew.drink, lv = tipsyLevel(p); if (lv > 1) addEffect(state, 'tipsy', D.stepMins, D.stepTo[lv - 2]); }   // Build 819: a level at a time
    if (k === 'fed') state.energy = Math.min(state.energy, state.energyMax); }   // Build 431: the bigger bar goes with it
}
// Build 431: the energy bar's top: bigger while you are well fed
export const energyCap = state => state.energyMax + (fx(state, 'fed') > 0 ? F().fed.bonus : 0);
// how fast your hands are: a sugar rush and a chilli speed them up (a multiplier on how long a job takes)
export const actMul = state => (1 - F().sugar.act * fx(state, 'sugar')) * (1 - F().hot.act * Math.min(1, fx(state, 'hot')));
// what they do to the bars, walking and work
export const hungerMul = state => Math.max(0.3, (1 - F().warm.hunger * fx(state, 'warm')) * (1 - F().steady.hunger * fx(state, 'steady')));
export const thirstMul = state => Math.max(0.3, (1 - F().warm.thirst * fx(state, 'warm')) * (1 - F().raw.sour.thirst * fx(state, 'sour')) * (1 + F().hot.thirst * fx(state, 'hot')) * (1 + F().salty.thirst * fx(state, 'salty')));
export const walkMul = state => fx(state, 'freeze') > 0 ? 0 : (1 + F().sugar.walk * fx(state, 'sugar')) * (1 - F().dip.walk * fx(state, 'dip')) * (1 - F().queasy.walk * fx(state, 'queasy')) * (1 - F().coma.walk * fx(state, 'coma'));   // Build 431: brain freeze stops you; a food coma slows you
export const workMul = state => 1 - F().fed.work * fx(state, 'fed');
// how strong the good of a dish this well made is
const power = grade => F().power[Math.max(0, Math.min(F().power.length - 1, grade || 0))];
const len = (mins, p) => Math.round(mins * (0.5 + 0.5 * Math.min(1, p)));
// the bad of a food, from its heat, salt, grade and freshness (a raw crop has only its heat); words for the float
export function badOf(state, food) {
  const out = [], H = F().hot;
  if ((food.hot || 0) >= H.at) { const p = Math.min(1.6, food.hot / H.full); addEffect(state, 'hot', len(H.mins, p), p); state.thirst = Math.max(0, (state.thirst ?? 100) - H.gulp * p); out.push(food.hot >= 0.4 ? 'Fiery!' : 'Hot'); }
  if ((food.salty || 0) > 0) { const p = Math.min(1.5, food.salty); addEffect(state, 'salty', len(F().salty.mins, p), p); state.thirst = Math.max(0, (state.thirst ?? 100) - F().salty.gulp * p); out.push('Salty'); }
  const fresh = food.made != null ? freshness(food, state.minutes) : 1, Q = F().queasy;
  if (food.grade === 0 || fresh < Q.fresh) { const p = Math.max(food.grade === 0 ? 0.6 : 0, fresh < Q.fresh ? 1 - fresh / Q.fresh * 0.5 : 0); addEffect(state, 'queasy', len(Q.mins, p), p); state.energy = Math.max(0, state.energy - Q.energy * p); out.push('Queasy'); }
  return out;
}
// Build 345: what a crop eaten raw does, the same for everyone: a sour one makes the mouth water (a little thirst back, and
// thirst goes down slower for a while), a very sweet one gives a small sugar rush (the dip follows), a juicy one quenches.
// taste: tasteOf the crop; water: its share of water (textureOf). Words for the float
export function rawOf(state, taste, water = 0) {
  const R = F().raw, out = [], quench = n => { state.thirst = Math.min(100, (state.thirst ?? 100) + n); };
  if ((taste.tart || 0) >= R.sour.at) { const p = Math.round((0.4 + 0.6 * Math.min(1, (taste.tart - R.sour.at) / (R.sour.full - R.sour.at))) * 100) / 100; addEffect(state, 'sour', len(R.sour.mins, p), p); quench(R.sour.sip * p); out.push(taste.tart >= R.sour.very ? 'So sour!' : 'Sour!'); }
  if ((taste.sweet || 0) >= R.sweet.at) { const p = Math.round(R.sweet.power * (0.6 + 0.4 * Math.min(1, (taste.sweet - R.sweet.at) / (R.sweet.top - R.sweet.at))) * 100) / 100; addEffect(state, 'sugar', len(R.sweet.mins, p), p); out.push('Sweet'); }
  if (water >= R.juicy.at) { quench(R.juicy.sip * Math.min(1, water)); out.push('Refreshing'); }
  return out;
}
// the good of a dish: which effect its kind gives, as strong as its grade; Excellent or better leaves you well fed too
export function goodOf(state, kind, grade) {
  const p = power(grade), out = []; if (!p) return out;
  if (kind) { addEffect(state, kind, len(F()[kind].mins, p), p); out.push(EFFECTS[kind].name); }
  if (grade >= F().fed.grade) { const was = fx(state, 'fed') > 0; addEffect(state, 'fed', F().fed.mins, 1); if (!was) state.energy = Math.min(energyCap(state), state.energy + F().fed.bonus); out.push(EFFECTS.fed.name); }   // Build 431: the bigger bar comes full
  return out;
}
// what a tub of soup or a jar of jam fills, by how well it is made
export const dishFood = it => Math.round((F().dish[it.dish] || 0) * F().fill[Math.max(0, Math.min(F().fill.length - 1, it.grade || 0))]);
export const isEatenDish = it => it?.kind === 'dish' && !!F().dish[it.dish];
// Build 431: the funny ones from eating, and how you ate: raw garlic, raw onion, something very sour, something frozen;
// three big meals close together (a food coma), eating too fast (hiccups). Words for the float
export function quirksOf(state, { name = '', tart = 0, frozen = false, gain = 0 } = {}, roll = Math.random) {
  const Q = F().quirks, out = [], now = state.minutes, log = state.meals = (state.meals || []).filter(m => now - m.at < Q.comaWithin);
  log.push({ at: now, big: gain >= Q.big });
  if (/garlic/i.test(name)) { addEffect(state, 'garlic', Q.garlic, 1); out.push('Garlic breath!'); }
  if (/onion/i.test(name)) { addEffect(state, 'tears', Q.tears, 1); out.push('Onion tears'); }
  if (tart >= Q.pucker.at) { addEffect(state, 'pucker', Q.pucker.mins, 1); out.push('Sour face!'); }
  if (frozen) { addEffect(state, 'freeze', Q.freeze, 1); out.push('BRAIN FREEZE!'); }
  if (log.filter(m => m.big).length >= 3 && !(fx(state, 'coma') > 0)) { addEffect(state, 'coma', Q.coma, 1); out.push('Food coma...'); }
  // Build 788 (Cillian: they did nothing): three at once almost never happened, as you are full after two; now the second straight after the first does it half the time, the third always
  if (!(fx(state, 'hiccup') > 0) && (log.filter(m => now - m.at < Q.hiccupWithin).length >= 3 || (log.filter(m => now - m.at < Q.gulpWithin).length >= 2 && roll() < Q.gulpChance))) { addEffect(state, 'hiccup', Q.hiccup, 1); out.push('Hic!'); }
  return out;
}

// Build 773: what the pawnshop deals in besides pictures: old tools and toys (774: clocks and jewellery). A thing is all in its key, g:kind:make:bad:look
// (make 0 to 2: no name, a good maker, the best one; bad: broken, a part gone, stopped, or only plated; look: its colours), so it needs no records.
// What each kind usually fetches drifts from day to day, the same on every copy of the farm. The seller may say a better
// name than the one on it, and never mentions what is wrong: the makers and the going rates are on oddments.com (web.js).
import { CONFIG } from './config.js';
import { hashString } from './rng.js';
import { nice } from './art.js';

const G = () => CONFIG.goods, u = t => hashString(t) % 100003 / 100003;
export const GROUPS = {
  tool: { name: 'Tools', makes: ['No name', 'Dunnock', 'Harrock'], ok: 'It works' },
  toy: { name: 'Toys', makes: ['No name', 'Pipkin', 'Marchbank'], ok: 'All its parts are there' },
  clock: { name: 'Clocks', makes: ['No name', 'Hallam', 'Vesper'], ok: 'It ticks, and keeps time' },
  jewel: { name: 'Jewellery', makes: ['No mark', 'Lorne', 'Aurelle'], ok: '' },
};
export const KINDS = [
  { id: 'plane', group: 'tool', name: 'Hand plane', bad: 'The blade is cracked: it will not cut' },
  { id: 'brace', group: 'tool', name: 'Hand drill', bad: 'The handle is seized: it will not turn' },
  { id: 'lamp', group: 'tool', name: 'Railway lamp', bad: 'It will not light' },
  { id: 'scales', group: 'tool', name: 'Brass scales', bad: 'They hang crooked: one arm is bent' },
  { id: 'car', group: 'toy', name: 'Tin racing car', bad: 'A wheel is missing' },
  { id: 'bear', group: 'toy', name: 'Teddy bear', bad: 'An eye is missing' },
  { id: 'horse', group: 'toy', name: 'Rocking horse', bad: 'The tail is missing' },
  { id: 'train', group: 'toy', name: 'Toy engine', bad: 'The funnel is missing' },
  { id: 'watch', group: 'clock', name: 'Pocket watch', bad: 'Not a sound: the spring has gone' },
  { id: 'alarm', group: 'clock', name: 'Alarm clock', bad: 'Not a sound: it is rusted inside' },
  { id: 'carriage', group: 'clock', name: 'Carriage clock', bad: 'It ticks twice, and stops' },
  { id: 'cuckoo', group: 'clock', name: 'Cuckoo clock', bad: 'Not a sound, and no cuckoo' },
  { id: 'locket', group: 'jewel', name: 'Heart locket', grams: [21, 13] },
  { id: 'bracelet', group: 'jewel', name: 'Charm bracelet', grams: [38, 24] },
  { id: 'ring', group: 'jewel', name: 'Gem ring', grams: [9, 6] },
  { id: 'tiara', group: 'jewel', name: 'Tiara', grams: [164, 97] },
];
export const isGood = key => typeof key === 'string' && key.startsWith('g:');
export const kindOf = id => KINDS.find(k => k.id === id) || null;
export function goodOf(key) { const [, id, make, bad, look] = key.split(':'), K = kindOf(id); return { key, id, K, group: GROUPS[K.group], make: +make, bad: !!+bad, look: +look, maker: GROUPS[K.group].makes[+make], state: K.grams ? (+bad ? `${K.grams[1]} grams: too light, it is only plated` : `${K.grams[0]} grams: solid all through`) : +bad ? K.bad : GROUPS[K.group].ok }; }
// a good maker's, in order, on a day: two slow waves of its own and a little of that day's
const dayOf = s => Math.floor(s.minutes / 1440) + 1;
export function priceOn(state, id, d) { const k = `${state.seed || 1}:good:${id}`, W = G().waves, w = W.reduce((n, [days, by], i) => n + Math.sin((d / days + u(`${k}:${i}`)) * Math.PI * 2) * by, 0); return G().base[id] * Math.exp(w + (u(`${k}:d${d}`) - 0.5) * 2 * G().daily); }
export const goodPrice = (state, id) => priceOn(state, id, dayOf(state));
export const goodMoved = (state, id, days = 1) => { const d = dayOf(state); return priceOn(state, id, d) / priceOn(state, id, d - days) - 1; };
export const goodLine = (state, id, days) => { const d = dayOf(state); return { from: d - days + 1, line: Array.from({ length: days }, (_, i) => priceOn(state, id, d - days + 1 + i)), news: [] }; };
export const timesOf = (make, bad, id) => G().makes[make] * (bad ? G().bad[kindOf(id).group] : 1);
export const kindsFor = people => KINDS.filter(k => people >= G().opens[k.group]);   // Build 774: what comes at that many people
export const goodWorth = (state, key) => { const q = goodOf(key); return Math.max(1, nice(goodPrice(state, q.id) * timesOf(q.make, q.bad, q.id))); };
// how often a caller brings a tool or a toy rather than a picture: most of the time at first, less as better pictures come
export const goodsShare = people => { let w = G().share[0][1]; for (const [at, v] of G().share) if (people >= at) w = v; return w; };

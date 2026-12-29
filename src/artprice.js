// Build 778: how a painter's price moves, day by day. In a file of its own so that the page of painters draws the very same
// prices as the game. Small moves every day, a slow fashion pulled back to the usual price, and news. News comes FIRST: that
// day the price moves only `first` of the way, then it runs on for the story's `days`, so whoever reads the news can still
// buy or sell. After that all but `stay` of it wears off over `fade` days. Each story is right `sure` of the time; otherwise
// the price turns and goes half as far the other way. One story at a time for each painter. A living painter may fall ill:
// some get well and the price falls back; others die, and then it climbs for weeks and never comes back down.
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';

const N = () => CONFIG.art.news, u = k => makeRng(hashString(k))();
export const plural = A => A.name.split(' ')[1] + (/(s|sh)$/.test(A.name) ? 'es' : 's');
// $P one painter's pictures, $S one of them, $N their name
export const newsWords = (A, t) => { const one = A.name.split(' ')[1]; return t.replaceAll('$P', plural(A)).replaceAll('a $S', (/^[AEIOU]/.test(one) ? 'an ' : 'a ') + one).replaceAll('$S', one).replaceAll('$N', A.name); };
export const STORIES = [
  { k: 'museum', e: 0.5, days: [18, 28], stay: 0.75, sure: 0.85, head: 'A museum hangs a whole room of $P', body: 'There was a queue on the first morning. "People stand in front of them and go quiet," said a guard, quietly.' },
  { k: 'record', e: 0.35, days: [10, 18], stay: 0.6, sure: 0.7, head: 'A collector pays a record price for a $S', body: 'The room clapped. The collector, who would not give a name, left by the kitchen door with the picture under one arm.' },
  { k: 'film', e: 0.55, days: [7, 12], stay: 0.1, sure: 0.8, head: 'A film puts a $S in every scene', body: 'Critics did not like the film. They did like the wall behind it.' },
  { k: 'fakes', e: -0.4, days: [8, 14], stay: 0.25, sure: 0.8, head: 'Three fake $P found at one auction', body: 'All three got the painter\'s habits wrong. Buyers are nervous, and prices with them.' },
  { k: 'sold', e: -0.35, days: [7, 12], stay: 0.15, sure: 0.85, head: 'A big collection of $P is sold off all at once', body: 'So many came up on one day that the last few went for very little.' },
  { k: 'over', e: -0.45, days: [18, 28], stay: 0.75, sure: 0.7, head: 'Have we had enough of $P?', body: 'Our critic thinks so. Our critic also thought that last year.' },
];
// Build 779: a life. A painter is a year older every `year` days. A young one's luck is dealt when they turn up and nobody is
// told: their price starts at `start` of the usual and slides, somewhere in the first half of their life, to where the luck puts it
export function lifeOf(key, A, from) {
  if (!A.alive) return null; const V = N().life, q = k => u(`${key}:${k}:${A.id}`), lo = Math.max(V.end[0], A.age + 6), hi = Math.max(V.end[1], lo + 17), end = lo + Math.floor(q('end') * (hi - lo + 1)), L = { from, age: A.age, end, dies: from + (end - A.age) * V.year };
  if (A.young) { let w = q('luck'), k = 0; while (k < V.luck.length - 1 && w >= V.luck[k][0]) w -= V.luck[k++][0]; L.luck = k; L.to = V.luck[k][1] + q('to') * (V.luck[k][2] - V.luck[k][1]); L.mid = from + (6 + q('mid') * 20) * V.year; if (k || q('gallery') < V.gallery) L.gallery = Math.max(from + 1, Math.round(L.mid - 26));
    // the picture that makes them: one of their early ones goes famous, and the rest follow it up
    if (k) { const [a, b] = V.rise.times[k]; L.rise = Math.max(from + 2, Math.round(L.mid - V.rise.before)); L.times = a + q('times') * (b - a); } }
  return L;
}
export const ageOn = (L, d) => L.age + Math.floor((Math.min(d, L.dies) - L.from) / N().life.year);
// how many times the painter's usual price their famous one is, `t` days after it is noticed
export const riseOn = (L, d) => Math.pow(L.times, 1 - Math.pow(1 - Math.min(1, Math.max(0, d - L.rise + 1) / N().life.rise.days), 2));
export const careerOn = (L, d) => { if (!L?.to) return 1; const a = Math.log(N().life.start), k = 1 / (1 + Math.exp(-(d - L.mid) / 14)); return Math.exp(a + (Math.log(L.to) - a) * k); };
export const startPrice = (A, key) => ({ f: (u(`${key}:f0:${A.id}`) - 0.5) * A.wave, v: 0, runs: [], last: -1, ill: null, died: null });
// how far one story has carried the price by day d (added to the price's logarithm)
export function carried(q, d) {
  const t = d - q.d, at = Math.min(1, t / q.days), far = q.wrong ? -0.5 * q.e : q.e, now = q.e * q.first + (far - q.e * q.first) * at; if (t <= q.days || q.ever) return now;
  const p = Math.min(1, (t - q.days) / N().fade), stay = q.wrong ? 0 : q.stay; return far * (1 - (1 - stay) * p) * Math.exp(-Math.max(0, t - q.days - N().fade) / N().forget);
}
// one night on: the price that morning. say(head, body, up) is told any news; `L` is lifeOf's, or null
export function stepPrice(F, A, key, d, L, say) {
  const dies = L?.dies;
  const r = makeRng(hashString(`${key}:px:${A.id}:${d}`)), a = r(), b = r(), w = makeRng(hashString(`${key}:story:${A.id}:${d}`)), hit = w(), sick = w();
  F.v += -F.v * 0.06 + (a - 0.5) * A.wave * 0.09; F.f += F.v * 0.35 - F.f * 0.018 + (b - 0.5) * 2 * A.day;
  F.runs = F.runs.filter(q => q.ever || d - q.d <= q.days || Math.abs(carried(q, d)) > 0.004);
  const I = N().ill, run = (e, days, o) => F.runs.push({ d, e, days, first: N().first, ...o }), tell = (h, t, up) => say(newsWords(A, h), newsWords(A, t), up);
  if (A.alive && F.died == null) {
    const lead = I.days[0] + Math.floor(u(`${key}:lead:${A.id}`) * (I.days[1] - I.days[0] + 1));
    if (d === dies) { F.died = d; F.ill = null; run(N().death.up, N().death.days, { ever: true, first: 0.35 }); tell('$N has died', 'The last picture was still on the table. There will be no more, and by the evening the telephone at every gallery was ringing.', true); }
    else if (F.ill == null && (d === dies - lead || (dies - d > I.days[1] * 2 && sick < I.often))) { const days = d === dies - lead ? lead : I.days[0] + Math.floor(w() * (I.days[1] - I.days[0] + 1)); F.ill = d + days; run(I.up, days, { ever: true }); tell('$N is ill and has stopped painting', 'The workshop is shut and the doctor has been twice. Some collectors wish the painter well. Others are asking what is for sale.', true); }
    else if (F.ill != null && d === F.ill && d !== dies) { F.ill = null; run(-I.up, N().fade / 3, { ever: true, first: 0.3 }); tell('$N is well and painting again', '"I was only tired," said the painter, and shut the door. Those who bought in a hurry are now selling in one.', false); }
  }
  if (d === L?.gallery) tell('A gallery in the city takes on $N', 'A small white room, warm wine and nine people. "Nine is good," said the painter.', true);
  if (hit < A.news * N().often && F.ill == null && !F.runs.some(q => d <= q.d + q.days)) {   /* one story at a time, and none over a sickbed */
    let i = Math.floor(w() * STORIES.length); if (i === F.last) i = (i + 1) % STORIES.length; F.last = i; const S = STORIES[i], big = 0.75 + w() * 0.5, days = S.days[0] + Math.floor(w() * (S.days[1] - S.days[0] + 1));
    run(S.e * big * (A.print === 50 ? 0.6 : A.base > 5000 ? 0.75 : 1), days, { stay: S.stay, wrong: w() > S.sure }); tell(S.head, S.body, S.e > 0);
  }
  const x = F.f + F.runs.reduce((n, q) => n + carried(q, d), 0), far = N().far; return A.base * careerOn(L, d) * Math.exp(Math.abs(x) > far ? Math.sign(x) * (far + (Math.abs(x) - far) * 0.5) : x);   /* past about 3 times the usual, or a third of it, the going gets harder */
}

// ---------- Build 779: a famous picture has a price of its own ----------
// It goes only `with` of the way with its painter's prices and waits for news of its own. A record sale lifts it at once, a crowd
// over weeks; both wear off very slowly (`fade` a day). Once in its life the experts may ask if it is real: mostly it is.
export const startFame = () => ({ x: 0, push: 0, left: 0, doubt: 0, quiet: 14, asked: false, pupil: false, top: 0 });
// one night on: how many times its first price it is worth. mayRecord() says if a record sale could happen today; told of one, `say` gets sold: true
export function stepFame(F, title, key, d, ratio, mayRecord, say) {
  const M = N().fame, r = makeRng(hashString(`${key}:fame:${d}`)), roll = r(), kind = r(), size = r(), slide = (e, n) => { F.push = e / n; F.left = n; };
  F.x += (r() - 0.5) * 0.004; if (!F.pupil) F.x += M.creep - F.x * M.fade; if (F.left > 0) { F.x += F.push; F.left--; }
  if (F.doubt && d === F.doubt) { F.doubt = 0; F.quiet = 30;
    if (kind < M.real) { F.x += 0.12; slide(0.28, 20); say(`${title} is real after all, say the experts`, 'They found a thumbprint in the corner. It had been there all along, and so had the experts.', true); }
    else { F.pupil = true; F.x -= 0.5; slide(-0.9, 12); say(`${title} was painted by a pupil`, 'It is the same picture it was last week. It is worth a good deal less.', false); } }
  else if (!F.doubt && !F.pupil && F.quiet-- < 0 && roll < M.often) { F.quiet = 40; const up = 0.2 + size * 0.15;
    if (!F.asked && kind < M.ask) { F.asked = true; F.x -= 0.1; slide(-0.22, 8); F.doubt = d + 25 + Math.floor(size * 20); say(`Experts ask whether ${title} is real`, 'Something about the paint. They want a few weeks with it, and nobody wants to buy it meanwhile.', false); }
    else if (kind < 0.55 && F.x + up > F.top && mayRecord()) { F.x += up; F.top = F.x; say(`${title} sells for a record price`, 'Two people wanted it and neither would sit down.', true, true); }
    else { F.x += 0.03; slide(0.17, 25); say(`A million people queue to see ${title}`, 'The queue went twice round the square. Most said it was smaller than they expected.', true); } }
  return Math.exp(F.x + M.with * Math.log(ratio));
}

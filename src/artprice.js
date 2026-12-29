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
// the day a living painter dies: never in the first `after` days of a farm's art world
export const deathOf = (key, A, from) => A.alive ? from + N().death.after + Math.floor(-Math.log(1 - u(`${key}:death:${A.id}`)) * N().death.mean) : null;
export const startPrice = (A, key) => ({ f: (u(`${key}:f0:${A.id}`) - 0.5) * A.wave, v: 0, runs: [], last: -1, ill: null, died: null });
// how far one story has carried the price by day d (added to the price's logarithm)
export function carried(q, d) {
  const t = d - q.d, at = Math.min(1, t / q.days), far = q.wrong ? -0.5 * q.e : q.e, now = q.e * q.first + (far - q.e * q.first) * at; if (t <= q.days || q.ever) return now;
  const p = Math.min(1, (t - q.days) / N().fade), stay = q.wrong ? 0 : q.stay; return far * (1 - (1 - stay) * p) * Math.exp(-Math.max(0, t - q.days - N().fade) / N().forget);
}
// one night on: the price that morning. say(head, body, up) is told any news; `dies` is deathOf's day
export function stepPrice(F, A, key, d, dies, say) {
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
  if (hit < A.news * N().often && F.ill == null && !F.runs.some(q => d <= q.d + q.days)) {   /* one story at a time, and none over a sickbed */
    let i = Math.floor(w() * STORIES.length); if (i === F.last) i = (i + 1) % STORIES.length; F.last = i; const S = STORIES[i], big = 0.75 + w() * 0.5, days = S.days[0] + Math.floor(w() * (S.days[1] - S.days[0] + 1));
    run(S.e * big * (A.print === 50 ? 0.6 : A.base > 5000 ? 0.75 : 1), days, { stay: S.stay, wrong: w() > S.sure }); tell(S.head, S.body, S.e > 0);
  }
  const x = F.f + F.runs.reduce((n, q) => n + carried(q, d), 0), far = N().far; return A.base * Math.exp(Math.abs(x) > far ? Math.sign(x) * (far + (Math.abs(x) - far) * 0.5) : x);   /* past about 3 times the usual, or a third of it, the going gets harder */
}

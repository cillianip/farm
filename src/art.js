// Build 760: the art world. Eight invented painters (painters.js), every picture they ever made, who owns each, and every sale.
// All of it is worked out from the farm's seed and the day, the same on every screen: nothing here is saved but `state.art.from`,
// the day this farm's art world began. Records reach `art.before` days further back, so there is always a past to look up.
// Each night a few pictures change hands between collectors and at auctions, with nobody of yours in it. A painter's price moves
// a little every day: small moves, a slow fashion that is always pulled back to the usual price, and news (a jump that half
// stays). Living painters go on making new ones, until one day they die: then there are no more, and the price goes up for good.
// Now and then a picture is lost. A print is `print` copies of one picture, each with its own number and its own owner.
// Careful: changing a roll or a list here changes the past on every farm. Add new rolls under new names.
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';
import { PAINTERS, WEAR } from './painters.js';

const K = () => CONFIG.art, dayOf = s => Math.floor(s.minutes / 1440) + 1, u = k => makeRng(hashString(k))();
export const painter = id => PAINTERS.find(A => A.id === id);
export const plural = A => A.name.split(' ')[1] + (/(s|sh)$/.test(A.name) ? 'es' : 's');
export const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function ensureArt(state) { if (!state.art) state.art = { from: dayOf(state) }; return state.art; }

export const COLLECTORS = ['Ada Fenn', 'Barnaby Rusk', 'Celia Marrow', 'Dov Lindqvist', 'Edith Pell', 'Farid Osman', 'Greta Holloway', 'Hugo Bannister', 'Imogen Slate', 'Jonah Tripp', 'Kezia Wold', 'Leopold Crane', 'Maud Ferris', 'Nils Oakes', 'Oriel Penhale', 'Piers Lattimer', 'Quentin Bray', 'Rosalind Tew', 'Sanjay Mehra', 'Tilda Voss', 'Ulric Sand', 'Verity Moss', 'Winifred Ash', 'Xenia Dale', 'Yusuf Carrow', 'Zelda Pym', 'Arlo Whitlock', 'Beatrix Noon', 'Cyrus Gale', 'Della Thorne', 'Ephraim Locke', 'Flora Gant', 'The Town Museum', 'The County Gallery', 'The Station Hotel', 'Harrow House', 'The Valley Bank', 'The Mayor\'s Office'];
export const YOU = 'Your farm';   // Build 761: you, in the records
export const ownerBySlug = q => [YOU, ...COLLECTORS].find(n => slug(n) === q) || null;
const PLACES = ['Harrow and Bell auction', 'County auction', 'Private sale', 'The Thursday auction', 'Gallery sale'];
// what moves a price: how much, how much of it stays, the headline and the story ($P one painter's pictures, $N their name)
const NEWS = [
  { k: 'museum', e: 0.34, stay: 0.5, head: 'A museum hangs a whole room of $P', body: 'There was a queue on the first morning. "People stand in front of them and go quiet," said a guard, quietly.' },
  { k: 'record', e: 0.2, stay: 0.6, head: 'A collector pays a record price for a $S', body: 'The room clapped. The collector, who would not give a name, left by the kitchen door with the picture under one arm.' },
  { k: 'film', e: 0.27, stay: 0.25, head: 'A film puts a $S in every scene', body: 'Critics did not like the film. They did like the wall behind it.' },
  { k: 'fakes', e: -0.24, stay: 0.4, head: 'Three fake $P found at one auction', body: 'All three got the painter\'s habits wrong. Buyers are nervous, and prices with them.' },
  { k: 'sold', e: -0.18, stay: 0.35, head: 'A big collection of $P is sold off all at once', body: 'So many came up on one day that the last few went for very little.' },
  { k: 'over', e: -0.2, stay: 0.7, head: 'Have we had enough of $P?', body: 'Our critic thinks so. Our critic also thought that last year.' },
];

// ---------- one picture ----------
// a key is painter:subject:n, and :no after it for one print of a picture. `set` is the subject's place in the painter's list
export const parseKey = key => { const [id, set, n, no] = key.split(':'); return { id, set: +set, n: +n, no: no ? +no : null }; };
export const picKey = key => key.split(':').slice(0, 3).join(':');
export const pictureSeed = (state, key) => hashString(`${state.seed || 1}:pic:${picKey(key)}`) % 900000000;
export const pictureOpts = key => { const q = parseKey(key), A = painter(q.id); return { mode: A.made.length > 1 ? q.set : undefined, no: q.no || (A.print ? 1 : undefined) }; };
// the few that everyone has heard of: which of a subject's pictures it is, and how many times the usual price
export function famousOf(state, id) { const A = painter(id), sd = state.seed || 1; return A.famous.map(([set, title], i) => ({ key: `${id}:${set}:${1 + Math.floor(u(`${sd}:fam:${id}:${i}`) * A.made[set][1])}`, title, times: 10 + u(`${sd}:famx:${id}:${i}`) * 10 })); }
export function pictureOf(state, key) {
  const q = parseKey(key), A = painter(q.id), sd = state.seed || 1, pk = picKey(key), fame = famousOf(state, q.id).find(f => f.key === pk) || null, z = u(`${sd}:size:${pk}`), W = K();
  const size = A.print ? { name: `Print, one of ${A.print}`, k: 1 } : fame ? { ...W.sizes[2], k: 1 } : z < 0.3 ? W.sizes[0] : z < 0.75 ? W.sizes[1] : W.sizes[2];
  const w = u(`${sd}:wear:${key}`), bad = fame ? 0 : A.alive ? 0.2 : W.worn, kinds = WEAR.filter(e => !A.print || !['cracks', 'flaking', 'repaint'].includes(e.id)), wear = w < bad ? kinds[Math.floor(w / bad * kinds.length)] : null;
  const avg = A.made.reduce((n, m) => n + m[1], 0) / A.made.length, rare = Math.pow(avg / A.made[q.set][1], 0.35);
  return { ...q, key, A, fame, size, wear, rare, name: fame ? fame.title : `${A.one[q.set]} no. ${q.n}`, times: (fame ? fame.times : size.k * rare) * (wear ? wear.worth : 1), slug: `${slug(A.one[q.set])}-${q.n}` };
}
export const urlOf = (state, key) => { const q = parseKey(key), A = painter(q.id); return `artnut.com/${q.id}/${slug(A.one[q.set])}-${q.n}${q.no ? '/' + q.no : ''}`; };

// ---------- the world, day by day ----------
let cache = null;
export function artWorld(state) {
  const from = ensureArt(state).from, D = Math.max(from, dayOf(state)), sd = state.seed || 1, id = `${sd}:${from}`;
  if (!cache || cache.id !== id || cache.day > D) { const d0 = from - K().before; cache = { id, sd, from, d0, day: d0 - 1, price: {}, f: {}, news: [], sales: [], by: new Map(), made: {}, fresh: {}, lost: new Map(), died: {} };
    for (const A of PAINTERS) { cache.price[A.id] = []; cache.f[A.id] = { f: (u(`${id}:f0:${A.id}`) - 0.5) * A.wave, v: 0, sh: 0, up: 0 }; cache.made[A.id] = A.made.map(m => m[1]); cache.fresh[A.id] = []; } }
  // Build 761: what you bought (art.log) goes on the record on its day, before the next night's sales. A log that is not the one
  // already laid down (another farm copy, a late one from the host) starts the world over: it is the same up to that day.
  const L = state.art.log || [], C = cache, n = C.logged || 0, sig = q => q ? `${q.d}|${q.key}|${q.price}|${q.buyer || ''}` : '';
  if (n > L.length || (n && sig(L[n - 1]) !== C.logSig) || (L[n] && L[n].d < C.day)) { cache = null; return artWorld(state); }
  const lay = d => { while (L[C.logged || 0] && L[C.logged || 0].d <= d) { const q = L[C.logged || 0], sale = { d: q.d, key: q.key, price: q.price, buyer: q.buyer || YOU, seller: q.seller, place: 'Your stall' }; if (q.struck) { C.sales = C.sales.filter(z => z.key !== q.key); C.by.set(q.key, [{ d: q.d, key: q.key, price: 0, buyer: null, seller: null }]); } else { C.sales.push(sale); if (!C.by.has(q.key)) C.by.set(q.key, []); C.by.get(q.key).push(sale); }   /* 763: struck: found to be a fake, so it was never this picture */ C.logged = (C.logged || 0) + 1; C.logSig = sig(q); } };
  while (C.day < D) { night(C, state, C.day + 1); lay(C.day); }
  lay(C.day); return C;
}
const deathDay = (C, A) => A.alive ? C.from + K().death.after + Math.floor(-Math.log(1 - u(`${C.id}:death:${A.id}`)) * K().death.mean) : null;
function night(C, state, d) {
  const year = CONFIG.seasons.length * 4;
  for (const A of PAINTERS) {
    const r = makeRng(hashString(`${C.id}:px:${A.id}:${d}`)), F = C.f[A.id], a = r(), b = r();
    F.v += -F.v * 0.06 + (a - 0.5) * A.wave * 0.09; F.f += F.v * 0.35 - F.f * 0.018 + (b - 0.5) * 2 * A.day; F.sh *= 0.9;
    if (r() < A.news) { let q = Math.floor(r() * NEWS.length); if (q === F.last) q = (q + 1) % NEWS.length; F.last = q;   /* never the same story twice running */
      const n = NEWS[q], k = n.e * (0.7 + r() * 0.6) * (A.print === 50 ? 0.6 : A.base > 5000 ? 0.75 : 1); F.f += k * n.stay; F.sh += k * (1 - n.stay); say(C, d, A, n.head, n.body, k > 0); }
    if (A.alive && !C.died[A.id]) {
      if (deathDay(C, A) === d) { C.died[A.id] = d; F.up += K().death.up; F.sh += 0.25; say(C, d, A, `${A.name} has died`, `The last picture was still on the table. There will be no more, and by the evening the telephone at every gallery was ringing.`, true); }
      else if (r() < A.alive / year && d > C.from - K().fresh) { const set = Math.floor(r() * A.made.length), n = ++C.made[A.id][set]; C.fresh[A.id].push({ key: `${A.id}:${set}:${n}`, day: d }); say(C, d, A, `A new ${A.name.split(' ')[1]} is finished`, `${A.one[set]} no. ${n}${A.print ? `, in ${A.print} prints,` : ''} left the workshop this morning.`, null); }
    }
    C.price[A.id].push(A.base * Math.exp(F.f + F.sh + F.up));
  }
  C.day = d;
  const r = makeRng(hashString(`${C.id}:sales:${d}`)), n = r.int(...K().sales), all = PAINTERS.reduce((t, A) => t + K().often[A.id], 0);
  for (let i = 0; i < n; i++) {
    let w = r() * all, A = PAINTERS[0]; for (const B of PAINTERS) { A = B; w -= K().often[B.id]; if (w < 0) break; }
    const key = anyOf(C, A, r), buyer = r.pick(COLLECTORS), place = r.pick(PLACES), swing = r.range(...K().swing), was = ownerIn(C, key); if (!was || was === YOU || was === buyer || C.lost.has(picKey(key)) || d - (C.by.get(key)?.at(-1)?.d ?? -1e9) < K().keep) continue;   /* nobody sells what they have just bought */
    const P = pictureOf(state, key); if (P.fame && r() < 0.6) continue; const price = nice(C.price[A.id].at(-1) * P.times * swing), sale = { d, key, price, buyer, seller: was, place }; C.sales.push(sale); if (!C.by.has(key)) C.by.set(key, []); C.by.get(key).push(sale);
    if (P.fame) say(C, d, A, `${P.name} sells for ${money(price)}`, `${A.name}'s most talked about picture has gone from ${was} to ${buyer}.`, null, key);
  }
  if (r() < K().lost) { const A = r.pick(PAINTERS.filter(q => !q.print && !q.alive)), key = anyOf(C, A, r); if (ownerIn(C, key) && ownerIn(C, key) !== YOU && !C.lost.has(key) && !pictureOf(state, key).fame) { C.lost.set(key, d); say(C, d, A, `A ${A.name.split(' ')[1]} is lost in a fire`, `${pictureOf(state, key).name} belonged to ${ownerIn(C, key)}. Nobody was hurt. There is one fewer in the world.`, null, key); } }
}
function anyOf(C, A, r) { const M = C.made[A.id]; let w = r() * M.reduce((a, b) => a + b, 0), set = 0; for (; set < M.length - 1; set++) { if (w < M[set]) break; w -= M[set]; } return `${A.id}:${set}:${1 + Math.floor(r() * M[set])}${A.print ? ':' + (1 + Math.floor(r() * A.print)) : ''}`; }
function say(C, d, A, head, body, up, key = null) { const one = A.name.split(' ')[1], f = t => t.replaceAll('$P', plural(A)).replaceAll('a $S', (/^[AEIOU]/.test(one) ? 'an ' : 'a ') + one).replaceAll('$S', one).replaceAll('$N', A.name); C.news.push({ d, id: A.id, head: f(head), body: f(body), up, key, n: C.news.length }); }
export const nice = v => { const p = v >= 100000 ? 1000 : v >= 10000 ? 100 : v >= 1000 ? 10 : v >= 100 ? 5 : 1; return Math.round(v / p) * p; };
export const money = v => '$' + Math.round(v).toLocaleString('en-US');
// who had it at the start, or null: nobody knows where it is (those are the ones that turn up in attics)
const firstOwner = (C, key) => { const r = u(`${C.id}:own:${key}`); return r < K().unknown ? null : COLLECTORS[Math.floor((r - K().unknown) / (1 - K().unknown) * COLLECTORS.length)]; };
const ownerIn = (C, key) => C.by.get(key)?.at(-1)?.buyer || firstOwner(C, key);

// ---------- looking things up ----------
export const ownerOf = (state, key) => ownerIn(artWorld(state), key);
export const isLost = (state, key) => artWorld(state).lost.get(picKey(key)) || null;
export const exists = (state, key) => { const q = parseKey(key), A = painter(q.id), M = artWorld(state).made[q.id]; return !!A && Number.isInteger(q.n) && q.n >= 1 && q.n <= (M?.[q.set] || 0) && (q.no == null || (!!A.print && q.no >= 1 && q.no <= A.print)); };
export const priceOf = (state, id) => artWorld(state).price[id].at(-1);
export const priceLine = (state, id, days) => { const C = artWorld(state), L = C.price[id], k = Math.min(L.length, days), d0 = C.day - k + 1; return { from: d0, line: L.slice(-k), news: C.news.filter(n => n.id === id && n.up != null && n.d >= d0) }; };
export const moved = (state, id, days = 1) => { const L = artWorld(state).price[id]; return L.at(-1) / (L.at(-1 - days) || L[0]) - 1; };
export const worthToday = (state, key) => nice(priceOf(state, parseKey(key).id) * pictureOf(state, key).times);
// how many there are now: all, and by subject. A print counts every copy
export const counts = (state, id) => { const C = artWorld(state), A = painter(id), lost = A.made.map((m, i) => [...C.lost.keys()].filter(k => k.startsWith(`${id}:${i}:`)).length), sets = C.made[id].map((n, i) => n - lost[i]), pics = sets.reduce((a, b) => a + b, 0); return { sets, pics, all: pics * (A.print || 1), died: C.died[id] || null }; };
export const salesOf = (state, { id = null, key = null, pic = null, who = null, n = 20 } = {}) => { const out = [], L = artWorld(state).sales; for (let i = L.length - 1; i >= 0 && out.length < n; i--) { const q = L[i]; if (id && !q.key.startsWith(id + ':')) continue; if (key && q.key !== key) continue; if (pic && picKey(q.key) !== pic) continue; if (who && q.buyer !== who && q.seller !== who) continue; out.push(q); } return out; };
export const artNews = (state, { id = null, n = 30 } = {}) => { const L = artWorld(state).news; return (id ? L.filter(q => q.id === id) : L).slice(-n).reverse(); };
export const everyKey = function* (state) { const C = artWorld(state); for (const A of PAINTERS) for (let set = 0; set < A.made.length; set++) for (let n = 1; n <= C.made[A.id][set]; n++) { const k = `${A.id}:${set}:${n}`; if (C.lost.has(k)) continue; if (!A.print) yield k; else for (let no = 1; no <= A.print; no++) yield `${k}:${no}`; } };
export const collectionOf = (state, who) => { const C = artWorld(state), out = []; for (const k of everyKey(state)) if (ownerIn(C, k) === who) out.push(k); return out; };
export const allFamous = state => PAINTERS.flatMap(A => famousOf(state, A.id));

// Build 760: the art world. Fourteen invented painters (painters.js), every picture they ever made, who owns each, and every sale.
// All of it is worked out from the farm's seed and the day, the same on every screen: nothing here is saved but `state.art.from`,
// the day this farm's art world began. Records reach `art.before` days further back, so there is always a past to look up.
// Each night a few pictures change hands between collectors and at auctions, with nobody of yours in it. A painter's price moves
// day by day in artprice.js: small moves, slow fashion, and news that carries it on for weeks (Build 778). Living painters go on making new ones, until one day they die: then there are no more, and the price goes up for good.
// Now and then a picture is lost. A print is `print` copies of one picture, each with its own number and its own owner.
// Careful: changing a roll or a list here changes the past on every farm. Add new rolls under new names.
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';
import { PAINTERS, WEAR } from './painters.js';
import { plural, startPrice, stepPrice, lifeOf, ageOn, riseOn, startFame, stepFame } from './artprice.js';   // Build 778: how a price moves

const K = () => CONFIG.art, dayOf = s => Math.floor(s.minutes / 1440) + 1, u = k => makeRng(hashString(k))();
export const painter = id => PAINTERS.find(A => A.id === id);
export { plural };
export const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function ensureArt(state) { if (!state.art) state.art = { from: dayOf(state) }; return state.art; }

export const COLLECTORS = ['Ada Fenn', 'Barnaby Rusk', 'Celia Marrow', 'Dov Lindqvist', 'Edith Pell', 'Farid Osman', 'Greta Holloway', 'Hugo Bannister', 'Imogen Slate', 'Jonah Tripp', 'Kezia Wold', 'Leopold Crane', 'Maud Ferris', 'Nils Oakes', 'Oriel Penhale', 'Piers Lattimer', 'Quentin Bray', 'Rosalind Tew', 'Sanjay Mehra', 'Tilda Voss', 'Ulric Sand', 'Verity Moss', 'Winifred Ash', 'Xenia Dale', 'Yusuf Carrow', 'Zelda Pym', 'Arlo Whitlock', 'Beatrix Noon', 'Cyrus Gale', 'Della Thorne', 'Ephraim Locke', 'Flora Gant', 'The Town Museum', 'The County Gallery', 'The Station Hotel', 'Harrow House', 'The Valley Bank', 'The Mayor\'s Office'];
export const YOU = 'Your farm';   // Build 761: you, in the records
export const ownerBySlug = q => [YOU, ...COLLECTORS].find(n => slug(n) === q) || null;
const PLACES = ['Harrow and Bell auction', 'County auction', 'Private sale', 'The Thursday auction', 'Gallery sale'];

// ---------- one picture ----------
// a key is painter:subject:n, and :no after it for one print of a picture. `set` is the subject's place in the painter's list
export const parseKey = key => { const [id, set, n, no] = key.split(':'); return { id, set: +set, n: +n, no: no ? +no : null }; };
export const picKey = key => key.split(':').slice(0, 3).join(':');
export const pictureSeed = (state, key) => hashString(`${state.seed || 1}:pic:${picKey(key)}`) % 900000000;
export const pictureOpts = key => { const q = parseKey(key), A = painter(q.id); return { mode: A.made.length > 1 ? q.set : undefined, no: q.no || (A.print ? 1 : undefined) }; };
// the few that everyone has heard of: which of a subject's pictures it is, and how many times the usual price
// Build 779: and a young painter's one, once it has been noticed (`risen`): it keeps its own size and wear
export function famousOf(state, id) { const A = painter(id), sd = state.seed || 1; if (A.young) { const C = building ? cache : artWorld(state), X = C.risen[id]; return X ? [X] : []; } return A.famous.map(([set, title], i) => ({ key: `${id}:${set}:${1 + Math.floor(u(`${sd}:fam:${id}:${i}`) * A.made[set][1])}`, title, times: 10 + u(`${sd}:famx:${id}:${i}`) * 10 })); }
export function pictureOf(state, key) {
  const q = parseKey(key), A = painter(q.id), sd = state.seed || 1, pk = picKey(key), fame = famousOf(state, q.id).find(f => f.key === pk) || null, z = u(`${sd}:size:${pk}`), W = K();
  const size = A.print ? { name: `Print, one of ${A.print}`, k: 1 } : fame && !fame.risen ? { ...W.sizes[2], k: 1 } : z < 0.3 ? W.sizes[0] : z < 0.75 ? W.sizes[1] : W.sizes[2];
  const w = u(`${sd}:wear:${key}`), bad = fame && !fame.risen ? 0 : A.alive ? 0.2 : W.worn, kinds = WEAR.filter(e => !A.print || !['cracks', 'flaking', 'repaint'].includes(e.id)), wear = w < bad ? kinds[Math.floor(w / bad * kinds.length)] : null;
  const avg = A.made.reduce((n, m) => n + m[1], 0) / A.made.length, rare = Math.pow(avg / A.made[q.set][1], 0.35);
  return { ...q, key, A, fame, size, wear, rare, name: fame ? fame.title : `${A.one[q.set]} no. ${q.n}`, times: (fame && !fame.risen ? fame.times : size.k * rare) * (wear ? wear.worth : 1), slug: `${slug(A.one[q.set])}-${q.n}` };
}
export const urlOf = (state, key) => { const q = parseKey(key), A = painter(q.id); return `artnut.com/${q.id}/${slug(A.one[q.set])}-${q.n}${q.no ? '/' + q.no : ''}`; };

// ---------- the world, day by day ----------
let cache = null, building = false;   // building: a night is being worked out, so look at the world as it stands
export function artWorld(state) {
  const from = ensureArt(state).from, D = Math.max(from, dayOf(state)), sd = state.seed || 1, id = `${sd}:${from}`;
  if (!cache || cache.id !== id || cache.day > D) { const d0 = from - K().before; cache = { id, sd, from, d0, day: d0 - 1, price: {}, f: {}, news: [], sales: [], by: new Map(), made: {}, fresh: {}, lost: new Map(), died: {}, start: {}, life: {}, fame: {}, risen: {}, due: [] };
    cache.next = PAINTERS.filter(A => A.young).sort((a, b) => u(`${id}:turn:${a.id}`) - u(`${id}:turn:${b.id}`));   /* Build 779: the young ones, in the order this farm will meet them */
    for (const A of PAINTERS) { if (!A.young) { cache.start[A.id] = d0; cache.life[A.id] = lifeOf(id, A, from); } if (!A.young) for (const f of famousOf(state, A.id)) cache.fame[f.key] = { ...f, A, F: startFame(), line: [] }; cache.price[A.id] = []; cache.f[A.id] = startPrice(A, id); cache.made[A.id] = A.made.map(m => m[1]); cache.fresh[A.id] = []; } }
  // Build 761: what you bought (art.log) goes on the record on its day, before the next night's sales. A log that is not the one
  // already laid down (another farm copy, a late one from the host) starts the world over: it is the same up to that day.
  const L = state.art.log || [], C = cache, n = C.logged || 0, sig = q => q ? `${q.d}|${q.key}|${q.price}|${q.buyer || ''}` : '';
  if (n > L.length || (n && sig(L[n - 1]) !== C.logSig) || (L[n] && L[n].d < C.day)) { cache = null; return artWorld(state); }
  const lay = d => { while (L[C.logged || 0] && L[C.logged || 0].d <= d) { const q = L[C.logged || 0], sale = { d: q.d, key: q.key, price: q.price, buyer: q.buyer || YOU, seller: q.seller, place: 'Your stall' }; { const z = parseKey(q.key), M = C.made[z.id]; if (M && z.n > M[z.set]) M[z.set] = z.n; }   /* 778: one you dealt in was painted, whatever the new history says */
    if (q.struck) { C.sales = C.sales.filter(z => z.key !== q.key); C.by.set(q.key, [{ d: q.d, key: q.key, price: 0, buyer: null, seller: null }]); } else { C.sales.push(sale); if (!C.by.has(q.key)) C.by.set(q.key, []); C.by.get(q.key).push(sale); }   /* 763: struck: found to be a fake, so it was never this picture */ C.logged = (C.logged || 0) + 1; C.logSig = sig(q); } };
  building = true; try { while (C.day < D) { night(C, state, C.day + 1); lay(C.day); } } finally { building = false; }
  lay(C.day); return C;
}
function night(C, state, d) {
  const year = CONFIG.seasons.length * 4;
  for (const q of C.due.filter(q => q.d === d)) { const A = q.A; C.start[A.id] = d; C.life[A.id] = lifeOf(C.id, A, d); say(C, d, A, `${A.name}, aged ${A.age}, has a first show`, `${A.about} Nobody can say yet if they will last.`, null, `${A.id}:0:1`); }
  for (const A of PAINTERS) { if (C.start[A.id] == null) continue;
    const F = C.f[A.id], L = C.life[A.id], price = stepPrice(F, A, C.id, d, L, (head, body, up) => say(C, d, A, head, body, up)), r = makeRng(hashString(`${C.id}:made:${A.id}:${d}`)); if (F.died === d) { C.died[A.id] = d; const B = A.since ? null : C.next.shift(), [lo, hi] = K().news.life.come; if (B) C.due.push({ A: B, d: d + lo + Math.floor(u(`${C.id}:come:${B.id}`) * (hi - lo + 1)) }); }
    if (A.alive && F.died == null && F.ill == null && r() < A.alive / year && d > C.from - K().fresh) { const set = Math.floor(r() * A.made.length), n = ++C.made[A.id][set]; C.fresh[A.id].push({ key: `${A.id}:${set}:${n}`, day: d }); say(C, d, A, `A new ${A.name.split(' ')[1]} is finished`, `${A.one[set]} no. ${n}${A.print ? `, in ${A.print} prints,` : ''} left the workshop this morning.`, null); }
    C.price[A.id].push(price);
    if (L?.rise === d) { const [set, title] = A.rise, n = A.made[set][1]; let k = 0, key; do key = `${A.id}:${set}:${1 + (Math.floor(u(`${C.id}:rise:${A.id}`) * n) + k) % n}`; while (pictureOf(state, key).wear && ++k < n);   /* one of the first they made, and a sound one if there is one */
      const was = pictureOf(state, key), X = { key, title, times: was.times, risen: true, from: d, A, F: { ...startFame(), quiet: K().news.life.rise.settle }, line: [] }; C.fame[key] = X; C.risen[A.id] = X; say(C, d, A, `Everybody is talking about ${title}`, `Last week it was ${was.name}, by ${A.name}, and nobody looked twice. Now there is a crowd in front of it, and people are asking what else there is.`, true, key); }
    for (const [key, X] of Object.entries(C.fame)) { if (X.A !== A) continue; let sold = null; const was = ownerIn(C, key), can = () => !!was && was !== YOU && d - (C.by.get(key)?.at(-1)?.d ?? -1e9) >= K().keep;
      if (X.risen && d - X.from <= K().news.life.rise.settle) X.level = price * riseOn(L, d), X.at = price;   /* on its way up it goes with its painter, and far ahead */
      X.line.push((X.risen ? X.level : A.base) * X.times * stepFame(X.F, X.title, `${C.id}:${key}`, d, price / (X.risen ? X.at : A.base), can, (head, body, up, rec) => { sold = rec; say(C, d, A, head, body, up, key); }));
      if (sold) { const sale = { d, key, price: nice(X.line.at(-1)), buyer: COLLECTORS.filter(n => n !== was)[Math.floor(u(`${C.id}:rec:${key}:${d}`) * (COLLECTORS.length - 1))], seller: was, place: PLACES[0] }; C.sales.push(sale); if (!C.by.has(key)) C.by.set(key, []); C.by.get(key).push(sale); } }
  }
  C.day = d;
  for (const late of [false, true]) {   /* Build 781: the six who joined later roll on their own, so nobody's past changed */
  const r = makeRng(hashString(`${C.id}:sales${late ? '2' : ''}:${d}`)), n = r.int(...(late ? K().sales2 : K().sales)), here = PAINTERS.filter(A => C.start[A.id] != null && !!A.since === late), all = here.reduce((t, A) => t + K().often[A.id], 0);
  for (let i = 0; i < n; i++) {
    let w = r() * all, A = here[0]; for (const B of here) { A = B; w -= K().often[B.id]; if (w < 0) break; }
    const key = anyOf(C, A, r), buyer = r.pick(COLLECTORS), place = r.pick(PLACES), swing = r.range(...K().swing), was = ownerIn(C, key); if (!was || was === YOU || was === buyer || C.lost.has(picKey(key)) || d - (C.by.get(key)?.at(-1)?.d ?? -1e9) < K().keep) continue;   /* nobody sells what they have just bought */
    const P = pictureOf(state, key); if (P.fame && r() < 0.6) continue; const price = nice((P.fame ? C.fame[key].line.at(-1) : C.price[A.id].at(-1) * P.times) * swing), sale = { d, key, price, buyer, seller: was, place }; C.sales.push(sale); if (!C.by.has(key)) C.by.set(key, []); C.by.get(key).push(sale);
    if (P.fame) say(C, d, A, `${P.name} sells for ${money(price)}`, `${A.name}'s most talked about picture has gone from ${was} to ${buyer}.`, null, key);
  }
  if (r() < K().lost) { const A = r.pick(PAINTERS.filter(q => !q.print && !q.alive && !!q.since === late)), key = anyOf(C, A, r); if (ownerIn(C, key) && ownerIn(C, key) !== YOU && !C.lost.has(key) && !pictureOf(state, key).fame) { C.lost.set(key, d); say(C, d, A, `A ${A.name.split(' ')[1]} is lost in a fire`, `${pictureOf(state, key).name} belonged to ${ownerIn(C, key)}. Nobody was hurt. There is one fewer in the world.`, null, key); } }
  }
}
function anyOf(C, A, r) { const M = C.made[A.id]; let w = r() * M.reduce((a, b) => a + b, 0), set = 0; for (; set < M.length - 1; set++) { if (w < M[set]) break; w -= M[set]; } return `${A.id}:${set}:${1 + Math.floor(r() * M[set])}${A.print ? ':' + (1 + Math.floor(r() * A.print)) : ''}`; }
function say(C, d, A, head, body, up, key = null) { C.news.push({ d, id: A.id, head, body, up, key, n: C.news.length }); }
export const nice = v => { const p = v >= 100000 ? 1000 : v >= 10000 ? 100 : v >= 1000 ? 10 : v >= 100 ? 5 : 1; return Math.round(v / p) * p; };
export const money = v => '$' + Math.round(v).toLocaleString('en-US');
// who had it at the start, or null: nobody knows where it is (those are the ones that turn up in attics)
const firstOwner = (C, key) => { const r = u(`${C.id}:own:${key}`); return r < K().unknown ? null : COLLECTORS[Math.floor((r - K().unknown) / (1 - K().unknown) * COLLECTORS.length)]; };
const ownerIn = (C, key) => C.by.get(key)?.at(-1)?.buyer || firstOwner(C, key);

// ---------- looking things up ----------
export const ownerOf = (state, key) => ownerIn(artWorld(state), key);
export const isLost = (state, key) => artWorld(state).lost.get(picKey(key)) || null;
export const exists = (state, key) => { const q = parseKey(key), A = painter(q.id), M = artWorld(state).made[q.id]; return !!A && artWorld(state).start[q.id] != null && Number.isInteger(q.n) && q.n >= 1 && q.n <= (M?.[q.set] || 0) && (q.no == null || (!!A.print && q.no >= 1 && q.no <= A.print)); };
export const priceOf = (state, id) => artWorld(state).price[id].at(-1);
export const priceLine = (state, id, days) => { const C = artWorld(state), L = C.price[id], k = Math.min(L.length, days), d0 = C.day - k + 1; return { from: d0, line: L.slice(-k), news: C.news.filter(n => n.id === id && n.up != null && !n.key && n.d >= d0) }; };
export const moved = (state, id, days = 1) => { const L = artWorld(state).price[id]; return L.at(-1) / (L.at(-1 - days) || L[0]) - 1; };
export const worthToday = (state, key) => { const X = artWorld(state).fame[picKey(key)]; return nice(X ? X.line.at(-1) : priceOf(state, parseKey(key).id) * pictureOf(state, key).times); };
// Build 779: the painters the farm has heard of; how old one is; a famous picture's own line, and whether it was only a pupil's
export const painters = state => { const C = artWorld(state); return PAINTERS.filter(A => C.start[A.id] != null); };
export const lifeWords = (state, id) => { const C = artWorld(state), L = C.life[id]; return !L ? painter(id).years : C.died[id] ? `Died aged ${L.end}` : `Aged ${ageOn(L, C.day)}`; };
export const fameLine = (state, key, days) => { const C = artWorld(state), L = C.fame[key].line, k = Math.min(L.length, days), d0 = C.day - k + 1; return { from: d0, line: L.slice(-k), news: C.news.filter(n => n.key === key && n.up != null && n.d >= d0) }; };
export const isFamous = (state, key) => !!artWorld(state).fame[key];
export const byPupil = (state, key) => !!artWorld(state).fame[picKey(key)]?.F.pupil;
// what a story's price was the day before and that day
export const newsPrices = (state, n) => { const C = artWorld(state), X = n.key && C.fame[n.key], L = X ? X.line : C.price[n.id], i = n.d - (X ? X.from ?? C.d0 : C.start[n.id]); return [L[i - 1], L[Math.min(L.length - 1, i)]]; };
// how many there are now: all, and by subject. A print counts every copy
export const counts = (state, id) => { const C = artWorld(state), A = painter(id), lost = A.made.map((m, i) => [...C.lost.keys()].filter(k => k.startsWith(`${id}:${i}:`)).length), sets = C.made[id].map((n, i) => n - lost[i]), pics = sets.reduce((a, b) => a + b, 0); return { sets, pics, all: pics * (A.print || 1), died: C.died[id] || null }; };
export const salesOf = (state, { id = null, key = null, pic = null, who = null, n = 20 } = {}) => { const out = [], L = artWorld(state).sales; for (let i = L.length - 1; i >= 0 && out.length < n; i--) { const q = L[i]; if (id && !q.key.startsWith(id + ':')) continue; if (key && q.key !== key) continue; if (pic && picKey(q.key) !== pic) continue; if (who && q.buyer !== who && q.seller !== who) continue; out.push(q); } return out; };
export const artNews = (state, { id = null, n = 30 } = {}) => { const L = artWorld(state).news; return (id ? L.filter(q => q.id === id) : L).slice(-n).reverse(); };
export const everyKey = function* (state) { const C = artWorld(state); for (const A of painters(state)) for (let set = 0; set < A.made.length; set++) for (let n = 1; n <= C.made[A.id][set]; n++) { const k = `${A.id}:${set}:${n}`; if (C.lost.has(k)) continue; if (!A.print) yield k; else for (let no = 1; no <= A.print; no++) yield `${k}:${no}`; } };
export const collectionOf = (state, who) => { const C = artWorld(state), out = []; for (const k of everyKey(state)) if (ownerIn(C, k) === who) out.push(k); return out; };
export const allFamous = state => PAINTERS.flatMap(A => famousOf(state, A.id));

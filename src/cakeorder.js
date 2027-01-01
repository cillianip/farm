// Cakes, part three (Build 836): who asks for one, what they ask for, the day you agree, the collecting and the pay. One person a
// day asks, at your stall while it is open (market.cake, a bargain as market.caller is); what is agreed is kept in state.cakes, so
// the farm and every friend's screen have it. On the day they come at noon and wait till the market shuts; a cake left at the
// stall goes to them without you.
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';
import { removeFromSlot, addItem, hasRoom } from './items.js';
import { isSpoiled, freshness } from './cold.js';
import { earn } from './economy.js';
import { known, addKnown } from './known.js';
import { cakesOpen, dyeOf, cakeWorth } from './cake.js';
import { CAKE_TIERS, CAKE_SIZE, cakeNeat, icingMasks, cakeTableTiles, toppingOf } from './cakedeco.js';

const C = () => CONFIG.kitchen.cake, O = () => C().order, no = msg => ({ ok: false, msg }), r2 = v => Math.round(v * 100) / 100, TAU = Math.PI * 2, PI = Math.PI;
const dayOf = s => Math.floor(s.minutes / 1440) + 1, hourOf = s => (s.minutes % 1440) / 60, cap = w => w[0].toUpperCase() + w.slice(1);
export const cakeBook = state => state.cakes || (state.cakes = { n: 0, list: [], done: 0, asked: null, news: null });
export const cakeOrders = state => state.cakes?.list || [];
export const cakeOrder = (state, id) => cakeOrders(state).find(o => o.id === id) || null;
export const cakeAsker = state => state.market?.cake || null;
const open = s => hourOf(s) >= CONFIG.market.open && hourOf(s) < CONFIG.market.close;

// ---------- a name to trace: each letter as strokes, 10 high for a capital ----------
const arc = (cx, cy, rx, ry, a, b) => Array.from({ length: 13 }, (_, i) => { const t = a + (b - a) * i / 12; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; }), ring = () => arc(3, 7, 3, 3, 0, TAU);
const INK = {
  A: [[[0, 10], [4, 0], [8, 10]], [[1.6, 6.5], [6.4, 6.5]]], B: [[[0, 0], [0, 10]], [[0, 0], ...arc(3, 2.4, 3, 2.4, -PI / 2, PI / 2), [0, 4.8]], [[0, 4.8], ...arc(3, 7.4, 3.6, 2.6, -PI / 2, PI / 2), [0, 10]]], C: [arc(4, 5, 4, 5, -PI * .25, -PI * 1.75)], D: [[[0, 0], [0, 10]], [[0, 0], ...arc(2, 5, 5, 5, -PI / 2, PI / 2), [0, 10]]], E: [[[6, 0], [0, 0], [0, 10], [6, 10]], [[0, 5], [4.5, 5]]], F: [[[6, 0], [0, 0], [0, 10]], [[0, 5], [4.5, 5]]], G: [[...arc(4, 5, 4, 5, -PI * .25, -PI * 1.85), [8, 5.6], [4.8, 5.6]]],
  H: [[[0, 0], [0, 10]], [[7, 0], [7, 10]], [[0, 5], [7, 5]]], I: [[[1, 0], [5, 0]], [[3, 0], [3, 10]], [[1, 10], [5, 10]]], J: [[[5, 0], ...arc(2.5, 7, 2.5, 3, 0, PI)]], K: [[[0, 0], [0, 10]], [[6, 0], [0, 6]], [[2, 4.4], [6, 10]]], L: [[[0, 0], [0, 10], [6, 10]]], M: [[[0, 10], [0, 0], [4, 6], [8, 0], [8, 10]]], N: [[[0, 10], [0, 0], [7, 10], [7, 0]]], O: [arc(4, 5, 4, 5, 0, TAU)], P: [[[0, 10], [0, 0], ...arc(3, 2.7, 3, 2.7, -PI / 2, PI / 2), [0, 5.4]]], Q: [arc(4, 5, 4, 5, 0, TAU), [[5, 7], [8, 11]]], R: [[[0, 10], [0, 0], ...arc(3, 2.7, 3, 2.7, -PI / 2, PI / 2), [0, 5.4]], [[3, 5.4], [6.4, 10]]],
  S: [[...arc(3, 2.6, 3, 2.6, -PI * .2, -PI * 1.5), ...arc(3, 7.6, 3, 2.4, -PI / 2, PI * .85)]], T: [[[0, 0], [7, 0]], [[3.5, 0], [3.5, 10]]], U: [[[0, 0], ...arc(3.2, 6.5, 3.2, 3.5, PI, 0), [6.4, 0]]], V: [[[0, 0], [3.5, 10], [7, 0]]], W: [[[0, 0], [2.5, 10], [5, 3], [7.5, 10], [10, 0]]], X: [[[0, 0], [7, 10]], [[7, 0], [0, 10]]], Y: [[[0, 0], [3.5, 5], [7, 0]], [[3.5, 5], [3.5, 10]]], Z: [[[0, 0], [7, 0], [0, 10], [7, 10]]],
  a: [ring(), [[6, 4], [6, 10]]], b: [[[0, 0], [0, 10]], ring()], c: [arc(3, 7, 3, 3, -PI * .25, -PI * 1.75)], d: [ring(), [[6, 0], [6, 10]]], e: [[[0, 7], [6, 7], ...arc(3, 7, 3, 3, 0, -PI * 1.75)]], f: [[...arc(3.4, 2.2, 2, 2.2, -PI * .1, -PI), [1.4, 10]], [[0, 4], [4, 4]]], g: [ring(), [[6, 4], ...arc(3.2, 11.5, 2.8, 2.5, 0, PI * .9)]], h: [[[0, 0], [0, 10]], [[0, 7], ...arc(2.8, 6.8, 2.8, 2.8, -PI, 0), [5.6, 10]]], i: [[[0, 4], [0, 10]], [[0, 1], [0, 1.4]]], j: [[[2.5, 4], ...arc(1, 12, 1.5, 2, 0, PI * .8)], [[2.5, 1], [2.5, 1.4]]], k: [[[0, 0], [0, 10]], [[4.5, 4], [0, 7.4]], [[1.5, 6.4], [4.8, 10]]], l: [[[0, 0], [0, 10]]], m: [[[0, 4], [0, 10]], [[0, 6.5], ...arc(2, 6, 2, 2, -PI, 0), [4, 10]], [[4, 6.5], ...arc(6, 6, 2, 2, -PI, 0), [8, 10]]],
  n: [[[0, 4], [0, 10]], [[0, 7], ...arc(2.8, 6.8, 2.8, 2.8, -PI, 0), [5.6, 10]]], o: [ring()], p: [[[0, 4], [0, 14]], ring()], q: [ring(), [[6, 4], [6, 14]]], r: [[[0, 4], [0, 10]], [[0, 7], ...arc(2.4, 6.6, 2.4, 2.6, -PI, -PI * .3)]], s: [[...arc(2.6, 5.5, 2.4, 1.5, -PI * .2, -PI * 1.5), ...arc(2.6, 8.5, 2.6, 1.5, -PI / 2, PI * .85)]], t: [[[1.6, 1], ...arc(3.2, 8.4, 1.6, 1.6, PI, PI * .35)], [[0, 4], [4, 4]]], u: [[[0, 4], ...arc(2.8, 7.4, 2.8, 2.6, PI, 0), [5.6, 4]], [[5.6, 4], [5.6, 10]]], v: [[[0, 4], [3, 10], [6, 4]]], w: [[[0, 4], [2, 10], [4, 5.5], [6, 10], [8, 4]]], x: [[[0, 4], [5.4, 10]], [[5.4, 4], [0, 10]]], y: [[[0, 4], [3, 9]], [[6, 4], [3, 10], [1, 14]]], z: [[[0, 4], [5.4, 4], [0, 10], [5.4, 10]]],
};
// the strokes of a name, set in the middle of the top layer, and the dots to trace
export function nameInk(name, tiers) {
  if (!name || ![...name].every(ch => INK[ch])) return []; let w = 0; const L = [...name].map(ch => { const G = INK[ch], m = Math.max(...G.flat().map(p => p[0])), o = w; w += m + 3; return [G, o]; }); w -= 3; const T = CAKE_TIERS[tiers], r = T[T.length - 1], z = Math.min(1.9, r * 1.25 / w, r * .95 / 12), mid = 5 + (/[gjpqy]/.test(name) ? 2 : 0);
  return L.flatMap(([G, o]) => G.map(st => st.map(([a, b]) => [(a + o - w / 2) * z, (b - mid) * z])));
}
const dotted = st => st.flatMap((a, k) => { const b = st[k + 1]; if (!b) return []; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); return Array.from({ length: n + 1 }, (_, t) => [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n]); });
export const nameDots = (name, tiers) => nameInk(name, tiers).flatMap(dotted);

// ---------- what they ask for ----------
export const CAKE_WHO = ['Ivy', 'Tom', 'Ana', 'Leo', 'Mia', 'Ava', 'Sam', 'Zoe', 'Eli', 'Kit', 'Nia', 'Ada', 'Max', 'Ben', 'Uma', 'Gus', 'Pia', 'Ned', 'Roy', 'Fay', 'Kai', 'Jude', 'Vera', 'Hugo', 'Wren', 'Finn', 'Otto', 'Lily', 'Rosa', 'Cleo', 'Theo', 'Nell', 'Quin', 'Dot', 'Bea', 'Jan'];
const WHY = [['a picnic', 'a party', 'tea on Sunday'], ['a party', 'an anniversary', 'a big family tea'], ['a wedding']];
// the colours and toppings this farm has picked (cream is always there): nobody asks for what you never grew
export function cakeCan(state) {
  const hues = new Set(['cream']), tops = new Set(), crops = state.stats?.crops || {}; for (const id in crops) { const sp = state.species[id]; if (!sp || !(crops[id].harvested > 0)) continue; const c = dyeOf(state, sp), t = toppingOf(state, sp); if (c && C().colours[c]) hues.add(c); if (c === 'lilac') hues.add('purple'); if (t && C().tops[t]) tops.add(t); }
  return { hues: [...hues], tops: [...tops] };
}
// what makes it fancy, and what each adds (cream is plain, so it is not a colour)
export const cakeExtras = o => { const n = new Set([o.icing, o.edge, o.rose?.[0]].filter(c => c && c !== 'cream')).size, L = []; if (n > 1) L.push(['second colour', O().colour * (n - 1)]); if (o.also) L.push(['second topping', O().topping]); if (o.name) L.push(['name', O().name]); return L; };
export const cakeFee = (o, people) => Math.round(O().base * Math.pow(Math.max(people, O().people) / O().people, O().pow) * O().size[o.size] * (1 + cakeExtras(o).reduce((a, e) => a + e[1], 0)) / 10) * 10;
export function makeCakeOrder(state, seed) {
  const r = makeRng(hashString(`${state.seed || 1}:cake:${seed}`)), have = cakeCan(state), M = O().mix, w = r(), size = w < M[0] ? 1 : w < M[0] + M[1] ? 2 : 3, who = r.pick(CAKE_WHO.filter(n => !cakeOrders(state).some(o => o.who === n))), icing = r.pick(have.hues), rest = have.hues.filter(c => c !== icing);
  const edge = icing === 'cream' && rest.length ? r.pick(rest) : rest.length && icing !== 'cream' && r() > O().fancy ? 'cream' : r.pick(rest.length ? rest : have.hues), top = have.tops.length ? r.pick(have.tops) : null, n = top ? r.pick([6, 6, 8]) : 0, other = have.tops.filter(k => k !== top);
  const also = other.length && r() < O().fancy ? [r.pick(other), n] : null, rose = !also && rest.length && (!top || r() < O().fancy / 2) ? [r.pick(rest), n || 6] : null, name = size < 3 && r() < O().named ? r.pick(CAKE_WHO.filter(q => q !== who && q.length <= (size === 2 ? 4 : 4))) : null;
  const o = { who, look: r.int(0, 5), size, why: name ? `${name}'s birthday` : r.pick(WHY[size - 1]), icing, edge, top, n, also, rose, name }; o.fee = cakeFee(o, known(state)); return o;
}
// the same cake made just as asked: for the picture of it, and to count what it takes
export function wantedOps(o) {
  const T = CAKE_TIERS[o.size], ops = [], put = (n, r, tier, f, off = 0) => { for (let i = 0; i < n; i++) { const a = (i + off) / n * TAU - PI / 2; ops.push(f(Math.cos(a) * r, Math.sin(a) * r, a, tier)); } };
  T.forEach((r, i) => { for (let q = r - 4; q > (T[i + 1] || 0) - 9 && q > 0; q -= 11) ops.push({ t: 'spread', c: o.icing, tier: i, pts: Array.from({ length: 49 }, (_, k) => [Math.cos(k / 48 * TAU) * q, Math.sin(k / 48 * TAU) * q]) }); if (!T[i + 1]) ops.push({ t: 'spread', c: o.icing, tier: i, pts: [[-4, 0], [4, 0]] }); });
  T.forEach((r, i) => put(Math.round(r * TAU / 6.4), r - 3.4, i, (x, y, a, tier) => ({ t: 'shell', c: o.edge, x, y, a, tier }))); const at = T.length > 1 ? (T[0] - 8 + T[1] + 3) / 2 : 28, both = !!(o.also || o.rose);
  const fruit = k => (x, y, a, tier) => ({ t: 'top', k, x, y, a: k === 'lavender' ? a + PI / 2 : a + PI, tier }); if (o.top) put(o.n, at, 0, fruit(o.top)); if (o.also) put(o.also[1], at, 0, fruit(o.also[0]), both ? .5 : 0); if (o.rose) put(o.rose[1], T.length > 1 ? at : 24, 0, (x, y, a, tier) => ({ t: 'rose', c: o.rose[0], x, y, r: 3.4, tier }), o.top ? .5 : 0);
  if (o.name) for (const st of nameInk(o.name, o.size)) ops.push({ t: 'line', c: inkFor(o), pts: dotted(st), tier: T.length - 1 }); return ops;
}
const inkFor = o => o.icing === 'purple' ? 'cream' : o.edge !== o.icing ? o.edge : o.rose?.[0] || 'cream';
// ---------- is it what they asked for ----------
export function cakeAsked(o, ops, masks = icingMasks(CAKE_TIERS[o.size], ops)) {
  const T = CAKE_TIERS[o.size], m = cakeNeat(T, ops, masks, { icing: o.icing, edge: o.edge }), hue = c => C().colours[c].name, pc = v => Math.floor(v * 100) + '%', where = i => T.length < 2 ? '' : i === 0 ? 'bottom ' : i === T.length - 1 ? 'top ' : 'middle ', L = [[m.right >= .9, `${hue(o.icing)} icing`, pc(m.right), o.icing], ...m.edges.map((v, i) => [v >= .85, `${hue(o.edge)} ${where(i)}border`, pc(v), o.edge])];
  if (!o.top && !o.also && !o.rose && !ops.some(q => q.t === 'top' || q.t === 'rose')) m.even = 1;   /* nothing was asked for that could be uneven */
  const top = (k, n) => L.push([m.tops[k] >= n, C().tops[k], `${m.tops[k]} of ${n}`]); if (o.top) top(o.top, o.n); if (o.also) top(...o.also); if (o.rose) { const n = ops.filter(q => q.t === 'rose' && q.c === o.rose[0]).length; L.push([n >= o.rose[1], `${hue(o.rose[0])} rosettes`, `${n} of ${o.rose[1]}`, o.rose[0]]); }
  if (o.name) { const G = nameDots(o.name, o.size), P = ops.filter(q => q.t === 'line' && q.tier === T.length - 1).flatMap(q => q.pts.map((p, i) => [p, q.pts[i + 1] || p])), v = G.filter(([x, y]) => P.some(([a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) < 2.3; })).length / G.length; L.push([v >= .8, `"${o.name}" on top`, pc(v >= .93 ? 1 : v)]); }
  const last = f => ops.filter(f).pop()?.c, odd = m.edges.some((v, i) => m.drawn[i] - v > .2) ? ['border', last(q => (q.t === 'shell' || q.t === 'rose') && q.c !== o.edge && q.c !== o.rose?.[0]), o.edge] : m.cover - m.right > .1 ? ['icing', last(q => q.t === 'spread' && q.c !== o.icing), o.icing] : null;
  return { m, list: L, ok: L.every(l => l[0]), tidy: [m.cover, m.edge, m.even].every(v => v >= .9), wrong: odd?.[1] ? `Your ${odd[0]} is ${hue(odd[1]).toLowerCase()}. ${o.who} asked for ${hue(odd[2]).toLowerCase()}.` : '' };
}
// what it comes to: what went in times its grade, the decorating at the day you agreed, and the tip
export const lateFee = (fee, d) => Math.round(fee * (1 - (O().late[d - 1] || 0)));
export function cakePay(state, o, it) {
  const base = r2(cakeWorth(it.raw, it.gain, it.grade)), fee = lateFee(o.fee, o.late), J = cakeAsked(o, it.ops), fresh = freshness(it, state.minutes) >= 1, tip = J.tidy && fresh ? Math.round(fee * O().tip) : 0; return { base, fee, tip, fresh, tidy: J.tidy, total: r2(base + fee + tip) };
}
// why this cake won't do, or ''
export function cakeWrong(state, o, it) {
  if (it?.kind !== 'cake') return 'That is not a cake'; if (isSpoiled(it, state.minutes)) return 'It has gone off: nobody would eat it'; if (it.tiers !== o.size) return `${o.who} asked for ${CAKE_SIZE[o.size].toLowerCase()}`; const miss = cakeAsked(o, it.ops).list.find(l => !l[0]); return miss ? `It is not what ${o.who} asked for: ${miss[1].replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase())}, ${miss[2]}` : '';
}
export const cakeFor = (state, o) => state.inventory.slots.findIndex(it => it?.kind === 'cake' && !cakeWrong(state, o, it));

// ---------- asking ----------
// once a day, while your stall is open: the order they walk in with, or null
export function dueCake(state) {
  const m = state.market; if (!m?.open || !open(state) || !cakesOpen(state) || known(state) < O().people || !cakeTableTiles(state).length) return null; const B = cakeBook(state), day = dayOf(state); if (B.asked?.day !== day) { const r = makeRng(hashString(`${state.seed || 1}:cakeday:${day}`)); B.asked = { day, at: state.minutes + r.range(...O().first), done: false }; }
  if (B.asked.done || state.minutes < B.asked.at || m.cake || m.caller || m.npcs.some(n => n.art || n.cakeAsk) || B.list.length >= O().most) return null; B.asked.done = true; return makeCakeOrder(state, day);
}
export function startCake(state, n) { state.market.cake = { npc: n.id, order: n.cakeAsk, until: state.minutes + CONFIG.art.deal.wait, by: null }; n.bubble = { kind: 'cake' }; }
export function endCake(state, how, line) { const m = state.market, c = m.cake; m.cake = null; if (!c) return; const n = m.npcs.find(q => q.id === c.npc); if (n) { n.t = n.spot?.mins ?? 0; n.bubble = null; n.cakeAsk = null; } m.events.push({ type: 'haggle', how, line, x: n?.x, y: n?.y }); }
export function cakeStay(state) { const c = cakeAsker(state); if (c && taken(state, c)) return no('A friend is dealing with them'); if (c) { c.by = state.actorSlot ?? 0; c.until = state.minutes + CONFIG.art.deal.wait; } return { ok: !!c, msg: '' }; }
const taken = (state, c) => c.by != null && c.by !== (state.actorSlot ?? 0);
export const cakeNo = state => { const c = cakeAsker(state); if (!c) return no('They have gone'); if (taken(state, c)) return no('A friend is dealing with them'); endCake(state, 'walk', '"No trouble. Another time."'); return { ok: true, msg: '' }; };
export function cakeYes(state, days) {
  const c = cakeAsker(state); if (!c) return no('They have gone'); if (taken(state, c)) return no('A friend is dealing with them'); days = Math.round(+days); if (!(days >= 1 && days <= O().late.length)) return no('Pick a day'); const B = cakeBook(state), o = { ...c.order, id: ++B.n, day: dayOf(state) + days, late: days }; B.list.push(o); endCake(state, 'deal', '"Lovely. See you then."'); return { ok: true, msg: '', order: o.id, day: o.day };
}

// ---------- the day ----------
export const cakeToday = (state, o) => o.day === dayOf(state), cakeWaiting = (state, o) => cakeToday(state, o) && hourOf(state) >= O().from && open(state);
export const cakeDayWord = (state, o) => { const d = o.day - dayOf(state); return d <= 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`; };
const say = (state, kind, o, pay) => { const B = cakeBook(state); B.news = { n: (B.news?.n || 0) + 1, kind, who: o.who, pay: pay || 0, people: O().lose }; };
function settle(state, o, it) {
  const B = cakeBook(state), P = cakePay(state, o, it), t = state.market?.today; state.money = r2(state.money + P.total); earn(state, 'cakes', P.total); if (t) t.money = r2((t.money || 0) + P.total); B.list = B.list.filter(q => q !== o); B.done++; return P;
}
// handed over, out of this farmer's pockets
export function giveCake(state, id) {
  const o = cakeOrder(state, id); if (!o) return no('That order is settled'); if (!cakeWaiting(state, o)) return no(cakeToday(state, o) ? `${o.who} comes at noon` : `${o.who} comes on day ${o.day}`); let it = o.left, i = -1; if (!it) { i = cakeFor(state, o); if (i < 0) { const q = state.inventory.slots.find(s => s?.kind === 'cake'); return no(q ? cakeWrong(state, o, q) : 'You have no cake in your pockets'); } it = state.inventory.slots[i]; } else { const w = cakeWrong(state, o, it); if (w) return no(w); }
  const P = settle(state, o, it); if (i >= 0) removeFromSlot(state.inventory, i, 1); sendHome(state, o.id); return { ok: true, msg: '', gave: { order: { ...o, left: undefined }, cake: { ...it }, pay: P } };
}
export function leaveCake(state, id) {
  const o = cakeOrder(state, id); if (!o) return no('That order is settled'); if (o.left) return no('Its cake is here already'); const i = cakeFor(state, o); if (i < 0) { const q = state.inventory.slots.find(s => s?.kind === 'cake'); return no(q ? cakeWrong(state, o, q) : 'You have no cake in your pockets'); } const { fz, ...it } = state.inventory.slots[i]; o.left = { ...it, qty: 1 }; removeFromSlot(state.inventory, i, 1); return { ok: true, msg: `Left at the stall for ${o.who}` };
}
export function takeCakeBack(state, id) { const o = cakeOrder(state, id); if (!o?.left) return no('That order is settled'); if (!hasRoom(state.inventory, o.left)) return no('No pocket free'); addItem(state.inventory, o.left); delete o.left; return { ok: true, msg: '' }; }
const sendHome = (state, id) => { for (const n of state.market?.npcs || []) if (n.cakeFor === id) { n.cakeFor = null; n.bubble = null; n.plan = []; } };
const attended = state => !!state.market?.at || !!state.market?.folk?.length;
// with the clock: a cake left for them goes at noon (at the market, once they have walked up to it); nobody left one, they go home when it shuts
export function cakeTick(state) {
  const B = state.cakes; if (!B?.list.length) return; const day = dayOf(state), h = hourOf(state); for (const o of [...B.list]) {
    if (o.day > day || (o.day === day && h < O().from)) continue; const shut = o.day < day || h >= CONFIG.market.close, here = state.market?.npcs?.some(n => n.cakeFor === o.id && n.phase === 'do');
    if (o.left && !cakeWrong(state, o, o.left) && (shut || here || !attended(state))) { const P = settle(state, o, o.left); sendHome(state, o.id); say(state, 'sold', o, P.total); }
    else if (shut) { B.list = B.list.filter(q => q !== o); addKnown(state, -O().lose); sendHome(state, o.id); say(state, 'missed', o); } }
}
// who should be walking in to collect: asked as the market runs
export const cakeComing = state => cakeOrders(state).filter(o => cakeWaiting(state, o) && !state.market.npcs.some(n => n.cakeFor === o.id));
// by morning: a day the road is shut moves every cake due to the next; and the day's reminders for the paper
export function cakeMorning(state) {
  const day = dayOf(state), L = [], shut = state.weather?.closed && state.weather.day === day; for (const o of cakeOrders(state)) { if (o.day !== day) continue; if (shut) { o.day++; L.push(`${o.who} can't get to the market for the cake: tomorrow instead.`); } else L.push(`${o.who} collects a cake today, at your stall from noon${o.left ? '. It is there already' : ''}.`); } return L;
}

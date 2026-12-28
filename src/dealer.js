// Build 761: people bring pictures to your stall (Cillian: a pawnshop, for art). With `deal.people` (500) knowing your farm and
// the stall open, up to `perDay` a day come to the counter with something. Who comes and what they bring goes by how many know
// you; how they look goes by what it is worth: a neighbour, a dealer, an agent, or the auction house with a guard.
// A real picture is one of the art world's own (art.js): nobody knew where it was, or its owner is selling. A fake is one of
// `FAKES`: a habit wrong, signed in the wrong corner, a picture somebody else already owns, or a number that was never made.
// The game never says which: what you see is said plainly, and the rest is looked up. The bargain is `market.caller`; what you
// bought is `art.own`, and `art.log` is the art world's record of it, so nobody sells what is yours.
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';
import { PAINTERS } from './painters.js';
import { artWorld, ensureArt, painter, parseKey, picKey, pictureOf, ownerOf, isLost, exists, worthToday, salesOf, allFamous, nice, money, YOU } from './art.js';
import { known, addKnown, knownPatience } from './known.js';

const D = () => CONFIG.art.deal, dayOf = s => Math.floor(s.minutes / 1440) + 1, no = msg => ({ ok: false, msg }), r2 = v => Math.round(v * 100) / 100;
const TOWN = ['Moss', 'Perrin', 'Juno', 'Wick', 'Tansy', 'Rook', 'Fennel', 'Bay', 'Clem', 'Sorrel', 'Teal', 'Linden'], PROS = ['Arden Pike', 'Robin Quayle', 'Lux Marlowe', 'Sasha Vane', 'Emery Stroud', 'Marlo Finch'];
// how they look, by what it is worth: [least worth, sprite, line under the name]
export const LOOKS = [{ at: 0, variant: null, who: 'from the town' }, { at: 1000, variant: 12, who: 'a dealer' }, { at: 10000, variant: 13, who: 'an art agent' }, { at: 50000, variant: 14, who: 'from the auction house', guard: 15 }];
const lookOf = w => LOOKS.reduce((t, l, i) => w >= l.at ? i : t, 0), sir = n => n.replace(/^The /, 'the ');
const ATTIC = [['Found it in my aunt\'s attic.', 'It was behind a wardrobe when we moved in.', 'It has hung in our hall as long as I can remember.'], ['It came out of a house clearance.', 'It was in a box with some curtains.'], ['The family found it when they cleared the house.', 'It was wrapped in a blanket for forty years.'], ['It has been in a bank vault for sixty years.']];
export const FAKES = { habit0: 0.3, habit1: 0.25, corner: 0.15, owned: 0.18, number: 0.12 };
export const tellOf = o => ({ habit0: 0, habit1: 1, corner: 2 })[o.fake] ?? -1;
export const painterOpen = (state, id) => known(state) >= D().people[id];
export const dealOpen = state => known(state) >= Math.min(...Object.values(D().people));
export const callerOf = state => state.market?.caller || null;

// ---------- who comes ----------
function anyKey(state, A, r) { const M = artWorld(state).made[A.id]; let w = r() * M.reduce((a, b) => a + b, 0), set = 0; for (; set < M.length - 1; set++) { if (w < M[set]) break; w -= M[set]; } return `${A.id}:${set}:${1 + Math.floor(r() * M[set])}${A.print ? ':' + (1 + Math.floor(r() * A.print)) : ''}`; }
function findKey(state, A, r, ok) { for (let i = 0; i < 400; i++) { const k = anyKey(state, A, r); if (!isLost(state, k) && !pictureOf(state, k).fame && ok(k)) return k; } return null; }
export function makeOffer(state, seed) {
  const r = makeRng(hashString(`${state.seed || 1}:art:${seed}`)), C = D(), P = PAINTERS.filter(A => painterOpen(state, A.id)); if (!P.length) return null;
  P.sort((a, b) => C.people[a.id] - C.people[b.id]); let w = r() * P.length * (P.length + 1) / 2, A = P[0]; for (let i = 0; i < P.length; i++) { A = P[i]; w -= i + 1; if (w < 0) break; }   /* the ones you have just reached come more */
  const roll = r(), fakeRoll = r(), kindRoll = r(), today = dayOf(state), held = k => ownerOf(state, k), settled = k => today - (salesOf(state, { key: k, n: 1 })[0]?.d ?? -1e9) >= CONFIG.art.keep;
  let fake = null, key = null, from = null;
  if (known(state) >= C.famous && roll < C.fameChance) { const L = allFamous(state).filter(f => held(f.key) !== YOU && !isLost(state, f.key)); if (L.length) { key = r.pick(L).key; from = held(key); if (from && fakeRoll < C.fake) { fake = 'owned'; from = null; } } }
  if (!key) {
    if (fakeRoll < C.fake) { let t = kindRoll; for (const [k, v] of Object.entries(FAKES)) { fake = k; t -= v; if (t < 0) break; } }
    if (fake === 'number') { const q = parseKey(anyKey(state, A, r)); key = A.print ? `${A.id}:${q.set}:${q.n}:${A.print + 1 + Math.floor(r() * 20)}` : `${A.id}:${q.set}:${artWorld(state).made[A.id][q.set] + 1 + Math.floor(r() * 9)}`; }
    else if (fake === 'owned') key = findKey(state, A, r, k => held(k) && held(k) !== YOU);
    else if (fake || r() < C.attic) key = findKey(state, A, r, k => !held(k));
    else { key = findKey(state, A, r, k => held(k) && held(k) !== YOU && settled(k)); from = key && held(key); }
  }
  if (!key) return null;
  const X = pictureOf(state, key), worth = worthToday(state, key), clean = worth / (X.wear?.worth || 1), look = lookOf(worth), pro = look > 0;
  const ask = nice(clean * r.range(...C.ask[pro ? 1 : 0])), floor = Math.min(ask, nice(Math.max(1, worth * r.range(...(fake ? C.floor[2] : C.floor[pro ? 1 : 0])))));   /* they ask as if it were perfect: the damage is yours to find */
  const patience = r.int(...C.patience) + knownPatience(state), name = look === 3 ? 'Harrow and Bell' : r.pick(pro ? PROS : TOWN), one = X.A.name, story = from ? `I'm selling it for ${sir(from)}.` : r.pick(ATTIC[look]);
  return { key, fake, from, name, look, ask, first: ask, floor, patience, full: patience, v: 1, line: `${story} It's a real ${one}. I want ${money(ask)}.` };
}
// called as the market runs: when the next one is due, they walk in at the gate as a shopper does
export function dueCaller(state) {
  const m = state.market, C = D(), day = dayOf(state); if (!m.open || !dealOpen(state)) return null;
  const T = m.artDay?.day === day ? m.artDay : (m.artDay = { day, n: 0, next: null }), r = makeRng(hashString(`${state.seed || 1}:artday:${day}:${T.n}`));
  if (T.next == null) T.next = state.minutes + r.range(...(T.n ? C.gap : C.first));
  if (T.n >= C.perDay || state.minutes < T.next || m.caller || m.npcs.some(n => n.art)) return null;
  const o = makeOffer(state, `${day}:${T.n}`); T.n++; T.next = null; return o;
}
export function startCaller(state, n) { const m = state.market; m.caller = { ...n.art, npc: n.id, until: state.minutes + D().wait }; n.bubble = { kind: 'art' }; }
// they go: `how` is deal, no, cross or late
export function endCaller(state, how, line) { const m = state.market, c = m.caller; m.caller = null; if (!c) return; const n = m.npcs.find(q => q.id === c.npc); if (n) { n.t = n.spot?.mins ?? 0; n.bubble = null; n.art = null; } m.events.push({ type: 'haggle', how: how === 'deal' ? 'deal' : 'walk', line, x: n?.x, y: n?.y }); }
export function callerTick(state) { const c = state.market.caller; if (!c) return; if (!state.market.npcs.some(n => n.id === c.npc)) state.market.caller = null; else if (state.minutes >= c.until) endCaller(state, 'late', '"I can\'t wait all day."'); }

// ---------- the bargain ----------
export const stay = state => { const c = callerOf(state); if (c) c.until = Math.max(c.until, state.minutes + D().wait); return { ok: !!c, msg: '' }; };   // looking takes as long as it takes
export const peopleFor = price => Math.max(1, Math.round(Math.sqrt(price) * D().buyPeople));
function take(state, price) {
  const c = callerOf(state); if (state.money < price) return no('Not enough money');
  const day = dayOf(state), art = ensureArt(state), fair = price >= worthToday(state, c.key) * D().fair; state.money = r2(state.money - price); state.market.today.spent = r2((state.market.today.spent || 0) + price);
  (art.own = art.own || []).push({ key: c.key, fake: c.fake || null, paid: price, day, from: c.from || null, name: c.name });
  if (c.fake !== 'owned' && c.fake !== 'number') (art.log = art.log || []).push({ d: day, key: c.key, price, seller: c.from || 'a private seller' });   /* the records believe a good fake too; the other two they never would */
  const people = fair ? peopleFor(price) : 0; if (people) addKnown(state, people); endCaller(state, 'deal', '"Deal."');
  return { ok: true, msg: '', bought: c.key, paid: price, people, float: `−${money(price)}` };
}
export function payAsk(state) { const c = callerOf(state); return c ? take(state, c.ask) : no('They have gone'); }
export function sendOff(state) { if (!callerOf(state)) return no('They have gone'); endCaller(state, 'no', '"Fair enough."'); return { ok: true, msg: '' }; }
export function offerFor(state, price) {
  const c = callerOf(state), C = D(); if (!c) return no('They have gone'); price = Math.round(+price); if (!(price > 0)) return no('Offer something first');
  if (state.money < price) return no('Not enough money'); if (price >= c.ask) return take(state, c.ask); if (price >= c.floor) return take(state, price);
  const rude = price < c.floor * C.insult, r = makeRng(hashString(`${state.seed || 1}:artoffer:${c.key}:${c.v}:${price}`)); c.patience -= rude ? 2 : 1; c.v++; stay(state); if (rude) addKnown(state, -C.rudePeople);
  if (c.patience <= 0) { endCaller(state, 'cross', rude ? '"You insult me. Good day."' : '"We are too far apart."'); return { ok: true, msg: '', walked: true, rude }; }
  c.ask = Math.max(c.floor, Math.min(c.ask, nice(c.ask - (c.ask - Math.max(price, c.floor * 0.7)) * r.range(...C.give))));
  c.line = rude ? `${money(price)}? Don't be silly. ${money(c.ask)}.` : r.pick([`I could do ${money(c.ask)}.`, `Call it ${money(c.ask)}.`, `${money(c.ask)}, and I'm being kind.`]); return { ok: true, msg: '', ask: c.ask, rude };
}

// ---------- what there is to see ----------
export const titleOf = (state, key) => { const X = pictureOf(state, key); return X.name + (X.no ? `, ${X.no}/${X.A.print}` : ''); };
export function seen(state, c, looked, turned) {
  const X = pictureOf(state, c.key), A = X.A, out = [`${A.kind.split(',')[0]}${A.print ? '' : `, ${X.size.name.toLowerCase()}`}`];
  if (looked) out.push(`Signed ${A.ink}, bottom ${c.fake === 'corner' ? 'left' : 'right'}`, X.wear ? X.wear.name : 'No damage anywhere');
  if (turned) out.push(`Label: ${titleOf(state, c.key)}`, c.from ? `Stamped: ${c.from}` : 'No owner\'s stamp'); return out;
}
// what you have bought, with what each would be worth if it is what they said
export const yours = state => (state.art?.own || []).map(o => ({ ...o, name: titleOf(state, o.key), by: painter(parseKey(o.key).id).name, worth: worthToday(state, o.key) }));
export { exists, picKey };

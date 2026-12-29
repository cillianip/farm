// Build 761: people bring pictures to your stall (Cillian: a pawnshop, for art). With `deal.people` (500) knowing your farm and
// the stall open, up to `perDay` a day come to the counter with something. Who comes and what they bring goes by how many know
// you; how they look goes by what it is worth: a neighbour, a dealer, an agent, or the auction house with a guard.
// A real picture is one of the art world's own (art.js): nobody knew where it was, or its owner is selling. A fake is one of
// `FAKES`: a habit wrong, signed in the wrong corner, a picture somebody else already owns, or a number that was never made.
// The game never says which: what you see is said plainly, and the rest is looked up. The bargain is `market.caller`; what you
// bought is `art.own`, and `art.log` is the art world's record of it, so nobody sells what is yours.
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';
import { isGood, goodOf, goodWorth, goodPrice, timesOf, goodsShare, kindOf, kindsFor, GROUPS } from './goods.js';   // Build 773
import { painters, artWorld, ensureArt, painter, parseKey, picKey, pictureOf, ownerOf, isLost, exists, worthToday as artWorth, salesOf, allFamous, nice, money, YOU, COLLECTORS } from './art.js';
import { known, addKnown, knownPatience } from './known.js';
import { earn } from './economy.js';
import { addItem, removeFromSlot } from './items.js';

const D = () => CONFIG.art.deal, dayOf = s => Math.floor(s.minutes / 1440) + 1, no = msg => ({ ok: false, msg }), r2 = v => Math.round(v * 100) / 100;
const TOWN = ['Moss', 'Perrin', 'Juno', 'Wick', 'Tansy', 'Rook', 'Fennel', 'Bay', 'Clem', 'Sorrel', 'Teal', 'Linden', 'Ash', 'Briar', 'Cedar', 'Ellis', 'Frankie', 'Hollis', 'Indigo', 'Jules', 'Kit', 'Lark', 'Nico', 'Oakley', 'Pip', 'Quinn', 'Reed', 'Sage', 'Umber', 'Yarrow'], PROS = ['Arden Pike', 'Robin Quayle', 'Lux Marlowe', 'Sasha Vane', 'Emery Stroud', 'Marlo Finch', 'Remy Aldous', 'Toni Brask', 'Jess Corrigan', 'Alexis Thorne', 'Noor Hallam', 'Bex Sorley', 'Cam Whitlock', 'Ira Penrose'];
// Build 795 (Cillian: they were always Linden): nobody whose name came up among the last `n`
function freshName(state, o, n = 10) { const m = state.market, was = m.names = m.names || [], L = TOWN.includes(o.name) ? TOWN : PROS.includes(o.name) ? PROS : COLLECTORS.includes(o.name) ? COLLECTORS : null; if (L && was.includes(o.name)) { const free = L.filter(q => !was.includes(q) && q !== o.from); if (free.length) o.name = free[hashString(`${state.seed || 1}:name:${state.minutes}`) % free.length]; } was.push(o.name); if (was.length > n) was.splice(0, was.length - n); return o; }
// how they look, by what it is worth: [least worth, sprite, line under the name]
export const LOOKS = [{ at: 0, variant: null, who: 'from the town' }, { at: 1000, variant: 12, who: 'a dealer' }, { at: 10000, variant: 13, who: 'an art agent' }, { at: 50000, variant: 14, who: 'from the auction house', guard: 15 }];
// Build 773: a picture or a thing, by its key
export const worthToday = (state, key) => isGood(key) ? goodWorth(state, key) : artWorth(state, key);
export const pawnOpen = state => !!state.unlocks?.pawn;
const lookOf = w => LOOKS.reduce((t, l, i) => w >= l.at ? i : t, 0), sir = n => n.replace(/^The /, 'the ');
const ATTIC = [['Found it in my aunt\'s attic.', 'It was behind a wardrobe when we moved in.', 'It has hung in our hall as long as I can remember.'], ['It came out of a house clearance.', 'It was in a box with some curtains.'], ['The family found it when they cleared the house.', 'It was wrapped in a blanket for forty years.'], ['It has been in a bank vault for sixty years.']];
export const FAKES = { habit0: 0.3, habit1: 0.25, corner: 0.15, owned: 0.18, number: 0.12 };
export const tellOf = o => ({ habit0: 0, habit1: 1, corner: 2 })[o.fake] ?? -1;
export const painterOpen = (state, id) => known(state) >= D().people[id];
export const dealOpen = state => pawnOpen(state) && known(state) >= Math.min(...Object.values(D().people));
export const callerOf = state => state.market?.caller || null;

// ---------- who comes ----------
function anyKey(state, A, r) { const M = artWorld(state).made[A.id]; let w = r() * M.reduce((a, b) => a + b, 0), set = 0; for (; set < M.length - 1; set++) { if (w < M[set]) break; w -= M[set]; } return `${A.id}:${set}:${1 + Math.floor(r() * M[set])}${A.print ? ':' + (1 + Math.floor(r() * A.print)) : ''}`; }
function findKey(state, A, r, ok) { for (let i = 0; i < 400; i++) { const k = anyKey(state, A, r); if (!isLost(state, k) && !pictureOf(state, k).fame && ok(k)) return k; } return null; }
export function makeOffer(state, seed) {
  const r = makeRng(hashString(`${state.seed || 1}:art:${seed}`)), C = D(), P = painters(state).filter(A => painterOpen(state, A.id)); if (!P.length) return null;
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
// Build 773: a tool or a toy: they ask as if it were whole, and some say a better name than the one on it
const ATTIC2 = ['It was in the shed when we moved in.', 'It was my uncle\'s.', 'I found it clearing out the loft.', 'We have two of them now.', 'It has sat in a drawer for years.'];
export function makeGood(state, seed) {
  const r = makeRng(hashString(`${state.seed || 1}:goods:${seed}`)), C = D(), G = CONFIG.goods, all = kindsFor(Math.max(G.people, known(state))), K = (() => { const by = k => G.comes[k.group]; let w = r() * all.reduce((n, k) => n + by(k), 0); for (const k of all) { w -= by(k); if (w < 0) return k; } return all[0]; })(), roll = (() => { let w = r(), i = 0; for (; i < 2; i++) { if (w < G.odds[i]) break; w -= G.odds[i]; } return i; })(), bad = r() < G.badOdds, look = r.int(9, 9999);   /* Build 775: its own colours and little extras */
  const says = roll < 2 && r() < G.lie ? roll + 1 : roll, key = `g:${K.id}:${roll}:${bad ? 1 : 0}:${look}`, worth = goodWorth(state, key), as = goodPrice(state, K.id) * timesOf(says, false, K.id), look2 = Math.min(1, lookOf(as)), ask = Math.max(2, nice(as * r.range(...C.ask[0]))), floor = Math.min(ask, Math.max(1, nice(worth * r.range(...C.floor[0]))));
  const patience = r.int(...C.patience) + knownPatience(state), maker = GROUPS[K.group].makes[says];
  return { key, fake: null, from: null, says, name: r.pick(look2 ? PROS : TOWN), look: look2, ask, first: ask, floor, patience, full: patience, v: 1, line: `${r.pick(look2 ? ATTIC[1] : ATTIC2)} ${says ? `It's a real ${maker}.` : 'I don\'t know who made it.'} I want ${money(ask)}.` };
}
// called as the market runs: when the next one is due, they walk in at the gate as a shopper does
export function dueCaller(state) {
  const m = state.market, C = D(), day = dayOf(state); if (!m.open || !dealOpen(state)) return null;
  const T = m.artDay?.day === day ? m.artDay : (m.artDay = { day, n: 0, next: null }), r = makeRng(hashString(`${state.seed || 1}:artday:${day}:${T.n}`));
  if (T.next == null) T.next = state.minutes + r.range(...(T.n ? C.gap : C.first));
  if (m.caller) T.next = Math.max(T.next, state.minutes + C.after);   /* 789: a breather after the last one, however long that took */
  if (T.n >= C.perDay || state.minutes < T.next || m.caller || m.npcs.some(n => n.art)) return null;
  const at = `${day}:${T.n}`, o = makeRng(hashString(`${state.seed || 1}:which:${at}`))() < goodsShare(known(state)) ? makeGood(state, at) : makeOffer(state, at); T.n++; T.next = null; return o && freshName(state, o);
}

export function startCaller(state, n) { const m = state.market; if (n.art.buy) return meetBuyer(state, n); m.caller = { ...n.art, npc: n.id, until: state.minutes + D().wait }; n.bubble = { kind: isGood(n.art.key) ? 'goods' : 'art' }; }
// they go: `how` is deal, no, cross or late
export function endCaller(state, how, line) { const m = state.market, c = m.caller; m.caller = null; if (!c) return; const n = m.npcs.find(q => q.id === c.npc); if (n) { n.t = n.spot?.mins ?? 0; n.bubble = null; n.art = null; } m.events.push({ type: 'haggle', how: how === 'deal' ? 'deal' : 'walk', line, x: n?.x, y: n?.y }); }
export function callerTick(state) { const c = state.market.caller; if (!c) return; if (!state.market.npcs.some(n => n.id === c.npc)) state.market.caller = null; else if (state.minutes >= c.until) endCaller(state, 'late', '"I can\'t wait all day."'); }

// ---------- the bargain ----------
export const stay = state => { const c = callerOf(state); if (c) { c.by = state.actorSlot ?? 0; c.until = Math.max(c.until, state.minutes + D().wait); } return { ok: !!c, msg: '' }; };   // looking takes as long as it takes
export const peopleFor = price => Math.max(1, Math.round(Math.sqrt(price) * D().buyPeople));
function take(state, price) {
  const c = callerOf(state); if (state.money < price) return no('Not enough money');
  const day = dayOf(state), art = ensureArt(state), fair = price >= worthToday(state, c.key) * D().fair; state.money = r2(state.money - price); state.market.today.spent = r2((state.market.today.spent || 0) + price); state.market.today.spentTrade = r2((state.market.today.spentTrade || 0) + price);
  const rec = { id: newId(state), key: c.key, fake: c.fake || null, paid: price, day, from: c.from || null, name: c.name }; mine(state).push(rec); const pocket = !isGood(c.key) && toPocket(state, rec);
  if (!isGood(c.key) && c.fake !== 'owned' && c.fake !== 'number') (art.log = art.log || []).push({ d: day, key: c.key, price, seller: c.from || 'a private seller' });   /* the records believe a good fake too; the other two they never would */
  const people = fair ? peopleFor(price) : 0; if (people) addKnown(state, people); endCaller(state, 'deal', '"Deal."');
  return { ok: true, msg: '', bought: c.key, pocket, paid: price, people, float: `−${money(price)}` };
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
export const titleOf = (state, key) => { if (isGood(key)) return goodOf(key).K.name; const X = pictureOf(state, key); return X.name + (X.no ? `, ${X.no}/${X.A.print}` : ''); };
export function seen(state, c, looked, turned) {
  if (isGood(c.key)) { const q = goodOf(c.key), out = [q.K.name]; if (looked) out.push(q.state); if (turned) out.push(q.make ? q.K.group === 'jewel' ? `The mark inside: ${q.maker}` : `The name on it: ${q.maker}` : q.K.group === 'jewel' ? 'No mark on it anywhere' : 'No name on it anywhere'); return out; }   /* Build 773 */
  const X = pictureOf(state, c.key), A = X.A, out = [`${A.kind.split(',')[0]}${A.print ? '' : `, ${X.size.name.toLowerCase()}`}`];
  if (looked) out.push(`Signed ${A.ink}, bottom ${c.fake === 'corner' ? 'left' : 'right'}`, X.wear ? X.wear.name : 'No damage anywhere');
  if (turned) out.push(`Label: ${titleOf(state, c.key)}`, c.from ? `Stamped: ${c.from}` : 'No owner\'s stamp'); return out;
}
// what you have bought, with what each would be worth if it is what they said
export const yours = state => mine(state).map(o => ({ ...o, name: titleOf(state, o.key), by: isGood(o.key) ? `${goodOf(o.key).maker}. ${goodOf(o.key).state}` : painter(parseKey(o.key).id).name, worth: worthToday(state, o.key) }));
export { exists, picKey, isGood, kindOf };

// ---------- Build 763: selling them ----------
// Put up to `sell.out` of your pictures out, each at a price of yours or for offers only. Collectors come for them while the
// stall is open. One who would pay your price pays it; one who nearly would, or who came for offers, makes you an offer, and
// `market.caller` is the bargain again, with `buy` set. A fake goes as if it were real, and is mostly found out a few days
// later (art.due): the money goes back, the fake comes back marked, the record is struck, and a share of your people leave.
const X = () => D().sell;
const newId = state => { const a = ensureArt(state); return a.ids = (a.ids || 0) + 1; };
export function mine(state) { const a = ensureArt(state); a.own = a.own || []; for (const o of a.own) if (o.id == null) o.id = newId(state); return a.own; }
export const picById = (state, id) => mine(state).find(o => o.id === id) || null;
export const outNow = state => (state.art?.own || []).filter(o => o.out);
export const copyPrice = (state, o) => Math.max(1, nice(worthToday(state, o.key) * X().copy));
export const buyersADay = state => X().perDay + X().more.filter(n => known(state) >= n).length;
// Build 768: on a stand at the farm. A stand keeps the picture's number; one picture is on one stand, and never on a stand and for sale at once
const stands = state => state.world.tiles.filter(t => t.obj?.kind === 'easel');
export const onStand = (state, id) => stands(state).some(t => t.obj.pic === id);
export const standPic = (state, o) => { const p = o?.pic != null ? (state.art?.own || []).find(q => q.id === o.pic) : null; return p && !p.out ? p : null; };
// Build 795 (Cillian: the painting should be an item): a picture is a thing you carry. Its record stays in art.own, with where it is:
// `out` (for sale at the stall), `hung` (on a stand), `item` (in a pocket, a chest, a barrow, on the ground), or none of them: at the
// pawnshop. The item only holds the record's number, so there is never more than one of it; `mendPictures` puts that right on every load
export const pocketOf = (state, id) => state.inventory.slots.findIndex(it => it?.kind === 'picture' && it.pic === id);
const toPocket = (state, o) => { if (addItem(state.inventory, { kind: 'picture', qty: 1, pic: o.id, key: o.key, name: titleOf(state, o.key), by: painter(parseKey(o.key).id).name })) return false; o.item = true; delete o.hung; return true; };
const fromPocket = (state, o) => { const i = pocketOf(state, o.id); if (i < 0) return false; removeFromSlot(state.inventory, i, 1); delete o.item; return true; };
export const whereIs = (state, o) => o.out ? 'out' : o.hung ? 'stand' : o.item ? pocketOf(state, o.id) >= 0 ? 'pocket' : 'away' : 'shop';
const notHere = w => w === 'stand' ? 'It is on a stand at home: bring it to the stall' : 'It is not with you: bring it here in your pocket';
export function takeHome(state, id) { const o = picById(state, id); if (!o) return no('You no longer have it'); if (isGood(o.key)) return no('Only pictures go home with you'); const w = whereIs(state, o); if (w === 'out') return no('It is out for sale: take it in first'); if (w !== 'shop') return no('It is not at your pawnshop'); return toPocket(state, o) ? { ok: true, msg: '', home: true } : no('No pocket free'); }
export function mendPictures(state) {
  const own = state.art?.own; if (!own?.length && !state.art) return; const by = new Map((own || []).map(o => [o.id, o])), items = new Set(), hung = new Set(), seen = new Set();
  const bad = it => { const o = by.get(it.pic); if (!o || o.out || items.has(it.pic) || hung.has(it.pic)) return true; items.add(it.pic); return false; };
  const walk = (v, f) => { if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v); f(v); for (const k of Object.keys(v)) if (k !== 'label') walk(v[k], f); };   /* a chest's label shows a likeness, not the thing */
  walk(state, v => { if (v.kind === 'easel' && v.pic != null) { const o = by.get(v.pic); if (!o || o.out || hung.has(v.pic)) v.pic = null; else hung.add(v.pic); } }); seen.clear();
  walk(state, v => { if (Array.isArray(v.slots)) v.slots.forEach((it, i) => { if (it?.kind === 'picture' && bad(it)) v.slots[i] = null; }); }); if (Array.isArray(state.drops)) state.drops = state.drops.filter(d => d?.item?.kind !== 'picture' || !bad(d.item));
  for (const o of own || []) { delete o.item; delete o.hung; if (hung.has(o.id)) o.hung = true; else if (items.has(o.id)) o.item = true; }
}
export function hangUp(state, at, id) {
  const e = state.world.tiles[at]?.obj; if (e?.kind !== 'easel') return no('The stand is gone'); const o = picById(state, id); if (!o) return no('You no longer have it'); if (isGood(o.key)) return no('The stand is for pictures'); if (o.out) return no('It is out for sale at the stall: take it in first');
  if (e.pic === id && o.hung) return { ok: true, msg: '', hung: true }; const w = whereIs(state, o); if (w !== 'pocket') return no(w === 'shop' ? 'It is at your pawnshop: take it home from there' : w === 'stand' ? 'It is on another stand: take it down first' : 'Carry it here in your pocket');
  const was = standPic(state, e); fromPocket(state, o); if (was) toPocket(state, was); o.hung = true; e.pic = id; return { ok: true, msg: '', hung: true };   /* the one that hung there comes into the pocket this one left */
}
export function takeDown(state, at) { const e = state.world.tiles[at]?.obj; if (e?.kind !== 'easel') return no('The stand is gone'); const o = standPic(state, e); if (o && !toPocket(state, o)) return no('No pocket free'); e.pic = null; return { ok: true, msg: '', hung: true }; }
export function putOut(state, id, price = null) {
  const o = picById(state, id); if (!o) return no('You no longer have it'); if (o.known) return no('Everyone knows it is a fake: sell it as a copy'); if (!o.out && outNow(state).length >= X().out) return no(`Only ${X().out} fit on the stall`);
  { const w = whereIs(state, o); if (w === 'stand' || w === 'away') return no(notHere(w)); }
  if (price != null) { price = Math.round(+price); if (!(price > 0)) return no('Set a price first'); } fromPocket(state, o); o.out = { price }; return { ok: true, msg: '', put: true };
}
export function takeIn(state, id) { const o = picById(state, id); if (!o) return no('You no longer have it'); if (callerOf(state)?.buy === id) endCaller(state, 'no', '"Oh. Another time."'); delete o.out; return { ok: true, msg: '' }; }
const income = (state, v) => { const t = state.market.today; state.money = r2(state.money + v); earn(state, 'art', v); t.art = r2((t.art || 0) + v); t.money = r2((t.money || 0) + v); };
export function sellCopy(state, id) { const o = picById(state, id); if (!o) return no('You no longer have it'); if (isGood(o.key)) return no('Only a picture can be a copy'); { const w = whereIs(state, o); if (w === 'stand' || w === 'away') return no(notHere(w)); } fromPocket(state, o); const v = copyPrice(state, o), was = !o.known && o.fake !== 'owned' && o.fake !== 'number'; if (callerOf(state)?.buy === id) endCaller(state, 'no', '"Oh. A copy?"'); mine(state).splice(mine(state).indexOf(o), 1); if (was) strike(state, o.key); income(state, v); return { ok: true, msg: '', copy: true, total: v, float: `+${money(v)}` }; }
const strike = (state, key) => (ensureArt(state).log = state.art.log || []).push({ d: dayOf(state), key, price: 0, struck: true });
export function dueBuyer(state) {
  const m = state.market, C = X(), day = dayOf(state), L = outNow(state); if (m.caller && m.buyDay?.next != null) m.buyDay.next = Math.max(m.buyDay.next, state.minutes + D().after); if (!m.open || !L.length || m.caller || m.npcs.some(n => n.art)) return null;
  const T = m.buyDay?.day === day ? m.buyDay : (m.buyDay = { day, n: 0, next: null }), r = makeRng(hashString(`${state.seed || 1}:artbuy:${day}:${T.n}`)); if (T.n >= buyersADay(state)) return null;
  if (T.next == null) T.next = state.minutes + r.range(...(T.n ? C.gap : C.first)); if (state.minutes < T.next) return null;
  T.n++; T.next = null; const o = r.pick(L), w = worthToday(state, o.key), names = isGood(o.key) && w < LOOKS[1].at ? TOWN : COLLECTORS.filter(n => n !== o.from), patience = r.int(...D().patience) + knownPatience(state);
  return freshName(state, { buy: o.id, key: o.key, name: r.pick(names), look: lookOf(w), top: nice(w * r.range(...C.top)), first: 0, patience, full: patience, v: 1, from: o.from });
}
function meetBuyer(state, n) {
  const m = state.market, c = n.art, o = picById(state, c.buy), C = X(), leave = (kind, line) => { n.bubble = { kind }; n.art = null; m.events.push({ type: 'haggle', how: 'walk', line, x: n.x, y: n.y }); }; if (!o?.out) return leave('none', '"Oh, it\'s gone."');
  const price = o.out.price; if (price != null && price <= c.top) { const r = sellTo(state, o, price, c.name); m.artSold = { key: o.key, price, who: c.name, people: r.people, n: (m.artSold?.n || 0) + 1 }; n.bubble = null; n.art = null; m.events.push({ type: 'sale', total: price, tip: 0, qty: 1, x: n.x, y: n.y }); return; }
  if (price != null && price > c.top * C.reach) return leave('dear', '"Too dear for me."');
  const r = makeRng(hashString(`${state.seed || 1}:artopen:${c.key}:${n.id}`)), offer = Math.min(c.top, nice(c.top * r.range(...C.open)));
  m.caller = { ...c, offer, first: offer, price, npc: n.id, until: state.minutes + D().wait, line: price != null ? `${money(price)} is more than I had in mind. Would you take ${money(offer)}?` : `I like this one. I can offer ${money(offer)}.` }; n.bubble = { kind: 'offer' };
}
function sellTo(state, o, price, who) {
  const a = ensureArt(state), day = dayOf(state), L = mine(state), C = X(), r = makeRng(hashString(`${state.seed || 1}:found:${o.id}:${day}`)), people = Math.max(1, Math.round(Math.sqrt(price) * C.people)); L.splice(L.indexOf(o), 1); income(state, price); addKnown(state, people);
  if (!isGood(o.key) && o.fake !== 'owned' && o.fake !== 'number') (a.log = a.log || []).push({ d: day, key: o.key, price, seller: YOU, buyer: who });
  const roll = r(), days = r.int(...C.foundDays); if (o.fake && roll < (o.fake === 'owned' || o.fake === 'number' ? C.foundOwned : C.found)) (a.due = a.due || []).push({ o: { ...o, out: undefined }, price, who, day: day + days });
  return { people };
}
export function acceptBuyer(state) { const c = callerOf(state); return c?.buy ? closeWith(state, c.offer) : no('They have gone'); }
function closeWith(state, price) { const c = callerOf(state), o = picById(state, c.buy); if (!o) { endCaller(state, 'no', '"Oh, it\'s gone."'); return no('You no longer have it'); } const r = sellTo(state, o, price, c.name); endCaller(state, 'deal', '"Deal."'); return { ok: true, msg: '', sold: c.key, total: price, who: c.name, people: r.people, float: `+${money(price)}` }; }
export function askBuyer(state, price) {
  const c = callerOf(state), C = X(); if (!c?.buy) return no('They have gone'); price = Math.round(+price); if (!(price > 0)) return no('Name a price first'); if (price <= c.offer) return closeWith(state, c.offer); if (price <= c.top) return closeWith(state, price);
  const greedy = price > c.top * C.insult, r = makeRng(hashString(`${state.seed || 1}:artask:${c.key}:${c.v}:${price}`)); c.patience -= greedy ? 2 : 1; c.v++; stay(state);
  if (c.patience <= 0) { endCaller(state, 'cross', greedy ? '"You must be joking. Good day."' : '"Too rich for me."'); return { ok: true, msg: '', walked: true }; }
  c.offer = Math.min(c.top, Math.max(c.offer, nice(c.offer + (c.top - c.offer) * r.range(...D().give)))); c.line = greedy ? `${money(price)}? No. ${money(c.offer)}.` : r.pick([`I can go to ${money(c.offer)}.`, `Meet me at ${money(c.offer)}?`, `${money(c.offer)}, and I should not.`]); return { ok: true, msg: '', offer: c.offer };
}
// each night: the fakes you sold that somebody has now looked at properly
export function artNight(state) {
  const a = state.art, out = []; if (!a?.due?.length) return out; const day = dayOf(state), L = a.due.filter(q => q.day <= day); a.due = a.due.filter(q => q.day > day);
  for (const q of L) { const back = Math.min(state.money, q.price); state.money = r2(state.money - back); const lost = Math.round(known(state) * X().foundPeople); addKnown(state, -known(state) * X().foundPeople); if (q.o.fake !== 'owned' && q.o.fake !== 'number') strike(state, q.o.key); mine(state).push({ ...q.o, id: newId(state), known: true }); out.push(`${titleOf(state, q.o.key)}, which you sold to ${sir(q.who)}, is a fake. You gave back ${money(back)}, and ${lost.toLocaleString('en-US')} ${lost === 1 ? 'person' : 'people'} went off you.`); }
  return out;
}

// Build 456: serving ice cream by hand (Cillian's workflow). Behind the store's counter, or at the truck, your share of the
// customers come to you in a line (up to `line.max`): each wants a scoop or two of flavours you have on show (now and then
// one you have not: say sorry and they choose again), and waits only so long (`line.patience` game minutes). You scoop from
// the tubs on show onto a cone (a wrong one goes in the bin, wasted) and hand it over: they pay what the scoops are worth,
// and if it is what they asked for, tip by how quickly (up to `line.tip`), and count fully toward the hype. Step away and
// your line goes to the servers, or leaves. Your share: all of them with no staff, else by how many each can serve.
import { CONFIG } from './config.js';
import { hashString } from './rng.js';
import { freshness } from './cold.js';
import { STORE } from './world.js';

const LN = () => CONFIG.kitchen.icecream.line, TK = () => CONFIG.kitchen.icecream.truck, r2 = v => Math.round(v * 100) / 100, fail = msg => ({ ok: false, msg });
const isTub = it => it?.kind === 'dish' && it.dish === 'icecream';
const seated = (state, place) => !!(place === 'truck' ? state.icecream?.ups?.truckSeats : state.icecream?.ups?.storeSeats);   // Build 458
// where the tubs on show are: the truck's freezer, or the store's freezers (passed in as lists of slot arrays)
function shelves(state, place, storeFreezers) { return place === 'truck' ? [state.icecream?.truck?.tubs || []] : storeFreezers(state).map(({ t }) => t.obj.slots); }
const opensOf = (state, place) => { const I = state.icecream, o = place === 'truck' ? I.truck : I.store; o.opens = o.opens || {}; return o.opens; };
// the flavours on show: tubs in the freezers and tubs already open
export function onShow(state, place, storeFreezers) {
  const out = new Map(), add = (name, n, grade, colours) => { const e = out.get(name) || { name, scoops: 0, grade, colours }; e.scoops += n; out.set(name, e); };
  for (const [name, o] of Object.entries(opensOf(state, place))) if (o.left > 0) add(name, o.left, o.grade, o.colours);
  for (const list of shelves(state, place, storeFreezers)) for (const it of list) if (isTub(it)) add(it.name, it.qty * TK().scoops, it.grade, it.colours);
  return [...out.values()];
}
function scoopOf(state, place, name, storeFreezers) {
  const opens = opensOf(state, place); let o = opens[name];
  if (!(o?.left > 0)) { o = null; for (const list of shelves(state, place, storeFreezers)) { const i = list.findIndex(it => isTub(it) && it.name === name); if (i < 0) continue; const it = list[i];
      const each = (it.each || 0) * freshness(it, state.minutes); it.qty--; if (!it.qty) { if (place === 'truck') list.splice(i, 1); else list[i] = null; } state.icecream.sold = (state.icecream.sold || 0) + 1;
      o = opens[name] = { left: TK().scoops, price: r2(each / TK().scoops), grade: it.grade, colours: it.colours }; break; } }
  if (!o) return null; o.left--; if (!o.left) delete opens[name]; return { name, price: o.price, grade: o.grade, colours: o.colours };
}
export const lineOf = state => state.icecream?.line || null;
function newCustomer(state, place, storeFreezers) {
  const I = state.icecream, L = I.line, id = (L.next = (L.next || 0) + 1), h = k => hashString(`ice${id}:${k}:${Math.floor(state.minutes / 1440)}`) % 1000 / 1000;
  const show = onShow(state, place, storeFreezers).filter(f => f.scoops > 0); if (!show.length) return null;
  const n = h('n') < 1 / (seated(state, place) ? LN().twoSeated : TK().two) ? 2 : 1, want = Array.from({ length: n }, (_, k) => show[Math.floor(h('f' + k) * show.length)].name);
  if (h('odd') < LN().odd) { const fruit = Object.values(state.species).filter(sp => ['bush', 'tree', 'vine', 'gourd'].includes(sp.genome.family)).map(sp => `${sp.name} ice cream`).filter(nm => !show.some(f => f.name === nm)); if (fruit.length) want[0] = fruit[Math.floor(h('odd2') * fruit.length)]; }
  return { id, want, at: state.minutes, v: Math.floor(h('v') * 6) };
}
// a minute of your line: `share` of the customers come to it while you serve; the line empties when you step away
export function lineTick(state, dtMinutes, { place, here, perDay, staff, storeFreezers, D, sell }) {
  const I = state.icecream; if (!I) return; const L = I.line || (I.line = { list: [], next: 0, acc: 0, place });
  if (!here || L.place !== place) { for (const c of L.list) { if (staff) sell(c.want.length); else D.walked++; } L.list = []; L.place = place; I.cone = []; if (!here) return; }
  const mins = (CONFIG.market.close - CONFIG.market.open) * 60; L.acc = (L.acc || 0) + perDay * dtMinutes / mins;
  while (L.acc >= 1) { L.acc -= 1; if (L.list.length >= LN().max) { D.queue = (D.queue || 0) + 1; continue; } const c = newCustomer(state, place, storeFreezers); if (c) L.list.push(c); else D.walked++; }
  for (const c of [...L.list]) if (state.minutes - c.at > LN().patience) { L.list.splice(L.list.indexOf(c), 1); D.walked++; if (c === L.list[0]) I.cone = []; }
}
export const patienceLeft = (state, c) => Math.max(0, 1 - (state.minutes - c.at) / LN().patience);
// the hand serving: a scoop onto the cone, the cone in the bin, sorry, and handing it over
export function serveScoop(state, name, storeFreezers) { const I = state.icecream, L = I?.line; if (!L?.list.length) return fail('Nobody is waiting'); I.cone = I.cone || []; if (I.cone.length >= 3) return fail('Three scoops is a tower'); const sc = scoopOf(state, L.place, name, storeFreezers); if (!sc) return fail('None of that left'); I.cone.push(sc); return { ok: true, msg: '' }; }
export function serveBin(state) { const I = state.icecream; if (!I?.cone?.length) return fail(''); const n = I.cone.length; I.cone = []; return { ok: true, msg: `${n} ${n === 1 ? 'scoop' : 'scoops'} in the bin` }; }
export function serveSorry(state, storeFreezers) {
  const I = state.icecream, L = I?.line, c = L?.list[0]; if (!c) return fail(''); const show = onShow(state, L.place, storeFreezers).filter(f => f.scoops > 0).map(f => f.name);
  const missing = c.want.findIndex(n => !show.includes(n)); if (missing < 0) return fail('You have what they asked for');
  if (!show.length) { L.list.shift(); I.cone = []; return { ok: true, msg: '"Never mind"' }; } c.want[missing] = show[hashString(`sorry${c.id}`) % show.length]; c.sorry = true; return { ok: true, msg: `"Oh, ${c.want[missing].replace(/ ice cream$/, '').toLowerCase()} then"` };
}
export function serveHand(state, earn) {
  const I = state.icecream, L = I?.line, c = L?.list[0]; if (!c) return fail('Nobody is waiting'); if (!I.cone?.length) return fail('Scoop their order first');
  const D = L.place === 'truck' ? (I.today || (I.today = { day: Math.floor(state.minutes / 1440) + 1, customers: 0, scoops: 0, money: 0, tips: 0, walked: 0, you: 0, kinds: [] })) : (I.shopDay || (I.shopDay = { day: Math.floor(state.minutes / 1440) + 1, customers: 0, scoops: 0, money: 0, tips: 0, walked: 0, queue: 0, you: 0, kinds: [], fine: 0 }));
  const got = I.cone.map(s => s.name).sort().join('|'), right = got === [...c.want].sort().join('|'), price = r2(I.cone.reduce((a, s) => a + s.price, 0)), tip = right ? r2(price * LN().tip * patienceLeft(state, c)) : 0;
  state.money = r2(state.money + price + tip); earn(state, 'icecream', price + tip); D.customers++; D.scoops += I.cone.length; D.money = r2(D.money + price); D.tips = r2(D.tips + tip); D.you = 1; if (right) D.mine = (D.mine || 0) + 1;
  for (const s of I.cone) { if (!(D.kinds || (D.kinds = [])).includes(s.name)) D.kinds.push(s.name); if (s.grade >= 3) D.fine = (D.fine || 0) + 1; }
  L.list.shift(); I.cone = []; if (right && seated(state, L.place)) { I.sat = [...(I.sat || []).filter(x => state.minutes - x.at < LN().sitMins), { v: c.v, at: state.minutes, place: L.place }].slice(-6); }
  return { ok: true, msg: right ? (tip ? `"Lovely!" ${'$' + price.toFixed(2)} and a ${'$' + tip.toFixed(2)} tip` : `${'$' + price.toFixed(2)}`) : `"That's not what I asked for..." ${'$' + price.toFixed(2)}, no tip`, right, price, tip };
}
// where your line stands: in front of the counter, by where you stand behind it; at the truck, at its hatch
export const linePos = (state, k, MK) => { const L = state.icecream?.line; if (L?.place === 'truck') { const h = MK.icetruck.hatch; return { x: h.x - 0.8 * k, y: h.y + 0.2 * k }; } const fx = Math.max(STORE.x0 + 2, Math.min(STORE.pass - 1.5, state.player.x)); return { x: fx + (k % 2 ? 0.6 : 0) * (k ? 1 : 0), y: STORE.counter + 1.35 + 0.85 * k }; };

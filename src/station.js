// Build 376: the railway station (the freight run, piece 4). Drive your freight vehicle here and move its crates by hand:
// onto the goods train when it stands at the platform, or into the yard to wait for the next one. Trains run on set days
// (every few days, in the morning till the afternoon); at its hour the train leaves and what is on its wagons is sold:
// the first `full` of each crop at the full price, every one after at `cut`, never lower. A flat fee is taken per train
// that carries anything. The yard keeps crates as long as they wait; nothing in a crate goes off.
import { CONFIG } from './config.js';
import { dayOf, hourOf, freightVehicle, priceCrate, truckSlots, advance, gameMinutesPerRealSecond } from './sim.js';
import { earn, tally, formatMoney } from './economy.js';
import { shopOpen, deliverWagons } from './shop.js';   // Build 400: far buyers

const fail = msg => ({ ok: false, msg });
const TC = () => CONFIG.freight.train;
export function ensureFreight(state) { const F = state.freight || (state.freight = {}); F.yard = F.yard || []; F.wagons = F.wagons || []; F.size = F.size || 0; F.trains = F.trains || 0; F.filed = Math.min(F.filed ?? F.wagons.length, F.wagons.length); if (F.hauled) { for (const c of F.wagons.slice(-F.hauled)) c.hauled = true; delete F.hauled; } return F; }   // Build 377: a train loaded before waybills came is taken as filed   // Build 389: the haulier's crates marked one by one, not counted
export const trainSize = state => TC().sizes[Math.min(TC().sizes.length - 1, ensureFreight(state).size || 0)];
export const trainSlots = state => trainSize(state).wagons * trainSize(state).per;
export const yardMax = state => trainSlots(state);   // Build 384: the yard holds one full train
export const trainEvery = state => TC().departures[Math.min(TC().departures.length - 1, ensureFreight(state).dep || 0)].every;   // Build 378: more departures bought
export const isTrainDay = (day, every = TC().every) => day >= TC().first && (day - TC().first) % every === 0;
export const trainIn = state => isTrainDay(dayOf(state), trainEvery(state)) && hourOf(state) >= TC().arrive && hourOf(state) < TC().depart;
export const atStation = state => freightVehicle(state)?.at === 'station';
// the next trains still to come (today's, if it hasn't left yet)
export function nextTrains(state, n = 3) { const out = []; let d = dayOf(state); if (hourOf(state) >= TC().depart) d++; for (; out.length < n; d++) if (isTrainDay(d, trainEvery(state))) out.push(d); return out; }
export const hourWords = h => h === 12 ? 'noon' : h < 12 ? `${h}am` : `${h - 12}pm`;
// what a train pays for these crates: per crop, the first `full` at full price, then `cut`
export const trainPrice = (state, crates) => priceCrate(state, crates.flatMap(c => c.items || []), {}, TC().demand);
const fresh = it => (!it.kind || it.kind === 'crop') && !it.product;   // Build 378: what the refrigerated wagon is for
export function trainQuote(state, crates = ensureFreight(state).wagons) {
  if (shopOpen(state)) { const ord = crates.filter(c => c.sold?.far), total = Math.round(ord.reduce((a, c) => a + c.sold.value, 0) * 100) / 100, fee = crates.length ? trainSize(state).fee : 0;   // Build 400: once the shop is open the train carries far buyers' orders, each paid at its price
    return { lines: ord.map(c => ({ name: `Order ${c.sold.no}`, qty: (c.items || []).reduce((a, it) => a + (it.qty || 1), 0), total: c.sold.value, cut: 0 })), total, count: ord.reduce((a, c) => a + (c.items || []).reduce((b, it) => b + (it.qty || 1), 0), 0), fee, chill: 0, net: Math.round((total - fee) * 100) / 100, crates: crates.length }; }
  const P = trainPrice(state, crates), fee = crates.length ? trainSize(state).fee : 0, chill = ensureFreight(state).reefer ? Math.round(priceCrate(state, crates.flatMap(c => c.items || []).filter(fresh), {}, TC().demand).total * TC().reefer.bonus * 100) / 100 : 0; return { ...P, fee, chill, net: Math.round((P.total + chill - fee) * 100) / 100, crates: crates.length }; }
// one crate at a time: from your vehicle, to the train if it is in and has room, else to the yard; from the yard to the
// train; or (back) from the yard onto your vehicle
export function moveCrate(state, from, to) {
  const F = ensureFreight(state), V = freightVehicle(state); if (!V || V.at !== 'station') return fail('Your vehicle is not at the station');
  const src = from === 'van' ? (V.bed = V.bed || []) : from === 'yard' ? F.yard : null; if (!src) return fail('');
  if (!src.length) return fail(from === 'van' ? 'Your vehicle is empty' : 'The yard is empty');
  if (to === 'train' && shopOpen(state) && !src[src.length - 1].sold?.far) return fail('Only a crate a far buyer has bought goes on the train: it waits in the yard');   // Build 400
  if (to === 'train') { if (!trainIn(state)) return fail(`No train in: the next is day ${nextTrains(state, 1)[0]}, ${hourWords(TC().arrive)} to ${hourWords(TC().depart)}`); if (F.wagons.length >= trainSlots(state)) return fail('The train is full'); }
  if (to === 'yard' && F.yard.length >= yardMax(state)) return fail(`The yard holds ${yardMax(state)}: one full train`);
  if (to === 'van' && V.bed.length >= truckSlots(state, 3)) return fail('Your vehicle is full');
  const dst = to === 'train' ? F.wagons : to === 'yard' ? F.yard : V.bed, c = src.pop(); dst.push(c); if (to === 'train') F.wagonDay = dayOf(state);
  return { ok: true, msg: '', to, bin: !!c.bin };
}
// a click on the vehicle or the yard: where its next crate goes
export const vanGoes = state => trainIn(state) && ensureFreight(state).wagons.length < trainSlots(state) ? 'train' : 'yard';
// Build 377: paperwork. The train takes only the crates on a filed waybill: the first `filed` on its wagons. Filling one in
// is work done by hand at the office: tick off each crate, sign it, type its line. Crates put on after it was filed need a
// waybill of their own; any still without one at the hour are left on the platform, in the yard, for the next train
export const unfiled = state => { const F = ensureFreight(state); return F.wagons.length - F.filed; };
export const waybillNo = state => ensureFreight(state).trains + 1;
export const waybillLine = (state, n) => `${n} CRATE${n === 1 ? '' : 'S'} FOR THE DAY ${ensureFreight(state).wagonDay ?? dayOf(state)} TRAIN`;
export function fileWaybill(state, upTo) { const F = ensureFreight(state); if (!trainIn(state)) return fail('The train has gone'); const n = Math.min(upTo, F.wagons.length) - F.filed; if (n <= 0) return fail('Nothing to file'); F.filed += n; return { ok: true, msg: `Waybill filed: ${n} crate${n === 1 ? '' : 's'} go with the train at ${hourWords(TC().depart)}.`, n }; }
// every minute: the train leaves at its hour, and what it carries is paid for (also a train missed while the game was shut)
// Build 378: the haulage contract. Build 389: a yard run, not the whole job: on a day with no train, from the hour trains
// come in, your freight vehicle goes off with the haulier if it is home with a load, leaves its crates in the station yard
// (as many as the yard has room for) and is home again by the hour trains leave. Putting them on a train and the waybill
// stay yours. The haulier's crates are marked, and it takes its cut of what they make when a train carries them
function haulTick(state) {
  const F = state.freight, V = freightVehicle(state), day = dayOf(state), hr = hourOf(state);
  if (V?.at === 'haul' && (F?.haulOut?.day !== day || hr >= TC().depart)) delete V.at;
  // Build 388: F.noHaul: the haulier switched off at the freight bay
  if (!F?.haul || F.noHaul || F.hauledDay === day || isTrainDay(day, trainEvery(state)) || hr < TC().arrive || hr >= TC().depart) return;
  if (!V || V.at || V.impound || !V.bed?.length || F.yard.length >= yardMax(state)) return;
  F.hauledDay = day; let n = 0; while (yardMax(state) > F.yard.length && V.bed.length) { const c = V.bed.shift(); c.hauled = true; F.yard.push(c); n++; }
  V.at = 'haul'; F.haulOut = { day, n };
}
export function stationTick(state) {
  const F = state.freight; if (!F) return; haulTick(state); if (!F.wagons?.length) return;
  if (dayOf(state) === F.wagonDay && hourOf(state) < TC().depart) return;
  const go = F.wagons.slice(0, F.filed ?? F.wagons.length), left = F.wagons.slice(go.length);
  if (shopOpen(state)) { const d = deliverWagons(state, go), fee = go.length ? trainSize(state).fee : 0, net = Math.round((d.value - fee) * 100) / 100; state.stats.farSent = (state.stats.farSent || 0) + d.n; state.stats.bestTrain = Math.max(state.stats.bestTrain || 0, d.n);   // Build 400: far orders paid at their price, the fee taken; anything not ordered stays in the yard
    state.money = Math.round((state.money - fee) * 100) / 100; F.trains++; F.last = { id: F.trains, day: F.wagonDay, crates: d.n, count: d.count, total: d.value, fee, chill: 0, haul: 0, net, left: left.length + d.keep.length, lines: [] };
    F.yard.push(...d.keep, ...left); F.wagons = []; F.filed = 0; delete F.wagonDay; return; }
  const q = trainQuote(state, go), qty = cs => cs.reduce((a, c) => a + (c.items || []).reduce((b, it) => b + (it.qty || 1), 0), 0), all = qty(go), hauled = qty(go.filter(c => c.hauled)), haul = hauled && all ? Math.round((q.total + q.chill) * hauled / all * TC().haul.cut * 100) / 100 : 0; q.net = Math.round((q.net - haul) * 100) / 100;   // Build 389: the cut on the haulier's share of the goods
  state.money = Math.round((state.money + q.net) * 100) / 100; earn(state, 'train', q.net);
  state.stats.sold += q.count; for (const c of go) for (const it of c.items || []) tally(state, it.species, 'sold', it.qty);
  F.trains++; F.last = { id: F.trains, day: F.wagonDay, crates: q.crates, count: q.count, total: q.total, fee: q.fee, chill: q.chill, haul, net: q.net, left: left.length, lines: q.lines.map(l => ({ name: l.name, qty: l.qty, total: l.total, cut: l.cut })) };
  F.yard.push(...left); F.wagons = []; F.filed = 0; delete F.wagonDay;
}
export const netWords = n => n >= 0 ? formatMoney(n) : `a loss of ${formatMoney(-n)}`;
const plural = n => `${n} crate${n === 1 ? '' : 's'}`;
export const lastTrainWords = L => (L.crates ? `The goods train left with ${plural(L.crates)}: ${formatMoney(L.total + (L.chill || 0))}, less the ${formatMoney(L.fee)} fee${L.haul ? ` and the haulier's ${formatMoney(L.haul)}` : ''}: ${netWords(L.net)}.` : 'The goods train left empty.') + (L.left ? ` ${plural(L.left)} had no waybill: ${L.left === 1 ? 'it waits' : 'they wait'} in the station yard.` : '');
// there and back: arriving takes the road's hour; leaving puts the vehicle back on the road
export function arriveStation(state, together = false) { const V = freightVehicle(state); const events = together ? [] : advance(state, CONFIG.market.travelMinutes / gameMinutesPerRealSecond()); if (V) V.at = 'station'; const sl = events.find(e => e.type === 'sleep'); if (sl?.report) { const t = 'Two in the morning caught you on the road: you dozed in the cab at the station yard and woke there.'; sl.report.lines.push(t); (sl.report.notes.town ||= []).push(t); } ensureFreight(state); return { ok: true, events }; }   /* 683: you still get there */
export function leaveStation(state) { const V = freightVehicle(state); if (!V || V.at !== 'station') return fail('Not at the station'); V.at = 'road'; return { ok: true, msg: '', level: V.level || 0, load: (V.bed || []).length, slots: truckSlots(state, 3) }; }

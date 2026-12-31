// The races (Build 479, horses part two). A gate at the end of the market's lane opens the course's office: one meeting a
// day, three races (a sprint, a middle, a long one) against five horses from the town's stables, run in
// that order (Build 807: the free gallop against the course's old horse is gone). You ride a horse to the market (she waits in the square), pay the
// fee, and ride her yourself: hold to push, let go to settle. Pushing runs at her top speed and burns stamina; settled she
// cruises and gets a little back; empty, she fades. A hot horse keeps pulling when you let go. Sitting a length behind
// another horse (cover) costs less stamina. It is 90% the horse and 10% the rider: a well-paced ride gains some lengths,
// a badly paced one loses some, and a slow horse never wins. Rivals' form and odds are shown and shift with no formula.
import { CONFIG } from './config.js';
import { hashString } from './rng.js';
import { earn, formatMoney } from './economy.js';
import { addItem, hasRoom } from './items.js';   // Build 542: the Cup in a pocket
import { dayOf, weatherToday } from './sim.js';
import { feedFactor, horseCoat, horseWord, isStallion, horseDay, horsePastBest, horseName, stableTiles, horseRef, squareHorses, horseTag } from './horses.js';   // Build 666: the square's horses
import { gateTalk } from './course.js';   // Build 484

const RC = () => CONFIG.races;
const fail = msg => ({ ok: false, msg });
const r2 = v => Math.round(v * 100) / 100;
const roll = (key, k) => hashString(`${key}:${k}`) % 10000 / 10000;
export const STABLES = [{ id: 'oak', name: 'Hollow Oak', silks: '#2f6f3e' }, { id: 'mill', name: 'Millbrook', silks: '#2b4f9e' }, { id: 'grey', name: 'Greyfield', silks: '#7a7a86' }, { id: 'vane', name: 'Vane & Sons', silks: '#b8322a' }, { id: 'lark', name: 'Larkspur Lodge', silks: '#8b4fa8' }];
const NAMES = ['Ember', 'Quickwater', 'Marigold', 'Tallow', 'Nightjar', 'Brambling', 'Hearth', 'Sixpence', 'Whistler', 'Coppice', 'Larkrise', 'Dunlin', 'Sorrel', 'Tinder', 'Flint', 'Harrier', 'Bellwether', 'Saltmarsh', 'Kestrel', 'Gloaming', 'Thistledown', 'Ironside', 'Wren', 'Lantern', 'Cinder', 'Moorhen', 'Fathom', 'Greylag', 'Tansy', 'Stormcock', 'Pipit', 'Oakum', 'Redwing', 'Juniper', 'Halyard', 'Teasel'];
// Build 539 (Cillian: classes, told apart): three classes, Town, County and the Open. Every meeting runs one race of
// each (the distances come round), the rivals bred to the class's band, fee and purse × its mult, the stand fuller for
// the better class. A horse of yours runs in her class or above, never below; two wins in her class and she goes up,
// a win above it puts her there at once; past her best she may run a class down
export const CLASSES = () => RC().classes;
export const classIdx = id => Math.max(0, CLASSES().findIndex(c => c.id === (id || 'town')));
export const classNameOf = h => CLASSES()[classIdx(h?.cls)].name;
export const horseClass = (state, h) => Math.max(0, classIdx(h?.cls) - (horsePastBest(state, h) ? 1 : 0));
export const className = (state, h) => CLASSES()[horseClass(state, h)].name;
// Build 480: jockeys for hire. Each rides to a style with some luck; his name and his line are for you to read what you
// like into. He takes `jockeyCut` of what the horse wins, on top of his fee
// Build 481: the roster is made for each farm (names, styles and lines put together from parts, each with a twist of
// his own on the style and his own luck), and turns over: a jockey retires after a career and a new name takes his place.
// JOCKEYS_OLD are the first six, kept for old saves that already hired them; `jockeysOf` is the roster
export const JOCKEYS_OLD = [
  { id: 'pike', name: 'Tom Pike', style: 'front', line: 'Goes off like a shot and dares them to catch him.', fee: 60 },
  { id: 'ashby', name: 'Nell Ashby', style: 'late', line: 'Sits quiet, then comes with a rush. Never hurries.', fee: 90 },
  { id: 'crane', name: 'Wat Crane', style: 'steady', line: 'Rides every race the same. Reliable, they say.', fee: 70 },
  { id: 'dew', name: 'Mab Dew', style: 'late', line: 'Talks to the horse the whole way round.', fee: 120 },
  { id: 'holt', name: 'Jory Holt', style: 'front', line: 'Hates being behind. Hates it.', fee: 50 },
  { id: 'vesey', name: 'Ada Vesey', style: 'steady', line: 'Counts the furlongs under her breath.', fee: 140 }];
export const STYLE_WORDS = { front: 'a front runner', late: 'a late burst', steady: 'steady all the way' };
const FIRSTS = ['Tom', 'Nell', 'Wat', 'Mab', 'Jory', 'Ada', 'Kit', 'Bea', 'Hal', 'Pim', 'Rue', 'Dax', 'Wren', 'Oti', 'Lark', 'Sol', 'Fen', 'Ivy', 'Ned', 'Tam'];
const LASTS = ['Pike', 'Ashby', 'Crane', 'Dew', 'Holt', 'Vesey', 'Marrow', 'Quill', 'Tansy', 'Brook', 'Sedge', 'Ward', 'Finch', 'Hobb', 'Rook', 'Sayer', 'Coil', 'Thorne', 'Nettle', 'Grice'];
const OPENERS = { front: ['Goes off like a shot', 'Wants the lead by the first post', 'Hates being behind', 'Breaks fast and never looks back', 'Sets the pace and dares them'], late: ['Sits quiet, then comes with a rush', 'Never hurries', 'Waits, and waits, and waits', 'Rides the last furlong like it is the only one', 'Comes from the clouds'], steady: ['Rides every race the same', 'Counts the furlongs under her breath', 'Keeps a clock in his head', 'Neither hurries nor dawdles', 'Even as a millpond'] };
const HABITS = ['Talks to the horse the whole way round.', 'Chews a straw to the line.', 'Will not ride on a Tuesday, they say.', 'Sings under his breath.', 'Hums.', 'Never looks at the board.', 'Reads the going with a stick.', 'Swears by oats.', 'Wears the same gloves since a boy.', 'Keeps a feather in the cap.', 'Says little.', 'Laughs at the start.'];
const mkJockey = (seed, n, day) => { const key = `jockey${seed}:${n}`, st = ['front', 'late', 'steady'][Math.floor(roll(key, 's') * 3)], f = FIRSTS[Math.floor(roll(key, 'f') * FIRSTS.length)], l = LASTS[Math.floor(roll(key, 'l') * LASTS.length)];
  return { id: `j${n}`, name: `${f} ${l}`, style: st, fee: 50 + Math.round(roll(key, 'fee') * 10) * 10, line: `${OPENERS[st][Math.floor(roll(key, 'o') * OPENERS[st].length)]}. ${HABITS[Math.floor(roll(key, 'h') * HABITS.length)]}`, twist: { e: r2(roll(key, 'te') * 2 - 1), k: r2(roll(key, 'tk') * 2 - 1), keep: r2(roll(key, 'tp') * 2 - 1) }, luck: r2(0.6 + roll(key, 'lu') * 0.8), since: day, rides: 0, wins: 0, career: Math.round(RC().career * (0.7 + roll(key, 'c') * 0.6)) }; };
// the roster: six riding, made once, and turned over as careers end (a new name in the old one's place)
export function jockeysOf(state) {
  const R = ensureRaces(state), day = dayOf(state); if (!R.roster) { R.roster = [0, 1, 2, 3, 4, 5].map(n => mkJockey(state.seed || 1, n, day)); R.rosterN = 6; }
  R.roster.forEach((j, i) => { if (day - j.since >= j.career) { R.retired = (R.retired || []).concat([`${j.name} (${j.rides} ${j.rides === 1 ? 'ride' : 'rides'}, ${j.wins} ${j.wins === 1 ? 'win' : 'wins'})`]).slice(-6); R.roster[i] = mkJockey(state.seed || 1, R.rosterN++, day); } });
  return R.roster;
}
export const jockeyOf = (id, state = null) => (state ? jockeysOf(state).find(j => j.id === id) : null) || JOCKEYS_OLD.find(j => j.id === id) || null;
// his plan for the ride: his style, with the day's luck in it
export const jockeyPlan = (j, key) => { const l = k => roll(key, k) * 2 - 1, L = RC().jockeyLuck * (j.luck ?? 1), t = j.twist || { e: 0, k: 0, keep: 0 }; return j.style === 'front' ? { early: 5 + t.e * 1.5 + l('e') * 2 * L, kick: 0.62 + t.k * 0.06 + l('k') * 0.15 * L, keep: 0.2 + t.keep * 0.05 } : j.style === 'late' ? { early: 0, kick: 0.58 + t.k * 0.06 + l('k') * 0.15 * L, keep: 0.5 + t.keep * 0.1 } : { early: 1.5 + t.e * 0.8 + l('e') * L, kick: 0.5 + t.k * 0.05 + l('k') * 0.12 * L, keep: 0.35 + t.keep * 0.08 }; };   // Build 481: his own twist on the style, his own luck
export const COURSES = [{ id: 'sprint', name: 'The Sprint', word: 'a sprint' }, { id: 'middle', name: 'The Mile', word: 'a middle-distance race' }, { id: 'long', name: 'The Stayers', word: 'a long race' }];
// the town's stables and their horses, once, from the farm's seed: hidden genes round a class, a coat, a name
export function ensureRaces(state) {
  if (state.races) return state.races;
  const seed = state.seed || 1, day = dayOf(state), stables = STABLES.map((st, i) => ({ id: st.id, n: 3, horses: [0, 1, 2].map(k => mkRival(seed, st.id, i * 3 + k, k, day - Math.floor(roll(`rival${seed}:${st.id}:${k}`, 'age') * 60))) }));
  state.races = { stables, ran: {}, results: [], record: { runs: 0, wins: 0, places: 0, won: 0 }, season: {} }; return state.races;
}
const mkRival = (seed, stId, nameIx, n, born, cls = 'town') => { const key = `rival${seed}:${stId}:${n}`, [a, z] = CLASSES()[classIdx(cls)]?.band || RC().rival.class, g = {}; for (const gk of ['speed', 'stamina', 'temper']) g[gk] = r2(a + (z - a) * roll(key, gk)); return { id: `${stId}${n}`, cls, name: NAMES[nameIx % NAMES.length], look: Math.floor(roll(key, 'look') * 6), genes: g, form: [], born, retires: RC().rival.days[0] + Math.round(roll(key, 'ret') * (RC().rival.days[1] - RC().rival.days[0])) }; };
// Build 481: the town's horses age: past her days one retires and a new one of the stable's comes through, so the field
// you race against changes over the seasons
export function refreshStables(state) {
  const R = ensureRaces(state), day = dayOf(state), seed = state.seed || 1, sk = seasonKey(state);
  if (R.lastSk != null && R.lastSk !== sk) { const mine = myHorses(state).filter(h => h.rec?.sk === R.lastSk && (h.rec.pts || 0) > 0).map(h => ({ h: { name: horseName(state, h), look: h.look || 0, pts: h.rec.pts, wins: h.rec.sWins || 0, tag: h.tag || (h.tag = `c${R.lastSk}-${hashString(`cup${state.seed || 1}:${R.lastSk}:${horseName(state, h)}`) % 1000000}`) }, st: { name: 'your stable' }, yours: true }));   // Build 537: your horses stand in the table too
    const P = q => q.yours || q.h.sk === R.lastSk ? (q.h.pts || 0) : 0, Wn = q => q.yours || q.h.sk === R.lastSk ? (q.h.wins || 0) : 0, ranked = R.stables.flatMap((st, i) => st.horses.map(h => ({ h, st: STABLES[i] }))).concat(mine).sort((a, b) => P(b) - P(a) || Wn(b) - Wn(a)), all = ranked.filter(q => P(q) > 0); if (all.length) { const c = { sk: R.lastSk, season: seasonNameOf(R.lastSk), name: all[0].h.name, stable: all[0].st.name, pts: all[0].h.pts || 0, yours: !!all[0].yours, tag: all[0].h.tag, look: all[0].h.look || 0, second: placed(ranked[1]), third: placed(ranked[2]) };   /* Build 542: the next two in the table stand beside you */ (R.champions || (R.champions = [])).push(c); if (c.yours) (R.cups || (R.cups = [])).push(c); } }   // Build 493: a season ends: its champion is written down
  R.lastSk = sk;
  R.stables.forEach((st, si) => st.horses.forEach((h, k) => { if (h.born != null && day - h.born >= (h.retires || 90)) { const n = st.n ?? 3; st.n = n + 1; R.gone = (R.gone || []).concat([`${h.name} of ${STABLES[si].name}`]).slice(-5); st.horses[k] = mkRival(seed, st.id, si * 3 + n + 7 * si, n, day - Math.floor(roll(`rival${seed}:${st.id}:${n}`, 'age') * 10), h.cls); } }));
  R.stables.forEach((st, si) => { for (const c of CLASSES().slice(1)) { let guard = 0; while (st.horses.filter(h => h.cls === c.id).length < RC().perClass && guard++ < 10) { const n = st.n ?? 3; st.n = n + 1; st.horses.push(mkRival(seed, st.id, 15 + si * 4 + (n - 3), n, day - Math.floor(roll(`rival${seed}:${st.id}:${n}`, 'age') * 40), c.id)); } } });   // Build 539: each stable keeps horses of every class (an old save gets them here)
  return R;
}
// Build 541 (Cillian: the Cup as a moment, not a line): a Cup of yours waits until you take a seat in the stand; there
// it is presented in the view, your champion at the line under it, and then it stands at her stable
const placed = q => q ? { name: q.h.name, stable: q.st.name, look: q.h.look || 0, silks: q.yours ? '#f0c040' : q.st.silks } : null;   // Build 542: who stood beside you
export const pendingCup = state => (state.races?.cups || []).find(c => !c.presented) || null;
export function presentCup(state) {
  const c = pendingCup(state); if (!c) return fail(''); const it = { kind: 'cup', qty: 1, season: c.season, name: c.name, sk: c.sk };
  if (hasRoom(state.inventory, it)) { c.presented = true; addItem(state.inventory, it); return { ok: true, msg: `The ${c.season} Cup is yours, in a pocket: set it on any open grass of yours` }; }   // Build 542: handed to you
  if (hasRoom(state.chest, it)) { c.presented = true; addItem(state.chest, it); return { ok: true, msg: `The ${c.season} Cup is yours. No pocket free: it waits in the farm chest` }; }   // Build 786 (it went to the stable)
  return fail(`No room for the ${c.season} Cup: free a pocket and come in again`);
}
export const seasonKey = state => Math.floor((dayOf(state) - 1) / RC().seasonDays);   // Build 537 (Cillian: a season is seven days): the racing season is the farm's season, day 1 to 7
export const seasonNameOf = sk => CONFIG.seasons.names[((sk % CONFIG.seasons.names.length) + CONFIG.seasons.names.length) % CONFIG.seasons.names.length];
// Build 481: your main rivals: the stables placed nearest you this season (points for first, second, third in races you
// were in), their best horse named
export function rivalsBoard(state) {
  const R = ensureRaces(state), day = dayOf(state), pts = (R.season || {})[seasonKey(state)] || {};
  return STABLES.map((st, i) => { const horses = R.stables[i].horses, best = horses.slice().sort((a, b) => ratingOf(b.genes, b.id, day, arcOf(b, day)) - ratingOf(a.genes, a.id, day, arcOf(a, day)))[0]; return { ...st, points: pts[st.id] || 0, best: best?.name || '', form: best ? formWord(best.form) : '-' }; }).sort((a, b) => b.points - a.points);
}
// Build 493: the horses' own table this season (3-2-1 for the places in every race run, yours or not), the champions of
// seasons past, and who is on the way up or down
// Build 809 (Cillian: none of the horses you race with are on the standings): your own grown horses, wherever they are: at home,
// in the square, grazing, or under you. The table left them out, though their points counted for the Cup
export const myHorses = state => [...new Set([...stableTiles(state).flatMap(({ t }) => t.obj.horses), ...squareHorses(state), ...(state.loose || []).map(p => p.h), state.riding?.h].filter(h => h && !h.foal))];
const mineIn = (state, sk) => myHorses(state).map(h => ({ ...h, id: null, name: horseName(state, h), yours: true, stable: { id: 'you', name: 'your stable', silks: '#f6c453' }, pts: h.rec?.sk === sk ? h.rec.pts || 0 : 0, wins: h.rec?.sk === sk ? h.rec.sWins || 0 : 0, arc: 1, shape: 1, word: 'yours', rating: ratingOf(h.genes || { speed: 0, stamina: 0, temper: 0 }) }));
export function standings(state) {
  const R = refreshStables(state), day = dayOf(state), sk = seasonKey(state), horses = R.stables.flatMap((st, i) => st.horses.map(h => ({ ...h, stable: STABLES[i], pts: h.sk === sk ? (h.pts || 0) : 0, wins: h.sk === sk ? (h.wins || 0) : 0, arc: arcOf(h, day), shape: arcShape(h, day), word: arcWord(h, day), rating: ratingOf(h.genes, '', 0, arcOf(h, day)) })));
  const table = horses.concat(mineIn(state, sk)).sort((a, b) => b.pts - a.pts || b.wins - a.wins || b.rating - a.rating);
  const rising = horses.filter(h => h.word === 'rising').sort((a, b) => b.rating - a.rating)[0] || null, fading = horses.filter(h => h.word === 'past her best' && (h.pts || h.form.some(p => p === 1))).sort((a, b) => a.arc - b.arc)[0] || null;
  return { table, rising, fading, champions: (R.champions || []).slice(-3), season: sk, daysLeft: RC().seasonDays - (day % RC().seasonDays) };
}
export const rivalOf = (state, id) => { for (const st of ensureRaces(state).stables) for (const h of st.horses) if (h.id === id) return { ...h, stable: STABLES.find(q => q.id === st.id) }; return null; };
// a horse's rating today: her genes weighed, drifting a little day to day (no formula to learn)
export const ratingOf = (g, key = '', day = 0, arc = 1) => r2((0.5 * g.speed + 0.35 * g.stamina + 0.15 * (1 - g.temper)) * arc + (key ? (roll(`${key}:${day}`, 'drift') * 2 - 1) * RC().rival.noise : 0));
// Build 493: a town horse's career has a shape, like any athlete's: she comes through green, peaks somewhere in the first
// half of her days, holds, and fades toward retirement. So the standings turn over: rising stars, a best of the best, and
// a champion going downhill. The arc scales her rating and her speed in a race; the odds follow it, the form shows it
// Build 501: the hill alone, without the week's luck: what the standings show as her share of her own best
export function arcShape(h, day) {
  if (h?.born == null) return 1; const P = arcParams(h), age = Math.max(0, day - h.born), career = h.retires || 90;
  if (age < P.peak) return r2(1 - P.green * (1 - age / P.peak)); if (age < P.peak + P.hold) return 1; return r2(1 - P.fade * Math.min(1, (age - P.peak - P.hold) / Math.max(1, career - P.peak - P.hold)) ** 1.4);
}
export function arcOf(h, day) {
  if (h?.born == null) return 1; const age = Math.max(0, day - h.born), A = RC().rival.arc, shape = arcShape(h, day);
  let drift = 0; for (let w = 0, n = Math.floor(age / 7); w < n; w++) drift = Math.max(-A.drift, Math.min(A.drift, drift + (roll(`arc${h.id}:w${w}`, 'walk') * 2 - 1) * A.step));   // a slow random walk, week by week: a bad patch, a purple one
  return r2(Math.max(0.5, shape + drift));
}
// Build 494: nothing about the shape is fixed: how green she arrives, when she peaks, how long she holds it and how hard
// she fades are all her own, drawn once from the ranges in config, and a random walk week by week sits on top
export function arcParams(h) { const A = RC().rival.arc, career = h.retires || 90, k = `arc${h.id}`, pick = ([lo, hi], w) => lo + (hi - lo) * roll(k, w); return { green: pick(A.green, 'green'), peak: career * pick(A.peakAt, 'peak'), hold: career * pick(A.hold, 'hold'), fade: pick(A.fade, 'fade') }; }
export const arcWord = (h, day) => { if (h?.born == null) return ''; const P = arcParams(h), age = day - h.born; return age < P.peak ? 'rising' : age < P.peak + P.hold ? 'at her best' : 'past her best'; };
export const goingToday = state => weatherToday(state)?.rain ? 'soft' : 'firm';
// Build 486: a meeting every `meetingEvery` days, not every day; it is run whether you come or not (raceNight)
export const meetingOn = (state, day = dayOf(state)) => ((day - 1) % RC().seasonDays) % RC().meetingEvery === 0;   // Build 544 (Cillian: a season of 2 or 3 meetings is thin): the odd days of every season, four a season, the Cup decided on its last day
export const nextMeetingIn = state => { const d = dayOf(state); for (let k = 0; k <= RC().meetingEvery; k++) if (meetingOn(state, d + k)) return k; return 0; };
// Build 810 (Cillian: races should just run on schedule, and you join any of them beforehand): the clock's word for an hour, the
// day's times in one line, and the race whose hour has come
export const whenWord = h => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
export const timesLine = () => { const T = RC().times.map(whenWord); return `${T.slice(0, -1).join(', ')} and ${T[T.length - 1]}`; };
export const dueRace = state => { if (!meetingOn(state)) return null; const h = (state.minutes % 1440) / 60; if (h < RC().times[0]) return null; const n = meeting(state).find(r => !r.ran); return n && h >= n.hour ? n : null; };
// today's meeting: the three races, each with five rivals drawn for the day
export function meeting(state) {
  const R = refreshStables(state), day = dayOf(state); if (!meetingOn(state)) return [];   // Build 486: no meeting today (the town's horses age all the same)
  const all = R.stables.flatMap(st => st.horses.map(h => ({ ...h, stable: STABLES.find(q => q.id === st.id) }))), going = goingToday(state);
  return CLASSES().map((cl, ci) => { const c = COURSES[(ci + Math.floor(day / RC().meetingEvery)) % COURSES.length], picked = [], pool = all.filter(h => (h.cls || 'town') === cl.id);   /* Build 539: one race a class, the distances coming round */ for (let k = 0; k < RC().field && pool.length; k++) picked.push(pool.splice(Math.floor(roll(`field${state.seed}:${day}:${c.id}`, k) * pool.length), 1)[0]);
    const rated = picked.map(h => ({ ...h, arc: arcOf(h, day), rating: ratingOf(h.genes, h.id, day, arcOf(h, day)) })), sum = rated.reduce((s, h) => s + weigh(h.rating), 0), day0 = `${day}:${c.id}`;   // Build 493: where she is in her career
    return { ...c, cls: cl.id, clsName: cl.name, name: `The ${cl.name} ${c.name.replace(/^The /, '')}`, len: RC().lengths[c.id], going, fee: RC().fees[c.id] * cl.mult, purse: RC().fees[c.id] * cl.mult * RC().purseMult, hour: RC().times[ci], when: whenWord(RC().times[ci]), ran: !!R.ran[`${day}:${c.id}`], bets: (R.bets || {})[day0] || [], field: rated.map(h => ({ ...h, oddsNum: oddsNum(weigh(h.rating) / sum), odds: oddsWord(weigh(h.rating) / sum) })), yours: yoursIn(state, c.id, sum) }; });
}
const weigh = rating => Math.exp(RC().odds.steep * rating);
export const oddsNum = p => { const O = RC().odds, o = 1 / Math.max(0.02, p * O.cut) - 1; return o < 0.35 ? O.least : Math.max(0.5, Math.floor(o * 2) / 2); };   // Build 828: down to the half below, and as short as 1/5
export const oddsText = o => o === Math.floor(o) ? `${o}/1` : o < 0.5 ? `1/${Math.round(1 / o)}` : `${o * 2}/2`;
// Build 828 (Cillian: can you bet on your own horse?): a horse of yours entered in a race is on the board too, priced on her genes and her feed.
// The others' prices stay as they were: entering a star, backing a rival at the longer price and easing up would be free money
export function yoursIn(state, raceId, sum) {
  const e = (ensureRaces(state).entries?.[dayOf(state)] || []).find(q => q.raceId === raceId), h = e && horseIn(state, e.i); if (!h) return null;
  const g = h.genes || {}, rating = ratingOf({ ...g, speed: g.speed * feedFactor(state, h) * (horsePastBest(state, h) ? RC().oldShow : 1) }), p = weigh(rating) / (sum + weigh(rating));
  return { id: ownRef(e.i), own: true, name: horseName(state, h), stable: { name: 'yours', silks: '#f0c040' }, form: [], rating, oddsNum: oddsNum(p), odds: oddsWord(p) };
}
export const ownRef = tag => `own:${tag}`;
export const betRefOf = h => h?.ref || h?.own || null;   // what a bet on her is kept under   // Build 492: the board's way of writing a price, for bets too
export const oddsWord = p => oddsText(oddsNum(p));
// Build 532: how full the stand is, in seats of a hundred: a few idlers on a day with no meeting, filling before the first
// race, fullest while the meeting runs, nearly empty once the last race is run (the crowd goes home)
export const crowdFill = state => { if (!meetingOn(state)) return 22; const M = meeting(state), on = M.find(r => !r.ran), f = (CLASSES().find(c => c.id === (on || M[M.length - 1])?.cls) || { crowd: 1 }).crowd; return M.every(r => r.ran) ? 10 : Math.round((M.some(r => r.ran) ? 74 : 56) * f); };   // Build 539: the stand fills for the better class
// Build 535 (Cillian: a reporter): the race call, a line read off the running as it stands, changing every few seconds
// (`slot` picks among what there is to say): the off, who leads and by how much, who is closing, who is tiring, the
// straight, a photo at the line, the winner
export function raceCall(R, slot = 0) {
  const H = R?.horses || []; if (!H.length) return '';
  const up = s => String(s || '').toUpperCase(), ord = H.slice().sort((a, b) => b.x - a.x), lead = ord[0], second = ord[1], left = R.len - lead.x;
  if (R.done) { const w = R.order?.[0] || lead; return `${up(w.name)} WINS`; }
  if (R.t < 2) return "THEY'RE OFF";
  const gap = second ? lead.x - second.x : 9;
  if (left < R.len * 0.08) return second && gap < 0.6 ? `A PHOTO AT THE LINE  ${up(lead.name)} AND ${up(second.name)}` : `${up(lead.name)} HAS IT`;
  const tiring = H.find(h => h !== lead && h.stam <= 0.15), closing = ord.slice(1).sort((a, b) => b.v - a.v)[0];
  const picks = [`${up(lead.name)} LEADS BY ${gap < 0.5 ? 'A NECK' : gap < 1.5 ? 'A LENGTH' : `${Math.round(gap)} LENGTHS`}`, closing && closing.v > lead.v ? `${up(closing.name)} CLOSING` : null, tiring ? `${up(tiring.name)} TIRING` : null, left < R.len * 0.3 ? 'INTO THE STRAIGHT' : null].filter(Boolean);
  return picks[Math.abs(slot) % picks.length];
}
// Build 538 (Cillian: selling a good horse for what she is worth): offers. The morning after one of yours wins or runs
// second, now and then a rival stable or an investor writes in with a sum for her, good for three days; accept at the
// entries counter. Her worth: the horse price × her speed and stamina × her record, halved past her best or as a foal
export function horseWorth(state, h) {
  const HR = CONFIG.horses, g = h.genes || {}, avg = ((g.speed || 0) + (g.stamina || 0)) / 2, rec = h.rec || {};
  const base = HR.horsePrice * (0.2 + 1.6 * avg) * (1 + 0.35 * (rec.wins || 0) + 0.1 * (rec.places || 0));   /* Build 540: a plain horse is worth what she cost; a champion about five times */
  return Math.round(base * (h.foal ? 0.5 : horsePastBest(state, h) ? 0.5 : 1) / 10) * 10;
}
const BUYERS = ['Greyfield stables', 'Hollow Oak', 'Larkspur Lodge', 'an investor from the city', 'a breeder from over the hill'];
export function makeOffer(state, force = false) {
  const R = ensureRaces(state), day = dayOf(state), out = [];
  if (R.offer && R.offer.until < day) { out.push(`The offer for ${R.offer.name} has lapsed: ${R.offer.from} bought elsewhere.`); delete R.offer; }
  if (R.offer) return out;
  const mine = stableTiles(state).flatMap(({ t }) => t.obj.horses).concat(squareHorses(state)).filter(h => !h.foal && h.rec?.lastDay === day - 1 && h.rec.lastPlace <= 2);
  if (!mine.length) return out; const roll = hashString(`offer${state.seed || 1}:${day}`) % 100; if (!force && roll >= 55) return out;
  const h = mine.sort((a, b) => horseWorth(state, b) - horseWorth(state, a))[0]; h.tag = h.tag || `h${day}-${hashString(`tag${state.seed || 1}:${day}`) % 100000}`;
  const from = BUYERS[hashString(`buyer${state.seed || 1}:${day}`) % BUYERS.length], sum = Math.round(horseWorth(state, h) * (1.1 + 0.6 * ((hashString(`sum${state.seed || 1}:${day}`) % 100) / 100)) / 10) * 10;
  R.offer = { tag: h.tag, name: horseName(state, h), from, sum, until: day + 3 }; out.push(`An offer: ${from} will pay ${formatMoney(sum)} for ${R.offer.name}, good for three days. Accept or decline at the entries counter.`);
  return out;
}
export const offerNow = state => { const R = ensureRaces(state); return R.offer && R.offer.until >= dayOf(state) ? R.offer : null; };
export function takeOffer(state) {
  const R = ensureRaces(state), o = offerNow(state); if (!o) return fail('No offer stands');
  for (const { t } of stableTiles(state)) { const k = t.obj.horses.findIndex(h => h.tag === o.tag); if (k >= 0) { t.obj.horses.splice(k, 1); state.beltRev = (state.beltRev || 0) + 1; return sold(state, R, o); } }
  { const m = state.market, k = (m?.parked || []).findIndex(p => p.h.tag === o.tag); if (k >= 0) { m.parked.splice(k, 1); return sold(state, R, o); } if (state.riding?.h?.tag === o.tag) { if (state.hcart?.held) state.hcart.held = false; delete state.riding; return sold(state, R, o); } }   // Build 666: in the square, or under you
  delete R.offer; return fail(`${o.name} is not here to sell`);
}
function sold(state, R, o) { state.money = r2(state.money + o.sum); (R.sold || (R.sold = [])).push({ ...o, day: dayOf(state) }); delete R.offer; state.stats.horsesSold = (state.stats.horsesSold || 0) + 1; return { ok: true, msg: `${o.name} goes to ${o.from} for ${formatMoney(o.sum)}`, float: `+${formatMoney(o.sum)}` }; }
export function declineOffer(state) { const R = ensureRaces(state); if (!R.offer) return fail(''); const o = R.offer; delete R.offer; return { ok: true, msg: `${o.from} is told no. ${o.name} stays.` }; }
export const paysWord = o => { const m = o + 1; return `pays ×${Number.isInteger(m) ? m : m.toFixed(1)}`; };   // Build 531 (Cillian: the fraction): 7/2 is 7 won for 2 staked, the stake back too: ×4.5
// Build 480: the bookie: a bet to win on any horse in a race not yet run, at the board's odds; paid when the race is run
// Build 496: the tote takes bets from owners: a horse of your own first (Cillian: walk in and watch any time; bet and race once you have the horse)
export const ownsHorse = state => { if (squareHorses(state).length) return true; for (const t of state.world?.tiles || []) if (t.obj?.kind === 'stable' && t.obj.horses?.length) return true; return false; };
export function placeBet(state, raceIdx, fieldIdx, stakeIdx) {
  if (!ownsHorse(state)) return fail('The tote takes bets from owners: a horse of your own first');
  const M = meeting(state), r = M[raceIdx], f = fieldIdx === -1 ? r?.yours : r?.field[fieldIdx], stake = RC().stakes[stakeIdx]; if (!r || !f || !stake) return fail(''); if (r.ran) return fail('That race has been run today');
  const R = ensureRaces(state), key = `${dayOf(state)}:${r.id}`, list = (R.bets || (R.bets = {}))[key] || (R.bets[key] = []); if (list.length >= RC().betsPerRace) return fail(`${RC().betsPerRace} bets a race`);
  if (state.money < stake) return fail(`The stake is ${formatMoney(stake)}`); state.money = r2(state.money - stake); list.push({ ref: f.id, name: f.name, stake, odds: f.oddsNum });
  return { ok: true, msg: `${formatMoney(stake)} on ${f.name} at ${f.odds}: ${formatMoney(stake * (f.oddsNum + 1))} back if ${f.name} wins`, float: `-${formatMoney(stake)}` };
}
export const formWord = f => f.length ? f.slice(-5).map(p => p === 1 ? '1' : p === 2 ? '2' : p === 3 ? '3' : '0').join(' ') : '-';   // the last five runs, a place each (0: unplaced); - for none yet
// the horses you could enter: in the square (ridden there, or left waiting), grown, not run today. Build 666: `i` is the horse's tag
export function entrants(state) {
  const day = dayOf(state); return squareHorses(state).map(h => ({ h, i: horseTag(state, h), ok: !h.foal && h.ran !== day, why: h.foal ? 'too young' : h.ran === day ? 'ran today' : '' }));
}
export const entrant = (state, tag) => entrants(state).find(e => e.i === tag) || null;
const horseIn = (state, tag) => { const hs = squareHorses(state); return (typeof tag === 'number' ? hs[tag] : hs.find(h => h.tag === tag)) || null; };   /* a number counts from the first in the square */
// enter: the fee paid, the race built: you and the field at the start
// Build 486: entered at the office: the fee (and the jockey's) paid now, the entry kept for the day. Reach the gate and she
// runs at her race's hour (Build 810: by the clock): with a jockey wherever you are, or under you if you are at the racecourse;
// nobody to ride her and you are refunded
export function entriesToday(state) { const R = ensureRaces(state); return (R.entries || (R.entries = {}))[dayOf(state)] || (R.entries[dayOf(state)] = []); }
export function enterHorse(state, raceId, i, jockeyId = null) {
  const h = horseIn(state, i); if (!h) return fail('Ride a horse to the market: she waits in the square');
  if (!meetingOn(state)) return fail(`No meeting today: the next is ${nextMeetingIn(state) === 1 ? 'tomorrow' : `in ${nextMeetingIn(state)} days`}`);
  if (h.foal) return fail('Too young to race: a foal'); const day = dayOf(state), r = meeting(state).find(c => c.id === raceId); if (!r) return fail(''); if (r.cls && classIdx(r.cls) < horseClass(state, h)) return fail(`${horseName(state, h)} is ${className(state, h)} class now: the ${r.clsName} race is below her`); if (r.ran) return fail('That race has been run today');
  const E = entriesToday(state); if (E.some(e => e.i === i)) return fail('She is entered already: one race a day'); if (h.ran === day) return fail('She has run today: one race a day'); if (E.some(e => e.raceId === raceId)) return fail('You have a horse in that race already');
  const J = jockeyId ? jockeyOf(jockeyId, state) : null; if (jockeyId && !J) return fail(''); const cost = (r.fee || 0) + (J?.fee || 0); if (state.money < cost) return fail(`That is ${formatMoney(cost)} to enter${J ? ', with his fee' : ''}`);
  state.money = r2(state.money - cost); const entry = { raceId, i, jockey: J ? J.id : null, paid: cost, name: horseName(state, h), ref: horseRef(state, h) }; E.push(entry);
  return { ok: true, msg: '', entry };
}
// Build 749 (Cillian: after entering, hire a jockey for the race): a jockey for a horse already entered to ride yourself,
// his fee paid now and kept with the entry (paid back with it if she is withdrawn)
export function hireForEntry(state, raceId, i, jockeyId) {
  const e = entriesToday(state).find(q => q.raceId === raceId && q.i === i); if (!e) return fail('Enter her for the race first');
  if (e.jockey) return fail(`${jockeyOf(e.jockey, state)?.name || 'A jockey'} rides her already`);
  const race = meeting(state).find(c => c.id === raceId); if (!race || race.ran) return fail('That race has been run today');
  const J = jockeyOf(jockeyId, state); if (!J) return fail(''); if (state.money < J.fee) return fail(`${J.name} rides for ${formatMoney(J.fee)}`);
  state.money = r2(state.money - J.fee); e.jockey = J.id; e.paid = r2((e.paid || 0) + J.fee); return { ok: true, msg: '', entry: e, jockey: J };
}
// Build 807 (Cillian: enter any time, but it goes in the order of the races): the next race on the card, and a race's place on it
export const nextRace = state => meeting(state).find(r => !r.ran) || null;
export const raceNo = (state, id) => meeting(state).findIndex(r => r.id === id) + 1;
export const withdraw = (state, entry) => { const E = entriesToday(state), k = E.indexOf(entry); if (k >= 0) E.splice(k, 1); if (entry.paid) state.money = r2(state.money + entry.paid); };
// the night of a meeting: every race not run is run now. Your entries with a jockey up run for you; one you meant to ride
// yourself and never took to post is refunded. The bets are settled, the form kept, the lines for the morning
const cap1 = s => s[0].toUpperCase() + s.slice(1);
export function raceNight(state) {
  const lines = []; if (!meetingOn(state)) return lines; const Rs = ensureRaces(state), day = dayOf(state), E = entriesToday(state);
  if (Rs.notes?.day === day) lines.push(...Rs.notes.lines); delete Rs.notes;   // Build 810: what ran by the clock with nobody watching, for the morning paper
  for (const race of meeting(state)) if (!race.ran) lines.push(...runAway(state, race).lines);
  for (const e of E.slice()) { withdraw(state, e); lines.push(`${cap1(e.ref || `the ${e.name}`)} was withdrawn: ${formatMoney(e.paid)} back`); }
  return lines;
}
// Build 810: one race run with nobody there: a horse of yours with a jockey up runs, one nobody is there to ride is withdrawn
export function runAway(state, race) {
  const lines = [], Rs = ensureRaces(state), E = entriesToday(state), e = E.find(q => q.raceId === race.id), here = e && horseIn(state, e.i), rides = !!(e && here && e.jockey);
  if (e && !rides) { withdraw(state, e); lines.push(`${race.name}: ${e.ref || `the ${e.name}`} was withdrawn (${!here ? 'she was not at the market' : 'you were not at the racecourse to ride her'}): ${formatMoney(e.paid)} back`); }
  const r = rides ? startRace(state, race.id, e.i, e.jockey, true) : startRace(state, race.id, null); if (!r.ok) return { lines, entry: e || null }; const R = r.race; let n = 0; while (!R.done && n++ < 20000) stepRace(R, false, 0.05);
  const res = settleRace(state, R); if (!res.ok) return { lines, entry: e || null }; if (rides) { const k = E.indexOf(e); if (k >= 0) E.splice(k, 1); }
  const won = R.order[0]; lines.push(res.place ? `${race.name}: ${res.jockey} rode ${e.ref || `the ${e.name}`} ${placeWord(res.place)} of ${R.order.length}${res.pay ? `: +${formatMoney(res.pay)}` : ''} (${res.line.replace(/^.*?: /, '')})` : `${race.name} was won by ${won.name}${res.betPay ? `: your bet paid ${formatMoney(res.betPay)}` : (Rs.results[0]?.id === race.id && Rs.results[0].betPay === 0 && race.bets.some(b => !/^own:/.test(b.ref) || rides)) ? ': your bet went down' : ''}${res.betBack ? `. ${formatMoney(res.betBack)} staked on her came back` : ''}`);
  { const w = takeLine(res); if (w) lines[lines.length - 1] += `. ${w}`; }   // Build 829
  return { lines, entry: e || null, res, bets: race.bets.length };
}
export function startRace(state, raceId, i, jockeyId = null, paid = false, lead = null) {   // Build 488: `lead` seconds to the off, for the post clock
  const watch = i == null, h = watch ? null : horseIn(state, i); if (!watch && !h) return fail('Ride a horse to the market: she waits in the square');
  if (h?.foal) return fail('Too young to race: a foal'); const day = dayOf(state); if (h && h.ran === day) return fail('She has run today: one race a day');
  const J = jockeyId ? jockeyOf(jockeyId, state) : null; if (jockeyId && !J) return fail(''); if (!paid && J && state.money < J.fee + (meeting(state).find(c => c.id === raceId)?.fee || 0)) return fail(`${J.name} rides for ${formatMoney(J.fee)}, on top of the entry`);
  const race = meeting(state).find(c => c.id === raceId); if (!meetingOn(state)) return fail('No meeting today');
  if (!race) return fail(''); if (race.ran) return fail('That race has been run today'); if (h && race.cls && classIdx(race.cls) < horseClass(state, h)) return fail(`${horseName(state, h)} is ${className(state, h)} class now: the ${race.clsName} race is below her`); if (!paid && !watch && state.money < race.fee) return fail(`The entry is ${formatMoney(race.fee)}`);
  if (!paid) { if (race.fee && !watch) state.money = r2(state.money - race.fee); if (J) state.money = r2(state.money - J.fee); } ensureRaces(state).ran[`${day}:${raceId}`] = true; if (h) { h.ran = day; h.worked = horseDay(state); }
  const C = RC(), soft = race.going === 'soft', mk = (g, show, you, name, silks, ref) => ({ name, silks, ref, you, top: (C.top + C.topS * g.speed * show) * (soft ? C.soft.speed : 1), st: g.stamina, temper: g.temper, x: 0, stam: 1, v: 0, done: null, pushing: false, pushed: 0, cover: 0, coverT: 0, emptyAt: null, plan: null });
  const horses = race.field.map((r, k) => ({ ...mk(r.genes, r.arc || 1, false, r.name, r.stable.silks, r.id), plan: { early: roll(`plan${day}:${r.id}`, 'early') * 3, kick: 0.55 + roll(`plan${day}:${r.id}`, 'kick') * 0.3, keep: 0.25 + roll(`plan${day}:${r.id}`, 'keep') * 0.3 } }));
  if (h) { const me = mk(h.genes, feedFactor(state, h) * (horsePastBest(state, h) ? RC().oldShow : 1), true, horseName(state, h), '#f0c040', null); me.own = ownRef(i); if (J) { me.auto = true; me.plan = jockeyPlan(J, `jockey${day}:${J.id}:${i}`); } horses.push(me); }
  { const mine = h ? (h.look || 0) % 6 : -1, coats = [0, 1, 2, 3, 4, 5].filter(q => q !== mine), k0 = hashString(`coat${day}:${raceId}`) % coats.length; horses.forEach((q, k) => { q.look = q.you ? mine : coats[(k + k0) % coats.length]; }); }   // Build 807: no two in a field the same colour, and none of them yours
  const talk = gateTalk(`talk${day}:${raceId}:${i}`, jockeysOf(state)[hashString(`who${day}${raceId}`) % 6]?.name);   // Build 484: a word at the gate while the field settles (485: the off after `offIn` seconds, so the stand can fill; 488: for every race)
  return { ok: true, msg: '', race: { id: race.id, cls: race.cls, clsName: race.clsName, yourCls: h ? className(state, h) : null, name: race.name, len: race.len, going: race.going, fee: race.fee, purse: race.purse, t: -(lead ?? (h ? RC().offIn : 6)) - 3, talk, horses, you: h ? horses.length - 1 : -1, hi: h ? i : null, jockey: J ? J.id : null, done: false, order: null, soft } };
}
// a step of the race: you push or settle; each rival rides to its plan; cover behind another horse spares stamina
export function stepRace(R, push, dt) {
  if (R.done) return R; const C = RC(); R.t += dt; if (R.t < 0) return R;   // the count: three, two, one, off
  const drainMul = R.soft ? C.soft.drain : 1;
  for (const h of R.horses) {
    if (h.done != null) continue;
    const wants = h.you && !h.auto ? push : rivalPush(h, R);
    const ahead = R.horses.filter(o => o !== h && o.done == null && o.x > h.x + C.coverBehind[0] && o.x < h.x + C.coverBehind[1]); h.cover = ahead.length > 0 ? 1 : 0;
    const drain = C.drain / (C.drainSt + h.st) * drainMul * (h.cover ? C.cover : 1);
    if (wants && h.stam > 0) { h.pushing = true; h.stam = Math.max(0, h.stam - drain * dt); h.v = h.top; h.pushed += dt; if (h.stam === 0 && h.emptyAt == null) h.emptyAt = h.x; }
    else { h.pushing = false; const hot = C.hot * h.temper; if (h.stam <= 0) h.v = h.top * C.empty; else { h.v = h.top * (C.cruise + (1 - C.cruise) * hot); h.stam = Math.max(0, Math.min(1, h.stam + (C.recover - drain * hot) * dt)); } }
    if (h.cover) h.coverT += dt;
    h.x += h.v * dt; if (h.x >= R.len) { h.x = R.len; h.done = R.t - (h.x - R.len) / Math.max(1, h.v); }
  }
  if (R.horses.every(h => h.done != null) || R.t > 120) { for (const h of R.horses) if (h.done == null) h.done = 999 - h.x / R.len; R.done = true; R.order = R.horses.slice().sort((a, b) => a.done - b.done); }
  return R;
}
const rivalPush = (h, R) => { const p = h.plan, frac = h.x / R.len; return (R.t < p.early) || frac >= p.kick || h.stam > 1 - p.keep * 0.3 && frac > 0.2 && roll(`${h.ref}${Math.floor(R.t)}`, 'burst') < 0.08; };
// the race run: the purse by place, the horse's record and the town's form kept, and a line on how you rode
export function settleRace(state, R) {
  if (!R.done) return fail(''); let promoted = null; const me = R.you >= 0 ? R.horses[R.you] : null, place = me ? R.order.indexOf(me) + 1 : 0, C = RC(), day = dayOf(state), Rs = ensureRaces(state), J = R.jockey ? jockeyOf(R.jockey, state) : null;
  const share = R.purse && me ? [C.share[0], C.share[1], C.share[2]][place - 1] || 0 : 0, pay = r2(R.purse * share * (J ? 1 - C.jockeyCut : 1));
  if (pay) { state.money = r2(state.money + pay); earn(state, 'races', pay); }
  if (J) { const jr = (Rs.jockeys || (Rs.jockeys = {}))[J.id] || (Rs.jockeys[J.id] = { rides: 0, wins: 0 }); jr.rides++; if (place === 1) jr.wins++; if (J.rides != null) { J.rides++; if (place === 1) J.wins++; } }
  { const sk = seasonKey(state), S2 = (Rs.season || (Rs.season = {}))[sk] || (Rs.season[sk] = {}); R.order.forEach((o, k) => { if (o.ref && k < 3) { const stId = o.ref.replace(/\d+$/, ''); S2[stId] = (S2[stId] || 0) + (3 - k); for (const st of Rs.stables) for (const rh of st.horses) if (rh.id === o.ref) { if (rh.sk !== sk) { rh.sk = sk; rh.pts = 0; rh.wins = 0; } rh.pts += 3 - k; if (k === 0) rh.wins = (rh.wins || 0) + 1; } } }); }   // Build 481: the season's points (493: for every race run, and each horse's own)
  const bets = (Rs.bets || {})[`${day}:${R.id}`] || [], won = []; let betPay = 0, betBack = 0; for (const b of bets) { if (/^own:/.test(b.ref) && !R.horses.some(o => o.own === b.ref)) { betBack = r2(betBack + b.stake); continue; }   /* 828: she never ran: the stake comes back */ if (betRefOf(R.order[0]) === b.ref) { const p = r2(b.stake * (b.odds + 1)); betPay = r2(betPay + p); won.push(`${b.name} at ${oddsText(b.odds)}: +${formatMoney(p)}`); } } if (betPay) { state.money = r2(state.money + betPay); earn(state, 'bets', betPay); } if (betBack) state.money = r2(state.money + betBack); if (Rs.bets) delete Rs.bets[`${day}:${R.id}`];   // Build 480: the bookie pays on the winner
  const h = R.hi != null ? horseIn(state, R.hi) : null; if (h) { const rec = h.rec || (h.rec = { runs: 0, wins: 0, places: 0 }); { rec.runs++; if (place === 1) rec.wins++; else if (place <= 3) rec.places++; const skk = seasonKey(state); if (rec.sk !== skk) { rec.sk = skk; rec.pts = 0; rec.sWins = 0; } if (place <= 3) rec.pts = (rec.pts || 0) + (4 - place); if (place === 1) rec.sWins = (rec.sWins || 0) + 1; rec.lastDay = dayOf(state); rec.lastPlace = place; if (place === 1 && R.cls) { const ci = classIdx(R.cls), mine = classIdx(h.cls); if (ci > mine) { h.cls = CLASSES()[ci].id; rec.cw = 0; promoted = CLASSES()[ci].name; } else if (ci === mine) { rec.cw = (rec.cw || 0) + 1; if (rec.cw >= RC().upWins && mine < CLASSES().length - 1) { h.cls = CLASSES()[mine + 1].id; rec.cw = 0; promoted = CLASSES()[mine + 1].name; } } } } }   /* Build 539: up a class */   /* Build 537: her season's points, 3-2-1, as the town's horses keep theirs */
  if (me) { Rs.record.runs++; if (place === 1) Rs.record.wins++; else if (place <= 3) Rs.record.places++; Rs.record.won = r2(Rs.record.won + pay); }
  { for (const st of Rs.stables) for (const rh of st.horses) { const k = R.order.findIndex(o => o.ref === rh.id); if (k >= 0) { rh.form.push(k + 1); if (rh.form.length > 8) rh.form.shift(); } } Rs.results.unshift({ day, id: R.id, place, pay, horse: me ? me.name : null, winner: R.order[0]?.name, betPay, jockey: J?.name || null, order: R.order.slice(0, 6).map(o => ({ name: o.name, you: !!o.you })) });   /* Build 639: the whole order, for the race's tab */ if (Rs.results.length > 12) Rs.results.pop(); }
  const staked = r2(bets.reduce((a, b) => a + b.stake, 0)), fee = me ? r2((R.fee || 0) + (J?.fee || 0)) : 0, prize = r2((R.purse || 0) * share), take = { prize, cut: r2(prize - pay), fee, staked, back: r2(betPay + betBack), net: r2(pay + betPay + betBack - staked - fee) };   // Build 829 (Cillian: the earnings were not clear): the whole of the money, in and out
  const out = { ok: true, msg: '', take, place, pay, betPay, betBack, won, promoted, jockey: J?.name || null, line: me ? (J ? `${J.name} rode her: ${resultLine(R).toLowerCase()}` : resultLine(R)) : won.length ? 'Your bet came in.' : betBack && !bets.some(b => !/^own:/.test(b.ref)) ? 'Your horse did not run: your stake is back.' : bets.length ? 'Your bet went down.' : 'A race watched.', order: R.order.map((o, k) => ({ place: k + 1, name: o.name, you: o.you, silks: o.silks, time: r2(o.done) })) }; if (promoted) out.line += ` ${horseName(state, h)} goes up to ${promoted} class.`; return out;
}
export const netWord = n => `${n > 0 ? '+' : n < 0 ? '-' : ''}${formatMoney(Math.abs(n))}`;
// the result in one line: what you won, and what it came to after the entry, the jockey and the bets
export function takeLine(res) {
  const T = res.take; if (!T || (!res.place && !T.staked)) return '';
  const got = res.place ? `${cap1(placeWord(res.place))} place: ${res.pay ? `you won ${formatMoney(res.pay)}` : 'no prize money'}` : res.betPay ? `Your bet won: ${formatMoney(res.betPay)}` : res.betBack && T.back === T.staked ? 'Your stake came back' : 'Your bet lost';
  return `${got}. ${T.net > 0 ? 'Up' : T.net < 0 ? 'Down' : 'Even'}${T.net ? ` ${formatMoney(Math.abs(T.net))}` : ''} in all`;
}
export function resultLine(R) {
  const me = R.horses[R.you], place = R.order.indexOf(me) + 1, total = me.done || 1;
  if (place === 1) return me.pushed > 0.5 ? 'Timed it well.' : 'Won without being asked: she had it easy.';
  if (me.emptyAt != null && me.emptyAt < R.len * 0.85) return 'Faded: out of puff before the line. Pushed too early.';
  if (me.pushed < 0.5) return 'Never asked her: she had plenty left.';
  if (me.stam > 0.4) return 'Plenty left at the line: push sooner.';
  if (me.coverT > total * 0.7) return 'Sat in cover the whole way: pull out sooner.';
  return 'Beaten by a better horse today.';
}
export const placeWord = p => p === 1 ? '1st' : p === 2 ? '2nd' : p === 3 ? '3rd' : `${p}th`;

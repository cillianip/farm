// Build 734: the stock board (Cillian, 26 Dec: "a summary of the animals": how many, what they eat, whether the feed covers them,
// and where each one lives). A board bought once and set down in the yard; it reads the whole farm, no range. Four tabs: hens,
// cows, horses, fish. Each building (coop, barn, stable, pond) with who lives there and how many nights its feed lasts; each animal
// with what it is, its age and what it is worth (736: every card the fish card's three lines). It only reports: it feeds nothing and adds no rules.
// The nights are counted the way the night eats: the barns first, then the stables, then the coops, each animal in turn from its
// building's own dish or trough and then the nearest feeders, so two buildings sharing a feeder share its grain here too.
import { CONFIG } from './config.js';
import { coopTiles, feedersFor, isRooster, featherName, birdWord, birdAge, layOf, pastBest } from './hens.js';
import { barnTiles, barnFeeders, coatName, cowWord, cowAge, yieldOf, isBull, cowWorth } from './cows.js';
import { stableTiles, stableFeeders, horseName, horseAge, feedFactor } from './horses.js';
import { pondsOf, pondWater, pondFrozen } from './pond.js';
import { fishIn, fishName, fishRating, fishBand, fishWorth, fishMeal, fishCap, pondFeeders, fishFeedIn } from './fishes.js';
import { birdWorth } from './butcher.js';
import { horseWorth } from './races.js';

export const STOCK_NIGHTS = 30;   // counted this far ahead; past it, "30+"
export const STOCK_TABS = [['hens', 'Hens'], ['cows', 'Cows'], ['horses', 'Horses'], ['fish', 'Fish']];
const srcs = (o, feeders) => [...(o.feed?.length ? [o.feed] : []), ...feeders.map(f => f.t.obj.feed || [])];
// every coop, barn and stable: its animals' meals a night against the grain it can reach, night after night
export function feedOutlook(state) {
  const C = CONFIG.cows, H = CONFIG.horses, left = new Map(), have = l => { if (!left.has(l)) left.set(l, l.reduce((a, p) => a + (p.qty || 0), 0)); return left.get(l); };
  const B = [];
  barnTiles(state).forEach(({ x, y, t }, n) => B.push({ tab: 'cows', n, x, y, o: t.obj, who: t.obj.herd, want: t.obj.herd.map(b => b.calf ? 1 : C.eats), src: srcs(t.obj, barnFeeders(state, x, y)) }));
  stableTiles(state).forEach(({ x, y, t }, n) => B.push({ tab: 'horses', n, x, y, o: t.obj, who: t.obj.horses, want: t.obj.horses.map(h => h.foal ? 1 : H.eats), src: srcs(t.obj, stableFeeders(state, x, y)) }));
  coopTiles(state).forEach(({ x, y, t }, n) => B.push({ tab: 'hens', n, x, y, o: t.obj, who: t.obj.hens, want: t.obj.hens.map(() => 1), src: srcs(t.obj, feedersFor(state, x, y)) }));
  for (const b of B) { b.eat = b.want.reduce((a, w) => a + w, 0); b.feed = b.src.reduce((a, l) => a + have(l), 0); b.nights = null; b.short = 0; }
  for (let night = 0; night < STOCK_NIGHTS; night++) for (const b of B) {
    let hungry = 0; for (const w of b.want) { let ate = 0; for (let k = 0; k < w; k++) { const l = b.src.find(q => have(q) > 0); if (!l) break; left.set(l, have(l) - 1); ate++; } if (ate < w) hungry++; }
    if (hungry && b.nights == null) { b.nights = night; if (night === 0) b.short = hungry; } }
  return B;
}
// a pond: the night's meals of the fish still eating against what its feeders hold (an unfed fish grows at half pace)
export function pondOutlook(state, P) {
  const frozen = pondFrozen(state, P), live = fishIn(state, P).filter(f => !f.dead), who = frozen ? [] : live.filter(f => fishBand(f) !== 'fry' && (f.eaten || 0) < fishCap(f)), need = who.reduce((a, f) => a + fishMeal(f), 0), Fs = pondFeeders(state, P), all = Fs.reduce((a, q) => a + fishFeedIn(q) + (q.crumb ? 0.5 : 0), 0);
  return { live, frozen, need, feed: all, feeders: Fs.length, nights: !need ? null : Math.min(STOCK_NIGHTS, Math.floor(all / need + 1e-9)), short: need > all ? Math.ceil((need - all) / Math.max(1, need / Math.max(1, who.length))) : 0 };
}
const nightsWord = n => n == null ? `Fed for ${STOCK_NIGHTS}+ nights` : n >= STOCK_NIGHTS ? `Fed for ${STOCK_NIGHTS}+ nights` : `Fed for ${n} ${n === 1 ? 'night' : 'nights'}`;
const days = d => `${d} ${d === 1 ? 'day' : 'days'}`;
// one animal's line on the board
function animalLine(state, tab, a) {
  if (tab === 'hens') { const w = birdWord(state, a); return { name: `${featherName(a)} ${w.toLowerCase()}`, sub: `${days(birdAge(state, a))} · ${a.chick ? 'growing' : isRooster(a) ? 'guards' : `lays ${Math.round(layOf(a) * (pastBest(state, a) ? CONFIG.hens.oldLay : 1) * 100)}%`}`, worth: birdWorth(state, a) }; }
  if (tab === 'cows') { const w = cowWord(state, a); return { name: `${coatName(a)} ${w.toLowerCase()}`, sub: `${days(cowAge(state, a))}${a.calf || isBull(a) ? '' : ` · milk ${Math.round(yieldOf(a) * 100)}%`}`, worth: cowWorth(state, a) }; }
  if (tab === 'horses') return { name: horseName(state, a), sub: `${days(horseAge(state, a))} · ${!a.fed ? 'not fed yet' : a.hungry ? 'hungry' : `fed ${Math.round(feedFactor(state, a) * 100)}%`}`, worth: horseWorth(state, a) };
  return { name: fishName(a), sub: `${days(Math.floor(a.age || 0))} · ${fishBand(a)}${fishRating(a) === 'plain' ? '' : ` · ${fishRating(a)}`}`, worth: fishWorth(a) };   /* 736: hens, cows and horses follow the fish card: a name, its age and what it does, its worth in green (Cillian) */
}
// the board's tab: the count, the night's meals, the word on the feed; each building with its animals
export function stockTab(state, tab) {
  const WORD = { hens: 'Coop', cows: 'Barn', horses: 'Stable', fish: 'Pond' }, rows = [];
  if (tab === 'fish') pondsOf(state).forEach((P, n) => { const O = pondOutlook(state, P), w = state.world, xs = P.tiles.map(i => i % w.w), ys = P.tiles.map(i => Math.floor(i / w.w)); const W = pondWater(state, P);
    rows.push({ name: `${WORD.fish} ${n + 1}`, x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs) + 1, h: Math.max(...ys) - Math.min(...ys) + 1, key: P.key, who: O.live, cap: Math.floor(P.tiles.length * W.fill), eat: O.need, feed: O.feed, nights: O.nights, short: O.short, nofeeder: !O.feeders && !O.frozen, frozen: O.frozen, animals: O.live.map((f, i) => ({ i, id: f.id, ...animalLine(state, 'fish', f) })) }); });
  else { const cap = { hens: CONFIG.hens.perCoop, cows: CONFIG.cows.perBarn, horses: CONFIG.horses.perStable }[tab];
    for (const b of feedOutlook(state).filter(q => q.tab === tab)) { const big = tab !== 'hens' && (tab === 'horses' || b.o.big);
      rows.push({ name: `${WORD[tab]} ${b.n + 1}`, x: b.x, y: b.y, w: big ? 2 : 1, h: big ? 2 : 1, who: b.who, cap, eat: b.eat, feed: b.feed, nights: b.who.length ? b.nights : null, short: b.short, animals: b.who.map((a, i) => ({ i, ...animalLine(state, tab, a) })) }); } }
  const count = rows.reduce((a, r) => a + r.who.length, 0), eat = rows.reduce((a, r) => a + r.eat, 0), short = rows.reduce((a, r) => a + r.short, 0), fed = rows.filter(r => r.who.length && r.eat), least = fed.length ? Math.min(...fed.map(r => r.nights ?? STOCK_NIGHTS)) : null;
  return { tab, rows, count, eat, short, nights: least, word: !fed.length ? '' : short ? `${short} ${short === 1 ? 'goes' : 'go'} hungry tonight` : nightsWord(least), warn: !!short || least === 0 };
}
export const stockNightsWord = nightsWord;
export const stockOpen = state => coopTiles(state).length + barnTiles(state).length + stableTiles(state).length > 0 || (state.lifetime || 0) >= CONFIG.hens.gate;

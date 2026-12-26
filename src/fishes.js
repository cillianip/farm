// Build 723: fish, in the pond (FISH.md, agreed with Cillian 23 and 26 Dec). A pair is bought in a tub; let into a pond with water, they
// grow over their kind's nights and breed while there is room (2 fry every 6 nights a pair), only in water clear enough for their kind.
// A fish is a few genes, as the crops are: size, growth, hardiness, its colours, a pattern and fins, and now and then a rare trait.
// Its rarity is what breeding found: a pattern or fin neither of its kinds has, its best trait, a real blend of two kinds, an extreme
// size; ×1.25 a point on its worth. Its own worth is its kind's nights at its kind's rate (what it eats comes with the feeder, build 725).
// The fish live in state.fish, each at a tile of its pond; what you see of them swimming is the drawing's, not the save's.
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { makeRng } from './rng.js';
import { pondsOf, pondWater } from './pond.js';
import { objTiles, inReach } from './sim.js';   // Build 724 (run time only)
import { inVanPadOf } from './van.js';
import { earn } from './economy.js';

const F = () => CONFIG.fish;
const fail = msg => ({ ok: false, msg });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const FISH_PATTERNS = ['plain', 'banded', 'spotted', 'striped', 'mottled'], FISH_FINS = ['short', 'long', 'veil'], FISH_TRAITS = ['golden', 'rainbow', 'albino', 'glowing'];
const PAT_W = { plain: 0, banded: 0.5, spotted: 1, striped: 1, mottled: 1.5 }, FIN_W = { short: 0, long: 1, veil: 2 }, TRAIT_W = { golden: 4, rainbow: 5, albino: 3, glowing: 4 };
export const kindOf = k => F().kinds[k];
const jit = (r, v, s) => clamp(v + (r() + r() + r() - 1.5) * s, 0, 1);
const hueMix = (a, b, t) => { const d = ((b - a + 540) % 360) - 180; return (a + d * t + 360) % 360; };
const newId = state => { state.fishNext = state.fishNext || 1; return state.fishNext++; };
// a bought fish: its kind's look, a little different each time; never a rare trait
export function wildFish(state, k, seed = Date.now()) {
  const K = kindOf(k), r = makeRng(seed);
  return { id: newId(state), k, k2: null, mix: 0, age: K.nights, size: jit(r, 0.45, 0.2), growth: jit(r, 0.5, 0.2), hardy: jit(r, K.hardy, 0.15), hue: (K.hue + (r() - 0.5) * 24 + 360) % 360, hue2: (K.hue2 + (r() - 0.5) * 20 + 360) % 360, sat: jit(r, K.sat, 0.08), light: jit(r, K.light, 0.06), pattern: K.pattern, fins: K.fins, traits: {} };
}
// a fry of two grown fish: numbers average with a little jitter, pattern and fins from one parent, a trait both carry passes three in four, one in four from one; a rare mutation
export function crossFish(state, a, b, seed) {
  const r = makeRng(seed), B = F().breed, c = { id: newId(state), age: 0, traits: {} };
  for (const g of ['size', 'growth', 'hardy', 'sat', 'light']) c[g] = jit(r, (a[g] + b[g]) / 2, 0.1);
  c.hue = (hueMix(a.hue, b.hue, r() < 0.5 ? 0.35 : 0.65) + (r() - 0.5) * 16 + 360) % 360; c.hue2 = (hueMix(a.hue2, b.hue2, 0.5) + (r() - 0.5) * 16 + 360) % 360;
  c.pattern = r() < B.mut ? FISH_PATTERNS[Math.floor(r() * FISH_PATTERNS.length)] : (r() < 0.5 ? a.pattern : b.pattern);
  c.fins = r() < B.mut ? FISH_FINS[Math.floor(r() * FISH_FINS.length)] : (r() < 0.5 ? a.fins : b.fins);
  for (const t of FISH_TRAITS) { const n = (a.traits?.[t] ? 1 : 0) + (b.traits?.[t] ? 1 : 0); if (r() < (n === 2 ? 0.75 : n === 1 ? 0.25 : B.traitMut)) c.traits[t] = true; }
  const w = {}, add = (k, v) => { if (k) w[k] = (w[k] || 0) + v; }; add(a.k, (1 - a.mix) / 2); add(a.k2, a.mix / 2); add(b.k, (1 - b.mix) / 2); add(b.k2, b.mix / 2);
  const ks = Object.keys(w).sort((x, y) => w[y] - w[x]), lead = ks[0], second = ks[1] || null, tot = w[lead] + (second ? w[second] : 0), mix = second ? clamp(w[second] / tot + (r() - 0.5) * 0.08, 0, 0.5) : 0;
  Object.assign(c, mix >= 0.06 ? { k: lead, k2: second, mix } : { k: lead, k2: null, mix: 0 });
  return c;
}
// rarity: only what breeding found (a kind's own pattern or fins count nothing; the best trait only; a blend once; an extreme size)
export function fishRarity(f) {
  const kinds = [f.k, f.k2].filter(Boolean).map(kindOf), tr = Object.keys(f.traits || {}).map(t => TRAIT_W[t] || 0);
  return (kinds.some(K => K.pattern === f.pattern) ? 0 : PAT_W[f.pattern] || 0) + (kinds.some(K => K.fins === f.fins) ? 0 : FIN_W[f.fins] || 0) + (tr.length ? Math.max(...tr) : 0) + (Math.abs(f.size - 0.5) > 0.35 ? 1 : 0) + (f.mix > 0.2 ? 1 : 0);
}
export const fishRating = f => { const r = fishRarity(f); return r < 1 ? 'plain' : r < 2.5 ? 'fine' : r < 5 ? 'choice' : 'prized'; };
export const fishNights = f => { const a = kindOf(f.k).nights, b = f.k2 ? kindOf(f.k2).nights : a; return a + (b - a) * (f.mix || 0); };
export const fishRate = f => { const a = kindOf(f.k).rate, b = f.k2 ? kindOf(f.k2).rate : a; return a + (b - a) * (f.mix || 0); };
export const fishBand = f => f.dead ? 'dead' : f.age < fishNights(f) * 0.25 ? 'fry' : f.age < fishNights(f) ? 'small' : 'grown';
// what it is worth: its own value (nights × rate) × its band × its size × its rarity; a dead one a fifth
export function fishWorth(f) {
  const band = { fry: 0, small: 0.5, grown: 1, dead: 0.2 }[fishBand(f)];
  return Math.round(fishNights(f) * fishRate(f) * band * (0.7 + 0.6 * f.size) * Math.pow(F().breed.perPoint, fishRarity(f)) * 100) / 100;
}
const COLOUR = [[15, 'Crimson'], [45, 'Amber'], [70, 'Sunny'], [100, 'Lime'], [150, 'Emerald'], [180, 'Jade'], [200, 'Frost'], [240, 'Azure'], [270, 'Midnight'], [320, 'Violet'], [345, 'Rose'], [361, 'Crimson']];
// a name from its own genes, never its parents' (the noun is the kind it looks most like)
export function fishName(f) {
  const w = []; if (f.size > 0.85) w.push('Giant'); else if (f.size < 0.15) w.push('Dwarf');
  for (const t of ['rainbow', 'golden', 'glowing', 'albino']) if (f.traits?.[t]) { w.push(t[0].toUpperCase() + t.slice(1)); break; }
  if (f.fins === 'veil') w.push('Veiltail'); if (f.pattern !== 'plain' && f.pattern !== kindOf(f.k).pattern) w.push(f.pattern[0].toUpperCase() + f.pattern.slice(1));
  if (!f.traits?.albino && !f.traits?.golden && Math.abs(((f.hue - kindOf(f.k).hue + 540) % 360) - 180) > 30) w.push(COLOUR.find(([to]) => f.hue < to)[1]);
  w.push(kindOf(f.k).name.toLowerCase()); const s = w.join(' '); return s[0].toUpperCase() + s.slice(1);
}
export const fishIn = (state, pond) => { const set = new Set(pond.tiles); return (state.fish || []).filter(f => set.has(f.at)); };
// room: a pond holds its tiles ÷ each fish's room (fry a quarter)
export const fishLoad = fishes => fishes.reduce((a, f) => a + (fishBand(f) === 'fry' ? 0.25 : 1) * kindOf(f.k).room, 0);
// Build 723: the night: grow if the water is clear enough for the kind, breed while there is room, the weakest die in foul water; a dead fish floats a day
export function fishNight(state) {
  const FC = F(), B = FC.breed, lines = [], day = Math.floor((state.minutes || 0) / 1440);
  state.fish = (state.fish || []).filter(f => !(f.dead && f.deadDay != null && day - f.deadDay >= 1));
  for (const P of pondsOf(state)) {
    const W = pondWater(state, P), fishes = fishIn(state, P).filter(f => !f.dead); if (!fishes.length) continue;
    if (W.fill < 0.2) { for (const f of fishes) { f.dead = true; f.deadDay = day; } lines.push(`The pond ran dry: ${fishes.length} ${fishes.length === 1 ? 'fish' : 'fish'} died.`); continue; }
    const c = W.clarity ?? 100, room = P.tiles.length * W.fill;
    for (const f of fishes) if (c >= kindOf(f.k).clarity && fishLoad(fishes) <= room) f.age += 0.5 + f.growth;   /* a fast-growing fish gets there sooner */
    if (c < FC.foul) { const weak = fishes.slice().sort((a, b) => a.hardy - b.hardy)[0]; weak.dead = true; weak.deadDay = day; lines.push(`A ${fishName(weak).toLowerCase()} died in the foul water.`); }
    if (day % B.every === 0) { const grown = fishes.filter(f => !f.dead && fishBand(f) === 'grown'), r = makeRng((state.seed || 1) ^ (day * 7919) ^ P.key), sh = grown.slice().sort(() => r() - 0.5); let born = 0;
      for (let i = 0; i + 1 < sh.length; i += 2) for (let k = 0; k < B.clutch; k++) { const all = fishIn(state, P).filter(f => !f.dead); if (fishLoad(all) + 0.25 * kindOf(sh[i].k).room > room) break; const fry = crossFish(state, sh[i], sh[i + 1], (day * 131 + i * 17 + k) ^ (state.seed || 1)); fry.at = P.tiles[Math.floor(r() * P.tiles.length)]; state.fish.push(fry); born++; }
      if (born) lines.push(`${born} fry hatched in the pond.`); }
  }
  return lines;
}
// Build 723: a tub of fish let into a pond: only into water, only with room
export function releaseTub(state, x, y) {
  const o = state.carriedThing; if (o?.kind !== 'tub') return fail(''); if (!o.fish?.length) return fail('The tub is empty');
  const P = pondsOf(state).find(p => p.tiles.includes(y * state.world.w + x)); if (!P) return fail('Fish go into a pond\'s water');
  const W = pondWater(state, P); if (W.fill < 0.5) return fail(W.litres < 1 ? 'The pond is dry: fill it first' : 'Too little water yet: let it fill');
  const room = P.tiles.length * W.fill, have = fishLoad(fishIn(state, P)); if (have + fishLoad(o.fish) > room) return fail(`No room: ${Math.round(have)} fish in room for ${Math.floor(room)}`);
  const n = o.fish.length; state.fish = state.fish || []; for (const f of o.fish) { f.at = y * state.world.w + x; state.fish.push(f); } o.fish = [];
  return { ok: true, msg: `${n} ${n === 1 ? 'fish' : 'fish'} let into the pond`, float: 'Splash' };
}
// a bought pair arrives in a tub, set on open grass near the porch crate (or in your arms if there is none)
export function tubOfPair(state, k, seed) { return { kind: 'tub', fish: [wildFish(state, k, seed), wildFish(state, k, seed + 1)] }; }

// ---------- Build 724: netting and selling ----------
// the tub a fish is netted into: the one in your arms, else the nearest tub with room standing within reach (as the copper fills the nearest cask)
export function tubFor(state, x, y) {
  const H = F().tubHolds; if (state.carrying === 'thing' && state.carriedThing?.kind === 'tub') return { o: state.carriedThing, held: true, room: H - (state.carriedThing.fish || []).length };
  const near = objTiles(state, 'tub').filter(q => inReach(state, q.x, q.y) && (q.t.obj.fish || []).length < H).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  return near ? { o: near.t.obj, x: near.x, y: near.y, held: false, room: H - (near.t.obj.fish || []).length } : null;
}
export function netFish(state, x, y, id) {
  const w = state.world, P = pondsOf(state).find(p => p.tiles.includes(y * w.w + x)); if (!P) return fail('');
  const i = (state.fish || []).findIndex(q => q.id === id && P.tiles.includes(q.at)); if (i < 0) return fail('That fish is not in this pond');
  const f = state.fish[i]; if (fishBand(f) === 'fry') return fail('Too small to net: let it grow');
  const T = tubFor(state, x, y); if (!T) return fail('No tub with room: set one down beside the pond, or hold one'); if (T.room <= 0) return fail('The tub is full');
  state.fish.splice(i, 1); delete f.at; (T.o.fish = T.o.fish || []).push(f);
  return { ok: true, msg: '', float: f.dead ? 'Netted the dead one' : 'Netted', tub: { x: T.x, y: T.y, held: T.held }, fish: f };
}
// at night the grocer's van takes the fish from tubs standing on its gravel, at what each is worth; the tubs stay, empty
export function tubSaleNight(state) {
  let count = 0, total = 0;
  for (const { x, y, t } of objTiles(state, 'tub')) { const o = t.obj; if (!o.fish?.length || !inVanPadOf(state, x, y)) continue; for (const f of o.fish) { total += fishWorth(f); count++; } o.fish = []; }
  total = Math.round(total * 100) / 100; if (total > 0) { state.money = Math.round((state.money + total) * 100) / 100; earn(state, 'fish', total); state.stats.sold = (state.stats.sold || 0) + count; }
  return { count, total };
}

// Build 450: ice cream (ICECREAM.md). The ice cream machine stands on the kitchen floor, on the power line. Fill it with milk,
// sugar and fruit: a tub takes a bottle of milk, a sugar and `fruitG` grams of fruit (by weight, so a melon goes a long way
// and it takes a handful of cherries). Churn it and stop it in the green: too soon it is icy, too late grainy. Out come tubs
// named for the fruit, frozen; out of a freezer they melt within the day. They sell at the ice cream truck at the market.
import { CONFIG } from './config.js';
import { tileAt } from './world.js';
import { addItem, removeFromSlot } from './items.js';
import { inReach, machinePowered } from './sim.js';
import { salePrice } from './economy.js';
import { isSpoiled } from './cold.js';
import { weightKg } from './measures.js';

const Q = () => CONFIG.kitchen.icecream, fail = msg => ({ ok: false, msg }), r2 = v => Math.round(v * 100) / 100, sum = l => (l || []).reduce((a, it) => a + it.qty, 0);
const machineAt = (state, x, y) => { const o = tileAt(state.world, x, y)?.obj; return o?.kind === 'icemachine' ? o : null; };
export const iceOpen = state => (state.lifetime || 0) >= Q().gate;
export const iceMilk = o => sum(o?.milk);
export const iceFruitG = o => Math.round((o?.fruit || []).reduce((a, f) => a + f.g * f.qty, 0));
// how many tubs what is in it makes: the scarcest of the three
export const iceBatch = o => Math.min(Q().holds, iceMilk(o), o?.sugar || 0, Math.floor(iceFruitG(o) / Q().fruitG));
export const icePhase = o => o?.phase === 'churn' ? 'churn' : 'fill';
export const iceTexture = (state, o) => o?.phase === 'churn' ? Math.min(Q().over, (state.minutes - o.from) / Q().churnMins) : 0;
const gramsOf = (state, species) => Math.max(1, Math.round(weightKg(state.species[species]) * 1000));
// fill: milk (never gone off), sugar, fruit (any crop; a sweet one makes the better ice cream)
export function icePut(state, x, y, slotIndex) {
  const o = machineAt(state, x, y), it = state.inventory.slots[slotIndex], H = Q().holds; if (!o) return fail(''); if (!inReach(state, x, y)) return fail('Too far');
  if (icePhase(o) !== 'fill') return fail('Not while it churns');
  if (it?.kind === 'milk') { if (isSpoiled(it, state.minutes)) return fail('It has gone off: that is for the compost'); const room = H - iceMilk(o); if (room <= 0) return fail(`It holds ${H} bottles`);
    const k = Math.min(room, it.qty); o.milk = o.milk || []; const h = o.milk.find(m => m.species === it.species && (m.q || 0) === (it.q || 0)); if (h) h.qty += k; else o.milk.push({ species: it.species, q: it.q || 0, qty: k }); removeFromSlot(state.inventory, slotIndex, k); return { ok: true, msg: '', float: `+${k} milk` }; }
  if (it?.kind === 'sugar') { const room = H - (o.sugar || 0); if (room <= 0) return fail(`Sugar for ${H} tubs is plenty`); const k = Math.min(room, it.qty); o.sugar = (o.sugar || 0) + k; removeFromSlot(state.inventory, slotIndex, k); return { ok: true, msg: '', float: `+${k} sugar` }; }
  if (it?.kind === 'crop') { const g = gramsOf(state, it.species), want = H * Q().fruitG - iceFruitG(o); if (want <= 0) return fail(`Fruit for ${H} tubs is plenty`);
    const k = Math.min(it.qty, Math.max(1, Math.ceil(want / g))); o.fruit = o.fruit || []; const h = o.fruit.find(f => f.species === it.species && (f.q || 0) === (it.q || 0)); if (h) h.qty += k; else o.fruit.push({ species: it.species, q: it.q || 0, g, qty: k }); removeFromSlot(state.inventory, slotIndex, k);
    return { ok: true, msg: '', float: `+${k} ${state.species[it.species]?.name || 'fruit'}` }; }
  return fail('Milk, sugar or fruit');
}
export function iceStart(state, x, y) {
  const o = machineAt(state, x, y); if (!o || icePhase(o) !== 'fill') return fail(''); const n = iceBatch(o);
  if (!n) return fail(`A tub takes a bottle of milk, a sugar and ${Q().fruitG} g of fruit`); if (!machinePowered(state, x, y)) return fail('No power: it churns on the power line');
  o.phase = 'churn'; o.from = state.minutes; return { ok: true, msg: `Churning ${n} ${n === 1 ? 'tub' : 'tubs'}: stop it in the green` };
}
// how good, from where you stopped it: the middle of the green the best; too soon icy, too late grainy
export function iceGrade(tex) {
  const [a, b] = Q().green, mid = (a + b) / 2, d = Math.abs(tex - mid);
  if (tex < 0.2) return 0; if (tex >= 1) return 1; if (d <= 0.02) return 5; if (tex >= a && tex <= b) return 4; if (d <= (b - a) / 2 + 0.1) return 3; if (d <= (b - a) / 2 + 0.25) return 2; return 1;
}
export const textureWord = tex => tex < Q().green[0] ? 'icy' : tex > Q().green[1] ? 'grainy' : 'smooth';
// a fruit's sweetness makes the ice cream: a sweet one more, a sour or savoury one less
export const flavourOf = (state, species) => 0.5 + (state.species[species]?.genome.sugar ?? 0.4);
const take = (list, n) => { const out = []; while (n > 0 && list.length) { const e = list[0], k = Math.min(n, e.qty); out.push({ ...e, qty: k }); e.qty -= k; n -= k; if (!e.qty) list.shift(); } return out; };
const takeFruit = (list, grams) => { const out = []; while (grams > 0.5 && list.length) { const e = list[0], k = Math.min(e.qty, Math.ceil(grams / e.g)); out.push({ ...e, qty: k }); e.qty -= k; grams -= k * e.g; if (!e.qty) list.shift(); } return out; };
export function iceStop(state, x, y, auto = false) {
  const o = machineAt(state, x, y); if (!o || o.phase !== 'churn') return fail(''); const tex = iceTexture(state, o), grade = auto ? 1 : iceGrade(tex), n = iceBatch(o);
  const milk = take(o.milk, n), fruit = takeFruit(o.fruit, n * Q().fruitG); o.sugar -= n; delete o.from; o.phase = 'fill';
  const lead = [...fruit].sort((a, b) => b.qty * b.g - a.qty * a.g)[0], fruitG = fruit.reduce((a, f) => a + f.qty * f.g, 0) || 1;
  const mW = milk.reduce((a, m) => a + salePrice(state, { kind: 'milk', species: m.species, q: m.q, made: state.minutes }) * m.qty, 0) / n;
  const fW = fruit.reduce((a, f) => a + salePrice(state, { species: f.species, q: f.q || 0 }) * f.qty, 0) / n, flav = fruit.reduce((a, f) => a + flavourOf(state, f.species) * f.qty * f.g, 0) / fruitG;
  const each = r2((mW + CONFIG.kitchen.sugar.worth + fW) * Q().mult * Q().grade[grade] * flav), g = state.species[lead?.species]?.genome || {};
  o.out = o.out || []; o.out.push({ name: `${state.species[lead?.species]?.name || 'Fruit'} ice cream`, grade, each, species: lead?.species, q: 0, colours: [[g.hue1 ?? 340, g.sat1 ?? 0.6, Math.max(0.6, g.light1 ?? 0.6)]], qty: n });
  return { ok: true, msg: auto ? 'Churned too long: grainy' : grade >= 4 ? `Smooth: ${n} ${n === 1 ? 'tub' : 'tubs'}` : `${textureWord(tex)[0].toUpperCase() + textureWord(tex).slice(1)}: ${n} ${n === 1 ? 'tub' : 'tubs'}` };
}
// left churning it runs on and goes grainy
export function iceTick(state) { for (const [i, t] of state.world.tiles.entries()) { const o = t.obj; if (o?.kind === 'icemachine' && o.phase === 'churn' && state.minutes - o.from >= Q().churnMins * Q().over) iceStop(state, i % state.world.w, Math.floor(i / state.world.w), true); } }
export const iceOut = o => sum(o?.out);
// the tubs out of it: frozen as they come, melting from now once out of the cold
export function iceTake(state, x, y) {
  const o = machineAt(state, x, y); if (!o || !iceOut(o)) return fail(''); if (!inReach(state, x, y)) return fail('Too far');
  let got = 0; for (const t of [...o.out]) { const left = addItem(state.inventory, { kind: 'dish', dish: 'icecream', ...t, made: state.minutes, fz: state.minutes + CONFIG.kitchen.freezer.thaw }); got += t.qty - left; if (left) { t.qty = left; break; } o.out.splice(o.out.indexOf(t), 1); }
  return got ? { ok: true, msg: '', float: `${got} ${got === 1 ? 'tub' : 'tubs'}` } : fail('Pockets full');
}
export const isIceCream = it => it?.kind === 'dish' && it.dish === 'icecream';

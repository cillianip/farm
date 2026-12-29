// Build 782: machine faults (Cillian: one a day for any machine once you have ten; technical things only; click it and you
// are at the repair). `state.fault` = { x, y, kind, day } is the one part that is broken, or nothing. Once the farm has
// `faults.from` parts, one part that is RUNNING goes wrong each day, at an hour of its own, and works again only when somebody has mended
// it (render/faultart.js); no other breaks before that. A part lying unused never breaks. While water is what stopped,
// thirsty plants wait and take no harm, so the farm never dies of it. Nothing breaks while you sleep or are at the market.
// What a broken part stops is asked with broken() where that part does its work: pipeNet, pressure, lineNet, beltStep, the ticks.
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';
import { tileAt } from './world.js';
import { pipeNet, pressure, lineNet, beltNet, machineTiles, pumpTiles, pumpTier, generatorTiles, generatorLive, isSprinkler, isPump, isStation, stackOf, stackedOf, pondsOf, dayOf, hourOf, heldCount, beltTier } from './sim.js';
import { pondInlets, pondDrains } from './pond.js';

export const FAULTS = {
  pipe: { name: 'Pipe', says: 'leaking at a joint', stops: 'No water gets past it.', water: true },
  sprinkler: { name: 'Sprinkler', says: 'blocked with grit', stops: 'It waters nothing.', water: true },
  engine: { name: 'Engine', says: 'has stalled', stops: 'It pushes no water on.', water: true },
  inlet: { name: 'Pond inlet', says: 'crusted up', stops: 'It pours nothing into the pond.' },
  drain: { name: 'Pond drain', says: 'covered in leaves', stops: 'Nothing leaves the pond through it.' },
  line: { name: 'Power line', says: 'has a blown fuse', stops: 'No power gets past it.' },
  generator: { name: 'Generator', says: 'has stalled', stops: 'It makes no power.' },
  belt: { name: 'Belt', says: 'has slipped to one side', stops: 'Nothing moves on from it.' },
  picker: { name: 'Picker', says: 'has dropped a gear', stops: 'It picks nothing.' },
  planter: { name: 'Planter', says: 'is clogged with soil', stops: 'It sows nothing.' },
};
const N4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function broken(state, x, y, kind) { const F = state.fault; return !!F && F.kind === kind && F.x === x && F.y === y; }
export const faultAt = (state, x, y) => { const F = state.fault; return F && F.x === x && F.y === y ? F : null; };
export const faultDry = state => !!(state.fault && FAULTS[state.fault.kind]?.water);   // thirsty plants wait

// how many parts there are, stacked ones and buried ones too: every pipe, line and belt tile, and every machine that can break
export function faultParts(state) {
  let n = 0; const M = o => !!o && ['planter', 'picker', 'generator', 'pump', 'drain', 'sprinkler'].includes(o.kind);
  for (const t of state.world.tiles) { if (t.pipe) n++; if (t.line) n++; if (t.belt) n++; if (M(t.obj)) n++; for (const o of stackOf(t)) if (M(o)) n++; }
  return n;
}
// from the tiles that take water or power, back the way it came: every tile that carries some to them
function carriers(state, dist, takers, ok) {
  const w = state.world.w, seen = new Set(takers), q = [...takers];
  while (q.length) { const i = q.pop(), x = i % w, y = (i - x) / w, d = dist.get(i); for (const [dx, dy] of N4) { if (!tileAt(state.world, x + dx, y + dy)) continue; const k = (y + dy) * w + x + dx; if (!seen.has(k) && dist.get(k) === d - 1 && ok(k)) { seen.add(k); q.push(k); } } }
  return seen;
}
// what is running now and could break, by kind
export function faultable(state) {
  const W = state.world, w = W.w, xy = i => ({ x: i % w, y: Math.floor(i / w) }), id = (x, y) => y * w + x, out = {}, add = (k, x, y) => (out[k] = out[k] || []).push({ x, y });
  const P = pressure(state), ins = new Set();
  for (const pond of pondsOf(state)) { for (const q of pondInlets(state, pond)) if (q.fed) { ins.add(id(q.x, q.y)); add('inlet', q.x, q.y); } for (const d of pondDrains(state, pond)) if (tileAt(W, d.x, d.y).obj.over) add('drain', d.x, d.y); }
  for (const i of carriers(state, pipeNet(state).dist, [...P.on, ...P.filters, ...P.tanks, ...ins], k => P.wet.has(k))) if (W.tiles[i].pipe && !W.tiles[i].obj && !ins.has(i)) add('pipe', ...Object.values(xy(i)));
  for (const i of P.on) add('sprinkler', ...Object.values(xy(i)));
  for (const { x, y, t } of pumpTiles(state)) if (!t.obj.wt && pumpTier(t.obj).fuelPerDay && P.pumpsOn.has(id(x, y))) add('engine', x, y);
  const L = lineNet(state);
  for (const { x, y, t } of generatorTiles(state)) if (!isStation(t.obj) && generatorLive(state, x, y) && (L.genLoad.get(id(x, y)) || 0) > 0) add('generator', x, y);
  for (const i of carriers(state, L.dist, [...L.on], () => true)) if (W.tiles[i].line && !W.tiles[i].obj) add('line', ...Object.values(xy(i)));
  for (const i of beltNet(state).dist.keys()) if (W.tiles[i].belt && !W.tiles[i].obj && heldCount(W.tiles[i].load)) add('belt', ...Object.values(xy(i)));
  for (const { x, y, t } of machineTiles(state, 'picker')) if (!t.obj.off && L.on.has(id(x, y))) add('picker', x, y);
  for (const { x, y, t } of machineTiles(state, 'planter')) if (!t.obj.off && L.on.has(id(x, y)) && heldCount(t.obj.seeds)) add('planter', x, y);
  return out;
}
const still = (state, F) => { const t = tileAt(state.world, F.x, F.y); return !!t && (F.kind === 'pipe' ? !!t.pipe : F.kind === 'inlet' ? !!t.pipe && !t.obj : F.kind === 'line' ? !!t.line : F.kind === 'belt' ? !!t.belt : F.kind === 'sprinkler' ? isSprinkler(t) : F.kind === 'engine' ? isPump(t) : F.kind === 'picker' || F.kind === 'planter' ? !!stackedOf(t, F.kind) : t.obj?.kind === F.kind); };
const bump = state => { for (const k of ['pipeRev', 'lineRev', 'beltRev']) state[k] = (state[k] || 0) + 1; };
export function breakPart(state, x, y, kind) { state.fault = { x, y, kind, day: dayOf(state) }; state.faultDay = dayOf(state); state.faultLast = kind; bump(state); return state.fault; }
export const faultHour = (state, day) => { const [a, b] = CONFIG.faults.hours; return a + makeRng(hashString(`${state.seed || 1}:faulth:${day}`))() * (b - a); };
const NEXT = new WeakMap();   // when to look again, if nothing was running
export function faultTick(state) {
  const F = state.fault, day = dayOf(state);
  if (F) { if (!still(state, F)) { delete state.fault; bump(state); } return; }   // picked up: gone with it
  if (state.faultDay == null) state.faultDay = day;   // the first one is tomorrow's at the soonest
  if (state.faultDay >= day || state.market?.at) return; const h = hourOf(state); if (h < faultHour(state, day) || h >= CONFIG.faults.last || state.minutes < (NEXT.get(state) || 0)) return;
  NEXT.set(state, state.minutes + 30); if (faultParts(state) < CONFIG.faults.from) return;
  const all = faultable(state), r = makeRng(hashString(`${state.seed || 1}:fault:${day}`)); let kinds = Object.keys(all); if (!kinds.length) return;
  if (kinds.length > 1) kinds = kinds.filter(k => k !== state.faultLast);   // each kind as likely as another, never the same twice running
  const kind = r.pick(kinds), q = r.pick(all[kind]); breakPart(state, q.x, q.y, kind);
}
export function mendFault(state, x, y) {
  const F = faultAt(state, x, y); if (!F) return { ok: false, msg: 'Somebody has mended it' };
  delete state.fault; bump(state); return { ok: true, msg: '', float: 'Fixed', kind: F.kind };
}
// how the repair should look: what is broken, what it lies on, and which make of it
export function faultLook(state) {
  const F = state.fault; if (!F) return null; const t = tileAt(state.world, F.x, F.y), o = F.kind === 'picker' || F.kind === 'planter' ? stackedOf(t, F.kind) : t.obj;
  return { ...F, ground: t.tilled ? 'bed' : t.kfloor ? 'floor' : 'grass', tier: F.kind === 'belt' ? beltTier(t) : Math.min(2, o?.level || 0) };
}

// Build 802 (Cillian: the picker is indecisive): a friend's screen got the machines' arms only with the farm, every two seconds,
// and a Picker III is out and back in one and a half: the arm froze, jumped and changed its mind, and beds it had picked stayed
// full. The host now sends each arm's trip as it starts and as it cuts or sows, with the bed it did
import { machineTiles, beltStep, addHeld } from './sim.js'; import { CONFIG } from './config.js';
const did = j => !!(j?.taken || j?.sown), same = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y && a.start === b.start;
// what changed since `seen` (a Map the host keeps): [tile, kind, trip or null, the bed done or 0]
export function boomNews(state, seen) {
  const w = state.world, out = [], bed = j => { const t = w.tiles[j.y * w.w + j.x]; return t && !(t.crop?.span > 1) ? [j.y * w.w + j.x, t.crop || null, t.fert || null] : 0; };
  for (const kind of ['picker', 'planter']) for (const { x, y, t } of machineTiles(state, kind)) {
    const k = y * w.w + x, key = kind + k, j = t.obj.job || null, was = seen.get(key), d = did(j); if (was && (same(was.j, j) || (!was.j && !j)) && was.d === d) continue;
    seen.set(key, { j: j && { x: j.x, y: j.y, start: j.start }, d }); if (!was && !j) continue;
    out.push([k, kind, j, was?.j && !was.d && (d || !same(was.j, j)) ? bed(was.j) : d && !same(was?.j, j) ? bed(j) : 0]);
  }
  return out;
}
const armOn = (t, kind) => t?.obj?.kind === kind ? t.obj : (t?.stack || []).find(o => o.kind === kind);
// on the friend's side: `keep` holds what came, until a copy of the farm made after it arrives
export function boomLay(state, keep) {
  const T = state.world?.tiles; if (!T) return;
  for (const [key, b] of keep) { if (state.minutes >= b.m) { keep.delete(key); continue; } boomPut(T, b, state.minutes); }
}
export function boomPut(T, b, at = 0) {
  if (b.kind) { const o = armOn(T[b.k], b.kind); if (o) { o.job = b.job && { ...b.job }; o.due = (b.hist || []).filter(j => j.done > at).map(j => ({ ...j })); } } else { const t = T[b.k]; if (t && !t.part) { t.crop = b.crop; t.fert = b.fert; } }
}
export function boomHear(state, keep, m) {
  const T = state.world?.tiles; if (!T || !(m.m > state.minutes - 1e-6)) return;
  for (const [k, kind, job, bed] of m.l || []) { const o = armOn(T[k], kind), old = keep.get(kind + k)?.job || o?.job, hist = (keep.get(kind + k)?.hist || []).slice(-3); if (old?.taken && !same(old, job)) hist.push(old); const b = { k, kind, job, m: m.m, hist }; keep.set(kind + k, b); boomPut(T, b, o?.paidTo ?? state.minutes); if (o?.paidTo != null && o.job?.taken && o.job.done <= o.paidTo) o.job.paid = true; if (bed) { const B = { k: bed[0], crop: bed[1], fert: bed[2], m: m.m }; keep.set('bed' + B.k, B); boomPut(T, B); } }
}

// Build 803 (Cillian: the crops on a belt are really crappy): a friend's belts only ever changed with the farm's copy, so a crop
// sat still and then jumped several tiles. Their own game now steps the belts between copies, by the same rules; each new copy
// is a little old, so it is run on to where the belts had got to and nothing on the screen moves back. What an arm brings home
// goes in its basket at its minute. Only the picture on their screen: the host's farm is still the one that counts
export function beltsOn(state, now) {
  const step = CONFIG.power.belt.tick, at0 = state.beltAt ?? state.minutes; let dm = now - at0; if (!(dm > 0)) return; if (dm > 12) { state.beltAt = now; return; }
  state.beltAt = now; let clock = (state.beltClock || 0) + dm;
  const arms = clock >= step ? machineTiles(state, 'picker').map(p => p.t.obj) : [];
  for (let m = at0 + step - (state.beltClock || 0); clock >= step; clock -= step, m += step) {
    for (const o of arms) { o.held = o.held || []; for (const j of o.due || []) if (!j.paid && j.done <= m) { j.paid = true; addHeld(o.held, j.taken); } if (o.job?.taken && !o.job.paid && o.job.done <= m) { o.job.paid = true; addHeld(o.held, o.job.taken); } o.paidTo = m; }
    state.beltTick = (state.beltTick || 0) + 1; beltStep(state);
  }
  state.beltClock = clock;
}

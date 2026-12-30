// Build 802 (Cillian: the picker is indecisive): a friend's screen got the machines' arms only with the farm, every two seconds,
// and a Picker III is out and back in one and a half: the arm froze, jumped and changed its mind, and beds it had picked stayed
// full. The host now sends each arm's trip as it starts and as it cuts or sows, with the bed it did
import { machineTiles } from './sim.js';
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
  for (const [key, b] of keep) { if (state.minutes >= b.m) { keep.delete(key); continue; } boomPut(T, b); }
}
export function boomPut(T, b) {
  if (b.kind) { const o = armOn(T[b.k], b.kind); if (o) o.job = b.job; } else { const t = T[b.k]; if (t && !t.part) { t.crop = b.crop; t.fert = b.fert; } }
}
export function boomHear(state, keep, m) {
  const T = state.world?.tiles; if (!T || !(m.m > state.minutes - 1e-6)) return;
  for (const [k, kind, job, bed] of m.l || []) { const b = { k, kind, job, m: m.m }; keep.set(kind + k, b); boomPut(T, b); if (bed) { const B = { k: bed[0], crop: bed[1], fert: bed[2], m: m.m }; keep.set('bed' + B.k, B); boomPut(T, B); } }
}

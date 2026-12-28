// Build 746: co-op sends what changed, not the whole farm (Cillian: two players on a hotspot already lagged). The host
// cuts the farm's save into parts (each top-level field, each field of the world, and each tile of the world) as text,
// remembers what each guest last got, and sends only the parts that differ: a crop growing is one tile, not the farm.
// Every delta names the copy it builds on; a guest whose copy is not that one asks for the whole farm again, and the
// whole farm still goes now and then, so a dropped message can never leave a guest's farm wrong for long.

// the farm, a parsed save object, cut into its parts as JSON text
export function farmParts(obj) {
  const top = {}, world = {}, tiles = [], w = obj.world || {};
  for (const k of Object.keys(obj)) if (k !== 'world') top[k] = JSON.stringify(obj[k]);
  for (const k of Object.keys(w)) if (k !== 'tiles') world[k] = JSON.stringify(w[k]);
  const T = w.tiles || []; for (let i = 0; i < T.length; i++) tiles[i] = JSON.stringify(T[i]);
  return { top, world, tiles };
}
// what changed from `prev` to `cur` (both parts), as the JSON text of a delta; null when nothing did
export function deltaJson(prev, cur) {
  const top = [], world = [], tiles = [], tdel = [], wdel = [];
  for (const k of Object.keys(cur.top)) if (prev.top[k] !== cur.top[k] && cur.top[k] !== undefined) top.push(`${JSON.stringify(k)}:${cur.top[k]}`);
  for (const k of Object.keys(prev.top)) if (!(k in cur.top) || cur.top[k] === undefined) tdel.push(JSON.stringify(k));
  for (const k of Object.keys(cur.world)) if (prev.world[k] !== cur.world[k] && cur.world[k] !== undefined) world.push(`${JSON.stringify(k)}:${cur.world[k]}`);
  for (const k of Object.keys(prev.world)) if (!(k in cur.world) || cur.world[k] === undefined) wdel.push(JSON.stringify(k));
  for (let i = 0; i < cur.tiles.length; i++) if (prev.tiles[i] !== cur.tiles[i]) tiles.push(`${i},${cur.tiles[i] === undefined ? 'null' : cur.tiles[i]}`);
  const shrink = prev.tiles.length !== cur.tiles.length;
  if (!top.length && !world.length && !tiles.length && !tdel.length && !wdel.length && !shrink) return null;
  return `{"top":{${top.join(',')}},"tdel":[${tdel.join(',')}],"world":{${world.join(',')}},"wdel":[${wdel.join(',')}],"tiles":[${tiles.join(',')}],"tlen":${cur.tiles.length}}`;
}
// Build 764: a quick send, right after somebody does something: a tile where only a drift changed (a crop a hair taller, a bed a
// hair drier) keeps the text the guest has, and goes with the next two-second send. Every growing crop went with every action before
const whole = t => t.replace(/(\d)\.\d+(e-?\d+)?/g, '$1');
export function holdDrift(prev, cur) {
  if (prev.tiles.length !== cur.tiles.length) return cur;
  return { ...cur, tiles: cur.tiles.map((t, i) => { const p = prev.tiles[i]; return t === p || t === undefined || p === undefined || whole(t) !== whole(p) ? t : p; }) };
}
// a delta (parsed) laid onto the farm object it was made against
export function applyDelta(obj, d) {
  for (const k of Object.keys(d.top || {})) obj[k] = d.top[k];
  for (const k of d.tdel || []) delete obj[k];
  const w = obj.world || (obj.world = {});
  for (const k of Object.keys(d.world || {})) w[k] = d.world[k];
  for (const k of d.wdel || []) delete w[k];
  const T = w.tiles || (w.tiles = []), L = d.tiles || [];
  for (let j = 0; j + 1 < L.length; j += 2) T[L[j]] = L[j + 1];
  if (d.tlen != null) T.length = d.tlen;
  return obj;
}

// Build 766: a farmer as sent: what is nothing (null, false, {}) is left out, and put back on the other side
const NOTHING = { sit: null, emo: null, moving: false, road: null, run: false, act: null, held: null, carrying: null, cc: null, ride: null, ct: null, ch: null, fx: {}, fork: false, bar: false };
export const slimPose = p => { const o = {}; for (const [k, v] of Object.entries(p)) if (!(k in NOTHING) || (v && (typeof v !== 'object' || Object.keys(v).length))) o[k] = v; return o; };
export const fullPose = p => ({ ...NOTHING, fx: {}, ...p });

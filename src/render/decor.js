// The farm's small charms (Build 122): which patch of grass a tile is, and what little thing grows on it. Everything here
// is drawn only on plain untouched grass, so building, digging or buying land is never in its way.
import { tileAt, isTree, isOwnedFarmland, START_CHUNKS, chunkOfTile, inBayGround } from '../world.js';

const h2 = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const smooth = t => t * t * (3 - 2 * t);
function noise(x, y, scale, seed) {
  const fx = x / scale, fy = y / scale, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = smooth(fx - x0), ty = smooth(fy - y0);
  const a = h2(x0, y0, seed), b = h2(x0 + 1, y0, seed), c = h2(x0, y0 + 1, seed), d = h2(x0 + 1, y0 + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
// soft regions several tiles across: 1 lush, 2 dry, 3 clover, 4 meadow, 0 plain
export function grassPatch(x, y) {   // a little jitter per tile, so a patch's edge is ragged rather than a tile-straight line
  const j = (h2(x, y, 41) - 0.5) * 0.16, n1 = noise(x, y, 7, 11) + j, n2 = noise(x, y, 5, 29) + j;
  return n1 < 0.3 ? 2 : n1 > 0.72 ? 1 : n2 > 0.74 ? 3 : n2 < 0.2 ? 4 : 0;
}
// the old oak stands in the forest just left of the yard; no ordinary tree grows on its tiles
export const OAK = { x: 21.5, base: 20 };
export const oakTile = (x, y) => x >= 22 && x <= 23 && y >= 15 && y <= 19;
export const isPathTile = (x, y) => x === 28 && y >= 18 && y <= 21;   // stepping stones from the front door to the field
const plain = t => t && t.t === 'grass' && !t.tilled && !t.obj && !t.belt && !t.pipe && !t.line && !t.track && !t.crop && !t.stack;
// What grows on a tile: { kind, v } for decorSprite, or null
export function decorAt(world, x, y) {
  const t = tileAt(world, x, y); if (!plain(t) || isTree(world, x, y) || (world.bay && inBayGround(x, y))) return null;
  if (isPathTile(x, y)) return { kind: 5, v: y % 2 };
  const r = h2(x, y, 3), v = Math.floor(h2(x, y, 5) * 4);
  if (isOwnedFarmland(world, x, y)) {   // the field: weeds and tall grass until it is tilled, thickest on the plot you won
    const { cx, cy } = chunkOfTile(x, y), start = START_CHUNKS.includes(`${cx},${cy}`);
    return r < (start ? 0.55 : 0.25) ? { kind: r < (start ? 0.3 : 0.12) ? 1 : 0, v } : null;
  }
  const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isTree(world, x + dx, y + dy));
  if (edge) return r < 0.4 ? { kind: [2, 2, 3, 4, 0][Math.floor(h2(x, y, 7) * 5)], v } : null;   // where the grass meets the trees
  return r < 0.1 ? { kind: r < 0.05 ? 2 : 0, v } : null;   // the yard: the odd clump
}

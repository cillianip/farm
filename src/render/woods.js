// Build 772 (Cillian: more tree looks round the farm): the forest's other trees, drawn from photographs of the real ones:
// silver birch (a thin white stem, a light broken crown), Norway spruce (tier under tier, dark, to the ground), Scots pine
// (an orange stem, bare below, flat clouds of needles on top) and weeping willow (a dome that hangs down in strands).
// Same frame as treeSprite, 20 by 32, the foot at the bottom, soft shapes lit from the top left, no hard outline. They stand
// together in stands, as woods do, with the round broadleaf trees everywhere between them. Looks only: nothing is saved.
import { makeCanvas, pixelDrawer } from './palette.js';
import { makeRng } from '../rng.js';
const cache = new Map();
function sprite(key, w, h, draw) { if (cache.has(key)) return cache.get(key); const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); cache.set(key, c); return c; }
// leaf, shade, light, deep, by season (spring, summer, autumn, winter); the needles hardly change
const TONES = {
  birch: [['#86bd58', '#639a42', '#abd77c', '#47742f'], ['#74ab50', '#54873c', '#98c66e', '#3e6a2f'], ['#dfb63f', '#b48a2c', '#f2d56c', '#7d5f22'], ['#6c8f68', '#527150', '#8aab84', '#3d573d']],
  spruce: [['#3b7350', '#2b5a40', '#558f66', '#1d4231'], ['#35694a', '#27523b', '#4d845e', '#1b3c2d'], ['#35674a', '#27503a', '#4b805c', '#1b3b2c'], ['#38624f', '#294c3e', '#50796a', '#1f3a31']],
  pine: [['#578a4a', '#406d3b', '#74a65f', '#2c4f2d'], ['#4e8045', '#3a6537', '#6a9b58', '#284a2a'], ['#507d45', '#3b6237', '#6b9758', '#294829'], ['#4b7053', '#385742', '#64896a', '#294234']],
  willow: [['#9cc65a', '#76a044', '#bfdf80', '#55792f'], ['#88b552', '#668f3e', '#abd074', '#4a6d2d'], ['#d3bf4c', '#a89435', '#e9d97a', '#766624'], ['#7d9669', '#617850', '#9bb286', '#485a3b']],
};
const blob = (P, x, y, w, h, c) => { for (let j = -h; j <= h; j++) for (let i = -w; i <= w; i++) if ((i * i) / (w * w + w * 0.6) + (j * j) / (h * h + h * 0.6) <= 1) P.px(x + i, y + j, c); };
// a cloud of leaves: deep under it, shade, leaf, then light on its top left
const cloud = (P, x, y, w, h, [leaf, shade, light, deep]) => { blob(P, x, y + 1, w, h, deep); blob(P, x, y, w, h, shade); blob(P, x - 1, y - 1, Math.max(1, w - 1), Math.max(1, h - 1), leaf); if (w > 1) blob(P, x - Math.ceil(w / 2), y - Math.ceil(h / 2), Math.max(1, w >> 1), Math.max(1, h >> 1), light); };
const DRAW = {
  birch(P, T, r, v) {
    const W = '#ece8dc', S = '#b9b4a6', K = '#3d3a36', lean = v - 1;
    const at = y => 9 + Math.round((31 - y) / 31 * lean);
    cloud(P, 5, 17, 3, 3, T); cloud(P, 14, 18, 3, 2, T);
    for (let y = 31; y > 5; y--) { P.px(at(y), y, W); P.px(at(y) + 1, y, y % 9 < 5 ? S : W); if (y > 27) P.px(at(y) + 1, y, S); }
    for (const [y, d] of [[30, 0], [27, 1], [24, 0], [21, 0], [19, 1], [15, 0]]) { P.px(at(y) + d, y, K); if (y > 23) P.px(at(y) + (d ? 0 : 1), y, '#6b665e'); }   // the black marks in the bark
    P.px(at(20) + 2, 19, S); P.px(at(20) + 3, 18, S); P.px(at(20) - 1, 17, W); P.px(at(20) - 2, 16, W);
    cloud(P, 6 + lean, 12, 4, 3, T); cloud(P, 13 + lean, 13, 4, 3, T); cloud(P, 10 + lean, 7, 4, 4, T); cloud(P, 9 + lean, 3, 2, 2, T);
    for (let i = 0; i < 9; i++) { const a = r() * Math.PI * 2; P.px(10 + lean + Math.cos(a) * (6 + r() * 2.5), 12 + Math.sin(a) * (6 + r() * 3), r() < 0.5 ? T[0] : T[1]); }   // loose leaves at the edge
    for (const y of [9, 10, 14, 15]) P.px(at(y), y, W);   // the stem seen through the crown
  },
  spruce(P, T, r, v) {
    const [leaf, shade, light, deep] = T, top = v === 2 ? 4 : v, foot = 29, tiers = 6, at = (x, y, c) => { if (x >= 0) P.px(10 + x, y, c); if (x <= 0) P.px(9 + x, y, c); };   // two columns in the middle, over the stem
    P.rect(9, 28, 2, 4, '#5a3d28'); P.px(10, 30, '#432c1c'); P.px(10, 31, '#432c1c');
    for (let k = tiers - 1; k >= 0; k--) {   // from the ground up, each tier over the one under it
      const y0 = top + Math.round((foot - top) * k / tiers * 0.94), y1 = top + Math.round((foot - top) * (k + 1.25) / tiers), w1 = 2 + Math.round((k + 1) * 7 / tiers);
      for (let y = Math.max(top, y0); y <= Math.min(foot, y1); y++) { const t = (y - y0) / Math.max(1, y1 - y0), w = Math.max(0, Math.round(w1 * t * (k ? 1 : 0.8)));
        for (let x = -w; x <= w; x++) { const edge = Math.abs(x) >= w, low = y >= y1 - 1; if (y === foot && (x + v + 30) % 3 === 0) continue;   /* ragged along the ground */ if (low && (x + k + v + 20) % 3 === 0 && Math.abs(x) < w) { at(x, y, deep); continue; } at(x, y, low ? shade : x < -w * 0.25 && t < 0.8 ? (r() < 0.45 ? light : leaf) : x > w * 0.45 ? shade : edge ? shade : leaf); } }
      for (const s of [-1, 1]) { P.px(9.5 + s * (w1 + 0.6), Math.min(foot, y1), shade); P.px(9.5 + s * (w1 - 1), Math.min(foot, y1) + 1, deep); }   // the boughs' tips droop
    }
    P.px(9, Math.max(0, top - 1), light); P.px(9, top, leaf);
  },
  pine(P, T, r, v) {
    const O = '#c9804a', OD = '#9a5a35', B = '#7a5a45', BD = '#5a4132', side = v === 1 ? -1 : 1, X = x => side > 0 ? x : 19 - x;
    for (let y = 31; y > 6; y--) { const up = y < 22, x = 9 + (y < 16 ? 1 : 0); P.px(X(x), y, up ? O : B); P.px(X(x + 1), y, up ? OD : BD); }
    P.px(X(8), 31, B); P.px(X(11), 31, BD); P.px(X(9), 25, BD); P.px(X(9), 28, BD); P.px(X(10), 20, O);
    for (const [x, y] of [[8, 17], [7, 16], [6, 15], [5, 14]]) P.px(X(x), y, O); for (const [x, y] of [[12, 15], [13, 14], [14, 13]]) P.px(X(x), y, OD); P.px(X(12), 20, OD); P.px(X(13), 20, OD);   // two boughs and a dead stub
    for (const [x, y, w, h] of [[5, 13, 4, 2], [14, 11, 4, 2], [7, 8, 4, 2], [13, 6, 4, 2], [9, 3 + (v === 2 ? 1 : 0), 4, 2]]) { cloud(P, X(x), y, w, h, T); for (let i = -w + 1; i < w; i += 2) P.px(X(x) + i, y + h + 1, T[3]); }   // flat clouds, ragged below
    for (let i = 0; i < 8; i++) P.px(r.int(3, 16), r.int(2, 13), r() < 0.5 ? T[2] : T[1]);
  },
  willow(P, T, r, v) {
    const [leaf, shade, light, deep] = T; P.rect(8, 18, 3, 14, '#6d5238'); P.rect(10, 18, 1, 14, '#4d3926'); P.px(7, 31, '#6d5238'); P.px(11, 31, '#4d3926'); P.px(8, 24, '#8a6a4a');
    blob(P, 10, 9, 8, 7, shade); blob(P, 9, 8, 7, 6, leaf); blob(P, 7, 5, 4, 3, light);
    for (let x = 1; x <= 18; x++) {   // the strands, longest at the sides, a gap in the middle where the stem shows
      const d = Math.abs(x - 9.5), len = 13 + Math.round(d * 1.1) + (x * 5 + v * 3) % 4 - (d < 2 ? 5 : 0), y0 = 5 + Math.round(d * d * 0.09), c = [leaf, shade, leaf, light, shade][(x * 3 + v) % 5];
      for (let y = y0; y < Math.min(30, y0 + len); y++) if ((x + v) % 4 !== 3 || y < 17 || y % 5) P.px(x, y, y > y0 + len - 3 ? deep : (y * 3 + x * 7) % 11 === 0 ? light : c); }
    blob(P, 6, 4, 3, 2, light); for (let i = 0; i < 10; i++) P.px(r.int(3, 15), r.int(3, 10), r() < 0.5 ? shade : leaf);
  },
};
export const WOOD_KINDS = Object.keys(DRAW);
export function woodSprite(kind, v = 0, season = 1) {
  return sprite(`wood-${kind}${v}s${season}`, 20, 32, P => {
    DRAW[kind](P, TONES[kind][season] || TONES[kind][1], makeRng(700 + v + WOOD_KINDS.indexOf(kind) * 10), v);
    if (season === 3 && P.ctx.getImageData) {   // snow along the tops, as on the round trees
      const d = P.ctx.getImageData(0, 0, 20, 32).data, solid = (x, y) => d[(y * 20 + x) * 4 + 3] > 0;
      for (let x = 0; x < 20; x++) { let y = 0; while (y < 26 && !solid(x, y)) y++; if (y >= 26) continue; P.px(x, y, '#ffffff'); if (kind !== 'birch' && y < 22) P.px(x, y + 1, '#eef3f7'); }
      if (kind === 'spruce') for (let i = 0; i < 9; i++) { const x = 3 + (i * 5 + v * 2) % 14, y = 9 + (i * 7) % 18; if (solid(x, y) && solid(x + 1, y)) { P.px(x, y, '#ffffff'); P.px(x + 1, y, '#dde6ee'); } }
    }
  });
}
// where each kind stands: slow waves over the map make the stands, their edges mixed a little, round trees in among them (a thin birch beside a thin birch read as strings of beads). null: a round broadleaf tree
const mix = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
const wave = (x, y, a, b, c) => Math.sin(x / a + c) + Math.sin(y / b + c * 1.7) + Math.sin((x + y) / (a + b) * 1.6 + c * 2.3);   // -3..3
export function treeKind(x, y) {
  const j = (mix(x, y) - 0.5) * 0.9; if (mix(x + 9, y + 4) < 0.02) return 'willow';
  if (wave(x, y, 5.1, 3.9, 0.4) + j > 1.25) return mix(x + 3, y + 8) < 0.8 ? 'spruce' : null; if (wave(x, y, 4.3, 5.2, 2.6) + j > 1.35) return mix(x + 5, y + 2) < 0.5 ? 'birch' : null; if (wave(x, y, 6.2, 4.4, 4.9) + j > 1.3) return mix(x + 7, y + 6) < 0.65 ? 'pine' : null; return null;
}

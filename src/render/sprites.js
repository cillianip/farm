// Code-drawn tiles, trees, the house, objects and the player. Everything is cached as a canvas at 1 pixel = 1 unit.
import { PAL, pixelDrawer, makeCanvas, ownOutline, LABEL } from './palette.js';   /* 603; 605: no shadows */
const PAL0 = PAL;   // the chest tiers recolour a copy
import { makeRng } from '../rng.js';
import { bulb, LIGHTS } from '../festive.js';   // Build 622
import { drawText, textWidth } from './font.js';

const cache = new Map();
export const PLAYER_H = 22;
function sprite(key, w, h, draw, outline = null) {
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h);
  draw(pixelDrawer(ctx), ctx);
  if (outline === 'own') ownOutline(ctx, w, h); else if (outline && ctx.getImageData) addOutline(ctx, w, h, outline);   /* Build 569: 'own' is the thing's own dark colour */
  cache.set(key, c);
  return c;
}
// 1px outline around every opaque region (reads pixels back, browser only)
function addOutline(ctx, w, h, color) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  const edges = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!solid(x, y) && (solid(x + 1, y) || solid(x - 1, y) || solid(x, y + 1) || solid(x, y - 1))) edges.push([x, y]);
  ctx.fillStyle = color; for (const [x, y] of edges) ctx.fillRect(x, y, 1, 1);
}

// ---------- ground ----------
// Grass by season (Build 112): 0 spring, fresher with more flowers; 1 summer, as it always was; 2 autumn, olive with
// fallen leaves; 3 winter, snow lying with a few blades through it and a blue shade.
// Build 568: the ground is muted (sage and olive, not lime), three steps per colour, so crops and flowers carry the colour
const GRASS = [
  { base: '#78a457', g2: '#83ad60', g3: '#6d974d', dark: '#587f3f' },
  { base: PAL.grass, g2: PAL.grass2, g3: PAL.grass3, dark: PAL.grassDark },
  { base: '#8f9a55', g2: '#9ba35d', g3: '#83904b', dark: '#6a773a' },
  { base: '#e6edf2', g2: '#f6f9fb', g3: '#d3dde7', dark: '#b7c5d3' },
];
// Build 122: patches, so a big farm is not one tile over and over: 0 plain, 1 lush (deeper green), 2 dry (yellower),
// 3 clover (little trefoils), 4 meadow (more flowers). Winter keeps its snow with only a faint shift.
const shade = (hex, k, warm = 0) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = Math.round(Math.min(255, r * k + warm * 30)); g = Math.round(Math.min(255, g * k + warm * 12)); b = Math.round(Math.min(255, b * k - warm * 10)); return '#' + [r, g, b].map(v => Math.max(0, v).toString(16).padStart(2, '0')).join(''); };
// Build 169: one sprite shaded k of the way to another (same shape, the season's colours): where both have a pixel its
// colour moves between them; where only one has (snow on a branch, a flower), it comes or goes in a fine ordered dither,
// so it stays pixel art. Cached by the two sprites and the step.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], BLENDS = new WeakMap();
export function blendSprites(A, B, k) {
  if (k <= 0 || A === B) return A; if (k >= 1) return B;
  let byB = BLENDS.get(A); if (!byB) BLENDS.set(A, byB = new WeakMap());
  let byK = byB.get(B); if (!byK) byB.set(B, byK = new Map());
  const key = Math.round(k * 100); if (byK.has(key)) return byK.get(key);
  const w = Math.max(A.width, B.width), h = Math.max(A.height, B.height), [c, ctx] = makeCanvas(w, h);
  if (!ctx.getImageData) { byK.set(key, k < 0.5 ? A : B); return byK.get(key); }
  const read = S => { const [t, tc] = makeCanvas(w, h); tc.drawImage(S, 0, 0); return tc.getImageData(0, 0, w, h).data; };
  const a = read(A), b = read(B), out = ctx.createImageData(w, h), o = out.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, t = (BAYER[(x & 3) + (y & 3) * 4] + 0.5) / 16, aa = a[i + 3], ba = b[i + 3];
    if (aa && ba) { for (let c2 = 0; c2 < 3; c2++) o[i + c2] = Math.round(a[i + c2] + (b[i + c2] - a[i + c2]) * k); o[i + 3] = Math.round(aa + (ba - aa) * k); }
    else if (ba ? k > t : aa && k <= t) { const src = ba ? b : a; for (let c2 = 0; c2 < 4; c2++) o[i + c2] = src[i + c2]; }
  }
  ctx.putImageData(out, 0, 0); byK.set(key, c); return c;
}
export const seasonal = (make, look) => blendSprites(make(look.a), make(look.b), look.k);
export function grassTile(variant, season = 1, patch = 0) {
  return sprite(`grass${variant}s${season}p${patch}`, 16, 16, P => {
    const G0 = GRASS[season] || GRASS[1], k = season === 3 ? (patch === 1 ? 0.985 : patch === 2 ? 1.01 : 1) : patch === 1 ? 0.93 : patch === 2 ? 1.015 : 1, warm = season === 3 ? 0 : patch === 2 ? 0.45 : 0;   // gentle: variation, not squares
    const G = { base: shade(G0.base, k, warm), g2: shade(G0.g2, k, warm), g3: shade(G0.g3, k, warm), dark: shade(G0.dark, k, warm) };
    P.rect(0, 0, 16, 16, G.base);
    const r = makeRng(100 + variant), kind = variant % 3;   // Build 568: texture, not dots: 0 a few blades, 1 strewn blades, 2 clumps
    for (let i = 0; i < (kind === 1 ? 7 : kind === 2 ? 4 : 3); i++) { const x = r.int(0, 15), y = r.int(1, 15); P.px(x, y, G.g3); P.px(x, y - 1, r.chance(0.5) ? G.g2 : G.g3); }
    for (let i = 0; i < 6; i++) P.px(r.int(0, 15), r.int(0, 15), r.chance(0.6) ? G.g2 : G.dark);
    if (kind === 2 && season !== 3) for (let i = 0; i < 2; i++) { const x = r.int(1, 12), y = r.int(2, 14); P.px(x, y, G.dark); P.px(x + 1, y, G.dark); P.px(x + 2, y, G.g3); P.px(x, y - 1, G.g3); P.px(x + 2, y - 1, G.g2); }
    const tufts = kind === 1 ? 1 : 2;
    for (let i = 0; i < tufts; i++) { const x = r.int(1, 13), y = r.int(2, 14);
      if (season === 3) { P.px(x, y, '#8fa37a'); P.px(x + 1, y - 1, '#7d9468'); P.px(x, y + 1, G.dark); }   // a blade or two through the snow
      else { P.px(x, y, G.dark); P.px(x + 1, y, G.dark); P.px(x, y - 1, G.g2); P.px(x + 2, y - 1, G.g2); } }
    if (season !== 3 && variant === 6) { const x = r.int(2, 13), y = r.int(2, 13); P.px(x, y, '#f7f1c9'); P.px(x, y + 1, G.dark); }
    if (season !== 3 && variant === 7) { const x = r.int(2, 13), y = r.int(2, 13); P.px(x, y, '#f6c453'); P.px(x, y + 1, G.dark); }
    if (season === 0 && variant % 3 === 0) { const x = r.int(2, 13), y = r.int(2, 13); P.px(x, y, r.chance(0.5) ? '#f2a7c3' : '#ffffff'); P.px(x, y + 1, G.dark); }   // spring flowers
    if (season === 2) for (let i = 0; i < 2 + (variant % 2); i++) { const x = r.int(1, 14), y = r.int(1, 14); P.px(x, y, ['#d9822b', '#b8452e', '#e6b13a'][r.int(0, 2)]); if (r.chance(0.5)) P.px(x + 1, y, '#a85a1f'); }   // fallen leaves
    if (season === 3) for (let i = 0; i < 3; i++) P.px(r.int(0, 15), r.int(0, 15), '#ffffff');   // glints
    if (season !== 3 && patch === 3) for (let i = 0; i < 3; i++) { const x = r.int(1, 13), y = r.int(1, 13), c = shade(G.base, 1.18); P.px(x, y, c); P.px(x + 1, y, c); P.px(x, y + 1, c); P.px(x + 1, y + 1, G.dark); }   // clover
    if (season !== 3 && season !== 2 && patch === 4) for (let i = 0; i < 4; i++) { const x = r.int(1, 14), y = r.int(1, 14); P.px(x, y, ['#ffffff', '#f6c453', '#f2a7c3', '#c9b6f0'][r.int(0, 3)]); P.px(x, y + 1, G.dark); }   // a meadow's flowers
  });
}
// Small things on the grass (Build 122), drawn only on plain untouched grass, so they never stand in the way:
// kind 0 tall grass, 1 weeds with seed heads, 2 a clump of wildflowers, 3 mushrooms, 4 mossy pebbles, 5 a stepping stone
export function grid(P, rows, pal, ox = 0, oy = 0) { rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = pal[r[x]]; if (c) P.px(ox + x, oy + y, c); } }); }   // a pixel map: one character a pixel, '.' clear
// Build 322: a weed come up beside a growing plant (8×8): a dandelion, jagged leaves and a yellow head
const WEED = ['...y....', '..yYy...', '...y....', '...s..L.', 'L..s.LL.', 'LL.s.l..', '.lLsll..', '..lll...'];
export const weedSprite = () => sprite('weed', 8, 8, P => grid(P, WEED, { y: '#f6d44a', Y: '#e0a92a', s: '#4f8a3a', l: '#3f7a2e', L: '#5c9a3a' }), 'rgba(40,30,15,0.6)');
export function decorSprite(kind, v = 0, season = 1) {
  return sprite(`decor${kind}:${v}:${season}`, 16, 16, P => {
    const r = makeRng(1500 + kind * 31 + v), G = GRASS[season] || GRASS[1], winter = season === 3;
    const blade = winter ? '#8fa37a' : season === 2 ? '#857f3c' : '#4c7d3a', bladeL = winter ? '#a9b894' : season === 2 ? '#9e9a4a' : '#669c4d';   /* Build 568: tufts in the muted greens */
    if (kind === 0 || kind === 1) for (let i = 0; i < (kind ? 4 : 5); i++) { const x = r.int(2, 13), y = r.int(6, 14), h = r.int(3, 5); for (let k = 0; k < h; k++) P.px(x + (k > 2 ? (i % 2 ? 1 : -1) : 0), y - k, k % 2 ? bladeL : blade); if (kind && !winter) { P.px(x, y - h, '#d9c27a'); P.px(x + 1, y - h - 1, '#e8d79a'); } }
    if (kind === 2 && !winter) for (let i = 0; i < 4; i++) { const x = r.int(3, 12), y = r.int(5, 12), c = ['#f2a7c3', '#f6c453', '#ffffff', '#c9b6f0', '#e86a6a'][r.int(0, 4)]; P.px(x, y + 1, blade); P.px(x, y + 2, blade); P.px(x - 1, y, c); P.px(x + 1, y, c); P.px(x, y - 1, c); P.px(x, y, '#fff1b8'); }
    if (kind === 3 && !winter) for (let i = 0; i < 2; i++) { const x = r.int(4, 10) + i * 3, y = r.int(8, 12); P.rect(x, y, 1, 2, '#efe3cf'); P.rect(x - 1, y - 1, 3, 1, i ? '#c8553d' : '#b98a5a'); P.px(x, y - 2, i ? '#e07a5f' : '#d4a373'); if (i) P.px(x - 1, y - 1, '#ffffff'); }
    if (kind === 4) for (let i = 0; i < 3; i++) { const x = r.int(3, 11), y = r.int(6, 12), w = 2 + (i % 2); P.rect(x, y, w, 2, '#9a968c'); P.rect(x, y, w, 1, '#bdb9ae'); P.px(x, y + 1, winter ? '#e6edf2' : '#6f9a4a'); }
    if (kind === 5) { for (const [x, y, w] of [[3, 4, 5], [8, 10, 5]]) { P.rect(x, y, w, 3, '#a7a294'); P.rect(x + 1, y - 1, w - 2, 1, '#a7a294'); P.rect(x, y, w, 1, '#c4bfb1'); P.rect(x, y + 2, w, 1, '#86827a'); } }
  });
}
// The old oak by the yard (Build 122): a broad tree three tiles across, for the forest's edge where nothing is built
export function bigOakSprite(season = 1) {
  return sprite(`bigOak${season}`, 48, 60, P => {
    const T0 = TREE_LEAVES[season] || TREE_LEAVES[1], [leaf, leafDark, leafLight] = T0[1], deep = T0[3], r = makeRng(1700);
    P.rect(13, 58, 23, 2, 'rgba(30,20,10,0.22)');   // Build 720: its shadow on the grass
    for (let k = 0; k < 26; k++) { const y = 34 + k, flare = k < 18 ? 0 : Math.round((k - 17) * (k - 17) * 0.13), l = 20 - flare, r2 = 29 + Math.round(flare * 0.8); P.rect(l, y, 25 - l, 1, PAL.wood); P.rect(25, y, r2 - 25, 1, PAL.woodDark); }   // the trunk, flaring into its roots (720: no flat blocks)
    P.px(15, 58, PAL.woodDark); P.px(33, 58, PAL.woodDark); P.rect(18, 59, 2, 1, PAL.wood); P.rect(30, 59, 2, 1, PAL.woodDark); P.px(22, 40, PAL.woodLight); P.px(23, 47, PAL.woodLight); P.px(21, 52, PAL.woodLight);
    P.rect(12, 30, 10, 3, PAL.woodDark); P.rect(28, 28, 10, 3, PAL.woodDark);                                                                                                      // two great limbs
    for (const [x, y, rad, c] of [[24, 24, 20, deep], [24, 21, 20, leafDark], [10, 26, 10, leafDark], [38, 25, 10, leafDark], [24, 19, 17, leaf], [10, 23, 8, leaf], [38, 22, 8, leaf], [22, 10, 10, leaf], [18, 14, 9, leafLight], [30, 9, 6, leafLight]]) P.disc(x, y, rad, c);
    for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = 6 + r() * 14; P.px(24 + Math.cos(a) * d, 20 + Math.sin(a) * d * 0.8, r() < 0.5 ? leafDark : leaf); }
    if (season === 3 && P.ctx.getImageData) { const d = P.ctx.getImageData(0, 0, 48, 40).data; for (let x = 2; x < 47; x++) { let top = -1; for (let y = 0; y < 40 && top < 0; y++) if (d[(y * 48 + x) * 4 + 3] > 0) top = y; if (top >= 0) { P.px(x, top, '#ffffff'); P.px(x, top + 1, '#eef3f7'); } } }
  });
}
export function butterflySprite(frame = 0, colour = '#f6c453') {
  return sprite(`butterfly${frame}${colour}`, 5, 4, P => { if (frame) { P.px(0, 1, colour); P.px(4, 1, colour); P.px(1, 1, colour); P.px(3, 1, colour); } else { P.rect(0, 0, 2, 3, colour); P.rect(3, 0, 2, 3, colour); } P.px(2, 1, '#3b2314'); P.px(2, 2, '#3b2314'); });
}
// level: 0 dry, 1 moist, 2 wet, 3 soggy (puddles)
const SOIL = [['#9a7048', '#7a5634'], ['#7f5737', '#64432a'], ['#654427', '#4d3220'], ['#4f331d', '#3a2514']];   // Build 568: darker, warmer earth: dry, moist, wet, soggy
export function soilTile(level, variant) {
  return sprite(`soil${level}${variant}`, 16, 16, P => {
    const [base, dark] = SOIL[level];
    const light = ['#b08457', '#946a44', '#7a5636', '#5f4128'][level];
    P.rect(0, 0, 16, 16, base);
    const r = makeRng(200 + variant);
    for (let i = 0; i < 6; i++) { const x = r.int(0, 13), y = r.int(1, 14); P.rect(x, y, 2, 1, light); P.rect(x, y + 1, 3, 1, dark); }   // clods, lit on top, a shadow under
    for (let i = 0; i < 5; i++) P.px(r.int(0, 15), r.int(0, 15), light);
    for (let i = 0; i < 4; i++) P.px(r.int(0, 15), r.int(0, 15), dark);
    if (level < 2) for (let i = 0; i < 2; i++) P.px(r.int(0, 15), r.int(0, 15), '#a8926a');   // a pale pebble or two in dry earth
    if (level === 3) { for (let i = 0; i < 3; i++) { const x = r.int(2, 11), y = r.int(3, 13); P.rect(x, y, 3, 1, '#4f7fb0'); P.rect(x + 1, y - 1, 2, 1, '#6f9fd0'); } }
  });
}
// A rack holding one tool (hoe or can); `present` false draws it empty.
export function rackSprite(tool, present) {
  return sprite(`rack${tool}${present}`, 16, 24, P => {
    P.rect(3, 5, 2, 19, PAL.woodDark); P.rect(11, 5, 2, 19, PAL.woodDark);
    P.rect(2, 5, 12, 2, PAL.wood); P.rect(2, 5, 12, 1, PAL.woodLight); P.rect(2, 14, 12, 2, PAL.wood); P.rect(2, 14, 12, 1, PAL.woodLight);
    P.px(6, 8, PAL.metalDark); P.px(9, 8, PAL.metalDark);   // hooks
    if (!present) return;
    if (tool === 'hoe') { for (let i = 0; i < 14; i++) P.px(8, 9 + i, i % 5 === 2 ? PAL.woodDark : PAL.wood); P.rect(6, 7, 5, 2, PAL.metal); P.rect(6, 9, 5, 1, PAL.metalDark); P.rect(7, 6, 3, 1, PAL.metalLight); }
    else { P.rect(5, 9, 7, 6, PAL.metal); P.rect(5, 14, 7, 1, PAL.metalDark); P.rect(6, 8, 5, 1, PAL.metalDark); P.px(6, 10, PAL.metalLight); P.px(6, 11, PAL.metalLight); P.line(12, 11, 14, 8, PAL.metalDark); P.px(14, 7, PAL.metal); P.rect(7, 7, 3, 1, PAL.metalDark); P.px(7, 6, PAL.metalDark); P.px(9, 6, PAL.metalDark); }
  }, 'rgba(40,25,15,0.9)');
}
export function wellSprite(frame = 0) {
  return sprite(`well${frame}`, 24, 32, P => {
    const stone = '#8d8a80', stoneDark = '#6c6962', stoneLight = '#a6a39a';
    // roof
    for (let y = 0; y < 7; y++) P.rect(11 - y * 1.5 | 0, 2 + y, 2 + y * 3, 1, y % 3 === 2 ? '#8e3a30' : '#b4503f');
    P.rect(1, 9, 22, 1, '#8e3a30');
    P.rect(4, 10, 2, 12, PAL.woodDark); P.rect(18, 10, 2, 12, PAL.woodDark);
    // crank + rope + bucket
    P.rect(6, 12, 12, 2, PAL.wood); P.rect(20, 11, 2, 4, PAL.woodDark);
    const drop = frame ? 3 : 0; P.rect(11, 14, 1, 4 + drop, '#c9b07c'); P.rect(9, 18 + drop, 5, 3, PAL.metalDark); P.rect(10, 19 + drop, 3, 1, PAL.metal);
    // stone ring
    for (let y = 20; y < 32; y++) P.rect(2, y, 20, 1, y % 3 === 0 ? stoneDark : stone);
    P.rect(2, 20, 20, 1, stoneLight); P.rect(6, 22, 12, 2, '#3f72a8'); P.rect(7, 22, 4, 1, '#6fa3d8');
    for (let x = 3; x < 22; x += 5) { P.px(x, 25, stoneDark); P.px(x + 2, 29, stoneLight); }
  }, 'rgba(40,25,15,0.9)');
}
// Delivery crate: a slatted wooden box by the track. level 0 empty, 1 some produce showing, 2 full (lid propped on top).
// Delivery crate (20×18): an open-topped slatted crate with straw inside. level 0 empty, 1 some produce, 2 heaped.
// Build 274: the bigger sizes. A big crate stands taller, three slat bands and metal corners; a bulk bin is wide and low on
// a pallet, steel straps round it. Drawn at their own sizes; crateDims says how much bigger than a crate they stand
export const CRATE_DIMS = [[20, 18], [20, 23], [27, 19]];
// Build 513 (Cillian: the crates looked lopsided, and stretched in your arms): drawn square and symmetric, wider than
// tall, horizontal boards, two steel straps the same distance in from each side, the red band and its chalk mark
// centred, the straw at the rim; the corner tag is gone. The small crate 20×16, the big one 22×20, the bin 27×19.
const crateBox = (P, x0, y0, w, h, delivery, straps) => {
  P.rect(x0, y0, w, h, PAL.wood);
  for (let y = y0 + 3; y < y0 + h - 1; y += 4) { P.rect(x0, y, w, 1, PAL.woodDark); P.rect(x0, y - 1, w, 1, PAL.woodLight); }   // the boards
  if (delivery) { const by = y0 + Math.floor(h / 2) - 1; P.rect(x0, by, w, 2, '#c8553d'); P.px(x0 + Math.floor(w / 2) - 1, by, '#f5e6c3'); P.px(x0 + Math.floor(w / 2), by + 1, '#f5e6c3'); }   // the truck's red band, the chalk mark in the middle
  for (const sx of straps) { P.rect(sx, y0, 2, h, PAL.metalDark); P.rect(sx, y0, 1, h, PAL.metal); }   // the straps
  P.rect(x0, y0, 1, h, PAL.woodDark); P.rect(x0 + w - 1, y0, 1, h, PAL.woodDark); P.rect(x0, y0 + h - 1, w, 1, PAL.woodDark);   // the edges
  P.rect(x0 - 1, y0 - 2, w + 2, 2, PAL.woodLight); P.rect(x0 - 1, y0 - 2, w + 2, 1, '#c99a66'); P.rect(x0 - 1, y0, w + 2, 1, PAL.wood);   // the rim, a pixel proud each side
  P.rect(x0 + 1, y0 - 4, w - 2, 2, '#3a2412'); P.rect(x0 + 1, y0 - 4, w - 2, 1, '#2a1a0c'); for (let x = x0 + 2; x < x0 + w - 2; x += 2) P.px(x + (x % 4 === 0 ? 1 : 0), y0 - 3 + (x % 3 === 0 ? -1 : 0), '#d9b35a');   // inside, the straw
};
export function crateSprite(level = 0, delivery = false, size = 0) {
  if (size === 1) return sprite(`crate${level}${delivery ? 'd' : ''}s1`, 22, 20, P => { P.rect(1, 18, 20, 2, 'rgba(40,25,15,0.3)'); crateBox(P, 1, 5, 20, 14, delivery, [5, 15]); }, 'rgba(40,25,15,0.9)');
  if (size === 2) return sprite(`crate${level}${delivery ? 'd' : ''}s2`, 27, 19, P => {
    P.rect(1, 15, 25, 1, PAL.woodLight); P.rect(1, 16, 25, 1, PAL.wood); for (const x of [1, 11, 22]) P.rect(x, 17, 4, 2, PAL.woodDark);   // the pallet
    P.rect(2, 6, 23, 9, PAL.wood); for (let x = 5; x < 24; x += 4) P.rect(x, 6, 1, 9, PAL.woodDark);   // upright boards
    if (delivery) { P.rect(2, 10, 23, 2, '#c8553d'); P.px(12, 10, '#f5e6c3'); P.px(13, 11, '#f5e6c3'); }
    for (const x of [7, 19]) { P.rect(x, 6, 2, 9, PAL.metalDark); P.rect(x, 6, 1, 9, PAL.metal); }   // steel straps
    P.rect(2, 6, 1, 9, PAL.woodDark); P.rect(24, 6, 1, 9, PAL.woodDark); P.rect(2, 14, 23, 1, PAL.woodDark);
    P.rect(1, 3, 25, 3, PAL.woodLight); P.rect(1, 5, 25, 1, PAL.wood); P.rect(1, 3, 25, 1, '#c99a66');
    P.rect(3, 1, 21, 3, '#3a2412'); P.rect(3, 1, 21, 1, '#2a1a0c'); for (let x = 4; x < 23; x += 2) P.px(x + (x % 4 === 0 ? 1 : 0), 2 + (x % 3 === 0 ? 1 : 0), '#d9b35a');
  }, 'rgba(40,25,15,0.9)');
  return sprite(`crate${level}${delivery ? 'd' : ''}`, 20, 16, P => { P.rect(1, 14, 18, 2, 'rgba(40,25,15,0.3)'); crateBox(P, 1, 5, 18, 10, delivery, [4, 14]); }, 'rgba(40,25,15,0.9)');
}
// Signpost by the crate: a wide board that actually reads DELIVERY, on a post.
// flag: a little pennant on the post when the catalogue has something new you can afford.
export function signSprite(flag = false) {
  return sprite('sign' + (flag ? 'F' : ''), 36, 24, (P, ctx) => {
    P.rect(17, 11, 2, 13, PAL.woodDark); P.px(17, 13, PAL.wood);
    P.rect(1, 1, 34, 11, PAL.woodLight); P.rect(1, 1, 34, 1, '#c99a66'); P.rect(1, 11, 34, 1, PAL.woodDark); P.rect(1, 1, 1, 11, PAL.wood); P.rect(34, 1, 1, 11, PAL.woodDark);
    drawText(ctx, 'DELIVERY', 3, 4, '#fbeccb', 1, '#3b2314');
    P.px(2, 2, PAL.metalDark); P.px(33, 2, PAL.metalDark); P.px(2, 10, PAL.metalDark); P.px(33, 10, PAL.metalDark);
    if (flag) { P.rect(19, 13, 6, 1, '#f6c453'); P.rect(19, 14, 5, 1, '#f6c453'); P.rect(19, 15, 4, 1, '#e9a93a'); P.rect(19, 16, 2, 1, '#e9a93a'); P.px(19, 17, '#b57a1f'); }
  }, 'rgba(40,25,15,0.9)');
}
// Dirt spilling from a tilled bed onto the grass next to it: nobody tills a perfectly straight edge. One strip per
// side, a few variants, drawn over the grass tile that touches the bed. side: 0 top (bed above), 1 right, 2 bottom, 3 left.
export function soilEdge(side, variant, level = 0) {
  return sprite(`edge${side}v${variant}l${level}`, 16, 16, P => {
    const r = makeRng(900 + variant * 4 + side);
    const [base, dark] = SOIL[level];
    const put = (i, d, c) => { if (side === 0) P.px(i, d, c); else if (side === 2) P.px(i, 15 - d, c); else if (side === 3) P.px(d, i, c); else P.px(15 - d, i, c); };
    for (let i = 0; i < 16; i++) {
      const depth = r.chance(0.3) ? 0 : r.chance(0.65) ? 1 : 2;   // a ragged lip, one or two pixels onto the grass
      for (let d = 0; d < depth; d++) put(i, d, d === depth - 1 && r.chance(0.4) ? dark : base);
    }
    put(r.int(1, 14), 2, dark);   // one loose clod a little further out
  });
}
// The storage chest (18×16): a wooden box with iron bands and a clasp. open: the lid lifted.
// The chest by the porch fills its 18-wide sprite; a field chest (`narrow`) is a pixel in on each side, so two side by side stay two.
export function chestSprite(open = false, narrow = false, level = 0) {
  return sprite(`chest${open ? 'o' : 'c'}${narrow ? 'n' : ''}${level || ''}`, 18, 16, P => {
    const L = narrow ? 2 : 1, R = narrow ? 15 : 16, W = R - L + 1, bL = narrow ? 5 : 4, bR = narrow ? 12 : 13;
    const PAL = level === 2 ? { ...PAL0, metalDark: '#b57a1f', metal: PAL0.gold, wood: '#6b4423', woodDark: '#4a2f16', woodLight: '#8c5a2b' } : level === 1 ? { ...PAL0, metalDark: PAL0.metalDark, metal: PAL0.metalLight, wood: '#7a4e25', woodDark: '#5a381a', woodLight: '#9c6a36' } : PAL0;   // bigger chests: darker wood, brighter bands, gold on the biggest
    P.rect(L, 7, W, 8, PAL.wood); P.rect(L, 14, W, 1, PAL.woodDark); P.rect(L, 7, 1, 8, PAL.woodDark); P.rect(R, 7, 1, 8, PAL.woodDark);   // body
    P.rect(L + 1, 11, W - 2, 1, PAL.woodDark); P.rect(L + 1, 8, W - 2, 1, PAL.woodLight);                                                 // boards
    P.rect(bL, 7, 1, 8, PAL.metalDark); P.rect(bR, 7, 1, 8, PAL.metalDark); P.px(bL, 9, PAL.metal); P.px(bR, 13, PAL.metal);          // iron bands
    if (!open) {
      P.rect(L, 3, W, 4, PAL.woodLight); P.rect(L + 1, 2, W - 2, 1, PAL.woodLight); P.rect(L + 2, 2, W - 4, 1, '#c99a66'); P.rect(L, 6, W, 1, PAL.woodDark);   // domed lid
      P.px(L, 3, PAL.wood); P.px(R, 3, PAL.wood); P.rect(bL, 2, 1, 5, PAL.metalDark); P.rect(bR, 2, 1, 5, PAL.metalDark);
      P.rect(8, 5, 2, 3, PAL.gold); P.px(8, 7, '#b57a1f'); P.px(9, 5, '#fff1b8');   // brass clasp
    } else {
      P.rect(L + 1, 5, W - 2, 3, '#2a1a0c'); P.rect(L + 1, 5, W - 2, 1, '#1d1208'); P.rect(L, 5, 1, 3, PAL.woodDark); P.rect(R, 5, 1, 3, PAL.woodDark);   // the dark inside, walls up to the hinge
      P.rect(L, 1, W, 4, PAL.woodLight); P.rect(L + 1, 1, W - 2, 1, '#c99a66'); P.rect(L, 4, W, 1, PAL.woodDark); P.rect(bL, 1, 1, 4, PAL.metalDark); P.rect(bR, 1, 1, 4, PAL.metalDark);   // lid tipped back, sitting on the hinge
      P.rect(8, 9, 2, 2, PAL.gold);
    }
  }, 'rgba(40,25,15,0.95)');
}
// Worn ground under a station: a dirt oval with a darker grass rim, so legs look planted rather than floating.
export function groundPatch(w = 20, h = 10, variant = 0) {
  return sprite(`patch${w}x${h}v${variant}`, w, h, P => {
    const r = makeRng(800 + variant), cx = w / 2 - 0.5, cy = h / 2 - 0.5, rw = w / 2 - 0.5, rh = h / 2 - 0.5;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const d = ((x - cx) / (rw + 0.5)) ** 2 + ((y - cy) / (rh + 0.5)) ** 2;
      if (d > 1) continue;
      const rim = d > 0.6, upper = y < cy;
      P.px(x, y, rim ? (upper ? PAL.soilDark : '#8f7a54') : (r.chance(0.15) ? PAL.pathStone : PAL.path));   // dark rim above = the dent, dusty lip below (Build 570: quieter)
    }
    for (let i = 0; i < 2; i++) P.px(r.int(1, w - 2), r.int(1, h - 2), PAL.pathStone);
  });
}
// Breeding bench (16×28): a potting table with two clay pots for the parents and a glass cloche in the middle.
// state 0 empty, 1 parents set (pots filled), 2 breeding (a glowing sprout under the glass).
export function benchSprite(state = 0, frame = 0) {
  return sprite(`bench${state}${frame}`, 16, 28, P => {
    P.rect(2, 14, 2, 14, PAL.woodDark); P.rect(12, 14, 2, 14, PAL.woodDark);        // legs
    P.rect(0, 12, 16, 3, PAL.wood); P.rect(0, 12, 16, 1, PAL.woodLight);           // table top
    P.rect(1, 20, 14, 2, PAL.wood); P.rect(1, 20, 14, 1, PAL.woodLight);           // shelf
    P.rect(3, 22, 3, 2, '#c9b07c'); P.rect(10, 23, 4, 1, '#8c5a2b');                // bits on the shelf
    // pots
    for (const x of [1, 12]) { P.rect(x, 9, 3, 3, '#b5603a'); P.rect(x, 8, 3, 1, '#d07a4a'); P.px(x + 1, 11, '#8e4a2c'); if (state >= 1) { P.px(x + 1, 7, PAL.grassDark); P.px(x, 6, '#5fa14a'); P.px(x + 2, 6, '#5fa14a'); } }
    // cloche
    P.disc(8, 7, 4, PAL.glass); P.disc(8, 7, 3, '#dff6fb'); P.rect(5, 11, 7, 1, PAL.metalLight); P.px(8, 2, PAL.metalDark); P.px(6, 5, '#ffffff');
    if (state === 2) { P.rect(8, 8, 1, 3, '#2d5a1f'); P.px(7, 8, frame ? '#8fd36a' : '#5fa14a'); P.px(9, 7, frame ? '#f6c453' : '#8fd36a'); P.px(8, 6, frame ? '#fff1b8' : '#f6c453'); }
    else P.rect(7, 10, 3, 1, '#5e4a2a');
  }, 'rgba(40,25,15,0.9)');
}
// The delivery cart (28×20): a wooden wagon with two spoked wheels and a lantern, drawn facing left (it backs out).
export function cartSprite(frame = 0) {
  return sprite(`cart${frame}`, 28, 20, P => {
    P.rect(3, 6, 22, 8, PAL.wood); P.rect(3, 6, 22, 1, PAL.woodLight); P.rect(3, 13, 22, 1, PAL.woodDark); P.rect(3, 6, 1, 8, PAL.woodDark); P.rect(24, 6, 1, 8, PAL.woodDark);   // bed
    P.rect(5, 9, 18, 1, PAL.woodDark); P.rect(9, 6, 1, 8, PAL.woodDark); P.rect(18, 6, 1, 8, PAL.woodDark);   // boards
    P.rect(4, 3, 20, 3, '#c9b07c'); P.rect(4, 3, 20, 1, '#e4d3a0'); P.rect(6, 5, 16, 1, '#a88a5a');           // canvas cover
    P.rect(0, 10, 4, 1, PAL.woodDark); P.px(0, 9, PAL.woodDark);                                                 // handle shaft
    P.rect(25, 4, 2, 4, PAL.metalDark); P.px(25, 5, PAL.gold); P.px(26, 5, '#fff1b8');                           // lantern
    for (const wx of [8, 20]) { const o = frame ? 1 : 0;                                                       // wheels
      P.disc(wx, 15, 4, PAL.woodDark); P.disc(wx, 15, 3, PAL.wood); P.px(wx, 15, PAL.metalDark);
      P.px(wx - 2 + o, 13, PAL.woodDark); P.px(wx + 2 - o, 17, PAL.woodDark); P.px(wx + 2 - o, 13, PAL.woodDark); P.px(wx - 2 + o, 17, PAL.woodDark); P.px(wx, 12, PAL.metalDark); P.px(wx, 18, PAL.metalDark); P.px(wx - 3, 15, PAL.metalDark); P.px(wx + 3, 15, PAL.metalDark); }
  }, 'rgba(40,25,15,0.9)');
}
// The loading bay's gravel (16×16): packed grey-brown with a painted edge on the sides given by mask (1 N, 2 E, 4 S, 8 W).
export function bayTile(mask = 0, variant = 0) {
  return sprite(`bay2:${mask}:${variant}`, 16, 16, P => {
    P.rect(0, 0, 16, 16, '#a39a86'); const r = makeRng(1700 + variant);
    for (let i = 0; i < 18; i++) P.px(r.int(0, 15), r.int(0, 15), r.chance(0.5) ? '#8f8674' : '#b5ac98');
    // Build 87: each tile is a marked crate spot, painted corners worn at the edges, and now and then an oil spot
    const mark = 'rgba(232,210,138,0.55)'; for (const [x, y, dx, dy] of [[2, 2, 1, 1], [13, 2, -1, 1], [2, 13, 1, -1], [13, 13, -1, -1]]) { P.px(x, y, mark); P.px(x + dx, y, mark); P.px(x, y + dy, mark); }
    if (variant % 5 === 3) { P.rect(6, 8, 3, 2, 'rgba(40,36,30,0.35)'); P.px(9, 9, 'rgba(40,36,30,0.25)'); P.px(7, 7, 'rgba(40,36,30,0.2)'); }
    const paint = '#e8d28a'; if (mask & 1) P.rect(0, 0, 16, 1, paint); if (mask & 4) P.rect(0, 15, 16, 1, paint); if (mask & 8) P.rect(0, 0, 1, 16, paint); if (mask & 2) P.rect(15, 0, 1, 16, paint);
  });
}
// The bay's board (36×24): a blank board on a post; the game writes tonight's figures on it.
export function boardSprite() {
  return sprite('bayboard', 36, 24, P => {
    P.rect(17, 12, 2, 12, PAL.woodDark); P.px(17, 14, PAL.wood);
    P.rect(1, 0, 34, 13, PAL.woodDark); P.rect(2, 1, 32, 11, '#2f3a2a'); P.rect(2, 1, 32, 1, '#4a5a44');   // a chalkboard in a frame
    P.px(2, 1, PAL.metalDark); P.px(33, 1, PAL.metalDark); P.px(2, 11, PAL.metalDark); P.px(33, 11, PAL.metalDark);
  }, 'rgba(40,25,15,0.9)');
}
// The truck parked in the bay (32×32, two tiles wide, facing the track): cab on the right, a flatbed with low slatted sides on
// the left; the game sets the loaded crates on the bed.
// Build 90: the parked truck in two layers so crates sit IN its cargo box. The back layer is the open box seen from above
// (its plank floor and far rim), the cab, chassis and wheels; the front layer is the near slatted wall and the tailgate
// hanging open at the rear, drawn over the crates so only their tops show above the wall.
// Build 94: one size per tier, crates the same size in each: Small 4 in one row (3 tiles), Medium 8 in two rows (4 tiles,
// a deeper, taller box and cab), Large 12 in two rows of six (5 tiles, three axles). bx1: the box's inside ends there;
// wallTop: the near wall's top; rowY: each row's top; o: how much taller than the small one, everything below shifts down.
export const TRUCK_ART = [   // Build 109: a truck stands well over the farmer (the cab is about twice his height); a tile longer than before, at the nose
  { w: 64, h: 46, bx1: 42, rim: 8, wallTop: 22, cab: [43, 19, 11], R: 5, wheels: [10, 24, 53], cols: 4, rowY: [15] },
  { w: 80, h: 50, bx1: 55, rim: 8, wallTop: 25, cab: [56, 21, 11], R: 5, wheels: [11, 26, 67], cols: 4, rowY: [12, 18] },
  { w: 96, h: 50, bx1: 70, rim: 8, wallTop: 25, cab: [71, 22, 11], R: 5, wheels: [11, 24, 37, 83], cols: 6, rowY: [12, 18] },
];
export const truckArt = level => TRUCK_ART[Math.max(0, Math.min(TRUCK_ART.length - 1, level || 0))];
export const TRUCK_BOX = { x0: 5, x1: 42, wallTop: 22 };   // the small truck's, kept for older callers
// ground: the last row; wheels sit on it, the chassis just above their middles, the box and cab on the chassis
const truckLines = A => { const wy = A.h - 2 - A.R, chY = wy - 3; return { wy, chY, bot: chY - 1 }; };
export function truckFrontSprite(level = 0, cold = false) {
  const A = truckArt(level), wt = A.wallTop, { bot } = truckLines(A);
  if (cold) return sprite(`truckFrontC:${level}`, A.w, A.h, P => {   // Build 403: refrigerated: the box's near wall white and insulated, a blue band, the cooling unit on its front above the cab
    P.rect(4, wt, A.bx1 - 3, bot - wt + 1, '#9fb0bf'); P.rect(5, wt + 1, A.bx1 - 5, bot - wt - 1, '#eef2f5'); P.rect(5, wt + 1, A.bx1 - 5, 1, '#ffffff');
    for (let x = 12; x < A.bx1 - 1; x += 8) P.rect(x, wt + 1, 1, bot - wt - 1, '#d3dce4'); P.rect(5, Math.round((wt + bot) / 2), A.bx1 - 5, 2, '#5d8fc0');
    P.rect(4, A.rim, 1, wt - A.rim, '#9fb0bf'); P.rect(A.bx1, A.rim, 1, wt - A.rim, '#9fb0bf');
    const gh = bot - wt - 1; P.rect(0, wt + 2, 4, gh, '#9fb0bf'); P.rect(1, wt + 3, 2, gh - 2, '#eef2f5');
    const ux = A.bx1 - 10, uy = A.rim - 6; P.rect(ux, uy, 10, 8, '#7d8b98'); P.rect(ux, uy, 10, 1, '#a3b1be'); P.disc(ux + 5, uy + 4, 2, '#2f3a44'); P.px(ux + 5, uy + 4, '#a3b1be'); P.px(ux + 8, uy + 2, '#7ee07a');
    const sx = Math.round(A.bx1 / 2) - 2, sy = wt + 3; P.rect(sx + 2, sy, 1, 5, '#5d8fc0'); P.rect(sx, sy + 2, 5, 1, '#5d8fc0'); P.px(sx + 1, sy + 1, '#5d8fc0'); P.px(sx + 3, sy + 3, '#5d8fc0'); P.px(sx + 3, sy + 1, '#5d8fc0'); P.px(sx + 1, sy + 3, '#5d8fc0');   // a snowflake on its side
  }, 'rgba(40,25,15,0.9)');
  return sprite(`truckFront9:${level}`, A.w, A.h, P => {
    P.rect(4, wt, A.bx1 - 3, bot - wt + 1, PAL.woodDark); P.rect(5, wt + 1, A.bx1 - 5, bot - wt - 1, PAL.wood); P.rect(5, wt + 1, A.bx1 - 5, 1, PAL.woodLight);   // the near wall
    for (let x = 10; x < A.bx1 - 1; x += 6) P.rect(x, wt + 1, 1, bot - wt - 1, PAL.woodDark);                                                                   // its planks
    P.rect(5, Math.round((wt + bot) / 2), A.bx1 - 5, 1, PAL.woodDark);                                                                                            // and a rail along it
    P.rect(4, A.rim, 1, wt - A.rim, PAL.woodDark); P.rect(A.bx1, A.rim, 1, wt - A.rim, PAL.woodDark);                                                              // corner posts
    const gh = bot - wt - 1; P.rect(0, wt + 2, 4, gh, PAL.woodDark); P.rect(1, wt + 3, 2, gh - 2, PAL.wood); P.px(1, wt + 3, PAL.woodLight); P.px(3, wt + 1, PAL.metalDark); P.px(2, wt, PAL.metalDark);   // the tailgate, open
  }, 'rgba(40,25,15,0.9)');
}
export function parkedTruckSprite(level = 0, cold = false) {   // Build 403: cold, the refrigerated box: white rim, a pale inside
  const A = truckArt(level), wt = A.wallTop, [cx, cw, ct] = A.cab, { wy, chY, bot } = truckLines(A), R = A.R;
  return sprite(`parkedTruck9:${level}${cold ? 'c' : ''}`, A.w, A.h, P => {
    P.rect(4, A.rim, A.bx1 - 3, 2, cold ? '#9fb0bf' : PAL.woodDark); P.rect(5, A.rim, A.bx1 - 5, 1, cold ? '#ffffff' : PAL.woodLight);                                                 // the far rim
    P.rect(5, A.rim + 2, A.bx1 - 5, wt - A.rim - 1, cold ? '#b9c6d2' : '#4a3220'); for (let y = A.rim + 3; y < wt + 1; y += 2) P.rect(5, y, A.bx1 - 5, 1, cold ? '#a9b7c4' : '#3d2a1a'); P.rect(5, A.rim + 2, A.bx1 - 5, 1, cold ? '#8ea0b0' : '#2e2014');   // the floor, from above
    // the cab: a tall box with a sloped windscreen at the front, a side window, a door, a lamp and a bumper
    const win = Math.round((bot - ct) * 0.42);
    P.rect(cx, ct, cw, bot - ct + 1, '#4f8fcf'); P.rect(cx, ct, cw - 3, 1, '#7fb4e6');
    P.rect(cx + 2, ct + 3, cw - 7, win, PAL.window); P.rect(cx + 2, ct + 3, cw - 7, 1, '#dff3ff'); P.rect(cx + 2, ct + 3, 1, win, '#dff3ff');          // side window
    P.rect(cx + cw - 4, ct + 3, 2, win, '#a8d4f0');                                                                                                 // the windscreen's edge
    P.rect(cx + 1, ct + 4 + win, 1, bot - ct - win - 5, '#3f72a8'); P.rect(cx + cw - 5, ct + 4 + win, 1, bot - ct - win - 5, '#3f72a8');                  // the door's seams
    P.rect(cx + cw - 8, ct + 6 + win, 2, 1, '#2d5a8a');                                                                                             // its handle
    P.rect(cx, bot - 3, cw, 1, '#3f72a8'); P.rect(cx + cw - 2, bot - 6, 2, 3, PAL.gold); P.rect(cx + cw - 3, bot - 1, 3, 2, PAL.metalDark);             // trim, lamp, bumper
    P.rect(cx - 1, ct + 2, 1, bot - ct - 1, '#2e4f73');                                                                                             // where the cab meets the box
    P.rect(0, chY, A.w - 1, 3, PAL.metalDark); P.rect(0, chY + 2, A.w - 1, 1, '#2a2a2a');                                                          // the chassis
    for (const wx of A.wheels) { P.disc(wx, wy, R + 1, '#3a2a1a'); P.disc(wx, wy, R, '#2a2a2a'); P.disc(wx, wy, R - 1, '#444'); P.disc(wx, wy, 2, PAL.metalDark); P.px(wx, wy, PAL.metalLight); P.px(wx - 1, wy - 1, PAL.metalLight); }   // wheels and arches
    P.rect(1, A.h - 2, A.w - 2, 2, 'rgba(30,20,10,0.25)');
  }, 'rgba(40,25,15,0.9)');
}
// The truck (28×20): a cab, a flatbed with slatted sides, two wheels; frames roll the wheels.
export function truckSprite(frame = 0) {
  return sprite(`truck${frame}`, 28, 20, P => {
    P.rect(2, 7, 18, 7, PAL.wood); P.rect(2, 7, 18, 1, PAL.woodLight); P.rect(2, 13, 18, 1, PAL.woodDark); for (let x = 4; x < 20; x += 4) P.rect(x, 8, 1, 5, PAL.woodDark);   // the flatbed and its slats
    P.rect(20, 4, 7, 10, '#4f8fcf'); P.rect(20, 4, 7, 1, '#7fb4e6'); P.rect(21, 5, 5, 4, PAL.window); P.rect(26, 11, 1, 2, PAL.gold); P.rect(20, 13, 7, 1, '#3f72a8');        // the cab, its window, a lamp
    P.rect(1, 13, 26, 2, PAL.metalDark);                                                                                                                                   // the chassis
    for (const wx of [7, 22]) { const o = frame ? 1 : 0; P.disc(wx, 16, 3, '#2a2a2a'); P.disc(wx, 16, 2, '#444'); P.px(wx + o - 1, 16, PAL.metalLight); P.px(wx, 15 + o, PAL.metalDark); }   // wheels
  }, 'rgba(40,25,15,0.9)');
}
// A parcel left in the crate: brown paper, string, a label.
export function parcelSprite() {
  return sprite('parcel', 12, 10, P => {
    P.rect(1, 2, 10, 8, '#c9a46b'); P.rect(1, 2, 10, 1, '#dfc08a'); P.rect(1, 9, 10, 1, '#9c7a45'); P.rect(10, 2, 1, 8, '#9c7a45');
    P.rect(1, 5, 10, 1, '#8a5a2b'); P.rect(5, 2, 1, 8, '#8a5a2b'); P.rect(6, 3, 3, 2, '#f5efd8'); P.px(7, 4, PAL.gold);
  }, 'rgba(40,25,15,0.9)');
}
// Pixel cursors drawn on the canvas (the OS cursor is hidden over the game): a plain arrow and a pointing hand.
export function cursorSprite(kind) {
  return sprite(`cursor${kind}`, 12, 14, P => {
    const w = '#ffffff', k = '#2a1f14';
    if (kind === 'arrow') {
      for (let y = 0; y < 11; y++) P.rect(0, y, Math.min(y + 1, 8), 1, w);
      P.rect(0, 0, 1, 12, k); for (let y = 0; y < 8; y++) P.px(y + 1, y, k);
      P.rect(1, 11, 2, 1, k); P.rect(3, 8, 1, 3, k); P.rect(4, 10, 2, 3, w); P.rect(3, 13, 2, 1, k); P.rect(6, 10, 1, 3, k); P.rect(4, 8, 4, 1, k); P.rect(8, 7, 1, 1, k);
    } else {   // hand
      P.rect(4, 0, 3, 8, w); P.rect(7, 3, 2, 6, w); P.rect(9, 4, 2, 5, w); P.rect(2, 5, 2, 5, w); P.rect(4, 8, 7, 5, w);
      P.rect(4, 0, 1, 8, k); P.rect(6, 0, 1, 3, k); P.rect(5, 0, 1, 1, k); P.rect(7, 2, 2, 1, k); P.rect(9, 3, 2, 1, k); P.rect(11, 4, 1, 5, k);
      P.rect(2, 5, 1, 5, k); P.rect(3, 4, 1, 1, k); P.rect(3, 10, 1, 2, k); P.rect(4, 12, 7, 1, k); P.rect(10, 9, 1, 3, k); P.rect(4, 13, 7, 1, k);
    }
  });
}
// Seed rack: a waist-high wooden frame holding a mesh drying tray. state 0 empty, 1 drying (produce is drawn on the
// tray by the game), 2 ready (a little pile of seeds).
export function seedRackSprite(state = 0, level = 0) {
  return sprite(`seedrack${state}${level}`, 16, 28, P => {
    P.rect(2, 12, 2, 16, PAL.woodDark); P.rect(12, 12, 2, 16, PAL.woodDark);   // legs
    P.rect(1, 10, 14, 3, PAL.wood); P.rect(1, 10, 14, 1, PAL.woodLight);        // frame
    P.rect(2, 13, 12, 3, '#c9b07c');                                            // tray
    for (let x = 3; x < 14; x += 2) P.px(x, 14, '#a88a5a');                     // mesh
    if (level) { P.rect(2, 13, 12, 3, PAL.metal); for (let x = 2; x < 14; x++) P.px(x, 13 + (x % 2), PAL.metalDark); P.rect(2, 13, 12, 1, PAL.metalLight); P.rect(4, 17, 8, 4, '#3b2314'); P.rect(5, 17, 6, 3, PAL.gold); P.px(5, 17, '#fff1b8'); P.rect(6, 17, 1, 3, '#3b2314'); P.rect(9, 17, 1, 3, '#3b2314'); }   // Build 188: Drying tray II, fine steel mesh; Build 190: a plate marked II
    P.rect(2, 16, 12, 1, PAL.woodDark);
    P.rect(1, 21, 14, 2, PAL.wood); P.rect(1, 21, 14, 1, PAL.woodLight);        // lower rail
    P.px(3, 24, PAL.woodDark); P.px(12, 24, PAL.woodDark);
    if (state === 2) { P.rect(5, 9, 6, 2, '#8a6a2f'); P.rect(6, 8, 4, 1, '#b8923f'); P.px(5, 9, '#d9b35a'); P.px(9, 8, '#d9b35a'); P.px(7, 6, PAL.gold); P.px(11, 7, PAL.gold); P.px(4, 7, PAL.gold); }
  }, 'rgba(40,25,15,0.9)');
}
// Dirt track tile (variant picks the stone speckles).
export function trackTile(variant = 0) {
  return sprite(`track${variant}`, 16, 16, P => {
    P.rect(0, 0, 16, 16, PAL.path);
    const r = makeRng(900 + variant);
    for (let i = 0; i < 9; i++) P.px(r.int(0, 15), r.int(0, 15), PAL.pathStone);
    for (let i = 0; i < 4; i++) P.px(r.int(0, 15), r.int(0, 15), '#d8c08c');
    P.rect(0, 4, 16, 1, PAL.pathStone); P.rect(0, 11, 16, 1, PAL.pathStone);   // worn wheel ruts
    for (let i = 0; i < 3; i++) P.px(r.int(0, 15), 4, '#a88a5a'); for (let i = 0; i < 3; i++) P.px(r.int(0, 15), 11, '#a88a5a');
    for (let i = 0; i < 3; i++) { P.px(r.int(0, 15), 0, PAL.grass3); P.px(r.int(0, 15), 15, PAL.grass3); }
  });
}
export function birdSprite(frame) {
  return sprite(`bird${frame}`, 12, 10, P => {
    const b = '#3a3a4a', l = '#5a5a6e';
    P.rect(4, 4, 5, 3, b); P.rect(8, 3, 3, 2, b); P.px(11, 4, '#f6c453'); P.px(9, 3, '#fff'); P.rect(1, 5, 3, 1, l);
    if (frame) { P.rect(5, 1, 3, 1, l); P.rect(4, 2, 4, 2, l); } else { P.rect(5, 7, 4, 1, l); P.rect(6, 8, 3, 1, b); }
  });
}
// Build 597 to 599 drew a deer, a hare and a fox here for the opening; Build 600 took them out (Cillian: they never looked
// right; if animals come back it is from a reference, transcribed)
export function splatSprite() {
  return sprite('splat', 8, 8, P => { P.disc(4, 4, 3, '#f1f1f1'); P.px(1, 2, '#f1f1f1'); P.px(7, 5, '#f1f1f1'); P.px(3, 7, '#f1f1f1'); P.px(4, 4, '#cfcfcf'); P.px(5, 3, '#cfcfcf'); P.px(3, 5, '#5e4a2a'); });
}
// Tool held during an action: hoe raised (phase 0) / struck (phase 1); can tipped with falling drops.
export function toolOverlay(tool, dir, phase) {
  return sprite(`overlay${tool}${dir}${phase}`, 16, PLAYER_H, P => {
    const flip = dir === 'left', X = x => flip ? 15 - x : x;
    const px = (x, y, c) => P.px(X(x), y, c);
    if (tool === 'hoe') {
      if (phase === 0) {   // raised over the shoulder
        for (let i = 0; i < 8; i++) { px(11 + Math.round(i * 0.4), 15 - i, PAL.wood); px(12 + Math.round(i * 0.4), 15 - i, PAL.woodDark); }
        for (let i = 0; i < 3; i++) { px(13 + i, 5, PAL.metal); px(13 + i, 6, PAL.metal); } px(14, 7, PAL.metalDark); px(15, 7, PAL.metalDark); px(13, 4, PAL.metalLight);
      } else {             // struck into the ground in front
        for (let i = 0; i < 5; i++) { px(11 + Math.round(i * 0.5), 15 + i, PAL.wood); px(12 + Math.round(i * 0.5), 15 + i, PAL.woodDark); }
        for (let i = 0; i < 3; i++) { px(13 + i, 20, PAL.metal); px(13 + i, 21, PAL.metal); } px(12, 21, PAL.metalDark); px(11, 21, PAL.soilDark);
      }
    } else {
      px(12, 14, PAL.metalDark); P.rect(X(12) - (flip ? 3 : 0), 15, 4, 3, PAL.metal); px(flip ? X(12) - 3 : 15, 16, PAL.metalLight);
      for (let i = 0; i < 2; i++) px(14 + (i % 2), 19 + i * 2 + phase, PAL.waterLight);
    }
  });
}
// The selected tool at rest in the player's hands (drawn over the player when no action is running).
export function heldOverlay(tool, dir) {
  return sprite(`held${tool}${dir}`, 16, PLAYER_H, P => {
    const flip = dir === 'left', X = x => flip ? 15 - x : x;
    const px = (x, y, c) => P.px(X(x), y, c);
    if (dir === 'up') { if (tool === 'hoe') { for (let i = 0; i < 7; i++) px(2, 9 + i, PAL.wood); P.rect(1, 7, 3, 2, PAL.metal); P.rect(1, 9, 3, 1, PAL.metalDark); } else { P.rect(1, 14, 4, 3, PAL.metal); P.rect(1, 16, 4, 1, PAL.metalDark); } return; }
    if (tool === 'hoe') {   // resting on the shoulder, blade up behind the head
      for (let i = 0; i < 8; i++) { px(12 + Math.round(i * 0.25), 15 - i, PAL.wood); px(13 + Math.round(i * 0.25), 15 - i, PAL.woodDark); }
      P.rect(X(13) - (flip ? 3 : 0), 5, 4, 2, PAL.metal); P.rect(X(13) - (flip ? 3 : 0), 7, 4, 1, PAL.metalDark); px(14, 4, PAL.metalLight);
    } else {                // hanging from the hand at the hip
      px(13, 14, PAL.metalDark); P.rect(X(12) - (flip ? 3 : 0), 15, 4, 3, PAL.metal); P.rect(X(12) - (flip ? 3 : 0), 17, 4, 1, PAL.metalDark); px(flip ? 12 : 15, 16, PAL.metalLight); px(15, 14, PAL.metalDark);
    }
  });
}

// ---------- trees (16×32, base at the bottom) ----------
// Trees by season (Build 112): spring brighter, one in three in blossom; summer as ever; autumn orange, red or gold by
// variant; winter a dark canopy with snow lying on its top.
const TREE_LEAVES = [   // Build 568: the forest a step quieter, with the ground
  [['#5aa54a', '#3f8238', '#88c870'], ['#5faa4c', '#42883a', '#90cc76'], ['#55a052', '#3b7f40', '#82c478'], '#2b632c'],
  [['#4a9242', '#357432', '#74b864'], ['#509a46', '#3a7935', '#7abe68'], ['#468f4c', '#33743b', '#6fb470'], '#255626'],
  [['#d9822b', '#a85a1f', '#f0a64a'], ['#c0492e', '#8f3322', '#e06f4f'], ['#d9b23a', '#a8842a', '#f0cf5a'], '#5a3a1e'],
  [['#4f7a5a', '#3c6248', '#6e9a78'], ['#52785a', '#3e6049', '#719a7a'], ['#4a755a', '#395e47', '#6a9476'], '#2c4a36'],
];
export function treeSprite(variant, season = 1) {
  return sprite(`tree${variant}s${season}`, 20, 32, P => {
    const r = makeRng(500 + variant), T0 = TREE_LEAVES[season] || TREE_LEAVES[1];
    const [leaf, leafDark, leafLight] = T0[variant], deep = T0[3];
    // trunk and roots
    P.rect(8, 21, 4, 11, PAL.wood); P.rect(10, 21, 2, 11, PAL.woodDark); P.rect(6, 29, 2, 3, PAL.wood); P.rect(12, 30, 2, 2, PAL.woodDark); P.px(9, 24, PAL.woodLight);
    // canopy: soft layered blobs, shade below, light above, no hard outline
    const dx = r.int(-1, 1), dy = r.int(-1, 1);
    P.disc(10, 15 + dy, 8, deep);
    P.disc(10, 13 + dy, 8, leafDark); P.disc(5 + dx, 15 + dy, 4, leafDark); P.disc(15 + dx, 15 + dy, 4, leafDark);
    P.disc(10, 12 + dy, 7, leaf); P.disc(5 + dx, 14 + dy, 3, leaf); P.disc(15 + dx, 14 + dy, 3, leaf);
    P.disc(10 + dx, 7 + dy, 4, leaf);
    P.disc(8 + dx, 9 + dy, 4, leafLight); P.disc(11 + dx, 6 + dy, 2, leafLight);
    for (let i = 0; i < 10; i++) { const a = r() * Math.PI * 2, d = 3 + r() * 4; P.px(10 + Math.cos(a) * d, 13 + dy + Math.sin(a) * d * 0.8, r() < 0.5 ? leafDark : leaf); }
    for (let i = 0; i < 5; i++) P.px(r.int(5, 14), r.int(16, 20) + dy, deep);
    if (season === 0 && variant === 1) for (let i = 0; i < 9; i++) P.px(r.int(4, 16), r.int(3, 17) + dy, r.chance(0.6) ? '#f7c6d9' : '#ffffff');   // blossom
    if (season === 3 && P.ctx.getImageData) {   // snow lying along the top of the crown, two pixels deep, a third where it drifts
      const d = P.ctx.getImageData(0, 0, 20, 22).data, solid = (x, y) => d[(y * 20 + x) * 4 + 3] > 0;
      for (let x = 2; x < 19; x++) { let top = -1; for (let y = 0; y < 22 && top < 0; y++) if (solid(x, y)) top = y; if (top < 0) continue;
        P.px(x, top, '#ffffff'); P.px(x, top + 1, '#eef3f7'); if ((x * 5 + variant) % 4 === 0) P.px(x, top + 2, '#dde6ee'); }
      for (let i = 0; i < 4; i++) { const x = r.int(4, 15), y = r.int(9, 16); if (solid(x, y) && solid(x + 1, y)) { P.px(x, y, '#eef3f7'); P.px(x + 1, y, '#dde6ee'); } }   // a few clumps caught lower down
    }
  });
}
// ---------- the house (96×120: 6 tiles wide; a 6×3 footprint with the roof rising above it) ----------
// Build 622: xmas draws the Christmas look over the same house: snow on the roof, lights along the eave and the portico
// that step through their colours by frame, a wreath on the door
export function houseSprite(xmas = false, frame = 0) {
  return sprite(xmas ? `house-xmas${frame % 4}` : 'house', 96, 120, P => {
    const wall = '#e4cfa4', wallDark = '#c8b088', board = '#d6bf92', wallSide = '#b3996c', wallSideDark = '#9c8458';
    const stone = '#8d8a80', stoneDark = '#6c6962', stoneLight = '#a6a39a';
    const roof = '#b4503f', roofDark = '#8a3a30', roofLight = '#cd6c57', roofSide = '#742f27', trim = '#5a3a1e', trimLight = '#8c5a2b';
    const shutter = '#4f7f3f', shutterDark = '#3a5f2e', glass = '#9bd3ee', glassLight = '#cfeaf7';
    // side wall: a straight shaded strip (the depth cue), with a small window
    P.rect(84, 50, 8, 54, wallSide); P.rect(90, 50, 2, 54, wallSideDark); P.rect(84, 96, 8, 8, stoneDark); P.rect(84, 96, 8, 1, stone);
    P.rect(86, 60, 4, 8, trim); P.rect(87, 61, 2, 6, glass);
    // front wall: vertical boards
    P.rect(4, 48, 80, 56, wall);
    for (let x = 8; x < 84; x += 6) P.rect(x, 48, 1, 56, board);
    P.rect(4, 48, 80, 2, wallDark); P.rect(4, 48, 1, 56, wallDark); P.rect(83, 48, 1, 56, wallDark);
    // foundation
    P.rect(2, 96, 82, 8, stone); for (let x = 2; x < 84; x += 7) P.rect(x, 97, 3, 2, stoneDark); for (let x = 5; x < 84; x += 7) P.rect(x, 100, 3, 2, stoneLight);
    // main roof: front slope (trapezoid) with brick-pattern shingles, lighter near the ridge
    for (let y = 14; y <= 48; y++) {
      const t = (y - 14) / 34, inset = Math.round(18 * (1 - t));
      const row = Math.floor((y - 14) / 4), base = t < 0.3 ? roofLight : roof;
      for (let x = inset; x < 90 - inset; x++) { const shingleEdge = (y - 14) % 4 === 3, gap = ((x + (row % 2) * 3) % 6) === 0 && (y - 14) % 4 !== 3; P.px(x, y, shingleEdge ? roofDark : gap ? roofDark : base); }
    }
    // roof edge over the side wall
    P.rect(84, 44, 10, 4, roofDark);
    P.rect(18, 13, 54, 2, roofDark); P.rect(18, 12, 54, 1, '#d98a74');          // ridge cap
    P.rect(0, 48, 94, 3, trim); P.rect(0, 47, 94, 1, roofDark);                   // eave + shadow
    // chimney with smoke
    P.rect(62, 0, 10, 20, stone); P.rect(61, 0, 12, 3, stoneDark); P.rect(62, 3, 10, 1, stoneLight); P.rect(64, 0, 2, 2, '#2a2a2a'); P.px(68, 1, '#2a2a2a');
    // windows with shutters and flower boxes
    for (const wx of [12, 60]) {
      P.rect(wx - 5, 58, 4, 18, shutter); P.rect(wx + 19, 58, 4, 18, shutter); for (let y = 60; y < 76; y += 4) { P.rect(wx - 4, y, 2, 1, shutterDark); P.rect(wx + 20, y, 2, 1, shutterDark); }
      P.rect(wx - 1, 56, 20, 22, trim); P.rect(wx, 57, 18, 20, glass); P.rect(wx, 57, 8, 9, glassLight); P.rect(wx + 8, 57, 2, 20, trim); P.rect(wx, 66, 18, 2, trim);
      P.rect(wx - 2, 78, 22, 2, trimLight); P.rect(wx - 1, 80, 20, 4, trim); P.px(wx + 2, 77, '#e85a5a'); P.px(wx + 7, 77, '#f6c453'); P.px(wx + 12, 77, '#e85a5a'); P.px(wx + 16, 77, '#f1f1f1'); for (let x = wx - 1; x < wx + 19; x += 3) P.px(x + 1, 76, '#5fa14a');
    }
    // portico over the door: small gable awning on two posts
    for (let y = 0; y < 6; y++) P.rect(37 - y * 2 + 6, 58 + y, 14 + y * 4 - 12, 1, y === 5 ? roofDark : roof);
    P.rect(30, 64, 32, 3, trim); P.rect(30, 67, 32, 1, '#3a2512');
    P.rect(31, 68, 2, 36, trimLight); P.rect(59, 68, 2, 36, trimLight); P.rect(32, 68, 1, 36, trim); P.rect(60, 68, 1, 36, trim);
    // door with a little window, handle and a lantern
    P.rect(38, 70, 16, 34, trim); P.rect(40, 72, 12, 32, PAL.door); P.rect(42, 75, 8, 7, glass); P.rect(42, 75, 4, 3, glassLight); P.rect(45, 75, 1, 7, trim); P.px(50, 90, PAL.gold); P.px(50, 91, PAL.gold);
    P.rect(55, 80, 3, 4, '#2a2a2a'); P.rect(56, 81, 1, 2, PAL.gold); P.px(56, 79, trim);
    // porch floor and steps
    P.rect(28, 104, 36, 4, trimLight); P.rect(28, 108, 36, 1, trim);
    P.rect(34, 109, 24, 4, trimLight); P.rect(34, 113, 24, 1, trim); P.rect(32, 114, 28, 4, trimLight); P.rect(32, 118, 28, 2, trim);
    if (xmas) houseXmas(P, frame);
  });
}
function houseXmas(P, frame) {
  const snow = '#f4f7fb', snowLo = '#dfe7f0';
  for (let y = 14; y <= 23; y++) { const inset = Math.round(18 * (1 - (y - 14) / 34)); P.rect(inset, y, 90 - 2 * inset, 1, y >= 22 ? snowLo : snow); }   // snow over the top of the roof
  for (let x = 14; x < 76; x += 5) P.px(x + (x % 3), 24, snowLo);   // its ragged lower edge, within the roof
  P.rect(18, 12, 54, 2, snow); P.rect(0, 46, 94, 2, snow); P.rect(84, 43, 10, 2, snow); P.rect(61, 0, 12, 1, snow);   // the ridge, the eave, the side roof, the chimney top
  for (let y = 0; y < 3; y++) P.rect(37 - y * 2 + 6, 58 + y, 14 + y * 4 - 12, 1, y === 2 ? snowLo : snow); P.rect(30, 63, 32, 1, snow);   // the top of the portico's gable, and its beam
  P.rect(2, 51, 90, 1, '#2a2a2a'); for (let x = 4, i = 0; x < 92; x += 6, i++) { P.px(x, 52, bulb(i, frame)); P.px(x, 53, bulb(i, frame)); }   // the wire under the eave and its bulbs
  P.rect(31, 66, 30, 1, '#2a2a2a'); for (let x = 33, i = 1; x < 60; x += 6, i++) P.px(x, 67, bulb(i + 2, frame));   // along the portico
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const r = Math.sqrt(dx * dx + dy * dy); if (r >= 2.4 && r <= 4.3) P.px(46 + dx, 78 + dy, (dx + dy) % 3 === 0 ? '#4f9a3f' : '#2f6a2f'); }   // the wreath on the door
  P.px(43, 80, '#e23a3a'); P.px(49, 77, '#e23a3a'); P.px(45, 82, '#e23a3a'); P.rect(45, 73, 3, 2, '#e23a3a'); P.px(44, 75, '#b02020'); P.px(48, 75, '#b02020');   // berries and the bow
}

// ---------- objects ----------
// The compost bin (16×20): a slatted wooden box between two posts. 0 lid shut and empty; 1 lid propped open on a heap of
// scraps; 2 the heap has rotted dark and a sprout shows: ready.
export function compostSprite(level = 0) {
  return sprite(`compost${level}`, 16, 20, P => {
    P.rect(1, 8, 14, 12, PAL.woodDark);                                   // box
    P.rect(2, 9, 12, 10, PAL.wood);
    for (const y of [11, 14, 17]) P.rect(2, y, 12, 1, PAL.woodDark);     // gaps between slats
    for (const y of [9, 12, 15]) P.rect(3, y, 10, 1, PAL.woodLight);     // slat highlights
    P.rect(1, 7, 2, 13, PAL.woodDark); P.rect(13, 7, 2, 13, PAL.woodDark); P.px(1, 7, PAL.woodLight); P.px(13, 7, PAL.woodLight);   // posts
    P.rect(2, 19, 12, 1, '#4a3220');
    if (level === 0) { P.rect(0, 6, 16, 2, PAL.woodLight); P.rect(0, 8, 16, 1, PAL.woodDark); P.px(7, 5, PAL.woodDark); P.px(8, 5, PAL.woodDark); }   // lid shut, with a handle
    else {
      const heap = level === 2 ? '#3d2e1a' : '#6a5a3a', top = level === 2 ? '#5a4a2a' : '#8a7a4a';
      P.rect(3, 7, 10, 2, heap); P.rect(4, 6, 8, 1, top);                 // the heap showing above the rim
      if (level === 1) { P.px(5, 6, '#8bc34a'); P.px(8, 5, '#e8a23b'); P.px(10, 6, '#c9b07c'); P.px(7, 7, '#8bc34a'); }
      else { P.px(8, 5, '#8fd36a'); P.px(8, 4, '#8fd36a'); P.px(7, 3, '#8fd36a'); P.px(9, 3, '#8fd36a'); P.px(11, 7, '#c9b07c'); }   // sprout
      P.line(13, 6, 15, 0, PAL.woodLight); P.line(14, 6, 15, 1, PAL.woodDark); P.px(15, 0, PAL.woodDark);   // lid propped up on the right post
    }
  }, 'own');
}
// Fertiliser worked into a bed: a scatter of dark crumbs and a fleck of green, drawn over the soil under the plant.
// A fertilised bed is simply a shade lighter (worked compost), with no spots: a plain wash, a touch lighter at the top.
// Fertilised soil: dark crumbs of compost worked in, and a few bits of straw. No wash over the tile.
// A fertilised bed: dark crumbs worked in, and flecks in the colour of the bag's strongest stat so you can tell the beds apart.
export function fertOverlay(look = null) {
  const stat = look?.stat || null, stars = look?.stars || 0;
  return sprite(`fertOverlay:${stat}:${stars}`, 16, 16, P => {
    const dark = 'rgba(38,22,10,0.55)', fleck = stat ? STAT_COLOUR[stat][0] : 'rgba(240,222,160,0.6)';
    for (const [x, y] of [[2, 3], [9, 2], [13, 5], [5, 7], [11, 9], [1, 11], [7, 12], [14, 13], [4, 14]]) { P.rect(x, y, 2, 1, dark); P.px(x + 1, y + 1, dark); }
    for (const [x, y] of [[6, 2], [12, 7], [3, 9], [9, 14], [14, 1]]) P.px(x, y, fleck);
    for (let k = 0; k < stars; k++) P.px(2 + k * 5, 1, PAL.gold);
  });
}
// Pipe or line under a bed: a backfilled trench along its run (`mask`: 1 up, 2 right, 4 down, 8 left), lit along its
// top-left lip and shadowed on the bottom-right, the pipe showing through where the soil has settled (blue when the
// well feeds it). Where the run meets open ground (`surf` bits) it dives: a stub of pipe at the edge goes into a dark
// mouth with the dug soil heaped either side.
export function buriedSprite(mask = 0, surf = 0, kind = 'pipe', fed = false) {
  return sprite(`buried${mask}.${surf}.${kind}${fed ? 'f' : ''}`, 16, 16, P => {
    const fill = 'rgba(44,26,12,0.5)', lip = 'rgba(200,160,108,0.45)', shade = 'rgba(16,8,3,0.45)', mouth = 'rgba(8,4,2,0.9)', heap = 'rgba(228,192,138,0.85)';
    const line = kind === 'line', stub = line ? '#3b2314' : PAL.metal, stubEdge = line ? '#2a1810' : PAL.metalDark, core = line ? '#3b2314' : fed ? PAL.water : PAL.metal;
    const up = mask & 1, right = mask & 2, down = mask & 4, left = mask & 8;
    // the trench
    P.rect(6, 6, 5, 5, fill);
    if (up) P.rect(6, 0, 5, 6, fill); if (down) P.rect(6, 11, 5, 5, fill); if (left) P.rect(0, 6, 6, 5, fill); if (right) P.rect(11, 6, 5, 5, fill);
    // lips: lit on the left of a vertical run and the top of a horizontal one, shadow opposite; the joint closes the open sides
    if (up) { P.rect(6, 0, 1, 6, lip); P.rect(10, 0, 1, 6, shade); } if (down) { P.rect(6, 11, 1, 5, lip); P.rect(10, 11, 1, 5, shade); }
    if (left) { P.rect(0, 6, 6, 1, lip); P.rect(0, 10, 6, 1, shade); } if (right) { P.rect(11, 6, 5, 1, lip); P.rect(11, 10, 5, 1, shade); }
    if (!up) P.rect(6, 6, 5, 1, lip); if (!left) P.rect(6, 6, 1, 5, lip); if (!down) P.rect(6, 10, 5, 1, shade); if (!right) P.rect(10, 6, 1, 5, shade);
    // the pipe showing through, or the mouth where it dives
    const dive = dir => {   // drawn as if the run came in from the top, then turned to its side
      const R = (x, y, w, h, c) => { if (dir === 1) P.rect(x, y, w, h, c); else if (dir === 4) P.rect(x, 16 - y - h, w, h, c); else if (dir === 8) P.rect(y, x, h, w, c); else P.rect(16 - y - h, x, h, w, c); };
      R(6, 0, 5, 1, stubEdge); R(7, 0, 3, 1, stub); R(6, 1, 5, 1, stubEdge);                  // the last of the pipe and its elbow turning down
      R(3, 2, 2, 3, heap); R(12, 2, 2, 3, heap); R(3, 5, 2, 1, shade); R(12, 5, 2, 1, shade);   // the dug soil heaped either side
      R(5, 2, 7, 3, mouth);                                                                      // the hole
    };
    const glimpse = (x, y, w, h) => { P.rect(x, y, w, h, core); if (w > h) P.rect(x, y + h, w, 1, shade); else P.rect(x + w, y, 1, h, shade); };
    if (up) { if (surf & 1) dive(1); else glimpse(8, 2, 1, 2); }
    if (down) { if (surf & 4) dive(4); else glimpse(8, 12, 1, 2); }
    if (left) { if (surf & 8) dive(8); else glimpse(2, 8, 2, 1); }
    if (right) { if (surf & 2) dive(2); else glimpse(12, 8, 2, 1); }
    if (!mask) glimpse(8, 7, 1, 2);
  });
}
export function breederSprite(frame = 0) {
  return sprite(`breeder${frame}`, 16, 16, P => {
    P.rect(2, 8, 12, 7, PAL.metalDark); P.rect(3, 9, 10, 5, PAL.metal);
    P.disc(8, 6, 5, PAL.glass); P.disc(8, 6, 4, '#dff6fb'); P.rect(2, 8, 12, 1, PAL.metalLight);
    P.px(5, 11, frame ? '#8fd36a' : '#2d5a1f'); P.px(7, 11, frame ? '#f6c453' : '#6b5a2a'); P.px(9, 11, '#e86a6a');
    P.px(6, 4, '#8fd36a'); P.px(9, 5, '#c47fe6'); P.px(8, 3, frame ? '#f6c453' : '#dff6fb');
  }, 'own');
}
// Pipe: a grey line with arms to the neighbours in `mask` (1 up, 2 right, 4 down, 8 left), lit along the top, with a blue
// core when the well feeds it. A section with no arms is a stub with caps. Rects only, no spots.
export function pipeSprite(mask = 0, fed = false) {
  return sprite(`pipe${mask}${fed ? 'f' : ''}`, 16, 16, P => {
    const body = PAL.metal, edge = PAL.metalDark, lit = PAL.metalLight, core = fed ? PAL.water : null;
    const H = (x0, x1) => { P.rect(x0, 6, x1 - x0, 5, edge); P.rect(x0, 7, x1 - x0, 3, body); P.rect(x0, 7, x1 - x0, 1, lit); if (core) P.rect(x0, 8, x1 - x0, 1, core); };
    const V = (y0, y1) => { P.rect(6, y0, 5, y1 - y0, edge); P.rect(7, y0, 3, y1 - y0, body); P.rect(7, y0, 1, y1 - y0, lit); if (core) P.rect(8, y0, 1, y1 - y0, core); };
    if (mask & 8) H(0, 9); if (mask & 2) H(8, 16); if (mask & 1) V(0, 9); if (mask & 4) V(8, 16);
    P.rect(6, 6, 5, 5, edge); P.rect(7, 7, 3, 3, body); P.px(7, 7, lit); if (core) P.px(8, 8, core);   // the joint
    if (!mask) { P.rect(4, 6, 9, 5, edge); P.rect(5, 7, 7, 3, body); P.rect(5, 7, 7, 1, lit); if (core) P.rect(5, 8, 7, 1, core); P.rect(3, 5, 2, 7, edge); P.rect(12, 5, 2, 7, edge); }   // a loose stub with caps
    P.rect(5, 11, 7, 1, 'rgba(30,20,10,0.22)');   // shadow under the run
  });
}
// Sprinklers, lit from the top left, standing in their own shadow. Frames 1–2 wet the head. Level 0 (I): a short post
// with a round head. Level 1 (II): a taller post with a wide two-nozzle head. Level 2 (III): a tripod under a tall
// post and a big ringed head.
export function sprinklerSprite(level = 0, frame = 0) {
  return sprite(`sprinkler${level}_${frame}`, 16, 16, P => {
    P.rect(5, 12, 7, 2, 'rgba(30,20,10,0.28)'); P.rect(6, 11, 5, 1, 'rgba(30,20,10,0.2)');   // shadow on the ground
    if (level === 0) {
      P.rect(7, 8, 2, 5, PAL.metalDark); P.px(7, 8, PAL.metal); P.px(7, 9, PAL.metal);           // post
      P.rect(6, 5, 4, 3, PAL.metal); P.rect(7, 4, 2, 1, PAL.metal);                              // round head
      P.px(6, 5, PAL.metalLight); P.px(7, 4, PAL.metalLight); P.px(7, 5, PAL.metalLight);        // light from the top left
      P.px(9, 7, PAL.metalDark); P.px(9, 6, PAL.metalDark); P.px(8, 7, PAL.metalDark);           // shade on the right
      P.px(8, 3, PAL.outline);                                                                     // the nozzle
      if (frame) { P.px(7, 3, PAL.waterLight); P.px(9, 3, PAL.waterLight); P.px(8, 2, frame === 1 ? PAL.water : PAL.waterLight); P.px(5, 6, PAL.waterLight); P.px(10, 5, PAL.waterLight); }
    } else if (level === 1) {
      P.rect(7, 6, 2, 7, PAL.metalDark); P.rect(7, 6, 1, 7, PAL.metal);                          // a taller post
      P.rect(5, 3, 6, 3, PAL.metal); P.rect(6, 2, 4, 1, PAL.metal);                              // the wide head
      P.px(5, 3, PAL.metalLight); P.px(6, 2, PAL.metalLight); P.rect(6, 3, 2, 1, PAL.metalLight);
      P.rect(10, 4, 1, 2, PAL.metalDark); P.px(9, 5, PAL.metalDark);
      P.px(5, 1, PAL.outline); P.px(10, 1, PAL.outline);                                        // two nozzles
      if (frame) { P.px(4, 1, PAL.waterLight); P.px(11, 1, PAL.waterLight); P.px(5, 0, frame === 1 ? PAL.water : PAL.waterLight); P.px(10, 0, frame === 2 ? PAL.water : PAL.waterLight); P.px(3, 4, PAL.waterLight); P.px(12, 4, PAL.waterLight); }
    } else {
      P.line(7, 7, 4, 13, PAL.metalDark); P.line(8, 7, 11, 13, PAL.metalDark); P.rect(7, 5, 2, 8, PAL.metalDark); P.px(7, 5, PAL.metal); P.px(7, 6, PAL.metal);   // the tripod and post
      P.rect(4, 2, 8, 3, PAL.metal); P.rect(5, 1, 6, 1, PAL.metal); P.rect(5, 5, 6, 1, PAL.metalDark);   // the big head
      P.px(4, 2, PAL.metalLight); P.rect(5, 1, 3, 1, PAL.metalLight); P.px(5, 2, PAL.metalLight);
      P.rect(11, 3, 1, 2, PAL.metalDark); P.px(10, 4, PAL.metalDark);
      P.rect(4, 0, 8, 1, PAL.metalDark); P.px(4, 0, PAL.outline); P.px(8, 0, PAL.outline); P.px(11, 0, PAL.outline);   // the ring with its nozzles
      if (frame) { P.px(3, 0, PAL.waterLight); P.px(12, 0, PAL.waterLight); P.px(2, 3, PAL.waterLight); P.px(13, 3, PAL.waterLight); P.px(8, 0, frame === 1 ? PAL.water : PAL.waterLight); }
    }
  }, 'own');
}
// The spray: over the sprinkler's reach (R tiles each way), solid streams reaching every bed around it, no dots. More
// streams for a wider reach. The two frames are the head a half-turn apart, so it reads as turning.
export function spraySprite(R = 1, frame = 0) {
  const S = (2 * R + 1) * 16, n = 8 + (R - 1) * 4, L = R * 16 + 6;
  return sprite(`spray${R}_${frame}`, S, S, P => {
    const cx = S / 2, cy = S / 2 - 3;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (frame ? Math.PI / n : 0), len = i % 2 ? L - 3 : L;
      const ex = cx + Math.cos(a) * len, ey = cy + Math.sin(a) * len * 0.8 + 3;
      P.line(cx + Math.cos(a) * 4, cy + Math.sin(a) * 3, ex, ey, PAL.water);                 // the stream
      P.line(cx + Math.cos(a) * 4, cy + Math.sin(a) * 3, cx + Math.cos(a) * (len * 0.55), cy + Math.sin(a) * len * 0.44 + 1, PAL.waterLight);   // lit near the head
      P.line(ex - Math.cos(a) * 2, ey + 1, ex + Math.cos(a) * 1, ey + 2, 'rgba(79,143,207,0.6)');   // the stream lands and spreads
    }
  });
}
// Pumps, standing on a pipe. Level 0 the hand pump (16×16): a post with a lever and a spout, frames rock the lever.
// Level 1 the windmill (16×32): a tapered tower with four sails on a hub, frames turn the sails. Level 2 the engine
// (16×20): a boxed motor with a stack, frames puff. Frame 0 is standing still. Lines and rects only, no dots.
export function pumpSprite(level = 0, frame = 0) {
  return sprite(`pump${level}_${frame}`, 16, level === 1 ? 32 : level === 2 ? 20 : 16, P => {
    if (level === 0) {
      P.rect(5, 13, 7, 2, 'rgba(30,20,10,0.28)');
      P.rect(6, 6, 4, 8, PAL.metalDark); P.rect(7, 6, 1, 8, PAL.metal); P.px(7, 6, PAL.metalLight);   // the body
      P.rect(5, 5, 6, 1, PAL.metalLight);                                                        // its cap
      P.rect(10, 9, 3, 1, PAL.metalDark); P.px(12, 10, PAL.metalDark);                            // the spout
      const up = frame === 1; P.line(5, up ? 4 : 7, 1, up ? 1 : 10, PAL.woodDark); P.px(1, up ? 1 : 10, PAL.woodLight);   // the lever
      if (frame) { P.px(12, 11, PAL.waterLight); P.px(12, 12, PAL.water); }
    } else if (level === 1) {
      P.rect(4, 30, 9, 2, 'rgba(30,20,10,0.28)');
      P.rect(6, 12, 4, 18, PAL.woodDark); P.rect(7, 12, 1, 18, PAL.wood); P.px(7, 12, PAL.woodLight);   // the tower
      P.line(6, 12, 4, 29, PAL.woodDark); P.line(9, 12, 11, 29, PAL.woodDark); P.rect(4, 29, 8, 1, PAL.woodDark);   // its legs splay
      const hx = 8, hy = 9, a0 = frame === 1 ? 0 : frame === 2 ? Math.PI / 4 : Math.PI / 8;
      for (let i = 0; i < 4; i++) { const a = a0 + i * Math.PI / 2; P.line(hx, hy, hx + Math.cos(a) * 7, hy + Math.sin(a) * 7, PAL.wallDark); P.line(hx + Math.cos(a + 0.4) * 2, hy + Math.sin(a + 0.4) * 2, hx + Math.cos(a + 0.2) * 6, hy + Math.sin(a + 0.2) * 6, PAL.wall); }   // the sails
      P.rect(7, 8, 2, 2, PAL.metalDark); P.px(7, 8, PAL.metalLight);                                  // the hub
    } else {
      P.rect(2, 18, 13, 2, 'rgba(30,20,10,0.28)');
      P.rect(2, 9, 12, 9, PAL.metalDark); P.rect(3, 10, 10, 7, PAL.metal); P.rect(3, 10, 10, 1, PAL.metalLight);   // the block
      P.rect(4, 12, 3, 3, PAL.metalDark); P.px(5, 13, frame ? PAL.gold : PAL.metalLight);            // a gauge
      P.rect(9, 12, 3, 3, PAL.metalDark); P.rect(9, 12, 3, 1, PAL.metalLight);                        // the grille
      P.rect(11, 3, 2, 7, PAL.metalDark); P.px(11, 3, PAL.metal); P.rect(10, 2, 4, 1, PAL.metalDark);   // the stack
      P.rect(1, 15, 1, 3, PAL.woodDark); P.rect(14, 15, 1, 3, PAL.woodDark);                         // the skids
      if (frame) { const y = frame === 1 ? 0 : 1; P.px(12, y, 'rgba(120,120,130,0.8)'); P.px(13, y, 'rgba(120,120,130,0.5)'); }   // a puff
    }
  }, 'own');
}
// A tall sprite as a pocket icon: scaled to fit a 16×16 slot (the windmill is two tiles tall).
// Build 318: one drying tray on its own, seeds spread on it, for the catalogue (so it isn't the rack again)
export const trayIcon = () => sprite('tray-icon', 16, 16, P => {
  P.rect(1, 6, 14, 7, '#6b4423'); P.rect(2, 7, 12, 5, '#c8955a'); P.rect(2, 7, 12, 1, '#dcae74'); P.rect(1, 12, 14, 1, '#4a2e16'); P.rect(2, 13, 2, 1, '#4a2e16'); P.rect(12, 13, 2, 1, '#4a2e16');
  for (const [x, y, c] of [[3, 9, '#5a3a1e'], [5, 8, '#e8c07a'], [6, 10, '#5a3a1e'], [8, 9, '#e8c07a'], [9, 8, '#5a3a1e'], [10, 10, '#e8c07a'], [12, 9, '#5a3a1e'], [4, 11, '#e8c07a'], [11, 11, '#5a3a1e'], [7, 11, '#5a3a1e']]) P.px(x, y, c);
});
export const seedRackIcon = () => fitIcon('seedrack-icon', seedRackSprite(0));   // Build 195: another rack or bin, as a pocket icon
export const breedBenchIcon = () => fitIcon('breedbench-icon', benchSprite(0));   // Build 762
export const compostBinIcon = () => fitIcon('compostbin-icon', compostSprite(0));
export function fitIcon(key, img) {
  return sprite(`icon:${key}`, 16, 16, (P, ctx) => { const sc = 16 / img.height, w = Math.round(img.width * sc); ctx.imageSmoothingEnabled = false; ctx.drawImage(img, Math.round((16 - w) / 2), 0, w, 16); });
}
export const pumpIcon = (level = 0) => fitIcon(`pump${level}`, pumpSprite(level, 0));
export const stationIcon = kind =>   // a digit on a tiered machine (picker2) picks its tier
  kind === 'coverrail' ? fitIcon('coverrail', coverRailSprite(2)) : kind === 'desal' ? fitIcon('desal', desalSprite(true, 0)) : kind === 'cistern' ? fitIcon('cistern', cisternSprite(3, true)) : kind === 'splitter' ? splitterSprite() : kind === 'filter' ? filterSprite() : kind === 'gate' ? gateSprite() : kind === 'dcrate' ? fitIcon('dcrate', crateSprite(0, true)) : kind === 'bin' ? fitIcon('bin', crateSprite(0, true, 2)) : kind === 'truck' || kind === 'truck1' || kind === 'truck2' ? fitIcon('truck', truckSprite(0)) : /^generator\d?$/.test(kind) ? fitIcon(kind, generatorSprite(0, +kind.slice(9) || 0)) : /^picker\d?$/.test(kind) ? fitIcon(kind, pickerSprite(0, false, +kind.slice(6) || 0)) : /^planter\d?$/.test(kind) ? fitIcon(kind, planterSprite(0, false, +kind.slice(7) || 0)) : kind === 'fueltank' ? fitIcon('fueltank', fuelTankSprite(3)) : kind === 'pusher' ? fitIcon('pusher', pusherSprite(0)) : kind === 'hopper' ? fitIcon('hopper', hopperSprite(false)) : /^dryer\d?$/.test(kind) ? fitIcon(kind, dryerSprite(0, false, +kind.slice(5) || 0)) : /^belt\d?$/.test(kind) ? beltSprite(10, 1, 0, false, +kind.slice(4) || 0) : kind === 'solar' ? fitIcon('solar', solarSprite(2)) : kind === 'battery' ? fitIcon('battery', batterySprite(3)) : kind === 'cable' ? cableSprite(10, true) : lineSprite(10, false);
// Belt: a dark rubber band on a frame, 8 wide, running to each neighbour in `mask` (1 up, 2 right, 4 down, 8 left),
// drawn over pipe and line. `dir` is the way it carries (0 up, 1 right, 2 down, 3 left; -1 still): chevrons point
// that way and `frame` (0–3) slides them along. A still belt shows plain treads.
// A splitter (16×16) over a belt: a steel plate with a fork drawn on it, one way in and two out. A filter: the plate
// with a sieve in the middle, a brown dot on the side dried goods leave by and a green one for fresh (swap flips them).
const SIGN = '#eef0e2';
function plate(P) { P.rect(2, 2, 12, 12, PAL.metalDark); P.rect(3, 3, 10, 10, PAL.metal); P.rect(3, 3, 10, 1, PAL.metalLight); P.px(3, 12, PAL.metalDark); P.px(12, 12, PAL.metalDark); }
export function splitterSprite() {
  return sprite('splitter3', 16, 16, P => {
    plate(P);
    P.rect(7, 8, 2, 4, SIGN); P.rect(4, 7, 8, 1, SIGN);                                                  // the stem and the bar
    for (const [x, d] of [[3, 1], [12, -1]]) { P.px(x, 7, SIGN); P.px(x + d, 6, SIGN); P.px(x + d, 8, SIGN); P.px(x + 2 * d, 5, SIGN); P.px(x + 2 * d, 9, SIGN); }   // arrowheads
  }, 'own');
}
export function filterSprite() {   // Build 176: no side dots: each way is set in its panel
  return sprite('filter4', 16, 16, P => {
    plate(P);
    P.rect(5, 5, 6, 6, '#2c2d36');
    for (let i = 5; i <= 10; i += 2) { P.rect(i, 5, 1, 6, PAL.metalLight); P.rect(5, i, 6, 1, PAL.metalLight); }   // the sieve
  });
}
// Build 173: what a filter set to regrowing crops shows: a green loop with an arrowhead, round again (8×8)
export function regrowIcon() {
  return sprite('regrow1', 8, 8, P => {
    const g = '#5cb85c', d = '#2f6a22';
    P.rect(2, 1, 4, 1, g); P.rect(1, 2, 1, 4, g); P.rect(6, 2, 1, 3, g); P.rect(2, 6, 4, 1, g);   // the loop, open at the bottom right
    P.rect(5, 4, 3, 1, d); P.rect(6, 5, 1, 1, d);   // the arrowhead
  });
}
// Build 175: the seed gate only keeps: `keep` 0–2 lights 1–3 green lamps (1 in 4, 8, 16)
export function gateSprite(keep = 1) {
  return sprite(`gate2:${keep}`, 16, 16, P => {
    plate(P);
    P.rect(7, 5, 2, 8, '#2c2d36');                                   // the post
    P.rect(4, 7, 8, 2, SIGN); P.rect(4, 7, 1, 2, '#c9cbbd'); P.rect(11, 7, 1, 2, '#c9cbbd');   // the arm across
    for (let i = 0; i < 3; i++) P.rect(5 + i * 2, 11, 1, 1, i <= keep ? '#7fd06a' : PAL.metalDark);   // the tally
    P.rect(11, 4, 1, 3, '#2f6a22'); P.rect(9, 4, 2, 1, '#5cb85c'); P.rect(10, 3, 1, 1, '#5cb85c'); P.rect(12, 4, 2, 1, '#5cb85c'); P.rect(12, 3, 1, 1, '#9be06a');   // a sprout: it keeps some back for seed
  }, 'own');
}
export function beltSprite(mask = 0, dir = -1, frame = 0, still = false, tier = 0) {   // Build 183: `still` dims the arrows of a belt that isn't running; Build 217: tier II steel blue, III bronze and gold
  return sprite(`belt${mask}:${dir}:${frame}${still ? 's' : ''}${tier ? 't' + tier : ''}`, 16, 16, P => {
    const [frameC, band, tread, chevOn, chevOff] = [['#3a3a44', '#55566a', '#6c6e84', '#b9bdd0', '#878aa0'], ['#24344a', '#3f5f84', '#56789e', '#cfe6ff', '#8aa8c8'], ['#3b2a14', '#7a5a2a', '#957040', '#ffe27a', '#c9a227']][tier] || [], chev = still ? chevOff : chevOn;
    const H = (x0, x1) => { P.rect(x0, 4, x1 - x0, 8, frameC); P.rect(x0, 5, x1 - x0, 6, band); };
    const V = (y0, y1) => { P.rect(4, y0, 8, y1 - y0, frameC); P.rect(5, y0, 6, y1 - y0, band); };
    if (!mask) H(1, 15);
    if (mask & 8) H(0, 8); if (mask & 2) H(8, 16); if (mask & 1) V(0, 8); if (mask & 4) V(8, 16);
    P.rect(4, 4, 8, 8, frameC); P.rect(5, 5, 6, 6, band);
    if (dir < 0) {   // still: faint treads across the band
      if (mask & 10 || !mask) for (let x = 2; x < 16; x += 4) P.rect(x, 6, 1, 4, tread);
      if (mask & 5) for (let y = 2; y < 16; y += 4) P.rect(6, y, 4, 1, tread);
      return;
    }
    // chevrons pointing `dir`, two per tile, sliding with the frame; drawn in the band's own tiles only
    const inBand = (x, y) => x >= 5 && x < 11 && y >= 5 && y < 11 || (mask & 8 && y >= 5 && y < 11 && x < 5) || (mask & 2 && y >= 5 && y < 11 && x >= 11) || (mask & 1 && x >= 5 && x < 11 && y < 5) || (mask & 4 && x >= 5 && x < 11 && y >= 11) || (!mask && y >= 5 && y < 11);
    const rot = (x, y) => dir === 1 ? [x, y] : dir === 3 ? [15 - x, y] : dir === 2 ? [y, x] : [y, 15 - x];   // from "pointing right"
    for (let k = 0; k < 3; k++) {
      const x = ((frame * 2 + k * 6) % 18) - 2;
      for (const [px, py] of [[x, 6], [x + 1, 7], [x + 1, 8], [x, 9]]) { const [rx, ry] = rot(px, py); if (rx >= 0 && rx < 16 && ry >= 0 && ry < 16 && inBand(rx, ry)) P.px(rx, ry, chev); }
    }
  });
}
// Power line: a short post with a wire to each neighbour in `mask` (1 up, 2 right, 4 down, 8 left), low on the tile so
// it can share one with pipe; a spark on the post when powered. A section with no neighbours is a loose coil.
export function lineSprite(mask = 0, powered = false) {
  return sprite(`line${mask}${powered ? 'p' : ''}`, 16, 16, P => {
    const wire = '#3b2314';
    if (mask & 8) P.rect(0, 12, 8, 1, wire); if (mask & 2) P.rect(8, 12, 8, 1, wire);
    if (mask & 1) P.rect(8, 0, 1, 12, wire); if (mask & 4) P.rect(8, 12, 1, 4, wire);
    P.rect(6, 15, 4, 1, 'rgba(30,20,10,0.25)');
    P.rect(7, 10, 2, 5, PAL.woodDark); P.px(7, 10, PAL.woodLight);   // the post
    if (!mask) { P.rect(4, 12, 8, 1, wire); P.rect(4, 11, 1, 3, wire); P.rect(11, 11, 1, 3, wire); }
    if (powered) { P.px(8, 9, PAL.gold); P.px(7, 9, '#fff1b8'); }
  });
}
// Build 316: the animals are pixel maps too (see grid, with the weed)
// The hen (15×15), facing right: a round body, a small head with its comb, the tail fanned up behind. Frames: 0 standing,
// 1 mid-step, 2 pecking (head down at the ground). Looks: 0 white, 1 brown, 2 black with a green sheen.
export const HEN_LOOKS = 6;   // Build 337: and three rare ones, buff, blue and red, that turn up in chicks
const HEN_PAL = [{ o: '#6b5642', w: '#f7f2e8', h: '#ffffff', s: '#d9cdb6' }, { o: '#4e2c16', w: '#c47c3e', h: '#e0a066', s: '#97582a' }, { o: '#16141b', w: '#3b3746', h: '#5e7a6c', s: '#28252f' },
  { o: '#6b4a1c', w: '#e8b85a', h: '#f8dc94', s: '#bf8a34' }, { o: '#2e3440', w: '#8a97a8', h: '#bcc8d6', s: '#66727f' }, { o: '#3a140a', w: '#a8402a', h: '#d0684a', s: '#7a2a18' },
  { o: '#6e4608', w: '#f0bc2c', h: '#fff2a8', s: '#c88a14' }, { o: '#5e5070', w: '#e4daf0', h: '#ffffff', s: '#b8a8cc' }];   // Build 442: 6 the golden hen, 7 the silkie (by gift, not by look)
// Build 441: a chick's feathers come from both parents: mostly the one's, tinted toward the other's (look 'a-b-t', t in
// tenths), or now and then speckled with both ('a-b-ts'). A plain bird's look is just its number
export const birdKey = b => b?.gift ? (b.gift === 'gold' ? 6 : 7) : b?.tint ? `${b.look || 0}-${b.tint[0]}-${Math.round(b.tint[1] * 10)}${b.speck ? 's' : ''}` : (b?.look || 0);
const hexMix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const palMix = (A, B, t) => t ? Object.fromEntries(Object.keys(A).map(k => [k, hexMix(A[k], B[k], t)])) : { ...A };
const featherParts = look => { const m = /^(\d+)-(\d+)-(\d+)(s?)$/.exec(String(look)); return m ? { a: +m[1], b: +m[2], t: +m[3] / 10, speck: !!m[4] } : { a: +look || 0, b: +look || 0, t: 0, speck: false }; };
const featherPal = (list, look, t) => { const L = featherParts(look), A = list[L.a % list.length], B = list[L.b % list.length]; return { ...palMix(A, B, t ?? L.t), ...(L.speck && (B.w || B.y) ? { x: B.w || B.y, X: B.s || B.Y } : {}) }; };
const spot = (x, y) => y >= 7 && y % 3 === 1 && (x + (y % 6 === 1 ? 0 : 2)) % 4 === 0;   // a few single dots on the body (Build 443: far fewer, none on the head)
const speckle = (look, m) => !featherParts(look).speck ? m : m.map((r, y) => r.replace(/[ws]/g, (c, x) => spot(x, y) ? (c === 'w' ? 'x' : 'X') : c));   // spots of the other's colour, scattered
const HEN = [
  '.........rrr...',
  '........orRro..',
  '.......owwwwo..',
  '.......owwwewb.',
  '.oo....owwwwbB.',
  'ohwo..owwwwro..',
  'ohwwoowwwwwro..',
  'owhwwwwwwwwwo..',
  'owwhhwwwwwwwwo.',
  '.owwhhhwwwwwso.',
  '..owsswwwwssso.',
  '...oossssssoo..',
  '.....oooooo....',
];
const HEN_PECK = [   // Build 439: her head dipped forward to the ground (the old one, head at her feet, read as a tangle)
  '...............',
  '...............',
  '...............',
  '..........rrr..',
  '.oo.......orRro',
  'ohwo.....owwwwo',
  'ohwwooooowwwewb',
  'owhwwwwwwwwwwbB',
  'owwhhwwwwwwwro.',
  '.owwhhhwwwwwro.',
  '..owsswwwwssso.',
  '...oossssssoo..',
  '.....oooooo....',
];
// Build 428: more of a hen's day: wings up in a flap (3), sat low in the dust (4, no legs), a leg kicked back
// scratching (5, the standing body), and preening (6): her head turned back into her wing
const HEN_FLAP = [
  '.........rrr...',
  '........orRro..',
  '..oo...owwwwo..',
  '.ohho..owwwewb.',
  '.ohhhooowwwwbB.',
  '.ohhhhowwwwro..',
  '..ohhowwwwwro..',
  '.owwwwwwwwwwo..',
  'owwwwwwwwwwwwo.',
  '.owwwwwwwwwwso.',
  '..owsswwwwssso.',
  '...oossssssoo..',
  '.....oooooo....',
];
const HEN_PREEN = [
  '...............',
  '...............',
  '...............',
  '...............',
  '.oo...rr.......',
  'ohwo.orRo......',
  'ohwwowwweoo....',
  'owhwwwwwwwwo...',
  'owwhhwwwwwwwo..',
  '.owwhhhwwwwwso.',
  '..owsswwwwssso.',
  '...oossssssoo..',
  '.....oooooo....',
];
const crest = m => m.map(r => r.replace('.rrr.', 'occco').replace('orRro', 'cccCc')), SILKIE_PAL = pal => ({ ...pal, c: pal.h, C: pal.s, r: '#6a3050', R: '#4a2038' });   // Build 442: a silkie's pom-pom, and her mulberry face
// Build 443: a plump bird: the body below the neck puffed out a pixel all round (breast, back and belly), the head as it
// was. A pixel wider each side, so the sprite is two wider; the old way stretched the middle and read as long, not round
const fatten = (m, from) => { const W = Math.max(...m.map(r => r.length)) + 2, g = [...m.map(r => ('.' + r).padEnd(W, '.')), '.'.repeat(W)], at = (x, y) => g[y]?.[x] ?? '.', body = c => 'whsoxX'.includes(c), out = g.map(r => r.split(''));
  for (let y = from; y < g.length; y++) for (let x = 0; x < W; x++) if (at(x, y) === '.' && (body(at(x - 1, y)) || body(at(x + 1, y)) || (y > from && body(at(x, y - 1))))) out[y][x] = 'o';
  for (let y = from; y < g.length; y++) for (let x = 0; x < W; x++) if (at(x, y) === 'o' && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => (out[y + dy]?.[x + dx] ?? '.') !== '.')) out[y][x] = y >= g.length - 4 ? 's' : 'w';
  return out.map(r => r.join('')); };
const shifted = P => ({ px: (x, y, c) => P.px(x + 1, y, c), rect: (x, y, w, h, c) => P.rect(x + 1, y, w, h, c) });
const stood = m => [...m.slice(0, 10), ...m.slice(11)];   // Build 441: one belly row less, so a standing hen shows her legs
export function henSprite(look = 0, frame = 0, fat = false) {
  return sprite(`hen${look}:${frame}${fat ? 'f' : ''}`, fat ? 17 : 15, 15, P0 => {
    const pal = { ...featherPal(HEN_PAL, look), r: '#e0453a', R: '#b8312a', b: '#f2b33d', B: '#c98522', e: '#1b1511' }, P = fat ? shifted(P0) : P0, F = m => fat ? fatten(m, 7) : m;   // Build 443: fat, plump
    P.rect(3, 13, 9, 2, 'rgba(30,20,10,0.25)');
    const L = '#e8a33a', D = '#c98522'; if (frame === 4) { grid(P0, F([...(fat ? [''] : ['', '']), ...(look === 7 ? crest(HEN) : speckle(look, HEN))]), look === 7 ? SILKIE_PAL(pal) : pal); return; }   // Build 428: sat in the dust, legs tucked under
    if (frame === 1) { P.rect(6, 12, 1, 2, D); P.px(5, 14, L); P.px(4, 14, L); P.px(9, 12, L); P.px(10, 13, L); P.px(11, 13, L); } else if (frame === 5) { P.px(6, 12, D); P.px(5, 13, L); P.px(4, 13, L); P.px(3, 13, L); P.rect(9, 12, 1, 2, L); P.rect(9, 14, 2, 1, L); } else { P.rect(6, 12, 1, 2, D); P.rect(5, 14, 2, 1, L); P.rect(9, 12, 1, 2, L); P.rect(9, 14, 2, 1, L); }
    grid(P0, F((look === 7 ? crest : m => m)(speckle(look, stood(frame === 2 ? HEN_PECK : frame === 3 ? HEN_FLAP : frame === 6 ? HEN_PREEN : HEN)))), look === 7 ? SILKIE_PAL(pal) : pal);   // Build 442: the silkie's fluffy crest where the comb is, her face dark
    if (look === 6 && frame !== 2 && frame !== 6) { P.px(4, 7, '#ffffff'); P.px(9, 4, '#ffffff'); }   // and the golden hen's glints   // Build 441: stood up on her legs, the belly a row higher (sat low she read as sitting)
  }, 'own');
}
// Build 332: the rooster (15×16), upright, a tall comb and wattles, his sickle tail arched over his back (dark with a green
// sheen on the brown and black birds, white on the white), and a chick (9×8), a round yellow ball with a dot of an eye
const ROOSTER = [
  '.tt......r.r...',
  'tTTt....rrrrr..',
  't.tTt...orRro..',
  '...tTt.owwwwo..',
  '..ttTt.owwwewb.',
  '.tTtTo.owwwwbB.',
  '.tTTowwwwwwro..',
  '..tTwwwwwwwRo..',
  '.owTwhwwwwwwo..',
  'owwwhhwwwwwwwo.',
  '.owwhhhwwwwwso.',
  '..owsswwwwssso.',
  '...oossssssoo..',
  '.....oooooo....',
];
const ROOSTER_TAIL = [{ t: '#d9cdb6', T: '#ffffff' }, { t: '#1f2b25', T: '#3f6b52' }, { t: '#121016', T: '#4f7a62' }, { t: '#8a5a1c', T: '#d89a3a' }, { t: '#2e3440', T: '#5a6a80' }, { t: '#1f2b25', T: '#3f6b52' }, { t: '#c88a14', T: '#f0bc2c' }, { t: '#c8bed6', T: '#ffffff' }];
export function roosterSprite(look = 0, frame = 0, fat = false) {
  return sprite(`rooster${look}:${frame}${fat ? 'f' : ''}`, fat ? 17 : 15, 16, P0 => { const P = fat ? shifted(P0) : P0;   // Build 443: fat, plump
    const pal = { ...featherPal(HEN_PAL, look), ...featherPal(ROOSTER_TAIL, look, featherParts(look).speck ? 0.3 : null), r: '#e0453a', R: '#b8312a', b: '#f2b33d', B: '#c98522', e: '#1b1511' };
    P.rect(3, 14, 9, 2, 'rgba(30,20,10,0.25)');
    const L = '#e8a33a'; if (frame === 1) { P.px(5, 14, L); P.rect(4, 15, 2, 1, L); P.px(8, 14, L); P.rect(9, 14, 1, 1, L); P.px(10, 14, L); } else { P.px(6, 14, L); P.rect(5, 15, 2, 1, L); P.px(8, 14, L); P.rect(8, 15, 2, 1, L); }
    const m = speckle(look, frame === 3 ? ROOSTER.map((row, y) => y === 3 ? row.slice(0, 12) + 'ob.' : y === 4 ? row.slice(0, 13) + '..' : row) : ROOSTER); grid(P0, fat ? fatten(m, 8) : m, pal);   // Build 428: 3, crowing: his beak open
  }, 'own');
}
const CHICK = ['...ooo...', '..oyyyo..', '..oyyeob.', '.ooyyyoB.', 'oyyyyyyo.', 'oYyyyyYo.', '.oYYYYo..', '..L..L...'];
const CHICK_PAL = [{ o: '#9a7414', y: '#ffe066', Y: '#f2c23a' }, { o: '#6b4a1c', y: '#d9a066', Y: '#b07a44' }, { o: '#16141b', y: '#4a4656', Y: '#2e2b36' }, { o: '#8a6418', y: '#ffd27a', Y: '#e8b04a' }, { o: '#2e3440', y: '#a8b4c2', Y: '#7e8a98' }, { o: '#4a1a0c', y: '#d98a5a', Y: '#b0603a' }, { o: '#7a4a00', y: '#ffc21a', Y: '#e08a10' }, { o: '#6a6276', y: '#eee8f4', Y: '#c8bed6' }];   // Build 337: a chick shows the feathers it will have
export const chickSprite = (frame = 0, look = 0) => sprite(`chick${frame}:${look}`, 9, 9, P => { P.rect(1, 7, 7, 2, 'rgba(30,20,10,0.25)'); grid(P, frame === 1 ? CHICK.map((r, i) => i === 7 ? '...L.L...' : r) : CHICK, { ...featherPal(CHICK_PAL, look, featherParts(look).speck ? 0.4 : null), e: '#1b1511', b: '#f29b3d', B: '#c47522', L: '#e8a33a' }); });
export const roosterIcon = (look = 1) => sprite(`rooster-icon${look}`, 16, 16, (P, ctx) => ctx.drawImage(roosterSprite(look, 0), 0, 0));
// crated birds, for the butcher: a slatted crate, two heads looking out between the slats
// Build 369: a crate of birds (16×16): a slatted wooden crate, a head poking out over the rim for each bird in it (up to
// four), each in its own feathers, a rooster with his bigger comb; the birds' bodies show between the slats
const BIRD_HEAD = ['.rr.', 'owwo', 'oweb', '.ww.'], ROOSTER_HEAD = ['rrr.', 'rwwo', 'oweb', '.ww.'];
export function birdCrateSprite(birds = [{ look: 1 }, { look: 0 }]) {
  const list = birds.slice(0, 4), key = list.map(b => `${birdKey(b)}${b.sex === 'rooster' ? 'r' : ''}`).join(',');
  return sprite(`bird-crate2:${key}`, 16, 16, P => {
    const W = '#c99a5b', Wl = '#9c6f38', D = '#5a3a1c', hi = '#e0b878';
    list.forEach((b, i) => { const p = featherPal(HEN_PAL, birdKey(b)); grid(P, b.sex === 'rooster' ? ROOSTER_HEAD : BIRD_HEAD, { o: p.o, w: p.w, r: '#e0453a', e: '#1b1511', b: '#f2b33d' }, [1, 6, 11, 3][i], i === 3 ? 0 : 2); });
    P.rect(0, 6, 16, 10, D); P.rect(1, 7, 14, 8, W); P.rect(1, 7, 14, 1, hi);   // the crate
    list.forEach((b, i) => { const p = featherPal(HEN_PAL, birdKey(b)); P.rect([2, 7, 12, 4][i], 9, 2, 1, p.w); P.rect([2, 7, 12, 4][i], 12, 2, 1, p.s); });   // feathers between the slats
    for (const y of [8, 11, 14]) P.rect(1, y, 14, 1, Wl); for (const x of [5, 10]) P.rect(x, 7, 1, 8, Wl);
  });
}
export const birdCrateIcon = () => birdCrateSprite();
// Build 336: a fence (16×16), a post with rails out to each neighbour that is a fence or a gate (mask: 1 N, 2 E, 4 S, 8 W),
// and a gate: two posts and a plank leaf with a brace across, standing open while someone is in it
const FW = { o: '#4a2c16', w: '#9c6b3c', l: '#c9955c', d: '#6e4524' };
export function fenceSprite(mask = 0) {
  return sprite(`fence${mask}`, 16, 16, P => {
    const rail = (x, y, w, h) => { P.rect(x, y, w, h, FW.w); P.rect(x, y, w, 1, FW.l); P.rect(x, y + h, w, 1, 'rgba(30,20,10,0.25)'); };
    if (mask & 1) { P.rect(7, 0, 2, 6, FW.d); P.px(7, 0, FW.w); }
    if (mask & 4) { P.rect(7, 13, 2, 3, FW.d); }
    if (mask & 8) { rail(0, 6, 8, 2); rail(0, 10, 8, 2); }
    if (mask & 2) { rail(8, 6, 8, 2); rail(8, 10, 8, 2); }
    P.rect(6, 14, 4, 1, 'rgba(30,20,10,0.3)'); P.rect(6, 3, 4, 11, FW.o); P.rect(7, 4, 2, 9, FW.w); P.rect(7, 4, 1, 9, FW.l); P.rect(6, 3, 4, 1, FW.d);   // the post
  });
}
export function fenceGateSprite(across = true, open = false) {
  return sprite(`fgate${across ? 1 : 0}${open ? 1 : 0}`, 16, 16, P => {
    const post = (x, y) => { P.rect(x, y, 3, 11, FW.o); P.rect(x + 1, y + 1, 1, 9, FW.l); };
    if (across) { post(0, 3); post(13, 3); if (open) { P.rect(3, 4, 2, 9, FW.d); P.rect(3, 4, 1, 9, FW.l); P.px(4, 3, '#c9c4b8'); }
      else { P.rect(3, 5, 10, 2, FW.w); P.rect(3, 10, 10, 2, FW.w); P.rect(3, 5, 10, 1, FW.l); for (let k = 0; k < 6; k++) P.rect(4 + k * 1.6 | 0, 10 - k, 2, 1, FW.d); P.rect(3, 5, 1, 7, FW.o); P.rect(12, 5, 1, 7, FW.o); P.px(12, 7, '#c9c4b8'); } }
    else { post(6, 0); if (!open) { P.rect(7, 3, 2, 11, FW.w); P.rect(7, 3, 1, 11, FW.l); P.rect(6, 8, 4, 1, FW.d); } P.rect(6, 13, 4, 3, FW.o); P.rect(7, 13, 2, 2, FW.l); }
  });
}
export const fenceIcon = () => sprite('fence-icon', 16, 16, (P, ctx) => { ctx.drawImage(fenceSprite(10), 0, 0); });
export const fenceGateIcon = () => sprite('fgate-icon', 16, 16, (P, ctx) => { ctx.drawImage(fenceGateSprite(true, false), 0, 0); });
// The coop (16×24): a plank henhouse on short legs under a red roof, its door with a ramp down to the grass, a nest box
// on its side that shows eggs when there are some, and a trough in front: `feed` 0 empty, 1 some grain, 2 full.
// Build 360: cattle (26×17, facing right; a calf drawn smaller on the same canvas). Frames: 0 standing, 1 mid-step,
// 2 grazing (head down at the grass). Coats: black and white, brown, red, and three rare ones (silver, cream, ginger).
// Letters: o outline, w coat, s its shade, p patches, h horn, e eye, m muzzle, n nostril, u udder, k hoof and tail, r ring.
export const COW_LOOKS = 6;
const COW_PAL = [{ o: '#2b2420', w: '#f4f0e6', s: '#c9c1b0', p: '#2f2a28', k: '#3a2e26' }, { o: '#2a170c', w: '#9a6236', s: '#74461f', p: '#f1e6d2', k: '#2a1a10' }, { o: '#2a120b', w: '#a8452c', s: '#7e2f1c', p: '#f1e6d2', k: '#2a1a10' },
  { o: '#25272c', w: '#c3c6cc', s: '#9a9ea8', p: '#7d828d', k: '#2c2e33' }, { o: '#3a2c1a', w: '#ecdcb6', s: '#c9b68c', p: '#ecdcb6', k: '#3a2c1a' }, { o: '#2e160a', w: '#c8692a', s: '#9b4c1a', p: '#e08a45', k: '#2e160a' }];
const COW_MAP = [
  ['.....................o....', '...........o........oho...', '.....oooooowooooooooohwoo.', '....oppppwwwwwwwpppppwwwwo', '..oowppppwwwwwwwwpwwwwwewo', '..owwppppwwwwwwwwwwwwwwmwo', '.oswwwwwwwwwppppwwwwwwmmmo', '.osswwwwwwwwppppwwwssommno', '.oossswwwpppwwwwwssso.ooo.', 'okkoosssssssssssssoo......', 'okoossowwsuuusssowwo......', '.o.ossowwooooossowwo......', '...ossowwo...ossowwo......', '...ossowwo...ossowwo......', '...okkokko...okkokko......', '....oo.oo.....oo.oo.......', '..........................'],
  ['.....................o....', '...........o........oho...', '.....oooooowooooooooohwoo.', '....oppppwwwwwwwpppppwwwwo', '..oowppppwwwwwwwwpwwwwwewo', '..owwppppwwwwwwwwwwwwwwmwo', '.oswwwwwwwwwppppwwwwwwmmmo', '.osswwwwwwwwppppwwwssommno', '.oossswwwpppwwwwwssso.ooo.', 'okkoosssssssssssssoo......', 'oko.oswwosuuussooowwo.....', '.o..oswwooooosso.owwo.....', '....oswwo...osso.owwo.....', '....oswwo...osso.owwo.....', '....okkko...okko.okko.....', '.....ooo.....oo...oo......', '..........................'],
  ['..........................', '...........o..............', '.....oooooowoooooo........', '....oppppwwwwwwwppo.......', '..oowppppwwwwwwwwpwo......', '..owwppppwwwwwwwwwwwo.....', '.oswwwwwwwwwppppwwwwso....', '.osswwwwwwwwppppwwwwwo....', '.oossswwwpppwwwwwsswwwoo..', 'okkoosssssssssssssooppwwo.', 'okoossowwsuuusssowwowwewo.', '.o.ossowwooooossowwowwmmmo', '...ossowwo...ossowwoowmmmo', '...ossowwo...ossowwo.oooo.', '...okkokko...okkokko......', '....oo.oo.....oo.oo.......', '..........................'],
];
const BULL_MAP = [
  ['...................ohoo...', '...........o.ooooooohhho..', '.....oooooowowwwwwwoohhoo.', '....oppppwwwwwwwpppppwwwwo', '..oowppppwwwwwwwwpwwwwwewo', '..owwppppwwwwwwwwwwwwwwmwo', '.oswwwwwwwwwppppwwwwwwmmmo', '.osswwwwwwwwppppwwwssommro', '.oossswwwpppwwwwwssso.ooro', 'okkoosssssssssssssoo....o.', 'okoossowwsssssssowwo......', '.o.ossowwooooossowwo......', '...ossowwo...ossowwo......', '...ossowwo...ossowwo......', '...okkokko...okkokko......', '....oo.oo.....oo.oo.......', '..........................'],
  ['...................ohoo...', '...........o.ooooooohhho..', '.....oooooowowwwwwwoohhoo.', '....oppppwwwwwwwpppppwwwwo', '..oowppppwwwwwwwwpwwwwwewo', '..owwppppwwwwwwwwwwwwwwmwo', '.oswwwwwwwwwppppwwwwwwmmmo', '.osswwwwwwwwppppwwwssommro', '.oossswwwpppwwwwwssso.ooro', 'okkoosssssssssssssoo....o.', 'oko.oswwossssssooowwo.....', '.o..oswwooooosso.owwo.....', '....oswwo...osso.owwo.....', '....oswwo...osso.owwo.....', '....okkko...okko.okko.....', '.....ooo.....oo...oo......', '..........................'],
  ['..........................', '...........o.oooooo.......', '.....oooooowowwwwwwo......', '....oppppwwwwwwwpppo......', '..oowppppwwwwwwwwpwo......', '..owwppppwwwwwwwwwwwo.....', '.oswwwwwwwwwppppwwwwso....', '.osswwwwwwwwppppwwwwwo....', '.oossswwwpppwwwwwsswwwoo..', 'okkoosssssssssssssooppwwo.', 'okoossowwsssssssowwowwewo.', '.o.ossowwooooossowwowwmmmo', '...ossowwo...ossowwoowmmmo', '...ossowwo...ossowwo.oooo.', '...okkokko...okkokko......', '....oo.oo.....oo.oo.......', '..........................'],
];
// Build 439: the calf's head redrawn: in line with its back, the muzzle inside the face (it jutted like a bill)
const CALF_MAP = [
  ['..........................', '..........................', '..........................', '..........................', '..........................', '...............oo..oo.....', '.........oooooowwoowwo....', '.......oowwwwwwwwwwwwo....', '......owppwwwwwwwwwwewo...', '.....owwppwwwwwwwwwwwmo...', '.....oswwwwwpppwwwsommo...', '....okosswwwwwssso.ooo....', '.....osowsssssowo.........', '.....osowoooosowo.........', '.....osowo..osowo.........', '.....okoko..okoko.........', '......o.o....o.o..........'],
  ['..........................', '..........................', '..........................', '..........................', '..........................', '...............oo..oo.....', '.........oooooowwoowwo....', '.......oowwwwwwwwwwwwo....', '......owppwwwwwwwwwwewo...', '.....owwppwwwwwwwwwwwmo...', '.....oswwwwwpppwwwsommo...', '....okosswwwwwssso.ooo....', '.....oowosssssoowo........', '......owooooso.owo........', '......owo..oso.owo........', '......oko..oko.oko........', '.......o....o...o.........'],
];
// Build 428: a cow lying down to chew (3: her body sunk onto folded legs) and swishing her tail (4: the tuft flicked out)
const COW_W = 26, padRow = r => (r + '.'.repeat(COW_W)).slice(0, COW_W);
const lieMap = (m, body = 11) => { const legs = m.slice(body, body + 4), hooves = padRow(legs[legs.length - 1] || '').replace(/[^.]/g, c => c === 'o' ? 'o' : 'k'); return [...Array(4).fill('.'.repeat(COW_W)), ...m.slice(0, body), hooves, '.'.repeat(COW_W)].map(padRow).slice(0, 17); };
const swishMap = m => m.map((row, y) => y === 7 ? 'k' + row.slice(1) : y === 8 ? 'ko' + row.slice(2) : y === 9 ? '.o' + row.slice(2) : y === 10 || y === 11 ? '..' + row.slice(2) : row);
export function cowSprite(look = 0, frame = 0, kind = 'cow') {
  const base = kind === 'calf' ? CALF_MAP : kind === 'bull' ? BULL_MAP : COW_MAP, map = frame === 3 ? lieMap(base[0], kind === 'calf' ? 12 : 11) : frame === 4 && kind !== 'calf' ? swishMap(base[0]) : kind === 'calf' ? CALF_MAP[frame % 2] : base[frame % 3];
  return sprite(`cow${kind}${look}:${frame}`, 26, 17, P => {
    P.rect(4, 15, 18, 2, 'rgba(30,20,10,0.22)');
    grid(P, map, { ...COW_PAL[look % COW_LOOKS], h: '#efe3c8', e: '#151012', m: '#e7a3a3', n: '#9c5b5b', u: '#e7a3a3', r: '#e2b23c' });
  });
}
// Build 360: the barn (20×28 on its tile, a little wider than it): red boards, white trim, a gambrel roof, the hayloft
// door and the big cross-braced doors; `milk` shows a churn by the door, `feed` grain in the trough
export function barnSprite(milk = 0, feed = 0) {
  return sprite(`barn${milk ? 1 : 0}${feed ? 1 : 0}`, 20, 28, P => {
    const red = '#a8382c', redHi = '#c4513f', redLo = '#7e2a20', trim = '#efe6d6', trimLo = '#c9bda8', roof = '#4a3a36', roofHi = '#6a5650', dark = '#2a1d18';
    P.rect(0, 26, 20, 2, 'rgba(30,20,10,0.28)');
    P.rect(1, 12, 18, 15, red); for (let x = 2; x < 19; x += 3) P.rect(x, 12, 1, 15, redLo); P.rect(1, 12, 1, 15, redHi);   // the boards
    P.rect(0, 9, 20, 3, roof); P.rect(2, 5, 16, 4, roof); P.rect(5, 2, 10, 3, roof); P.rect(7, 1, 6, 1, roof);   // the gambrel roof
    P.rect(2, 5, 16, 1, roofHi); P.rect(5, 2, 10, 1, roofHi); P.rect(0, 9, 20, 1, roofHi);
    P.rect(1, 12, 18, 1, trim); P.rect(8, 6, 4, 4, trim); P.rect(9, 7, 2, 3, dark); P.px(9, 7, '#4a3328');   // the hayloft
    P.rect(4, 17, 12, 10, trim); P.rect(5, 18, 10, 9, red); P.rect(9, 18, 1, 9, trim); P.rect(10, 18, 1, 9, trimLo);   // the doors
    for (let i = 0; i < 9; i++) { P.px(5 + Math.floor(i * 4 / 8), 18 + i, trim); P.px(8 - Math.floor(i * 3 / 8), 18 + i, trim); P.px(11 + Math.floor(i * 3 / 8), 18 + i, trim); P.px(14 - Math.floor(i * 4 / 8), 18 + i, trim); }
    if (feed) { P.rect(15, 24, 5, 3, '#7a5530'); P.rect(16, 24, 3, 1, '#e8c66a'); }   // the trough by the wall, grain in it
    if (milk) { P.rect(1, 22, 3, 5, '#b9c0c8'); P.rect(1, 22, 3, 1, '#e3e8ee'); P.rect(2, 21, 1, 1, '#8a929c'); }   // a churn by the door
  });
}
// Build 467: the barn on four tiles (2×2): 34×46, the same red barn grown up: a gambrel roof with a vane, the hayloft door,
// two windows, big braced doors on a stone footing, the trough and the churn by the wall
export function bigBarnSprite(milk = 0, feed = 0) {
  return sprite(`bbarn${milk ? 1 : 0}${feed ? 1 : 0}`, 34, 46, P => {
    const red = '#a8382c', redHi = '#c4513f', redLo = '#7e2a20', trim = '#efe6d6', trimLo = '#c9bda8', roof = '#4a3a36', roofHi = '#6a5650', roofLo = '#3a2c28', dark = '#2a1d18', stone = '#8a8478', stoneLo = '#6a655c';
    P.rect(0, 44, 34, 2, 'rgba(30,20,10,0.28)');
    P.rect(2, 22, 30, 20, red); for (let x = 4; x < 32; x += 3) P.rect(x, 22, 1, 20, redLo); P.rect(2, 22, 1, 20, redHi);   // the boards
    P.rect(1, 41, 32, 3, stone); for (let x = 2; x < 32; x += 4) P.rect(x, 42, 1, 2, stoneLo); P.rect(1, 41, 32, 1, '#a49e90');   // the footing
    P.rect(0, 18, 34, 4, roof); P.rect(3, 11, 28, 7, roof); P.rect(8, 6, 18, 5, roof); P.rect(12, 4, 10, 2, roof);   // the gambrel roof
    P.rect(0, 18, 34, 1, roofHi); P.rect(3, 11, 28, 1, roofHi); P.rect(8, 6, 18, 1, roofHi); P.rect(12, 4, 10, 1, roofHi); P.rect(0, 21, 34, 1, roofLo);
    for (let x = 5; x < 30; x += 4) P.rect(x, 13, 1, 4, roofLo); for (let x = 2; x < 33; x += 4) P.rect(x, 19, 1, 2, roofLo);   // the shingles' lines
    P.rect(16, 1, 2, 3, dark); P.rect(13, 1, 8, 1, dark); P.px(21, 0, dark); P.rect(19, 0, 2, 1, '#c99a4a');   // the vane
    P.rect(2, 22, 30, 1, trim); P.rect(13, 10, 8, 8, trim); P.rect(14, 11, 6, 7, dark); P.rect(14, 11, 6, 1, '#4a3328'); P.px(15, 16, '#d9b35a'); P.px(18, 15, '#d9b35a');   // the hayloft, a wisp of hay
    for (const wx of [5, 25]) { P.rect(wx, 25, 5, 5, trim); P.rect(wx + 1, 26, 3, 3, '#3a4a5a'); P.px(wx + 1, 26, '#6a8aa8'); P.rect(wx + 2, 26, 1, 3, trim); }   // the windows
    P.rect(10, 26, 14, 15, trim); P.rect(11, 27, 12, 14, red); P.rect(16, 27, 1, 14, trim); P.rect(17, 27, 1, 14, trimLo);   // the doors
    for (let i = 0; i < 14; i++) { const a = Math.floor(i * 4 / 13); P.px(11 + a, 27 + i, trim); P.px(15 - a, 27 + i, trim); P.px(18 + a, 27 + i, trim); P.px(22 - a, 27 + i, trim); }
    P.rect(11, 33, 12, 1, trim); P.px(15, 34, '#c9a24a'); P.px(18, 34, '#c9a24a');   // the cross rail, the handles
    if (feed) { P.rect(25, 37, 8, 4, '#7a5530'); P.rect(26, 37, 6, 1, '#e8c66a'); P.px(27, 38, '#d9b35a'); P.rect(25, 40, 8, 1, '#5a3a1e'); }   // the trough by the wall, grain in it
    if (milk) { for (const cx of [2, 6]) { P.rect(cx, 34, 3, 7, '#b9c0c8'); P.rect(cx, 34, 3, 1, '#e3e8ee'); P.rect(cx + 1, 33, 1, 1, '#8a929c'); P.rect(cx + 2, 35, 1, 5, '#8a929c'); } }   // churns by the door
  });
}
// Build 477: horses, facing right (28×18 from 482; 32×24 and the foal 20×18 from 503, see HORSE_MAP).
// Letters: o outline, w coat, s its shade, m mane and tail, e eye, n nostril, k hoof, b blaze.
export const HORSE_LOOKS = 6;
const HORSE_PAL = [{ o: '#2a1a10', w: '#8a5a32', s: '#6a4222', m: '#3d2616', k: '#2a1a10', b: '#f2ebdc' },   /* Build 510: the bay's mane a shade off the outline, so the tail shows */ { o: '#2e170c', w: '#b0602c', s: '#8a4820', m: '#7a3a16', k: '#2e170c', b: '#f2ebdc' }, { o: '#2b2d33', w: '#d2d4d8', s: '#a9acb3', m: '#5a5d66', k: '#2b2d33', b: '#ffffff' },
  { o: '#141216', w: '#2e2a30', s: '#1e1a20', m: '#120f12', k: '#141216', b: '#e6e0e8' }, { o: '#3a2a12', w: '#d8aa52', s: '#b08436', m: '#f1e2b2', k: '#3a2a12', b: '#f8f2e0' }, { o: '#2e2210', w: '#c4a06a', s: '#9c7c4c', m: '#3a2a16', k: '#2e2210', b: '#f2ebdc' }];
// Build 510: the horse again (32×26), Cillian: the head's shape, the tail, the legs. The barrel, rump and chest are
// generated; the head and neck, the tail and the legs are drawn by hand and pasted on (scratchpad horsegen3.py): a long
// head in profile with the squared muzzle and the jaw back to the throat, the neck arched with the mane along it, a full
// tail curving out and down to a flick, legs that narrow to the fetlock and flare into the hoof, the far pair thin in
// shade. Four frames: standing (0), a step (1), grazing (2), the other step (3): a walk goes 1, 0, 3, 0. The foal 20×19
// Build 511 (Cillian): 36 wide, the head was jammed at the edge; the hooves two pixels wide; a little more mane
// Build 512 (Cillian: too sharp, and the white pixel by the eye made a zombie): the forehead and muzzle rounded, no blaze
// Build 514 (Cillian: too bulky, wants defined features): the head a tapered wedge, deep at the cheek and slim at the
// muzzle, the jaw a straight line to the chin, the throat cut in, a cheek shade, the eye high and back, a nostril
// Build 515 (Cillian, with a photo: too fat, a triangle): the neck a slim band and the head a slim shape hung steeply
// from the poll, its depth half its length, a round jowl with a notch at the throat, a narrow muzzle (scratchpad horsegen4.py)
// Build 516 (Cillian: 510's head was the best, just a pixel short): 510's head back, the muzzle a pixel longer, the eye
// dark and no blaze, with 511's finer hooves and wider canvas
// Build 518 (Cillian: fat face; the foal's face cut off at the edge, an elephant): the head a lot smaller (10×8 on a
// 36-wide sprite), set higher and further in on the neck; the foal's head drawn small enough to fit with its muzzle
// Build 519 (Cillian, planned together): the head a long slab hung at forty degrees, sixteen along the diagonal and six
// deep at the cheek, three at the muzzle, the jowl wider than the neck's top with a notch at the throat; the foal's tail
// hung a pixel out from the rump with a flick (scratchpad horsegen5.py)
// Build 520 (Cillian: 519 is terrible): 518's small head back, the foal keeps her tail
// Build 521 (Cillian: still a little small): that head one pixel longer and one deeper (scratchpad horsegen6.py)
// Build 522 (Cillian: squareish): the muzzle rounded off and the head a pixel longer than it is deep (scratchpad horsegen7.py)
// Build 523 (Cillian, a side-on photo): the neck a steep long band from the withers, the head narrow and hung nearly
// straight down from the poll, the throat notch between them (scratchpad horsegen8.py)
// Build 524 (Cillian: the small head of 518/520 is still the best): that head back, the foal's tail kept
// Build 525 (Cillian): the legs a pixel shorter; the foal's back level and round, not a slope to the tail (horsegen9.py)
// Build 526 (Cillian: a bit protruding from the foal's chest): her front leg a column in, its outline inside the chest
const HORSE_MAP = [
  ['....................................', '....................................', '......................ooooo.........', '.....................oomwmoo........', '....................oommwwwoo.......', '...................oommwwwewoo......', '....oooo........oooommwwwwwwwoo.....', '..ooowwoooooooooowwmwwwwwwwwwwo.....', '.oowwwwwowwwwwwwwmwwwwwwoowwwno.....', '.ommwwwwwwwwwwwwmmwwwwwoooowwwo.....', '.ommmwwwwwwwwwwwwwwwwwwwo.ooooo.....', 'oommwwwwwwwwwwwwwwwwwwwwo...........', 'ommwwwwwwwwwwwwwwwwwwwwwo...........', 'ommwwssswwwwwwwwwsssssswo...........', 'ommoosssssssssssssssssswo...........', 'ommooosssssooooosooossswo...........', 'ommooowwwoso...oso.owwwoo...........', 'oommooowwoso...oso.oowwo............', '.ommo.owwoso...oso..owwo............', '.oomo.owwoso...oso..owwo............', '..omo.owwoso...oso..owwo............', '..ooo.owwoso...oso..owwo............', '......okkoso...oso..okko............', '......okkoko...oko..okko............', '......oooooo...ooo..oooo............', '....................................'],
  ['....................................', '....................................', '......................ooooo.........', '.....................oomwmoo........', '....................oommwwwoo.......', '...................oommwwwewoo......', '....oooo........oooommwwwwwwwoo.....', '..ooowwoooooooooowwmwwwwwwwwwwo.....', '.oowwwwwowwwwwwwwmwwwwwwoowwwno.....', '.ommwwwwwwwwwwwwmmwwwwwoooowwwo.....', '.ommmwwwwwwwwwwwwwwwwwwwo.ooooo.....', 'oommwwwwwwwwwwwwwwwwwwwwo...........', 'ommwwwwwwwwwwwwwwwwwwwwwo...........', 'ommwwssswwwwwwwwwsssssswo...........', 'ommoosssssssssssssssssswo...........', 'ommooossssosooosoooossswo...........', 'ommooowwwooso.oso..owwwoo...........', 'oommoowwwooso.oso..ooowwo...........', '.ommoowwooosooosoo...owwo...........', '.oomoowwo.oosoooso...owwoo..........', '..omowwoo..oso.oso...oowwo..........', '..ooowwo...oso.oso....owwo..........', '....okko...oso.oso....okko..........', '....okko...oko.oko....okko..........', '....oooo...ooo.ooo....oooo..........', '....................................'],
  ['....................................', '....................................', '....................................', '....................................', '....................................', '....................................', '....oooo........oooo................', '..ooowwoooooooooowwoooo.............', '.oowwwwwowwwwwwwwmwwwwoo............', '.ommwwwwwwwwwwwwmmwwmmwoo...........', '.ommmwwwwwwwwwwwwwwwwmmwoo..........', 'oommwwwwwwwwwwwwwwwwwwmmwoo.........', 'ommwwwwwwwwwwwwwwwwwwwwwmwoo........', 'ommwwssswwwwwwwwwsssssswwwwoo.......', 'ommoosssssssssssssssssswmwwwoo......', 'ommooosssssooooosooossswowwwwoo.....', 'ommooowwwoso...oso.owwwoowwewwo.....', 'oommooowwoso...oso.oowwooowwwwo.....', '.ommo.owwoso...oso..owwo.owwwwo.....', '.oomo.owwoso...oso..owwo.oowwno.....', '..omo.owwoso...oso..owwo..ooooo.....', '..ooo.owwoso...oso..owwo............', '......okkoso...oso..okko............', '......okkoko...oko..okko............', '......oooooo...ooo..oooo............', '....................................'],
  ['....................................', '....................................', '......................ooooo.........', '.....................oomwmoo........', '....................oommwwwoo.......', '...................oommwwwewoo......', '....oooo........oooommwwwwwwwoo.....', '..ooowwoooooooooowwmwwwwwwwwwwo.....', '.oowwwwwowwwwwwwwmwwwwwwoowwwno.....', '.ommwwwwwwwwwwwwmmwwwwwoooowwwo.....', '.ommmwwwwwwwwwwwwwwwwwwwo.ooooo.....', 'oommwwwwwwwwwwwwwwwwwwwwo...........', 'ommwwwwwwwwwwwwwwwwwwwwwo...........', 'ommwwssswwwwwwwwwsssssswo...........', 'ommoosssssssssssssssssswo...........', 'ommooossssooooooosoossswo...........', 'ommooowwwso.....osoowwwoo...........', 'oommoooowwo.....osoowwoo............', '.ommo..owwo....oosoowwo.............', '.oomo..owwoo...osoowwoo.............', '..omo..oswwo...osoowwo..............', '..ooo..oswwo...osoowwo..............', '.......oskko...osookko..............', '.......okkko...okookko..............', '.......ooooo...ooooooo..............', '....................................'],
];
const FOAL_MAP = [
  ['....................', '....................', '............ooooo...', '...........oomwmoo..', '..........oomwwewoo.', '..ooooo..oomwwwwwwo.', '..owwwoooowwwwoowno.', '.oowwwwwwwwwwoooooo.', '.omwwwwwwwwwwwo.....', '.ommwwwwwwwwwwo.....', 'oomssssssssssso.....', 'omoosssoosossoo.....', 'omooossoosooso......', 'ooo.ossoosooso......', '....ossoosooso......', '....ossoosooso......', '....oksoosooko......', '....okkookooko......', '....oooooooooo......'],
  ['....................', '....................', '............ooooo...', '...........oomwmoo..', '..........oomwwewoo.', '..ooooo..oomwwwwwwo.', '..owwwoooowwwwoowno.', '.oowwwwwwwwwwoooooo.', '.omwwwwwwwwwwwo.....', '.ommwwwwwwwwwwo.....', 'oomssssssssssso.....', 'omoossossoossoo.....', 'omoosoossooooso.....', 'oooosoossoo.osoo....', '..osoooosso.oowo....', '..oso..osso..owo....', '..oko..osso..oko....', '..oko..okko..oko....', '..ooo..oooo..ooo....'],
];
// Build 528 (Cillian: riding up or down, the horse stayed side-on): the horse end-on, 18×26. The back view for going up
// (the rump, the tail down the middle, the ears over the neck) and the front view for going down (the face with both
// eyes, the forelock, the chest); the near legs at the sides, the far pair between; two walk frames each (horsevert.py)
// Build 529 (Cillian: fat and chunky): 14 wide, a rounded body twelve wide, two near legs with the far pair as slivers
// just inside them, the neck four wide and the head above it (horsevert2.py)
const HORSE_BACK_MAP = [
  ['.....o.o......', '....owmmwo....', '....ommmmo....', '.....ommwo....', '.....ommwo....', '.....ommwo....', '....ommmwwo...', '....ommwwwo...', '...owwmmwwwo..', '..owwwwmmwwwo.', '.owwwwwmmwwwwo', 'owwwwwwmmwwwwo', 'owwwwwwmmwwwwo', 'owwwwwwmmwwwwo', 'oswwwwwmmwwwso', '.osssswmmwssso', '.owwosmmsowwo.', '.owwosmmsowwo.', '.owwosmmsowwo.', '.owwosmmsowwo.', '.owwosmmsowwo.', '.owwo.oo.owwo.', '.owwo....owwo.', '.okko....okko.', '..............', '..............'],
  ['.....o.o......', '....owmmwo....', '....ommmmo....', '.....ommwo....', '.....ommwo....', '.....ommwo....', '....ommmwwo...', '....ommwwwo...', '...owwmmwwwo..', '..owwwwmmwwwo.', '.owwwwwmmwwwwo', 'owwwwwwmmwwwwo', 'owwwwwwmmwwwwo', 'owwwwwwmmwwwwo', 'oswwwwwmmwwwso', '.osssswmmwssso', '.owwosmmsowwo.', '.owwosmmsowwo.', '.owwosmmsowwo.', '.owwosmmsowwo.', '.owwosmmsowwo.', '.owwo.oo.owwo.', '.okko....okko.', '..............', '..............', '..............'],
];
const HORSE_FRONT_MAP = [
  ['.....o..o.....', '....owmmwo....', '....ommmmo....', '...owwwwwwo...', '...owewwewo...', '...owwwwwwo...', '....owwwwo....', '....ownnwo....', '...oowwwwoo...', '..owwwwwwwwo..', '.owwwwwwwwwwo.', 'owwwwwwwwwwwwo', 'owwwwwwwwwwwwo', 'owwwwwwwwwwwwo', 'oswwwwwwwwwwso', '.osssssssssso.', '.owwos..sowwo.', '.owwos..sowwo.', '.owwos..sowwo.', '.owwos..sowwo.', '.owwos..sowwo.', '.owwo....owwo.', '.owwo....owwo.', '.okko....okko.', '..............', '..............'],
  ['.....o..o.....', '....owmmwo....', '....ommmmo....', '...owwwwwwo...', '...owewwewo...', '...owwwwwwo...', '....owwwwo....', '....ownnwo....', '...oowwwwoo...', '..owwwwwwwwo..', '.owwwwwwwwwwo.', 'owwwwwwwwwwwwo', 'owwwwwwwwwwwwo', 'owwwwwwwwwwwwo', 'oswwwwwwwwwwso', '.osssssssssso.', '.owwos..sowwo.', '.owwos..sowwo.', '.owwos..sowwo.', '.owwos..sowwo.', '.owwos..sowwo.', '.owwo....owwo.', '.okko....okko.', '..............', '..............', '..............'],
];
export const HORSE_SIZE = { mare: [36, 26], foal: [20, 19], back: [14, 26], front: [14, 26] };   // Build 529: end-on she is narrow   // Build 511: four wider, so the head has room; the hooves two pixels, the mane fuller
// Build 625: Christmas on the livestock. Each is a sheet laid over the animal, the animal's own width and bottom edge so
// it flips and stands with it: a red hat on a hen's or rooster's comb, antlers over a cow's or bull's head on a sheet four
// rows taller, a red collar with bells at a horse's neck. The animals' own drawings are untouched
export const henHatOverlay = (fat = false, rooster = false) => sprite(`henhat2${fat ? 'f' : ''}${rooster ? 'r' : ''}`, fat ? 17 : 15, (rooster ? 16 : 15) + 3, P => {   // Build 627: three rows taller than the bird, stood on the same bottom edge, so the hat sits on the comb and the eye shows
  const red = '#d9342b', redLo = '#a8231c', white = '#fbfbfb';
  if (rooster) { const x0 = 9; P.rect(x0, 6, 5, 1, white); P.rect(x0 + 1, 5, 3, 1, red); P.rect(x0 + 2, 4, 2, 1, red); P.px(x0 + 1, 5, redLo); P.px(x0 + 4, 3, white); P.px(x0 + 3, 3, redLo); return; }   // his as it was, under his tall comb
  const x0 = fat ? 10 : 8;   // the hen: the brim over her comb's base, the cone where the comb was, the bobble forward
  P.rect(x0, 4, 6, 1, white); P.rect(x0 + 1, 3, 4, 1, red); P.rect(x0 + 2, 2, 3, 1, red); P.rect(x0 + 3, 1, 2, 1, red); P.px(x0 + 1, 3, redLo); P.px(x0 + 2, 2, redLo); P.px(x0 + 4, 0, redLo); P.px(x0 + 5, 0, white);
});
// Build 819: what a hen seems to wear at Tipsy III: a striped cone with a bobble, on the hat's own sheet
export const henPartyOverlay = (fat = false, rooster = false, v = 0) => sprite(`henparty${fat ? 'f' : ''}${rooster ? 'r' : ''}${v}`, fat ? 17 : 15, (rooster ? 16 : 15) + 5, P => {
  const [a, b] = [['#e0483e', '#f6c453'], ['#4a86d8', '#fff6d8'], ['#9a58c0', '#8ad06a']][v % 3], x = (rooster ? 9 : fat ? 10 : 8), d = rooster ? 2 : 0;
  P.rect(x, 6 + d, 5, 1, a); P.rect(x + 1, 5 + d, 3, 1, b); P.rect(x + 1, 4 + d, 3, 1, a); P.px(x + 2, 3 + d, b); P.px(x + 2, 2 + d, a); P.px(x + 2, 1 + d, '#fff6d8');
});
export const cowAntlersOverlay = () => sprite('cowantlers', 26, 21, P => {
  const br = '#6b4a2c', brHi = '#8a6540';
  for (const bx of [21, 24]) { P.rect(bx, 3, 1, 4, br); P.px(bx, 2, brHi); P.px(bx - 1, 1, br); P.px(bx - 1, 0, brHi); P.px(bx + 1, 3, br); P.px(bx + 2, 2, brHi); }
});
export const horseBowOverlay = () => sprite('horsebow', 36, 26, P => { const red = '#d9342b', gold = '#f6c453'; P.rect(20, 10, 4, 2, red); P.px(20, 11, '#a8231c'); P.px(20, 12, gold); P.px(23, 12, gold); });
// Build 626: Christmas on the buildings and machines, as sheets laid over them at the same place and size: a wire of bulbs
// under the eaves of the big barn, the coop, the stable and the Power Station, snow on their roofs, a snow cap on the
// water tower and the tank, a wreath on a generator's face and on the van's doors. The originals are untouched
const xmasWire = (P, x0, y, w) => { P.rect(x0, y, w, 1, '#2a2a2a'); for (let x = x0 + 2, i = 0; x < x0 + w; x += 4, i++) P.px(x, y + 1, LIGHTS[i % LIGHTS.length]); };
const xmasWreath = (P, cx, cy, r = 3) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const d = Math.sqrt(dx * dx + dy * dy); if (d >= r - 1.4 && d <= r + 0.4) P.px(cx + dx, cy + dy, (dx + dy) % 3 === 0 ? '#4f9a3f' : '#2f6b33'); } P.px(cx - r + 1, cy + 1, '#e23a3a'); P.px(cx + r - 1, cy - 1, '#e23a3a'); P.px(cx, cy + r, '#e23a3a'); P.rect(cx - 1, cy - r - 1, 3, 1, '#e23a3a'); };
const SNOW = '#f4f7fb';
export function xmasOverlay(kind, w = 16, h = 16) {
  const dims = { bigbarn: [34, 46], coop: [16, 24], stable: [34, 46], gen0: [16, 20], gen2: [16, 20], station: [32, 40], wtower: [32, 48], cistern: [16, 24], bigtank: [32, 44] }, [W, H] = dims[kind] || [w, h];
  return sprite(`xmas-${kind}${dims[kind] ? '' : `-${W}x${H}`}`, W, H, P => {
    if (kind === 'bigbarn') { P.rect(9, 5, 16, 2, SNOW); P.rect(1, 22, 32, 1, SNOW); xmasWire(P, 1, 25, 32); }
    else if (kind === 'coop') { P.rect(6, 1, 4, 1, SNOW); xmasWire(P, 1, 10, 14); }
    else if (kind === 'stable') { P.rect(7, 8, 20, 2, SNOW); P.rect(1, 22, 32, 1, SNOW); xmasWire(P, 1, 24, 32); }
    else if (kind === 'gen0' || kind === 'gen2') xmasWreath(P, kind === 'gen0' ? 5 : 8, 15, 2);
    else if (kind === 'station') { P.rect(1, 12, 30, 1, SNOW); xmasWire(P, 1, 13, 30); }
    else if (kind === 'wtower') { P.rect(13, 2, 6, 2, SNOW); P.rect(1, 10, 30, 1, SNOW); }
    else if (kind === 'cistern') { P.rect(5, 2, 6, 2, SNOW); P.rect(3, 4, 10, 1, SNOW); }
    else if (kind === 'bigtank') { P.rect(12, 2, 8, 2, SNOW); P.rect(7, 5, 18, 1, SNOW); P.rect(3, 8, 26, 1, SNOW); }
    else if (kind === 'van') xmasWreath(P, 12, H - 22, 3);
    else if (kind.startsWith('truck')) { const A = truckArt(+kind.slice(5) || 0), [cx, , ct] = A.cab, { bot } = truckLines(A); xmasWreath(P, cx + 7, ct + Math.round((bot - ct) * 0.42) + 8, 3); }   // Build 627: a wreath on the cab door of every truck, as on the van
  });
}
// Build 806 (Cillian: a leg that never moved, the head jerking): the horse going along, eight pictures to the stride. Her body is
// the standing one's; each leg is drawn from its own beat: a share of the stride on the ground going back under her, then
// lifted, bent and swung forward. A walk is four even beats, a trot the two diagonal pairs, a gallop the hind legs then the
// fore. nh nf fh ff: when the near and far, hind and fore legs come down; bob: she rises a pixel, all four in the air
const GAITS = { walk: { ground: 0.62, reach: 3, lift: 2, nh: 0, nf: 0.25, fh: 0.5, ff: 0.75, bob: [0, 0, 0, 0, 0, 0, 0, 0] },
  trot: { ground: 0.45, reach: 4, lift: 4, nh: 0, ff: 0, fh: 0.5, nf: 0.5, bob: [0, 0, 0, 1, 0, 0, 0, 1] },
  gallop: { ground: 0.32, reach: 6, lift: 4, nh: 0, fh: 0.14, nf: 0.42, ff: 0.56, bob: [0, 0, 0, 0, 0, 1, 1, 1] } };
export const horseBob = (gait, f) => GAITS[gait]?.bob[f % 8] || 0;
export function horseGait(gait, f) {
  const G = GAITS[gait], up = G.bob[f], W = 36, H = 26, M = HORSE_MAP[0], g = Array.from({ length: H }, () => Array(W).fill('.')), put = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c; };
  const leg = (key, hip, near) => {
    const fore = key[1] === 'f', p = (f / 8 + 1 - G[key]) % 1, down = p < G.ground, k = down ? p / G.ground : (p - G.ground) / (1 - G.ground), fx = hip + (down ? G.reach - 2 * G.reach * k : -G.reach + 2 * G.reach * k), lift = down ? 0 : Math.sin(Math.PI * k) * G.lift;
    const fy = 23 - Math.round(lift), top = 13 - up, ky = 18 - up * 0.5 - lift * 0.35, bend = lift * 0.7, kx = (hip + fx) / 2 + (fore ? bend + 0.3 : -bend * 0.8 - 0.6), cells = new Map();   // the knee bends forward, the hock back
    for (let y = top; y <= fy; y++) { const x = Math.round(y <= ky ? hip + (kx - hip) * (y - top) / (ky - top) : kx + (fx - kx) * (y - ky) / (fy - ky)), w = near && y < top + 4 ? 3 : 2; for (let j = 0; j < w; j++) cells.set(`${x + j - (w === 3 && !fore ? 1 : 0)},${y}`, y >= fy - 1 ? 'k' : near && j < w - 1 ? 'w' : 's'); }
    for (const q of cells.keys()) { const [x, y] = q.split(',').map(Number); for (const [a, b] of [[1, 0], [-1, 0], [0, 1]]) if (!cells.has(`${x + a},${y + b}`) && y + b > 15 - up) put(x + a, y + b, 'o'); }
    for (const [q, c] of cells) { const [x, y] = q.split(',').map(Number); put(x, y, c); }
  };
  leg('fh', 10, false); leg('ff', 19, false);
  for (let y = 0; y < 22; y++) for (let x = 0; x < W; x++) { const c = y === 15 && x >= 4 ? (x < 25 ? 'o' : '.') : y > 15 && x > 4 ? '.' : M[y][x]; if (c !== '.') put(x, y - up, c); }
  leg('nh', 7, true); leg('nf', 21, true); return g.map(r => r.join(''));
}
// Build 827 (Cillian: up and down looked so much worse than left and right): the same strides seen end-on, eight pictures each. A leg can't be
// seen to swing from here, so it shows the other ways: a hoof planted ahead of her is nearer you (lower) from the front and further off from
// behind, and goes the other way under her as she passes over it; lifted, the leg folds, its lower half short and in shade; left and right take
// turns. The far pair show between the near ones. a: how far a planted hoof travels on screen, in pixels; gap: the near pair's second beat
const END = { walk: { a: 1.5, lift: 2, gap: 0.5 }, trot: { a: 1.5, lift: 3, gap: 0.5 }, gallop: { a: 2, lift: 4, gap: 0.3 } };
export const HORSE_END_PAD = 2;   // rows above her ears, for the rise
export function horseEndGait(view, gait, f) {
  const G = GAITS[gait], E = END[gait], up = G.bob[f], front = view === 'front', M = (front ? HORSE_FRONT_MAP : HORSE_BACK_MAP)[0], W = 14, H = 26 + HORSE_END_PAD, g = Array.from({ length: H }, () => Array(W).fill('.')), put = (x, y, c) => { const q = y + HORSE_END_PAD; if (c !== '.' && x >= 0 && q >= 0 && x < W && q < H) g[q][x] = c; };
  const beat = at => { const p = (f / 8 + 2 - at) % 1, down = p < G.ground, k = down ? p / G.ground : (p - G.ground) / (1 - G.ground), d = down ? 1 - 2 * k : -1 + 2 * k; return { down, near: front ? d : -d, lift: down ? 0 : Math.sin(Math.PI * k) }; };
  const base = front ? G.nf : G.nh, far = front ? G.nh : G.nf;
  if (front) for (const [x, at] of [[5, far + E.gap], [8, far]]) { const b = beat(at), y1 = 21 + Math.round(b.near * E.a * 0.6 - b.lift * E.lift * 0.6); for (let y = 15 - up; y <= y1; y++) put(x, y, y === y1 ? 'k' : 's'); }   // the far pair (from behind the tail hides them)
  for (const [x0, at, s] of [[2, base, 1], [10, base + E.gap, -1]]) {
    const b = beat(at), y1 = Math.min(24, 22 + Math.round(b.near * E.a - b.lift * E.lift)), fold = b.lift > 0.45, inn = gait === 'gallop' && (b.down || fold) ? s : 0;   // y1: the hoof's last row; under her when she gallops
    for (let y = 15 - up; y <= y1; y++) { const x = x0 + (y > 18 ? inn : 0), hoof = y >= y1 - (fold ? 0 : 1), sh = fold && y > y1 - 3; put(x - 1, y, 'o'); put(x + 2, y, 'o'); put(x, y, hoof ? 'k' : sh ? 's' : 'w'); put(x + 1, y, hoof ? 'k' : sh || s < 0 ? 's' : 'w'); }   // lifted, what is under the knee is folded back in shade, one row of hoof
    const xe = x0 + (y1 > 18 ? inn : 0); put(xe, y1 + 1, 'o'); put(xe + 1, y1 + 1, 'o');
  }
  for (let y = 0; y < 16; y++) for (let x = 0; x < W; x++) if (M[y][x] !== '.') put(x, y - up, M[y][x]);
  if (!front) { const amp = gait === 'walk' ? 1 : 2, sw = Math.sin(f / 8 * 2 * Math.PI) * amp, end = gait === 'gallop' ? 20 : 21; for (let y = 16 - up; y <= end - up; y++) { const k = (y + up - 15) / 6, x = 6 + Math.round(sw * k); const tip = y === end - up; put(x - 1, y, tip ? '.' : 's'); put(x, y, tip ? 'o' : 'm'); put(x + 1, y, tip ? 'o' : 'm'); put(x + 2, y, tip ? '.' : 's'); } }   // the tail, swinging from its root
  return g.map(q => q.join(''));
}
const horseSwish = m => m.map((row, y) => y >= 15 && y <= 21 ? '.' + row.slice(0, 4) + row.slice(5) : row);   // Build 691: the tail's lower half swung in a pixel
export function horseSprite(look = 0, frame = 0, kind = 'mare') {
  const foal = kind === 'foal', [view, going] = kind.split('-'), endOn = view === 'back' || view === 'front', map = going ? horseEndGait(view, going, frame % 8) : foal ? FOAL_MAP[frame % 2] : kind === 'back' ? HORSE_BACK_MAP[frame % 2] : kind === 'front' ? HORSE_FRONT_MAP[frame % 2] : GAITS[kind] ? horseGait(kind, frame % 8) : frame === 4 ? horseSwish(HORSE_MAP[0]) : HORSE_MAP[frame % 4], [w, h0] = HORSE_SIZE[foal ? 'foal' : endOn ? view : 'mare'], h = h0 + (going ? HORSE_END_PAD : 0);
  return sprite(`horse${kind}${look}:${frame}`, w, h, P => { if (foal) P.rect(2, 17, 15, 2, 'rgba(30,20,10,0.22)'); else if (endOn) P.rect(1, h - 2, 12, 2, 'rgba(30,20,10,0.22)'); else P.rect(3, 24, 28, 2, 'rgba(30,20,10,0.22)'); grid(P, map, { ...HORSE_PAL[look % HORSE_LOOKS], e: '#151012', n: '#6a4a40' }); });   // Build 503: redrawn, two tiles wide
}
// Build 490: the horse from above (32×14, facing right), for the race's top-down track: the long body, the neck and head
// narrowing to the muzzle, ears, the mane down the centre, the tail streaming behind, four legs by the gait frame; the
// rider on her back as a cap and shoulders in the stable's silks, the saddle cloth under him. Rotated to the way she runs
// Build 807 (Cillian: visual quality): eight frames of her gallop from above: the forelegs reach past her nose, gather and push,
// the hind legs follow half a beat after, the neck and tail work with them. Rounder quarters, a narrow waist, the rider crouched
export const TOP_FRAMES = 8;
export function topHorseSprite(look = 0, frame = 0, silks = '#f0c040') {
  const pal = HORSE_PAL[look % HORSE_LOOKS], f = frame % TOP_FRAMES;
  return sprite(`tophorse${look}:${f}:${silks}`, 40, 16, P => {
    const { w, s, m, k, b } = pal, nod = [0, 0, 1, 1, 1, 0, 0, 0][f], sway = [0, 1, 1, 0, 0, -1, -1, 0][f];
    // Build 828 (Cillian: all four legs moved at once): each leg on its own beat, as in the gallop from the side: the hind ones, then the fore. A
    // planted hoof goes back under her, wide of her side; lifted, it swings forward tucked in close, the leg folded short
    for (const [hip, near, at] of [[9, 0, 0], [9, 1, 0.2], [24, 0, 0.45], [24, 1, 0.65]]) {
      const p = (f / TOP_FRAMES + 1 - at) % 1, down = p < 0.45, k = down ? p / 0.45 : (p - 0.45) / 0.55, off = Math.round(down ? 8 - 15 * k : -7 + 15 * k), fold = !down && k > 0.15 && k < 0.7, x = hip + (fold ? Math.round(off * 0.6) : off), y = near ? 12 : 3, out = near ? 1 : -1, a = Math.min(hip, x), w0 = Math.abs(x - hip) + 1;
      P.rect(a, y, w0 + 1, 1, s); if (!fold) { P.rect(a + (x < hip ? 0 : Math.floor(w0 / 2)), y + out, Math.ceil(w0 / 2) + 1, 1, s); P.rect(x, Math.min(y, y + out), 2, 2, pal.k); } else P.rect(x, y, 2, 1, pal.k);
    }
    P.rect(3, 7 + (sway > 0 ? 1 : 0), 5, 2, m); P.rect(0, 7 + sway, 4, 2, m); P.px(1, 8 + sway, s);   // the tail
    P.rect(8, 4, 6, 8, w); P.rect(7, 5, 8, 6, w); P.rect(14, 5, 6, 6, w); P.rect(19, 4, 5, 8, w); P.rect(23, 5, 3, 6, w);   // the quarters, the waist, the shoulders
    P.rect(8, 11, 6, 1, s); P.rect(7, 10, 8, 1, s); P.rect(14, 10, 6, 1, s); P.rect(19, 11, 5, 1, s); P.rect(8, 7, 5, 2, s);   // the shade along one side, the spine
    P.rect(25, 6, 7 + nod, 4, w); P.rect(25, 9, 7 + nod, 1, s); P.rect(31 + nod, 6, 5, 4, w); P.rect(35 + nod, 6, 3, 4, s); P.rect(33 + nod, 7, 3, 2, b); P.px(31 + nod, 5, k); P.px(31 + nod, 10, k); P.px(34 + nod, 6, k); P.px(34 + nod, 9, k);   // the neck, the head, the muzzle, a blaze, the ears, the eyes
    P.rect(23, 7, 9 + nod, 2, m); P.px(25, 6, m); P.px(28, 9, m);   // the mane
    P.rect(12, 4, 5, 8, '#f4f0e6'); P.rect(17, 3, 2, 1, k); P.rect(17, 12, 2, 1, k);   // the number cloth, the boots
    P.rect(12, 6, 7, 4, silks); P.rect(13, 5, 4, 6, silks); P.rect(18, 5, 3, 1, silks); P.rect(18, 10, 3, 1, silks); P.px(21, 6, '#f2d2b0'); P.px(21, 9, '#f2d2b0');   // the rider's back, arms, hands on the reins
    P.rect(17, 6, 3, 4, silks); P.rect(17, 6, 1, 4, '#ffffff'); P.rect(20, 7, 1, 2, k);   // the cap: a white band, the peak
  });
}
export const horseIcon = (kind = 'mare', look = 0) => sprite(`horse-icon${kind}${look}`, 16, 16, (P, ctx) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(horseSprite(look, 0, kind === 'foal' ? 'foal' : 'mare'), 0, kind === 'foal' ? 0 : 2, 16, kind === 'foal' ? 15 : 12); });   // Build 503: the new shapes (511: 36×26, the foal 20×19)
// Build 477: the stable on four tiles (34×46): timber boards, a slate roof, two stalls with half doors, a horseshoe over
// them; `feed` shows grain in the trough
// Build 541: the season's Cup, 12×12 gold
// Build 786: the Cup on its own tile: the gold cup on a dark wooden base with a brass plate
export function trophySprite() {
  return sprite('trophy', 16, 18, P => {
    const g = '#e2b53a', hi = '#f7dd7a', sh = '#fff3b8', lo = '#b4831f', dp = '#86601a', w = '#6b4226', wHi = '#8d5c36', wLo = '#4a2c18';
    P.rect(3, 16, 11, 2, 'rgba(30,20,10,0.28)');
    P.rect(4, 1, 8, 1, hi); P.rect(4, 2, 8, 3, g); P.rect(5, 5, 6, 1, g); P.rect(6, 6, 4, 1, lo);   // the bowl
    P.rect(5, 2, 1, 3, hi); P.px(5, 2, sh); P.rect(10, 2, 2, 3, lo); P.px(10, 5, lo); P.rect(5, 1, 6, 1, dp);   // lit from the left, dark inside
    P.rect(2, 1, 2, 1, hi); P.rect(2, 2, 1, 2, g); P.px(3, 4, lo); P.rect(12, 1, 2, 1, g); P.rect(13, 2, 1, 2, lo); P.px(12, 4, dp);   // the handles
    P.rect(7, 7, 2, 2, g); P.rect(8, 7, 1, 2, lo); P.rect(6, 9, 4, 1, hi); P.rect(5, 10, 6, 1, lo);   // the stem and the foot
    P.rect(4, 11, 8, 4, w); P.rect(4, 11, 8, 1, wHi); P.rect(11, 12, 1, 3, wLo); P.rect(3, 15, 10, 2, w); P.rect(3, 15, 10, 1, wHi); P.rect(3, 16, 10, 1, wLo);   // the wooden base
    P.rect(6, 12, 4, 2, g); P.rect(6, 12, 4, 1, hi);   // its plate
  }, 'own');
}
export function cupSprite() {
  return sprite('cup', 12, 12, P => {
    const g = '#e2b53a', hi = '#f7dd7a', lo = '#a67c1c', dk = '#5a4210';
    P.rect(2, 0, 8, 1, hi); P.rect(1, 1, 10, 4, g); P.rect(2, 5, 8, 1, g); P.rect(3, 6, 6, 1, lo); P.rect(4, 7, 4, 1, lo);
    P.rect(2, 1, 1, 3, hi); P.rect(9, 1, 1, 4, lo); P.rect(0, 1, 1, 3, lo); P.rect(11, 1, 1, 3, lo); P.rect(0, 4, 2, 1, lo); P.rect(10, 4, 2, 1, lo);
    P.rect(5, 8, 2, 1, g); P.rect(4, 9, 4, 1, g); P.rect(3, 10, 6, 1, lo); P.rect(3, 11, 6, 1, dk);
  }, 'own');
}
export function stableSprite(feed = 0) {
  return sprite(`stable${feed ? 1 : 0}`, 34, 46, P => {
    const wood = '#8a6238', woodHi = '#a87c4c', woodLo = '#64452a', trim = '#efe6d6', roof = '#55606a', roofHi = '#7a858f', roofLo = '#3e474f', dark = '#241a14', stone = '#8a8478', stoneLo = '#6a655c', door = '#b08a52', doorLo = '#7e5e34';
    P.rect(0, 44, 34, 2, 'rgba(30,20,10,0.28)');
    P.rect(2, 22, 30, 20, wood); for (let x = 4; x < 32; x += 3) P.rect(x, 22, 1, 20, woodLo); P.rect(2, 22, 1, 20, woodHi);   // the boards
    P.rect(1, 41, 32, 3, stone); for (let x = 2; x < 32; x += 4) P.rect(x, 42, 1, 2, stoneLo); P.rect(1, 41, 32, 1, '#a49e90');   // the footing
    P.rect(0, 17, 34, 5, roof); P.rect(2, 12, 30, 5, roof); P.rect(5, 8, 24, 4, roof); P.rect(9, 6, 16, 2, roof);   // the slate roof, low and long
    P.rect(0, 17, 34, 1, roofHi); P.rect(2, 12, 30, 1, roofHi); P.rect(5, 8, 24, 1, roofHi); P.rect(9, 6, 16, 1, roofHi); P.rect(0, 21, 34, 1, roofLo);
    for (let x = 3; x < 31; x += 4) P.rect(x, 13, 1, 4, roofLo); for (let x = 1; x < 33; x += 4) P.rect(x, 18, 1, 3, roofLo);   // the slates' lines
    P.rect(2, 22, 30, 1, trim); P.rect(14, 23, 6, 4, trim); P.rect(15, 24, 4, 2, dark); P.px(16, 24, '#d9b35a');   // the loft hatch, hay in it
    for (const sx of [4, 19]) { P.rect(sx, 27, 11, 14, trim); P.rect(sx + 1, 28, 9, 6, dark); P.rect(sx + 1, 34, 9, 7, door); P.rect(sx + 1, 34, 9, 1, '#d2ac72'); P.rect(sx + 5, 34, 1, 7, doorLo); P.rect(sx + 1, 37, 9, 1, doorLo); P.px(sx + 8, 38, '#3a2a16'); }   // two stalls: open over a half door
    P.rect(6, 29, 2, 1, '#f1e2b2'); P.rect(21, 29, 2, 1, '#6a4222');   // a muzzle at each stall's dark
    P.rect(16, 24, 2, 1, '#c99a4a'); P.px(15, 25, '#c99a4a'); P.px(18, 25, '#c99a4a');   // a horseshoe over the hatch
    if (feed) { P.rect(25, 37, 8, 4, '#7a5530'); P.rect(26, 37, 6, 1, '#e8c66a'); P.px(27, 38, '#d9b35a'); P.rect(25, 40, 8, 1, '#5a3a1e'); }   // the trough by the wall, grain in it
  });
}
export const stableIcon = () => fitIcon('stable', stableSprite(1));
// Build 487: the stadium's front on the square (112×80): a long stone face with arches, THE RACECOURSE across it, the
// turnstiles under the middle arch, a roof line with flags
export function stadiumFrontSprite(open = false) {
  return sprite(`stadium${open ? 1 : 0}`, 112, 80, (P, ctx) => {
    // Build 573: a grandstand. The tiers of seats rise behind a slate roof; the stone front is lit from the top left, with
    // a plinth, quoins, keystoned arches with lit glass, the open way in and the sign. The way in stays where it was (44..68).
    const stone = '#b4ac9c', stoneHi = '#cfc7b7', stoneLo = '#8c8577', stoneDeep = '#6d675b', dark = '#241a14', roof = '#4e5861', roofHi = '#707b85', roofLo = '#363e45', ink = '#2b2420', cream = '#f1e6d2';
    P.rect(0, 78, 112, 2, 'rgba(30,20,10,0.3)');
    for (let t = 0; t < 3; t++) { const y = 15 - t * 4, w = 100 - t * 16, x0 = 56 - w / 2;   // the tiers of seats, each row stepped back and up
      P.rect(x0, y, w, 4, '#3b4350'); P.rect(x0, y, w, 1, '#535d6b');
      for (let x = x0 + 2; x < x0 + w - 2; x += 4) { P.rect(x, y + 1, 3, 2, ((x / 4) | 0) % 2 ? '#b8322a' : '#2b4f9e'); P.rect(x, y + 1, 3, 1, ((x / 4) | 0) % 2 ? '#d9524a' : '#4a6fc0'); }
      P.rect(x0 - 1, y, 1, 4, stoneLo); P.rect(x0 + w, y, 1, 4, stoneDeep); }
    for (const [x, c, hi] of [[8, '#b8322a', '#d9524a'], [32, '#2b4f9e', '#4a6fc0'], [56, '#f0c040', '#f6d470'], [80, '#2b4f9e', '#4a6fc0'], [104, '#b8322a', '#d9524a']]) { P.rect(x, 2, 1, 14, ink); P.rect(x + 1, 3, 6, 4, c); P.rect(x + 1, 3, 6, 1, hi); P.px(x, 1, '#f0c040'); }   // the flags
    P.rect(0, 16, 112, 8, roof); P.rect(0, 16, 112, 1, roofHi); P.rect(0, 17, 112, 1, '#5e6973'); P.rect(0, 23, 112, 1, roofLo);   // the slate roof
    for (let x = 0; x < 112; x += 4) { P.rect(x, 20, 2, 1, roofLo); P.px(x + 1, 24, roofLo); }   // slates, a scalloped fringe
    P.rect(2, 24, 108, 54, stone); P.rect(2, 24, 40, 54, '#bcb4a4'); P.rect(84, 24, 26, 54, '#a9a192');   // the wall, lit on the left
    for (let y = 30; y < 74; y += 6) P.rect(2, y, 108, 1, stoneLo); for (let x = 2; x < 110; x += 12) for (let y = 24; y < 74; y += 12) P.rect(x + ((y / 6) % 2 ? 6 : 0), y, 1, 6, stoneLo);   // the courses
    P.rect(2, 24, 108, 1, stoneHi); P.rect(2, 74, 108, 4, stoneLo); P.rect(2, 74, 108, 1, stoneDeep); P.rect(2, 77, 108, 1, stoneDeep);   // the cap and the plinth
    for (let y = 24; y < 74; y += 4) { P.rect(2, y + ((y / 4) % 2 ? 0 : 1), 3, 3, stoneHi); P.rect(107, y + ((y / 4) % 2 ? 0 : 1), 3, 3, stoneDeep); }   // quoins at the corners
    for (const x of [10, 30, 70, 90]) {   // the arches: a keystone, glass lit above and deep below, a sill
      P.rect(x, 40, 12, 34, dark); P.rect(x + 1, 38, 10, 3, dark); P.rect(x + 2, 36, 8, 2, dark); P.rect(x + 5, 35, 2, 2, stoneHi);
      P.rect(x + 2, 42, 8, 26, '#3a4a5a'); P.rect(x + 2, 42, 8, 8, '#8fb2cc'); P.rect(x + 3, 43, 2, 5, '#c4dcea'); P.rect(x + 6, 50, 1, 18, '#2c3a47');
      P.rect(x - 1, 68, 14, 2, stoneLo); P.rect(x - 1, 68, 14, 1, stoneHi); }
    P.rect(44, 36, 24, 42, dark); P.rect(46, 34, 20, 2, dark); P.rect(48, 32, 16, 2, dark); P.rect(54, 31, 4, 2, stoneHi);   // the middle arch, the way in, its keystone
    P.rect(46, 38, 20, 40, open ? '#f1e2c4' : '#d8c6a2'); P.rect(46, 38, 20, 10, open ? '#f6ecd4' : '#e6d6b4');   // the concourse inside, lit
    for (let y = 60; y < 78; y += 4) for (let x = 46; x < 66; x += 4) P.rect(x, y, 4, 4, ((x + y) / 4) % 2 ? '#c9bda6' : '#e9e0cc');   // the chequered floor inside
    P.rect(50, 50, 12, 2, '#8a6238'); P.rect(48, 52, 16, 6, '#a87c4c'); P.rect(48, 52, 16, 1, '#c9a24a');   // the tote's counter, deep inside
    P.rect(42, 76, 28, 2, '#8a3a2a'); P.rect(44, 76, 24, 1, '#b8322a');   // the mat on the step
    P.rect(26, 26, 60, 10, cream); P.rect(26, 26, 60, 1, ink); P.rect(26, 35, 60, 1, stoneLo); P.rect(26, 26, 1, 10, '#d9cbb0'); P.rect(85, 26, 1, 10, '#b9ab90');   // the sign (its words are drawn over it, in the square)
  });
}
// Build 479: the racecourse's gate (36×30): two posts, a board over them, a rail either side, a horseshoe on the board
export function raceGateSprite(open = false) {
  return sprite(`racegate${open ? 1 : 0}`, 36, 30, P => {
    const wood = '#8a6238', woodLo = '#64452a', woodHi = '#a87c4c', board = '#f1e6d2', ink = '#2b2420', shoe = '#c9a24a';
    P.rect(0, 28, 36, 2, 'rgba(30,20,10,0.25)');
    P.rect(4, 8, 3, 21, wood); P.rect(29, 8, 3, 21, wood); P.rect(4, 8, 1, 21, woodHi); P.rect(31, 8, 1, 21, woodLo);   // the posts
    P.rect(0, 16, 4, 2, wood); P.rect(0, 22, 4, 2, wood); P.rect(32, 16, 4, 2, wood); P.rect(32, 22, 4, 2, wood);   // the rails
    P.rect(2, 2, 32, 9, board); P.rect(2, 2, 32, 1, '#ffffff'); P.rect(2, 10, 32, 1, '#c9bda8');   // the board
    const R = [[9, 4], [11, 4], [10, 5], [12, 5], [10, 6], [13, 6], [16, 4], [17, 4], [15, 5], [18, 5], [15, 6], [16, 6], [17, 6], [18, 6], [15, 7], [18, 7], [21, 4], [22, 4], [20, 5], [23, 5], [20, 6], [21, 6], [22, 6], [23, 6], [20, 7], [23, 7], [26, 4], [27, 4], [25, 5], [28, 5], [26, 6], [27, 6], [26, 7], [25, 7]];
    for (const [x, y] of R) P.px(x, y, ink); P.rect(9, 7, 1, 1, ink); P.rect(12, 7, 1, 1, ink);   // R A C E in a rough hand
    P.rect(4, 4, 3, 1, shoe); P.px(3, 5, shoe); P.px(7, 5, shoe); P.px(3, 6, shoe); P.px(7, 6, shoe); P.rect(31, 4, 3, 1, shoe); P.px(30, 5, shoe); P.px(34, 5, shoe);   // a horseshoe each end
    if (!open) { P.rect(7, 18, 22, 2, woodLo); P.rect(7, 24, 22, 2, woodLo); P.rect(17, 12, 2, 16, woodLo); }   // the gate's bars, shut
  });
}
// Build 360: a bottle of milk (16×16): a glass bottle, the milk white in it, a coloured cap
// Build 603: milk at 24 pixels: a glass bottle full to the shoulder, a blue foil cap, a shine down the near side, the
// farm's label
export const milkIcon = () => sprite('milk-icon2', 24, 24, P => {
  P.rect(6, 8, 12, 13, '#f6f4ee'); P.rect(7, 7, 10, 1, '#f6f4ee'); P.rect(8, 6, 8, 1, '#f6f4ee'); P.rect(9, 4, 6, 2, '#f6f4ee');   // the bottle, milk to the neck
  P.rect(6, 8, 1, 13, '#fbfaf6'); P.rect(7, 9, 1, 10, '#ffffff'); P.rect(16, 8, 2, 13, '#d9d5cb'); P.rect(17, 9, 1, 12, '#c8c4ba'); P.rect(7, 20, 10, 1, '#d9d5cb'); P.rect(15, 6, 2, 2, '#d9d5cb'); P.px(14, 4, '#e8e5dc'); P.px(14, 5, '#e8e5dc');   // lit near side, shaded far side
  P.rect(8, 2, 8, 2, '#3d7fc4'); P.rect(8, 2, 8, 1, '#6aa6e0'); P.rect(14, 3, 2, 1, '#2a5f9a'); P.rect(9, 4, 6, 1, '#fff6e0');   // the foil cap, the cream line under it
  LABEL(P, 8, 12, 8);
}, 'own');
// Build 499: a mug of ale (16×16): a wooden tankard with a handle and two bands, the ale amber at the rim, a head of foam over it
// Build 499: a mug of ale; Build 663: gone, the bar's ale is a bottle (render/kitchen.js aleBottleIcon with BAR_ALE)
// Build 505: `eggs` is the nest's looks (hens.js nestLooks, a string of up to three digits by egg tier), the three eggs in
// the window drawn in those colours: a nest of golden eggs glows gold, a legendary one copper. Cillian asked for it
const EGG_PAL = [{ o: '#8a7458', w: '#f3ead8', h: '#ffffff', s: '#d6c6a8' }, { o: '#5a3a1c', w: '#c48a52', h: '#e0ad78', s: '#9a6638' }, { o: '#3f6670', w: '#a9d4dd', h: '#e2f4f7', s: '#7fb2bd' }, { o: '#7a5a12', w: '#f2c94a', h: '#fff2b0', s: '#c99a22' }, { o: '#5a2410', w: '#d8663a', h: '#ffc9a6', s: '#a8401e' }];   // (hoisted in Build 505: the coop's window uses it)
export function coopSprite(eggs = '', feed = 0, sitting = false) {   // Build 413: sitting, a hen on her egg in the doorway
  const g = feed ? (feed > 6 ? 2 : 1) : 0, looks = typeof eggs === 'string' ? eggs : eggs ? '000' : '';
  return sprite(`coop4${looks}:${g}${sitting ? 's' : ''}`, 16, 24, P => {   // Build 327: no trough; the feeder stands apart (Build 329: a grain dish by the ramp, filled by hand)
    const W = '#b98250', Wl = '#8f5f34', Wh = '#d6a26a', D = '#4a2c16', R = '#c4553c', Rl = '#9a3c2c', Rh = '#e0806a', O = '#5a2418', dark = '#2a1a10';
    P.rect(1, 22, 14, 2, 'rgba(30,20,10,0.28)');
    for (const x of [2, 12]) { P.rect(x, 18, 2, 5, Wl); P.px(x + 1, 18, D); }
    P.rect(1, 8, 14, 11, W); P.rect(1, 8, 1, 11, Wl); P.rect(14, 8, 1, 11, Wl); P.rect(2, 9, 12, 1, Wl);
    for (const y of [12, 15]) P.rect(2, y, 12, 1, Wl); P.rect(2, 10, 1, 8, Wh);
    P.rect(1, 18, 14, 1, D);
    P.rect(5, 12, 4, 6, D); P.rect(6, 13, 2, 5, dark); P.rect(5, 11, 4, 1, D); P.px(5, 11, W); P.px(8, 11, W);   // the door, arched
    for (let k = 0; k < 5; k++) { P.rect(5 - k, 18 + k, 3, 1, Wh); P.px(7 - k, 18 + k, Wl); }   // the ramp
    P.rect(10, 11, 4, 4, D); P.rect(11, 12, 2, 2, dark); P.rect(10, 10, 4, 1, Rl);   // the nest box
    if (looks) { const L = [...looks].map(c => EGG_PAL[Math.min(EGG_PAL.length - 1, +c || 0)]); P.px(11, 13, L[0].w); P.px(12, 12, L[1 % L.length].h); P.px(12, 13, L[2 % L.length].s); if (looks.includes('3') || looks.includes('4')) { P.px(11, 12, looks.includes('4') ? '#8a3a1a' : '#9a7a22'); } }   // a dear nest lights the window's corner
    if (sitting) { P.rect(5, 14, 4, 4, '#f4f1ea'); P.rect(5, 14, 4, 1, '#ffffff'); P.rect(6, 12, 2, 2, '#f4f1ea'); P.px(6, 11, '#d9453d'); P.px(7, 11, '#d9453d'); P.px(5, 13, '#e8a33a'); P.px(7, 12, '#2a1a10'); P.rect(5, 17, 4, 1, '#d8d0c0'); }   // her head in the doorway, settled on the nest
    for (let r = 0; r < 9; r++) { const x0 = Math.max(0, 7 - r), x1 = Math.min(15, 8 + r); P.rect(x0, r, x1 - x0 + 1, 1, r === 8 ? Rl : r % 2 ? R : Rh); P.px(x0, r, O); P.px(x1, r, O); }
    P.rect(7, 0, 2, 1, O);
    P.rect(8, 22, 5, 1, 'rgba(30,20,10,0.3)'); P.rect(8, 20, 5, 2, '#7d8a92'); P.rect(9, 21, 3, 1, '#5d6870'); P.rect(8, 20, 5, 1, '#a9b6bd');   // the dish
    if (g) { const Y = '#e6c046', y = '#b8902a'; P.rect(9, 20, 3, 1, y); P.px(9, 20, Y); P.px(11, 20, Y); if (g > 1) { P.rect(9, 19, 3, 1, Y); P.px(10, 19, y); } }
  });
}
// An egg (6×7) and a pocket icon of three in straw
const EGG = ['..oo..', '.ohwo.', '.ohwo.', 'ohwwwo', 'owwwso', 'owwsso', '.oooo.'];
// Build 366: an egg looks as dear as the grain its hen ate: cream (common), speckled brown (uncommon), pale blue (rare),
// golden (epic); Build 502: copper with a sparkle (legendary)
export const eggLook = sp => Math.max(0, ['common', 'uncommon', 'rare', 'epic', 'legendary'].indexOf(sp?.tier));   // Build 502: five looks, the legendary egg its own
const egg = (P, look, ox, oy) => { grid(P, EGG, EGG_PAL[look], ox, oy); if (look === 1) { P.px(ox + 2, oy + 3, '#6e4626'); P.px(ox + 4, oy + 4, '#6e4626'); P.px(ox + 1, oy + 5, '#6e4626'); } if (look === 3) P.px(ox + 2, oy + 1, '#ffffff'); if (look === 4) { P.px(ox + 2, oy + 1, '#ffffff'); P.px(ox + 4, oy + 3, '#fff0d0'); P.px(ox + 1, oy + 4, '#fff0d0'); } };
export const eggSprite = (look = 0) => sprite(`egg4:${look}`, 6, 7, P => egg(P, look, 0, 0));
// Build 606 (Cillian: keep the egg as it was): the pocket icon is the 16-pixel trio on straw, as from Build 316
export const henEggIcon = (look = 0) => sprite(`egg-icon4:${look}`, 16, 16, P => {
  P.rect(2, 11, 12, 3, '#c9a04a'); P.rect(1, 12, 14, 2, '#a8822e'); for (const x of [2, 5, 9, 12]) P.px(x, 11, '#e6c46a');
  egg(P, look, 5, 1); egg(P, look, 1, 5); egg(P, look, 9, 5);
});
// Build 448: what a fox leaves by the coop (20×11): two broken eggshells and a smear of yolk, feathers about, and a trail
// of paw prints going off
export const foxSignSprite = () => sprite('foxsign2', 20, 11, P => {
  const sh = '#fbf6ea', sd = '#d6cab2', ol = '#8a7a62', yk = '#f2b33d', yd = '#d98a1c', pw = '#3a2618', fe = '#f0ece4', fd = '#b8ae9c';
  P.rect(1, 6, 5, 3, sh); P.rect(1, 9, 5, 1, sd); P.px(0, 7, ol); P.px(0, 8, ol); P.px(6, 7, ol); P.px(6, 8, ol); P.rect(1, 10, 5, 1, ol); P.px(1, 5, sh); P.px(3, 5, sh); P.px(5, 5, sh); P.rect(2, 7, 3, 1, yk); P.px(3, 8, yd);   // a half shell, the yolk in it
  P.rect(8, 8, 3, 2, sh); P.rect(8, 10, 3, 1, sd); P.px(8, 7, sh); P.px(10, 7, sh); P.px(7, 9, ol); P.px(11, 9, ol); P.rect(5, 10, 3, 1, yk); P.px(4, 10, yd);   // the other, tipped, the yolk run out
  P.rect(2, 2, 3, 1, fe); P.px(5, 1, fd); P.rect(9, 4, 2, 1, fe); P.px(11, 3, fd); P.px(7, 1, fe);   // feathers
  for (const [x, y] of [[14, 9], [17, 6], [15, 2]]) { P.rect(x, y, 2, 2, pw); P.px(x - 1, y - 1, pw); P.px(x + 2, y - 1, pw); P.px(x, y - 2, pw); P.px(x + 1, y - 2, pw); }   // paw prints going off
});
export const henIcon = (look = 1) => sprite(`hen-icon${look}`, 16, 16, (P, ctx) => ctx.drawImage(henSprite(look, 0), 0, 1));
export const coopIcon = () => fitIcon('coop', coopSprite(1, 2));
export const barnIcon = () => fitIcon('barn', barnSprite(1, 1));   // Build 360
export const cowIcon = (kind = 'cow', look = 0) => sprite(`cow-icon${kind}${look}`, 16, 16, (P, ctx) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(cowSprite(look, 0, kind), 0, 3, 16, 10); });
// Build 327: the feeder (16×16): a wooden trough on two trestles, grain heaped in it by how full it is (0 empty, 1 some, 2 full)
export function feederSprite(feed = 0, level = 0) {   // Build 489: II with a hopper over the trough
  return sprite(`feeder${feed}${level}`, 16, 16, P => {
    const W = '#b98250', Wl = '#8f5f34', Wh = '#d6a26a', D = '#4a2c16', G = '#e2b648', Gh = '#f4d880', Gd = '#b88a2e';
    P.rect(1, 14, 14, 2, 'rgba(30,20,10,0.28)');
    for (const x of [2, 12]) { P.rect(x, 10, 2, 5, Wl); P.px(x, 14, D); P.px(x + 1, 14, D); }   // the trestles
    P.rect(1, 6, 14, 2, D); P.rect(2, 7, 12, 1, '#2a1a10');   // the open top, dark inside
    if (feed) { P.rect(2, 7, 12, 1, G); P.px(4, 7, Gh); P.px(9, 7, Gh); if (feed > 1) { P.rect(3, 6, 10, 1, G); P.rect(5, 5, 6, 1, G); P.px(6, 5, Gh); P.px(8, 6, Gh); P.px(11, 6, Gd); } }
    P.rect(1, 8, 14, 4, W); P.rect(1, 8, 14, 1, Wh); P.rect(1, 11, 14, 1, Wl); P.rect(0, 7, 1, 5, Wl); P.rect(15, 7, 1, 5, D); P.px(5, 9, Wl); P.px(10, 10, Wl);   // the trough's front planks
    if (level >= 1) { P.rect(4, 0, 8, 6, '#6e7680'); P.rect(4, 0, 8, 1, '#9aa3ad'); P.rect(11, 0, 1, 6, '#4a5058'); P.rect(6, 6, 4, 1, '#4a5058'); P.rect(5, 1, 2, 3, G); P.px(5, 1, Gh); P.rect(3, 3, 1, 9, D); P.rect(12, 3, 1, 9, D); }   // the hopper on legs, grain in its window
  });
}
export const feederIcon = (level = 0) => feederSprite(2, level);
// The generator (16×20): a boxed motor in red iron on skids, a coil window, a stack; frames puff. Tiers change the
// shape (Build 87): II bolts a flywheel on the side, III is a longer block with a gold rim, two windows and two stacks.
export function generatorSprite(frame = 0, level = 0) {
  return sprite(`generator${frame}:${level}`, 16, 20, P => {
    P.rect(1, 18, 14, 2, 'rgba(30,20,10,0.28)');
    const lit = frame ? PAL.gold : PAL.metal;
    if (level < 2) {
      P.rect(2, 9, 12, 9, PAL.roofDark); P.rect(3, 10, 10, 7, PAL.roof); P.rect(3, 10, 10, 1, '#d9736a');
      P.rect(4, 12, 4, 4, PAL.metalDark); P.rect(5, 13, 2, 2, lit);
      P.rect(9, 12, 3, 1, PAL.metalDark); P.rect(9, 14, 3, 1, PAL.metalDark);
      P.rect(12, 3, 2, 7, PAL.metalDark); P.px(12, 3, PAL.metal); P.rect(11, 2, 4, 1, PAL.metalDark);
    } else {
      P.rect(1, 8, 14, 10, PAL.roofDark); P.rect(2, 9, 12, 8, PAL.roof); P.rect(1, 8, 14, 1, PAL.gold); P.rect(2, 9, 12, 1, '#d9736a');
      for (const x of [3, 9]) { P.rect(x, 11, 4, 4, PAL.metalDark); P.rect(x + 1, 12, 2, 2, lit); }
      for (const x of [4, 11]) { P.rect(x, 2, 2, 6, PAL.metalDark); P.px(x, 2, PAL.metal); P.rect(x - 1, 1, 4, 1, PAL.metalDark); }
    }
    if (level === 1) {   // the flywheel, its spoke turning with the frame
      P.rect(0, 11, 5, 5, PAL.metalDark); P.rect(1, 12, 3, 3, PAL.metal); P.px(2, 13, PAL.outline);
      if (frame === 1) P.px(2, 12, PAL.metalLight); else if (frame === 2) P.px(3, 13, PAL.metalLight); else P.px(2, 14, PAL.metalLight);
    }
    P.rect(1, 16, 1, 2, PAL.woodDark); P.rect(14, 16, 1, 2, PAL.woodDark);
    if (frame) { const y = frame === 1 ? 0 : 1, xs = level === 2 ? [5, 12] : [13]; for (const x of xs) { P.px(x, y, 'rgba(120,120,130,0.8)'); P.px(x + 1, y, 'rgba(120,120,130,0.5)'); } }
  }, 'own');
}
// Build 307: the Power Station (32×40, four tiles): the generator's red iron grown into an engine house on a concrete
// plinth, gold rim along the eaves, three coil windows that glow while it runs, a big flywheel in the middle turning with
// the frame, louvred vents either side, two tall stacks banded in gold, and the insulators on the roof the power leaves by.
export function powerStationSprite(frame = 0) {
  return sprite(`station${frame}`, 32, 40, P => {
    const lit = frame ? PAL.gold : PAL.metal, conc = '#9a958a', concHi = '#c2bdb0', concLo = '#6a665e';
    P.rect(1, 37, 31, 3, 'rgba(30,20,10,0.28)');
    P.rect(1, 32, 30, 6, conc); P.rect(1, 32, 30, 1, concHi); P.rect(1, 37, 30, 1, concLo); for (const x of [8, 16, 24]) P.rect(x, 33, 1, 4, concLo);   // the plinth
    for (const x of [6, 23]) { P.rect(x, 1, 3, 14, PAL.metalDark); P.rect(x, 1, 1, 14, PAL.metal); P.rect(x - 1, 0, 5, 1, PAL.metalDark); P.rect(x, 5, 3, 1, PAL.gold); }   // the stacks
    P.rect(2, 13, 28, 20, PAL.roofDark); P.rect(3, 14, 26, 18, PAL.roof); P.rect(2, 13, 28, 1, PAL.gold); P.rect(3, 14, 26, 1, '#d9736a');   // the engine house
    for (const x of [11, 20]) P.rect(x, 15, 1, 17, PAL.roofDark);
    for (const x of [3, 9, 22, 28]) for (const y of [16, 30]) P.px(x, y, '#e8a090');   // rivets
    for (const x of [4, 13, 23]) { P.rect(x, 16, 5, 5, PAL.metalDark); P.rect(x + 1, 17, 3, 3, lit); }   // the coil windows
    for (let i = 0; i < 3; i++) { P.rect(4, 24 + i * 2, 5, 1, PAL.metalDark); P.rect(23, 24 + i * 2, 5, 1, PAL.metalDark); }   // the vents
    P.disc(16, 27, 4, PAL.metalDark); P.disc(16, 27, 3, PAL.metal); P.rect(15, 26, 2, 2, PAL.outline);   // the flywheel
    { const sp = [[15, 24], [18, 26], [16, 29], [13, 27]][frame % 4]; P.rect(sp[0], sp[1], 2, 2, PAL.metalLight); }
    for (const x of [13, 16, 19]) { P.rect(x, 9, 1, 4, PAL.woodDark); P.rect(x - 1, 9, 3, 1, '#ece4d2'); P.rect(x - 1, 11, 3, 1, '#ece4d2'); }   // the insulators
    if (frame) { const y = frame % 2 ? 0 : 1; for (const x of [7, 24]) { P.px(x, y, 'rgba(120,120,130,0.8)'); P.px(x + 1, y, 'rgba(120,120,130,0.5)'); } }
  });
}
// Build 308: the Water Tower (32×48, four tiles): a wooden tank banded in iron up on four steel legs with cross bracing,
// a slate cone for a roof, a ladder up the right leg, the riser pipe down the middle and the engine's grey block at its
// foot, puffing while it runs; a ripple of light runs round the tank's top when the water moves.
export function waterTowerSprite(frame = 0) {
  return sprite(`wtower${frame}`, 32, 48, P => {
    const wood = '#a8743f', woodHi = '#c99358', woodLo = '#7a522b', hoop = '#4a4f5c', slate = '#55607a', slateHi = '#7a87a3', slateLo = '#3b4458';
    P.rect(2, 45, 29, 3, 'rgba(30,20,10,0.28)');
    for (const x of [11, 19]) P.rect(x, 22, 2, 24, PAL.metalDark);   // the back legs
    for (let i = 0; i < 9; i++) { P.px(7 + i, 26 + i * 2, PAL.metalDark); P.px(24 - i, 26 + i * 2, PAL.metalDark); }   // the bracing
    P.rect(6, 32, 20, 1, PAL.metalDark);
    for (const x of [4, 26]) { P.rect(x, 22, 2, 24, PAL.metal); P.rect(x, 22, 1, 24, PAL.metalLight); P.rect(x - 1, 45, 4, 1, PAL.metalDark); }   // the front legs
    for (let y = 24; y < 45; y += 3) P.rect(28, y, 2, 1, PAL.woodDark); P.rect(30, 22, 1, 23, PAL.woodDark);   // the ladder
    P.rect(15, 22, 2, 18, PAL.metalDark); P.rect(15, 22, 1, 18, PAL.metal);   // the riser
    P.rect(10, 38, 12, 7, PAL.metalDark); P.rect(11, 39, 10, 5, PAL.metal); P.rect(11, 39, 10, 1, PAL.metalLight); P.rect(13, 41, 2, 2, frame ? PAL.gold : PAL.metalLight);   // the engine
    P.rect(19, 34, 2, 5, PAL.metalDark); P.rect(18, 33, 4, 1, PAL.metalDark);
    P.rect(2, 9, 28, 14, wood); for (let x = 4; x < 30; x += 3) P.rect(x, 9, 1, 14, woodLo); P.rect(2, 9, 2, 14, woodHi); P.rect(28, 9, 2, 14, woodLo);   // the tank's staves
    for (const y of [11, 16, 21]) P.rect(1, y, 30, 1, hoop);
    P.rect(1, 22, 30, 1, woodLo);
    for (let i = 0; i < 7; i++) P.rect(2 + i * 2, 8 - i, 28 - i * 4, 1, i < 2 ? slate : i % 2 ? slateHi : slate);   // the roof
    P.rect(1, 8, 30, 1, slateLo); P.rect(15, 0, 2, 2, PAL.metalDark);
    if (frame) { const k = frame % 4; P.rect(4 + k * 6, 9, 3, 1, '#9fd0f5'); const y = frame % 2 ? 31 : 32; P.px(20, y, 'rgba(120,120,130,0.8)'); P.px(21, y, 'rgba(120,120,130,0.5)'); }
  }, 'own');
}
// Build 307: the crew's plan for moving the station: a rolled-out blue sheet with the 2×2 square drawn on it in white
export function stationPlanIcon() {
  return sprite('stationplan', 16, 16, P => {
    P.rect(1, 3, 14, 11, '#2f5f9e'); P.rect(1, 3, 14, 1, '#4a7fc0'); P.rect(1, 13, 14, 1, '#234a7c');
    P.rect(0, 3, 1, 11, '#d8cfb8'); P.rect(15, 3, 1, 11, '#d8cfb8');   // the rolled ends
    P.rect(4, 5, 7, 7, '#e8eef8'); P.rect(5, 6, 5, 5, '#2f5f9e'); P.rect(7, 5, 1, 7, '#e8eef8'); P.rect(4, 8, 7, 1, '#e8eef8');
    P.rect(12, 6, 1, 1, '#e8eef8'); P.rect(12, 9, 1, 1, '#e8eef8'); P.px(13, 11, '#f6c453');
  });
}
// Build 310: emotes. Each a 9×9 pixel icon (drawn here, in the game's own palette: no emoji), shown in a speech bubble over
// the head; the body ones (wave, sit, lie down, tumble) move the figure instead and only have an icon on the wheel.
export const EMOTES = [
  { id: 'happy', name: 'Happy' }, { id: 'laugh', name: 'Laugh' }, { id: 'sad', name: 'Sad' }, { id: 'angry', name: 'Cross' },
  { id: 'wow', name: 'Oh!' }, { id: 'huh', name: 'Huh?' }, { id: 'sleepy', name: 'Sleepy' }, { id: 'thumbs', name: 'Good' },
  { id: 'wave', name: 'Wave', body: true, ms: 1600 }, { id: 'sit', name: 'Sit down', body: true, ms: Infinity }, { id: 'lie', name: 'Lie down', body: true, ms: Infinity }, { id: 'tumble', name: 'Tumble', body: true, ms: 1000 },
  // Build 319: goofier ones, the whole body
  { id: 'dance', name: 'Dance', body: true, ms: 2400 }, { id: 'jump', name: 'Jump for joy', body: true, ms: 1400 }, { id: 'spin', name: 'Spin', body: true, ms: 1300 }, { id: 'flex', name: 'Flex', body: true, ms: 1800 },
  { id: 'flop', name: 'Faceplant', body: true, ms: 1800 }, { id: 'facepalm', name: 'Facepalm', body: true, ms: 1600 }, { id: 'clap', name: 'Clap', body: true, ms: 1600 }, { id: 'chicken', name: 'Chicken', body: true, ms: 2200 },
  { id: 'fall', name: 'Fall over', body: true, ms: 1600, hidden: true },   // Build 830: drunk: not on the wheel, it happens to you
  { id: 'shrug', name: 'Shrug', body: true, ms: 1500 }, { id: 'salute', name: 'Salute', body: true, ms: 1400 },   // Build 508: the bow is gone (Cillian: it wasn't good); a facepalm in its place, a shrug and a salute besides
];
export function emoteIcon(id) {
  return sprite(`emote2:${id}`, 9, 9, P => {
    const O = '#3b2314', face = col => { for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const d = (x - 4) ** 2 + (y - 4) ** 2; if (d <= 17) P.px(x, y, d >= 11 ? O : col); } P.px(2, 2, '#fff6c8'); };
    if (id === 'happy') { face('#f6c453'); P.px(3, 3, O); P.px(5, 3, O); P.px(2, 5, O); P.px(6, 5, O); P.rect(3, 6, 3, 1, O); }
    else if (id === 'laugh') { face('#f6c453'); P.px(2, 3, O); P.px(3, 2, O); P.px(5, 2, O); P.px(6, 3, O); P.rect(2, 5, 5, 2, O); P.rect(3, 6, 3, 1, '#d9574a'); }
    else if (id === 'sad') { face('#f6c453'); P.px(3, 3, O); P.px(5, 3, O); P.rect(3, 5, 3, 1, O); P.px(2, 6, O); P.px(6, 6, O); P.px(2, 4, '#5aa8f0'); P.px(2, 5, '#5aa8f0'); }
    else if (id === 'angry') { face('#e8705e'); P.px(2, 2, O); P.px(3, 3, O); P.px(6, 2, O); P.px(5, 3, O); P.rect(3, 6, 3, 1, O); }
    else if (id === 'wow') { P.rect(3, 0, 3, 6, O); P.rect(4, 0, 1, 5, '#e0503f'); P.rect(3, 6, 3, 3, O); P.px(4, 7, '#e0503f'); }
    else if (id === 'huh') { const Q = '#3f8fd6'; P.rect(2, 0, 5, 1, O); P.px(1, 1, O); P.px(7, 1, O); P.rect(2, 1, 5, 1, Q); P.px(1, 2, O); P.px(2, 2, Q); P.px(6, 2, Q); P.px(7, 2, O); P.px(6, 3, Q); P.px(7, 3, O); P.rect(4, 4, 2, 1, Q); P.px(6, 4, O); P.px(4, 5, Q); P.px(3, 5, O); P.px(5, 5, O); P.rect(3, 7, 3, 2, O); P.px(4, 7, Q); }
    else if (id === 'sleepy') { const B = '#3f6fb6', L = '#8fb4e8'; P.rect(0, 4, 5, 1, B); P.px(3, 5, B); P.px(2, 6, B); P.px(1, 7, B); P.rect(0, 8, 5, 1, B); P.rect(5, 0, 4, 1, L); P.px(7, 1, L); P.px(6, 2, L); P.rect(5, 3, 4, 1, L); }   // Build 338: a big Z and a little one (the farmer's own eyes close)
    else if (id === 'thumbs') { const S = '#f1c7a1', D = '#c98f6a'; P.rect(3, 0, 2, 4, O); P.px(4, 1, S); P.px(4, 2, S); P.rect(1, 4, 7, 5, O); P.rect(2, 4, 5, 4, S); P.rect(5, 5, 2, 1, D); P.rect(5, 7, 2, 1, D); P.rect(0, 4, 1, 5, '#4b7fc4'); }
    else if (id === 'wave') { const S = '#f1c7a1'; P.rect(1, 3, 7, 6, O); for (const x of [1, 3, 5]) P.rect(x, 0, 3, 4, O); for (const x of [2, 4, 6]) P.rect(x, 1, 1, 3, S); P.rect(2, 4, 5, 4, S); P.rect(8, 4, 1, 3, O); P.px(7, 5, S); }
    else { const F = '#4b7fc4', H = '#f1c7a1';   // the body ones: a little figure
      if (id === 'sit') { P.rect(1, 0, 3, 3, H); P.rect(1, 3, 3, 3, F); P.rect(1, 6, 7, 2, '#4a3b6b'); P.rect(7, 6, 1, 3, '#3a2a1a'); P.rect(0, 8, 9, 1, O); }
      else if (id === 'lie') { P.rect(0, 4, 3, 3, H); P.rect(3, 4, 3, 3, F); P.rect(6, 5, 3, 2, '#4a3b6b'); P.rect(0, 8, 9, 1, O); }
      else if (id === 'dance') { const D = '#4a3b6b'; P.rect(4, 0, 2, 2, H); P.rect(4, 2, 2, 3, F); P.px(6, 1, H); P.px(7, 0, H); P.px(3, 3, H); P.px(2, 4, H); P.px(4, 5, D); P.px(4, 6, D); P.px(3, 7, D); P.px(5, 5, D); P.px(6, 6, D); P.px(7, 6, D); }   // Build 319
      else if (id === 'jump') { const D = '#4a3b6b'; P.rect(4, 1, 2, 2, H); P.rect(4, 3, 2, 2, F); P.px(3, 2, H); P.px(2, 1, H); P.px(6, 2, H); P.px(7, 1, H); P.px(3, 5, D); P.px(6, 5, D); P.rect(1, 8, 7, 1, O); }
      else if (id === 'spin') { P.rect(4, 0, 2, 2, H); P.rect(4, 2, 2, 4, F); P.rect(4, 6, 2, 2, '#4a3b6b'); for (const [x, y] of [[1, 5], [1, 4], [2, 3], [7, 2], [8, 3], [8, 4], [0, 6], [8, 1]]) P.px(x, y, O); }
      else if (id === 'flex') { P.rect(3, 0, 3, 2, H); P.rect(3, 3, 3, 3, F); P.px(1, 3, F); P.px(2, 3, F); P.px(1, 2, H); P.px(1, 1, H); P.px(6, 3, F); P.px(7, 3, F); P.px(7, 2, H); P.px(7, 1, H); P.rect(3, 6, 1, 2, '#4a3b6b'); P.rect(5, 6, 1, 2, '#4a3b6b'); }
      else if (id === 'flop') { P.rect(0, 5, 5, 2, F); P.rect(5, 5, 2, 2, H); P.rect(0, 7, 9, 1, O); P.px(4, 2, '#f6c453'); P.px(6, 1, '#f6c453'); P.px(8, 3, '#f6c453'); }
      else if (id === 'facepalm') { P.rect(3, 1, 3, 3, H); P.rect(3, 4, 3, 3, F); P.rect(1, 2, 2, 1, '#d9a784'); P.px(2, 1, '#d9a784'); P.px(2, 3, '#d9a784'); P.px(6, 4, F); P.px(6, 5, F); P.rect(3, 7, 1, 1, '#4a3b6b'); P.rect(5, 7, 1, 1, '#4a3b6b'); P.rect(0, 8, 9, 1, O); }   // Build 508: the hand up over the face
      else if (id === 'shrug') { P.rect(3, 0, 3, 3, H); P.rect(3, 3, 3, 3, F); P.px(2, 3, F); P.px(1, 2, H); P.px(6, 3, F); P.px(7, 2, H); P.rect(3, 6, 1, 2, '#4a3b6b'); P.rect(5, 6, 1, 2, '#4a3b6b'); P.px(8, 0, O); P.px(8, 1, O); P.px(7, 0, O); P.rect(0, 8, 9, 1, O); }   // Build 508: palms up, a question in the corner
      else if (id === 'salute') { P.rect(3, 0, 3, 3, H); P.rect(3, 3, 3, 3, F); P.px(2, 3, F); P.px(6, 3, F); P.rect(6, 1, 1, 2, H); P.px(5, 0, H); P.rect(3, 6, 1, 2, '#4a3b6b'); P.rect(5, 6, 1, 2, '#4a3b6b'); P.rect(0, 8, 9, 1, O); }   // Build 508: the hand at the brow
      else if (id === 'clap') { P.rect(0, 2, 4, 7, O); P.rect(1, 3, 2, 5, H); P.rect(5, 2, 4, 7, O); P.rect(6, 3, 2, 5, H); P.px(1, 7, '#d9a784'); P.px(7, 7, '#d9a784'); P.px(4, 0, '#f6c453'); P.px(4, 2, '#f6c453'); P.px(3, 1, '#f6c453'); P.px(5, 1, '#f6c453'); }   // two palms meeting, a spark between
      else if (id === 'chicken') { P.rect(1, 3, 5, 4, '#f7f2e8'); P.rect(4, 1, 3, 3, '#f7f2e8'); P.px(4, 0, '#e0453a'); P.px(5, 0, '#e0453a'); P.px(7, 2, '#f2b33d'); P.px(8, 2, '#f2b33d'); P.px(5, 2, O); P.px(6, 4, '#e0453a'); P.rect(2, 7, 1, 2, '#e8a33a'); P.rect(4, 7, 1, 2, '#e8a33a'); P.px(1, 3, '#d9cdb6'); P.px(2, 6, '#d9cdb6'); }
      else { P.rect(3, 3, 3, 3, F); P.px(4, 4, H); for (const [x, y] of [[1, 1], [2, 0], [6, 0], [7, 1], [8, 3], [7, 7], [6, 8], [2, 8], [1, 7], [0, 5]]) P.px(x, y, O); P.px(8, 2, O); P.px(7, 2, O); }
    }
  });
}
// the speech bubble an emote shows in (13×12): white, outlined, a tail down toward the head
export function emoteBubble(id) {
  return sprite(`bubble2:${id}`, 13, 13, (P, ctx) => {
    const O = '#3b2314'; P.rect(1, 0, 11, 1, O); P.rect(0, 1, 1, 9, O); P.rect(12, 1, 1, 9, O); P.rect(1, 10, 11, 1, O); P.rect(1, 1, 11, 9, '#fffdf6'); P.rect(1, 9, 11, 1, '#e6dccb');
    P.rect(4, 10, 3, 1, '#fffdf6'); P.px(4, 11, O); P.px(6, 11, O); P.px(5, 11, '#fffdf6'); P.px(5, 12, O); P.px(3, 10, O); P.px(7, 10, O);
    ctx.drawImage(emoteIcon(id), 2, 1);
  });
}
// Build 247: the fuel tank (16×24): a red drum up on steel legs, banded, a sight glass showing how full, the hose and its
// nozzle hung at the side. fill 0..4
// Build 358: a solar panel (16×20) on its stand, tilted to the sun, a glint on its cells while it makes power (sun 0..2)
export function solarSprite(sun = 0) {
  return sprite(`solar${sun}`, 16, 20, P => {
    const fr = '#a7afbf', frD = '#5c6273', cell = '#1d3566', grid = '#36589a', glint = '#a9ccff';
    P.rect(1, 18, 14, 2, 'rgba(30,20,10,0.28)');
    P.rect(3, 12, 1, 7, frD); P.rect(12, 12, 1, 7, frD); P.rect(7, 13, 2, 6, frD); P.px(7, 13, fr); P.rect(3, 15, 10, 1, frD);   // the stand
    P.rect(1, 3, 14, 10, fr); P.rect(1, 12, 14, 1, frD); P.rect(15, 4, 1, 8, frD);
    P.rect(2, 4, 12, 8, cell); for (const x of [5, 8, 11]) P.rect(x, 4, 1, 8, grid); for (const y of [6, 9]) P.rect(2, y, 12, 1, grid);
    if (sun) { P.px(3, 5, glint); P.px(4, 5, glint); P.px(3, 4, glint); if (sun > 1) { P.px(9, 7, glint); P.px(10, 7, glint); P.px(12, 10, glint); } }
  }, 'own');
}
// Build 358: a battery (16×18): a squat green box, its terminals on top, four bars for its charge (fill 0..4)
export function batterySprite(fill = 0) {
  return sprite(`battery${fill}`, 16, 18, P => {
    const body = '#3f5a4c', hi = '#5f8270', lo = '#2a3d33', deep = '#1c2a23';
    P.rect(1, 16, 14, 2, 'rgba(30,20,10,0.28)');
    P.rect(1, 5, 14, 11, body); P.rect(1, 5, 14, 1, hi); P.rect(1, 6, 1, 9, hi); P.rect(14, 6, 1, 10, lo); P.rect(1, 15, 14, 1, deep);
    P.rect(3, 3, 3, 2, '#b84a3c'); P.px(4, 2, '#e07f72'); P.rect(10, 3, 3, 2, '#3a3f4d'); P.px(11, 2, '#8b93a6');   // + and -
    P.rect(4, 8, 9, 5, deep); for (let i = 0; i < 4; i++) P.rect(5 + i * 2, 9, 1, 3, i < fill ? (fill === 1 ? '#e0762a' : '#7bd88f') : '#2f4239');
  }, 'own');
}
// Build 358: solar cable along the ground, off to one side of the posts (1 up, 2 right, 4 down, 8 left); its marks light while the sun runs in it
export function cableSprite(mask = 0, live = false) {
  return sprite(`cable${mask}${live ? 'l' : ''}`, 16, 16, P => {
    const c = '#22222b', h = live ? '#e8c35a' : '#4b4b58', sh = 'rgba(20,15,10,0.25)';
    const H = (a, b) => { P.rect(a, 13, b - a, 1, c); P.rect(a, 14, b - a, 1, sh); for (let x = a + 1; x < b; x += 4) P.px(x, 13, h); };
    const V = (a, b) => { P.rect(4, a, 1, b - a, c); P.rect(5, a, 1, b - a, sh); for (let y = a + 1; y < b; y += 4) P.px(4, y, h); };
    if (mask & 8) H(0, 5); if (mask & 2) H(4, 16); if (mask & 1) V(0, 14); if (mask & 4) V(13, 16);
    if (!mask) { P.rect(2, 11, 5, 1, c); P.rect(2, 14, 5, 1, c); P.rect(2, 11, 1, 4, c); P.rect(6, 11, 1, 4, c); }   // a coil, laid on its own
    P.rect(3, 12, 3, 3, c); P.px(4, 13, h);   // the joint
  });
}
export function fuelTankSprite(fill = 0) {
  return sprite(`fueltank${fill}`, 16, 24, P => {
    const red = '#b84a3c', hi = '#e07f72', lo = '#8f3730', deep = '#6a2620', steel = '#5c6273', steelHi = '#8b93a6', steelLo = '#3a3f4d';
    P.rect(1, 22, 14, 2, 'rgba(30,20,10,0.28)');
    for (const x of [2, 12]) { P.rect(x, 13, 2, 10, steel); P.rect(x, 13, 1, 10, steelHi); P.rect(x - 1, 22, 4, 1, steelLo); }
    for (let i = 0; i < 4; i++) { P.px(4 + i, 15 + i, steelLo); P.px(11 - i, 15 + i, steelLo); }   // the cross brace
    P.rect(4, 19, 8, 1, steelLo);
    P.rect(1, 3, 14, 10, red); P.rect(0, 4, 1, 8, lo); P.rect(15, 4, 1, 8, deep);   // the drum
    P.rect(1, 3, 14, 1, hi); P.rect(1, 4, 13, 1, hi); P.rect(1, 10, 14, 2, lo); P.rect(1, 12, 14, 1, deep);
    P.rect(4, 3, 1, 10, deep); P.rect(11, 3, 1, 10, deep);   // the bands
    P.rect(6, 1, 4, 2, steel); P.rect(6, 1, 4, 1, steelHi); P.px(7, 0, steel); P.px(8, 0, steel);   // the filler cap
    P.rect(6, 5, 4, 6, steelLo); P.rect(7, 6, 2, 4, '#23262f'); if (fill) P.rect(7, 10 - fill, 2, fill, fill === 1 ? '#e0762a' : '#f6c453');   // the sight glass
    P.rect(8, 13, 1, 3, steelLo); P.rect(9, 15, 2, 1, '#23262f'); P.rect(11, 15, 1, 5, '#23262f'); P.px(10, 20, '#23262f'); P.px(9, 19, steelHi); P.px(9, 18, steel);   // the hose
  }, 'own');
}
// Build 349: the water filter (16×24): two pale pressure vessels on a steel skid, the line's water in and out through blue
// pipe at its foot, a gauge, and a lamp: green while it runs, dark when it doesn't; drops in the sight tube as it works
// Build 414: the Filtration plant, four filters built into one on a 2×2: a concrete pad, two rows of white pressure vessels
// on a steel skid, a blue manifold between them, the control box with its lamp; running, water glints in the manifold
export function plantSprite(on = false, frame = 0) {
  return sprite(`fplant${on ? 1 : 0}${on ? frame % 3 : 0}`, 32, 40, P => {
    const wh = '#e9eef2', whHi = '#ffffff', whLo = '#b9c4cc', steel = '#5c6273', steelHi = '#8b93a6', steelLo = '#3a3f4d', blue = '#3f8fd6', blueLo = '#2a6aa6', pad = '#a9a59b';
    P.rect(0, 38, 32, 2, 'rgba(30,20,10,0.28)'); P.rect(0, 30, 32, 8, pad); P.rect(0, 30, 32, 1, '#c4c0b6'); P.rect(0, 37, 32, 1, '#8f8b82');
    P.rect(1, 27, 30, 4, steel); P.rect(1, 27, 30, 1, steelHi); P.rect(1, 30, 30, 1, steelLo);   // the skid
    for (const [y0, h] of [[6, 21], [13, 15]]) for (let k = 0; k < 4; k++) { const x0 = 2 + k * 7; P.rect(x0, y0, 5, h, wh); P.rect(x0, y0, 1, h, whHi); P.rect(x0 + 3, y0, 1, h, whLo); P.rect(x0 + 4, y0, 1, h, '#8d99a3'); P.rect(x0, y0, 5, 1, whLo); P.rect(x0 + 1, y0 - 1, 3, 1, steelLo); }
    P.rect(1, 22, 30, 2, blueLo); P.rect(1, 22, 30, 1, blue);   // the manifold
    if (on) for (let k = 0; k < 4; k++) P.px(3 + k * 7 + frame * 2, 22, '#bfe9f7');
    P.rect(24, 1, 7, 6, steel); P.rect(25, 2, 5, 3, '#2a2f36'); P.px(26, 3, on ? '#7ee07a' : '#d9453d'); P.rect(27, 7, 1, 3, steelLo);   // the control box
  }, 'rgba(25,30,40,0.85)');
}
// Build 620: the filter's body, drawn at an offset so the Twin filter can be two of them
function desalBody(P, ox, oy, on, frame, lamp = true) {
  const wh = '#e9eef2', whHi = '#ffffff', whLo = '#b9c4cc', whDeep = '#8d99a3', steel = '#5c6273', steelHi = '#8b93a6', steelLo = '#3a3f4d', blue = '#3f8fd6', ink = '#23262f';
  const R = (x, y, w, h, c) => P.rect(ox + x, oy + y, w, h, c), X = (x, y, c) => P.px(ox + x, oy + y, c);
  R(1, 22, 14, 2, 'rgba(30,20,10,0.28)');
  R(1, 19, 14, 3, steel); R(1, 19, 14, 1, steelHi); R(1, 21, 14, 1, steelLo);   // the skid
  R(6, 6, 4, 13, steelLo); R(6, 6, 4, 1, steel); R(7, 7, 2, 11, steel); R(7, 7, 1, 11, steelHi);   // the frame between them
  for (const x0 of [1, 10]) { R(x0, 4, 5, 15, wh); R(x0, 4, 1, 15, whHi); R(x0 + 3, 4, 1, 15, whLo); R(x0 + 4, 4, 1, 15, whDeep);   // a vessel, lit from the left
    R(x0 + 1, 3, 3, 1, wh); X(x0 + 1, 3, whHi); X(x0 + 2, 2, whLo);   // its domed top
    R(x0, 7, 5, 1, whDeep); R(x0, 15, 5, 1, whDeep); }   // the bands
  R(0, 17, 1, 2, blue); R(15, 17, 1, 2, blue); R(5, 17, 6, 2, blue); R(5, 17, 6, 1, '#7fb4e6'); X(0, 17, '#7fb4e6'); X(15, 17, '#7fb4e6');   // the line's water in, across and out
  R(6, 9, 4, 4, ink); R(7, 10, 2, 2, '#f4f6fa'); X(8, 10, ink);   // the gauge
  if (lamp) { R(7, 4, 2, 2, ink); X(7, 4, on ? '#b8f5a8' : steelLo); X(8, 4, on ? '#5cd65c' : '#3a3f4d'); X(7, 5, on ? '#5cd65c' : '#3a3f4d'); X(8, 5, on ? '#2f9a3a' : '#2a2e38'); }   // the lamp
  R(8, 14, 1, 3, '#cfe3ee'); if (on) X(8, 14 + frame % 3, blue);   // the sight tube
}
export function desalSprite(on = false, frame = 0) {
  return sprite(`desal${on ? 1 : 0}${on ? frame % 3 : 0}`, 16, 24, P => desalBody(P, 0, 0, on, frame), 'own');
}
// Build 620: the Twin filter, two filters built into one on a 1×2: across, two units on one long skid with the water
// piped between them and one lamp, or down, one unit behind the other
export function twinSprite(on = false, frame = 0, dir = 'h') {
  const v = dir === 'v';
  return sprite(`ftwin${dir}${on ? 1 : 0}${on ? frame % 3 : 0}`, v ? 16 : 32, v ? 40 : 24, P => {
    const steel = '#5c6273', steelHi = '#8b93a6', steelLo = '#3a3f4d', blue = '#3f8fd6';
    if (v) { desalBody(P, 0, 0, on, frame, false); P.rect(7, 19, 2, 4, '#2a6aa6'); P.rect(7, 19, 1, 4, blue); desalBody(P, 0, 16, on, frame); }   // the far unit, the water down to the near one in front
    else { desalBody(P, 0, 0, on, frame, false); desalBody(P, 16, 0, on, frame); P.rect(1, 19, 30, 3, steel); P.rect(1, 19, 30, 1, steelHi); P.rect(1, 21, 30, 1, steelLo); P.rect(14, 17, 4, 2, blue); P.rect(14, 17, 4, 1, '#7fb4e6'); P.rect(14, 9, 4, 2, steelLo); P.rect(14, 9, 4, 1, steel); }   // one skid, the water across between them, a crossbar
  }, 'own');
}
// Build 349: the water tank (16×24): a round corrugated tank of galvanised steel on a low stand, a cone lid with its inlet,
// a brass tap at the foot and a sight gauge showing how full (fill 0..4), blue when the water in it is clean, grey-green brackish
export function cisternSprite(fill = 0, clean = false) {
  return sprite(`cistern2${fill}${clean ? 'c' : 'b'}`, 16, 24, P => {   // 615: the empty gauge dark, so empty reads empty
    const g = '#a9b4bc', gHi = '#d6dde2', gLo = '#7f8a93', gDeep = '#5e6870', wood = '#7a5230', woodLo = '#5a3a1e', brass = '#d9a84e', brassLo = '#a07a2e', ink = '#23262f';
    P.rect(1, 22, 14, 2, 'rgba(30,20,10,0.28)');
    P.rect(1, 20, 14, 2, wood); P.rect(1, 21, 14, 1, woodLo);   // the stand
    P.rect(1, 6, 14, 14, g); P.rect(1, 6, 2, 14, gHi); P.rect(12, 6, 2, 14, gLo); P.rect(14, 6, 1, 14, gDeep); P.rect(0, 7, 1, 12, gLo); P.rect(15, 7, 1, 12, gDeep);   // the drum, lit from the left
    for (let y = 8; y < 20; y += 2) { P.rect(1, y, 14, 1, gLo); P.rect(1, y, 2, 1, g); }   // the corrugations
    P.rect(2, 4, 12, 2, gLo); P.rect(2, 4, 12, 1, g); P.rect(4, 3, 8, 1, gHi); P.rect(6, 2, 4, 1, g); P.rect(7, 1, 2, 1, gLo);   // the cone lid and its inlet
    P.rect(3, 9, 2, 9, gDeep); P.rect(3, 10, 2, 7, '#3c444c'); P.rect(3, 10, 1, 7, '#4e5860'); if (fill) P.rect(3, 17 - Math.round(fill * 7 / 4), 2, Math.round(fill * 7 / 4), clean ? '#3f8fd6' : '#7f9a7a');   // the sight gauge: dark glass, the water up it (615: it was pale, and read as full)
    P.rect(9, 17, 3, 1, brass); P.rect(11, 17, 1, 2, brassLo); P.px(10, 16, brassLo); P.px(9, 16, ink);   // the tap
  }, 'own');
}
// Build 786: the Big water tank on its 2×2: a broad corrugated drum on a stone pad, a cone roof with a hatch, a ladder, a long sight gauge and a brass tap
export function bigTankSprite(fill = 0, clean = false) {
  return sprite(`bigtank${fill}${clean ? 'c' : 'b'}`, 32, 44, P => {
    const g = '#a9b4bc', gHi = '#d6dde2', gMid = '#96a2ab', gLo = '#7f8a93', gDeep = '#5e6870', brass = '#d9a84e', brassLo = '#a07a2e', stone = '#a9a59b';
    P.rect(1, 41, 30, 3, 'rgba(30,20,10,0.28)');
    P.rect(1, 38, 30, 4, stone); P.rect(1, 38, 30, 1, '#c4c0b6'); P.rect(1, 41, 30, 1, '#7d796f'); for (const x of [8, 16, 24]) P.rect(x, 39, 1, 2, '#8f8b82');   // the pad
    P.rect(2, 11, 28, 27, g); P.rect(2, 11, 3, 27, gHi); P.rect(5, 11, 4, 27, '#bcc6cd'); P.rect(20, 11, 5, 27, gMid); P.rect(25, 11, 3, 27, gLo); P.rect(28, 11, 2, 27, gDeep);   // the drum turning from the light
    for (let y = 13; y < 38; y += 3) { P.rect(2, y, 28, 1, gLo); P.rect(2, y, 3, 1, g); P.rect(25, y, 5, 1, gDeep); }   // the corrugations
    for (const y of [19, 31]) { P.rect(1, y, 30, 2, gLo); P.rect(1, y, 30, 1, gMid); P.rect(1, y, 5, 1, gHi); P.rect(26, y, 5, 2, gDeep); for (let x = 4; x < 30; x += 5) P.px(x, y + 1, '#4a535b'); }   // two riveted bands
    P.rect(1, 9, 30, 2, gLo); P.rect(1, 9, 30, 1, gMid); P.rect(1, 9, 8, 1, gHi);   // the eave
    for (let k = 0; k < 6; k++) { const x = 3 + k * 2, n = 26 - k * 4; P.rect(x, 8 - k, n, 1, k % 2 ? g : gMid); P.rect(x, 8 - k, Math.max(1, Math.round(n * 0.28)), 1, gHi); P.rect(x + n - Math.max(1, Math.round(n * 0.25)), 8 - k, Math.max(1, Math.round(n * 0.25)), 1, gLo); }   // the cone roof
    P.rect(13, 1, 6, 2, gDeep); P.rect(13, 1, 6, 1, gMid); P.rect(14, 0, 3, 1, gLo);   // the hatch
    P.rect(21, 11, 1, 27, '#4a535b'); P.rect(25, 11, 1, 27, '#4a535b'); for (let y = 13; y < 38; y += 3) P.rect(22, y, 3, 1, '#c9d1d7');   // the ladder
    P.rect(7, 14, 4, 21, gDeep); P.rect(8, 15, 2, 19, '#3c444c'); P.rect(8, 15, 1, 19, '#4e5860');   // the sight gauge
    if (fill) { const h = Math.round(fill * 19 / 8), y = 34 - h; P.rect(8, y, 2, h, clean ? '#3f8fd6' : '#7f9a7a'); P.rect(8, y, 1, h, clean ? '#7fb4e6' : '#a3b99c'); }
    P.rect(14, 34, 4, 1, brass); P.rect(17, 34, 1, 3, brassLo); P.rect(15, 32, 1, 2, brassLo); P.rect(14, 32, 3, 1, brass);   // the tap
  }, 'own');
}
// The picker (16×20): a post with a jointed arm and a basket at its foot; frames swing the arm; `full` shows crops.
// Tiers change the shape (Build 87): I is a wooden post, one arm and a wicker basket; II a steel post, an arm with a claw
// and a banded crate; III two arms working opposite ways, a steel bin with a gold rim and a lamp on top.
const CROPS3 = ['#e86a6a', '#f6c453', '#8fd36a'];
export function pickerSprite(frame = 0, full = false, level = 0) {
  return sprite(`picker2:${frame}${full ? 'f' : ''}${level}`, 16, 20, P => {
    P.rect(3, 18, 11, 2, 'rgba(30,20,10,0.28)');
    const claw = (x, y) => { P.px(x - 1, y, PAL.outline); P.px(x + 1, y, PAL.outline); P.px(x, y - 1, PAL.metalDark); };
    if (level === 0) {
      P.rect(7, 7, 2, 11, PAL.woodDark); P.rect(7, 7, 1, 11, PAL.wood);
      P.rect(6, 6, 4, 2, PAL.metalDark); P.px(6, 6, PAL.metalLight);
      if (frame < 0) {}   // the boom is out: the game draws it
      else if (frame === 1) { P.line(8, 7, 13, 3, PAL.wood); P.line(13, 3, 15, 5, PAL.woodDark); P.px(15, 6, PAL.outline); }
      else { P.line(8, 7, 2, 10, PAL.wood); P.line(2, 10, 1, 14, PAL.woodDark); P.px(1, 15, PAL.outline); }
      P.rect(9, 14, 6, 4, '#8a6230'); P.rect(10, 15, 4, 2, '#c9a35a'); P.px(11, 15, '#a57f3c'); P.px(13, 16, '#a57f3c');   // wicker
      if (full) CROPS3.forEach((c, i) => P.px(10 + i * 2, 14, c));
      return;
    }
    P.rect(7, 4, 2, 14, PAL.metalDark); P.rect(7, 4, 1, 14, PAL.metal); P.rect(4, 17, 7, 1, PAL.metalDark);   // steel post on a plate
    P.rect(6, 3, 4, 2, PAL.metalDark); P.px(6, 3, PAL.metalLight);
    const down = () => { P.line(8, 4, 3, 7, PAL.metal); P.line(3, 7, 2, 11, PAL.metalDark); claw(2, 12); };
    const up = () => { P.line(8, 4, 13, 1, PAL.metal); P.line(13, 1, 14, 4, PAL.metalDark); claw(14, 5); };
    const upL = () => { P.line(8, 4, 3, 1, PAL.metal); P.line(3, 1, 1, 3, PAL.metalDark); claw(1, 4); };
    const downR = () => { P.line(8, 4, 12, 7, PAL.metal); P.line(12, 7, 12, 10, PAL.metalDark); claw(12, 11); };
    if (frame < 0) {}
    else if (level === 1) { if (frame === 1) up(); else down(); }
    else { if (frame === 1) { upL(); downR(); } else { down(); up(); } }
    if (level === 2) { P.px(7, 1, '#ffe680'); P.px(8, 1, PAL.gold); P.rect(7, 2, 2, 1, PAL.metalDark); }   // the lamp
    if (level === 1) { P.rect(9, 12, 7, 6, PAL.woodDark); P.rect(10, 13, 5, 4, PAL.wood); P.rect(9, 14, 7, 1, PAL.metalDark); }
    else { P.rect(9, 12, 7, 6, PAL.metalDark); P.rect(10, 13, 5, 4, PAL.metal); P.rect(9, 12, 7, 1, PAL.gold); }
    if (full) CROPS3.forEach((c, i) => P.px(10 + i * 2, 12, c));
  }, 'own');
}
// The planter (16×20): a seed drill. A funnel of seed over a tube down to a coulter disc that cuts the bed; frames drop a
// seed; `full` shows seed at the lip. Tiers (Build 87): I a wooden funnel on two legs; II a wider steel funnel, two tubes,
// two discs on a bar; III twin funnels, three discs, a gold band and a lamp.
export function planterSprite(frame = 0, full = false, level = 0) {
  return sprite(`planter3:${frame}${full ? 'f' : ''}${level}`, 16, 20, P => {
    P.rect(2, 18, 12, 2, 'rgba(30,20,10,0.28)');
    const steel = level > 0, edge = steel ? PAL.metalDark : PAL.woodDark, fill = steel ? PAL.metal : PAL.wood, rim = steel ? PAL.metalLight : PAL.woodLight;
    const funnel = (x0, w, y0, rows) => { for (let r = 0; r < rows; r++) { const ww = Math.max(2, w - r * 2); P.rect(x0 + (w - ww) / 2, y0 + r, ww, 1, edge); if (ww > 2) P.rect(x0 + (w - ww) / 2 + 1, y0 + r, ww - 2, 1, fill); } P.rect(x0, y0, w, 1, rim); };
    const disc = x => { P.rect(x - 1, 15, 3, 3, PAL.metalDark); P.px(x, 16, PAL.metalLight); };
    const seedC = '#d9a84e', soil = '#5e4a2a';
    if (level === 0) {
      P.line(3, 5, 2, 17, PAL.woodDark); P.line(12, 5, 13, 17, PAL.woodDark);   // legs
      funnel(2, 12, 3, 6); P.rect(7, 9, 2, 6, PAL.metalDark); P.px(7, 9, PAL.metal); disc(8);
      if (full) { P.px(5, 4, soil); P.px(8, 4, seedC); P.px(10, 4, soil); }
      if (frame) P.px(8, 14, seedC);
      return;
    }
    P.rect(1, 6, 1, 12, edge); P.rect(14, 6, 1, 12, edge); P.rect(1, 14, 14, 1, edge);   // the frame and its bar
    if (level === 1) { funnel(2, 12, 2, 4); P.rect(3, 6, 10, 2, PAL.metalDark); P.rect(4, 6, 8, 1, PAL.metal); P.rect(4, 8, 1, 6, PAL.metalDark); P.rect(11, 8, 1, 6, PAL.metalDark); disc(4); disc(11); }   // a trough under the funnel, two drop tubes
    else {
      funnel(1, 7, 2, 4); funnel(8, 7, 2, 4); P.rect(1, 2, 14, 1, PAL.gold);
      P.line(4, 6, 3, 13, PAL.metalDark); P.line(11, 6, 12, 13, PAL.metalDark); P.rect(7, 6, 2, 8, PAL.metalDark);
      disc(3); disc(8); disc(12); P.px(7, 0, '#ffe680'); P.px(8, 0, PAL.gold); P.rect(7, 1, 2, 1, PAL.metalDark);
    }
    if (full) { P.px(4, 3, soil); P.px(7, 3, seedC); P.px(11, 3, soil); }
    if (frame) for (const x of level === 1 ? [4, 11] : [3, 8, 12]) P.px(x, 14, seedC);
  }, 'own');
}
// The hopper (16×20): a funnel on legs with a spout; `full` shows crops at the lip.
export function hopperSprite(full = false) {
  return sprite(`hopper${full ? 'f' : ''}`, 16, 20, P => {
    P.rect(3, 18, 11, 2, 'rgba(30,20,10,0.28)');
    P.rect(2, 3, 12, 1, PAL.metalDark); P.rect(2, 4, 12, 6, PAL.metalDark); P.rect(3, 5, 10, 4, PAL.metal); P.rect(3, 5, 10, 1, PAL.metalLight);   // the mouth
    P.rect(4, 10, 8, 3, PAL.metalDark); P.rect(5, 10, 6, 2, PAL.metal);                               // narrowing
    P.rect(6, 13, 4, 3, PAL.metalDark); P.rect(7, 13, 2, 2, PAL.metal);                                // the spout
    P.rect(2, 10, 1, 8, PAL.metalDark); P.rect(13, 10, 1, 8, PAL.metalDark);                           // legs
    if (full) { P.px(5, 4, '#e86a6a'); P.px(7, 4, '#f6c453'); P.px(9, 4, '#8fd36a'); P.px(11, 4, '#e8a23b'); }
  }, 'own');
}
// Build 390: the cover rail (16×20): a steel rail on two short legs with a drum across it, a green motor at one end.
// `fill` 0 is an empty drum (bare steel), 1 some fleece wound on, 2 a fat white roll; `out` shows the fleece run off the
// drum down to the ground, as it does while it has beds covered.
export function coverRailSprite(fill = 0, out = false) {
  return sprite(`coverrail${fill}${out ? 'o' : ''}`, 16, 20, P => {
    P.rect(1, 18, 14, 2, 'rgba(30,20,10,0.28)');
    P.rect(1, 15, 14, 2, PAL.metalDark); P.rect(1, 15, 14, 1, PAL.metal);                                 // the rail
    P.rect(2, 9, 2, 7, PAL.metalDark); P.rect(12, 9, 2, 7, PAL.metalDark); P.px(2, 9, PAL.metal); P.px(12, 9, PAL.metal);   // legs
    const r = [1, 2, 3][fill], top = 10 - r, h = 2 * r + 1;
    if (fill) { P.rect(3, top, 10, h, '#cdd6e1'); P.rect(3, top, 10, 1, '#ffffff'); P.rect(3, top + 1, 10, Math.max(1, h - 3), '#eef2f7'); P.rect(3, top + h - 1, 10, 1, '#aab6c6'); }   // the fleece on the drum
    else { P.rect(3, 9, 10, 2, PAL.metal); P.rect(3, 9, 10, 1, PAL.metalLight); }                     // bare drum
    P.rect(2, 9, 1, 2, PAL.metalLight); P.rect(13, 9, 1, 2, PAL.metalLight);                          // its hubs
    P.rect(12, 4, 4, 4, '#2f6b3a'); P.rect(12, 4, 4, 1, '#4f9a5a'); P.px(15, 6, '#f6c453');             // the motor
    if (out) for (let y = 11; y < 15; y++) P.rect(4, y, 8, 1, y % 2 ? 'rgba(246,249,252,0.8)' : 'rgba(214,224,236,0.8)');   // fleece running off it
  }, 'own');
}
// Build 198: the crate pusher (16×20): a squat steel housing on skids, a red motor on its back, a hazard stripe, and a ram
// with a broad rubber-faced plate out front. `frame` 1 has the ram out, as it shoves a full crate onto the truck.
export function pusherSprite(frame = 0) {
  return sprite(`pusher${frame}`, 16, 20, P => {
    P.rect(1, 18, 14, 2, 'rgba(30,20,10,0.28)');
    P.rect(3, 4, 10, 3, PAL.metalDark); P.rect(4, 4, 8, 2, '#b8413a'); P.rect(4, 4, 8, 1, '#d9605a'); P.px(11, 5, '#7a2a24');   // the motor
    P.rect(2, 7, 12, 8, PAL.metalDark); P.rect(3, 8, 10, 6, PAL.metal); P.rect(3, 8, 10, 1, PAL.metalLight);                   // the housing
    for (let x = 3; x < 13; x++) for (let y = 11; y < 13; y++) P.px(x, y, ((x + y) >> 1) % 2 ? '#2b2620' : '#f6c453');          // the stripe
    P.rect(2, 15, 12, 1, PAL.metalDark); P.rect(1, 16, 2, 2, PAL.metalDark); P.rect(13, 16, 2, 2, PAL.metalDark);              // skids
    const d = frame ? 2 : 0;
    P.rect(7, 15, 2, 1 + d, PAL.metalLight);                                                                                   // the ram
    P.rect(4, 16 + d, 8, 2, '#2b2620'); P.rect(5, 16 + d, 6, 1, '#4a4038');                                                     // its plate
  }, 'own');
}
// The dryer (16×20): a slatted wooden cabinet on legs with a tin roof and a stack; frames flicker the heat at the stack while
// it runs; `full` shows dried pieces on the tray at its foot.
// Build 623: the Christmas tree, 16×36 on one tile: a red tub, three tiers of fir, a gold star, and bulbs on the boughs
// that step through their colours by frame while lit, dark glass when not
export function xmasTreeSprite(lit = false, frame = 0) {
  return sprite(`xmastree${lit ? 1 : 0}${lit ? frame % 4 : 0}`, 16, 36, P => {
    const fir = '#2f6b33', firLo = '#1f4a24', firHi = '#4c8f48', tub = '#a63a2e', tubLo = '#7a2820', tubHi = '#c9574a', gold = '#f6c453';
    P.rect(4, 31, 8, 4, tub); P.rect(4, 31, 8, 1, tubHi); P.rect(4, 34, 8, 1, tubLo); P.rect(3, 30, 10, 1, tubHi);   // the tub
    P.rect(7, 27, 2, 3, '#5a3a1e');   // the trunk
    for (const [y0, h, w0] of [[19, 9, 14], [11, 10, 10], [4, 9, 6]]) for (let y = 0; y < h; y++) { const w = Math.round(w0 * (0.35 + 0.65 * y / (h - 1))), x0 = 8 - Math.ceil(w / 2); P.rect(x0, y0 + y, w, 1, fir); P.rect(x0, y0 + y, 1, 1, firHi); P.px(x0 + w - 1, y0 + y, firLo); if (y === h - 1) P.rect(x0, y0 + y, w, 1, firLo); }   // three tiers, lit from the left
    P.rect(7, 1, 2, 3, gold); P.px(6, 2, gold); P.px(9, 2, gold); P.px(7, 0, gold); P.px(8, 4, '#d9a52c');   // the star
    const bulbs = [[5, 24], [10, 22], [8, 26], [3, 27], [12, 26], [6, 15], [10, 17], [8, 12], [7, 8], [9, 6]];
    bulbs.forEach(([x, y], i) => { const c = lit ? bulb(i, frame) : '#1b2a1c'; if (lit) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P.px(x + dx, y + dy, c + '99'); P.px(x, y, c); if (lit) P.px(x, y, '#ffffffaa'); });   // Build 638: a lit bulb is a bright core with a halo on the needles. Cillian: brighter
  }, 'own');
}
// Build 644: a pile of presents on one tile: three wrapped boxes with ribbons and bows, a shadow under them
export const presentsSprite = () => sprite('presents', 16, 16, P => {
  P.rect(2, 13, 12, 2, 'rgba(30,20,10,0.25)');
  P.rect(1, 7, 7, 7, '#c8553d'); P.rect(1, 7, 7, 1, '#e07a62'); P.rect(1, 13, 7, 1, '#8e3526'); P.rect(4, 7, 1, 7, '#f6c453'); P.rect(1, 10, 7, 1, '#f6c453'); P.px(4, 10, '#d9a52c');   // the red one, gold ribbon
  P.rect(8, 9, 7, 5, '#4f8a3c'); P.rect(8, 9, 7, 1, '#7ab35a'); P.rect(8, 13, 7, 1, '#2f5a26'); P.rect(11, 9, 1, 5, '#f3ead8'); P.rect(8, 11, 7, 1, '#f3ead8'); P.px(11, 11, '#d8cfb8');   // the green one, white ribbon
  P.rect(5, 2, 6, 5, '#4a6fa5'); P.rect(5, 2, 6, 1, '#7a9bd0'); P.rect(5, 6, 6, 1, '#2f4b78'); P.rect(7, 2, 2, 5, '#c8553d'); P.px(6, 1, '#c8553d'); P.px(9, 1, '#c8553d'); P.px(7, 0, '#e07a62'); P.px(8, 0, '#e07a62');   // the blue one on top, a red bow
}, 'own');
export const snowballIcon = () => sprite('snowball-icon', 16, 16, P => { P.disc(8, 8, 5, '#f4f7fb'); P.px(6, 5, '#ffffff'); P.px(5, 7, '#ffffff'); P.rect(9, 11, 3, 1, '#c9d3dd'); P.px(12, 9, '#c9d3dd'); P.px(12, 10, '#c9d3dd'); P.rect(5, 14, 7, 1, 'rgba(30,20,10,0.2)'); }, 'own');
export const snowSplatSprite = () => sprite('snowsplat', 12, 8, P => { P.disc(6, 4, 3, '#f4f7fb'); P.rect(2, 4, 8, 2, '#f4f7fb'); P.px(0, 5, '#f4f7fb'); P.px(11, 3, '#f4f7fb'); P.px(1, 2, '#f4f7fb'); P.px(10, 6, '#f4f7fb'); P.px(6, 4, '#dfe6ee'); P.px(4, 5, '#dfe6ee'); P.px(8, 3, '#dfe6ee'); });
export const xmasTreeIcon = () => sprite('xmastree-icon', 16, 16, (P, ctx) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(xmasTreeSprite(true, 0), 2, 0, 12, 16); });
export function dryerSprite(frame = 0, full = false, level = 0) {
  return sprite(`dryer${frame}${full ? 'f' : ''}${level}`, 16, 20, P => {
    P.rect(2, 18, 12, 2, 'rgba(30,20,10,0.28)');
    P.rect(2, 6, 12, 10, PAL.woodDark); P.rect(3, 7, 10, 8, PAL.wood);                                // the cabinet
    for (let y = 8; y < 15; y += 2) P.rect(4, y, 8, 1, PAL.woodDark);                                 // slats
    P.rect(1, 5, 14, 1, PAL.metalDark); P.rect(2, 4, 12, 1, PAL.metal); P.px(2, 4, PAL.metalLight);   // the tin roof
    P.rect(11, 1, 2, 3, PAL.metalDark); P.px(11, 1, PAL.metal);                                       // the stack
    P.rect(3, 16, 1, 2, PAL.woodDark); P.rect(12, 16, 1, 2, PAL.woodDark);                            // legs
    P.rect(5, 16, 6, 1, PAL.woodLight);                                                               // the tray
    if (frame) { const y = frame === 1 ? 0 : 1; P.px(12, y, 'rgba(255,200,120,0.55)'); P.px(11, 0, 'rgba(255,170,90,0.35)'); P.px(7, 9, '#e8a23b'); P.px(8, 11, '#d98a2b'); }   // heat at the stack, a glow between the slats
    if (level) { P.rect(3, 1, 2, 3, PAL.metalDark); P.px(3, 1, PAL.metal); P.rect(2, 11, 12, 1, PAL.metal); P.px(2, 11, PAL.metalLight);   // Build 174: Dryer II, a second stack and a steel band
      if (frame) { P.px(4, frame === 1 ? 0 : 1, 'rgba(255,200,120,0.55)'); } }
    if (level >= 2) { P.rect(2, 8, 12, 1, PAL.metal); P.px(2, 8, PAL.metalLight); P.rect(7, 2, 2, 2, PAL.metalDark); P.px(7, 2, PAL.metal); P.px(13, 13, PAL.gold); }   // Build 188: Dryer III, a second band, a vent on the roof, a brass plate
    if (full) { P.px(6, 15, '#8a5a2b'); P.px(8, 15, '#a0642c'); P.px(10, 15, '#7a4a22'); }
  }, 'own');
}
// The wheelbarrow (18×14): a tray on a frame with one wheel at the front and two handles behind; `full` shows a load.
// Build 92: the barrow in three views, its tyre and legs on the ground row (13) with the shadow right under them.
// 'side' (20×14, facing right; the game mirrors it for left): handles back to the hands at row 5 when pushed (lifted:
// legs off the ground), sloping down to rest when parked. 'down' (16×14): pushed toward you, the wheel nearest, the
// handles rising behind the tub to the hands at its top row. 'up' (16×14): pushed away, the handles nearest at its
// bottom row in the hands, the tub beyond, the wheel peeping over the far rim.
export const BARROW_W = { side: 20, down: 16, up: 16 }, BARROW_H = { side: 14, down: 14, up: 23 };   // pushed away, the long handles carry the tub past your hat
export function barrowViewSprite(view = 'side', lifted = false, full = false) {
  // Build 93: drawn with a pixel's border all round (the game draws it one pixel up and left) so the outline closes under
  // the tyre and the handle ends instead of being cut off at the sprite's edge
  return sprite(`barrow5:${view}:${lifted ? 1 : 0}${full ? 1 : 0}`, BARROW_W[view] + 2, BARROW_H[view] + 2, P0 => {
    const P = { px: (x, y, c) => P0.px(x + 1, y + 1, c), rect: (x, y, w, h, c) => P0.rect(x + 1, y + 1, w, h, c), line: (a, b, c2, d, col) => P0.line(a + 1, b + 1, c2 + 1, d + 1, col) };
    const tubE = PAL.metalDark, tubF = '#6f7a8a', inside = '#3e4450', crops = ['#e86a6a', '#f6c453', '#8fd36a', '#e8a23b'];
    const handle = (x0, y0, x1, y1) => { P.line(x0, y0, x1, y1, PAL.woodDark); P.line(x0, y0 - 1, x1, y1 - 1, PAL.wood); };
    if (view === 'side') {
      P.rect(14, 13, 5, 1, 'rgba(30,20,10,0.3)'); if (!lifted) P.rect(8, 13, 3, 1, 'rgba(30,20,10,0.3)');   // shadows under the tyre and the leg
      if (lifted) handle(0, 6, 6, 5); else handle(0, 11, 6, 6);
      P.rect(9, 9, 1, lifted ? 2 : 4, tubE);                                                   // the leg: on the ground when parked
      for (let r = 0; r < 6; r++) { const y = 3 + r, xl = 5 + Math.round(r * 0.8), xr = 17 - Math.round(r * 0.6); P.rect(xl, y, xr - xl + 1, 1, tubE); if (r > 0 && r < 5) P.rect(xl + 1, y, xr - xl - 1, 1, tubF); }
      P.rect(5, 3, 13, 1, PAL.metalLight);
      P.line(13, 8, 16, 11, tubE);                                                              // the wheel's strut
      P.rect(15, 9, 3, 1, '#2a2a2a'); P.rect(14, 10, 5, 3, '#2a2a2a'); P.rect(15, 13, 3, 1, '#2a2a2a'); P.rect(15, 10, 3, 3, '#444'); P.px(16, 11, PAL.metalLight);   // the tyre, round, on the ground
      if (full) crops.forEach((c, i) => P.px(8 + i * 2, 2 + (i % 2), c));
    } else if (view === 'down') {
      P.rect(3, 13, 10, 1, 'rgba(30,20,10,0.3)');
      handle(3, 1, 4, 5); handle(12, 1, 11, 5);                                                 // up behind the tub to the hands
      P.rect(4, 10, 1, lifted ? 2 : 4, tubE); P.rect(11, 10, 1, lifted ? 2 : 4, tubE);
      for (let r = 0; r < 7; r++) { const y = 4 + r, xl = 1 + Math.round(r * 0.5), xr = 14 - Math.round(r * 0.5); P.rect(xl, y, xr - xl + 1, 1, tubE); if (r > 0 && r < 6) P.rect(xl + 1, y, xr - xl - 1, 1, r < 3 ? inside : tubF); }
      P.rect(1, 4, 14, 1, PAL.metalLight);
      P.rect(7, 10, 2, 4, '#2a2a2a'); P.px(7, 11, PAL.metalLight);                             // the tyre, head on
      if (full) crops.forEach((c, i) => P.px(4 + i * 2, 5 + (i % 2), c));
    } else {
      P.rect(2, 9, 12, 2, 'rgba(30,20,10,0.22)');
      P.rect(7, 0, 2, 3, '#2a2a2a');                                                            // the wheel beyond the rim
      for (let r = 0; r < 7; r++) { const y = 2 + r, xl = 4 - Math.round(r * 0.5), xr = 11 + Math.round(r * 0.5); P.rect(xl, y, xr - xl + 1, 1, tubE); if (r > 0 && r < 6) P.rect(xl + 1, y, xr - xl - 1, 1, r < 4 ? inside : tubF); }
      P.rect(4, 2, 8, 1, PAL.metalLight);
      P.rect(4, 9, 1, lifted ? 1 : 3, tubE); P.rect(11, 9, 1, lifted ? 1 : 3, tubE);
      handle(4, 9, 3, 22); handle(11, 9, 12, 22);                                                // toward you, into the hands
      if (full) crops.forEach((c, i) => P.px(5 + i * 2, 4 + (i % 2), c));
    }
  }, 'rgba(40,25,15,0.9)');
}
export function barrowSprite(full = false) {   // the catalogue's picture
  return barrowViewSprite('side', false, full);
}
// The forklift (16×20): a small yellow lift truck seen from the front-left: a mast, two forks at the foot, a seat and a roll cage.
// Build 94: the forklift faces the way you drive. 'down' (toward you): the body, cage and wheels; the mast and forks are
// forkliftMastSprite, drawn over the driver. 'up' (away): the counterweight and tail lights nearest, the seat back, the
// mast's top beyond the cage. 'side' is the original, facing right (the game mirrors it).
const FK = { y: '#e8c13a', yl: '#f6dd6a', yd: '#b8921f' };
export function forkliftSprite(view = 'side') {
  if (view === 'down') return sprite('forkliftD', 16, 20, P => {
    P.rect(1, 18, 14, 2, 'rgba(30,20,10,0.28)');
    P.rect(2, 2, 12, 1, PAL.metalDark); P.rect(2, 2, 1, 12, PAL.metalDark); P.rect(13, 2, 1, 12, PAL.metalDark);   // the roll cage
    P.rect(3, 4, 10, 4, '#3b2314'); P.rect(4, 5, 8, 2, '#5a4a2a');                                             // the seat back behind the driver
    P.rect(2, 9, 12, 7, FK.y); P.rect(2, 9, 12, 1, FK.yl); P.rect(2, 15, 12, 1, FK.yd);                        // the body
    P.rect(0, 14, 2, 5, '#2a2a2a'); P.rect(14, 14, 2, 5, '#2a2a2a'); P.px(0, 15, '#444'); P.px(15, 15, '#444');   // front wheels, head on
  }, 'rgba(40,25,15,0.9)');
  if (view === 'up') return sprite('forkliftU', 16, 20, P => {
    P.rect(1, 18, 14, 2, 'rgba(30,20,10,0.28)');
    P.rect(5, 0, 1, 4, PAL.metalDark); P.rect(10, 0, 1, 4, PAL.metalDark); P.rect(5, 0, 6, 1, PAL.metalDark);   // the mast's top, beyond
    P.rect(2, 2, 12, 1, PAL.metalDark); P.rect(2, 2, 1, 13, PAL.metalDark); P.rect(13, 2, 1, 13, PAL.metalDark);   // the roll cage
    P.rect(4, 7, 8, 4, '#3b2314'); P.rect(5, 8, 6, 2, '#5a4a2a');                                              // the seat back
    P.rect(2, 11, 12, 6, FK.y); P.rect(2, 11, 12, 1, FK.yl); P.rect(3, 13, 10, 3, FK.yd); P.rect(4, 14, 8, 1, '#8a6a14');   // the body and its counterweight
    P.px(3, 12, '#d9453d'); P.px(12, 12, '#d9453d');                                                          // tail lights
    P.rect(0, 14, 2, 5, '#2a2a2a'); P.rect(14, 14, 2, 5, '#2a2a2a');                                           // rear wheels
  }, 'rgba(40,25,15,0.9)');
  return sprite('forklift2', 16, 20, P => {   // the forks are drawn by the game, at the carriage's height
    P.rect(3, 18, 11, 2, 'rgba(30,20,10,0.28)');
    P.rect(3, 9, 9, 7, '#e8c13a'); P.rect(3, 9, 9, 1, '#f6dd6a'); P.rect(3, 15, 9, 1, '#b8921f');       // the body
    P.rect(4, 5, 7, 4, '#3b2314'); P.rect(5, 6, 5, 2, '#5a4a2a');                                       // the seat and its back
    P.rect(3, 3, 1, 12, PAL.metalDark); P.rect(11, 3, 1, 12, PAL.metalDark); P.rect(3, 3, 9, 1, PAL.metalDark);   // the roll cage
    P.rect(12, 2, 2, 15, PAL.metalDark); P.px(12, 2, PAL.metal); P.rect(12, 10, 1, 7, PAL.metal);       // the mast
    P.disc(5, 17, 2, '#2a2a2a'); P.disc(10, 17, 2, '#2a2a2a'); P.px(5, 17, PAL.metalLight); P.px(10, 17, PAL.metalLight);   // wheels
  }, 'rgba(40,25,15,0.9)');
}
// The forklift's mast and forks seen from the front, drawn over the driver
export function forkliftMastSprite() {
  return sprite('forkliftM', 16, 20, P => {
    P.rect(4, 1, 1, 16, PAL.metalDark); P.rect(11, 1, 1, 16, PAL.metalDark); P.px(4, 1, PAL.metal); P.px(11, 1, PAL.metal);   // the mast rails
    P.rect(4, 15, 8, 2, PAL.metalDark); P.rect(5, 15, 6, 1, PAL.metal);                                        // the carriage
    P.rect(5, 17, 2, 3, PAL.metalLight); P.rect(9, 17, 2, 3, PAL.metalLight); P.px(5, 19, PAL.metalDark); P.px(9, 19, PAL.metalDark);   // the forks, pointing at you
  }, 'rgba(40,25,15,0.9)');
}
// A basket (16×16): woven, with a handle.
export function basketIcon() {
  return sprite('basket', 16, 16, P => {
    P.rect(2, 7, 12, 7, '#b07a3e'); P.rect(2, 7, 12, 1, '#c99a66'); P.rect(2, 13, 12, 1, '#6a4220'); for (let y = 9; y < 13; y += 2) for (let x = 3; x < 14; x += 2) P.px(x + (y % 4 ? 1 : 0), y, '#8c5a2b');
    P.line(4, 7, 6, 3, '#6a4220'); P.line(6, 3, 10, 3, '#6a4220'); P.line(10, 3, 12, 7, '#6a4220');   // the handle
  });
}
// Rime on a bed the morning after frost (Build 113): white and pale-blue speckle, a few crystals, four variants
export function frostSprite(variant = 0) {
  return sprite(`frost${variant}`, 16, 16, P => {
    const r = makeRng(900 + variant);
    for (let i = 0; i < 46; i++) P.px(r.int(0, 15), r.int(0, 15), r.chance(0.55) ? '#ffffff' : '#cfe3f5');
    for (let i = 0; i < 3; i++) { const x = r.int(2, 13), y = r.int(2, 13); P.px(x, y, '#ffffff'); P.px(x - 1, y, '#e3f0fb'); P.px(x + 1, y, '#e3f0fb'); P.px(x, y - 1, '#e3f0fb'); P.px(x, y + 1, '#e3f0fb'); }
  });
}
export function witheredSprite() {
  return sprite('withered', 16, 16, P => {
    P.line(8, 13, 7, 8, PAL.witheredDark); P.line(7, 8, 5, 6, PAL.withered); P.line(7, 10, 10, 8, PAL.withered); P.px(4, 6, PAL.withered); P.px(11, 8, PAL.withered);
  });
}

// ---------- the player (16×24, feet at the bottom; 4-frame walk cycle per direction) ----------
const C = { hat: '#d9a84e', hatDark: '#b4863a', band: '#8f5a1f', skin: '#f1c7a1', skinDark: '#d9a784', hair: '#6b4423', shirt: '#c8553d', shirtDark: '#a0412f', bib: '#4a6fa5', bibDark: '#365582', strap: '#5f84bd', boots: '#4a3220', bootsDark: '#2f1f12', eye: '#2a1f14' };
export const playerBob = frame => frame % 2 ? -1 : 0;   // body lifts a pixel mid-step; overlays follow it
// A short, round farmer (22 px). pose: 'idle' (arms swing), 'carry' (both arms up), 'hold' (one arm out holding
// something; facing down the arm points at the camera so only the hand shows), 'drink' (hands to the mouth),
// 'plant' (one arm reaching down to the soil).
export const playerSprite = (dir, frame, pose = 'idle') => farmerSprite(LOOK, dir, frame, pose);   // Build 283: in your chosen look
// Build 594: the shadow under a figure's feet, in the game and the opening (Cillian: a player shadow). The old one was a
// 20-by-5 screen-pixel bar that sat behind the feet, so it hardly showed. This is a pool round the feet line: four
// game-pixel rows, wider and darker in the middle, narrower and fainter at the ends. X: the figure's middle and fb: its
// feet line, both in screen pixels; w: the pool's width in game pixels
export function footShadow(ctx, X, fb, u, w = 12) { const hw = Math.round(w / 2) * u, nw = Math.max(u, Math.round(w / 2 - 2) * u); ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(X - nw, fb - 2 * u, 2 * nw, u); ctx.fillRect(X - nw, fb + u, 2 * nw, u); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(X - hw, fb - u, 2 * hw, 2 * u); }
// Build 281/283: co-op farmers. Eight looks (shirt, overalls, hat, skin), one each: nobody shares a look in a game, so you
// can tell who is who across the field without a name over anyone's head. Your look is yours, on your own farm too.
const FARMER_LOOKS = [
  {},
  { shirt: '#4f8a3c', shirtDark: '#3b6b2c', hat: '#cdb67c', hatDark: '#a48f58' },
  { shirt: '#e0a23a', shirtDark: '#b7801f', bib: '#5b4a8c', bibDark: '#44376b', strap: '#6e5da6', skin: '#c68e6a', skinDark: '#a87352', hair: '#2e2018' },
  { shirt: '#7d5fb0', shirtDark: '#5f468c', bib: '#3f6b5a', bibDark: '#2f5244', strap: '#548a74', hair: '#2e2018', skin: '#8d5a3b', skinDark: '#714630' },
  { shirt: '#5aa6d6', shirtDark: '#3f86b6', bib: '#7a5230', bibDark: '#5e3e22', strap: '#8f6a44', hat: '#5a4636', hatDark: '#433427', band: '#c8553d' },
  { shirt: '#e07aa0', shirtDark: '#bd5a80', hat: '#efe3c4', hatDark: '#cdbf9c', band: '#c8553d', hair: '#a8552a', skin: '#e8b48c', skinDark: '#cc9670' },
  { shirt: '#e8e2d4', shirtDark: '#c4bba8', bib: '#a8403a', bibDark: '#83302b', strap: '#c0574f', hair: '#d9b25a', hat: '#7a5230', hatDark: '#5e3e22', band: '#e8e2d4' },
  { shirt: '#e0763a', shirtDark: '#b85a26', bib: '#3a5a32', bibDark: '#2b4425', strap: '#4e7444', skin: '#a8714c', skinDark: '#8a5a3a', hair: '#1f1712' },
];
export const LOOK_COUNT = FARMER_LOOKS.length;
export const FARMER_TAGS = ['#f08a76', '#9bd877', '#f6c453', '#c9aaf2', '#8fd0f5', '#f5a3c4', '#f2ede2', '#f5a06a'];   // a bright mark of each look's shirt, for the map and the lobby
// Build 319: a farmer of your own making. A look is one of the ready ones (a number) or a code 'c:' and seven numbers, one
// per part: skin, hair colour, hair style, hat, hat colour, shirt, overalls. Anything else reads as the first ready look.
export const LOOK_PARTS = {
  skin: [['#f1c7a1', '#d9a784'], ['#e8b48c', '#cc9670'], ['#c68e6a', '#a87352'], ['#a8714c', '#8a5a3a'], ['#8d5a3b', '#714630'], ['#5e3a26', '#4a2c1c']],
  hair: ['#6b4423', '#2e2018', '#a8552a', '#d9b25a', '#e8e2d4', '#8a8a92', '#c0607f', '#4f72c4', '#4f9a5a'],
  style: ['short', 'long', 'pony', 'bun', 'spiky', 'bald', 'bob', 'braid', 'waves', 'curls'],
  face: ['plain', 'eyes', 'blush', 'both'],   // Build 783
  hat: ['straw', 'cap', 'beanie', 'bandana', 'none', 'santa'],   // Build 628: the Santa hat, in the wardrobe at Christmas
  hatCol: [['#d9a84e', '#b4863a', '#8f5a1f'], ['#c8553d', '#a0412f', '#f3ead8'], ['#4a6fa5', '#365582', '#f3ead8'], ['#4f8a3c', '#3b6b2c', '#f6c453'], ['#5a4636', '#433427', '#c8553d'], ['#e8e2d4', '#c4bba8', '#c8553d'], ['#e07aa0', '#bd5a80', '#fff6d8'], ['#2e2a36', '#1e1b24', '#e0763a']],
  shirt: [['#c8553d', '#a0412f'], ['#4f8a3c', '#3b6b2c'], ['#e0a23a', '#b7801f'], ['#7d5fb0', '#5f468c'], ['#5aa6d6', '#3f86b6'], ['#e07aa0', '#bd5a80'], ['#e8e2d4', '#c4bba8'], ['#e0763a', '#b85a26'], ['#3a3a44', '#27272f'], ['#f0d860', '#c8b03c'], ['#c8553d', '#a0412f', '#f3ead8', 'Red jumper'], ['#3f7a3a', '#2f5e2c', '#c8553d', 'Green jumper']],   // Build 628: the jumpers, a knit band in the third colour, in the wardrobe at Christmas
  bib: [['#4a6fa5', '#365582', '#5f84bd'], ['#5b4a8c', '#44376b', '#6e5da6'], ['#3f6b5a', '#2f5244', '#548a74'], ['#7a5230', '#5e3e22', '#8f6a44'], ['#a8403a', '#83302b', '#c0574f'], ['#3a5a32', '#2b4425', '#4e7444'], ['#4a4a52', '#35353c', '#5e5e68'], ['#c49a5a', '#a07c42', '#d8b072']],
};
export const LOOK_ORDER = ['skin', 'hair', 'style', 'hat', 'hatCol', 'shirt', 'bib', 'face'];   // 783: the face at the end, so a look saved before (seven numbers) still reads
export const LOOK_SEASONAL = { hat: 1, shirt: 2 };   // Build 628: how many at the end of a row are Christmas only: shown in the wardrobe in season, kept if worn
export const lookParts = look => { const m = typeof look === 'string' && /^c:(\d+\.){6,7}\d+$/.test(look) ? look.slice(2).split('.').map(Number) : null; return m ? Object.fromEntries(LOOK_ORDER.map((k, i) => [k, (m[i] || 0) % LOOK_PARTS[k].length])) : null; };
export const lookCode = parts => 'c:' + LOOK_ORDER.map(k => parts[k] | 0).join('.');
export const normLook = look => lookParts(look) ? look : ((look | 0) % LOOK_COUNT + LOOK_COUNT) % LOOK_COUNT;
// a ready look as parts, to start making your own from it
export function partsOfLook(look) {
  const P = lookParts(look); if (P) return P; const L = { ...C, ...FARMER_LOOKS[normLook(look)] }, find = (k, c) => Math.max(0, LOOK_PARTS[k].findIndex(v => (Array.isArray(v) ? v[0] : v) === c));
  return { skin: find('skin', L.skin), hair: find('hair', L.hair), style: 0, hat: 0, hatCol: find('hatCol', L.hat), shirt: find('shirt', L.shirt), bib: find('bib', L.bib), face: 0 };
}
export function lookPalette(look) {
  const P = lookParts(look); if (!P) { const n = normLook(look); return { ...C, ...FARMER_LOOKS[n], hatStyle: 'straw', hairStyle: 'short' }; }
  const T = LOOK_PARTS, [skin, skinDark] = T.skin[P.skin], [shirt, shirtDark, knit = null] = T.shirt[P.shirt], [bib, bibDark, strap] = T.bib[P.bib], [hat, hatDark, band] = T.hatCol[P.hatCol], hs = T.hat[P.hat];
  return { ...C, skin, skinDark, hair: T.hair[P.hair], shirt, shirtDark, knit, bib, bibDark, strap, hat: hs === 'none' ? null : hat, hatDark, band, hatStyle: hs === 'none' ? null : hs, hairStyle: T.style[P.style], bigEyes: P.face === 1 || P.face === 3, blush: P.face >= 2 };
}
export const lookKey = look => { const n = normLook(look); return typeof n === 'string' ? 'f' + n.slice(2) : n ? `farmer${n}` : 'player'; };
export const lookTag = look => { const n = normLook(look); return typeof n === 'string' ? LOOK_PARTS.shirt[lookParts(n).shirt][0] : FARMER_TAGS[n]; };   // the bright mark for the map and the lobby
export const farmerSprite = (look, dir, frame, pose = 'idle') => figureSprite(lookPalette(look), lookKey(look), dir, frame, pose);
// the look your own farmer is drawn in (the player sprite); set from your choice at start, and swapped for a moment to draw another
let LOOK = 0;
export const setPlayerLook = i => { LOOK = normLook(i); };
export const playerLook = () => LOOK;
// Build 312: sitting and lying down, drawn as poses of their own (Build 310 squashed and turned the standing figure).
// Sat with the knees hugged (16×22, the standing size, so it sits where you stand), or flat on the back, eyes shut
// (Build 824: 22×16, the standing figure laid down, hat and all, the head toward where you faced). The same looks as the standing farmer.
export const farmerRest = (look, kind, dir) => restSprite(lookPalette(look), `rest${lookKey(look)}`, kind, dir);
export const playerRest = (kind, dir) => farmerRest(LOOK, kind, dir);
// Build 783: hair as small maps (Cillian: softer looks, the hair not too thick), 16 wide, the first row at y + the number: l light, m the
// colour, d dark, b the tie. The dark dots are the texture: at the tips straight, slanted wavy, scattered curly. Under a hat only what
// hangs below the brim shows (a bun sits low on the neck there). The ends sway with the step.
const blend = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const hairTones = c => ({ l: blend(c, '#e8b080', parseInt(c.slice(1, 3), 16) < 70 ? 0.17 : 0.34), m: c, d: blend(c, '#1c0f1c', 0.36) });
const HAIR = {
  long: { down: [-1, ['.....mllmmm.....', '....mllmmmmd....', '....mm....md....', '....m......d....', '....l......d....', '....m......d....', '....m......d....', '....mm....md....', '....lm....md....', '....m......d....']], side: [-1, ['.....mllmmm.....', '....mllmmmm.....', '....mlmmmm......', '....mlm.........', '....ml..........', '....mm..........', '....mm..........', '...mmd..........', '...mld..........', '...md...........']], up: [-1, ['.....mllmmm.....', '....mllmmmmd....', '....mllmmmmd....', '....mlmmmmmd....', '....mlmmmmmd....', '....mlmmmmmd....', '....mmmmmmdd....', '....mmdmmdmd....', '....mlmdmmdd....', '.....mdmmd......']] },
  bob: { down: [-1, ['.....mllmmm.....', '....mllmmmmd....', '....mmmmmmmd....', '....m......d....', '...lm......md...', '...dd......dd...']], side: [-1, ['.....mllmmm.....', '....mllmmmm.....', '....mlmmmmm.....', '....mlmm........', '...mlmmm........', '...dmmd.........']], up: [-1, ['.....mllmmm.....', '....mllmmmmd....', '....mllmmmmd....', '....mlmmmmmd....', '...mlmmmmmmmd...', '...dmmdmmmdmd...']] },
  pony: { down: [-1, ['.....mllmmmb....', '....llmmmmmdm...', '....mm....mdlm..', '....m......dlm..', '....m.......md..', '............md..', '............d...']], side: [-1, ['....bmllmmm.....', '..mmbllmmmm.....', '..mlmmmmmm......', '..ml.m..........', '..mm.m..........', '..mm............', '..md............', '..md............', '...d............']], up: [-1, ['.....mllmmm.....', '....mllmmmmd....', '....mllbbmmd....', '....mmmlmmmd....', '....mdmlmmdd....', '.....dmlmdd.....', '.......lm.......', '.......lm.......', '.......md.......', '.......d........']] },
  bun: { down: [-4, ['......mlmm......', '......mmmd......', '......dddd......', '.....mmmmmm.....', '....llmmmmmd....', '....mm....md....', '....m......d....']], side: [-4, ['...mlmm.........', '...mmmd.........', '....ddd.........', '.....mmmmmm.....', '....llmmmmm.....', '....mmmmmm......', '....mm..........', '.....m..........', '.....m..........']], up: [-4, ['......mlmm......', '......mmmd......', '......dddd......', '.....mmmmmm.....', '....mllmmmmd....', '....mlmmmmmd....', '....mmmmmmmd....', '....mmmmmmdd....', '.....dmmmdd.....']], hat: { down: [0, ['....llmmmmmd....', '....mm....md....', '....m......d....']], side: [0, ['....llmmmmm.....', '....mmmmmm......', '....mm..........', '...mmm..........', '..mlmm..........', '..mmdm..........', '...dd...........']], up: [0, ['....mllmmmmd....', '....mlmmmmmd....', '....mddddddd....', '......mlmd......', '.....mlmmmd.....', '.....mmmmdd.....', '......ddd.......']] } },
  braid: { down: [-1, ['.....mllmmm.....', '....mllmmmmd....', '....mm....md....', '....m......d....', '....m......d....', '....m......m....', '...........md...', '...........lm...', '...........dm...', '...........lm...', '...........dm...', '...........b....', '...........m....']], side: [-1, ['.....mllmmm.....', '....mllmmmm.....', '....mlmmmm......', '....mlm.........', '....mlm.........', '....mmm.........', '.....mmm........', '......ml........', '......dm........', '......ml........', '......dm........', '......b.........', '......m.........']], up: [-1, ['.....mllmmm.....', '....mllmmmmd....', '....mllmmmmd....', '....mlmmmmmd....', '....mmmmmmmd....', '.....mmmmmmd....', '.......ddmmd....', '...........lm...', '...........dm...']] },
  waves: { down: [-1, ['.....mllmmm.....', '....mllmmmmd....', '...mmm....md....', '...ml......md...', '....m......d....', '...mm......md...', '...ld......ld...', '....mm....md....', '...mlm....lmd...', '...md......md...', '....d......d....']], side: [-1, ['.....mllmmm.....', '....mllmmmm.....', '...mlmmmmm......', '...mlmm.........', '....mlm.........', '...mlmm.........', '...mmd..........', '...lmmd.........', '..mlmd..........', '..mmd...........', '...d............']], up: [-1, ['.....mllmmm.....', '....mllmmmmd....', '...mllmmmmmmd...', '...mlmmdmmmmd...', '....lmdmmlmd....', '...mlmmmdmlmd...', '...mmlmdmmmmd...', '....lmdmmlmd....', '...mlmdmlmmdd...', '...mmdmmmdmmd...', '....d..d..d.....']] },
  curls: { down: [-2, ['.....mldmlm.....', '....mlmmdmld....', '...mldmlmmdmm...', '...mmlm..dmld...', '...lm......ld...', '...md......md...', '...ml......dm...', '....d......d....']], side: [-2, ['.....mldml......', '....mlmmdml.....', '...mldmlmmdm....', '...mmlmdm.......', '...lmdmm........', '...mmlm.........', '...mldm.........', '....dm..........']], up: [-2, ['.....mldmlm.....', '....mlmmdmld....', '...mldmlmmdmm...', '...mmlmmdmlmd...', '...lmdmlmmdmd...', '...mmlmdmlmmd...', '...mldmmmdmdd...', '....dmdmmdmd....']] },
};
function drawHair(px, C, dir, y, hat, sway) {
  const own = HAIR[C.hairStyle], v = dir === 'up' || dir === 'down' ? dir : 'side', [top, rows] = (hat && own.hat || own)[v], tone = { ...hairTones(C.hair), b: C.shirt === C.hair ? C.strap : C.shirt };
  rows.forEach((r, j) => { const q = top + j; if (hat && q < 0) return; for (let x = 0; x < 16; x++) if (tone[r[x]]) px(x + (q >= 6 ? sway : 0), y + q, tone[r[x]]); });
}
// Build 319: the head, its hair and its hat, for the standing and the sitting farmer. y: the top row of the face. Long hair
// and a ponytail hang behind it; a bun and spikes stand up when there is no hat. Hats: the straw hat, a cap with its peak
// toward where you face, a beanie with a bobble, a bandana knotted at the back.
function drawHead(px, rect, C, dir, y, shut = false, sway = 0) {
  const side = dir === 'left' || dir === 'right', H = C.hair, st = C.hairStyle || 'short', hat = C.hatStyle ?? (C.hat ? 'straw' : null), h = y - 4;
  const map = !!HAIR[st];
  rect(5, y, 6, 6, C.skin); px(5, y + 5, C.skinDark); px(10, y + 5, C.skinDark);
  if (C.blush && dir !== 'up') { const b = blend(C.skin, '#e2546a', 0.38); if (side) px(9, y + 4, b); else { px(5, y + 4, b); px(10, y + 4, b); } }
  if (st !== 'bald' && !map) { if (dir === 'up') rect(5, y, 6, 5, H); else { rect(5, y, 6, 1, H); px(5, y + 1, H); px(10, y + 1, H); if (side) { px(10, y + 2, H); rect(5, y + 1, 1, 3, H); } } }
  if (shut) { if (dir === 'down') { rect(5, y + 3, 2, 1, C.eye); rect(9, y + 3, 2, 1, C.eye); px(7, y + 5, C.skinDark); px(8, y + 5, C.skinDark); } else if (side) rect(9, y + 3, 2, 1, C.eye); }   // Build 338: eyes shut, a line each
  else if (dir === 'down') { px(6, y + 3, C.eye); px(9, y + 3, C.eye); px(7, y + 5, C.skinDark); px(8, y + 5, C.skinDark); }
  else if (side) px(9, y + 3, C.eye);
  if (C.bigEyes && !shut && dir !== 'up') { px(9, y + 2, C.eye); if (!side) px(6, y + 2, C.eye); }
  if (map) drawHair(px, C, dir, y, hat, sway);
  if (hat === 'straw') { rect(2, h + 3, 12, 1, C.hat); rect(3, h + 4, 10, 1, C.hatDark); rect(5, h + 1, 6, 2, C.hat); rect(4, h + 2, 8, 1, C.band); rect(6, h, 4, 1, C.hat); px(6, h + 1, '#ecc57a'); }
  else if (hat === 'cap') { rect(5, h + 2, 6, 1, C.hat); rect(4, h + 3, 8, 1, C.hat); px(7, h + 2, C.band); px(5, h + 3, C.band); if (dir === 'down') rect(4, h + 4, 8, 1, C.hatDark); else if (side) { rect(4, h + 4, 7, 1, C.hat); rect(10, h + 4, 4, 1, C.hatDark); } else { rect(4, h + 4, 8, 1, C.hat); px(7, h + 4, C.band); } }
  else if (hat === 'beanie') { rect(5, h + 1, 6, 3, C.hat); rect(4, h + 2, 1, 2, C.hat); rect(11, h + 2, 1, 2, C.hat); rect(4, h + 4, 8, 1, C.hatDark); px(6, h + 2, C.hatDark); px(9, h + 2, C.hatDark); px(7, h, C.band); px(8, h, C.band); }
  else if (hat === 'santa') { rect(5, h + 1, 6, 3, C.hat); rect(4, h + 2, 1, 2, C.hat); rect(11, h + 2, 1, 2, C.hat); px(6, h + 2, C.hatDark); rect(4, h + 4, 8, 1, C.band); if (side) { px(3, h + 2, C.hat); px(2, h + 3, C.hatDark); px(1, h + 4, C.band); } else if (dir === 'up') { px(8, h + 5, C.hatDark); px(8, h + 6, C.band); } else { px(12, h + 2, C.hat); px(13, h + 3, C.hatDark); px(14, h + 4, C.band); } }   // Build 628: the Santa hat: a soft cap, the brim in the band colour, the tip hanging to the back with its bobble
  else if (hat === 'bandana') { rect(5, h + 2, 6, 1, C.hat); rect(4, h + 3, 8, 2, C.hat); px(6, h + 3, C.band); px(9, h + 3, C.band); px(7, h + 4, C.band); if (side) { rect(3, h + 4, 2, 1, C.hatDark); px(2, h + 5, C.hatDark); px(3, h + 5, C.hatDark); } else if (dir === 'up') rect(7, h + 5, 2, 2, C.hatDark); }
  else if (st === 'bald') { rect(5, h + 3, 6, 1, C.skin); rect(4, h + 4, 8, 1, C.skin); px(6, h + 3, C.skinDark === '#d9a784' ? '#f9dcc0' : C.skin); }
  else if (!map) { rect(5, h + 3, 6, 1, H); rect(4, h + 4, 8, 1, H); px(4, h + 5, H); px(11, h + 5, H);
    if (st === 'spiky') { for (const x of [4, 6, 8, 10]) px(x, h + 2, H); px(5, h + 1, H); px(9, h + 1, H); } }
}
function restSprite(C, key, kind, dir) {
  const lie = kind === 'lie', side = dir === 'left' || dir === 'right', flip = lie ? dir !== 'left' : dir === 'left', W = lie ? PLAYER_H : 16, H = lie ? 16 : PLAYER_H;
  return sprite(`${key}${kind}${lie ? flip : dir}`, W, H, P => {
    const X = x => flip ? W - 1 - x : x, px = (x, y, c) => P.px(X(x), y, c), rect = (x, y, w, h, c) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) px(x + i, y + j, c); };
    if (lie) { figureDraw(C, 'down', 0, 'doze')({ px: (x, y, c) => P.px(X(y), x, c) }); return; }   // Build 824 (Cillian: the costume changed when you lay down): the standing farmer itself, eyes shut, laid on its back with the head at the left (flipped for the right)
    const dy = 5, head = () => drawHead(px, rect, C, dir, 4 + dy + 2);   // the standing head, five rows lower
    if (side) {   // facing right (flipped for the left): back upright, knees up, an arm round them
      rect(4, 17, 5, 4, C.shirt); rect(4, 17, 1, 4, C.shirtDark); if (C.knit) { px(5, 17, C.knit); px(7, 17, C.knit); }   // 824: the jumper's band, sitting too
      rect(4, 20, 5, 2, C.bibDark); rect(8, 19, 2, 2, C.bib); rect(9, 18, 2, 1, C.bib); rect(10, 16, 2, 2, C.bib);   // seat, thigh up to the knee
      rect(11, 18, 2, 2, C.bibDark); rect(11, 20, 3, 2, C.boots); rect(11, 21, 3, 1, C.bootsDark);   // shin and boot
      rect(8, 17, 2, 1, C.shirtDark); rect(10, 17, 2, 1, C.skin);   // the arm resting on the knee
      head(); return;
    }
    if (dir === 'up') {   // from behind: the back, the seat, the boots out to the sides
      rect(4, 17, 8, 3, C.shirt); rect(11, 17, 1, 3, C.shirtDark); if (C.knit) for (const x of [4, 6, 8, 10]) px(x, 17, C.knit); rect(5, 20, 6, 2, C.bib); rect(5, 21, 6, 1, C.bibDark);
      rect(3, 17, 1, 2, C.shirt); rect(12, 17, 1, 2, C.shirtDark); rect(2, 20, 3, 2, C.boots); rect(11, 20, 3, 2, C.boots); rect(2, 21, 3, 1, C.bootsDark); rect(11, 21, 3, 1, C.bootsDark);
      head(); return;
    }
    // from the front: knees up under the chin, hands clasped round them, the boots below
    rect(4, 17, 8, 3, C.shirt); rect(11, 17, 1, 3, C.shirtDark); if (C.knit) { px(7, 17, C.knit); px(8, 19, C.knit); }
    rect(4, 17, 3, 3, C.bib); rect(9, 17, 3, 3, C.bib); rect(6, 19, 1, 1, C.bibDark); rect(9, 19, 1, 1, C.bibDark); px(4, 17, C.strap); px(11, 17, C.strap);   // knees
    rect(3, 17, 1, 2, C.shirt); rect(12, 17, 1, 2, C.shirtDark); rect(6, 18, 4, 1, C.skin); px(6, 18, C.skinDark); px(9, 18, C.skinDark);   // arms, hands clasped
    rect(4, 20, 3, 2, C.boots); rect(9, 20, 3, 2, C.boots); rect(4, 21, 3, 1, C.bootsDark); rect(9, 21, 3, 1, C.bootsDark);
    head();
  }, 'rgba(40,25,15,0.95)');
}
export const figureSprite = (C, key, dir, frame, pose = 'idle') => sprite(`${key}${dir}${frame}${pose}`, 16, PLAYER_H, figureDraw(C, dir, frame, pose), 'rgba(40,25,15,0.95)');
function figureDraw(C, dir, frame, pose) {
  return P => {
    const step = frame === 1 ? 1 : frame === 3 ? -1 : 0;      // which leg is forward
    const bob = frame % 2 ? -1 : 0;
    const side = dir === 'left' || dir === 'right';
    const flip = dir === 'left';
    const X = x => flip ? 15 - x : x;
    const px = (x, y, c) => P.px(X(x), y + 2, c), rect = (x, y, w, h, c) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) px(x + i, y + j, c); };
    // legs + boots (rows 15–19)
    if (!side) {
      const lL = step === 1 ? 2 : 3, rL = step === -1 ? 2 : 3;
      rect(5, 15 + bob, 2, lL, C.bib); rect(5, 15 + bob + lL, 2, 2, step === 1 ? C.bootsDark : C.boots);
      rect(9, 15 + bob, 2, rL, C.bib); rect(9, 15 + bob + rL, 2, 2, step === -1 ? C.bootsDark : C.boots);
    } else {
      const f = step;
      rect(6 - f, 15 + bob, 2, 3, C.bibDark); rect(6 - f, 18 + bob, 3, 2, C.bootsDark);
      rect(8 + f, 15 + bob, 2, 3, C.bib); rect(8 + f, 18 + bob, 3, 2, C.boots);
    }
    // torso (rows 10–14): shirt + overalls bib
    rect(4, 10 + bob, 8, 5, C.shirt); rect(11, 10 + bob, 1, 5, C.shirtDark);
    if (C.knit) { for (const x of [4, 6, 8, 10]) px(x, 10 + bob, C.knit); px(5, 13 + bob, C.knit); px(10, 13 + bob, C.knit); }   // Build 628: a jumper's knit band across the shoulders and at the hem
    rect(6, 11 + bob, 4, 4, C.bib); px(6, 11 + bob, C.strap); px(9, 11 + bob, C.strap); rect(6, 14 + bob, 4, 1, C.bibDark); px(7, 12 + bob, C.bibDark);
    // arms: shoulders at row 10, hands at row 13
    if (pose === 'carry') {
      rect(3, 4 + bob, 1, 6, C.shirt); px(3, 3 + bob, C.skin); px(3, 2 + bob, C.skin);
      rect(12, 4 + bob, 1, 6, C.shirtDark); px(12, 3 + bob, C.skin); px(12, 2 + bob, C.skin);
    } else if (pose === 'drink') {
      rect(3, 8 + bob, 1, 3, C.shirt); px(4, 8 + bob, C.skin); px(5, 8 + bob, C.skin);
      rect(12, 8 + bob, 1, 3, C.shirtDark); px(11, 8 + bob, C.skin); px(10, 8 + bob, C.skin);
    } else if (pose === 'plant') {
      if (!side) { rect(3, 10 + bob, 1, 3, C.shirt); px(3, 13 + bob, C.skin); rect(12, 10 + bob, 1, 5, C.shirtDark); px(12, 15 + bob, C.skin); }
      else { rect(3 + step, 10 + bob, 2, 3, C.shirtDark); px(3 + step, 13 + bob, C.skin); rect(11, 11 + bob, 1, 4, C.shirt); px(12, 15 + bob, C.skin); px(13, 15 + bob, C.skin); }
    } else if (side && (pose === 'tip1' || pose === 'tip2')) { const y = pose === 'tip2' ? 5 : 8;   // Build 805: the barrow's handles lifted, to tip it
      rect(11, y + 2, 1, 11 - y, C.shirt); rect(12, y + 1, 1, 2, C.shirt); rect(13, y, 2, 1, C.skin); px(14, y + 1, C.skinDark);
    } else if (pose === 'push') {   // both hands forward on the barrow's handles
      if (!side) { rect(3, 10 + bob, 1, 3, C.shirt); px(3, 13 + bob, C.skin); rect(12, 10 + bob, 1, 3, C.shirtDark); px(12, 13 + bob, C.skin); }
      else { rect(10, 11, 5, 1, C.shirtDark); px(14, 11, C.skinDark); rect(11, 12, 4, 1, C.shirt); px(15, 12, C.skin); px(15, 11, C.skin); }
    } else if (pose === 'wave' || pose === 'wave2') {   // Build 310: one arm up, the hand rocking side to side; the other at rest
      const hx = pose === 'wave2' ? 13 : 12;
      if (!side) { rect(3, 10 + bob, 1, 3, C.shirt); px(3, 13 + bob, C.skin); rect(12, 6 + bob, 1, 4, C.shirtDark); rect(hx, 4 + bob, 1, 2, C.skin); px(hx === 12 ? 13 : 12, 4 + bob, C.skin); }
      else { rect(3, 10 + bob, 2, 3, C.shirtDark); px(3, 13 + bob, C.skin); rect(11, 6 + bob, 1, 5, C.shirt); rect(hx - 1, 4 + bob, 1, 2, C.skin); px(hx === 12 ? 12 : 11, 4 + bob, C.skin); }
    } else if (pose === 'flex' || pose === 'flex2') {   // Build 319: both arms up, bent at the elbow, fists by the ears (flex2 pumped higher)
      const f = pose === 'flex2' ? 1 : 0;
      rect(1, 10 + bob, 3, 1, C.shirt); rect(1, 7 + bob - f, 1, 3 + f, C.skin); px(2, 7 + bob - f, C.skin); px(2, 9 + bob, C.shirt);
      rect(12, 10 + bob, 3, 1, C.shirtDark); rect(14, 7 + bob - f, 1, 3 + f, C.skin); px(13, 7 + bob - f, C.skin); px(13, 9 + bob, C.shirtDark);
    } else if (pose === 'clap' || pose === 'clap2') {   // hands together in front of the chest, or just apart
      rect(3, 10 + bob, 1, 2, C.shirt); rect(12, 10 + bob, 1, 2, C.shirtDark);
      if (pose === 'clap') { rect(4, 12 + bob, 2, 1, C.shirt); rect(10, 12 + bob, 2, 1, C.shirtDark); rect(6, 12 + bob, 4, 1, C.skin); px(7, 11 + bob, C.skin); px(8, 11 + bob, C.skin); }
      else { px(4, 12 + bob, C.shirt); px(11, 12 + bob, C.shirtDark); rect(4, 10 + bob, 1, 2, C.skin); rect(11, 10 + bob, 1, 2, C.skin); }
    } else if (pose === 'flap' || pose === 'flap2') {   // elbows out like wings, the hands tucked in at the armpits, flapping
      const w = pose === 'flap' ? 9 : 11;
      rect(1, w + bob, 3, 1, C.shirt); px(3, 10 + bob, C.shirt); rect(12, w + bob, 3, 1, C.shirtDark); px(12, 10 + bob, C.shirtDark); px(4, 11 + bob, C.skin); px(11, 11 + bob, C.skin);
    } else if (pose === 'facepalm') {   // Build 508: the left arm down, the right up to the face (the hand goes on after the head)
      rect(3, 10 + bob, 1, 3, C.shirt); px(3, 13 + bob, C.skin); rect(12, 9 + bob, 1, 2, C.shirtDark);
    } else if (pose === 'shrug') {   // Build 508: both arms out, the elbows down, the palms up
      rect(1, 10 + bob, 2, 1, C.shirt); px(2, 11 + bob, C.shirt); px(0, 9 + bob, C.skin); px(1, 9 + bob, C.skin);
      rect(13, 10 + bob, 2, 1, C.shirtDark); px(13, 11 + bob, C.shirtDark); px(14, 9 + bob, C.skin); px(15, 9 + bob, C.skin);
    } else if (pose === 'salute') {   // Build 508: the left arm straight, the right up to the brow (the hand goes on after the head)
      rect(3, 10 + bob, 1, 3, C.shirt); px(3, 13 + bob, C.skin); rect(12, 8 + bob, 1, 3, C.shirtDark);
    } else if (pose === 'hoe0') {   // Build 572: the hoe raised over the right shoulder: both hands up on the handle
      if (!side) { rect(3, 8 + bob, 1, 3, C.shirt); px(4, 7 + bob, C.skin); px(5, 7 + bob, C.skin); rect(12, 6 + bob, 1, 5, C.shirtDark); px(12, 5 + bob, C.skin); px(13, 5 + bob, C.skin); }
      else { rect(9, 10 + bob, 1, 2, C.shirt); px(10, 12 + bob, C.skin); px(11, 12 + bob, C.skin); rect(11, 8 + bob, 1, 2, C.shirtDark); px(12, 7 + bob, C.skin); px(13, 7 + bob, C.skin); }
    } else if (pose === 'hoe1') {   // the stroke: both arms down and forward, the head leaning into it
      if (!side) { rect(3, 11 + bob, 1, 3, C.shirt); px(4, 14 + bob, C.skin); px(5, 14 + bob, C.skin); rect(12, 11 + bob, 1, 3, C.shirtDark); px(11, 14 + bob, C.skin); px(10, 14 + bob, C.skin); }
      else { rect(9, 11 + bob, 2, 1, C.shirt); rect(11, 12 + bob, 1, 2, C.shirt); px(12, 14 + bob, C.skin); px(12, 15 + bob, C.skin); rect(10, 11 + bob, 1, 2, C.shirtDark); px(11, 13 + bob, C.skin); }
    } else if (pose === 'water0' || pose === 'water1') {   // the can held out: the near arm straight down to it, the far arm out for balance, the body tipping with the pour
      const tip = pose === 'water1' ? 1 : 0;
      if (!side) { rect(2, 9 + bob + tip, 1, 3, C.shirt); px(2, 12 + bob + tip, C.skin); rect(12, 10 + bob, 1, 3, C.shirtDark); px(12, 13 + bob, C.skin); }
      else { rect(3, 9 + bob + tip, 2, 2, C.shirtDark); px(3, 11 + bob + tip, C.skin); rect(11, 10 + bob, 1, 3, C.shirt); px(12, 13 + bob, C.skin); }
    } else if (pose === 'hold') {
      if (dir === 'down') { rect(3, 10 + bob, 1, 3, C.shirt); px(3, 13 + bob, C.skin); rect(12, 10 + bob, 1, 3, C.shirtDark); px(12, 13 + bob, C.skin); rect(7, 13 + bob, 2, 1, C.skin); }   // the near hand, arm foreshortened
      else if (dir === 'up') { rect(3, 10 + bob, 1, 3, C.shirt); px(3, 13 + bob, C.skin); rect(12, 10 + bob, 1, 3, C.shirtDark); px(12, 13 + bob, C.skin); }
      else { rect(3 + step, 10 + bob, 2, 3, C.shirtDark); px(3 + step, 13 + bob, C.skin); px(4 + step, 13 + bob, C.skin); px(11, 11 + bob, C.shirt); rect(12, 11 + bob, 3, 1, C.shirt); px(15, 11 + bob, C.skin); }
    } else if (!side) {
      const la = step, ra = -step;
      rect(3, 10 + bob + la, 1, 3, C.shirt); px(3, 13 + bob + la, C.skin);
      rect(12, 10 + bob + ra, 1, 3, C.shirtDark); px(12, 13 + bob + ra, C.skin);
    } else {
      rect(3 + step, 10 + bob, 2, 3, C.shirtDark); px(3 + step, 13 + bob, C.skin); px(4 + step, 13 + bob, C.skin);
      rect(11 - step, 11 + bob, 1, 2, C.shirt); px(11 - step, 13 + bob, C.skin);
    }
    // Build 338: a bow (toward you): the head goes down in front of the chest, half way (bow1, eyes shut) then all the way (bow2,
    // the top of the head and the hat to see); doze: eyes shut where you stand
    if (pose === 'bow2') { rect(4, 10 + bob, 8, 2, C.shirtDark); drawHead(px, rect, C, 'up', 7 + bob); }
    else drawHead(px, rect, C, dir, 4 + bob + (pose === 'bow1' || pose === 'facepalm' || pose === 'hoe1' ? 1 : 0), pose === 'doze' || pose === 'bow1' || pose === 'facepalm', step);   // head (rows 4–9), hair and hat; the hoe's stroke and the pour lean it a pixel (Build 572)
    if (pose === 'facepalm') { rect(7, 7 + bob, 4, 2, C.skin); px(11, 9 + bob, C.skin); px(12, 9 + bob, C.skin); }   // Build 508: the hand over the face
    if (pose === 'salute') { rect(9, 6 + bob, 3, 1, C.skin); rect(12, 6 + bob, 1, 2, C.skin); }   // Build 508: the hand at the brow, under the hat's brim
  };
}

// ---------- icons ----------
export function toolIcon(tool) {
  return sprite(`tool${tool}`, 16, 16, P => {
    if (tool === 'hoe') {
      for (let i = 0; i < 9; i++) { P.px(2 + i, 13 - i, PAL.wood); P.px(3 + i, 13 - i, PAL.woodDark); }
      P.px(2, 14, PAL.woodDark);
      P.rect(9, 2, 6, 3, PAL.metal); P.rect(9, 5, 6, 1, PAL.metalDark); P.rect(10, 1, 4, 1, PAL.metalLight); P.px(9, 2, PAL.metalLight); P.px(11, 6, PAL.metalDark);
    } else {
      P.rect(3, 7, 8, 7, PAL.metal); P.rect(3, 13, 8, 1, PAL.metalDark); P.rect(10, 8, 1, 6, PAL.metalDark); P.rect(4, 8, 1, 4, PAL.metalLight);
      P.rect(4, 6, 6, 1, PAL.metalDark);
      P.px(5, 4, PAL.metalDark); P.rect(6, 3, 3, 1, PAL.metalDark); P.px(9, 4, PAL.metalDark); P.px(5, 5, PAL.metalDark); P.px(9, 5, PAL.metalDark);   // handle
      P.line(11, 9, 14, 5, PAL.metalDark); P.line(11, 8, 14, 4, PAL.metal); P.rect(13, 3, 3, 2, PAL.metal); P.px(13, 3, PAL.metalLight);          // spout + rose
      P.px(15, 6, PAL.waterLight); P.px(14, 8, PAL.water);
    }
  });
}
export function seedIcon(hue, sat, light) {
  return sprite(`seed${hue}${sat}${light}`, 16, 16, P => {
    const S = Math.max(0.45, sat) * 0.85, L = Math.max(0.32, Math.min(0.58, light * 0.85));   // a seed is a small dark version of its fruit, but still its colour
    const c = `hsl(${hue},${Math.round(S * 100)}%,${Math.round(L * 100)}%)`, dark = `hsl(${hue},${Math.round(S * 100)}%,${Math.round(Math.max(0.12, L - 0.2) * 100)}%)`, lite = `hsl(${hue},${Math.round(S * 90)}%,${Math.round(Math.min(0.85, L + 0.25) * 100)}%)`;
    const seedAt = (x, y) => { P.rect(x, y, 2, 3, c); P.px(x + 1, y + 2, dark); P.px(x, y, lite); P.px(x + 1, y + 3, dark); };   // small teardrops
    seedAt(4, 5); seedAt(8, 3); seedAt(11, 7); seedAt(6, 9); seedAt(9, 11); P.px(3, 12, dark); P.px(13, 4, dark);
  });
}
// Build 482: a corm (16×16): the bulb saffron grows from, in its papery brown tunic, a few roots below, a green shoot above
// Build 774: in its own crop's colours, as seeds are (they all came up the same brown): the skin its first, the bud on the shoot its second
export function cormIcon(g = { hue1: 275, sat1: 0.5, light1: 0.6 }) {
  const h = Math.round(g.hue1), S = Math.max(0.4, g.sat1) * 0.8, L = Math.max(0.36, Math.min(0.62, g.light1 * 0.85)), h2 = Math.round(g.hue2 ?? g.hue1), S2 = Math.max(0.5, g.sat2 ?? g.sat1), hsl = (a, b, c) => `hsl(${a},${Math.round(b * 100)}%,${Math.round(c * 100)}%)`;
  return sprite(`corm${h},${S.toFixed(2)},${L.toFixed(2)},${h2},${S2.toFixed(2)}`, 16, 16, P => {
    const o = '#3a2614', tun = hsl(h, S, L), tunLo = hsl(h, S, L - 0.16), tunHi = hsl(h, S * 0.9, Math.min(0.86, L + 0.2)), root = '#d9c7a8', shoot = '#5f9a4a', shootLo = '#3f6f32';
    P.rect(5, 6, 6, 1, o); P.rect(4, 7, 8, 5, o); P.rect(5, 12, 6, 1, o);   // the outline
    P.rect(6, 7, 4, 1, tun); P.rect(5, 8, 6, 3, tun); P.rect(6, 11, 4, 1, tunLo); P.px(5, 8, tunHi); P.px(6, 7, tunHi); P.px(9, 10, tunLo); P.px(7, 9, tunLo);   // the tunic, its papery lines
    P.px(6, 13, root); P.px(8, 13, root); P.px(10, 13, root); P.px(7, 14, root); P.px(9, 14, root);   // the roots
    P.rect(7, 3, 1, 3, shoot); P.rect(8, 2, 1, 4, shoot); P.px(8, 2, shootLo); P.px(9, 3, shoot); P.px(7, 3, shootLo);   // the shoot
    P.rect(7, 1, 2, 2, hsl(h2, S2, 0.55)); P.px(7, 1, hsl(h2, S2, 0.75));
  });
}
// what you plant of a crop: its seeds, or its corm
export const plantIcon = g => (g.corm || 0) >= 0.5 ? cormIcon(g) : seedIcon(Math.round(g.hue1), g.sat1, g.light1);
// Quick hands: a pair of gloves.
export function handsIcon() {
  return sprite('hands', 16, 16, P => {
    for (const [ox, c, d] of [[2, '#e9c48a', '#c9a062'], [9, '#e9c48a', '#c9a062']]) { P.rect(ox, 6, 5, 7, c); P.rect(ox, 12, 5, 1, d); P.rect(ox + 4, 6, 1, 7, d); for (let i = 0; i < 4; i++) P.rect(ox + i, 3 + (i === 0 || i === 3 ? 1 : 0), 1, 3, c); P.px(ox + 1, 3, '#f5dcac'); P.rect(ox - 1, 8, 1, 3, c); P.rect(ox, 13, 5, 2, '#8c5a2b'); }
  });
}
// A can of fuel: a red jerry can with a handle and a cap.
// A bed cover (Build 114): a pale fleece pegged at the corners, drawn see-through so the crop shows under it: a lit
// top, a shaded front edge where it drapes, a few creases, the pegs solid.
export function coverSprite(variant = 0) {
  return sprite(`cover2:${variant}`, 16, 16, P => {
    // a soft white fleece: more solid in the middle where it lifts over the plant, thinner at the edges, soft ripples
    // across it, a scalloped hem at the front where it drapes to the soil, pegged at the corners
    for (let y = 2; y < 14; y++) for (let x = 1; x < 15; x++) {
      const mid = 1 - Math.abs(x - 7.5) / 7.5, a = 0.5 + 0.25 * mid - (y > 11 ? 0.08 : 0);
      const ripple = (y + (variant + (x >> 2)) % 2) % 3 === 0;
      P.px(x, y, ripple ? `rgba(255,255,255,${(a + 0.18).toFixed(2)})` : y >= 12 ? `rgba(214,224,236,${a.toFixed(2)})` : `rgba(246,249,252,${a.toFixed(2)})`);
    }
    for (let x = 1; x < 15; x++) if ((x + variant) % 3 === 0) P.px(x, 14, 'rgba(214,224,236,0.55)');   // the hem's scallops
    for (const [x, y] of [[1, 2], [14, 2], [1, 13], [14, 13]]) { P.px(x, y, '#5a3a1e'); P.px(x, y + 1, '#3b2314'); }   // the pegs
  });
}
export function coverIcon() {
  return sprite('coverIcon', 16, 16, P => {
    P.rect(2, 5, 12, 7, '#e9eef4'); P.rect(2, 5, 12, 1, '#ffffff'); P.rect(2, 11, 12, 1, '#b8c4d2');   // a folded fleece
    P.rect(2, 8, 12, 1, '#cdd6e1'); P.px(13, 6, '#cdd6e1'); P.px(13, 9, '#cdd6e1');
    P.rect(11, 2, 1, 6, '#8c5a2b'); P.px(11, 2, '#b07a3e'); P.rect(10, 7, 3, 1, '#5a3a1e');                        // and a peg through it
  }, 'rgba(40,25,15,0.9)');
}
export function fuelIcon() {
  return sprite('fuel', 16, 16, P => { P.rect(4, 5, 9, 9, '#8f3730'); P.rect(5, 6, 7, 7, '#b84a3c'); P.rect(5, 6, 7, 1, '#d9736a'); P.rect(6, 3, 5, 2, '#5c6273'); P.rect(7, 2, 3, 1, '#5c6273'); P.rect(11, 3, 2, 2, '#c2c8d6'); P.rect(6, 9, 5, 2, '#f6c453'); P.rect(4, 14, 9, 1, 'rgba(30,20,10,0.25)'); });
}
// A coin, for the bank's rows.
export function coinIcon() {
  return sprite('coin', 16, 16, P => { P.rect(4, 3, 8, 10, '#b4863a'); P.rect(3, 4, 10, 8, '#b4863a'); P.rect(5, 4, 6, 8, PAL.gold); P.rect(4, 5, 8, 6, PAL.gold); P.rect(5, 4, 4, 1, '#fff1b8'); P.rect(4, 5, 1, 3, '#fff1b8'); P.rect(7, 6, 2, 4, '#b4863a'); P.rect(4, 14, 9, 1, 'rgba(30,20,10,0.25)'); });
}
// A bag of fertiliser (16×16): a tied sack in the colour of its strongest stat, one band per grade, a gold star per sure star.
// look: {stat, grade, stars} from fertiliser.fertLook; with nothing it is the plain brown bag.
const STAT_COLOUR = { speed: ['#8fd36a', '#5fa14a'], quality: ['#f6c453', '#b57a1f'], yield: ['#e8a23b', '#b86d1f'], waterKeep: ['#7fb4e6', '#3f72a8'], hardiness: ['#c47a5a', '#8a4a32'], mutation: ['#c47fe6', '#8a5cc0'] };
// The tower (Build 89, 16×28): a picker and/or a planter stacked on a sprinkler. A steel mast on a base plate; the planter's
// seed funnel rings it low down with a drop tube and disc to the left; the picker's collar and folded arm sit high, its
// bin at the foot on the right. Each part wears its tier as it does alone: wood, steel, steel with gold. pk / pl: the
// tier, or -1 when that machine is not on it. The game sets the sprinkler's own head on top and draws the boom when out.
export function towerSprite(pk = -1, pl = -1, pkFull = false, plFull = false, armOut = false) {
  return sprite(`tower:${pk}:${pl}:${pkFull ? 1 : 0}${plFull ? 1 : 0}${armOut ? 1 : 0}`, 16, 28, P => {
    P.rect(2, 26, 12, 2, 'rgba(30,20,10,0.28)');
    P.rect(5, 25, 6, 1, PAL.metalDark); P.rect(4, 26, 8, 1, PAL.metalDark);                        // base plate
    P.rect(7, 3, 2, 22, PAL.metalDark); P.rect(7, 3, 1, 22, PAL.metal);                               // the mast
    if (pl >= 0) {
      const steel = pl > 0, edge = steel ? PAL.metalDark : PAL.woodDark, fill = steel ? PAL.metal : PAL.wood, rim = pl === 2 ? PAL.gold : steel ? PAL.metalLight : PAL.woodLight;
      for (let r = 0; r < 4; r++) { const ww = 12 - r * 2, x = 8 - ww / 2; P.rect(x, 14 + r, ww, 1, edge); if (ww > 2) P.rect(x + 1, 14 + r, ww - 2, 1, fill); }
      P.rect(2, 14, 12, 1, rim);
      P.line(4, 17, 3, 22, PAL.metalDark); P.rect(2, 22, 3, 3, PAL.metalDark); P.px(3, 23, PAL.metalLight);   // drop tube and disc
      if (pl === 2) { P.line(11, 17, 12, 20, PAL.metalDark); }
      if (plFull) { P.px(4, 14, '#5e4a2a'); P.px(6, 14, '#d9a84e'); P.px(10, 14, '#5e4a2a'); }
    }
    if (pk >= 0) {
      const col = pk === 0 ? PAL.woodDark : PAL.metalDark;
      P.rect(6, 8, 4, 2, col); P.px(6, 8, pk === 0 ? PAL.wood : PAL.metalLight); if (pk === 2) P.px(9, 8, PAL.gold);   // the collar the boom turns on
      if (!armOut) { const a = pk === 0 ? PAL.wood : PAL.metal; P.line(10, 9, 13, 11, a); P.line(13, 11, 13, 14, PAL.metalDark); P.px(12, 15, PAL.outline); P.px(14, 15, PAL.outline); }
      if (pk === 0) { P.rect(10, 21, 6, 5, '#8a6230'); P.rect(11, 22, 4, 3, '#c9a35a'); P.px(12, 22, '#a57f3c'); }
      else if (pk === 1) { P.rect(10, 20, 6, 6, PAL.woodDark); P.rect(11, 21, 4, 4, PAL.wood); P.rect(10, 22, 6, 1, PAL.metalDark); }
      else { P.rect(10, 20, 6, 6, PAL.metalDark); P.rect(11, 21, 4, 4, PAL.metal); P.rect(10, 20, 6, 1, PAL.gold); }
      if (pkFull) { P.px(11, 20, '#e86a6a'); P.px(13, 20, '#f6c453'); P.px(14, 20, '#8fd36a'); }
    }
  }, 'own');
}
// The key cap over the station E opens (11×11, drawn at half a world pixel): a cream face with a margin all round the E,
// a lit top edge, and the key's darker side below it.
export function keyCapSprite() {
  return sprite('keycap4', 11, 11, P => {
    const ink = '#3b2314';
    P.rect(1, 0, 9, 11, ink); P.rect(0, 1, 11, 9, ink);                                            // the outline, corners clipped
    P.rect(1, 1, 9, 7, '#f5e6c3'); P.rect(2, 1, 7, 1, '#fffaf0'); P.rect(1, 8, 9, 2, '#c9a878'); P.rect(1, 8, 9, 1, '#b8956a');   // face, lit edge, the side
    P.rect(3, 2, 2, 5, ink); P.rect(5, 2, 3, 1, ink); P.rect(5, 4, 2, 1, ink); P.rect(5, 6, 3, 1, ink);   // E: a two-wide stem, three arms
  });
}
export function fertIcon(look = null) {
  const stat = look?.stat || null, grade = look?.grade || 1, stars = look?.stars || 0;
  // Build 88: the original open sack again. Plain compost is drawn exactly as it always was; a bag with a strong stat gets
  // flecks in that stat's colour and a stitched label in it, a pip on the label per grade, and gold stars on the rim.
  return sprite(`fert2:${stat}:${grade}:${stars}`, 16, 16, P => {
    P.rect(3, 5, 10, 9, '#5a4a2a'); P.rect(3, 4, 10, 1, '#7a6a3a');                                   // the sack and its rolled rim
    if (!stat) { P.px(5, 7, '#8bc34a'); P.px(9, 9, '#8bc34a'); P.px(7, 11, '#c9b07c'); }
    else {
      const [c, cd] = STAT_COLOUR[stat];
      P.px(5, 6, c); P.px(8, 7, c); P.px(10, 6, c);                                                     // flecks
      P.rect(5, 9, 6, 4, cd); P.rect(6, 10, 4, 2, c);                                                   // the label
      for (let g = 0; g < Math.min(3, grade); g++) P.px(6 + g, 11, '#fff8e0');                          // grade pips
    }
    for (let k = 0; k < stars; k++) P.px(5 + k * 3, 4, PAL.gold);                                       // stars on the rim
  });
}

// ---------- the market ----------
// A market stall (32×28 over a two-tile footprint): two posts, a plank counter along the bottom and a striped awning
// with a scalloped edge. variant 0 is yours (red), 1 the seed merchant (green), 2 the hardware stall (blue).
export function stallSprite(variant = 0, xmas = false) {   // Build 624: xmas, a garland and bulbs
  return sprite(`stall${variant}${xmas ? 'x' : ''}`, 32, 28, P => {
    const stripe = STALL_STRIPE[variant][0], stripeDark = STALL_STRIPE[variant][1], cloth = '#f5e6c3', clothDark = '#e0cda2';
    P.rect(2, 10, 2, 18, PAL.woodDark); P.rect(28, 10, 2, 18, PAL.woodDark); P.px(2, 10, PAL.woodLight); P.px(28, 10, PAL.woodLight);   // posts
    P.rect(0, 19, 32, 7, PAL.wood); P.rect(0, 19, 32, 1, PAL.woodLight); P.rect(0, 25, 32, 1, PAL.woodDark); P.rect(0, 22, 32, 1, PAL.woodDark);   // the counter
    P.rect(1, 26, 30, 2, PAL.woodDark); P.rect(3, 27, 26, 1, '#2f1f12');                                                                    // its shadow and feet
    const aw = variant < 3 ? 8 : 5;   // a keeper's stall has a shorter awning, so the keeper's face shows under it
    for (let x = 0; x < 32; x++) { const s = Math.floor(x / 4) % 2; P.rect(x, 2, 1, aw, s ? cloth : stripe); P.px(x, 2, s ? clothDark : stripeDark); P.px(x, 1 + aw, s ? clothDark : stripeDark); }   // the awning
    for (let x = 0; x < 32; x += 4) { P.rect(x + 1, 2 + aw, 2, 1, Math.floor(x / 4) % 2 ? cloth : stripe); P.px(x + 1, 3 + aw, Math.floor(x / 4) % 2 ? clothDark : stripeDark); P.px(x + 2, 3 + aw, Math.floor(x / 4) % 2 ? clothDark : stripeDark); }   // scallops
    P.rect(0, 1, 32, 1, PAL.woodDark); P.rect(0, 0, 32, 1, PAL.wood);                                                                       // the rail the awning hangs from
    if (variant < 3) { P.rect(6, 12, 20, 5, PAL.woodLight); P.rect(6, 12, 20, 1, '#c99a66'); P.rect(6, 16, 20, 1, PAL.woodDark); }        // the name board under the awning (the other stalls show their keeper there instead)
    if (variant === 0) { P.rect(9, 13, 4, 3, '#e8a23b'); P.rect(14, 13, 4, 3, '#8fd36a'); P.rect(19, 13, 4, 3, '#e86a6a'); }                // yours: three bright squares, produce
    else if (variant === 1) { for (let i = 0; i < 4; i++) { P.px(10 + i * 4, 14, '#5e4a2a'); P.px(11 + i * 4, 13, '#8fd36a'); } }            // seeds: seeds and sprouts
    else if (variant === 2) { P.rect(10, 13, 2, 3, PAL.metal); P.rect(14, 14, 5, 1, PAL.metalDark); P.rect(21, 13, 2, 3, PAL.gold); }        // hardware: a bolt, a pipe, a can
    else stallGoods(P, variant, 19);                                                                                                          // the other farmers' stalls (Build 120): their goods on the counter
    if (xmas) stallXmas(P, 32, 0, 2 + aw);
  }, 'rgba(40,25,15,0.95)');
}
// Build 624: a garland of fir with berries along a stall's rail, two rows from `rail`, and bulbs hung under its scallops
// two rows below `hem`, static, in the lights' four colours in turn
function stallXmas(P, w, rail, hem = null) {
  for (let x = 0; x < w; x++) { P.px(x, rail, x % 3 === 1 ? '#4c8f48' : '#2f6b33'); if (x % 5 === 2) P.px(x, rail + 1, '#e23a3a'); else if (x % 2) P.px(x, rail + 1, '#2f6b33'); }
  if (hem != null) for (let x = 2, i = 0; x < w; x += 4, i++) P.px(x, hem + 2, LIGHTS[i % LIGHTS.length]);
}
// Build 624: a red hat with a white brim and a pom, 8×6, laid over a figure's head at Christmas
// Build 757: the town's notice board: a roofed board on two posts, papers pinned to it
export const townBoardSprite = () => sprite('townboard', 36, 32, P => { P.rect(2, 31, 32, 1, 'rgba(20,12,6,0.25)'); for (const x of [4, 29]) { P.rect(x, 17, 3, 14, '#5a3a1e'); P.rect(x, 17, 1, 14, '#8a5a2e'); }
  P.rect(1, 3, 34, 18, '#3b2314'); P.rect(2, 4, 32, 16, '#8a5a2e'); P.rect(4, 6, 28, 12, '#c99a66'); P.rect(4, 6, 28, 1, '#a87c4c'); P.rect(0, 0, 36, 3, '#5a3a1e'); P.rect(0, 0, 36, 1, '#a0693a'); P.rect(0, 3, 36, 1, '#2f1d10');
  for (const [a, b, w, h, c] of [[6, 7, 9, 10, '#fbf1d6'], [17, 7, 6, 6, '#f1e2c4'], [25, 8, 6, 8, '#fbf1d6'], [18, 14, 5, 3, '#fbf1d6']]) { P.rect(a, b, w, h, c); P.rect(a, b + h - 1, w, 1, '#d9c39a'); for (let q = 3; q < h - 1; q += 2) P.rect(a + 1, b + q, w - 2, 1, '#b7a27a'); P.px(a + (w >> 1), b, '#c43a1c'); } });
// Build 760: the computer at the market: a cream monitor on a small desk, a keyboard before it, a cursor blinking
export const computerDeskSprite = (f = 0) => sprite('compdesk' + f, 26, 28, P => { P.rect(1, 27, 24, 1, 'rgba(20,12,6,0.25)'); for (const x of [2, 21]) { P.rect(x, 19, 3, 8, '#5a3a1e'); P.rect(x, 19, 1, 8, '#8a5a2e'); }
  P.rect(0, 15, 26, 4, '#3b2314'); P.rect(1, 15, 24, 2, '#b98a54'); P.rect(1, 17, 24, 1, '#8a5a2e'); P.rect(6, 19, 14, 2, '#3b2314'); P.rect(7, 19, 12, 1, '#6f4826');
  P.rect(5, 0, 16, 13, '#3b2314'); P.rect(6, 1, 14, 11, '#d8cdb2'); P.rect(6, 1, 14, 1, '#efe6ce'); P.rect(6, 11, 14, 1, '#b8ab8c'); P.rect(7, 2, 12, 8, '#2b3a3a'); P.rect(8, 3, 10, 6, '#f4f1e6'); P.rect(8, 3, 10, 1, '#b8b2a4');
  P.rect(9, 5, 3, 1, '#c0452c'); P.rect(13, 5, 4, 1, '#8a8474'); P.rect(9, 7, 6, 1, '#8a8474'); if (f) P.px(16, 7, '#26231c'); P.px(18, 11, '#6fce4e'); P.rect(9, 13, 8, 2, '#3b2314'); P.rect(10, 13, 6, 1, '#b8ab8c');
  P.rect(4, 16, 13, 2, '#e8dfc8'); for (let x = 5; x < 16; x += 2) P.px(x, 16, '#8a8474'); P.rect(19, 16, 2, 2, '#e8dfc8'); });
export const santaHatSprite = () => sprite('santahat', 8, 6, P => { const red = '#d9342b', redLo = '#a8231c', white = '#fbfbfb'; P.rect(1, 3, 6, 2, red); P.rect(2, 2, 4, 1, red); P.rect(3, 1, 2, 1, red); P.px(4, 0, redLo); P.px(5, 0, white); P.px(6, 1, white); P.rect(0, 5, 8, 1, white); P.px(1, 3, redLo); P.px(1, 4, redLo); });
// Build 120: the market's other stalls. Awning colours by variant (0 yours, 1 seeds, 2 hardware, 3 bakery, 4 flowers,
// 5 dairy, 6 honey) and the goods set out on a counter whose top is at row y0.
const STALL_STRIPE = [['#c8553d', '#a0412f'], ['#5fa14a', '#3f7a1f'], ['#4f8fcf', '#3f72a8'], ['#d9822b', '#a85a1f'], ['#c66aa8', '#94487c'], ['#e6c23a', '#b8952a'], ['#7a5fb0', '#5a448a'], ['#b8653a', '#8a4826'], ['#6fa8a0', '#4a7f78'], ['#b8344a', '#8a2438'], ['#8a6a3a', '#6a4e28']];   // + 7 pottery, 8 wool, 9 jam, 10 compost (Build 132)
function stallGoods(P, variant, y0) {
  if (variant >= 3 && variant <= 9) return;   // Build 135: the stalls set out their real goods (drawn by the game); only the compost sacks are painted on
  if (variant === 3) for (let i = 0; i < 4; i++) { const x = 4 + i * 7; P.rect(x, y0 - 3, 5, 3, '#c98a45'); P.rect(x, y0 - 3, 5, 1, '#e0a862'); P.px(x + 1, y0 - 2, '#a86a2c'); P.px(x + 3, y0 - 2, '#a86a2c'); }   // loaves
  if (variant === 4) for (let i = 0; i < 4; i++) { const x = 5 + i * 7; P.rect(x, y0 - 2, 3, 2, '#6b4423'); for (const [dx, c] of [[0, '#f2a7c3'], [1, '#f6c453'], [2, '#ffffff'], [-1, '#e86a6a'], [3, '#c66aa8']]) P.px(x + dx, y0 - 4 - (dx & 1), c); P.px(x + 1, y0 - 3, '#5fa14a'); }   // buckets of flowers
  if (variant === 5) for (let i = 0; i < 3; i++) { const x = 5 + i * 9; P.rect(x, y0 - 4, 6, 4, '#f0c94a'); P.rect(x, y0 - 4, 6, 1, '#f8dc7a'); P.rect(x + 1, y0 - 1, 4, 1, '#c99a2a'); P.px(x + 2, y0 - 3, '#d8b03a'); }   // cheese wheels
  if (variant === 6) for (let i = 0; i < 5; i++) { const x = 4 + i * 5; P.rect(x, y0 - 4, 3, 4, '#e89a2a'); P.rect(x, y0 - 4, 3, 1, '#f6e3b0'); P.px(x + 1, y0 - 2, '#ffc94a'); }   // jars of honey
  if (variant === 7) for (let i = 0; i < 4; i++) { const x = 4 + i * 7, h = 4 + (i % 2); P.rect(x, y0 - h, 5, h, '#c0703e'); P.rect(x + 1, y0 - h - 1, 3, 1, '#9a5430'); P.rect(x, y0 - h, 1, h, '#d98a52'); P.px(x + 2, y0 - 2, '#8a4826'); }   // pots and jugs
  if (variant === 8) for (let i = 0; i < 5; i++) { const x = 4 + i * 5, c = ['#f1f1f1', '#e8a23b', '#8fc4ef', '#c66aa8', '#8fd36a'][i]; P.rect(x, y0 - 3, 4, 3, c); P.px(x + 1, y0 - 2, 'rgba(0,0,0,0.18)'); P.px(x + 2, y0 - 3, 'rgba(255,255,255,0.4)'); }   // skeins of wool
  if (variant === 10) for (let i = 0; i < 4; i++) {   // sacks: fat at the bottom, tied at the neck, a coloured band
    const x = 3 + i * 7, c = ['#8a6a44', '#8fd36a', '#f6c453', '#7fb4e6'][i], sack = '#cdb68a', dark = '#a8946a', lt = '#e6d4ac';
    P.rect(x, y0 - 4, 7, 4, sack); P.rect(x + 1, y0 - 6, 5, 2, sack); P.rect(x + 2, y0 - 7, 3, 1, dark); P.px(x + 1, y0 - 8, sack); P.px(x + 5, y0 - 8, sack); P.rect(x + 2, y0 - 8, 3, 1, lt);   // body, shoulders, the tie, the ears
    P.rect(x, y0 - 3, 7, 1, c); P.px(x + 1, y0 - 5, lt); P.px(x + 1, y0 - 4, lt); P.rect(x, y0 - 1, 7, 1, dark); P.px(x + 6, y0 - 4, dark); P.px(x + 6, y0 - 2, dark);
  }   // Build 132: sacks of compost, each with its colour band
  if (variant === 9) for (let i = 0; i < 5; i++) { const x = 4 + i * 5, c = ['#b8344a', '#6a3a8a', '#e8823a', '#b8344a', '#5fa14a'][i]; P.rect(x, y0 - 4, 3, 4, c); P.rect(x, y0 - 4, 3, 1, '#f5e6c3'); P.px(x, y0 - 3, 'rgba(255,255,255,0.35)'); }   // jam and pickles
}
// The back of a stall (32×28), for those across the square that face the fountain: the striped roof from behind, the
// counter's plain back boards, a crate of stock, the posts.
export function stallBackSprite(variant = 3, xmas = false) {
  return sprite(`stallBack${variant}${xmas ? 'x' : ''}`, 32, 28, P => {
    const [stripe, stripeDark] = STALL_STRIPE[variant], cloth = '#f5e6c3', clothDark = '#e0cda2';
    P.rect(2, 10, 2, 18, PAL.woodDark); P.rect(28, 10, 2, 18, PAL.woodDark);
    for (let x = 0; x < 32; x++) { const s = Math.floor(x / 4) % 2; P.rect(x, 1, 1, 9, s ? clothDark : stripeDark); P.px(x, 1, s ? cloth : stripe); }   // the roof seen from behind, in shade
    P.rect(0, 10, 32, 1, PAL.woodDark);
    P.rect(1, 14, 30, 12, PAL.woodDark); P.rect(2, 15, 28, 10, PAL.wood); for (let x = 6; x < 30; x += 6) P.rect(x, 15, 1, 10, PAL.woodDark); P.rect(2, 15, 28, 1, PAL.woodLight);   // the counter's back
    P.rect(20, 18, 8, 6, '#9c6b3f'); P.rect(20, 18, 8, 1, '#c99a66'); P.rect(20, 21, 8, 1, '#7e5430');                                   // a crate of stock behind it
    stallGoods(P, variant, 18);
    P.rect(1, 26, 30, 2, PAL.woodDark);
    if (xmas) stallXmas(P, 32, 10);   // Build 624: the garland on the rail, seen from behind
  }, 'rgba(40,25,15,0.95)');
}
// A bench two tiles long (32×12). face 'down': the back rail behind (you see the seat); 'up': seen from behind, the back
// rail in front, for benches that look at the fountain from below it.
export function longBenchSprite(face = 'down', w = 32) {   // Build 127: any width; three seats at 48
  return sprite(`longBench${face}${w}`, w, 16, P => {
    if (face === 'down') { P.rect(1, 1, w - 2, 3, PAL.woodDark); P.rect(1, 1, w - 2, 1, PAL.wood); for (let x = 4; x < w - 3; x += 14) P.rect(x, 4, 2, 3, PAL.woodDark); }
    P.rect(1, 7, w - 2, 4, PAL.wood); P.rect(1, 7, w - 2, 1, PAL.woodLight); P.rect(1, 10, w - 2, 1, PAL.woodDark);   // the seat
    for (let x = 2; x < w - 3; x += Math.max(14, Math.floor((w - 6) / 3))) P.rect(x, 11, 2, 5, PAL.woodDark); P.rect(w - 4, 11, 2, 5, PAL.woodDark);
    if (face === 'up') { P.rect(1, 10, w - 2, 4, PAL.woodDark); P.rect(1, 10, w - 2, 1, PAL.wood); for (let x = 5; x < w - 2; x += 6) P.px(x, 12, PAL.wood); for (let x = 4; x < w - 3; x += 14) P.rect(x, 14, 2, 2, PAL.woodDark); }   // the back rail, nearest you
  }, 'rgba(40,25,15,0.9)');
}
// The signpost at the end of the track, and the one at the market: a board with a word.
// Cobbles for the square (16×16): rounded stones in a warm grey.
export function cobbleTile(variant = 0) {
  return sprite(`cobble${variant}`, 16, 16, P => {
    P.rect(0, 0, 16, 16, '#8f8470');
    const r = makeRng(1300 + variant);
    for (let y = 0; y < 16; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < 16; x += 4) { const c = r.chance(0.3) ? '#c3b89f' : r.chance(0.5) ? '#b4a991' : '#aa9f88'; P.rect(x, y, 3, 3, c); P.px(x, y, '#cfc4ab'); }
  });
}
// The fountain (32×32): a stone basin, a column with a bowl on top, water that moves between two frames.
export function fountainSprite(frame = 0) {
  return sprite(`fountain${frame}`, 32, 32, P => {
    const stone = '#9a968c', dark = '#6e6b63', light = '#bdb9ae', water = PAL.water, wl = PAL.waterLight;
    P.rect(2, 20, 28, 10, dark); P.rect(3, 19, 26, 10, stone); P.rect(4, 19, 24, 1, light); P.rect(0, 23, 32, 6, dark); P.rect(1, 22, 30, 6, stone); P.rect(2, 22, 28, 1, light);   // the basin
    P.rect(5, 23, 22, 4, water); for (let i = 0; i < 6; i++) P.px(6 + i * 4 + (frame ? 2 : 0), 24 + (i % 2), wl);                                                                // water in the basin
    P.rect(14, 8, 4, 15, dark); P.rect(15, 8, 2, 15, stone); P.px(15, 8, light);                                                                                                  // the column
    P.rect(10, 6, 12, 3, dark); P.rect(11, 5, 10, 3, stone); P.rect(12, 5, 8, 1, light); P.rect(13, 6, 6, 1, water);                                                             // the bowl
    P.rect(15, 1, 2, 4, wl); P.px(frame ? 13 : 12, 3, wl); P.px(frame ? 18 : 19, 3, wl); P.px(frame ? 11 : 12, 6 + (frame ? 1 : 0), wl); P.px(frame ? 20 : 19, 6 + (frame ? 0 : 1), wl);   // the spout and its spray
    P.px(9, 20 + (frame ? 1 : 0), wl); P.px(22, 21 - (frame ? 1 : 0), wl);                                                                                                        // drips into the basin
    P.rect(2, 30, 28, 2, 'rgba(30,20,10,0.25)');
  });
}
// Your tent (64 wide): the back half is the striped roof and the back wall, drawn behind you; the front half is the
// counter with the name board, drawn in front. Together they cover three tile rows.
export function tentBackSprite() {
  return sprite('tentBack', 64, 32, P => {
    const red = '#c8553d', redDark = '#a0412f', cloth = '#f5e6c3', clothDark = '#e0cda2';
    for (let y = 0; y < 14; y++) { const x0 = 8 - Math.min(8, y), w = 48 + Math.min(16, y * 2); for (let x = x0; x < x0 + w; x++) { const s = Math.floor((x + 2) / 6) % 2; P.px(x, y + 2, s ? cloth : red); } }   // the roof, peaking
    P.rect(0, 15, 64, 2, redDark); for (let x = 0; x < 64; x += 6) { P.rect(x + 1, 17, 4, 1, Math.floor((x + 2) / 6) % 2 ? clothDark : red); }                                     // the hem and scallops
    P.rect(2, 18, 60, 14, '#e7d7b2'); P.rect(2, 18, 60, 1, clothDark); for (let x = 6; x < 60; x += 10) P.rect(x, 19, 1, 13, 'rgba(120,90,60,0.18)');                              // the back wall
    P.rect(1, 14, 2, 18, PAL.woodDark); P.rect(61, 14, 2, 18, PAL.woodDark); P.px(1, 14, PAL.woodLight); P.px(61, 14, PAL.woodLight);                                              // the poles
    P.px(31, 0, PAL.gold); P.px(32, 0, PAL.gold); P.px(31, 1, '#d9a84e'); P.px(32, 1, '#d9a84e');                                                                                  // the finial
  });
}
export function tentFrontSprite() {
  return sprite('tentFront', 64, 16, (P, ctx) => {
    P.rect(0, 2, 64, 9, PAL.wood); P.rect(0, 2, 64, 1, PAL.woodLight); P.rect(0, 10, 64, 1, PAL.woodDark); P.rect(0, 6, 64, 1, PAL.woodDark);   // the counter
    P.rect(1, 11, 62, 2, PAL.woodDark); P.rect(3, 12, 58, 1, '#2f1f12');                                                                     // its shadow and feet
    P.rect(20, 0, 24, 5, PAL.woodLight); P.rect(20, 0, 24, 1, '#c99a66'); P.rect(20, 4, 24, 1, PAL.woodDark);                                // the name board hanging over the counter
    drawText(ctx, 'FARM', 22, 0, '#3b2314', 1);
  }, 'rgba(40,25,15,0.95)');
}
// Build 127: your stall, open like the others and three tiles wide: the awning on two posts is drawn behind you (48×26),
// the counter in front of you (48×14) with the FARM board on its face. No back wall: you can see the square through it.
export function yourStallBackSprite(xmas = false) {
  return sprite(xmas ? 'yourStallBackx' : 'yourStallBack', 48, 26, P => {
    const red = '#c8553d', redDark = '#a0412f', cloth = '#f5e6c3', clothDark = '#e0cda2';
    P.rect(2, 8, 2, 18, PAL.woodDark); P.rect(44, 8, 2, 18, PAL.woodDark); P.px(2, 8, PAL.woodLight); P.px(44, 8, PAL.woodLight);   // the posts
    P.rect(0, 0, 48, 1, PAL.wood); P.rect(0, 1, 48, 1, PAL.woodDark);                                                                 // the rail
    for (let x = 0; x < 48; x++) { const s = Math.floor(x / 4) % 2; P.rect(x, 2, 1, 6, s ? cloth : red); P.px(x, 2, s ? clothDark : redDark); P.px(x, 7, s ? clothDark : redDark); }   // the awning
    for (let x = 0; x < 48; x += 4) { const s = Math.floor(x / 4) % 2; P.rect(x + 1, 8, 2, 1, s ? cloth : red); P.px(x + 1, 9, s ? clothDark : redDark); P.px(x + 2, 9, s ? clothDark : redDark); }   // scallops
    if (xmas) stallXmas(P, 48, 0, 8);   // Build 624
  }, 'rgba(40,25,15,0.95)');
}
// Build 773: the pawnshop's sign, over your stall: its name on a plank, the three gold balls hung at each end
export const pawnSignSprite = () => sprite('pawnSign', 48, 20, (P, ctx) => {
  P.rect(11, 1, 26, 11, '#3b2314'); P.rect(12, 2, 24, 9, '#1f4a35'); P.rect(12, 2, 24, 1, '#2f6a4c'); P.rect(12, 10, 24, 1, '#16382a'); drawText(ctx, 'PAWN', 16, 4, '#f6c453', 1, null); P.rect(17, 12, 2, 8, PAL.woodDark); P.rect(29, 12, 2, 8, PAL.woodDark);
  for (const x of [0, 37]) { P.rect(x, 3, 11, 1, '#3b2314'); for (const [a, b] of [[0, 6], [7, 6], [3, 11]]) { P.rect(x + a + 1, 4, 1, b - 4, '#6b4e2e'); P.rect(x + a + 1, b, 2, 4, '#e3a92f'); P.rect(x + a, b + 1, 4, 2, '#e3a92f'); P.rect(x + a + 1, b + 3, 2, 1, '#a8701a'); P.px(x + a + 3, b + 2, '#a8701a'); P.px(x + a + 1, b + 1, '#fff0b0'); } }
});
export function yourStallFrontSprite(open = true) {   // Build 132: the board on its face says whether you are open
  return sprite(`yourStallFront${open ? 1 : 0}`, 48, 14, (P, ctx) => {
    P.rect(0, 1, 48, 9, PAL.wood); P.rect(0, 1, 48, 1, PAL.woodLight); P.rect(0, 9, 48, 1, PAL.woodDark); P.rect(0, 5, 48, 1, PAL.woodDark);   // the counter
    P.rect(1, 10, 46, 2, PAL.woodDark); P.rect(3, 11, 42, 1, '#2f1f12');                                                                     // its shadow and feet
    P.rect(10, 3, 28, 6, open ? '#e8f0d0' : '#f0dcd0'); P.rect(10, 3, 28, 1, '#ffffff'); P.rect(10, 8, 28, 1, PAL.woodDark); P.rect(9, 3, 1, 6, PAL.woodDark); P.rect(38, 3, 1, 6, PAL.woodDark);
    const word = open ? 'OPEN' : 'CLOSED'; drawText(ctx, word, 24 - word.length * 2, 4, open ? '#3f7a1f' : '#a0412f', 1, null);   // the board on its face
  }, 'rgba(40,25,15,0.95)');
}
// The market's fountain (Build 127): four tiles wide, a wide stone basin, a column with two bowls, water falling from one
// to the next. Two frames.
export function bigFountainSprite(frame = 0, xmas = false) {   // Build 624: xmas, snow on its rims
  return sprite(`bigFountain${frame}${xmas ? 'x' : ''}`, 64, 56, P => {
    const stone = '#9a968c', dark = '#6e6b63', light = '#bdb9ae', water = PAL.water, wl = PAL.waterLight;
    P.rect(3, 34, 58, 20, dark); P.rect(4, 32, 56, 20, stone); P.rect(6, 32, 52, 1, light); P.rect(0, 40, 64, 14, dark); P.rect(1, 38, 62, 13, stone); P.rect(3, 38, 58, 1, light);   // the basin, two steps
    P.rect(5, 41, 54, 8, water); for (let i = 0; i < 10; i++) P.px(8 + i * 5 + (frame ? 2 : 0), 43 + (i % 3), wl); P.rect(5, 41, 54, 1, '#7fb4e6');           // its water
    P.rect(28, 14, 8, 28, dark); P.rect(29, 14, 6, 28, stone); P.px(30, 14, light); P.rect(29, 28, 6, 1, dark);                                                 // the column
    P.rect(18, 22, 28, 5, dark); P.rect(19, 21, 26, 5, stone); P.rect(20, 21, 24, 1, light); P.rect(21, 22, 22, 2, water);                                    // the lower bowl
    P.rect(24, 10, 16, 4, dark); P.rect(25, 9, 14, 4, stone); P.rect(26, 9, 12, 1, light); P.rect(27, 10, 10, 1, water);                                        // the upper bowl
    if (xmas) { const sn = '#f4f7fb'; P.rect(6, 31, 52, 2, sn); P.rect(3, 37, 58, 2, sn); P.rect(20, 20, 24, 2, sn); P.rect(26, 8, 12, 2, sn); for (let x = 4; x < 60; x += 7) P.px(x, 33, '#dfe7f0'); }   // Build 624: snow on the basin's steps and the bowls' rims
    P.rect(31, 2, 2, 7, wl); P.px(frame ? 29 : 28, 5, wl); P.px(frame ? 34 : 35, 5, wl); P.px(frame ? 27 : 26, 8, wl); P.px(frame ? 36 : 37, 8, wl);       // the spout and its spray
    for (const x of [19, 44]) for (let y = 26; y < 41; y += 2) P.px(x + ((y + (frame ? 1 : 0)) % 4 === 0 ? 1 : 0), y, wl);                                     // water falling from the lower bowl
    for (const x of [25, 38]) for (let y = 13; y < 21; y += 2) P.px(x, y + (frame ? 1 : 0), wl);                                                              // and from the upper
    P.rect(2, 53, 60, 3, 'rgba(30,20,10,0.25)');
  });
}
// A seat (16×12): a plank bench on two legs.
export function seatSprite() {
  return sprite('seat', 16, 12, P => {
    P.rect(1, 4, 14, 3, PAL.wood); P.rect(1, 4, 14, 1, PAL.woodLight); P.rect(1, 6, 14, 1, PAL.woodDark);
    P.rect(2, 7, 2, 4, PAL.woodDark); P.rect(12, 7, 2, 4, PAL.woodDark); P.rect(1, 1, 14, 2, PAL.woodDark); P.rect(1, 1, 14, 1, PAL.wood);
  }, 'own');
}
export function roadSignSprite(label = 'MARKET') {
  return sprite('roadsign' + label, 36, 24, (P, ctx) => {
    P.rect(17, 11, 2, 13, PAL.woodDark); P.px(17, 13, PAL.wood);
    P.rect(1, 1, 34, 11, PAL.woodLight); P.rect(1, 1, 34, 1, '#c99a66'); P.rect(1, 11, 34, 1, PAL.woodDark); P.rect(1, 1, 1, 11, PAL.wood); P.rect(34, 1, 1, 11, PAL.woodDark);
    drawText(ctx, label, Math.round((36 - textWidth(label, 1)) / 2), 4, '#fbeccb', 1, '#3b2314');   // Build 241: light lettering, a dark edge: reads on the wood
    P.px(2, 2, PAL.metalDark); P.px(33, 2, PAL.metalDark); P.px(2, 10, PAL.metalDark); P.px(33, 10, PAL.metalDark);
  });
}
// Shoppers: the farmer's build in other clothes. Six looks; two go bare-headed.
const VILLAGERS = [   // 0–5 shoppers; 6–11 stall keepers (Build 121), in aprons
  { shirt: '#5f84bd', shirtDark: '#3f5f94', bib: '#6b4423', bibDark: '#4a2f16', strap: '#8a6a44', hat: '#8a6a44', hatDark: '#6b4e2e', band: '#3b2314' },
  { shirt: '#8fd36a', shirtDark: '#5fa14a', bib: '#3b2314', bibDark: '#2a1a0c', strap: '#5e4a2a', hat: null, hair: '#2a1f14' },
  { shirt: '#e86a6a', shirtDark: '#b84848', bib: '#4a6fa5', bibDark: '#365582', strap: '#5f84bd', hat: '#f1f1f1', hatDark: '#cfcfcf', band: '#e86a6a', skin: '#c58c5a', skinDark: '#a06e42', hair: '#2a1f14' },
  { shirt: '#f6c453', shirtDark: '#d9a84e', bib: '#4a3220', bibDark: '#2f1f12', strap: '#6b4423', hat: null, hair: '#d9a84e', skin: '#f1c7a1' },
  { shirt: '#c47fe6', shirtDark: '#9a5cc0', bib: '#2a2a2a', bibDark: '#111', strap: '#555', hat: '#4a3220', hatDark: '#2f1f12', band: '#8a6a44', skin: '#8d5a3a', skinDark: '#6e4328', hair: '#1a1008' },
  { shirt: '#bfe9f7', shirtDark: '#8cc6f0', bib: '#8c5a2b', bibDark: '#6b4423', strap: '#b07a3e', hat: '#5fa14a', hatDark: '#3f7a1f', band: '#f6c453', hair: '#6b4423' },
  { shirt: '#f5e6c3', shirtDark: '#d9c39a', bib: '#ffffff', bibDark: '#d9d9d9', strap: '#cfcfcf', hat: '#ffffff', hatDark: '#d9d9d9', band: '#e0cda2', skin: '#f1c7a1' },
  { shirt: '#5fa14a', shirtDark: '#3f7a1f', bib: '#e8d4b8', bibDark: '#c9b08c', strap: '#a88a5a', hat: null, hair: '#b8653a', skin: '#f1c7a1' },
  { shirt: '#8fc4ef', shirtDark: '#5f94c6', bib: '#f5f5f5', bibDark: '#d6d6d6', strap: '#bfbfbf', hat: '#c9a46b', hatDark: '#9c7a45', band: '#5a3a1e', skin: '#c99a73' },
  { shirt: '#e6b13a', shirtDark: '#b8892a', bib: '#6b4423', bibDark: '#4a2f16', strap: '#8c5a2b', hat: null, hair: '#3b2314', skin: '#8d5a3a' },
  { shirt: '#b8344a', shirtDark: '#8a2438', bib: '#e8d4b8', bibDark: '#c9b08c', strap: '#a88a5a', hat: '#2f4f2f', hatDark: '#1f3a1f', band: '#e8d4b8', skin: '#f1c7a1' },
  { shirt: '#7a5fb0', shirtDark: '#5a448a', bib: '#c9a46b', bibDark: '#9c7a45', strap: '#6b4423', hat: null, hair: '#e8e8e8', skin: '#e0b48c' },
  // Build 761: who brings pictures: a dealer in a waistcoat, an agent in a dark suit, the auction house in green, its guard
  { shirt: '#efe6d2', shirtDark: '#cfc3a6', bib: '#7a4a2a', bibDark: '#5a3319', strap: '#7a4a2a', hat: '#7a4a2a', hatDark: '#5a3319', band: '#d9a84e', hair: '#5a3a1e', skin: '#e0b48c' },
  { shirt: '#3a3f4c', shirtDark: '#272b36', bib: '#3a3f4c', bibDark: '#272b36', strap: '#efe9da', hat: null, hair: '#1a1410', skin: '#8d5a3a', skinDark: '#6e4328' },
  { shirt: '#24503e', shirtDark: '#173729', bib: '#24503e', bibDark: '#173729', strap: '#d9a84e', hat: '#1b2a24', hatDark: '#101a16', band: '#d9a84e', hair: '#c9c4b8', skin: '#f1c7a1' },
  { shirt: '#2c3f66', shirtDark: '#1d2b49', bib: '#1a1f2c', bibDark: '#10141d', strap: '#8a93a8', hat: '#1d2b49', hatDark: '#121b30', band: '#c9ced9', hair: '#1a1008', skin: '#c58c5a', skinDark: '#a06e42' },
];
export function villagerSprite(variant, dir, frame, bare = false) { const V = VILLAGERS[variant % VILLAGERS.length], off = bare && V.hat; return figureSprite({ ...C, ...V, ...(off ? { hat: null, hair: V.hair || '#3b2314' } : {}) }, `villager${variant}${off ? 'b' : ''}`, dir, frame, 'idle'); }   // Build 750: `bare`: their own hat off, for the Christmas one
// Build 153/154: a glass water bottle, crop-sized in a 16×16 frame: a cork, a neck, the water as high as the sips left
export function bottleIcon(sips = 4) {
  return sprite(`bottle16_${sips}`, 16, 16, P => {
    P.rect(7, 2, 2, 2, '#a8804a'); P.rect(7, 4, 2, 2, '#cfe6ee'); P.rect(6, 6, 4, 1, '#cfe6ee'); P.rect(5, 7, 6, 7, '#dff2f7'); P.rect(5, 14, 6, 1, '#9fc0cc');   // cork, neck, shoulder, body
    const top = 14 - Math.round(sips / 4 * 6); if (sips > 0) { P.rect(6, top, 4, 14 - top, '#6fb4e6'); P.rect(6, top, 4, 1, '#a8d8ef'); }   // the water
    P.rect(5, 7, 1, 7, '#9fc0cc'); P.rect(10, 7, 1, 7, '#9fc0cc'); P.rect(6, 8, 1, 3, 'rgba(255,255,255,0.85)');
  }, 'rgba(40,25,15,0.9)');
}
// the bottle in the hand (5×8): small, for drinking from
export function bottleHeldSprite(sips = 4) {
  return sprite(`bottleHeld${sips}`, 5, 8, P => {
    P.rect(2, 0, 1, 1, '#a8804a'); P.rect(2, 1, 1, 1, '#cfe6ee'); P.rect(1, 2, 3, 1, '#cfe6ee'); P.rect(0, 3, 5, 5, '#dff2f7');
    const top = 8 - Math.round(sips / 4 * 4); if (sips > 0) P.rect(1, top, 3, 8 - top, '#6fb4e6');
    P.rect(0, 3, 1, 5, '#9fc0cc'); P.rect(4, 3, 1, 5, '#9fc0cc'); P.px(1, 4, '#ffffff');
  }, 'own');
}
// Build 154: a casino chip in pixel art (20×20): a rim of stripes, a raised face, the value on it in the game's font
export function chipSprite(value, face, ink) {
  if (value > 100) return vaultChipSprite(value, face, ink);
  return sprite(`chip:${value}:${face}`, 20, 20, (P, ctx) => {
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) { const dx = x - 9.5, dy = y - 9.5, r = Math.hypot(dx, dy); if (r > 9.6) continue;
      if (r > 8.6) P.px(x, y, '#1c1612');                                                                  // the edge
      else if (r > 6.4) { const a = (Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI) * 8; P.px(x, y, Math.floor(a) % 2 && a % 1 < 0.6 ? '#fbf3df' : face); }   // the rim: stripes
      else if (r > 5.6) P.px(x, y, 'rgba(255,255,255,0.55)');                                             // the inner ring
      else P.px(x, y, face); }
    P.rect(5, 15, 10, 1, 'rgba(0,0,0,0.18)');
    const t = String(value), w = textWidth(t, 1); drawText(ctx, t, Math.round(10 - w / 2), 7, ink, 1, null);
  });
}
// Build 205: the Vault's chips (250 and up): a brass rim with dark notches, a wider face, the value short (1K, 2.5K)
function vaultChipSprite(value, face, ink) {
  return sprite(`vchip:${value}:${face}`, 20, 20, (P, ctx) => {
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) { const dx = x - 9.5, dy = y - 9.5, r = Math.hypot(dx, dy); if (r > 9.6) continue;
      if (r > 8.6) P.px(x, y, '#1c1612');
      else if (r > 7.2) { const a = (Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI) * 12; P.px(x, y, a % 1 < 0.22 ? '#3b2314' : dx + dy < 0 ? '#ffe27a' : '#c9a227'); }   // brass, notched
      else P.px(x, y, face); }
    P.rect(5, 15, 10, 1, 'rgba(0,0,0,0.18)');
    const t = value >= 1000 ? `${value / 1000}K` : String(value), adv = ch => ch === '.' ? 2 : 4, w = [...t].reduce((a, ch) => a + adv(ch), 0) - 1;
    let x = Math.round(10 - w / 2); for (const ch of t) { drawText(ctx, ch, ch === '.' ? x - 1 : x, 7, ink, 1, null); x += adv(ch); }
  });
}
export { sprite as cachedSprite };   // Build 791: for deco.js

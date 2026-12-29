// Draws any genome as a plant in a 24×24 frame (the tile its middle 16: Build 566) for 4 growth stages (+ withered). Each species × stage × v is drawn once and cached.
// Families decide the foliage template and where produce sits; the archetype + shape genes decide what the produce looks
// like. Every archetype is drawn to read as its canonical vegetable at 16 px (carrot, potato, onion, pumpkin, corn, wheat,
// lettuce, pea pod, lavender spike, ...), with the numeric genes bending it: width, elongation, tip, curve, ribs, bumps.
import { hsl, pixelDrawer, makeCanvas, PAL } from './palette.js';
import { makeRng, hashString } from '../rng.js';
import { canonical, shownSurface, warped } from '../genetics.js';
import { DRAWN as HAND } from './drawn.js';

const cache = new Map();

// Build 356: bare: a regrowing plant picked before and growing its next crop, full size with nothing on it yet
export function cropSprite(species, stage, v = 0, unripe = false, bare = false, span = 1, share = 1) {
  const few = share < 1 && stage === 3 && span === 2 ? Math.max(1, Math.ceil(share * treeFruits(species.genome))) : 0;   /* Build 792: a half-picked tree shows what is left on it */
  const key = (few ? 'f' + few + ':' : '') + species.id + ':' + stage + ':' + (v & 3) + (unripe ? ':u' : '') + (bare && stage === 2 ? ':b' : '') + (span === 2 ? ':2' : '');
  if (cache.has(key)) return cache.get(key);
  const F = span === 2 ? FRAME2 : FRAME, [c, ctx] = makeCanvas(F, F), D = span === 1 && drawnOf(species), P = pixelDrawer(ctx);   // Build 567: a 2×2 tree is drawn from its genes
  if (D?.ripe && (stage === 2 || stage === 3)) paint(P, stage === 2 ? (bare ? D.bare : D.young) : unripe ? D.unripe : D.ripe, (x, y) => [x + OFF, y + OFF]);   // Build 566: a hand-drawn crop sits in its tile
  else drawCrop(P, unripe ? unripeGenome(species.genome) : species.genome, stage, v, bare, span, few);
  cache.set(key, c);
  return c;
}
// Build 478: saffron, picked, is the stigmas: three red threads with their yellow ends (the flower stays on the plant)
const SAFFRON = { pal: { r: '#c43a1c', s: '#8e2512', y: '#f0c040' }, rows: ['................', '................', '.......r........', '......r.r...r...', '......r.r..r....', '.....r..s..r....', '.....r...r.r....', '....s....rr.....', '....r....r......', '...rr...s.......', '...r....r.......', '..s....r..y.....', '..r...r...y.....', '.r....s..y......', '.y....y.........', '................'] };
export const threadsOf = sp => !sp?.parents?.length && (sp.base || sp.name?.replace(/^Wild /, '').toLowerCase()) === 'saffron';
// Build 356: the hand-drawn crop a species is, if it is the basic one (not bred from it, not golden)
export const drawnOf = sp => { if (!sp || sp.parents?.length || sp.genome?.traits?.golden) return null; const k = sp.base || sp.name?.replace(/^Wild /, '').toLowerCase(); return HAND[k] || null; };
const paint = (P, art, at = (x, y) => [x, y]) => art.rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { const [px, py] = at(x, y); P.px(px, py, art.pal[ch]); } }));
// Build 348: fruit grown but not yet at its peak: its colours drawn toward a pale green, the leaves as they are
export function unripeGenome(g) {
  const tree = g.family === 'tree', aim = tree ? 62 : 90, toward = h => { let d = aim - h; if (d > 180) d -= 360; if (d < -180) d += 360; return (h + d * 0.9 + 360) % 360; }, U = { ...g, traits: { ...(g.traits || {}), golden: false } };   // on a tree a yellower green, so the fruit still shows against the leaves
  U.hue1 = toward(g.hue1); U.sat1 = 0.4 + 0.25 * g.sat1; U.light1 = 0.5 * g.light1 + (tree ? 0.4 : 0.25); if (g.hue2 != null) { U.hue2 = toward(g.hue2); U.sat2 = 0.35 + 0.25 * (g.sat2 ?? 0.5); U.light2 = 0.5 * (g.light2 ?? 0.5) + 0.27; }
  return U;
}
// Produce icon alone. Cached. The inventory uses one fixed size so slots stay readable; sized (Build 87) draws it at the
// size gene instead, a pea small and a giant pumpkin filling the sprite, for produce lying in the world (belts, crates, stalls).
export function produceScale(g) { return 2.5 + g.size * 4.5; }
// Build 356: unripe: picked before its peak (an item's `u`), so it looks as it did on the plant
export function produceSprite(species, sized = false, unripe = false) {
  const key = species.id + (sized ? ':sz' : ':icon') + (unripe ? ':u' : '');
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(16, 16), D = drawnOf(species);
  const P = pixelDrawer(ctx), g = unripe ? unripeGenome(species.genome) : species.genome;
  if (threadsOf(species)) paint(P, SAFFRON);   // Build 478: picked saffron is its threads, not the flower
  else if (D) { const k = sized ? Math.min(1, produceScale(g) / 6) : 1, o = 8 - 8 * k; paint(P, unripe ? D.fruitUnripe : D.fruit, (x, y) => [Math.floor(o + x * k), Math.floor(o + y * k)]); }   // the size gene shrinks the drawing, never past its own size
  else fitted(P, (Q, k) => drawProduce(Q, g, 8, 8, (sized ? produceScale(g) : 6) - k, colours(g), 0, 16, 6 - k));
  cache.set(key, c);
  return c;
}

// Dried: the same produce smaller, browner and duller, with a crease. Cached.
export function driedSprite(species, sized = false) {
  const key = species.id + (sized ? ':dsz' : ':dried');
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(16, 16);
  const P = pixelDrawer(ctx), g = species.genome;
  const g2 = { ...g, hue1: g.hue1 - 10, sat1: g.sat1 * 0.55, light1: Math.max(0.18, g.light1 * 0.7), hue2: g.hue2 - 10, sat2: g.sat2 * 0.5, light2: Math.max(0.15, g.light2 * 0.7), traits: {} };
  fitted(P, (Q, k) => drawProduce(Q, g2, 8, 9, (sized ? produceScale(g) * 0.75 : 4.5) - k, colours(g2), 0, 16, 6 - k));
  P.px(7, 8, 'rgba(40,20,5,0.35)'); P.px(8, 10, 'rgba(40,20,5,0.35)'); P.px(9, 7, 'rgba(255,230,180,0.25)');
  cache.set(key, c);
  return c;
}
// A lone produce drawn a size smaller until it and its outline fit the 16 px sprite, then slid inside it.
function fitted(P, draw) {
  for (let k = 0; ; k++) {
    const pts = []; draw({ px: (x, y, c) => pts.push([x | 0, y | 0, c]) }, k);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if ((x1 - x0 < 16 && y1 - y0 < 16) || k >= 3) {
      const dx = x0 < 0 ? -x0 : x1 > 15 ? 15 - x1 : 0, dy = y0 < 0 ? -y0 : y1 > 15 ? 15 - y1 : 0;
      for (const [x, y, c] of pts) P.px(x + dx, y + dy, c);
      return;
    }
  }
}
// Build 338: a leafy herb (a bush of little leaf clusters: mint, basil) leans to a true leaf green, not the sea green its hue says
const limeLike = g => g.family === 'tree' && g.archetype === 'crown' && g.hue1 >= 60 && g.hue1 <= 130 && !g.traits?.golden;   // Build 340: a lime's own deeper green, not a yellow-green
const herb = g => g.family === 'bush' && g.archetype === 'cluster' && !g.traits?.golden, herbHue = h => h > 118 && h < 180 ? 112 + (h - 112) * 0.35 : h;
export function colours(g) {
  const golden = g.traits?.golden, hb = herb(g), leafHue = hb ? herbHue(g.leafHue) : g.leafHue;
  const lm = limeLike(g), h1 = golden ? 45 : hb ? herbHue(g.hue1) : lm ? Math.max(g.hue1, 94) : g.hue1, s1 = golden ? 0.95 : hb && h1 !== g.hue1 ? Math.max(g.sat1, 0.62) : lm ? Math.min(g.sat1, 0.68) : g.sat1, l1 = golden ? 0.55 : lm ? Math.min(g.light1, 0.47) : g.light1;
  return {
    main: hsl(h1, s1, l1), dark: hsl(h1, s1, Math.max(0.1, l1 - 0.18)), shade: hsl(h1, s1, Math.max(0.1, l1 - 0.09)),
    light: hsl(h1, Math.min(1, s1), Math.min(0.95, l1 + 0.17)), outline: hsl(h1, Math.min(1, s1 + 0.1), Math.min(0.26, Math.max(0.06, l1 - 0.32))),
    second: hsl(g.hue2, g.sat2, g.light2),
    leaf: hsl(leafHue, 0.55, 0.38), leafDark: hsl(leafHue, 0.55, 0.27), leafLight: hsl(leafHue, 0.6, 0.5),
    netting: hsl(g.hue2, Math.min(0.35, g.sat2), Math.max(0.68, g.light2)),
    stem: hsl(leafHue - 20, 0.4, 0.3), leafLine: hsl(leafHue - 10, 0.5, 0.16), glow: hsl(h1, 0.9, 0.8, 0.45), frost: '#dff3ff',
  };
}
const DEAD = { leafLine: '#3a3229', netting: '#a5957a', main: PAL.withered, dark: PAL.witheredDark, shade: PAL.witheredDark, light: '#a5957a', outline: '#4a4034', second: PAL.witheredDark, leaf: PAL.withered, leafDark: PAL.witheredDark, leafLight: '#a5957a', stem: PAL.witheredDark, glow: 'transparent', frost: 'transparent' };

// Build 566: the plant's frame is 24 px with the tile in the middle (columns and rows 4..19), the ground line at row 19.
// A grown plant spills two pixels past the tile's sides and up past its top, never below the ground line (the tile
// above is drawn first, so a plant stands in front of the bed behind it). `v` mirrors every other plant and jitters
// the leaves, so a bed is not four stamps. Foliage is a mass in four greens (light, leaf, dark, a deep underside), muted
// so the produce is the brightest thing in the plant, and each family has its silhouette from stage 1.
export const FRAME = 24, OFF = 4, GROUND = 19, X = 12, FRAME2 = 40;   // Build 567: a 2×2 tree's frame, the tile its middle 32
const SPILL = 0;   // Build 770 (Cillian: neat, every crop inside its own bed): nothing past the bed's sides
// a pen that only remembers how far left and right it drew, and one that draws narrower, drawn in towards the middle column
const penOf = px => { const P = { px }; P.rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.px(x + i, y + j, c); }; P.line = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) P.px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); }; P.disc = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.5) P.px(cx + x, cy + y, c); }; return P; };
const LO = 4, HI = 19;   // the bed's first and last column in the frame
// leaves wider than the bed are drawn narrower, so their edge stays round and is not cut straight
function foliageIn(P, g, scale, C, rng, stage) {
  let a = X, b = X; foliage(penOf(x => { x |= 0; if (x < a) a = x; if (x > b) b = x; }), g, scale, C, rng(), stage);
  const k = Math.min(1, (X - LO) / Math.max(1, X - a), (HI - X) / Math.max(1, b - X)), r = rng(); if (k === 1) return [foliage(P, g, scale, C, r, stage), r];
  const at = x => X + Math.trunc((x - X) * k), A = foliage(penOf((x, y, c) => P.px(at(x | 0), y, c)), g, scale, C, r, stage); return [A && A.map((q, i) => Array.isArray(q) ? [at(q[0]), ...q.slice(1)] : q), r];
}
// a fruit that would hang over the side is moved in until it is all on the bed
function produceIn(P, g, cx, cy, s, C, seed, clipY) {
  let a = 99, b = -99; const L = []; drawProduce(penOf((x, y, c) => { x |= 0; if (x < a) a = x; if (x > b) b = x; L.push([x, y, c]); }), g, cx, cy, s, C, seed, clipY);
  const d = a < LO ? LO - a : b > HI ? Math.max(HI - b, LO - a) : 0; for (const [x, y, c] of L) P.px(x + d, y, c);
}
function leafColours(g, C) {
  const h = g.leafHue, s = 0.42;
  return { ...C, leaf: hsl(h, s, 0.36), leafLight: hsl(h + 6, s + 0.06, 0.47), leafDark: hsl(h - 4, s + 0.04, 0.26), leafDeep: hsl(h - 8, s + 0.1, 0.17), stem: hsl(h - 18, 0.36, 0.3) };
}
// Where the seed landed: four arrangements of the three dots, so a row of beds does not repeat.
const SEED_DOTS = [[[10, 16], [13, 15], [12, 17]], [[8, 11], [11, 12], [9, 14]], [[13, 9], [15, 11], [14, 13]], [[11, 8], [9, 10], [12, 11]]];
export function drawCrop(P0, g, stage, v = 0, bare = false, span = 1, few = 0) {
  const F = span === 2 ? FRAME2 : FRAME, G = F - 5, mirror = v & 1, lo = OFF - SPILL, hi = F - OFF + SPILL - 1;
  const P = { px: (x, y, c) => { x |= 0; y |= 0; if (x < lo || x > hi || y < 0 || y > G) return; P0.px(mirror ? F - 1 - x : x, y, c); } };   // nothing past the spill, nothing under the ground line
  P.rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.px(x + i, y + j, c); };
  P.line = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) P.px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); };
  P.disc = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.5) P.px(cx + x, cy + y, c); };
  const dead = stage === 'dead', C = dead ? { ...DEAD, leafDeep: PAL.witheredDark } : leafColours(g, colours(g)), rng = () => makeRng(hashString(canonical(g)) + (v >> 1) * 7919); let r = rng();
  if (stage === 0) { const o = span === 2 ? 8 : 0, [a, b, c] = SEED_DOTS[v % 4]; P.px(a[0] + o, a[1] + o, PAL.soilDark); P.px(b[0] + o, b[1] + o, PAL.soilDark); P.px(c[0] + o, c[1] + o, '#5e4a2a'); return; }
  if (span === 2) { bigTree(P, g, stage, C, r, bare, dead, few); return; }
  if (dead) { r = foliageIn(P, g, 0.7, C, rng, 2)[1]; for (let i = 0; i < 4; i++) P0.px(r.int(6, 17), r.int(6, 18), 'transparent'); return; }
  const scale = stage === 1 ? 0.45 : stage === 2 && !bare ? 0.75 : 1;
  const [anchors, r2] = foliageIn(P, g, scale, C, rng, stage); r = r2;
  if (stage === 3) drawProduceSet(P, g, C, r, anchors);
}

// Build 567: a tree on its 2×2, in the 40 px frame: a seedling at stage 1, a young tree at 2, the grown tree with its fruit
// hung round a crown of masses, lit top-left. The trunk is three wide with a root flare, the crown up to 20 px across.
const X2 = 20, G2 = 35;
const treeFruits = g => Math.min(12, Math.max(3, Math.round(g.count * 1.5)));
function bigTree(P, g, stage, C, r, bare, dead, few = 0) {
  const dens = g.leafDensity;
  if (stage === 1) { const top = G2 - 5; P.line(X2, G2, X2, top, C.stem); leaf(P, g, X2, top + 2, X2 - 4, top - 1, C, false); leaf(P, g, X2, top + 1, X2 + 4, top - 2, C, false); P.px(X2, top - 1, C.leafLight); return; }
  const scale = dead ? 0.7 : stage === 2 && !bare ? 0.75 : 1, big = scale === 1;
  const h = Math.round((12 + g.height * 14) * scale);                                   // 9..26 px tall
  const rad = Math.min(9, Math.max(4, Math.round(3 + h * 0.24))), trunk = Math.round(5 + h * 0.3), cy = Math.max(rad + 1, G2 - trunk - rad + 2);   // a trunk you can see under the crown
  const tw = Math.max(3, Math.round(rad * 0.5)), tl = X2 - (tw >> 1), deep = '#3e2512';   // the trunk widens with the crown: three pixels on a young tree, five on a grown one
  P.rect(tl, cy, tw, G2 - cy + 1, PAL.wood); P.rect(tl, cy, 1, G2 - cy + 1, PAL.woodDark); P.rect(tl + tw - 1, cy, 1, G2 - cy + 1, deep); if (tw >= 5) P.rect(tl + tw - 2, cy, 1, G2 - cy + 1, PAL.woodDark);   // a lit face, the shade to the right
  for (let y = cy + 3; y < G2 - 2; y += 4) P.px(tl + 1 + ((y >> 2) % Math.max(1, tw - 2)), y, PAL.woodDark);   // bark
  P.px(tl - 1, G2 - 1, PAL.wood); P.px(tl - 1, G2, PAL.woodDark); P.px(tl - 2, G2, PAL.woodDark); P.rect(tl + tw, G2 - 1, 1, 2, deep); P.px(tl + tw + 1, G2, deep);   // the flare at the foot
  if (big) { P.line(tl, cy + 3, X2 - 6, cy - 1, PAL.woodDark); P.line(tl + tw - 1, cy + 2, X2 + 6, cy - 2, PAL.woodDark); P.line(X2, cy + 1, X2 - 2, cy - 4, PAL.woodDark); P.line(X2 + 1, cy + 1, X2 + 3, cy - 4, PAL.woodDark); }
  mass(P, X2, cy, rad, C, r, dens, 0.5);
  P.disc(X2 + 1, cy - rad + 1, Math.max(2, rad - 3), C.leaf); P.disc(X2 - Math.round(rad * 0.4), cy - Math.round(rad * 0.55), Math.max(2, rad - 4), C.leafLight); P.disc(X2 + Math.round(rad * 0.55), cy + Math.round(rad * 0.35), Math.max(2, rad - 5), C.leafDark);   // a top lobe, the lit lobe, a shaded lobe low on the right
  for (let i = 0; i < 6; i++) { const a = r() * Math.PI * 2, d = rad * (0.3 + 0.6 * r()); P.px(X2 + Math.cos(a) * d * 1.3, cy + Math.sin(a) * d, r() < 0.5 ? C.leafLight : C.leafDark); }
  if (stage !== 3 || dead) { if (dead) for (let i = 0; i < 8; i++) P.px(r.int(X2 - rad, X2 + rad), r.int(cy - rad, cy + rad), 'transparent'); return; }
  const n = few || treeFruits(g), spots = [[-0.6, 0.1], [0.5, 0.35], [-0.1, 0.7], [0.3, -0.45], [-0.75, 0.55], [0.85, -0.05], [0.55, -0.6], [-0.45, -0.6], [0.05, 0.25], [-0.9, -0.1], [0.9, 0.5], [0.1, -0.9]];
  for (let i = 0; i < n; i++) { const [dx, dy] = spots[i], fx = Math.round(X2 + dx * rad * 1.25) - 1, fy = Math.round(cy + dy * rad) - 1; P.rect(fx, fy, 3, 3, C.main); P.px(fx, fy, C.light); P.px(fx + 1, fy, C.light); P.px(fx + 2, fy + 2, C.dark); P.px(fx + 2, fy + 1, C.dark); P.px(fx + 1, fy + 3, C.outline); P.px(fx + 2, fy + 3, C.outline); }
  if (g.traits.glowing) for (let i = 0; i < 10; i++) P.px(r.int(6, 33), r.int(4, 30), C.glow);
  if (g.traits.frostHardy) for (let i = 0; i < 6; i++) P.px(r.int(6, 33), r.int(5, 30), C.frost);
}
// one leaf of the genome's shape, from (x0,y0) to its tip (x1,y1); `big` at full growth
function leaf(P, g, x0, y0, x1, y1, C, big = true) {
  const mx = Math.round((x0 + x1) / 2), my = Math.round((y0 + y1) / 2), tx = Math.round(x1), ty = Math.round(y1), left = x1 < x0;
  switch (g.leafShape) {
    case 'round':   // a stem, a round blade with a lit top-left and a deep underside
      P.line(x0, y0, mx, my, C.stem); if (big) { P.disc(tx, ty, 2, C.leaf); P.px(tx - 1, ty - 1, C.leafLight); P.px(tx - 2, ty, C.leafLight); P.px(tx + 1, ty + 1, C.leafDark); P.px(tx, ty + 2, C.leafDeep); P.px(tx + 2, ty, C.leafDark); P.px(tx - 1, ty + 2, C.leafDeep); }
      else { P.disc(tx, ty, 1, C.leaf); P.px(tx - 1, ty - 1, C.leafLight); P.px(tx + 1, ty + 1, C.leafDeep); } break;
    case 'pointed': { // a two-wide blade tapering to its tip, the lower edge deep
      P.line(x0, y0, x1, y1, C.leaf); P.line(x0, y0 + 1, mx, my + 1, C.leafDark); if (big) { P.line(x0 + (left ? -1 : 1), y0, mx, my - 1, C.leafLight); P.px(mx + (left ? -1 : 1), my + 1, C.leafDeep); } P.px(tx, ty, C.leafLight); break; }
    case 'frond': { // a midrib with leaflet pairs, the lower pair deeper
      P.line(x0, y0, x1, y1, C.leafDark); const n = big ? 3 : 2;
      for (let i = 1; i <= n; i++) { const t = i / (n + 0.5), px = Math.round(x0 + (x1 - x0) * t), py = Math.round(y0 + (y1 - y0) * t); P.px(px - 1, py - 1, C.leaf); P.px(px + 1, py - 1, C.leafLight); P.px(px - 1, py + 1, C.leafDeep); P.px(px + 1, py + 1, C.leafDark); if (big) { P.px(px - 2, py - 1, C.leafDark); P.px(px + 2, py - 2, C.leaf); } }
      P.px(tx, ty - 1, C.leafLight); break; }
    case 'blade': { // a long grass blade, two wide at the base, bending to a light tip
      P.line(x0, y0, x1, y1 - 2, C.leaf); P.line(x0 + (left ? -1 : 1), y0, x1, y1 - 1, C.leafDark); if (big) P.line(x0, y0 + 1, mx, my + 1, C.leafDeep); P.px(tx, ty - 3, C.leafLight); P.px(tx + (left ? -1 : 1), ty - 2, C.leafLight); break; }
  }
}
// a mass of leaves: overlapping discs, lit top-left, a deep underside, speckled
function mass(P, cx, cy, rad, C, r, dens, side = 0.55) {
  P.disc(cx, cy, rad, C.leaf); P.disc(cx - Math.round(rad * side), cy + 1, Math.max(1, rad - 1), C.leaf); P.disc(cx + Math.round(rad * side), cy + 1, Math.max(1, rad - 1), C.leaf);
  const R = rad + Math.round(rad * side);
  for (let a = 0; a < Math.PI * 2; a += 0.25) { const x = Math.round(cx + Math.cos(a) * R * 0.98), y = Math.round(cy + 1 + Math.sin(a) * (rad - 0.5)); if (Math.sin(a) > 0.25) { P.px(x, y, C.leafDeep); P.px(x, y - 1, C.leafDark); } else if (Math.sin(a) > -0.4) P.px(x, y, C.leafDark); }
  for (let i = 0; i < R * rad * (0.5 + dens); i++) { const a = r() * Math.PI * 2, d = r() * (rad - 0.5); const x = cx + Math.cos(a) * d * 1.4, y = cy + Math.sin(a) * d; const lit = (Math.cos(a) < 0 && Math.sin(a) < 0); P.px(x, y, lit ? (r() < 0.6 ? C.leafLight : C.leaf) : (r() < 0.5 ? C.leafDark : C.leaf)); }
  P.px(cx - Math.round(rad * 0.5), cy - rad + 1, C.leafLight); P.px(cx - Math.round(rad * 0.5) - 1, cy - rad + 2, C.leafLight);
}

// Foliage per family. Returns anchor points for the produce when the layout decides them (grain, flower, tree), else null.
function foliage(P, g, scale, C, r, stage) {
  const dens = g.leafDensity, big = scale === 1;
  const h = Math.max(3, Math.round((5 + g.height * 11) * scale));   // 5..16 px tall
  const spread = (5 + dens * 2) * scale;                               // half-width of the leaf spread, 5..7 px
  if (stage === 1) {   // the seedling: a short stem and two true leaves of the genome's shape
    const top = GROUND - 3; P.line(X, GROUND, X, top, C.stem); leaf(P, g, X, top + 1, X - 3, top - 1, C, false); leaf(P, g, X, top, X + 3, top - 2, C, false); return null;
  }
  switch (g.family) {
    case 'root': {   // a rosette: leaves out from the crown, the outer ones behind and darker
      const n = 4 + Math.round(dens * 4), base = GROUND - 1, order = [];
      for (let i = 0; i < n; i++) order.push(i); order.sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
      for (const i of order) { const a = Math.PI / 2 + (i - (n - 1) / 2) * (Math.PI * 0.82 / Math.max(1, n - 1)), len = h * (0.8 + 0.35 * r()); /* the fan rises from the crown */ const tx = X + Math.cos(a) * Math.min(spread, len), ty = base - Math.sin(a) * len; leaf(P, g, X, base, tx, ty, C, big); }
      return null;
    }
    case 'bush': {
      if (g.leafShape === 'blade') {   // the rosette of blades, the fruit sat up in it (a pineapple)
        const n = 6 + Math.round(dens * 4);
        for (let i = 0; i < n; i++) { const a = Math.PI * (0.12 + 0.76 * i / (n - 1)), len = (4 + h * 0.7) * (0.85 + 0.3 * r()); leaf(P, g, X, GROUND - 1, X + Math.cos(a) * Math.min(spread + 1, len), GROUND - 1 - Math.sin(a) * len, C, big); }
        return [[X, Math.round(GROUND - 1 - h * 0.5)]];
      }
      const rad = Math.max(2, Math.round(h * 0.42)), cy = GROUND - 2 - rad;   // a mass on two stems
      P.rect(X - 1, cy, 1, GROUND - cy, C.stem); P.rect(X + 1, cy + 1, 1, GROUND - cy - 1, C.stem);
      mass(P, X, cy, rad, C, r, dens);
      return null;
    }
    case 'vine': {   // Build 629: a stake, the vine winding up it, a leaf out at every node, the pods hung on the stem (anchors). The old one read as a fence of stakes with the pods loose in the tile (Cillian)
      const top = GROUND - h - 1, L = Math.min(spread, 3 + h * 0.3), anchors = [], sideOf = k => k % 2 ? -1 : 1;
      P.rect(X, top, 1, GROUND - top, PAL.woodDark); P.px(X, top, PAL.wood);
      for (let y = GROUND, k = 0; y > top + 1; y -= 3, k++) P.line(X - sideOf(k), y, X - sideOf(k + 1), Math.max(top + 1, y - 3), C.stem);   // the stem crosses the stake every three rows
      for (let y = GROUND - 2, k = 0; y > top + 1; y -= 3, k++) { const side = sideOf(k); if (r() < 0.7 + dens * 0.3) leaf(P, g, X + side, y, X + side * L, y - 2, C, big); if (big && r() < 0.35) P.px(X - side * 2, y - 2, C.leafLight); anchors.push([X - side * 2, y + 1]); }   // a leaf out one side, a tendril, the pod's place on the other
      return anchors.reverse();   // the top nodes first, so the pods hang high on the vine
    }
    case 'grain': {   // a stand of stalks, a blade off each, the heads above (anchors)
      const hh = g.archetype === 'head' && habitHead(g), n = hh ? 3 : 4 + Math.round(dens * 3), anchors = [], step = hh ? 5 : Math.min(3, (spread * 2) / (n - 1));   // a drawn head is wider: three stalks, room for it above
      for (let i = 0; i < n; i++) { const x = Math.round(X + (i - (n - 1) / 2) * step), top = Math.max(hh ? hh[0].length - 1 - (i % 2) : 0, GROUND - Math.round(h * (0.8 + r() * 0.3))); P.rect(x, top, 1, GROUND - top + 1, i % 2 ? C.stem : C.leafDark); leaf(P, g, x, GROUND - 2, x + (i % 2 ? 3 : -3), GROUND - 2 - Math.round(h * 0.45), C, big); anchors.push([x, top]); }
      return anchors;
    }
    case 'flower': {   // stems with leaf pairs, a head on each
      const n = g.archetype === 'cluster' ? Math.min(3, Math.max(1, Math.round(g.count / 2))) : 1, anchors = [];
      for (let i = 0; i < n; i++) { const x = X + Math.round((i - (n - 1) / 2) * 5), top = GROUND - Math.round(h * (0.9 + (i % 2) * 0.2)); P.rect(x, top, 1, GROUND - top + 1, C.stem); leaf(P, g, x, GROUND - 3, x - 4, GROUND - 5, C, big); leaf(P, g, x, Math.round((GROUND + top) / 2), x + 4, Math.round((GROUND + top) / 2) - 3, C, big); if (!big) P.disc(x, top, 1, C.leafLight); anchors.push([x, top]); }
      return anchors;
    }
    case 'tree': {   // a trunk with a branch each side, a crown of three masses, lit top-left
      const rad = Math.min(5, Math.max(3, Math.round(3 + h * 0.15))), cy = Math.max(rad + 1, GROUND - Math.round(h * 0.7) - rad + 1);
      P.rect(X - 1, cy, 2, GROUND - cy + 1, PAL.woodDark); P.px(X, cy + 2, PAL.wood); P.px(X - 1, GROUND, PAL.wood); P.px(X + 1, GROUND, PAL.woodDark);
      if (big) { P.line(X, cy + 2, X - 3, cy, PAL.woodDark); P.line(X, cy + 1, X + 3, cy - 1, PAL.woodDark); }
      mass(P, X, cy, rad, C, r, dens, 0.3); P.disc(X - Math.round(rad * 0.4), cy - Math.round(rad * 0.45), Math.max(1, rad - 2), C.leafLight);
      return [[X, cy], rad];
    }
    case 'gourd': {   // a sprawl: runners across the ground, big round leaves on them, the fruit on the ground
      const n = 3 + Math.round(dens * 3), lr = Math.max(1, Math.round(1 + h * 0.14)), w = Math.round(spread + 1);
      P.line(X - w, GROUND - 1, X + w, GROUND - 2, C.stem); P.line(X - Math.round(w * 0.5), GROUND - 1, X + 1, GROUND - 4 - Math.round(h * 0.2), C.stem);
      const spots = [[X - w + 2, GROUND - 4], [X + w - 2, GROUND - 5], [X - 2, GROUND - 7 - Math.round(h * 0.2)], [X + 4, GROUND - 3], [X - w + 5, GROUND - 2], [X + w - 6, GROUND - 8]];
      for (let i = 0; i < n; i++) { const [x, y] = spots[i]; P.disc(x, y, lr, C.leaf); P.px(x - 1, y - lr, C.leafLight); P.px(x - lr, y - 1, C.leafLight); P.px(x + 1, y + lr, C.leafDeep); P.px(x + lr, y + 1, C.leafDark); P.px(x, y + lr + 1, C.leafDeep); P.px(x, y, C.leafDark); }
      return null;
    }
  }
  return null;
}

// where produce sits for each family (in the 16 px tile; moved into the frame by OFF), for up to 8 items
export const PLACES = {
  root:   [[8, 12], [4, 12], [12, 12], [2, 13], [14, 13], [6, 13], [10, 13], [8, 14]],
  bush:   [[8, 9], [5, 10], [11, 10], [7, 12], [10, 12], [4, 12], [12, 12], [8, 7]],
  vine:   [[6, 6], [10, 9], [6, 11], [10, 4], [11, 12], [5, 8], [10, 7], [6, 4]],
  gourd:  [[9, 11], [4, 12], [13, 12], [7, 13], [11, 13], [2, 13], [14, 13], [8, 9]],
};
// Build 440: heads drawn by hand, in the crop's own colours (l light, m main, d dark, s shade, g stalk), for the grains
// that grow differently (their habit): [art, the stalk's column]; and spinach's loose bunch of leaves
const HEADS = {
  barley: [['m.m.m', 'm.m.m', 'm.l.m', '.lmd.', '.lmd.', '.lmd.', '..d..', '..g..'], 2],
  oats: [['..d..', '.d.d.', 'l.d.l', 'm.d.m', '.dd..', 'l.dd.', 'm.d.l', '..g.m'], 2],
  rice: [['..gg...', '.g..gd.', '.g..dsd', '.g.dsmd', '.g.sdsd', '.g.dsd.', '.g..dd.', '.g.....'], 1],   // Build 750: the stalk arching over and a full golden head hanging off it, in the deeper tones (Cillian: the thin pale streak read as '!')
};
const LEAFY = ['.....dd.....', '....dlld....', '.dd.dlmd.dd.', 'dlld.dmd.dld', 'dlmmd.d.dlmd', '.dmmdg.gdmd.', '..ddmdgdmd..', '....ddgdd...', '.....ggg....', '......g.....'];
const habitHead = g => g.family !== 'grain' ? null : (g.habit || 0) >= 0.8 ? HEADS.rice : (g.habit || 0) >= 0.5 ? HEADS.oats : (g.habit || 0) >= 0.2 ? HEADS.barley : null;
const stamp = (P, art, ox, oy, C) => { const pal = { l: C.light, m: C.main, d: C.dark, s: C.shade, g: C.stem }; art.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) P.px(ox + x, oy + y, pal[ch]); })); };
const CLIP = GROUND + 1;   // produce stops at the ground line
function drawProduceSet(P, g, C, r, anchors) {
  const fam = g.family, count = fam === 'flower' ? 1 : g.count, base = 2.5 + g.size * 4.5;
  const size = Math.max(2, Math.round(base * (count >= 6 ? 0.55 : count >= 4 ? 0.7 : count >= 2 ? 0.85 : 1.05) * (fam === 'bush' ? 0.9 : 1)));
  if (fam === 'grain' && anchors) {
    // one head per stalk (up to count), on top of the stalk; ears hang on the stalk instead
    const n = Math.min(anchors.length, Math.max(1, count)), order = anchors.map((a, i) => i).sort((a, b) => Math.abs(a - (anchors.length - 1) / 2) - Math.abs(b - (anchors.length - 1) / 2));
    const hh = g.archetype === 'head' && habitHead(g); if (hh) { for (let k = 0; k < n; k++) { const [x, top] = anchors[order[k]], [art, col] = hh; stamp(P, art, x - col, Math.max(0, top - art.length + 2), C); } return; }   // Build 440
    for (let k = 0; k < n; k++) { const [x, top] = anchors[order[k]]; if (g.archetype === 'ear') produceIn(P, g, x + (k % 2 ? 1 : -1), top + 4, Math.max(2, size - 1), C, r(), CLIP); else produceIn(P, g, x, Math.max(2, top - 1), Math.max(2, size - 1), C, r(), CLIP); }
  } else if (fam === 'tree' && anchors) {   // fruit hung round the crown, two by two, lit from the top left
    const [[x0, cy], rad] = anchors, spots = [[-0.6, 0.05], [0.45, 0.4], [-0.1, 0.65], [0.25, -0.5], [-0.75, 0.6], [0.8, -0.05], [0.55, -0.6], [-0.45, -0.55]];
    for (let i = 0; i < Math.min(count, 8); i++) { const [dx, dy] = spots[i], fx = Math.round(x0 + dx * rad * 1.3) - 1, fy = Math.round(cy + dy * rad); P.rect(fx, fy, 2, 2, C.main); P.px(fx, fy, C.light); P.px(fx + 1, fy + 1, C.dark); P.px(fx + 1, fy + 2, C.outline); }
  } else if (fam === 'bush' && g.leafShape === 'blade' && anchors) {   // the rosette's fruit, sat up in the middle
    const [x, y] = anchors[0]; produceIn(P, g, x, y - 3, 3.5, C, r(), CLIP);
    for (let i = 1; i < Math.min(count, 4); i++) produceIn(P, g, x + (i % 2 ? -5 : 5), y + 2, Math.max(2, size - 2), C, r(), CLIP);
  } else if (fam === 'flower' && anchors) {
    for (const [x, top] of anchors) produceIn(P, g, x, Math.max(size / 2 | 0, top - 1), size + 1 + Math.round(g.count / 3), C, r(), CLIP);
  } else if (fam === 'vine' && anchors?.length) {   // Build 629: the pods hung on the stem at its nodes, from the top down
    const n = Math.min(count, anchors.length); for (let i = 0; i < n; i++) { const [x, y] = anchors[i]; produceIn(P, g, x, y + (g.archetype === 'ear' ? 2 : 1), size, C, r(), CLIP); }
  } else {
    const places = (PLACES[fam] || PLACES.bush).map(([x, y]) => [x + OFF + (fam === 'gourd' || fam === 'root' ? Math.round((x - 8) * 0.4) : 0), y + OFF + (fam === 'bush' ? -1 : 0)]);   // roots and gourds spread a little wider
    // Build 765 (Cillian: potatoes leaked out of their bed): a root's shoulders stay inside the bed: smaller the more there are, side by side
    // from edge to edge, every other one a pixel further back
    if (fam === 'root') {
      const n = Math.min(count, ['lumpy', 'ear'].includes(g.archetype) ? 3 : 5), sz = Math.min(size + 1, [5, 5, 3.6, 2.6, 2.2, 1.9][n]), half = Math.min(4, Math.max(1, Math.round(sz * (0.6 + (g.width + Math.max(0, g.width - 0.8) * 1.5) * 0.6)))) + 1, lo = OFF + half, hi = OFF + 15 - half;
      const at = [...Array(n).keys()].map(i => n === 1 ? X : Math.round(lo + (hi - lo) * i / (n - 1))), order = [...at.keys()].sort((p, q) => q % 2 - p % 2);
      for (const i of order) { produceIn(P, g, at[i], GROUND - 3 - i % 2 + Math.round(sz * 0.4), sz, C, r(), GROUND); }
      if (n < 4) for (const i of order) for (const d of [-1, 1]) { const x = at[i] + d * (half + 1); if (x >= OFF && x <= OFF + 15) P.px(x, GROUND - 1, PAL.soilDark); }   // the little mound
    } else for (let i = 0; i < Math.min(count, 8); i++) {
      let [x, y] = places[i]; if (fam === 'gourd' && count > 1) { const w = Math.min(4, Math.max(1, Math.round(size * (0.6 + g.width * 0.6)))) + 1; x = Math.max(OFF + w, Math.min(OFF + 15 - w, x)); }   // and so do cabbages and melons, two or more
      produceIn(P, g, x, y, size, C, r(), CLIP);
    }
  }
  if (fam === 'bush' && g.leafShape !== 'blade') { const rad = Math.max(2, Math.round((5 + g.height * 11) * 0.42)), cy = GROUND - 2 - rad; for (let i = 0; i < 3; i++) { const x = X + [-rad, 1, rad - 1][i], y = cy + [1, rad - 1, 0][i]; P.disc(x, y, 1, C.leaf); P.px(x - 1, y - 1, C.leafLight); P.px(x + 1, y + 1, C.leafDeep); } }   // a few leaves over the fruit
  if (fam === 'gourd') { const n = 2 + Math.round(g.leafDensity * 2); for (let i = 0; i < n; i++) { const x = X + [-6, 5, -1, 8][i], y = GROUND - [3, 2, 6, 5][i]; P.disc(x, y, 1, C.leaf); P.px(x - 1, y - 1, C.leafLight); P.px(x, y + 2, C.leafDeep); P.px(x + 1, y + 1, C.leafDark); } }
  if (g.traits.glowing) for (let i = 0; i < 6; i++) P.px(r.int(5, 18), r.int(4, 16), C.glow);
  if (g.traits.frostHardy) for (let i = 0; i < 4; i++) P.px(r.int(5, 18), r.int(5, 16), C.frost);
}

// Draw one produce item of pixel size `s` centred at (cx,cy). clipY: nothing below this row (roots). icon: drawn alone
// in the inventory, so allow a bigger shape and add the decoration that makes it readable on its own.
// Drawn into a buffer first (Build 101), then the skin goes on, then one closed outline round the whole silhouette, crown
// and stem included, so nothing bleeds into the leaves or the ground behind it.
export function drawProduce(P, g, cx, cy, s, C, seed = 0, clipY = 16, icon = false) {
  const cap = icon === true ? 6 : icon || 0;
  const ext = v => v + Math.max(0, v - 0.8) * 1.5;           // past 0.8 a gene shows more, so a bred extreme looks it
  const maxW = icon ? cap : 4 + (g.width > 0.85 ? 1 : 0), maxH = icon ? cap : 5 + (g.elongation > 0.85 ? 1 : 0);
  const w = Math.min(maxW, Math.max(1, Math.round(s * (0.6 + ext(g.width) * 0.6))));
  const h = Math.min(maxH, Math.max(1, Math.round(s * (0.6 + ext(g.elongation) * 0.8))));
  const r = makeRng(hashString(canonical(g)) + Math.floor(seed * 1000));
  const buf = new Map(), K = (x, y) => (y + 64) * 256 + (x + 64);
  const put = (x, y, c) => { buf.set(K(Math.floor(x), Math.floor(y)), c); };
  const disc = (x0, y0, rad, c) => { for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) if (x * x + y * y <= rad * rad + rad * 0.5) put(x0 + x, y0 + y, c); };
  const pattern = (x, y, base) => {
    if (g.traits.golden && ((x + y) % 5 === 0)) return C.light;
    if (g.pattern === 'stripes' && y % 2 === 0) return C.second;
    if (g.pattern === 'spots' && ((((x * 73856093) ^ (y * 19349663) ^ ((seed * 10 | 0) * 83492791)) >>> 0) % 4 === 0)) return C.second;
    if (g.pattern === 'gradient' && y < cy - h / 2 + h * 0.35) return C.second;
    return base;
  };
  // Generic shaded blob: outline on the bottom/right edge, highlight top-left, a shade band bottom-right.
  const fillShape = (test, opts = {}) => {
    const B = Math.max(w, h) + 4;   // wide enough for a bulged or blended outline, so no side is cut flat
    for (let y = -B; y <= B; y++) for (let x = -B; x <= B; x++) {
      if (!test(x, y)) continue;
      const edge = !test(x + 1, y) || !test(x, y + 1) || !test(x - 1, y) || !test(x, y - 1);
      let c;
      if (edge) c = (x > 0 || y > 0) ? C.dark : pattern(cx + x, cy + y, C.main);
      else if (x < 0 && y < 0 && (x + 1) * (x + 1) + (y + 1) * (y + 1) <= Math.max(1, (w + h) / 4)) c = C.light;
      else if (!opts.flat && (x > w * 0.45 || y > h * 0.45)) c = pattern(cx + x, cy + y, C.shade);
      else c = pattern(cx + x, cy + y, C.main);
      put(cx + x, cy + y, c);
    }
  };
  const ell = (x, y, rw, rh) => (x * x) / (rw * rw + 0.01) + (y * y) / (rh * rh + 0.01) <= 1.05;
  const curve = (y) => Math.round(g.curve * (y / Math.max(1, h)) * (y / Math.max(1, h)) * w * 0.8);
  const fam = g.family;
  // Build 340: citrus: an oval lying on a slant, a nub at the flower end (a lemon has one at both), a pitted peel, a leaf at the stalk
  const citrus = lemon => {
    const a = lemon ? Math.max(2.4, w + 0.9) : Math.max(1.5, (w + h) / 2.1), b = lemon ? Math.max(1.8, a * 0.74) : a * 0.9, co = Math.cos(-0.4), si = Math.sin(-0.4);
    const U = (x, y) => x * co + y * si, V = (x, y) => y * co - x * si, nub = a >= 2.5 ? 1.3 : 0.8;
    const inC = (x, y) => { const u = U(x, y), v = V(x, y); return ell(u, v, a, b) || (Math.abs(v) <= 0.6 && (u >= 0 ? u <= a + nub : lemon && u >= -a - nub)); };
    fillShape(inC);
    if (lemon && a >= 3.5) for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if ((x * 2 + y * 3 + 40) % 7 === 0 && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => inC(x + dx, y + dy)) && buf.get(K(cx + x, cy + y)) === C.main) put(cx + x, cy + y, C.shade);   // the pitted peel
    const ex = Math.round(-(a + 0.2) * co), ey = Math.round(-(a + 0.2) * si);   // the stalk end, low on the left, and a leaf on it
    put(cx + ex, cy + ey - 1, C.stem); put(cx + ex - 1, cy + ey - 2, C.leaf); put(cx + ex, cy + ey - 2, C.leafLight); if (a >= 3) put(cx + ex - 1, cy + ey - 3, C.leafLight);
  };
  if (PROFILE[g.archetype] && PROFILE[g.shape2] && (g.shapeMix > 0 || warped(g) || !DRAWN.has(g.archetype))) {
    // a body drawn from its outline: two shapes mixed (a blend), bent by bulge and pinch, roughened by bumpiness; the
    // lead shape's crown or stem on top. Pure textbook shapes keep their own drawings below.
    const nut = fam === 'root' && g.archetype === 'waisted' && g.shapeMix < 0.5;   // Build 338: a peanut: two even lobes, a pale shell pitted all over, no green on it
    const pa = nut ? PEANUT : PROFILE[g.archetype], pb = PROFILE[g.shape2], m = g.shapeMix;
    const asp = pa.asp * (1 - m) + pb.asp * m, R = (w + h) / 2;
    const hw = Math.max(1.5, Math.min(icon ? cap : maxW + 1, R / Math.sqrt(asp) * (0.8 + g.width * 0.4)));
    const hh = Math.max(2, Math.min(icon ? cap : maxH + 1, Math.round(R * Math.sqrt(asp) * (0.8 + g.elongation * 0.4))));
    const k = 2 ** ((0.5 - g.bulge) * 2.2), rough = Array.from({ length: 6 }, () => r.range(-1, 1));
    const prof = t0 => {
      const t = t0 ** k;                                                                      // bulge: the widest point moves up or down
      let v = pa.f(t) * (1 - m) + pb.f(t) * m;
      v *= 1 - g.pinch * 0.55 * Math.exp(-(((t0 - 0.5) / 0.16) ** 2));                        // pinch: a waist
      v *= 1 + g.bumpiness * 0.22 * rough[Math.min(5, Math.floor(t0 * 6))];                   // an uneven edge
      return Math.max(0, v);
    };
    const inside = (x, y) => { const t = (y + hh) / (2 * hh); return t >= 0 && t <= 1 && Math.abs(x - curve(y)) <= hw * prof(t) + 0.35; };
    fillShape(inside);
    if ((g.archetype === 'bulb' || g.shape2 === 'bulb') && hw >= 2) for (let y = -hh + 2; y < hh - 1; y += 2) if (inside(Math.round(hw / 2), y) && inside(Math.round(hw / 2) + 1, y)) put(cx + curve(y) + Math.round(hw / 2), cy + y, C.shade);   // a bulb's papery lines
    if (g.archetype === 'berry' || g.shape2 === 'berry') for (let y = -hh + 1; y < hh; y++) for (let x = -Math.ceil(hw); x <= hw; x++) {   // a strawberry in it keeps its seeds
      if ((y & 1) || ((x + (y >> 1)) & 1)) continue;
      if (N4.every(([dx, dy]) => inside(x + dx, y + dy)) && inside(x, y)) put(cx + x, cy + y, C.second);
    }
    if (fam === 'root' && (g.archetype === 'taper' || g.shape2 === 'taper')) for (let y = -hh + 2; y < hh; y += 2) { const rw = hw * prof((y + hh) / (2 * hh)); if (rw > 1.5) put(cx + curve(y) - Math.round(rw) + 1, cy + y, C.dark); }   // a carrot in it keeps its rings
    let top = -hh; while (top < hh && !buf.has(K(cx + curve(top), cy + top))) top++;
    if (nut) { for (let y = -hh + 1; y < hh; y++) for (let x = -Math.ceil(hw); x <= hw; x++) if ((x * 2 + y * 3 + 64) % 5 === 0 && N4.every(([dx, dy]) => inside(x + dx, y + dy))) put(cx + curve(y) + x, cy + y, C.shade); put(cx + curve(top), cy + top - 1, C.dark); }
    else if (g.archetype === 'pod') { put(cx + curve(top), cy + top - 1, C.stem); put(cx + curve(top) + 1, cy + top - 2, C.leafLight); }
    else topCrown(put, cx + curve(top), cy + top - 1, C, g, fam !== 'root');
  } else switch (g.archetype) {
    case 'taper': {            // carrot / chilli / strawberry: shoulders at the top, point below
      const hh = Math.max(2, h), round = fam !== 'root';
      const rwAt = y => { const t = (y + hh) / (2 * hh); const shoulder = round && t < 0.2 ? 0.75 + t * 1.25 : 1; return Math.max(0.5, w * shoulder * (1 - Math.pow(t, 1.6) * (0.5 + g.tip * 0.4))); };   // the width eases off, so the point is short rather than a long spike
      fillShape((x, y) => y >= -hh && y <= hh && Math.abs(x - curve(y)) <= rwAt(y));
      if (fam === 'root') for (let y = -hh + 2; y < hh; y += 2) { const rw = rwAt(y); put(cx + curve(y) - Math.round(rw) + 1, cy + y, C.dark); if (rw > 2) put(cx + curve(y) + 1, cy + y, C.shade); }   // carrot rings
      topCrown(put, cx, cy - hh - 1, C, g, fam !== 'root');
      break;
    }
    case 'berry': {            // strawberry: round shoulders, a blunt point below, seeds in a loose grid, a leafy calyx
      const hh = Math.max(2, h), ww = Math.max(2, w);
      const rwAt = y => { const t = (y + hh) / (2 * hh); return t < 0.3 ? ww * (0.7 + t) : ww * (1 - (t - 0.3) / 0.7 * (0.6 + g.tip * 0.3)); };   // widest just under the shoulders
      const inside = (x, y) => y >= -hh && y <= hh && Math.abs(x - curve(y) * 0.5) <= rwAt(y) + 0.2;
      fillShape(inside);
      for (let y = -hh + 1; y < hh; y++) for (let x = -ww; x <= ww; x++) {   // seeds: every other pixel on every other row, never on the edge
        if ((y & 1) || ((x + (y >> 1)) & 1)) continue;
        if (inside(x, y) && inside(x + 1, y) && inside(x - 1, y) && inside(x, y + 1) && inside(x, y - 1)) put(cx + x, cy + y, C.second);
      }
      topCrown(put, cx, cy - hh - 1, C, g, true);
      break;
    }
    case 'lumpy': {            // potato: an oval with bumps and a few dark eyes
      if (fam === 'tree') { citrus(true); break; }   // Build 340: on a tree it is a lemon
      if (fam === 'root' && g.heat >= 0.1) {   // Build 794 (Cillian: ginger didn't look like ginger): warm in the mouth, so a rhizome: a fat knuckled body lying down, stubby fingers up and down off it, rings round each, one end snapped off pale
        const k = Math.max(2, (w + h) / 2) / 6, sg = [[-5.6, 2.4, 4.2, -0.2, 1.7], [-3.4, 1.6, -5, -3, 1.15], [0.4, 0.8, 1, -5.4, 1.3], [4.2, -0.2, 6.4, -4, 1.1], [-1, 1.8, -2.4, 5.8, 1.15], [3, 0.6, 5.6, 4, 1.15]].map(q => q.map(v => v * k));
        const near = (x, y, [ax, ay, bx, by, rr]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return [Math.hypot(x - ax - dx * t, y - ay - dy * t) - Math.max(0.5, rr), t]; }, inG = (x, y) => sg.some(q => near(x, y, q)[0] <= 0);
        const R2 = Math.ceil(9 * k); for (let y = -R2; y <= R2; y++) for (let x = -R2; x <= R2; x++) { if (!inG(x, y)) continue; const low = !inG(x, y + 1), right = !inG(x + 1, y), top1 = !inG(x, y - 1); let i = 0, best = 9; sg.forEach((q, j) => { const d = near(x, y, q)[0]; if (d < best) { best = d; i = j; } });
          const t = near(x, y, sg[i])[1], ring = k > 0.5 && (i ? Math.abs(t - 0.5) < 0.1 : Math.abs(t - 0.3) < 0.05 || Math.abs(t - 0.72) < 0.05); put(cx + x, cy + y, low || right ? C.dark : ring ? C.shade : top1 ? C.light : C.main); }
        if (k > 0.5) { const [ex, ey] = [Math.round(sg[3][2]), Math.round(sg[3][3])]; for (const [a, b] of [[0, 0], [0, -1], [-1, 0], [-1, -1]]) if (inG(ex + a, ey + b)) put(cx + ex + a, cy + ey + b, 'hsl(48,75%,78%)'); }
        break;
      }
      // Build 338: the bumps sit just inside the edge and stay small, so even a little potato in the hand reads round, not cut
      const rh = Math.max(1, h * 0.7), bumps = Array.from({ length: 4 }, () => { const a = r() * Math.PI * 2; return [Math.cos(a) * w * 0.7, Math.sin(a) * rh * 0.7, w < 4 ? 0 : 0.8 + r() * (0.4 + g.bumpiness)]; });
      fillShape((x, y) => ell(x, y, w + 0.3, rh * 1.15 + 0.3) || bumps.some(([bx, by, br]) => (x - bx) ** 2 + (y - by) ** 2 <= br * br));
      if (w >= 3) { put(cx - Math.round(w * 0.35), cy - 1, C.shade); put(cx + Math.round(w * 0.3), cy + Math.round(rh * 0.4), C.shade); if (w >= 4) put(cx + 1, cy - Math.round(rh * 0.5), C.shade); }   // a few eyes
      break;
    }
    case 'bulb': {             // turnip / onion: round bulb, papery lines, a root tail, stalks or leaves on top
      const rh = Math.max(1, Math.round(h * 0.9));
      fillShape((x, y) => ell(x, y, w, rh) || (Math.abs(x) <= 0 && y === rh + 1));
      put(cx, cy + rh + 1, C.light); put(cx + 1, cy + rh + 2, C.dark);          // root tail
      if (w >= 2) for (let y = -rh + 1; y <= rh - 1; y++) { if (ell(w >> 1, y, w, rh)) put(cx + (w >> 1), cy + y, C.shade); if (y % 2 && ell(-(w >> 1), y, w, rh)) put(cx - (w >> 1), cy + y, C.light); }   // papery lines
      if (g.top !== 'none') { topCrown(put, cx, cy - rh - 1, C, g); if (g.top === 'stem') { put(cx - 1, cy - rh - 2, C.leaf); put(cx + 1, cy - rh - 3, C.leaf); } }
      break;
    }
    case 'crown': {            // tomato / beetroot: a sphere with a leafy crown
      if (limeLike(g)) { citrus(false); break; }   // Build 340: a lime
      const rr = Math.max(1, Math.round((w + h) / 2.2));
      fillShape((x, y) => x * x + y * y <= rr * rr + rr * 0.5);
      if (fam === 'root') { put(cx, cy + rr + 1, C.dark); put(cx + 1, cy + rr + 2, C.outline); }
      topCrown(put, cx, cy - rr, C, g, true);
      break;
    }
    case 'cluster': {          // lavender spike (flower) or a bunch of berries (everything else)
      if (fam === 'flower') {
        const len = Math.max(3, h + 1);   // a dense two-wide spike, light at the tip, darker at the base
        for (let i = 0; i <= len * 2; i++) { const y = cy - len + i, t = i / (len * 2); const a = t < 0.3 ? C.light : t < 0.7 ? C.main : C.shade, b = t < 0.3 ? C.main : t < 0.7 ? C.shade : C.dark; put(cx, y, i % 2 ? a : b); put(cx + 1, y, i % 2 ? b : a); if (i % 3 === 1) put(cx - 1, y, C.main); if (i % 3 === 2) put(cx + 2, y, C.main); }
        put(cx, cy - len - 1, C.light); put(cx + 1, cy - len - 2, C.light); put(cx, cy + len + 1, C.stem); put(cx + 1, cy + len + 1, C.stem);
      } else if (Math.round(s / 4) <= 1) {   // Build 182: small berries (blueberry): a few round berries, each outlined, with its crown
        const B = [' lm ', 'lmmd', 'mcmd', ' dd '], n = Math.min(4, Math.max(3, g.count)), at = [[-4, -2], [1, -4], [-2, 2], [3, 1]].slice(0, n);   // apart, so each reads as its own berry
        const col = { l: C.light, m: C.main, d: C.dark, c: C.outline };
        for (const [ox, oy] of at) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const k = B[y][x]; if (k !== ' ') put(cx + ox + x - 1, cy + oy + y - 1, k === 'm' ? pattern(cx + ox + x, cy + oy + y, C.main) : col[k]); }
        put(cx - 1, cy - 5, C.stem); put(cx, cy - 6, C.stem); put(cx + 1, cy - 6, C.leafLight); put(cx - 2, cy - 4, C.stem);
      } else {
        const rr = Math.max(1, Math.round(s / 4)), rows = Math.max(2, Math.min(3, Math.round(h / 2) + 1));
        for (let row = 0; row < rows; row++) { const nb = rows + 1 - row; for (let k = 0; k < nb; k++) { const bx = cx + Math.round((k - (nb - 1) / 2) * (rr * 2)), by = cy - Math.round(rows * rr * 0.8) + row * rr * 2; for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) if (x * x + y * y <= rr * rr + 0.5) put(bx + x, by + y, (x === -rr || y === -rr) ? C.light : (x === rr || y === rr) ? C.dark : pattern(bx + x, by + y, C.main)); } }
        put(cx, cy - Math.round(rows * rr * 0.8) - rr - 1, C.stem);
      }
      break;
    }
    case 'pod': {              // Build 182: a curved pod is a pea (fat, peas showing); a straighter one a bean (long, slim, darker, curled tip)
      if (g.curve >= 0.33) {
        const len = Math.max(2, h + 1), hw = Math.max(2, Math.round(w * 0.6));
        const xo = y => Math.round(g.curve * 2.5 * (y / len) * (y / len)) + Math.round((y / len) * 1.2);
        fillShape((x, y) => Math.abs(y) <= len && Math.abs(x - xo(y)) <= (Math.abs(y) >= len - 1 ? Math.max(0, hw - 2) : hw), { flat: true });
        for (let y = -len + 2; y < len - 1; y += 2) { const px = cx + xo(y) - 1; put(px, cy + y, C.light); put(px + 1, cy + y, C.light); put(px, cy + y + 1, C.main); put(px + 1, cy + y + 1, C.shade); }   // round peas in the open seam
        put(cx + xo(-len) + 1, cy - len - 1, C.stem); put(cx + xo(-len) + 2, cy - len - 2, C.leafLight);
      } else {
        const len = Math.max(3, h + 2), hw = 1, xo = y => Math.round(g.curve * 1.6 * (y / len) * (y / len));
        fillShape((x, y) => Math.abs(y) <= len && Math.abs(x - xo(y)) <= (Math.abs(y) >= len - 1 ? 0 : hw), { flat: true });
        for (let y = -len + 2; y < len - 1; y++) put(cx + xo(y), cy + y, (y + len) % 3 === 0 ? C.dark : C.shade);   // the seeds, felt not seen
        put(cx + xo(len) + 1, cy + len + 1, C.main); put(cx + xo(len) + 2, cy + len, C.dark);                         // the curled tip
        put(cx + xo(-len), cy - len - 1, C.stem); put(cx + xo(-len) + 1, cy - len - 2, C.leafLight);
      }
      break;
    }
    case 'elongated': {        // parsnip / cucumber / pepper: long, narrower at the bottom
      if (fam === 'bush' && g.leafShape === 'blade') {   // Build 338: a pineapple: a full oval, criss-crossed, and its crown of spiky leaves standing tall
        const rw = Math.max(2, Math.round(w * 0.95)), rh = Math.max(3, h);
        fillShape((x, y) => ell(x - curve(y), y, rw + 0.2, rh));
        for (let y = -rh + 2; y < rh - 1; y++) for (let x = -rw + 1; x < rw; x++) if ((x + y + 64) % 3 === 0 && (x - y + 64) % 3 === 0 && ell(x, y, rw - 0.6, rh - 0.8)) put(cx + x + curve(y), cy + y, C.dark);   // the eyes of the diamond pattern
        const tx = cx + curve(-rh), ty = cy - rh - 1, D = C.leafDark, L = C.leaf, Hi = C.leafLight;
        for (let i = 0; i < 5; i++) put(tx, ty - i, i >= 3 ? Hi : L);                                   // the middle leaf, tallest
        for (const s of [-1, 1]) { put(tx + s, ty, s < 0 ? D : L); put(tx + s * 2, ty - 1, s < 0 ? D : L); put(tx + s * 3, ty - 2, s < 0 ? L : Hi); put(tx + s * 2, ty + 1, D); put(tx + s * 3, ty + 1, s < 0 ? D : L); }   // a spike out each way, and a short one low down, the gaps between them dark
        break;
      }
      if (fam === 'bush') {   // Build 187: an eggplant: a narrow shoulder swelling to a full round bottom, a green cap; a thin-bred one stays thin
        const rw = Math.max(1, Math.round(w * 1.05)), rh = h + 1, wAt = y => Math.max(0.8, rw * (0.5 + 0.5 * Math.min(1, (y + rh) / (1.3 * rh))));
        fillShape((x, y) => ell(x - curve(y), y, wAt(y), rh));
        for (let y = -rh + 2; y < rh - 2; y++) put(cx - Math.max(1, Math.round(wAt(y) * 0.45)) + curve(y), cy + y, C.light);   // sheen down the side
        const ty = cy - rh, tx = cx + curve(-rh); put(tx - 1, ty, C.leaf); put(tx, ty, C.leafLight); put(tx + 1, ty, C.leaf); put(tx - 2, ty + 1, C.leaf); put(tx + 2, ty + 1, C.leaf); put(tx, ty - 1, C.stem); put(tx, ty - 2, C.stem);   // the calyx and stalk
        break;
      }
      const rw = Math.max(1, Math.round(w * 0.6)), rh = h + 1;
      fillShape((x, y) => ell(x - curve(y), y, Math.max(0.8, rw * (1 - 0.45 * Math.max(0, y) / rh)), rh));
      for (let y = -rh + 2; y < 0; y++) put(cx - 1 + curve(y), cy + y, C.light);        // sheen
      if (fam === 'root') topCrown(put, cx, cy - rh - 1, C, g); else { put(cx + curve(-rh), cy - rh - 1, C.stem); put(cx + curve(-rh), cy - rh - 2, C.stem); }
      break;
    }
    case 'ribbed': {           // pumpkin / melon: wide, ribbed, with a stem
      const rw = Math.max(2, w + 1), rh = Math.max(1, Math.round(h * 0.75));
      const inside = (x, y) => ell(x, y, rw, rh);
      for (let y = -rh; y <= rh; y++) for (let x = -rw; x <= rw; x++) {
        if (!inside(x, y)) continue;
        const edge = !inside(x + 1, y) || !inside(x - 1, y) || !inside(x, y + 1) || !inside(x, y - 1);
        const c = edge ? ((x > 0 || y > 0) ? C.dark : C.main) : (x < 0 && y < 0 && x * x + y * y < rw) ? C.light : (y > rh * 0.3 || x > rw * 0.55) ? C.shade : pattern(cx + x, cy + y, C.main);
        put(cx + x, cy + y, c);
      }
      put(cx, cy - rh - 1, C.stem); put(cx, cy - rh - 2, C.stem); put(cx + 1, cy - rh - 2, C.leafDark);
      break;
    }
    case 'ear': {              // sweetcorn: a slim cob, kernels showing at the top, the husk wrapped round the lower two thirds
      const rw = Math.max(1, Math.round(w * 0.45)), rh = Math.max(2, h);
      for (let y = -rh; y <= rh; y++) for (let x = -rw; x <= rw; x++) {
        if (Math.abs(y) === rh && Math.abs(x) === rw) continue;
        const leftFlap = (x + rw) <= (y + 1) * 0.7 && y > -rh / 3, rightFlap = (rw - x) <= y * 0.7 && y > -rh / 3 + 1;   // two husk leaves crossing over the cob
        if (leftFlap) put(cx + x, cy + y, (x + y) % 3 === 0 ? C.leafDark : C.leaf);
        else if (rightFlap) put(cx + x, cy + y, (x - y) % 3 === 0 ? C.leafDark : C.leafLight);
        else put(cx + x, cy + y, ((x + y) % 2 === 0) ? C.light : (x === rw ? C.dark : pattern(cx + x, cy + y, C.main)));
      }
      for (let y = -Math.round(rh / 3); y <= rh; y++) { put(cx - rw - 1, cy + y, C.leaf); put(cx + rw + 1, cy + y, C.leafDark); }   // the husk's outer edges
      put(cx - rw - 1, cy - Math.round(rh / 3) - 1, C.leafLight); put(cx + rw + 2, cy - Math.round(rh / 3) + 1, C.leaf);       // tips peeling back
      put(cx, cy - rh - 1, C.second); put(cx + 1, cy - rh - 2, C.second); put(cx - 1, cy - rh - 2, C.light);                   // silk
      break;
    }
    case 'head': {             // family decides: wheat spike / radish bulb / lettuce or cabbage head / sunflower
      if (fam === 'grain' && (g.habit || 0) >= 0.8) {   // Build 440: rice: the head bowed over, its grains hanging along the arc
        const len = Math.max(3, h), pts = []; for (let i = 0; i <= len + 1; i++) { const t = i / (len + 1); pts.push([Math.round(cx + Math.sin(t * 2.2) * (len * 0.7)), Math.round(cy - len + (1 - Math.cos(t * 2.2)) * len * 0.9)]); }
        pts.forEach(([x, y], i) => { put(x, y, C.dark); if (i > 1) { put(x - 1, y + 1, i % 2 ? C.light : C.main); put(x + 1, y + 1, i % 2 ? C.main : C.shade); } });
      } else if (fam === 'grain' && (g.habit || 0) >= 0.5) {   // Build 440: oats: an open spray, thin branches with spikelets dangling off them
        const len = Math.max(3, h) + 1; for (let y = cy - len; y <= cy + 1; y++) put(cx, y, C.dark);
        for (let k = 0; k < 3; k++) { const y = cy - len + 1 + k * 2, sd = k % 2 ? 1 : -1, bx = cx + sd * (2 + (k === 1 ? 0 : 1)); put(cx + sd, y, C.dark); put(bx, y + 1, C.light); put(bx, y + 2, C.main); put(bx + sd, y + 1, C.shade); }
        put(cx, cy - len - 1, C.light);
      } else if (fam === 'grain' && (g.habit || 0) >= 0.2) {   // Build 440: barley: a slimmer ear and long whiskers fanning up from it
        const len = Math.max(3, h) - 1;
        for (let i = 0; i <= len * 2; i++) { const y = cy - len + i; put(cx, y, i % 2 ? C.main : C.shade); put(i % 2 ? cx - 1 : cx + 1, y, i % 2 ? C.light : C.dark); }
        for (let k = 1; k <= 4; k++) { put(cx - Math.ceil(k / 2), cy - len - k, C.light); put(cx, cy - len - k, k < 4 ? C.light : C.main); put(cx + Math.ceil(k / 2), cy - len - k, C.second); }
      } else if (fam === 'grain') {
        const len = Math.max(3, h);
        // a full ear: a tall spike three wide, the grains stepping down each side (light left, dark right), never fatter
        for (let i = 0; i <= len * 2; i++) { const y = cy - len + i; put(cx, y, i % 2 ? C.main : C.shade); put(cx - 1, y, i % 2 ? C.light : C.main); put(cx + 1, y, i % 2 ? C.main : C.dark); }
        put(cx - 1, cy - len - 1, C.light); put(cx + 1, cy - len - 2, C.light); put(cx, cy - len - 1, C.main);   // awns
      } else if (fam === 'root') {   // a leafy head grown on a root (lettuce × potato): tight leaves above, a short pale taproot below
        const rr = Math.max(2, Math.round((w + h) / 2.6));
        for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) {
          const d = Math.sqrt(x * x + y * y); if (d > rr + 0.3) continue;
          if (d > rr - 0.7 && ((x + y + rr) % 2 === 0)) continue;
          const vein = (x === 0 && y < 0) || (x === y && x > 0);
          put(cx + x, cy + y - 1, d > rr - 1.2 ? ((x > 0 || y > 0) ? C.dark : C.light) : d > rr - 2.4 ? pattern(cx + x, cy + y, vein ? C.dark : C.main) : C.shade);
        }
        for (let y = rr; y <= rr + 2; y++) { put(cx, cy + y, y === rr + 2 ? C.light : C.second); if (y === rr) { put(cx - 1, cy + y, C.second); put(cx + 1, cy + y, C.dark); } }   // taproot
        put(cx - 1, cy + rr + 1, C.leafDark);
      } else if (fam === 'flower') {
        // Build 188: a sunflower reads by its petals: two rings of long pointed rays round a seed head under half as wide
        // each pixel by its distance and angle from the middle: eight front petals that narrow to a point, eight shorter
        // ones behind in the gaps, the seed head inside
        const R = Math.max(3, Math.round((w + h) / 2) + 1), cr = Math.max(1, Math.round(R * 0.4)), n = 8, step = 2 * Math.PI / n;
        const seedLit = C === DEAD ? C.second : hsl(g.hue2, g.sat2, Math.min(0.9, g.light2 + 0.1)), seedRim = C === DEAD ? C.outline : hsl(g.hue2, g.sat2, Math.max(0.08, g.light2 - 0.1));
        const lateral = (r, th, off) => { let d = ((th - off) % step + step * 1.5) % step - step / 2; return { side: Math.sign(d), w: Math.abs(r * Math.sin(d)) }; };
        for (let y = -R - 1; y <= R + 1; y++) for (let x = -R - 1; x <= R + 1; x++) {
          const r = Math.hypot(x, y), th = Math.atan2(y, x);
          if (r <= cr + 0.35) { const rim = r > cr - 0.65; put(cx + x, cy + y, rim ? seedRim : cr > 2 && (x + y) % 2 === 0 && (x - y) % 4 === 0 ? seedLit : C.second); continue; }
          const f = lateral(r, th, 0), k = (r - cr) / (R + 0.4 - cr);
          if (k <= 1 && f.w <= 1.55 * Math.pow(Math.max(0, 1 - k), 0.75) + 0.3) { const up = Math.sin(th) < -0.25 || Math.cos(th) < -0.75; put(cx + x, cy + y, up ? (f.side < 0 && f.w > 0.5 ? C.main : C.light) : f.side > 0 && f.w > 0.5 ? C.shade : C.main); continue; }
          const b = lateral(r, th, step / 2), kb = (r - cr) / (R - 2.2 - cr);
          if (kb <= 1 && b.w <= 1.6 * Math.pow(Math.max(0, 1 - kb), 0.6) + 0.3) put(cx + x, cy + y, kb > 0.55 ? C.dark : C.shade);
        }
      } else if ((g.habit || 0) >= 0.5) {   // Build 440: spinach: a loose bunch of spoon-shaped leaves on their stalks, not a head
        const pal = { l: C.light, m: C.main, d: C.dark, s: C.shade, g: C.leafLight }; LEAFY.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) put(cx - 6 + x, cy - 5 + y, pal[ch]); }));
      } else {
        // lettuce / cabbage (Build 103): a rosette of round leaves, back row first, each lit top-left and shaded
        // bottom-right, a darker crease where one overlaps the last, and a pale midrib, so it reads as a head of leaves
        // Build 182: a green head reads greener (pulled toward leaf green, a little richer)
        const green = g.hue1 >= 90 && g.hue1 <= 170, CL = green ? colours({ ...g, hue1: g.hue1 + (112 - g.hue1) * 0.6, sat1: Math.min(0.8, g.sat1 + 0.22), light1: Math.max(0.35, g.light1 - 0.06) }) : C;
        const R = Math.max(2.5, (w + h) / 2), lr = Math.max(1.4, R * 0.55);
        const leaves = [[-0.55, -0.15, 1], [0.55, -0.15, 1], [0, -0.45, 1], [-0.38, 0.32, 0.95], [0.38, 0.32, 0.95], [0, 0.05, 0.8]];
        const drawn = new Set();
        for (const [lx, ly, ls] of leaves) {
          const ox = lx * R, oy = ly * R, rad = lr * ls, cells = [];
          for (let y = Math.floor(oy - rad - 1); y <= Math.ceil(oy + rad + 1); y++) for (let x = Math.floor(ox - rad - 1); x <= Math.ceil(ox + rad + 1); x++) {
            const dx = x - ox, dy = (y - oy) * 1.1, d = Math.sqrt(dx * dx + dy * dy);
            if (d <= rad + 0.25) cells.push([x, y, dx, dy, d]);
          }
          for (const [x, y, dx, dy, d] of cells) {
            const rim = d > rad - 0.9, lit = dx + dy < -rad * 0.5, dark = dx + dy > rad * 0.6;
            let c = rim ? (drawn.has(K(cx + x, cy + y)) ? CL.dark : dark ? CL.shade : CL.main) : lit ? CL.light : dark ? CL.shade : pattern(cx + x, cy + y, CL.main);
            if (!rim && Math.abs(dx) < 0.5 && dy > -rad * 0.6 && rad > 2) c = CL.light;                  // the midrib
            put(cx + x, cy + y, c);
          }
          for (const [x, y] of cells) drawn.add(K(cx + x, cy + y));
        }
        put(cx, cy + Math.round(R * 0.75), CL.light);                                                         // the stalk end
      }
      break;
    }
    case 'spiky': {
      const rr = Math.max(1, Math.round((w + h) / 2.5));
      fillShape((x, y) => x * x + y * y <= rr * rr + 0.5);
      break;
    }
    case 'star': {
      const rr = Math.max(2, Math.round((w + h) / 2));
      for (let i = -rr; i <= rr; i++) { put(cx + i, cy, Math.abs(i) === rr ? C.dark : C.main); put(cx, cy + i, Math.abs(i) === rr ? C.dark : C.main); }
      const d = Math.max(1, rr - 1);
      for (let i = -d; i <= d; i++) { if (Math.abs(i) > d / 2) continue; put(cx + i, cy + i, C.light); put(cx + i, cy - i, C.light); }
      put(cx, cy, C.second);
      break;
    }
  }
  finish(P, buf, g, C, r, clipY, icon);
  if (icon && g.traits.frostHardy) { P.px(cx - w, cy - h, C.frost); P.px(cx + w - 1, cy - h + 1, C.frost); }
  if (icon && g.traits.glowing) { for (let i = 0; i < 4; i++) P.px(cx + r.int(-w - 2, w + 2), cy + r.int(-h - 2, h + 2), C.glow); }
}
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Skin, outline and copy out. Body pixels are the produce's own colours; leaf and stem colours (crowns, husks, stalks) take
// no skin and get a dark green line instead of the produce's own dark.
function finish(P, buf, g, C, r, clipY, icon) {
  const leafy = new Set([C.leaf, C.leafDark, C.leafLight, C.stem]);
  const xy = k => [(k % 256) - 64, Math.floor(k / 256) - 64], K = (x, y) => (y + 64) * 256 + (x + 64);
  const body = () => [...buf.keys()].filter(k => !leafy.has(buf.get(k)));
  const isBody = (x, y) => buf.has(K(x, y)) && !leafy.has(buf.get(K(x, y)));
  const open = (x, y) => !buf.has(K(x, y));
  const skin = shownSurface(g);
  let spikes = [];
  if (skin === 'ribbed') {
    // ribs run top to bottom at even fractions of each row, so they bow with the outline instead of standing straight
    const rows = new Map();
    for (const k of body()) { const [x, y] = xy(k); const row = rows.get(y) || [x, x]; rows.set(y, [Math.min(row[0], x), Math.max(row[1], x)]); }
    const ys = [...rows.keys()].sort((a, b) => a - b), widest = Math.max(...[...rows.values()].map(([a, b]) => b - a + 1));
    // as many grooves as the width takes (a groove every three pixels or so), one more for a high ribs gene; each groove
    // has its shadow to the right and each segment a lit bulge in its upper half, so they read as segments, not lines
    const n = Math.max(1, Math.min(Math.floor((widest - 1) / 2), Math.round(widest / 3.2) + (g.ribs > 0.5 ? 1 : 0)));
    const y0 = ys[0], span = Math.max(1, ys[ys.length - 1] - y0);
    for (const y of ys.slice(1, -1)) { const [a, b] = rows.get(y), W = b - a + 1; if (W < 4) continue;
      const nn = Math.min(n, Math.floor((W - 1) / 2)), xs = [];
      for (let k = 1; k <= nn; k++) xs.push(a + Math.round(W * k / (nn + 1)));
      const inner = (x) => x > a && x < b && isBody(x, y) && isBody(x, y - 1) && isBody(x, y + 1);
      if ((y - y0) / span < 0.45) for (let k = 0; k <= nn; k++) { const l = k ? xs[k - 1] : a, r = k < nn ? xs[k] : b, mx = Math.round((l + r) / 2 - 0.5); if (r - l >= 3 && inner(mx)) buf.set(K(mx, y), C.light); }
      for (const x of xs) { if (inner(x)) buf.set(K(x, y), C.dark); if (inner(x + 1) && !xs.includes(x + 1)) buf.set(K(x + 1, y), C.shade); }
    }
  } else if (skin === 'bumpy') {
    // knobs pushed out of the edge, and dark eyes set into the flesh
    const edge = body().filter(k => { const [x, y] = xy(k); return N4.some(([dx, dy]) => open(x + dx, y + dy)); });
    const knobs = Math.min(4, Math.max(1, Math.round(edge.length / 6)));
    for (let i = 0; i < knobs; i++) { const [x, y] = xy(edge[r.int(0, edge.length - 1)]); const d = N4.find(([dx, dy]) => open(x + dx, y + dy)); if (d && y + d[1] < clipY) buf.set(K(x + d[0], y + d[1]), d[0] > 0 || d[1] > 0 ? C.shade : C.main); }
    const inner = body().filter(k => { const [x, y] = xy(k); return N4.every(([dx, dy]) => isBody(x + dx, y + dy)); });
    for (let i = 0; i < Math.min(3, Math.floor(inner.length / 5)); i++) buf.set(inner[r.int(0, inner.length - 1)], C.outline);
  }
  else if (skin === 'warty') {
    // raised warts: a lit pixel with its shadow below-right, scattered, never touching each other or the edge
    const inner = body().filter(k => { const [x, y] = xy(k); return N4.every(([dx, dy]) => isBody(x + dx, y + dy)) && isBody(x + 1, y + 1); });
    const taken = new Set(), want = Math.max(2, Math.round(inner.length / 4.5));
    for (let i = 0, tries = 0; i < want && tries < want * 6; tries++) {
      const k = inner[r.int(0, inner.length - 1)], [x, y] = xy(k);
      if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => taken.has(K(x + dx, y + dy)))) continue;
      buf.set(k, C.light); buf.set(K(x + 1, y + 1), C.dark); taken.add(k); taken.add(K(x + 1, y + 1)); i++;
    }
  } else if (skin === 'netted') {
    // a melon's net: two sets of diagonals in a pale tone over the flesh, a pixel in from the edge
    const net = C.netting;
    for (const k of body()) { const [x, y] = xy(k); if (!N4.every(([dx, dy]) => isBody(x + dx, y + dy))) continue; if (((x + y) % 4 + 4) % 4 === 0 || ((x - y) % 4 + 4) % 4 === 0) buf.set(k, net); }
  }
  // the outline: every empty pixel touching the shape
  const line = new Map();
  for (const k of buf.keys()) { const [x, y] = xy(k); for (const [dx, dy] of N4) { const o = K(x + dx, y + dy); if (!buf.has(o) && !line.has(o)) line.set(o, leafy.has(buf.get(k)) ? C.leafLine : C.outline); } }
  // body pixels win over leaf ones where an outline pixel touches both
  for (const [o] of line) { const [x, y] = xy(o); if (N4.some(([dx, dy]) => isBody(x + dx, y + dy))) line.set(o, C.outline); }
  if (skin === 'spiky') {
    // thorns: every few outline pixels round the body, a dark point one pixel past the outline (which stays whole) and a
    // pale glint on the flesh at its root
    const ring = [...line.keys()].filter(o => { const [x, y] = xy(o); return N4.some(([dx, dy]) => isBody(x + dx, y + dy)); });
    let mx = 0, my = 0; for (const o of ring) { const [x, y] = xy(o); mx += x / ring.length; my += y / ring.length; }
    ring.sort((a, b) => { const [ax, ay] = xy(a), [bx, by] = xy(b); return Math.atan2(ay - my, ax - mx) - Math.atan2(by - my, bx - mx); });
    const step = ring.length > 24 ? 2 : 3;   // close-set short points: a serrated edge, not a few long legs
    for (let i = r.int(0, step - 1); i < ring.length; i += step) {
      const [x, y] = xy(ring[i]), d = N4.find(([dx, dy]) => isBody(x - dx, y - dy));
      if (!d || y + d[1] >= clipY || buf.has(K(x + d[0], y + d[1])) || line.has(K(x + d[0], y + d[1]))) continue;
      spikes.push([x - d[0], y - d[1], x + d[0], y + d[1]]);
    }
  }
  for (const [k, c] of buf) { const [x, y] = xy(k); if (y < clipY) P.px(x, y, c); }
  for (const [k, c] of line) { const [x, y] = xy(k); if (y < clipY) P.px(x, y, c); }
  for (const [x, y, tx, ty] of spikes) { if (x !== null && buf.get(K(x, y)) !== C.dark) P.px(x, y, C.light); P.px(tx, ty, C.outline); }
}
// Width down a solid body (t: 0 top, 1 bottom; 1 = full half-width) and its height over its width, for blending two
// shapes. Each one is the outline its own drawing above makes.
const circ = t => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
const DRAWN = new Set(['taper', 'berry', 'lumpy', 'bulb', 'crown', 'elongated', 'ribbed', 'spiky', 'pod']);   // shapes with a drawing of their own
const PEANUT = { asp: 2.1, f: t => Math.max(0.88 * circ(t / 0.52), circ((t - 0.48) / 0.52)) * (1 - 0.22 * Math.exp(-(((t - 0.5) / 0.1) ** 2))) };   // Build 338
const PROFILE = {
  waisted:   { asp: 1.7, f: t => Math.max(0.58 * circ(t / 0.46), circ((t - 0.4) / 0.6)) },   // butternut, peanut: a small neck over a big bulb, a waist between
  crown:     { asp: 1.0, f: t => circ(t) },
  spiky:     { asp: 1.0, f: t => circ(t) },
  lumpy:     { asp: 0.75, f: t => circ(t) ** 0.8 },
  ribbed:    { asp: 0.65, f: t => circ(t) ** 0.55 },
  bulb:      { asp: 1.15, f: t => t < 0.85 ? Math.max(0.12, circ(t / 0.85) ** 0.8) : 0.12 },   // round, with the root tail below
  taper:     { asp: 2.0, f: t => t < 0.15 ? 0.75 + t * 1.6 : 0.99 * (1 - (t - 0.15) / 0.85) ** 1.1 + 0.08 },
  berry:     { asp: 1.25, f: t => t < 0.3 ? 0.75 + t * 0.83 : 1 - ((t - 0.3) / 0.7) ** 1.6 * 0.82 },
  elongated: { asp: 2.3, f: t => circ(t) ** 0.7 * (1 - 0.3 * t) },
  pod:       { asp: 2.8, f: t => Math.sin(Math.PI * t) ** 0.6 * 0.55 },
};
function topCrown(put, cx, y, C, g, big = false) {
  if (g.top === 'none') return;
  if (g.top === 'stem') { put(cx, y, C.stem); put(cx, y - 1, C.stem); return; }
  put(cx, y, C.leafLight); put(cx - 1, y, C.leaf); put(cx + 1, y, C.leaf);
  if (big) { put(cx - 2, y + 1, C.leaf); put(cx + 2, y + 1, C.leaf); put(cx, y - 1, C.stem); put(cx - 1, y - 1, C.leafLight); }
}

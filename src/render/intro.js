// The arrival cinematic (Build 123): a new farm opens with the trip out. Four drawn shots, then the farm itself:
// 1 the road (the country bus in side view, the land sliding past in layers), 2 inside the bus (a sudden stop, the
// farmer stands, takes the case, thanks the driver), 3 the bus stop (the bus pulls away; a path into the forest),
// 4 the forest (the walk through, out of breath, the deed in close-up while the captions tell of the raffle).
// Everything is in world pixels (CONFIG.scale screen pixels each). drawIntro returns the line to caption, if any.
import { CONFIG } from '../config.js';
import { hcartSprite, cartTack } from './cart.js';   // Build 805
import { playerSprite, farmerSprite, villagerSprite, treeSprite, barrowViewSprite, lookPalette, playerLook, birdSprite, horseSprite, horseBob } from './sprites.js';   /* 600: the animals gone */   // Build 583: lookPalette, playerLook for the hands on the letter
import { drawText, textWidth } from './font.js';
import { drawFallen } from './tumble.js';   // Build 830

export const SHOTS = [{ key: 'bus', d: 6.5 }, { key: 'road', d: 5 }, { key: 'stop', d: 8 }, { key: 'forest', d: 8 }];   // Build 588: the stop has the step-off   // Build 581: close on the farmer first, then wider each shot   // Build 125: the deed is read at the farm, not in the forest
export const INTRO_LEN = SHOTS.reduce((n, s) => n + s.d, 0);
const shotAt = t => { let a = 0; for (const s of SHOTS) { if (t < a + s.d) return { ...s, lt: t - a }; a += s.d; } return { ...SHOTS[SHOTS.length - 1], lt: SHOTS[SHOTS.length - 1].d }; };

// a strip of meadow, made once: base green, lighter and darker flecks, little tufts and the odd flower
const MEADOW = new Map();
function meadow(w, h) {
  const key = `${w}x${h}`; if (MEADOW.has(key)) return MEADOW.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = Math.max(1, h); const x = c.getContext('2d');
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#6f9e52'; x.fillRect(0, 0, w, h);   // Build 575: the farm's own muted green
  for (let i = 0; i < w * h / 6; i++) { x.fillStyle = rnd() < 0.5 ? '#78a85a' : '#66924a'; x.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 1, 1); }
  for (let i = 0; i < w * h / 40; i++) { const px = Math.floor(rnd() * w), py = Math.floor(rnd() * h); x.fillStyle = '#507a3a'; x.fillRect(px, py, 1, 2); x.fillRect(px + 1, py - 1, 1, 2); }
  for (let i = 0; i < w * h / 120; i++) { x.fillStyle = ['#ffffff', '#f6c453', '#f2a7c3'][Math.floor(rnd() * 3)]; x.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 1, 1); }
  MEADOW.set(key, c); return c;
}
// Build 188: the land under an evening or night sky. A tint 'rgba(r,g,b,a)' laid over a colour, and over a sprite's own
// pixels only (so the sky between the tree crowns is not darkened in a block)
const tintOf = t => { const m = /rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(t || ''); return m ? m.slice(1).map(Number) : null; };
const shadeHex = (hex, t) => { const k = tintOf(t); if (!k) return hex; const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v * (1 - k[3]) + k[i] * k[3])); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
// Build 575: the sky as one dithered gradient between the hour's bands (4×4 Bayer, a row at a time), drawn once per size and cached
const SKYIM = new Map(), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function skyImage(bands, w, h) {
  const key = bands.join() + ':' + w + 'x' + h; if (SKYIM.has(key)) return SKYIM.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = Math.max(1, h); const x = c.getContext('2d'), n = bands.length;
  for (let y = 0; y < h; y++) { const p = y / Math.max(1, h - 1) * (n - 1), i = Math.min(n - 2, Math.floor(p)), f = p - i;
    for (let px = 0; px < w; px++) { x.fillStyle = bands[f > (BAY[(y & 3) * 4 + (px & 3)] + 0.5) / 16 ? i + 1 : i]; x.fillRect(px, y, 1, 1); } }
  SKYIM.set(key, c); return c;
}
const SHADED = new Map();
function shaded(im, t) {
  if (!t) return im; let byT = SHADED.get(im); if (!byT) SHADED.set(im, byT = new Map()); if (byT.has(t)) return byT.get(t);
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d');
  x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = t; x.fillRect(0, 0, c.width, c.height);
  byT.set(t, c); return c;
}
// Build 188: lantern light in steps, not a blur: rings of warm light, dithered where one ring meets the next (4×4 Bayer)
let GLOW = null;
function lanternGlow() {
  if (GLOW) return GLOW;
  const r = 48, c = document.createElement('canvas'); c.width = c.height = 2 * r; const x = c.getContext('2d');
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], A = [0.42, 0.27, 0.16, 0.08];
  for (let y = 0; y < 2 * r; y++) for (let i = 0; i < 2 * r; i++) {
    const d = Math.hypot(i + 0.5 - r, (y + 0.5 - r) * 1.15) / 12 + (B[(y % 4) * 4 + (i % 4)] / 16 - 0.5) * 0.9, band = Math.floor(d);
    if (band >= 0 && band < A.length) { x.fillStyle = `rgba(255,200,120,${A[band]})`; x.fillRect(i, y, 1, 1); }
  }
  return (GLOW = c);
}
// a hand lantern (5×7) hanging from the hand at (cx, hy): the bail, a tin cap, glass round the flame, the base
function lantern(R, cx, hy, flick) {
  const M = '#3b2314', T = '#6b6f7a';
  R(cx, hy + 1, 1, 1, M); R(cx - 1, hy + 2, 3, 1, T); R(cx - 2, hy + 3, 5, 1, M);
  R(cx - 2, hy + 4, 1, 3, M); R(cx + 2, hy + 4, 1, 3, M); R(cx - 1, hy + 4, 3, 3, '#f6c453'); R(cx, hy + 4 + (flick ? 0 : 1), 1, 2 - (flick ? 0 : 1), '#fff3cf');
  R(cx - 2, hy + 7, 5, 1, M); R(cx - 1, hy + 7, 3, 1, T);
}
// the case (11×9): brown leather, two straps, brass corners and catch, a handle on top
function suitcase(R, x, y) {
  R(x + 3, y - 2, 5, 1, '#3b2314'); R(x + 3, y - 1, 1, 1, '#3b2314'); R(x + 7, y - 1, 1, 1, '#3b2314');
  R(x, y, 11, 8, '#8c5a2b'); R(x, y, 11, 1, '#b07a3e'); R(x, y + 7, 11, 1, '#5a3a1e'); R(x + 10, y, 1, 8, '#6b4423');
  R(x + 2, y, 1, 8, '#4a2f16'); R(x + 8, y, 1, 8, '#4a2f16'); R(x + 5, y + 3, 1, 2, '#f6c453');
  for (const [cx, cy] of [[0, 0], [10, 0], [0, 7], [10, 7]]) R(x + cx, y + cy, 1, 1, '#d9a84e');
}
// force: draw one shot by itself, e.g. { key: 'walk', d, lt, home } for the walk between the farm and the market (Build 126)
// Build 168: the sky by the hour for the walk (the intro keeps the day): bands top to horizon, the sun or moon, clouds,
// the same bands grey for rain, and a tint over the land
const SKIES = {
  day: { bands: ['#8fc9ee', '#9fd1ef', '#b4daf0', '#c8e2ee', '#dbe9e6', '#eaeedb'], grey: ['#8d97a6', '#98a2b0', '#a5aeba', '#b1b9c3', '#bec4cb', '#c9ced2'], orb: '#fff6cf', orbX: 0.2, orbY: 16, orbR: 9, cloud: '#ffffff', greyCloud: '#d7dbe0' },
  dawn: { bands: ['#41507e', '#6a6d9c', '#a07ea6', '#d896a0', '#f2b48e', '#f8d79a'], grey: ['#5b6176', '#6b7086', '#7d8194', '#9294a2', '#a7a7b1', '#bbbac0'], orb: '#ffe0a0', orbX: 0.82, orbY: 30, orbR: 8, cloud: '#f7c9b4', greyCloud: '#a9a9b6', tint: 'rgba(255,170,120,0.14)' },
  dusk: { bands: ['#2b2a55', '#423e70', '#64588a', '#93699a', '#c47c86', '#eeaa62'], grey: ['#3e3f55', '#4b4c63', '#5c5c72', '#706e82', '#868293', '#9d97a3'], orb: '#ffcf7a', orbX: 0.16, orbY: 30, orbR: 8, cloud: '#e2a28e', greyCloud: '#8a8696', tint: 'rgba(170,90,120,0.22)' },
  night: { bands: ['#0b1028', '#0f1632', '#141d3d', '#1a2447', '#202c50', '#27355a'], grey: ['#14182a', '#191e31', '#1e2438', '#242a3f', '#2a3046', '#30374d'], orb: '#e8ecf5', orbX: 0.78, orbY: 14, orbR: 6, moon: true, stars: true, cloud: '#2c3658', greyCloud: '#252b3e', tint: 'rgba(8,12,40,0.55)' },
};
// Build 587: small chances, so no two openings are quite the same: `seed` is drawn once per new farm, and chance(k) is a
// steady number in 0..1 for the k-th thing that might happen. Cillian: a few, small; the opening is lore, not a system
export function drawIntro(ctx, vw, vh, t, name = 'farmer', force = null, look = null, crew = [], seed = 0.37) {
  const chance = k => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };   // Build 281/283: look: a co-op friend sees their own farmer, in their look   // Build 341: crew: the looks of the friends who came too
  const fig = (dir, frame, pose) => look == null ? playerSprite(dir, frame, pose) : farmerSprite(look, dir, frame, pose);
  const mate = (i, dir, frame, pose = 'idle') => farmerSprite(crew[i] ?? 0, dir, frame, pose);
  const u = CONFIG.scale, W = Math.ceil(vw / u), H = Math.ceil(vh / u), S = force || shotAt(t), lt = S.lt;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x) * u, Math.round(y) * u, Math.max(1, Math.round(w)) * u, Math.max(1, Math.round(h)) * u); };
  const img = (im, x, y, w = im.width, h = im.height, flip = false) => { if (!flip) return ctx.drawImage(im, Math.round(x) * u, Math.round(y) * u, w * u, h * u); ctx.save(); ctx.translate((Math.round(x) + w) * u, Math.round(y) * u); ctx.scale(-1, 1); ctx.drawImage(im, 0, 0, w * u, h * u); ctx.restore(); };
  const disc = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); R(cx - w, cy + y, 2 * w + 1, 1, c); } };
  // Build 590: a figure carrying the case (Cillian: the case was not in the hand). The `hold` pose puts the near hand out at
  // row 13 of the figure; the case's handle sits in it, the case hanging to the ground
  // Build 594: the shadow under anything that stands on the ground (Cillian): the same pool as the game's footShadow, in
  // game pixels. cx: the thing's middle, fy: its feet line
  const shade = (cx, fy, w = 12) => { const hw = Math.round(w / 2), nw = Math.max(1, hw - 2); R(cx - nw, fy - 2, 2 * nw, 1, 'rgba(0,0,0,0.1)'); R(cx - nw, fy + 1, 2 * nw, 1, 'rgba(0,0,0,0.1)'); R(cx - hw, fy - 1, 2 * hw, 2, 'rgba(0,0,0,0.2)'); };
  const carry = (im, x, y, dir) => { shade(x + 8, y + PH); img(im, x, y); suitcase(R, dir === 'left' ? x - 6 : x + (dir === 'up' ? 11 : 10), y + 13); };
  let caption = '';
  const shake = 0;   // Build 581: the sudden stop went with the standing up; it returns at the stop
  ctx.save(); ctx.translate(shake * u, 0);
  // the country going by: sky, hills, a tree line, hedges and fields; scroll is how far the land has moved
  const land = (scroll, top, h, sky = SKIES.day) => {
    const hz = top + Math.round(h * 0.58);
    ctx.drawImage(skyImage(sky.bands, W, hz - top), 0, top * u, W * u, (hz - top) * u);   // Build 575: one gradient, dithered
    if (sky.stars) for (let i = 0; i < 46; i++) { const sx = (i * 89 + 13) % W, sy = top + 2 + (i * 37) % Math.max(8, hz - top - 16); if ((i * 7 + Math.floor(lt * 2)) % 11) R(sx, sy, 1, 1, i % 5 ? '#e8ecf5' : '#fff3c4'); }   // Build 168: stars that twinkle
    if (!sky.moon) for (const [k, a] of [[1.9, 0.12], [1.45, 0.2]]) disc(sky.orbX * W, top + sky.orbY, Math.round(sky.orbR * k), `rgba(255,236,190,${a})`);   // Build 575: a halo round the sun
    disc(sky.orbX * W, top + sky.orbY, sky.orbR, sky.orb); if (sky.moon) disc(sky.orbX * W + 3, top + sky.orbY - 2, sky.orbR - 1, sky.bands[1]);   // the sun, or a crescent moon
    for (let i = 0; i < 4; i++) { const cx = ((i * 83 - scroll * 0.05) % (W + 60) + W + 60) % (W + 60) - 30, cy = top + 12 + (i * 17) % 22; for (const [dx, r] of [[0, 6], [8, 7], [16, 5]]) disc(cx + dx, cy, r, sky.cloud); }
    const hill1 = shadeHex('#9dbe9a', sky.tint), hill2 = shadeHex('#7ea874', sky.tint);   // Build 575: with the muted ground   // Build 188: the hills and trees in the hour's light too
    for (let x = 0; x < W; x++) { const y1 = hz - 14 + Math.sin((x + scroll * 0.12) * 0.03) * 6; R(x, y1, 1, hz - y1 + 1, hill1); }
    for (let x = 0; x < W; x++) { const y2 = hz - 6 + Math.sin((x + scroll * 0.25) * 0.05 + 1) * 4; R(x, y2, 1, hz - y2 + 1, hill2); }
    // Build 576: a wood, not a fence: a hazy back row and a near row, each tree its own variant, flipped or not, a little
    // higher or lower, the spacing uneven
    for (let x = -24, i = 0; x < W + 24; x += 11 + (i * 7) % 5, i++) { const sx = ((x - scroll * 0.3) % (W + 48) + W + 48) % (W + 48) - 24; const [tw, th] = [[20, 32], [22, 35], [18, 29]][(i * 2) % 3]; img(shaded(shaded(treeSprite((i * 5) % 3, S.season || 0), 'rgba(170,200,220,0.35)'), sky.tint), sx, hz + 1 - th + (i * 3) % 3, tw, th, !!(i & 1)); }   /* 595: three sizes */
    for (let x = -24, i = 0; x < W + 24; x += 12 + (i * 5) % 6, i++) { const sx = ((x - scroll * 0.45) % (W + 48) + W + 48) % (W + 48) - 24; const [tw, th] = [[20, 32], [24, 38], [17, 28]][(i * 7 + 1) % 3]; img(shaded(treeSprite((i * 7) % 3, S.season || 0), sx === sx ? sky.tint : sky.tint), sx, hz + 6 - th + (i * 5) % 4, tw, th, !!((i * 3) & 1)); }   /* 595: three sizes */
    // Build 125: a meadow with texture (flecks, tufts, flowers), fields beyond in rows that narrow into the distance, a hedge
    const gtex = meadow(W + 64, top + h - hz), off = Math.round(((scroll * 0.8) % 64 + 64) % 64);
    ctx.drawImage(gtex, -off * u, (hz + 2) * u, gtex.width * u, gtex.height * u);
    for (let r = 0; r < 3; r++) { const fy = hz + 3 + r * 3; for (let x = 0; x < W + 24; x += 24) { const sx = ((x - scroll * (0.55 + r * 0.08)) % (W + 24) + W + 24) % (W + 24) - 12; R(sx, fy, 18, 1, r % 2 ? '#86b062' : '#b9ab55'); } }   // far fields: green and ripening
    const hy = top + h - 7; for (let x = 0; x < W + 12; x += 6) { const sx = ((x - scroll * 0.95) % (W + 12) + W + 12) % (W + 12) - 6; R(sx, hy - 3 - (x % 12 ? 1 : 0), 7, 7, '#3d6f38'); R(sx + 1, hy - 3, 3, 1, '#588f47'); if (x % 18 === 0) R(sx + 3, hy - 2, 1, 1, '#f2a7c3'); }   // the hedge along the road
    return hz;
  };
  // Build 128: one bus, one size (150×56), seen from outside on the road and cut away inside: a cabin a farmer and a half
  // tall, three windows and the windscreen in the same places both ways
  const BW = 150, BH = 56, winX = k => 10 + k * 38;
  // Build 575: the bus to the art rules: an outline in its own dark teal, lit from the top left (a pale band over the windows,
  // the body below the stripe in shade), framed glass with a highlight, the driver at the wheel, mudguards, spoked wheels, lamps
  const TEAL = '#3a8782', TEAL_HI = '#56a39d', TEAL_LO = '#2b6a66', TEAL_INK = '#1b4744', GLASS = '#a8d8ef', GLASS_HI = '#e4f4fb', GLASS_LO = '#7fb6d2', CREAM = '#e9dcc0';
  const wheel = (cx, cy, a) => { disc(cx, cy, 7, '#15161a'); disc(cx, cy, 6, '#2a2a2e'); disc(cx, cy, 3, '#5c6273'); disc(cx, cy, 1, '#c2c8d6'); for (let s = 0; s < 3; s++) { const q = a + s * Math.PI * 2 / 3; R(cx + Math.round(Math.cos(q) * 4), cy + Math.round(Math.sin(q) * 4), 1, 1, '#8b93a6'); } };
  const glass = (x, y, w, h) => { R(x - 1, y - 1, w + 2, h + 2, TEAL_INK); R(x, y, w, h, GLASS); R(x, y, w, 2, GLASS_HI); R(x, y, 1, h, GLASS_HI); R(x + w - 3, y + 3, 3, h - 3, GLASS_LO); for (let i = 0; i < h - 4; i++) R(x + w - 6 - i, y + 2 + i, 1, 1, GLASS_HI); };   // a frame, a lit top-left, a shade in the corner, a glint
  const bus = (bx, by, wheel0, door = 0) => {   // outside, nose to the right; by: the roof's top; door 0..1 open (Build 588)
    const floor = by + 46, ceil = floor - 38;
    R(bx + 20, floor + 15, BW - 30, 3, 'rgba(0,0,0,0.22)');                                                                       // its shadow on the road
    R(bx - 1, by - 1, BW + 2, floor - by + 12, TEAL_INK);                                                                        // the outline
    R(bx, by, BW, 8, TEAL); R(bx, by, BW, 2, TEAL_HI); R(bx + 6, by - 2, BW - 12, 2, CREAM); R(bx + 6, by - 3, BW - 12, 1, TEAL_INK); for (let x = bx + 10; x < bx + BW - 14; x += 24) R(x, by - 2, 2, 2, TEAL_LO);   // the roof and its rack
    R(bx, ceil, BW, floor - ceil + 10, TEAL); R(bx, ceil, BW, 5, TEAL_HI); R(bx, floor - 4, BW, 3, CREAM); R(bx, floor - 1, BW, 7, TEAL_LO); R(bx, floor + 6, BW, 4, '#1f5450');   // the body: a pale band above the glass, the cream stripe, the shade below, the skirt
    for (let k = 0; k < 3; k++) glass(bx + winX(k), ceil + 6, 30, 16);                                                            // the windows
    for (let k = 0; k < 3; k++) R(bx + winX(k) + 14, ceil + 5, 2, 18, TEAL_INK);                                                  // their pillars
    for (let k = 0; k < 4; k++) R(bx + winX(k) - 4, ceil + 24, 1, floor - ceil - 29, TEAL_LO); R(bx + 2, ceil + 24, BW - 30, 1, TEAL_LO); R(bx + 2, ceil + 25, BW - 30, 1, TEAL_HI);   // Build 595: panel seams and a sill line below the glass
    glass(bx + BW - 26, ceil + 2, 22, 24);                                                                                        // the windscreen
    R(bx + BW - 12, ceil + 17, 5, 1, '#2a2a2e'); R(bx + BW - 11, ceil + 16, 1, 3, '#2a2a2e');   // Build 588: the wheel behind the glass; no driver drawn, Cillian: from outside you see the glass
    R(bx + BW - 26, ceil - 5, 22, 5, CREAM); R(bx + BW - 27, ceil - 6, 24, 1, TEAL_INK); R(bx + BW - 24, ceil - 3, 18, 1, '#8c5a2b');   // the destination board
    R(bx + BW - 41, ceil + 3, 14, floor - ceil - 2, TEAL_INK); R(bx + BW - 40, ceil + 4, 12, floor - ceil - 4, door > 0 ? '#17403d' : TEAL_LO);   // the doorway, dark inside when open
    { const dw = Math.round(12 * (1 - door)); if (dw > 0) { R(bx + BW - 28 - dw, ceil + 4, dw, floor - ceil - 4, TEAL_LO); if (dw >= 8) glass(bx + BW - 30 - dw + 2 + (dw - 8), ceil + 7, 8, 13); else if (dw > 2) R(bx + BW - 28 - dw + 1, ceil + 7, dw - 2, 13, GLASS_LO); } }   // Build 588: the door folds back toward the front
    R(bx + BW - 40, floor - 1, 12, 2, '#8a877f');   // its step
    R(bx + BW - 2, floor - 3, 3, 4, '#f6c453'); R(bx + BW - 1, floor - 2, 2, 2, '#fff3cf'); R(bx - 1, floor - 3, 3, 4, '#c8553d');   // the headlamp, the tail lamp
    R(bx + BW - 6, floor + 6, 8, 3, '#5c6273'); R(bx + BW - 6, floor + 6, 8, 1, '#8b93a6');                                      // the bumper
    R(bx, floor + 6, BW, 4, '#1f5450'); R(bx - 1, floor + 10, BW + 2, 1, TEAL_INK);   // the skirt
    const arch = (cx, cy, r, c) => { for (let y = -r; y <= 0; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); R(cx - w, cy + y, 2 * w + 1, 1, c); } };
    for (const wx of [30, BW - 56]) { arch(bx + wx, floor + 10, 10, TEAL_INK);   /* Build 589: the front wheel behind the door, not under it */ arch(bx + wx, floor + 10, 9, '#17403d'); }   // Build 585: wheel arches cut into the body, the wheels half under it: no boxes hanging below
    for (const wx of [30, BW - 56]) wheel(bx + wx, floor + 11, wheel0);
  };
  // Build 595: the checklist pass (Cillian: a strategy, not one tell per build). Every shot against one list: nothing stands
  // on a flat colour; no area bigger than a hand is one colour; nothing is a silhouette unless meant; every standing thing
  // has a foot shadow; no evenly spaced repeats; everything held is in a hand; nobody behind glass; small things have
  // contrast with their ground and a dark edge. The road: grit, two worn bands where the wheels run, a verge line
  const road = (y, scroll) => { const hh = H - y; R(0, y, W, hh, '#6c6a66'); R(0, y, W, 2, '#8a877f'); R(0, y + 2, W, 1, '#7d7a74');
    for (const k of [0.3, 0.72]) R(0, y + Math.round(hh * k), W, 2, '#716f6b');   // the worn bands
    for (let i = 0; i < 90; i++) { const sx = ((i * 47 - scroll) % (W + 10) + W + 10) % (W + 10) - 5, sy = y + 3 + (i * 29) % Math.max(1, hh - 3); R(sx, sy, i % 3 === 0 ? 2 : 1, 1, i % 4 === 0 ? '#5f5d59' : i % 4 === 1 ? '#7a7872' : '#66645f'); }   // the grit
    for (let x = 0; x < W + 20; x += 20) R(((x - scroll) % (W + 20) + W + 20) % (W + 20) - 10, y + Math.round(hh / 2), 10, 2, '#e9dcc0'); };
  const bubble = (x, y, text) => { const tw = textWidth(text, 1) + 6; R(x - 1, y - 1, tw + 2, 10, '#3b2314'); R(x, y, tw, 8, '#f5e6c3'); R(x + 3, y + 8, 2, 2, '#3b2314'); drawText(ctx, text, (x + 3) * u, (y + 2) * u, '#3b2314', u, null); };
  const PH = 22;
  if (S.key === 'walk') {   // the walk between the farm and the market: the farmer on the road, the land going by
    const ry = Math.round(H * 0.72), scroll = (S.home ? -1 : 1) * lt * 34;
    // Build 168: the sky of the hour: dawn, day, dusk or night; grey over the land when it rains, white in a blizzard
    const hr = S.hour ?? 12, tod = hr < 5 || hr >= 21 ? 'night' : hr < 7 ? 'dawn' : hr >= 18 ? 'dusk' : 'day';
    const sky = S.rain || S.snow ? { ...SKIES[tod], bands: SKIES[tod].grey, orb: SKIES[tod].moon ? SKIES[tod].orb : SKIES[tod].bands[2], cloud: SKIES[tod].greyCloud } : SKIES[tod];
    land(scroll, 0, ry, sky); road(ry, scroll * 1.4);
    if (S.long) {   // Build 289: the co-op walk is the whole hour: the country bus goes by now and then, and birds cross over
      const fp = (lt + 2) % 8, by0 = Math.round(H * 0.2) + Math.round(Math.sin(lt * 0.7) * 3);
      if (fp < 5) for (let i = 0; i < 4; i++) { const bx = W + 8 - fp * 58 + i * 9, byy = by0 + (i % 2) * 4 + i, up = Math.floor(lt * 8 + i) % 2; R(bx, byy, 1, 1, '#2b2a33'); R(bx - 1, byy - up, 1, 1, '#2b2a33'); R(bx + 1, byy - up, 1, 1, '#2b2a33'); R(bx - 2, byy - 1 + up, 1, 1, '#2b2a33'); R(bx + 2, byy - 1 + up, 1, 1, '#2b2a33'); }
    }
    if (tod !== 'day') { ctx.fillStyle = SKIES[tod].tint; ctx.fillRect(0, Math.round(ry * 0.58) * u, W * u, H * u); }   // the land in the evening light, or the dark
    const fx = Math.round(W * 0.47), frame = Math.floor(lt * 7) % 4;
    // Build 188: at night the lantern is held out in front, on the arm, and its light falls in steps round it
    const night = tod === 'night' || (tod === 'dusk' && hr >= 19), hx = fx + (S.home ? 0 : 15), hy = ry - PH + 2 + 13 + (frame % 2 ? -1 : 0);
    if (night && !S.barrow) { const g = lanternGlow(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; if (tod === 'dusk') ctx.globalAlpha = 0.45; img(g, hx - g.width / 2, hy + 5 - g.height / 2 - (S.horse ? 12 : 0)); ctx.restore(); }
    // Build 694: on horseback the horse walks under the rider and the rider sits up on her, as the farm draws it
    const cartBehind = (C, x, feet, left, f, tack) => { const S1 = tack ? cartTack('side') : hcartSprite('side', C.level || 0, left ? 3 - f : f, true), cx = x + 8 + (tack ? 0 : left ? 38 : -38), gy = tack ? S1.feet : S1.gy; img(S1.c, cx - (left ? S1.c.width - S1.ax : S1.ax), feet + 1 - gy, S1.c.width, S1.c.height, left); };   // Build 805
    const mount = (look, x, feet, left, f) => { const gf = (Math.floor(lt * 13) + look * 3) % 8, h = horseSprite(look, gf, 'trot'); img(h, x + 8 - h.width / 2, feet + 1 - (h.height - 1), h.width, h.height, left); return 12 + horseBob('trot', gf); };   /* 806: a trot; one of the four pictures used to be her grazing, head down */
    for (const o of S.others || []) { const ox = fx + Math.round(S.home ? -o.dx : o.dx), of = Math.floor(lt * 7 + 2) % 4; if (ox > -34 && ox < W + 24) { if (o.cart) cartBehind(o.cart, ox, ry - 3, !!o.home, of); const up = o.ride != null ? mount(o.ride, ox, ry - 3, !!o.home, of) : 0; if (o.cart) cartBehind(o.cart, ox, ry - 3, !!o.home, of, true); if (o.down != null) drawFallen(ctx, farmerSprite(o.look ?? 0, o.home ? 'left' : 'right', 0, 'idle'), (Math.round(ox) + 8) * u, (ry - 3) * u, u, !!o.home, o.down, CONFIG.brew.drink.fall.secs); else img(farmerSprite(o.look ?? 0, o.home ? 'left' : 'right', o.ride != null ? 0 : of, o.barrow ? 'push' : 'idle'), ox, ry - PH - 3 - up); if (o.barrow) { const b = barrowViewSprite('side', true, !!o.barrow.full); img(b, o.home ? ox - 20 : ox + 14, ry - 18 - (of % 2 ? 0 : 1), b.width, b.height, !!o.home); } } }   /* Build 788: and the barrow a friend pushes */   // Build 338: friends on the road, a step further off
    if (S.cart && S.horse) cartBehind(S.cart, fx, ry + 2, !!S.home, frame);
    const lift = S.horse ? mount(S.horse.look, fx, ry + 2, !!S.home, frame) : 0; if (S.cart && S.horse) cartBehind(S.cart, fx, ry + 2, !!S.home, frame, true);
    if (S.down != null) drawFallen(ctx, fig(S.home ? 'left' : 'right', 0, 'idle'), (fx + 8) * u, (ry + 2) * u, u, !!S.home, S.down, CONFIG.brew.drink.fall.secs);   // Build 830: flat on the road
    else img(fig(S.home ? 'left' : 'right', S.horse ? 0 : frame, S.barrow ? 'push' : night ? 'hold' : 'idle'), fx, ry - PH + 2 - lift);   /* Build 738: on horseback the rider sits still, the horse walks (Cillian) */
    if (S.barrow) { const b = barrowViewSprite('side', true, !!S.barrow.full), bob = frame % 2 ? 0 : 1; img(b, S.home ? fx - 20 : fx + 14, ry - 13 - bob, b.width, b.height, !!S.home); }   // Build 331: the barrow pushed along the road, ahead of you
    else if (night) lantern(R, hx, hy - lift, Math.floor(lt * 9) % 3 > 0);
    if (S.long) {   // Build 338: the bus goes by on the near side of the road, in front of you
      const bp = (lt + 6) % 15; if (bp < 4.5) { const bx = Math.round(-BW + bp / 4.5 * (W + BW)), by = ry - BH + 16 + (Math.floor(lt * 6) % 2); bus(bx, by, lt * 12); if (tod !== 'day') { ctx.fillStyle = SKIES[tod].tint; ctx.fillRect(bx * u, (by - 2) * u, BW * u, (BH + 2) * u); } }
    }
    if (S.heat && tod === 'day') { ctx.fillStyle = 'rgba(255,196,92,0.14)'; ctx.fillRect(0, 0, W * u, H * u); }   // a heatwave's glare
    if (S.frost && !S.snow) { ctx.fillStyle = 'rgba(205,228,255,0.18)'; ctx.fillRect(0, Math.round(ry * 0.58) * u, W * u, H * u); for (let i = 0; i < 60; i++) R((i * 53) % W, Math.round(ry * 0.58) + 3 + (i * 29) % (H - Math.round(ry * 0.58) - 3), 1, 1, '#eef6ff'); }   // rime on the fields
    const txt = S.horse ? (S.home ? 'RIDING HOME...' : 'RIDING TO THE MARKET...') : S.home ? 'AN HOUR\'S WALK HOME...' : 'AN HOUR\'S WALK TO THE MARKET...', tw = textWidth(txt, 1) * 2;   // Build 694: a ride, not a walk
    // Build 142: the day's weather on the road too: grey and streaked with rain (darker in a storm), or snow coming down
    if (S.rain || S.snow || S.winter) {
      ctx.fillStyle = (S.hour ?? 12) < 5 || (S.hour ?? 12) >= 21 ? 'rgba(10,14,30,0.3)' : S.storm ? 'rgba(40,46,66,0.5)' : S.rain ? 'rgba(80,92,112,0.38)' : 'rgba(225,232,242,0.3)'; ctx.fillRect(0, 0, W * u, H * u);
      if (S.rain) { ctx.strokeStyle = 'rgba(205,225,255,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 140; i++) { const x = ((i * 97 + lt * 260 * (1 + (i % 3) * 0.2)) % (W + 40)) - 20, y = ((i * 53 + lt * 520) % (H + 20)) - 10; ctx.moveTo(x * u, y * u); ctx.lineTo((x - 3) * u, (y + 9) * u); } ctx.stroke(); }
      else if (S.snow || S.winter) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < (S.blizzard ? 320 : S.snow ? 120 : 30); i++) { const x = ((i * 71 + Math.sin(lt * 2 + i) * 6 - lt * 20) % W + W) % W, y = ((i * 37 + lt * 30) % H); ctx.fillRect(Math.round(x) * u, Math.round(y) * u, u, u); } }
    }
    drawText(ctx, txt, Math.round((W - tw) / 2) * u, Math.round(H * 0.15) * u, '#f5e6c3', 2 * u, '#3b2314');   // in the sky, clear of the road
  } else if (S.key === 'road') {   // 2 (Build 584): the camera at the roadside at first light; the bus goes by, the farmer at a window
    // Wider than the first shot. What happens: mist lies on the fields; the bus comes in from the left and crosses, its long
    // morning shadow thrown along the road, dust off the back wheel; the farmer's face is at the second window; as the
    // bus passes, a flock lifts off the field and goes over
    const ry = Math.round(H * 0.72), SKY = SKIES.dawn;
    const hz = land(0, 0, ry, SKY); road(ry, 0); ctx.fillStyle = SKY.tint; ctx.fillRect(0, hz * u, W * u, (H - hz) * u);
    for (let i = 0; i < 9; i++) { const my = hz + 1 + i * 3, mx = ((i * 71 + lt * 5 * (1 + i % 3)) % (W + 120)) - 60, mw = 90 + (i * 37) % 70; R(mx, my, mw, 2, `rgba(248,240,230,${(0.34 - i * 0.025).toFixed(3)})`); R(mx - 12, my + 1, mw + 24, 1, 'rgba(248,240,230,0.12)'); }   // the mist, drifting: low and thick on the fields, thinner down the meadow
    if (chance(2) < 0.5) { const cx = -110 + lt / 5 * (W + 220); ctx.fillStyle = 'rgba(30,40,30,0.07)'; for (const [dx, w, y0, y1] of [[0, 90, hz - 4, ry], [14, 70, hz - 4, H], [-16, 60, hz + 6, ry + 6], [30, 50, hz, ry - 4], [8, 100, hz + 12, ry - 10]]) ctx.fillRect(Math.round(cx + dx) * u, y0 * u, w * u, (y1 - y0) * u); }   // Build 587: a cloud's shadow crossing the fields, some mornings: soft, ragged, built of overlapping bands
    const pot = chance(3) < 0.55, potT = 1.5 + chance(4) * 1.6, jolt = pot && lt >= potT && lt < potT + 0.16 ? 2 : 0;   // Build 587: a pothole, some mornings: a jolt and a burst of dust from both wheels
    const bxx = Math.round(-BW - 10 + (lt - 0.2) / 4.4 * (W + BW + 20)), by = ry - BH - 2 + (Math.floor(lt * 6) % 2) - jolt, floor = by + 46;
    R(bxx - 36, floor + 13, BW + 16, 4, 'rgba(20,15,10,0.14)');   // the long shadow of the low sun, thrown along the road
    bus(bxx, by, lt * 14);
    for (let i = 0; i < 5; i++) { const k = (lt * 1.6 + i * 0.2) % 1; disc(bxx + 18 - k * 28 - i * 3, ry + 3 - k * 6 - (i % 2), 1 + Math.round(k * 2), `rgba(214,204,186,${(0.45 * (1 - k)).toFixed(2)})`); }   // dust off the back wheel
    if (pot && lt >= potT && lt < potT + 0.8) { const k = (lt - potT) / 0.8; for (const wx of [30, BW - 56]) for (let i = 0; i < 4; i++) disc(bxx + wx - 6 - k * 22 - i * 4, ry + 2 - k * 9 - i, 2 + Math.round(k * 2), `rgba(214,204,186,${(0.5 * (1 - k)).toFixed(2)})`); }   // the pothole's dust
    // Build 600: the hare across the road is gone with the other animals (Cillian: they never looked right)
    const fl = chance(7) < 0.15 ? 0 : Math.max(0, Math.min(2, (bxx + BW - W * (0.35 + chance(8) * 0.3)) / 70));   // Build 587: the flock early or late, or not at all   // the flock: up off the field as the bus's nose passes the middle, away over the trees
    if (fl > 0) for (let b = 0; b < 6; b++) { const bx2 = W * 0.5 + b * 9 + fl * (30 + b * 6), by2 = hz + 6 - fl * (34 + b * 5) + Math.sin(lt * 7 + b) * 1.5; if (by2 > -10) img(birdSprite(Math.floor(lt * 8 + b) % 2), bx2, by2); }   // Build 586: real birds, the title's, not dashes
    if (lt >= 0.5 && lt < 2.2) caption = 'Two hours out, past the last of the houses.';   // Build 587: short, so it is gone before the hare
  } else if (S.key === 'bus') {   // 1 (Build 581): close on the farmer in their seat at first light, the country going by through the window
    // Cillian's calls: early morning; the opening close on the farmer and each shot wider than the last. The cabin is drawn
    // at twice the size, as if you sat across the aisle; the land outside stays at its own size, so through the glass it
    // is far. No standing up here: the farmer rides and looks out; stepping off comes at the stop
    const scroll = lt * 70, ry = Math.round(H * 0.88), SKY = SKIES.dawn, Z = 2;   // the road low, so the horizon and the dawn sit in the window
    const country = () => { const hz = land(scroll, 0, ry, SKY); road(ry, scroll * 1.6); ctx.fillStyle = SKY.tint; ctx.fillRect(0, hz * u, W * u, (H - hz) * u); };
    country();   // behind the cut-away
    ctx.save(); ctx.scale(Z, Z); ctx.translate(0, (Math.floor(lt * 6) % 2) * u);   // Build 582: the cabin sways with the road
    const bw = BW, bx = 10, floor = 81, ceil = floor - 38;
    R(bx - 1, ceil - 7, bw + 2, 7, TEAL_INK); R(bx, ceil - 6, bw, 6, TEAL); R(bx, ceil - 6, bw, 2, TEAL_HI); R(bx + 6, ceil - 8, bw - 12, 2, CREAM); R(bx + 6, ceil - 9, bw - 12, 1, TEAL_INK);   // the roof
    R(bx, ceil, bw, floor - ceil, '#e2d2ae'); R(bx, ceil, bw, 4, '#cdbb92'); R(bx, floor - 5, bw, 5, '#cdbb92');   // the far wall, in shade under the roof and along the skirting
    for (let i = 0; i < 6; i++) { const sx = bx + ((i * 53 - scroll * 1.1) % (bw + 30) + bw + 30) % (bw + 30) - 15, w = 5 + (i * 3) % 6; R(Math.max(bx, sx), ceil, Math.min(w, bx + bw - sx), floor - ceil, 'rgba(70,45,20,0.10)'); }   // Build 582: the shadows of the roadside trees sweeping across the wall
    const wins = [0, 1, 2].map(k => bx + winX(k));
    ctx.save(); ctx.beginPath(); for (const x of wins) ctx.rect(x * u, (ceil + 6) * u, 30 * u, 16 * u); ctx.rect((bx + bw - 26) * u, (ceil + 2) * u, 22 * u, 24 * u); ctx.clip(); ctx.scale(1 / Z, 1 / Z); country(); ctx.restore();   // the country through the glass, at its own size
    for (const x of wins) { R(x - 3, ceil + 23, 36, 1, '#c9b68d'); R(x - 3, ceil + 24, 36, 1, '#d6c49c'); R(x - 5, ceil + 4, 1, floor - ceil - 9, '#d4c39c'); }   // Build 595: the shade under each sill, the panel seams of the wall
    R(bx, floor + 1, bw, 1, '#4f4030'); for (let x = bx + 7; x < bx + bw; x += 19) R(x, floor, 1, 4, '#4a3b2c');   // Build 595: the floor in planks
    for (const x of wins) { R(x - 1, ceil + 5, 32, 1, TEAL_INK); R(x - 1, ceil + 22, 32, 1, TEAL_INK); R(x - 1, ceil + 5, 1, 18, TEAL_INK); R(x + 30, ceil + 5, 1, 18, TEAL_INK); R(x - 3, ceil + 4, 3, 19, '#b8344a'); R(x - 3, ceil + 4, 1, 19, '#d4566a'); R(x + 30, ceil + 4, 3, 19, '#b8344a'); R(x + 30, ceil + 4, 1, 19, '#d4566a'); R(x, ceil + 6, 30, 1, 'rgba(255,255,255,0.35)'); }   // the frames, a glint along the top of the glass
    R(bx, floor, bw, 4, '#5a4a3a'); R(bx - 1, floor + 4, bw + 2, 7, TEAL_INK); R(bx, floor + 4, bw, 6, TEAL_LO); R(bx, floor + 4, bw, 1, TEAL_HI);     // the floor and the body below it
    for (const wx of [bx + 30, bx + bw - 56]) wheel(wx, floor + 11, lt * 9);
    R(bx - 4, ceil - 7, 4, floor - ceil + 18, TEAL_INK); R(bx - 3, ceil - 6, 3, floor - ceil + 16, TEAL_LO); R(bx + bw, ceil - 7, 4, floor - ceil + 18, TEAL_INK); R(bx + bw, ceil - 6, 3, floor - ceil + 16, TEAL_LO);   // the ends, cut through
    const front = bx + bw - 28, dx = front + 6;
    R(front - 2, ceil, 2, floor - ceil, '#2f6f6a');   // the cab's divider
    const seatBack = sx => { R(sx - 12, floor - 20, 3, 16, '#2f6f6a'); R(sx - 12, floor - 20, 3, 1, '#5fb0aa'); };
    const seatBase = sx => { R(sx - 11, floor - 8, 13, 4, '#3f8f8a'); R(sx - 11, floor - 8, 13, 1, '#5fb0aa'); R(sx - 9, floor - 4, 1, 4, '#3b2314'); R(sx, floor - 4, 1, 4, '#3b2314'); };
    const seats = []; for (let x = bx + 26; x < front - 18; x += 26) seats.push(x);
    const seatX = seats[1], clipTop = f => { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W * u, (floor - 6) * u); ctx.clip(); f(); ctx.restore(); };   // the second seat from the back: the window behind it is the picture
    // Build 582: the cab put together: the driver's seat with its back, the driver on it, the wheel a ring at their hands on a
    // column from the dash, and the dash in front of their knees
    R(dx - 7, floor - 22, 4, 18, '#3a3a40'); R(dx - 7, floor - 22, 4, 1, '#5c5c66'); R(dx - 7, floor - 4, 1, 4, '#2a2a2e');   // the seat's back and its post
    clipTop(() => img(villagerSprite(2, 'right', 0), dx - 2, floor - PH - 3));   // the driver
    R(dx - 8, floor - 8, 13, 4, '#4a4a52'); R(dx - 8, floor - 8, 13, 1, '#5c5c66');   // the seat under them
    R(dx + 13, floor - 14, 3, 8, '#3a3a40'); R(dx + 12, floor - 6, 12, 6, '#3a3a40'); R(dx + 12, floor - 6, 12, 1, '#5c5c66'); R(dx + 14, floor - 5, 2, 1, '#f6c453'); R(dx + 17, floor - 5, 2, 1, '#c8553d');   // the column, the dash with its lamps
    disc(dx + 13, floor - 14, 3, '#2a2a2e'); disc(dx + 13, floor - 14, 1, '#e2d2ae'); R(dx + 10, floor - 16, 2, 2, '#f1c7a1'); R(dx + 10, floor - 13, 2, 2, '#f1c7a1');   // the wheel, a ring you see through, their hands on it (595: smaller, not a tyre)
    for (const sx of seats) if (sx !== seatX) { seatBack(sx); seatBase(sx); }
    seatBack(seatX);
    const free = seats.filter(x => x !== seatX).sort((a, b) => Math.abs(a - seatX) - Math.abs(b - seatX)), mates = crew.map((_, i) => free[i] ?? null);   // Build 341: friends in the seats near you; one more stands at the back
    mates.forEach((sx, i) => { if (sx == null) { img(mate(i, 'right', 0), bx + 5, floor - PH); suitcase(R, bx + 15, floor - 10); return; } clipTop(() => img(mate(i, 'right', 0), sx - 8, floor - PH - 3)); seatBase(sx); shade(sx + 9, floor, 10); suitcase(R, sx + 4, floor - 8); });
    // Build 582: what happens: they look out at the country; then they turn and take the letter out and read it again;
    // then put it away and look out once more
    const r0 = 2 + chance(1) * 0.8, reading = lt >= r0 && lt < r0 + 2.4, turning = (lt >= r0 - 0.2 && lt < r0) || (lt >= r0 + 2.4 && lt < r0 + 2.6), fdir = turning ? 'right' : reading ? 'down' : 'up', fy = floor - PH - 3;   // Build 587: when the letter comes out varies
    clipTop(() => img(fig(fdir, 0, reading ? 'hold' : 'idle'), seatX - 8, fy));
    if (reading) { const skin = lookPalette(look ?? playerLook()).skin; R(seatX - 4, fy + 12, 8, 4, '#f5e6c3'); R(seatX - 4, fy + 12, 8, 1, '#fbf0d6'); R(seatX - 3, fy + 13, 5, 1, '#8a7a5a'); R(seatX - 3, fy + 14, 4, 1, '#8a7a5a'); R(seatX - 4, fy + 15, 8, 1, '#d9cba8'); R(seatX - 4, fy + 14, 1, 2, skin); R(seatX + 3, fy + 14, 1, 2, skin); }   // Build 583: the letter held: its bottom row on the hands, the thumbs over its corners
    seatBase(seatX); shade(seatX + 9, floor, 10); suitcase(R, seatX + 4, floor - 8);   // at their feet (595: its shadow)
    if (lt >= 0.6 && lt < 2.2) caption = 'The first bus out, before the town was up.'; else if (reading) caption = 'The letter again, read a dozen times since it came.';
    ctx.fillStyle = 'rgba(255,176,112,0.10)'; ctx.fillRect(bx * u, ceil * u, bw * u, (floor - ceil) * u);   // first light in the cabin
    ctx.restore();
  } else if (S.key === 'stop') {   // 3: the stop: the bus pulls away; a trail opens into the forest, signposted to the farm
    const ry = Math.round(H * 0.74), px = Math.round(W * 0.66);
    const SKY = SKIES.dawn; ctx.drawImage(skyImage(SKY.bands, W, ry), 0, 0, W * u, ry * u); for (const [k, a] of [[1.9, 0.12], [1.45, 0.2]]) disc(SKY.orbX * W, SKY.orbY, Math.round(SKY.orbR * k), `rgba(255,236,190,${a})`); disc(SKY.orbX * W, SKY.orbY, SKY.orbR, SKY.orb);   // Build 581: first light, the sun low over the wood
    // Build 578: the wood and the lane. Three rows of trees, the far ones hazier and higher; the far row runs over the
    // lane so it goes in under the canopy; the wood's shade behind the trunks so no sky shows through; the lane a dirt
    // track with wheel ruts and verges, darkening as it goes in; two whole trees at its mouth (Build 592: the grass strip
    // between the ruts went, Cillian: a green streak down the path)
    const gap = row => [0, 20, 24][row], tree = (row, x, i) => { const sw = Math.round(Math.sin(t * 1.3 + i * 0.7) * (row + 1) * 0.4), tr = treeSprite((i * 5 + row) % 3, 0); img(row === 2 ? tr : shaded(tr, row ? 'rgba(170,200,220,0.22)' : 'rgba(170,200,220,0.45)'), x + sw + (i * 3) % 4 - 1, ry - 60 + row * 15 + (i * 7) % 3, 20, 32, !!((i * 3 + row) & 1)); };
    for (let y = ry - 44; y < ry; y++) R(0, y, W, 1, y % 3 ? '#2a452c' : '#2f4d31');   // the shade inside the wood, behind every row
    for (let x = -20, i = 0; x < W + 20; x += 11, i++) tree(0, x, i);
    const LANE = ['#6e5538', '#8a6a46', '#a27d50', '#b48a5a'], RUT = ['#5c4730', '#74583a', '#8a6a42', '#9c7347'], hs = (x, y) => (Math.abs(Math.sin(x * 12.9898 + y * 78.233)) * 43758.5453) % 1;
    for (let y = ry - 36; y < ry; y++) {   // from just under the far canopy to the road
      const k = (y - (ry - 36)) / 36, w = Math.round(6 + k * 30), c0 = Math.round(px + Math.sin(k * 3) * 3 * (1 - k)), x0 = c0 - (w >> 1), b = Math.min(3, Math.floor(k * 4)), f = k * 4 - b;
      for (let x = x0; x < x0 + w; x++) R(x, y, 1, 1, b < 3 && hs(x, y) < f ? LANE[b + 1] : LANE[b]);   // the track, dithered from shade to sun (595: by a hash per pixel, so no steps)
      R(x0 - 2, y, 2, 1, k < 0.4 ? '#3d6a36' : '#4e7f3c'); R(x0 + w, y, 2, 1, k < 0.4 ? '#3d6a36' : '#4e7f3c');   // the verges
      if (k > 0.3) { const rut = Math.round(w * 0.27), rw = k > 0.7 ? 2 : 1; R(c0 - rut - rw + 1, y, rw, 1, RUT[b]); R(c0 + rut, y, rw, 1, RUT[b]); if (k > 0.5 && b < 3) R(c0 - rut + rw, y, 1, 1, LANE[b + 1]); }   // two wheel ruts, converging, wider as they come near, the worn crown between them a shade lighter
      if ((y * 7) % 5 === 0) R(x0 + ((y * 13) % w), y, 1, 1, RUT[b]);   // the odd stone
    }
    for (let row = 1; row < 3; row++) for (let x = -20 + row * 7, i = 0; x < W + 20; x += 11, i++) if (Math.abs(x + 10 - px) >= gap(row)) tree(row, x, i + row * 31);
    for (let x = 3, i = 0; x < W; x += 17 + (i * 5) % 7, i++) if (Math.abs(x + 4 - px) > 22) { R(x, ry - 6, 7, 6, i % 2 ? '#3a6a36' : '#447a3c'); R(x + 1, ry - 7, 5, 1, '#528a44'); R(x + 2, ry - 5, 2, 2, '#2e5a2c'); }   // undergrowth at the trunks' feet
    for (const [dx, dy, v, fl] of [[-38, -42, 0, true], [10, -44, 2, false]]) { const sw = Math.round(Math.sin(t * 1.1 + dx) * 0.6); shade(px + dx + 14, ry + dy + 44, 16); img(treeSprite(v, 0), px + dx + sw, ry + dy, 28, 45, fl); }   // two whole trees at the lane's mouth, bigger for being nearer
    shade(px + 23, ry, 6); R(px + 22, ry - 18, 2, 18, '#5a3a1e'); R(px + 14, ry - 22, 20, 7, '#8c5a2b'); R(px + 14, ry - 22, 20, 1, '#b07a3e'); drawText(ctx, 'FARM', (px + 16) * u, (ry - 21) * u, '#f5e6c3', u, null); R(px + 31, ry - 20, 2, 3, '#f5e6c3');   // the signpost
    road(ry, 0); R(px - 19, ry, 38, 2, '#a89470'); R(px - 15, ry + 2, 30, 1, '#8f8470');   // Build 578: the lane's dirt spills onto the road's edge
    shade(Math.round(W * 0.39) + 1, ry, 6); R(W * 0.39, ry - 30, 2, 30, '#5c6273'); disc(W * 0.39 + 1, ry - 32, 5, '#c8553d'); disc(W * 0.39 + 1, ry - 32, 3, '#f5e6c3'); R(W * 0.39 - 1, ry - 33, 5, 2, '#3b2314');   // the stop's sign, just past the door (Build 589)
    // Build 588: what happens: the bus pulls up with its door at the sign; the door folds open; the farmer steps down with
    // the case, then each friend in turn; a thank-you to the door; the door closes and the bus goes, past the lane and
    // away; the ones left look after it, then turn to the lane. From outside only the glass shows, nobody behind it
    const BX = Math.round(W * 0.34 - 110), nOff = 1 + crew.length, offAt = k => 1.4 + k * 0.8, lastOff = offAt(nOff - 1) + 0.6, shutT = lastOff + 0.5, goT = shutT + 0.4;
    const pull = Math.min(1, lt / 0.9), go = Math.max(0, lt - goT), bxx = lt < 0.9 ? BX - 140 * (1 - pull) * (1 - pull) : BX + go * go * 26;
    const door = lt < 0.9 ? 0 : lt < 1.3 ? (lt - 0.9) / 0.4 : lt < shutT ? 1 : lt < shutT + 0.3 ? 1 - (lt - shutT) / 0.3 : 0;
    const by = ry - BH - 2 + (lt < 0.9 || go > 0 ? Math.floor(lt * 6) % 2 : 0), floor = by + 46, doorX = BX + BW - 40;
    if (bxx < W + 10) bus(Math.round(bxx), by, lt < 0.9 ? lt * 9 : go * 12, door);
    const fx = Math.round(W * 0.5), standX = k => fx + 22 * k;   // Build 589: off the step and right, past the nose: you and then the friends line up on clear road toward the lane, and the bus leaves behind you
    const person = (k, dir, frame, pose) => k === 0 ? fig(dir, frame, pose) : mate(k - 1, dir, frame);
    for (let k = nOff - 1; k >= 0; k--) {   // the ones further down the row first, so the nearer stand in front
      const a = offAt(k), s0 = lt - a;
      if (s0 < 0) { if (door >= 1 && lt >= a - 0.6) { ctx.save(); ctx.beginPath(); ctx.rect(doorX * u, (floor - 34) * u, 12 * u, 34 * u); ctx.clip(); img(person(k, 'down', 0, 'hold'), doorX - 2, floor - PH); ctx.restore(); } continue; }   // in the doorway, waiting their turn
      if (s0 < 0.5) { const q = s0 / 0.5; carry(person(k, 'right', Math.floor(lt * 8) % 4, 'hold'), doorX - 2 + q * 4, Math.round(floor - PH + q * (ry - floor + 2)), 'right'); continue; }   // down the step, the case in hand
      const walk = Math.max(0, Math.min(1, (s0 - 0.5) / 0.9)), tx = standX(k), x = Math.round(doorX - 8 + walk * (tx - (doorX - 8))), bus_gone = bxx > W + 10;
      const dir = walk < 1 ? (tx < doorX - 8 ? 'left' : 'right') : go > 0 && !bus_gone ? 'right' : bus_gone && lt > goT + 2.6 ? 'up' : 'right';
      carry(person(k, dir, walk < 1 ? Math.floor(lt * 8) % 4 : 0, 'hold'), x, ry - PH + 2, dir);
      if (k === 0 && s0 >= 0.6 && s0 < 1.8) bubble(x + 4, ry - PH - 10, 'THANK YOU!');
    }
    if (go > 0 && go < 1.6) for (let i = 0; i < 6; i++) disc(bxx - 4 - i * 4, ry - 3 - (i % 2) * 2, 2 + (i % 2), `rgba(220,210,190,${(0.6 - go * 0.35).toFixed(2)})`);
    ctx.fillStyle = SKY.tint; ctx.fillRect(0, (ry - 62) * u, W * u, (H - ry + 62) * u);   // Build 581: the morning's warmth over the wood and the road
  } else {   // 4: the forest walk: the wind in the trees, leaves coming down, birds going over
    const scroll = lt * 26, gy = Math.round(H * 0.68), wind = Math.sin(t * 0.9) * 0.5 + Math.sin(t * 2.3) * 0.25;   // Build 591: the ground line higher, so the floor has room
    for (let i = 0; i < 5; i++) R(0, Math.round(i * gy / 5), W, Math.round(gy / 5) + 1, ['#1b3a22', '#20452a', '#275332', '#2f5f3a', '#386b42'][i]);   // Build 590: deeper in the wood
    const thin = Math.max(0, Math.min(1, (lt - 4.5) / 3.5));   // Build 590: the wood thins toward the end: light from the right, growing
    for (let i = 0; i < 220; i++) { const sx = ((i * 61 - scroll * 0.15) % (W + 10) + W + 10) % (W + 10) - 5, sy = (i * 37) % gy; R(sx, sy, 2, i % 3 ? 1 : 2, i % 5 < 2 ? '#163020' : i % 5 < 4 ? `rgba(90,150,90,${sy > gy * 0.6 ? 0.18 : 0.1})` : '#2f6a3c'); }   // Build 595: the far canopy mottled, dark and light leaves, so the bands are not slabs
    for (let x = -10, i = 0; x < W + 30; x += 7 + (i * 5) % 7, i++) { const sx = ((x - scroll * 0.25) % (W + 40) + W + 40) % (W + 40) - 20, tw = 2 + (i * 3) % 4, c = ['#1c3620', '#213e25', '#27472b', '#1a3220'][i % 4]; R(sx, 0, tw, gy, c); if (tw > 2) R(sx, 0, 1, gy, '#2d5032'); if (tw > 2) R(sx + tw - 1, 0, 1, gy, '#142a18'); for (let yy = (i * 7) % 13; yy < gy; yy += 11 + (i % 3) * 5) R(sx, yy, tw, 1, 'rgba(0,0,0,0.16)'); if (i % 3 === 0) { R(sx - 3, 20 + (i * 11) % 40, 4, 1, c); R(sx + tw - 1, 36 + (i * 17) % 40, 4, 1, c); } }   // Build 576: trunks of different girth, a lit edge, the odd branch
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const x0 = ((i * 97 - scroll * 0.3) % (W + 80) + W + 80) % (W + 80) - 40; ctx.fillStyle = `rgba(255,240,180,${(0.05 + 0.02 * Math.sin(t * 0.7 + i)).toFixed(3)})`; ctx.beginPath(); ctx.moveTo(x0 * u, 0); ctx.lineTo((x0 + 14) * u, 0); ctx.lineTo((x0 + 44) * u, gy * u); ctx.lineTo((x0 + 30) * u, gy * u); ctx.fill(); } ctx.restore();
    const nearTree = (sx, i, k, dark, base = gy) => {   // Build 596: base: the ground line this row stands on   // Build 576: a tree at scale k, its crown leaning with the wind, the back row darker and smaller
      const lean = Math.round(wind * 2 + Math.sin(t * 1.7 + i) * 0.8), tr0 = treeSprite((i * 7) % 3, 0), tr = dark ? shaded(shaded(treeSprite((i * 5) % 3, 0), 'rgba(20,40,24,0.3)'), 'rgba(150,180,170,0.2)') : i % 4 === 1 ? shaded(tr0, 'rgba(255,230,160,0.12)') : i % 4 === 3 ? shaded(tr0, 'rgba(10,30,20,0.14)') : tr0, h = Math.round(32 * k), w = Math.round(20 * k);   // 595: crowns of more than one tint
      ctx.drawImage(tr, 0, 20, 20, 12, Math.round(sx) * u, (base - h + Math.round(20 * k)) * u, w * u, Math.round(12 * k) * u);
      { const tx0 = Math.round(sx + 7 * k), tw2 = Math.round(6 * k), ty0 = base - Math.round(12 * k); for (let yy = (i * 5) % 4; yy < Math.round(12 * k); yy += 3 + (i % 2)) R(tx0 + ((yy * 7 + i) % 3), ty0 + yy, Math.max(2, Math.round(tw2 * 0.5)), 1, 'rgba(0,0,0,0.16)'); if (!dark) R(tx0, ty0, 1, Math.round(12 * k), 'rgba(255,240,200,0.14)'); }   // Build 595: bark across the trunk, a lit edge on the near ones
      ctx.drawImage(tr, 0, 0, 20, 20, Math.round(sx + lean) * u, (base - h) * u, w * u, Math.round(20 * k) * u);
    };
    // Build 596: depth (Cillian: the layering looked flat, every tree on one line). The floor steps back in three ground
    // lines: the far trunks end at a dark floor fourteen rows above the path's bank, the back row of trees stands eight rows
    // up on it, hazed blue-grey, with mist lying between it and the near row, which stands on the moss by the path
    R(0, gy - 14, W, 14, '#2a4426'); for (let i = 0; i < 60; i++) { const sx = ((i * 43 - scroll * 0.45) % (W + 10) + W + 10) % (W + 10) - 5; R(sx, gy - 13 + (i * 7) % 12, 1 + (i & 1), 1, i % 3 ? '#345230' : '#223a20'); }   // the floor behind
    for (let x = -30, i = 0; x < W + 40; x += 22 + (i * 7) % 9, i++) nearTree(((x - scroll * 0.45) % (W + 60) + W + 60) % (W + 60) - 30, i + 50, 1.6, true, gy - 8);   // a row behind, smaller, in shade and haze, further up the floor
    for (let i = 0; i < 3; i++) { const my = gy - 9 + i * 3, mx = ((i * 131 - scroll * 0.5 + lt * 2) % (W + 160)) - 80; R(mx, my, 140 + (i * 53) % 60, 2, `rgba(200,215,200,${(0.14 - i * 0.03).toFixed(2)})`); }   // mist between the rows
    for (let x = -30, i = 0; x < W + 40; x += 26 + (i * 5) % 10, i++) nearTree(((x - scroll * 0.6) % (W + 60) + W + 60) % (W + 60) - 30, i, i % 3 === 1 ? 2.4 : 2, false);   // the near trees, two sizes
    // Build 591: the floor of the wood (Cillian: the ground looked wrong): moss, a dirt path with uneven edges that the farmer
    // walks along, stones and fallen leaves on it, roots and tufts at each near trunk's foot; it scrolls with the near trees
    const fs0 = scroll * 0.6;
    R(0, gy, W, H - gy, '#3e5a2f');
    for (let x = 0; x < W; x++) { const wx = x + fs0, top = gy + 3 + Math.round(Math.sin(wx * 0.11) * 1.5 + Math.sin(wx * 0.037) * 1.5), bot = gy + 15 + Math.round(Math.sin(wx * 0.09 + 2) * 2 + Math.sin(wx * 0.021) * 2); R(x, top, 1, bot - top, '#6a5338'); R(x, top, 1, 1, '#4f3d28'); R(x, bot - 1, 1, 1, '#54422b'); R(x, top + 4, 1, bot - top - 8, '#76603f'); }
    for (let i = 0; i < 40; i++) { const sx = ((i * 53 - fs0) % (W + 10) + W + 10) % (W + 10) - 5, sy = gy + 4 + (i * 29) % 10; R(sx, sy, 1 + (i % 3 === 0 ? 1 : 0), 1, i % 4 === 0 ? '#8a7350' : i % 4 === 1 ? '#5a4630' : i % 4 === 2 ? '#b8622a' : '#d9a23a'); }   // stones and leaves on the path
    for (let i = 0; i < 24; i++) { const sx = ((i * 71 - fs0) % (W + 10) + W + 10) % (W + 10) - 5, sy = gy + 17 + (i * 37) % Math.max(1, H - gy - 18); R(sx, sy, 2, 1, i % 3 ? '#c8752e' : '#e0b040'); }   // leaves on the moss
    for (let x = -30, i = 0; x < W + 40; x += 26 + (i * 5) % 10, i++) { const sx = Math.round(((x - scroll * 0.6) % (W + 60) + W + 60) % (W + 60) - 30), k = i % 3 === 1 ? 2.4 : 2, cx = sx + Math.round(10 * k); R(cx - Math.round(5 * k), gy, Math.round(10 * k), 2, '#4a3a26'); R(cx - Math.round(6 * k), gy + 1, 3, 1, '#3a2c1c'); R(cx + Math.round(3 * k), gy + 1, 3, 1, '#3a2c1c'); for (const [dx, h] of [[-7, 3], [-4, 2], [4, 3], [7, 2]]) R(cx + Math.round(dx * k / 2), gy - h + 1, 1, h, '#5f8a42'); }   // roots and tufts at each near trunk's foot
    for (let i = 0; i < 14; i++) { const k = (t * 0.25 + i * 0.137) % 1, lx = ((i * 53 + k * 60 + wind * 30 - scroll * 0.5) % W + W) % W, ly = k * gy; R(lx, ly, 2, 1, ['#d9822b', '#e6b13a', '#6faa4f', '#b8452e'][i % 4]); }   // leaves coming down
    const bt = (t * 0.6) % 3; if (bt < 1.6) for (let b = 0; b < 3; b++) { const bx2 = -10 + bt / 1.6 * (W + 20) - b * 9, by2 = 14 + b * 5 + Math.sin(t * 6 + b) * 2, wing = Math.floor(t * 8 + b) % 2; R(bx2, by2, 3, 1, '#2a2a2a'); R(bx2 - (wing ? 2 : 1), by2 - (wing ? 1 : -1), 2, 1, '#2a2a2a'); R(bx2 + 3, by2 - (wing ? 1 : -1), 2, 1, '#2a2a2a'); }   // birds going over
    // Build 600: the deer and the rushing hare and fox are pulled (Cillian: three rounds of redrawing and they never
    // looked right; animals come back only from a reference he likes, transcribed, if at all)
    for (let i = 0; i < 4; i++) { const my = gy - 1 + i * 3, mx = ((i * 97 - scroll * 0.6 + lt * 3) % (W + 120)) - 60; R(mx, my, 100 + (i * 41) % 60, 2, `rgba(220,228,215,${(0.16 - i * 0.03).toFixed(2)})`); }   // Build 590: mist on the floor of the wood
    // Build 590: what happens: they walk; at three seconds the farmer stops, sets the case down and gets their breath, then
    // picks it up and goes on; the friends stop behind. The wood thins and the light grows from the right; then the farm
    const rest = lt >= 3 && lt < 4.6, walking = !rest, fx = Math.round(W * 0.42), frame = walking ? Math.floor(lt * 7) % 4 : 0, py = gy + 9 - PH + 1;   // Build 591: on the path, not on its far edge
    crew.forEach((_, i) => { const mx = fx - 22 * (i + 1), mf = walking ? Math.floor(lt * 7 + i + 1) % 4 : 0; carry(mate(i, 'right', mf, 'hold'), mx, py, 'right'); });   // Build 341: friends walking in behind
    if (rest) { shade(fx + 8, py + PH); suitcase(R, fx + 12, py + 14); img(fig('right', 0, lt < 4.2 ? 'bow1' : 'idle'), fx, py); } else carry(fig('right', frame, 'hold'), fx, py, 'right');
    if (lt >= 0.8 && lt < 2.8) caption = 'The letter said an hour\'s walk. It did not say uphill.'; else if (lt >= 5.6 && lt < 7.6) caption = 'And then the trees thinned.';
    // Build 592: the grass in front, built the way the grass tutorials build it (Cillian: the grass still isn't good): a
    // mass with an uneven top first, then blades of different heights and leans drawn into it and above it, then light on
    // a few tips and shade at the roots. Nothing stands alone on a flat floor; the moss gets flecks and short grass too
    const gs = scroll * 1.4, gTop = gy + 20;
    for (let i = 0; i < 70; i++) { const sx = ((i * 41 - fs0) % (W + 10) + W + 10) % (W + 10) - 5, below = i % 5 < 3, sy = below ? gy + 15 + (i * 7) % 5 : gy + (i * 7) % 3; R(sx, sy, 1 + (i & 1), 1, i % 3 ? '#4b6b36' : '#34502a'); if (below && i % 4 === 0) R(sx, sy - 2, 1, 2, '#4b7a3a'); }   // flecks and short grass on the moss
    for (let x = 0; x < W; x++) { const wx = x + gs, h = 3 + Math.round(Math.sin(wx * 0.23) * 1.5 + Math.sin(wx * 0.071 + 1) * 2 + Math.sin(wx * 0.013) * 1.5); R(x, gTop - h, 1, H - gTop + h, '#2a4a27'); }   // the mass, its top uneven
    R(0, gTop + 7, W, H - gTop - 7, '#213d21');   // shade at the roots
    const blade = (sx, h, lean, base, c, tip) => { for (let r = 0; r < h; r++) R(sx + Math.round(lean * r / h), base - r, 1, 1, r < 3 ? '#213d21' : c); if (tip) R(sx + Math.round(lean), base - h, 1, 2, tip); };   // a diagonal stroke, dark at the root
    // Build 593: the whole bank is blades (Cillian: not one colour): rows of them down to the bottom of the frame, each row
    // nearer, a little taller and scrolling a little faster, the front row of each in the light over the back row in shade
    for (let row = 0, rb = gTop + 8; rb - 12 < H; row++, rb += 6) for (let pass = 0; pass < 2; pass++) { const gsr = gs * (1 + row * 0.08), sc = 1 + row * 0.12; for (let wx = Math.floor(gsr) - 6 + pass; wx < gsr + W + 8; wx += pass ? 2 : 1) { const j = wx * 7 + pass * 101 + row * 37; if ((j * 13 & 7) < pass + 1) continue; const h = Math.round(((pass ? 4 : 3) + Math.abs(wx * 7919 + pass * 31 + row * 17) % 7 + Math.round(Math.sin(wx * 0.37 + row) * 1.5 + Math.sin(wx * 0.11 + pass) * 1.5 + 1.5)) * sc), lean = ((j * 3 & 3) - 1.5) * 1.6, sway = h > 8 ? Math.round(wind + Math.sin(t * 2 + wx)) : 0;
      blade(Math.round(wx - gsr) + (h > 8 ? sway : 0), h, lean, rb + (j & 3), pass ? ((j * 7 & 3) ? '#447a38' : '#528a40') : (row & 1 ? '#2a5228' : '#2f5a2c'), pass && (j * 5 & 7) > 5 && lean > 0 ? '#7cae52' : null); } }   // the blades in two passes per row: a dense back row in shade, then a front row in the light, each its own height and lean; lit tips on the ones leaning to the light
    if (thin > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { ctx.fillStyle = `rgba(255,220,150,${(thin * 0.07).toFixed(3)})`; ctx.fillRect(Math.round(W * (0.45 + i * 0.09)) * u, 0, W * u, H * u); } ctx.restore(); }   // Build 590: the end of the wood, light growing from the right in steps
  }
  ctx.restore();
  const lb = Math.round(vh * 0.1); ctx.fillStyle = '#08060e'; ctx.fillRect(0, 0, vw, lb); ctx.fillRect(0, vh - lb, vw, lb);   // letterbox bars
  // a dip to black between shots
  const edge = Math.min(lt, S.d - lt), a = edge < 0.45 ? 1 - edge / 0.45 : 0;
  if (a > 0 && !(S.key === SHOTS[0].key && lt < 0.45 && t > 0.45)) { ctx.fillStyle = `rgba(8,6,14,${a.toFixed(3)})`; ctx.fillRect(0, 0, vw, vh); }
  return caption;
}

// The deed in close-up (Build 125: read at the farm's edge, not in the forest). k: 0..1 how far it has come up.
export function drawDeed(ctx, vw, vh, k, name = 'farmer') {
  const u = CONFIG.scale, W = Math.ceil(vw / u), H = Math.ceil(vh / u);
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x) * u, Math.round(y) * u, Math.max(1, Math.round(w)) * u, Math.max(1, Math.round(h)) * u); };
  const disc = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); R(cx - w, cy + y, 2 * w + 1, 1, c); } };
  const dw = 150, dh = 92, dx = Math.round((W - dw) / 2), dy = Math.round(H * 0.12 + (1 - k) * 40);
  ctx.globalAlpha = k; R(dx + 3, dy + 3, dw, dh, 'rgba(0,0,0,0.35)'); R(dx, dy, dw, dh, '#e9d6a8'); R(dx + 2, dy + 2, dw - 4, dh - 4, '#f5e6c3'); R(dx + 4, dy + 4, dw - 8, 1, '#c9a86c'); R(dx + 4, dy + dh - 5, dw - 8, 1, '#c9a86c');
  const center = (txt, y, sc, c) => { const tw = textWidth(txt, 1) * sc; drawText(ctx, txt, Math.round((dx + (dw - tw) / 2)) * u, (dy + y) * u, c, sc * u, null); };
  center('DEED OF LAND', 10, 2, '#5a3a1e');
  center(`AWARDED TO ${String(name).toUpperCase().slice(0, 14)}`, 32, 1, '#3b2314');
  center('ONE PLOT, WITH HOUSE AND WELL', 44, 1, '#3b2314');
  center('HARVEST FAIR RAFFLE  FIRST PRIZE', 56, 1, '#8a6a44');
  disc(dx + dw - 20, dy + dh - 18, 8, '#c8553d'); disc(dx + dw - 20, dy + dh - 18, 5, '#a0412f'); R(dx + 14, dy + dh - 16, 40, 1, '#8a6a44');
  for (let x = 0; x < 34; x++) { const y = Math.round(Math.sin(x * 0.55) * 2 + Math.sin(x * 1.7) * 1.2 - (x < 6 ? (6 - x) * 0.6 : 0)); R(dx + 17 + x, dy + dh - 21 + y, 1, 1, '#2a2a6a'); if (x % 9 === 4) R(dx + 17 + x, dy + dh - 23 + y, 1, 3, '#2a2a6a'); }   // the secretary's signature, in ink
  const tw = textWidth('FAIR SECRETARY', 1); drawText(ctx, 'FAIR SECRETARY', (dx + 14 + Math.round((40 - tw) / 2)) * u, (dy + dh - 13) * u, '#8a6a44', u, null);
  ctx.globalAlpha = 1;
}

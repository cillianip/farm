// The kitchen's art (Build 242): quarry-tile floor, the iron range with its copper pot, jam jars under your label, the
// dispatch crate and the grocer's van. 1 unit = 1 pixel, cached by what they show.
import { CONFIG } from '../config.js';   /* Build 834 */
import { cakeBoxIcon, cakeTones } from './cakeart.js';   /* Build 835 */
import { wheelIcon, wheelTones, cshelfSprite } from './cave.js';   // Build 436
import { pixelDrawer, makeCanvas, hsl, ownOutline, LABEL } from './palette.js';   /* 603: the label shared; 605: the shadows gone */
import { drawText, textWidth } from './font.js';
import { roadSignSprite } from './sprites.js';
import { produceSprite } from './crops.js';
import { insideOf } from '../kitchen.js';   // Build 273
import { wheelLookOf } from '../cave.js';   // Build 551

const cache = new Map();
function sprite(key, w, h, draw, outline = null) {
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); if (outline === 'own') ownOutline(ctx, w, h); cache.set(key, c); return c;   /* Build 569 */
}
// the jam's colour: the crop's own, deeper and glossier
export const jamColour = (hsl3, d = 0) => { const [h, s, l] = hsl3 || [350, 0.6, 0.4]; return hsl(h, Math.min(1, s * 1.05 + 0.05), Math.max(0.12, Math.min(0.46, l * 0.62 + d))); };

// Quarry tiles, four to a floor tile, each a slightly different fired red; `v` varies them tile to tile
export function kfloorTile(v = 0) {
  return sprite('kfloor' + (v % 4), 16, 16, P => {
    const fired = ['#c46a43', '#bb6240', '#c9734b', '#b55d3b'], hi = '#d88a5f', lo = '#9a4f33', grout = '#7d4c33';
    P.rect(0, 0, 16, 16, grout);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const x = i * 8, y = j * 8, c = fired[(v + i * 2 + j * 3) % 4];
      P.rect(x, y, 7, 7, c); P.rect(x, y, 7, 1, hi); P.rect(x, y, 1, 7, hi); P.rect(x + 6, y + 1, 1, 6, lo); P.rect(x + 1, y + 6, 6, 1, lo);
      if ((v + i + j) % 3 === 0) P.px(x + 3, y + 3, lo);   // a fleck in the clay
    }
  });
}
// The range (16×26): a stove pipe up the back, the hob with the copper pot (what is in it shows at the rim), the oven
// door whose window glows with the heat, brass rail and knobs. heat 0..3; fill: [h,s,l] of the pot, or null; burnt
export function stoveSprite(heat = 0, fill = null, burnt = false) {
  return sprite(`stove${heat}:${fill ? fill.map(v => Math.round(v * 100)).join(',') : '-'}:${burnt ? 1 : 0}`, 16, 26, P => {
    const iron = '#2c2c33', ironHi = '#4a4a55', ironLo = '#18181d', brass = '#c9a227', brassHi = '#f0d470';
    P.rect(11, 0, 3, 10, '#3a3a42'); P.rect(11, 0, 1, 10, '#5a5a66'); P.rect(10, 0, 5, 1, '#5a5a66');   // the stove pipe
    P.rect(1, 11, 14, 14, iron); P.rect(1, 11, 14, 1, ironHi); P.rect(1, 11, 1, 14, ironHi); P.rect(14, 12, 1, 13, ironLo); P.rect(1, 24, 14, 1, ironLo);   // the body
    P.rect(0, 10, 16, 2, '#3c3c45'); P.rect(0, 10, 16, 1, '#5e5e6a');   // the hob plate
    P.rect(1, 13, 14, 1, brass); P.px(2, 13, brassHi); P.px(8, 13, brassHi);   // the rail
    for (const [k, x] of [[1, 4], [2, 8], [3, 12]]) P.px(x, 15, heat >= k ? '#f0a040' : brass);   // knobs: lit up to the heat
    const glow = ['#141418', '#6a2a14', '#c4501a', '#f08a2a'][heat];
    P.rect(3, 17, 10, 6, '#1e1e24'); P.rect(3, 17, 10, 1, ironHi); P.rect(5, 19, 6, 2, glow); if (heat) P.px(7, 19, heat >= 2 ? '#ffd27a' : '#c4501a');   // the oven door and its window
    P.rect(2, 25, 2, 1, ironLo); P.rect(12, 25, 2, 1, ironLo);   // feet
    // the pot: copper, two handles; the rim shows what is in it
    const cu = '#b8733a', cuLo = '#8a5228', cuHi = '#e09a5a';
    P.rect(3, 6, 8, 4, cu); P.rect(3, 9, 8, 1, cuLo); P.rect(10, 6, 1, 4, cuLo); P.rect(3, 6, 1, 3, cuHi); P.px(2, 7, cuLo); P.px(11, 7, cuLo);   // Build 326: open, so you see what cooks
    P.rect(3, 3, 8, 1, '#6e4320'); P.rect(2, 4, 1, 2, '#6e4320'); P.rect(11, 4, 1, 2, '#6e4320'); P.rect(3, 5, 8, 1, cuHi);   // the rim, round
    if (burnt) { P.rect(3, 4, 8, 1, '#1a1410'); P.px(5, 4, '#3a2a20'); P.px(8, 2, '#5a5a5a'); }
    else if (fill) { P.rect(3, 4, 8, 1, jamColour(fill)); P.px(4, 4, jamColour(fill, 0.22)); P.px(7, 4, jamColour(fill, 0.12)); if (heat) { P.px(9, 4, jamColour(fill, 0.3)); P.px(6, 2, 'rgba(240,240,240,0.7)'); P.px(8, 1, 'rgba(240,240,240,0.45)'); } }
    else P.rect(3, 4, 8, 1, '#4a2e18');
  }, 'own');
}
// A jar of jam (16×16): lid, glass, the jam, and your label across it
// Build 579: a dish is a vessel, a base and toppings. The vessel is drawn once and the same for every dish of its kind;
// the base is the dish's colour from what went in; the toppings are what went in, each by its kind: chunks for roots
// and gourds, pieces for fruit and bush crops, speckles for grain, a sprig for a flower, a slice of egg, meat, a swirl
// of cream. `chunks` are 2x2 slots, `specks` 1px slots, both inside the vessel; `base` fills a piece's open corner
const topsOr = (tops, a, b, f) => tops?.length ? tops : a ? [{ f, c: [a[0], a[1], Math.max(0.1, a[2] - 0.15)] }, ...(b ? [{ f: 'bush', c: b }] : [])] : [];   // from before dishes remembered: bits in the dish's own colours
const topsKey = T => T.map(t => t.f + ckey(t.c)).join('|');
// Build 262: a tub of soup (16×16). Build 330: low and wide, a deli tub, not a cup: the soup seen from above through
// its clear lid, bits in it, a short body with your label round it. Empty, it is clear
export const soupColour = (c, d = 0) => { const [h, s, l] = c || [30, 0.5, 0.5]; return hsl(h, Math.min(0.75, s * 0.85), Math.max(0.2, Math.min(0.72, l * 0.85 + 0.1 + d))); };
// Build 601: the dishes at 24 pixels (Cillian: at 16 a topping is two pixels and a dish never showed what went in; a 24
// grid shows crisp at 2x in the pocket). The family's rules: a 24 frame with the thing inside 2 px of its edge, standing
// on a soft shadow; light from the top left (a lit top and near edge, a shaded far edge and underside); the vessel in
// plain materials (glass, card, paper, steel) and the food in one big area of its own colour; what went in shown as
// three-pixel pieces; one label on every dish, the farm's: cream paper, a green band, a line of writing (LABEL
// lives in palette.js since Build 603, shared with the raw goods; the shadow under each went in Build 605)
const hashOf = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };   // Build 602: a dish's own number, from what it is
const shuffled = (arr, seed) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const r = Math.sin(seed * 9973 + i * 131.7) * 43758.5453, j = Math.floor((r - Math.floor(r)) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };   // the places the pieces take, dealt by that number (Cillian: never the same positions)
// what went in, as three-pixel pieces: a cube of root or gourd (a lit face, a shaded side), a round piece of fruit, a
// chunk of meat with its grain, an egg with its yolk, a swirl of cream, specks of grain, flowers with a leaf
function drawTops24(P, tops, base, chunks, specks) {
  let ci = 0, si = 0; const chunk = () => chunks[ci++], speck = n => { const out = []; while (out.length < n && si < specks.length) out.push(specks[si++]); return out; };
  for (const t of (tops || []).slice(0, 3)) {
    const c = t.c || [30, 0.5, 0.5], f = t.f || 'root';
    if (f === 'grain') { for (const [x, y] of speck(5)) { P.px(x, y, tint(c, 0.1)); P.px(x + 1, y, tint(c, -0.05)); } continue; }
    if (f === 'flower') { for (const [x, y] of speck(3)) { P.px(x, y, tint(c)); P.px(x + 1, y, tint(c, 0.1)); P.px(x, y + 1, '#4f8a3a'); } continue; }
    const sl = chunk(); if (!sl) continue; const [x, y] = sl;
    if (f === 'meat') { P.rect(x, y, 3, 3, '#9a5a44'); P.rect(x, y, 2, 1, '#b8735a'); P.px(x, y + 1, '#b8735a'); P.px(x + 1, y + 1, '#d9a08a'); P.px(x + 2, y + 2, '#6e3a2a'); P.px(x + 1, y + 2, '#6e3a2a'); }
    else if (f === 'egg') { P.rect(x, y, 3, 3, '#fff6e2'); P.rect(x + 1, y + 1, 2, 2, '#f0c040'); P.px(x + 1, y + 1, '#f8d860'); P.px(x, y + 2, '#e8dcc0'); }
    else if (f === 'cream') { P.rect(x - 1, y + 1, 5, 1, '#fff6e0'); P.rect(x, y, 3, 1, '#fff6e0'); P.px(x + 1, y - 1, '#ffffff'); P.px(x + 3, y + 2, '#fff6e0'); }
    else if (f === 'bush' || f === 'tree') { P.rect(x, y, 3, 3, tint(c)); P.px(x, y, tint(c, 0.18)); P.px(x + 1, y, tint(c, 0.08)); P.px(x, y + 1, tint(c, 0.08)); P.px(x + 2, y + 2, tint(c, -0.18)); P.px(x + 1, y + 2, tint(c, -0.1)); P.px(x + 2, y + 1, tint(c, -0.1)); }
    else { P.rect(x, y, 3, 3, tint(c)); P.rect(x, y, 3, 1, tint(c, 0.14)); P.px(x, y + 1, tint(c, 0.14)); P.px(x + 2, y + 2, tint(c, -0.16)); P.px(x + 1, y + 2, tint(c, -0.16)); P.px(x + 2, y + 1, tint(c, -0.16)); }
  }
}
// a jar of jam (24): a knurled gold lid, a glass body with its corners off, the jam filling it, fruit set in the top,
// a shine down the near side, the label
export function jarSprite(colours = null, tops = null) {
  const a = colours?.[0], b = colours?.[1], T = topsOr(tops, a, b, 'bush');
  return sprite(`jar3:${ckey(a)}:${ckey(b)}:${topsKey(T)}`, 24, 24, P => {
    const glass = '#d8ecf2', glassLo = '#8fb3c0', glassDk = '#6f94a2', lid = '#c9a227', lidHi = '#f0d470', lidLo = '#8a6a18', base = a ? jamColour(a) : glass;
    P.rect(7, 2, 10, 3, lid); P.rect(7, 2, 10, 1, lidHi); P.rect(7, 4, 10, 1, lidLo); for (let x = 8; x < 17; x += 2) P.px(x, 3, lidLo);   // the lid, knurled
    P.rect(8, 5, 8, 1, glassLo);   // the neck
    P.rect(7, 6, 10, 15, glassLo); P.rect(6, 7, 12, 13, glassLo); P.rect(7, 7, 10, 13, base); P.rect(8, 6, 8, 1, base); P.rect(7, 20, 10, 1, glassDk); P.rect(16, 7, 1, 13, a ? jamColour(a, -0.07) : glassLo);   // the body, corners off, the far side deeper
    if (a) { P.rect(8, 6, 8, 1, jamColour(a, 0.1)); P.rect(7, 7, 10, 1, jamColour(a, 0.06)); { const sd = hashOf(`${ckey(a)}:${ckey(b)}:${topsKey(T)}`); drawTops24(P, T, base, shuffled([[8, 7], [13, 7], [8, 16], [13, 16]], sd), shuffled([[11, 8], [15, 9], [9, 17], [14, 17], [8, 10], [16, 11], [12, 16], [10, 18]], sd + 1)); } P.rect(9, 8, 2, 1, jamColour(a, 0.22)); }   // the set top, fruit in it, a gleam
    else P.rect(8, 8, 1, 10, '#ffffff');
    LABEL(P, 7, 11);
    P.rect(7, 8, 1, 3, 'rgba(255,255,255,0.75)'); P.rect(7, 15, 1, 4, 'rgba(255,255,255,0.4)');   // shine down the near edge
  }, 'own');
}
// a tub of soup (24): a deli tub seen a little from above, the soup through its clear lid with what went in floating,
// the lid's rim pressed on, a short body round your label
export function tubSprite(colours = null, tops = null) {
  const a = colours?.[0], b = colours?.[1], T = topsOr(tops, a, b, 'root');
  return sprite(`tub5:${ckey(a)}:${ckey(b)}:${topsKey(T)}`, 24, 24, P => {
    const rim = '#f4f1ea', rimLo = '#c9c4b8', edge = '#8c9ca3', clear = '#dcecef', top = d => a ? soupColour(a, d) : clear, side = d => a ? soupColour(a, d - 0.06) : '#c8dde1';
    P.rect(5, 3, 14, 1, edge); P.rect(3, 4, 2, 1, edge); P.rect(19, 4, 2, 1, edge); P.rect(2, 5, 1, 3, edge); P.rect(21, 5, 1, 3, edge);   // the lid's flat round top, its edge
    P.rect(5, 4, 14, 1, top(0.1)); P.rect(3, 5, 18, 3, top(0)); P.rect(5, 4, 3, 1, 'rgba(255,255,255,0.8)'); P.px(8, 4, 'rgba(255,255,255,0.4)');   // the soup through it
    if (a) { { const sd = hashOf(`${ckey(a)}:${ckey(b)}:${topsKey(T)}`); drawTops24(P, T, top(0), shuffled([[4, 5], [8, 5], [12, 5], [16, 5]], sd), shuffled([[19, 6], [7, 7], [11, 7], [15, 7], [4, 7], [18, 5], [6, 6], [13, 6]], sd + 1)); } P.rect(19, 6, 2, 1, soupColour(a, 0.18)); }
    P.rect(2, 8, 20, 1, rim); P.rect(2, 9, 20, 1, rimLo);   // the lid's rim, pressed on
    P.rect(3, 10, 18, 8, side(0)); P.rect(3, 10, 1, 8, edge); P.rect(20, 10, 1, 8, edge); P.rect(4, 18, 16, 1, edge);   // the short body
    P.rect(4, 10, 1, 8, 'rgba(255,255,255,0.45)'); P.rect(19, 10, 1, 8, 'rgba(0,0,0,0.14)'); P.rect(5, 17, 14, 1, 'rgba(0,0,0,0.1)');
    LABEL(P, 7, 12);
  }, 'own');
}
// bread in its paper bag (24): a tin loaf with three scores, three round rolls, or two flatbreads; the bag pleated,
// your label on it; a second colour speckles the crust when something was kneaded in
export function breadSprite(shape = 'loaf', colours = null) {
  const a = colours?.[0] || [32, 0.6, 0.5], f = colours?.[1];
  return sprite(`bread2${shape}${ckey(a)}${ckey(f)}`, 24, 24, P => {
    const c = tint(a), hi = tint(a, 0.12), hi2 = tint(a, 0.2), lo = tint(a, -0.14), dk = tint(a, -0.24), paper = '#e9dcc0', pl = '#fbf3df', pd = '#c4b08a', fl = f ? tint(f) : null;
    if (shape === 'loaf') {
      const T = breadTones(colours);   // Build 602 (Cillian: the loaf did not look good): a bloomer, domed at both ends, three slashes across the top opening to the crumb, a dusting of flour
      P.rect(8, 3, 8, 1, hi); P.rect(6, 4, 12, 1, c); P.rect(5, 5, 14, 1, c); P.rect(4, 6, 16, 7, c); P.rect(5, 13, 14, 1, lo);
      P.rect(6, 4, 4, 1, hi); P.rect(5, 5, 2, 1, hi); P.rect(4, 6, 1, 4, hi); P.rect(19, 6, 1, 7, lo); P.px(18, 5, lo); P.rect(17, 4, 1, 1, lo); P.rect(4, 10, 1, 3, lo); P.rect(6, 12, 12, 1, lo);
      for (const x0 of [6, 10, 14]) for (let i = 0; i < 3; i++) { P.px(x0 + i, 4 + i, T.crumb); P.px(x0 + i + 1, 4 + i, dk); P.px(x0 + i, 5 + i, i === 2 ? lo : c); }   // the slashes
      for (const x of [9, 13, 16]) P.px(x, 3, pl); P.px(7, 4, pl); P.px(11, 5, pl);   // flour
      if (fl) for (const [x, y] of [[6, 10], [10, 9], [15, 11], [17, 8], [8, 12]]) P.px(x, y, fl);
    } else if (shape === 'rolls') {
      for (const [x, y] of [[3, 7], [13, 7], [8, 3]]) { P.rect(x + 1, y, 6, 1, c); P.rect(x, y + 1, 8, 5, c); P.rect(x + 1, y + 6, 6, 1, lo); P.rect(x + 2, y, 3, 1, hi); P.rect(x, y + 1, 1, 3, hi); P.px(x + 1, y + 1, hi2); P.rect(x + 7, y + 2, 1, 4, lo); P.px(x + 4, y + 2, dk); P.px(x + 4, y + 3, lo); if (fl) { P.px(x + 2, y + 3, fl); P.px(x + 5, y + 4, fl); } }
    } else {
      for (const y of [4, 9]) { P.rect(4, y, 16, 1, hi); P.rect(3, y + 1, 18, 3, c); P.rect(4, y + 4, 16, 1, lo); P.px(3, y + 1, hi); P.px(20, y + 3, dk); P.px(3, y + 3, lo); for (const x of [6, 10, 14, 17]) { P.px(x, y + 1 + (x % 3), dk); P.px(x + 1, y + (x % 3), hi2); } if (fl) { P.px(8, y + 2, fl); P.px(15, y + 3, fl); } }
    }
    P.rect(3, 13, 18, 8, paper); P.rect(3, 13, 18, 1, pl); for (let x = 3; x < 21; x += 3) P.rect(x, 12, 2, 1, paper); P.rect(20, 14, 1, 7, pd); P.rect(3, 20, 18, 1, pd); P.rect(3, 14, 1, 6, pl); for (const x of [8, 14]) P.rect(x, 14, 1, 6, pd);   // the bag, its pleats
    LABEL(P, 7, 15);
  }, 'own');
}
// a pie in its box (24): the box's back and sides, the pie down in it on its tin, the front low with your label
export function pieSprite(lid = 'closed', colours = null) {
  const crust = colours?.[0] || [34, 0.65, 0.52], fill = colours?.[1] || [350, 0.6, 0.4];
  return sprite(`pie3${lid}${ckey(crust)}${ckey(fill)}`, 24, 24, P => {
    const k = '#d9b98a', kl = '#ecd4a8', kd = '#a8885a';
    P.rect(2, 5, 20, 1, kl); P.rect(2, 6, 20, 8, '#8a6a42'); P.rect(2, 6, 20, 1, '#5e4628'); P.rect(1, 6, 1, 15, kd); P.rect(22, 6, 1, 15, kd);   // the box's back and sides, its inside in shadow
    drawPieTop(P, 12, 9, 9, 4, crust, fill, lid, 1, false, 3);
    P.rect(1, 14, 22, 7, k); P.rect(1, 14, 22, 1, kl); P.rect(22, 15, 1, 6, kd); P.rect(1, 20, 22, 1, kd); P.rect(1, 15, 1, 5, kl);   // the front
    LABEL(P, 7, 16);
  }, 'own');
}
// butter in its paper (24): a block wrapped all round in white paper, the ends folded under, a gold band round the
// middle under your label (Build 602, Cillian: the bare end stuck out)
export const butterPacketIcon = () => sprite('butter-packet3', 24, 24, P => {
  const pw = '#f4efe2', pl = '#ffffff', pd = '#cfc6b2', pdd = '#b5ab96', bu = '#f2d36e', buHi = '#fbe6a0', buLo = '#c9a443';
  P.rect(4, 8, 16, 9, pw); P.rect(4, 8, 16, 1, pl); P.rect(4, 16, 16, 1, pd); P.rect(19, 9, 1, 8, pd); P.rect(4, 9, 1, 7, pl);   // the paper, lit on top and the near side
  P.rect(7, 8, 1, 9, pd); P.rect(16, 8, 1, 9, pd); P.px(5, 10, pd); P.px(6, 9, pd); P.px(5, 14, pd); P.px(6, 15, pd); P.px(18, 10, pdd); P.px(17, 9, pdd); P.px(18, 14, pdd); P.px(17, 15, pdd);   // the folds at each end
  P.rect(8, 10, 8, 5, bu); P.rect(8, 10, 8, 1, buHi); P.rect(8, 14, 8, 1, buLo);   // the gold band
  LABEL(P, 8, 11, 8);
}, 'own');
// a tub of ice cream (24): a cream tub with a red band and your label, a scoop heaped over the rim in the flavour's
// colour, a drip down the side
export function iceTubIcon(c = null) {
  return sprite(`icetub2:${ckey(c)}`, 24, 24, P => {
    const ice = c ? tint([c[0], Math.min(0.6, c[1]), 0.8]) : '#f4eee4', iceD = c ? tint([c[0], Math.min(0.6, c[1]), 0.68]) : '#e0d6c4', iceH = c ? tint([c[0], Math.min(0.5, c[1]), 0.9]) : '#fffaf0';
    P.rect(4, 11, 16, 10, '#f6f2e8'); P.rect(4, 11, 16, 1, '#d8d0c0'); P.rect(19, 12, 1, 9, '#d8d0c0'); P.rect(5, 20, 14, 1, '#cfc6b2'); P.rect(5, 12, 1, 8, '#ffffff'); P.rect(4, 13, 16, 3, '#e2554a'); P.rect(4, 15, 16, 1, '#c03f36');   // the tub, a red band
    P.rect(5, 8, 14, 3, ice); P.rect(6, 6, 12, 2, ice); P.rect(8, 5, 8, 1, ice); P.rect(9, 5, 3, 1, iceH); P.rect(7, 6, 3, 1, iceH); P.px(6, 7, iceH); P.rect(5, 10, 14, 1, iceD); P.rect(17, 7, 2, 3, iceD); P.px(18, 6, iceD); P.px(13, 9, iceD); P.px(11, 7, iceH);   // the scoop, heaped over the rim
    P.rect(8, 11, 1, 2, ice); P.px(8, 13, iceD); P.px(15, 11, ice);   // Build 602: a drip down the tub (the spoon read as a straw)
    LABEL(P, 7, 16);
  }, 'own');
}
// Build 266: the stick blender (16×16): a cream handle with a green button, a steel shaft, the blade's bell at its foot, on the slant
export function blenderIcon() {
  return sprite('blender', 16, 16, P => {   // Build 473: upright and bigger: it read as a thin green stick
    const ol = '#2b3a26', cr = '#f3ead2', crLo = '#cdbf9c', gr = '#5f9a4a', grLo = '#3f6f32', st = '#aab3bf', sl = '#e4e9ef', sd = '#5f6875';
    P.rect(5, 0, 6, 8, ol); P.rect(6, 1, 4, 6, cr); P.rect(9, 1, 1, 6, crLo); P.px(6, 1, '#ffffff');   // the handle, outlined
    P.rect(6, 2, 2, 2, grLo); P.px(6, 2, gr);   // its button
    P.rect(5, 8, 6, 1, ol); P.rect(6, 8, 4, 1, sd);   // the collar
    P.rect(6, 9, 4, 3, ol); P.rect(7, 9, 2, 3, st); P.px(7, 9, sl);   // the shaft
    P.rect(4, 12, 8, 4, ol); P.rect(5, 13, 6, 2, st); P.rect(5, 13, 6, 1, sl); P.px(5, 13, '#ffffff'); P.rect(7, 14, 2, 1, sd); P.rect(6, 15, 4, 1, sd);   // the bell over the blade
  });
}
// The dispatch crate (16×18): slatted, stencilled for the van; the jars in it stand up over the front, in their jam's
// colours (up to four show). cols: [[h,s,l], ...]
export function dispatchSprite(cols = []) {
  const key = 'dispatch2:' + cols.slice(0, 4).map(c => c?.pie ? 'p' + ckey(c.c) + ckey(c.f) : c?.bread ? 'b' + ckey(c.c) : c?.soup ? 's' + ckey(c.c) : ckey(c)).join('|');
  return sprite(key, 16, 18, (P, ctx) => {
    const w = '#c9a06a', wd = '#9c7444', wl = '#e2bf88', ins = '#4a3220';
    P.rect(1, 3, 14, 1, wl); P.rect(1, 4, 14, 4, ins); P.rect(1, 4, 14, 1, '#3a2616'); P.rect(0, 3, 1, 14, wd); P.rect(15, 3, 1, 14, wd);   // Build 326: the back rim, the dark inside, the corner posts
    cols.slice(0, 4).forEach((c, i) => { const x = 2 + i * 3, y0 = 2; if (c?.pie) { P.rect(x, 4, 3, 3, '#d9b98a'); P.rect(x, 4, 3, 1, '#ecd4a8'); P.rect(x, 3, 3, 1, tint(c.c)); P.px(x + 1, 3, tint(c.f)); return; }   // Build 294: a boxed pie
      if (c?.soup) { P.rect(x, 2, 3, 1, '#f4f1ea'); P.rect(x, 3, 3, 4, soupColour(c.c)); P.px(x, 3, '#ffffff'); P.rect(x, 4, 3, 1, '#f5e6c3'); return; } if (c?.bread) { P.rect(x, 2, 3, 5, tint(c.c)); P.rect(x, 1, 2, 1, tint(c.c, 0.1)); P.rect(x + 2, 2, 1, 5, tint(c.c, -0.12)); P.rect(x, 5, 3, 2, '#e9dcc0'); return; } P.rect(x, 1, 3, 1, '#c9a227'); P.px(x, 1, '#f0d470'); P.rect(x, 2, 3, 5, '#8fb3c0'); P.rect(x, 3, 3, 4, c ? jamColour(c) : '#cfe6ee'); P.rect(x, 4, 3, 1, '#f5e6c3'); P.px(x, 3, 'rgba(255,255,255,0.5)'); });
    P.rect(1, 8, 14, 9, w); P.rect(1, 8, 14, 1, wl); P.rect(1, 12, 14, 1, wd); P.rect(1, 16, 14, 1, wd); for (const x of [5, 10]) P.rect(x, 9, 1, 7, wd);   // the front, two slats down it
    P.rect(0, 8, 1, 9, '#8a6238'); P.rect(15, 8, 1, 9, '#7a5430');
    P.rect(3, 11, 10, 3, '#4a7f3a'); P.rect(4, 12, 8, 1, '#fbf3df'); P.rect(3, 11, 10, 1, '#6a9f5a');   // the van's green label
  }, 'own');
}
// The grocer's van (28×18), side on: cream, a green stripe, its name on the side, two wheels
export function vanSprite() {
  return sprite('van', 28, 18, (P, ctx) => {
    const body = '#efe3c4', bodyLo = '#cbbd98', green = '#4a7f3a';
    P.rect(1, 3, 20, 11, body); P.rect(21, 7, 6, 7, body); P.rect(1, 3, 20, 1, '#fbf3df'); P.rect(1, 13, 26, 1, bodyLo);
    P.rect(22, 8, 4, 3, '#9bd3ee'); P.px(22, 8, '#d8f0fa');   // the cab window
    P.rect(1, 10, 26, 2, green); drawText(ctx, 'GROCER', 2, 4, '#3b5a2e', 1, null);
    for (const x of [5, 21]) { P.disc(x, 15, 2, '#2a2a2a'); P.px(x, 15, '#8b93a6'); }
    P.rect(26, 11, 1, 2, '#f6c453');   // headlamp
  });
}
// Build 275: the grocer's van parked at its stop, seen from behind (16 wide): cream, the green band, the rear doors with
// their windows, tail lamps, a bumper and the wheels; a bigger van stands taller. loaded: crates show through the windows
export function vanBackSprite(level = 0, loaded = 0) {
  const W = 24, h = 30 + level * 4;
  return sprite(`vanback${level}${loaded ? 1 : 0}`, W, h, P => {
    const body = '#efe3c4', bodyLo = '#cbbd98', green = '#4a7f3a', bot = h - 1, base = bot - 6;   // base: the body's bottom edge, above the bumper
    P.rect(1, 2, W - 2, base - 2, body); P.rect(2, 1, W - 4, 1, '#fbf3df'); P.rect(1, 2, W - 2, 1, '#fbf3df');
    P.rect(1, 2, 1, base - 2, bodyLo); P.rect(W - 2, 2, 1, base - 2, bodyLo);
    if (level) { P.rect(3, 0, W - 6, 1, '#8b93a6'); P.px(3, 1, '#5c6273'); P.px(W - 4, 1, '#5c6273'); }   // a roof rail on the bigger ones
    const band = base - 9; P.rect(1, band, W - 2, 3, green); P.rect(1, band + 3, W - 2, 1, '#3a6a2e'); P.rect(5, band + 1, W - 10, 1, '#6a9f52');
    const mid = W >> 1; P.rect(mid, 4, 1, base - 5, '#9a8c6a');   // where the doors meet
    for (const x of [3, mid + 2]) { P.rect(x, 4, mid - 5, 6, loaded ? '#8a5a2b' : '#9bd3ee'); P.px(x, 4, loaded ? '#b07a3e' : '#d8f0fa'); P.px(x + 1, 4, loaded ? '#b07a3e' : '#d8f0fa'); if (loaded) { P.rect(x, 7, mid - 5, 1, '#5f3518'); P.px(x + 2, 5, '#d9b35a'); } }
    P.rect(mid - 2, band + 5, 1, 2, '#5a5a66'); P.rect(mid + 2, band + 5, 1, 2, '#5a5a66');   // handles
    P.rect(1, base - 5, 2, 4, '#d9453d'); P.rect(W - 3, base - 5, 2, 4, '#d9453d'); P.px(1, base - 5, '#f08a7d'); P.px(W - 2, base - 5, '#f08a7d');   // tail lamps
    P.rect(0, base, W, 3, '#5c6273'); P.rect(0, base, W, 1, '#8b93a6'); P.rect(mid - 3, base + 1, 6, 1, '#f6c453');   // bumper, plate
    P.rect(2, base + 3, 5, 3, '#2a2a2a'); P.rect(W - 7, base + 3, 5, 3, '#2a2a2a'); P.px(3, base + 3, '#4a4a4a'); P.px(W - 6, base + 3, '#4a4a4a');   // wheels
  });
}
// Build 277: the grocer's van parked in its yard, side on like the trucks (nose to the right): a cream box van with a green
// band, its name over the side door, which stands slid open so the crates show inside, stacked from the floor up; a low cab
// at the front. Small 3 tiles long (4 crates), medium 4 (8), large 4 and taller (12). door: where the crates go, 9×8 each.
export const VAN_ART = [
  { w: 48, h: 40, cab: 34, door: { x: 6, y: 10, cols: 2, rows: 2 }, wheels: [9, 39] },
  { w: 64, h: 42, cab: 50, door: { x: 6, y: 10, cols: 4, rows: 2 }, wheels: [10, 22, 55] },
  { w: 64, h: 48, cab: 50, door: { x: 6, y: 8, cols: 4, rows: 3 }, wheels: [10, 22, 55] },
];
export const vanArt = level => VAN_ART[Math.max(0, Math.min(VAN_ART.length - 1, level || 0))];
export function parkedVanSprite(level = 0) {
  const A = vanArt(level), R = 4, wy = A.h - 2 - R, chY = wy - 3, bot = chY - 1, D = A.door, dw = D.cols * 9 + 2, dh = D.rows * 8 + 2;
  return sprite(`parkedVan:${level}`, A.w, A.h, (P, ctx) => {
    const body = '#efe3c4', bodyLo = '#cbbd98', hi = '#fbf3df', green = '#4a7f3a', greenLo = '#3a6a2e', top = level === 2 ? 1 : 3;
    P.rect(1, top, A.cab - 1, bot - top + 1, body); P.rect(1, top, A.cab - 1, 1, hi); P.rect(1, top, 1, bot - top + 1, bodyLo); P.rect(A.cab - 1, top + 1, 1, bot - top, bodyLo);   // the box
    if (level) { P.rect(3, top - 1, A.cab - 6, 1, '#8b93a6'); }   // a roof rail on the bigger ones
    P.rect(1, bot - 3, A.cab - 1, 3, green); P.rect(1, bot, A.cab - 1, 1, greenLo); P.rect(D.x + dw + 2, bot - 2, A.cab - D.x - dw - 4, 1, '#6a9f52');   // the band
    drawText(ctx, 'GROCER', D.x + 1, top + 1, '#3b5a2e', 1, null);
    P.rect(D.x - 1, D.y - 1, dw + 2, dh + 2, '#9a8c6a'); P.rect(D.x, D.y, dw, dh, '#3a2a1c'); P.rect(D.x, D.y, dw, 1, '#2a1c12');   // the doorway, open, dark inside
    for (let r = 1; r < D.rows; r++) P.rect(D.x, D.y + 1 + r * 8, dw, 1, '#5a4430');   // shelves
    const sx = D.x + dw + 1; if (sx + 3 < A.cab - 1) { P.rect(sx, D.y - 1, 3, dh + 2, bodyLo); P.rect(sx, D.y - 1, 1, dh + 2, '#b5a780'); P.rect(sx + 1, D.y + (dh >> 1), 1, 2, '#5a5a66'); }   // the door, slid back, its handle
    const ct = bot - 17; P.rect(A.cab, ct, A.w - A.cab - 1, bot - ct + 1, body); P.rect(A.cab, ct, A.w - A.cab - 3, 1, hi);   // the cab, lower than the box
    P.rect(A.cab + 2, ct + 3, A.w - A.cab - 7, 6, '#9bd3ee'); P.rect(A.cab + 2, ct + 3, A.w - A.cab - 7, 1, '#d8f0fa'); P.rect(A.w - 4, ct + 2, 2, 7, '#a8d4f0');   // side window, windscreen
    P.rect(A.cab + 1, ct + 10, 1, bot - ct - 13, bodyLo); P.rect(A.cab + 4, ct + 11, 2, 1, '#5a5a66');   // the door seam and handle
    P.rect(A.cab, bot - 3, A.w - A.cab - 1, 3, green); P.rect(A.cab, bot, A.w - A.cab - 1, 1, greenLo);
    P.rect(A.w - 3, bot - 6, 2, 2, '#f6c453'); P.rect(A.w - 3, bot - 1, 3, 2, '#5c6273');   // lamp, bumper
    P.rect(0, chY, A.w - 1, 3, '#3f444f'); P.rect(0, chY + 2, A.w - 1, 1, '#2a2a2a');   // the chassis
    for (const wx of A.wheels) { P.disc(wx, wy, R + 1, '#3a2a1a'); P.disc(wx, wy, R, '#2a2a2a'); P.disc(wx, wy, R - 1, '#444'); P.disc(wx, wy, 1, '#8b93a6'); }
    P.rect(1, A.h - 2, A.w - 2, 2, 'rgba(30,20,10,0.25)');
  });
}
// where the i-th crate stands in the doorway (sprite pixels): the floor row first, left to right, then the shelf above
export const vanSlotAt = (level, i) => { const D = vanArt(level).door, r = Math.floor(i / D.cols), c = i % D.cols; return [D.x + 1 + c * 9, D.y + 1 + (D.rows - 1 - r) * 8]; };
// Build 245: the sugar works (16×24): a hopper of beets on top, the copper boiling pan, an iron firebox, and a spout
// running white sugar into a sack at its foot. full: beets show in the hopper; made: the sack bulges
// Build 473: it shows its work: the hopper's beets go down as they are used (fill 0–3), the sack fills as sugar is made
// (sack 0–4), the fire burns while it runs; the trickle from the spout is drawn over it in game.js
export function sugarWorksSprite(fill = 0, sack = 0, on = false) {
  return sprite(`sugarworks${fill}${sack}${on ? 1 : 0}`, 16, 24, P => {
    const iron = '#3a3a42', ironHi = '#5a5a66', cu = '#c07a3c', cuLo = '#8a5228', cuHi = '#e8a564', wood = '#8c5a2b';
    P.rect(3, 0, 10, 5, wood); P.rect(4, 5, 8, 2, wood); P.rect(3, 0, 10, 1, '#b07a3e'); P.rect(6, 7, 4, 1, '#6a4220');   // the hopper
    P.rect(4, 1, 8, 3, '#4a3418');   // its dark inside
    if (fill >= 3) { P.rect(4, 1, 8, 3, '#7a1f3a'); P.px(5, 1, '#a8325a'); P.px(9, 2, '#a8325a'); P.px(7, 1, '#4a8a3a'); P.px(10, 1, '#4a8a3a'); }   // beets to the brim
    else if (fill === 2) { P.rect(4, 2, 8, 2, '#7a1f3a'); P.px(6, 2, '#a8325a'); P.px(10, 3, '#a8325a'); P.px(8, 2, '#4a8a3a'); }
    else if (fill === 1) { P.rect(5, 3, 6, 1, '#7a1f3a'); P.px(7, 3, '#a8325a'); }
    P.rect(2, 8, 12, 6, cu); P.rect(2, 8, 12, 1, cuHi); P.rect(2, 13, 12, 1, cuLo); P.rect(13, 9, 1, 4, cuLo); P.rect(5, 10, 6, 1, cuLo);   // the boiling pan
    P.rect(3, 14, 10, 8, iron); P.rect(3, 14, 10, 1, ironHi); P.rect(5, 17, 6, 3, on ? '#e0762a' : '#1e1e24'); if (on) { P.px(7, 18, '#ffd27a'); P.px(9, 17, '#f0a040'); }   // the firebox
    P.rect(3, 22, 2, 2, iron); P.rect(11, 22, 2, 2, iron);
    P.rect(13, 12, 2, 1, ironHi); P.rect(14, 13, 1, 4, ironHi);   // the spout
    P.rect(12, 18, 4, 6, '#c9b38a'); P.rect(12, 18, 4, 1, '#e2d2ae'); P.rect(12, 21, 4, 1, '#a08a62');   // the sack
    if (sack >= 1) { P.rect(13, 18, 2, 1, '#fbf8f0'); }   // a little sugar in the neck
    if (sack >= 2) { P.rect(12, 17, 4, 2, '#fbf8f0'); P.px(13, 17, '#ffffff'); }
    if (sack >= 3) { P.rect(12, 16, 4, 3, '#fbf8f0'); P.px(12, 16, '#e6e0d2'); P.px(15, 16, '#e6e0d2'); P.px(13, 16, '#ffffff'); }   // heaped
    if (sack >= 4) { P.rect(11, 16, 6, 3, '#fbf8f0'); P.px(11, 17, '#e6e0d2'); P.px(16, 17, '#e6e0d2'); P.rect(12, 15, 4, 1, '#ffffff'); P.px(11, 19, '#fbf8f0'); P.px(16, 19, '#fbf8f0'); }   // spilling over: take it
  }, 'own');
}
// a bag of sugar (16×16): white crystals heaped in a paper bag
// Build 603: the raw goods at 24 pixels, to the dishes' rules (Cillian: the detailed things at 24, the rest stay 16).
// Sugar: a sealed white paper bag, the top folded over, the farm's label, a few grains spilt at its foot
export function sugarIcon(c = null) {   /* 796: the band under the label in its root's colour */
  return sprite('sugar2' + (c ? ckey(c) : ''), 24, 24, P => {
    P.rect(5, 8, 14, 13, '#f1ece0'); P.rect(5, 8, 1, 13, '#fdfbf6'); P.rect(17, 9, 2, 12, '#cfc4ad'); P.rect(18, 9, 1, 12, '#bfb49c'); P.rect(6, 20, 12, 1, '#cfc4ad');   // the bag, lit left, shaded right
    P.rect(7, 5, 10, 1, '#e4dccb'); P.rect(6, 6, 12, 1, '#e4dccb'); P.rect(5, 7, 14, 2, '#dcd3bf'); P.rect(7, 5, 10, 1, '#f5f0e6'); P.rect(5, 8, 14, 1, '#b8ad94');   // the top folded over, its crease
    LABEL(P, 7, 12); P.rect(5, 17, 12, 2, c ? tint(c) : '#9ec0dc'); P.rect(5, 17, 1, 2, c ? tint(c, 0.1) : '#b8d4ea');   // the label, a blue band under it (so it is not the flour sack at 2x)
  }, 'own');
}
// ---------- the bakery (Build 248) ----------
const tint = (c, dl = 0) => hsl(c[0], c[1], Math.max(0.08, Math.min(0.97, c[2] + dl)));
const ckey = c => c ? c.map(v => Math.round(v * 100)).join(',') : '-';
// The mill (16×26): a hopper of grain, two round stones (the top one's mark turning), a wooden frame, flour down a chute to a sack
export function millSprite(full = false, made = null, frame = 0) {
  return sprite(`mill${full ? 1 : 0}${ckey(made)}:${frame}`, 16, 26, P => {
    const w = '#8c5a2b', wl = '#b07a3e', wd = '#5f3b1a', st = '#a9a49a', sl = '#cfcabf', sd = '#7d786f';
    P.rect(1, 24, 14, 2, 'rgba(30,20,10,0.28)');
    P.rect(3, 1, 10, 4, w); P.rect(3, 1, 10, 1, wl); P.rect(4, 5, 8, 2, w); P.rect(6, 7, 4, 1, wd); P.rect(12, 2, 1, 3, wd);   // the hopper
    if (full) { P.rect(4, 0, 8, 2, '#e0b54a'); P.px(5, 0, '#f6d878'); P.px(8, 0, '#f6d878'); P.px(10, 1, '#b98a2a'); P.px(6, 1, '#b98a2a'); }
    P.rect(2, 8, 12, 4, st); P.rect(2, 8, 12, 1, sl); P.rect(2, 11, 12, 1, sd); P.px(1, 9, st); P.px(1, 10, sd); P.px(14, 9, st); P.px(14, 10, sd);   // the runner stone
    P.rect([3, 6, 9, 12][frame % 4], 9, 1, 2, sd); P.rect([8, 11, 4, 7][frame % 4], 9, 1, 2, sd);
    P.rect(1, 12, 14, 3, sd); P.rect(1, 12, 14, 1, st); P.rect(1, 14, 14, 1, '#5f5b54');   // the bed stone
    P.rect(1, 15, 14, 2, w); P.rect(1, 15, 14, 1, wl);
    P.rect(2, 17, 2, 8, w); P.rect(2, 17, 1, 8, wl); P.rect(12, 17, 2, 8, wd); P.rect(4, 22, 8, 1, wd);   // the frame
    P.rect(6, 16, 4, 1, wd); P.rect(7, 17, 2, 2, wl);   // the chute
    P.rect(5, 19, 6, 6, '#c9b38a'); P.rect(5, 19, 6, 1, '#e2d2ae'); P.rect(10, 20, 1, 5, '#a08a62'); P.rect(5, 24, 6, 1, '#a08a62');   // the sack
    if (made) { P.rect(5, 18, 6, 2, tint(made, 0.06)); P.rect(6, 17, 4, 1, tint(made, 0.12)); P.px(9, 19, tint(made, -0.08)); }
  }, 'own');
}
// Build 436: the cheese vat (16×24): a steel vat on four legs, a wooden paddle across it; what is in it shows: nothing,
// milk, milk steaming as it warms, the set curd, or the curd stirred into grains in its whey (smaller the more stirs; Build 559)
export function cheeseVatSprite(look = 'empty', cuts = 0, frame = 0) {
  return sprite(`cvat${look}${Math.min(12, cuts)}:${look === 'warm' ? frame % 4 : 0}`, 16, 24, P => {
    P.rect(2, 22, 12, 2, 'rgba(30,20,10,0.25)'); for (const x of [2, 12]) P.rect(x, 16, 2, 7, '#7d8a92');
    P.rect(1, 8, 14, 9, '#b9c4cc'); P.rect(1, 8, 14, 1, '#e3e9ee'); P.rect(1, 16, 14, 1, '#7d8a92'); P.rect(1, 8, 1, 9, '#d3dbe1'); P.rect(14, 8, 1, 9, '#8f9aa2');
    const inside = { empty: '#4a535b', milk: '#f6f4ee', warm: '#fbf6e6', set: '#f1e6bf', cut: '#efe2b4' }[look] || '#4a535b'; P.rect(2, 9, 12, 3, inside);
    if (look === 'cut') { P.rect(2, 9, 12, 3, '#cfd27a'); const g = cuts < 4 ? 3 : cuts < 8 ? 2 : 1; for (let x = 2; x + g <= 14; x += g + 1) P.rect(x, 9 + (g === 3 ? 0 : 1), g, g, '#efe2b4'); }
    if (look === 'warm') for (let k = 0; k < 3; k++) { const yy = 6 - ((frame + k) % 4); P.px(4 + k * 4, yy, 'rgba(255,255,255,0.7)'); P.px(5 + k * 4, yy - 1, 'rgba(255,255,255,0.5)'); }
    P.rect(0, 9, 16, 1, '#8a5a32'); P.rect(12, 4, 1, 6, '#8a5a32'); P.rect(11, 3, 3, 2, '#a06a3c');   // the paddle
  }, 'own');
}
// Build 450: the ice cream machine (16×24): a steel cabinet on feet, a round window on its front where the mix shows
// (pink-white as it fills, the paddle turning as it churns), a hopper on top, a spout and a drip tray; a tub on the tray
// when there are tubs to take. c: the mix's colour (its fruit's)
export function iceMachineSprite(look = 'empty', c = null, frame = 0) {
  return sprite(`icem${look}:${ckey(c)}:${look === 'churn' ? frame % 4 : 0}`, 16, 24, P => {
    const st = '#c4ccd3', hi = '#eef2f5', lo = '#8a949c', dk = '#5d666e', mix = c ? tint([c[0], Math.min(0.55, c[1]), 0.82]) : '#f4eee4', mixD = c ? tint([c[0], Math.min(0.55, c[1]), 0.7]) : '#e2d8c6';
    P.rect(2, 22, 12, 2, 'rgba(30,20,10,0.25)'); P.rect(3, 21, 2, 2, dk); P.rect(11, 21, 2, 2, dk);   // feet
    P.rect(2, 7, 12, 14, st); P.rect(2, 7, 12, 1, hi); P.rect(2, 7, 1, 14, hi); P.rect(13, 7, 1, 14, lo); P.rect(2, 20, 12, 1, lo);   // the cabinet
    P.rect(4, 3, 8, 4, lo); P.rect(5, 2, 6, 2, st); P.rect(5, 2, 6, 1, hi); if (look !== 'empty') P.rect(6, 3, 4, 1, mix);   // the hopper
    P.rect(4, 9, 8, 7, dk); P.rect(5, 10, 6, 5, look === 'empty' ? '#3a4249' : mix); P.px(4, 9, st); P.px(11, 9, st); P.px(4, 15, st); P.px(11, 15, st);   // the round window
    if (look !== 'empty') { P.rect(5, 13, 6, 2, mixD); const a = [[5, 12, 10, 12], [7, 10, 8, 14], [5, 14, 10, 10], [8, 10, 7, 14]][look === 'churn' ? frame % 4 : 0]; P.px(a[0], a[1], lo); P.px(a[2], a[3], lo); P.px(7, 12, lo); P.px(8, 12, lo); }   // the mix and the paddle through it
    P.px(10, 10, 'rgba(255,255,255,0.7)');
    P.rect(7, 16, 2, 2, lo); P.px(7, 18, dk); P.px(8, 18, dk);   // the spout
    P.rect(4, 19, 8, 1, dk); P.rect(3, 18, 10, 1, lo);   // the drip tray
    if (look === 'done') { P.rect(9, 16, 3, 2, '#f4f1ea'); P.rect(9, 15, 3, 1, mix); P.px(11, 17, '#d6d0c2'); P.rect(9, 17, 3, 1, '#e2554a'); }   // a tub waiting on the tray
    P.px(12, 9, look === 'churn' ? '#7ee07a' : look === 'empty' ? '#4a5258' : '#f2c14e');   // the light
  }, 'own');
}
// Build 450: a tub of ice cream (16×16): a paper tub, a round scoop of it on top in its fruit's colour, the lid tucked behind
// Build 451: the ice cream truck (Build 454: redrawn bigger, 64×44), side on to you: a cream body with a mint band and pink
// trim, the cab on the left, a serving hatch under a striped awning (shuttered when the market is shut), a big cone on the
// roof, a menu board; the server in the hatch if hired
export function iceTruckSprite(open = true, server = false, frame = 0) {
  return sprite(`icetruck2${open ? 1 : 0}${server ? 1 : 0}:${frame % 2}`, 64, 44, P => {
    const body = '#f6efdc', bodyL = '#fffaf0', bodyD = '#ddd2b8', mint = '#7fcfb4', mintD = '#4f9e86', pink = '#f08aa6', pinkD = '#c95f7d', dark = '#3a2e2a', glass = '#9fd0e6', tyre = '#2a2522', hub = '#9a9a9a';
    P.rect(3, 40, 58, 4, 'rgba(30,20,10,0.25)');
    P.rect(10, 12, 52, 25, body); P.rect(10, 12, 52, 1, bodyL); P.rect(61, 12, 1, 25, bodyD); P.rect(10, 13, 1, 24, bodyL); P.rect(10, 11, 52, 1, pinkD); P.rect(11, 10, 50, 1, pink);   // the box, pink trim on its roof
    P.rect(10, 31, 52, 5, mint); P.rect(10, 31, 52, 1, '#a8e6d0'); P.rect(10, 36, 52, 1, mintD); for (let x = 12; x < 62; x += 8) P.rect(x, 33, 4, 1, '#ffffff');   // the mint band, dashes
    P.rect(0, 20, 12, 17, body); P.rect(0, 20, 12, 1, bodyL); P.rect(1, 21, 9, 7, glass); P.rect(1, 21, 9, 1, '#d8f0fa'); P.px(2, 22, '#ffffff'); P.rect(0, 31, 12, 5, mint); P.rect(0, 36, 12, 1, mintD); P.rect(9, 29, 2, 1, dark); P.rect(0, 33, 2, 2, '#f2c14e');   // the cab, its window, a headlamp
    for (const x of [6, 46]) { P.rect(x, 35, 10, 8, tyre); P.rect(x + 3, 37, 4, 4, hub); P.rect(x + 4, 38, 2, 2, '#cfcfcf'); P.rect(x - 1, 34, 12, 2, bodyD); }   // wheels under their arches
    P.rect(20, 16, 28, 14, open ? '#4a3a34' : bodyD); P.rect(19, 29, 30, 2, '#c9c0a8'); P.rect(19, 29, 30, 1, '#e2dac4');   // the hatch, its ledge
    if (open) { for (let x = 0; x < 32; x++) { const p = Math.floor(x / 4) % 2 === 0; P.px(18 + x, 13, p ? pink : '#ffffff'); P.px(18 + x, 14, p ? pink : '#ffffff'); P.px(18 + x, 15, p ? pinkD : '#e8e2d4'); if (x % 4 === 1) P.px(18 + x, 16, p ? pinkD : '#e8e2d4'); } }   // the awning, scalloped
    else for (let y = 17; y < 29; y += 2) P.rect(20, y, 28, 1, '#c4baa0');   // shuttered
    if (open) { for (let k = 0; k < 4; k++) { const x = 23 + k * 6, c = ['#f08aa6', '#f6e2b0', '#9bd47a', '#8a5a3a'][k]; P.rect(x, 25, 4, 4, '#f4f1ea'); P.rect(x, 24, 4, 2, c); P.px(x + 1, 24, '#ffffff'); } }   // tubs on show behind the glass
    if (open && server) { P.rect(30, 17, 8, 8, '#f0c8a0'); P.rect(29, 16, 10, 3, '#5a3a24'); P.px(32, 20, dark); P.px(35, 20, dark); P.rect(32, 22, 4, 1, '#c97a6a'); P.rect(28, 25, 12, 4, '#ffffff'); P.rect(28, 25, 12, 1, pink); }   // the server, an apron
    if (open) { P.rect(42, 26, 3, 3, '#e8b56a'); P.px(42, 25, pink); P.px(43, 24, pink); P.px(44, 25, '#fff4f8'); }   // a cone on the ledge
    P.rect(51, 16, 8, 12, '#ffffff'); P.rect(51, 16, 8, 1, '#e8e2d4'); for (let k = 0; k < 4; k++) P.rect(52, 18 + k * 2, k % 2 ? 4 : 6, 1, [pink, mintD, pinkD, '#8a5a3a'][k]);   // the menu board
    P.rect(33, 0, 12, 6, pink); P.rect(34, 0, 10, 1, '#ffc2d2'); P.px(42, 1, '#fff4f8'); P.px(36, 2, '#ffc2d2'); P.rect(32, 4, 14, 2, pinkD);   // the cone sign: its scoop
    P.rect(34, 6, 10, 2, '#e8b56a'); P.rect(35, 8, 8, 1, '#d49a50'); P.rect(36, 9, 6, 1, '#c98a40'); P.rect(37, 10, 4, 1, '#b97a34'); P.px(38, 7, '#b97a34'); P.px(40, 8, '#b97a34');   // its wafer
    P.rect(38, 10, 2, 2, bodyD);   // on its post
  });
}
export const iceTruckIcon = () => { const c = iceTruckSprite(true, false, 0), n = 64; return sprite('icetruck-icon2', n, n, (P, ctx) => ctx.drawImage(c, 0, 10)); };
// Build 363: the butter churn (16×24): an oak barrel on a stand, bound with iron, a crank on its side turned by a small
// motor; `milk` shows at the bung, `made` a block on the board beside it, `frame` turns the crank
// Build 650: the brewery. The mash tun, a wide oak tub with iron bands and a tap, steam when it mashes; the copper, a
// bellied kettle in copper with a lid and a tap, a flame under it and bubbles when it boils; a bottle of ale with a label
export function tunSprite(malt = false, wort = false, mashing = false, frame = 0) {
  return sprite(`mashtun${malt ? 1 : 0}${wort ? 1 : 0}${mashing ? frame % 4 : 9}`, 16, 24, P => {
    const w = '#8a5e32', wl = '#b8884e', wd = '#5e3d1e', iron = '#4a4e58', ironHi = '#7d8494';
    P.rect(1, 22, 14, 2, 'rgba(30,20,10,0.28)'); P.rect(2, 19, 2, 3, wd); P.rect(12, 19, 2, 3, wd);   // the feet
    P.rect(1, 8, 14, 11, w); P.rect(1, 8, 1, 11, wd); P.rect(14, 8, 1, 11, wd); P.rect(3, 8, 2, 11, wl); P.rect(11, 8, 2, 11, wd); for (const x of [5, 8]) P.rect(x, 8, 1, 11, wd);   // the staves
    for (const y of [10, 16]) { P.rect(1, y, 14, 1, iron); P.px(3, y, ironHi); } P.rect(0, 7, 16, 1, wd); P.rect(1, 6, 14, 1, wl);   // the bands and the rim
    P.rect(1, 6, 14, 1, malt || wort ? (wort ? '#c9962e' : '#c9b070') : '#3a2a16'); if (malt && !wort) { P.rect(3, 5, 10, 1, '#d9c48a'); P.rect(5, 4, 6, 1, '#c9b070'); P.px(4, 5, '#e8d8a8'); P.px(8, 4, '#e8d8a8'); P.px(11, 5, '#8a6a3a'); }   // what is in it: a heap of malt, tan with pale grains, or the wort's gold (653: tan, not a white blob)
    P.rect(13, 14, 2, 2, iron); P.px(15, 15, ironHi);   // the tap
    if (mashing) { const k = frame % 4; P.px(5 + k, 3 - (k % 2), '#f0f0f0'); P.px(9 - k, 2 + (k % 2), '#d8d8d8'); P.px(7, 1, '#eeeeee'); }   // steam
  }, 'own');
}
export function copperSprite(wort = false, boiling = false, done = false, frame = 0) {
  return sprite(`copper${wort ? 1 : 0}${boiling ? frame % 4 : 9}${done ? 1 : 0}`, 16, 24, P => {
    const cu = '#b5652c', cuHi = '#e08c48', cuLo = '#7a3f18', iron = '#4a4e58', brick = '#8a4a3a', brickLo = '#5e3024';
    P.rect(1, 22, 14, 2, 'rgba(30,20,10,0.28)'); P.rect(2, 17, 12, 5, brick); P.rect(2, 17, 12, 1, '#a65d48'); for (const y of [19, 21]) P.rect(2, y, 12, 1, brickLo); P.rect(6, 18, 4, 3, '#2a1a12');   // the brick hearth and its mouth
    P.rect(2, 8, 12, 9, cu); P.rect(3, 7, 10, 1, cu); P.rect(1, 10, 1, 6, cuLo); P.rect(14, 10, 1, 6, cuLo); P.rect(2, 16, 12, 1, cuLo); P.rect(3, 9, 2, 6, cuHi); P.rect(11, 9, 2, 7, cuLo); P.px(4, 8, '#f3b078');   // the belly, lit from the left
    P.rect(4, 5, 8, 2, cuLo); P.rect(5, 4, 6, 1, cu); P.rect(7, 3, 2, 1, iron);   // the lid and its knob
    P.rect(13, 12, 2, 2, iron); P.px(15, 13, '#7d8494');   // the tap
    if (boiling) { const k = frame % 4, fl = ['#ffd24a', '#ff9a2e', '#ffd24a', '#ff6a2e'][k]; P.rect(7, 19 + (k % 2), 2, 2 - (k % 2), fl); P.px(6, 20, '#ff6a2e'); P.px(9, 20, '#ff6a2e'); P.px(5 + k, 2, '#f0f0f0'); P.px(10 - k, 1 + (k % 2), '#e0e0e0'); }   // the flame and the steam
    else if (done || wort) { P.rect(6, 19, 4, 1, '#5a3a2a'); }   // the embers out
  }, 'own');
}
export function caskIcon(colours = null, empty = false) {   /* Build 657: an empty cask shows its open bung hole, dark. 663: a full one has its head painted in the drink's colour */
  const [h, sa, li] = colours?.[0] || [38, 0.8, 0.45], paint = hsl(h, Math.max(0.5, sa), Math.min(0.55, Math.max(0.3, li)));
  return sprite(`cask${empty ? 'E' : Math.round(h) + ':' + Math.round(sa * 100) + ':' + Math.round(li * 100)}`, 16, 16, P => {
    P.rect(2, 3, 12, 11, '#8a5e32'); P.rect(3, 2, 10, 1, '#b8884e'); P.rect(3, 14, 10, 1, '#5e3d1e'); P.rect(2, 3, 1, 11, '#5e3d1e'); P.rect(4, 3, 2, 11, '#b8884e');
    for (const y of [5, 11]) { P.rect(2, y, 12, 1, '#4a4e58'); P.px(4, y, '#7d8494'); }
    if (empty) P.rect(7, 7, 2, 2, '#2a1a0e'); else { P.rect(5, 6, 6, 5, paint); P.rect(5, 6, 1, 5, hsl(h, Math.max(0.5, sa), Math.min(0.7, li + 0.18))); P.rect(7, 8, 2, 1, '#2a1a0e'); }   /* the painted head, the bung in it */
    P.rect(3, 15, 10, 1, 'rgba(30,20,10,0.2)');
  }, 'own');
}
// Build 663 (Cillian): a 24×24 bottle in dark green glass, symmetrical, with a clear band in the middle that shows the drink
// (pale, amber, stout, or a cross's colour), a yellow cap, and a small label with a dot of the drink under the band. 18 rows of
// the 24, so it sits in a pocket like the loaves and jars rather than filling the slot
export function aleBottleIcon(colours = null, stage = null) {
  const [h, sa, li] = colours?.[0] || [38, 0.8, 0.45], neck = stage && stage !== 'young' && stage !== 'flat' && LABEL_BY_STAGE[stage];
  return sprite(`alebottle24:${Math.round(h)}:${Math.round(sa * 100)}:${Math.round(li * 100)}${neck ? ':' + stage : ''}`, 24, 24, P => {
    const g = hsl(h, sa, Math.min(0.5, li)), gHi = hsl(h, sa, Math.min(0.72, li + 0.2)), gSh = hsl(h, sa, Math.max(0.1, li - 0.08)), gr = '#1f4d2b', grHi = '#3f8552', grSh = '#1a4226';
    P.rect(10, 3, 4, 2, '#f6c453'); P.rect(10, 3, 3, 1, '#ffe08a'); P.rect(13, 4, 1, 1, '#d9a63a');   /* the cap, lit from the left */
    P.rect(10, 5, 4, 3, gr); P.rect(10, 5, 1, 3, grHi); P.rect(13, 5, 1, 3, grSh); P.rect(9, 8, 6, 1, gr);   /* the neck, the shoulder */
    P.rect(8, 9, 8, 12, gr); P.rect(9, 9, 1, 12, grHi); P.rect(15, 9, 1, 12, grSh);   /* the body: a light column on the left, a soft shade on the right; rows 3 to 20, two clear rows above and below with the outline */
    P.rect(8, 11, 8, 6, g); P.rect(9, 11, 1, 6, gHi); P.rect(15, 11, 1, 6, gSh);   /* the clear band shows the drink */
    if (neck) { P.rect(10, 6, 4, 2, neck[0]); P.rect(10, 7, 4, 1, neck[1]); }   /* 706: aged past young, a neck label in its stage's colour */
  }, 'own');
}
export function aleBottleHeld(colours = null) {   /* Build 663: the bottle at 8 px for the hand and the ground, drawn as its own, not the 24 shrunk (that made the outline thick and uneven) */
  const [h, sa, li] = colours?.[0] || [38, 0.8, 0.45];
  return sprite(`alebottle8:${Math.round(h)}:${Math.round(sa * 100)}:${Math.round(li * 100)}`, 8, 8, P => {
    P.rect(4, 1, 1, 1, '#f6c453'); P.rect(4, 2, 1, 1, '#1f4d2b'); P.rect(3, 3, 3, 4, '#1f4d2b'); P.rect(3, 3, 1, 4, '#3f8552');   /* cap, neck, a body three wide with a light column; rows 1 to 6 so the outline has its row above and below */
    P.rect(3, 4, 3, 2, hsl(h, sa, Math.min(0.5, li))); P.rect(3, 4, 1, 2, hsl(h, sa, Math.min(0.72, li + 0.2)));   /* the clear band */
  }, 'own');
}
export const BAR_ALE = [[30, 0.85, 0.45]];   // Build 663: the bar's own ale, amber, in the same bottle (the mug is gone)
// Build 699 (Cillian, the sheet of 696/698): a bottle for each drink. Wine tall and slim in dark olive glass with a foil over
// the cork; cider squat in clear glass that shows the drink all through, a swing top; root beer a brown longneck with a red
// crown; mead a cream stoneware jug, dipped brown at the foot. Ale keeps its green bottle. The kind is the cask's brewKind,
// or read off the name for bottles made before it was kept
export const bottleKindOf = it => { const m = /\b(wine|cider|root beer|mead)\b/i.exec(it?.brewKind || it?.name || ''); return m ? m[1].toLowerCase() : 'ale'; };
const bandOf = (P, x, y, w, h, [hh, sa, li]) => { P.rect(x, y, w, h, hsl(hh, sa, Math.min(0.5, li))); P.rect(x + 1, y, 1, h, hsl(hh, sa, Math.min(0.72, li + 0.2))); P.rect(x + w - 1, y, 1, h, hsl(hh, sa, Math.max(0.1, li - 0.08))); };
const keyOf = (k, [h, sa, li]) => `${k}:${Math.round(h)}:${Math.round(sa * 100)}:${Math.round(li * 100)}`;
// Build 705 (Cillian chose option 1): a wine's label takes its age, young cream to reserve gold in the cask's stage colours, the wine's
// own colour a dot on it; the foil over the cork its rarity, red, green, silver, gold, and the rarest gold under a wax seal
export const LABEL_BY_STAGE = { flat: ['#e9dfc8', '#8a7a5a'], young: ['#e9dfc8', '#8a7a5a'], conditioned: ['#a8d48e', '#3f7a1f'], aged: ['#94bfe8', '#2a5f9a'], vintage: ['#cfa4e6', '#7a2a9a'], reserve: ['#f2c445', '#a86a00'] };
export const FOIL_BY_RANK = [['#8c2f39', '#b8505a'], ['#3f7a1f', '#6aa84a'], ['#9aa4ae', '#d8dee4'], ['#c9962a', '#f2d06a'], ['#c9962a', '#f2d06a']];
function wineBottleIcon(c, stage = 'young', rank = 0) {
  const [L, E] = LABEL_BY_STAGE[stage] || LABEL_BY_STAGE.young, [fo, foHi] = FOIL_BY_RANK[rank] || FOIL_BY_RANK[0];
  return sprite(keyOf(`winebottle24:${stage}:${rank}`, c), 24, 24, P => { const gl = '#26331f', hi = '#4a5e3a', sh = '#1c2717';
    P.rect(11, 2, 2, 5, fo); P.px(11, 2, foHi); P.rect(11, 3, 1, 3, foHi);   /* the foil over the cork: how rare */
    if (rank >= 4) { P.rect(10, 2, 4, 3, '#9a1c24'); P.px(10, 2, '#c8404a'); P.px(13, 5, '#9a1c24'); P.px(13, 6, '#9a1c24'); }   /* the rarest, sealed in wax */
    P.rect(11, 7, 2, 3, gl); P.px(11, 7, hi); P.rect(10, 10, 4, 1, gl); P.rect(9, 11, 6, 10, gl); P.rect(10, 11, 1, 10, hi); P.rect(14, 11, 1, 10, sh);   /* the long neck, the slim body */
    P.rect(9, 13, 6, 6, L); P.rect(9, 13, 6, 1, E); P.rect(9, 18, 6, 1, E); P.rect(10, 15, 4, 2, hsl(c[0], c[1], Math.min(0.5, c[2])));   /* the label: how old; the wine a dot on it */
  }, 'own');
}
// Build 706 (Cillian: the age label on every drink): cider, root beer and mead carry a label in the cask's stage colours like the wine,
// the drink a dot on it; ale keeps its clear band (no label on the body, 663) and wears a neck label once it has aged past young
const ageLabel = (P, x, y, w, h, stage, c) => { const [L, E] = LABEL_BY_STAGE[stage] || LABEL_BY_STAGE.young; P.rect(x, y, w, h, E); P.rect(x + 1, y + 1, w - 2, h - 2, L); P.rect(x + (w - 4) / 2 + 0, y + 2, 4, h - 4, hsl(c[0], c[1], Math.min(0.5, c[2]))); };   /* the drink a dot, the label round it */
function ciderBottleIcon(c, stage = 'young', rank = 0) {   /* 711: its swing top's seal in the rarity's colour, as the wine's foil */
  return sprite(keyOf(`ciderbottle24:${stage}:${rank}`, c), 24, 24, P => { const [hh, sa, li] = c, d = hsl(hh, sa, Math.min(0.55, li)), dHi = hsl(hh, sa, Math.min(0.8, li + 0.22)), dSh = hsl(hh, sa, Math.max(0.15, li - 0.12)), rim = '#d7e3d0', wire = '#8a8f96', [seal, sealHi] = FOIL_BY_RANK[rank] || FOIL_BY_RANK[0];
    P.rect(10, 4, 4, 2, seal); P.rect(10, 4, 2, 1, sealHi); if (rank >= 4) P.rect(9, 3, 6, 1, '#f2d06a'); P.px(9, 6, wire); P.px(14, 6, wire); P.px(9, 7, wire); P.px(14, 7, wire);   /* the swing top and its wire */
    P.rect(10, 6, 4, 3, rim); P.rect(10, 6, 1, 3, '#f0f6ec'); P.rect(9, 9, 6, 1, rim); P.rect(7, 10, 10, 1, rim);   /* clear glass at the neck */
    P.rect(6, 11, 12, 10, d); P.rect(7, 11, 2, 10, dHi); P.rect(17, 11, 1, 10, dSh); P.rect(6, 11, 12, 1, rim); P.rect(7, 11, 2, 1, '#f0f6ec');   /* the drink all through */
    ageLabel(P, 9, 13, 6, 6, stage, c); }, 'own');   /* 706: its age */
}
function rootBottleIcon(c, stage = 'young') {
  return sprite(keyOf(`rootbottle24:${stage}`, c), 24, 24, P => { const gl = '#5a3418', hi = '#8a5a30', sh = '#432612';
    P.rect(10, 3, 4, 2, '#c8553d'); P.rect(10, 3, 2, 1, '#e07a5f'); P.rect(13, 4, 1, 1, '#9a3a2a');   /* the red crown */
    P.rect(11, 5, 2, 2, gl); P.rect(10, 7, 4, 2, gl); P.px(10, 7, hi); P.rect(11, 9, 2, 1, gl); P.rect(9, 10, 6, 1, gl); P.rect(8, 11, 8, 10, gl); P.rect(9, 11, 1, 10, hi); P.rect(15, 11, 1, 10, sh);   /* the longneck and its bulge */
    ageLabel(P, 8, 13, 8, 6, stage, c); }, 'own');   /* 706: the label, its age */
}
function meadJugIcon(c, stage = 'young') {
  return sprite(keyOf(`meadjug24:${stage}`, c), 24, 24, P => { const cr = '#e0c48e', crHi = '#f1dcae', crSh = '#b99a63', br = '#7a4a26', brHi = '#9a6438', cork = '#b08050';
    P.rect(10, 3, 4, 2, cork); P.rect(10, 3, 2, 1, '#cfa070'); P.rect(10, 5, 4, 2, cr); P.px(10, 5, crHi);   /* the cork, the neck */
    P.rect(8, 7, 8, 1, cr); P.rect(7, 8, 10, 1, cr); P.rect(6, 9, 12, 7, cr); P.rect(7, 8, 2, 8, crHi); P.rect(17, 9, 1, 7, crSh);   /* the cream glaze */
    P.rect(6, 16, 12, 3, br); P.rect(7, 19, 10, 2, br); P.rect(7, 16, 2, 5, brHi);   /* the dipped brown foot */
    P.rect(18, 9, 2, 1, crSh); P.rect(19, 10, 1, 4, crSh); P.rect(18, 14, 2, 1, crSh);   /* the handle */
    ageLabel(P, 9, 9, 6, 6, stage, c); }, 'own');   /* 706: a paper label on the glaze, its age */
}
function drinkHeld(k, c, lab = null, foil = null) {   /* the 8 px ones for the hand and the ground: shape and glass only (705: a wine's label and foil) */
  const key = keyOf(`drink8${k}:${lab}:${foil}`, c); if (cache.has(key)) return cache.get(key);
  const [cv, ctx] = makeCanvas(8, 8), P = pixelDrawer(ctx), [hh, sa, li] = c, d = hsl(hh, sa, Math.min(0.5, li)), dHi = hsl(hh, sa, Math.min(0.72, li + 0.2));
  if (k === 'wine') { P.rect(3, 3, 3, 4, '#26331f'); P.rect(3, 3, 1, 4, '#4a5e3a'); P.rect(3, 4, 3, 2, lab || d); P.px(4, 4, d); P.px(4, 5, d); }   /* 705: the label's colour, the wine a dot */
  if (k === 'cider') { P.rect(3, 2, 2, 1, '#c8553d'); P.rect(2, 3, 4, 4, d); P.rect(2, 3, 1, 4, dHi); P.rect(2, 3, 4, 1, '#d7e3d0'); }
  if (k === 'root beer') { P.px(4, 1, '#c8553d'); P.px(4, 2, '#5a3418'); P.rect(3, 3, 3, 4, '#5a3418'); P.rect(3, 4, 3, 2, d); P.rect(3, 3, 1, 4, '#8a5a30'); }
  if (k === 'mead') { P.rect(3, 1, 2, 1, '#b08050'); P.rect(2, 2, 4, 3, '#e0c48e'); P.rect(2, 5, 4, 2, '#7a4a26'); P.rect(2, 4, 4, 1, d); P.px(6, 3, '#b99a63'); }
  ownOutline(ctx, 8, 8);
  if (k === 'wine') { P.px(4, 0, '#2a1a12'); P.px(4, 1, foil || '#8c2f39'); P.px(4, 2, '#26331f'); }   /* the neck drawn after the outline: one pixel wide, a dark cap (Cillian: skinnier at the top) */
  cache.set(key, cv); return cv;
}
export function drinkBottleIcon(it) {
  const k = bottleKindOf(it), c = it?.colours?.[0] || [38, 0.8, 0.45];
  return k === 'wine' ? wineBottleIcon(c, it?.stage, it?.rank || 0) : k === 'cider' ? ciderBottleIcon(c, it?.stage || 'young', it?.rank || 0) : k === 'root beer' ? rootBottleIcon(c, it?.stage || 'young') : k === 'mead' ? meadJugIcon(c, it?.stage || 'young') : aleBottleIcon(it?.colours, it?.stage);
}
export function drinkBottleHeld(it) { const k = bottleKindOf(it); return k === 'ale' ? aleBottleHeld(it?.colours) : k === 'wine' ? drinkHeld(k, it?.colours?.[0] || [350, 0.6, 0.3], (LABEL_BY_STAGE[it?.stage] || LABEL_BY_STAGE.young)[0], (FOIL_BY_RANK[it?.rank || 0] || FOIL_BY_RANK[0])[0]) : drinkHeld(k, it?.colours?.[0] || [38, 0.8, 0.45]); }
export function churnSprite(milk = false, made = false, frame = 0) {
  return sprite(`churn${milk ? 1 : 0}${made ? 1 : 0}:${frame % 4}`, 16, 24, P => {
    const w = '#9a6a3a', wl = '#c08a50', wd = '#6a4522', iron = '#4a4e58', ironHi = '#7d8494';
    P.rect(1, 22, 14, 2, 'rgba(30,20,10,0.28)');
    P.rect(2, 16, 2, 6, wd); P.rect(12, 16, 2, 6, wd); P.rect(2, 19, 12, 1, wd);   // the stand
    P.rect(3, 5, 10, 11, w); P.rect(2, 7, 1, 7, wd); P.rect(13, 7, 1, 7, wd); P.rect(4, 5, 2, 11, wl); P.rect(11, 5, 2, 11, wd);   // the barrel
    for (const y of [6, 10, 14]) { P.rect(2, y, 12, 1, iron); P.px(4, y, ironHi); }
    P.rect(5, 3, 6, 2, wd); P.rect(6, 2, 4, 1, w); if (milk) P.rect(7, 2, 2, 1, '#f6f4ee');   // the lid and bung
    const a = [[0, -3], [3, 0], [0, 3], [-3, 0]][frame % 4]; P.rect(14, 9, 1, 2, iron); P.px(14 + Math.sign(a[0]), 10 + Math.sign(a[1]) * 2, ironHi); P.px(15, 10 + Math.sign(a[1]) * 2 || 10, '#b8b0a0');   // the crank
    if (made) { P.rect(0, 17, 5, 3, '#c9a46a'); P.rect(1, 16, 3, 2, '#f2d77a'); P.px(1, 16, '#fbe9a8'); }   // a block on the board
  }, 'own');
}
// Build 363: a block of butter (unwrapped), a packet of it (wrapped in paper under your label), and the paper
// Build 603: the plain block of butter (the packet is its own icon); Build 604 (Cillian: the paper under it was
// unclear): no paper, the block alone and bigger, its top and near end lit, the far side shaded. Build 610 (Cillian:
// raw butter is just a block): the pat that stood in front is gone, the block fills the frame
export const butterIcon = () => sprite('butter-block4', 24, 24, P => {
  P.rect(2, 8, 17, 12, '#f0cf6a'); P.rect(2, 8, 17, 1, '#f6dc84'); P.rect(2, 8, 1, 12, '#f8dc80'); P.rect(3, 19, 16, 1, '#d8b450');   // the front
  P.rect(4, 5, 17, 3, '#fbe6a0'); P.rect(3, 7, 1, 1, '#fbe6a0'); P.rect(5, 5, 15, 1, '#fff0b8'); P.rect(19, 8, 2, 12, '#c9a443'); P.rect(20, 7, 1, 1, '#c9a443'); P.rect(21, 6, 1, 13, '#b8923a');   // the top, the far side
}, 'own');
export const bpaperIcon = () => sprite('butter-paper', 16, 16, P => { for (let i = 0; i < 3; i++) { P.rect(3 - i, 5 + i * 2, 11, 5, i === 2 ? '#fbf8ef' : '#e8e2d2'); P.rect(3 - i, 5 + i * 2, 11, 1, '#ffffff'); } P.rect(4, 11, 6, 1, '#d6b45a'); });
// The yeast crock (16×18): a salt-glazed stoneware jar with a cloth over it. stage empty / fruit / pulp / ferment / strain / live; fill 0..3; frame bubbles
export function crockSprite(stage = 'empty', fill = 0, frame = 0) {
  return sprite(`crock${stage}${fill}${frame}`, 16, 18, P => {
    const c = '#b98a5a', hi = '#dcb384', lo = '#8a6238', dk = '#5f4224', blue = '#3f5f8a';
    P.rect(2, 16, 12, 2, 'rgba(30,20,10,0.28)');
    P.rect(2, 5, 12, 11, c); P.rect(1, 7, 1, 7, lo); P.rect(14, 7, 1, 7, dk); P.rect(3, 16, 10, 1, dk); P.rect(2, 6, 2, 9, hi); P.rect(12, 6, 2, 10, lo); P.rect(2, 15, 12, 1, lo);
    P.rect(2, 4, 12, 2, hi); P.rect(3, 4, 10, 1, '#efd0a4'); P.rect(0, 8, 1, 3, lo); P.rect(15, 8, 1, 3, dk);   // rim, lugs
    P.rect(5, 9, 6, 1, blue); P.px(5, 10, blue); P.px(10, 10, blue); P.px(7, 11, blue); P.px(8, 11, blue);   // a blue glaze mark
    P.rect(4, 4, 8, 1, dk);
    if (stage === 'fruit') { for (const [x, y, k] of [[4, 3, '#c8323f'], [6, 2, '#e0505a'], [8, 3, '#c8323f'], [10, 2, '#5a6fc0']]) { P.rect(x, y, 2, 2, k); P.px(x, y, 'rgba(255,255,255,0.5)'); } }
    if (stage === 'pulp') { P.rect(4, 4, 8, 1, '#b8405a'); P.px(6, 3, '#d8607a'); P.px(9, 3, '#b8405a'); }
    if (stage === 'ferment' || stage === 'strain') { P.rect(2, 2, 12, 2, '#efe6d2'); P.rect(1, 4, 14, 2, '#dccfb0'); P.rect(2, 6, 12, 1, '#a0432f'); P.px(13, 7, '#a0432f'); P.px(14, 8, '#a0432f'); P.rect(4, 1, 8, 1, '#fbf6e8'); for (const x of [4, 7, 10]) P.px(x, 3, '#c9bb96');   // the cloth and its string
      if (stage === 'ferment') { P.px(5 + frame * 2, 0, '#f6efe0'); P.px(10 - frame, 0 + frame % 2, '#e2d4b4'); } else { P.rect(6, 0, 4, 1, '#f6efe0'); P.px(7, 1, '#f6efe0'); } }
    if (stage === 'live') { P.rect(4, 3, 8, 2, '#f1e3bd'); P.rect(5, 2, 6, 1, fill > 1 ? '#faf0d4' : 'rgba(0,0,0,0)'); if (fill > 2) P.rect(4, 2, 8, 1, '#faf0d4'); P.px(5 + frame * 2, 3, '#fffaf0'); P.px(10 - frame, 3, '#d9c592'); P.px(7, fill > 1 ? 2 : 3, '#d9c592'); }
  }, 'own');
}
// The mixing bowl (16×22): a scrubbed table with a big cream bowl. stage empty / flour / wet / dough / rise; rise 0..4 how far the dough stands up; c the flour's colour
export function bowlSprite(stage = 'empty', rise = 0, c = null) {
  return sprite(`bowl${stage}${rise}${ckey(c)}`, 16, 22, P => {
    const w = '#c9a06a', wl = '#e2bf88', wd = '#8f6a3c', dk = '#6a4c28', b = '#f0e8d6', bl = '#ffffff', bd = '#c9bda0', blue = '#5a86b0';
    P.rect(1, 20, 14, 2, 'rgba(30,20,10,0.28)');
    P.rect(0, 12, 16, 3, w); P.rect(0, 12, 16, 1, wl); P.rect(0, 14, 16, 1, wd); P.rect(1, 15, 2, 6, wd); P.rect(13, 15, 2, 6, dk); P.rect(3, 15, 10, 1, dk); P.rect(3, 18, 10, 1, wd);   // the table
    P.rect(5, 16, 1, 2, '#8b93a6'); P.rect(9, 16, 1, 2, '#b07a3e');   // a whisk and spoon on hooks
    const col = c || [38, 0.4, 0.85];
    if (stage === 'dough' || stage === 'rise') { const h = stage === 'rise' ? rise : 1; for (let i = 0; i < h + 1; i++) { const wd2 = 10 - Math.max(0, i - 1) * 2; if (wd2 > 2) P.rect(8 - wd2 / 2, 6 - i, wd2, 1, tint(col, i === h ? 0.1 : 0.02)); } P.px(6, 6 - h, tint(col, 0.14)); P.px(10, 6, tint(col, -0.1)); }
    P.rect(2, 6, 12, 2, b); P.rect(3, 8, 10, 2, b); P.rect(4, 10, 8, 1, b); P.rect(5, 11, 6, 1, bd); P.rect(2, 6, 12, 1, bl); P.rect(3, 8, 10, 1, blue); P.rect(12, 7, 2, 2, bd); P.rect(11, 9, 2, 1, bd); P.px(4, 9, bl);   // the bowl and its blue band
    if (stage === 'flour') { P.rect(3, 6, 10, 1, tint(col)); P.rect(5, 5, 6, 1, tint(col, 0.05)); P.rect(7, 4, 2, 1, tint(col, 0.1)); }
    if (stage === 'wet') { P.rect(3, 6, 10, 1, tint(col, -0.12)); P.rect(6, 5, 5, 1, tint(col, -0.04)); P.px(5, 6, '#9bd3ee'); P.px(10, 6, '#9bd3ee'); }
  }, 'own');
}
// The oven (16×26): a whitewashed brick oven: a domed top, a chimney, an arched mouth that glows with the heat and shows the tray
export function ovenSprite(heat = 0, bread = null, burnt = false, pie = null, cake = 0) {
  return sprite(`oven${heat}${ckey(bread)}${burnt ? 1 : 0}${pie ? 'p' + ckey(pie) : ''}${cake ? 'c' + cake : ''}`, 16, 26, P => {
    const b = '#c8704a', bl = '#dc8f66', bd = '#96492e', g = '#7a3a24', st = '#8f8a80', sl = '#b8b2a6';
    P.rect(0, 24, 16, 2, 'rgba(30,20,10,0.28)');
    P.rect(10, 0, 4, 8, b); P.rect(10, 0, 4, 1, sl); P.rect(9, 1, 6, 1, st); P.rect(13, 2, 1, 6, bd); P.px(11, 4, bd);   // the chimney
    P.rect(3, 5, 10, 2, b); P.rect(2, 7, 12, 2, b); P.rect(1, 9, 14, 12, b); P.rect(3, 5, 8, 1, bl); P.rect(2, 7, 1, 2, bl); P.rect(1, 9, 1, 12, bl); P.rect(14, 9, 1, 12, bd);   // the dome and body
    for (let y = 7; y < 21; y += 3) for (let x = (y % 2 ? 3 : 5); x < 14; x += 4) P.px(x, y, bd);   // brick joints
    P.rect(0, 21, 16, 3, st); P.rect(0, 21, 16, 1, sl); P.rect(0, 23, 16, 1, '#6a665e');   // the hearth stone
    const glow = ['#2a1a14', '#7a2f14', '#d0601e', '#f59a34'][heat];
    P.rect(4, 11, 8, 1, g); P.rect(3, 12, 10, 8, g); P.rect(5, 11, 6, 1, glow); P.rect(4, 12, 8, 8, glow);
    if (heat) { P.rect(5, 13, 6, 2, ['', '#a8441a', '#f08a2a', '#ffd27a'][heat]); P.px(4, 18, '#ffd27a'); P.px(11, 17, '#ffd27a'); }
    P.rect(4, 18, 8, 1, '#4a4a52');   // the tray
    if (burnt) { P.rect(5, 16, 3, 2, '#1a1410'); P.rect(9, 16, 2, 2, '#1a1410'); }
    else if (bread && cake) for (let i = 0; i < Math.min(2, cake); i++) { const x = cake > 1 ? 4 + i * 5 : 6; P.rect(x, 16, 4, 2, '#9aa3b2'); P.rect(x, 16, 1, 2, '#dfe5ee'); P.rect(x, 15, 4, 1, tint(bread, 0.06)); P.px(x + 1, 14, tint(bread, 0.12)); P.px(x + 2, 14, tint(bread, 0.06)); }   /* Build 834: cake tins */
    else if (bread && pie) { P.rect(4, 16, 8, 2, tint(bread)); P.rect(5, 15, 6, 1, tint(bread, 0.1)); P.px(6, 16, tint(pie)); P.px(9, 16, tint(pie)); P.rect(4, 17, 8, 1, tint(bread, -0.12)); }   // Build 294: a pie
    else if (bread) { P.rect(4, 16, 3, 2, tint(bread)); P.rect(9, 16, 3, 2, tint(bread)); P.rect(5, 15, 2, 1, tint(bread, 0.08)); P.rect(9, 15, 2, 1, tint(bread, 0.08)); }
    P.rect(4, 20, 8, 1, '#4a3024');
  }, 'own');
}
// breads (16×16) in a paper bag under your label. colours: [crust, fleck of what is in it]
// flour (16×16): a tied cotton sack, a scoop of it showing in its own colour
// Build 603: flour: an open cloth sack with its top rolled down, the flour heaped in it in the grain's own colour, a
// seam up the side, the farm's label
export function flourIcon(c = [38, 0.5, 0.85]) {
  return sprite('flour2' + ckey(c), 24, 24, P => {
    P.rect(4, 11, 16, 10, '#e6dcc6'); P.rect(4, 11, 1, 10, '#f8f2e4'); P.rect(18, 11, 2, 10, '#bfb293'); P.rect(19, 11, 1, 10, '#ab9e80'); P.rect(5, 20, 14, 1, '#bfb293');   // the sack
    for (let y = 12; y < 20; y += 2) P.px(6, y, '#d5c9ad');   // the seam
    P.rect(3, 8, 18, 3, '#d8ccb0'); P.rect(3, 8, 18, 1, '#efe6d2'); P.rect(3, 10, 18, 1, '#bfb293'); P.rect(19, 9, 2, 1, '#bfb293');   // the cuff, rolled down
    P.rect(5, 6, 14, 2, tint(c)); P.rect(7, 5, 10, 1, tint(c, 0.04)); P.rect(9, 4, 6, 1, tint(c, 0.08)); P.px(8, 5, tint(c, 0.12)); P.px(10, 4, tint(c, 0.12)); P.rect(15, 7, 4, 1, tint(c, -0.08)); P.px(18, 6, tint(c, -0.08));   // the flour, heaped
    LABEL(P, 7, 14);
  }, 'own');
}
// Build 603: yeast: a glass jar of live culture, bubbles in it, a cloth over the mouth tied with string, the farm's label
export function yeastIcon() {
  return sprite('yeast2', 24, 24, P => {
    P.rect(6, 9, 12, 12, '#d8ecf2'); P.rect(7, 12, 10, 9, '#f1e3bd'); P.rect(7, 12, 10, 2, '#faf3de');   // the glass, the culture in it
    P.rect(6, 9, 1, 12, '#eef8fb'); P.rect(17, 9, 1, 12, '#8fb3c0'); P.rect(7, 20, 10, 1, '#c9b98a'); P.px(7, 10, '#ffffff'); P.px(7, 11, '#ffffff');   // the lit edge, the shaded edge, a shine
    P.px(10, 12, '#fffaf0'); P.px(14, 13, '#fffaf0'); P.px(8, 19, '#fffaf0'); P.px(15, 18, '#fffaf0'); P.px(12, 19, '#fffaf0'); P.px(9, 13, '#d9c592'); P.px(13, 18, '#d9c592');   // bubbles
    P.rect(5, 6, 14, 3, '#efe6d2'); P.rect(5, 6, 14, 1, '#fbf6e8'); P.px(5, 9, '#dccfb0'); P.px(18, 9, '#dccfb0'); P.px(11, 9, '#dccfb0'); P.rect(5, 8, 14, 1, '#a0432f'); P.px(19, 9, '#a0432f'); P.px(20, 10, '#a0432f');   // the cloth, its string and tail
    LABEL(P, 7, 14);
  }, 'own');
}
// Build 603: salt: a round blue card drum with a steel cap and a pour spout, its own white label (bought in, so not
// the farm's), grains spilt at its foot
export function saltIcon() {
  return sprite('salt2', 24, 24, P => {
    P.rect(6, 5, 12, 16, '#3f5f8a'); P.rect(6, 5, 2, 16, '#6a8ab8'); P.rect(6, 5, 1, 16, '#7f9fc8'); P.rect(16, 5, 2, 16, '#2a4266'); P.rect(7, 20, 10, 1, '#2a4266');   // the drum, lit left
    P.rect(6, 3, 12, 2, '#cfd6e0'); P.rect(6, 3, 12, 1, '#ffffff'); P.rect(16, 4, 2, 1, '#9aa3b2'); P.rect(14, 1, 3, 2, '#8b93a6'); P.px(14, 1, '#b8c0cc');   // the cap, the spout
    P.rect(8, 9, 8, 7, '#f6f1e4'); P.rect(9, 11, 6, 1, '#3f5f8a'); P.rect(9, 13, 6, 1, '#3f5f8a'); P.rect(8, 15, 8, 1, '#e0d8c4');   // its label
  }, 'own');
}
export function breadBagIcon() {
  return sprite('breadbag', 16, 16, P => {
    P.rect(3, 3, 10, 12, '#e9dcc0'); P.rect(3, 3, 1, 12, '#fbf3df'); P.rect(12, 3, 1, 12, '#c4b08a'); P.rect(3, 14, 10, 1, '#c4b08a'); for (let x = 3; x < 13; x += 2) P.px(x, 2, '#e9dcc0'); P.rect(4, 3, 8, 1, '#a89468'); P.rect(5, 4, 6, 1, '#8f7c52');
    P.rect(4, 8, 8, 4, '#4a7f3a'); P.rect(5, 9, 6, 1, '#fbf3df'); P.rect(6, 10, 4, 1, '#cfe0b8');
  });
}
// ---------- pies (Build 294) ----------
// a pie from a little above: an oval in its tin, the crimped crust round the edge, and on top the lid it has (closed with a
// slit, vented, a lattice over the filling, or open with the filling shining). P: the pixel drawer; (cx, cy) its middle;
// rx, ry its half-width and half-height; crust and fill: [h, s, l]; full: how full the filling (0..1) when open or latticed
export function drawPieTop(P, cx, cy, rx, ry, crust, fill, lid = 'closed', full = 1, raw = false, depth = 1) {
  const c = tint(crust), hi = tint(crust, 0.1), hi2 = tint(crust, 0.18), lo = tint(crust, -0.1), dk = tint(crust, -0.22), f = fill ? tint(fill) : null, fhi = fill ? tint(fill, 0.18) : null, flo = fill ? tint(fill, -0.14) : null;
  const ell = (rX, rY) => { const out = []; for (let y = -rY; y <= rY; y++) out.push([y, Math.max(0, Math.round(rX * Math.sqrt(Math.max(0, 1 - (y / (rY + 0.5)) ** 2))))]); return out; };
  const rows = ell(rx, ry);
  for (const [y, w] of rows) if (y >= 0) { P.rect(cx - w, cy + y + 1, w * 2, depth, '#8a8f99'); P.px(cx - w, cy + y + 1, '#b4b9c2'); P.px(cx + w - 1, cy + y + 1, '#5e636c'); }   // the tin's side below the rim
  for (const [y, w] of rows) P.rect(cx - w, cy + y, w * 2, 1, c);   // the crust's rim
  rows.forEach(([y, w], i) => { if (!w) return; P.px(cx - w, cy + y, i % 2 ? hi : c); P.px(cx + w - 1, cy + y, i % 2 ? lo : dk); });
  { const wt = rows[0][1], wb = rows[rows.length - 1][1]; for (let x = -wt + 1; x < wt - 1; x += 2) P.px(cx + x, cy - ry, hi2); for (let x = -wb + 1; x < wb - 1; x += 2) P.px(cx + x, cy + ry, lo); }   // the crimp along its edge
  const inner = ell(rx - 1, Math.max(1, ry - 1)), iy = Math.max(1, ry - 1);
  if (lid === 'closed' || lid === 'vented') {   // a lid: domed, lit from the top left
    for (const [y, w] of inner) if (w > 0) { P.rect(cx - w, cy + y, w * 2, 1, y < 0 ? hi : y > 0 ? lo : c); P.rect(cx - w, cy + y, Math.max(1, w), 1, y <= 0 ? hi2 : c); }
    if (lid === 'closed') { P.rect(cx - 1, cy, 3, 1, dk); P.px(cx - 1, cy - 1, hi2); }   // a slit for the steam
    else { const vw = Math.max(1, Math.round(rx / 7)), vh = Math.max(1, Math.round(ry / 5)); for (const dx of [-Math.floor(rx / 2), 0, Math.floor(rx / 2)]) { P.rect(cx + dx, cy - vh + 1, vw, vh, f || dk); P.rect(cx + dx, cy - vh, vw, 1, dk); } }   // vents, the filling showing
  } else {   // open or latticed: the filling, glossy
    const bit = (x, y) => { const v = Math.sin((Math.floor(x / 2) * 12.9898 + Math.floor(y / 2) * 78.233) + cx) * 43758.5453; return v - Math.floor(v); };   // part filled: pieces dropped in, in chunks of two pixels
    for (const [y, w] of inner) for (let x = -w; x < w; x++) P.px(cx + x, cy + y, f && full > 0 && (full >= 1 || bit(x, y) < full) ? (y > iy * 0.4 ? flo : (x + y) % 5 === 0 ? fhi : f) : tint(crust, raw ? 0.04 : -0.08));
    if (f && full > 0) { P.px(cx - Math.floor(rx / 3), cy - Math.max(0, iy - 1), fhi); P.px(cx + Math.floor(rx / 3), cy, fhi); }
    else if (!f) for (const [y, w] of inner) if (w > 0 && y < 0) P.px(cx - w, cy + y, dk);   // an empty case: its shadowed wall
    if (lid === 'lattice') { const st = Math.max(3, Math.round(rx / 3)), sw = st >= 5 ? 2 : 1, sy = Math.max(2, Math.round(iy / 2)), sh = sy >= 4 ? 2 : 1;   // strips across, then strips down woven over them
      for (const [y, w] of inner) if (w > 0 && (y + iy) % sy < sh) { P.rect(cx - w, cy + y, w * 2, 1, c); P.px(cx - w, cy + y, hi); }
      for (let x = -rx + 2; x < rx - 1; x += st) for (const [y, w] of inner) if (Math.abs(x) < w - 1) { P.rect(cx + x, cy + y, sw, 1, (y + iy) % sy < sh ? lo : hi); } }
  }
}
// an empty pie box, flat-packed (16×16)
export function pieBoxIcon() {
  return sprite('piebox', 16, 16, P => {
    const k = '#d9b98a', kl = '#ecd4a8', kd = '#a8885a'; P.rect(2, 4, 12, 3, kl); P.rect(2, 4, 12, 1, '#f6e6c4'); P.rect(1, 7, 14, 8, k); P.rect(1, 7, 14, 1, kl); P.rect(14, 8, 1, 7, kd); P.rect(1, 14, 14, 1, kd); P.rect(2, 6, 12, 1, kd);
    P.rect(4, 9, 8, 3, '#4a7f3a'); P.rect(5, 10, 6, 1, '#fbf3df'); P.rect(6, 5, 4, 1, '#c9a06a');
  });
}
// a tray of pastry, or of pies ready for the oven (16×16): two tins on it, lined with pastry, filled and closed if they are
export function pieTrayIcon(c = [38, 0.4, 0.82], fill = null, lid = null) {
  return sprite(`pietray${ckey(c)}${ckey(fill)}${lid}`, 16, 16, P => {
    P.rect(0, 11, 16, 3, '#5c6273'); P.rect(0, 11, 16, 1, '#a5adbd'); P.rect(1, 12, 14, 1, '#3f4452'); P.rect(0, 13, 16, 1, '#2e323d');
    for (const cx of [4, 12]) drawPieTop(P, cx, 8, 4, 2, c, fill, fill ? lid || 'closed' : null, fill ? 1 : 0, true, 1);
  });
}
// Build 835: the decorating table (16×22): a painted bench with a steel turning stand, the cake on it as it stands, piping bags on a rail
export function cakeTableSprite(n = 0, icing = null, edge = null) {
  return sprite(`caketable${n}${icing}${edge}`, 16, 22, P => {
    const w = '#8fb3ad', wl = '#b9d4cf', wd = '#64877f', dk = '#3f5b55', hue = k => CONFIG.kitchen.cake.colours[k].c; P.rect(1, 20, 14, 2, 'rgba(30,20,10,0.28)');
    P.rect(0, 12, 16, 3, '#e2bf88'); P.rect(0, 12, 16, 1, '#f3dcb0'); P.rect(0, 14, 16, 1, '#a87f49'); P.rect(1, 15, 14, 6, w); P.rect(1, 15, 14, 1, wd); P.rect(1, 16, 1, 5, wl); P.rect(14, 15, 1, 6, dk); P.rect(7, 16, 1, 5, wd); P.rect(8, 16, 1, 5, wl); P.px(5, 18, '#f3dcb0'); P.px(10, 18, '#f3dcb0'); P.rect(1, 20, 14, 1, dk);
    P.rect(6, 11, 4, 1, '#8b93a0'); P.rect(2, 10, 12, 1, '#dfe5ee'); P.rect(3, 11, 10, 1, '#8b93a0');
    const c = icing ? hue(icing) : [34, 0.58, 0.62], W = [10, 7, 4], h = n === 3 ? 3 : n === 2 ? 3 : 4; for (let i = 0; i < n; i++) { const q = W[i], x = 8 - Math.ceil(q / 2), y = 10 - h * (i + 1); P.rect(x, y, q, h, tint(c)); P.rect(x, y, 1, h, tint(c, 0.05)); P.rect(x + q - 2, y, 2, h, tint(c, -0.11)); P.rect(x, y, q, 1, icing ? tint(c, 0.06) : tint(c, 0.1)); if (edge) for (let a = 0; a < q; a += 2) { P.px(x + a, y, tint(hue(edge), 0.03)); P.px(x + a, y + h - 1, tint(hue(edge), -0.06)); } }
  }, 'own');
}
// a cake box, flat side up and empty (16×16): card with a clear front, no ribbon yet
export function emptyCakeBoxIcon() {
  return sprite('cakeboxempty', 16, 16, P => { const c = '#ead9b4', l = '#f8ecd0', d = '#c2a674'; P.rect(1, 5, 14, 10, c); P.rect(1, 5, 14, 1, l); P.rect(14, 6, 1, 9, d); P.rect(1, 14, 14, 1, d); P.rect(3, 7, 10, 6, '#8f7448'); P.rect(3, 7, 10, 1, '#6f5733'); P.rect(4, 8, 1, 3, '#d8ccb0'); P.rect(5, 8, 1, 1, '#d8ccb0'); P.rect(2, 2, 12, 3, l); P.rect(2, 4, 12, 1, d); P.rect(3, 1, 10, 1, c); }, 'own');
}
// Build 834: cake tins (16×16): round and straight-sided, steel, one behind the other; batter in them when they are filled
export function cakeTinIcon(n = 3, c = null) {
  return sprite(`caketin${n}${ckey(c)}`, 16, 16, P => {
    const tin = (x, y, w) => { P.rect(x + 1, y, w - 2, 1, '#e8edf4'); P.rect(x, y + 1, w, 2, '#c4ccd8'); P.rect(x + 1, y + 1, w - 2, 1, c ? '#f0cf78' : '#6d7686'); if (c) P.rect(x + 2, y + 1, 2, 1, '#fae6a8'); P.rect(x, y + 2, w, 1, '#dfe5ee'); P.rect(x, y + 3, w, 3, '#a3acba'); P.rect(x, y + 3, 2, 3, '#dfe5ee'); P.rect(x + w - 2, y + 3, 2, 3, '#7b8494'); P.rect(x + 1, y + 6, w - 2, 1, '#6d7686'); };
    if (n === 1) tin(2, 5, 12); else if (n === 2) { tin(4, 1, 11); tin(1, 7, 11); } else { tin(4, 0, 8); tin(7, 5, 9); tin(0, 8, 9); }
  }, 'own');
}
// one bare layer (16×16): a round of sponge, its flat golden top, the paler crumb at the side with air holes in it
export function cakeLayerIcon(c = [36, 0.6, 0.6]) {
  return sprite(`cakelayer${ckey(c)}`, 16, 16, P => {
    const t = tint(c), hi = tint(c, 0.09), lo = tint(c, -0.13), cr = tint([c[0] + 6, Math.max(0.3, c[1] - 0.05), Math.min(0.88, c[2] + 0.17)]), cd = tint([c[0] + 4, c[1], Math.min(0.8, c[2] + 0.06)]);
    P.rect(4, 4, 8, 1, hi); P.rect(2, 5, 12, 1, t); P.rect(1, 6, 14, 2, t); P.rect(2, 8, 12, 1, lo); P.rect(3, 5, 6, 1, hi); P.rect(2, 6, 4, 1, hi); P.px(9, 6, lo); P.px(12, 7, lo); P.px(6, 7, lo);
    P.rect(1, 8, 1, 4, cr); P.rect(14, 8, 1, 4, cd); P.rect(2, 9, 12, 3, cr); P.rect(11, 9, 3, 3, cd); P.rect(3, 12, 10, 1, lo); P.rect(1, 11, 2, 1, lo); P.rect(13, 11, 2, 1, lo); for (const [x, y] of [[4, 10], [7, 9], [9, 11], [12, 10], [6, 11]]) P.px(x, y, lo);
  }, 'own');
}
// icing (16×16): a cloth piping bag full of it, twisted shut at the top, a steel nozzle and a little star of icing at its tip
export function icingIcon(c = [44, 0.75, 0.9]) {
  return sprite(`icing${ckey(c)}`, 16, 16, P => {
    const t = tint(c), hi = tint(c, 0.07), lo = tint(c, -0.14); P.rect(9, 0, 4, 1, '#efe6d2'); P.rect(10, 1, 3, 1, '#cbbd9d'); P.rect(9, 2, 4, 1, '#efe6d2');
    for (const [y, x, w] of [[3, 7, 7], [4, 6, 9], [5, 6, 9], [6, 6, 8], [7, 5, 8], [8, 5, 7], [9, 5, 6], [10, 4, 5]]) { P.rect(x, y, w, 1, t); P.rect(x, y, 2, 1, hi); P.rect(x + w - 2, y, 2, 1, lo); } P.px(9, 5, hi); P.px(10, 6, lo); P.px(8, 8, lo);
    P.rect(3, 11, 4, 1, '#dfe5ee'); P.rect(3, 12, 3, 1, '#a3acba'); P.px(3, 11, '#a3acba'); P.rect(1, 13, 4, 1, t); P.rect(0, 14, 5, 1, t); P.px(1, 13, hi); P.px(4, 14, lo); P.px(2, 15, lo);
  }, 'own');
}
// Build 296: the pie filler (16×26): a steel bench with a moving belt top, a pie in its tin on it; over it a hopper on a post
// drops the filling in, and a press on an arm sets the lid on; a green control box on the post
export function pieFillerSprite(fill = null, crust = null, frame = 0, on = false) {
  return sprite(`piefill${ckey(fill)}${ckey(crust)}${on ? frame : 'x'}`, 16, 26, P => {
    const st = '#aab3bf', hi = '#dde3ea', lo = '#7d8693', dk = '#4f5763', c = crust || [38, 0.4, 0.82];
    P.rect(1, 24, 14, 2, 'rgba(30,20,10,0.3)');
    P.rect(13, 1, 2, 15, st); P.rect(13, 1, 1, 15, hi); P.rect(14, 2, 1, 14, lo);   // the post
    P.rect(2, 2, 9, 2, st); P.rect(2, 2, 9, 1, hi); P.rect(3, 4, 7, 1, lo); P.rect(4, 5, 5, 1, st); P.rect(5, 6, 3, 1, lo); P.rect(6, 7, 1, 1, dk); P.rect(10, 2, 3, 1, st);   // the hopper on its arm
    if (fill) { P.rect(3, 2, 7, 1, tint(fill)); P.px(4, 2, tint(fill, 0.16)); P.px(8, 2, tint(fill, -0.1)); if (on && frame % 2 === 0) P.px(6, 8 + (frame >> 1) % 2, tint(fill)); }   // the filling in it, a drop falling
    P.rect(11, 8, 4, 3, '#4a7a5c'); P.rect(11, 8, 4, 1, '#6fa382'); P.px(12, 9, on ? '#7ae07a' : '#2f5540'); P.px(13, 9, '#f2d25a');   // the control box
    P.rect(0, 14, 16, 3, dk); P.rect(0, 14, 16, 1, '#a5adbd'); for (let x = (on ? frame : 0) % 3; x < 16; x += 3) P.px(x, 15, '#6a7180');   // the belt top
    P.rect(4, 12, 8, 2, '#8a8f99'); P.rect(4, 12, 8, 1, '#b4b9c2'); P.rect(5, 11, 6, 1, tint(c)); P.px(4, 11, tint(c, 0.1)); P.px(11, 11, tint(c, -0.1)); if (fill) { P.rect(6, 11, 4, 1, tint(fill)); P.px(7, 11, tint(fill, 0.16)); }   // a pie in its tin
    P.rect(1, 17, 2, 7, st); P.rect(1, 17, 1, 7, hi); P.rect(13, 17, 2, 7, lo); P.rect(3, 20, 10, 1, lo);   // the legs and their rail
  }, 'own');
}
// a baking tray of shaped dough (16×16)
export function trayIcon(shape = 'loaf', c = [38, 0.4, 0.82]) {
  return sprite(`tray${shape}${ckey(c)}`, 16, 16, P => {
    P.rect(0, 10, 16, 4, '#5c6273'); P.rect(0, 10, 16, 1, '#a5adbd'); P.rect(1, 11, 14, 2, '#3f4452'); P.rect(0, 13, 16, 1, '#2e323d');
    const blob = (x, w, h) => { P.rect(x, 12 - h, w, h, tint(c)); P.rect(x + 1, 11 - h, w - 2, 1, tint(c, 0.08)); P.rect(x + w - 1, 12 - h, 1, h, tint(c, -0.12)); };
    if (shape === 'loaf') { blob(1, 6, 4); blob(9, 6, 4); P.px(4, 8, tint(c, -0.16)); P.px(12, 8, tint(c, -0.16)); } else if (shape === 'rolls') { blob(1, 4, 3); blob(6, 4, 3); blob(11, 4, 3); } else { blob(1, 7, 1); blob(8, 7, 1); P.px(4, 11, tint(c, -0.16)); P.px(11, 11, tint(c, -0.16)); }
  });
}
// ---------- the kitchen's machines (Build 254) ----------
// the jam kettle (16×28): a tall copper pan in a steel cradle, a stirrer turning in it from a motor on a post, a gauge, a spout
export function kettleSprite(fill = null, on = false, frame = 0) {
  return sprite(`kettle${ckey(fill)}${on ? 1 : 0}${frame}`, 16, 28, P => {
    const c = '#c4703a', hi = '#eaa468', lo = '#8f4a20', dk = '#5f2f14', st = '#9aa3b0', sl = '#d4dbe4', sd = '#5a6270';
    P.rect(1, 26, 14, 2, 'rgba(30,20,10,0.3)');
    P.rect(13, 2, 2, 22, st); P.rect(13, 2, 1, 22, sl); P.rect(14, 3, 1, 21, sd); P.rect(6, 1, 9, 3, '#4a7a5c'); P.rect(6, 1, 9, 1, '#6fa382'); P.rect(6, 3, 9, 1, '#2f5540'); P.px(8, 2, '#f2d25a');   // the post and its motor
    P.rect(7, 4, 2, 5, st); P.rect(7, 4, 1, 5, sl);   // the stirrer's shaft
    P.rect(1, 9, 12, 2, hi); P.rect(1, 10, 12, 1, c); P.rect(2, 11, 10, 8, c); P.rect(3, 19, 8, 2, lo); P.rect(5, 21, 4, 1, dk); P.rect(2, 11, 2, 7, hi); P.rect(10, 11, 2, 9, lo); P.rect(1, 11, 1, 5, lo); P.rect(12, 11, 1, 6, dk);   // the pan
    if (fill) { P.rect(2, 9, 10, 1, jamColour(fill, 0.04)); P.rect(3, 8, 8, 1, jamColour(fill, 0.1)); const bx = [3, 8, 5, 10][frame]; P.px(bx, 8, jamColour(fill, 0.24)); if (on) { P.rect([4, 6, 9, 6][frame], 8, 2, 1, sl); P.px([9, 4, 4, 10][frame], 7, jamColour(fill, 0.18)); } } else P.rect(2, 9, 10, 1, dk);
    P.rect(0, 18, 14, 2, st); P.rect(0, 18, 14, 1, sl); P.rect(1, 20, 2, 6, st); P.rect(1, 20, 1, 6, sl); P.rect(11, 20, 2, 6, sd); P.rect(3, 23, 8, 1, sd);   // the cradle
    P.rect(5, 12, 4, 4, '#f3ead2'); P.rect(5, 12, 4, 1, '#3b2314'); P.rect(5, 15, 4, 1, '#3b2314'); P.px(5, 13, '#3b2314'); P.px(8, 13, '#3b2314'); P.px(7, on ? 13 : 14, '#c8382a');   // the gauge
    if (on) { P.rect(4, 24, 6, 2, '#f08a2a'); P.px(5 + frame % 3, 23, '#ffd27a'); P.px(8 - frame % 2, 24, '#ffd27a'); } else P.rect(4, 24, 6, 1, '#3a3030');   // the burner
  }, 'own');
}
// Build 263: the soup kettle (16×28): a tall steel stockpot on a gas ring, a water pipe bent over its rim from behind,
// a dial and a green control box; the soup shows at the top and bubbles when it is on
export function stockpotSprite(fill = null, on = false, frame = 0) {
  return sprite(`stockpot${ckey(fill)}${on ? 1 : 0}${frame}`, 16, 28, P => {
    const st = '#aab3bf', hi = '#dde3ea', lo = '#7d8693', dk = '#4f5763', pipe = '#6f8ea6', pipeHi = '#a9c4d8', wood = '#9a6438', woodHi = '#c98a52';
    P.rect(1, 26, 14, 2, 'rgba(30,20,10,0.3)');
    P.rect(0, 2, 2, 11, pipe); P.rect(0, 2, 1, 11, pipeHi); P.rect(0, 1, 6, 2, pipe); P.rect(0, 1, 6, 1, pipeHi); P.rect(4, 3, 2, 2, pipe); P.px(4, 3, pipeHi); P.rect(0, 6, 3, 2, '#c94a3a'); P.px(0, 6, '#e87a6a');   // the water pipe over the rim, its red valve
    P.rect(11, 2, 2, 6, wood); P.rect(11, 2, 1, 6, woodHi); P.rect(10, 1, 3, 1, wood);   // a ladle left in it
    P.rect(3, 6, 11, 1, hi); P.rect(2, 7, 1, 2, hi); P.rect(14, 7, 1, 2, lo); P.rect(3, 9, 11, 1, lo);   // the lip, round (Build 326: the soup seen in it)
    if (fill) { P.rect(3, 7, 11, 2, soupColour(fill)); P.rect(4, 7, 4, 1, soupColour(fill, 0.1)); P.px([5, 8, 10, 6][frame], 8, soupColour(fill, 0.18)); P.px([10, 4, 7, 12][frame], 7, soupColour(fill, -0.1)); if (on) { P.px([9, 5, 7, 4][frame], 7, soupColour(fill, 0.25)); P.px([4, 9, 6, 8][frame], 4 + frame % 2, 'rgba(240,240,240,0.75)'); P.px([7, 5, 9, 6][frame], 3 - frame % 2, 'rgba(240,240,240,0.45)'); } } else P.rect(3, 7, 11, 2, '#3a3f48');
    P.rect(3, 9, 11, 12, st); P.rect(3, 9, 2, 12, hi); P.rect(12, 9, 2, 12, lo); P.rect(4, 21, 9, 1, st); P.rect(4, 21, 1, 1, hi); P.rect(11, 21, 2, 1, lo); P.rect(5, 22, 7, 1, dk);   // the pot, rounded at the foot
    P.rect(1, 10, 2, 2, dk); P.rect(14, 10, 2, 2, dk); P.px(1, 10, lo); P.px(15, 10, lo); P.px(4, 10, '#eef2f6'); P.px(12, 10, dk);   // handles and rivets
    P.rect(6, 13, 4, 1, dk); P.rect(5, 14, 6, 3, dk); P.rect(6, 17, 4, 1, dk); P.rect(6, 14, 4, 3, '#f3ead2'); P.px(6, 16, '#3b2314'); P.px(7, 15, '#3b2314'); P.px(8, on && frame % 2 ? 15 : 14, '#c8382a'); P.px(9, 16, '#d9a84e');   // the round dial, its needle
    P.rect(5, 18, 6, 2, '#4f8a78'); P.rect(5, 18, 6, 1, '#79b5a2'); P.px(9, 19, on ? '#8ef07a' : '#5a6a50');   // the switch plate
    P.rect(2, 23, 13, 1, '#5a5a66'); P.rect(2, 24, 13, 1, '#3a3a42'); P.rect(3, 25, 2, 1, '#2c2c33'); P.rect(12, 25, 2, 1, '#2c2c33');   // the gas ring
    if (on) for (const x of [5, 8, 11]) { P.px(x, 22, '#6fb1e8'); P.px(x + (frame % 2), 22, frame % 2 ? '#ffd27a' : '#a9d8f7'); }
  }, 'own');
}
// the packer (16×24): a green machine with rollers through it, a window with what it is packing, a roll of your labels on top
export function packerSprite(g = null, frame = 0) {
  return sprite(`packer${g?.dish || ''}${ckey(g?.colours?.[0])}${ckey(g?.colours?.[1])}${frame}`, 16, 24, P => {
    const c = '#4f8a78', hi = '#79b5a2', lo = '#34614f', dk = '#21433a', st = '#8f98a6', sl = '#cfd6e0', sd = '#555d6b';
    P.rect(0, 22, 16, 2, 'rgba(30,20,10,0.3)');
    P.rect(2, 1, 5, 5, '#f3ead2'); P.rect(2, 1, 5, 1, '#fffaea'); P.rect(4, 3, 1, 1, '#8a7a5a'); P.rect(2, 5, 5, 1, '#c9bb96'); P.rect(6, 4, 4, 2, '#5f9a4a'); P.rect(6, 4, 4, 1, '#8fc476'); P.px(9 - frame % 2, 5, '#f3ead2');   // the label roll
    P.rect(11, 2, 3, 4, '#d9a84e'); P.px(12, 1, frame % 2 ? '#ff6a4a' : '#8a3a2a');   // a lamp
    P.rect(1, 6, 14, 11, c); P.rect(1, 6, 14, 1, hi); P.rect(1, 6, 1, 10, hi); P.rect(14, 7, 1, 10, lo); P.rect(1, 16, 14, 1, dk);
    P.rect(3, 8, 10, 7, '#1c2a28'); P.rect(3, 8, 10, 1, '#0f1817'); P.rect(3, 14, 10, 1, '#3f4f4c');   // the window
    if (g) { const x = 4 + [0, 1, 3, 4][frame]; if (g.dish === 'soup') { P.rect(x, 9, 4, 1, '#f4f1ea'); P.rect(x, 10, 4, 4, soupColour(g.colours?.[0])); P.rect(x, 11, 4, 1, '#f5e6c3'); P.px(x, 10, 'rgba(255,255,255,0.6)'); } else if (g.dish === 'pie') { P.rect(x, 11, 4, 3, '#d9b98a'); P.rect(x, 10, 4, 1, tint(g.colours?.[0] || [34, 0.65, 0.52])); P.px(x + 1, 10, tint(g.colours?.[1] || [350, 0.6, 0.4])); P.rect(x + 1, 12, 2, 1, '#4a7f3a'); } else if (g.dish === 'jam') { P.rect(x, 10, 4, 4, jamColour(g.colours?.[0])); P.rect(x, 9, 4, 1, '#e2c35a'); P.px(x, 10, 'rgba(255,255,255,0.6)'); P.rect(x + 1, 12, 2, 1, '#f3ead2'); } else { P.rect(x, 11, 4, 3, '#e9dcc0'); P.rect(x, 10, 4, 1, tint(g.colours?.[0] || [32, 0.6, 0.5])); P.rect(x + 1, 12, 2, 1, '#4a7f3a'); } }
    P.rect(frame < 2 ? 6 : 8, 8, 2, 2, st); P.px(frame < 2 ? 6 : 8, 8, sl);   // the arm
    P.rect(0, 17, 16, 3, sd); for (let i = 0; i < 4; i++) { P.rect(i * 4 + frame % 2, 17, 2, 3, st); P.px(i * 4 + frame % 2, 17, sl); } P.rect(0, 20, 16, 1, '#2e323d'); P.rect(2, 21, 2, 2, dk); P.rect(12, 21, 2, 2, dk);   // rollers
  }, 'own');
}
// the mixer (16×28): a big enamel stand mixer, its head over a steel bowl, a dough hook that turns, a sack funnel behind
export function mixerSprite(c = null, frame = 0, on = false) {
  return sprite(`mixer${ckey(c)}${frame}${on ? 1 : 0}`, 16, 28, P => {
    const b = '#c94f43', hi = '#ec8a78', lo = '#96342c', dk = '#641f1a', st = '#aab3bf', sl = '#e4e9ef', sd = '#6b7482', f = c || [38, 0.4, 0.85];
    P.rect(1, 26, 14, 2, 'rgba(30,20,10,0.3)');
    P.rect(10, 1, 5, 3, '#d8ccb0'); P.rect(10, 1, 5, 1, '#f3ead2'); P.rect(11, 4, 3, 2, '#bfb293'); P.px(12, 1, tint(f));   // the sack funnel
    P.rect(2, 5, 12, 5, b); P.rect(1, 6, 1, 3, b); P.rect(2, 5, 12, 1, hi); P.rect(1, 6, 1, 1, hi); P.rect(2, 9, 12, 1, lo); P.rect(14, 6, 1, 4, lo); P.rect(4, 7, 4, 1, '#f3ead2'); P.px(11, 7, on ? '#8ef07a' : '#3a5a36');   // the head
    P.rect(10, 10, 5, 13, b); P.rect(10, 10, 1, 13, hi); P.rect(14, 10, 1, 13, dk); P.rect(12, 12, 1, 8, lo);   // the arm
    const hx = [4, 5, 6, 5][frame]; P.rect(5, 10, 2, 2, sd); P.rect(hx, 12, 1, 3, st); P.rect(hx + (frame % 2 ? 1 : -1), 14, 1, 2, sl);   // the hook
    if (c) { P.rect(2, 14, 7, 2, tint(f)); P.rect(3, 13, 5, 1, tint(f, 0.06)); P.px([3, 6, 7, 4][frame], 13, tint(f, 0.14)); }
    P.rect(1, 15, 9, 2, st); P.rect(1, 15, 9, 1, sl); P.rect(2, 17, 7, 4, st); P.rect(2, 17, 2, 4, sl); P.rect(8, 17, 1, 4, sd); P.rect(3, 21, 5, 1, sd);   // the bowl
    P.rect(1, 22, 14, 4, b); P.rect(1, 22, 14, 1, hi); P.rect(1, 25, 14, 1, dk); P.rect(3, 23, 1, 1, '#f2d25a'); P.rect(5, 23, 1, 1, '#f3ead2'); P.rect(15, 18, 1, 5, '#4f8ec4');   // the base, its knobs, the water pipe
  }, 'own');
}
// the proofer (16×28): a tall glass-fronted cabinet, trays of dough on its racks, a warm light. n: 0..4 racks full
export function prooferSprite(n = 0, c = null) {
  return sprite(`proofer${n}${ckey(c)}`, 16, 28, P => {
    const b = '#d9c9a0', hi = '#f4e9cc', lo = '#ab976a', dk = '#7a6840', f = c || [38, 0.4, 0.85];
    P.rect(1, 26, 14, 2, 'rgba(30,20,10,0.3)');
    P.rect(1, 1, 14, 25, b); P.rect(1, 1, 14, 1, hi); P.rect(1, 1, 1, 24, hi); P.rect(14, 2, 1, 24, lo); P.rect(1, 25, 14, 1, dk); P.rect(2, 26, 2, 1, dk); P.rect(12, 26, 2, 1, dk);
    P.rect(3, 4, 10, 18, n ? '#8a5a2c' : '#4a3826'); P.rect(3, 4, 10, 1, '#2e2014'); P.rect(4, 5, 8, 1, n ? '#f0b050' : '#6a5238');   // the window, its lamp
    for (let i = 0; i < 4; i++) { const y = 9 + i * 4; P.rect(3, y, 10, 1, '#c9ced6'); P.rect(3, y + 1, 10, 1, '#4d5460'); if (i < n) { P.rect(4, y - 2, 3, 2, tint(f)); P.rect(9, y - 2, 3, 2, tint(f)); P.px(5, y - 3, tint(f, 0.06)); P.px(10, y - 3, tint(f, 0.06)); P.px(6, y - 1, tint(f, -0.12)); P.px(11, y - 1, tint(f, -0.12)); } }
    P.rect(4, 5, 1, 15, 'rgba(255,255,255,0.22)'); P.rect(6, 5, 1, 4, 'rgba(255,255,255,0.18)'); P.rect(13, 12, 1, 4, '#8b96a3'); P.rect(4, 23, 3, 1, '#c8503a'); P.rect(9, 23, 1, 1, n ? '#8ef07a' : '#5a6a50'); P.rect(6, 2, 4, 1, lo);   // the glass, the handle, the dial
  }, 'own');
}
// the belt oven (16×26): a long brick-and-steel tunnel with a belt running through its glow, a short flue
export function tunnelSprite(heat = 0, bread = null, frame = 0) {
  return sprite(`tunnel${heat}${ckey(bread)}${frame}`, 16, 26, P => {
    const b = '#c8704a', bl = '#dc8f66', bd = '#96492e', st = '#9aa3b0', sl = '#d4dbe4', sd = '#565e6b';
    P.rect(0, 24, 16, 2, 'rgba(30,20,10,0.3)');
    P.rect(10, 0, 4, 6, st); P.rect(10, 0, 1, 6, sl); P.rect(9, 0, 6, 1, sd); P.rect(13, 1, 1, 5, sd);   // the flue
    P.rect(1, 5, 14, 2, b); P.rect(0, 7, 16, 11, b); P.rect(1, 5, 14, 1, bl); P.rect(0, 7, 1, 11, bl); P.rect(15, 7, 1, 11, bd); for (let y = 6; y < 18; y += 3) for (let x = (y % 2 ? 2 : 4); x < 16; x += 4) P.px(x, y, bd);
    P.rect(0, 8, 16, 1, st); P.rect(0, 8, 16, 1, sl); P.rect(0, 16, 16, 1, sd);   // steel bands
    const glow = ['#2a1a14', '#7a2f14', '#d0601e', '#f59a34'][heat]; P.rect(2, 10, 12, 5, '#5a2c1a'); P.rect(3, 10, 10, 5, glow); if (heat) { P.rect(4, 10, 8, 1, ['', '#a8441a', '#f08a2a', '#ffd27a'][heat]); P.px(4 + frame * 2, 11, '#ffd27a'); P.px(11 - frame * 2, 10, '#fff1b8'); }
    if (bread) { const o = frame; for (const x of [3 + o, 8 + o]) if (x < 11) { P.rect(x, 12, 3, 2, tint(bread)); P.rect(x, 12, 2, 1, tint(bread, 0.1)); } }
    P.rect(2, 14, 12, 1, '#3f4452');
    P.rect(0, 18, 16, 3, sd); for (let i = 0; i < 4; i++) { P.rect(i * 4 + frame % 2, 18, 2, 3, st); P.px(i * 4 + frame % 2, 18, sl); } P.rect(0, 21, 16, 1, '#2e323d'); P.rect(1, 22, 2, 3, '#3a3f4a'); P.rect(13, 22, 2, 3, '#3a3f4a'); P.rect(6, 22, 4, 2, '#4a7a5c'); P.px(7, 22, heat ? '#8ef07a' : '#2f5540');   // the belt through it
  }, 'own');
}
// the yeast vat (16×28): a steel tank with a domed lid and a glass window of working yeast, its pipe and tap wheel
export function vatSprite(fill = 0, frame = 0) {
  return sprite(`vat${fill}${frame}`, 16, 28, P => {
    const st = '#a9b4c0', hi = '#e2e9f0', lo = '#74808e', dk = '#4b5562';
    P.rect(1, 26, 14, 2, 'rgba(30,20,10,0.3)');
    P.rect(5, 1, 6, 2, st); P.rect(5, 1, 6, 1, hi); P.rect(7, 0, 2, 1, dk); P.rect(3, 3, 10, 2, st); P.rect(3, 3, 10, 1, hi); P.rect(2, 5, 12, 17, st); P.rect(2, 5, 2, 17, hi); P.rect(12, 5, 2, 17, lo); P.rect(2, 5, 12, 1, lo); P.rect(3, 22, 10, 1, lo); P.rect(5, 23, 6, 1, dk); P.rect(3, 23, 2, 4, dk); P.rect(11, 23, 2, 4, dk);   // the tank
    P.rect(5, 8, 5, 11, '#2e3a40'); if (fill) { const h = 3 + fill * 2; P.rect(5, 19 - h, 5, h, '#ead9a8'); P.rect(5, 19 - h, 5, 1, '#fbf3d8'); P.px(6 + frame % 3, 18 - ((frame * 2) % Math.max(1, h)), '#fffaf0'); P.px(8 - frame % 2, 19 - h + 1, '#cdb87c'); P.px(5 + frame, 19 - h, '#ffffff'); } P.rect(5, 8, 1, 11, 'rgba(255,255,255,0.25)'); P.rect(4, 7, 7, 1, dk); P.rect(4, 19, 7, 1, dk); P.rect(4, 8, 1, 11, dk); P.rect(10, 8, 1, 11, lo);   // the window
    P.rect(14, 10, 2, 2, '#4f8ec4'); P.rect(15, 12, 1, 12, '#4f8ec4'); P.rect(14, 10, 2, 1, '#8cc6f0'); P.px(12, 15, '#c8382a'); P.px(13, 14, '#c8382a'); P.px(13, 16, '#8a2418'); P.px(12, 9, fill ? '#8ef07a' : '#5a6a50');   // its water, its wheel
  }, 'own');
}
// the chopper (16×26): a yellow hopper over a steel drum with a blade that spins behind a guard, pieces down its chute
export function chopperSprite(c = null, frame = 0) {
  return sprite(`chopper${ckey(c)}${frame}`, 16, 26, P => {
    const b = '#e0a93a', hi = '#f8d27a', lo = '#a87420', dk = '#6f4a12', st = '#aab3bf', sl = '#e4e9ef', sd = '#5f6875';
    P.rect(1, 24, 14, 2, 'rgba(30,20,10,0.3)');
    P.rect(2, 1, 12, 2, hi); P.rect(3, 3, 10, 2, b); P.rect(4, 5, 8, 2, b); P.rect(2, 1, 1, 2, '#fff1c4'); P.rect(12, 3, 1, 2, lo); P.rect(11, 5, 1, 2, lo); P.rect(3, 1, 10, 1, dk);   // the hopper
    if (c) { P.rect(4, 0, 3, 2, tint(c)); P.rect(8, 0, 3, 2, tint(c, -0.06)); P.px(5, 0, tint(c, 0.16)); P.px(9, 0, tint(c, 0.16)); }
    P.rect(1, 7, 14, 11, b); P.rect(1, 7, 14, 1, hi); P.rect(1, 7, 1, 11, hi); P.rect(14, 8, 1, 10, lo); P.rect(1, 17, 14, 1, dk);
    P.rect(4, 9, 8, 7, sd); P.rect(5, 8, 6, 9, sd); P.rect(5, 9, 6, 7, '#333b45'); P.rect(4, 10, 8, 5, '#333b45');   // the drum
    const bl = [[[6, 9, 1, 7], [4, 12, 8, 1]], [[5, 10, 2, 2], [9, 13, 2, 2], [7, 12, 2, 1]], [[4, 12, 8, 1], [8, 9, 1, 7]], [[9, 10, 2, 2], [5, 13, 2, 2], [7, 12, 2, 1]]][frame]; for (const [x, y, w, h] of bl) P.rect(x, y, w, h, sl); P.rect(7, 12, 2, 1, st);   // the blade
    if (c) { P.px(5, 14, tint(c)); P.px(10, 11, tint(c, 0.08)); P.px(8, 15, tint(c)); }
    P.rect(5, 18, 6, 3, st); P.rect(5, 18, 6, 1, sl); P.rect(4, 21, 8, 1, sd); if (c) { P.px(6 + frame % 2, 20, tint(c, 0.06)); P.px(9 - frame % 2, 19, tint(c)); }   // the chute
    P.rect(2, 18, 2, 7, sd); P.rect(12, 18, 2, 7, sd); P.rect(2, 18, 1, 7, st); P.px(13, 8, c ? '#8ef07a' : '#5a6a50');
  }, 'own');
}
// chopped crops (16×16): a little heap of cubes on a board's corner, skin and flesh
// Build 262: diced, smaller cubes in a bigger heap; fine, a low heap of bits
export function choppedIcon(colours = null, size = 1, leaf = false) {
  return sprite(`chopped${size}${leaf ? 'L' : ''}${ckey(colours?.[0])}${ckey(colours?.[1])}${ckey(colours?.[2])}`, 16, 16, P => {
    const a = colours?.[0] || [0, 0.7, 0.5], f = colours?.[2] || [a[0], a[1] * 0.75, Math.min(0.86, a[2] + 0.22)];   // Build 273: its own inside colour when it has one
    P.rect(1, 13, 14, 2, '#a8693a'); P.rect(1, 13, 14, 1, '#d69a62');
    if (leaf && size < 3) {   // Build 273: torn leaves, bigger or smaller, a darker vein down each
      const bits = size === 2 ? [[2, 10], [5, 11], [8, 10], [11, 11], [3, 7], [7, 7], [10, 8], [5, 4], [8, 4]] : [[1, 9], [6, 10], [10, 9], [3, 5], [8, 5], [5, 1]], w = size === 2 ? 3 : 5, h = size === 2 ? 2 : 3;
      bits.forEach(([x, y], i) => { P.rect(x, y, w, h, tint(a, i % 2 ? 0.06 : 0)); P.px(x + (i % 2 ? w - 1 : 0), y, 'transparent'); P.rect(x + 1, y + (h >> 1), w - 2, 1, tint(a, -0.14)); P.px(x + 1, y, tint(a, 0.14)); });
      return;
    }
    if (size === 2) {   // Build 326: diced: little cubes in a loose heap, each lit on top, shaded on its side; a few show their skin
      for (const [x, y, skin] of [[1, 11, 0], [5, 11, 1], [9, 11, 0], [12, 10, 0], [3, 8, 0], [7, 8, 0], [11, 7, 1], [5, 5, 0], [9, 4, 0]]) { const c = skin ? a : f; P.rect(x, y, 2, 2, tint(c)); P.px(x, y, tint(c, 0.14)); P.px(x + 1, y + 1, tint(c, -0.16)); P.px(x + 2, y + 1, tint(c, -0.3)); P.px(x + 1, y + 2, tint(c, -0.3)); }
      return; }
    if (size === 3) { for (let i = 0; i < 46; i++) { const x = 2 + Math.floor(noise(i * 3 + 1) * 12), top = 12 - Math.round(4 * Math.sin(Math.PI * (x - 1) / 14)), y = top + Math.floor(noise(i * 7 + 2) * (13 - top)); P.px(x, y, i % 4 ? tint(f, (i % 3 - 1) * 0.06) : tint(a)); } return; }
    // Build 326: chunks: three big pieces lying on the board, the cut face pale, the skin round one side, not a stack of blocks
    for (const [x, y, w, h] of [[1, 8, 6, 5], [8, 9, 6, 4], [4, 4, 5, 5]]) {
      P.rect(x + 1, y, w - 2, h, tint(f)); P.rect(x, y + 1, w, h - 2, tint(f));   // rounded corners
      P.rect(x, y + 1, 1, h - 2, tint(a)); P.rect(x + 1, y, 1, 1, tint(a)); P.rect(x + 1, y + h - 1, 1, 1, tint(a, -0.08));   // the skin, down one side
      P.rect(x + 2, y + 1, w - 4, 1, tint(f, 0.14)); P.rect(x + 1, y + h - 1, w - 2, 1, tint(f, -0.16)); P.px(x + w - 1, y + h - 2, tint(f, -0.22));   // lit along the top, shadowed underneath
    }
  });
}
// made but not packed (16×16): jam in a steel tub, bread bare
export function looseIcon(dish = 'jam', colours = null) {
  return sprite(`loose${dish}${ckey(colours?.[0])}${ckey(colours?.[1])}`, 16, 16, P => {
    if (dish === 'soup') { const j = colours?.[0]; P.rect(2, 6, 12, 8, '#aab3bf'); P.rect(2, 6, 2, 8, '#dde3ea'); P.rect(12, 6, 2, 8, '#767f8c'); P.rect(3, 13, 10, 1, '#5a6270'); P.rect(1, 5, 14, 2, '#cfd6e0'); P.rect(2, 5, 12, 2, soupColour(j)); P.px(4, 5, soupColour(colours?.[1] || j, -0.15)); P.px(8, 6, soupColour(j, -0.15)); P.px(11, 5, soupColour(colours?.[1] || j, -0.12)); P.px(6, 3, 'rgba(230,225,215,0.7)'); P.px(9, 2, 'rgba(230,225,215,0.5)'); return; }   // Build 262
    if (dish === 'jam') { const j = colours?.[0]; P.rect(2, 6, 12, 8, '#aab3bf'); P.rect(2, 6, 2, 8, '#dde3ea'); P.rect(12, 6, 2, 8, '#767f8c'); P.rect(3, 13, 10, 1, '#5a6270'); P.rect(1, 5, 14, 2, '#cfd6e0'); P.rect(2, 5, 12, 2, jamColour(j)); P.rect(4, 4, 8, 1, jamColour(j, 0.06)); P.rect(6, 3, 4, 1, jamColour(j, 0.1)); P.px(5, 5, jamColour(j, 0.22)); P.px(9, 4, jamColour(j, 0.22)); return; }
    const T = breadTones(colours);
    if (dish === 'loaf') { P.rect(2, 5, 12, 8, T.c); P.rect(3, 4, 10, 1, T.hi); P.rect(2, 5, 11, 1, T.hi); P.rect(2, 12, 12, 1, T.dk); P.rect(13, 5, 1, 8, T.lo); for (const x of [4, 7, 10]) { P.px(x, 5, T.crumb); P.px(x + 1, 6, T.crumb); P.px(x + 1, 7, T.dk); } if (T.f) { P.px(5, 9, T.f); P.px(9, 10, T.f); P.px(11, 8, T.f); } }
    else if (dish === 'rolls') for (const [x, y] of [[1, 8], [9, 8], [5, 4]]) { P.rect(x, y + 1, 6, 4, T.c); P.rect(x + 1, y, 4, 1, T.hi); P.px(x + 1, y + 1, T.hi); P.rect(x, y + 4, 6, 1, T.lo); if (T.f) P.px(x + 3, y + 2, T.f); }
    else for (const y of [4, 8]) { P.rect(3, y, 10, 1, T.hi); P.rect(1, y + 1, 14, 2, T.c); P.rect(3, y + 3, 10, 1, T.dk); P.px(5, y + 1, T.dk); P.px(10, y + 2, T.dk); if (T.f) P.px(8, y + 1, T.f); }
  });
}
// ---------- the fridge and the freezer (Build 252) ----------
// both 16×28: the fridge a rounded cream enamel with a chrome handle and a green trim; the freezer a steel-blue chest of
// drawers with frost on it. `n`: how many shelves are used (a note on the door, frost)
export function coldSprite(kind = 'fridge', n = 0) {
  return sprite(`cold${kind}${Math.min(3, Math.ceil(n / 4))}`, 16, 28, P => {
    const k = Math.min(3, Math.ceil(n / 4)), fr = kind === 'fridge', c = fr ? '#efe4c8' : '#9db8c9', hi = fr ? '#fffaea' : '#cfe2ee', lo = fr ? '#cdbd98' : '#708ea3', dk = fr ? '#a39268' : '#4d6a80', ch = '#dfe6ec', chd = '#8b96a3';
    P.rect(1, 26, 14, 2, 'rgba(30,20,10,0.3)');
    P.rect(2, 1, 12, 1, hi); P.rect(1, 2, 14, 24, c); P.rect(2, 1, 12, 2, hi); P.rect(1, 2, 1, 22, hi); P.rect(14, 3, 1, 23, lo); P.rect(13, 4, 1, 21, lo); P.rect(1, 25, 14, 1, dk); P.rect(2, 26, 2, 1, '#3a3026'); P.rect(12, 26, 2, 1, '#3a3026');
    if (fr) {
      P.rect(1, 9, 14, 1, dk); P.rect(2, 10, 11, 1, hi); P.rect(2, 4, 1, 4, '#ffffff'); P.rect(2, 12, 1, 9, '#ffffff');   // the small door over the big one
      P.rect(11, 5, 1, 3, ch); P.rect(12, 5, 1, 3, chd); P.rect(11, 12, 1, 6, ch); P.rect(12, 12, 1, 6, chd);   // chrome handles
      P.rect(4, 6, 4, 1, '#5f9a6e'); P.rect(2, 22, 11, 1, '#5f9a6e'); P.rect(2, 23, 11, 1, '#4a7f5a');   // the badge, the green trim
      if (k) { P.rect(4, 13, 4, 4, '#fff6d8'); P.rect(4, 13, 4, 1, '#d9453d'); P.px(5, 15, '#8a7a5a'); P.px(6, 15, '#8a7a5a'); } if (k > 1) { P.rect(6, 18, 3, 3, '#bfe0f0'); P.px(7, 18, '#e9a93a'); }   // notes on the door
    } else {
      for (const y of [8, 14, 20]) { P.rect(1, y, 14, 1, dk); P.rect(2, y + 1, 12, 1, hi); } for (const y of [5, 11, 17, 22]) { P.rect(5, y, 6, 1, ch); P.rect(5, y + 1, 6, 1, chd); }   // four drawers
      const s = '#f4fbff'; P.px(7, 3, s); P.px(6, 3, s); P.px(8, 3, s); P.px(7, 2, s); P.px(7, 4, s);   // a snowflake
      for (const [x, y] of [[1, 2], [2, 2], [13, 2], [3, 8], [10, 14], [4, 20]].slice(0, 2 + k + 1)) { P.px(x, y, s); P.px(x + 1, y, '#dff0fa'); P.px(x, y + 1, '#dff0fa'); }   // frost
    }
  }, 'own');
}
// ---------- the cutting board (Build 251) ----------
// a bread's colours: crust in light, shade and rim, and the crumb inside
const breadTones = colours => { const a = colours?.[0] || [32, 0.6, 0.5], [h, s, l] = a; return { c: tint(a), hi: tint(a, 0.1), hi2: tint(a, 0.18), lo: tint(a, -0.1), dk: tint(a, -0.2), crumb: hsl(h + 8, Math.min(0.8, s * 1.15), Math.min(0.9, 0.62 + l * 0.42)), crumb2: hsl(h + 5, Math.min(0.65, s * 0.95), Math.min(0.82, 0.52 + l * 0.42)), rim: tint(a, -0.06), f: colours?.[1] ? tint(colours[1]) : null }; };
// on the floor (16×20): a small scrubbed table, the board on it, a knife, and the bread with its cuts
export function cutboardSprite(dish = null, colours = null, cuts = 0, left = 16) {
  return sprite(`cutboard${dish}${ckey(colours?.[0])}${ckey(colours?.[1])}${cuts}:${left}`, 16, 20, P => {
    const w = '#c9a06a', wl = '#e2bf88', wd = '#8f6a3c', dk = '#6a4c28', b = '#a8693a', bl = '#c98a52', bd = '#74431f';
    P.rect(1, 18, 14, 2, 'rgba(30,20,10,0.28)');
    P.rect(0, 9, 16, 4, w); P.rect(0, 9, 16, 1, wl); P.rect(0, 12, 16, 1, wd); P.rect(1, 13, 2, 6, wd); P.rect(13, 13, 2, 6, dk); P.rect(3, 13, 10, 1, dk); P.rect(3, 16, 10, 1, wd);
    P.rect(1, 7, 13, 4, b); P.rect(1, 7, 13, 1, bl); P.rect(1, 10, 13, 1, bd); P.px(2, 8, bd); P.px(6, 9, bl); P.px(9, 8, bl);   // the board
    if (!dish) { P.rect(3, 8, 6, 1, '#dfe4ea'); P.rect(3, 9, 6, 1, '#a9b2bd'); P.rect(9, 8, 4, 1, '#3b2314'); return; }   // the knife lies on it
    P.rect(13, 5, 1, 4, '#dfe4ea'); P.rect(13, 3, 1, 2, '#3b2314'); P.px(12, 8, '#a9b2bd');   // stood against the board
    if (dish === 'pie') { const L = ['closed', 'vented', 'lattice', 'open'][cuts] || null; drawPieTop(P, 7, 6, 5, 2, colours?.[0] || [38, 0.4, 0.82], colours?.[1] || null, colours?.[1] ? L : null, colours?.[1] ? 1 : 0, true, 1); return; }   // Build 294
    if (dish === 'chop') { const a = colours?.[0] || [0, 0.7, 0.5]; for (let i = 0; i < 5; i++) { const x = 2 + i * 2, y = 6 + (i % 2); if (i * 3 < cuts) { P.px(x, y + 1, tint(a, 0.1)); P.px(x + 1, y, tint(a)); P.px(x, y - 1, tint(a, -0.08)); } else { P.rect(x, y - 1, 2, 2, tint(a)); P.px(x, y - 1, tint(a, 0.14)); } } return; }   // Build 256
    if (dish === 'cheese') { const c = colours?.[0] || [46, 0.7, 0.7], L = Math.max(3, Math.round(left * 10 / 8)); P.rect(2, 5, L, 4, tint(c)); P.rect(3, 4, Math.max(1, L - 2), 1, tint(c, 0.12)); P.rect(2, 5, L, 1, tint(c, 0.08)); P.rect(2, 8, L, 1, tint(c, -0.16)); for (let i = 0; i < Math.min(3, cuts); i++) if (3 + i * 3 < L) P.rect(4 + i * 3, 5, 1, 4, tint(c, -0.2)); return; }   // Build 820
    const T = breadTones(colours);
    if (dish === 'loaf') { const L = Math.max(3, Math.round(left * 10 / 16)); P.rect(2, 4, L, 5, T.c); P.rect(3, 3, Math.max(1, L - 2), 1, T.hi); P.rect(2, 4, L, 1, T.hi); P.rect(2, 8, L, 1, T.lo); if (T.f) { P.px(4, 6, T.f); if (L > 6) P.px(8, 5, T.f); } for (let i = 0; i < cuts && i * 2 + 4 < L + 2; i++) { const cx = 2 + L - 2 - i * 2; P.rect(cx, 4, 1, 5, T.crumb); } if (cuts) P.rect(1 + L, 5, 1, 4, T.crumb); else if (left < 16) P.rect(1 + L, 5, 1, 4, T.crumb); }
    else if (dish === 'rolls') { const n = Math.max(1, Math.ceil(left / 4)); for (let i = 0; i < n; i++) { const x = 2 + i * 4; P.rect(x, 6, 3, 3, T.c); P.rect(x, 5, 3, 1, T.hi); P.rect(x, 8, 3, 1, T.lo); if (i < cuts) P.rect(x + 1, 6, 1, 3, T.crumb); } }
    else { P.rect(2, 6, 10, 3, T.c); P.rect(3, 5, 8, 1, T.hi); P.rect(3, 8, 8, 1, T.lo); P.px(5, 7, T.dk); P.px(9, 6, T.dk); for (let i = 0; i < Math.min(4, cuts); i++) P.rect(4 + i * 2, 5, 1, 4, T.dk); }
  }, 'own');
}
// a piece in your pocket (16×16): a slice face on, thicker ones with more side showing
export function sliceIcon(dish = 'loaf', w = 2, colours = null, look = null) {
  if (dish === 'cheese') { const T = wheelTones(look || 'medium'), h = T.soft ? 4 : T.wax ? 7 : 5; return sprite(`slicecheese${T.key}`, 16, 16, P => {   // Build 820: a wedge lying down: its point to the left, the rind at the back on the right
    const top = 13 - h; P.rect(2, 14, 13, 1, 'rgba(40,22,8,0.3)'); for (let i = 0; i < 13; i++) { const x = 1 + i, up = Math.round(i * 0.42); P.rect(x, top - up + 1, 1, up + 1, T.top); P.rect(x, top + 1, 1, h, T.side); P.px(x, top + h, T.lo); P.px(x, top + 1, T.top); }
    P.rect(13, top - 4, 2, h + 4, T.wax ? '#c0392b' : T.rim); P.rect(14, top - 3, 1, h + 3, T.wax ? '#8e2a20' : T.lo); for (const [x, y] of T.blue ? [[5, 1], [8, 2], [11, 1], [9, 4], [6, 3], [11, 3]] : T.soft ? [] : [[6, 2], [10, 3], [8, 4]]) if (y < h) { P.px(x, top + 1 + y, T.blue ? T.vein : T.lo); if (T.blue) P.px(x + 1, top + 1 + y, T.vein); }
    if (T.ring) P.rect(3, top + 2, 10, 1, T.ring); }, 'own'); }
  return sprite(`slice${dish}${Math.min(w, 5)}${ckey(colours?.[0])}${ckey(colours?.[1])}`, 16, 16, P => {
    const T = breadTones(colours), R2 = (x, c) => { P.rect(x + 1, 2, 8, 1, c); P.rect(x, 3, 10, 4, c); P.rect(x + 1, 7, 8, 7, c); };   // a slice's outline: a domed top on a narrower body
    if (dish === 'loaf') {
      const d = Math.min(5, w), sx = Math.max(0, 4 - Math.floor(d / 2)), fx = sx + d;
      for (let i = 0; i < d; i++) { R2(sx + i, i === 0 ? T.c : T.lo); P.px(sx + i + 1, 2, T.hi); }
      R2(fx, T.rim); P.rect(fx + 1, 3, 8, 4, T.crumb); P.rect(fx + 2, 7, 6, 6, T.crumb); P.rect(fx + 7, 4, 2, 3, T.crumb2); P.rect(fx + 7, 7, 1, 6, T.crumb2); P.rect(fx + 2, 12, 6, 1, T.crumb2);
      for (const [a, b] of [[3, 5], [5, 8], [3, 10], [6, 5]]) P.px(fx + a, b, T.crumb2); if (T.f) { P.px(fx + 3, 8, T.f); P.px(fx + 6, 10, T.f); P.px(fx + 5, 4, T.f); }
    } else if (dish === 'rolls') {
      const L = w >= 4 ? 14 : w === 3 ? 10 : w === 2 ? 8 : 5, x = Math.floor((16 - L) / 2), cut = w < 4;
      P.rect(x, 8, L, 5, T.c); P.rect(x + 1, 6, L - 1 - (cut ? 0 : 1), 2, T.c); P.rect(x + 3, 4, L - 3 - (cut ? 0 : 3), 2, T.hi); P.rect(x + 1, 6, 3, 1, T.hi); P.rect(x, 8, 1, 4, T.hi); P.rect(x, 12, L, 1, T.lo); P.rect(x + 1, 13, L - 2, 1, T.dk); P.px(x + 4, 7, T.lo); if (T.f) { P.px(x + 2, 9, T.f); P.px(x + L - 4, 7, T.f); }
      if (cut) { P.rect(x + L - 3, 4, 4, 10, T.rim); P.rect(x + L - 2, 5, 2, 8, T.crumb); P.px(x + L - 1, 8, T.crumb2); P.px(x + L - 2, 11, T.crumb2); }
    } else {
      const L = w >= 8 ? 14 : w <= 2 ? 5 : 9, x = Math.floor((16 - L) / 2); P.rect(x, 4, L, 9, T.c); P.rect(x, 4, L, 1, T.hi); P.rect(x, 12, L, 1, T.lo); P.rect(x + 1, 3, L - 2, 1, T.hi); P.rect(x + 1, 13, L - 2, 1, T.dk); for (const [a, b] of [[1, 6], [3, 9], [6, 5], [8, 10], [11, 7]]) if (a < L - 1) P.rect(x + a, b, 2 > L - a ? 1 : 2, 1, T.dk); if (w < 8) P.rect(x + L - 1, 4, 1, 9, T.crumb); if (T.f) { P.px(x + 2, 7, T.f); P.px(x + L - 3, 10, T.f); }
    }
  });
}
// Build 554 (Cillian: the vat as a scene, like the board), 555 (not a knife; no bar at the side): the cheese vat in its
// panel, VAT_W × VAT_H. A copper vat on its burner against the kitchen wall, a round dial on its front with the green arc
// and the hot mark, its needle at the temperature. Fill: the milk's level, the salt on it, the crops stirred in as bits of
// their colour. Warm: the burner glows and flames lick the vat, steam rises as it heats; past the green it bubbles, past
// hot a skin. Set: the surface turns from milk to matte curd. Stir (the sim's 'cut' phase): the paddle in your hand, the
// curd broken into grains that get smaller with every stir, the whey rising round them. opts: phase, milk, holds, salt,
// adds (colours), temp, green [a, b], hot, setK (0–1), stirs, maxStirs, paddle [x, y] or null, now (ms)
export const VAT_W = 176, VAT_H = 84, VAT_IN = [32, 24, 104, 64];   // the inside of the vat: x, top, width, bottom
// Build 807 (Cillian: you stir and the stuff in the middle doesn't change at all): the curd as pieces that move. The paddle
// drags those near it and sets the whole vat turning; every full stir breaks the biggest in two; let go and they slow and
// sink into the whey. `V` is the panel's own memory (ui.vatHand), so they stay where they are when the panel is made again
const curdCount = k => 10 + Math.round(k * 7.5), curdFill = (k, max) => 0.86 - 0.34 * Math.min(1, k / max);
export function vatCurds(V, stirs, maxStirs, paddle, now) {
  const [IX, IT, IW, IB] = VAT_IN, L = IX + 1, RT = IX + IW - 1, T = IT + 5, BT = IB - 1, W = RT - L, H = BT - T, cx = (L + RT) / 2, cy = (T + BT) / 2;
  let C = V.curds; if (!C || C.max !== maxStirs || C.stirs > stirs) { C = V.curds = { max: maxStirs, stirs: 0, turn: 0, seed: 1, last: now, P: [], hand: null }; const cols = 5, rows = 2; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) C.P.push({ x: L + (c + 0.5) * W / cols, y: T + (r + 0.5) * H / rows, vx: 0, vy: 0, a: 1 }); }
  const rnd = () => { C.seed = (C.seed * 16807) % 2147483647; return C.seed / 2147483647; };
  while (C.P.length < curdCount(stirs)) { let k = 0; C.P.forEach((p, i) => { if (p.a > C.P[k].a) k = i; }); const p = C.P[k], v = rnd() * 6.283, cut = 0.42 + rnd() * 0.16, s = Math.sqrt(p.a) * 6; C.P.push({ x: p.x + Math.cos(v) * s, y: p.y + Math.sin(v) * s * 0.6, vx: p.vx + Math.cos(v) * 14, vy: p.vy + Math.sin(v) * 10, a: p.a * (1 - cut) }); p.a *= cut; }
  C.stirs = stirs; const all = C.P.reduce((s, p) => s + p.a, 0), room = W * H * curdFill(stirs, maxStirs); for (const p of C.P) p.s = Math.max(2, Math.sqrt(p.a / all * room));
  let dt = Math.min(0.05, Math.max(0, (now - C.last) / 1000)); C.last = now; const h0 = C.hand, hv = paddle && h0 && dt > 0 ? [(paddle[0] - h0[0]) / dt, (paddle[1] - h0[1]) / dt].map(v => Math.max(-260, Math.min(260, v))) : [0, 0]; C.hand = paddle ? paddle.slice() : null;
  if (dt > 0 && paddle) { const rx = paddle[0] - cx, ry = (paddle[1] - cy) * 2; C.turn += (rx * hv[1] * 2 - ry * hv[0]) / Math.max(300, rx * rx + ry * ry) * dt * 2.2; } C.turn = Math.max(-4, Math.min(4, C.turn * Math.exp(-dt * 0.9)));
  for (let step = 0; step < 2 && dt > 0; step++) { const d = dt / 2;
    for (const p of C.P) { const wx = -(p.y - cy) * 2 * C.turn, wy = (p.x - cx) * C.turn / 2; p.vx += (wx - p.vx) * Math.min(1, d * 3.2); p.vy += (wy - p.vy) * Math.min(1, d * 3.2) + 26 * d * (1 - Math.min(1, Math.abs(C.turn)));
      { const q = Math.min(2, Math.abs(C.turn)) * 1.6 * d; p.vx += (cx - p.x) * q; p.vy += (cy - p.y) * q * 2; }   /* drawn in to the middle, as tea leaves are, so they don't all lie at the walls */
      if (paddle) { const ox = p.x - paddle[0], oy = p.y - (paddle[1] - 3), m = Math.hypot(ox, oy), reach = 11 + p.s / 2; if (m < reach) { const f = 1 - m / reach; p.vx += (hv[0] * 0.9 - p.vx) * f; p.vy += (hv[1] * 0.9 - p.vy) * f; } }
      p.x += p.vx * d; p.y += p.vy * d; }
    for (let i = 0; i < C.P.length; i++) for (let j = i + 1; j < C.P.length; j++) { const a = C.P[i], b = C.P[j], need = (a.s + b.s) / 2 + 0.4, dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) >= need || Math.abs(dy) >= need) continue; const ox = need - Math.abs(dx), oy = need - Math.abs(dy); if (ox < oy) { const q = ox * 0.24 * (dx < 0 ? -1 : 1); a.x -= q; b.x += q; } else { const q = oy * 0.24 * (dy < 0 ? -1 : 1); a.y -= q; b.y += q; } }
    for (const p of C.P) { const e = p.s / 2; if (p.x < L + e) { p.x = L + e; p.vx *= -0.3; } if (p.x > RT - e) { p.x = RT - e; p.vx *= -0.3; } if (p.y < T + e) { p.y = T + e; p.vy *= -0.2; } if (p.y > BT - e) { p.y = BT - e; p.vy *= -0.2; } } }
  return C;
}
export function drawVatScene(ctx, { curds = null, phase = 'fill', milk = 0, holds = 8, salt = false, adds = [], temp = 0, green = [0.62, 0.78], hot = 1, setK = 0, stirs = 0, maxStirs = 12, paddle = null, now = 0 } = {}) {
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }, hsh = (a, b) => ((a * 7349 + b * 1973) ^ 0x5bd1) % 97;
  R(0, 0, VAT_W, VAT_H, '#8a8f86'); for (let y = 0; y < 60; y += 9) for (let x = (y % 2) * 7 - 7; x < VAT_W; x += 15) { R(x, y, 14, 8, '#e8e2d2'); R(x, y, 14, 1, '#f8f4e8'); R(x, y + 7, 14, 1, '#c9c2b0'); }   // the tiled wall
  R(0, 60, VAT_W, 24, '#c9a06a'); R(0, 60, VAT_W, 1, '#6a4c28'); R(0, 61, VAT_W, 1, '#ecd0a0'); for (let y = 69; y < VAT_H; y += 13) { R(0, y, VAT_W, 1, '#a9824d'); R(0, y + 1, VAT_W, 1, '#d6b07a'); }   // the floor
  const [IX, IT, IW, IB] = VAT_IN, VX = IX - 4, VW = IW + 8, VT = IT - 3, VB = IB + 4, glow = phase === 'warm' ? Math.min(1, temp) : 0;
  R(VX + 6, VB + 4, 4, 8, '#3a3a3a'); R(VX + VW - 10, VB + 4, 4, 8, '#3a3a3a'); R(VX + 8, VB, VW - 16, 5, '#2e2e2e'); R(VX + 8, VB, VW - 16, 1, '#4a4a4a');   // the legs, the burner
  for (let i = 0; i < 7; i++) R(VX + 12 + i * 14, VB + 2, 6, 2, glow ? `rgb(${Math.round(150 + 105 * glow)},${Math.round(90 - 50 * glow)},20)` : '#555');   // its ring, glowing as it warms
  R(VX, VT, VW, VB - VT, '#b5652d'); R(VX, VT, 3, VB - VT, '#d58a4a'); R(VX + VW - 3, VT, 3, VB - VT, '#8a4a1e'); R(VX, VB - 3, VW, 3, '#8a4a1e'); R(VX + 6, VT + 6, 2, VB - VT - 12, 'rgba(255,255,255,0.18)');   // the copper
  R(VX - 2, VT - 2, VW + 4, 4, '#d58a4a'); R(VX - 2, VT - 2, VW + 4, 1, '#f0b070'); R(VX - 2, VT + 1, VW + 4, 1, '#8a4a1e');   // the rim
  if (glow) for (let i = 0; i < 7; i++) { const f = (Math.floor(now / 90) + i * 3) % 4; R(VX + 12 + i * 14, VB - 2 - f, 6, 2 + f, '#ff7a2a'); R(VX + 13 + i * 14, VB - 1 - f, 4, 1 + f, '#ffb347'); R(VX + 14 + i * 14, VB - f, 2, 1, '#fff0a0'); }   // flames licking the foot of the vat
  R(IX, IT, IW, IB - IT, '#4a2510');   // inside, dark
  // the contents
  const lvl = phase === 'fill' ? milk / holds : 1, top = Math.round(IB - 2 - (IB - IT - 6) * lvl);
  if (lvl > 0) {
    const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)), MILK = [246, 241, 227], CURD = [237, 226, 184], WHEY = [207, 210, 122];
    const k = phase === 'set' ? setK : phase === 'cut' ? 1 : phase === 'warm' ? Math.min(0.25, temp * 0.2) : 0, col = mix(MILK, CURD, k);
    R(IX, top, IW, IB - top, `rgb(${col.join(',')})`); R(IX, top, IW, 1, `rgb(${mix(col, [255, 255, 255], 0.5).join(',')})`);
    if (phase === 'set') for (let y = top + 2; y < IB; y += 3) for (let x = IX + 1; x < IX + IW - 1; x += 3) if (hsh(x, y) < 97 * setK * 0.35) R(x, y, 1, 1, '#d8c99a');   // the curd's matte grain, creeping in as it sets
    if (phase === 'cut') {   // stirred: the curd broken into grains, smaller with every stir, the whey rising round them
      const C = curds || vatCurds({}, stirs, maxStirs, null, now), k = Math.min(1, stirs / maxStirs), wc = mix([222, 220, 160], [186, 192, 92], k), rk = c => `rgb(${c.join(',')})`; R(IX, top, IW, IB - top, rk(wc)); R(IX, top, IW, 1, rk(mix(wc, [255, 255, 255], 0.55)));   /* the whey: greener and clearer the more has been pressed out */
      { const sp = Math.min(1, Math.abs(C.turn) / 1.2), cx = IX + IW / 2, cy = (IT + IB) / 2; C.spin = (C.spin || 0) + C.turn * 0.016; if (sp > 0.05) for (let i = 0; i < 26; i++) { const r = 0.25 + (hsh(i, 5) / 97) * 0.72, th = i * 2.4 + C.spin * (1.5 - r * 0.5), x = Math.round(cx + Math.cos(th) * r * (IW / 2 - 4)), y = Math.round(cy + Math.sin(th) * r * ((IB - IT) / 2 - 3)); if (y > top) R(x - 1, y, 2 + Math.round(3 * sp), 1, rk(mix(wc, [255, 255, 240], 0.45))); } }   /* streaks in it, round with the stirring */
      const lo = rk(mix([214, 200, 142], [205, 182, 108], k)), mid = rk(mix(CURD, [232, 212, 150], k)), hi = rk(mix([250, 244, 218], [248, 232, 178], k));   /* the curd: whiter soft, yellower and drier hard */
      for (const p of C.P.slice().sort((a, b) => a.y - b.y)) { const g = Math.max(2, Math.round(p.s)), x = Math.round(p.x - p.s / 2), y = Math.round(p.y - p.s / 2); if (g > 4) { R(x + 1, y, g - 2, g, mid); R(x, y + 1, g, g - 2, mid); R(x + 1, y, g - 2, 1, hi); R(x, y + 1, 1, g - 3, hi); R(x + 1, y + g - 1, g - 2, 1, lo); R(x + g - 1, y + 1, 1, g - 2, lo); if (g > 8) { R(x + 3, y + 3, 2, 1, hi); R(x + g - 5, y + g - 4, 2, 1, lo); } } else { R(x, y, g, g, mid); R(x, y, g, 1, hi); if (g > 2) R(x, y + g - 1, g, 1, lo); } }
    }
    if (phase === 'fill' && salt) for (let i = 0; i < 12; i++) R(IX + 6 + (hsh(i, 3) % (IW - 12)), top + 1 + (i % 2), 1, 1, '#ffffff');   // the salt on it
    if (phase === 'fill' || phase === 'warm') adds.forEach((c, j) => { for (let i = 0; i < 4; i++) R(IX + 8 + ((hsh(i + j * 5, 7) + j * 31) % (IW - 16)), top + 1 + ((i + j) % 3), 2, 1, c); });   // what was stirred in, floating
    if (phase === 'warm') { if (temp > green[1]) for (let i = 0; i < 8; i++) { const f = (Math.floor(now / 160) + i * 5) % 3; if (f !== 1) R(IX + 6 + i * 12, top + 1, 2, 2, 'rgba(255,255,255,0.8)'); }   // bubbling past the green
      if (temp >= hot) R(IX, top, IW, 2, '#e8d48a'); }   // a skin: too hot
  }
  if (phase === 'warm') { const n = Math.round(temp * 9); for (let i = 0; i < n; i++) { const t = (now / 35 + i * 29) % 30, x = IX + 8 + ((i * 37) % (IW - 16)) + Math.round(Math.sin((now / 300) + i) * 3), y = IT - 4 - t, w = 2 + Math.floor(t / 10); R(x - Math.floor(w / 2), y, w, 2, `rgba(150,170,185,${(0.85 * (1 - t / 30)).toFixed(2)})`); R(x - Math.floor(w / 2) + 1, y - 1, Math.max(1, w - 2), 1, `rgba(220,230,238,${(0.8 * (1 - t / 30)).toFixed(2)})`); } }   // steam: blue-grey puffs, widening as they rise
  // the dial on the vat's front: a round face in a dark rim, the green arc and the hot mark round it, the needle at the temperature
  { const DX = VX + VW + 10, DY = VT + 6, at = (v, r) => { const th = (225 - v / 1.2 * 270) * Math.PI / 180; return [DX + Math.round(r * Math.cos(th)), DY - Math.round(r * Math.sin(th))]; };
    R(VX + VW + 1, VT - 1, 4, 3, '#2b2420'); R(VX + VW + 1, VT - 1, 4, 1, '#4a4038');   // its bracket on the rim
    for (let dy = -8; dy <= 8; dy++) { const hw = Math.round(Math.sqrt(Math.max(0, 64 - dy * dy))); R(DX - hw, DY + dy, 2 * hw + 1, 1, '#2b2420'); } for (let dy = -6; dy <= 6; dy++) { const hw = Math.round(Math.sqrt(Math.max(0, 42 - dy * dy))); R(DX - hw, DY + dy, 2 * hw + 1, 1, '#f4efe2'); }
    for (let v = green[0]; v <= green[1]; v += 0.01) { const [x, y] = at(v, 5); R(x, y, 1, 1, '#5fa14a'); const [x2, y2] = at(v, 6); R(x2, y2, 1, 1, '#8fd36a'); }
    for (const v of [0, 0.3, 0.6, 0.9, 1.2]) { const [x, y] = at(v, 6); R(x, y, 1, 1, '#2b2420'); } { const [x, y] = at(hot, 6); R(x, y, 1, 1, '#c0392b'); const [x2, y2] = at(hot, 5); R(x2, y2, 1, 1, '#c0392b'); }
    for (let r = 0; r <= 5; r++) { const [x, y] = at(Math.min(1.2, temp), r); R(x, y, 1, 1, '#c0392b'); } R(DX, DY, 1, 1, '#2b2420'); }
  if (phase === 'cut') {   /* Build 807: on a little shelf at the left, the wheel it would make now: low and white when soft, tall and gold when hard */
    const f = stirs / maxStirs, w = f < 1 / 3 ? 'SOFT' : f < 2 / 3 ? 'MEDIUM' : 'HARD', H2 = stirs ? Math.round(6 + 7 * f) : 0, Y0 = 44, c = [[240, 232, 208], [226, 176, 74]], m2 = q => c[0].map((v, i) => Math.round((v + (c[1][i] - v) * f) * q)); R(2, Y0, 25, 2, '#8a5a2a'); R(2, Y0, 25, 1, '#b07a3e'); R(4, Y0 + 2, 2, 3, '#6b431f'); R(23, Y0 + 2, 2, 3, '#6b431f');
    if (H2) { const col = q => `rgb(${m2(q).map(v => Math.min(255, v)).join(',')})`; R(5, Y0 - H2, 19, H2, col(0.9)); R(4, Y0 - H2 + 1, 21, H2 - 2, col(0.9)); R(5, Y0 - H2 - 2, 19, 3, col(1.06)); R(7, Y0 - H2 - 3, 15, 1, col(1.06)); R(4, Y0 - H2 + 1, 2, H2 - 2, col(1)); R(21, Y0 - H2 + 1, 4, H2 - 2, col(0.76)); R(5, Y0 - 1, 19, 1, col(0.7)); if (f >= 1 / 3) R(9, Y0 - H2 + 4, 2, 1, col(0.68)); if (f >= 2 / 3) { R(16, Y0 - H2 + 6, 2, 1, col(0.68)); R(12, Y0 - H2 + 8, 1, 1, col(0.68)); }
      drawText(ctx, w, Math.round(14.5 - textWidth(w, 1) / 2), Y0 + 8, '#3b2314', 1, null); } }
  // the paddle in your hand: a long handle and a flat blade, down in the curd
  if (paddle) { const [px, py] = paddle; R(px - 1, py - 40, 3, 34, '#8c6a42'); R(px - 1, py - 40, 1, 34, '#b08a5a'); R(px + 1, py - 40, 1, 34, '#5a4020'); R(px - 6, py - 7, 13, 8, '#a07a4a'); R(px - 6, py - 7, 13, 1, '#c9a06a'); R(px - 6, py, 13, 1, '#5a4020'); R(px - 1, py - 7, 3, 1, '#5a4020'); }
}
// the big board in its panel, CUT_W × CUT_H pixels. Where each piece lies: {b, p, len, x, w, unit, from, top, base}
export const CUT_W = 176, CUT_H = 84;
const CUT = { loaf: { unit: 7, base: 66, h: 34 }, rolls: { unit: 10, base: 64, h: 24 }, flat: { unit: 8, base: 73, h: 34 } };
// Build 820: a wheel on the big board, seen a little from above: which of the four lines across it the mouse is nearest, and each piece, drawn a
// little out from the middle once it is cut, the far ones first
export const CHEESE = { x: CUT_W / 2, y: 57, rx: 44, ry: 16 };
export function cheeseAim(o, m) {
  const h = wheelTones(wheelLookOf(o.bread)).h, u = (m[0] - CHEESE.x) / CHEESE.rx, v = (m[1] - (CHEESE.y - h)) / CHEESE.ry; if (u * u + v * v > 1.7) return null;
  const k = ((Math.round(Math.atan2(v, u) / (Math.PI / 4)) % 4) + 4) % 4, a = k * Math.PI / 4; return { cheese: true, k, h, ends: [[-1, 1], [1, 1]].map(([s]) => [CHEESE.x + s * Math.cos(a) * CHEESE.rx, CHEESE.y - h + s * Math.sin(a) * CHEESE.ry]), cx: CHEESE.x, top: CHEESE.y - h - 6, base: CHEESE.y };
}
function drawCheese(ctx, o) {
  const T = wheelTones(wheelLookOf(o.bread)), { rx, ry } = CHEESE, W = rx * 2 + 4, H = ry * 2 + T.h + 4, mx = rx + 2, my = ry + T.h + 1, whole = p => p[1] === 8;
  const rows = (o.parts[0] || []).map(p => { const a = (p[0] + p[1] / 2) * Math.PI / 4; return { p, dx: whole(p) ? 0 : Math.round(Math.cos(a) * 5), dy: whole(p) ? 0 : Math.round(Math.sin(a) * 3) }; }).sort((a, b) => a.dy - b.dy);
  for (const { p, dx, dy } of rows) { const [f, n] = p, img = sprite(`ccut${T.key}:${f}:${n}`, W, H, P => {
    const inside = (x, y, r = 1) => { const u = (x + 0.5 - mx) / rx, v = (y + 0.5 - my) / ry; if (u * u + v * v > r) return false; return n === 8 || (((Math.atan2(v, u) / (Math.PI / 4) - f) % 8) + 8) % 8 < n; };
    for (let z = -1; z <= T.h; z++) for (let y = my - ry - 1; y <= my + ry; y++) for (let x = 0; x < W; x++) { if (!inside(x, y)) continue; const u = (x + 0.5 - mx) / rx, rr = d => { const v = (y + d + 0.5 - my) / ry; return u * u + v * v; }, rind = rr(0) > 0.9 || rr(1) > 1, yy = y - Math.max(0, z);
      if (z < 0) { if (y + 2 < H) P.px(x, y + 2, 'rgba(50,25,8,0.35)'); continue; }
      if (z === T.h) { const v = (y + 0.5 - my) / ry, r = u * u + v * v; P.px(x, yy, r > 0.9 ? (T.soft ? '#fffdf6' : v < 0 ? T.top : T.rim) : T.blue && noise(x * 3.1 + y * 17) > 0.93 ? T.vein : r > 0.8 && v > 0 ? T.side : T.top); continue; }
      const band = T.wax && z >= T.h * 0.35 && z < T.h * 0.7; if (rind) P.px(x, yy, band ? (u < -0.3 ? '#d9574a' : u > 0.55 ? '#8e2a20' : '#c0392b') : T.ring && z === Math.round(T.h * 0.25) ? T.ring : z === 0 ? T.lo : u > 0.6 ? T.lo : u < -0.5 ? T.side : T.rim);
      else { const q = noise(x * 5.3 + z * 11.7); P.px(x, yy, z === 0 ? T.lo : T.blue ? (q > 0.82 ? T.vein : T.side) : T.ring && z === Math.round(T.h * 0.25) ? T.ring : !T.soft && q > 0.95 ? T.lo : T.side); } } }, 'own');
    ctx.drawImage(img, CHEESE.x - mx + dx, CHEESE.y - my + dy); }
}
export function cutLayout(o) {
  if (!o.bread || o.bread.dish === 'cheese') return []; const C = CUT[o.bread.dish], out = [], gap = 2, between = 6; let x = 0;
  o.parts.forEach((row, b) => { if (b) x += between; row.forEach(([from, len], p) => { if (p) x += gap; out.push({ b, p, len, x, w: len * C.unit, unit: C.unit, from, top: C.base - C.h, base: C.base }); x += len * C.unit; }); });
  const off = Math.floor((CUT_W - x) / 2); for (const P of out) P.x += off; return out;
}
const noise = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
function drawPiece(ctx, dish, colours, P, full) {
  const T = breadTones(colours), C = CUT[dish], R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }, N = full * C.unit, x0 = P.x;
  if (dish !== 'flat') R(x0 + 1, P.base - 1, P.w, 3, 'rgba(50,25,8,0.35)');   // its shadow on the board
  for (let i = 0; i < P.w; i++) {
    const n = P.from * C.unit + i, e = Math.min(n, N - 1 - n) + 0.5, x = x0 + i;   // how far along the whole bread, and from its nearer end
    if (dish === 'flat') {   // from above: a round of it
      const u = (n + 0.5) / N * 2 - 1, half = Math.round(Math.sqrt(Math.max(0, 1 - u * u * 0.94)) * C.h / 2), my = P.base - C.h / 2;
      R(x, my + half, 1, 3, 'rgba(50,25,8,0.4)'); R(x, my - half, 1, half * 2, T.c); R(x, my - half, 1, 1, T.hi2); R(x, my - half + 1, 1, 2, T.hi); R(x, my + half - 3, 1, 2, T.lo); R(x, my + half - 1, 1, 2, T.dk);
      for (let k = 0; k < 3; k++) { const yy = Math.floor(noise(n * 3 + k * 17 + 5) * (half * 2 - 8)) - half + 4; if (half > 6 && noise(n + k * 31) > 0.72) R(x, my + yy, 1, 2, T.dk); else if (half > 6 && noise(n * 5 + k * 7) > 0.86) R(x, my + yy, 1, 1, T.hi2); }
      if (T.f && half > 6 && n % 7 === 3) { const yy = Math.floor(noise(n) * (half * 2 - 10)) - half + 5; R(x, my + yy, 1, 2, T.f); }
    } else {
      const r = dish === 'loaf' ? 13 : 17, round = e < r ? Math.sqrt(1 - ((r - e) / r) ** 2) : 1, h = Math.max(3, Math.round(C.h * ((dish === 'loaf' ? 0.5 : 0.35) + (dish === 'loaf' ? 0.5 : 0.65) * round)) - (e < 2 ? 3 : 0)), top = P.base - h;
      R(x, top, 1, h, T.c); R(x, top, 1, 2, T.hi2); R(x, top + 2, 1, Math.max(1, Math.round(h * 0.22)), T.hi); R(x, P.base - Math.round(h * 0.3), 1, Math.round(h * 0.3), T.lo); R(x, P.base - 2, 1, 2, T.dk);
      if (e < 2) R(x, top + 2, 1, h - 3, n < N / 2 ? T.hi : T.lo);
      if (dish === 'loaf') { const s = (n + 4) % 18; if (n > 8 && n < N - 8 && s < 7) { R(x, top + 1 + s, 1, 3, T.crumb2); R(x, top + 4 + s, 1, 1, T.dk); R(x, top + s, 1, 1, T.hi2); } }   // the baker's slashes
      else if (Math.abs(n - N / 2) < 5) { const k = Math.abs(n - N / 2) | 0; R(x, top + 3 + (k >> 1), 1, 2, T.lo); }
      if (noise(n * 1.7) > 0.55) R(x, P.base - 5 - Math.floor(noise(n * 2.3) * (h - 14 > 0 ? h - 14 : 1)), 1, 1, noise(n) > 0.5 ? T.lo : T.hi);
      if (T.f && n % 6 === 2) R(x, P.base - 6 - Math.floor(noise(n + 9) * Math.max(1, h - 15)), 2, 2, T.f);
      if (noise(n * 4.1) > 0.8) R(x, top + 1, 1, 1, '#fff3d6');   // a dusting of flour
    }
  }
  // the cut face shows on the right of every piece that isn't the bread's end, and lit on the left
  const face = (x, n) => {
    const e = Math.min(n, N - n); if (dish === 'flat') { const u = n / N * 2 - 1, half = Math.round(Math.sqrt(Math.max(0, 1 - u * u * 0.94)) * C.h / 2), my = P.base - C.h / 2; R(x, my - half, 1, half * 2 + 1, T.crumb); return; }
    const r = dish === 'loaf' ? 13 : 17, round = e < r ? Math.sqrt(1 - ((r - e) / r) ** 2) : 1, h = Math.round(C.h * ((dish === 'loaf' ? 0.5 : 0.35) + (dish === 'loaf' ? 0.5 : 0.65) * round)), top = P.base - h;
    R(x - 3, top + 3, 4, h - 4, T.rim); R(x - 2, top + 1, 2, 2, T.rim); R(x - 2, top + 4, 2, h - 6, T.crumb); R(x - 1, top + 3, 1, h - 5, T.crumb); R(x, top + 6, 1, h - 9, T.crumb2);
    for (let k = 0; k < 4; k++) R(x - 2 + (k % 2), top + 6 + Math.floor(noise(n + k * 13) * (h - 12)), 1, 1, T.crumb2); if (T.f) { R(x - 2, top + 7 + Math.floor(noise(n + 3) * (h - 14)), 2, 2, T.f); }
  };
  if (P.from + P.len < full) face(x0 + P.w - 1, (P.from + P.len) * C.unit);
}
// Build 262: the cells of a crop's picture that have something in them, cut k by k, for a heap of diced bits
const BITS = new Map();
const SOLID = new Map(), solidOf = img => { if (SOLID.has(img)) return SOLID.get(img); const d = img.getContext('2d').getImageData(0, 0, img.width, img.height).data, m = new Uint8Array(img.width * img.height); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 128 ? 1 : 0; SOLID.set(img, m); return m; };   // Build 273: which pixels of a sprite are solid, for drawing its cut faces
function bitsOf(img, k) { const key = img; let m = BITS.get(key); if (!m) BITS.set(key, m = new Map()); if (m.has(k)) return m.get(k); const w = img.width, h = img.height, cw = w / k, ch = h / k, out = []; let px = null; try { px = img.getContext('2d').getImageData(0, 0, w, h).data; } catch {}
  for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { let on = 0, all = 0; if (px) for (let y = Math.floor(b * ch); y < Math.floor((b + 1) * ch); y++) for (let x = Math.floor(a * cw); x < Math.floor((a + 1) * cw); x++) { all++; if (px[(y * w + x) * 4 + 3] > 0) on++; } if (!px || on / Math.max(1, all) > 0.6) out.push([a * cw, b * ch, cw, ch]); }
  if (!out.length) out.push([w / 4, h / 4, w / 2, h / 2]); m.set(k, out); return out; }
// Build 256: crops to chop: two rows of six, their places and a crumb's colour
export const chopSpots = o => (o?.chop?.cuts || []).map((c, i) => ({ x: 22 + (i % 6) * 22, y: 37 + Math.floor(i / 6) * 19, c: '#f3dfae', cuts: c }));
export function drawCutScene(ctx, o, { aim = null, knife = null, crumbs = [], species = null } = {}) {
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  R(0, 0, CUT_W, CUT_H, '#8a8f86'); for (let y = 0; y < 26; y += 9) for (let x = (y % 2) * 7 - 7; x < CUT_W; x += 15) { R(x, y, 14, 8, '#e8e2d2'); R(x, y, 14, 1, '#f8f4e8'); R(x, y + 7, 14, 1, '#cfc7b2'); }   // tiles on the wall
  R(0, 27, CUT_W, CUT_H, '#c9a06a'); R(0, 27, CUT_W, 1, '#6a4c28'); R(0, 28, CUT_W, 1, '#ecd0a0'); for (let y = 36; y < CUT_H; y += 13) { R(0, y, CUT_W, 1, '#a9824d'); R(0, y + 1, CUT_W, 1, '#d6b07a'); } for (let i = 0; i < 26; i++) R(noise(i) * CUT_W, 30 + noise(i + 40) * 52, 5 + noise(i + 80) * 9, 1, '#b98f58');   // the table
  R(5, 38, CUT_W - 10, 42, 'rgba(50,28,10,0.4)'); R(3, 36, CUT_W - 6, 41, '#a8693a'); R(3, 36, CUT_W - 6, 1, '#d69a62'); R(3, 37, CUT_W - 6, 1, '#be7d48'); R(3, 74, CUT_W - 6, 3, '#74431f'); R(3, 36, 1, 40, '#c98a52'); R(CUT_W - 4, 37, 1, 40, '#74431f');   // the board
  for (let i = 0; i < 34; i++) { const x = 6 + noise(i + 3) * (CUT_W - 40), w = 8 + noise(i + 11) * 22; R(x, 39 + noise(i + 23) * 33, w, 1, i % 3 ? '#98592d' : '#b97a46'); } for (let i = 0; i < 12; i++) R(20 + noise(i + 60) * 130, 42 + noise(i + 70) * 22, 1, 4 + noise(i + 5) * 6, '#8d5228');   // grain, and old knife marks
  R(CUT_W - 14, 54, 5, 5, '#5f3518'); R(CUT_W - 13, 55, 3, 3, '#c9a06a');   // the hanging hole
  if (o.pie) drawPiesOnBoard(ctx, o.pie);   // Build 294
  if (o.bread?.dish === 'cheese') drawCheese(ctx, o); else if (o.bread) { const full = CUT_FULL[o.bread.dish]; for (const P of cutLayout(o)) drawPiece(ctx, o.bread.dish, o.bread.colours, P, full); }
  if (o.chop && species) { const img = produceSprite(species), w = img.width, h = img.height, hw = w >> 1, hh = h >> 1, M = solidOf(img), face = tint(insideOf(species)); for (const P of chopSpots(o)) { R(P.x + 2, P.y + 14, 12, 2, 'rgba(50,25,8,0.35)');   // whole, halved, quartered
    if (!P.cuts) ctx.drawImage(img, P.x, P.y, 16, 16); else if (P.cuts === 1) { ctx.drawImage(img, 0, 0, hw, h, P.x - 1, P.y, 8, 16); ctx.drawImage(img, hw, 0, w - hw, h, P.x + 9, P.y + 1, 8, 16); for (let y = 0; y < h; y++) { if (M[y * w + hw - 1]) R(P.x - 2 + hw, P.y + y, 1, 1, face); if (M[y * w + hw]) R(P.x + 9, P.y + 1 + y, 1, 1, face); } }
    else if (P.cuts < 4) { const t = Math.round(h / 3);   // Build 326: chunks: cut across into three big rounds, pulled a little apart, each showing its pale face
      for (const [k, dx] of [[0, 0], [1, 1], [2, -1]]) { const sy = k * t, sh = k === 2 ? h - sy : t, dy = k * 2; ctx.drawImage(img, 0, sy, w, sh, P.x + dx, P.y - 2 + sy + dy, 16, sh); if (k) for (let x = 0; x < w; x++) if (M[sy * w + x]) R(P.x + dx + x, P.y - 2 + sy + dy, 1, 1, face); } }
    else if (P.cuts < 6) { const g = species.genome, skin = tint([g.hue1, g.sat1, g.light1]);   // Build 326: diced: a loose heap of little cubes, lit on top, shaded on the side, some still in their skin
      for (const [cx, cy, sk] of [[1, 11, 0], [5, 12, 1], [9, 11, 0], [12, 12, 0], [3, 8, 0], [7, 9, 0], [11, 8, 1], [5, 5, 0], [9, 5, 0]]) { const c = sk ? skin : face, x = P.x + cx, y = P.y + cy - 2; R(x, y, 3, 3, c); R(x, y, 3, 1, tint(sk ? [g.hue1, g.sat1, Math.min(0.9, g.light1 + 0.15)] : insideOf(species), 0.12)); R(x + 3, y + 1, 1, 3, 'rgba(60,30,10,0.45)'); R(x + 1, y + 3, 3, 1, 'rgba(60,30,10,0.45)'); } }
    else { const cells = bitsOf(img, 6), d = 3, rows = [7, 6, 4, 2]; let n = 0; rows.forEach((m, r) => { for (let c = 0; c < m; c++, n++) { const [sx, sy, cw, ch] = cells[Math.floor(noise(n * 13 + P.x) * cells.length)], bx = Math.round(P.x + 8 - m * d / 2 + c * d + (noise(n + P.y) - 0.5) * 1.5), by = Math.round(P.y + 15 - (r + 1) * (d - 1)); ctx.drawImage(img, sx, sy, cw, ch, bx, by, d, d); if (n % 2 && M[Math.floor(sy + ch / 2) * w + Math.floor(sx + cw / 2)]) R(bx + 1, by + 1, d - 2, d - 2, face); } }); } } }   // Build 262: fine: a heap of bits (Build 273: half of them showing the inside)
  if (aim?.cheese) { const [[ax, ay], [bx, by]] = aim.ends, n = Math.ceil(Math.hypot(bx - ax, by - ay)); for (let i = 0; i <= n; i++) if (i % 5 < 3) R(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, 1, 1, '#3b2314'); }   // Build 820: right across the wheel
  else if (aim) for (let y = aim.top - 2; y < aim.base + 3; y += 4) R(aim.cx, y, 1, 2, '#fff8e2');   // where it would cut
  for (const m of crumbs) R(m.x, m.y, 1, 1, m.c || '#f3dfae');
  if (knife) {   // held across the bread, its handle to you; a cut saws it to and fro and sinks it through
    const [kx, top, k, quick] = knife, x = Math.round(kx), saw = k == null || quick ? 0 : Math.round(Math.sin(k * 26) * 4), y = Math.round(top - 12 + (k == null ? -4 : Math.min(1, k / 0.8) * 10)) + saw, L = 44;
    if (k == null) R(x + 4, y + 6, 4, L, 'rgba(40,22,8,0.22)');
    R(x + 1, y, 1, 3, '#cfd6de'); R(x, y + 3, 4, L, '#cfd6de'); R(x + 2, y + 1, 1, 2, '#eef2f6'); R(x + 1, y + 3, 1, L, '#f4f7fa'); R(x + 3, y + 3, 1, L, '#98a2ae'); for (let i = 0; i < L; i += 2) R(x, y + 3 + i, 1, 1, '#98a2ae');
    R(x - 1, y + L + 3, 6, 2, '#8a7a52'); R(x, y + L + 5, 4, 16, '#4a2c16'); R(x, y + L + 5, 1, 16, '#7a4d2a'); R(x + 3, y + L + 5, 1, 16, '#2c180b'); for (const a of [8, 13, 18]) R(x + 1, y + L + a, 1, 1, '#d9b36a');
  }
}
const CUT_FULL = { loaf: 16, rolls: 4, flat: 8 };
// Build 294: the pies on the board, in their tins: as many as the pastry makes, filled to the level the filling reaches,
// with the lid picked (or open while it is being filled)
export const piesOnBoard = pie => Math.max(1, Math.floor((pie?.dough?.flour || []).reduce((a, f) => a + f.qty, 0) / 3));
export function drawPiesOnBoard(ctx, pie) {
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }, P = { rect: R, px: (x, y, c) => R(x, y, 1, 1, c) };
  const n = Math.min(4, piesOnBoard(pie)), units = (pie.fill || []).reduce((a, p) => a + p.qty, 0) + 2 * (pie.jam || []).reduce((a, j) => a + j.qty, 0), full = Math.min(1, units / Math.max(1, n * 3));
  const rx = n <= 1 ? 34 : n === 2 ? 30 : n === 3 ? 24 : 18, ry = Math.round(rx * 0.42), gap = (CUT_W - 12) / n, cy = 54;
  for (let i = 0; i < n; i++) { const cx = Math.round(6 + gap * (i + 0.5));
    for (let y = -ry; y <= ry; y++) { const w = Math.round((rx + 2) * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.5)) ** 2))); R(cx - w + 3, cy + y + 7, w * 2, 1, 'rgba(50,25,8,0.28)'); }   // its shadow on the board
    drawPieTop(P, cx, cy, rx, ry, pie.tint || [38, 0.4, 0.82], units ? pie.hue || [350, 0.6, 0.4] : null, units ? pie.lid || 'open' : null, full, true, Math.max(3, Math.round(ry / 3))); }
}
// each bakery station as it stands, for the world, your arms and its panel
export function bakeryLook(S, state, o, frame = 0) {
  if (o.kind === 'mashtun') return tunSprite(!!o.malt?.length, !!o.wort, !o.off && !!o.malt?.length && (o.prog || 0) > 0, frame);   // Build 650
  if (o.kind === 'copper') return copperSprite(!!o.wort, !!o.wort && !o.done && !o.off, !!o.done, frame);
  if (o.kind === 'kettle') return kettleSprite(o.pot?.length ? S.potColour(state, o) : null, o.done > 0, frame % 4);   // Build 254
  if (o.kind === 'stockpot') return stockpotSprite(o.pot?.length ? S.soupColours(state, o.pot)[0] : null, S.potStarted(o) && !o.need && !o.off, frame % 4);   // Build 263
  if (o.kind === 'chopper') return chopperSprite(o.box?.[0] ? S.choppedItem(state, o.box[0].species, 0, 1).colours[0] : null, o.box?.length && !o.need && !o.off ? frame % 4 : 0);   // Build 256
  if (o.kind === 'mixer') return mixerSprite(o.flour?.length ? S.mixTint(state, o.flour) : null, o.prog > 0 ? frame % 4 : 0, o.prog > 0);   // Build 255
  if (o.kind === 'proofer') return prooferSprite(Math.min(4, Math.ceil((o.trays || []).length / 2)), (o.trays || [])[0]?.tint || null);
  if (o.kind === 'tunnel') return tunnelSprite((o.trays || []).length ? S.factorySet(o).heat : 0, (o.trays || [])[0] ? S.breadColours(state, o.trays[0].dough)[0] : null, frame % 4);
  if (o.kind === 'vat') return vatSprite(Math.min(3, Math.ceil((o.yeast || 0) / 8)), o.need || o.off ? 0 : frame % 4);
  if (o.kind === 'piefill') return pieFillerSprite(o.pot?.length ? S.potColours(state, o.pot)[0] : o.jam?.[0]?.colours?.[0] || null, o.trays?.[0]?.tint || null, frame % 4, !!o.trays?.length && !o.need && !o.off);   // Build 296
  if (o.kind === 'packer') return packerSprite(o.box?.[0]?.g || null, !o.need && !o.off && !!o.box?.length ? frame % 4 : 0);
  if (o.kind === 'fridge' || o.kind === 'freezer') return coldSprite(o.kind, (o.slots || []).filter(Boolean).length);   // Build 252
  if (o.kind === 'cutboard' && o.pie) return cutboardSprite('pie', [o.pie.tint || [38, 0.4, 0.82], o.pie.hue || null], ['closed', 'vented', 'lattice', 'open'].indexOf(o.pie.lid), 16);   // Build 294
  if (o.kind === 'cutboard') return cutboardSprite(o.bread ? o.bread.dish : o.chop ? 'chop' : null, o.bread?.colours || (o.chop ? S.choppedItem(state, o.chop.species, 0, 1).colours : null), o.chop ? S.chopDone(o) : Math.min(6, S.cutsIn(o)), (o.parts || []).flat().reduce((a, [, w]) => a + w, 0));   // Build 251
  if (o.kind === 'churn') return churnSprite((o.milk || []).length > 0, (o.out || []).length > 0, frame);   // Build 363
  if (o.kind === 'icemachine') return iceMachineSprite(o.phase === 'churn' ? 'churn' : (o.out || []).length ? 'done' : (o.milk || []).length || (o.fruit || []).length ? 'mix' : 'empty', (o.fruit || [])[0] ? S.potColours(state, [{ species: o.fruit[0].species, qty: 1 }])[0] : (o.out || [])[0]?.colours?.[0] || null, frame);   // Build 450
  if (o.kind === 'cheesevat') { const ph = S.vatPhase(state, o); return cheeseVatSprite(ph === 'fill' ? ((o.milk || []).length ? 'milk' : 'empty') : ph, o.cuts || 0, frame); }   // Build 436
  if (o.kind === 'mill') return millSprite(S.grainIn(o) > 0, S.flourIn(o) ? S.mixTint(state, o.out) : null, frame);
  if (o.kind === 'crock') { const st = S.crockStage(o); return crockSprite(st === 'empty' ? ((o.pressed || 0) >= 2 ? 'pulp' : o.fruit?.length ? 'fruit' : 'empty') : st, st === 'live' ? Math.min(3, Math.ceil((o.yeast || 0) / 13)) : 0, frame % 2); }
  if (o.kind === 'caketable') { const n = S.cakeOn(o), q = n && o.cake.ops.length ? cakeTones(o.cake) : null; return cakeTableSprite(n, q?.icing, q && o.cake.ops.some(p => p.t === 'shell' || p.t === 'rose') ? q.edge : null); }   /* Build 835 */
  if (o.kind === 'bowl' && o.mix) { const M = o.mix, ic = M.type === 'icing', n = S.mixIn(o), c = ic ? S.icingHue(S.icingColour(state, M)).c : n && M.flour?.length ? S.mixTint(state, M.flour) : null; return bowlSprite(!n ? 'empty' : ic ? (M.stir ? 'dough' : 'flour') : M.stir ? 'wet' : 'flour', 0, ic || !M.stir || !c ? c : [46, 0.7, 0.72]); }   /* Build 834 */
  if (o.kind === 'bowl') { const n = S.doughIn(o), c = n ? S.mixTint(state, o.flour) : null, p = o.proof || 0; return bowlSprite(!n ? 'empty' : (o.knead || 0) >= 100 ? 'rise' : o.knead ? 'dough' : o.water ? 'wet' : 'flour', (o.knead || 0) >= 100 ? (p > 125 ? 1 : p > 110 ? 2 : Math.min(4, 1 + Math.floor(p / 28))) : 0, c); }
  return ovenSprite(o.heat || 0, o.ready ? o.ready.colours?.[0] : o.tray ? S.breadColours(state, o.tray)[0] : null, !!o.burnt, S.isCakeTray(o.tray) ? null : o.ready?.dish === 'pie' ? o.ready.colours?.[1] || [350, 0.6, 0.4] : o.tray?.pie ? o.tray.pie.hue || [350, 0.6, 0.4] : null, S.isCakeTray(o.tray) ? o.tray.layers : 0);
}
// Build 247: the picture of every kitchen thing as an item, square, in one place: pockets, hands, chests and panels all
// read it from here (the hotbar drew none of them). null for anything that isn't the kitchen's.
const SQ = new Map();
const square = (key, img) => { if (!SQ.has(key)) { const n = Math.max(img.width, img.height), [c, ctx] = makeCanvas(n, n); ctx.drawImage(img, Math.floor((n - img.width) / 2), n - img.height); SQ.set(key, c); } return SQ.get(key); };
// how a packed thing shows in the dispatch crate
// the colour a pie's filling shows: its lead crop's, or the jam's
export const pieFill = pie => pie?.hue || pie?.jam?.[0]?.colours?.[0] || null;
export const crateLook = d => d.dish === 'pie' ? { pie: true, c: d.colours?.[0] || [34, 0.65, 0.52], f: d.colours?.[1] || [350, 0.6, 0.4] } : d.dish === 'soup' ? { soup: true, c: d.colours?.[0] || [30, 0.5, 0.5] } : d.dish && d.dish !== 'jam' ? { bread: true, c: d.colours?.[0] || [32, 0.6, 0.5] } : d.colours?.[0] || null;
export function kitchenIcon(it) {
  switch (it.kind) {
    case 'butter': return butterIcon();   // Build 363
    case 'bpaper': return bpaperIcon();
    case 'churn': return square('churn', churnSprite(true, true, 0));
    case 'cask': return it.bottles ? caskIcon(it.colours) : caskIcon(null, true);   /* Build 651 (657: empty) */
    case 'mashtun': return square('mashtun', tunSprite(true, false, false, 0));   /* Build 650 */ case 'copper': return square('copper', copperSprite(true, false, false, 0));
    case 'cheesevat': return square('cheesevat', cheeseVatSprite('milk', 0, 0));   // Build 436
    case 'icemachine': return square('icemachine', iceMachineSprite('mix', [340, 0.6, 0.6], 0));   // Build 450
    case 'icetruck': return iceTruckIcon();   // Build 451
    case 'cshelf': return square('cshelf', cshelfSprite(['hard', null, 'soft']));   // Build 438
    case 'dish': return it.dish === 'ale' ? drinkBottleIcon(it) : it.dish === 'icecream' ? iceTubIcon(it.colours?.[0] || null) : it.dish === 'cheese' ? wheelIcon(wheelLookOf(it)) : it.dish === 'butter' ? butterPacketIcon() : it.dish === 'pie' ? pieSprite(it.lid, it.colours) : it.dish === 'soup' ? tubSprite(it.colours, it.tops) : it.dish && it.dish !== 'jam' ? breadSprite(it.dish, it.colours) : jarSprite(it.colours, it.tops);
    case 'jar': return jarSprite(null);
    case 'tub': return tubSprite(null);   // Build 262
    case 'blender': return blenderIcon();   // Build 266
    case 'kfloor': return kfloorTile(1);
    case 'sugar': return sugarIcon(it.tint);
    case 'sugarworks': return square('sugarworks', sugarWorksSprite(true, true));
    case 'stove': return square('stove', stoveSprite(0));
    case 'dispatch': return square('dispatch', dispatchSprite([[350, 0.7, 0.45], [230, 0.55, 0.4], [10, 0.7, 0.45]]));
    case 'van': case 'vanstop': case 'van1': case 'van2': { const lv = it.kind === 'van2' ? 2 : it.kind === 'van1' ? 1 : 0; return square('vanside' + lv, parkedVanSprite(lv)); }   // Build 275
    case 'ksign': return square('ksign', roadSignSprite('KITCHEN'));
    case 'flour': return flourIcon(it.tint);   // Build 248: the bakery
    case 'yeast': return yeastIcon();
    case 'salt': return saltIcon();
    case 'breadbag': return breadBagIcon();
    case 'tray': return it.dough?.shape === 'pastry' ? pieTrayIcon(it.tint, it.dough.pie ? pieFill(it.dough.pie) : null, it.dough.pie?.lid) : trayIcon(it.dough?.shape, it.tint);   // Build 294: pastry, and pies to bake
    case 'caketable': return square('caketable', cakeTableSprite(2, 'pink', 'cream')); case 'cakebox': case 'cakeboxes': return emptyCakeBoxIcon(); case 'cake': return cakeBoxIcon(it);   /* Build 835 */
    case 'caketin': case 'caketins': return cakeTinIcon(it.cake?.layers || 3, it.tint || null); case 'layer': return cakeLayerIcon(it.tint); case 'icing': return icingIcon(CONFIG.kitchen.cake.colours[it.colour]?.c);   /* Build 834 */
    case 'piebox': return pieBoxIcon();
    case 'mill': return square('mill', millSprite(true, [38, 0.5, 0.85]));
    case 'crock': return square('crock', crockSprite('live', 3));
    case 'bowl': return square('bowl', bowlSprite('rise', 3));
    case 'loose': return looseIcon(it.dish, it.colours);   // Build 254
    case 'kettle': return square('kettle', kettleSprite([350, 0.7, 0.45], true, 1));
    case 'stockpot': return square('stockpot', stockpotSprite([28, 0.6, 0.5], true, 1));   // Build 263
    case 'chopped': return choppedIcon(it.colours, it.size || 1, !!it.leaf);   // Build 256
    case 'chopper': return square('chopper', chopperSprite([100, 0.6, 0.45], 1));
    case 'mixer': return square('mixer', mixerSprite([38, 0.5, 0.8], 1, true));
    case 'proofer': return square('proofer', prooferSprite(3, [38, 0.5, 0.82]));
    case 'tunnel': return square('tunnel', tunnelSprite(2, [32, 0.6, 0.5], 1));
    case 'vat': return square('vat', vatSprite(2, 1));
    case 'piefill': return square('piefill', pieFillerSprite([355, 0.8, 0.45], [38, 0.4, 0.82], 0, true));   // Build 296
    case 'packer': return square('packer', packerSprite({ dish: 'jam', colours: [[350, 0.7, 0.45]] }, 1));
    case 'fridge': case 'freezer': return square(it.kind, coldSprite(it.kind, 0));   // Build 252
    case 'slice': return sliceIcon(it.dish, it.w, it.colours, it.look);   // Build 251
    case 'cutboard': return square('cutboard', cutboardSprite('loaf', [[34, 0.62, 0.5]], 3, 16));
    case 'oven': return square('oven', ovenSprite(2, [32, 0.6, 0.5]));
    default: return null;
  }
}

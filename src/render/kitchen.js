// The kitchen's art (Build 242): quarry-tile floor, the iron range with its copper pot, jam jars under your label, the
// dispatch crate and the grocer's van. 1 unit = 1 pixel, cached by what they show.
import { pixelDrawer, makeCanvas, hsl } from './palette.js';
import { drawText } from './font.js';
import { roadSignSprite } from './sprites.js';

const cache = new Map();
function sprite(key, w, h, draw) {
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); cache.set(key, c); return c;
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
    P.rect(3, 5, 8, 5, cu); P.rect(3, 9, 8, 1, cuLo); P.rect(10, 5, 1, 5, cuLo); P.rect(3, 5, 1, 4, cuHi); P.px(2, 6, cuLo); P.px(11, 6, cuLo);
    P.rect(3, 4, 8, 1, '#6e4320');
    if (burnt) { P.rect(4, 4, 6, 1, '#1a1410'); P.px(5, 3, '#2a2420'); }
    else if (fill) { P.rect(4, 4, 6, 1, jamColour(fill)); P.px(5, 4, jamColour(fill, 0.18)); }
  });
}
// A jar of jam (16×16): lid, glass, the jam, and your label across it
export function jarSprite(colours = null) {
  const a = colours?.[0], b = colours?.[1];
  return sprite(`jar:${a ? a.map(v => Math.round(v * 100)).join(',') : 'empty'}:${b ? b.map(v => Math.round(v * 100)).join(',') : ''}`, 16, 16, P => {
    const glass = '#cfe6ee', glassLo = '#8fb3c0', lid = '#c9a227', lidHi = '#f0d470', lidLo = '#8a6a18';
    P.rect(4, 2, 8, 2, lid); P.rect(4, 2, 8, 1, lidHi); P.rect(4, 3, 8, 1, lidLo);   // lid
    P.rect(5, 4, 6, 1, glassLo);   // neck
    P.rect(3, 5, 10, 10, glassLo); P.rect(4, 5, 8, 9, a ? jamColour(a) : glass); P.rect(4, 14, 8, 1, glassLo);
    if (a) { if (b) { P.px(5, 12, jamColour(b)); P.px(9, 6, jamColour(b)); P.px(10, 12, jamColour(b)); } P.px(5, 6, jamColour(a, 0.25)); }
    else P.rect(5, 6, 1, 7, '#ffffff');
    P.rect(4, 9, 8, 3, '#f5e6c3'); P.rect(4, 9, 8, 1, '#fbf0d6'); P.rect(5, 10, 6, 1, '#8a6a3a');   // the label: your farm's
    P.px(4, 6, '#ffffff'); P.px(4, 7, 'rgba(255,255,255,0.6)');   // shine
  });
}
// The dispatch crate (16×18): slatted, stencilled for the van; the jars in it stand up over the front, in their jam's
// colours (up to four show). cols: [[h,s,l], ...]
export function dispatchSprite(cols = []) {
  const key = 'dispatch:' + cols.slice(0, 4).map(c => c ? c.map(v => Math.round(v * 100)).join(',') : '-').join('|');
  return sprite(key, 16, 18, (P, ctx) => {
    const w = '#c9a06a', wd = '#9c7444', wl = '#e2bf88';
    P.rect(1, 6, 14, 1, wd); P.rect(2, 7, 12, 1, '#5a3e22');   // the open top, its dark inside
    cols.slice(0, 4).forEach((c, i) => { const x = 2 + i * 3; P.rect(x, 1, 3, 1, '#c9a227'); P.px(x, 1, '#f0d470'); P.rect(x, 2, 3, 5, '#8fb3c0'); P.rect(x, 3, 3, 4, c ? jamColour(c) : '#cfe6ee'); P.rect(x, 4, 3, 1, '#f5e6c3'); P.px(x, 3, 'rgba(255,255,255,0.5)'); });
    P.rect(1, 7, 14, 10, w); P.rect(1, 7, 14, 1, wl); P.rect(1, 16, 14, 1, wd); P.rect(1, 11, 14, 1, wd); P.rect(1, 7, 1, 10, wd); P.rect(14, 7, 1, 10, wd);
    drawText(ctx, 'VAN', 3, 12, '#4a6a3a', 1, null);
  });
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
// Build 245: the sugar works (16×24): a hopper of beets on top, the copper boiling pan, an iron firebox, and a spout
// running white sugar into a sack at its foot. full: beets show in the hopper; made: the sack bulges
export function sugarWorksSprite(full = false, made = false, on = false) {
  return sprite(`sugarworks${full ? 1 : 0}${made ? 1 : 0}${on ? 1 : 0}`, 16, 24, P => {
    const iron = '#3a3a42', ironHi = '#5a5a66', cu = '#c07a3c', cuLo = '#8a5228', cuHi = '#e8a564', wood = '#8c5a2b';
    P.rect(3, 0, 10, 5, wood); P.rect(4, 5, 8, 2, wood); P.rect(3, 0, 10, 1, '#b07a3e'); P.rect(6, 7, 4, 1, '#6a4220');   // the hopper
    if (full) { P.rect(4, 1, 8, 3, '#7a1f3a'); P.px(5, 1, '#a8325a'); P.px(9, 2, '#a8325a'); P.px(7, 1, '#4a8a3a'); P.px(10, 1, '#4a8a3a'); }   // beets
    P.rect(2, 8, 12, 6, cu); P.rect(2, 8, 12, 1, cuHi); P.rect(2, 13, 12, 1, cuLo); P.rect(13, 9, 1, 4, cuLo); P.rect(5, 10, 6, 1, cuLo);   // the boiling pan
    P.rect(3, 14, 10, 8, iron); P.rect(3, 14, 10, 1, ironHi); P.rect(5, 17, 6, 3, on ? '#e0762a' : '#1e1e24'); if (on) P.px(7, 18, '#ffd27a');   // the firebox
    P.rect(3, 22, 2, 2, iron); P.rect(11, 22, 2, 2, iron);
    P.rect(13, 12, 2, 1, ironHi); P.rect(14, 13, 1, 4, ironHi);   // the spout
    P.rect(12, 18, 4, 6, '#c9b38a'); P.rect(12, 18, 4, 1, '#e2d2ae'); if (made) { P.rect(12, 17, 4, 2, '#fbf8f0'); P.px(13, 16, '#ffffff'); } P.rect(12, 21, 4, 1, '#a08a62');   // the sack
  });
}
// a bag of sugar (16×16): white crystals heaped in a paper bag
export function sugarIcon() {
  return sprite('sugar', 16, 16, P => {
    P.rect(4, 6, 8, 9, '#e9dcc0'); P.rect(4, 6, 8, 1, '#fbf3df'); P.rect(11, 7, 1, 8, '#c9b38a'); P.rect(4, 14, 8, 1, '#c9b38a');
    P.rect(3, 4, 10, 3, '#fbf8f0'); P.rect(5, 3, 6, 1, '#ffffff'); P.px(4, 4, '#ffffff'); P.px(9, 5, '#e6eef2'); P.px(6, 5, '#e6eef2');
    P.rect(5, 9, 6, 3, '#4a7f3a'); P.rect(6, 10, 4, 1, '#fbf3df');   // the label
  });
}
// Build 247: the picture of every kitchen thing as an item, square, in one place: pockets, hands, chests and panels all
// read it from here (the hotbar drew none of them). null for anything that isn't the kitchen's.
const SQ = new Map();
const square = (key, img) => { if (!SQ.has(key)) { const n = Math.max(img.width, img.height), [c, ctx] = makeCanvas(n, n); ctx.drawImage(img, Math.floor((n - img.width) / 2), n - img.height); SQ.set(key, c); } return SQ.get(key); };
export function kitchenIcon(it) {
  switch (it.kind) {
    case 'dish': return jarSprite(it.colours);
    case 'jar': return jarSprite(null);
    case 'kfloor': return kfloorTile(1);
    case 'sugar': return sugarIcon();
    case 'sugarworks': return square('sugarworks', sugarWorksSprite(true, true));
    case 'stove': return square('stove', stoveSprite(0));
    case 'dispatch': return square('dispatch', dispatchSprite([[350, 0.7, 0.45], [230, 0.55, 0.4], [10, 0.7, 0.45]]));
    case 'ksign': return square('ksign', roadSignSprite('KITCHEN'));
    default: return null;
  }
}

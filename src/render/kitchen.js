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
  const key = 'dispatch:' + cols.slice(0, 4).map(c => c?.bread ? 'b' + ckey(c.c) : ckey(c)).join('|');
  return sprite(key, 16, 18, (P, ctx) => {
    const w = '#c9a06a', wd = '#9c7444', wl = '#e2bf88';
    P.rect(1, 6, 14, 1, wd); P.rect(2, 7, 12, 1, '#5a3e22');   // the open top, its dark inside
    cols.slice(0, 4).forEach((c, i) => { const x = 2 + i * 3; if (c?.bread) { P.rect(x, 2, 3, 5, tint(c.c)); P.rect(x, 1, 2, 1, tint(c.c, 0.1)); P.rect(x + 2, 2, 1, 5, tint(c.c, -0.12)); P.rect(x, 5, 3, 2, '#e9dcc0'); return; } P.rect(x, 1, 3, 1, '#c9a227'); P.px(x, 1, '#f0d470'); P.rect(x, 2, 3, 5, '#8fb3c0'); P.rect(x, 3, 3, 4, c ? jamColour(c) : '#cfe6ee'); P.rect(x, 4, 3, 1, '#f5e6c3'); P.px(x, 3, 'rgba(255,255,255,0.5)'); });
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
  });
}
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
  });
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
  });
}
// The oven (16×26): a whitewashed brick oven: a domed top, a chimney, an arched mouth that glows with the heat and shows the tray
export function ovenSprite(heat = 0, bread = null, burnt = false) {
  return sprite(`oven${heat}${ckey(bread)}${burnt ? 1 : 0}`, 16, 26, P => {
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
    else if (bread) { P.rect(4, 16, 3, 2, tint(bread)); P.rect(9, 16, 3, 2, tint(bread)); P.rect(5, 15, 2, 1, tint(bread, 0.08)); P.rect(9, 15, 2, 1, tint(bread, 0.08)); }
    P.rect(4, 20, 8, 1, '#4a3024');
  });
}
// breads (16×16) in a paper bag under your label. colours: [crust, fleck of what is in it]
export function breadSprite(shape = 'loaf', colours = null) {
  const a = colours?.[0] || [32, 0.6, 0.5], f = colours?.[1];
  return sprite(`bread${shape}${ckey(a)}${ckey(f)}`, 16, 16, P => {
    const c = tint(a), hi = tint(a, 0.12), lo = tint(a, -0.14), paper = '#e9dcc0', pl = '#fbf3df', pd = '#c4b08a';
    if (shape === 'loaf') { P.rect(3, 2, 10, 7, c); P.rect(4, 1, 8, 1, c); P.rect(4, 1, 7, 1, hi); P.rect(3, 2, 1, 6, hi); P.rect(12, 2, 1, 7, lo); for (const x of [5, 8, 10]) { P.px(x, 3, lo); P.px(x + 1, 2, hi); P.px(x, 4, lo); } if (f) { P.px(6, 5, tint(f)); P.px(10, 4, tint(f)); P.px(4, 6, tint(f)); P.px(8, 6, tint(f)); } }
    else if (shape === 'rolls') { for (const [x, y] of [[2, 4], [9, 4], [5, 1]]) { P.rect(x, y + 1, 6, 4, c); P.rect(x + 1, y, 4, 1, hi); P.px(x + 1, y + 1, hi); P.rect(x + 5, y + 1, 1, 4, lo); P.rect(x, y + 4, 6, 1, lo); P.px(x + 3, y + 1, lo); if (f) { P.px(x + 2, y + 2, tint(f)); P.px(x + 4, y + 3, tint(f)); } } }
    else { for (const y of [1, 5]) { P.rect(4, y, 8, 1, hi); P.rect(2, y + 1, 12, 2, c); P.px(2, y + 1, hi); P.rect(4, y + 3, 8, 1, lo); P.px(13, y + 2, lo); P.px(3, y + 3, lo); P.px(12, y + 3, lo); } for (const [x, y] of [[5, 2], [9, 3], [11, 6], [6, 6]]) P.px(x, y, lo); if (f) { P.px(7, 2, tint(f)); P.px(10, 5, tint(f)); P.px(4, 6, tint(f)); } }
    P.rect(2, 8, 12, 7, paper); P.rect(2, 8, 12, 1, pl); for (let x = 2; x < 14; x += 2) P.px(x, 7, paper); P.rect(13, 9, 1, 6, pd); P.rect(2, 15, 12, 1, pd); P.px(2, 9, pl);   // the bag
    P.rect(4, 10, 8, 3, '#4a7f3a'); P.rect(5, 11, 6, 1, pl);   // your label
  });
}
// flour (16×16): a tied cotton sack, a scoop of it showing in its own colour
export function flourIcon(c = [38, 0.5, 0.85]) {
  return sprite('flour' + ckey(c), 16, 16, P => {
    P.rect(3, 6, 10, 9, '#e6dcc6'); P.rect(3, 6, 1, 8, '#f8f2e4'); P.rect(12, 7, 1, 8, '#bfb293'); P.rect(3, 14, 10, 1, '#bfb293');
    P.rect(2, 4, 12, 3, '#d8ccb0'); P.rect(3, 3, 10, 3, tint(c)); P.rect(5, 2, 6, 1, tint(c, 0.06)); P.px(4, 3, tint(c, 0.1)); P.px(10, 4, tint(c, -0.08));
    P.rect(5, 9, 6, 4, tint(c, -0.12)); P.rect(5, 9, 6, 1, tint(c, -0.2)); P.px(8, 10, '#5f3b1a'); P.px(7, 11, '#5f3b1a'); P.px(9, 11, '#5f3b1a'); P.px(8, 12, '#5f3b1a');   // an ear of grain
  });
}
export function yeastIcon() {
  return sprite('yeast', 16, 16, P => {
    P.rect(4, 3, 8, 2, '#b98a5a'); P.rect(4, 3, 8, 1, '#dcb384'); P.rect(3, 5, 10, 10, '#8fb3c0'); P.rect(4, 5, 8, 9, '#f1e3bd'); P.rect(4, 5, 8, 3, '#faf3de'); P.px(5, 6, '#d9c592'); P.px(9, 7, '#d9c592'); P.px(7, 9, '#fffaf0'); P.px(10, 11, '#fffaf0'); P.px(5, 12, '#d9c592'); P.px(8, 12, '#d9c592'); P.px(4, 6, '#ffffff'); P.px(4, 7, '#ffffff');
  });
}
export function saltIcon() {
  return sprite('salt', 16, 16, P => {
    P.rect(4, 4, 8, 11, '#3f5f8a'); P.rect(4, 4, 2, 11, '#6a8ab8'); P.rect(11, 4, 1, 11, '#2a4266'); P.rect(4, 2, 8, 2, '#cfd6e0'); P.rect(4, 2, 8, 1, '#ffffff'); P.rect(7, 1, 3, 1, '#8b93a6');
    P.rect(5, 7, 6, 5, '#f6f1e4'); P.rect(6, 8, 4, 1, '#3f5f8a'); P.rect(6, 10, 4, 1, '#3f5f8a'); P.px(13, 13, '#ffffff'); P.px(14, 14, '#e6eef2'); P.px(13, 14, '#ffffff'); P.px(2, 14, '#ffffff');
  });
}
export function breadBagIcon() {
  return sprite('breadbag', 16, 16, P => {
    P.rect(3, 3, 10, 12, '#e9dcc0'); P.rect(3, 3, 1, 12, '#fbf3df'); P.rect(12, 3, 1, 12, '#c4b08a'); P.rect(3, 14, 10, 1, '#c4b08a'); for (let x = 3; x < 13; x += 2) P.px(x, 2, '#e9dcc0'); P.rect(4, 3, 8, 1, '#a89468'); P.rect(5, 4, 6, 1, '#8f7c52');
    P.rect(4, 8, 8, 4, '#4a7f3a'); P.rect(5, 9, 6, 1, '#fbf3df'); P.rect(6, 10, 4, 1, '#cfe0b8');
  });
}
// a baking tray of shaped dough (16×16)
export function trayIcon(shape = 'loaf', c = [38, 0.4, 0.82]) {
  return sprite(`tray${shape}${ckey(c)}`, 16, 16, P => {
    P.rect(0, 10, 16, 4, '#5c6273'); P.rect(0, 10, 16, 1, '#a5adbd'); P.rect(1, 11, 14, 2, '#3f4452'); P.rect(0, 13, 16, 1, '#2e323d');
    const blob = (x, w, h) => { P.rect(x, 12 - h, w, h, tint(c)); P.rect(x + 1, 11 - h, w - 2, 1, tint(c, 0.08)); P.rect(x + w - 1, 12 - h, 1, h, tint(c, -0.12)); };
    if (shape === 'loaf') { blob(1, 6, 4); blob(9, 6, 4); P.px(4, 8, tint(c, -0.16)); P.px(12, 8, tint(c, -0.16)); } else if (shape === 'rolls') { blob(1, 4, 3); blob(6, 4, 3); blob(11, 4, 3); } else { blob(1, 7, 1); blob(8, 7, 1); P.px(4, 11, tint(c, -0.16)); P.px(11, 11, tint(c, -0.16)); }
  });
}
// each bakery station as it stands, for the world, your arms and its panel
export function bakeryLook(S, state, o, frame = 0) {
  if (o.kind === 'mill') return millSprite(S.grainIn(o) > 0, S.flourIn(o) ? S.mixTint(state, o.out) : null, frame);
  if (o.kind === 'crock') { const st = S.crockStage(o); return crockSprite(st === 'empty' ? ((o.pressed || 0) >= 2 ? 'pulp' : o.fruit?.length ? 'fruit' : 'empty') : st, st === 'live' ? Math.min(3, Math.ceil((o.yeast || 0) / 13)) : 0, frame % 2); }
  if (o.kind === 'bowl') { const n = S.doughIn(o), c = n ? S.mixTint(state, o.flour) : null, p = o.proof || 0; return bowlSprite(!n ? 'empty' : (o.knead || 0) >= 100 ? 'rise' : o.knead ? 'dough' : o.water ? 'wet' : 'flour', (o.knead || 0) >= 100 ? (p > 125 ? 1 : p > 110 ? 2 : Math.min(4, 1 + Math.floor(p / 28))) : 0, c); }
  return ovenSprite(o.heat || 0, o.ready ? o.ready.colours?.[0] : o.tray ? S.breadColours(state, o.tray)[0] : null, !!o.burnt);
}
// Build 247: the picture of every kitchen thing as an item, square, in one place: pockets, hands, chests and panels all
// read it from here (the hotbar drew none of them). null for anything that isn't the kitchen's.
const SQ = new Map();
const square = (key, img) => { if (!SQ.has(key)) { const n = Math.max(img.width, img.height), [c, ctx] = makeCanvas(n, n); ctx.drawImage(img, Math.floor((n - img.width) / 2), n - img.height); SQ.set(key, c); } return SQ.get(key); };
// how a packed thing shows in the dispatch crate
export const crateLook = d => d.dish && d.dish !== 'jam' ? { bread: true, c: d.colours?.[0] || [32, 0.6, 0.5] } : d.colours?.[0] || null;
export function kitchenIcon(it) {
  switch (it.kind) {
    case 'dish': return it.dish && it.dish !== 'jam' ? breadSprite(it.dish, it.colours) : jarSprite(it.colours);
    case 'jar': return jarSprite(null);
    case 'kfloor': return kfloorTile(1);
    case 'sugar': return sugarIcon();
    case 'sugarworks': return square('sugarworks', sugarWorksSprite(true, true));
    case 'stove': return square('stove', stoveSprite(0));
    case 'dispatch': return square('dispatch', dispatchSprite([[350, 0.7, 0.45], [230, 0.55, 0.4], [10, 0.7, 0.45]]));
    case 'ksign': return square('ksign', roadSignSprite('KITCHEN'));
    case 'flour': return flourIcon(it.tint);   // Build 248: the bakery
    case 'yeast': return yeastIcon();
    case 'salt': return saltIcon();
    case 'breadbag': return breadBagIcon();
    case 'tray': return trayIcon(it.dough?.shape, it.tint);
    case 'mill': return square('mill', millSprite(true, [38, 0.5, 0.85]));
    case 'crock': return square('crock', crockSprite('live', 3));
    case 'bowl': return square('bowl', bowlSprite('rise', 3));
    case 'oven': return square('oven', ovenSprite(2, [32, 0.6, 0.5]));
    default: return null;
  }
}

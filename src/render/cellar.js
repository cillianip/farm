// The Root Cellar's art (Build 138): the way down from the market square, and the room under it. Lantern-lit stone,
// warm plank floor, a red rug, the cashier's bar, the harvest wheel on the back wall, the basket table and the seed
// race. Pixel art at 1 unit = 1 pixel, cached; the wheel is drawn fresh at whatever angle it has turned to.
import { PAL, pixelDrawer, makeCanvas } from './palette.js';
import { drawText } from './font.js';

const cache = new Map();
function sprite(key, w, h, draw) {
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); cache.set(key, c); return c;
}
const STONE = ['#9a968c', '#857f74', '#6e6b63', '#bdb9ae'], DARK = '#1c1612';

// The way down (32×36): a grassy mound, a stone arch in its face, steps going down into the dark, a lantern each side
export function cellarEntranceSprite() {
  return sprite('cellarEntrance2', 32, 36, (P, ctx) => {
    for (let y = 4; y < 36; y++) { const k = (35 - y) / 31, hw = Math.round(16 * Math.sqrt(Math.max(0, 1 - k * k))); P.rect(16 - hw, y, hw * 2, 1, y < 8 ? '#7cbb58' : '#6faa4f'); P.px(16 - hw, y, '#4a7f33'); P.px(15 + hw, y, '#4a7f33'); }   // the mound
    for (let i = 0; i < 14; i++) P.px(5 + (i * 7) % 22, 7 + (i * 5) % 9, i % 2 ? '#8ac764' : '#5a9a40');   // tufts on it
    P.rect(7, 16, 18, 20, STONE[1]); P.rect(9, 14, 14, 2, STONE[1]); P.rect(8, 15, 1, 1, STONE[1]); P.rect(23, 15, 1, 1, STONE[1]);   // the arch
    for (let y = 14; y < 36; y += 3) for (let x = 7 + ((y / 3) % 2) * 2; x < 25; x += 4) P.rect(x, y, 3, 2, (x + y) % 3 ? STONE[0] : STONE[2]);   // its stones
    P.rect(2, 7, 28, 8, '#3b2314'); P.rect(3, 8, 26, 6, '#8c5a2b'); P.rect(3, 8, 26, 1, '#b07a3e'); drawText(ctx, 'CELLAR', 4, 9, '#f5e6c3', 1, null);   // its name on a plank over the arch
    P.rect(15, 15, 2, 2, '#c9a227'); P.px(15, 15, '#ffe27a');   // the keystone, a little gold
    P.rect(10, 19, 12, 17, DARK); P.px(10, 19, STONE[1]); P.px(21, 19, STONE[1]);   // the opening
    for (const [y, c] of [[33, '#7a6a58'], [30, '#5a4e40'], [27, '#40362c'], [24, '#2c241e'], [21, '#221c17']]) { P.rect(10, y, 12, 1, c); P.rect(10, y + 1, 12, 1, '#16110d'); }   // steps going down
    for (const x of [4, 26]) { P.rect(x, 20, 2, 1, '#3b2314'); P.rect(x - 1, 21, 4, 5, '#3b2314'); P.rect(x, 22, 2, 3, '#ffcf5a'); P.px(x, 22, '#fff3cf'); P.rect(x - 1, 26, 4, 1, '#3b2314'); }   // lanterns
  });
}

// ---------- the room ----------
export function cellarWallTile(v = 0) {
  return sprite(`cWall${v}`, 16, 16, P => {
    P.rect(0, 0, 16, 16, '#2e2722');
    for (let row = 0; row < 4; row++) for (let x = -((row + v) % 2) * 4; x < 16; x += 8) P.rect(x + 1, row * 4 + 1, 6, 3, ['#4a4038', '#544840', '#433a33'][(row + x + v + 8) % 3]);
    P.rect(0, 0, 16, 1, '#3a322b');
  });
}
export function cellarFloorTile(v = 0) {
  return sprite(`cFloor${v}`, 16, 16, P => {
    const tone = ['#7a5232', '#71492c', '#805838'][v % 3];
    P.rect(0, 0, 16, 16, tone);
    for (let y = 0; y < 16; y += 4) { P.rect(0, y + 3, 16, 1, '#5a3a20'); const seam = (y * 3 + v * 5) % 16; P.rect(seam, y, 1, 3, '#5a3a20'); P.rect((seam + 1) % 16, y, 1, 1, '#94683f'); }
  });
}
export function rugSprite(w, h) {   // w, h in pixels
  return sprite(`rug${w}x${h}`, w, h, P => {
    P.rect(0, 0, w, h, '#c9a227'); P.rect(1, 1, w - 2, h - 2, '#7a2a2a'); P.rect(3, 3, w - 6, h - 6, '#8c3434'); P.rect(4, 4, w - 8, h - 8, '#7a2a2a');
    for (let x = 6; x < w - 6; x += 6) { P.px(x, 2, '#e8c050'); P.px(x, h - 3, '#e8c050'); }
    for (let x = 0; x < w; x += 2) { P.px(x, -0 + h - 1, '#e8c050'); }
  });
}
// the stairs up, in the back wall (32×32): steps rising to a little daylight
export function cellarStairsSprite() {
  return sprite('cStairs', 32, 32, P => {
    P.rect(0, 0, 32, 32, '#2e2722'); P.rect(3, 0, 26, 32, '#16110d');
    P.rect(5, 0, 22, 3, '#f5e6c3'); P.rect(5, 3, 22, 1, '#c9b48a');   // daylight at the top
    for (let i = 0; i < 7; i++) { const y = 5 + i * 4; P.rect(4, y, 24, 3, ['#3a3028', '#463a30', '#524438', '#5e4f40', '#6a5a48', '#76654f', '#827058'][i]); P.rect(4, y + 3, 24, 1, '#1c1612'); }
    P.rect(2, 0, 1, 32, STONE[2]); P.rect(29, 0, 1, 32, STONE[2]);
  });
}
export function barrelSprite() {
  return sprite('cBarrel', 16, 20, P => {
    P.rect(2, 2, 12, 17, '#7a4a28'); P.rect(1, 4, 14, 13, '#7a4a28'); for (const x of [4, 8, 12]) P.rect(x, 2, 1, 17, '#5e3820');
    for (const y of [5, 15]) P.rect(1, y, 14, 1, PAL.metalDark); P.rect(2, 1, 12, 2, '#9a6a40'); P.rect(3, 1, 10, 1, '#b07a4a'); P.rect(2, 19, 12, 1, '#3b2314');
  });
}
// the cashier's bar (48×30): bottles on a shelf behind (on the wall), the counter in front
export function barShelfSprite() {
  return sprite('cShelf', 48, 22, P => {
    for (const y of [8, 20]) { P.rect(0, y, 48, 2, '#6a4220'); P.rect(0, y, 48, 1, '#8c5a2b'); }
    const bottles = ['#4a7f33', '#8c3434', '#c9a227', '#3f72a8', '#6a3a8a', '#4a7f33', '#b8653a'];
    for (let i = 0; i < 7; i++) { const x = 2 + i * 6 + (i % 2), c = bottles[i]; P.rect(x, 2, 3, 6, c); P.rect(x + 1, 0, 1, 2, c); P.px(x, 3, 'rgba(255,255,255,0.45)'); }
    for (let i = 0; i < 5; i++) { const x = 4 + i * 9; P.rect(x, 14, 4, 6, i % 2 ? '#d9c08a' : '#8c5a2b'); P.rect(x, 14, 4, 1, '#f5e6c3'); }   // jars and crocks
  });
}
export function barCounterSprite() {
  return sprite('cBar', 48, 16, P => {
    P.rect(0, 2, 48, 13, '#5a3a20'); P.rect(0, 0, 48, 3, '#8c5a2b'); P.rect(0, 0, 48, 1, '#b07a3e'); for (let x = 6; x < 48; x += 8) P.rect(x, 4, 1, 10, '#4a2f16'); P.rect(0, 15, 48, 1, '#2f1f12');
    P.rect(30, -0, 6, 2, '#c9a227'); P.rect(31, 0, 4, 1, '#ffe27a');   // the cash box
  });
}
// the betting rail in front of the wheel (64×16): green baize, the six kinds' spots, chips
export function wheelRailSprite(colours) {
  return sprite('cRail', 64, 16, P => {
    P.rect(0, 1, 64, 14, '#5a3a20'); P.rect(0, 0, 64, 4, '#8c5a2b'); P.rect(0, 0, 64, 1, '#b07a3e'); P.rect(2, 4, 60, 8, '#2f6b45'); P.rect(2, 4, 60, 1, '#3f8a5a');
    colours.forEach((c, i) => { P.rect(5 + i * 10, 6, 6, 4, c); P.rect(5 + i * 10, 6, 6, 1, 'rgba(255,255,255,0.35)'); });
    P.rect(0, 15, 64, 1, '#2f1f12');
  });
}
// the basket table (48×30): an oval of green baize in a wooden rim, the wicker basket, cards and chips
export function basketTableSprite() {
  return sprite('cBasketTable', 48, 30, P => {
    for (let y = 0; y < 24; y++) { const k = (y - 11.5) / 12, hw = Math.round(24 * Math.sqrt(Math.max(0, 1 - k * k))); P.rect(24 - hw, y, hw * 2, 1, '#6a4220'); if (hw > 2) P.rect(26 - hw, y, hw * 2 - 4, 1, y > 1 && y < 22 ? '#2f6b45' : '#6a4220'); }
    P.rect(10, 24, 3, 6, '#4a2f16'); P.rect(35, 24, 3, 6, '#4a2f16');   // legs
    P.rect(19, 6, 10, 7, '#c9a065'); P.rect(18, 7, 12, 5, '#c9a065'); for (let x = 19; x < 30; x += 2) P.rect(x, 7, 1, 5, '#a8804a'); P.rect(20, 4, 8, 1, '#8a6a44'); P.px(19, 5, '#8a6a44'); P.px(28, 5, '#8a6a44');   // the basket, its handle
    for (let i = 0; i < 4; i++) { P.rect(9 + i * 3, 14 + (i % 2), 4, 5, '#f5e6c3'); P.rect(9 + i * 3, 14 + (i % 2), 4, 1, '#c8553d'); }   // cards
    for (const [x, c] of [[33, '#c8553d'], [36, '#3f72a8'], [39, '#f5e6c3']]) { P.rect(x, 15, 3, 3, c); P.px(x, 15, 'rgba(255,255,255,0.5)'); }   // chips
  });
}
// the seed race (64×30): a glass case on a table, four pots in four lanes, a chalkboard of odds
export function raceTableSprite() {
  return sprite('cRaceTable', 64, 30, P => {
    P.rect(0, 14, 64, 10, '#6a4220'); P.rect(0, 14, 64, 2, '#8c5a2b'); P.rect(4, 24, 3, 6, '#4a2f16'); P.rect(57, 24, 3, 6, '#4a2f16');   // the table
    P.rect(6, 0, 40, 15, 'rgba(191,233,247,0.35)'); P.rect(6, 0, 40, 1, '#dff4fb'); P.rect(6, 0, 1, 15, '#9fd0e0'); P.rect(45, 0, 1, 15, '#9fd0e0'); P.rect(7, 2, 2, 8, 'rgba(255,255,255,0.4)');   // the glass case
    for (let i = 0; i < 4; i++) { const x = 9 + i * 9; P.rect(x, 9, 6, 5, '#b8653a'); P.rect(x - 1, 9, 8, 1, '#c97a4a'); P.rect(x + 2, 4 + (i % 2) * 2, 2, 5 - (i % 2) * 2, '#5fa14a'); P.px(x + 1, 4 + (i % 2) * 2, '#8fd36a'); P.px(x + 4, 5 + (i % 2) * 2, '#8fd36a'); }   // pots, sprouts
    P.rect(49, 0, 14, 12, '#2a2a2a'); P.rect(48, 0, 16, 1, '#8c5a2b'); P.rect(48, 11, 16, 1, '#8c5a2b'); for (let i = 0; i < 4; i++) P.rect(51, 2 + i * 2, 4 + (i * 3) % 7, 1, '#e8e8e0');   // the chalkboard
  });
}
// a wall lantern (6×9)
export function wallLanternSprite() {
  return sprite('cLantern', 6, 9, P => { P.rect(2, 0, 2, 1, '#3b2314'); P.rect(0, 1, 6, 7, '#3b2314'); P.rect(1, 2, 4, 5, '#ffcf5a'); P.rect(2, 3, 2, 2, '#fff3cf'); P.rect(1, 8, 4, 1, '#3b2314'); });
}

// The wheel (size × size pixels) at a turn (radians), pointer at the top. segments: their colours in order; golden glints.
export function wheelImage(segments, kinds, turn, size = 40, hi = -1, glow = false) {   // Build 144: hi, glow: the segment it landed on, lit up
  const [c, ctx] = makeCanvas(size, size), img = ctx.createImageData(size, size), d = img.data, R = size / 2 - 1, n = segments.length;
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const cols = segments.map(k => [hex(kinds[k].colour), hex(kinds[k].dark)]);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = x + 0.5 - size / 2, dy = y + 0.5 - size / 2, r = Math.hypot(dx, dy); if (r > R) continue;
    let col;
    if (r > R - 2) col = r > R - 1 ? [59, 35, 20] : [201, 162, 39];               // the rim: gold inside dark wood
    else if (r < 3) col = r < 2 ? [255, 226, 122] : [107, 68, 35];                 // the hub
    else { const a = ((Math.atan2(dx, -dy) - turn) / (2 * Math.PI) % 1 + 1) % 1, f = a * n, i = Math.floor(f), edge = f - i < 0.06 || f - i > 0.94;
      if (i === hi && glow) col = edge ? [255, 243, 207] : cols[i][0].map(v => Math.min(255, Math.round(v + (255 - v) * 0.55)));   // lit: paler, edged in white
      else if (hi >= 0 && glow) col = edge ? [40, 24, 14] : cols[i][r > R - 6 ? 1 : 0].map(v => Math.round(v * 0.55));   // the rest dimmed
      else col = edge && f - i < 0.06 ? [59, 35, 20] : cols[i][r > R - 6 ? 1 : 0]; }
    const o = (y * size + x) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  ctx.fillStyle = '#3b2314'; ctx.fillRect(size / 2 - 2, 0, 4, 3); ctx.fillStyle = '#f5e6c3'; ctx.fillRect(size / 2 - 1, 0, 2, 4); ctx.fillRect(size / 2 - 0.5, 4, 1, 1);   // the pointer
  return c;
}
// the cellar's name over the stairs (drawn in the world)
export function cellarSignSprite() {
  return sprite('cSign', 47, 9, (P, ctx) => { P.rect(0, 0, 47, 9, '#3b2314'); P.rect(1, 1, 45, 7, '#8c5a2b'); P.rect(1, 1, 45, 1, '#b07a3e'); drawText(ctx, 'ROOT CELLAR', 2, 2, '#f5e6c3', 1, null); });
}
// the basket's pests (12×12): a slug, a cluster of aphids, a crow
export function pestIcon(kind) {
  return sprite(`pest_${kind}`, 12, 12, P => {
    if (kind === 'slug') { P.rect(1, 7, 10, 3, '#8a6a44'); P.rect(2, 6, 7, 1, '#a8845a'); P.rect(9, 5, 2, 3, '#8a6a44'); P.px(9, 3, '#5a4030'); P.px(11, 3, '#5a4030'); P.px(9, 4, '#5a4030'); P.px(10, 4, '#5a4030'); P.rect(1, 10, 10, 1, '#c9d6e0'); }
    else if (kind === 'aphid') for (const [x, y] of [[2, 3], [6, 2], [4, 6], [8, 6], [3, 9], [7, 9]]) { P.rect(x, y, 3, 2, '#8fd36a'); P.px(x, y, '#c8f0a0'); P.px(x + 2, y + 2, '#3f7a1f'); }
    else { P.rect(3, 4, 6, 5, '#2a2a33'); P.rect(7, 2, 3, 3, '#2a2a33'); P.px(10, 3, '#e6c23a'); P.px(8, 3, '#ffffff'); P.rect(1, 5, 3, 2, '#3a3a46'); P.rect(4, 9, 1, 2, '#e6c23a'); P.rect(7, 9, 1, 2, '#e6c23a'); P.rect(4, 5, 4, 1, '#4a4a58'); }
  });
}
// Build 147: the Liar's Seeds table (48×30): a round table, green baize, packets and a cup each
export function liarTableSprite() {
  return sprite('cLiarTable', 48, 30, P => {
    for (let y = 0; y < 22; y++) { const k = (y - 10.5) / 11, hw = Math.round(22 * Math.sqrt(Math.max(0, 1 - k * k))); P.rect(24 - hw, y, hw * 2, 1, '#4a2f16'); if (hw > 2 && y > 1 && y < 20) P.rect(26 - hw, y, hw * 2 - 4, 1, '#2f6b45'); }
    P.rect(22, 22, 4, 8, '#3b2314'); P.rect(16, 28, 16, 2, '#3b2314');   // its pedestal
    const pk = (x, y, c) => { P.rect(x, y, 4, 5, c); P.rect(x, y, 4, 1, '#f5e6c3'); P.px(x + 1, y + 2, 'rgba(255,255,255,0.4)'); };
    pk(10, 7, '#e8823a'); pk(15, 9, '#6faa4f'); pk(30, 6, '#e6c23a'); pk(34, 10, '#d84a4a'); pk(21, 12, '#a46ad0'); pk(26, 4, '#ffe27a');
    for (const [x, y] of [[6, 11], [38, 12], [22, 2]]) { P.rect(x, y, 4, 5, '#6a4220'); P.rect(x, y, 4, 1, '#8c5a2b'); }   // the shaking cups
  });
}
// a seed packet (14×18): face up in its kind's colour with a band, or face down (plain paper)
export function packetSprite(colour, faceUp = true) {
  return sprite(`packet:${colour}:${faceUp}`, 14, 18, P => {
    P.rect(0, 0, 14, 18, '#3b2314'); P.rect(1, 1, 12, 16, faceUp ? '#f5e6c3' : '#c9a065'); P.rect(1, 1, 12, 2, faceUp ? '#e0cda2' : '#a8804a');
    if (faceUp) { P.rect(2, 5, 10, 9, colour); P.rect(2, 5, 10, 1, 'rgba(255,255,255,0.45)'); P.rect(4, 15, 6, 1, '#8a6a44'); }
    else { for (let y = 5; y < 16; y += 3) P.rect(3, y, 8, 1, '#a8804a'); }
  });
}
// Build 149: the Rotten Egg table (48×30): a square table, the crate in the middle, the egg box at its edge
export function eggTableSprite() {
  return sprite('cEggTable', 48, 30, P => {
    P.rect(2, 4, 44, 16, '#6a4220'); P.rect(2, 4, 44, 2, '#8c5a2b'); P.rect(3, 6, 42, 13, '#7a4e28'); for (let x = 8; x < 44; x += 8) P.rect(x, 6, 1, 13, '#6a4220'); P.rect(2, 19, 44, 2, '#4a2f16');   // the top
    P.rect(5, 21, 3, 9, '#3b2314'); P.rect(40, 21, 3, 9, '#3b2314');   // legs
    P.rect(17, 0, 14, 11, '#b8865a'); P.rect(17, 0, 14, 2, '#d9a86c'); P.rect(17, 5, 14, 1, '#8a6038'); P.rect(18, 2, 1, 9, '#8a6038'); P.rect(29, 2, 1, 9, '#8a6038');   // the crate
    P.rect(34, 10, 11, 7, '#c9b48a'); P.rect(34, 10, 11, 1, '#e0cda2'); for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { P.rect(35 + k * 3, 11 + j * 3, 2, 2, '#fbf3df'); P.px(35 + k * 3, 11 + j * 3, '#ffffff'); }   // the egg box
    for (const [x, y] of [[6, 9], [10, 12], [24, 14]]) { P.rect(x, y, 4, 5, '#f5e6c3'); P.rect(x, y, 4, 1, '#c8553d'); }   // cards
  });
}
// an egg (10×12): whole, cracked good (a yolk), or rotten (green, a stink)
export function eggIcon(kind = 'whole') {
  return sprite(`egg:${kind}`, 10, 12, P => {
    if (kind === 'whole') { P.rect(3, 1, 4, 1, '#fbf3df'); P.rect(2, 2, 6, 2, '#fbf3df'); P.rect(1, 4, 8, 6, '#fbf3df'); P.rect(2, 10, 6, 1, '#fbf3df'); P.px(3, 3, '#ffffff'); P.rect(7, 5, 1, 4, '#e0cda2'); P.rect(2, 11, 6, 1, '#c9b48a'); }
    else if (kind === 'good') { P.rect(1, 7, 8, 4, '#fbf3df'); P.px(1, 6, '#fbf3df'); P.px(4, 6, '#fbf3df'); P.px(8, 6, '#fbf3df'); P.rect(3, 8, 4, 2, '#f6c453'); P.px(4, 8, '#fff3cf'); P.rect(2, 11, 6, 1, '#c9b48a'); }
    else { P.rect(1, 7, 8, 4, '#c9d6a0'); P.px(1, 6, '#c9d6a0'); P.px(8, 6, '#c9d6a0'); P.rect(3, 8, 4, 2, '#6a8a3a'); for (const [x, y] of [[2, 4], [5, 2], [7, 4], [4, 0]]) P.px(x, y, '#8fbf4a'); P.px(3, 1, '#8fbf4a'); P.px(6, 3, '#8fbf4a'); }
  });
}

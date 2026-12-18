// The Root Cellar's art (Build 138): the way down from the market square, and the room under it. Lantern-lit stone,
// warm plank floor, a red rug, the cashier's bar, the harvest wheel on the back wall, the basket table and the seed
// race. Pixel art at 1 unit = 1 pixel, cached; the wheel is drawn fresh at whatever angle it has turned to.
import { PAL, pixelDrawer, makeCanvas, ownOutline } from './palette.js';
import { drawText } from './font.js';

const cache = new Map();
function sprite(key, w, h, draw, outline = null) {   /* Build 573: outline 'own' as in sprites.js */
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); if (outline === 'own') ownOutline(ctx, w, h); cache.set(key, c); return c;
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
export function rugSprite(w, h, tone = 'red') {   // w, h in pixels; Build 213: tone red, blue or plum
  const [a, b] = { red: ['#7a2a2a', '#8c3434'], blue: ['#1f2f5a', '#2a3f72'], plum: ['#4a2050', '#5c2a64'], green: ['#1f4a33', '#2a5e42'] }[tone] || ['#7a2a2a', '#8c3434'];
  return sprite(`rug${w}x${h}${tone}`, w, h, P => {
    P.rect(0, 0, w, h, '#c9a227'); P.rect(1, 1, w - 2, h - 2, a); P.rect(3, 3, w - 6, h - 6, b); P.rect(4, 4, w - 8, h - 8, a);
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
  }, 'own');
}
// the cashier's bar (48×30): bottles on a shelf behind (on the wall), the counter in front
export function barShelfSprite() {
  return sprite('cShelf', 48, 22, P => {
    for (const y of [8, 20]) { P.rect(0, y, 48, 2, '#6a4220'); P.rect(0, y, 48, 1, '#8c5a2b'); }
    const bottles = ['#4a7f33', '#8c3434', '#c9a227', '#3f72a8', '#6a3a8a', '#4a7f33', '#b8653a'];
    for (let i = 0; i < 7; i++) { const x = 2 + i * 6 + (i % 2), c = bottles[i]; P.rect(x, 2, 3, 6, c); P.rect(x + 1, 0, 1, 2, c); P.px(x, 3, 'rgba(255,255,255,0.45)'); }
    for (let i = 0; i < 5; i++) { const x = 4 + i * 9; P.rect(x, 14, 4, 6, i % 2 ? '#d9c08a' : '#8c5a2b'); P.rect(x, 14, 4, 1, '#f5e6c3'); }   // jars and crocks
  }, 'own');
}
export function barCounterSprite() {
  return sprite('cBar', 48, 16, P => {
    P.rect(0, 2, 48, 13, '#5a3a20'); P.rect(0, 0, 48, 3, '#8c5a2b'); P.rect(0, 0, 48, 1, '#b07a3e'); for (let x = 6; x < 48; x += 8) P.rect(x, 4, 1, 10, '#4a2f16'); P.rect(0, 15, 48, 1, '#2f1f12');
    P.rect(30, -0, 6, 2, '#c9a227'); P.rect(31, 0, 4, 1, '#ffe27a');   // the cash box
  }, 'own');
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
  }, 'own');
}
// Build 549: Root war (64×30): a glass case of soil on a table, four little plants along its top with their roots below in
// four colours, a chalkboard of prices
export function rootsTableSprite() {
  return sprite('cRootsTable', 64, 30, P => {
    P.rect(0, 14, 64, 10, '#6a4220'); P.rect(0, 14, 64, 2, '#8c5a2b'); P.rect(4, 24, 3, 6, '#4a2f16'); P.rect(57, 24, 3, 6, '#4a2f16');   // the table
    P.rect(6, 3, 40, 12, '#5a3a1e'); P.rect(6, 8, 40, 2, '#6e6a62');   // the soil, a stony band through it
    const cols = ['#e2572b', '#f6c453', '#7fc0e8', '#c77dde']; for (let i = 0; i < 4; i++) { const x = 10 + i * 10, c = cols[i]; P.rect(x, 4, 2, 8 - (i % 2) * 3, c); P.rect(x - 2, 6 + i % 2, 6, 1, c); P.rect(x - 1, 9, 4, 1 + (i % 2), c); P.px(x - 3, 8, c); P.px(x + 4, 7, c); P.rect(x, 0, 2, 3, '#5fa14a'); P.px(x - 1, 1, '#8fd36a'); P.px(x + 2, 0, '#8fd36a'); }   // roots, their plants
    P.rect(6, 3, 40, 1, '#dff4fb'); P.rect(6, 3, 1, 12, '#9fd0e0'); P.rect(45, 3, 1, 12, '#9fd0e0'); P.rect(7, 4, 1, 8, 'rgba(255,255,255,0.35)');   // the glass
    P.rect(49, 0, 14, 12, '#2a2a2a'); P.rect(48, 0, 16, 1, '#8c5a2b'); P.rect(48, 11, 16, 1, '#8c5a2b'); for (let i = 0; i < 4; i++) P.rect(51, 2 + i * 2, 4 + (i * 3) % 7, 1, '#e8e8e0');   // the chalkboard
  }, 'own');
}
// a wall lantern (6×9)
export function wallLanternSprite() {
  return sprite('cLantern', 6, 9, P => { P.rect(2, 0, 2, 1, '#3b2314'); P.rect(0, 1, 6, 7, '#3b2314'); P.rect(1, 2, 4, 5, '#ffcf5a'); P.rect(2, 3, 2, 2, '#fff3cf'); P.rect(1, 8, 4, 1, '#3b2314'); }, 'own');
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
// Build 149: the Rotten Egg table (48×30): a square table, the crate in the middle, the egg box at its edge
export function eggTableSprite() {
  return sprite('cEggTable', 48, 30, P => {
    P.rect(2, 4, 44, 16, '#6a4220'); P.rect(2, 4, 44, 2, '#8c5a2b'); P.rect(3, 6, 42, 13, '#7a4e28'); for (let x = 8; x < 44; x += 8) P.rect(x, 6, 1, 13, '#6a4220'); P.rect(2, 19, 44, 2, '#4a2f16');   // the top
    P.rect(5, 21, 3, 9, '#3b2314'); P.rect(40, 21, 3, 9, '#3b2314');   // legs
    P.rect(17, 0, 14, 11, '#b8865a'); P.rect(17, 0, 14, 2, '#d9a86c'); P.rect(17, 5, 14, 1, '#8a6038'); P.rect(18, 2, 1, 9, '#8a6038'); P.rect(29, 2, 1, 9, '#8a6038');   // the crate
    P.rect(34, 10, 11, 7, '#c9b48a'); P.rect(34, 10, 11, 1, '#e0cda2'); for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { P.rect(35 + k * 3, 11 + j * 3, 2, 2, '#fbf3df'); P.px(35 + k * 3, 11 + j * 3, '#ffffff'); }   // the egg box
    for (const [x, y] of [[6, 9], [10, 12], [24, 14]]) { P.rect(x, y, 4, 5, '#f5e6c3'); P.rect(x, y, 4, 1, '#c8553d'); }   // cards
  }, 'own');
}
// an egg (10×12): whole, cracked good (a yolk), or rotten (green, a stink)
export function eggIcon(kind = 'whole') {
  return sprite(`egg2:${kind}`, 10, 12, P => {
    if (kind === 'whole') { P.rect(3, 1, 4, 1, '#fbf3df'); P.rect(2, 2, 6, 2, '#fbf3df'); P.rect(1, 4, 8, 6, '#fbf3df'); P.rect(2, 10, 6, 1, '#fbf3df'); P.px(3, 3, '#ffffff'); P.rect(7, 5, 1, 4, '#e0cda2'); P.rect(2, 11, 6, 1, '#c9b48a'); }
    else if (kind === 'good') { P.rect(1, 7, 8, 4, '#fbf3df'); P.px(1, 6, '#fbf3df'); P.px(4, 6, '#fbf3df'); P.px(8, 6, '#fbf3df'); P.rect(3, 8, 4, 2, '#f6c453'); P.px(4, 8, '#fff3cf'); P.rect(2, 11, 6, 1, '#c9b48a'); }
    else {   // Build 162: the rotten one: a dingy cracked shell, dark muck oozing over its edge, wavy stink, a fly
      P.rect(1, 8, 8, 3, '#a9b48a'); P.rect(2, 11, 6, 1, '#8a9470'); P.px(1, 7, '#a9b48a'); P.px(3, 7, '#a9b48a'); P.px(6, 7, '#a9b48a'); P.px(8, 7, '#a9b48a'); P.rect(1, 10, 1, 1, '#8a9470'); P.rect(8, 10, 1, 1, '#8a9470');   // the shell, jagged
      P.rect(2, 7, 6, 2, '#3f5a1e'); P.px(4, 6, '#3f5a1e'); P.px(5, 6, '#4f6a2a'); P.px(3, 8, '#2a3d12'); P.px(6, 8, '#2a3d12'); P.px(5, 7, '#6a8a3a');   // the muck
      P.px(1, 9, '#3f5a1e'); P.px(1, 10, '#3f5a1e'); P.px(8, 9, '#4f6a2a');   // oozing over the edge
      for (const [x, y] of [[2, 5], [3, 4], [2, 3], [3, 2], [6, 5], [7, 4], [6, 3]]) P.px(x, y, '#9fd36a');   // stink, wavy
      P.px(8, 1, '#1c1612'); P.px(7, 0, '#d8eef8'); P.px(9, 0, '#d8eef8');   // a fly
    }
  });
}

// ---------- The Vault (Build 203) ----------
// The strong-room behind the cellar: dark green damask over a wood wainscot with a brass rail, a green carpet, banker's
// lamps, the auction clock (a ring of bulbs) on the back wall, the lot table with its three crates, the bidding desks.
const BRASS = ['#c9a227', '#ffe27a', '#8a7024'], STEEL = ['#6b7178', '#9aa1a8', '#4a4f55', '#3a3e43'];
// The iron door (32×32): a brass plaque with its name, two lamps (green: it opens to you; red: not yet), a stone frame
// and the round safe door; open, the door stands swung back and the room beyond glows
export function vaultDoorSprite(open = false, lit = true, label = 'VAULT') {
  return sprite(`vDoor2${open ? 1 : 0}${lit ? 1 : 0}${label}`, 32, 32, (P, ctx) => {
    P.rect(0, 0, 32, 32, '#2e2722');
    P.rect(3, 8, 26, 24, STONE[1]); for (let y = 8; y < 32; y += 3) for (let x = 3 + ((y / 3) % 2) * 2; x < 29; x += 4) P.rect(x, y, 3, 2, (x + y) % 3 ? STONE[0] : STONE[2]);   // the frame's stones
    P.rect(6, 11, 20, 21, '#120e0b');   // the recess
    if (open) {
      for (let y = 12; y < 32; y++) P.rect(7, y, 18, 1, `rgba(120,200,140,${(0.08 + (y - 12) / 20 * 0.22).toFixed(2)})`);   // green light from the room beyond
      P.rect(22, 11, 4, 21, STEEL[2]); P.rect(23, 11, 2, 21, STEEL[0]); P.rect(23, 12, 1, 19, STEEL[1]);   // the door, swung back edge on
      for (const y of [14, 20, 26]) P.rect(21, y, 1, 2, BRASS[0]);
    } else {
      const cx = 16, cy = 21;
      for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) { const d = Math.hypot(x, y); if (d > 9.6) continue; P.px(cx + x, cy + y, d > 8.6 ? STEEL[3] : d > 7.8 ? STEEL[2] : d > 6.6 ? (x + y < 0 ? STEEL[1] : STEEL[0]) : d > 5.8 ? STEEL[2] : STEEL[0]); }
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; P.px(Math.round(cx + Math.cos(a) * 7.2), Math.round(cy + Math.sin(a) * 7.2), BRASS[0]); }   // the bolts
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3; for (let r = 2; r <= 5; r++) P.px(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), r === 5 ? BRASS[1] : BRASS[2]); }   // the wheel's spokes
      P.rect(cx - 1, cy - 1, 3, 3, BRASS[0]); P.px(cx - 1, cy - 1, BRASS[1]);
    }
    P.rect(4, 0, 24, 10, '#3b2314'); P.rect(5, 1, 22, 8, BRASS[0]); P.rect(5, 1, 22, 1, BRASS[1]); P.rect(5, 8, 22, 1, BRASS[2]); drawText(ctx, label, 16 - Math.round((label.length * 4 - 1) / 2), 3, '#2a1a10', 1, null);   // the plaque, a pixel of brass round its letters
    for (const x of [1, 29]) { P.rect(x, 3, 2, 3, '#1c1612'); P.rect(x, 3, 2, 2, lit ? '#5fd16a' : '#d9533a'); P.px(x, 3, lit ? '#c8ffd0' : '#ffb0a0'); }   // its lamps
  });
}
export function vaultWallTile(row = 0, v = 0) {
  return sprite(`vWall${row}${v}`, 16, 16, P => {
    if (row === 0) {   // damask
      P.rect(0, 0, 16, 16, '#1f3329');
      for (const [x, y] of [[4, 4], [12, 12]]) { P.rect(x - 1, y, 3, 1, '#2a4536'); P.rect(x, y - 1, 1, 3, '#2a4536'); P.px(x, y, '#6b5a24'); }
      for (const [x, y] of [[12, 4], [4, 12]]) P.px(x, y, '#264030');
      P.rect(0, 0, 16, 1, '#17261f');
    } else {           // the wainscot, a brass rail along its top
      P.rect(0, 0, 16, 16, '#3a2416'); P.rect(0, 0, 16, 1, BRASS[0]); P.rect(0, 1, 16, 1, '#2a1a10');
      P.rect(2, 4, 12, 9, '#452b1a'); P.rect(2, 4, 12, 1, '#5a3a22'); P.rect(2, 4, 1, 9, '#5a3a22'); P.rect(2, 12, 12, 1, '#2a1a10'); P.rect(13, 4, 1, 9, '#2a1a10');
      P.rect(0, 15, 16, 1, '#1c120b');
    }
  });
}
export function vaultEdgeTile(v = 0) {   // the side walls and the front: dark panelling
  return sprite(`vEdge${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#24170f'); for (let x = v % 2 ? 3 : 7; x < 16; x += 8) P.rect(x, 0, 1, 16, '#1a100a'); P.rect(0, 0, 16, 1, '#2e1e14'); });
}
export function vaultFloorTile(v = 0) {   // a green carpet, a lattice and a gold point where its lines cross
  return sprite(`vFloor${v}`, 16, 16, P => {
    P.rect(0, 0, 16, 16, ['#2f4a3a', '#2d4738', '#304c3b'][v % 3]);
    for (let i = 0; i < 16; i++) { P.px(i, i, '#29402f'); P.px(15 - i, i, '#29402f'); }
    P.px(0, 0, '#8a7a3a'); P.px(8, 8, '#9a8436'); P.px(7, 8, '#6b5f2c'); P.px(9, 8, '#6b5f2c'); P.px(8, 7, '#6b5f2c'); P.px(8, 9, '#6b5f2c');
  });
}
// A banker's lamp on a brass bracket (8×12): a green shade, the light under it
export function brassLampSprite() {
  return sprite('vLamp', 8, 12, P => {
    P.rect(3, 0, 2, 4, BRASS[2]); P.rect(3, 0, 1, 4, BRASS[0]);
    P.rect(0, 4, 8, 4, '#2f7a4a'); P.rect(1, 4, 6, 1, '#4fae6a'); P.rect(0, 7, 8, 1, '#1f5a34');
    P.rect(2, 8, 4, 2, '#ffe9a8'); P.px(3, 8, '#fffbe6'); P.rect(1, 10, 6, 1, 'rgba(255,233,168,0.5)');
  }, 'own');
}
// Build 209: the bid board on the wall (32×28): a green board in a dark frame on a bracket; renderVault chalks the crate
// and the standing bid on it
export function bidBoardSprite() {
  return sprite('vBoard', 32, 28, P => {
    P.rect(0, 0, 32, 24, '#3b2314'); P.rect(1, 1, 30, 22, '#5a3a20'); P.rect(2, 2, 28, 20, '#1f3a2a'); P.rect(2, 2, 28, 1, '#2c4e38');
    P.rect(0, 0, 32, 1, BRASS[0]); P.rect(3, 22, 26, 1, '#8a7024');
    P.rect(14, 24, 4, 4, '#3b2314'); P.rect(15, 24, 2, 4, '#5a3a20');   // its bracket
    for (const [x, y] of [[1, 1], [30, 1], [1, 22], [30, 22]]) P.px(x, y, BRASS[1]);
  }, 'own');
}
// The lot table (64×26): green baize on a brass-edged top, three crates on it: two crops showing in each, two under cloth
const PRODUCE_DOTS = ['#e8823a', '#d84a4a', '#6faa4f', '#e6c23a', '#a46ad0', '#f0b24a'];
export function lotTableSprite(sold = false) {
  return sprite(`vLot${sold ? 1 : 0}`, 64, 26, P => {
    P.rect(2, 16, 60, 4, '#5a3a20'); P.rect(2, 19, 60, 1, '#3b2314');
    for (const x of [4, 58]) { P.rect(x, 20, 2, 6, '#3b2314'); P.px(x, 20, '#5a3a20'); }
    P.rect(0, 12, 64, 5, '#2f6b45'); P.rect(0, 12, 64, 1, BRASS[0]); P.rect(0, 16, 64, 1, BRASS[2]); P.rect(1, 13, 62, 1, '#3f8a59');
    for (let k = 0; k < 3; k++) {
      const x = 5 + k * 20;
      P.rect(x, 3, 14, 11, '#3b2314'); P.rect(x + 1, 4, 12, 9, '#b07a3e'); for (const y of [7, 10]) P.rect(x + 1, y, 12, 1, '#8c5a2b');
      P.rect(x + 1, 3, 12, 2, '#5a3a20');
      if (sold) { for (let i = 0; i < 4; i++) P.rect(x + 2 + i * 3, 1, 2, 3, PRODUCE_DOTS[(k * 2 + i) % 6]); }   // turned out: everything showing
      else { for (const [i, c] of [[0, PRODUCE_DOTS[(k * 2) % 6]], [2, PRODUCE_DOTS[(k * 2 + 3) % 6]]]) { P.rect(x + 2 + i * 3, 1, 3, 3, c); P.px(x + 2 + i * 3, 1, '#ffffffaa'); }
        for (const i of [1, 3]) { P.rect(x + 2 + i * 3, 2, 3, 2, '#6b5a4a'); P.px(x + 2 + i * 3, 2, '#857262'); } }   // face up, and under cloth
    }
  }, 'own');
}
// A bidding desk (20×18): a sloped top with a brass plate, and the big red stop button
export function bidDeskSprite(pressed = false, mine = false) {   // mine (Build 209): your stand: brass-trimmed, a green button
  return sprite(`vDesk${pressed ? 1 : 0}${mine ? 1 : 0}`, 20, 18, P => {
    P.rect(1, 6, 18, 12, '#3b2314'); P.rect(2, 7, 16, 10, '#5a3a20'); P.rect(2, 7, 16, 1, '#7a5232');
    P.rect(7, 11, 6, 3, BRASS[0]); P.rect(7, 11, 6, 1, BRASS[1]);
    P.rect(0, 3, 20, 4, '#8c5a2b'); P.rect(0, 3, 20, 1, '#b07a3e'); P.rect(0, 6, 20, 1, '#3b2314');
    const btn = mine ? ['#4fae6a', '#a8f0b0'] : ['#d9533a', '#f08a73'];
    P.rect(8, pressed ? 2 : 0, 4, pressed ? 2 : 3, btn[0]); P.rect(8, pressed ? 2 : 0, 4, 1, btn[1]); P.rect(7, 3, 6, 1, BRASS[2]);
    if (mine) { P.rect(0, 3, 20, 1, BRASS[1]); P.rect(1, 6, 18, 1, BRASS[2]); P.rect(1, 17, 18, 1, BRASS[0]); }
  }, 'own');
}

// ---------- the grand hall (Build 213) ----------
// A marble pillar (16×40): a brass base and capital, white marble with grey veins
export function pillarSprite() {
  return sprite('vPillar', 16, 40, P => {
    P.rect(2, 0, 12, 4, BRASS[2]); P.rect(1, 2, 14, 3, BRASS[0]); P.rect(1, 2, 14, 1, BRASS[1]);   // the capital
    P.rect(3, 5, 10, 30, '#e8e2d6'); P.rect(3, 5, 2, 30, '#f7f3ea'); P.rect(11, 5, 2, 30, '#c8c0b0');
    for (const [x, y, h] of [[6, 8, 5], [8, 15, 6], [7, 24, 4], [9, 29, 3]]) P.rect(x, y, 1, h, '#b8b0a2');
    P.rect(1, 35, 14, 3, BRASS[0]); P.rect(1, 35, 14, 1, BRASS[1]); P.rect(0, 38, 16, 2, BRASS[2]);   // the base
  }, 'own');
}
// A chandelier (28×18): brass arms, candles and their flames, a glass drop
export function chandelierSprite(flick = 0) {
  return sprite(`vChand${flick}`, 28, 18, P => {
    P.rect(13, 0, 2, 5, BRASS[2]); P.rect(6, 6, 16, 2, BRASS[0]); P.rect(6, 6, 16, 1, BRASS[1]); P.rect(11, 8, 6, 3, BRASS[0]);
    for (const x of [3, 8, 19, 24]) { P.rect(x, 4, 1, 3, BRASS[2]); P.rect(x - 1, 8, 3, 1, BRASS[0]); P.rect(x, 5, 1, 1, '#f5e6c3'); }
    for (const [i, x] of [3, 8, 19, 24].entries()) { P.px(x, 2 + ((i + flick) % 2), '#ffe27a'); P.px(x, 3, '#ffb84a'); }
    P.rect(13, 11, 2, 4, '#cfe6ee'); P.px(13, 15, '#ffffff'); P.rect(12, 16, 4, 1, BRASS[2]);
  }, 'own');
}
// A blackjack table (64×36): a half-moon of green felt in a padded rail, the dealer's chip rack and the shoe, betting arcs
export function bjTableSprite(high = false) {
  return sprite(`vBJ${high ? 1 : 0}`, 64, 36, P => {
    const felt = high ? ['#2a3f6a', '#344d80'] : ['#2f6b45', '#3f8a59'], rim = high ? '#5a1f2a' : '#3b2314';
    for (let y = 0; y < 30; y++) { const k = y / 29, hw = Math.round(31 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (y - 6) / 24), 2) * 0.55))); P.rect(32 - hw, y, hw * 2, 1, y < 2 ? rim : felt[0]); P.px(32 - hw, y, rim); P.px(31 + hw, y, rim); P.px(33 - hw, y, rim); P.px(30 + hw, y, rim); }
    P.rect(0, 0, 64, 2, rim); P.rect(1, 2, 62, 1, felt[1]);
    for (let y = 26; y < 30; y++) P.rect(8 + (y - 26) * 2, y, 48 - (y - 26) * 4, 1, rim);   // the padded front rail
    P.rect(22, 3, 20, 4, '#1c1612'); for (let i = 0; i < 5; i++) P.rect(23 + i * 4, 4, 3, 2, ['#d8d2c4', '#c8553d', '#3f72a8', '#4a7f33', '#26201c'][i]);   // the chip rack
    P.rect(46, 3, 7, 5, '#5a3a20'); P.rect(47, 4, 5, 3, '#f5e6c3');   // the shoe
    for (const x of [14, 28, 42]) { P.rect(x, 17, 8, 1, '#f5e6c3'); P.px(x, 16, '#f5e6c3'); P.px(x + 7, 16, '#f5e6c3'); }   // the betting arcs
    P.rect(24, 11, 16, 1, BRASS[0]); P.rect(26, 12, 12, 1, BRASS[2]);   // a brass line: 'BLACKJACK PAYS 3 TO 2'
    for (const x of [6, 30, 54]) { P.rect(x, 30, 3, 6, '#2a1a10'); P.px(x, 30, '#5a3a20'); }   // legs
  }, 'own');
}
// A pachinko machine (20×40): chrome cabinet, coloured lamps on top, a glass face with the pin field and a reel window,
// the tray of balls and the launch handle. lit: which lamps are on (it twinkles)
export function pachinkoSprite(lit = 0, hue = 0) {
  return sprite(`vPk${lit % 4}${hue}`, 20, 40, P => {
    const tone = [['#c8553d', '#f08a73'], ['#3f72a8', '#8cc6f0'], ['#6a3a8a', '#c49ae0'], ['#4a7f33', '#9fd67a'], ['#c9a227', '#ffe27a']][hue % 5];
    P.rect(0, 0, 20, 40, '#3a3e43'); P.rect(1, 1, 18, 38, STEEL[0]); P.rect(1, 1, 18, 1, STEEL[1]);
    P.rect(1, 1, 18, 5, tone[0]); for (let i = 0; i < 6; i++) P.rect(2 + i * 3, 2, 2, 2, (i + lit) % 3 ? tone[1] : '#fffbe6');   // the lamps
    P.rect(2, 7, 16, 20, '#1f2a3a'); P.rect(2, 7, 16, 1, '#3a4a5e');   // the glass
    for (let y = 9; y < 26; y += 3) for (let x = 3 + ((y / 3) % 2) * 2; x < 18; x += 4) P.px(x, y, '#d8d2c4');   // pins
    P.rect(7, 13, 6, 4, '#15161a'); for (let i = 0; i < 3; i++) P.rect(8 + i * 2, 14, 1, 2, ['#ffe27a', '#f08a73', '#8cc6f0'][(i + lit) % 3]);   // the reel window
    P.rect(9, 22, 2, 2, tone[1]);   // the start pocket
    P.rect(2, 28, 16, 6, STEEL[2]); P.rect(3, 29, 14, 4, '#2a2e33'); for (let i = 0; i < 6; i++) P.px(4 + i * 2, 31, '#d8d2c4');   // the ball tray
    P.rect(15, 34, 3, 3, '#26201c'); P.px(16, 34, BRASS[0]);   // the handle
    P.rect(1, 37, 18, 3, '#2a2e33');
  }, 'own');
}
// Build 223: a Plinko machine (20×40): the same cabinet, a pyramid of pins behind its glass, the slots along the bottom lit
// red at the edges to gold in the middle, a ball on its way down
export function plinkoSprite(lit = 0, hue = 0) {
  return sprite(`vPl${lit % 8}${hue}`, 20, 40, P => {
    const tone = [['#2f7a8a', '#8ce0f0'], ['#8a2f5a', '#f08ac0']][hue % 2];
    P.rect(0, 0, 20, 40, '#3a3e43'); P.rect(1, 1, 18, 38, STEEL[0]); P.rect(1, 1, 18, 1, STEEL[1]);
    P.rect(1, 1, 18, 5, tone[0]); for (let i = 0; i < 6; i++) P.rect(2 + i * 3, 2, 2, 2, (i + lit) % 3 ? tone[1] : '#fffbe6');
    P.rect(2, 7, 16, 22, '#16202c'); P.rect(2, 7, 16, 1, '#3a4a5e');
    for (let r = 0; r < 6; r++) for (let k = 0; k <= r + 1; k++) P.px(10 - (r + 1) + k * 2, 9 + r * 3, '#e8c86a');   // the pyramid
    ['#e0504a', '#f08a3a', '#f6c453', '#ffe27a', '#f6c453', '#f08a3a', '#e0504a'].forEach((c, i) => P.rect(3 + i * 2, 27, 2, 2, c));   // the slots
    { const t = lit % 8, bx = 10 + [0, -1, 0, 1, 2, 1, 2, 3][t], by = 8 + t * 2.4; P.rect(bx, Math.round(by), 2, 2, '#e8e8f0'); }   // a ball falling
    P.rect(2, 30, 16, 4, STEEL[2]); P.rect(3, 31, 14, 2, '#2a2e33');
    P.rect(7, 34, 6, 2, tone[0]); P.rect(1, 37, 18, 3, '#2a2e33');   // the drop button
  }, 'own');
}
// Build 224: Crash's stand (64×30, where the Auction's lot table was): a low stage with a brass rail, and on it a model
// hot-air balloon on its tether, rising as the round climbs (lift 0–1) and bobbing
export function balloonStandSprite(lift = 0, bob = 0) {
  const L = Math.round(lift * 8);
  return sprite(`vBal${L}${bob % 2}`, 64, 34, P => {
    P.rect(0, 22, 64, 12, '#3a2416'); P.rect(0, 22, 64, 2, BRASS[0]); P.rect(0, 22, 64, 1, BRASS[1]); for (let i = 0; i < 4; i++) P.rect(4 + i * 15, 26, 11, 6, '#452b1a');   // the stage
    const cx = 32, cy = 9 - L + (bob % 2);
    P.rect(cx, cy + 9, 1, 22 - (cy + 9), '#8a7a5a');   // the tether
    for (let y = -7; y <= 7; y++) { const w = Math.round(Math.sqrt(49 - y * y)); P.rect(cx - w, cy + y, w * 2, 1, '#c8402a'); }
    for (const dx of [-4, 0, 4]) P.rect(cx + dx - 1, cy - 6, 2, 13, '#f6c453'); P.rect(cx - 4, cy - 4, 2, 2, '#ffb0a0');
    P.rect(cx - 2, cy + 7, 1, 3, '#6b4a2a'); P.rect(cx + 2, cy + 7, 1, 3, '#6b4a2a'); P.rect(cx - 2, cy + 10, 5, 3, '#8c5a2b');   // its basket
  }, 'own');
}
// The ball counter (48×28): a glass case of prizes on a dark wood counter, a brass bell
export function ballCounterSprite() {
  return sprite('vCounter', 48, 28, P => {
    P.rect(0, 12, 48, 16, '#3b2314'); P.rect(1, 13, 46, 14, '#5a3a20'); P.rect(1, 13, 46, 1, '#7a5232'); P.rect(0, 11, 48, 2, BRASS[0]);
    P.rect(3, 0, 42, 11, '#cfe6ee'); P.rect(4, 1, 40, 9, '#a8c8d4'); P.rect(4, 1, 40, 1, '#e8f6fa');   // the glass case
    for (let i = 0; i < 6; i++) { P.rect(6 + i * 6, 4, 4, 5, ['#e8823a', '#d84a4a', '#ffe27a', '#6faa4f', '#a46ad0', '#f08a73'][i]); P.px(6 + i * 6, 4, '#ffffff'); }   // prizes
    for (let i = 0; i < 4; i++) P.rect(8 + i * 10, 17, 6, 6, '#2a1a10');   // panels
    P.rect(40, 9, 4, 2, BRASS[0]); P.px(41, 8, BRASS[1]);   // the bell
  }, 'own');
}
// A stool (10×12): brass legs, a red velvet seat
export function stoolSprite() { return sprite('vStool', 10, 12, P => { P.rect(1, 0, 8, 3, '#7a2a2a'); P.rect(1, 0, 8, 1, '#a04040'); for (const x of [2, 7]) P.rect(x, 3, 1, 8, BRASS[2]); P.rect(2, 8, 6, 1, BRASS[0]); }); }
// A brass post with a velvet rope (10×14), to mark a room's part off
export function ropePostSprite() { return sprite('vPost', 4, 14, P => { P.rect(1, 0, 2, 2, BRASS[1]); P.rect(1, 2, 2, 10, BRASS[0]); P.rect(0, 12, 4, 2, BRASS[2]); }); }
// A playing card (22×30): crop suits. back: the Vault's green back with a brass diamond
const SUIT_PIX = {
  carrot: { c: ['#e8823a', '#4a7f33'], rows: ['..g.g..', '...g...', '.ooooo.', '..ooo..', '..ooo..', '...o...'] },
  tomato: { c: ['#d84a4a', '#4a7f33'], rows: ['...g...', '.ggggg.', 'ooooooo', 'ooooooo', 'ooooooo', '.ooooo.'] },
  pumpkin: { c: ['#e8a03a', '#4a7f33'], rows: ['...g...', '.ooooo.', 'ooooooo', 'ooooooo', 'ooooooo', '.ooooo.'] },
  corn: { c: ['#e6c23a', '#4a7f33'], rows: ['..ooo..', '.ooooo.', '.ooooo.', '.ooooo.', 'gooooog', '.g.o.g.'] },
};
export function bjCardSprite(card, back = false) {
  return sprite(back ? 'bjBack' : `bj3${card.r}${card.s}`, 22, 30, (P, ctx) => {
    P.rect(1, 0, 20, 30, back ? '#1f3329' : '#fbf3df'); P.rect(0, 1, 22, 28, back ? '#1f3329' : '#fbf3df');
    P.rect(1, 0, 20, 1, '#3b2314'); P.rect(1, 29, 20, 1, '#3b2314'); P.rect(0, 1, 1, 28, '#3b2314'); P.rect(21, 1, 1, 28, '#3b2314');
    if (back) { P.rect(3, 3, 16, 24, '#264030'); for (let i = 0; i < 6; i++) { P.rect(11 - i, 9 + i, i * 2 + 1, 1, BRASS[0]); P.rect(11 - i, 21 - i, i * 2 + 1, 1, BRASS[0]); } P.rect(5, 15, 13, 1, BRASS[0]); return; }
    const S = SUIT_PIX[card.s], ink = card.s === 'corn' || card.s === 'pumpkin' ? '#3b2314' : '#a0302a';
    drawText(ctx, card.r, 3, 3, ink, 1, null);   // Build 221: a margin inside the border
    S.rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') P.rect(4 + x * 2, 10 + y * 2, 2, 2, ch === 'o' ? S.c[0] : S.c[1]); }));   // the pip, big in the middle
    drawText(ctx, card.r, 19 - (card.r.length * 4 - 1), 22, ink, 1, null);   // the rank again, bottom right, inside the border
  });
}

// Build 216: the Exchange's kiosk in the market square (32×36): a green booth under a brass sign, the ticker board lit
// green and red (the lights run along), the clerk's window and counter
export function exchangeKioskSprite(frame = 0, ups = [1, 0, 1]) {
  return sprite(`vEx2${frame % 4}${ups.join('')}`, 36, 36, (P, ctx) => { ctx.translate(2, 0);   // 36 wide: the sign overhangs the booth a little
    P.rect(2, 30, 28, 6, '#6e6b63'); P.rect(2, 30, 28, 1, '#9a968c');   // its stone step
    P.rect(3, 8, 26, 22, '#1f4a33'); P.rect(4, 9, 24, 20, '#2a5e42'); P.rect(3, 8, 1, 22, '#163a28'); P.rect(28, 8, 1, 22, '#163a28');
    P.rect(-2, 0, 36, 8, '#3b2314'); P.rect(-1, 1, 34, 6, BRASS[0]); P.rect(-1, 1, 34, 1, BRASS[1]); drawText(ctx, 'EXCHANGE', 1, 2, '#2a1a10', 1, null);
    P.rect(5, 10, 22, 9, '#15161a');   // the ticker board
    for (let i = 0; i < 3; i++) { const up = ups[i], y = 11 + i * 3; for (let x = 0; x < 5; x++) P.rect(6 + ((x * 4 + frame) % 20), y, 2, 1, up ? '#5fd16a' : '#e0604a'); P.px(25, y, up ? '#5fd16a' : '#e0604a'); }
    P.rect(8, 20, 16, 7, '#5a3a20'); P.rect(9, 21, 14, 5, '#cfe6ee'); P.rect(9, 21, 14, 1, '#e8f6fa');   // the window
    P.rect(6, 27, 20, 2, '#8c5a2b'); P.rect(6, 27, 20, 1, '#b07a3e');   // its counter
  }, 'own');
}

// Build 452: the ice cream store's art: its front on the butcher's lane (and the plot to let before it is built), and inside
// the floor, the walls, the counter with its glass case of tubs, and the menu board. Pixel art, 1 unit = 1 pixel, cached.
import { pixelDrawer, makeCanvas, ownOutline } from './palette.js';
import { drawText } from './font.js';

const cache = new Map();
function sprite(key, w, h, draw, outline = null) {   /* Build 573: outline 'own' as in sprites.js */ if (cache.has(key)) return cache.get(key); const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); if (outline === 'own') ownOutline(ctx, w, h); cache.set(key, c); return c; }
const label = (ctx, t, cx, y, col) => drawText(ctx, t, Math.round(cx - (t.length * 4 - 1) / 2), y, col, 1, null);
const PINK = ['#f7c6d4', '#f08aa6', '#c95f7d', '#fde6ee'], MINT = ['#bfe9da', '#7fcfb4', '#4f9e86', '#e4f7ef'], CREAM = '#fbf4e4', WOOD = ['#8a5a34', '#b07a4a', '#5e3c22'];
const SCOOPS = ['#f08aa6', '#f6e2b0', '#9bd47a', '#8a5a3a', '#f4eee4', '#c9a0e8'];
// the front (80×72): a cream wall with a mint base, a pink fascia with its name, a striped awning, the big window with the
// glass case of tubs, the door, a cone over the door
export function iceStoreFrontSprite(open = false) {
  return sprite(`isFront${open ? 1 : 0}`, 80, 72, (P, ctx) => {
    P.rect(0, 0, 80, 4, '#6a5a72'); P.rect(0, 3, 80, 1, '#4a3e52');   // the roof's edge
    P.rect(1, 4, 78, 60, CREAM); for (let x = 1; x < 79; x += 4) P.rect(x, 24, 1, 28, '#f3e8d0');   // the wall, faint stripes
    P.rect(4, 6, 72, 10, PINK[2]); P.rect(5, 7, 70, 8, PINK[1]); P.rect(5, 7, 70, 1, PINK[0]); label(ctx, 'ICE CREAM', 40, 9, '#ffffff');   // the fascia
    for (let x = 2; x < 78; x++) { const p = Math.floor((x - 2) / 6) % 2 === 0; P.rect(x, 17, 1, 6, p ? PINK[1] : '#ffffff'); if (x % 6 < 3) P.px(x, 23, p ? PINK[1] : '#ffffff'); }   // the awning, scalloped
    P.rect(2, 17, 76, 1, PINK[2]); P.rect(2, 22, 76, 1, 'rgba(0,0,0,0.1)');
    P.rect(5, 27, 42, 25, '#5a4048'); P.rect(6, 28, 40, 23, '#7a5a62');   // the window: the shop inside
    P.rect(8, 40, 36, 9, '#c8e4ec'); P.rect(8, 40, 36, 1, '#f0fafc'); P.rect(8, 48, 36, 1, '#8aa8b0');   // the glass case
    for (let k = 0; k < 6; k++) { const x = 10 + k * 6; P.rect(x, 43, 5, 4, '#f4f1ea'); P.rect(x, 42, 5, 2, SCOOPS[k]); P.px(x + 1, 42, '#ffffff'); }   // tubs in it
    P.rect(16, 30, 20, 7, '#ffffff'); P.rect(17, 31, 18, 1, PINK[1]); P.rect(17, 33, 12, 1, MINT[2]); P.rect(17, 35, 8, 1, PINK[2]);   // the menu in the window
    P.rect(6, 28, 1, 23, 'rgba(255,255,255,0.3)'); for (let k = 0; k < 8; k++) P.px(40 - k, 29 + k, 'rgba(255,255,255,0.35)');
    P.rect(1, 52, 78, 12, MINT[1]); for (let x = 1; x < 79; x += 6) P.rect(x, 52, 1, 12, MINT[0]); P.rect(1, 52, 78, 1, MINT[3]); P.rect(1, 58, 78, 1, MINT[2]);   // the mint tiled base
    P.rect(53, 26, 20, 38, '#3a2a30'); P.rect(54, 27, 18, 37, open ? '#140c10' : MINT[2]);   // the door
    if (!open) { P.rect(56, 29, 14, 14, '#c8e4ec'); P.rect(56, 29, 14, 1, '#f0fafc'); P.rect(57, 46, 12, 1, MINT[1]); P.px(69, 47, '#f2c14e'); label(ctx, 'OPEN', 63, 33, PINK[2]); }
    P.rect(60, 18, 6, 6, '#e8b56a'); P.rect(61, 19, 4, 4, '#d49a50'); P.rect(59, 15, 8, 4, PINK[1]); P.px(60, 15, PINK[0]);   // a cone over the door
    P.rect(50, 64, 26, 3, '#b8b0a0'); P.rect(50, 64, 26, 1, '#d8d0c0'); P.rect(0, 64, 80, 1, 'rgba(0,0,0,0.25)');   // the step
  });
}
// the plot before it is built (80×40): a low fence round rough ground and a board, TO LET
export function iceStorePlotSprite(building = false) {
  return sprite(`isPlot${building ? 1 : 0}`, 80, 40, (P, ctx) => {
    P.rect(2, 14, 76, 24, '#8a7a5a'); for (let k = 0; k < 40; k++) P.px(4 + (k * 37) % 72, 16 + (k * 13) % 20, k % 3 ? '#9c8a66' : '#6e604a');   // the bare ground
    for (let x = 2; x < 78; x += 6) { P.rect(x, 10, 2, 8, WOOD[0]); P.px(x, 10, WOOD[1]); } P.rect(2, 12, 76, 1, WOOD[1]); P.rect(2, 15, 76, 1, WOOD[2]);   // the fence
    P.rect(30, 0, 22, 12, '#efe6d2'); P.rect(30, 0, 22, 1, '#ffffff'); P.rect(30, 11, 22, 1, '#b8a888'); P.rect(40, 12, 2, 8, WOOD[2]); label(ctx, building ? 'SOON' : 'TO LET', 41, 3, building ? PINK[2] : '#7a3a2a');
    if (building) { P.rect(12, 22, 10, 10, '#c9a36a'); P.rect(12, 22, 10, 1, '#e0bd84'); P.rect(58, 24, 14, 6, '#b8b0a0'); P.rect(60, 20, 2, 10, '#e0742a'); P.rect(64, 20, 2, 10, '#e0742a'); P.rect(60, 21, 6, 1, '#f2efe6'); }   // timber and blocks
  });
}
// inside: a pale checked floor; the wall's top (dark trim); the back wall's face (pink stripes over a mint dado, a window
// now and then); the front wall's face, low, with its door
export const shopFloorTile = v => sprite(`isFloor${v & 1}`, 16, 16, P => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) P.rect(i * 8, j * 8, 8, 8, (i + j + v) % 2 ? '#f6eee4' : '#e8d8e0'); P.rect(0, 0, 16, 1, 'rgba(0,0,0,0.05)'); });
export const shopWallTop = () => sprite('isTop', 16, 16, P => { P.rect(0, 0, 16, 16, '#4a3a48'); P.rect(0, 0, 16, 1, '#6a5a6a'); P.rect(0, 15, 16, 1, '#2e2430'); });
export const shopBackWall = v => sprite(`isBack${v % 4}`, 16, 32, P => {
  P.rect(0, 0, 16, 32, '#fbeef2'); for (let x = v % 2 ? 2 : 6; x < 16; x += 8) P.rect(x, 0, 3, 22, PINK[0]);   // the stripes
  if (v % 4 === 1) { P.rect(3, 5, 10, 10, '#5a7a8a'); P.rect(4, 6, 8, 8, '#a8d8ea'); P.rect(4, 6, 8, 1, '#e0f4fa'); P.rect(7, 6, 1, 8, '#ffffff'); P.rect(3, 15, 10, 1, '#ffffff'); }   // a window
  if (v % 4 === 3) { P.rect(4, 6, 8, 10, '#ffffff'); P.rect(5, 7, 6, 1, PINK[1]); P.rect(5, 9, 6, 1, MINT[2]); P.rect(5, 11, 4, 1, PINK[2]); P.rect(5, 13, 5, 1, '#8a5a3a'); }   // a price list
  P.rect(0, 22, 16, 10, MINT[1]); P.rect(0, 22, 16, 1, '#ffffff'); P.rect(0, 23, 16, 1, MINT[2]); for (let x = 0; x < 16; x += 4) P.rect(x, 24, 1, 8, MINT[0]); P.rect(0, 31, 16, 1, 'rgba(0,0,0,0.2)');   // the dado
});
export const shopFrontWall = door => sprite(`isFrontW${door ? 1 : 0}`, 16, 10, P => {
  if (door) { P.rect(0, 0, 16, 10, '#6a5a3a'); P.rect(1, 0, 14, 10, '#8a7a5a'); P.rect(3, 2, 10, 6, '#a8946a'); return; }   // the door mat, the way out
  P.rect(0, 0, 16, 10, MINT[1]); P.rect(0, 0, 16, 2, '#4a3a48'); for (let x = 0; x < 16; x += 4) P.rect(x, 2, 1, 8, MINT[0]); P.rect(0, 9, 16, 1, MINT[2]);
});
// the counter, a tile of it (16×24): a pink wooden front, a glass case on top with tubs in it; `end` the last on the right
export function iceCounterSprite(k = 0, tubs = true) {
  return sprite(`isCounter${k % 6}${tubs ? 1 : 0}`, 16, 24, P => {
    P.rect(0, 22, 16, 2, 'rgba(30,20,10,0.2)');
    P.rect(0, 12, 16, 10, PINK[1]); P.rect(0, 12, 16, 1, PINK[0]); for (let x = 3; x < 16; x += 5) P.rect(x, 13, 1, 9, PINK[2]); P.rect(0, 21, 16, 1, PINK[2]);   // the front
    P.rect(0, 3, 16, 9, '#c8e4ec'); P.rect(0, 3, 16, 1, '#f0fafc'); P.rect(0, 11, 16, 1, '#8aa8b0'); P.rect(0, 2, 16, 1, '#9a9aa8');   // the glass case
    if (tubs) for (let j = 0; j < 2; j++) { const x = 2 + j * 7, c = SCOOPS[(k * 2 + j) % SCOOPS.length]; P.rect(x, 7, 5, 4, '#f4f1ea'); P.rect(x, 6, 5, 2, c); P.px(x + 1, 6, '#ffffff'); }
    for (let i = 0; i < 4; i++) P.px(2 + i, 4 + i, 'rgba(255,255,255,0.45)');
  }, 'own');
}
// the menu board (16×28): a chalk board on its stand, the store's catalogue
export const iceBoardSprite = () => sprite('isBoard', 16, 28, (P, ctx) => {
  P.rect(2, 26, 12, 2, 'rgba(30,20,10,0.22)'); P.rect(3, 14, 2, 13, WOOD[2]); P.rect(11, 14, 2, 13, WOOD[2]);
  P.rect(0, 1, 16, 16, WOOD[0]); P.rect(1, 2, 14, 14, '#2e3a34'); P.rect(1, 2, 14, 1, '#3e4a44');
  P.rect(3, 4, 7, 1, '#f4f1ea'); P.rect(3, 7, 9, 1, '#f7c6d4'); P.rect(3, 10, 6, 1, '#bfe9da'); P.rect(3, 13, 8, 1, '#f4f1ea'); P.px(12, 4, '#f2c14e');
});
// Build 456: a cone (16×26) with up to three scoops stacked on it, each in its flavour's colour (null: an unknown one, grey
// with a question mark); `empty`, just the wafer
const hslHex = c => { if (!c) return null; const [h, s0, l] = c, a = s0 * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12, v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(v * 255).toString(16).padStart(2, '0'); }; return `#${f(0)}${f(8)}${f(4)}`; };
export function coneSprite(cols = []) {
  const key = cols.map(c => c ? c.map(v => Math.round(v * 100)).join(',') : 'x').join('|');
  return sprite(`isCone${key}`, 16, 26, P => {
    P.rect(4, 14, 8, 2, '#d49a50'); for (let y = 16; y < 25; y++) { const w = Math.max(1, Math.round(8 - (y - 16) * 0.85)), x = 8 - Math.ceil(w / 2); P.rect(x, y, w, 1, (y % 2) ? '#e8b56a' : '#d49a50'); } P.px(6, 17, '#b97a34'); P.px(9, 19, '#b97a34'); P.px(7, 21, '#b97a34');   // the wafer
    cols.slice(0, 3).forEach((c, k) => { const hx = hslHex(c && [c[0], Math.min(0.6, c[1]), Math.max(0.62, Math.min(0.8, c[2]))]) || '#bdb6aa', dk = hslHex(c && [c[0], Math.min(0.6, c[1]), 0.5]) || '#8a847a', y = 9 - k * 5;
      P.rect(3, y, 10, 5, hx); P.rect(4, y - 1, 8, 1, hx); P.rect(5, y - 2, 6, 1, hx); P.rect(3, y + 4, 10, 1, dk); P.px(5, y - 1, '#ffffff'); P.px(6, y - 2, '#ffffff'); if (!c) { P.px(8, y, '#4a4a4a'); P.px(7, y + 1, '#4a4a4a'); P.px(8, y + 3, '#4a4a4a'); } });
  });
}
// Build 458: the upgrades' looks. A parasol (32×40): striped pink and white over a little round table, two stools. A café
// table with two chairs (24×18), for the store. The painted sign (20×26): an A-board with a cone and an arrow
export const parasolSprite = () => sprite('isParasol', 32, 40, P => {
  P.rect(4, 37, 24, 3, 'rgba(30,20,10,0.2)');
  P.rect(15, 10, 2, 22, '#8a8a92'); P.rect(9, 28, 14, 3, '#f6efdc'); P.rect(9, 28, 14, 1, '#ffffff'); P.rect(15, 31, 2, 6, '#6a6a72');   // the pole, the table
  for (const x of [3, 25]) { P.rect(x, 31, 5, 2, PINK[1]); P.rect(x, 31, 5, 1, PINK[0]); P.rect(x + 2, 33, 1, 4, '#6a6a72'); }   // stools
  for (let y = 0; y < 10; y++) { const w = 6 + y * 3, x0 = 16 - Math.floor(w / 2); for (let x = 0; x < w; x++) P.px(x0 + x, y + 1, Math.floor((x0 + x) / 4) % 2 ? '#ffffff' : PINK[1]); }   // the canopy
  P.rect(1, 11, 30, 1, PINK[2]); P.px(15, 0, '#c9c0a8'); P.px(16, 0, '#c9c0a8');
});
export const cafeTableSprite = () => sprite('isTable', 24, 18, P => {
  P.rect(3, 15, 18, 3, 'rgba(30,20,10,0.2)');
  for (const x of [0, 19]) { P.rect(x, 6, 5, 3, MINT[1]); P.rect(x, 6, 5, 1, MINT[3]); P.rect(x, 3, 1, 4, MINT[2]); P.rect(x + 4, 3, 1, 4, MINT[2]); P.rect(x + 1, 9, 1, 6, '#6a6a72'); P.rect(x + 3, 9, 1, 6, '#6a6a72'); }   // chairs
  P.rect(5, 4, 14, 4, '#fbf4e4'); P.rect(5, 4, 14, 1, '#ffffff'); P.rect(5, 7, 14, 1, '#d8ceb6'); P.rect(11, 8, 2, 7, '#8a8a92'); P.rect(8, 14, 8, 1, '#6a6a72');   // the table
  P.rect(10, 2, 3, 2, PINK[1]); P.px(11, 1, '#ffffff');   // a little vase
});
export const iceSignSprite = () => sprite('isSign', 20, 26, (P, ctx) => {
  P.rect(2, 24, 16, 2, 'rgba(30,20,10,0.22)'); P.rect(3, 4, 2, 21, WOOD[2]); P.rect(15, 4, 2, 21, WOOD[2]);
  P.rect(1, 2, 18, 18, WOOD[0]); P.rect(2, 3, 16, 16, CREAM); P.rect(2, 3, 16, 3, PINK[1]); P.rect(2, 3, 16, 1, PINK[0]);
  P.rect(7, 8, 6, 4, PINK[1]); P.rect(8, 7, 4, 1, PINK[0]); P.px(8, 8, '#ffffff'); P.rect(8, 12, 4, 2, '#e8b56a'); P.rect(9, 14, 2, 2, '#d49a50');   // a cone
  P.rect(12, 16, 4, 1, MINT[2]); P.px(15, 15, MINT[2]); P.px(15, 17, MINT[2]);   // an arrow, this way
});
// Build 459: sitting, drawn in layers so people sit behind a table facing you: the chair backs (32×10), then the people,
// then the table's front (32×16), which hides them from the waist; under the parasol, the canopy on its pole (32×30) over all
export const cafeChairBacks = (col = 'mint') => sprite(`isChairs${col}`, 32, 10, P => { const c = col === 'pink' ? PINK : MINT; for (const x of [3, 19]) { P.rect(x, 0, 10, 3, c[1]); P.rect(x, 0, 10, 1, c[3]); P.rect(x, 3, 1, 7, c[2]); P.rect(x + 9, 3, 1, 7, c[2]); P.rect(x + 1, 3, 8, 1, c[2]); } });
export const cafeTableFront = () => sprite('isTableF', 32, 16, P => {
  P.rect(4, 13, 24, 3, 'rgba(30,20,10,0.2)');
  P.rect(1, 1, 30, 4, '#fbf4e4'); P.rect(2, 0, 28, 1, '#ffffff'); P.rect(1, 4, 30, 1, '#d8ceb6'); P.rect(2, 5, 28, 1, '#c9bea6');   // the top, its rim
  P.rect(15, 6, 2, 8, '#8a8a92'); P.rect(11, 13, 10, 1, '#6a6a72');   // the stem and foot
  P.rect(13, 0, 4, 1, PINK[0]); P.px(14, 0, PINK[1]);   // a little dish
});
export const parasolTop = () => sprite('isParasolTop', 32, 30, P => {
  P.rect(15, 10, 2, 20, '#8a8a92');
  for (let y = 0; y < 10; y++) { const w = 6 + y * 3, x0 = 16 - Math.floor(w / 2); for (let x = 0; x < w; x++) P.px(x0 + x, y + 1, Math.floor((x0 + x) / 4) % 2 ? '#ffffff' : PINK[1]); }
  P.rect(1, 11, 30, 1, PINK[2]); P.px(15, 0, '#c9c0a8'); P.px(16, 0, '#c9c0a8');
});

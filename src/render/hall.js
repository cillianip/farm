// The Exchange's art (Build 222): its front on the market square, and the trading floor inside: a marble floor, limestone
// walls over mahogany, the trading counter, the traders' desks, the Bank's grille and the Treasury's window. Pixel art at
// 1 unit = 1 pixel, cached; the screens are drawn per frame from a small counter so they flicker.
import { pixelDrawer, makeCanvas } from './palette.js';
import { drawText } from './font.js';

const cache = new Map();
function sprite(key, w, h, draw) {
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); cache.set(key, c); return c;
}
const BRASS = ['#c9a227', '#f0d470', '#8a6a18'], STONE = ['#d8cfb8', '#c4b99c', '#a99d80', '#efe8d6'], WOOD = ['#5a2e1a', '#6e3a20', '#3e1e10', '#874a2a'];
const UP = '#5fd16a', DOWN = '#e0604a';
const label = (ctx, t, cx, y, col) => drawText(ctx, t, Math.round(cx - (t.length * 4 - 1) / 2), y, col, 1, null);

// The front on the square (48×60): steps, four columns, a pediment, EXCHANGE across the frieze, a double door
export function exchangeFrontSprite(open = false, ups = [1, 0, 1]) {
  return sprite(`hFront${open ? 1 : 0}${ups.join('')}`, 48, 60, (P, ctx) => {
    for (let y = 0; y < 12; y++) { const hw = Math.round(24 * (y + 1) / 12); P.rect(24 - hw, y, hw * 2, 1, y === 11 ? STONE[2] : STONE[y % 3 === 0 ? 3 : 0]); }   // the pediment
    P.rect(19, 5, 10, 5, STONE[1]); P.rect(22, 6, 4, 3, BRASS[0]); P.px(23, 6, BRASS[1]);   // a gold seal in it
    P.rect(1, 12, 46, 8, STONE[1]); P.rect(1, 12, 46, 1, STONE[3]); P.rect(1, 19, 46, 1, STONE[2]);   // the frieze
    label(ctx, 'EXCHANGE', 24, 14, '#4a3a20');
    P.rect(3, 20, 42, 30, '#3a2c22');   // the hall behind the columns
    for (let i = 0; i < 3; i++) { P.rect(6 + i * 13, 24, 7, 6, '#1d1612'); for (let k = 0; k < 3; k++) P.rect(7 + i * 13 + k * 2, 25 + k, 1, 1, ups[k] ? UP : DOWN); }   // windows: the board's lights through them
    P.rect(17, 32, 14, 18, open ? '#0c0908' : WOOD[0]);   // the door
    if (!open) { P.rect(17, 32, 14, 1, WOOD[3]); P.rect(23, 33, 2, 17, WOOD[2]); P.rect(19, 35, 3, 12, WOOD[1]); P.rect(26, 35, 3, 12, WOOD[1]); P.px(22, 42, BRASS[1]); P.px(25, 42, BRASS[1]); }
    P.rect(16, 31, 16, 1, BRASS[0]);
    for (const x of [2, 13, 31, 42]) { P.rect(x, 20, 4, 30, STONE[0]); P.rect(x, 20, 1, 30, STONE[3]); P.rect(x + 3, 20, 1, 30, STONE[2]); P.rect(x - 1, 20, 6, 2, STONE[3]); P.rect(x - 1, 48, 6, 2, STONE[1]); }   // the columns
    for (let k = 0; k < 3; k++) { P.rect(k * 2, 50 + k * 3, 48 - k * 4, 3, k % 2 ? STONE[1] : STONE[0]); P.rect(k * 2, 50 + k * 3, 48 - k * 4, 1, STONE[3]); }   // the steps
    P.rect(0, 59, 48, 1, '#6e6b63');
  });
}
// The floor: polished marble in big checks, cream and slate, a vein now and then
export function hallFloorTile(x, y) {
  const dark = (x + y) % 2, v = (x * 7 + y * 13) % 5;
  return sprite(`hFloor2${dark}${v}`, 16, 16, P => {
    P.rect(0, 0, 16, 16, dark ? '#b3ad9c' : '#e4ddcc'); P.rect(0, 0, 16, 1, dark ? '#bfb9a8' : '#efe9db'); P.rect(0, 15, 16, 1, dark ? '#a39d8c' : '#d6cebb');   // soft: cream and a warm grey
    if (v < 3) { const c = dark ? '#aaa493' : '#d8d0bd'; for (let i = 0; i < 9; i++) P.px(2 + v * 3 + i, 3 + Math.round(i * (0.6 + v * 0.3)) + (i % 3 === 0 ? 1 : 0), c); }
    if (!dark) P.px(3 + v * 2, 11, '#f7f3ea');
  });
}
// The walls: limestone blocks above (row 0), mahogany panelling with a brass rail below (row 1); dark stone at the sides
export function hallWallTile(row, v = 0) {
  return sprite(`hWall${row}${v % 2}`, 16, 16, P => {
    if (row === 0) { P.rect(0, 0, 16, 16, STONE[1]); for (const y of [0, 8]) P.rect(0, y, 16, 1, STONE[2]); P.rect(v % 2 ? 4 : 12, 1, 1, 7, STONE[2]); P.rect(v % 2 ? 12 : 4, 9, 1, 7, STONE[2]); P.rect(0, 1, 16, 1, STONE[3]); P.rect(0, 9, 16, 1, STONE[3]); }
    else { P.rect(0, 0, 16, 16, WOOD[0]); P.rect(0, 0, 16, 2, BRASS[0]); P.rect(0, 0, 16, 1, BRASS[1]); P.rect(2, 4, 12, 9, WOOD[1]); P.rect(2, 4, 12, 1, WOOD[3]); P.rect(2, 12, 12, 1, WOOD[2]); P.rect(0, 15, 16, 1, '#24120a'); }
  });
}
export function hallEdgeTile(v = 0) {
  return sprite(`hEdge${v % 2}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#7d735e'); P.rect(0, 0, 16, 1, '#91876f'); for (let y = v % 2 ? 4 : 0; y < 16; y += 8) P.rect(0, y, 16, 1, '#6a614e'); });
}
// The trading counter (112×26): mahogany, a brass rail, screens along its top showing the prices
export function tradingCounterSprite(frame = 0, ups = [1, 0, 1, 1, 0, 1]) {
  return sprite(`hCounter2${frame % 6}${ups.join('')}`, 112, 26, P => {
    for (let i = 0; i < 4; i++) { const x = [1, 30, 70, 99][i]; P.rect(x, 0, 12, 10, '#1b1d22'); P.rect(x + 1, 1, 10, 7, '#0e1a14'); P.rect(x + 5, 10, 2, 2, '#2a2c30');   // between the brokers, not in front of them
      for (let r = 0; r < 3; r++) { const up = (ups[i] + r + ((frame + i) % 3 === r ? 1 : 0)) % 2; P.rect(x + 2, 2 + r * 2, 2 + ((i * 3 + r + frame) % 6), 1, up ? UP : DOWN); } }
    P.rect(0, 12, 112, 3, BRASS[0]); P.rect(0, 12, 112, 1, BRASS[1]); P.rect(0, 14, 112, 1, BRASS[2]);   // the rail
    P.rect(0, 15, 112, 11, WOOD[0]); for (let i = 0; i < 7; i++) { P.rect(3 + i * 16, 17, 12, 7, WOOD[1]); P.rect(3 + i * 16, 17, 12, 1, WOOD[3]); P.rect(3 + i * 16, 23, 12, 1, WOOD[2]); }
    P.rect(0, 25, 112, 1, '#24120a');
  });
}
// A trader's desk seen from the floor (40×22): two screens and a lamp; the trader sits behind it
export function traderDeskSprite(frame = 0, v = 0) {
  return sprite(`hDesk2${frame % 4}${v}`, 40, 22, P => {
    for (const x of [0, 27]) { P.rect(x, 0, 13, 10, '#1b1d22'); P.rect(x + 1, 1, 11, 8, '#0f1418'); for (let r = 0; r < 3; r++) P.rect(x + 2, 2 + r * 2, 3 + ((x + r * 5 + frame + v) % 7), 1, (r + frame + v + x) % 3 ? UP : DOWN); P.rect(x + 5, 10, 3, 2, '#2a2c30'); }   // to the sides: the trader's face between
    P.rect(0, 12, 40, 3, WOOD[3]); P.rect(0, 12, 40, 1, '#a0603a'); P.rect(0, 15, 40, 7, WOOD[1]); P.rect(2, 16, 36, 5, WOOD[0]); P.rect(0, 21, 40, 1, '#24120a');
    P.rect(14, 10, 7, 2, '#f2ecd8'); P.px(15, 10, '#c8c0aa');   // papers
  });
}
// The Bank (80×38): a marble counter, a brass grille above it with two arched windows, BANK on a plaque over it all
export function bankCounterSprite() {
  return sprite('hBank', 80, 38, (P, ctx) => {
    P.rect(4, 0, 72, 9, WOOD[2]); P.rect(5, 1, 70, 7, BRASS[0]); P.rect(5, 1, 70, 1, BRASS[1]); label(ctx, 'THE BANK', 40, 2, '#2a1a10');
    P.rect(2, 9, 76, 2, BRASS[2]);
    for (let x = 2; x < 78; x += 3) { const inWin = (x > 11 && x < 27) || (x > 53 && x < 69); if (!inWin) P.rect(x, 11, 1, 13, BRASS[0]); }   // the bars, open at the two windows
    for (const wx of [12, 54]) { P.rect(wx, 11, 15, 2, BRASS[0]); P.rect(wx + 2, 13, 11, 1, BRASS[2]); }   // the windows' arches
    P.rect(0, 24, 80, 3, '#2d2a28'); P.rect(0, 24, 80, 1, '#4a4642');   // the counter's top, dark stone
    P.rect(0, 27, 80, 11, '#ece6d8'); for (let i = 0; i < 5; i++) { P.rect(3 + i * 16, 29, 12, 7, '#e0d8c6'); P.line(4 + i * 16, 30 + (i % 3), 13 + i * 16, 33 - (i % 2), '#cfc6b2'); }
    P.rect(0, 37, 80, 1, '#a99d80');
  });
}
// The Treasury (80×38): a dark green marble window, the valley's seal (a wheat sheaf in gold) over it
export function treasurySprite() {
  return sprite('hTreasury2', 80, 38, (P, ctx) => {
    P.rect(4, 0, 72, 9, WOOD[2]); P.rect(5, 1, 70, 7, '#1f4a33'); P.rect(5, 1, 70, 1, '#2f6a4a'); label(ctx, 'TREASURY', 40, 2, BRASS[1]);
    P.rect(2, 9, 76, 15, '#24493a'); for (let i = 0; i < 6; i++) P.line(4 + i * 13, 10, 12 + i * 13, 23, '#2c5646');   // green marble
    ctx.clearRect(26, 11, 28, 13); P.rect(25, 10, 30, 1, BRASS[0]);   // the window: open, the clerk behind it P.rect(25, 10, 1, 14, BRASS[0]); P.rect(54, 10, 1, 14, BRASS[0]);   // the window
    P.disc(13, 16, 5, BRASS[0]); P.disc(13, 16, 4, '#24493a'); P.rect(13, 13, 1, 7, BRASS[1]); P.px(12, 14, BRASS[1]); P.px(14, 14, BRASS[1]); P.px(12, 16, BRASS[1]); P.px(14, 16, BRASS[1]);   // the seal: a sheaf
    P.disc(66, 16, 5, BRASS[0]); P.disc(66, 16, 4, '#24493a'); P.rect(66, 13, 1, 7, BRASS[1]); P.px(65, 14, BRASS[1]); P.px(67, 14, BRASS[1]); P.px(65, 16, BRASS[1]); P.px(67, 16, BRASS[1]);
    P.rect(0, 24, 80, 3, '#2d2a28'); P.rect(0, 24, 80, 1, '#4a4642');
    P.rect(0, 27, 80, 11, '#1f3d30'); for (let i = 0; i < 5; i++) { P.rect(3 + i * 16, 29, 12, 7, '#24493a'); P.rect(3 + i * 16, 29, 12, 1, '#2f6a4a'); }
    P.rect(0, 37, 80, 1, '#122a20');
  });
}
// A potted palm (16×24)
export function palmSprite() {
  return sprite('hPalm', 16, 24, P => {
    for (const [x0, y0, dx, dy] of [[8, 12, -7, -4], [8, 12, 7, -5], [8, 11, -5, -10], [8, 11, 5, -11], [8, 11, 0, -11], [8, 12, -7, 2], [8, 12, 7, 1]]) { P.line(x0, y0, x0 + dx, y0 + dy, '#3f8a3a'); P.line(x0, y0 + 1, x0 + dx, y0 + dy + 1, '#2c6a2a'); }
    P.rect(7, 10, 2, 7, '#6b4a2a');
    P.rect(3, 16, 10, 8, '#8a4a2a'); P.rect(2, 16, 12, 2, '#a85e34'); P.rect(2, 16, 12, 1, '#c27444'); P.rect(4, 22, 8, 2, '#6e3a20');
  });
}

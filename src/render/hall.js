// The Exchange's art (Build 222): its front on the market square, and the trading floor inside: a marble floor, limestone
// walls over mahogany, the trading counter, the traders' desks, the Bank's grille and the Treasury's window. Pixel art at
// 1 unit = 1 pixel, cached; the screens are drawn per frame from a small counter so they flicker.
import { pixelDrawer, makeCanvas, ownOutline } from './palette.js';
import { drawText } from './font.js';

const cache = new Map();
function sprite(key, w, h, draw, outline = null) {   /* Build 573: outline 'own' as in sprites.js */
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); if (outline === 'own') ownOutline(ctx, w, h); cache.set(key, c); return c;
}
const BRASS = ['#c9a227', '#f0d470', '#8a6a18'], STONE = ['#d8cfb8', '#c4b99c', '#a99d80', '#efe8d6'], WOOD = ['#5a2e1a', '#6e3a20', '#3e1e10', '#874a2a'];
const UP = '#5fd16a', DOWN = '#e0604a';
const label = (ctx, t, cx, y, col) => drawText(ctx, t, Math.round(cx - (t.length * 4 - 1) / 2), y, col, 1, null);

// The front on the square (Build 226: 76×72, on the square's left side): wide steps, six columns, a pediment with the
// valley's seal, EXCHANGE across the frieze, lit windows showing the board, and a tall double door
export function exchangeFrontSprite(open = false, ups = [1, 0, 1]) {
  return sprite(`hFront2${open ? 1 : 0}${ups.join('')}`, 76, 72, (P, ctx) => {
    for (let y = 0; y < 14; y++) { const hw = Math.round(38 * (y + 1) / 14); P.rect(38 - hw, y, hw * 2, 1, y === 13 ? STONE[2] : y % 4 === 0 ? STONE[3] : STONE[0]); }   // the pediment
    P.disc(38, 9, 3, BRASS[0]); P.px(37, 8, BRASS[1]); P.rect(30, 12, 16, 1, STONE[1]);
    P.rect(1, 14, 74, 9, STONE[1]); P.rect(1, 14, 74, 1, STONE[3]); P.rect(1, 22, 74, 1, STONE[2]); P.rect(3, 16, 70, 5, STONE[0]);   // the frieze
    label(ctx, 'THE EXCHANGE', 38, 16, '#4a3a20');
    P.rect(3, 23, 70, 36, '#3a2c22'); P.rect(3, 23, 70, 2, '#241a14');   // the hall behind the columns
    for (const wx of [8, 22, 48, 62]) { P.rect(wx - 1, 27, 9, 12, '#1d1612'); for (let k = 0; k < 4; k++) P.rect(wx, 28 + k * 3, 3 + ((k + wx) % 4), 1, ups[(k + wx) % 3] ? UP : DOWN); P.rect(wx - 1, 40, 9, 1, STONE[2]); }   // windows: the board's lights
    for (const wx of [8, 22, 48, 62]) { P.rect(wx - 1, 44, 9, 10, '#1d1612'); P.rect(wx, 45, 7, 1, '#f6c45344'); }
    P.rect(30, 33, 16, 26, open ? '#0c0908' : WOOD[0]);   // the door, tall
    if (!open) { P.rect(30, 33, 16, 1, WOOD[3]); P.rect(37, 34, 2, 25, WOOD[2]); P.rect(32, 36, 4, 20, WOOD[1]); P.rect(40, 36, 4, 20, WOOD[1]); P.px(36, 46, BRASS[1]); P.px(39, 46, BRASS[1]); }
    P.rect(29, 31, 18, 2, BRASS[0]); P.rect(29, 31, 18, 1, BRASS[1]);
    for (const x of [2, 15, 25, 47, 57, 70]) { P.rect(x, 23, 4, 36, STONE[0]); P.rect(x, 23, 1, 36, STONE[3]); P.rect(x + 3, 23, 1, 36, STONE[2]); P.rect(x - 1, 23, 6, 2, STONE[3]); P.rect(x - 1, 57, 6, 2, STONE[1]); }   // the columns
    for (let k = 0; k < 4; k++) { P.rect(k * 2, 59 + k * 3, 76 - k * 4, 3, k % 2 ? STONE[1] : STONE[0]); P.rect(k * 2, 59 + k * 3, 76 - k * 4, 1, STONE[3]); }   // the steps
    P.rect(1, 71, 74, 1, '#6e6b63');
    for (const fx of [0, 72]) { P.rect(fx + 1, 26, 1, 14, '#6b4a2a'); P.rect(fx + 2, 26, 3, 3, fx ? '#2f6a4a' : '#c8402a'); }   // two pennants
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
  }, 'own');
}
// A trader's desk seen from the floor (40×22): two screens and a lamp; the trader sits behind it
export function traderDeskSprite(frame = 0, v = 0) {
  return sprite(`hDesk2${frame % 4}${v}`, 40, 22, P => {
    for (const x of [0, 27]) { P.rect(x, 0, 13, 10, '#1b1d22'); P.rect(x + 1, 1, 11, 8, '#0f1418'); for (let r = 0; r < 3; r++) P.rect(x + 2, 2 + r * 2, 3 + ((x + r * 5 + frame + v) % 7), 1, (r + frame + v + x) % 3 ? UP : DOWN); P.rect(x + 5, 10, 3, 2, '#2a2c30'); }   // to the sides: the trader's face between
    P.rect(0, 12, 40, 3, WOOD[3]); P.rect(0, 12, 40, 1, '#a0603a'); P.rect(0, 15, 40, 7, WOOD[1]); P.rect(2, 16, 36, 5, WOOD[0]); P.rect(0, 21, 40, 1, '#24120a');
    P.rect(14, 10, 7, 2, '#f2ecd8'); P.px(15, 10, '#c8c0aa');   // papers
  }, 'own');
}
// The Bank (Build 226: 96×40): a marble counter, a brass grille with three arched windows, THE BANK on a plaque over it
export function bankCounterSprite() {
  return sprite('hBank3', 96, 40, (P, ctx) => {
    P.rect(10, 0, 76, 10, WOOD[2]); P.rect(11, 1, 74, 8, BRASS[0]); P.rect(11, 1, 74, 1, BRASS[1]); label(ctx, 'THE BANK', 48, 3, '#2a1a10');
    P.rect(2, 10, 92, 2, BRASS[2]);
    const wins = [[10, 26], [42, 58], [74, 90]];
    for (let x = 2; x < 94; x += 3) if (!wins.some(([a, b]) => x > a && x < b)) P.rect(x, 12, 1, 14, BRASS[0]);   // the bars, open at the windows
    for (const [a] of wins) { P.rect(a, 12, 17, 2, BRASS[0]); P.rect(a + 2, 14, 13, 1, BRASS[2]); }
    P.rect(0, 26, 96, 3, '#2d2a28'); P.rect(0, 26, 96, 1, '#4a4642');
    P.rect(0, 29, 96, 11, '#ece6d8'); for (let i = 0; i < 6; i++) { P.rect(3 + i * 16, 31, 12, 7, '#e0d8c6'); P.line(4 + i * 16, 32 + (i % 3), 13 + i * 16, 35 - (i % 2), '#cfc6b2'); }
    P.rect(0, 39, 96, 1, '#a99d80');
    for (const [a] of wins) { P.rect(a + 6, 25, 6, 1, '#f2ecd8'); P.px(a + 12, 24, BRASS[1]); }   // a slip and a bell at each window
  }, 'own');
}
// The Treasury's front (Build 226: 122×52), set into the back wall: green marble, four columns, a pediment with the
// valley's seal, THE TREASURY across it, two windows with a clerk at each, and its counter
export function treasurySprite() {
  return sprite('hTreasury3', 122, 52, (P, ctx) => {
    for (let y = 0; y < 9; y++) { const hw = Math.round(61 * (y + 1) / 9); P.rect(61 - hw, y, hw * 2, 1, y === 8 ? '#122a20' : '#24493a'); }
    P.disc(61, 5, 3, BRASS[0]); P.rect(61, 3, 1, 5, BRASS[1]);
    P.rect(2, 9, 118, 9, '#1f4a33'); P.rect(2, 9, 118, 1, '#2f6a4a'); P.rect(2, 17, 118, 1, BRASS[0]); label(ctx, 'THE TREASURY', 61, 11, BRASS[1]);
    P.rect(2, 18, 118, 20, '#24493a'); for (let i = 0; i < 9; i++) P.line(4 + i * 13, 19, 12 + i * 13, 37, '#2c5646');   // green marble
    for (const wx of [22, 74]) { ctx.clearRect(wx, 20, 26, 16); P.rect(wx - 1, 19, 28, 1, BRASS[0]); P.rect(wx - 1, 19, 1, 18, BRASS[0]); P.rect(wx + 26, 19, 1, 18, BRASS[0]); }   // the windows: open, the clerks behind
    for (const x of [4, 52, 66, 112]) { P.rect(x, 18, 6, 20, '#d8e8dc'); P.rect(x, 18, 1, 20, '#f2fff4'); P.rect(x + 5, 18, 1, 20, '#a8c0b0'); P.rect(x - 1, 18, 8, 2, BRASS[0]); P.rect(x - 1, 36, 8, 2, BRASS[0]); }   // columns
    P.disc(61, 27, 5, BRASS[0]); P.disc(61, 27, 4, '#1f4a33'); P.rect(61, 24, 1, 7, BRASS[1]); P.px(60, 25, BRASS[1]); P.px(62, 25, BRASS[1]); P.px(60, 27, BRASS[1]); P.px(62, 27, BRASS[1]);   // the seal
    P.rect(0, 38, 122, 3, '#2d2a28'); P.rect(0, 38, 122, 1, '#4a4642');
    P.rect(0, 41, 122, 11, '#1f3d30'); for (let i = 0; i < 7; i++) { P.rect(3 + i * 17, 43, 13, 7, '#24493a'); P.rect(3 + i * 17, 43, 13, 1, '#2f6a4a'); }
    P.rect(0, 51, 122, 1, '#122a20');
    for (const wx of [22, 74]) { P.rect(wx + 9, 37, 8, 1, '#f2ecd8'); }   // a bond certificate on each sill
  });
}
// A bench (32×14): dark wood, brass feet
export function hallBenchSprite() {
  return sprite('hBench', 32, 14, P => {
    P.rect(0, 0, 32, 3, WOOD[1]); P.rect(0, 0, 32, 1, WOOD[3]); P.rect(1, 3, 30, 2, WOOD[2]);
    P.rect(0, 6, 32, 3, WOOD[1]); P.rect(0, 6, 32, 1, WOOD[3]); for (const x of [2, 28]) P.rect(x, 9, 2, 5, BRASS[2]);
  }, 'own');
}
// A speech bubble's tail and box are drawn in game.js; this is just the palette for the shouts on the trading floor
export const SHOUT = { box: '#fffbe6', edge: '#2a1a10', buy: '#2f8a3a', sell: '#b8402a', ink: '#2a1a10' };
// A potted palm (16×24)
export function palmSprite() {
  return sprite('hPalm', 16, 24, P => {
    for (const [x0, y0, dx, dy] of [[8, 12, -7, -4], [8, 12, 7, -5], [8, 11, -5, -10], [8, 11, 5, -11], [8, 11, 0, -11], [8, 12, -7, 2], [8, 12, 7, 1]]) { P.line(x0, y0, x0 + dx, y0 + dy, '#3f8a3a'); P.line(x0, y0 + 1, x0 + dx, y0 + dy + 1, '#2c6a2a'); }
    P.rect(7, 10, 2, 7, '#6b4a2a');
    P.rect(3, 16, 10, 8, '#8a4a2a'); P.rect(2, 16, 12, 2, '#a85e34'); P.rect(2, 16, 12, 1, '#c27444'); P.rect(4, 22, 8, 2, '#6e3a20');
  }, 'own');
}
// ---------- Build 232: furnishings, the rails that close off the staff side, and the front door seen from inside
// A brass rail (w×14, w a multiple of 8): posts with ball tops, a rail between, a little gate-plate
export function hallRailSprite(w) {
  return sprite(`hRail${w}`, w, 14, P => {
    P.rect(0, 3, w, 2, BRASS[0]); P.rect(0, 3, w, 1, BRASS[1]); P.rect(0, 9, w, 1, BRASS[2]);
    for (let x = 0; x < w; x += 8) { P.rect(x + 1, 3, 2, 11, BRASS[2]); P.rect(x + 1, 3, 1, 11, BRASS[0]); P.rect(x, 1, 4, 3, BRASS[0]); P.px(x + 1, 1, BRASS[1]); }
    P.rect(w - 3, 3, 2, 11, BRASS[2]); P.rect(w - 4, 1, 4, 3, BRASS[0]);
    for (let x = 4; x < w - 4; x += 8) P.rect(x, 5, 3, 4, 'rgba(201,162,39,0.35)');   // the bars between
    P.rect(0, 13, w, 1, 'rgba(0,0,0,0.25)');
  }, 'own');
}
// A leather armchair (16×16), facing you: red for the Bank, green for the Treasury
export function armchairSprite(tone = 'red') {
  const [a, b, c, d] = tone === 'green' ? ['#1f4a33', '#2f6a4a', '#122a20', '#4a8a64'] : ['#7a2a24', '#9a3a30', '#4a1a14', '#c86a5a'];
  return sprite(`hChair${tone}`, 16, 16, P => {
    P.rect(2, 1, 12, 8, a); P.rect(3, 2, 10, 6, b); for (const x of [5, 8, 11]) P.px(x, 4, c);   // the buttoned back
    P.rect(0, 5, 3, 8, a); P.rect(13, 5, 3, 8, a); P.rect(0, 5, 3, 1, b); P.rect(13, 5, 3, 1, b);   // arms
    P.rect(3, 8, 10, 4, b); P.rect(3, 8, 10, 1, d);   // the seat
    P.rect(1, 12, 14, 2, c); P.rect(1, 14, 2, 2, BRASS[2]); P.rect(13, 14, 2, 2, BRASS[2]);
  }, 'own');
}
// A small round table (12×14) with a lamp or a newspaper
export function sideTableSprite(v = 0) {
  return sprite(`hTable${v}`, 12, 14, P => {
    P.rect(1, 6, 10, 3, WOOD[3]); P.rect(1, 6, 10, 1, '#a0603a'); P.rect(5, 9, 2, 4, WOOD[2]); P.rect(3, 13, 6, 1, WOOD[2]);
    if (v) { P.rect(3, 4, 6, 2, '#f2ecd8'); P.rect(4, 4, 4, 1, '#c8c0aa'); } else { P.rect(5, 2, 2, 4, BRASS[2]); P.rect(3, 0, 6, 3, '#2f7a4a'); P.rect(4, 0, 4, 1, '#4fae6a'); }
  }, 'own');
}
// The slip desk (24×18): a tall writing desk with slips, a pen on a chain and an inkwell
export function slipDeskSprite() {
  return sprite('hSlipDesk', 24, 18, P => {
    P.rect(0, 4, 24, 4, WOOD[3]); P.rect(0, 4, 24, 1, '#a0603a'); P.rect(1, 8, 22, 8, WOOD[1]); P.rect(2, 9, 20, 6, WOOD[0]); P.rect(0, 16, 24, 2, WOOD[2]);
    for (const x of [3, 9, 15]) { P.rect(x, 2, 5, 3, '#f2ecd8'); P.rect(x + 1, 3, 3, 1, '#c8c0aa'); }
    P.rect(20, 2, 2, 2, '#1a1a2a'); P.px(21, 1, BRASS[1]);
  }, 'own');
}
// A tall case clock (12×30): its face, a brass pendulum through the glass
export function caseClockSprite(swing = 0) {
  return sprite(`hClock${swing % 2}`, 12, 30, P => {
    P.rect(1, 0, 10, 30, WOOD[0]); P.rect(0, 0, 12, 2, WOOD[3]); P.rect(0, 27, 12, 3, WOOD[2]);
    P.disc(6, 6, 4, '#f2ecd8'); P.px(6, 3, '#2a1a10'); P.px(6, 4, '#2a1a10'); P.px(7, 6, '#2a1a10'); P.px(8, 6, '#2a1a10');
    P.rect(3, 12, 6, 13, '#2a1a10'); P.rect(4, 13, 4, 11, '#3a2416'); P.rect(swing % 2 ? 6 : 5, 13, 1, 8, BRASS[0]); P.disc(swing % 2 ? 6 : 5, 21, 1, BRASS[1]);
  }, 'own');
}
// A display case (28×22): glass on a dark plinth, a gold-edged bond certificate inside
export function bondCaseSprite() {
  return sprite('hBondCase', 28, 22, P => {
    P.rect(1, 12, 26, 10, WOOD[0]); P.rect(1, 12, 26, 1, WOOD[3]); P.rect(0, 20, 28, 2, WOOD[2]);
    P.rect(2, 1, 24, 11, 'rgba(200,230,240,0.35)'); P.rect(2, 1, 24, 1, '#e8f6fa'); P.rect(2, 1, 1, 11, '#cfe6ee'); P.rect(25, 1, 1, 11, '#cfe6ee');
    P.rect(6, 4, 16, 8, '#f6efd8'); P.rect(6, 4, 16, 1, BRASS[0]); P.rect(6, 11, 16, 1, BRASS[0]); P.rect(6, 4, 1, 8, BRASS[0]); P.rect(21, 4, 1, 8, BRASS[0]);
    P.rect(9, 6, 8, 1, '#9a8a6a'); P.rect(9, 8, 6, 1, '#9a8a6a'); P.disc(18, 9, 1, '#c8402a');   // the certificate, its seal
  }, 'own');
}
// The directory board in the lobby (24×28): which way the Bank, the trading floor and the Treasury are
export function directorySprite() {   // Build 236: taller, a gap between the rows, proper arrows
  return sprite('hDirectory3', 32, 34, (P, ctx) => {
    P.rect(15, 23, 2, 10, BRASS[2]); P.rect(11, 32, 10, 2, BRASS[2]);
    P.rect(0, 0, 32, 23, WOOD[2]); P.rect(1, 1, 30, 21, '#1f2a24'); P.rect(1, 1, 30, 1, '#2c3a32');
    const rows = [['BANK', '#f0d470', 3], ['FLOOR', '#e8f2ea', 9], ['BONDS', '#7fe08a', 15]];
    for (const [w, c, y] of rows) { drawText(ctx, w, 3, y, c, 1, null); const m = y + 2; P.rect(24, m, 5, 1, c); P.px(27, m - 1, c); P.px(27, m + 1, c); P.px(26, m - 2, c); P.px(26, m + 2, c); }   // each way: that way
    P.rect(2, 8, 28, 1, '#2c3a32'); P.rect(2, 14, 28, 1, '#2c3a32');
  }, 'own');
}
// Build 233: the newsstand in the lobby (24×26): a sign on top, a sloped rack of this morning's Valley Furrow, an honesty tin
export function newsStandSprite() {
  return sprite('hNews2', 24, 26, (P, ctx) => {   // Build 236: pink papers: The Ticker
    P.rect(3, 18, 2, 8, WOOD[0]); P.rect(19, 18, 2, 8, WOOD[0]);   // legs
    P.rect(1, 0, 22, 8, WOOD[2]); P.rect(2, 1, 20, 6, '#1f2a24'); drawText(ctx, 'NEWS', 4, 2, '#f0d470', 1, null);
    P.rect(11, 8, 2, 2, WOOD[1]);
    P.rect(0, 10, 24, 9, WOOD[1]); P.rect(0, 10, 24, 1, WOOD[3]); P.rect(0, 18, 24, 1, WOOD[0]);
    for (const [x, y] of [[1, 11], [9, 11], [17, 11]]) {   // the papers, folded, masthead up
      P.rect(x, y, 7, 7, '#f3dfd2'); P.rect(x, y, 7, 1, '#fbefe8'); P.rect(x + 1, y + 1, 5, 1, '#2b2118');
      P.rect(x + 1, y + 3, 5, 1, '#c9a493'); P.rect(x + 1, y + 5, 3, 1, '#c9a493'); P.px(x + 5, y + 5, '#3f7a1f'); P.px(x + 4, y + 4, '#3f7a1f'); P.px(x + 5, y + 3, '#3f7a1f'); P.rect(x + 6, y, 1, 7, '#dcbcab');
    }
    P.rect(19, 20, 4, 3, '#8a8f96'); P.rect(19, 20, 4, 1, '#c9ced4'); P.rect(20, 20, 2, 1, '#2a1a10');   // the honesty tin: one penny
  }, 'own');
}
// The front door, seen from inside (32×18): a stone frame in the bottom wall, two panelled leaves with glass, daylight
export function hallDoorSprite(open = false) {
  return sprite(`hDoor${open ? 1 : 0}`, 32, 18, P => {
    P.rect(0, 0, 32, 18, STONE[2]); P.rect(0, 0, 32, 2, STONE[3]); P.rect(1, 2, 2, 16, STONE[0]); P.rect(29, 2, 2, 16, STONE[0]);
    P.rect(3, 2, 26, 16, open ? '#f6e6b0' : '#2a1a10');
    if (!open) for (const x of [4, 16]) { P.rect(x, 3, 12, 15, WOOD[1]); P.rect(x, 3, 12, 1, WOOD[3]); P.rect(x + 2, 5, 8, 5, '#cfe6ee'); P.rect(x + 2, 5, 8, 1, '#f2fbff'); P.rect(x + 2, 12, 8, 4, WOOD[0]); }
    if (!open) { P.rect(14, 10, 1, 3, BRASS[1]); P.rect(17, 10, 1, 3, BRASS[1]); }
    P.rect(0, 0, 32, 1, BRASS[0]);
  });
}

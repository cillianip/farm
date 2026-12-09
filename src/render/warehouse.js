// Build 397: the warehouse's art. A concrete floor, walls of grey corrugated steel, the two doors marked IN (green) and
// OUT (orange) with a striped dock outside each, racks of orange uprights and blue beams with a crate on each shelf, and
// the shop's desk. 1 unit = 1 pixel, cached by what they show.
import { pixelDrawer, makeCanvas, PAL } from './palette.js';
import { drawText, textWidth } from './font.js';

const cache = new Map();
function sprite(key, w, h, draw) {
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); cache.set(key, c); return c;
}
export const WH_IN = '#4fae4a', WH_OUT = '#e8862a';
const STEEL = '#a9b5c0', RIDGE = '#94a1ad', COPE = '#56616b', COPE_HI = '#7b8894', TOP = '#68737d', TOP_HI = '#8592a0', TOP_LO = '#4a535b';

// the floor: a concrete slab a tile, its joints and a few flecks
export function whFloorTile(v = 0) {
  return sprite('whfloor' + (v % 4), 16, 16, P => {
    const base = ['#b3afa5', '#afaba1', '#b6b2a8', '#aca89e'][v % 4];
    P.rect(0, 0, 16, 16, base); P.rect(15, 0, 1, 16, '#97938a'); P.rect(0, 15, 16, 1, '#97938a'); P.rect(0, 0, 16, 1, '#bfbbb1');
    for (const [x, y] of [[3 + v, 4], [10, 9 - v % 3], [6, 12], [12 - v, 3]]) P.px(x, y, '#9d998f');
  });
}
// a shadow along the foot of the back wall, laid over the floor's top row
export const whWallShadow = () => sprite('whshadow', 16, 16, P => { P.rect(0, 0, 16, 5, 'rgba(40,40,50,0.28)'); P.rect(0, 5, 16, 2, 'rgba(40,40,50,0.12)'); });
// the top of a side or front wall, seen from above. `edge`: a door beside it, [colour, side] (side 0 above, 2 below)
export function whWallTop(edges = []) {
  return sprite('whtop' + edges.map(e => e.join('')).join('|'), 16, 16, P => {
    P.rect(0, 0, 16, 16, TOP); P.rect(0, 0, 16, 2, TOP_HI); P.rect(0, 15, 16, 1, TOP_LO); P.rect(2, 4, 12, 8, '#5f6a74'); P.rect(2, 4, 12, 1, TOP_LO);
    for (const [col, side] of edges) { if (side === 0) P.rect(0, 0, 16, 3, col); else P.rect(0, 13, 16, 3, col); }
  });
}
// the back wall's face: corrugated steel a tile wide, 24 high (8 above its own tile), the coping along the top
export function whBackWall(end = 0) {
  return sprite('whback' + end, 16, 24, P => {
    P.rect(0, 0, 16, 24, STEEL); for (let x = 1; x < 16; x += 3) P.rect(x, 4, 1, 18, RIDGE);
    P.rect(0, 0, 16, 4, COPE); P.rect(0, 0, 16, 1, COPE_HI); P.rect(0, 22, 16, 2, '#6f7a84');
    if (end & 1) P.rect(0, 0, 2, 24, COPE); if (end & 2) P.rect(14, 0, 2, 24, COPE);
    if (end & 4) { P.rect(7, 4, 2, 2, '#2a2f36'); P.rect(5, 6, 6, 2, '#3f5a4a'); P.rect(4, 8, 8, 1, '#2f4538'); P.rect(6, 9, 4, 1, '#ffe9a6'); P.rect(4, 10, 8, 3, 'rgba(255,233,166,0.22)'); }   // Build 399: a lamp hung under the roof
    if (end & 8) { P.rect(5, 7, 6, 6, '#2a2f36'); P.rect(6, 8, 4, 4, '#f5f2ea'); P.px(8, 9, '#2a2f36'); P.px(8, 10, '#2a2f36'); P.px(9, 10, '#2a2f36'); }   // a clock
    if (end & 16) { P.rect(1, 6, 14, 9, '#7a5530'); P.rect(2, 7, 12, 7, '#c79a5c'); P.rect(3, 8, 4, 3, '#f5efd8'); P.rect(8, 8, 4, 4, '#fff7d6'); P.rect(4, 12, 3, 1, '#f5efd8'); P.px(5, 8, '#d9453d'); P.px(10, 8, '#3d7fc4'); }   // a noticeboard, slips pinned to it
  });
}
// Build 399: the dispatch row's floor: a slab with a painted yellow bay, crates going out set down in it
export function whDispatchTile(v = 0) {
  return sprite('whdisp' + (v % 4), 16, 16, (P, ctx) => {
    ctx.drawImage(whFloorTile(v), 0, 0);
    const Y = '#e8c23a'; P.rect(1, 1, 14, 1, Y); P.rect(1, 14, 14, 1, Y); P.rect(1, 1, 1, 14, Y); P.rect(14, 1, 1, 14, Y);
    P.px(2, 2, Y); P.px(3, 2, Y); P.px(2, 3, Y); P.px(13, 13, Y); P.px(12, 13, Y); P.px(13, 12, Y);
  });
}
// the front wall's face with a word painted along it, centred over `w` tiles
export function whFrontWord(label, w) {
  return sprite('whfword' + label + w, w * 16, 6, (P, ctx) => {
    for (let i = 0; i < w; i++) ctx.drawImage(whFrontWall(), i * 16, 0);
    drawText(ctx, label, Math.round((w * 16 - textWidth(label, 1)) / 2), 0, '#e8c23a', 1, null);
  });
}
// a fire extinguisher hung on a wall's top, by a door
export const whExtinguisher = () => sprite('whext', 16, 16, P => { P.rect(6, 3, 4, 10, '#c8392e'); P.rect(6, 3, 1, 10, '#e0594c'); P.rect(7, 1, 2, 2, '#2a2f36'); P.rect(9, 2, 3, 1, '#2a2f36'); P.rect(6, 7, 4, 2, '#f5efd8'); P.rect(5, 13, 6, 1, 'rgba(20,20,20,0.3)'); });
// the front wall's face below its top: a low skirt, so what is inside stays in view
export const whFrontWall = () => sprite('whfront', 16, 6, P => { P.rect(0, 0, 16, 6, '#8e9aa5'); for (let x = 1; x < 16; x += 3) P.rect(x, 0, 1, 5, '#7d8995'); P.rect(0, 5, 16, 1, '#5a646d'); });
// a name board on the back wall
export function whSign(label) {
  const w = textWidth(label, 1) + 8;
  return sprite('whsign' + label, w, 11, (P, ctx) => {
    P.rect(0, 0, w, 11, '#2f3a44'); P.rect(1, 1, w - 2, 9, '#3d4c59'); P.rect(1, 1, w - 2, 1, '#566878');
    drawText(ctx, label, 4, 3, '#f4ead2', 1, '#1d252c');
  });
}
// the IN / OUT plate over a door, in its colour
export function whDoorSign(label, col) {
  const w = textWidth(label, 1) + 4;
  return sprite('whdsign' + label, w, 9, (P, ctx) => { P.rect(0, 0, w, 9, '#26201a'); P.rect(1, 1, w - 2, 7, col); drawText(ctx, label, 2, 2, '#ffffff', 1, null); });
}
// an arrow painted on the floor: dir 1 east (in), 3 west (out)
export function whArrow(col, dir) {
  return sprite('wharrow' + col + dir, 16, 16, P => {
    const pts = []; for (let i = 0; i < 5; i++) pts.push([9 - i, 8 - i, 1 + 2 * i]);   // the head, pointing east
    const put = (x, y, w, h) => dir === 1 ? P.rect(x, y, w, h, col) : P.rect(15 - x - w + 1, y, w, h, col);
    put(3, 7, 7, 2); for (const [x, y, h] of pts) put(x + 3, y, 1, h);
  });
}
// a dock outside a door: concrete, a striped edge, the door's arrow
export function whDockTile(kind) {
  const col = kind === 'in' ? WH_IN : WH_OUT;
  return sprite('whdock' + kind, 16, 16, (P, ctx) => {
    P.rect(0, 0, 16, 16, '#a9a59b'); P.rect(0, 15, 16, 1, '#8f8b82');
    for (let i = 0; i < 16; i += 4) { P.rect(i, 0, 2, 2, '#f2c230'); P.rect(i + 2, 0, 2, 2, '#2a2620'); P.rect(i, 14, 2, 2, '#f2c230'); P.rect(i + 2, 14, 2, 2, '#2a2620'); }
    ctx.drawImage(whArrow(col, kind === 'in' ? 1 : 3), 0, 0);
  });
}
// a crate on a shelf, 12×8: wood, and a label with the colours of what is in it (up to three)
function shelfCrate(P, x, y, cols) {
  P.rect(x, y, 12, 8, PAL.wood); P.rect(x, y, 12, 1, PAL.woodLight); P.rect(x, y + 7, 12, 1, PAL.woodDark);
  P.rect(x, y, 1, 8, PAL.woodDark); P.rect(x + 11, y, 1, 8, PAL.woodDark);
  const c = (cols || []).slice(0, 3); if (c.length) { P.rect(x + 2, y + 2, 8, 4, '#f5efd8'); c.forEach((k, i) => P.rect(x + 3 + i * Math.floor(6 / c.length), y + 3, Math.max(2, Math.floor(6 / c.length)), 2, k)); }
}
// a rack: two orange uprights, three blue beams, a crate on each shelf that has one. `shelves`: bottom first, each null
// or the label colours of its crate; `hi`: a shelf picked out (its crate outlined)
export function whRackSprite(shelves = [], hi = [], cold = false) {   // Build 403: cold, the cold room's: pale blue uprights, white beams
  const key = 'rack' + (cold ? 'c' : '') + shelves.map(s => s ? s.join(',') : '-').join('|') + '/' + hi.join('');
  return sprite(key, 16, 30, P => {
    P.rect(1, 28, 14, 2, 'rgba(30,25,20,0.25)');
    const beamY = [27, 18, 9];
    for (let i = 0; i < 3; i++) { const by = beamY[i], cols = shelves[i]; if (cols) { shelfCrate(P, 2, by - 8, cols); if (hi[i]) { P.rect(1, by - 9, 14, 1, hi[i]); P.rect(1, by - 1, 14, 1, hi[i]); P.rect(1, by - 9, 1, 9, hi[i]); P.rect(14, by - 9, 1, 9, hi[i]); } } }
    for (const by of beamY) { P.rect(1, by, 14, 2, cold ? '#dfe8f0' : '#3f6fb0'); P.rect(1, by, 14, 1, cold ? '#ffffff' : '#6a97d2'); }
    for (const x of [0, 14]) { P.rect(x, 1, 2, 29, cold ? '#7fb2d9' : '#e07b2a'); P.rect(x, 1, 1, 29, cold ? '#a9d0ec' : '#f29a4e'); for (let y = 4; y < 28; y += 4) P.px(x + 1, y, cold ? '#4f86b3' : '#a5541a'); }
    P.rect(0, 0, 16, 1, '#a5541a');
  });
}
// the shop's desk, two tiles wide: a wooden top, the computer, its screen lit, a chair
export function whDeskSprite(lit = true) {
  return sprite('whdesk' + (lit ? 1 : 0), 32, 26, P => {
    P.rect(2, 24, 28, 2, 'rgba(30,25,20,0.25)');
    P.rect(2, 12, 28, 4, '#9a6a3a'); P.rect(2, 12, 28, 1, '#c08a52'); P.rect(3, 16, 26, 8, '#7a4f2a'); P.rect(4, 17, 10, 6, '#6a4222'); P.px(9, 19, '#d9b35a');
    P.rect(17, 1, 12, 9, '#2a2f36'); P.rect(18, 2, 10, 7, lit ? '#5fb4e6' : '#1d2329'); if (lit) { P.rect(19, 3, 5, 1, '#d8f0ff'); P.rect(19, 5, 7, 1, '#a8dcf6'); P.rect(19, 7, 4, 1, '#a8dcf6'); }
    P.rect(22, 10, 2, 2, '#2a2f36'); P.rect(19, 12, 8, 1, '#3a4048'); P.rect(15, 13, 9, 2, '#dfe3e8'); P.rect(15, 13, 9, 1, '#f5f7f9');
    P.rect(5, 8, 7, 4, '#e9e2c9'); P.rect(5, 8, 7, 1, '#ffffff'); P.rect(6, 10, 5, 1, '#b8b09a');
  });
}
// Build 399: the tag a bought crate wears wherever it is: orange, a white tick
export const soldTagSprite = () => sprite('whsold', 7, 7, P => { P.rect(0, 0, 7, 7, '#7a3a10'); P.rect(1, 1, 5, 5, '#f08a24'); P.px(2, 3, '#ffffff'); P.px(3, 4, '#ffffff'); P.px(4, 3, '#ffffff'); P.px(5, 2, '#ffffff'); });
// the warehouse in the catalogue: a steel shed, its roller door up, racks and crates inside
export const whIcon = () => sprite('whicon', 16, 16, P => {
  P.rect(1, 14, 14, 2, 'rgba(30,25,20,0.25)'); P.rect(1, 5, 14, 10, STEEL); for (let x = 2; x < 15; x += 3) P.rect(x, 6, 1, 8, RIDGE);
  P.rect(0, 3, 16, 3, COPE); P.rect(0, 3, 16, 1, COPE_HI); P.rect(4, 8, 8, 7, '#3a3f46'); P.rect(4, 8, 8, 1, '#6f7a84');
  P.rect(5, 9, 1, 6, '#e07b2a'); P.rect(10, 9, 1, 6, '#e07b2a'); P.rect(5, 11, 6, 1, '#3f6fb0'); P.rect(6, 12, 4, 2, PAL.wood); P.rect(6, 9, 4, 2, PAL.woodLight);
});
// Build 403: the cold room. A pale floor with a frosty sheen, white insulated walls with blue trim, the cooling unit on its
// back wall, and a strip curtain hung in its door
export function whColdFloor(v = 0) {
  return sprite('whcfloor' + (v % 4), 16, 16, P => {
    P.rect(0, 0, 16, 16, ['#cfd9e2', '#cbd6df', '#d3dce5', '#c8d3dd'][v % 4]); P.rect(15, 0, 1, 16, '#b3c0cc'); P.rect(0, 15, 16, 1, '#b3c0cc'); P.rect(0, 0, 16, 1, '#e2e9ef');
    for (const [x, y] of [[3 + v, 5], [11, 3 + v], [7, 11], [13 - v, 12]]) P.px(x, y, '#f4f8fb');
  });
}
export function whColdTop() { return sprite('whctop', 16, 16, P => { P.rect(0, 0, 16, 16, '#dfe6ec'); P.rect(0, 0, 16, 2, '#f6f9fb'); P.rect(0, 15, 16, 1, '#9fb0bf'); P.rect(2, 4, 12, 8, '#cdd7e0'); P.rect(2, 4, 12, 1, '#b4c2ce'); P.rect(0, 13, 16, 1, '#5d8fc0'); }); }
export function whColdBack(end = 0, unit = false) {
  return sprite('whcback' + end + (unit ? 'u' : ''), 16, 24, P => {
    P.rect(0, 0, 16, 24, '#eef2f5'); for (let x = 3; x < 16; x += 5) P.rect(x, 4, 1, 18, '#d3dce4');
    P.rect(0, 0, 16, 4, '#8ea6bb'); P.rect(0, 0, 16, 1, '#b5c7d6'); P.rect(0, 19, 16, 2, '#5d8fc0'); P.rect(0, 22, 16, 2, '#9fb0bf');
    if (end & 1) P.rect(0, 0, 2, 24, '#8ea6bb'); if (end & 2) P.rect(14, 0, 2, 24, '#8ea6bb');
    if (unit) { P.rect(2, 5, 12, 9, '#7d8b98'); P.rect(2, 5, 12, 1, '#a3b1be'); P.disc(8, 9, 3, '#2f3a44'); P.rect(7, 8, 2, 2, '#a3b1be'); P.rect(3, 13, 10, 1, '#56626d'); P.px(12, 6, '#7ee07a'); }   // the cooling unit, its fan and lamp
  });
}
export const whColdFront = () => sprite('whcfront', 16, 6, P => { P.rect(0, 0, 16, 6, '#e3e9ee'); for (let x = 3; x < 16; x += 5) P.rect(x, 0, 1, 5, '#cbd5de'); P.rect(0, 4, 16, 1, '#5d8fc0'); P.rect(0, 5, 16, 1, '#9fb0bf'); });
// clear plastic strips hung in the door: you walk through them
export const whStripCurtain = () => sprite('whstrip', 16, 16, P => { for (let x = 1; x < 16; x += 3) { P.rect(x, 0, 2, 15, 'rgba(200,225,240,0.45)'); P.rect(x, 0, 1, 15, 'rgba(255,255,255,0.5)'); } P.rect(0, 0, 16, 1, '#7d8b98'); });
// Build 407: the cold room in the catalogue: a white insulated box, a snowflake on it
export const whColdIcon = () => sprite('whcicon', 16, 16, P => {
  P.rect(1, 14, 14, 2, 'rgba(30,25,20,0.25)'); P.rect(1, 4, 14, 11, '#eef2f5'); for (let x = 4; x < 15; x += 4) P.rect(x, 5, 1, 9, '#d3dce4');
  P.rect(0, 3, 16, 2, '#8ea6bb'); P.rect(1, 12, 14, 1, '#5d8fc0'); P.rect(1, 14, 14, 1, '#9fb0bf');
  P.rect(7, 6, 1, 5, '#5d8fc0'); P.rect(5, 8, 5, 1, '#5d8fc0'); P.px(6, 7, '#5d8fc0'); P.px(8, 7, '#5d8fc0'); P.px(6, 9, '#5d8fc0'); P.px(8, 9, '#5d8fc0');
});
// the refrigeration unit in the catalogue: a truck with a white insulated box, the cooling unit on its front
export const whReeferIcon = () => sprite('whricon', 16, 16, P => {
  P.rect(1, 14, 14, 2, 'rgba(30,25,20,0.25)'); P.rect(1, 5, 10, 7, '#eef2f5'); P.rect(1, 5, 10, 1, '#ffffff'); P.rect(1, 9, 10, 1, '#5d8fc0'); P.rect(1, 11, 10, 1, '#9fb0bf');
  P.rect(8, 2, 4, 3, '#7d8b98'); P.px(9, 3, '#2f3a44'); P.px(10, 3, '#2f3a44');
  P.rect(11, 7, 4, 5, '#4f8fcf'); P.rect(12, 8, 2, 2, '#bfe9f7'); P.rect(0, 12, 15, 1, '#5c6273');
  for (const x of [3, 12]) { P.rect(x - 1, 12, 3, 3, '#2a2a2a'); P.px(x, 13, '#8b93a6'); }
});
// Build 421: a tile of powered rollers, a band across the middle (a dock's stripes still show above and below it). `dir`
// 'in' or 'out', its frame edged in that door's colour; `frame` 0-3, the rollers turning that way
export function whRollerTile(dir, frame = 0) {
  return sprite('whroll' + dir + frame, 16, 16, P => {
    const edge = dir === 'in' ? WH_IN : WH_OUT, f = dir === 'in' ? frame % 4 : (4 - frame % 4) % 4;
    P.rect(0, 3, 16, 1, edge); P.rect(0, 4, 16, 1, '#8592a0'); P.rect(0, 5, 16, 6, '#3a3f46'); P.rect(0, 11, 16, 1, '#8592a0'); P.rect(0, 12, 16, 1, '#56616b'); P.rect(0, 13, 16, 1, 'rgba(30,30,40,0.25)');
    for (let x = f - 4; x < 16; x += 4) { P.rect(x, 5, 2, 6, '#c3ccd4'); P.rect(x + 2, 5, 1, 6, '#7b8894'); P.px(x, 5, '#eef2f5'); }
  });
}
// a crate on the crane's hook, as on a shelf: 12×8 with its label colours
export const whHookCrate = (cols = []) => sprite('whhook' + cols.join(','), 12, 8, P => shelfCrate(P, 0, 0, cols));
// the crane, drawn in place: two rails under the roof (back and front), the yellow bridge across them at the crane's x, the
// trolley on it at its y, the cable down to the hook, and the crate if it holds one. `at(gx, gy, h)` turns a point on
// the floor (in tiles) raised h pixels into the screen; `A`: the crane's state; `H`: the rails' height; `u`: the scale
export function drawCrane(ctx, at, A, u, H, x0, x1, yBack, yFront, crate, bottom) {
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const gx = A.cx + 0.5, gyT = A.cy + 0.85; { const [sx, sy] = at(gx, gyT, 0); ctx.fillStyle = 'rgba(30,30,40,0.22)'; ctx.beginPath(); ctx.ellipse(sx, sy - 2 * u, 7 * u, 3 * u, 0, 0, Math.PI * 2); ctx.fill(); }   // its shadow on the floor, so you see where it is
  for (const gy of [yBack, yFront]) { const [ax, ay] = at(x0, gy, H), [bx] = at(x1, gy, H); R(ax, ay - 2 * u, bx - ax, 4 * u, '#3a3f46'); R(ax, ay - 2 * u, bx - ax, u, '#8592a0'); for (let x = ax + 4 * u; x < bx; x += 8 * u) R(x, ay, u, u, '#7b8894'); for (const ex of [ax, bx - 3 * u]) R(ex, ay - 2 * u, 3 * u, 4 * u, '#f2c230'); }   // the rails, yellow at their ends
  for (const px0 of [x0, x1]) { const [px, py] = at(px0, yFront, H), [, gy0] = at(px0, yFront, 0); R(px - 2 * u, py, 3 * u, gy0 - py, '#3a3f46'); R(px - 2 * u, py, u, gy0 - py, '#7b8894'); R(px - 3 * u, gy0 - 2 * u, 5 * u, 2 * u, '#2a2f36'); }   // the front posts on their feet
  const [bx, by0] = at(gx, yBack, H), [, by1] = at(gx, yFront, H);
  R(bx - 3 * u, by0 - 2 * u, 6 * u, by1 - by0 + 4 * u, '#b8901c'); R(bx - 2 * u, by0 - 2 * u, 4 * u, by1 - by0 + 4 * u, '#f2c230');   // the bridge
  for (let y = by0; y < by1; y += 6 * u) R(bx - 2 * u, y, 4 * u, u, '#2a2620');   // its warning stripes
  const [tx, ty] = at(gx, gyT, H), [, hy] = at(gx, gyT, bottom + 8);
  R(tx - 1, ty, 1 * u, hy - ty, '#2a2f36'); R(tx - 3 * u, hy - u, 6 * u, u, '#2a2f36');   // the cable and the hook's bar
  if (crate) { const [cx, cy] = at(gx, gyT, bottom + 8); ctx.drawImage(crate, Math.round(cx - 6 * u), Math.round(cy), 12 * u, 8 * u); }
  R(tx - 5 * u, ty - 3 * u, 10 * u, 6 * u, '#3a3f46'); R(tx - 5 * u, ty - 3 * u, 10 * u, 2 * u, '#f2c230'); R(tx - 2 * u, ty + u, 4 * u, u, '#ff9a2a');   // the trolley, its lamp
}
// Build 421: the catalogue's icons: the crane (its yellow bridge, the trolley, a crate on the hook) and the rollers (a crate on them)
export const whCraneIcon = () => sprite('whcraneicon', 16, 16, P => {
  P.rect(0, 1, 16, 3, '#3a3f46'); P.rect(0, 1, 16, 1, '#8592a0'); P.rect(0, 1, 2, 3, '#f2c230'); P.rect(14, 1, 2, 3, '#f2c230');
  P.rect(5, 0, 6, 4, '#3a3f46'); P.rect(5, 0, 6, 1, '#f2c230'); P.rect(7, 4, 1, 3, '#2a2f36'); P.rect(5, 7, 5, 1, '#2a2f36');
  shelfCrate(P, 2, 8, ['#e8862a', '#d9453d']); P.rect(3, 15, 10, 1, 'rgba(30,25,20,0.25)');
});
export const whRollerIcon = () => sprite('whrollicon', 16, 16, (P, ctx) => {
  ctx.drawImage(whRollerTile('in', 1), 0, 2); shelfCrate(P, 2, 2, ['#4fae4a', '#e8862a']);
});

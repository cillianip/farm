// Build 375: the police station after an arrest. Build 687 (FREIGHT-ART.md section F): drawn to the exchange hall's standard
// in the game's front-profile camera. One room twelve tiles tall, scrolling sideways: the front office on the left (the door
// at the bottom left as the hall has it, a real front desk with a brass rail, a glass screen and a bell, the duty officer
// in uniform, the notice board, the duty roster, the key cabinet, the coat stand, the filing cabinet, a radiator under a
// window, the kettle, a plant, the public bench, a mat), a stone wall with a doorway, then three cells as three boxes: stone
// walls between, each front a wall of bars the wall's height with a barred door, inside a bunk with a blanket and pillow,
// a bucket, a tin cup, a high barred window; a tally on the middle cell's wall. The cutscene runs by J.phase and J.t:
// book, tocell (the officer takes the keys first), cell, back, desk (the bail panel), out; night and morning; wait (co-op).
import { pixelDrawer, makeCanvas, ownOutline } from './palette.js';
import { drawText, textWidth } from './font.js';
import { farmerSprite, farmerRest, figureSprite, lookPalette, PLAYER_H } from './sprites.js';
import { hallFloorTile, hallEdgeTile, hallBenchSprite } from './hall.js';
const cache = new Map();
function sprite(key, w, h, draw, outline = null) {
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); if (outline === 'own') ownOutline(ctx, w, h); cache.set(key, c); return c;
}
const BRASS = ['#c9a227', '#f0d470', '#8a6a18'], WOOD = ['#5a2e1a', '#6e3a20', '#3e1e10', '#874a2a'], IRON = ['#2a2a30', '#55576a', '#1a1a20'];
// ---------- the walls ----------
// row 0: cream painted brick; row 1: a dark green tiled dado under a brass rail, a skirting at the floor
const wallTile = (row, v) => sprite(`pcWall${row}${v % 2}`, 16, 16, P => {
  if (row === 0) { P.rect(0, 0, 16, 16, '#e3dcc6'); for (let y = 0; y < 16; y += 4) { P.rect(0, y, 16, 1, '#d2cab2'); const off = (y / 4 + v) % 2 ? 4 : 0; for (let x = off; x < 16; x += 8) P.rect(x, y + 1, 1, 3, '#d2cab2'); } P.px(3 + v * 5, 6, '#ece6d2'); }
  else { P.rect(0, 0, 16, 2, BRASS[0]); P.rect(0, 0, 16, 1, BRASS[1]); P.rect(0, 2, 16, 12, '#2f5e46'); for (let y = 2; y < 14; y += 4) P.rect(0, y, 16, 1, '#27503b'); P.rect(v % 2 ? 8 : 0, 3, 1, 11, '#27503b'); P.rect(v % 2 ? 0 : 8, 7, 1, 7, '#27503b'); P.rect(2, 3, 5, 1, '#3a7054'); P.rect(0, 14, 16, 2, '#1e1410'); P.rect(0, 14, 16, 1, '#3a2a20'); }
});
const sideWall = v => sprite(`pcSide${v % 2}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#9a8f74'); P.rect(0, 0, 3, 16, '#b3a88a'); P.rect(13, 0, 3, 16, '#7d735e'); for (let y = v % 2 ? 4 : 0; y < 16; y += 8) P.rect(3, y, 10, 1, '#857a60'); });   // stone, a lit left face and a shaded right
const lintel = () => sprite('pcLintel', 18, 8, P => { P.rect(0, 0, 18, 8, WOOD[2]); P.rect(0, 0, 18, 2, WOOD[3]); P.rect(1, 6, 16, 1, '#2a140a'); }, 'own');
// ---------- on the wall ----------
const officeWindow = () => sprite('pcOfficeWin', 24, 18, P => { P.rect(0, 0, 24, 18, '#5a3a20'); P.rect(2, 2, 20, 14, '#9cc7e8'); P.rect(2, 2, 20, 5, '#bcd9ee'); P.rect(11, 2, 2, 14, '#5a3a20'); P.rect(2, 8, 20, 2, '#5a3a20'); P.rect(4, 3, 3, 2, '#dfe9f2'); P.rect(0, 16, 24, 2, '#e3dcc6'); }, 'own');
const cellWindow = () => sprite('pcCellWin', 16, 12, P => { P.rect(0, 0, 16, 12, IRON[0]); P.rect(1, 1, 14, 10, '#9cc7e8'); P.rect(1, 1, 14, 4, '#bcd9ee'); for (let x = 4; x < 15; x += 4) P.rect(x, 1, 1, 10, IRON[0]); P.rect(1, 6, 14, 1, IRON[0]); P.px(2, 2, '#dfe9f2'); }, 'own');
const noticeBoard = () => sprite('pcBoard', 64, 30, (P, ctx) => { P.rect(0, 0, 64, 30, WOOD[0]); P.rect(2, 2, 60, 26, '#c9a26a'); for (let i = 0; i < 44; i++) P.px(3 + (i * 7) % 58, 3 + (i * 11) % 24, '#b8905a');
  P.rect(4, 4, 26, 22, '#f5efdc'); drawText(ctx, 'WANTED', 5, 5, '#3b2314', 1, null); P.rect(11, 12, 12, 9, '#e8d9bf'); P.rect(14, 13, 6, 6, '#e8b88a'); P.rect(14, 12, 6, 2, '#2e2018'); P.px(15, 15, '#2a1f14'); P.px(18, 15, '#2a1f14'); P.rect(13, 19, 8, 2, '#4f72c4'); P.px(17, 4, '#c0392b');
  P.rect(33, 5, 15, 11, '#f0d070'); drawText(ctx, 'SLOW', 34, 6, '#3b2314', 1, null); P.rect(34, 12, 13, 1, '#3b2314'); P.rect(34, 14, 9, 1, '#3b2314'); P.px(40, 5, '#c0392b');
  P.rect(34, 18, 13, 9, '#ffffff'); for (let y = 20; y < 26; y += 2) P.rect(35, y, 11 - (y % 4), 1, '#b8b0a0'); P.px(40, 18, '#c0392b');
  P.rect(50, 6, 11, 14, '#ffffff'); P.rect(51, 8, 9, 1, '#c0392b'); P.rect(51, 10, 9, 1, '#b8b0a0'); P.rect(51, 12, 9, 1, '#b8b0a0'); P.rect(51, 14, 6, 1, '#b8b0a0'); P.px(55, 6, '#c0392b'); }, 'own');
const clockFace = () => sprite('pcClock', 12, 12, P => { P.disc(5, 5, 5, '#3b2314'); P.disc(5, 5, 4, '#f5e6c3'); for (const [x, y] of [[5, 2], [8, 5], [5, 8], [2, 5]]) P.px(x, y, '#3b2314'); }, 'own');
const roster = () => sprite('pcRoster', 16, 20, (P, ctx) => { P.rect(0, 0, 16, 20, '#3b2314'); P.rect(1, 1, 14, 18, '#f5efdc'); P.rect(1, 1, 14, 4, '#3f5f8a'); for (let y = 7; y < 18; y += 3) { P.rect(2, y, 12, 1, '#b8b0a0'); P.rect(3 + (y % 2) * 4, y - 1, 3, 1, '#3b2314'); } P.rect(6, 1, 1, 18, '#b8b0a0'); }, 'own');
const keyCabinet = keys => sprite(`pcKeys${keys}`, 16, 18, P => { P.rect(0, 0, 16, 18, WOOD[2]); P.rect(1, 1, 14, 16, WOOD[1]); P.rect(2, 2, 12, 14, '#2a1a10'); for (let k = 0; k < 3; k++) { const x = 4 + k * 4; P.px(x, 4, BRASS[2]); if (keys || k !== 1) { P.rect(x, 5, 1, 5, BRASS[0]); P.disc(x, 5, 1, BRASS[1]); P.px(x + 1, 9, BRASS[0]); } } P.rect(0, 0, 16, 1, WOOD[3]); }, 'own');   // three keys on hooks; the middle one gone when the officer carries it
const lampWall = lit => sprite(`pcLamp${lit}`, 12, 10, P => { P.rect(5, 6, 2, 4, IRON[0]); P.rect(2, 0, 8, 6, lit ? '#ffe9a0' : '#c4bfb2'); P.rect(1, 5, 10, 1, IRON[0]); P.rect(3, 0, 6, 1, lit ? '#fff6d0' : '#dad5c4'); if (lit) P.rect(4, 2, 4, 2, '#ffffff'); }, 'own');
const tally = () => sprite('pcTally', 12, 8, P => { for (let k = 0; k < 4; k++) P.rect(1 + k * 3, 0, 1, 8, '#8a8070'); for (let k = 0; k < 8; k++) P.px(k + 1, 7 - k, '#8a8070'); });
// ---------- the office furniture ----------
// the front desk: a panelled mahogany counter with a brass rail, a glass screen with an opening in the middle, a bell, a blotter, a ledger, a lamp
const frontDesk = () => sprite('pcDesk', 112, 44, P => {
  for (const [a, b] of [[6, 44], [68, 106]]) { P.rect(a, 0, b - a, 12, 'rgba(190,215,235,0.55)'); P.rect(a, 0, b - a, 1, IRON[1]); P.rect(a, 0, 1, 12, IRON[1]); P.rect(b - 1, 0, 1, 12, IRON[1]); P.rect(a + 3, 2, 2, 6, 'rgba(255,255,255,0.45)'); }   // the glass screen, open in the middle
  P.rect(0, 12, 112, 3, BRASS[0]); P.rect(0, 12, 112, 1, BRASS[1]); P.rect(0, 15, 112, 4, WOOD[3]); P.rect(0, 19, 112, 25, WOOD[1]);
  for (let x = 3; x < 112; x += 18) { P.rect(x, 22, 14, 18, WOOD[0]); P.rect(x + 1, 23, 12, 1, WOOD[3]); P.rect(x + 1, 39, 12, 1, WOOD[2]); } P.rect(0, 43, 112, 1, WOOD[2]);
  P.rect(14, 9, 14, 6, '#f5efdc'); P.rect(15, 10, 12, 1, '#b8b0a0'); P.rect(15, 12, 9, 1, '#b8b0a0');   // the blotter
  P.rect(76, 8, 12, 7, '#7a2a22'); P.rect(77, 9, 10, 1, '#a0412f'); P.rect(78, 11, 8, 1, BRASS[0]);   // the ledger
  P.rect(96, 9, 6, 6, BRASS[0]); P.rect(97, 8, 4, 1, BRASS[1]); P.px(99, 7, BRASS[2]);   // the bell
  P.rect(32, 2, 8, 6, '#2f5e46'); P.rect(33, 1, 6, 1, '#3a7054'); P.rect(35, 8, 2, 6, IRON[0]); P.rect(33, 4, 6, 2, '#e8f0d8');   // the desk lamp, lit
}, 'own');
const coatStand = () => sprite('pcCoat', 12, 36, P => { P.rect(5, 0, 2, 36, WOOD[2]); P.rect(2, 33, 8, 3, WOOD[0]); P.rect(1, 2, 10, 1, WOOD[2]); P.rect(3, 4, 7, 16, '#1f2f5a'); P.rect(3, 4, 7, 1, '#2f4a8a'); P.rect(6, 6, 1, 12, '#14203f'); P.px(8, 8, '#c4bfb2'); P.px(8, 12, '#c4bfb2'); P.rect(0, 0, 5, 2, '#1f2f5a'); P.rect(0, 2, 6, 1, '#14203f'); }, 'own');
const cabinet = () => sprite('pcCabinet', 18, 34, P => { P.rect(0, 0, 18, 34, '#5c6273'); P.rect(0, 0, 18, 1, '#8b93a6'); P.rect(0, 33, 18, 1, '#3a3a40'); P.rect(0, 1, 1, 33, '#6a7284'); for (let y = 3; y < 32; y += 10) { P.rect(2, y, 14, 8, '#6a7284'); P.rect(2, y, 14, 1, '#8b93a6'); P.rect(7, y + 3, 4, 2, '#c4bfb2'); P.rect(3, y + 1, 5, 1, '#f5efdc'); } }, 'own');
const sideTable = () => sprite('pcSideTable', 20, 16, P => { P.rect(0, 4, 20, 3, WOOD[3]); P.rect(0, 4, 20, 1, '#a06a36'); P.rect(1, 7, 2, 9, WOOD[2]); P.rect(17, 7, 2, 9, WOOD[2]); P.rect(6, 0, 7, 5, '#8b93a6'); P.rect(7, 0, 5, 1, '#c4bfb2'); P.px(13, 2, '#8b93a6'); P.px(5, 1, '#8b93a6'); P.rect(8, 2, 3, 1, '#5c6273'); }, 'own');   // a kettle on it
const radiator = () => sprite('pcRadiator', 28, 14, P => { P.rect(0, 0, 28, 14, '#c4bfb2'); for (let x = 1; x < 28; x += 3) P.rect(x, 1, 1, 12, '#a9a398'); P.rect(0, 0, 28, 1, '#dad5c4'); P.rect(0, 13, 28, 1, '#8a8478'); P.rect(2, 13, 2, 1, '#5c6273'); P.rect(24, 13, 2, 1, '#5c6273'); }, 'own');
const mat = () => sprite('pcMat', 24, 10, P => { P.rect(0, 0, 24, 10, '#7a4e24'); P.rect(1, 1, 22, 8, '#a06a36'); for (let y = 2; y < 9; y += 2) P.rect(2, y, 20, 1, '#8c5a2b'); }, 'own');
const frontDoor = () => sprite('pcFrontDoor', 26, 16, P => { P.rect(0, 0, 26, 16, WOOD[2]); for (const x of [1, 14]) { P.rect(x, 1, 11, 15, WOOD[1]); P.rect(x + 2, 3, 7, 5, '#9cc7e8'); P.rect(x + 2, 3, 7, 2, '#bcd9ee'); P.rect(x + 2, 10, 7, 4, WOOD[0]); } P.px(11, 10, BRASS[0]); P.px(14, 10, BRASS[0]); }, 'own');
// ---------- the cells ----------
// the bars: a wall of them two tiles tall standing on the corridor's edge; a top and a bottom rail; posts every four pixels, each with a lit edge
const barWall = (w, gapX = -1, gapW = 0) => sprite(`pcBarWall${w}${gapX}`, w, 34, P => { const inGap = x => gapX >= 0 && x >= gapX && x < gapX + gapW; for (let x = 1; x < w; x += 4) { if (inGap(x)) continue; P.rect(x, 0, 2, 32, IRON[0]); P.rect(x, 0, 1, 32, IRON[1]); } for (const [y, hh] of [[1, 2], [29, 2]]) { for (let x = 0; x < w; x++) if (!inGap(x)) { P.rect(x, y, 1, hh, IRON[0]); P.px(x, y, IRON[1]); } } for (let x = 0; x < w; x++) if (!inGap(x)) P.rect(x, 32, 1, 2, 'rgba(0,0,0,0.25)'); });
const barDoor = open => sprite(`pcBarDoor${open}`, 18, 34, P => { if (open) { P.rect(0, 0, 3, 32, IRON[0]); P.rect(0, 0, 1, 32, IRON[1]); P.rect(0, 15, 3, 3, BRASS[0]); return; } P.rect(0, 0, 18, 32, 'rgba(0,0,0,0)'); P.rect(0, 0, 2, 32, IRON[0]); P.rect(16, 0, 2, 32, IRON[0]); for (let x = 4; x < 16; x += 4) { P.rect(x, 2, 2, 28, IRON[0]); P.rect(x, 2, 1, 28, IRON[1]); } P.rect(0, 0, 18, 2, IRON[0]); P.rect(0, 30, 18, 2, IRON[0]); P.rect(0, 15, 18, 2, IRON[0]); P.rect(13, 13, 4, 6, BRASS[0]); P.px(14, 15, IRON[2]); P.rect(0, 4, 2, 3, BRASS[2]); P.rect(0, 25, 2, 3, BRASS[2]); P.rect(0, 32, 18, 2, 'rgba(0,0,0,0.25)'); });
const bunk = () => sprite('pcBunk', 56, 28, P => {
  for (const x of [1, 4, 7]) P.rect(x, 0, 2, 16, IRON[0]); P.rect(0, 2, 10, 2, IRON[0]); P.rect(0, 9, 10, 1, IRON[0]); P.rect(1, 0, 1, 16, IRON[1]); P.rect(52, 6, 2, 10, IRON[0]); P.rect(53, 6, 1, 10, IRON[1]);   // the headboard's rails and the foot post
  P.rect(2, 12, 52, 9, '#e9e2cf'); P.rect(2, 12, 52, 1, '#f6f1e4'); for (let y = 14; y < 21; y += 3) P.rect(2, y, 52, 1, '#c9d4e0'); P.rect(2, 20, 52, 1, '#b8ae98');   // the mattress, striped ticking
  P.rect(4, 9, 14, 6, '#f8f4ea'); P.rect(5, 10, 12, 1, '#ffffff'); P.rect(4, 14, 14, 1, '#d8d0bd');   // the pillow
  P.rect(36, 10, 16, 8, '#6a7284'); P.rect(36, 10, 16, 1, '#8b93a6'); P.rect(36, 13, 16, 1, '#5c6273'); P.rect(36, 17, 16, 1, '#4f5666');   // the blanket folded at the foot
  P.rect(0, 21, 56, 2, IRON[0]); P.rect(0, 21, 56, 1, IRON[1]); P.rect(2, 23, 2, 5, IRON[0]); P.rect(52, 23, 2, 5, IRON[0]); }, 'own');   // the iron frame
const plant = () => sprite('pcPlant', 24, 30, P => { P.rect(7, 20, 10, 10, '#a0522d'); P.rect(6, 19, 12, 3, '#b8653a'); P.rect(8, 28, 8, 2, '#7a3e20'); P.rect(9, 23, 2, 4, '#c8734a'); for (const [x0, y0, x1, y1] of [[12, 19, 12, 6], [12, 18, 4, 9], [12, 18, 20, 8], [12, 17, 2, 14], [12, 17, 22, 13], [12, 16, 7, 3], [12, 16, 17, 2]]) P.line(x0, y0, x1, y1, '#3f7a3a'); for (const [x, y] of [[12, 6], [4, 9], [20, 8], [2, 14], [22, 13], [7, 3], [17, 2]]) { P.px(x, y, '#63a553'); P.px(x - 1, y + 1, '#4c8f48'); P.px(x + 1, y + 1, '#4c8f48'); } }, 'own');   // whole inside its frame, nothing clipped
const bucket = () => sprite('pcBucket', 10, 10, P => { P.rect(1, 2, 8, 8, '#8b93a6'); P.rect(0, 2, 10, 1, '#c4bfb2'); P.rect(2, 3, 6, 1, '#3f5f8a'); P.rect(1, 9, 8, 1, '#5c6273'); P.rect(4, 0, 1, 2, '#5c6273'); P.rect(5, 0, 1, 2, '#5c6273'); }, 'own');
const tinCup = () => sprite('pcCup', 6, 5, P => { P.rect(0, 0, 5, 5, '#c4bfb2'); P.rect(0, 0, 5, 1, '#dad5c4'); P.px(5, 2, '#a9a398'); P.rect(1, 1, 3, 1, '#8b93a6'); }, 'own');
// the officer: the farmer figure in uniform, a cap with a badge, a dark tunic with silver buttons
const copSprite = (look, dir, frame, pose) => { const L = lookPalette(look); return figureSprite({ ...L, hat: '#1f2f5a', hatDark: '#14203f', band: '#f0c040', hatStyle: 'cap', shirt: '#2f4a8a', shirtDark: '#1f3560', knit: null, bib: '#1f2f5a', bibDark: '#14203f', strap: '#c4bfb2', boots: '#1a1a20', bootsDark: '#0e0e14' }, `cop${look}`, dir, frame, pose); };
export const POLICE_SHEET = { wall0: () => wallTile(0, 0), wall1: () => wallTile(1, 0), sideWall: () => sideWall(0), lintel, officeWindow, cellWindow, noticeBoard, clockFace, roster, keyCabinet: () => keyCabinet(1), lampWall: () => lampWall(1), tally, frontDesk, coatStand, cabinet, sideTable, radiator, mat, frontDoor, barWall: () => barWall(80), barDoor: () => barDoor(0), barDoorOpen: () => barDoor(1), bunk, plant, bucket, tinCup, cop: () => copSprite(0, 'down', 0, 'idle') };
// ---------- the map (tiles) and the beats ----------
export const ROOM = { W: 36, H: 10, partX: 17.5, doorway: [5.6, 8.4], deskX: 4, deskW: 7, cells: [[19, 24], [24.5, 29.5], [30, 35]], doorCell: 1, barsY: 6, bunkY: 2.3, keysX: 12.9 };   // 688: ten rows, the corridor three; the partition's opening a door's size
const P = { door: [2.6, 8.7], counter: [7.5, 5.6], behind: [7.5, 3.5], deskEnd: [11.6, 5.6], deskEndIn: [11.6, 3.5], keys: [12.9, 3.5], corr: [7.5, 7.2], cellDoor: [27, 7.2], cellIn: [27, 5.3], bunk: [27, 3.9], copWait: [25.4, 7.3] };
function along(path, k) { let L = 0; const segs = []; for (let i = 1; i < path.length; i++) { const d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); segs.push(d); L += d; } let s = Math.max(0, Math.min(1, k)) * L;
  for (let i = 1; i < path.length; i++) { const d = segs[i - 1]; if (s <= d || i === path.length - 1) { const f = d ? Math.min(1, s / d) : 1, a = path[i - 1], b = path[i], dx = b[0] - a[0], dy = b[1] - a[1]; return { x: a[0] + dx * f, y: a[1] + dy * f, dir: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'), moving: k > 0 && k < 1 }; } s -= d; } return { x: path[0][0], y: path[0][1], dir: 'down', moving: false }; }
const len = path => { let L = 0; for (let i = 1; i < path.length; i++) L += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); return L; };
const SPEED = 5;   // tiles a second
export function jailPose(J) {
  const ph = J.phase, t = J.t || 0, walk = (path, t0 = 0, dur = null) => along(path, (t - t0) / (dur || len(path) / SPEED));
  const inYou = [P.door, [P.door[0], P.counter[1] + 1.2], P.counter], inCop = [[P.door[0] + 0.9, P.door[1]], [P.deskEnd[0], P.deskEnd[1]], P.deskEndIn, P.behind];
  const toCell = [P.counter, P.corr, P.cellDoor, P.cellIn, P.bunk], copToCell = [P.behind, P.keys, P.deskEndIn, P.deskEnd, [P.deskEnd[0], P.corr[1]], P.copWait];
  const back = [...toCell].reverse(), copBack = [P.copWait, [P.deskEnd[0], P.corr[1]], P.deskEnd, P.deskEndIn, P.keys, P.behind], out = [P.counter, [P.door[0], P.counter[1] + 1.2], P.door];
  const still = (p, dir) => ({ x: p[0], y: p[1], dir, moving: false });
  let you, cop, door = 'shut', card = null, keys = 1;
  if (ph === 'book') { you = walk(inYou, 0.2); if (!you.moving && t > 0.2) you = still(P.counter, 'up'); cop = walk(inCop, 0.2); if (!cop.moving && t > 0.2) cop = still(P.behind, 'down'); card = t > 1.8 ? 'charge' : null; }
  else if (ph === 'tocell') { const k = t / (len(toCell) / SPEED); you = along(toCell, k); if (k >= 1) you = { ...still(P.bunk, 'down'), sitting: true }; cop = walk(copToCell); if (!cop.moving && t > 0.1) cop = still(P.copWait, 'right'); keys = cop.x > P.keys[0] - 0.3 && cop.x < P.keys[0] + 0.3 && cop.y < 4 ? 1 : 0; door = k >= 1 || you.x < P.cellDoor[0] - 1 ? 'shut' : 'open'; }
  else if (ph === 'cell' || ph === 'wait' || ph === 'night') { you = { ...still(P.bunk, 'down'), sitting: true, lying: ph === 'night' }; cop = still(P.behind, 'down'); door = 'shut'; card = ph === 'cell' ? 'clock' : ph === 'wait' ? 'wait' : null; }
  else if (ph === 'back') { const t1 = 0.3; cop = t < t1 ? still(P.copWait, 'right') : walk(copBack, t1); if (!cop.moving && t > t1 + 0.1) cop = still(P.behind, 'down'); keys = cop.moving ? 0 : 1; you = t < t1 ? { ...still(P.bunk, 'down'), sitting: true } : walk(back, t1); if (!you.moving && t > t1 + 0.1) you = still(P.counter, 'up'); door = t >= t1 && you.y < 6.9 && you.x > P.cellDoor[0] - 1 ? 'open' : 'shut'; }   // 689: shut again once you are through
  else if (ph === 'desk') { you = still(P.counter, 'up'); cop = still(P.behind, 'down'); }
  else if (ph === 'out') { you = walk(out, 0, 1.8); if (t > 1.8) you = still(P.door, 'down'); cop = still(P.behind, 'down'); }
  else if (ph === 'morning') { const t1 = 0.4; cop = t < 1.2 ? still(P.copWait, 'right') : walk(copBack, 1.2); if (!cop.moving && t > 1.3) cop = still(P.behind, 'down'); keys = cop.moving ? 0 : 1; const yp = [P.bunk, P.cellIn, P.cellDoor, P.corr, [P.door[0], P.counter[1] + 1.2], P.door]; you = t < t1 ? { ...still(P.bunk, 'down'), sitting: true } : walk(yp, t1); if (!you.moving && t > t1 + 0.1) you = still(P.door, 'down'); door = t >= t1 && you.y < 6.9 && you.x > P.cellDoor[0] - 1 ? 'open' : 'shut'; card = 'morning'; }
  else { you = still(P.counter, 'up'); cop = still(P.behind, 'down'); }
  return { you, cop, door, card, keys };
}
function panel(ctx, x, y, w, h, u) { const R = (a, b, c, d, e) => { ctx.fillStyle = e; ctx.fillRect(Math.round(a), Math.round(b), Math.round(c), Math.round(d)); }; R(x + 2 * u, y + 2 * u, w, h, 'rgba(0,0,0,0.25)'); R(x - 2 * u, y - 2 * u, w + 4 * u, h + 4 * u, '#3b2314'); R(x - u, y - u, w + 2 * u, h + 2 * u, '#8c5a2b'); R(x, y, w, h, '#3b2314'); R(x + u, y + u, w - 2 * u, h - 2 * u, '#f5e6c3'); }
const label = (ctx, s, cx, y, sc, col = '#3b2314') => drawText(ctx, s, Math.round(cx - textWidth(s, sc) / 2), y, col, sc, null);
// J: the jail state; now: ms; look: your farmer's look; info: { hours, why, bail, line, dark, fadeIn }
export function drawPolice(ctx, vw, vh, J, now, look, info = {}) {
  const u = Math.max(2, Math.round(vw / 330)), T = 16 * u, sc = Math.max(1, Math.round(u / 2)), pose = jailPose(J), { W, H } = ROOM, oy = Math.max(0, Math.round((vh - H * T) / 2) - 2 * u);
  const viewW = vw / T, camX = Math.max(0, Math.min(W - viewW, (pose.you?.x ?? 7) - viewW / 2));
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); };
  const sx = x => Math.round((x - camX) * T), sy = y => oy + Math.round(y * T), img = (im, x, y, k = u) => ctx.drawImage(im, Math.round(x), Math.round(y), im.width * k, im.height * k);
  ctx.imageSmoothingEnabled = false; R(0, 0, vw, vh, '#0d0e16');
  const x0 = Math.max(0, Math.floor(camX)), x1 = Math.min(W, Math.ceil(camX + viewW) + 1);
  // the room: the wall's two rows, the floor, the front edge; the side walls; the partition with its doorway and lintel
  for (let y = 0; y < H; y++) for (let x = x0; x < x1; x++) img(y < 2 && x > 0 && x < W - 1 ? wallTile(y, x) : y === H - 1 ? hallEdgeTile(x + y) : x === 0 || x === W - 1 ? sideWall(y) : hallFloorTile(x, y), sx(x), sy(y));
  for (let y = 0; y < H - 1; y++) { if (y >= ROOM.doorway[0] - 0.4 && y < ROOM.doorway[1]) continue; img(y < 2 ? wallTile(y, 1) : sideWall(y), sx(ROOM.partX) - 8 * u, sy(y)); } R(sx(ROOM.partX) - 8 * u, sy(ROOM.doorway[0] - 0.4), T, 0.4 * T, '#9a8f74'); img(lintel(), sx(ROOM.partX) - 9 * u, sy(ROOM.doorway[0]) - 8 * u);   // the wall, a door's opening in it under a lintel
  for (const [c0] of ROOM.cells) for (let y = 0; y < ROOM.barsY; y++) img(sideWall(y), sx(c0) - 8 * u, sy(y));   // 689: a stone wall at each cell's left, standing out of the back wall, as deep as the cell
  // on the wall: the office window with the radiator under it, the notice board, the clock, the roster, the key cabinet, the lamp, the cells' windows, the tally
  img(officeWindow(), sx(1.4), sy(0.1)); img(radiator(), sx(1.3), sy(1.95)); img(noticeBoard(), sx(3.6), sy(0.15)); img(clockFace(), sx(7.6), sy(0.2)); img(lampWall(info.dark > 0.2 ? 1 : 0), sx(9.2), sy(0.1)); img(roster(), sx(11.5), sy(0.25)); img(keyCabinet(pose.keys), sx(ROOM.keysX), sy(0.35));
  { const im = clockFace(), cx = sx(7.6) + 6 * u, cy = sy(0.2) + 6 * u, h = info.hours ?? 12, ah = ((h % 12) / 12) * Math.PI * 2 - Math.PI / 2, am = (h % 1) * Math.PI * 2 - Math.PI / 2; void im; for (let k = 0; k <= 2; k++) R(cx + Math.cos(ah) * k * u - u / 2, cy + Math.sin(ah) * k * u - u / 2, u, u, '#3b2314'); for (let k = 0; k <= 3; k++) R(cx + Math.cos(am) * k * u - u / 2, cy + Math.sin(am) * k * u - u / 2, u, u, '#3b2314'); }
  for (const [i, [c0, c1]] of ROOM.cells.entries()) { img(cellWindow(), sx((c0 + c1) / 2) - 8 * u, sy(0.15)); if (i === ROOM.doorCell) img(tally(), sx(c0) + 6 * u, sy(1.25)); }
  // the day's light from the windows on the floor
  if (!info.dark) { const shaft = (x, y, w, h, a) => { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(255,245,210,${a})`); g.addColorStop(1, 'rgba(255,245,210,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }; shaft(sx(1.2), sy(2), 2.2 * T, 2.2 * T, 0.18); for (const [c0, c1] of ROOM.cells) shaft(sx((c0 + c1) / 2) - 1.2 * T, sy(2), 2.4 * T, 2.2 * T, 0.16); }
  // everything on the floor in one list, drawn by its foot line
  const L = []; const put = (y, fn) => L.push({ y, fn });
  put(2.5, () => img(coatStand(), sx(10.3), sy(0.35))); put(3.0, () => img(cabinet(), sx(14.9), sy(0.9))); put(2.9, () => img(sideTable(), sx(13.3), sy(1.95))); put(2.95, () => img(plant(), sx(16.1), sy(2.95) - 30 * u));
  put(5.3, () => img(frontDesk(), sx(ROOM.deskX), sy(2.6)));
  put(7.4, () => img(hallBenchSprite(), sx(1.3), sy(6.7))); put(H - 0.1, () => { img(frontDoor(), sx(P.door[0]) - 13 * u, sy(H - 1) - 2 * u); }); put(H - 1.3, () => img(mat(), sx(P.door[0]) - 12 * u, sy(H - 2.25)));
  for (const [c0, c1] of ROOM.cells) { const cx = (c0 + c1) / 2; put(ROOM.bunkY + 1.5, () => img(bunk(), sx(cx) - 28 * u, sy(ROOM.bunkY))); put(5.1, () => img(bucket(), sx(c1) - 20 * u, sy(4.5))); put(4.2, () => img(tinCup(), sx(cx) + 20 * u, sy(3.9))); }
  for (const [c0, c1] of ROOM.cells) put(ROOM.barsY, () => { const w = Math.round((c1 - c0 - 0.5) * 16), dx = Math.round(w / 2) - 9; img(barWall(w, dx, 18), sx(c0 + 0.5), sy(ROOM.barsY) - 32 * u); });   // 689: the bars fill the span between the walls
  // the people: standing and walking as the farm draws them; sitting on the bunk's edge, legs in front of the frame; asleep under the blanket
  const person = (p, cop) => { if (!p) return; const dir = p.dir || 'down', frame = p.moving ? Math.floor(now / 140) % 4 : 0, im = cop ? copSprite((look + 3) % 8, dir, frame, p.moving ? 'walk' : 'idle') : farmerSprite(look, dir, frame, p.moving ? 'walk' : 'idle'), x = sx(p.x) - 8 * u;
    if (p.lying) { const ly = farmerRest(look, 'lie', 'left'), bx = sx(p.x) - 28 * u, by = sy(ROOM.bunkY); img(ly, bx + 6 * u, by + 3 * u); R(bx + 18 * u, by + 10 * u, 34 * u, 8 * u, '#6a7284'); R(bx + 18 * u, by + 10 * u, 34 * u, u, '#8b93a6'); R(bx + 18 * u, by + 13 * u, 34 * u, u, '#5c6273'); const z = Math.floor(now / 500) % 3; drawText(ctx, 'z', bx + 14 * u + z * 3 * u, by - (4 + z * 4) * u, '#dfe9f2', sc, null); return; }   // 689: the farm's lying pose, head on the pillow, the blanket pulled over
    if (p.sitting) { const st = farmerRest(look, 'sit', 'down'); img(st, x, sy(ROOM.bunkY) + 14 * u - PLAYER_H * u); return; }   // 689: the farm's sitting pose, on the bed's edge
    const y = sy(p.y) - PLAYER_H * u; R(x + 3 * u, sy(p.y) - 2 * u, 10 * u, 3 * u, 'rgba(20,15,10,0.25)'); img(im, x, y); };
  for (const [p, c] of [[pose.you, false], [pose.cop, true]]) if (p) put(p.lying ? ROOM.bunkY + 1.45 : p.sitting ? ROOM.bunkY + 1.5 : p.y, () => person(p, c));
  // the cell doors stand in front of whoever is inside and behind whoever is in the corridor
  for (const [i, [c0, c1]] of ROOM.cells.entries()) { const w = Math.round((c1 - c0 - 0.5) * 16), dx = Math.round(w / 2) - 9; put(ROOM.barsY + 0.02, () => img(barDoor(i === ROOM.doorCell && pose.door === 'open' ? 1 : 0), sx(c0 + 0.5) + dx * u, sy(ROOM.barsY) - 32 * u)); }
  L.sort((a, b) => a.y - b.y); for (const e of L) e.fn();
  // the night: the dark; the office lamp's glow; each window's moonlight slanting onto its cell's floor; the cells darkest
  if (info.dark) { R(0, 0, vw, vh, `rgba(8,10,38,${info.dark.toFixed(2)})`); R(sx(ROOM.partX), 0, vw, vh, `rgba(4,6,24,${(info.dark * 0.35).toFixed(2)})`);
    { const x = sx(9.2) + 6 * u, y = sy(0.4); const g = ctx.createRadialGradient(x, y, 0, x, y, 3.2 * T); g.addColorStop(0, `rgba(255,225,150,${(info.dark * 0.55).toFixed(2)})`); g.addColorStop(1, 'rgba(255,225,150,0)'); ctx.fillStyle = g; ctx.fillRect(x - 3.2 * T, y - 3.2 * T, 6.4 * T, 6.4 * T); }
    for (const [c0, c1] of ROOM.cells) { const cx = sx((c0 + c1) / 2); ctx.save(); ctx.beginPath(); ctx.moveTo(cx - 8 * u, sy(1)); ctx.lineTo(cx + 8 * u, sy(1)); ctx.lineTo(cx + 22 * u, sy(5.6)); ctx.lineTo(cx - 10 * u, sy(5.6)); ctx.closePath(); const g = ctx.createLinearGradient(0, sy(1), 0, sy(5.6)); g.addColorStop(0, `rgba(190,205,255,${(info.dark * 0.3).toFixed(2)})`); g.addColorStop(1, 'rgba(190,205,255,0.02)'); ctx.fillStyle = g; ctx.fill(); ctx.restore(); } }
  if (info.fadeIn > 0) R(0, 0, vw, vh, `rgba(0,0,0,${info.fadeIn.toFixed(2)})`);
  // the words on one line along the bottom, as the station has its status
  const card = pose.card, hrs = info.hours ?? 12, hh = Math.floor(((hrs % 24) + 24) % 24), mm = Math.floor((hrs % 1) * 60 / 10) * 10, clock = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const line = card === 'charge' ? `CHARGED: ${(info.why || '').toUpperCase()} · BAIL $${(info.bail || 0).toLocaleString('en-US')} · TWO HOURS IN THE CELLS` : card === 'clock' ? `IN THE CELLS · ${clock} · ${(info.why || '').toUpperCase()}` : card === 'wait' ? `WAITING FOR MORNING · ${clock} · THE NIGHT PASSES WHEN THE OTHERS GO TO BED` : card === 'morning' ? `MORNING: FREE TO GO${info.line ? ' · ' + info.line : ''}` : null;
  if (line) { const w = textWidth(line, sc) + 10 * u, h = 5 * sc + 4 * u, px = Math.round(vw / 2 - w / 2), py = vh - h - 4 * u; panel(ctx, px, py, w, h, u); label(ctx, line, vw / 2, py + 2 * u, sc, card === 'charge' || card === 'morning' ? '#c62828' : '#3b2314'); }
}

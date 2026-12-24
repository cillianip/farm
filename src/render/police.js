// Build 375: the police station after an arrest. Build 685 (FREIGHT-ART.md section E, corrected): drawn as the exchange hall
// is, in the game's own front-profile camera: the back wall in rows of wall tiles with the yard door, the notice board, the
// clock and the calendar hung on it; a tiled floor; the counter with its front face and the officer behind it; the desk and
// the cabinet; a partition with a doorway; then the cells: three along the wall, a barred window and a bench in each, the
// bars full height in front, a door in the middle one that swings. One wide room, the view scrolling with you. The cutscene
// runs by J.phase and J.t (seconds into the phase): book, tocell, cell, back, desk (the bail panel over it), out; or night
// and morning; wait (co-op). jailPose gives the two figures' places, the door and the card; drawPolice draws it all.
import { pixelDrawer, makeCanvas, ownOutline } from './palette.js';
import { drawText, textWidth } from './font.js';
import { farmerSprite, PLAYER_H, LOOK_COUNT } from './sprites.js';
import { hallFloorTile, hallEdgeTile } from './hall.js';
const cache = new Map();
function sprite(key, w, h, draw, outline = null) {
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); if (outline === 'own') ownOutline(ctx, w, h); cache.set(key, c); return c;
}
// ---------- the wall and what hangs on it ----------
const wallTile = (row, v) => sprite(`pcWall${row}${v % 2}`, 16, 16, P => { if (row === 0) { P.rect(0, 0, 16, 16, '#cfc9b6'); P.rect(0, 0, 16, 1, '#dad5c4'); P.px(v % 2 ? 4 : 11, 6, '#c4beab'); P.px(v % 2 ? 12 : 3, 12, '#c4beab'); } else { P.rect(0, 0, 16, 16, '#3f5f8a'); P.rect(0, 0, 16, 2, '#cfc9b6'); P.rect(0, 2, 16, 1, '#2f4a6e'); for (let y = 4; y < 16; y += 4) P.rect(0, y, 16, 1, '#35537a'); P.rect(v % 2 ? 8 : 0, 4, 1, 12, '#35537a'); P.rect(0, 15, 16, 1, '#24120a'); } });   // plaster above, blue tiles below
const panes = (P, x, y, w, h, bars) => { P.rect(x, y, w, h, '#3a3a40'); P.rect(x + 1, y + 1, w - 2, h - 2, '#9cc7e8'); P.rect(x + 1, y + 1, w - 2, Math.floor(h / 3), '#bcd9ee'); P.rect(x + Math.floor(w / 2), y + 1, 1, h - 2, '#3a3a40'); P.rect(x + 1, y + Math.floor(h / 2), w - 2, 1, '#3a3a40'); if (bars) for (let k = x + 3; k < x + w - 2; k += 4) P.rect(k, y + 1, 1, h - 2, '#2a2a30'); };   // 686: the one window drawing, the door's panes and the cells' alike
const yardDoor = () => sprite('pcYardDoor', 20, 32, P => { P.rect(0, 0, 20, 32, '#5a3a20'); P.rect(1, 1, 18, 30, '#8c5a2b'); panes(P, 3, 3, 14, 11, false); P.rect(3, 16, 14, 12, '#7a4e24'); P.rect(4, 17, 12, 1, '#a06a36'); P.rect(15, 20, 2, 2, '#c9a227'); }, 'own');
const noticeBoard = () => sprite('pcBoard', 52, 26, (P, ctx) => { P.rect(0, 0, 52, 26, '#6b4a2a'); P.rect(2, 2, 48, 22, '#d9b98a'); P.rect(4, 4, 12, 9, '#f5e6c3'); P.rect(18, 6, 12, 9, '#ffffff'); P.rect(32, 4, 17, 9, '#f0d070'); P.rect(6, 15, 14, 7, '#ffffff'); P.px(9, 4, '#c0392b'); P.px(23, 6, '#c0392b'); P.px(37, 4, '#c0392b'); P.px(12, 15, '#c0392b'); drawText(ctx, 'WANTED', 5, 6, '#3b2314', 1, null); drawText(ctx, 'SLOW', 34, 6, '#3b2314', 1, null); }, 'own');
const clockFace = () => sprite('pcClock', 22, 22, P => { P.disc(11, 11, 10, '#3b2314'); P.disc(11, 11, 9, '#f5e6c3'); for (const [x, y] of [[11, 3], [19, 11], [11, 19], [3, 11]]) P.px(x, y, '#3b2314'); }, 'own');
const calendar = () => sprite('pcCal', 14, 18, (P, ctx) => { P.rect(0, 0, 14, 18, '#ffffff'); P.rect(0, 0, 14, 4, '#c0392b'); P.rect(1, 6, 12, 1, '#b8b0a0'); P.rect(1, 9, 12, 1, '#b8b0a0'); P.rect(1, 12, 12, 1, '#b8b0a0'); P.px(6, 0, '#5a3a20'); }, 'own');
const policeSign = () => sprite('pcSign', 48, 10, (P, ctx) => { P.rect(0, 0, 48, 10, '#1f2f5a'); P.rect(1, 1, 46, 8, '#2f4a8a'); drawText(ctx, 'POLICE', 24 - textWidth('POLICE', 1) / 2, 2, '#ffffff', 1, null); }, 'own');
const cellWindow = () => sprite('pcWindow', 16, 13, P => { panes(P, 0, 0, 16, 13, true); }, 'own');
const lampWall = lit => sprite(`pcLamp${lit}`, 10, 8, P => { P.rect(4, 5, 2, 3, '#2a2a30'); P.rect(2, 1, 6, 4, lit ? '#ffe9a0' : '#9c9ca6'); P.rect(1, 4, 8, 1, '#2a2a30'); if (lit) P.px(5, 2, '#ffffff'); }, 'own');
// ---------- the furniture, with their fronts ----------
const counter = () => sprite('pcCounter', 96, 28, P => { P.rect(0, 0, 96, 6, '#b07a3e'); P.rect(0, 0, 96, 1, '#d2a060'); P.rect(0, 6, 96, 22, '#8c5a2b'); for (let x = 2; x < 96; x += 16) { P.rect(x, 9, 12, 16, '#7a4e24'); P.rect(x + 1, 10, 10, 1, '#a06a36'); } P.rect(0, 27, 96, 1, '#5a3a20'); P.rect(60, 1, 10, 4, '#f5f0e0'); P.rect(72, 1, 5, 4, '#3f5f8a'); P.rect(84, 1, 6, 4, '#c9a227'); P.rect(85, 0, 4, 1, '#e6c23a'); }, 'own');   // the top, the panelled front, papers, a stamp, a bell
const flap = up => sprite(`pcFlap${up}`, 14, 28, P => { if (up) { P.rect(2, 0, 10, 6, '#b07a3e'); P.rect(2, 0, 10, 1, '#d2a060'); P.rect(6, 6, 2, 22, '#5a3a20'); } else { P.rect(0, 0, 14, 6, '#b07a3e'); P.rect(0, 0, 14, 1, '#d2a060'); P.rect(0, 6, 14, 22, '#8c5a2b'); P.rect(0, 27, 14, 1, '#5a3a20'); } }, 'own');
const deskFront = () => sprite('pcDeskF', 44, 30, P => { P.rect(24, 0, 14, 7, '#2a2a30'); P.rect(25, 1, 12, 2, '#5c6273'); for (let k = 0; k < 4; k++) P.px(26 + k * 3, 4, '#c4bfb2'); P.rect(27, 0, 8, 1, '#f5f0e0'); P.rect(0, 7, 44, 5, '#b07a3e'); P.rect(0, 7, 44, 1, '#d2a060'); P.rect(0, 12, 44, 18, '#8c5a2b'); P.rect(3, 15, 10, 13, '#7a4e24'); P.rect(31, 15, 10, 13, '#7a4e24'); P.rect(16, 15, 12, 15, '#2a1a10'); P.rect(4, 19, 8, 1, '#a06a36'); P.rect(32, 19, 8, 1, '#a06a36'); P.rect(6, 8, 12, 3, '#f5f0e0'); }, 'own');   // 686: a typewriter standing on it, papers, the knee hole
const cabinet = () => sprite('pcCabinet', 18, 34, P => { P.rect(0, 0, 18, 34, '#5c6273'); P.rect(0, 0, 18, 1, '#8b93a6'); P.rect(0, 33, 18, 1, '#3a3a40'); for (let y = 3; y < 32; y += 10) { P.rect(2, y, 14, 8, '#6a7284'); P.rect(2, y, 14, 1, '#8b93a6'); P.rect(7, y + 3, 4, 2, '#c4bfb2'); } }, 'own');
const chair = () => sprite('pcChair', 14, 18, P => { P.rect(2, 0, 10, 10, '#6b4a2a'); P.rect(3, 1, 8, 8, '#8c5a2b'); P.rect(1, 10, 12, 4, '#6b4a2a'); P.rect(1, 14, 2, 4, '#4a3018'); P.rect(11, 14, 2, 4, '#4a3018'); }, 'own');
const bench = () => sprite('pcBench', 48, 14, P => { P.rect(0, 0, 48, 5, '#8c5a2b'); P.rect(0, 0, 48, 1, '#b07a3e'); P.rect(0, 5, 48, 2, '#6b4a2a'); P.rect(3, 7, 4, 7, '#5a3a20'); P.rect(41, 7, 4, 7, '#5a3a20'); }, 'own');
const bucket = () => sprite('pcBucket', 10, 10, P => { P.rect(1, 2, 8, 8, '#8b93a6'); P.rect(0, 2, 10, 1, '#c4bfb2'); P.rect(2, 3, 6, 1, '#3f5f8a'); P.rect(1, 9, 8, 1, '#5c6273'); P.rect(4, 0, 1, 2, '#5c6273'); P.rect(5, 0, 1, 2, '#5c6273'); }, 'own');
const partition = v => sprite(`pcPartition${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#7d735e'); P.rect(0, 0, 2, 16, '#91876f'); P.rect(14, 0, 2, 16, '#5e5646'); for (let y = v % 2 ? 4 : 0; y < 16; y += 8) P.rect(2, y, 12, 1, '#6a614e'); });   // 686: a stone wall a tile thick between the office and the cells, with its lit left face
const lintel = () => sprite('pcLintel', 16, 6, P => { P.rect(0, 0, 16, 6, '#5a3a20'); P.rect(0, 0, 16, 1, '#8c5a2b'); P.rect(1, 5, 14, 1, '#3a2010'); }, 'own');
// the bars: a panel the full height from the ceiling to the corridor's floor, a gap where the door goes; the door, shut or swung open
const barsPanel = (w, gapX, gapW) => sprite(`pcBars${w}${gapX}${gapW}`, w, 96, P => { for (let x = 1; x < w; x += 5) { if (gapX >= 0 && x >= gapX && x < gapX + gapW) continue; P.rect(x, 0, 2, 96, '#2a2a30'); P.rect(x, 0, 1, 96, '#55576a'); } P.rect(0, 2, w, 2, '#2a2a30'); P.rect(0, 90, w, 2, '#2a2a30'); if (gapX >= 0) { P.rect(0, 2, gapX, 1, '#55576a'); P.rect(gapX + gapW, 2, w - gapX - gapW, 1, '#55576a'); } });
const cellDoor = open => sprite(`pcCellDoor${open}`, 20, 96, P => { if (open) { P.rect(0, 0, 4, 96, '#2a2a30'); P.rect(0, 0, 1, 96, '#55576a'); P.rect(1, 40, 2, 6, '#c9a227'); } else { for (let x = 1; x < 20; x += 5) { P.rect(x, 0, 2, 96, '#2a2a30'); P.rect(x, 0, 1, 96, '#55576a'); } P.rect(0, 2, 20, 2, '#2a2a30'); P.rect(0, 46, 20, 2, '#2a2a30'); P.rect(0, 90, 20, 2, '#2a2a30'); P.rect(16, 42, 3, 6, '#c9a227'); } });
// the officer: the farmer's own sprite with a cap over the hat
const copCap = dir => sprite(`pcCap${dir}`, 16, 6, P => { P.rect(2, 2, 12, 3, '#1f2f5a'); P.rect(3, 1, 10, 1, '#1f2f5a'); P.rect(dir === 'left' ? 0 : dir === 'right' ? 10 : 1, 4, dir === 'down' || dir === 'up' ? 14 : 6, 2, '#14203f'); if (dir === 'down') P.rect(7, 2, 2, 2, '#f0c040'); });
// ---------- the map (tiles) and the beats ----------
export const ROOM = { W: 34, wallRows: 2, floorRows: 8, counterX: 4, counterW: 6, flapX: 10, deskX: 11.3, cabinetX: 14.1, partX: 15.5, cells: [[17, 22.3], [22.3, 27.6], [27.6, 33]], doorCell: 1, barsY: 6, benchY: 2.2, doorway: [4.3, 7.6] };   // 686: the doorway's rows in the partition
const P = { door: [2.6, 3.4], counter: [7, 4.7], behind: [7.3, 3.0], flap: [10.4, 4.7], flapIn: [10.4, 3.0], corr: [7, 7.3], cellDoor: [24.95, 7.3], cellIn: [24.95, 5.1], bench: [24.95, 3.5], copWait: [23.3, 7.4] };
function along(path, k) { let L = 0; const segs = []; for (let i = 1; i < path.length; i++) { const d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); segs.push(d); L += d; } let s = Math.max(0, Math.min(1, k)) * L;
  for (let i = 1; i < path.length; i++) { const d = segs[i - 1]; if (s <= d || i === path.length - 1) { const f = d ? Math.min(1, s / d) : 1, a = path[i - 1], b = path[i], dx = b[0] - a[0], dy = b[1] - a[1]; return { x: a[0] + dx * f, y: a[1] + dy * f, dir: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'), moving: k > 0 && k < 1 }; } s -= d; } return { x: path[0][0], y: path[0][1], dir: 'down', moving: false }; }
const len = path => { let L = 0; for (let i = 1; i < path.length; i++) L += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); return L; };
const SPEED = 4.5;   // tiles a second
export function jailPose(J) {
  const ph = J.phase, t = J.t || 0, walk = (path, t0 = 0, dur = null) => along(path, (t - t0) / (dur || len(path) / SPEED));
  const inYou = [P.door, [P.door[0] + 1.2, P.counter[1]], P.counter], inCop = [[P.door[0] + 0.8, P.door[1]], [P.flap[0], P.flap[1]], P.flapIn, P.behind];
  const toCell = [P.counter, P.corr, P.cellDoor, P.cellIn, P.bench], copToCell = [P.behind, P.flapIn, P.flap, [P.flap[0], P.corr[1]], P.copWait];
  const back = [...toCell].reverse(), copBack = [...copToCell].reverse(), out = [P.counter, [P.door[0] + 1.2, P.counter[1]], P.door];
  const still = (p, dir) => ({ x: p[0], y: p[1], dir, moving: false });
  let you, cop, door = 'shut', card = null;
  if (ph === 'book') { you = walk(inYou, 0.2); if (!you.moving && t > 0.2) you = still(P.counter, 'up'); cop = walk(inCop, 0.2); if (!cop.moving && t > 0.2) cop = still(P.behind, 'down'); card = t > 1.6 ? 'charge' : null; }
  else if (ph === 'tocell') { const k = t / (len(toCell) / SPEED); you = along(toCell, k); if (k >= 1) you = { ...still(P.bench, 'down'), sitting: true }; cop = walk(copToCell); if (!cop.moving && t > 0.1) cop = still(P.copWait, 'right'); door = you.y < P.cellIn[1] + 0.2 && k >= 1 ? 'shut' : 'open'; }
  else if (ph === 'cell' || ph === 'wait' || ph === 'night') { you = { ...still(P.bench, 'down'), sitting: true, lying: ph === 'night' }; cop = still(P.behind, 'down'); card = ph === 'cell' ? 'clock' : ph === 'wait' ? 'wait' : null; }
  else if (ph === 'back') { const t1 = 0.3; cop = t < t1 ? still(P.copWait, 'right') : walk(copBack, t1); if (!cop.moving && t > t1 + 0.1) cop = still(P.behind, 'down'); you = t < t1 ? { ...still(P.bench, 'down'), sitting: true } : walk(back, t1); if (!you.moving && t > t1 + 0.1) you = still(P.counter, 'up'); door = t >= t1 ? 'open' : 'shut'; }   // the officer came down while you sat
  else if (ph === 'desk') { you = still(P.counter, 'up'); cop = still(P.behind, 'down'); door = 'open'; }
  else if (ph === 'out') { you = walk(out, 0, 1.8); if (t > 1.8) you = still(P.door, 'up'); cop = still(P.behind, 'down'); door = 'open'; }
  else if (ph === 'morning') { const t1 = 0.4; cop = t < 1.2 ? still(P.copWait, 'right') : walk(copBack, 1.2); if (!cop.moving && t > 1.3) cop = still(P.behind, 'down'); const yp = [P.bench, P.cellIn, P.cellDoor, P.corr, [P.door[0] + 1.2, P.counter[1]], P.door]; you = t < t1 ? { ...still(P.bench, 'down'), sitting: true } : walk(yp, t1); if (!you.moving && t > t1 + 0.1) you = still(P.door, 'up'); door = t >= t1 ? 'open' : 'shut'; card = 'morning'; }
  else { you = still(P.counter, 'up'); cop = still(P.behind, 'down'); }
  return { you, cop, door, card };
}
function panel(ctx, x, y, w, h, u) { const R = (a, b, c, d, e) => { ctx.fillStyle = e; ctx.fillRect(Math.round(a), Math.round(b), Math.round(c), Math.round(d)); }; R(x + 2 * u, y + 2 * u, w, h, 'rgba(0,0,0,0.25)'); R(x - 2 * u, y - 2 * u, w + 4 * u, h + 4 * u, '#3b2314'); R(x - u, y - u, w + 2 * u, h + 2 * u, '#8c5a2b'); R(x, y, w, h, '#3b2314'); R(x + u, y + u, w - 2 * u, h - 2 * u, '#f5e6c3'); }
const label = (ctx, s, cx, y, sc, col = '#3b2314') => drawText(ctx, s, Math.round(cx - textWidth(s, sc) / 2), y, col, sc, null);
// J: the jail state; now: ms; look: your farmer's look; info: { hours, why, bail, line, dark, fadeIn }
export function drawPolice(ctx, vw, vh, J, now, look, info = {}) {
  const u = Math.max(2, Math.round(vw / 330)), T = 16 * u, sc = Math.max(1, Math.round(u / 2)), pose = jailPose(J), { W, wallRows } = ROOM, H = Math.max(wallRows + ROOM.floorRows + 1, Math.ceil(vh / T));   // 686: the floor runs to the view's bottom
  const viewW = vw / T, camX = Math.max(0, Math.min(W - viewW, (pose.you?.x ?? 7) - viewW / 2)), oy = 0;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); };
  const sx = x => Math.round((x - camX) * T), sy = y => oy + Math.round(y * T), img = (im, x, y, k = u) => ctx.drawImage(im, Math.round(x), Math.round(y), im.width * k, im.height * k);
  ctx.imageSmoothingEnabled = false; R(0, 0, vw, vh, '#0d0e16');
  const x0 = Math.max(0, Math.floor(camX)), x1 = Math.min(W, Math.ceil(camX + viewW) + 1);
  // the room: the wall rows, the floor, the edges; the partition's column
  for (let y = 0; y < H; y++) for (let x = x0; x < x1; x++) img(y < wallRows && x > 0 && x < W - 1 ? wallTile(y, x) : x === 0 || x === W - 1 || y === H - 1 ? hallEdgeTile(x + y) : hallFloorTile(x, y), sx(x), sy(y));
  for (let y = 0; y < H - 1; y++) { if (y < wallRows) { img(wallTile(y, 0), sx(0), sy(y)); img(wallTile(y, 1), sx(W - 1), sy(y)); } else { img(partition(y), sx(0), sy(y)); ctx.save(); ctx.translate(sx(W) , 0); ctx.scale(-1, 1); img(partition(y), 0, sy(y)); ctx.restore(); } }   // 686: the side walls: plaster above, stone below with a face
  for (let y = 0; y < H - 1; y++) { if (y >= ROOM.doorway[0] - 0.5 && y < ROOM.doorway[1]) continue; img(y < wallRows ? wallTile(y, 1) : partition(y), sx(ROOM.partX) - 8 * u, sy(y)); } img(lintel(), sx(ROOM.partX) - 8 * u, sy(ROOM.doorway[0] - 0.5) - 6 * u);   // the partition, a doorway through it with a lintel
  // on the wall: the door to the yard, the sign over it, the board, the clock with the hour, the calendar, a lamp, the cells' windows
  img(yardDoor(), sx(P.door[0]) - 10 * u, sy(0) + 0); img(policeSign(), sx(P.door[0]) - 24 * u, sy(0) + u); img(noticeBoard(), sx(4.2), sy(0.15)); img(calendar(), sx(14.3), sy(0.1)); img(lampWall(info.dark > 0.2 ? 1 : 0), sx(7.5), sy(0.05));
  { const im = clockFace(), cx = sx(9) + 11 * u, cy = sy(0.1) + 11 * u; img(im, cx - 11 * u, cy - 11 * u); const h = info.hours ?? 12, ah = ((h % 12) / 12) * Math.PI * 2 - Math.PI / 2, am = (h % 1) * Math.PI * 2 - Math.PI / 2; for (let k = 0; k <= 4; k++) R(cx + Math.cos(ah) * k * u - u / 2, cy + Math.sin(ah) * k * u - u / 2, u, u, '#3b2314'); for (let k = 0; k <= 6; k++) R(cx + Math.cos(am) * k * u - u / 2, cy + Math.sin(am) * k * u - u / 2, u, u, '#3b2314'); }
  for (const [c0, c1] of ROOM.cells) img(cellWindow(), sx((c0 + c1) / 2) - 8 * u, sy(0.2));
  // 686: everything on the floor goes in one list and is drawn by its foot line, so a person behind the counter stands behind it
  // and one in a cell sits behind the bars; the chair's back shows over the desk
  const L = [];
  const put = (y, fn) => L.push({ y, fn });
  put(1.95, () => img(chair(), sx(ROOM.deskX) + 14 * u, sy(1.2))); put(3.5, () => img(deskFront(), sx(ROOM.deskX), sy(1.6))); put(3.0, () => img(cabinet(), sx(ROOM.cabinetX), sy(0.9)));
  const flapUp = pose.cop?.moving && Math.abs(pose.cop.x - P.flap[0]) < 0.6; put(4.65, () => { img(counter(), sx(ROOM.counterX), sy(2.9)); img(flap(flapUp ? 1 : 0), sx(ROOM.flapX), sy(2.9)); });
  for (const [c0, c1] of ROOM.cells) { put(ROOM.benchY + 0.85, () => img(bench(), sx((c0 + c1) / 2) - 24 * u, sy(ROOM.benchY))); put(3.25, () => img(bucket(), sx(c1) - 14 * u, sy(2.6))); }
  for (const [i, [c0, c1]] of ROOM.cells.entries()) put(ROOM.barsY, () => { const w = Math.round((c1 - c0) * 16), gapX = i === ROOM.doorCell ? Math.round(w / 2) - 10 : -1; img(barsPanel(w, gapX, 20), sx(c0), sy(ROOM.barsY) - 96 * u); if (i === ROOM.doorCell) img(cellDoor(pose.door === 'open' ? 1 : 0), sx(c0) + gapX * u, sy(ROOM.barsY) - 96 * u); });
  // the people: standing and walking as the farm draws them; sitting is the top of the sprite on the bench; lying is the sprite along it
  const person = (p, cop) => { if (!p) return; const dir = p.dir || 'down', frame = p.moving ? Math.floor(now / 140) % 4 : 0, im = farmerSprite(cop ? (look + 3) % LOOK_COUNT : look, dir, frame, p.moving ? 'walk' : 'idle'), x = sx(p.x) - 8 * u;
    if (p.lying) { const bx = sx(p.x), by = sy(ROOM.benchY) + 3 * u; ctx.save(); ctx.translate(bx, by); ctx.rotate(-Math.PI / 2); ctx.drawImage(im, -8 * u, -PLAYER_H * u / 2, 16 * u, PLAYER_H * u); ctx.restore(); return; }   // along the bench, the head to the left
    if (p.sitting) { const top = Math.round(PLAYER_H * 0.62), y = sy(ROOM.benchY) - (top - 2) * u; ctx.drawImage(im, 0, 0, 16, top, x, y, 16 * u, top * u); if (cop) img(copCap(dir), x, y); return; }
    const y = sy(p.y) - PLAYER_H * u; R(x + 3 * u, sy(p.y) - 2 * u, 10 * u, 3 * u, 'rgba(20,15,10,0.25)'); img(im, x, y); if (cop) img(copCap(dir), x, y); };
  for (const [p, c] of [[pose.you, false], [pose.cop, true]]) if (p) put(p.sitting || p.lying ? ROOM.benchY + 0.8 : p.y, () => person(p, c));
  L.sort((a, b) => a.y - b.y); for (const e of L) e.fn();
  // the night: the dark, the office's lamp and the windows the only light, the cells darkest; the morning's wash
  if (info.dark) { R(0, 0, vw, vh, `rgba(8,10,38,${info.dark.toFixed(2)})`); const glow = (x, y, w, h, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(w, h)); g.addColorStop(0, `rgba(255,230,160,${a})`); g.addColorStop(1, 'rgba(255,230,160,0)'); ctx.fillStyle = g; ctx.fillRect(x - w, y - h, 2 * w, 2 * h); };
    glow(sx(7.5) + 5 * u, sy(0.4), 4 * T, 3 * T, (info.dark * 0.5).toFixed(2)); for (const [c0, c1] of ROOM.cells) { const g = ctx.createLinearGradient(0, sy(1.2), 0, sy(4.5)); g.addColorStop(0, `rgba(200,215,255,${(info.dark * 0.22).toFixed(2)})`); g.addColorStop(1, 'rgba(200,215,255,0)'); ctx.fillStyle = g; ctx.fillRect(sx((c0 + c1) / 2) - 12 * u, sy(1.2), 24 * u, 3.3 * T); } }
  if (info.fadeIn > 0) R(0, 0, vw, vh, `rgba(0,0,0,${info.fadeIn.toFixed(2)})`);
  // the words, in the HUD's panels, over the wall above whoever speaks
  // 686: the words on one line along the bottom, as the station has its status, never over the room
  const card = pose.card, hrs = info.hours ?? 12, hh = Math.floor(((hrs % 24) + 24) % 24), mm = Math.floor((hrs % 1) * 60 / 10) * 10, clock = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const line = card === 'charge' ? `CHARGED: ${(info.why || '').toUpperCase()} · BAIL $${(info.bail || 0).toLocaleString('en-US')} · TWO HOURS IN THE CELLS` : card === 'clock' ? `IN THE CELLS · ${clock} · ${(info.why || '').toUpperCase()}` : card === 'wait' ? `WAITING FOR MORNING · ${clock} · THE NIGHT PASSES WHEN THE OTHERS GO TO BED` : card === 'morning' ? `MORNING: FREE TO GO${info.line ? ' · ' + info.line : ''}` : null;
  if (line) { const w = textWidth(line, sc) + 10 * u, h = 5 * sc + 4 * u, px = Math.round(vw / 2 - w / 2), py = vh - h - 4 * u; panel(ctx, px, py, w, h, u); label(ctx, line, vw / 2, py + 2 * u, sc, card === 'charge' || card === 'morning' ? '#c62828' : '#3b2314'); }
}

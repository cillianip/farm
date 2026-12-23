// Build 376: the railway station. Build 667 (Cillian: it looked nothing like the game): drawn again the way the square and
// the cellar are, in 16-px pixel art at the game's scale: a tree line, the goods yard's gravel, your vehicle backed up at
// the dock, the yard of stacked crates in a painted bay, the crane, the goods office in brick with the timetable on its
// wall, the platform with its yellow line, and the railway with the goods train standing on its days. Returns the places
// a click can land on, as before.
import { CONFIG } from '../config.js';
import { PAL, pixelDrawer, makeCanvas, ownOutline } from './palette.js';
import { drawText, textWidth } from './font.js';
import { farmerSprite, villagerSprite, PLAYER_H, treeSprite, bayTile, crateSprite, parkedTruckSprite, truckArt, roadSignSprite } from './sprites.js';
const FONT = '"Press Start 2P", monospace';
const cache = new Map();
function sprite(key, w, h, draw, outline = null) {
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); if (outline === 'own') ownOutline(ctx, w, h); cache.set(key, c); return c;
}
const box = ctx => (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function text(ctx, s, x, y, px, col = '#fff', align = 'center') { ctx.font = `${px}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = col; ctx.fillText(s, x, y); }
// Build 384: a bulk bin, as the farm draws it: dark wood with a red band (kept for the waybill's and the icons' small crates)
function bin(ctx, x, y, c) { const R = box(ctx), k = Math.max(2, c * 0.1); R(x, y, c, c, '#9a6a36'); R(x, y, c, k, '#c48a4a'); R(x, y + c * 0.42, c, k * 1.4, '#b8473a'); R(x, y, k, c, '#6b4a2a'); R(x + c - k, y, k, c, '#6b4a2a'); R(x, y + c - 2, c, 2, '#4a3220'); }
function crate(ctx, x, y, c, isBin = false) { if (isBin) return bin(ctx, x, y, c); const R = box(ctx); R(x, y, c, c, '#b07a3e'); R(x, y, c, Math.max(2, c * 0.12), '#d9a25e'); R(x, y + c * 0.45, c, Math.max(2, c * 0.1), '#8c5a2b'); R(x, y, Math.max(2, c * 0.1), c, '#8c5a2b'); R(x + c - Math.max(2, c * 0.1), y, Math.max(2, c * 0.1), c, '#8c5a2b'); }

// ---------- the ground ----------
const grassTile = v => sprite(`stGrass${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, [PAL.grass, PAL.grass2, PAL.grass3][v % 3]); for (let i = 0; i < 5; i++) P.px((i * 7 + v * 3) % 16, (i * 5 + v * 11) % 16, i % 2 ? PAL.grass2 : PAL.grassDark); });
const platformTile = v => sprite(`stPlat${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#cfc7b4'); P.rect(0, 0, 16, 1, '#e3dccb'); P.rect(0, 15, 16, 1, '#b3aa96'); P.rect(v % 2 ? 7 : 11, 0, 1, 16, '#b3aa96'); P.px(3 + v, 6, '#bdb4a0'); P.px(13 - v, 11, '#bdb4a0'); });
const platformEdgeTile = v => sprite(`stPlatE${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#cfc7b4'); P.rect(v % 2 ? 7 : 11, 0, 1, 16, '#b3aa96'); P.rect(0, 11, 16, 2, '#f2d24a'); P.rect(0, 13, 16, 2, '#a59c88'); P.rect(0, 15, 16, 1, '#6e665a'); });
const railTile = v => sprite(`stRail${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#5e5852'); for (let i = 0; i < 7; i++) P.px((i * 5 + v * 3) % 16, (i * 7 + v) % 16, i % 2 ? '#6c655e' : '#4e4842'); for (let x = v % 2 ? 1 : 4; x < 16; x += 6) P.rect(x, 3, 3, 10, '#5a3a20'); P.rect(0, 4, 16, 2, '#c0c0c8'); P.rect(0, 5, 16, 1, '#8b93a6'); P.rect(0, 10, 16, 2, '#c0c0c8'); P.rect(0, 11, 16, 1, '#8b93a6'); });
const hedgeTile = v => sprite(`stHedge${v}`, 16, 16, P => { P.rect(0, 2, 16, 14, '#3f6b2e'); P.rect(0, 2, 16, 2, '#5c8f43'); for (let i = 0; i < 6; i++) P.px((i * 5 + v * 7) % 16, 5 + (i * 3 + v) % 9, i % 2 ? '#5c8f43' : '#2f5223'); P.rect(0, 15, 16, 1, '#2a4a1f'); });

// ---------- the things ----------
// the goods engine (64×40), facing left: it leaves to the left. A green tank engine, yellow lining, a brass dome
const locoSprite = () => sprite('stLoco', 64, 40, P => {
  const G = '#2f5a3a', GH = '#3f7a4a', GD = '#234530', K = '#1f1f22';
  P.rect(0, 26, 4, 7, '#b8473a'); P.rect(0, 26, 4, 1, '#d9705e');   // the buffer beam
  P.rect(2, 12, 8, 19, K); P.rect(3, 13, 6, 1, '#3a3a40');   // the smokebox
  P.rect(8, 10, 32, 21, G); P.rect(8, 10, 32, 2, GH); P.rect(8, 29, 32, 2, GD);   // the boiler
  P.rect(6, 1, 6, 10, K); P.rect(5, 1, 8, 2, '#3a3a40');   // the chimney
  P.rect(22, 6, 8, 5, '#c9a227'); P.rect(23, 5, 6, 1, '#f0d470');   // the dome
  P.rect(38, 4, 24, 27, G); P.rect(36, 2, 28, 3, GD); P.rect(37, 4, 26, 1, GH);   // the cab and its roof
  P.rect(42, 8, 8, 9, '#9cc7e8'); P.rect(42, 8, 8, 1, '#dff3ff'); P.rect(53, 8, 6, 9, '#9cc7e8');   // its windows
  P.rect(4, 27, 58, 1, '#f2d24a'); P.rect(4, 14, 36, 1, '#f2d24a');   // the lining
  P.rect(2, 31, 62, 3, K); P.rect(2, 31, 62, 1, '#3a3a40');   // the footplate
  for (const [x, r] of [[14, 5], [28, 5], [46, 4], [57, 4]]) { P.disc(x, 35, r, K); P.disc(x, 35, r - 2, '#444'); P.px(x, 35, '#8b93a6'); }   // wheels
  P.rect(0, 20, 3, 3, '#f6c453'); P.px(1, 21, '#fff3cf');   // the lamp
}, 'own');
// a flat goods wagon (48×20): a steel frame, a plank floor, two pairs of wheels, hooks each end
const wagonSprite = () => sprite('stWagon', 48, 20, P => {
  P.rect(2, 6, 44, 3, '#8c5a2b'); P.rect(2, 6, 44, 1, '#b07a3e'); for (let x = 6; x < 46; x += 6) P.px(x, 7, '#6a4220');   // the floor
  P.rect(1, 9, 46, 5, '#5c6273'); P.rect(1, 9, 46, 1, '#8b93a6'); P.rect(1, 13, 46, 1, '#3a3a40');   // the frame
  P.rect(0, 10, 2, 3, '#2a2a2e'); P.rect(46, 10, 2, 3, '#2a2a2e');   // the hooks
  for (const x of [9, 15, 33, 39]) { P.disc(x, 16, 3, '#1f1f22'); P.disc(x, 16, 1, '#444'); }   // wheels
}, 'own');
// the goods office (88×72): slate roof, red brick, a door with a pane, a window, the fascia; the timetable board is written live
export const officeSprite = () => sprite('stOffice', 88, 72, (P, ctx) => {
  const B = '#a8382c', BM = '#8f2f25', BL = '#b9463a';
  P.rect(0, 10, 88, 6, '#4a4f5a'); P.rect(2, 6, 84, 4, '#4a4f5a'); P.rect(6, 2, 76, 4, '#555a66'); P.rect(6, 2, 76, 1, '#6a7080'); P.rect(0, 15, 88, 1, '#2f333b');   // the roof
  for (let y = 3; y < 15; y += 3) for (let x = 2 + (y % 2) * 4; x < 86; x += 8) P.px(x, y, '#3d424c');   // its slates
  P.rect(66, 0, 8, 8, BM); P.rect(66, 0, 8, 1, BL); P.rect(65, 0, 10, 1, '#6e2a20');   // the chimney
  P.rect(2, 16, 84, 52, B); for (let y = 19; y < 68; y += 4) { P.rect(2, y, 84, 1, BM); for (let x = (y / 4) % 2 ? 2 : 6; x < 86; x += 8) P.px(x, y + 2, BM); }   // bricks
  for (let i = 0; i < 20; i++) P.px(3 + (i * 13) % 82, 17 + (i * 7) % 50, BL);
  P.rect(0, 66, 88, 6, '#8a8478'); P.rect(0, 66, 88, 1, '#a9a398'); P.rect(0, 71, 88, 1, '#5e5852');   // the stone footing
  P.rect(8, 36, 16, 31, '#2a1e18'); P.rect(9, 37, 14, 30, '#5a3a20'); P.rect(11, 40, 10, 10, '#9cc7e8'); P.rect(11, 40, 10, 1, '#dff3ff'); P.px(20, 55, '#f6c453');   // the door
  P.rect(62, 28, 20, 16, '#f5e6c3'); P.rect(64, 30, 16, 12, '#9cc7e8'); P.rect(64, 30, 16, 1, '#dff3ff'); P.rect(71, 30, 1, 12, '#f5e6c3'); P.rect(62, 44, 20, 2, '#d9cfb3');   // the window
  P.rect(6, 20, 52, 11, '#2f333b'); P.rect(7, 21, 50, 9, '#f5e6c3'); P.rect(7, 21, 50, 1, '#fff8e8'); drawText(ctx, 'GOODS OFFICE', 9, 23, '#3b2314', 1, null);   // the fascia
  P.rect(30, 34, 50, 32, '#5a3a20'); P.rect(32, 36, 46, 28, '#2f3a30'); P.rect(32, 36, 46, 1, '#4a5a4a');   // the timetable board, its frame
});
// the yard crane (40×96): a lattice tower, the jib over the yard, a cab and counterweight; the hook is drawn live
const craneSprite = () => sprite('stCrane', 40, 96, P => {
  const Y = '#e0a020', YD = '#9a6a10', YL = '#f0c050';
  P.rect(14, 92, 14, 4, '#3a3a40'); P.rect(16, 20, 10, 72, Y); P.rect(16, 20, 1, 72, YL); P.rect(25, 20, 1, 72, YD);   // the tower
  for (let y = 24; y < 90; y += 8) { P.rect(17, y, 8, 1, YD); for (let k = 0; k < 7; k++) P.px(17 + k, y + 1 + k, YD); }   // its lattice
  P.rect(0, 14, 40, 5, Y); P.rect(0, 14, 40, 1, YL); P.rect(0, 18, 40, 1, YD); for (let x = 2; x < 38; x += 6) P.px(x, 16, YD);   // the jib
  P.rect(22, 4, 12, 11, '#5c6273'); P.rect(22, 4, 12, 1, '#8b93a6'); P.rect(24, 6, 6, 5, '#9cc7e8');   // the cab
  P.rect(32, 8, 8, 7, '#b8473a'); P.rect(32, 8, 8, 1, '#d9705e');   // the counterweight
}, 'own');
const paperSprite = () => sprite('stPaper', 10, 13, (P, ctx) => { P.rect(0, 0, 10, 13, '#fffbe8'); P.rect(0, 12, 10, 1, '#d9cfb3'); for (let y = 3; y < 11; y += 3) P.rect(2, y, 6, 1, '#b8ab98'); P.rect(4, 0, 2, 2, '#b8473a'); }, 'own');
const bufferSprite = () => sprite('stBuffer', 12, 14, P => { P.rect(2, 10, 8, 4, '#3a3a40'); P.rect(4, 2, 4, 9, '#5c6273'); P.rect(0, 0, 12, 3, '#b8473a'); P.rect(0, 0, 12, 1, '#d9705e'); }, 'own');

// the parchment boxes the station writes in, as the farm's own panels: cream on dark wood, the pixel font
function plank(ctx, x, y, w, h, u) { const R = box(ctx); R(x - u, y - u, w + 2 * u, h + 2 * u, '#3b2314'); R(x, y, w, h, '#f5e6c3'); R(x, y, w, u, '#fff8e8'); R(x, y + h - u, w, u, '#e4d2aa'); }
function label(ctx, s, cx, y, u, col = '#3b2314', scale = null) { const sc = scale || Math.max(1, Math.round(u / 2)); drawText(ctx, s, Math.round(cx - textWidth(s, sc) / 2), y, col, sc, null); return sc; }

export function stationLayout(vw, vh, V) {
  const u = CONFIG.scale, T = 16 * u, A = truckArt(V.vanLevel || 0);
  const platY = Math.round(vh - 4.4 * T), railY = platY + T, G = platY - Math.round(0.35 * T);   // the yard's floor line, the platform, the line
  const vx = Math.round(0.45 * T), vw0 = A.w * u, yx = vx + vw0 + Math.round(1.6 * T);
  const ox = Math.round(vw - 88 * u - 0.6 * T), ycols = Math.ceil(V.yardMax / 3), avail = ox - yx - 1.2 * T;
  const cu = Math.max(2, Math.min(u, Math.floor(avail / (ycols * 21)))), yw = ycols * 21 * cu + 12 * cu;
  const tu = Math.max(2, Math.min(u, Math.floor(vw * 0.95 / (72 + V.wagonsN * 52))));
  return { u, T, G, platY, railY, vx, vw0, yx, ox, ycols, cu, yw, tu, A };
}
export function drawStation(ctx, vw, vh, now, V) {
  const R = box(ctx), L = stationLayout(vw, vh, V), { u, T, G, platY, railY } = L, hits = []; ctx.imageSmoothingEnabled = false;
  const img = (im, x, y, k = u) => ctx.drawImage(im, Math.round(x), Math.round(y), im.width * k, im.height * k);
  // the ground: grass under the tree line, the yard's gravel, the platform, the railway, grass and a hedge beyond it
  const cols = Math.ceil(vw / T) + 1, yardTop = 2 * T;
  for (let c = 0; c < cols; c++) { for (let y = 0; y < yardTop; y += T) img(grassTile((c * 7 + y) % 3), c * T, y); }
  for (let y = yardTop; y < platY; y += T) for (let c = 0; c < cols; c++) { const im = bayTile(0, (c * 7 + y / T * 3) % 5); ctx.drawImage(im, c * T, y, T, Math.min(T, platY - y)); }
  for (let c = 0; c < cols; c++) { img(platformEdgeTile(c), c * T, platY); img(railTile(c), c * T, railY); img(grassTile((c * 5) % 3), c * T, railY + T); img(hedgeTile(c), c * T, railY + T); for (let y = railY + 2 * T; y < vh; y += T) img(grassTile((c * 11 + y) % 3), c * T, y); }
  R(0, yardTop, vw, u, 'rgba(0,0,0,0.12)'); R(0, platY, vw, u, 'rgba(255,255,255,0.18)');
  for (let c = 0; c < cols; c++) if ((c * 7) % 3 === 0 || c % 4 === 1) img(treeSprite((c * 5) % 3, 1), c * T - 2 * u, 2 * T - 32 * u + 4 * u);   // the tree line
  img(bufferSprite(), vw - 14 * u, railY - 2 * u);
  // the goods office at the right, its timetable, the porter at the door, the unfiled waybill pinned up
  const ox = L.ox, oy = G - 72 * u + 6 * u; img(officeSprite(), ox, oy);
  { const bx = ox + 32 * u, by = oy + 36 * u, sc = Math.max(1, Math.round(u / 2)); drawText(ctx, 'TRAINS', bx + 2 * u, by + 2 * u, '#f5e6c3', sc, null);
    V.next.forEach((d, i) => drawText(ctx, `DAY ${d} ${V.hours}`, bx + 2 * u, by + (8 + i * 6) * u, i ? '#cfc6b0' : '#f6c453', sc, null)); }
  img(villagerSprite(8, 'down', 0), ox + 8 * u, G - PLAYER_H * u + 7 * u);   // the porter in the doorway
  if (V.unfiled) { const bob = Math.round(Math.sin(now / 260) * u); img(paperSprite(), ox + 11 * u, oy + 24 * u + bob); drawText(ctx, '!', ox + 24 * u, oy + 22 * u + bob, '#c62828', Math.max(1, Math.round(u / 2)), null); }
  hits.push({ id: 'office', x: ox, y: oy, w: 88 * u, h: 72 * u });
  // the yard: a painted bay on the gravel, the crates in stacks of three, the crane over it
  const yx = L.yx, cu = L.cu, yw = L.yw, bayH = Math.max(4, 3 * 11 + 8) * cu + 2 * u, byTop = G - bayH;
  R(yx - 4 * u, byTop, yw + 8 * u, bayH + 4 * u, 'rgba(255,255,255,0.08)'); ctx.strokeStyle = 'rgba(245,230,195,0.55)'; ctx.lineWidth = u; ctx.setLineDash([3 * u, 2 * u]); ctx.strokeRect(yx - 4 * u + u / 2, byTop + u / 2, yw + 8 * u - u, bayH + 4 * u - u); ctx.setLineDash([]);
  for (let i = 0; i < V.yard; i++) { const c = Math.floor(i / 3), r = i % 3, isBin = !!V.yardBins?.[i], im = crateSprite(0, true, isBin ? 2 : 0); img(im, yx + 2 * u + c * 21 * cu, G - 2 * u - (r + 1) * 11 * cu - (im.height - 16) * cu + 5 * cu, cu); }
  { const w = textWidth(`YARD ${V.yard}/${V.yardMax}`, Math.max(1, Math.round(u / 2))) + 6 * u; plank(ctx, yx + yw / 2 - w / 2, G + 3 * u, w, 7 * Math.max(1, Math.round(u / 2)) + 2 * u, u); label(ctx, `YARD ${V.yard}/${V.yardMax}`, yx + yw / 2, G + 4 * u, u); }
  if (V.crane) { const kx = yx + yw + 2 * u, top = G - 96 * u, swing = V.craneBusy ? Math.sin(now / 140) * 6 * u : 0, hx = kx + 6 * u + swing;   // Build 378: the yard crane, the jib out over the yard
    ctx.save(); ctx.translate(kx + 20 * u, 0); ctx.scale(-1, 1); img(craneSprite(), -20 * u, top); ctx.restore();   // the jib reaches left, over the yard
    const hy = G - (V.craneBusy ? 44 + Math.sin(now / 90) * 4 : 48) * u, hx2 = kx + 20 * u - (6 * u + swing);
    R(hx2 - u / 2, top + 19 * u, u, hy - top - 19 * u, '#3a3a40'); R(hx2 - 3 * u, hy, 6 * u, 2 * u, '#3a3a40'); R(hx2 - 3 * u, hy, u, 4 * u, '#3a3a40'); R(hx2 + 2 * u, hy, u, 4 * u, '#3a3a40');
    hits.push({ id: 'crane', x: kx - 2 * u, y: top, w: 44 * u, h: 96 * u }); }
  hits.push({ id: 'yard', x: yx - 4 * u, y: byTop - 2 * u, w: yw + 8 * u, h: bayH + 6 * u });
  // your vehicle, backed up to the dock on the left, its crates in rows on the bed; you beside it (not in the railway's opening scene)
  if (!V.scene) {
    const A = L.A, vx = L.vx, vB = G - Math.round(2.4 * T), vy = vB - A.h * u; img(parkedTruckSprite(V.vanLevel || 0, false), vx, vy);   // docked up in the yard, clear of the line
    const cols2 = A.cols, cw = Math.floor((A.bx1 - 8) / cols2); for (let i = 0; i < V.vanCrates; i++) { const c = i % cols2, r = Math.floor(i / cols2), isBin = !!V.vanBins?.[i], im = crateSprite(0, true, isBin ? 2 : 0), ry = A.rowY[Math.min(r, A.rowY.length - 1)]; ctx.drawImage(im, Math.round(vx + (6 + c * cw) * u), Math.round(vy + (ry - 8) * u), (cw - 1) * u, 8 * u); }   // as the farm draws them on the bed
    hits.push({ id: 'van', x: vx, y: vy - 2 * u, w: A.w * u, h: A.h * u + 2 * u });
    const fx = vx + A.w * u + Math.round(0.5 * T), fim = farmerSprite(V.look, V.facing || 'right', 0, V.carrying ? 'carry' : 'idle'); img(fim, fx, vB - PLAYER_H * u + 2 * u);
  }
  // the goods train on the line: the engine first (it leaves to the left), the wagons behind with what is on them
  if (V.trainX != null) {
    const tu = L.tu, base = railY + 13 * u, x0 = Math.round(0.6 * T + V.trainX); let x = x0; const loco = locoSprite(), wag = wagonSprite();
    img(loco, x, base - 40 * tu, tu); x += 64 * tu + 4 * tu; let n = V.wagons;
    for (let w = 0; w < V.wagonsN; w++) { img(wag, x, base - 20 * tu, tu); const k0 = V.wagons - n;
      for (let i = 0; i < V.per && n > 0; i++, n--) { const im = crateSprite(0, true, V.wagonBins?.[k0 + i] ? 2 : 0), c = i % 2, r = Math.floor(i / 2); img(im, x + 3 * tu + c * 21 * tu, base - 14 * tu - (r + 1) * 11 * tu - (im.height - 16) * tu + 5 * tu, tu); }
      x += 48 * tu + 4 * tu; }
    if (!V.trainX) hits.push({ id: 'train', x: x0, y: base - 52 * tu, w: x - x0, h: 56 * tu });
  } else { const s = `NO TRAIN TODAY. THE NEXT: DAY ${V.next[0]}, ${V.hours.toUpperCase()}`, sc = Math.max(1, Math.round(u / 2)), w = textWidth(s, sc) + 6 * u; plank(ctx, vw / 2 - w / 2, railY + 4 * u, w, 5 * sc + 4 * u, u); label(ctx, s, vw / 2, railY + 6 * u, u); }
  // crates on their way across
  const at = id => id === 'van' ? [L.vx + L.vw0 / 2, G - 2.4 * T - 30 * u] : id === 'yard' ? [yx + Math.min(L.ycols - 1, Math.floor(V.yard / 3)) * 21 * cu + 10 * cu, G - 22 * cu] : [0.6 * T + 64 * L.tu + 26 * L.tu, railY - 20 * L.tu];
  for (const f of V.fly || []) { const [ax, ay] = at(f.from), [bx2, by2] = at(f.to), k = f.k, x = ax + (bx2 - ax) * k, y = ay + (by2 - ay) * k - Math.sin(Math.PI * k) * 2.2 * T; img(crateSprite(0, true, f.bin ? 2 : 0), x - 10 * cu, y - 8 * cu, cu); }
  // the top: where and when, the way home on a signpost; the tip along the bottom
  { const sc = Math.max(1, Math.round(u / 2)), s1 = `STATION · ${V.clock}`.toUpperCase(), w1 = Math.max(textWidth(s1, sc), textWidth(V.status, sc)) + 8 * u; plank(ctx, vw / 2 - w1 / 2, 3 * u, w1, 12 * sc + 5 * u, u); label(ctx, s1, vw / 2, 5 * u, u); label(ctx, V.status, vw / 2, 5 * u + 7 * sc, u, '#8a5a2b'); }
  if (!V.scene) { const hb = { id: 'home', x: 3 * u, y: 2 * u, w: 36 * u, h: 24 * u }; img(roadSignSprite('HOME'), hb.x, hb.y + (V.hover === 'home' ? u : 0)); hits.push(hb); }
  if (V.tip) { const sc = Math.max(1, Math.round(u / 2)), w = textWidth(V.tip, sc) + 8 * u; plank(ctx, vw / 2 - w / 2, vh - 9 * sc - 4 * u, w, 5 * sc + 4 * u, u); label(ctx, V.tip, vw / 2, vh - 9 * sc - 2 * u, u); }
  return hits;
}
// Build 377: the waybill, on a clipboard over the station: (1) every crate going, to tick off one by one; (2) a box to sign
// in; (3) the goods line to type; then the office's stamp. P: { step, crates: [{ sp, ticked }], ink, typed, target, bad,
// stampT, no, day }; `icon` draws a crate's produce. Returns where a click can land: the crates, the signing box, the close.
export function drawWaybill(ctx, vw, vh, now, P, icon) {
  const R = box(ctx), hits = { crates: [], sign: null, close: null }, n = P.crates.length;
  R(0, 0, vw, vh, 'rgba(20,12,8,0.62)');
  const pw = Math.round(Math.min(vw * 0.62, 680)), cols = Math.min(12, Math.max(6, Math.ceil(Math.sqrt(n * 2)))), rows = Math.ceil(n / cols);
  const cs = Math.floor(Math.min((pw - 200) / cols, vh * 0.34 / rows, 44)), ph = Math.round(Math.min(vh * 0.9, 250 + rows * cs + 70));
  const px = Math.round(vw / 2 - pw / 2), py = Math.round(vh / 2 - ph / 2 + 10);
  R(px - 22, py - 30, pw + 44, ph + 52, '#8c5a2b'); R(px - 22, py - 30, pw + 44, 4, '#b07a3e'); R(px - 22, py + ph + 18, pw + 44, 4, '#5a3a20');   // the board
  R(px, py, pw, ph, '#f5ecd6'); for (let y = py + 70; y < py + ph - 10; y += 22) R(px + 12, y, pw - 24, 1, '#dcd3e6'); R(px + 46, py, 1, ph, '#e8b4b0');   // the sheet, ruled
  R(vw / 2 - 60, py - 40, 120, 26, '#9a9aa2'); R(vw / 2 - 52, py - 34, 104, 12, '#c0c0c8'); R(vw / 2 - 60, py - 16, 120, 4, '#6a6a72');   // the clip
  const cb = { x: px + pw + 4, y: py - 26, w: 30, h: 30 }; R(cb.x, cb.y, cb.w, cb.h, '#c94a2e'); text(ctx, 'X', cb.x + 15, cb.y + 21, 12); hits.close = cb;
  text(ctx, 'GOODS WAYBILL', px + 60, py + 34, 16, '#3b2314', 'left'); text(ctx, `No. ${P.no}`, px + pw - 20, py + 34, 12, '#3b2314', 'right');
  text(ctx, `FARM TO CITY  ·  DAY ${P.day}  ·  THE TRAIN TAKES ONLY CRATES ON A WAYBILL`, px + 60, py + 56, 8, '#7a6a58', 'left');
  const head = (k, s, y, on, done) => { text(ctx, `${k}. ${s}`, px + 60, y, 10, done ? '#5f8f4a' : on ? '#3b2314' : '#b8ab98', 'left'); if (done) text(ctx, 'DONE', px + pw - 20, y, 8, '#5f8f4a', 'right'); };
  const step = ['count', 'sign', 'type', 'stamp'].indexOf(P.step);
  // 1: count the crates, a tick on each; the tally in fives beside them
  let y = py + 92; head(1, 'COUNT THE CRATES: CLICK EACH ONE', y, step === 0, step > 0); y += 14;
  const gx = px + 60, done1 = P.crates.filter(c => c.ticked).length;
  P.crates.forEach((c, i) => { const x = gx + (i % cols) * cs, yy = y + Math.floor(i / cols) * cs; crate(ctx, x, yy, cs - 4); if (c.sp) icon(ctx, c.sp, x + cs * 0.18, yy + cs * 0.12, cs * 0.6);
    if (c.ticked) { ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = Math.max(3, cs * 0.12); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + cs * 0.15, yy + cs * 0.5); ctx.lineTo(x + cs * 0.38, yy + cs * 0.75); ctx.lineTo(x + cs * 0.85, yy + cs * 0.15); ctx.stroke(); }
    hits.crates.push({ i, x, y: yy, w: cs, h: cs }); });
  { const tx = gx + cols * cs + 20; ctx.strokeStyle = '#3b2314'; ctx.lineWidth = 2; ctx.lineCap = 'butt'; for (let k = 0; k < done1; k++) { const g = Math.floor(k / 5), j = k % 5, bx = tx + (g % 5) * 26, by = y + Math.floor(g / 5) * 26; ctx.beginPath(); if (j < 4) { ctx.moveTo(bx + j * 5, by); ctx.lineTo(bx + j * 5, by + 18); } else { ctx.moveTo(bx - 3, by + 15); ctx.lineTo(bx + 19, by + 3); } ctx.stroke(); }
    text(ctx, `${done1} / ${n}`, px + pw - 20, y + rows * cs - 4, 10, '#3b2314', 'right'); }
  y += rows * cs + 34;
  // 2: sign it
  head(2, 'SIGN HERE', y, step === 1, step > 1); y += 10;
  const sb = { x: px + 60, y, w: Math.min(320, pw - 100), h: 64 }; R(sb.x, sb.y, sb.w, sb.h, step === 1 ? '#fffbe8' : '#f5ecd6'); R(sb.x, sb.y + sb.h - 14, sb.w, 2, '#7a6a58'); text(ctx, 'X', sb.x + 10, sb.y + sb.h - 20, 10, '#7a6a58', 'left'); hits.sign = sb;
  ctx.strokeStyle = '#1e2a6b'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const st of P.ink) { ctx.beginPath(); st.forEach(([a, b], k) => { const X = sb.x + a * sb.w, Y = sb.y + b * sb.h; if (k) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }); ctx.stroke(); }
  y += sb.h + 30;
  // 3: type the goods, on the dotted line
  head(3, 'TYPE THE GOODS', y, step === 2, step > 2); y += 30;
  ctx.font = `12px ${FONT}`; const cw = ctx.measureText('M').width, lx = px + 60; R(lx, y + 6, P.target.length * cw, 2, '#b8ab98');
  if (step === 2 && now - (P.bad || -1e9) < 250) R(lx + P.typed * cw - 2, y - 16, cw + 4, 22, 'rgba(201,74,46,0.4)');
  for (let k = 0; k < P.target.length; k++) text(ctx, P.target[k], lx + k * cw + cw / 2, y, 12, k < P.typed ? '#1d1d1d' : step === 2 ? '#c9bfae' : '#e3dccd');
  if (step === 2 && Math.floor(now / 400) % 2) R(lx + P.typed * cw, y - 14, cw, 18, 'rgba(29,29,29,0.5)');
  // the stamp, coming down
  if (P.step === 'stamp') { const k = Math.min(1, (P.stampT || 0) / 0.22), z = 1 + (1 - k) * 1.2, a = Math.min(1, k * 1.4);
    ctx.save(); ctx.translate(px + pw * 0.7, py + ph * 0.56); ctx.rotate(-0.22); ctx.scale(z, z); ctx.globalAlpha = a; ctx.strokeStyle = '#c62828'; ctx.lineWidth = 5; ctx.strokeRect(-110, -34, 220, 68); text(ctx, 'FILED', 0, 14, 28, '#c62828'); ctx.restore(); }
  const tip = ['Click each crate to count it (hold and sweep for a row)', 'Sign in the box: hold the mouse and write', 'Type the line on the form, letter by letter', 'Filed'][step] || '';
  ctx.font = `10px ${FONT}`; const tw = ctx.measureText(tip).width + 30; R(vw / 2 - tw / 2, vh - 34, tw, 26, 'rgba(30,20,10,0.8)'); text(ctx, tip, vw / 2, vh - 16, 10);
  return hits;
}
// Build 378: the freight catalogue's pictures, 32 px: the van and lorry, a goods train, the clock of departures, the
// refrigerated wagon, the crane, the haulier's lorry
export function freightIcon(id) {
  const c = document.createElement('canvas'); c.width = 32; c.height = 32; const ctx = c.getContext('2d'), R = box(ctx), wheel = (x, y, r = 2.5) => { ctx.fillStyle = '#1f1f22'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
  const lorry = (body, box2) => { R(2, 12, 9, 11, body); R(4, 14, 5, 4, '#9cc7e8'); R(11, box2 ? 8 : 16, 19, box2 ? 15 : 7, box2 || '#8c5a2b'); R(2, 22, 28, 3, '#3a3a40'); wheel(7, 26); wheel(24, 26); wheel(19, 26); };
  if (/^freight/.test(id)) { lorry('#c94a2e', id === 'freight1' ? '#e9e3d6' : null); if (id !== 'freight1') for (let k = 0; k < 3; k++) crate(ctx, 12 + k * 6, 10, 6); }
  else if (/^train/.test(id)) { R(1, 12, 9, 10, '#2f5a3a'); R(5, 8, 5, 5, '#2f5a3a'); R(6, 9, 3, 2, '#9cc7e8'); R(1, 12, 9, 2, '#f2d24a'); for (const x of [11, 21]) { R(x, 18, 9, 4, '#5c6273'); crate(ctx, x + 1, 12, 6); } R(10, 19, 2, 2, '#3a3a40'); R(20, 19, 2, 2, '#3a3a40'); R(0, 26, 32, 2, '#c0c0c8'); for (const x of [3, 8, 13, 18, 23, 28]) wheel(x, 24, 2); }
  else if (/^dep/.test(id)) { ctx.fillStyle = '#f5e6c3'; ctx.beginPath(); ctx.arc(16, 16, 13, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#3b2314'; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.moveTo(16, 16); ctx.lineTo(16, 7); ctx.moveTo(16, 16); ctx.lineTo(22, 19); ctx.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; R(16 + Math.cos(a) * 10.5 - 0.5, 16 + Math.sin(a) * 10.5 - 0.5, 1.5, 1.5, '#7a6a58'); } }
  else if (id === 'reefer') { R(2, 9, 28, 14, '#e9eef5'); R(2, 9, 28, 2, '#ffffff'); R(2, 21, 28, 2, '#9aa6b8'); ctx.strokeStyle = '#4a90c8'; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; ctx.beginPath(); ctx.moveTo(16 - Math.cos(a) * 5, 16 - Math.sin(a) * 5); ctx.lineTo(16 + Math.cos(a) * 5, 16 + Math.sin(a) * 5); ctx.stroke(); } R(0, 26, 32, 2, '#c0c0c8'); wheel(8, 25, 2.5); wheel(24, 25, 2.5); }
  else if (id === 'crane') { R(20, 6, 5, 24, '#e0a020'); for (let y = 8; y < 28; y += 4) R(21, y, 3, 1, '#9a6a10'); R(3, 5, 27, 3, '#e0a020'); R(18, 2, 7, 4, '#c94a2e'); R(8, 8, 1, 10, '#3a3a40'); crate(ctx, 5, 18, 7); }
  else if (id === 'road') { R(0, 10, 32, 14, '#5b5f66'); for (let x = 1; x < 32; x += 8) R(x, 16, 5, 2, '#f2f2f2'); R(20, 0, 2, 12, '#9a9aa2'); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(21, 5, 5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#c62828'; ctx.lineWidth = 2; ctx.stroke(); R(18, 4, 6, 2, '#1d1d1d'); R(2, 18, 9, 5, '#c94a2e'); R(3, 19, 3, 2, '#9cc7e8'); }   // Build 379: the how-to card's own
  else if (id === 'yard') { R(0, 28, 32, 3, '#8a8478'); for (let k = 0; k < 7; k++) crate(ctx, 2 + (k % 3) * 9, 19 - Math.floor(k / 3) * 9, 9); }
  else if (id === 'waybill') { R(5, 2, 22, 28, '#8c5a2b'); R(7, 5, 18, 23, '#f5ecd6'); R(12, 1, 8, 4, '#9a9aa2'); for (let y = 9; y < 22; y += 4) R(9, y, 12, 1, '#b8ab98'); ctx.strokeStyle = '#1e2a6b'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(9, 25); ctx.quadraticCurveTo(13, 19, 16, 25); ctx.quadraticCurveTo(19, 28, 22, 23); ctx.stroke(); }
  else if (id === 'paid') { ctx.fillStyle = '#f2c12e'; ctx.beginPath(); ctx.arc(16, 16, 12, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke(); text(ctx, '$', 16, 22, 14, '#8a6000'); }
  else if (id === 'police') { R(6, 14, 20, 12, '#ffffff'); R(6, 18, 20, 3, '#1f2f5a'); R(10, 10, 12, 5, '#1f2f5a'); R(12, 7, 4, 3, '#2a6fdb'); R(16, 7, 4, 3, '#c62828'); wheel(10, 27); wheel(22, 27); }
  else if (id === 'bins') { R(2, 29, 28, 2, '#5a5248'); bin(ctx, 4, 17, 12); bin(ctx, 16, 17, 12); bin(ctx, 10, 5, 12); }   // Build 384
  else if (id === 'haul') { lorry('#3f5f8a', '#d9d2c0'); R(13, 12, 14, 4, '#3f5f8a'); }
  return c;
}

// Build 376: the railway station. Build 669 (FREIGHT-ART.md, after Cillian's notes on 667): a three-quarter scene laid
// out by hand like the square. You drove in from the left, so the station building stands on the LEFT and is the
// landmark: a brick station house two storeys high with a clock in its gable, the goods office with its double door and
// the timetable beside it, a canopy on iron posts along its front. The goods yard takes the middle: gravel in whole
// tiles, painted bays, one per wagon's load, the crate stacks standing in them (the capacity is read from the bays). The
// road comes in from the right edge to a raised loading dock; your vehicle is backed up to it, drawn as the farm's bay
// draws it. Along the bottom the platform, the line, and the goods train FACING RIGHT (it arrives from the left and
// leaves to the right); beyond it a fence and a band of trees as one mass. The numbers live in one HUD-style panel at
// the bottom; the way home is a click on your vehicle's cab. Returns the places a click can land on, with the ids the game expects.
import { CONFIG } from '../config.js';
import { PAL, pixelDrawer, makeCanvas, ownOutline } from './palette.js';
import { drawText, textWidth } from './font.js';
import { farmerSprite, villagerSprite, PLAYER_H, bayTile, crateSprite, parkedTruckSprite, truckFrontSprite, truckArt, grassTile } from './sprites.js';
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

// ---------- the ground (16 × 16 tiles, one ramp each, texture not patches) ----------
const platformTile = v => sprite(`stPlat${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#cfc7b4'); P.rect(0, 0, 16, 1, '#d9d1be'); P.rect(v % 2 ? 7 : 11, 0, 1, 16, '#c0b8a5'); P.px(3 + v % 3, 6, '#c4bca8'); P.px(13 - v % 3, 11, '#c4bca8'); });
const platformEdgeTile = v => sprite(`stPlatE${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#cfc7b4'); P.rect(v % 2 ? 7 : 11, 0, 1, 16, '#c0b8a5'); P.rect(0, 11, 16, 2, '#f2d24a'); P.rect(0, 13, 16, 2, '#a59c88'); P.rect(0, 15, 16, 1, '#6e665a'); });
const railTile = v => sprite(`stRail${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#5e5852'); for (let i = 0; i < 7; i++) P.px((i * 5 + v * 3) % 16, (i * 7 + v) % 16, i % 2 ? '#655f58' : '#56504a'); for (let x = v % 2 ? 1 : 4; x < 16; x += 6) P.rect(x, 3, 3, 10, '#5a3a20'); P.rect(0, 4, 16, 2, '#c0c0c8'); P.rect(0, 5, 16, 1, '#8b93a6'); P.rect(0, 10, 16, 2, '#c0c0c8'); P.rect(0, 11, 16, 1, '#8b93a6'); });
const tarmacTile = v => sprite(`stTar${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#4a4a52'); for (let i = 0; i < 5; i++) P.px((i * 5 + v * 7) % 16, (i * 3 + v) % 16, i % 2 ? '#50505a' : '#44444c'); });
// the fence beyond the line (16 × 12) and the trees past it as one mass (32 × 28, two crowns, a shade floor)
const fenceTile = v => sprite(`stFence${v}`, 16, 12, P => { P.rect(0, 4, 16, 2, PAL.fence); P.rect(0, 4, 16, 1, '#c9a26a'); P.rect(0, 9, 16, 2, PAL.fence); P.rect(0, 9, 16, 1, '#c9a26a'); P.rect(v % 2 ? 3 : 10, 1, 2, 11, '#7a5a34'); P.px(v % 2 ? 3 : 10, 1, '#a97c4a'); });
const treeBand = v => sprite(`stTrees${v}`, 32, 28, P => {
  P.rect(0, 10, 32, 18, '#2f5a2e'); const G = ['#3f7a3a', '#4c8f48', '#2f6a2e'], L = [[[6, 12, 7], [20, 9, 9], [31, 14, 5]], [[4, 10, 8], [17, 13, 6], [27, 9, 8]], [[9, 9, 9], [24, 12, 7]], [[2, 13, 6], [13, 9, 8], [26, 11, 7]], [[7, 11, 8], [22, 10, 9]], [[5, 9, 9], [19, 13, 6], [30, 10, 7]]][v % 6];
  L.forEach(([cx, cy, r], k) => { P.disc(cx, cy, r, G[k % 3]); P.disc(cx - 2, cy - 2, r - 3, G[(k + 1) % 3]); for (let i = 0; i < 6; i++) P.px(cx - r + 2 + (i * 5 + v) % (r * 2 - 3), cy - r + 3 + (i * 3 + v) % (r * 2 - 5), i % 2 ? G[(k + 2) % 3] : G[k % 3]); });
  P.rect(0, 25, 32, 3, '#274a26');
});
// the yard's wall along the top (16 × 16): brick with a stone coping; the town's roofs beyond it (32 × 16): slopes, ridges, chimneys
const bufferStop = () => sprite('stBuffer', 12, 14, P => { P.rect(2, 0, 2, 14, '#3a3a40'); P.rect(8, 0, 2, 14, '#3a3a40'); P.rect(0, 4, 12, 5, '#8a2a22'); P.rect(0, 4, 12, 1, '#b84a3c'); P.rect(5, 2, 2, 10, '#5c6273'); }, 'own');   // 681: the line ends here at the yard's edge
const wallTile = v => sprite(`stWall${v}`, 16, 16, P => { P.rect(0, 7, 16, 9, '#8a4a3a'); for (let y = 10; y < 16; y += 3) { P.rect(0, y, 16, 1, '#75392c'); for (let x = (y / 3) % 2 ? 2 : 6; x < 16; x += 8) P.px(x, y + 1, '#75392c'); } P.px(3 + v % 5, 9, '#9a5a48'); P.rect(0, 4, 16, 3, '#a9a398'); P.rect(0, 4, 16, 1, '#c4bfb2'); P.rect(0, 6, 16, 1, '#8a8478'); });   // a low wall: brick in a muted ramp under a stone coping
const waterTower = () => sprite('stTower', 28, 44, P => { P.rect(2, 2, 24, 18, '#5c6273'); P.rect(2, 2, 24, 1, '#8b93a6'); P.rect(3, 19, 22, 1, '#3a3a40'); for (const y of [6, 12, 17]) P.rect(2, y, 24, 1, '#4a505c'); P.rect(0, 0, 28, 2, '#3a3a40'); P.rect(4, 20, 2, 24, '#2f333b'); P.rect(22, 20, 2, 24, '#2f333b'); for (let y = 24; y < 44; y += 7) { P.rect(6, y, 16, 1, '#2f333b'); } P.rect(13, 20, 2, 18, '#8b93a6'); P.rect(12, 38, 4, 2, '#3a3a40'); P.rect(2, 42, 24, 2, '#5e5852'); }, 'own');
// ---------- the things ----------
// the goods engine (64 × 40), drawn facing left and mirrored in the scene to face right. A green tank engine, yellow lining, a brass dome
const locoSprite = () => sprite('stLoco', 64, 40, P => {
  const G = '#2f5a3a', GH = '#3f7a4a', GD = '#234530', K = '#1f1f22';
  P.rect(0, 26, 4, 7, '#b8473a'); P.rect(0, 26, 4, 1, '#d9705e');
  P.rect(2, 12, 8, 19, K); P.rect(3, 13, 6, 1, '#3a3a40');
  P.rect(8, 10, 32, 21, G); P.rect(8, 10, 32, 2, GH); P.rect(8, 29, 32, 2, GD);
  P.rect(6, 1, 6, 10, K); P.rect(5, 1, 8, 2, '#3a3a40');
  P.rect(22, 6, 8, 5, '#c9a227'); P.rect(23, 5, 6, 1, '#f0d470');
  P.rect(38, 4, 24, 27, G); P.rect(36, 2, 28, 3, GD); P.rect(37, 4, 26, 1, GH);
  P.rect(42, 8, 8, 9, '#9cc7e8'); P.rect(42, 8, 8, 1, '#dff3ff'); P.rect(53, 8, 6, 9, '#9cc7e8');
  P.rect(4, 27, 58, 1, '#f2d24a'); P.rect(4, 14, 36, 1, '#f2d24a');
  P.rect(2, 31, 62, 3, K); P.rect(2, 31, 62, 1, '#3a3a40');
  for (const [x, r] of [[14, 5], [28, 5], [46, 4], [57, 4]]) { P.disc(x, 35, r, K); P.disc(x, 35, r - 2, '#444'); P.px(x, 35, '#8b93a6'); }
  P.rect(0, 20, 3, 3, '#f6c453'); P.px(1, 21, '#fff3cf');
}, 'own');
const wagonSprite = () => sprite('stWagon', 48, 20, P => {
  P.rect(2, 6, 44, 3, '#8c5a2b'); P.rect(2, 6, 44, 1, '#b07a3e'); for (let x = 6; x < 46; x += 6) P.px(x, 7, '#6a4220');
  P.rect(1, 9, 46, 5, '#5c6273'); P.rect(1, 9, 46, 1, '#8b93a6'); P.rect(1, 13, 46, 1, '#3a3a40');
  P.rect(0, 10, 2, 3, '#2a2a2e'); P.rect(46, 10, 2, 3, '#2a2a2e');
  for (const x of [9, 15, 33, 39]) { P.disc(x, 16, 3, '#1f1f22'); P.disc(x, 16, 1, '#444'); }
}, 'own');
// the station (112 × 96): the station house two storeys high at the left with a clock in its gable, the goods office at the
// right with the double door and the timetable's board, STATION on the fascia, a canopy on iron posts along the front
const BRICK = '#a8382c', BRICK_M = '#8f2f25', BRICK_L = '#b9463a', SLATE = '#4a4f5a', SLATE_L = '#5d6370', SLATE_D = '#2f333b', STONE = '#8a8478';
export const stationSprite = () => sprite('stStation', 112, 96, (P, ctx) => {
  const bricks = (x, y, w, h) => { P.rect(x, y, w, h, BRICK); for (let yy = y + 3; yy < y + h; yy += 4) { P.rect(x, yy, w, 1, BRICK_M); for (let xx = x + ((yy / 4) % 2 ? 0 : 4); xx < x + w; xx += 8) P.px(xx, yy + 2, BRICK_M); } for (let i = 0; i < Math.floor(w * h / 40); i++) P.px(x + (i * 13) % w, y + (i * 7) % h, BRICK_L); };
  const slates = (x, y, w, h) => { P.rect(x, y, w, h, SLATE); for (let yy = y + 1; yy < y + h; yy += 3) for (let xx = x + ((yy / 3) % 2) * 4; xx < x + w; xx += 8) P.px(xx, yy, SLATE_D); P.rect(x, y, w, 1, SLATE_L); };
  const window = (x, y, w, h) => { P.rect(x, y, w, h, '#f5e6c3'); P.rect(x + 1, y + 1, w - 2, h - 2, '#9cc7e8'); P.rect(x + 1, y + 1, w - 2, 1, '#dff3ff'); P.rect(x + Math.floor(w / 2), y + 1, 1, h - 2, '#f5e6c3'); P.rect(x, y + h, w, 1, '#d9cfb3'); };
  // the goods office wing (x 36..112): a low slate roof, the fascia, the brick wall, the double door and the board
  slates(34, 34, 78, 12); P.rect(34, 46, 78, 1, SLATE_D);
  P.rect(36, 47, 76, 9, '#2f333b'); P.rect(37, 48, 74, 7, '#3b2314'); drawText(ctx, 'STATION', 48, 49, '#f5e6c3', 1, null); P.px(38, 49, '#c9a227'); P.px(109, 49, '#c9a227');   // the fascia, iron letters on dark wood
  bricks(36, 56, 76, 30);
  P.rect(44, 60, 20, 26, '#2a1e18'); for (const x of [45, 55]) { P.rect(x, 61, 9, 25, '#5a3a20'); P.rect(x + 2, 63, 5, 7, '#9cc7e8'); P.rect(x + 2, 63, 5, 1, '#dff3ff'); P.px(x + (x === 45 ? 7 : 1), 76, '#f6c453'); }   // the double door
  P.rect(68, 58, 40, 26, '#5a3a20'); P.rect(70, 60, 36, 22, '#2f3a30'); P.rect(70, 60, 36, 1, '#4a5a4a');   // the timetable's board (its words are written live)
  // the station house (x 0..36): two storeys, a hipped slate roof with a gable and a clock, a chimney
  slates(0, 6, 36, 10); P.rect(2, 2, 32, 4, SLATE); P.rect(2, 2, 32, 1, SLATE_L); P.rect(0, 16, 36, 1, SLATE_D);
  P.rect(26, 0, 6, 8, BRICK_M); P.rect(26, 0, 6, 1, BRICK_L); P.rect(25, 0, 8, 1, '#6e2a20');   // the chimney
  bricks(0, 17, 36, 69);
  P.rect(11, 20, 14, 14, '#f5e6c3'); P.rect(12, 21, 12, 12, '#fff8e8'); P.disc(18, 27, 5, '#fffbe8'); for (const [dx, dy] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) P.px(18 + dx, 27 + dy, '#3b2314'); P.rect(18, 24, 1, 4, '#3b2314'); P.rect(18, 27, 3, 1, '#3b2314');   // the clock in the gable
  window(5, 40, 8, 10); window(23, 40, 8, 10); window(5, 60, 8, 10); window(23, 60, 8, 10);
  P.rect(14, 68, 8, 18, '#2a1e18'); P.rect(15, 69, 6, 17, '#5a3a20'); P.rect(16, 71, 4, 5, '#9cc7e8'); P.px(20, 79, '#f6c453');   // the house door
  // the canopy along the front: a lighter sloped plane on iron posts, the footing under all
  P.rect(0, 80, 112, 6, '#cfc7b4'); P.rect(0, 80, 112, 1, '#e3dccb'); P.rect(0, 85, 112, 1, '#8a8478'); for (let x = 4; x < 112; x += 8) P.px(x, 83, '#bdb4a0');
  for (const x of [3, 31, 59, 87, 108]) { P.rect(x, 86, 2, 10, '#2f333b'); P.px(x, 86, '#5d6370'); }
  P.rect(0, 92, 112, 4, STONE); P.rect(0, 92, 112, 1, '#a9a398'); P.rect(0, 95, 112, 1, '#5e5852');
});
// the yard crane (40 × 96): a lattice tower on a plinth, the jib, the cab and counterweight; the hook is drawn live
const craneSprite = () => sprite('stCrane2', 44, 68, P => {   // 670: a clear margin all round, so the outline is whole on every side
  const Y = '#e0a020', YD = '#9a6a10', YL = '#f0c050', o = 2;
  P.rect(o + 12, o + 58, 18, 6, STONE); P.rect(o + 12, o + 58, 18, 1, '#a9a398'); P.rect(o + 16, o + 20, 10, 38, Y); P.rect(o + 16, o + 20, 1, 38, YL); P.rect(o + 25, o + 20, 1, 38, YD);
  for (let y = o + 24; y < o + 56; y += 8) { P.rect(o + 17, y, 8, 1, YD); for (let k = 0; k < 7; k++) P.px(o + 17 + k, y + 1 + k, YD); }
  P.rect(o, o + 14, 40, 5, Y); P.rect(o, o + 14, 40, 1, YL); P.rect(o, o + 18, 40, 1, YD); for (let x = o + 2; x < o + 38; x += 6) P.px(x, o + 16, YD);
  P.rect(o + 22, o + 4, 12, 11, '#5c6273'); P.rect(o + 22, o + 4, 12, 1, '#8b93a6'); P.rect(o + 24, o + 6, 6, 5, '#9cc7e8');
  P.rect(o + 32, o + 8, 8, 7, '#b8473a'); P.rect(o + 32, o + 8, 8, 1, '#d9705e');
}, 'own');
// the small goods office of 667, kept for the road's end until the drive is redrawn (670/671)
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
export const STATION_SHEET = { platformTile, platformEdgeTile, railTile, tarmacTile, fenceTile, treeBand, wallTile, waterTower, locoSprite, wagonSprite, stationSprite, craneSprite };

// ---------- the HUD, as the DOM panels are: cream in a dark frame with a wood ring and a shadow; buttons with a drop edge ----------
function panel(ctx, x, y, w, h, u) { const R = box(ctx); R(x + 2 * u, y + 2 * u, w, h, 'rgba(0,0,0,0.25)'); R(x - 2 * u, y - 2 * u, w + 4 * u, h + 4 * u, '#3b2314'); R(x - u, y - u, w + 2 * u, h + 2 * u, '#8c5a2b'); R(x, y, w, h, '#3b2314'); R(x + u, y + u, w - 2 * u, h - 2 * u, '#f5e6c3'); }
const label = (ctx, s, cx, y, sc, col = '#3b2314') => drawText(ctx, s, Math.round(cx - textWidth(s, sc) / 2), y, col, sc, null);

export function stationLayout(vw, vh, V) {
  const u = CONFIG.scale, T = 16 * u, A = truckArt(V.vanLevel || 0);
  const rows = Math.floor(vh / T), platY = (rows - 3) * T, railY = platY + T, G = platY - 2 * u;   // the yard's floor line is the platform's top
  const sx = Math.round(0.3 * T), sw = 112 * u, roadY = T, roadH = 3 * T, truckW = A.w * u, truckX = Math.round(vw * 0.3), vB = roadY + roadH - 4 * u;   // the road along the top ends where the vehicle stands
  const padX = sx + sw + Math.round(0.4 * T), padR = vw - Math.round(2.8 * T), padY = roadY + roadH + Math.round(0.4 * T), padB = G - 2 * u, stacks = Math.max(1, Math.ceil((V.yardMax || 4) / 4));   // the yard's pad: a stack of four to every four crates the yard can hold
  const cu = 2, sw2 = 40 * cu + 6 * u, cols = Math.max(1, Math.floor((padR - padX - 8 * u) / sw2)), prow = Math.max(1, Math.floor((padB - padY - 8 * u) / (27 * cu + 4 * u))), slots = Math.max(1, Math.min(stacks, cols * prow)), perSlot = Math.min(12, 2 * Math.ceil(Math.ceil((V.yardMax || 4) / slots) / 2));   // 675 (Cillian): the small crate, the size of the bed's, is the one size at the station: in the yard, on the train; a slot to every four the yard holds
  const tu = u;   // 671: one scale in the scene; a long train's wagons run off the left edge
  return { u, T, G, platY, railY, sx, sw, roadY, roadH, truckX, truckW, vB, padX, padR, padY, padB, stacks: slots, perSlot, cu, cols: Math.min(cols, slots, Math.ceil(Math.sqrt(slots))), tu, A, rows };
}
export function drawStation(ctx, vw, vh, now, V) {
  const R = box(ctx); let L = stationLayout(vw, vh, V); const { u, T, G, platY, railY } = L, hits = [], sc = Math.max(1, Math.round(u / 2)); ctx.imageSmoothingEnabled = false;
  const img = (im, x, y, k = u) => ctx.drawImage(im, Math.round(x), Math.round(y), im.width * k, im.height * k);
  // Build 680: the drive's last stretch is this scene slid to the right by AP.off and scrolling in as you come; the road, the wall,
  // the line, the fence and the trees run on to the left of it over grass; your vehicle holds its place on the screen
  // 681: the scene slides up as well as across (offY), from where the drive had the road to where the station has it; the drive's grass lies
  // under everything; to the left of the yard only the road runs on, the line ends at a buffer stop at the yard's edge
  const AP = V.approach; if (AP) { const off = AP.off, offY = AP.offY || 0; for (let r = 0; r * T < vh; r++) for (let c = 0; c * T < vw; c++) img(grassTile((c * 7 + r * 3) % 3, 1, 0), c * T, r * T);
    ctx.save(); ctx.translate(off, offY); if (off > 0) { ctx.save(); ctx.beginPath(); ctx.rect(-off, -offY, off, vh); ctx.clip(); const c0 = Math.ceil(off / T);
      for (let r = 0; r < 3; r++) for (let c = 1; c <= c0; c++) img(tarmacTile((c + r) % 5), -c * T, L.roadY + r * T); R(-off, L.roadY, off, 2 * u, '#e9e6dc'); R(-off, L.roadY + L.roadH - 2 * u, off, 2 * u, '#e9e6dc'); for (let x = 3 * u - 16 * u; x > -off - 16 * u; x -= 16 * u) R(x, L.roadY + 1.5 * T - u, 8 * u, 2 * u, '#f2d24a');
      img(bufferStop(), -12 * u, railY + u); ctx.restore(); } }
  const cols = Math.ceil(vw / T) + 1;
  // the ground: the yard's wall along the top edge, gravel in whole tiles down to the platform, the platform, the line, the fence and the trees beyond
  for (let c = 0; c < cols; c++) { img(grassTile((c * 7) % 3, 1, 0), c * T, 0); img(wallTile(c), c * T, 0); }   // the ground beyond the wall (681: the same grass as the road's), then the wall along the top edge
  for (let r = 1; r < L.rows - 3; r++) for (let c = 0; c < cols; c++) img(bayTile(0, (c * 7 + r * 3) % 5), c * T, r * T);
  R(0, T, vw, 2 * u, 'rgba(0,0,0,0.18)');
  for (let c = 0; c < cols; c++) { img(platformEdgeTile(c), c * T, platY); img(railTile(c), c * T, railY); }
  for (let r = 0; railY + T + r * T < vh; r++) for (let c = 0; c < cols; c++) img(grassTile((c * 7 + r * 3) % 3, 1, 0), c * T, railY + T + r * T); for (let c = 0; c < cols; c++) img(fenceTile(c), c * T, railY + T + 2 * u); for (let c = 0; c * 32 * u < vw + 32 * u; c++) img(treeBand(c % 6), c * 32 * u, railY + T + 10 * u);
  // the road in from the left edge along the top, to where your vehicle stands: tarmac with kerbs, a dashed line
  { const rx1 = L.truckX + L.truckW + Math.round(0.6 * T); for (let r = 0; r < 3; r++) for (let x = 0; x < rx1; x += T) img(tarmacTile((((x / T) | 0) + r) % 5), x, L.roadY + r * T); R(0, L.roadY, rx1, 2 * u, '#e9e6dc'); R(0, L.roadY + L.roadH - 2 * u, rx1, 2 * u, '#e9e6dc'); R(rx1 - 2 * u, L.roadY, 2 * u, L.roadH, '#e9e6dc'); for (let x = 3 * u; x < rx1 - 8 * u; x += 16 * u) R(x, L.roadY + 1.5 * T - u, 8 * u, 2 * u, '#f2d24a'); }
  // the station: the landmark, on the left, its foot on the yard's floor line; the clock keeps the time; the timetable on its board; the porter; the waybill flag
  const sy = G - 96 * u; img(stationSprite(), L.sx, sy); R(L.sx, G, L.sw, 2 * u, 'rgba(30,20,10,0.25)');
  { const m = /(\d+):(\d+)\s*(AM|PM)?/i.exec(V.clock || ''); if (m) { let h = +m[1] % 12; if (/pm/i.test(m[3] || '')) h += 12; const mi = +m[2], cx = L.sx + 18 * u, cy = sy + 27 * u, ah = ((h % 12) + mi / 60) / 12 * Math.PI * 2 - Math.PI / 2, am = mi / 60 * Math.PI * 2 - Math.PI / 2;
    const hand = (a, len, w) => { for (let k = 0; k <= len; k++) R(cx + Math.cos(a) * k * u - w / 2, cy + Math.sin(a) * k * u - w / 2, w, w, '#3b2314'); }; R(cx - 3 * u, cy - 3 * u, 6 * u, 6 * u, '#fffbe8'); hand(ah, 2, u); hand(am, 3, u); R(cx - u / 2, cy - u / 2, u, u, '#3b2314'); } }
  { const bx = L.sx + 70 * u, by = sy + 58 * u; V.next.forEach((d, i) => drawText(ctx, `DAY ${d} ${V.hours}`, bx + 2 * u, by + (2 + i * 6) * u, i ? '#cfc6b0' : '#f6c453', sc, null)); }
  img(villagerSprite(8, 'down', 0), L.sx + 14 * u, G - PLAYER_H * u + 2 * u);
  hits.push({ id: 'office', x: L.sx, y: sy, w: L.sw, h: 96 * u });
  // the water tower by the line
  img(waterTower(), vw - Math.round(2.3 * T), platY + 12 * u - 44 * u);
  // the yard's pad and the stacks on it: four crates to a stack, two wide and two high, as many stacks as the yard can hold; the crane behind when bought
  const cu = L.cu, stW = 40 * cu + 6 * u, stH = 27 * cu + 4 * u, padW = Math.min(L.padR - L.padX, L.cols * stW + 8 * u), padRows = Math.ceil(L.stacks / L.cols), padH = Math.min(L.padB - L.padY, padRows * stH + 8 * u); L.padY = L.padB - padH;   // the pad sits by the platform, where the crates go on
  R(L.padX, L.padY, padW, padH, '#bdb5a2'); R(L.padX, L.padY + padH, padW, 2 * u, 'rgba(30,20,10,0.2)');   // the pad's kerb, the slabs are the slots
  const slotAt = b => [L.padX + 4 * u + (b % L.cols) * stW, L.padY + 4 * u + Math.floor(b / L.cols) * stH], stackAt = b => { const [x, y] = slotAt(b); return [x + stW / 2, y + 2 * u + 17 * cu]; };   // the stack is centred in its slot: two wide (40cu + 2u) and 27cu tall
  for (let b = 0; b < L.stacks; b++) { const [x, y] = slotAt(b); R(x, y, stW, stH, '#cfc7b4'); R(x, y, stW, u, '#d9d1be'); R(x + stW - u, y, u, stH, '#b3aa96'); R(x, y + stH - u, stW, u, '#b3aa96'); for (let i = 0; i < 5; i++) R(x + 3 * u + ((i * 37 + b * 11) % (stW - 6 * u)), y + 3 * u + ((i * 23 + b * 7) % (stH - 6 * u)), u, u, '#c4bca8');   // one slab to a slot, so the seams are the slot lines
    R(x + 2 * u, y + 2 * u, stW - 4 * u, u, '#e9e6dc'); R(x + 2 * u, y + stH - 3 * u, stW - 4 * u, u, '#e9e6dc'); R(x + 2 * u, y + 2 * u, u, stH - 4 * u, '#e9e6dc'); R(x + stW - 3 * u, y + 2 * u, u, stH - 4 * u, '#e9e6dc'); }   // the painted line inside each slab
  for (let i = 0; i < V.yard; i++) { const b = Math.floor(i / L.perSlot) % L.stacks, k = i % L.perSlot, [cx, cy] = stackAt(b), im = crateSprite(0, true, V.yardBins?.[i] ? 2 : 0), w = 20 * cu, col = k % 2, row = Math.floor(k / 2); img(im, cx - w - u + col * (w + 2 * u), cy - (row + 1) * 11 * cu - (im.height - 16) * cu + 5 * cu, cu); }   // a slot holds its share of the yard, two wide and as high as it must
  hits.push({ id: 'yard', x: L.padX, y: L.padY, w: padW, h: padH });
  if (V.crane) { const kx = L.padX + padW - Math.round(1.2 * T), top = L.padY + 4 * u - 68 * u, swing = V.craneBusy ? Math.sin(now / 140) * 6 * u : 0;   // behind the pad, the jib out over it: the sprite mirrored
    ctx.save(); ctx.translate(kx + 22 * u, 0); ctx.scale(-1, 1); img(craneSprite(), -22 * u, top); ctx.restore();
    const hx = kx + 22 * u - (8 * u + swing), hy = L.padY + (V.craneBusy ? 18 + Math.sin(now / 90) * 4 : 14) * u; R(hx - u / 2, top + 21 * u, u, hy - top - 21 * u, '#3a3a40'); R(hx - 3 * u, hy, 6 * u, 2 * u, '#3a3a40'); R(hx - 3 * u, hy, u, 4 * u, '#3a3a40'); R(hx + 2 * u, hy, u, 4 * u, '#3a3a40');
    hits.push({ id: 'crane', x: kx - 2 * u, y: top, w: 48 * u, h: 68 * u }); }
  // your vehicle, standing on the road where it stopped, its crates placed as the farm's bay places them; you beside it (not in the railway's opening scene)
  if (!V.scene) {
    const A = L.A, vy = L.vB - A.h * u, ar = AP ? 1 : 0; if (AP) { const vx = AP.left ? L.truckX + (1 - (AP.k ?? 1)) * (vw * 0.7 - L.truckW - L.truckX) : L.truckX; L = { ...L, truckX: vx - AP.off }; }   /* 680: on the approach the vehicle keeps its screen place while the scene slides (681: going home it glides out to where the drive holds it) */
    if (AP?.left) { ctx.save(); ctx.translate(2 * L.truckX + A.w * u, 0); ctx.scale(-1, 1); }   /* driving home: it faces left */
    R(L.truckX + 3 * u, L.vB - 4 * u, A.w * u - 6 * u, 5 * u, 'rgba(20,15,10,0.28)'); R(L.truckX + 6 * u, L.vB + u, A.w * u - 12 * u, 2 * u, 'rgba(20,15,10,0.16)'); img(parkedTruckSprite(V.vanLevel || 0, false), L.truckX, vy);   // a soft ground shadow under it
    { const B = { x0: 5, x1: A.bx1 }, cols2 = A.cols, rows2 = A.rowY.length, cw = (B.x1 - B.x0) / cols2, ch = Math.min(8, cw + 1);
      for (let i = 0; i < V.vanCrates; i++) { const r = Math.min(rows2 - 1, Math.floor(i / cols2)), c = cols2 - 1 - i % cols2; ctx.drawImage(crateSprite(1, true, V.vanBins?.[i] ? 2 : 0), Math.round(L.truckX + (B.x0 + c * cw) * u), Math.round(vy + A.rowY[r] * u), Math.round(cw * u), Math.round(ch * u)); } }
    img(truckFrontSprite(V.vanLevel || 0, false), L.truckX, vy); if (AP?.left) ctx.restore();   // the near wall over the crates, as the farm's bay draws it
    const cabX = L.truckX + A.cab[0] * u; if (!ar) hits.push({ id: 'van', x: L.truckX, y: vy, w: cabX - L.truckX, h: A.h * u }); hits.push({ id: 'home', x: cabX, y: vy, w: L.truckX + A.w * u - cabX, h: A.h * u });   // the bed moves crates; the cab drives home
    if (V.hover === 'home') R(cabX, vy - 3 * u, A.cab[1] * u, 2 * u, '#f6c453');
    const fim = farmerSprite(V.look, V.facing || 'left', 0, V.carrying ? 'carry' : 'idle'); if (!ar) img(fim, L.truckX - 14 * u, L.vB - PLAYER_H * u + 2 * u);
  }
  // the goods train, facing right: the engine at the right end, the wagons behind it to the left; it arrives from the left and leaves to the right
  if (V.trainX != null) {
    const tu = L.tu, base = railY + 13 * u, nose = vw - Math.round(0.5 * T) - V.trainX, loco = locoSprite(), wag = wagonSprite();
    ctx.save(); ctx.translate(nose, 0); ctx.scale(-1, 1); img(loco, 0, base - 40 * tu, tu); ctx.restore();
    const deck0 = nose - 64 * tu - 4 * tu; let x = deck0;   // the wagons back to back behind the engine
    // the load, laid from the engine end at the yard's crate size: two rows high on the short train, four on the long ones; the train has as many wagons as its full load needs (673: not the game's count, which is four a wagon)
    const rows = 4, colW = 20 * cu + u, perW = Math.max(1, Math.floor((48 * tu - 4 * u) / colW)), perWagon = perW * rows, floorY = base - 14 * tu, wagonsDrawn = Math.max(1, Math.ceil(V.wagonsN * (V.per || 4) / perWagon));   // 675: sixteen a wagon at the small size, four wide and four high; as many wagons as the train's load needs, so the whole load is in view
    for (let w = 0; w < wagonsDrawn && x > -48 * tu; w++) { x -= 48 * tu; img(wag, x, base - 20 * tu, tu); }   // 672: wagon by wagon, the columns aligned inside each; more rows on the bigger trains so the load stays in view
    const crateAt2 = i => { const w = Math.floor(i / perWagon), k = i % perWagon, wx = deck0 - (w + 1) * 48 * tu + 3 * u; return [wx + (k % perW) * colW, floorY - Math.floor(k / perW) * 11 * cu]; }; void rows;
    for (let i = 0; i < V.wagons; i++) { const im = crateSprite(0, true, V.wagonBins?.[i] ? 2 : 0), [cx2, fy] = crateAt2(i); img(im, cx2, fy - im.height * cu + 2 * cu, cu); }
    if (!V.trainX) hits.push({ id: 'train', x: Math.max(0, x), y: base - 52 * tu, w: nose - Math.max(0, x), h: 56 * tu });
    L.nextOnTrain = (() => { const [cx2, fy] = crateAt2(V.wagons); return [cx2 + 10 * cu, fy - 8 * cu]; })();
  }
  // crates on their way across
  const at = id => id === 'van' ? [L.truckX + L.truckW * 0.35, L.vB - 30 * u] : id === 'yard' ? stackAt(Math.floor(V.yard / L.perSlot) % L.stacks).map((v, i) => i ? v - 16 * cu : v) : (L.nextOnTrain || [vw - 0.5 * T - 90 * u, railY - 20 * u]);
  for (const f of V.fly || []) { const [ax, ay] = at(f.from), [bx2, by2] = at(f.to), k = f.k, x = ax + (bx2 - ax) * k, y = ay + (by2 - ay) * k - Math.sin(Math.PI * k) * 2.2 * T; img(crateSprite(0, true, f.bin ? 2 : 0), x - 10 * cu, y - 8 * cu, cu); }
  if (AP) { ctx.restore(); return []; }
  // one line along the bottom: what you point at, else the day's status (no train: when the next comes)
  { const sb = Math.max(2, u - 1), s0 = V.tip || V.status || (V.trainX == null ? `No train today. The next: day ${V.next[0]}, ${V.hours}` : ''), s1 = V.tip || V.scene ? '' : 'YOUR VEHICLE: CLICK ITS BED TO MOVE A CRATE, ITS CAB TO DRIVE HOME'; if (s0) { const w = Math.max(textWidth(s0, sb), textWidth(s1, sb)) + 8 * u, h = (s1 ? 12 : 5) * sb + 4 * u; panel(ctx, Math.round(vw / 2 - w / 2), vh - h - 4 * u, w, h, u); label(ctx, s0, vw / 2, vh - h - 2 * u, sb); if (s1) label(ctx, s1, vw / 2, vh - h - 2 * u + 7 * sb, sb, '#5a3a1e'); } }   // the way about, under the status: a size up, in the ink (673)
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

// Build 374: the road to the station, drawn from above as you drive it. Build 677 (FREIGHT-ART.md): true top-down all the
// way in the farm's 16-px art, nothing placed by chance. Build 678: the tile rows laid on the road's own rows (the road is
// three tiles, y -1.5 to 1.5, so a row is centred on a whole y), which puts the lanes, the edges and you where the model has
// them; the country kept to what reads from above (pasture, a wood, a copse, a meadow; a farm and a lane near the village); the roofs drawn
// with their courses, ridges, chimneys, porches and paths; the dashboard compact with the limit as the sign it is and the
// route named; the road runs on past the yard's wall and the station scene takes over with you driving in along its road.
import { LENGTH, ZONES, STOP_X, LIGHT_X, ROAD_HALF, KMH, VEHICLES, ZEBRA_X, CROSS_X, limitAt, lightAt, trafficAt, walkerAt, crossingAt } from '../road.js';
import { PAL, pixelDrawer, makeCanvas, ownOutline } from './palette.js';
import { drawText, textWidth } from './font.js';
import { grassTile } from './sprites.js';
const cache = new Map();
function sprite(key, w, h, draw, outline = null) {
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); if (outline === 'own') ownOutline(ctx, w, h); cache.set(key, c); return c;
}
const hash = n => { let h = (Math.floor(n) * 2654435761) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h; };
const CAR_COLS = ['#c0392b', '#2e6fb7', '#e6b33a', '#4f8a3a', '#e9e3d6'];
// ---------- the surface ----------
const TAR = '#4a4a52', TAR_W = '#53535b', TAR_D = '#43434b', LINE = '#e9e6dc';
const roadTile = (v, row) => sprite(`rdTar${v}${row}`, 16, 16, P => { P.rect(0, 0, 16, 16, TAR); for (let i = 0; i < 6; i++) P.px((i * 5 + v * 7) % 16, (i * 3 + v) % 16, i % 2 ? TAR_W : TAR_D);
  if (row === 'top') { P.rect(0, 0, 16, 2, LINE); P.rect(0, 10, 16, 4, TAR_W); } if (row === 'bot') { P.rect(0, 14, 16, 2, LINE); P.rect(0, 2, 16, 4, TAR_W); }   // the edge line, and the lane's worn band
  if (row === 'mid') P.rect(0, 7, 12, 2, '#f2d24a'); });   // the centre line: 12 on, 4 off
const shoulderTile = (v, side) => sprite(`rdSh${v}${side}`, 16, 16, P => { P.rect(0, 0, 16, 16, PAL.grass); for (let i = 0; i < 4; i++) P.px((i * 7 + v * 3) % 16, (i * 5 + v * 11) % 16, i % 2 ? PAL.grass2 : PAL.grassDark);
  if (side === 'n') { P.rect(0, 13, 16, 1, '#c9bfa6'); P.rect(0, 14, 16, 2, '#8f7a52'); P.px(3 + v % 5, 14, '#a68d5f'); } else { P.rect(0, 0, 16, 2, '#8f7a52'); P.rect(0, 2, 16, 1, '#c9bfa6'); P.px(11 - v % 5, 1, '#a68d5f'); } });   // a pale kerb line and an earth shoulder
export const gravelTile = v => sprite(`rdGravel${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#bdb5a2'); for (let i = 0; i < 6; i++) P.px((i * 5 + v * 7) % 16, (i * 3 + v * 5) % 16, i % 2 ? '#cfc7b4' : '#a89f8c'); });
const paveTile = (v, side) => sprite(`rdPave${v}${side}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#cfc7b4'); P.rect(7, 0, 1, 16, '#bdb4a0'); P.rect(0, 7, 16, 1, '#bdb4a0');
  if (side === 'n') { P.rect(0, 14, 16, 2, '#a59c88'); P.rect(0, 13, 16, 1, '#e3dccb'); } else { P.rect(0, 0, 16, 2, '#a59c88'); P.rect(0, 2, 16, 1, '#e3dccb'); } });   // slabs with a kerb at the road
// ---------- the country, from above ----------
// 682: the grass in eight variants, each in one of four orientations by the hash, so no two neighbours match; and what lies on
// the country grass by the hash: a tuft, a stone, a bare patch
const ground = h => { const v = h % 8, o = (h >>> 3) % 4; return sprite(`rdGround${v}${o}`, 16, 16, (P, ctx) => { const g = grassTile(v, 1, 0); ctx.save(); ctx.translate(o & 1 ? 16 : 0, o & 2 ? 16 : 0); ctx.scale(o & 1 ? -1 : 1, o & 2 ? -1 : 1); ctx.drawImage(g, 0, 0); ctx.restore(); }); };
const tuft = () => sprite('rdTuft', 7, 6, P => { for (const [x, y] of [[1, 3], [2, 1], [3, 2], [4, 0], [5, 2], [6, 3]]) { P.px(x, y, '#3f7a3a'); P.px(x, y + 1, '#2f6a2e'); } P.rect(1, 5, 5, 1, '#2f6a2e'); });
const stone = () => sprite('rdStone', 6, 5, P => { P.rect(1, 0, 4, 4, '#a9a398'); P.rect(0, 1, 6, 3, '#a9a398'); P.rect(1, 0, 3, 1, '#c4bfb2'); P.rect(1, 3, 4, 1, '#7d7260'); P.rect(1, 4, 4, 1, 'rgba(20,15,10,0.3)'); }, 'own');
const bare = () => sprite('rdBare', 9, 6, P => { P.rect(1, 1, 7, 4, '#9a8458'); P.rect(0, 2, 9, 2, '#9a8458'); P.px(2, 2, '#a68d5f'); P.px(6, 3, '#8f7a52'); P.px(4, 1, '#8f7a52'); });
const railing = (len, vert) => sprite(`rdRail${len}${vert ? 'v' : 'h'}`, vert ? 3 : len, vert ? len : 3, P => { if (vert) { P.rect(1, 0, 1, len, '#3a3a40'); for (let y = 0; y < len; y += 4) P.rect(0, y, 3, 1, '#2a2a30'); } else { P.rect(0, 1, len, 1, '#3a3a40'); for (let x = 0; x < len; x += 4) P.rect(x, 0, 1, 3, '#2a2a30'); } });
const trafficLight = c => sprite(`rdTL${c}`, 7, 15, P => { P.rect(0, 0, 7, 13, '#2a2a30'); P.rect(1, 0, 5, 1, '#4a4a52'); P.disc(3, 2, 1, c === 'red' ? '#ff5a4a' : '#5a1f1a'); P.disc(3, 6, 1, c === 'amber' ? '#ffb020' : '#5a4010'); P.disc(3, 10, 1, c === 'green' ? '#4ae070' : '#1f5a2a'); if (c === 'red') P.px(3, 2, '#ffd0c8'); if (c === 'amber') P.px(3, 6, '#ffe8a0'); if (c === 'green') P.px(3, 10, '#d0ffd8'); P.rect(3, 13, 1, 2, '#4a4a52'); }, 'own');   // face on, as a top-down game shows a sign: the lit lamp bright
// 683: someone from above (head, shoulders, feet), the lamp post's head, the level crossing's pieces, the train from above
const walkerTop = (v, step, hat = 0) => sprite(`rdWalk${v}${step}${hat}`, 8, 8, P => { const c = ['#c0392b', '#2e6fb7', '#4f8a3a', '#1f3f8a'][v % 4]; P.rect(1, 2, 6, 4, c); P.px(step ? 0 : 7, 3, '#3a2a1a'); P.px(step ? 7 : 0, 4, '#3a2a1a'); if (hat === 1) { P.disc(4, 4, 3, '#e2c56a'); P.disc(4, 4, 2, '#c9a84a'); } else if (hat === 2) { P.disc(4, 4, 2, '#1f2f5a'); P.rect(2, 5, 5, 1, '#14203f'); } else { P.disc(4, 4, 2, '#e8b88a'); P.px(3, 3, '#5a3a1e'); P.px(4, 3, '#5a3a1e'); P.px(5, 4, '#5a3a1e'); } }, 'own');   // 685: hat 1 a straw hat (you), 2 a cap (the officer)
const beacon = () => sprite('rdBeacon', 7, 7, P => { P.disc(3, 3, 3, '#2a2a30'); P.disc(3, 3, 2, '#f0a020'); P.px(3, 3, '#ffe9a0'); }, 'own');   // 684: the zebra's beacon, the orange globe from above
const lampPost = lit => sprite(`rdLampPost${lit}`, 7, 7, P => { P.disc(3, 3, 3, '#4a4a52'); P.disc(3, 3, 2, lit ? '#ffe9a0' : '#9c9ca6'); if (lit) P.px(3, 3, '#ffffff'); }, 'own');
const trackV = v => sprite(`rdTrackV${v}`, 16, 16, P => { for (let y = 1; y < 16; y += 5) { P.rect(2, y, 12, 3, '#5a3a20'); P.rect(2, y, 12, 1, '#7a5230'); } P.rect(4, 0, 2, 16, '#c0c0c8'); P.rect(10, 0, 2, 16, '#c0c0c8'); P.rect(4, 0, 1, 16, '#e0e0e8'); P.rect(10, 0, 1, 16, '#e0e0e8'); P.px(1 + v % 3, 8, '#8a8478'); });   // sleepers across, rails up and down
const barrierPost = () => sprite('rdBarPost', 8, 8, P => { P.rect(1, 1, 6, 6, '#3a3a40'); P.rect(2, 2, 4, 4, '#8a8478'); P.px(3, 3, '#c4bfb2'); }, 'own');
const barrierArm = len => sprite(`rdBarArm${len}`, 3, len, P => { for (let y = 0; y < len; y++) P.rect(0, y, 3, 1, Math.floor(y / 4) % 2 ? '#f4f1ea' : '#d23a2e'); P.rect(0, 0, 3, 1, '#3a3a40'); });   // striped, lying across the lane (drawn along y; rotated when up)
const crossLight = on => sprite(`rdXL${on}`, 5, 5, P => { P.rect(0, 0, 5, 5, '#2a2a30'); P.disc(2, 2, 1, on ? '#ff4a3a' : '#5a1f1a'); if (on) P.px(2, 2, '#ffd0c8'); });
const hut = () => sprite('rdHut', 18, 14, P => { P.rect(0, 0, 18, 14, '#6e5a52'); P.rect(0, 6, 18, 1, '#4f413c'); P.rect(0, 0, 18, 1, '#82706a'); for (let y = 2; y < 14; y += 3) P.rect(0, y, 18, 1, '#5e4e48'); P.rect(13, 2, 3, 3, '#7a3a2c'); }, 'own');
const trainTop = () => sprite('rdTrainTop', 12, 80, P => { P.rect(1, 0, 10, 28, '#2f6a3a'); P.rect(1, 0, 10, 1, '#4a8a4a'); P.rect(2, 2, 8, 6, '#1f3f2a'); P.rect(3, 3, 6, 4, '#9cc7e8'); P.rect(4, 12, 4, 10, '#1f1f22'); P.rect(5, 13, 2, 3, '#3a3a40'); P.rect(1, 25, 10, 3, '#8a2a22'); for (let k = 0; k < 2; k++) { const y = 31 + k * 25; P.rect(1, y, 10, 22, '#5c6273'); P.rect(1, y, 10, 1, '#8b93a6'); P.rect(2, y + 2, 8, 18, '#4a4a52'); for (let j = 0; j < 3; j++) P.rect(3, y + 3 + j * 6, 6, 4, '#c99a5b'); P.rect(1, y + 21, 10, 1, '#3a3a40'); } for (const y of [3, 24, 33, 50, 58, 75]) { P.rect(0, y, 1, 3, '#1f1f22'); P.rect(11, y, 1, 3, '#1f1f22'); } }, 'own');   // engine first, two wagons of crates, running down the screen
// a flower on the grass, two kinds; the pond, one hand-drawn sprite four tiles by three: an earth bank with stones, the water
// lighter toward the middle, lily pads, reeds at one end
const flower = v => sprite(`rdFlower${v}`, 5, 5, P => { const c = v ? '#f6c453' : '#f4f1ea'; P.px(2, 1, c); P.px(1, 2, c); P.px(3, 2, c); P.px(2, 3, c); P.px(2, 2, v ? '#c9872a' : '#f6c453'); P.px(2, 4, '#3f7a3a'); });
const pondSprite = () => sprite('rdPond', 64, 48, P => { const ell = (cx, cy, a, b, c) => { for (let y = -b; y <= b; y++) for (let x = -a; x <= a; x++) if ((x * x) / (a * a) + (y * y) / (b * b) <= 1) P.px(cx + x, cy + y, c); };
  ell(33, 25, 30, 22, 'rgba(20,15,10,0.2)'); ell(32, 24, 30, 22, '#8f7a52'); ell(32, 24, 27, 19, '#3f7fb5'); ell(31, 23, 18, 12, '#4d8fc4'); ell(30, 22, 9, 6, '#5fa0d2');
  for (const [x, y, w] of [[8, 14, 3], [20, 4, 4], [44, 3, 3], [55, 12, 3], [52, 40, 4], [30, 44, 3], [10, 36, 3], [3, 26, 2]]) { P.rect(x, y, w, 2, '#b3a98f'); P.rect(x, y + 2, w, 1, '#7d7260'); }
  for (const [x, y] of [[16, 28], [40, 30], [24, 14]]) { P.disc(x, y, 3, '#4c8f48'); P.px(x, y, '#63a553'); P.px(x + 2, y - 2, '#3f7fb5'); }
  for (const [x, y] of [[50, 20], [53, 24], [56, 21]]) { P.rect(x, y - 6, 1, 7, '#3f7a3a'); P.px(x, y - 7, '#6a4a2a'); P.px(x, y - 8, '#6a4a2a'); }
  for (const [x, y] of [[26, 18], [36, 26], [22, 30]]) P.px(x, y, '#8cc0e8'); }, 'own');
// a crown from above: a lobed shape, its shadow on the ground to the south-east, dark under the far lobes, light on the near, an own outline
const lobes = (P, cx, cy, r, c) => { P.disc(cx, cy, r, c); P.disc(cx - r + 1, cy - 1, Math.max(2, r - 3), c); P.disc(cx + r - 1, cy + 1, Math.max(2, r - 3), c); P.disc(cx + 1, cy - r + 1, Math.max(2, r - 3), c); P.disc(cx - 1, cy + r - 1, Math.max(2, r - 3), c); };
const crown = v => sprite(`rdCrown${v}`, 24, 24, P => { const r = 6 + (v % 3); lobes(P, 13, 13, r, 'rgba(20,15,10,0.22)'); lobes(P, 11, 11, r, '#2f6a2e'); lobes(P, 10, 10, r - 1, '#4c8f48'); lobes(P, 9, 9, Math.max(2, r - 3), '#63a553'); P.px(11, 11, '#2a4f28'); P.px(12, 12, '#2a4f28'); }, 'own');
const hedgeTile = v => sprite(`rdHedge${v}`, 16, 6, P => { P.rect(0, 1, 16, 4, '#2f5a2e'); P.rect(0, 1, 16, 1, '#4c8f48'); for (let i = 0; i < 4; i++) P.px((i * 5 + v * 3) % 16, 2 + (i % 2), '#3f7a3a'); P.rect(0, 5, 16, 1, 'rgba(20,15,10,0.25)'); });
const hedgeV = v => sprite(`rdHedgeV${v}`, 6, 16, P => { P.rect(1, 0, 4, 16, '#2f5a2e'); P.rect(1, 0, 1, 16, '#4c8f48'); for (let i = 0; i < 4; i++) P.px(2 + (i % 2), (i * 5 + v * 3) % 16, '#3f7a3a'); P.rect(5, 0, 1, 16, 'rgba(20,15,10,0.25)'); });
// ---------- a roof from above ----------
// gable: the ridge along the road, the slope toward the light (north-west) lit, the other shaded, slate courses with staggered joints,
// a ridge line, a chimney with its cap, the eaves' shadow on the ground to the south-east; hip adds the end slopes; flat is a parapet
const ROOFS = { slate: ['#4f5560', '#636a78', '#363b44', '#2a2e35'], red: ['#b24a3c', '#c95f4f', '#8a3730', '#6e2a24'], brown: ['#6e5a52', '#82706a', '#4f413c', '#3e322e'], green: ['#476f50', '#578462', '#34523b', '#28402e'] };
function roof(R, x, y, w, h, kind, col, u, o = {}) {
  const [m, l, d, dd] = ROOFS[col] || ROOFS.slate, c = 3 * u;   // c: a course
  R(x + 3 * u, y + 3 * u, w, h, 'rgba(20,15,10,0.28)');
  if (kind === 'flat') { R(x, y, w, h, '#8a8478'); R(x + 2 * u, y + 2 * u, w - 4 * u, h - 4 * u, '#a19b8f'); R(x, y, w, u, '#c4bfb2'); R(x, y, u, h, '#c4bfb2'); R(x + w - u, y, u, h, '#5e5852'); R(x, y + h - u, w, u, '#5e5852');
    for (let yy = y + 4 * u; yy < y + h - 4 * u; yy += 4 * u) R(x + 2 * u, yy, w - 4 * u, u, '#958f83'); R(x + w - 12 * u, y + 4 * u, 6 * u, 4 * u, '#5c6273'); R(x + w - 11 * u, y + 5 * u, 4 * u, 2 * u, '#9cc7e8'); return; }   // the felt's seams, a skylight
  const half = Math.round(h / 2 / c) * c;
  R(x, y, w, half, l); R(x, y + half, w, h - half, m);
  for (let i = 1, yy = y + c; yy < y + h; yy += c, i++) { if (yy === y + half) continue; R(x, yy, w, u, yy < y + half ? m : d); for (let xx = x + (i % 2) * 3 * u; xx < x + w; xx += 6 * u) R(xx, yy - c + u, u, c - u, yy < y + half ? m : d); }   // the courses and their joints
  R(x, y + half - u, w, 2 * u, dd); R(x, y + half, w, u, '#b9b3a6');   // the ridge, its tiles catching the light
  if (kind === 'hip') for (let k = 0; k < half; k += u) { R(x + k, y + k, u, h - 2 * k, k % c ? d : dd); R(x + w - u - k, y + k, u, h - 2 * k, k % c ? d : dd); }
  R(x, y, w, u, dd); R(x, y + h - u, w, u, dd); R(x, y, u, h, dd); R(x + w - u, y, u, h, dd);   // the eaves' edge
  if (o.chimney !== false) { const cx = x + w - 9 * u; R(cx + u, y + 3 * u, 5 * u, 5 * u, 'rgba(20,15,10,0.3)'); R(cx, y + 2 * u, 5 * u, 5 * u, '#7a3a2c'); R(cx, y + 2 * u, 5 * u, u, '#9a4a38'); R(cx + u, y + 3 * u, 3 * u, 3 * u, '#2a2a30'); }
  if (o.porch) { const px = x + Math.round(w * o.porch), py = o.south ? y + h : y - 4 * u; R(px - 3 * u, py, 6 * u, 4 * u, o.south ? d : dd); R(px - 3 * u, py, 6 * u, u, l); }   // a porch roof over the door, on the road side
}
// ---------- the vehicles, from above, facing +x; the body centred in the frame, the shadow drawn by the scene ----------
const carTop = look => sprite(`rdCar${look}`, 20, 10, P => { const c = CAR_COLS[look % CAR_COLS.length]; P.rect(0, 1, 20, 8, c); P.rect(1, 1, 18, 1, 'rgba(255,255,255,0.3)'); P.rect(12, 2, 4, 6, '#9cc7e8'); P.rect(5, 2, 3, 6, '#8ab4d6'); P.rect(0, 1, 2, 8, 'rgba(0,0,0,0.25)'); P.rect(18, 2, 2, 2, '#ffe9a0'); P.rect(18, 6, 2, 2, '#ffe9a0'); for (const [x, y] of [[3, 0], [15, 0], [3, 9], [15, 9]]) P.rect(x, y, 3, 1, '#1f1f22'); }, 'own');
const tractorTop = () => sprite('rdTractor', 18, 11, P => { P.rect(0, 2, 11, 7, '#3f8a3a'); P.rect(11, 3, 7, 5, '#2f6a2a'); P.rect(0, 0, 5, 2, '#1f1f22'); P.rect(0, 9, 5, 2, '#1f1f22'); P.rect(13, 1, 3, 2, '#1f1f22'); P.rect(13, 8, 3, 2, '#1f1f22'); P.rect(5, 3, 4, 5, '#f6c453'); P.px(17, 4, '#ffe9a0'); P.px(17, 6, '#ffe9a0'); }, 'own');
export const policeTop = (lit = 0) => sprite(`rdCop${lit}`, 20, 10, P => { P.rect(0, 1, 20, 8, '#f2f2f2'); P.rect(7, 1, 6, 8, '#1f3f8a'); P.rect(13, 2, 3, 6, '#9cc7e8'); P.rect(4, 2, 3, 6, '#9cc7e8'); if (lit === 1) { P.rect(9, 2, 2, 6, '#ff5a4a'); P.rect(9, 3, 1, 4, '#ffd0c8'); } else if (lit === 2) { P.rect(9, 2, 2, 6, '#5a8aff'); P.rect(9, 3, 1, 4, '#d0e0ff'); } else { P.rect(9, 2, 2, 3, '#2f6fe0'); P.rect(9, 5, 2, 3, '#e03a3a'); } for (const [x, y] of [[3, 0], [15, 0], [3, 9], [15, 9]]) P.rect(x, y, 3, 1, '#1f1f22'); }, 'own');   // the bar: blue forward half, red back half; lit 1 = red bright, 2 = blue bright
export function mineTop(kind, load, slots, crew = 1) {
  const [L, W] = kind === 'lorry' ? [42, 18] : kind === 'van' ? [30, 16] : [26, 14];
  return sprite(`rdMine${kind}:${load}:${slots}:${crew}`, L, W, P => {
    const cab = kind === 'lorry' ? 9 : 8, body = L - cab - 2;
    P.rect(L - cab, 1, cab, W - 2, '#4f8fcf'); P.rect(L - cab, 1, cab, 1, '#7fb4e6'); P.rect(L - cab + 2, 3, 3, W - 6, PAL.window);
    for (let k = 0; k < Math.min(3, crew); k++) { const y = 3 + Math.round((k + 0.5) * (W - 6) / Math.min(3, crew)) - 1; P.rect(L - cab + 2, y, 2, 2, k ? '#c8553d' : '#d9a84e'); }   /* Build 694: a hat in the window for each of you in the cab */ P.rect(L - 2, 2, 2, 2, '#ffe9a0'); P.rect(L - 2, W - 4, 2, 2, '#ffe9a0');
    for (const [x, y] of [[L - cab + 1, 0], [L - cab + 1, W - 1], [3, 0], [3, W - 1], ...(kind === 'lorry' ? [[10, 0], [10, W - 1]] : [])]) P.rect(x, y, 4, 1, '#1f1f22');
    if (kind === 'van') { P.rect(0, 1, body, W - 2, '#e9e3d6'); P.rect(0, 1, body, 1, '#ffffff'); P.rect(0, W - 2, body, 1, '#b8b0a0'); P.rect(Math.round(body * 0.3), Math.round(W * 0.35), Math.round(body * 0.4), 4, '#3b7a3a'); return; }
    P.rect(0, 1, body, W - 2, kind === 'lorry' ? '#5c6273' : PAL.wood); P.rect(0, 1, body, 1, kind === 'lorry' ? '#8b93a6' : PAL.woodLight); P.rect(0, W - 2, body, 1, kind === 'lorry' ? '#3a3a40' : PAL.woodDark);
    const per = Math.max(1, Math.round(slots / 2)), cw = Math.max(3, Math.floor((body - 2) / per)), ch = Math.floor((W - 4) / 2);
    for (let i = 0; i < load; i++) { const c = i % per, r = Math.floor(i / per) % 2, x = 1 + c * cw, y = 2 + r * ch; P.rect(x, y, cw - 1, ch - 1, '#c99a5b'); P.rect(x, y, cw - 1, 1, '#e0b878'); P.rect(x, y + ch - 2, cw - 1, 1, '#8c5a2b'); }
  }, 'own');
}
const stopSign = () => sprite('rdStop', 13, 13, P => { const oct = (r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.abs(x) + Math.abs(y) <= r + Math.floor(r / 2)) P.px(6 + x, 6 + y, c); }; oct(5, '#f4f1ea'); oct(4, '#d23a2e'); P.rect(4, 6, 5, 1, '#f4f1ea'); }, 'own');   // the stop sign face on: a red octagon, a white rim, a white bar for its word
// the limit as the sign it is: a white disc, a red ring, the number dark; painted flat on the road, and on the dashboard
const roundel = n => sprite(`rdRound${n}`, 16, 16, (P, ctx) => { P.disc(8, 8, 7, '#d23a2e'); P.disc(8, 8, 5, '#f4f1ea'); drawText(ctx, String(n), 8 - Math.floor((String(n).length * 4 - 1) / 2), 6, '#2a2a30', 1, null); });
// ---------- the HUD pieces, as the DOM panels are: cream in a dark frame with a wood ring and a shadow ----------
function panel(ctx, x, y, w, h, u) { const R = (a, b, c, d, e) => { ctx.fillStyle = e; ctx.fillRect(Math.round(a), Math.round(b), Math.round(c), Math.round(d)); }; R(x + 2 * u, y + 2 * u, w, h, 'rgba(0,0,0,0.25)'); R(x - 2 * u, y - 2 * u, w + 4 * u, h + 4 * u, '#3b2314'); R(x - u, y - u, w + 2 * u, h + 2 * u, '#8c5a2b'); R(x, y, w, h, '#3b2314'); R(x + u, y + u, w - 2 * u, h - 2 * u, '#f5e6c3'); }
// 683: how dark it is by the game's hour: dusk from 19, night from 21 to 5, dawn to 6
export function nightAlpha(h) { if (h == null) return 0; if (h >= 21 || h < 5) return 0.62; if (h >= 19) return 0.62 * (h - 19) / 2; if (h < 6) return 0.62 * (6 - h); return 0; }
const NIGHT = { c: null, w: 0, h: 0 }; function nightLayer(w, h) { if (!NIGHT.c || NIGHT.w !== w || NIGHT.h !== h) { const c = document.createElement('canvas'); c.width = w; c.height = h; NIGHT.c = c; NIGHT.w = w; NIGHT.h = h; } return NIGHT.c; }
const lampsAt = (x0, x1) => { const out = []; for (let x = 64; x <= 116; x += 6) if (x >= x0 && x <= x1) out.push([x, (x / 6) % 2 ? 1.75 : -2.15]); return out; };   // every six tiles, kerb by kerb
const label = (ctx, s, cx, y, sc, col = '#3b2314') => drawText(ctx, s, Math.round(cx - textWidth(s, sc) / 2), y, col, sc, null);
const houseIcon = () => sprite('rdHouseI', 10, 9, P => { P.rect(1, 4, 8, 5, '#e4cfa4'); P.rect(0, 1, 10, 3, '#b84a3c'); P.rect(4, 6, 2, 3, PAL.door); }, 'own');
const stationIcon = () => sprite('rdStationI', 12, 9, P => { P.rect(0, 2, 12, 5, '#a8382c'); P.rect(0, 0, 12, 2, '#4a4f5a'); P.rect(0, 7, 12, 2, '#5c6273'); P.px(2, 8, '#1f1f22'); P.px(9, 8, '#1f1f22'); }, 'own');

// ---------- the country's segments: sixteen tiles each, drawn by hand, each side of the road its own run ----------
const SEG = 16, FY = ROAD_HALF + 2;   // FY: the field's edge, two tiles out from the road (a shoulder row and a verge row between)
const COUNTRY = ['wood', 'copse', 'meadow'];   // nature, from the farm's gate, with no hedges: a wood, a copse on open grass, a meadow
const NEAR = { 3: ['homes', 'homes'], 7: ['homes', 'homes'], 9: ['crossing', 'crossing'] };   // 683: the level crossing's segment, 144-159   // the segment before the village and the one after: houses set back in hedged gardens
function segmentAt(x, side) { const k = Math.floor(x / SEG); if (NEAR[k]) return { kind: NEAR[k][side > 0 ? 1 : 0], x0: k * SEG, v: 0 }; const h = hash(k * 2 + (side > 0 ? 1 : 0) + 11); let i = h % COUNTRY.length; const prev = hash((k - 1) * 2 + (side > 0 ? 1 : 0) + 11) % COUNTRY.length; if (i === prev) i = (i + 1) % COUNTRY.length; if (side > 0 && i === segmentAt(x, -1).kindIndex) i = (i + 1) % COUNTRY.length; return { kind: COUNTRY[i], kindIndex: i, x0: k * SEG, v: h >>> 4 }; }   // never the same kind on both sides, nor twice running
export function drawRoad(ctx, vw, vh, d, now, opts = {}) {
  // 685: after the pull-over the road plays the arrest out: you into the police car (swap), both cars driven off to the village's
  // police station (driven), a fade, and the yard, where the officer walks you to the door. The camera follows the police car
  const C0 = opts.caught && !opts.onlyHud ? opts.caught : null, CS = !C0 ? null : C0.t < 4.4 ? 'stop' : C0.t < 7.4 ? 'swap' : C0.t < 13.4 ? 'driven' : C0.t < 13.9 ? 'fade' : 'yard';
  const dirTo = Math.sign(109 - d.x) || 1, cutS = CS === 'driven' ? 6 * (C0.t - 7.4) : CS === 'fade' ? 36 : 0;
  const cx0 = CS === 'yard' ? 109 : CS === 'driven' || CS === 'fade' ? d.x + dirTo * cutS : d.x, cdir = CS === 'yard' ? 1 : CS === 'driven' || CS === 'fade' ? dirTo : d.dir, cyo = CS === 'yard' ? -2.6 : 0;
  const T = opts.T || 64, u = T / 16, sc = Math.max(1, Math.round(u / 2)), camX = cx0 - (cdir > 0 ? 0.3 : 0.7) * vw / T, camY = -vh / T / 2 + cyo, sx = x => (x - camX) * T, sy = y => (y - camY) * T;
  const VX = CS === 'driven' || CS === 'fade' ? cx0 - dirTo * 2.6 : CS === 'yard' ? 110.3 : d.x, VY = CS === 'driven' || CS === 'fade' ? 0.75 * dirTo : CS === 'yard' ? -4 : d.y;   // where your vehicle is drawn
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); };
  const img = (im, x, y, k = u) => ctx.drawImage(im, Math.round(x), Math.round(y), im.width * k, im.height * k);
  const tile = (im, x, y) => img(im, sx(x), sy(y - 0.5));   // a ground tile by its row's centre y
  ctx.imageSmoothingEnabled = false;
  const x0 = Math.floor(camX) - 3, x1 = Math.ceil(camX + vw / T) + 3, r0 = Math.floor(camY) - 1, r1 = Math.ceil(camY + vh / T) + 1;
  if (!opts.onlyHud) {   // the world (680: skipped on the station's approach, which the station's painter draws)
  const inVillage = x => x >= ZONES[1].x0 && x < ZONES[1].x1, onRoad = x => x >= -3, sideRoad = (x, y) => (x === STOP_X + 1 || x === STOP_X + 2) || (y < 0 && (x === 88 || x === 89));   // the village's side roads cross the pavement
  // the ground, a row at a time: rows -1, 0, 1 are the road; row ±2 the shoulder or the pavement; the fields from row ±4 behind a hedge at ±3.5
  for (let x = x0; x <= x1; x++) for (let y = r0; y <= r1; y++) {
    const side = y < 0 ? -1 : 1, out = Math.abs(y) - 2;   // out: rows from the road's edge
    let im;
    if (x === CROSS_X && Math.abs(y) > 1) im = trackV(hash(y * 7) % 3);   // 683: the line across the fields at the level crossing
    else if (onRoad(x) && Math.abs(y) <= 1) im = roadTile(hash(x * 31 + y * 17) % 7, y === 0 ? 'mid' : inVillage(x) && sideRoad(x, y * 2) ? 'none' : y < 0 ? 'top' : 'bot');   // the edge line breaks at a junction's mouth
    else if (inVillage(x) && out === 0) im = sideRoad(x, y) ? roadTile(hash(x * 3 + y) % 7, 'none') : paveTile(hash(x * 13 + y) % 4, side < 0 ? 'n' : 's');
    else if (out === 0 && onRoad(x)) im = shoulderTile(hash(x * 13 + y) % 5, side < 0 ? 'n' : 's');
    else if (inVillage(x) || !onRoad(x)) im = ground(hash(x * 31 + y * 17));
    else { const S = segmentAt(x, side), k = S.kind, fx = x - S.x0;
      void k; void fx; im = ground(hash(x * 31 + y * 17)); }   // 681: one grass everywhere; a field is what stands on it
    tile(im, x, y);
  }
  // what stands on the fields: the hedge along the field's edge and down the segment's ends, a gate, the crowns, the farm, the poles
  for (let x = x0; x <= x1; x++) { if (inVillage(x) || !onRoad(x)) continue;
    for (const side of [-1, 1]) { const S = segmentAt(x, side), k = S.kind, fx = x - S.x0, yE = side * FY;
      if (k === 'homes') { const h = fx < 8 ? [2, 7, 3] : [9, 14, 10], [h0, h1, hx] = h;   // two houses, each in a hedged garden with a gap for the path
        if (fx >= h0 && fx <= h1 && fx !== hx + 1) img(hedgeTile(hash(x) % 4), sx(x), sy(yE) - 3 * u); if (fx === h0 || fx === h1 + 1) for (let r = 0; r < 5; r++) img(hedgeV(hash(x + r) % 4), sx(x) - 3 * u, sy(side < 0 ? yE - r - 1 : yE + r));
        if (fx === hx) { R(sx(x + 1.5) - u, sy(side < 0 ? yE - 2.3 : yE), 2 * u, 2.3 * T, '#b39f72'); roof(R, sx(x), sy(side < 0 ? yE - 4.3 : yE + 2.3), 3 * T, 2 * T, hx === 3 ? 'gable' : 'hip', side < 0 ? 'red' : 'slate', u, { porch: 0.5, south: side < 0 }); } }
      { const h3 = hash(x * 17 + side * 29 + 3); if (h3 % 9 === 0 && k !== 'wood' && !(k === 'crossing' && fx >= 5 && fx <= 7)) { const r = 1 + (h3 >>> 4) % 3, oy = side < 0 ? yE - r + 0.2 : yE + r - 0.8; if (!(k === 'meadow' && fx >= 5 && fx <= 10 && r <= 3)) img([tuft, stone, bare][(h3 >>> 8) % 3](), sx(x) + ((h3 >>> 10) % 10) * u, sy(oy)); } }   // 682: a tuft, a stone or a bare patch here and there
      if (k === 'crossing' && fx === 8 && side < 0) img(hut(), sx(x), sy(yE - 1.6));   // the crossing keeper's hut
      if (k !== 'wood' && k !== 'homes' && !(k === 'meadow' && fx >= 5 && fx <= 10) && !(k === 'crossing' && fx >= 5 && fx <= 7) && hash(x * 23 + side * 7 + 1) % 4 !== 0) img(crown(hash(x * 3 + side) % 3), sx(x) - 4 * u + (hash(x * 5 + side) % 6) * u, sy(side < 0 ? yE - 2.6 : yE + 2.6) - 12 * u + (hash(x * 7 + side) % 5) * u);   // 682: a loose line of crowns along the far edge, so no field is empty to the view's edge
      if (k === 'meadow') { if (fx === 6) img(pondSprite(), sx(x), sy(side < 0 ? yE - 3 : yE)); for (let r = 0; r < 7; r++) { const h2 = hash(x * 11 + r * 7 + side * 5); if (h2 % 3) continue; const oy = side < 0 ? yE - 0.5 - r : yE + 0.5 + r; if (fx >= 6 && fx <= 9 && oy * side >= yE * side - 0.1 && oy * side <= yE * side + 3.1) continue; img(flower((h2 >>> 4) % 2), sx(x) + ((h2 >>> 6) % 12) * u, sy(oy) + ((h2 >>> 10) % 12) * u); } }   // flowers on the grass, the pond among them
      if (k === 'wood') for (let r = 0; r < 7; r++) { const h2 = hash(x * 7 + r * 13 + side * 3); if (h2 % 5 === 4) continue; const ox = ((h2 >>> 3) % 7) * u, oy = ((h2 >>> 7) % 7) * u; img(crown(h2 % 3), sx(x) - 6 * u + ox, sy(side < 0 ? yE + 0.2 - r * 1.05 : yE - 0.2 + r * 1.05) + oy - 12 * u); }   // crowns staggered a little, close enough to touch
      if (k === 'copse' && (fx === 2 || fx === 3 || fx === 9 || fx === 10 || fx === 11)) for (let r = 0; r < 2; r++) { const h2 = hash(x * 5 + r * 17 + side); img(crown(h2 % 3), sx(x) - 4 * u + ((h2 >>> 4) % 6) * u, sy(side < 0 ? yE - 0.4 - r * 1.3 - (fx > 5 ? 1 : 0) : yE + 0.4 + r * 1.3 + (fx > 5 ? 1 : 0)) - 12 * u); }   // open grass with two clumps of trees
    } }
  if (x1 >= ZONES[1].x0 - 8 && x0 <= ZONES[1].x1 + 8) drawVillage(ctx, R, img, tile, sx, sy, T, u, x0, x1, CS === 'yard');
  for (const [lx, ly] of lampsAt(x0, x1)) { const lit = nightAlpha(opts.hour) > 0.1; R(sx(lx) + 2 * u, sy(ly) + 2 * u, 7 * u, 7 * u, 'rgba(20,15,10,0.25)'); img(lampPost(lit ? 1 : 0), sx(lx), sy(ly)); }   // 683: the village's lamp posts at the kerb
  // 683: the zebra crossing: white bars across both lanes, a lamp post on each kerb; the level crossing: rails over the tarmac,
  // a post with its lights and barrier each side (down across your lane while closed), the train when it passes
  if (ZEBRA_X > x0 - 3 && ZEBRA_X < x1 + 3) { for (let k = 0; k < 6; k++) R(sx(ZEBRA_X - 1), sy(-1.5 + k * 0.5) + u, 2 * T, 0.5 * T - 2 * u, '#f4f1ea'); for (const [bx, by] of [[ZEBRA_X - 1.2, 1.75], [ZEBRA_X + 1.2, -2.15]]) { R(sx(bx) + 2 * u, sy(by) + 2 * u, 7 * u, 7 * u, 'rgba(20,15,10,0.25)'); img(beacon(), sx(bx), sy(by)); } }   // 684: the stripes run with the road, two tiles deep, a beacon on each kerb
  if (CROSS_X > x0 - 3 && CROSS_X < x1 + 3) { const X = crossingAt(d), closed = !!X?.closed; R(sx(CROSS_X - 0.5), sy(-1.5), T, 3 * T, TAR_D); R(sx(CROSS_X - 0.5) + 4 * u, sy(-1.5), 2 * u, 3 * T, '#c0c0c8'); R(sx(CROSS_X - 0.5) + 10 * u, sy(-1.5), 2 * u, 3 * T, '#c0c0c8'); for (let k = 0; k < 2; k++) R(sx(CROSS_X - 0.5) + (k ? 13 : 0) * u, sy(-1.5), 3 * u, 3 * T, '#9c9ca6');
    for (const [side, mine] of [[1, d.dir > 0], [-1, d.dir < 0]]) { const px = sx(CROSS_X - side * 1.6), py = sy(side * 1.55) - (side < 0 ? 8 * u : 0) + (side > 0 ? 0 : 0); img(barrierPost(), px - 4 * u, py); const on = closed && Math.floor(now / 350) % 2 === (side > 0 ? 0 : 1); img(crossLight(on), px - 2 * u, py - 6 * u * side - (side > 0 ? 0 : -u));
      if (closed) { const arm = barrierArm(22); if (side > 0) img(arm, px - u, sy(0.05)); else { ctx.save(); ctx.translate(px - u, sy(-0.05)); ctx.scale(1, -1); img(arm, 0, 0); ctx.restore(); } } else { const arm = barrierArm(22); ctx.save(); ctx.translate(px + 2 * u, side > 0 ? sy(1.6) : sy(-1.6)); ctx.rotate(side > 0 ? Math.PI / 2 : -Math.PI / 2); img(arm, 0, -u); ctx.restore(); } void mine; }
    if (X?.train) { const im = trainTop(); img(im, sx(CROSS_X - 0.5) + 2 * u, sy(X.train.head) - im.height * u); } }
  // the rules painted on the road: a limit roundel at each zone's start in your lane; the stop line and STOP; the lights' line and the lamp at the kerb
  for (const z of ZONES) { const zx = d.dir > 0 ? z.x0 : z.x1 - 1; if (zx >= x0 - 1 && zx <= x1 && zx > 0 && zx < LENGTH) img(roundel(z.limit), sx(zx), sy(0.75 * d.dir) - 8 * u); }
  { const lx = d.dir > 0 ? STOP_X : STOP_X + 4; if (lx > x0 - 6 && lx < x1 + 2) { R(sx(lx) - 2 * u, sy(d.dir > 0 ? 0.15 : -ROAD_HALF + 0.15), 3 * u, (ROAD_HALF - 0.3) * T, '#ffffff'); const s = 'STOP', w = textWidth(s, 2 * sc); drawText(ctx, s, sx(lx) - w - 6 * u, sy(0.75 * d.dir) - 5 * sc, '#ffffff', 2 * sc, null); { const im = stopSign(), x = sx(lx) - 7 * u, y = sy(d.dir > 0 ? 1.6 : -2.4); R(x + 2 * u, y + 2 * u, im.width * u, im.height * u, 'rgba(20,15,10,0.25)'); img(im, x, y); } } }
  { const lx = d.dir > 0 ? LIGHT_X : LIGHT_X + 3, c = lightAt(d.t); if (lx > x0 - 3 && lx < x1 + 3) { R(sx(lx), sy(d.dir > 0 ? 0.15 : -ROAD_HALF + 0.15), 2 * u, (ROAD_HALF - 0.3) * T, LINE); { const im = trafficLight(c); for (const [x, y] of [[sx(lx) + 2 * u, sy(1.55)], [sx(lx + (d.dir > 0 ? 3 : -3)) + 2 * u, sy(-2.45)]]) { R(x + 2 * u, y + 2 * u, im.width * u, im.height * u, 'rgba(20,15,10,0.25)'); img(im, x, y); } } ctx.fillStyle = c === 'red' ? 'rgba(224,58,58,0.18)' : c === 'amber' ? 'rgba(240,160,32,0.16)' : 'rgba(58,192,96,0.14)'; ctx.fillRect(sx(lx) - T, sy(d.dir > 0 ? 0 : -ROAD_HALF), 2 * T, ROAD_HALF * T); } }
  // the traffic, then you: the body centred on its lane, a soft shadow a little down and right
  const shadow = (x, y, w, h) => R(x - w / 2 + 2 * u, y - h / 2 + 3 * u, w, h, 'rgba(20,15,10,0.25)');
  const vehicle = (im, x, y, a) => { ctx.save(); ctx.translate(Math.round(sx(x)), Math.round(sy(y))); ctx.rotate(a); shadow(0, 0, im.width * u, im.height * u); ctx.drawImage(im, Math.round(-im.width * u / 2), Math.round(-im.height * u / 2), im.width * u, im.height * u); ctx.restore(); };
  for (const c of trafficAt(d.t, d.dir, d)) { if (c.x < x0 - 3 || c.x > x1 + 3) continue; vehicle(c.tractor ? tractorTop() : carTop(c.look), c.x, c.y, c.dir < 0 ? Math.PI : 0); }
  { const w = walkerAt(d); if (w) { const im = walkerTop(1, Math.floor(now / 220) % 2 && !w.waiting ? 1 : 0); ctx.save(); ctx.translate(Math.round(sx(w.x)), Math.round(sy(w.y))); ctx.rotate(w.facing > 0 ? Math.PI / 2 : -Math.PI / 2); shadow(0, 0, im.width * u, im.height * u); ctx.drawImage(im, Math.round(-im.width * u / 2), Math.round(-im.height * u / 2), im.width * u, im.height * u); ctx.restore(); } }
  { const jx = d.offRoad && Math.abs(d.speed) > 0.3 ? ((Math.floor(now / 60) % 3) - 1) * u : 0, jy = d.offRoad && Math.abs(d.speed) > 0.3 ? ((Math.floor(now / 90) % 3) - 1) * u : 0;   // 683: it shakes on the rough
    const mine = mineTop(['truck', 'van', 'lorry'][d.level || 0], opts.load || 0, opts.slots || 6, opts.crew || 1);
    if (CS === 'driven' || CS === 'fade') { vehicle(policeTop(1 + Math.floor(now / 140) % 2), cx0, 0.75 * dirTo, dirTo < 0 ? Math.PI : 0); vehicle(mine, VX, VY, dirTo < 0 ? Math.PI : 0); }
    else if (CS === 'yard') { vehicle(policeTop(0), 109.5, -4.1, -Math.PI / 2); vehicle(mine, VX, VY, -Math.PI / 2); }
    else { ctx.save(); ctx.translate(jx, jy); vehicle(mine, d.x, d.y, d.heading); ctx.restore(); } }
  if (CS === 'swap' || CS === 'yard') { const k = CS === 'swap' ? (C0.t - 4.4) / 2.2 : (C0.t - 13.9) / 2.6, V = VEHICLES[Math.min(VEHICLES.length - 1, d.level || 0)], px = d.x - d.dir * (V.len / 2 + 1.1), side = 0.55 * d.dir;   // the two of you between the cars, then to the station's door
    const youP = CS === 'swap' ? [[d.x, d.y + side], [px, 0.75 * d.dir + side]] : [[111.2, -4], [105.7, -2.75]], copP = CS === 'swap' ? [[px, 0.75 * d.dir + side], [d.x, d.y + side]] : [[107.8, -4], [105.2, -2.75]];
    const at = (p, kk) => [p[0][0] + (p[1][0] - p[0][0]) * kk, p[0][1] + (p[1][1] - p[0][1]) * kk], kk = Math.min(1, Math.max(0, k)), step = Math.floor(now / 200) % 2;
    if (kk < 1 || CS === 'yard') for (const [p, hat] of [[youP, 1], [copP, 2]]) { const [wx, wy] = at(p, kk), a = Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]), im = walkerTop(hat === 1 ? 0 : 3, kk < 1 ? step : 0, hat); ctx.save(); ctx.translate(Math.round(sx(wx)), Math.round(sy(wy))); ctx.rotate(a + Math.PI / 2); shadow(0, 0, im.width * u, im.height * u); ctx.drawImage(im, Math.round(-im.width * u / 2), Math.round(-im.height * u / 2), im.width * u, im.height * u); ctx.restore(); } }
  { const C = opts.caught, P = C || d.police; if (P && !(CS === 'driven' || CS === 'fade' || CS === 'yard')) { const V = VEHICLES[Math.min(VEHICLES.length - 1, d.level || 0)], e = Math.min(1, P.t / 1.4), ease = 1 - (1 - e) * (1 - e), back = -d.dir * (V.len / 2 + 1.1), px = C ? d.x + back - d.dir * 14 * (1 - ease) : d.x + back - d.dir * 10 * (1 - ease), py = 0.75 * d.dir, lit = 1 + Math.floor(now / 140) % 2;
    ctx.save(); ctx.translate(Math.round(sx(px)), Math.round(sy(py))); if (d.dir < 0) ctx.rotate(Math.PI); const im = policeTop(lit); shadow(0, 0, im.width * u, im.height * u); R(-im.width * u / 2 + 8 * u, -im.height * u / 2 - u, 4 * u, im.height * u + 2 * u, lit === 1 ? 'rgba(255,90,70,0.4)' : 'rgba(110,160,255,0.4)'); ctx.drawImage(im, Math.round(-im.width * u / 2), Math.round(-im.height * u / 2), im.width * u, im.height * u); ctx.restore(); } }   // 680: the halo is one pixel round the lit half of the bar, nothing on the road
  }   // end of the world; from here the HUD
  // 683: night on the road: the dark by the hour, your headlights ahead of you, the lamps' pools in the village
  { const a = nightAlpha(opts.hour); if (a > 0) { const dark = nightLayer(vw, vh), dc = dark.getContext('2d'); dc.globalCompositeOperation = 'source-over'; dc.clearRect(0, 0, vw, vh); dc.fillStyle = `rgba(8,10,38,${a.toFixed(3)})`; dc.fillRect(0, 0, vw, vh); dc.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r, k = 1) => { const g = dc.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${k})`); g.addColorStop(1, 'rgba(0,0,0,0)'); dc.fillStyle = g; dc.fillRect(x - r, y - r, 2 * r, 2 * r); };
      if (opts.onlyHud) { if (opts.light) hole(opts.light[0] + 3 * T, opts.light[1], 4.2 * T, 0.95); } else { const hd = CS === 'driven' || CS === 'fade' ? (dirTo < 0 ? Math.PI : 0) : CS === 'yard' ? -Math.PI / 2 : d.heading, fx = sx(VX) + Math.cos(hd) * 3.2 * T, fy = sy(VY) + Math.sin(hd) * 3.2 * T; hole(fx, fy, 4.2 * T, 0.95); hole(sx(VX), sy(VY), 1.4 * T, 0.6); for (const [lx, ly] of lampsAt(x0, x1)) hole(sx(lx) + 3.5 * u, sy(ly) + 3.5 * u, 2.2 * T, 0.8); for (const c of trafficAt(d.t, d.dir, d)) hole(sx(c.x) + c.dir * 1.2 * T, sy(c.y), 1.6 * T, 0.6); }
      ctx.drawImage(dark, 0, 0); } }
  // the dashboard, one small panel bottom-right: the speed, the limit sign, a bar against the limit, the way from the farm to the station
  const kmh = Math.round(Math.abs(d.speed) * KMH), lim = limitAt(d.x), over = kmh > lim + 5, near = kmh > lim - 5, dw = 52 * u, dh = 36 * u, bx = vw - dw - 5 * u, by = vh - dh - 5 * u;
  panel(ctx, bx, by, dw, dh, u);
  drawText(ctx, String(kmh), bx + 4 * u, by + 4 * u, over ? '#c62828' : '#3b2314', 3 * sc, null); drawText(ctx, 'KM/H', bx + 4 * u + textWidth(String(kmh), 3 * sc) + 2 * u, by + 4 * u + 10 * sc, '#8a5a2b', sc, null);
  img(roundel(lim), bx + dw - 20 * u, by + 3 * u);
  { const px = bx + 4 * u, py = by + 20 * u, pw = dw - 8 * u; R(px, py, pw, 3 * u, '#3b2314'); R(px + u, py + u, (pw - 2 * u) * Math.min(1, kmh / (lim + 20)), u, over ? '#c62828' : near ? '#e9a93a' : '#5fa14a'); R(px + u + (pw - 2 * u) * lim / (lim + 20), py, u, 3 * u, '#f5e6c3'); }
  { const px = bx + 4 * u, py = by + 30 * u, pw = dw - 8 * u, prog = Math.max(0, Math.min(1, d.x / LENGTH)), k = Math.max(1, Math.round(u / 2)); drawText(ctx, 'FARM', px, py - 5 * sc - 2 * u, '#8a5a2b', sc, null); drawText(ctx, 'STATION', px + pw - textWidth('STATION', sc), py - 5 * sc - 2 * u, '#8a5a2b', sc, null); R(px + 6 * u, py + 2 * u, pw - 13 * u, u, '#8a5a2b'); img(houseIcon(), px, py - u, k); img(stationIcon(), px + pw - 6 * u, py - u, k); R(px + 6 * u + (pw - 13 * u) * prog - u, py, 2 * u, 4 * u, '#c62828'); }
  const nearStop = d.dir > 0 ? d.x > STOP_X - 8 && d.x < STOP_X + 1 : d.x < STOP_X + 12 && d.x > STOP_X + 3, W = walkerAt(d), XX = crossingAt(d), nearZebra = W && (W.waiting || W.onRoad) && (ZEBRA_X - d.x) * d.dir > -1 && (ZEBRA_X - d.x) * d.dir < 10, nearCross = XX?.closed && (CROSS_X - d.x) * d.dir > -1 && (CROSS_X - d.x) * d.dir < 12;
  const hint = opts.hint || (d.police && !opts.caught ? 'THE POLICE ARE BEHIND YOU: PULL UP AND STOP' : nearCross ? 'TRAIN COMING: WAIT AT THE BARRIER' : nearZebra ? 'SOMEONE AT THE CROSSING: STOP FOR THEM' : nearStop ? 'STOP LINE: COME TO A FULL STOP, THEN GO' : d.offRoad === 'grass' && Math.abs(d.speed) > 0.3 ? 'OFF THE ROAD: IT IS A CRAWL OUT HERE' : null);   // 680, 683
  if (hint) { const w = textWidth(hint, sc) + 8 * u, h = 5 * sc + 4 * u; panel(ctx, vw / 2 - w / 2, 5 * u, w, h, u); label(ctx, hint, vw / 2, 7 * u, sc); }
  // Build 375: pulled over: a crash shows where they touched (sparks, then a puff); then the card. 680: no tint over the scene
  const C = opts.caught; if (C) {
    if (C.at && !opts.onlyHud) { const ax = sx(C.at.x), ay = sy(C.at.y), k = Math.min(1, C.t / 0.9), p = Math.min(1, C.t / 2.5);
      for (let i = 0; i < 5; i++) { const r = Math.round(T * (0.25 + p * 0.5) * (0.7 + (i % 3) * 0.2) / u), cx = Math.round((ax + Math.cos(i * 1.3) * T * 0.3 * (1 + p)) / u), cy = Math.round((ay - p * T * 0.6 + Math.sin(i * 1.3) * T * 0.2) / u); ctx.fillStyle = `rgba(235,235,230,${(0.75 * (1 - p * 0.6)).toFixed(2)})`; for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) ctx.fillRect((cx + xx) * u, (cy + yy) * u, u, u); }
      for (let i = 0; i < 14; i++) { const a = i * 0.45 + 0.3, r = (10 + (i % 3) * 9) * (0.3 + k * 1.7), z = (i % 3 ? 2 : 3) * u; if (k < 0.85) R(ax + Math.cos(a) * r - z / 2, ay + Math.sin(a) * r - z / 2, z, z, i % 2 ? '#ffe070' : '#ffffff'); } }
    if (CS === 'fade' || CS === 'yard') { const a = CS === 'fade' ? (C.t - 13.4) / 0.5 : Math.max(0, 1 - (C.t - 13.9) / 0.5); if (a > 0) R(0, 0, vw, vh, `rgba(0,0,0,${Math.min(1, a).toFixed(2)})`); }
    if (C.t > 1.2 && C.t < 4.4) { const lines = ['PULLED OVER', C.why, C.bail ? `BAIL: $${C.bail.toLocaleString('en-US')}` : ''].filter(Boolean), w = Math.max(...lines.map(l => textWidth(l, sc))) + 12 * u, h = lines.length * 8 * sc + 6 * u;
      panel(ctx, vw / 2 - w / 2, vh / 2 - h / 2, w, h, u); lines.forEach((l, i) => label(ctx, l, vw / 2, vh / 2 - h / 2 + 3 * u + i * 8 * sc, sc, i === 0 ? '#c62828' : '#3b2314')); }
  }
}
// the village map. North of the road: a terrace with a side street, the chapel, the police station with its car in a yard, a shop row.
// South: houses with hedged front gardens and a path to the pavement, the crossroads at the stop sign, two driveways, the park.
// Each roof: x (tile), w (tiles), depth (tiles), kind, colour, porch (0..1 along it, or none)
const NORTH = [[63, 4, 2.5, 'gable', 'slate', 0.3], [67.5, 3, 2, 'gable', 'red', 0.5], [75, 4, 2.5, 'flat', 'slate'], [79.5, 3, 2, 'gable', 'brown', 0.6], [84, 4, 2.5, 'hip', 'slate', 0.5], [95, 3, 2, 'gable', 'red', 0.5], [98.5, 4, 2, 'flat', 'slate'], [111, 3, 2.2, 'gable', 'slate', 0.4], [114.5, 3, 2.6, 'hip', 'red', 0.5]];   // the side street at 88, the chapel 90.5-94.5, the lights at 98, the police station 103-108 with its yard to 110
const SOUTH = [[64, 3, 2.2, 'gable', 'red', 0.5], [68.5, 3, 2, 'gable', 'slate', 0.4], [82, 4, 2, 'flat', 'slate'], [96, 3, 2.2, 'gable', 'brown', 0.5], [100, 3, 2, 'gable', 'slate', 0.6], [104, 4, 2.4, 'hip', 'red', 0.5], [108.5, 3, 2, 'gable', 'slate', 0.5], [112.5, 5, 3, 'hip', 'green', 0.5]];
// the chapel's tower from above: a square pyramid in four facets, lit from the north-west, the cross on top with its shadow
function tower(R, x, y, s, u) { const n = Math.round(s / u), c = n / 2; R(x + 2 * u, y + 2 * u, s, s, 'rgba(20,15,10,0.28)'); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = i + 0.5 - c, dy = j + 0.5 - c, f = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? '#636a78' : '#363b44') : (dy < 0 ? '#7a8190' : '#4f5560'); R(x + i * u, y + j * u, u, u, f); } for (let k = 0; k < n; k++) { R(x + k * u, y + k * u, u, u, '#2a2e35'); R(x + (n - 1 - k) * u, y + k * u, u, u, '#2a2e35'); }
  const cx = x + Math.round(c) * u, cy = y + Math.round(c) * u; R(cx + u, cy - 4 * u, 2 * u, 9 * u, 'rgba(20,15,10,0.35)'); R(cx - 2 * u, cy - u, 6 * u, 2 * u, 'rgba(20,15,10,0.35)'); R(cx, cy - 5 * u, 2 * u, 9 * u, '#c9a227'); R(cx - 3 * u, cy - 2 * u, 8 * u, 2 * u, '#c9a227'); R(cx, cy - 5 * u, u, 9 * u, '#e6c23a'); }
function drawVillage(ctx, R, img, tile, sx, sy, T, u, x0, x1, noYardCar = false) {
  const nY = -ROAD_HALF - 1, sY = ROAD_HALF + 1, shadowAt = (x, y, w, h) => R(x - w / 2 + 2 * u, y - h / 2 + 3 * u, w, h, 'rgba(20,15,10,0.25)');   // the pavements' outer edges
  // the side road at the crossroads (STOP_X), both ways, and the side street north at 88: tarmac with its own edge lines
  for (const [cx, up, down] of [[STOP_X + 1, true, true], [88, true, false]]) for (let y = -12; y <= 12; y++) { if (Math.abs(y) <= 1) continue; if ((y < 0 && !up) || (y > 0 && !down)) continue; if (Math.abs(y) > 2) for (let k = 0; k < 2; k++) tile(roadTile(hash(cx * 3 + y + k) % 7, 'none'), cx + k, y); R(sx(cx), sy(y - 0.5), u, T, LINE); R(sx(cx + 2) - u, sy(y - 0.5), u, T, LINE); }
  // the chapel: a steep slate roof, the tower at its road end with a cross; the police station: flat, a blue lamp over its door, its car in a yard beside
  roof(R, sx(90.5), sy(nY - 3.2), 4 * T, 2.6 * T, 'gable', 'slate', u, { chimney: false }); tower(R, sx(90.5), sy(nY - 1.3), 1.3 * T, u); R(sx(92.5) - u, sy(nY - 0.3), 2 * u, 0.3 * T, '#b39f72');
  roof(R, sx(103), sy(nY - 2.6), 5 * T, 2.2 * T, 'flat', 'slate', u); R(sx(105.3), sy(nY - 0.45), 4 * u, 4 * u, '#2f6fe0'); R(sx(105.3) + u, sy(nY - 0.45) + u, 2 * u, 2 * u, '#bfe9f7'); R(sx(105.5) - u, sy(nY - 0.3), 2 * u, 0.3 * T, '#b39f72');
  for (let y = -5; y <= -3; y++) for (let x = 108; x <= 110; x++) tile(gravelTile(hash(x * 7 + y) % 5), x, y); if (!noYardCar) { const im = policeTop(); ctx.save(); ctx.translate(Math.round(sx(109.5)), Math.round(sy(nY - 1.6))); ctx.rotate(-Math.PI / 2); img(im, -im.width * u / 2, -im.height * u / 2); ctx.restore(); }
  for (const [x, w, dpt, kind, col, porch] of NORTH) if (x + w >= x0 && x <= x1) { R(sx(x + w * (porch ?? 0.5)) - u, sy(nY - 0.3), 2 * u, 0.3 * T, '#b39f72'); roof(R, sx(x), sy(nY - dpt - 0.3), w * T, dpt * T, kind, col, u, porch != null ? { porch, south: true } : {}); }
  // south: a hedged front garden with a path from the pavement to the porch, the roof behind it
  for (const [x, w, dpt, kind, col, porch] of SOUTH) if (x + w >= x0 && x <= x1) { const gy = sY + 0.2; for (let k = 0; k < w; k++) img(hedgeTile(hash(x * 3 + k) % 4), sx(x + k), sy(gy) - 2 * u); for (let r = 0; r < 2; r++) { img(hedgeV(hash(x + r) % 4), sx(x) - 3 * u, sy(gy + r)); img(hedgeV(hash(x + r + 5) % 4), sx(x + w) - 3 * u, sy(gy + r)); }
    R(sx(x + w * (porch ?? 0.5)) - u, sy(gy) - 2 * u, 2 * u, 1.8 * T, '#b39f72'); roof(R, sx(x), sy(gy + 1.6), w * T, dpt * T, kind, col, u, porch != null ? { porch } : {}); }
  // two driveways: a strip of tarmac from the pavement up the side of the house, a car on it (north by the brown house, south by the red one)
  for (const [dx, up, look] of [[82.5, true, 1], [67, false, 3]]) { for (let r = 0; r < (up ? 2 : 3); r++) tile(roadTile(hash(dx * 3 + r) % 7, 'none'), dx, up ? -3 - r : 3 + r); R(sx(dx), sy(up ? -2.5 : 2.5) - (up ? 0 : u), T, u, '#a59c88'); const im = carTop(look); ctx.save(); ctx.translate(Math.round(sx(dx + 0.5)), Math.round(sy(up ? -3.6 : 4.2))); ctx.rotate(up ? -Math.PI / 2 : Math.PI / 2); shadowAt(0, 0, im.width * u, im.height * u); img(im, -im.width * u / 2, -im.height * u / 2); ctx.restore(); }
  { const px = 87, pw = 8; R(sx(px + 0.4), sy(sY + 0.5), pw * T - 0.8 * T, 0.4 * T, '#b39f72'); R(sx(px + 3.7), sy(sY + 0.5), 0.4 * T, 3.4 * T, '#b39f72'); img(pondSprite(), sx(px + 4.2), sy(sY + 1.3)); for (let i = 0; i < 14; i++) { const h2 = hash(i * 13 + 5); img(flower(i % 2), sx(px + 0.5 + (h2 % 7) * 0.45) , sy(sY + 1 + ((h2 >>> 4) % 9) * 0.35)); }
    for (const [cx, cy, v] of [[px + 1.2, sY + 1.6, 0], [px + 2.4, sY + 2.9, 1], [px + 1, sY + 3.6, 2], [px + 7, sY + 3.2, 1]]) img(crown(v), sx(cx) - 12 * u, sy(cy) - 12 * u);
    img(railing(56, false), sx(px), sy(sY + 0.1)); img(railing(56, false), sx(px + 4.4), sy(sY + 0.1)); img(railing(16 * 8, false), sx(px), sy(sY + 4.5)); img(railing(72, true), sx(px), sy(sY + 0.1)); img(railing(72, true), sx(px + pw) - 3 * u, sy(sY + 0.1)); R(sx(px + 3.7), sy(sY + 0.1), 0.4 * T, 0.4 * T, '#b39f72'); }   // the park: lawn, paths, a pond, four trees; 682: railed all round, the gate where the path meets the pavement
}

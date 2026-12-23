// Build 374: the road to the station, drawn from above as you drive it. Build 668 (Cillian: it looked like nothing else in
// the game): drawn again in 16-px pixel art at the game's scale, the way the farm is: tarmac tiles with a white edge and a
// yellow dashed line, grass verges with the farm's trees and flowers, the village as cottages and a shop on pavements,
// its stop sign, its lights and the police station, the farm's gate and signpost at the start, the goods office at the
// end; the traffic and your vehicle as top-down sprites; a dashboard on a cream plank with a pixel dial.
import { LENGTH, ZONES, STOP_X, LIGHT_X, POLICE_X, ROAD_HALF, KMH, VEHICLES, limitAt, lightAt, trafficAt } from '../road.js';
import { PAL, pixelDrawer, makeCanvas, ownOutline } from './palette.js';
import { drawText, textWidth } from './font.js';
import { treeSprite, fenceSprite, roadSignSprite } from './sprites.js';
import { officeSprite } from './station.js';
const cache = new Map();
function sprite(key, w, h, draw, outline = null) {
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); if (outline === 'own') ownOutline(ctx, w, h); cache.set(key, c); return c;
}
const hash = n => { let h = (Math.floor(n) * 2654435761) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h; };   /* unsigned, so a verge west of the gate never indexes below zero */
const CAR_COLS = ['#c0392b', '#2e6fb7', '#e6b33a', '#4f8a3a', '#e9e3d6'];
// ---------- the ground ----------
const TAR = '#4a4a52', TAR2 = '#52525a', TAR3 = '#42424a';
const grassTile = v => sprite(`rdGrass${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, [PAL.grass, PAL.grass2, PAL.grass3][v % 3]); for (let i = 0; i < 5; i++) P.px((i * 7 + v * 3) % 16, (i * 5 + v * 11) % 16, i % 2 ? PAL.grass2 : PAL.grassDark); if (v % 7 === 3) { P.px(5, 9, '#f6c453'); P.px(11, 4, '#f4f1ea'); } });
const roadTile = (v, edge) => sprite(`rdTar${v}${edge}`, 16, 16, P => { P.rect(0, 0, 16, 16, TAR); for (let i = 0; i < 6; i++) P.px((i * 5 + v * 7) % 16, (i * 3 + v) % 16, i % 2 ? TAR2 : TAR3);
  if (edge === 'top') { P.rect(0, 0, 16, 1, '#6a6a72'); P.rect(0, 1, 16, 2, '#e9e6dc'); } if (edge === 'bot') { P.rect(0, 13, 16, 2, '#e9e6dc'); P.rect(0, 15, 16, 1, '#6a6a72'); } if (edge === 'mid') P.rect(2, 7, 8, 2, '#f2d24a'); });
const paveTile = v => sprite(`rdPave${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#cfc7b4'); P.rect(0, 0, 16, 1, '#e3dccb'); P.rect(0, 15, 16, 1, '#b3aa96'); P.rect(v % 2 ? 7 : 11, 0, 1, 16, '#b3aa96'); P.px(3 + v % 4, 6, '#bdb4a0'); });
const kerbTop = () => sprite('rdKerbT', 16, 16, P => { P.rect(0, 0, 16, 16, '#cfc7b4'); P.rect(0, 0, 16, 1, '#e3dccb'); P.rect(7, 0, 1, 16, '#b3aa96'); P.rect(0, 13, 16, 2, '#a59c88'); P.rect(0, 15, 16, 1, '#6e665a'); });
const kerbBot = () => sprite('rdKerbB', 16, 16, P => { P.rect(0, 0, 16, 16, '#cfc7b4'); P.rect(0, 0, 16, 1, '#e3dccb'); P.rect(0, 1, 16, 1, '#a59c88'); P.rect(9, 0, 1, 16, '#b3aa96'); P.rect(0, 15, 16, 1, '#b3aa96'); });
// ---------- the village ----------
const COTTAGES = [['#e4cfa4', '#c8b088', '#b84a3c', '#8f3730'], ['#d9c7b2', '#bba894', '#6a5650', '#4e403b'], ['#c9a46b', '#a88a5a', '#4a6b8a', '#355068']];
const cottageSprite = v => sprite(`rdCot${v}`, 40, 44, P => {
  const [wall, wallD, roof, roofD] = COTTAGES[v % 3];
  P.rect(2, 14, 36, 26, wall); P.rect(2, 14, 36, 1, '#f7efe0'); P.rect(2, 38, 36, 2, wallD); for (let y = 20; y < 38; y += 6) P.px(4 + (y % 12 ? 5 : 0), y, wallD);   // the wall
  P.rect(0, 2, 40, 13, roof); P.rect(0, 2, 40, 1, '#d9705e'); P.rect(0, 14, 40, 1, roofD); for (let y = 4; y < 14; y += 3) for (let x = (y % 2) * 3; x < 40; x += 6) P.px(x, y, roofD);   // the roof, its tiles
  P.rect(28, 0, 5, 6, wallD); P.rect(28, 0, 5, 1, wall);   // the chimney
  P.rect(16, 24, 8, 16, PAL.door); P.rect(17, 25, 6, 14, '#6e4a28'); P.px(22, 32, PAL.gold);   // the door
  for (const x of [5, 29]) { P.rect(x, 22, 7, 8, '#f5e6c3'); P.rect(x + 1, 23, 5, 6, PAL.window); P.rect(x + 1, 23, 5, 1, '#dff3ff'); P.rect(x + 3, 23, 1, 6, '#f5e6c3'); P.rect(x, 30, 7, 1, wallD); }   // the windows
  P.rect(0, 40, 40, 4, 'rgba(30,20,10,0.25)');
}, 'own');
const shopSprite = () => sprite('rdShop', 48, 44, (P, ctx) => {
  P.rect(2, 12, 44, 28, '#f1e2c2'); P.rect(2, 12, 44, 1, '#fff8e8'); P.rect(2, 38, 44, 2, '#d6c3a0');
  P.rect(0, 2, 48, 11, '#4a4f5a'); P.rect(0, 2, 48, 1, '#6a7080'); P.rect(0, 12, 48, 1, '#2f333b'); for (let y = 4; y < 12; y += 3) for (let x = (y % 2) * 4; x < 48; x += 8) P.px(x, y, '#3d424c');
  P.rect(4, 15, 40, 7, '#2f5a3a'); P.rect(5, 16, 38, 5, '#f5e6c3'); drawText(ctx, 'STORES', 12, 17, '#2f5a3a', 1, null);   // the fascia
  for (let x = 2; x < 46; x++) { const red = Math.floor((x - 2) / 5) % 2 === 0; P.rect(x, 22, 1, 4, red ? '#b8473a' : '#f7f1e6'); if (x % 5 < 2) P.px(x, 26, red ? '#b8473a' : '#f7f1e6'); }   // the awning
  P.rect(6, 28, 16, 10, '#2a1e18'); P.rect(7, 29, 14, 8, PAL.window); P.rect(7, 29, 14, 1, '#dff3ff'); P.rect(10, 33, 3, 2, '#c8553d'); P.rect(15, 33, 3, 2, '#f6c453');   // the window, goods in it
  P.rect(30, 26, 9, 14, PAL.door); P.rect(31, 27, 7, 12, '#6e4a28'); P.rect(32, 29, 5, 4, PAL.window); P.px(37, 34, PAL.gold);   // the door
  P.rect(0, 40, 48, 4, 'rgba(30,20,10,0.25)');
}, 'own');
const policeSprite = () => sprite('rdPolice', 64, 52, (P, ctx) => {
  P.rect(2, 16, 60, 32, '#5a6f93'); P.rect(2, 16, 60, 1, '#8aa0c4'); P.rect(2, 46, 60, 2, '#3f5070'); for (let y = 20; y < 46; y += 4) { P.rect(2, y, 60, 1, '#4b5f82'); for (let x = (y / 4) % 2 ? 2 : 6; x < 62; x += 8) P.px(x, y + 2, '#4b5f82'); }   // blue brick
  P.rect(0, 4, 64, 13, '#4a4f5a'); P.rect(0, 4, 64, 1, '#6a7080'); P.rect(0, 16, 64, 1, '#2f333b'); for (let y = 6; y < 16; y += 3) for (let x = (y % 2) * 4; x < 64; x += 8) P.px(x, y, '#3d424c');
  P.rect(26, 18, 28, 8, '#1f2f5a'); P.rect(27, 19, 26, 6, '#f5e6c3'); drawText(ctx, 'POLICE', 29, 20, '#1f2f5a', 1, null);   // the sign
  P.rect(8, 30, 10, 18, PAL.door); P.rect(9, 31, 8, 16, '#2f3f66'); P.rect(10, 33, 6, 5, PAL.window); P.px(16, 40, PAL.gold);   // the door
  P.rect(12, 20, 2, 8, '#2a2a30'); P.rect(10, 18, 6, 5, '#2a2a30'); P.rect(11, 19, 4, 3, '#4a90e8'); P.px(12, 19, '#bfe9f7');   // the blue lamp
  for (const x of [26, 46]) { P.rect(x, 30, 10, 9, '#f5e6c3'); P.rect(x + 1, 31, 8, 7, PAL.window); P.rect(x + 1, 31, 8, 1, '#dff3ff'); P.rect(x + 4, 31, 1, 7, '#f5e6c3'); }
  P.rect(0, 48, 64, 4, 'rgba(30,20,10,0.25)');
}, 'own');
// ---------- the signs ----------
const limitSign = n => sprite(`rdLimit${n}`, 12, 20, (P, ctx) => { P.rect(5, 11, 2, 9, PAL.metalDark); P.disc(6, 6, 6, '#d23a2a'); P.disc(6, 6, 4, '#ffffff'); drawText(ctx, String(n), 6 - Math.floor((String(n).length * 4 - 1) / 2), 4, '#1d1d1d', 1, null); }, 'own');
const stopSign = () => sprite('rdStop', 18, 24, (P, ctx) => { P.rect(8, 15, 2, 9, PAL.metalDark); P.rect(4, 0, 10, 16, '#d23a2a'); P.rect(2, 2, 14, 12, '#d23a2a'); P.rect(0, 4, 18, 8, '#d23a2a'); P.rect(5, 1, 8, 1, '#ff6a5a'); drawText(ctx, 'STOP', 2, 6, '#ffffff', 1, null); }, 'own');
const lightSprite = c => sprite(`rdLight${c}`, 8, 20, P => { P.rect(3, 15, 2, 5, PAL.metalDark); P.rect(0, 0, 8, 15, '#2a2a30'); P.rect(0, 0, 8, 1, '#4a4a52'); for (const [k, col, id] of [[0, '#e03a3a', 'red'], [1, '#f0a020', 'amber'], [2, '#3ac060', 'green']]) P.disc(4, 2 + k * 5, 1, c === id ? col : '#444'); }, 'own');
// ---------- the vehicles, from above, facing +x ----------
const carTop = look => sprite(`rdCar${look}`, 20, 10, P => { const c = CAR_COLS[look % CAR_COLS.length]; P.rect(0, 1, 20, 8, c); P.rect(1, 1, 18, 1, 'rgba(255,255,255,0.3)'); P.rect(12, 2, 4, 6, '#9cc7e8'); P.rect(5, 2, 3, 6, '#8ab4d6'); P.rect(0, 1, 2, 8, 'rgba(0,0,0,0.25)'); P.rect(18, 2, 2, 2, '#ffe9a0'); P.rect(18, 6, 2, 2, '#ffe9a0'); for (const [x, y] of [[3, 0], [15, 0], [3, 9], [15, 9]]) P.rect(x, y, 3, 1, '#1f1f22'); }, 'own');
const tractorTop = () => sprite('rdTractor', 18, 11, P => { P.rect(0, 2, 11, 7, '#3f8a3a'); P.rect(11, 3, 7, 5, '#2f6a2a'); P.rect(0, 0, 5, 2, '#1f1f22'); P.rect(0, 9, 5, 2, '#1f1f22'); P.rect(13, 1, 3, 2, '#1f1f22'); P.rect(13, 8, 3, 2, '#1f1f22'); P.rect(5, 3, 4, 5, '#f6c453'); P.px(17, 4, '#ffe9a0'); P.px(17, 6, '#ffe9a0'); }, 'own');
const policeTop = () => sprite('rdCop', 20, 10, P => { P.rect(0, 1, 20, 8, '#f2f2f2'); P.rect(7, 1, 6, 8, '#1f3f8a'); P.rect(13, 2, 3, 6, '#9cc7e8'); P.rect(4, 2, 3, 6, '#9cc7e8'); P.rect(9, 2, 2, 3, '#2f6fe0'); P.rect(9, 5, 2, 3, '#e03a3a'); for (const [x, y] of [[3, 0], [15, 0], [3, 9], [15, 9]]) P.rect(x, y, 3, 1, '#1f1f22'); }, 'own');
// yours: a cab at the front, the load behind it (a flatbed of crates, a van's box or a lorry's long trailer)
function mineTop(kind, load, slots) {
  const [L, W] = kind === 'lorry' ? [42, 18] : kind === 'van' ? [30, 16] : [26, 14];
  return sprite(`rdMine${kind}:${load}:${slots}`, L, W, P => {
    const cab = kind === 'lorry' ? 9 : 8, body = L - cab - 2;
    P.rect(L - cab, 1, cab, W - 2, '#4f8fcf'); P.rect(L - cab, 1, cab, 1, '#7fb4e6'); P.rect(L - cab + 2, 3, 3, W - 6, PAL.window); P.rect(L - 2, 2, 2, 2, '#ffe9a0'); P.rect(L - 2, W - 4, 2, 2, '#ffe9a0');   // the cab
    for (const [x, y] of [[L - cab + 1, 0], [L - cab + 1, W - 1], [3, 0], [3, W - 1], ...(kind === 'lorry' ? [[10, 0], [10, W - 1]] : [])]) P.rect(x, y, 4, 1, '#1f1f22');   // wheels
    if (kind === 'van') { P.rect(0, 1, body, W - 2, '#e9e3d6'); P.rect(0, 1, body, 1, '#ffffff'); P.rect(0, W - 2, body, 1, '#b8b0a0'); P.rect(Math.round(body * 0.3), Math.round(W * 0.35), Math.round(body * 0.4), 4, '#3b7a3a'); return; }
    P.rect(0, 1, body, W - 2, kind === 'lorry' ? '#5c6273' : PAL.wood); P.rect(0, 1, body, 1, kind === 'lorry' ? '#8b93a6' : PAL.woodLight); P.rect(0, W - 2, body, 1, kind === 'lorry' ? '#3a3a40' : PAL.woodDark);
    const per = Math.max(1, Math.round(slots / 2)), cw = Math.max(3, Math.floor((body - 2) / per)), ch = Math.floor((W - 4) / 2);   // the crates on it, in two rows
    for (let i = 0; i < load; i++) { const c = i % per, r = Math.floor(i / per) % 2, x = 1 + c * cw, y = 2 + r * ch; P.rect(x, y, cw - 1, ch - 1, '#c99a5b'); P.rect(x, y, cw - 1, 1, '#e0b878'); P.rect(x, y + ch - 2, cw - 1, 1, '#8c5a2b'); }
  }, 'own');
}
// the dashboard's dial (56×30): the arc of ticks; the needle and the number are live
const dialSprite = lim => sprite(`rdDial${lim}`, 56, 30, P => { for (let k = 0; k <= 8; k++) { const a = Math.PI + k * Math.PI / 8, x = Math.round(28 + Math.cos(a) * 24), y = Math.round(28 + Math.sin(a) * 24); P.rect(x - 1, y - 1, 2, 2, k * 10 >= lim ? '#c94a2e' : '#3b2314'); } for (let a = 0; a <= 32; a++) { const t = Math.PI + a * Math.PI / 32; P.px(Math.round(28 + Math.cos(t) * 27), Math.round(28 + Math.sin(t) * 27), '#3b2314'); } });
function plank(ctx, x, y, w, h, u) { const R = (a, b, c, d, e) => { ctx.fillStyle = e; ctx.fillRect(Math.round(a), Math.round(b), Math.round(c), Math.round(d)); }; R(x - u, y - u, w + 2 * u, h + 2 * u, '#3b2314'); R(x, y, w, h, '#f5e6c3'); R(x, y, w, u, '#fff8e8'); R(x, y + h - u, w, u, '#e4d2aa'); }
const label = (ctx, s, cx, y, sc, col = '#3b2314') => drawText(ctx, s, Math.round(cx - textWidth(s, sc) / 2), y, col, sc, null);

export function drawRoad(ctx, vw, vh, d, now, opts = {}) {
  const T = opts.T || 64, u = T / 16, sc = Math.max(1, Math.round(u / 2)), camX = d.x - (d.dir > 0 ? 0.38 : 0.62) * vw / T, camY = -vh / T / 2, sx = x => (x - camX) * T, sy = y => (y - camY) * T;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); };
  const img = (im, x, y, k = u) => ctx.drawImage(im, Math.round(x), Math.round(y), im.width * k, im.height * k);
  ctx.imageSmoothingEnabled = false;
  const x0 = Math.floor(camX) - 3, x1 = Math.ceil(camX + vw / T) + 3, village = x => x >= ZONES[1].x0 && x < ZONES[1].x1, onRoad = x => x >= -3 && x < LENGTH + 3;
  const rows0 = Math.floor(camY) - 1, rows1 = Math.ceil(camY + vh / T) + 1;
  // the ground, a tile at a time: grass, the pavements through the village, the road with its edges and its line
  for (let x = x0; x <= x1; x++) for (let y = rows0; y <= rows1; y++) {
    const yc = y + 0.5, road = onRoad(x) && Math.abs(yc) < ROAD_HALF, pave = village(x) && onRoad(x) && Math.abs(yc) >= ROAD_HALF && Math.abs(yc) < ROAD_HALF + 1;
    const im = road ? roadTile((x * 7 + y * 3) & 7, yc < -ROAD_HALF + 1 ? 'top' : yc > ROAD_HALF - 1 ? 'bot' : 'mid') : pave ? (yc < 0 ? kerbTop() : kerbBot()) : grassTile(hash(x * 31 + y * 17) % 9);
    img(im, sx(x), sy(y));
  }
  // the lines on the road: the stop line, the lights' line
  if (STOP_X > x0 - 2 && STOP_X < x1 + 2) { R(sx(STOP_X), sy(0.1), 2 * u, (ROAD_HALF - 0.2) * T, '#ffffff'); R(sx(STOP_X + 4), sy(-ROAD_HALF + 0.1), 2 * u, (ROAD_HALF - 0.2) * T, '#ffffff'); }
  if (LIGHT_X > x0 - 2 && LIGHT_X < x1 + 2) { R(sx(LIGHT_X), sy(0.1), u, (ROAD_HALF - 0.2) * T, '#e9e6dc'); R(sx(LIGHT_X + 3), sy(-ROAD_HALF + 0.1), u, (ROAD_HALF - 0.2) * T, '#e9e6dc'); }
  // the scenery, drawn in rows so the near stands in front of the far: the upper side first, then the road's users, then the lower side
  const upper = [], lower = [];
  for (let x = x0; x <= x1; x++) { const h = hash(x * 3 + 1);
    if (village(x)) {
      if (x % 4 === 0 && Math.abs(x - POLICE_X) > 4 && x !== STOP_X - 1 && x !== STOP_X + 3) upper.push([x, h % 5 === 0 ? shopSprite() : cottageSprite(h % 3), -ROAD_HALF - 1.05]);
      if (x % 5 === 2 && Math.abs(x - STOP_X) > 2) lower.push([x, cottageSprite((h >>> 3) % 3), ROAD_HALF + 1.1 + 44 / 16]);
      if (x % 5 !== 2 && (x % 5 !== 3)) lower.push([x, fenceSprite(10), ROAD_HALF + 1.05 + 1, 'fence']);
    } else { if (h % 3 === 0 && onRoad(x)) upper.push([x, treeSprite(h % 3, 1), -ROAD_HALF - 0.6 - (h % 3) * 0.6]); if (h % 4 === 1 && onRoad(x)) lower.push([x, treeSprite((h >>> 2) % 3, 1), ROAD_HALF + 1.4 + (h % 3) * 0.6 + 1]); } }
  if (POLICE_X > x0 - 6 && POLICE_X < x1 + 6) upper.push([POLICE_X - 2, policeSprite(), -ROAD_HALF - 1.05]);
  for (const [x, im, yb] of upper) img(im, sx(x) - (im.width > 20 ? 0 : 2 * u), sy(yb) - im.height * u);   // yb: where the thing's foot stands
  // the signs on the upper side (they face the traffic coming the other way), the lights on the upper side
  for (const z of ZONES) if (z.x1 >= x0 - 1 && z.x1 <= x1 && z.x1 < LENGTH) img(limitSign(ZONES[ZONES.indexOf(z) + 1]?.limit ?? z.limit), sx(z.x1) - 6 * u, sy(-ROAD_HALF - 0.25) - 20 * u);
  if (STOP_X > x0 - 2 && STOP_X < x1 + 2) img(stopSign(), sx(STOP_X + 4.6) - 9 * u, sy(-ROAD_HALF - 0.25) - 24 * u);
  if (LIGHT_X > x0 - 2 && LIGHT_X < x1 + 2) { const c = lightAt(d.t); img(lightSprite(c), sx(LIGHT_X + 3.4) - 4 * u, sy(-ROAD_HALF - 0.2) - 20 * u); }
  // the farm's gate at the start, the station at the end
  if (x0 < 3) { for (let y = rows0; y <= rows1; y++) { const yc = y + 0.5; if (Math.abs(yc) >= ROAD_HALF) img(fenceSprite(5), sx(-0.5), sy(y)); } img(roadSignSprite('FARM'), sx(-2.6), sy(-ROAD_HALF - 2.2)); }
  if (x1 > LENGTH - 8) { img(officeSprite(), sx(LENGTH - 2), sy(-ROAD_HALF - 0.7) - 72 * u); for (let x = Math.max(x0, LENGTH); x <= x1; x++) img(paveTile(x & 1), sx(x), sy(-ROAD_HALF - 1)); img(roadSignSprite('STATION'), sx(LENGTH - 5.5), sy(-ROAD_HALF - 2.2)); }
  // the traffic, then you
  for (const c of trafficAt(d.t, d.dir, d)) { if (c.x < x0 - 3 || c.x > x1 + 3) continue; const im = c.tractor ? tractorTop() : carTop(c.look); ctx.save(); ctx.translate(sx(c.x), sy(c.y)); if (c.dir < 0) ctx.rotate(Math.PI); ctx.drawImage(im, Math.round(-im.width * u / 2), Math.round(-im.height * u / 2), im.width * u, im.height * u); ctx.restore(); }
  { const V = VEHICLES[Math.min(VEHICLES.length - 1, d.level || 0)], im = mineTop(['truck', 'van', 'lorry'][d.level || 0], opts.load || 0, opts.slots || 6); ctx.save(); ctx.translate(sx(d.x), sy(d.y)); ctx.rotate(d.heading); R(-im.width * u / 2 + 2 * u, -im.height * u / 2 + 3 * u, im.width * u, im.height * u, 'rgba(20,15,10,0.25)'); ctx.drawImage(im, Math.round(-im.width * u / 2), Math.round(-im.height * u / 2), im.width * u, im.height * u); ctx.restore(); void V; }
  lower.sort((a, b) => a[2] - b[2]); for (const [x, im, yb, kind] of lower) img(im, sx(x) - (kind === 'fence' ? 0 : 2 * u), sy(yb) - im.height * u);
  for (const z of ZONES) if (z.x0 >= x0 - 1 && z.x0 <= x1) img(limitSign(z.limit), sx(z.x0) - 6 * u, sy(ROAD_HALF + 0.2));
  if (STOP_X > x0 - 2 && STOP_X < x1 + 2) img(stopSign(), sx(STOP_X - 0.6) - 9 * u, sy(ROAD_HALF + 0.15));
  if (LIGHT_X > x0 - 2 && LIGHT_X < x1 + 2) { const c = lightAt(d.t); img(lightSprite(c), sx(LIGHT_X - 0.4) - 4 * u, sy(ROAD_HALF + 0.15)); }
  // the dashboard: the speedometer, the limit here, how far along the road
  const kmh = Math.round(Math.abs(d.speed) * KMH), lim = limitAt(d.x), over = kmh > lim + 5, dw = 78 * u, dh = 36 * u, bx = vw - dw - 4 * u, by = vh - dh - 4 * u;
  plank(ctx, bx, by, dw, dh, u); img(dialSprite(lim), bx + 2 * u, by + 2 * u);
  { const a = Math.PI + Math.min(1, kmh / 80) * Math.PI, cx = bx + 30 * u, cy = by + 30 * u; for (let k = 0; k <= 24; k++) { const r = 22 * u * k / 24; R(cx + Math.cos(a) * r - u, cy + Math.sin(a) * r - u, 2 * u, 2 * u, over ? '#d23a2a' : '#c94a2e'); } R(cx - 2 * u, cy - 2 * u, 4 * u, 4 * u, '#3b2314');
    label(ctx, String(kmh), bx + 30 * u, by + 22 * u, sc, over ? '#d23a2a' : '#3b2314'); drawText(ctx, 'KM/H', bx + 22 * u, by + 3 * u, '#8a5a2b', 1 * Math.max(1, Math.round(u / 3)), null); }
  img(limitSign(lim), bx + 60 * u, by + 6 * u, Math.max(1, Math.round(u * 1.25)));
  { const prog = Math.max(0, Math.min(1, d.x / LENGTH)), pw = vw - dw - 20 * u, px = 6 * u, py = vh - 10 * u; plank(ctx, px, py, pw, 6 * u, u); R(px + u, py + u, (pw - 2 * u) * (d.dir > 0 ? prog : 1 - prog), 4 * u, '#e9a93a');
    drawText(ctx, d.dir > 0 ? 'FARM' : 'STATION', px, py - 7 * sc, '#f5e6c3', sc, '#3b2314'); const r = d.dir > 0 ? 'STATION' : 'FARM'; drawText(ctx, r, px + pw - textWidth(r, sc), py - 7 * sc, '#f5e6c3', sc, '#3b2314'); }
  if (opts.hint) { const w = textWidth(opts.hint, sc) + 8 * u; plank(ctx, vw / 2 - w / 2, 4 * u, w, 5 * sc + 4 * u, u); label(ctx, opts.hint, vw / 2, 6 * u, sc); }
  // Build 375: pulled over: a crash shows where they touched (sparks, then a puff); the police car comes up behind you, its
  // lights going, and stops; then the card with what you did and the bail
  const C = opts.caught; if (C) {
    if (C.at) { const ax = sx(C.at.x), ay = sy(C.at.y), k = Math.min(1, C.t / 0.9), p = Math.min(1, C.t / 2.5);   // sparks fly out, then a puff of smoke hangs there
      for (let i = 0; i < 5; i++) { const r = Math.round(T * (0.25 + p * 0.5) * (0.7 + (i % 3) * 0.2) / u), cx = Math.round((ax + Math.cos(i * 1.3) * T * 0.3 * (1 + p)) / u), cy = Math.round((ay - p * T * 0.6 + Math.sin(i * 1.3) * T * 0.2) / u); ctx.fillStyle = `rgba(235,235,230,${(0.75 * (1 - p * 0.6)).toFixed(2)})`; for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) ctx.fillRect((cx + xx) * u, (cy + yy) * u, u, u); }
      for (let i = 0; i < 14; i++) { const a = i * 0.45 + 0.3, r = (10 + (i % 3) * 9) * (0.3 + k * 1.7), z = (i % 3 ? 2 : 3) * u; if (k < 0.85) R(ax + Math.cos(a) * r - z / 2, ay + Math.sin(a) * r - z / 2, z, z, i % 2 ? '#ffe070' : '#ffffff'); } }
    const V = VEHICLES[Math.min(VEHICLES.length - 1, d.level || 0)], e = Math.min(1, C.t / 1.4), ease = 1 - (1 - e) * (1 - e), back = -d.dir * (V.len / 2 + 1.1), px = d.x + back - d.dir * 14 * (1 - ease), py = 0.75 * d.dir;
    ctx.save(); ctx.translate(sx(px), sy(py)); if (d.dir < 0) ctx.rotate(Math.PI); const im = policeTop(); ctx.drawImage(im, Math.round(-im.width * u / 2), Math.round(-im.height * u / 2), im.width * u, im.height * u); const f = Math.floor(now / 140) % 2; R(-T * 0.9, -T * 0.9, T * 1.8, T * 1.8, f ? 'rgba(60,120,255,0.22)' : 'rgba(255,60,60,0.22)'); ctx.restore();
    if (C.t > 1.2) { ctx.fillStyle = Math.floor(now / 160) % 2 ? 'rgba(220,40,40,0.16)' : 'rgba(40,90,230,0.16)'; ctx.fillRect(0, 0, vw, vh); const lines = ['PULLED OVER', C.why, C.bail ? `BAIL: $${C.bail.toLocaleString('en-US')}` : ''].filter(Boolean), w = Math.max(...lines.map(l => textWidth(l, sc))) + 12 * u, h = lines.length * 8 * sc + 6 * u;
      plank(ctx, vw / 2 - w / 2, vh / 2 - h / 2, w, h, u); lines.forEach((l, i) => label(ctx, l, vw / 2, vh / 2 - h / 2 + 3 * u + i * 8 * sc, sc, i === 0 ? '#c62828' : '#3b2314')); }
  }
}

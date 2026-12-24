// Build 374: the road to the station, drawn from above as you drive it. Build 677 (FREIGHT-ART.md): true top-down all the
// way in the farm's 16-px art, nothing placed by chance. Build 678: the tile rows laid on the road's own rows (the road is
// three tiles, y -1.5 to 1.5, so a row is centred on a whole y), which puts the lanes, the edges and you where the model has
// them; the country kept to what reads from above (pasture, a wood, a copse, a meadow; a farm and a lane near the village); the roofs drawn
// with their courses, ridges, chimneys, porches and paths; the dashboard compact with the limit as the sign it is and the
// route named; the road runs on past the yard's wall and the station scene takes over with you driving in along its road.
import { LENGTH, ZONES, STOP_X, LIGHT_X, ROAD_HALF, KMH, VEHICLES, limitAt, lightAt, trafficAt } from '../road.js';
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
const earthTile = v => sprite(`rdEarth${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#9a8458'); for (let i = 0; i < 5; i++) P.px((i * 7 + v * 3) % 16, (i * 5 + v * 11) % 16, i % 2 ? '#a68d5f' : '#8f7a52'); });   // a dirt track
const paveTile = (v, side) => sprite(`rdPave${v}${side}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#cfc7b4'); P.rect(7, 0, 1, 16, '#bdb4a0'); P.rect(0, 7, 16, 1, '#bdb4a0');
  if (side === 'n') { P.rect(0, 14, 16, 2, '#a59c88'); P.rect(0, 13, 16, 1, '#e3dccb'); } else { P.rect(0, 0, 16, 2, '#a59c88'); P.rect(0, 2, 16, 1, '#e3dccb'); } });   // slabs with a kerb at the road
const gravelTile = v => sprite(`rdGravel${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#bdb5a2'); for (let i = 0; i < 6; i++) P.px((i * 5 + v * 7) % 16, (i * 3 + v * 5) % 16, i % 2 ? '#cfc7b4' : '#a89f8c'); });
// ---------- the country, from above ----------
const meadowTile = v => sprite(`rdMeadow${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#7ea65c'); for (let i = 0; i < 5; i++) P.px((i * 7 + v * 3) % 16, (i * 5 + v * 11) % 16, i % 2 ? '#88b066' : '#6f9850'); if (v % 3 === 0) { P.px(4, 10, '#f4f1ea'); P.px(11, 5, '#f6c453'); } });
const waterTile = v => sprite(`rdWater${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, PAL.water); P.rect((v * 5) % 10, 3 + (v % 4), 5, 1, PAL.waterLight); P.rect((v * 7 + 4) % 10, 10 + (v % 3), 4, 1, PAL.waterLight); });
const woodTile = v => sprite(`rdWood${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#3a6a36'); for (let i = 0; i < 5; i++) P.px((i * 7 + v * 3) % 16, (i * 5 + v) % 16, '#325c2e'); });
// a crown from above: a lobed shape, its shadow on the ground to the south-east, dark under the far lobes, light on the near, an own outline
const lobes = (P, cx, cy, r, c) => { P.disc(cx, cy, r, c); P.disc(cx - r + 1, cy - 1, Math.max(2, r - 3), c); P.disc(cx + r - 1, cy + 1, Math.max(2, r - 3), c); P.disc(cx + 1, cy - r + 1, Math.max(2, r - 3), c); P.disc(cx - 1, cy + r - 1, Math.max(2, r - 3), c); };
const crown = v => sprite(`rdCrown${v}`, 24, 24, P => { const r = 6 + (v % 3); lobes(P, 13, 13, r, 'rgba(20,15,10,0.22)'); lobes(P, 11, 11, r, '#2f6a2e'); lobes(P, 10, 10, r - 1, '#4c8f48'); lobes(P, 9, 9, Math.max(2, r - 3), '#63a553'); P.px(11, 11, '#2a4f28'); P.px(12, 12, '#2a4f28'); }, 'own');
const hedgeTile = v => sprite(`rdHedge${v}`, 16, 6, P => { P.rect(0, 1, 16, 4, '#2f5a2e'); P.rect(0, 1, 16, 1, '#4c8f48'); for (let i = 0; i < 4; i++) P.px((i * 5 + v * 3) % 16, 2 + (i % 2), '#3f7a3a'); P.rect(0, 5, 16, 1, 'rgba(20,15,10,0.25)'); });
const hedgeV = v => sprite(`rdHedgeV${v}`, 6, 16, P => { P.rect(1, 0, 4, 16, '#2f5a2e'); P.rect(1, 0, 1, 16, '#4c8f48'); for (let i = 0; i < 4; i++) P.px(2 + (i % 2), (i * 5 + v * 3) % 16, '#3f7a3a'); P.rect(5, 0, 1, 16, 'rgba(20,15,10,0.25)'); });
const gateSprite = () => sprite('rdGate', 12, 6, P => { P.rect(0, 1, 12, 1, PAL.fence); P.rect(0, 3, 12, 1, PAL.fence); P.rect(0, 0, 2, 5, '#7a5a34'); P.rect(10, 0, 2, 5, '#7a5a34'); for (let x = 3; x < 10; x += 3) P.px(x, 2, PAL.fence); }, 'own');
const poleSprite = () => sprite('rdPole', 12, 12, P => { P.rect(5, 6, 3, 3, 'rgba(20,15,10,0.3)'); P.rect(0, 4, 12, 2, '#5a3a1e'); P.rect(4, 3, 3, 3, '#7a5230'); P.px(5, 4, '#9a6a3c'); });   // the post from above with its crossbar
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
const policeTop = () => sprite('rdCop', 20, 10, P => { P.rect(0, 1, 20, 8, '#f2f2f2'); P.rect(7, 1, 6, 8, '#1f3f8a'); P.rect(13, 2, 3, 6, '#9cc7e8'); P.rect(4, 2, 3, 6, '#9cc7e8'); P.rect(9, 2, 2, 3, '#2f6fe0'); P.rect(9, 5, 2, 3, '#e03a3a'); for (const [x, y] of [[3, 0], [15, 0], [3, 9], [15, 9]]) P.rect(x, y, 3, 1, '#1f1f22'); }, 'own');
function mineTop(kind, load, slots) {
  const [L, W] = kind === 'lorry' ? [42, 18] : kind === 'van' ? [30, 16] : [26, 14];
  return sprite(`rdMine${kind}:${load}:${slots}`, L, W, P => {
    const cab = kind === 'lorry' ? 9 : 8, body = L - cab - 2;
    P.rect(L - cab, 1, cab, W - 2, '#4f8fcf'); P.rect(L - cab, 1, cab, 1, '#7fb4e6'); P.rect(L - cab + 2, 3, 3, W - 6, PAL.window); P.rect(L - 2, 2, 2, 2, '#ffe9a0'); P.rect(L - 2, W - 4, 2, 2, '#ffe9a0');
    for (const [x, y] of [[L - cab + 1, 0], [L - cab + 1, W - 1], [3, 0], [3, W - 1], ...(kind === 'lorry' ? [[10, 0], [10, W - 1]] : [])]) P.rect(x, y, 4, 1, '#1f1f22');
    if (kind === 'van') { P.rect(0, 1, body, W - 2, '#e9e3d6'); P.rect(0, 1, body, 1, '#ffffff'); P.rect(0, W - 2, body, 1, '#b8b0a0'); P.rect(Math.round(body * 0.3), Math.round(W * 0.35), Math.round(body * 0.4), 4, '#3b7a3a'); return; }
    P.rect(0, 1, body, W - 2, kind === 'lorry' ? '#5c6273' : PAL.wood); P.rect(0, 1, body, 1, kind === 'lorry' ? '#8b93a6' : PAL.woodLight); P.rect(0, W - 2, body, 1, kind === 'lorry' ? '#3a3a40' : PAL.woodDark);
    const per = Math.max(1, Math.round(slots / 2)), cw = Math.max(3, Math.floor((body - 2) / per)), ch = Math.floor((W - 4) / 2);
    for (let i = 0; i < load; i++) { const c = i % per, r = Math.floor(i / per) % 2, x = 1 + c * cw, y = 2 + r * ch; P.rect(x, y, cw - 1, ch - 1, '#c99a5b'); P.rect(x, y, cw - 1, 1, '#e0b878'); P.rect(x, y + ch - 2, cw - 1, 1, '#8c5a2b'); }
  }, 'own');
}
const lampHead = c => sprite(`rdLamp${c}`, 6, 6, P => { P.rect(0, 0, 6, 6, '#2a2a30'); P.rect(1, 1, 4, 4, c === 'red' ? '#e03a3a' : c === 'amber' ? '#f0a020' : '#3ac060'); P.px(2, 2, '#ffffff'); }, 'own');
// the limit as the sign it is: a white disc, a red ring, the number dark; painted flat on the road, and on the dashboard
const roundel = n => sprite(`rdRound${n}`, 16, 16, (P, ctx) => { P.disc(8, 8, 7, '#d23a2e'); P.disc(8, 8, 5, '#f4f1ea'); drawText(ctx, String(n), 8 - Math.floor((String(n).length * 4 - 1) / 2), 6, '#2a2a30', 1, null); });
// ---------- the HUD pieces, as the DOM panels are: cream in a dark frame with a wood ring and a shadow ----------
function panel(ctx, x, y, w, h, u) { const R = (a, b, c, d, e) => { ctx.fillStyle = e; ctx.fillRect(Math.round(a), Math.round(b), Math.round(c), Math.round(d)); }; R(x + 2 * u, y + 2 * u, w, h, 'rgba(0,0,0,0.25)'); R(x - 2 * u, y - 2 * u, w + 4 * u, h + 4 * u, '#3b2314'); R(x - u, y - u, w + 2 * u, h + 2 * u, '#8c5a2b'); R(x, y, w, h, '#3b2314'); R(x + u, y + u, w - 2 * u, h - 2 * u, '#f5e6c3'); }
const label = (ctx, s, cx, y, sc, col = '#3b2314') => drawText(ctx, s, Math.round(cx - textWidth(s, sc) / 2), y, col, sc, null);
const houseIcon = () => sprite('rdHouseI', 10, 9, P => { P.rect(1, 4, 8, 5, '#e4cfa4'); P.rect(0, 1, 10, 3, '#b84a3c'); P.rect(4, 6, 2, 3, PAL.door); }, 'own');
const stationIcon = () => sprite('rdStationI', 12, 9, P => { P.rect(0, 2, 12, 5, '#a8382c'); P.rect(0, 0, 12, 2, '#4a4f5a'); P.rect(0, 7, 12, 2, '#5c6273'); P.px(2, 8, '#1f1f22'); P.px(9, 8, '#1f1f22'); }, 'own');

// ---------- the country's segments: sixteen tiles each, drawn by hand, each side of the road its own run ----------
const SEG = 16, FY = ROAD_HALF + 2;   // FY: the field's edge, two tiles out from the road (a shoulder row and a verge row between)
const COUNTRY = ['pasture', 'wood', 'copse', 'meadow'];   // nature, from the farm's gate; the farm and the lane with its poles come as the village nears
const NEAR = { 2: ['farm', 'pasture'], 3: ['lane', 'pasture'], 7: ['pasture', 'lane'], 8: ['pasture', 'farm'] };   // by segment, north then south: 32-63 before the village, 118-143 after it
function segmentAt(x, side) { const k = Math.floor(x / SEG); if (NEAR[k]) return { kind: NEAR[k][side > 0 ? 1 : 0], x0: k * SEG, v: 0 }; const h = hash(k * 2 + (side > 0 ? 1 : 0) + 11); let i = h % COUNTRY.length; const prev = hash((k - 1) * 2 + (side > 0 ? 1 : 0) + 11) % COUNTRY.length; if (i === prev) i = (i + 1) % COUNTRY.length; return { kind: COUNTRY[i], x0: k * SEG, v: h >>> 4 }; }
export function drawRoad(ctx, vw, vh, d, now, opts = {}) {
  const T = opts.T || 64, u = T / 16, sc = Math.max(1, Math.round(u / 2)), camX = d.x - (d.dir > 0 ? 0.38 : 0.62) * vw / T, camY = -vh / T / 2, sx = x => (x - camX) * T, sy = y => (y - camY) * T;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); };
  const img = (im, x, y, k = u) => ctx.drawImage(im, Math.round(x), Math.round(y), im.width * k, im.height * k);
  const tile = (im, x, y) => img(im, sx(x), sy(y - 0.5));   // a ground tile by its row's centre y
  ctx.imageSmoothingEnabled = false;
  const x0 = Math.floor(camX) - 3, x1 = Math.ceil(camX + vw / T) + 3, r0 = Math.floor(camY) - 1, r1 = Math.ceil(camY + vh / T) + 1;
  const inVillage = x => x >= ZONES[1].x0 && x < ZONES[1].x1, inStation = x => x >= LENGTH - 10, onRoad = x => x >= -3, sideRoad = (x, y) => (x === STOP_X + 1 || x === STOP_X + 2) || (y < 0 && (x === 88 || x === 89));   // the village's side roads cross the pavement
  // the ground, a row at a time: rows -1, 0, 1 are the road; row ±2 the shoulder or the pavement; the fields from row ±4 behind a hedge at ±3.5
  for (let x = x0; x <= x1; x++) for (let y = r0; y <= r1; y++) {
    const side = y < 0 ? -1 : 1, out = Math.abs(y) - 2;   // out: rows from the road's edge
    let im;
    if (onRoad(x) && Math.abs(y) <= 1) im = roadTile(hash(x * 31 + y * 17) % 7, y === 0 ? 'mid' : inVillage(x) && sideRoad(x, y * 2) ? 'none' : y < 0 ? 'top' : 'bot');   // the edge line breaks at a junction's mouth
    else if (inStation(x) && x >= LENGTH + 1 && side > 0 && out < 9) im = gravelTile(hash(x * 7 + y * 3) % 5);   // the yard's gravel, where the station scene begins
    else if (inVillage(x) && out === 0) im = sideRoad(x, y) ? roadTile(hash(x * 3 + y) % 7, 'none') : paveTile(hash(x * 13 + y) % 4, side < 0 ? 'n' : 's');
    else if (out === 0 && onRoad(x)) im = shoulderTile(hash(x * 13 + y) % 5, side < 0 ? 'n' : 's');
    else if (inVillage(x) || inStation(x) || !onRoad(x)) im = grassTile(hash(x * 31 + y * 17) % 3, 1, 0);
    else { const S = segmentAt(x, side), k = S.kind, fx = x - S.x0;
      if (k === 'meadow' && out >= 2) im = (fx >= 6 && fx <= 8 && out >= 3 && out <= 4) ? waterTile(hash(x + y * 3) % 6) : meadowTile(hash(x * 5 + y * 7) % 6);
      else if (k === 'wood' && out >= 1) im = woodTile(hash(x * 3 + y * 5) % 5);
      else if (k === 'farm' && out >= 2 && out <= 4 && fx >= 3 && fx <= 8) im = gravelTile(hash(x * 7 + y * 3) % 5);
      else if ((k === 'farm' && fx === 9 && out >= 1 && out <= 4) || (k === 'lane' && fx >= 7 && fx <= 8 && out >= 1)) im = earthTile(hash(x + y * 3) % 5);   // the farm's track, the lane turning off
      else im = grassTile(hash(x * 31 + y * 17) % 3, 1, 0); }
    tile(im, x, y);
  }
  // what stands on the fields: the hedge along the field's edge and down the segment's ends, a gate, the crowns, the farm, the poles
  for (let x = x0; x <= x1; x++) { if (inVillage(x) || inStation(x) || !onRoad(x)) continue;
    for (const side of [-1, 1]) { const S = segmentAt(x, side), k = S.kind, fx = x - S.x0, yE = side * FY, hedged = k === 'pasture' || k === 'meadow' || k === 'farm';
      if (hedged) { const gap = (k === 'farm' && fx === 9) || (fx === 7 && k !== 'farm'); if (fx === 7 && k !== 'farm') img(gateSprite(), sx(x) + 2 * u, sy(yE) - 2 * u); else if (!gap) img(hedgeTile(hash(x) % 4), sx(x), sy(yE) - 3 * u);
        if (fx === 0) for (let r = 0; r < 12; r++) img(hedgeV(hash(x + r) % 4), sx(x) - 3 * u, sy(side < 0 ? yE - r - 1 : yE + r)); }
      if (k === 'wood') for (let r = 0; r < 7; r++) { const h2 = hash(x * 7 + r * 13 + side * 3); if (h2 % 5 === 4) continue; const ox = ((h2 >>> 3) % 7) * u, oy = ((h2 >>> 7) % 7) * u; img(crown(h2 % 3), sx(x) - 6 * u + ox, sy(side < 0 ? yE + 1 - r * 1.05 : yE - 1 + r * 1.05) + oy - 12 * u); }   // crowns staggered a little, close enough to touch
      if (k === 'copse' && (fx === 2 || fx === 3 || fx === 9 || fx === 10 || fx === 11)) for (let r = 0; r < 2; r++) { const h2 = hash(x * 5 + r * 17 + side); img(crown(h2 % 3), sx(x) - 4 * u + ((h2 >>> 4) % 6) * u, sy(side < 0 ? yE - 0.4 - r * 1.3 - (fx > 5 ? 1 : 0) : yE + 0.4 + r * 1.3 + (fx > 5 ? 1 : 0)) - 12 * u); }   // open grass with two clumps of trees
      if (k === 'farm') { if (fx === 3) { roof(R, sx(x) + 0.5 * T, sy(side < 0 ? yE - 5.2 : yE + 3.4), 3 * T, 1.8 * T, 'gable', 'brown', u, { porch: 0.5, south: side < 0 }); roof(R, sx(x) + 4 * T, sy(side < 0 ? yE - 4.8 : yE + 3.4), 1.6 * T, 1.4 * T, 'flat', 'slate', u, { chimney: false }); } if (fx === 6) { const im = tractorTop(); ctx.save(); ctx.translate(sx(x) + 0.5 * T, sy(side < 0 ? yE - 1.6 : yE + 1.6)); ctx.rotate(-Math.PI / 2); img(im, -im.width * u / 2, -im.height * u / 2); ctx.restore(); } }   // the house with its porch, a shed, the tractor in the yard
      if (k === 'lane') { const py = sy(side < 0 ? -2.75 : 2.25); for (const w of [-1, 1]) R(sx(x), py + 4 * u + w * 3 * u, T, u, 'rgba(30,25,20,0.45)'); if (x % 5 === 2) img(poleSprite(), sx(x) + 2 * u, py); }   // poles along the verge every five tiles, the wires between
    } }
  if (x1 >= ZONES[1].x0 - 8 && x0 <= ZONES[1].x1 + 8) drawVillage(ctx, R, img, tile, sx, sy, T, u, x0, x1);
  // the station's wall along the north of the road from the yard's start; the road runs on into the yard, where the station scene takes over
  if (x1 >= LENGTH - 8) { R(sx(LENGTH - 8), sy(-2.5) - 3 * u, 40 * T, 4 * u, '#8a4a3a'); R(sx(LENGTH - 8), sy(-2.5) - 3 * u, 40 * T, u, '#a9a398'); R(sx(LENGTH - 8), sy(-2.5) + u, 40 * T, u, 'rgba(20,15,10,0.25)'); }
  // the rules painted on the road: a limit roundel at each zone's start in your lane; the stop line and STOP; the lights' line and the lamp at the kerb
  for (const z of ZONES) { const zx = d.dir > 0 ? z.x0 : z.x1 - 1; if (zx >= x0 - 1 && zx <= x1 && zx > 0 && zx < LENGTH) img(roundel(z.limit), sx(zx), sy(0.75 * d.dir) - 8 * u); }
  { const lx = d.dir > 0 ? STOP_X : STOP_X + 4; if (lx > x0 - 6 && lx < x1 + 2) { R(sx(lx) - 2 * u, sy(d.dir > 0 ? 0.15 : -ROAD_HALF + 0.15), 3 * u, (ROAD_HALF - 0.3) * T, '#ffffff'); const s = 'STOP', w = textWidth(s, 2 * sc); drawText(ctx, s, sx(lx) - w - 6 * u, sy(0.75 * d.dir) - 5 * sc, '#ffffff', 2 * sc, null); } }
  { const lx = d.dir > 0 ? LIGHT_X : LIGHT_X + 3, c = lightAt(d.t); if (lx > x0 - 3 && lx < x1 + 3) { R(sx(lx), sy(d.dir > 0 ? 0.15 : -ROAD_HALF + 0.15), 2 * u, (ROAD_HALF - 0.3) * T, LINE); img(lampHead(c), sx(lx) + 4 * u, sy(d.dir > 0 ? ROAD_HALF + 0.05 : -ROAD_HALF - 0.4)); ctx.fillStyle = c === 'red' ? 'rgba(224,58,58,0.18)' : c === 'amber' ? 'rgba(240,160,32,0.16)' : 'rgba(58,192,96,0.14)'; ctx.fillRect(sx(lx) - T, sy(d.dir > 0 ? 0 : -ROAD_HALF), 2 * T, ROAD_HALF * T); } }
  // the traffic, then you: the body centred on its lane, a soft shadow a little down and right
  const shadow = (x, y, w, h) => R(x - w / 2 + 2 * u, y - h / 2 + 3 * u, w, h, 'rgba(20,15,10,0.25)');
  const vehicle = (im, x, y, a) => { ctx.save(); ctx.translate(Math.round(sx(x)), Math.round(sy(y))); ctx.rotate(a); shadow(0, 0, im.width * u, im.height * u); ctx.drawImage(im, Math.round(-im.width * u / 2), Math.round(-im.height * u / 2), im.width * u, im.height * u); ctx.restore(); };
  for (const c of trafficAt(d.t, d.dir, d)) { if (c.x < x0 - 3 || c.x > x1 + 3) continue; vehicle(c.tractor ? tractorTop() : carTop(c.look), c.x, c.y, c.dir < 0 ? Math.PI : 0); }
  vehicle(mineTop(['truck', 'van', 'lorry'][d.level || 0], opts.load || 0, opts.slots || 6), d.x, d.y, d.heading);
  // the dashboard, one small panel bottom-right: the speed, the limit sign, a bar against the limit, the way from the farm to the station
  const kmh = Math.round(Math.abs(d.speed) * KMH), lim = limitAt(d.x), over = kmh > lim + 5, near = kmh > lim - 5, dw = 52 * u, dh = 36 * u, bx = vw - dw - 5 * u, by = vh - dh - 5 * u;
  panel(ctx, bx, by, dw, dh, u);
  drawText(ctx, String(kmh), bx + 4 * u, by + 4 * u, over ? '#c62828' : '#3b2314', 3 * sc, null); drawText(ctx, 'KM/H', bx + 4 * u + textWidth(String(kmh), 3 * sc) + 2 * u, by + 4 * u + 10 * sc, '#8a5a2b', sc, null);
  img(roundel(lim), bx + dw - 20 * u, by + 3 * u);
  { const px = bx + 4 * u, py = by + 20 * u, pw = dw - 8 * u; R(px, py, pw, 3 * u, '#3b2314'); R(px + u, py + u, (pw - 2 * u) * Math.min(1, kmh / (lim + 20)), u, over ? '#c62828' : near ? '#e9a93a' : '#5fa14a'); R(px + u + (pw - 2 * u) * lim / (lim + 20), py, u, 3 * u, '#f5e6c3'); }
  { const px = bx + 4 * u, py = by + 30 * u, pw = dw - 8 * u, prog = Math.max(0, Math.min(1, d.x / LENGTH)), k = Math.max(1, Math.round(u / 2)); drawText(ctx, 'FARM', px, py - 5 * sc - 2 * u, '#8a5a2b', sc, null); drawText(ctx, 'STATION', px + pw - textWidth('STATION', sc), py - 5 * sc - 2 * u, '#8a5a2b', sc, null); R(px + 6 * u, py + 2 * u, pw - 13 * u, u, '#8a5a2b'); img(houseIcon(), px, py - u, k); img(stationIcon(), px + pw - 6 * u, py - u, k); R(px + 6 * u + (pw - 13 * u) * prog - u, py, 2 * u, 4 * u, '#c62828'); }
  if (opts.hint) { const w = textWidth(opts.hint, sc) + 8 * u, h = 5 * sc + 4 * u; panel(ctx, vw / 2 - w / 2, 5 * u, w, h, u); label(ctx, opts.hint, vw / 2, 7 * u, sc); }
  // Build 375: pulled over: a crash shows where they touched (sparks, then a puff); the police car comes up behind you, its lights going, and stops; then the card
  const C = opts.caught; if (C) {
    if (C.at) { const ax = sx(C.at.x), ay = sy(C.at.y), k = Math.min(1, C.t / 0.9), p = Math.min(1, C.t / 2.5);
      for (let i = 0; i < 5; i++) { const r = Math.round(T * (0.25 + p * 0.5) * (0.7 + (i % 3) * 0.2) / u), cx = Math.round((ax + Math.cos(i * 1.3) * T * 0.3 * (1 + p)) / u), cy = Math.round((ay - p * T * 0.6 + Math.sin(i * 1.3) * T * 0.2) / u); ctx.fillStyle = `rgba(235,235,230,${(0.75 * (1 - p * 0.6)).toFixed(2)})`; for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) ctx.fillRect((cx + xx) * u, (cy + yy) * u, u, u); }
      for (let i = 0; i < 14; i++) { const a = i * 0.45 + 0.3, r = (10 + (i % 3) * 9) * (0.3 + k * 1.7), z = (i % 3 ? 2 : 3) * u; if (k < 0.85) R(ax + Math.cos(a) * r - z / 2, ay + Math.sin(a) * r - z / 2, z, z, i % 2 ? '#ffe070' : '#ffffff'); } }
    const V = VEHICLES[Math.min(VEHICLES.length - 1, d.level || 0)], e = Math.min(1, C.t / 1.4), ease = 1 - (1 - e) * (1 - e), back = -d.dir * (V.len / 2 + 1.1), px = d.x + back - d.dir * 14 * (1 - ease), py = 0.75 * d.dir;
    { const f = Math.floor(now / 140) % 2; ctx.fillStyle = f ? 'rgba(60,120,255,0.2)' : 'rgba(255,60,60,0.2)'; ctx.fillRect(Math.round(sx(px) - T * 1.1), Math.round(sy(py * 0.2) + (d.dir > 0 ? 0 : -ROAD_HALF * T)), Math.round(T * 2.2), Math.round(ROAD_HALF * T)); } vehicle(policeTop(), px, py, d.dir < 0 ? Math.PI : 0);
    if (C.t > 1.2) { ctx.fillStyle = Math.floor(now / 160) % 2 ? 'rgba(220,40,40,0.16)' : 'rgba(40,90,230,0.16)'; ctx.fillRect(0, 0, vw, vh); const lines = ['PULLED OVER', C.why, C.bail ? `BAIL: $${C.bail.toLocaleString('en-US')}` : ''].filter(Boolean), w = Math.max(...lines.map(l => textWidth(l, sc))) + 12 * u, h = lines.length * 8 * sc + 6 * u;
      panel(ctx, vw / 2 - w / 2, vh / 2 - h / 2, w, h, u); lines.forEach((l, i) => label(ctx, l, vw / 2, vh / 2 - h / 2 + 3 * u + i * 8 * sc, sc, i === 0 ? '#c62828' : '#3b2314')); }
  }
}
// the village map. North of the road: a terrace with a side street, the chapel, the police station with its car in a yard, a shop row.
// South: houses with hedged front gardens and a path to the pavement, the crossroads at the stop sign, a bus shelter, the car park, the park.
// Each roof: x (tile), w (tiles), depth (tiles), kind, colour, porch (0..1 along it, or none)
const NORTH = [[63, 4, 2.5, 'gable', 'slate', 0.3], [67.5, 3, 2, 'gable', 'red', 0.5], [75, 4, 2.5, 'flat', 'slate'], [79.5, 3, 2, 'gable', 'brown', 0.6], [83, 4, 2.5, 'hip', 'slate', 0.5], [95, 3, 2, 'gable', 'red', 0.5], [98.5, 4, 2, 'flat', 'slate'], [111, 3, 2.2, 'gable', 'slate', 0.4], [114.5, 3, 2.6, 'hip', 'red', 0.5]];   // the side street at 88, the chapel 90.5-94.5, the lights at 98, the police station 103-108 with its yard to 110
const SOUTH = [[64, 3, 2.2, 'gable', 'red', 0.5], [68, 3, 2, 'gable', 'slate', 0.4], [82, 4, 2, 'flat', 'slate'], [96, 3, 2.2, 'gable', 'brown', 0.5], [100, 3, 2, 'gable', 'slate', 0.6], [104, 4, 2.4, 'hip', 'red', 0.5], [108.5, 3, 2, 'gable', 'slate', 0.5], [112.5, 5, 3, 'hip', 'green', 0.5]];
function drawVillage(ctx, R, img, tile, sx, sy, T, u, x0, x1) {
  const nY = -ROAD_HALF - 1, sY = ROAD_HALF + 1;   // the pavements' outer edges
  // the side road at the crossroads (STOP_X), both ways, and the side street north at 88: tarmac with its own edge lines
  for (const [cx, up, down] of [[STOP_X + 1, true, true], [88, true, false]]) for (let y = -12; y <= 12; y++) { if (Math.abs(y) <= 1) continue; if ((y < 0 && !up) || (y > 0 && !down)) continue; if (Math.abs(y) > 2) for (let k = 0; k < 2; k++) tile(roadTile(hash(cx * 3 + y + k) % 7, 'none'), cx + k, y); R(sx(cx), sy(y - 0.5), u, T, LINE); R(sx(cx + 2) - u, sy(y - 0.5), u, T, LINE); }
  // the chapel: a steep slate roof, the tower at its road end with a cross; the police station: flat, a blue lamp over its door, its car in a yard beside
  roof(R, sx(90.5), sy(nY - 3.2), 4 * T, 2.6 * T, 'gable', 'slate', u, { chimney: false }); R(sx(90.5), sy(nY - 1.2), 1.2 * T, 1.2 * T, '#8a8478'); R(sx(90.5), sy(nY - 1.2), 1.2 * T, u, '#c4bfb2'); R(sx(90.5) + 4 * u, sy(nY - 0.9), 2 * u, 7 * u, '#c9a227'); R(sx(90.5) + 2 * u, sy(nY - 0.9) + 2 * u, 6 * u, 2 * u, '#c9a227'); R(sx(92.5) - u, sy(nY - 0.3), 2 * u, 0.3 * T, '#b39f72');
  roof(R, sx(103), sy(nY - 2.6), 5 * T, 2.2 * T, 'flat', 'slate', u); R(sx(105.3), sy(nY - 0.45), 4 * u, 4 * u, '#2f6fe0'); R(sx(105.3) + u, sy(nY - 0.45) + u, 2 * u, 2 * u, '#bfe9f7'); R(sx(105.5) - u, sy(nY - 0.3), 2 * u, 0.3 * T, '#b39f72');
  for (let y = -5; y <= -3; y++) for (let x = 108; x <= 110; x++) tile(gravelTile(hash(x * 7 + y) % 5), x, y); { const im = policeTop(); ctx.save(); ctx.translate(Math.round(sx(109.5)), Math.round(sy(nY - 1.6))); ctx.rotate(-Math.PI / 2); img(im, -im.width * u / 2, -im.height * u / 2); ctx.restore(); }
  for (const [x, w, dpt, kind, col, porch] of NORTH) if (x + w >= x0 && x <= x1) { R(sx(x + w * (porch ?? 0.5)) - u, sy(nY - 0.3), 2 * u, 0.3 * T, '#b39f72'); roof(R, sx(x), sy(nY - dpt - 0.3), w * T, dpt * T, kind, col, u, porch != null ? { porch, south: true } : {}); }
  // south: a hedged front garden with a path from the pavement to the porch, the roof behind it
  for (const [x, w, dpt, kind, col, porch] of SOUTH) if (x + w >= x0 && x <= x1) { const gy = sY + 0.2; for (let k = 0; k < w; k++) img(hedgeTile(hash(x * 3 + k) % 4), sx(x + k), sy(gy) - 2 * u); for (let r = 0; r < 2; r++) { img(hedgeV(hash(x + r) % 4), sx(x) - 3 * u, sy(gy + r)); img(hedgeV(hash(x + r + 5) % 4), sx(x + w) - 3 * u, sy(gy + r)); }
    R(sx(x + w * (porch ?? 0.5)) - u, sy(gy) - 2 * u, 2 * u, 1.8 * T, '#b39f72'); roof(R, sx(x), sy(gy + 1.6), w * T, dpt * T, kind, col, u, porch != null ? { porch } : {}); }
  R(sx(75), sy(sY + 0.2), 1.6 * T, 0.8 * T, '#5c6273'); R(sx(75) + u, sy(sY + 0.2) + u, 1.6 * T - 2 * u, 0.8 * T - 2 * u, '#8b93a6');   // the bus shelter's roof
  for (let y = 3; y <= 4; y++) for (let x = 77; x <= 80; x++) tile(roadTile(hash(x * 3 + y) % 7, 'none'), x, y); for (let k = 0; k < 4; k++) R(sx(77.1 + k * 1.3), sy(sY + 0.3), u, 1.8 * T, LINE); for (const [k, look] of [[0, 1], [2, 3]]) { const im = carTop(look); ctx.save(); ctx.translate(Math.round(sx(77.75 + k * 1.3)), Math.round(sy(sY + 1.2))); ctx.rotate(Math.PI / 2); img(im, -im.width * u / 2, -im.height * u / 2); ctx.restore(); }   // the car park: four bays, two cars in
  { const px = 87, pw = 8; for (let y = 3; y <= 6; y++) for (let x = px; x < px + pw; x++) tile(meadowTile(hash(x * 5 + y * 7) % 6), x, y); R(sx(px + 0.4), sy(sY + 0.5), pw * T - 0.8 * T, 0.4 * T, '#b39f72'); R(sx(px + 3.7), sy(sY + 0.5), 0.4 * T, 3.4 * T, '#b39f72');
    for (let yy = 0; yy < 2; yy++) for (let xx = 0; xx < 3; xx++) tile(waterTile(hash(xx + yy * 3) % 6), px + 4.6 + xx, sY + 2.1 + yy); R(sx(px + 4.6), sy(sY + 1.6), 3 * T, u, PAL.waterLight);
    for (const [cx, cy, v] of [[px + 1.2, sY + 1.6, 0], [px + 2.4, sY + 2.9, 1], [px + 1, sY + 3.6, 2], [px + 7, sY + 3.2, 1]]) img(crown(v), sx(cx) - 12 * u, sy(cy) - 12 * u); }   // the park: lawn, paths, a pond, four trees
}

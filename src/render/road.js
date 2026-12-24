// Build 374: the road to the station, drawn from above as you drive it. Build 677 (FREIGHT-ART.md, after the station was
// rebuilt): true top-down all the way, in the farm's 16-px art at the game's scale, nothing placed by chance. The road is
// tarmac with worn lanes, white edges and a dashed line; the rules are painted on it as a road paints them (a stop line
// and STOP across your lane, a limit roundel at each zone's start, the lights' line with the lamp at the kerb). The
// country is hand-made field segments sixteen tiles long (wheat, a wood, a ploughed field with a barn, a meadow with a
// pond, a farm, a lane with telephone poles), chosen by the road's own seed with no segment twice running. The village is
// one map of roofs: terraces, a chapel, the police station, a shop row, back gardens, a car park, a park. The road ends
// in the station's yard from above, the same yard the station scene shows. The traffic and your vehicle are top-down
// sprites, the dashboard a panel in the HUD's own style.
import { LENGTH, ZONES, STOP_X, LIGHT_X, POLICE_X, ROAD_HALF, KMH, VEHICLES, limitAt, lightAt, trafficAt } from '../road.js';
import { CONFIG } from '../config.js';
import { PAL, pixelDrawer, makeCanvas, ownOutline } from './palette.js';
import { drawText, textWidth } from './font.js';
import { grassTile, bayTile } from './sprites.js';
const cache = new Map();
function sprite(key, w, h, draw, outline = null) {
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); if (outline === 'own') ownOutline(ctx, w, h); cache.set(key, c); return c;
}
const hash = n => { let h = (Math.floor(n) * 2654435761) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h; };
const CAR_COLS = ['#c0392b', '#2e6fb7', '#e6b33a', '#4f8a3a', '#e9e3d6'];
// ---------- the surface ----------
const TAR = '#4a4a52', TAR_W = '#53535b', TAR_D = '#43434b';
const roadTile = (v, row) => sprite(`rdTar${v}${row}`, 16, 16, P => { P.rect(0, 0, 16, 16, TAR); for (let i = 0; i < 6; i++) P.px((i * 5 + v * 7) % 16, (i * 3 + v) % 16, i % 2 ? TAR_W : TAR_D);
  if (row === 'top') { P.rect(0, 2, 16, 2, '#e9e6dc'); if (v % 5 === 0) P.rect(6, 2, 3, 2, TAR); P.rect(0, 9, 16, 4, TAR_W); } if (row === 'bot') { P.rect(0, 12, 16, 2, '#e9e6dc'); if (v % 5 === 2) P.rect(9, 12, 3, 2, TAR); P.rect(0, 3, 16, 4, TAR_W); }   // the edge line, worn here and there; the lane's worn band
  if (row === 'mid') { P.rect(0, 7, 12, 2, '#f2d24a'); } });   // the centre line: 12 on, 4 off
const shoulderTile = (v, side) => sprite(`rdSh${v}${side}`, 16, 16, P => { P.rect(0, 0, 16, 16, PAL.grass); for (let i = 0; i < 4; i++) P.px((i * 7 + v * 3) % 16, (i * 5 + v * 11) % 16, i % 2 ? PAL.grass2 : PAL.grassDark);
  if (side === 'n') { P.rect(0, 13, 16, 1, '#c9bfa6'); P.rect(0, 14, 16, 2, '#8f7a52'); P.px(3 + v % 5, 14, '#a68d5f'); } else { P.rect(0, 0, 16, 2, '#8f7a52'); P.rect(0, 2, 16, 1, '#c9bfa6'); P.px(11 - v % 5, 1, '#a68d5f'); } });   // a pale kerb line and an earth shoulder
const paveTile = (v, side) => sprite(`rdPave${v}${side}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#cfc7b4'); P.rect(v % 2 ? 7 : 11, 0, 1, 16, '#bdb4a0'); P.rect(0, 7, 16, 1, '#bdb4a0'); P.px(3 + v % 4, 3, '#c4bca8'); P.px(12 - v % 4, 11, '#c4bca8');
  if (side === 'n') { P.rect(0, 14, 16, 2, '#a59c88'); P.rect(0, 13, 16, 1, '#e3dccb'); } else { P.rect(0, 0, 16, 2, '#a59c88'); P.rect(0, 2, 16, 1, '#e3dccb'); } });   // slabs with a kerb at the road
// ---------- the country, from above ----------
const wheatTile = v => sprite(`rdWheat${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#c9a84a'); for (let y = 1; y < 16; y += 4) P.rect(0, y, 16, 1, '#a88a30'); for (let i = 0; i < 6; i++) P.px((i * 5 + v * 3) % 16, (i * 3 + v) % 16 | 1, '#e0c05a'); });
const ploughTile = v => sprite(`rdPlough${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, PAL.soil); for (let y = 0; y < 16; y += 4) { P.rect(0, y, 16, 2, PAL.soilDark); P.rect(0, y + 2, 16, 1, '#9a6e46'); } P.px(2 + v % 7, 5, '#5a3b22'); });
const meadowTile = v => sprite(`rdMeadow${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#7aa85a'); for (let i = 0; i < 5; i++) P.px((i * 7 + v * 3) % 16, (i * 5 + v * 11) % 16, i % 2 ? '#86b464' : '#6a944c'); if (v % 3 === 0) { P.px(4, 10, '#f4f1ea'); P.px(11, 5, '#f6c453'); } });
const waterTile = v => sprite(`rdWater${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, PAL.water); P.rect((v * 5) % 10, 3 + (v % 4), 5, 1, PAL.waterLight); P.rect((v * 7 + 4) % 10, 10 + (v % 3), 4, 1, PAL.waterLight); });
const woodTile = v => sprite(`rdWood${v}`, 16, 16, P => { P.rect(0, 0, 16, 16, '#2f5a2e'); for (let i = 0; i < 5; i++) P.px((i * 7 + v * 3) % 16, (i * 5 + v) % 16, '#274a26'); });
// a crown from above (16 × 16): lit from the top-left, a dark edge, a bit of shadow on the ground to the bottom-right
const crown = v => sprite(`rdCrown${v}`, 18, 18, P => { const r = 6 + (v % 3); P.disc(9 + 2, 9 + 2, r, 'rgba(20,15,10,0.22)'); P.disc(9, 9, r, '#3f7a3a'); P.disc(8, 8, r - 2, '#4c8f48'); P.disc(7, 7, Math.max(1, r - 4), '#5fa14a'); for (let i = 0; i < 6; i++) P.px(9 - r + 2 + (i * 5 + v) % (r * 2 - 3), 9 - r + 3 + (i * 3 + v) % (r * 2 - 5), i % 2 ? '#2f6a2e' : '#4c8f48'); });
const hedgeTile = v => sprite(`rdHedge${v}`, 16, 6, P => { P.rect(0, 1, 16, 4, '#2f5a2e'); P.rect(0, 1, 16, 1, '#4c8f48'); for (let i = 0; i < 4; i++) P.px((i * 5 + v * 3) % 16, 2 + (i % 2), '#3f7a3a'); P.rect(0, 5, 16, 1, 'rgba(20,15,10,0.25)'); });
const gateSprite = () => sprite('rdGate', 12, 6, P => { P.rect(0, 1, 12, 1, PAL.fence); P.rect(0, 3, 12, 1, PAL.fence); P.rect(0, 0, 2, 5, '#7a5a34'); P.rect(10, 0, 2, 5, '#7a5a34'); for (let x = 3; x < 10; x += 3) P.px(x, 2, PAL.fence); }, 'own');
const poleSprite = () => sprite('rdPole', 8, 8, P => { P.rect(3, 3, 2, 2, '#6a4220'); P.rect(1, 3, 6, 1, '#8c5a2b'); P.px(5, 5, 'rgba(20,15,10,0.3)'); P.px(6, 6, 'rgba(20,15,10,0.3)'); });
// a roof from above: a gabled one has its ridge along the road, the slope toward the road lit, the far slope shaded;
// a hipped one adds the end slopes; a flat one is a parapet with a skylight; eaves shadow on the ground to the south-east
const ROOFS = { slate: ['#4a4f5a', '#5d6370', '#2f333b'], red: ['#b84a3c', '#cf5f4f', '#8f3730'], brown: ['#6a5650', '#7d6a62', '#4e403b'], green: ['#3f6b4a', '#4e7f5a', '#2e4f36'] };
function roof(R, x, y, w, h, kind, col, u, chimney = true) {
  const [m, l, d] = ROOFS[col] || ROOFS.slate;
  R(x + 3 * u, y + 3 * u, w, h, 'rgba(20,15,10,0.28)');   // the eaves' shadow on the ground
  if (kind === 'flat') { R(x, y, w, h, '#8a8478'); R(x + 2 * u, y + 2 * u, w - 4 * u, h - 4 * u, '#a9a398'); R(x, y, w, u, '#c4bfb2'); R(x, y, u, h, '#c4bfb2'); R(x + w - u, y, u, h, '#5e5852'); R(x, y + h - u, w, u, '#5e5852'); R(x + w * 0.6, y + h * 0.3, 6 * u, 4 * u, '#5c6273'); R(x + w * 0.6 + u, y + h * 0.3 + u, 4 * u, 2 * u, '#9cc7e8'); }   // a parapet, a skylight
  else { const half = Math.round(h / 2 / u) * u; R(x, y, w, half, l); R(x, y + half, w, h - half, m); R(x, y + half - u, w, u, d); for (let yy = y + 2 * u; yy < y + h; yy += 3 * u) for (let xx = x + ((yy / (3 * u)) % 2) * 4 * u; xx < x + w; xx += 8 * u) R(xx, yy, u, u, d);   // the ridge and the slates
    if (kind === 'hip') { for (let k = 0; k < half; k += u) { R(x + k, y + k, u, h - 2 * k, d); R(x + w - u - k, y + k, u, h - 2 * k, d); } } R(x, y, w, u, l); R(x, y + h - u, w, u, d); }
  if (chimney) { R(x + w - 8 * u, y + 2 * u, 4 * u, 4 * u, '#6e2a20'); R(x + w - 8 * u, y + 2 * u, 4 * u, u, '#8f3730'); }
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
const roundel = n => sprite(`rdRound${n}`, 14, 14, (P, ctx) => { P.disc(7, 7, 6, '#e9e6dc'); P.disc(7, 7, 4, TAR); drawText(ctx, String(n), 7 - Math.floor((String(n).length * 4 - 1) / 2), 4, '#e9e6dc', 1, null); });
// ---------- the HUD pieces, as the DOM panels are: cream in a dark frame with a wood ring and a shadow ----------
function panel(ctx, x, y, w, h, u) { const R = (a, b, c, d, e) => { ctx.fillStyle = e; ctx.fillRect(Math.round(a), Math.round(b), Math.round(c), Math.round(d)); }; R(x + 2 * u, y + 2 * u, w, h, 'rgba(0,0,0,0.25)'); R(x - 2 * u, y - 2 * u, w + 4 * u, h + 4 * u, '#3b2314'); R(x - u, y - u, w + 2 * u, h + 2 * u, '#8c5a2b'); R(x, y, w, h, '#3b2314'); R(x + u, y + u, w - 2 * u, h - 2 * u, '#f5e6c3'); }
const label = (ctx, s, cx, y, sc, col = '#3b2314') => drawText(ctx, s, Math.round(cx - textWidth(s, sc) / 2), y, col, sc, null);
const houseIcon = () => sprite('rdHouseI', 10, 9, P => { P.rect(1, 4, 8, 5, '#e4cfa4'); P.rect(0, 1, 10, 3, '#b84a3c'); P.rect(4, 6, 2, 3, PAL.door); }, 'own');
const stationIcon = () => sprite('rdStationI', 12, 9, P => { P.rect(0, 2, 12, 5, '#a8382c'); P.rect(0, 0, 12, 2, '#4a4f5a'); P.rect(0, 7, 12, 2, '#5c6273'); P.px(2, 8, '#1f1f22'); P.px(9, 8, '#1f1f22'); }, 'own');

// ---------- the country's segments: sixteen tiles each, drawn by hand, one row of them a side ----------
const SEG = 16;
const COUNTRY = ['wheat', 'wood', 'plough', 'meadow', 'farm', 'lane'];
function segmentAt(x, side) { const k = Math.floor(x / SEG), h = hash(k * 2 + (side > 0 ? 1 : 0) + 11); let i = h % COUNTRY.length; const prev = hash((k - 1) * 2 + (side > 0 ? 1 : 0) + 11) % COUNTRY.length; if (i === prev) i = (i + 1) % COUNTRY.length; return { kind: COUNTRY[i], x0: k * SEG, v: h >>> 4 }; }
export function drawRoad(ctx, vw, vh, d, now, opts = {}) {
  const T = opts.T || 64, u = T / 16, sc = Math.max(1, Math.round(u / 2)), camX = d.x - (d.dir > 0 ? 0.38 : 0.62) * vw / T, camY = -vh / T / 2, sx = x => (x - camX) * T, sy = y => (y - camY) * T;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); };
  const img = (im, x, y, k = u) => ctx.drawImage(im, Math.round(x), Math.round(y), im.width * k, im.height * k);
  ctx.imageSmoothingEnabled = false;
  const x0 = Math.floor(camX) - 3, x1 = Math.ceil(camX + vw / T) + 3, rows0 = Math.floor(camY) - 1, rows1 = Math.ceil(camY + vh / T) + 1;
  const inVillage = x => x >= ZONES[1].x0 && x < ZONES[1].x1, inStation = x => x >= LENGTH - 10, onRoad = x => x >= -3 && x < LENGTH + 1;
  // the ground, a tile at a time: the country's fields, the village's pavements and gardens, the station's gravel; then the road over it
  for (let x = x0; x <= x1; x++) for (let y = rows0; y <= rows1; y++) {
    const yc = y + 0.5, side = yc < 0 ? -1 : 1, dist = Math.abs(yc) - ROAD_HALF;   // dist: tiles out from the road's edge
    let im;
    if (onRoad(x) && Math.abs(yc) < ROAD_HALF) im = roadTile(hash(x * 31 + y * 17) % 7, yc < -ROAD_HALF + 1 ? 'top' : yc > ROAD_HALF - 1 ? 'bot' : 'mid');
    else if (inStation(x) && x >= LENGTH - 4 && dist < 8) im = bayTile(0, (x * 7 + y * 3) % 5);
    else if (inVillage(x) && dist < 1) im = paveTile(hash(x * 13 + y) % 4, side < 0 ? 'n' : 's');
    else if (inVillage(x)) im = grassTile(hash(x * 31 + y * 17) % 3, 1, 0);
    else if (dist < 1 && onRoad(x)) im = shoulderTile(hash(x * 13 + y) % 5, side < 0 ? 'n' : 's');
    else if (inStation(x)) im = grassTile(hash(x * 31 + y * 17) % 3, 1, 0);   // the station's approach: grass, the fields behind
    else { const S = segmentAt(x, side), k = S.kind, fx = x - S.x0;   // the field: its surface by the segment's kind
      if (k === 'wheat' && dist >= 2) im = wheatTile(hash(x * 3 + y * 7) % 5); else if (k === 'plough' && dist >= 2) im = ploughTile(hash(x * 3 + y) % 5); else if (k === 'meadow' && dist >= 2) im = (fx >= 5 && fx <= 8 && dist >= 3 && dist <= 4) ? waterTile(hash(x + y * 3) % 6) : meadowTile(hash(x * 5 + y * 7) % 6); else if (k === 'wood' && dist >= 2) im = woodTile(hash(x * 3 + y * 5) % 5); else im = grassTile(hash(x * 31 + y * 17) % 3, 1, 0); }
    img(im, sx(x), sy(y));
  }
  // what stands on the fields: hedges along the field edges, a gate, crowns in the wood, the barn, the farm, the poles
  for (let x = x0; x <= x1; x++) { if (inVillage(x) || inStation(x) || !onRoad(x)) continue;
    for (const side of [-1, 1]) { const S = segmentAt(x, side), k = S.kind, fx = x - S.x0, yE = side < 0 ? -ROAD_HALF - 2 : ROAD_HALF + 2;   // yE: the field's edge, two tiles out
      if (k === 'wheat' || k === 'plough' || k === 'meadow') { if (fx === 7) img(gateSprite(), sx(x) + 2 * u, sy(side < 0 ? yE - 0.2 : yE - 0.2) - 2 * u); else img(hedgeTile(hash(x) % 4), sx(x), sy(yE) - 3 * u); }
      if (k === 'wood') { for (let r = 0; r < 5; r++) { const h2 = hash(x * 7 + r * 13 + side * 3); if (h2 % 4 === 3) continue; const ox = ((h2 >>> 3) % 9) * u, oy = ((h2 >>> 7) % 7) * u; img(crown(h2 % 3), sx(x) - 4 * u + ox, sy(side < 0 ? yE - 0.6 - r * 1.1 : yE + 0.2 + r * 1.1) + oy - 9 * u); } }   // a wood: crowns five deep, staggered by the hash, never a grid
      if (k === 'plough' && fx === 12) roof(R, sx(x), sy(side < 0 ? yE - 4.5 : yE + 2.2), 3 * T, 2 * T, 'gable', 'red', u);   // the barn at the field's far end
      if (k === 'farm') { if (fx === 3) { R(sx(x), sy(side < 0 ? yE - 3 : yE), 6 * T, 3 * T, '#b39f72'); roof(R, sx(x) + T, sy(side < 0 ? yE - 2.8 : yE + 0.4), 3 * T, 2 * T, 'gable', 'brown', u); roof(R, sx(x) + 4.5 * T, sy(side < 0 ? yE - 2.6 : yE + 0.6), 1.5 * T, 1.5 * T, 'flat', 'slate', u, false); }   // the yard, the house, a shed
        if (fx === 10) { const im = tractorTop(); img(im, sx(x), sy(side < 0 ? yE - 1.2 : yE + 0.4)); } if (fx === 0 || fx === 15) img(hedgeTile(hash(x) % 4), sx(x), sy(yE) - 3 * u); }
      if (k === 'lane') { if (fx >= 6 && fx <= 8) { for (let yy = 0; yy < 6; yy++) img(shoulderTile(hash(x + yy) % 5, 'n'), sx(x), sy(side < 0 ? yE - yy - 1 : yE + yy)); } else if (x % 5 === 2) img(poleSprite(), sx(x) + 4 * u, sy(side < 0 ? yE - 0.4 : yE + 0.2)); }   // a lane turning off; poles every five tiles
    } }
  // the village: one map of roofs on the north side, houses and gardens on the south, a side road at the stop sign's crossroads
  if (x1 >= ZONES[1].x0 - 8 && x0 <= ZONES[1].x1 + 8) drawVillage(ctx, R, img, sx, sy, T, u, x0, x1);
  // the station from above at the road's end: the yard's wall, the station's roof south of the road, the pad, the platform and the tracks
  if (x1 >= LENGTH - 12) drawStationEnd(ctx, R, img, sx, sy, T, u, rows0, rows1);
  // the rules painted on the road: a limit roundel at each zone's start in your lane; the stop line and STOP; the lights' line and the lamp at the kerb
  for (const z of ZONES) { const zx = d.dir > 0 ? z.x0 : z.x1 - 1; if (zx >= x0 - 1 && zx <= x1 && zx > 0 && zx < LENGTH) img(roundel(z.limit), sx(zx) + u, sy(0.75 * d.dir) - 7 * u); }
  { const lx = d.dir > 0 ? STOP_X : STOP_X + 4; if (lx > x0 - 6 && lx < x1 + 2) { R(sx(lx) - 2 * u, sy(d.dir > 0 ? 0.1 : -ROAD_HALF + 0.1), 3 * u, (ROAD_HALF - 0.2) * T, '#ffffff'); const s = 'STOP', w = textWidth(s, 2 * sc); drawText(ctx, s, sx(lx) - w - 6 * u, sy(0.75 * d.dir) - 5 * sc, '#ffffff', 2 * sc, null); } }
  { const lx = d.dir > 0 ? LIGHT_X : LIGHT_X + 3, c = lightAt(d.t); if (lx > x0 - 3 && lx < x1 + 3) { R(sx(lx), sy(d.dir > 0 ? 0.1 : -ROAD_HALF + 0.1), 2 * u, (ROAD_HALF - 0.2) * T, '#e9e6dc'); img(lampHead(c), sx(lx) + 4 * u, sy(d.dir > 0 ? ROAD_HALF + 0.05 : -ROAD_HALF - 0.4)); ctx.fillStyle = c === 'red' ? 'rgba(224,58,58,0.18)' : c === 'amber' ? 'rgba(240,160,32,0.16)' : 'rgba(58,192,96,0.14)'; ctx.fillRect(sx(lx) - T, sy(d.dir > 0 ? 0 : -ROAD_HALF), 2 * T, ROAD_HALF * T); } }
  // the traffic, then you: the body centred on its lane, a soft shadow a little down and right
  const shadow = (x, y, w, h) => R(x - w / 2 + 2 * u, y - h / 2 + 3 * u, w, h, 'rgba(20,15,10,0.25)');
  for (const c of trafficAt(d.t, d.dir, d)) { if (c.x < x0 - 3 || c.x > x1 + 3) continue; const im = c.tractor ? tractorTop() : carTop(c.look); ctx.save(); ctx.translate(sx(c.x), sy(c.y)); if (c.dir < 0) ctx.rotate(Math.PI); shadow(0, 0, im.width * u, im.height * u); ctx.drawImage(im, Math.round(-im.width * u / 2), Math.round(-im.height * u / 2), im.width * u, im.height * u); ctx.restore(); }
  { const im = mineTop(['truck', 'van', 'lorry'][d.level || 0], opts.load || 0, opts.slots || 6); ctx.save(); ctx.translate(sx(d.x), sy(d.y)); ctx.rotate(d.heading); shadow(0, 0, im.width * u, im.height * u); ctx.drawImage(im, Math.round(-im.width * u / 2), Math.round(-im.height * u / 2), im.width * u, im.height * u); ctx.restore(); }
  // the dashboard, one panel bottom-right: the speed large, the limit, a bar against the limit, the way along the road
  const kmh = Math.round(Math.abs(d.speed) * KMH), lim = limitAt(d.x), over = kmh > lim + 5, near = kmh > lim - 5, dw = 72 * u, dh = 40 * u, bx = vw - dw - 5 * u, by = vh - dh - 5 * u;
  panel(ctx, bx, by, dw, dh, u);
  drawText(ctx, String(kmh), bx + 5 * u, by + 4 * u, over ? '#c62828' : '#3b2314', 4 * sc, null); drawText(ctx, 'KM/H', bx + 5 * u + textWidth(String(kmh), 4 * sc) + 3 * u, by + 4 * u + 14 * sc, '#8a5a2b', sc, null);
  img(roundel(lim), bx + dw - 20 * u, by + 4 * u); drawText(ctx, 'LIMIT', bx + dw - 20 * u, by + 19 * u, '#8a5a2b', sc, null);
  { const px = bx + 5 * u, py = by + 22 * u, pw = dw - 10 * u; R(px, py, pw, 4 * u, '#3b2314'); R(px + u, py + u, (pw - 2 * u) * Math.min(1, kmh / (lim + 20)), 2 * u, over ? '#c62828' : near ? '#e9a93a' : '#5fa14a'); R(px + u + (pw - 2 * u) * lim / (lim + 20), py, u, 4 * u, '#f5e6c3'); }
  { const px = bx + 5 * u, py = by + 31 * u, pw = dw - 10 * u, prog = Math.max(0, Math.min(1, d.x / LENGTH)); R(px + 6 * u, py + 3 * u, pw - 14 * u, u, '#8a5a2b'); img(houseIcon(), px - u, py - u, Math.max(1, Math.round(u / 2))); img(stationIcon(), px + pw - 7 * u, py - u, Math.max(1, Math.round(u / 2))); R(px + 6 * u + (pw - 14 * u) * prog - u, py + u, 3 * u, 5 * u, '#c94a2e'); }
  if (opts.hint) { const w = textWidth(opts.hint, sc) + 8 * u, h = 5 * sc + 4 * u; panel(ctx, vw / 2 - w / 2, 5 * u, w, h, u); label(ctx, opts.hint, vw / 2, 7 * u, sc); }
  // Build 375: pulled over: a crash shows where they touched (sparks, then a puff); the police car comes up behind you, its lights going, and stops; then the card
  const C = opts.caught; if (C) {
    if (C.at) { const ax = sx(C.at.x), ay = sy(C.at.y), k = Math.min(1, C.t / 0.9), p = Math.min(1, C.t / 2.5);
      for (let i = 0; i < 5; i++) { const r = Math.round(T * (0.25 + p * 0.5) * (0.7 + (i % 3) * 0.2) / u), cx = Math.round((ax + Math.cos(i * 1.3) * T * 0.3 * (1 + p)) / u), cy = Math.round((ay - p * T * 0.6 + Math.sin(i * 1.3) * T * 0.2) / u); ctx.fillStyle = `rgba(235,235,230,${(0.75 * (1 - p * 0.6)).toFixed(2)})`; for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) ctx.fillRect((cx + xx) * u, (cy + yy) * u, u, u); }
      for (let i = 0; i < 14; i++) { const a = i * 0.45 + 0.3, r = (10 + (i % 3) * 9) * (0.3 + k * 1.7), z = (i % 3 ? 2 : 3) * u; if (k < 0.85) R(ax + Math.cos(a) * r - z / 2, ay + Math.sin(a) * r - z / 2, z, z, i % 2 ? '#ffe070' : '#ffffff'); } }
    const V = VEHICLES[Math.min(VEHICLES.length - 1, d.level || 0)], e = Math.min(1, C.t / 1.4), ease = 1 - (1 - e) * (1 - e), back = -d.dir * (V.len / 2 + 1.1), px = d.x + back - d.dir * 14 * (1 - ease), py = 0.75 * d.dir;
    ctx.save(); ctx.translate(sx(px), sy(py)); if (d.dir < 0) ctx.rotate(Math.PI); const im = policeTop(); shadow(0, 0, im.width * u, im.height * u); ctx.drawImage(im, Math.round(-im.width * u / 2), Math.round(-im.height * u / 2), im.width * u, im.height * u); const f = Math.floor(now / 140) % 2; R(-T * 0.9, -T * 0.9, T * 1.8, T * 1.8, f ? 'rgba(60,120,255,0.22)' : 'rgba(255,60,60,0.22)'); ctx.restore();
    if (C.t > 1.2) { ctx.fillStyle = Math.floor(now / 160) % 2 ? 'rgba(220,40,40,0.16)' : 'rgba(40,90,230,0.16)'; ctx.fillRect(0, 0, vw, vh); const lines = ['PULLED OVER', C.why, C.bail ? `BAIL: $${C.bail.toLocaleString('en-US')}` : ''].filter(Boolean), w = Math.max(...lines.map(l => textWidth(l, sc))) + 12 * u, h = lines.length * 8 * sc + 6 * u;
      panel(ctx, vw / 2 - w / 2, vh / 2 - h / 2, w, h, u); lines.forEach((l, i) => label(ctx, l, vw / 2, vh / 2 - h / 2 + 3 * u + i * 8 * sc, sc, i === 0 ? '#c62828' : '#3b2314')); }
  }
}
// the village map: a terrace of roofs north of the road with a side street and the chapel, the police station with its car
// in a yard, a shop row; south: houses with gardens, the crossroads at the stop sign, a bus shelter, a car park, the park.
// Each entry: x (tile), w (tiles), d (depth, tiles), kind, colour; y is measured out from the road's edge (north: up)
const NORTH = [[63, 4, 2.5, 'gable', 'slate'], [67.5, 3, 2, 'gable', 'red'], [75, 4, 2.5, 'flat', 'slate'], [79.5, 3, 2, 'gable', 'brown'], [83, 4, 2.5, 'hip', 'slate'], [93, 3, 2, 'gable', 'red'], [96.5, 4, 2, 'flat', 'slate'], [107.5, 3, 2.2, 'gable', 'slate'], [111, 4, 2.6, 'hip', 'red'], [115.5, 2, 2, 'gable', 'brown']];
const SOUTH = [[64, 3, 2.2, 'gable', 'red'], [68, 3, 2, 'gable', 'slate'], [82, 4, 2, 'flat', 'slate'], [96, 3, 2.2, 'gable', 'brown'], [100, 3, 2, 'gable', 'slate'], [104, 4, 2.4, 'hip', 'red'], [108.5, 3, 2, 'gable', 'slate'], [112.5, 5, 3, 'hip', 'green']];
function drawVillage(ctx, R, img, sx, sy, T, u, x0, x1) {
  const nY = -ROAD_HALF - 1, sY = ROAD_HALF + 1;   // the pavements' outer edges
  // the side road at the crossroads (STOP_X), both ways, and the side street north at 88
  for (const [cx, up, down] of [[STOP_X + 1, true, true], [88.5, true, false]]) for (let y = -12; y <= 12; y++) { if (y > -ROAD_HALF - 1 && y < ROAD_HALF + 1) continue; if ((y < 0 && !up) || (y > 0 && !down)) continue; for (let k = 0; k < 2; k++) img(roadTile(hash(cx * 3 + y + k) % 7, 'none'), sx(cx + k), sy(y)); R(sx(cx) - u, sy(y), u, T, '#e9e6dc'); R(sx(cx + 2), sy(y), u, T, '#e9e6dc'); }
  // the chapel: a steep roof, a tower with a cross, at 87..92 north; the police station at 101..106 north with its car in a yard
  roof(R, sx(87), sy(nY - 3.2), 5 * T, 2.6 * T, 'gable', 'slate', u, false); R(sx(87.2), sy(nY - 1.1), 1.2 * T, 1.2 * T, '#8a8478'); R(sx(87.2), sy(nY - 1.1), 1.2 * T, u, '#c4bfb2'); R(sx(87.7), sy(nY - 1.3), 4 * u, 3 * u, '#c9a227'); R(sx(87.5) + 2 * u, sy(nY - 1.2), 2 * u, 5 * u, '#c9a227');
  roof(R, sx(101), sy(nY - 2.6), 5 * T, 2.2 * T, 'flat', 'slate', u, false); R(sx(103.3), sy(nY - 0.45), 4 * u, 4 * u, '#2f6fe0'); R(sx(103.3) + u, sy(nY - 0.45) + u, 2 * u, 2 * u, '#bfe9f7');   // the blue lamp over its door
  R(sx(106.2), sy(nY - 2.6), 2.4 * T, 2.2 * T, '#5b5f66'); { const im = policeTop(); ctx.save(); ctx.translate(sx(107.4), sy(nY - 1.5)); ctx.rotate(-Math.PI / 2); ctx.drawImage(im, -im.width * u / 2, -im.height * u / 2, im.width * u, im.height * u); ctx.restore(); }   // the yard, the car parked nose to the road
  for (const [x, w, dpt, kind, col] of NORTH) if (x + w >= x0 && x <= x1) roof(R, sx(x), sy(nY - dpt - 0.3), w * T, dpt * T, kind, col, u);
  // south: gardens behind the houses (a hedge square, a path), a bus shelter, the car park, the park with its pond and crowns
  for (const [x, w, dpt, kind, col] of SOUTH) if (x + w >= x0 && x <= x1) { R(sx(x), sy(sY + 0.3 + dpt), w * T, 2.2 * T, '#7aa85a'); for (let k = 0; k < w; k++) { img(hedgeTile(hash(x * 3 + k) % 4), sx(x + k), sy(sY + 0.3 + dpt + 2.2) - 2 * u); } R(sx(x + w / 2) - u, sy(sY + 0.3 + dpt), 2 * u, 2.2 * T, '#b39f72'); roof(R, sx(x), sy(sY + 0.3), w * T, dpt * T, kind, col, u); }
  R(sx(75), sy(sY + 0.2), 1.6 * T, 0.8 * T, '#5c6273'); R(sx(75) + u, sy(sY + 0.2) + u, 1.6 * T - 2 * u, 0.8 * T - 2 * u, '#8b93a6');   // the bus shelter's roof
  R(sx(77), sy(sY + 0.2), 4 * T, 2.2 * T, '#4a4a52'); for (let k = 0; k < 3; k++) { R(sx(77.3 + k * 1.3), sy(sY + 0.3), u, 2 * T, '#e9e6dc'); } for (const [k, look] of [[0, 1], [2, 3]]) { const im = carTop(look); ctx.save(); ctx.translate(sx(77.95 + k * 1.3), sy(sY + 1.3)); ctx.rotate(Math.PI / 2); ctx.drawImage(im, -im.width * u / 2, -im.height * u / 2, im.width * u, im.height * u); ctx.restore(); }   // the car park, two cars in
  { const px = 87, pw = 8; R(sx(px), sy(sY + 0.2), pw * T, 4 * T, '#7aa85a'); R(sx(px + 0.4), sy(sY + 0.5), pw * T - 0.8 * T, 0.5 * T, '#b39f72'); R(sx(px + 3.6), sy(sY + 0.5), 0.5 * T, 3.4 * T, '#b39f72');   // the park's lawn and paths
    for (let yy = 0; yy < 2; yy++) for (let xx = 0; xx < 3; xx++) img(waterTile(hash(xx + yy * 3) % 6), sx(px + 4.6 + xx), sy(sY + 1.6 + yy)); R(sx(px + 4.6), sy(sY + 1.6), 3 * T, u, PAL.waterLight);
    for (const [cx, cy, v] of [[px + 1.2, sY + 1.4, 0], [px + 2.4, sY + 2.6, 1], [px + 1, sY + 3.2, 2], [px + 7, sY + 3, 1]]) img(crown(v), sx(cx) - 9 * u, sy(cy) - 9 * u); }
}
// the station from above at the road's end: the road runs on into the yard along its top; the station's roof, long and slate, stands
// south of the road where the station scene has it; the pad with its stacks, the platform, the line running east and west
function drawStationEnd(ctx, R, img, sx, sy, T, u, rows0, rows1) {
  const x0 = LENGTH - 4;
  for (let y = -ROAD_HALF - 1; y > rows0 - 1; y--) for (let x = x0; x < LENGTH + 12; x++) img(grassTile(hash(x * 31 + y * 17) % 3, 1, 0), sx(x), sy(y));   // beyond the wall
  R(sx(x0), sy(-ROAD_HALF - 1), 16 * T, 4 * u, '#8a4a3a'); R(sx(x0), sy(-ROAD_HALF - 1), 16 * T, u, '#a9a398');   // the yard's wall along the top
  roof(R, sx(LENGTH + 0.5), sy(ROAD_HALF + 0.6), 7 * T, 3 * T, 'gable', 'slate', u);   // the station: its long roof south of the road
  R(sx(LENGTH + 8), sy(ROAD_HALF + 0.8), 4.5 * T, 2.6 * T, '#bdb5a2'); for (let k = 0; k < 4; k++) R(sx(LENGTH + 8.3 + (k % 2) * 2.1), sy(ROAD_HALF + 1 + Math.floor(k / 2) * 1.2), 1.8 * T, T, '#cfc7b4');   // the pad and its slots
  R(sx(x0), sy(ROAD_HALF + 4), 16 * T, 0.8 * T, '#cfc7b4'); R(sx(x0), sy(ROAD_HALF + 4.7), 16 * T, 2 * u, '#f2d24a');   // the platform, its yellow line
  for (let x = x0; x < LENGTH + 12; x++) { R(sx(x), sy(ROAD_HALF + 5), T, T, '#5e5852'); for (let k = 0; k < 3; k++) R(sx(x) + (k * 5 + 1) * u, sy(ROAD_HALF + 5) + 3 * u, 3 * u, 10 * u, '#5a3a20'); R(sx(x), sy(ROAD_HALF + 5) + 4 * u, T, 2 * u, '#c0c0c8'); R(sx(x), sy(ROAD_HALF + 5) + 10 * u, T, 2 * u, '#c0c0c8'); }   // the line
  R(sx(LENGTH + 1), sy(-ROAD_HALF) - 2 * u, 2 * u, ROAD_HALF * 2 * T + 4 * u, '#e9e6dc');   // where the road's tarmac stops
}

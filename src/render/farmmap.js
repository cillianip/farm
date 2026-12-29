// Build 278: the farm map. The whole farm from above, a few pixels a tile, coloured by what each part is for: the fields
// (greens and browns), the kitchen (terracotta), delivery (greys and the trucks' blue, the van's cream) and the house.
// Each area gets its name on the map; land you could still buy is shaded and outlined chunk by chunk.
import { tileAt, isTree, viewBounds, YARD, BUILDINGS, CHUNK, chunkOfTile, ownsChunk, chunkInRange, chunkOrigin, isOwnedFarmland, CHUNK_RANGE, vanSpotOf, MEADOW } from '../world.js';
import * as S from '../sim.js';
import { drawText, textWidth } from './font.js';
import { lookTag, FARMER_TAGS, playerLook } from './sprites.js';

export const MAP_GROUPS = [
  { name: 'Fields', items: [['Farmland', '#6fa04a'], ['Beds', '#7a5230'], ['Crops', '#8cc43e'], ['Machines and belts', '#46405a'], ['Fences, coops and barns', '#a87a48']] },
  { name: 'Kitchen', items: [['Kitchen floor', '#c0643f'], ['Stoves and stations', '#7a3a28']] },
  { name: 'Delivery', items: [['Track', '#b89a68'], ['Gravel', '#a49e90'], ['Trucks', '#4f8fcf'], ['The van', '#efe3c4']] },
  { name: 'Home', items: [['House and yard', '#b9cf8a'], ['Land to buy', '#3f6e3a'], ['Forest', '#2c5229']] },
  { name: 'Fish', items: [['Ponds', '#4f9f98'], ['Water meadow', '#a9cf8f']] },   // Build 722
];
const C = Object.fromEntries(MAP_GROUPS.flatMap(g => g.items));
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

// what a tile is on the map: a colour and the area it counts toward (for the names)
function tileLook(state, x, y) {
  const w = state.world, t = tileAt(w, x, y); if (!t) return null;
  const v = (x * 7 + y * 13) % 3, wob = 1 - v * 0.05;
  if (t.t === 'truck') return { c: C['Trucks'], area: 'bay' };
  if (t.t === 'van') return { c: C['The van'], area: 'van' };
  if (t.t === 'house' || BUILDINGS[t.t] && t.t !== 'crate' && t.t !== 'sign' && t.t !== 'roadsign' && t.t !== 'board') return { c: t.t === 'house' ? '#9a4a3a' : '#8a6a44', area: 'house' };
  if (isTree(w, x, y)) { const { cx, cy } = chunkOfTile(x, y), buy = chunkInRange(cx, cy) && !ownsChunk(w, cx, cy); return { c: shade(buy ? C['Land to buy'] : C['Forest'], wob), area: buy ? 'buy' : null }; }
  if (t.t === 'pond' || t.t === 'pondplan') return { c: t.t === 'pond' ? ((t.pw || 0) >= 1 ? C['Ponds'] : '#8a857b') : '#b8c8a0', area: 'meadow' };   // Build 722
  if (w.meadow && x >= MEADOW.x0 && x <= MEADOW.x1 && y >= MEADOW.y0 && y <= MEADOW.y1 && !t.obj && !t.belt) return { c: shade(C['Water meadow'], wob), area: 'meadow' };
  if (t.path && !t.obj && !t.belt) return { c: shade({ gravel: '#b0a283', step: '#a19e94', board: '#94724c', brick: '#9c543f', flag: '#92958c' }[t.path], wob), area: null };   // Build 791
  if (t.kfloor) return { c: t.obj ? C['Stoves and stations'] : shade(C['Kitchen floor'], (x + y) % 2 ? 1 : 0.92), area: 'kitchen' };
  if (S.inVanPadOf(state, x, y)) return { c: t.obj ? '#6a5a48' : shade(C['Gravel'], 1.05), area: 'van' };
  if (state.truck && S.inBayOf(state, x, y)) return { c: t.obj ? '#6a5a48' : shade(C['Gravel'], wob), area: 'bay' };
  if (t.track) return { c: shade(C['Track'], wob), area: 'track' };
  if (t.belt || (t.obj && t.obj.kind !== 'dcrate' && !ANIMAL.includes(t.obj.kind))) return { c: C['Machines and belts'], area: isOwnedFarmland(w, x, y) ? 'fields' : 'house' };
  if (t.crop && !t.crop.dead) return { c: C['Crops'], area: 'fields' };
  if (t.tilled) return { c: shade(C['Beds'], wob), area: 'fields' };
  if (isOwnedFarmland(w, x, y)) return { c: shade(C['Farmland'], wob), area: 'fields' };
  if (x >= YARD.x0 && x <= YARD.x1 && y >= YARD.y0 && y <= YARD.y1) return { c: shade(C['House and yard'], wob), area: 'house' };
  return { c: shade('#8fb862', wob), area: null };   // cleared ground round the bay and the lanes
}

// Build 303: the map drawn as a map: each kind of ground with its own texture (treetops for the forest, tufts in the grass,
// furrows in the beds, crops that grow, ruts in the track, speckled gravel, tiled floors), the belts with the way they run,
// the house under its roof, the trucks and the van as themselves, pins for you and your friends, on parchment with a
// title and a compass. z: screen pixels a tile (12 makes the textures read)
const hash = (x, y, k = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
// Build 465: fences, gates, coops, barns and feeders stand on the grass and are drawn as themselves, not as machines
const ANIMAL = ['fence', 'fgate', 'coop', 'barn', 'feeder', 'barnpart'];   // Build 467: and a barn's other three tiles
export function drawFarmMap(state, z = 12, others = [], layer = 'all') {   // Build 282: others: the co-op friends on the farm, a pin each in their colour; Build 309: layer: all, water, power or belts
  const w = state.world, V = viewBounds(w), W = V.x1 - V.x0, H = V.y1 - V.y0, pad = Math.round(z * 1.3), top = Math.round(z * 1.4);
  const c = document.createElement('canvas'); c.width = W * z + pad * 2; c.height = H * z + pad * 2 + top; const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
  const R = (x, y, ww, hh, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), ww, hh); };
  // the parchment it is drawn on
  R(0, 0, c.width, c.height, '#3b2314'); R(3, 3, c.width - 6, c.height - 6, '#e4cf9f'); R(5, 5, c.width - 10, c.height - 10, '#f0dcae');
  for (let i = 0; i < 140; i++) R(6 + hash(i, 1) * (c.width - 14), 6 + hash(i, 2) * (c.height - 14), 2, 1, 'rgba(140,100,50,0.12)');
  const ox = pad, oy = pad + top; R(ox - 4, oy - 4, W * z + 8, H * z + 8, '#3b2314'); R(ox - 2, oy - 2, W * z + 4, H * z + 4, '#8c5a2b');
  ctx.save(); ctx.translate(ox, oy);
  const box = {}, count = { fields: 0, beds: 0, crops: 0, kitchen: 0, buy: 0 };
  const bigs = [];
  const P = (px, py, col) => R(px, py, 1, 1, col);
  // Build 309: what stands on a tile: belts with the way they run, a mark for each kind of thing
  const stuff = (x, y, px, py, t, lit = false) => {   // lit: the belts layer, belts in a brighter purple with white arrows
    const BC = lit ? ['#7d6fc4', '#b3a8ee', '#463d80', '#ffffff'] : ['#3a3550', '#6a6488', '#25212f', '#b4afc8'];
    const o = t.obj, B = t.belt; if (B) { const dir = t.bdir ?? -1, horiz = dir === 1 || dir === 3; R(px, py, z, z, BC[0]); R(px, py + (horiz ? 1 : 0), horiz ? z : 1, horiz ? 1 : z, BC[1]); R(horiz ? px : px + z - 2, horiz ? py + z - 2 : py, horiz ? z : 1, horiz ? 1 : z, BC[2]);
      if (dir >= 0 && (x + y) % 2 === 0) { const cx = px + z / 2, cy = py + z / 2, a = z * 0.22; for (let i = -2; i <= 2; i++) { const k = Math.abs(i); if (dir === 1) P(cx + a - k, cy + i, BC[3]); else if (dir === 3) P(cx - a + k, cy + i, BC[3]); else if (dir === 2) P(cx + i, cy + a - k, BC[3]); else P(cx + i, cy - a + k, BC[3]); } } }
    if (o && !o.station && !o.wt && t.t !== 'house' && o.kind !== 'dcrate' && o.kind !== 'bigpart' && o.kind !== 'barnpart') { const k = o.kind, m = Math.round(z * 0.18), q = z - m * 2;
      if (k === 'fence' || k === 'fgate') { const nb = (dx, dy) => ANIMAL.slice(0, 2).includes(tileAt(state.world, x + dx, y + dy)?.obj?.kind), c0 = k === 'fgate' ? '#e0c088' : '#a87a48', cx = px + z / 2, cy = py + z / 2;
        if (nb(1, 0)) R(cx, cy - 1, z / 2, 2, c0); if (nb(-1, 0)) R(px, cy - 1, z / 2, 2, c0); if (nb(0, 1)) R(cx - 1, cy, 2, z / 2, c0); if (nb(0, -1)) R(cx - 1, py, 2, z / 2, c0); R(cx - 1.5, cy - 1.5, 3, 3, '#6a4a2a'); }
      else if (k === 'barn' && o.big) { const Z = z * 2, M = Math.round(Z * 0.14), Q = Z - M * 2; R(px + M, py + M + 3, Q, Q - 3, '#e8d8b0'); R(px + M - 1, py + M, Q + 2, 4, '#b8453a'); R(px + Z / 2 - 2, py + Z - M - 5, 4, 5, '#5a3a1e'); }
      else if (k === 'coop' || k === 'barn') { R(px + m, py + m + 2, q, q - 2, '#e8d8b0'); R(px + m - 1, py + m, q + 2, 3, '#b8453a'); R(px + z / 2 - 1, py + z - m - 3, 2, 3, '#5a3a1e'); }
      else if (k === 'feeder') { R(px + m + 1, py + z / 2, q - 2, q / 2 - 1, '#8c5a2b'); R(px + m + 2, py + z / 2, q - 4, 2, '#e8c860'); }
      else if (k === 'chest' || k === 'fchest') { R(px + m, py + m + 1, q, q - 1, '#8c5a2b'); R(px + m, py + m + 1, q, 2, '#b07a3e'); R(px + m, py + z / 2, q, 1, '#5a3a1e'); P(px + z / 2, py + z / 2, '#f6c453'); }
      else if (k === 'sprinkler') { R(px + m, py + m, q, q, '#5c6273'); R(px + z / 2 - 1, py + m + 1, 2, q - 2, '#7fb4e6'); R(px + m + 1, py + z / 2 - 1, q - 2, 2, '#7fb4e6'); }
      else if (k === 'desal') { R(px + m, py + m, q, q, '#e9eef2'); R(px + z / 2 - 1, py + m, 2, q, '#5c6273'); P(px + z / 2, py + m + 1, '#5cd65c'); }   // Build 349
      else if (k === 'cistern') { R(px + m, py + m, q, q, '#a9b4bc'); R(px + m + 1, py + m + 1, q - 2, q - 2, '#3f8fd6'); }
      else if (k === 'generator') { R(px + m, py + m + 1, q, q - 1, '#b8453a'); R(px + m, py + m + 1, q, 1, '#e07060'); P(px + z / 2, py + z / 2, '#f6c453'); }
      else if (k === 'pump') { const cx = px + z / 2, cy = py + z / 2; for (let i = -3; i <= 3; i++) { P(cx + i, cy + i, '#f0e6d0'); P(cx + i, cy - i, '#f0e6d0'); } P(cx, cy, '#8c5a2b'); }
      else if (t.kfloor) { R(px + m, py + m, q, q, '#6e3424'); R(px + m + 1, py + m + 1, q - 2, 2, '#f6c453'); }   // a kitchen station, lit
      else { R(px + m, py + m, q, q, '#46405a'); R(px + m, py + m, q, 1, '#6a6488'); P(px + z / 2, py + z / 2 - 1, '#f6c453'); } }   // a machine, its lamp lit
    if (o?.kind === 'dcrate') { R(px + 2, py + 2, z - 4, z - 4, '#8c5a2b'); R(px + 2, py + 2, z - 4, 2, '#c08a4a'); R(px + 2, py + z / 2, z - 4, 1, '#5a3a1e'); }
  };
  // ---- the ground, tile by tile ----
  for (let y = V.y0; y < V.y1; y++) for (let x = V.x0; x < V.x1; x++) {
    const L = tileLook(state, x, y); if (!L) continue; const px = (x - V.x0) * z, py = (y - V.y0) * z, t = tileAt(w, x, y), h1 = hash(x, y), h2 = hash(x, y, 1);
    if (isTree(w, x, y)) {   // a treetop: round, lit from the top left
      const buy = L.area === 'buy', base = buy ? '#3b6a35' : '#24461f', leaf = buy ? '#4f8546' : '#33612c', hi = buy ? '#6aa25a' : '#477a3c', dk = buy ? '#2e5629' : '#1b3518';
      R(px, py, z, z, base); const cx = px + z / 2 + (h1 - 0.5) * z * 0.25, cy = py + z / 2 + (h2 - 0.5) * z * 0.25, r = z * (0.42 + h1 * 0.12);
      for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) { const d = xx * xx + yy * yy; if (d > r * r) continue; const lit = xx + yy < -r * 0.5, shade = xx + yy > r * 0.7; P(cx + xx, cy + yy, lit ? hi : shade ? dk : leaf); }
    } else if (t.kfloor) {   // quarry tiles
      for (let yy = 0; yy < 2; yy++) for (let xx = 0; xx < 2; xx++) { R(px + xx * z / 2, py + yy * z / 2, z / 2, z / 2, (xx + yy + x + y) % 2 ? '#c0643f' : '#b05a39'); } R(px, py + z / 2, z, 1, '#8a3e26'); R(px + z / 2, py, 1, z, '#8a3e26');
    } else if (t.track) {   // the track: worn earth, two ruts
      R(px, py, z, z, shade(C['Track'], 1 - h1 * 0.06)); R(px, py + Math.round(z * 0.3), z, 1, '#9c7f52'); R(px, py + Math.round(z * 0.7), z, 1, '#9c7f52'); if (h2 > 0.6) P(px + h1 * z, py + z / 2, '#d6bd8a');
    } else if (t.t === 'truck' || t.t === 'van' || S.inVanPadOf(state, x, y) || (state.truck && S.inBayOf(state, x, y))) {   // gravel (the vehicles are drawn over it)
      R(px, py, z, z, '#a49e90'); for (let k = 0; k < 6; k++) P(px + hash(x, y, k + 3) * z, py + hash(x, y, k + 9) * z, k % 2 ? '#8a8478' : '#c4bfb2');
    } else if (t.tilled || (t.crop && !t.crop.dead)) {   // a bed: furrows; a crop: a sprout that grows, its fruit's colour when ripe
      R(px, py, z, z, shade(C['Beds'], 1 - h1 * 0.08)); R(px, py + Math.round(z * 0.33), z, 1, '#5f3f24'); R(px, py + Math.round(z * 0.7), z, 1, '#5f3f24');
      if (t.crop && !t.crop.dead) { const g = Math.min(1, t.crop.growth / 100), cx = px + z / 2, cy = py + z / 2 + 1, s = Math.max(1, Math.round(z * (0.12 + 0.28 * g)));
        R(cx - 0.5, cy - s, 1, s + 1, '#4f8a2c'); R(cx - s, cy - s * 0.4, s, 1, '#8cc43e'); R(cx + 0.5, cy - s * 0.7, s, 1, '#8cc43e');
        const sp = state.species[t.crop.speciesId]?.genome; if (sp && t.crop.growth >= 100) { const fc = `hsl(${sp.hue1},${Math.round(Math.max(0.35, sp.sat1) * 85)}%,${Math.round(Math.max(0.35, Math.min(0.62, sp.light1)) * 100)}%)`, f = Math.max(2, Math.round(z / 3.5)); R(cx - f / 2, cy - f / 2, f, f, fc); P(cx - f / 2, cy - f / 2, 'rgba(255,255,255,0.6)'); } }
    } else {   // grass: the field's, the yard's, the cleared ground's, with a few tufts
      R(px, py, z, z, L.c); for (let k = 0; k < 3; k++) if (hash(x, y, k + 20) > 0.45) { const tx = px + hash(x, y, k + 30) * (z - 2), ty = py + hash(x, y, k + 40) * (z - 3); R(tx, ty, 1, 2, 'rgba(40,70,20,0.35)'); P(tx + 1, ty + 1, 'rgba(40,70,20,0.25)'); }
    }
    // what stands on it (a layer draws its own over the dimmed ground instead)
    { const o = t.obj; if ((o?.kind === 'generator' && o.station) || o?.wt) bigs.push([px, py, !!o.wt]); }   // Build 307: the four-tile builds, drawn once the ground is down
    if (layer === 'all') stuff(x, y, px, py, t);
    if (L.area) { const b = box[L.area] || (box[L.area] = { x0: x, y0: y, x1: x, y1: y, n: 0, sx: 0, sy: 0 }); b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); b.n++; b.sx += x; b.sy += y; }
    if (L.area === 'fields') { count.fields++; if (t.tilled) count.beds++; if (t.crop && !t.crop.dead) count.crops++; } if (L.area === 'kitchen') count.kitchen++;
  }
  const big = (px, py, wt) => { if (wt) { R(px + 3, py + 3, z * 2 - 6, z * 2 - 6, '#6a4a2a'); R(px + 5, py + 5, z * 2 - 10, z * 2 - 10, '#a8743f'); R(px + 7, py + 7, z * 2 - 14, z * 2 - 14, '#4f8fcf'); R(px + 8, py + 8, 3, 2, '#9fd0f5'); return; } R(px + 2, py + 2, z * 2 - 4, z * 2 - 4, '#8f3730'); R(px + 3, py + 3, z * 2 - 6, z * 2 - 6, '#b8453a'); R(px + 3, py + 3, z * 2 - 6, 1, '#f6c453'); for (const a of [0.6, 1.4]) R(px + a * z - 1, py + 0.8 * z - 1, 3, 3, '#f6c453'); };   // Build 308: the water tower, a tank seen from above
  if (layer === 'all') for (const [px, py, wt] of bigs) big(px, py, wt);
  // ---- the house under its roof, the well ----
  { const Hs = BUILDINGS.house, hx = (Hs.x - V.x0) * z, hy = (Hs.y - V.y0) * z, hw = Hs.w * z, hh = Hs.h * z;
    R(hx + 3, hy + 4, hw, hh, 'rgba(30,20,10,0.35)'); R(hx, hy, hw, hh, '#9a4a3a'); for (let yy = 4; yy < hh; yy += 4) R(hx, hy + yy, hw, 1, '#7a3428'); R(hx, hy, hw, 2, '#c0644e'); R(hx + hw / 2 - 1, hy, 2, hh, '#7a3428');
    R(hx + hw - z * 1.3, hy - z * 0.35, z * 0.5, z * 0.7, '#8a7a6a'); R(hx + hw - z * 1.3, hy - z * 0.35, z * 0.5, 2, '#b4a490');   // the chimney
    const dx = (Hs.door.x - V.x0) * z; R(dx + z * 0.25, hy + hh, z * 0.5, z * 0.35, '#5a3a1e'); }
  { const Wl = BUILDINGS.well, wx = (Wl.x - V.x0) * z, wy = (Wl.y - V.y0) * z; R(wx + 1, wy + 1, z - 2, z - 2, '#8a8478'); R(wx + 3, wy + 3, z - 6, z - 6, '#4f8fcf'); P(wx + 4, wy + 4, '#9fd0f5'); }
  // ---- the trucks and the van, parked ----
  const vehicle = (T, body, trim, cab, len) => { const vx = (T.x - V.x0) * z, vy = (T.y - V.y0) * z, vw = len * z, vh = T.h * z;
    R(vx + 2, vy + 3, vw, vh, 'rgba(30,20,10,0.35)'); R(vx, vy + 2, vw - z, vh - 4, body); for (let i = z; i < vw - z; i += z / 2) R(vx + i, vy + 2, 1, vh - 4, trim); R(vx, vy + 2, vw - z, 2, 'rgba(255,255,255,0.25)');
    R(vx + vw - z, vy + 3, z, vh - 6, cab); R(vx + vw - z * 0.55, vy + 5, z * 0.4, vh - 10, '#cfe6f5'); for (const wx of [vx + z * 0.6, vx + vw - z * 1.6, vx + vw - z * 0.5]) { R(wx - 2, vy, 4, 2, '#1c1c22'); R(wx - 2, vy + vh - 2, 4, 2, '#1c1c22'); } };
  for (const b of S.truckBays(state)) { const T = S.truckSpotOf(state, b); if (tileAt(w, T.x, T.y)?.t === 'truck' || tileAt(w, T.x + 1, T.y)?.t === 'truck') vehicle(T, '#8a6a44', '#6a4e30', '#4f8fcf', T.w); }
  if (state.van && w.vanyard) { const Vs = vanSpotOf(state.van.level || 0); if ([0, 1, 2].some(k => tileAt(w, Vs.x + k, Vs.y)?.t === 'van')) vehicle(Vs, '#efe3c4', '#4a7f3a', '#dcd0b0', Vs.w); }
  // Build 309: a layer: everything else dimmed, and one network drawn clear over it as connected runs, with its own marks
  if (layer !== 'all') {
    R(0, 0, W * z, H * z, 'rgba(14,22,12,0.62)');
    const lw = Math.max(2, Math.round(z / 4)), at = (x, y) => [(x - V.x0) * z, (y - V.y0) * z];
    const runs = (has, col) => { for (let y = V.y0; y < V.y1; y++) for (let x = V.x0; x < V.x1; x++) { const t = tileAt(w, x, y); if (!has(t, x, y)) continue; const [px, py] = at(x, y), cx = px + z / 2 - lw / 2, cy = py + z / 2 - lw / 2, k = col(x, y);
      R(cx - 1, cy - 1, lw + 2, lw + 2, 'rgba(0,0,0,0.35)'); R(cx, cy, lw, lw, k);
      if (has(tileAt(w, x + 1, y), x + 1, y)) R(cx, cy, z + lw, lw, k); if (has(tileAt(w, x, y + 1), x, y + 1)) R(cx, cy, lw, z + lw, k); } };
    const dot = (x, y, col, r = Math.max(2, Math.round(z / 4))) => { const [px, py] = at(x, y), cx = Math.round(px + z / 2), cy = Math.round(py + z / 2); R(cx - r - 1, cy - r - 1, r * 2 + 3, r * 2 + 3, '#1c140e'); R(cx - r, cy - r, r * 2 + 1, r * 2 + 1, col); };
    if (layer === 'water') {
      const Pr = S.pressure(state), Wl = BUILDINGS.well, idx = (x, y) => y * w.w + x;
      runs(t => !!t?.pipe, (x, y) => Pr.wet.has(idx(x, y)) ? '#5aa8f0' : '#8b93a6');
      { const [px, py] = at(Wl.x, Wl.y); R(px, py, z, z, '#1c140e'); R(px + 1, py + 1, z - 2, z - 2, '#7a7468'); R(px + 3, py + 3, z - 6, z - 6, '#4f8fcf'); P(px + 4, py + 4, '#cfe8fb'); }
      for (const [px, py, wt] of bigs) if (wt) big(px, py, wt);
      for (const { x, y, t } of S.pumpTiles(state)) if (!t.obj.wt) { const [px, py] = at(x, y), cx = px + z / 2, cy = py + z / 2, on = S.pumpInFlow(state, x, y), k = on ? '#ffffff' : '#9a9a9a'; for (let i = -3; i <= 3; i++) { R(cx + i - 1, cy + i - 1, 2, 2, k); R(cx + i - 1, cy - i - 1, 2, 2, k); } }
      for (const { x, y } of S.sprinklerTiles(state)) dot(x, y, S.sprinklerFed(state, x, y) ? '#7fe07f' : '#e0605a');
    } else if (layer === 'power') {
      runs(t => !!t?.line, (x, y) => S.linePowered(state, x, y) ? '#f6c453' : '#8b8478');
      for (const [px, py, wt] of bigs) if (!wt) big(px, py, wt);
      for (const { x, y, t } of S.generatorTiles(state)) if (!t.obj.station) { const [px, py] = at(x, y), live = S.generatorLive(state, x, y); R(px + 1, py + 1, z - 2, z - 2, '#1c140e'); R(px + 2, py + 2, z - 4, z - 4, live ? '#d9574a' : '#7a4a44'); R(px + 2, py + 2, z - 4, 1, live ? '#f6c453' : '#9a8a70'); }
      for (const { x, y } of S.fuelTankTiles(state)) { const [px, py] = at(x, y); R(px + 2, py + 1, z - 4, z - 2, '#1c140e'); R(px + 3, py + 2, z - 6, z - 4, '#b84a3c'); }
      for (const { x, y, t } of S.machineTiles(state)) if (t.line) dot(x, y, t.obj.off ? '#8b8478' : S.machinePowered(state, x, y) ? '#7fe07f' : '#e0605a', Math.max(1, Math.round(z / 6)));
    } else if (layer === 'belts') {
      const ON_BELTS = ['sprinkler', 'pump', 'generator', 'fueltank', 'bigpart', 'desal', 'cistern', 'solar', 'battery'];   // what has nothing to do with belts stays dimmed
      for (let y = V.y0; y < V.y1; y++) for (let x = V.x0; x < V.x1; x++) { const t = tileAt(w, x, y); if (t?.belt || (t?.obj && t.t !== 'house' && !ON_BELTS.includes(t.obj.kind))) { const [px, py] = at(x, y); stuff(x, y, px, py, t, true); } }
    }
  }
  // land to buy: a dotted outline round each chunk
  ctx.strokeStyle = 'rgba(232,240,200,0.6)'; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
  for (let cy = CHUNK_RANGE.cyMin; cy <= CHUNK_RANGE.cyMax; cy++) for (let cx = CHUNK_RANGE.cxMin; cx <= CHUNK_RANGE.cxMax; cx++) { if (ownsChunk(w, cx, cy)) continue; const o = chunkOrigin(cx, cy); count.buy++; ctx.strokeRect((o.x - V.x0) * z + 1.5, (o.y - V.y0) * z + 1.5, CHUNK * z - 3, CHUNK * z - 3); }
  ctx.setLineDash([]);
  // the edges of the world fade into the forest
  { const e = z * 2.5; for (const [x0, y0, x1, y1, ww, hh, xx, yy] of [[0, 0, e, 0, e, H * z, 0, 0], [W * z, 0, W * z - e, 0, e, H * z, W * z - e, 0], [0, 0, 0, e, W * z, e, 0, 0], [0, H * z, 0, H * z - e, W * z, e, 0, H * z - e]]) { const gr = ctx.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(12,24,10,0.55)'); gr.addColorStop(1, 'rgba(12,24,10,0)'); ctx.fillStyle = gr; ctx.fillRect(xx, yy, ww, hh); } }
  // the names: each area's own label at its middle, on a plate
  const sc = z >= 10 ? 2 : 1, label = (txt, tx, ty, col) => { const tw = textWidth(txt, sc), lx = Math.round(Math.max(2, Math.min(W * z - tw - 2, tx * z - tw / 2))), ly = Math.round(Math.max(2, Math.min(H * z - 7 * sc - 2, ty * z - 3 * sc))); R(lx - 4, ly - 4, tw + 8, 5 * sc + 8, '#3b2314'); R(lx - 3, ly - 3, tw + 6, 5 * sc + 6, 'rgba(36,24,14,0.9)'); R(lx - 3, ly - 3, tw + 6, 1, 'rgba(255,240,200,0.25)'); drawText(ctx, txt, lx, ly, col, sc, null); };
  const mid = (b, k = 'c') => k === 'c' ? [b.sx / b.n - V.x0 + 0.5, b.sy / b.n - V.y0 + 0.5] : [(b.x0 + b.x1 + 1) / 2 - V.x0, b.y0 - V.y0 - 0.2];
  if (box.fields) label('FIELDS', ...mid(box.fields), '#e8f5c8');
  { const seen = new Set(), key = (x, y) => y * w.w + x;   // Build 293: each patch of kitchen floor its own label (a farm can have more than one kitchen)
    for (let y = V.y0; y < V.y1; y++) for (let x = V.x0; x < V.x1; x++) { if (seen.has(key(x, y)) || !tileAt(w, x, y)?.kfloor) continue;
      const q = [[x, y]]; seen.add(key(x, y)); let n = 0, sx = 0, sy = 0;
      while (q.length) { const [a, b] = q.pop(); n++; sx += a; sy += b; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(a + dx, b + dy); if (!seen.has(k) && tileAt(w, a + dx, b + dy)?.kfloor) { seen.add(k); q.push([a + dx, b + dy]); } } }
      if (n >= 4) label('KITCHEN', sx / n - V.x0 + 0.5, sy / n - V.y0 + 0.5, '#ffd2b8'); } }
  if (box.bay) label(S.truckBays(state).length > 1 ? 'TRUCKS' : 'TRUCK', ...mid(box.bay), '#d4e6fa');
  if (box.van) label('VAN', ...mid(box.van, 't'), '#fbf3df');
  if (w.meadow) { const mx = (MEADOW.x0 - V.x0) * z, my = (MEADOW.y0 - V.y0) * z, mw = (MEADOW.x1 - MEADOW.x0 + 1) * z, mh = (MEADOW.y1 - MEADOW.y0 + 1) * z, L = '#eef8f0'; R(mx, my, mw, 1, L); R(mx, my + mh - 1, mw, 1, L); R(mx, my, 1, mh, L); R(mx + mw - 1, my, 1, mh, L); label('WATER MEADOW', (MEADOW.x0 + MEADOW.x1 + 1) / 2 - V.x0, MEADOW.y0 - V.y0 + 1, '#eef8f0'); }   // Build 722: a thin light line round it
  { const Hs = BUILDINGS.house; label('HOUSE', Hs.x + Hs.w / 2 - V.x0, Hs.y - V.y0 + 1.5, '#f5e6c3'); }
  // pins: your friends in their shirt colours, and you
  const pin = (px, py, col, you) => { const r = Math.round(z * 0.55), cx = Math.round(px), cy = Math.round(py - r - 2); R(cx - 1, cy + r - 1, 3, r + 2, '#1c140e'); for (let yy = -r - 1; yy <= r + 1; yy++) for (let xx = -r - 1; xx <= r + 1; xx++) { const d = xx * xx + yy * yy; if (d <= (r + 1) * (r + 1)) P(cx + xx, cy + yy, '#1c140e'); } for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) P(cx + xx, cy + yy, col); R(cx - 1, cy - 1, 3, 3, '#ffffff'); if (you) { const tw = textWidth('YOU', 1); R(cx - tw / 2 - 2, cy - r - 10, tw + 4, 8, '#1c140e'); drawText(ctx, 'YOU', cx - tw / 2, cy - r - 9, '#ffffff', 1, null); } };
  for (const Q of others) pin((Q.x - V.x0) * z, (Q.y - V.y0) * z, lookTag(Q.look), false);
  const p = state.player; if (p) pin((p.x - V.x0) * z, (p.y - V.y0) * z, lookTag(playerLook()) || '#d9453d', true);
  ctx.restore();
  // the title and a compass, on the parchment
  { const name = state.player?.name ? `${state.player.name.toUpperCase()}'S FARM` : 'YOUR FARM', day = `DAY ${S.dayOf(state)}`, ts = 2, tw = textWidth(name, ts); drawText(ctx, name, pad, pad - 2, '#3b2314', ts, null); drawText(ctx, day, pad + tw + 10, pad + 3, '#8c5a2b', 1, null);
    const cx = c.width - pad - 8, cy = pad + 6; R(cx - 1, cy - 9, 3, 18, '#8c5a2b'); R(cx - 9, cy - 1, 18, 3, '#8c5a2b'); for (let i = 0; i < 5; i++) R(cx - i, cy - 9 + i, i * 2 + 1, 1, '#3b2314'); drawText(ctx, 'N', cx - 2, cy - 18, '#3b2314', 1, null); }
  return { canvas: c, count, bounds: V };
}

// Build 278: the farm map. The whole farm from above, a few pixels a tile, coloured by what each part is for: the fields
// (greens and browns), the kitchen (terracotta), delivery (greys and the trucks' blue, the van's cream) and the house.
// Each area gets its name on the map; land you could still buy is shaded and outlined chunk by chunk.
import { tileAt, isTree, viewBounds, YARD, BUILDINGS, CHUNK, chunkOfTile, ownsChunk, chunkInRange, chunkOrigin, isOwnedFarmland, CHUNK_RANGE } from '../world.js';
import * as S from '../sim.js';
import { drawText, textWidth } from './font.js';
import { FARMER_TAGS } from './sprites.js';

export const MAP_GROUPS = [
  { name: 'Fields', items: [['Farmland', '#6fa04a'], ['Beds', '#7a5230'], ['Crops', '#8cc43e'], ['Machines and belts', '#46405a']] },
  { name: 'Kitchen', items: [['Kitchen floor', '#c0643f'], ['Stoves and stations', '#7a3a28']] },
  { name: 'Delivery', items: [['Track', '#b89a68'], ['Gravel', '#a49e90'], ['Trucks', '#4f8fcf'], ['The van', '#efe3c4']] },
  { name: 'Home', items: [['House and yard', '#b9cf8a'], ['Land to buy', '#3f6e3a'], ['Forest', '#2c5229']] },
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
  if (t.kfloor) return { c: t.obj ? C['Stoves and stations'] : shade(C['Kitchen floor'], (x + y) % 2 ? 1 : 0.92), area: 'kitchen' };
  if (S.inVanPadOf(state, x, y)) return { c: t.obj ? '#6a5a48' : shade(C['Gravel'], 1.05), area: 'van' };
  if (state.truck && S.inBayOf(state, x, y)) return { c: t.obj ? '#6a5a48' : shade(C['Gravel'], wob), area: 'bay' };
  if (t.track) return { c: shade(C['Track'], wob), area: 'track' };
  if (t.belt || (t.obj && t.obj.kind !== 'dcrate')) return { c: C['Machines and belts'], area: isOwnedFarmland(w, x, y) ? 'fields' : 'house' };
  if (t.crop && !t.crop.dead) return { c: C['Crops'], area: 'fields' };
  if (t.tilled) return { c: shade(C['Beds'], wob), area: 'fields' };
  if (isOwnedFarmland(w, x, y)) return { c: shade(C['Farmland'], wob), area: 'fields' };
  if (x >= YARD.x0 && x <= YARD.x1 && y >= YARD.y0 && y <= YARD.y1) return { c: shade(C['House and yard'], wob), area: 'house' };
  return { c: shade('#8fb862', wob), area: null };   // cleared ground round the bay and the lanes
}

// the map at z screen pixels a tile; returns the canvas and how many tiles of each kind, for the key
export function drawFarmMap(state, z = 12, others = []) {   // Build 282: others: the co-op friends on the farm, a dot each in their colour
  const w = state.world, V = viewBounds(w), W = V.x1 - V.x0, H = V.y1 - V.y0;
  const c = document.createElement('canvas'); c.width = W * z; c.height = H * z; const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
  const box = {}, count = { fields: 0, beds: 0, crops: 0, kitchen: 0, buy: 0 };
  for (let y = V.y0; y < V.y1; y++) for (let x = V.x0; x < V.x1; x++) {
    const L = tileLook(state, x, y); if (!L) continue; const px = (x - V.x0) * z, py = (y - V.y0) * z, t = tileAt(w, x, y);
    ctx.fillStyle = L.c; ctx.fillRect(px, py, z, z);
    if (t.crop && !t.crop.dead && L.area === 'fields') { ctx.fillStyle = shade(C['Beds'], 0.9); ctx.fillRect(px, py, z, z); ctx.fillStyle = L.c; const r = Math.max(2, Math.round(z * (0.3 + 0.5 * Math.min(1, t.crop.growth / 100)))); ctx.fillRect(px + ((z - r) >> 1), py + ((z - r) >> 1), r, r);   // green, bigger as it grows
      const g = state.species[t.crop.speciesId]?.genome; if (g && t.crop.growth >= 100) { ctx.fillStyle = `hsl(${g.hue1},${Math.round(Math.max(0.35, g.sat1) * 85)}%,${Math.round(Math.max(0.35, Math.min(0.62, g.light1)) * 100)}%)`; const f = Math.max(2, Math.round(z / 4)); ctx.fillRect(px + ((z - f) >> 1), py + ((z - f) >> 1), f, f); } }   // ripe: a dot of the fruit's colour
    if (t.obj?.kind === 'dcrate') { ctx.fillStyle = '#8c5a2b'; ctx.fillRect(px + 2, py + 2, z - 4, z - 4); ctx.fillStyle = '#c08a4a'; ctx.fillRect(px + 2, py + 2, z - 4, 2); }
    if (L.area) { const b = box[L.area] || (box[L.area] = { x0: x, y0: y, x1: x, y1: y, n: 0, sx: 0, sy: 0 }); b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); b.n++; b.sx += x; b.sy += y; }
    if (L.area === 'fields') { count.fields++; if (t.tilled) count.beds++; if (t.crop && !t.crop.dead) count.crops++; } if (L.area === 'kitchen') count.kitchen++;
  }
  // land to buy: a dotted outline round each chunk
  ctx.strokeStyle = 'rgba(214,232,170,0.55)'; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
  for (let cy = CHUNK_RANGE.cyMin; cy <= CHUNK_RANGE.cyMax; cy++) for (let cx = CHUNK_RANGE.cxMin; cx <= CHUNK_RANGE.cxMax; cx++) { if (ownsChunk(w, cx, cy)) continue; const o = chunkOrigin(cx, cy); count.buy++; ctx.strokeRect((o.x - V.x0) * z + 1.5, (o.y - V.y0) * z + 1.5, CHUNK * z - 3, CHUNK * z - 3); }
  ctx.setLineDash([]);
  // the names: each area's own label at its middle, on a dark plate
  const sc = z >= 10 ? 2 : 1, label = (txt, tx, ty, col) => { const tw = textWidth(txt, sc), lx = Math.round(Math.max(2, Math.min(c.width - tw - 2, tx * z - tw / 2))), ly = Math.round(Math.max(2, Math.min(c.height - 7 * sc - 2, ty * z - 3 * sc))); ctx.fillStyle = 'rgba(28,20,14,0.78)'; ctx.fillRect(lx - 3, ly - 3, tw + 6, 5 * sc + 6); drawText(ctx, txt, lx, ly, col, sc, null); };
  const mid = (b, k = 'c') => k === 'c' ? [b.sx / b.n - V.x0 + 0.5, b.sy / b.n - V.y0 + 0.5] : [(b.x0 + b.x1 + 1) / 2 - V.x0, b.y0 - V.y0 - 0.2];
  if (box.fields) label('FIELDS', ...mid(box.fields), '#e8f5c8');
  { // Build 293: each patch of kitchen floor its own label (a farm can have more than one kitchen)
    const seen = new Set(), key = (x, y) => y * w.w + x;
    for (let y = V.y0; y < V.y1; y++) for (let x = V.x0; x < V.x1; x++) { if (seen.has(key(x, y)) || !tileAt(w, x, y)?.kfloor) continue;
      const q = [[x, y]]; seen.add(key(x, y)); let n = 0, sx = 0, sy = 0;
      while (q.length) { const [a, b] = q.pop(); n++; sx += a; sy += b; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(a + dx, b + dy); if (!seen.has(k) && tileAt(w, a + dx, b + dy)?.kfloor) { seen.add(k); q.push([a + dx, b + dy]); } } }
      if (n >= 4) label('KITCHEN', sx / n - V.x0 + 0.5, sy / n - V.y0 + 0.5, '#ffd2b8'); } }
  if (box.bay) label(S.truckBays(state).length > 1 ? 'TRUCKS' : 'TRUCK', ...mid(box.bay), '#d4e6fa');
  if (box.van) label('VAN', ...mid(box.van, 't'), '#fbf3df');
  { const Hs = BUILDINGS.house; label('HOUSE', Hs.x + Hs.w / 2 - V.x0, Hs.y - V.y0 + 1, '#f5e6c3'); }
  // you: a dot with a dark ring
  for (const P of others) { const ox = Math.round((P.x - V.x0) * z - z / 2), oy = Math.round((P.y - V.y0) * z - z / 2); ctx.fillStyle = '#1c140e'; ctx.fillRect(ox, oy, z, z); ctx.fillStyle = FARMER_TAGS[(P.look || 0) % FARMER_TAGS.length]; ctx.fillRect(ox + 2, oy + 2, z - 4, z - 4); }
  const p = state.player; if (p) { const px = (p.x - V.x0) * z, py = (p.y - V.y0) * z; ctx.fillStyle = '#1c140e'; ctx.fillRect(Math.round(px - z / 2), Math.round(py - z / 2), z, z); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(px - z / 2) + 2, Math.round(py - z / 2) + 2, z - 4, z - 4); ctx.fillStyle = '#d9453d'; ctx.fillRect(Math.round(px - z / 2) + 3, Math.round(py - z / 2) + 3, z - 6, z - 6); }
  return { canvas: c, count, bounds: V };
}

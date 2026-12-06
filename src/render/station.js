// Build 376: the railway station, seen from the side: your vehicle at the dock on the left, the yard of stacked crates, the
// office with the timetable on its wall, and in front the platform and the line, where the goods train stands on its
// days. Returns the places a click can land on.
import { farmerSprite, PLAYER_H } from './sprites.js';
const FONT = '"Press Start 2P", monospace';
const box = ctx => (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function crate(ctx, x, y, c) { const R = box(ctx); R(x, y, c, c, '#b07a3e'); R(x, y, c, Math.max(2, c * 0.12), '#d9a25e'); R(x, y + c * 0.45, c, Math.max(2, c * 0.1), '#8c5a2b'); R(x, y, Math.max(2, c * 0.1), c, '#8c5a2b'); R(x + c - Math.max(2, c * 0.1), y, Math.max(2, c * 0.1), c, '#8c5a2b'); R(x, y + c - 2, c, 2, '#5a3a20'); }
function text(ctx, s, x, y, px, col = '#fff', align = 'center') { ctx.font = `${px}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = col; ctx.fillText(s, x, y); }
const GRID = { 6: [3, 2], 12: [4, 3], 24: [8, 3] };
export function stationLayout(vw, vh, V) {
  const c = Math.round(Math.min(vw * 0.026, vh * 0.045)), G = Math.round(vh * 0.66), rail = Math.round(vh * 0.87);
  const [cols, rows] = GRID[V.vanSlots] || [Math.ceil(V.vanSlots / 3), 3], cab = Math.round(c * 2.2), vx = Math.round(vw * 0.03), bedW = cols * c + 8;
  const yx = Math.round(Math.max(vx + cab + bedW + c * 1.6, vw * 0.36)), ycols = Math.ceil(V.yardMax / 4);
  const tc = Math.min(c, Math.floor(vw * 0.9 / (4.4 + V.wagonsN * 3.5))), wagW = tc * 3 + Math.round(tc * 0.5);
  return { c, G, rail, cols, rows, cab, vx, bedW, yx, ycols, ox: Math.round(vw * 0.74), tc, wagW, locoW: Math.round(tc * 4.2) };
}
export function drawStation(ctx, vw, vh, now, V) {
  const R = box(ctx), L = stationLayout(vw, vh, V), { c, G, rail } = L, hits = [];
  // the sky, the hills, the yard's ground, the platform's edge, the line
  R(0, 0, vw, vh * 0.4, '#9cc7e8'); R(0, vh * 0.3, vw, vh * 0.1, '#bcd9ee');
  for (let i = 0; i < 5; i++) { const cx = ((i * 0.23 + 0.08) * vw + now / 1000 * (6 + i * 2)) % (vw + 200) - 100, cy = vh * (0.08 + (i % 3) * 0.06), k = c * (0.9 + (i % 2) * 0.5); R(cx, cy, k * 3, k * 0.7, '#ffffff'); R(cx + k * 0.6, cy - k * 0.45, k * 1.6, k * 0.5, '#ffffff'); R(cx, cy + k * 0.55, k * 3, k * 0.15, '#dfeaf3'); }   // clouds drifting by
  ctx.fillStyle = '#7aa65a'; ctx.beginPath(); ctx.moveTo(0, vh * 0.4); for (let x = 0; x <= vw; x += 20) ctx.lineTo(x, vh * 0.36 - Math.sin(x / 140) * vh * 0.03 - Math.sin(x / 57) * vh * 0.01); ctx.lineTo(vw, vh * 0.4); ctx.fill();
  R(0, vh * 0.4, vw, vh * 0.35, '#b9b3a6'); for (let x = 0; x < vw; x += 64) R(x, vh * 0.4, 2, vh * 0.35, '#aaa498'); R(0, vh * 0.4, vw, 3, '#8a8478');
  R(0, vh * 0.75, vw, vh * 0.02, '#9a948a'); R(0, vh * 0.745, vw, 5, '#f2d24a');
  R(0, vh * 0.77, vw, vh * 0.23, '#7d7468'); for (let x = 0; x < vw; x += 9) R(x + (x * 7) % 5, vh * 0.8 + (x * 13) % (vh * 0.15), 3, 3, '#958b7d');
  for (let x = -((now / 1000) * 0) % 28; x < vw; x += 28) R(x, rail + 4, 16, 8, '#5a3a20'); R(0, rail, vw, 4, '#c0c0c8'); R(0, rail + 14, vw, 4, '#c0c0c8');
  // the office, the timetable on its wall
  const ox = L.ox, ow = vw * 0.23, oh = vh * 0.3, oy = G - oh; R(ox - 6, oy - c * 0.6, ow + 12, c * 0.7, '#5c6273'); R(ox, oy, ow, oh, '#a8382c'); for (let y = oy + 10; y < G; y += 12) R(ox, y, ow, 2, '#8f2f25');
  R(ox + ow * 0.08, G - oh * 0.55, ow * 0.2, oh * 0.55, '#5a3a20'); R(ox + ow * 0.08 + 4, G - oh * 0.55 + 4, ow * 0.2 - 8, oh * 0.2, '#9cc7e8');
  R(ox + ow * 0.36, oy + oh * 0.18, ow * 0.56, oh * 0.56, '#2f3a30'); R(ox + ow * 0.36, oy + oh * 0.18, ow * 0.56, 4, '#6b4a2a');
  text(ctx, 'TRAINS', ox + ow * 0.64, oy + oh * 0.18 + c * 0.7, Math.max(8, Math.round(c * 0.3)), '#f5e6c3');
  V.next.forEach((d, i) => text(ctx, `DAY ${d}  ${V.hours}`, ox + ow * 0.64, oy + oh * 0.18 + c * (1.25 + i * 0.5), Math.max(7, Math.round(c * 0.24)), i ? '#cfc6b0' : '#f6c453'));
  R(ox + ow * 0.25, oy - c * 1.6, ow * 0.5, c * 0.8, '#f5e6c3'); text(ctx, 'OFFICE', ox + ow * 0.5, oy - c * 1.05, Math.max(8, Math.round(c * 0.32)), '#3b2314');
  hits.push({ id: 'office', x: ox - 6, y: oy - c * 1.6, w: ow + 12, h: oh + c * 1.6 });
  // the yard: crates in stacks of four
  const yw = L.ycols * c + 12; R(L.yx - 6, G - 2, yw, 8, '#8a8478'); text(ctx, `YARD ${V.yard}/${V.yardMax}`, L.yx + yw / 2 - 6, G + c * 0.9, Math.max(8, Math.round(c * 0.3)), '#5a5248');
  for (let i = 0; i < V.yard; i++) crate(ctx, L.yx + Math.floor(i / 4) * c, G - (i % 4 + 1) * c, c - 2);
  hits.push({ id: 'yard', x: L.yx - 6, y: G - 4.6 * c, w: yw, h: 5.6 * c });
  // your vehicle, backed up to the dock: the cab on the left, the bed of crates behind it
  const vx = L.vx, bx = vx + L.cab, by = G - c * 0.9, wy = G - c * 0.45;
  R(vx, G - c * 0.2, L.cab + L.bedW, c * 0.25, 'rgba(0,0,0,0.25)');
  R(vx, by - c * 1.7, L.cab, c * 1.7, '#c94a2e'); R(vx + 6, by - c * 1.5, L.cab * 0.5, c * 0.7, '#9cc7e8'); R(vx, by - c * 1.7, L.cab, 4, '#e0705a'); R(vx - 4, by - c * 0.35, 8, c * 0.25, '#ffe9a0');
  R(bx, by - 6, L.bedW, 10, V.vanLevel === 2 ? '#5c6273' : '#8c5a2b'); R(vx, by + 2, L.cab + L.bedW, c * 0.25, '#3a3a40');
  for (const x of [vx + L.cab * 0.45, bx + L.bedW - c * 0.8, ...(V.vanLevel === 2 ? [bx + L.bedW - c * 1.7] : [])]) { ctx.fillStyle = '#1f1f22'; ctx.beginPath(); ctx.arc(x, wy, c * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#9a9aa2'; ctx.beginPath(); ctx.arc(x, wy, c * 0.16, 0, Math.PI * 2); ctx.fill(); }
  if (V.vanLevel === 1) { R(bx, by - L.rows * c - 10, L.bedW, 6, '#e9e3d6'); R(bx + L.bedW - 6, by - L.rows * c - 10, 6, L.rows * c + 6, '#e9e3d6'); }   // the van's box, its back open
  for (let i = 0; i < V.vanCrates; i++) crate(ctx, bx + 4 + (i % L.cols) * c, by - 6 - (Math.floor(i / L.cols) + 1) * c, c - 2);
  hits.push({ id: 'van', x: vx - 6, y: by - Math.max(1.7, L.rows) * c - 16, w: L.cab + L.bedW + 12, h: Math.max(1.7, L.rows) * c + c * 1.4 });
  // you, between the vehicle and the yard
  const fx = bx + L.bedW + (L.yx - bx - L.bedW) / 2, fh = c * 1.9, img = farmerSprite(V.look, V.facing || 'right', 0, V.carrying ? 'carry' : 'idle'); ctx.imageSmoothingEnabled = false; ctx.drawImage(img, Math.round(fx - fh * 16 / PLAYER_H / 2), Math.round(G - fh), Math.round(fh * 16 / PLAYER_H), Math.round(fh));
  // the train: the engine first (it leaves to the left), its wagons behind with what is on them
  if (V.trainX != null) {
    const tc = L.tc, x0 = Math.round(vw * 0.04 + V.trainX), top = rail - tc * 0.3; let x = x0;
    R(x, top - tc * 2.4, L.locoW, tc * 2.1, '#2f5a3a'); R(x + L.locoW * 0.55, top - tc * 3.2, L.locoW * 0.4, tc * 0.9, '#2f5a3a'); R(x + L.locoW * 0.6, top - tc * 3, L.locoW * 0.28, tc * 0.5, '#9cc7e8'); R(x, top - tc * 2.4, L.locoW, 4, '#f2d24a'); R(x - 4, top - tc * 1.2, 6, tc * 0.4, '#ffe9a0');
    for (const k of [0.2, 0.5, 0.8]) { ctx.fillStyle = '#1f1f22'; ctx.beginPath(); ctx.arc(x + L.locoW * k, rail - 2, tc * 0.32, 0, Math.PI * 2); ctx.fill(); }
    x += L.locoW + 6; let n = V.wagons;
    for (let w = 0; w < V.wagonsN; w++) { R(x - 6, top - tc * 0.6, 6, 4, '#3a3a40'); R(x, top - tc * 0.35, L.wagW, tc * 0.35, '#5c6273'); R(x, top - tc * 0.35, L.wagW, 3, '#8b93a6');
      for (const k of [0.2, 0.8]) { ctx.fillStyle = '#1f1f22'; ctx.beginPath(); ctx.arc(x + L.wagW * k, rail - 2, tc * 0.28, 0, Math.PI * 2); ctx.fill(); }
      for (let i = 0; i < V.per && n > 0; i++, n--) crate(ctx, x + Math.round(tc * 0.25) + (i % 3) * tc, top - tc * 0.35 - (Math.floor(i / 3) + 1) * tc, tc - 2);
      x += L.wagW + 6; }
    if (!V.trainX) hits.push({ id: 'train', x: x0, y: top - tc * 3.2, w: x - x0, h: tc * 3.6 });
  } else text(ctx, `No train today. The next: day ${V.next[0]}, ${V.hours}`, vw / 2, rail - c * 0.6, Math.max(8, Math.round(c * 0.3)), '#f5e6c3');
  // crates on their way across
  const at = id => id === 'van' ? [bx + L.bedW / 2, by - c * 1.5] : id === 'yard' ? [L.yx + Math.min(L.ycols - 1, Math.floor(V.yard / 4)) * c + c / 2, G - c * 2] : [vw * 0.04 + L.locoW + L.wagW * 1.5, rail - L.tc * 1.5];
  for (const f of V.fly || []) { const [ax, ay] = at(f.from), [bx2, by2] = at(f.to), k = f.k, x = ax + (bx2 - ax) * k, y = ay + (by2 - ay) * k - Math.sin(Math.PI * k) * c * 2; crate(ctx, x - c / 2, y - c / 2, c - 2); }
  // the top bar: where and when; the way home
  ctx.font = `12px ${FONT}`; const bar = `STATION  ·  ${V.clock}`, bw = ctx.measureText(bar).width + 40; R(vw / 2 - bw / 2, 12, bw, 30, 'rgba(30,20,10,0.7)'); text(ctx, bar, vw / 2, 33, 12);
  ctx.font = `10px ${FONT}`; const st = V.status, sw = ctx.measureText(st).width + 30; R(vw / 2 - sw / 2, 46, sw, 24, 'rgba(30,20,10,0.55)'); text(ctx, st, vw / 2, 63, 10, '#f6c453');
  const hb = { id: 'home', x: 14, y: 12, w: 170, h: 34 }; R(hb.x, hb.y, hb.w, hb.h, V.hover === 'home' ? '#e0705a' : '#c94a2e'); R(hb.x, hb.y + hb.h - 4, hb.w, 4, '#8f2f25'); text(ctx, '< DRIVE HOME', hb.x + hb.w / 2, hb.y + 22, 10); hits.push(hb);
  if (V.tip) { ctx.font = `10px ${FONT}`; const tw = ctx.measureText(V.tip).width + 30; R(vw / 2 - tw / 2, vh - 40, tw, 28, 'rgba(30,20,10,0.75)'); text(ctx, V.tip, vw / 2, vh - 21, 10); }
  return hits;
}

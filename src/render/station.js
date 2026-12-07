// Build 376: the railway station, seen from the side: your vehicle at the dock on the left, the yard of stacked crates, the
// office with the timetable on its wall, and in front the platform and the line, where the goods train stands on its
// days. Returns the places a click can land on.
import { farmerSprite, PLAYER_H } from './sprites.js';
const FONT = '"Press Start 2P", monospace';
const box = ctx => (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
// Build 384: a bulk bin, as the farm draws it: dark wood with a red band
function bin(ctx, x, y, c) { const R = box(ctx), k = Math.max(2, c * 0.1); R(x, y, c, c, '#9a6a36'); R(x, y, c, k, '#c48a4a'); R(x, y + c * 0.42, c, k * 1.4, '#b8473a'); R(x, y, k, c, '#6b4a2a'); R(x + c - k, y, k, c, '#6b4a2a'); R(x, y + c - 2, c, 2, '#4a3220'); }   // as on the farm: wood, a red band
function crate(ctx, x, y, c, isBin = false) { if (isBin) return bin(ctx, x, y, c); const R = box(ctx); R(x, y, c, c, '#b07a3e'); R(x, y, c, Math.max(2, c * 0.12), '#d9a25e'); R(x, y + c * 0.45, c, Math.max(2, c * 0.1), '#8c5a2b'); R(x, y, Math.max(2, c * 0.1), c, '#8c5a2b'); R(x + c - Math.max(2, c * 0.1), y, Math.max(2, c * 0.1), c, '#8c5a2b'); R(x, y + c - 2, c, 2, '#5a3a20'); }
function text(ctx, s, x, y, px, col = '#fff', align = 'center') { ctx.font = `${px}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = col; ctx.fillText(s, x, y); }
const GRID = { 6: [3, 2], 12: [4, 3], 24: [8, 3] };
export function stationLayout(vw, vh, V) {
  const c = Math.round(Math.min(vw * 0.026, vh * 0.045)), G = Math.round(vh * 0.66), rail = Math.round(vh * 0.87);
  const [cols, rows] = GRID[V.vanSlots] || [Math.ceil(V.vanSlots / 3), 3], cab = Math.round(c * 2.2), vx = Math.round(vw * 0.03), bedW = cols * c + 8;
  const yx = Math.round(Math.max(vx + cab + bedW + c * 1.6, vw * 0.36)), ycols = Math.ceil(V.yardMax / 3), yc = Math.max(8, Math.min(c, Math.floor((vw * 0.74 - c * 2.6 - yx) / ycols)));   // Build 384: stacks of three, as small as the yard needs
  const tc = Math.min(c, Math.floor(vw * 0.9 / (4.4 + V.wagonsN * 3.5))), wagW = tc * 3 + Math.round(tc * 0.5);
  return { c, G, rail, cols, rows, cab, vx, bedW, yx, ycols, yc, ox: Math.round(vw * 0.74), tc, wagW, locoW: Math.round(tc * 4.2) };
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
  if (V.unfiled) { const bob = Math.sin(now / 260) * 3, fx = ox + ow * 0.18, fy = oy - c * 2.6 + bob; R(fx - c * 0.5, fy, c, c * 1.25, '#fffbe8'); for (let k = 1; k < 4; k++) R(fx - c * 0.35, fy + k * c * 0.28, c * 0.7, 2, '#b8ab98'); R(fx - 2, fy + c * 1.25, 4, oy - fy - c * 1.25, '#5a3a20'); text(ctx, '!', fx + c * 0.75, fy + c * 0.6, Math.max(10, Math.round(c * 0.5)), '#c94a2e'); }   // Build 377: a waybill waiting
  hits.push({ id: 'office', x: ox - 6, y: oy - c * 1.6, w: ow + 12, h: oh + c * 1.6 });
  // the yard: crates in stacks of four
  const yw = L.ycols * L.yc + 12; R(L.yx - 6, G - 2, yw, 8, '#8a8478'); text(ctx, `YARD ${V.yard}/${V.yardMax}`, L.yx + yw / 2 - 6, G + c * 0.9, Math.max(8, Math.round(c * 0.3)), '#5a5248');
  for (let i = 0; i < V.yard; i++) crate(ctx, L.yx + Math.floor(i / 3) * L.yc, G - (i % 3 + 1) * L.yc, L.yc - 2, V.yardBins?.[i]);
  if (V.crane) { const kx = L.yx + yw + c * 0.4, top = G - c * 6.2, swing = V.craneBusy ? Math.sin(now / 140) * c * 0.6 : 0, hx = L.yx + yw * 0.55 + swing;   // Build 378: the yard crane, its lattice tower, the jib over the yard, the hook
    R(kx, top, c * 0.7, G - top, '#e0a020'); for (let y = top + c * 0.2; y < G - c * 0.3; y += c * 0.5) { R(kx + 3, y, c * 0.7 - 6, 3, '#9a6a10'); R(kx + 3, y, 3, c * 0.5, '#9a6a10'); }
    R(L.yx - 4, top - c * 0.25, kx + c * 1.8 - L.yx + 4, c * 0.3, '#e0a020'); R(kx + c * 0.9, top - c * 0.1, c * 0.8, c * 0.5, '#5c6273'); R(kx - c * 0.1, top - c * 0.75, c * 0.9, c * 0.55, '#c94a2e'); R(kx + 2, top - c * 0.65, c * 0.35, c * 0.3, '#9cc7e8');
    const hy = G - c * (V.craneBusy ? 4.6 + Math.sin(now / 90) * 0.4 : 5); R(hx - 1, top + c * 0.05, 2, hy - top, '#3a3a40'); R(hx - c * 0.25, hy, c * 0.5, c * 0.15, '#3a3a40'); R(hx - c * 0.25, hy, c * 0.1, c * 0.35, '#3a3a40'); R(hx + c * 0.15, hy, c * 0.1, c * 0.35, '#3a3a40');
    hits.push({ id: 'crane', x: kx - c * 0.3, y: top - c * 0.8, w: c * 1.4, h: G - top + c * 0.8 }); }
  hits.push({ id: 'yard', x: L.yx - 6, y: G - Math.max(4.6 * c, 3.6 * L.yc), w: yw, h: Math.max(5.6 * c, 4.6 * L.yc) });
  // your vehicle, backed up to the dock: the cab on the left, the bed of crates behind it (Build 386: not in the railway's opening scene)
  if (!V.scene) {
  const vx = L.vx, bx = vx + L.cab, by = G - c * 0.9, wy = G - c * 0.45;
  R(vx, G - c * 0.2, L.cab + L.bedW, c * 0.25, 'rgba(0,0,0,0.25)');
  R(vx, by - c * 1.7, L.cab, c * 1.7, '#c94a2e'); R(vx + 6, by - c * 1.5, L.cab * 0.5, c * 0.7, '#9cc7e8'); R(vx, by - c * 1.7, L.cab, 4, '#e0705a'); R(vx - 4, by - c * 0.35, 8, c * 0.25, '#ffe9a0');
  R(bx, by - 6, L.bedW, 10, V.vanLevel === 2 ? '#5c6273' : '#8c5a2b'); R(vx, by + 2, L.cab + L.bedW, c * 0.25, '#3a3a40');
  for (const x of [vx + L.cab * 0.45, bx + L.bedW - c * 0.8, ...(V.vanLevel === 2 ? [bx + L.bedW - c * 1.7] : [])]) { ctx.fillStyle = '#1f1f22'; ctx.beginPath(); ctx.arc(x, wy, c * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#9a9aa2'; ctx.beginPath(); ctx.arc(x, wy, c * 0.16, 0, Math.PI * 2); ctx.fill(); }
  if (V.vanLevel === 1) { R(bx, by - L.rows * c - 10, L.bedW, 6, '#e9e3d6'); R(bx + L.bedW - 6, by - L.rows * c - 10, 6, L.rows * c + 6, '#e9e3d6'); }   // the van's box, its back open
  for (let i = 0; i < V.vanCrates; i++) crate(ctx, bx + 4 + (i % L.cols) * c, by - 6 - (Math.floor(i / L.cols) + 1) * c, c - 2, V.vanBins?.[i]);
  hits.push({ id: 'van', x: vx - 6, y: by - Math.max(1.7, L.rows) * c - 16, w: L.cab + L.bedW + 12, h: Math.max(1.7, L.rows) * c + c * 1.4 });
  // you, between the vehicle and the yard
  const fx = bx + L.bedW + (L.yx - bx - L.bedW) / 2, fh = c * 1.9, img = farmerSprite(V.look, V.facing || 'right', 0, V.carrying ? 'carry' : 'idle'); ctx.imageSmoothingEnabled = false; ctx.drawImage(img, Math.round(fx - fh * 16 / PLAYER_H / 2), Math.round(G - fh), Math.round(fh * 16 / PLAYER_H), Math.round(fh));
  }
  // the train: the engine first (it leaves to the left), its wagons behind with what is on them
  if (V.trainX != null) {
    const tc = L.tc, x0 = Math.round(vw * 0.04 + V.trainX), top = rail - tc * 0.3; let x = x0;
    R(x, top - tc * 2.4, L.locoW, tc * 2.1, '#2f5a3a'); R(x + L.locoW * 0.55, top - tc * 3.2, L.locoW * 0.4, tc * 0.9, '#2f5a3a'); R(x + L.locoW * 0.6, top - tc * 3, L.locoW * 0.28, tc * 0.5, '#9cc7e8'); R(x, top - tc * 2.4, L.locoW, 4, '#f2d24a'); R(x - 4, top - tc * 1.2, 6, tc * 0.4, '#ffe9a0');
    for (const k of [0.2, 0.5, 0.8]) { ctx.fillStyle = '#1f1f22'; ctx.beginPath(); ctx.arc(x + L.locoW * k, rail - 2, tc * 0.32, 0, Math.PI * 2); ctx.fill(); }
    x += L.locoW + 6; let n = V.wagons;
    for (let w = 0; w < V.wagonsN; w++) { R(x - 6, top - tc * 0.6, 6, 4, '#3a3a40'); R(x, top - tc * 0.35, L.wagW, tc * 0.35, '#5c6273'); R(x, top - tc * 0.35, L.wagW, 3, '#8b93a6');
      for (const k of [0.2, 0.8]) { ctx.fillStyle = '#1f1f22'; ctx.beginPath(); ctx.arc(x + L.wagW * k, rail - 2, tc * 0.28, 0, Math.PI * 2); ctx.fill(); }
      const pc = V.per <= 4 ? 2 : 3, k0 = V.wagons - n; for (let i = 0; i < V.per && n > 0; i++, n--) crate(ctx, x + Math.round(tc * (pc === 2 ? 0.75 : 0.25)) + (i % pc) * tc, top - tc * 0.35 - (Math.floor(i / pc) + 1) * tc, tc - 2, V.wagonBins?.[k0 + i]);
      x += L.wagW + 6; }
    if (!V.trainX) hits.push({ id: 'train', x: x0, y: top - tc * 3.2, w: x - x0, h: tc * 3.6 });
  } else text(ctx, `No train today. The next: day ${V.next[0]}, ${V.hours}`, vw / 2, rail - c * 0.6, Math.max(8, Math.round(c * 0.3)), '#f5e6c3');
  // crates on their way across
  const at = id => id === 'van' ? [L.vx + L.cab + L.bedW / 2, G - c * 2.4] : id === 'yard' ? [L.yx + Math.min(L.ycols - 1, Math.floor(V.yard / 3)) * L.yc + L.yc / 2, G - L.yc * 2] : [vw * 0.04 + L.locoW + L.wagW * 1.5, rail - L.tc * 1.5];
  for (const f of V.fly || []) { const [ax, ay] = at(f.from), [bx2, by2] = at(f.to), k = f.k, x = ax + (bx2 - ax) * k, y = ay + (by2 - ay) * k - Math.sin(Math.PI * k) * c * 2; crate(ctx, x - c / 2, y - c / 2, c - 2, f.bin); }
  // the top bar: where and when; the way home
  ctx.font = `12px ${FONT}`; const bar = `STATION  ·  ${V.clock}`, bw = ctx.measureText(bar).width + 40; R(vw / 2 - bw / 2, 12, bw, 30, 'rgba(30,20,10,0.7)'); text(ctx, bar, vw / 2, 33, 12);
  ctx.font = `10px ${FONT}`; const st = V.status, sw = ctx.measureText(st).width + 30; R(vw / 2 - sw / 2, 46, sw, 24, 'rgba(30,20,10,0.55)'); text(ctx, st, vw / 2, 63, 10, '#f6c453');
  if (!V.scene) { const hb = { id: 'home', x: 14, y: 12, w: 170, h: 34 }; R(hb.x, hb.y, hb.w, hb.h, V.hover === 'home' ? '#e0705a' : '#c94a2e'); R(hb.x, hb.y + hb.h - 4, hb.w, 4, '#8f2f25'); text(ctx, '< DRIVE HOME', hb.x + hb.w / 2, hb.y + 22, 10); hits.push(hb); }
  if (V.tip) { ctx.font = `10px ${FONT}`; const tw = ctx.measureText(V.tip).width + 30; R(vw / 2 - tw / 2, vh - 40, tw, 28, 'rgba(30,20,10,0.75)'); text(ctx, V.tip, vw / 2, vh - 21, 10); }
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

// Build 482: the race, top down on an oval, as a track meet. The camera follows your horse round the course (or the leader,
// watching from the rail); the field runs in lanes on the track; every rider is the farmer figure in the stable's silks.
// The bar across the top is the whole race in a line, every horse a mark, and your stamina. A count, then off.
// Build 479 drew it side on in lanes; Cillian wanted it top down, in a circle, the riders all one look.
import { drawText, textWidth } from './font.js';
import { topHorseSprite } from './sprites.js';
import { raceCall } from '../races.js';   // Build 535: the race call

const ez = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const tw = (t, s) => textWidth(t, s);
// the oval in track units: two straights of LS and two half circles of radius RR, the lanes outward from the inner rail
export const RR = 40, LS = 104, PERIM = 2 * LS + 2 * Math.PI * RR, LANE = 3.2;
export const LINE_AT = LS;   // the finishing post: the end of the home straight (the bottom one, run left to right)
// a point along the inner rail at distance d (0 at the start of the home straight), with the direction of travel
export function ovalAt(d, lane = 0) {
  d = ((d % PERIM) + PERIM) % PERIM; const r = RR + lane * LANE;
  if (d < LS) return { x: -LS / 2 + d, y: RR + lane * LANE, dx: 1, dy: 0, bend: 0 };   // the home straight, left to right along the bottom
  d -= LS; if (d < Math.PI * RR) { const a = -Math.PI / 2 + d / RR; return { x: LS / 2 + Math.cos(a) * r, y: -Math.sin(a) * r, dx: -Math.sin(a), dy: -Math.cos(a), bend: 1 }; }   // the far bend, up and round
  d -= Math.PI * RR; if (d < LS) return { x: LS / 2 - d, y: -(RR + lane * LANE), dx: -1, dy: 0, bend: 0 };   // the back straight, right to left
  d -= LS; const a = Math.PI / 2 + d / RR; return { x: -LS / 2 + Math.cos(a) * r, y: -Math.sin(a) * r, dx: -Math.sin(a), dy: -Math.cos(a), bend: 1 };   // the home bend
}
function strokeOval(ctx, cx, cy, ppu, r, width, colour, dash = null) {
  ctx.beginPath(); ctx.lineWidth = width; ctx.strokeStyle = colour; if (dash) ctx.setLineDash(dash); else ctx.setLineDash([]);
  const X = x => cx + x * ppu, Y = y => cy + y * ppu;
  ctx.moveTo(X(-LS / 2), Y(r)); ctx.lineTo(X(LS / 2), Y(r)); ctx.arc(X(LS / 2), Y(0), r * ppu, Math.PI / 2, -Math.PI / 2, true); ctx.lineTo(X(-LS / 2), Y(-r)); ctx.arc(X(-LS / 2), Y(0), r * ppu, -Math.PI / 2, Math.PI / 2, true); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
}
export function drawRace(ctx, vw, vh, R, now, opts = {}) {
  const u = opts.u || 3, n = R.horses.length || 5, lead = R.horses.slice().sort((a, b) => b.x - a.x)[0], me = R.you >= 0 ? R.horses[R.you] : lead, soft = R.going === 'soft';   // Build 488: an empty course from a seat (R.idle) keeps five lanes' width
  const over = !!opts.overview, start = ((LINE_AT - R.len) % PERIM + PERIM) % PERIM, trackW = (n + 0.6) * LANE;   // Build 484: from the stand, the whole oval at once
  const ppu = over ? Math.max(2, Math.min(vw / (LS + 2 * (RR + trackW) + 24), (vh - 40 * u) / (2 * (RR + trackW) + 34))) : Math.max(4, Math.min(vw, vh) / 42);   // Build 488: room under the track for the stand
  const laneOf = i => (R.you >= 0 ? (i === R.you ? 0 : i < R.you ? i + 1 : i) : i), at = (h, i) => ovalAt(start + h.x, laneOf(i) + 0.5);   // you on the rail
  const mp = me ? at(me, R.horses.indexOf(me)) : { x: 0, y: 0 }, cx = over ? Math.round(vw / 2) : Math.round(vw / 2 - mp.x * ppu), cy = over ? Math.round(vh / 2 + 10 * u - 10 * ppu) : Math.round(vh * 0.6 - mp.y * ppu);   // the camera on your horse, or the whole course
  // the grass, the track, the rails, the lane lines, the posts, the line
  ctx.fillStyle = soft ? '#5f8a3a' : '#6ea244'; ctx.fillRect(0, 0, vw, vh);
  { const on = (x, y) => { const d = Math.abs(x) <= LS / 2 ? Math.abs(y) : Math.hypot(Math.abs(x) - LS / 2, y); return d > RR - 1 && d < RR + trackW + 1; };
    const sw = 5, c1 = soft ? '#5a8537' : '#679c40', c2 = soft ? '#628d3c' : '#73aa49';
    for (let k = 0; k < 12; k++) { const r = RR - 1 - sw / 2 - k * sw; if (r < 0) break; strokeOval(ctx, cx, cy, ppu, r, sw * ppu + 1, k % 2 ? c1 : c2); }   /* mown stripes round the infield */
    for (let k = 0; k < 30; k++) strokeOval(ctx, cx, cy, ppu, RR + trackW + 1 + sw / 2 + k * sw, sw * ppu + 1, k % 2 ? c1 : c2);   /* and round the outside */
    const G = 2.2, x0 = Math.floor(-cx / ppu / G) - 1, x1 = Math.ceil((vw - cx) / ppu / G) + 1, y0 = Math.floor(-cy / ppu / G) - 1, y1 = Math.ceil((vh - cy) / ppu / G) + 1, hsh = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) { const r = hsh(gx, gy); if (r > 0.42) continue; const wx = (gx + hsh(gx + 7, gy)) * G, wy = (gy + hsh(gx, gy + 7)) * G; if (on(wx, wy)) continue;
      const X = Math.round((cx + wx * ppu) / u) * u, Y = Math.round((cy + wy * ppu) / u) * u, dk = soft ? '#4c7330' : '#558a34', lt = soft ? '#7aa04a' : '#8cc15a';
      ctx.fillStyle = dk; ctx.fillRect(X, Y, u, 2 * u); ctx.fillRect(X + 2 * u, Y - u, u, 3 * u); if (r < 0.2) { ctx.fillRect(X - 2 * u, Y + u, u, u); ctx.fillStyle = lt; ctx.fillRect(X + 2 * u, Y - 2 * u, u, u); ctx.fillRect(X, Y - u, u, u); } } }
  strokeOval(ctx, cx, cy, ppu, RR + trackW / 2, trackW * ppu, soft ? '#9a7d4e' : '#c9a86a');   // the track
  strokeOval(ctx, cx, cy, ppu, RR + trackW / 2, trackW * ppu - 2 * u, soft ? '#8f7246' : '#bf9d5e');
  for (let k = 1; k < n + 1; k++) strokeOval(ctx, cx, cy, ppu, RR + k * LANE, u, 'rgba(255,255,255,0.18)', [4 * u, 6 * u]);   // the lanes
  strokeOval(ctx, cx, cy, ppu, RR, 2 * u, '#f4f0e6'); strokeOval(ctx, cx, cy, ppu, RR + trackW, 2 * u, '#f4f0e6');   // the rails
  for (let d = 0; d < PERIM; d += 20) { const p = ovalAt(d, -0.6), q = ovalAt(d, n + 1.2); for (const w of [p, q]) { const x = cx + w.x * ppu, y = cy + w.y * ppu; if (x > -20 && x < vw + 20 && y > -20 && y < vh + 20) { ctx.fillStyle = '#2b2420'; ctx.fillRect(Math.round(x) - u, Math.round(y) - 3 * u, 2 * u, 4 * u); ctx.fillStyle = '#f4f0e6'; ctx.fillRect(Math.round(x) - u, Math.round(y) - 4 * u, 2 * u, u); } } }   // the posts
  { const a = ovalAt(LINE_AT, -0.4), b = ovalAt(LINE_AT, n + 1); ctx.strokeStyle = '#f4f0e6'; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(cx + a.x * ppu, cy + a.y * ppu); ctx.lineTo(cx + b.x * ppu, cy + b.y * ppu); ctx.stroke(); ctx.setLineDash([3 * u, 3 * u]); ctx.strokeStyle = '#2b2420'; ctx.beginPath(); ctx.moveTo(cx + a.x * ppu, cy + a.y * ppu); ctx.lineTo(cx + b.x * ppu, cy + b.y * ppu); ctx.stroke(); ctx.setLineDash([]);
    const px = cx + b.x * ppu, py = cy + b.y * ppu + 6 * u; ctx.fillStyle = '#b8322a'; ctx.fillRect(px - 12 * u, py, 24 * u, 8 * u); drawText(ctx, 'LINE', px - Math.round(tw('LINE', u) / 2), py + 2 * u, '#f4f0e6', u); }   // the finishing line and its board
  { const s0 = ovalAt(start, -0.4), s1 = ovalAt(start, n + 1); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = u; ctx.beginPath(); ctx.moveTo(cx + s0.x * ppu, cy + s0.y * ppu); ctx.lineTo(cx + s1.x * ppu, cy + s1.y * ppu); ctx.stroke(); }   // the start
  const placed = [[cx + ovalAt(LINE_AT, n + 1).x * ppu, cy + ovalAt(LINE_AT, n + 1).y * ppu + 10 * u]];   // Build 530: the LINE board, then every marker laid: one over another is skipped (10 and 550 piled up at the line)
  for (let d = LINE_AT - 50; d > LINE_AT - R.len; d -= 50) { const p = ovalAt(d, n + 1.6), x = cx + p.x * ppu, y = cy + p.y * ppu; if (x < -40 || x > vw + 40 || y < -40 || y > vh + 40) continue; if (placed.some(([qx, qy]) => Math.abs(qx - x) < 18 * u && Math.abs(qy - y) < 10 * u)) continue; placed.push([x, y]); const t = String(LINE_AT - d); ctx.fillStyle = '#f4f0e6'; ctx.fillRect(x - 7 * u, y - 4 * u, 14 * u, 8 * u); drawText(ctx, t, x - Math.round(tw(t, u) / 2), y - 2 * u, '#2b2420', u); }   // the lengths to go
  if (over) {   // Build 488: the stand along the home straight, so the seat view is the place you are sitting in: the terrace block, the crowd as dots, the roof edge
    const x0 = cx + (-LS / 2 + 10) * ppu, x1 = cx + (LS / 2 - 10) * ppu, y0 = cy + (RR + (n + 2.4) * LANE) * ppu, rows = 5, rh = Math.max(3 * u, Math.round(2.2 * ppu)), y1 = y0 + rows * rh + 4 * u;
    ctx.fillStyle = '#9a948a'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.fillStyle = '#f4f0e6'; ctx.fillRect(x0, y0, x1 - x0, u);
    const dot = Math.max(1, Math.round(u / 2)), pal = ['#b8322a', '#2b4f9e', '#6fbf4a', '#f0c040', '#8a5a9e', '#f1e6d2', '#e0a02a', '#3a2a20'];
    for (let r = 0; r < rows; r++) { ctx.fillStyle = '#7c766c'; ctx.fillRect(x0, y0 + (r + 1) * rh - u, x1 - x0, u); for (let x = x0 + 2 * dot; x < x1 - 2 * dot; x += 3 * dot) { const h = ((x * 7 + r * 131) | 0) % 100; if (h < 68) { ctx.fillStyle = pal[(h * 7 + r) % pal.length]; ctx.fillRect(Math.round(x), y0 + r * rh + Math.round(rh / 2) - dot, 2 * dot, 2 * dot); } } }
    ctx.fillStyle = '#55606a'; ctx.fillRect(x0 - 2 * u, y1 - 3 * u, x1 - x0 + 4 * u, 4 * u); ctx.fillStyle = '#7a858f'; ctx.fillRect(x0 - 2 * u, y1 - 3 * u, x1 - x0 + 4 * u, u);
    if (opts.seat != null) { const sx = x0 + Math.round((x1 - x0) * opts.seat.k), sy = y0 + opts.seat.row * rh + Math.round(rh / 2); ctx.fillStyle = '#f0c040'; ctx.fillRect(sx - 2 * dot, sy - 2 * dot, 4 * dot, 4 * dot); ctx.fillStyle = '#2b2420'; ctx.fillRect(sx - dot, sy - 5 * dot, 2 * dot, 2 * dot); } }   // your seat, marked
  // the field, furthest up the screen drawn first, each the horse with the farmer up in the stable's silks
  const order = R.horses.map((h, i) => ({ h, i, p: at(h, i) })).sort((a, b) => a.p.y - b.p.y);
  // Build 490: every horse from above, turned to the way she runs (no flip at the top of the bend), a lane wide and a few
  // lengths long at the track's own scale; the rider is on her back in the stable's silks. Dust behind a pushing horse
  const hk = Math.max(0.5, Math.round((LANE * ppu / 14) * 2) / 2), hl = 32 * hk, hw = 14 * hk;
  for (const { h, i, p } of order) {
    const x = Math.round(cx + p.x * ppu), y = Math.round(cy + p.y * ppu), ang = Math.atan2(p.dy, p.dx), gait = h.v > 0 && !R.done ? Math.floor(h.x / 1.6) % 3 : 0, img = topHorseSprite(h.you ? (opts.look ?? 0) : (i * 2 + 1) % 6, gait, h.silks);
    if (x < -hl || x > vw + hl || y < -hl || y > vh + hl) continue;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.imageSmoothingEnabled = false; ctx.drawImage(img, -hl / 2, -hw / 2, hl, hw); ctx.restore();
    if (h.pushing && !R.done) { ctx.fillStyle = 'rgba(255,255,255,0.45)'; for (let q = 0; q < 3; q++) { const d = hl / 2 + (4 + q * 5) * hk, wob = Math.sin(now / 90 + q) * hk; ctx.fillRect(Math.round(x - p.dx * d - p.dy * wob) - hk, Math.round(y - p.dy * d + p.dx * wob) - hk, 3 * hk, 2 * hk); } }   // dust
    if (!h.you && h.stam <= 0.12 && !R.done && R.t >= 0 && !over) drawText(ctx, 'TIRING', x - 11 * u, y - hw - 8 * u, '#5a2a20', u);
    if (h.you) { const my = y - hw / 2 - 4 * hk, yt = 'YOU'; ctx.fillStyle = '#f0c040'; ctx.fillRect(x - hk, my - 4 * hk, 2 * hk, 4 * hk); ctx.fillStyle = '#2b2420'; ctx.fillRect(x - Math.round(tw(yt, u) / 2) - 2 * hk, my - 12 * hk, tw(yt, u) + 4 * hk, 8 * hk); drawText(ctx, yt, x - Math.round(tw(yt, u) / 2), my - 11 * hk, '#f0c040', u); }   // a mark over yours (Build 542: it says YOU)
    else if (h.ref == null) { const my = y - hw / 2 - 4 * hk, nm = h.name.toUpperCase().slice(0, 12); ctx.fillStyle = '#f4f0e6'; ctx.fillRect(x - hk, my - 4 * hk, 2 * hk, 4 * hk); ctx.fillRect(x - 3 * hk, my - 6 * hk, 6 * hk, 2 * hk); drawText(ctx, nm, x - Math.round(tw(nm, u) / 2), my - 14 * hk, '#f4f0e6', u); }   // Build 532: a friend's horse (no rival id): a white mark and her name
    else if (opts.bets?.includes(h.ref)) { const my = y - hw / 2 - 4 * hk, t = 'BET'; ctx.fillStyle = '#2b2420'; ctx.fillRect(x - Math.round(tw(t, u) / 2) - 2 * hk, my - 12 * hk, tw(t, u) + 4 * hk, 8 * hk); ctx.fillStyle = '#f4e6b0'; ctx.fillRect(x - hk, my - 4 * hk, 2 * hk, 4 * hk); drawText(ctx, t, x - Math.round(tw(t, u) / 2), my - 11 * hk, '#f4e6b0', u); }   // Build 534: a horse you have money on: a ticket over her
  }
  // Build 753: the infield mown in stripes round the track, tufts in the grass, and the stamina panel in the HUD's frame (Cillian picked the mocks)
  // Build 483: the words kept off the track: a thin strip along the top (the race in a line, every horse a mark), your
  // stamina small at the bottom left, the hint only at the start
  const u2 = Math.max(2, u - 1), by = 4 * u2, bx = 8 * u2, bw = vw - 16 * u2;
  ctx.fillStyle = 'rgba(30,20,10,0.6)'; ctx.fillRect(0, 0, vw, 15 * u2);
  const title = R.idle ? R.name.toUpperCase() : `${R.name.toUpperCase()}  ${R.len} LENGTHS  ${R.going.toUpperCase()}`; drawText(ctx, title, bx, by, '#f0e2c0', u2);
  const lx = bx + tw(title, u2) + 12 * u2, lw = bw - (lx - bx); ctx.fillStyle = '#6f9a40'; ctx.fillRect(lx, by + 2 * u2, lw, 3 * u2); ctx.fillStyle = '#f4f0e6'; ctx.fillRect(lx + lw - u2, by, 2 * u2, 7 * u2);
  R.horses.forEach(h => { const x = lx + Math.round(Math.min(1, h.x / R.len) * lw); ctx.fillStyle = h.you ? '#f0c040' : h.silks; ctx.fillRect(x - u2, by + (h.you ? -1 : 1) * u2, 3 * u2, (h.you ? 9 : 5) * u2); });
  if (R.you >= 0) { const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }, pw = 168 * u2, ph = 30 * u2, x0 = 8 * u2, y0 = vh - ph - 8 * u2, st = Math.max(0, me.stam), N = 12, lit = Math.ceil(st * N - 0.001), col = st > 0.5 ? ['#5fae3e', '#8fd468'] : st > 0.25 ? ['#d98e1f', '#f2b94a'] : ['#b8321c', '#e2583a'];
    P(x0, y0, pw, ph, '#3b2314'); P(x0 + u2, y0 + u2, pw - 2 * u2, ph - 2 * u2, '#8a5a2a'); P(x0 + u2, y0 + u2, pw - 2 * u2, u2, '#b07a3e'); P(x0 + 3 * u2, y0 + 3 * u2, pw - 6 * u2, ph - 6 * u2, '#f3e6c8');   /* the HUD's frame */
    const ix = x0 + 6 * u2, iy = y0 + 7 * u2, SH = ['.OOOOO.', 'OO...OO', 'O.....O', 'O.....O', 'OO...OO', '.O...O.', '.O...O.'];   /* a horseshoe */
    SH.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'O') P(ix + c * 2 * u2, iy + r * 2 * u2, 2 * u2, 2 * u2, r < 2 ? '#c9a24a' : '#8a7040'); }));
    drawText(ctx, 'STAMINA', x0 + 24 * u2, y0 + 6 * u2, '#3b2314', u2);
    const bx0 = x0 + 24 * u2, by0 = y0 + 15 * u2, segW = 8 * u2, segH = 8 * u2, blink = me.pushing && Math.floor(now / 160) % 2;
    for (let k = 0; k < N; k++) { const sx = bx0 + k * (segW + u2); P(sx, by0, segW, segH, '#3b2314'); if (k < lit && !(blink && k === lit - 1)) { P(sx + u2, by0 + u2, segW - 2 * u2, segH - 2 * u2, col[0]); P(sx + u2, by0 + u2, segW - 2 * u2, 2 * u2, col[1]); } else P(sx + u2, by0 + u2, segW - 2 * u2, segH - 2 * u2, '#d8c8a4'); }
    if (R.t >= 0 && !R.done) { const word = opts.jockey ? `${opts.jockey.toUpperCase()} UP` : st <= 0 ? 'BLOWN' : me.pushing ? 'PUSHING' : 'SETTLED', bg = st <= 0 ? '#b8321c' : me.pushing ? '#f0c040' : '#a9b89a', fg = st <= 0 ? '#fff4e0' : '#3b2314', w = tw(word, u2) + 8 * u2, cx0 = x0 + pw - w - 6 * u2;
      P(cx0, y0 + 4 * u2, w, 9 * u2, '#3b2314'); P(cx0 + u2, y0 + 5 * u2, w - 2 * u2, 7 * u2, bg); drawText(ctx, word, cx0 + 4 * u2, y0 + 6 * u2, fg, u2);
      if (me.cover && st > 0) { const w2 = tw('COVER', u2) + 8 * u2, c2 = cx0 - w2 - 3 * u2; P(c2, y0 + 4 * u2, w2, 9 * u2, '#3b2314'); P(c2 + u2, y0 + 5 * u2, w2 - 2 * u2, 7 * u2, '#9fd0ee'); drawText(ctx, 'COVER', c2 + 4 * u2, y0 + 6 * u2, '#1d3a4a', u2); } }
    if (!opts.jockey && R.t < 5 && !R.done) { const hint = 'HOLD SPACE OR CLICK TO PUSH', w = tw(hint, u2) + 10 * u2; P(x0, y0 - 14 * u2, w, 11 * u2, '#3b2314'); drawText(ctx, hint, x0 + 5 * u2, y0 - 11 * u2, '#f0c040', u2); } }
  else if (!over) { ctx.fillStyle = 'rgba(30,20,10,0.6)'; ctx.fillRect(0, vh - 20 * u2, 100 * u2, 16 * u2); drawText(ctx, 'FROM THE RAIL', bx, vh - 16 * u2, '#c9c1b0', u2); }
  if (over && !R.idle) {   // Build 485: who is winning, from the stand: the order as it stands, your horse marked
    const ord = R.horses.map((h, i) => ({ h, i })).sort((a, b) => (a.h.done != null && b.h.done != null) ? a.h.done - b.h.done : a.h.done != null ? -1 : b.h.done != null ? 1 : b.h.x - a.h.x), lx2 = vw - 104 * u2, ly2 = 20 * u2;
    ctx.fillStyle = 'rgba(30,20,10,0.75)'; ctx.fillRect(lx2 - 6 * u2, ly2 - 4 * u2, 104 * u2, (ord.length * 9 + 12) * u2); drawText(ctx, R.done ? 'THE RESULT' : R.t < 0 ? 'THE FIELD' : 'RUNNING', lx2, ly2, '#f0e2c0', u2);
    ord.forEach(({ h }, k) => { const y = ly2 + (9 + k * 9) * u2; ctx.fillStyle = h.you ? '#f0c040' : h.ref == null ? '#f4f0e6' : h.silks; ctx.fillRect(lx2, y, 5 * u2, 5 * u2); drawText(ctx, `${k + 1} ${opts.bets?.includes(h.ref) ? '$' : ''}${h.name.toUpperCase().slice(0, 14)}${h.you && R.yourCls ? ` · ${R.yourCls.toUpperCase()}` : ''}${h.done != null && R.t >= 0 ? '' : h.stam <= 0.12 && R.t >= 0 ? ' TIRING' : ''}`, lx2 + 8 * u2, y, h.you ? '#f0c040' : '#f4f0e6', u2); }); }
  if (over) { const t = opts.standWords || 'FROM THE STAND - ANY MOVE GETS YOU UP'; ctx.fillStyle = 'rgba(30,20,10,0.6)'; ctx.fillRect(0, vh - 20 * u2, tw(t, u2) + 16 * u2, 16 * u2); drawText(ctx, t, bx, vh - 16 * u2, '#c9c1b0', u2); }
  if (R.idle) { const t = opts.idleWords || ''; if (t) { ctx.fillStyle = 'rgba(30,20,10,0.6)'; ctx.fillRect(Math.round(vw / 2 - tw(t, u2) / 2) - 8 * u2, Math.round(vh * 0.3) - 5 * u2, tw(t, u2) + 16 * u2, 16 * u2); drawText(ctx, t, Math.round(vw / 2 - tw(t, u2) / 2), Math.round(vh * 0.3), '#f4f0e6', u2); } }   // Build 488: nothing running: the words from the board
  else if (R.t >= 0 && !R.done) { const line = raceCall(R, Math.floor(R.t / 2.5)); if (line) { const bw2 = tw(line, u2) + 16 * u2, bx2 = Math.round(vw / 2 - bw2 / 2), by2 = Math.round(vh * 0.3) + 24 * u2; ctx.fillStyle = 'rgba(30,20,10,0.8)'; ctx.fillRect(bx2, by2, bw2, 16 * u2); ctx.fillStyle = '#f0c040'; ctx.fillRect(bx2, by2, bw2, u2); drawText(ctx, line, bx2 + 8 * u2, by2 + 5 * u2, '#f4f0e6', u2); } }   // Build 535: the race call, every few seconds a new line
  else if (R.t < -3) { const left = Math.ceil(-R.t - 3), t = `OFF IN ${left}`; drawText(ctx, t, Math.round(vw / 2 - tw(t, u2 * 2) / 2), Math.round(vh * 0.3), '#f4f0e6', u2 * 2);   // Build 485: the clock to the off (488: the three-two-one no longer drawn under it)
    if (R.talk) { const w = R.talk[Math.floor((-R.t - 3) / 4) % R.talk.length], line = `AT THE GATE · ${w.who}: ${w.line.toUpperCase()}`, bw2 = tw(line, u2) + 16 * u2, bx2 = Math.round(vw / 2 - bw2 / 2), by2 = Math.round(vh * 0.3) + 24 * u2; ctx.fillStyle = 'rgba(30,20,10,0.8)'; ctx.fillRect(bx2, by2, bw2, 16 * u2); ctx.fillStyle = '#f0c040'; ctx.fillRect(bx2, by2, bw2, u2); drawText(ctx, line, bx2 + 8 * u2, by2 + 5 * u2, '#f4f0e6', u2); } }   // Build 484: a word at the gate
  else if (R.t < 0) { const k = String(Math.ceil(-R.t)), f = (-R.t) % 1, s2 = u * (2 + ez(1 - f)); drawText(ctx, k, Math.round(vw / 2 - tw(k, s2) / 2), Math.round(vh * 0.3), '#f4f0e6', s2); }
  else if (R.t < 0.9) drawText(ctx, 'OFF!', Math.round(vw / 2 - tw('OFF!', u * 3) / 2), Math.round(vh * 0.3), '#f0c040', u * 3);
  else if (!R.done && R.t < 7) { const t = R.you < 0 ? 'THE RACE RUNS ITSELF' : opts.jockey ? `${opts.jockey.toUpperCase()} RIDES HER` : 'HOLD TO PUSH - LET GO TO SETTLE'; drawText(ctx, t, Math.round(vw / 2 - tw(t, u2) / 2), vh - 16 * u2, 'rgba(255,255,255,0.8)', u2); }
  else if (opts.waiting) { const t = 'THE RESULT IS COMING'; drawText(ctx, t, Math.round(vw / 2 - tw(t, u) / 2), Math.round(vh * 0.3), '#f4f0e6', u); }
}

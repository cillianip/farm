// Build 374: the road to the station, drawn from above as you drive it: the verges and the trees, the village (houses, the
// stop sign, the traffic lights, the police station and its car), the traffic, your vehicle, and a speedometer with the
// limit beside it. Everything is drawn straight onto the canvas in the game's pixel units (u = one art pixel).
import { LENGTH, ZONES, STOP_X, LIGHT_X, POLICE_X, ROAD_HALF, KMH, VEHICLES, limitAt, lightAt, trafficAt } from '../road.js';
const FONT = '"Press Start 2P", monospace';
const hash = n => { let h = (Math.floor(n) * 2654435761) >>> 0; h ^= h >>> 13; return h; };
const CAR_COLS = ['#c0392b', '#2e6fb7', '#e6b33a', '#4f8a3a', '#e9e3d6'];
// a vehicle from above, facing +x, centred on (0, 0), `len` × `wid` in tiles, drawn at T px a tile
function vehicle(ctx, kind, T, len, wid, col, load = 0, slots = 0) {
  const L = len * T, W = wid * T, R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  R(-L / 2 + 2, -W / 2 + 3, L, W, 'rgba(20,15,10,0.3)');   // its shadow
  if (kind === 'tractor') { R(-L / 2, -W / 2 + 5, L * 0.62, W - 10, '#3f8a3a'); R(L * 0.12, -W / 2 + W * 0.2, L * 0.38, W * 0.6, '#2f6a2a'); R(-L / 2, -W / 2, L * 0.34, 7, '#1f1f22'); R(-L / 2, W / 2 - 7, L * 0.34, 7, '#1f1f22'); R(L * 0.22, -W / 2 + 2, L * 0.18, 5, '#1f1f22'); R(L * 0.22, W / 2 - 7, L * 0.18, 5, '#1f1f22'); R(-L / 2 + L * 0.36, -W / 4, L * 0.2, W / 2, '#bfe0f0'); return; }   // inside its box: the wheels at the edges, never past them
  if (kind === 'police') { R(-L / 2, -W / 2, L, W, '#f2f2f2'); R(-L / 6, -W / 2, L / 3, W, '#1f3f8a'); R(L / 6, -W / 2 + 3, L / 5, W - 6, '#9cc7e8'); R(-L / 3, -W / 2 + 3, L / 6, W - 6, '#9cc7e8'); R(-3, -W / 2 + 2, 6, W / 2 - 2, '#2f6fe0'); R(-3, 0, 6, W / 2 - 2, '#e03a3a'); return; }
  if (kind === 'car') { R(-L / 2, -W / 2, L, W, col); R(-L / 2 + 2, -W / 2, L - 4, 2, 'rgba(255,255,255,0.25)'); R(L / 6, -W / 2 + 4, L / 5, W - 8, '#9cc7e8'); R(-L / 3, -W / 2 + 4, L / 6, W - 8, '#8ab4d6'); R(-L / 2, -W / 2, 3, W, 'rgba(0,0,0,0.25)'); return; }
  // yours: a cab at the front, the load behind it (a flatbed of crates, a van's box or a lorry's long trailer)
  const cab = kind === 'lorry' ? L * 0.22 : L * 0.32, body = L - cab - 3;
  R(L / 2 - cab, -W / 2, cab, W, '#c94a2e'); R(L / 2 - cab * 0.45, -W / 2 + 4, cab * 0.3, W - 8, '#9cc7e8'); R(L / 2 - 3, -W / 2 + 2, 3, 5, '#ffe9a0'); R(L / 2 - 3, W / 2 - 7, 3, 5, '#ffe9a0');
  if (kind === 'van') { R(-L / 2, -W / 2, body, W, '#e9e3d6'); R(-L / 2, -W / 2, body, 3, '#ffffff'); R(-L / 2 + body * 0.3, -W / 2 + W * 0.35, body * 0.4, W * 0.3, '#3b7a3a'); return; }
  R(-L / 2, -W / 2, body, W, kind === 'lorry' ? '#5c6273' : '#8c5a2b'); R(-L / 2, -W / 2, body, 3, kind === 'lorry' ? '#8b93a6' : '#b07a3e');
  const per = Math.max(1, Math.round(slots / 2)), cw = (body - 6) / per, ch = (W - 8) / 2;   // the crates on it, in two rows
  for (let i = 0; i < load; i++) { const c = i % per, r = Math.floor(i / per) % 2; R(-L / 2 + 3 + c * cw + 1, -W / 2 + 4 + r * ch + 1, cw - 2, ch - 2, '#c99a5b'); R(-L / 2 + 3 + c * cw + 1, -W / 2 + 4 + r * ch + 1, cw - 2, 2, '#e0b878'); }
}
// a house or a shop by the road: a roof seen from above, its ridge, a chimney
function house(ctx, x, y, w, h, roof, T) { const R = (a, b, c, d, e) => { ctx.fillStyle = e; ctx.fillRect(Math.round(a), Math.round(b), Math.round(c), Math.round(d)); }; R(x + 4, y + 6, w, h, 'rgba(20,15,10,0.3)'); R(x, y, w, h, roof); R(x, y + h / 2 - 2, w, 4, 'rgba(0,0,0,0.18)'); R(x, y, w, 3, 'rgba(255,255,255,0.2)'); R(x + w * 0.7, y + 4, T * 0.2, T * 0.2, '#6b4a3a'); }
function tree(ctx, x, y, T, v) { const R = (a, b, c, d, e) => { ctx.fillStyle = e; ctx.fillRect(Math.round(a), Math.round(b), Math.round(c), Math.round(d)); }, r = T * (0.35 + (v % 3) * 0.08); R(x - r + 4, y - r + 6, r * 2, r * 2, 'rgba(20,15,10,0.25)'); R(x - r, y - r, r * 2, r * 2, '#2f6a2a'); R(x - r + 3, y - r + 3, r * 1.2, r * 1.2, '#4f8a3a'); R(x - r + 6, y - r + 5, r * 0.5, r * 0.5, '#6aa84a'); }
function sign(ctx, x, y, T, n, font) { const r = T * 0.32; ctx.fillStyle = '#5c6273'; ctx.fillRect(Math.round(x - 2), Math.round(y), 4, Math.round(T * 0.5)); ctx.fillStyle = '#d23a2a'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, r * 0.74, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#1f1f22'; ctx.font = `${Math.round(T * 0.22)}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(n), x, y + 1); }
export function drawRoad(ctx, vw, vh, d, now, opts = {}) {
  const T = opts.T || 64, camX = d.x - (d.dir > 0 ? 0.38 : 0.62) * vw / T, camY = -vh / T / 2, sx = x => (x - camX) * T, sy = y => (y - camY) * T;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); };
  const x0 = Math.floor(camX) - 2, x1 = Math.ceil(camX + vw / T) + 2, village = x => x >= ZONES[1].x0 && x < ZONES[1].x1;
  R(0, 0, vw, vh, opts.grass || '#5a8c46');
  for (let x = x0; x <= x1; x++) { const h = hash(x); if (h % 5 === 0) R(sx(x + (h % 7) / 7), sy(-ROAD_HALF - 1 - (h % 4)), 3, 3, '#7aac5a'); if (h % 7 === 0) R(sx(x + (h % 5) / 5), sy(ROAD_HALF + 1 + (h % 4)), 3, 3, '#e8c35a'); }
  // the pavements through the village, the road, its edges, the line down the middle
  for (let x = x0; x <= x1; x++) if (village(x)) { R(sx(x), sy(-ROAD_HALF - 0.7), T + 1, 0.7 * T, '#b9b3a6'); R(sx(x), sy(ROAD_HALF), T + 1, 0.7 * T, '#b9b3a6'); R(sx(x), sy(-ROAD_HALF - 0.7), 2, 0.7 * T, '#9a948a'); }
  R(sx(Math.max(x0, -3)), sy(-ROAD_HALF), (Math.min(x1, LENGTH + 3) - Math.max(x0, -3)) * T, ROAD_HALF * 2 * T, '#4a4a52');
  R(sx(Math.max(x0, -3)), sy(-ROAD_HALF) + 3, (Math.min(x1, LENGTH + 3) - Math.max(x0, -3)) * T, 3, '#e9e6dc'); R(sx(Math.max(x0, -3)), sy(ROAD_HALF) - 6, (Math.min(x1, LENGTH + 3) - Math.max(x0, -3)) * T, 3, '#e9e6dc');
  for (let x = x0; x <= x1; x++) if (x >= -2 && x < LENGTH + 2) R(sx(x + 0.15), sy(0) - 2, T * 0.45, 4, '#f2d24a');
  // the scenery either side: trees in the country, houses in the village
  for (let x = x0; x <= x1; x++) { const h = hash(x * 3 + 1);
    if (village(x)) { if (x % 4 === 0 && Math.abs(x - POLICE_X) > 4) { house(ctx, sx(x), sy(-ROAD_HALF - 3.3), T * 3, T * 2.2, ['#a8382c', '#6a5650', '#8c5a2b'][h % 3], T); } if (x % 5 === 2) house(ctx, sx(x), sy(ROAD_HALF + 1.1), T * 3.4, T * 2, ['#6a5650', '#a8382c', '#b07a3e'][h % 3], T); }
    else { if (h % 3 === 0) tree(ctx, sx(x + 0.5), sy(-ROAD_HALF - 1.6 - (h % 3)), T, h); if (h % 4 === 1) tree(ctx, sx(x + 0.5), sy(ROAD_HALF + 1.6 + (h % 3)), T, h); } }
  // the farm gate at the start, the station at the end
  if (x0 < 3) { R(sx(-0.5), sy(-ROAD_HALF - 2.5), T * 0.25, T * 5.5, '#6b4a2a'); ctx.fillStyle = '#3b2314'; ctx.font = `${Math.round(T * 0.25)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('FARM', sx(-1.5), sy(-ROAD_HALF - 2.8)); }
  if (x1 > LENGTH - 8) { house(ctx, sx(LENGTH - 4), sy(-ROAD_HALF - 4.5), T * 8, T * 3, '#5c6273', T); R(sx(LENGTH + 0.2), sy(-ROAD_HALF - 1), T * 10, T * 0.5, '#8b6a4a'); for (let k = 0; k < 10; k++) R(sx(LENGTH + 0.2 + k), sy(-ROAD_HALF - 1.2), 3, T * 0.9, '#3b2314'); ctx.fillStyle = '#ffffff'; ctx.font = `${Math.round(T * 0.28)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('STATION', sx(LENGTH), sy(-ROAD_HALF - 3)); }
  // the signs: the limit at each zone, both ways; the stop sign and its line; the lights; the police station and its car
  for (const z of ZONES) { if (z.x0 >= x0 - 1 && z.x0 <= x1) sign(ctx, sx(z.x0), sy(ROAD_HALF + 0.9), T, z.limit, FONT); if (z.x1 >= x0 - 1 && z.x1 <= x1 && z.x1 < LENGTH) sign(ctx, sx(z.x1), sy(-ROAD_HALF - 0.9), T, ZONES[ZONES.indexOf(z) + 1]?.limit ?? z.limit, FONT); }
  if (STOP_X > x0 - 2 && STOP_X < x1 + 2) { R(sx(STOP_X), sy(0.05), 6, ROAD_HALF * T - 8, '#ffffff'); R(sx(STOP_X + 4), sy(-ROAD_HALF) + 8, 6, ROAD_HALF * T - 10, '#ffffff'); for (const [x, y] of [[STOP_X - 0.6, ROAD_HALF + 0.9], [STOP_X + 4.6, -ROAD_HALF - 0.9]]) { R(sx(x) - 2, sy(y), 4, T * 0.5, '#5c6273'); ctx.fillStyle = '#d23a2a'; ctx.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; ctx.lineTo(sx(x) + Math.cos(a) * T * 0.3, sy(y) + Math.sin(a) * T * 0.3); } ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `${Math.round(T * 0.13)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('STOP', sx(x), sy(y) + 1); } }
  if (LIGHT_X > x0 - 2 && LIGHT_X < x1 + 2) { const c = lightAt(d.t); R(sx(LIGHT_X), sy(0.05), 4, ROAD_HALF * T - 8, '#e9e6dc'); R(sx(LIGHT_X + 3), sy(-ROAD_HALF) + 8, 4, ROAD_HALF * T - 10, '#e9e6dc');
    for (const [x, y] of [[LIGHT_X - 0.4, ROAD_HALF + 0.5], [LIGHT_X + 3.4, -ROAD_HALF - 1.4]]) { R(sx(x) - 8, sy(y), 16, T * 0.9, '#2a2a30'); for (const [k, col] of [['red', '#e03a3a'], ['amber', '#f0a020'], ['green', '#3ac060']].entries()) R(sx(x) - 5, sy(y) + 3 + k * T * 0.28, 10, 10, c === col[0] ? col[1] : '#444'); } }
  if (POLICE_X > x0 - 6 && POLICE_X < x1 + 6) { house(ctx, sx(POLICE_X - 2), sy(-ROAD_HALF - 3.6), T * 5, T * 2.4, '#3f5f8a', T); ctx.fillStyle = '#ffffff'; ctx.font = `${Math.round(T * 0.24)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('POLICE', sx(POLICE_X + 0.5), sy(-ROAD_HALF - 2.2)); ctx.save(); ctx.translate(sx(POLICE_X + 3.6), sy(-ROAD_HALF - 0.75)); vehicle(ctx, 'police', T, 1.5, 0.8); ctx.restore(); }
  // the traffic, then you
  for (const c of trafficAt(d.t, d.dir, d)) { if (c.x < x0 - 3 || c.x > x1 + 3) continue; ctx.save(); ctx.translate(sx(c.x), sy(c.y)); if (c.dir < 0) ctx.rotate(Math.PI); vehicle(ctx, c.tractor ? 'tractor' : 'car', T, c.len, c.wid, CAR_COLS[c.look % CAR_COLS.length]); ctx.restore(); }
  const V = VEHICLES[Math.min(VEHICLES.length - 1, d.level || 0)]; ctx.save(); ctx.translate(sx(d.x), sy(d.y)); ctx.rotate(d.heading); vehicle(ctx, ['truck', 'van', 'lorry'][d.level || 0], T, V.len, V.wid, null, opts.load || 0, opts.slots || 6); ctx.restore();
  // the dashboard: the speedometer, the limit here, how far along the road
  const kmh = Math.round(Math.abs(d.speed) * KMH), lim = limitAt(d.x), bx = vw - 230, by = vh - 150, over = kmh > lim + 5;
  R(bx - 6, by - 6, 218, 132, '#3b2314'); R(bx, by, 206, 120, '#f5e6c3');
  ctx.strokeStyle = '#3b2314'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(bx + 70, by + 86, 54, Math.PI, Math.PI * 2); ctx.stroke();
  for (let k = 0; k <= 8; k++) { const a = Math.PI + k * Math.PI / 8; R(bx + 70 + Math.cos(a) * 46 - 2, by + 86 + Math.sin(a) * 46 - 2, 4, 4, k * 10 >= lim ? '#c94a2e' : '#3b2314'); }
  const a = Math.PI + Math.min(1, kmh / 80) * Math.PI; ctx.strokeStyle = over ? '#d23a2a' : '#c94a2e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx + 70, by + 86); ctx.lineTo(bx + 70 + Math.cos(a) * 44, by + 86 + Math.sin(a) * 44); ctx.stroke();
  ctx.fillStyle = over ? '#d23a2a' : '#3b2314'; ctx.font = `16px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(String(kmh), bx + 70, by + 112); ctx.font = `8px ${FONT}`; ctx.fillText('KM/H', bx + 70, by + 26);
  sign(ctx, bx + 165, by + 46, 76, lim, FONT);
  const prog = Math.max(0, Math.min(1, d.x / LENGTH)); R(20, vh - 40, vw - 300, 10, '#3b2314'); R(22, vh - 38, (vw - 304) * (d.dir > 0 ? prog : 1 - prog), 6, '#e9a93a');
  ctx.fillStyle = '#fff'; ctx.font = `10px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(d.dir > 0 ? 'FARM' : 'STATION', 20, vh - 50); ctx.textAlign = 'right'; ctx.fillText(d.dir > 0 ? 'STATION' : 'FARM', vw - 280, vh - 50);
  if (opts.hint) { ctx.textAlign = 'center'; ctx.font = `10px ${FONT}`; const hw = ctx.measureText(opts.hint).width / 2 + 16; ctx.fillStyle = 'rgba(30,20,10,0.6)'; ctx.fillRect(vw / 2 - hw, 16, hw * 2, 34); ctx.fillStyle = '#fff'; ctx.fillText(opts.hint, vw / 2, 38); }
  // Build 375: pulled over: a crash shows where they touched (sparks, then a puff); the police car comes up behind you, its
  // lights going, and stops; then the card with what you did and the bail
  const C = opts.caught; if (C) {
    if (C.at) { const ax = sx(C.at.x), ay = sy(C.at.y), k = Math.min(1, C.t / 0.9);   // sparks fly out, then a puff of smoke hangs there
      const p = Math.min(1, C.t / 2.5); for (let i = 0; i < 5; i++) { const r = T * (0.25 + p * 0.5) * (0.7 + (i % 3) * 0.2); ctx.fillStyle = `rgba(235,235,230,${(0.75 * (1 - p * 0.6)).toFixed(2)})`; ctx.beginPath(); ctx.arc(ax + Math.cos(i * 1.3) * T * 0.3 * (1 + p), ay - p * T * 0.6 + Math.sin(i * 1.3) * T * 0.2, r, 0, Math.PI * 2); ctx.fill(); } }
      for (let i = 0; i < 14; i++) { const a = i * 0.45 + 0.3, r = (10 + (i % 3) * 9) * (0.3 + k * 1.7), z = i % 3 ? 7 : 10; if (k < 0.85) R(ax + Math.cos(a) * r - z / 2, ay + Math.sin(a) * r - z / 2, z, z, i % 2 ? '#ffe070' : '#ffffff'); }
    const e = Math.min(1, C.t / 1.4), ease = 1 - (1 - e) * (1 - e), back = -d.dir * (V.len / 2 + 1.1), px = d.x + back - d.dir * 14 * (1 - ease), py = 0.75 * d.dir;
    ctx.save(); ctx.translate(sx(px), sy(py)); if (d.dir < 0) ctx.rotate(Math.PI); vehicle(ctx, 'police', T, 1.5, 0.8); const f = Math.floor(now / 140) % 2; ctx.fillStyle = f ? 'rgba(60,120,255,0.35)' : 'rgba(255,60,60,0.35)'; ctx.beginPath(); ctx.arc(0, 0, T * 0.9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    if (C.t > 1.2) { ctx.fillStyle = Math.floor(now / 160) % 2 ? 'rgba(220,40,40,0.16)' : 'rgba(40,90,230,0.16)'; ctx.fillRect(0, 0, vw, vh); ctx.font = `11px ${FONT}`; const lines = [C.why, C.bail ? `Bail: $${C.bail.toLocaleString('en-US')}` : ''].filter(Boolean), w = Math.max(360, ...lines.map(l => ctx.measureText(l).width + 60)); ctx.fillStyle = 'rgba(20,10,10,0.78)'; ctx.fillRect(vw / 2 - w / 2, 70, w, 44 + lines.length * 22); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.font = `18px ${FONT}`; ctx.fillText('PULLED OVER', vw / 2, 102); ctx.font = `11px ${FONT}`; lines.forEach((l, k) => { ctx.fillStyle = k ? '#f6c453' : '#fff'; ctx.fillText(l, vw / 2, 130 + k * 22); }); }
  }
}

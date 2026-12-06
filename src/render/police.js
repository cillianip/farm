// Build 375: the police station after an arrest, two short scenes drawn straight onto the canvas: the cell (bars, a bench, a
// barred window, you sitting it out while the clock goes round) and the front desk (the duty officer behind the counter, the
// noticeboard, you in front of it; the bail is paid in the panel over it).
import { farmerSprite, PLAYER_H, LOOK_COUNT } from './sprites.js';
const FONT = '"Press Start 2P", monospace';
function box(ctx) { return (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }; }
// a figure, `h` px tall, its feet at (x, y)
function figure(ctx, look, dir, x, y, h, pose = 'idle') { const img = farmerSprite(look, dir, 0, pose), w = h * 16 / PLAYER_H; ctx.imageSmoothingEnabled = false; ctx.drawImage(img, Math.round(x - w / 2), Math.round(y - h), Math.round(w), Math.round(h)); return w; }
function cap(ctx, x, y, w) { const R = box(ctx), u = w / 16; R(x - 5 * u, y, 10 * u, 3 * u, '#1f2f5a'); R(x - 6 * u, y + 3 * u, 12 * u, 1.4 * u, '#14203f'); R(x - u, y + 0.6 * u, 2 * u, 1.6 * u, '#f0c040'); }
function bricks(ctx, x0, y0, w, h, base, line) { const R = box(ctx); R(x0, y0, w, h, base); for (let y = y0; y < y0 + h; y += 18) { R(x0, y, w, 2, line); const off = ((y - y0) / 18) % 2 ? 18 : 0; for (let x = x0 - off; x < x0 + w; x += 36) if (x >= x0) R(x, y, 2, 18, line); } }
function clock(ctx, x, y, r, hours) { ctx.fillStyle = '#f5e6c3'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#3b2314'; ctx.lineWidth = 4; ctx.stroke(); const a = (hours % 12) / 12 * Math.PI * 2 - Math.PI / 2, m = (hours % 1) * Math.PI * 2 - Math.PI / 2; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(m) * r * 0.8, y + Math.sin(m) * r * 0.8); ctx.stroke(); }
function caption(ctx, vw, y, a, b) { ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.font = `16px ${FONT}`; const w = Math.max(ctx.measureText(a).width, b ? ctx.measureText(b).width * 0.7 : 0) / 2 + 24; ctx.fillStyle = 'rgba(20,12,8,0.72)'; ctx.fillRect(vw / 2 - w, y - 30, w * 2, b ? 64 : 44); ctx.fillStyle = '#fff'; ctx.fillText(a, vw / 2, y); if (b) { ctx.font = `11px ${FONT}`; ctx.fillText(b, vw / 2, y + 24); } }
// t: seconds into the scene; hours: the clock on the wall; look: your farmer's look
export function drawCell(ctx, vw, vh, t, hours, look, why, title = 'IN THE CELLS') {   // Build 380: the morning after too
  const R = box(ctx), u = Math.max(3, Math.round(Math.min(vw / 260, vh / 170))), cx = vw / 2, floor = vh * 0.72;
  bricks(ctx, 0, 0, vw, floor, '#6f7580', '#5b606a'); R(0, floor, vw, vh - floor, '#4a4d55'); for (let x = 0; x < vw; x += 48) R(x, floor, 2, vh - floor, '#3f4249');
  const wx = cx + 50 * u, wy = vh * 0.16, ww = 34 * u, wh = 22 * u; R(wx, wy, ww, wh, '#9cc7e8'); R(wx, wy + wh * 0.6, ww, wh * 0.4, '#bcd9ee'); for (let k = 1; k < 5; k++) R(wx + k * ww / 5 - u, wy, 2 * u, wh, '#2a2a30'); R(wx - 2 * u, wy - 2 * u, ww + 4 * u, 2 * u, '#2a2a30'); R(wx - 2 * u, wy + wh, ww + 4 * u, 2 * u, '#2a2a30');
  const bx = cx - 70 * u, by = floor - 14 * u; R(bx + 3 * u, by + 14 * u, 60 * u, 3 * u, 'rgba(0,0,0,0.25)'); R(bx, by, 60 * u, 4 * u, '#8c5a2b'); R(bx, by + 4 * u, 60 * u, 2 * u, '#6b4a2a'); R(bx + 4 * u, by + 6 * u, 3 * u, 8 * u, '#5a3a20'); R(bx + 53 * u, by + 6 * u, 3 * u, 8 * u, '#5a3a20');
  const sway = Math.sin(t * 1.6) > 0.7 ? 'left' : Math.sin(t * 1.6) < -0.85 ? 'right' : 'down'; figure(ctx, look, sway, bx + 30 * u, by + 7 * u, 22 * u);
  const tx = cx - 104 * u; R(tx, floor - 26 * u, 14 * u, 12 * u, '#e9e3d6'); R(tx, floor - 26 * u, 14 * u, 2 * u, '#ffffff'); R(tx + 2 * u, floor - 14 * u, 10 * u, 3 * u, '#d6d0c2'); R(tx - u, floor - 11 * u, 16 * u, 4 * u, '#e9e3d6'); R(tx + u, floor - 7 * u, 12 * u, 7 * u, '#d6d0c2'); R(tx + 4 * u, floor, 6 * u, 2 * u, 'rgba(0,0,0,0.2)');   // the cistern, the bowl, its foot
  clock(ctx, cx - 40 * u, vh * 0.2, 12 * u, hours);
  for (let x = 0; x < vw; x += 16 * u) { R(x + 6 * u, 0, 4 * u, vh, '#2a2a30'); R(x + 6 * u, 0, u, vh, '#4a4a52'); } R(0, vh * 0.1, vw, 4 * u, '#2a2a30'); R(0, vh * 0.86, vw, 4 * u, '#2a2a30');
  caption(ctx, vw, vh - 30, title, why);
}
export function drawDesk(ctx, vw, vh, t, hours, look) {
  const R = box(ctx), u = Math.max(3, Math.round(Math.min(vw / 260, vh / 170))), cx = vw / 2, floor = vh * 0.56;
  R(0, 0, vw, floor, '#c9c2a8'); R(0, floor - 10 * u, vw, 10 * u, '#3f5f8a'); R(0, floor, vw, vh - floor, '#8a8478'); for (let y = floor; y < vh; y += 14 * u) R(0, y, vw, u, '#7a7468'); for (let x = 0; x < vw; x += 14 * u) R(x, floor, u, vh - floor, '#7a7468');
  const nb = cx - 110 * u; R(nb, vh * 0.1, 46 * u, 30 * u, '#8c5a2b'); R(nb + 2 * u, vh * 0.1 + 2 * u, 42 * u, 26 * u, '#d9b98a');
  for (const [i, c] of [['WANTED', '#f5e6c3'], ['LOST CAT', '#ffffff'], ['SLOW DOWN', '#f0d070']].entries()) { const px = nb + 4 * u + i * 14 * u, py = vh * 0.1 + 4 * u + (i % 2) * 4 * u; R(px, py, 12 * u, 15 * u, c[1]); R(px + 5 * u, py - u, 2 * u, 2 * u, '#c94a2e'); ctx.fillStyle = '#3b2314'; ctx.font = `${Math.max(6, u * 2)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(c[0].split(' ')[0], px + 6 * u, py + 6 * u); if (c[0].includes(' ')) ctx.fillText(c[0].split(' ')[1], px + 6 * u, py + 9 * u); }
  clock(ctx, vw * 0.56, vh * 0.17, 10 * u, hours);
  const dx = vw - 46 * u;   // the counter stands to the right, clear of the panel in the middle
  ctx.fillStyle = '#ffffff'; ctx.font = `${u * 3}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('POLICE', dx, floor - 30 * u);
  const ow = figure(ctx, (look + 3) % LOOK_COUNT, 'down', dx + 6 * u, floor + 4 * u, 22 * u); cap(ctx, dx + 6 * u, floor + 4 * u - 22 * u, ow);
  const dy = floor + 2 * u; R(dx - 36 * u, dy, 72 * u, 16 * u, '#8c5a2b'); R(dx - 36 * u, dy, 72 * u, 3 * u, '#b07a3e'); R(dx - 36 * u, dy + 14 * u, 72 * u, 2 * u, '#5a3a20');
  R(dx + 18 * u, dy - 5 * u, 14 * u, 5 * u, '#e9e3d6'); R(dx + 20 * u, dy - 9 * u, 10 * u, 5 * u, '#5c6273'); R(dx - 22 * u, dy - 2 * u, 10 * u, 2 * u, '#f5f0e0'); R(dx - 24 * u, dy - 3 * u, 3 * u, 3 * u, '#d6a020');
  figure(ctx, look, 'up', dx - 4 * u, vh - 6 * u, 26 * u);
}

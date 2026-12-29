// Build 542 (Cillian: the Cup as a cutscene): the winner's enclosure, side on. The three placed horses are led in, yours
// first to the top step, then the second and the third; the steward brings the Cup and hands it over; you hold it up to
// the crowd. Everything in world pixels (CONFIG.scale screen pixels each). drawPodium returns the line to caption
import { CONFIG } from '../config.js';
import { playerSprite, farmerSprite, villagerSprite, horseSprite, cupSprite, PLAYER_H } from './sprites.js';
import { drawText } from './font.js';
import { HORSE_WALK_FRAMES } from '../horses.js';
export const PODIUM_LEN = 15;
export function drawPodium(ctx, vw, vh, t, c, name = 'farmer', look = null) {
  const u = CONFIG.scale * 1.25, W = Math.ceil(vw / u), H = Math.ceil(vh / u);   // Build 543: a touch closer
  const R = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x) * u, Math.round(y) * u, Math.max(1, Math.round(w)) * u, Math.max(1, Math.round(h)) * u); };
  const img = (im, x, y) => ctx.drawImage(im, Math.round(x) * u, Math.round(y) * u, im.width * u, im.height * u);
  const fig = (dir, frame, pose) => look == null ? playerSprite(dir, frame, pose) : farmerSprite(look, dir, frame, pose);
  const ease = (a, b, k) => a + (b - a) * (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
  const gy = Math.round(H * 0.64), sy0 = gy - 44, cheer = t > 8.6 && t < 13.2;   // the lawn's top; the stand's foot
  for (let i = 0; i < 5; i++) R(0, Math.floor(i * sy0 / 5), W, Math.ceil(sy0 / 5) + 1, ['#7fb6e6', '#8fc0ea', '#9fcaee', '#afd4f2', '#bfdef6'][i]);
  R(0, sy0, W, gy - sy0, '#8a8a90'); R(0, sy0, W, 2, '#b8b8c0'); R(0, gy - 4, W, 4, '#5e5e66');   // the stand behind, rows of crowd on it
  for (let r = 0; r < 4; r++) { const ry = sy0 + 5 + r * 7; R(0, ry + 5, W, 2, '#6e6e76'); for (let x = 2; x < W; x += 4) { const h = (x * 7 + r * 13) % 11, col = ['#e8c070', '#d05050', '#5080d0', '#f0f0f0', '#60a860', '#303030', '#e0a0c0', '#c08040'][(x + r * 3) % 8], up = cheer && (x + r + Math.floor(t * 6)) % 3 === 0 ? -1 : 0; R(x, ry + up + (h % 2), 3, 4, col); R(x + 1, ry - 1 + up + (h % 2), 1, 1, '#f1c7a1'); } }
  { const ban = `THE ${c.season.toUpperCase()} CUP`, bw = ban.length * 4 + 14, bx = Math.round(W / 2 - bw / 2), by = sy0 - 15; R(bx - 2, by - 2, bw + 4, 14, '#5a2a1a'); R(bx, by, bw, 10, '#b03030'); R(bx, by, bw, 1, '#e06060'); drawText(ctx, ban, (bx + 7) * u, (by + 2) * u, '#fff0c0', u); }   // the banner
  R(0, gy, W, H - gy, '#6fa552'); R(0, gy, W, 2, '#86b96a'); for (let x = 0; x < W; x += 9) R(x + (x % 3), gy + 10 + (x % 5), 3, 1, '#5e9446');   // the lawn
  R(0, gy - 1, W, 1, '#f4f0e6'); for (let x = 4; x < W; x += 16) R(x, gy - 6, 2, 6, '#f4f0e6');   // the rail
  const px0 = Math.round(W / 2), py = gy + 30, steps = [{ k: 2, x: px0 - 52, h: 10 }, { k: 1, x: px0, h: 16 }, { k: 3, x: px0 + 52, h: 7 }];
  for (const st of steps) { R(st.x - 14, py - st.h, 28, st.h, '#c8c0b0'); R(st.x - 14, py - st.h, 28, 1, '#ece6d8'); R(st.x - 14, py - 1, 28, 1, '#9a9284'); drawText(ctx, String(st.k), (st.x - 2) * u, (py - st.h + 3) * u, '#5a5248', u); }
  const parties = [{ st: steps[1], horse: c.look || 0, you: true, arrive: 1.0 }, c.second ? { st: steps[0], horse: c.second.look || 0, vil: 2, arrive: 2.8, silks: c.second.silks } : null, c.third ? { st: steps[2], horse: c.third.look || 0, vil: 4, arrive: 4.4, silks: c.third.silks } : null].filter(Boolean);
  const walkF = Math.floor(t * 7) % 4, HF = HORSE_WALK_FRAMES[Math.floor(t * 6) % 4], drawn = [];
  for (const P of parties) {
    const k = (t - P.arrive) / 3.2, x = ease(-70, P.st.x - 4, k), walking = k > 0 && k < 1, onStep = k >= 1, holding = P.you && t >= 8.4;
    const hx = x - 24, hy = py - 32, fy = (onStep ? py - P.st.h : py) - PLAYER_H + 2, horseImg = horseSprite(P.horse, walking ? HF : 0, 'mare');   // the horse on the lawn behind the step; the handler climbs it
    drawn.push({ y: hy + 26, draw: () => img(horseImg, hx, hy) });
    const f = P.you ? fig('right', walking ? walkF : 0, holding ? 'wave' : 'idle') : villagerSprite(P.vil, 'right', walking ? walkF : 0);
    drawn.push({ y: py + 1, /* 785: always before the horse: on the top step it hid whoever held the Cup */ draw: () => { img(f, x - 8, fy); if (P.silks) R(x - 5, fy + 7, 6, 4, P.silks); if (holding) img(cupSprite(), x - 6, fy - 13 + Math.round(Math.sin(t * 3))); } });
  }
  { const k = (t - 6.2) / 1.6, sx = ease(px0 + 110, px0 + 22, k), walking = k > 0 && k < 1, sv = villagerSprite(7, 'left', walking ? walkF : 0), fy = py - PLAYER_H + 2;   // the steward, with the Cup until it is handed over
    drawn.push({ y: py + 3, draw: () => { img(sv, sx - 8, fy); if (t < 8.4) { const hk = Math.max(0, Math.min(1, (t - 7.8) / 0.6)); img(cupSprite(), ease(sx - 15, px0 - 10, hk), ease(fy + 6, py - steps[1].h - PLAYER_H - 11, hk)); } } }); }
  drawn.sort((a, b) => a.y - b.y).forEach(d => d.draw());
  if (cheer) for (let i = 0; i < 70; i++) { const sx = (i * 73) % W, sy = ((t - 8.6) * (18 + (i % 7) * 4) + i * 31) % (gy + 20) - 10; if (sy > 0) R(sx + Math.round(Math.sin(t * 4 + i) * 2), sy, 2, 2, ['#f0c040', '#e05050', '#5080e0', '#f4f0e6', '#60c060'][i % 5]); }   // confetti
  if (t < 0.8) { ctx.fillStyle = `rgba(10,8,6,${1 - t / 0.8})`; ctx.fillRect(0, 0, vw, vh); } else if (t > 13.6) { ctx.fillStyle = `rgba(10,8,6,${Math.min(1, (t - 13.6) / 1.2)})`; ctx.fillRect(0, 0, vw, vh); }
  return podiumCaption(t, c, name);
}
export function podiumCaption(t, c, name = 'farmer') {   // the line under the scene, by the moment
  return t < 2.8 ? `Ladies and gentlemen: the ${c.season} Cup. The champion, on ${c.pts} points: ${c.name}, of ${name}'s stable.` : t < 6.2 ? (c.second ? `Second, ${c.second.name} of ${c.second.stable}${c.third ? `; third, ${c.third.name} of ${c.third.stable}` : ''}.` : '') : t < 8.6 ? 'The steward brings the Cup.' : t < 13.6 ? `The ${c.season} Cup is yours.` : '';
}

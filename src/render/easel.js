// Build 768: the picture stand: a wooden easel (two legs apart, a shelf the picture rests on, the back leg behind and a clamp
// on top), and the picture on it, as sharp as the ones under the stall's awning.
import { makeCanvas } from './palette.js';
import { paint, worn, W as PW, H as PH } from '../painters.js';
import { pictureOf, pictureSeed, pictureOpts, parseKey } from '../art.js';
const W = { dark: '#4a2c16', mid: '#6a4220', light: '#8c5a2b', hi: '#b07a3e' };
let big = null, icon = null;
export const EASEL_W = 30, EASEL_H = 36;
/* 30 x 36: the picture's place is 24 x 18 at (3, 6) */
export function easelSprite() {
  if (big) return big; const [c, X] = makeCanvas(EASEL_W, EASEL_H), R = (x, y, w, h, f) => { X.fillStyle = f; X.fillRect(x, y, w, h); };
  R(4, 34, 22, 2, 'rgba(0,0,0,0.22)'); R(14, 4, 2, 28, W.dark);   /* the back leg, in shade */
  for (let y = 1; y < 35; y++) { const k = Math.round((y - 1) * 0.27), a = 12 - k, b = 16 + k; R(a, y, 2, 1, W.light); R(a, y, 1, 1, W.hi); R(b, y, 2, 1, W.mid); R(b + 1, y, 1, 1, W.dark); }
  R(11, 0, 8, 3, W.mid); R(11, 0, 8, 1, W.hi); R(13, 3, 4, 3, W.light); R(13, 5, 4, 1, W.dark);   /* the clamp */
  R(1, 24, 28, 3, W.light); R(1, 24, 28, 1, W.hi); R(1, 26, 28, 1, W.dark); R(6, 30, 18, 1, W.mid);   /* the shelf, and the bar between the legs */
  return big = c;
}
export function easelIcon() {
  if (icon) return icon; const [c, X] = makeCanvas(16, 16), R = (x, y, w, h, f) => { X.fillStyle = f; X.fillRect(x, y, w, h); };
  for (let y = 0; y < 16; y++) { const k = Math.round(y * 0.3); R(7 - k, y, 1, 1, W.light); R(8 + k, y, 1, 1, W.mid); } R(2, 3, 12, 8, W.dark); R(3, 4, 10, 6, '#8fc0dc'); R(3, 8, 10, 2, '#6a9a4a'); R(10, 5, 2, 2, '#f2c440'); R(1, 11, 14, 1, W.hi); R(1, 12, 14, 1, W.dark);
  return icon = c;
}
export function drawEasel(ctx, x, y, u, img) {
  ctx.drawImage(easelSprite(), x, y, EASEL_W * u, EASEL_H * u); if (!img) return;
  const px = x + 3 * u, py = y + 6 * u, w = 24 * u, h = 18 * u, b = Math.max(1, Math.round(u / 2)); ctx.fillStyle = '#3b2314'; ctx.fillRect(px - b, py - b, w + 2 * b, h + 2 * b); ctx.fillStyle = '#b98a2e'; ctx.fillRect(px, py, w, h); ctx.fillStyle = '#e2bb62'; ctx.fillRect(px, py, w, b); ctx.drawImage(img, px + 2 * b, py + 2 * b, w - 4 * b, h - 4 * b);
}

// Build 795: a picture in a pocket: the very one, small, in a gilt frame. The world it belongs to is told once a frame (an icon only gets the item)
let world = null; const minis = new Map(); export const pictureState = s => { world = s; };
export function pictureIcon(it) {
  const id = `${world?.seed}|${it.key}`; if (minis.has(id)) return minis.get(id); const [c, X] = makeCanvas(16, 16), R = (x, y, w, h, f) => { X.fillStyle = f; X.fillRect(x, y, w, h); };
  R(0, 1, 16, 14, '#3b2314'); R(1, 2, 14, 12, '#b98a2e'); R(1, 2, 14, 1, '#e2bb62'); R(1, 2, 1, 12, '#e2bb62'); R(2, 3, 12, 10, '#8fc0dc'); if (!world) return c;
  const q = parseKey(it.key), P = pictureOf(world, it.key), seed = pictureSeed(world, it.key), o = pictureOpts(it.key), d = P.wear ? worn(q.id, seed, P.wear.id, -1, o) : paint(q.id, seed, -1, o), bw = PW / 12, bh = PH / 10;
  for (let y = 0; y < 10; y++) for (let x = 0; x < 12; x++) { const s = [0, 0, 0]; let n = 0; for (let b = Math.floor(y * bh); b < Math.floor((y + 1) * bh); b++) for (let a = Math.floor(x * bw); a < Math.floor((x + 1) * bw); a++) { const i = (b * PW + a) * 3; s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; } R(2 + x, 3 + y, 1, 1, `rgb(${s.map(v => Math.round(v / n)).join(',')})`); }
  minis.set(id, c); if (minis.size > 120) minis.delete(minis.keys().next().value); return c;
}

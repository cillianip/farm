// Build 734: the stock board: a notice board on two posts with a little roof, STOCK painted on its green board, the papers pinned under it.
import { makeCanvas } from './palette.js';
import { drawText } from './font.js';
const mk = (w, h) => { const [c, X] = makeCanvas(w, h); X.imageSmoothingEnabled = false; return [c, X]; };
const RR = X => (x, y, w, h, c) => { X.fillStyle = c; X.fillRect(x, y, w, h); };
const W = { dark: '#4a2c16', mid: '#6a4220', light: '#8c5a2b', hi: '#b07a3e' }, GREEN = { a: '#3e6a4a', b: '#335a3e', hi: '#4e7e5a' }, PAPER = { a: '#f4f0e2', b: '#d4ccb4', ink: '#5a5a56' };
let big = null, icon = null;
/* 26 x 28: the posts into the ground, the board between them, a plank roof over it */
export function stockBoardSprite() {
  if (big) return big; const [c, X] = mk(26, 28), R = RR(X);
  R(3, 26, 6, 2, 'rgba(0,0,0,0.25)'); R(17, 26, 6, 2, 'rgba(0,0,0,0.25)');
  for (const x of [4, 19]) { R(x, 14, 3, 13, W.mid); R(x, 14, 1, 13, W.light); R(x + 2, 14, 1, 13, W.dark); }
  R(1, 4, 24, 14, W.dark); R(2, 5, 22, 12, GREEN.a); R(2, 5, 22, 1, GREEN.hi); R(2, 16, 22, 1, GREEN.b);
  drawText(X, 'STOCK', 4, 6, '#f2e8c8', 1, null);
  for (const [px, tint] of [[4, '#c4302a'], [11, '#2f6ac8'], [18, '#d8a42e']]) { R(px, 12, 5, 4, PAPER.a); R(px, 15, 5, 1, PAPER.b); R(px + 1, 13, 3, 1, PAPER.ink); R(px + 2, 12, 1, 1, tint); }
  R(0, 1, 26, 3, W.light); R(0, 1, 26, 1, W.hi); R(0, 3, 26, 1, W.dark); R(1, 0, 24, 1, W.mid);
  return big = c;
}
/* the same, small, for a pocket or the catalogue */
export function stockBoardIcon() {
  if (icon) return icon; const [c, X] = mk(16, 16), R = RR(X);
  R(3, 10, 2, 6, W.mid); R(11, 10, 2, 6, W.mid); R(1, 3, 14, 9, W.dark); R(2, 4, 12, 7, GREEN.a); R(2, 4, 12, 1, GREEN.hi);
  for (const [px, tint] of [[3, '#c4302a'], [7, '#2f6ac8'], [11, '#d8a42e']]) { R(px, 7, 3, 3, PAPER.a); R(px + 1, 7, 1, 1, tint); R(px, 9, 3, 1, PAPER.b); }
  R(4, 5, 8, 1, '#f2e8c8'); R(0, 1, 16, 2, W.light); R(0, 1, 16, 1, W.hi);
  return icon = c;
}

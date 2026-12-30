// Build 805: the horse cart's pictures: a green tumbrel on two red spoked wheels, from photographs of English farm carts
// (the pictures Cillian saw). Each view has its wheels' spot on the ground (ax, gy); the game mirrors the side view for left.
// The shafts run along the horse when she is in them (cartTack, drawn over her) and rest on the ground when she is not.
import { pixelDrawer, makeCanvas, ownOutline } from './palette.js';
const G = { d: '#24492f', m: '#3a6b43', l: '#5a8f58', hi: '#7fb070' }, R = { d: '#7d2a20', m: '#b3402f', l: '#d9654a' }, WO = { d: '#4a2c16', m: '#7a4e28', l: '#a5713c' }, BR = '#d8c07a', SH = 'rgba(30,20,10,0.25)';
const CR = [['#e0752a', '#f5a04a'], ['#c9423a', '#ea6f5c'], ['#e3b23a', '#f8d978'], ['#6fa544', '#9bcb62']];
const cache = new Map(), made = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const piece = (w, h, f) => { const [c, q] = makeCanvas(w + 2, h + 2), p = pixelDrawer(q); q.translate(1, 1); f(p, q); q.setTransform(1, 0, 0, 1, 0, 0); ownOutline(q, w + 2, h + 2); return c; };
const heap = (P, x0, x1, y, lv) => { const n = x1 - x0, tall = [0, 1.6, 2.8, 4][lv]; for (let x = x0; x <= x1; x++) { const k = (x - x0) / n, top = Math.round(tall * Math.sin(Math.PI * Math.min(1, Math.max(0, k * 0.94 + 0.03)))); for (let j = 0; j <= top; j++) { const c = CR[(Math.floor((x + (j >> 1) * 2) / 3) + (j >> 1) * 2) % 4]; P.px(x, y - j, (x + (j >> 1) * 2) % 3 === 0 && j % 2 ? c[1] : c[0]); } } };
const wheel = f => made('w' + f, () => piece(17, 17, P => {
  for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) { const d = Math.hypot(x - 8, y - 8); if (d <= 8.3 && d > 6.6) P.px(x, y, y < 6 ? R.l : y > 12 ? R.d : R.m); }
  for (let i = 0; i < 8; i++) { const a = f * Math.PI / 16 + i * Math.PI / 4; for (let r = 2; r < 7; r += 0.5) P.px(Math.round(8 + Math.cos(a) * r), Math.round(8 + Math.sin(a) * r), R.m); }
  P.rect(7, 7, 3, 3, WO.d); P.px(8, 8, '#c9b48a'); }));
const edgeWheel = () => made('we', () => piece(3, 16, P => { P.rect(0, 0, 3, 16, R.m); P.rect(0, 0, 1, 16, R.l); P.rect(2, 0, 1, 16, R.d); P.rect(0, 7, 3, 2, WO.d); }));
const boxSide = lv => piece(27, 15, P => { if (lv) heap(P, 3, 23, 5, lv); for (let r = 0; r < 9; r++) { const y = 6 + r, xl = Math.floor(r * 0.45), xr = 26 - Math.floor(r * 0.3); P.rect(xl, y, xr - xl + 1, 1, r === 0 ? G.hi : r === 1 ? G.l : r === 4 || r > 6 ? G.d : G.m); } for (const x of [7, 13, 20]) { P.rect(x, 7, 1, 8, G.d); P.px(x + 1, 7, G.hi); } });
const boxEnd = (lv, tail) => piece(21, 17, P => { if (lv) heap(P, 2, 18, 5, lv); for (let r = 0; r < 11; r++) { const i = Math.floor(r * 0.2); P.rect(i, 6 + r, 21 - i * 2, 1, r === 0 ? G.hi : r === 1 ? G.l : r === 5 || r === 10 ? G.d : G.m); } if (tail) { for (const x of [5, 15]) P.rect(x, 7, 1, 10, G.d); P.rect(9, 11, 3, 1, BR); } });
// view 'side' (facing right), 'up' (its tailboard to you), 'down' (its front to you); level 0–3 of load; f 0–3 the wheel's turn
export const hcartSprite = (view, level = 0, f = 0, hitched = false) => made(`c${view}${level}${view === 'side' ? f : 0}${hitched ? 1 : 0}`, () => {
  if (view === 'side') {
    const gy = 33, [c, q] = makeCanvas(56, 36), P = pixelDrawer(q); P.rect(5, gy - 1, 23, 2, SH);
    if (!hitched) { P.rect(33, gy, 20, 1, SH); q.drawImage(piece(26, 15, P2 => { for (let i = 0; i < 26; i++) { const y = Math.round(i * 0.5); P2.px(i, y, R.l); P2.px(i, y + 1, R.d); } }), 26, gy - 15); }   /* the shafts down on the grass */
    q.drawImage(boxSide(level), 2, gy - 30); q.drawImage(wheel(f), 6, gy - 17); return { c, ax: 15, gy }; }
  const up = view === 'up', gy = up ? 40 : 26, [c, q] = makeCanvas(34, up ? 42 : 48), P = pixelDrawer(q); P.rect(5, gy - 1, 24, 2, SH);
  const shafts = (y, h) => { for (const x of [9, 22]) q.drawImage(piece(1, h, P2 => { P2.rect(0, 0, 1, h, R.l); }), x, y); };
  if (!hitched && up) shafts(gy - 38, 20);
  for (const x of [3, 27]) q.drawImage(edgeWheel(), x, gy - 17); q.drawImage(boxEnd(level, up), 6, gy - 22);
  if (!hitched && !up) { P.rect(11, gy + 18, 14, 1, SH); shafts(gy - 6, 23); }
  return { c, ax: 17, gy }; });
// the shafts, straps and collar on the horse, from her rider's spot (ax, feet)
export const cartTack = view => made('t' + view, () => {
  if (view === 'side') { const [c, q] = makeCanvas(60, 40), P = pixelDrawer(q), feet = 37, o = 28 - 26;   /* x: 26 at the box is 2 here */
    P.rect(o, feet - 14, 30, 1, R.l); P.rect(o, feet - 13, 30, 1, R.d); P.rect(o + 20, feet - 18, 1, 9, WO.d); P.px(o + 20, feet - 14, BR); P.rect(o + 29, feet - 18, 2, 8, WO.d); P.px(o + 29, feet - 18, WO.l); P.px(o + 30, feet - 13, BR); return { c, ax: 54 - 24, feet }; }
  const [c, q] = makeCanvas(34, 30), P = pixelDrawer(q), feet = 26;
  if (view === 'up') { P.rect(8, feet - 15, 1, 19, R.m); P.rect(25, feet - 15, 1, 19, R.d); }
  else { P.rect(8, feet - 21, 1, 11, R.l); P.rect(25, feet - 21, 1, 11, R.d); P.rect(11, feet - 14, 12, 1, WO.d); P.rect(16, feet - 14, 2, 1, BR); }
  return { c, ax: 17, feet }; });
// the barrow going over on its wheel: k 0-3 (0 level), drawn afresh at each lean so its edges stay clean; its wheel on the
// ground at (ax, gy), facing right. TIP_STEP: how far the farmer steps in with it, in pixels, hands still on the handles
export const TIP_LEAN = [0, 0.27, 0.53, 0.8], TIP_STEP = [0, 2, 5, 9];
export const barrowTip = (k, full) => made(`b${k}${full ? 1 : 0}`, () => {
  const W = 34, HH = 34, wx = 20, wy = 27, cs = Math.cos(TIP_LEAN[k]), sn = Math.sin(TIP_LEAN[k]), at = (x, y) => [wx + (x - 16.5) * cs - (y - 11.5) * sn, wy + (x - 16.5) * sn + (y - 11.5) * cs];
  const [c, q] = makeCanvas(W, HH), P = pixelDrawer(q), line = (a, b, col) => { const [x0, y0] = at(...a), [x1, y1] = at(...b), n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 1.5); for (let i = 0; i <= n; i++) P.px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), col); };
  const poly = [[4.6, 2.6], [17.4, 2.6], [14.4, 8.4], [9, 8.4]].map(p => at(...p)), inside = (x, y) => { let r = false; for (let i = 0, j = 3; i < 4; j = i++) { const [ax, ay] = poly[i], [bx, by] = poly[j]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) r = !r; } return r; };
  line([0, 6], [7, 5], '#7a4e28'); line([0, 5], [7, 4], '#a5713c'); line([9.5, 8], [9.5, 10], '#4a5262'); line([13, 8], [16, 11], '#4a5262');
  for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) if (inside(x + 0.01, y + 0.01)) P.px(x, y, '#6f7a8a');
  line([9, 8], [14, 8], '#4a5262'); line([5, 3], [17, 3], '#b4bfcc'); if (full) CR.forEach(([m], i) => line([7 + i * 2.5, 2], [8 + i * 2.5, 1.6 - (i % 2)], m));
  P.rect(wx - 1, wy - 2, 3, 5, '#2a2a2a'); P.rect(wx - 2, wy - 1, 5, 3, '#2a2a2a'); P.rect(wx - 1, wy - 1, 3, 3, '#444'); P.px(wx, wy, '#b4bfcc'); ownOutline(q, W, HH); return { c, ax: wx, gy: wy + 3 }; });
// a crop in the air: a round bit in its own colour, the size of the ones on the heap
export const cropBit = col => made('bit' + col.join(), () => piece(4, 4, P => { const [r, g, b] = col, up = v => Math.min(255, Math.round(v + (255 - v) * 0.4)); P.rect(1, 0, 2, 4, `rgb(${r},${g},${b})`); P.rect(0, 1, 4, 2, `rgb(${r},${g},${b})`); P.px(1, 1, `rgb(${up(r)},${up(g)},${up(b)})`); }));
export const hcartIcon = () => made('icon', () => { const S = hcartSprite('side', 0, 0, false), [c, q] = makeCanvas(56, 36); q.drawImage(S.c, 0, 0); return c; });
export const TIP = { secs: 1.2, up: 0.28, pour: [0.25, 0.75], down: 0.85 };   // shares of the tip: over, the crops across, and back
export const tipTilt = f => f < TIP.up ? Math.min(3, Math.floor(f / TIP.up * 4)) : f < TIP.down ? 3 : Math.max(0, 3 - Math.floor((f - TIP.down) / (1 - TIP.down) * 4));

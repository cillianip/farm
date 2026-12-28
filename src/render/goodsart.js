// Build 773: the tools and toys of the pawnshop, 112 by 84 like the pictures, drawn from photographs of the real things: a steel
// hand plane, a carpenter's brace, a railway lantern, brass scales, a tin racing car, a jointed bear, a rocking horse, a tin engine.
// Lit from the upper left, five tones to a material, one dark line round the whole. Pure: gives RGBA, so it can be tested.
import { goodOf } from '../goods.js';

export const GW = 112, GH = 84;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const R = (...c) => c.map(hex), INK = hex('#2a1a12');
const STEEL = R('#3f444d', '#646b76', '#8d95a0', '#b9c0c8', '#e6eaee'), IRON = R('#1e1d22', '#2f2e36', '#45444e', '#62616d', '#8c8b97'), WOOD = R('#4a2412', '#6e381b', '#934f26', '#b56d38', '#d99a5c'), PALE = R('#8a6232', '#ad8146', '#cda161', '#e4c388', '#f5e0b4'), BRASS = R('#5e3f12', '#8f651d', '#c0912f', '#e3bd55', '#fbeaa2'), RUBBER = R('#17161a', '#242329', '#36353c', '#4d4b54', '#6d6b75');
const PAINT = [R('#5c1414', '#8c1f1b', '#bf3127', '#dd5640', '#f59a7c'), R('#123a26', '#1c5a38', '#2b7d4c', '#4ba26b', '#92d0a0'), R('#152f57', '#204a82', '#2f69ae', '#5590cf', '#a3c8ec')];
const FUR = [R('#7a4a1c', '#a06a2c', '#c58f45', '#deb06a', '#f2d49c'), R('#43281a', '#613c26', '#835437', '#a5744f', '#c99e77'), R('#5e5a58', '#807b77', '#a29d97', '#c1bcb4', '#dfdbd2')];
const HIDE = [R('#4c2312', '#6f3519', '#944b24', '#b56a3a', '#d5946a'), R('#77706a', '#9b948c', '#bdb6ac', '#dad4ca', '#f3efe7'), R('#23201f', '#38332f', '#524a45', '#70665f', '#968b82')];
const CREAM = R('#a08c62', '#c4b083', '#e0cfa3', '#f1e5c4', '#fffaea');
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function board() {
  const d = new Uint8ClampedArray(GW * GH * 4), B = { d };
  const put = (x, y, c, a = 255) => { if (x < 0 || y < 0 || x >= GW || y >= GH) return; const i = (y * GW + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a; };
  const tone = (ramp, v, x, y) => ramp[Math.max(0, Math.min(4, Math.floor(v * 5 + (BAY[(y & 3) * 4 + (x & 3)] / 15 - 0.5) * 0.55)))];
  const each = (x0, y0, x1, y1, f) => { for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(GH - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(GW - 1, Math.ceil(x1)); x++) f(x, y); };
  B.put = put; B.px = (x, y, c) => put(Math.round(x), Math.round(y), typeof c === 'string' ? hex(c) : c);
  // a round thing, turned by `rot`
  B.ell = (cx, cy, rx, ry, ramp, rot = 0, lift = 0) => { const c = Math.cos(rot), s = Math.sin(rot), m = Math.max(rx, ry) + 1; each(cx - m, cy - m, cx + m, cy + m, (x, y) => { const X = x - cx, Y = y - cy, a = (X * c + Y * s) / rx, b = (-X * s + Y * c) / ry, q = a * a + b * b; if (q > 1) return; const nx = X / m, ny = Y / m, z = Math.sqrt(1 - q); put(x, y, tone(ramp, 0.26 + z * 0.42 - nx * 0.34 - ny * 0.42 + lift, x, y)); }); };
  // a flat shape: v is a number, or a function of where
  B.poly = (P, ramp, v = 0.5) => { const xs = P.map(p => p[0]), ys = P.map(p => p[1]); each(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, ay] = P[i], [bx, by] = P[j]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) on = !on; } if (on) put(x, y, tone(ramp, typeof v === 'function' ? v(x, y) : v, x, y)); }); };
  B.rect = (x0, y0, w, h, ramp, v = 0.5) => each(x0, y0, x0 + w - 1, y0 + h - 1, (x, y) => put(x, y, tone(ramp, typeof v === 'function' ? v(x, y) : v, x, y)));
  // a standing drum, and one lying down
  B.drum = (x0, y0, w, h, ramp, shine = 0.3) => B.rect(x0, y0, w, h, ramp, x => { const t = (x - x0 + 0.5) / w; return 0.88 - Math.abs(t - shine) * 1.15; });
  B.pipe = (x0, y0, w, h, ramp, shine = 0.28) => B.rect(x0, y0, w, h, ramp, (x, y) => { const t = (y - y0 + 0.5) / h; return 0.9 - Math.abs(t - shine) * 1.15; });
  // a rod along points, r thick (or [from, to])
  B.rod = (P, r, ramp) => { const [r0, r1] = Array.isArray(r) ? r : [r, r], n = P.length - 1, m = Math.max(r0, r1) + 1, best = new Map(); for (let i = 0; i < n; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], L = (bx - ax) ** 2 + (by - ay) ** 2 || 1; each(Math.min(ax, bx) - m, Math.min(ay, by) - m, Math.max(ax, bx) + m, Math.max(ay, by) + m, (x, y) => { const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)), ox = x - ax - t * (bx - ax), oy = y - ay - t * (by - ay), q = Math.hypot(ox, oy), k = r0 + (r1 - r0) * (i + t) / n; if (q > k) return; const id = y * GW + x, was = best.get(id); if (was && was[0] <= q / k) return; best.set(id, [q / k, 0.6 - (ox * 0.5 + oy * 0.75) / k * 0.42]); }); } for (const [id, [, v]] of best) put(id % GW, Math.floor(id / GW), tone(ramp, v, id % GW, Math.floor(id / GW))); };
  B.line = (P, c) => { const C = typeof c === 'string' ? hex(c) : c; for (let i = 0; i < P.length - 1; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)))); for (let k = 0; k <= n; k++) put(Math.round(ax + (bx - ax) * k / n), Math.round(ay + (by - ay) * k / n), C); } };
  B.has = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && d[(y * GW + x) * 4 + 3] > 0;
  B.ring = () => { const L = []; each(0, 0, GW - 1, GH - 1, (x, y) => { if (!B.has(x, y) && (B.has(x - 1, y) || B.has(x + 1, y) || B.has(x, y - 1) || B.has(x, y + 1))) L.push([x, y]); }); for (const [x, y] of L) put(x, y, INK); };
  return B;
}
const arc = (cx, cy, rx, ry, a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; });
const PI = Math.PI;

const DRAW = {
  plane(B, q, tried) {
    B.poly([[8, 66], [8, 60], [14, 55], [34, 55], [42, 46], [66, 44], [80, 52], [100, 55], [105, 60], [105, 66]], STEEL, (x, y) => 0.72 - (y - 44) / 22 * 0.5 + (x < 40 ? 0.08 : 0)); B.rect(8, 65, 98, 3, STEEL, 0.12);
    B.line([[14, 57], [34, 57]], STEEL[4]); B.line([[43, 48], [65, 46]], STEEL[4]);
    B.rod(arc(88, 40, 10, 20, PI * 0.62, PI * 1.22, 12), [4.6, 4], WOOD); B.rod([[77, 28], [72, 25]], [4, 2.6], WOOD); B.ell(84, 56, 7, 4, WOOD);   // the handle, its horn
    B.poly([[44, 55], [50, 56], [72, 19], [64, 15]], STEEL, (x, y) => 0.86 - (x - 44) / 34 * 0.4 - (y % 9 === 0 ? 0.1 : 0)); B.poly([[50, 52], [56, 53], [70, 29], [63, 26]], IRON, (x, y) => 0.75 - (x - 50) / 26 * 0.4); B.ell(63, 36, 3.4, 3.4, BRASS);   // the blade and its cap
    B.rod([[24, 56], [24, 48]], 3, WOOD); B.ell(24, 42, 8, 7.4, WOOD); B.px(21, 38, WOOD[4]); B.px(22, 38, '#f6d2a0'); B.ell(24, 55, 6, 2.4, BRASS);
    if (q.bad) B.line([[70, 18], [66, 21], [67, 24], [62, 26]], INK);
    if (tried && !q.bad) { B.rod(arc(35, 38, 9, 9, PI * 0.45, PI * 2.1, 26), 1.6, PALE); B.rod(arc(36, 38, 4.6, 4.8, -0.2, PI * 1.5, 16), 1.4, PALE); }
  },
  brace(B, q, tried) {
    const up = tried && !q.bad ? 1 : -1, Y = v => 45 + v * up;
    B.rod([[20, 45], [36, 45], [39, Y(6)], [42, Y(24)], [46, Y(27)], [72, Y(27)], [76, Y(24)], [79, Y(6)], [82, 45], [97, 45]], 2.4, STEEL);
    B.rod([[46, Y(27)], [72, Y(27)]], 5.6, WOOD); for (const x of [46, 72]) B.rod([[x, Y(22)], [x, Y(32)]], 1.3, BRASS); B.line([[50, Y(27) - 3], [66, Y(27) - 3]], WOOD[4]);
    B.ell(100, 45, 5, 14, WOOD); B.ell(97, 45, 2.6, 6, BRASS); B.line([[97, 36], [97, 39]], WOOD[4]);
    B.pipe(22, 38, 13, 14, IRON); for (const x of [25, 28, 31]) B.line([[x, 39], [x, 51]], IRON[0]); B.poly([[14, 41], [22, 38], [22, 52], [14, 49]], IRON, (x, y) => 0.95 - (y - 38) / 14); B.rod([[14, 45], [5, 45]], 1.7, STEEL); B.px(3, 45, STEEL[4]);
    if (q.bad) for (const [x, y] of [[24, 40], [27, 46], [30, 42], [33, 49], [36, 45], [21, 48], [38, Y(4)], [40, Y(14)], [26, 50]]) { B.px(x, y, '#a4501f'); B.px(x + 1, y, '#c46a2c'); }
  },
  lamp(B, q, tried) {
    const glass = PAINT[q.look % 3], lit = tried && !q.bad, cx = 56; B.rod(arc(cx, 28, 25, 26, PI, PI * 2, 30), 1.1, IRON); for (const k of [-1, 1]) B.rod([[cx + k * 25, 28], [cx + k * 20, 38]], 1.5, IRON);
    B.drum(cx - 13, 41, 26, 22, lit ? R('#c43a1a', '#ee7a2c', '#ffb84a', '#ffe07e', '#fff7cf') : glass, 0.32); for (const y of [45, 49, 53, 57, 61]) B.line([[cx - 12, y], [cx + 12, y]], lit ? '#f59a3c' : glass[1]); B.rect(cx - 9, 43, 1, 17, CREAM, 0.7);
    if (lit) { B.ell(cx + 1, 53, 4, 7, R('#ffd24a', '#ffe27a', '#fff0a8', '#fffbe0', '#ffffff')); } else B.rod([[cx + 1, 62], [cx + 1, 55]], 1.2, IRON);
    B.drum(cx - 13, 63, 26, 10, IRON); B.pipe(cx - 19, 71, 38, 4, IRON); B.drum(cx - 12, 15, 24, 16, IRON); B.ell(cx, 15, 12, 6, IRON, 0, 0.05); for (let x = -9; x <= 9; x += 3) for (const y of [21, 25]) B.px(cx + x, y, IRON[0]); B.poly([[cx - 13, 30], [cx + 13, 30], [cx + 23, 39], [cx - 23, 39]], IRON, (x, y) => 0.72 - (x - cx + 23) / 46 * 0.6); B.line([[cx - 22, 39], [cx + 22, 39]], IRON[4]);
    for (const k of [-1, 1]) { B.rod([[cx + k * 20, 40], [cx + k * 20, 56], [cx + k * 15, 66]], 1, IRON); B.rod([[cx + k * 13, 66], [cx + k * 25, 77]], 1.1, IRON); } B.rod([[cx - 20, 52], [cx + 20, 52]], 0.8, IRON); B.rod(arc(cx, 76, 26, 3.4, 0, PI, 20), 1.2, IRON);
    if (q.bad) { B.line([[cx + 11, 42], [cx + 6, 47], [cx + 8, 51], [cx + 3, 56], [cx + 5, 62]], '#f4f0e6'); B.line([[cx + 6, 47], [cx + 1, 48]], '#f4f0e6'); B.line([[cx + 3, 56], [cx - 2, 59]], '#f4f0e6'); }
  },
  scales(B, q, tried) {
    const cx = 56, t = tried && q.bad ? 7 : 0, L = [20, 22 + t], K = [92, 22 - t]; B.ell(cx, 75, 24, 4.6, WOOD); B.drum(cx - 21, 69, 42, 5, WOOD); B.ell(cx, 69, 12, 3.4, BRASS);
    B.drum(cx - 3, 24, 7, 44, BRASS); for (const y of [31, 47, 62]) B.pipe(cx - 5, y, 11, 3, BRASS); B.rod([L, [cx, 21], K], [2.2, 2.2], BRASS); B.ell(cx, 20, 5, 5, BRASS); B.rod([[cx, 14], [cx, 7]], 1.2, BRASS); B.ell(cx, 6, 2.6, 2.6, BRASS);
    for (const [x, y] of [L, K]) { B.ell(x, y, 2.6, 2.6, BRASS); B.line([[x, y + 2], [x - 13, y + 30]], BRASS[1]); B.line([[x, y + 2], [x + 13, y + 30]], BRASS[2]); B.line([[x, y + 2], [x, y + 30]], BRASS[1]); B.poly(arc(x, y + 30, 15, 8.4, 0, PI, 20), BRASS, (X, Y) => 0.86 - (X - x + 15) / 30 * 0.55 - (Y - y - 30) / 9 * 0.25); B.line([[x - 15, y + 30], [x + 15, y + 30]], BRASS[4]); }
  },
  car(B, q) {
    const P = PAINT[q.look % 3], wheel = (x, y, r) => { B.ell(x, y, r, r, RUBBER); B.ell(x, y, r * 0.58, r * 0.58, STEEL, 0, 0.1); for (let a = 0; a < 8; a++) B.line([[x, y], [x + Math.cos(a * PI / 4) * r * 0.5, y + Math.sin(a * PI / 4) * r * 0.5]], STEEL[1]); B.ell(x, y, 1.6, 1.6, BRASS); };
    B.ell(88, 53, 8, 8, RUBBER, 0, -0.15); B.ell(29, 53, 8, 8, RUBBER, 0, -0.15);
    B.poly([[6, 55], [9, 47], [24, 40], [48, 37], [72, 34], [90, 38], [103, 47], [105, 53], [100, 60], [14, 62]], P, (x, y) => 0.95 - (y - 34) / 28 * 0.85); B.poly([[6, 55], [9, 47], [19, 42], [19, 62], [14, 62]], CREAM, (x, y) => 0.95 - (y - 40) / 22 * 0.8); B.line([[24, 42], [48, 39]], P[4]); for (const x of [27, 31, 35, 39]) B.line([[x, 45], [x + 1, 51]], P[0]);
    B.poly([[50, 38], [74, 34], [77, 40], [54, 43]], RUBBER, 0.2); B.ell(65, 34, 7, 6, CREAM); B.ell(65, 27, 6.4, 6.4, PAINT[(q.look + 1) % 3]); B.ell(61.5, 29, 3, 2.8, R('#8a5a3a', '#b57f56', '#d8a57c', '#efc6a0', '#ffe2c4')); B.line([[57, 27], [65, 27]], '#f4ecd8'); B.rod([[53, 34], [56, 40]], 1.1, IRON);
    B.ell(82, 47, 6.8, 6.8, CREAM, 0, 0.2); const n = 2 + q.look % 7, D = { 2: '110001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111' }[n]; for (let i = 0; i < 15; i++) if (D[i] === '1') B.px(81 + i % 3, 45 + Math.floor(i / 3), INK);
    B.rod([[42, 55], [78, 55]], 1.6, STEEL); wheel(91, 62, 10.5); if (!q.bad) wheel(25, 62, 10.5); else { B.rod([[22, 61], [27, 61]], 2.2, STEEL); B.ell(24, 61, 3, 3, IRON); }
  },
  bear(B, q) {
    const F = FUR[q.look % 3], cx = 56, P = CREAM; for (const k of [-1, 1]) { B.ell(cx + k * 16, 13, 7.4, 7.4, F); B.ell(cx + k * 16, 14, 4, 4, F, 0, -0.32); B.ell(cx + k * 23, 47, 6.8, 14, F, -k * 0.42); B.ell(cx + k * 28, 58, 5, 4.6, P); }
    B.ell(cx, 56, 18, 20, F); for (const k of [-1, 1]) { B.ell(cx + k * 19, 69, 13, 8.6, F, k * 0.24); B.ell(cx + k * 28, 72, 6.6, 8, P, -k * 0.2); for (const [a, b] of [[-2, -4], [1, -4.6], [4, -3.6]]) B.line([[cx + k * 28 + a, 72 + b], [cx + k * 28 + a, 72 + b - 2]], F[0]); }
    B.ell(cx, 23, 20, 17, F, 0, 0.04); B.ell(cx, 30, 9.4, 7.4, F, 0, 0.16); B.poly([[cx - 5, 25], [cx + 5, 25], [cx + 1, 30], [cx - 1, 30]], RUBBER, 0.25); B.line([[cx, 30], [cx, 33]], INK); B.line([[cx - 5, 34], [cx - 3, 35], [cx, 33], [cx + 3, 35], [cx + 5, 34]], INK);
    for (const k of [-1, 1]) if (k < 0 || !q.bad) { B.ell(cx + k * 9, 20, 2.8, 2.9, RUBBER); B.px(cx + k * 9 - 1, 19, '#ffffff'); } else { B.line([[cx + 7, 18], [cx + 11, 22]], F[0]); B.line([[cx + 11, 18], [cx + 7, 22]], F[0]); B.line([[cx + 9, 22], [cx + 9, 26]], F[1]); }
    B.line([[cx, 41], [cx, 72]], F[1]); for (let y = 44; y < 72; y += 4) B.line([[cx - 1, y], [cx + 1, y]], F[0]); const C = PAINT[q.look % 3]; B.ell(cx - 7, 41, 7, 4.2, C, 0.3); B.ell(cx + 7, 41, 7, 4.2, C, -0.3); B.ell(cx, 41, 3, 3, C, 0, 0.15);
  },
  horse(B, q) {
    const H = HIDE[q.look % 3], M = q.look % 3 === 1 ? HIDE[0] : HIDE[2], C = PAINT[q.look % 3], W2 = PALE; B.rod(arc(55, 20, 58, 59, PI * 0.2, PI * 0.8, 40), 2, WOOD);   // the far runner
    for (const [x, a] of [[42, -5], [76, 6]]) B.rod([[x, 48], [x + a * 0.4, 59], [x + a, 72]], [4.6, 2.4], H.map(c => c.map(v => v * 0.72))); B.rod(arc(55, 19, 60, 61, PI * 0.18, PI * 0.82, 44), 2.5, W2);
    if (!q.bad) { B.rod([[84, 38], [93, 40], [97, 49], [95, 60]], [4.4, 2.6], M); B.line([[92, 43], [94, 58]], M[4]); }
    B.ell(60, 42, 25, 12.5, H, 0, 0.02); for (const [x, a] of [[38, -8], [80, 8]]) { B.rod([[x, 46], [x + a * 0.35, 59], [x + a, 74]], [6, 2.8], H); B.ell(x + a - 1, 75, 4.4, 2.8, IRON); }
    B.poly([[34, 44], [27, 22], [36, 12], [47, 18], [55, 34]], H, (x, y) => 0.85 - (x - 27) / 30 * 0.45 - (y - 12) / 40 * 0.2); B.ell(27, 17, 11.6, 7, H, -0.42, 0.04); B.ell(18, 21, 5.4, 4.8, H, 0, 0.05); B.poly([[34, 13], [35, 3], [40, 11]], H, 0.7);
    B.rod([[37, 7], [44, 14], [49, 24], [53, 32]], [3.4, 4.6], M); B.line([[41, 9], [47, 18], [51, 28]], M[4]); B.ell(33, 9, 3.4, 4.6, M, 0.5); B.ell(27, 15, 1.7, 1.8, RUBBER); B.px(26, 14, '#ffffff'); B.px(15, 20, INK); B.line([[13, 24], [18, 25]], INK);
    B.line([[21, 14], [22, 25]], C[2]); B.line([[22, 14], [23, 25]], C[3]); B.line([[23, 19], [35, 15]], C[2]); B.line([[22, 24], [36, 30], [52, 32]], C[1]);
    B.poly([[50, 30], [72, 30], [75, 44], [68, 50], [54, 50], [48, 42]], C, (x, y) => 0.92 - (y - 30) / 20 * 0.7); B.ell(61, 31, 12, 4.4, WOOD); B.rod([[61, 50], [61, 57]], 1, BRASS); for (const x of [51, 55, 59, 63, 67, 71]) B.px(x, 46, BRASS[4]);
  },
  train(B, q) {
    const P = PAINT[q.look % 3], T = PAINT[(q.look + 1) % 3], wheel = (x, y, r) => { B.ell(x, y, r, r, PAINT[0]); B.ell(x, y, r * 0.66, r * 0.66, IRON, 0, -0.2); for (let a = 0; a < 6; a++) B.line([[x, y], [x + Math.cos(a * PI / 3) * r * 0.8, y + Math.sin(a * PI / 3) * r * 0.8]], PAINT[0][2]); B.ell(x, y, 2, 2, BRASS); };
    B.rect(4, 76, 104, 2, STEEL, 0.75); for (let x = 7; x < 106; x += 9) B.rect(x, 78, 5, 2, WOOD, 0.4); B.rect(8, 57, 96, 6, IRON, 0.35); B.rect(8, 57, 96, 1, BRASS, 0.7);
    B.pipe(12, 34, 60, 23, P); for (const x of [26, 44, 60]) B.rect(x, 34, 2, 23, BRASS, (a, y) => 0.95 - Math.abs((y - 40) / 23) * 1.1); B.ell(12, 45, 5, 11.6, IRON, 0, 0.1); B.ell(11, 45, 2, 2, BRASS);
    B.drum(66, 18, 32, 40, P, 0.2); B.poly([[62, 20], [66, 14], [98, 14], [102, 20]], IRON, 0.5); B.rect(62, 19, 40, 2, IRON, 0.8); B.rect(72, 25, 10, 12, R('#23384a', '#35556e', '#6b93ab', '#a9cddd', '#e2f4fa'), (x, y) => 0.9 - (x - 72 + y - 25) / 22 * 0.8); B.rect(86, 25, 8, 12, R('#23384a', '#35556e', '#6b93ab', '#a9cddd', '#e2f4fa'), (x, y) => 0.9 - (x - 86 + y - 25) / 20 * 0.8); B.rect(70, 44, 24, 9, T, 0.45); B.rect(72, 46, 20, 1, BRASS, 0.8); B.rect(72, 51, 20, 1, BRASS, 0.8);
    B.drum(40, 26, 11, 9, BRASS); B.ell(45, 26, 5.6, 4.4, BRASS); if (!q.bad) { B.drum(17, 15, 9, 20, IRON); B.poly([[13, 9], [30, 9], [26, 17], [17, 17]], IRON, x => 0.85 - (x - 13) / 17 * 0.6); B.rect(13, 8, 17, 2, BRASS, 0.7); } else { B.ell(21, 35, 5.4, 2, IRON, 0, -0.3); }
    B.rect(3, 56, 6, 9, PAINT[0], 0.55); B.ell(4, 60, 3, 3.4, STEEL); wheel(22, 69, 6.6); wheel(43, 66, 9.6); wheel(65, 66, 9.6); wheel(89, 68, 7.6); B.rod([[43, 68], [65, 68]], 1.7, STEEL); B.rod([[24, 61], [43, 68]], 1.1, STEEL);
  },
};
// the thing alone, on nothing
export function goodCut(key, tried = false) { const q = goodOf(key), B = board(); DRAW[q.id](B, q, tried); B.ring(); return B.d; }
// on the counter's cloth, with its shadow: this is what the offer, the cards and the computer show
export function goodPicture(key, tried = false) {
  const q = goodOf(key), cut = goodCut(key, tried), out = new Uint8ClampedArray(cut.length), cloth = q.K.group === 'tool' ? R('#35563f', '#3d6148', '#456b50') : R('#3f4f6e', '#48597a', '#516385'), lit = tried && q.id === 'lamp' && !q.bad; let foot = 0, x0 = GW, x1 = 0; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (cut[(y * GW + x) * 4 + 3]) { foot = y; if (y > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = (y * GW + x) * 4; if (cut[i + 3]) { for (let k = 0; k < 4; k++) out[i + k] = cut[i + k]; continue; }
    const c = cloth[(x + y) % 4 === 0 ? 2 : (x - y + GH) % 4 === 0 ? 0 : 1], cx = (x0 + x1) / 2 + 4, a = (x - cx) / ((x1 - x0) / 2 + 5), b = (y - foot) / 6, sh = a * a + b * b < 1 ? 0.62 : 1, g = lit ? Math.max(0, 1 - Math.hypot(x - 56, y - 52) / 46) : 0; out[i] = c[0] * sh + g * 120; out[i + 1] = c[1] * sh + g * 80; out[i + 2] = c[2] * sh + g * 10; out[i + 3] = 255; }
  return out;
}

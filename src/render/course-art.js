// Build 807 (Cillian: visual quality; the grass shakes): the racecourse from above, painted once as pixel art and then moved
// as one picture, so nothing in it can shake. From photographs of real courses (Belgrade, Auteuil, Cluny): a pale sand track
// with rake lines round it, white rails with their shadow, grass mown in bands that follow the bend, a pond, a sanded
// schooling ring and brush fences in the middle, trees round the outside, the stand along the home straight.
// Units are the race's own (race.js: LS the straights, RR the bend's radius, LANE a horse's width); S is pixels a unit.
import { drawText, textWidth } from './font.js';
import { topHorseSprite } from './sprites.js';

export const STAND = { x0: -42, x1: 42, gap: 5, rows: 5, row: 2.6 };   // the stand: from the outer rail, in units
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = hash(X, Y), q = hash(X + 1, Y), r = hash(X, Y + 1), s = hash(X + 1, Y + 1); return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b; };
const rgb = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const PAL = {
  firm: { grass: ['#5d9440', '#69a047', '#76ad50', '#87bc5c'], rough: ['#4a7d36', '#568a3c', '#62953f'], sand: ['#a98753', '#bf9d64', '#cfae75', '#dcc08a'], tree: ['#2c5530', '#3a6b37', '#4d8241', '#679b4c'] },
  soft: { grass: ['#4f7f3a', '#588a40', '#649547', '#71a150'], rough: ['#3f6c32', '#497737', '#53813b'], sand: ['#765a38', '#8b6d45', '#9b7d52', '#ab8d60'], tree: ['#274c2d', '#335f34', '#44733c', '#598746'] },
};
// what stands in the middle, set by hand: the pond, the sanded ring, the brush fences, the trees
const POND = [[-20, 5, 11, 6.5], [-11, 8, 8, 4.5], [-27, 8, 6, 4]], RING = [27, -6, 15, 9];
const FENCES = [[4, -24, 9], [-34, -20, 8], [10, 21, 8]], INTREES = [[-36, 2, 3.6], [-33, 14, 2.6], [-3, 14.5, 2.2], [3, -7, 3.2], [7, -3.5, 2.2], [50, 9, 3], [-58, -8, 2.8], [47, -18, 2.4], [-8, -13, 2]];

let cache = [];
export function courseArt(o) {
  const key = [o.S.toFixed(3), o.w, o.h, o.ox, o.oy, o.n, o.soft ? 1 : 0, o.len, o.fill].join(); const hit = cache.find(c => c.key === key); if (hit) return hit.c;
  const c = paintCourse(o); cache.unshift({ key, c }); cache.length = Math.min(cache.length, 2); return c;
}
// o: S pixels a unit; w, h the picture; ox, oy where the oval's middle is in it; n lanes; len the race; ovalAt, LINE_AT; fill the crowd (0 to 100)
function paintCourse({ S, w, h, ox, oy, n, soft, len, ovalAt, LS, RR, LANE, PERIM, LINE_AT, fill = 60 }) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d'), im = ctx.createImageData(w, h), D = im.data, P = PAL[soft ? 'soft' : 'firm'];
  const G = P.grass.map(rgb), RO = P.rough.map(rgb), SA = P.sand.map(rgb), W = ['#fbf8ee', '#d5cfc0'].map(rgb), WAT = ['#3f7f9e', '#4f95b3', '#6fb3c9', '#a9d8e0'].map(rgb), BANK = ['#8a7448', '#a68e58'].map(rgb), PAVE = ['#a39c8e', '#b3ac9d', '#c2bbab'].map(rgb);
  const TW = (n + 0.6) * LANE, OUT = RR + TW, px1 = 1 / S, half = LS / 2, big = S > 3.5, sy0 = OUT + 1.2, sy1 = OUT + STAND.gap + STAND.rows * STAND.row + 3.5;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i - ox + 0.5) / S, y = (j - oy + 0.5) / S, ax = Math.abs(x), d = ax <= half ? Math.abs(y) : Math.hypot(ax - half, y), r = hash(i, j); let col;
    if (d >= RR && d < OUT) {   /* the track: sand, paler where they run by the rail, raked in lines that follow the bend */
      const row = Math.floor((d - RR) * S + 1e-6), at = ax <= half ? x : (x > 0 ? half : -half) + Math.atan2(ax - half, Math.abs(y)) * RR * Math.sign(x), wear = vnoise(at / 9 + 40, d / 2.2) * 0.72 + vnoise(at / 2.1, d * 1.3) * 0.2 + r * 0.1 + (d - RR < TW * 0.45 ? 0.18 : -0.05);
      let k = wear > 0.72 ? 3 : wear > 0.3 ? 2 : 1; if (row % (big ? 5 : 4) === 2 && vnoise(at / 3.5, row * 1.7) > 0.36) k = Math.max(1, k - 1); if (r < 0.012) k = 0; else if (r > 0.985) k = 3;
      if (row < Math.max(2, S * 0.5)) k = Math.max(0, k - 1); if (soft && vnoise(at / 6 + 9, d / 1.6 + 70) * 0.8 + vnoise(at / 1.3, d * 1.6) * 0.15 + r * 0.1 > 0.7) k = 0; col = SA[k];
    } else {
      const inside = d < RR, e = inside ? RR - d : d - OUT, band = Math.floor((e + (vnoise(i / 5, j / 5) - 0.5) * 2 * px1) / 5.6);
      if (e < 1.5) col = RO[r < 0.3 ? 0 : r < 0.8 ? 1 : 2];   /* long grass under the rail */
      else { let k = (band % 2 ? 1 : 2); if (vnoise(x / 11 + 5, y / 11) * 0.75 + vnoise(x / 1.7, y / 1.7) * 0.2 + r * 0.1 > 0.73) k = Math.max(0, k - 1); if (r < 0.03) k = Math.max(0, k - 1); else if (r > 0.975) k = Math.min(3, k + 1); col = G[k]; if (!inside && e > 15) col = RO[vnoise(x / 6, y / 6) > 0.55 ? 1 : 0]; }
      if (inside) { let q = 9; for (const [bx, by, rx, ry] of POND) q = Math.min(q, Math.hypot((x - bx) / rx, (y - by) / ry)); q += (vnoise(x / 2.4, y / 2.4) - 0.5) * 0.16;
        if (q < 0.9) { const sh = y - 5 < -2 && q > 0.62; col = WAT[sh ? 0 : vnoise(x / 3, y * 1.4) > 0.66 ? 2 : 1]; if (vnoise(x / 1.8 + 30, y * 2.2) > 0.86) col = WAT[3]; } else if (q < 1) col = BANK[y > 6 ? 1 : 0]; else if (q < 1.12 && r < 0.5) col = RO[0];
        const [rx, ry, rw, rh] = RING, qx = Math.max(0, Math.abs(x - rx) - rw + 4), qy = Math.max(0, Math.abs(y - ry) - rh + 4), rd = Math.hypot(qx, qy); if (rd < 4) { col = SA[r < 0.05 ? 0 : (Math.round((4 - rd) * S) % (big ? 6 : 4) === 0 || (qx + qy === 0 && Math.round(y * S) % (big ? 6 : 4) === 0)) ? 1 : 2]; if (rd > 4 - 1.4 * px1) col = RO[0]; } }
      if (y > sy0 && y < sy1 + 2 && x > STAND.x0 - 5 && x < STAND.x1 + 5) { const jx = Math.floor((x + 60) / 2.4 + (Math.floor(y / 1.6) % 2) * 0.5), jy = Math.floor(y / 1.6), fx = ((x + 60) / 2.4 + (jy % 2) * 0.5) % 1, fy = (y / 1.6) % 1; col = fx < px1 / 2.4 || fy < px1 / 1.6 ? PAVE[0] : PAVE[hash(jx, jy) > 0.3 ? 1 : 2]; }   /* the paved lawn before the stand */
    }
    { const x2 = x - 2 * px1, y2 = y - 3 * px1, a2 = Math.abs(x2), d2 = a2 <= half ? Math.abs(y2) : Math.hypot(a2 - half, y2); if (Math.abs(d2 - RR) < px1 || Math.abs(d2 - OUT) < px1) col = [col[0] * 0.74, col[1] * 0.72, col[2] * 0.72]; }   /* the rails' shadow: the light is from the top left */
    for (const R of [RR, OUT]) { const q = d - R; if (Math.abs(q) < px1) col = q < 0 ? W[0] : W[1]; }   /* the rails: two pixels, lit and shaded */
    const p = (j * w + i) * 4; D[p] = col[0]; D[p + 1] = col[1]; D[p + 2] = col[2]; D[p + 3] = 255;
  }
  const X = x => Math.round(ox + x * S), Y = y => Math.round(oy + y * S), B = (x, y, a, b, k) => { ctx.fillStyle = k; ctx.fillRect(x, y, a, b); }, k1 = Math.max(1, Math.round(S / 5));
  // a tree from above: its shadow, a knobbly crown in four greens lit from the top left (into the picture's own pixels: quick)
  const TR = P.tree.map(rgb), put = (i, j, q) => { if (i < 0 || j < 0 || i >= w || j >= h) return; const p = (j * w + i) * 4; D[p] = q[0]; D[p + 1] = q[1]; D[p + 2] = q[2]; }, dim = (i, j) => { if (i < 0 || j < 0 || i >= w || j >= h) return; const p = (j * w + i) * 4; D[p] *= 0.7; D[p + 1] *= 0.74; D[p + 2] *= 0.72; };
  const tree = (tx, ty, tr, id) => { const R = tr * S, a = X(tx), b = Y(ty), off = Math.round(R * 0.38), Q = Math.ceil(R * 1.06); if (a < -R * 2 || b < -R * 2 || a > w + R * 2 || b > h + R * 2) return;
    const rim = []; for (let q = 0; q < 64; q++) { const v = q / 64 * 2 * Math.PI - Math.PI; rim.push(R * (0.86 + 0.2 * vnoise(Math.cos(v) * 2.2 + id * 7, Math.sin(v) * 2.2 + id * 3))); } const edge = (i, j) => rim[Math.floor((Math.atan2(j, i) + Math.PI) / (2 * Math.PI) * 64) % 64], cl = Math.max(1.6, R / 4);
    for (let j = -Q; j <= Q; j++) for (let i = -Q; i <= Q; i++) if (Math.hypot(i, j) < edge(i, j)) dim(a + i + off, b + j + off);
    for (let j = -Q; j <= Q; j++) for (let i = -Q; i <= Q; i++) { const m = Math.hypot(i, j), ed = edge(i, j); if (m >= ed) continue; const l = -(i + j) / R * 0.55 + (vnoise(i / cl + id * 5, j / cl + id * 9) - 0.5) * 1.1; let k = l > 0.5 ? 3 : l > 0.05 ? 2 : l > -0.5 ? 1 : 0; if (m > ed - 1.2) k = i + j < 0 ? Math.min(k, 1) : 0; put(a + i, b + j, TR[k]); } };
  INTREES.forEach(([x, y, q], i) => tree(x, y, q, i + 1));
  // the belt round the outside: closer and wider in places, a gap here and there, never in a row
  { const belt = []; for (let q = 0; q < 900 && belt.length < 210; q++) { const x = (hash(q, 101) - 0.5) * 2 * (half + OUT + 40), y = (hash(q, 211) - 0.5) * 2 * (OUT + 40), ax = Math.abs(x), d = ax <= half ? Math.abs(y) : Math.hypot(ax - half, y), e = d - OUT, r = 2 + hash(q, 307) * 2.9; if (e < 9 + r || (y > 0 && ax < STAND.x1 + 9 && y < sy1 + 5 + r)) continue; if (e < 19 && vnoise(x / 13 + 3, y / 13) < 0.42) continue; if (belt.some(t => Math.hypot(t[0] - x, t[1] - y) < (t[2] + r) * 0.72)) continue; belt.push([x, y, r, q]); } belt.sort((a, b) => a[1] - b[1]).forEach(t => tree(...t)); }
  ctx.putImageData(im, 0, 0);
  // the rails' posts, each with its shadow
  for (const lane of [0, (n + 0.6)]) for (let q = 0; q < Math.round(PERIM / 4); q++) { const p = ovalAt(q * PERIM / Math.round(PERIM / 4), lane), a = X(p.x), b = Y(p.y); B(a, b + 1, k1 + 1, k1 + 2, 'rgba(40,28,14,0.35)'); B(a - 1, b - 1, k1 + 1, k1 + 1, '#fffdf6'); B(a - 1, b + k1, k1 + 1, 1, '#8f887a'); }
  // tufts, laid by the dice on the grass: they belong to the picture, so they keep still
  if (big) for (let q = 0; q < w * h / 420; q++) { const i = Math.floor(hash(q, 11) * w), j = Math.floor(hash(q, 29) * h), x = (i - ox) / S, y = (j - oy) / S, ax = Math.abs(x), d = ax <= half ? Math.abs(y) : Math.hypot(ax - half, y); if ((d > RR - 1 && d < OUT + 1) || (y > sy0 - 1 && y < sy1 + 2 && ax < STAND.x1 + 6)) continue; if (d < RR && (POND.some(([bx, by, rx, ry]) => Math.hypot((x - bx) / rx, (y - by) / ry) < 1.15) || (Math.abs(x - RING[0]) < RING[2] + 1 && Math.abs(y - RING[1]) < RING[3] + 1))) continue;
    const dk = P.rough[0], lt = P.grass[3]; if (q % 9 === 0) { const f = ['#f4f0e2', '#f2d25a', '#e8e0f0'][q % 3]; B(i, j, 1, 1, f); B(i + 2, j + 1, 1, 1, f); } else { B(i, j, 1, 2, dk); B(i + 2, j - 1, 1, 3, dk); B(i + 1, j - 1, 1, 1, lt); if (q % 3 === 0) B(i - 2, j + 1, 1, 1, dk); } }
  for (const [fx, fy, fw] of FENCES) { const a = X(fx - fw / 2), b = Y(fy), q = Math.round(fw * S), t = Math.max(2, Math.round(1.6 * S)); B(a + k1, b + t, q, k1 + 1, 'rgba(24,36,20,0.34)'); B(a, b, q, t, P.tree[1]); B(a, b, q, Math.max(1, Math.round(t * 0.3)), P.tree[3]); for (let i = 0; i < q; i += 2) if (hash(i, b) < 0.5) B(a + i, b + Math.floor(hash(i, a) * t), 1, 1, P.tree[hash(i, 3) < 0.5 ? 0 : 2]); B(a - k1, b - 1, k1, t + 2, '#fbf8ee'); B(a + q, b - 1, k1, t + 2, '#fbf8ee'); }
  // the stand: steps of pale concrete, a bench and a row of people on each, stairs, the back wall and the roof's edge
  { const a = X(STAND.x0), b = X(STAND.x1), top = OUT + STAND.gap, rh = STAND.row * S, pal = ['#b8322a', '#2b4f9e', '#4f8f3f', '#e0b03a', '#7a4a8e', '#f1e6d2', '#d9822a', '#3f3a4a', '#5aa0b8', '#c97a8a'], hair = ['#3a2616', '#6b4423', '#1f1a1c', '#b98a4a', '#8d8a86'], stairs = [-22, 0, 22];
    B(a + 2, Y(top + STAND.rows * STAND.row) + 2, b - a, Math.round(4.6 * S), 'rgba(30,24,18,0.32)');
    for (let r = 0; r < STAND.rows; r++) { const t = Y(top + r * STAND.row), q = Y(top + (r + 1) * STAND.row) - t; B(a, t, b - a, q, r % 2 ? '#b9b2a4' : '#c3bcae'); B(a, t, b - a, k1, '#e6e0d2'); B(a, t + q - k1, b - a, k1, '#8d8678'); B(a, t + Math.round(q * 0.62), b - a, Math.max(1, Math.round(q * 0.2)), '#8a6238'); B(a, t + Math.round(q * 0.62), b - a, 1, '#ab8250');
      const step = big ? 1.75 : 1.55; for (let i = 0; i < (STAND.x1 - STAND.x0) / step - 1; i++) { const x = STAND.x0 + 1 + i * step + (hash(i, r + 50) - 0.5) * 0.3; if (stairs.some(s => Math.abs(x - s) < 2) || hash(i * 3 + 1, r + 9) * 100 > fill) continue; const p = X(x), y = t + Math.round(q * 0.3), cl = pal[Math.floor(hash(i, r + 5) * pal.length)], hr = hair[Math.floor(hash(i, r + 77) * hair.length)], pw = Math.max(2, Math.round(1.3 * S)), ph = Math.max(2, Math.round(0.8 * S)); B(p, y + 1, pw, ph, cl); B(p, y + ph, pw, 1, 'rgba(0,0,0,0.25)'); B(p + Math.round(pw * 0.2), y, Math.max(1, Math.round(pw * 0.6)), Math.max(1, Math.round(ph * 0.75)), hash(i, r + 33) < 0.25 ? '#efe2bd' : hr); } }
    for (const s of stairs) { const p = X(s - 1.4), q = Math.round(2.8 * S); for (let y = Y(top); y < Y(top + STAND.rows * STAND.row); y += Math.max(2, Math.round(S * 0.65))) { B(p, y, q, Math.max(2, Math.round(S * 0.65)), '#a8a193'); B(p, y, q, 1, '#dcd6c8'); } B(p - k1, Y(top), k1, Math.round(STAND.rows * rh), '#fbf8ee'); B(p + q, Y(top), k1, Math.round(STAND.rows * rh), '#fbf8ee'); }
    const ry = Y(top + STAND.rows * STAND.row), rq = Math.round(3.4 * S); B(a - k1 * 2, ry, b - a + 4 * k1, rq, '#4c5a68'); B(a - k1 * 2, ry, b - a + 4 * k1, k1, '#8d9cab'); for (let x = a; x < b; x += Math.max(4, Math.round(2.2 * S))) B(x, ry + k1, 1, rq - k1, '#3e4a57'); B(a - k1 * 2, ry + rq - k1, b - a + 4 * k1, k1, '#2f3842');
    for (let q = 0; q < 26; q++) { if (hash(q, 61) * 100 > fill) continue; const x = -40 + hash(q, 71) * 80, y = OUT + 2 + hash(q, 81) * 2, pw = Math.max(2, Math.round(1.3 * S)), ph = Math.max(2, Math.round(0.8 * S)); B(X(x) + 1, Y(y) + 2, pw, ph, 'rgba(30,24,18,0.3)'); B(X(x), Y(y) + 1, pw, ph, pal[Math.floor(hash(q, 91) * pal.length)]); B(X(x) + Math.round(pw * 0.2), Y(y), Math.max(1, Math.round(pw * 0.6)), Math.max(1, Math.round(ph * 0.75)), hair[q % hair.length]); } }   /* and some down at the rail */
  // the start: a white line. The finish: a chequered strip, two posts and the board
  const across = (at, f) => { const L = (n + 0.6) * LANE; for (let q = 0; q < L * S; q++) { const p = ovalAt(at, q / S / LANE); f(X(p.x), Y(p.y), q, p); } };
  { const st = ((LINE_AT - len) % PERIM + PERIM) % PERIM; across(st, (a, b) => B(a, b, k1 + 1, k1 + 1, '#f4f0e6')); }
  across(LINE_AT, (a, b, q) => { const t = Math.max(1, Math.round(S * 0.4)); for (let i = 0; i < 4; i++) B(a + (i - 2) * t, b, t, 1, (Math.floor(q / t) + i) % 2 ? '#2b2420' : '#f4f0e6'); });
  const f = 1, sign = (x, y, t, bg, fg, rim) => { const tw = textWidth(t, f), a = X(x) - Math.round(tw / 2) - 3, b = Y(y) - 4; B(a + 2, b + 2, tw + 6, 10, 'rgba(30,24,18,0.3)'); B(a, b, tw + 6, 10, rim); B(a + 1, b + 1, tw + 4, 8, bg); drawText(ctx, t, X(x) - Math.round(tw / 2), b + 3, fg, f, null); return [a, b, tw + 6, 10]; };
  const L0 = ovalAt(LINE_AT, n + 1.7), laid = [sign(L0.x, L0.y, 'FINISH', '#b8322a', '#fff4e0', '#5e1812')];
  if (big) for (let d = 50; d < len; d += 50) { const p = ovalAt(LINE_AT - d, d % 100 ? n + 1.7 : n + 1.7), a = X(p.x), b = Y(p.y); if (laid.some(q => Math.abs(q[0] - a) < 34 && Math.abs(q[1] - b) < 14)) continue; laid.push(sign(p.x, p.y, String(d), '#fbf8ee', '#2b2420', '#7a4a22')); }   /* the lengths to go */
  return c;
}
// a horse from above, turned to the way she runs on the picture's own pixels (never a tilted square), with a dark edge
const turned = new Map(), STEPS = 48;
export function runningHorse(look, frame, silks, ang, small = false) {
  const q = ((Math.round(ang / (2 * Math.PI) * STEPS) % STEPS) + STEPS) % STEPS, key = `${look}:${frame}:${silks}:${q}:${small ? 1 : 0}`; let c = turned.get(key); if (c) return c;
  const src = topHorseSprite(look, frame, silks), sw = src.width, sh = src.height, sd = src.getContext('2d').getImageData(0, 0, sw, sh).data, k = small ? 0.5 : 1, N = Math.ceil(Math.hypot(sw, sh) * k) + 4; c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), D = im.data, a = q / STEPS * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a), on = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const seen = new Map(); let best = null, bn = 0, none = 0; for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) { const X = (i + (u + 0.5) / 3 - N / 2) / k, Y = (j + (v + 0.5) / 3 - N / 2) / k, sx = Math.floor(X * ca + Y * sa + sw / 2), sy = Math.floor(-X * sa + Y * ca + sh / 2); if (sx < 0 || sy < 0 || sx >= sw || sy >= sh || sd[(sy * sw + sx) * 4 + 3] < 200) { none++; continue; } const p = (sy * sw + sx) * 4, id = (sd[p] << 16) | (sd[p + 1] << 8) | sd[p + 2], m = (seen.get(id) || 0) + 1; seen.set(id, m); if (m > bn) { bn = m; best = id; } }
    if (best == null || none > 5) continue; const p = (j * N + i) * 4; D[p] = best >> 16; D[p + 1] = (best >> 8) & 255; D[p + 2] = best & 255; D[p + 3] = 255; on[j * N + i] = 1; }
  if (!small) for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const t = j * N + i; if (on[t] || !(on[t - 1] || on[t + 1] || on[t - N] || on[t + N])) continue; D[t * 4] = 38; D[t * 4 + 1] = 24; D[t * 4 + 2] = 16; D[t * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); const sh2 = document.createElement('canvas'); sh2.width = sh2.height = N; const y = sh2.getContext('2d'); y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = 'rgba(40,24,10,0.38)'; y.fillRect(0, 0, N, N); c.shade = sh2;
  if (turned.size > 1500) turned.clear(); turned.set(key, c); return c;
}

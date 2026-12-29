// Build 791: paths and lamps for the farm, looks only. A path tile knows its neighbours (mask: 1 up, 2 right, 4 down, 8 left), so runs join and only the outside has an edge.
import { cachedSprite as sprite } from './sprites.js';
const H = (x, y, s = 0) => { let n = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const open = (m, x, y) => Math.min(m & 1 ? 99 : y, m & 2 ? 99 : 15 - x, m & 4 ? 99 : 15 - y, m & 8 ? 99 : x);
const corner = (m, x, y, r) => { for (const [a, b, cx, cy, sx, sy] of [[1, 8, r, r, -1, -1], [1, 2, 15 - r, r, 1, -1], [4, 8, r, 15 - r, -1, 1], [4, 2, 15 - r, 15 - r, 1, 1]]) if (!(m & a) && !(m & b) && (x - cx) * sx > 0 && (y - cy) * sy > 0 && Math.hypot(x - cx, y - cy) > r + 0.3) return true; return false; };
const flags = (() => { const N = 8, S = 8, c = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) c.push({ x: i * S + 1.5 + H(i, j, 3) * 5 + (j & 1) * 3, y: j * S + 1.5 + H(i, j, 4) * 5, k: Math.floor(H(i, j, 5) * 5) }); return (x, y) => { let a = 1e9, b = 1e9, q = null; for (const p of c) { let dx = Math.abs(p.x - x), dy = Math.abs(p.y - y); dx = Math.min(dx, 64 - dx); dy = Math.min(dy, 64 - dy); const d = Math.hypot(dx * 0.85, dy * 1.1); if (d < a) { b = a; a = d; q = p; } else if (d < b) b = d; } return b - a < 1.05 ? null : q; }; })();
export function pathTile(kind, mask, X, Y) {
  const vx = X & 3, vy = Y & 3;
  return sprite(`path${kind}${mask}.${vx}.${vy}`, 16, 16, P => {
    const wx = vx * 16, wy = vy * 16;
    if (kind === 'gravel') {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const e = open(mask, x, y), rag = H(wx + (e === y || e === 15 - y ? x : 99), wy + (e === x || e === 15 - x ? y : 99), 1); if (e < 1 + (rag < 0.45 ? 1 : 0) || corner(mask, x, y, 4)) continue;
        const h = H(wx + x, wy + y), big = H((wx + x) >> 1, (wy + y) >> 1, 2); P.px(x, y, e <= 2 ? (h < 0.5 ? '#8f8064' : '#9d8e70') : h < 0.1 ? '#8c7f68' : big < 0.1 ? '#a09a90' : h > 0.88 ? '#d3c7aa' : h > 0.6 ? '#b9ab8c' : '#b0a283'); }
    } else if (kind === 'brick') {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const e = open(mask, x, y), bx = x >> 3, by = y >> 3, lx = x & 7, ly = y & 7, flat = (bx + by) & 1, u = flat ? lx : ly, v = (flat ? ly : lx) & 3, id = H(vx * 2 + bx, vy * 2 + by, (flat ? ly : lx) >> 2), C = [['#9c543f', '#b06850', '#834331'], ['#93503e', '#a7634e', '#7a4032'], ['#a65f48', '#b9745a', '#8c4d39'], ['#8f5a49', '#a36e5b', '#774a3c']][Math.floor(id * 4)];
        if (e === 0) { P.px(x, y, '#5a3a30'); continue; } if (e === 1 || e === 2) { const along = !(mask & 1) && y === e || !(mask & 4) && 15 - y === e ? x : y; P.px(x, y, (along & 7) === 7 ? '#5f3329' : e === 1 ? '#8f463a' : '#7c3b30'); continue; }
        P.px(x, y, v === 3 || u === 7 ? '#6e4a3a' : v === 0 ? C[1] : u === 6 ? C[2] : H(wx + x, wy + y, 7) < 0.07 ? C[2] : C[0]); }
    } else if (kind === 'flag') {
      const G = [['#9a9a92', '#b4b4ab', '#7d7d77'], ['#8f9290', '#a9acaa', '#737674'], ['#a39c8e', '#bcb5a6', '#857e72'], ['#92958c', '#acafa5', '#767970'], ['#9b9490', '#b5aeaa', '#7e7774']];
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const e = open(mask, x, y); if (corner(mask, x, y, 3)) continue; const at = (a, b) => open(mask, Math.max(0, Math.min(15, a)), Math.max(0, Math.min(15, b))) < 1 && (a === x ? 1 : 1) && (e < 1) ? null : flags((wx + a + 64) % 64, (wy + b + 64) % 64), q = e < 1 ? null : at(x, y);
        if (!q) { if (e < 1) { if (H(wx + x, wy + y, 9) < 0.5) P.px(x, y, '#5c7f43'); } else P.px(x, y, H(wx + x, wy + y, 8) < 0.3 ? '#6d8f4c' : '#567540'); continue; }
        const c = G[q.k], up = flags((wx + x) % 64, (wy + y + 63) % 64) !== q || open(mask, x, Math.max(0, y - 1)) < 1, dn = flags((wx + x) % 64, (wy + y + 1) % 64) !== q || open(mask, x, Math.min(15, y + 1)) < 1; P.px(x, y, up ? c[1] : dn ? c[2] : H(wx + x, wy + y, 6) < 0.05 ? c[2] : c[0]); }
    } else if (kind === 'step') {
      const L = [[[7.5, 7.5, 6, 4.6]], [[6, 6, 5, 4], [12, 12.5, 2.6, 2]], [[9, 8, 5.6, 4.4]], [[8, 9, 6, 4.2], [3, 3, 2, 1.6]]][(X * 3 + Y * 5) & 3];
      for (const [cx, cy, rx, ry] of L) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const w = 1 + 0.16 * Math.sin(Math.atan2(y - cy, x - cx) * 3 + vx + vy * 2), d = (px, py) => Math.hypot((px - cx) / (rx * w), (py - cy) / (ry * w)); if (d(x, y) <= 1) P.px(x, y, d(x, y - 1) > 1 || d(x - 1, y) > 1 && y < cy ? '#bdbab0' : d(x, y + 1) > 1 ? '#77756d' : H(wx + x, wy + y, 6) < 0.1 ? '#8b897f' : '#a19e94'); else if (d(x, y - 1) <= 1) P.px(x, y, 'rgba(30,40,15,0.35)'); }
    } else if (kind === 'board') {
      const across = !!(mask & 10) && !(mask & 5), C = [['#94724c', '#ab8860', '#79593a'], ['#876743', '#9d7b55', '#6e5033'], ['#9f7c55', '#b69269', '#826141'], ['#8c7052', '#a28667', '#71583d']];
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const run = across ? x : y, side = across ? y : x, n = run >> 2, r = run & 3, eA = across ? (mask & 1 ? 99 : y) : (mask & 8 ? 99 : x), eB = across ? (mask & 4 ? 99 : 15 - y) : (mask & 2 ? 99 : 15 - x), e = Math.min(eA, eB), jag = H(across ? wx + (x >> 2) : wy + (y >> 2), 11) < 0.35 ? 1 : 0; if (e < jag) continue; const c = C[Math.floor(H((across ? vx : vy) * 4 + n, across ? vy : vx, 12) * 4)];
        P.px(x, y, r === 3 ? '#4b3421' : e === jag ? c[2] : (e === jag + 2 && r === 1) ? '#4b3421' : r === 0 ? c[1] : H(wx + (across ? x : x >> 2), wy + (across ? y >> 2 : y), 13) < 0.16 ? c[2] : c[0]); }
    }
  });
}
// lamps: [sprite, where its light is above the tile's foot, how wide it throws]
export const LAMPS = { post: { h: 31, light: [11.5, 14], r: 42 }, iron: { h: 41, light: [8, 34], r: 56 }, ground: { h: 15, light: [8, 7], r: 26 }, string: { h: 31, light: [8, 27], r: 20 } };
export function lampSprite(kind, lit) {
  const L = LAMPS[kind], glass = lit ? '#ffd873' : '#b9c4b8', core = lit ? '#fff6cf' : '#dfe8dc', gl = lit ? '#f2a93a' : '#8d9a90';
  return sprite(`lamp${kind}${lit ? 1 : 0}`, 16, L.h, P => {
    const y0 = L.h - 1, lantern = (x, y) => { P.rect(x + 1, y, 3, 1, '#3a3d46'); P.rect(x, y + 1, 5, 1, '#555a66'); P.rect(x, y + 2, 5, 5, glass); P.rect(x + 2, y + 3, 1, 3, core); P.px(x + 1, y + 6, gl); P.px(x + 3, y + 6, gl); P.rect(x, y + 2, 1, 5, '#3f434d'); P.rect(x + 4, y + 2, 1, 5, '#2c2f37'); P.rect(x, y + 7, 5, 1, '#555a66'); P.rect(x + 1, y + 8, 3, 1, '#2c2f37'); };
    if (kind === 'post') { P.rect(4, 2, 3, y0 - 2, '#7d5530'); P.rect(4, 2, 1, y0 - 2, '#a4764a'); P.rect(6, 2, 1, y0 - 2, '#5a3a1e'); P.rect(3, 1, 5, 1, '#8c6238'); P.rect(7, 5, 7, 2, '#7d5530'); P.rect(7, 5, 7, 1, '#a4764a'); P.px(7, 9, '#5a3a1e'); P.px(8, 8, '#5a3a1e'); P.px(9, 7, '#5a3a1e'); P.rect(11, 7, 1, 4, '#3a3d46'); lantern(9, 11); P.px(3, y0 - 1, '#5e8a45'); P.px(7, y0 - 1, '#5e8a45'); }
    if (kind === 'iron') { const a = '#2d3138', b = '#4d535e', c = '#1c1f25'; P.rect(7, 13, 2, y0 - 16, a); P.rect(7, 13, 1, y0 - 16, b); P.rect(6, 17, 4, 1, b); P.rect(5, y0 - 3, 6, 1, b); P.rect(6, y0 - 8, 4, 5, a); P.rect(6, y0 - 8, 1, 5, b); P.rect(4, y0 - 2, 8, 2, a); P.rect(4, y0 - 2, 8, 1, b);
      P.rect(7, 0, 2, 1, b); P.rect(6, 1, 4, 1, a); P.rect(5, 2, 6, 1, b); P.rect(4, 3, 8, 1, a); P.rect(4, 4, 8, 6, glass); P.rect(7, 5, 2, 4, core); P.rect(5, 9, 6, 1, gl); P.rect(4, 4, 1, 4, a); P.rect(11, 4, 1, 4, c); P.rect(4, 8, 1, 2, 'rgba(0,0,0,0)'); P.rect(5, 10, 6, 1, a); P.rect(6, 11, 4, 1, b); P.rect(7, 12, 2, 1, a); }
    if (kind === 'ground') { P.rect(6, 1, 4, 1, '#555a66'); P.px(5, 2, '#555a66'); P.px(10, 2, '#555a66'); P.px(5, 3, '#3a3d46'); P.px(10, 3, '#3a3d46'); P.rect(6, 3, 4, 1, '#8a3a2c'); P.rect(5, 4, 6, 1, '#b04a38'); P.rect(5, 5, 6, 6, glass); P.rect(7, 6, 2, 4, core); P.rect(6, 9, 4, 1, gl); P.rect(5, 5, 1, 6, '#8a3a2c'); P.rect(10, 5, 1, 6, '#6e2c20'); P.rect(4, 11, 8, 2, '#a04434'); P.rect(4, 11, 8, 1, '#c25a46'); }
    if (kind === 'string') { P.rect(7, 2, 2, y0 - 2, '#7d5530'); P.rect(7, 2, 1, y0 - 2, '#a4764a'); P.rect(6, 1, 4, 1, '#8c6238'); P.rect(6, 3, 4, 1, '#3a3d46'); }
  }, 'own');
}
// a string of bulbs from one post's top to the next, hanging in a curve; returns where the bulbs are
export function drawString(ctx, x0, y0, x1, y1, u, lit) {
  const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / u), sag = Math.min(9, n * 0.12), out = [], every = 6; for (let i = 0; i <= n; i++) { const k = i / n, x = Math.round((x0 + (x1 - x0) * k) / u) * u, y = Math.round((y0 + (y1 - y0) * k) / u + sag * 4 * k * (1 - k)) * u; ctx.fillStyle = '#2b2620'; ctx.fillRect(x, y, u, u); if (i % every === 3 && i > 1 && i < n - 1) out.push([x, y + u]); }
  for (const [x, y] of out) { ctx.fillStyle = '#2b2620'; ctx.fillRect(x, y, u, u); ctx.fillStyle = lit ? '#ffcf5a' : '#d9d2b4'; ctx.fillRect(x - (u >> 1), y + u, 2 * u, 2 * u); ctx.fillStyle = lit ? '#fff6cf' : '#f3efdc'; ctx.fillRect(x - (u >> 1), y + u, u, u); } return out;
}
export const LAMP_HEADS = { post: [9, 11, 5, 9], iron: [4, 0, 8, 11], ground: [5, 1, 6, 10] };   // the glass, drawn again over the night so it shines
export const LAMP_REACH = 6;   // string posts in line, this near, hold a string of bulbs between them
export function strings(posts) { const out = [], at = new Set(posts.map(p => p.x + ',' + p.y)); for (const p of posts) for (const [dx, dy] of [[1, 0], [0, 1]]) for (let i = 1; i <= LAMP_REACH; i++) if (at.has((p.x + dx * i) + ',' + (p.y + dy * i))) { out.push([p.x, p.y, p.x + dx * i, p.y + dy * i]); break; } return out; }
export const decoIcon = it => it.kind === 'path' ? pathTile(it.path, it.path === 'step' ? 0 : it.path === 'board' ? 10 : 15, 0, 0) : lampSprite(it.lamp, true);

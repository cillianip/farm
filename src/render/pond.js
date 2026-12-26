// Build 717: the pond's tiles, drawn from the neighbour mask so every corner meets cleanly (the prototype's per-pixel rim, done a
// tile at a time). A pond tile is the lined hole: a stone lip three pixels wide on each side that meets land, lit on the top and
// left; on a side whose far edge is land (north) the wall's face shows below the lip; the floor flagged in stone, dry until water
// comes in build two. A pegged-out tile is grass with string along its outer edges and a peg at each outer corner.
import { pixelDrawer, makeCanvas } from './palette.js';

const cache = new Map();
function sprite(key, w, h, draw) { if (cache.has(key)) return cache.get(key); const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); cache.set(key, c); return c; }
const LIP = '#a49c8e', LIP_HI = '#bcb5a8', LIP_LO = '#7c7568', JOINT = '#8e8678', FACE = '#5e584f', FACE_HI = '#6c665c', MORTAR = '#4a453e', FLOOR = '#8a857b', FLOOR_LO = '#7a756c', FLAG = '#948f85', SHADE = '#6f6a61';
// mask: 1 N, 2 E, 4 S, 8 W are pond; 16 NE, 32 SE, 64 SW, 128 NW are pond (diagonals)
// Build 718: water. wet = null (dry) or { c: clarity in steps of 5, f: fill 1..4 }; murky olive-brown to clear blue-green, shallow water shows the floor
export const waterCol = c => { const t = Math.max(0, Math.min(100, c)) / 100; return [52 + (188 - 52) * t, 0.34 + 0.12 * t, 0.3 + 0.16 * t]; };
const hsl = (h, s2, l) => `hsl(${Math.round(h)},${Math.round(s2 * 100)}%,${Math.round(Math.max(0, Math.min(1, l)) * 100)}%)`;
export function pondTile(mask, v = 0, wet = null) {
  return sprite(`pond${mask}:${v & 3}:${wet ? wet.c + '/' + wet.f : 'dry'}`, 16, 16, (P, ctx) => {
    const N = mask & 1, E = mask & 2, S = mask & 4, W = mask & 8, NE = mask & 16, SE = mask & 32, SW = mask & 64, NW = mask & 128;
    P.rect(0, 0, 16, 16, FLOOR);
    for (let y = 0; y < 16; y += 8) for (let x = 0; x < 16; x += 1) if ((x + (y ? 4 : 0) + v * 3) % 8 === 0) P.rect(x, y, 1, 8, FLOOR_LO);   /* the flags' joints */
    for (let y = 7; y < 16; y += 8) P.rect(0, y, 16, 1, FLOOR_LO);
    P.px((v * 5 + 3) % 14 + 1, (v * 7 + 4) % 13 + 2, FLAG); P.px((v * 3 + 9) % 14 + 1, (v * 5 + 10) % 13 + 2, FLAG);
    if (!W) P.rect(3, 0, 1, 16, SHADE);                                           /* the west wall's shade on the floor */
    if (wet) { const [h, sa, l] = waterCol(wet.c), a = wet.f >= 4 ? 1 : 0.72 + wet.f * 0.06; ctx.globalAlpha = a; P.rect(0, 0, 16, 16, hsl(h, sa, l)); ctx.globalAlpha = 1;   /* the water over the floor: shallow, the floor shows through */
      if (!W) P.rect(3, 0, 2, 16, hsl(h, sa, l - 0.05)); P.rect((v * 5 + 2) % 11 + 1, (v * 7 + 5) % 9 + 4, 3, 1, hsl(h, sa, l - 0.03)); P.rect((v * 3 + 8) % 11 + 1, (v * 5 + 11) % 9 + 5, 4, 1, hsl(h, sa, l + 0.03));   /* the west wall's shade, faint ripples */
      if (!N) { P.rect(0, 8, 16, 1, hsl(h, sa, l - 0.1)); P.rect(0, 9, 16, 2, hsl(h, sa, l - 0.05)); }   /* the far wall's shade on the water */
      if (!S) P.rect(0, 12, 16, 1, hsl(h, sa * 0.8, l + 0.1)); }   /* a thin bright line where the water meets the near lip */
    if (!N) { for (let r = 0; r < 5; r++) { P.rect(0, 3 + r, 16, 1, r === 0 ? FACE_HI : FACE); } P.rect(0, 5, 16, 1, MORTAR); for (let x = v % 3; x < 16; x += 6) { P.rect(x, 3, 1, 2, MORTAR); P.rect(x + 3, 6, 1, 2, MORTAR); } if (!wet) { P.rect(0, 8, 16, 1, SHADE); P.rect(0, 9, 16, 1, FLOOR_LO); } }   /* the far wall's face, its shade below */
    const lipH = (y, lit, outer) => { P.rect(0, y, 16, 3, LIP); P.rect(0, outer, 16, 1, lit ? LIP_HI : LIP_LO); for (let x = (v * 2) % 7; x < 16; x += 7) P.rect(x, y, 1, 3, JOINT); };
    const lipV = (x, lit, outer) => { P.rect(x, 0, 3, 16, LIP); P.rect(outer, 0, 1, 16, lit ? LIP_HI : LIP_LO); for (let y = (v * 3) % 7; y < 16; y += 7) P.rect(x, y, 3, 1, JOINT); };
    if (!N) lipH(0, true, 0); if (!S) lipH(13, false, 15); if (!W) lipV(0, true, 0); if (!E) lipV(13, false, 15);
    if (!N && !W) { P.rect(0, 0, 3, 3, LIP); P.rect(0, 0, 3, 1, LIP_HI); P.rect(0, 0, 1, 3, LIP_HI); }
    if (!N && !E) { P.rect(13, 0, 3, 3, LIP); P.rect(13, 0, 3, 1, LIP_HI); P.rect(15, 1, 1, 2, LIP_LO); }
    if (!S && !W) { P.rect(0, 13, 3, 3, LIP); P.rect(0, 13, 1, 2, LIP_HI); P.rect(0, 15, 3, 1, LIP_LO); }
    if (!S && !E) { P.rect(13, 13, 3, 3, LIP); P.rect(13, 15, 3, 1, LIP_LO); P.rect(15, 13, 1, 3, LIP_LO); }
    /* inside corners: the land's corner reaches in, so its lip does too, and the far wall's face under it */
    if (N && W && !NW) { P.rect(0, 0, 3, 3, LIP); P.rect(0, 2, 3, 1, LIP_LO); P.rect(2, 0, 1, 3, LIP_LO); P.rect(0, 3, 3, 5, FACE); P.rect(0, 5, 3, 1, MORTAR); P.rect(0, 8, 3, 1, SHADE); }
    if (N && E && !NE) { P.rect(13, 0, 3, 3, LIP); P.rect(13, 2, 3, 1, LIP_LO); P.rect(13, 0, 1, 3, LIP_HI); P.rect(13, 3, 3, 5, FACE); P.rect(13, 5, 3, 1, MORTAR); P.rect(13, 8, 3, 1, SHADE); }
    if (S && W && !SW) { P.rect(0, 13, 3, 3, LIP); P.rect(0, 13, 3, 1, LIP_HI); P.rect(2, 13, 1, 3, LIP_LO); }
    if (S && E && !SE) { P.rect(13, 13, 3, 3, LIP); P.rect(13, 13, 3, 1, LIP_HI); P.rect(13, 13, 1, 3, LIP_HI); }
  });
}
// a pegged-out tile, over the grass: string where the next tile is not pegged, a peg at each outer corner. mask: 1 N, 2 E, 4 S, 8 W pegged too
export function pondPegs(mask) {
  return sprite(`pegs${mask}`, 16, 16, P => {
    const N = mask & 1, E = mask & 2, S = mask & 4, W = mask & 8, STR = '#f2ead0', PEG = '#8c5a2b', PEG_HI = '#b07a3e', CUT = 'rgba(70,50,30,0.22)';
    for (let k = 0; k < 4; k++) P.rect(2 + k * 4, 3 + (k % 2) * 6, 2, 1, CUT);   /* the turf scored where the spade will go */
    if (!N) P.rect(0, 1, 16, 1, STR); if (!S) P.rect(0, 14, 16, 1, STR); if (!W) P.rect(1, 0, 1, 16, STR); if (!E) P.rect(14, 0, 1, 16, STR);
    const peg = (x, y) => { P.rect(x, y - 2, 2, 4, PEG); P.px(x, y - 2, PEG_HI); P.px(x, y - 1, PEG_HI); };
    if (!N && !W) peg(0, 2); if (!N && !E) peg(14, 2); if (!S && !W) peg(0, 15); if (!S && !E) peg(14, 15);
  });
}

// Build 718: an inlet: the pipe's end widened into a collar and a spout over the lip, toward the pond (dir: where the pond is from the pipe)
export function inletSpout(dir) {
  return sprite(`spout${dir}`, 16, 16, P => {
    const E = '#5c6273', B = '#8b93a6', L = '#c2c8d6';
    if (dir === 'E' || dir === 'W') { const x = dir === 'E' ? 10 : 0; P.rect(x, 4, 6, 9, E); P.rect(x + 1, 5, 4, 7, B); P.rect(x + 1, 5, 4, 1, L); P.rect(dir === 'E' ? 7 : 6, 5, 3, 7, E); P.rect(dir === 'E' ? 8 : 7, 6, 1, 5, B); }
    else { const y = dir === 'S' ? 10 : 0; P.rect(4, y, 9, 6, E); P.rect(5, y + 1, 7, 4, B); P.rect(5, y + 1, 1, 4, L); P.rect(5, dir === 'S' ? 7 : 6, 7, 3, E); P.rect(6, dir === 'S' ? 8 : 7, 5, 1, B); }
  });
}
// the water landing from an inlet, on the pond tile next to it: a falling run of light pixels and a ring spreading (frame 0..3)
export function inletRipple(dir, wc, f) {
  return sprite(`ripple${dir}:${wc}:${f}`, 16, 16, P => {
    const [h, sa, l] = waterCol(wc), lite = hsl(h, sa * 0.5, l + 0.26), ring = hsl(h, sa * 0.7, l + 0.13);
    const cx = dir === 'E' ? 4 : dir === 'W' ? 11 : 8, cy = dir === 'S' ? 5 : dir === 'N' ? 12 : 9, r = 1 + f;
    for (let a = 0; a < 24; a++) { const x = Math.round(cx + Math.cos(a / 24 * Math.PI * 2) * r), y = Math.round(cy + Math.sin(a / 24 * Math.PI * 2) * r * 0.55); if (x >= 3 && x <= 12 && y >= 3 && y <= 12) P.px(x, y, ring); }
    if (dir === 'E') { P.px(2, cy - 2 + (f % 2), lite); P.px(3, cy - 1, lite); } else if (dir === 'W') { P.px(13, cy - 2 + (f % 2), lite); P.px(12, cy - 1, lite); } else { P.px(cx + (f % 2), cy, lite); P.px(cx, cy - 1, lite); }
  });
}
// Build 718: the drain: a low stone box on the grass with an iron grate, the pond's overflow running in when it is full
export function drainSprite(flowing = false, f = 0) {
  return sprite(`drain${flowing ? 1 : 0}:${f & 1}`, 16, 16, P => {
    P.rect(2, 13, 13, 2, 'rgba(30,20,10,0.22)');
    P.rect(2, 5, 12, 9, '#4a453e'); P.rect(3, 6, 10, 7, '#a49c8e'); P.rect(3, 6, 10, 1, '#bcb5a8'); P.rect(3, 6, 1, 7, '#bcb5a8'); P.rect(12, 7, 1, 6, '#7c7568');
    P.rect(5, 8, 6, 3, '#2a2724'); for (let x = 5; x < 11; x += 2) P.rect(x, 8, 1, 3, '#5c6273');
    if (flowing) { P.px(6 + f, 9, '#bfe3ea'); P.px(8 + f, 10, '#9fd3f0'); P.px(9 - f, 8, '#bfe3ea'); }
  });
}
export const drainIcon = () => drainSprite(false, 0);
// catalogue pictures for the Fish group
export function fishCatIcon(id) { return id === 'drain' ? drainSprite(true, 0) : id === 'pondplan' ? pondPegs(0) : pondTile(0, 1, { c: 85, f: 4 }); }

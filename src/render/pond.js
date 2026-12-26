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
    const N = mask & 1, E = mask & 2, S = mask & 4, W = mask & 8, NE = mask & 16, SE = mask & 32, SW = mask & 64, NW = mask & 128, fr = wet ? Math.max(2, 5 - wet.f) : 5, wl = 3 + fr;   /* 720: rows of far wall above the water: full, the water stands high on it */
    P.rect(0, 0, 16, 16, FLOOR);
    for (let y = 0; y < 16; y += 8) for (let x = 0; x < 16; x += 1) if ((x + (y ? 4 : 0) + v * 3) % 8 === 0) P.rect(x, y, 1, 8, FLOOR_LO);   /* the flags' joints */
    for (let y = 7; y < 16; y += 8) P.rect(0, y, 16, 1, FLOOR_LO);
    P.px((v * 5 + 3) % 14 + 1, (v * 7 + 4) % 13 + 2, FLAG); P.px((v * 3 + 9) % 14 + 1, (v * 5 + 10) % 13 + 2, FLAG);
    if (!W) P.rect(3, 0, 1, 16, SHADE);                                           /* the west wall's shade on the floor */
    if (wet) { const [h, sa, l] = waterCol(wet.c), a = wet.f >= 4 ? 1 : 0.72 + wet.f * 0.06; ctx.globalAlpha = a; P.rect(0, 0, 16, 16, hsl(h, sa, l)); ctx.globalAlpha = 1;   /* the water over the floor: shallow, the floor shows through */
      if (!W) P.rect(3, 0, 1, 16, hsl(h, sa, l - 0.04)); P.rect((v * 5 + 2) % 11 + 1, (v * 7 + 5) % 9 + 4, 3, 1, hsl(h, sa, l - 0.03)); P.rect((v * 3 + 8) % 11 + 1, (v * 5 + 11) % 9 + 5, 4, 1, hsl(h, sa, l + 0.03));   /* the west wall's shade, faint ripples */
      if (!N) { P.rect(0, wl, 16, 1, hsl(h, sa, l - 0.09)); P.rect(0, wl + 1, 16, 1, hsl(h, sa, l - 0.04)); }   /* the far wall's shade on the water, at its level */
      if (!S) P.rect(0, 12, 16, 1, hsl(h, sa * 0.8, l + 0.1)); }   /* a thin bright line where the water meets the near lip */
    if (!N) { for (let r = 0; r < fr; r++) P.rect(0, 3 + r, 16, 1, r === 0 ? FACE_HI : FACE); if (fr >= 3) P.rect(0, 5, 16, 1, MORTAR); for (let x = v % 3; x < 16; x += 6) { P.rect(x, 3, 1, 2, MORTAR); if (fr >= 5) P.rect(x + 3, 6, 1, 2, MORTAR); } if (!wet) { P.rect(0, 8, 16, 1, SHADE); P.rect(0, 9, 16, 1, FLOOR_LO); } }   /* the far wall's face down to the water, its shade below */
    const lipH = (y, lit, outer) => { P.rect(0, y, 16, 3, LIP); P.rect(0, outer, 16, 1, lit ? LIP_HI : LIP_LO); for (let x = (v * 2) % 7; x < 16; x += 7) P.rect(x, y, 1, 3, JOINT); };
    const lipV = (x, lit, outer) => { P.rect(x, 0, 3, 16, LIP); P.rect(outer, 0, 1, 16, lit ? LIP_HI : LIP_LO); for (let y = (v * 3) % 7; y < 16; y += 7) P.rect(x, y, 3, 1, JOINT); };
    if (!N) lipH(0, true, 0); if (!S) lipH(13, false, 15); if (!W) lipV(0, true, 0); if (!E) lipV(13, false, 15);
    if (!N && !W) { P.rect(0, 0, 3, 3, LIP); P.rect(0, 0, 3, 1, LIP_HI); P.rect(0, 0, 1, 3, LIP_HI); }
    if (!N && !E) { P.rect(13, 0, 3, 3, LIP); P.rect(13, 0, 3, 1, LIP_HI); P.rect(15, 1, 1, 2, LIP_LO); }
    if (!S && !W) { P.rect(0, 13, 3, 3, LIP); P.rect(0, 13, 1, 2, LIP_HI); P.rect(0, 15, 3, 1, LIP_LO); }
    if (!S && !E) { P.rect(13, 13, 3, 3, LIP); P.rect(13, 15, 3, 1, LIP_LO); P.rect(15, 13, 1, 3, LIP_LO); }
    /* inside corners: the land's corner reaches in, so its lip does too, and the far wall's face under it */
    if (N && W && !NW) { P.rect(0, 0, 3, 3, LIP); P.rect(0, 2, 3, 1, LIP_LO); P.rect(2, 0, 1, 3, LIP_LO); P.rect(0, 3, 3, fr, FACE); if (fr >= 3) P.rect(0, 5, 3, 1, MORTAR); if (!wet) P.rect(0, 8, 3, 1, SHADE); }
    if (N && E && !NE) { P.rect(13, 0, 3, 3, LIP); P.rect(13, 2, 3, 1, LIP_LO); P.rect(13, 0, 1, 3, LIP_HI); P.rect(13, 3, 3, fr, FACE); if (fr >= 3) P.rect(13, 5, 3, 1, MORTAR); if (!wet) P.rect(13, 8, 3, 1, SHADE); }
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

// Build 718 (721, Cillian: connected, and going underneath): the pipe runs right to the pond's edge (its arm is the pipe sprite's) and dives under
// the stone lip there: a flange where it meets the stone, the ground's shadow round it (dir: where the pond is from the pipe)
export function inletSpout(dir) {
  return sprite(`spout3${dir}`, 16, 16, P => {
    const E = '#5c6273', B = '#8b93a6', SH = 'rgba(30,20,10,0.3)';
    if (dir === 'E' || dir === 'W') { const x = dir === 'E' ? 13 : 0; P.rect(x, 5, 3, 7, E); P.rect(x + 1, 6, 1, 5, B); P.rect(dir === 'E' ? 15 : 0, 6, 1, 5, SH); }
    else { const y = dir === 'S' ? 13 : 0; P.rect(5, y, 7, 3, E); P.rect(6, y + 1, 5, 1, B); P.rect(6, dir === 'S' ? 15 : 0, 5, 1, SH); }
  });
}
// the pipe's mouth, inside the hole: it comes out from under the lip (or out of the far wall's face) and pours down into the water
export function inletNose(dir, wc, pouring, f = 0) {
  return sprite(`nose4${dir}:${wc}:${pouring ? f & 3 : 'x'}`, 16, 16, P => {
    const E = '#3f444f', B = '#6a7180', L = '#8b93a6', M = '#1c1f24', SH = 'rgba(20,25,30,0.35)', [h, sa, l] = waterCol(wc), lite = hsl(h, sa * 0.5, l + 0.28), mid = hsl(h, sa * 0.6, l + 0.18);
    if (dir === 'E' || dir === 'W') { const x0 = dir === 'E' ? 3 : 7; P.rect(x0, 5, 6, 7, E); P.rect(x0, 6, 6, 5, B); P.rect(x0, 6, 6, 1, L); P.rect(x0, 5, 6, 1, SH); const mx = dir === 'E' ? 8 : 7; P.rect(mx, 6, 1, 5, E); P.rect(mx, 7, 1, 3, M);   /* in the lip's shade, its mouth dark; 722: thicker, with a rim */
      if (pouring) { const wx = dir === 'E' ? 9 : 6; P.px(wx, 8, lite); P.px(wx, 9, lite); P.px(wx, 10, mid); P.px(wx, 11 + (f % 2), lite); } }
    else if (dir === 'S') { P.rect(5, 3, 7, 4, E); P.rect(6, 3, 5, 3, B); P.rect(7, 4, 3, 2, M); P.rect(6, 3, 5, 1, L);   /* the mouth in the far wall's face */
      if (pouring) { P.px(8, 6, lite); P.px(8, 7, lite); P.px(8 + (f % 2), 8, mid); P.px(8, 9, lite); } }
    else { P.rect(6, 11, 5, 2, E); P.rect(7, 11, 3, 1, M); if (pouring) { P.px(7 + (f % 3), 10, lite); P.px(9 - (f % 2), 9, mid); } }   /* under the near lip: only its top and the water welling up */
  });
}
// the ring spreading where the inlet's water lands, under the mouth (frame 0..3)
export function inletRipple(dir, wc, f) {
  return sprite(`ripple3${dir}:${wc}:${f}`, 16, 16, P => {
    const [h, sa, l] = waterCol(wc), ring = hsl(h, sa * 0.7, l + 0.13);
    const cx = dir === 'E' ? 8 : dir === 'W' ? 7 : 8, cy = dir === 'S' ? 10 : dir === 'N' ? 9 : 12, r = 1 + f;
    for (let a = 0; a < 24; a++) { const x = Math.round(cx + Math.cos(a / 24 * Math.PI * 2) * r), y = Math.round(cy + Math.sin(a / 24 * Math.PI * 2) * r * 0.55); if (x >= 3 && x <= 12 && y >= 3 && y <= 13) P.px(x, y, ring); }
  });
}
// Build 718 (720, Cillian: what is that?): the drain is an overflow set into the pond's edge. A stone box on the grass against the lip, an iron grate
// on top, open toward the pond; on the pond's side a notch in the lip, a weir, where the water spills over once the pond is full (dir: where the pond is)
export function drainSprite(dir = 'N', flowing = false, f = 0, pm = 0) {   /* 721: pm, the sides its pipe runs to (1 N, 2 E, 4 S, 8 W): an outlet reaches each */
  return sprite(`drain3${dir}${flowing ? 1 : 0}:${f & 1}:${pm}`, 16, 16, P => {
    const ST = '#a49c8e', HI = '#bcb5a8', LO = '#7c7568', ED = '#4a453e', G = '#2a2724', IR = '#5c6273', W1 = '#bfe3ea', W2 = '#9fd3f0';
    { const PE = '#5c6273', PB = '#8b93a6', PL = '#c2c8d6', core = flowing ? '#4f8fcf' : null;   /* 721: the outlet pipes, under the box */
      if (pm & 1) { P.rect(6, 0, 5, 8, PE); P.rect(7, 0, 3, 8, PB); P.rect(7, 0, 1, 8, PL); if (core) P.rect(8, 0, 1, 8, core); } if (pm & 4) { P.rect(6, 8, 5, 8, PE); P.rect(7, 8, 3, 8, PB); P.rect(7, 8, 1, 8, PL); if (core) P.rect(8, 8, 1, 8, core); }
      if (pm & 2) { P.rect(8, 6, 8, 5, PE); P.rect(8, 7, 8, 3, PB); P.rect(8, 7, 8, 1, PL); if (core) P.rect(8, 8, 8, 1, core); } if (pm & 8) { P.rect(0, 6, 8, 5, PE); P.rect(0, 7, 8, 3, PB); P.rect(0, 7, 8, 1, PL); if (core) P.rect(0, 8, 8, 1, core); } }
    const box = (x, y, w, h) => { P.rect(x, y, w, h, ED); P.rect(x + 1, y + 1, w - 2, h - 2, ST); P.rect(x + 1, y + 1, w - 2, 1, HI); P.rect(x + 1, y + 1, 1, h - 2, HI); P.rect(x + w - 2, y + 2, 1, h - 3, LO); };
    if (dir === 'N' || dir === 'S') { const y = dir === 'N' ? 0 : 6; P.rect(3, y + 10, 11, 1, 'rgba(30,20,10,0.22)'); box(3, y, 10, 10); P.rect(5, y + 3, 6, 4, G); for (let x = 5; x < 11; x += 2) P.rect(x, y + 3, 1, 4, IR);
      const cy = dir === 'N' ? 0 : 15; P.rect(6, cy, 4, 1, G); if (flowing) { P.px(6 + f, y + 4, W1); P.px(8 + f, y + 5, W2); P.px(7, dir === 'N' ? 1 : 14, W1); } }
    else { const x = dir === 'W' ? 0 : 6; P.rect(x + 1, 13, 9, 1, 'rgba(30,20,10,0.22)'); box(x, 3, 10, 10); P.rect(x + 3, 5, 4, 6, G); for (let y = 5; y < 11; y += 2) P.rect(x + 3, y, 4, 1, IR);
      const cx = dir === 'W' ? 0 : 15; P.rect(cx, 6, 1, 4, G); if (flowing) { P.px(x + 4, 6 + f, W1); P.px(x + 5, 8 + f, W2); P.px(dir === 'W' ? 1 : 14, 7, W1); } }
  });
}
// the weir: the notch in the pond's lip beside the drain, water spilling over it when the pond is full (drawn on the pond's tile; dir: where the drain is)
export function drainWeir(dir, wc, flowing, f = 0) {
  return sprite(`weir${dir}:${wc}:${flowing ? f & 1 : 'x'}`, 16, 16, P => {
    const [h, sa, l] = waterCol(wc), wa = hsl(h, sa, l), lite = hsl(h, sa * 0.5, l + 0.26), ED = '#4a453e';
    if (dir === 'S') { P.rect(6, 13, 4, 3, wa); P.rect(5, 13, 1, 3, ED); P.rect(10, 13, 1, 3, ED); if (flowing) { P.px(7 + f, 14, lite); P.px(8, 15, lite); } }
    else if (dir === 'N') { P.rect(6, 0, 4, 3, wa); P.rect(5, 0, 1, 3, ED); P.rect(10, 0, 1, 3, ED); if (flowing) { P.px(7 + f, 1, lite); P.px(8, 0, lite); } }
    else if (dir === 'E') { P.rect(13, 6, 3, 4, wa); P.rect(13, 5, 3, 1, ED); P.rect(13, 10, 3, 1, ED); if (flowing) { P.px(14, 7 + f, lite); P.px(15, 8, lite); } }
    else { P.rect(0, 6, 3, 4, wa); P.rect(0, 5, 3, 1, ED); P.rect(0, 10, 3, 1, ED); if (flowing) { P.px(1, 7 + f, lite); P.px(0, 8, lite); } }
  });
}
export const drainIcon = () => drainSprite('N', false, 0);
// catalogue pictures for the Fish group
export function fishCatIcon(id) { return id === 'drain' ? drainSprite('N', true, 0) : id === 'pondplan' ? pondPegs(0) : pondTile(0, 1, { c: 85, f: 4 }); }

// Build 725: the fish feeder (the prototype's, Cillian: \"I like how it flows\"): a wooden hopper on legs on the grass, a lid, a short trough out over the
// water. Drawn in a 48 x 48 frame round its own tile (16..32), the pond on `side`'s far side: W, it stands on the pond's west lip with its chute east
const FEED = new Map();
export function fishFeederSprite(side = 'W', full = 0) {
  const key = side + full; if (FEED.has(key)) return FEED.get(key); const [c, X] = makeCanvas(48, 48), R = (a, b, w2, h2, col) => { X.fillStyle = col; X.fillRect(a, b, w2, h2); };
  const box = (bx, by) => { R(bx - 1, by - 1, 13, 14, '#3b2314'); R(bx, by, 11, 12, '#8c5a2b'); R(bx, by, 11, 1, '#b07a3e'); R(bx, by, 1, 12, '#a06c34'); R(bx + 9, by + 1, 2, 11, '#6a4220'); R(bx + 1, by + 4, 8, 1, '#6a4220'); R(bx + 1, by + 8, 8, 1, '#6a4220'); R(bx - 2, by - 3, 15, 3, '#3b2314'); R(bx - 1, by - 3, 13, 2, '#a06c34'); R(bx - 1, by - 3, 13, 1, '#c8955a'); if (full) { R(bx + 3, by - 4, 5, 1, '#c8b36a'); R(bx + 4, by - 5, 3, 1, '#d8c47a'); } };
  const legs = (bx, by, h) => { R(bx + 1, by + 12, 2, h, '#3b2314'); R(bx + 8, by + 12, 2, h, '#3b2314'); R(bx + 2, by + 12, 1, h - 1, '#6a4220'); R(bx + 9, by + 12, 1, h - 1, '#6a4220'); R(bx, by + 11 + h, 12, 2, 'rgba(30,20,10,0.22)'); };
  /* 727 (Cillian: the chute stuck out from nowhere, far too long): a short open trough, its pellets showing, coming out of a hole in the hopper
     with an iron collar round it, and its mouth just past the lip over the water */
  const OUT = '#3b2314', LIT = '#c4ccd2', STEEL = '#8a949c', IN = full ? '#a8955a' : '#5a4a32', MOUTH = '#1e1a14';
  const troughH = (x0, x1, y, dir) => { const a = Math.min(x0, x1), w2 = Math.abs(x1 - x0) + 1; R(a, y + 6, w2, 1, 'rgba(20,30,30,0.22)'); R(a, y, w2, 5, OUT); R(a, y + 1, w2, 1, LIT); R(a, y + 2, w2, 1, IN); R(a, y + 3, w2, 1, STEEL);
    if (full) for (let x = a + 1; x < a + w2 - 1; x += 3) R(x, y + 2, 1, 1, '#d8c47a'); R(x1, y + 1, 1, 3, MOUTH); };
  const collarH = (x, y) => { R(x - 1, y - 1, 3, 7, OUT); R(x, y, 1, 5, '#5a5048'); };
  const troughV = (x, y0, y1) => { const a = Math.min(y0, y1), h2 = Math.abs(y1 - y0) + 1; R(x + 6, a + 1, 1, h2, 'rgba(20,30,30,0.22)'); R(x, a, 6, h2, OUT); R(x + 1, a, 1, h2, LIT); R(x + 2, a, 2, h2, IN); R(x + 4, a, 1, h2, STEEL);
    if (full) for (let y = a + 1; y < a + h2 - 1; y += 3) R(x + 2 + (y % 2), y, 1, 1, '#d8c47a'); R(x + 1, y1, 4, 1, MOUTH); };
  const collarV = (x, y) => { R(x - 1, y - 1, 8, 3, OUT); R(x, y, 6, 1, '#5a5048'); };
  if (side === 'W') { const bx = 19, by = 14; legs(bx, by, 5); box(bx, by); R(bx + 10, by + 6, 1, 5, MOUTH); troughH(bx + 11, 38, by + 6, 1); collarH(bx + 11, by + 6); }
  else if (side === 'E') { const bx = 18, by = 14; legs(bx, by, 5); box(bx, by); R(bx, by + 6, 1, 5, MOUTH); troughH(bx - 1, 9, by + 6, -1); collarH(bx - 1, by + 6); }
  else if (side === 'N') { const bx = 19, by = 17; legs(bx, by, 2); box(bx, by); R(bx + 3, by + 6, 5, 2, MOUTH); troughV(bx + 2, by + 7, 36); collarV(bx + 2, by + 7); }
  else { const bx = 19, by = 18; troughV(bx + 2, 10, by - 2); collarV(bx + 2, by - 3); legs(bx, by, 2); box(bx, by); }   /* south of the pond: it stands up against the lip, only the trough's far end shows past its lid */
  FEED.set(key, c); return c;
}
// where its pellets drop, in its 48 frame (so in world pixels: the tile's corner - 16 + this)
export const feederDrop = side => side === 'W' ? { x: 39, y: 22 } : side === 'E' ? { x: 8, y: 22 } : side === 'N' ? { x: 24, y: 38 } : { x: 24, y: 10 };   /* 727: the trough's mouth */
export function pondMatIcon() {   /* Build 728: a rolled reed mat, tied twice */
  const [c, X] = makeCanvas(16, 16), R = (a, b, w2, h2, col) => { X.fillStyle = col; X.fillRect(a, b, w2, h2); };
  R(1, 6, 12, 7, '#6a4a24'); R(2, 6, 11, 6, '#c8a860'); R(2, 6, 11, 1, '#dcc07a'); for (let x = 3; x < 13; x += 2) R(x, 7, 1, 5, '#a88a48'); R(4, 6, 1, 7, '#6a3a1a'); R(10, 6, 1, 7, '#6a3a1a');
  R(12, 5, 4, 8, '#6a4a24'); R(13, 6, 2, 6, '#c8a860'); R(13, 8, 2, 2, '#8a6a3a'); R(1, 13, 14, 1, 'rgba(30,20,10,0.25)');
  return c;
}
export const fishFeederIcon = () => { const [c, X] = makeCanvas(16, 16); X.drawImage(fishFeederSprite('W', 1), 14, 8, 32, 32, 0, 0, 16, 16); return c; };

// Build 717: the pond's tiles, drawn from the neighbour mask so every corner meets cleanly (the prototype's per-pixel rim, done a
// tile at a time). A pond tile is the lined hole: a stone lip three pixels wide on each side that meets land, lit on the top and
// left; on a side whose far edge is land (north) the wall's face shows below the lip; the floor flagged in stone, dry until water
// comes in build two. A pegged-out tile is grass with string along its outer edges and a peg at each outer corner.
import { pixelDrawer, makeCanvas } from './palette.js';

const cache = new Map();
function sprite(key, w, h, draw) { if (cache.has(key)) return cache.get(key); const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); cache.set(key, c); return c; }
const LIP = '#a49c8e', LIP_HI = '#bcb5a8', LIP_LO = '#7c7568', JOINT = '#8e8678', FACE = '#5e584f', FACE_HI = '#6c665c', MORTAR = '#4a453e', FLOOR = '#8a857b', FLOOR_LO = '#7a756c', FLAG = '#948f85', SHADE = '#6f6a61';
// mask: 1 N, 2 E, 4 S, 8 W are pond; 16 NE, 32 SE, 64 SW, 128 NW are pond (diagonals)
export function pondTile(mask, v = 0) {
  return sprite(`pond${mask}:${v & 3}`, 16, 16, P => {
    const N = mask & 1, E = mask & 2, S = mask & 4, W = mask & 8, NE = mask & 16, SE = mask & 32, SW = mask & 64, NW = mask & 128;
    P.rect(0, 0, 16, 16, FLOOR);
    for (let y = 0; y < 16; y += 8) for (let x = 0; x < 16; x += 1) if ((x + (y ? 4 : 0) + v * 3) % 8 === 0) P.rect(x, y, 1, 8, FLOOR_LO);   /* the flags' joints */
    for (let y = 7; y < 16; y += 8) P.rect(0, y, 16, 1, FLOOR_LO);
    P.px((v * 5 + 3) % 14 + 1, (v * 7 + 4) % 13 + 2, FLAG); P.px((v * 3 + 9) % 14 + 1, (v * 5 + 10) % 13 + 2, FLAG);
    if (!W) P.rect(3, 0, 1, 16, SHADE);                                           /* the west wall's shade on the floor */
    if (!N) { for (let r = 0; r < 5; r++) { P.rect(0, 3 + r, 16, 1, r === 0 ? FACE_HI : FACE); } P.rect(0, 5, 16, 1, MORTAR); for (let x = v % 3; x < 16; x += 6) { P.rect(x, 3, 1, 2, MORTAR); P.rect(x + 3, 6, 1, 2, MORTAR); } P.rect(0, 8, 16, 1, SHADE); P.rect(0, 9, 16, 1, FLOOR_LO); }   /* the far wall's face, its shade below */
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

// Build 435: the cheese cave's art. Seen from above like the farm: a floor of stone slabs, the rock left all round it dark
// and rough, and where the rock meets the floor at the back a lit face of layered stone (drawn a little up into the rock,
// as the warehouse's back wall is); timber props framing each opening between rooms; steps up in the back wall with the
// day at the top; lanterns on the wall; oak shelves with wheels of cheese on them. Above ground: the dig site and the
// hatch. 1 unit = 1 pixel, cached by what they show.
import { pixelDrawer, makeCanvas } from './palette.js';

const cache = new Map();
function sprite(key, w, h, draw) {
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); cache.set(key, c); return c;
}
const ROCK = ['#2b2420', '#31291f', '#27211c'], SPECK = ['#3d332b', '#1d1815'], OAK = '#6a4426', OAK_HI = '#8a5a32', OAK_LO = '#4a2e18';

// a stone slab floor tile: four slabs of a tile, their joints, a few pebbles
export const caveFloorTile = (v = 0) => sprite('cfloor' + (v % 4), 16, 16, P => {
  const base = ['#7d756a', '#776f64', '#827a6e', '#7a7266'][v % 4];
  P.rect(0, 0, 16, 16, base); P.rect(0, 7, 16, 1, '#5f584f'); P.rect(7 + (v % 2) * 2, 0, 1, 7, '#5f584f'); P.rect(4 + (v % 3) * 3, 8, 1, 8, '#5f584f');
  P.rect(0, 0, 16, 1, '#8c8478'); for (const [x, y] of [[2 + v, 3], [12, 11 - v % 3], [5, 13], [13 - v, 4]]) P.px(x, y, '#6a635a');
});
// solid rock, seen from above
export const caveRockTile = (v = 0) => sprite('crock' + (v % 6), 16, 16, P => {
  P.rect(0, 0, 16, 16, ROCK[v % 3]); for (let i = 0; i < 9; i++) P.px((i * 7 + v * 3) % 16, (i * 5 + v * 7) % 16, SPECK[i % 2]);
  if (v % 2) P.rect((v * 5) % 12, (v * 3) % 12, 3, 2, '#352c25');
});
// the lit face of the rock where it meets the floor: 16 wide, 24 high (8 above its own tile), layered stone, warm at the top
export const caveWallFace = (v = 0) => sprite('cface' + (v % 4), 16, 24, P => {
  const bands = ['#6b5a4a', '#5e4f41', '#544638', '#4a3e32', '#41362c'];
  for (let y = 0; y < 24; y++) P.rect(0, y, 16, 1, bands[Math.min(4, Math.floor(y / 5))]);
  for (let i = 0; i < 7; i++) P.rect((i * 5 + v * 3) % 14, 3 + (i * 7 + v) % 18, 2 + (i % 2), 1, i % 2 ? '#7a6855' : '#3a3028');   // ledges and cracks
  P.rect(0, 0, 16, 2, '#7f6c58'); P.rect(0, 22, 16, 2, '#2e2620');
});
// the rock round an opening between rooms: a timber frame: a beam across under the rock above, posts each side
export const caveLintel = () => sprite('clintel', 16, 24, P => { for (let y = 0; y < 24; y++) P.rect(0, y, 16, 1, y < 18 ? '#4f4235' : '#3a3028'); P.rect(0, 17, 16, 4, OAK); P.rect(0, 17, 16, 1, OAK_HI); P.rect(0, 20, 16, 1, OAK_LO); for (const x of [2, 13]) P.px(x, 18, '#2a1a10'); });
export const cavePost = () => sprite('cpost', 3, 32, P => { P.rect(0, 0, 3, 32, OAK); P.rect(0, 0, 1, 32, OAK_HI); P.rect(2, 0, 1, 32, OAK_LO); });
// steps up in the back wall: the dark of the stairwell, stone steps rising into daylight
export const caveStairsSprite = () => sprite('cstairs', 16, 24, P => {
  P.rect(0, 0, 16, 24, '#3a3028'); P.rect(2, 0, 12, 24, '#15110e');
  for (let k = 0; k < 6; k++) { const y = 21 - k * 4; P.rect(3, y, 10, 2, k > 3 ? '#cfc6a8' : ['#6e665c', '#7a7266', '#867d70', '#958b7c'][k]); P.rect(3, y + 2, 10, 1, '#2a2420'); }
  P.rect(3, 0, 10, 2, '#f3e6b0'); P.rect(1, 0, 1, 24, '#5e4f41'); P.rect(14, 0, 1, 24, '#5e4f41');
});
// a lantern on the wall
export const caveLantern = () => sprite('clantern', 7, 10, P => { P.rect(3, 0, 1, 2, '#2a2420'); P.rect(1, 2, 5, 1, '#2a2420'); P.rect(1, 3, 5, 5, '#ffcf6a'); P.rect(2, 4, 3, 3, '#fff2c0'); P.rect(1, 8, 5, 1, '#2a2420'); P.px(1, 3, '#2a2420'); P.px(5, 3, '#2a2420'); });
// Build 439: the solid rock round the cave, as one dark mass (not tile by tile): grain and the odd stone, from a hash of
// each pixel's place so no square repeats
const hash2 = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function caveRockField(w, h) {
  return sprite(`crockfield${w}x${h}`, w, h, P => {
    P.rect(0, 0, w, h, '#1b1613');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = hash2(x, y); if (r < 0.05) P.px(x, y, '#241d18'); else if (r > 0.985) P.px(x, y, '#120e0c'); }
    for (let k = 0; k < w * h / 220; k++) { const x = Math.floor(hash2(k, 7) * w), y = Math.floor(hash2(k, 11) * h), sw = 2 + Math.floor(hash2(k, 13) * 4); P.rect(x, y, sw, 2, '#221b17'); P.rect(x, y, sw, 1, '#2a221c'); P.rect(x, y + 2, sw, 1, '#110d0b'); }
  });
}
// Build 440: where the next room is dug, at the cave's far end: a striped barrier on its legs and a small pick leaning on
// it (`look` 'dig' while a room is dug: rubble at its foot too)
export const caveDigSprite = (look = 'free') => sprite('cdig' + look, 18, 16, P => {
  P.rect(1, 14, 16, 2, 'rgba(0,0,0,0.35)');
  if (look === 'dig') for (const [x, y, c] of [[0, 12, '#6e655a'], [2, 13, '#5f564c'], [13, 13, '#7a7266'], [15, 12, '#5f564c'], [16, 14, '#6e655a']]) P.rect(x, y, 2, 2, c);
  for (const x of [3, 12]) { P.rect(x, 7, 1, 8, '#6a4426'); P.rect(x + 1, 7, 1, 8, '#4a2e18'); }   // the legs
  for (let y = 3; y < 7; y++) for (let x = 1; x < 16; x++) P.px(x, y, ((x + y) >> 1) % 2 ? '#e0742a' : '#f2efe6'); P.rect(1, 2, 15, 1, '#3a2a1e'); P.rect(1, 7, 15, 1, '#3a2a1e'); P.rect(0, 2, 1, 6, '#3a2a1e'); P.rect(16, 2, 1, 6, '#3a2a1e');
  P.rect(14, 8, 1, 7, '#8a5a32'); P.rect(12, 8, 5, 1, '#9aa3ab'); P.px(12, 9, '#7d868e'); P.px(16, 9, '#7d868e');   // a small pick
});
// Build 440: a timber prop on the back wall where two rooms meet
export const caveProp = () => sprite('cprop', 16, 24, P => { P.rect(0, 0, 16, 3, OAK); P.rect(0, 0, 16, 1, OAK_HI); P.rect(0, 3, 16, 1, OAK_LO); for (const x of [1, 12]) { P.rect(x, 3, 3, 21, OAK); P.rect(x, 3, 1, 21, OAK_HI); P.rect(x + 2, 3, 1, 21, OAK_LO); } P.px(3, 1, '#2a1a10'); P.px(13, 1, '#2a1a10'); });
// Build 552 (Cillian: soft, medium, hard; a stamp) / Build 555 (Cillian: the rack's side view everywhere): a wheel of cheese
// is a block seen from the side, as the racks show it. Its firmness is its height and colour: soft low and pale, medium
// gold, hard tall in deep gold with a red wax band round it. Blue is a modifier: pale with veins. What was stirred in
// is a ring of its blended colour round the wheel (Build 557); the farm's stamp is in its details, not the art (Build 556).
// A look is { look, blue, ring } (cave.js wheelLookOf, which also carries the stamp for the words), or one of the old
// words 'soft', 'hard', 'blue'
const WHEEL = { soft: { top: '#f7f0da', side: '#ebe0bd', lo: '#c4b892', rim: '#d9cda6' }, medium: { top: '#f1d784', side: '#dfbb52', lo: '#aa842a', rim: '#c9a53a' }, hard: { top: '#e8b23c', side: '#cc9226', lo: '#865a12', rim: '#b07a1a' } };
const BLUE = { top: '#efede2', side: '#dcd9ca', lo: '#a3a090', rim: '#c4c1b0', vein: '#6d86b8' };
const normLook = look => typeof look === 'string' ? (look === 'blue' ? { look: 'medium', blue: true, flecks: [], stamp: null } : { look: look === 'semisoft' ? 'soft' : look === 'semihard' ? 'medium' : look, blue: false, flecks: [], stamp: null }) : { look: 'medium', blue: false, flecks: [], stamp: null, ...look };
export const wheelTones = look => { const L = normLook(look); return { ...(L.blue ? BLUE : WHEEL[L.look] || WHEEL.medium), wax: L.look === 'hard' && !L.blue, ring: L.ring || null, blue: !!L.blue, soft: L.look === 'soft', h: { soft: 8, medium: 11, hard: 15 }[L.look] || 11, key: lookKey(L) }; };   // Build 820: for a wheel on the cutting board
const lookKey = L => `${L.look}${L.blue ? '~b' : ''}${L.ring ? '~r' + L.ring : ''}${L.colour ? '~c' + L.colour : ''}`;   /* 651: a cask's colour */   // Build 557: and the ring   // Build 556 (Cillian: flecks and the stamp read as smudges at this size): the art is firmness and blue alone; what was stirred in and the stamp are in the wheel's name and details
// Build 553 (Cillian: the rack is seen from the side, so a wheel on it is too): on a shelf a wheel is its side, a block
// with its corners off, 8 wide, as tall as it is firm (3, 4, 6), its foot on the board at y + 5: a pale top edge, a dark
// foot, the red wax band round a hard one, veins on blue, the ring of what was stirred in (Build 557)
function wheel(P, x, y, look) {
  const L = normLook(look); if (L.look === 'cask') { const band = { pale: '#d9b24a', amber: '#c9792c', stout: '#4a2a1a' }[L.colour] || '#4a4e58'; P.rect(x, y + 1, 8, 5, '#8a5e32'); P.rect(x + 1, y, 6, 1, '#b8884e'); P.rect(x + 1, y + 6, 6, 1, '#5e3d1e'); P.rect(x, y + 2, 8, 1, '#4a4e58'); P.rect(x, y + 4, 8, 1, '#4a4e58'); P.px(x + 3, y + 3, band); P.px(x + 4, y + 3, band); return; }   /* Build 651: a cask on its side, its bung in the ale's colour */
  const S = WHEEL[L.look] || WHEEL.medium, C = L.blue ? BLUE : S, h = { soft: 3, medium: 4, hard: 6 }[L.look] || 4, top = y + 6 - h;
  P.rect(x, top + 1, 8, h - 2, C.side); P.rect(x + 1, top, 6, 1, C.top); P.rect(x + 1, top + h - 1, 6, 1, C.lo); P.px(x, top + h - 2, C.lo); P.px(x + 7, top + h - 2, C.lo);
  if (L.look === 'hard' && !L.blue) P.rect(x, top + 2, 8, 2, '#c0392b'); if (L.look === 'soft' && !L.blue) P.rect(x + 1, top, 6, 1, '#fffdf6');
  if (L.blue) { P.px(x + 2, top + 1, C.vein); P.px(x + 5, top + h - 2, C.vein); if (h > 4) P.px(x + 4, top + 2, C.vein); }
  if (L.ring) P.rect(x, top + (L.look === 'hard' && !L.blue ? 4 : 1), 8, 1, L.ring);   // Build 557: the ring of what was stirred in (Build 559: below the wax on a hard one)
}
// an oak shelf: three boards, a wheel on each that has one (`wheels`: bottom first, a look or null; a Build 437 shelf's
// wheels past three are not drawn)
export function cshelfSprite(wheels = []) {
  const w3 = wheels.slice(0, 3);
  return sprite('cshelf' + w3.map(w => w ? lookKey(normLook(w)) : '-').join(','), 16, 30, (P, ctx) => {
    P.rect(1, 28, 14, 2, 'rgba(0,0,0,0.3)');
    for (const x of [1, 13]) { P.rect(x, 1, 2, 28, OAK); P.rect(x, 1, 1, 28, OAK_HI); }
    [26, 17, 8].forEach((by, i) => { P.rect(1, by, 14, 2, OAK); P.rect(1, by, 14, 1, OAK_HI); if (w3[i]) wheel(P, 4, by - 5, w3[i]); });
  });
}
// above ground: the dig site (a pit in a ring of plank barriers, a heap of earth, a shovel), and the hatch (an oak trapdoor
// in a stone frame, its iron ring)
export const caveSiteSprite = (f = 0) => sprite('csite' + (f % 2), 16, 20, P => {
  P.rect(1, 6, 14, 12, '#5a3d24'); P.rect(3, 9, 10, 7, '#2a1c12'); P.rect(9, 3, 6, 5, '#7a5634'); P.rect(10, 2, 4, 2, '#8a6440');
  for (const [x, y] of [[0, 5], [0, 17], [15, 5], [15, 17]]) P.rect(x, y - 3, 1, 4, '#d8c49a'); P.rect(0, 4, 16, 1, '#e07b2a'); P.rect(0, 16, 16, 1, '#e07b2a');
  P.rect(4, 1 + f, 1, 7, '#8a5a32'); P.rect(3, 7 + f, 3, 2, '#9aa3ab');
});
export const hatchSprite = () => sprite('chatch', 16, 16, P => {
  P.rect(1, 2, 14, 13, '#8a8478'); P.rect(1, 2, 14, 1, '#a39d90'); P.rect(1, 14, 14, 1, '#5f5a52');
  P.rect(3, 4, 10, 9, OAK); for (let x = 5; x < 13; x += 3) P.rect(x, 4, 1, 9, OAK_LO); P.rect(3, 4, 10, 1, OAK_HI); P.rect(3, 7, 10, 1, '#3a2614'); P.rect(3, 10, 10, 1, '#3a2614');
  P.rect(7, 8, 2, 2, '#3a3f46'); P.px(6, 9, '#3a3f46'); P.px(9, 9, '#3a3f46');
});
// a whole wheel as an item icon (24, Build 601): a drum 19/18/17 wide and 6/9/12 tall by firmness, its corners off, a
// lit top face, a shaded far side and foot; the bloom on a soft one, the wax band round a hard one, veins on blue
export const wheelIcon = (look = 'hard') => { const L = normLook(look); return sprite('cwheel2' + lookKey(L), 24, 24, P => {
  const S = WHEEL[L.look] || WHEEL.medium, C = L.blue ? BLUE : S, { w, h } = { soft: { w: 19, h: 6 }, medium: { w: 18, h: 9 }, hard: { w: 17, h: 12 } }[L.look] || { w: 18, h: 9 }, x = Math.floor((24 - w) / 2), top = 20 - h;
  P.rect(x, 21, w, 1, 'rgba(0,0,0,0.3)'); P.rect(x + 1, 22, w - 2, 1, 'rgba(0,0,0,0.12)');
  P.rect(x, top + 1, w, h - 2, C.side); P.rect(x + 1, top, w - 2, 1, C.top); P.rect(x + 2, top + 1, w - 4, 1, C.top); P.rect(x + 1, top + h - 1, w - 2, 1, C.lo); P.px(x, top + h - 2, C.lo); P.rect(x + w - 1, top + 2, 1, h - 3, C.lo); P.rect(x + 1, top + 2, 1, Math.max(1, h - 4), C.top);
  if (L.look === 'hard' && !L.blue) { P.rect(x, top + 3, w, 3, '#c0392b'); P.rect(x, top + 3, w, 1, '#d9574a'); P.rect(x, top + 5, w, 1, '#8e2a20'); } else if (L.look === 'medium' && !L.blue) { P.rect(x, top + 3, w, 1, C.rim); P.rect(x, top + 4, w, 1, C.lo); } else if (L.look === 'soft' && !L.blue) { P.rect(x + 1, top, w - 2, 1, '#fffdf6'); P.rect(x + 2, top + 1, w - 4, 1, '#fffdf6'); }
  if (L.ring) P.rect(x, top + (L.look === 'hard' && !L.blue ? 7 : 2), w, 1, L.ring);   // Build 557: a ring in the blended colour of what was stirred in
  if (L.blue) for (const [vx, vy] of [[3, 2], [7, 3], [11, 2], [15, 3], [4, 6], [9, 6], [13, 5], [16, 7], [6, 9], [11, 9]]) if (vx < w - 3 && vy < h - 2) { P.rect(x + vx, top + vy, 2, 1, C.vein); P.rect(x + vx + 1, top + vy + 1, 2, 1, C.vein); }
}, 'own'); };

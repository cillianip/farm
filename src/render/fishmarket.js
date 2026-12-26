// Build 729: the fish market (FISH.md; Cillian, 26 Dec, from his photos of the Tsukiji tuna floor and a fish stall: "go for it"): a working
// shed at the end of the butcher's lane, and inside it pallets on a wet concrete floor, buyers in navy jackets and rubber boots, the
// auctioneer on a box with a hand bell. Pixel art at 1 unit = 1 pixel, cached.
import { makeCanvas } from './palette.js';
import { drawText } from './font.js';
import { FISH_LOOKS, drawSide, fishLook } from './fish.js';
import { figureSprite } from './sprites.js';

const mk = (w, h) => { const [c, X] = makeCanvas(w, h); X.imageSmoothingEnabled = false; return [c, X]; };
const RR = X => (x, y, w, h, c) => { X.fillStyle = c; X.fillRect(x, y, w, h); };
const FONT = { drawText };
const FISH = { FISH_LOOKS, drawSide };
const SPR = { figureSprite };
const cache = new Map(), memo = (key, f) => { if (!cache.has(key)) cache.set(key, f()); return cache.get(key); };
const WALL = { a: '#e6dcae', b: '#d8cd9c', grime: '#bdb48a', grime2: '#a8a078', skirt: '#4a4a46' }, YEL = { a: '#f0c040', b: '#d8a42e', c: '#a87a1e' }, PIPE = { a: '#7a9a84', b: '#5a7a66', c: '#3e5a4a' };
const CONC = { a: '#84878a', b: '#74777a', c: '#686b6e', wet: '#5e6670', shine: '#a4b0ba' };
/* the back wall, 3 tiles: the pipes along the top, pale paint going grimy at the foot, two shutters down, a banner */
function _backWall(W) {
  const w = W * 16, [c, X] = mk(w, 48), R = RR(X);
  R(0, 0, w, 48, WALL.a); for (let x = 0; x < w; x += 40) R(x, 8, 1, 30, WALL.b);
  R(0, 32, w, 3, WALL.b); R(0, 35, w, 5, WALL.grime); R(0, 40, w, 4, WALL.grime2); R(0, 44, w, 4, WALL.skirt); R(0, 44, w, 1, '#6a6a64');
  for (let x = 6; x < w; x += 29) { R(x, 36, 1, 3, WALL.grime2); R(x + 13, 34, 1, 2, WALL.grime); }   /* drips and stains */
  R(0, 2, w, 4, PIPE.b); R(0, 2, w, 1, PIPE.a); R(0, 5, w, 1, PIPE.c); R(0, 7, w, 2, '#8a8a84'); R(0, 7, w, 1, '#a8a8a2');   /* a big pipe and a conduit */
  for (let x = 10; x < w; x += 48) { R(x, 1, 2, 6, '#3e3e3a'); }   /* brackets */
  return c;
}
function _shutter(open = false) {   /* a roller shutter, 40 x 40: the box at the top, the guides, the slats */
  const [c, X] = mk(40, 40), R = RR(X);
  R(0, 0, 40, 5, '#8a8a84'); R(0, 0, 40, 1, '#a8a8a2'); R(0, 4, 40, 1, '#5a5a56');
  R(0, 5, 3, 35, '#6a6a66'); R(37, 5, 3, 35, '#6a6a66'); R(1, 5, 1, 35, '#8a8a84');
  if (open) { R(3, 5, 34, 35, '#1c1d22'); R(3, 5, 34, 3, YEL.c); } else { R(3, 5, 34, 35, YEL.a); for (let y = 7; y < 40; y += 3) R(3, y, 34, 1, YEL.b); R(3, 38, 34, 2, YEL.c); R(18, 35, 4, 1, '#3a3a36'); }
  return c;
}
function _banner(text, w) {   /* white cloth, tied at its corners, the bottom edge sagging a little; red letters */
  const [c, X] = mk(w, 14), R = RR(X);
  R(0, 0, w, 12, '#f4f0e6'); R(0, 0, w, 1, '#ffffff'); for (let x = 0; x < w; x++) { const sag = Math.round(Math.sin(x / w * Math.PI) * 1.4); R(x, 11 + sag, 1, 1, '#d8d2c2'); if (sag > 0) R(x, 11, 1, sag, '#f4f0e6'); }
  R(0, 0, 1, 12, '#d8d2c2'); R(w - 1, 0, 1, 12, '#d8d2c2'); R(1, 1, 1, 1, '#8a8a84'); R(w - 2, 1, 1, 1, '#8a8a84');
  FONT.drawText(X, text, Math.round((w - (text.length * 4 - 1)) / 2), 4, '#c4302a', 1, null);
  return c;
}
function _tubeLight() { const [c, X] = mk(22, 6), R = RR(X); R(5, 0, 1, 3, '#3e3e3a'); R(16, 0, 1, 3, '#3e3e3a'); R(0, 3, 22, 2, '#5a5a56'); R(1, 4, 20, 2, '#f8f8ee'); R(1, 5, 20, 1, '#e8e8d8'); return c; }
/* the floor: concrete, darker where it is wet round the pallets, a drain channel, a yellow line marking the walkway */
function _floorTiles(W, H) {
  const w = W * 16, h = H * 16, [c, X] = mk(w, h), R = RR(X);
  R(0, 0, w, h, CONC.a); for (let y = 0; y < h; y += 4) for (let x = (y * 7) % 11; x < w; x += 13) R(x, y, 2, 1, CONC.b); for (let y = 2; y < h; y += 5) for (let x = (y * 5) % 17; x < w; x += 19) R(x, y, 1, 1, '#909396');
  for (let x = 0; x < w; x += 64) R(x, 0, 1, h, CONC.c);   /* the slab joints */
  return c;
}
function _pallet() {   /* 32 x 16: slats running across, gaps between, a painted yellow edge at the front, a foot shadow */
  const [c, X] = mk(32, 16), R = RR(X);
  R(0, 13, 32, 3, 'rgba(0,0,0,0.25)'); R(0, 2, 32, 12, '#3a2e24');
  for (let y = 2; y < 12; y += 3) { R(0, y, 32, 2, '#7a5a3a'); R(0, y, 32, 1, '#8c6a44'); }
  R(0, 11, 32, 2, '#6a4e32'); R(0, 12, 32, 1, YEL.b); R(2, 13, 4, 1, '#2a2018'); R(14, 13, 4, 1, '#2a2018'); R(26, 13, 4, 1, '#2a2018');
  return c;
}
function _laidFish(k, seed, flip = false) {   /* a fish lying on its side on the pallet: its side drawing at the size it swims in the pond */
  const K0 = FISH.FISH_LOOKS[k], K = { ...K0, L: Math.round(K0.L * 0.6), D: Math.round(K0.D * 0.62) }, cv = document.createElement('canvas'); FISH.drawSide(cv, K, seed, false);
  const [c, X] = mk(cv.width, cv.height); if (flip) { X.translate(cv.width, 0); X.scale(-1, 1); } X.drawImage(cv, 0, 0); return c;
}
function _tag(mine) {   /* 731: a paper lot slip lying on the pallet's front corner, the lot written on it; a red edge on yours */
  const [c, X] = mk(8, 5), R = RR(X); R(0, 1, 8, 4, 'rgba(0,0,0,0.25)'); R(0, 0, 7, 4, '#f4f0e2'); R(0, 3, 7, 1, '#d4ccb4'); R(0, 0, 1, 4, mine ? '#c4302a' : '#8a8a84'); R(2, 1, 4, 1, '#4a4a46'); R(2, 2, 2, 1, '#4a4a46'); return c;
}
function _styroStack(n) { const [c, X] = mk(19, 6 * n + 5), R = RR(X); R(1, 6 * n + 2, 18, 3, 'rgba(0,0,0,0.16)'); R(0, 6 * n + 3, 18, 1, 'rgba(0,0,0,0.3)');   /* 731: the shadow under its foot, not below it */ for (let i = 0; i < n; i++) { const y = (n - 1 - i) * 6 + 2; R(0, y, 18, 7, '#c8ccd0'); R(1, y, 16, 6, '#f2f4f4'); R(1, y, 16, 1, '#ffffff'); R(1, y + 5, 16, 1, '#d8dcde'); } R(0, 0, 18, 3, '#2f5aa8'); R(1, 0, 16, 1, '#4a78c8'); return c; }
function _blueCrates(n) { const [c, X] = mk(19, 7 * n + 3), R = RR(X); R(1, 7 * n, 18, 3, 'rgba(0,0,0,0.16)'); R(0, 7 * n + 1, 18, 1, 'rgba(0,0,0,0.3)');   /* 731 */ for (let i = 0; i < n; i++) { const y = (n - 1 - i) * 7; R(0, y, 18, 8, '#1f4a9a'); R(1, y + 1, 16, 6, '#2f6ac8'); R(1, y + 1, 16, 1, '#5a8ae0'); for (let x = 3; x < 16; x += 4) R(x, y + 3, 2, 2, '#1f4a9a'); } return c; }
function _bucket() { const [c, X] = mk(10, 11), R = RR(X); R(1, 1, 8, 9, '#2f6ac8'); R(0, 0, 10, 2, '#1f4a9a'); R(1, 0, 8, 1, '#5a8ae0'); R(2, 2, 1, 7, '#5a8ae0'); R(2, 0, 6, 1, '#4a7a8a'); R(1, 10, 8, 1, 'rgba(0,0,0,0.25)'); return c; }
function _standBox() { const [c, X] = mk(14, 9), R = RR(X); R(0, 0, 14, 8, '#4a2c16'); R(1, 0, 12, 2, '#b07a3e'); R(1, 2, 12, 5, '#8c5a2b'); R(1, 2, 1, 5, '#a06c34'); R(0, 8, 14, 1, 'rgba(0,0,0,0.3)'); return c; }
/* the people: the farmer's build in market clothes. Buyers in navy jackets and rubber boots, caps; one in an orange vest; the auctioneer in a white coat and cap */
const LOOK = {
  buyerA: { shirt: '#2f4a8a', shirtDark: '#24386a', bib: '#24386a', bibDark: '#1a2a52', strap: '#2f4a8a', hat: '#24386a', hatDark: '#1a2a52', band: '#f2f2f2', boots: '#1e1e22', bootsDark: '#121214' },
  buyerB: { shirt: '#3a5a9a', shirtDark: '#2a467a', bib: '#2a2f3a', bibDark: '#1a1e26', strap: '#3a4252', hat: null, hair: '#1a1008', skin: '#e0b48c', boots: '#1e1e22', bootsDark: '#121214' },
  buyerC: { shirt: '#2f4a8a', shirtDark: '#24386a', bib: '#e8762a', bibDark: '#c45a18', strap: '#e8762a', hat: '#f2f2f2', hatDark: '#cfcfcf', band: '#24386a', boots: '#e8c23a', bootsDark: '#b8962a', skin: '#c58c5a' },
  buyerD: { shirt: '#5a6a4a', shirtDark: '#44523a', bib: '#2a2f3a', bibDark: '#1a1e26', strap: '#3a4252', hat: '#6a6a5a', hatDark: '#4a4a3e', band: '#3a3a30', boots: '#1e1e22', bootsDark: '#121214', skin: '#c99a73' },
  buyerE: { shirt: '#1f2a44', shirtDark: '#141c30', bib: '#1f2a44', bibDark: '#141c30', strap: '#2a3656', hat: null, hair: '#e8e8e8', boots: '#1e1e22', bootsDark: '#121214' },
  auction: { shirt: '#f2f2ee', shirtDark: '#cfcfc8', bib: '#2f4a8a', bibDark: '#24386a', strap: '#f2f2ee', hat: '#2f4a8a', hatDark: '#24386a', band: '#c4302a', boots: '#1e1e22', bootsDark: '#121214' },
  buyerF: { shirt: '#6a6e74', shirtDark: '#52565c', bib: '#2a2f3a', bibDark: '#1a1e26', strap: '#3a4252', hat: '#2f4a8a', hatDark: '#24386a', band: '#2f4a8a', boots: '#1e1e22', bootsDark: '#121214', skin: '#e8c0a0', hair: '#3a2414' },   /* 733: a grey hoodie and a blue cap */
  buyerG: { shirt: '#e8c23a', shirtDark: '#c49a22', bib: '#24386a', bibDark: '#1a2a52', strap: '#e8c23a', hat: '#e8c23a', hatDark: '#c49a22', band: '#b8962a', boots: '#1e1e22', bootsDark: '#121214', skin: '#a8724a' },   /* a yellow oilskin and sou'wester */
  buyerH: { shirt: '#7a4e2e', shirtDark: '#5e3a20', bib: '#2a2f3a', bibDark: '#1a1e26', strap: '#3a4252', hat: '#4a6a3a', hatDark: '#36502a', band: '#2a3a20', boots: '#3a2a1a', bootsDark: '#241a10', skin: '#f0c8a4' },   /* a brown jacket, a green cap */
  porter2: { shirt: '#3a5a9a', shirtDark: '#2a467a', bib: '#e8762a', bibDark: '#c45a18', strap: '#e8762a', hat: null, hair: '#1a1008', skin: '#c58c5a', boots: '#1e1e22', bootsDark: '#121214' },
  porter: { shirt: '#3a5a9a', shirtDark: '#2a467a', bib: '#e8762a', bibDark: '#c45a18', strap: '#e8762a', hat: '#24386a', hatDark: '#1a2a52', band: '#e8762a', boots: '#1e1e22', bootsDark: '#121214' },
};
const person = (k, dir, frame = 0) => SPR.figureSprite({ ...{ hat: '#d9a84e', hatDark: '#b4863a', band: '#8f5a1f', skin: '#f1c7a1', skinDark: '#d9a784', hair: '#6b4423', shirt: '#c8553d', shirtDark: '#a0412f', bib: '#4a6fa5', bibDark: '#365582', strap: '#5f84bd', boots: '#4a3220', bootsDark: '#2f1f12', eye: '#2a1f14' }, ...LOOK[k] }, 'fm' + k, dir, frame, 'idle');
function _bell() { const [c, X] = mk(5, 7), R = RR(X); R(2, 0, 1, 2, '#6a4220'); R(1, 2, 3, 3, '#e9c25a'); R(0, 4, 5, 1, '#c8a040'); R(2, 5, 1, 1, '#8a6a20'); R(1, 2, 1, 2, '#fff0a0'); return c; }
/* the shed from the lane, 112 x 84: a corrugated roof, pale walls with the pipe along the top, the banner, three bays (the middle one open) */
function _marketShed() {
  const W = 112, H = 84, [c, X] = mk(W, H), R = RR(X);
  for (let x = 0; x < W; x++) { const k = x % 3; R(x, 0, 1, 12, k === 0 ? '#9aaaa0' : k === 1 ? '#7a8a80' : '#62726a'); } R(0, 0, W, 1, '#4a5a50'); R(0, 11, W, 3, '#4a5a50'); R(0, 11, W, 1, '#8a9a90');
  R(2, 14, W - 4, 60, WALL.a); for (let x = 39; x < W - 4; x += 36) R(x, 14, 1, 60, WALL.b);
  R(2, 15, W - 4, 2, 'rgba(0,0,0,0.12)'); R(2, 64, W - 4, 4, WALL.grime); R(2, 68, W - 4, 4, WALL.grime2); for (let x = 9; x < W - 4; x += 23) R(x, 62, 1, 3, WALL.grime);
  R(2, 72, W - 4, 4, '#5a5a56'); R(2, 72, W - 4, 1, '#7a7a74');
  R(2, 17, W - 4, 3, PIPE.b); R(2, 17, W - 4, 1, PIPE.a); R(2, 19, W - 4, 1, PIPE.c); for (let x = 12; x < W; x += 30) R(x, 16, 2, 5, '#3e3e3a');
  for (const x of [3, W - 6]) { R(x, 12, 3, 64, '#7a7a74'); R(x, 12, 1, 64, '#9a9a94'); }   /* downpipes */
  const b = _banner('FISH MARKET', 64); X.drawImage(b, 24, 22); R(24, 21, 1, 2, '#6a6a66'); R(87, 21, 1, 2, '#6a6a66');
  for (const [bx, open] of [[8, false], [41, true], [74, false]]) { const w = 30;
    R(bx, 38, w, 4, '#8a8a84'); R(bx, 38, w, 1, '#a8a8a2'); R(bx, 42, 2, 32, '#6a6a66'); R(bx + w - 2, 42, 2, 32, '#6a6a66');
    if (!open) { R(bx + 2, 42, w - 4, 32, YEL.a); for (let y = 44; y < 74; y += 3) R(bx + 2, y, w - 4, 1, YEL.b); R(bx + 2, 72, w - 4, 2, YEL.c); }
    else { R(bx + 2, 42, w - 4, 32, '#1c1d22'); R(bx + 2, 42, w - 4, 2, YEL.c); R(bx + 6, 46, 18, 1, '#f8f8ee'); R(bx + 4, 47, 22, 6, 'rgba(255,250,220,0.08)'); R(bx + 2, 50, w - 4, 10, '#3a3830');
      R(bx + 2, 60, w - 4, 14, '#5a5e62'); R(bx + 4, 63, 22, 4, '#6a4e32'); R(bx + 4, 63, 22, 1, '#8c6a44'); R(bx + 8, 62, 12, 2, '#b8c0c8'); R(bx + 8, 62, 12, 1, '#d8e0e6'); R(bx + 19, 62, 2, 2, '#8a949c');
      R(bx + 4, 68, 22, 3, '#6a4e32'); R(bx + 7, 67, 13, 2, '#c88a40'); R(bx + 19, 67, 2, 2, '#a86a30'); R(bx + 2, 72, w - 4, 2, '#4a4e52'); } }
  R(0, 76, W, 1, 'rgba(0,0,0,0.3)'); R(2, 77, W - 2, 2, 'rgba(0,0,0,0.12)');
  return c;
}
function _concreteTile(v) { const [c, X] = mk(16, 16), R = RR(X); R(0, 0, 16, 16, CONC.a); for (let i = 0; i < 4; i++) R((v * 5 + i * 7) % 15, (v * 3 + i * 5) % 15, 2, 1, CONC.b); if (v % 2) R(0, 0, 16, 1, CONC.c); return c; }

export const fmBackWall = W => memo('wall' + W, () => _backWall(W));
export const fmShutter = (open = false) => memo('sh' + open, () => _shutter(open));
export const fmBanner = (t, w) => memo('ban' + t + w, () => _banner(t, w));
export const fmTube = () => memo('tube', _tubeLight);
export const fmFloor = (W, H) => memo('floor' + W + ':' + H, () => _floorTiles(W, H));
export const fmPallet = () => memo('pallet', _pallet);
export const fmLaid = (k, seed, flip = false) => memo('laid' + k + seed + flip, () => _laidFish(k, seed, flip));
export const fmTag = mine => memo('tag' + mine, () => _tag(mine));
export const fmStyro = n => memo('sty' + n, () => _styroStack(n));
export const fmCrates = n => memo('cr' + n, () => _blueCrates(n));
export const fmBucket = () => memo('bk', _bucket);
export const fmBox = () => memo('box', _standBox);
export const fmBell = () => memo('bell', _bell);
export const fmShed = () => memo('shed', _marketShed);
export const fmConcrete = v => memo('conc' + v, () => _concreteTile(v));
export const fmLaidFish = f => memo('lf' + f.id, () => { const K0 = fishLook(f), K = { ...K0, L: Math.round(K0.L * 0.6), D: Math.round(K0.D * 0.62) }, cv = document.createElement('canvas'); drawSide(cv, K, f.id, false); return cv; });   // Build 730: your own fish, laid out
export const fmPerson = (k, dir, frame = 0) => person(k, dir, frame);
/* 733: a chalk slate on its legs at the end of your row */
function _slate() { const [c, X] = mk(18, 22), R = RR(X); R(3, 14, 1, 8, '#5a3a1e'); R(14, 14, 1, 8, '#5a3a1e'); R(2, 21, 14, 1, 'rgba(0,0,0,0.25)'); R(0, 0, 18, 15, '#8c5a2b'); R(1, 1, 16, 13, '#2e3430'); R(1, 1, 16, 1, '#3e4640');
  FONT.drawText(X, 'YOUR', 2, 3, '#e8e8e0', 1, null); FONT.drawText(X, 'LOTS', 2, 9, '#e8e8e0', 1, null); return c; }
export const fmSlate = () => memo('slate', _slate);

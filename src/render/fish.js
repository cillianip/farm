// Build 723: the fish drawn, ported from the Fish Pond Prototype Cillian looked over (26 Dec): each kind from the side, from its own outline
// (the card's drawing: \"10 out of 10 better\"), and from above for the pond (a slim body, eyes both sides, shoulder fins, a travelling-wave tail).
// fishLook(f) gives a fish's own colours and pattern over its kind's shape. And the tub: a wooden tub of water with the fish in it.
import { makeCanvas } from './palette.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hsl = (h, s, l) => `hsl(${Math.round(((h % 360) + 360) % 360)},${Math.round(clamp(s, 0, 1) * 100)}%,${Math.round(clamp(l, 0, 1) * 100)}%)`;
const lerpPts = (pts, u) => { if (u <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i], t = (u - a) / (b - a), s = t * t * (3 - 2 * t); return va + (vb - va) * s; } return pts[pts.length - 1][1]; };

/* each kind: its side outline (top and bottom as a share of half its depth, nose to tail root), fins, colours; and its shape from above */
export const FISH_LOOKS = {
  trout:    { sL: 10, sD: 6, name: 'Trout', what: 'slim, spotted, a square tail; clear water only', L: 30, D: 10, top: [[0, .3], [.08, .62], [.3, 1], [.62, .86], [.86, .45], [1, .32]], bot: [[0, .28], [.12, .7], [.42, 1], [.75, .62], [1, .32]], tail: 'square', dorsal: [.36, .52, 2], adipose: true, h: 88, s: .32, l: .42, bh: 40, bl: .82, band: [350, .5, .62], spots: 'dark', fin: null, Lt: 13, Wt: 3.4, wpts: [[0, .4], [.1, .78], [.3, 1], [.6, .72], [.88, .3]] },
  salmon:   { sL: 10, sD: 6, name: 'Salmon', what: 'silver, a forked tail, the hooked jaw of a big one', L: 33, D: 10, top: [[0, .22], [.06, .5], [.32, 1], [.66, .82], [.88, .4], [1, .28]], bot: [[0, .3], [.12, .66], [.44, 1], [.78, .55], [1, .28]], tail: 'fork', dorsal: [.38, .52, 3], adipose: true, h: 205, s: .26, l: .52, bh: 210, bl: .9, spots: 'few', fin: null, Lt: 15, Wt: 3.6, wpts: [[0, .3], [.1, .72], [.32, 1], [.62, .72], [.9, .26]] },
  carp:     { sL: 9, sD: 8, name: 'Carp', what: 'deep and bronze, barbels, a long back fin; the starter', L: 28, D: 14, top: [[0, .26], [.1, .62], [.34, 1], [.6, .95], [.85, .5], [1, .34]], bot: [[0, .22], [.16, .62], [.46, .82], [.78, .55], [1, .34]], tail: 'fork', dorsal: [.3, .76, 3], barbel: 2, h: 38, s: .5, l: .42, bh: 45, bl: .7, scales: true, fin: [20, .5, .36], Lt: 13, Wt: 5, wpts: [[0, .5], [.1, .85], [.32, 1], [.62, .78], [.88, .3]] },
  perch:    { sL: 8, sD: 8, name: 'Perch', what: 'humped, a spiny back fin, dark bands, orange fins', L: 23, D: 13, top: [[0, .3], [.1, .66], [.3, 1], [.55, .9], [.84, .48], [1, .36]], bot: [[0, .28], [.16, .66], [.44, .86], [.78, .56], [1, .36]], tail: 'fork', dorsal: [.22, .5, 4], spiny: true, dorsal2: [.55, .74, 2], h: 78, s: .5, l: .46, bh: 55, bl: .78, bands: 6, fin: [14, .75, .5], Lt: 10, Wt: 4, wpts: [[0, .45], [.1, .82], [.3, 1], [.6, .74], [.88, .3]] },
  catfish:  { sL: 10, sD: 6, name: 'Catfish', what: 'flat broad head, long whiskers, no scales; fouls the water less', L: 31, D: 10, top: [[0, .5], [.1, .72], [.36, .88], [.7, .7], [.9, .44], [1, .38]], bot: [[0, .46], [.14, .9], [.48, .9], [.82, .55], [1, .38]], tail: 'round', dorsal: [.3, .4, 3], anal: true, whiskers: true, h: 215, s: .14, l: .36, bh: 40, bl: .74, fin: null, Lt: 14, Wt: 5.2, wpts: [[0, .78], [.1, 1], [.3, .95], [.62, .62], [.9, .26]] },
  sturgeon: { sL: 11, sD: 5, name: 'Sturgeon', what: 'long, a pointed snout, a shark\'s tail, rows of bony plates', L: 40, D: 9, top: [[0, .12], [.1, .5], [.3, .92], [.6, .8], [.86, .42], [1, .3]], bot: [[0, .1], [.14, .5], [.42, .82], [.78, .5], [1, .3]], tail: 'shark', dorsal: [.7, .8, 2], scutes: true, barbel: 4, h: 210, s: .1, l: .44, bh: 40, bl: .78, fin: null, Lt: 19, Wt: 4, wpts: [[0, .12], [.12, .6], [.34, 1], [.64, .72], [.9, .24]] },
  koi:      { name: 'Koi', what: 'a carp in white and orange; choice from birth', base: 'carp', h: 18, s: .85, l: .55, bh: 40, bl: .92, koi: true }
};
for (const k in FISH_LOOKS) if (FISH_LOOKS[k].base) FISH_LOOKS[k] = { ...FISH_LOOKS[FISH_LOOKS[k].base], ...FISH_LOOKS[k] };

/* ---------- the side view: a card, your hand, a pocket ---------- */
export function drawSide(cv, K, seed = 1, small = false) {   /* small: the 16-pixel pocket icon, drawn with fewer details, never the big one shrunk */
  const W = small ? 16 : 56, H = small ? 16 : 26, X = cv.getContext('2d'); cv.width = W; cv.height = H; X.clearRect(0, 0, W, H);
  const tailLen = small ? (K.tail === 'shark' ? 4 : 3) : K.tail === 'shark' ? 9 : 7, L = small ? K.sL : K.L, x0 = Math.round((W - L - tailLen) / 2) + (small && K.whiskers ? 1 : 0), cy = small ? 8 : 13, hd = (small ? K.sD : K.D) / 2;
  const grid = new Map(), set = (x, y, c, z = 1) => { const k = x + ',' + y; const o = grid.get(k); if (!o || o.z <= z) grid.set(k, { c, z }); };
  const solid = new Set(), mark = (x, y) => solid.add(x + ',' + y);
  const top = u => Math.round(hd * lerpPts(K.top, u)), bot = u => Math.round(hd * lerpPts(K.bot, u));
  const rnd = (i) => { const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return v - Math.floor(v); };
  const base = (dl = 0) => hsl(K.h, K.s, K.l + dl), belly = (dl = 0) => hsl(K.bh, K.s * 0.5, K.bl + dl), finC = (dl = 0) => K.fin ? hsl(K.fin[0], K.fin[1], K.fin[2] + dl) : hsl(K.h, K.s * 0.8, K.l - 0.06 + dl);
  /* fins first, under the body */
  if (K.dorsal) { const [a, b, ht0] = K.dorsal, ht = small ? Math.min(ht0, K.spiny ? 2 : 1) : ht0; for (let x = Math.round(x0 + a * L); x <= Math.round(x0 + b * L); x++) { const u = (x - x0) / L, t = (u - a) / Math.max(0.01, b - a); const h = K.spiny ? (x % 2 ? ht : ht - 1) : Math.round(ht * (t < 0.3 ? 0.6 + t * 1.3 : 1 - (t - 0.3) * 0.7)); for (let k = 1; k <= h; k++) { if (K.spiny && x % 2 === 0 && k === h) continue; set(x, cy - top(u) - k + 1, finC(k === h ? 0.08 : 0), 0); mark(x, cy - top(u) - k + 1); } } }
  if (K.dorsal2 && !small) { const [a, b, ht] = K.dorsal2; for (let x = Math.round(x0 + a * L); x <= Math.round(x0 + b * L); x++) { const u = (x - x0) / L; for (let k = 1; k <= ht; k++) { set(x, cy - top(u) - k + 1, finC(), 0); mark(x, cy - top(u) - k + 1); } } }
  if (K.adipose && !small) { const x = Math.round(x0 + 0.8 * L), u = 0.8; set(x, cy - top(u), finC(), 0); mark(x, cy - top(u)); }
  { const a = K.anal ? 0.55 : 0.68, b = K.anal ? 0.9 : 0.8; for (let x = Math.round(x0 + a * L); x <= Math.round(x0 + b * L); x++) { const u = (x - x0) / L; for (let k = 0; k < (small ? 1 : 2); k++) { set(x, cy + bot(u) + k, finC(), 0); mark(x, cy + bot(u) + k); } } }
  { const px = Math.round(x0 + 0.24 * L); for (let k = 0; k < (small ? 2 : 4); k++) { set(px + k, cy + Math.round(hd * 0.35) + Math.floor(k / 2), finC(-0.04), 3); } }   /* the pectoral fin, over the body */
  if (!small) { const px = Math.round(x0 + 0.5 * L); for (let k = 0; k < 3; k++) { set(px + k, cy + bot(0.5) + Math.floor(k / 2), finC(), 0); mark(px + k, cy + bot(0.5) + Math.floor(k / 2)); } }
  /* the tail */
  { const tx = x0 + L, root = top(1); for (let k = 0; k < tailLen; k++) { const t = k / (tailLen - 1);
      let up, dn; if (K.tail === 'shark') { up = Math.round(root + t * (small ? 3.5 : 7)); dn = Math.round(root * 0.6 + t * (small ? 1.2 : 2.5)); } else { const sp = Math.round(root + t * (small ? (K.tail === 'round' ? 1.6 : 2.4) : K.tail === 'round' ? 3.2 : 4.6)); up = sp; dn = sp; }
      for (let y = cy - up; y <= cy + dn; y++) { const off = Math.abs(y - cy); if (K.tail === 'fork' && k > tailLen * 0.45 && off < (k - tailLen * 0.45) * 0.9) continue; if (K.tail === 'round' && k === tailLen - 1 && off >= up - 1) continue; if (K.tail === 'square' && k === tailLen - 1 && off < 1) continue; set(tx + k, y, finC(y < cy ? 0.04 : -0.04), 0); mark(tx + k, y); } } }
  /* the body */
  for (let x = x0; x < x0 + L; x++) { const u = (x - x0) / L, t = top(u), b = bot(u);
    for (let y = cy - t; y <= cy + b; y++) { const fromTop = (y - (cy - t)) / Math.max(1, t + b); let c;
      if (fromTop > 0.62) c = belly(fromTop > 0.85 ? -0.05 : 0); else c = base(fromTop < 0.18 ? -0.07 : fromTop < 0.4 ? 0 : 0.07);
      if (K.koi) { const n = rnd(Math.floor(x / 4) * 7 + Math.floor((y + 20) / 4) * 3); c = fromTop < 0.7 && n < 0.45 ? hsl(K.h, K.s, K.l + (fromTop < 0.2 ? -0.06 : 0)) : hsl(40, 0.2, fromTop < 0.2 ? 0.86 : 0.94); }
      set(x, y, c, 2); mark(x, y); }
    if (K.bands && u > 0.18 && u < 0.86 && Math.floor((u - 0.18) * (small ? 3 : K.bands) * 1.5) % 2 === 0) for (let y = cy - t + 1; y < cy + b * 0.3; y++) set(x, y, base(-0.16), 2);
    if (K.band && u > 0.14 && u < 0.95) { set(x, cy, hsl(...K.band), 2); if (u > 0.25 && u < 0.8) set(x, cy + 1, hsl(K.band[0], K.band[1], K.band[2] + 0.06), 2); }
    if (K.spots === 'dark' && u > 0.15 && rnd(x * 3) < (small ? 0.3 : 0.4)) set(x, cy - Math.round(t * (0.2 + rnd(x) * 0.6)), base(-0.22), 2);
    if (K.spots === 'few' && u > 0.3 && u < 0.7 && rnd(x * 5) < 0.25) set(x, cy - Math.round(t * 0.6), base(-0.2), 2);
    if (K.scales && u > 0.18 && u < 0.92) for (let y = cy - t + 2; y < cy + b - 1; y++) if ((x + y * 2) % (small ? 5 : 4) === 0) set(x, y, base(0.1), 2);
    if (K.scutes && u > 0.12 && u < 0.95 && x % 3 === 0) { set(x, cy - t + 1, hsl(K.h, 0.08, 0.72), 2); set(x, cy - 1, hsl(K.h, 0.08, 0.68), 2); }
    if (!small && !K.band && !K.scutes && u > 0.22 && u < 0.95 && x % 2 === 0) set(x, cy - 1, base(0.12), 2);   /* the lateral line */
  }
  /* the gill line, the eye, the mouth, whiskers */
  if (!small) { const gx = Math.round(x0 + 0.2 * L); for (let y = cy - top(0.2) + 2; y < cy + bot(0.2) - 1; y++) set(gx + (y > cy ? 1 : 0), y, base(-0.15), 2); }
  { const ex = Math.round(x0 + (K.tail === 'shark' ? 0.12 : 0.09) * L), ey = cy - Math.max(1, Math.round(top(0.09) * 0.35)); set(ex, ey, '#1a1410', 4); if (!small) set(ex, ey - 1, '#f4f1ea', 4); }
  set(x0, cy + 1, base(-0.3), 2);
  if (K.barbel) for (let k = 1; k <= (small ? 1 : K.barbel); k++) set(x0 + 1 - Math.floor(k / 2), cy + 1 + k, base(-0.2), 3);
  if (K.whiskers) { for (let k = 1; k <= (small ? 2 : 6); k++) set(x0 - k, cy + Math.floor(k / 2), base(-0.25), 3); for (let k = 1; k <= (small ? 1 : 4); k++) set(x0 + 1 - k, cy + 2 + k, base(-0.25), 3); }
  /* the outline, in the fish's own deep shade, round everything drawn */
  const ink = hsl(K.h, Math.min(0.6, K.s + 0.1), Math.max(0.1, K.l - 0.26));
  for (const k of solid) { const [x, y] = k.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (x + dx) + ',' + (y + dy); if (!solid.has(n) && !grid.has(n)) set(x + dx, y + dy, ink, 1); } }
  for (const [k, v] of grid) { const [x, y] = k.split(',').map(Number); X.fillStyle = v.c; X.fillRect(x, y, 1, 1); }
}

/* ---------- from above: the pond ---------- */
/* a fish from above: a spindle with eyes on both sides, small fins at the shoulders, a spine line, a thin tail fan.
   It bends as it swims: a wave runs from the shoulders to the tail, eight steps, each fish on its own beat */
const TOPC = new Map();
const TOPW = { def: [[0, .34], [.06, .68], [.2, .94], [.34, 1], [.55, .82], [.75, .52], [.9, .3], [1, .2]], carp: [[0, .4], [.06, .74], [.2, .97], [.36, 1], [.56, .86], [.76, .55], [.9, .3], [1, .2]], catfish: [[0, .86], [.06, 1], [.2, .98], [.42, .74], [.7, .44], [.9, .26], [1, .18]], sturgeon: [[0, .1], [.1, .42], [.28, .86], [.42, 1], [.64, .7], [.85, .38], [1, .2]] };
export function topSprite(K, kind, scale, dir, wig) {
  const key = kind + ':' + scale + ':' + dir + ':' + wig; if (TOPC.has(key)) return TOPC.get(key);
  const Lt = K.Lt * scale * 1.25, Wt = K.Wt * scale * 1.6, tail = Lt * (K.tail === 'shark' ? 0.24 : 0.2), N = Math.ceil(Lt * 1.6) + 6, cv = makeCanvas(1, 1)[0]; cv.width = N; cv.height = N; const X = cv.getContext('2d');
  const a = dir / 32 * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a), c = N / 2, pts = TOPW[kind] || TOPW[K.base] || TOPW.def, ph = wig / 8 * Math.PI * 2;
  const body = new Map(), fins = new Map();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const rx = x + 0.5 - c, ry = y + 0.5 - c, along = rx * dx + ry * dy, u = (Lt * 0.5 - along) / Lt; if (u < -0.02 || u > 1 + tail / Lt) continue;
    const bend = Math.sin(ph - u * 2.6) * Math.pow(Math.max(0, u - 0.2), 1.6) * Lt * 0.16, across = (-rx * dy + ry * dx) - bend, ab = Math.abs(across);
    if (u <= 1) { const hw = Wt / 2 * lerpPts(pts, u); if (ab <= hw) { const t = ab / Math.max(0.7, hw); body.set(x + ',' + y, { u, t, side: Math.sign(across) }); continue; }
      if (u > 0.2 && u < 0.32 && ab <= hw + Math.max(1.2, Wt * 0.22) * (1 - Math.abs(u - 0.26) / 0.06)) fins.set(x + ',' + y, 1); }
    else { const t = (u - 1) / (tail / Lt), hw = Wt * (0.08 + t * (K.tail === 'round' ? 0.28 : 0.36)); if (ab <= hw && !(K.tail === 'fork' && t > 0.55 && ab < (t - 0.55) * Wt * 0.6) && !(K.tail === 'shark' && across > 0 && t > 0.35)) fins.set(x + ',' + y, 2); }
  }
  const finC = K.fin ? hsl(K.fin[0], K.fin[1] * 0.8, K.fin[2]) : hsl(K.h, K.s * 0.7, K.l + 0.06);
  for (const [k] of fins) { if (body.has(k)) continue; const [x, y] = k.split(',').map(Number); X.fillStyle = finC; X.fillRect(x, y, 1, 1); }
  const edge = hsl(K.h, Math.min(0.55, K.s + 0.05), Math.max(0.12, K.l - 0.18));
  let eyes = [];
  for (const [k, v] of body) { const [x, y] = k.split(',').map(Number); const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ex, ey]) => !body.has((x + ex) + ',' + (y + ey)));
    let col; if (nb) col = edge; else { let l = K.l + (v.t > 0.5 ? 0.06 : 0) - (v.t < 0.3 && v.u > 0.12 && v.u < 0.85 ? 0.1 : 0); col = hsl(K.h, K.s, l);
      if (K.koi) { const n = Math.sin(Math.floor(v.u * 7) * 4.1 + v.side * 2.3 + 1.7) * 0.5 + 0.5; col = n > 0.4 ? hsl(K.h, K.s, K.l - 0.02 + (v.t > 0.5 ? 0.05 : 0)) : hsl(40, 0.2, v.t < 0.3 ? 0.86 : 0.93); }
      if (K.bands && v.u > 0.2 && v.u < 0.82 && Math.floor(v.u * K.bands * 1.4) % 2 === 0) col = hsl(K.h, K.s, K.l - 0.17);
      if (K.scutes && v.t < 0.3 && Math.floor(v.u * Lt) % 2 === 0) col = hsl(K.h, 0.08, 0.64);
      if (K.spots === 'dark' && v.u > 0.2 && ((x * 7 + y * 3) % 9 === 0)) col = hsl(K.h, K.s, K.l - 0.2); }
    if (Math.abs(v.u - 0.1) < 0.045 && v.t > 0.5 && nb === false) eyes.push([x, y, v.side]);
    X.fillStyle = col; X.fillRect(x, y, 1, 1); }
  if (K.whiskers) { const hx = c + dx * Lt * 0.5, hy = c + dy * Lt * 0.5, wc = hsl(K.h, K.s, Math.max(0.1, K.l - 0.15)); X.globalAlpha = 0.75; for (const side of [-1, 1]) for (let k = 0; k <= Math.round(2 * scale); k++) { const fx = Math.round(hx - dx * (k * 1.1 - 0.5) - dy * side * (Wt * 0.42 + k * 0.45)), fy = Math.round(hy - dy * (k * 1.1 - 0.5) + dx * side * (Wt * 0.42 + k * 0.45)); if (fx >= 0 && fy >= 0 && fx < N && fy < N && !body.has(fx + ',' + fy)) { X.fillStyle = wc; X.fillRect(fx, fy, 1, 1); } } X.globalAlpha = 1; }   /* 726: whiskers from the mouth's corners trailing back beside the head (sticking out sideways they read as legs) */
  for (const side of [-1, 1]) { const e = eyes.filter(p => p[2] === side).sort((p, q) => Math.abs(p[0] - c) - Math.abs(q[0] - c))[0]; if (e) { X.fillStyle = '#1a1410'; X.fillRect(e[0], e[1], 1, 1); } }
  TOPC.set(key, cv); return cv;
}
/* fry: a sliver of silver with two eye dots, no fins to speak of */
export function frySprite(dir, kind = 'carp', K = FISH_LOOKS[kind]) { return topSprite({ ...K, l: Math.min(0.78, K.l + 0.18), s: K.s * 0.55, spots: null, bands: 0, scutes: false, koi: false }, 'fry-' + kind, 0.55, dir, 2); }

// a fish's own look over its kind's shape: its colours, its pattern, a trait
export function fishLook(f) {
  const K0 = FISH_LOOKS[f.k] || FISH_LOOKS.carp, K = { ...K0, h: f.hue, s: f.sat, l: f.light, bh: K0.bh, spots: null, bands: 0, band: null, koi: false };
  if (f.pattern === 'spotted') K.spots = 'dark'; else if (f.pattern === 'banded') K.bands = 6; else if (f.pattern === 'striped') K.band = [f.hue2, 0.5, 0.62]; else if (f.pattern === 'mottled') K.koi = true;
  if (f.fins === 'long' && !K.dorsal2) K.dorsal = [K0.dorsal[0], Math.min(0.8, K0.dorsal[1] + 0.12), K0.dorsal[2] + 1];
  if (f.traits?.golden) Object.assign(K, { h: 45, s: 0.9, l: 0.58 }); else if (f.traits?.albino) Object.assign(K, { s: 0.12, l: 0.86 }); else if (f.traits?.rainbow) Object.assign(K, { s: 0.85, l: 0.55 }); else if (f.traits?.glowing) Object.assign(K, { s: 0.8, l: 0.66 });
  return K;
}
// the tub (16 x 16): wooden staves round a ring of water, the fish in it seen from above
const TUB = new Map();
export function tubSprite(n = 0, looks = []) {
  const key = n + ':' + looks.map(L => Math.round(L.h) + ',' + Math.round(L.l * 100)).join(';'); if (TUB.has(key)) return TUB.get(key);
  const [cv, X] = makeCanvas(16, 16), R = (x, y, w, h, c) => { X.fillStyle = c; X.fillRect(x, y, w, h); };
  R(2, 13, 13, 2, 'rgba(30,20,10,0.22)');
  R(2, 4, 12, 10, '#3b2314'); R(3, 5, 10, 8, '#8c5a2b'); R(3, 9, 10, 1, '#6a4220'); R(3, 5, 1, 8, '#b07a3e'); R(12, 5, 1, 8, '#6a4220');   /* the staves and a hoop */
  R(3, 3, 10, 3, '#3b2314'); R(4, 3, 8, 2, '#4f8f9a'); R(4, 3, 8, 1, '#7fc0c8');   /* the rim, the water in it */
  for (let i = 0; i < Math.min(n, 3); i++) { const L = looks[i] || { h: 38, s: 0.5, l: 0.42 }; R(5 + i * 2, 4, 2, 1, `hsl(${Math.round(L.h)},${Math.round(L.s * 100)}%,${Math.round(Math.min(0.8, L.l + 0.05) * 100)}%)`); }
  TUB.set(key, cv); return cv;
}

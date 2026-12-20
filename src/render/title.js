// The title screen's own scene (Build 119): golden hour over the farm you won, drawn for the title rather than borrowed
// from the farm, so a brand-new farm has it too. Built from the game's own sprites (house, well, trees, grass, soil,
// crops) in the save's season, with a banded pixel sky, a low sun, drifting clouds, hazy hills, a path, a fence, pollen
// (or snow) and the odd bird. Everything is placed in world pixels (CONFIG.scale screen pixels each).
import { CONFIG } from '../config.js';
import { festive } from '../festive.js';   // Build 622
import { houseSprite, wellSprite, treeSprite, grassTile, soilTile, birdSprite, coverSprite, playerSprite } from './sprites.js';
import { cropSprite } from './crops.js';
import { skyImage } from './intro.js';   // Build 577: the same dithered sky as the opening

const SKY = [   // top to the horizon, by season
  ['#2a3566', '#38467e', '#52619a', '#7f7cae', '#b98ca8', '#e2a28e', '#f2be86', '#f8d79a'],
  ['#24305e', '#34437a', '#4c5b94', '#7b77a8', '#b88aa6', '#e3a08f', '#f2bd86', '#f8d79a'],
  ['#2b2a55', '#423e70', '#64588a', '#93699a', '#c47c86', '#e1906c', '#eeaa62', '#f4c77c'],
  ['#1f2a4d', '#2c3b66', '#43557f', '#6a7aa0', '#9aa6c2', '#c9c3d6', '#e8d6d6', '#f4e6dc'],
];
const HILLS = [['#8f86b4', '#6f8a8c'], ['#8a7aa6', '#5f7f86'], ['#8d6f8f', '#7d6f6a'], ['#a6add0', '#8592b0']];   // far, near
const CROPS = ['Carrot', 'Tomato', 'Pumpkin', 'Sweetcorn', 'Turnip', 'Lavender'];

export function drawTitleScene(ctx, vw, vh, now, season = 0, species = {}) {
  const u = CONFIG.scale, W = Math.ceil(vw / u), H = Math.ceil(vh / u), t = now / 1000, winter = season === 3;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x) * u, Math.round(y) * u, Math.max(1, Math.round(w)) * u, Math.max(1, Math.round(h)) * u); };
  const img = (im, x, y, w = im.width, h = im.height) => ctx.drawImage(im, Math.round(x) * u, Math.round(y) * u, w * u, h * u);
  const hz = Math.round(H * 0.52), sky = SKY[season] || SKY[0];
  ctx.drawImage(skyImage(sky, W, hz), 0, 0, W * u, hz * u);   // Build 577: the eight bands as one dithered gradient, no seams
  // the sun, low behind the hills, with a soft halo
  const sx = W * 0.64, sy = hz - 12;
  for (const [r, c] of [[24, 'rgba(255,224,160,0.18)'], [19, 'rgba(255,224,160,0.28)'], [15, '#ffe6a8'], [11, '#fff3cf']]) { ctx.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); ctx.fillRect(Math.round(sx - w) * u, Math.round(sy + y) * u, (2 * w + 1) * u, u); } }
  // clouds drifting right, lit from below by the low sun
  for (let i = 0; i < 6; i++) {
    const span = W + 80, cx = ((i * 97 + t * (2.2 + i * 0.6)) % span) - 40, cy = 14 + (i * 37) % Math.max(20, hz * 0.55), k = 0.7 + (i % 3) * 0.25;
    for (const [dx, dy, r] of [[0, 0, 7], [9, -3, 8], [18, 0, 6], [-8, 1, 5], [26, 2, 4]]) {
      const rr = Math.round(r * k); for (let y = -rr; y <= rr; y++) { const w = Math.floor(Math.sqrt(rr * rr - y * y)); R(cx + dx * k - w, cy + dy * k + y, 2 * w + 1, 1, y > rr * 0.35 ? (winter ? '#c9c3d6' : '#e8b7a8') : (winter ? '#eef0f6' : '#fbe4cf')); }
    }
  }
  // two hazy ridges of hills
  const [far, near] = HILLS[season] || HILLS[0];
  for (let x = 0; x < W; x++) { const y1 = hz - 16 + Math.sin(x * 0.034) * 5 + Math.sin(x * 0.011 + 1) * 7; R(x, y1, 1, hz - y1 + 1, far); }
  for (let x = 0; x < W; x++) { const y2 = hz - 7 + Math.sin(x * 0.05 + 2) * 4 + Math.sin(x * 0.019) * 3; R(x, y2, 1, hz - y2 + 1, near); }
  // the forest along the horizon, pushed back by the evening haze
  for (let x = -12, i = 0; x < W + 12; x += 11, i++) img(treeSprite(i % 3, season), x, hz - 27 + ((i * 7) % 4));
  ctx.fillStyle = winter ? 'rgba(201,195,214,0.35)' : 'rgba(226,160,142,0.30)'; ctx.fillRect(0, (hz - 32) * u, W * u, 32 * u);
  // the meadow, in the game's own grass for the season
  for (let y = hz - 2, j = 0; y < H; y += 16, j++) for (let x = 0, i = 0; x < W; x += 16, i++) img(grassTile((i * 7 + j * 13 + ((i * i + j) % 5)) % 8, season), x, y);
  ctx.fillStyle = 'rgba(255,200,130,0.10)'; ctx.fillRect(0, hz * u, W * u, (H - hz) * u);   // the evening light on it
  // the house and the well, and the path from the door down toward you
  const hx = Math.round(W * 0.34) - 48, base = hz + 44, doorX = hx + 47, fenceY = H - 13;
  // the path: straight down from the door, widening evenly toward you, to a gate in the fence
  const path = winter ? ['#d9d4cf', '#c3bdb8', '#ece8e3'] : ['#b48a5a', '#9c7347', '#c49a6a'];
  const pathW = y => 10 + (y - base) / Math.max(1, H - base) * 16;
  for (let y = base - 2; y < H; y++) { const w = pathW(y), x0 = doorX - w / 2; R(x0, y, w, 1, path[0]); R(x0, y, 1, 1, path[1]); R(x0 + w - 1, y, 1, 1, path[1]); if ((y * 7) % 5 === 0) R(x0 + 2 + ((y * 13) % Math.max(1, Math.round(w - 4))), y, 1, 1, (y % 3) ? path[1] : path[2]); }
  img(houseSprite(festive(), Math.floor(t * 2.2)), hx, base - 120);   // Build 622: with its Christmas lights in season
  if (!winter || true) for (let i = 0; i < 5; i++) {   // Build 577: smoke from the chimney, puffs rising and thinning
    const k = (t * 0.22 + i * 0.2) % 1, px = hx + 67 + Math.sin(k * 5 + i * 1.3) * 2 + k * 7, py = base - 122 - k * 26, r = 1 + Math.round(k * 2.2);
    ctx.fillStyle = `rgba(236,230,224,${(0.55 * (1 - k)).toFixed(2)})`; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); ctx.fillRect(Math.round(px - w) * u, Math.round(py + y) * u, (2 * w + 1) * u, u); }
  }
  { const wv = t % 9, pose = wv < 2.4 ? (Math.floor(t * 5) % 2 ? 'wave2' : 'wave') : 'idle'; img(playerSprite('down', 0, pose), doorX - 8, base - 24); }   // Build 577: the farmer in the doorway, waving now and then
  img(wellSprite(0), hx + 112, base - 30);
  // two fields of furrowed rows either side of the path: rows of different lengths, crops along them, grass over the edges
  const crops = CROPS.map(n => Object.values(species).find(sp => sp.name === n)).filter(Boolean);
  const field = (x0, y0, rows, len, off, flip) => {
    for (let r = 0; r < rows; r++) {
      const y = y0 + r * 15, L = len - ((r * 7 + off) % 3) * 12, xs = flip ? x0 + len - L : x0;
      R(xs - 2, y + 9, L + 4, 4, '#6b4a2c'); R(xs, y + 8, L, 3, '#7e5634'); R(xs, y + 8, L, 1, '#8f6640');                       // the furrow
      for (let x = xs + 3; x < xs + L - 8; x += 17) { const sp = crops[(r * 3 + Math.floor(x / 12) + off) % Math.max(1, crops.length)]; if (sp) { const im = cropSprite(sp, winter ? 2 : (r + Math.floor(x / 12)) % 4 === 0 ? 2 : 3, Math.floor(x / 17)); img(im, x - 2 - (im.width - 16) / 2, y - 3 - (im.height - 16) / 2); }   /* Build 566 */ if (winter) img(coverSprite((r + x) % 3), x - 2, y - 3); }
      for (let x = xs - 3; x < xs + L + 3; x += 3) if ((x * 5 + r) % 4 === 0) R(x, y + 12 + ((x + r) % 2), 1, 2, winter ? '#c3cfdb' : '#5f9a44');   // grass over the edge
    }
  };
  field(doorX - 24 - 104, fenceY - 32, 2, 104, 0, true); field(doorX + 24, fenceY - 32, 2, 104, 1, false);
  // the fence, with a gate where the path meets it
  const gx0 = Math.round(doorX - pathW(H) / 2) - 2, gx1 = Math.round(doorX + pathW(H) / 2) + 2;
  for (let x = 0; x < W; x += 12) if (x + 2 < gx0 || x > gx1) { R(x, fenceY, 2, 11, '#6b4423'); R(x, fenceY, 2, 1, '#8c5a2b'); }
  for (const [a, b] of [[0, gx0], [gx1, W]]) { R(a, H - 10, b - a, 2, '#8c5a2b'); R(a, H - 6, b - a, 2, '#6b4423'); }
  for (const gx of [gx0 - 3, gx1 + 1]) { R(gx, fenceY - 4, 3, 15, '#5a3a1e'); R(gx, fenceY - 4, 3, 1, '#8c5a2b'); R(gx - 1, fenceY - 5, 5, 1, '#3b2314'); }   // the gateposts
  R(gx1 + 4, H - 11, 12, 2, '#8c5a2b'); R(gx1 + 4, H - 6, 12, 2, '#6b4423'); R(gx1 + 6, H - 11, 1, 7, '#6b4423'); R(gx1 + 12, H - 11, 1, 7, '#6b4423');   // the gate, swung open
  // pollen drifting in the warm light (snow in winter), and now and then a bird crossing the sky
  const flakes = winter || festive();   // Build 622: snow at Christmas whatever the farm's season
  for (let i = 0; i < 34; i++) {
    const ph = i * 1.7, x = ((i * 53 + t * (flakes ? 4 : 6) + Math.sin(t * 0.7 + ph) * 6) % W + W) % W;
    const y = flakes ? ((i * 31 + t * 9) % H) : hz + 4 + ((i * 29 - t * 3) % (H - hz - 10) + (H - hz - 10)) % (H - hz - 10);
    const a = flakes ? 0.85 : 0.35 + 0.35 * Math.sin(t * 2 + ph);
    ctx.fillStyle = flakes ? `rgba(255,255,255,${a})` : `rgba(255,236,170,${a.toFixed(2)})`; ctx.fillRect(Math.round(x) * u, Math.round(y) * u, u, u);
  }
  const bt = t % 14; if (bt < 7) { const bx = -16 + bt / 7 * (W + 32), by = hz * 0.32 + Math.sin(bt * 3) * 3; img(birdSprite(Math.floor(t * 6) % 2), bx, by); }
  // a soft darkening at the edges, to hold the eye in the middle
  const g = ctx.createRadialGradient(vw / 2, vh * 0.55, Math.min(vw, vh) * 0.35, vw / 2, vh * 0.55, Math.max(vw, vh) * 0.75);
  g.addColorStop(0, 'rgba(20,12,30,0)'); g.addColorStop(1, 'rgba(20,12,30,0.45)'); ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
}

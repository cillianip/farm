// Cosy limited palette + colour helpers.
export const PAL = {
  grass: "#6f9e52", grass2: "#78a85a", grass3: "#66924a", grassDark: "#507a3a", grassUnowned: "#577f40",   // Build 568: muted ground, so the produce is the brightest thing on it
  soil: '#7f5737', soilDark: '#64432a', soilWet: '#5a3b22', soilWetDark: '#45301a',
  path: '#b39f72', pathStone: '#a08a5e',   // Build 570: with the muted ground water: '#4f8fcf', waterLight: '#7fb4e6', waterDark: '#3f72a8',
  wood: '#8c5a2b', woodDark: '#6a4220', woodLight: '#b07a3e', roof: '#b84a3c', roofDark: '#8f3730', wall: '#f1e2c2', wallDark: '#d6c3a0',
  window: '#9bd3ee', door: '#5a3a1e', metal: '#8b93a6', metalDark: '#5c6273', metalLight: '#c2c8d6', glass: '#bfe9f7',
  skin: '#f1c7a1', hair: '#5a3a1e', hat: '#c98f3c', hatBand: '#8f5a1f', shirt: '#4b7fc4', shirtDark: '#3a63a0', pants: '#4a3b6b', boots: '#3a2a1a',
  outline: '#2a1f14', white: '#ffffff', black: '#000000', gold: '#f6c453', withered: '#8a7b63', witheredDark: '#5e5343',
  fence: '#a97c4a',
};
export function hsl(h, s, l, a = 1) { return `hsla(${Math.round(((h % 360) + 360) % 360)},${Math.round(s * 100)}%,${Math.round(l * 100)}%,${a})`; }
// a 2D pixel drawer around a canvas context (1 unit = 1 pixel)
export function pixelDrawer(ctx) {
  return {
    ctx,
    px(x, y, c) { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, 1, 1); },
    rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, w | 0, h | 0); },
    line(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) this.px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); },
    disc(cx, cy, r, c) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.5) this.px(cx + x, cy + y, c); },
  };
}
// Build 569: the outline rule. A thing or a creature gets a one-pixel outline in its own dark colour: the mean of its
// opaque pixels, taken down to a deep shade of the same hue. Ground and plants never get one. Browser only (reads pixels).
export function ownOutline(ctx, w, h) {
  if (!ctx.getImageData) return;
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  let n = 0, r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] >= 128) { n++; r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  if (!n) return;
  r /= n * 255; g /= n * 255; b /= n * 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dlt = mx - mn, s = dlt ? dlt / (1 - Math.abs(2 * l - 1)) : 0;
  let hue = 0; if (dlt) { hue = mx === r ? ((g - b) / dlt) % 6 : mx === g ? (b - r) / dlt + 2 : (r - g) / dlt + 4; hue = (hue * 60 + 360) % 360; }
  const colour = hsl(hue, Math.min(0.55, s), 0.17, 0.92);
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] >= 128;
  ctx.fillStyle = colour;
  const clear = (x, y) => d[(y * w + x) * 4 + 3] === 0;   // Build 571: the line goes only on empty pixels, never over a soft drop shadow
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (clear(x, y) && (solid(x + 1, y) || solid(x - 1, y) || solid(x, y + 1) || solid(x, y - 1))) ctx.fillRect(x, y, 1, 1);
}
// Build 603: the two marks every 24-pixel icon shares (the dishes since 601, the raw goods since 603): the farm's label,
// cream paper with a green band and a line of writing; and the soft two-row shadow the thing stands on
export const LABEL = (P, x, y, w = 10) => { P.rect(x, y, w, 4, '#f5e6c3'); P.rect(x, y, w, 1, '#4a7f3a'); P.rect(x + 2, y + 2, w - 4, 1, '#8a6a3a'); P.rect(x, y + 3, w, 1, '#e4d2aa'); };
export const SHADOW = (P, x, w, y = 21) => { P.rect(x, y, w, 1, 'rgba(30,20,10,0.28)'); P.rect(x + 1, y + 1, w - 2, 1, 'rgba(30,20,10,0.12)'); };
export function makeCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

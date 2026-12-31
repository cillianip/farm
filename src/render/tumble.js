// Build 830: flat on your face: over in a quarter second, a puff where the face lands, stars round the head, then up again. `img` is the
// farmer from the side, (cx, feet) where they stand, in screen pixels at `u` to an art pixel; `t` seconds in, of `secs`
export function drawFallen(ctx, img, cx, feet, u, left, t, secs) {
  const s = left ? -1 : 1, W = img.width * u, H = img.height * u, up = secs - 0.25, k = t < 0.24 ? (t / 0.24) ** 2 : t > up ? Math.max(0, 1 - (t - up) / 0.25) : 1;
  ctx.save(); ctx.translate(cx, feet); ctx.rotate(k * Math.PI / 2 * s); ctx.drawImage(img, -W / 2, -H, W, H); ctx.restore();
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(cx / u + s * x - (s < 0 ? w : 0)) * u, Math.round(feet / u + y) * u, w * u, h * u); };
  if (t > 0.22 && t < 0.75) { const q = (t - 0.22) / 0.53; ctx.globalAlpha = 0.9 * (1 - q); for (const [x, y] of [[0, 0], [3, -2], [-2, -3], [5, -1]]) R(img.height - 2 + x + q * 4, y - q * 3, 2, 2, '#e1d6be'); ctx.globalAlpha = 1; }
  if (t > 0.35 && t < up) for (let i = 0; i < 3; i++) { const a = t * 5 + i * Math.PI * 2 / 3, x = img.height - 7 + Math.cos(a) * 7, y = -14 + Math.sin(a) * 2.5, c = Math.sin(a) > 0 ? '#ffe27a' : '#d9a52e'; R(x, y - 1, 1, 3, c); R(x - 1, y, 3, 1, c); R(x, y, 1, 1, '#fffbe0'); }
}

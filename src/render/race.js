// Build 479: the race, from the saddle. The track scrolls under your horse; the field runs beside you in lanes; the bar at
// the top shows the whole race and your stamina; a count, then off; the placings over it all when it is run.
import { drawText, textWidth } from './font.js';
import { horseSprite } from './sprites.js';

const ez = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const tw = (t, s) => textWidth(t, s);
export function drawRace(ctx, vw, vh, R, now, opts = {}) {
  const lead = R.horses.slice().sort((a, b) => b.x - a.x)[0], u = opts.u || 3, me = R.you >= 0 ? R.horses[R.you] : lead, ppu = Math.max(3, vw / 56), trackTop = Math.round(vh * 0.40), n = R.horses.length, lh = Math.min(Math.round(21 * u), Math.floor((vh - trackTop - 30 * u) / n)), trackH = lh * n + 8 * u, mid = Math.floor(n / 2), laneOf = i => i === R.you ? mid : i < mid ? i : i + 1;   // you in the middle lane, the field round you
  const camX = me.x, sx = x => Math.round(vw * 0.34 + (x - camX) * ppu), soft = R.going === 'soft';
  // the sky, the far hedge, the grass
  const sky = ctx.createLinearGradient(0, 0, 0, trackTop); sky.addColorStop(0, soft ? '#8d99a6' : '#9fd0ee'); sky.addColorStop(1, soft ? '#b9c0c6' : '#dff0f8'); ctx.fillStyle = sky; ctx.fillRect(0, 0, vw, trackTop);
  ctx.fillStyle = '#4f7a3a'; ctx.fillRect(0, trackTop - 14 * u, vw, 14 * u); ctx.fillStyle = '#3e6330'; for (let x = -((camX * ppu * 0.3) % (18 * u)); x < vw; x += 18 * u) ctx.fillRect(Math.round(x), trackTop - 20 * u, 12 * u, 8 * u);   // the hedge
  ctx.fillStyle = soft ? '#6f8a44' : '#7faa4c'; ctx.fillRect(0, trackTop, vw, trackH); ctx.fillStyle = soft ? '#5f7a3a' : '#6f9a40'; for (let x = -((camX * ppu) % (16 * u)); x < vw; x += 16 * u) ctx.fillRect(Math.round(x), trackTop, 2 * u, trackH);   // the going
  ctx.fillStyle = '#5a8a3c'; ctx.fillRect(0, trackTop + trackH, vw, vh - trackTop - trackH);
  // the rails and their posts; the boards counting down the lengths; the line
  for (const ry of [trackTop - 2 * u, trackTop + trackH]) { ctx.fillStyle = '#f4f0e6'; ctx.fillRect(0, ry, vw, 2 * u); for (let x = -((camX * ppu) % (8 * ppu)); x < vw; x += 8 * ppu) ctx.fillRect(Math.round(x), ry - 5 * u, 2 * u, 7 * u); }
  for (let d = 50; d < R.len; d += 50) { const x = sx(d); if (x < -30 || x > vw + 30) continue; const t = String(R.len - d); ctx.fillStyle = '#2b2420'; ctx.fillRect(x - u, trackTop - 14 * u, 2 * u, 12 * u); ctx.fillStyle = '#f4f0e6'; ctx.fillRect(x - 7 * u, trackTop - 20 * u, 14 * u, 7 * u); drawText(ctx, t, x - Math.round(tw(t, u) / 2), trackTop - 18 * u, '#2b2420', u); }
  { const x = sx(R.len); if (x > -40 && x < vw + 40) { for (let y = trackTop - 24 * u; y < trackTop + trackH; y += 4 * u) { ctx.fillStyle = (Math.floor(y / (4 * u)) % 2) ? '#2b2420' : '#f4f0e6'; ctx.fillRect(x - u, y, 3 * u, 4 * u); } ctx.fillStyle = '#b8322a'; ctx.fillRect(x - 10 * u, trackTop - 30 * u, 20 * u, 7 * u); drawText(ctx, 'LINE', x - Math.round(tw('LINE', u) / 2), trackTop - 28 * u, '#f4f0e6', u); } }
  // the field, a lane each
  R.horses.forEach((h, i) => {
    const x = sx(h.x), y = trackTop + 6 * u + laneOf(i) * lh, gait = h.v > 0 && !R.done ? Math.floor(h.x / 1.6) % 2 : 0, img = horseSprite(h.you ? (opts.look ?? 0) : (i * 2) % 6, gait, 'mare');
    if (x < -40 * u || x > vw + 40 * u) return;
    ctx.fillStyle = 'rgba(30,20,10,0.22)'; ctx.fillRect(x - 10 * u, y + 15 * u, 22 * u, 3 * u);
    ctx.drawImage(img, x - 13 * u, y, 26 * u, 17 * u);
    if (h.you && opts.rider) ctx.drawImage(opts.rider, x - 6 * u, y - 13 * u, 16 * u, 22 * u);
    else if (h.you) { ctx.fillStyle = '#f0c040'; ctx.fillRect(x - 3 * u, y - 4 * u, 6 * u, 8 * u); ctx.fillStyle = '#f0d8b8'; ctx.fillRect(x - 2 * u, y - 7 * u, 4 * u, 3 * u); ctx.fillStyle = '#f0c040'; ctx.fillRect(x - 3 * u, y - 8 * u, 6 * u, 2 * u); }   // your jockey, in your yellow
    else { ctx.fillStyle = h.silks; ctx.fillRect(x - 3 * u, y - 4 * u, 6 * u, 8 * u); ctx.fillStyle = '#f0d8b8'; ctx.fillRect(x - 2 * u, y - 7 * u, 4 * u, 3 * u); ctx.fillStyle = h.silks; ctx.fillRect(x - 3 * u, y - 8 * u, 6 * u, 2 * u); }   // a jockey in the stable's silks
    if (h.pushing && !R.done) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; for (let k = 0; k < 3; k++) ctx.fillRect(x - 18 * u - k * 5 * u + Math.round(Math.sin(now / 90 + k) * u), y + 10 * u + k * 2 * u, 3 * u, 2 * u); }   // dust kicked up
    if (!h.you && h.stam <= 0.12 && !R.done && R.t >= 0) drawText(ctx, 'TIRING', x - 10 * u, y - 14 * u, '#5a2a20', u);   // a rival nearly spent: you can see it
  });
  // the bar across the top: the whole race, every horse a mark; your stamina; cover; pushing or settled
  const bx = 24 * u, bw = vw - 48 * u, by = 10 * u;
  ctx.fillStyle = 'rgba(30,20,10,0.75)'; ctx.fillRect(bx - 6 * u, by - 6 * u, bw + 12 * u, 34 * u);
  drawText(ctx, `${R.name.toUpperCase()} - ${R.len} LENGTHS - ${R.going.toUpperCase()} GOING`, bx, by - 3 * u, '#f0e2c0', u);
  ctx.fillStyle = '#6f9a40'; ctx.fillRect(bx, by + 7 * u, bw, 4 * u); ctx.fillStyle = '#f4f0e6'; ctx.fillRect(bx + bw - u, by + 5 * u, 2 * u, 8 * u);
  R.horses.forEach(h => { const x = bx + Math.round(Math.min(1, h.x / R.len) * bw); ctx.fillStyle = h.you ? '#f0c040' : h.silks; ctx.fillRect(x - 2 * u, by + (h.you ? 4 : 6) * u, 4 * u, (h.you ? 10 : 6) * u); });
  const sw = 60 * u, sbx = bx + 42 * u;
  if (R.you >= 0) { drawText(ctx, 'STAMINA', bx, by + 15 * u, '#f0e2c0', u); ctx.fillStyle = '#3a2a20'; ctx.fillRect(sbx, by + 15 * u, sw, 6 * u); ctx.fillStyle = me.stam > 0.5 ? '#6fbf4a' : me.stam > 0.2 ? '#e0a02a' : '#c43a1c'; ctx.fillRect(sbx, by + 15 * u, Math.round(sw * me.stam), 6 * u);
    if (R.t >= 0 && !R.done) { drawText(ctx, opts.jockey ? `${opts.jockey.toUpperCase()} UP` : me.pushing ? 'PUSHING' : 'SETTLED', sbx + sw + 8 * u, by + 15 * u, me.pushing ? '#f0c040' : '#c9c1b0', u); if (me.cover) drawText(ctx, 'IN COVER', sbx + sw + (opts.jockey ? 90 : 56) * u, by + 15 * u, '#9fd0ee', u); } }
  else drawText(ctx, 'WATCHING FROM THE RAIL', bx, by + 15 * u, '#c9c1b0', u);
  if (R.t < 0) { const k = String(Math.ceil(-R.t)), f = (-R.t) % 1, s2 = u * (2 + ez(1 - f)); drawText(ctx, k, Math.round(vw / 2 - tw(k, s2) / 2), Math.round(vh * 0.26), '#f4f0e6', s2); }
  else if (R.t < 0.9) drawText(ctx, 'OFF!', Math.round(vw / 2 - tw('OFF!', u * 3) / 2), Math.round(vh * 0.26), '#f0c040', u * 3);
  else if (!R.done) { const t = R.you < 0 ? 'THE RACE RUNS ITSELF' : opts.jockey ? `${opts.jockey.toUpperCase()} RIDES HER: WATCH` : 'HOLD TO PUSH - LET GO TO SETTLE'; drawText(ctx, t, Math.round(vw / 2 - tw(t, u) / 2), vh - 14 * u, 'rgba(255,255,255,0.75)', u); }
  else if (opts.waiting) { const t = 'THE RESULT IS COMING'; drawText(ctx, t, Math.round(vw / 2 - tw(t, u) / 2), Math.round(vh * 0.26), '#f4f0e6', u); }
  if (R.done && opts.result) {   // the placings
    const res = opts.result, pw = Math.min(vw - 20 * u, 300 * u), ph = (40 + res.order.length * 11) * u, px = Math.round((vw - pw) / 2), py = Math.round(vh * 0.12);
    ctx.fillStyle = 'rgba(30,20,10,0.9)'; ctx.fillRect(px, py, pw, ph); ctx.fillStyle = '#f0c040'; ctx.fillRect(px, py, pw, 2 * u);
    drawText(ctx, `${R.name.toUpperCase()} - THE RESULT`, px + 8 * u, py + 6 * u, '#f0e2c0', u);
    res.order.forEach((o, k) => { const y = py + (16 + k * 11) * u; ctx.fillStyle = o.silks; ctx.fillRect(px + 8 * u, y, 6 * u, 6 * u); drawText(ctx, `${k + 1}  ${o.name}${o.you ? '  (you)' : ''}`, px + 18 * u, y, o.you ? '#f0c040' : '#f4f0e6', u); drawText(ctx, o.time.toFixed(1), px + pw - 36 * u, y, '#c9c1b0', u); });
    const ly = py + (18 + res.order.length * 11) * u, pw2 = res.place === 1 ? 'ST' : res.place === 2 ? 'ND' : res.place === 3 ? 'RD' : 'TH';
    drawText(ctx, res.place ? (res.pay ? `${res.place === 1 ? 'WON' : 'PLACED ' + res.place + pw2}: +$${res.pay}` : `${res.place}${pw2}`) + (res.betPay ? `   BET: +$${res.betPay}` : '') : res.betPay ? `YOUR BET: +$${res.betPay}` : 'NO BET CAME IN', px + 8 * u, ly, res.pay || res.betPay ? '#6fbf4a' : '#f4f0e6', u);
    drawText(ctx, res.line.toUpperCase(), px + 8 * u, ly + 9 * u, '#f0e2c0', u); drawText(ctx, 'CLICK TO LEAVE', px + 8 * u, ly + 18 * u, 'rgba(255,255,255,0.6)', u);
  }
}

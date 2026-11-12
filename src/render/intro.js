// The arrival cinematic (Build 123): a new farm opens with the trip out. Four drawn shots, then the farm itself:
// 1 the road (the country bus in side view, the land sliding past in layers), 2 inside the bus (a sudden stop, the
// farmer stands, takes the case, thanks the driver), 3 the bus stop (the bus pulls away; a path into the forest),
// 4 the forest (the walk through, out of breath, the deed in close-up while the captions tell of the raffle).
// Everything is in world pixels (CONFIG.scale screen pixels each). drawIntro returns the line to caption, if any.
import { CONFIG } from '../config.js';
import { playerSprite, villagerSprite, treeSprite } from './sprites.js';
import { drawText, textWidth } from './font.js';

export const SHOTS = [{ key: 'road', d: 6 }, { key: 'bus', d: 9.5 }, { key: 'stop', d: 5.5 }, { key: 'forest', d: 14 }];
export const INTRO_LEN = SHOTS.reduce((n, s) => n + s.d, 0);
const shotAt = t => { let a = 0; for (const s of SHOTS) { if (t < a + s.d) return { ...s, lt: t - a }; a += s.d; } return { ...SHOTS[SHOTS.length - 1], lt: SHOTS[SHOTS.length - 1].d }; };

export function drawIntro(ctx, vw, vh, t, name = 'farmer') {
  const u = CONFIG.scale, W = Math.ceil(vw / u), H = Math.ceil(vh / u), S = shotAt(t), lt = S.lt;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x) * u, Math.round(y) * u, Math.max(1, Math.round(w)) * u, Math.max(1, Math.round(h)) * u); };
  const img = (im, x, y, w = im.width, h = im.height, flip = false) => { if (!flip) return ctx.drawImage(im, Math.round(x) * u, Math.round(y) * u, w * u, h * u); ctx.save(); ctx.translate((Math.round(x) + w) * u, Math.round(y) * u); ctx.scale(-1, 1); ctx.drawImage(im, 0, 0, w * u, h * u); ctx.restore(); };
  const disc = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); R(cx - w, cy + y, 2 * w + 1, 1, c); } };
  let caption = '';
  const shake = S.key === 'bus' && lt > 4 && lt < 4.45 ? Math.round(Math.sin(lt * 90) * 2) : 0;
  ctx.save(); ctx.translate(shake * u, 0);
  // the country going by: sky, hills, a tree line, hedges and fields; scroll is how far the land has moved
  const land = (scroll, top, h) => {
    const hz = top + Math.round(h * 0.58);
    for (let i = 0; i < 6; i++) R(0, top + Math.floor(i * hz / 6 - top * i / 6), W, Math.ceil((hz - top) / 6) + 1, ['#8fc9ee', '#9fd1ef', '#b4daf0', '#c8e2ee', '#dbe9e6', '#eaeedb'][i]);
    disc(W * 0.2, top + 16, 9, '#fff6cf');
    for (let i = 0; i < 4; i++) { const cx = ((i * 83 - scroll * 0.05) % (W + 60) + W + 60) % (W + 60) - 30, cy = top + 12 + (i * 17) % 22; for (const [dx, r] of [[0, 6], [8, 7], [16, 5]]) disc(cx + dx, cy, r, '#ffffff'); }
    for (let x = 0; x < W; x++) { const y1 = hz - 14 + Math.sin((x + scroll * 0.12) * 0.03) * 6; R(x, y1, 1, hz - y1 + 1, '#a6c9a2'); }
    for (let x = 0; x < W; x++) { const y2 = hz - 6 + Math.sin((x + scroll * 0.25) * 0.05 + 1) * 4; R(x, y2, 1, hz - y2 + 1, '#86b57c'); }
    for (let x = -24, i = 0; x < W + 24; x += 13, i++) { const sx = ((x - scroll * 0.45) % (W + 48) + W + 48) % (W + 48) - 24; img(treeSprite(i % 3, 0), sx, hz - 26); }
    R(0, hz + 4, W, top + h - hz - 4, '#7cb85a');
    for (let x = 0; x < W + 16; x += 16) { const sx = ((x - scroll * 0.8) % (W + 16) + W + 16) % (W + 16) - 8; for (let r = 0; r < 4; r++) R(sx, hz + 8 + r * 4, 12, 2, r % 2 ? '#8fc66a' : '#6faa4f'); }   // fields in rows
    return hz;
  };
  const bus = (bx, by, wheel) => {   // the country bus, side on, nose to the right (72×34)
    R(bx + 2, by + 4, 68, 22, '#3f8f8a'); R(bx + 2, by + 4, 68, 2, '#5fb0aa'); R(bx, by + 24, 72, 4, '#2f6f6a');
    R(bx + 4, by + 2, 60, 3, '#e9dcc0'); R(bx + 2, by + 15, 68, 3, '#e9dcc0');                                         // the roof rail and the cream stripe
    for (let i = 0; i < 6; i++) { R(bx + 6 + i * 9, by + 7, 7, 7, '#a8d8ef'); R(bx + 6 + i * 9, by + 7, 7, 1, '#e4f4fb'); }   // windows
    R(bx + 61, by + 6, 7, 18, '#2f6f6a'); R(bx + 62, by + 7, 5, 8, '#a8d8ef');                                              // the door at the front
    R(bx + 70, by + 20, 2, 3, '#f6c453'); R(bx + 69, by + 26, 3, 2, '#5c6273');                                             // lamp, bumper
    for (const wx of [14, 56]) { disc(bx + wx, by + 28, 5, '#2a2a2a'); disc(bx + wx, by + 28, 3, '#5c6273'); const a = wheel; R(bx + wx + Math.round(Math.cos(a) * 2), by + 28 + Math.round(Math.sin(a) * 2), 1, 1, '#c2c8d6'); R(bx + wx - Math.round(Math.cos(a) * 2), by + 28 - Math.round(Math.sin(a) * 2), 1, 1, '#c2c8d6'); }
  };
  const road = (y, scroll) => { R(0, y, W, H - y, '#6c6a66'); R(0, y, W, 2, '#8a877f'); for (let x = 0; x < W + 20; x += 20) R(((x - scroll) % (W + 20) + W + 20) % (W + 20) - 10, y + Math.round((H - y) / 2), 10, 2, '#e9dcc0'); };
  const bubble = (x, y, text) => { const tw = textWidth(text, 1) + 6; R(x - 1, y - 1, tw + 2, 10, '#3b2314'); R(x, y, tw, 8, '#f5e6c3'); R(x + 3, y + 8, 2, 2, '#3b2314'); drawText(ctx, text, (x + 3) * u, (y + 2) * u, '#3b2314', u, null); };
  const PH = 22;
  if (S.key === 'road') {   // 1: the bus along the road, the land streaming past
    const ry = Math.round(H * 0.72), scroll = lt * 70;
    land(scroll, 0, ry); road(ry, scroll * 1.6);
    bus(Math.round(W * 0.36), ry - 30 + (Math.floor(lt * 6) % 2), lt * 9);
  } else if (S.key === 'bus') {   // 2: inside: big windows with the land going by; a jolt; the farmer stands, takes the case, thanks the driver
    const moving = lt < 4, scroll = (moving ? lt : 4) * 70, wy = Math.round(H * 0.16), wh = Math.round(H * 0.32), fy = Math.round(H * 0.82), front = Math.round(W * 0.8);
    R(0, 0, W, H, '#e2d2ae'); R(0, 0, W, wy - 8, '#cdbb94'); R(0, wy - 8, W, 2, '#b8a47a');                                       // walls and ceiling
    for (let x = 24; x < front; x += 60) { R(x, 4, 14, 3, '#fff6cf'); R(x + 2, 7, 10, 1, '#f6e3a0'); }                            // ceiling lights
    const wins = []; for (let x = 10; x + 46 < front - 4; x += 56) wins.push(x);
    ctx.save(); ctx.beginPath(); for (const x of wins) ctx.rect((x + 2) * u, (wy + 2) * u, 42 * u, (wh - 4) * u); ctx.rect((front + 8) * u, (wy - 6) * u, (W - front - 8) * u, (wh + 14) * u); ctx.clip(); land(scroll, wy - 6, wh + 14); ctx.restore();
    for (const x of wins) {   // each window: a teal frame with rounded corners, curtains tied back either side
      R(x, wy, 46, 2, '#2f6f6a'); R(x, wy + wh - 2, 46, 2, '#2f6f6a'); R(x, wy, 2, wh, '#2f6f6a'); R(x + 44, wy, 2, wh, '#2f6f6a'); R(x + 2, wy + 2, 1, 1, '#2f6f6a'); R(x + 43, wy + 2, 1, 1, '#2f6f6a');
      R(x + 2, wy + 2, 42, 1, 'rgba(255,255,255,0.35)');
      for (const cx0 of [x - 4, x + 42]) { R(cx0, wy - 2, 8, wh + 2, '#b8344a'); R(cx0 + 1, wy - 2, 2, wh + 2, '#d65a6e'); R(cx0, wy + Math.round(wh * 0.55), 8, 2, '#f6c453'); }
    }
    R(0, fy, W, H - fy, '#5a4a3a'); R(0, fy, W, 2, '#7a6650'); for (let x = 0; x < W; x += 12) R(x, fy + 6, 6, 1, '#4a3c2e');      // the floor
    R(front, wy - 8, 8, fy - wy + 8, '#2f6f6a'); R(front + 8, fy - 22, W - front - 8, 22, '#3a3a40'); R(front + 8, fy - 22, W - front - 8, 2, '#5c5c66');   // the front pillar, the dashboard
    // a padded bus seat, side on, facing the front: its back behind whoever sits there, the cushion under them
    const seatBack = sx => { R(sx - 14, fy - 26, 5, 20, '#2f6f6a'); R(sx - 14, fy - 26, 5, 2, '#5fb0aa'); };
    const seatBase = sx => { R(sx - 12, fy - 10, 17, 5, '#3f8f8a'); R(sx - 12, fy - 10, 17, 1, '#5fb0aa'); for (let k = 0; k < 4; k++) R(sx - 10 + k * 4, fy - 8, 1, 1, '#2f6f6a'); R(sx - 10, fy - 5, 2, 5, '#3b2314'); R(sx + 2, fy - 5, 2, 5, '#3b2314'); };
    const seat = sx => { seatBack(sx); seatBase(sx); };
    const seats = []; for (let x = 34; x < front - 30; x += 38) seats.push(x);
    const seatX = seats[Math.max(0, Math.floor(seats.length / 2) - 1)];
    const dx = front + 12;                                                                                                    // the driver, seated, the wheel before them
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W * u, (fy - 9) * u); ctx.clip(); img(villagerSprite(2, 'right', 0), dx - 2, fy - PH - 3); ctx.restore();
    R(dx - 6, fy - 24, 4, 18, '#3a3a40'); R(dx - 10, fy - 10, 12, 4, '#4a4a52');                                              // the driver's seat
    R(dx + 12, fy - 20, 2, 8, '#2a2a2a'); disc(dx + 15, fy - 20, 4, '#2a2a2a'); disc(dx + 15, fy - 20, 2, '#3a3a40');         // the wheel
    const stand = lt >= 4.6, walkT = Math.max(0, Math.min(1, (lt - 5.2) / 1.6)), fx = seatX - 8 + walkT * (front - 26 - seatX);
    const sitting = !stand;
    for (const sx of seats) if (sx !== seatX) seat(sx);
    seatBack(seatX);
    if (sitting) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W * u, (fy - 9) * u); ctx.clip(); img(playerSprite('right', 0, 'idle'), seatX - 9, fy - PH - 4); ctx.restore(); }
    seatBase(seatX);
    if (sitting) { R(seatX - 26, fy - 7, 10, 7, '#8c5a2b'); R(seatX - 26, fy - 7, 10, 1, '#b07a3e'); R(seatX - 23, fy - 9, 4, 2, '#5a3a1e'); }   // the case at their feet
    else { const frame = walkT > 0 && walkT < 1 ? Math.floor(lt * 7) % 4 : 0; img(playerSprite('right', frame, 'idle'), fx, fy - PH); R(fx + 11, fy - 9, 9, 7, '#8c5a2b'); R(fx + 11, fy - 9, 9, 1, '#b07a3e'); R(fx + 14, fy - 11, 3, 2, '#5a3a1e'); }
    if (lt >= 7) bubble(fx + 6, fy - PH - 12, 'THANK YOU!');
    if (lt >= 8.3) bubble(dx - 34, fy - PH - 28, 'MIND HOW YOU GO.');
  } else if (S.key === 'stop') {   // 3: the stop: the bus pulls away; a path into a deep green forest
    const ry = Math.round(H * 0.74);
    R(0, 0, W, ry, '#9fd1ef'); for (let i = 0; i < 5; i++) R(0, Math.round(i * ry / 10), W, Math.round(ry / 10) + 1, ['#8fc9ee', '#9fd1ef', '#b4daf0', '#c8e2ee', '#dbe9e6'][i]);
    for (let row = 0; row < 3; row++) for (let x = -20 + row * 7, i = 0; x < W + 20; x += 11, i++) { const px = W * 0.62; if (Math.abs(x + 10 - px) < 12 && row === 2) continue; img(treeSprite((i + row) % 3, 0), x, ry - 58 + row * 14); }   // the forest wall, a gap where the path goes in
    R(W * 0.62 - 6, ry - 14, 12, 14, '#b48a5a'); for (let i = 0; i < 6; i++) R(W * 0.62 - 6 + (i * 5) % 12, ry - 14 + i * 2, 1, 1, '#9c7347');   // the path
    road(ry, 0);
    R(W * 0.28, ry - 30, 2, 30, '#5c6273'); disc(W * 0.28 + 1, ry - 32, 5, '#c8553d'); disc(W * 0.28 + 1, ry - 32, 3, '#f5e6c3'); R(W * 0.28 - 1, ry - 33, 5, 2, '#3b2314');   // the stop's sign
    const go = Math.max(0, lt - 1), bx = W * 0.4 + go * go * 22;
    if (bx < W + 10) bus(Math.round(bx), ry - 30, go * 12);
    const fx = Math.round(W * 0.44), face = lt > 3.2 ? 'up' : 'right';
    img(playerSprite(face, 0, 'idle'), fx, ry - PH + 2); R(fx + (face === 'up' ? 12 : 11), ry - 7, 9, 7, '#8c5a2b'); R(fx + (face === 'up' ? 12 : 11), ry - 7, 9, 1, '#b07a3e');
    if (go > 0 && go < 1.6) for (let i = 0; i < 6; i++) disc(bx - 4 - i * 4, ry - 3 - (i % 2) * 2, 2 + (i % 2), `rgba(220,210,190,${(0.6 - go * 0.35).toFixed(2)})`);   // dust
  } else {   // 4: the forest: the walk in, out of breath, the deed
    const walking = lt < 5, scroll = Math.min(lt, 5) * 26, gy = Math.round(H * 0.8);
    R(0, 0, W, H, '#2f5a33'); for (let i = 0; i < 5; i++) R(0, Math.round(i * gy / 5), W, Math.round(gy / 5) + 1, ['#244a2a', '#2a5530', '#316238', '#3a6e40', '#447a48'][i]);
    for (let x = -10, i = 0; x < W + 30; x += 9, i++) { const sx = ((x - scroll * 0.25) % (W + 40) + W + 40) % (W + 40) - 20; R(sx, 0, 3, gy, i % 2 ? '#1f3a22' : '#26442a'); }   // far trunks
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const x0 = ((i * 97 - scroll * 0.3) % (W + 80) + W + 80) % (W + 80) - 40; ctx.fillStyle = 'rgba(255,240,180,0.06)'; ctx.beginPath(); ctx.moveTo(x0 * u, 0); ctx.lineTo((x0 + 14) * u, 0); ctx.lineTo((x0 + 44) * u, gy * u); ctx.lineTo((x0 + 30) * u, gy * u); ctx.fill(); } ctx.restore();   // light through the canopy
    for (let x = -30, i = 0; x < W + 40; x += 24, i++) { const sx = ((x - scroll * 0.6) % (W + 60) + W + 60) % (W + 60) - 30; img(treeSprite(i % 3, 0), sx, gy - 60, 40, 64); }   // the near trees, bigger
    R(0, gy, W, H - gy, '#5a7a3a'); R(0, gy, W, 3, '#7a5a3a'); for (let x = 0; x < W; x += 7) R(((x - scroll) % W + W) % W, gy + 4 + (x % 3), 3, 1, '#4a6a2e');   // the path underfoot
    const fx = Math.round(W * 0.42), frame = walking ? Math.floor(lt * 7) % 4 : 0, puff = !walking && lt < 7.4;
    const bob = puff ? Math.round(Math.sin(lt * 8)) : 0;
    img(playerSprite('right', frame, 'idle'), fx, gy - PH + 1 + bob); R(fx + 11, gy - 8 + bob, 9, 7, '#8c5a2b'); R(fx + 11, gy - 8 + bob, 9, 1, '#b07a3e');
    if (puff) for (let i = 0; i < 3; i++) { const k = (lt * 1.6 + i / 3) % 1; disc(fx + 16 + k * 8, gy - PH + 8 - k * 4, 1 + Math.round(k * 2), `rgba(255,255,255,${(0.7 * (1 - k)).toFixed(2)})`); }   // out of breath
    for (let x = -20, i = 0; x < W + 30; x += 17, i++) { const sx = ((x - scroll * 1.4) % (W + 40) + W + 40) % (W + 40) - 20; for (const [dx, dy] of [[0, 0], [3, -3], [6, -1], [-3, -2]]) R(sx + dx, gy + 2 + dy, 2, 6, i % 2 ? '#3f7a3a' : '#4f8a3a'); }   // ferns in front
    if (lt >= 6) {   // the deed, close up
      const k = Math.min(1, (lt - 6) / 0.6), dw = 150, dh = 92, dx = Math.round((W - dw) / 2), dy = Math.round(H * 0.12 + (1 - k) * 40);
      ctx.globalAlpha = k; R(dx + 3, dy + 3, dw, dh, 'rgba(0,0,0,0.35)'); R(dx, dy, dw, dh, '#e9d6a8'); R(dx + 2, dy + 2, dw - 4, dh - 4, '#f5e6c3'); R(dx + 4, dy + 4, dw - 8, 1, '#c9a86c'); R(dx + 4, dy + dh - 5, dw - 8, 1, '#c9a86c');
      const center = (txt, y, sc, c) => { const tw = textWidth(txt, 1) * sc; drawText(ctx, txt, Math.round((dx + (dw - tw) / 2)) * u, (dy + y) * u, c, sc * u, null); };
      center('DEED OF LAND', 10, 2, '#5a3a1e');
      center(`AWARDED TO ${String(name).toUpperCase().slice(0, 14)}`, 32, 1, '#3b2314');
      center('ONE PLOT, WITH HOUSE AND WELL', 44, 1, '#3b2314');
      center('HARVEST FAIR RAFFLE · FIRST PRIZE', 56, 1, '#8a6a44');
      disc(dx + dw - 20, dy + dh - 18, 8, '#c8553d'); disc(dx + dw - 20, dy + dh - 18, 5, '#a0412f'); R(dx + 14, dy + dh - 16, 40, 1, '#3b2314');   // the seal and a signature line
      ctx.globalAlpha = 1;
      caption = lt < 8.6 ? 'You never meant to win the raffle.' : lt < 11.2 ? 'One ticket, bought for a cake stall\'s sake. The prize nobody else wanted.' : 'And yet the deed says it is yours: a house, a well, and a lot of weeds.';
    }
  }
  ctx.restore();
  // a dip to black between shots
  const edge = Math.min(lt, S.d - lt), a = edge < 0.45 ? 1 - edge / 0.45 : 0;
  if (a > 0 && !(S.key === 'road' && lt < 0.45 && t > 0.45)) { ctx.fillStyle = `rgba(8,6,14,${a.toFixed(3)})`; ctx.fillRect(0, 0, vw, vh); }
  return caption;
}

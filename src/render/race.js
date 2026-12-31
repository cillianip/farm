// Build 482: the race, top down on an oval, as a track meet. The camera follows your horse round the course (or the leader,
// watching from the rail); the field runs in lanes on the track; every rider is the farmer figure in the stable's silks.
// The bar across the top is the whole race in a line, every horse a mark, and your stamina. A count, then off.
// Build 479 drew it side on in lanes; Cillian wanted it top down, in a circle, the riders all one look.
import { drawText as letters, textWidth } from './font.js';
import { TOP_FRAMES } from './sprites.js';
import { courseArt, runningHorse, STAND } from './course-art.js';
import { raceCall } from '../races.js';   // Build 535: the race call

const tw = (t, s) => textWidth(t, s);
const DARK = new Set(['#3b2314', '#8a5a2a', '#a3400f', '#5a2a20', '#2b2420', '#1d3a4a']);
const drawText = (ctx, t, x, y, c, s) => letters(ctx, t, x, y, c, s, DARK.has(c) ? null : '#000');   // Build 807: dark letters on a light board want no black edge: it smudged them
// the oval in track units: two straights of LS and two half circles of radius RR, the lanes outward from the inner rail
export const RR = 40, LS = 104, PERIM = 2 * LS + 2 * Math.PI * RR, LANE = 3.2;
export const LINE_AT = LS;   // the finishing post: the end of the home straight (the bottom one, run left to right)
// a point along the inner rail at distance d (0 at the start of the home straight), with the direction of travel
export function ovalAt(d, lane = 0) {
  d = ((d % PERIM) + PERIM) % PERIM; const r = RR + lane * LANE;
  if (d < LS) return { x: -LS / 2 + d, y: RR + lane * LANE, dx: 1, dy: 0, bend: 0 };   // the home straight, left to right along the bottom
  d -= LS; if (d < Math.PI * RR) { const a = -Math.PI / 2 + d / RR; return { x: LS / 2 + Math.cos(a) * r, y: -Math.sin(a) * r, dx: -Math.sin(a), dy: -Math.cos(a), bend: 1 }; }   // the far bend, up and round
  d -= Math.PI * RR; if (d < LS) return { x: LS / 2 - d, y: -(RR + lane * LANE), dx: -1, dy: 0, bend: 0 };   // the back straight, right to left
  d -= LS; const a = Math.PI / 2 + d / RR; return { x: -LS / 2 + Math.cos(a) * r, y: -Math.sin(a) * r, dx: -Math.sin(a), dy: -Math.cos(a), bend: 1 };   // the home bend
}
// Build 807 (Cillian: visual quality; the grass shakes): the course is one picture (course-art.js), painted once for the race
// and moved whole; the horses, their dust and the tags are laid on it. Words stand on boards, off the running
const wrap = (t, s, max) => { const out = []; let line = ''; for (const w of t.split(' ')) { const next = line ? line + ' ' + w : w; if (line && tw(next, s) > max) { out.push(line); line = w; } else line = next; } if (line) out.push(line); return out; };
function board(ctx, lines, cx, y, s, big = null) {   // a wooden board of words in the HUD's frame, its middle at cx, its top at y
  const w = Math.max(...lines.map(l => tw(l, s)), big ? tw(big, s * 3) : 0) + 16 * s, h = lines.length * 9 * s + (big ? 20 * s : 0) + 7 * s, x = Math.round(cx - w / 2), P = (a, b, c, d, k) => { ctx.fillStyle = k; ctx.fillRect(a, b, c, d); };
  P(x + 2 * s, y + 2 * s, w, h, 'rgba(24,18,10,0.35)'); P(x, y, w, h, '#3b2314'); P(x + s, y + s, w - 2 * s, h - 2 * s, '#8a5a2a'); P(x + s, y + s, w - 2 * s, s, '#b07a3e'); P(x + 3 * s, y + 3 * s, w - 6 * s, h - 6 * s, '#26352a');
  let yy = y + 6 * s; if (big) { drawText(ctx, big, Math.round(cx - tw(big, s * 3) / 2), yy, '#f0c040', s * 3); yy += 20 * s; } for (const l of lines) { drawText(ctx, l, Math.round(cx - tw(l, s) / 2), yy, '#f4f0e6', s); yy += 9 * s; }
  return h;
}
function tag(ctx, t, x, y, s, bg, fg) { const w = tw(t, s) + 6 * s, a = Math.round(x - w / 2), b = Math.round(y - 5 * s); ctx.fillStyle = 'rgba(24,18,10,0.35)'; ctx.fillRect(a + s, b + s, w, 10 * s); ctx.fillStyle = '#3b2314'; ctx.fillRect(a, b, w, 10 * s); ctx.fillStyle = bg; ctx.fillRect(a + s, b + s, w - 2 * s, 8 * s); drawText(ctx, t, a + 3 * s, b + 3 * s, fg, s); }
export function drawRace(ctx, vw, vh, R, now, opts = {}) {
  const u = opts.u || 3, n = R.horses.length || 5, lead = R.horses.slice().sort((a, b) => b.x - a.x)[0], me = R.you >= 0 ? R.horses[R.you] : lead, soft = R.going === 'soft';   // Build 488: an empty course from a seat (R.idle) keeps five lanes' width
  const over = !!opts.overview, start = ((LINE_AT - R.len) % PERIM + PERIM) % PERIM, trackW = (n + 0.6) * LANE, u2 = Math.max(2, u - 1);   // Build 484: from the stand, the whole oval at once
  const fit = over ? Math.max(2, Math.min(vw / (LS + 2 * (RR + trackW) + 24), (vh - 40 * u) / (2 * (RR + trackW) + 34))) : Math.max(4, Math.min(vw, vh) / 42), pu = over ? 2 : u, S = over ? fit / pu : Math.max(3, Math.min(6, Math.round(fit / pu))), ppu = S * pu;   // pu: a pixel of the picture on the screen; S: its pixels a unit
  const laneOf = i => (R.you >= 0 ? (i === R.you ? 0 : i < R.you ? i + 1 : i) : i), at = (h, i) => ovalAt(start + h.x, laneOf(i) + 0.5);   // you on the rail
  const mp = me ? at(me, R.horses.indexOf(me)) : { x: 0, y: 0 }, dm = start + (me ? me.x : 0), out0 = ovalAt(dm, 0), out1 = ovalAt(dm, 1), nx = (out1.x - out0.x) / LANE, ny = (out1.y - out0.y) / LANE, cx = over ? Math.round(vw / 2 - Math.min(30 * u2, (vw - (LS + 2 * (RR + trackW)) * ppu) / 2 - 8 * u2)) : Math.round(vw * (0.5 - 0.1 * nx) - mp.x * ppu), cy = over ? Math.round(vh / 2 + 10 * u - 10 * ppu) : Math.round(vh * (0.47 - 0.11 * ny) - mp.y * ppu);   // Build 807: you stand to the inside of the picture, so the whole field, running outside you, is in it
  const M = 34, aw = over ? Math.ceil(vw / pu) + 1 : Math.round((LS + 2 * (RR + trackW + M)) * S), ah = over ? Math.ceil(vh / pu) + 1 : Math.round(2 * (RR + trackW + M) * S), ox = over ? Math.round(cx / pu) : Math.round(aw / 2), oy = over ? Math.round(cy / pu) : Math.round(ah / 2);
  const art = courseArt({ S, w: aw, h: ah, ox, oy, n, soft, len: R.len, ovalAt, LS, RR, LANE, PERIM, LINE_AT, fill: Math.round(opts.crowd ?? 60) });
  ctx.imageSmoothingEnabled = false; ctx.fillStyle = soft ? '#335f34' : '#3a6b37'; ctx.fillRect(0, 0, vw, vh);
  { const X0 = cx - ox * pu, Y0 = cy - oy * pu, i0 = Math.max(0, Math.floor(-X0 / pu)), j0 = Math.max(0, Math.floor(-Y0 / pu)), i1 = Math.min(aw, Math.ceil((vw - X0) / pu)), j1 = Math.min(ah, Math.ceil((vh - Y0) / pu)); if (i1 > i0 && j1 > j0) ctx.drawImage(art, i0, j0, i1 - i0, j1 - j0, X0 + i0 * pu, Y0 + j0 * pu, (i1 - i0) * pu, (j1 - j0) * pu); }
  const RX = x => Math.round(cx + x * ppu), RY = y => Math.round(cy + y * ppu);
  if (over && opts.seat != null) { const rh = STAND.row, sx = RX(STAND.x0 + (STAND.x1 - STAND.x0) * opts.seat.k), sy = RY(RR + trackW + STAND.gap + opts.seat.row * rh), b = Math.floor(now / 500) % 2; ctx.fillStyle = '#3b2314'; ctx.fillRect(sx - 4 * pu, sy - 5 * pu - b * pu, 9 * pu, 2 * pu); ctx.fillRect(sx - 3 * pu, sy - 3 * pu - b * pu, 7 * pu, pu); ctx.fillRect(sx - 2 * pu, sy - 2 * pu - b * pu, 5 * pu, pu); ctx.fillRect(sx - pu, sy - pu - b * pu, 3 * pu, 2 * pu); ctx.fillStyle = '#f0c040'; ctx.fillRect(sx - 3 * pu, sy - 4 * pu - b * pu, 7 * pu, pu); ctx.fillRect(sx - 2 * pu, sy - 3 * pu - b * pu, 5 * pu, pu); ctx.fillRect(sx - pu, sy - 2 * pu - b * pu, 3 * pu, pu); ctx.fillRect(sx, sy - pu - b * pu, pu, pu); }   // your seat, marked
  // the sand each horse throws up: it hangs where it was kicked and thins, more of it when she is pushed
  const kick = (h, i) => { if (R.t < 0 || !(h.v > 0) || h.done != null) return; const each = 1.3, k0 = Math.floor(h.x / each), many = h.pushing ? 7 : 3; for (let k = 1; k <= many; k++) { const q = k0 - k; if (q < 0) break; const age = (h.x - q * each) / (each * (many + 1)), r = (Math.imul(q * 73 + i * 19, 2654435761) >>> 0) / 4294967296, p = ovalAt(start + q * each - 2.6, laneOf(i) + 0.5 + (r - 0.5) * 0.55), s = Math.max(1, Math.round((1 - age) * (over ? 1.4 : 3) + (over ? 0 : r))) * pu; ctx.fillStyle = soft ? (k % 2 ? '#8b6d45' : '#6e5434') : (k % 2 ? '#ead6a4' : '#dcc08a'); ctx.fillRect(RX(p.x) - Math.round(s / 2), RY(p.y) - Math.round(s / 2) - Math.round(age * 3) * pu, s, s); } };
  R.horses.forEach(kick);
  // Build 490: every horse from above, turned to the way she runs; furthest up the screen first. All the shadows go down before any horse
  const field = R.horses.map((h, i) => { const p = at(h, i), run = h.v > 0 && R.t >= 0 && h.done == null, look = h.look ?? (h.you ? (opts.look ?? 0) : (i * 2 + 1) % 6), img = runningHorse(look, run ? Math.floor(h.x / 0.9 + i * 0.7) % TOP_FRAMES : 0, h.silks, Math.atan2(p.dy, p.dx), over); return { h, i, p, img, x: RX(p.x), y: RY(p.y) }; }).filter(q => q.x > -80 * u && q.x < vw + 80 * u && q.y > -80 * u && q.y < vh + 80 * u).sort((a, b) => a.p.y - b.p.y);
  for (const { img, x, y } of field) { const N = img.width, o = over ? 1 : 2; ctx.drawImage(img.shade, x - Math.floor(N / 2) * pu + o * pu, y - Math.floor(N / 2) * pu + (o + (over ? 0 : 1)) * pu, N * pu, N * pu); }
  for (const { img, x, y } of field) { const N = img.width; ctx.drawImage(img, x - Math.floor(N / 2) * pu, y - Math.floor(N / 2) * pu, N * pu, N * pu); }
  // the tags, each off the lanes: yours on the grass inside the rail, a friend's outside it, a tiring horse's behind her tail
  const backed = h => !!opts.bets?.includes(h.ref || h.own), ts = over ? 2 : u2, beside = (h, lane) => { const p = ovalAt(start + h.x, lane); return [RX(p.x), RY(p.y)]; };
  for (const { h, i, x, y } of field) {
    if (h.you) { const [a, b] = beside(h, over ? -1.4 : -0.62); tag(ctx, `${backed(h) ? '$ ' : ''}${h.name.toUpperCase().slice(0, 16)}`, a, b, ts, '#f0c040', '#3b2314'); }   /* 828: her name, not YOU */
    else if (h.ref == null && !backed(h)) { const [a, b] = beside(h, n + (over ? 2 : 1.6)); tag(ctx, h.name.toUpperCase().slice(0, 12), a, b, ts, '#f4f0e6', '#3b2314'); }   // Build 532: a friend's horse
    else if (backed(h)) { ctx.fillStyle = '#3b2314'; ctx.fillRect(x - 3 * pu, y - 3 * pu - 7 * pu, 7 * pu, 6 * pu); ctx.fillStyle = '#f4e6b0'; ctx.fillRect(x - 2 * pu, y - 9 * pu, 5 * pu, 4 * pu); ctx.fillStyle = '#b8322a'; ctx.fillRect(x, y - 9 * pu, pu, 4 * pu); }   // Build 534: a horse you have money on: a ticket over her
    if (!h.you && backed(h)) { const t = h.name.toUpperCase().slice(0, 16) + (!over && h.stam <= 0.12 && h.done == null && !R.done && R.t >= 0 ? ' TIRING' : ''), p = over ? null : ovalAt(start + h.x - 5 - (tw(t, 2) + 12) / 2 / ppu, laneOf(i) + 0.5); tag(ctx, t, over ? x : RX(p.x), over ? y - 16 * pu : RY(p.y), 2, '#b8322a', '#fff4e0'); }   // Build 828: her name, behind her tail in the saddle's view so it hides nobody
    if (!h.you && !backed(h) && h.stam <= 0.12 && h.done == null && !R.done && R.t >= 0 && !over) { const p = ovalAt(start + h.x - 7.5, laneOf(i) + 0.5); tag(ctx, 'TIRING', RX(p.x), RY(p.y), 2, '#e8c0a8', '#5a2a20'); }
  }
  // the strip along the top: the race in a line, every horse a mark, on the HUD's wood
  const by = 5 * u2, bx = 8 * u2, bw = vw - 16 * u2;
  { const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }; P(0, 0, vw, 18 * u2, '#3b2314'); P(0, 0, vw, 16 * u2, '#8a5a2a'); P(0, 0, vw, u2, '#b07a3e'); P(0, 14 * u2, vw, 2 * u2, '#6b431f');
    const title = R.idle ? R.name.toUpperCase() : `${R.name.toUpperCase()}  ${R.len} LENGTHS  ${R.going.toUpperCase()}`; drawText(ctx, title, bx, by, '#f3e6c8', u2);
    if (!R.idle) { const lx = bx + tw(title, u2) + 12 * u2, lw = bw - (lx - bx); P(lx - 2 * u2, by - 2 * u2, lw + 4 * u2, 10 * u2, '#3b2314'); P(lx - u2, by - u2, lw + 2 * u2, 8 * u2, '#69a047'); P(lx - u2, by + 2 * u2, lw + 2 * u2, 3 * u2, '#cfae75'); for (let k = 0; k < 4; k++) for (let q = 0; q < 2; q++) P(lx + lw - 2 * u2 + q * u2, by - u2 + k * 2 * u2, u2, 2 * u2, (k + q) % 2 ? '#2b2420' : '#f4f0e6');
      R.horses.slice().sort((a, b) => (a.you ? 1 : 0) - (b.you ? 1 : 0)).forEach(h => { const x = lx + Math.round(Math.min(1, h.x / R.len) * (lw - 4 * u2)), y0 = by + (h.you ? -1 : 0) * u2, hh = (h.you ? 8 : 6) * u2; P(x - 2 * u2, y0 - (h.you ? u2 : 0), 5 * u2, hh + (h.you ? 2 * u2 : 0), '#3b2314'); P(x - u2, y0 + (h.you ? 0 : u2), 3 * u2, hh - (h.you ? 0 : 2 * u2), h.you ? '#f0c040' : h.silks); }); } }
  if (R.you >= 0) { const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }, pw = 168 * u2, ph = 30 * u2, x0 = 8 * u2, y0 = vh - ph - 8 * u2, st = Math.max(0, me.stam), N = 12, lit = Math.ceil(st * N - 0.001), col = st > 0.5 ? ['#5fae3e', '#8fd468'] : st > 0.25 ? ['#d98e1f', '#f2b94a'] : ['#b8321c', '#e2583a'];
    P(x0, y0, pw, ph, '#3b2314'); P(x0 + u2, y0 + u2, pw - 2 * u2, ph - 2 * u2, '#8a5a2a'); P(x0 + u2, y0 + u2, pw - 2 * u2, u2, '#b07a3e'); P(x0 + 3 * u2, y0 + 3 * u2, pw - 6 * u2, ph - 6 * u2, '#f3e6c8');   /* the HUD's frame */
    const ix = x0 + 6 * u2, iy = y0 + 7 * u2, SH = ['.OOOOO.', 'OO...OO', 'O.....O', 'O.....O', 'OO...OO', '.O...O.', '.O...O.'];   /* a horseshoe */
    SH.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'O') P(ix + c * 2 * u2, iy + r * 2 * u2, 2 * u2, 2 * u2, r < 2 ? '#c9a24a' : '#8a7040'); }));
    drawText(ctx, 'STAMINA', x0 + 24 * u2, y0 + 6 * u2, '#3b2314', u2);
    const bx0 = x0 + 24 * u2, by0 = y0 + 15 * u2, segW = 8 * u2, segH = 8 * u2, blink = me.pushing && Math.floor(now / 160) % 2;
    for (let k = 0; k < N; k++) { const sx = bx0 + k * (segW + u2); P(sx, by0, segW, segH, '#3b2314'); if (k < lit && !(blink && k === lit - 1)) { P(sx + u2, by0 + u2, segW - 2 * u2, segH - 2 * u2, col[0]); P(sx + u2, by0 + u2, segW - 2 * u2, 2 * u2, col[1]); } else P(sx + u2, by0 + u2, segW - 2 * u2, segH - 2 * u2, '#d8c8a4'); }
    if (R.t >= 0 && !R.done) { const word = opts.jockey ? `${opts.jockey.toUpperCase()} UP` : st <= 0 ? 'BLOWN' : me.pushing ? 'PUSHING' : 'SETTLED', bg = st <= 0 ? '#b8321c' : me.pushing ? '#f0c040' : '#a9b89a', fg = st <= 0 ? '#fff4e0' : '#3b2314', w = tw(word, u2) + 8 * u2, cx0 = x0 + pw - w - 6 * u2;
      P(cx0, y0 + 4 * u2, w, 9 * u2, '#3b2314'); P(cx0 + u2, y0 + 5 * u2, w - 2 * u2, 7 * u2, bg); drawText(ctx, word, cx0 + 4 * u2, y0 + 6 * u2, fg, u2);
      if (me.cover && st > 0) { const w2 = tw('COVER', u2) + 8 * u2, c2 = cx0 - w2 - 3 * u2; P(c2, y0 + 4 * u2, w2, 9 * u2, '#3b2314'); P(c2 + u2, y0 + 5 * u2, w2 - 2 * u2, 7 * u2, '#9fd0ee'); drawText(ctx, 'COVER', c2 + 4 * u2, y0 + 6 * u2, '#1d3a4a', u2); } }
    if (!opts.jockey && R.t < 5 && !R.done) { const hint = 'HOLD SPACE OR CLICK TO PUSH', w = tw(hint, u2) + 10 * u2; P(x0, y0 - 14 * u2, w, 11 * u2, '#3b2314'); drawText(ctx, hint, x0 + 5 * u2, y0 - 11 * u2, '#f0c040', u2); } }
  if (over && !R.idle) {   // Build 485: who is winning, from the stand: the order as it stands, your horse marked
    const ord = R.horses.map((h, i) => ({ h, i })).sort((a, b) => (a.h.done != null && b.h.done != null) ? a.h.done - b.h.done : a.h.done != null ? -1 : b.h.done != null ? 1 : b.h.x - a.h.x), pw = Math.max(70 * u2, ...R.horses.map(h => tw(`8 ${backed(h) ? '$' : ''}${h.name.toUpperCase().slice(0, 14)}${h.you && R.yourCls ? ` · ${R.yourCls.toUpperCase()}` : ''}${h.stam <= 0.12 ? ' TIRING' : ''}`, u2) + 22 * u2)), ph = (ord.length * 9 + 19) * u2, x0 = vw - pw - 6 * u2, y0 = 22 * u2, lx2 = x0 + 7 * u2, ly2 = y0 + 7 * u2, P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    P(x0, y0, pw, ph, '#3b2314'); P(x0 + u2, y0 + u2, pw - 2 * u2, ph - 2 * u2, '#8a5a2a'); P(x0 + u2, y0 + u2, pw - 2 * u2, u2, '#b07a3e'); P(x0 + 3 * u2, y0 + 3 * u2, pw - 6 * u2, ph - 6 * u2, '#f3e6c8'); drawText(ctx, R.done ? 'THE RESULT' : R.t < 0 ? 'THE FIELD' : 'RUNNING', lx2, ly2, '#8a5a2a', u2);
    ord.forEach(({ h }, k) => { const y = ly2 + (9 + k * 9) * u2; ctx.fillStyle = h.you ? '#f0c040' : h.ref == null ? '#f4f0e6' : h.silks; ctx.fillRect(lx2, y, 5 * u2, 5 * u2); drawText(ctx, `${k + 1} ${backed(h) ? '$' : ''}${h.name.toUpperCase().slice(0, 14)}${h.you && R.yourCls ? ` · ${R.yourCls.toUpperCase()}` : ''}${h.done != null && R.t >= 0 ? '' : h.stam <= 0.12 && R.t >= 0 ? ' TIRING' : ''}`, lx2 + 8 * u2, y, h.you ? '#a3400f' : '#3b2314', u2); }); }
  if (over) { const t = opts.standWords || 'FROM THE STAND - ANY MOVE GETS YOU UP', w = tw(t, u2) + 12 * u2; ctx.fillStyle = '#3b2314'; ctx.fillRect(0, vh - 16 * u2, w, 12 * u2); ctx.fillStyle = '#f3e6c8'; ctx.fillRect(0, vh - 15 * u2, w - u2, 10 * u2); drawText(ctx, t, 6 * u2, vh - 12 * u2, '#3b2314', u2); }
  // Build 807 (Cillian: the words lay over the track): one board for them all: in the grass inside the oval from the stand, at the bottom right in the saddle (the messages come down the top)
  const say = (line, big = null) => { const L = line ? wrap(line, u2, over ? Math.min(vw * 0.62, (LS + 40) * ppu) : vw * 0.46) : []; if (!L.length && !big) return; const h = (L.length * 9 + (big ? 20 : 0) + 7) * u2; const w = Math.max(...L.map(l => tw(l, u2)), big ? tw(big, u2 * 3) : 0) + 16 * u2; board(ctx, L.length ? L : [''], over ? cx : Math.round(vw - 8 * u2 - w / 2), over ? Math.round(cy - h / 2) : vh - h - 8 * u2, u2, big); };
  const word = (R.talk && R.talk.length) ? R.talk[Math.floor(Math.max(0, -R.t - 3) / 4) % R.talk.length] : null;
  if (R.idle) say(opts.idleWords || '');   // Build 488: nothing running: the words from the board
  else if (R.t < -3) say(word ? `${word.who}: ${word.line.toUpperCase()}` : '', `OFF IN ${Math.ceil(-R.t - 3)}`);   // Build 485: the clock to the off, a word from the gate under it
  else if (R.t < 0) { const k = String(Math.ceil(-R.t)), s2 = u * 5, y = over ? Math.round(cy - 3.5 * s2) : Math.round(vh * 0.26); drawText(ctx, k, Math.round((over ? cx : vw / 2) - tw(k, s2) / 2) + u, y + u, '#3b2314', s2); drawText(ctx, k, Math.round((over ? cx : vw / 2) - tw(k, s2) / 2), y, '#f4f0e6', s2); }
  else if (R.t < 0.9) { const s2 = u * 4, y = over ? Math.round(cy - 3.5 * s2) : Math.round(vh * 0.26), x = Math.round((over ? cx : vw / 2) - tw('OFF!', s2) / 2); drawText(ctx, 'OFF!', x + u, y + u, '#3b2314', s2); drawText(ctx, 'OFF!', x, y, '#f0c040', s2); }
  else if (!R.done) { const line = raceCall(R, Math.floor(R.t / 2.5)); if (line) say(line); }   // Build 535: the race call, every few seconds a new line
  else if (opts.waiting) say('THE RESULT IS COMING');
}

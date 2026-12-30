// Pixel-style HUD drawn on the canvas: money and date/time panels, health / hunger / thirst bars, an empty hotbar.
import { CONFIG } from '../config.js';
import { loanRate, pct } from '../bank.js';
import * as S from '../sim.js';
import { formatMoney } from '../economy.js';
import { fertLook } from '../fertiliser.js';
import { xmasTreeIcon, presentsSprite, snowballIcon } from './sprites.js';   // Build 623 (644: the presents and the snowball)
import { breedBenchIcon, cupSprite, birdCrateSprite, eggLook, barnIcon, cowIcon, milkIcon, fenceIcon, fenceGateIcon, feederIcon, henEggIcon, henIcon, roosterIcon, birdCrateIcon, coopIcon, bottleIcon, toolIcon, seedIcon, fertIcon, fuelIcon, stationPlanIcon, coverIcon, sprinklerSprite, witheredSprite, pipeSprite, pumpIcon, stationIcon, chestSprite, seedRackIcon, compostBinIcon, stableIcon, horseIcon, cormIcon } from './sprites.js';
import { produceSprite, cropSprite, driedSprite } from './crops.js';
import { kitchenIcon, aleBottleIcon, aleBottleHeld, BAR_ALE, drinkBottleHeld } from './kitchen.js';
import { drainIcon, fishFeederIcon, pondMatIcon } from './pond.js';   // Build 718 (725)
import { easelIcon, pictureIcon, pictureState } from './easel.js';
import { decoIcon } from './deco.js';   // Build 791
import { stockBoardIcon } from './stockboard.js';   // Build 734
import { meatIcon } from './butcher.js';
import { activeEffects } from '../food.js';

const U = 3;   // HUD pixel unit in CSS px
const FONT = '"Press Start 2P", monospace';
const COL = { frameDark: '#3b2314', wood: '#8c5a2b', woodLight: '#b07a3e', paper: '#f5e6c3', paperShade: '#e0cda2', text: '#3b2314', gold: '#e9a93a', goldDark: '#b57a1f' };

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COL.frameDark; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = COL.wood; ctx.fillRect(x + U, y + U, w - 2 * U, h - 2 * U);
  ctx.fillStyle = COL.woodLight; ctx.fillRect(x + U, y + U, w - 2 * U, U); ctx.fillRect(x + U, y + U, U, h - 2 * U);
  ctx.fillStyle = COL.frameDark; ctx.fillRect(x + 3 * U, y + 3 * U, w - 6 * U, h - 6 * U);
  ctx.fillStyle = COL.paper; ctx.fillRect(x + 4 * U, y + 4 * U, w - 8 * U, h - 8 * U);
  ctx.fillStyle = COL.paperShade; ctx.fillRect(x + 4 * U, y + 4 * U, w - 8 * U, U); ctx.fillRect(x + 4 * U, y + 4 * U, U, h - 8 * U);
  // corner studs
  for (const [sx, sy] of [[x + 2 * U, y + 2 * U], [x + w - 3 * U, y + 2 * U], [x + 2 * U, y + h - 3 * U], [x + w - 3 * U, y + h - 3 * U]]) { ctx.fillStyle = COL.goldDark; ctx.fillRect(sx, sy, U, U); }
}
function text(ctx, str, x, y, size, color, align = 'left') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function icon(ctx, rows, x, y, pal, u = U) {   // rows: strings of palette keys, '.' = empty; u: the cell size (Build 369)
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const k = rows[j][i]; if (k !== '.') { ctx.fillStyle = pal[k]; ctx.fillRect(x + i * u, y + j * u, u, u); } }
}
const ICONS = {
  coin: { rows: ['.oooo.', 'oyyyyo', 'oyddyo', 'oyddyo', 'oyyyyo', '.oooo.'], pal: { o: '#b57a1f', y: '#f6c453', d: '#e9a93a' } },
  bolt: { rows: ['...yy..', '..yy...', '.yyyy..', '..lyyy.', '...yy..', '..yy...', '.y.....'], pal: { y: '#f6c453', l: '#fff1b8' } },
  apple: { rows: ['...s.g.', '..rrgg.', '.rlrrrr', 'rlrrrrr', 'rrrrrrr', '.rrrrr.', '..rr.r.'], pal: { r: '#d9453d', l: '#f08a7d', s: '#5a3a1e', g: '#7fb04a' } },
  drop: { rows: ['...b...', '..bbb..', '.bbbbb.', 'bblbbbb', 'bbbbbbb', '.bbbbb.', '..bbb..'], pal: { b: '#3f8fd6', l: '#a9d8f7' } },
  sun: { rows: ['..y.y..', '.yyyyy.', 'yyyoyyy', '.yyyyy.', '..y.y..'], pal: { y: '#f6c453', o: '#fff1b8' } },
  moon: { rows: ['..www..', '.ww....', 'ww.....', '.ww....', '..www..'], pal: { w: '#e9eef7' } },
  rain: { rows: ['.ggggg.', 'ggggggg', '.b.b.b.', 'b.b.b.b'], pal: { g: '#9aa3b2', b: '#6fb1e8' } },
  snow: { rows: ['..w.w..', '.w.w.w.', 'w.www.w', '.w.w.w.', '..w.w..'], pal: { w: '#e9f2fb' } },
  storm: { rows: ['.ggggg.', 'ggddggg', '..yy...', '.yy....', '..y....'], pal: { g: '#7d8696', d: '#5c6473', y: '#f6c453' } },
  heat: { rows: ['..o.o..', '.ooyoo.', 'ooyyyoo', '.ooyoo.', '..o.o..'], pal: { o: '#e8823a', y: '#ffd36a' } },
  frost: { rows: ['...b...', '.b.b.b.', '..bbb..', 'bbbwbbb', '..bbb..', '.b.b.b.', '...b...'], pal: { b: '#8fc4ef', w: '#ffffff' } },
  hail: { rows: ['.ggggg.', 'ggggggg', '.w..w..', '...w..w', 'w.w....'], pal: { g: '#9aa3b2', w: '#ffffff' } },
  humid: { rows: ['...b...', '..bbb..', '.bbbbb.', '.blbbb.', '..bbb..', 'w.w.w.w', '.w.w.w.'], pal: { b: '#3f8fd6', l: '#a9d8f7', w: '#8fb8d8' } },
  sprout: { rows: ['gg...gg', 'ggg.ggg', '.ggggg.', '...g...', '...g...', '.sssss.', 'sssssss'], pal: { g: '#6fae3e', s: '#8a5a2b' } },
  chart: { rows: ['.....g.', '...g.g.', '.g.g.g.', '.g.g.g.', '.g.g.g.', 'kkkkkkk'], pal: { g: '#3f8f4f', k: '#3b2314' } },
  box: { rows: ['kkkkkkk', 'kbbbbbk', 'kkkkkkk', 'kbbbbbk', 'kbbbbbk', 'kkkkkkk'], pal: { k: '#5a3a1e', b: '#c08a4a' } },
  flower: { rows: ['..ppp..', '.ppypp.', '..ppp..', '...g...', '.g.g...', '..gg...'], pal: { p: '#d76ba3', y: '#f6c453', g: '#6fae3e' } },
  night: { rows: ['..www..', '.ww....', 'ww.....', '.ww....', '..www..'], pal: { w: '#4a5a86' } },
  cloud: { rows: ['..ggg..', '.ggggg.', 'ggggggg', '.ggggg.'], pal: { g: '#9aa3b2' } },
  // Build 270: what you last ate
  warm: { rows: ['.w..w..', '..w..w.', '.w..w..', 'kkkkkkk', 'kssssk.', '.kssk..', '..kk...'], pal: { w: '#ffffff', k: '#8a5a2b', s: '#e9a93a' } },
  steady: { rows: ['.kkkkk.', 'kbbbbbk', 'kbcccbk', 'kbcccbk', 'kbcccbk', 'kbbbbbk', '.kkkkk.'], pal: { k: '#8a5a2b', b: '#c08a4a', c: '#f3dfb0' } },
  sugar: { rows: ['.kkkkk.', '.wwwww.', 'wrrrrrw', 'wrlrrrw', 'wrrrrrw', 'wrrrrrw', '.wwwww.'], pal: { k: '#8a5a2b', w: '#cfe3ee', r: '#c8323c', l: '#f08a7d' } },
  fed: { rows: ['...y...', '...y...', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', 'y.....y'], pal: { y: '#e9a93a' } },
  sour: { rows: ['....g..', '..yyg..', '.yyyyy.', 'yywyyyy', '.yyyyyo', '..yyy..', '.......'], pal: { g: '#6fae3e', y: '#f2d23c', w: '#fff6b0', o: '#c9a21c' } },   // Build 345: a lemon
  dip: { rows: ['...b...', '...b...', '...b...', 'b..b..b', '.b.b.b.', '..bbb..', '...b...'], pal: { b: '#8a6a44' } },
  hot: { rows: ['...g...', '..gg...', '.rrr...', '.rrrr..', '..rrrr.', '...rrr.', '....rr.'], pal: { g: '#6fae3e', r: '#d9453d' } },
  salty: { rows: ['.kkkkk.', '.k.k.k.', '.kkkkk.', '.wwwww.', '.wwwww.', '.wwwww.', '.kkkkk.'], pal: { k: '#7d8696', w: '#f4f6fa' } },
  queasy: { rows: ['..ggg..', '.g...g.', 'g..g..g', 'g.g.g.g', 'g..g..g', '.g...g.', '..ggg..'], pal: { g: '#5fae4a' } },
  // Build 431: the funny ones
  garlic: { rows: ['...g...', '...g...', '.wwww..', 'wwkwww.', 'wkwwkw.', 'wwwwww.', '.wwww..'], pal: { g: '#6fae3e', w: '#f4f1ea', k: '#c9bfae' } },
  tears: { rows: ['...b...', '..bbb..', '.bbbbb.', '.bbwbb.', '.bbbbb.', '..bbb..', '.......'], pal: { b: '#4f9fe0', w: '#cfe8ff' } },
  pucker: { rows: ['.yyyyy.', 'yykykyy', 'yyyyyyy', 'yykkkyy', 'yyykyyy', '.yyyyy.', '.......'], pal: { y: '#f2d23c', k: '#6a4a10' } },
  freeze: { rows: ['b..b..b', '.b.b.b.', '..bbb..', 'bbbwbbb', '..bbb..', '.b.b.b.', 'b..b..b'], pal: { b: '#6fc0f0', w: '#ffffff' } },
  coma: { rows: ['kkkk...', '..k....', '.k.....', 'kkkk...', '....zzz', '.....z.', '....zzz'], pal: { k: '#4a5a86', z: '#7d8aaf' } },
  hiccup: { rows: ['.......', 'k.k.k..', 'k.k....', 'kkk.k..', 'k.k.k..', 'k.k.k..', '.......'], pal: { k: '#8a5a2b' } },
  tipsy: { rows: ['.fff...', '.aaa.k.', '.aaa.k.', '.aaakk.', '.aaa...', '.aaa...', '.kkk...'], pal: { a: '#e2b53a', f: '#f4f0e6', k: '#8a5a2b' } },   // Build 545: a mug
};
// Build 270: an effect's icon in a little frame; its edge is the clock, lit from the top middle round, going dark as it runs out
// Build 369: drawn a size bigger (u), and for its first while it glows and bobs so it is noticed
function effectIcon(ctx, e, x, y, u = U, glow = 0) {
  const n = 12, cells = []; if (glow > 0) { ctx.fillStyle = `rgba(255,214,90,${(0.55 * glow).toFixed(2)})`; ctx.fillRect(x - 2 * U, y - 2 * U, n * u + 4 * U, n * u + 4 * U); } for (let i = 0; i < n; i++) cells.push([i, 0]); for (let j = 1; j < n; j++) cells.push([n - 1, j]); for (let i = n - 2; i >= 0; i--) cells.push([i, n - 1]); for (let j = n - 2; j > 0; j--) cells.push([0, j]);
  const start = cells.findIndex(([i, j]) => i === n / 2 && j === 0), lit = Math.ceil(e.share * cells.length);
  ctx.fillStyle = COL.frameDark; ctx.fillRect(x, y, n * u, n * u); ctx.fillStyle = e.good ? '#eef5dc' : '#f7e1d8'; ctx.fillRect(x + u, y + u, (n - 2) * u, (n - 2) * u);
  ctx.fillStyle = e.good ? '#6fae3e' : '#d9533a'; for (let k = 0; k < lit; k++) { const [i, j] = cells[(start + k) % cells.length]; ctx.fillRect(x + i * u, y + j * u, u, u); }
  const I = ICONS[e.k]; if (I) icon(ctx, I.rows, x + 2.5 * u, y + 2.5 * u, I.pal, u);
}
// Build 233: the same little icons for the DOM (the morning paper's column heads), px CSS pixels to a cell
export function paperIcon(name, px = 2) {
  const ic = ICONS[name] || ICONS.sun, c = document.createElement('canvas'), w = Math.max(...ic.rows.map(r => r.length));
  c.width = w * px; c.height = ic.rows.length * px; const ctx = c.getContext('2d');
  for (let j = 0; j < ic.rows.length; j++) for (let i = 0; i < ic.rows[j].length; i++) { const k = ic.rows[j][i]; if (k !== '.') { ctx.fillStyle = ic.pal[k]; ctx.fillRect(i * px, j * px, px, px); } }
  return c;
}

function bar(ctx, x, y, w, h, frac, color, light, iconName) {
  const ic = ICONS[iconName]; icon(ctx, ic.rows, x + Math.round((w - ic.rows[0].length * U) / 2), y - 9 * U, ic.pal);
  ctx.fillStyle = COL.frameDark; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = COL.wood; ctx.fillRect(x + U, y + U, w - 2 * U, h - 2 * U);
  ctx.fillStyle = '#2a1a10'; ctx.fillRect(x + 2 * U, y + 2 * U, w - 4 * U, h - 4 * U);
  const inner = h - 4 * U, fill = Math.round(inner * Math.max(0, Math.min(1, frac)));
  if (fill > 0) {
    ctx.fillStyle = color; ctx.fillRect(x + 2 * U, y + 2 * U + inner - fill, w - 4 * U, fill);
    ctx.fillStyle = light; ctx.fillRect(x + 2 * U, y + 2 * U + inner - fill, U, fill); ctx.fillRect(x + 2 * U, y + 2 * U + inner - fill, w - 4 * U, U);
  }
  for (let yy = y + 2 * U + U * 6; yy < y + h - 2 * U; yy += U * 6) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 2 * U, yy, w - 4 * U, 1); }
}

export function hotbarRects(vw, vh, n = CONFIG.inventory.hotbar) {   // Build 212: n, how many pockets you have
  const pad = 4 * U, slot = 16 * U, gap = U, hw = n * slot + (n - 1) * gap + 8 * U, hx = Math.round((vw - hw) / 2), hy = vh - pad - 24 * U;
  const slots = []; for (let i = 0; i < n; i++) slots.push({ x: hx + 4 * U + i * (slot + gap), y: hy + 4 * U, w: slot, h: slot });
  return { x: hx, y: hy, w: hw, h: 24 * U, slots };
}
// An icon at half size (8×8) for small tags: each 2×2 block keeps its commonest colour instead of being smoothed, so it
// stays crisp. Cached per source canvas.
const minis = new WeakMap();
export function miniIcon(src) {
  if (!src) return null; if (minis.has(src)) return minis.get(src);
  const k = document.createElement('canvas'); k.width = 16; k.height = 16; const kc = k.getContext('2d'); kc.imageSmoothingEnabled = false; kc.drawImage(src, 0, 0, 16, 16);
  const d = kc.getImageData(0, 0, 16, 16).data, c = document.createElement('canvas'); c.width = 8; c.height = 8; const ctx = c.getContext('2d');
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const votes = new Map();
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const i = ((y * 2 + dy) * 16 + x * 2 + dx) * 4; if (d[i + 3] < 128) continue; const key = `${d[i]},${d[i + 1]},${d[i + 2]}`; votes.set(key, (votes.get(key) || 0) + 1); }
    let best = null, n = 0; for (const [key, v] of votes) if (v > n) { best = key; n = v; }
    if (best) { ctx.fillStyle = `rgb(${best})`; ctx.fillRect(x, y, 1, 1); }
  }
  minis.set(src, c); return c;
}
export function itemSprite(it, species, sized = false) {   // sized: drawn at the size gene, for produce held or lying in the world
  if (!it) return null;
  if (it.kind === 'tool') return toolIcon(it.tool);
  if (it.kind === 'seed') { const g = species[it.species]?.genome; return g ? ((g.corm || 0) >= 0.5 ? cormIcon(g) : seedIcon(Math.round(g.hue1), g.sat1, g.light1)) : null; }   // Build 482: a corm is a bulb, not seeds
  if (it.kind === 'crop') { const sp = species[it.species]; return sp ? produceSprite(sp, sized, !!it.u) : null; }
  if (it.kind === 'product') { const sp = species[it.species]; return sp ? driedSprite(sp, sized) : null; }
  if (it.kind === 'fert') return fertIcon(fertLook(it.fert));
  if (it.kind === 'fuel') return fuelIcon();
  if (it.kind === 'stationplan') return stationPlanIcon();   // Build 307
  if (it.kind === 'cover') return coverIcon();
  if (it.kind === 'bottle') return bottleIcon(it.sips ?? 0);
  if (it.kind === 'ale') return sized ? aleBottleHeld(BAR_ALE) : aleBottleIcon(BAR_ALE);   // Build 499 (663: a bottle; 8 px in the hand)
  if (sized && it.kind === 'dish' && it.dish === 'ale') return drinkBottleHeld(it);   // Build 663: the hand's bottle (699: by kind)
  if (it.kind === 'cup') return cupSprite();   // Build 542
  if (it.kind === 'sprinkler') return sprinklerSprite(it.level || 0, 0);
  if (it.kind === 'pump') return pumpIcon(it.level || 0);
  if (['generator', 'picker', 'hopper', 'line', 'belt', 'dryer', 'splitter', 'filter', 'gate', 'dcrate', 'planter', 'pusher', 'fueltank', 'desal', 'cistern', 'solar', 'battery', 'cable', 'bin', 'coverrail'].includes(it.kind)) return stationIcon(it.level && ['generator', 'picker', 'planter', 'dryer', 'belt'].includes(it.kind) ? it.kind + it.level : it.kind);
  if (it.kind === 'drain') return drainIcon();   // Build 718
  if (it.kind === 'fishfeeder') return fishFeederIcon();   // Build 725
  if (it.kind === 'path' || it.kind === 'lamp') return decoIcon(it);   // Build 791
  if (it.kind === 'easel') return easelIcon();
  if (it.kind === 'picture') return pictureIcon(it);   // Build 795
  if (it.kind === 'stockboard') return stockBoardIcon();   // Build 734
  if (it.kind === 'pondmat') return pondMatIcon();   // Build 728
  if (it.kind === 'pipe') return pipeSprite(10);
  if (it.kind === 'chest') return chestSprite(false, false, it.level || 0);
  if (it.kind === 'seedrack') return seedRackIcon();   // Build 195
  if (it.kind === 'compostbin') return compostBinIcon();
  if (it.kind === 'breedbench') return breedBenchIcon();   // Build 762
  if (it.kind === 'egg') return henEggIcon(eggLook(species[it.species]));   // Build 316
  if (it.kind === 'hen') return henIcon(it.level ?? 1);
  if (it.kind === 'rooster') return roosterIcon(it.level ?? 1);   // Build 332
  if (it.kind === 'bird' || it.kind === 'bcrate') return it.birds ? birdCrateSprite(it.birds) : birdCrateIcon();
  if (it.kind === 'fence') return fenceIcon();   // Build 336
  if (it.kind === 'fgate') return fenceGateIcon();
  if (it.kind === 'meat') return meatIcon(it.product);   // Build 333
  if (it.kind === 'feeder') return feederIcon();
  if (it.kind === 'xmastree') return xmasTreeIcon();   // Build 623
  if (it.kind === 'presents') return presentsSprite(); if (it.kind === 'snowball') return snowballIcon();   // Build 644
  if (it.kind === 'coop') return coopIcon();
  if (it.kind === 'barn') return barnIcon();   // Build 360
  if (it.kind === 'cow' || it.kind === 'bull') return cowIcon(it.kind, it.kind === 'bull' ? 2 : 0);
  if (it.kind === 'cattle') return cowIcon('cow', it.level || 0);   // Build 361: a cow on the forks
  if (it.kind === 'stable') return stableIcon();   // Build 477
  if (it.kind === 'mare' || it.kind === 'stallion' || it.kind === 'horse') return horseIcon('mare', it.level || 0);
  if (it.kind === 'milk') return milkIcon();
  if (it.kind === 'withered') return witheredSprite();
  if (it.kind === 'pulled') { const sp = species[it.species]; return sp ? cropSprite(sp, it.unknown ? 1 : 2, 0) : witheredSprite(); }
  return kitchenIcon(it);   // Build 247: jars, jam, sugar and the kitchen's pieces (or null)
}

// Build 621: the sheds' worth, counted once a game minute and when something is moved, not every frame
export function drawHud(ctx, state, vw, vh, selected = 0, extra = {}) {
  const pad = 4 * U; pictureState(state);
  // money (top-left) with the two numbers that move: last night's sale and what is planted
  const money = formatMoney(extra.money ?? state.money);
  const y = S.yesterday(state), rate = S.fieldValue(state);
  const lines = [];
  lines.push(['Sold last night', y ? formatMoney(y.sale) : 'nothing yet', COL.text]);
  lines.push(['In the ground', rate > 0 ? `${formatMoney(rate)} at harvest` : 'nothing', rate > 0 ? '#3f7a1f' : COL.text]);   // Build 631: the crops alone again. The sheds' figure is in Stats, General (Cillian: off-putting here)
  if (state.loan) lines.push(['Owed the bank', `${formatMoney(state.loan.owed)}, +${pct(loanRate(state))} a night`, '#a0462f']);
  if (!state.truck) lines.push(['Crate', `${S.crateCount(state)} / ${state.crate.capacity} a night`, S.crateCount(state) >= state.crate.capacity ? '#a0462f' : COL.text]);
  if (state.truck) { const bb = S.bayBoard(state); lines.push(['Truck', `${bb.loaded} / ${bb.slots} crates${bb.waiting ? `, ${bb.waiting} waiting` : ''}`, bb.loaded >= bb.slots ? '#a0462f' : COL.text]); }
  if (state.market?.at) lines.push(['At the stall', `${state.market.today.sold} sold, ${formatMoney(state.market.today.money)}`, '#3f7a1f']);
  ctx.font = `20px ${FONT}`; const mw = ctx.measureText(money).width;
  ctx.font = `9px ${FONT}`; const lw = Math.max(...lines.map(([k, v]) => ctx.measureText(`${k}    ${v}`).width));
  const pitch = 6 * U, top = 21 * U;
  const pw = Math.max(60 * U, mw + 22 * U, lw + 16 * U), ph = top + lines.length * pitch + 4 * U;
  panel(ctx, pad, pad, pw, ph);
  if (extra.flash > 0) { ctx.fillStyle = `rgba(246,196,83,${0.45 * extra.flash})`; ctx.fillRect(pad + 4 * U, pad + 4 * U, pw - 8 * U, ph - 8 * U); }
  { const b = extra.bump || 0, hop = Math.round(b * 2) * U / 3 * 3; icon(ctx, ICONS.coin.rows, pad + 6 * U, pad + 7 * U - Math.round(b * U), ICONS.coin.pal); text(ctx, money, pad + 14 * U, pad + 6.5 * U - hop / 3, 20, b > 0.25 ? '#c9a227' : COL.goldDark); }   // Build 693: the coin hops and the sum brightens as coins land
  ctx.fillStyle = COL.paperShade; ctx.fillRect(pad + 6 * U, pad + 17 * U, pw - 12 * U, U);   // rule under the money
  lines.forEach(([k, v, c], i) => { const ly = pad + top + i * pitch; text(ctx, k, pad + 7 * U, ly, 9, '#8a6a44'); text(ctx, v, pad + pw - 7 * U, ly, 9, c, 'right'); });
  // date & time (top-right)
  const h = S.hourOf(state), hh = Math.floor(h), mm = Math.floor((state.minutes % 60) / 10) * 10;
  const ampm = hh >= 12 ? 'PM' : 'AM', h12 = ((hh + 11) % 12) + 1;
  const hum = S.humidityOf(state), fcTop = S.forecastWords(state.forecast)[0], fcWord = fcTop ? `${Math.round(fcTop.p * 100)}% ${fcTop.word.replace(/^a /, '')}` : 'fair';
  ctx.font = `9px ${FONT}`; const rowW = Math.max(ctx.measureText('Humidity').width + ctx.measureText(`${hum}% ${S.humidityWord(hum)}`).width, ctx.measureText('Tomorrow').width + ctx.measureText(fcWord).width);
  const dw = Math.max(80 * U, Math.ceil(rowW + 22 * U + 10)), dx = vw - pad - dw;   // Build 187: wide enough that a long forecast never runs into its label
  panel(ctx, dx, pad, dw, 57 * U);
  // the season, and (Build 168) which of its days this is, in small: "Autumn  day 1/7"
  text(ctx, S.seasonName(state), dx + 6 * U, pad + 6 * U, 12, COL.text); { const nw = ctx.measureText(S.seasonName(state)).width; text(ctx, `day ${S.seasonDay(state)}/${CONFIG.seasons.length}`, dx + 6 * U + nw + 6, pad + 6 * U + 3, 8, '#8a6a44'); }
  text(ctx, `${h12}:${String(mm).padStart(2, '0')} ${ampm}`, dx + 6 * U, pad + 16 * U, 12, COL.text);
  const wx = S.weatherToday(state), wi = wx?.snow ? ICONS.snow : wx?.storm ? ICONS.storm : state.rainToday ? ICONS.rain : (h >= 20 || h < 6) ? ICONS.moon : wx?.heat ? ICONS.heat : ICONS.sun;
  icon(ctx, wi.rows, dx + dw - 14 * U, pad + 7 * U, wi.pal);
  // humidity: how fast beds dry today. A labelled row under its own rule.
  ctx.fillStyle = COL.paperShade; ctx.fillRect(dx + 6 * U, pad + 26 * U, dw - 12 * U, U);
  icon(ctx, ICONS.humid.rows, dx + 6 * U, pad + 30 * U, ICONS.humid.pal);
  text(ctx, 'Humidity', dx + 15 * U, pad + 31 * U, 9, '#8a6a44');
  text(ctx, `${hum}% ${S.humidityWord(hum)}`, dx + dw - 7 * U, pad + 31 * U, 9, hum >= 65 ? '#3f6fa8' : hum < 40 ? '#b5834f' : COL.text, 'right');
  // Build 113: tomorrow's likeliest weather and its odds; the full forecast is in the morning report
  { const top = fcTop, bad = top && ['frost', 'hail', 'storm', 'heat'].includes(top.k);
    text(ctx, 'Tomorrow', dx + 15 * U, pad + 42 * U, 9, '#8a6a44');
    text(ctx, fcWord, dx + dw - 7 * U, pad + 42 * U, 9, bad && top.p >= 0.5 ? '#a0462f' : bad ? '#b5834f' : COL.text, 'right');
    const fi = !top ? ICONS.sun : top.word === 'snow' ? ICONS.snow : top.k === 'rain' ? ICONS.rain : top.k === 'storm' ? ICONS.storm : top.k === 'heat' ? ICONS.heat : top.k === 'frost' ? ICONS.frost : ICONS.hail;
    icon(ctx, fi.rows, dx + 6 * U, pad + 41.5 * U, fi.pal); }
  // bars (bottom-right): health, hunger, thirst
  const bw = 10 * U, bh = 44 * U, by = vh - pad - bh, bx = vw - pad - 3 * bw - 2 * 4 * U;
  const tired = S.isTired(state), blink = tired && Math.floor(Date.now() / 500) % 2 === 0;
  bar(ctx, bx, by, bw, bh, state.energy / S.energyCap(state), tired ? '#d9533a' : '#e9b93a', tired ? '#f08a73' : '#ffe08a', 'bolt');   // energy: red when you are worn out
  if (tired) { const tw = 3 * bw + 2 * 4 * U; ctx.fillStyle = blink ? '#a0462f' : COL.frameDark; ctx.fillRect(bx, by - 20 * U, tw, 9 * U); ctx.fillStyle = COL.paper; ctx.fillRect(bx + U, by - 19 * U, tw - 2 * U, 7 * U); text(ctx, 'TIRED', bx + tw / 2, by - 17.5 * U, 8, '#a0462f', 'center'); }
  else if ((state.thirst ?? 100) < CONFIG.needs.weakBelow) { const tw = 3 * bw + 2 * 4 * U; ctx.fillStyle = Math.floor(Date.now() / 500) % 2 === 0 ? '#2f6fa0' : COL.frameDark; ctx.fillRect(bx, by - 20 * U, tw, 9 * U); ctx.fillStyle = COL.paper; ctx.fillRect(bx + U, by - 19 * U, tw - 2 * U, 7 * U); text(ctx, (state.thirst ?? 100) <= 0 ? 'DRIED OUT' : 'THIRSTY', bx + tw / 2, by - 17.5 * U, 8, '#2f6fa0', 'center'); }   // Build 371
  bar(ctx, bx + bw + 4 * U, by, bw, bh, (state.hunger ?? 100) / 100, '#d9533a', '#f08a73', 'apple');
  bar(ctx, bx + 2 * (bw + 4 * U), by, bw, bh, (state.thirst ?? 100) / 100, '#3f8fd6', '#8cc6f0', 'drop');
  // Build 270: what you last ate, beside the bars: up from the bottom in threes, a hover says what each does and how long is left
  const now = typeof performance !== 'undefined' ? performance.now() : 0, eu = 4, es = 12 * eu;   // Build 369: a size bigger, and a new one glows and bobs for its first half hour
  const effects = activeEffects(state).map((e, i) => { const age = state.minutes - (e.from ?? -999), fresh = age < 30 ? 1 - age / 30 : 0, bob = fresh ? Math.round(Math.abs(Math.sin(now / 220)) * 2 * U * fresh) : 0, x = bx - es - 4 * U - (es + 4 * U) * Math.floor(i / 3), y = by + bh - es - (i % 3) * (es + 4 * U) - bob; effectIcon(ctx, e, x, y, eu, fresh ? 0.5 + 0.5 * Math.sin(now / 160) : 0); const m = Math.ceil(e.left), t = m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; return { x, y, w: es, h: es, label: `${e.name} · ${t}`, title: e.name, text: `${t} left. ${e.says}`, good: e.good }; });
  // hotbar (bottom-centre)
  const hb = hotbarRects(vw, vh, state.inventory.slots.length);
  panel(ctx, hb.x, hb.y, hb.w, hb.h);
  hb.slots.forEach((r, i) => {
    const it = state.inventory.slots[i], sel = i === selected;
    ctx.fillStyle = sel ? COL.gold : COL.frameDark; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = COL.paperShade; ctx.fillRect(r.x + U, r.y + U, r.w - 2 * U, r.h - 2 * U);
    ctx.fillStyle = sel ? '#fff4d6' : COL.paper; ctx.fillRect(r.x + 2 * U, r.y + 2 * U, r.w - 4 * U, r.h - 4 * U);
    if (it) {
      const img = itemSprite(it, state.species); if (img) { if (img.width === 24) ctx.drawImage(img, r.x, r.y, r.w, r.h); else ctx.drawImage(img, r.x + 2 * U, r.y + 2 * U, r.w - 4 * U, r.h - 4 * U); }   /* Build 601: a 24 icon at 2x over the slot, its own margin the inset */
      if (it.kind !== 'tool' && it.qty > 1) text(ctx, String(it.qty), r.x + r.w - 2 * U, r.y + r.h - 4 * U, 7, COL.text, 'right');
      { const L = S.freshLook(it, state.minutes); if (L) { ctx.fillStyle = '#2a1a10'; ctx.fillRect(r.x + 2 * U, r.y + 2 * U, 3 * U, 3 * U); ctx.fillStyle = L.frozen ? '#8fd0f5' : L.f >= 1 ? '#6fae3e' : L.f > 0.6 ? '#e9a93a' : '#c8503a'; ctx.fillRect(r.x + 2.5 * U, r.y + 2.5 * U, 2 * U, 2 * U); } }   // Build 252: how fresh it is (Build 326: a dot in the corner, not a bar; the card says how fresh)
      if (it.kind === 'tool' && it.tool === 'can') {   // water level
        const fw = r.w - 4 * U, f = state.can.water / state.can.capacity;
        ctx.fillStyle = '#2a1a10'; ctx.fillRect(r.x + 2 * U, r.y + r.h - 3 * U, fw, U);
        ctx.fillStyle = '#3f8fd6'; ctx.fillRect(r.x + 2 * U, r.y + r.h - 3 * U, Math.round(fw * f), U);
      }
    } else text(ctx, String((i + 1) % 10), r.x + 2 * U, r.y + 2 * U, 6, '#b8a080');
  });
  // Build 260: something has stopped: a sign beside the pockets with how many, a click opens the list
  let sign = null; const P = extra.problems; if (P?.length) {   // Build 312: a warning triangle in the middle, the count on a tag at the corner
    const stops = P.filter(p => p.k === 'stop').reduce((a, p) => a + p.n, 0), n = stops || P.reduce((a, p) => a + p.n, 0), w = 20 * U, x = hb.x - w - 4 * U, hot = stops > 0, y = hb.y + 2 * U + (hot && Math.floor(Date.now() / 450) % 2 ? -U : 0); sign = { x, y: hb.y + 2 * U, w, h: 20 * U };
    ctx.fillStyle = COL.frameDark; ctx.fillRect(x, y, w, 20 * U); ctx.fillStyle = '#e4cf9f'; ctx.fillRect(x + U, y + U, w - 2 * U, 18 * U);
    const c = hot ? '#d0402a' : '#9a7a50', mid = x + w / 2;
    for (let r = 0; r < 8; r++) { const hw = r * U, ry = y + 2 * U + r * 2 * U; ctx.fillStyle = COL.frameDark; ctx.fillRect(mid - hw - U, ry, 2 * hw + 2 * U, 2 * U); ctx.fillStyle = hot ? '#ffd84a' : '#f5e6c3'; ctx.fillRect(mid - hw, ry, 2 * hw, r === 7 ? U : 2 * U); }   // outlined, in steps of two
    ctx.fillStyle = c; ctx.fillRect(mid - U, y + 7 * U, 2 * U, 5 * U); ctx.fillRect(mid - U, y + 13 * U, 2 * U, 2 * U);   // the mark
    const label = n > 99 ? '99+' : String(n), tw = (ctx.font = `8px ${FONT}`, Math.max(7 * U, Math.round(ctx.measureText(label).width) + 4 * U)), tx = x + w - tw + 3 * U, ty = y - 3 * U;
    ctx.fillStyle = COL.frameDark; ctx.fillRect(tx, ty, tw, 9 * U); ctx.fillStyle = hot ? '#c8402a' : '#8a6a44'; ctx.fillRect(tx + U, ty + U, tw - 2 * U, 7 * U); text(ctx, label, tx + tw / 2, ty + 2 * U, 8, '#fff4d6', 'center');
  }
  // Build 278: the map button, right of the pockets: a folded paper map
  let map = null; if (!state.market?.at) { const x = hb.x + hb.w + 4 * U, y = hb.y + 2 * U, w = 20 * U; map = { x, y, w, h: 20 * U };
    ctx.fillStyle = COL.frameDark; ctx.fillRect(x, y, w, 20 * U); ctx.fillStyle = '#e4cf9f'; ctx.fillRect(x + U, y + U, w - 2 * U, 18 * U);
    const mx = x + 3 * U, my = y + 4 * U, cols = ['#7fae55', '#6a9a48', '#7fae55']; for (let i = 0; i < 3; i++) { ctx.fillStyle = cols[i]; ctx.fillRect(mx + i * 5 * U, my + (i % 2 ? U : 0), 4 * U, 11 * U); ctx.fillStyle = 'rgba(40,25,15,0.25)'; ctx.fillRect(mx + i * 5 * U + 3 * U, my + (i % 2 ? U : 0), U, 11 * U); }   // three folded panels
    ctx.fillStyle = '#c0643f'; ctx.fillRect(mx + 6 * U, my + 3 * U, 2 * U, 2 * U); ctx.fillStyle = '#4f8fcf'; ctx.fillRect(mx + 11 * U, my + 7 * U, 2 * U, U); ctx.fillStyle = '#b89a68'; ctx.fillRect(mx + U, my + 8 * U, 12 * U, U); ctx.fillStyle = '#d9453d'; ctx.fillRect(mx + 2 * U, my + 3 * U, U, U); }   // the kitchen, a truck, the track, you
  return { sign, effects, map, money: { x: pad, y: pad, w: pw, h: ph } };   // Build 202: a click on the money opens the stats
}

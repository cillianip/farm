// Build 761: somebody at your counter with a picture (the mock Cillian passed: screenshots/art/offer.png). The picture on the
// left: look closely (a glass that follows the pointer), turn it over, look it up on the computer. On the right who is
// selling, what you have seen so far, and the bargain. It runs on the screen of whoever opened it, a guest's too; the answers
// go through ui.artDo. drawPictures: what you have bought.
import { paint, worn, W, H } from '../painters.js';
import { CONFIG } from '../config.js';
import { pictureOf, pictureSeed, pictureOpts, parseKey, painter, money, nice, moved } from '../art.js';
import { goodOf, goodMoved } from '../goods.js';
import { goodPicture, goodCut } from './goodsart.js';
import { whereIs, standPic, LOOKS, seen, tellOf, titleOf, yours, picById, copyPrice, worthToday, isGood } from '../dealer.js';
import { villagerSprite } from './sprites.js';
import { festive } from '../festive.js';

const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const kept = new Map();
// Build 773: a tool or a toy on the cloth; `tried`: as you find it when you try it; `cut`: alone, for the stall's counter
export function goodCanvas(key, tried = false, cut = false) { const id = `${key}|${tried ? 1 : 0}${cut ? 'c' : ''}`; if (kept.has(id)) return kept.get(id); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H); im.data.set(cut ? goodCut(key, tried) : goodPicture(key, tried)); x.putImageData(im, 0, 0); kept.set(id, c); if (kept.size > 80) kept.delete(kept.keys().next().value); return c; }
// the very thing in front of you, its fake's mistake and all
export function realCanvas(state, key, fake) {
  if (isGood(key)) return goodCanvas(key);
  const id = `${state.seed}|${key}|${fake || ''}`; if (kept.has(id)) return kept.get(id); const q = parseKey(key), P = pictureOf(state, key), t = tellOf({ fake }), seed = pictureSeed(state, key), o = pictureOpts(key), d = P.wear ? worn(q.id, seed, P.wear.id, t, o) : paint(q.id, seed, t, o);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H); for (let i = 0; i < W * H; i++) { im.data[i * 4] = d[i * 3]; im.data[i * 4 + 1] = d[i * 3 + 1]; im.data[i * 4 + 2] = d[i * 3 + 2]; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0);
  kept.set(id, c); if (kept.size > 80) kept.delete(kept.keys().next().value); return c;
}
const Z = 4;   // the picture on the screen: 448 × 336
function drawFront(cv, img, lens) {
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, W * Z, H * Z); if (!lens) return;
  const R = 74, k = 11, px = Math.max(0, Math.min(W, lens.x / Z)), py = Math.max(0, Math.min(H, lens.y / Z)); x.save(); x.beginPath(); x.arc(lens.x, lens.y, R, 0, 7); x.fillStyle = '#3b2314'; x.fill(); x.clip(); x.drawImage(img, lens.x - px * k, lens.y - py * k, W * k, H * k); x.restore();
  x.lineWidth = 8; x.strokeStyle = '#3b2314'; x.beginPath(); x.arc(lens.x, lens.y, R, 0, 7); x.stroke(); x.lineWidth = 3; x.strokeStyle = '#d9a84e'; x.stroke();
}
// its back: canvas on a wooden stretcher, or plain paper, with the label and any owner's stamp
function drawBack(cv, state, c) {
  if (isGood(c.key)) return drawUnder(cv, goodOf(c.key));
  const x = cv.getContext('2d'), A = painter(parseKey(c.key).id), paper = !!A.print || /paper/i.test(A.kind), w = cv.width, h = cv.height, F = (a, b, d, e, f) => { x.fillStyle = f; x.fillRect(a, b, d, e); }; F(0, 0, w, h, paper ? '#e6dabd' : '#c4ab7c');
  for (let j = 0; j < h; j += 4) for (let i = (j / 4 % 2) * 4; i < w; i += 8) F(i, j, 4, 4, paper ? '#e2d5b5' : '#b99f70');
  if (!paper) { for (const [a, b, d, e] of [[0, 0, w, 36], [0, h - 36, w, 36], [0, 0, 36, h], [w - 36, 0, 36, h], [w / 2 - 14, 36, 28, h - 72]]) { F(a, b, d, e, '#8c5a2b'); F(a, b, d, 4, '#a87040'); F(a, b + e - 4, d, 4, '#6b4423'); } for (const [a, b] of [[14, 14], [w - 22, 14], [14, h - 22], [w - 22, h - 22]]) F(a, b, 8, 8, '#cfc3a6'); }
  const text = (t, a, b, size, col) => { x.fillStyle = col; x.font = `${size}px VT323, monospace`; x.textAlign = 'center'; x.fillText(t, a, b); };
  F(w / 2 - 130, 74, 260, 92, '#3b2314'); F(w / 2 - 126, 78, 252, 84, '#fbf3dc'); text(titleOf(state, c.key), w / 2, 112, 30, '#3b2314'); text(A.name, w / 2, 144, 26, '#6b4e2e');
  if (c.from) { x.save(); x.translate(w / 2, 238); x.rotate(-0.07); x.strokeStyle = '#8a2f2f'; x.lineWidth = 4; x.strokeRect(-120, -28, 240, 56); text(c.from, 0, 9, 28, '#8a2f2f'); x.restore(); }
}
// Build 773: underneath a tool or a toy: bare wood or painted tin, and the maker's name if there is one
function drawUnder(cv, q) {
  const x = cv.getContext('2d'), w = cv.width, h = cv.height, F = (a, b, d, e, f) => { x.fillStyle = f; x.fillRect(a, b, d, e); }, wood = ['plane', 'scales', 'horse', 'cuckoo'].includes(q.id), soft = q.id === 'bear', gold = ['watch', 'carriage'].includes(q.id) || q.K.group === 'jewel', [a, b, d] = gold ? ['#c79a3a', '#bd9034', '#dcb558'] : wood ? ['#8c5a2b', '#7c4e24', '#a87040'] : soft ? ['#b98a4c', '#ad7f42', '#c89a5c'] : ['#7d838d', '#737983', '#9aa0aa']; F(0, 0, w, h, a);
  if (wood) for (let j = 0; j < h; j += 4) for (let i = 0; i < w; i += 4) { const v = Math.sin(j / 13 + Math.sin(i / 70) * 2.2) + Math.sin(j / 5 + i / 160) * 0.5; if (v > 0.9) F(i, j, 4, 4, b); else if (v < -1.1) F(i, j, 4, 4, d); } else for (let j = 0; j < h; j += 4) for (let i = (j / 4 % 2) * 4; i < w; i += soft ? 8 : 16) F(i, j, 4, 4, (i * 7 + j * 3) % 5 ? b : d);
  if (!soft && q.K.group !== 'jewel') for (const [i, j] of [[26, 26], [w - 42, 26], [26, h - 42], [w - 42, h - 42]]) { F(i, j, 16, 16, '#3b2314'); F(i + 4, j + 4, 8, 8, '#cfc3a6'); F(i + 4, j + 6, 8, 3, '#6b4423'); }
  if (!q.make) return; const best = q.make === 2, m = w / 2, n = h / 2; F(m - 124, n - 44, 248, 88, '#3b2314'); F(m - 120, n - 40, 240, 80, best ? '#e3bd55' : '#e0cfa3'); F(m - 112, n - 32, 224, 64, best ? '#c0912f' : '#cdb988'); F(m - 110, n - 30, 220, 60, best ? '#e3bd55' : '#e0cfa3'); x.fillStyle = '#3b2314'; x.font = '46px VT323, monospace'; x.textAlign = 'center'; x.fillText(q.maker.toUpperCase(), m, n + 14);
}
export function drawOffer(ui, body) {
  const s = ui.state, c = s.market?.caller; if (!c) { body.appendChild(Object.assign(document.createElement('div'), { className: 'pc-note', textContent: 'They have gone.' })); return; }
  if (c.buy) return drawBuyer(ui, body);
  const V = ui.artView?.key === c.key && ui.artView.npc === c.npc ? ui.artView : (ui.artView = { key: c.key, npc: c.npc, mode: '', looked: false, turned: false, bid: null }), good = isGood(c.key) ? goodOf(c.key) : null, tool = !!good && good.K.group !== 'toy', L = LOOKS[c.look], n = s.market.npcs.find(q => q.id === c.npc), lo = Math.max(1, nice(c.first * 0.2)), step = stepOf(c.first); V.bid = Math.max(lo, Math.min(c.ask, V.bid ?? Math.round(c.ask * 0.7 / step) * step));
  body.innerHTML = `<div class="ao"><div class="ao-pic"><div class="ao-frame"><canvas width="${W * Z}" height="${H * Z}"></canvas></div><div class="ao-acts"><button data-a="close">${tool ? { tool: 'Try it', clock: 'Listen to it', jewel: 'Weigh it' }[good.K.group] : 'Look closely'}</button><button data-a="turn">Turn it over</button><button data-a="up">Look it up</button></div></div>
    <div class="ao-side"><div class="ao-who"><canvas class="ao-face" width="16" height="16"></canvas><div class="ao-say">"${esc(c.line)}"</div></div><div class="ao-pat"><span>${esc(c.name)}, ${L.who}</span><span class="ao-pips" title="Patience">${Array.from({ length: c.full }, (_, i) => `<i class="${i < c.patience ? 'on' : ''}"></i>`).join('')}</span></div>
    <div class="ao-seen"><h4>What you have seen</h4>${seen(s, c, V.looked, V.turned).map(t => `<p>${esc(t)}</p>`).join('')}${V.looked && V.turned ? '' : '<p class="ao-wait">No rush: they wait while you look.</p>'}</div><div class="ao-row"><span>They ask</span><b>${money(c.ask)}</b></div><div class="ao-row"><span>You offer</span><input type="range" class="haggle-slider" min="${lo}" max="${c.ask}" step="${step}" value="${V.bid}" aria-label="Your offer"><b class="ao-bid"></b></div></div>
    <div class="ao-foot"><button data-a="no">Not for me</button><span class="ao-cash">You have ${money(Math.floor(s.money))}</span><button data-a="pay">Pay ${money(c.ask)}</button><button class="primary" data-a="offer"></button></div></div>`;
  const cv = body.querySelector('.ao-frame canvas'), img = realCanvas(s, c.key, c.fake), show = lens => V.mode === 'turn' ? drawBack(cv, s, c) : tool ? drawFront(cv, V.mode === 'close' ? goodCanvas(c.key, true) : img) : drawFront(cv, img, lens), q = a => body.querySelector(`[data-a="${a}"]`);
  faceOf(body, n); cv.zoom = { get img() { return V.mode === 'turn' ? null : () => img; }, title: `${good ? good.K.name : 'A picture'} from ${c.name}`, seen: () => { if (!tool) V.looked = true; ui.artDo('stay'); }, done: () => { ui.artDo('stay'); if (ui.openPanel?.key === 'artoffer') ui.refresh(); } };   // Build 765: looking counts as looking closely
  const mark = () => { q('close').classList.toggle('on', V.mode === 'close'); q('turn').classList.toggle('on', V.mode === 'turn'); cv.classList.toggle('glass', V.mode === 'close' && !tool); }, bid = () => { const b = body.querySelector('.ao-bid'), o = q('offer'); b.textContent = money(V.bid); o.textContent = `Offer ${money(V.bid)}`; o.disabled = V.bid > s.money; }; q('pay').disabled = c.ask > s.money; mark(); bid(); show(V.mode === 'close' ? { x: W * Z * 0.72, y: H * Z * 0.62 } : null);
  body.querySelector('.ao-side input').oninput = e => { V.bid = +e.target.value; bid(); };
  cv.onpointermove = cv.onpointerdown = e => { if (V.mode !== 'close' || tool) return; const r = cv.getBoundingClientRect(); show({ x: (e.clientX - r.left) / r.width * cv.width, y: (e.clientY - r.top) / r.height * cv.height }); };
  body.querySelector('.ao').onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'close' || a === 'turn') { V.mode = V.mode === a ? '' : a; if (a === 'close') V.looked = true; else V.turned = true; ui.game.sound.play('ui'); if (a === 'close' && V.mode && good?.K.group === 'clock') { const n = good.bad ? good.id === 'carriage' ? 2 : 0 : 7; for (let i = 0; i < n; i++) setTimeout(() => { if (V.mode === 'close' && ui.openPanel?.key === 'artoffer') ui.game.sound.play('tick'); }, 250 + i * 500); }   /* Build 774: you can hear it */ ui.artDo('stay'); ui.refresh(); }
    else if (a === 'up') { ui.artDo('stay'); ui.web = { tabs: [{ hist: [siteOf(c.key)], at: 0, top: 0 }], on: 0 }; ui.openComputer(); } else ui.artDo(a, a === 'offer' ? V.bid : undefined); };
}
const siteOf = key => isGood(key) ? 'oddments.com/' + goodOf(key).id : 'artnut.com/' + parseKey(key).id;   // Build 773
// Build 763: somebody who wants one of yours: what they offer, what you would take
export function drawBuyer(ui, body) {
  const s = ui.state, c = s.market.caller, o = picById(s, c.buy) || { paid: 0 }, L = LOOKS[c.look], n = s.market.npcs.find(q => q.id === c.npc), usual = worthToday(s, c.key), hi = Math.max(c.price ?? nice(usual * 1.6), c.offer + 1), step = stepOf(c.first), V = ui.artView?.key === c.key && ui.artView.npc === c.npc ? ui.artView : (ui.artView = { key: c.key, npc: c.npc, bid: null }); V.bid = Math.max(c.offer, Math.min(hi, V.bid ?? Math.round((c.offer + hi) / 2 / step) * step));
  body.innerHTML = `<div class="ao"><div class="ao-pic"><div class="ao-frame"><canvas width="${W * Z}" height="${H * Z}"></canvas></div></div>
    <div class="ao-side"><div class="ao-who"><canvas class="ao-face" width="16" height="16"></canvas><div class="ao-say">"${esc(c.line)}"</div></div><div class="ao-pat"><span>${esc(c.name)}, ${L.who}</span><span class="ao-pips" title="Patience">${Array.from({ length: c.full }, (_, i) => `<i class="${i < c.patience ? 'on' : ''}"></i>`).join('')}</span></div>
    <div class="ao-seen"><h4>${esc(titleOf(s, c.key))}</h4>${isGood(c.key) ? `<p>${esc(goodOf(c.key).maker)}</p><p>${esc(goodOf(c.key).state)}</p>` : `<p>${esc(painter(parseKey(c.key).id).name)}</p>`}<p>You paid ${money(o.paid)}</p><p>Usual price today ${money(usual)}</p><p>${c.price != null ? `Your price ${money(c.price)}` : 'Out for offers'}</p></div><div class="ao-row"><span>They offer</span><b>${money(c.offer)}</b></div><div class="ao-row"><span>You ask</span><input type="range" class="haggle-slider" min="${c.offer}" max="${hi}" step="${step}" value="${V.bid}" aria-label="What you ask"><b class="ao-bid"></b></div></div>
    <div class="ao-foot"><button data-a="no">No deal</button><span class="ao-cash"></span><button data-a="ask"></button><button class="primary" data-a="accept">Accept ${money(c.offer)}</button></div></div>`;
  hang(body, s, c.key, o.fake); faceOf(body, n);
  const bid = () => { body.querySelector('.ao-bid').textContent = money(V.bid); body.querySelector('[data-a="ask"]').textContent = `Ask ${money(V.bid)}`; }; bid(); body.querySelector('input').oninput = e => { V.bid = +e.target.value; bid(); };
  body.querySelector('.ao-foot').onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) ui.artDo(a, a === 'ask' ? V.bid : undefined); };
}
const hang = (body, s, key, fake) => { const cv = body.querySelector('.ao-frame canvas'), img = realCanvas(s, key, fake); drawFront(cv, img); cv.zoom = { img: () => img, title: titleOf(s, key) }; };
const stepOf = v => v >= 10000 ? 100 : v >= 1000 ? 10 : v >= 200 ? 5 : 1;
function faceOf(body, n) { const x = body.querySelector('.ao-face').getContext('2d'); x.fillStyle = '#8fb4d4'; x.fillRect(0, 0, 16, 16); x.drawImage(villagerSprite(n?.variant ?? 0, 'down', 0, festive()), 0, 1); }
const outWord = o => o.known ? 'A known fake' : o.out ? o.out.price != null ? `Out at ${money(o.out.price)}` : 'Out for offers' : '';
const whereWord = (s, o) => outWord(o) || ({ stand: 'On a stand at home', pocket: 'In your pocket', away: 'Not with you' })[whereIs(s, o)] || '';   // Build 768
export function drawPictures(ui, body) {
  const s = ui.state, L = yours(s).reverse(), one = ui.artSel != null && L.find(o => o.id === ui.artSel); if (one) return drawOne(ui, body, one);
  const per = 10, pages = Math.max(1, Math.ceil(L.length / per)), p = ui.artPage = Math.min(pages - 1, ui.artPage || 0); if (!L.length) { body.appendChild(ui.uiEmpty('Nothing yet. People bring things to your counter while the stall is open.')); return; }
  ui.uiStats(body, [[L.length, L.length === 1 ? 'thing' : 'things'], [`${L.filter(o => o.out).length} / ${CONFIG.art.deal.sell.out}`, 'out for sale'], [money(L.reduce((n, o) => n + o.paid, 0)), 'paid'], [money(L.filter(o => !o.known).reduce((n, o) => n + o.worth, 0)), 'usual price today']]);
  const g = document.createElement('div'); g.className = 'ao-mine'; body.appendChild(g);
  for (const o of L.slice(p * per, p * per + per)) { const d = document.createElement('button'); d.className = `ao-card${o.out ? ' out' : ''}`; d.innerHTML = `<canvas width="${W}" height="${H}"></canvas><b>${esc(o.name)}</b><span>${esc(o.by)}</span><span>Paid ${money(o.paid)}</span><span>${whereWord(s, o) || `Usually ${money(o.worth)}`}</span>`; d.querySelector('canvas').getContext('2d').drawImage(realCanvas(s, o.key, o.fake), 0, 0); d.onclick = () => { ui.artSel = o.id; ui.artAsk = null; ui.artSure = false; ui.game.sound.play('ui'); ui.refresh(); }; g.appendChild(d); }
  if (pages > 1) { const r = document.createElement('div'); r.className = 'ao-pages'; for (const [t, d] of [['Back', -1], ['More', 1]]) { const b = document.createElement('button'); b.className = 'small'; b.textContent = t; b.disabled = p + d < 0 || p + d >= pages; b.onclick = () => { ui.artPage = p + d; ui.refresh(); }; r.appendChild(b); } r.children[0].after(Object.assign(document.createElement('span'), { textContent: `${p + 1} of ${pages}` })); body.appendChild(r); }
}
const L0 = s => yours(s).filter(o => o.out).length;
// one of yours: set a price or take offers, bring it in, look it up, or own up and sell it as a copy
function drawOne(ui, body, o) {
  const s = ui.state, good = isGood(o.key) ? goodOf(o.key) : null, here = whereIs(s, o), away = here === 'stand' || here === 'away', id = parseKey(o.key).id, up = good ? goodMoved(s, good.id, 30) : moved(s, id, 30), lo = Math.max(1, nice(o.worth * 0.4)), hi = nice(o.worth * 2) + 1, step = stepOf(o.worth), copy = money(copyPrice(s, o)); ui.artAsk = Math.max(lo, Math.min(hi, ui.artAsk ?? o.out?.price ?? o.worth));
  body.innerHTML = `<div class="ao"><div class="ao-pic"><div class="ao-frame"><canvas width="${W * Z}" height="${H * Z}"></canvas></div></div>
    <div class="ao-side"><div class="ao-seen"><h4>${esc(o.name)}</h4><p>${esc(o.by)}</p><p>You paid ${money(o.paid)}</p>${o.known ? '<p>Everyone knows it is a fake.</p>' : `<p>Usual price today ${money(o.worth)}</p><p>${good ? 'Prices' : `${esc(o.by.split(' ')[1])} prices`}: ${up >= 0 ? 'up' : 'down'} ${Math.abs(up * 100).toFixed(0)}% in 30 days</p><p>${whereWord(s, o) || 'Not for sale'}</p>`}${good || here !== 'shop' ? '' : `<p>A picture stand holds it at home (catalogue, Market, ${money(CONFIG.easel.price)})</p>`}${away ? '<p>Bring it here to sell it.</p>' : ''}</div>
    ${o.known || away ? '' : `<div class="ao-row"><span>Price</span><input type="range" class="haggle-slider" min="${lo}" max="${hi}" step="${step}" value="${ui.artAsk}" aria-label="Your price"><b class="ao-bid"></b></div><div class="ao-acts two"><button class="primary" data-a="out"></button><button data-a="offers">Offers only</button></div>`}<div class="ao-acts two"><button data-a="up">Look it up</button>${good || away ? '' : `<button data-a="copy">${ui.artSure ? `Sure? ${copy}` : `Sell as a copy, ${copy}`}</button>`}</div></div>
    <div class="ao-foot"><button data-a="back">Everything</button><span class="ao-cash"></span>${o.out ? '<button data-a="in">Take it in</button>' : !good && here === 'shop' ? '<button data-a="home">Take it home</button>' : ''}</div></div>`;
  hang(body, s, o.key, o.fake); const ask = () => { const b = body.querySelector('.ao-bid'); if (b) { b.textContent = money(ui.artAsk); body.querySelector('[data-a="out"]').textContent = `${o.out ? 'Change to' : 'Put it out at'} ${money(ui.artAsk)}`; } }; ask(); const sl = body.querySelector('input'); if (sl) sl.oninput = () => { ui.artAsk = +sl.value; ask(); };
  body.querySelector('.ao').onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'back') { ui.artSel = null; return ui.refresh(); } if (a === 'up') { ui.web = { tabs: [{ hist: [siteOf(o.key)], at: 0, top: 0 }], on: 0 }; return ui.openComputer(); } if (a === 'copy' && !o.known && !ui.artSure) { ui.artSure = true; return ui.refresh(); } ui.artSure = false; const no = (a === 'out' || a === 'offers') && !o.out && L0(s) >= CONFIG.art.deal.sell.out; ui.artDo(a === 'offers' ? 'out' : a, a === 'out' ? ui.artAsk : undefined, o.id); if (!no) ui.closePanel(); };   /* Build 788 (Cillian): listed, taken in or sold: back in the game */
}

// Build 768: a stand on the farm: the picture on it, large, or your pictures to choose from
export function drawStand(ui, body, x, y) {
  const s = ui.state, at = y * s.world.w + x, e = s.world.tiles[at]?.obj; if (e?.kind !== 'easel') { body.appendChild(ui.uiEmpty('The stand is gone.')); return; }
  const o = standPic(s, e), mine = yours(s).filter(p => !isGood(p.key)), L = mine.filter(p => whereIs(s, p) === 'pocket').reverse(), shop = mine.filter(p => ['shop', 'out'].includes(whereIs(s, p))).length;
  if (o && !ui.standPick) { const v = mine.find(p => p.id === o.id);
    body.innerHTML = `<div class="ao"><div class="ao-pic"><div class="ao-frame"><canvas width="${W * Z}" height="${H * Z}"></canvas></div></div><div class="ao-side"><div class="ao-seen"><h4>${esc(v.name)}</h4><p>${esc(v.by)}</p><p>You paid ${money(v.paid)}</p><p>${v.known ? 'Everyone knows it is a fake' : `Usual price today ${money(v.worth)}`}</p></div></div><div class="ao-foot"><button data-a="off">Take it down</button><span class="ao-cash"></span><button class="primary" data-a="pick">Another picture</button></div></div>`;
    hang(body, s, o.key, o.fake); body.querySelector('.ao-foot').onclick = ev => { const a = ev.target.closest('[data-a]')?.dataset.a; if (a === 'pick') { ui.standPick = true; ui.artPage = 0; ui.game.sound.play('ui'); ui.refresh(); } else if (a) ui.artDo('off', at); }; return; }
  if (!L.length) { body.appendChild(ui.uiEmpty(shop ? `Carry a picture here to hang it. ${shop} ${shop === 1 ? 'is' : 'are'} at your pawnshop: choose one there, then Take it home.` : mine.length ? 'Carry a picture here to hang it.' : 'You have no pictures yet. People bring them to your stall at the market.')); return; }
  const per = 10, pages = Math.ceil(L.length / per), p = ui.artPage = Math.min(pages - 1, ui.artPage || 0), g = document.createElement('div'); g.className = 'ao-mine'; body.appendChild(g);
  for (const v of L.slice(p * per, p * per + per)) { const d = document.createElement('button'); d.className = 'ao-card'; d.innerHTML = `<canvas width="${W}" height="${H}"></canvas><b>${esc(v.name)}</b><span>${esc(v.by)}</span><span>${whereWord(s, v) || `Usually ${money(v.worth)}`}</span>`; d.querySelector('canvas').getContext('2d').drawImage(realCanvas(s, v.key, v.fake), 0, 0); d.onclick = () => { ui.standPick = false; ui.artDo('hang', at, v.id); }; g.appendChild(d); }
  if (pages > 1) { const r = document.createElement('div'); r.className = 'ao-pages'; for (const [t, d] of [['Back', -1], ['More', 1]]) { const b = document.createElement('button'); b.className = 'small'; b.textContent = t; b.disabled = p + d < 0 || p + d >= pages; b.onclick = () => { ui.artPage = p + d; ui.refresh(); }; r.appendChild(b); } r.children[0].after(Object.assign(document.createElement('span'), { textContent: `${p + 1} of ${pages}` })); body.appendChild(r); }
}

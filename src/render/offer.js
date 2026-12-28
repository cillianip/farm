// Build 761: somebody at your counter with a picture (the mock Cillian passed: screenshots/art/offer.png). The picture on the
// left: look closely (a glass that follows the pointer), turn it over, look it up on the computer. On the right who is
// selling, what you have seen so far, and the bargain. It runs on the screen of whoever opened it, a guest's too; the answers
// go through ui.artDo. drawPictures: what you have bought.
import { paint, worn, W, H } from '../painters.js';
import { pictureOf, pictureSeed, pictureOpts, parseKey, painter, money, nice } from '../art.js';
import { LOOKS, seen, tellOf, titleOf, yours } from '../dealer.js';
import { villagerSprite } from './sprites.js';
import { festive } from '../festive.js';

const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const kept = new Map();
// the very thing in front of you, its fake's mistake and all
export function realCanvas(state, key, fake) {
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
  const x = cv.getContext('2d'), A = painter(parseKey(c.key).id), paper = !!A.print || /paper/i.test(A.kind), w = cv.width, h = cv.height, F = (a, b, d, e, f) => { x.fillStyle = f; x.fillRect(a, b, d, e); }; F(0, 0, w, h, paper ? '#e6dabd' : '#c4ab7c');
  for (let j = 0; j < h; j += 4) for (let i = (j / 4 % 2) * 4; i < w; i += 8) F(i, j, 4, 4, paper ? '#e2d5b5' : '#b99f70');
  if (!paper) { for (const [a, b, d, e] of [[0, 0, w, 36], [0, h - 36, w, 36], [0, 0, 36, h], [w - 36, 0, 36, h], [w / 2 - 14, 36, 28, h - 72]]) { F(a, b, d, e, '#8c5a2b'); F(a, b, d, 4, '#a87040'); F(a, b + e - 4, d, 4, '#6b4423'); } for (const [a, b] of [[14, 14], [w - 22, 14], [14, h - 22], [w - 22, h - 22]]) F(a, b, 8, 8, '#cfc3a6'); }
  const text = (t, a, b, size, col) => { x.fillStyle = col; x.font = `${size}px VT323, monospace`; x.textAlign = 'center'; x.fillText(t, a, b); };
  F(w / 2 - 130, 74, 260, 92, '#3b2314'); F(w / 2 - 126, 78, 252, 84, '#fbf3dc'); text(titleOf(state, c.key), w / 2, 112, 30, '#3b2314'); text(A.name, w / 2, 144, 26, '#6b4e2e');
  if (c.from) { x.save(); x.translate(w / 2, 238); x.rotate(-0.07); x.strokeStyle = '#8a2f2f'; x.lineWidth = 4; x.strokeRect(-120, -28, 240, 56); text(c.from, 0, 9, 28, '#8a2f2f'); x.restore(); }
}
export function drawOffer(ui, body) {
  const s = ui.state, c = s.market?.caller; if (!c) { body.appendChild(Object.assign(document.createElement('div'), { className: 'pc-note', textContent: 'They have gone.' })); return; }
  const V = ui.artView?.key === c.key && ui.artView.npc === c.npc ? ui.artView : (ui.artView = { key: c.key, npc: c.npc, mode: '', looked: false, turned: false, bid: null }), X = pictureOf(s, c.key), L = LOOKS[c.look], n = s.market.npcs.find(q => q.id === c.npc), lo = Math.max(1, nice(c.first * 0.2)), step = c.first >= 10000 ? 100 : c.first >= 1000 ? 10 : c.first >= 200 ? 5 : 1; V.bid = Math.max(lo, Math.min(c.ask, V.bid ?? Math.round(c.ask * 0.7 / step) * step));
  body.innerHTML = `<div class="ao"><div class="ao-pic"><div class="ao-frame"><canvas width="${W * Z}" height="${H * Z}"></canvas></div><div class="ao-acts"><button data-a="close">Look closely</button><button data-a="turn">Turn it over</button><button data-a="up">Look it up</button></div></div>
    <div class="ao-side"><div class="ao-who"><canvas class="ao-face" width="16" height="16"></canvas><div class="ao-say">"${esc(c.line)}"</div></div><div class="ao-pat"><span>${esc(c.name)}, ${L.who}</span><span class="ao-pips" title="Patience">${Array.from({ length: c.full }, (_, i) => `<i class="${i < c.patience ? 'on' : ''}"></i>`).join('')}</span></div>
    <div class="ao-seen"><h4>What you have seen</h4>${seen(s, c, V.looked, V.turned).map(t => `<p>${esc(t)}</p>`).join('')}</div><div class="ao-row"><span>They ask</span><b>${money(c.ask)}</b></div><div class="ao-row"><span>You offer</span><input type="range" class="haggle-slider" min="${lo}" max="${c.ask}" step="${step}" value="${V.bid}" aria-label="Your offer"><b class="ao-bid"></b></div></div>
    <div class="ao-foot"><button data-a="no">Not for me</button><span class="ao-cash">You have ${money(Math.floor(s.money))}</span><button data-a="pay">Pay ${money(c.ask)}</button><button class="primary" data-a="offer"></button></div></div>`;
  const cv = body.querySelector('.ao-frame canvas'), img = realCanvas(s, c.key, c.fake), face = body.querySelector('.ao-face').getContext('2d'), show = lens => V.mode === 'turn' ? drawBack(cv, s, c) : drawFront(cv, img, lens), q = a => body.querySelector(`[data-a="${a}"]`);
  face.fillStyle = '#8fb4d4'; face.fillRect(0, 0, 16, 16); face.drawImage(villagerSprite(n?.variant ?? 0, 'down', 0, festive()), 0, 1);
  const mark = () => { q('close').classList.toggle('on', V.mode === 'close'); q('turn').classList.toggle('on', V.mode === 'turn'); cv.classList.toggle('glass', V.mode === 'close'); }, bid = () => { const b = body.querySelector('.ao-bid'), o = q('offer'); b.textContent = money(V.bid); o.textContent = `Offer ${money(V.bid)}`; o.disabled = V.bid > s.money; }; q('pay').disabled = c.ask > s.money; mark(); bid(); show(V.mode === 'close' ? { x: W * Z * 0.72, y: H * Z * 0.62 } : null);
  body.querySelector('.ao-side input').oninput = e => { V.bid = +e.target.value; bid(); };
  cv.onpointermove = cv.onpointerdown = e => { if (V.mode !== 'close') return; const r = cv.getBoundingClientRect(); show({ x: (e.clientX - r.left) / r.width * cv.width, y: (e.clientY - r.top) / r.height * cv.height }); };
  body.querySelector('.ao').onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'close' || a === 'turn') { V.mode = V.mode === a ? '' : a; if (a === 'close') V.looked = true; else V.turned = true; ui.game.sound.play('ui'); ui.artDo('stay'); ui.refresh(); }
    else if (a === 'up') { ui.artDo('stay'); ui.web = { tabs: [{ hist: ['artnut.com/' + X.A.id], at: 0, top: 0 }], on: 0 }; ui.openComputer(); } else ui.artDo(a, a === 'offer' ? V.bid : undefined); };
}
export function drawPictures(ui, body) {
  const s = ui.state, L = yours(s).reverse(), per = 10, pages = Math.max(1, Math.ceil(L.length / per)), p = ui.artPage = Math.min(pages - 1, ui.artPage || 0); if (!L.length) { body.appendChild(ui.uiEmpty('No pictures yet. People bring them to your counter while the stall is open.')); return; }
  ui.uiStats(body, [[L.length, L.length === 1 ? 'picture' : 'pictures'], [money(L.reduce((n, o) => n + o.paid, 0)), 'paid'], [money(L.reduce((n, o) => n + o.worth, 0)), 'usual price today']]);
  const g = document.createElement('div'); g.className = 'ao-mine'; body.appendChild(g);
  for (const o of L.slice(p * per, p * per + per)) { const d = document.createElement('div'); d.className = 'ao-card'; d.innerHTML = `<canvas width="${W}" height="${H}"></canvas><b>${esc(o.name)}</b><span>${esc(o.by)}</span><span>Paid ${money(o.paid)}</span><span>Usually ${money(o.worth)}</span>`; d.querySelector('canvas').getContext('2d').drawImage(realCanvas(s, o.key, o.fake), 0, 0); g.appendChild(d); }
  if (pages > 1) { const r = document.createElement('div'); r.className = 'ao-pages'; for (const [t, d] of [['Back', -1], ['More', 1]]) { const b = document.createElement('button'); b.className = 'small'; b.textContent = t; b.disabled = p + d < 0 || p + d >= pages; b.onclick = () => { ui.artPage = p + d; ui.refresh(); }; r.appendChild(b); } r.children[0].after(Object.assign(document.createElement('span'), { textContent: `${p + 1} of ${pages}` })); body.appendChild(r); }
}

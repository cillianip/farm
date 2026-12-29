// Build 760: the computer at the market: a browser window with tabs, back and forward, an address bar and the four sites of
// web.js. It runs whole on the screen of whoever sits at it (a guest's too: the art world is the same on every farm copy).
// Pictures are painted a few at a time so a page of them never stalls the game, and kept; a price line shows its day and price
// where you point.
import { page, HOME, RANGES, agoOf, cleanUrl } from '../web.js';
import { fameLine, isFamous, priceLine, priceOf, moved, money, painter, parseKey, pictureSeed, pictureOpts, pictureOf, picKey } from '../art.js';
import { paint, worn, W, H } from '../painters.js';
import { titleOf, isGood } from '../dealer.js';
import { kindOf, goodLine, goodPrice } from '../goods.js';
import { goodCanvas } from './offer.js';

const kept = new Map(), KEEP = 240;
// one picture as a canvas, its wear on it; prints share theirs but for the number
export function artCanvas(state, key) {
  if (isGood(key)) return goodCanvas(key);   /* Build 773 */
  const clean = key.endsWith('!'); if (clean) key = key.slice(0, -1);
  const q = parseKey(key), P = pictureOf(state, key); if (clean || (P.A.print && !q.no)) P.wear = null;   /* a print with no number stands for them all: a clean one */
  const id = `${state.seed}|${painter(q.id).print === 200 ? picKey(key) + (P.wear?.id || '') : key}${clean ? '!' : ''}`; let c = kept.get(id); if (c) { kept.delete(id); kept.set(id, c); return c; }
  const seed = pictureSeed(state, key), o = pictureOpts(key), d = P.wear ? worn(q.id, seed, P.wear.id, -1, o) : paint(q.id, seed, -1, o); c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), im = x.createImageData(W, H); for (let i = 0; i < W * H; i++) { im.data[i * 4] = d[i * 3]; im.data[i * 4 + 1] = d[i * 3 + 1]; im.data[i * 4 + 2] = d[i * 3 + 2]; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0);
  kept.set(id, c); if (kept.size > KEEP) kept.delete(kept.keys().next().value); return c;
}
function hangPictures(state, root) {
  const L = [...root.querySelectorAll('canvas[data-art]')]; const step = () => { const t = performance.now(); while (L.length && performance.now() - t < 12) { const c = L.shift(); if (!c.isConnected) return; c.getContext('2d').drawImage(artCanvas(state, c.dataset.art), 0, 0); c.classList.add('hung'); c.zoom = { title: titleOf(state, c.dataset.art.replace('!', '')) }; } if (L.length) setTimeout(step, 0); }; step();
}
// the price line: days across, the news as dots, a ruler where you point with the day and the price
const VW = 600, VH = 170;
function drawGraph(state, box, range) {
  const id = box.dataset.graph, good = kindOf(id), D = good ? goodLine(state, id, range) : isFamous(state, id) ? fameLine(state, id, range) : priceLine(state, id, range), L = D.line, lo = Math.min(...L), hi = Math.max(...L), pad = (hi - lo) * 0.12 || 1, x = i => i / Math.max(1, L.length - 1) * VW, y = v => VH - 10 - (v - lo + pad) / (hi - lo + pad * 2) * (VH - 20), ch = L.at(-1) / L[0] - 1;
  box.innerHTML = `<div class="w-ghead"><h2>Usual price</h2><b>${money(L.at(-1))}</b><span class="${ch >= 0 ? 'up' : 'down'}">${ch >= 9 ? `${Math.round(ch + 1)} times the price` : `${ch >= 0 ? '+' : '-'}${Math.abs(ch * 100).toFixed(0)}%`} in ${Math.min(range, L.length)} days</span></div><div class="w-plot"><svg viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="none"><polyline points="${L.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"/></svg>${D.news.map(n => `<i class="w-dot ${n.up ? 'up' : 'down'}" style="left:${x(n.d - D.from) / VW * 100}%;top:${y(L[n.d - D.from]) / VH * 100}%"></i>`).join('')}<span class="w-hi">${money(hi)}</span><span class="w-lo">${money(lo)}</span><div class="w-rule" hidden></div><i class="w-at" hidden></i><div class="w-tip" hidden></div></div><div class="w-tags">${RANGES.map(([n, t]) => `<button class="small${n === range ? ' on' : ''}" data-range="${n}">${t}</button>`).join('')}</div>`;
  const plot = box.querySelector('.w-plot'), rule = box.querySelector('.w-rule'), at = box.querySelector('.w-at'), tip = box.querySelector('.w-tip'), off = () => { rule.hidden = at.hidden = tip.hidden = true; };
  plot.onpointermove = plot.onpointerdown = e => { const r = plot.getBoundingClientRect(), i = Math.max(0, Math.min(L.length - 1, Math.round((e.clientX - r.left) / r.width * (L.length - 1)))), px = x(i) / VW * 100, n = D.news.filter(q => q.d === D.from + i); rule.hidden = at.hidden = tip.hidden = false; rule.style.left = at.style.left = px + '%'; at.style.top = y(L[i]) / VH * 100 + '%';
    tip.innerHTML = `<b>${money(L[i])}</b> <span>${agoOf(state, D.from + i)}</span>${n.map(q => `<p>${q.head.replace(/</g, '&lt;')}</p>`).join('')}`; tip.style.left = px > 55 ? 'auto' : `calc(${px}% + 12px)`; tip.style.right = px > 55 ? `calc(${100 - px}% + 12px)` : 'auto'; };
  plot.onpointerleave = off; for (const b of box.querySelectorAll('[data-range]')) b.onclick = () => drawGraph(state, box, +b.dataset.range);
}
const newTab = (url = HOME) => ({ hist: [url], at: 0, top: 0 });
export function drawComputer(ui, body) {
  const s = ui.state, Wb = ui.web || (ui.web = { tabs: [newTab()], on: 0 }), esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  body.innerHTML = `<div class="wb-screen"><div class="wb-tabs"></div><div class="wb-bar"><button data-do="back" title="Back">&lt;</button><button data-do="on" title="Forward">&gt;</button><form><input class="wb-url" type="text" maxlength="120" autocomplete="off" spellcheck="false" aria-label="Address"></form></div>${s.market?.caller ? `<div class="wb-back"><span>${esc(s.market.caller.name)} is waiting at your counter ${s.market.caller.buy ? 'about' : 'with'} ${isGood(s.market.caller.key) ? 'the ' + esc(titleOf(s, s.market.caller.key).toLowerCase()) : esc(titleOf(s, s.market.caller.key))}.</span><button class="small">Back to them</button></div>` : ''}<div class="wb-site"></div></div><div class="wb-chin"><i></i></div>`;
  { const b = body.querySelector('.wb-back button'); if (b) b.onclick = () => ui.openOffer(); }   // Build 761: looking it up in the middle of a bargain
  const tabs = body.querySelector('.wb-tabs'), site = body.querySelector('.wb-site'), url = body.querySelector('.wb-url'), T = () => Wb.tabs[Wb.on], urlNow = () => T().hist[T().at], sound = k => ui.game.sound.play(k);
  const draw = () => {
    const p = page(s, urlNow()); T().title = p.title; tabs.innerHTML = Wb.tabs.map((t, i) => `<div class="wb-tab${i === Wb.on ? ' on' : ''}" data-tab="${i}"><span>${esc(t.title || 'New tab')}</span><button data-shut="${i}" title="Close the tab">x</button></div>`).join('') + (Wb.tabs.length < 6 ? '<button class="wb-new" title="New tab">+</button>' : '') + '<button class="wb-off" title="Leave the computer">x</button>';
    url.value = p.url; body.querySelector('[data-do="back"]').disabled = !T().at; body.querySelector('[data-do="on"]').disabled = T().at >= T().hist.length - 1;
    site.innerHTML = p.html; site.scrollTop = T().top || 0; for (const g of site.querySelectorAll('[data-graph]')) drawGraph(s, g, 90); hangPictures(s, site);
  };
  const go = (u, tab = false) => { if (tab && Wb.tabs.length < 6) { T().top = site.scrollTop; Wb.tabs.push(newTab(cleanUrl(u))); Wb.on = Wb.tabs.length - 1; } else { const t = T(); if (cleanUrl(u) !== t.hist[t.at]) { t.hist = [...t.hist.slice(0, t.at + 1), cleanUrl(u)].slice(-60); t.at = t.hist.length - 1; } t.top = 0; } sound('ui'); draw(); };
  site.onscroll = () => { T().top = site.scrollTop; };
  site.onclick = e => { const a = e.target.closest('[data-go]'); if (a && site.contains(a)) { e.preventDefault(); go(a.dataset.go, e.ctrlKey || e.metaKey); } };
  site.addEventListener('submit', e => { e.preventDefault(); const f = e.target.closest('[data-form]'), v = f?.querySelector('input')?.value.trim(); if (v) go(f.dataset.form + encodeURIComponent(v).replace(/%20/g, '+').replace(/%2F/g, '/')); });
  body.querySelector('.wb-bar form').onsubmit = e => { e.preventDefault(); url.blur(); if (url.value.trim()) go(url.value); }; url.onfocus = () => url.select();
  body.querySelector('.wb-bar').onclick = e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; T().at += b.dataset.do === 'back' ? -1 : 1; T().top = 0; sound('ui'); draw(); };
  tabs.onclick = e => { const x = e.target.closest('[data-shut]'), t = e.target.closest('[data-tab]'); if (e.target.closest('.wb-off')) return ui.closePanel(); if (e.target.closest('.wb-new')) return go(HOME, true);
    if (x) { const i = +x.dataset.shut; Wb.tabs.splice(i, 1); if (!Wb.tabs.length) { Wb.tabs.push(newTab()); Wb.on = 0; return ui.closePanel(); } if (Wb.on > i || Wb.on >= Wb.tabs.length) Wb.on--; sound('ui'); return draw(); }
    if (t && +t.dataset.tab !== Wb.on) { Wb.on = +t.dataset.tab; sound('ui'); draw(); } };
  draw(); if (T().hist.length === 1 && urlNow() === HOME && !matchMedia('(pointer: coarse)').matches) site.querySelector('input')?.focus();
}

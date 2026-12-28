// Build 760: the web on the market's computer. page(state, url) gives { url, title, html } for any address, from the art world's
// records (art.js), so every link, search and price is real. Four sites: honk.com finds things, artnut.com keeps the records of
// every picture, theticker.com has the news, henforum.com is people. A link is data-go="address"; a search box is a form with
// data-form (what is typed goes on its end); <canvas data-art="key"> is painted by the computer (render/computer.js; a ! after the key: a clean one, no wear), and data-graph is a
// price line you can point at. Everything here is made of text: nothing is loaded from anywhere.
import * as A from './art.js';
import { PAINTERS } from './painters.js';
import { THREADS } from './forum.js';
import { ranking } from './known.js';

const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), num = n => Math.round(n).toLocaleString('en-US'), $ = A.money;
const today = s => A.artWorld(s).day, ago = (s, d) => { const n = today(s) - d; return n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`; };
const go = (url, text, cls = '') => `<a class="${cls}" data-go="${esc(url)}">${text}</a>`, art = (key, cls = '') => `<canvas class="w-art ${cls}" width="112" height="84" data-art="${key}"></canvas>`;
const pct = v => `<span class="${v > 0.0005 ? 'up' : v < -0.0005 ? 'down' : ''}">${v > 0 ? '+' : v < 0 ? '-' : ''}${Math.abs(v * 100).toFixed(1)}%</span>`;
const last = q => A.painter(q).name.split(' ')[1], full = (s, key) => { const P = A.pictureOf(s, key); return P.name + (P.no ? `, ${P.no}/${P.A.print}` : ''); };
const who = n => n ? go(`artnut.com/owner/${A.slug(n)}`, esc(n)) : 'Nobody knows';
export const HOME = 'honk.com';

// ---------- artnut.com ----------
const nut = (s, on, body) => `<div class="w-nut"><header>${go('artnut.com', 'art<em>nut</em>', 'w-logo')}<form data-form="artnut.com/search?q=" class="w-find"><input type="text" maxlength="60" placeholder="Search painters, pictures, owners" autocomplete="off" spellcheck="false"></form><nav>${[['artnut.com', 'Painters'], ['artnut.com/sales', 'Sales'], ['artnut.com/famous', 'Famous works']].map(([u, t]) => go(u, t, on === t ? 'on' : '')).join('')}</nav></header>${body}</div>`;
const saleRows = (s, L, none = 'Nothing sold yet.') => L.length ? `<table class="w-tab">${L.map(q => { const P = A.pictureOf(s, q.key); return `<tr data-go="${A.urlOf(s, q.key)}"><td class="mu">${ago(s, q.d)}</td><td><a>${esc(full(s, q.key))}</a></td><td class="mu">${P.wear ? P.wear.name : 'Good'}</td><td>${$(q.price)}</td></tr>`; }).join('')}</table>` : `<p class="mu">${none}</p>`;
export const RANGES = [[30, '30 days'], [90, '90 days'], [180, '180 days']];
const tells = P => [...P.habit, `Signs ${P.ink}, always bottom right`].map(h => `<p>${esc(h)}</p>`).join('');   // Build 761
const graph = id => `<div class="w-graph" data-graph="${id}"></div>`;
function painters(s) { return nut(s, 'Painters', `<h1>Painters</h1><p class="mu">What a medium picture in good condition usually sells for, and how that moved today.</p><div class="w-cards">${PAINTERS.map(P => { const c = A.counts(s, P.id); return `<div class="w-card" data-go="artnut.com/${P.id}">${art(`${P.id}:0:1!`)}<div class="w-row"><a>${esc(P.name)}</a><b>${$(A.priceOf(s, P.id))}</b></div><div class="w-row mu"><span>${num(c.all)} exist</span>${pct(A.moved(s, P.id))}</div></div>`; }).join('')}</div>`); }
function onePainter(s, P) {
  const c = A.counts(s, P.id), life = c.died ? `${P.years.replace('born ', '')} to this year` : P.years, news = A.artNews(s, { id: P.id, n: 3 });
  const how = P.print ? `${c.pics} pictures, ${P.print} prints of each` : c.died ? 'no more will be made' : P.alive ? 'and still painting' : 'the last was made long ago';
  return nut(s, 'Painters', `<div class="w-head"><div><h1>${esc(P.name)}</h1><p class="mu">${life}. ${P.kind.split(',')[0]}. ${esc(P.about)}</p></div><div class="w-right"><strong>${num(c.all)}</strong><p class="mu">${how}</p></div></div>`
    + `<div class="w-sets n${P.made.length}">${P.made.map((m, i) => `<div data-go="artnut.com/${P.id}/${A.slug(P.one[i])}">${art(`${P.id}:${i}:2!`)}<div class="w-row"><a>${esc(m[0])}</a><span class="mu">${c.sets[i]}</span></div></div>`).join('')}</div>`
    + `<div class="w-two"><div><h2>Sold lately</h2>${saleRows(s, A.salesOf(s, { id: P.id, n: 7 }))}<p>${go(`artnut.com/sales?by=${P.id}`, 'Every sale')}</p></div><div>${graph(P.id)}<h2>What to look for</h2>${tells(P)}${news.length ? `<h2>In the news</h2>${news.map(n => `<p>${go(newsUrl(n), esc(n.head))} <span class="mu">${ago(s, n.d)}</span></p>`).join('')}` : ''}</div></div>`);
}
const PER = 12, pager = (url, p, n) => n > 1 ? `<div class="w-pages">${p > 1 ? go(`${url}?page=${p - 1}`, 'Back') : '<span></span>'}<span class="mu">${p} of ${n}</span>${p < n ? go(`${url}?page=${p + 1}`, 'More') : '<span></span>'}</div>` : '';
function oneSet(s, P, i, page) {
  const n = A.artWorld(s).made[P.id][i], url = `artnut.com/${P.id}/${A.slug(P.one[i])}`, pages = Math.ceil(n / PER), p = Math.min(pages, Math.max(1, page || 1)), L = Array.from({ length: Math.min(PER, n - (p - 1) * PER) }, (_, k) => (p - 1) * PER + k + 1);
  return nut(s, 'Painters', `<p class="w-trail">${go('artnut.com', 'Painters')} / ${go(`artnut.com/${P.id}`, esc(P.name))}</p><h1>${esc(P.made[i][0])}</h1><p class="mu">${A.counts(s, P.id).sets[i]} pictures${P.print ? `, ${P.print} prints of each` : ''}.</p><div class="w-cards">${L.map(k => { const key = `${P.id}:${i}:${k}`, X = A.pictureOf(s, key), lost = A.isLost(s, key); return `<div class="w-card${lost ? ' lost' : ''}" data-go="${A.urlOf(s, key)}">${art(key)}<div class="w-row"><a>${esc(X.name)}</a><b>${lost ? 'Lost' : P.print ? '' : $(A.worthToday(s, key))}</b></div></div>`; }).join('')}</div>${pager(url, p, pages)}`);
}
function onePicture(s, key, page) {
  const X = A.pictureOf(s, key), P = X.A, lost = A.isLost(s, key), url = A.urlOf(s, key), trail = `<p class="w-trail">${go(`artnut.com/${P.id}`, esc(P.name))} / ${go(`artnut.com/${P.id}/${A.slug(P.one[X.set])}`, esc(P.made[X.set][0]))}${X.no ? ` / ${go(A.urlOf(s, A.picKey(key)), esc(X.name))}` : ''}</p>`;
  if (P.print && !X.no) {   // one picture, all its prints
    const per = 25, pages = Math.ceil(P.print / per), p = Math.min(pages, Math.max(1, page || 1)), rows = Array.from({ length: per }, (_, k) => (p - 1) * per + k + 1).filter(k => k <= P.print);
    return nut(s, 'Painters', `${trail}<div class="w-pic"><div>${art(key, 'big')}<p class="mu">Every print looks the same but for its number.</p></div><div><h1>${esc(X.name)}</h1><p class="mu">${P.print} prints were made. This is who has each.</p><table class="w-tab">${rows.map(k => { const q = `${key}:${k}`, o = A.ownerOf(s, q), l = A.salesOf(s, { key: q, n: 1 })[0]; return `<tr data-go="${A.urlOf(s, q)}"><td>${k}/${P.print}</td><td><a>${o ? esc(o) : 'Nobody knows'}</a></td><td class="mu">${l ? ago(s, l.d) : ''}</td><td>${l ? $(l.price) : ''}</td></tr>`; }).join('')}</table>${pager(url, p, pages)}</div></div>`);
  }
  const L = A.salesOf(s, { key, n: 12 }), o = A.ownerOf(s, key), fact = (a, b) => `<tr><td class="mu">${a}</td><td>${b}</td></tr>`;
  return nut(s, 'Painters', `${trail}<div class="w-pic"><div>${art(key, 'big')}</div><div><h1>${esc(full(s, key))}</h1><p class="mu">${esc(P.name)}${X.fame ? '. One of the famous ones.' : '.'}</p><table class="w-tab w-facts">${lost ? fact('Now', `Lost, ${ago(s, lost)}`) : fact('Worth about', `<b>${$(A.worthToday(s, key))}</b>`) + fact('Belongs to', who(o))}${fact('Size', esc(X.size.name))}${fact('Condition', X.wear ? esc(X.wear.name) : 'Good')}</table><h2>Every time it was sold</h2>${L.length ? `<table class="w-tab">${L.map(q => `<tr><td class="mu">${ago(s, q.d)}</td><td>${who(q.buyer)}<br><span class="mu">from ${esc(q.seller)}. ${q.place}</span></td><td>${$(q.price)}</td></tr>`).join('')}</table>` : `<p class="mu">${o ? 'Not in our records. It has been with the same owner a long time.' : 'Not in our records. Nobody has seen it for years.'}</p>`}<h2>What to look for</h2>${tells(P)}</div></div>`);
}
function sales(s, by) { return nut(s, 'Sales', `<h1>Sales</h1><div class="w-tags">${go('artnut.com/sales', 'Everyone', by ? '' : 'on')}${PAINTERS.map(P => go(`artnut.com/sales?by=${P.id}`, last(P.id), by === P.id ? 'on' : '')).join('')}</div>${by ? graph(by) : ''}<table class="w-tab">${A.salesOf(s, { id: by || null, n: 40 }).map(q => `<tr data-go="${A.urlOf(s, q.key)}"><td class="mu">${ago(s, q.d)}</td><td>${last(A.parseKey(q.key).id)}</td><td><a>${esc(full(s, q.key))}</a></td><td class="mu">${esc(q.buyer)}</td><td>${$(q.price)}</td></tr>`).join('')}</table>`); }
function famous(s) { return nut(s, 'Famous works', `<h1>Famous works</h1><p class="mu">The ones everybody has heard of. They sell for ten to twenty times the usual price, when they sell at all.</p><div class="w-cards">${A.allFamous(s).map(f => `<div class="w-card" data-go="${A.urlOf(s, f.key)}">${art(f.key)}<div class="w-row"><a>${esc(f.title)}</a><b>${$(A.worthToday(s, f.key))}</b></div><div class="mu">${last(A.parseKey(f.key).id)}. ${esc(A.ownerOf(s, f.key) || 'Nobody knows where it is')}</div></div>`).join('')}</div>`); }
function owner(s, n, page) { const L = A.collectionOf(s, n).sort((a, b) => A.worthToday(s, b) - A.worthToday(s, a)), per = 20, pages = Math.ceil(L.length / per), p = Math.min(pages, Math.max(1, page || 1)), sum = L.reduce((a, k) => a + A.worthToday(s, k), 0);
  return nut(s, '', `<div class="w-head"><div><h1>${esc(n)}</h1><p class="mu">Owns ${num(L.length)} ${L.length === 1 ? 'picture' : 'pictures'}, worth about ${$(sum)} together.</p></div></div><div class="w-two"><div><h2>What they own</h2><table class="w-tab">${L.slice((p - 1) * per, p * per).map(k => `<tr data-go="${A.urlOf(s, k)}"><td>${last(A.parseKey(k).id)}</td><td><a>${esc(full(s, k))}</a></td><td>${$(A.worthToday(s, k))}</td></tr>`).join('')}</table>${pager(`artnut.com/owner/${A.slug(n)}`, p, pages)}</div><div><h2>Bought and sold</h2>${(X => X.length ? `<table class="w-tab">${X.map(q => `<tr data-go="${A.urlOf(s, q.key)}"><td class="mu">${ago(s, q.d)}</td><td>${q.buyer === n ? 'Bought' : 'Sold'} <a>${esc(full(s, q.key))}</a></td><td>${$(q.price)}</td></tr>`).join('')}</table>` : '<p class="mu">Nothing lately.</p>')(A.salesOf(s, { who: n, n: 14 }))}</div></div>`); }

// ---------- theticker.com ----------
const newsUrl = n => `theticker.com/arts/${A.slug(n.head)}-${n.n + 1}`;
const tick = (s, on, body) => `<div class="w-tick"><header>${go('theticker.com', 'The Ticker', 'w-logo')}<nav>${[['theticker.com', 'Arts'], ['theticker.com/prices', 'Prices'], ['theticker.com/farms', 'Farms']].map(([u, t]) => go(u, t, on === t ? 'on' : '')).join('')}</nav></header>${body}</div>`;
function arts(s) { const [a, ...L] = A.artNews(s, { n: 60 }).filter(n => n.up != null || n.key).slice(0, 14);   /* a new picture finished is on its painter's page */
   if (!a) return tick(s, 'Arts', '<p>No news today.</p>'); return tick(s, 'Arts', `<div class="w-lead" data-go="${newsUrl(a)}">${art(a.key || `${a.id}:0:3!`)}<div><h1><a>${esc(a.head)}</a></h1><p>${esc(a.body)}</p><p class="mu">${ago(s, a.d)}</p></div></div>${L.map(n => `<div class="w-item">${go(newsUrl(n), esc(n.head))}<span class="mu">${ago(s, n.d)}</span></div>`).join('')}`); }
function article(s, n) { const P = A.painter(n.id), L = A.artWorld(s).price[n.id], i = n.d - A.artWorld(s).d0, was = L[i - 1], next = L[Math.min(L.length - 1, i)]; return tick(s, 'Arts', `<h1>${esc(n.head)}</h1><p class="mu">${ago(s, n.d)}</p><div class="w-story">${art(n.key || `${n.id}:0:3!`)}<div><p>${esc(n.body)}</p>${was && n.up != null ? `<p>${P.name.split(' ')[1]} prices went ${next >= was ? 'up' : 'down'} from ${$(was)} to ${$(next)} that day.</p>` : ''}<p>${go(`artnut.com/${n.id}`, `${esc(P.name)} on artnut`)}</p>${n.key ? `<p>${go(A.urlOf(s, n.key), 'See the picture')}</p>` : ''}</div></div>${graph(n.id)}`); }
function prices(s) { return tick(s, 'Prices', `<h1>Art prices</h1><table class="w-tab"><tr><th>Painter</th><th>Price</th><th>Today</th><th>7 days</th><th>30 days</th></tr>${PAINTERS.map(P => `<tr data-go="artnut.com/${P.id}"><td><a>${esc(P.name)}</a></td><td>${$(A.priceOf(s, P.id))}</td><td>${pct(A.moved(s, P.id))}</td><td>${pct(A.moved(s, P.id, 7))}</td><td>${pct(A.moved(s, P.id, 30))}</td></tr>`).join('')}</table>`); }
function farms(s) { const R = s.market ? ranking(s) : [], N = s.market?.farms?.news; return tick(s, 'Farms', `<h1>The best known farms</h1><table class="w-tab">${R.map((f, i) => `<tr><td>${i + 1}</td><td>${f.you ? '<b>Your farm</b>' : esc(f.name)}</td><td class="mu">${f.you ? '' : f.up > 0 ? 'growing' : f.up < 0 ? 'slipping' : 'steady'}</td><td>${num(f.n)} people</td></tr>`).join('')}</table>${N && today(s) - N.day < 7 ? `<p>${esc(N.text)}</p>` : ''}`); }

// ---------- henforum.com ----------
const hen = (s, body) => `<div class="w-hen"><header>${go('henforum.com', 'henforum', 'w-logo')}<span class="mu">for people with hens, and other people</span></header>${body}</div>`;
const when = (s, t, i) => { const n = (today(s) + i * 5) % 23; return n ? `${n} ${n === 1 ? 'day' : 'days'} ago` : 'today'; }, threadUrl = t => `henforum.com/${t.board}/${A.slug(t.title)}`;
const threadRows = (s, L) => `<table class="w-tab">${L.map(t => `<tr data-go="${threadUrl(t)}"><td><a>${esc(t.title)}</a></td><td class="mu">${esc(t.posts[0][0])}</td><td class="mu">${t.posts.length - 1} ${t.posts.length === 2 ? 'reply' : 'replies'}</td><td class="mu">${when(s, t, THREADS.indexOf(t))}</td></tr>`).join('')}</table>`;
const board = (s, b) => hen(s, (b ? [b] : ['hens', 'off-topic']).map(k => `<h1>${go(`henforum.com/${k}`, k === 'hens' ? 'Hens' : 'Off topic')}</h1>${threadRows(s, THREADS.filter(t => t.board === k))}`).join(''));
const thread = (s, t) => hen(s, `<p class="w-trail">${go('henforum.com', 'henforum')} / ${go(`henforum.com/${t.board}`, t.board === 'hens' ? 'Hens' : 'Off topic')}</p><h1>${esc(t.title)}</h1>${t.posts.map(([n, x]) => `<div class="w-post"><b>${esc(n)}</b><p>${esc(x)}</p></div>`).join('')}${t.about ? `<p>${go(`artnut.com/${t.about}`, `${esc(A.painter(t.about).name)} on artnut`)}</p>` : ''}`);

// ---------- honk.com ----------
const STOP = new Set(['a', 'an', 'the', 'of', 'by', 'is', 'my', 'no', 'number', 'in', 'on', 'for', 'to', 'and', 'how', 'much', 'what', 'print', 'painting', 'picture', 'art', 'who', 'owns']);
export const words = q => (q.toLowerCase().match(/\d+\/\d+|[a-z0-9]+/g) || []).filter(w => !STOP.has(w));
const hits = (W, text) => { const T = words(text), set = new Set(T); let n = 0; for (const w of W) { if (set.has(w) || set.has(w + 's') || (w.endsWith('s') && set.has(w.slice(0, -1)))) n += 1; else if (w.length > 2 && !/\d/.test(w) && T.some(t => t.startsWith(w))) n += 0.7; } return n; };
// everything there is, as { url, title, text, find, boost }; artOnly leaves the news and the forum out
export function search(s, q, artOnly = false) {
  const full0 = words(q), m = full0.find(w => /^\d+\/\d+$/.test(w)), W = full0.filter(w => w !== m), out = [], add = (d, need = 1) => { const n = hits(W, d.find); if (n >= need && n > 0) out.push({ ...d, score: n * 10 + (d.boost || 0) }); };
  for (const P of PAINTERS) { const c = A.counts(s, P.id); add({ url: `artnut.com/${P.id}`, title: `${P.name} on artnut`, text: `${num(c.all)} exist. Usual price today: ${$(A.priceOf(s, P.id))}.`, find: P.name, boost: 6 });
    P.made.forEach((M, i) => { add({ url: `artnut.com/${P.id}/${A.slug(P.one[i])}`, title: `${M[0]}, by ${P.name}`, text: `${c.sets[i]} pictures${P.print ? `, ${P.print} prints of each` : ''}.`, find: `${P.name} ${M[0]} ${P.one[i]}`, boost: 5 }, W.some(w => /^\d+$/.test(w)) ? W.length : 1.5);
      if (W.some(w => /^\d+$/.test(w))) for (let n = 1; n <= A.artWorld(s).made[P.id][i]; n++) { if (!W.includes(String(n))) continue; const key = `${P.id}:${i}:${n}`, X = A.pictureOf(s, key), find = `${P.name} ${M[0]} ${P.one[i]} ${n}`; if (hits(W, find) < 2) continue;
        const no = m && +m.split('/')[0], o = P.print ? null : A.ownerOf(s, key), l = A.salesOf(s, { key, n: 1 })[0];
        if (P.print && no && A.exists(s, `${key}:${no}`)) { const k = `${key}:${no}`, ow = A.ownerOf(s, k), sl = A.salesOf(s, { key: k, n: 1 })[0]; add({ url: A.urlOf(s, k), title: `${X.name}, print ${no}/${P.print}${sl ? `, sold ${ago(s, sl.d)} for ${$(sl.price)}` : ''}`, text: ow ? `Belongs to ${ow}.` : 'Nobody knows where it is.', find, boost: 9 }); }
        add({ url: A.urlOf(s, key), title: `${X.name}, by ${P.name}${P.print ? `: all ${P.print} prints` : ''}`, text: P.print ? 'Who owns each print, and what they paid for it.' : A.isLost(s, key) ? 'Lost.' : `${o ? `Belongs to ${o}.` : 'Nobody knows where it is.'}${l ? ` Sold ${ago(s, l.d)} for ${$(l.price)}.` : ''}`, find, boost: 7 }); } }); }
  for (const f of A.allFamous(s)) { const P = A.painter(A.parseKey(f.key).id); add({ url: A.urlOf(s, f.key), title: `${f.title}, by ${P.name}`, text: `One of the famous ones. Worth about ${$(A.worthToday(s, f.key))}.`, find: `${f.title} ${P.name} famous`, boost: 4 }, Math.min(2, W.length)); }
  for (const n of [A.YOU, ...A.COLLECTORS]) add({ url: `artnut.com/owner/${A.slug(n)}`, title: `${n}, collector`, text: 'What they own, and what they bought and sold.', find: n, boost: 5 });
  if (!artOnly) {
    for (const n of A.artNews(s, { n: 40 })) add({ url: newsUrl(n), title: n.head, text: `${ago(s, n.d)}. ${n.body}`, find: `${n.head} ${A.painter(n.id).name} ticker news`, boost: Math.max(0, 3 - (today(s) - n.d) / 10) });
    for (const t of THREADS) add({ url: threadUrl(t), title: t.title, text: t.posts[0][1], find: `${t.title} ${t.posts.map(p => p[1]).join(' ')} ${t.about ? A.painter(t.about).name : ''} forum`, boost: 1 });
    for (const [url, title, text, find] of [['artnut.com', 'artnut: every picture, every price', 'Painters, sales and who owns what.', 'artnut art painters painting pictures prices sales nut'], ['theticker.com', 'The Ticker', 'The news in the valley.', 'theticker ticker news valley paper'], ['theticker.com/prices', 'Art prices today', 'All eight painters, and how each moved.', 'prices price art today painters ticker'], ['theticker.com/farms', 'The best known farms', 'Who is growing and who is slipping.', 'farms farm best known hollow oak ticker'], ['henforum.com', 'henforum', 'For people with hens, and other people.', 'henforum hen hens forum chicken chickens eggs'], ['artnut.com/famous', 'Famous works', 'The ones everybody has heard of.', 'famous works masterpiece expensive']]) add({ url, title, text, find, boost: 8 });
  }
  const seen = new Set(); return out.sort((a, b) => b.score - a.score).filter(r => !seen.has(r.url) && seen.add(r.url));
}
const results = R => R.slice(0, 20).map(r => `<div class="w-hit"><span class="w-url">${esc(r.url)}</span>${go(r.url, esc(r.title))}<p class="mu">${esc(r.text.length > 110 ? r.text.slice(0, 107) + '...' : r.text)}</p></div>`).join('');
const bar = (q = '') => `<form data-form="honk.com/search?q=" class="w-find"><input type="text" maxlength="60" value="${esc(q)}" placeholder="What are you looking for?" autocomplete="off" spellcheck="false"><button class="small">Honk</button></form>`;
const honk = s => `<div class="w-honk home"><div class="w-logo">H<em>o</em>nk!</div>${bar()}<div class="w-quick">${go('artnut.com', 'artnut')}${go('theticker.com', 'The Ticker')}${go('henforum.com', 'henforum')}</div></div>`;
const honked = (s, q) => { const R = search(s, q); return `<div class="w-honk"><header>${go('honk.com', 'H<em>o</em>nk!', 'w-logo')}${bar(q)}</header><p class="mu">${R.length ? `${R.length} ${R.length === 1 ? 'result' : 'results'}` : 'Nothing found. Try fewer words, or a painter\'s name.'}</p>${results(R)}</div>`; };

// ---------- any address ----------
export const cleanUrl = u => String(u || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
export function page(s, url) {
  const u = cleanUrl(url) || HOME, [path, qs = ''] = [u.split('?')[0].replace(/\/+$/, ''), u.split('?').slice(1).join('?')], Q = new URLSearchParams(qs), P = path.split('/'), out = (title, html) => ({ url: u, title, html }), pg = +Q.get('page') || 1;
  const lost = () => out('Not here', `<div class="w-none"><h1>That page has wandered off.</h1><p>Nothing at ${esc(u.slice(0, 80))}.</p>${go('honk.com', 'Back to Honk!')}</div>`);
  if (P[0] === 'honk.com') return P[1] === 'search' ? out(`${Q.get('q') || ''} - Honk!`, honked(s, Q.get('q') || '')) : P[1] ? lost() : out('Honk!', honk(s));
  if (P[0] === 'artnut.com') {
    if (!P[1]) return out('artnut', painters(s)); if (P[1] === 'famous') return out('Famous works', famous(s)); if (P[1] === 'sales') return out('Sales', sales(s, A.painter(Q.get('by')) ? Q.get('by') : null));
    if (P[1] === 'search') { const q = Q.get('q') || '', R = search(s, q, true); return out(`${q} - artnut`, nut(s, '', `<h1>${esc(q)}</h1><p class="mu">${R.length ? `${R.length} found` : 'Nothing found. Try a painter\'s name.'}</p>${results(R)}`)); }
    if (P[1] === 'owner') { const n = A.ownerBySlug(P[2]); return n ? out(n, owner(s, n, pg)) : lost(); }
    const X = A.painter(P[1]); if (!X) return lost(); if (!P[2]) return out(X.name, onePainter(s, X));
    const set = X.one.findIndex(o => A.slug(o) === P[2]); if (set >= 0 && !P[3]) return out(X.made[set][0], oneSet(s, X, set, pg));
    const m = P[2].match(/^(.*)-(\d+)$/), i = m ? X.one.findIndex(o => A.slug(o) === m[1]) : -1, key = i < 0 ? null : `${X.id}:${i}:${+m[2]}${P[3] ? ':' + P[3] : ''}`;
    return key && /^\w+:\d+:\d+(:\d+)?$/.test(key) && A.exists(s, key) ? out(full(s, key), onePicture(s, key, pg)) : lost();
  }
  if (P[0] === 'theticker.com') { if (!P[1] || (P[1] === 'arts' && !P[2])) return out('The Ticker', arts(s)); if (P[1] === 'prices') return out('Art prices', prices(s)); if (P[1] === 'farms') return out('Farms', farms(s)); const n = P[1] === 'arts' ? A.artWorld(s).news[+(P[2].match(/-(\d+)$/)?.[1]) - 1] : null; return n && newsUrl(n) === path ? out(n.head, article(s, n)) : lost(); }
  if (P[0] === 'henforum.com') { if (!P[1]) return out('henforum', board(s)); if (!P[2]) return ['hens', 'off-topic'].includes(P[1]) ? out('henforum', board(s, P[1])) : lost(); const t = THREADS.find(t => threadUrl(t) === path); return t ? out(t.title, thread(s, t)) : lost(); }
  return /[\s]/.test(u) || !/\./.test(u) ? page(s, `honk.com/search?q=${encodeURIComponent(u)}`) : lost();   // words in the address bar are a search
}
export const agoOf = ago;

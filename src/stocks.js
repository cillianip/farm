// The Exchange (Build 216): shares in six businesses of the valley, bought and sold at a kiosk in the market square.
// Prices move once a night: each company's own drift and jitter, the market's mood (booms and slumps that run for a
// while), the bank's rate (a rise pulls prices down, the borrowers hardest), the season, the weather (bad weather sends
// the seed company up: farmers buy seed again), and the news. News comes as it happens and is in the price by morning;
// rumours come first, from sources of different standing, are half believed at once, and turn out true or false a few
// nights later. Dividends and each company's season results come at the end of every season. Nothing here depends on
// what you farm. Every move is drawn from the farm's seed and the day, so reloading never changes tomorrow.
// Build 311: the trading day. Prices tick every half hour while the market is open, and overnight the after-hours trade goes
// on without you (news lands as a jump somewhere in the night). Orders wait on what you hold: a stop-loss sells if the price
// falls to it, a take-profit if it rises to it, a limit buy buys if it drops to it, each at the first price past the line
// (after a jump in the night that can be well past it). Each day is kept as a candle; each company has its numbers.
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';

const r2 = v => Math.round(v * 100) / 100;
const dayOf = s => Math.floor(s.minutes / 1440) + 1;
export const COMPANIES = [
  { id: 'MILL', name: 'Millstone Flour', shares: 2.4e6, pe: 14, start: 40, vol: 0.012, drift: 0.0008, div: 0.012, beta: 0.6, rate: -40, seasons: [0, 0, 0.002, -0.001], small: false, about: 'Mills the valley\'s grain. Steady, pays a good dividend, and does well at harvest.' },
  { id: 'TRUK', name: 'Valley Truck Line', shares: 3.1e6, pe: 18, start: 25, vol: 0.018, drift: 0.0012, div: 0.005, beta: 1, rate: -60, seasons: [0, 0, 0, 0], small: false, about: 'Hauls for every farm in the valley. Grows with the times; dear money hurts it.' },
  { id: 'FENS', name: 'Fen Seed Co.', shares: 0.9e6, pe: 22, start: 12, vol: 0.028, drift: 0.0003, div: 0, beta: 0.8, rate: -20, seasons: [0.002, 0, 0, -0.001], weather: true, small: true, about: 'Sells seed across the valley. When bad weather ruins crops, farmers buy seed again.' },
  { id: 'HILL', name: 'Hill Dairy', shares: 1.2e6, pe: 12, start: 30, vol: 0.02, drift: 0.0002, div: 0.01, beta: 0.7, rate: -30, seasons: [0.002, 0.003, -0.001, -0.003], small: true, about: 'Milk and cheese. Strong in spring and summer, weak in winter.' },
  { id: 'IRON', name: 'Ironside Machines', shares: 4.2e6, pe: 24, start: 60, vol: 0.025, drift: 0.0013, div: 0.003, beta: 1.8, rate: -90, seasons: [0.001, 0, 0, 0], small: false, about: 'Builds farm machines. Rides booms and slumps harder than anyone.' },
  { id: 'GOLD', name: 'Golden Acre Mining', shares: 15e6, pe: null, start: 3, vol: 0.05, drift: -0.007, div: 0, beta: 1.2, rate: 0, seasons: [0, 0, 0, 0], small: true, penny: true, about: 'Digs for gold in the hills. Mostly nothing; now and then a strike. Or a bust.' },
];
export const company = id => COMPANIES.find(c => c.id === id);
// where news comes from, and how often it turns out true (the standing of the source is all you're told)
export const SOURCES = [{ name: 'The Valley Gazette', p: 0.75, word: 'usually right' }, { name: 'talk on the market floor', p: 0.5, word: 'right about half the time' }, { name: 'a man in the tavern', p: 0.25, word: 'seldom right' }];
export const sourceWord = name => SOURCES.find(q => q.name === name)?.word || '';
// Build 221: what a rumour says, in words
export const rumourClaim = q => { const c = company(q.id); return c ? NEWS[q.kind].say(c).replace(/^Gold! /, '') : ''; };
const NEWS = {   // log-return effects: [mean, spread]
  contractWon: { e: [0.06, 0.03], say: c => `${c.name} wins a big order` },
  contractLost: { e: [-0.06, 0.03], say: c => `${c.name} loses a big order` },
  expansion: { e: [0.04, 0.02], say: c => `${c.name} opens a new works` },
  scandal: { e: [-0.12, 0.05], say: c => `Trouble at ${c.name}: the books don't add up` },
  divUp: { e: [0.03, 0.01], say: c => `${c.name} raises its dividend` },
  divDown: { e: [-0.05, 0.02], say: c => `${c.name} cuts its dividend` },
  takeover: { e: [0.22, 0.08], say: c => `${c.name} is bought out at a premium` },
  strike: { e: [0.8, 0.3], say: c => `Gold! ${c.name} strikes a rich seam` },
};
const RUMOUR_KINDS = c => c.penny ? ['strike', 'scandal', 'scandal'] : c.small ? ['takeover', 'contractWon', 'contractLost', 'scandal', 'contractLost', 'scandal'] : ['contractWon', 'contractLost', 'scandal', 'expansion'];
export const ensureEx = state => {
  if (!state.ex) state.ex = { prices: Object.fromEntries(COMPANIES.map(c => [c.id, c.start])), hist: Object.fromEntries(COMPANIES.map(c => {   // four weeks behind each, so the board has a history the first day
    const r = makeRng((state.seed || 1) ^ hashString(`exhist:${c.id}`)), h = [c.start]; for (let i = 0; i < 27; i++) h.unshift(r2(Math.max(0.05, h[0] * Math.exp(-(c.drift + c.vol * r.gauss()))))); return [c.id, h]; })), divs: Object.fromEntries(COMPANIES.map(c => [c.id, c.div])), holdings: {}, mood: 0, news: [], rumours: [], log: [], delisted: {}, day: 0 };
  const X = state.ex;
  // Build 311: what an older ledger lacks: yesterday's close, a candle a day (made up from the closes it has), earnings a
  // share, your orders and what they did
  if (!X.close) X.close = Object.fromEntries(COMPANIES.map(c => [c.id, X.hist[c.id]?.at(-2) ?? X.prices[c.id]]));
  if (!X.candles) X.candles = Object.fromEntries(COMPANIES.map(c => { const h = X.hist[c.id] || [X.prices[c.id]], r = makeRng((state.seed || 1) ^ hashString(`excandle:${c.id}`));
    return [c.id, h.map((v, i) => { const o = h[i - 1] ?? v, a = c.vol * 0.6; return { o, c: v, h: r2(Math.max(o, v) * (1 + a * r())), l: r2(Math.max(0.05, Math.min(o, v) * (1 - a * r()))) }; })]; }));
  if (!X.eps) X.eps = Object.fromEntries(COMPANIES.map(c => [c.id, c.pe ? r2(c.start / c.pe * 100) / 100 : -0.04]));
  if (!X.orders) X.orders = []; if (!X.fills) X.fills = [];
  return X;
};
export const price = (state, id) => ensureEx(state).prices[id];
export const holding = (state, id) => ensureEx(state).holdings[id] || { shares: 0, cost: 0 };
export const portfolioValue = state => { const X = ensureEx(state); return r2(Object.entries(X.holdings).reduce((a, [id, h]) => a + h.shares * (X.prices[id] || 0), 0)); };
export const change = (state, id) => { const X = ensureEx(state), c = X.close?.[id]; return c ? X.prices[id] / c - 1 : 0; };   // Build 311: since the last close
export const moodWord = state => { const m = ensureEx(state).mood; return m > 0.008 ? 'booming' : m > 0.003 ? 'warm' : m < -0.008 ? 'in a slump' : m < -0.003 ? 'cool' : 'steady'; };
// trading: a small commission each way
export function exBuy(state, id, dollars, at = null) {
  const X = ensureEx(state), c = company(id), p = at ?? X.prices[id]; if (!c || X.delisted[id]) return { ok: false, msg: 'Not trading' };
  dollars = Math.min(dollars, state.money); const fee = CONFIG.exchange.fee, shares = Math.floor(dollars / (p * (1 + fee)));
  if (shares < 1) return { ok: false, msg: 'Not enough money for a share' };
  const cost = r2(shares * p * (1 + fee)); state.money = r2(state.money - cost);
  const h = X.holdings[id] || (X.holdings[id] = { shares: 0, cost: 0 }); h.shares += shares; h.cost = r2(h.cost + cost);
  return { ok: true, msg: `Bought ${shares.toLocaleString('en-US')} ${c.id} at $${p.toFixed(2)}`, shares, cost };
}
export function exSell(state, id, part = 1, at = null) {
  const X = ensureEx(state), h = X.holdings[id], p = at ?? X.prices[id]; if (!h?.shares) return { ok: false, msg: 'You hold none' };
  const shares = part >= 1 ? h.shares : Math.max(1, Math.floor(h.shares * part)), got = r2(shares * p * (1 - CONFIG.exchange.fee));
  const costPart = r2(h.cost * shares / h.shares); h.cost = r2(h.cost - costPart); h.shares -= shares; if (!h.shares) { delete X.holdings[id]; X.orders = (X.orders || []).filter(o => !(o.id === id && o.kind !== 'buy')); }   // Build 311: nothing left to protect
  X.realized = r2((X.realized || 0) + got - costPart);   // Build 221: the gain or loss on what you have sold, all told
  state.money = r2(state.money + got);
  return { ok: true, msg: `Sold ${shares.toLocaleString('en-US')} ${id} for $${got.toLocaleString('en-US')}`, shares, got, gain: r2(got - costPart) };
}
// ---------- Build 311: orders ----------
// kinds: 'stop' (sell all you hold if the price falls to it), 'take' (sell all if it rises to it), 'buy' (spend `dollars` if
// it drops to it). One of each kind a company; a stop and a take are a pair: when one fills, the other goes.
export const ORDER_WORDS = { stop: 'Stop-loss', take: 'Take-profit', buy: 'Limit buy' };
export const orderOf = (state, id, kind) => ensureEx(state).orders.find(o => o.id === id && o.kind === kind) || null;
export function setOrder(state, id, kind, price, dollars = 0) {
  const X = ensureEx(state), c = company(id), p = X.prices[id]; price = r2(+price);
  if (!c || X.delisted[id]) return { ok: false, msg: 'Not trading' };
  if (!(price > 0)) return { ok: false, msg: 'Give it a price' };
  if (kind !== 'buy' && !X.holdings[id]?.shares) return { ok: false, msg: `You hold no ${id} to protect` };
  if (kind === 'stop' && price >= p) return { ok: false, msg: `A stop-loss goes below the price ($${p.toFixed(2)})` };
  if (kind === 'take' && price <= p) return { ok: false, msg: `A take-profit goes above the price ($${p.toFixed(2)})` };
  if (kind === 'buy' && price >= p) return { ok: false, msg: `A limit buy goes below the price ($${p.toFixed(2)}): buy now instead` };
  if (kind === 'buy' && !(dollars >= price * (1 + CONFIG.exchange.fee))) return { ok: false, msg: 'Say how much to spend: at least a share' };
  X.orders = X.orders.filter(o => !(o.id === id && o.kind === kind)); X.orders.push({ id, kind, price, ...(kind === 'buy' ? { dollars: Math.round(dollars) } : {}) });
  return { ok: true, msg: `${ORDER_WORDS[kind]} on ${id} at $${price.toFixed(2)}` };
}
export function cancelOrder(state, id, kind) { const X = ensureEx(state), n = X.orders.length; X.orders = X.orders.filter(o => !(o.id === id && o.kind === kind)); return { ok: X.orders.length < n, msg: X.orders.length < n ? `${ORDER_WORDS[kind]} on ${id} cancelled` : '' }; }
// a price has traded: the orders on this company that it reaches fill, at that price
function checkOrders(state, id, p, when) {
  const X = ensureEx(state), out = [];
  for (const o of X.orders.filter(o => o.id === id)) {
    if (!X.orders.includes(o)) continue;
    const hit = o.kind === 'stop' ? p <= o.price : o.kind === 'take' ? p >= o.price : p <= o.price; if (!hit) continue;
    X.orders.splice(X.orders.indexOf(o), 1);
    if (o.kind === 'buy') { const r = exBuy(state, id, Math.min(o.dollars, state.money), p); out.push({ ...o, at: p, when, ok: r.ok, shares: r.shares || 0, cost: r.cost || 0, msg: r.ok ? '' : 'not enough cash' }); }
    else { const r = exSell(state, id, 1, p); X.orders = X.orders.filter(q => !(q.id === id && q.kind !== 'buy')); out.push({ ...o, at: p, when, ok: r.ok, shares: r.shares || 0, got: r.got || 0, gain: r.gain || 0 }); }
  }
  for (const f of out) X.fills.unshift({ ...f, day: X.sess?.day ?? dayOf(state) }); if (X.fills.length > 20) X.fills.length = 20;
  return out;
}
export const fillWords = f => f.kind === 'buy' ? (f.ok ? `Limit buy: bought ${f.shares.toLocaleString('en-US')} ${f.id} at $${f.at.toFixed(2)} (set at $${f.price.toFixed(2)})` : `Limit buy on ${f.id} reached $${f.at.toFixed(2)} but there wasn't the cash`)
  : `${ORDER_WORDS[f.kind]}: sold ${f.shares.toLocaleString('en-US')} ${f.id} at $${f.at.toFixed(2)} (set at $${f.price.toFixed(2)}), ${f.gain >= 0 ? 'a gain of' : 'a loss of'} $${Math.abs(f.gain).toLocaleString('en-US')}`;
// ---------- Build 311: the trading day ----------
const MIN_DAY = 1440, minuteOfDay = s => s.minutes % MIN_DAY;
export const marketHours = () => [CONFIG.exchange.open, CONFIG.exchange.close];
export const tradingNow = state => { const m = minuteOfDay(state) / 60; return m >= CONFIG.exchange.open && m < CONFIG.exchange.close; };
function newSession(state, day) {
  const X = ensureEx(state), P = X.prices; X.sess = { day, step: 0, open: { ...P }, hi: { ...P }, lo: { ...P }, vol: Object.fromEntries(COMPANIES.map(c => [c.id, 0])), ticks: Object.fromEntries(COMPANIES.map(c => [c.id, [P[c.id]]])) };
}
// one half hour of trading: a wobble the whole market shares (by each company's beta) and each one's own jitter
function exStep(state, k) {
  const X = ensureEx(state), E = CONFIG.exchange, Ss = X.sess, r = makeRng((state.seed || 1) ^ hashString(`exs:${Ss.day}:${k}`)), m = E.tickMarket * r.gauss(), fills = [];
  for (const c of COMPANIES) { if (X.delisted[c.id]) continue;
    const ret = c.beta * m + c.vol * Math.sqrt(E.daySplit / E.steps) * r.gauss(), p = Math.max(0.05, r2(X.prices[c.id] * Math.exp(ret)));
    X.prices[c.id] = p; Ss.hi[c.id] = Math.max(Ss.hi[c.id], p); Ss.lo[c.id] = Math.min(Ss.lo[c.id], p); Ss.ticks[c.id].push(p);
    Ss.vol[c.id] += Math.round(c.shares * E.turnover / E.steps * (0.5 + r()) * (1 + 40 * Math.abs(ret)));
    fills.push(...checkOrders(state, c.id, p, 'day')); }
  Ss.step = k; return fills;
}
// the clock: every half hour of the market's day that has passed and not yet been traded (called as time goes by)
export function exClock(state) {
  const X = ensureEx(state), E = CONFIG.exchange, d = dayOf(state), m = minuteOfDay(state); if (m < E.open * 60) return [];
  if (!X.sess || X.sess.day !== d) newSession(state, d);
  const due = Math.min(E.steps, Math.floor((m - E.open * 60) / 30)), fills = []; while (X.sess.step < due) fills.push(...exStep(state, X.sess.step + 1));
  return fills;
}
// Build 311: a company's numbers, as the papers print them
export function exStats(state, id) {
  const X = ensureEx(state), c = company(id), p = X.prices[id], Ss = X.sess, cs = X.candles[id] || [], eps = X.eps[id], h = X.holdings[id];
  const closes = cs.map(k => k.c), rets = closes.slice(1).map((v, i) => Math.log(v / closes[i])), mean = rets.reduce((a, b) => a + b, 0) / (rets.length || 1);
  const sd = Math.sqrt(rets.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, rets.length - 1));
  return { price: p, close: X.close[id], open: Ss?.open[id] ?? p, hi: Ss?.hi[id] ?? p, lo: Ss?.lo[id] ?? p, volume: Ss?.vol[id] || 0, hi4: Math.max(p, ...cs.map(k => k.h)), lo4: Math.min(p, ...cs.map(k => k.l)),
    cap: p * c.shares, eps, pe: eps > 0 ? p / eps : null, yieldYr: (X.divs[id] || 0) * 4, daySd: sd, beta: c.beta, avg: h ? h.cost / h.shares : null };
}
// The night. ctx: { day (the day just ended), season (0..3 of the new day), badWeather (the day just ended had frost, hail or
// a storm), rateMoved (how far the bank's rate moved tonight), seasonEnd (the season just ended) }. Returns morning lines.
export function exNight(state, ctx) {
  const X = ensureEx(state), r = makeRng((state.seed || 1) ^ hashString(`ex:${ctx.day}`)), E = CONFIG.exchange, lines = [], news = [];
  // Build 311: the day's trading to its close (if you slept early it went on without you), its candle, its close
  if (X.sess) { while (X.sess.step < E.steps) exStep(state, X.sess.step + 1);
    for (const c of COMPANIES) { const Ss = X.sess; (X.candles[c.id] = X.candles[c.id] || []).push({ o: Ss.open[c.id], h: Ss.hi[c.id], l: Ss.lo[c.id], c: X.prices[c.id] }); if (X.candles[c.id].length > 28) X.candles[c.id].shift(); } }
  else for (const c of COMPANIES) { const p = X.prices[c.id]; (X.candles[c.id] = X.candles[c.id] || []).push({ o: p, h: p, l: p, c: p }); if (X.candles[c.id].length > 28) X.candles[c.id].shift(); }
  for (const c of COMPANIES) X.close[c.id] = X.prices[c.id];
  X.sess = null; X.night = {}; const nightFills = [];
  const pick = arr => arr[Math.floor(r() * arr.length)], gauss = () => r.gauss();
  X.mood = X.mood * E.moodKeep + E.moodVol * gauss() + CONFIG.bank.outlook.moodTilt * (state.bank?.outlook || 0);   // Build 227: good times lift the market, bad ones weigh on it
  const shock = {};   // extra log-move per company tonight, from news
  const held = Object.entries(X.holdings).map(([id, h]) => ({ id, shares: h.shares, was: X.prices[id] }));   // Build 234: what you held going into the night, for the paper
  const say = (c, kind, text, move) => { news.push({ id: c.id, kind, text, move }); };
  for (const c of COMPANIES) {
    if (X.delisted[c.id]) { if (ctx.day >= X.delisted[c.id]) { delete X.delisted[c.id]; X.prices[c.id] = c.start * 0.7; X.hist[c.id] = [X.prices[c.id]]; say(c, 'relist', `${c.name} is listed again after a fresh start, at $${(c.start * 0.7).toFixed(2)}`, 0); } continue; }
    let s = 0;
    // news as it happens
    const x = r();
    if (c.penny) { if (x < E.strike) { s += NEWS.strike.e[0] + NEWS.strike.e[1] * gauss(); say(c, 'strike', NEWS.strike.say(c)); } else if (x < E.strike + E.bust) { X.prices[c.id] *= 0.02; X.delisted[c.id] = ctx.day + 4; delete X.holdings[c.id]; X.orders = X.orders.filter(o => o.id !== c.id); say(c, 'bust', `${c.name} goes bust. Its shares are worthless; it may list again in a few days`, -1); continue; } }
    else if (x < E.news) { const kind = pick(['contractWon', 'contractLost', 'expansion', 'scandal', ...(c.div ? ['divUp', 'divDown'] : []), ...(c.small && r() < 0.04 ? ['takeover'] : [])]), N = NEWS[kind];
      s += N.e[0] + N.e[1] * gauss(); if (kind === 'divUp') X.divs[c.id] = r2(X.divs[c.id] * 1.25 * 1000) / 1000; if (kind === 'divDown') X.divs[c.id] = r2(X.divs[c.id] * 0.6 * 1000) / 1000; say(c, kind, N.say(c)); }
    // a rumour starts: half believed at once, by the standing of its source
    if (r() < E.rumour && !X.rumours.some(q => q.id === c.id)) {
      const kind = pick(RUMOUR_KINDS(c)), src = r() < 0.4 ? SOURCES[0] : r() < 0.6 ? SOURCES[1] : SOURCES[2], N = NEWS[kind], effect = N.e[0] + N.e[1] * gauss(), priced = effect * src.p * E.priced;
      X.rumours.push({ id: c.id, kind, source: src.name, true: r() < src.p, effect, priced, due: ctx.day + 2 + Math.floor(r() * 3) });
      s += priced; say(c, 'rumour', `Rumour (${src.name}): ${N.say(c).replace(/^Gold! /, '')}?`, priced);
    }
    // rumours that come due: the truth, less what was already in the price, or the price gives it back
    for (const q of X.rumours.filter(q => q.id === c.id && q.due <= ctx.day)) {
      X.rumours.splice(X.rumours.indexOf(q), 1);
      if (q.true) { s += q.effect - q.priced; say(c, 'confirmed', `Confirmed: ${NEWS[q.kind].say(c)}`); }
      else { s -= q.priced; say(c, 'denied', `Denied: nothing in the talk about ${c.name}`); }
    }
    // the night's move
    const season = c.seasons[ctx.season] || 0, weather = c.weather ? (ctx.badWeather ? E.weatherUp + 0.02 * gauss() : -E.weatherDrag) : 0;
    let ret = c.drift + (c.penny ? 0 : E.growth) + season   // Build 227: the valley grows: over time shares beat bonds, as they should for the risk
       + weather + c.beta * X.mood + c.rate * CONFIG.bank.outlook.rateBite * (ctx.rateMoved || 0) + c.vol * Math.sqrt(1 - E.daySplit) * gauss() + s;   // Build 311: the other part of the day's jitter came while the market was open
    if (ctx.seasonEnd && !c.penny) { const surprise = E.earnings * gauss(); ret += surprise; say(c, 'results', `${c.name}'s season: ${surprise > 0.02 ? 'beats what was expected' : surprise < -0.02 ? 'falls short of what was expected' : 'about as expected'}`, surprise); }
    if (c.weather && ctx.badWeather) say(c, 'weather', `Bad weather across the valley: farmers will be buying seed again`, E.weatherUp);
    { // Build 311: after hours: the night's prices from the close to the morning, the news a jump at one hour of it; orders fill on the way
      const N = E.nightTicks, rr = makeRng((state.seed || 1) ^ hashString(`exn:${ctx.day}:${c.id}`)), p0 = X.prices[c.id], sdn = c.vol * Math.sqrt((1 - E.daySplit) / N), W = [0];
      for (let i = 0; i < N; i++) W.push(W[i] + sdn * rr.gauss());
      const j = 1 + Math.floor(rr() * (N - 1)), path = [];
      for (let i = 1; i <= N; i++) path.push(i === N ? Math.max(0.05, r2(p0 * Math.exp(ret))) : Math.max(0.05, r2(p0 * Math.exp((ret - s) * i / N + (i >= j ? s : 0) + W[i] - W[N] * i / N))));
      X.night[c.id] = path; for (const q of path) nightFills.push(...checkOrders(state, c.id, q, 'night'));
      X.prices[c.id] = path[N - 1]; }
    if (ctx.seasonEnd && !c.penny && X.eps[c.id] > 0) X.eps[c.id] = r2(X.eps[c.id] * Math.exp((news.find(n => n.id === c.id && n.kind === 'results')?.move || 0) * 3 + 0.01) * 100) / 100;   // Build 311: earnings follow the season's results
    (X.hist[c.id] = X.hist[c.id] || []).push(X.prices[c.id]); if (X.hist[c.id].length > 28) X.hist[c.id].shift();
  }
  // dividends at the end of a season, paid on the shares you hold
  if (ctx.seasonEnd) { let paid = 0; for (const [id, h] of Object.entries(X.holdings)) { const d = r2(h.shares * X.prices[id] * (X.divs[id] || 0)); h.divs = r2((h.divs || 0) + d); paid += d; } paid = r2(paid); X.divsTotal = r2((X.divsTotal || 0) + paid); if (paid > 0) { state.money = r2(state.money + paid); lines.push(`Dividends from your shares: +$${paid.toLocaleString('en-US')}.`); X.lastDivs = paid; } ctx.divs = paid > 0 ? paid : 0; }
  for (const f of nightFills) lines.push(`After hours: ${fillWords(f)}.`);   // Build 311: what your orders did while you slept
  X.news = news; X.day = ctx.day; X.log = [...news.map(n => ({ ...n, day: ctx.day })), ...X.log].slice(0, 40);
  // Build 234: news of your own companies always makes the paper, ahead of the rest
  const mine = held.map(h => h.id), own = news.filter(n => mine.includes(n.id)), big = [...own, ...news.filter(n => !mine.includes(n.id) && n.kind !== 'weather' && n.kind !== 'results')].slice(0, Math.max(4, own.length));
  for (const n of big) lines.push(`The Exchange: ${n.text}.`);
  if (X.holdings && Object.keys(X.holdings).length) { const v = portfolioValue(state); lines.push(`Your shares are worth $${v.toLocaleString('en-US')} this morning.`); }
  // Build 234: each of your holdings overnight: its price before and after, and what it made or lost you (a bust, everything)
  const holdings = held.map(h => { const now = X.holdings[h.id] ? X.prices[h.id] : 0; return { ...h, price: now, move: r2(h.shares * (now - h.was)), bust: !X.holdings[h.id] }; });
  const cost = r2(Object.values(X.holdings).reduce((a, h) => a + h.cost, 0));
  return { lines, news, divs: ctx.divs || 0, holdings, worth: portfolioValue(state), cost, fills: nightFills };   // Build 233: the season's dividends, for the paper's takings
}

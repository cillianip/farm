// Build 757: how many people know your farm (Cillian: popularity should keep growing as a number). It takes the place of the
// hidden 0 to 100: a sale, a fair deal and good value bring people, a shopper walking off loses a few, and there is no end to
// it. The first `full` of them (500) are the old scale, so `market.rep` (0 to 100) is kept in step for all that reads it: the
// crowd, big orders, the pitch fee. A rep set from outside (an old save, a test) is taken as the truth. The town's other farms
// have numbers of their own, that grow and fall night by night; now and then one shuts and another opens. Online, each
// `online.per` people are an order a day more, and orders delivered bring people much faster than a stall can.
import { CONFIG } from './config.js';
import { hashString } from './rng.js';

const K = () => CONFIG.known, day = s => Math.floor(s.minutes / 1440) + 1, u = k => (hashString(k) % 10000) / 10000;
export function known(state) { const m = state.market; if (!m) return 0; const f = K().full, r = Math.min(100, (m.people ?? 0) / f * 100); if (m.people == null || Math.abs(r - (m.rep || 0)) > 0.02) m.people = (m.rep || 0) / 100 * f; return m.people; }
export function addKnown(state, d) {
  const m = state.market; if (!m) return 0; const was = known(state), n = Math.max(0, was + d); m.people = n; m.rep = Math.min(100, n / K().full * 100);
  const D = day(state), t = m.knownDay?.day === D ? m.knownDay : (m.knownDay = { day: D, from: was }); return n - was;
}
export const knownToday = state => { const n = known(state), t = state.market?.knownDay; return t?.day === day(state) ? Math.floor(n) - Math.floor(t.from) : 0; };
// word gets round (a loan unpaid): `hit` on the old 100, or a twentieth of a bigger name
export const loseName = (state, hit) => addKnown(state, -Math.max(hit / 100 * K().full, known(state) * 0.05));
export const knownWord = n => { let w = K().words[0][1]; for (const [at, t] of K().words) if (n >= at) w = t; return w; };
export const knownNext = n => { const q = K().words.find(([at]) => at > n); return q ? { at: q[0], word: q[1], from: [...K().words].reverse().find(([at]) => at <= n)?.[0] || 0 } : null; };
export const knownPatience = state => { const n = known(state); return K().patience.filter(at => n >= at).length; };
export const knownOrders = state => Math.floor(known(state) / K().online.per * 10) / 10;

// ---------- the other farms ----------
const newFarm = (seed, k, taken, d) => { const names = K().farms.map(f => f.name).filter(n => !taken.includes(n)); return { name: names[Math.floor(u(`new${seed}:${k}`) * names.length)] || `Farm ${k}`, n: Math.round(30 + u(`n${seed}:${k}`) * 120), grow: 0.05 + u(`g${seed}:${k}`) * 0.05, since: d }; };
export function farmsOf(state) {
  const m = state.market, C = K(), D = day(state), seed = state.seed || 1; if (!m) return [];
  if (!m.farms) m.farms = { day: D, k: 0, list: C.farms.slice(0, C.farmsN).map((f, i) => ({ name: f.name, n: f.n, grow: (u(`g0${seed}:${i}`) - 0.4) * 0.03, since: 1 })), jobs: [], news: null };
  const F = m.farms; let guard = 0;
  while (F.day < D && guard++ < 60) { F.day++;
    for (const f of F.list) { const r = u(`d${seed}:${F.day}:${f.name}`), w = u(`w${seed}:${F.day}:${f.name}`); if (w < 0.08) f.grow = (u(`t${seed}:${F.day}:${f.name}`) - 0.42) * 0.06; f.grow *= f.n > 40000 ? 0.98 : 1; f.n = Math.max(5, Math.round(f.n * (1 + f.grow + (r - 0.5) * 0.02))); }
    const low = F.list.find(f => (f.n < 40 && f.grow < 0) || (F.day - f.since > 40 && u(`x${seed}:${F.day}:${f.name}`) < 0.004));   // a farm shuts, another opens in its place
    if (low) { const nf = newFarm(seed, ++F.k, [...F.list.map(f => f.name)], F.day); F.news = { day: F.day, text: `${low.name} has closed. ${nf.name} opened this week.` }; F.list[F.list.indexOf(low)] = nf; }
    const by = [...F.list].sort((a, b) => b.n - a.n), jobs = []; for (let j = 0; j < 2; j++) { const f = by[Math.floor(u(`j${seed}:${F.day}:${j}`) ** 1.6 * by.length)], q = C.jobs[Math.floor(u(`q${seed}:${F.day}:${j}`) * C.jobs.length)], qty = Math.max(20, Math.round(Math.sqrt(f.n) * (8 + u(`y${seed}:${F.day}:${j}`) * 10) / 10) * 10); if (!jobs.some(x => x.farm === f.name)) jobs.push({ day: F.day, farm: f.name, qty, what: q[0], who: q[1] }); }
    F.jobs = [...jobs, ...F.jobs].slice(0, 6); }
  if (F.day < D) F.day = D;   // a long time away: the last sixty nights are enough
  return F.list;
}
// every farm by how many know it, yours among them
export function ranking(state) { const you = { name: 'You', you: true, n: Math.floor(known(state)) }, L = farmsOf(state).map(f => ({ ...f, up: f.grow > 0.004 ? 1 : f.grow < -0.004 ? -1 : 0 })); return [...L, you].sort((a, b) => b.n - a.n || (a.you ? -1 : 1)); }

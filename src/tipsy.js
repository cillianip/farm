// Build 830 (Cillian: drunk, you fall over, and can't do things properly): the rules, page-free. Falls on the road between the farm and
// the market are laid out as you set off, so every screen sees the same ones; a stroke in the field misses, or lands on the bed beside
import { CONFIG } from './config.js';
const F = () => CONFIG.brew.drink.fall;
// the seconds into a walk of `d` seconds at which you go down: `rnd` gives 0 to 1. The solo walk is a couple of seconds: one fall at most
export function roadFalls(level, d, rnd = Math.random) {
  if (level < 2) return []; const f = F(); if (d < 6) return rnd() < f.short[level] ? [+(0.35 + rnd() * 0.2).toFixed(2)] : [];
  const out = []; for (let t = 1.5 + rnd() * f.road[level]; t < d - f.secs - 1; t += f.secs + f.road[level] * (0.6 + rnd() * 0.8)) out.push(+t.toFixed(2)); return out;
}
// where a walk of falls is at `t`: the seconds walked (the time face down does not count), and the seconds down so far if down now
export function roadNow(falls, t) {
  const s = F().secs; let lain = 0, down = null; for (const f of falls || []) { if (t < f) break; const k = Math.min(s, t - f); lain += k; if (t - f < s) down = k; }
  return { walked: t - lain, down };
}
// a stroke: null as meant, 'miss' nothing comes of it, 'aside' the bed beside takes it (III only)
export const clumsy = (level, r) => { const p = CONFIG.brew.drink.clumsy[level] || 0; return r >= p ? null : level > 2 && r < p / 2 ? 'aside' : 'miss'; };

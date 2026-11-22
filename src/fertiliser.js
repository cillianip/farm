// Fertilisers are a bag of effect stats sharing one power budget. Compost derives its stats from the crops put in.
import { CONFIG } from './config.js';
import { hashString } from './rng.js';
export const FERT_STATS = ['speed', 'quality', 'yield', 'waterKeep', 'hardiness', 'mutation'];
export const STAT_LABEL = { speed: 'Speed', quality: 'Quality', yield: 'Yield', waterKeep: 'Water keep', hardiness: 'Hardiness', mutation: 'Mutation' };

// inputs: [{species|null (withered), qty}] → fertiliser {name, stats, budget}
export function makeCompost(inputs, species) {
  const F = CONFIG.fertiliser;
  const pull = Object.fromEntries(FERT_STATS.map(s => [s, 0]));
  let n = 0, qualitySum = 0;
  for (const inp of inputs) {
    const sp = inp.species ? species[inp.species] : null;
    for (let i = 0; i < inp.qty; i++) {
      n++;
      if (!sp) { pull.hardiness += 0.3; continue; }                 // withered plants: a little hardiness
      const g = sp.genome;
      if (g.growHours < 8) pull.speed += 1; else if (g.growHours < 14) pull.speed += 0.4;
      if (g.count >= 3) pull.yield += 1; else if (g.count === 2) pull.yield += 0.4;
      if (g.hardiness > 0.6) pull.hardiness += 1;
      if (g.thirst < 0.35) pull.waterKeep += 1;
      pull.quality += F.qualityPullByTier[CONFIG.tiers.order.indexOf(sp.tier)] || 0;   // rarer pulls harder: rare twice, epic three times what uncommon does
      if ((g.gen || 0) > 0) pull.mutation += 0.2 + Math.min(0.3, g.gen * 0.1);           // a bred crop pulls a little toward Mutation, not enough to spoil a Quality bag
      qualitySum += CONFIG.tiers.order.indexOf(sp.tier);
    }
  }
  const total = FERT_STATS.reduce((s, k) => s + pull[k], 0) || 1;
  // the cap rises with the inputs' average tier: an uncommon bin stops at 60%, a rare one at 75%, an epic one at 90%
  const avgTier = qualitySum / Math.max(1, n), lo = Math.floor(avgTier), hi = Math.min(F.compostCapByTier.length - 1, lo + 1), f = avgTier - lo;
  const cap = F.compostCapByTier[Math.min(lo, F.compostCapByTier.length - 1)] * (1 - f) + F.compostCapByTier[hi] * f;
  const budget = Math.min(cap, n * F.compostBudgetPerInput * (1 + avgTier));
  const stats = {};
  for (const k of FERT_STATS) { const v = Math.round(budget * (pull[k] / total) * 100) / 100; if (v >= 0.02) stats[k] = Math.min(F.statCap, v); }
  const keys = Object.keys(stats);
  const base = keys.length === 0 ? 'Plain compost' : keys.length === 1 ? `${STAT_LABEL[keys[0]]} compost` : keys.length <= 2 ? `${keys.map(k => STAT_LABEL[k]).join(' & ')} compost` : 'All-purpose compost';
  const grade = gradeOf(budget);
  return { name: `${base} ${GRADE_NUMERAL[grade]}`, grade, stats, budget: Math.round(budget * 100) / 100, id: 'f' + hashString(JSON.stringify(stats)).toString(36) };
}
// Grade: how much power the batch holds, I to III. A few common crops make a thin batch; a full bin, or rarer crops, a rich one.
export const GRADE_NUMERAL = { 1: 'I', 2: 'II', 3: 'III' }, GRADE_WORD = { 1: 'thin', 2: 'good', 3: 'rich' };
export const gradeOf = budget => budget < 0.3 ? 1 : budget < 0.5 ? 2 : 3;
export const fertGrade = f => f.grade || gradeOf(f.budget || 0);
// What a bag looks like: its strongest stat gives the sack its colour, the grade its bands, Quality its stars.
export const STAT_COLOUR = { speed: ['#8fd36a', '#5fa14a'], quality: ['#f6c453', '#b57a1f'], yield: ['#e8a23b', '#b86d1f'], waterKeep: ['#7fb4e6', '#3f72a8'], hardiness: ['#c47a5a', '#8a4a32'], mutation: ['#c47fe6', '#8a5cc0'] };
export const fertDominant = f => { let best = null, v = 0; for (const [k, x] of Object.entries(f?.stats || {})) if (x > v) { v = x; best = k; } return best; };
export const fertLook = f => ({ stat: fertDominant(f), grade: fertGrade(f || {}), stars: starsFromQuality(f?.stats?.quality || 0).sure });
// What one plant pulls the heap toward (labels for the panel). A withered plant adds only a little hardiness.
export function contributions(sp) {
  if (!sp) return ['Hardiness'];
  const g = sp.genome, out = [];
  if (g.growHours < 14) out.push('Speed'); if (g.count >= 2) out.push('Yield'); if (g.hardiness > 0.6) out.push('Hardiness');
  if (g.thirst < 0.35) out.push('Water keep'); if (sp.tier !== 'common') out.push('Quality'); if ((g.gen || 0) > 0) out.push('Mutation');
  return out;
}
// Build 236: the same, with how hard each pulls (as makeCompost counts it), for the bin's hover card
export function pulls(sp) {
  if (!sp) return [{ k: 'hardiness', w: 0.3 }];
  const g = sp.genome, F = CONFIG.fertiliser, out = [];
  if (g.growHours < 8) out.push({ k: 'speed', w: 1 }); else if (g.growHours < 14) out.push({ k: 'speed', w: 0.4 });
  if (g.count >= 3) out.push({ k: 'yield', w: 1 }); else if (g.count === 2) out.push({ k: 'yield', w: 0.4 });
  if (g.hardiness > 0.6) out.push({ k: 'hardiness', w: 1 }); if (g.thirst < 0.35) out.push({ k: 'waterKeep', w: 1 });
  { const q = F.qualityPullByTier[CONFIG.tiers.order.indexOf(sp.tier)] || 0; if (q) out.push({ k: 'quality', w: q }); }
  if ((g.gen || 0) > 0) out.push({ k: 'mutation', w: 0.2 + Math.min(0.3, g.gen * 0.1) });
  return out;
}
// Quality becomes stars on the harvest: each 0.25 of it is a sure star, the remainder a chance of one more, three at most.
export const starsFromQuality = q => { const sure = Math.min(3, Math.floor((q || 0) * 4)), chance = sure >= 3 ? 0 : Math.round(((q || 0) * 4 % 1) * 100); return { sure, chance }; };
export const starsWord = q => { const { sure, chance } = starsFromQuality(q); return sure || chance ? `${'★'.repeat(sure) || 'no star'}${chance ? ` (${chance}% chance of ${sure ? 'one more' : 'one'})` : ''}` : 'no stars'; };
export const fertDescribe = f => Object.entries(f.stats).map(([k, v]) => k === 'quality' ? `Quality +${Math.round(v * 100)}%: ${starsWord(v)}` : `${STAT_LABEL[k]} +${Math.round(v * 100)}%`).join(', ') || 'no effect';

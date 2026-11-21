// The bank (Build 215): its rate, the loans priced off it, and treasury bonds. The bank's rate is set each season (a
// nightly rate, drifting back toward its usual level with a nudge up or down); a loan costs a margin over it, a bond
// pays it (a long bond a little more), locked when you buy. Bonds are paid out, interest and all, the night they come
// due. Pure rules; the catalogue sells them and the night runs them.
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';

const r2 = v => Math.round(v * 100) / 100;
const dayOf = s => Math.floor(s.minutes / 1440) + 1;
export const ensureBank = state => state.bank || (state.bank = { rate: CONFIG.bank.rate.start, bonds: [], history: [] });
export const bankRate = state => ensureBank(state).rate;
export const loanRate = state => CONFIG.bank.loanBase + CONFIG.bank.loanSpread * bankRate(state);
export const bondRate = (state, term) => bankRate(state) * (term >= CONFIG.bank.bonds.terms[1] ? CONFIG.bank.bonds.longBonus : 1);
export const pct = v => `${(v * 100).toFixed(2).replace(/\.?0+$/, '')}%`;
// what a bond pays back at the end: the money, grown by its rate each night
export const bondValue = b => r2(b.amount * Math.pow(1 + b.rate, b.term));
export function buyBond(state, amount, term) {
  const B = CONFIG.bank.bonds; if (!B.sizes.includes(amount) || !B.terms.includes(term)) return { ok: false, msg: '' };
  if (state.money < amount) return { ok: false, msg: 'Not enough money' };
  const bk = ensureBank(state), rate = bondRate(state, term), bond = { amount, term, rate, bought: dayOf(state), due: dayOf(state) + term };
  state.money = r2(state.money - amount); bk.bonds.push(bond);
  return { ok: true, msg: `Bought a ${term}-night bond: ${pct(rate)} a night, ${bondValue(bond).toLocaleString('en-US', { style: 'currency', currency: 'USD' })} back on day ${bond.due}.`, bond };
}
// The night: a new season sets a new rate; bonds that are due pay out. Returns the lines for the morning report.
export function bankNight(state) {
  const bk = ensureBank(state), R = CONFIG.bank.rate, day = dayOf(state), out = { lines: [], paid: 0 };
  if ((day - 1) % CONFIG.seasons.length === 0 && bk.setDay !== day) {   // a new season: the bank sets its rate
    const r = makeRng((state.seed || 1) ^ hashString(`bank:${day}`)), was = bk.rate;
    const target = R.start + (bk.rate - R.start) * (1 - R.revert);
    bk.rate = Math.min(R.max, Math.max(R.min, target * Math.exp(R.vol * r.gauss()))); bk.rate = Math.round(bk.rate * 1e5) / 1e5; bk.setDay = day;
    bk.history.push({ day, rate: bk.rate }); if (bk.history.length > 12) bk.history.shift();
    out.moved = bk.rate - was; out.lines.push(`The bank ${bk.rate > was ? 'raises' : bk.rate < was ? 'cuts' : 'holds'} its rate: ${pct(bk.rate)} a night. Loans now cost ${pct(loanRate(state))} a night.`);
  }
  for (const b of bk.bonds.slice()) if (day >= b.due) {
    const v = bondValue(b); state.money = r2(state.money + v); out.paid = r2(out.paid + v); bk.bonds.splice(bk.bonds.indexOf(b), 1);
    out.lines.push(`A ${b.term}-night bond came due: ${v.toLocaleString('en-US', { style: 'currency', currency: 'USD' })} back (${(v - b.amount).toLocaleString('en-US', { style: 'currency', currency: 'USD' })} interest).`);
  }
  return out;
}

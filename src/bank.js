// The bank (Build 215): its rate, the loans priced off it, and treasury bonds. The bank's rate is set each season (a
// nightly rate, drifting back toward its usual level with a nudge up or down); a loan costs a margin over it, a bond
// pays it (a long bond a little more), locked when you buy. Bonds are paid out, interest and all, the night they come
// due. Pure rules; the catalogue sells them and the night runs them.
import { CONFIG } from './config.js';
import { makeRng, hashString } from './rng.js';

const r2 = v => Math.round(v * 100) / 100;
const dayOf = s => Math.floor(s.minutes / 1440) + 1;
export const ensureBank = state => { const b = state.bank || (state.bank = { rate: CONFIG.bank.rate.start, bonds: [], history: [] }); if (b.outlook == null) { b.outlook = 0; b.next = 0; } return b; };
export const bankRate = state => ensureBank(state).rate;
// Build 238: your credit with the bank, -3 to +3: each step is 10% off (or on) the loan rate and a loan size up (or down)
export const creditOf = state => state.credit?.score || 0;
// Build 240: it is your reputation in town now: the Bank, the casino's door and the contract buyers all go by it; it can move in part-steps
export const creditWord = state => { const c = creditOf(state); return c >= 2.5 ? 'excellent' : c >= 0.5 ? 'good' : c > -0.5 ? 'unknown' : c > -1.5 ? 'shaky' : 'poor'; };
export function creditMove(state, by) { const K = CONFIG.loan.credit, c = state.credit || (state.credit = { score: 0 }); c.score = Math.round(Math.max(K.min, Math.min(K.max, c.score + by)) * 100) / 100; return c.score; }
export const loanRate = state => (CONFIG.bank.loanBase + CONFIG.bank.loanSpread * bankRate(state)) * (1 - CONFIG.loan.credit.rateStep * creditOf(state));
// the biggest loan the bank will make: by what you have sold in all, a size up or down for your credit
export function loanCap(state) { const L = CONFIG.loan, earned = state.lifetime || 0; let i = -1; L.gates.forEach((g, k) => { if (earned >= g) i = k; }); const c = creditOf(state); if (c <= -1.5) return 0; return Math.max(0, Math.min(L.sizes.length - 1, i + (c >= 2 ? 1 : 0) + (c < -0.5 ? -1 : 0))); }   // Build 240: poor, the smallest only
// Build 227: the short bond pays the bank's rate; the long bond pays what lenders set for it this season (bk.long), which
// leans toward where they expect the rate to go: above the short rate in the usual way, under it when they expect cuts
export const longRate = state => { const bk = ensureBank(state); return bk.long ?? bk.rate * CONFIG.bank.bonds.longBonus; };
export const bondRate = (state, term) => term >= CONFIG.bank.bonds.terms[1] ? longRate(state) : bankRate(state);
// the gap: the long rate less the short, and what it's called
export const rateGap = state => longRate(state) - bankRate(state);
export const gapWord = state => { const g = rateGap(state) / Math.max(1e-6, bankRate(state)); return g < -0.04 ? 'inverted' : g < 0.06 ? 'flat' : g > 0.3 ? 'steep' : 'normal'; };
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
// Build 227: sold back before it's due: what it pays at the end, less what today's rates would pay on the money for the
// nights it still has to run (the rate for that many nights lies between the short and the long), less a small cut.
// Rates down since you bought: it's worth more than you paid; up: less. Held to the end it pays exactly what it said.
export function bondSellValue(state, b) {
  const left = Math.max(0, b.due - dayOf(state)); if (!left) return bondValue(b);
  const [t0, t1] = CONFIG.bank.bonds.terms, k = Math.max(0, Math.min(1, (left - t0) / (t1 - t0))), r = bankRate(state) + (longRate(state) - bankRate(state)) * k;
  return r2(bondValue(b) / Math.pow(1 + r, left) * (1 - CONFIG.bank.bonds.sellFee));
}
export function sellBond(state, i) {
  const bk = ensureBank(state), b = bk.bonds[i]; if (!b) return { ok: false, msg: '' };
  const got = bondSellValue(state, b); bk.bonds.splice(i, 1); state.money = r2(state.money + got);
  const d = r2(got - b.amount); return { ok: true, msg: `Sold the bond back for ${money(got)}: ${d >= 0 ? `${money(d)} more` : `${money(-d)} less`} than you lent.`, got };
}
const money = v => v.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
// The night: a new season sets a new rate; bonds that are due pay out. Returns the lines for the morning report.
export function bankNight(state) {
  const bk = ensureBank(state), R = CONFIG.bank.rate, day = dayOf(state), out = { lines: [], paid: 0 };
  if ((day - 1) % CONFIG.seasons.length === 0 && bk.setDay !== day) {   // a new season: the outlook turns, the bank sets its rate, lenders price the long bond
    const r = makeRng((state.seed || 1) ^ hashString(`bank:${day}`)), was = bk.rate, O = CONFIG.bank.outlook;
    // Build 227: the valley's outlook. This season's was decided last season (bk.next); next season's is rolled now and
    // only shows through the long rate, read through lenders' guesses
    if (creditOf(state) < 0) creditMove(state, Math.min(1, -creditOf(state)));   // Build 238: a bad mark fades a step each season
    bk.outlook = bk.next ?? 0; bk.next = bk.outlook * O.keep + O.vol * r.gauss();   // no cap: it keeps only part of itself each season, so it never runs away
    // good times: dearer money; bad: the bank cuts. Build 228: in proportion, part of the way each season, no floor or ceiling
    const lr = Math.log(bk.rate), target = Math.log(R.start) + R.tilt * bk.outlook;
    bk.rate = Math.exp(lr + (target - lr) * R.follow + R.vol * r.gauss()); bk.rate = Math.round(bk.rate * 1e6) / 1e6; bk.setDay = day;
    const guess = bk.next + O.noise * r.gauss();   // what lenders make of the times ahead: good, a premium on the long bond; bad, they take less to lock today's rate in
    bk.long = Math.round(bk.rate * CONFIG.bank.bonds.longBonus * Math.exp(O.expect * guess) * 1e6) / 1e6;   // Build 228: in proportion too
    bk.history.push({ day, rate: bk.rate, long: bk.long }); if (bk.history.length > 12) bk.history.shift();
    out.moved = bk.rate - was; out.lines.push(`The bank ${bk.rate > was ? 'raises' : bk.rate < was ? 'cuts' : 'holds'} its rate: ${pct(bk.rate)} a night. Loans now cost ${pct(loanRate(state))} a night.`);
    out.lines.push(`Long bonds pay ${pct(bk.long)} a night: ${({ inverted: 'less than short ones. Lenders expect the bank to cut', flat: 'about the same as short ones. Lenders are unsure', normal: 'a little more than short ones, as usual', steep: 'well over short ones. Lenders expect the bank to raise its rate' })[gapWord(state)]}.`);
  }
  for (const b of bk.bonds.slice()) if (day >= b.due) {
    const v = bondValue(b); state.money = r2(state.money + v); out.paid = r2(out.paid + v); bk.bonds.splice(bk.bonds.indexOf(b), 1);
    out.lines.push(`A ${b.term}-night bond came due: ${v.toLocaleString('en-US', { style: 'currency', currency: 'USD' })} back (${(v - b.amount).toLocaleString('en-US', { style: 'currency', currency: 'USD' })} interest).`);
  }
  return out;
}

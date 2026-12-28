// Build 774: the pawnshop's things as they stand on the stall: the farm's own size of pixel, a few flat colours, one dark line.
// (The close-up drawings in goodsart.js, shrunk, had pixels a quarter the size of everything round them.)
import { goodOf } from '../goods.js';
import { tones } from './goodsart.js';
import { makeCanvas } from './palette.js';

const MAP = {
  plane: ['..........n..', '......SK.NN..', '......SKN.N..', '.N....SK..N..', 'NNN..SK...N..', '.n..sSSSs.N..', 'SSSSSSSSSSSSS', 'sssssssssssss'],
  brace: ['....NNNNN....', '...SnnnnnS...', '...S.....S...', '...S.....S.N.', 'SKKK.....SSNN', '.kkk.......n.'],
  lamp: ['...KKK...', '..K...K..', '.K.KKK.K.', '.K.KKK.K.', '.KKKKKKK.', '..KMLMK..', '..KMMMK..', '..KmMmK..', '..KKKKK..', '.kKKKKKk.'],
  scales: ['......B......', '.BBBBBBBBBBB.', '.b....B....b.', 'b.b...B...b.b', 'b.b...B...b.b', 'BBB...B...BBB', '.b....B....b.', '......B......', '....BBBBB....', '...NNNNNNN...'],
  car: ['......RR.....', '..LMMKRRKMM..', 'WLLMMMMMMMMM.', 'WMMMMMMMWWMMM', 'WmKKmmmmWKKmm', '..KSSK..KSSK.', '..KSSK..KSSK.', '...KK....KK..'],
  bear: ['.MM...MM.', '.MMMMMMM.', '.MKMMMKM.', '.MMWKWMM.', '..MWWWM..', '.MMRRRMM.', 'MMLMMMLMM', 'WMMMMMMMW', '.MMMMMMM.', 'WWMm.mMWW', 'WWM...MWW'],
  horse: ['..mM.........', '.MMMm........', 'MMMMMm....m..', 'M..MMRRRMM.m.', '...MMRRRMMMm.', '...MMMMMMMM..', '...M.M..M.M..', 'N..M.M..M.M.N', '.NNM.M..M.NN.', '...NNNNNNNN..'],
  train: ['KKK....KKKKK.', '.K.....MMMMM.', '.K..B..MGGGM.', '.KLLLLLMGGGM.', 'KLMMBMMMMMMM.', 'KmmmBmmmMBBM.', 'RKKKKKKKKKKKK', '.RR.RRR.RRRR.', '.RR.RKR.RKR..'],
  watch: ['...bbb...', '...b.b...', '....B....', '..BBBBB..', '.BWWKWWB.', 'BWWWKWWWB', 'BWWWKKKWB', 'BWWWWWWWB', '.BWWWWWB.', '..BBBBB..'],
  alarm: ['...SSS...', '.MM.S.MM.', 'MMMMMMMMM', '.MWWKWWM.', 'MWWWKWWWM', 'MWWWKKKWM', 'MWWWWWWWM', '.MWWWWWM.', '..MMMMM..', '..S...S..'],
  carriage: ['..BBBBB..', '..B...B..', '.BBBBBBB.', '.bWWWWWb.', '.BWWKWWB.', '.BWWKKWB.', '.BWWWWWB.', '.bGGGGGb.', '.BBBBBBB.', 'bbbbbbbbb'],
  cuckoo: ['....N....', '...NNN...', '..NNKNN..', '.NNNNNNN.', 'NnWWWWWnN', '.NWWKWWN.', '.NWWKKWN.', '.NnWWWnN.', '..NNNNN..', '..b.b.b..', '..n.B.n..'],
  ring: ['...WMW...', '..WMLMW..', '..WMMMW..', '...BWB...', '..B...B..', '.B.....B.', '.B.....B.', '.b.....b.', '..b...b..', '...bbb...'],
  locket: ['.b.....b.', '..b...b..', '...bBb...', '.BBB.BBB.', 'BHBBBBBBB', 'BHBBMBBBB', 'BBBMMMBBb', '.BBBMBBb.', '..BBBBb..', '...BBb...', '....b....'],
  bracelet: ['..bBbBbBb..', '.B.......B.', 'b.........b', 'B.........B', 'bB.......Bb', 'M.bBbBbBb.W', 'MM..B..M.WW', '...BBB.M...', '...BHB.....'],
  tiara: ['......W......', '.....WMW.....', '..W.WMLMW.W..', '.WMWWWMWWWMW.', 'SWWWSSSSSWWWS', 'SMSSSSMSSSSMS', '.SSSSSSSSSSS.'],
};
const BASE = { N: '#a4602f', n: '#6e3b1b', S: '#b4bcc6', s: '#7d8591', K: '#3a3842', k: '#24232a', B: '#e0b03e', b: '#a8741f', H: '#fff0b0', W: '#f6ecd0', G: '#9cc7dc', R: '#c8453a' };
export const smallMap = id => MAP[id];
const kept = new Map();
export function goodSmall(key) {
  const q = goodOf(key), t = tones(q), id = q.id + JSON.stringify(t); if (kept.has(id)) return kept.get(id); const M = MAP[q.id], w = M[0].length, h = M.length, [c, x] = makeCanvas(w + 2, h + 2), at = (i, j) => M[j]?.[i] && M[j][i] !== '.', clock = ['watch', 'alarm', 'carriage', 'cuckoo'].includes(q.id);   // Build 775: in the colours of the close-up
  const C = { ...BASE, M: t.main[0], m: t.main[1], L: t.main[2], B: t.metal[0], b: t.metal[1], N: t.wood[0], n: t.wood[1], R: ['bear', 'horse', 'car', 'train'].includes(q.id) ? t.second[0] : BASE.R, ...(clock ? { W: t.dial, ...(q.id !== 'cuckoo' && parseInt(t.dial.slice(1, 3), 16) < 90 ? { K: '#f0d070' } : {}) } : {}) };
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) { const k = at(i, j) ? C[M[j][i]] : at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1) ? '#2a1a12' : null; if (k) { x.fillStyle = k; x.fillRect(i + 1, j + 1, 1, 1); } }
  kept.set(id, c); if (kept.size > 60) kept.delete(kept.keys().next().value); return c;
}

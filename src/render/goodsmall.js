// Build 774: the pawnshop's things as they stand on the stall: the farm's own size of pixel, a few flat colours, one dark line.
// (The close-up drawings in goodsart.js, shrunk, had pixels a quarter the size of everything round them.)
import { goodOf } from '../goods.js';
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
const PAINT = [['#c8453a', '#8f2a24', '#ec8468'], ['#3b8f57', '#24603a', '#7fc492'], ['#3f78b8', '#27507f', '#8fbce4']], FUR = [['#cf9a4e', '#a06a2c', '#ecc88c'], ['#8c5a3c', '#5f3a26', '#b98a66'], ['#aaa59f', '#7c7772', '#d6d1c8']], HIDE = [['#9c5128', '#5a2d16', '#c07a48'], ['#d2cac0', '#8a5a34', '#f3efe7'], ['#5c534c', '#2f2a26', '#7d726a']];
export const smallMap = id => MAP[id];
const kept = new Map();
export function goodSmall(key) {
  const q = goodOf(key), v = q.look % 3, id = q.id + v; if (kept.has(id)) return kept.get(id); const M = MAP[q.id], w = M[0].length, h = M.length, [c, x] = makeCanvas(w + 2, h + 2), [m, d, l] = (q.id === 'bear' ? FUR : q.id === 'horse' ? HIDE : PAINT)[v], C = { ...BASE, M: m, m: d, L: l, R: ['bear', 'horse', 'car'].includes(q.id) ? PAINT[q.id === 'car' ? (v + 1) % 3 : v][0] : BASE.R }, at = (i, j) => M[j]?.[i] && M[j][i] !== '.';
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) { const k = at(i, j) ? C[M[j][i]] : at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1) ? '#2a1a12' : null; if (k) { x.fillStyle = k; x.fillRect(i + 1, j + 1, 1, 1); } }
  kept.set(id, c); return c;
}

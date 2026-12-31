// Build 821 (Cillian: friends on the road are jittery): how far along the road a friend is, now. Word of them comes about 15 times a second, and
// each word drew them where they had been; between two words they walk on at their own pace, and a word only nudges them. M: what is remembered
// of them ({}), R: their last word { home, k: 0–1, s: how many seconds their road takes }
export function roadK(M, R, now) {
  if (!(R.s > 0)) return R.k; const run = now / 1000 / R.s, off = R.k - run;
  if (M.home !== R.home || M.s !== R.s || Math.abs(off - M.want) > 0.05) { M.home = R.home; M.s = R.s; M.k = R.k; M.want = M.off = off; }   /* set off, or far out: straight there */
  else if (M.k !== R.k) { M.k = R.k; M.want += (off - M.want) * 0.15; }
  M.off += (M.want - M.off) * Math.min(1, Math.max(0, now - (M.at ?? now)) / 600); M.at = now; return Math.max(0, Math.min(1, M.off + run));
}

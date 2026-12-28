// Build 769 (Cillian: lag is disrupting): a friend's own work, shown on their screen at once. The host still does everything;
// this only guesses, by the same rules, what the press will come to: a bed hoed, flattened, watered, sown or picked. The
// stroke is drawn from the press, and the bed changes when it ends. Each farm the host sends is the truth: a guess stands
// over it only until the host's farm shows the same, or a short while passes, and then the host's word is all there is.
import { CONFIG } from './config.js';
import { isTree, isOwnedFarmland } from './world.js';
import { roomFor } from './items.js';
import * as S from './sim.js';

export const GUESS_KEEP = 2500;   // ms past the round trip a guess waits for the host to agree
const at = (s, x, y) => s.world.tiles[y * s.world.w + x];
const plainHands = s => !s.carrying && !s.riding && !s.market?.at && !S.inCave(s);

// what a press here would begin: { type, x, y, dur (0: at once), species }, or null when it is anything but plain field work
export function guessPress(s, item, x, y, hit) {
  if (!plainHands(s) || !S.inReach(s, x, y)) return null;
  const A = S.cropAnchor(s, x, y); if (A) { x = A.x; y = A.y; } const t = at(s, x, y); if (!t) return null;
  const E = CONFIG.energy, can = need => s.energy >= need * S.workMul(s), secs = d => d * S.actionFactor(s);
  if (hit?.kind === 'harvest') { const c = t.crop; if (!c || c.dead || c.growth < 100 || !can(E.harvest)) return null; const got = S.harvestYield(s, { ...t, crop: { ...c } }, x, y); return roomFor(s.inventory, got) >= got.qty ? { type: 'harvest', x, y, dur: 0 } : null; }
  if (hit || !item || t.obj || t.cover || t.belt || t.track || t.kfloor || t.t !== 'grass') return null;
  if (item.kind === 'tool' && item.tool === 'hoe') {
    if (t.crop || !can(E.hoe) || S.moistureOf(t) > CONFIG.soil.soggyAbove) return null;
    if (t.tilled) return { type: 'flatten', x, y, dur: secs(S.hoeSeconds(s)) };
    return t.pipe || t.line || t.cable || isTree(s.world, x, y) || !isOwnedFarmland(s.world, x, y) ? null : { type: 'hoe', x, y, dur: secs(S.hoeSeconds(s)) };
  }
  if (item.kind === 'tool' && item.tool === 'can') return t.tilled && s.can?.water > 0 && can(E.water) ? { type: 'water', x, y, dur: secs(CONFIG.actions.waterSeconds) } : null;
  if (item.kind === 'seed') { const sp = s.species[item.species]; if (!sp || !t.tilled || t.crop || t.part || !can(E.plant) || (S.isTreeSpecies(sp) && !S.treeFits(s, x, y))) return null; return { type: 'plant', x, y, dur: secs(CONFIG.actions.plantSeconds), species: item.species }; }
  return null;
}
// holding the button on goes from bed to bed, but never flattens one
export const guessHold = (s, item, x, y, hit) => { const G = guessPress(s, item, x, y, hit); if (!G || G.type === 'flatten' || (G.type === 'water' && S.moistureOf(S.soilOf(s, at(s, G.x, G.y))) >= CONFIG.soil.idealMax)) return null; return G; };
// the beds as they will be. `wet`: what a poured bed held before, to know the host's farm has the pour
export function applyGuess(s, G) {
  const t = at(s, G.x, G.y); if (!t || t.obj) return;
  if (G.type === 'hoe') { t.tilled = true; t.moisture = t.moisture || 0; }
  else if (G.type === 'flatten') { t.tilled = false; t.fert = null; t.spray = false; }
  else if (G.type === 'water') { G.beds = G.beds || S.canTiles(s, G.x, G.y); const L = G.beds.map(([x, y]) => S.soilOf(s, at(s, x, y))).filter((q, i, a) => q?.tilled && a.indexOf(q) === i); if (G.wet == null) G.wet = S.moistureOf(S.soilOf(s, t)); for (const q of L) S.wetBed(q, Math.min(CONFIG.soil.waterPerPour, 100 - S.moistureOf(q)), s.can?.clean || 0); }
  else if (G.type === 'plant') { if (!t.tilled) return; const tree = S.isTreeSpecies(s.species[G.species]); t.crop = { speciesId: G.species, growth: 0, health: 100, ripeAt: null, dead: false, plantedAt: s.minutes, harvests: 0, v: (G.x * 7 + G.y * 13 + Math.floor(G.min ?? (G.min = s.minutes))) % 4, ...(tree ? { span: S.TREE_SPAN } : {}) }; if (tree) S.linkParts(s, G.x, G.y, S.TREE_SPAN); }
  else if (G.type === 'harvest' && t.crop) S.clearReaped(t, s.species[t.crop.speciesId].genome, false, s, G.x, G.y);
}
// has the host's farm got it too?
export function agreed(s, G) {
  const t = at(s, G.x, G.y); if (!t) return true;
  if (G.type === 'hoe') return !!t.tilled; if (G.type === 'flatten') return !t.tilled; if (G.type === 'plant') return !!t.crop;
  if (G.type === 'harvest') return !(t.crop && t.crop.growth >= 100); return S.moistureOf(S.soilOf(s, t)) > (G.wet ?? 0) + CONFIG.soil.waterPerPour * 0.4;
}
// a farm just came from the host: keep only the guesses it has not got yet, and lay those over it
export const overlay = (s, list, now) => { const left = list.filter(G => now < G.until && !agreed(s, G)); for (const G of left) applyGuess(s, G); return left; };

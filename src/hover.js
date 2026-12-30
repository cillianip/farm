// Build 796 (Cillian: the card tells of what is behind). The tile the hover card is about: what a click would act on, the thing
// lit up, however far it stands up over the tile behind; the tile under the mouse when nothing is lit. None (null) for the barrow and
// the forklift: they stand on a tile that isn't theirs, and their label says it all.
import { tileAt } from './world.js';
export function hoverTile(state, hit, mx, my) {
  if (!hit) return [mx, my]; if (hit.kind === 'barrow' || hit.kind === 'hcart' || hit.kind === 'forklift') return null;
  const whole = b => b && Number.isInteger(b.x) && Number.isInteger(b.y), N = whole(hit.near) ? hit.near : whole(hit) ? { x: hit.x, y: hit.y, w: 1, h: 1 } : null; if (!N) return [mx, my];
  const x = Math.max(N.x, Math.min(N.x + (N.w || 1) - 1, mx)), y = Math.max(N.y, Math.min(N.y + (N.h || 1) - 1, my)); return tileAt(state.world, x, y) ? [x, y] : [mx, my];
}

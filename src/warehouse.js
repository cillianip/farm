// Build 397: the warehouse, where the online shop keeps what it sells (ONLINE.md). A walled floor east of the bay: racks of
// three shelves, a crate on each, and the shop's desk. Built here, first, as the building itself.
import { tileAt, WAREHOUSE, WH_RACKS, WH_DESK, inWarehouse } from './world.js';

export const WH_SHELVES = 3;
export const isRack = o => o?.kind === 'rack';
export const rackCrates = o => (o?.shelves || []).filter(Boolean);
// put the building up: its ground cleared, the floor laid, the racks and the desk in place
export function buildWarehouse(state) {
  const w = state.world; if (w.warehouse) return false; w.warehouse = true;
  for (let y = WAREHOUSE.y0; y <= WAREHOUSE.y1; y++) for (let x = WAREHOUSE.x0; x <= WAREHOUSE.x1; x++) { const t = tileAt(w, x, y); t.crop = null; t.tilled = false; t.obj = null; }
  for (const r of WH_RACKS) tileAt(w, r.x, r.y).obj = { kind: 'rack', shelves: [null, null, null] };
  for (let i = 0; i < WH_DESK.w; i++) tileAt(w, WH_DESK.x + i, WH_DESK.y).obj = { kind: 'whdesk', ...(i ? { part: 1 } : {}) };
  state.lineRev = (state.lineRev || 0) + 1; return true;
}
export const inWarehouseFloor = (state, x, y) => !!state.world.warehouse && inWarehouse(x, y);

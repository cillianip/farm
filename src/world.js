// The map: a forest with a clearing. You start owning 2×2 chunks of 4×4 tiles (8×8) in front of the house; every other
// tile is a tree until the chunk holding it is bought. Trees are not stored: a tile is a tree when it isn't cleared.
import { CONFIG } from './config.js';
import { makeRng } from './rng.js';

export const CHUNK = CONFIG.world.chunk;
export const FARM_ORIGIN = { x: 26, y: 22 };                       // tile of chunk (0,0)'s top-left
export const CHUNK_RANGE = { cxMin: -5, cxMax: 1, cyMin: 0, cyMax: 7 };   // Build 120: new land only left and down (east is the track, the bay and the road to the market; north is the house). Build 613: two rows more to the south, 14 plots, 56 in all
export const START_CHUNKS = ['0,0', '1,0', '0,1', '1,1'];

// Buildings: footprint = the solid tiles. The house sprite is drawn taller than its footprint (roof rises above it);
// its bottom row (the porch and steps) is walkable, so the door tile is in front of the walls.
export const BUILDINGS = {
  house: { x: 25, y: 14, w: 6, h: 3, door: { x: 28, y: 17 } },
  rackHoe: { x: 26, y: 20, w: 1, h: 1 },    // one tool per rack
  rackCan: { x: 27, y: 20, w: 1, h: 1 },
  seedrack: { x: 30, y: 20, w: 1, h: 1 },   // drying rack: produce → seeds
  chest: { x: 31, y: 17, w: 1, h: 1 },      // storage chest beside the porch
  well: { x: 34, y: 16, w: 1, h: 1 },
  sign: { x: 34, y: 26, w: 1, h: 1 },       // delivery signpost
  crate: { x: 34, y: 27, w: 1, h: 1 },      // delivery crate at the end of the track that leaves the clearing
  roadsign: { x: 39, y: 26, w: 1, h: 1 },   // the sign to the market, where the track leaves for it (Build 120 put it back; with a truck parked it stands on a taller post)
  board: { x: 33, y: 29, w: 1, h: 1 },      // the loading bay's board, below the start of the track
};
// The loading bay (Build 73): the gravel beside the start of the track. Delivery crates standing in it are what the truck
// takes; a crate anywhere else is just a box. The porch crate counts wherever it is.
// The bay is the strip of forest directly south of the track (Build 77): never farmland, always cleared ground, so no plot
// can ever hold it. Before the truck comes it is a bare patch of grass by the track; after, gravel.
export const BAY_LEVELS = [{ x0: 34, x1: 39, y0: 29, y1: 31 }, { x0: 34, x1: 39, y0: 29, y1: 31 }, { x0: 34, x1: 39, y0: 29, y1: 31 }, { x0: 34, x1: 42, y0: 29, y1: 32 }];   // Build 235: level 3, with the second truck: out to x 42 and down to its lane
export const bayRect = level => BAY_LEVELS[Math.max(0, Math.min(BAY_LEVELS.length - 1, level || 0))];
export const BAY = BAY_LEVELS[BAY_LEVELS.length - 1];
export const inBay = (x, y, level = BAY_LEVELS.length - 1) => { const b = bayRect(level); return x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1; };
// The truck parks on the end of the track, nose to the forest road; a bigger truck is longer, its tail further down the track
export const TRUCK_LENGTHS = [4, 5, 6];   // Build 109: a tile longer at the nose
export const truckSpot = (level = 0) => { const w = TRUCK_LENGTHS[Math.max(0, Math.min(TRUCK_LENGTHS.length - 1, level || 0))]; return { x: 38, y: 27, w, h: 2 }; };   // Build 186: the tail stays by the bay and a bigger truck reaches further into the cleared road (was nose fixed at x 41)
export const TRUCK_SPOT = truckSpot(0);
// Build 219: the second truck parks in a lane of its own along the bay's far (south) side, so the gravel lies between the two
export const truckSpot2 = (level = 0) => { const w = TRUCK_LENGTHS[Math.max(0, Math.min(TRUCK_LENGTHS.length - 1, level || 0))]; return { x: 38, y: 33, w, h: 2 }; };
// Build 276: up to four trucks. The east side of the track is never farmland, so their lanes are laid out once: lane 1 on the
// track, the bay's gravel, lane 2; then a strip of grass, lane 3, a second pad of gravel, and lane 4. Each truck loads from its pad.
export const LANE_Y = [27, 33, 36, 42];
export const truckSpotB = (b = 0, level = 0) => { const w = TRUCK_LENGTHS[Math.max(0, Math.min(TRUCK_LENGTHS.length - 1, level || 0))]; return { x: 38, y: LANE_Y[b] || 27, w, h: 2 }; };
export const PAD2 = { x0: 34, x1: 42, y0: 38, y1: 41 };   // the second pad, between lanes 3 and 4
export const inPad2 = (x, y) => x >= PAD2.x0 && x <= PAD2.x1 && y >= PAD2.y0 && y <= PAD2.y1;
export const LANE3 = { x0: 34, x1: 43, y0: 35, y1: 41 }, LANE4 = { x0: 34, x1: 43, y0: 42, y1: 44 };   // cut out of the forest when the third (lane 3 and the pad) and the fourth truck (lane 4 and a verge) come
const inRect = (R, x, y) => x >= R.x0 && x <= R.x1 && y >= R.y0 && y <= R.y1;
export const inLane3 = (x, y) => inRect(LANE3, x, y), inLane4 = (x, y) => inRect(LANE4, x, y);
// Build 277: the grocer's van parks in a yard of its own, east of the house yard and north of the track (never farmland):
// a pad of gravel you walk onto from the yard, and the van's lane below it, nose to the east like the trucks.
export const VAN_LENGTHS = [3, 4, 4];
export const vanSpotOf = (level = 0) => ({ x: 39, y: 22, w: VAN_LENGTHS[Math.max(0, Math.min(VAN_LENGTHS.length - 1, level || 0))], h: 2 });
export const VAN_PAD = { x0: 36, x1: 42, y0: 18, y1: 21 }, VAN_YARD = { x0: 36, x1: 43, y0: 17, y1: 24 };
export const inVanPad = (x, y) => inRect(VAN_PAD, x, y), inVanYard = (x, y) => inRect(VAN_YARD, x, y);
export const LANE2 = { x0: 34, x1: 43, y0: 33, y1: 35 };   // its lane (33–34) and a verge below it, so the trees stand back from its wheels
export const inLane2 = (x, y) => x >= LANE2.x0 && x <= LANE2.x1 && y >= LANE2.y0 && y <= LANE2.y1;
// Build 397: the warehouse, the online shop's store, in the forest past the trucks' noses, its west wall to the bay. A walled
// floor you walk and drive into: walls round the edge, two doors in the west wall, each with a dock outside (used once the
// rollers and the crane come: Build 398 keeps the doors plain till then); two rows of racks at the back, three shelves
// each, open floor in front; the shop's desk. Its ground is cleared when it is built
// Build 399: a row smaller: racks at the back, the aisle between them, and along the front the dispatch row, painted bays
// where crates going out are set down. The cold room comes later as a wing on the east side (WH_COLD), through a door in
// the east wall; its ground is cleared when it is built
export const WAREHOUSE = { x0: 45, x1: 54, y0: 29, y1: 34 }, WH_GROUND = { x0: 44, x1: 55, y0: 28, y1: 35 };
export const WH_COLD = { x0: 54, x1: 58, y0: 29, y1: 34 }, WH_COLD_GROUND = { x0: 54, x1: 59, y0: 28, y1: 35 };
export const WH_DOORS = { out: { x: 45, y: 31 }, in: { x: 45, y: 33 } }, WH_DOCKS = { out: { x: 44, y: 31 }, in: { x: 44, y: 33 } };
export const WH_DISPATCH = [47, 48, 49, 50, 51, 52].map(x => ({ x, y: 33 }));
export const inDispatch = (x, y) => y === 33 && x >= 47 && x <= 52;
export const WH_RACKS = [30, 32].flatMap(y => [46, 47, 48, 49, 50, 51].map(x => ({ x, y }))), WH_DESK = { x: 52, y: 30, w: 2 };
export const inWarehouse = (x, y) => inRect(WAREHOUSE, x, y), inWhGround = (x, y) => inRect(WH_GROUND, x, y);
// Build 403: the cold room, a wing on the east wall: its own walls (east, back, front), the warehouse's east wall between
// them with a door in it; three racks along its back wall
export const WH_COLD_DOOR = { x: 54, y: 31 }, WH_COLD_RACKS = [55, 56, 57].map(x => ({ x, y: 30 }));
export const inColdRoom = (x, y) => x > WH_COLD.x0 && x <= WH_COLD.x1 && y >= WH_COLD.y0 && y <= WH_COLD.y1;
export const isColdWall = (x, y) => inColdRoom(x, y) && (x === WH_COLD.x1 || y === WH_COLD.y0 || y === WH_COLD.y1);
export const isWhWall = (x, y, cold = false) => (inWarehouse(x, y) && (x === WAREHOUSE.x0 || x === WAREHOUSE.x1 || y === WAREHOUSE.y0 || y === WAREHOUSE.y1) && !Object.values(WH_DOORS).some(d => d.x === x && d.y === y) && !(cold && x === WH_COLD_DOOR.x && y === WH_COLD_DOOR.y)) || (cold && isColdWall(x, y));   // Build 403: cold, the wing built
export const whDockAt = (x, y) => Object.keys(WH_DOCKS).find(k => WH_DOCKS[k].x === x && WH_DOCKS[k].y === y) || null;
export const BAY_GROUND = { x0: 33, x1: 43, y0: 29, y1: 32 };   // Build 186: x1 43, past the large truck's nose;   // x1 41 (Build 109): the trees stand back from the longer trucks' noses and the sign   // the cleared ground around the bay: a margin so the forest's canopy never hangs over the crates
export const inBayGround = (x, y) => (x >= BAY_GROUND.x0 && x <= BAY_GROUND.x1 && y >= BAY_GROUND.y0 && y <= BAY_GROUND.y1) || (x === BUILDINGS.board.x && y === BUILDINGS.board.y);
export const isTruckTile = (x, y, level = 0) => { const T = truckSpot(level); return x >= T.x && x < T.x + T.w && y >= T.y && y < T.y + T.h; };
export const baySpots = (world, level) => { const b = bayRect(level); let n = 0; for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (!world.tiles[y * world.w + x].track && !isTruckTile(x, y)) n++; return n; };
// Objects you can pick up and put down elsewhere (their live positions are in state.objects).
export const MOVABLE = ['rackHoe', 'rackCan', 'seedrack', 'bench', 'compost'];   // the bench and the compost bin exist only after they are delivered
// The yard: a cleared rectangle holding the house, racks and well (the farm chunks clear their own tiles).
export const YARD = { x0: 24, y0: 14, x1: 35, y1: 21 };
export const MEADOW = { x0: 8, x1: 23, y0: 11, y1: 21 };   // Build 717: the water meadow, west of the house and above the westward plots, forest till it is bought
export const inMeadow = (x, y) => x >= MEADOW.x0 && x <= MEADOW.x1 && y >= MEADOW.y0 && y <= MEADOW.y1;
export const inOakGround = (x, y) => x >= 22 && x <= 23 && y >= 15 && y <= 19;   // Build 720: the old oak's ground (render/decor.js oakTile): it stays when the meadow is cleared, and nothing is built under it   // row 21 joins the yard to the first plots
// The cart track: the dirt road the delivery cart comes up at night, from the crate out into the forest. Two rows: the
// lower row sits under the canopy of the trees below it, so the upper row stays visible. Track tiles are cleared,
// walkable (it is a road) and never tilled. It dead-ends in the trees for now; it is where the outside world arrives.
export const TRACK = [33, 34, 35, 36, 37, 38, 39].flatMap(x => [{ x, y: 27 }, { x, y: 28 }]);
export const isTrack = (x, y) => TRACK.some(t => t.x === x && t.y === y);
export const PLAYER_START = { x: 28.5, y: 19.2 };

export function createWorld() {
  const { w, h } = CONFIG.world;
  const tiles = new Array(w * h);
  const r = makeRng(777);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) tiles[y * w + x] = { t: 'grass', tilled: false, wetUntil: 0, crop: null, obj: null, fert: null, v: r.int(0, 2), jx: r.int(-3, 3), jy: r.int(-2, 2) };
  for (const [name, b] of Object.entries(BUILDINGS)) for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) tiles[y * w + x].t = name;
  for (const t of TRACK) tiles[t.y * w + t.x].track = true;
  return { w, h, tiles, chunks: [...START_CHUNKS] };
}

export const inBounds = (world, x, y) => x >= 0 && y >= 0 && x < world.w && y < world.h;
export const tileAt = (world, x, y) => inBounds(world, x, y) ? world.tiles[y * world.w + x] : null;
export const chunkKey = (cx, cy) => `${cx},${cy}`;
export const chunkOrigin = (cx, cy) => ({ x: FARM_ORIGIN.x + cx * CHUNK, y: FARM_ORIGIN.y + cy * CHUNK });
export function chunkOfTile(x, y) {
  return { cx: Math.floor((x - FARM_ORIGIN.x) / CHUNK), cy: Math.floor((y - FARM_ORIGIN.y) / CHUNK) };
}
export const ownsChunk = (world, cx, cy) => world.chunks.includes(chunkKey(cx, cy));
export function isOwnedFarmland(world, x, y) {
  const t = tileAt(world, x, y);
  if (!t || t.t !== 'grass') return false;
  if (inBayGround(x, y) && x >= BAY.x0) return false;   // the haulier's ground: crates and machines, never beds (Build 794, Cillian: its strip of grass on the left lies in a plot you buy, so that is yours to dig)
  const { cx, cy } = chunkOfTile(x, y);
  return ownsChunk(world, cx, cy);
}
// A tile is clear of trees if it is inside an owned chunk, on the track, or in the yard. The trees stand right at the edge
// of what you own, so a plot to claim starts at the tree line and what you see is what you get.
export function isCleared(world, x, y) {
  if (x >= YARD.x0 && x <= YARD.x1 && y >= YARD.y0 && y <= YARD.y1) return true;
  if (isTrack(x, y)) return true;
  if (world.bay && (inBayGround(x, y) || isTruckTile(x, y, TRUCK_LENGTHS.length - 1))) return true;   // Build 120: the bay is cleared when the truck comes, not before
  if (world.lane2 && inLane2(x, y)) return true;   // Build 219: and the second lane when the second truck comes
  if ((world.lane3 && inLane3(x, y)) || (world.lane4 && inLane4(x, y))) return true;   // Build 276: the third and fourth
  if (world.vanyard && inVanYard(x, y)) return true;   // Build 277: the van's yard, when the kitchen comes
  if (world.warehouse && inWhGround(x, y)) return true;   // Build 397: the warehouse's ground
  if (world.coldroom && inRect(WH_COLD_GROUND, x, y)) return true;   // Build 403: and the cold room's
  if (world.meadow && inMeadow(x, y)) return !inOakGround(x, y);   // Build 717: the water meadow, once bought (720: all but the old oak's ground)
  const { cx, cy } = chunkOfTile(x, y);
  return ownsChunk(world, cx, cy);
}
export const isTree = (world, x, y) => { const t = tileAt(world, x, y); return !!t && t.t === 'grass' && !isCleared(world, x, y); };
// What the camera may show (Build 120): the farm's reach and a margin of forest, never the forest nobody can get to
export function viewBounds(world) {
  let x1 = (world.bay ? BAY_GROUND.x1 : TRACK_END_X) + 4;   // Build 141: a tile more on the right and the top, room for the panels over the corners
  for (const key of world.chunks) { const [cx] = key.split(',').map(Number); x1 = Math.max(x1, FARM_ORIGIN.x + (cx + 1) * CHUNK + 3); }
  if (world.warehouse) x1 = Math.max(x1, (world.coldroom ? WH_COLD_GROUND.x1 : WH_GROUND.x1) + 4);   // Build 397 (403: and the cold room)
  return { x0: Math.max(0, FARM_ORIGIN.x + CHUNK_RANGE.cxMin * CHUNK - 3), y0: Math.max(0, YARD.y0 - 4), x1: Math.min(world.w, x1), y1: Math.min(world.h, FARM_ORIGIN.y + (CHUNK_RANGE.cyMax + 1) * CHUNK + 3) };
}
const TRACK_END_X = 40;
export function chunkInRange(cx, cy) {
  return cx >= CHUNK_RANGE.cxMin && cx <= CHUNK_RANGE.cxMax && cy >= CHUNK_RANGE.cyMin && cy <= CHUNK_RANGE.cyMax;
}
export function buyableChunks(world) {
  const out = [], seen = new Set();
  for (const key of world.chunks) {
    const [cx, cy] = key.split(',').map(Number);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy, k = chunkKey(nx, ny);
      if (seen.has(k) || !chunkInRange(nx, ny) || ownsChunk(world, nx, ny)) continue;
      seen.add(k); out.push({ cx: nx, cy: ny });
    }
  }
  return out;
}
// The house blocks by its drawn walls, not by tiles: from the eave line down to the foundation's bottom edge, the
// width of the walls (sprite px 4–92 of 96). The steps and porch below are open ground.
export const HOUSE_WALLS = (() => { const H = BUILDINGS.house, bottom = H.y + H.h + 1; return { x0: H.x + 4 / 16, x1: H.x + 92 / 16, y0: bottom - 72 / 16, y1: bottom - 16 / 16 }; })();
// Build 435: the cheese cave, rows added below the farm once it is dug (never in the farm's view): rock all round, a stone
// floor `CAVE.rows` high. The first room is `start` wide, its steps up in the back wall; each room dug after it is a timber-
// propped opening (a pillar of rock, a gap in the middle) and `bay` wide. Shelves stand along the back wall
export const FARM_H = CONFIG.world.h;
export const CAVE = { y0: FARM_H, h: 8, floor0: FARM_H + 2, rows: 4, x0: 2, start: 6, bay: 3, stairs: 4, maxBays: 12 };
export const caveRoomX = k => k < 0 ? CAVE.x0 + 1 : CAVE.x0 + 1 + CAVE.start + k * (CAVE.bay + 1) + 1;   // the first floor column of a room (-1: the first)
export const isCaveRow = y => y >= CAVE.y0 && y < CAVE.y0 + CAVE.h;
// Build 452: the ice cream store's inside, in rows of the farm's map below the cave's (entered from the market, not the farm):
// a back wall, the work floor (kitchen floor, on the mains), the counter across with a way through at its right end, the
// customers' side in front of it, and the front wall with the door
export const STORE = { y0: FARM_H + 8, h: 10, x0: 1, x1: 13, floor0: FARM_H + 10, counter: FARM_H + 12, front: FARM_H + 17, door: 7, pass: 11, board: 2 };   // Build 454: smaller, the work floor two rows, the customers' side the most of it
export const isStoreRow = y => y >= STORE.y0 && y < STORE.y0 + STORE.h;
export const isStoreTile = t => t?.t === 'shop' || t?.t === 'shopwall' || t?.t === 'shopdoor';
export const isSolid = (world, x, y) => { const t = tileAt(world, x, y); if (t?.t === 'cave' || t?.t === 'shop' || t?.t === 'shopdoor' || t?.t === 'pondplan') return false;   /* 717: a pegged-out pond is walked on till it is dug */ return !t || (t.t !== 'grass' && t.t !== 'house') || !isCleared(world, x, y) || (!!world.warehouse && isWhWall(x, y, !!world.coldroom)); };   // Build 397: and the warehouse's walls
// Can a point (world tile units, fractional) be stood on?
export const isBlockedAt = (world, px, py) => isSolid(world, Math.floor(px), Math.floor(py)) || (px >= HOUSE_WALLS.x0 && px < HOUSE_WALLS.x1 && py >= HOUSE_WALLS.y0 && py < HOUSE_WALLS.y1);
export const buildingAt = (world, x, y) => { const t = tileAt(world, x, y); return t && (BUILDINGS[t.t] || MOVABLE.includes(t.t)) ? t.t : null; };

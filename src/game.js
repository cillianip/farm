// Browser glue: input, camera, the render loop and the world drawing. Rules live in sim.js.
import { hoverTile } from './hover.js';   // Build 796
import { outNow, titleOf, standPic, isGood, pawnOpen } from './dealer.js';   // Build 763
import { realCanvas } from './render/offer.js';
import { goodSmall } from './render/goodsmall.js';   // Build 774
import { woodSprite, treeKind } from './render/woods.js';   // Build 772
import { pathTile, LAMPS, LAMP_HEADS, lampSprite, drawString, strings, decoIcon } from './render/deco.js';   // Build 791
import { drawEasel, easelIcon, EASEL_W, EASEL_H } from './render/easel.js';   // Build 768
import { CONFIG } from './config.js';
import { cakeBoxIcon } from './render/cakeart.js';   // Build 836
import { festive } from './festive.js';   // Build 622
import * as S from './sim.js';
import { tileAt, isBlockedAt, BUILDINGS, chunkOrigin, CHUNK, buyableChunks, isTree, buildingAt, MOVABLE, chunkOfTile , inBay, TRUCK_SPOT, isTruckTile , isCleared, PLAYER_START, viewBounds, isOwnedFarmland } from './world.js';
import * as RD from './road.js';   // Build 374
import { drawRoad, nightAlpha } from './render/road.js';
import { MEADOW as MEADOW_R } from './world.js';   // Build 722
import { topSprite as fishTop, frySprite as fishFry, fishLook, tubSprite } from './render/fish.js';   // Build 723
import { pondTile, pondPegs, inletSpout, inletNose, inletRipple, drainSprite, drainWeir, fishFeederSprite, feederDrop, waterCol } from './render/pond.js';   // Build 717 (718: water, inlets, the drain)
const RDR = { nightAlpha };
import { drawRace } from './render/race.js';   // Build 479
import { friendPages, pageLine, tipsyScreen } from './prefs.js';   // Build 818
import { roadFalls, roadNow, clumsy } from './tipsy.js'; import { drawFallen } from './render/tumble.js';   // Build 830
import { fx, tipsyLevel, tipsyOf } from './food.js';   // Build 545: tipsy
import { drawPodium, PODIUM_LEN } from './render/podium.js';   // Build 542
import * as RA from './races.js';
import * as CR from './course.js';   // Build 484: the racecourse, a place of its own
import { drawPolice } from './render/police.js';   // Build 375
import * as ST from './station.js';   // Build 376
import { drawStation, drawWaybill } from './render/station.js';
import { CHANGES, SEEN_KEY, changesSince } from './changes.js';   // Build 365
import { saveLocal, loadLocal, clearLocal, serialize, openSave, dropRescue, setAside, adoptAside, activeSlot, setActiveSlot, slotRaw, SLOTS } from './save.js';
import { UI, itemIcon } from './ui.js';
import { Coop, SPOTS, savedLook, GUEST_HANDS } from './coop.js';
import { roadK } from './roadk.js';   // Build 279
import { wear } from './farmer.js';   // Build 350
import * as CZ from './casino.js';
import * as DIAG from './diag.js';
import { plinkoSprite, balloonStandSprite, eggTableSprite, cellarEntranceSprite, cellarWallTile, cellarFloorTile, rugSprite, cellarStairsSprite, barrelSprite, barShelfSprite, barCounterSprite, wheelRailSprite, basketTableSprite, rootsTableSprite, wallLanternSprite, wheelImage, cellarSignSprite, vaultDoorSprite, vaultWallTile, vaultEdgeTile, vaultFloorTile, brassLampSprite, bidBoardSprite, lotTableSprite, bidDeskSprite, pillarSprite, chandelierSprite, bjTableSprite, pachinkoSprite, ballCounterSprite, stoolSprite, exchangeKioskSprite } from './render/cellar.js';
import * as EX from './stocks.js';
import * as HL from './hall.js';
import * as BU from './butcher.js';   // Build 333
import * as FMK from './fishmarket.js';   // Build 729
import { stockBoardSprite } from './render/stockboard.js';   // Build 734
import { fmBackWall, fmShutter, fmBanner, fmTube, fmFloor, fmPallet, fmLaid, fmLaidFish, fmTag, fmStyro, fmCrates, fmBucket, fmBox, fmBell, fmShed, fmConcrete, fmPerson, fmSlate } from './render/fishmarket.js';   // Build 729
import { glassSweep, butcherFrontSprite, butcherFloorTile, butcherWallTile, butcherEdgeTile, butcherCounterSprite, chopBlockSprite, coldDoorSprite, butcherStoolSprite, meatIcon, meatRailSprite, sausageSprite } from './render/butcher.js';
import * as BK from './bank.js';   // Build 222: the Exchange's building
import { exchangeFrontSprite, hallFloorTile, hallWallTile, hallEdgeTile, tradingCounterSprite, traderDeskSprite, bankCounterSprite, treasurySprite, palmSprite, hallBenchSprite, hallRailSprite, armchairSprite, sideTableSprite, slipDeskSprite, caseClockSprite, bondCaseSprite, directorySprite, newsStandSprite, hallDoorSprite } from './render/hall.js';
import { iceTruckSprite, kfloorTile, stoveSprite, dispatchSprite, jarSprite, vanSprite, vanBackSprite, parkedVanSprite, vanArt, vanSlotAt, sugarWorksSprite, bakeryLook, crateLook, kitchenIcon, caskIcon, drinkBottleHeld, aleBottleHeld, BAR_ALE } from './render/kitchen.js';
import { plantIcon, pawnSignSprite, computerDeskSprite, townBoardSprite, stadiumFrontSprite, presentsSprite, snowSplatSprite, raceGateSprite, horseSprite, horseBob, stableSprite, plantSprite, twinSprite, bigTankSprite, trophySprite, xmasTreeSprite, santaHatSprite, henHatOverlay, henPartyOverlay, cowAntlersOverlay, horseBowOverlay, xmasOverlay, birdCrateSprite, eggLook, cowSprite, barnSprite, bigBarnSprite, solarSprite, batterySprite, cableSprite, desalSprite, cisternSprite, fenceSprite, fenceGateSprite, birdCrateIcon, feederSprite, weedSprite, henSprite, foxSignSprite, birdKey, roosterSprite, chickSprite, coopSprite, eggSprite, EMOTES, emoteIcon, playerRest, emoteBubble, waterTowerSprite, powerStationSprite, fuelTankSprite, pusherSprite, coverRailSprite, regrowIcon, bottleIcon, bottleHeldSprite, fertIcon, towerSprite, yourStallBackSprite, yourStallFrontSprite, bigFountainSprite, decorSprite, bigOakSprite, butterflySprite, stallBackSprite, longBenchSprite, coverSprite, frostSprite, keyCapSprite, grassTile, soilTile, treeSprite, seasonal, houseSprite, sprinklerSprite, witheredSprite, playerSprite, farmerSprite, setPlayerLook, playerLook, PLAYER_H, rackSprite, wellSprite, birdSprite, splatSprite, toolOverlay, crateSprite, trackTile, seedRackSprite, signSprite, heldOverlay, cursorSprite, groundPatch, playerBob, benchSprite, parcelSprite, chestSprite, soilEdge, seedIcon, cartSprite, compostSprite, fertOverlay, spraySprite, pipeSprite, pumpSprite, lineSprite, buriedSprite, beltSprite, generatorSprite, pickerSprite, hopperSprite, stallSprite, roadSignSprite, villagerSprite, dryerSprite, cobbleTile, fountainSprite, tentBackSprite, tentFrontSprite, seatSprite, splitterSprite, gateSprite, filterSprite, truckSprite, bayTile, boardSprite, parkedTruckSprite, truckFrontSprite, TRUCK_BOX, truckArt, planterSprite, barrowSprite, barrowViewSprite, BARROW_W, BARROW_H, forkliftSprite, forkliftMastSprite, footShadow } from './render/sprites.js';
import { hcartSprite, cartTack, barrowTip, cropBit, tipTilt, TIP, TIP_STEP } from './render/cart.js';   // Build 805
import { drawHud, hotbarRects, itemSprite, miniIcon } from './render/hud.js';
import { drawTitleScene } from './render/title.js';
import { drawIntro, drawDeed, INTRO_LEN } from './render/intro.js';
import { grassPatch, decorAt, oakTile, OAK } from './render/decor.js';
import { itemName, itemKey } from './items.js';
import { cropSprite, produceSprite, driedSprite, colours as cropColours, OFF as CROP_OFF } from './render/crops.js';
import { whFloorTile, whWallShadow, whWallTop, whBackWall, whFrontWall, whSign, whDoorSign, whArrow, whDockTile, whRackSprite, whDeskSprite, whDispatchTile, whFrontWord, whExtinguisher, soldTagSprite, whColdFloor, whColdTop, whColdBack, whColdFront, whStripCurtain, WH_IN, WH_OUT , whRollerTile, whHookCrate, drawCrane } from './render/warehouse.js';   // Build 397
import { caveProp, caveRockField, caveFloorTile, caveRockTile, caveWallFace, caveLintel, cavePost, caveStairsSprite, caveLantern, caveDigSprite, cshelfSprite, wheelIcon, caveSiteSprite, hatchSprite } from './render/cave.js';   // Build 435
import { CAVE, FARM_H, STORE } from './world.js';
import { WAREHOUSE, WH_DOORS, WH_RACKS, WH_DESK, inWarehouse, isWhWall, whDockAt, inDispatch, WH_COLD, WH_COLD_DOOR, inColdRoom, isColdWall } from './world.js';
import { drawText, textWidth } from './render/font.js';
const CLUMSY = new Set(['hoe', 'water', 'plant', 'pull', 'clear', 'flatten', 'wither', 'drain', 'tend']);   // Build 830: what drunk hands get wrong
const EMOTE_BY = Object.fromEntries(EMOTES.map(e => [e.id, e]));   // Build 310
const WHEEL_RINGS = [EMOTES.filter(e => !e.body), EMOTES.filter(e => e.body && !e.hidden)], WHEEL_R = [22, 44];   // Build 319: the wheel's rings and their radii, in art pixels
import { formatMoney, birdValue, salePrice } from './economy.js';
import { fertLook } from './fertiliser.js';
import { catalogueFlag, markCatalogueSeen, kitchenFlag, markKitchenSeen } from './catalog.js';
import * as M from './market.js';
import { MARKET } from './market.js';
import { cafeChairBacks, cafeTableFront, parasolTop, iceSignSprite, coneSprite, iceStoreFrontSprite, iceStorePlotSprite, shopFloorTile, shopWallTop, shopBackWall, shopFrontWall, iceCounterSprite, iceBoardSprite } from './render/icestore.js';   // Build 452
// What each timed action sounds like, and how often the sound strikes again while the animation runs (seconds of action time).
const ACTION_SOUND = { tip: 'pickup', tend: 'pull', sip: 'drink', hoe: 'dig', drain: 'drain', clear: 'dig', wither: 'wither', pull: 'pull', flatten: 'flatten', fill: 'fill', plant: 'plant', drop: 'drop', dry: 'rackPlace', compost: 'drop', eat: 'eat', drink: 'drink', water: 'water' };
const ACTION_PERIOD = { tend: 0.3, hoe: 0.3, drain: 0.3, clear: 0.3, wither: 0.3, pull: 0.35, flatten: 0.35, eat: 0.42, fill: 0.75 };
import { Sound } from './audio.js';

const T = CONFIG.tile * CONFIG.scale;   // CSS pixels per tile
const DOOR_CLEAR = 1.6;   // Build 748: tiles of view past a room's bottom wall, so a door in it sits above the hotbar

// Draw a sprite, mirrored left-to-right when `flip` (the forklift facing left)
function drawFacing(ctx, img, x, y, w, h, flip) { if (!flip) return ctx.drawImage(img, x, y, w, h); ctx.save(); ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, w, h); ctx.restore(); }
const FLY_SECS = 0.65;
const barrowHere = s => !!s.barrow && !s.barrow.going && (s.barrow.at === 'market') === !!s.market?.at;   // Build 752: going: on the road with someone
const forkHere = s => !!s.forklift && (s.forklift.at === 'market') === !!s.market?.at;   // Build 474: the forklift goes to the market with you too, and can be left there   // Build 331: the barrow goes to the market with you, and can be left there
// Build 405: a farmer's action as a guest sees it: it arrives some fifteen times a second; between packets it runs on at
// its own pace (to its end, never past), so the bar and the swing go smoothly rather than in steps
const midCols = new WeakMap(), midColour = c => { let v = midCols.get(c); if (!v) { const D = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let best = -1; v = [200, 150, 60]; for (let i = 0; i < D.length; i += 4) { if (D[i + 3] < 200) continue; const hi = Math.max(D[i], D[i + 1], D[i + 2]), k = hi + (hi - Math.min(D[i], D[i + 1], D[i + 2])) - (i / 4 < D.length / 12 ? 200 : 0); if (k > best) { best = k; v = [D[i], D[i + 1], D[i + 2]]; } } midCols.set(c, v); } return v; };   // Build 805: a crop's own colour, off its picture (its leaves, at the top, aside)
const liveAct = a => a && a.at != null ? { ...a, t: Math.min(a.dur, a.t + (performance.now() - a.at) / 1000) } : a;
const FORK = { lift: 0.4, rise: 0.4, load: 0.85 };   // Build 98: seconds the forks take to lift a crate, to rise to the truck's bed, and the whole load
// Build 92: where a pushed barrow stands, so its handle ends sit in the player's hands (in world pixels from the player's
// position: the player sprite's feet are 3 below it, the hands 6 above it to the side, 4 above it facing up or down).
// b.dx/b.dy: the sprite's top-left in tiles; b.x/b.y: the tile it is clicked and found by.
export function placeBarrow(b, p) {
  const face = b.face = p.dir, side = face === 'left' || face === 'right', w = BARROW_W[side ? 'side' : face] / 16, h = BARROW_H[side ? 'side' : face] / 16;
  b.dx = face === 'right' ? p.x + 7 / 16 : face === 'left' ? p.x - 7 / 16 - w : p.x - 0.5;
  b.dy = side ? p.y + 3 / 16 - h : face === 'down' ? p.y - 4 / 16 : p.y - 4 / 16 - (h - 1 / 16);
  b.x = b.dx + w / 2 - 0.5; b.y = b.dy + h - 1;
}   // how long a crate takes to fly onto the truck

// Build 270: the farmer, green about the face and hands when queasy (the skin's two colours swapped; made once per frame of the sprite)
// Build 274: a crate drawn into a crate-sized box: a bigger one stands as much taller or wider, on the same ground, centred
// a crate's label colours: its three biggest piles (Build 421: shared by the racks and the crane)
const crateColsOf = (s, c) => { const by = {}, col = {}; for (const it of c?.items || []) { const k = it.product === 'milk' ? 'milk' : it.product?.startsWith?.('m:') ? 'meat' : it.species || it.name; by[k] = (by[k] || 0) + (it.qty || 1); col.milk = '#f6f4ee'; col.meat = '#c8554a'; if (it.colours?.[0]) { const [h, sa, l] = it.colours[0]; col[k] = `hsl(${h}, ${Math.round(sa * 100)}%, ${Math.round(l * 100)}%)`; } } return Object.keys(by).sort((a, b) => by[b] - by[a]).slice(0, 3).map(k => col[k] || (s.species[k]?.genome ? cropColours(s.species[k].genome).main : '#b08a5a')); };   // Build 401: food in its own colours
// Build 658: a cask in a crate's slot on the forks, its barrel the width of a crate (Cillian: on the lifting part, like the crates)
const caskAt = (ctx, c, x, y) => { const u = CONFIG.scale; ctx.drawImage(caskIcon(S.caskFull(c) ? c.colours : null, !S.caskFull(c)), Math.round(x - 0.5 * u), Math.round(y - 1.5 * u), 10 * u, 10 * u); };
const crateAt = (ctx, img, x, y, w, h) => { const W = w * img.width / 20, H = h * img.height / 16;   /* Build 513: the small crate is 20×16 */ ctx.drawImage(img, Math.round(x - (W - w) / 2), Math.round(y + h - H), Math.round(W), Math.round(H)); };
const QUEASY = new WeakMap(), SICK = [[[241, 199, 161], [204, 214, 150]], [[217, 167, 132], [168, 180, 116]]], queasySprite = img => { let c = QUEASY.get(img); if (c) return c; c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) for (const [f, t] of SICK) if (a[i] === f[0] && a[i + 1] === f[1] && a[i + 2] === f[2]) { a[i] = t[0]; a[i + 1] = t[1]; a[i + 2] = t[2]; } g.putImageData(d, 0, 0); QUEASY.set(img, c); return c; };
const STOCK_ARROW = ['ooooooooooo', 'ohhhhhhhyso', '.oyyyyyyso.', '..oyyyyso..', '...oyyso...', '....oyo....', '.....o.....'];   /* Build 735 */
// Build 808 (Cillian: the cave underground says the market): the name held in the dark behind every door, and the line under
// it. A door with no name here shows none; a test looks for one for every door in the game
export const DOOR_NAMES = { caveDown: ['THE AGEING CAVE', 'COOL AND STILL'], caveUp: ['THE FARM'], courseIn: ['THE RACES'], courseOut: ['THE MARKET'], terraceUp: ['THE STAND', 'SIT BY A ROW: E'], terraceDown: ['THE CONCOURSE'], paddockOut: ['THE START', 'THE WALK TO THE GATE'], paddockIn: ['THE CONCOURSE'],
  butcherIn: ["THE BUTCHER'S"], butcherOut: ['THE MARKET'], fishIn: ['THE FISH MARKET'], fishOut: ['THE MARKET'], storeIn: ['ICE CREAM'], storeOut: ['THE MARKET'], hallIn: ['THE EXCHANGE', 'SHARES · THE BANK · THE TREASURY'], hallOut: ['THE MARKET'], down: ['THE ROOT CELLAR', 'OPEN ALL HOURS'], up: ['THE MARKET'], vaultIn: ['THE VAULT', 'HIGH STAKES'], vaultOut: ['THE ROOT CELLAR'] };
export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.keys = new Set(); this.pageQ = [];
    this.mouse = { x: 0, y: 0, tx: -1, ty: -1, inside: false }; this.cropArrows = [];
    this.selected = 0;
    this.floats = [];
    this.flying = [];
    this.fullSince = new Map();   // belt tile -> game minute it filled up; full for two steps means jammed   // crates in the air between your hands (or the forks) and the truck bed: {idx, x0, y0, t}
    this.landMode = false;
    this.pondMode = false; this.pondMarks = new Set();   // Build 717: Pond plan, the tiles marked to dig
    this.cam = { x: 0, y: 0 };
    this.walkT = 0; this.moving = false; this.prints = []; this.lastFrame = 0; this.leftFoot = false;
    this.lastSave = performance.now();
    this.state = this.boot();
    this.sound = new Sound();
    this.ui = new UI(this);
    this.coop = new Coop(this);   // Build 279: co-op on the same Wi-Fi
    setPlayerLook(savedLook());   // Build 283: your farmer's look
    this.resize();
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('focusout', () => setTimeout(() => { if (!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) window.scrollTo(0, 0); }, 60));   // Build 758: an iPad's keyboard pushes the page up; put it back when it goes
    this.bindInput();
    if (this.title) this.ui.showTitle(); else if (this.offlineReport) this.ui.toast(this.offlineReport);
    this.last = performance.now();
    requestAnimationFrame(t => this.frame(t));
  }
  resize() {
    const edge = CONFIG.screenEdge;
    this.vw = window.innerWidth - edge * 2; this.vh = window.innerHeight - edge * 2;
    const dpr = CONFIG.render === 'fast' ? 1 : (window.devicePixelRatio || 1);
    this.canvas.style.width = this.vw + 'px'; this.canvas.style.height = this.vh + 'px';
    this.canvas.width = Math.round(this.vw * dpr); this.canvas.height = Math.round(this.vh * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); this.ctx.imageSmoothingEnabled = false;
    const g = document.getElementById('game'); g.style.width = this.vw + 'px'; g.style.height = this.vh + 'px'; g.style.marginTop = edge + 'px';
  }
  boot() {
    if (new URLSearchParams(location.search).has('demo')) { this.demo = true; this.offlineReport = 'Test kit: the barrow and three chest sizes beside you, the forklift and full crates in the bay, the basket in your pockets. Open the truck to try each size.'; return S.makeModelFarm(); }
    adoptAside(); if (!slotRaw(activeSlot())) { const other = [...Array(SLOTS).keys()].find(i => slotRaw(i)); if (other !== undefined) setActiveSlot(other); }   // Build 313: two slots
    const r = loadLocal();
    // Build 117: every visit opens on the title screen, the farm drawn behind it; nothing runs or saves until you choose
    if (r?.state) { this.savedFrom = r.from;   // Build 365: the build this farm was last saved in, for what's new
      if (r.hours > 0.1) this.offlineReport = `Welcome back: ${r.hours.toFixed(1)} game hours passed while you were away.`;
      this.title = { hasSave: true }; return r.state;
    }
    if (r?.rescued) this.offlineReport = 'This version could not open your farm, so a new one has started. Your old farm is kept safe: Settings → Save.';
    this.title = { hasSave: false }; return S.createState();
  }
  // A chest's label (Build 106), the player's own, on the chest itself: the name on a paper label stuck across the lid's
  // front, and the item in a frame on the body below it, the way an item frame hangs on a chest in Minecraft. Drawn at
  // half-pixel detail like the E marker, so the item keeps all 16 px. sx: the tile's left on screen, top: the chest's top.
  drawSign(chest, sx, top) {
    const L = S.chestLabel(chest); if (!L) return;
    const ctx = this.ctx, u = CONFIG.scale, h = u / 2, img = L.item && itemSprite(L.item, this.state.species);
    if (img) {   // a small paper tag on the body below the latch, the item on it at half size: 5 world px
      const mini = miniIcon(img), fx = sx + 5.5 * u, fy = top + 8 * u, S5 = 5 * u;
      ctx.fillStyle = '#4a2f16'; ctx.fillRect(fx, fy, S5, S5);
      ctx.fillStyle = '#f5e6c3'; ctx.fillRect(fx + h, fy + h, S5 - 2 * h, S5 - 2 * h);
      ctx.drawImage(mini, fx + h, fy + h, 4 * u, 4 * u);
    }
    const text = L.text || ''; if (!text) return;
    const W = textWidth(text, 1) + 4, H = 9, x0 = Math.round(sx / h + 16 - W / 2) * h, y0 = top + h;   // the label: one line across the lid
    ctx.fillStyle = '#4a2f16'; ctx.fillRect(x0, y0, W * h, H * h);
    ctx.fillStyle = '#f5e6c3'; ctx.fillRect(x0 + h, y0 + h, (W - 2) * h, (H - 2) * h);
    ctx.fillStyle = '#e0cda2'; ctx.fillRect(x0 + h, y0 + (H - 2) * h, (W - 2) * h, h);
    drawText(ctx, text, x0 + 2 * h, y0 + 2 * h, '#3b2314', h, null);
  }
  // the title screen's choices (Build 117)
  continueFarm() { this.title = null; this.ui.hideTitle(); this.last = performance.now(); if (this.offlineReport) { this.ui.toast(this.offlineReport); this.offlineReport = null; } }
  // Build 313: play the farm in a slot (the title and the co-op lobby): load it, with the time it was away
  playSlot(i) {
    const r = loadLocal(Date.now(), i); if (!r?.state) { this.ui.toast(r?.rescued ? `That farm could not be opened: ${r.rescued}` : 'That slot is empty'); return false; }
    this.save(); setActiveSlot(i); this.state = r.state; this.offlineReport = r.hours > 0.1 ? `Welcome back: ${r.hours.toFixed(1)} game hours passed while you were away.` : null; this.title = { hasSave: true }; this.ui.refresh(); return true;
  }
  startNewFarm(name, slot = activeSlot()) {
    if (slotRaw(slot)) setAside('replaced', slot); setActiveSlot(slot); clearLocal(slot);   // Build 313: in the slot chosen; a farm there was warned about first
    this.state = S.createState(); this.state.player.name = name;
    this.title = null; this.ui.hideTitle(); this.save(); this.ui.refresh(); this.last = performance.now();
    this.startArrival();
  }
  // Build 123/125: the arrival. Four drawn shots (render/intro.js: inside the bus, the road, the stop, the forest walk), then
  // the farm itself: you come in along the market road at the end of the track, stop to get your breath, read the deed
  // while the captions tell of the raffle, and walk up to the house as the view goes on ahead. Time stands still;
  // Skip, Esc, Space or Enter jumps to the end.
  startArrival() {
    this.intro = { t: 0, cap: '', seed: Math.random() }; this.arrive = null;   // Build 587: the seed picks the opening's small chances
    const p = this.state.player, o = this.arrivalOffset(); p.x = 42.6 + o; p.y = 27.6; p.dir = 'left';
    this.ui.showSkip(() => this.skipCut('arrival', () => this.endArrival()));   // Build 387: in co-op, a vote
  }
  // Build 288: a co-op friend joining a game already going: no bus and no raffle, just the walk up the track to the house,
  // with whose farm it is. Skip, Esc, Space or Enter ends it.
  startJoin(host) {
    this.intro = null; const p = this.state.player, o = this.arrivalOffset(); p.x = 42.6 + o; p.y = 27.6; p.dir = 'left'; p.sit = null;
    this.arrive = { stage: 'join', t: 0, all: 0, stepT: 0, seg: 0, path: [[33.6, 27.6], [31.5, 27.6], [30.5, 25.2], [30.5, 21.2]], host, cap: '' };
    this.ui.showSkip(() => this.endArrival());
  }
  crewLooks() { const C = this.coop; if (!C || !(C.role === 'host' ? C.guests.length : C.visiting)) return []; const me = C.role === 'host' ? 0 : C.slot; return C.roster().filter(P => P.slot !== me).map(P => P.look ?? 0).slice(0, 3); }   // Build 341: the friends starting the farm with you, for the intro
  arrivalOffset() { return this.coop?.visiting ? this.coop.slot * 0.9 : 0; }   // Build 281: friends arriving together walk in a line, not on top of each other
  updateArrival(dt) {
    if (this.intro) { this.intro.t += dt; if (this.intro.t >= INTRO_LEN) { this.intro = null; this.arrive = { stage: 'walk', t: 0, all: 0, stepT: 0, path: [[33.6, 27.6], [31.5, 27.6], [30.5, 25.2], [30.5, 21.2], [28.5, 19.6]], seg: 0 }; this.ui.caption(''); } return; }
    const A = this.arrive, p = this.state.player, name = p.name || 'farmer'; A.t += dt; A.all += dt;
    const AO = this.arrivalOffset(), walkTo = (tx, ty, sp) => { tx += AO; const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), st = sp * dt; if (d <= st) { p.x = tx; p.y = ty; return true; } p.x += dx / d * st; p.y += dy / d * st; p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); this.moving = true; this.walkT += dt; A.stepT -= dt; if (A.stepT <= 0) { A.stepT = 0.34; this.sound.play('step'); } return false; };
    this.moving = false;
    if (A.stage === 'walk') { if (walkTo(37.6, 27.6, 1.9)) { A.stage = 'breath'; A.t = 0; p.dir = 'up'; } }
    else if (A.stage === 'breath') { if (A.t > 1.8) { A.stage = 'deed'; A.t = 0; } }
    else if (A.stage === 'deed') {
      const line = A.t < 2.6 ? 'You never meant to win the raffle.' : A.t < 5.4 ? 'One ticket, bought for a cake stall\'s sake. The prize nobody else wanted.' : 'And yet the deed says it is yours: a house, a well, and a lot of weeds.';
      if (line !== A.cap) { A.cap = line; this.ui.caption(line); }
      if (A.t > 8.4) { A.stage = 'pan'; A.t = 0; A.cap = ''; this.ui.caption(''); A.cam0 = { x: this.cam.x, y: this.cam.y }; }
    } else if (A.stage === 'join') {
      const line = A.t < 3.2 ? `You walk up the track to ${A.host}'s farm.` : 'Your own hoe and watering can are in your pockets.';
      if (line !== A.cap) { A.cap = line; this.ui.caption(line); }
      if (A.seg < A.path.length && walkTo(A.path[A.seg][0], A.path[A.seg][1], 2.8)) A.seg++;
      if (A.seg >= A.path.length) { this.moving = false; p.dir = 'down'; if (A.done == null) A.done = A.t; if (A.t - A.done > 1.2) this.endArrival(); }
    } else if (A.stage === 'pan') {
      if (A.seg < A.path.length && walkTo(A.path[A.seg][0], A.path[A.seg][1], 2.4)) A.seg++;
      if (A.seg >= A.path.length) { this.moving = false; p.dir = A.t > 6 ? 'down' : 'up'; }
      if (A.t > 3 && !A.welcomed) { A.welcomed = true; this.ui.caption(`Welcome home, ${name}.`); }
      if (A.t > 7.2) this.endArrival();
    }
  }
  // Build 243: the kitchen goes up. Time stands still; the view goes to the spot, the tiles go down one by one, then the
  // dispatch crate and the sign, with a line or two of caption. Skip, Esc, Space or Enter ends it.
  startKitchenCut(K) {
    if (!K?.placed) { this.ui.toast('No free ground near the house: the kitchen came to your pockets and the porch chest. Lay the floor where you like.'); return; }
    const C = this.coop, G = this.guest; if (C?.role === 'host') for (const q of C.ctxs) q.link.send({ t: 'kcut', K, ...(q === G ? {} : { line: pageLine('kitchen', G ? G.name : this.state.player.name || 'The host') }) });   // Build 818: on the screen of whoever bought it
    if (G) { setTimeout(() => this.friendPage(pageLine('kitchen', G.name), () => this.playKitchenCut(K)), 0); return; }   /* once their hands are out: on this screen, not their copy */
    this.playKitchenCut(K);
  }
  playKitchenCut(K) {
    const w = this.state.world; this.kcut = { t: 0, K, hidden: new Set(K.tiles), objs: new Set([K.crate.y * w.w + K.crate.x, K.sign.y * w.w + K.sign.x]), cam0: { x: this.cam.x, y: this.cam.y }, cap: '' };
    this.ui.showSkip(() => this.endKitchenCut());
  }
  updateKitchenCut(dt) {
    const C = this.kcut, K = C.K, w = this.state.world; C.t += dt;
    const lay = 1.4, step = 0.2, laid = Math.max(0, Math.floor((C.t - lay) / step) + 1), order = K.tiles;
    for (let i = 0; i < Math.min(laid, order.length); i++) if (C.hidden.delete(order[i])) this.sound.play('post');
    const after = lay + order.length * step;
    if (C.t > after + 0.3 && C.objs.delete(K.crate.y * w.w + K.crate.x)) this.sound.play('drop');
    if (C.t > after + 0.8 && C.objs.delete(K.sign.y * w.w + K.sign.x)) this.sound.play('stake');
    const cap = C.t < after ? 'The builders came up the track with a cart of quarry tiles.' : C.t < after + 3.2 ? 'Your kitchen: the floor, a crate for your food, the Kitchen supplies sign, and the grocer\'s van in its yard by the track.' : 'They left a stove and a box of jars with you. Lay power line under the floor, set the stove on it, and cook.';
    if (cap !== C.cap) { C.cap = cap; this.ui.caption(cap); }
    if (C.t > after + 7) this.endKitchenCut();
  }
  endKitchenCut() { if (!this.kcut) return; this.kcut = null; this.ui.caption(''); this.ui.hideSkip(); this.save(); this.last = performance.now(); if (!this.coop?.visiting) this.cardCheck(); }
  // Build 259: something new to make: its card, once, when nothing else is open
  // Build 365: once after an update, on each player's own screen: the short lines of every update since they last saw it.
  // A new player (no farm here before, nothing seen) starts from now and is shown nothing.
  newsCheck() {
    if (this.demo || this.title || this.ui.openPanel || this.sleeping || this.kcut || this.trip || this.state.market?.at) return;
    let seen = null; try { seen = localStorage.getItem(SEEN_KEY); } catch {} seen = seen == null ? this.savedFrom ?? null : +seen;
    try { localStorage.setItem(SEEN_KEY, String(CONFIG.build)); } catch {}
    if (seen == null || !(seen < CONFIG.build)) return; const list = changesSince(seen); if (list.length) this.ui.openNews(list);
  }
  cardCheck() { { const s = this.state, G = s.guides || {}, due = [['shopopen', S.shopOpen(s), 'shop'], ['webstage', (s.shop?.web?.stage || 0) >= 1 || !!s.shop?.web?.build, 'website'], ['adsopen', S.adsOpen(s), 'adverts'], ['whcrane', !!s.warehouseKit?.crane, 'warehouse'], ['caveopen', !!s.cave?.open, 'cheese']].find(([, on, c]) => on && !G['how-' + c]); if (due && (!this.ui.openPanel || this.buyerOf(due[2]))) { s.guides = G; G['how-' + due[2]] = true; this.newPage(due[2], due[2], due[2] === 'cheese' ? 'hand' : 'machine', true, { shop: 'the online shop', website: 'the shop\'s website', adverts: 'adverts for the shop', warehouse: 'the warehouse crane', cheese: 'the ageing cave' }[due[2]]); } }   // Build 422 (424: each of the shop's cards once, as its part opens)
 const s = this.state, N = !this.demo && !this.title && S.newCard(s); if (!N || !(this.pageFree() || this.buyerOf(N.id))) return; S.cardSeen(s, N.id); this.newPage(N.id, N.card[0], N.card[1], N.id, N.name); this.save(); }
  // Build 818 (Cillian: a friend buys something and it pops up on your screen). A page about something new goes to whoever bought
  // it, on their screen; the others get a line, or the page too if they ticked it in Settings. What sales opened is the host's
  pageFree() { return !this.ui.openPanel && !this.sleeping && !this.kcut && !this.trip && !this.title && !this.state.market?.at; }
  buyerOf(id) { const by = this.state.openBy?.[id]; return by && this.coop?.role === 'host' ? this.coop.ctxs.find(q => q.name === by) || null : null; }
  // Build 836: a cake collected without you, or missed: said on every screen, a guest's too
  cakeSays() { const s = this.state; { const N = s.cakes?.news; if (N && this.cakeNews != null && N.n > this.cakeNews) { if (N.kind === 'sold') { this.ui.toast(`${N.who} collected the cake and paid ${formatMoney(N.pay)}.`); this.sound.play('coins'); } else this.ui.toast(`${N.who} came for a cake and there was none. ${N.people} fewer people know your farm.`, 'warn'); } this.cakeNews = N?.n || 0; } }
  openPage(card, mode, fresh) { if (card === 'truck') this.ui.openTruckGuide(); else { this.ui.openHowTo(card, mode, fresh); this.sound.play('win'); } }
  newPage(id, card, mode, fresh, name = '') {
    const s = this.state, C = this.coop, G = this.buyerOf(id), line = pageLine(id, G ? G.name : s.openBy?.[id] != null ? s.player.name || 'The host' : null, name), own = () => this.openPage(card, mode, fresh);
    if (C?.role === 'host') for (const q of C.ctxs) q.link.send({ t: 'page', card, mode, fresh, ...(q === G ? {} : { line }) });
    if (G) this.friendPage(line, own); else this.pageQ.push(own);
  }
  friendPage(line, fn) { if (friendPages()) this.pageQ.push(fn); else if (line) this.ui.toast(line); }
  pageTick() { if (this.pageQ.length && this.pageFree()) this.pageQ.shift()(); }
  endArrival(all = false) {
    if (!this.intro && !this.arrive && !this.cut) return; const shared = this.arrive?.stage !== 'join';
    const p = this.state.player, [ox, oy] = this.coop?.visiting ? SPOTS[this.coop.slot % SPOTS.length] : [0, 0]; p.x = PLAYER_START.x + ox; p.y = PLAYER_START.y + oy; p.dir = 'down';
    this.intro = null; this.arrive = null; this.cut = null; this.moving = false; this.ui.caption(''); this.ui.hideSkip(); this.save(); this.last = performance.now(); if (shared && !all) this.cutDone('arrival');
    this.ui.toast('WASD walks · click uses what you hold · E opens what you stand by · hold T to emote · Esc for settings. Seeds: the market, down the track by the MARKET sign.');
  }

  // Build 787: a walk to or from the market not finished when you go to the title is off: you and what you push stay where you set off, and the next farm opened doesn't go on with it
  dropTrip() { const s = this.state; if (this.trip && !this.trip.moved) for (const v of [s.barrow, s.forklift]) if (v) delete v.going; if (s.hcart) delete s.hcart.going; this.trip = null; this.travelling = false; }
  toTitle() { if (!this.coop?.visiting) this.dropTrip(); this.action = null; this.press = null; this.save(); this.ui.closePanel(); this.title = { hasSave: true }; this.ui.showTitle(); }
  save() { if (this.demo || this.title || this.coop?.visiting) return; if (this.guest) { this.saveAfter = true; return; } saveLocal(this.state); this.lastSave = performance.now(); }   // Build 291: not while a guest's things are swapped in: once they are back
  exportSave() { return serialize(this.state); }
  importSave(text, slot = activeSlot()) { const { state } = openSave(text); if (slotRaw(slot)) setAside('replaced', slot); if (slot !== activeSlot()) { this.save(); setActiveSlot(slot); } this.state = state; if (!this.demo) saveLocal(state); if (this.title) { this.title.hasSave = true; this.ui.showTitle(); } this.ui.refresh(); }   // upgraded like a stored save (Build 313: into a slot; what was there goes to the backup)
  retryRescue(text) { this.importSave(text); dropRescue(); }
  newGame() { clearLocal(); this.state = S.createState(); this.save(); this.ui.closePanel(); this.ui.refresh(); this.ui.toast('A fresh farm.'); }
  earned(amount) { if (amount > 0) { this.addFloat(`+${formatMoney(amount)}`, this.state.player.x, this.state.player.y - 1.2, '#f6c453'); this.sound.play('coin'); this.coinFly(this.state.player.x, this.state.player.y - 1, amount); } }
  // Build 693: a few coins arc from where the money came up into the money panel, which bumps as they land (one flight at a time)
  coinFly(x, y, amount) { const now = performance.now(); if (now - (this.coinAt || 0) < 2500) return; this.coinAt = now; (this.coins || (this.coins = [])).push({ x, y, at: now, n: amount >= 1000 ? 5 : 3 }); }
  onPurchase(kind = 'buy') { this.ui.updateHud(); this.sound.play(kind); }

  // ---------- input ----------
  // Only movement for now (WASD / arrows). Everything else comes back one step at a time.
  bindInput() {
    const c = this.canvas;
    window.addEventListener('keydown', e => {
      const k = e.key.toLowerCase(); this.sound.unlock(); this.shiftHeld = e.shiftKey;
      if (this.coopShow && !this.ui.openPanel) this.coopShow = null;   // Build 449: a coop's ground, shown from its panel, goes at any key
      if (this.title && !this.ui.openPanel) return;   // the title screen takes no farm keys
      if (this.kcut) { if (['escape', ' ', 'enter'].includes(k)) { e.preventDefault(); this.endKitchenCut(); } return; }   // Build 243
      if (this.trainCut) { if ([' ', 'enter', 'escape'].includes(k)) { e.preventDefault(); this.trainCut.skip = true; } return; }   // Build 386
      if (this.podium) { if ([' ', 'enter', 'escape'].includes(k)) { e.preventDefault(); this.podium.skip = true; } return; }   // Build 542
      if (this.station) { if (this.station.paper) { if (k === 'escape') { this.ui.closePanel(); return; } e.preventDefault(); this.paperKey(e); return; } if (k === 'escape' && this.ui.openPanel) this.ui.closePanel(); return; }   // 676: the waybill panel takes the keys; Escape puts it down   // Build 376: the station takes the mouse (Build 377: the waybill the keys)
      if (this.jail) { if (['book', 'tocell', 'cell', 'back', 'out', 'morning'].includes(this.jail.phase) && [' ', 'enter', 'escape'].includes(k)) { e.preventDefault(); this.jail.skip = true; } return; }   // Build 375, 685: every beat skips
      if (this.drive?.caught && [' ', 'enter', 'escape'].includes(k)) { e.preventDefault(); const C = this.drive.caught; if (C.t > 1.5) { const nx = [4.4, 7.4, 13.4, 17].find(b => b > C.t + 0.05); if (nx) C.since = performance.now() - nx * 1000; } return; }   /* 685: the road's beats skip too */
      if (this.race) { if (k === ' ') { e.preventDefault(); this.racePush = true; } else if (k === 'escape' && this.race.result) this.endRace(); return; }   // Build 479: in a race, space pushes
      if (this.drive) { if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { e.preventDefault(); this.keys.add(k); } return; }   // Build 374: on the road, only the wheel and the pedals
      if (this.cut || this.intro || this.arrive) { if (['escape', ' ', 'enter'].includes(k)) { e.preventDefault(); this.skipCut(this.arrive?.stage === 'join' ? null : 'arrival', () => this.endArrival()); } return; }   // the arrival: skip, nothing else
      if (/^(INPUT|TEXTAREA)$/.test(e.target?.tagName || '') && k !== 'escape') return;   // typing a label or a save: the keys are letters, not moves
      if (this.trip?.walk) { if (k === 'tab') { e.preventDefault(); this.spectate = this.coop?.nextWatch(this.spectate) ?? null; return; } if (!['m', 'p', 'escape'].includes(k)) return; }   // Build 289: on the walk: the map, the plan, the settings, a look at the farm
      if (this.coop?.visiting && !(k === 'enter' && this.pondMode) && !['escape', 'm', 'i', 'n', 'e', 'p', 't', 'q', 'h', 'tab', 'w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) && !/^[0-9]$/.test(k)) return;   // Build 281/285: on a friend's farm: E and P open things through the host
      if (k === 'q' && !e.repeat && !this.ui.openPanel && !this.trip && !this.sleeping) { if (this.coop?.visiting) this.coop.input('drop', { all: e.shiftKey }); else this.dropKey(e.shiftKey); return; }   // Build 318: drop what is in hand (Build 393: one at a time; Shift: the stack)
      if (this.coop?.visiting && !this.trip?.walk && (k === 'e' || (k === 'p' && !this.ui.openPanel))) { if (this.ui.openPanel) this.ui.closePanel(); else { this.coop.input(k === 'e' ? 'e' : 'open', k === 'p' ? { m: 'openPlan' } : {}); if (k === 'e') this.coop.peek(this.eTarget()); } return; }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { e.preventDefault(); this.keys.add(k); if (!e.repeat && this.action && !this.coop?.visiting) { this.action = null; this.mouseHeld = false; this.dropAgain = false; this.coop?.markDirty(); } /* Build 464: a step mid-way stops the action, nothing done */ }
      else if (/^[0-9]$/.test(k) && (+k || 10) <= this.state.inventory.slots.length) { this.selected = (+k || 10) - 1; }   // number keys pick a pocket (eight at most, with the basket; Build 605)
      else if (k === 'e') this.interactKey();
      else if (k === 't' && !e.repeat && !this.ui.openPanel && !this.sleeping) this.emoteWheel = { at: performance.now() };   // Build 310: hold for the emote wheel
      else if (k === 'f3') { e.preventDefault(); this.showPerf = !this.showPerf; }
      else if (k === 'i' && !this.ui.openPanel) { this.ui.helpOpen = !this.ui.helpOpen; this.ui.lastCard = null; try { localStorage.setItem('farm.help', this.ui.helpOpen ? '1' : ''); } catch {} }   // Build 171: how things work, on the hover card
      else if (k === 'h' && (!this.ui.openPanel || this.ui.openPanel.key === 'guide') && !this.sleeping && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) { if (this.ui.openPanel) this.ui.closePanel(); else this.ui.openGuide(...(this.ui.hoverGuide || [])); }   // Build 646: Farm 101 (649: at the thing under the mouse)
      else if (k === 'n' && !this.ui.openPanel) { this.netView = !this.netView; if (this.netView) this.ui.toast('Network view: what is fed, powered and running. N hides it.'); }
      else if (k === 'm' && (!this.ui.openPanel || this.ui.openPanel.key === 'map') && (!this.state.market?.at || this.trip) && !this.sleeping) { if (this.ui.openPanel) this.ui.closePanel(); else this.ui.openMap(); }   // Build 278: the farm map
      else if (k === 'p' && (!this.ui.openPanel || this.ui.openPanel.key === 'plan') && (!this.state.market?.at || this.trip) && !this.sleeping) { if (this.ui.openPanel) this.ui.closePanel(); else this.ui.openPlan(); }   // Build 253
      else if (k === 'escape' && this.ui.openPanel) this.ui.closePanel();
      else if (k === 'escape' && this.pondMode) { this.pondMode = false; this.pondMarks.clear(); this.ui.toast('Pond plan put away: nothing dug.'); }   // Build 717
      else if (k === 'enter' && this.pondMode && !this.ui.openPanel) this.digMarked();
      else if (k === 'escape' && this.landMode) { this.landMode = false; if (this.coop?.visiting) this.coop.input('land'); this.ui.toast('The deed waits at the sign. Press E there and click Claim.'); }
      else if (k === 'escape' && !this.sleeping) this.ui.openSettings();   // nothing open: the settings (sound, save)
    });
    window.addEventListener('keyup', e => { const k = e.key.toLowerCase(); this.keys.delete(k); this.shiftHeld = e.shiftKey; if (k === ' ') this.racePush = false; if (k === 't' && this.emoteWheel) { const id = this.wheelPick(); this.emoteWheel = null; if (id) this.doEmote(id); } });   // Build 310: let go of T on an emote
    document.addEventListener('pointerdown', () => this.sound.unlock(), true);   // Build 281: any press on the page lets the music start (a browser allows sound only after one), panels and buttons included
    window.addEventListener('blur', () => this.keys.clear());
    c.addEventListener('mousemove', e => { const r = c.getBoundingClientRect(); this.mouse.x = e.clientX - r.left; this.mouse.y = e.clientY - r.top; this.mouse.inside = true; if (this.station?.paper?.down) this.paperMove(); if (this.drag && Math.hypot(this.mouse.x - this.drag.x0, this.mouse.y - this.drag.y0) > 6) this.drag.moved = true; });
    c.addEventListener('mouseleave', () => { this.mouse.inside = false; this.ui.hideHover(); });
    c.addEventListener('mousedown', e => { e.preventDefault(); this.sound.unlock(); if (this.race) { if (this.race.result) { if (this.ui.openPanel?.key === 'raceres') return; this.endRace(); } else if (e.button === 0 && this.race.R.you >= 0 && !this.race.R.horses[this.race.R.you].auto) this.racePush = true; return; }   /* Build 479: hold to push */ if (this.trainCut) { this.trainCut.skip = true; return; } if (this.podium) { this.podium.skip = true; return; } if (this.coopShow?.until > performance.now() && !this.ui.openPanel) { this.coopShow = null; return; }   /* Build 449: or a click, which does only that */ if (['cell', 'morning'].includes(this.jail?.phase)) this.jail.skip = true; if (this.station?.paper && !this.ui.openPanel) { if (e.button === 0) this.paperDown(); return; } if (this.station && !this.ui.openPanel && e.button === 0) { const St = this.station, m = this.mouse, h = St.hits.find(r => m.x >= r.x && m.x < r.x + r.w && m.y >= r.y && m.y < r.y + r.h); if (h) { St.press = h.id; St.shift = e.shiftKey; St.holdT = -0.15; if (!this.stationAct(h.id, e.shiftKey)) St.press = null; } } if (this.station || this.jail || this.drive || this.title || this.cut || this.kcut || this.intro || this.arrive || this.trip || this.stairs) return; if (this.emoteWheel) { const id = this.wheelPick(); this.emoteWheel = null; if (id) this.doEmote(id); return; } if (e.button === 0) { this.mouseHeld = true; this.mouseDown(); } });   // Build 310: a click on the wheel picks
    window.addEventListener('mouseup', e => { if (this.race) this.racePush = false; if (this.station) { this.station.press = null; if (this.station.paper) this.paperUp(); } if (e.button === 0) { this.mouseHeld = false; this.lastHoldKey = null; this.holdT = 0; this.mouseUp(); } });
    c.addEventListener('wheel', e => { e.preventDefault(); { const n = this.state.inventory.slots.length; this.selected = (this.selected + (e.deltaY > 0 ? 1 : n - 1)) % n; } }, { passive: false });
    c.addEventListener('contextmenu', e => { e.preventDefault(); if (this.station) { if (this.station.hover === 'yard' && !this.ui.openPanel && !this.station.paper) this.stationAct('yard', true); return; }   // Build 376
      if (!this.title && !this.trip && !this.ui.openPanel && !this.sleeping) this.rightClick(); });   // Build 179: right-click takes crops off a belt or out of a machine
    window.addEventListener('beforeunload', () => this.save());
    document.addEventListener('visibilitychange', () => {   // the farm stands still while the tab is hidden; nothing catches up on return
      if (document.hidden) this.save(); else this.last = performance.now();
      clearInterval(this.bgTimer); this.bgTimer = document.hidden ? setInterval(() => this.backTick(), 250) : null; this.backWorker(document.hidden && this.coop?.role === 'host');   /* Build 756: at full pace */   // Build 340: a host's farm goes on for the friends on it
    });
  }
  // Press on a movable object: a short press uses it, holding lifts it. Everything else acts on press.
  mouseDown() {
    if (this.coop?.visiting) {   // Build 284: a guest: the map and their own pockets here, everything else done by the host as them
      const R = this.hudRects?.map, m = this.mouse, on = R => R && m.x >= R.x && m.x < R.x + R.w && m.y >= R.y && m.y < R.y + R.h; if (on(R)) return this.ui.openMap();
      if (on(this.hudRects?.sign)) return this.coop.input('open', { m: 'openProblems' }); if (on(this.hudRects?.money)) return this.coop.input('open', { m: 'openStats' });   // Build 285
      const hb = hotbarRects(this.vw, this.vh, this.state.inventory.slots.length), slot = hb.slots.findIndex(r => m.x >= r.x && m.x < r.x + r.w && m.y >= r.y && m.y < r.y + r.h);
      if (slot >= 0) { this.drag = { from: slot, x0: m.x, y0: m.y, moved: false }; return; }
      if (this.pondMode && !this.state.market?.at) return this.markPond(this.mouse.tx, this.mouse.ty);   // Build 756
      return this.coop.input('down');
    }
    const hb = hotbarRects(this.vw, this.vh, this.state.inventory.slots.length), slot = hb.slots.findIndex(r => this.mouse.x >= r.x && this.mouse.x < r.x + r.w && this.mouse.y >= r.y && this.mouse.y < r.y + r.h);
    if (slot >= 0 && !this.guest) { this.drag = { from: slot, x0: this.mouse.x, y0: this.mouse.y, moved: false }; return; }
    { const R = !this.guest && this.hudRects?.sign, m = this.mouse; if (R && m.x >= R.x && m.x < R.x + R.w && m.y >= R.y && m.y < R.y + R.h) return this.ui.openProblems(); }   // Build 260
    { const R = !this.guest && this.hudRects?.map, m = this.mouse; if (R && m.x >= R.x && m.x < R.x + R.w && m.y >= R.y && m.y < R.y + R.h) return this.ui.openMap(); }   // Build 278
    { const R = !this.guest && this.hudRects?.money, m = this.mouse; if (R && !this.state.carrying && m.x >= R.x && m.x < R.x + R.w && m.y >= R.y && m.y < R.y + R.h) return this.ui.openStats(); }   // Build 202
    this.holdFrom = this.hotbarItem()?.kind || null; this.lastHoldKey = this.mouse.tx + ',' + this.mouse.ty; { const t0 = tileAt(this.state.world, this.mouse.tx, this.mouse.ty); this.holdPath = !!t0?.path && !t0.obj && !t0.belt; } this.holdLift = !!this.state.carrying;   // Build 191: what was in hand when the press began, and the tile it already acted on
    if (this.state.carrying) return this.placeCarried();
    if (this.state.forklift?.mounted && !this.forkAnim) {   // Build 225: on the forklift, a machine comes up whole and goes down whole
      const s = this.state, F = s.forklift, tx = this.mouse.tx, ty = this.mouse.ty, t = tileAt(s.world, tx, ty);
      if (t?.t === 'roadsign' || this.hit?.kind === 'roadsign') { const Rs = S.roadSignPos(s); if (this.near({ x: Rs.x, y: Rs.y, w: 1, h: 1 }, s.truck ? 4.6 : 3.2)) this.travelTo('market'); else this.ui.toast('Drive closer to the sign', 'warn'); return; }   /* Build 642: the sign from the forklift. Cillian: every click went to the forks, so the road never took you. 655: by the hover's hit too: the sign's board stands on the tile above its post, and a click there fell to the forks, 'Too far' */
      { const K = (!F.thing || F.thing.kind === 'cattle') && !F.crates.length && this.cowAtMouse(); if (K) { const r = S.forkLiftCow(s, K.x, K.y, K.i); if (r.msg) this.ui.toastRes(r); if (r.float) { this.forkAnim = { kind: 'lift', t: 0 }; this.addFloat(r.float, s.player.x, s.player.y - 1, '#f6c453'); this.sound.play('pickup'); this.save(); } return; } }   // Build 361: a cow onto the forks
      if (t?.obj?.kind === 'cask' && (!F.thing || F.thing.kind === 'casks') && !F.crates.length) { const r = S.forkLiftCask(s, tx, ty); if (r.msg) this.ui.toastRes(r); if (r.float) { this.forkAnim = { kind: 'lift', t: 0 }; this.addFloat(r.float, tx + 0.5, ty - 0.2, '#f6c453'); this.sound.play('pickup'); this.save(); } return; }   /* Build 657: casks onto the forks, three at a time */
      if (F.thing) { const r = S.forkSetThing(s, tx, ty); if (r.msg) this.ui.toastRes(r); if (r.float) { this.forkAnim = { kind: 'lift', t: 0 }; this.addFloat(r.float, tx + 0.5, ty - 0.2, '#f6c453'); this.sound.play('drop'); this.save(); } return; }
      if (t?.obj && !['chest', 'dcrate'].includes(t.obj.kind)) { const r = S.forkLiftThing(s, tx, ty); if (r.msg) this.ui.toastRes(r); if (r.float) { this.forkAnim = { kind: 'lift', t: 0 }; this.addFloat(r.float, tx + 0.5, ty - 0.2, '#f6c453'); this.sound.play('pickup'); this.save(); } return; }
    }
    if (!this.state.forklift?.mounted && !this.state.carrying && !this.state.riding && !this.action && !this.ui.openPanel) { const K = this.horseAtMouse(); if (K && (!K.h.foal || !this.hit)) { const s = this.state, r = S.mountHorse(s, K.x, K.y, K.i); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, s.player.x, s.player.y - 1.2, '#f6c453'); this.sound.play('pickup'); this.save(); } return; } }   // Build 477: a grown horse clicked with empty hands: up on her
    if (this.hit && this.hit.kind === 'dcrate' && this.state.forklift?.mounted) { const F0 = this.state.forklift, onto = S.isBin(F0.crates[0]) && S.isBin(tileAt(this.state.world, this.hit.x, this.hit.y)?.obj), r = onto ? S.forkDrop(this.state, this.hit.x, this.hit.y) : S.forkLift(this.state, this.hit.x, this.hit.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.forkAnim = { kind: 'lift', t: 0 }; this.addFloat(r.float, this.hit.x + 0.5, this.hit.y - 0.2, '#f6c453'); this.sound.play('pickup'); this.save(); } return; }
    if (this.hit && (MOVABLE.includes(this.hit.kind) || this.hit.kind === 'fchest' || (this.hit.kind === 'dcrate' && !this.state.barrow?.held && !S.dcrateTakes(this.hotbarItem())) || this.hit.kind === 'dryer' || this.hit.kind === 'pusher' || this.hit.kind === 'ksign' || this.hit.kind === 'stockboard' || this.hit.kind === 'cup' || this.hit.kind === 'lamp' || this.hit.kind === 'easel' || (this.hit.kind === 'fueltank' && this.hotbarItem()?.kind !== 'fuel') || (this.hit.kind === 'coop' && this.hotbarItem()?.kind !== 'hen' && !S.henFood(this.state, this.hotbarItem())) || (this.hit.kind === 'feeder' && !S.henFood(this.state, this.hotbarItem())) || (this.hit.kind === 'mill' && this.hotbarItem()?.kind !== 'crop') || (this.hit.kind === 'crock' && this.hotbarItem()?.kind !== 'crop') || (this.hit.kind === 'bowl' && !S.mixTakes(this.state, tileAt(this.state.world, this.hit.x, this.hit.y)?.obj, this.hotbarItem()) && !['flour', 'yeast', 'salt', 'sugar', 'chopped'].includes(this.hotbarItem()?.kind) && this.hotbarItem()?.tool !== 'can') || (this.hit.kind === 'caketable' && this.hotbarItem()?.kind !== 'layer') || (this.hit.kind === 'oven' && !['tray', 'caketin'].includes(this.hotbarItem()?.kind)) || (this.hit.kind === 'cutboard' && !S.boardTakes(this.hotbarItem())) || (S.COLD.includes(this.hit.kind) && !S.coldTakes(this.hotbarItem())) || (S.FACTORY.includes(this.hit.kind) && !S.factoryWants(this.hit, this.hotbarItem())) || (this.hit.kind === 'sugarworks' && this.hotbarItem()?.kind !== 'crop') || (this.hit.kind === 'stove' && !S.stoveTakes(this.hotbarItem())) || (this.hit.kind === 'dispatch' && this.hotbarItem()?.kind !== 'dish')) && !this.action && !this.ui.openPanel) { this.press = { t: 0, hit: this.hit }; return; }   // Build 196: the dryer and the racks and bins bought after lift by holding too
    this.click();
  }
  mouseUp() {
    if (this.coop?.visiting) {   // Build 284: a pocket picked or two swapped (the swap is the host's to make), or the press let go
      const d = this.drag; this.drag = null; if (!d) return this.coop.input('up');
      const hb = hotbarRects(this.vw, this.vh, this.state.inventory.slots.length), to = hb.slots.findIndex(r => this.mouse.x >= r.x && this.mouse.x < r.x + r.w && this.mouse.y >= r.y && this.mouse.y < r.y + r.h);
      if (d.moved && to >= 0 && to !== d.from) { this.coop.input('swap', { a: d.from, b: to }); S.moveSlot(this.state, this.state.inventory, d.from, this.state.inventory, to); this.selected = to; this.ui.renderHotbar?.(); }   /* Build 766: at once here too; the host's word follows */
      else if (d.moved && to < 0 && this.outOfBar(hb) && this.state.inventory.slots[d.from]?.kind !== 'tool') this.dropFrom(d.from, true); else this.selected = d.from; return;
    }
    if (this.drag) {   // drop on another hotbar slot swaps; a plain click selects
      const d = this.drag; this.drag = null;
      const hb = hotbarRects(this.vw, this.vh, this.state.inventory.slots.length), to = hb.slots.findIndex(r => this.mouse.x >= r.x && this.mouse.x < r.x + r.w && this.mouse.y >= r.y && this.mouse.y < r.y + r.h);
      const inv = this.state.inventory.slots;
      if (d.moved && to >= 0 && to !== d.from) { S.moveSlot(this.state, this.state.inventory, d.from, this.state.inventory, to); this.selected = to; this.sound.play('move'); }   /* Build 800: the same thing goes on the pile, anything else changes places */
      else if (d.moved && to < 0 && this.outOfBar(hb) && inv[d.from] && inv[d.from].kind !== 'tool') this.dropFrom(d.from, true);   // Build 393: dragged out onto the farm: the stack drops, as in Minecraft
      else this.selected = d.from;
      return;
    }
    const p = this.press; this.press = null;
    if (p && p.t < CONFIG.player.pickUpSeconds) this.interact(p.hit);
  }
  // Build 367: a crate in your arms over the truck or the van: which, its outline, and whether it would go on now
  crateTarget() {
    const s = this.state, { tx, ty } = this.mouse; if (s.carrying !== 'dcrate') return null;
    if (s.truck && tileAt(s.world, tx, ty)?.t === 'truck') { const b = S.loadBays(s).find(k => { const T = S.truckSpotOf(s, k); return tx >= T.x && tx < T.x + T.w && ty >= T.y && ty < T.y + T.h; }) ?? 0, Ts = S.truckSpotOf(s, b), A = truckArt(S.truckOf(s, b).level); return { kind: 'truck', rect: [(Ts.x + Ts.w) * 16 - A.w, (Ts.y + Ts.h) * 16 - A.h, A.w, A.h], ok: S.loadTruck(s, true).ok }; }
    if (s.van && S.isVanTile(s, tx, ty)) { const V = S.vanStop(s), A = vanArt(s.van.level); return { kind: 'van', rect: [(V.x + V.w) * 16 - A.w, (V.y + V.h) * 16 - A.h, A.w, A.h], ok: S.loadVan(s, true).ok }; }
    return null;
  }
  // Build 369: the HUD piece under the mouse (an effect, the map, the sign, the money), if any
  overHud() { const H = this.hudRects || {}, m = this.mouse, at = r => r && m.x >= r.x && m.x < r.x + r.w && m.y >= r.y && m.y < r.y + r.h; return (H.effects || []).find(at) || [H.map, H.sign, H.money].find(at) || null; }
  // Build 374: the freight run's drive: get in at the freight bay and drive to the station yourself. Your own browser runs the
  // road (src/road.js); the farm only hears where it ended. Build 381: in co-op the host runs the run (coop.js): whoever
  // stands by the vehicle rides along
  startDrive() {
    const s = this.state; if (this.coop?.together && this.coop.role === 'host') { const slot = this.guest ? this.guest.slot : 0; this.ui.closePanel(); setTimeout(() => this.coop.runStart(slot), 0); return; }
    if (this.coop?.visiting) return;
    const r = S.startDrive(s); if (!r.ok) { this.ui.toastRes(r); return; }
    this.ui.closePanel(); this.ui.hideHover(); this.keys.clear(); this.action = null; this.press = null; this.sound.play('pickup');
    this.drive = { d: RD.newDrive(r.level, 1), load: r.load, slots: r.slots, caught: null, wait: 0, hour: S.hourOf(s) }; this.drive.d.trainDue = !!r.trainDue; this.drive.d.hour = S.hourOf(s);   /* 683: the hour for the night, the timetable for the crossing */
  }
  updateDrive(dt) {
    const D = this.drive, k = this.keys, co = !!this.coop?.together; dt = Math.min(0.05, dt);
    if (D.ride) { const d = D.d; if (D.caught) D.caught.t = (performance.now() - D.caught.since) / 1000; else { d.t += dt; d.x += Math.cos(d.heading) * d.speed * dt; d.y += Math.sin(d.heading) * d.speed * dt; } return; }   // Build 381: a rider: the driver's road, eased on between words
    if (D.caught) { D.caught.t = (performance.now() - D.caught.since) / 1000; if (D.caught.t > 17) { if (!co) this.endDrive(D.d.done); else if (!D.sent) { D.sent = true; this.runOut({ a: 'end', res: D.d.done }); } } return; }
    if (D.ended) return;
    const res = RD.stepDrive(D.d, { up: k.has('arrowup') || k.has('w'), down: k.has('arrowdown') || k.has('s'), left: k.has('arrowleft') || k.has('a'), right: k.has('arrowright') || k.has('d') }, dt);
    { const d = D.d; if (d.bump !== (D.bumps || 0)) { D.bumps = d.bump; this.sound.play('bump'); } const X = RD.crossingAt(d); if (X?.bell && Math.abs(d.x - RD.CROSS_X) < 16) { if (performance.now() - (D.bellAt || 0) > 1100) { D.bellAt = performance.now(); this.sound.play('crossbell'); } if (X.k > 3.5 && !D.horned) { D.horned = true; this.sound.play('horn'); } } }   /* 683: the bank's thud, the crossing's bell, the train's horn */
    if (D.d.police && !D.sirened) { D.sirened = true; this.sound.play('siren'); }   /* 680: the police come up behind you */
    if (res?.done === 'arrest') { D.caught = { ...res, t: 0, since: performance.now(), bail: S.bailFor(this.state, res) }; if (res.at) this.sound.play('crash'); if (!D.sirened) this.sound.play('siren'); }
    else if (res?.done === 'arrived') { if (co) { D.ended = true; this.runOut({ a: 'end', res: { ...res, dir: D.d.dir } }); } else this.endDrive({ ...res, dir: D.d.dir }); }
    if (co && (D.caught || performance.now() - (D.sentAt || 0) > 66)) { D.sentAt = performance.now(); const d = D.d, r3 = v => Math.round(v * 1000) / 1000; this.runOut({ a: 'd', x: r3(d.x), y: r3(d.y), heading: r3(d.heading), speed: r3(d.speed), time: r3(d.t), tractors: d.tractors, caught: D.caught ? { why: D.caught.why, at: D.caught.at || null, bail: D.caught.bail } : null }); }
  }
  // Build 381: the run together. What this player does goes to the host (the host's own straight in); what the host says
  // back comes here, for the host too
  startTrainCut(fromPaper = false) { const s = this.state; if ((!s.freightCut && !fromPaper) || this.trainCut) return; delete s.freightCut; this.cutWait = 0; this.trainCut = { at: performance.now(), t: 0 }; this.keys.clear(); this.sound.play('cart'); this.save(); }   // Build 386 (387: a friend's paper opens it for them too)
  endTrainCut(all = false) { if (!this.trainCut) return; this.trainCut = null; const s = this.state; (s.guides || (s.guides = {}))['how-freight'] = true; this.ui.openHowTo('freight', 'machine', true); this.save(); if (!all) this.cutDone('train'); }
  // Build 387: a cutscene everyone in co-op watches ends for everyone at once. Skipping it, or seeing it through, is your
  // vote; the host ends it for all when every farmer has voted. Alone, Skip just skips
  skipCut(kind, end) { const C = this.coop; if (!kind || !C?.together) return end(); if (this.cutVote === kind) return; this.cutVote = kind; const b = document.getElementById('skip'); if (b) b.textContent = 'Waiting for the others…'; if (C.role === 'host') C.cutSkip(0, kind); else C.links[0]?.send({ t: 'cutskip', kind }); }
  cutDone(kind) { const C = this.coop; if (!C?.together || this.cutVote === kind) { if (this.cutVote === kind) this.cutVote = null; return; } if (C.role === 'host') C.cutSkip(0, kind); else C.links[0]?.send({ t: 'cutskip', kind }); }
  cutEndAll(kind) { this.cutVote = null; if (kind === 'arrival') this.endArrival(true); if (kind === 'train') this.endTrainCut(true); }
  runOut(m) { const C = this.coop; if (!C) return; if (C.role === 'host') C.runIn(0, m); else C.links[0]?.send({ ...m, t: 'fr' }); }
  runMsg(m) {
    const s = this.state, U = this.ui;
    if (m.a === 'drive') { this.station = null; this.jail = null; if (U.openPanel) U.closePanel(); U.hideHover?.(); this.keys.clear(); this.action = null; this.press = null; this.sound.play('pickup');
      this.drive = { d: RD.newDrive(m.level || 0, m.dir || 1), load: m.load || 0, slots: m.slots || 6, caught: null, ride: !!m.ride, by: m.by || '', crew: m.crew || 1 }; return; }   /* Build 694: crew, everyone in the cab */
    if (m.a === 'd') { const D = this.drive; if (!D?.ride) return; Object.assign(D.d, { x: +m.x || 0, y: +m.y || 0, heading: +m.heading || 0, speed: +m.speed || 0, t: +m.time || 0, tractors: Array.isArray(m.tractors) ? m.tractors : [] });
      if (m.caught && !D.caught) { D.caught = { ...m.caught, t: 0, since: performance.now() }; if (m.caught.at) this.sound.play('crash'); this.sound.play('siren'); } return; }
    if (m.a === 'station') { this.drive = null; const F = ST.ensureFreight(s); this.station = { fly: [], hits: [], hover: null, press: null, trainSeen: ST.trainIn(s), lastSeen: F.last?.id, anim: ST.trainIn(s) ? { kind: 'in', t: 0 } : null }; this.sound.play('cart'); this.firstHow('station'); return; }
    if (m.a === 'jail') { this.drive = null; this.station = null; const h = s.minutes / 60; this.jail = { phase: m.cell ? 'cell' : 'desk', t: 0, why: m.why || 'A road offence', bail: +m.bail || 0, to: h, from: h - CONFIG.freight.bail.cellHours, events: [], together: true, rider: !m.cell, by: m.by || '' }; if (!m.cell) U.openBail(); return; }
    if (m.a === 'free') { if (this.jail) { this.jail.events = []; this.leaveJail(m.msg); } else if (m.msg) U.toastRes(m); return; }
    if (m.a === 'home') { this.drive = null; this.station = null; if (this.jail && this.jail.phase !== 'wait') { this.jail = null; if (U.openPanel?.key === 'bail') { U.onClosePanel = null; U.closePanel(); } } if (m.msg) U.toastRes(m); this.keys.clear(); return; }
  }
  // Build 381: the host out on the run (on the road, at the station, at the police): the farm goes on for the others
  runBehind(dt) {
    const C = this.coop; if (!C?.playing) return; const s = this.state;
    if (!this.sleeping) { const events = S.advance(s, dt); for (const e of events) if (e.type === 'sleep') { if (e.forced) this.sound.play('passout'); C.morning(e.report, (CONFIG.time.wakeHour - 2) * 60, !!e.forced); this.save(); this.wakeAfter(e.report); } }
    C.guestTicks(dt);
  }
  // the morning's report, or for one who waited the night in the cell, the cell in the morning first
  wakeAfter(report) { if (this.jail?.phase === 'wait') Object.assign(this.jail, { phase: 'morning', report, at: performance.now(), t: 0, skip: false }); else setTimeout(() => this.ui.openMorning(report), 500); }
  // Build 479: the races, from the gate at the lane's end: the office's panel, then the race itself over everything
  enterCourse() {
    if (this.ui.openPanel) return; if (this.coop?.visiting) { this.coop.input('open', { m: 'openCourse' }); return; }   // Build 480: a guest's office comes from the host
    this.ui.openCourse(); this.firstHow('course');
  }
  // Build 484: entered at the desk, she goes to post at the paddock gate: the race starts there, with a word from the starter
  enterFor(raceId, i, jockeyId = null) {
    const s = this.state, E = RA.entrant(s, i); if (!E) { this.ui.toast('Ride a horse to the market: she waits in the square'); return; }   /* Build 666: i is her tag */
    const M = RA.meeting(s), r = M.find(c => c.id === raceId); if (r?.ran) { this.ui.toast('That race has been run today'); return; } if (!E.ok) { this.ui.toast(E.why === 'ran today' ? 'She has run today: one race a day' : 'Too young to race'); return; }
    const en = RA.enterHorse(s, raceId, i, jockeyId); if (!en.ok) { this.ui.toastRes(en); return; } const J = en.entry.jockey ? RA.jockeyOf(en.entry.jockey, s) : null;   // Build 486: paid at the desk, kept for the day
    en.entry.by = this.guest?.slot || 0; if (r.hour * 60 - S.hourOf(s) * 60 <= CONFIG.races.warnMins) en.entry.told = true; this.save(); this.coop?.markDirty?.();   /* Build 807: kept on the entry itself, so it outlives a reload */
    this.ui.closePanel(); const who = S.horseRef(s, E.h); this.ui.toast(J ? `${J.name} rides ${who} at ${r.when}, wherever you are` : `${r.name} goes off at ${r.when}: be at the racecourse by then and you ride ${who}. No rush: until then you can hire a jockey instead`);   /* Build 810: by the clock */
  }
  // Build 749: a jockey for a horse entered to ride yourself, until she goes to post
  hireFor(raceId, i, jockeyId) {
    const s = this.state; if (this.race && !this.race.R.done) { this.ui.toast('A race is being run: hire him after it'); return; }
    const r = RA.hireForEntry(s, raceId, i, jockeyId); if (!r.ok) { this.ui.toastRes(r); return; }
    this.save(); this.ui.closePanel(); const q = RA.meeting(s).find(c => c.id === raceId), msg = `${r.jockey.name} rides ${r.entry.ref || r.entry.name} in ${q?.name || 'the race'} at ${q?.when || ''}, wherever you are`;
    this.ui.toast(msg); if (this.guest) this.guest.link.send({ t: 'toast', msg });
  }
  // Build 810 (Cillian: it should just run on schedule, and you join any race beforehand): each race goes off at its hour, whoever
  // is there. Your entries today, in card order; one a friend made who has since left is the host's. At the racecourse when hers
  // goes off, you ride her; with a jockey she runs wherever you are; neither, and she is withdrawn and the fee comes back
  myEntries() {
    const s = this.state, C = this.coop, me = this.guest ? this.guest.slot : C?.visiting ? C.slot || 0 : 0, here = new Set((C?.ctxs || []).map(q => q.slot));
    return RA.entriesToday(s).filter(e => (e.by || 0) === me || (me === 0 && !C?.visiting && !here.has(e.by))).sort((a, b) => RA.raceNo(s, a.raceId) - RA.raceNo(s, b.raceId));
  }
  myEntry() { const E = this.myEntries(); return E.find(e => !e.post) || E[0] || null; }
  toPost() {
    const s = this.state, e = this.myEntry();
    if (!e) { this.ui.toast(RA.meetingOn(s) ? 'Nothing entered: enter her at the counter inside first' : `No meeting today: the next is ${RA.nextMeetingIn(s) === 1 ? 'tomorrow' : `in ${RA.nextMeetingIn(s)} days`}`); return; }
    const r = RA.meeting(s).find(q => q.id === e.raceId); e.post = true; this.save(); this.coop?.markDirty?.(); this.sound.play('ui');
    this.ui.toast(e.jockey ? `${RA.jockeyOf(e.jockey, s)?.name || 'The jockey'} rides her at ${r?.when}: take a seat to watch` : `${r?.name || 'Her race'} goes off at ${r?.when}: stay at the racecourse and you ride her then`);
  }
  goToPost(e) { const E = RA.entriesToday(this.state), k = E.indexOf(e); if (k >= 0) E.splice(k, 1); if (!this.startRace(e.raceId, e.i, e.jockey, true) && k >= 0) { delete e.post; E.splice(k, 0, e); } }   // Build 486: taken to post: no longer waiting for the night (807: kept if the race cannot start)
  // the stand: seated, the whole oval is in front of you; a race run by anyone here shows on it
  standView() { const s = this.state; if (!CR.inCourse(s) || !CR.isSeated(s.player)) return null; return this.raceOn() || this.idleR(); }
  // Build 542 (Cillian): the Cup's presentation, a cutscene on coming into the course with a Cup of yours waiting: the
  // placed horses led into the winner's enclosure, the steward hands it over, and you come out holding it
  startPodium(c, guest = false) { if (this.podium || !c) return; this.podium = { at: performance.now(), t: 0, c, cap: null, guest }; this.keys.clear(); this.sound.play('ui'); this.ui.showSkip(() => { if (this.podium) this.podium.skip = true; }); if (!guest && this.coop?.role === 'host') this.coop.sendPodium(c); }   /* Build 543: friends at the course see it too */
  endPodium() { if (!this.podium) return; const guest = this.podium.guest; this.podium = null; this.ui.caption(''); this.ui.hideSkip(); if (guest) return; const r = RA.presentCup(this.state); if (r.ok) { const k = this.state.inventory.slots.findIndex(it => it?.kind === 'cup'); if (k >= 0) this.selected = k; this.ui.toastRes(r); this.ui.refresh(); } this.save(); }
  startRace(raceId, i, jockeyId = null, paid = false, lead = null) {
    const on = this.bg && !this.bg.R.done ? this.bg.R : this.coop?.role === 'host' && this.coop.view?.by != null && !this.coop.view.R.done ? this.coop.view.R : null; if (on) { this.ui.toast(`${on.name} is being run: wait for it`); return false; }   // Build 488: one race at a time on the course
    const s = this.state, r = RA.startRace(s, raceId, i, jockeyId, paid, lead); if (!r.ok) { this.ui.toastRes(r); return false; }
    const look = i != null ? RA.entrant(s, i)?.h.look || 0 : 0;
    if (this.guest && !jockeyId) { this.guest.link.send({ t: 'race', R: r.race, look }); this.ui.closePanel(); this.coop.markDirty(); this.coop.raceView(r.race, 'start', this.guest.slot); return true; }   /* 792: on every stand from this moment: the post clock used to send the next race out at once, and the host watched that one (Cillian: spectating) */   // Build 480: a guest's: entered here as them, run on their own screen
    if (i == null || jockeyId) {   // Build 488: watched, or a jockey up: the race runs behind the day; it shows from a seat and on the boards
      this.bg = { R: r.race, look, result: null, at: performance.now(), by: this.guest?.slot || 0 }; this.sound.play('cheer'); this.save(); this.coop?.raceView(r.race, 'start');
      if (jockeyId) this.ui.toast(`${RA.jockeyOf(jockeyId, s)?.name || 'The jockey'} has her at the post: she is off in a moment`); return true; }
    this.ui.closePanel(); this.ui.hideHover(); this.keys.clear(); this.action = null; this.press = null; this.racePush = false;
    this.race = { R: r.race, look, result: null }; this.sound.play('cheer'); this.save(); this.coop?.raceView(r.race, 'start'); return true;   // Build 484: the stand sees it
  }
  // Build 488: a race run behind the day: stepped each frame, relayed to the stands, settled when it is done; the field stays
  // on the board a while after. The post clock: on a meeting day, with someone in a seat and nothing running, the next race
  // comes out and goes off on a clock, unless a horse entered in it is still to be brought to the gate (the board says so)
  updateBg(dt) {
    const B = this.bg, R = B.R; if (!R.done) { RA.stepRace(R, false, Math.min(0.05, dt)); if (this.coop && performance.now() - (B.sentAt || 0) > 120) { B.sentAt = performance.now(); this.coop.raceView(R, 'pos'); }
      if (R.done) { B.doneAt = performance.now(); this.coop?.raceView(R, 'pos'); if (B.remote) { this.coop.links[0]?.send({ t: 'rsettle', R }); return; } const C = B.by && this.ctxOf(B.by); let res; if (C) this.asGuest(C, () => { res = RA.settleRace(this.state, R); }); else res = RA.settleRace(this.state, R); B.result = res; this.save(); this.coop?.markDirty();
        if (C && res.ok) { this.tellFarmer(B.by, `${R.name}: ${res.jockey} rode her. ${RA.takeLine(res)}`); this.sound.play('cheer'); }
        else if (res.ok && (res.place || res.betPay || res.bets) && !this.atCourse()) { this.sound.play(res.pay || res.betPay ? 'coin' : 'lose'); this.ui.toast(`${R.name}: ${res.place ? `${res.jockey} rode her. ` : ''}${RA.takeLine(res)}`); }   /* Build 810: you are elsewhere: a word, not a panel */
        else if (res.ok && (res.place || res.betPay || res.bets)) { this.sound.play(res.place === 1 ? 'win' : res.pay || res.betPay ? 'coin' : 'lose'); this.ui.openRaceResult(res, R); } else { this.sound.play('cheer'); this.ui.toast(`${R.name}: won by ${R.order?.[0]?.name || 'the favourite'}`); } }
      return; }
    if (performance.now() - (B.doneAt || 0) > 8000 && !(this.ui.openPanel?.key === 'raceres')) { this.bg = null; this.coop?.raceView(R, 'end');
      { const s = this.state; if (RA.meetingOn(s) && RA.meeting(s).every(r => r.ran) && CR.isSeated(s.player)) { CR.standUp(s); this.ui.toast("That's racing for today: the crowd is going home"); } } }   // Build 532: the last race run, everyone up
  }
  // Build 810: the clock. At a race's hour it goes off: live if anyone is at the racecourse (on the stand, the boards, or under
  // the farmer who entered her), else run at once, with a word to whoever had a horse or a bet in it
  atCourse(C = null) { const m = C ? C.place : this.state.market; return !!m?.at && ['course', 'concourse'].includes(m.room) && !(C ? C.trip : this.trip); }
  ctxOf(slot) { return (this.coop?.ctxs || []).find(q => q.slot === slot) || null; }
  tellFarmer(slot, msg) { const C = slot ? this.ctxOf(slot) : null; if (C) C.link.send({ t: 'toast', msg }); else this.ui.toast(msg); }
  raceClock() {
    const s = this.state, now = performance.now(); if (now < (this.clockAt || 0)) return; this.clockAt = now + 400;
    if (this.coop?.visiting || this.guest || this.title || this.intro || this.arrive || this.sleeping || !RA.meetingOn(s)) return;
    { const h = S.hourOf(s) * 60; for (const e of RA.entriesToday(s)) { if (e.jockey || e.told) continue; const r = RA.meeting(s).find(q => q.id === e.raceId); if (r && !r.ran && r.hour * 60 - h <= CONFIG.races.warnMins && r.hour * 60 > h) { e.told = true; const C = this.ctxOf(e.by); if (!this.atCourse(C)) this.tellFarmer(e.by, `${r.name} goes off at ${r.when}, and ${e.ref || e.name} is in it: be at the racecourse, or hire a jockey at the desk`); } } }   // told once, with time to walk there
    if (this.race || this.bg || this.podium || this.coop?.view) return; const next = RA.dueRace(s); if (!next) return;
    const e = RA.entriesToday(s).find(q => q.raceId === next.id), C = e ? this.ctxOf(e.by) : null, as = f => C ? this.asGuest(C, f) : f(), here = this.atCourse() || (this.coop?.ctxs || []).some(q => this.atCourse(q));
    if (!here) { let r; as(() => { r = RA.runAway(s, next); }); const Rs = RA.ensureRaces(s), day = S.dayOf(s); if (Rs.notes?.day !== day) Rs.notes = { day, lines: [] }; Rs.notes.lines.push(...r.lines); if (r.entry || r.bets) { const msg = r.lines.join('. '); this.tellFarmer(r.entry?.by || 0, msg); if (r.res?.pay || r.res?.betPay) this.sound.play('coin'); } this.save(); this.coop?.markDirty?.(); return; }
    if (e) { let ok = false; as(() => { ok = !!RA.entrant(this.state, e.i) && (!!e.jockey || this.atCourse(C)); });
      if (ok && !C && !e.jockey) { if (this.stairs) return; if (CR.isSeated(s.player)) CR.standUp(s); }
      if (ok) { as(() => this.goToPost(e)); return; }
      RA.withdraw(s, e); this.tellFarmer(e.by, `${next.name} is off: ${e.ref || e.name} was withdrawn with nobody to ride her, ${formatMoney(e.paid)} back`); }
    this.startRace(next.id, null, null, false, CONFIG.races.offLead);
  }
  // what the boards say of the next race: how long till its hour, in real seconds, to the nearest five
  raceIn(r) { const t = Math.max(0, (r.hour * 60 - S.hourOf(this.state) * 60) / S.gameMinutesPerRealSecond()); return t < 5 ? 'ANY MOMENT' : t < 90 ? `IN ${Math.round(t / 5) * 5} SECONDS` : `IN ${Math.round(t / 60)} MINUTES`; }
  betRefs(R) { const s = this.state; if (!R || R.idle || !R.id) return []; const r = RA.meeting(s).find(c => c.id === R.id); return (r?.bets || []).map(b => b.ref); }   // Build 534: the horses you have money on in this race, for the view's marks
  raceOn() { return this.race && !this.race.result ? this.race.R : this.bg ? this.bg.R : this.coop?.view?.R || null; }
  idleWords() {
    const s = this.state; if (!RA.meetingOn(s)) { const n = RA.nextMeetingIn(s); return `NO MEETING TODAY - THE NEXT IS ${n === 1 ? 'TOMORROW' : `IN ${n} DAYS`}`; }
    const M = RA.meeting(s), next = M.find(r => !r.ran); if (!next) return 'RACING IS OVER FOR TODAY'; return `OFF AT ${next.when} - ${this.raceIn(next)}`;
  }
  idleR() { const s = this.state, next = RA.meetingOn(s) ? RA.meeting(s).find(r => !r.ran) : null; return { id: 'idle', idle: true, name: next ? `${next.when}  ${next.name}  ${next.len} LENGTHS  ${next.going}` : RA.meetingOn(s) ? 'Racing over for today' : 'No meeting today', len: next?.len || CONFIG.races.lengths.sprint, going: RA.goingToday(s), horses: [], you: -1, t: 0, done: false, order: [] }; }
  seatMark() { const p = this.state.player; if (!CR.isSeated(p)) return null; const st = CR.COURSE.stand, [x, y] = p.sit.slice(6).split(',').map(Number), row = st.rows.findIndex(r => Math.abs(r + 0.1 - y) < 0.05); return { k: (x - st.x0) / (st.x1 - st.x0), row: row < 0 ? 0 : row }; }
  settleRaceFor(R) { const res = RA.settleRace(this.state, R); return res.ok ? res : null; }   // Build 480: a race run elsewhere (a guest's), settled here
  updateRace(dt) {
    const Rc = this.race; if (Rc.R.done) return; RA.stepRace(Rc.R, !!this.racePush, Math.min(0.05, dt)); if (this.coop && performance.now() - (Rc.sentAt || 0) > 120) { Rc.sentAt = performance.now(); this.coop.raceView(Rc.R, 'pos'); }   // Build 484: positions to the stand
    if (Rc.R.done) { this.coop?.raceView(Rc.R, 'pos'); if (Rc.remote) { this.coop.links[0]?.send({ t: 'rsettle', R: Rc.R }); return; } const res = RA.settleRace(this.state, Rc.R); Rc.result = res; this.sound.play(res.place === 1 ? 'win' : res.pay || res.betPay ? 'coin' : 'lose'); this.save(); this.ui.openRaceResult(res, Rc.R); }   // Build 482: the result in a panel of its own   // Build 480: a guest's race is the host's to settle
  }
  endRace() { if (!this.race) return; const rem = this.race.remote, R = this.race.R; this.race = null; this.racePush = false; this.keys.clear(); this.coop?.raceView(R, 'end'); if (R.you < 0 && CR.isSeated(this.state.player)) return; if (rem) this.coop.input('open', { m: 'openCourse' }); else this.ui.openCourse(); }   // Build 484: a watched race ends back in the seat
  endDrive(result) {
    const s = this.state, r = S.endDrive(s, result); this.drive = null; this.keys.clear();
    if (result?.done === 'arrest') { this.jail = { phase: 'book', t: 0, why: result.why, bail: r.bail, to: s.minutes / 60, from: s.minutes / 60 - CONFIG.freight.bail.cellHours, events: r.events || [], hour: S.hourOf(s) }; this.save(); return; }   // Build 375: to the cells
    if (r.station) { const F = ST.ensureFreight(s); this.station = { fly: [], hits: [], hover: null, press: null, trainSeen: ST.trainIn(s), lastSeen: F.last?.id, anim: ST.trainIn(s) ? { kind: 'in', t: 0 } : null }; this.sound.play('cart'); this.firstHow('station'); for (const e of r.events || []) if (e.type === 'sleep') this.ui.openMorning(e.report); this.save(); return; }   /* 683: two in the morning on the road: you dozed in the cab and wake here */   // Build 376: at the station (379: its how-to card the first time)
    for (const e of r.events || []) if (e.type === 'sleep') this.ui.openMorning(e.report);
    if (r.msg) this.ui.toastRes(r); this.save();
  }
  // Build 376: at the station. The farm's clock runs on as you work; click your vehicle to move a crate (onto the train if it
  // is in, else to the yard), the yard to put one on the train (right-click: back on your vehicle), hold to keep going
  updateStation(dt) {
    const s = this.state, St = this.station; dt = Math.min(0.1, dt);
    const events = this.coop?.together ? [] : S.advance(s, dt);   // Build 381: in co-op the clock is the host's, run in runBehind
    if (events.some(e => e.type === 'sleep')) { const V = S.freightVehicle(s); if (V) delete V.at; this.station = null; this.sound.play('passout'); for (const e of events) if (e.type === 'sleep') this.ui.openMorning(e.report); this.ui.toast('You fell asleep at the station: someone drove you and the vehicle home.'); this.save(); return; }
    const tin = ST.trainIn(s), F = ST.ensureFreight(s);
    if (St.paper) { const P = St.paper; if (!tin) { St.paper = null; this.ui.toast('The train left before the waybill was done.'); } else if (P.next && performance.now() > P.next) { P.next = 0; P.step = P.step === 'count' ? 'sign' : 'type'; P.rev++; } else if (P.step === 'stamp') { P.stampT += dt; if (!P.thud && P.stampT > 0.2) { P.thud = true; this.sound.play('stamp'); } if (P.stampT > 1.1) { const r = ST.fileWaybill(s, P.upTo); if (this.coop?.visiting) this.runOut({ a: 'file', upTo: P.upTo }); else this.coop?.markDirty(); St.paper = null; this.ui.toastRes(r); this.save(); } }
      if (St.paper && this.ui.openPanel?.key === 'waybill' && P.shown !== P.rev) this.ui.openWaybill(P); }   // Build 377 (676: the panel follows the state)
    if (!St.paper && this.ui.openPanel?.key === 'waybill') this.ui.closePanel();
    if (F.last?.id !== St.lastSeen) { St.lastSeen = F.last?.id; St.anim = { kind: 'out', t: 0, crates: F.last.crates }; this.ui.toast(ST.lastTrainWords(F.last)); this.sound.play('coin'); }
    else if (!tin && St.trainSeen) St.anim = { kind: 'out', t: 0, crates: 0 };
    if (tin && !St.trainSeen) St.anim = { kind: 'in', t: 0 };
    St.trainSeen = tin; if (St.anim) { St.anim.t += dt; if (St.anim.t > (St.anim.kind === 'in' ? 3 : 4)) St.anim = null; }
    if (St.crane) { const each = CONFIG.freight.train.crane.each; St.crane.t += dt; while (St.crane && St.crane.t > each) { St.crane.t -= each; const r = ST.moveCrate(s, 'yard', 'train'); if (!r.ok) { St.crane = null; this.save(); } else { if (this.coop?.visiting) this.runOut({ a: 'st', from: 'yard', to: 'train' }); else this.coop?.markDirty(); St.fly.push({ from: 'yard', to: 'train', k: 0, bin: r.bin }); this.sound.play('pickup'); } } }   // Build 378: crate after crate
    for (const f of St.fly) f.k += dt / 0.35; St.fly = St.fly.filter(f => f.k < 1);
    const m = this.mouse, h = !St.paper && St.hits.find(r => m.x >= r.x && m.x < r.x + r.w && m.y >= r.y && m.y < r.y + r.h); St.hover = h?.id || null;
    if (St.press) { St.holdT = (St.holdT || 0) + dt; if (St.holdT > 0.32) { St.holdT = 0; if (!this.stationAct(St.press, St.shift, true)) St.press = null; } }
  }
  stationAct(id, shift = false, repeat = false) {
    const s = this.state, St = this.station; if (!St) return false;
    if (id === 'office') { if (!repeat) { if (ST.trainIn(s) && ST.unfiled(s) > 0 && !St.anim) this.openWaybill(); else this.ui.openStationOffice(); } return false; }   // Build 377: crates on the train want a waybill first
    if (id === 'home' && this.coop?.together) { if (!repeat) { const u = ST.trainIn(s) ? ST.unfiled(s) : 0; if (u) this.ui.toast(`${u} crate${u === 1 ? '' : 's'} on the train ${u === 1 ? 'has' : 'have'} no waybill: the train will leave ${u === 1 ? 'it' : 'them'} in the yard.`); this.runOut({ a: 'home' }); } return false; }   // Build 381: whoever leaves drives; the rest ride
    if (id === 'home') { if (repeat) return false; const u = ST.trainIn(s) ? ST.unfiled(s) : 0, r = ST.leaveStation(s); if (!r.ok) return false; if (u) this.ui.toast(`${u} crate${u === 1 ? '' : 's'} on the train ${u === 1 ? 'has' : 'have'} no waybill: the train will leave ${u === 1 ? 'it' : 'them'} in the yard.`); this.station = null; this.ui.closePanel(); this.keys.clear(); this.drive = { d: RD.newDrive(r.level, -1), load: r.load, slots: r.slots, caught: null, hour: S.hourOf(s) }; this.drive.d.trainDue = S.trainDueNow(s); this.drive.d.hour = S.hourOf(s); this.save(); return false; }
    if (St.anim?.kind === 'in' || (St.anim?.kind === 'out' && id === 'train')) return false;   // let it come to a stop
    if (id === 'crane') { if (repeat || St.crane) return false; const r = !ST.trainIn(s) ? 'The crane loads the train, and it is not in' : !ST.ensureFreight(s).yard.length ? 'The yard is empty' : ''; if (r) this.ui.toast(r); else { St.crane = { t: 0 }; this.sound.play('pumpSet'); } return false; }   // Build 378: the yard crane
    const from = id === 'van' ? 'van' : id === 'yard' ? 'yard' : (ST.ensureFreight(s).yard.length ? 'yard' : 'van'), to = id === 'van' ? ST.vanGoes(s) : shift ? 'van' : 'train';
    const r = ST.moveCrate(s, from, to); if (!r.ok) { if (!repeat && r.msg) this.ui.toastRes(r); return false; }
    if (this.coop?.visiting) this.runOut({ a: 'st', from, to }); else this.coop?.markDirty();   // Build 381: the host's farm moves the same crate
    St.fly.push({ from, to, k: 0, bin: r.bin }); this.sound.play('drop'); if (!repeat) this.save(); return true;
  }
  // Build 377: the waybill. Tick off every crate put on since the last one (a click each, or hold and sweep), sign in the box,
  // type the goods line; the office stamps it and those crates go with the train
  openWaybill() {
    const s = this.state, F = ST.ensureFreight(s), upTo = F.wagons.length, n = upTo - F.filed; if (n <= 0) return;
    this.station.paper = { step: 'count', upTo, crates: F.wagons.slice(F.filed).map(c => ({ sp: (c.items || []).find(it => s.species[it.species])?.species || null, ticked: false })), ink: [], inkLen: 0, typed: 0, target: ST.waybillLine(s, n), no: ST.waybillNo(s), day: F.wagonDay ?? S.dayOf(s), hits: null, down: false, next: 0, stampT: 0, rev: 0, shown: -1 };
    this.sound.play('card'); this.ui.openWaybill(this.station.paper);   // Build 676: a panel, not the canvas
  }
  paperHit(P) { const m = this.mouse, H = P.hits, inR = r => r && m.x >= r.x && m.x < r.x + r.w && m.y >= r.y && m.y < r.y + r.h; return { close: inR(H?.close), crate: (H?.crates || []).find(inR), sign: inR(H?.sign) ? H.sign : null }; }
  paperDown() {
    const P = this.station.paper, h = this.paperHit(P); if (h.close) { this.station.paper = null; this.sound.play('close'); return; }
    P.down = true; if (P.next) return;
    if (P.step === 'sign' && h.sign) { P.ink.push([]); this.paperMove(); return; }
    this.paperMove();
  }
  paperMove() {
    const P = this.station.paper, m = this.mouse; if (!P?.down || P.next) return;
    if (P.step === 'count') { const c = this.paperHit(P).crate; if (c && !P.crates[c.i].ticked) { P.crates[c.i].ticked = true; this.sound.play('pencil'); if (P.crates.every(k => k.ticked)) P.next = performance.now() + 450; } }
    if (P.step === 'sign' && P.ink.length) { const B = P.hits.sign, st = P.ink[P.ink.length - 1], pt = [Math.max(0, Math.min(1, (m.x - B.x) / B.w)), Math.max(0, Math.min(1, (m.y - B.y) / B.h))], last = st[st.length - 1];
      if (last) { const d = Math.hypot((pt[0] - last[0]) * B.w, (pt[1] - last[1]) * B.h); if (d < 2) return; P.inkLen += d; if (Math.random() < 0.3) this.sound.play('pencil'); } st.push(pt); }
  }
  paperUp() {
    const P = this.station.paper; P.down = false;
    if (P.step === 'sign' && !P.next) { const xs = P.ink.flat().map(p => p[0]); if (P.inkLen > 140 && xs.length && Math.max(...xs) - Math.min(...xs) > 0.3) P.next = performance.now() + 500; }
  }
  paperKey(e) {
    const P = this.station.paper, k = e.key; if (k === 'Escape') { this.station.paper = null; this.sound.play('close'); return; }
    if (P.step !== 'type' || P.next || k.length !== 1) return;
    if (k.toUpperCase() === P.target[P.typed]) { P.typed++; this.sound.play('typeKey'); if (P.typed >= P.target.length) { P.step = 'stamp'; P.stampT = 0; } }
    else { P.bad = performance.now(); this.sound.play('typeBad'); setTimeout(() => { if (this.station?.paper === P) { P.rev++; } }, 270); }
    P.rev++;
  }
  stationView(now) {
    const s = this.state, St = this.station || { fly: [], hover: null, press: null, anim: null, crane: null }, F = ST.ensureFreight(s), V = S.freightVehicle(s), TS = ST.trainSize(s), TC = CONFIG.freight.train, tin = ST.trainIn(s), q = ST.trainQuote(s);   /* 680: also for the drive's approach, with no station open */
    const hours = `${ST.hourWords(TC.arrive)}-${ST.hourWords(TC.depart)}`, A = St.anim, ease = k => 1 - (1 - k) * (1 - k);
    const trainX = A?.kind === 'in' ? (1 - ease(Math.min(1, A.t / 3))) * this.vw : A?.kind === 'out' ? -Math.pow(Math.min(1, A.t / 4), 2) * this.vw * 1.4 : tin ? 0 : null;
    const goes = ST.vanGoes(s), name = S.truckTier(s, 3).name.toLowerCase(), n = V?.bed?.length || 0, u = tin ? ST.unfiled(s) : 0;
    const tips = { home: `Drive home on your ${name}`, van: n ? `${n} on your ${name}: click to move one ${goes === 'train' ? 'onto the train' : 'to the yard'} (hold for more)` : `Your ${name} is empty`, yard: F.yard.length ? `${F.yard.length} in the yard: click to put one on the train${tin ? '' : ' (when it is in)'}. Right-click: back on your ${name}` : 'The yard: crates wait here for the next train', train: `${F.wagons.length}/${ST.trainSlots(s)} on the train: ${q.net >= 0 ? formatMoney(q.net) : `a loss of ${formatMoney(-q.net)}`} after the ${formatMoney(TS.fee)} fee. It leaves at ${ST.hourWords(TC.depart)}${u ? `. ${u} without a waybill: the office` : ''}`, crane: !F.yard.length ? 'The crane: the yard is empty' : tin ? `The crane: swing the ${F.yard.length} in the yard onto the train` : 'The crane: it loads the yard onto the train when the train is in', office: u && tin ? `${u} crate${u === 1 ? '' : 's'} on the train want${u === 1 ? 's' : ''} a waybill: click to fill it in` : 'The office: the timetable, the prices and the last train', home: `Drive back to the farm${n ? ` with ${n} crate${n === 1 ? '' : 's'}` : ''}` };
    return { vanLevel: V?.level || 0, vanCrates: n, vanSlots: S.truckSlots(s, 3), yard: F.yard.length, yardMax: ST.yardMax(s), yardBins: F.yard.map(c => !!c.bin), wagonBins: F.wagons.map(c => !!c.bin), vanBins: (V?.bed || []).map(c => !!c.bin), wagons: A?.kind === 'out' ? A.crates : F.wagons.length, wagonsN: TS.wagons, per: TS.per, trainX, next: ST.nextTrains(s, 3), hours, clock: S.clockText(s).toUpperCase(), status: tin ? `${TS.name} train in until ${ST.hourWords(TC.depart)}: ${F.wagons.length}/${ST.trainSlots(s)} crates on${u ? `, ${u} need a waybill` : ''}` : `No train in. Next: day ${ST.nextTrains(s, 1)[0]}, ${hours}`, look: playerLook(), facing: St.press ? (St.press === 'van' ? 'left' : 'right') : 'right', carrying: !!St.fly.length, fly: St.fly, hover: St.hover, tip: tips[St.hover] || null, unfiled: u, crane: !!F.crane, craneBusy: !!St.crane };
  }
  // Build 375: the police station: a spell in the cell (the clock on the wall goes round the hours), then the front desk, where
  // the bail is paid, or you go home without the vehicle (it waits in the police yard; the bail is paid at the freight bay)
  updateJail(dt) {
    const J = this.jail; J.t = (performance.now() - (J.at = J.at || performance.now())) / 1000;   // on the wall clock, whatever the frames
    const next = ph => { J.skip = false; J.at = performance.now(); J.t = 0; J.phase = ph; };   /* 685: the cutscene by phases (FREIGHT-ART.md E); a key skips the cell's wait */
    const skip = J.t > 1 && J.skip;
    if (J.phase === 'book' && (J.t > 3.6 || skip)) next('tocell'); else if (J.phase === 'tocell' && (J.t > 5.8 || skip)) { next('cell'); this.sound.play('celldoor'); }
    else if (J.phase === 'cell' && (J.t > 5 || skip)) { const slept = J.events.find(e => e.type === 'sleep'); if (slept && !S.freightVehicle(this.state)?.impound) { next('morning'); J.report = slept.report; J.events = []; } else { next('back'); this.sound.play('celldoor'); } }   // Build 380: the night already passed in the cell
    else if (J.phase === 'back' && (J.t > 6.2 || skip)) { next('desk'); this.ui.openBail(); }
    else if (J.phase === 'out' && (J.t > 2.2 || skip)) { const f = J.after; J.after = null; if (f) f(); }
    if (J.phase === 'morning' && (J.t > 7.2 || (J.t > 1 && J.skip))) { this.jail = null; this.keys.clear(); this.save(); if (J.report) this.ui.openMorning(J.report); }
  }
  // Build 380: bail not paid: the night in the cell. You sleep there; in the morning you are let go with the vehicle, less
  // the crates the police kept (the morning report says how many)
  jailNight() {
    const J = this.jail; if (!J || J.phase !== 'desk') return; this.ui.onClosePanel = null;
    if (J.together) { if (this.ui.openPanel) this.ui.closePanel(); if (J.rider) { this.runOut({ a: 'bus' }); return; } J.phase = 'wait'; this.runOut({ a: 'wait' }); return; }   // Build 381: a rider takes the bus; the driver waits for the others to go to bed
    J.phase = 'night'; if (this.ui.openPanel) this.ui.closePanel();
    const fade = document.getElementById('fade'); fade.classList.add('on'); this.sound.play('passout');
    setTimeout(() => { const report = S.sleep(this.state); this.save(); fade.classList.remove('on'); J.phase = 'morning'; J.report = report; J.events = []; J.at = performance.now(); J.t = 0; J.skip = false; }, 2400);
  }
  leaveJail(msg) {
    const J = this.jail; if (!J) return; if (J.phase === 'desk' && !J.together) { if (this.ui.openPanel?.key === 'bail') { this.ui.onClosePanel = null; this.ui.closePanel(); } J.phase = 'out'; J.at = performance.now(); J.t = 0; J.after = () => this.leaveJail(msg); return; }   /* 685: you walk out to the yard first */
    this.jail = null; this.keys.clear(); if (this.ui.openPanel?.key === 'bail') this.ui.closePanel();
    if (msg) this.ui.toast(msg); this.save();
    setTimeout(() => { for (const e of J.events) if (e.type === 'sleep') this.ui.openMorning(e.report); }, 300);   // once the desk's panel has gone
  }
  placeCarried() {
    const s = this.state, { tx, ty } = this.mouse;
    if (s.carrying === 'dcrate' && this.hit?.kind === 'whshelf') { this.interact(this.hit); return; }   // Build 398: onto a rack's shelf
    if (s.carrying === 'thing' && s.carriedThing?.kind === 'tub' && FMK.inFishMarket(s)) { if (['fishLots', 'auctioneer'].includes(this.hit?.kind)) this.interact(this.hit); else this.ui.toast('Click your pallets, the front row, to lay the fish out'); return; }   // Build 730
    if (s.carrying === 'birds') {   // Build 336: a crate of birds: into a coop, or into the barrow
      const B = s.barrow, onBarrow = B && !s.market?.at === !B.at && Math.abs(tx - Math.round(B.x)) <= 1 && Math.abs(ty - Math.round(B.y)) <= 1, coop = tileAt(s.world, tx, ty)?.obj?.kind === 'coop' && !s.market?.at;
      const r = coop ? S.releaseBirds(s, tx, ty) : onBarrow ? S.crateToBarrow(s) : { ok: false, msg: s.market?.at ? 'The butcher is down the lane on the right' : 'Click a coop to let them in, or the barrow to set the crate in it' };
      if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, tx + 0.5, ty - 0.4, '#f6c453'); this.sound.play('drop'); this.save(); } return;
    }
    if (s.carrying === 'dcrate' && S.isVanTile(s, tx, ty)) { const r = S.loadVan(s); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, tx + 0.5, ty - 0.8, '#f6c453'); this.sound.play('stake'); this.save(); } return; }   // Build 275: onto the van
    if (s.carrying === 'dcrate' && s.truck && tileAt(s.world, tx, ty)?.t === 'truck') { const r = S.loadTruck(s); if (r.msg) this.ui.toastRes(r); if (r.float) { if (!r.back) this.flyToTruck(1, null, r.b || 0); const sp = S.truckSpotOf(s, r.b || 0); this.addFloat(r.float, sp.x + 1, sp.y - 0.3, '#f6c453'); this.sound.play('stake'); this.save(); } return; }
    const r = S.placeObject(s, tx, ty); if (!r.ok) this.ui.toast(r.msg === 'Not here' ? 'Put it on open grass within reach' : r.msg);
  }
  // E: open the UI of the station you are standing by (the seed rack for now), or close an open panel.
  interactKey() {
    if (this.ui.openPanel) return this.ui.closePanel();
    if (this.sleeping || this.action || (this.state.carrying && !(this.state.carrying === 'birds' && BU.inButcher(this.state)) && !(this.state.carrying === 'thing' && FMK.inFishMarket(this.state))) || this.stairs || this.trip || this.podium) return;
    if (this.state.riding) { const s = this.state, r = S.dismountHorse(s); if (r.msg) this.ui.toastRes(r); if (r.ok) { this.addFloat(r.float, s.player.x, s.player.y - 1.2, '#f6c453'); this.sound.play('drop'); this.save(); } return; }   // Build 545: E gets you off her, wherever you are
    if (this.state.market?.at) {   // the stall, a merchant or the tent chest you stand by
      const p = this.state.player; let best = null;
      const near = (b, open) => { const cx = Math.min(Math.max(p.x, b.x), b.x + b.w), cy = Math.min(Math.max(p.y, b.y), b.y + b.h), d = Math.hypot(p.x - cx, p.y - cy); if (d < 2.4 && (!best || d < best.d)) best = { d, open }; };
      if (CR.inConcourse(this.state)) { const C1 = CR.CONC; near({ x: C1.entries.x, y: C1.entries.y - 0.5, w: C1.entries.w, h: 1.5 }, () => this.enterCourse()); near({ x: C1.tote.x, y: C1.tote.y - 0.5, w: C1.tote.w, h: 1.5 }, () => this.interact({ kind: 'bookie' })); near({ x: C1.bar.x, y: C1.bar.y - 0.5, w: C1.bar.w, h: 1.5 }, () => this.interact({ kind: 'snacks' })); if (best) best.open(); return; }   // Build 487: the concourse's counters
      if (CR.inCourse(this.state)) { const C0 = CR.COURSE; near({ x: C0.gate.x - 1, y: C0.gate.y - 0.5, w: 2, h: 1.6 }, () => this.toPost()); if (!CR.isSeated(p)) { near({ x: C0.stand.x0, y: C0.stand.front, w: C0.stand.x1 - C0.stand.x0, h: 0.8 }, () => this.interact({ kind: 'stand' })); near({ x: C0.stand.x0, y: C0.back + 0.7, w: C0.stand.x1 - C0.stand.x0, h: 0.8 }, () => this.interact({ kind: 'stand' })); near({ x: C0.stand.aisle.x0, y: C0.stand.front, w: C0.stand.aisle.x1 - C0.stand.aisle.x0, h: C0.back - C0.stand.front }, () => this.interact({ kind: 'stand' })); } if (best) best.open(); return; }   // Build 484 (488: from the stair too)
      if (BU.inButcher(this.state)) { const Bc = BU.BUTCHER.counter; near({ x: Bc.x, y: Bc.y, w: Bc.w, h: 2 }, () => this.ui.openButcher()); if (best) best.open(); return; }   // Build 333
      if (HL.inHall(this.state)) { const H = HL.HALL; near(H.counter, () => this.ui.openExchange()); near(H.bank, () => this.ui.openBank()); near(H.treasury, () => this.ui.openTreasury()); if (best) best.open(); return; }   // Build 222
      if (CZ.inVault(this.state)) { const Mn = CZ.VAULT.mine; near({ x: Mn.x - 0.7, y: Mn.y - 0.4, w: 1.4, h: 1.6 }, () => this.ui.openClock()); near(CZ.VAULT.bar, () => this.ui.openCashier()); CZ.VAULT.bj.forEach((_, i) => { const st = CZ.bjSeat(i); near({ x: st.x - 0.8, y: st.y - 0.6, w: 1.6, h: 1.4 }, () => this.ui.openBlackjack(i)); }); CZ.VAULT.pachinko.forEach((x, i) => near({ x: x - 0.6, y: 3, w: 1.2, h: 1.3 }, () => this.ui.openPachinko(i))); CZ.VAULT.plinko.forEach((x, i) => near({ x: x - 0.6, y: 3, w: 1.2, h: 1.3 }, () => this.ui.openPlinko(i))); { const Cn = CZ.VAULT.counter; near({ x: Cn.x, y: Cn.y, w: Cn.w, h: 1.8 }, () => this.ui.openPkCounter()); } if (best) best.open(); return; }   // Build 209: your stand; Build 213: your seat at a blackjack table
      if (CZ.inCellar(this.state)) {   // Build 138: down in the cellar: the wheel, the bar, the tables (Build 143: checked first, so the square's stalls are never "near" down here; the stairs you walk up)
        const Cl = CZ.CELLAR; near(Cl.rail, () => this.ui.openWheel()); near(Cl.bar, () => this.ui.openCashier());
        near(Cl.basket, () => this.ui.openBasket()); near(Cl.roots, () => this.ui.openRoots()); near(Cl.egg, () => this.ui.openEgg());
        if (best) best.open(); return;
      }
      if (this.state.icecream?.truck) { const K = MARKET.icetruck; near({ x: K.x, y: K.y, w: K.w, h: K.h + 1 }, () => this.interact({ kind: 'icetruck' })); }   // Build 545: E at the truck too
      for (const st of Object.values(MARKET.stalls)) near({ x: st.x, y: st.y, w: st.w, h: 2 }, () => st.key === 'yours' ? (this.state.market.cake && !this.ui.notMine('cake') ? this.ui.openCakeAsk() : this.state.market.caller && !this.ui.notMine('caller') ? this.ui.openOffer() : this.ui.openStall()) : this.ui.openMerchant(st.key));
      M.stallsToday(this.state).forEach((d, i) => near({ x: d.x, y: d.y, w: 2, h: 2 }, () => this.ui.openMerchant('deco' + i)));   // Build 135: every stall sells
      near({ ...MARKET.store, w: 1, h: 1 }, () => this.ui.openChest(this.state.market.store));
      if (barrowHere(this.state)) { const b = this.state.barrow; near({ x: b.x, y: b.y, w: 1, h: 1 }, () => this.ui.openChest(b.slots)); }   // Build 331: the barrow you brought
      if (S.hcartHere(this.state)) { const H = this.state.hcart; near({ x: H.x - 0.8, y: H.y - 0.8, w: 1.6, h: 0.8 }, () => this.ui.openChest(H.slots)); }   // Build 805
      if (best) best.open(); return;
    }
    const t = this.eTarget(); if (t) t.open();
  }
  // What E opens on the farm: every station with a panel, as [kind, box, open, x, y].
  eStations() {
    const s = this.state, out = [['seedrack', { ...S.objectPos(s, 'seedrack'), w: 1, h: 1 }, () => this.ui.openSeedRack()], ['crate', s.truck ? { x: -99, y: -99, w: 0, h: 0 } : BUILDINGS.crate, () => s.parcels?.length ? this.interact({ kind: 'crate', near: BUILDINGS.crate }) : this.ui.openCrate()], ['sign', BUILDINGS.sign, () => s.truck && s.parcels?.length ? this.interact({ kind: 'crate', near: BUILDINGS.sign }) : this.openSign()], ['chest', BUILDINGS.chest, () => this.ui.openChest()]];
    for (const { x, y, t } of S.chestTiles(s)) out.push(['fchest', { x, y, w: 1, h: 1 }, () => this.ui.openChest(t.obj), x, y]);
    if (barrowHere(s)) out.push(['barrow', { x: s.barrow.x, y: s.barrow.y, w: 1, h: 1 }, () => this.ui.openChest(s.barrow.slots)]);
    if (S.hcartHere(s) && !s.hcart.held) out.push(['hcart', { x: s.hcart.x - 0.8, y: s.hcart.y - 0.8, w: 1.6, h: 0.8 }, () => this.ui.openChest(s.hcart.slots)]);   // Build 805
    if (s.forklift?.mounted) out.push(['forklift', { x: s.player.x - 0.5, y: s.player.y - 0.5, w: 1, h: 1 }, () => { const r = S.mountForklift(s); if (r.float) this.sound.play('drop'); }]);
    const BP = S.objectPos(s, 'bench'); if (BP && s.carrying !== 'bench') out.push(['bench', { ...BP, w: 1, h: 1 }, () => this.ui.openBench()]);
    const CP = S.objectPos(s, 'compost'); if (CP && s.carrying !== 'compost') out.push(['compost', { ...CP, w: 1, h: 1 }, () => this.ui.openCompost()]);
    for (const B of S.placedBins(s)) if (!B.main) out.push(['compost', { x: B.x, y: B.y, w: 1, h: 1 }, () => this.ui.openCompost(B.cp), B.x, B.y]);   // Build 195: the ones bought after
    for (const Bn of S.allBenches(s)) if (!Bn.main) out.push(['bench', { x: Bn.x, y: Bn.y, w: 1, h: 1 }, () => this.ui.openBench(Bn.bench), Bn.x, Bn.y]);   // Build 762
    for (const R of S.allRacks(s)) if (!R.main) out.push(['seedrack', { x: R.x, y: R.y, w: 1, h: 1 }, () => this.ui.openSeedRack(R.rack), R.x, R.y]);
    for (const { x, y } of S.machineTiles(s, 'dryer')) out.push(['dryer', { x, y, w: 1, h: 1 }, () => this.ui.openDryer(x, y), x, y]);
    for (const { x, y, t } of S.machineTiles(s, 'picker')) if ((t.obj.level || 0) >= 1 && !S.stackedOf(t, 'planter')) out.push(['picker', { x, y, w: 1, h: 1 }, () => { const r = S.togglePeak(s, x, y); if (r.float) { this.addFloat(r.float, x + 0.5, y - 0.4, '#ffffff'); this.sound.play('switch'); this.save(); } }, x, y]);   // Build 352: E on a Picker II or III: wait for the peak, or not (on a tower, the planter's panel has it)
    for (const { x, y } of S.coopTiles(s)) out.push(['henhouse', { x, y, w: 1, h: 1 }, () => this.ui.openHenhouse(x, y), x, y]);   // Build 327
    if (s.cave?.open && !S.inCave(s)) out.push(['hatch', { x: s.cave.site.x, y: s.cave.site.y, w: 1, h: 1 }, () => this.useStairs('caveDown'), s.cave.site.x, s.cave.site.y]);   // Build 435
    if (S.inCave(s)) { out.push(['cstairs', { x: S.caveStairs.x, y: S.caveStairs.y, w: 1, h: 1 }, () => this.useStairs('caveUp'), S.caveStairs.x, S.caveStairs.y]); for (const q of S.caveShelves(s)) out.push(['cshelf', { x: q.x, y: q.y, w: 1, h: 1 }, () => this.ui.openCaveShelf(q.x, q.y), q.x, q.y]); }
    if (s.world.warehouse) out.push(['whdesk', { x: WH_DESK.x, y: WH_DESK.y, w: WH_DESK.w, h: 1 }, () => this.ui.openShopDesk(), WH_DESK.x, WH_DESK.y]);   // Build 422: E at the shop's desk, as a click
    for (const { x, y, t } of S.barnTiles(s)) out.push(['barn', { x, y, w: t.obj.big ? 2 : 1, h: t.obj.big ? 2 : 1 }, () => this.ui.openBarn(x, y), x, y]);   // Build 360 (Build 467: four tiles)
    for (const { x, y } of S.stableTiles(s)) out.push(['stable', { x, y, w: 2, h: 2 }, () => this.ui.openStable(x, y), x, y]);   // Build 477
    if (s.riding) out.push(['horse', { x: s.player.x - 0.5, y: s.player.y - 0.5, w: 1, h: 1 }, () => { const r = S.dismountHorse(s); if (r.msg) this.ui.toastRes(r); if (r.ok) { this.addFloat(r.float, s.player.x, s.player.y - 1.2, '#f6c453'); this.sound.play('drop'); this.save(); } }]);   // Build 477: E gets you off her, into a stable by you
    for (const { x, y } of S.machineTiles(s, 'planter')) { const tw = S.isTower(tileAt(s.world, x, y)); out.push(['planter', { x, y: tw ? y - 0.75 : y, w: 1, h: tw ? 1.75 : 1 }, () => this.ui.openPlanter(x, y), x, y]); }   // a tower's box starts at its top, for the E cap
    for (const { x, y } of S.stoveTiles(s)) out.push(['stove', { x, y, w: 1, h: 1 }, () => this.ui.openStove(x, y), x, y]);   // Build 242
    for (const { x, y } of S.dispatchTiles(s)) out.push(['dispatch', { x, y, w: 1, h: 1 }, () => this.ui.openDispatch(x, y), x, y]);
    for (const { x, y } of S.sugarWorksTiles(s)) out.push(['sugarworks', { x, y, w: 1, h: 1 }, () => this.ui.openSugarWorks(x, y), x, y]);   // Build 245
    for (const { x, y } of S.millTiles(s)) out.push(['mill', { x, y, w: 1, h: 1 }, () => this.ui.openMill(x, y), x, y]);   // Build 248
    for (const { x, y } of S.churnTiles(s)) out.push(['churn', { x, y, w: 1, h: 1 }, () => this.ui.openChurn(x, y), x, y]);   // Build 363
    for (const { x, y } of S.tunTiles(s)) out.push(['mashtun', { x, y, w: 1, h: 1 }, () => this.ui.openMashTun(x, y), x, y]); for (const { x, y } of S.copperTiles(s)) out.push(['copper', { x, y, w: 1, h: 1 }, () => this.ui.openCopper(x, y), x, y]);   // Build 650
    for (const { x, y } of S.objTiles(s, 'cheesevat')) out.push(['cheesevat', { x, y, w: 1, h: 1 }, () => this.ui.openCheeseVat(x, y), x, y]);   // Build 436
    if (S.inStore(s) && S.storeOpen(s)) { out.push(['icecounter', { x: STORE.x0 + 1, y: STORE.counter, w: STORE.pass - STORE.x0 - 1, h: 1 }, () => S.behindCounter(s) ? this.ui.openIceServe('store') : this.ui.openIceStore(), STORE.door, STORE.counter]); out.push(['iceboard', { x: STORE.board, y: STORE.floor0, w: 1, h: 1 }, () => this.ui.openIceBoard(), STORE.board, STORE.floor0]); }   // Build 452
    for (const { x, y } of S.objTiles(s, 'icemachine')) out.push(['icemachine', { x, y, w: 1, h: 1 }, () => this.ui.openIceMachine(x, y), x, y]);   // Build 450
    for (const { x, y } of S.crockTiles(s)) out.push(['crock', { x, y, w: 1, h: 1 }, () => this.ui.openCrock(x, y), x, y]);
    for (const { x, y } of S.bowlTiles(s)) out.push(['bowl', { x, y, w: 1, h: 1 }, () => this.ui.openBowl(x, y), x, y]);
    for (const { x, y, t } of S.factoryTiles(s)) out.push([t.obj.kind, { x, y, w: 1, h: 1 }, () => this.ui.openFactory(x, y), x, y]);   // Build 254
    for (const { x, y, t } of S.coldTiles(s)) out.push([t.obj.kind, { x, y, w: 1, h: 1 }, () => this.ui.openCold(x, y), x, y]);   // Build 252
    for (const { x, y } of S.cakeTableTiles(s)) out.push(['caketable', { x, y, w: 1, h: 1 }, () => this.ui.openCakeTable(x, y), x, y]);   // Build 835
    for (const { x, y } of S.cutboardTiles(s)) out.push(['cutboard', { x, y, w: 1, h: 1 }, () => this.ui.openCutboard(x, y), x, y]);   // Build 251
    for (const { x, y } of S.ovenTiles(s)) out.push(['oven', { x, y, w: 1, h: 1 }, () => this.ui.openOven(x, y), x, y]);
    if (s.fault) out.push(['fault', { x: s.fault.x, y: s.fault.y, w: 1, h: 1 }, () => this.ui.openFault(s.fault.x, s.fault.y), s.fault.x, s.fault.y]);   // Build 782
    for (const { x, y } of S.objTiles(s, 'easel')) out.push(['easel', { x, y, w: 1, h: 1 }, () => this.ui.openEasel(x, y), x, y]);   // Build 768
    for (const { x, y } of S.objTiles(s, 'stockboard')) out.push(['stockboard', { x, y, w: 1, h: 1 }, () => this.ui.openStockBoard(), x, y]);   // Build 734
    for (const { x, y } of S.objTiles(s, 'ksign')) out.push(['ksign', { x, y, w: 1, h: 1 }, () => { markKitchenSeen(s); this.ui.openCatalogue('kitchen'); }, x, y]);
    if (s.truck) { out.push(['board', BUILDINGS.board, () => this.ui.openCrate()]); for (const b of S.truckBays(s)) out.push(['truck', S.truckSpotOf(s, b), () => this.ui.openCrate()]); if (s.truck4?.freight) out.push(['freight', S.truckSpotOf(s, 3), () => this.ui.openFreight()]); }   // Build 375: impounded too, to pay the bail   // Build 373: E at the freight bay, its own catalogue
    return out;
  }
  // The one E would open: the station under the cursor if it is one and you are near it, else the nearest within reach.
  eTarget() {
    if (this.state.market?.at || this.sleeping || this.state.carrying) return null;
    const p = this.state.player, stations = this.eStations(), dist = b => { const cx = Math.min(Math.max(p.x, b.x), b.x + b.w), cy = Math.min(Math.max(p.y, b.y), b.y + b.h); return Math.hypot(p.x - cx, p.y - cy); };
    const h = this.hit;
    if (h) { const hov = stations.find(([key, b, , x, y]) => key === h.kind && (x === undefined || (x === h.x && y === h.y))); if (hov && dist(hov[1]) < 2.2) return { key: hov[0], b: hov[1], open: hov[2] }; }
    let best = null; for (const [key, b, open] of stations) { const d = dist(b); if (d < 2.2 && (!best || d < best.d)) best = { d, key, b, open }; }
    return best;
  }
  // Build 717: Pond plan, from the catalogue: the farm's owner marks tiles; Enter digs them tonight, paid by the tile
  markPond(tx, ty) { const s = this.state, i = ty * s.world.w + tx; if (this.pondMarks.has(i)) { this.pondMarks.delete(i); this.sound.play('move'); return; } const why = S.pondMarkWhy(s, tx, ty); if (why) { this.ui.toast(why, 'warn'); return; } this.pondMarks.add(i); this.sound.play('move'); }
  startPondPlan() { if (this.guest) { this.ui.closePanel(); this.guest.link.send({ t: 'pond' }); return; }   /* Build 756: a guest marks it out on their own screen; the host digs it */ if (this.state.market?.at) { this.ui.toast('Plan the pond at the farm.', 'warn'); return; } this.landMode = false; this.pondMode = true; this.pondMarks.clear(); }   /* 720: the banner says how, no toast over it */
  digMarked() { if (this.coop?.visiting) { this.coop.input('pond', { tiles: [...this.pondMarks] }); this.pondMode = false; this.pondMarks.clear(); return; } const s = this.state, r = S.pondDig(s, [...this.pondMarks]); this.ui.toastRes(r); if (!r.ok) return; const first = [...this.pondMarks][0]; this.pondMode = false; this.pondMarks.clear(); this.sound.play('stake'); this.addFloat(r.float, first % s.world.w + 0.5, Math.floor(first / s.world.w), '#f6c453'); this.coop?.markDirty(); this.save(); }
  // Build 718: which ponds have water going in (a fed inlet and room, or a drain letting it through), worked out once a second for the drawing
  pondFlowMap() { const d0 = dr => dr.length ? dr[0].y * this.state.world.w + dr[0].x : -1, k = Math.floor(performance.now() / 1000); if (this._pondFlow?.k === k && this._pondFlow.rev === this.state.pipeRev) return this._pondFlow; const s = this.state, pour = new Set(), drainOn = new Set(); for (const P of S.pondsOf(s)) { const Wt = S.pondWater(s, P), fedIn = S.pondInlets(s, P).some(q => q.fed), dr = S.pondDrains(s, P); const full = Wt.fill >= 0.999; if (fedIn && (!full || dr.length)) for (const i of P.tiles) pour.add(i); if (full && (fedIn || s.world.tiles[d0(dr)]?.obj?.over)) for (const d of dr) drainOn.add(d.y * s.world.w + d.x); } this._pondFlow = { k, rev: this.state.pipeRev, pour, drainOn }; return this._pondFlow; }
  // Build 723: the fish swimming, each at its own depth; where it swims is the drawing's (state.fish keeps only which pond it is in)
  drawPondFish(ctx, now, cx, cy) {
    const s = this.state, w = s.world, list = s.fish || []; if (s.market?.at) return;   /* 728: drawn with no fish too, for the ice and the mats */ const u = CONFIG.scale, dt = Math.min(50, now - (this._fishT || now)); this._fishT = now; this.fishVis = this.fishVis || new Map();
    const isP = (tx, ty) => tileAt(w, tx, ty)?.t === 'pond', open = (px, py) => { const tx = Math.floor(px / 16), ty = Math.floor(py / 16); if (!isP(tx, ty)) return false; const fx = px - tx * 16, fy = py - ty * 16; if (fx < 5 && !isP(tx - 1, ty)) return false; if (fx > 10 && !isP(tx + 1, ty)) return false; if (fy < 10 && !isP(tx, ty - 1)) return false; if (fy > 11 && !isP(tx, ty + 1)) return false; return true; };
    const seen = new Set(), draw = [];
    for (const f of list) { if (f.at == null) continue; seen.add(f.id); let v = this.fishVis.get(f.id); const ax = f.at % w.w, ay = Math.floor(f.at / w.w);
      if (!v || !isP(Math.floor(v.x / 16), Math.floor(v.y / 16))) { v = { x: ax * 16 + 8, y: ay * 16 + 11, a: Math.random() * 6.28, turn: 0, depth: Math.random(), dT: Math.random(), wig: Math.random() * 8, hand: Math.random() < 0.5 ? 1 : -1, sp: 0.04 + Math.random() * 0.03 }; this.fishVis.set(f.id, v); }
      const pel = (this.pellets || []).find(q => q.by === f.id); if (pel && !f.dead) { const ta = Math.atan2(pel.y - v.y, pel.x - v.x); let dd = ta - v.a; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); v.a += Math.max(-0.004 * dt, Math.min(0.004 * dt, dd)); v.dT = 0; v.depth = Math.max(0, v.depth - 0.0006 * dt); if (Math.hypot(pel.x - v.x, pel.y - v.y) < 3 && v.depth < 0.15) { (this.netRings = this.netRings || []).push({ x: pel.x, y: pel.y, t0: performance.now() }); this.pellets.splice(this.pellets.indexOf(pel), 1); v.dT = Math.random(); } }   /* 725: up for its pellet */
      if (!f.dead && !pel) { v.turn += (Math.random() - 0.5) * 0.0005 * dt; v.turn *= 0.97; v.a += v.turn * dt * 0.05; if (Math.random() < dt / 9000) v.dT = Math.random(); v.depth += Math.max(-0.00012 * dt, Math.min(0.00012 * dt, v.dT - v.depth)); }
      if (!f.dead) {
        const fry = S.fishBand(f) === 'fry', ahead = fry ? 4 : 7; if (!open(v.x + Math.cos(v.a) * ahead, v.y + Math.sin(v.a) * ahead)) v.a += 0.0035 * dt * v.hand; else { v.x += Math.cos(v.a) * v.sp * (fry ? 1.4 : 1) * dt * 0.06; v.y += Math.sin(v.a) * v.sp * (fry ? 1.4 : 1) * dt * 0.06; }
        v.wig = (v.wig + dt * (pel ? 0.014 : 0.007) * (1 + v.sp * 4)) % 8; } else v.depth = 0;
      draw.push([f, v]); }
    for (const id of [...this.fishVis.keys()]) if (!seen.has(id) && !(this.netGhosts || []).some(G => G.f.id === id)) this.fishVis.delete(id);
    draw.sort((a, b) => b[1].depth - a[1].depth);
    const spr = (f, v) => { const L = fishLook(f), band = S.fishBand(f), dir = ((Math.round(v.a / (Math.PI * 2) * 32) % 32) + 32) % 32, sc = band === 'fry' ? 0.5 : band === 'small' ? 0.7 : 0.85 + 0.3 * f.size, key = `${f.k}|${f.pattern}|${Object.keys(f.traits || {}).join('')}|${Math.round(L.h / 12)}|${Math.round(L.l * 10)}`;
      return band === 'fry' ? fishFry(dir, f.k, L) : fishTop(L, key, Math.round(sc * 10) / 10, dir, Math.floor(v.wig)); };
    /* 727 (Cillian: the fish looked like ghosts, out of the water): they are drawn only inside the water, never over the lip or the far wall, and the water
       colours them by how deep they swim instead of letting them show through; their shadows lie close under them, fainter */
    const wr = [];   /* 728: each water rect, for the ice and the mats over it */
    ctx.save(); ctx.beginPath(); { const TS = 16 * u, x0 = Math.floor(cx / TS) - 1, y0 = Math.floor(cy / TS) - 1, x1 = Math.ceil((cx + ctx.canvas.width) / TS) + 1, y1 = Math.ceil((cy + ctx.canvas.height) / TS) + 1;
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { const t = tileAt(w, tx, ty); if (t?.t !== 'pond' || !(t.pw >= 1)) continue; const f4 = Math.min(4, Math.max(1, Math.ceil(t.pw / CONFIG.fish.litres * 4))), l = isP(tx - 1, ty) ? 0 : 3, r = isP(tx + 1, ty) ? 16 : 13, tp = isP(tx, ty - 1) ? 0 : 3 + Math.max(2, 5 - f4), bt = isP(tx, ty + 1) ? 16 : 13;
        ctx.rect(Math.round((tx * 16 + l) * u - cx), Math.round((ty * 16 + tp) * u - cy), (r - l) * u, (bt - tp) * u); wr.push({ tx, ty, X0: tx * 16 + l, Y0: ty * 16 + tp, w: r - l, h: bt - tp, N: !isP(tx, ty - 1), S: !isP(tx, ty + 1), W: !isP(tx - 1, ty), E: !isP(tx + 1, ty), mat: !!t.mat, ice: S.tileIced(s, t) }); } }
    ctx.clip();
    const tintC = this._fishTint || (this._fishTint = document.createElement('canvas')), tint = (im, c, k) => { if (tintC.width < im.width) tintC.width = im.width; if (tintC.height < im.height) tintC.height = im.height; const X = tintC.getContext('2d'); X.clearRect(0, 0, tintC.width, tintC.height); X.drawImage(im, 0, 0); X.globalCompositeOperation = 'source-atop'; const [h, sa, l] = waterCol(c); X.fillStyle = `hsla(${Math.round(h)},${Math.round(sa * 100)}%,${Math.round(l * 100 - 4)}%,${k.toFixed(2)})`; X.fillRect(0, 0, im.width, im.height); X.globalCompositeOperation = 'source-over'; return tintC; };
    for (const [f, v] of draw) { const t = tileAt(w, Math.floor(v.x / 16), Math.floor(v.y / 16)), c = t?.pc ?? 100, seenFloor = Math.max(0, (c - 35) / 65); if (seenFloor <= 0 || f.dead || t?.mat) continue; const im = spr(f, v), off = (1 + (1 - v.depth) * 3) * u;
      ctx.globalAlpha = 0.13 * seenFloor; ctx.filter = 'brightness(0)'; ctx.drawImage(im, Math.round(v.x * u - cx - im.width * u / 2 + off), Math.round(v.y * u - cy - im.height * u / 2 + off * 0.8), im.width * u, im.height * u); ctx.filter = 'none'; }   /* shadows on the floor, only where it shows */
    for (const [f, v] of draw) { const t = tileAt(w, Math.floor(v.x / 16), Math.floor(v.y / 16)); if (t?.mat) continue; const c = t?.pc ?? 100, murk = 0.35 + (1 - c / 100) * 3.2, im0 = spr(f, v), k = Math.min(0.85, 1 - Math.exp(-(0.3 + v.depth * murk))), im = f.dead ? im0 : tint(im0, c, k);
      ctx.globalAlpha = f.dead ? 0.9 : Math.max(0, Math.min(0.95, 1.7 * Math.exp(-v.depth * murk))); if (f.dead) ctx.filter = 'grayscale(1) brightness(1.5)'; ctx.drawImage(im, 0, 0, im0.width, im0.height, Math.round(v.x * u - cx - im0.width * u / 2), Math.round(v.y * u - cy - im0.height * u / 2), im0.width * u, im0.height * u); ctx.filter = 'none'; }
    ctx.globalAlpha = 1; this.drawPondCovers(ctx, wr, cx, cy);
    ctx.restore(); ctx.globalAlpha = 1;
    /* 725: the pellets drift out on the surface; each, once it has landed, is claimed by the nearest fish not already after one; uneaten they sink in 12 s */
    this.pellets = (this.pellets || []).filter(q => { q.t += dt; if (q.t < 0) return true; const nx = q.x + q.vx * dt, ny = q.y + q.vy * dt; if (open(nx, ny)) { q.x = nx; q.y = ny; } q.vx *= 0.9995; q.vy *= 0.9995; if (q.t > 600 && q.by == null) { const near = draw.filter(([f]) => !f.dead && S.fishBand(f) !== 'fry' && !this.pellets.some(o => o.by === f.id)).sort((a, b) => Math.hypot(a[1].x - q.x, a[1].y - q.y) - Math.hypot(b[1].x - q.x, b[1].y - q.y))[0]; if (near) q.by = near[0].id; } if (q.t > 12000) return false; ctx.globalAlpha = q.t > 9000 ? Math.max(0, 1 - (q.t - 9000) / 3000) : 1; ctx.fillStyle = '#e8d8a8'; ctx.fillRect(Math.round(q.x * u - cx), Math.round(q.y * u - cy), u, u); ctx.globalAlpha = 1; return true; });
    /* the netted: swimming to the edge, then the leap into the tub, the splash where it left the water */
    const nowP = performance.now(); this.netGhosts = (this.netGhosts || []).filter(G => { const v = this.fishVis.get(G.f.id) || { a: 0, wig: 0, depth: 0 }, L = fishLook(G.f), sc = 0.85 + 0.3 * G.f.size;
      if (!G.leap) { const dx = G.ex - G.x, dy = G.ey - G.y, dd = Math.hypot(dx, dy); if (dd < 2 || nowP - G.t0 > 1600) { G.leap = nowP; (this.netRings = this.netRings || []).push({ x: G.ex, y: G.ey, t0: nowP }); } else { G.x += dx / dd * Math.min(dd, dt * 0.012); G.y += dy / dd * Math.min(dd, dt * 0.012); v.a = Math.atan2(dy, dx); v.wig = (v.wig + dt * 0.02) % 8; }
        const dir = ((Math.round(Math.atan2(G.ey - G.y, G.ex - G.x) / (Math.PI * 2) * 32) % 32) + 32) % 32, im = fishTop(L, `net${G.f.id}`, Math.round(sc * 10) / 10, dir, Math.floor(v.wig || 0)); ctx.globalAlpha = 0.9; ctx.drawImage(im, Math.round(G.x * u - cx - im.width * u / 2), Math.round(G.y * u - cy - im.height * u / 2), im.width * u, im.height * u); ctx.globalAlpha = 1; return true; }
      const k = Math.min(1, (nowP - G.leap) / 450), lx = G.ex + (G.tx - G.ex) * k, ly = G.ey + (G.ty - G.ey) * k - Math.sin(k * Math.PI) * 12, dir = ((Math.round(Math.atan2(G.ty - G.ey, G.tx - G.ex) / (Math.PI * 2) * 32) % 32) + 32) % 32, im = fishTop(L, `net${G.f.id}`, Math.round(sc * 10) / 10, dir, 3);
      ctx.drawImage(im, Math.round(lx * u - cx - im.width * u / 2), Math.round(ly * u - cy - im.height * u / 2), im.width * u, im.height * u); if (k >= 1) { this.tubFlash = { x: G.tub.x, y: G.tub.y, held: G.held, until: nowP + 1400 }; return false; } return true; });
    this.netRings = (this.netRings || []).filter(R => { const k = (nowP - R.t0) / 900; if (k >= 1) return false; ctx.fillStyle = `rgba(235,250,248,${(0.7 * (1 - k)).toFixed(2)})`; const r = 1.5 + k * 7; for (let a = 0; a < 28; a++) ctx.fillRect(Math.round((R.x + Math.cos(a / 28 * Math.PI * 2) * r) * u - cx), Math.round((R.y + Math.sin(a / 28 * Math.PI * 2) * r * 0.55) * u - cy), u, u); return true; });
    ctx.globalAlpha = 1;
  }
  // Build 728 (mocked and agreed with Cillian 26 Dec): over each water rect, ice in winter (nearly opaque, the fish a shadow under it, a crack
  // here and there, snow against the far wall; no streaks), or the reed mats (one woven layer, a seam every two tiles, snow on it in winter)
  drawPondCovers(ctx, wr, cx, cy) {
    const u = CONFIG.scale, P = (x, y, w2, h2, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x * u - cx), Math.round(y * u - cy), Math.ceil(w2 * u), Math.ceil(h2 * u)); }, snow = S.isWinter(this.state);
    const CR = [[[2, 5], [5, 6], [7, 9], [8, 12]], [[10, 3], [9, 6], [11, 8]], [[3, 11], [6, 10], [9, 11], [12, 9]]], DR = [[[2, 3, 7, 0], [1, 4, 9, 1], [9, 11, 4, 1]], [[6, 2, 5, 0], [4, 3, 8, 1], [1, 12, 5, 1]], [[8, 6, 6, 0], [7, 7, 8, 1], [2, 9, 3, 1]], [[3, 8, 5, 0], [2, 9, 7, 1]]];
    for (const q of wr) { const { X0, Y0, w: w2, h: h2, tx, ty } = q, v = (tx * 3 + ty * 5) % 3;
      if (q.mat) { P(X0, Y0, w2, h2, '#c8a860'); for (let y = Y0 + 1; y < Y0 + h2; y += 2) P(X0, y, w2, 1, '#b89650');
        for (let x = X0; x < X0 + w2; x++) { if (x % 5 === 0) P(x, Y0, 1, h2, '#9a7a44'); if (x % 32 === 0) { P(x, Y0, 1, h2, '#7a5a30'); P(x + 1, Y0, 1, h2, '#dcc07a'); } }
        if (q.N) P(X0, Y0, w2, 1, '#6a4a24'); if (q.W) P(X0, Y0, 1, h2, '#6a4a24'); if (q.S) P(X0, Y0 + h2 - 1, w2, 1, '#a88a48'); if (q.E) P(X0 + w2 - 1, Y0, 1, h2, '#8a6a3a');
        if (snow) for (const [dx, dy, dw, lo] of DR[(tx * 5 + ty * 3) % 4]) { const a = Math.max(X0, tx * 16 + dx), b = Math.min(X0 + w2, tx * 16 + dx + dw), yy = ty * 16 + dy; if (b > a && yy >= Y0 && yy < Y0 + h2) P(a, yy, b - a, 1, lo ? '#e2eaee' : '#f4f8fa'); } }
      else if (q.ice) { P(X0, Y0, w2, h2, 'rgba(212,230,236,0.95)'); const MO = [[3, 4, 5, 3], [9, 9, 4, 3]][v % 2]; P(Math.max(X0, tx * 16 + MO[0]), Math.max(Y0, ty * 16 + MO[1]), MO[2], MO[3], 'rgba(190,214,222,0.6)');
        if ((tx + ty) % 2 === 0) { const cr = CR[v]; for (let k = 0; k + 1 < cr.length; k++) { const [ax, ay] = cr[k], [bx, by] = cr[k + 1], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)); for (let i = 0; i <= n; i++) { const px = tx * 16 + Math.round(ax + (bx - ax) * i / n), py = ty * 16 + Math.round(ay + (by - ay) * i / n); if (px >= X0 && px < X0 + w2 && py >= Y0 && py < Y0 + h2) P(px, py, 1, 1, '#9fbfca'); } } }
        if (q.N) { P(X0, Y0, w2, 2, '#f4f8fa'); for (let x = 0; x < w2; x += 3) P(X0 + x, Y0 + 2, 2, 1, '#f4f8fa'); } if (q.W) P(X0, Y0, 1, h2, '#f4f8fa'); if (q.S) P(X0, Y0 + h2 - 1, w2, 1, '#b8d0d8'); } }
  }
  // Build 724: a netted fish, shown: it swims to the edge nearest the tub, leaps in with a splash, and the tub flashes (the save already has it in the tub)
  feedShow(fx, fy) { const s = this.state, side = S.feederSide(s, fx, fy), d = feederDrop(side), x0 = fx * 16 - 16 + d.x, y0 = fy * 16 - 16 + d.y; this.pellets = this.pellets || []; for (let i = 0; i < 6; i++) { const a = (side === 'W' ? 0 : side === 'E' ? Math.PI : side === 'N' ? Math.PI / 2 : -Math.PI / 2) + (Math.random() - 0.5) * 2.2; this.pellets.push({ x: x0, y: y0, vx: Math.cos(a) * (0.004 + Math.random() * 0.006), vy: Math.sin(a) * (0.003 + Math.random() * 0.004), t: -i * 220, by: null }); } }   // Build 725
  netShow(f, tub, px, py) {
    const v = this.fishVis?.get(f.id), s = this.state, tx = tub?.held ? s.player.x * 16 : tub.x * 16 + 8, ty = tub?.held ? s.player.y * 16 - 10 : tub.y * 16 + 6; if (!v) return;
    const isP = (a, b) => tileAt(s.world, Math.floor(a / 16), Math.floor(b / 16))?.t === 'pond'; let ex = v.x, ey = v.y; const d = Math.hypot(tx - v.x, ty - v.y) || 1; for (let k = 0; k < d; k += 2) { const ax = v.x + (tx - v.x) * k / d, ay = v.y + (ty - v.y) * k / d; if (!isP(ax, ay)) break; ex = ax; ey = ay; }
    (this.netGhosts = this.netGhosts || []).push({ f, x: v.x, y: v.y, ex: ex - (tx - v.x) / d * 4, ey: ey - (ty - v.y) / d * 4, tx, ty, t0: performance.now(), leap: null, held: !!tub.held, tub });
  }
  feedDawn() { const s = this.state, d = S.dayOf(s), h = S.hourOf(s); if (h < 6 || h >= 9 || this._fedDawn === d || s.market?.at) return; this._fedDawn = d; for (const { x, y, t } of S.objTiles(s, 'fishfeeder')) if (S.fishFeedIn(t.obj) > 0 && !this.feederShut(x, y)) this.feedShow(x, y); }
  feederShut(x, y) { const s = this.state; for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const q = tileAt(s.world, x + dx, y + dy); if (q?.t === 'pond') { if (q.mat) return 'mat'; if (S.tileIced(s, q)) return 'ice'; } } return ''; }   // Build 728: no pellets onto ice or mats   // Build 725: the morning's feed, seen
  pondPouring(x, y) { return this.pondFlowMap().pour.has(y * this.state.world.w + x); }
  pondDrainFlowing(x, y) { return this.pondFlowMap().drainOn.has(y * this.state.world.w + x); }
  openSign() { markCatalogueSeen(this.state); this.ui.openCatalogue(); }
  // Left click: hotbar slot → select; rack → take tools; well → fill the can; soil → use the selected tool (animated).
  click() {
    const s = this.state, { tx, ty } = this.mouse;
    if (this.action || this.sleeping || this.ui.openPanel) return;
    if (this.pondMode && !this.guest && !s.market?.at) { this.markPond(tx, ty); return; }   // Build 717: a click marks a tile, again unmarks it
    if (tileAt(s.world, tx, ty)?.t === 'pond' && !s.carrying && !s.market?.at && !(this.hotbarItem()?.kind === 'tool' && this.hotbarItem()?.tool === 'can') && this.hotbarItem()?.kind !== 'pondmat') { this.ui.openPond(tx, ty); return; }   // Build 723: the pond's panel
    if (this.landMode && !s.market?.at && buyableChunks(s.world).some(q => { const c = chunkOfTile(tx, ty); return q.cx === c.cx && q.cy === c.cy; })) {   // claim a highlighted plot with a deed; Build 236: a click anywhere else works as usual
      const c = chunkOfTile(tx, ty), r = S.claimLand(s, c.cx, c.cy);
      this.ui.toastRes(r); if (r.ok) { this.landMode = s.deeds > 0; this.coop?.markDirty(); this.save(); const o = chunkOrigin(c.cx, c.cy); this.addFloat('Yours', o.x + CHUNK / 2, o.y + CHUNK / 2, '#f6c453'); this.sound.play('stake'); }
      return;
    }
    const it = this.hotbarItem();
    if (it?.kind === 'snowball' && !s.market?.at) { if (Math.hypot(tx + 0.5 - s.player.x, ty + 0.5 - s.player.y) > CONFIG.xmas.snow.range) { this.ui.toast('Too far to throw', 'warn'); return; } this.throwSnow(tx + 0.5, ty + 0.5); return; }   /* Build 644 */
    if (this.hit?.hoe) {   // Build 207: with the hoe, a machine is picked up into a pocket, not opened
      const h = this.hit; if (!S.inReach(s, h.x, h.y)) return this.ui.toast('Too far', 'warn');
      const r = S.useItem(s, this.selected, h.x, h.y); if (r.msg) this.ui.toastRes(r); if (r.float) this.addFloat(r.float, h.x + 0.5, h.y, '#ffffff'); if (r.ok) { this.holdLift = true; this.sound.play('pickup'); this.save(); } return;
    }
    if (this.hit && this.interact(this.hit)) return;
    if (s.market?.at) return;
    const b = buildingAt(s.world, tx, ty);
    if (b === 'house') return this.ui.toast(it && it.kind !== 'tool' ? 'Not on the house: set it on open ground' : 'The door is on the porch.', it && it.kind !== 'tool' ? 'warn' : '');
    if (b) { if (it && it.kind !== 'tool') this.ui.toast(`Not on the ${({ rackHoe: 'tool rack', rackCan: 'tool rack', seedrack: 'seed rack', chest: 'chest', well: 'well', sign: 'signpost', crate: 'crate', roadsign: 'road sign', board: 'board', bench: 'bench', compost: 'compost bin' })[b] || b}: set it on open ground`, 'warn'); return; }   /* Build 738 (Cillian: no word at all by the house) */
    if (!it) return;
    if (!S.inReach(s, tx, ty)) return this.ui.toast('Too far', 'warn');
    const t = S.cropAnchor(s, tx, ty)?.t || tileAt(s.world, tx, ty);   /* Build 567: a tree's part bed reads as its anchor */
    if (it.kind === 'tool' && it.tool === 'hoe') {
      if (t?.obj || t?.path || t?.kfloor || (t?.pipe && !t.tilled) || (t?.line && !t.tilled) || t?.belt) { const r = S.useItem(s, this.selected, tx, ty); if (r.msg) this.ui.toastRes(r); if (r.float) this.addFloat(r.float, tx + 0.5, ty, '#ffffff'); if (r.ok) { this.holdLift = true; this.sound.play('pickup'); this.save(); this.lastHoldKey = tx + ',' + ty; } return; }   // the hoe lifts a machine, a pipe, a line or a belt at once (Build 174: and holding on doesn't then till the bare tile)
      if (t?.crop?.dead) return this.startAction('wither', tx, ty, S.hoeSeconds(s));                                  // clear a withered plant
      if (t?.tilled && !t.crop && S.moistureOf(t) > CONFIG.soil.soggyAbove) return this.startAction('drain', tx, ty, S.hoeSeconds(s));   // turn a waterlogged bed
      if (t?.tilled && t.crop && S.moistureOf(t) > CONFIG.soil.soggyAbove) return this.startAction('drain', tx, ty, S.hoeSeconds(s));
      if (t?.crop && t.crop.growth >= 100) return this.ui.toast('Ripe: pick it by hand first');
      if (t?.crop) return this.startAction('pull', tx, ty, S.hoeSeconds(s) * 2);                                        // dig up a living plant (a regrowing bed can be moved)
      if (t?.tilled && !t.crop) return this.startAction('flatten', tx, ty, S.hoeSeconds(s));                             // flatten an empty bed back to grass
      if (!t || t.t !== 'grass' || t.track || t.tilled || t.crop || isTree(s.world, tx, ty)) return this.ui.toast('');
      return this.startAction('hoe', tx, ty, S.hoeSeconds(s));
    }
    if (it.kind === 'tool' && it.tool === 'can') { if (!t?.tilled) return this.ui.toast('Only tilled soil takes water'); if (s.can.water <= 0) return this.ui.toast('The can is empty. Fill it at the well.'); return this.startAction('water', tx, ty, CONFIG.actions.waterSeconds); }
    if (it.kind === 'seed') { if (!t?.tilled) return this.ui.toast('Till the soil first'); if (t.crop) return this.ui.toast(''); return this.startAction('plant', tx, ty, CONFIG.actions.plantSeconds); }
    if (S.ridesBelt(it) && t?.belt && !t.obj) return this.beltPut(tx, ty);   // Build 179
    const r = S.useItem(s, this.selected, tx, ty); if (r.msg) this.ui.toastRes(r); if (r.float) this.addFloat(r.float, tx + 0.5, ty, '#ffffff');
    if (r.ok && it.kind === 'fert') this.sound.play('fertilise');
    if (r.ok) this.firstHow(it.kind);   // Build 363: the first of each, its how-to card (it was never called)
    { const snd = { mill: 'pumpSet', crock: 'drop', bowl: 'drop', cutboard: 'drop', fridge: 'pumpSet', freezer: 'pumpSet', kettle: 'pumpSet', packer: 'pumpSet', mixer: 'pumpSet', proofer: 'pumpSet', tunnel: 'pumpSet', vat: 'pumpSet', chopper: 'pumpSet', oven: 'pumpSet', fueltank: 'pumpSet', kfloor: 'post', path: 'post', lamp: 'stake', sugarworks: 'pumpSet', stove: 'pumpSet', dispatch: 'drop', ksign: 'stake', sprinkler: 'sprinklerSet', pipe: 'pipeLay', pump: 'pumpSet', generator: 'pumpSet', line: 'post', belt: 'beltLay', picker: 'pumpSet', planter: 'pumpSet', hopper: 'pumpSet', pusher: 'pumpSet', dryer: 'pumpSet', splitter: 'pipeLay', filter: 'pipeLay', dcrate: 'stake', fuel: 'fuelPour', chest: 'drop' }[it.kind]; if (r.ok && snd) { this.sound.play(snd); this.save(); } if (r.ok) this.firstHow(it.kind); }
  }
  hotbarItem() { return this.state.inventory.slots[this.selected]; }
  placeBarrowFor(b, p) { placeBarrow(b, p); }   // Build 287: for a guest pushing it
  // Build 284: the cursor in world tiles (a guest sends it; scale can differ between screens), and back to this screen's pixels
  worldMouse() { return { x: (this.mouse.x + this.cam.x) / T, y: (this.mouse.y + this.cam.y) / T }; }
  guestMouse(wx, wy) { return { x: wx * T - this.cam.x, y: wy * T - this.cam.y, tx: Math.floor(wx), ty: Math.floor(wy), inside: true }; }
  // Everything clickable that is not a soil tile: a rect to highlight (world px, 16 per tile) and a prompt.
  interactables() {
    if (this.state.market?.at) return this.marketInteractables();
    if (S.inCave(this.state)) return this.caveInteractables();   // Build 435
    const s = this.state, B = BUILDINGS, it = this.hotbarItem(), h = S.hourOf(s), out = [];
    const towerH = (x, y) => S.isTower(tileAt(s.world, x, y)) ? 28 : 20;   // a tower stands taller, so does the place you click it
    const H = B.house, hb = (H.y + H.h + 1) * 16 - 120;
    if (S.inStore(s) && S.storeOpen(s)) { const C = STORE.counter, n = S.storeTubs(s); out.push({ kind: 'icecounter', near: { x: STORE.x0 + 1, y: C - 1, w: STORE.pass - STORE.x0 - 1, h: 3 }, rect: [(STORE.x0 + 1) * 16, (C + 1) * 16 - 24, (STORE.pass - STORE.x0 - 1) * 16, 24], label: `The counter · ${n} ${n === 1 ? 'tub' : 'tubs'} in the freezers  (E: open)` }); out.push({ kind: 'iceboard', near: { x: STORE.board, y: STORE.floor0, w: 1, h: 1 }, rect: [STORE.board * 16, (STORE.floor0 + 1) * 16 - 28, 16, 28], label: 'The menu board: machines, freezers  (E: open)' }); out.push({ kind: 'storeExit', near: { x: STORE.door, y: STORE.front - 1, w: 1, h: 2 }, rect: [STORE.door * 16, STORE.front * 16, 16, 16], label: 'Out to the market' }); }   // Build 452
    out.push({ kind: 'house', near: H, rect: [H.x * 16 + 37, hb + 68, 18, 40], label: h >= 18 || h < CONFIG.time.wakeHour ? 'Sleep' : 'Sleep after 6pm' });
    if (s.cave) { const K = s.cave, x = K.site.x, y = K.site.y; out.push({ kind: K.open ? 'hatch' : 'cavesite', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, y * 16 - 4, 16, 20], label: K.open ? 'Down to the ageing cave' : `The ageing cave: ready on day ${K.ready}` }); }   // Build 435
    const W = B.well;
    out.push({ kind: 'well', near: W, rect: [W.x * 16 - 4, (W.y + 1) * 16 - 32, 24, 32], label: it?.tool === 'can' ? (s.can.water >= s.can.capacity ? 'The can is full' : 'Draw water (brackish)') : !it ? 'Drink (brackish)' : 'Hold the can to draw water' });   // Build 349
    for (const [key, tool, name] of [['rackHoe', 'hoe', 'hoe'], ['rackCan', 'can', 'watering can']]) { if (s.carrying === key) continue; const R = { ...S.objectPos(s, key), w: 1, h: 1 }; out.push({ kind: key, near: R, rect: [R.x * 16 + 2, (R.y + 1) * 16 - 20, 12, 20], label: (() => { const on = S.rackHold(s)[key], nm = t => t === 'can' ? 'watering can' : 'hoe'; return (it?.kind === 'tool' && !on ? `Hang up the ${nm(it.tool)}` : on ? `Take the ${nm(on)}` : 'Empty rack') + '  (hold: pick up)'; })() }); }   /* Build 751: either rack, either tool */
    for (const SR of S.allRacks(s)) { const rack = SR.rack, ready = S.seedRackReady(s, rack);   // Build 195: every rack; one bought after lifts with the hoe
      out.push({ kind: 'seedrack', x: SR.x, y: SR.y, unit: rack, extra: !SR.main, near: { x: SR.x, y: SR.y, w: 1, h: 1 }, rect: [SR.x * 16 + 1, (SR.y + 1) * 16 - 26 + 2, 14, 24], label: (ready ? 'Take the seeds' : it?.kind === 'crop' ? (rack.trays.some(t => !t.item) ? 'Dry it for seeds' : 'Trays busy') : S.activeTray(s, rack) ? 'Drying: take it back' : 'Needs a crop') + '  (E: open, hold: pick up)' }); }   /* 618 */
    const Cr = B.crate, full = S.crateCount(s) >= s.crate.capacity, parcels = s.parcels?.length || 0;
    if (!s.truck) out.push({ kind: 'crate', near: Cr, rect: [Cr.x * 16 - 1, (Cr.y + 1) * 16 - 16, 18, 16], label: parcels ? `Collect ${parcels === 1 ? 'the parcel' : parcels + ' parcels'}` : it?.kind === 'crop' || S.SELLABLE.includes(it?.kind) ? (full ? 'Crate is full' : it.kind === 'crop' ? 'Drop in the crate' : `Sell second-hand for ${formatMoney(S.secondHand(it))} each`) : S.crateCount(s) ? (s.crate.pickups && S.hourOf(s) < CONFIG.crate.middayHour ? 'Collected at noon' : 'Collected tonight') : 'Needs a crop' });
    for (const { x, y, bench: b, main } of S.allBenches(s)) if (!main || s.carrying !== 'bench') out.push({ kind: 'bench', x, y, unit: b, extra: !main, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 26 + 2, 16, 24], label: ((b.result || b.result2) ? 'Take the seeds' : b.running ? 'Breeding, results in the morning' : b.a && b.b ? 'Ready to breed' : 'Breeding bench') + '  (E: open, hold: pick up)' });   // Build 762: every bench
    for (const CP of S.placedBins(s)) { const cp = CP.cp;   // Build 195: every bin
      out.push({ kind: 'compost', x: CP.x, y: CP.y, unit: cp, extra: !CP.main, near: { x: CP.x, y: CP.y, w: 1, h: 1 }, rect: [CP.x * 16, (CP.y + 1) * 16 - 20 + 1, 16, 19], label: (cp.ready ? (it && it.kind !== 'fert' ? 'Compost ready: empty hands to take it' : 'Take the compost') : cp.running ? 'Rotting down, ready by morning' : S.compostable(s, it) ? (S.compostCount(s, cp) >= S.compostCap(s) ? 'The bin is full' : 'Drop it in') : 'Compost bin') + '  (E: open, hold: pick up)' }); }
    if (forkHere(s)) out.push(this.forkHit(s));
    if (S.hcartHere(s)) out.push(this.hcartHit(s, it));   // Build 805
    if (barrowHere(s)) out.push(this.barrowHit(s, it));
    const Ch = B.chest; out.push({ kind: 'chest', near: Ch, rect: [Ch.x * 16 - 1, (Ch.y + 1) * 16 - 15, 18, 15], label: it && it.kind !== 'tool' ? `Put away  (E: open)` : 'Chest  (E: open)' });
    for (const { x, y, t } of S.chestTiles(s)) out.push({ kind: 'fchest', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16 - 1, (y + 1) * 16 - 15, 18, 15], label: (it && it.kind !== 'tool' ? 'Put away' : t.obj.label?.text ? `Field chest "${t.obj.label.text}"` : 'Field chest') + '  (E: open, hold: pick up)' });
    if (!(it?.kind === 'tool' && it.tool === 'hoe')) for (const { x, y, t } of S.generatorTiles(s)) { const big = S.isStation(t.obj); out.push({ kind: 'generator', x, y, near: { x, y, w: big ? 2 : 1, h: big ? 2 : 1 }, rect: big ? [x * 16, (y + 2) * 16 - 40, 32, 40] : [x * 16, (y + 1) * 16 - 20, 16, 20], label: it?.kind === 'fuel' ? `Pour a can in (${S.fuelText(S.fuelOf(t.obj))} / ${S.fuelTank(t.obj)})  (hold: keep pouring)` : big ? 'Power Station  (open)' : S.genSquare(s, x, y) ? 'Four in a square  (open: the crew)' : t.obj.off ? 'Switch on' : 'Switch off' }); }   // Build 307: the station, and four in a square
    if (!(it?.kind === 'tool' && it.tool === 'hoe')) for (const { x, y, t } of S.pumpTiles(s)) {   // Build 308: the water tower, and four engines in a square
      const pour = it?.kind === 'fuel' ? `Pour a can in (${S.fuelText(S.fuelOf(t.obj))} / ${S.fuelTank(t.obj)})  (hold: keep pouring)` : null;
      if (S.isWaterTower(t.obj)) out.push({ kind: 'wtower', x, y, near: { x, y, w: 2, h: 2 }, rect: [x * 16, (y + 2) * 16 - 48, 32, 48], label: pour || 'Water Tower  (open)' });
      else if (S.engineSquare(s, x, y)) out.push({ kind: 'engsq', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 20, 16, 20], label: pour || 'Four in a square  (open: the crew)' }); }
    if ((!it || it.kind === 'hen' || it.kind === 'rooster') && S.hensOut(s)) { const roam = S.roamOf(s), tm = this.henMinutes ?? s.minutes; for (const { x, y, t } of S.coopTiles(s)) t.obj.hens.forEach((b, i) => { if (b.chick) return; const p = S.henPos(s, x, y, i, roam.get(y * s.world.w + x) || [], tm); out.push({ kind: 'hen', x, y, i, near: { x: Math.floor(p.x), y: Math.floor(p.y), w: 1, h: 1 }, rect: [p.x * 16 - 7, p.y * 16 - 13, 14, 13], label: S.isRooster(b) ? 'Pick him up' : 'Pick her up' }); }); }   // Build 327: a hen, wherever she is now
    for (const { x, y, t } of S.objTiles(s, 'cask')) { if (t.t === 'cave') continue; const o = t.obj, full = S.caskFull(o); out.push({ kind: 'cask', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, y * 16, 16, 16], label: full ? `${o.name}: ${S.caskWords(s, o)} (click)` : s.carrying ? 'An empty cask' : 'An empty cask: click to pick it up' }); }   /* Build 657 */
    if (!(it?.kind === 'tool' && it.tool === 'hoe')) for (const { x, y, t } of S.coopTiles(s)) { const o = t.obj, e = S.eggsIn(o), HC = CONFIG.hens; out.push({ kind: 'coop', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 24, 16, 24], label: it?.kind === 'hen' || it?.kind === 'rooster' ? (o.hens.length >= HC.perCoop ? 'The coop is full' : `Move ${it.kind === 'hen' ? 'her' : 'him'} in (${o.hens.length} / ${HC.perCoop})`) : S.henFood(s, it) ? `Fill the grain dish (${S.dishIn(o)} / ${HC.dishHolds})` : e ? `Take ${e} ${e === 1 ? 'egg' : 'eggs'}  (E: open · hold: pick up)` : `Coop · ${o.hens.length} ${o.hens.length === 1 ? 'hen' : 'hens'}  (E: open · hold: pick up)` }); }   // Build 316
    if (!s.market?.at && !s.riding) for (const [k, p] of (s.loose || []).entries()) out.push({ kind: 'lhorse', k, x: Math.round(p.x), y: Math.round(p.y), near: { x: p.x - 0.5, y: p.y - 0.5, w: 1, h: 1 }, rect: [Math.round((p.x - 1) * 16), Math.round(p.y * 16) - 28, 32, 30], label: `${S.horseName(s, p.h)} grazes here. Get on` });   // Build 703
    if (!(it?.kind === 'tool' && it.tool === 'hoe')) for (const { x, y, t } of S.stableTiles(s)) { const o = t.obj, HR = CONFIG.horses, n = o.horses.length; out.push({ kind: 'stable', x, y, near: { x, y, w: 2, h: 2 }, rect: [x * 16 - 1, (y + 2) * 16 - 46, 34, 46], label: it?.kind === 'mare' || it?.kind === 'stallion' ? (n >= HR.perStable ? 'The stable is full' : `Move ${it.kind === 'mare' ? 'her' : 'him'} in (${n} / ${HR.perStable})`) : S.horseFood(s, it) ? `Fill the trough (${S.stableTroughIn(o)} / ${HR.troughHolds})` : s.riding ? (n >= HR.perStable ? `The stable is full (${n} / ${HR.perStable})` : `Put ${S.horseName(s, s.riding.h)} in (${n} / ${HR.perStable})`) :   /* 703 */ `Stable · ${n} ${n === 1 ? 'horse' : 'horses'}  (E: open · hold: pick up)` }); }   // Build 477 (666: riding, E puts her in, it never opens)
    if (!(it?.kind === 'tool' && it.tool === 'hoe')) for (const { x, y, t } of S.barnTiles(s)) { const o = t.obj, m = S.milkIn(o), CW = CONFIG.cows; out.push({ kind: 'barn', x, y, near: { x, y, w: o.big ? 2 : 1, h: o.big ? 2 : 1 }, rect: o.big ? [x * 16 - 1, (y + 2) * 16 - 46, 34, 46] : [x * 16 - 2, (y + 1) * 16 - 28, 20, 28], label: it?.kind === 'cow' || it?.kind === 'bull' ? (o.herd.length >= CW.perBarn ? 'The barn is full' : `Move ${it.kind === 'cow' ? 'her' : 'him'} in (${o.herd.length} / ${CW.perBarn})`) : S.cowFood(s, it) ? `Fill the trough (${S.troughIn(o)} / ${CW.troughHolds})` : m ? `Take ${m} ${m === 1 ? 'bottle' : 'bottles'} of milk  (E: open · hold: pick up)` : `Barn · ${o.herd.length} ${o.herd.length === 1 ? 'animal' : 'cattle'}  (E: open · hold: pick up)` }); }   // Build 360
    if (!(it?.kind === 'tool' && it.tool === 'hoe')) for (const { x, y, t } of S.objTiles(s, 'fishfeeder')) { const f = S.fishFeedIn(t.obj); out.push({ kind: 'fishfeeder', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, y * 16 - 2, 16, 18], label: S.isFishFeed(s, it) ? `Fill the feeder (${f} / ${CONFIG.fish.feeder.holds})` : `Fish feeder · ${f} / ${CONFIG.fish.feeder.holds} crops · click: turn the crank` }); }   // Build 725
    if (!(it?.kind === 'tool' && it.tool === 'hoe')) for (const { x, y, t } of S.objTiles(s, 'cup')) out.push({ kind: 'cup', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 19, 16, 19], label: `The ${t.obj.season || 'Season'} Cup${t.obj.name ? ` · ${t.obj.name}` : ''}  (hold: pick up)` });   // Build 786
    if (!(it?.kind === 'tool' && it.tool === 'hoe')) for (const { x, y, t } of S.objTiles(s, 'lamp')) { const L = LAMPS[t.obj.lamp]; out.push({ kind: 'lamp', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16 + 2, (y + 1) * 16 - L.h, 12, L.h], label: `${CONFIG.deco.lamps[t.obj.lamp].name}  (hold: pick up)` }); }   // Build 791
    for (const { x, y, t } of S.objTiles(s, 'easel')) { const p = standPic(s, t.obj); out.push({ kind: 'easel', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16 - 7, (y + 1) * 16 - EASEL_H, EASEL_W, EASEL_H], label: it?.kind === 'picture' ? `${it.name} · click: hang it here` : `${p ? titleOf(s, p.key) : 'Picture stand'} · click: ${p ? 'look at it' : 'choose a picture'}` }); }   // Build 768
    for (const { x, y } of S.objTiles(s, 'stockboard')) out.push({ kind: 'stockboard', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16 - 5, (y + 1) * 16 - 28, 26, 28], label: 'Stock board · click: your animals' });   // Build 734
    if (!(it?.kind === 'tool' && it.tool === 'hoe')) for (const { x, y, t } of S.feederTiles(s)) { const f = S.feedIn(t.obj), HC = CONFIG.hens; out.push({ kind: 'feeder', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, y * 16 + 4, 16, 12], label: S.henFood(s, it) ? `Fill the feeder (${f} / ${S.feederHolds(t.obj)})` : `Feeder${t.obj.level >= 1 ? ' II' : ''} · ${f} / ${S.feederHolds(t.obj)} grain  (hold: pick up)` }); }   // Build 327
    if (!(it?.kind === 'tool' && it.tool === 'hoe')) for (const { x, y, t } of S.objTiles(s, 'cistern')) { const o = t.obj, n = Math.floor(o.water || 0), cl = S.cisternClean(o) ? 'clean' : 'brackish';
      if (!it && (o.big || S.tankSquare(s, x, y))) { out.push({ kind: o.big ? 'bigtank' : 'tanksq', x, y, near: { x, y, w: o.big ? 2 : 1, h: o.big ? 2 : 1 }, rect: o.big ? [x * 16, (y + 2) * 16 - 44, 32, 44] : [x * 16, (y + 1) * 16 - 24, 16, 24], label: o.big ? `${CONFIG.clean.bigtank.name} · ${n.toLocaleString()} L  (open)` : 'Four tanks in a square  (open: the crew)' }); continue; }   /* Build 786 */   // Build 349: the water tank
      out.push({ kind: 'cistern', x, y, near: { x, y, w: o.big ? 2 : 1, h: o.big ? 2 : 1 }, rect: o.big ? [x * 16, (y + 2) * 16 - 44, 32, 44] : [x * 16, (y + 1) * 16 - 24, 16, 24], label: it?.kind === 'tool' && it.tool === 'can' ? (s.can.water >= s.can.capacity ? 'The can is full' : n ? `Fill the can (${cl})` : 'The tank is empty') : !it ? (n ? `Drink (${cl})` : 'The tank is empty') : `Water tank · ${n.toLocaleString()} / ${S.tankHolds(t.obj).toLocaleString()} L, ${cl}` }); }
    if (!(it?.kind === 'tool' && it.tool === 'hoe')) for (const { x, y, t } of S.fuelTankTiles(s)) out.push({ kind: 'fueltank', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 24, 16, 24], label: it?.kind === 'fuel' ? `Pour fuel in (${S.fuelText(S.inTank(t.obj))} / ${S.fuelTank(t.obj)})  (hold: keep pouring)` : `Fuel tank · ${S.fuelText(S.inTank(t.obj))} / ${S.fuelTank(t.obj)} cans${S.tankGen(s, x, y) ? '' : ' · not hooked up'}  (hold: pick up)` });   // Build 247
    if (!(it?.kind === 'tool' && it.tool === 'hoe')) { const w = s.world; for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { const t = w.tiles[y * w.w + x]; if (t.obj?.kind === 'filter') out.push({ kind: 'filter', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, y * 16, 16, 16], label: 'Set up the filter' }); else if (t.obj?.kind === 'gate') out.push({ kind: 'gate', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, y * 16, 16, 16], label: `Splitter · 1 in ${S.gateKeepN(t.obj)}  (click: set up)` }); } }
    for (const { x, y, t } of S.dcrateTiles(s)) { const n = S.dcrateCount(t.obj), fullD = n >= S.crateHolds(this.state, t.obj); out.push({ kind: 'dcrate', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16 - 2, (y + 1) * 16 - 16, 20, 16], label: s.forklift?.mounted ? (s.forklift.crates.length >= S.crateKind(this.state).forks ? 'The forks are full' : `Lift onto the forks (${s.forklift.crates.length} / ${S.crateKind(this.state).forks})`) : s.barrow?.held ? (fullD ? 'Crate is full' : S.barrowFoodSlot(s) < 0 ? 'Nothing in the barrow to tip' : 'Tip the barrow in  (hold: keep tipping)') : (S.dcrateTakes(it) ? (fullD ? 'Crate is full' : 'Drop in the crate  (hold: keep dropping)') : (it?.tool === 'hoe' && !n ? 'Lift the crate away' : `Crate · ${n} / ${S.crateHolds(this.state)}`) + '  (hold: lift)') }); }   /* Build 737: holding food or crops, a hold keeps dropping; empty hands lift */
    if (s.truck4?.freight && s.truck4.impound) { const Ts = S.truckSpotOf(s, 3); out.push({ kind: 'freight', b: 3, near: Ts, rect: [Ts.x * 16, Ts.y * 16, Ts.w * 16, Ts.h * 16], label: `Impounded: bail ${formatMoney(s.truck4.impound.bail)}  (click: the freight bay)` }); }   // Build 375: the empty bay
    for (const tb of S.loadBays(s).filter(b => S.isFreightBay(s, b))) { const TK = S.truckOf(s, tb), Ts = S.truckSpotOf(s, tb), tier = S.truckTier(s, tb), A = truckArt(TK.level); out.push({ kind: 'freight', b: tb, near: Ts, rect: [(Ts.x + Ts.w) * 16 - A.w, (Ts.y + Ts.h) * 16 - A.h, A.w, A.h], label: s.forklift?.mounted && s.forklift.crates.length ? (s.player.x > Ts.x + 0.6 ? 'Drive round to the tailgate, on the left, to load' : `Load the forks onto the ${tier.name.toLowerCase()} (${TK.bed?.length || 0} / ${tier.slots})`) : `${tier.name} · ${TK.bed?.length || 0} / ${tier.slots} crates for the station  (click: the freight bay)` }); }   // Build 373
    for (const tb of S.truckBays(s)) { const TK = S.truckOf(s, tb), Ts = S.truckSpotOf(s, tb), tier = S.truckTier(s, tb), A = truckArt(TK.level); out.push({ kind: 'truck', b: tb, near: Ts, rect: [(Ts.x + Ts.w) * 16 - A.w, (Ts.y + Ts.h) * 16 - A.h, A.w, A.h], label: s.forklift?.mounted && s.forklift.crates.length ? (s.player.x > Ts.x + 0.6 ? 'Drive round to the tailgate, on the left, to load' : `Load the forks onto the truck (${TK.bed?.length || 0} / ${tier.slots})`) : `${tier.name} · ${TK.bed?.length || 0} / ${tier.slots} crates loaded  (E: open)` }); }
    if (!(it?.kind === 'tool' && it.tool === 'hoe')) {   // Build 242: the kitchen
      for (const { x, y, t } of S.stoveTiles(s)) { const o = t.obj; out.push({ kind: 'stove', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 26, 16, 26], label: (it?.kind === 'crop' ? 'Into the pot' : o.burnt ? 'Burnt: scrape it out' : o.ready ? 'Jar it' : o.heat ? `Cooking · ${Math.floor(o.done || 0)}%` : S.potCount(o) ? `Pot: ${S.potCount(o)} in` : 'Stove') + '  (E: open)' }); }
      for (const { x, y, t } of S.sugarWorksTiles(s)) { const o = t.obj; out.push({ kind: 'sugarworks', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 24, 16, 24], label: (it?.kind === 'crop' ? (S.sugarTakes(s.species[it.species]) ? 'Into the sugar works' : 'Root crops only') : o.made ? `Take ${o.made} sugar` : `Sugar works · ${S.heldOf(o)} in`) + '  (E: open)' }); }   // Build 245
      // Build 248: the bakery
      for (const { x, y, t } of S.churnTiles(s)) { const o = t.obj, m = S.churnMilk(o), b = S.churnButter(o); out.push({ kind: 'churn', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 24, 16, 24], label: (it?.kind === 'milk' ? 'Pour the milk in' : it?.kind === 'butter' ? `Wrap ${it.qty} butter to sell` : it?.kind === 'bpaper' ? (b ? `Wrap ${b} butter` : 'Wrap the butter in your pockets') : !it && b ? `Take ${b} butter` : `Butter churn · ${m} milk, ${b} butter`) + '  (E: open)' }); }   // Build 363
      for (const { x, y, t } of S.tunTiles(s)) { const o = t.obj; out.push({ kind: 'mashtun', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 24, 16, 24], label: S.isMalt(s, it) ? 'Tip the malt in' : S.isPress(s, it) ? 'Tip the fruit in to press' : it?.tool === 'can' ? 'Pour water in' : it?.kind === 'yeast' && o.wort?.press ? 'Fill a cask with the juice' : o.wort?.press ? 'Mash tun: juice, fill a cask with yeast  (click)' : o.wort ? 'Mash tun: pour the wort into the copper  (click)' : S.makingOf(s, o) ? `Mash tun · making ${S.makingOf(s, o).words}  (click)` : 'Mash tun · empty  (click)' }); }   /* 696 */   // Build 650
      for (const { x, y, t } of S.copperTiles(s)) { const o = t.obj; out.push({ kind: 'copper', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 24, 16, 24], label: S.isHops(s, it) && o.wort && !o.done ? 'Drop a hop in' : it?.kind === 'yeast' && o.done ? 'Fill a cask' : !it && o.done ? 'Bottle it green' : o.wort ? `Copper · ${Math.floor(o.boil || 0)} min on the boil  (click)` : 'Copper · empty  (click)' }); }
      for (const { x, y, t } of S.objTiles(s, 'icemachine')) { const o = t.obj, ph = S.icePhase(o); out.push({ kind: 'icemachine', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 24, 16, 24], label: (ph === 'fill' && it?.kind === 'milk' ? 'Pour the milk in' : ph === 'fill' && it?.kind === 'sugar' ? 'Spoon the sugar in' : ph === 'fill' && it?.kind === 'crop' ? 'In with the fruit' : ph === 'churn' ? 'Churning: open it to stop it in the green' : S.iceOut(o) ? `Take the ${S.iceOut(o)} ${S.iceOut(o) === 1 ? 'tub' : 'tubs'}` : `Ice cream machine · ${S.iceBatch(o)} ${S.iceBatch(o) === 1 ? 'tub' : 'tubs'} in it`) + '  (E: open)' }); }   // Build 450
      for (const { x, y, t } of S.objTiles(s, 'cheesevat')) { const o = t.obj, ph = S.vatPhase(s, o); out.push({ kind: 'cheesevat', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 24, 16, 24], label: (ph === 'fill' && it?.kind === 'milk' ? 'Pour the milk in' : ph === 'fill' && it?.kind === 'salt' ? 'A pinch of salt' : ph === 'fill' && it?.kind === 'crop' ? 'Stir it in' : ph === 'warm' ? 'Warming: open it to stop it in the green' : ph === 'set' ? 'Setting' : ph === 'cut' ? 'Set: cut the curd' : `Cheese vat · ${S.vatMilk(o)} milk`) + '  (E: open)' }); }   // Build 436
      for (const { x, y, t } of S.millTiles(s)) out.push({ kind: 'mill', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 26, 16, 26], label: (it?.kind === 'crop' ? (S.millTakes(s.species[it.species]) ? 'Into the mill' : 'Grain only') : !it && S.flourIn(t.obj) ? `Take ${S.flourIn(t.obj)} flour` : `Mill · ${S.grainIn(t.obj)} grain, ${S.flourIn(t.obj)} flour`) + '  (E: open)' });
      for (const { x, y, t } of S.crockTiles(s)) { const o = t.obj, st = S.crockStage(o); out.push({ kind: 'crock', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 18, 16, 18], label: (st === 'live' ? `Yeast · ${Math.floor(o.yeast + 1e-6)} spoons${o.sugar > 0 ? ', growing' : ''}` : st === 'strain' ? 'Ready to strain' : st === 'ferment' ? 'Fermenting' : 'Yeast crock') + '  (E: open)' }); }
      for (const { x, y, t } of S.bowlTiles(s)) { const o = t.obj, n = S.doughIn(o); out.push({ kind: 'bowl', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 22, 16, 22], label: (o.mix ? (S.mixTakes(s, o, it) ? 'Into the bowl' : o.mix.stir >= 100 ? (o.mix.type === 'icing' ? 'Icing, ready' : 'Batter, ready') : o.mix.type === 'icing' ? 'Mixing bowl · icing' : 'Mixing bowl · cake') : it?.kind === 'flour' && !o.knead ? 'Into the bowl' : it?.tool === 'can' && n && !o.knead ? `Pour a cup in (${o.water || 0})` : (o.knead || 0) >= 100 ? `Dough: ${S.riseWord(o.proof || 0)}` : n ? `Mixing bowl · ${n} flour` : 'Mixing bowl') + '  (E: open)' }); }
      for (const { x, y, t } of S.ovenTiles(s)) { const o = t.obj; out.push({ kind: 'oven', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 26, 16, 26], label: ((it?.kind === 'tray' || it?.kind === 'caketin') && !o.tray && !o.ready ? 'Into the oven' : o.burnt ? 'Burnt: scrape it out' : o.ready ? 'Bag it' : o.tray ? `Baking · ${S.bakeWord(o.tray.baked || 0)}` : 'Oven') + '  (E: open)' }); }
      for (const { x, y, t } of S.factoryTiles(s)) { const o = t.obj, nm = itemName(o, s.species); out.push({ kind: o.kind, x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 28, 16, 28], label: (S.factoryWants(o, it) ? `Into the ${nm.toLowerCase()}` : o.off ? `${nm}, off` : o.need ? `${nm}: ${o.need.msg.split(/[:.]/)[0].toLowerCase()}` : `${nm}, working`) + '  (E: open)' }); }   // Build 254
      for (const { x, y, t } of S.coldTiles(s)) { const o = t.obj, nm = o.kind === 'fridge' ? 'Fridge' : 'Freezer'; out.push({ kind: o.kind, x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 28, 16, 28], label: (S.coldTakes(it) ? `Into the ${nm.toLowerCase()}` : `${nm} · ${S.coldCount(o)} / ${o.slots.length}${o.off ? ', off' : ''}`) + '  (E: open)' }); }   // Build 252
      for (const { x, y, t } of S.cakeTableTiles(s)) { const n = S.cakeOn(t.obj); out.push({ kind: 'caketable', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 22, 16, 22], label: (it?.kind === 'layer' && n < 3 && !t.obj.cake?.ops.length ? 'Put the layer on' : n ? 'Decorate the cake' : 'Decorating table') + '  (E: open)' }); }   // Build 835
      for (const { x, y, t } of S.cutboardTiles(s)) { const o = t.obj; out.push({ kind: 'cutboard', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 20, 16, 20], label: (o.pie ? (o.pie.fill.length || o.pie.jam.length ? S.pieName(s, o.pie, o.pie.lid || 'closed') + ': filling' : 'Pastry: fill it') : o.bread ? o.bread.name : o.chop ? `${s.species[o.chop.species]?.name || 'Crops'}: ${S.chopDone(o)} of ${o.chop.cuts.length} chopped` : S.boardTakes(it) ? 'Onto the board' : 'Cutting board') + '  (E: open)' }); }   // Build 251
      for (const { x, y, t } of S.dispatchTiles(s)) out.push({ kind: 'dispatch', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 18, 16, 18], label: it?.kind === 'dish' ? 'Into the dispatch crate' : `Dispatch crate · ${S.dispatchCount(t.obj)} for the van  (E: open)` });
      if (s.van) { const V = S.vanStop(s), A = vanArt(s.van.level); out.push({ kind: 'van', x: V.x, y: V.y, near: V, rect: [(V.x + V.w) * 16 - A.w, (V.y + V.h) * 16 - A.h, A.w, A.h], label: s.carrying === 'dcrate' ? 'Load the crate onto the van' : s.forklift?.mounted && s.forklift.crates.length ? 'Load the forks onto the van' : `${S.vanTier(s).name} · ${S.vanLoaded(s)} / ${S.vanSlots(s)} crates  (click: open)` }); }   // Build 275 (Build 277: parked in its yard)
      for (const { x, y } of S.objTiles(s, 'ksign')) out.push({ kind: 'ksign', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16 - 10, (y + 1) * 16 - 24, 36, 14], label: 'Kitchen supplies  (click: order)' });
    }
    for (const { x, y, t } of S.machineTiles(s, 'dryer')) { const n = S.heldCount(t.obj.out); out.push({ kind: 'dryer', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 20, 16, 20], label: (it?.kind === 'crop' ? 'Load the dryer' : it?.kind === 'product' ? 'Already dried' : n ? `Take ${n} dried` : 'Dryer') + '  (E: open, hold: pick up)' }); }
    if (!(it?.kind === 'tool' && it.tool === 'hoe')) for (const { x, y, t } of S.machineTiles(s, 'pusher')) out.push({ kind: 'pusher', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 20, 16, 20], label: (t.obj.off ? 'Switch on' : 'Switch off') + '  (hold: pick up)' });   // Build 198
    for (const { x, y, t } of S.machineTiles(s, 'planter')) { const o = t.obj, n = S.planterCount(o), th = towerH(x, y); if (th > 20 && !it && S.heldCount(S.stackedOf(tileAt(s.world, x, y), 'picker')?.held)) continue;   // on a tower, empty hands take the picker's crops first
      if ((it?.kind === 'picker' || it?.kind === 'planter') && S.isSprinkler(tileAt(s.world, x, y)) && !S.stackedOf(tileAt(s.world, x, y), it.kind)) continue;   // Build 236: a picker in hand goes onto the tower, whichever went up first
      out.push({ kind: 'planter', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - th, 16, th], label: (it?.kind === 'seed' ? 'Load the seeds' : it?.kind === 'fert' ? 'Load the fertiliser' : it ? `${S.machineTier(o).name}${o.off ? ' (off)' : ''}` : n ? `Take ${n} back` : o.off ? 'Switch on' : 'Switch off') + '  (E: open, P: planting plan)' }); }
    for (const { x, y, t } of S.objTiles(s, 'desal')) { if (!t.obj.plant && S.filterSquare(s, x, y)) out.unshift({ kind: 'plantsq', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 24, 16, 24], label: 'Four filters in a square  (open: the crew)' }); else if (!t.obj.plant && !t.obj.twin && S.filterPair(s, x, y)) out.unshift({ kind: 'twinsq', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 24, 16, 24], label: 'Two filters side by side  (open: the crew)' }); }   // Build 414, 620: the twin
    if (!it) for (const { x, y, t } of S.objTiles(s, 'desal')) out.push({ kind: 'mswitch', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 24, 16, 24], label: t.obj.off ? 'Switch on' : 'Switch off' });   // Build 350: the water filter, on pressure now, keeps its switch
    if (!it) for (const { x, y, t } of S.machineTiles(s)) if (t.obj.kind !== 'planter' && t.obj.kind !== 'pusher' && t.obj.kind !== 'stove' && !(t.obj.held?.length) && !(t.obj.out?.length)) out.push({ kind: 'mswitch', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - towerH(x, y), 16, towerH(x, y)], label: (t.obj.off ? 'Switch on' : 'Switch off') + (t.obj.kind === 'dryer' ? '  (E: open)' : t.obj.kind === 'picker' && (t.obj.level || 0) >= 1 && !S.stackedOf(tileAt(s.world, x, y), 'planter') ? (t.obj.peak ? '  (E: pick when grown)' : '  (E: wait for the peak)') : '') });   // Build 352
    for (const { x, y, t } of S.machineTiles(s)) if (t.obj.kind !== 'dryer' && t.obj.kind !== 'planter' && t.obj.held?.length) { const n = S.heldCount(t.obj.held); out.push({ kind: 'machine', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - towerH(x, y), 16, towerH(x, y)], label: it && it.kind !== 'crop' && it.kind !== 'product' ? `Empty hands to take ${n} ${n === 1 ? 'crop' : 'crops'}` : `Take ${n} ${n === 1 ? 'crop' : 'crops'}` }); }
    { const w = s.world; for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { const t = w.tiles[y * w.w + x]; if (t.belt && t.load?.length && !t.obj) { const n = S.heldCount(t.load); out.push({ kind: 'machine', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, y * 16, 16, 16], label: it?.kind === 'belt' ? `Turn the belt (now ${S.BELT_WORD[t.bdir ?? 1]})` : S.ridesBelt(it) ? `Put on the belt (${n} / ${CONFIG.power.belt.holds})  · right-click: take` : it ? `Empty hands to take ${n} ${n === 1 ? 'crop' : 'crops'}` : `Take ${n} ${n === 1 ? 'crop' : 'crops'}` }); } } }
    { const Rs = S.roadSignPos(s),   /* Build 141: first in the list (the truck no longer takes its click), its target up on the taller post when a truck is parked */ late = S.hourOf(s) >= CONFIG.market.close - 1; out.unshift({ kind: 'roadsign', near: { x: Rs.x, y: Rs.y, w: 1, h: 1 }, rect: [Rs.x * 16 - 10, (Rs.y + 1) * 16 - 24 - (s.truck ? 16 : 0), 36, 24 + (s.truck ? 16 : 0)], label: s.carrying ? 'Put down what you carry first' : S.roadClosed(s) ? 'The road is closed today' : late ? 'To the market  (the square is shut; the Root Cellar never is)' : 'Go to the market  (an hour\'s walk)' }); }
    if ((!it || it.kind === 'tool' || it.kind === 'bin') && (s.truck || s.van)) { const w = s.world, forks = s.forklift?.mounted && s.forklift.crates.length; for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { if (!(forks ? isCleared(w, x, y) && Math.abs(x + 0.5 - s.player.x) < 3 && Math.abs(y + 0.5 - s.player.y) < 3 : (s.truck && S.inBayOf(s, x, y)) || (s.van && ((w.tiles[y * w.w + x].kfloor && !(it?.tool === 'hoe')) || S.inVanPadOf(s, x, y))))) continue; const t = w.tiles[y * w.w + x]; if (t.t === 'grass' && !t.track && !t.tilled && !t.obj && !t.belt && !isTruckTile(x, y)) out.push({ kind: 'bayspot', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, y * 16, 16, 16], label: forks ? (S.isBin(s.forklift.crates[0]) ? 'Set the bins down' : 'Set a crate down') : it?.kind === 'bin' ? 'Set a bulk bin here' : 'Set a free crate here' }); } }
    if (s.truck) { const Bd = B.board; out.push({ kind: 'board', near: { ...Bd, w: 1, h: 1 }, rect: [Bd.x * 16 - 10, (Bd.y + 1) * 16 - 24, 36, 14], label: 'What goes tonight  (E: open)' }); }
    if (s.world.warehouse) { const F = s.forklift, forks = !!F?.mounted, room = forks ? !F.thing && F.crates.length < CONFIG.forklift.forks && !F.crates.some(S.isBin) : !s.carrying, holding = forks ? F.crates.length > 0 : s.carrying === 'dcrate';   // Build 398: a rack's three shelves, each its own target (top 9, middle 9, bottom 12 of its 30)
      for (const R of S.rackSpots(s)) { const o = tileAt(s.world, R.x, R.y)?.obj; if (!S.isRack(o)) continue; for (const [i, top, h] of [[2, 0, 9], [1, 9, 9], [0, 18, 12]]) { const c = o.shelves[i], where = ['Bottom shelf', 'Middle shelf', 'Top shelf'][i];
        out.unshift({ kind: 'whshelf', x: R.x, y: R.y, shelf: i, near: { x: R.x, y: R.y, w: 1, h: 1 }, rect: [R.x * 16, (R.y + 1) * 16 - 30 + top, 16, h], label: c ? `${room ? (forks ? 'Lift it' : 'Take it') : forks ? 'The forks are full' : 'Hands full'}: ${S.crateWords(s, c)}${S.saleWords(s, c) ? ' · ' + S.saleWords(s, c) : ''}` : holding ? `Set the crate here (${where.toLowerCase()})` : `${where}: empty` }); } }
      out.push({ kind: 'whdesk', near: { x: WH_DESK.x, y: WH_DESK.y, w: 2, h: 1 }, rect: [WH_DESK.x * 16, (WH_DESK.y + 1) * 16 - 26, 32, 26], label: S.shopOpen(s) ? 'The online shop  (click)' : "The shop's computer: the shop is not open yet" }); }   // Build 399
    const Sg = B.sign; if (s.truck && parcels) out.push({ kind: 'sign', near: null, rect: [Sg.x * 16 - 10, (Sg.y + 1) * 16 - 22, 36, 12], label: `Collect ${parcels === 1 ? 'the parcel' : parcels + ' parcels'}` }); else out.push({ kind: 'sign', near: null, rect: [Sg.x * 16 - 10, (Sg.y + 1) * 16 - 22, 36, 12], label: s.orders.length ? `Catalogue  (${s.orders.length} ordered)` : this.flag ? 'Catalogue  (new: you can afford something)' : 'Catalogue' });
    return out;
  }
  hoverTile() { const s = this.state; return s.market?.at || S.inCave(s) ? [this.mouse.tx, this.mouse.ty] : hoverTile(s, this.hit, this.mouse.tx, this.mouse.ty); }   // Build 796
  // What the mouse is over: an object, a ripe crop, or nothing.
  hitTest() {
    if (!this.mouse.inside) return null;
    const mx = (this.mouse.x + this.cam.x) / CONFIG.scale, my = (this.mouse.y + this.cam.y) / CONFIG.scale;
    { const F = !this.state.market?.at && !S.inCave(this.state) && this.state.fault; if (F) { const up = this.faultTop(F), x = F.x * 16, y = F.y * 16 - up; if (mx >= x && mx < x + 16 && my >= y && my < y + 16 + up) return { kind: 'fault', x: F.x, y: F.y, near: { x: F.x, y: F.y, w: 1, h: 1 }, rect: [x, y, 16, 16 + up], label: `${S.FAULTS[F.kind].name}: ${S.FAULTS[F.kind].says}. Click to mend it` }; } }   // Build 782: what broke, whatever is stacked or growing there
    for (const o of this.interactables()) { const [x, y, w, h] = o.rect; if (mx >= x && mx < x + w && my >= y && my < y + h) return o; }
    const away = !!this.state.market?.at;   // Build 154: at the market and in the cellar there are no beds to harvest, but you can still eat and drink
    const t = away ? null : tileAt(this.state.world, this.mouse.tx, this.mouse.ty);
    const A = away ? null : S.cropAnchor(this.state, this.mouse.tx, this.mouse.ty), a = A?.t || t, ax = A ? A.x : this.mouse.tx, ay = A ? A.y : this.mouse.ty, n = a?.crop?.span || 1;   // Build 765: any of a tree's four beds is the tree
    if (a?.crop?.need && !a.crop.dead && a.crop.growth < 100) return { kind: 'tend', x: ax, y: ay, rect: [ax * 16, ay * 16, 16 * n, 16 * n], label: 'Pull the weed', near: null };   // Build 322
    if (a?.crop && !a.crop.dead && a.crop.growth >= 100) return { kind: 'harvest', rect: [ax * 16, ay * 16, 16 * n, 16 * n], label: 'Harvest', near: null };
    const it = this.hotbarItem(), p = this.state.player;   // eat: the cursor on your own body while holding produce, and no ripe crop under it
    if (it?.kind === 'bottle' && it.sips > 0 && this.mouseOnPlayer()) return { kind: 'sip', rect: [p.x * 16 - 7, p.y * 16 - PLAYER_H + 3, 14, PLAYER_H], label: `Drink (${it.sips} left)`, near: null };   // Build 153
    if (it?.kind === 'slice' && this.mouseOnPlayer()) return { kind: 'eat', rect: [p.x * 16 - 7, p.y * 16 - PLAYER_H + 3, 14, PLAYER_H], label: `Eat it (+${Math.round(Math.min(100 - this.state.hunger, S.sliceFood(it)))} food)`, near: null };   // Build 251
    if (S.isEatenDish(it) && this.mouseOnPlayer()) return { kind: 'eat', rect: [p.x * 16 - 7, p.y * 16 - PLAYER_H + 3, 14, PLAYER_H], label: `Eat it (+${Math.round(Math.min(100 - this.state.hunger, S.dishFood(it)))} food)`, near: null };   // Build 270
    if (it?.kind === 'milk' && this.mouseOnPlayer()) return { kind: 'eat', rect: [p.x * 16 - 7, p.y * 16 - PLAYER_H + 3, 14, PLAYER_H], label: `Drink the milk (+${Math.min(100 - Math.round(this.state.thirst ?? 100), CONFIG.cows.drink.thirst)} thirst)`, near: null };   // Build 468
    if (it?.kind === 'dish' && it.dish === 'ale' && this.mouseOnPlayer()) return { kind: 'ale', rect: [p.x * 16 - 7, p.y * 16 - PLAYER_H + 3, 14, PLAYER_H], label: `Drink the ${S.drinkWord(it)} (+${Math.min(100 - Math.round(this.state.thirst ?? 100), CONFIG.brew.drink.thirst)} thirst)`, near: null };   // Build 819: your own bottle: there was no way to drink one
    if (it?.kind === 'ale' && this.mouseOnPlayer()) return { kind: 'ale', rect: [p.x * 16 - 7, p.y * 16 - PLAYER_H + 3, 14, PLAYER_H], label: `Drink the ale (+${Math.min(100 - Math.round(this.state.thirst ?? 100), CR.COURSE.ale.thirst)} thirst)`, near: null };   // Build 499
    if (this.state.riding?.h && !it && this.mouseOnPlayer()) return { kind: 'rider', rect: [p.x * 16 - 9, p.y * 16 - PLAYER_H - 9, 18, PLAYER_H + 12], label: `On ${S.horseName(this.state, this.state.riding.h)} · E to get off`, near: null };   // Build 701 (Cillian: a named horse's name without going to the stable)
    if (it?.kind === 'crop' && this.mouseOnPlayer()) return { kind: 'eat', rect: [p.x * 16 - 7, p.y * 16 - PLAYER_H + 3, 14, PLAYER_H], label: `Eat the ${this.state.species[it.species]?.name || 'crop'}`, near: null };
    return null;
  }
  // Click on an interactable. Returns true when handled.
  // Build 207: the hoe in hand over a placed machine (a dryer, pusher, hopper, picker, planter, extra rack or bin):
  // the click goes to the hoe, which takes it back into a pocket if it is empty. Chests and crates lift by holding.
  // Build 782: how far what stands on the broken part's tile rises over it, in pixels; and the mark over it: a spanner in a tag, with what is wrong shown there
  faultTop(F) { const t = tileAt(this.state.world, F.x, F.y); return S.isTower(t) ? 14 : t?.obj && t.obj.kind !== 'drain' && t.obj.kind !== 'sprinkler' ? 5 : 0; }
  drawFault(ctx, F, cx, cy, now) {
    const u = CONFIG.scale, X = F.x * T - cx, Y = F.y * T - cy, up = this.faultTop(F) * u, k = F.kind, dot = (x, y, c, w = 1, h = w) => { ctx.fillStyle = c; ctx.fillRect(X + Math.round(x) * u, Y - up + Math.round(y) * u, w * u, h * u); };
    if (['pipe', 'sprinkler'].includes(k)) for (let i = 0; i < 9; i++) { const q = (now / 620 + i * 0.37) % 1, a = -0.5 - i * 0.27, v = 6 + (i % 3) * 2; dot(8 + Math.cos(a) * v * q * 1.2, 9 + Math.sin(a) * v * q * 1.6 + q * q * 12, ['#8cc8f0', '#4f9ad4', '#e0f6ff'][i % 3]); }
    if (k === 'line' && now % 1700 < 260) for (let i = 0; i < 5; i++) dot(8 + Math.sin(i * 2.4 + Math.floor(now / 70)) * 5, 8 + Math.cos(i * 1.7 + Math.floor(now / 70)) * 4, i & 1 ? '#fff8c0' : '#ffd040');
    if (k === 'engine' || k === 'generator') for (let i = 0; i < 3; i++) { const q = (now / 2100 + i / 3) % 1; ctx.globalAlpha = 0.6 * (1 - q); dot(11 + Math.sin(q * 5 + i) * 2, 2 - q * 11, '#4a4648', 2 + (q > 0.5 ? 1 : 0)); ctx.globalAlpha = 1; }
    const by = -13 - (Math.floor(now / 700) & 1); dot(2, by, '#3b2314', 12, 11); dot(6, by + 11, '#3b2314', 4, 1); dot(7, by + 12, '#3b2314', 2, 1); dot(3, by + 1, '#f6e7c4', 10, 9); dot(7, by + 10, '#f6e7c4', 2, 1);
    for (const [x, y] of [[8, 2], [11, 5], [8, 3], [9, 4], [10, 5], [8, 4], [8, 5], [9, 5], [7, 6], [6, 7], [5, 8], [7, 5], [6, 6], [5, 7], [8, 6], [7, 7], [6, 8]]) dot(x, by + y, '#b43a2c');
  }
  // a toast the moment something breaks, on every screen; one there when the farm opens says nothing
  faultNote() { const F = this.state.fault, k = F ? `${F.x},${F.y},${F.kind},${F.day}` : ''; if (this.faultSeen === undefined || this.faultFarm !== this.state.seed) { this.faultSeen = k; this.faultFarm = this.state.seed; return; } if (k === this.faultSeen) return; this.faultSeen = k; if (F) { this.ui.toast(`${S.FAULTS[F.kind].name} ${/^(has|is) /.test(S.FAULTS[F.kind].says) ? '' : 'is '}${S.FAULTS[F.kind].says}. A spanner hangs over it.`, 'warn'); this.sound.play('clank'); } }
  hoeTakes(o) {
    if (o.kind === 'fault') return false; const it = this.hotbarItem(); if (!(it?.kind === 'tool' && it.tool === 'hoe') || o.x == null || this.state.market?.at) return false;
    const t = tileAt(this.state.world, o.x, o.y); return !!(t && ((t.obj && !['chest', 'dcrate', 'rack', 'whdesk'].includes(t.obj.kind)) || t.stack?.length));   // Build 398: not the warehouse's own
  }
  // Build 218: how far down the road the truck is (tiles): 0 parked, sliding out over the first minutes of the midday run
  // and back over its last, and far off (not drawn) between
  truckDrive(s, b = 0) {
    const T = S.truckOf(s, b); if (!T?.away) return 0; const end = T.away, start = end - CONFIG.truck.midday.away, m = s.minutes, R = 8;
    if (m >= end || m < start) return 0; if (m < start + R) { const f = (m - start) / R; return f * f * 14; } if (m > end - R) { const f = (end - m) / R; return f * f * 14; } return 99;
  }
  interact(o) {
    const s = this.state, it = this.hotbarItem(), { tx, ty } = this.mouse;
    { const me = this.guest ? this.guest.slot : 0, F = s.forklift, B = s.barrow, taken = v => v && (v.busy || (v.by != null && v.by !== me));   // Build 287: one forklift and one barrow: whoever has it, has it
      if (o.kind === 'hcart' && s.riding && taken(s.hcart)) { this.ui.toast(`${this.coop?.nameOf(s.hcart.busy ? 0 : s.hcart.by) || 'Someone'} has it just now`); return true; }   // Build 805
      if ((o.kind === 'forklift' && taken(F)) || (o.kind === 'barrow' && !(it && it.kind !== 'tool') && taken(B))) { this.ui.toast(`${this.coop?.nameOf(F?.busy || B?.busy ? 0 : (o.kind === 'forklift' ? F : B).by) || 'Someone'} has it just now`); return true; } }
    if (o.near && !this.near(o.near, o.kind === 'roadsign' ? (s.truck ? 4.6 : 3.2) : 1.8)) { this.ui.toast(o.kind === 'courseGate' ? 'Walk up to the door at the bottom of the front and in: the race is watched from the stand inside' : 'Walk closer'); return true; }   /* Build 545: the course says where */   // the market sign is tall: in reach from the bay too
    switch (o.kind) {
      case 'house': { if (S.hourOf(s) < 18 && S.hourOf(s) >= CONFIG.time.wakeHour) this.ui.toast('Too early to sleep. Come back after 6pm.'); else this.goToSleep(); return true; }
      case 'rackHoe': case 'rackCan': { const r = it?.kind === 'tool' && !S.rackHold(s)[o.kind] ? S.hangToolOn(s, o.kind, this.selected) : S.takeToolFrom(s, o.kind); this.ui.toastRes(r); return true; }   // Build 751: either rack takes either tool
      case 'well': {
        if (!it) { this.startAction('drink', tx, ty, CONFIG.actions.drinkSeconds); return true; }
        if (it.tool !== 'can') { this.ui.toast('Hold the watering can to draw water, or empty hands to drink'); return true; }
        if (s.can.water >= s.can.capacity) { this.ui.toast('The can is already full'); return true; }
        this.startAction('fill', BUILDINGS.well.x, BUILDINGS.well.y, CONFIG.actions.fillSeconds); return true;
      }
      case 'seedrack': {
        const rack = o.unit || s.seedRack, P2 = o.x != null ? o : S.objectPos(s, 'seedrack');   // Build 195: whichever rack you clicked
        if (S.seedRackReady(s, rack)) { const r = S.takeSeeds(s, rack); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, P2.x + 0.5, P2.y - 0.2, '#f6c453'); this.sound.play('seeds'); } return true; }
        if (!it && S.activeTray(s, rack)) { const r = S.takeSeeds(s, rack); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, P2.x + 0.5, P2.y - 0.2, '#f6c453'); this.sound.play('scoop'); } return true; }   // Build 618: empty hands take a drying crop back
        if (!it || it.kind !== 'crop') { this.ui.toast('Hold a crop to dry it for seeds'); return true; }
        if (!rack.trays.some(t => !t.item)) { this.ui.toast('Every tray is busy'); return true; }
        if (s.species[it.species]?.sterile) { this.ui.toast('Sterile: its seeds are dead'); return true; }
        { this.startAction('dry', P2.x, P2.y, S.dropSeconds(s)); return true; }
      }
      case 'compost': {
        const cp = o.unit || s.compost, CP = o.x != null ? o : S.objectPos(s, 'compost');   // Build 195: whichever bin you clicked
        if (cp.ready && (!it || it.kind === 'fert')) { const r = S.takeCompost(s, cp); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, CP.x + 0.5, CP.y - 0.2, '#f6c453'); this.sound.play('scoop'); this.save(); } return true; }
        if (S.compostable(s, it)) { const chk = S.canCompost(s, cp); if (!chk.ok) { this.ui.toastRes(chk); return true; } this.startAction('compost', CP.x, CP.y, S.dropSeconds(s)); return true; }
        this.ui.openCompost(cp); return true;
      }
      case 'bench': { const b = o.unit || s.breeder; if (b.result || b.result2) { const r = S.takeBreedResult(s, b), BP = o.x != null ? o : S.objectPos(s, 'bench'); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, BP.x + 0.5, BP.y - 0.2, '#f6c453'); this.sound.play('seedsBred'); } this.save(); return true; } this.ui.openBench(b); return true; }
      case 'crate': {
        if (s.parcels?.some(o => S.parcelMine(s, o))) {   /* Build 470: only your own parcels (737: anyone's) */ const r = S.collectParcels(s); for (const l of r.lines) this.ui.toast(l); if (r.lines.length) { this.addFloat('Parcels!', BUILDINGS.crate.x + 0.5, BUILDINGS.crate.y - 0.4, '#f6c453'); this.sound.play('parcel'); } if (s.deeds > 0) this.landMode = true; if (r.bench) this.ui.toast('Carry the bench to where you want it and click to put it down'); if (r.compost) this.ui.toast('Carry the bin to where you want it and click to put it down'); if (r.chest) this.ui.toast('Carry the chest to where you want it and click to put it down'); this.save(); return true; }
        if (s.parcels?.length) { const n = s.parcels.length, who = [...new Set(s.parcels.map(o => o.by || s.player.name || 'the farmer'))]; this.ui.toast(`${n === 1 ? 'A parcel' : n + ' parcels'} for ${who.join(' and ')}: ${n === 1 ? 'it opens' : 'they open'} for them, or for anyone after two days`); return true; }   // Build 472: a friend's parcel, and the click said nothing
        if (!it || (it.kind !== 'crop' && !S.SELLABLE.includes(it.kind))) { this.ui.toast(S.crateCount(s) ? 'The cart collects it tonight.' : 'Hold a crop to drop it in, or a machine to sell it second-hand'); return true; }
        if (S.crateCount(s) >= s.crate.capacity) { this.ui.toast('The crate is full. The cart comes tonight.'); return true; }
        this.startAction('drop', BUILDINGS.crate.x, BUILDINGS.crate.y, S.dropSeconds(s)); return true;
      }
      case 'whdesk': { this.ui.openShopDesk(); this.sound.play('switch'); return true; }   // Build 399
      case 'hatch': { this.useStairs('caveDown'); return true; }   // Build 435: the cave
      case 'cavesite': { this.ui.toast(`The diggers are at it: the cave is ready on day ${s.cave.ready}`); return true; }
      case 'cstairs': { this.useStairs('caveUp'); return true; }
      case 'cdig': { this.ui.openCaveDig(); return true; }
      case 'cask': { if (S.caskFull(tileAt(s.world, o.x, o.y)?.obj)) this.ui.openCask(o.x, o.y); else { const r = S.pickUpThing(s, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.ok) { this.sound.play('pickup'); this.save(); } } return true; }   /* Build 657 */
      case 'cshelf': { if (S.isWheel(it) || S.isCask(it)) { const r = S.shelfPut(s, o.x, o.y, this.selected); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 1.2, '#f6c453'); this.sound.play('drop'); this.save(); } } else this.ui.openCaveShelf(o.x, o.y); return true; }
      case 'whshelf': { const c = S.isRack(tileAt(s.world, o.x, o.y)?.obj) && tileAt(s.world, o.x, o.y).obj.shelves[o.shelf], r = c ? S.rackTake(s, o.x, o.y, o.shelf) : S.rackPut(s, o.x, o.y, o.shelf); if (r.msg) this.ui.toastRes(r); if (r.ok) { if (r.float) this.addFloat(r.float, o.x + 0.5, o.y - 1, '#ffffff'); this.sound.play('drop'); this.save(); } return true; }   // Build 398
      case 'dcrate': { const ob = s.world.tiles[o.y * s.world.w + o.x].obj; if (it?.tool === 'hoe') { const r = S.clearCrate(s, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y, '#ffffff'); this.sound.play('stake'); this.save(); } return true; } if (s.barrow?.held) { if (S.barrowFoodSlot(s) < 0) this.ui.toast('Nothing in the barrow to tip'); else if (S.dcrateCount(ob) >= S.crateHolds(this.state)) this.ui.toast('The crate is full. The truck comes tonight.'); else { this.startAction('drop', o.x, o.y, S.dropSeconds(s)); this.action.into = 'dcrate'; this.action.from = 'barrow'; } return true; }   // Build 100: tip the barrow in, a crop at a time at your hands' pace
        if (!S.dcrateTakes(it)) { this.ui.toast(S.dcrateCount(ob) ? (S.vanFood(ob) ? 'Food for the van: carry it to the van, or let a crate pusher load it.' : 'The truck collects it once it is loaded.') : 'Hold crops, dried goods, eggs, milk, meat or packed food to drop them in'); return true; }   /* Build 461: eggs, milk and meat too (the crate took them; the click never let them through) */ if (S.dcrateCount(ob) >= S.crateHolds(this.state)) { this.ui.toast(`The crate is full: onto the ${S.foodCrate(ob) ? 'van' : 'truck'} with it.`); return true; } this.startAction('drop', o.x, o.y, S.dropSeconds(s)); this.action.into = 'dcrate'; return true; }   // Build 275: food too
      case 'gate': { this.ui.openGate(o.x, o.y); return true; }   // Build 178: its panel
      case 'filter': { this.ui.openFilter(o.x, o.y); return true; }   // Build 176: its panel, whatever is in hand
      case 'planter': { if (it?.kind === 'seed' || it?.kind === 'fert') { const r = S.loadPlanter(s, this.selected, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.2, '#f6c453'); this.sound.play('rackPlace'); this.save(); } return true; } if (it) { this.ui.toast('Seeds or fertiliser load it; empty hands take them back or switch it; E opens it'); return true; } const o2 = s.world.tiles[o.y * s.world.w + o.x].obj; if (S.planterCount(o2)) { const r = S.unloadPlanter(s, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.2, '#f6c453'); this.sound.play('scoop'); this.save(); } return true; } const r = S.toggleMachine(s, o.x, o.y); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.2, '#ffffff'); this.sound.play('switch'); this.save(); } return true; }
      case 'pusher':
      case 'mswitch': { const r = S.toggleMachine(s, o.x, o.y); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.2, '#ffffff'); this.sound.play('switch'); this.save(); } return true; }
      case 'stove': { if (it?.tool === 'can' || it?.kind === 'salt' || it?.kind === 'slice') { const r = it.tool === 'can' ? S.addWater(s, o.x, o.y, 1) : it.kind === 'salt' ? S.addSalt(s, o.x, o.y, 1) : S.addCroutons(s, o.x, o.y, this.selected); if (r.msg) this.ui.toastRes(r); if (r.ok) { this.addFloat(r.float, o.x + 0.5, o.y - 0.6, it.tool === 'can' ? '#8cc6f0' : '#f6c453'); this.sound.play(it.tool === 'can' ? 'water' : 'rackPlace'); this.save(); } else this.ui.openStove(o.x, o.y); return true; }   // Build 262: water from the can, salt, croutons
        if (S.potIng(it) || S.meatRefusal(it, true)) { const r = S.addToPot(s, o.x, o.y, this.selected, Infinity); if (r.msg) this.ui.toastRes(r); if (r.ok) { this.addFloat(r.float, o.x + 0.5, o.y - 0.6, '#f6c453'); this.sound.play('rackPlace'); this.save(); } return true; } this.ui.openStove(o.x, o.y); return true; }   // Build 242
      case 'dispatch': { if (it?.kind === 'dish') { const r = S.putInDispatch(s, o.x, o.y, this.selected); if (r.msg) this.ui.toastRes(r); if (r.ok) { this.addFloat(r.float, o.x + 0.5, o.y - 0.2, '#f6c453'); this.sound.play('drop'); this.save(); } return true; } this.ui.openDispatch(o.x, o.y); return true; }
      case 'fault': { this.ui.openFault(o.x, o.y); return true; }   // Build 782
      case 'easel': { if (it?.kind === 'picture') { (this.guest ? this.coop.ui : this.ui).artDo('hang', o.y * s.world.w + o.x, it.pic); /* a guest's own ui is a stand-in that only opens panels and says words */ return true; } this.ui.openEasel(o.x, o.y); return true; }   // Build 768 (795: the one in your hand goes straight up)
      case 'lamp': return true;   // Build 791
      case 'cup': return true;   // Build 786: a look; held, it lifts
      case 'stockboard': { this.ui.openStockBoard(); return true; }   // Build 734
      case 'ksign': { markKitchenSeen(s); this.ui.openCatalogue('kitchen'); return true; }   // Build 462: seen
      // Build 248: the bakery
      case 'kettle': case 'packer': case 'mixer': case 'proofer': case 'tunnel': case 'vat': case 'chopper': case 'stockpot': case 'piefill': { const ob = tileAt(s.world, o.x, o.y).obj; if (S.factoryWants(ob, it)) { const r = S.loadFactory(s, o.x, o.y, this.selected); if (r.msg) this.ui.toastRes(r); if (r.ok) { this.addFloat(r.float, o.x + 0.5, o.y - 0.8, '#f6c453'); this.sound.play('rackPlace'); this.save(); } return true; } this.ui.openFactory(o.x, o.y); return true; }   // Build 254
      case 'fridge': case 'freezer': { if (S.coldTakes(it)) { const r = S.intoCold(s, o.x, o.y, this.selected); if (r.msg) this.ui.toastRes(r); if (r.ok) { this.addFloat(r.float, o.x + 0.5, o.y - 0.8, '#bfe3f5'); this.sound.play('fridge'); this.save(); } return true; } this.ui.openCold(o.x, o.y); return true; }   // Build 252
      case 'caketable': { if (it?.kind === 'layer' && !tileAt(s.world, o.x, o.y).obj.cake?.ops.length) { const r = S.putLayer(s, o.x, o.y, this.selected); if (r.msg) this.ui.toastRes(r); if (!r.ok) return true; this.sound.play('rackPlace'); this.save(); } this.ui.openCakeTable(o.x, o.y); return true; }   // Build 835
      case 'cutboard': { const ob = tileAt(s.world, o.x, o.y).obj; if ((!S.onBoard(ob) || (ob.chop && it?.kind === 'crop')) && S.boardTakes(it)) { const r = S.putOnBoard(s, o.x, o.y, this.selected, this.shiftHeld ? 99 : 1); if (r.msg) this.ui.toastRes(r); if (!r.ok) return true; this.sound.play('rackPlace'); this.save(); } this.ui.openCutboard(o.x, o.y); return true; }   // Build 251: bread in hand goes on, and the board opens
      case 'icemachine': { const mo = tileAt(s.world, o.x, o.y)?.obj; if (S.icePhase(mo) === 'fill' && ['milk', 'sugar', 'crop'].includes(it?.kind)) { const r = S.icePut(s, o.x, o.y, this.selected); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.6, '#f6c453'); this.sound.play('scoop'); this.save(); } return true; } if (S.icePhase(mo) === 'fill' && S.iceOut(mo) && !it) { const r = S.iceTake(s, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.6, '#f6c453'); this.sound.play('pickup'); this.save(); } return true; } this.ui.openIceMachine(o.x, o.y); return true; }   // Build 450
      case 'cheesevat': { const ph = S.vatPhase(s, o.x != null ? tileAt(s.world, o.x, o.y).obj : null); if (ph === 'fill' && ['milk', 'salt', 'crop'].includes(it?.kind)) { const r = S.vatPut(s, o.x, o.y, this.selected); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.6, '#f6c453'); this.sound.play('scoop'); this.save(); } return true; } this.ui.openCheeseVat(o.x, o.y); return true; }   // Build 436
      case 'mashtun': { const act = (r, snd) => { if (r.msg) this.ui.toastRes(r); if (r.ok) { if (r.float) this.addFloat(r.float, o.x + 0.5, o.y - 0.6, '#f6c453'); this.sound.play(snd); this.save(); } return true; };   // Build 650
        if (S.isMalt(s, it) || S.isPress(s, it)) return act(S.tunLoad(s, o.x, o.y, this.selected), 'scoop'); if (it?.kind === 'yeast' && tileAt(s.world, o.x, o.y).obj?.wort?.press) return act(S.tunCask(s, o.x, o.y, this.selected), 'drop');   /* 696: fruit to press; yeast casks the juice */ if (it?.tool === 'can') return act(S.tunWater(s, o.x, o.y), 'fill'); this.ui.openMashTun(o.x, o.y); return true; }
      case 'copper': { const act = (r, snd) => { if (r.msg) this.ui.toastRes(r); if (r.ok) { if (r.float) this.addFloat(r.float, o.x + 0.5, o.y - 0.6, '#f6c453'); this.sound.play(snd); this.save(); } return true; }; const ob = tileAt(s.world, o.x, o.y).obj;
        if (S.isHops(s, it) && ob.wort && !ob.done) return act(S.copperHops(s, o.x, o.y, this.selected), 'scoop'); if (it?.kind === 'yeast' && ob.done) return act(S.copperCask(s, o.x, o.y, this.selected), 'drop'); if (!it && ob.done) return act(S.takeBottles(s, o.x, o.y), 'pickup'); this.ui.openCopper(o.x, o.y); return true; }
      case 'churn': { const act = (r, snd) => { if (r.msg) this.ui.toastRes(r); if (r.ok) { if (r.float) this.addFloat(r.float, o.x + 0.5, o.y - 0.6, '#f6c453'); this.sound.play(snd); this.save(); } return true; };   // Build 363
        if (it?.kind === 'milk') return act(S.loadChurn(s, o.x, o.y, this.selected), 'scoop'); if (it?.kind === 'butter') return act(S.wrapButter(s, o.x, o.y, this.selected), 'drop'); if (it?.kind === 'bpaper') return act(S.wrapButter(s, o.x, o.y), 'drop'); if (!it && S.churnButter(tileAt(s.world, o.x, o.y).obj)) return act(S.takeButter(s, o.x, o.y), 'scoop'); this.ui.openChurn(o.x, o.y); return true; }
      case 'mill': case 'crock': case 'bowl': case 'oven': {
        const ob = tileAt(s.world, o.x, o.y).obj, act = (r, snd) => { if (r.msg) this.ui.toastRes(r); if (r.ok) { if (r.float) this.addFloat(r.float, o.x + 0.5, o.y - 0.6, '#f6c453'); this.sound.play(snd); this.save(); } return true; };
        if (o.kind === 'mill') { if (it?.kind === 'crop') return act(S.loadMill(s, o.x, o.y, this.selected), 'rackPlace'); if (!it && S.flourIn(ob)) return act(S.takeFlour(s, o.x, o.y), 'scoop'); this.ui.openMill(o.x, o.y); return true; }
        if (o.kind === 'crock') { if (it?.kind === 'crop' && S.crockFruit(s.species[it.species]) && S.crockStage(ob) === 'empty') return act(S.crockAddFruit(s, o.x, o.y, this.selected), 'rackPlace'); this.ui.openCrock(o.x, o.y); return true; }
        if (o.kind === 'bowl') { if (ob.mix) { if (S.mixTakes(s, ob, it)) return act(S.addToMix(s, o.x, o.y, this.selected), 'scoop'); this.ui.openBowl(o.x, o.y); return true; } if (!ob.knead && ['flour', 'yeast', 'salt', 'sugar', 'chopped', 'milk', 'butter', 'egg'].includes(it?.kind)) return act(S.addToBowl(s, o.x, o.y, this.selected), 'scoop'); if (!ob.knead && it?.tool === 'can' && S.doughIn(ob)) return act(S.pourWater(s, o.x, o.y), 'water'); this.ui.openBowl(o.x, o.y); return true; }
        if (it?.kind === 'caketin' && !ob.tray && !ob.ready) return act(S.tinIn(s, o.x, o.y, this.selected), 'rackPlace'); if (it?.kind === 'tray' && !ob.tray && !ob.ready) return act(S.trayIn(s, o.x, o.y, this.selected), 'rackPlace'); if (it?.kind === 'egg' && ob.tray && !(ob.tray.baked > 0)) return act(S.eggWash(s, o.x, o.y, this.selected), 'scoop'); this.ui.openOven(o.x, o.y); return true; }   // Build 394: an egg in hand washes the tray
      case 'sugarworks': { if (it?.kind === 'crop') { const r = S.loadSugarWorks(s, o.x, o.y, this.selected); if (r.msg) this.ui.toastRes(r); if (r.ok) { this.addFloat(r.float, o.x + 0.5, o.y - 0.6, '#f6c453'); this.sound.play('rackPlace'); this.save(); } return true; } const t0 = s.world.tiles[o.y * s.world.w + o.x].obj; if (!it && t0.made) { const r = S.takeMadeSugar(s, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.ok) { this.addFloat(r.float, o.x + 0.5, o.y - 0.6, '#ffffff'); this.sound.play('scoop'); this.save(); } return true; } this.ui.openSugarWorks(o.x, o.y); return true; }   // Build 245
      case 'dryer': { if (it?.kind === 'crop') { const r = S.loadDryer(s, this.selected, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.2, '#f6c453'); this.sound.play('rackPlace'); this.save(); } return true; } if (it) { this.ui.openDryer(o.x, o.y); return true; } if (!s.world.tiles[o.y * s.world.w + o.x].obj.out?.length) { const r = S.toggleMachine(s, o.x, o.y); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.2, '#ffffff'); this.sound.play('switch'); this.save(); } return true; } const r = S.takeHeld(s, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.2, '#f6c453'); this.sound.play('scoop'); this.save(); } return true; }
      case 'machine': { { const bt = tileAt(s.world, o.x, o.y); if (bt?.belt && !bt.obj && S.ridesBelt(it)) { this.beltPut(o.x, o.y); return true; } if (bt?.belt && it?.kind === 'belt') { const r = S.turnBelt(s, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y, '#ffffff'); this.sound.play('beltLay'); this.save(); } return true; } }   // Build 183: belt in hand turns it   // Build 179: a crop in hand goes on the belt
        if (it && it.kind !== 'crop' && it.kind !== 'product') { this.ui.toast('Empty hands, or a crop in hand, to take the crops'); return true; } const r = S.takeHeld(s, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.2, '#f6c453'); this.sound.play('scoop'); this.save(); } return true; }   // Build 175: a crop in hand takes them too
      case 'hen': { const r = S.pickHen(s, o.x, o.y, o.i); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, s.player.x, s.player.y - 1.2, '#f6c453'); this.sound.play('pickup'); this.save(); } return true; }   // Build 327
      case 'fishfeeder': { if (S.isFishFeed(s, it)) { const r = S.fillFishFeeder(s, this.selected, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.2, '#f6c453'); this.sound.play('drop'); this.save(); } return true; } if (!S.fishFeedIn(tileAt(s.world, o.x, o.y)?.obj)) { this.ui.toast('The feeder is empty: fill it with crops', 'warn'); return true; } if (this.feederShut(o.x, o.y)) { this.ui.toast(this.feederShut(o.x, o.y) === 'ice' ? 'The pond is frozen: the pellets would lie on the ice' : 'The mats are over the water: it feeds them at night all the same', 'warn'); return true; } this.feedShow(o.x, o.y); this.sound.play('scoop'); return true; }   // Build 725: the crank, for the look of it
      case 'feeder': { if (!S.henFood(s, it)) return true; const r = S.feedFeeder(s, this.selected, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.2, '#f6c453'); this.sound.play('drop'); this.save(); } return true; }
      case 'stable': { const r = S.horseFood(s, it) ? S.feedStable(s, this.selected, o.x, o.y) : it?.kind === 'mare' || it?.kind === 'stallion' ? S.addHorse(s, this.selected, o.x, o.y) : s.riding ? S.stableHorse(s, o.x, o.y) : { ok: false, msg: 'E opens the stable; click a grown horse on the grass with empty hands to ride her' };   /* 703: riding, a click puts her in */ if (r.msg) this.ui.toastRes(r); if (r.ok) { if (r.float) this.addFloat(r.float, o.x + 1, o.y - 0.3, '#f6c453'); this.sound.play('drop'); this.save(); } return true; }   // Build 477
      case 'barn': { const r = S.cowFood(s, it) ? S.feedBarn(s, this.selected, o.x, o.y) : it?.kind === 'cow' || it?.kind === 'bull' ? S.addCow(s, this.selected, o.x, o.y) : S.takeMilk(s, o.x, o.y);   // Build 360
        if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.8, '#f6c453'); this.sound.play('drop'); this.save(); } return true; }
      case 'coop': { const r = s.barrow?.held && s.barrow.slots.slots.some(i => i?.kind === 'bcrate') ? S.releaseBirds(s, o.x, o.y) : S.henFood(s, it) ? S.feedCoop(s, this.selected, o.x, o.y) : it?.kind === 'hen' || it?.kind === 'rooster' ? S.addHen(s, this.selected, o.x, o.y) : it?.kind === 'bird' ? { ok: false, msg: 'Crated birds go to the butcher, at the market' } : S.takeEggs(s, o.x, o.y);   // Build 329: grain into its dish
        if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.6, '#f6c453'); this.sound.play('drop'); this.save(); } return true; }   // Build 316
      case 'cistern': { const ob = tileAt(s.world, o.x, o.y)?.obj; if (!ob) return true;   // Build 349
        if (!it) { if ((ob.water || 0) < 1 && (s.thirst ?? 100) < 95) { this.ui.toast('The tank is empty'); return true; } this.startAction('drink', o.x, o.y, CONFIG.actions.drinkSeconds); this.action.cistern = true; return true; }
        if (it.kind === 'tool' && it.tool === 'can') { if (s.can.water >= s.can.capacity) { this.ui.toast('The can is already full'); return true; } if ((ob.water || 0) < 1) { this.ui.toast('The tank is empty'); return true; } this.startAction('fill', o.x, o.y, CONFIG.actions.fillSeconds); this.action.cistern = true; return true; }
        this.ui.toast('Empty hands to drink, or the can to fill it'); return true; }
      case 'fueltank': { if (it?.kind !== 'fuel') return true; const r = S.useItem(s, this.selected, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.4, '#f6c453'); this.sound.play('fuelPour'); this.save(); } return true; }   // Build 247
      case 'bigtank': { this.ui.openBigTank(o.x, o.y); return true; }   // Build 786
      case 'tanksq': { this.ui.openTankSquare(o.x, o.y); return true; }
      case 'plantsq': { this.ui.openFilterSquare(o.x, o.y); return true; }   // Build 414
      case 'twinsq': { this.ui.openFilterPair(o.x, o.y); return true; }   // Build 620
      case 'wtower': case 'engsq': { if (it?.kind === 'fuel') { const r = S.useItem(s, this.selected, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.2, '#f6c453'); this.sound.play('fuelPour'); this.save(); } return true; } if (o.kind === 'wtower') this.ui.openTower(o.x, o.y); else this.ui.openEngSquare(o.x, o.y); return true; }   // Build 308
      case 'generator': { if (it?.kind === 'fuel') { const r = S.useItem(s, this.selected, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.2, '#f6c453'); this.sound.play('fuelPour'); this.save(); } return true; } if (S.stationAt(s, o.x, o.y)) { this.ui.openStation(o.x, o.y); return true; } if (S.genSquare(s, o.x, o.y)) { this.ui.openGenSquare(o.x, o.y); return true; } const r = S.toggleGenerator(s, o.x, o.y); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.2, '#f6c453'); this.sound.play('switch'); this.save(); } return true; }
      case 'sign': { if (s.truck && s.parcels?.length) return this.interact({ kind: 'crate', near: BUILDINGS.sign }); this.openSign(); return true; }
      case 'roadsign': { this.travelTo('market'); return true; }
      case 'homesign': { this.travelTo('farm'); return true; }
      case 'wheel': { this.ui.openWheel(); return true; }
      case 'basket': { this.ui.openBasket(); return true; }
      case 'roots': { this.ui.openRoots(); return true; }
      case 'egg': { this.ui.openEgg(); return true; }
      case 'clock': { this.ui.openClock(); return true; }   // Build 203
      case 'bj': { this.ui.openBlackjack(o.table); return true; }   // Build 213
      case 'pk': { this.ui.openPachinko(o.m); return true; }   // Build 214
      case 'plinko': { this.ui.openPlinko(o.m); return true; }   // Build 223
      case 'exchange': { this.ui.openExchange(); return true; }   // Build 216
      case 'bank': { this.ui.openBank(); return true; }   // Build 222
      case 'treasury': { this.ui.openTreasury(); return true; }
      case 'paper': { this.ui.openGazette(); return true; }   // Build 233; Build 236: the Exchange's own paper, the markets only
      case 'hallDoor': { this.useStairs('hallIn'); return true; }
      case 'butcherDoor': { this.useStairs('butcherIn'); return true; }   // Build 333
      case 'fishDoor': { this.useStairs('fishIn'); return true; }   // Build 729
      case 'courseGate': { this.useStairs('courseIn'); return true; }   // Build 479 (484: the course is a place)
      case 'courseDesk': { this.enterCourse(); return true; }   // Build 484: the office
      case 'bookie': { if (this.coop?.visiting) { this.coop.input('open', { m: 'openBookie' }); return true; } this.ui.openBookie(); return true; }   // Build 485
      case 'snacks': { if (this.coop?.visiting) { this.coop.input('open', { m: 'openSnacks' }); return true; } this.ui.openSnacks(); return true; }
      case 'stand': { if (this.coop?.visiting) { this.coop.input('sit', { x: this.mouse.tx + 0.5, y: this.mouse.ty }); return true; } const r = CR.sitAt(s, (this.mouse.x + this.cam.x) / T, (this.mouse.y + this.cam.y) / T, this.coop?.seatsTaken?.() || new Set(), CR.crowdSeats(S.dayOf(s), RA.crowdFill(s))); if (r.msg) this.ui.toastRes(r); if (r.ok) { this.sound.play('drop'); this.guest?.link.send({ t: 'sat', x: s.player.x, y: s.player.y, sit: s.player.sit }); /* 794: a friend's click is done here, and their screen was never told: seated for us, standing for them, no race to watch */ } return true; }   // Build 530: the seat you clicked (it sat you in the nearest free one, a jump)
      case 'paddockGate': { this.toPost(); return true; }
      case 'butcher': { this.ui.openButcher(); return true; }
      case 'fishLots': case 'auctioneer': { if (o.kind === 'fishLots' && s.carrying === 'thing' && s.carriedThing?.kind === 'tub' && s.carriedThing.fish?.length && FMK.myLots(s).length < FMK.FISHMKT.palletX.length) { const r = S.layOutLots(s); if (r.msg) this.ui.toastRes(r); if (!r.ok) return true; this.sound.play('drop'); this.save(); } this.ui.openFishAuction(); return true; }   // Build 730
      case 'pkc': { this.ui.openPkCounter(); return true; }
      case 'cashier': { this.ui.openCashier(); return true; }
      case 'soon': { this.ui.toast(`${o.what} opens soon`); return true; }
      case 'lhorse': { const r = S.mountLoose(s, o.k); if (r.msg) this.ui.toastRes(r); if (r.ok) { this.addFloat(r.float, s.player.x, s.player.y - 1.2, '#f6c453'); this.sound.play('pickup'); this.save(); } return true; }   // Build 703: back on a horse left on the farm
      case 'phorse': { const r = S.mountParked(s, o.k); if (r.msg) this.ui.toastRes(r); if (r.ok) { this.addFloat(r.float, s.player.x, s.player.y - 1.2, '#f6c453'); this.sound.play('pickup'); this.save(); } return true; }   // Build 666: back on a horse left in the square
      case 'forklift': { const r = S.mountForklift(s); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, s.player.x, s.player.y - 1.4, '#ffffff'); this.sound.play(r.float === 'On' ? 'switch' : 'drop'); this.save(); } return true; }
      case 'hcart': {   // Build 805: tip the barrow in, hitch it or let go, load it, or look in it
        if (s.barrow?.held) { const c = S.canTip(s); if (!c.ok) { if (c.msg) this.ui.toast(c.msg, 'warn'); return true; } const H = s.hcart, p = s.player; this.startAction('tip', Math.floor(H.x), Math.floor(H.y - 0.4), TIP.secs); this.action.dur = TIP.secs; p.dir = H.x < p.x ? 'left' : 'right'; placeBarrow(s.barrow, p); return true; }
        if (s.riding || s.hcart.held) { const r = S.hitchHcart(s); if (r.msg) this.ui.toastRes(r); if (r.ok) { this.addFloat(r.float, s.player.x, s.player.y - 1.9, '#ffffff'); this.sound.play(s.hcart.held ? 'pickup' : 'drop'); this.save(); } return true; }
        if (it && it.kind !== 'tool') { const r = S.putInHcart(s, this.selected); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, s.hcart.x, s.hcart.y - 1.9, '#f6c453'); this.sound.play('drop'); this.save(); } return true; }
        this.ui.openChest(s.hcart.slots); return true; }
      case 'barrow': { if (it && it.kind !== 'tool') { const r = S.putInBarrow(s, this.selected); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, s.barrow.x + 0.5, s.barrow.y - 0.2, '#f6c453'); this.sound.play('drop'); this.save(); } return true; } const r = S.grabBarrow(s); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, s.barrow.x + 0.5, s.barrow.y - 0.2, '#ffffff'); this.sound.play('pickup'); } return true; }
      case 'board': { this.ui.openCrate(); return true; }   // Build 759: the contracts are gone; the board says what goes tonight
      case 'van': { if (s.forklift?.mounted && s.forklift.crates.length) { const r = S.forkLoadVan(s); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.8, '#f6c453'); this.sound.play('stake'); this.save(); } return true; }   /* 806 (Cillian): the forks first, whatever is in your pocket: it said loose food, or nothing */ if (it && (S.dcrateTakes(it) || it.kind === 'tub' || it.dish)) { this.ui.toast('The van takes crates, not loose food: fill a delivery crate on the kitchen floor or on the van\'s gravel, then carry it here', 'warn'); return true; }   /* Build 639: a word, not silence. Cillian */ this.ui.openVan(); return true; }   // Build 275
      case 'freight': { if (s.forklift?.mounted && s.forklift.crates.length) return this.interact({ ...o, kind: 'truck' }); this.ui.openFreight(); return true; }   // Build 373
      case 'truck': { if (s.forklift?.mounted && s.forklift.crates.length) { if (this.forkAnim) return true; const was = [...s.forklift.crates], r = S.forkLoad(s); if (r.msg) this.ui.toastRes(r); if (r.float) { this.forkAnim = { kind: 'load', t: 0, crates: was, n: r.n || 1, b: r.b || 0 }; const sp = S.truckSpotOf(s, r.b || 0); this.addFloat(r.float, sp.x + 1.5, sp.y - 0.3, '#f6c453'); this.sound.play('pickup'); this.save(); } return true; } this.ui.openCrate(); return true; }
      case 'bayspot': { const r = s.forklift?.mounted && s.forklift.crates.length ? S.forkDrop(s, o.x, o.y) : it?.kind === 'bin' ? S.useItem(s, this.selected, o.x, o.y) : S.setCrate(s, o.x, o.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y, '#ffffff'); this.sound.play('stake'); this.save(); } return true; }
      case 'storeDoor': { this.useStairs('storeIn'); return true; }   // Build 452
      case 'iceplot': { if (s.icecream?.truck) this.ui.openIceTruck(); return true; }
      case 'icecounter': { if (S.behindCounter(s)) this.ui.openIceServe('store'); else this.ui.openIceStore(); return true; }   // Build 456: behind it, serve
      case 'iceboard': { this.ui.openIceBoard(); return true; }
      case 'storeExit': { this.useStairs('storeOut'); return true; }
      case 'icetruck': { const r = S.isIceCream(it) ? S.truckStock(s, this.selected, MARKET) : it?.kind === 'fuel' ? S.truckFuel(s, this.selected, MARKET) : null; if (!r) { if (S.atTruck(s, MARKET) && M.marketOpen(s)) this.ui.openIceServe('truck'); else this.ui.openIceTruck(); return true; }   /* Build 456: at the hatch, serve */ if (r.msg) this.ui.toastRes(r); if (r.float) { const K = MARKET.icetruck; this.addFloat(r.float, K.x + K.w / 2, K.y - 0.4, '#f6c453'); this.sound.play('pickup'); this.save(); } return true; }   // Build 451
      case 'computer': { this.ui.openComputer(); return true; }   // Build 760
      case 'townboard': { this.ui.openTownBoard(); this.sound.play('ui'); return true; }   // Build 757
      case 'mstore': { const ch = s.market.store; if (it && it.kind !== 'tool') { const r = S.stash(s, this.selected, ch); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.near.x + 0.5, o.near.y - 0.2, '#f6c453'); this.sound.play('chest'); } } else this.ui.openChest(ch); return true; }
      case 'seat': {   // Build 127/128: sit on the free seat nearest where you clicked ('seat', not 'bench': that is the breeding bench), facing the fountain; any move stands you up
        const taken = M.seatTaken(s), mx = (this.mouse.x + this.cam.x) / T, seat = M.seatsOf(true).filter(q => q.bench === o.bench && !taken.has(`${q.x},${q.y}`)).sort((a, b) => Math.abs(a.x - mx) - Math.abs(b.x - mx))[0];
        if (!seat) { this.ui.toast('No room on this bench'); return true; }
        s.player.sit = `${seat.x},${seat.y}`; s.player.x = seat.x; s.player.y = seat.y; s.player.dir = 'up'; this.sound.play('drop'); return true;
      }
      case 'fountain': { if (it) { this.ui.toast('Empty hands to drink'); return true; } this.startAction('drink', MARKET.fountain.x, MARKET.fountain.y, CONFIG.actions.drinkSeconds); this.action.clean = true; return true; }   // Build 349: clean water
      case 'cakeasker': { this.ui.openCakeAsk(); return true; }   // Build 836
      case 'cakecollect': { this.ui.openCakeOrders(o.id); return true; }
      case 'artcaller': { this.ui.openOffer(); return true; }   // Build 761
      case 'stall': { this.ui.stallPick = M.sellable(it) ? this.selected : null; this.ui.openStall(); return true; }   // Build 180: price it first, then put it out
      case 'merchant': { this.ui.openMerchant(o.key); return true; }
      case 'fchest': { const ch = s.world.tiles[o.y * s.world.w + o.x].obj; if (it && it.kind !== 'tool') { const r = S.stash(s, this.selected, ch); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, o.x + 0.5, o.y - 0.2, '#f6c453'); this.sound.play('chest'); } } else this.ui.openChest(ch); return true; }
      case 'chest': { if (it && it.kind !== 'tool') { const r = S.stash(s, this.selected); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, BUILDINGS.chest.x + 0.5, BUILDINGS.chest.y - 0.2, '#f6c453'); this.sound.play('chest'); } } else this.ui.openChest(); return true; }
      case 'sip': { this.startAction('sip', Math.floor(s.player.x), Math.floor(s.player.y) + 2, CONFIG.actions.sipSeconds); return true; }   // facing you, to drink
      case 'eat': { this.startAction('eat', Math.floor(s.player.x), Math.floor(s.player.y), CONFIG.actions.eatSeconds); return true; }
      case 'rider': { const r = S.dismountHorse(s); if (r.msg) this.ui.toastRes(r); if (r.ok) { this.addFloat(r.float, s.player.x, s.player.y - 1.2, '#f6c453'); this.sound.play('drop'); this.save(); } return true; }   // Build 701: a click on yourself on horseback, as E
      case 'ale': { this.startAction('ale', Math.floor(s.player.x), Math.floor(s.player.y) + 2, CONFIG.actions.sipSeconds); return true; }   // Build 545: drunk like the bottle, facing you
      case 'tend': { if (!S.inReach(s, tx, ty)) { this.ui.toast('Too far', 'warn'); return true; } if (!this.action) this.startAction('tend', tx, ty, CONFIG.tend.seconds); return true; }   // Build 322: crouch and see to it
      case 'harvest': { if (!S.inReach(s, tx, ty)) { this.ui.toast('Too far', 'warn'); return true; } const r = S.useItem(s, it ? -1 : this.selected, tx, ty); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, tx + 0.5, ty, '#ffffff'); this.sound.play('harvest'); this.fx('burst', { x: tx + 0.5, y: ty + 0.55 }); } return true; }   /* Build 693: the harvest pops */ /* 701: friends see it too */
    }
    return false;
  }
  playerRect() { const p = this.state.player, T2 = T; return { x: Math.round(p.x * T2 - T2 / 2) - this.cam.x, y: Math.round(p.y * T2) - this.cam.y - PLAYER_H * CONFIG.scale + 3 * CONFIG.scale, w: T2, h: PLAYER_H * CONFIG.scale }; }
  mouseOnPlayer() { const r = this.playerRect(); return this.mouse.x >= r.x + 8 && this.mouse.x < r.x + r.w - 8 && this.mouse.y >= r.y && this.mouse.y < r.y + r.h; }
  near(b, d) { const p = this.state.player; const cx = Math.min(Math.max(p.x, b.x), b.x + b.w), cy = Math.min(Math.max(p.y, b.y), b.y + b.h); return Math.hypot(p.x - cx, p.y - cy) < d; }
  actSound(type) { return ACTION_SOUND[type]; }
  actPeriod(type) { return ACTION_PERIOD[type]; }
  startAction(type, x, y, dur) {
    { const E = CONFIG.energy, need = { hoe: E.hoe, water: E.water, plant: E.plant, pull: E.harvest, clear: E.clear, flatten: E.clear, wither: E.clear, drain: E.clear, tend: CONFIG.tend.energy }[type];   /* Build 751: too tired: said now, no stroke first */
      if (need != null && this.state.energy < need * S.workMul(this.state)) { const now = performance.now(); if (!(this.tiredSaid > now - 1500)) { this.tiredSaid = now; this.ui.toast('Too tired: eat something or sleep to get your energy back', 'warn'); } this.action = null; return false; } }
    if ((this.guest ? this.coop?.peers.get(this.guest.slot)?.emo : this.emote)?.id === 'fall') { this.action = null; return false; }   // Build 830: face down
    let miss = false; if (CLUMSY.has(type)) { const c = clumsy(tipsyOf(this.state), Math.random()), q = c === 'aside' ? this.bedBeside(type, x, y) : null; if (q) [x, y] = q; else miss = !!c; }
    this.facePoint(x + 0.5, y + 0.5); this.action = { type, x, y, miss, t: 0, dur: dur * S.actionFactor(this.state), slot: this.selected };
    { const p = ACTION_PERIOD[type]; if (p) { this.action.period = p; this.action.nextSound = p; } }   // the sound keeps time with the animation: a stroke every period until it is done
    this.sound.play(ACTION_SOUND[type]);
  }
  // Build 830: tipsy III, a stroke lands on a bed beside the one you meant: one it does no harm to, or none
  bedBeside(type, x, y) {
    if (!['hoe', 'water', 'plant'].includes(type)) return null; const s = this.state, w = s.world, L = [];
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b, t = tileAt(w, X, Y); if ((!a && !b) || !t || t.obj || !S.inReach(s, X, Y)) continue; if (type === 'water' ? t.tilled : type === 'plant' ? t.tilled && !t.crop : t.t === 'grass' && !t.tilled && !t.crop && !t.track && !t.path && !t.kfloor && !t.pipe && !t.line && !t.belt && !isTree(w, X, Y) && isOwnedFarmland(w, X, Y)) L.push([X, Y]); }
    return L.length ? L[Math.floor(Math.random() * L.length)] : null;
  }
  actionItem() { return this.action ? this.state.inventory.slots[this.action.slot] : null; }
  finishAction() {
    const a = this.action, s = this.state; this.action = null; this.coop?.markDirty();
    if (a.miss) { this.lastHoldKey = null; this.addFloat(['Missed', 'Whoops', 'Hic!'][Math.floor(Math.random() * 3)], a.x + 0.5, a.y, '#f0b8a0'); return; }   // Build 830: nothing spent, nothing done; held, it tries again
    if (a.type === 'fill' && a.cistern) { const r = S.fillCanAt(s, a.x, a.y); if (r.msg) this.ui.toastRes(r); if (r.float) this.addFloat(r.float, s.player.x, s.player.y - 1.6, '#8cc6f0'); return; }   // Build 349
    if (a.type === 'fill') { S.fillCan(s); this.addFloat('FULL', s.player.x, s.player.y - 1.6, '#8cc6f0'); return; }
    if (a.type === 'sip') { const r = S.sip(s, a.slot); if (r.msg) this.ui.toastRes(r); else this.addFloat(r.float, s.player.x, s.player.y - 1.6, '#8cc6f0'); this.ui.updateHud(); return; }
    if (a.type === 'drink') { const r = a.cistern ? S.drinkCistern(s, a.x, a.y) : S.drink(s, !!a.clean); if (r.msg) this.ui.toastRes(r); if (r.float) this.addFloat(r.float, s.player.x, s.player.y - 1.6, '#8cc6f0'); return; }   // Build 349: the well's brackish, the fountain and a clean tank not
    if (a.type === 'ale') { const r = S.eat(s, a.slot); if (r.msg) this.ui.toastRes(r); if (r.float) this.addFloat(r.float, s.player.x, s.player.y - 1.6, '#f6c453'); this.ui.updateHud(); return; }   // Build 545
    if (a.type === 'eat') { const r = S.eat(s, a.slot); if (r.msg) this.ui.toastRes(r); if (r.float) this.addFloat(r.float, s.player.x, s.player.y - 1.6, '#f6c453'); return; }
    if (a.type === 'dry') { const r = S.putOnSeedRack(s, a.slot, -1, S.rackAt(s, tileAt(s.world, a.x, a.y)) || s.seedRack); if (r.msg) this.ui.toastRes(r); if (r.float) this.addFloat(r.float, a.x + 0.5, a.y - 0.2, '#f6c453'); return; }
    if (a.type === 'tip') { const r = S.tipBarrow(s); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, s.hcart.x, s.hcart.y - 1.9, '#f6c453'); this.sound.play('drop'); this.save(); } return; }   // Build 805
    if (a.type === 'drop') { const into = a.into || 'crate', r = into === 'dcrate' ? (a.from === 'barrow' ? S.putInDcrate(s, S.barrowFoodSlot(s), a.x, a.y, 1, s.barrow.slots) : S.putInDcrate(s, a.slot, a.x, a.y, 1)) : S.putInCrate(s, a.slot, 1); if (r.msg) this.ui.toastRes(r); if (r.float) this.addFloat(r.float, a.x + 0.5, a.y - 0.2, '#f6c453'); if (r.full) { this.ui.toast(`The crate is full. The ${s.truck ? 'truck' : 'cart'} comes tonight.`); this.sound.play('crateFull'); } else if (r.ok && this.mouseHeld) this.dropAgain = into; return; }
    if (a.type === 'compost') { const r = S.addToCompost(s, a.slot, 1, S.binAt(s, tileAt(s.world, a.x, a.y)) || s.compost); if (r.msg) this.ui.toastRes(r); if (r.float) this.addFloat(r.float, a.x + 0.5, a.y - 0.2, '#f6c453'); if (r.full) this.ui.toast(`The bin is full. It rots down while you sleep.`); else if (r.ok && this.mouseHeld) this.dropAgain = 'compost'; return; }
    if (a.type === 'tend') { const r = S.tendCrop(s, a.x, a.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, a.x + 0.5, a.y - 0.2, '#9be07a'); this.fx('tend', { x: a.x, y: a.y, need: r.need }); this.save(); } return; }   // Build 322
    if (a.type === 'drain') { const r = S.drainSoil(s, a.x, a.y); if (r.msg) this.ui.toastRes(r); if (r.float) this.addFloat(r.float, a.x + 0.5, a.y, '#8cc6f0'); return; }
    if (['clear', 'wither', 'pull', 'flatten'].includes(a.type)) { const r = S.useItem(s, a.slot, a.x, a.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, a.x + 0.5, a.y, r.float === 'Seed back' ? '#f6c453' : '#8a6a44'); if (r.float === 'Seed back') this.sound.play('seedback'); } return; }
    const r = S.useItem(s, a.slot, a.x, a.y);
    if (r.msg) this.ui.toastRes(r); if (r.float) this.addFloat(r.float, a.x + 0.5, a.y, '#ffffff');
    if (a.type === 'plant' && r.float) this.fx('plant', { x: a.x, y: a.y });   /* Build 693: the seedling springs up */
  }
  // what the hover card shows as the tile's title
  // Build 335: the bird under the mouse, out on the grass (where the clock puts her)
  birdAtMouse() {
    const s = this.state; if (s.market?.at || !S.hensOut(s) || !this.mouse.inside) return null;
    const wx = (this.mouse.x + this.cam.x) / T, wy = (this.mouse.y + this.cam.y) / T, roam = S.roamOf(s), tm = this.henMinutes ?? s.minutes; let best = null;
    for (const { x, y, t } of S.coopTiles(s)) t.obj.hens.forEach((b, i) => { const p = S.henPos(s, x, y, i, roam.get(y * s.world.w + x) || [], tm), d = Math.abs(wx - p.x) + Math.abs(wy - (p.y - 0.4)); if (Math.abs(wx - p.x) < 0.5 && wy > p.y - 0.95 && wy < p.y + 0.15 && (!best || d < best.d)) best = { d, x, y, i, b }; });
    return best;
  }
  // Build 360: the cow under the mouse, and her card
  cowAtMouse() {
    const s = this.state; if (s.market?.at || !S.cowsOut(s) || !this.mouse.inside) return null;
    const wx = (this.mouse.x + this.cam.x) / T, wy = (this.mouse.y + this.cam.y) / T, graze = S.grazeOf(s), tm = this.henMinutes ?? s.minutes; let best = null;
    for (const { x, y, t } of S.barnTiles(s)) t.obj.herd.forEach((b, i) => { const p = S.cowPos(s, x, y, i, graze.get(y * s.world.w + x) || [], tm), d = Math.abs(wx - p.x) + Math.abs(wy - (p.y - 0.5)); if (Math.abs(wx - p.x) < 0.8 && wy > p.y - 1.05 && wy < p.y + 0.1 && (!best || d < best.d)) best = { d, x, y, i, b }; });
    return best;
  }
  cowInfo(K) {
    const s = this.state, b = K.b, CW = CONFIG.cows, sp = b.fed && s.species[b.fed.species], age = S.cowAge(s, b), word = S.cowWord(s, b), pa = S.parentsOfCow(b);
    const n = Math.round(CW.milk * S.yieldOf(b) * (S.cowPastBest(s, b) ? CW.oldMilk : 1)), gives = b.calf ? `A calf: grown in ${Math.max(0, CW.growNights - age)} ${CW.growNights - age === 1 ? 'night' : 'nights'}.` : S.isBull(b) ? `Gives no milk: the cows grazing with him now and then have a calf. His daughters give about ${Math.round(S.yieldOf(b) * 100)}% of a full milking from his side.` : `Gives ${n} ${n === 1 ? 'bottle' : 'bottles'} a night when fed full${S.cowPastBest(s, b) ? ' (old now)' : ''}${sp ? `, ${formatMoney(salePrice(s, { kind: 'milk', species: b.fed.species, q: b.fed.q || 0 }))} each` : ''}.`;
    return { title: `${S.coatName(b)} ${word.toLowerCase()}`, sub: `${pa ? pa[0].toUpperCase() + pa.slice(1) + '. ' : ''}${age} ${age === 1 ? 'day' : 'days'} old · ${S.cowKg(b)} kg · ${sp ? `${sp.name}-fed` : 'not fed here yet'}${b.meals ? `, ${b.meals} meals here${b.worth ? ` (${formatMoney(b.worth)} of grain)` : ''}` : ''}. ${gives}`,
      parts: !b.calf && S.asBeef(s, b) ? [{ head: 'At the butcher', text: `${formatMoney(S.cowWorth(s, b))} as ${S.isBull(b) ? 'he' : 'she'} is · ${formatMoney(S.cowWorth(s, b) * (Object.entries(CONFIG.beef.pieces).length ? CONFIG.beef.pieces.reduce((a, [k, n]) => a + CONFIG.beef.cuts[k] * n, 0) : 1))} in cuts, less the ${Math.round(CONFIG.beef.fee * 100)}% fee · ${CONFIG.beef.bands[S.beefBand(b)].name}${b.butcher ? ' · goes tonight' : ''}` }] : [],   // Build 370
      help: `A coat comes from the mother or the father, now and then one of the rare three (silver, cream, ginger); a cow gives so much of a full milking, about the mean of her parents', so breed good milkers with each other. A cow eats ${CW.eats} grain a night (a calf one) and gives milk only when she ate her fill and has grass to graze. Past ${CW.milkDays} days she gives less.` };
  }
  // its card: what it is, its age, how plump, what it ate, what it lays, what the butcher would give
  birdInfo(B) {
    const s = this.state, b = B.b, HC = CONFIG.hens, BC = CONFIG.butcher, band = S.birdBand(b), sp = b.fed && s.species[b.fed.species], age = S.birdAge(s, b), word = S.birdWord(s, b);
    const it = sp ? BU.asMeat(s, b) : null, v = it ? birdValue(s, it) : 0;   // Build 353: all its meals
    const pct = Math.round(S.layOf(b) * (S.pastBest(s, b) ? HC.oldLay : 1) * 100), lays = b.chick ? `A chick: grown in ${Math.max(0, HC.growNights - age)} ${HC.growNights - age === 1 ? 'night' : 'nights'}.` : S.isRooster(b) ? `Lays nothing: the hens with him lay fertile eggs. His daughters lay about ${Math.round(S.layOf(b) * 100)}% of nights from his side.` : sp ? `Lays on ${pct}% of nights${S.pastBest(s, b) ? ' (old now)' : ''}, ${b.gift === 'gold' ? `${HC.gift.gold} eggs` : 'an egg'} worth ${formatMoney(salePrice(s, { kind: 'egg', species: b.fed.species, q: b.fed.q || 0 }))}${b.gift === 'gold' ? ' each' : ''}.` : `Lays on ${pct}% of nights once she has eaten here.`;   // Build 337: her laying gene
    const gift = b.gift === 'gold' ? ` A golden hen: ${HC.gift.gold} eggs a night off the one grain. Her chicks are ordinary.` : b.gift === 'brood' ? ` A silkie: she goes broody often and sits on up to ${HC.gift.clutch} eggs at once, so they hatch together. Her chicks are ordinary.` : '';   // Build 442
    const next = S.meatBand(band + 1), parts = [{ head: 'Plumpness', text: `${S.meatBand(band).name}: ${b.meals || 0} meals here${b.worth ? ` (${formatMoney(b.worth)} of grain)` : ''}${next ? `, ${next.name === S.meatBand(band).name ? 'more' : next.name} at ${next.meals}` : ''}` }];   // Build 414: what its meals were worth
    if (sp && !b.chick) parts.push({ head: 'At the butcher', text: `${formatMoney(v)} as ${S.isRooster(b) ? 'he' : 'she'} is · ${formatMoney(v * BC.cuts.whole)} cut whole · ${formatMoney(v * (BC.cuts.breast * 2 + BC.cuts.leg * 2 + BC.cuts.bones))} in pieces` });
    return { title: `${S.featherName(b)} ${word.toLowerCase()}`, sub: `${S.parentsLine(b) ? S.parentsLine(b)[0].toUpperCase() + S.parentsLine(b).slice(1) + '. ' : ''}${age} ${age === 1 ? 'day' : 'days'} old · ${S.birdKg(b)} kg · ${sp ? `${s.species[it.species]?.name || sp.name}-fed${it.f ? ', on a mix' : b.fed.q ? ' ' + '★'.repeat(b.fed.q) : ''}` : 'not fed here yet'}. ${lays}${gift}`, parts,
      help: `Feathers come from the mother or the father, mostly one's with a touch of the other's, now and then speckled with both. Now and then a hen chick is a golden hen (${HC.gift.gold} eggs a night) or a silkie (sits on up to ${HC.gift.clutch} eggs at once): ${Math.round(HC.gift.chance[0] * 100)}% from a plain egg, up to ${Math.round(HC.gift.chance[4] * 100)}% from a legendary one; neither passes it on. A hen lays on so many of her nights, about the mean of her parents', so breed good layers with each other. A bird is named for the grain it ate most of, and fills out with every meal on your farm: small, then grown at ${BC.bands[1].meals}, plump at ${BC.bands[2].meals}. The butcher pays by everything it ate (every meal counts, stars and all) and the plumpness. A hen past ${HC.layDays} days lays every other night. Click to put ${S.isRooster(b) ? 'him' : 'her'} in the crate in your arms, four to a crate.` };
  }
  // Build 338: something dropped, under the mouse: what it is, and how to get it
  dropAtMouse() {
    const s = this.state; if (s.market?.at || !s.drops?.length || !this.mouse.inside) return null;
    const wx = (this.mouse.x + this.cam.x) / T, wy = (this.mouse.y + this.cam.y) / T; return s.drops.find(d => Math.abs(wx - d.x) < 0.4 && wy > d.y - 0.75 && wy < d.y + 0.1) || null;
  }
  // Build 398: the warehouse's floor, walls, racks and desk. Over a shelf (its rack stands taller than its tile) the rack's card
  warehouseInfo(x, y, t, plain) {
    const s = this.state, H = this.hit; if (!plain && H?.kind === 'whshelf') { x = H.x; y = H.y; t = tileAt(s.world, x, y); }
    if (S.isRack(t.obj)) { const sh = t.obj.shelves, n = sh.filter(Boolean).length; return { title: `Rack · ${n} / ${S.WH_SHELVES} crates`, sub: ['Top', 'Middle', 'Bottom'].map((k, j) => { const c = sh[2 - j]; return `${k}: ${c ? S.crateWords(s, c) + (S.saleWords(s, c) ? ` (${S.saleWords(s, c)})` : '') : 'empty'}`; }).join('. ') + '.', help: 'A crate a shelf. Click a shelf with a crate in your arms, or on the forks, to set it there; click a crate with your hands free (or room on the forks) to take it. When the online shop opens, every crate on a rack is for sale.' }; }
    if (t.obj?.kind === 'whdesk') return { title: "The shop's desk", sub: S.shopOpen(s) ? `The online shop: ${S.listedCrates(s).length} listed, ${S.allCrates(s).filter(c => c.sold).length} bought and waiting. Click to look.` : 'The online shop runs from its computer, once the shop opens.' };
    if (s.world.coldroom && inColdRoom(x, y)) return isColdWall(x, y) ? { title: 'Cold room wall', sub: 'Insulated panels.' } : { title: 'Cold room', sub: 'Kept cold: crates of milk and meat on its racks age slowly while they wait for a buyer.' };   // Build 403
    if (s.world.coldroom && x === WH_COLD_DOOR.x && y === WH_COLD_DOOR.y) return { title: 'Cold room door', sub: 'A strip curtain keeps the cold in. Walk through.' };
    if (isWhWall(x, y, !!s.world.coldroom)) return { title: 'Warehouse wall', sub: 'Corrugated steel.' };
    return { title: 'Warehouse floor', sub: 'Concrete. Crates can stand here; on the racks they are for sale.' };
  }
  tileInfo(x, y, plain = false) {
    if (!plain) { const B = this.birdAtMouse(); if (B) return this.birdInfo(B); }   // Build 335
    if (!plain) { const K = this.cowAtMouse(); if (K) return this.cowInfo(K); const KH = this.horseAtMouse(); if (KH) return this.horseInfo(KH); }   // Build 360 (477: a horse's card)
    if (!plain) { const D = this.dropAtMouse(); if (D) { const mine = D.by === S.whoMark(this.state.player); return { title: `${D.item.qty > 1 ? D.item.qty + ' × ' : ''}${itemName(D.item, this.state.species)}`, sub: `On the ground${D.name ? `, dropped by ${mine ? 'you' : D.name}` : ''}. Walk over it to pick it up${mine && !D.left ? ': step away first, then come back' : ''}.` }; } }
    if (FMK.inFishMarket(this.state)) { const F = FMK.FISHMKT; return y >= F.rows[F.mine] && y < F.rows[F.mine] + 1 && x >= 2 && x < 16.5 ? { title: 'Your pallets', sub: FMK.fishMarketBusy(this.state) ? 'The auction runs till noon.' : 'The auction runs in the mornings, five till noon.' } : y >= 3.9 && y < 7 && x >= 2 && x < 16.5 ? { title: 'Other farms\' lots', sub: 'Up for sale this morning.' } : null; }   // Build 729
    if (BU.inButcher(this.state)) return y < 5 && x >= 2 && x < 10 ? { title: 'The butcher', sub: 'Brings birds crated at your coop: buys them as they are, or cuts them for a fee.' } : null;   // Build 333
    if (HL.inHall(this.state)) return this.hallInfo(x, y);   // Build 222
    if (CZ.inVault(this.state)) return this.vaultInfo(x, y);   // Build 203
    if (CZ.inCellar(this.state)) return this.cellarInfo(x, y);   // Build 143: the cellar's own things, not the square's
    if (CR.inConcourse(this.state)) return this.concInfo(x, y); if (CR.inCourse(this.state)) return this.courseInfo(x, y);   // Build 498: their own cards (the square's showed through the floor)
    if (this.state.market?.at) return this.marketInfo(x, y);
    if (S.inCave(this.state)) return this.caveInfo(x, y);   // Build 435
    const w = this.state.world, t = tileAt(w, x, y);
    if (!t) return { title: '' };
    { const F = S.faultAt(this.state, x, y), D = F && S.FAULTS[F.kind]; if (D) return { title: D.name, sub: `Broken: ${D.says}. ${D.stops} Click it to mend it.` }; }   // Build 782
    if (t.t === 'rock') return { title: '' };   // Build 452
    if (t.t === 'shop' || t.t === 'shopwall' || t.t === 'shopdoor') { const o = t.obj; if (o?.kind === 'icecounter') return { title: 'The counter', sub: `Customers come to it while the market is open. Stand behind it to serve (quicker, and they tip), or hire servers.`, help: 'Tubs in the freezers on the work floor sell over it.' }; if (o?.kind === 'iceboard') return { title: 'The menu board', sub: 'Ice cream machines, freezers and fridges, straight into your pockets.' };
      if (!o) return { title: 'Your ice cream store', sub: t.kfloor ? 'The work floor: set ice cream machines, freezers and fridges here. The store is on the mains: no line needed.' : t.t === 'shopdoor' ? 'Out to the market.' : 'Where customers wait at the counter.' }; }
    if (w.warehouse && (inWarehouse(x, y) || (w.coldroom && inColdRoom(x, y)))) return this.warehouseInfo(x, y, t, plain);   // Build 398 (403: and the cold room)
    if (t.t === 'house') return { title: 'Farmhouse', sub: 'Your home.' };
    if (t.t === 'rackHoe' || t.t === 'rackCan') { const on = S.rackHold(this.state)[t.t]; return { title: 'Tool rack', sub: on ? `A ${on === 'can' ? 'watering can' : 'hoe'}. Click to take it.` : 'Empty: either tool hangs here.' }; }
    if (t.t === 'pond') { const st = this.state, P = S.pondAt(st, x, y); if (!P) return { title: 'Pond' }; const Wt = S.pondWater(st, P), ins = S.pondInlets(st, P), fedN = ins.filter(q => q.fed).length, dr = S.pondDrains(st, P).length, FC = CONFIG.fish;   // Build 717 (718: its water)
      const sub = Wt.litres < 1 ? `${Wt.n} tiles · dry` : `${Wt.litres.toLocaleString()} / ${Wt.cap.toLocaleString()} L · clarity ${Wt.clarity}, ${S.clarityWord(Wt.clarity)}`;
      const loopN = ins.filter(q => q.fed && q.loop).length, cleanN = ins.filter(q => q.fed && q.loop && q.clean).length;   /* 719: water come round from a drain */
      const how = !ins.length ? 'No inlet: end a pipe from the well or a pump against its edge.' : !fedN ? 'Its inlet is dry: the pipe carries no water this far.' : Wt.fill < 0.999 ? `Filling from ${fedN === 1 ? 'its inlet' : fedN + ' inlets'}, ${FC.inletLph * fedN} L an hour.` : dr ? `Full: ${dr === 1 ? 'its drain lets' : dr + ' drains let'} ${FC.drainLph * dr} L an hour through, fresh water in behind it.` : 'Full and still: a drain beside it would keep fresh water running through.';
      const loop = !loopN ? '' : cleanN === loopN ? ' Its water comes round from the drain through a filter: free, and clean.' : cleanN ? ' Some of its water comes round from the drain unfiltered: free, but as murky as it left.' : ' Its water comes round from the drain with no filter: free, but as murky as it left. A water filter on the loop cleans it.';
      const wint = S.pondFrozen(st, P) ? ' Frozen over: the fish wait under the ice; reed mats keep a pond open.' : S.pondCovered(st, P) ? ' Under reed mats: the water stays open, the fish grow at half pace.' : '';   /* 728 */
      return { title: S.pondFrozen(st, P) ? 'Pond, frozen' : 'Pond', sub, help: `${how}${loop}${wint} Fresh water clears it; standing water clouds over. The inlet's water is on the water bill. Mark tiles against it in the Pond plan to make it bigger.` }; }
    if (t.obj?.kind === 'fishfeeder') { const I = S.fishFeederInfo(this.state, x, y); return { title: 'Fish feeder', sub: I ? `${I.short ? 'Not enough: ' : ''}feeds ${I.eaters} ${I.eaters === 1 ? 'fish' : 'fish'} · ${I.crops} crops in it${I.nights != null ? ` · enough for ${I.nights} ${I.nights === 1 ? 'night' : 'nights'}` : ''}` : `${S.fishFeedIn(t.obj)} crops in it`, warn: !!I?.short, help: `Every night each fish not yet huge eats a pellet, fry aside: it is worth the crop's price times its kind's return more (the catalogue says each kind's; a perch eats half a pellet, a sturgeon two). Fed, a fish grows at its own pace; unfed, at half. Fill it by hand or by belt; click with empty hands to turn the crank and watch them come up. The hoe takes it up.` }; }   // Build 725
    if (t.obj?.kind === 'tub') { const F2 = t.obj.fish || []; return { title: 'Tub', sub: F2.length ? `${F2.length} ${F2.length === 1 ? 'fish' : 'fish'}: ${F2.slice(0, 3).map(f => S.fishName(f)).join(', ')}${F2.length > 3 ? '…' : ''}` : 'Empty', help: `Holds ${CONFIG.fish.tubHolds} fish in water. Net fish into it from the pond's panel; carry it to the fish market to sell them. Lift it and click a pond to let its fish in. The forklift lifts it too.` }; }   // Build 723 (724)
    if (t.obj?.kind === 'drain') { const fl = !!t.obj.over || this.pondDrainFlowing(x, y), piped = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => tileAt(this.state.world, x + a, y + b)?.pipe); return { title: 'Drain', sub: fl ? `Overflowing: ${CONFIG.fish.drainLph} L an hour${piped ? ', into the pipe' : ''}` : 'Waits for the pond to fill', help: `Once the pond is full it lets water out, so the inlets keep fresh water running through and the water stays clear. ${piped ? 'The pipe beside it takes the water: run it through a water filter and a pump back to an inlet, and the pond reuses its own water for free.' : 'Lay a pipe from it through a water filter and a pump back to an inlet, and the pond reuses its own water for free.'} The hoe takes it up.` }; }   // Build 718 (719: the loop)
    if (t.t === 'pondplan') return { title: 'Pond, pegged out', sub: 'Dug and lined tonight', help: 'The tiles you marked in the Pond plan. The hole is dug overnight and the stone lip laid round it.' };
    if (t.t === 'well') return { title: 'Well', sub: 'Click with the can to draw water. Empty hands to drink.', help: 'Its water is brackish. Crops grow on it as they always have, but a drink of it leaves you thirsty again sooner. Clean water: the market fountain, the bar\'s bottles, a water tank filled through a water filter.' };   // Build 349
    if (t.t === 'bench' || t.obj?.kind === 'breedbench') return { title: 'Breeding bench', sub: S.benchAt(this.state, t).running ? 'A seedling grows under the glass.' : 'Press E. Two parents, one child by morning.' };
    if (t.t === 'compost' || t.obj?.kind === 'compostbin') { const cp = S.binAt(this.state, t); return { title: 'Compost bin', sub: cp.ready ? 'Ready. Take the compost with empty hands.' : cp.running ? 'Rotting down. Ready by morning.' : 'Drop in spare crops or the plants the hoe pulls up. It rots down while you sleep.', help: 'A belt that ends at it drops crops in. A field chest touching it gets the bags when they are ready: stand that chest on the power line and the planters on the line take them.' }; }   // Build 195: any bin
    if (t.t === 'chest') return { title: 'Chest', sub: 'Your pockets empty into here. Click with something in hand to put it away, E to open.' };
    if (t.obj?.kind === 'chest') return { title: 'Field chest', sub: `${t.obj.slots.filter(Boolean).length} / ${t.obj.slots.length} slots. Click with something in hand to put it away, E to open. Hold on it to lift it, contents and all.${t.line ? ' On the power line: the planters on this line take seeds and fertiliser from it.' : ''}`, help: 'Stand a chest on the power line and every planter on that line tops up from it: seeds of its own crop, and any fertiliser. A chest touching the seed rack or the compost bin gets their seeds and bags.' };
    if (t.t === 'sign') return { title: 'Delivery sign', sub: this.state.truck ? 'What you order waits at its foot in the morning. Click it to open the catalogue.' : 'Crops left in the crate are collected at night.' };
    if (t.t === 'board') { const bb = S.bayBoard(this.state); return { title: 'Loading bay', sub: `${bb.count} going tonight, ${formatMoney(bb.total)}: ${bb.loaded} of ${bb.slots} crates on the truck.${bb.waiting ? ` ${bb.waiting} crops still wait in crates on the gravel.` : ''} Click for what is loaded.`, help: `Only crates on the truck go. It leaves at night and the money comes in the morning. The buyer pays full price for the first ${CONFIG.demand.full} of each kind, then less.` }; }
    const tbH = t.t === 'truck' ? S.nearestTruck(this.state, x + 0.5, y + 0.5)[0]?.b || 0 : 0;   // Build 219: which truck this is
    if (t.t === 'truck' && S.truckAway(this.state, tbH)) return { title: S.truckTier(this.state, tbH).name, sub: 'Out on its midday run: back at 1pm with room for the night\'s load.' };   // Build 218
    if (t.t === 'truck' && this.state.truck4?.impound) { const Ts = S.truckSpotOf(this.state, 3); if (x >= Ts.x && x < Ts.x + Ts.w && y >= Ts.y && y < Ts.y + Ts.h) return { title: 'Freight bay: empty', sub: `The vehicle is in the police yard: ${this.state.truck4.impound.why.toLowerCase()}.`, help: `Bail ${formatMoney(this.state.truck4.impound.bail)} brings it back with its load. Click to pay.` }; }   // Build 375
    if (t.t === 'truck' && S.isFreightBay(this.state, tbH)) { const tier = S.truckTier(this.state, tbH), n = S.truckOf(this.state, tbH)?.bed?.length || 0; return { title: `Freight bay: ${tier.name.toLowerCase()}`, sub: `${n} / ${tier.slots} crates for the station.`, help: 'Load it with crates (by hand, the forklift or a crate pusher), then drive it to the railway station, where the trains take what the trucks can\'t sell at full price. It never leaves at night on its own. Click it for the freight bay\'s catalogue.' }; }   // Build 373
    if (t.t === 'truck') { const tier = S.truckTier(this.state, tbH), n = S.truckOf(this.state, tbH)?.bed?.length || 0; return { title: (tbH ? S.TRUCK_ORDINAL[tbH] + ' truck: ' : '') + tier.name, sub: `${n} / ${tier.slots} crates on the bed.`, help: 'Carry a crate to it and click to load. It leaves at night with what is loaded and is back empty by morning.' }; }
    if (this.state.truck && S.inBayOf(this.state, x, y) && t.t === 'grass' && !t.tilled && !t.obj) return { title: 'Loading bay', sub: 'Gravel beside the truck: click with empty hands to set a crate here.', help: 'Crates are free. A hopper beside one tips into it as the belt runs, and a belt can end at one. Hold on a crate to lift it and carry it to the truck; any crate with something in it goes on.' };
    if (t.t === 'roadsign') return { title: 'To the market', sub: 'Click the sign to set off: an hour down the track. Open 8 to 7; shoppers buy at your stall, merchants sell seeds and hardware.' };
    if (t.t === 'seedrack' || t.obj?.kind === 'seedrack') { const rack = S.rackAt(this.state, t); return { title: this.state.seedRack.level ? 'Seed rack II' : 'Seed rack', sub: S.activeTray(this.state, rack) ? `${rack.trays.length} ${rack.trays.length === 1 ? 'tray' : 'trays'}` : 'Lay a crop on a tray. It dries into seeds.', help: 'A belt that ends at it loads a crop on each free tray. A field chest touching it gets the seeds as they dry: stand that chest on the power line and the planters on the line take them.' }; }   // Build 195: any rack
    if (t.t === 'crate') return { title: 'Delivery crate', sub: 'Drop crops in. The cart collects them at night and pays in the morning.' };
    if (t.obj?.kind === 'sprinkler' && S.isTower(t) && !plain) { const sp = this.tileInfo(x, y, true); return { title: S.sprinklerTier(t.obj).name + ' with ' + t.stack.map(o => S.machineTier(o).name).join(' and '), sub: 'The hoe takes the top one off first.', parts: [{ head: S.sprinklerTier(t.obj).name, text: sp.sub.replace(' The hoe picks it up.', '') }, ...this.towerParts(t)] }; }   // Build 168: a section a machine
    if (t.obj?.kind === 'sprinkler') return { title: S.sprinklerTier(t.obj).name, sub: (S.sprinklerFed(this.state, x, y) ? `Running: ${S.headAt(this.state, x, y)} tiles of flow reach it and it drinks ${S.sprinklerTier(t.obj).draw}. ${t.obj.wBeds && this.state.minutes - (t.obj.wAt || 0) < 40 ? `Watering ${t.obj.wBeds} ${t.obj.wBeds === 1 ? 'bed' : 'beds'} now, a little at a time.` : 'Every bed in its reach is in the just-right band: it waits.'} Today: ${(S.L_PER_POUR() * (t.obj.wDay === S.dayOf(this.state) ? t.obj.wPours || 0 : 0)).toFixed(1)} L, ${formatMoney((t.obj.wDay === S.dayOf(this.state) ? t.obj.wPours || 0 : 0) * CONFIG.sprinkler.pricePerPour)}. The hoe picks it up.` : S.pipeLinked(this.state, x, y) ? `No pressure: ${S.headAt(this.state, x, y)} of the flow reaches here, it drinks ${S.sprinklerTier(t.obj).draw}. A pump nearer the well adds more.` : 'Dry. It needs pipe under it with a line back to the well.') };
    if (S.isWaterTower(t.obj)) { const T = S.pumpTier(t.obj), f = S.fuelOf(t.obj), on = S.pumpInFlow(this.state, x, y), wet = S.pumpWet(this.state, x, y), crew = this.state.crew?.job === 'move' && this.state.crew.from.x === x && this.state.crew.from.y === y;   // Build 308
      return { title: T.name, help: `Built by the crew from four Engines: it adds ${T.head} tiles of flow where the water first reaches one of its tiles, and burns ${T.fuelPerDay} cans a night while the water reaches it. Its tank holds ${S.fuelTank(t.obj)}. Fuel in hand pours a can a click. Click it to have the crew move it.`, sub: (crew ? 'The crew moves it tonight. ' : '') + (!wet ? 'Dry: no pipe under it that the flow reaches.' : !f ? 'Out of fuel: pour a can in.' : on ? `Running: +${T.head} tiles of flow. Tank ${S.fuelText(f)} / ${S.fuelTank(t.obj)}, ${Math.floor(f / T.fuelPerDay)} nights.` : 'Idle.') }; }
    if (t.obj?.kind === 'pump') { const tier = S.pumpTier(t.obj), P = S.pressure(this.state), f = S.fuelOf(t.obj); return { title: tier.name, sub: !S.pipeLinked(this.state, x, y) ? 'Dry: this pipe has no line back to the well.' : !S.pipeFed(this.state, x, y) ? 'Dry: the flow runs out before here. Stand it nearer the well.' : tier.fuelPerDay && !f && !t.obj.onBat ? 'Out of fuel: pour a can in, or hook a charged battery to it.' : !S.pumpRunning(this.state, t) ? 'Still.' : `Running: ${S.headAt(this.state, x, y)} tiles of flow arrive, it adds ${S.pumpHead(this.state, t.obj)} from here.${S.pumpCalm(this.state, t.obj) ? ` A calm day: it turns slowly, ${tier.calmHead} of its ${tier.head}.` : ''}${tier.fuelPerDay ? (b => b ? ` On its battery: ${Math.round(S.chargeOf(b))} kWh left, ${tier.power} kW while it pumps; fuel burns only for what the battery can't cover (${f} ${f === 1 ? 'can' : 'cans'} in it).` : ` Fuel for ${f} ${f === 1 ? 'night' : 'nights'}.`)(S.genBattery(this.state, x, y)) : ''}` }; }   // Build 392: a battery hooked to it
    if (t.obj?.kind === 'fence' || t.obj?.kind === 'fgate') { const F = S.flocksOf(this.state), pen = [...F.flock.values()].find(f => f.pen && f.tiles.length && [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => f.tiles.includes((y + dy) * this.state.world.w + x + dx)));   // Build 336
      return { title: t.obj.kind === 'fence' ? 'Fence' : 'Gate', sub: `${t.obj.kind === 'fence' ? 'You can\'t walk through it' : 'You walk through; the birds stay in'}. ${pen ? `It closes a pen: ${pen.tiles.length} tiles of grass, ${pen.coops.length} ${pen.coops.length === 1 ? 'coop' : 'coops'}.` : 'Close off ground round a coop and it is a pen, its birds roaming it together.'} The hoe takes it up.` }; }
    if (t.obj?.kind === 'coop') { const v = S.coopView(this.state, x, y), HC = CONFIG.hens;   // Build 316
      return { title: 'Coop', help: `Houses ${HC.perCoop} birds. Each eats a grain a night, from its dish or a feeder within ${HC.feedReach}, and lays an egg named for it, worth ${HC.eggMult}× that grain, if she has ${HC.room === 1 ? 'a tile' : HC.room + ' tiles'} of open grass within ${HC.radius} to roam. Click with grain to fill its dish (${HC.dishHolds}), with a hen to move her in, with empty hands to take the eggs; E opens it; hold to pick it up. Click a hen to pick her up. A belt leading away beside it takes the eggs.`, sub: !v.hens ? 'No hens yet: they come from the catalogue.' : `${v.hens} ${v.hens === 1 ? 'hen' : 'hens'}${v.happy < v.hens ? `, room to roam for ${v.happy} (${v.room} of ${v.need} tiles): the rest lay nothing` : `, room to roam for all (${v.room} tiles)`}. ${v.feed ? `Grain ${v.feed} (${[v.dish ? `${v.dish} in its dish` : '', v.feed - v.dish ? `${v.feed - v.dish} in ${v.feeders === 1 ? 'a feeder' : v.feeders + ' feeders'}` : ''].filter(Boolean).join(', ')}), ${v.nights} ${v.nights === 1 ? 'night' : 'nights'}` : 'No grain in its dish or a feeder near: no eggs tonight'}. Nest ${v.eggs} / ${HC.nestHolds}.${v.sitting ? ` A hen is sitting on an egg in the coop: it hatches in ${v.sitting} ${v.sitting === 1 ? 'night' : 'nights'}.` : ''}${(G => G.hens && !G.safe ? ` No guard: ${G.roosters ? `${G.roosters} ${G.roosters === 1 ? 'rooster' : 'roosters'}` : 'no rooster'} for ${G.hens} ${G.hens === 1 ? 'hen' : 'hens'}, so a fox may raid the nest at night. A rooster for every ${HC.fox.perRooster} hens keeps it off.` : '')(S.guardOf(this.state, x, y))}${t.obj.fox?.day === S.henDay(this.state) ? (t.obj.fox.n ? ` A fox took ${t.obj.fox.n} ${t.obj.fox.n === 1 ? 'egg' : 'eggs'} from it last night.` : ' A fox prowled round it last night.') : ''}` }; }   // Build 448: the guard
    if (t.obj?.kind === 'feeder') { const f = S.feedIn(t.obj), n = S.coopsFed(this.state, x, y).length, HC = CONFIG.hens; return { title: t.obj.level >= 1 ? 'Feeder II' : 'Feeder', help: `A trough of grain, the automated way to feed hens: it holds ${S.feederHolds(t.obj)}, a belt can fill it. The hens of every coop within ${HC.feedReach} eat from it, one grain each a night, from the nearest feeder with some; the barns and stables within reach eat from it too. Click with grain to fill it; a belt can end at it. Hold to pick it up. A coop's dish and a barn's trough are the same grain put in by hand: with a feeder in reach you need not fill them, and they are eaten first when you do.`, sub: S.feederLine(this.state, x, y) }; }   // Build 327 (Build 366: what grain, who eats it, about how long)
    if (S.isPlant(t.obj)) { const st = this.state, run = S.desalRunning(st, x, y), hd = S.headAt(st, x, y); return { title: CONFIG.clean.plant.name, sub: t.obj.off ? 'Switched off: the water goes past it as it came.' : run ? `Running: cleans up to ${CONFIG.clean.plant.lph} L an hour, day and night: enough for the whole farm. Pressure here ${hd}, it needs ${CONFIG.clean.desal.draw}.` : `Not enough pressure: ${hd} of the ${CONFIG.clean.desal.draw} it needs reaches it.`, help: 'Four water filters built into one by the crew. It stands on the pipe over its four tiles; the water through any of them comes out clean, up to its rate, for the sprinklers past it and a tank after it. Click with empty hands to switch it on or off.' }; }   // Build 414
    if (S.isTwin(t.obj)) { const st = this.state, run = S.desalRunning(st, x, y), x2 = x + (t.obj.twin === 'h' ? 1 : 0), y2 = y + (t.obj.twin === 'v' ? 1 : 0), hd = Math.max(S.headAt(st, x, y), S.headAt(st, x2, y2)); return { title: CONFIG.clean.twin.name, sub: t.obj.off ? 'Switched off: the water goes past it as it came.' : run ? `Running: cleans up to ${CONFIG.clean.twin.lph} L an hour, day and night, for the sprinklers past it and a tank after it. Pressure here ${hd}, it needs ${CONFIG.clean.desal.draw}.` : !S.pipeFed(st, x, y) && !S.pipeFed(st, x2, y2) ? 'Dry: no water reaches either of its tiles.' : `Not enough pressure: ${hd} of the ${CONFIG.clean.desal.draw} it needs reaches it.`, help: 'Two water filters built into one by the crew. It stands on the pipe under either of its tiles, and the water through it comes out clean, up to its rate. Two more filters beside it in a square, or two twins, and the crew builds a Filtration plant. Click with empty hands to switch it on or off.' }; }   // Build 620
    if (t.obj?.kind === 'desal') { const st = this.state, run = S.desalRunning(st, x, y), hd = S.headAt(st, x, y), why = t.obj.off ? 'Switched off: the water goes past it as it came.' : !t.pipe ? 'No pipe under it: beside its neighbour it waits for the crew to build them into one.' : !S.pipeFed(st, x, y) ? 'Dry: no water reaches it.' : `Not enough pressure: ${hd} of the ${CONFIG.clean.desal.draw} it needs reaches here (in tiles of flow). A pump before it adds more; until then the water goes past it brackish.`;   // Build 349 (Build 350: by pressure)
      return { title: S.desalTitle(t.obj), sub: run ? `Running: cleans up to ${S.desalLph(t.obj)} L an hour, day and night, for the sprinklers past it and a tank after it. Pressure here ${hd}, it needs ${CONFIG.clean.desal.draw} (tiles of flow).` : why, help: 'It stands on the pipe, and the flow\'s pressure pushes the water through it, so it wants a pump before it. Everything the flow reaches after it (sprinklers, water tanks) gets clean water, and crops grown on clean water give more. Click with empty hands to switch it on or off: off, its pressure goes on to the sprinklers past it.' }; }
    if (t.obj?.kind === 'cistern') { const o = t.obj, st = this.state, n = Math.floor(o.water || 0), H = S.tankHolds(o), K = S.tankTier(o), src = S.tankFeed(st, x, y), open = S.tankOpen(o);   // Build 349 (411: litres; 786: the big one, and what it really does to the pressure)
      return { title: o.big ? K.name : 'Water tank', sub: `${n.toLocaleString()} / ${H.toLocaleString()} L, ${S.cisternClean(o) ? 'clean' : 'brackish'}. ${src ? (src.F != null ? `Filling clean through the filter, day and night: up to ${S.desalLph(st.world.tiles[src.F]?.obj)} L an hour, less while sprinklers after the filter drink.` : `Filling from the line: up to ${K.lineLph} L an hour.`) : 'No water reaches it by pipe: only the rain fills it.'} ${open ? `Adds ${K.boost} to the pressure past it.` : `Adds no pressure until it holds ${CONFIG.clean.cistern.reserve} L: the line's own water goes on past it.`}`, help: `It stands on the pipe and fills from it, as clean as the water reaching it; rain fills it clean too (${K.rain} L a wet night). The flow goes on through it, ${K.boost} stronger while it has water, and the sprinklers past it spray the tank's water. ${o.big ? 'Click it to see it, drink from it or have the crew move it. The can fills here.' : `Empty hands: drink. The can: fill it here. Four in a square and the crew can build them into one ${CONFIG.clean.bigtank.name}.`}` }; }
    if (t.obj?.kind === 'fueltank') { const T = S.tankNights(this.state, x, y), g = S.tankGen(this.state, x, y), side = g ? ['north', 'east', 'south', 'west'][g.side] : '';   // Build 315: one generator (Build 358: filled by hand)
      return { title: 'Fuel tank', help: `It hooks to one generator beside it, or a Power Station by any of its sides, and keeps it topped up; a generator takes one tank. It holds ${CONFIG.power.fueltank.holds} cans: fill it by hand and its generator runs for a good while without you. Hold with empty hands to pick it up, fuel and all.`, sub: g ? `${S.fuelText(S.inTank(t.obj))} / ${S.fuelTank(t.obj)} cans. Feeds the ${S.generatorTier(g.t.obj).name} to the ${side}, burning ${S.fuelText(T.burn)} a night at this load: ${T.nights} ${T.nights === 1 ? 'night' : 'nights'} left, its own tank too.` : 'Not hooked up: set it beside a generator that has no tank yet.' }; }
    if (t.obj?.kind === 'battery') { const o = t.obj, H = S.batteryHolds(), g = S.batteryGen(this.state, x, y), side = g ? ['north', 'east', 'south', 'west'][g.side] : '', ca = S.cableAt(this.state, x, y), r1 = v => Math.round(v * 10) / 10;   // Build 358
      return { title: 'Battery', help: `It hooks to one generator or engine pump beside it (a Power Station or a Water Tower by any of its sides), one battery each, and stands on solar cable. The panels on that cable charge it; whatever its generator supplies, or its engine pumps (an Engine draws ${CONFIG.pump.tiers[2].power} kW, a Water Tower ${CONFIG.pump.tower.power}), comes out of it first, and fuel only burns once it is empty. It holds ${H} kWh (1 power is 1 kW): a Generator flat out uses ${CONFIG.power.generator.tiers[0].power} kWh an hour. The hoe picks it up; its charge is lost.`, sub: `${r1(S.chargeOf(o))} / ${H} kWh charged. ${g ? `Feeds the ${g.t.obj?.kind === 'pump' ? S.pumpTier(g.t.obj).name : S.generatorTier(g.t.obj).name} to the ${side}.` : 'Not hooked up: set it beside a generator or an engine that has no battery yet.'} ${!ca ? 'No solar cable under it.' : `${ca.panels} ${ca.panels === 1 ? 'panel' : 'panels'} on its cable.`} Today: ${r1(o.got || 0)} kWh in, ${r1(o.gave || 0)} kWh out.` }; }
    if (t.obj?.kind === 'solar') { const ca = S.cableAt(this.state, x, y), now = S.panelNow(this.state);
      return { title: 'Solar panel', help: `It makes up to ${CONFIG.solar.panel.power} kW in full sun (1 power is 1 kW): the most at noon, nothing at night, less under cloud and in autumn and winter. It charges the batteries on the solar cable under it; with them full, the sun goes to waste. The hoe picks it up.`, sub: !ca ? 'No solar cable under it: lay some to a battery.' : !ca.batteries ? 'No battery on its cable: the sun goes to waste.' : now > 0 ? `Making ${now} kW now, into ${ca.batteries === 1 ? 'the battery' : ca.batteries + ' batteries'} on its cable.` : 'Dark: nothing to make until morning.' }; }
    if (S.isBigPart(t.obj)) { const st = S.bigAt(this.state, x, y); if (st) return this.tileInfo(st.x, st.y, plain); }   // Build 307: any of its four tiles
    if ((t.obj?.kind === 'barnpart' || t.obj?.kind === 'stablepart') && t.obj.ax != null) return this.tileInfo(t.obj.ax, t.obj.ay, plain);   // Build 615 (Cillian: the barn not one thing to hover): a big barn's or stable's other three tiles read as the building
    if (S.isStation(t.obj)) { const G = S.generatorTier(t.obj), f = S.fuelOf(t.obj), burn = S.generatorBurn(this.state, x, y), nights = burn ? Math.floor(f / burn) : 0, sh = S.genShares(this.state, x, y), drawn = Math.round(sh.reduce((a, q) => a + q.draw, 0) * 10) / 10, crew = this.state.crew?.job === 'move' && this.state.crew.from.x === x && this.state.crew.from.y === y;
      return { title: G.name, help: `Built by the crew from four Generator IIIs: ${G.power} power, burning up to ${G.fuelPerDay} cans a night, less when its lines draw less. Its tank holds ${S.fuelTank(t.obj)}. Line on or beside any of its sides connects; between separate lines it shares its power by what each draws. Click it to switch it or have the crew move it.`, sub: (crew ? 'The crew moves it tonight. ' : '') + (t.obj.off ? 'Switched off: no power, no fuel burned.' : !f ? 'Out of fuel: pour a can in.' : S.generatorLive(this.state, x, y) ? `Running: its ${sh.length === 1 ? 'line draws' : sh.length + ' lines draw'} ${drawn} of ${G.power} power. Tank ${S.fuelText(f)} / ${S.fuelTank(t.obj)}, ${nights} ${nights === 1 ? 'night' : 'nights'} at this load.` : 'Idle: no line beside it.') }; }
    if (t.obj?.kind === 'generator') { const G = S.generatorTier(t.obj), net = S.lineNet(this.state), c = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => net.comp.get((y + dy) * w.w + x + dx)).find(v => v != null); const f = S.fuelOf(t.obj), burn = S.generatorBurn(this.state, x, y), nights = Math.floor(f / burn), fuel = `Tank: ${S.fuelText(f)} / ${S.fuelTank(t.obj)} cans, ${nights} ${nights === 1 ? 'night' : 'nights'} at ${S.fuelText(burn)} a night, if the load stays like this.`;   // Build 171: nights by its own burn, and the use spelled out
      const PW = CONFIG.power, help = `Flat out it burns ${G.fuelPerDay === 1 ? 'a can' : G.fuelPerDay + ' cans'} a night; less when its line draws less (never under a quarter of that while on); off, it burns nothing. It is counted over the whole day, so an hour of cooking costs an hour's fuel. Its tank holds ${S.fuelTank(t.obj)}. Fuel in hand pours a can a click, or hold to keep pouring; empty hands switch it. Each machine on its line uses some of its power: pickers and planters ${PW.picker.tiers.map(t => t.power).join(' / ')} (I / II / III), a hopper ${PW.hopper.power}, a dryer ${PW.dryer.power}. Nearest first; past ${G.power} the rest stand still.`;
      const bat = S.genBattery(this.state, x, y), bw = bat ? ` Battery ${Math.round(S.chargeOf(bat))} / ${S.batteryHolds()} kWh: it pays first, fuel burns only once it is empty.` : '';   // Build 358
      return { title: G.name, help, sub: (t.obj.off ? `Switched off: no power, no fuel burned. ${fuel}` : !f && !S.chargeOf(bat) ? (bat ? 'Out of fuel, and its battery is flat: pour a can in, or wait for the sun.' : 'Out of fuel: pour a can in.') : S.generatorLive(this.state, x, y) ? `Running: the machines on its line use ${c != null ? net.used[c] : 0} of the ${c != null ? net.cap[c] : G.power} power it makes. ${fuel}` : `Idle: no line beside it, and still burning fuel each night. ${fuel}`) + bw }; }
    if (t.obj?.kind === 'dcrate' && S.isBin(t.obj)) { const o = t.obj, k = S.binStack(o), all = [o, ...(o.stack || [])].reduce((a, b) => a + S.dcrateCount(b), 0); return { title: k > 1 ? `Bulk bins, ${k} high` : 'Bulk bin', sub: k > 1 ? `${all} / ${k * S.BIN().holds} inside, ${S.dcrateCount(o)} in the bottom one.` : `${S.dcrateCount(o)} / ${S.BIN().holds} inside.`, help: `For the freight run: only the freight vehicle takes it, by the forklift or a crate pusher (too heavy by hand). A hopper or belt fills a bin with nothing on top. The forklift lifts up to ${S.BIN().forks} at once and sets them down as a stack, or onto one, ${S.BIN().stack} high at most.` }; }   // Build 384
    if (t.obj?.kind === 'dcrate') { const n = S.dcrateCount(t.obj), way = n ? S.shipWay(t.obj) : null, sale = S.saleWords(this.state, t.obj); return { title: t.obj.sold ? `Crate · order ${t.obj.sold.no}` : 'Crate', sub: `${n} / ${S.crateHolds(this.state)} inside${n ? ': ' + S.crateWords(this.state, t.obj) : ''}.${way ? ` Goes out ${S.SHIP_WORDS[way]}.` : ''}${sale ? ' ' + sale + '.' : ''}`, help: 'A hopper beside it tips in as the belt runs, a belt can end at it, and crops in hand drop in. Hold on it to lift it, then click the truck to load it. The hoe lifts an empty one away, or carry it to the truck to hand it back.' }; }
    if (t.obj?.kind === 'stove') { const o = t.obj, J = S.potCount(o) ? S.judge(this.state, o) : null; return { title: 'Stove', sub: o.burnt ? 'Burnt: open it and scrape the pot out for the compost.' : o.ready ? `${o.ready.jars} ${o.ready.dish === 'soup' ? 'tubs' : 'jars'} of ${o.ready.name} wait in the pot: open it to ${o.ready.dish === 'soup' ? 'ladle' : 'jar'} them.` : J && S.isSoup(o) ? `${J.name}, ${S.potCount(o)} in the pot, ${Math.round(o.water || 0)} cups of water${o.heat ? `, simmering on ${S.heatOf(o).name.toLowerCase()}` : ', off'}. ${J.note}` : J ? `${J.name}, ${S.potCount(o)} in the pot, ${Math.floor(o.done || 0)}% cooked${o.heat ? ` on ${S.heatOf(o).name.toLowerCase()}` : ', off'}. ${J.note}` : `An empty pot. Click with crops in hand to fill it, then open it to cook. ${S.machinePowered(this.state, x, y) || !o.heat ? '' : 'No power.'}` }; }   // Build 242
    if (t.obj?.kind === 'sugarworks') { const o = t.obj; return { title: 'Sugar works', sub: `${S.heldOf(o)} root crops waiting, ${o.made || 0} sugar made. The sweeter the root, the more it gives. ${S.machinePowered(this.state, x, y) ? `It works ${CONFIG.kitchen.sugarworks.perHour} crops an hour.` : 'No power: lay line under it to a generator.'} Click with empty hands to take the sugar.` }; }   // Build 245
    if (t.t === 'van') return { title: S.vanTier(this.state).name, sub: `${S.vanLoaded(this.state)} / ${S.vanSlots(this.state)} crates on it. It goes at night and the grocer pays for the food, a dish name at a time.`, help: 'Carry a crate of food to it, load it from the forklift, or let a crate pusher on its gravel do it. Food only: crops go on the truck.' };   // Build 275
    if (t.obj?.kind === 'dispatch') { const n = S.dispatchCount(t.obj); return { title: 'Dispatch crate', sub: `${n} ${n === 1 ? 'jar or bag' : 'jars and bags'} for the grocer's van, which comes each evening. Click with them in hand to put them in.` }; }
    if (t.obj?.kind === 'icemachine') { const o = t.obj, IC = CONFIG.kitchen.icecream; return { title: 'Ice cream machine', sub: S.icePhase(o) === 'churn' ? 'Churning: stop it in the green.' : `Milk ${S.iceMilk(o)}, sugar ${o.sugar || 0}, fruit ${S.iceFruitG(o)} g: ${S.iceBatch(o)} ${S.iceBatch(o) === 1 ? 'tub' : 'tubs'} (each a bottle, a sugar and ${IC.fruitG} g of fruit).${S.iceOut(o) ? ` ${S.iceOut(o)} ${S.iceOut(o) === 1 ? 'tub' : 'tubs'} to take.` : ''}`, help: 'Fill it with milk, sugar and fruit, churn it and stop it in the green: too soon it is icy, too late grainy. Keep the tubs in a freezer: out of it they melt within the day. They sell at an ice cream truck at the market.' }; }   // Build 450
    if (t.obj?.kind === 'cheesevat') { const o = t.obj, ph = S.vatPhase(this.state, o); return { title: 'Cheese vat', sub: ph === 'fill' ? `${S.vatMilk(o)} of ${CONFIG.kitchen.cheese.holds} bottles${o.salt ? ', salted' : ''}. Milk and a pinch of salt, then warm it.` : ph === 'warm' ? 'Warming: stop it in the green.' : ph === 'set' ? 'The curd is setting.' : `Set: cut the curd (${o.cuts || 0} cuts so far), then drain it into a wheel.` }; }   // Build 436
    if (t.obj?.kind === 'mashtun') { const o = t.obj, T = CONFIG.brew.tun, on = S.machinePowered(this.state, x, y); const M = S.makingOf(this.state, o); return { title: 'Mash tun', sub: `${M ? `Making ${M.words}. ` : ''}${M?.press ? `${S.tunMalt(o)} fruit in it.` : `${S.tunMalt(o)} malt and ${o.water || 0} of ${T.water} water in it.`} ${o.off ? 'Switched off.' : !on ? 'No power: it needs a generator on the line under it.' : o.wort ? (M?.press ? 'Pressed: a spoon of yeast fills a cask stood beside it.' : 'Mashed: pour the wort into the copper.') : M?.press ? (S.tunMalt(o) >= T.per ? `Pressing: juice in ${Math.max(1, Math.ceil(T.mins - (o.prog || 0)))} minutes.` : `${T.per} fruit or more make a pressing.`) : S.tunMalt(o) >= T.per && (o.water || 0) >= T.water ? `Mashing: wort in ${Math.max(1, Math.ceil(T.mins - (o.prog || 0)))} minutes.` : `${T.per} malt and ${T.water} pours of water make a mash.`}`, help: `One crop to a tun. A dried grain, root or flower is malt: with water it mashes into wort for the copper (ale, root beer, mead). Fresh fruit goes in dry and presses into juice, casked straight off with yeast (wine from vine fruit, cider from the rest).` }; }   // Build 650
    if (t.obj?.kind === 'copper') { const o = t.obj, K = CONFIG.brew.copper, on = S.machinePowered(this.state, x, y), A = S.aleOf(this.state, o); return { title: 'Copper', sub: !o.wort ? 'Empty: the tun pours its wort in.' : `${Math.floor(o.boil || 0)} minutes on the boil, ${S.copperHopsIn(o)} hops. ${o.off ? 'Switched off.' : !on ? 'No power.' : o.done ? `Off the boil: ${A.name}, ${A.bottles} bottles. Take them.` : `Stopped now: ${A.name}.`}`, help: `Hops in while it boils, up to ${K.hops}. Under ${K.pale} minutes it is pale, under ${K.amber} amber, past that a stout; the malt sets the strength. Stop it after ${K.minBoil} minutes and take the bottles: a dish the van sells.` }; }
    if (t.obj?.kind === 'churn') { const o = t.obj, KC = CONFIG.kitchen.churn, on = S.machinePowered(this.state, x, y); return { title: 'Butter churn', sub: `${S.churnMilk(o)} milk in it, ${S.churnButter(o)} butter made. ${o.off ? 'Switched off.' : !on ? 'No power: it needs a generator on the line under it.' : S.churnMilk(o) >= KC.per ? `Churning: a block every ${KC.mins / 60 === 1 ? 'hour' : KC.mins / 60 + ' hours'}.` : `${KC.per} bottles make a block.`}`, help: `Milk in by hand, or by belt from the barn. Each block of butter is worth ${KC.mult}× the milk it took; it keeps about ${CONFIG.kitchen.keep.butter.spoil} days, far longer in the fridge. Put it in a dough at the mixing bowl: pastry turns short and flaky, a loaf rich. To sell it, click with butter paper in hand: wrapped, the van takes it. A belt leading away carries the blocks off as they are: to a packer, which wraps them with butter paper from a chest on its line, or to a mixer.` }; }   // Build 363
    if (t.obj?.kind === 'mill') { const o = t.obj; return { title: 'Mill', sub: `${S.grainIn(o)} grain waiting, ${S.flourIn(o)} flour ground. ${S.machinePowered(this.state, x, y) ? `It grinds ${CONFIG.kitchen.mill.perHour} an hour.` : 'No power: lay line under it to a generator.'} Click with empty hands to take the flour.` }; }   // Build 248
    if (t.obj?.kind === 'crock') { const o = t.obj, st = S.crockStage(o); return { title: 'Yeast crock', sub: st === 'live' ? `${Math.floor(o.yeast + 1e-6)} spoons of live yeast. ${o.sugar > 0 ? 'Growing on its sugar.' : 'Out of sugar: not growing.'}` : st === 'strain' ? 'It has finished fermenting: open it and strain the pulp out.' : st === 'ferment' ? `Fermenting: about ${Math.max(1, Math.ceil(o.left / 60))} hours to go.` : 'Open it to start the yeast: sweet fruit, pressed to pulp, and water.' }; }
    if (S.FACTORY.includes(t.obj?.kind)) { const o = t.obj, J = o.kind === 'kettle' && o.pot?.length ? S.kettleJudge(this.state, o) : o.kind === 'stockpot' && o.pot?.length ? S.stockpotJudge(this.state, o) : null; return { title: itemName(o, this.state.species), sub: o.off ? 'Switched off.' : `${o.need ? o.need.msg + '.' : J ? `${S.GRADES[J.grade].word} ${J.name}, ${o.kind === 'stockpot' ? `${Math.floor(o.allMins || 0)} of ${S.factorySet(o).mins} min simmered` : `${Math.floor(o.done || 0)}% cooked`}.` : 'Working.'}${o.out?.length ? ` ${S.heldCount(o.out)} waiting to go out.` : ''}` }; }   // Build 254
    if (S.COLD.includes(t.obj?.kind)) { const o = t.obj, fr = o.kind === 'fridge', on = S.coldOn(this.state, x, y); return { title: fr ? 'Fridge' : 'Freezer', sub: `${S.coldCount(o)} of ${o.slots.length} shelves used. ${o.off ? 'Switched off.' : on ? (fr ? 'Cold: dough rises slowly in it.' : 'Frozen: nothing in it ages.') : 'No power: it is warming up.'}` }; }   // Build 252
    if (t.obj?.kind === 'caketable') { const n = S.cakeOn(t.obj); return { title: 'Decorating table', sub: !n ? 'Empty. Put bare cake layers on it and decorate them.' : S.cakeOff(this.state, t.obj.cake) ? 'The cake on it has gone off.' : `${t.obj.cake.layers[0].name}, ${n === 1 ? 'one layer' : n + ' layers'}${t.obj.cake.ops.length ? ', being decorated' : ', bare'}.` }; }   // Build 835
    if (t.obj?.kind === 'cutboard') { const o = t.obj; return { title: 'Cutting board', sub: o.pie ? `Pastry for ${S.piesOf(o.pie.dough)} ${S.piesOf(o.pie.dough) === 1 ? 'pie' : 'pies'}: ${S.fillingOf(this.state, o.pie).units} of ${S.fillWanted(o.pie.dough)} filled.` : o.chop ? `${this.state.species[o.chop.species]?.name || 'Crops'}: ${S.chopDone(o)} of ${o.chop.cuts.length} chopped.` : !o.bread ? 'Empty. Put bread, cheese or crops on it and cut them up.' : `${o.bread.name}${S.toTake(o) && S.cutsIn(o) ? `: ${S.toTake(o)} cut and ready to take` : ', not cut yet'}.` }; }   // Build 251
    if (t.obj?.kind === 'bowl') { const o = t.obj, n = S.doughIn(o), J = n ? S.judgeBread(this.state, o) : null; if (o.mix) { const M = S.judgeMix(this.state, o.mix); return { title: 'Mixing bowl', sub: `${S.mixIn(o) ? M.name : o.mix.type === 'icing' ? 'Set for icing' : 'Set for cake'}. ${M.note}` }; } return { title: 'Mixing bowl', sub: !n ? 'Empty. Flour, water, salt and yeast make a dough: flour in hand goes in, the can pours a cup.' : `${J.name}: ${(o.knead || 0) >= 100 ? `${S.riseWord(o.proof || 0)}, ${Math.floor(o.proof || 0)}%` : o.knead ? 'half kneaded' : `${n} flour, ${o.water || 0} water`}. ${J.note}` }; }
    if (t.obj?.kind === 'oven') { const o = t.obj, J = o.tray ? (S.isCakeTray(o.tray) ? S.judgeMix(this.state, o.tray) : S.judgeBread(this.state, o.tray)) : null; return { title: 'Oven', sub: o.burnt ? 'Burnt: open it and scrape it out for the compost.' : o.ready ? `${o.ready.bags} ${o.ready.name} to bag.` : J ? `${J.name}, ${S.bakeWord(o.tray.baked || 0)}${o.heat ? ` on ${S.ovenHeat(o).name.toLowerCase()}` : ', off'}. ${J.note}` : `Empty. A tray from the mixing bowl goes in. ${S.machinePowered(this.state, x, y) ? '' : 'No power: lay line under it to a generator.'}` }; }
    if (t.obj?.kind === 'easel') { const p = standPic(this.state, t.obj); return { title: p ? titleOf(this.state, p.key) : 'Picture stand', sub: p ? 'Click to look at it, take it down or put another there. Hold to lift the stand.' : 'Click it with a picture in your hand to hang it. Hold to lift it.' }; }   // Build 768
    if (t.obj?.kind === 'lamp') return { title: CONFIG.deco.lamps[t.obj.lamp].name, sub: `${t.obj.lamp === 'string' ? 'Two in line, up to 6 tiles apart, hold a string of bulbs. ' : ''}Lit from dusk till morning by itself. Hold to move it, or lift it with the hoe.` };   // Build 791
    if (t.path && !t.obj && !t.belt) return { title: CONFIG.deco.paths[t.path].name, sub: 'The hoe lifts it back into your pocket.' };
    if (t.obj?.kind === 'cup') return { title: `The ${t.obj.season || 'Season'} Cup`, sub: `${t.obj.name ? `Won by ${t.obj.name}, with the most points of the season. ` : ''}Hold to move it, or lift it into a pocket with the hoe.` };   // Build 786
    if (t.obj?.kind === 'stockboard') return { title: 'Stock board', sub: 'Click for your animals: how many of each, what they eat, how many nights the feed lasts, and where each one lives. Hold to lift it.' };   // Build 734
    if (t.obj?.kind === 'ksign') return { title: 'Kitchen supplies', sub: 'Click to order the kitchen\'s floor, stations, jars, bags and salt. They come on tonight\'s cart.' };
    if (t.kfloor && !t.obj) return { title: 'Kitchen floor', sub: `Quarry tiles: kitchen stations stand here.${t.line ? ' Power line runs under it.' : ' No power line under it.'} Move it: the hoe lifts a tile (hold and sweep for a row), then lay it again anywhere. The sign and the crate lift by holding.` };
    if (t.obj?.kind === 'cask') return S.caskFull(t.obj) ? { title: `Cask of ${t.obj.name}`, sub: `${t.obj.bottles} bottles' worth, ${S.caskWords(this.state, t.obj)}. Click to tap it or pick it up; it conditions only on a cave shelf. The forklift lifts ${CONFIG.forklift.forks}.` } : { title: CONFIG.brew.cask.name, sub: 'Empty. Stood beside the copper, a spoon of yeast fills it from the boil. Click to pick it up.' };   /* Build 657 */
    if (t.obj?.kind === 'xmastree') return { title: CONFIG.power.xmastree.name, sub: t.obj.off ? 'Switched off: empty hands switch it on.' : S.machinePowered(this.state, x, y) ? 'Lit: the lights run through their colours while the line has power.' : S.linePowered(this.state, x, y) ? 'No power: the generator runs all it can.' : 'Dark: no powered line reaches it.', help: `It stands on the power line and draws ${CONFIG.power.xmastree.power} power. A look, nothing more. The hoe lifts it.` };   // Build 623
    if (t.obj?.kind === 'dryer') { const o = t.obj, n = S.heldCount(o.held), d = S.heldCount(o.out), sp = o.doing && this.state.species[o.doing.species]; return { title: S.dryerTier(o).name, sub: (o.off ? 'Switched off: empty hands switch it on.' : S.machinePowered(this.state, x, y) ? (o.doing ? `Drying ${o.doing.qty} ${sp?.name || ''}: ${Math.round(S.dryerProgress(this.state, o) * 100)}%.` : 'Running, nothing in it.') : S.linePowered(this.state, x, y) ? 'No power: the generator runs all it can.' : 'Dead: no generator on this line.') + (n ? ` ${n} waiting on top.` : '') + (d ? ` ${d} waiting to go out.` : ''), help: `Dries ${S.dryerTier(o).batch} crops at a time; sweeter crops gain more. Put it in a belt line: it takes the crops worth drying and everything else rides on through and out the far side, dried ones too. Crops in hand load it; empty hands take what is on its tray; E opens it.` }; }
    if (t.obj?.kind === 'planter') { const o = t.obj, P = S.machineTier(o), ns = (o.seeds || []).reduce((a, p) => a + p.qty, 0), nb = (o.bags || []).reduce((a, p) => a + p.qty, 0), sp = o.seeds?.[0] && this.state.species[o.seeds[0].species]; return { title: P.name, sub: (o.off ? 'Switched off.' : S.machinePowered(this.state, x, y) ? `Running: plants ${P.perHour} empty beds an hour of the ${(2 * P.radius + 1) ** 2 - 1} around it${sp ? ` with ${sp.name}` : ''}, a bag worked in first when it has one.` : S.linePowered(this.state, x, y) ? 'No power: the generator runs all it can.' : 'Dead: no generator on this line.') + ` Holds ${ns} seeds and ${nb} ${nb === 1 ? 'bag' : 'bags'}.`, help: `Seeds or a bag of compost in hand load it; empty hands take them back, or switch it when it is empty. It tops up from field chests standing on its power line: seeds of ${o.crop || sp ? (this.state.species[o.crop]?.name || sp?.name) : 'the crop you load it with first'}, and any fertiliser.` }; }
    if (t.obj?.kind === 'coverrail') { const o = t.obj, R = CONFIG.power.coverrail, beds = S.railBeds(this.state, x, y), on = beds.filter(b => b.cover).length;   // Build 390
      return { title: 'Cover rail', sub: `${o.covers || 0} covers on the drum, ${on} of ${beds.length} beds covered. ${o.off ? 'Switched off: empty hands switch it on.' : !S.machinePowered(this.state, x, y) ? 'No power: it needs a generator on the line under it.' : on ? 'The weather is on them: covered till it passes.' : 'Fine for now: the covers stay rolled in.'}${o.covers || on ? '' : ' Click it with bed covers to load it.'}`, help: `It holds ${R.holds} bed covers and works the beds within ${R.radius} of it. A cover slows a crop a tenth in fine weather and spares it most of what cold, frost, snow, storms and hail take. Like a sensor, it covers its beds the moment frost, hail or a storm comes, even in the night while you sleep, and the cold where a cover helps the crop grow; once it has passed, it rolls them back in. Covers you laid by hand on its beds become its own when it rolls them in. The hoe picks it up, covers and all.` }; }
    if (t.obj?.kind === 'pusher') { const van = S.inVanPadOf(this.state, x, y), V0 = van ? 'van' : 'truck', full = van ? S.vanPusherCrates(this.state, x, y) : S.pusherCrates(this.state, x, y), slots = van ? S.vanSlots(this.state) : S.truckSlots(this.state), on = van ? S.vanLoaded(this.state) : (this.state.truck?.bed || []).length;   // Build 775: by the van, the van's own count   // Build 198
      return { title: 'Crate pusher', sub: (t.obj.off ? 'Switched off: empty hands switch it on.' : !S.machinePowered(this.state, x, y) ? (S.linePowered(this.state, x, y) ? 'No power: the generator runs all it can.' : 'Dead: no generator on this line.') : !full.length ? 'Running, but no crate touches it.' : on >= slots ? `The ${V0} is full (${on} / ${slots}): full crates wait.` : `Running: watching ${full.length} ${full.length === 1 ? 'crate' : 'crates'}. ${van ? 'Van' : 'Truck'} ${on} / ${slots}.`), help: `Each crate touching it that fills (${S.crateHolds(this.state)}) goes onto the ${V0}, and an empty is set down in its place. ${van ? 'Food only. ' : ''}Half-full crates wait for you. Hold on it to pick it up.` }; }
    if (t.obj?.kind === 'picker' || t.obj?.kind === 'hopper') { const n = S.heldCount(t.obj.held), name = t.obj.kind === 'picker' ? S.machineTier(t.obj).name : 'Hopper', what = t.obj.kind === 'picker' ? `takes ${S.machineTier(t.obj).perHour === 1 ? 'a ripe crop' : S.machineTier(t.obj).perHour + ' ripe crops'} an hour from the ${(2 * S.machineTier(t.obj).radius + 1) ** 2 - 1} beds around it and hands them down the line` : S.hopperByCrate(x, y, this.state) ? 'the pickers fill it and it tips into the crate when the cart comes' : 'the pickers fill it; it is a store, away from the crate'; return { title: name, sub: (t.obj.off ? 'Switched off: empty hands switch it on.' : S.machinePowered(this.state, x, y) ? `Running: ${what}.` : S.linePowered(this.state, x, y) ? 'No power: the generator runs all it can.' : 'Dead: no generator on this line.') + (n ? ` Holding ${n}.` : '') + (S.pickerWaits(t.obj) ? ' Waits for fruit to reach its peak.' : '') + (t.obj.kind === 'picker' ? S.cormWords(this.state, x, y, t.obj) : ''), help: (t.obj.kind === 'picker' ? `It hands what it picks to a belt beside it or under it. ${(t.obj.level || 0) >= 1 ? 'E: wait for fruit that ripens on the plant to reach its peak (a star more), or pick everything as soon as it is grown. ' : ''}` : `Holds ${CONFIG.power.hopper.holds}. Beside a crate on the gravel it tips in as the belt runs, then into chests beside it. `) + 'Empty hands take what it holds, or switch it when it is empty.' }; }
    if (t.belt && S.isSorter(t.obj?.kind)) return S.describeSplit(this.state, x, y);
    if (t.belt) { const n = S.heldCount(t.load), bn = CONFIG.power.belt.tiers[S.beltTier(t)].name; return { title: t.line && t.pipe ? `${bn} over pipe and line` : t.line ? `${bn} over the line` : t.pipe ? `${bn} over the pipe` : bn, sub: (t.bdir != null && !S.isSorter(t.obj?.kind) ? `Carries ${S.BELT_WORD[t.bdir]}. ` : '') + (S.beltStill(this.state, x, y) || 'Running.') + (n ? ` Carrying ${n}.` : ''), help: `Carries crops a tile every ${CONFIG.power.belt.stepMinutes} minutes, ${CONFIG.power.belt.holds} to a tile, the way its arrows point, to the hopper, crate, chest, bin or rack it points into; a hopper's motor at the end drives the run. It joins only belts it points into or that point into it. Laid one after another it follows you round; belt in hand on a belt turns it. Crops in hand go on; empty hands or right-click take them off.` }; }
    if (t.line && !t.pipe && !t.tilled) return { title: 'Power line', sub: S.linePowered(this.state, x, y) ? 'Powered: carries power, not crops.' : 'Dead: no generator on this line.' };
    if (t.pipe && !t.tilled) return { title: t.line ? 'Pipe and power line' : 'Pipe', sub: S.pipeFed(this.state, x, y) ? `${S.headAt(this.state, x, y)} ${S.headAt(this.state, x, y) === 1 ? 'tile' : 'tiles'} of flow left here.` : S.pipeLinked(this.state, x, y) ? 'Dry: the flow runs out before here. A pump nearer the well carries it further.' : 'Dry: no unbroken line back to the well.' };
    if (t.track) return { title: 'Cart track', sub: 'The road the delivery cart comes up at night. It leads out of the clearing.' };
    if (isTree(w, x, y)) return { title: 'Forest', sub: 'Not your land yet.' };
    if (t.tilled) { const under = t.pipe && t.line ? ' Pipe and line run under it.' : t.pipe ? ` Pipe runs under it${S.pipeFed(this.state, x, y) ? `, ${S.headAt(this.state, x, y)} of the flow left` : ', dry'}.` : t.line ? ` Line runs under it${S.linePowered(this.state, x, y) ? '' : ', dead'}.` : '';
      if (t.cover) return { title: 'Covered bed', sub: `A fleece over it: frost, hail and storm wind pass it by, rain and sprinklers still water it. ${t.crop && !t.crop.dead ? (sp => sp ? ` Growing at ${Math.round(S.weatherGrowth(this.state, sp.genome, true) * 100)}% speed today (${Math.round(S.weatherGrowth(this.state, sp.genome, false) * 100)}% without the cover).${S.weatherGrowth(this.state, sp.genome, false) > S.weatherGrowth(this.state, sp.genome, true) ? ' Fine weather: it grows faster uncovered.' : ''}` : '')(this.state.species[t.crop.speciesId]) : ''} The hoe takes the cover off.${under}` };
      return { title: 'Tilled soil', sub: ((S.moistureOf(t) > CONFIG.soil.soggyAbove ? 'Waterlogged. Turn it with the hoe to drain.' : t.crop?.dead ? 'Clear it with the hoe.' : t.crop ? '' : 'Ready for a seed. The hoe flattens it back to grass.') + under).trim() }; }
    // Build 796 (Cillian: the stable read as grass): the two big houses' own cards, and no thing standing on a tile ever reads as the grass under it
    if (t.obj?.kind === 'stable') { const o = t.obj, n = o.horses.length, HR = CONFIG.horses; return { title: 'Stable', sub: `${n} / ${HR.perStable} horses${n ? `: ${o.horses.map(h => S.horseName(this.state, h)).join(', ')}` : ': they come from the catalogue'}. Trough ${S.stableTroughIn(o)} / ${HR.troughHolds}.`, help: `Each horse eats ${HR.eats} grain a night. Click with grain to fill the trough, E to open it, hold to pick it up.` }; }
    if (t.obj?.kind === 'barn') { const o = t.obj, n = o.herd.length, CW = CONFIG.cows, m = S.milkIn(o); return { title: o.big ? 'Big barn' : 'Barn', sub: `${n} / ${CW.perBarn} cattle${n ? '' : ': they come from the catalogue'}. Trough ${S.troughIn(o)} / ${CW.troughHolds}.${m ? ` ${m} ${m === 1 ? 'bottle' : 'bottles'} of milk to take.` : ''}`, help: `Each cow eats ${CW.eats} grain a night. Click with grain to fill the trough, with empty hands to take the milk, E to open it, hold to pick it up.` }; }
    if (t.obj) return { title: t.obj.kind === 'presents' ? 'Presents' : itemName({ ...t.obj }, this.state.species) || 'Something set here', sub: '' };
    if (t.path && CONFIG.deco.paths[t.path]) return { title: CONFIG.deco.paths[t.path].name, sub: 'The hoe lifts it.' };
    if (S.inYard(this.state, x, y) && !isOwnedFarmland(this.state.world, x, y)) return { title: 'The yard', sub: 'No beds here. Picture stands, machines and buildings can go on it.' };   // Build 777
    return { title: 'Grass', sub: 'Hoe it to make a bed.' };
  }
  facePoint(x, y) {
    if (this.state.forklift?.mounted || this.state.barrow?.held) return;   // on the forklift, or pushing the barrow, you face the way it faces
    const p = this.state.player, dx = x - p.x, dy = y - p.y;
    p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  }
  // Build 753: a friend's garlic breath: a step back, away from them (the host says when; on the farm, onto open ground only)
  nudgeMe(kx, ky) { const s = this.state, p = s.player; if (s.market?.at || this.trip || this.stairs || p.sit) return; const nx = p.x + kx, ny = p.y + ky; if (!isBlockedAt(s.world, nx, ny)) { p.x = nx; p.y = ny; } this.addFloat('Phew!', p.x, p.y - 1.5, '#b8d870'); }
  afterMorning() { if (this.state.deeds > 0) this.ui.toast(`A land deed${this.state.deeds > 1 ? ` ×${this.state.deeds}` : ''} came: claim it in the catalogue (the DELIVERY sign), Claim`); }   // Build 753: it waits to be claimed
  goToSleep(together = false) {
    if (!together && this.coop?.sleepVote()) return;   // Build 286: in co-op, going to bed is a vote; the last one in puts everyone to sleep
    if (this.guest) return;
    if (this.sleeping) return;
    this.sleeping = true; this.ui.hideHover(); this.coop?.night();
    const fade = document.getElementById('fade'); fade.classList.add('on');
    setTimeout(() => {   // dark, a few breaths of zzz, then the morning comes up slowly behind the report
      // Build 517 (Cillian: the zzz never ended): a fault in the night used to leave the dark up for good, and every later try
      // returned at the `sleeping` guard above. Now the fault goes to the problem report, the dark lifts, and you are told
      let snap = null;   // Build 527: the farm as it was at bedtime, to go back to if the night fails (Cillian: a refresh showed the next day with the morning's work lost: the autosave had stored a half-done night)
      try {
        snap = serialize(this.state);
        const m0 = this.state.minutes, report = S.sleep(this.state);
        this.coop?.morning(report, this.state.minutes - m0); this.save();
        fade.classList.remove('on');
        this.sleeping = false;
        this.wakeAfter(report);   // Build 381: one who waited in the cell wakes there
      } catch (e) {
        try { if (snap) this.state = openSave(snap).state; } catch {}   // Build 527: back to bedtime, nothing half done (opened like a save, so its runtime shape is rebuilt)
        fade.classList.remove('on'); this.sleeping = false; this.coop?.markDirty?.();
        DIAG.logError(e, `night · ${this.whereNow()}`); this.ui.toast('The night could not pass: something went wrong, and the farm is as it was at bedtime. Settings → Problem report has the details; please send them'); this.ui.refresh();
      }
    }, 2400);
  }

  // ---------- loop ----------
  // Build 152: the update and the drawing each guarded on their own, so a fault in one doesn't stop the other; faults
  // and slow frames go to the problem report (Settings), each fault said once
  frame(now) {
    const gap = now - this.last, dt = Math.min(0.1, gap / 1000); this.last = now; this.realDt = Math.min(0.5, gap / 1000);   // Build 174: the walk keeps real time, so slow frames can't stretch it
    const t0 = performance.now();
    try { this.update(dt, now); } catch (e) { this.fault(e, 'update'); }
    try { this.coop?.tick(now, dt); } catch (e) { this.fault(e, 'coop'); }   // Build 279: the host sends the farm to whoever watches
    if (this.landMode && !(this.state.deeds > 0) && !(this.coop?.visiting && now - (this.landAt || 0) < 5000)) { this.landMode = false; if (this.coop?.visiting) this.coop.input('land'); }   /* 820: a guest's light can come before the deed does: wait for it; and if it goes out, the host is told, so Claim lights it again */   // Build 407: the last deed used, by anyone: the claim mode ends on every screen
    const t1 = performance.now();
    try { this.render(now); } catch (e) { this.fault(e, 'render'); }
    const t2 = performance.now(), work = t2 - t0;
    if ((work > 40 || (gap > 120 && !document.hidden && this.lastVisible && now - this.lastVisible < 1000)) && !this.title) DIAG.logSpike(Math.max(work, gap), t1 - t0, t2 - t1, this.whereNow());
    this.lastVisible = document.hidden ? 0 : now;
    this.perfTick(now, gap, work);
    requestAnimationFrame(t => this.frame(t));
  }
  // Build 340: a host with friends on the farm, the tab hidden: no frames come, so the farm and the walk are run from a timer
  // (the browser slows it to about once a second), in tenths of a second as the frames would, and the farm sent on
  // Build 756 (Cillian: friends froze): a hidden tab's own timers are slowed to about one a second, so everything a friend did
  // waited for it; a worker's timer is not, so it keeps the pace. The plain timer stays, for a browser that allows no worker
  backWorker(on) {
    if (on && !this.bgWork) { try { const url = URL.createObjectURL(new Blob(['let t; onmessage = e => { clearInterval(t); if (e.data) t = setInterval(() => postMessage(0), 50); };'], { type: 'text/javascript' })); this.bgWork = new Worker(url); URL.revokeObjectURL(url); this.bgWork.onmessage = () => this.backTick(); } catch { this.bgWork = null; } }
    this.bgWork?.postMessage(on ? 1 : 0);
  }
  backTick() {
    if (!document.hidden || this.coop?.role !== 'host' || !this.coop.together || this.title) return;
    const now = performance.now(), gap = Math.min(60, (now - this.last) / 1000); this.last = now;
    for (let left = gap; left > 0.0001; left -= 0.1) { const dt = Math.min(0.1, left); this.realDt = dt; try { this.update(dt, now); } catch (e) { this.fault(e, 'update'); } }
    try { this.coop.tick(now, Math.min(0.1, gap)); } catch (e) { this.fault(e, 'coop'); }
  }
  whereNow() { const s = this.state; return [CR.inCourse(s) ? 'course' : CR.inConcourse(s) ? 'concourse' : BU.inButcher(s) ? 'butcher' : FMK.inFishMarket(s) ? 'fish market' : HL.inHall(s) ? 'hall' : CZ.inVault(s) ? 'vault' : CZ.inCellar(s) ? 'cellar' : s.market?.at ? 'square' : 'farm', this.ui.openPanel?.key || this.ui.openPanel?.title || '', this.action?.type || '', this.stairs ? 'stairs' : '', this.trip ? 'trip' : ''].filter(Boolean).join(' · '); }
  fault(e, where) { if (DIAG.logError(e, `${where} · ${this.whereNow()}`)) this.ui.toast('Something went wrong. Settings → Problem report has the details.'); this.action = null; }
  // F3: the frame rate and the worst frame of the last few seconds, in a corner
  perfTick(now, gap, work) {
    const P = this.perf || (this.perf = { frames: 0, since: now, worst: 0, spikes: 0, fps: 0, el: null });
    P.frames++; P.worst = Math.max(P.worst, gap); if (gap > 50) P.spikes++;
    if (now - P.since < 1000) return;
    P.fps = Math.round(P.frames * 1000 / (now - P.since));
    if (this.showPerf) { if (!P.el) { P.el = document.createElement('div'); P.el.id = 'perf'; document.getElementById('game').appendChild(P.el); } P.el.style.display = ''; P.el.textContent = `${P.fps} fps · worst ${Math.round(P.worst)} ms · ${P.spikes} slow · ${this.whereNow()}`; }
    else if (P.el) P.el.style.display = 'none';
    P.frames = 0; P.since = now; P.worst = 0; P.spikes = 0;
  }
  update(dt, now) {
    const s = this.state; this.faultNote();
    if (this.jail || this.station || this.drive || this.trainCut || this.race || this.podium) this.runBehind(dt);   /* 772: the podium too: friends' work stood still while the host watched it */   // Build 381: in co-op the farm goes on meanwhile
    if (this.bg) this.updateBg(dt); else this.raceClock();   // Build 488: a race runs behind the day (810: by the clock, and while the host is in the yard or on the road too)
    if (this.podium) { const C = this.podium; C.t = (performance.now() - C.at) / 1000; if (C.t > PODIUM_LEN || (C.skip && C.t > 1.5)) this.endPodium(); return; }   // Build 542
    if (this.trainCut) { const C = this.trainCut; C.t = (performance.now() - C.at) / 1000; if (C.t > 9.5) this.endTrainCut(); else if (C.skip && C.t > 1) { C.skip = false; this.skipCut('train', () => this.endTrainCut()); } this.ui.renderGuide(); return; }   // Build 386 (387: a vote in co-op)
    if (this.jail) { this.ui.renderGuide(); this.sceneLoops(dt, 'jail'); return this.updateJail(dt); }   // Build 375
    if (this.station) { this.ui.renderGuide(); this.sceneLoops(dt, 'station'); return this.updateStation(dt); }   // Build 376
    if (this.race) { this.ui.renderGuide(); return this.updateRace(dt); }   // Build 479: a race is all there is
    if (this.coop?.view && performance.now() - (this.coop.view.at || 0) > 6000) this.coop.view = null;   // Build 484: a friend's race gone quiet: off the stand's view
    if (this.drive) { this.ui.renderGuide(); this.sceneLoops(dt, 'drive'); return this.updateDrive(dt); }   // Build 374: on the road, the drive is all there is (the notebook put away)
    if (this.title) {   // the title screen: the farm stands still while the view drifts slowly between the house and the well
      this.ui.renderGuide();   // Build 409: the notebook goes when the title comes (left up after a co-op game ended)
      const ww = s.world.w * T, wh = FARM_H * T, k = now / 1000;
      this.cam.x = Math.max(0, Math.min(ww - this.vw, 30.5 * T - this.vw / 2 + Math.sin(k / 9) * 2.2 * T));
      this.cam.y = Math.max(0, Math.min(wh - this.vh, 17.5 * T - this.vh / 2 + Math.cos(k / 13) * 0.8 * T));
      this.hit = null; if (!this.hushed) { this.hushed = true; for (const k of this.sound.LOOP_NAMES) this.sound.setLoop(k, 0); this.sound.rain(false); }   // Build 280: the farm's machines and rain fall quiet behind the title
      return;
    }
    if (this.coop?.visiting && !this.kcut && !this.intro && !this.arrive) { this.pageTick(); if (this.trip) this.updateTrip(dt); document.getElementById('game')?.classList.toggle('walking', !!this.trip?.walk); this.moving = false; if (this.stairs) this.updateStairs(dt); else if (!this.ui.openPanel && !this.trip) this.movePlayer(dt); this.quirkTick(performance.now()); this.coop.guessTick(dt); this.coop.beltsRun(); this.footsteps(s, dt); this.followCam(s); this.hoverTick(s); this.updateLoops(dt); this.cakeSays(); this.ui.haggleCard(); this.ui.renderGuide(); for (const f of this.floats) f.t += dt; this.floats = this.floats.filter(f => f.t < 2.2); this.tickSnow(dt); return; }   /* Build 738: a guest's snowballs fly */   // Build 279: a guest watches: no time of their own, the view on the host
    if (s.market) { const L = this.coop?.role === 'host' ? this.coop.atMarket() : s.market.at ? [0] : []; if (JSON.stringify(L) !== JSON.stringify(s.market.folk || [])) s.market.folk = L; }   // Build 789: who is there to serve
    if (s.stats && !this.sleeping) s.stats.played = (s.stats.played || 0) + dt;   // Build 202: time on the farm, for the stats panel
    if (this.trip) this.updateTrip(dt);
    document.getElementById('game')?.classList.toggle('walking', !!this.trip?.walk);   // Build 289: no co-op line over the road
    if (this.stairs) this.updateStairs(dt);
    if (this.kcut) {   // Build 243: the kitchen going up: no time passes; the view eases over to it
      this.updateKitchenCut(dt); this.coop?.guestTicks(dt);   /* 772: friends' hands go on */
      if (this.kcut) { const K = this.kcut.K, ww = s.world.w * T, wh = FARM_H * T, k = Math.min(1, this.kcut.t / 1.2), e = k * k * (3 - 2 * k), hx = Math.max(0, Math.min(ww - this.vw, (K.x + K.w / 2) * T - this.vw / 2)), hy = Math.max(0, Math.min(wh - this.vh, (K.y + K.h / 2) * T - this.vh / 2)); this.cam.x = this.kcut.cam0.x + (hx - this.kcut.cam0.x) * e; this.cam.y = this.kcut.cam0.y + (hy - this.kcut.cam0.y) * e; }
      this.hit = null; return;
    }
    if (this.intro || this.arrive) {   // the arrival: no time passes; the view follows you in, then goes on ahead to the house
      this.updateArrival(dt);
      if (this.arrive) { const ww = s.world.w * T, wh = FARM_H * T, A = this.arrive, clampX = x => Math.max(0, Math.min(ww - this.vw, x)), clampY = y => Math.max(0, Math.min(wh - this.vh, y));
        if (A.stage === 'pan') { const k = Math.min(1, A.t / 3.2), e = k * k * (3 - 2 * k), hx = clampX(28.5 * T - this.vw / 2), hy = clampY(18.6 * T - this.vh / 2); this.cam.x = A.cam0.x + (hx - A.cam0.x) * e; this.cam.y = A.cam0.y + (hy - A.cam0.y) * e; }
        else { this.cam.x = clampX(s.player.x * T - this.vw / 2); this.cam.y = clampY(s.player.y * T - this.vh / 2); } }
      this.hit = null; return;
    }
    // Build 94: the truck's guide, once, the first time it is parked and you are free to read
    if (s.truck && !this.demo && !(s.guides && s.guides.truck) && (this.buyerOf('truck') || !this.ui.openPanel && !this.sleeping && !s.market?.at && !this.action)) { (s.guides = s.guides || {}).truck = true; this.newPage('truck', 'truck', '', true, 'the truck'); this.save(); }
    this.pageTick();   // Build 818
    this.flagT = (this.flagT || 0) - dt; if (this.flagT <= 0) { this.flagT = 1; const flag = catalogueFlag(s); if (flag && !this.flag) this.flash = 1; this.flag = flag; if (s.kitchenSeen == null && S.kitchenOpen(s)) markKitchenSeen(s); this.kflag = kitchenFlag(s); }   // the catalogue is costly to build: once a second
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt / 1.6);
    if (s.freightCut && !this.coop?.visiting && !this.ui.openPanel && !this.sleeping && !this.trip && !s.market?.at && performance.now() - (this.cutWait = this.cutWait || performance.now()) > 4000) { this.startTrainCut(); return; }   // Build 386: the morning the railway opens (after its paper is put down; this is the fallback)
    if (s.notice && !this.coop?.visiting && !this.ui.openPanel && !this.sleeping) { this.ui.toast(s.notice); delete s.notice; this.save(); }   // Build 383: a word from an upgrade of the save, once
    if (!this.sleeping) {
      const events = S.advance(s, dt);
      { const L = s.freight?.last; if (L && L.id !== this.trainSeenId) { if (this.trainSeenId !== undefined) this.ui.toast(ST.lastTrainWords(L)); this.trainSeenId = L.id; } }   // Build 376: the goods train left while you were home
      { const H = s.freight?.haulOut, k = H ? `${H.day}:${H.n}` : null; if (k !== this.haulSeen) { if (this.haulSeen !== undefined && H) this.ui.toast(`The haulier has taken your ${H.n} crate${H.n === 1 ? '' : 's'} to the station yard.`); this.haulSeen = k; } }   // Build 380
      { const F = s.ex?.fills?.[0]; if (F !== this.exLastFill) { if (this.exLastFill !== undefined && F && F.when === 'day') this.ui.toast(`The Exchange: ${EX.fillWords(F)}`); this.exLastFill = F; } }   // Build 311: an order that fills while you are out
      for (const e of events) if (e.type === 'sleep') { if (e.forced) this.sound.play('passout'); this.coop?.morning(e.report, (CONFIG.time.wakeHour - 2) * 60, !!e.forced); this.save(); this.ui.openMorning(e.report); }
      for (const ev of (s.market?.events || [])) { if (ev.type === 'sale') { this.addFloat(`+${formatMoney(ev.total)}`, ev.x, ev.y - 0.6, '#f6c453', 'square'); if (s.market?.at) { this.sound.play('coin'); this.coinFly(ev.x, ev.y - 0.6, ev.total); } } }   // Build 289: a sale while only a co-op friend is at the market shows there
      for (const ev of (s.market?.events || [])) if (ev.type === 'haggle' && ev.how === 'walk' && ev.x != null) this.addFloat(ev.line.replace(/"/g, ''), ev.x, ev.y - 1.2, '#f5e6c3', 'square');
      if (s.market?.events?.length) s.market.events = [];
      this.cakeSays(); this.ui.haggleCard(); this.ui.renderGuide();   // Build 166
      // Build 164: down in the cellar, a word now and then about the farm, if anything up there needs you
      if (CZ.inCellar(s)) { if (this.nudgeAt == null) this.nudgeAt = s.minutes + 120;
        else if (s.minutes >= this.nudgeAt) { this.nudgeAt = s.minutes + 120; const n = CZ.farmNeeds(s), bits = [];
          if (n.dry) bits.push(`${n.dry} bed${n.dry === 1 ? ' is' : 's are'} drying out`); if (n.ripe) bits.push(`${n.ripe} crop${n.ripe === 1 ? ' is' : 's are'} ripe and waiting`);
          if (bits.length) { this.ui.toast(`Up on the farm: ${bits.join(', ')}.`); this.sound.play('ui'); } } }
      else this.nudgeAt = null;
    }
    this.moving = false;
    if (!this.coop?.visiting) this.pickTick();   // Build 318: walking over what was dropped (a guest's runs on the host)
    if (!this.coop?.visiting && !this.demo) S.guideTick(this.state);   // Build 752: the first steps ticked for good, on the host (a friend reads the farm's)
    if (!this.coop?.visiting && !this.demo && S.guideStep(this.state) < 0 && (this.goalT = (this.goalT || 0) + dt) > 1) { this.goalT = 0; const C = S.goalsCheck(this.state);   // Build 323: the notebook's goals
      if (C) { this.ui.toast(`Notebook: "${C.title}" done. +${formatMoney(C.reward.money)}${C.reward.item ? ` and ${C.reward.item.qty} cans of fuel` : ''}`); this.sound.play('cheer'); this.save(); this.ui.updateHud(); if (this.coop) this.coop.dirty = true; } }
    this.pressTick(dt);
    if (this.ui.openPanel?.tick) { this.panelT = (this.panelT || 0) + dt; if (this.panelT > 0.5) { this.panelT = 0; this.ui.openPanel.tick(); } }
    if (!this.actionTick(dt)) {
      if (s.player.sit === 'bed') { if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].some(k => this.keys.has(k))) { s.player.sit = null; s.player.y += 0.8; this.coop?.wakeVote(); } }   // Build 286: up off the porch step, out of the bedtime vote
      else if (s.player.sit) { if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].some(k => this.keys.has(k))) { s.player.sit = null; s.player.y = 9.4; } }   // up off the bench
      else if (!this.ui.openPanel && !this.sleeping && !this.trip && !this.stairs) this.movePlayer(dt);
    }
    this.dropAgainTick();
    // a label above the head for a moment when what you hold changes
    { const it = this.hotbarItem(), key = it ? `${this.selected}:${it.kind}:${it.species || it.tool || ''}` : ''; if (key !== this.heldKey) { this.heldKey = key; this.heldLabel = it ? { text: itemName(it, s.species) + (it.qty > 1 && it.kind !== 'tool' ? ` ×${it.qty}` : ''), t: 0 } : null; } if (this.heldLabel) { this.heldLabel.t += dt; if (this.heldLabel.t > 1.6) this.heldLabel = null; } }
    this.needsWords();
    // the money counter rolls towards the real figure instead of jumping
    const target = s.money - (this.ui.moneyHeld || 0);   // Build 163: winnings not yet revealed (a wheel still turning, a race still running) are held back
    if (this.shownMoney == null) this.shownMoney = target; else { const d = target - this.shownMoney; this.shownMoney = Math.abs(d) < 0.01 ? target : this.shownMoney + d * Math.min(1, dt * 5); }
    // bird: fly in from the side, drop the seed over the tile, fly out
    if (s.bird.pending && !this.bird) { this.bird = { x: s.bird.pending.x, y: s.bird.pending.y, t: 0, dropped: false }; }
    if (this.bird) {
      this.bird.t += dt;
      const f = this.bird.t / CONFIG.bird.flightSeconds;
      if (!this.bird.dropped && f >= 0.5) { this.bird.dropped = true; const r = S.birdDrop(s); if (r) { this.sound.play('splat'); } if (r) this.splat = { x: r.x, y: r.y, t: 0 }; }
      if (f >= 1) this.bird = null;
    }
    if (this.splat) { this.splat.t += dt; if (this.splat.t > 2.5) this.splat = null; }
    // the midday cart: rolls up the track, takes the crate, rolls away
    this.followCam(s);
    this.hoverTick(s);
    for (const f of this.floats) f.t += dt; this.floats = this.floats.filter(f => f.t < 2.2);
    this.tickSnow(dt);   // Build 644
    this.forkAnimTick(dt);
    for (const f of this.flying) f.t += dt; this.flying = this.flying.filter(f => f.t < FLY_SECS);
    if (s.noonRun) { const r = s.noonRun; s.noonRun = null; this.ui.toast(`The midday run: ${r.crates} ${r.crates === 1 ? 'crate' : 'crates'} sold for ${formatMoney(r.total)}. Back at 1pm.`); this.sound.play('coin'); const Ts = S.truckSpotOf(s); if (!s.market?.at) this.addFloat(`+${formatMoney(r.total)}`, Ts.x + Ts.w / 2, Ts.y - 0.5, '#f6c453'); this.save(); }   // Build 218
    if (s.pushed?.length) { const P = this.pushAt || (this.pushAt = new Map()); for (const e of s.pushed) { const bed = e.van ? [] : S.truckOf(s, e.b || 0)?.bed || []; if (e.idx < bed.length) this.flying.push({ idx: e.idx, x0: e.x + 0.05, y0: e.y - 0.2, t: 0, b: e.b || 0 }); for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const t = tileAt(s.world, e.x + dx, e.y + dy); if (t?.obj?.kind === 'pusher') P.set((e.y + dy) * s.world.w + e.x + dx, performance.now() + 500); } } delete s.pushed; if (!this.sleeping) this.sound.play('stake'); }   // Build 198: a pusher shoved a crate onto the truck
    this.footsteps(s, dt);
    this.sound.rain(!!s.rainToday && !S.weatherToday(s)?.snow && !this.sleeping, CZ.inVault(s) ? 1 : CZ.inCellar(s) || HL.inHall(s) || CR.inConcourse(s) ? 0.75 : 0);   // Build 498: and in the concourse   // snow falls quietly; Build 210: muffled down in the cellar, gone in the Vault
    this.updateLoops(dt);
    this.quirkTick(performance.now());   // Build 431
    if ((this.cardT = (this.cardT || 0) - dt) <= 0) { this.cardT = 2; this.newsCheck(); this.cardCheck(); }   // Build 259 (Build 365: what's new first)
    { const P = this.ui.openPanel; if (P?.watch && (this.watchT = (this.watchT || 0) - dt) <= 0) { this.watchT = 0.25; const sig = P.watch(); if (P.sig !== undefined && sig !== P.sig) this.ui.refresh(); P.sig = sig; } }   // Build 194: an open machine panel follows what the machine does
    this.sweepTick(dt);
    this.coop?.guestTicks(dt);   // Build 284: each co-op guest's work, done here as them
    this.coop?.garlicTick();   // Build 753
    for (const ev of S.SFX.slice(0, 3)) this.coop?.shareSound(ev.type, ev.x + 0.5, ev.y + 0.5, true);   // Build 284: the farm's own sounds, to guests near them
    for (const ev of S.SFX.splice(0, 3)) { if (!s.market?.at && Math.hypot(ev.x + 0.5 - s.player.x, ev.y + 0.5 - s.player.y) < 9) this.sound.play(ev.type); } if (S.SFX.length > 3) S.SFX.length = 0;
    if (now - this.lastSave > 30000 && !this.sleeping) this.save();   /* Build 527: never mid-night */
  }
  // Build 284: the farmer's own work each frame, split out so the host can run it for each co-op guest too (asGuest swaps
  // in their farmer, pockets and hands first). A press held to lift, an action running to its end, the next drop while the
  // button is held, a word when worn out or loaded down, what the cursor is on, and the hold-and-sweep.
  pressTick(dt) {
    const s = this.state;
    if (this.press) { this.press.t += dt; if (this.press.t >= CONFIG.player.pickUpSeconds) { const h = this.press.hit, r = h.kind === 'fchest' ? S.pickUpChest(s, h.x, h.y) : h.kind === 'dcrate' ? S.pickUpCrate(s, h.x, h.y) : h.extra || h.kind === 'dryer' || h.kind === 'pusher' || h.kind === 'stove' || h.kind === 'dispatch' || h.kind === 'ksign' || S.LIFTS.includes(h.kind) ? S.pickUpThing(s, h.x, h.y) : S.pickUp(s, h.kind); if (r.msg) this.ui.toastRes(r); this.press = null; } }
  }
  actionTick(dt) {
    if (!this.action) return false;
    if (this.action.slot != null && this.selected !== this.action.slot) { this.action = null; this.mouseHeld = false; this.coop?.markDirty(); return false; }   // Build 405: another pocket picked mid-way: the action stops, nothing done
    { const a = this.action; a.t += dt; if (a.period && a.t >= a.nextSound && a.nextSound < a.dur - 0.08) { a.nextSound += a.period; this.sound.play(ACTION_SOUND[a.type]); } if (a.t >= a.dur) this.finishAction(); }
    return true;
  }
  dropAgainTick() {
    const s = this.state;
    if (this.dropAgain && !this.action) {   // holding the button: the rest follow at the same pace
      const kind = this.dropAgain, h = this.hitTest(), it = this.hotbarItem(); this.dropAgain = false;
      if (this.mouseHeld && h?.kind === kind) {
        if (kind === 'crate' && it?.kind === 'crop' && S.crateCount(s) < s.crate.capacity) this.startAction('drop', BUILDINGS.crate.x, BUILDINGS.crate.y, S.dropSeconds(s));
        else if (kind === 'dcrate' && s.barrow?.held) { if (S.barrowFoodSlot(s) >= 0 && S.dcrateCount(s.world.tiles[h.y * s.world.w + h.x].obj) < S.fillCap(this.state, s.world.tiles[h.y * s.world.w + h.x].obj)) { this.startAction('drop', h.x, h.y, S.dropSeconds(s)); this.action.into = 'dcrate'; this.action.from = 'barrow'; } }
        else if (kind === 'dcrate' && S.dcrateTakes(it) && S.dcrateCount(s.world.tiles[h.y * s.world.w + h.x].obj) < S.fillCap(this.state, s.world.tiles[h.y * s.world.w + h.x].obj)) { this.startAction('drop', h.x, h.y, S.dropSeconds(s)); this.action.into = 'dcrate'; }
        else if (kind === 'compost' && S.compostable(s, it) && S.canCompost(s, h.unit || s.compost).ok) this.startAction('compost', h.x, h.y, S.dropSeconds(s));
      }
    }
  }
  needsWords() {
    const s = this.state;
    { const tired = S.isTired(s), heavy = S.isHeavy(s);   // one word when your state changes, not a nag
      if (tired && !this.wasTired) { this.ui.toast('Worn out. You drag your feet and everything takes longer. Eat, drink, or sleep.'); }
      if (heavy && !this.wasHeavy) { this.ui.toast('Your pockets are heavy. Put things in the chest by the porch.'); }
      this.wasTired = tired; this.wasHeavy = heavy; }
  }
  aimHit() {
    const s = this.state;
    this.hit = this.action || this.sleeping || this.ui.openPanel || this.hotbarHover >= 0 ? null : s.carrying ? (s.carrying === 'dcrate' && s.world.warehouse ? (h => h?.kind === 'whshelf' ? h : null)(this.hitTest()) : s.carrying === 'birds' ? (h => h && (h.kind === 'barrow' || h.kind === 'henhouse' || h.kind === 'coop') ? { ...h, label: h.kind === 'barrow' ? 'Set the crate in the barrow' : 'Let them into the coop' } : null)(this.hitTest()) : null) : this.hitTest();   // Build 398: a crate in your arms still finds a rack's shelf   // Build 637: a crate of birds finds the barrow and the coops. Cillian: no highlight on the barrow
    if (!s.riding && !s.carrying && !s.forklift?.mounted && !this.action && !this.sleeping && !this.ui.openPanel && !(this.hotbarHover >= 0)) { const K = this.horseAtMouse(); if (K && !K.h.foal) this.hit = { kind: 'horse', x: Math.floor(K.p.x), y: Math.floor(K.p.y), near: { x: K.p.x - 0.5, y: K.p.y - 0.5, w: 1, h: 1 }, rect: [Math.round((K.p.x - 1) * 16), Math.round(K.p.y * 16) - 28, 32, 30], label: `${S.horseName(s, K.h)}. Get on` }; }   // Build 829 (Cillian: no border on a horse to click): one grazing by her stable is outlined like one left out
    if (this.hit && this.hit.kind !== 'horse' && this.hoeTakes(this.hit)) this.hit = { ...this.hit, label: 'Pick it up with the hoe (empty it first)', hoe: true };   // Build 207
    { const F = s.forklift; if (F?.mounted && !this.coop?.visiting && this.hit?.x != null && !['dcrate', 'fchest', 'truck', 'van', 'forklift', 'whshelf'].includes(this.hit.kind)) { const t = tileAt(s.world, this.hit.x, this.hit.y); if (t?.obj && !['chest', 'dcrate'].includes(t.obj.kind)) this.hit = { ...this.hit, label: F.thing ? 'The forks are full: set the machine down first' : 'Lift it onto the forks, everything in it  (click)' }; } }   // Build 225
  }
  sweepTick(dt) {
    const s = this.state;
    if (this.mouseHeld && !this.action && !this.ui.openPanel && !this.sleeping && !s.carrying && !this.drag && !this.press && !this.travelling && !s.market?.at) {
      this.holdT = (this.holdT || 0) - dt;
      if (this.holdT <= 0) {
        const h = this.hit, it = this.hotbarItem(), tx = this.mouse.tx, ty = this.mouse.ty, t = tileAt(s.world, tx, ty), key = tx + ',' + ty; let go = false;
        if (h?.kind === 'harvest') go = true;
        else if ((h?.kind === 'generator' || h?.kind === 'fueltank') && it?.kind === 'fuel') { const o = tileAt(s.world, h.x, h.y)?.obj; go = !!o && S.fuelOf(o) < S.fuelTank(o); }   // Build 247: hold to keep pouring
        else if ((!h || (h.kind === 'machine' && t?.belt && !t.obj)) && it && t && key !== this.lastHoldKey && S.inReach(s, tx, ty)) {
          if (S.ridesBelt(it)) go = (this.holdFrom === it.kind || ((it.kind === 'crop' || it.kind === 'product') && (this.holdFrom === 'crop' || this.holdFrom === 'product'))) && !!t.belt && !t.obj && S.heldCount(t.load) < CONFIG.power.belt.holds;   // Build 179: sweep crops along a belt; Build 191: only a press that began with crops in hand, so crops just picked up are not put straight back
          else if (it.kind === 'seed') go = t.tilled && !t.crop && !t.part && (!S.isTreeSpecies(s.species[it.species]) || S.treeFits(s, tx, ty));
          else if (it.kind === 'tool' && it.tool === 'can') go = t.tilled && s.can.water > 0 && S.moistureOf(S.soilOf(s, t)) < CONFIG.soil.idealMax;
          else if (it.kind === 'path') go = this.holdFrom === 'path' && t.t === 'grass' && !t.path && !t.tilled && !t.crop && !t.track && !t.kfloor && !isTree(s.world, tx, ty);   // Build 791: sweep a path along
          else if (it.kind === 'tool' && it.tool === 'hoe' && this.holdPath) go = !!t.path && !t.obj && !t.belt;   /* began on a path: it lifts path and tills nothing */
          else if (it.kind === 'tool' && it.tool === 'hoe') go = !this.holdLift /* 792 (Cillian: lifting a stable tilled the ground under it): a press that lifted something, or set it down, tills nothing till it is let go */ && !t.path && t.t === 'grass' && !t.tilled && !t.crop && !t.track && !t.obj && !t.pipe && !t.line && !t.belt && !isTree(s.world, tx, ty);
        }
        if (go) { this.lastHoldKey = key; this.holdT = 0.12; this.click(); }
      }
    }
  }
  // Build 284: run fn as a co-op guest: their farmer, pockets, can, carried thing, needs and hands swapped in for the moment,
  // the host's vehicles out of reach (the host is on them), the farm here rather than at the market, and words and sounds
  // going to the guest instead of the host's screen. Everything is put back after, whatever happens.
  asGuest(C, fn) {
    const s = this.state, keep = {}, keepS = {}, F = s.forklift, B = s.barrow, mk = M.ensureMarket(s), place0 = { at: mk.at, room: mk.room, farmPos: mk.farmPos };
    for (const k of GUEST_HANDS) { keep[k] = this[k]; this[k] = C.g[k]; }
    const unwear = wear(s, C.own); keepS.player = s.player; s.player = C.player;   // Build 350: their pockets, needs and can (all of what is in it, how clean too)
    if (F?.mounted) s.forklift = { ...F, mounted: false, busy: true }; else if (F && F.by === C.slot) F.mounted = true;   // Build 287: the host's wheels out of reach; the guest's own, theirs
    if (B?.held) s.barrow = { ...B, held: false, busy: true }; else if (B && B.by === C.slot) B.held = true;
    const HC = s.hcart; if (HC?.held) s.hcart = { ...HC, held: false, busy: true }; else if (HC && HC.by === C.slot) HC.held = true;   // Build 805
    const cel = CZ.ensureCellar(s), cel0 = {}; for (const k of CZ.OWN_TABLES) { cel0[k] = cel[k]; if (C.own.cellar?.[k] != null) cel[k] = C.own.cellar[k]; else delete cel[k]; }   // Build 291: their own games at the tables
    Object.assign(mk, C.place || { at: false, room: 'square', farmPos: null });   // Build 289: where they are, on the real market (its shoppers and stall are everyone's)
    const ui = this.ui, snd = this.sound, guest0 = this.guest; if (!this.guest && !snd?.guestProxy) { this.coop.realUI = ui; this.coop.realSound = snd; } this.ui = C.ui; this.sound = C.sound; this.guest = C; s.actor = C.name || 'a friend'; s.actorSlot = C.slot;   // Build 470: who is doing it, for whose parcel is whose
    try { fn(); } catch (e) { DIAG.logError(e, 'co-op guest'); }
    finally {
      this.ui = ui; this.sound = snd; this.guest = guest0 || null; if (!this.guest) { delete s.actor; delete s.actorSlot; } else { s.actor = this.guest.name || 'a friend'; s.actorSlot = this.guest.slot; }   /* Build 738: one inside another gives the outer back */
      if (s.forklift !== F) s.forklift = F; else if (F) { if (F.mounted) { F.by = C.slot; F.mounted = false; } else if (F.by === C.slot) F.by = null; }   // got on, or got off
      if (s.barrow !== B) s.barrow = B; else if (B) { if (B.held) { B.by = C.slot; B.held = false; } else if (B.by === C.slot) B.by = null; }
      if (s.hcart !== HC && HC) s.hcart = HC; else if (HC) { if (HC.held) { HC.by = C.slot; HC.held = false; } else if (HC.by === C.slot) HC.by = null; }   // Build 805
      C.place = { at: mk.at, room: mk.room, farmPos: mk.farmPos }; Object.assign(mk, place0);
      C.own.cellar = {}; for (const k of CZ.OWN_TABLES) { if (cel[k] != null) C.own.cellar[k] = cel[k]; if (cel0[k] != null) cel[k] = cel0[k]; else delete cel[k]; }
      C.player = s.player; s.player = keepS.player; unwear();
      for (const k of GUEST_HANDS) { C.g[k] = this[k]; this[k] = keep[k]; }
      if (this.saveAfter) { this.saveAfter = false; this.save(); }
    }
  }
  // what the cursor is on, and its card (Build 284: a guest aims and reads cards on their own screen too)
  hoverTick(s) {
    this.mouse.tx = Math.floor((this.mouse.x + this.cam.x) / T); this.mouse.ty = Math.floor((this.mouse.y + this.cam.y) / T);
    if (this.race || (CR.inCourse(s) && CR.isSeated(s.player))) { this.hit = null; this.hotbarHover = -1; if (!this.ui.panelHover) this.ui.hideHover(); return; }   // Build 807 (Cillian: a card over the race): the race fills the screen, there is nothing under the cursor to name
    this.aimHit();
    const hbSlot = this.mouse.inside ? hotbarRects(this.vw, this.vh, this.state.inventory.slots.length).slots.findIndex(r => this.mouse.x >= r.x && this.mouse.x < r.x + r.w && this.mouse.y >= r.y && this.mouse.y < r.y + r.h) : -1;
    this.hotbarHover = hbSlot;
    if (this.mouse.inside && !this.ui.openPanel && hbSlot >= 0 && s.inventory.slots[hbSlot] && !this.drag?.moved) this.ui.hoverItem(s.inventory.slots[hbSlot], this.mouse.x, this.mouse.y);
    else if (this.mouse.inside && !this.ui.openPanel && hbSlot < 0 && this.overHud()) { const R = this.overHud(); if (R.title) this.ui.hoverNote(R.title, R.text, this.mouse.x, this.mouse.y, R.good); else this.ui.hideHover(); }   // Build 369: the HUD sits over the farm: never the tile under it
    else if (this.mouse.inside && !this.ui.openPanel && hbSlot < 0 && !this.stairs && !this.trip) { try { const at = this.hoverTile(); if (!at) this.ui.hideHover(); else this.ui.hover(s.market?.at || S.inCave(s) ? { t: 'away' } : tileAt(s.world, at[0], at[1]), at[0], at[1], this.mouse.x, this.mouse.y); } catch (e) { this.fault(e, 'hover'); this.ui.hideHover(); } }
    else if (!this.ui.panelHover) this.ui.hideHover();   // Build 152: away from the farm there are no farm tiles under the cursor; Build 284: this else was swallowed by the comment since Build 152
  }
  // what a co-op guest's farmer does this frame, on the host, as them (asGuest has swapped them in)
  // the forks at work (Build 287: its own step, so a guest driving the forklift lifts and loads too)
  forkAnimTick(dt) {
    const s = this.state;
    if (this.forkAnim) {   // Build 98: the forks lift a crate off the ground, or rise to the bed, tip the load in and come down
      const A = this.forkAnim, p = s.player; A.t += dt;
      if (A.kind === 'load' && !A.flown && A.t >= FORK.rise) { A.flown = true; const face = s.forklift?.face; this.flyToTruck(A.n, { x: p.x + (face === 'left' ? -0.75 : face === 'right' ? 0.19 : -0.28), y: p.y - 14 / 16 }, A.b || 0); this.sound.play('stake'); }
      if (A.t >= (A.kind === 'load' ? FORK.load : FORK.lift)) this.forkAnim = null;
    }
  }
  guestTick(dt) { this.pickTick(); this.pressTick(dt); this.actionTick(dt); this.dropAgainTick(); this.needsWords(); this.aimHit(); this.sweepTick(dt); this.forkAnimTick(dt); }
  // Build 734: the stock board's Show: the view goes to the animal (or its building) a few seconds, or till you move; a marker over her and round her home
  stockShow(L) { const t0 = performance.now(); this.stockLook = { ...L, until: t0 + 6000, mark: t0 + 9000 }; const t = this.stockTarget(); if (t) this.addFloat(L.name, t.x, t.top - 0.4, '#fbeccb'); }
  stockTarget() {
    const L = this.stockLook, s = this.state, w = s.world; if (!L) return null; const tm = this.henMinutes ?? s.minutes, key = L.by * w.w + L.bx; let p = null;
    try { if (L.i != null && L.tab === 'hens' && S.hensOut(s)) p = S.henPos(s, L.bx, L.by, L.i, S.roamOf(s).get(key) || [], tm); else if (L.i != null && L.tab === 'cows' && S.cowsOut(s)) p = S.cowPos(s, L.bx, L.by, L.i, S.grazeOf(s).get(key) || [], tm); else if (L.i != null && L.tab === 'horses' && S.horsesOut(s)) p = S.horsePos(s, L.bx, L.by, L.i, S.paddockOf(s).get(key) || [], tm); } catch { p = null; }
    return p ? { x: p.x, y: p.y, top: p.y - (L.tab === 'hens' ? 1.1 : L.tab === 'cows' ? 1.3 : 1.75), out: true } : { x: L.bx + L.w / 2, y: L.by + L.h / 2, top: L.by - (L.tab === 'fish' ? 0.2 : 0.9), out: false };
  }
  // Build 735: the stock marker's arrow, a pixel at a time (o outline, h light, y yellow, s shade)
  drawStockMark(ctx, s, cx, cy, now) {
    const L = this.stockLook; if (!L) return; if (performance.now() > L.mark) { this.stockLook = null; return; } if (s.market?.at) return;
    const u = CONFIG.scale, t = this.stockTarget(), bx = L.bx * T - cx, by = L.by * T - cy; ctx.save(); ctx.strokeStyle = '#f6c453'; ctx.lineWidth = u; ctx.setLineDash([3 * u, 2 * u]); ctx.lineDashOffset = -now / 60; ctx.strokeRect(bx - u, by - u, L.w * T + 2 * u, L.h * T + 2 * u); ctx.setLineDash([]);
    const ax = Math.round((t.x * T - cx) / u) * u, ay = Math.round((t.top * T - cy) / u + Math.round(Math.sin(now / 180) * 2)) * u, C = { o: '#3b2314', y: '#f6c453', s: '#d99a2b', h: '#fbe39a' };   /* 735: a pixel arrow (Cillian: the smooth one was not pixelated) */
    STOCK_ARROW.forEach((row, r) => { for (let c = 0; c < row.length; c++) if (C[row[c]]) { ctx.fillStyle = C[row[c]]; ctx.fillRect(ax + (c - 5) * u, ay + (r - 7) * u, u, u); } }); ctx.restore();
  }
  followCam(s) {
    const L = this.stockLook; if (L && this.keys.size) L.until = 0;
    if (!L || performance.now() > L.until || s.market?.at) return this._followCam(s);
    const t = this.stockTarget(), p = s.player, ox = p.x, oy = p.y; p.x = t.x; p.y = t.y; try { this._followCam(s); } finally { p.x = ox; p.y = oy; }
  }
  _followCam(s) {   /* Build 748: DOOR_CLEAR: the stadium's and the stand's doors are in their bottom walls; the view goes that far past them so the hotbar never covers the door */
    // a small place sits centred; on the farm the view stops at what the farm can ever reach (Build 120)
    const V = S.inStore(s) ? { x0: STORE.x0 - 1, y0: STORE.y0 - 1, x1: STORE.x1 + 2, y1: STORE.y0 + STORE.h + 1 } : S.inCave(s) ? { x0: CAVE.x0 - 1, y0: CAVE.y0, x1: S.caveRight(s) + 3, y1: CAVE.y0 + CAVE.h } : CR.inCourse(s) ? { x0: 0, y0: 0, x1: CR.COURSE.w, y1: CR.COURSE.h + DOOR_CLEAR } : CR.inConcourse(s) ? { x0: 0, y0: -1.5, x1: CR.CONC.w, y1: CR.CONC.h + DOOR_CLEAR } : BU.inButcher(s) ? { x0: 0, y0: 0, x1: BU.BUTCHER.w, y1: BU.BUTCHER.h } : FMK.inFishMarket(s) ? { x0: 0, y0: 0, x1: FMK.FISHMKT.w, y1: FMK.FISHMKT.h } : HL.inHall(s) ? { x0: 0, y0: 0, x1: HL.HALL.w, y1: HL.HALL.h } : CZ.inCellar(s) ? { x0: 0, y0: 0, x1: CZ.roomOf(s).w, y1: CZ.roomOf(s).h } : s.market?.at ? { x0: 0, y0: 0, x1: MARKET.w, y1: MARKET.h } : viewBounds(s.world), vwT = (V.x1 - V.x0) * T, vhT = (V.y1 - V.y0) * T;
    this.cam.x = vwT < this.vw ? V.x0 * T - (this.vw - vwT) / 2 : Math.max(V.x0 * T, Math.min(V.x1 * T - this.vw, s.player.x * T - this.vw / 2));
    this.cam.y = vhT < this.vh ? V.y0 * T - (this.vh - vhT) / 2 : Math.max(V.y0 * T, Math.min(V.y1 * T - this.vh, s.player.y * T - this.vh / 2));
    { const k = tipsyScreen() ? CONFIG.brew.drink.sway[tipsyOf(s)] : 0; if (k > 0) { const t = performance.now(); this.cam.x += Math.round(Math.sin(t / 1100) * k); this.cam.y += Math.round(Math.sin(t / 1700 + 1) * k * 0.6); } }   // Build 753: tipsy, the world sways a little with you (819: by level, a third of what it was at most)
  }
  // Build 642: what the forklift carries slows it: each crate, a machine, each beast on the forks (Cillian: weight based, empty the fastest)
  forkLoad() { const F = this.state.forklift, L = CONFIG.forklift.load; if (!F) return 1; let w = (F.crates?.length || 0) * L.crate; if (F.thing) w += F.thing.kind === 'cattle' ? (F.thing.bs?.length || 1) * L.beast : F.thing.kind === 'casks' ? (F.thing.bs?.length || 1) * L.cask : L.thing; return Math.max(L.min, 1 - w); }
  movePlayer(dt) {
    const p = this.state.player, k = this.keys; if (this.forkAnim) { this.walkT = 0; this.rollV = 0; return; }   // the forks are working: hold still
    const hic = !!this.hicStop && performance.now() < this.hicStop;   // Build 507: mid-hiccup: the keys do nothing, the jolt moves you
    let dx = hic ? 0 : (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    let dy = hic ? 0 : (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0);
    { const tp = fx(this.state, 'tipsy'); if (tp) {   // Build 545: tipsy: the feet wander (652, Cillian: random: a drifting sway, stronger with every drink, and a stumble now and then past two)
      const D = CONFIG.brew.drink; this.tipsyA = Math.max(-1.6, Math.min(1.6, (this.tipsyA || 0) + (Math.random() - 0.5) * dt * (2.5 + tp * 1.5))); if (Math.random() < dt * 0.3) this.tipsyA *= 0.6;   /* Build 753: a wider, wilder wander */
      if ((dx || dy)) { const w = this.tipsyA * (0.35 + 0.3 * Math.min(6, tp)) + (tipsyLevel(tp) === 3 ? Math.sin(performance.now() / 520) * 0.6 : 0), ox = dx;   /* 819: and a zigzag at III */ dx += -dy * w; dy += ox * w; }
      if (tp >= D.stumbleAt && (dx || dy) && Math.random() < dt * D.stumble * (tp - D.stumbleAt + 1) && !(this.hicStop > performance.now())) { const Q = CONFIG.food.quirks; this.hicStop = performance.now() + Q.hicStop * 1000; this.hicKick = (Math.random() < 0.5 ? -1 : 1) * Q.hicKick; }
      { const f = D.fall, now = performance.now(), V = this.coop?.visiting, s = this.state, on = q => !!q && (V ? q.by === this.coop.slot : !!(q.held || q.mounted)); if ((dx || dy) && now > (this.fallNext || 0) && !(this.hicStop > now) && !s.riding && !s.carrying && !p.sit && !this.action && !on(s.barrow) && !on(s.forklift) && Math.random() < dt * f.walk[tipsyLevel(tp)]) { this.fallNext = now + (f.secs + f.gap) * 1000; this.hicStop = now + f.secs * 1000; this.hicKick = 0; if (dx) p.dir = dx < 0 ? 'left' : 'right'; this.emote = { id: 'fall', at: now, n: (this.emoteN = (this.emoteN || 0) + 1) }; this.sound.play('drop'); this.addFloat(['Oof', 'Hic!', 'Whoops'][Math.floor(Math.random() * 3)], p.x, p.y - 1.4, '#f6c453'); this.walkT = 0; this.rollV = 0; return; } }   /* Build 830 (Cillian): flat on your face; nothing is dropped, and never on wheels, on horseback or with your arms full */ } else this.tipsyA = 0; }
    this.jolt = Math.max(0, (this.jolt || 0) - dt);
    const V = this.coop?.visiting, F0 = this.state.forklift, B0 = this.state.barrow, fork = V ? !!F0 && F0.by === this.coop.slot : !!F0?.mounted, barrowOn = V ? !!B0 && B0.by === this.coop.slot : !!B0?.held, H0 = this.state.hcart, cartOn = !!H0 && (V ? H0.by === this.coop.slot : !!H0.held) && !!this.state.riding, wheels = fork || barrowOn || cartOn;   // Build 281/287: a guest drives only what they drive, never the host's wheels
    if (p.sit === 'bed') { if (!dx && !dy) return; p.sit = null; p.y += 0.8; this.coop?.wakeVote(); }   // Build 286: a guest gets up off the porch step
    if (CR.isSeated(p)) { if (!dx && !dy) return; CR.standUp(this.state); if (this.ui.openPanel?.key === 'stand') this.ui.closePanel(); }   // Build 484: any move gets you up out of the stand
    if (!dx && !dy && !hic) { this.walkT = 0; this.rollV = 0; return; }
    const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    if (dx || dy) p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    if (fork) this.state.forklift.face = p.dir;   // Build 94: the forklift faces the way you drive, up and down too
    // Build 87: wheels take a moment to get going, the forklift longer than the barrow; feet don't
    this.rollV = wheels ? Math.min(1, (this.rollV || 0) + dt / (fork || cartOn ? 0.5 : 0.3)) : 1;
    const wf = this.state.riding ? 1 : S.walkFactor(this.state), sp = (0.3 + 0.7 * this.rollV) * CONFIG.player.speed * dt * S.carryFactor(this.state) * (barrowOn ? CONFIG.barrow.speed : 1) * (fork ? CONFIG.forklift.speed * this.forkLoad() : this.state.riding ? CONFIG.horses.rideSpeed * (cartOn ? CONFIG.hcart.speed : 1) : 1) * wf * (this.action?.type === 'eat' ? CONFIG.actions.eatWalk : 1);   // Build 287: a guest's own energy and pockets   // Build 638: a mouthful slows you. Cillian
    const w = this.state.world, rad = 0.3;
    const body = f => (x, y) => f(x - 0.32, y - 0.12) && f(x + 0.32, y - 0.12) && f(x - 0.32, y + 0.1) && f(x + 0.32, y + 0.1);   // Build 142: a body's width, so you can't half-walk into a stall
    const blk = (px, py) => isBlockedAt(w, px, py) || ['fence', 'rack', 'whdesk', 'cshelf'].includes(tileAt(w, Math.floor(px), Math.floor(py))?.obj?.kind);   // Build 336: a fence stops you, a gate lets you by (Build 397: and the warehouse's racks and desk)
    const wide = cartOn && !this.state.market?.at && S.hcartFits(w, p.x, p.y, p.dir);   // Build 805: the cart wants room; begun where it has none (a tight turn), she walks out as she would alone
    const free = wide ? (x, y) => S.hcartFits(w, x, y, p.dir) : CR.inCourse(this.state) ? body(CR.courseWalkable) : CR.inConcourse(this.state) ? body(CR.concWalkable) : BU.inButcher(this.state) ? body(BU.butcherWalkable) : FMK.inFishMarket(this.state) ? body(FMK.fishMarketWalkable) : HL.inHall(this.state) ? body(HL.hallWalkable) : CZ.inCellar(this.state) ? body(CZ.walkableHere(this.state)) : this.state.market?.at ? body(M.walkable) : (x, y) => !blk(x - rad, y - rad) && !blk(x + rad, y - rad) && !blk(x - rad, y + rad) && !blk(x + rad, y + rad);
    if (hic) { const kx = this.hicKick * dt / CONFIG.food.quirks.hicStop; if (free(p.x + kx, p.y)) p.x += kx; this.walkT = 0; this.rollV = 0; return; }   // Build 507: the jolt, as far as the ground allows
    const x0 = p.x, y0 = p.y;
    const stuck = !free(p.x, p.y);   // Build 150: somewhere you shouldn't be (an old save, a squeeze): you can always walk out of it
    if (stuck || free(p.x + dx * sp, p.y)) p.x += dx * sp;
    if (stuck || free(p.x, p.y + dy * sp)) p.y += dy * sp;
    { const d = Math.hypot(p.x - x0, p.y - y0), st = this.state.stats; if (st && d > 0) st[fork ? 'drove' : 'walked'] = (st[fork ? 'drove' : 'walked'] || 0) + d; }   // Build 202: a tile is a metre
    if (dy > 0 && S.inStore(this.state) && !this.stairs && Math.abs(p.x - STORE.door - 0.5) < 0.6 && p.y > STORE.front - 0.45) this.useStairs('storeOut');   // Build 452: out of the store's door
    else if (dy < 0 && this.state.market?.at && this.state.market.room === 'square' && this.state.icecream?.store?.open && !this.stairs && Math.abs(p.x - MARKET.icestore.door.x) < 0.5 && p.y < MARKET.icestore.door.y + 0.25 && p.y > MARKET.icestore.door.y - 0.4) this.useStairs('storeIn');   // and in
    if (dy < 0 && S.inCave(this.state) && !this.stairs && Math.abs(p.x - S.caveStairs.x - 0.5) < 0.6 && p.y < CAVE.floor0 + 0.35) this.useStairs('caveUp');   // Build 435: up the cave's steps
    else if (dy > 0 && BU.inButcher(this.state) && !this.stairs && Math.abs(p.x - BU.BUTCHER.door.x) < 0.6 && p.y > BU.BUTCHER.h - 1.6) this.useStairs('butcherOut');   // Build 333: out of the butcher's door
    else if (dy > 0 && FMK.inFishMarket(this.state) && !this.stairs && Math.abs(p.x - FMK.FISHMKT.door.x) < 1.6 && p.y > FMK.FISHMKT.h - 0.9) this.useStairs('fishOut');   // Build 729: out under the shutter
    else if (dy < 0 && this.state.market?.at && this.state.market.room === 'square' && !this.stairs && Math.abs(p.x - MARKET.fishmkt.door.x) < 0.7 && p.y < MARKET.fishmkt.door.y + 0.25 && p.y > MARKET.fishmkt.door.y - 0.4) this.useStairs('fishIn');   // and in through the open bay
    else if (dy < 0 && this.state.market?.at && this.state.market.room === 'square' && !this.stairs && Math.abs(p.x - MARKET.butcher.door.x) < 0.5 && p.y < MARKET.butcher.door.y + 0.25 && p.y > MARKET.butcher.door.y - 0.4) this.useStairs('butcherIn');   // and in
    else if (dy < 0 && this.state.market?.at && this.state.market.room === 'square' && !this.stairs && Math.abs(p.x - MARKET.course.door.x) < 0.6 && p.y < MARKET.course.door.y + 0.25 && p.y > MARKET.course.door.y - 0.4) this.useStairs('courseIn');   // Build 479: the racecourse's gate (484: into the course itself)
    else if (dy > 0 && CR.inConcourse(this.state) && !this.stairs && Math.abs(p.x - CR.CONC.door.x) < 0.6 && p.y > CR.CONC.h - 1.6) this.useStairs('courseOut');   // Build 484/487: out of the stadium
    else if (dy < 0 && CR.inConcourse(this.state) && !this.stairs && p.y < 3.7 && Math.abs(p.x - CR.CONC.up.x) < 0.6) this.useStairs('terraceUp');   // Build 487: out onto the terrace (533: from the mat, so the walk into the doorway shows)
    else if (dy < 0 && CR.inConcourse(this.state) && !this.stairs && p.y < 3.7 && Math.abs(p.x - CR.CONC.padDoor.x) < 0.6) this.useStairs('paddockOut');   // or to the paddock
    else if (dy > 0 && CR.inCourse(this.state) && !this.stairs && p.y > CR.COURSE.h - 1.6 && Math.abs(p.x - CR.COURSE.door.x) < 0.6) this.useStairs('terraceDown');   // and back inside
    else if (dy > 0 && CR.inCourse(this.state) && !this.stairs && p.y > CR.COURSE.h - 1.6 && Math.abs(p.x - CR.COURSE.padIn.x) < 0.6) this.useStairs('paddockIn');
    else if (dy > 0 && HL.inHall(this.state) && !this.stairs && Math.abs(p.x - HL.HALL.door.x) < 0.6 && p.y > HL.HALL.h - 1.6) this.useStairs('hallOut');   // Build 222: out of the Exchange's front door
    else if (dy < 0 && this.state.market?.at && this.state.market.room === 'square' && !this.stairs && Math.abs(p.x - MARKET.exchange.door.x) < 0.5 && p.y < MARKET.exchange.door.y + 0.25 && p.y > MARKET.exchange.door.y - 0.4) this.useStairs('hallIn');   // and in at it; Build 236: only at the door's step, not anywhere in line with it behind the building
    else if (dy < 0 && this.state.market?.at && (this.state.market.room === 'square' || CZ.inCellar(this.state) || CZ.inVault(this.state)) && !this.stairs) {   // Build 143: walk up into the cellar's door, or up its stairs (Build 530: only on the square or down there; the concourse's right doorway stood over the cellar's door and sent Cillian down)
      const vault = CZ.inVault(this.state), D = vault ? { x: CZ.VAULT.door.x, y: 2.75, r: 0.75 } : CZ.inCellar(this.state) ? { x: CZ.CELLAR.door.x, y: 2.75, r: 0.75 } : { x: MARKET.cellar.door.x, y: 6.4, r: 0.55 };
      if (Math.abs(p.x - D.x) < D.r && p.y < D.y) this.useStairs(vault ? 'vaultOut' : CZ.inCellar(this.state) ? 'up' : 'down');
      else if (!vault && CZ.inCellar(this.state) && Math.abs(p.x - CZ.CELLAR_VAULT_DOOR.at.x) < 0.75 && p.y < 2.75) {   // Build 203: the iron door to the Vault
        if (CZ.vaultOpen(this.state)) this.useStairs('vaultIn'); else if (!this.vaultToast || performance.now() - this.vaultToast > 4000) { this.vaultToast = performance.now(); this.ui.toast(CZ.goVault(this.state).msg); this.sound.play('lose'); } }
    }
    if (wheels && this.rollV > 0.5 && Math.hypot(p.x - x0, p.y - y0) < sp * 0.15) {   // ran into something: a thud, a jolt, start again
      this.rollV = 0; if (!this.jolt) { this.jolt = 0.18; this.sound.play('drop'); }
    }
    if (cartOn) { S.placeHcart(H0, p); this.cartDist = (this.cartDist || 0) + Math.hypot(p.x - x0, p.y - y0); if (this.cartDist >= 0.22) { this.cartDist = 0; const f = H0.face, end = f === 'up' || f === 'down'; for (const k of [-1, 1]) this.prints.push({ x: H0.x + (end ? k * 12 / 16 : 0), y: H0.y - (end ? 0 : k === 1 ? 0 : 5 / 16), t: 0, wheel: end ? 'v' : 'h' }); if (this.prints.length > 128) this.prints.splice(0, 2); } }   // Build 805
    if (fork) { this.state.forklift.x = p.x - 0.5; this.state.forklift.y = p.y - 0.5; }   // the forklift is under you
    if (barrowOn) {   // Build 92: in your hands, the way you face; Build 93: its wheel leaves a track
      const b = this.state.barrow; placeBarrow(b, p); this.trackDist = (this.trackDist || 0) + Math.hypot(p.x - x0, p.y - y0);
      if (this.trackDist >= 0.22) { this.trackDist = 0; const f = b.face, wx = f === 'right' ? b.dx + 16.5 / 16 : f === 'left' ? b.dx + 3.5 / 16 : b.dx + 0.5, wy = f === 'up' ? b.dy + 3 / 16 : b.dy + 14 / 16; this.prints.push({ x: wx, y: wy, t: 0, wheel: f === 'left' || f === 'right' ? 'h' : 'v' }); if (this.prints.length > 96) this.prints.shift(); }
    }
    this.printDist = (this.printDist || 0) + Math.hypot(p.x - x0, p.y - y0);   // a print every half tile or so, feet alternating
    if (this.printDist >= 0.55) { this.printDist = 0; const side = p.dir === 'left' || p.dir === 'right'; this.leftFoot = !this.leftFoot;
      { const s0 = this.state, tl = tileAt(s0.world, Math.floor(p.x), Math.floor(p.y)), wet = s0.rainToday || S.weatherToday(s0)?.snow || S.seasonIndex(s0) === 3; if (tl && !wet && !s0.market?.at && this.leftFoot && ((tl.tilled && S.moistureState(tl) === 'dry') || tl.track)) (this.dust || (this.dust = [])).push({ x: p.x, y: p.y + 0.05, t: 0, d: p.dir }); }   /* Build 690: dust off dry ground */ this.prints.push({ x: p.x + (this.leftFoot ? -0.14 : 0.14) * (side ? 0.4 : 1), y: p.y + (side ? (this.leftFoot ? -0.06 : 0.06) : 0), t: 0 }); if (this.prints.length > 64) this.prints.shift(); }
    this.walkT += dt * Math.max(0.5, wf); this.moving = true;
  }
  // a footfall when a foot lands in the walk animation (frames 1 and 3): the sound, and a print left behind
  footsteps(s, dt) {
    const frame = this.moving && !this.action ? Math.floor(this.walkT * 7) % 4 : 0;
    if (frame !== this.lastFrame && (frame === 1 || frame === 3)) { const p = s.player; let surf = 'grass'; if (s.market?.at) surf = M.paved(p.x, p.y) ? 'track' : 'grass'; else { const t = tileAt(s.world, Math.floor(p.x), Math.floor(p.y)); surf = t?.track ? 'track' : t?.tilled ? 'soil' : 'grass'; } this.sound.footfall(surf); }
    this.lastFrame = frame;
    for (const f of this.prints) f.t += dt; if (this.prints.length && this.prints[0].t > 9) this.prints = this.prints.filter(f => f.t < 9);
    if (this.dust?.length) { for (const f of this.dust) f.t += dt; this.dust = this.dust.filter(f => f.t < 0.6); }
  }
  // Build 692: the scenes that are not the farm set their own sound: the cells drip, the platform hisses and the engine chuffs while
  // the train waits, the road sings under the tyres by your speed
  sceneLoops(dt, scene) {
    const snd = this.sound; snd.tickLoops(dt); this.sceneT = (this.sceneT || 0) - dt; if (this.sceneT > 0) return; this.sceneT = 0.15;
    const lv = {}; for (const k of snd.LOOP_NAMES) lv[k] = 0;
    if (scene === 'jail') lv.drip = ['cell', 'night', 'wait', 'tocell', 'back', 'morning'].includes(this.jail?.phase) ? 0.7 : 0.3;
    else if (scene === 'station') { const tin = ST.trainIn(this.state); lv.hiss = tin ? 0.7 : 0; lv.chuff = tin ? 0.5 : 0; lv.wind = 0.3; lv.birds = 0.25; }
    else if (scene === 'drive') { const d = this.drive?.d; lv.tyres = d && !this.drive.caught ? Math.min(1, Math.abs(d.speed) / 7) * 0.85 + (d.offRoad && Math.abs(d.speed) > 0.3 ? 0.35 : 0) : 0; lv.wind = 0.3; }
    for (const [k, v] of Object.entries(lv)) snd.setLoop(k, v);
  }
  // Running things you can hear when near: each loop's level is how close the nearest one is. Nothing while asleep or on the road.
  updateLoops(dt) {
    const snd = this.sound; this.hushed = false; snd.tickLoops(dt);
    this.loopT = (this.loopT || 0) - dt; if (this.loopT > 0) return; this.loopT = 0.15;
    if (snd.previewUntil > performance.now()) return;
    const s = this.state, p = s.player, near = (pts, R = 7) => { let best = 0; for (const [x, y] of pts) best = Math.max(best, 1 - Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y) / R); return Math.max(0, best); };
    const lv = { sprinkler: 0, windmill: 0, engine: 0, generator: 0, belt: 0, murmur: 0, hens: 0, chicks: 0, cows: 0, wind: 0, birds: 0, crickets: 0, drip: 0, tyres: 0, hiss: 0, chuff: 0 };
    { const hr = S.hourOf(s), wx = S.weatherToday(s), wet = s.rainToday || wx?.storm, se = S.seasonIndex(s), inside = CZ.inCellar(s) || HL.inHall(s) || CR.inConcourse(s) || S.inStore(s);   /* Build 692: the place's own sound */
      if (!inside) { lv.wind = 0.25 + 0.75 * (this.windNow ?? this.wind(performance.now())); if (!wet && hr >= 5 && hr < 19.5) lv.birds = (hr < 9 ? 0.9 : 0.45) * (se === 3 ? 0.4 : 1) * (s.market?.at ? 0.5 : 1); if (!wet && !s.market?.at && se < 2 && (hr >= 20 || hr < 4)) lv.crickets = 0.6; } }
    if (s.market?.at) lv.murmur = CZ.inCellar(s) || HL.inHall(s) ? 0.7 : M.marketOpen(s) ? 1 : 0.15;
    else {
      const w = s.world, spr = [], wind = [], eng = [], gen = [], belt = [];
      for (const { x, y } of S.sprinklerTiles(s)) if ((tileAt(w, x, y).obj.sprayUntil || 0) > s.minutes) spr.push([x, y]);
      for (const { x, y, t } of S.pumpTiles(s)) if (S.pumpInFlow(s, x, y)) (t.obj.level === 1 ? wind : t.obj.level === 2 ? eng : []).push([x, y]);
      for (const { x, y } of S.generatorTiles(s)) if (S.generatorLive(s, x, y)) gen.push([x, y]);
      for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) { const t = w.tiles[y * w.w + x]; if (t.belt && S.beltDir(s, x, y) >= 0) belt.push([x, y]); }
      lv.sprinkler = near(spr, 5); lv.windmill = near(wind, 9); lv.engine = near(eng, 9); lv.generator = near(gen, 8); lv.belt = near(belt, 6);
      if (s.forklift?.mounted) lv.engine = Math.max(lv.engine, this.rollV > 0 ? 0.3 + 0.3 * this.rollV : 0.25);   // the forklift ticking over, louder as it goes
      { const coops = S.coopTiles(s), out = S.hensOut(s), grown = coops.filter(c => c.t.obj.hens?.some(h => !h.chick)), young = coops.filter(c => c.t.obj.hens?.some(h => h.chick)), n = c => Math.min(1, 0.5 + 0.1 * (c.t.obj.hens?.length || 0));   // Build 428: the animals, louder for more of them; quiet at night
        lv.hens = out ? Math.max(0, ...grown.map(c => near([[c.x, c.y]], 10) * n(c))) : 0; lv.chicks = out ? near(young.map(c => [c.x, c.y]), 6) : 0;
        lv.cows = S.cowsOut(s) ? near(S.barnTiles(s).filter(b => b.t.obj.herd?.length).map(b => [b.x, b.y]), 12) : 0;
        const hr = Math.floor((s.minutes / 60) % 24), crowed = this.crowDay === S.dayOf(s); if (hr === 6 && !crowed && !this.sleeping) { this.crowDay = S.dayOf(s); const ro = coops.filter(c => c.t.obj.hens?.some(h => S.isRooster(h))).map(c => [c.x, c.y]), v = near(ro, 16); if (v > 0) { this.crowUntil = performance.now() + 2500; snd.play('crow'); } } }
    }
    if (this.sleeping || this.travelling || S.inCave(s)) for (const k in lv) lv[k] = 0;   // Build 435: not underground
    if (S.inCave(s) && !this.sleeping) lv.drip = 0.5;   /* Build 692: water dripping in the cave */
    for (const [k, v] of Object.entries(lv)) snd.setLoop(k, v);
  }
  // The picker's boom (Build 88): telescoping out from the mast to the crop it is after over the first part of the trip,
  // the claw snipping while it cuts, then folding back with the crop held at its real size. Drawn on the world's pixel grid.
  // Build 315: the fuel tank's hose to the generator it feeds, in art pixels from the tank's tile: down off its outlet, a
  // sag along the ground, and a brass coupling on the generator's side (a Power Station's body edges sit at the same places)
  drawHose(sx, sy, side, lead = false) {   // Build 358: lead, a battery's red lead instead of the fuel hose
    const ctx = this.ctx, u = CONFIG.scale, path = [[[11, 12], [13, 13], [15, 11], [15, -1], [14, -3]], [[10, 12], [10, 14], [12, 15], [16, 15], [18, 14], [18, 12]], [[10, 12], [11, 14], [12, 16], [12, 19], [11, 21]], [[10, 12], [9, 14], [5, 15], [-1, 15], [-3, 14], [-3, 12]]][side];   // north, east, south, west
    const pts = []; for (let i = 1; i < path.length; i++) { const [x0, y0] = path[i - 1], [x1, y1] = path[i], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = i === 1 ? 0 : 1; k <= n; k++) pts.push([Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n)]); }
    const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(sx + x * u, sy + y * u, w * u, h * u); };
    for (const [x, y] of pts) R(x - (lead ? 0 : 1), y - (lead ? 0 : 1), lead ? 2 : 3, lead ? 2 : 3, '#1b1d24');
    for (const [x, y] of pts) R(x, y, 1, 1, lead ? '#b84a3c' : '#3d424f');
    for (const [x, y] of pts.slice(1, -1)) if ((x + y) % 4 === 0) R(x, y, 1, 1, '#5c6273');
    const [ex, ey] = pts[pts.length - 1]; R(ex - 1, ey - 1, 3, 3, '#5a4214'); R(ex - 1, ey - 1, 2, 2, '#c9a24a'); R(ex - 1, ey - 1, 1, 1, '#f0d27a');
  }
  drawBoom(sx, sy, j, lv, now, cx, cy, oy0 = null, plant = false) {   // oy0: where the boom turns, when it is not a lone picker's (a tower's collar); plant: the planter's drill
    const ctx = this.ctx, T = CONFIG.tile * CONFIG.scale, u = CONFIG.scale, s = this.state, dur = j.done - j.start || 1, f = Math.max(0, Math.min(1, ((this.coop?.visiting ? this.coop.farmNow() : s.minutes) - j.start) / dur));   // Build 802: a friend's clock runs on between copies
    const ease = k => k * k * (3 - 2 * k), OUT = 0.4, CUT = plant ? S.PLANT_DROP : S.PICK_CUT;
    const e = f < OUT ? ease(f / OUT) : f < CUT ? 1 : ease(1 - (f - CUT) / (1 - CUT)), cutting = f >= OUT && f < CUT;
    const ox = sx + 8 * u, oy = oy0 ?? sy + T - 20 * u + (lv ? 4 : 6) * u, tx = (j.x + 0.5) * T - cx, ty = (j.y + 0.5) * T - cy - (plant ? 7 : 3) * u;
    const x1 = ox + (tx - ox) * e, y1 = oy + (ty - oy) * e, n = Math.max(1, Math.round(Math.hypot(x1 - ox, y1 - oy) / u));
    const snap = v => Math.round(v / u) * u, dark = '#5c6273', mid = '#8b93a6', lite = '#c2c8d6';
    ctx.fillStyle = 'rgba(30,20,10,0.16)';   // its shadow on the ground, from the mast's foot
    for (let i = 0; i <= n; i += 2) { const k = i / n; ctx.fillRect(snap(ox + (x1 - ox) * k), snap(sy + T - 2 * u + (ty + 6 * u - (sy + T - 2 * u)) * k * e), 2 * u, u); }
    for (let i = 0; i <= n; i++) {   // three sections, each thinner than the one it slides out of
      const k = i / n, w = k < 0.34 ? 3 : 2, px = snap(ox + (x1 - ox) * k) - u, py = snap(oy + (y1 - oy) * k) - u;
      ctx.fillStyle = dark; ctx.fillRect(px, py, w * u, w * u); ctx.fillStyle = k < 0.67 ? mid : lite; ctx.fillRect(px, py, u, u);
    }
    for (const k of [0.34, 0.67]) if (n > 6) { ctx.fillStyle = '#3b2314'; ctx.fillRect(snap(ox + (x1 - ox) * k) - u, snap(oy + (y1 - oy) * k) - u, 3 * u, 3 * u); ctx.fillStyle = dark; ctx.fillRect(snap(ox + (x1 - ox) * k), snap(oy + (y1 - oy) * k), u, u); }
    const hx = snap(x1), hy = snap(y1), open = cutting ? Math.floor(now / 110) % 2 : 0;
    if (plant) {   // Build 98: the drill head, a seed cup over a spout and a press disc; while it sows the seeds drop and the disc presses in
      const seedC = j.what === 'fert' && !j.seed ? '#6b5236' : '#d9a84e', press = cutting ? Math.floor(now / 140) % 2 : 0, R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(hx + x * u, hy + y * u, w * u, h * u); };
      if (cutting) { R(-2, 7, 4, 1, 'rgba(60,40,20,0.55)'); R(-1, 8, 2, 1, 'rgba(60,40,20,0.35)'); }      // the furrow it presses
      else R(-2, 8, 4, 1, 'rgba(30,20,10,0.18)');                                                              // its shadow
      R(-3, -1, 6, 3, dark); R(-2, -1, 4, 1, lite); R(-2, 0, 4, 1, mid); R(-2, 2, 4, 1, dark); R(-1, 2, 2, 1, mid); R(-1, 3, 2, 1, dark);   // the cup and its spout
      if (!j.sown) { R(-2, 0, 1, 1, seedC); R(1, 0, 1, 1, seedC); }                                        // seeds in the cup on the way out
      R(-2, 4 + press, 4, 2, dark); R(-1, 4 + press, 2, 1, lite);                                            // the press disc
      if (cutting) { const k = (now / 240) % 1; R(Math.floor(now / 240) % 2 ? 0 : -1, 4 + Math.round(3 * k), 1, 1, seedC); }   // a seed falling into the furrow
      return;
    }
    ctx.fillStyle = '#2b2a33'; ctx.fillRect(hx - (2 + open) * u, hy + u, u, 2 * u); ctx.fillRect(hx + (1 + open) * u, hy + u, u, 2 * u); ctx.fillRect(hx - 2 * u, hy, 4 * u, u);
    if (j.taken && f >= CUT) { const sp = s.species[j.taken.species]; if (sp) ctx.drawImage(produceSprite(sp, true), hx - 4 * u, hy + u, 8 * u, 8 * u); }
  }
  // A tower's hover line: what its picker holds and what its planter has left, and how to reach each
  towerParts(t) {
    const pk = S.stackedOf(t, 'picker'), pl = S.stackedOf(t, 'planter'), out = [];
    if (pk) out.push({ head: S.machineTier(pk).name, text: `${S.heldCount(pk.held)} / ${S.machineTier(pk).holds} in its bin${pk.off ? ', off' : ''}. Empty hands take them.` });
    if (pl) out.push({ head: S.machineTier(pl).name, text: `${(pl.seeds || []).reduce((a, p) => a + p.qty, 0)} seeds, ${(pl.bags || []).reduce((a, p) => a + p.qty, 0)} fertiliser${pl.off ? ', off' : ''}. Click with seeds or fertiliser to load it, E to open.` });
    return out;
  }
  towerWords(t) {
    const pk = S.stackedOf(t, 'picker'), pl = S.stackedOf(t, 'planter'), w = [];
    if (pk) w.push(`${S.machineTier(pk).name}: ${S.heldCount(pk.held)} / ${S.machineTier(pk).holds} in its bin${pk.off ? ', off' : ''}; empty hands take them.`);
    if (pl) w.push(`${S.machineTier(pl).name}: ${(pl.seeds || []).reduce((a, p) => a + p.qty, 0)} seeds, ${(pl.bags || []).reduce((a, p) => a + p.qty, 0)} fertiliser${pl.off ? ', off' : ''}; click with seeds or fertiliser to load it, E to open.`);
    return w.join(' ') + ' The hoe takes the top one off.';
  }
  // Build 644: snowballs (Cillian: real ones you can throw, just for fun). A throw takes one from the pocket; the ball flies an
  // arc from you to the tile and splats there for a few seconds; a farmer it lands on wears the splat a moment. In co-op the
  // host runs a guest's throw and tells everyone, so a friend sees it coming
  throwSnow(x1, y1) { const s = this.state; if (this.coop?.visiting) { this.coop.input('snow', { x: x1, y: y1 }); return; } const r = S.throwSnowball(s, this.selected); if (!r.ok) { this.ui.toastRes(r); return; } this.snowAt(s.player.x, s.player.y - 0.6, x1, y1); this.coop?.shareSnow([s.player.x, s.player.y - 0.6, x1, y1]); this.save(); }
  snowAt(x0, y0, x1, y1) { (this.snowballs = this.snowballs || []).push({ x0, y0, x1, y1, t: 0, dur: 0.3 + Math.hypot(x1 - x0, y1 - y0) * 0.06 }); this.sound.play('drop'); }
  tickSnow(dt) {
    if (!this.snowballs?.length && !this.snowSplats?.length) return; const now = performance.now();
    for (const b of this.snowballs || []) { b.t += dt; if (b.t >= b.dur && !b.done) { b.done = true; (this.snowSplats = this.snowSplats || []).push({ x: b.x1, y: b.y1, t: 0 }); this.sound.play('splat');
      const hit = (x, y) => Math.hypot(x - b.x1, y - b.y1) < 0.8, p = this.state.player; this.snowHits = this.snowHits || new Map(); if (hit(p.x, p.y)) { this.snowHits.set('me', now + 3000); const Q = CONFIG.food.quirks; this.hicStop = now + CONFIG.xmas.snow.boopMs; this.hicKick = (p.x >= b.x0 ? 1 : -1) * Q.hicKick; this.emote = { id: 'wow', at: now, n: (this.emoteN = (this.emoteN || 0) + 1) }; }   /* Build 645: booped: a hop away from the thrower, the keys dead for a moment, a wow. Cillian */
      for (const P of this.coop?.peers?.values() || []) if (P.seen && hit(P.x, P.y)) this.snowHits.set(P.slot, now + 3000); } }
    this.snowballs = (this.snowballs || []).filter(b => !b.done); for (const q of this.snowSplats || []) q.t += dt; this.snowSplats = (this.snowSplats || []).filter(q => q.t < 4);
  }
  drawSnow(ctx, cx, cy, now) {
    const u = CONFIG.scale; if (this.state.market?.at) return;
    for (const q of this.snowSplats || []) { ctx.globalAlpha = Math.min(1, 4 - q.t); ctx.drawImage(snowSplatSprite(), Math.round(q.x * T - cx - 6 * u), Math.round(q.y * T - cy - 4 * u), 12 * u, 8 * u); } ctx.globalAlpha = 1;
    for (const b of this.snowballs || []) { const k = Math.min(1, b.t / b.dur), x = b.x0 + (b.x1 - b.x0) * k, y = b.y0 + (b.y1 - b.y0) * k, h = Math.sin(Math.PI * k) * 1.4; ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(Math.round(x * T - cx - 2 * u), Math.round(y * T - cy - u), 4 * u, 2 * u); ctx.fillStyle = '#f4f7fb'; ctx.fillRect(Math.round(x * T - cx - 2 * u), Math.round((y - h) * T - cy - 2 * u), 4 * u, 4 * u); ctx.fillStyle = '#c9d3dd'; ctx.fillRect(Math.round(x * T - cx), Math.round((y - h) * T - cy + u), 2 * u, u); }
    if (this.snowHits?.size) { const p = this.state.player; for (const [k, until] of this.snowHits) { if (until < now) { this.snowHits.delete(k); continue; } const P = k === 'me' ? p : this.coop?.peers?.get(k); if (!P) continue; ctx.drawImage(snowSplatSprite(), Math.round(P.x * T - cx - 6 * u), Math.round(P.y * T - cy - PLAYER_H * u + 2 * u), 12 * u, 8 * u); } }
  }
  // Build 701 (Cillian: as a guest, pulling a weed just sat there): the little effects go to the friends in the same place, as floats do
  fx(k, o, place = null) { const here = place || this.coop?.placeOf(this.state) || 'farm'; if (!this.coop?.role || here === this.coop.myPlace()) this.applyFx(k, o); this.coop?.shareFx?.(k, o, here); }
  applyFx(k, o) { const at = performance.now(); if (k === 'tend') this.tendFx = { ...o, at }; else if (k === 'plant') this.plantFx = { ...o, at }; else if (k === 'burst') (this.bursts || (this.bursts = [])).push({ ...o, at }); }
  addFloat(text, x, y, color, place = null) { const here = place || this.coop?.placeOf(this.state) || 'farm'; if (!this.coop?.role || here === this.coop.myPlace()) this.floats.push({ text, x, y, color, t: 0 }); this.coop?.shareFloat(text, x, y, color, here); }   // Build 284/289: guests see it too, where it happened
  // Crates just loaded fly from where you stand to their places on the bed, one after another (Build 87)
  flyToTruck(n, fork = null, b = 0) { const bed = S.truckOf(this.state, b)?.bed || [], p = this.state.player; for (let k = 0; k < n; k++) this.flying.push(fork ? { idx: bed.length - n + k, x0: fork.x, y0: fork.y - (n - 1 - k) * 6 / 16, w0: 9, h0: 8, arc: 0.15, t: -k * 0.14, b } : { idx: bed.length - n + k, x0: p.x - 0.45, y0: p.y - 1.1, t: -k * 0.14, b }); }   // Build 219: b, which truck   // fork: where the top of the bottom crate on the raised forks is
  // footprints: small dark marks where each foot landed, fading over a few seconds; drawn on the ground under everything
  pushPrints(ctx, cx, cy, drawables) {
    if (!this.prints.length) return;
    const u = CONFIG.scale;
    drawables.push({ y: -1e9, draw: () => { for (const f of this.prints) { const a = 0.42 * Math.max(0, 1 - f.t / 9); if (a <= 0) continue; ctx.fillStyle = `rgba(40,25,15,${a.toFixed(3)})`; const x = Math.round(f.x * T) - cx, y = Math.round(f.y * T) - cy; if (f.wheel) { if (f.wheel === 'h') ctx.fillRect(x - 2 * u, y - u, 4 * u, u); else ctx.fillRect(x - Math.round(u / 2), y - 3 * u, u, 4 * u); continue; } ctx.fillRect(x - u, y - 3 * u, 2 * u, 3 * u); ctx.fillRect(x - 1.5 * u, y - 2 * u, 3 * u, u); } } });
  }
  // the "come and get it" arrow: ripe crops, dried seeds
  // The network view (N): the scene dims and every pipe, line and belt shows its state, with a number on each source
  // (the well's pressure, each generator's power) and a word on everything that does not run and why.
  drawNetworks(ctx, s, w, cx, cy, T, x0, y0, x1, y1) {
    if (w.meadow) { const M = MEADOW_R, L = 'rgba(238,248,240,0.75)', b = Math.max(1, Math.round(CONFIG.scale / 2)), mx = M.x0 * T - cx, my = M.y0 * T - cy, mw = (M.x1 - M.x0 + 1) * T, mh = (M.y1 - M.y0 + 1) * T; ctx.fillStyle = L; ctx.fillRect(mx, my, mw, b); ctx.fillRect(mx, my + mh - b, mw, b); ctx.fillRect(mx, my, b, mh); ctx.fillRect(mx + mw - b, my, b, mh); drawText(ctx, 'WATER MEADOW', mx + 6, my + 6, '#eef8f0', 2); }   // Build 722: the fish ground, outlined
    const fed = S.fedPipes(s), net = S.lineNet(s), bn = S.beltNet(s), P = S.pressure(s), u = CONFIG.scale, labels = [];
    ctx.fillStyle = 'rgba(10,12,24,0.42)'; ctx.fillRect(0, 0, this.vw, this.vh);
    const box = (sx, sy, inset, fill, stroke) => { ctx.fillStyle = fill; ctx.fillRect(sx + inset, sy + inset, T - 2 * inset, T - 2 * inset); ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.strokeRect(sx + inset + 1, sy + inset + 1, T - 2 * inset - 2, T - 2 * inset - 2); };
    const say = (x, y, text, color, dy = 0) => labels.push({ x: x * T - cx + T / 2, y: y * T - cy + dy, text, color });
    const RED = '#ff8a7a', GOLD = '#ffd866', BLUE = '#8fd0ff', GREEN = '#9fe87a', GREY = '#c9c9d2';
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = w.tiles[y * w.w + x], k = y * w.w + x, sx = x * T - cx, sy = y * T - cy;
      if (t.pipe) { const on = fed.has(k); box(sx, sy, 0, on ? 'rgba(63,143,214,0.45)' : 'rgba(120,120,130,0.35)', on ? 'rgba(143,208,255,0.9)' : 'rgba(210,100,90,0.8)'); }          // pipe: the whole tile
      if (t.line) { const on = net.dist.has(k); box(sx, sy, Math.round(T * 0.25), on ? 'rgba(246,196,83,0.55)' : 'rgba(70,60,50,0.6)', on ? 'rgba(255,230,140,0.95)' : 'rgba(210,100,90,0.8)'); }   // line: an inner square
      if (t.belt) { const on = bn.dist.has(k); ctx.strokeStyle = on ? 'rgba(143,211,106,0.95)' : 'rgba(170,170,180,0.8)'; ctx.lineWidth = 3; ctx.setLineDash(on ? [] : [4, 4]); ctx.strokeRect(sx + 4, sy + 4, T - 8, T - 8); ctx.setLineDash([]); }   // belt: a ring
      const o = t.obj;
      if (t.pipe && !o && fed.has(k)) say(x, y, String(P.head.get(k)), BLUE, T - 2);   // the flow left on every wet tile
      if (o?.kind === 'sprinkler') { if (!S.sprinklerFed(s, x, y)) say(x, y, S.pipeLinked(s, x, y) ? `${P.head.get(k) || 0} of ${S.sprinklerTier(o).draw}` : 'dry', RED, T - 2); }
      else if (S.isWaterTower(o)) say(x + 0.5, y + 0.5, !S.pumpWet(s, x, y) ? 'dry' : !S.fuelOf(o) ? 'no fuel' : `+${S.pumpHead(s, o)}`, !S.pumpInFlow(s, x, y) ? RED : BLUE, T - 2);   // Build 308
      else if (o?.kind === 'pump') { const tier = S.pumpTier(o); say(x, y, !S.pipeFed(s, x, y) ? 'dry' : tier.fuelPerDay && !S.fuelOf(o) ? 'no fuel' : `+${S.pumpHead(s, o)}${S.pumpCalm(s, o) ? ' slow' : ''}`, !S.pumpInFlow(s, x, y) ? RED : BLUE, T - 2); }
      else if (o?.kind === 'desal') say(x, y, S.desalRunning(s, x, y) ? 'clean' : o.off ? 'off' : 'no pressure', S.desalRunning(s, x, y) ? BLUE : RED, T - 2);   // Build 349
      else if (o?.kind === 'cistern') say(o.big ? x + 0.5 : x, o.big ? y + 0.5 : y, `${Math.floor(o.water || 0)}${S.cisternClean(o) ? ' clean' : ''}${S.tankOpen(o) && S.tankFeed(s, x, y) ? ` +${S.tankBoost(o)}` : ''}`, BLUE, T - 2);   /* 786: what it adds */
      else if (o?.kind === 'fueltank') { const T2 = S.tankNights(s, x, y); say(x, y, !T2.gens ? 'not hooked up' : `${T2.nights} ${T2.nights === 1 ? 'night' : 'nights'}`, T2.gens && T2.nights >= 3 ? GOLD : RED, T - 2); }
      else if (o?.kind === 'battery') say(x, y, !S.batteryGen(s, x, y) ? 'not hooked up' : `${Math.round(S.chargeOf(o) / S.batteryHolds() * 100)}%`, S.batteryGen(s, x, y) ? GOLD : RED, T - 2);   // Build 358
      else if (o?.kind === 'solar') { const ca = S.cableAt(s, x, y); say(x, y, !ca || !ca.batteries ? 'no battery' : `+${S.panelNow(s)} kW`, !ca || !ca.batteries ? RED : GOLD, T - 2); }
      else if (S.isStation(o)) { const sh = S.genShares(s, x, y), d = Math.round(sh.reduce((a, q) => a + q.draw, 0) * 10) / 10; say(x + 0.5, y + 0.5, o.off ? 'off' : !S.genFed(s, x, y, o) ? 'no fuel' : !sh.length ? 'no line' : `${d} / ${S.generatorTier(o).power} power`, o.off || !S.genFed(s, x, y, o) || !sh.length ? RED : GOLD, T - 2); }   // Build 307
      else if (o?.kind === 'generator') { const c = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => net.comp.get((y + dy) * w.w + x + dx)).find(v => v != null); say(x, y, o.off ? 'off' : !S.genFed(s, x, y, o) ? 'no fuel' : c == null ? 'no line' : `${net.used[c]} / ${net.cap[c]} power`, o.off || !S.genFed(s, x, y, o) || c == null ? RED : GOLD, T - 2); }
      else if (o?.kind === 'picker' || o?.kind === 'hopper') { if (!S.machinePowered(s, x, y)) say(x, y, S.linePowered(s, x, y) ? 'no power' : 'dead line', RED, T - 2); }
    }
    const Wl = BUILDINGS.well; say(Wl.x, Wl.y, `${CONFIG.pump.wellHead} tiles of flow`, BLUE, -18 * u);
    ctx.font = '9px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineJoin = 'round';
    for (const l of labels) { ctx.lineWidth = 4; ctx.strokeStyle = '#1a1410'; ctx.strokeText(l.text, l.x, l.y); ctx.fillStyle = l.color; ctx.fillText(l.text, l.x, l.y); }
    // the legend, top centre
    const lines = [['Network view', GREY, 'N hides it'], ['Pipe', BLUE, 'blue wet (flow left), grey dry'], ['Line', GOLD, 'gold powered, dark dead'], ['Belt', GREEN, 'green running, grey still']];
    // Build 168: the legend as wide as its words
    ctx.font = '8px "Press Start 2P", monospace'; const lw = Math.max(330, 8 + 120 + Math.max(...lines.map(l => ctx.measureText(l[2]).width)) + 12), lh = 14 * lines.length + 10, lx = Math.round(this.vw / 2 - lw / 2), ly = 8;
    ctx.fillStyle = 'rgba(20,16,12,0.85)'; ctx.fillRect(lx, ly, lw, lh); ctx.strokeStyle = 'rgba(255,241,184,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(lx + 1, ly + 1, lw - 2, lh - 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = '8px "Press Start 2P", monospace';
    lines.forEach(([k, c, v], i) => { ctx.fillStyle = c; ctx.fillText(k, lx + 8, ly + 7 + i * 14); ctx.fillStyle = GREY; ctx.fillText(v, lx + 8 + 120, ly + 7 + i * 14); });
    ctx.textBaseline = 'alphabetic';
  }
  drawArrow(ax, ay0, now, body = '#fff1b8', stripe = '#f6c453') {
    const ctx = this.ctx, u = CONFIG.scale, ay = ay0 + Math.round(Math.sin(now / 220) * 3);
    ctx.fillStyle = '#3b2314'; ctx.fillRect(ax - 2 * u, ay - 3 * u, 4 * u, 4 * u); ctx.fillRect(ax - 4 * u, ay, 8 * u, 2 * u); ctx.fillRect(ax - 3 * u, ay + 2 * u, 6 * u, u); ctx.fillRect(ax - 2 * u, ay + 3 * u, 4 * u, u); ctx.fillRect(ax - u, ay + 4 * u, 2 * u, u);
    ctx.fillStyle = body; ctx.fillRect(ax - u, ay - 2 * u, 2 * u, 3 * u); ctx.fillRect(ax - 3 * u, ay + u, 6 * u, u); ctx.fillRect(ax - 2 * u, ay + 2 * u, 4 * u, u); ctx.fillRect(ax - u, ay + 3 * u, 2 * u, u);
    ctx.fillStyle = stripe; ctx.fillRect(ax - u, ay - 2 * u, u, 3 * u);
  }

  // ---------- render ----------
  render(now) {
    if (this.race && this.race.R.you >= 0) { const Rc = this.race; return drawRace(this.ctx, this.vw, this.vh, Rc.R, now, { u: CONFIG.scale, rider: (dir, frame) => playerSprite(dir, frame, 'idle'), jockey: Rc.R.jockey ? RA.jockeyOf(Rc.R.jockey, this.state)?.name : null, crowd: RA.crowdFill(this.state), bets: this.betRefs(Rc.R), look: Rc.look, result: Rc.result, waiting: Rc.R.done && !Rc.result }); }   // Build 479: a race is all there is, at the market or not
    { const SV = this.standView(); if (SV) return drawRace(this.ctx, this.vw, this.vh, SV, now, { u: CONFIG.scale, overview: true, rider: (dir, frame) => playerSprite(dir, frame, 'idle'), crowd: RA.crowdFill(this.state), bets: this.betRefs(SV), standWords: 'FROM THE STAND - ANY MOVE GETS YOU UP', idleWords: SV.idle ? this.idleWords() : '', seat: this.seatMark() }); }   // Build 484: seated, the whole course (488: race or none)
    if (this.trip?.moved && this.trip.t >= 2.95) this.trip.settle = (this.realDt || 0) < 0.05 ? (this.trip.settle || 0) + 1 : 0;   // Build 187: smooth frames under the dark, counted
    if (this.trip?.moved && !this.trip.warm && this.state.market?.at && this.trip.t < 2.95) { this.trip.warm = true; try { this.renderMarket(now); } catch {} }   // Build 174: the square drawn once under the road, so its sprites are made before it fades in
    if (this.trip?.walk && !this.inWatch) { const T0 = this.trip, mid = T0.t >= 0.35 && T0.t < T0.walk - 0.45; if (mid && this.spectate != null) return this.renderWatch(now); if (mid) return this.drawWalk(now); }   // Build 289: the co-op walk, or a look at the farm
    if (this.trip && !this.trip.walk && this.trip.t >= 0.35 && this.trip.t < 2.95) {   /* 788: the walk alone; it covered the first seconds of a look at the farm */ const wx = S.weatherToday(this.state); drawIntro(this.ctx, this.vw, this.vh, 0, this.state.player.name, { key: 'walk', d: 2.6, ...this.roadLook(2.6), home: this.trip.dest === 'farm', barrow: this.myBarrowLook(), cart: this.myCartLook(), rain: !!this.state.rainToday || !!wx?.storm, storm: !!wx?.storm, snow: !!wx?.snow, winter: S.seasonIndex(this.state) === 3, hour: S.hourOf(this.state), season: S.lookSeason(S.seasonLook(this.state)), heat: !!wx?.heat, frost: !!wx?.frost, blizzard: wx?.closed === 'blizzard', horse: this.state.riding?.h ? { look: this.state.riding.h.look || 0 } : null }); return; }   // Build 126: on the road (694: on horseback)
    if (this.intro) { const cap = drawIntro(this.ctx, this.vw, this.vh, this.intro.t, this.state.player.name, null, this.coop?.visiting ? this.coop.look : null, this.crewLooks(), this.intro.seed); if (cap !== this.intro.cap) { this.intro.cap = cap; this.ui.caption(cap); } return; }   // Build 123
    if (this.title) { drawTitleScene(this.ctx, this.vw, this.vh, now, this.title.hasSave ? S.seasonIndex(this.state) : 0, this.state.species); return; }   // Build 119: the title's own scene
    if (this.state.market?.at) return this.renderMarket(now);
    if (S.inCave(this.state)) return this.renderCave(now);   // Build 435
    if (this.podium) { const P = this.podium, cap = drawPodium(this.ctx, this.vw, this.vh, P.t, P.c, P.guest ? P.c.owner : this.state.player.name, P.guest ? (P.c.ownerLook ?? 0) : null); if (cap !== P.cap) { P.cap = cap; this.ui.caption(cap); } return; }   // Build 542
    if (this.trainCut) { const C = this.trainCut, TS = CONFIG.freight.train.sizes[0], k = Math.min(1, C.t / 4), e = 1 - (1 - k) * (1 - k), TC = CONFIG.freight.train;   // Build 386: the railway's opening: a loaded goods train pulls in
      drawStation(this.ctx, this.vw, this.vh, now, { scene: true, vanSlots: 6, vanCrates: 0, yard: 0, yardMax: TS.wagons * TS.per, wagons: TS.wagons * TS.per, wagonBins: new Array(TS.wagons * TS.per).fill(true), wagonsN: TS.wagons, per: TS.per, trainX: (1 - e) * this.vw, next: ST.nextTrains(this.state, 3), hours: `${ST.hourWords(TC.arrive)}-${ST.hourWords(TC.depart)}`, clock: 'THE RAILWAY', status: 'Goods trains, from the station down the road', look: playerLook(), fly: [], tip: this.cutVote === 'train' ? 'Waiting for the others to skip' : C.t < 4.5 ? 'The goods line at the station opens to farms' : 'The freight bay is in the catalogue: load up and drive your crates here' }); return; }
    if (this.station) { this.station.hits = drawStation(this.ctx, this.vw, this.vh, now, this.stationView(now)); const P = null; if (P) P.hits = drawWaybill(this.ctx, this.vw, this.vh, now, P, (c, id, x, y, w) => { const sp = this.state.species[id]; if (sp) { c.imageSmoothingEnabled = false; c.drawImage(produceSprite(sp), Math.round(x), Math.round(y), Math.round(w), Math.round(w)); } }); return; }   // Build 376 (377: the waybill over it)
    if (this.jail) { const J = this.jail, F = S.freightVehicle(this.state), R2 = J.report?.released, info = { why: J.why, bail: J.bail, level: F?.level || 0, load: (F?.bed || []).length, slots: S.truckSlots(this.state, 3), hours: J.phase === 'cell' ? J.from + (J.to - J.from) * Math.min(1, J.t / 4.5) : J.phase === 'wait' ? S.hourOf(this.state) : J.to, dark: J.phase === 'night' ? 0.6 : J.phase === 'morning' ? Math.max(0, 0.45 - J.t * 0.15) : J.hour != null ? RDR.nightAlpha(J.hour) : 0, fadeIn: J.phase === 'book' ? Math.max(0, 1 - J.t / 0.5) : 0, line: J.phase === 'morning' ? (R2?.kept ? `THEY KEPT ${R2.kept} CRATE${R2.kept === 1 ? '' : 'S'} ($${Math.round(R2.worth).toLocaleString('en-US')}) FOR THE BAIL` : 'YOUR VEHICLE WAITS IN THE YARD') : null }; return drawPolice(this.ctx, this.vw, this.vh, J, now, playerLook(), info); }   // Build 375, 685: one scene from above
    if (this.drive) { const D = this.drive, d = D.d, Z = RD.ZONES[RD.ZONES.length - 1], hud = { T, load: D.load, slots: D.slots, crew: D.crew || 1, caught: D.caught, hour: D.hour, hint: D.ride ? `Riding along with ${D.by}` : d.t < 7 ? 'Arrow keys or WASD to drive. Keep to your side, mind the limit, stop at the stop sign.' : null, grass: '#5a8c46' };   // Build 374
      if (d.x >= Z.x0) { const k = Math.max(0, Math.min(1, (d.x - Z.x0) / (RD.LENGTH - Z.x0))); drawStation(this.ctx, this.vw, this.vh, now, { ...this.stationView(now), approach: { off: Math.round((1 - k) * this.vw * 0.9), offY: Math.round((1 - k) * (this.vh / 2 - 2.5 * T)), k, left: d.dir < 0 } }); return drawRoad(this.ctx, this.vw, this.vh, d, now, { ...hud, onlyHud: true, light: [this.vw * 0.3 + 40 * CONFIG.scale, Math.round((1 - k) * (this.vh / 2 - 2.5 * T)) + 2.5 * T] }); }   /* 680: the last stretch is the station's own scene, scrolling in */
      { const C = D.caught, sh = C?.at && C.t < 0.45 ? 1 - C.t / 0.45 : 0; if (sh > 0) { this.ctx.save(); this.ctx.translate(Math.round(Math.sin(C.t * 95) * 7 * sh), Math.round(Math.cos(C.t * 71) * 5 * sh)); const out = drawRoad(this.ctx, this.vw, this.vh, d, now, hud); this.ctx.restore(); return out; } }   /* Build 693: the crash shakes the view a moment */
      return drawRoad(this.ctx, this.vw, this.vh, d, now, hud); }
    const ctx = this.ctx, s = this.state, w = s.world;
    const cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    ctx.fillStyle = S.inStore(s) ? '#0d0a08' : '#2b4a26'; ctx.fillRect(0, 0, this.vw, this.vh);   // Build 452: dark round the store
    const x0 = Math.max(0, Math.floor(cx / T) - 1), y0 = Math.max(0, Math.floor(cy / T) - 2);
    const x1 = Math.min(w.w - 1, Math.ceil((cx + this.vw) / T) + 1), y1 = Math.min(w.h - 1, Math.ceil((cy + this.vh) / T) + 1);
    const drawables = [];   // {y, draw} sorted by base y so taller things overlap correctly
    this.windNow = this.wind(now);   /* Build 690: the day's breeze, which the trees, crops and smoke follow */
    const leafTrees = [], autumn = S.seasonIndex(s) === 2 && !s.market?.at;   /* Build 691: trees that drop leaves */
    const sprays = [];      // sprinklers spraying right now: drawn over their 3×3 after the ground pass
    const fed = S.fedPipes(s), wellB = BUILDINGS.well, pipeOrWell = (x, y) => { const t = tileAt(w, x, y); return !!t?.pipe || (x === wellB.x && y === wellB.y) || t?.obj?.kind === 'drain' || t?.t === 'pond'; };   /* 719: a pipe runs into a drain beside it (721: and right to a pond's edge, where it dives under the lip) */   /* 719: a pipe runs into a drain beside it */
    const cab = S.cableNet(s), sunNow = S.sunOf(s) > 0;   // Build 358: the solar cable, lit where panels on it have sun
    const net = S.lineNet(s), lineOrGen = (x, y) => { const t = tileAt(w, x, y); return !!t?.line || S.isGenerator(t) || !!(S.isBigPart(t?.obj) && S.stationAt(s, x, y)); };
    const buriedMask = (x, y, has) => { let m = 0, sf = 0; for (const [b, nx, ny] of [[1, x, y - 1], [2, x + 1, y], [4, x, y + 1], [8, x - 1, y]]) if (has(nx, ny)) { m |= b; if (!tileAt(w, nx, ny)?.tilled) sf |= b; } return [m, sf]; };
    // A machine's lamp (Build 87): amber steady while it waits for something to work on, red blinking while it is blocked
    const lamp = (sx, sy, st, top = 19) => { if (st === 'dead') return this.boltSign(ctx, sx + T / 2, sy + T - (top + 2 + Math.floor(now / 500) % 2) * CONFIG.scale, CONFIG.scale); if (!st || (st === 'stop' && Math.floor(now / 450) % 2)) return; const u = CONFIG.scale; ctx.fillStyle = '#3b2314'; ctx.fillRect(sx + T - 5 * u, sy + T - top * u, 4 * u, 4 * u); ctx.fillStyle = st === 'stop' ? '#ff5a4a' : '#f2b33d'; ctx.fillRect(sx + T - 4 * u, sy + T - (top - 1) * u, 2 * u, 2 * u); };
    const offDot = (sx, sy) => { const u = CONFIG.scale; ctx.fillStyle = '#3b2314'; ctx.fillRect(sx + T - 5 * u, sy + T - 19 * u, 4 * u, 4 * u); ctx.fillStyle = '#d9453d'; ctx.fillRect(sx + T - 4 * u, sy + T - 18 * u, 2 * u, 2 * u); };   // a red dot on a machine that is switched off
    const beltOrMachine = (x, y) => { const t = tileAt(w, x, y); return !!t?.belt || S.hasMachine(t) || S.isChest(t) || t?.t === 'compost' || t?.t === 'seedrack' || t?.obj?.kind === 'compostbin' || t?.obj?.kind === 'seedrack'; }, beltFrame = Math.floor(now / 150) % 4;
    S.beltNet(s);   // Build 183: reads old belts' ways before they are drawn
    const D4b = [[0, -1], [1, 0], [0, 1], [-1, 0]], beltMask = (x, y, t) => {   // Build 183: a belt joins what it points into and what points into it; a sorter joins every belt round it
      if (t.bdir == null && !S.isSorter(t.obj?.kind)) return (beltOrMachine(x, y - 1) ? 1 : 0) | (beltOrMachine(x + 1, y) ? 2 : 0) | (beltOrMachine(x, y + 1) ? 4 : 0) | (beltOrMachine(x - 1, y) ? 8 : 0);
      const BN = S.beltNet(s), k = y * w.w + x, outOf = (sk, ok) => (BN.outs.get(sk) || []).some(o => o.k === ok);
      let m = 0; for (let i = 0; i < 4; i++) { const nx = x + D4b[i][0], ny = y + D4b[i][1], n = tileAt(w, nx, ny); if (!n) continue; const nk = ny * w.w + nx;
        const on = S.isSorter(t.obj?.kind) ? outOf(k, nk) || outOf(nk, k) || BN.next.get(nk)?.k === k : t.bdir === i || BN.next.get(nk)?.k === k || outOf(nk, k);
        if (on) m |= 1 << i; }
      return m; };
    // ground + flat things
    // Build 397: the warehouse. A west-wall tile beside a door carries that door's colour on the edge that meets it
    const whEdges = (x, y) => x !== WAREHOUSE.x0 ? [] : ['in', 'out'].flatMap(k => WH_DOORS[k].y === y + 1 ? [['#c9a04a', 2]] : WH_DOORS[k].y === y - 1 ? [['#c9a04a', 0]] : []);   // Build 398: plain doors, a brass-yellow frame
    const crateCols = c => crateColsOf(s, c);   // Build 421: shared with the crane
    const whDraw = (x, y, t, sx, sy) => { const u = CONFIG.scale, W0 = WAREHOUSE;
      if (inColdRoom(x, y)) { const C0 = WH_COLD;   // Build 403: the cold room's walls, its cooling unit and its name board
        if (y === C0.y0) drawables.push({ y: y + 0.99, draw: () => { ctx.drawImage(whColdBack(x === C0.x1 ? 2 : 0, x === 56), sx, sy - 8 * u, T, 24 * u); if (x === C0.x0 + 1) { const g = whSign('COLD ROOM'); ctx.drawImage(g, sx + Math.round((C0.x1 - C0.x0) * 8 - g.width / 2) * u, sy - 16 * u, g.width * u, g.height * u); } } });
        if (y === C0.y1) drawables.push({ y: y + 1, draw: () => ctx.drawImage(whColdFront(), sx, sy + T, T, 6 * u) }); }
      if (inWarehouse(x, y) && y === W0.y0) drawables.push({ y: y + 0.99, draw: () => { ctx.drawImage(whBackWall((x === W0.x0 ? 1 : 0) | (x === W0.x1 ? 2 : 0) | ((x - W0.x0) % 3 === 2 && x < WH_DESK.x ? 4 : 0) | (x === WH_DESK.x ? 16 : 0) | (x === WH_DESK.x + 1 ? 8 : 0)), sx, sy - 8 * u, T, 24 * u); if (x === W0.x0) { const g = whSign('WAREHOUSE'); ctx.drawImage(g, sx + Math.round((W0.x1 - W0.x0 + 1) * 8 - g.width / 2) * u, sy - 16 * u, g.width * u, g.height * u); } } });   // the name board stands on the roof's edge, over the racks   // Build 399: lamps over the racks, the noticeboard and clock over the desk
      if (inWarehouse(x, y) && y === W0.y1 && (x < 47 || x > 52)) drawables.push({ y: y + 1, draw: () => ctx.drawImage(whFrontWall(), sx, sy + T, T, 6 * u) });
      if (inWarehouse(x, y) && y === W0.y1 && x === 47) drawables.push({ y: y + 1, draw: () => ctx.drawImage(whFrontWord('DISPATCH', 6), sx, sy + T, 6 * T, 6 * u) });   // Build 399: the word along the wall under the dispatch row
      for (const k of ['in', 'out']) if (x === W0.x0 && WH_DOORS[k].y === y + 1 && S.whDockOn(s, k)) { const g = whDoorSign(k.toUpperCase(), k === 'in' ? WH_IN : WH_OUT); drawables.push({ y: y + 1, draw: () => ctx.drawImage(g, sx + Math.round((16 - g.width) / 2) * u, sy + 3 * u, g.width * u, g.height * u) }); }
      if (t.obj?.kind === 'rack') { const sh = t.obj.shelves || [], cols = sh.map(c => c ? crateCols(c) : null), hi = sh.map(c => c?.sold ? '#ff9a2a' : ''); const p = s.player, behind = p.y < y + 1 && p.y > y - 1 && Math.abs(p.x - x - 0.5) < 1.3; drawables.push({ y: y + 1, draw: () => { if (behind) ctx.globalAlpha = 0.45; ctx.drawImage(whRackSprite(cols, hi, !!t.obj.cold), sx, sy + T - 30 * u, T, 30 * u); ctx.globalAlpha = 1; } }); }   // Build 399: see-through while you stand behind it, as bins are
      if (t.obj?.kind === 'whdesk' && !t.obj.part) drawables.push({ y: y + 1, draw: () => ctx.drawImage(whDeskSprite(true), sx, sy + T - 26 * u, 2 * T, 26 * u) });
    };
    const season = S.seasonIndex(s), look = S.seasonLook(s);   // Build 169: the land's colours, shaded between seasons
    const crops = [];   // Build 566: the plants go on after every tile's ground, so one can spill over the bed beside it
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = w.tiles[y * w.w + x], sx = x * T - cx, sy = y * T - cy;
      let v = (x * 7 + y * 13 + ((x * x + y) % 5)) % 6;
      if ((x * 31 + y * 17) % 23 === 0) v = 6; else if ((x * 13 + y * 29) % 37 === 0) v = 7;   // the odd flower
      const tree = isTree(w, x, y);
      if (tree) v = (x * 7 + y * 13) % 3;   // no flowers under the forest
      if (t.t === 'rock' || t.t === 'cave') { ctx.fillStyle = '#0d0a08'; ctx.fillRect(sx, sy, T, T); }   // Build 452: under the farm (the store's rows are drawn here, the cave has its own)
      else if (t.t === 'shop') { ctx.drawImage(shopFloorTile(x + y), sx, sy, T, T); }
      else if (t.t === 'shopwall' || t.t === 'shopdoor') { ctx.drawImage(t.t === 'shopdoor' ? shopFloorTile(x + y) : shopWallTop(), sx, sy, T, T); if (y === STORE.y0 + 1 && x > STORE.x0 && x < STORE.x1) drawables.push({ y: y + 0.98, draw: () => ctx.drawImage(shopBackWall(x * 3 + (x % 5 === 2 ? 1 : x % 5 === 4 ? 3 : 0)), sx, sy - 16 * CONFIG.scale, T, 32 * CONFIG.scale) }); if (y === STORE.front) drawables.push({ y: y + 1, draw: () => ctx.drawImage(shopFrontWall(t.t === 'shopdoor'), sx, sy + T - 10 * CONFIG.scale, T, 10 * CONFIG.scale) }); }
      else if (t.track || (w.bay && isTruckTile(x, y, 2)) || t.t === 'van') ctx.drawImage(trackTile(x % 3), sx, sy, T, T);   // Build 186: the road on under a truck's nose (Build 277: and under the van)
      else if (s.truck && (S.inBayOf(s, x, y) || t.t === 'truck') && (t.t === 'grass' || t.t === 'truck') && !t.tilled) ctx.drawImage(bayTile((S.inBayOf(s, x, y - 1) ? 0 : 1) | (S.inBayOf(s, x + 1, y) && !tileAt(w, x + 1, y)?.track ? 0 : 2) | (S.inBayOf(s, x, y + 1) ? 0 : 4) | (S.inBayOf(s, x - 1, y) ? 0 : 8), (x * 7 + y * 3) % 5), sx, sy, T, T);
      else if (S.inVanPadOf(s, x, y) && t.t === 'grass' && !t.tilled) { const P = (a, b) => S.inVanPadOf(s, a, b); ctx.drawImage(bayTile((P(x, y - 1) ? 0 : 1) | (P(x + 1, y) ? 0 : 2) | (P(x, y + 1) ? 0 : 4) | (P(x - 1, y) ? 0 : 8), (x * 7 + y * 3) % 5), sx, sy, T, T); }   // Build 277: the van's gravel
      else if (w.coldroom && inColdRoom(x, y)) { if (isColdWall(x, y)) ctx.drawImage(whColdTop(), sx, sy, T, T); else { ctx.drawImage(whColdFloor((x * 7 + y * 3) & 3), sx, sy, T, T); if (y === WH_COLD.y0 + 1) ctx.drawImage(whWallShadow(), sx, sy, T, T); } }   // Build 403: the cold room
      else if (w.warehouse && inWarehouse(x, y)) { if (isWhWall(x, y, !!w.coldroom)) { ctx.drawImage(whWallTop(whEdges(x, y)), sx, sy, T, T); if (x === WAREHOUSE.x0 && y === WH_DOORS.out.y + 1) ctx.drawImage(whExtinguisher(), sx, sy, T, T); } else { ctx.drawImage((inDispatch(x, y) ? whDispatchTile : whFloorTile)((x * 7 + y * 3) & 3), sx, sy, T, T); if (y === WAREHOUSE.y0 + 1) ctx.drawImage(whWallShadow(), sx, sy, T, T); if (w.coldroom && x === WH_COLD_DOOR.x && y === WH_COLD_DOOR.y) ctx.drawImage(whStripCurtain(), sx, sy, T, T); } }   // Build 397: the warehouse's floor and wall tops (Build 398: no arrows while the doors are plain; 403: the cold room's strip curtain)
      else if (w.warehouse && whDockAt(x, y) && S.whDockOn(s, whDockAt(x, y))) ctx.drawImage(whDockTile(whDockAt(x, y)), sx, sy, T, T);   // Build 398: a dock shows once its machine is bought
      else if (t.t === 'pond') { const P = (a, b) => tileAt(w, a, b)?.t === 'pond'; ctx.drawImage(pondTile((P(x, y - 1) ? 1 : 0) | (P(x + 1, y) ? 2 : 0) | (P(x, y + 1) ? 4 : 0) | (P(x - 1, y) ? 8 : 0) | (P(x + 1, y - 1) ? 16 : 0) | (P(x + 1, y + 1) ? 32 : 0) | (P(x - 1, y + 1) ? 64 : 0) | (P(x - 1, y - 1) ? 128 : 0), (x * 3 + y) & 3, (t.pw || 0) >= 1 ? { c: Math.round((t.pc ?? 100) / 5) * 5, f: Math.min(4, Math.max(1, Math.ceil(t.pw / CONFIG.fish.litres * 4))) } : null), sx, sy, T, T);   // Build 717: the pond, dug and lined (718: with its water)
        if ((t.pw || 0) >= 1 && (x + y) % 3 === 0 && !t.mat && !S.tileIced(this.state, t)) { const ph = (now / 2600 + x * 0.37 + y * 0.61) % 3; if (ph < 1.6) { const P2 = (a, b) => tileAt(w, a, b)?.t === 'pond'; const ry = P2(x, y - 1) ? 2 + (x * 5 + y) % 11 : 10 + (x + y) % 3, rx = Math.floor(ph * 6) + 3; ctx.fillStyle = 'rgba(235,250,248,0.35)'; ctx.fillRect(sx + rx * CONFIG.scale, sy + ry * CONFIG.scale, 3 * CONFIG.scale, CONFIG.scale); } } }   /* 718: a slow wave dash drifting across the water */
      else if (t.t === 'grass' && t.kfloor && !this.kcut?.hidden.has(y * w.w + x)) ctx.drawImage(kfloorTile((x * 7 + y * 3) & 3), sx, sy, T, T);   // Build 242: the kitchen floor; Build 243: laid tile by tile in its cutscene
      else if (t.t === 'grass' && t.tilled) ctx.drawImage(soilTile(['dry', 'moist', 'wet', 'soggy'].indexOf(S.moistureState(S.soilOf(s, t))), v & 3), sx, sy, T, T);   // Build 574: no shadow line round a bed (Cillian: it should be smooth)
      else {
        ctx.drawImage(seasonal(se => grassTile(v, se, grassPatch(x, y)), look), sx, sy, T, T);   // Build 122: patches of lush, dry, clover and meadow
        if (t.t === 'grass' && !tree) {   // dirt spills over from a tilled neighbour: nobody tills a clean straight edge
          const ev = (x * 5 + y * 3) % 4;
          for (const [side, nx, ny] of [[0, x, y - 1], [1, x + 1, y], [2, x, y + 1], [3, x - 1, y]]) { const n = w.tiles[ny * w.w + nx]; if (n && n.t === 'grass' && n.tilled) ctx.drawImage(soilEdge(side, ev, ['dry', 'moist', 'wet', 'soggy'].indexOf(S.moistureState(n))), sx, sy, T, T); }
        }
      }
      if (t.t === 'pondplan') { const Q = (a, b) => S.isPondTile(tileAt(w, a, b)); ctx.drawImage(pondPegs((Q(x, y - 1) ? 1 : 0) | (Q(x + 1, y) ? 2 : 0) | (Q(x, y + 1) ? 4 : 0) | (Q(x - 1, y) ? 8 : 0)), sx, sy, T, T); }   // Build 717: pegged out for tonight
      { const rd = w.warehouse && S.rollerAt(s, x, y); if (rd) ctx.drawImage(whRollerTile(rd, Math.floor(now / 140) % 4), sx, sy, T, T); }   // Build 421: the rollers, turning
      if (tree && !(w.meadow && oakTile(x, y))) { ctx.fillStyle = 'rgba(20,40,20,0.35)'; ctx.fillRect(sx, sy, T, T); }   /* 720: the oak in the open meadow keeps its grass */
      if (t.tilled && (t.pipe || t.line)) {   // under a bed: a backfilled trench, diving in where it meets open ground
        const [pm, ps] = t.pipe ? buriedMask(x, y, pipeOrWell) : [0, 0], [lm, ls] = t.line ? buriedMask(x, y, lineOrGen) : [0, 0];
        ctx.drawImage(buriedSprite(pm | lm, ps | ls, t.pipe ? 'pipe' : 'line', !!t.pipe && fed.has(y * w.w + x)), sx, sy, T, T);
      }
      if (t.fert && t.tilled) ctx.drawImage(fertOverlay(fertLook(t.fert)), sx, sy, T, T);
      if (t.path && t.t === 'grass') { const pm = (a, b) => tileAt(w, a, b)?.path === t.path; ctx.drawImage(pathTile(t.path, (pm(x, y - 1) ? 1 : 0) | (pm(x + 1, y) ? 2 : 0) | (pm(x, y + 1) ? 4 : 0) | (pm(x - 1, y) ? 8 : 0), x, y), sx, sy, T, T); }   // Build 791
      if (t.pipe && !t.tilled && !t.kfloor) for (const [ddx, ddy, d] of [[1, 0, 'E'], [-1, 0, 'W'], [0, 1, 'S'], [0, -1, 'N']]) { const q = tileAt(w, x + ddx, y + ddy); if (q?.t !== 'pond') continue; const pour = fed.has(y * w.w + x) && this.pondPouring(x + ddx, y + ddy) && !q.mat && !S.tileIced(s, q), wc = Math.round((q.pc ?? 100) / 5) * 5, fr4 = Math.floor(now / 220) % 4; drawables.push({ y: y + 0.5, draw: () => { ctx.drawImage(inletSpout(d), sx, sy, T, T); ctx.drawImage(inletNose(d, wc, pour, fr4), sx + ddx * T, sy + ddy * T, T, T); } }); if (pour) ctx.drawImage(inletRipple(d, wc, fr4), sx + ddx * T, sy + ddy * T, T, T); }   // Build 718: an inlet (720: its nose out over the water)
      if (t.pipe && !t.tilled && !t.kfloor) ctx.drawImage(pipeSprite((pipeOrWell(x, y - 1) ? 1 : 0) | (pipeOrWell(x + 1, y) ? 2 : 0) | (pipeOrWell(x, y + 1) ? 4 : 0) | (pipeOrWell(x - 1, y) ? 8 : 0), fed.has(y * w.w + x)), sx, sy, T, T);
      if (t.line && !t.tilled && !t.kfloor) ctx.drawImage(lineSprite((lineOrGen(x, y - 1) ? 1 : 0) | (lineOrGen(x + 1, y) ? 2 : 0) | (lineOrGen(x, y + 1) ? 4 : 0) | (lineOrGen(x - 1, y) ? 8 : 0), net.dist.has(y * w.w + x)), sx, sy, T, T);
      if (t.cable && !t.kfloor) { const cb = (a, b) => !!tileAt(w, a, b)?.cable, c = cab.comp.get(y * w.w + x); ctx.drawImage(cableSprite((cb(x, y - 1) ? 1 : 0) | (cb(x + 1, y) ? 2 : 0) | (cb(x, y + 1) ? 4 : 0) | (cb(x - 1, y) ? 8 : 0), sunNow && c != null && cab.panels[c] > 0), sx, sy, T, T); }   // Build 358
      if (t.belt) {   // the belt over pipe and line, its chevrons sliding toward the hopper; the crops ride on top
        const dir = S.beltDir(s, x, y), bk = y * w.w + x, bfull = S.heldCount(t.load) >= CONFIG.power.belt.holds;
        if (bfull) { if (!this.fullSince.has(bk)) this.fullSince.set(bk, s.minutes); } else this.fullSince.delete(bk);
        const stuck = bfull && dir >= 0 && s.minutes - this.fullSince.get(bk) >= CONFIG.power.belt.stepMinutes * 2;   // jammed: the chevrons stop
        if (stuck) { const D4 = [[0, -1], [1, 0], [0, 1], [-1, 0]], nx = tileAt(w, x + D4[dir][0], y + D4[dir][1]); if (!(nx?.belt && S.heldCount(nx.load) >= CONFIG.power.belt.holds)) drawables.push({ y: y + 0.6, draw: () => lamp(sx, sy, 'stop', 16) }); }   // the lamp at the front of the jam
        { const way = S.isSorter(t.obj?.kind) ? -1 : (t.bdir ?? dir); const tier = S.beltTier(t), fr = tier ? Math.floor(now / [150, 95, 60][tier]) % 4 : beltFrame; ctx.drawImage(beltSprite(beltMask(x, y, t), way, dir >= 0 && !stuck ? fr : 0, way >= 0 && (dir < 0 || stuck), tier), sx, sy, T, T); }   // Build 217: faster tiers, faster arrows   // Build 183: the arrows show its way always, dim when it stands still
        if (t.obj?.kind === 'splitter') ctx.drawImage(splitterSprite(), sx, sy, T, T); else if (t.obj?.kind === 'gate') ctx.drawImage(gateSprite(S.gateKeepIdx(t.obj)), sx, sy, T, T); else if (t.obj?.kind === 'filter') { ctx.drawImage(filterSprite(false), sx, sy, T, T); const ws = Object.values(t.obj.ways || {}), fsp = s.species[ws.flatMap(w => w.crops)[0] ?? (t.obj.rule === 'species' ? t.obj.species : null)]; if (fsp) ctx.drawImage(produceSprite(fsp), sx + 4 * CONFIG.scale, sy + 4 * CONFIG.scale, 8 * CONFIG.scale, 8 * CONFIG.scale); else if (ws.some(w => w.types.includes('regrow')) || t.obj.rule === 'regrow') ctx.drawImage(regrowIcon(), sx + 4 * CONFIG.scale, sy + 4 * CONFIG.scale, 8 * CONFIG.scale, 8 * CONFIG.scale); }   // Build 176: the first crop it names, or the regrow loop
        if (t.load?.length) {   // Build 171: single file along the belt, a little over each other, each sliding from where the last step left it
          const u = CONFIG.scale, A = S.beltAnim(s), an = A?.tiles.get(bk), p = an ? Math.min(1, ((s.beltTick || 0) - an.tick + (s.beltClock || 0) / CONFIG.power.belt.tick) / (an.every || 1)) : 1, ease = p * p * (3 - 2 * p);   // Build 217: over the tile's own beat
          const units = []; for (const it of t.load) for (let i = 0; i < it.qty; i++) units.push(it);
          const live = an && an.n === units.length, still = S.isSorter(t.obj?.kind);
          units.forEach((it, j) => { const sp = s.species[it.species]; if (!sp && !it.g) return;
            const [rx, ry] = still ? [x + 0.5, y + 0.5] : S.beltSlot(s, x, y, j), f = live && an.from[j] ? an.from[j] : [rx, ry], wx = f[0] + (rx - f[0]) * ease, wy = f[1] + (ry - f[1]) * ease;
            drawables.push({ y: wy + 0.05, draw: () => it.product === 'egg' ? ctx.drawImage(eggSprite(eggLook(s.species[it.species])), Math.round(wx * T - cx - 3 * u), Math.round(wy * T - cy - 4 * u), 6 * u, 7 * u) : it.product?.startsWith?.('m:') ? ctx.drawImage(meatIcon(it.product.split(':')[1]), Math.round(wx * T - cx - 4 * u), Math.round(wy * T - cy - 6 * u), 8 * u, 8 * u) : ctx.drawImage(it.g ? kitchenIcon(it.g) : it.product ? driedSprite(sp, true) : produceSprite(sp, true, !!it.u), Math.round(wx * T - cx - 4 * u), Math.round(wy * T - cy - 4.5 * u), 8 * u, 8 * u) }); });   // Build 316: eggs small   // Build 175: square and upright, as in a crate (not squashed)
        }
      }
      { const dc = !tree && !t.kfloor && !t.path && !(w.warehouse && (inWarehouse(x, y) || (w.coldroom && inColdRoom(x, y)) || (whDockAt(x, y) && S.whDockOn(s, whDockAt(x, y))))) && decorAt(w, x, y); if (dc) ctx.drawImage(seasonal(se => decorSprite(dc.kind, dc.v, se), look), sx, sy, T, T); }   // weeds, flowers, mushrooms, stones: plain grass only
      if (tree && !oakTile(x, y) && tipsyOf(s) === 3 && ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(Math.floor(now / 11000), 83492791)) >>> 5) % 24 === 0) { const u = CONFIG.scale, im = cowSprite((x + y) % 4, 0); drawables.push({ y: y + 1 + t.jy / 16, draw: () => ctx.drawImage(im, Math.round(sx + T / 2 - 13 * u), sy + T - 16 * u, 26 * u, 17 * u) }); }   // Build 819: was that tree always a cow?
      else if (tree && !oakTile(x, y)) drawables.push({ y: y + 1 + t.jy / 16, draw: () => { const wk = treeKind(x, y), im = seasonal(se => wk ? woodSprite(wk, t.v, se) : treeSprite(t.v, se), look), u = CONFIG.scale, X = sx - 2 * u + t.jx * u, Y = sy - T + t.jy * u, sw = Math.round(Math.sin(now / 1400 + x * 1.3 + y * 0.7) * (0.75 + this.windNow * 1.4)) * u;   /* Build 750: never still: a slow pixel each way on a calm day, more in a wind */   /* Build 690: the crown sways with the wind, the trunk stays */
        if (!sw) ctx.drawImage(im, X, Y, 20 * u, 32 * u); else { ctx.drawImage(im, 0, 0, 20, 21, X + sw, Y, 20 * u, 21 * u); ctx.drawImage(im, 0, 21, 20, 11, X, Y + 21 * u, 20 * u, 11 * u); } } });
      if (tree && autumn && (x * 7 + y * 13) % 9 === 0 && !['spruce', 'pine'].includes(treeKind(x, y))) leafTrees.push([x, y]);
      if (t.obj?.kind === 'sprinkler') { const on = (t.obj.sprayUntil || 0) > s.minutes, head = sprinklerSprite(t.obj.level || 0, on ? 1 + Math.floor(now / 160) % 2 : 0);
        if (S.isTower(t)) {   // Build 89: the picker and planter stacked on its post, the sprinkler's head on top
          const u = CONFIG.scale, top = sy + T - 28 * u, pk = S.stackedOf(t, 'picker'), pl = S.stackedOf(t, 'planter'), st = t.stack;
          if (pk?.job) { const j = pk.job, lv = pk.level || 0; drawables.push({ y: Math.max(y, j.y) + 0.95, draw: () => this.drawBoom(sx, sy, j, lv, now, cx, cy, top + 9 * u) }); }
          if (pl?.job) { const j = pl.job, lv = pl.level || 0; drawables.push({ y: Math.max(y, j.y) + 0.94, draw: () => this.drawBoom(sx, sy, j, lv, now, cx, cy, top + 17 * u, true) }); }
          drawables.push({ y: y + 1, draw: () => {
            ctx.drawImage(towerSprite(pk ? pk.level || 0 : -1, pl ? pl.level || 0 : -1, !!pk?.held?.length, !!pl?.seeds?.length, !!pk?.job), sx, top, T, 28 * u);
            ctx.drawImage(head, 0, 0, 16, 7, sx, top - 3 * u, T, 7 * u);
            if (st.every(o => o.off)) offDot(sx, sy - 8 * u); else lamp(sx, sy, S.machineStatus(s, x, y), 27);
          } });
        } else ctx.drawImage(head, sx, sy, T, T);
        if (on) sprays.push([sx, sy, S.sprinklerTier(t.obj).radius]); }
      if (t.obj?.kind === 'fence' || t.obj?.kind === 'fgate') { const nb = (dx, dy) => S.isFence(tileAt(s.world, x + dx, y + dy)?.obj), mask = (nb(0, -1) ? 1 : 0) | (nb(1, 0) ? 2 : 0) | (nb(0, 1) ? 4 : 0) | (nb(-1, 0) ? 8 : 0);   // Build 336
        const img = t.obj.kind === 'fence' ? fenceSprite(mask) : fenceGateSprite(!(mask & 5) || !!(mask & 10), Math.hypot(s.player.x - x - 0.5, s.player.y - y - 0.5) < 1.1 || (this.coop?.others() || []).some(P => Math.hypot(P.x - x - 0.5, P.y - y - 0.5) < 1.1)); drawables.push({ y: y + 0.9, draw: () => ctx.drawImage(img, sx, sy, T, T) }); }
      if (w.warehouse && (inWarehouse(x, y) || (w.coldroom && inColdRoom(x, y)))) whDraw(x, y, t, sx, sy);   // Build 397 (403: and the cold room)
      if (t.obj?.kind === 'stable') { const o = t.obj; drawables.push({ y: y + 2, draw: () => { const u = CONFIG.scale; ctx.drawImage(stableSprite(S.stableTroughIn(o)), sx - 1 * u, sy + 2 * T - 46 * u, 34 * u, 46 * u); if (festive()) ctx.drawImage(xmasOverlay('stable'), sx - 1 * u, sy + 2 * T - 46 * u, 34 * u, 46 * u); } }); }   // Build 477
      if (t.obj?.kind === 'barn') { const o = t.obj; drawables.push(o.big ? { y: y + 2, draw: () => { ctx.drawImage(bigBarnSprite(S.milkIn(o), S.troughIn(o)), sx - 1 * CONFIG.scale, sy + 2 * T - 46 * CONFIG.scale, 34 * CONFIG.scale, 46 * CONFIG.scale); if (festive()) ctx.drawImage(xmasOverlay('bigbarn'), sx - 1 * CONFIG.scale, sy + 2 * T - 46 * CONFIG.scale, 34 * CONFIG.scale, 46 * CONFIG.scale); } } : { y: y + 1, draw: () => ctx.drawImage(barnSprite(S.milkIn(o), S.troughIn(o)), sx - 2 * CONFIG.scale, sy + T - 28 * CONFIG.scale, 20 * CONFIG.scale, 28 * CONFIG.scale) }); }   // Build 467: the four-tile barn   // Build 360
      if (t.obj?.kind === 'icecounter') { const u2 = CONFIG.scale; drawables.push({ y: y + 1, draw: () => ctx.drawImage(iceCounterSprite(x, S.storeTubs(s) > 0), sx, sy + T - 24 * u2, T, 24 * u2) }); }   // Build 452
      if (t.obj?.kind === 'iceboard') { const u2 = CONFIG.scale; drawables.push({ y: y + 1, draw: () => ctx.drawImage(iceBoardSprite(), sx, sy + T - 28 * u2, T, 28 * u2) }); }
      if (t.obj?.kind === 'coop') { const o = t.obj; drawables.push({ y: y + 1, draw: () => { ctx.drawImage(coopSprite(S.nestLooks(o, s.species), S.dishIn(o), !!o.sitting), sx, sy + T - 24 * CONFIG.scale, T, 24 * CONFIG.scale); if (festive()) ctx.drawImage(xmasOverlay('coop'), sx, sy + T - 24 * CONFIG.scale, T, 24 * CONFIG.scale); } });   /* Build 505: the eggs' colours in the window */ if (o.fox?.day === S.henDay(s)) { const u2 = CONFIG.scale; drawables.push({ y: y + 1.3, draw: () => ctx.drawImage(foxSignSprite(), sx - 1 * u2, sy + T - 2 * u2, 20 * u2, 11 * u2) }); } }   // Build 448: the morning after a fox, eggshells and paw prints by the coop   // Build 316
      if (t.obj?.kind === 'feeder') { const f = S.feedIn(t.obj); drawables.push({ y: y + 1, draw: () => ctx.drawImage(feederSprite(!f ? 0 : f < S.feederHolds(t.obj) / 2 ? 1 : 2, t.obj.level || 0), sx, sy, T, T) }); }   // Build 327
      if (t.obj?.kind === 'fueltank') { const g = S.tankGen(s, x, y); if (g) drawables.push({ y: Math.max(y + 1, g.y + (S.isBig(g.t.obj) ? 2 : 1)) + 0.02, draw: () => this.drawHose(sx, sy, g.side) }); }   // Build 315
      if (t.obj?.kind === 'battery') { const o = t.obj, g = S.batteryGen(s, x, y), f = Math.min(4, Math.ceil(S.chargeOf(o) / S.batteryHolds() * 4)); if (g) drawables.push({ y: Math.max(y + 1, g.y + (S.isBig(g.t.obj) ? 2 : 1)) + 0.02, draw: () => this.drawHose(sx, sy, g.side, true) }); drawables.push({ y: y + 1, draw: () => ctx.drawImage(batterySprite(f), sx, sy + T - 18 * CONFIG.scale, T, 18 * CONFIG.scale) }); }   // Build 358
      if (t.obj?.kind === 'solar') { const c = cab.comp.get(y * w.w + x), sun = S.sunOf(s), on = c != null && cab.bats[c].length > 0; drawables.push({ y: y + 1, draw: () => ctx.drawImage(solarSprite(!on || sun <= 0 ? 0 : sun > 0.5 ? 2 : 1), sx, sy + T - 20 * CONFIG.scale, T, 20 * CONFIG.scale) }); }
      if (S.isPlant(t.obj)) { const on = S.desalRunning(s, x, y); drawables.push({ y: y + 2, draw: () => ctx.drawImage(plantSprite(on, Math.floor(now / 220)), sx, sy + 2 * T - 40 * CONFIG.scale, 2 * T, 40 * CONFIG.scale) }); }   // Build 414: the plant, over its four tiles
      else if (S.isTwin(t.obj)) { const on = S.desalRunning(s, x, y), v = t.obj.twin === 'v'; drawables.push({ y: y + (v ? 2 : 1), draw: () => ctx.drawImage(twinSprite(on, Math.floor(now / 220), t.obj.twin), sx, sy + (v ? 2 : 1) * T - (v ? 40 : 24) * CONFIG.scale, (v ? 1 : 2) * T, (v ? 40 : 24) * CONFIG.scale) }); }   // Build 620: the twin over its two tiles
      else if (t.obj?.kind === 'desal') { const on = S.desalRunning(s, x, y); drawables.push({ y: y + 1, draw: () => ctx.drawImage(desalSprite(on, Math.floor(now / 220)), sx, sy + T - 24 * CONFIG.scale, T, 24 * CONFIG.scale) }); }   // Build 349
      if (t.obj?.kind === 'fishfeeder') { const side = S.feederSide(s, x, y), full = S.fishFeedIn(t.obj) > 0 ? 1 : 0, u2 = CONFIG.scale; drawables.push({ y: y + 0.95, draw: () => ctx.drawImage(fishFeederSprite(side, full), sx - 16 * u2, sy - 16 * u2, 48 * u2, 48 * u2) }); }   // Build 725
      if (t.obj?.kind === 'tub') { const o = t.obj, fl = this.tubFlash && !this.tubFlash.held && this.tubFlash.x === x && this.tubFlash.y === y && performance.now() < this.tubFlash.until; drawables.push({ y: y + 0.9, draw: () => { ctx.drawImage(tubSprite((o.fish || []).length, (o.fish || []).map(fishLook)), sx, sy, T, T); if (fl && Math.floor(now / 180) % 2 === 0) { const b = CONFIG.scale; ctx.fillStyle = '#f6c453'; ctx.fillRect(sx + b, sy + 2 * b, T - 2 * b, b); ctx.fillRect(sx + b, sy + T - 2 * b, T - 2 * b, b); ctx.fillRect(sx + b, sy + 2 * b, b, T - 4 * b); ctx.fillRect(sx + T - 2 * b, sy + 2 * b, b, T - 4 * b); } } }); }   // Build 723 (724: it flashes when a fish goes in)
      if (t.obj?.kind === 'drain') { const fl = !!t.obj.over || this.pondDrainFlowing(x, y), fr = Math.floor(now / 300) & 1, side = [[0, -1, 'N', 'S'], [0, 1, 'S', 'N'], [1, 0, 'E', 'W'], [-1, 0, 'W', 'E']].find(([a, b]) => tileAt(w, x + a, y + b)?.t === 'pond') || [0, -1, 'N', 'S'], pt = tileAt(w, x + side[0], y + side[1]), wc = Math.round(((pt?.pc) ?? 100) / 5) * 5;   // Build 718 (720: set into the pond's edge, a weir in its lip)
        drawables.push({ y: y + 0.4, draw: () => { if (pt?.t === 'pond' && (pt.pw || 0) >= 1) ctx.drawImage(drainWeir(side[3], wc, fl, fr), sx + side[0] * T, sy + side[1] * T, T, T); ctx.drawImage(drainSprite(side[2], fl, fr, (tileAt(w, x, y - 1)?.pipe ? 1 : 0) | (tileAt(w, x + 1, y)?.pipe ? 2 : 0) | (tileAt(w, x, y + 1)?.pipe ? 4 : 0) | (tileAt(w, x - 1, y)?.pipe ? 8 : 0)), sx, sy, T, T); } }); }   /* 721: its outlet to the pipe */
      if (S.isBigTank(t.obj)) { const o = t.obj, f = Math.min(8, Math.ceil((o.water || 0) / S.tankHolds(o) * 8)); drawables.push({ y: y + 2, draw: () => { ctx.drawImage(bigTankSprite(f, S.cisternClean(o)), sx, sy + 2 * T - 44 * CONFIG.scale, 2 * T, 44 * CONFIG.scale); if (festive()) ctx.drawImage(xmasOverlay('bigtank'), sx, sy + 2 * T - 44 * CONFIG.scale, 2 * T, 44 * CONFIG.scale); } }); }   // Build 786
      else if (t.obj?.kind === 'cistern') { const o = t.obj, f = Math.min(4, Math.ceil((o.water || 0) / S.tankHolds(o) * 4)); drawables.push({ y: y + 1, draw: () => { ctx.drawImage(cisternSprite(f, S.cisternClean(o)), sx, sy + T - 24 * CONFIG.scale, T, 24 * CONFIG.scale); if (festive()) ctx.drawImage(xmasOverlay('cistern'), sx, sy + T - 24 * CONFIG.scale, T, 24 * CONFIG.scale); } }); }
      if (t.obj?.kind === 'fueltank') drawables.push({ y: y + 1, draw: () => ctx.drawImage(fuelTankSprite(Math.min(4, Math.ceil(S.inTank(t.obj) / S.fuelTank(t.obj) * 4))), sx, sy + T - 24 * CONFIG.scale, T, 24 * CONFIG.scale) });   // Build 247
      if (S.isStation(t.obj)) { const live = S.generatorLive(s, x, y); drawables.push({ y: y + 2, draw: () => { ctx.drawImage(powerStationSprite(live ? 1 + Math.floor(now / 160) % 4 : 0), sx, sy + 2 * T - 40 * CONFIG.scale, 2 * T, 40 * CONFIG.scale); if (festive()) ctx.drawImage(xmasOverlay('station'), sx, sy + 2 * T - 40 * CONFIG.scale, 2 * T, 40 * CONFIG.scale); } }); }   // Build 307 (626: the lights)
      else if (t.obj?.kind === 'generator') { const live = S.generatorLive(s, x, y); drawables.push({ y: y + 1, draw: () => { ctx.drawImage(generatorSprite(live ? 1 + Math.floor(now / 200) % 2 : 0, t.obj.level || 0), sx, sy + T - 20 * CONFIG.scale, T, 20 * CONFIG.scale); if (festive()) ctx.drawImage(xmasOverlay(t.obj.level ? 'gen2' : 'gen0'), sx, sy + T - 20 * CONFIG.scale, T, 20 * CONFIG.scale); } }); }
      if (t.obj?.kind === 'picker' && t.obj.job) { const j = t.obj.job, lv = t.obj.level || 0; drawables.push({ y: Math.max(y, j.y) + 0.95, draw: () => this.drawBoom(sx, sy, j, lv, now, cx, cy) }); }
      if (t.obj?.kind === 'picker') { const full = !!t.obj.held?.length; drawables.push({ y: y + 1, draw: () => { ctx.drawImage(pickerSprite(t.obj.job ? -1 : 0, full, t.obj.level || 0), sx, sy + T - 20 * CONFIG.scale, T, 20 * CONFIG.scale); if (t.obj.off) offDot(sx, sy); else lamp(sx, sy, S.machineStatus(s, x, y)); } }); }
      if (t.obj?.kind === 'planter' && t.obj.job) { const j = t.obj.job, lv = t.obj.level || 0; drawables.push({ y: Math.max(y, j.y) + 0.95, draw: () => this.drawBoom(sx, sy, j, lv, now, cx, cy, sy + T - 12 * CONFIG.scale, true) }); }
      if (t.obj?.kind === 'planter') { const on = S.machinePowered(s, x, y) && S.planterCount(t.obj) > 0, full = !!t.obj.seeds?.length; drawables.push({ y: y + 1, draw: () => { ctx.drawImage(planterSprite(on ? Math.floor(now / 900) % 2 : 0, full, t.obj.level || 0), sx, sy + T - 20 * CONFIG.scale, T, 20 * CONFIG.scale); if (t.obj.off) offDot(sx, sy); else lamp(sx, sy, S.machineStatus(s, x, y)); } }); }
      if (t.obj?.kind === 'dcrate' && S.isBin(t.obj)) { const u = CONFIG.scale, o = t.obj, lvOf = b => { const n = S.dcrateCount(b); return n >= S.crateHolds(s, o) ? 2 : n > 0 ? 1 : 0; }, bins = [o, ...(o.stack || [])], p = s.player, behind = p.y < y + 1 && p.y > y + 1 - bins.length * 0.75 - 0.4 && Math.abs(p.x - x - 0.5) < 0.95;   // Build 384: a stack of bulk bins, up to three high: see-through when you are behind it
        drawables.push({ y: y + 1, draw: () => { if (behind) ctx.globalAlpha = 0.45; bins.forEach((b, i) => crateAt(ctx, crateSprite(lvOf(b), true, 2), sx, sy + T - 15 * u - i * 11 * u, 16 * u, 15 * u)); ctx.globalAlpha = 1; } }); }
      else if (t.obj?.kind === 'hatch') drawables.push({ y: y + 0.2, draw: () => ctx.drawImage(hatchSprite(), sx, sy, T, T) });   // Build 435: the cave's hatch
      else if (t.obj?.kind === 'cavesite') { drawables.push({ y: y + 1, draw: () => { const u2 = CONFIG.scale; ctx.drawImage(caveSiteSprite(Math.floor(now / 400)), sx, sy + T - 20 * u2, T, 20 * u2); } }); if (s.cave && !s.cave.open) drawables.push({ y: 1e9, draw: () => this.buildTimer(ctx, sx + T / 2, sy + T - 22 * CONFIG.scale, s.cave.since ?? null, s.cave.ready, CONFIG.cave.days) }); }   // Build 439: its countdown   // and its dig, while it is dug
      else if (t.obj?.kind === 'dcrate') { const u = CONFIG.scale, n = S.dcrateCount(t.obj), lv = n >= S.crateHolds(this.state) ? 2 : n > 0 ? 1 : 0; const sold = !!t.obj.sold; drawables.push({ y: y + 1, draw: () => { crateAt(ctx, crateSprite(lv, true, S.crateSize(s)), sx + u, sy + T - 12 * u, 14 * u, 13 * u); if (sold) ctx.drawImage(soldTagSprite(), sx + 10 * u, sy + T - 14 * u, 7 * u, 7 * u); } }); }   // a crate: smaller than the porch crate, a box you can lift (Build 399: a bought one wears an orange tag)
      if (t.obj?.kind === 'chest') { const u = CONFIG.scale, open = !!this.ui.openPanel && this.ui.chestOpen === t.obj; drawables.push({ y: y + 1, draw: () => { ctx.drawImage(chestSprite(open, true, t.obj.level || 0), sx - u, sy + T - 15 * u, 18 * u, 16 * u); if (!open) this.drawSign(t.obj, sx, sy + T - 15 * u); lamp(sx, sy, S.machineStatus(s, x, y), 16); } }); }
      if (t.obj?.kind === 'pusher') { const ram = (this.pushAt?.get(y * w.w + x) || 0) > now, u0 = CONFIG.scale, D4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
        // Build 219: a light on each side with a crate: green while it fills, amber full and waiting for a truck with room, white as it goes
        const sides = t.obj.off ? [] : D4.map(([dx, dy], i) => { const n = tileAt(w, x + dx, y + dy); if (!S.isDcrate(n) || !S.inBayOf(s, x + dx, y + dy)) return null; const full = S.dcrateCount(n.obj) >= S.crateHolds(this.state, n.obj); return { i, col: ram ? '#fffbe6' : full ? '#e6a23a' : '#5fd16a' }; }).filter(Boolean);
        drawables.push({ y: y + 1, draw: () => { ctx.drawImage(pusherSprite(ram ? 1 : 0), sx, sy + T - 20 * CONFIG.scale, T, 20 * CONFIG.scale);
          for (const sd of sides) { const [lx, ly] = [[7, 1], [13, 9], [7, 14], [1, 9]][sd.i]; ctx.fillStyle = '#1c1612'; ctx.fillRect(sx + (lx - 1) * u0, sy + (ly - 1) * u0, 4 * u0, 4 * u0); ctx.fillStyle = sd.col; ctx.fillRect(sx + lx * u0, sy + ly * u0, 2 * u0, 2 * u0); } if (t.obj.off) offDot(sx, sy); else lamp(sx, sy, S.machineStatus(s, x, y)); } }); }   // Build 198
      if (t.obj?.kind === 'coverrail') { const o = t.obj, R = CONFIG.power.coverrail, fill = !o.covers ? 0 : o.covers < R.holds / 2 ? 1 : 2, out = S.railBeds(s, x, y).some(b => b.cover); drawables.push({ y: y + 1, draw: () => { ctx.drawImage(coverRailSprite(fill, out), sx, sy + T - 20 * CONFIG.scale, T, 20 * CONFIG.scale); if (o.off) offDot(sx, sy); else lamp(sx, sy, S.machineStatus(s, x, y)); } }); }   // Build 390
      if (t.obj?.kind === 'hopper') { const full = !!t.obj.held?.length; drawables.push({ y: y + 1, draw: () => { ctx.drawImage(hopperSprite(full), sx, sy + T - 20 * CONFIG.scale, T, 20 * CONFIG.scale); if (t.obj.off) offDot(sx, sy); else lamp(sx, sy, S.machineStatus(s, x, y)); } }); }
      if (t.obj?.kind === 'lamp') { const k0 = t.obj.lamp, L = LAMPS[k0], u0 = CONFIG.scale, lit = this.lampsLit(s); drawables.push({ y: y + 0.98, draw: () => { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(sx + 4 * u0, sy + 14 * u0, 8 * u0, 2 * u0); ctx.drawImage(lampSprite(k0, lit), sx, sy + T - (L.h + 1) * u0, T, L.h * u0); } }); }   // Build 791
      if (t.obj?.kind === 'cup') { const u0 = CONFIG.scale; drawables.push({ y: y + 1, draw: () => ctx.drawImage(trophySprite(), sx, sy + T - 19 * u0, T, 18 * u0) }); }   // Build 786
      if (t.obj?.kind === 'presents') drawables.push({ y: y + 1, draw: () => ctx.drawImage(presentsSprite(), sx, sy, T, T) });   // Build 644
      if (t.obj?.kind === 'cask') drawables.push({ y: y + 1, draw: () => ctx.drawImage(caskIcon(S.caskFull(t.obj) ? t.obj.colours : null, !S.caskFull(t.obj)), sx, sy, T, T) });   /* Build 657 */
      if (t.obj?.kind === 'xmastree') { const lit = !t.obj.off && S.machinePowered(s, x, y); drawables.push({ y: y + 1, draw: () => { ctx.drawImage(xmasTreeSprite(lit, Math.floor(now / 450)), sx - 4 * CONFIG.scale, sy + T - 54 * CONFIG.scale, 24 * CONFIG.scale, 54 * CONFIG.scale); if (t.obj.off) offDot(sx, sy); } }); }   /* Build 639: half as big again, as the square's tree. Cillian: tiny */   // Build 623
      if (t.obj?.kind === 'dryer') { const on = !!t.obj.doing && S.machinePowered(s, x, y), full = !!t.obj.out?.length; drawables.push({ y: y + 1, draw: () => { ctx.drawImage(dryerSprite(on ? 1 + Math.floor(now / 450) % 2 : 0, full, t.obj.level || 0), sx, sy + T - 20 * CONFIG.scale, T, 20 * CONFIG.scale); if (t.obj.off) offDot(sx, sy); else lamp(sx, sy, S.machineStatus(s, x, y)); } }); }
      if (t.obj?.kind === 'stove') { const o = t.obj, u0 = CONFIG.scale, on = !!o.heat && S.machinePowered(s, x, y) && !o.ready && !o.burnt, fill = o.pot?.length ? S.potColour(s, o) : null;   // Build 242: the range, steam while it cooks, smoke when it catches
        drawables.push({ y: y + 1, draw: () => { ctx.drawImage(stoveSprite(on ? o.heat : 0, fill, !!o.burnt), sx, sy + T - 26 * u0, T, 26 * u0);
          const catching = (o.done || 0) > CONFIG.kitchen.window[1] || o.burnt;
          if (on || o.burnt) for (let i = 0; i < (catching ? 4 : 3); i++) { const k = ((now / (catching ? 700 : 1100)) + i / 3) % 1, px = sx + (6 + Math.sin((k + i) * 6) * 1.5) * u0, py = sy + T - 22 * u0 - k * 10 * u0, r = (1 + Math.round(k * 2)) * u0; ctx.fillStyle = catching ? `rgba(40,36,34,${(0.75 * (1 - k)).toFixed(2)})` : `rgba(255,255,255,${(0.7 * (1 - k)).toFixed(2)})`; ctx.fillRect(Math.round(px), Math.round(py), r, r); }
          if (o.ready) lamp(sx, sy, 'ready', 26); } }); }
      if (t.obj?.kind === 'sugarworks') { const o = t.obj, on = S.heldOf(o) > 0 && (o.made || 0) < CONFIG.kitchen.sugarworks.out && !o.off && S.machinePowered(s, x, y), u0 = CONFIG.scale;   // Build 245
        drawables.push({ y: y + 1, draw: () => { const SW = CONFIG.kitchen.sugarworks, fill = Math.min(3, Math.ceil(S.heldOf(o) / SW.holds * 3)), sack = Math.min(4, Math.ceil((o.made || 0) / SW.out * 4)); ctx.drawImage(sugarWorksSprite(fill, sack, on), sx, sy + T - 24 * u0, T, 24 * u0);   /* Build 473: the beets go down, the sack fills */ if (on) for (let i = 0; i < 3; i++) { const k = ((now / 700) + i / 3) % 1; ctx.fillStyle = `rgba(251,248,240,${(0.95 - k * 0.3).toFixed(2)})`; ctx.fillRect(Math.round(sx + 14 * u0), Math.round(sy + T - 24 * u0 + (13 + k * 5) * u0), u0, u0); }   /* a trickle of sugar from the spout into the sack */ if (on) for (let i = 0; i < 2; i++) { const k = ((now / 1300) + i / 2) % 1; ctx.fillStyle = `rgba(255,255,255,${(0.6 * (1 - k)).toFixed(2)})`; ctx.fillRect(Math.round(sx + (6 + i * 3) * u0), Math.round(sy + T - 17 * u0 - k * 8 * u0), (1 + Math.round(k * 2)) * u0, (1 + Math.round(k * 2)) * u0); } if (o.off) offDot(sx, sy); } }); }
      if (['churn', 'cheesevat', 'icemachine', 'mill', 'crock', 'bowl', 'oven', 'cutboard', 'caketable', 'fridge', 'freezer', 'kettle', 'packer', 'mixer', 'proofer', 'tunnel', 'vat', 'chopper', 'stockpot', 'piefill'].includes(t.obj?.kind)) { const o = t.obj, u0 = CONFIG.scale, live = S.machinePowered(s, x, y), run = o.kind === 'churn' ? live && !o.off && S.churnMilk(o) >= CONFIG.kitchen.churn.per && S.churnButter(o) < CONFIG.kitchen.churn.out : o.kind === 'mill' ? live && !o.off && S.grainIn(o) > 0 && S.flourIn(o) < CONFIG.kitchen.mill.out : o.kind === 'oven' ? live && !!o.heat : S.FACTORY.includes(o.kind) ? live && !o.off && !o.need : true;   // Build 248: the bakery
        drawables.push({ y: y + 1, draw: () => { const img = bakeryLook(S, s, o.kind === 'oven' && !run ? { ...o, heat: 0 } : o, run ? Math.floor(now / (o.kind === 'mill' ? 160 : 500)) % 4 : 0); ctx.drawImage(img, sx, sy + T - img.height * u0, T, img.height * u0);
          if (o.kind === 'oven' && (run || o.burnt)) { const hot = o.burnt || (o.tray?.baked || 0) > CONFIG.kitchen.oven.window[1]; for (let i = 0; i < 3; i++) { const k = ((now / (hot ? 800 : 1500)) + i / 3) % 1; ctx.fillStyle = hot ? `rgba(40,36,34,${(0.75 * (1 - k)).toFixed(2)})` : `rgba(235,232,225,${(0.55 * (1 - k)).toFixed(2)})`; const r = (1 + Math.round(k * 2)) * u0; ctx.fillRect(Math.round(sx + (11 + Math.sin((k + i) * 5)) * u0), Math.round(sy + T - 27 * u0 - k * 10 * u0), r, r); } }
          if (o.kind === 'mill' && run && Math.floor(now / 240) % 2) { ctx.fillStyle = 'rgba(250,245,232,0.8)'; ctx.fillRect(sx + 6 * u0, sy + T - 9 * u0, u0, u0); ctx.fillRect(sx + 9 * u0, sy + T - 10 * u0, u0, u0); }
          if (S.FACTORY.includes(o.kind) && !o.off) { if ((o.kind === 'kettle' || o.kind === 'tunnel' || o.kind === 'stockpot') && run) for (let i = 0; i < 3; i++) { const k = ((now / 1400) + i / 3) % 1, r = (1 + Math.round(k * 2)) * u0; ctx.fillStyle = `rgba(255,255,255,${(0.6 * (1 - k)).toFixed(2)})`; ctx.fillRect(Math.round(sx + (5 + i * 3 + Math.sin((k + i) * 4)) * u0), Math.round(sy + T - 26 * u0 - k * 9 * u0), r, r); } if (o.need?.k === 'stop') this.needSign(ctx, sx + T / 2, sy + T - (img.height + 3 + (Math.floor(now / 500) % 2)) * u0, u0); else if (o.need) lamp(sx, sy, 'wait', img.height); }
          if (S.COLD.includes(o.kind) && !o.off) lamp(sx, sy, live ? null : 'stop', img.height);
          if (o.off) offDot(sx, sy); else if (o.ready || (o.kind === 'crock' && o.stage === 'strain') || (o.kind === 'mill' && S.flourIn(o) >= CONFIG.kitchen.mill.out)) lamp(sx, sy, 'ready', img.height); } }); }
      if (t.obj?.kind === 'dispatch' && !this.kcut?.objs.has(y * w.w + x)) { const n = S.dispatchCount(t.obj), show = n ? Math.min(4, Math.ceil(n / 12)) : 0, cols = []; for (const d of t.obj.items || []) for (let i = 0; i < d.qty && cols.length < show; i += 12) cols.push(crateLook(d)); while (cols.length < show) cols.push(cols[cols.length - 1] || null); drawables.push({ y: y + 1, draw: () => ctx.drawImage(dispatchSprite(cols), sx, sy + T - 18 * CONFIG.scale, T, 18 * CONFIG.scale) }); }   // Build 243: a jar showing for every dozen in it
      if (t.obj?.kind === 'easel') { const u0 = CONFIG.scale, o = t.obj; drawables.push({ y: y + 1, draw: () => { const p = standPic(s, o); drawEasel(ctx, sx - 7 * u0, sy + T - EASEL_H * u0, u0, p ? realCanvas(s, p.key, p.fake) : null); } }); }   // Build 768
      if (t.obj?.kind === 'stockboard') { const u0 = CONFIG.scale; drawables.push({ y: y + 1, draw: () => ctx.drawImage(stockBoardSprite(), sx - 5 * u0, sy + T - 28 * u0, 26 * u0, 28 * u0) }); }   // Build 734
      if (t.obj?.kind === 'ksign' && !this.kcut?.objs.has(y * w.w + x)) { const u0 = CONFIG.scale; drawables.push({ y: y + 1, draw: () => { ctx.drawImage(roadSignSprite('KITCHEN'), sx - 10 * u0, sy + T - 24 * u0, 36 * u0, 24 * u0); if (this.kflag) { const bob = Math.round(Math.sin(now / 260) * u0), bx = sx + T / 2 - 12 * u0, by = sy + T - 34 * u0 + bob; ctx.fillStyle = '#3b2314'; ctx.fillRect(bx - u0, by - u0, 24 * u0 + 2 * u0, 9 * u0 + 2 * u0); ctx.fillStyle = '#f6c453'; ctx.fillRect(bx, by, 24 * u0, 9 * u0); ctx.fillStyle = '#3b2314'; ctx.font = `${6 * u0}px "Press Start 2P", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('NEW', bx + 12 * u0, by + 5 * u0); } } }); }   /* Build 462: NEW over it when something has opened in its catalogue */
      if (S.isWaterTower(t.obj)) { const run = S.pumpInFlow(s, x, y); drawables.push({ y: y + 2, draw: () => { ctx.drawImage(waterTowerSprite(run ? 1 + Math.floor(now / 180) % 4 : 0), sx, sy + 2 * T - 48 * CONFIG.scale, 2 * T, 48 * CONFIG.scale); if (festive()) ctx.drawImage(xmasOverlay('wtower'), sx, sy + 2 * T - 48 * CONFIG.scale, 2 * T, 48 * CONFIG.scale); } }); }   // Build 308 (626: a snow cap)
      else if (t.obj?.kind === 'pump') { const lv = t.obj.level || 0, run = fed.has(y * w.w + x) && S.pumpRunning(s, t), H = lv === 1 ? 32 : lv === 2 ? 20 : 16; drawables.push({ y: y + 1, draw: () => ctx.drawImage(pumpSprite(lv, run ? 1 + Math.floor(now / (lv === 1 ? 240 : 180)) % 2 : 0), sx, sy + T - H * CONFIG.scale, T, H * CONFIG.scale) }); }
      if (t.cover && t.tilled && !t.crop) ctx.drawImage(coverSprite((x + y) % 3), sx, sy, T, T);   // a covered bed waiting for a seed
      if (t.crop) {
        const sp = s.species[t.crop.speciesId]; if (!sp) continue;
        const stage = S.cropStage(t.crop);
        const rf = stage === 3 ? S.rotFactor(s, t.crop) : 1, rot = 1 - rf;   // overripe: the plant browns and sags, spots appear, the arrow goes brown
        crops.push(() => {
        if (rot > 0) ctx.filter = `sepia(${(0.85 * rot).toFixed(2)}) saturate(${(1 - 0.55 * rot).toFixed(2)}) brightness(${(1 - 0.3 * rot).toFixed(2)})`;
        const im = stage === 'dead' ? witheredSprite() : cropSprite(sp, stage, t.crop.v || 0, stage === 3 && rot <= 0 && t.crop.ripeAt != null && S.ripensOf(s, sp) && S.ripeness(s, t.crop) < 1, stage === 2 && sp.genome.regrow && (t.crop.harvests || 0) > 0, t.crop.span || 1, S.leftShare(s, t.crop)), u = CONFIG.scale, big = im.width > 16, sag = rot > 0 ? Math.round(rot * 2) * u : 0;   /* Build 567: a 2×2 tree's frame */
        const lean = typeof stage === 'number' && stage >= 2 && rot <= 0 && !big && this.windNow > 0.08 ? Math.round(Math.sin(now / 650 - x * 0.55 - y * 0.2) * this.windNow * 1.5) : 0;   /* Build 690: grown crops lean in a wave that rolls across the field */
        const pf = this.plantFx, pk = pf && pf.x === x && pf.y === y ? (performance.now() - pf.at) / 420 : 1;   /* Build 693: squash and spring on planting */
        if (!big && pk < 1) { const hF = 1 + 0.35 * Math.sin(pk * Math.PI * 2) * (1 - pk), wF = 1 / hF, w2 = Math.round(T * wF), h2 = Math.round(T * hF); ctx.drawImage(im, sx + Math.round((T - w2) / 2), sy + T - h2 + sag, w2, h2); }
        else if (big) ctx.drawImage(im, sx - CROP_OFF * u, sy - CROP_OFF * u + sag, im.width * u, im.height * u); else if (lean) { ctx.drawImage(im, 0, 0, 16, 10, sx + lean * u, sy + sag, T, 10 * u); ctx.drawImage(im, 0, 10, 16, 6, sx, sy + 10 * u + sag, T, 6 * u); } else ctx.drawImage(im, sx, sy + sag, T, T);
        if (rot > 0) { ctx.filter = 'none'; const u = CONFIG.scale, n = Math.min(5, Math.floor(rot * 6)); ctx.fillStyle = 'rgba(70,40,15,0.75)'; for (let k = 0; k < n; k++) { const [ox, oy] = [[5, 6], [10, 4], [7, 10], [12, 9], [4, 11]][k]; ctx.fillRect(sx + ox * u, sy + oy * u, 2 * u, u); ctx.fillRect(sx + (ox + 1) * u, sy + (oy + 1) * u, u, u); } }
        if ((t.crop.need && !t.crop.dead) || (this.tendFx && this.tendFx.x === x && this.tendFx.y === y)) this.drawNeed(ctx, t.crop, x, y, sx, sy + (t.crop.span === 2 ? T : 0), now);   /* 774: a tree's at the foot of its trunk, not up in the leaves */   // Build 322: a weed, and pulling it
        });
        if (stage === 3 && !this.ui.openPanel) {   // Build 100: cream while it keeps, orange in its last quarter (or last 6 hours) before it starts to spoil, brown once it does, with a fly
          const left = S.ripeHoursLeft(s, t.crop), soon = rot <= 0.04 && left != null && left < Math.min(6, 0.25 * sp.genome.ripeHours);
          this.cropArrows.push(() => this.drawArrow(sx + (t.crop.span === 2 ? T : T / 2), sy - 14, now, rot > 0.04 ? '#c9925a' : soon ? '#ffb45a' : '#fff1b8', rot > 0.04 ? '#8a5a2b' : soon ? '#e0702a' : '#f6c453'));   // Build 190: drawn later, over the trees
          if (rot <= 0 && S.atPeak(s, t.crop)) { const u = CONFIG.scale, c = Math.floor(now / 900 + x * 0.37 + y * 0.61), k = (now / 900 + x * 0.37 + y * 0.61) % 1; if (k < 0.35) { const [ox, oy] = [[4, 5], [11, 4], [6, 10], [12, 9]][c % 4], big = k > 0.1 && k < 0.25, gx = sx + ox * u, gy = sy + oy * u; ctx.fillStyle = '#fffbe0'; ctx.fillRect(gx, gy, u, u); ctx.fillStyle = '#ffe98a'; ctx.fillRect(gx - u, gy, u, u); ctx.fillRect(gx + u, gy, u, u); ctx.fillRect(gx, gy - u, u, u); ctx.fillRect(gx, gy + u, u, u); if (big) { ctx.fillRect(gx - 2 * u, gy, u, u); ctx.fillRect(gx + 2 * u, gy, u, u); ctx.fillRect(gx, gy - 2 * u, u, u); ctx.fillRect(gx, gy + 2 * u, u, u); } } }   // Build 346: at its peak, a glint now and then
          if (rot > 0.04) { const u = CONFIG.scale, a = now / 260 + x * 1.7 + y; const fx = Math.round(sx + T / 2 + Math.cos(a) * 5 * u), fy = Math.round(sy + 4 * u + Math.sin(a * 1.3) * 3 * u); ctx.fillStyle = '#1e1a16'; ctx.fillRect(fx, fy, u, u); ctx.fillStyle = 'rgba(220,235,245,0.85)'; ctx.fillRect(fx + (Math.floor(now / 60) % 2 ? -u : u), fy - u, u, u); }
        }   // bobbing outlined arrow: ready to harvest; brown once it is overripe
        if (stage !== 'dead' && stage !== 3 && S.moistureGrowthFactor(S.feltMoisture(t, sp.genome)) === 0 && t.crop.health < 70) { ctx.fillStyle = '#e86a6a'; ctx.fillRect(sx + T - 8, sy + 2, 6, 6); }
        if (t.cover) ctx.drawImage(coverSprite((x + y) % 3), sx, sy, T, T);   // Build 114: the fleece over it
      }
    }
    for (const f of crops) f();   // Build 566
    for (const [sx, sy, R] of sprays) ctx.drawImage(spraySprite(R, Math.floor(now / 160) % 2), sx - R * T, sy - R * T, (2 * R + 1) * T, (2 * R + 1) * T);
    if (!CZ.inCellar(s) && !HL.inHall(s)) { const wx = S.weatherToday(s), h = S.hourOf(s), mod = (a, m) => ((a % m) + m) % m;   // Build 197: rime and hail pellets lie on the ground, under the chests and machines
      // Build 113: the morning after frost or hail, until mid-morning / noon: rime on the beds, ice pellets on the ground
      if (wx?.frost && h < 10.5) { const a = 0.5 * Math.min(1, (10.5 - h) / 3), fx0 = Math.max(0, Math.floor(cx / T) - 1), fy0 = Math.max(0, Math.floor(cy / T) - 1), fx1 = Math.min(w.w - 1, Math.ceil((cx + this.vw) / T)), fy1 = Math.min(w.h - 1, Math.ceil((cy + this.vh) / T)); for (let y = fy0; y <= fy1; y++) for (let x = fx0; x <= fx1; x++) { const t = w.tiles[y * w.w + x]; if (!t.tilled || t.cover) continue; ctx.globalAlpha = a; ctx.drawImage(frostSprite((x * 3 + y * 5) % 4), x * T - cx, y * T - cy, T, T); } ctx.globalAlpha = 1; }
      if (wx?.hail && h < 12) { ctx.fillStyle = `rgba(245,250,255,${(0.9 * Math.min(1, (12 - h) / 3)).toFixed(3)})`; const u = CONFIG.scale; for (let i = 0; i < 260; i++) { const gx = mod((i * 173 + 31) % 997 * 7.3 - cx, this.vw + 40) - 20, gy = mod((i * 89 + 17) % 991 * 5.1 - cy, this.vh + 40) - 20; ctx.fillRect(Math.round(gx / u) * u, Math.round(gy / u) * u, u, u); } }
    }
    // worn ground under the stations
    { const u = CONFIG.scale;   // a small patch under each leg, where it actually meets the ground
      const worn = (img, dx, dy, w, h, tx, ty) => { if (tileAt(s.world, tx, ty + 1)?.tilled) ctx.drawImage(img, 0, 0, img.width, 3, dx, dy, w, 3 * u); else ctx.drawImage(img, dx, dy, w, h); };   /* Build 570: the patch stops at a bed's edge, never over the earth */
      for (const o of S.placedBins(s)) worn(groundPatch(16, 6, 6), o.x * T - cx, (o.y + 1) * T - cy - 3 * u, 16 * u, 6 * u, o.x, o.y);   // the bin sits flat on the ground
      for (const o of [...S.allRacks(s), ...S.allBenches(s)]) if (!o.main) for (const lx of [2, 12]) worn(groundPatch(8, 6, lx), o.x * T - cx + (lx - 3) * u, (o.y + 1) * T - cy - 3 * u, 8 * u, 6 * u, o.x, o.y);   // Build 195: the racks bought after
      for (const key of ['rackHoe', 'rackCan', 'seedrack', 'bench']) { const o = S.objectPos(s, key); if (!o || s.carrying === key) continue; const legs = key === 'seedrack' || key === 'bench' ? [2, 12] : [3, 11]; for (const lx of legs) worn(groundPatch(8, 6, lx), o.x * T - cx + (lx - 3) * u, (o.y + 1) * T - cy - 3 * u, 8 * u, 6 * u, o.x, o.y); }
      { const o = BUILDINGS.well; ctx.drawImage(groundPatch(26, 8, 3), o.x * T - cx - 5 * u, (o.y + 1) * T - cy - 5 * u, 26 * u, 8 * u); }
      { const o = BUILDINGS.sign; ctx.drawImage(groundPatch(10, 6, 4), o.x * T - cx + 3 * u, (o.y + 1) * T - cy - 2 * u, 10 * u, 6 * u); }
      for (const { x, y } of S.chestTiles(s)) ctx.drawImage(groundPatch(18, 6, 5), x * T - cx - u, (y + 1) * T - cy - 3 * u, 18 * u, 6 * u);   // the field chests sit in worn ground too
      { const o = BUILDINGS.chest; ctx.drawImage(groundPatch(20, 6, 5), o.x * T - cx - 2 * u, (o.y + 1) * T - cy - 3 * u, 20 * u, 6 * u); } }
    // house (shadow on the grass, then the building sorted with everything else)
    const H = BUILDINGS.house;
    drawables.push({ y: H.y + H.h + 0.05, draw: () => { const hx = H.x * T - cx, hy = (H.y + H.h + 1) * T - cy - 120 * CONFIG.scale, hu = CONFIG.scale; ctx.drawImage(houseSprite(festive(), Math.floor(now / 450)), hx, hy, 96 * hu, 120 * hu); if (RDR.nightAlpha(S.hourOf(s)) < 0.3) { glassSweep(ctx, hx + 12 * hu, hy + 57 * hu, 18, 20, hu, now, 24000, 520, 0); glassSweep(ctx, hx + 42 * hu, hy + 75 * hu, 8, 7, hu, now, 24000, 260, -420); glassSweep(ctx, hx + 60 * hu, hy + 57 * hu, 18, 20, hu, now, 24000, 520, -700); } } });   /* 716: the light runs across the house's windows by day, one after another */
    drawables.push({ y: H.y + H.h + 0.06, draw: () => { const u = CONFIG.scale, hx = H.x * T - cx + 67 * u, hy = (H.y + H.h + 1) * T - cy - 121 * u, hr = S.hourOf(s), n = S.seasonIndex(s) === 3 || (hr >= 6 && hr < 10) || hr >= 18 ? 4 : 2, life = 4.2, w = this.windNow;   /* Build 690: chimney smoke */
      for (let k = 0; k < n; k++) { const a = ((now / 1000 + k * life / n) % life) / life, X0 = Math.round((hx + (w * 26 + 2) * a * a * u + Math.sin(a * 5 + k * 2.1) * 1.5 * u) / u), Y0 = Math.round((hy - a * 20 * u) / u), r = Math.round(1.5 + a * 4), al = 0.78 * (1 - a) * Math.min(1, a / 0.08);
        ctx.fillStyle = `rgba(222,220,216,${al.toFixed(2)})`; for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r + r * 0.6) ctx.fillRect((X0 + xx) * u, (Y0 + yy) * u, u, u); } } });
    { const u = CONFIG.scale, season = S.seasonIndex(s);   // Build 122: the old oak at the yard's edge, and butterflies over the flowers by day in spring and summer
      drawables.push({ y: OAK.base, draw: () => ctx.drawImage(seasonal(se => bigOakSprite(se), S.seasonLook(s)), OAK.x * T - cx - 8 * u, OAK.base * T - cy - 60 * u, 48 * u, 60 * u) });
      const hr = S.hourOf(s); if (season < 2 && hr >= 7 && hr < 19 && !S.weatherToday(s)?.rain) for (let i = 0; i < 3; i++) {
        const k = now / 1000 + i * 2.3, bx = (25.5 + i * 3.2 + Math.sin(k * 0.45) * 1.6) * T, by = (18.6 + (i % 2) * 2.1 + Math.sin(k * 0.8 + i) * 0.7) * T, col = ['#f6c453', '#ffffff', '#f2a7c3'][i];
        drawables.push({ y: 40, draw: () => ctx.drawImage(butterflySprite(Math.floor(now / 140 + i) % 2, col), Math.round(bx - cx), Math.round(by - cy), 5 * u, 4 * u) });
      } }
    for (const [key, tool] of [['rackHoe', 'hoe'], ['rackCan', 'can']]) { if (s.carrying === key) continue; const R = S.objectPos(s, key); const on = S.rackHold(s)[key]; drawables.push({ y: R.y + 1, draw: () => ctx.drawImage(rackSprite(on || tool, !!on), R.x * T - cx, (R.y + 1) * T - cy - 24 * CONFIG.scale, T, 24 * CONFIG.scale) }); }
    const Wl = BUILDINGS.well, Sg = BUILDINGS.sign;
    drawables.push({ y: Sg.y + 1, draw: () => ctx.drawImage(signSprite(this.flag), Sg.x * T - cx - 10 * CONFIG.scale, (Sg.y + 1) * T - cy - 24 * CONFIG.scale + 2 * CONFIG.scale, 36 * CONFIG.scale, 24 * CONFIG.scale) });
    for (const tb of S.loadBays(s)) { const TK = S.truckOf(s, tb), drive = this.truckDrive(s, tb);   // Build 373: the freight vehicle drawn as the trucks are   // Build 218: off down the road on the midday run, and back; Build 219: each truck in its lane
    if (drive < 14) { const Ts = S.truckSpotOf(s, tb), u = CONFIG.scale, bed = TK.bed || [], slots = S.truckSlots(s, tb), A = truckArt(TK.level), flying = this.flying.filter(f => (f.b || 0) === tb); drawables.push({ y: Ts.y + Ts.h, draw: () => {
      const ox = (Ts.x + Ts.w + drive) * T - A.w * u - cx, oy = (Ts.y + Ts.h) * T - A.h * u - cy, B = { x0: 5, x1: A.bx1 };
      ctx.drawImage(parkedTruckSprite(TK.level, !!TK.cold), ox, oy, A.w * u, A.h * u);
      // Build 90: crates stand in the box in rows, front row nearest the wall; the near wall hides their lower part.
      // The far row fills first, each row from the cab back, so the open tailgate end fills last and new crates land in view.
      const cols = A.cols, rows = A.rowY.length, cw = (B.x1 - B.x0) / cols, ch = Math.min(8, cw + 1);
      const slotAt = i => { const r = Math.min(rows - 1, Math.floor(i / cols)), c = cols - 1 - i % cols; return [ox + (B.x0 + c * cw) * u, oy + A.rowY[r] * u, r]; };
      const crate = (x, y, w, h, bin) => crateAt(ctx, crateSprite(1, true, bin ? 2 : S.crateSize(s)), Math.round(x), Math.round(y), Math.round(w * u), Math.round(h * u));   // Build 384: a bin on the freight vehicle
      const mouth = [ox + 1 * u, oy + (A.rim + 1) * u], SLIDE = 0.55;   // the crates go in over the open tailgate, then slide along the floor
      const phase = f => { const k = Math.max(0, Math.min(1, f.t / (FLY_SECS - 0.05))); return k; };
      const inAir = new Set(flying.filter(f => phase(f) < 1).map(f => f.idx));
      if (this.forkAnim?.kind === 'load' && !this.forkAnim.flown && (this.forkAnim.b || 0) === tb) for (let k = 1; k <= this.forkAnim.n; k++) inAir.add(bed.length - k);   // still on the forks, rising
      const order = [...bed.keys()].filter(i => !inAir.has(i)).sort((a, b) => slotAt(a)[1] - slotAt(b)[1]);   // the back row first
      for (const i of order) { const [bx, by] = slotAt(i); crate(bx, by, cw - 0.5, ch, bed[i]?.bin); }
      for (const f of flying) { const k = phase(f); if (k < SLIDE || k >= 1) continue; const e = (k - SLIDE) / (1 - SLIDE), [tx, ty] = slotAt(f.idx); crate(mouth[0] + (tx - mouth[0]) * e, mouth[1] + (ty - mouth[1]) * e, cw - 0.5, ch); }
      ctx.drawImage(truckFrontSprite(TK.level, !!TK.cold), ox, oy, A.w * u, A.h * u); if (festive()) ctx.drawImage(xmasOverlay(`truck${TK.level}`, A.w, A.h), ox, oy, A.w * u, A.h * u);   // Build 627: the wreath on the cab door at Christmas
      for (const f of flying) {   // the arc up to the tailgate, shrinking from carried size to bed size
        const k = phase(f); if (k >= SLIDE) continue; const e0 = k / SLIDE, e = e0 * e0 * (3 - 2 * e0), sx0 = f.x0 * T - cx, sy0 = f.y0 * T - cy;
        crate(sx0 + (mouth[0] - sx0) * e, sy0 + (mouth[1] - sy0) * e - Math.sin(Math.PI * e) * (f.arc ?? 0.6) * T, (f.w0 || 14) + (cw - 0.5 - (f.w0 || 14)) * e, (f.h0 || 13) + (ch - (f.h0 || 13)) * e);
      }
    } }); } }
    if (s.van) { const V = S.vanStop(s), lv = s.van.level || 0, A = vanArt(lv), u = CONFIG.scale, n = Math.min(S.vanLoaded(s), S.vanSlots(s)); drawables.push({ y: V.y + V.h, draw: () => {   // Build 277: the van in its yard, the crates showing through its open door
      const ox = (V.x + V.w) * T - A.w * u - cx, oy = (V.y + V.h) * T - A.h * u - cy; ctx.drawImage(parkedVanSprite(lv), ox, oy, A.w * u, A.h * u); if (festive()) ctx.drawImage(xmasOverlay('van', A.w, A.h), ox, oy, A.w * u, A.h * u);
      for (let i = 0; i < n; i++) { const [px, py] = vanSlotAt(lv, i); crateAt(ctx, crateSprite(1, true, S.crateSize(s)), Math.round(ox + px * u), Math.round(oy + py * u), 9 * u, 8 * u); }
    } }); }
    if (s.truck) { const Bd = BUILDINGS.board, u = CONFIG.scale, bb = S.bayBoard(s); drawables.push({ y: Bd.y + 1, draw: () => {   // the bay's board: tonight's count and money in chalk
      const bx = Bd.x * T - cx - 10 * u, by = (Bd.y + 1) * T - cy - 24 * u + 2 * u; ctx.drawImage(boardSprite(), bx, by, 36 * u, 24 * u);
      const l1 = `${bb.count} TONIGHT`, l2 = formatMoney(bb.total); const cs = Math.max(1, Math.round(u / 2)); drawText(ctx, l1, bx + (36 * u - textWidth(l1, cs)) / 2, by + 2 * u, '#f5efd8', cs); drawText(ctx, l2, bx + (36 * u - textWidth(l2, cs)) / 2, by + 7 * u, '#f6c453', cs);
    } }); }
    { const R = S.roadSignPos(s), u = CONFIG.scale, lift = s.truck ? 16 * u : 0;   // with a truck parked in front the sign stands on a taller post, its board above the roof
      drawables.push({ y: R.y + 1, draw: () => { if (lift) { ctx.fillStyle = '#4a2f16'; ctx.fillRect(R.x * T - cx + 7 * u, (R.y + 1) * T - cy - 6 * u - lift, 2 * u, lift + 4 * u); ctx.fillStyle = '#6b4423'; ctx.fillRect(R.x * T - cx + 7 * u, (R.y + 1) * T - cy - 6 * u - lift, u, lift + 4 * u); }
        ctx.drawImage(roadSignSprite('MARKET'), R.x * T - cx - 10 * u, (R.y + 1) * T - cy - 24 * u - lift, 36 * u, 24 * u); } }); }   // the way to the market
    drawables.push({ y: Wl.y + 1, draw: () => ctx.drawImage(wellSprite([this.action && { ...this.action, src: this.action.cistern ? 'tank' : this.action.clean ? 'clean' : null }, ...(this.coop?.others() || []).map(P => P.act)].some(a => (a?.type === 'fill' || a?.type === 'drink') && !a.src) ? Math.floor(now / 200) % 2 : 0), Wl.x * T - cx - 4 * CONFIG.scale, (Wl.y + 1) * T - cy - 32 * CONFIG.scale, 24 * CONFIG.scale, 32 * CONFIG.scale) });   // Build 350: the bucket goes for anyone drawing from it, a friend too
    const racks = S.allRacks(s), bins = S.placedBins(s);   // Build 195: every rack and bin, the first and the ones bought after
    for (const SR of racks) drawables.push({ y: SR.y + 1, draw: () => {
      const u = CONFIG.scale, rx = SR.x * T - cx, ry = (SR.y + 1) * T - cy - 28 * u;
      ctx.drawImage(seedRackSprite(0, s.seedRack.level || 0), rx, ry, T, 28 * u);
      // what lies on the tray: each tray's crop, squashed flat as if laid out to dry; a finished tray shows its seeds in their own colour
      const trays = SR.rack.trays.filter(t => t.item), n = trays.length, wpx = n <= 1 ? 7 : n === 2 ? 5 : 3;
      trays.forEach((tr, k) => {
        const sp = s.species[tr.item.species]; if (!sp) return;
        const x0 = rx + Math.round((2 + k * (12 / n) + (12 / n - wpx) / 2) * u);
        if (S.trayReady(s, tr)) ctx.drawImage(plantIcon(sp.genome), x0 - u, ry + 7 * u, (wpx + 2) * u, 5 * u);
        else ctx.drawImage(produceSprite(sp), x0, ry + 8 * u, wpx * u, 4 * u);
      });
    } });
    for (const { x, y, bench: b, main } of S.allBenches(s)) if (!main || s.carrying !== 'bench') drawables.push({ y: y + 1, draw: () => { const u = CONFIG.scale, st = b.running ? 2 : b.a || b.b ? 1 : 0, r = b.result || b.result2, sp = r && s.species[r.species]; ctx.drawImage(benchSprite(st, Math.floor(now / 350) % 2), x * T - cx, (y + 1) * T - cy - 28 * u, T, 28 * u); if (sp) ctx.drawImage(plantIcon(sp.genome), x * T - cx + 3 * u, (y + 1) * T - cy - 24 * u, 10 * u, 8 * u); } });   // Build 762
    for (const CP of bins) { const lv = S.compostLevel(s, CP.cp); drawables.push({ y: CP.y + 1, draw: () => ctx.drawImage(compostSprite(lv), CP.x * T - cx, (CP.y + 1) * T - cy - 20 * CONFIG.scale, T, 20 * CONFIG.scale) }); }
    this.pushBarrow(ctx, s, cx, cy, drawables); this.pushHcart(ctx, s, cx, cy, drawables);
    this.pushForklift(ctx, s, cx, cy, drawables);   // Build 474: the parked forklift, here or at the market
    { const Ch = BUILDINGS.chest, u = CONFIG.scale, open = this.ui.openPanel?.key === 'chest' && this.ui.chestOpen === s.chest; drawables.push({ y: Ch.y + 1, draw: () => { ctx.drawImage(chestSprite(open), Ch.x * T - cx - u, (Ch.y + 1) * T - cy - 15 * u, 18 * u, 16 * u); if (!open) this.drawSign(s.chest, Ch.x * T - cx, (Ch.y + 1) * T - cy - 15 * u); } }); }
    const Cr = BUILDINGS.crate, crateLevel = S.crateCount(s) >= s.crate.capacity ? 2 : S.crateCount(s) > 0 ? 1 : 0;
    if (s.truck && s.parcels?.length) { const Sg = BUILDINGS.sign, u = CONFIG.scale; drawables.push({ y: Sg.y + 1.02, draw: () => ctx.drawImage(parcelSprite(), Sg.x * T - cx + 2 * u, (Sg.y + 1) * T - cy - 10 * u + Math.round(Math.sin(now / 300)) * u, 12 * u, 10 * u) }); }   // parcels wait at the foot of the sign once the crate is gone
    if (!s.truck) drawables.push({ y: Cr.y + 1, draw: () => {
      const u = CONFIG.scale, ox = Cr.x * T - cx - 2 * u, oy = (Cr.y + 1) * T - cy - 18 * u + 2 * u;
      const cs = crateSprite(0), oy2 = oy + (18 - cs.height) * u;   /* Build 750: at its own size (it was stretched to 18 tall, so what was in it sat on the front rim: Cillian) */
      ctx.drawImage(cs, ox, oy2, 20 * u, cs.height * u);
      // what is inside sits in the dark opening, the back row higher, the front rim drawn back over their feet
      ctx.save(); ctx.beginPath(); ctx.rect(ox + 2 * u, oy2 - 8 * u, 16 * u, 12 * u); ctx.clip();
      const kinds = s.crate.items.slice(0, 6), lift = crateLevel === 2 ? u : 0;
      for (const row of [1, 0]) kinds.forEach((it, i) => { if (Math.floor(i / 3) !== row) return; const sp = s.species[it.species]; if (!sp) return; const col = i % 3; ctx.drawImage(produceSprite(sp, true, !!it.u), ox + (3 + col * 4 + row * 2) * u, oy2 - 2 * u - lift - row * 2 * u, 6 * u, 6 * u); });
      if (s.parcels?.length) ctx.drawImage(parcelSprite(), ox + 4 * u, oy2 - 5 * u + Math.round(Math.sin(now / 300)) * u, 12 * u, 10 * u);
      ctx.restore();
      ctx.drawImage(cs, 0, 4, 20, cs.height - 4, ox, oy2 + 4 * u, 20 * u, (cs.height - 4) * u);
    } });
    this.drawSnow(ctx, cx, cy, now);   // Build 644
    if (this.splat) { ctx.globalAlpha = Math.min(1, 2.5 - this.splat.t); ctx.drawImage(splatSprite(), this.splat.x * T - cx + T / 4, this.splat.y * T - cy + T / 4, T / 2, T / 2); ctx.globalAlpha = 1; }
    this.drawCoopGround(ctx, s, cx, cy, now, drawables);   // Build 432
    this.pushPrints(ctx, cx, cy, drawables);
    this.pushHens(ctx, s, cx, cy, now, drawables);
    if (S.inStore(s)) this.pushStore(ctx, s, cx, cy, now, drawables);   // Build 452
    this.pushCows(ctx, s, cx, cy, now, drawables);   // Build 360
    this.pushHorses(ctx, s, cx, cy, now, drawables);   // Build 477
    this.pushParkedHorses(ctx, s, cx, cy, drawables, s.loose);   // Build 703: a horse you got off on the farm grazes where you left her
    this.pushWhAuto(ctx, s, cx, cy, now, drawables);   // Build 421
    this.pushDrops(ctx, s, cx, cy, now, drawables);
    const { p, px, py } = this.pushPlayer(ctx, s, cx, cy, now, drawables);
    this.pushOthers(ctx, s, cx, cy, now, drawables);
    if (leafTrees.length) drawables.push({ y: 1e9 - 1, draw: () => { const u = CONFIG.scale, w = this.windNow, life = 3.6, cols = ['#d9732e', '#c9a227', '#b84a2c', '#e0a040'];   /* Build 691: autumn leaves drift down from the trees */
      for (const [tx, ty] of leafTrees) for (let k = 0; k < 1; k++) { const h0 = ((tx * 31 + ty * 17 + k * 7) % 97) / 97, a = ((now / 1000 / life + h0) % 1), X = Math.round((tx * T - cx + (4 + h0 * 10) * u + (w * 40 + 5) * a * u + Math.sin(a * 7 + k) * 3 * u) / u), Y = Math.round((ty * T - cy - T + (4 + h0 * 8) * u + a * 34 * u) / u);
        ctx.globalAlpha = Math.min(1, (1 - a) * 3); ctx.fillStyle = cols[(tx + ty + k) % 4]; if (Math.floor(a * 9) % 2) ctx.fillRect(X * u, Y * u, 2 * u, u); else ctx.fillRect(X * u, Y * u, u, 2 * u); ctx.globalAlpha = 1; } } });
    { const hr = S.hourOf(s), fair = !s.rainToday && !S.weatherToday(s)?.storm && hr >= 7 && hr < 18.5 && !s.market?.at && !this.sleeping, F = this.flock || (this.flock = { at: now + 45000 + Math.random() * 60000, t0: null });   /* Build 691: a small flock crosses on a fair day */
      if (fair && F.t0 == null && now >= F.at) { F.t0 = now; F.dir = Math.random() < 0.5 ? 1 : -1; F.y = 0.15 + Math.random() * 0.35; F.wx = cx + (F.dir > 0 ? -60 : this.vw + 60); F.wy = cy + F.y * this.vh; F.span = this.vw + 120; }   /* Build 740: the path set on the ground where it starts (Cillian: it walked with you, like the snow) */
      if (F.t0 != null) { const f = (now - F.t0) / 8000; if (f >= 1) { F.t0 = null; F.at = now + 120000 + Math.random() * 120000; } else drawables.push({ y: 1e9, draw: () => { const u = CONFIG.scale, x0 = (F.wx ?? cx + (F.dir > 0 ? -60 : this.vw + 60)) + F.dir * f * (F.span || this.vw + 120) - cx, y0 = (F.wy ?? cy + F.y * this.vh) - cy;
        for (const [ox, oy] of [[0, 0], [-14, -8], [-14, 8], [-28, -15], [-28, 15]]) { const bx = x0 + ox * F.dir * u / 2, by = y0 + oy * u / 2 + Math.sin(f * 20 + ox) * 2 * u; ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(bx - 4 * u, by + 70 * u, 8 * u, 2 * u); ctx.save(); ctx.translate(bx, by); if (F.dir < 0) ctx.scale(-1, 1); ctx.drawImage(birdSprite(Math.floor(now / 120 + ox) % 2), -6 * u, 0, 12 * u, 10 * u); ctx.restore(); } } }); } }
    if (this.bird) {
      const f = this.bird.t / CONFIG.bird.flightSeconds, bx = (this.bird.x + 0.5) * T - cx + (f - 0.5) * (this.vw + 200), by = (this.bird.y - 2.5) * T - cy + Math.sin(f * Math.PI * 4) * 6;
      drawables.push({ y: 1e9, draw: () => { ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect((this.bird.x + 0.5) * T - cx + (f - 0.5) * (this.vw + 200) - 12, (this.bird.y + 0.5) * T - cy - 3, 24, 6); ctx.drawImage(birdSprite(Math.floor(now / 110) % 2), bx - 6 * CONFIG.scale, by, 12 * CONFIG.scale, 10 * CONFIG.scale); if (this.bird.dropped && f < 0.75) { const d = (f - 0.5) / 0.25; ctx.drawImage(splatSprite(), (this.bird.x + 0.5) * T - cx - 8, by + d * ((this.bird.y + 0.5) * T - cy - by), 16, 16); } } });
    }
    for (const f of this.dust || []) drawables.push({ y: f.y - 0.02, draw: () => { const u = CONFIG.scale, k = f.t / 0.6, X = Math.round((f.x * T - cx) / u), Y = Math.round((f.y * T - cy) / u) - Math.round(k * 3), back = f.d === 'left' ? 1 : f.d === 'right' ? -1 : 0; ctx.fillStyle = `rgba(238,224,192,${(0.8 * (1 - k)).toFixed(2)})`; const z = k > 0.35 ? 3 : 2; for (const [dx, dy] of [[0, 0], [-3, 1], [3, -1], [back * 4, -2]]) ctx.fillRect((X + dx + Math.round(back * k * 4) - 1) * u, (Y + dy - 1) * u, z * u, (z - 1) * u); } });   /* Build 690: the step's dust, drawn just behind you */
    this.feedDawn(); this.drawPondFish(ctx, now, cx, cy);   // Build 723: the fish under the water, before what stands over it (725: the morning's feed)
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();
    if (s.fault) this.drawFault(ctx, s.fault, cx, cy, now);   // Build 782
    { // the E marker (Build 88): a key cap over the station E opens. It fades in and out and slides when the station changes
      const t = !this.ui.openPanel && !this.action && !this.title && !this.cut && !this.intro && !this.arrive ? this.eTarget() : null, show = t && t.key !== 'fault' /* 782: its spanner is the mark */ && !(this.hit && this.hit.kind === t.key) && !(t.key === 'barrow' && this.state.barrow?.held) && !(t.key === 'forklift' && this.state.forklift?.mounted), u = CONFIG.scale;
      const M = this.eMark = this.eMark || { x: 0, y: 0, a: 0 }, dt = Math.min(0.1, (now - (M.t || now)) / 1000); M.t = now;
      if (show) { const gx = t.b.x + t.b.w / 2, gy = t.b.y - (t.key === 'easel' ? EASEL_H / 16 - 0.98 : 0.02);   /* 769: over the picture, not on it */ if (M.a < 0.05) { M.x = gx; M.y = gy; } else { const k = Math.min(1, dt * 14); M.x += (gx - M.x) * k; M.y += (gy - M.y) * k; } }
      M.a = Math.max(0, Math.min(1, M.a + (show ? 6 : -6) * dt));
      // Build 91: placed in the world like the ground under it (snapped to half a world pixel, then the same camera offset),
      // so it moves exactly with the map when you walk; no bob. Drawn at half-pixel detail, 11×11, so the E has a margin.
      if (M.a > 0) { const h = u / 2; ctx.globalAlpha = M.a; ctx.drawImage(keyCapSprite(), Math.round(M.x * 32 - 5.5) * h - cx, Math.round(M.y * 32 - 11) * h - cy, 11 * h, 11 * h); ctx.globalAlpha = 1; }
    }
    if (this.netView) this.drawNetworks(ctx, s, w, cx, cy, T, x0, y0, x1, y1);
    // a sprinkler's reach: under the cursor while you hold one, or over a placed one you point at
    if (!this.ui.openPanel && this.mouse.inside && !s.carrying) {
      const it = this.hotbarItem(), mt = tileAt(w, this.mouse.tx, this.mouse.ty), R = it?.kind === 'sprinkler' && !this.hit ? CONFIG.sprinkler.tiers[it.level || 0].radius : mt?.obj?.kind === 'sprinkler' ? S.sprinklerTier(mt.obj).radius : 1;
      if (it?.kind === 'stationplan' && mt) { const ok = S.stationFits(s, this.mouse.tx, this.mouse.ty, { x: it.ax, y: it.ay }).ok, x0 = this.mouse.tx * T - cx, y0 = this.mouse.ty * T - cy; ctx.fillStyle = ok ? 'rgba(120,220,120,0.22)' : 'rgba(230,90,80,0.25)'; ctx.fillRect(x0, y0, 2 * T, 2 * T); ctx.strokeStyle = ok ? 'rgba(150,240,150,0.9)' : 'rgba(240,110,100,0.9)'; ctx.lineWidth = 2; ctx.strokeRect(x0 + 1, y0 + 1, 2 * T - 2, 2 * T - 2); }   // Build 307: where the crew would set it
      if (['pipe', 'pump', 'line', 'belt', 'generator', 'fueltank', 'hopper', 'desal', 'cistern', 'cable', 'solar', 'battery'].includes(it?.kind) && !this.hit && mt) { const x0 = this.mouse.tx * T - cx, y0 = this.mouse.ty * T - cy; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.strokeRect(x0 + 1, y0 + 1, T - 2, T - 2); }
      if ((it?.kind === 'sprinkler' && !this.hit) || mt?.obj?.kind === 'sprinkler') {
        const x0 = (this.mouse.tx - R) * T - cx, y0 = (this.mouse.ty - R) * T - cy, L = (2 * R + 1) * T;
        ctx.fillStyle = 'rgba(63,143,214,0.18)'; ctx.fillRect(x0, y0, L, L); ctx.strokeStyle = 'rgba(63,143,214,0.75)'; ctx.lineWidth = 2; ctx.strokeRect(x0 + 1, y0 + 1, L - 2, L - 2);
      }
      if ((it?.kind === 'feeder' && !this.hit) || mt?.obj?.kind === 'feeder') {   // Build 666: a feeder's reach in amber, and the sheds within it that eat from it (Cillian)
        const R2 = CONFIG.hens.feedReach, x0 = (this.mouse.tx - R2) * T - cx, y0 = (this.mouse.ty - R2) * T - cy, L = (2 * R2 + 1) * T;
        ctx.fillStyle = 'rgba(246,196,83,0.16)'; ctx.fillRect(x0, y0, L, L); ctx.strokeStyle = 'rgba(246,196,83,0.8)'; ctx.lineWidth = 2; ctx.strokeRect(x0 + 1, y0 + 1, L - 2, L - 2);
        for (const k of ['coop', 'barn', 'stable']) for (const q of S.objTiles(s, k)) if (Math.max(Math.abs(q.x - this.mouse.tx), Math.abs(q.y - this.mouse.ty)) <= R2) { const n = k === 'stable' || (k === 'barn' && q.t.obj.big) ? 2 : 1; ctx.strokeRect(q.x * T - cx + 1, q.y * T - cy + 1, n * T - 2, n * T - 2); }
      }
      const reachKind = (it?.kind === 'picker' || it?.kind === 'planter' || it?.kind === 'coverrail') && !this.hit ? it.kind : (mt?.obj?.kind === 'picker' || mt?.obj?.kind === 'planter' || mt?.obj?.kind === 'coverrail') ? mt.obj.kind : null;   // Build 390: the cover rail's too
      if (reachKind) {   // a picker's or a planter's reach, in green: under the cursor while you hold one, or over a placed one you point at
        const R2 = (it?.kind === 'coverrail' && !this.hit ? CONFIG.power.coverrail : (it?.kind === 'picker' || it?.kind === 'planter') && !this.hit ? CONFIG.power[it.kind].tiers[Math.min(2, it.level || 0)] : S.machineTier(mt.obj)).radius, x0 = (this.mouse.tx - R2) * T - cx, y0 = (this.mouse.ty - R2) * T - cy, L = (2 * R2 + 1) * T;
        ctx.fillStyle = 'rgba(143,211,106,0.18)'; ctx.fillRect(x0, y0, L, L); ctx.strokeStyle = 'rgba(143,211,106,0.8)'; ctx.lineWidth = 2; ctx.strokeRect(x0 + 1, y0 + 1, L - 2, L - 2);
      }
    }
    // land to claim: drawn over the trees so the plots read as plots
    if (this.pondMode) for (const i of this.pondMarks) { const x = i % w.w, y = Math.floor(i / w.w), on = j => this.pondMarks.has(j); ctx.fillStyle = 'rgba(79,143,207,0.42)'; ctx.fillRect(x * T - cx, y * T - cy, T, T); ctx.fillStyle = '#9fd3f0'; const b = Math.max(2, CONFIG.scale); if (!on(i - w.w)) ctx.fillRect(x * T - cx, y * T - cy, T, b); if (!on(i + w.w)) ctx.fillRect(x * T - cx, (y + 1) * T - cy - b, T, b); if (!on(i - 1) || x === 0) ctx.fillRect(x * T - cx, y * T - cy, b, T); if (!on(i + 1)) ctx.fillRect((x + 1) * T - cx - b, y * T - cy, b, T); }   // Build 717: the shape marked so far
    if (this.landMode) for (const c of buyableChunks(w)) {
      const o = chunkOrigin(c.cx, c.cy);
      ctx.fillStyle = 'rgba(246,196,83,0.35)'; ctx.fillRect(o.x * T - cx, o.y * T - cy, CHUNK * T, CHUNK * T);
      ctx.strokeStyle = '#f6c453'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(o.x * T - cx + 1, o.y * T - cy + 1, CHUNK * T - 2, CHUNK * T - 2); ctx.setLineDash([]);
      drawText(ctx, 'CLAIM', o.x * T - cx + CHUNK * T / 2 - textWidth('CLAIM', 2) / 2, o.y * T - cy + CHUNK * T / 2 - 5, '#f6c453', 2);
    }
    for (const f of this.cropArrows) f(); this.cropArrows.length = 0;   // Build 190: ripe-crop arrows over the trees and buildings, never under them
    // seeds ready: the same arrow as a ripe crop, over the rack (and over the bench when bred seeds wait)
    for (const SR of racks) if (!this.ui.openPanel && S.seedRackReady(s, SR.rack)) this.drawArrow(SR.x * T - cx + T / 2, (SR.y + 1) * T - cy - 28 * CONFIG.scale - 14, now);
    if (!this.ui.openPanel) for (const { x, y, bench: b, main } of S.allBenches(s)) if ((!main || s.carrying !== 'bench') && (b.result || b.result2)) this.drawArrow(x * T - cx + T / 2, (y + 1) * T - cy - 28 * CONFIG.scale - 14, now);
    for (const CP of bins) if (!this.ui.openPanel && CP.cp.ready) this.drawArrow(CP.x * T - cx + T / 2, (CP.y + 1) * T - cy - 20 * CONFIG.scale - 14, now);
    // drying progress over the seed rack
    for (const SR of racks) { const shownTray = S.activeTray(s, SR.rack); if (!shownTray || S.seedRackReady(s, SR.rack)) continue; const bx = SR.x * T - cx + 8, by = (SR.y + 1) * T - cy - 28 * CONFIG.scale - 6, bw = T - 16, f = S.trayProgress(s, shownTray); ctx.fillStyle = '#3b2314'; ctx.fillRect(bx - 2, by - 2, bw + 4, 10); ctx.fillStyle = '#f5e6c3'; ctx.fillRect(bx, by, bw, 6); ctx.fillStyle = '#e8a23b'; ctx.fillRect(bx, by, Math.round(bw * Math.max(0, Math.min(1, f))), 6); }
    // progress bar over the tile being worked
    if (!this.coop?.visiting && this.action) this.drawActBar(ctx, this.action, p.x, p.y, cx, cy);   // a co-op guest's own comes from the host (see pushPlayer)
    // cursor: outline the soil tile, or highlight the object under the mouse with a prompt
    if (this.mouse.inside && !this.ui.openPanel) {
      const hit = this.hit, u = CONFIG.scale;
      { const hk = s.carrying === 'thing' ? s.carriedThing?.kind : !s.carrying ? this.hotbarItem()?.kind : null, rad = hk === 'coop' ? CONFIG.hens.radius : hk === 'barn' ? CONFIG.cows.radius : hk === 'stable' ? CONFIG.horses.radius : 0, nn = hk === 'coop' ? 1 : 2;   // Build 545: the run they need, shown while you hold one
        if (rad && !s.market?.at) { ctx.save(); ctx.strokeStyle = 'rgba(255,241,184,0.75)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.strokeRect((this.mouse.tx - rad) * T - cx + 1, (this.mouse.ty - rad) * T - cy + 1, T * (nn + 2 * rad) - 2, T * (nn + 2 * rad) - 2); ctx.setLineDash([]); ctx.fillStyle = 'rgba(255,241,184,0.12)'; ctx.fillRect(this.mouse.tx * T - cx, this.mouse.ty * T - cy, T * nn, T * nn); ctx.restore(); } }
      const CT = this.crateTarget(); if (CT?.ok) this.outlineHit(ctx, CT, cx, cy, now);   // Build 367: it would go on: the truck (or van) outlined, not a red tile
      else if (s.carrying && s.carrying !== 'birds' && !CT) {   // where it would land
        const ok = s.carrying === 'dcrate' ? S.crateSpot(s, this.mouse.tx, this.mouse.ty) : S.canPlaceAt(s, this.mouse.tx, this.mouse.ty);   // Build 367: a crate may stand on the track
        const n2 = s.carrying === 'thing' && s.carriedThing?.kind === 'barn' ? 2 : 1;   // Build 467: a barn shows its four tiles
        ctx.fillStyle = ok ? 'rgba(255,241,184,0.25)' : 'rgba(217,69,61,0.25)'; ctx.fillRect(this.mouse.tx * T - cx, this.mouse.ty * T - cy, T * n2, T * n2);
        ctx.strokeStyle = ok ? 'rgba(255,241,184,0.9)' : 'rgba(217,69,61,0.9)'; ctx.lineWidth = 3; ctx.strokeRect(this.mouse.tx * T - cx + 2, this.mouse.ty * T - cy + 2, T * n2 - 4, T * n2 - 4);
      } else if (hit) this.outlineHit(ctx, hit, cx, cy, now);
      else if (this.treePlan(ctx, s, cx, cy, now)) {}   // Build 765
      else {
        const reach = S.inReach(s, this.mouse.tx, this.mouse.ty);
        const TA = !s.market?.at && S.cropAnchor(s, this.mouse.tx, this.mouse.ty), here = !s.market?.at && tileAt(s.world, this.mouse.tx, this.mouse.ty), mx = TA ? TA.x : this.mouse.tx, my = TA ? TA.y : this.mouse.ty;   // Build 765: a growing tree is outlined whole, from any of its beds
        const n2 = this.hotbarItem()?.kind === 'barn' || TA || here?.crop?.span === 2 ? 2 : 1;   // Build 467: a barn in hand outlines the four tiles it takes
        ctx.strokeStyle = reach ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.4)'; ctx.lineWidth = 3;
        ctx.strokeRect(mx * T - cx + 2, my * T - cy + 2, T * n2 - 4, T * n2 - 4);
        ctx.strokeStyle = 'rgba(59,35,20,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(mx * T - cx + 0.5, my * T - cy + 0.5, T * n2 - 1, T * n2 - 1);
      }
    }
    this.drawStockMark(ctx, s, cx, cy, now);   // Build 734
    this.renderOverlay(ctx, s, cx, cy, now, p, px, py, w);
  }
  // You, pushed into the draw list: the sprite, what rides on the head or hangs from the hand, the action animations.
  // Build 316: the hens, out by day round their coop: each walks to a tile of its room to roam, stands, pecks, and walks
  // on; at night they are all inside. Only for the screen: where each is isn't saved.
  // Build 421: the warehouse's machines: crates riding the rollers (in along the IN door's row, out along the OUT door's), and
  // the crane over the racks, its crate on the hook. Drawn over everything inside: it runs under the roof
  // Build 422: drawn where it is shown, gliding after where it is: a guest is sent the farm every two seconds
  // Build 432: a coop's ground, when you hover it or ask its panel: green, a tile its birds can use; amber, open grass a
  // neighbouring coop has; red, something in the way (a bed, a crop, a machine, a belt, a path). A pen shows all its grass
  // Build 459: a café table at (tx, ty) (its foot), up to `n` people sat behind it facing you: the chair backs, the people
  // (head and shoulders, from the villager's own sprite), then the table's front over their laps; the parasol over it all
  drawCafeSet(ctx, cx, cy, drawables, tx, ty, n, looks, chairs = 'mint', parasol = false) {
    const u = CONFIG.scale, X = Math.round(tx * T - cx), Y = Math.round(ty * T - cy), top = Y - 16 * u;   // the table top's line
    drawables.push({ y: ty - 0.03, draw: () => ctx.drawImage(cafeChairBacks(chairs), X, top - 9 * u, 32 * u, 10 * u) });
    for (let k = 0; k < Math.min(2, n); k++) { const px = X + (k ? 16 : 0) * u; drawables.push({ y: ty - 0.02, draw: () => ctx.drawImage(villagerSprite(looks[k], 'down', 0), 0, 0, 16, 17, px, top - 15 * u, 16 * u, 17 * u) }); }
    drawables.push({ y: ty - 0.01, draw: () => ctx.drawImage(cafeTableFront(), X, Y - 16 * u, 32 * u, 16 * u) });
    if (parasol) drawables.push({ y: ty, draw: () => ctx.drawImage(parasolTop(), X, top - 26 * u, 32 * u, 30 * u) });
  }
  // Build 456: your line: each customer with a patience bar over them, the one at the front with what they want in a bubble
  drawIceLine(ctx, s, cx, cy, now, drawables, place) {
    const L = s.icecream?.line; if (L?.place !== place || !L.list.length) return; const u = CONFIG.scale, show = S.onShow(s, place, S.storeFreezers), col = n => show.find(f => f.name === n)?.colours?.[0] || null;
    L.list.forEach((c, k) => { const p = S.linePos(s, k, MARKET), pat = S.patienceLeft(s, c), f = Math.floor(now / 650 + k) % 5 === 0 ? 1 : 0;
      drawables.push({ y: p.y, draw: () => { const X = Math.round(p.x * T) - cx, Y = Math.round(p.y * T) - cy; footShadow(ctx, X, Y + 3 * u, u); ctx.drawImage(villagerSprite(c.v, 'up', f), X - T / 2, Y - PLAYER_H * u + 3 * u, T, PLAYER_H * u);
        const bw = 12 * u, by = Y - PLAYER_H * u - 2 * u; ctx.fillStyle = '#3b2314'; ctx.fillRect(X - bw / 2 - u, by - u, bw + 2 * u, 3 * u); ctx.fillStyle = pat > 0.5 ? '#6ab04c' : pat > 0.25 ? '#e8a33a' : '#d9453d'; ctx.fillRect(X - bw / 2, by, Math.round(bw * pat), u);
        if (!k) { const im = coneSprite(c.want.map(col)), bx = X + 8 * u, byy = by - 6 * u; ctx.fillStyle = '#fffaf0'; ctx.fillRect(bx, byy, 14 * u, 20 * u); ctx.strokeStyle = '#5a4a36'; ctx.lineWidth = u; ctx.strokeRect(bx, byy, 14 * u, 20 * u); ctx.drawImage(im, bx + u, byy + 2 * u, 12 * u, 16 * u); } } }); });
  }
  // Build 452: the store's people: the servers behind the counter, and while it sells, customers waiting in front of it
  pushStore(ctx, s, cx, cy, now, drawables) {
    const S0 = s.icecream?.store; if (!S0?.open) return; const u = CONFIG.scale, open = M.marketOpen(s), C = STORE.counter;
    const person = (v, x, y, dir, f = 0) => drawables.push({ y, draw: () => { footShadow(ctx, Math.round(x * T) - cx, Math.round(y * T) - cy + 3 * u, u); ctx.drawImage(villagerSprite(v, dir, f), Math.round(x * T - T / 2) - cx, Math.round(y * T) - cy - PLAYER_H * u + 3 * u, T, PLAYER_H * u); } });
    if (open) for (let k = 0; k < (S0.servers || 0); k++) person([11, 7, 10][k], 3.5 + k * 3, C - 0.35, 'down');
    if (s.icecream.ups?.storeSeats) { const sellingNow = open && (S0.servers || S.behindCounter(s)) && S.storeTubs(s), sat = sellingNow ? Math.min(4, 1 + Math.floor(S.storeCustomersPerDay(s, false, S.seasonIndex(s)) / 60)) : 0;   // Build 458 (459: sat behind their tables)
      [STORE.x0 + 1.2, STORE.x1 - 3.2].forEach((tx, ti) => this.drawCafeSet(ctx, cx, cy, drawables, tx, STORE.front - 0.1, Math.max(0, Math.min(2, sat - ti * 2)), ti ? [0, 3] : [1, 5])); }
    this.drawIceLine(ctx, s, cx, cy, now, drawables, 'store');   // Build 456: your line
    const hands = S.storeHands(s, S.behindCounter(s)); if (!open || !hands || !S.storeTubs(s) || !S0.servers) return;
    const rate = S.storeCustomersPerDay(s, !!S.weatherToday(s)?.rain, S.seasonIndex(s), !!S.weatherToday(s)?.heat), n = Math.min(7, 1 + Math.floor(rate / 35));
    for (let k = 0; k < n; k++) { const x = 3.2 + ((k * 3) % 8) * 1.05, y = C + 1.55 + (k % 3) * 0.95, f = Math.floor(now / 700 + k * 1.7) % 4 === 0 ? 1 : 0; person([3, 1, 5, 0, 2, 4, 3][k], x, y, 'up', f); }
  }
  drawCoopGround(ctx, s, cx, cy, now, drawables) {
    const sh = this.coopShow?.until > now ? this.coopShow : this.hit?.kind === 'coop' || this.hit?.kind === 'barn' || this.hit?.kind === 'stable' ? this.hit : null; if (!sh) return;
    // Build 467: a barn's grass too, as a coop's: its four tiles skipped, the grass round all of them
    const w = s.world, x0 = sh.x, y0 = sh.y, kind = tileAt(w, x0, y0)?.obj?.kind, barn = kind === 'barn', stable = kind === 'stable', big = (barn && tileAt(w, x0, y0).obj.big) || stable ? 1 : 0, R = barn ? CONFIG.cows.radius : stable ? CONFIG.horses.radius : CONFIG.hens.radius, F = barn ? S.herdAt(s, x0, y0) : stable ? S.paddockAt(s, x0, y0) : S.flocksOf(s).flock.get(y0 * w.w + x0), mine = new Set((barn ? S.grazeOf(s) : stable ? S.paddockOf(s) : S.roamOf(s)).get(y0 * w.w + x0) || []), bv = barn ? S.barnView(s, x0, y0) : stable ? S.stableView(s, x0, y0) : null, v = barn ? { hens: bv.cows, room: bv.room, need: bv.need, happy: bv.happy } : stable ? { hens: bv.horses, room: bv.room, need: bv.need, happy: bv.happy } : S.coopView(s, x0, y0); let red = 0, amber = 0;   // Build 477: a stable's grass too
    const tile = (x, y, fill, edge) => { const sx = x * T - cx, sy = y * T - cy; ctx.fillStyle = fill; ctx.fillRect(sx + 1, sy + 1, T - 2, T - 2); ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.strokeRect(sx + 2, sy + 2, T - 4, T - 4); };
    if (F?.pen) for (const k of F.tiles) tile(k % w.w, Math.floor(k / w.w), 'rgba(110,200,90,0.28)', 'rgba(70,150,50,0.7)');
    else for (let dy = -R; dy <= R + big; dy++) for (let dx = -R; dx <= R + big; dx++) { if ((!dx && !dy) || (big && dx >= 0 && dx <= 1 && dy >= 0 && dy <= 1)) continue; const x = x0 + dx, y = y0 + dy, k = y * w.w + x;
      if (mine.has(k)) tile(x, y, 'rgba(110,200,90,0.28)', 'rgba(70,150,50,0.7)'); else if (S.roamable(s, x, y)) { tile(x, y, 'rgba(235,180,60,0.25)', 'rgba(200,140,30,0.7)'); amber++; } else { tile(x, y, 'rgba(220,80,60,0.22)', 'rgba(190,60,40,0.6)'); red++; } }
    const words = v.hens ? `${v.room} tiles · ${v.need} needed · room for ${v.happy} of ${v.hens}` : `${v.room} tiles · room for ${Math.floor(v.room / (barn ? CONFIG.cows.room : stable ? CONFIG.horses.room : CONFIG.hens.room))} ${barn ? 'cattle' : stable ? 'horses' : 'birds'}`;
    const key = [red ? 'Red: in the way (beds, crops, machines, belts, paths)' : '', amber ? `Amber: a neighbouring ${barn ? 'barn' : stable ? 'stable' : 'coop'} has it` : '', sh === this.coopShow ? 'Click to hide' : ''].filter(Boolean).join(' · ');   // Build 441: say what the colours mean
    ctx.font = '10px "Press Start 2P", monospace'; const tw = Math.max(ctx.measureText(words).width, key ? ctx.measureText(key).width : 0) + 12, lh = key ? 36 : 20, lx = Math.round((x0 + 0.5 + big / 2) * T - cx - tw / 2), ly = Math.max(6, Math.round((y0 - R) * T - cy - lh - 10));
    drawables.push({ y: 1e9, draw: () => { ctx.font = '10px "Press Start 2P", monospace'; ctx.fillStyle = 'rgba(59,35,20,0.88)'; ctx.fillRect(lx, ly, tw, lh); ctx.fillStyle = v.happy < v.hens ? '#ffb4a0' : '#d8f0c0'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(words, lx + 6, ly + 11); if (key) { ctx.fillStyle = '#e8d8c0'; ctx.fillText(key, lx + 6, ly + 27); } } });   // Build 441: over everything, so nothing in front cuts it off
  }
  pushWhAuto(ctx, s, cx, cy, now, drawables) {
    const A = s.whAuto, w = s.world; if (!w.warehouse || !A) return; const u = CONFIG.scale, size = S.crateSize(s);
    const V = this.whShown || (this.whShown = { x: A.cx, y: A.cy, h: A.hook || 0, at: now, in: null, out: null }), dt = Math.min(0.1, Math.max(0, (now - V.at) / 1000)); V.at = now;
    const near = (v, to, step) => Math.abs(to - v) <= step ? to : v + Math.sign(to - v) * step;
    { const dx = A.cx - V.x, dy = A.cy - V.y, d = Math.hypot(dx, dy), step = 3 * dt; if (d > 6 || d <= step) { V.x = A.cx; V.y = A.cy; } else { V.x += dx / d * step; V.y += dy / d * step; } V.h = near(V.h, A.hook || 0, 1.5 * dt); }
    for (const k of ['in', 'out']) { const r = k === 'in' ? A.rin : A.rout; V[k] = !r ? null : V[k] == null || r.p < V[k] - 0.05 ? r.p : near(V[k], r.p, 1.5 * dt); }
    const lv = c => { const n = S.dcrateCount(c); return n >= S.crateHolds(s, c) ? 2 : n > 0 ? 1 : 0; };
    for (const [r, gx0, dir, gy, k] of [[A.rin, 44, 1, 33, 'in'], [A.rout, 46, -1, 31, 'out']]) { if (!r) continue; const gx = gx0 + dir * V[k], sx = gx * T - cx, sy = gy * T - cy;
      drawables.push({ y: gy + 1, draw: () => { crateAt(ctx, crateSprite(lv(r.c), true, size), sx + u, sy + T - 14 * u, 14 * u, 13 * u); if (r.c.sold) ctx.drawImage(soldTagSprite(), sx + 10 * u, sy + T - 16 * u, 7 * u, 7 * u); } }); }
    if (!S.hasCrane(s)) return;
    const J = A.job, held = J?.c && J.ph >= 2, H = 36, at = (gx, gy, h) => [gx * T - cx, gy * T - cy - h * u];
    const bottom = S.craneUp + ((A.level ?? 1) - S.craneUp) * V.h, crate = held ? whHookCrate(crateColsOf(s, J.c)) : null;
    drawables.push({ y: 35.5, draw: () => drawCrane(ctx, at, { cx: V.x, cy: V.y }, u, H, 45.7, S.craneEast(s) + 0.3, 31.05, 34.2, crate, bottom) });
  }
  pushParkedHorses(ctx, s, cx, cy, drawables, list = s.market?.parked) {   // Build 666: a horse left in the square stands where you got off her, turned your way (703: and on the farm, state.loose)
    const u = CONFIG.scale; for (const p of list || []) { const img = horseSprite(p.h.look || 0, 0, 'mare'), hx = Math.round(p.x * T - cx), hy = Math.round(p.y * T - cy), ox = Math.floor(img.width / 2), oy = img.height - 1, left = s.player.x < p.x;
      drawables.push({ y: p.y, draw: () => { if (left) { ctx.save(); ctx.translate(hx, 0); ctx.scale(-1, 1); ctx.drawImage(img, -ox * u, hy - oy * u, img.width * u, img.height * u); ctx.restore(); } else ctx.drawImage(img, hx - ox * u, hy - oy * u, img.width * u, img.height * u); } }); }
  }
  pushHorses(ctx, s, cx, cy, now, drawables) {   // Build 477: each horse where the clock puts her (horses.js horsePos), as the cows
    const u = CONFIG.scale, tm = this.henMinutes ?? s.minutes; if (!S.horsesOut(s)) return;
    const w = s.world, pad = S.paddockOf(s);
    for (const { x, y, t } of S.stableTiles(s)) t.obj.horses.forEach((h, i) => {
      const p = S.horsePos(s, x, y, i, pad.get(y * w.w + x) || [], tm);
      { const CS = this.horseShown || (this.horseShown = new Map()), key = `${x},${y},${i}`; let r = CS.get(key);   // one just moved in walks out of the door
        if (!r || r.inAt !== h.inAt) { r = h.inAt != null && tm - h.inAt >= 0 && tm - h.inAt < 30 ? { x: x + 1, y: y + 2.1 } : { x: p.x, y: p.y }; r.inAt = h.inAt; r.at = now; CS.set(key, r); }
        { const dt2 = Math.min(0.1, (now - r.at) / 1000), dx = p.x - r.x, dy = p.y - r.y, d = Math.hypot(dx, dy), st = 4 * dt2; r.at = now;
          if (d < 0.3 || d <= st || d > 20) { r.x = p.x; r.y = p.y; } else { r.x += dx / d * st; r.y += dy / d * st; p.x = r.x; p.y = r.y; p.walking = true; p.face = dx > 0 ? 1 : -1; p.vert = Math.abs(dy) > Math.abs(dx) ? (dy > 0 ? 'front' : 'back') : null; p.frame = S.HORSE_WALK_FRAMES[Math.floor(now / 160) % 4]; p.gait = 'trot'; p.gf = Math.floor(now / 75) % 8; p.act = 'walk'; } } }   /* Build 528: end-on when the walk is mostly up or down */
      { const pl = s.player, d = Math.hypot(pl.x - p.x, pl.y - p.y) || 1; if (!p.walking && d < 2.5) p.face = pl.x > p.x ? 1 : -1; }
      const endOn = !h.foal && p.vert ? p.vert : null, swish = !endOn && !h.foal && !p.walking && ((now / 1000 + i * 1.7 + x * 0.3) % 8) < 0.3, gait = p.walking && !h.foal ? p.gait || 'walk' : null, img = horseSprite(h.look || 0, gait ? (p.gf ?? Math.floor(p.prog * 8) % 8) : swish ? 4 : endOn ? 0 : p.frame, endOn && gait ? `${endOn}-${gait}` : endOn || gait || (h.foal ? 'foal' : 'mare')),   /* 806: a stride to a tile */   /* Build 691: a swish of the tail while she stands */ hx = Math.round(p.x * T - cx), hy = Math.round(p.y * T - cy), iw = img.width, ih = img.height, ox = Math.floor(iw / 2), oy = ih - 1, over = !endOn && !h.foal && festive() ? horseBowOverlay() : null, F = this.findAt('horse', x, y, i, now);   // Build 528: end-on walking up or down (625: the Christmas collar; 634: the arrow from the stable's panel)
      drawables.push({ y: p.y, draw: () => { if (F) this.drawFindMark(ctx, hx, hy - oy * u, now); if (p.face < 0) { ctx.save(); ctx.translate(hx, 0); ctx.scale(-1, 1); ctx.drawImage(img, -ox * u, hy - oy * u, iw * u, ih * u); if (over) ctx.drawImage(over, -ox * u, hy - oy * u, iw * u, ih * u); ctx.restore(); } else { ctx.drawImage(img, hx - ox * u, hy - oy * u, iw * u, ih * u); if (over) ctx.drawImage(over, hx - ox * u, hy - oy * u, iw * u, ih * u); } } });
    });
  }
  horseAtMouse() {
    const s = this.state; if (s.market?.at || !S.horsesOut(s) || !this.mouse.inside) return null;
    const wx = (this.mouse.x + this.cam.x) / T, wy = (this.mouse.y + this.cam.y) / T, pad = S.paddockOf(s), tm = this.henMinutes ?? s.minutes; let best = null;
    for (const { x, y, t } of S.stableTiles(s)) t.obj.horses.forEach((h, i) => { const p = S.horsePos(s, x, y, i, pad.get(y * s.world.w + x) || [], tm), d = Math.abs(wx - p.x) + Math.abs(wy - (p.y - 0.5)); if (Math.abs(wx - p.x) < (h.foal ? 0.65 : 1.15) && wy > p.y - (h.foal ? 1.1 : 1.45) && wy < p.y + 0.1 && (!best || d < best.d)) best = { d, x, y, i, h, p, kind: 'horse' }; });   // Build 503: her new size
    return best;
  }
  horseInfo(K) {   // Build 477: her card: what she is, how she is kept, and her genes once grown (what she shows of them by her feed)
    const s = this.state, h = K.h, age = S.horseAge(s, h), word = S.horseWord(s, h), pa = S.parentsOfHorse(h), c = S.condition(s, h), f = S.feedFactor(s, h);
    const genes = h.foal ? [{ head: 'Her genes', text: `Hidden until she is grown: ${Math.max(0, CONFIG.horses.growNights - (h.gn || 0))} fed nights to go.` }] : [{ head: 'Her genes · what she shows', text: S.GENES.map(k => { const n = k === 'speed' ? S.kmh : v => Math.round(v * 100); return `${S.GENE_WORDS[k]} ${n(h.genes?.[k] || 0)} · ${n(S.shownGene(s, h, k))}${k === 'speed' ? ' km/h' : ''}`; }).join('  ') }, { head: 'Feed', text: S.feedWord(s, h) }, { head: 'Condition', text: S.conditionWord(c) }];
    return { title: S.horseName(s, h), sub: `${pa ? pa[0].toUpperCase() + pa.slice(1) + '. ' : ''}${age} ${age === 1 ? 'day' : 'days'} old · ${S.horseKg(h)} kg${h.foal ? '' : ` · ${Math.round(f * 100)}% of herself`}. ${h.foal ? 'A foal: too young to ride.' : 'Click her with empty hands to ride.'}`, parts: genes };
  }
  // Build 634: find an animal from its shed's panel (Cillian: to empty a barn before moving it). The panel sets `findAnimal`
  // to the shed and the index; for nine seconds a bobbing arrow stands over that one
  findAt(kind, x, y, i, now) { const F = this.findAnimal; return !!F && F.until > now && F.kind === kind && F.x === x && F.y === y && F.i === i; }
  drawFindMark(ctx, x, top, now) { const u = CONFIG.scale, ay = top - 5 * u + Math.round(Math.sin(now / 150) * 2) * u; ctx.fillStyle = '#3b2314'; ctx.beginPath(); ctx.moveTo(x - 6 * u, ay - 9 * u); ctx.lineTo(x + 6 * u, ay - 9 * u); ctx.lineTo(x, ay); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#f6c453'; ctx.beginPath(); ctx.moveTo(x - 4 * u, ay - 8 * u); ctx.lineTo(x + 4 * u, ay - 8 * u); ctx.lineTo(x, ay - 2 * u); ctx.closePath(); ctx.fill(); }
  pushCows(ctx, s, cx, cy, now, drawables) {   // Build 360: each cow where the clock puts her (cows.js cowPos), on the hens' clock
    const u = CONFIG.scale, tm = this.henMinutes ?? s.minutes; if (!S.cowsOut(s)) return;
    const w = s.world, graze = S.grazeOf(s);
    for (const { x, y, t } of S.barnTiles(s)) t.obj.herd.forEach((b, i) => {
      const p = S.cowPos(s, x, y, i, graze.get(y * w.w + x) || [], tm);
      { const CS = this.cowShown || (this.cowShown = new Map()), key = `${x},${y},${i}`, big = t.obj.big; let r = CS.get(key);   // Build 467: one just moved in walks out of the barn's door to her grass
        if (!r || r.inAt !== b.inAt) { r = b.inAt != null && tm - b.inAt >= 0 && tm - b.inAt < 30 ? { x: x + (big ? 1 : 0.5), y: y + (big ? 2.1 : 1.1) } : { x: p.x, y: p.y }; r.inAt = b.inAt; r.at = now; CS.set(key, r); }
        { const dt2 = Math.min(0.1, (now - r.at) / 1000), dx = p.x - r.x, dy = p.y - r.y, d = Math.hypot(dx, dy), st = 3 * dt2; r.at = now;   // Build 468: and one whose spot jumped (her grass changed) walks there, as a hen does
          if (d < 0.3 || d <= st || d > 20) { r.x = p.x; r.y = p.y; } else { r.x += dx / d * st; r.y += dy / d * st; p.x = r.x; p.y = r.y; p.walking = true; p.face = dx > 0 ? 1 : -1; p.frame = Math.floor(now / 200) % 2; p.act = 'walk'; } } }
      { const pl = s.player, d = Math.hypot(pl.x - p.x, pl.y - p.y) || 1; if (!p.walking && p.act !== 'lie' && d < 2.5) p.face = pl.x > p.x ? 1 : -1;   // Build 428: a cow near you turns to look at you
        const O = (this.cowOff || (this.cowOff = new Map())), key = `${x},${y},${i}`, o = O.get(key) || { x: 0, y: 0 }, away = S.fx(s, 'garlic') > 0 && d < 3 && p.act !== 'lie', k2 = 0.08;   // Build 431: and a cow keeps away from garlic breath
        const tx = away ? (p.x - pl.x) / d * (3 - d) * 0.5 : 0, ty = away ? (p.y - pl.y) / d * (3 - d) * 0.5 : 0; o.x += (tx - o.x) * k2; o.y += (ty - o.y) * k2; O.set(key, o); if (Math.abs(o.x) + Math.abs(o.y) > 0.02) { p.x += o.x; p.y += o.y; if (away) p.face = pl.x > p.x ? -1 : 1; } }
      const img = cowSprite(b.look || 0, b.calf ? (p.walking ? p.frame : p.frame === 3 ? 3 : 0) : p.frame, b.calf ? 'calf' : S.isBull(b) ? 'bull' : 'cow'), hx = Math.round(p.x * T - cx), hy = Math.round(p.y * T - cy);
      const iw = img.width, ih = img.height, ox = Math.floor(iw / 2), oy = ih - 1, over = !b.calf && p.frame !== 3 && festive() ? cowAntlersOverlay() : null, oh = over ? over.height : 0, F = this.findAt('cow', x, y, i, now);   // Build 625: antlers at Christmas, on a taller sheet   // Build 634: the arrow from the barn's panel
      drawables.push({ y: p.y, draw: () => { if (F) this.drawFindMark(ctx, hx, hy - oy * u, now); if (p.face < 0) { ctx.save(); ctx.translate(hx, 0); ctx.scale(-1, 1); ctx.drawImage(img, -ox * u, hy - oy * u, iw * u, ih * u); if (over) ctx.drawImage(over, -ox * u, hy - (oh - 1) * u, iw * u, oh * u); ctx.restore(); } else { ctx.drawImage(img, hx - ox * u, hy - oy * u, iw * u, ih * u); if (over) ctx.drawImage(over, hx - ox * u, hy - (oh - 1) * u, iw * u, oh * u); } } });
    });
  }
  pushHens(ctx, s, cx, cy, now, drawables) {   // Build 327: each hen where the clock puts her (hens.js henPos); a guest's clock runs on smoothly between copies
    const u = CONFIG.scale, H = this.henClock || (this.henClock = { base: s.minutes, at: now }); if (s.minutes !== H.base) { H.base = s.minutes; H.at = now; }
    const tm = this.henMinutes = H.base + (this.coop?.visiting ? Math.min(6, (now - H.at) / 1000 * S.gameMinutesPerRealSecond()) : 0);
    if (!S.hensOut(s)) return;
    const w = s.world, roam = S.roamOf(s), shown = this.henShown || (this.henShown = new Map()), dtS = Math.min(0.1, (now - (this.henShownAt || now)) / 1000); this.henShownAt = now;
    for (const { x, y, t } of S.coopTiles(s)) t.obj.hens.forEach((hen, i) => {
      if (t.obj.sitting && !hen.chick && !S.isRooster(hen) && i === (t.obj.sitting.silkie && t.obj.hens.some(b => b.gift === 'brood' && !b.chick) ? t.obj.hens.findIndex(b => b.gift === 'brood' && !b.chick) : t.obj.hens.findIndex(b => !b.chick && !S.isRooster(b)))) return;   // Build 413: the sitting hen is in the coop, on her egg (Build 442: a silkie's clutch, the silkie)
      const p = { ...S.henPos(s, x, y, i, roam.get(y * w.w + x) || [], tm) }, Gd = roam.get(y * w.w + x) || [], onG = (px, py) => !Gd.length || S.birdGround(Gd).has(Math.floor(py) * w.w + Math.floor(px));   // Build 466: her ground: nothing pushes her off it, over a fence
      if (hen.chick) { const hs = t.obj.hens, m = hs.findIndex(b => !b.chick && !S.isRooster(b) && (b.look || 0) === (hen.mum?.look ?? -1)), mi = m >= 0 ? m : hs.findIndex(b => !b.chick && !S.isRooster(b));   // Build 414: a chick keeps close behind its mother (a hen of her look, or the first grown hen)
        if (mi >= 0) { const M = S.henPos(s, x, y, mi, roam.get(y * w.w + x) || [], tm), k = hs.slice(0, i).filter(b => b.chick).length, side = M.face > 0 ? -1 : 1; p.x = M.x + side * (0.45 + 0.3 * k); p.y = M.y + 0.15 + 0.12 * (k % 2); if (!onG(p.x, p.y)) { p.x = M.x; p.y = M.y + 0.12; } p.face = M.face; p.walking = M.walking; p.frame = M.walking ? M.frame : 0; p.bob = M.bob; } }
      if (hen.inAt != null && tm - hen.inAt >= 0 && tm - hen.inAt < 30 && shown.get(`${x},${y},${i}in`) !== hen.inAt) { shown.set(`${x},${y},${i}in`, hen.inAt); shown.set(`${x},${y},${i}`, { x: x + 0.5, y: y + 1.05 }); }   // Build 467: a bird just moved in comes out of the coop's door
      { const k = `${x},${y},${i}`, was = shown.get(k), d = was ? Math.hypot(p.x - was.x, p.y - was.y) : 0;   // Build 413: where she was drawn: a spot that jumped (the ground she roams changed) she walks to, not teleports
        if (was && d > 0.4 && d < 20 && !was.done) { const st = Math.min(d, 2.2 * dtS); p.x = was.x + (p.x - was.x) / d * st; p.y = was.y + (p.y - was.y) / d * st; p.walking = true; p.face = p.x > was.x ? 1 : -1; p.frame = Math.floor(now / 160) % 2; p.bob = p.frame; } shown.set(k, { x: p.x, y: p.y }); }
      { const key = `${x},${y},${i}r`, pl = s.player, dx = p.x - pl.x, dy = p.y - pl.y, d = Math.hypot(dx, dy) || 1, it = s.inventory.slots[this.selected], grain = it?.kind === 'crop' && s.species[it.species]?.genome?.family === 'grain', R = shown.get(key) || { x: 0, y: 0 };   // Build 428: grain in your hand brings them to you; walk at them and they scatter (on your screen)
        let tx = 0, ty = 0, flee = false;
        if (grain && d < 3.2 && d > 0.7) { const pull = Math.min(1.4, d - 0.7); tx = -dx / d * pull; ty = -dy / d * pull; }
        else if (!grain && d < 1.1 && this.moving) { const push = (1.1 - d) * 1.3 + 0.2; tx = dx / d * push; ty = dy / d * push; flee = true; }
        else if (S.fx(s, 'garlic') > 0 && d < 2.6) { const push = (2.6 - d) * 0.6 + 0.2; tx = dx / d * push; ty = dy / d * push; }   // Build 431: garlic breath: they keep away
        R.x += (tx - R.x) * Math.min(1, 4 * dtS); R.y += (ty - R.y) * Math.min(1, 4 * dtS); shown.set(key, R);
        if (Math.hypot(R.x, R.y) > 0.05 && !onG(p.x + R.x, p.y + R.y)) { R.x *= 0.5; R.y *= 0.5; } if (Math.hypot(R.x, R.y) > 0.05 && onG(p.x + R.x, p.y + R.y)) { p.x += R.x; p.y += R.y; if (Math.hypot(tx - R.x, ty - R.y) > 0.08) { p.walking = true; p.face = tx - R.x > 0 ? 1 : -1; p.frame = flee && !hen.chick ? (Math.floor(now / 90) % 2 ? 3 : 0) : Math.floor(now / 160) % 2; p.bob = p.frame % 2; } else if (grain) { p.walking = false; p.face = dx < 0 ? 1 : -1; p.frame = Math.floor(now / 400) % 3 === 0 ? 2 : 0; p.act = 'peck'; } } }
      const crowing = S.isRooster(hen) && !p.walking && this.crowUntil > now;
      const fat = !hen.chick && S.birdBand(hen) >= 2, plumpImg = hen.chick ? chickSprite(p.walking ? p.frame % 2 : 0, birdKey(hen)) : S.isRooster(hen) ? roosterSprite(birdKey(hen), p.walking ? p.frame % 2 : crowing ? 3 : 0, fat) : henSprite(birdKey(hen), p.frame, fat), hx = Math.round(p.x * T - cx), hy = Math.round(p.y * T - cy) - p.bob * u;   // Build 332: roosters stand tall (no peck), chicks scurry
      const iw = plumpImg.width, ih = plumpImg.height, ox = Math.floor(iw / 2), oy = ih - 1;
      const dust = p.act === 'dust' && p.frame === 4 && !hen.chick, party = !hen.chick && tipsyOf(s) === 3 && (i + x + Math.floor(now / 21000)) % 3 !== 0, over = party ? henPartyOverlay(fat, S.isRooster(hen), i + y) : !hen.chick && festive() ? henHatOverlay(fat, S.isRooster(hen)) : null, oh = over ? over.height : 0, F = this.findAt('hen', x, y, i, now);   // Build 625: a red hat at Christmas   // Build 627: the hat's sheet is taller than the bird   // Build 634: the arrow from the coop's panel
      drawables.push({ y: p.y, draw: () => { if (F) this.drawFindMark(ctx, hx, hy - oy * u, now); if (p.face < 0) { ctx.save(); ctx.translate(hx, 0); ctx.scale(-1, 1); ctx.drawImage(plumpImg, -ox * u, hy - oy * u, iw * u, ih * u); if (over) ctx.drawImage(over, -ox * u, hy - (oh - 1) * u, iw * u, oh * u); ctx.restore(); } else { ctx.drawImage(plumpImg, hx - ox * u, hy - oy * u, iw * u, ih * u); if (over) ctx.drawImage(over, hx - ox * u, hy - (oh - 1) * u, iw * u, oh * u); }
        if (dust) for (let q = 0; q < 4; q++) { const a = now / 260 + q * 1.7, r0 = 5 + (q % 2) * 2; ctx.fillStyle = `rgba(196,164,112,${0.35 + 0.25 * Math.sin(a * 2)})`; ctx.fillRect(Math.round(hx + Math.cos(a) * r0 * u), Math.round(hy - 2 * u - Math.abs(Math.sin(a)) * 4 * u), 2 * u, 2 * u); }   // Build 428: dust flying as she bathes
        if (crowing) { ctx.fillStyle = '#3b2314'; const bx = hx + (p.face < 0 ? -1 : 1) * 8 * u, by = hy - 13 * u; for (let q = 0; q < 3; q++) ctx.fillRect(Math.round(bx + (p.face < 0 ? -1 : 1) * q * 2 * u), Math.round(by - q * u + (Math.floor(now / 120) % 2) * u), u, u); } } });   // and a call from his open beak
    });
  }
  // Build 431: you, and what you ate showing on you: a sour face shakes you, hiccups make you hop; tears from an onion,
  // a whiff of garlic, frost on your head in a brain freeze
  pushPlayer(ctx, s, cx, cy, now, drawables) { const n0 = drawables.length, r = this.pushPlayer0(ctx, s, cx, cy, now, drawables); this.quirkPlayer(ctx, s, now, drawables, n0, r); return r; }
  quirkPlayer(ctx, s, now, drawables, n0, { p, px, py }) {
    if (this.title || this.hidePlayer || !p) return; const u = CONFIG.scale, f = k => S.fx(s, k) > 0;
    const sx = f('pucker') ? Math.round(Math.sin(now / 25) * u) : 0, sy = this.hicAt && now - this.hicAt < 260 ? -Math.round(Math.sin((now - this.hicAt) / 260 * Math.PI) * 6) * u : 0;   /* 701: a hop, up and down */
    if (sx || sy) for (let i = n0; i < drawables.length; i++) { const d = drawables[i]; if (d.y >= 1e9) continue; const draw = d.draw; d.draw = () => { ctx.save(); ctx.translate(sx, sy); draw(); ctx.restore(); }; }
    const cxp = px + T / 2 + sx, top = py + sy, side = p.dir === 'left' ? -1 : p.dir === 'right' ? 1 : 0;
    if (f('tears')) drawables.push({ y: p.y + 0.001, draw: () => { ctx.fillStyle = '#6fb6f0'; for (const e of [-1, 1]) { const t = ((now / 700) + (e > 0 ? 0.5 : 0)) % 1; ctx.fillRect(Math.round(cxp + e * 3 * u), Math.round(top + 8 * u + t * 9 * u), u, 2 * u); } } });
    if (f('garlic')) drawables.push({ y: p.y + 0.001, draw: () => { for (let q = 0; q < 3; q++) { const ph = ((now / 1300) + q / 3) % 1, a = Math.min(1, (1 - ph) * 1.6), bx = cxp + (side ? side * (4 + q * 3) : (q - 1) * 5) * u, by = top + 11 * u - ph * 13 * u;   /* Build 753: wavy green lines rising off the breath (it was blotches) */
      for (let k = 0; k < 5; k++) { const yy = Math.round(by - k * 2 * u), xx = Math.round(bx + Math.round(Math.sin(ph * 7 + k * 1.2 + q * 2) * 1.4) * u), al = (a * (1 - k / 6)).toFixed(2); ctx.fillStyle = `rgba(52,74,20,${(al * 0.8).toFixed(2)})`; ctx.fillRect(xx + u, yy, u, 2 * u); ctx.fillStyle = `rgba(150,200,60,${al})`; ctx.fillRect(xx, yy, u, 2 * u); } } } });
    if (f('freeze')) drawables.push({ y: p.y + 0.001, draw: () => { ctx.fillStyle = '#d8f2ff'; for (let q = 0; q < 5; q++) if ((Math.floor(now / 120) + q) % 3) ctx.fillRect(Math.round(cxp - 5 * u + q * 2.5 * u), Math.round(top + (q % 2) * 2 * u), u, u); } });
  }
  // the hiccups and the yawns, as they come
  quirkTick(now) {
    const s = this.state, far = !!this.coop?.visiting; if (this.sleeping || this.trip) return;   /* Build 788: a friend's hiccups run on their own screen (they never ran at all); the host shows the word to everyone and starts their job over */
    if (S.fx(s, 'hiccup') > 0 && now >= (this.hicNext || 0)) { const Q0 = CONFIG.food.quirks, fresh = !(this.hicRun > 0); if (fresh) this.hicRun = Q0.hicRun[0] + Math.floor(Math.random() * (Q0.hicRun[1] - Q0.hicRun[0] + 1)); this.hicRun--; this.hicNext = now + (this.hicRun > 0 ? Q0.hicGap * 1000 : (Q0.hicPause[0] + Math.random() * (Q0.hicPause[1] - Q0.hicPause[0])) * 1000); if (this.hicAt) {   /* Build 701 (Cillian: hic hic hic hic): they come in runs, a jump each */ this.hicAt = now; if (far) { this.coop.echo('hic', now + 1500); this.coop.input('hic', { fresh }); if (fresh && this.coop.doing) this.coop.doing.t = 0; } else this.addFloat('hic!', s.player.x, s.player.y - 1.6, '#fff4d6'); this.sound.play('hic');
      // Build 507 (Cillian: a hiccup should actually hiccup you): the feet and hands stop for hicStop seconds, a jolt of hicKick tiles to one side, and whatever you were doing starts over
      const Q = CONFIG.food.quirks; this.hicStop = now + Q.hicStop * 1000; this.hicKick = (Math.random() < 0.5 ? -1 : 1) * Q.hicKick; const a = this.action; if (a && fresh) { a.t = 0; if (a.period) a.nextSound = a.period; } } else this.hicAt = 1; }   /* 701: the job starts over once a run, not every hic */
    if (S.fx(s, 'coma') > 0 && now >= (this.yawnNext || 0)) { this.yawnNext = now + 7000 + Math.random() * 5000; this.addFloat('Yaaawn...', s.player.x, s.player.y - 1.6, '#fff4d6'); }
  }
  // going in at a door: smaller, darker, and cut off at its opening. ctx is saved here and restored by whoever asked
  doorFx(ctx, s, p, cx, cy, fx0) {
    const fxp = Math.round(p.x * T) - cx, fyp = Math.round(p.y * T) - cy + 4 * CONFIG.scale, u1 = CONFIG.scale; ctx.save();
    // Build 150: cut off at the doorway, so you go in through it (not over its stones): the opening, and the ground below
    ctx.beginPath();
    const vd = this.stairs && /^vault/.test(this.stairs.dir);   // Build 203: through the iron door, not the stairs
    const hd = this.stairs && /^hall/.test(this.stairs.dir);   // Build 222: the Exchange's doors
    const cd = this.stairs && /^course/.test(this.stairs.dir);   // Build 618 (Cillian: you vanished behind the stand): through the stand's open way in, and no clip at all inside the concourse
    const td = this.stairs && CR.inConcourse(s) && (/^terrace/.test(this.stairs.dir) ? CR.CONC.up : /^paddock/.test(this.stairs.dir) ? CR.CONC.padDoor : null);   // Build 792: the doorways to the stand and the start: cut to the cellar's door till now, so you vanished
    if (td) { const sx0 = Math.round(td.x * T) - cx; ctx.rect(sx0 - 12 * u1, Math.round(0.3 * T) - cy + 15 * u1, 24 * u1, Math.round(1.9 * T)); ctx.rect(-9999, Math.round(2.2 * T) - cy, 99999, 99999); }
    else if (/^(butcher|fish|store|cave)/.test(this.stairs?.dir || '') || (cd && CR.inConcourse(s)) || CR.inCourse(s)) ctx.rect(-9999, -9999, 99999, 99999);
    else if (cd) { const Cs = MARKET.course, sx0 = Cs.x * T - cx, sy0 = (Cs.y + Cs.h) * T - cy - 80 * u1; ctx.rect(sx0 + 44 * u1, sy0 + 36 * u1, 24 * u1, 44 * u1); ctx.rect(-9999, sy0 + 80 * u1, 99999, 99999); }
    else if (hd && HL.inHall(s)) { const sy0 = (HL.HALL.h - 1) * T - cy; ctx.rect(-9999, -9999, 99999, sy0 + 9999 + 3 * u1); ctx.rect(HL.HALL.door.x * T - cx - 8 * u1, sy0, 16 * u1, T); }
    else if (hd) { const Ex = MARKET.exchange, sx0 = Ex.x * T - cx, sy0 = (Ex.y + Ex.h) * T - cy - 72 * u1; ctx.rect(sx0 + 30 * u1, sy0 + 33 * u1, 16 * u1, 26 * u1); ctx.rect(-9999, sy0 + 59 * u1, 99999, 99999); }
    else if (vd) { const Dv = CZ.inVault(s) ? { x: CZ.VAULT.door.x - 1 } : { x: CZ.CELLAR_VAULT_DOOR.x }, sx0 = Dv.x * T - cx, sy0 = -cy; ctx.rect(sx0 + 7 * u1, sy0 + 11 * u1, 18 * u1, 2 * T); ctx.rect(-9999, sy0 + 2 * T, 99999, 99999); }
    else if (CZ.inCellar(s)) { const Cs = CZ.CELLAR.stairs, sx0 = Cs.x * T - cx, sy0 = Cs.y * T - cy; ctx.rect(sx0 + 3 * u1, sy0 + 4 * u1, 26 * u1, 2 * T); ctx.rect(-9999, sy0 + 2 * T, 99999, 99999); }
    else { const Ce = MARKET.cellar, sx0 = Ce.x * T - cx, sy0 = (Ce.y + Ce.h) * T - cy - 36 * u1; ctx.rect(sx0 + 10 * u1, sy0 + 19 * u1, 12 * u1, 17 * u1); ctx.rect(-9999, sy0 + 36 * u1, 99999, 99999); }
    ctx.clip(); ctx.translate(fxp, fyp); ctx.scale(fx0.scale, fx0.scale); ctx.translate(-fxp, -fyp); ctx.filter = `brightness(${(1 - fx0.dark).toFixed(2)})`;   // Build 143: going in at a door: smaller and darker
  }
  pushPlayer0(ctx, s, cx, cy, now, drawables) {
    // player
    const p = s.player;
    const frame = this.moving ? Math.floor(this.walkT * 7) % 4 : 0;
    const px = Math.round(p.x * T - T / 2) - cx, py = Math.round(p.y * T) - cy - PLAYER_H * CONFIG.scale + 3 * CONFIG.scale;
    if (this.title || this.hidePlayer) return { p, px, py };   // the title screen shows the farm, not the farmer
    { const E = this.emoteOf(null, now); if (E && !EMOTE_BY[E.id]?.body) drawables.push({ y: 1e9, draw: () => this.drawBubble(ctx, E, p.x, p.y, cx, cy, now) }); }   // Build 310: over everything
    if (this.coop?.visiting) { const me = this.coop.selfNow; const fxG = this.playerFx; drawables.push({ y: fxG ? 99 : p.y, draw: () => { if (fxG) this.doorFx(ctx, s, p, cx, cy, fxG); try { me ? this.drawAs(ctx, s, { ...me, emoLocal: true, x: p.x, y: p.y, dir: p.dir, sit: p.sit || null, look: this.coop.look, moving: this.moving, walkT: this.walkT, held: me.act ? me.held : this.hotbarItem() || null }, cx, cy, now) : this.drawFarmer(ctx, { ...p, look: this.coop.look, moving: this.moving, walkT: this.walkT }, cx, cy); } finally { if (fxG) ctx.restore(); } } }); if (me?.act) drawables.push({ y: 1e9 - 1, draw: () => this.drawActBar(ctx, liveAct(me.act), p.x, p.y, cx, cy) }); return { p, px, py }; }   // Build 281: a guest is their own farmer, in their own colours
    const fx0 = this.playerFx;
    drawables.push({ y: fx0 ? 99 : p.y, draw: () => {
      if (fx0) this.doorFx(ctx, s, p, cx, cy, fx0);
      try { this.drawPlayerBody(ctx, s, p, px, py, cx, cy, now, frame, this.emoteOf(null, now)); } finally { if (fx0) ctx.restore(); }
    } });
    return { p, px, py };
  }
  // Build 310: emotes. Yours starts here; a friend's arrives with their pose (an id and a count, so a new one restarts).
  doEmote(id) {
    const D = EMOTE_BY[id], s = this.state, p = s.player; if (!D) return;
    if (D.body && D.id !== 'wave' && (s.carrying || s.forklift?.mounted || s.barrow?.held || p.sit || this.action)) { this.ui.toast('Not while your hands are full'); return; }
    this.emote = { id, at: performance.now(), n: (this.emoteN = (this.emoteN || 0) + 1) };
  }
  // the emote on a farmer now: yours (P null; it ends when its time is up, and sitting, lying or tumbling ends when you move or
  // set to work), or a friend's from what they sent, timed from when it first reached this screen
  emoteOf(P, now) {
    if (!P) { const E = this.emote, D = E && EMOTE_BY[E.id]; if (!E) return null; if (now - E.at > (D.body ? D.ms : CONFIG.emoteMs) || (D.body && D.id !== 'wave' && (this.moving || this.action))) { this.emote = null; return null; } return E; }
    if (!P.emo) return null; const seen = (this.emoSeen ||= {}), k = P.slot ?? 'me'; if (seen[k]?.n !== P.emo.n) seen[k] = { n: P.emo.n, at: now }; return { id: P.emo.id, at: seen[k].at, n: P.emo.n };
  }
  // the bubble over the head: pops up a couple of pixels, fades at the end; kept on the screen
  // Build 322: what a growing plant wants: a weed beside it (tugged and wobbling while someone pulls it); then, for a moment,
  // the weed flung away (Build 331: weeds only, the caterpillars are gone)
  drawNeed(ctx, c, x, y, sx, sy, now) {
    const u = CONFIG.scale, F = this.tendFx;
    if (c.need) {
      const mine = this.action?.type === 'tend' && this.action.x === x && this.action.y === y ? this.action : null, a = mine || (this.coop ? [...this.coop.others(), this.coop.selfNow].map(P => P?.act && liveAct(P.act)).find(q => q?.type === 'tend' && q.x === x && q.y === y) : null),   /* 701: a guest's own pull too */ f = a ? Math.min(1, a.t / (a.dur || 1)) : 0;
      if (c.need === 'weed') { const wob = f ? Math.round(Math.sin(now / 45) * (1 + f)) * u : 0; ctx.drawImage(weedSprite(), sx + u + wob, sy + 8 * u - Math.round(f * 3) * u, 8 * u, 8 * u); }
    }
    if (F && F.x === x && F.y === y) { const k = (now - F.at) / 600; if (k >= 1) { this.tendFx = null; return; }
      ctx.save(); ctx.globalAlpha = 1 - k;
      if (F.need === 'weed') { ctx.translate(sx + 5 * u + k * 10 * u, sy + 9 * u - Math.sin(k * Math.PI) * 10 * u); ctx.rotate(k * 4); ctx.drawImage(weedSprite(), -4 * u, -4 * u, 8 * u, 8 * u); }
      ctx.restore(); }
  }
  // Build 318: what lies dropped on the ground, bobbing a little over its shadow
  pushDrops(ctx, s, cx, cy, now, drawables) {
    const u = CONFIG.scale; (s.drops || []).forEach((d, i) => { const img = itemSprite(d.item, s.species); if (!img) return; const x = Math.round(d.x * T - cx), y = Math.round(d.y * T - cy), b = Math.round(Math.abs(Math.sin(now / 420 + i)) * 2) * u;
      drawables.push({ y: d.y, draw: () => { ctx.fillStyle = 'rgba(30,20,10,0.3)'; ctx.fillRect(x - 4 * u, y - u, 8 * u, 2 * u); ctx.drawImage(img, x - 5 * u, y - 11 * u - b, 10 * u, 10 * u); if (d.item.qty > 1) { ctx.font = `${3 * u}px "Press Start 2P", monospace`; ctx.fillStyle = '#3b2314'; ctx.fillText(String(d.item.qty), x + 3 * u + 1, y - 2 * u - b + 1); ctx.fillStyle = '#fff6d8'; ctx.fillText(String(d.item.qty), x + 3 * u, y - 2 * u - b); } } }); });
  }
  // Build 339: the first sprinkler, generator, picker or planter set down opens its card on how that part of the farm runs itself
  firstHow(kind) {
    const card = { course: 'racing', sprinkler: 'water', generator: 'power', picker: 'picking', planter: 'sowing', coop: 'hens', barn: 'cows', solar: 'solar', battery: 'solar', churn: 'butter', cheesevat: 'cheese', caveopen: 'cheese', station: 'freight', whcrane: 'warehouse', shopopen: 'shop', webstage: 'website', adsopen: 'adverts' }[kind], s = this.state; if (!card || this.guest || this.demo || this.coop?.visiting) return;   // Build 363: and the animals, the sun and butter
    const G = s.guides || (s.guides = {}); if (G['how-' + card]) return; G['how-' + card] = true; setTimeout(() => { if (!this.ui.openPanel && !this.sleeping && !this.trip) this.ui.openHowTo(card, card === 'butter' || card === 'cheese' ? 'hand' : 'machine', true); }, 700);
  }
  // Build 318: Q drops what is in hand in front of you; walking over a drop picks it up
  // Build 393: a stack dragged out of the pockets onto the farm: all of it, in front of you
  outOfBar(hb) { const top = Math.min(...hb.slots.map(r => r.y)); return this.mouse.y < top - 12; }   // Build 393: let go well above the pockets, not just between two
  dropFrom(i, all = true) { this.selected = i; if (this.coop?.visiting) this.coop.input('drop', { all }); else this.dropKey(all); this.ui.renderHotbar?.(); }
  dropKey(all) { const r = S.dropHeld(this.state, this.selected, all); if (r.msg) this.ui.toastRes(r); if (r.ok) { const p = this.state.player; this.addFloat(r.float, p.x, p.y - 1.1, '#ffffff'); this.sound.play('drop'); this.save(); if (this.coop) this.coop.dirty = true; this.ui.renderHotbar?.(); } }
  pickTick() { const n = S.pickDrops(this.state); if (!n) return; const p = this.state.player; this.addFloat(`+${n}`, p.x, p.y - 1.1, '#f6c453'); this.sound.play('pickup'); this.save(); if (this.coop) this.coop.dirty = true; this.ui.renderHotbar?.(); }
  // the bar over what a farmer is working on (Build 318: anyone's, from their pose): over the tile for work on one, over the
  // farmer for filling the can, a drink or a bite
  drawActBar(ctx, a, fx, fy, cx, cy) {
    if (a.type === 'tip') return;   // Build 805: the barrow going over shows how far along it is
    const u = CONFIG.scale, tile = !['fill', 'drink', 'eat', 'sip', 'ale'].includes(a.type) && a.x != null, f = Math.max(0, Math.min(1, a.t / (a.dur || 1)));   /* Build 638: the bottle and the ale over you, not two tiles down. Cillian */
    const bw = tile ? T - 16 : 48, bx = tile ? a.x * T - cx + 8 : Math.round(fx * T) - cx - 24, by = tile ? a.y * T - cy - 10 : Math.round(fy * T) - cy - PLAYER_H * u + 3 * u - 14;
    ctx.fillStyle = '#3b2314'; ctx.fillRect(bx - 2, by - 2, bw + 4, 10); ctx.fillStyle = '#f5e6c3'; ctx.fillRect(bx, by, bw, 6);
    ctx.fillStyle = a.type === 'hoe' ? '#b5834f' : a.type === 'drop' || a.type === 'dry' || a.type === 'compost' || a.type === 'eat' ? '#f6c453' : '#3f8fd6'; ctx.fillRect(bx, by, Math.round(bw * f), 6);
  }
  drawBubble(ctx, E, x, y, cx, cy, now) {
    const u = CONFIG.scale, t = now - E.at, img = emoteBubble(E.id), hop = Math.round(3 * Math.abs(Math.sin(t * Math.PI / 340))), left = CONFIG.emoteMs - t;   // Build 318: it keeps hopping while it shows
    const bx = Math.max(4, Math.min(this.vw - 13 * u - 4, Math.round(x * T) - cx - Math.round(6.5 * u))), by = Math.max(4, Math.round(y * T) - cy - PLAYER_H * u + 3 * u - 14 * u - hop * u);
    ctx.save(); if (left < 300) ctx.globalAlpha = Math.max(0, left / 300); ctx.drawImage(img, bx, by, 13 * u, 13 * u); ctx.restore();
  }
  // sat on the ground hugging the knees, flat on the back with the hat over the face (Build 312: poses of their own), or a
  // tumble: a hop and a roll in quarter turns, landing on the feet with a little squash. Only the drawing moves: where you
  // stand, and what you bump into, never change.
  drawEmoteBody(ctx, p, px, py, cx, cy, now, E) {
    const u = CONFIG.scale, t = now - E.at, feet = py + PLAYER_H * u, gx = Math.round(p.x * T) - cx, gy = Math.round(p.y * T) - cy + 6;
    const shadow = w => footShadow(ctx, gx, feet, u, Math.round(w * 0.6));   // Build 594: the pool, narrower when up in the air
    if (E.id === 'sit') { shadow(22); ctx.drawImage(playerRest('sit', p.dir), px, py, T, PLAYER_H * u); return; }   // Build 312: poses of their own
    if (E.id === 'lie') { footShadow(ctx, gx, gy, u, 22); ctx.drawImage(playerRest('lie', p.dir), gx - 11 * u, feet - 13 * u, PLAYER_H * u, 16 * u); return; }
    // Build 319: the goofy ones. at: the farmer drawn moved (dx, dy) and squashed (sq) from where they stand
    const at = (img, dx = 0, dy = 0, sq = 0) => ctx.drawImage(img, px + dx, py + dy + sq, T, PLAYER_H * u - sq), beat = ms => Math.floor(t / ms);
    if (E.id === 'dance') { const b = beat(240); shadow(18); at(playerSprite(b % 2 ? 'right' : 'left', b % 2 ? 1 : 3, b % 4 >= 2 ? 'carry' : 'idle'), 0, t % 240 < 120 ? -2 * u : 0); return; }
    if (E.id === 'jump') { const k = t % 700, air = k < 560, hh = air ? Math.round(Math.sin(k / 560 * Math.PI) * 10) : 0; shadow(hh > 4 ? 12 : 20); at(playerSprite('down', 0, air ? 'carry' : 'idle'), 0, -hh * u, air ? 0 : 2 * u); return; }
    if (E.id === 'spin') { const k = Math.min(1, t / 1200), a = k * k * (3 - 2 * k) * 12, lift = k > 0.1 && k < 0.9 ? 2 * u : 0; shadow(lift ? 16 : 20); at(playerSprite(['down', 'right', 'up', 'left'][Math.floor(a) % 4], 0, 'idle'), 0, -lift); return; }
    if (E.id === 'flex') { const b = beat(300) % 2; shadow(20); at(playerSprite('down', 0, b ? 'flex2' : 'flex'), 0, -b * u); return; }
    if (E.id === 'clap') { shadow(20); at(playerSprite('down', 0, beat(140) % 2 ? 'clap' : 'clap2')); return; }
    if (E.id === 'chicken') { const b = beat(160); shadow(20); at(playerSprite('down', b % 2 ? 1 : 3, b % 2 ? 'flap' : 'flap2'), (b % 4 < 2 ? -1 : 1) * u, -(b % 2) * u); return; }
    if (E.id === 'facepalm') { const k = t / 1600, on = k > 0.1 && k < 0.85, shake = k > 0.3 && k < 0.6 ? Math.round(Math.sin(t / 70)) * u : 0; shadow(20); at(playerSprite('down', 0, on ? 'facepalm' : 'idle'), shake, 0); return; }   // Build 508: the hand up to the face, a shake of the head
    if (E.id === 'shrug') { const k = t / 1500, up = k > 0.15 && k < 0.75; shadow(20); at(playerSprite('down', 0, up ? 'shrug' : 'idle'), 0, up ? -u : 0); return; }   // Build 508: the shoulders up with the hands
    if (E.id === 'salute') { const k = t / 1400; shadow(20); at(playerSprite('down', 0, k > 0.1 && k < 0.85 ? 'salute' : 'idle')); return; }   // Build 508
    if (E.id === 'fall') { const L = p.dir === 'left', tt = t / 1000; shadow(26); drawFallen(ctx, playerSprite(L ? 'left' : 'right', 0, 'idle'), px + T / 2, feet, u, L, tt, CONFIG.brew.drink.fall.secs); return; }   // Build 830
    if (E.id === 'flop') { const L = p.dir === 'left', s0 = L ? -1 : 1, fall = Math.min(1, t / 260), ang = (t < 1300 ? fall * fall : Math.max(0, 1 - (t - 1300) / 220)) * Math.PI / 2 * s0; shadow(ang ? 26 : 20);
      ctx.save(); ctx.translate(px + T / 2, feet); ctx.rotate(ang); ctx.drawImage(playerSprite(L ? 'left' : 'right', 0, 'idle'), -T / 2, -PLAYER_H * u, T, PLAYER_H * u); ctx.restore();
      if (t > 240 && t < 760) { const k = (t - 240) / 520; ctx.fillStyle = `rgba(225,214,190,${(0.9 * (1 - k)).toFixed(2)})`; for (const [dx, dy] of [[0, 0], [3, -2], [-2, -3]]) ctx.fillRect(px + T / 2 + s0 * (PLAYER_H - 2 + dx + k * 3) * u, feet + (dy - k * 3) * u, 2 * u, 2 * u); }   // a puff of dust where the face lands
      return; }
    const sp = playerSprite('down', 0, 'idle');
    const k = Math.min(1, t / 1000), q = k < 0.8 ? Math.floor(k / 0.2) : 0, hop = k < 0.8 ? Math.round(Math.sin(k / 0.8 * Math.PI) * 7) * u : 0, turn = p.dir === 'left' ? -1 : 1;
    shadow(hop ? 14 : 20);
    if (!q) { const sq = k >= 0.8 ? u : 0; ctx.drawImage(playerSprite(p.dir, 0, 'idle'), px, py + sq - hop, T, PLAYER_H * u - sq); return; }
    ctx.save(); ctx.translate(px + T / 2, py + Math.round(PLAYER_H * u / 2) - hop); ctx.rotate(turn * q * Math.PI / 2); ctx.drawImage(sp, -T / 2, -Math.round(PLAYER_H * u / 2), T, PLAYER_H * u); ctx.restore();
  }
  // which emote the mouse points at on the wheel (none near the middle)
  wheelPick() {
    const u = CONFIG.scale, p = this.state.player, dx = this.mouse.x - (p.x * T - this.cam.x), dy = this.mouse.y - (p.y * T - this.cam.y - 10 * u), d = Math.hypot(dx, dy);
    if (d < 12 * u) return null;
    const ring = WHEEL_RINGS[d < (WHEEL_R[0] + WHEEL_R[1]) / 2 * u ? 0 : 1], n = ring.length, i = Math.round(((Math.atan2(dx, -dy) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2 / n)) % n; return ring[i].id;
  }
  // Build 319: two rings, the faces inside and what the whole body does outside
  drawEmoteWheel(ctx) {
    const u = CONFIG.scale, p = this.state.player, ox = Math.round(p.x * T - this.cam.x), oy = Math.round(p.y * T - this.cam.y - 10 * u), hov = this.wheelPick();
    ctx.fillStyle = 'rgba(20,14,8,0.5)'; ctx.beginPath(); ctx.arc(ox, oy, (WHEEL_R[1] + 11) * u, 0, Math.PI * 2); ctx.fill();
    WHEEL_RINGS.forEach((ring, r) => ring.forEach((D, i) => { const R = WHEEL_R[r] * u, a = i * Math.PI * 2 / ring.length, x = Math.round(ox + Math.sin(a) * R - 6.5 * u), y = Math.round(oy - Math.cos(a) * R - 6.5 * u), on = hov === D.id;
      ctx.fillStyle = on ? '#f6c453' : '#3b2314'; ctx.fillRect(x - u, y - u, 15 * u, 15 * u); ctx.fillStyle = on ? '#fff6d8' : r ? '#e6d2a4' : '#f0dcae'; ctx.fillRect(x, y, 13 * u, 13 * u); ctx.drawImage(emoteIcon(D.id), x + 2 * u, y + 2 * u, 9 * u, 9 * u); }));
    const h = 3, tag = (name, x, y, ax) => { const tw = textWidth(name, h), bx = Math.round(x - tw * ax), by = Math.round(y - 5 * h / 2); ctx.fillStyle = '#3b2314'; ctx.fillRect(bx - 5, by - 5, tw + 10, 5 * h + 10); ctx.fillStyle = '#f6c453'; ctx.fillRect(bx - 5, by + 5 * h + 3, tw + 10, 2); drawText(ctx, name, bx, by, '#f6ecd2', h, null); };
    if (!hov) return tag('POINT AND LET GO', ox, oy + 8 * u, 0.5);   // in the middle, between the rings
    const ring = WHEEL_RINGS.find(R => R.some(D => D.id === hov)), a = ring.findIndex(D => D.id === hov) * Math.PI * 2 / ring.length, sx = Math.sin(a), sy = -Math.cos(a), R = (WHEEL_R[1] + 13) * u;   // Build 312: the name beside the one pointed at, out past the rings
    tag(EMOTE_BY[hov].name.toUpperCase(), ox + sx * R, oy + sy * R, sx > 0.3 ? 0 : sx < -0.3 ? 1 : 0.5);
  }
  // Build 281: a co-op farmer: the shadow and the figure in their look (Build 283: the look tells them apart, no name tag)
  drawFarmer(ctx, P, cx, cy) {
    const u = CONFIG.scale, frame = P.moving ? Math.floor(P.walkT * 7) % 4 : 0, px = Math.round(P.x * T - T / 2) - cx, py = Math.round(P.y * T) - cy - PLAYER_H * u + 3 * u;
    footShadow(ctx, Math.round(P.x * T) - cx, Math.round(P.y * T) - cy + 3 * u, u);
    ctx.drawImage(farmerSprite(P.look || 0, P.dir || 'down', frame), px, py, T, PLAYER_H * u);
  }
  // Build 281/289: the others where you are (the farm, the square, the cellar, the Vault or the Exchange)
  pushOthers(ctx, s, cx, cy, now, drawables) { if (this.title || !this.coop) return; for (const P of this.coop.others()) { if (P.place === 'road') continue;   /* Build 788 (Cillian: a friend's body at the market while they were still walking): one on the road is not here, whatever this screen is fading from or to */ drawables.push({ y: P.y, draw: () => P.act !== undefined ? this.drawAs(ctx, s, P, cx, cy, now) : this.drawFarmer(ctx, P, cx, cy) }); if (P.act) drawables.push({ y: 1e9 - 1, draw: () => this.drawActBar(ctx, P.act, P.x, P.y, cx, cy) }); const E = this.emoteOf(P, now); if (E && !EMOTE_BY[E.id]?.body) drawables.push({ y: 1e9, draw: () => this.drawBubble(ctx, E, P.x, P.y, cx, cy, now) }); } }
  // Build 282/284: any co-op farmer as they are, on any screen: on the forklift, behind the barrow, carrying, holding what is
  // in their hand, at work, with their food signs, in their look. The farmer drawing reads the game's own hands and the
  // farm's, so for this one figure they are made theirs (P is their pose from coop.poses); then everything is put back.
  drawAs(ctx, s, P, cx, cy, now) {
    const keep = { action: this.action, forkAnim: this.forkAnim, jolt: this.jolt, moving: this.moving, selected: this.selected, state: this.state }, look0 = playerLook();
    const F = s.forklift, B = s.barrow, hs = { ...s, inventory: { slots: [P.held || null] }, carrying: P.carrying || null, carriedCrate: P.cc || null, riding: P.ride ? { h: P.ride } : null, carriedThing: P.ct || null, carriedChest: P.ch || null, effects: P.fx || {}, player: P,
      forklift: P.fork ? { ...F, mounted: true } : F?.mounted ? { ...F, mounted: false } : F, barrow: P.bar ? { ...B, held: true } : B?.held ? { ...B, held: false } : B, hcart: s.hcart && !!s.hcart.held !== !!P.crt ? { ...s.hcart, held: !!P.crt } : s.hcart };
    const u = CONFIG.scale, frame = P.moving ? Math.floor((P.walkT || 0) * 7) % 4 : 0, px = Math.round(P.x * T - T / 2) - cx, py = Math.round(P.y * T) - cy - PLAYER_H * u + 3 * u;
    const E = P.emoLocal ? this.emoteOf(null, now) : this.emoteOf(P, now);   // Build 310: their emote, or yours as a guest
    try { setPlayerLook(P.look || 0); this.action = P.act ? { ...liveAct(P.act), slot: 0 } : null; this.forkAnim = null; this.jolt = 0; this.moving = !!P.moving; this.selected = 0; this.state = hs; this.drawPlayerBody(ctx, hs, P, px, py, cx, cy, now, frame, E); }
    finally { Object.assign(this, keep); setPlayerLook(look0); }
  }
  // Build 270: what you last ate, on you: hot (red cheeks, sweat running off), salty (a thought of water), warmed through
  // (steam off the head), a sugar rush (dust at the feet as you go), well fed (a sparkle now and then)
  drawFoodSigns(ctx, s, p, px, py, now, bob) {
    const u = CONFIG.scale, on = k => S.fx(s, k) > 0, dot = (x, y, c, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(px + x * u, py + Math.round(y) * u + bob, w * u, h * u); };
    if (on('hot')) {
      if (p.dir === 'down') { dot(5, 10, '#e8786a'); dot(10, 10, '#e8786a'); } else if (p.dir !== 'up') dot(p.dir === 'left' ? 5 : 10, 10, '#e8786a');
      for (const [x, ph] of [[4, 0], [11, 0.5]]) { const k = (now / 900 + ph) % 1; if (k < 0.7) { dot(x, 7 + k * 6, '#8cc6f0'); dot(x, 8 + k * 6, '#dff3ff'); } }
    }
    { const lv = tipsyOf(s); if (lv) { const c = lv > 2 ? '#e0584e' : '#ea8074', w = lv > 1 ? 2 : 1; if (p.dir === 'down') { dot(6 - w, 10, c, w, 1); dot(10, 10, c, w, 1); if (lv > 2) dot(7, 9, '#e8786a', 2, 1); } else if (p.dir !== 'up') dot(p.dir === 'left' ? 5 : 11 - w, 10, c, w, 1); } }   // Build 819: rosy, redder by level; a red nose at III
    if (on('salty') && !s.carrying) { const y = -8 + Math.round(Math.sin(now / 400)), x = p.dir === 'left' ? 1 : 10; ctx.fillStyle = '#3b2314'; ctx.fillRect(px + x * u, py + y * u + bob, 7 * u, 7 * u); dot(x + 1, y + 1, '#ffffff', 5, 5); dot(x + 3, y + 1, '#3f8fd6'); dot(x + 2, y + 2, '#3f8fd6', 3, 1); dot(x + 2, y + 3, '#3f8fd6', 3, 2); dot(x + 2, y + 3, '#a9d8f7'); dot(x + (p.dir === 'left' ? 5 : 1), y + 7, '#3b2314'); dot(x + (p.dir === 'left' ? 6 : 0), y + 8, '#3b2314'); }
    if (on('warm')) for (let i = 0; i < 3; i++) { const k = (now / 1600 + i / 3) % 1, a = (0.85 * (1 - k * k)).toFixed(2); ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillRect(px + Math.round(6 + i * 1.5 + Math.sin(k * 6 + i * 2) * 1.5) * u, py + Math.round(1 - k * 8) * u + bob, (k < 0.5 ? 2 : 1) * u, (k < 0.5 ? 2 : 1) * u); }
    if (on('sugar') && this.moving) for (let i = 0; i < 2; i++) { const k = (now / 450 + i / 2) % 1, back = p.dir === 'left' ? 11 + k * 3 : p.dir === 'right' ? 4 - k * 3 : 4 + i * 7; ctx.fillStyle = `rgba(214,190,140,${(0.7 * (1 - k)).toFixed(2)})`; ctx.fillRect(px + Math.round(back) * u, py + Math.round(21 - k * 2) * u, (k < 0.5 ? 2 : 1) * u, u); }
    { const e = s.effects?.sour, k = e && on('sour') ? (s.minutes - e.from) / 6 : 1; if (k < 1 && p.dir !== 'up') {   // Build 345: just ate something sour: eyes screwed shut, lips pursed, a shudder of lines by the head
      const E = '#3b2314', side = p.dir === 'left' || p.dir === 'right';
      if (side) dot(p.dir === 'left' ? 5 : 9, 9, E, 2, 1); else { dot(5, 9, E, 2, 1); dot(9, 9, E, 2, 1); dot(7, 11, '#a5604a', 2, 1); }
      if (Math.floor(now / 140) % 2) for (const [x, y] of side ? [[p.dir === 'left' ? 12 : 3, 8], [p.dir === 'left' ? 13 : 2, 10]] : [[3, 8], [12, 8], [2, 10], [13, 10]]) dot(x, y, '#d8c22a', 1, 1); } }
    if (on('fed')) { const c = Math.floor(now / 1700), k = (now % 1700) / 1700; if (k < 0.3) { const x = [2, 13, 3, 12, 8][c % 5], y = [6, 9, 14, 4, 1][c % 5]; dot(x, y, '#fff1b8'); dot(x - 1, y, '#f6c453'); dot(x + 1, y, '#f6c453'); dot(x, y - 1, '#f6c453'); dot(x, y + 1, '#f6c453'); } }
  }
  drawPlayerBody(ctx, s, p, px, py, cx, cy, now, frame, E = null) {
    if (s.riding?.h && !s.forklift?.mounted) frame = 0;   // Build 701 (Cillian: on horseback it read as running on her): the rider sits still, the horse walks
    {
      const bodyE = E && EMOTE_BY[E.id]?.body && E.id !== 'wave' && !s.forklift?.mounted && !s.carrying && !s.barrow?.held && !p.sit ? E : null;   // Build 310: an emote that moves the whole figure
      if (bodyE) { this.drawEmoteBody(ctx, p, px, py, cx, cy, now, bodyE); return; }
      const tilt = this.action?.type === 'tip' ? tipTilt(Math.min(1, this.action.t / this.action.dur)) : 0, stepIn = (p.dir === 'left' ? -1 : 1) * TIP_STEP[tilt] * CONFIG.scale; px += stepIn;   // Build 805: stepping in as the barrow goes over
      if (!p.sit) footShadow(ctx, Math.round(p.x * T) - cx + stepIn, Math.round(p.y * T) - cy + 3 * CONFIG.scale, CONFIG.scale);
      const heldNow = this.action ? this.actionItem() : this.hotbarItem(), act = this.action?.type;
      const sipF = act === 'sip' || act === 'ale' ? this.action.t / this.action.dur : 0;   // Build 153: a sip: lift, tip back and gulp, lower
      const hoeAct = act === 'hoe' || act === 'clear' || act === 'drain' || act === 'wither' || act === 'pull' || act === 'flatten', toolPhase = hoeAct ? Math.floor(this.action.t / (this.action.dur / 3) * 2) % 2 : Math.floor(now / 120) % 2;   // Build 572: the body goes with the tool
      const pose0 = tilt ? (tilt > 1 ? 'tip2' : 'tip1') : s.barrow?.held ? 'push' : s.carrying ? 'carry' : act === 'sip' || act === 'ale' ? (sipF > 0.2 && sipF < 0.82 ? 'drink' : 'hold') : act === 'drink' || act === 'eat' ? 'drink' : act === 'plant' || act === 'tend' ? 'plant' : hoeAct ? `hoe${toolPhase}` : act === 'water' ? `water${toolPhase}` : (!this.action && heldNow && heldNow.kind !== 'tool' ? 'hold' : 'idle');
      const doze = E?.id === 'sleepy' && !s.forklift?.mounted, pose = E?.id === 'wave' && pose0 === 'idle' ? (Math.floor((now - E.at) / 200) % 2 ? 'wave2' : 'wave') : doze && pose0 === 'idle' ? 'doze' : pose0;   // Build 310: a wave, the hand rocking; Build 338: sleepy shuts the eyes
      const spr0 = playerSprite(s.forklift?.mounted ? s.forklift.face || p.dir : p.dir, frame, pose), u0 = CONFIG.scale, sick = S.fx(s, 'queasy') > 0, spr = sick ? queasySprite(spr0) : spr0;   // Build 270: queasy, a green tinge
      if (sick && this.moving) px += Math.round(Math.sin(now / 140)) * u0;   // and a wobble as you walk
      if (s.riding?.h && !s.forklift?.mounted) {   // Build 477: on horseback: the horse under you, you sat up on her
        const h = s.riding.h, endOn = p.dir === 'up' ? 'back' : p.dir === 'down' ? 'front' : null, gait = this.moving ? (s.hcart?.held || s.barrow?.held ? 'trot' : 'gallop') : null, gf = Math.floor(now / (gait === 'trot' ? 75 : 60)) % 8, img = horseSprite(h.look || 0, gait ? gf : 0, endOn && gait ? `${endOn}-${gait}` : endOn || gait || 'mare'), /* 827: a stride of eight up and down too */ hx = px + T / 2, hy = py + PLAYER_H * u0 + 1 * u0, iw = img.width, ih = img.height;   // Build 528: end-on going up or down
        ctx.save(); if (p.dir === 'left') { ctx.translate(Math.round(hx), 0); ctx.scale(-1, 1); ctx.drawImage(img, -(iw / 2) * u0, hy - (ih - 1) * u0, iw * u0, ih * u0); } else ctx.drawImage(img, Math.round(hx - (iw / 2) * u0), hy - (ih - 1) * u0, iw * u0, ih * u0); ctx.restore();   // Build 503: her own size
        this.rideOver = endOn ? () => ctx.drawImage(img, 0, 0, iw, ih - 16, Math.round(hx - (iw / 2) * u0), hy - (ih - 1) * u0, iw * u0, (ih - 16) * u0) : null;   // Build 528: end-on, her head and neck are in front of the rider's lap: drawn again over the farmer
        if (s.hcart?.held) { const tk = cartTack(endOn === 'back' ? 'up' : endOn ? 'down' : 'side'), x0 = Math.round(hx), draw = () => drawFacing(ctx, tk.c, x0 - (p.dir === 'left' ? tk.c.width - tk.ax : tk.ax) * u0, hy - tk.feet * u0, tk.c.width * u0, tk.c.height * u0, p.dir === 'left'), over = this.rideOver; if (endOn === 'front') this.rideOver = () => { over?.(); draw(); }; else draw(); }   // Build 805: the shafts and straps on her
        py -= ((endOn ? 10 : 12) + (gait ? horseBob(gait, gf) : 0)) * u0;   /* 806: up with her */   /* Build 510: the back a row higher (527: a pixel lower in the saddle, Cillian; 528: end-on, on her back) */
      }
      if (s.forklift?.mounted) {   // on the forklift: the truck under you, the crates stacked on the forks, you sat up on it
        const F = s.forklift, left = F.face === 'left', jx = this.jolt ? Math.round(Math.sin(this.jolt * 90) * u0) : 0, fx = px + jx;
        // Build 98: how high the forks are: a crate just lifted comes up off the ground, a load rises to the bed and the forks come back down
        const A = this.forkAnim, ez = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, list = A?.kind === 'load' && !A.flown ? A.crates : F.thing?.kind === 'casks' ? F.thing.bs : F.thing ? [F.thing] : F.crates;   /* 658: casks ride as crates */
        // L: the carriage's height in pixels: 2 when carrying, from the ground when it has just lifted, up to 9 at the truck's bed
        const L = Math.round(!A ? 2 : A.kind === 'lift' ? 2 * ez(A.t / FORK.lift) : 2 + 7 * (A.flown ? 1 - ez((A.t - FORK.rise) / (FORK.load - FORK.rise)) : ez(A.t / FORK.rise)));
        const crate = (i, x, y) => S.isCask(list[i]) ? caskAt(ctx, list[i], x, y - (L - 2) * u0) : list[i] === F.thing && F.thing ? this.drawForkThing(ctx, s, F, x - 1 * u0, y - (L - 2) * u0 - 3 * u0, 11 * u0, 11 * u0) : crateAt(ctx, crateSprite(S.dcrateCount(list[i]) ? 1 : 0, true, S.isBin(list[i]) ? 2 : S.crateSize(s)), x, y - (L - 2) * u0, 9 * u0, 8 * u0);   // Build 225: a machine rides as its icon
        if (F.face === 'down') {   // toward you: the driver behind the mast, the crates on the forks in front
          ctx.drawImage(forkliftSprite('down'), fx, py + 2 * u0, T, 20 * u0); ctx.drawImage(spr, 0, 0, 16, 14, fx, py - 3 * u0, T, 14 * u0); ctx.drawImage(forkliftMastSprite(), fx, py + 2 * u0, T, 20 * u0);
          for (let i = 0; i < list.length; i++) crate(i, fx + 3.5 * u0, py + 13 * u0 - i * 6 * u0); return;
        }
        if (F.face === 'up') {     // away: the crates beyond on the forks, the driver's back, the seat and counterweight nearest
          // Build 99: the mast stands up beyond the driver, rails taller than the stack, the carriage and crates riding on it
          const top = py - 10 * u0 - (list.length - 1) * 6 * u0 - (L - 2) * u0, cb = py - 2 * u0 - (L - 2) * u0;
          if (list.length) { ctx.fillStyle = '#5c6273'; ctx.fillRect(fx + 2 * u0, top - 3 * u0, u0, py + 6 * u0 - top); ctx.fillRect(fx + 13 * u0, top - 3 * u0, u0, py + 6 * u0 - top); ctx.fillRect(fx + 2 * u0, top - 3 * u0, 12 * u0, u0); ctx.fillStyle = '#8b93a6'; ctx.fillRect(fx + 2 * u0, top - 3 * u0, u0, u0); ctx.fillRect(fx + 13 * u0, top - 3 * u0, u0, u0); ctx.fillStyle = '#5c6273'; ctx.fillRect(fx + 3 * u0, cb, 10 * u0, 2 * u0); }
          for (let i = 0; i < list.length; i++) crate(i, fx + 3.5 * u0, py - 10 * u0 - i * 6 * u0);
          ctx.drawImage(spr, 0, 0, 16, 14, fx, py - 3 * u0, T, 14 * u0); ctx.drawImage(forkliftSprite('up'), fx, py + 2 * u0, T, 20 * u0); return;
        }
        // side on (Build 99): the driver on the seat, the mast, then the carriage and forks out in front with the crates on them
        drawFacing(ctx, forkliftSprite(), fx, py + 2 * u0, T, 20 * u0, left);
        ctx.drawImage(spr, 0, 0, 16, 14, fx + (left ? 2 : -2) * u0, py - 2 * u0, T, 14 * u0);
        const fy = py + 19 * u0 - L * u0, mx = fx + (left ? 2 : 12) * u0, tx = fx + (left ? -5 : 12) * u0;
        ctx.fillStyle = '#5c6273'; ctx.fillRect(mx, fy - 7 * u0, 2 * u0, 8 * u0); ctx.fillStyle = '#8b93a6'; ctx.fillRect(mx + (left ? u0 : 0), fy - 7 * u0, u0, 7 * u0);   // the carriage on the mast
        ctx.fillStyle = '#c2c8d6'; ctx.fillRect(tx, fy, 9 * u0, u0); ctx.fillStyle = '#5c6273'; ctx.fillRect(tx, fy + u0, 9 * u0, u0);   // the forks
        for (let i = 0; i < list.length; i++) { if (S.isCask(list[i])) caskAt(ctx, list[i], fx + (left ? -6 : 13) * u0, fy - 8 * u0 - i * 6 * u0); else if (list[i] === F.thing && F.thing) this.drawForkThing(ctx, s, F, fx + (left ? -7 : 12) * u0, fy - 9 * u0, 11 * u0, 11 * u0); else crateAt(ctx, crateSprite(S.dcrateCount(list[i]) ? 1 : 0, true, S.isBin(list[i]) ? 2 : S.crateSize(s)), fx + (left ? -6 : 13) * u0, fy - 8 * u0 - i * 6 * u0, 9 * u0, 8 * u0); } return;   // Build 361: a machine (or a cow) rides side on as its icon, not as a crate
      }
      if ((S.isTired(s) || (doze && (now - E.at) % 1000 > 500)) && !s.carrying && !p.sit) {   // worn out: the head sinks a pixel into the shoulders, and a drop of sweat (Build 338: sleepy, it nods)
        ctx.drawImage(spr, 0, 10, 16, PLAYER_H - 10, px, py + 10 * u0, T, (PLAYER_H - 10) * u0);
        ctx.drawImage(spr, 0, 0, 16, 10, px, py + u0, T, 10 * u0);
        if (S.isTired(s) && Math.floor(now / 1200) % 2 === 0) { const sxx = p.dir === 'left' ? px + 3 * u0 : px + 12 * u0, syy = py + 6 * u0 + (Math.floor(now / 300) % 2) * u0; ctx.fillStyle = '#8cc6f0'; ctx.fillRect(sxx, syy, u0, 2 * u0); ctx.fillStyle = '#dff3ff'; ctx.fillRect(sxx, syy, u0, u0); }
      } else if (p.sit === 'bed') { ctx.drawImage(spr, 0, 0, 16, 16, px, py + 4 * u0, T, 16 * u0); const lg = PLAYER_H - 16, half = Math.ceil(lg / 2); ctx.drawImage(spr, 0, 16, 16, lg, px, py + 20 * u0, T, half * u0); }   // Build 292: on the porch step: sat, the knees up and the legs folded under, no bench to hide them
      else if (p.sit) ctx.drawImage(spr, 0, 0, 16, 16, px, py + 4 * u0, T, 16 * u0);   // Build 142: sat down: lower on the seat, the bench's back hiding the legs
      else ctx.drawImage(spr, px, py, T, PLAYER_H * CONFIG.scale);
      if (this.rideOver) { this.rideOver(); this.rideOver = null; }   // Build 528: the horse's head and neck over the rider, end-on
      const bobPx = playerBob(frame) * CONFIG.scale;   // overlays ride the walk bob
      if (!p.sit) this.drawFoodSigns(ctx, s, p, px, py, now, bobPx);   // Build 270
      if (s.carrying) {   // the object rides above the raised hands
        const bob = bobPx, key = s.carrying;
        const th = s.carriedThing, img = th?.kind === 'lamp' && key === 'thing' ? decoIcon(th) : th?.kind === 'cup' && key === 'thing' ? trophySprite() : th?.kind === 'easel' && key === 'thing' ? easelIcon() : key === 'birds' ? birdCrateSprite(S.carriedBirds(s)) : key === 'thing' ? (th?.kind === 'tub' ? tubSprite((th.fish || []).length, (th.fish || []).map(fishLook)) : th?.kind === 'cask' ? caskIcon(S.caskFull(th) ? th.colours : null, !S.caskFull(th)) : ['mill', 'crock', 'bowl', 'oven', 'cutboard', 'caketable', 'fridge', 'freezer', 'kettle', 'packer', 'mixer', 'proofer', 'tunnel', 'vat', 'chopper', 'stockpot', 'piefill'].includes(th?.kind) ? bakeryLook(S, s, th, 0) : th?.kind === 'coop' ? coopSprite(S.eggsIn(th) ? 1 : 0) : th?.kind === 'feeder' ? feederSprite(S.feedIn(th) ? 2 : 0) : th?.kind === 'fueltank' ? fuelTankSprite(Math.min(4, Math.ceil(S.inTank(th) / S.fuelTank(th) * 4))) : th?.kind === 'sugarworks' ? sugarWorksSprite(S.heldOf(th) > 0 ? 3 : 0, (th.made || 0) > 0 ? 2 : 0) : th?.kind === 'stove' ? stoveSprite(0, th.pot?.length ? S.potColour(s, th) : null, !!th.burnt) : th?.kind === 'dispatch' ? dispatchSprite((th.items || []).slice(0, 4).map(crateLook)) : th?.kind === 'stockboard' ? stockBoardSprite() : th?.kind === 'ksign' ? roadSignSprite('KITCHEN') : th?.kind === 'pusher' ? pusherSprite(0) : th?.kind === 'dryer' ? dryerSprite(0, !!th.out?.length, th.level || 0) : th?.kind === 'seedrack' ? seedRackSprite(0, s.seedRack.level || 0) : th?.kind === 'breedbench' ? benchSprite(th.running ? 2 : th.a || th.b ? 1 : 0) : compostSprite(S.compostLevel(s, th))) : key === 'dcrate' ? crateSprite(S.dcrateCount(s.carriedCrate || {}) ? 1 : 0, true, S.crateSize(s)) : key === 'chest' ? chestSprite(false, true, s.carriedChest?.level || 0) : key === 'bench' ? benchSprite(0) : key === 'compost' ? compostSprite(0) : key === 'seedrack' ? seedRackSprite(S.seedRackReady(s) ? 2 : 0, s.seedRack.level || 0) : rackSprite(key === 'rackHoe' ? 'hoe' : 'can', s.rack[key === 'rackHoe' ? 'hoe' : 'can']);
        const h = img.height * CONFIG.scale, wd = img.width * CONFIG.scale;   // Build 244: a wide thing (the kitchen sign) keeps its width (Build 465: every thing does, so a crate is not squeezed thin)
        if (key === 'dcrate') crateAt(ctx, img, px + (T - 14 * CONFIG.scale) / 2, py - 9 * CONFIG.scale + bob, 14 * CONFIG.scale, 13 * CONFIG.scale);   // Build 513: a crate in your arms is the size it is on the ground
        else ctx.drawImage(img, px - (wd - T) / 2, py - h + 4 * CONFIG.scale + bob, wd, h);
      }
      const held = heldNow;
      if (!this.action && !s.carrying && !s.barrow?.held && held?.kind === 'tool') ctx.drawImage(heldOverlay(held.tool, p.dir), px, py + bobPx, T, PLAYER_H * CONFIG.scale);
      else if (!this.action && !s.carrying && !s.barrow?.held && held && held.kind !== 'tool' && p.dir !== 'up') {   // in the extended hand
        const img = itemSprite(held, s.species, true);
        const sz = held.kind === 'crop' ? Math.max(6, Math.min(12, Math.round(8 * (0.75 + 0.7 * (s.species[held.species]?.genome.size ?? 0.35))))) : 8;   // Build 190: a big crop looks big in the hand, a small one small
        if (img) { const u = CONFIG.scale; if (p.dir === 'down') { ctx.drawImage(img, px + (8 - sz / 2) * u, py + (20 - sz) * u + bobPx, sz * u, sz * u); ctx.fillStyle = '#f1c7a1'; ctx.fillRect(px + 4 * u, py + 17 * u + bobPx, 2 * u, 2 * u); ctx.fillRect(px + 10 * u, py + 17 * u + bobPx, 2 * u, 2 * u); ctx.fillStyle = '#d9a784'; ctx.fillRect(px + 4 * u, py + 18 * u + bobPx, 2 * u, u); ctx.fillRect(px + 10 * u, py + 18 * u + bobPx, 2 * u, u); } else { const hx = p.dir === 'left' ? px + (-sz / 2) * u : px + (16 - sz / 2) * u; ctx.drawImage(img, hx, py + (13 - sz / 2) * u + bobPx, sz * u, sz * u); } }
      }
      if (act === 'sip' || act === 'ale') {   // the bottle, held by the neck (545: or the mug): up from the hand to the mouth, tipped back for the gulps (the head nodding), then down
        const u = CONFIG.scale, im = act === 'ale' ? (heldNow?.kind === 'dish' ? drinkBottleHeld(heldNow) : aleBottleHeld(BAR_ALE)) : bottleHeldSprite(Math.max(0, (heldNow?.sips ?? 1) - (sipF > 0.5 ? 1 : 0))), ease = k => k * k * (3 - 2 * k);
        const k = sipF < 0.2 ? ease(sipF / 0.2) : sipF > 0.82 ? 1 - ease((sipF - 0.82) / 0.18) : 1, gulp = sipF > 0.2 && sipF < 0.82 ? Math.floor((sipF - 0.2) / 0.155) % 2 : 0;
        const hand = [px + 12 * u, py + 11 * u + bobPx], mouth = [px + 8.5 * u, py + 9 * u + bobPx + gulp * u];   // where the neck is
        const bx = hand[0] + (mouth[0] - hand[0]) * k, by = hand[1] + (mouth[1] - hand[1]) * k, ang = -2.5 * k;   // upright in the hand; at the mouth the body tips up and away
        ctx.save(); ctx.translate(Math.round(bx), Math.round(by)); ctx.rotate(ang); if (act === 'ale') ctx.drawImage(im, -4 * u, -u, 8 * u, 8 * u); else ctx.drawImage(im, -2.5 * u, 0, 5 * u, 8 * u); ctx.restore();   // drawn from the neck down
        if (gulp) { ctx.fillStyle = '#8cc6f0'; ctx.fillRect(mouth[0] - u, mouth[1] + 2 * u, u, u); }
      }
      if (act === 'drink' || act === 'eat') {   // sips: little drops / crumbs at the mouth
        const k = Math.floor(now / 140) % 3, u = CONFIG.scale, mx = px + 7 * u, my = py + 9 * u + bobPx;
        ctx.fillStyle = act === 'drink' ? '#8cc6f0' : '#f6c453'; ctx.fillRect(mx + (k - 1) * u, my - k * u, u, u); ctx.fillRect(mx + 2 * u - k * u, my - u + (k % 2) * u, u, u);
        if (act === 'eat') {   // the fruit shrinks bite by bite; the head dips on each bite
          const img = itemSprite(heldNow, s.species), f = this.action.t / this.action.dur, bites = Math.min(3, Math.floor(f * 4)), keep = 1 - bites * 0.28;
          if (img && keep > 0.1) { const sw = Math.max(2, Math.round(img.width * keep)), sx0 = Math.round((img.width - sw) / 2); ctx.drawImage(img, sx0, 0, sw, img.height, px + 8 * u - Math.round(3.5 * u * keep), py + 7 * u + bobPx + (Math.floor(f * 8) % 2) * u, Math.round(7 * u * keep), 7 * u); }
          ctx.fillStyle = '#f1c7a1'; ctx.fillRect(px + 5 * u, py + 11 * u + bobPx, 2 * u, u); ctx.fillRect(px + 10 * u, py + 11 * u + bobPx, 2 * u, u);   // hands under it
          if (bites > 0) { ctx.fillStyle = '#e9d6a8'; ctx.fillRect(px + 7 * u + (bites % 2) * 2 * u, py + 13 * u + bobPx + Math.round(f * 6) * u, u, u); }
        }
      }
      if (act === 'plant') {   // a seed drops from the hand to the bed
        const a = this.action, f = a.t / a.dur, u = CONFIG.scale, hx = px + (p.dir === 'left' ? 2 : 13) * u, hy = py + 17 * u, tx = a.x * T - cx + T / 2, ty = a.y * T - cy + T / 2;
        ctx.fillStyle = '#5e4a2a'; ctx.fillRect(Math.round(hx + (tx - hx) * f), Math.round(hy + (ty - hy) * f - Math.sin(f * Math.PI) * 10), u, u);
        if (f > 0.7) { ctx.fillStyle = 'rgba(94,74,42,0.6)'; ctx.fillRect(tx - 2 * u, ty - u, u, u); ctx.fillRect(tx + u, ty - 2 * u, u, u); }
      }
      { const at = this.action?.type, hoeing = at === 'hoe' || at === 'clear' || at === 'drain' || at === 'wither' || at === 'pull' || at === 'flatten';
        if (hoeing || at === 'water') { const phase = hoeing ? Math.floor(this.action.t / (this.action.dur / 3) * 2) % 2 : Math.floor(now / 120) % 2; ctx.drawImage(toolOverlay(hoeing ? 'hoe' : 'can', p.dir, phase), px, py, T, PLAYER_H * CONFIG.scale); } }
    }
  }
  lampsLit(s) { const h = S.hourOf(s), [a, b] = CONFIG.deco.lit; return h >= a || h < b; }   // Build 791
  // Build 791: the farm's lamps over the night: the pool of light on the ground, then the glass, sharp, unless somebody stands in front of it
  drawLamps(ctx, s, cx, cy, dark) {
    const L0 = S.objTiles(s, 'lamp'); if (!L0.length) return; const u = CONFIG.scale, lit = this.lampsLit(s), k = lit ? Math.min(1, dark / 0.55) : 0, vw = this.vw, vh = this.vh;
    const glow = (gx, gy, r, a) => { if (gx < -r || gy < -r || gx > vw + r || gy > vh + r) return; const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, `rgba(255,214,130,${(a * k).toFixed(3)})`); g.addColorStop(0.5, `rgba(255,200,120,${(a * 0.38 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = g; ctx.fillRect(gx - r, gy - r, 2 * r, 2 * r); };
    if (k > 0) { const folk = [s.player, ...(this.coop?.others() || [])]; for (const { x, y, t } of L0) { const kind = t.obj.lamp; if (kind === 'string') continue; const L = LAMPS[kind], H = LAMP_HEADS[kind], X = x * T - cx, Y = (y + 1) * T - cy - (L.h + 1) * u, gx = X + L.light[0] * u, gy = (y + 1) * T - cy - L.light[1] * u; if (X < -80 * u || X > vw + 80 * u || Y < -80 * u || Y > vh + 80 * u) continue;
      glow(gx, gy + (L.light[1] - 4) * u * 0.6, L.r * u, 0.5); if (!folk.some(p => p && Math.abs(p.x - x - 0.5) < 0.9 && p.y > y + 0.9 && p.y < y + 2.4)) ctx.drawImage(lampSprite(kind, true), H[0], H[1], H[2], H[3], X + H[0] * u, Y + H[1] * u, H[2] * u, H[3] * u); glow(gx, gy, 9 * u, 0.55); } }
    for (const [x0, y0, x1, y1] of strings(L0.filter(q => q.t.obj.lamp === 'string'))) { const A = [x0 * T - cx + 8 * u, (y0 + 1) * T - cy - 28 * u, x1 * T - cx + 8 * u, (y1 + 1) * T - cy - 28 * u]; if (Math.max(A[0], A[2]) < 0 || Math.min(A[0], A[2]) > vw || Math.max(A[1], A[3]) < -40 * u || Math.min(A[1], A[3]) > vh) continue; const q = drawString(ctx, ...A, u, lit); if (k > 0) { for (const [x, y] of q) glow(x, y + u, 13 * u, 0.32); drawString(ctx, ...A, u, true); } }
  }
  // Everything over the scene, farm or market: the light, the weather, the floats, the HUD, the cursor and its prompt.
  renderOverlay(ctx, s, cx, cy, now, p, px, py, w) {
    // night tint (none underground: Build 138)
    const h = S.hourOf(s), indoors = CZ.inCellar(s) || HL.inHall(s) || S.inCave(s) || S.inStore(s) || CR.inConcourse(s);   // Build 435: and the cave (Build 452: and the store; 498: and the concourse)
    const dark = indoors ? 0 : h >= 18 && h < 22 ? (h - 18) / 4 * 0.55 : h >= 22 || h < 4 ? 0.55 : h < 7 ? (7 - h) / 3 * 0.55 : 0;
    const dusk = !indoors && h >= 17.5 && h < 20.5 ? 0.09 * (1 - Math.abs(h - 19) / 1.5) : 0, dawn = !indoors && h >= 5 && h < 8 ? 0.07 * (1 - Math.abs(h - 6.5) / 1.5) : 0;   // a soft rose at dusk, a soft gold at dawn: a glow, not a sandy wash
    if (dusk > 0) { ctx.fillStyle = `rgba(255,120,110,${dusk.toFixed(3)})`; ctx.fillRect(0, 0, this.vw, this.vh); }
    if (dawn > 0) { ctx.fillStyle = `rgba(255,200,120,${dawn.toFixed(3)})`; ctx.fillRect(0, 0, this.vw, this.vh); }
    // a sun glint: now and then on a dry day a soft band of light drifts across the view, as if a cloud had moved off the sun
    if (!indoors && h >= 8 && h < 17.5 && !s.rainToday && !this.sleeping) {
      const g = this.glint || (this.glint = { at: now + 12000 + Math.random() * 30000, t0: null });
      if (g.t0 == null && now >= g.at) g.t0 = now;
      if (g.t0 != null) {
        const f = (now - g.t0) / 9000;
        if (f >= 1) { g.t0 = null; g.at = now + 35000 + Math.random() * 50000; }
        else {
          const a = 0.11 * Math.sin(f * Math.PI), x = -this.vw * 0.6 + f * this.vw * 2.2;
          const lg = ctx.createLinearGradient(x, 0, x + this.vw * 0.9, this.vh * 0.6); lg.addColorStop(0, 'rgba(255,245,200,0)'); lg.addColorStop(0.5, `rgba(255,245,200,${a.toFixed(3)})`); lg.addColorStop(1, 'rgba(255,245,200,0)');
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lg; ctx.fillRect(0, 0, this.vw, this.vh); ctx.restore();
        }
      }
    } else if (this.glint) this.glint.t0 = null;
    if (dark > 0) { ctx.fillStyle = `rgba(20,16,60,${dark.toFixed(3)})`; ctx.fillRect(0, 0, this.vw, this.vh); }
    if (dark > 0.1 && !indoors) { const glow = (gx, gy, r) => { if (gx < -r || gy < -r || gx > this.vw + r || gy > this.vh + r) return; const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, `rgba(255,224,170,${(0.85 * dark).toFixed(3)})`); g.addColorStop(0.45, `rgba(255,214,150,${(0.3 * dark).toFixed(3)})`); g.addColorStop(1, 'rgba(255,214,150,0)');   /* Build 638: brighter, and wider before it fades */ ctx.fillStyle = g; ctx.fillRect(gx - r, gy - r, 2 * r, 2 * r); };   // Build 623: a Christmas tree's glow in the dark
      const u = CONFIG.scale, fr = Math.floor(now / 450), crisp = (tx, ty) => ctx.drawImage(xmasTreeSprite(true, fr), tx, ty, 24 * u, 54 * u);   // Build 665: the tree drawn again over its own glow, so the haze lights the ground and the stalls and the tree's pixels stay sharp (Cillian: the glow blurred it)
      if (s.market?.at) { if (festive()) { const F = MARKET.xmasTree; glow((F.x + 0.75) * T - cx, F.y * T - cy - 24 * u, 72 * u); crisp(F.x * T - cx, F.y * T - cy - 54 * u); } }   // Build 624: the square's tree
      else for (const { x, y, t } of S.machineTiles(s, 'xmastree')) { if (t.obj.off || !S.machinePowered(s, x, y)) continue; glow(x * T - cx + T / 2, y * T - cy - 14 * u, 80 * u); crisp(x * T - cx - 4 * u, y * T - cy + T - 54 * u); } }
    if (!indoors && !s.market?.at) this.drawLamps(ctx, s, cx, cy, dark);   // Build 791
    if (dark > 0.1 && !indoors && !s.market?.at) { const u = CONFIG.scale, H = BUILDINGS.house, hx = H.x * T - cx, hy = (H.y + H.h + 1) * T - cy - 120 * u, k = Math.min(1, dark / 0.55);   /* Build 691: the farmhouse's windows lit at night */
      for (const wx0 of [12, 60]) { const g = ctx.createRadialGradient(hx + (wx0 + 9) * u, hy + 84 * u, 0, hx + (wx0 + 9) * u, hy + 84 * u, 30 * u); g.addColorStop(0, `rgba(255,214,140,${(0.35 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(255,214,140,0)'); ctx.fillStyle = g; ctx.fillRect(hx + (wx0 - 21) * u, hy + 54 * u, 60 * u, 60 * u);
        ctx.fillStyle = `rgba(255,212,128,${(0.85 * k).toFixed(3)})`; for (const [px, py] of [[0, 57], [10, 57], [0, 68], [10, 68]]) ctx.fillRect(hx + (wx0 + px) * u, hy + py * u, 8 * u, 9 * u); ctx.fillStyle = `rgba(255,240,200,${(0.6 * k).toFixed(3)})`; ctx.fillRect(hx + (wx0 + 1) * u, hy + 58 * u, 3 * u, 2 * u); }
      if (S.seasonIndex(s) === 1 && !s.rainToday && (h >= 20.5 || h < 4)) { const W0 = s.world.w, H0 = s.world.h;   /* Build 691: fireflies on a summer night */
        for (let q = 0; q < 36; q++) { const a = (q * 2654435761 >>> 0) % 10007 / 10007, b = (q * 40503 >>> 0) % 9973 / 9973, fx = (a * W0 + Math.sin(now / 2300 + q) * 0.8) * T - cx, fy = (b * H0 + Math.cos(now / 2700 + q * 1.3) * 0.6) * T - cy, lit = Math.sin(now / 650 + q * 2.3); if (lit < 0.2 || fx < -8 || fy < -8 || fx > this.vw + 8 || fy > this.vh + 8) continue;
          const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, 5 * u); g.addColorStop(0, `rgba(220,255,140,${(0.55 * lit).toFixed(3)})`); g.addColorStop(1, 'rgba(220,255,140,0)'); ctx.fillStyle = g; ctx.fillRect(fx - 5 * u, fy - 5 * u, 10 * u, 10 * u); ctx.fillStyle = `rgba(245,255,200,${lit.toFixed(3)})`; ctx.fillRect(Math.round(fx / u) * u, Math.round(fy / u) * u, u, u); } } }
    if (!indoors) { const hum = S.humidityOf(s), wx = S.weatherToday(s);   // wet weather: a cool cast, and glints on the ground after rain
      const mod = (a, m) => ((a % m) + m) % m;
      if (!s.rainToday && !wx?.storm && h >= 6.5 && h < 19.5 && !this.sleeping) {   // Build 124: the title's clouds, as their shadows drifting over the farm on a fair day
        const u = CONFIG.scale, span = (w.w + 24) * T, k = now / 1000, a = h < 8 || h > 18 ? 0.05 : 0.085;
        ctx.fillStyle = `rgba(14,26,22,${a})`;
        for (let i = 0; i < 5; i++) {
          const ox = mod(i * 41 * T + k * 7 * u, span) - 12 * T - cx, oy = ((i * 13 + 5) % Math.max(8, w.h - 6)) * T - cy, sc = 2.2 + (i % 3) * 0.5;
          const rows = new Map();   // one outline per cloud: each row's spans merged, so overlapping puffs don't darken twice
          for (const [dx, dy, r] of [[0, 0, 7], [9, -3, 8], [18, 0, 6], [-8, 1, 5], [26, 2, 4]]) { const rr = Math.round(r * sc); for (let y = -rr; y <= rr; y++) { const ww = Math.floor(Math.sqrt(rr * rr - y * y)), ry = Math.round(oy / u + dy * sc + y), x0 = Math.round(ox / u + dx * sc - ww), x1 = x0 + 2 * ww + 1, sp = rows.get(ry); rows.set(ry, sp ? [Math.min(sp[0], x0), Math.max(sp[1], x1)] : [x0, x1]); } }
          for (const [ry, [x0, x1]] of rows) ctx.fillRect(x0 * u, ry * u, (x1 - x0) * u, u);
        }
      }
      if (wx?.heat && !this.sleeping && h >= 9 && h < 18) { ctx.fillStyle = 'rgba(255,170,70,0.07)'; ctx.fillRect(0, 0, this.vw, this.vh); }
      if (wx?.snow) {   // snow: a pale cast and flakes drifting down, swaying, living in the world like the rain
        ctx.fillStyle = 'rgba(220,232,250,0.12)'; ctx.fillRect(0, 0, this.vw, this.vh);
        const u = CONFIG.scale, H = this.vh + 40, Wd = this.vw + 40;
        for (let i = 0; i < 120; i++) { const sp = 30 + (i % 4) * 9, x = mod((i * 137 + 29) - cx + Math.sin(now / 900 + i) * 10, Wd) - 20, yy = mod((i * 89 + 11) + now * sp / 1000 - cy, H) - 20; ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.9)' : 'rgba(220,235,255,0.8)'; ctx.fillRect(Math.round(x), Math.round(yy), i % 5 ? u : 2 * u, i % 5 ? u : 2 * u); }
      } else if (s.rainToday) {
        if (wx?.storm) {   // a storm: a darker sky, and now and then the lightning
          ctx.fillStyle = 'rgba(30,38,70,0.22)'; ctx.fillRect(0, 0, this.vw, this.vh);
          const L = this.lightning || (this.lightning = { at: now + 8000 + Math.random() * 15000 }); if (now >= L.at) { L.t0 = now; L.at = now + 12000 + Math.random() * 20000; }
          if (L.t0 && now - L.t0 < 260) { ctx.fillStyle = `rgba(235,240,255,${(0.35 * (1 - (now - L.t0) / 260)).toFixed(3)})`; ctx.fillRect(0, 0, this.vw, this.vh); }
        }
        ctx.fillStyle = 'rgba(70,100,150,0.16)'; ctx.fillRect(0, 0, this.vw, this.vh);
        ctx.fillStyle = 'rgba(230,240,255,0.55)'; for (let i = 0; i < 40; i++) { const gx = ((i * 97 + 13) % 101) / 101 * (w.w * T), gy = ((i * 61 + 7) % 103) / 103 * (w.h * T); if ((Math.floor(now / 400) + i) % 3 === 0) ctx.fillRect(Math.round(gx - cx), Math.round(gy - cy), 3, 3); }   // glints on wet ground
        ctx.strokeStyle = 'rgba(205,225,255,0.5)'; ctx.lineWidth = 2; ctx.beginPath();   // the rain itself: thin slanted streaks falling across the screen
        const n = wx?.storm ? 260 : 140, H = this.vh + 40, Wd = this.vw + 80;
        // Build 93: the drops live in the world: the camera's offset is taken off like the ground's, so walking doesn't drag them about
        for (let i = 0; i < n; i++) { const sp = 380 + (i % 5) * 40, x = mod((i * 137 + 29) - cx - now * 0.0072, Wd) - 40, yy = mod((i * 89 + 11) + now * sp / 1000 - cy, H) - 20; ctx.moveTo(x, yy); ctx.lineTo(x - 2, yy + 9); }
        ctx.stroke();
        ctx.fillStyle = 'rgba(220,235,255,0.35)'; for (let i = 0; i < 24; i++) { const t = (now / 500 + i * 0.37) % 1, gx = (((((i * 211 + 5) % 97) / 97 * this.vw - cx) % this.vw) + this.vw) % this.vw, gy = (((((i * 53 + 3) % 89) / 89 * this.vh - cy) % this.vh) + this.vh) % this.vh; if (t < 0.3) { const r = Math.round(t * 10); ctx.fillRect(gx - r, gy, 2 * r + 1, 1); } }   // splashes
      }
      else if (hum > 60) { ctx.fillStyle = `rgba(200,210,230,${((hum - 60) / 40 * 0.1).toFixed(3)})`; ctx.fillRect(0, 0, this.vw, this.vh); } }
    this.tipsyLook(ctx, s, now);
    ctx.font = '11px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    { const u = CONFIG.scale, tnow = performance.now();   /* Build 693: harvest bursts, flying coins */
      if (this.bursts?.length) { this.bursts = this.bursts.filter(b => tnow - b.at < 550); const cols = ['#5fa14a', '#8cc878', '#e0c05a', '#c99a5b'];
        for (const b of this.bursts) { const k = (tnow - b.at) / 550; for (let q = 0; q < 7; q++) { const ang = -Math.PI / 2 + (q - 3) * 0.42, sp = 22 + (q % 3) * 6, X = b.x * T - cx + Math.cos(ang) * sp * k * u, Y = b.y * T - cy + Math.sin(ang) * sp * k * u + 30 * k * k * u; ctx.globalAlpha = 1 - k; ctx.fillStyle = cols[q % 4]; ctx.fillRect(Math.round(X / u) * u, Math.round(Y / u) * u, u, u); } } ctx.globalAlpha = 1; }
      if (this.coins?.length) { const tx2 = 41, ty2 = 44;   // the money panel's coin, drawn by drawHud at pad + 6U, pad + 7U
        this.coins = this.coins.filter(c => tnow - c.at < 700 + c.n * 70 + 50);
        for (const c of this.coins) for (let q = 0; q < c.n; q++) { const k = (tnow - c.at - q * 70) / 700; if (k < 0 || k > 1) { if (k > 1 && k < 1.1) this.moneyBump = tnow; continue; } const x0 = c.x * T - cx, y0 = c.y * T - cy, mx = (x0 + tx2) / 2, my = Math.min(y0, ty2) - 60 * u, e = k * k * (3 - 2 * k), X = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * mx + e * e * tx2, Y = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * my + e * e * ty2, P = Math.round(X / u) * u, Q = Math.round(Y / u) * u;
          ctx.fillStyle = '#8a6a18'; ctx.fillRect(P - u, Q - 2 * u, 3 * u, 4 * u); ctx.fillRect(P - 2 * u, Q - u, 5 * u, 2 * u); ctx.fillStyle = '#f0d470'; ctx.fillRect(P - u, Q - u, 2 * u, 2 * u); ctx.fillStyle = '#fff6c8'; ctx.fillRect(P - u, Q - u, u, u); } } }
    for (const f of this.floats) { const a = f.t < 1.5 ? 1 : 1 - (f.t - 1.5) / 0.7, fx = Math.round(f.x * T - cx), fy = Math.round(f.y * T - cy - 20 - Math.min(f.t, 1.5) * 22); ctx.globalAlpha = Math.max(0, a); ctx.lineWidth = 4; ctx.strokeStyle = '#3b2314'; ctx.lineJoin = 'round'; ctx.strokeText(f.text, fx, fy); ctx.fillStyle = f.color; ctx.fillText(f.text, fx, fy); ctx.globalAlpha = 1; }
    ctx.textAlign = 'left';
    if (this.heldLabel && !this.ui.openPanel) {   // what you just picked up, over your head
      const a = this.heldLabel.t < 1.1 ? 1 : 1 - (this.heldLabel.t - 1.1) / 0.5, txt = this.heldLabel.text; ctx.font = '9px "Press Start 2P", monospace'; const tw = Math.ceil(ctx.measureText(txt).width);
      const lx = Math.round(p.x * T - cx - tw / 2 - 6), ly = py - 26; ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = '#3b2314'; ctx.fillRect(lx - 3, ly - 3, tw + 18, 22); ctx.fillStyle = '#f5e6c3'; ctx.fillRect(lx, ly, tw + 12, 16); ctx.fillStyle = '#3b2314'; ctx.textBaseline = 'top'; ctx.fillText(txt, lx + 6, ly + 4); ctx.globalAlpha = 1;
    }
    if (this.demo) { const msg = 'MODEL FARM: A GUIDE, NOT YOURS. HOVER THINGS. SETTINGS GOES HOME'; const tw = textWidth(msg, 2); ctx.fillStyle = 'rgba(59,35,20,0.85)'; ctx.fillRect(this.vw / 2 - tw / 2 - 10, 6, tw + 20, 22); drawText(ctx, msg, this.vw / 2 - tw / 2, 10, '#f6c453', 2); }
    if (this.pondMode) { const n = this.pondMarks.size, msg = `POND PLAN   ${n} MARKED   ${formatMoney(S.pondDigCost(n))}   ENTER DIGS   ESC STOPS`; const tw = textWidth(msg, 2); ctx.fillStyle = 'rgba(59,35,20,0.85)'; ctx.fillRect((this.vw - tw) / 2 - 12, 110, tw + 24, 26); drawText(ctx, msg, (this.vw - tw) / 2, 118, '#9fd3f0', 2); }   // Build 717
    if (this.landMode) { const way = this.plotWay(), msg = way ? `LAND DEED: THE NEAREST PLOT IS ${way}   ESC = LATER` : `LAND DEED: CLICK A HIGHLIGHTED PLOT TO CLAIM IT   ${s.deeds} LEFT   ESC = LATER`; const tw = textWidth(msg, 2); ctx.fillStyle = 'rgba(59,35,20,0.85)'; ctx.fillRect((this.vw - tw) / 2 - 12, 110, tw + 24, 26); drawText(ctx, msg, (this.vw - tw) / 2, 118, '#f6c453', 2); }
    if (this.stairs) {   // Build 143: the dark between, and the place's name held in it
      const t0 = this.stairs.t - 0.9, D = 1.9, a = t0 < 0 ? 0 : t0 < 0.4 ? t0 / 0.4 : t0 < D - 0.4 ? 1 : Math.max(0, 1 - (t0 - (D - 0.4)) / 0.5);
      if (a > 0) { ctx.fillStyle = `rgba(8,6,14,${a.toFixed(3)})`; ctx.fillRect(0, 0, this.vw, this.vh); }
      const ca = t0 < 0.25 ? 0 : t0 < 0.55 ? (t0 - 0.25) / 0.3 : t0 < D - 0.5 ? 1 : Math.max(0, 1 - (t0 - (D - 0.5)) / 0.3);
      if (ca > 0) { const sc = Math.max(3, Math.round(CONFIG.scale)), dir = this.stairs.dir, [txt, sub = ''] = DOOR_NAMES[dir] || [''];   /* Build 530: words for the racecourse's doors (they said THE MARKET) */
        drawText(ctx, txt, (this.vw - textWidth(txt, sc)) / 2, this.vh / 2 - 6 * sc, `rgba(246,196,83,${ca.toFixed(2)})`, sc, null);
        if (sub) drawText(ctx, sub, (this.vw - textWidth(sub, 2)) / 2, this.vh / 2 + 4 * sc, `rgba(245,230,195,${(ca * 0.8).toFixed(2)})`, 2, null); } }
    if (this.trip) { const t0 = this.trip.t, W = this.trip.walk, a = W ? (t0 < 0.35 ? t0 / 0.35 : t0 >= W - 0.45 ? Math.max(0, 1 - (t0 - (W - 0.45)) / 0.45) : this.inWatch ? 0 : 1) : t0 < 0.35 ? t0 / 0.35 : t0 >= 2.95 ? Math.max(0, 1 - (t0 - 2.95) / 0.45) : 1; ctx.fillStyle = `rgba(8,6,14,${a.toFixed(3)})`; ctx.fillRect(0, 0, this.vw, this.vh); }   // to black, and back from it
    if (this.arrive) {   // the arrival on the farm: out of breath, the deed, and the letterbox bars until the very end
      const A = this.arrive, P = s.player, pxx = P.x * T - cx, pyy = P.y * T - cy - 16 * CONFIG.scale;
      if (A.stage === 'breath' || (A.stage === 'deed' && A.t < 1.2)) for (let i = 0; i < 3; i++) { const k = (A.all * 1.6 + i / 3) % 1; ctx.fillStyle = `rgba(255,255,255,${(0.7 * (1 - k)).toFixed(2)})`; const r = (1 + Math.round(k * 2)) * CONFIG.scale; ctx.fillRect(Math.round(pxx + 4 * CONFIG.scale + k * 8 * CONFIG.scale), Math.round(pyy - k * 6 * CONFIG.scale), r, r); }
      if (A.stage === 'deed') drawDeed(ctx, this.vw, this.vh, Math.min(1, A.t / 0.6) * (A.t > 7.8 ? Math.max(0, 1 - (A.t - 7.8) / 0.6) : 1), P.name);
      const bars = A.stage === 'pan' ? Math.max(0, 1 - Math.max(0, A.t - 5.5) / 1.5) : A.stage === 'join' && A.done != null ? Math.max(0, 1 - (A.t - A.done) / 1.2) : 1, lb = Math.round(this.vh * 0.1 * bars);
      if (lb > 0) { ctx.fillStyle = '#08060e'; ctx.fillRect(0, 0, this.vw, lb); ctx.fillRect(0, this.vh - lb, this.vw, lb); }
    }
    if (this.title || this.cut || this.intro || this.arrive) return;
    this.hudRects = drawHud(ctx, s, this.vw, this.vh, this.selected, { bump: this.moneyBump ? Math.max(0, 1 - (performance.now() - this.moneyBump) / 180) : 0, flash: this.flash || 0, flag: this.flag, money: this.shownMoney ?? s.money, problems: s.market?.at ? null : this.problemList() });
    this.drawPointer(ctx);
    if (this.drag?.moved) { const img = itemSprite(s.inventory.slots[this.drag.from], s.species); if (img) { ctx.globalAlpha = 0.85; ctx.drawImage(img, this.mouse.x - 20, this.mouse.y - 20, 40, 40); ctx.globalAlpha = 1; } }
    if (this.mouse.inside && !this.ui.openPanel) {
      const fxHit = [...(this.hudRects?.map ? [{ ...this.hudRects.map, label: 'Farm map  (M)' }] : [])].find(r => this.mouse.x >= r.x && this.mouse.x < r.x + r.w && this.mouse.y >= r.y && this.mouse.y < r.y + r.h);   // Build 270 (Build 278: and the map button)
      const cs = 3, hit = fxHit ? { label: fxHit.label } : this.hit || (s.carrying ? { label: s.carrying === 'birds' ? `A crate of ${S.carriedBirds(s).length}: click a coop, or the barrow` : s.carrying === 'thing' && s.carriedThing?.kind === 'cask' && tileAt(s.world, this.mouse.tx, this.mouse.ty)?.obj?.kind === 'cshelf' ? (S.caskFull(s.carriedThing) ? 'Set the cask on this shelf' : 'An empty cask: fill it at the copper first') : s.carrying === 'thing' && s.carriedThing?.kind === 'cask' && tileAt(s.world, this.mouse.tx, this.mouse.ty)?.t === 'cave' && S.caveCanShelf(s, this.mouse.tx, this.mouse.ty).ok ? 'Set the cask down here' : s.carrying === 'thing' && s.carriedThing?.kind === 'dryer' && S.canPlaceAt(s, this.mouse.tx, this.mouse.ty) && !tileAt(s.world, this.mouse.tx, this.mouse.ty)?.line ? 'The dryer stands on power line' : s.carrying === 'thing' && s.carriedThing?.kind === 'pusher' && S.canPlaceAt(s, this.mouse.tx, this.mouse.ty) && (!tileAt(s.world, this.mouse.tx, this.mouse.ty)?.line || !S.inBayOf(s, this.mouse.tx, this.mouse.ty)) ? 'It stands on power line in the bay' : this.crateTarget() ? (this.crateTarget().ok ? `Load it onto the ${this.crateTarget().kind}` : `Click to load the ${this.crateTarget().kind}`) : (s.carrying === 'dcrate' ? S.crateSpot(s, this.mouse.tx, this.mouse.ty) : S.canPlaceAt(s, this.mouse.tx, this.mouse.ty)) ? 'Put it down here' : s.carrying === 'dcrate' && tileAt(s.world, this.mouse.tx, this.mouse.ty)?.track && S.underTruck(s, this.mouse.tx, this.mouse.ty) ? 'That is where the truck parks' : tileAt(s.world, this.mouse.tx, this.mouse.ty)?.tilled ? 'Not on a bed: open grass only' : s.carrying === 'dcrate' ? 'Needs open grass or the track, in reach' : 'Needs open grass in reach' } : null);
      if (this.press && this.press.t > 0.08) {   // lift progress ring under the cursor
        ctx.strokeStyle = '#3b2314'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(this.mouse.x, this.mouse.y + 30, 12, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#f6c453'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(this.mouse.x, this.mouse.y + 30, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, this.press.t / CONFIG.player.pickUpSeconds)); ctx.stroke();
      }
      if (this.emoteWheel) this.drawEmoteWheel(ctx);   // Build 310: the wheel, under the cursor
      if (hit && !this.emoteWheel) {   // prompt above the hand cursor
        ctx.font = `9px "Press Start 2P", monospace`; ctx.textAlign = 'left'; const tw = Math.ceil(ctx.measureText(hit.label).width);   // the HUD may leave textAlign at 'right'
        const lx = Math.min(this.vw - tw - 16, Math.max(4, this.mouse.x + 10)), ly = Math.max(4, this.mouse.y - 34);
        ctx.fillStyle = '#3b2314'; ctx.fillRect(lx - 3, ly - 3, tw + 18, 22); ctx.fillStyle = '#f5e6c3'; ctx.fillRect(lx, ly, tw + 12, 16);
        ctx.fillStyle = '#3b2314'; ctx.textBaseline = 'top'; ctx.fillText(hit.label, lx + 6, ly + 4);
      }
      ctx.drawImage(cursorSprite(this.hit || s.carrying ? 'hand' : 'arrow'), this.mouse.x - (this.hit || s.carrying ? 4 * cs : 0), this.mouse.y, 12 * cs, 14 * cs);
    }
  }
  // ---------- the market ----------
  // An hour's walk each way, behind the fade. The sim moves the clock; if the night catches you on the road you wake at home.
  // Build 126: the trip between the farm and the market: a quick fade to black, a short walk along the road while the
  // place changes out of sight, then the destination fades in. Nothing can be clicked meanwhile.
  // Build 260: what has stopped, read again every second or so
  problemList() { const now = performance.now(); if (!this.probs || now - this.probsAt > 1200) { this.probs = S.problems(this.state); this.probsAt = now; } return this.probs; }
  // the arrow to one you picked: over it if you can see it, else at the edge of the screen; gone when you get there
  // Build 819: the tipsy screen, over the world and under every word and panel: soft warm edges from II, at III a faint second
  // sight as well. Nothing flashes or turns; the second picture drifts once round in 16 s and more, the middle stays sharp
  tipsyLook(ctx, s, now) {
    const lv = this.sleeping || !tipsyScreen() ? 0 : tipsyOf(s), K = this.tipsyK || (this.tipsyK = { edge: 0, two: 0, at: now }), e = Math.min(1, Math.max(0, now - K.at) / 900); K.at = now;
    K.edge += ([0, 0, 0.7, 1][lv] - K.edge) * e; K.two += ([0, 0, 0, 0.26][lv] - K.two) * e; if (K.edge < 0.02) { if (lv < 2) K.edge = K.two = 0; return; }   // eased in and out over a second or two
    const cv = ctx.canvas, W = cv.width, H = cv.height, w = Math.ceil(W / 4), h = Math.ceil(H / 4), pad = (n, a, b) => { const c = K[n] || (K[n] = document.createElement('canvas')); if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } return c; };
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (K.two > 0.02) { const c = pad('full', W, H), x = c.getContext('2d'), r = W / this.vw * CONFIG.scale; x.globalCompositeOperation = 'copy'; x.drawImage(cv, 0, 0); ctx.globalAlpha = K.two; ctx.drawImage(c, Math.round(Math.sin(now / 2600) * 3 * r), Math.round(Math.cos(now / 3700) * 1.2 * r)); ctx.globalAlpha = 1; }
    const a = pad('mid', w, h), b = pad('soft', Math.ceil(w / 2), Math.ceil(h / 2)), xa = a.getContext('2d'), xb = b.getContext('2d'); xa.imageSmoothingEnabled = xb.imageSmoothingEnabled = true;   // softened by drawing it small, then large again: every browser can
    xa.globalCompositeOperation = 'copy'; xa.drawImage(cv, 0, 0, w, h); xb.globalCompositeOperation = 'copy'; xb.drawImage(a, 0, 0, b.width, b.height); xb.globalCompositeOperation = 'source-over'; xb.fillStyle = 'rgba(226,132,70,0.18)'; xb.fillRect(0, 0, b.width, b.height);
    xa.drawImage(b, 0, 0, w, h); xa.globalCompositeOperation = 'destination-in'; xa.setTransform(w / 2, 0, 0, h / 2, w / 2, h / 2); const g = xa.createRadialGradient(0, 0, 0.5, 0, 0, 1.2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); xa.fillStyle = g; xa.fillRect(-1, -1, 2, 2); xa.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.globalAlpha = K.edge; ctx.drawImage(a, 0, 0, W, H); ctx.restore();
  }
  // Build 820: the plots you can claim may all be off the screen: then the line says which way the nearest is ('' while one shows)
  plotWay() {
    const p = this.state.player, T = 16 * CONFIG.scale, L = this.cam.x / T, U = this.cam.y / T, R = L + this.vw / T, D = U + this.vh / T, Q = buyableChunks(this.state.world).map(c => chunkOrigin(c.cx, c.cy)); if (!Q.length) return '';
    if (Q.some(o => o.x + CHUNK > L + 1 && o.x < R - 1 && o.y + CHUNK > U + 1 && o.y < D - 1)) return '';
    const [dx, dy] = Q.map(o => [o.x + CHUNK / 2 - p.x, o.y + CHUNK / 2 - p.y]).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0]; return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'TO THE LEFT' : 'TO THE RIGHT') : dy < 0 ? 'FURTHER UP' : 'FURTHER DOWN';
  }
  drawPointer(ctx) {
    const P = this.pointTo, p = this.state.player, u = CONFIG.scale; if (!P) return; if ((Math.hypot(p.x - P.x - 0.5, p.y - P.y - 0.5) < 2 && performance.now() > P.until - 55000) || this.state.market?.at || performance.now() > P.until) { this.pointTo = null; return; }   // Build 468: right beside it, it still shows for five seconds
    const sx = (P.x + 0.5) * T - this.cam.x, sy = (P.y + 0.2) * T - this.cam.y, m = 60, inside = sx > m && sx < this.vw - m && sy > m + 40 && sy < this.vh - m - 60, now = performance.now();
    const arrow = (x, y, a, size) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); for (const [g, c] of [[1.35, '#3b2314'], [1, '#ffd84a']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(size * g, 0); ctx.lineTo(-size * 0.55 * g, -size * 0.75 * g); ctx.lineTo(-size * 0.2 * g, 0); ctx.lineTo(-size * 0.55 * g, size * 0.75 * g); ctx.closePath(); ctx.fill(); } ctx.restore(); };
    if (inside) arrow(sx, sy - 22 * u / 2 - Math.abs(Math.sin(now / 220)) * 5 * u, Math.PI / 2, 6 * u); else { const cx = this.vw / 2, cy = this.vh / 2, a = Math.atan2(sy - cy, sx - cx), k = Math.min((cx - 50) / Math.max(0.01, Math.abs(Math.cos(a))), (cy - 110) / Math.max(0.01, Math.abs(Math.sin(a)))); arrow(cx + Math.cos(a) * (k + Math.sin(now / 200) * 5), cy + Math.sin(a) * (k + Math.sin(now / 200) * 5), a, 8 * u); }
  }
  // Build 254: the sign over a machine that is missing something
  needSign(ctx, cx, by, u) { const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(cx + x * u), Math.round(by + y * u), w * u, h * u); }; R(-4, -11, 9, 10, '#3b2314'); R(-1, -1, 3, 1, '#3b2314'); R(0, 0, 1, 1, '#3b2314'); R(-3, -10, 7, 8, '#ffd84a'); R(-3, -10, 7, 1, '#fff1b0'); R(0, -9, 1, 4, '#a02818'); R(0, -4, 1, 1, '#a02818'); R(-1, -9, 3, 1, '#a02818'); R(-1, -8, 3, 1, '#a02818'); }
  // Build 801: and over one that is switched on with no power: the same sign with a bolt on it
  boltSign(ctx, cx, by, u) { const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(cx + x * u), Math.round(by + y * u), w * u, h * u); }; R(-4, -11, 9, 10, '#3b2314'); R(-1, -1, 3, 1, '#3b2314'); R(0, 0, 1, 1, '#3b2314'); R(-3, -10, 7, 8, '#ffd84a'); R(-3, -10, 7, 1, '#fff1b0'); for (const [x, y, w] of [[1, -9, 1], [0, -8, 2], [-1, -7, 2], [-1, -6, 3], [0, -5, 2], [0, -4, 1], [-1, -3, 1]]) R(x, y, w, 1, '#a02818'); }
  beltPut(x, y) {
    const s = this.state, r = S.putOnBelt(s, this.selected, x, y); if (r.msg) this.ui.toastRes(r);
    if (r.ok) { this.addFloat(r.float, x + 0.5, y, '#f6c453'); this.sound.play('rackPlace'); this.save(); }
    return true;
  }
  rightClick() {
    if (this.coop?.visiting) return this.coop.input('right');
    const s = this.state, h = this.hit; if (h?.kind !== 'machine' || !S.inReach(s, h.x, h.y)) return;
    const r = S.takeHeld(s, h.x, h.y); if (r.msg) this.ui.toastRes(r); if (r.float) { this.addFloat(r.float, h.x + 0.5, h.y - 0.2, '#f6c453'); this.sound.play('scoop'); this.save(); }
  }
  travelTo(dest) {
    if (this.travelling || this.sleeping) return;
    const s = this.state, chk = M.depart(s, dest); if (!chk.ok) { this.ui.toastRes(chk); return; }
    { const pace = S.roadPace(s); if (pace < 0.999) this.ui.toast(`A heavy load: the road takes ${Math.round(CONFIG.market.travelMinutes / pace)} minutes, not ${CONFIG.market.travelMinutes}`); }   // Build 751
    if (this.coop?.together) return this.coop.walk(dest);   // Build 289: in co-op the hour's walk is walked: the clock is everyone's
    this.travelling = true; this.ui.hideHover(); this.ui.closePanel(); this.action = null; this.press = null; s.player.sit = null;
    this.trip = { t: 0, dest, moved: false };
  }
  updateTrip(dt) {
    const T0 = this.trip, s = this.state; T0.t += Math.max(dt, this.realDt || 0);
    if (T0.walk && T0.at) T0.t = Math.max(T0.t, (performance.now() - T0.at) / 1000);   // Build 340: the walk keeps the clock on the wall, so a hidden tab doesn't hold it up
    if (T0.walk) {   // Build 289: co-op: the walk takes the hour as it passes; a guest's arrival is the host's to make, so the dark holds for it
      const W = T0.walk; if (T0.remote && !T0.landed && T0.t > W - 0.45) T0.t = W - 0.45;
      if (!T0.moved && T0.t >= W - 0.45) { T0.moved = true; if (!T0.remote) this.coop.arriveHost(T0.dest); }
      if (T0.t >= W) { this.trip = null; this.travelling = false; this.spectate = null; this.ui.toast(T0.dest === 'farm' ? (s.barrow?.at === 'market' ? 'Home. The barrow is still at the market.' : 'Home.') : M.marketOpen(s) ? 'The market. Click your stall to price things and put them out.' : 'The square is shut for the day (shoppers come 8 to 7). The Root Cellar, on the right, never shuts.'); }
      return;
    }
    if (T0.moved && T0.t > 2.95 && (T0.settle || 0) < 3 && (T0.hold = (T0.hold || 0) + (this.realDt || dt)) < 4) T0.t = 2.95;   // Build 187: stay dark until the place has drawn three smooth frames (at most 4 s), so it never fades in half made
    if (!T0.moved && T0.t >= 1.6) { T0.moved = true; T0.r = S.travel(s, T0.dest); this.save(); }
    if (T0.t >= 3.4) {
      const r = T0.r, dest = T0.dest; this.trip = null; this.travelling = false;
      for (const e of r?.events || []) if (e.type === 'sleep') this.ui.openMorning(e.report);
      if (r?.ok && dest === 'market') this.ui.toast(M.marketOpen(s) ? 'The market. Click your stall to price things and put them out.' : 'The square is shut for the day (shoppers come 8 to 7). The Root Cellar, on the right, never shuts.');
      if (r?.ok && dest === 'farm') this.ui.toast(s.barrow?.at === 'market' ? 'Home. The barrow is still at the market.' : 'Home.');
    }
  }

  // Build 289: the co-op walk to or from the market: the road for the whole hour (the grocer's van goes by, birds lift off),
  // with what you can do on the way along the bottom: the map, the plan, the settings, and a look at the farm
  myBarrowLook() { const B = this.state.barrow, mine = this.coop?.visiting ? !!B && B.by === this.coop.slot : !!B?.held; return mine ? { full: B.slots.slots.some(Boolean) } : null; }   // Build 331: pushed along the road
  myCartLook() { const H = this.state.hcart; return H && (this.coop?.visiting ? H.by === this.coop.slot : H.held) ? { level: S.hcartLevel(H) } : null; }   // Build 805
  // Build 830: your falls on this walk, laid out the first time it is asked (a guest's come from the host)
  roadLook(d) { const T0 = this.trip, s = this.state; if (!T0.falls) T0.falls = s.riding?.h || this.myBarrowLook() ? [] : roadFalls(tipsyOf(s), d); const N = roadNow(T0.falls, T0.t - 0.35); return { lt: N.walked, down: N.down }; }
  walkLook(lt, d, home) { const wx = S.weatherToday(this.state); return { key: 'walk', d, lt, home, barrow: this.myBarrowLook(), cart: this.myCartLook(), rain: !!this.state.rainToday || !!wx?.storm, storm: !!wx?.storm, snow: !!wx?.snow, winter: S.seasonIndex(this.state) === 3, hour: S.hourOf(this.state), season: S.lookSeason(S.seasonLook(this.state)), heat: !!wx?.heat, frost: !!wx?.frost, blizzard: wx?.closed === 'blizzard', long: true, horse: this.state.riding?.h ? { look: this.state.riding.h.look || 0 } : null }; }   /* Build 694: on horseback on the road too */
  // Build 690: the day's wind, 0 still to 1 a gale: a storm blows hard; otherwise each day has its own breeze (rain adds to it),
  // swelling and easing in slow gusts
  wind(now) { const s = this.state, wx = S.weatherToday(s), d = S.dayOf(s), h = ((d * 2654435761) >>> 0) % 100, base = wx?.storm ? 0.95 : 0.12 + h / 100 * 0.42 + (s.rainToday ? 0.15 : 0); return Math.max(0, Math.min(1, base * (0.78 + 0.22 * Math.sin(now / 1900) + 0.08 * Math.sin(now / 530)))); }
  drawWalk(now) {
    const T0 = this.trip, ctx = this.ctx, me = this.roadLook(T0.walk - 0.8), k = (me.lt + 0.35) / (T0.walk || 1), home = T0.dest === 'farm';
    // Build 338: friends on the road too: one going your way walks beside you, ahead or behind by how far apart you set off; one
    // coming the other way meets you and passes when your two walks add up to the whole road
    const at = performance.now(), pals = this.roadPals || (this.roadPals = new Map()), kOf = P => { let M = pals.get(P.slot); if (!M || at - M.at > 1500) pals.set(P.slot, M = {}); return roadK(M, P.road, at); }, still = (P, dx) => { const M = pals.get(P.slot); return M.dx = Math.abs(dx - (M.dx ?? 1e9)) < 0.8 ? M.dx : dx; };   /* 821: side by side, they keep their place to the pixel */
    const others = (this.coop?.others() || []).filter(P => P.road).map(P => ({ look: P.look, down: P.road.down ?? null, ride: P.ride ? (P.ride.look || 0) : null, home: P.road.home, barrow: P.bar ? { full: !!this.state.barrow?.slots?.slots.some(Boolean) } : null, cart: P.crt && this.state.hcart ? { level: S.hcartLevel(this.state.hcart) } : null, dx: P.road.home === home ? still(P, (kOf(P) - k) * 900) : (1 - k - kOf(P)) * 1400 })).filter(o => Math.abs(o.dx) < 400);
    drawIntro(ctx, this.vw, this.vh, 0, this.state.player.name, { ...this.walkLook(me.lt, T0.walk - 0.8, home), down: me.down, others }, this.coop?.visiting ? this.coop.look : null);
    const left = Math.max(0, Math.ceil(T0.walk - T0.t)), canWatch = this.coop?.watchList().length, txt = `${left}s to ${T0.dest === 'farm' ? 'the farm' : 'the market'} · M map · P plan${canWatch ? ' · Tab: look at the farm' : ''}`;
    const sc = 2, tw = textWidth(txt, sc), x = Math.round((this.vw - tw) / 2), y = this.vh - 7 * sc - 18; ctx.fillStyle = 'rgba(28,20,14,0.72)'; ctx.fillRect(x - 8, y - 6, tw + 16, 5 * sc + 12); drawText(ctx, txt, x, y, '#f5e6c3', sc, null);
  }
  // a look at the farm while you walk: the farm drawn round whoever you watch, you not in it, then back as it was
  renderWatch(now) {
    const s = this.state, P = this.coop.watchTarget(this.spectate); if (!P) { this.spectate = null; return this.drawWalk(now); }
    const mk = M.ensureMarket(s), at0 = mk.at, room0 = mk.room, p0 = s.player, cam0 = { x: this.cam.x, y: this.cam.y }, hide0 = this.hidePlayer;
    mk.at = false; mk.room = 'square'; s.player = { x: P.x, y: P.y, dir: P.dir || 'down', name: P.name }; this.followCam(s); this.hidePlayer = true; this.inWatch = true;
    try { this.render(now); } finally { mk.at = at0; mk.room = room0; s.player = p0; this.cam.x = cam0.x; this.cam.y = cam0.y; this.hidePlayer = hide0; this.inWatch = false; }
    const ctx = this.ctx, txt = `Watching ${P.name || 'a friend'} on the farm · Tab: next · ${Math.max(0, Math.ceil(this.trip.walk - this.trip.t))}s on the road`, sc = 2, tw = textWidth(txt, sc), x = Math.round((this.vw - tw) / 2), y = 84;
    ctx.fillStyle = 'rgba(28,20,14,0.78)'; ctx.fillRect(x - 8, y - 6, tw + 16, 5 * sc + 12); drawText(ctx, txt, x, y, '#f5e6c3', sc, null);
  }
  // Build 138: the Root Cellar: stone walls and lanterns, a plank floor and a red rug, the stairs up in the back wall,
  // the cashier's bar, the harvest wheel on the wall over its betting rail, the basket table and the seed race with
  // their dealers, a few regulars, barrels; then the lantern light and a dark edge.
  // Build 435: the cheese cave. Rock all round, a stone floor, the lit rock face along the back; timber props at each
  // opening; the steps up in the back wall; oak shelves with their wheels; lanterns, their light, dark at the edges
  // Build 439: a countdown over something being built (days, as Clash of Clans does): the time left to the morning it is done,
  // and a bar filling. `since` is when it started (an older save has none: worked out from how long it takes)
  buildTimer(ctx, cxp, by, since, readyDay, days) {
    const s = this.state, end = (readyDay - 1) * 1440 + CONFIG.time.wakeHour * 60, start = since ?? end - days * 1440, left = Math.max(0, end - s.minutes), frac = Math.max(0, Math.min(1, (s.minutes - start) / Math.max(1, end - start))), u = CONFIG.scale;
    const words = left <= 0 ? 'Done at dawn' : left >= 1440 ? `${Math.floor(left / 1440)}d ${Math.floor(left % 1440 / 60)}h` : left >= 60 ? `${Math.floor(left / 60)}h ${Math.floor(left % 60)}m` : `${Math.ceil(left)}m`;
    ctx.save(); ctx.font = '8px "Press Start 2P", monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(words).width, w = Math.round(tw + 26), h = 22, x = Math.round(cxp - w / 2), y = Math.round(by - h);
    ctx.fillStyle = '#3b2314'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4); ctx.fillStyle = '#f4e8c8'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#7a4a26'; for (const [a, b2, c] of [[0, 0, 7], [1, 1, 5], [2, 2, 3], [3, 3, 1], [2, 4, 3], [1, 5, 5], [0, 6, 7]]) ctx.fillRect(x + 5 + a, y + 3 + b2, c, 1); ctx.fillStyle = '#e0b24a'; ctx.fillRect(x + 7, y + 8, 3, 1); ctx.fillRect(x + 8, y + 5, 1, 1);   // an hourglass
    ctx.fillStyle = '#3b2314'; ctx.fillText(words, x + 16, y + 7);
    ctx.fillStyle = '#5a4a36'; ctx.fillRect(x + 3, y + 14, w - 6, 5); ctx.fillStyle = '#6fb04a'; ctx.fillRect(x + 4, y + 15, Math.round((w - 8) * frac), 3);
    ctx.restore(); void u;
  }
  renderCave(now) {
    const ctx = this.ctx, s = this.state, w = s.world, u = CONFIG.scale, cx = Math.round(this.cam.x), cy = Math.round(this.cam.y), R = S.caveRight(s);
    const X = x => x * T - cx, Y = y => y * T - cy, img = (im, x, y) => ctx.drawImage(im, Math.round(x), Math.round(y), im.width * u, im.height * u);
    ctx.fillStyle = '#0d0a08'; ctx.fillRect(0, 0, this.vw, this.vh);
    const x0 = CAVE.x0 - 2, x1 = R + 4, y1 = CAVE.y0 + CAVE.h, isFloor = (x, y) => tileAt(w, x, y)?.t === 'cave';
    img(caveRockField((x1 - x0 + 1) * 16, CAVE.h * 16), X(x0), Y(CAVE.y0));   // Build 439: the rock, one dark mass
    for (let y = CAVE.y0; y < y1; y++) for (let x = x0; x <= x1; x++) if (isFloor(x, y)) img(caveFloorTile((x * 7 + y * 3) & 3), X(x), Y(y));
    // Build 439: the floor sunk into the rock: where floor meets rock, a black edge, the rock's lit lip, and its shadow over the floor
    const shade = (x, y, w2, h2, dir) => { const g = dir === 'l' ? ctx.createLinearGradient(x, 0, x + w2, 0) : dir === 'r' ? ctx.createLinearGradient(x + w2, 0, x, 0) : ctx.createLinearGradient(0, dir === 'u' ? y : y + h2, 0, dir === 'u' ? y + h2 : y); g.addColorStop(0, 'rgba(8,5,3,0.7)'); g.addColorStop(1, 'rgba(8,5,3,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, w2, h2); };
    for (let y = CAVE.floor0; y < y1; y++) for (let x = x0; x <= x1; x++) { if (!isFloor(x, y)) continue; const sx = X(x), sy = Y(y), e = 7 * u;
      if (!isFloor(x - 1, y)) { shade(sx, sy, e, T, 'l'); ctx.fillStyle = '#060403'; ctx.fillRect(sx, sy, u, T); ctx.fillStyle = '#4a3d33'; ctx.fillRect(sx - 2 * u, sy, u, T); ctx.fillStyle = '#33291f'; ctx.fillRect(sx - u, sy, u, T); }
      if (!isFloor(x + 1, y)) { shade(sx + T - e, sy, e, T, 'r'); ctx.fillStyle = '#060403'; ctx.fillRect(sx + T - u, sy, u, T); ctx.fillStyle = '#33291f'; ctx.fillRect(sx + T, sy, u, T); ctx.fillStyle = '#4a3d33'; ctx.fillRect(sx + T + u, sy, u, T); }
      if (!isFloor(x, y + 1)) { shade(sx, sy + T - 5 * u, T, 5 * u, 'd'); ctx.fillStyle = '#060403'; ctx.fillRect(sx, sy + T - u, T, u); ctx.fillStyle = '#4a3d33'; ctx.fillRect(sx, sy + T, T, 2 * u); ctx.fillStyle = '#2a221c'; ctx.fillRect(sx, sy + T + 2 * u, T, u); }
      if (y > CAVE.floor0 && !isFloor(x, y - 1)) { shade(sx, sy, T, e, 'u'); ctx.fillStyle = '#060403'; ctx.fillRect(sx, sy, T, u); ctx.fillStyle = '#4a3d33'; ctx.fillRect(sx, sy - 2 * u, T, u); } }
    for (let x = x0; x <= x1; x++) { const y = CAVE.floor0 - 1; if (isFloor(x, y + 1)) { img(caveWallFace((x * 3) & 3), X(x), Y(y) - 8 * u); shade(X(x), Y(y + 1), T, 10 * u, 'u'); } }   // the back wall's face and its shadow
    for (let k = 0; k < S.roomsDug(s); k++) { const px = CAVE.x0 + 1 + CAVE.start + k * (CAVE.bay + 1); img(caveProp(), X(px), Y(CAVE.floor0 - 1) - 8 * u); }   // Build 440: where rooms meet, a timber prop on the wall (the rock between them is gone)
    img(caveStairsSprite(), X(S.caveStairs.x), Y(S.caveStairs.y) - 8 * u);
    const dl = s.cave?.dig ? 'dig' : S.roomsFree(s) > 0 ? 'free' : 'none'; const digDraw = dl !== 'none' ? () => img(caveDigSprite(dl), X(R + 1) - 15 * u, Y(CAVE.floor0 + 2) - 6 * u) : null;   // Build 440: a barrier at the far end where the next room goes
    const lamps = []; for (let x = CAVE.x0 + 2; x <= R; x += 3) if (isFloor(x, CAVE.floor0)) lamps.push(x); for (const lx of lamps) img(caveLantern(), X(lx) + 4 * u, Y(CAVE.floor0 - 1) - 4 * u);
    const drawables = []; if (digDraw) drawables.push({ y: CAVE.floor0 + 2.6, draw: digDraw });
    for (const { x, y, o } of S.caveShelves(s)) drawables.push({ y: y + 1, draw: () => img(cshelfSprite(o.wheels.map(S.wheelLook)), X(x), Y(y + 1) - 30 * u) });
    for (const { x, y, t } of S.objTiles(s, 'cask')) if (t.t === 'cave') drawables.push({ y: y + 1, draw: () => img(caskIcon(S.caskFull(t.obj) ? t.obj.colours : null, !S.caskFull(t.obj)), X(x), Y(y + 1) - 16 * u) });   /* Build 657 */
    const { p, px, py } = this.pushPlayer(ctx, s, cx, cy, now, drawables);
    this.pushOthers(ctx, s, cx, cy, now, drawables);
    drawables.sort((a, b) => a.y - b.y); for (const d of drawables) d.draw();
    // the light: a warm pool under each lantern and the day down the steps; dark at the edges, a little cool all over
    const key = `${lamps.join(',')}`, L = this.caveLight?.key === key ? this.caveLight : (this.caveLight = (() => {
      const c = document.createElement('canvas'); c.width = (x1 - x0 + 1) * T; c.height = CAVE.h * T; const g2 = c.getContext('2d');
      for (const [lx, ly, r, a] of [...lamps.map(l => [l + 0.5, CAVE.floor0 - 0.2, 4, 0.26]), [S.caveStairs.x + 0.5, CAVE.floor0 - 0.6, 3, 0.3]]) { const gx = (lx - x0) * T, gy = (ly - CAVE.y0) * T, gr = g2.createRadialGradient(gx, gy, 0, gx, gy, r * T); gr.addColorStop(0, `rgba(255,190,100,${a})`); gr.addColorStop(1, 'rgba(255,190,100,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, c.width, c.height); }
      return { c, key };
    })());
    ctx.fillStyle = 'rgba(20,24,40,0.28)'; ctx.fillRect(0, 0, this.vw, this.vh);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.92 + 0.08 * Math.sin(now / 150) * Math.sin(now / 331); ctx.drawImage(L.c, X(x0), Y(CAVE.y0)); ctx.restore();
    if (s.cave?.dig) this.buildTimer(ctx, X(R + 1) - 6 * u, Y(CAVE.floor0 + 2) - 8 * u, s.cave.dig.since ?? null, s.cave.dig.ready, CONFIG.cave.digDays);   // Build 439: over the light
    if (this.hit && this.mouse.inside && !this.ui.openPanel) this.outlineHit(ctx, this.hit, cx, cy, now);
    this.renderOverlay(ctx, s, cx, cy, now, p, px, py, { w: x1 + 1, h: y1 });
  }
  caveInteractables() {
    const s = this.state, it = this.hotbarItem(), out = [], R = S.caveRight(s);
    out.push({ kind: 'cstairs', x: S.caveStairs.x, y: S.caveStairs.y, near: { x: S.caveStairs.x, y: S.caveStairs.y, w: 1, h: 1 }, rect: [S.caveStairs.x * 16, S.caveStairs.y * 16 - 8, 16, 24], label: 'Up to the farm' });
    for (const { x, y, t } of S.objTiles(s, 'cask')) { if (t.t !== 'cave') continue; const o = t.obj, full = S.caskFull(o); out.push({ kind: 'cask', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, y * 16, 16, 16], label: full ? `${o.name}: ${S.caskWords(s, o)} (click)` : s.carrying ? 'An empty cask' : 'An empty cask: click to pick it up' }); }   /* Build 657 */
    for (const { x, y, o } of S.caveShelves(s)) { const n = o.wheels.filter(Boolean).length; out.push({ kind: 'cshelf', x, y, near: { x, y, w: 1, h: 1 }, rect: [x * 16, (y + 1) * 16 - 30, 16, 30], label: S.isWheel(it) ? 'Set the wheel on this shelf' : s.carrying === 'thing' && S.caskFull(s.carriedThing) ? 'Set the cask on this shelf' : n ? `${n} ageing (click)` : 'A shelf for cheese and ale: empty' }); }
    out.push({ kind: 'cdig', x: R + 1, y: CAVE.floor0 + 1, near: { x: R + 1, y: CAVE.floor0, w: 1, h: CAVE.rows }, rect: [(R + 1) * 16 - 15, (CAVE.floor0 + 2) * 16 - 6, 18, 16], label: s.cave?.dig ? `Digging: ready on day ${s.cave.dig.ready}` : S.roomsFree(s) ? 'Dig another room (click)' : 'Rock: a land deed lets you dig another room' });
    return out;
  }
  caveInfo(x, y) {
    const s = this.state, t = tileAt(s.world, x, y); if (!t) return null;
    if (t.obj?.kind === 'cask') return this.tileInfo(x, y);   /* Build 657 */
    if (t.obj?.kind === 'cshelf') { const n = t.obj.wheels.filter(Boolean).length; return { title: 'Cave shelf', sub: n ? `${n} of ${CONFIG.cave.shelfHolds} ageing. Click to see them.` : `Holds ${CONFIG.cave.shelfHolds} wheels of cheese or casks of ale. Hold a wheel, or carry a cask, and click to set it here.` }; }
    if (x === S.caveStairs.x && y === S.caveStairs.y) return { title: 'The steps', sub: 'Up to the farm, by the farmhouse.' };
    return t.t === 'cave' ? { title: 'The ageing cave', sub: 'Cool and still: where cheese and ale age.' } : { title: 'Rock', sub: '' };
  }
  renderCellar(now) {
    const ctx = this.ctx, s = this.state, u = CONFIG.scale, Cl = CZ.CELLAR, W = Cl.w, H = Cl.h, cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    const X = x => x * T - cx, Y = y => y * T - cy, img = (im, x, y, w = im.width, h = im.height) => ctx.drawImage(im, Math.round(x), Math.round(y), w * u, h * u);
    ctx.fillStyle = '#120d0a'; ctx.fillRect(0, 0, this.vw, this.vh);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const wall = y < 2 || x === 0 || x === W - 1 || y === H - 1; img(wall ? cellarWallTile((x * 3 + y) % 2) : cellarFloorTile((x * 7 + y * 3) % 3), X(x), Y(y)); }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(X(0), Y(2), W * T, 3 * u);   // the wall's shadow on the floor
    for (const x of [0, W - 1]) { ctx.fillStyle = '#1c1612'; ctx.fillRect(X(x) + (x ? 0 : 12 * u), Y(2), 4 * u, (H - 3) * T); }
    img(rugSprite(110, 46), X(5.8), Y(3.3));   // Build 153: the aisle from the stairs to the wheel
    img(cellarStairsSprite(), X(Cl.stairs.x), Y(0)); img(cellarSignSprite(), X(Cl.stairs.x) - 7 * u, Y(0) + u);
    img(barShelfSprite(), X(Cl.bar.x), Y(0) + 4 * u);
    img(vaultDoorSprite(/^vault/.test(this.stairs?.dir || ''), CZ.vaultOpen(s)), X(CZ.CELLAR_VAULT_DOOR.x), Y(0));   // Build 203: the iron door to the Vault
    for (const lx of [1.6, 11.6, 16.6]) img(wallLanternSprite(), X(lx), Y(0.6));
    // the wheel: idling round slowly, or as the game turns it
    const turn = this.ui.wheelTurn ?? (now / 9000) % (2 * Math.PI), wsz = 44;
    ctx.fillStyle = '#3b2314'; ctx.fillRect(X(Cl.wheel.x + 2) - 2 * u, Y(1.2), 4 * u, 16 * u);   // its post
    { const tq = Math.round(turn * 400) / 400; if (this.wallWheel?.t !== tq) this.wallWheel = { t: tq, im: wheelImage(CZ.WHEEL, CZ.WHEEL_KINDS, tq, wsz) }; img(this.wallWheel.im, X(Cl.wheel.x + 2) - (wsz / 2) * u, Y(0) - 3 * u); }   // Build 151: made again only when it has turned
    const drawables = [];
    const person = (v, x, y, dir, bob = 0) => drawables.push({ y, draw: () => { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(Math.round(x * T) - cx - 10, Math.round(y * T) - cy + 6, 20, 5); ctx.drawImage(villagerSprite(v, dir, 0), Math.round(x * T - T / 2) - cx, Math.round(y * T) - cy - PLAYER_H * u + 3 * u - bob * u, T, PLAYER_H * u); } });
    drawables.push({ y: Cl.rail.y + 1, draw: () => img(wheelRailSprite(['root', 'gourd', 'grain', 'fruit', 'flower', 'golden'].map(k => CZ.WHEEL_KINDS[k].colour)), X(Cl.rail.x), Y(Cl.rail.y)) });
    person(11, Cl.rail.x - 0.5, Cl.rail.y + 0.4, 'down');   // the wheel's croupier
    person(10, Cl.bar.x + 1.5, Cl.bar.y - 0.1, 'down');                 // the cashier, behind the bar
    drawables.push({ y: Cl.bar.y + 1, draw: () => img(barCounterSprite(), X(Cl.bar.x), Y(Cl.bar.y)) });
    person(7, Cl.basket.x + 1.5, Cl.basket.y - 0.2, 'down');            // the basket's dealer
    drawables.push({ y: Cl.basket.y + 2, draw: () => img(basketTableSprite(), X(Cl.basket.x), Y(Cl.basket.y) - 2 * u) });
    person(8, Cl.roots.x + 2.6, Cl.roots.y - 0.2, 'down');                // the bookie
    drawables.push({ y: Cl.roots.y + 2, draw: () => img(rootsTableSprite(), X(Cl.roots.x), Y(Cl.roots.y) - 2 * u) });   // Build 549: Root war
    drawables.push({ y: Cl.egg.y + Cl.egg.h, draw: () => img(eggTableSprite(), X(Cl.egg.x), Y(Cl.egg.y + Cl.egg.h) - 30 * u) });   // Build 149: Rotten Egg
    Cl.eggSeats.forEach((q, i) => { const look = Math.floor(now / 2900 + i * 2.3) % 5 === 0 ? ['down', 'right', 'left'][i] : q.dir; person(CZ.EGG_BOTS[i].v, q.x, q.y, look); });
    for (const b of Cl.barrels) drawables.push({ y: b.y + 1, draw: () => img(barrelSprite(), X(b.x), Y(b.y + 1) - 20 * u) });
    Cl.patrons.forEach((q, i) => { const at = CZ.patronAt(q, i, now / 1000), fr = at.moving ? Math.floor(now / 140 + i) % 4 : 0;   // Build 143: the regulars wander and look about
      drawables.push({ y: at.y, draw: () => { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(Math.round(at.x * T) - cx - 10, Math.round(at.y * T) - cy + 6, 20, 5); ctx.drawImage(villagerSprite(q.v, at.dir, fr), Math.round(at.x * T - T / 2) - cx, Math.round(at.y * T) - cy - PLAYER_H * u + 3 * u, T, PLAYER_H * u); } }); });
    const { p, px, py } = this.pushPlayer(ctx, s, cx, cy, now, drawables);
    this.pushOthers(ctx, s, cx, cy, now, drawables);   // Build 289: co-op friends in the same place
    drawables.sort((a, b) => a.y - b.y); for (const d of drawables) d.draw();
    // the light: warm pools round each lantern; dark at the edges. Build 151: drawn once into a canvas and reused (nine
    // big gradients a frame made the cellar crawl), with the flicker as a gentle change in its strength
    const L = this.cellarLight && this.cellarLight.w === W * T && this.cellarLight.h === H * T ? this.cellarLight : (this.cellarLight = (() => {
      const c = document.createElement('canvas'); c.width = W * T; c.height = H * T; const g2 = c.getContext('2d');
      for (const [lx, ly] of [[1.8, 0.9], [6, 1.2], [11.8, 0.9], [16.8, 0.9], [4, 0.4], [9, 1], [13.5, 1], [10, 7.6]]) { const gr = g2.createRadialGradient(lx * T, ly * T, 0, lx * T, ly * T, 4.5 * T); gr.addColorStop(0, 'rgba(255,190,90,0.22)'); gr.addColorStop(1, 'rgba(255,190,90,0)'); g2.fillStyle = gr; g2.fillRect(lx * T - 5 * T, ly * T - 5 * T, 10 * T, 10 * T); }
      return { c, w: W * T, h: H * T };
    })());
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.9 + 0.1 * Math.sin(now / 130) * Math.sin(now / 317); ctx.drawImage(L.c, X(0), Y(0)); ctx.restore();
    const V = this.cellarVig && this.cellarVig.w === this.vw && this.cellarVig.h === this.vh && this.cellarVig.x === X(W / 2) && this.cellarVig.y === Y(H / 2) ? this.cellarVig : (this.cellarVig = (() => {
      const c = document.createElement('canvas'); c.width = this.vw; c.height = this.vh; const g2 = c.getContext('2d'), vg = g2.createRadialGradient(X(W / 2), Y(H / 2), T * 3, X(W / 2), Y(H / 2), T * 12);
      vg.addColorStop(0, 'rgba(10,6,14,0)'); vg.addColorStop(1, 'rgba(10,6,14,0.55)'); g2.fillStyle = vg; g2.fillRect(0, 0, this.vw, this.vh); return { c, w: this.vw, h: this.vh, x: X(W / 2), y: Y(H / 2) };
    })());
    ctx.drawImage(V.c, 0, 0);
    if (this.hit && this.mouse.inside && !this.ui.openPanel) this.outlineHit(ctx, this.hit, cx, cy, now);
    this.renderOverlay(ctx, s, cx, cy, now, p, px, py, { w: W, h: H });
  }
  // Build 203: the Vault. Damask over a wainscot, a green carpet, banker's lamps; the clock on the back wall, the lot
  // table under it, the three regulars at their desks facing it; the iron door back to the cellar.
  renderVault(now) {
    const ctx = this.ctx, s = this.state, u = CONFIG.scale, V = CZ.VAULT, W = V.w, H = V.h, cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    const X = x => x * T - cx, Y = y => y * T - cy, img = (im, x, y, w = im.width, h = im.height) => ctx.drawImage(im, Math.round(x), Math.round(y), w * u, h * u);
    ctx.fillStyle = '#0c0a08'; ctx.fillRect(0, 0, this.vw, this.vh);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) img(y < 2 && x > 0 && x < W - 1 ? vaultWallTile(y) : x === 0 || x === W - 1 || y === H - 1 || y < 2 ? vaultEdgeTile(x + y) : vaultFloorTile((x * 7 + y * 3) % 3), X(x), Y(y));
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(X(1), Y(2), (W - 2) * T, 3 * u);   // the wall's shadow on the carpet
    for (const x of [0, W - 1]) { ctx.fillStyle = '#140d08'; ctx.fillRect(X(x) + (x ? 0 : 12 * u), Y(2), 4 * u, (H - 3) * T); }
    img(vaultDoorSprite(/^vault/.test(this.stairs?.dir || ''), true, 'EXIT'), X(V.door.x - 1), Y(0));
    for (const lx of V.lamps) img(brassLampSprite(), X(lx), Y(0.35));
    img(rugSprite(Math.round(V.area.w * 16), Math.round(V.area.h * 16)), X(V.area.x), Y(V.area.y));   // Build 209: the auction's corner
    img(rugSprite(Math.round(V.bjArea.w * 16), Math.round(V.bjArea.h * 16), 'blue'), X(V.bjArea.x), Y(V.bjArea.y));   // Build 213: the blackjack tables'
    img(rugSprite(Math.round(V.pkArea.w * 16), Math.round(V.pkArea.h * 16), 'plum'), X(V.pkArea.x), Y(V.pkArea.y));   // and the pachinko parlour's
    // Build 224: the board over Crash: the multiplier as it climbs, or where the last round crashed
    const cr = this.ui.crRun, crg = CZ.crashGame(s), crT = cr && crg && crg.n === cr.n && !cr.over ? (performance.now() - cr.t0) / 1000 : null, up = crT != null && crT >= 0, crM = up ? CZ.crashMult(crT) : 1;
    img(bidBoardSprite(), X(V.board.x + 1) - 16 * u, Y(0) + 2 * u);
    { const bx = X(V.board.x + 1) - 16 * u, by = Y(0) + 2 * u, chalk = (t, y, col) => drawText(ctx, t, Math.round(bx + 16 * u - textWidth(t, u) / 2), Math.round(by + y * u), col, u, null);
      const last = CZ.ensureCellar(s).crashLog?.[0]; chalk('CRASH', 5, '#cfe6d0');
      if (up) chalk(crM.toFixed(2) + 'X', 13, '#7fe08a'); else if (last) chalk(last.toFixed(2) + 'X', 13, last < 2 ? '#f08a73' : '#ffe27a'); }
    const drawables = [];
    const person = (v, x, y, dir) => drawables.push({ y, draw: () => { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(Math.round(x * T) - cx - 10, Math.round(y * T) - cy + 6, 20, 5); ctx.drawImage(villagerSprite(v, dir, 0), Math.round(x * T - T / 2) - cx, Math.round(y * T) - cy - PLAYER_H * u + 3 * u, T, PLAYER_H * u); } });
    person(7, V.auctioneer.x, V.auctioneer.y, 'left');   // the auctioneer, by the table
    drawables.push({ y: V.lot.y + V.lot.h, draw: () => img(balloonStandSprite(up ? Math.min(1, Math.log(crM) / Math.log(10)) : 0, Math.floor(now / 500)), X(V.lot.x), Y(V.lot.y + V.lot.h) - 34 * u) });
    const high = null;
    V.desks.forEach((d, i) => {
      drawables.push({ y: d.y + 0.3, draw: () => img(bidDeskSprite(high === i, false), X(d.x) - 10 * u, Y(d.y + 0.3) - 18 * u) });
      const look = Math.floor(now / 3100 + i * 1.7) % 6 === 0 ? ['left', 'right', 'down'][i] : 'up';
      person(CZ.CLOCK_BOTS[i].v, d.x, d.y + 0.75, up ? 'up' : look);
    });
    drawables.push({ y: V.mine.y + 0.3, draw: () => img(bidDeskSprite(high === 'you', true), X(V.mine.x) - 10 * u, Y(V.mine.y + 0.3) - 18 * u) });   // your stand
    // Build 213: the pillars, the blackjack tables with a dealer behind each and a regular at one seat, the pachinko row with
    // its stools and players, the ball counter with its attendant
    for (const q of V.pillars) drawables.push({ y: q.y + 0.3, draw: () => img(pillarSprite(), X(q.x) - 8 * u, Y(q.y + 0.3) - 40 * u) });
    V.bj.forEach((t, i) => {
      drawables.push({ y: t.y + t.h, draw: () => img(bjTableSprite(i === 1), X(t.x), Y(t.y + t.h) - 36 * u + 4 * u) });
      person(i ? 10 : 11, t.x + t.w / 2, t.y - 0.05, 'down');   // the dealer
      const seat = CZ.bjSeat(i); drawables.push({ y: seat.y - 0.2, draw: () => img(stoolSprite(), X(seat.x) - 5 * u, Y(seat.y) - 10 * u) });
      const rs = { x: t.x + 0.7, y: seat.y - 0.15 }; drawables.push({ y: rs.y - 0.25, draw: () => img(stoolSprite(), X(rs.x) - 5 * u, Y(rs.y + 0.15) - 10 * u) }); person(i ? 4 : 9, rs.x, rs.y, 'up');   // a regular at the table
    });
    for (const q of V.palms) drawables.push({ y: q.y + 0.2, draw: () => img(palmSprite(), X(q.x) - 8 * u, Y(q.y + 0.2) - 22 * u) });   // Build 223: the quiet corner past the parlour
    V.plinko.forEach((x, i) => {   // Build 223
      drawables.push({ y: 2.95, draw: () => img(plinkoSprite(Math.floor(now / 180) + i * 3, i), X(x) - 10 * u, Y(3.0) - 40 * u) });
      drawables.push({ y: 3.4, draw: () => img(stoolSprite(), X(x) - 5 * u, Y(3.75) - 10 * u) });
      if (i === 1) person(3, x, 3.55, 'up');
    });
    V.pachinko.forEach((x, i) => {
      drawables.push({ y: 2.95, draw: () => img(pachinkoSprite(Math.floor(now / 260) + i, i), X(x) - 10 * u, Y(3.0) - 40 * u) });
      drawables.push({ y: 3.4, draw: () => img(stoolSprite(), X(x) - 5 * u, Y(3.75) - 10 * u) });
      if (i === 1 || i === 3) person(i === 1 ? 0 : 6, x, 3.55, 'up');   // somebody playing
    });
    person(8, V.counter.x + V.counter.w / 2, V.counter.y - 0.2, 'down');   // the attendant
    // Build 220: the lounge bar on the left: its shelf of bottles on the wall, the barman, the counter and three stools
    img(barShelfSprite(), X(V.bar.x), Y(0) + 4 * u); person(10, V.bar.x + 1.5, V.bar.y - 0.1, 'down');
    drawables.push({ y: V.bar.y + 1, draw: () => img(barCounterSprite(), X(V.bar.x), Y(V.bar.y)) });
    for (let k = 0; k < 3; k++) drawables.push({ y: V.bar.y + 1.4, draw: () => img(stoolSprite(), X(V.bar.x + 0.5 + k) - 5 * u, Y(V.bar.y + 1.7) - 10 * u) });
    drawables.push({ y: V.counter.y + V.counter.h, draw: () => img(ballCounterSprite(), X(V.counter.x), Y(V.counter.y + V.counter.h) - 28 * u) });
    const { p, px, py } = this.pushPlayer(ctx, s, cx, cy, now, drawables);
    this.pushOthers(ctx, s, cx, cy, now, drawables);   // Build 289: co-op friends in the same place
    drawables.sort((a, b) => a.y - b.y); for (const d of drawables) d.draw();
    for (const t of V.bj) img(chandelierSprite(Math.floor(now / 400) % 2), X(t.x + t.w / 2) - 14 * u, Y(2.1));   // the chandeliers, hanging over the tables
    // the light: warm pools under the lamps, the clock's own glow; dark at the edges
    const L = this.vaultLight && this.vaultLight.w === W * T ? this.vaultLight : (this.vaultLight = (() => {
      const c = document.createElement('canvas'); c.width = W * T; c.height = H * T; const g2 = c.getContext('2d');
      for (const [lx, ly, a] of [...V.lamps.map(x => [x + 0.25, 1.1, 0.2]), [V.board.x + 1, 1, 0.16], [V.area.x + 4, 4.2, 0.13], [V.area.x + 4, 7, 0.1], [V.bar.x + 1.5, 1.4, 0.16], ...V.bj.map(t => [t.x + t.w / 2, 4.2, 0.24]), ...V.pachinko.map(x => [x, 2.2, 0.1]), ...V.plinko.map(x => [x, 2.2, 0.1]), [V.counter.x + 1.5, 7.5, 0.12]]) { const gr = g2.createRadialGradient(lx * T, ly * T, 0, lx * T, ly * T, 4 * T); gr.addColorStop(0, `rgba(255,214,140,${a})`); gr.addColorStop(1, 'rgba(255,214,140,0)'); g2.fillStyle = gr; g2.fillRect(lx * T - 5 * T, ly * T - 5 * T, 10 * T, 10 * T); }
      return { c, w: W * T, h: H * T };
    })());
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.95 + 0.05 * Math.sin(now / 410); ctx.drawImage(L.c, X(0), Y(0)); ctx.restore();
    const Vg = this.vaultVig && this.vaultVig.w === this.vw && this.vaultVig.h === this.vh && this.vaultVig.x === this.vw / 2 && this.vaultVig.y === this.vh / 2 ? this.vaultVig : (this.vaultVig = (() => {
      const c = document.createElement('canvas'); c.width = this.vw; c.height = this.vh; const g2 = c.getContext('2d'), vg = g2.createRadialGradient(this.vw / 2, this.vh / 2, T * 4, this.vw / 2, this.vh / 2, T * 12);
      vg.addColorStop(0, 'rgba(6,10,8,0)'); vg.addColorStop(1, 'rgba(6,10,8,0.6)'); g2.fillStyle = vg; g2.fillRect(0, 0, this.vw, this.vh); return { c, w: this.vw, h: this.vh, x: this.vw / 2, y: this.vh / 2 };
    })());
    ctx.drawImage(Vg.c, 0, 0);
    if (this.hit && this.mouse.inside && !this.ui.openPanel) this.outlineHit(ctx, this.hit, cx, cy, now);
    this.renderOverlay(ctx, s, cx, cy, now, p, px, py, { w: W, h: H });
  }
  // Build 222: the Exchange's trading floor. Marble underfoot, limestone and mahogany on the walls, the big board across the
  // back wall (every company's price and tonight's move, the news running under it), the traders at their screens, the
  // trading counter in the middle, the Bank on the left, the Treasury on the right
  renderHall(now) {
    const ctx = this.ctx, s = this.state, u = CONFIG.scale, H = HL.HALL, W = H.w, Hh = H.h, cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    const X = x => x * T - cx, Y = y => y * T - cy, img = (im, x, y, w = im.width, h = im.height) => ctx.drawImage(im, Math.round(x), Math.round(y), w * u, h * u);
    ctx.fillStyle = '#16120e'; ctx.fillRect(0, 0, this.vw, this.vh);
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) img(y < 2 && x > 0 && x < W - 1 ? hallWallTile(y, x) : x === 0 || x === W - 1 || y === Hh - 1 || y < 2 ? hallEdgeTile(x + y) : hallFloorTile(x, y), X(x), Y(y));
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(X(1), Y(2), (W - 2) * T, 3 * u);
    // Build 226: the wings' carpets: blue for the Bank, green for the Treasury
    img(rugSprite(Math.round(H.bankArea.w * 16), Math.round(H.bankArea.h * 16), 'blue'), X(H.bankArea.x), Y(H.bankArea.y));
    img(rugSprite(Math.round(H.treasuryArea.w * 16), Math.round(H.treasuryArea.h * 16), 'green'), X(H.treasuryArea.x), Y(H.treasuryArea.y));
    img(vaultDoorSprite(false, true, 'VAULT'), X(H.vault.x), Y(0));   // the Bank's strongroom door in its back wall
    // Build 232: the front door in the bottom wall, two panelled leaves with glass (open as you go through), a mat inside it
    img(rugSprite(30, 12, 'red'), X(H.door.x) - 15 * u, Y(Hh - 1) - 13 * u);
    img(hallDoorSprite(/^hall/.test(this.stairs?.dir || '')), X(H.door.x) - 16 * u, Y(Hh - 1));
    // the big board: each company's price and move in lights, the morning's news running under it
    { const bx = X(H.board.x), by = Y(0) + 3 * u, bw = H.board.w * T, bh = 2 * T - 2 * u, X0 = EX.ensureEx(s);
      ctx.fillStyle = '#8a6a18'; ctx.fillRect(bx - 2 * u, by - 2 * u, bw + 4 * u, bh + 4 * u); ctx.fillStyle = '#c9a227'; ctx.fillRect(bx - 2 * u, by - 2 * u, bw + 4 * u, u);
      ctx.fillStyle = '#0c0d10'; ctx.fillRect(bx, by, bw, bh);
      const big = EX.COMPANIES.map(c => ({ id: c.id, ch: X0.delisted?.[c.id] ? 0 : EX.change(s, c.id) })).sort((a, b) => Math.abs(b.ch) - Math.abs(a.ch))[0];   // Build 233: a big mover blinks
      EX.COMPANIES.forEach((c, i) => { const col = i % 3, row = Math.floor(i / 3), ch = EX.change(s, c.id), off = X0.delisted?.[c.id], tx = bx + (3 + col * 66) * u, ty = by + (3 + row * 8) * u;
        if (!off && c.id === big.id && Math.abs(ch) >= 0.05 && Math.floor(now / 450) % 2) { ctx.fillStyle = ch >= 0 ? '#163d1c' : '#43160f'; ctx.fillRect(tx - 2 * u, ty - u, 62 * u, 7 * u); }
        drawText(ctx, c.id, tx, ty, '#f5e6c3', u, null); drawText(ctx, off ? '--' : '$' + X0.prices[c.id].toFixed(2), tx + 19 * u, ty, '#ffe27a', u, null);
        if (!off) drawText(ctx, `${ch >= 0 ? '+' : '-'}${Math.abs(ch * 100).toFixed(1)}%`, tx + 43 * u, ty, ch >= 0 ? '#5fd16a' : '#e0604a', u, null); });
      const rates = `BANK RATE ${(BK.bankRate(s) * 100).toFixed(2)}%    --    LONG BONDS ${(BK.longRate(s) * 100).toFixed(2)}% (${BK.gapWord(s).toUpperCase()})`;   // Build 227: the gap, on the tape
      const news = (X0.news?.length ? X0.news.map(n => `${n.id}: ${n.text}`).join('    --    ') + '    --    ' : `THE MARKET IS ${EX.moodWord(s).toUpperCase()}    --    `) + rates;
      const tape = (news + '    --    ').toUpperCase(), tw = textWidth(tape, u), off = (now / 1000 * 22 * u) % tw;
      ctx.save(); ctx.beginPath(); ctx.rect(bx, by + 19 * u, bw, 8 * u); ctx.clip(); ctx.fillStyle = '#1a1206'; ctx.fillRect(bx, by + 19 * u, bw, 8 * u);
      for (let k = -1; k < Math.ceil(bw / tw) + 1; k++) drawText(ctx, tape, Math.round(bx - off + k * tw), by + 20 * u, '#f6a833', u, null); ctx.restore(); }
    for (const lx of [2, 6, 11.4, 26.6, 33.6, 36]) img(brassLampSprite(), X(lx), Y(0.35));
    const drawables = [], shouts = [];
    const person = (v, x, y, dir, fr = 0, bob = 0, feet = y) => drawables.push({ y, draw: () => { if (feet === y) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(Math.round(x * T) - cx - 10, Math.round(y * T) - cy + 6, 20, 5); } y = feet; ctx.drawImage(villagerSprite(v, dir, fr), Math.round(x * T - T / 2) - cx, Math.round(y * T) - cy - PLAYER_H * u + 3 * u - bob * u, T, PLAYER_H * u); } });
    const fr = Math.floor(now / 350), ups = EX.COMPANIES.map(c => EX.change(s, c.id) >= 0 ? 1 : 0);
    // Build 233: the opening bell at nine if you're on the floor, and the first time you walk in each day after it, the
    // whole floor up on its feet for a few seconds; the shouts are the day's movers, a cheer for a jump and a groan for a drop
    { const hr = S.hourOf(s), day = S.dayOf(s), live = this.hallLast && now - this.hallLast < 1000;
      if (live && this.hallHour < 9 && hr >= 9) { this.hallRush = now + 6000; this.hallSeen = day; this.sound.play('openBell'); }
      else if (!live && hr >= 9 && this.hallSeen !== day) { this.hallRush = now + 4000; this.hallSeen = day; this.sound.play('roar'); }
      this.hallHour = hr; this.hallLast = now; }
    const rush = this.hallRush > now, movers = EX.COMPANIES.filter(c => !EX.ensureEx(s).delisted?.[c.id]).map(c => ({ id: c.id, ch: EX.change(s, c.id) })).sort((a, b) => Math.abs(b.ch) - Math.abs(a.ch));
    const cry = (m, k) => k % 2 && Math.abs(m.ch) >= 0.03 ? (m.ch > 0 ? 'YES!' : 'OUCH!') : `${m.id} ${m.ch >= 0 ? '+' : '-'}${(Math.abs(m.ch) * 100).toFixed(1)}%!`;
    // the trading floor, busy: traders type (a little bob), look round at each other, now and then stand up and shout
    // a buy or a sell across the floor; the brokers turn to the board and back
    const beat = (i, period, k = 0) => Math.floor(now / period + i * 1.37 + k) % 7;
    const words = EX.COMPANIES.map(c => `${c.id} ${EX.change(s, c.id) >= 0 ? 'UP' : 'DOWN'}`);
    H.floorDesks.forEach((d, i) => {
      const st = beat(i, 900), standing = st === 0 || rush, look = st === 3 ? 'left' : st === 5 ? 'right' : 'down', typing = !standing && st !== 3 && st !== 5;
      person([2, 7, 11][i], d.x + 1.25, d.y - 0.15, look, 0, standing ? (rush ? 3 + Math.floor(now / 180 + i) % 2 * 2 : 3) : typing ? Math.floor(now / 120 + i) % 2 : 0);
      if (standing) shouts.push({ x: d.x + 1.25, y: d.y - 1.7 - 3 / 16, t: rush ? cry(movers[i % movers.length], Math.floor(now / 700) + i) : Math.abs(movers[0]?.ch || 0) >= 0.03 && Math.floor(now / 6300 + i) % 3 === 2 ? cry(movers[0], Math.floor(now / 6300)) : [`BUY ${EX.COMPANIES[(i * 2 + Math.floor(now / 6300)) % 6].id}!`, 'SELL!', words[(i + Math.floor(now / 6300)) % 6] + '!'][Math.floor(now / 6300 + i) % 3] });
      drawables.push({ y: d.y + 0.6, draw: () => img(traderDeskSprite(fr + i, i), X(d.x), Y(d.y + 0.6) - 22 * u) });
    });
    H.brokers.forEach((bx, i) => { const st = beat(i + 3, 1300); person([4, 9, 6][i], bx, H.counter.y - 0.1, st === 1 ? 'up' : st === 4 ? (i ? 'left' : 'right') : 'down', 0, st === 2 ? Math.floor(now / 150) % 2 : 0); if (rush && Math.floor(now / 900 + i) % 2 || st === 6 && i === Math.floor(now / 9100) % 3) shouts.push({ x: bx, y: H.counter.y - 1.75, t: rush ? ['BUY!', 'SELL!', 'DONE!'][(i + Math.floor(now / 900)) % 3] : 'DONE!' }); });
    drawables.push({ y: H.counter.y + 1, draw: () => img(tradingCounterSprite(fr, ups), X(H.counter.x) + 8 * u, Y(H.counter.y + 1) - 26 * u) });
    // the Bank: three tellers behind the grille, one with a customer at the window; a bench to wait on
    H.tellers.forEach((tx, i) => person([10, 8, 0][i], tx, H.bank.y - 0.1, beat(i + 6, 1700) === 2 ? (i ? 'left' : 'right') : 'down', 0, beat(i + 6, 1700) === 4 ? Math.floor(now / 160) % 2 : 0, H.bank.y + 0.6));   // drawn low, so they show through the grille
    person(6, H.queue[0].x, H.queue[0].y, 'up');
    drawables.push({ y: H.bank.y + 1, draw: () => img(bankCounterSprite(), X(H.bank.x), Y(H.bank.y + 1) - 40 * u) });
    drawables.push({ y: H.bankBench.y + 0.2, draw: () => img(hallBenchSprite(), X(H.bankBench.x), Y(H.bankBench.y + 0.2) - 14 * u) });
    // Build 232: the rails round the Bank's staff side, and the furnishings
    for (const r of H.rails) drawables.push({ y: r.y + 0.1, draw: () => img(hallRailSprite(Math.max(8, Math.round(r.w * 16 / 8) * 8)), X(r.x), Y(r.y + 0.1) - 14 * u) });
    for (const q of H.props) drawables.push({ y: q.y + 0.15, draw: () => { const at = (im, w, h, cxOff = true) => img(im, cxOff ? X(q.x) - w / 2 * u : X(q.x), Y(q.y + 0.15) - h * u);
      if (q.k === 'chair') at(armchairSprite(q.tone), 16, 16); else if (q.k === 'table') at(sideTableSprite(q.v), 12, 14); else if (q.k === 'slipdesk') at(slipDeskSprite(), 24, 18, false);
      else if (q.k === 'clock') at(caseClockSprite(Math.floor(now / 1000)), 12, 30); else if (q.k === 'case') at(bondCaseSprite(), 28, 22, false); else if (q.k === 'bench') at(hallBenchSprite(), 32, 14, false); else if (q.k === 'directory') at(directorySprite(), 32, 34); else if (q.k === 'news') at(newsStandSprite(), 24, 26); } });
    // the Treasury: two clerks at their windows, the room behind them dark
    drawables.push({ y: H.treasury.y - 0.6, draw: () => { ctx.fillStyle = '#1a1410'; for (const wx of [22, 74]) ctx.fillRect(X(H.treasury.x) + wx * u, Y(H.treasury.y + H.treasury.h) - 52 * u + 20 * u, 26 * u, 16 * u); } });
    H.clerks.forEach((cx2, i) => person(5 + i * 4, cx2, H.treasury.y + 0.95, beat(i + 9, 2100) === 3 ? 'left' : 'down', 0, 0, H.treasury.y + H.treasury.h - 0.88));   // and at the windows, the counter hiding their legs
    drawables.push({ y: H.treasury.y + H.treasury.h, draw: () => img(treasurySprite(), X(H.treasury.x), Y(H.treasury.y + H.treasury.h) - 52 * u) });
    for (const q of H.pillars) drawables.push({ y: q.y + 0.3, draw: () => img(pillarSprite(), X(q.x) - 8 * u, Y(q.y + 0.3) - 40 * u) });
    for (const q of H.plants) drawables.push({ y: q.y + 0.2, draw: () => img(palmSprite(), X(q.x) - 8 * u, Y(q.y + 0.2) - 22 * u) });
    H.walkers.forEach((q, i) => { const at = CZ.patronAt(q, i, now / 1000); person(q.v, at.x, at.y, at.dir, at.moving ? Math.floor(now / 140 + i) % 4 : 0); });
    const { p, px, py } = this.pushPlayer(ctx, s, cx, cy, now, drawables);
    this.pushOthers(ctx, s, cx, cy, now, drawables);   // Build 289: co-op friends in the same place
    drawables.sort((a, b) => a.y - b.y); for (const d of drawables) d.draw();
    for (const sh of shouts) { const tw = textWidth(sh.t, u), bx = Math.round(X(sh.x) - tw / 2 - 3 * u), by = Math.round(Y(sh.y)), col = /SELL|DOWN|OUCH|-\d/.test(sh.t) ? '#b8402a' : /DONE/.test(sh.t) ? '#2a1a10' : '#2f8a3a';   // the shouts, over everything
      ctx.fillStyle = '#2a1a10'; ctx.fillRect(bx - u, by - u, tw + 8 * u, 9 * u); ctx.fillStyle = '#fffbe6'; ctx.fillRect(bx, by, tw + 6 * u, 7 * u); ctx.fillRect(Math.round(X(sh.x)) - u, by + 7 * u, 2 * u, 2 * u);
      drawText(ctx, sh.t, bx + 3 * u, by + u, col, u, null); }
    const Vg = this.hallVig && this.hallVig.w === this.vw && this.hallVig.h === this.vh ? this.hallVig : (this.hallVig = (() => {
      const c = document.createElement('canvas'); c.width = this.vw; c.height = this.vh; const g2 = c.getContext('2d'), vg = g2.createRadialGradient(this.vw / 2, this.vh / 2, T * 6, this.vw / 2, this.vh / 2, T * 16);
      vg.addColorStop(0, 'rgba(20,14,8,0)'); vg.addColorStop(1, 'rgba(20,14,8,0.35)'); g2.fillStyle = vg; g2.fillRect(0, 0, this.vw, this.vh); return { c, w: this.vw, h: this.vh };
    })());
    ctx.drawImage(Vg.c, 0, 0);
    if (this.hit && this.mouse.inside && !this.ui.openPanel) this.outlineHit(ctx, this.hit, cx, cy, now);
    this.renderOverlay(ctx, s, cx, cy, now, p, px, py, { w: W, h: Hh });
  }
  hallInteractables() {
    const H = HL.HALL;
    return [{ kind: 'exchange', near: H.counter, rect: [H.counter.x * 16 + 8, H.counter.y * 16 - 10, 112, 26], label: 'The trading counter  (E: buy and sell shares)' },
      { kind: 'bank', near: H.bank, rect: [H.bank.x * 16, H.bank.y * 16 - 24, 96, 40], label: 'The Bank  (E: borrow and pay back)' },
      { kind: 'treasury', near: { x: H.treasury.x, y: H.treasury.y + 1, w: H.treasury.w, h: 1.2 }, rect: [H.treasury.x * 16, (H.treasury.y + H.treasury.h) * 16 - 52, 122, 52], label: 'The Treasury  (E: bonds)' },
      { kind: 'paper', near: { x: H.newsStand.x - 0.8, y: H.newsStand.y - 0.6, w: 1.6, h: 1.4 }, rect: [H.newsStand.x * 16 - 12, H.newsStand.y * 16 - 24, 24, 26], label: "The newsstand  (E: The Ticker)" }];
  }
  hallInfo(x, y) {
    const H = HL.HALL, s = this.state, inR = (r, up = 1) => x >= Math.floor(r.x) && x < r.x + r.w && y >= r.y - up && y < r.y + r.h;
    if (inR(H.board, 0) || (y < 2 && x >= H.board.x && x < H.board.x + H.board.w)) return { title: 'The big board', sub: `Every company's price and tonight's move; the news runs underneath. The market is ${EX.moodWord(s)}.` };
    if (inR(H.counter, 2)) return { title: 'The trading counter', sub: 'Buy and sell shares, see your gains and losses, read the news. Click to trade.' };
    if (inR(H.bank, 2) || (inR(H.bankArea, 0) && y < 2)) return { title: 'The Bank', sub: `Borrow and pay back. Loans cost ${BK.pct(BK.loanRate(s))} a night at today's rate.${s.loan ? ` You owe ${formatMoney(s.loan.owed)}.` : ''} Click to open.` };
    if (inR(H.treasury, 1) || inR(H.treasuryArea, 0) && y < H.treasury.y + H.treasury.h) return { title: 'The Treasury', sub: `Bonds for 7 or 28 nights: ${BK.pct(BK.bankRate(s))} and ${BK.pct(BK.longRate(s))} a night. The gap between them is ${BK.gapWord(s)}. Click to open.` };
    if (Math.abs(x + 0.5 - H.newsStand.x) < 0.8 && y >= H.newsStand.y - 1.6 && y <= H.newsStand.y) return { title: 'The newsstand', sub: `The Ticker, the Exchange's own paper: the board, the night's company news, the talk going round, your book and the price of money. Two pennies, in the tin. Click to read. (The farm's news is the morning paper at home.)` };
    if (Math.abs(x + 0.5 - H.door.x) < 1 && y >= H.h - 2) return { title: 'Back to the square', sub: 'Walk down into the door.' };
    return { title: 'The Exchange', sub: 'The trading floor.' };
  }
  vaultInteractables() {
    const V = CZ.VAULT;
    return [{ kind: 'clock', near: { x: V.mine.x - 0.7, y: V.mine.y - 0.4, w: 1.4, h: 1.6 }, rect: [V.mine.x * 16 - 10, V.mine.y * 16 - 13, 20, 18], label: 'Your stand: Crash  (E: play)' },   // Build 209: only your stand
      ...V.bj.map((t, i) => { const st = CZ.bjSeat(i); return { kind: 'bj', table: i, near: { x: st.x - 0.8, y: st.y - 0.6, w: 1.6, h: 1.4 }, rect: [Math.round(Math.min(t.x * 16, st.x * 16 - 8)), Math.round(Math.min(t.y * 16 - 4, st.y * 16 - 12)), Math.round(Math.max((t.x + t.w) * 16, st.x * 16 + 8) - Math.min(t.x * 16, st.x * 16 - 8)), Math.round(Math.max((t.y + t.h) * 16, st.y * 16 + 2) - Math.min(t.y * 16 - 4, st.y * 16 - 12))], /* Build 738: the table and its seat, so it lights up like the stands */ label: `${CZ.BJ_TABLES[i].name}: blackjack, $${CZ.BJ_TABLES[i].min}–$${CZ.BJ_TABLES[i].max.toLocaleString('en-US')}  (E: sit down)` }; }),   // Build 213
      ...V.pachinko.map((x, i) => ({ kind: 'pk', m: i, near: { x: x - 0.6, y: 3, w: 1.2, h: 1.3 }, rect: [x * 16 - 10, 8, 20, 40], label: `Pachinko ${i + 1}  (E: play)` })),   // Build 214
      ...V.plinko.map((x, i) => ({ kind: 'plinko', m: i, near: { x: x - 0.6, y: 3, w: 1.2, h: 1.3 }, rect: [x * 16 - 10, 8, 20, 40], label: `Plinko ${i + 1}  (E: play)` })),   // Build 223
      { kind: 'pkc', near: { x: V.counter.x, y: V.counter.y, w: V.counter.w, h: 1.8 }, rect: [V.counter.x * 16, V.counter.y * 16 - 12, 48, 28], label: 'The ball counter  (E: cash balls)' },
      { kind: 'cashier', near: V.bar, rect: [V.bar.x * 16, 8, 48, 32], label: 'The lounge bar  (E: open)' }];   // Build 220
  }
  vaultInfo(x, y) {
    const V = CZ.VAULT, inR = (r, pad = 0) => x >= r.x - pad && x < r.x + r.w + pad && y >= r.y - 1 && y < r.y + r.h;
    if (Math.abs(x + 0.5 - V.mine.x) < 1 && y >= V.mine.y - 1 && y <= V.mine.y + 1) return { title: 'Your stand', sub: 'Crash: bet, watch the multiplier climb, and cash out before it crashes. Click to play.' };
    if (inR(V.board) || inR(V.lot)) return { title: 'Crash', sub: 'The balloon rises with the multiplier until the round crashes. Play from your stand at the end of the row.' };
    const d = V.desks.findIndex(q => Math.abs(x + 0.5 - q.x) < 1 && y >= q.y - 1 && y <= q.y + 1); if (d >= 0) { const B = CZ.CLOCK_BOTS[d]; return { title: B.name, sub: 'A regular at Crash. Bets most rounds; cashes out wherever takes them.' }; }
    if (x >= V.door.x - 1 && x < V.door.x + 1 && y < 3) return { title: 'Back to the cellar', sub: 'Walk up into the door.' };
    if (x >= V.bar.x && x < V.bar.x + V.bar.w && y <= V.bar.y + 1) return { title: 'The lounge bar', sub: 'Water, and the tally of what the casino has had from you. Click to open.' };
    for (let i = 0; i < V.bj.length; i++) { const t = V.bj[i], T = CZ.BJ_TABLES[i]; if (x >= t.x - 0.5 && x < t.x + t.w + 0.5 && y >= t.y - 1 && y <= t.y + t.h + 1) return { title: `${T.name}: blackjack`, sub: `$${T.min}–$${T.max.toLocaleString('en-US')} a hand. Closer to 21 than the dealer without going over. Sit in the empty seat in front.` }; }
    if (V.plinko.some(px => Math.abs(x + 0.5 - px) < 0.7) && y <= 3) return { title: 'Plinko', sub: 'Drop a ball through the pyramid of pins: the slot it lands in pays your bet times its number, up to ×1,000 at the edges. Click to play.' };   // Build 223
    if (V.pachinko.some(px => Math.abs(x + 0.5 - px) < 0.7) && y <= 3) return { title: 'Pachinko', sub: `Balls through the pins; the start pocket spins the reels, and three alike opens the gate. You hold ${CZ.pkState(this.state).balls} balls. Click to play.` };
    if (x >= V.counter.x && x < V.counter.x + V.counter.w && y >= V.counter.y - 1 && y <= V.counter.y + 1) return { title: 'The ball counter', sub: `Pachinko balls bought and cashed here, $${CZ.PK.ballValue} each. Click to open.` };
    if (V.pillars.some(q => Math.abs(x + 0.5 - q.x) < 0.6 && Math.abs(y + 0.5 - q.y) < 1.2)) return { title: 'A marble pillar', sub: '' };
    return null;
  }
  // Build 138: down to the Root Cellar and back up: a quick fade with the place changing in the dark
  // Build 143: walk into the door (or up the stairs) and you go: you walk on into it, smaller and darker as you go; the
  // dark, the place's name; then you come out at the other end, growing back to your size as you step off.
  useStairs(dir) {
    if (this.guest) { this.guest.link.send({ t: 'door', dir }); return; }   // Build 756: E at a door did nothing for a guest: their screen walks them in
    if (this.stairs || this.travelling || this.sleeping) return;
    if (this.coop?.visiting && (this.state.riding || this.coop.self?.ride) && this.state.market?.at) { this.ui.toast('Get off her first: E, and she waits in the square'); return; }   // Build 701 (Cillian: into the racecourse on horseback, a guest was stuck in the middle of the square)
    if (this.coop?.visiting) { const no = this.doorNo(dir); if (no) { const now = performance.now(); if (!(this.shutToast > now - 2500)) { this.shutToast = now; this.ui.toast(no, 'warn'); } return; } }   /* Build 750: a guest is turned away before the walk, not after it in the dark (Cillian: the cellar and the fish market) */
    if (this.coop?.visiting) { const p = this.state.player; this.ui.hideHover(); this.ui.closePanel(); p.sit = null; this.keys.clear(); this.stairs = { t: 0, dir, phase: 'in', from: { x: p.x, y: p.y }, start: { x: p.x, y: p.y }, to: this.stairsDoor(dir), done: false, remote: true }; this.sound.play('move'); return; }   // Build 289: the host takes a guest through the door   // Build 343: the guest walks into it on their own screen first; the host is asked in the dark
    if (this.state.carrying && !(this.state.carrying === 'birds' && /^butcher/.test(dir)) && !(this.state.carrying === 'thing' && S.isCask(this.state.carriedThing) && /^cave/.test(dir)) && !(this.state.carrying === 'thing' && this.state.carriedThing?.kind === 'tub' && /^fish/.test(dir))) { this.ui.toast(/^fish/.test(dir) ? 'Only a tub of fish comes in: put that down first' : 'Put down what you carry first'); return; }   /* 729: a tub of fish into the fish market */   /* 657: a cask goes up and down the cave's steps in your arms */
    if (this.state.hcart?.held && !this.state.market?.at) S.unhitchHcart(this.state, this.state.riding?.h);   // Build 805: no cart down the steps
    if (this.state.barrow?.held && this.state.market?.at) { this.state.barrow.held = false; this.state.barrow.doorDrop = true; }   // Build 331: the barrow waits in the square (708: the door took it, so it still comes home with you)
    if (this.state.forklift?.mounted && this.state.market?.at) { const F = this.state.forklift, p = this.state.player; F.mounted = false; F.x = p.x - 0.5; F.y = p.y - 0.5; }   // Build 474: so does the forklift
    if (this.state.riding && this.state.market?.at) { const s0 = this.state, r = S.dismountHorse(s0); if (r.ok) this.addFloat(r.float, s0.player.x, s0.player.y - 1.2, '#f6c453'); }   // Build 666: and a horse: she waits by the door
    { const shut = dir === 'down' && CZ.repBarred(this.state, 'cellar') ? CZ.barredWords('cellar') : dir === 'down' && !S.cellarOpen(this.state) ? S.lockWords('The Root Cellar', CONFIG.unlocks.cellar, this.state) : dir === 'hallIn' && !S.exchangeOpen(this.state) ? S.lockWords('The Exchange', CONFIG.unlocks.exchange, this.state) : null;   // Build 237: earned, not bought
      if (shut) { const now = performance.now(); if (!(this.shutToast > now - 2500)) { this.shutToast = now; this.ui.toast(shut); } return; } }
    const s = this.state, p = s.player, door = this.stairsDoor(dir);
    this.ui.hideHover(); this.ui.closePanel(); this.action = null; this.press = null; p.sit = null; this.keys.clear();
    this.stairs = { t: 0, dir, phase: 'in', from: { x: p.x, y: p.y }, to: door, done: false }; this.sound.play('move');
    if (dir === 'courseIn') { const s = this.state, told = s.told = s.told || {}; if ((told.standWay || 0) < 3) { told.standWay = (told.standWay || 0) + 1; this.stairs.msg = 'The stand is up through the open doorway between the counters: walk into it, then sit by a row to watch'; } }   // Build 509: the way to the stand, said the first three visits
  }
  // Build 750: why a door turns you away, or null; asked before the walk, on a guest's screen as on the host's
  doorNo(dir) {
    const s = this.state, c = s.carrying, t = s.carriedThing;
    if (c && !(c === 'birds' && /^butcher/.test(dir)) && !(c === 'thing' && S.isCask(t) && /^cave/.test(dir)) && !(c === 'thing' && t?.kind === 'tub' && /^fish/.test(dir))) return /^fish/.test(dir) ? 'Only a tub of fish comes in: put that down first' : 'Put down what you carry first';
    if (dir === 'down' && CZ.repBarred(s, 'cellar')) return CZ.barredWords('cellar');
    if (dir === 'down' && !S.cellarOpen(s)) return S.lockWords('The Root Cellar', CONFIG.unlocks.cellar, s);
    if (dir === 'hallIn' && !S.exchangeOpen(s)) return S.lockWords('The Exchange', CONFIG.unlocks.exchange, s);
    if (dir === 'vaultIn' && CZ.repBarred(s, 'vault')) return CZ.barredWords('vault');
    if (dir === 'vaultIn' && !CZ.vaultOpen(s)) return S.lockWords('The Vault', CONFIG.casino.vault.unlock, s);   /* Build 808 */
    if (dir === 'fishIn' && !S.fishOpen(s)) return 'The fish market is for fish farmers: it opens to you with the Fish group';
    return null;
  }
  // where a door's walk-in ends, for each way through
  stairsDoor(dir) {
    if (dir === 'storeIn') return { x: MARKET.icestore.door.x, y: MARKET.icestore.door.y - 0.5 }; if (dir === 'storeOut') return { x: STORE.door + 0.5, y: STORE.front + 0.2 };   // Build 452
    if (dir === 'caveDown') { const K = this.state.cave; return { x: K.site.x + 0.5, y: K.site.y + 0.45 }; } if (dir === 'caveUp') return { x: S.caveStairs.x + 0.5, y: CAVE.floor0 - 0.2 };   // Build 435
    if (dir === 'courseIn') return { x: MARKET.course.door.x, y: MARKET.course.door.y - 0.5 }; if (dir === 'courseOut') return CR.CONC.door;   // Build 484 (487: the concourse inside the stadium)
    if (dir === 'terraceUp') return CR.CONC.up; if (dir === 'paddockOut') return CR.CONC.padDoor; if (dir === 'terraceDown') return CR.COURSE.door; if (dir === 'paddockIn') return CR.COURSE.padIn;   // Build 487: out onto the terrace, or to the paddock, and back in
    return dir === 'butcherIn' ? { x: MARKET.butcher.door.x, y: MARKET.butcher.door.y - 0.5 } : dir === 'butcherOut' ? BU.BUTCHER.door : dir === 'fishIn' ? { x: MARKET.fishmkt.door.x, y: MARKET.fishmkt.door.y - 0.5 } : dir === 'fishOut' ? FMK.FISHMKT.door : dir === 'hallIn' ? { x: MARKET.exchange.door.x, y: MARKET.exchange.door.y - 0.5 } : dir === 'hallOut' ? HL.HALL.door : dir === 'down' ? MARKET.cellar.door : dir === 'vaultIn' ? CZ.CELLAR_VAULT_DOOR.at : dir === 'vaultOut' ? CZ.VAULT.door : CZ.CELLAR.door;
  }
  // Build 289: through a door: the place changes, and where you come out (for the stairs' walk, and for a guest straight away)
  stairsChange(dir) {
    if (dir === 'caveDown' || dir === 'caveUp') { const down = dir === 'caveDown', r = S.goCave(this.state, down); return { r, to: down ? S.caveFoot : S.caveUpFoot(this.state) }; }   // Build 435
    if (dir === 'storeIn') return { r: S.goStore(this.state), to: { x: STORE.door + 0.5, y: STORE.front - 1.2 } };   // Build 452
    if (dir === 'storeOut') return { r: S.leaveStore(this.state, { x: MARKET.icestore.door.x, y: MARKET.icestore.door.y - 0.3 }), to: MARKET.icestore.out };
    if (dir === 'courseIn') return { r: CR.goConcourse(this.state), to: CR.CONC.foot }; if (dir === 'courseOut') return { r: CR.leaveConcourse(this.state, { x: MARKET.course.door.x, y: MARKET.course.door.y - 0.3 }), to: MARKET.course.out };   // Build 484/487
    if (dir === 'terraceUp') return { r: CR.toTerrace(this.state), to: CR.COURSE.foot }; if (dir === 'paddockOut') return { r: CR.toTerrace(this.state, true), to: CR.COURSE.padFoot }; if (dir === 'terraceDown') return { r: CR.backInside(this.state), to: CR.CONC.upFoot }; if (dir === 'paddockIn') return { r: CR.backInside(this.state, true), to: CR.CONC.padFoot };   // Build 487
    const s = this.state, r = dir === 'butcherIn' ? BU.goButcher(s) : dir === 'butcherOut' ? BU.leaveButcher(s, { x: MARKET.butcher.door.x, y: MARKET.butcher.door.y - 0.3 }) : dir === 'fishIn' ? FMK.goFishMarket(s) : dir === 'fishOut' ? FMK.leaveFishMarket(s, { x: MARKET.fishmkt.door.x, y: MARKET.fishmkt.door.y - 0.3 }) : dir === 'hallIn' ? HL.goHall(s) : dir === 'hallOut' ? HL.leaveHall(s, { x: MARKET.exchange.door.x, y: MARKET.exchange.door.y - 0.3 }) : dir === 'down' ? CZ.goDown(s) : dir === 'vaultIn' ? CZ.goVault(s) : dir === 'vaultOut' ? CZ.leaveVault(s) : CZ.goUp(s, MARKET.cellar.door);
    return { r, to: dir === 'butcherIn' ? BU.BUTCHER.foot : dir === 'butcherOut' ? MARKET.butcher.out : dir === 'fishIn' ? FMK.FISHMKT.foot : dir === 'fishOut' ? MARKET.fishmkt.out : dir === 'hallIn' ? HL.HALL.foot : dir === 'hallOut' ? MARKET.exchange.out : dir === 'down' ? CZ.CELLAR.foot : dir === 'vaultIn' ? CZ.VAULT.foot : dir === 'vaultOut' ? CZ.CELLAR_VAULT_DOOR.out : MARKET.cellar.out };
  }
  // a guest at a door, on the host, as them: shut or not, then in (no walk: their screen fades on its own)
  guestStairs(dir) {
    const no = this.doorNo(dir); if (no) { this.guest?.link?.send({ t: 'stairsNo' }); return this.ui.toast(no, 'warn'); }   /* Build 808: one list of refusals for everyone (a guest could not take a cask down to the cave), and never a silent one */
    if (this.state.hcart?.held && !this.state.market?.at) S.unhitchHcart(this.state, this.state.riding?.h);
    if (this.state.barrow?.held && this.state.market?.at) { this.state.barrow.held = false; this.state.barrow.doorDrop = true; }   // Build 331: the barrow waits in the square (708: and comes home with you)
    const { r, to } = this.stairsChange(dir), p = this.state.player; if (r && r.ok === false) { this.guest?.link?.send({ t: 'stairsNo' }); if (r.msg) this.ui.toastRes(r); return; }   /* Build 750: and the guest's screen comes back out at once */   /* Build 701: a door that said no moves nobody (a guest on horseback was put down in the middle of the square) */ p.dir = this.faceWay(p, to, p.dir); p.x = to.x; p.y = to.y; p.sit = null; if (r?.msg) this.ui.toastRes(r); this.sound.play('move');
  }
  // Build 792 (Cillian, more than once: walking backwards through a door): you face the way you are moving, at every door, both ways
  faceWay(from, to, was = 'down') { const dx = to.x - from.x, dy = to.y - from.y; if (Math.abs(dx) < 0.02 && Math.abs(dy) < 0.02) return was; return Math.abs(dx) > 2 * Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy < 0 ? 'up' : 'down'; }
  updateStairs(dt) {
    const st = this.stairs, s = this.state, p = s.player, IN = 0.9, DARK = 1.9, OUT = 0.9, DK = /^(course|terrace|paddock)/.test(st.dir) ? 0.2 : 0.7; st.t += dt;   /* Build 748: DK: into the races' lit doorways you shrink away, not into a dark shape */
    const ease = k => k * k * (3 - 2 * k);
    if (st.t < IN) { const f = ease(st.t / IN); p.x = st.from.x + (st.to.x - st.from.x) * f; p.y = st.from.y + (st.to.y - st.from.y) * f; p.dir = this.faceWay(st.from, st.to, p.dir); this.moving = true; this.walkT = (this.walkT || 0) + dt; this.playerFx = { scale: 1 - 0.45 * f, dark: f * DK }; return; }
    if (st.remote && !st.done && st.t >= IN + 0.4) { st.done = true; st.asked = st.t; this.coop.input('stairs', { dir: st.dir }); }   // Build 343: a guest: the host is asked now, in the dark
    if (st.remote && !st.landed) {   // hold the dark until the host has moved them; refused or lost: back out where they were
      if (st.t > IN + DARK - 0.05) st.t = IN + DARK - 0.05; this.moving = false; this.playerFx = { scale: 0.55, dark: DK };
      if ((st.waited = (st.waited || 0) + dt) > 4) { Object.assign(p, st.start); this.stairs = null; this.playerFx = null; }
      return;
    }
    if (!st.remote && !st.done && st.t >= IN + 0.4) {   // in the dark: the place changes
      st.done = true; const { r, to } = this.stairsChange(st.dir); st.msg = r.msg;
      st.from = { x: p.x, y: p.y }; st.to = to;
    }
    if (st.t < IN + DARK) { this.moving = false; this.playerFx = { scale: 0.55, dark: DK }; return; }
    const f = Math.min(1, (st.t - IN - DARK) / OUT), e = ease(f); p.x = st.from.x + (st.to.x - st.from.x) * e; p.y = st.from.y + (st.to.y - st.from.y) * e; p.dir = this.faceWay(st.from, st.to, p.dir); this.moving = f < 1; this.walkT = (this.walkT || 0) + dt;
    this.playerFx = { scale: 0.55 + 0.45 * e, dark: DK * (1 - e) };
    if (f >= 1) { this.stairs = null; this.playerFx = null; this.moving = false; if (!st.remote) this.save(); if (st.msg) this.ui.toastRes(st); if (!st.remote && !this.coop?.visiting && CR.inConcourse(this.state)) this.startPodium(RA.pendingCup(this.state)); }   /* Build 542: a Cup waiting is presented on coming in */
  }
  // Build 138: what you can use in the cellar
  cellarInteractables() {
    const Cl = CZ.CELLAR, out = [];
    out.push({ kind: 'wheel', near: Cl.rail, rect: [Cl.wheel.x * 16, 0, 64, 48], label: 'The harvest wheel  (E: play)' });
    out.push({ kind: 'cashier', near: Cl.bar, rect: [Cl.bar.x * 16, 8, 48, 32], label: 'The bar  (E: open)' });
    out.push({ kind: 'basket', near: Cl.basket, rect: [Cl.basket.x * 16, Cl.basket.y * 16 - 4, 48, 34], label: 'The basket  (E: play)' });
    out.push({ kind: 'egg', near: Cl.egg, rect: [Cl.egg.x * 16, Cl.egg.y * 16 - 6, 48, 34], label: 'Rotten Egg  (E: play)' });   // Build 149
    out.push({ kind: 'roots', near: Cl.roots, rect: [Cl.roots.x * 16, Cl.roots.y * 16 - 8, 64, 38], label: 'Root war  (E: play)' });
    return out;
  }
  // Build 664: the forklift's click target, at the farm and at the market square (the square had none: no way on or off there, and it stayed behind)
  forkHit(s) { const F = s.forklift; if (F.mounted) return { kind: 'forklift', x: Math.round(F.x), y: Math.round(F.y), near: { x: s.player.x - 0.5, y: s.player.y - 0.5, w: 1, h: 1 }, rect: [Math.round(F.x * 16), Math.round(F.y * 16) - 4, 16, 20], label: s.market?.at ? 'Get off' : 'Get off  (E)' }; return { kind: 'forklift', x: Math.round(F.x), y: Math.round(F.y), near: { x: F.x, y: F.y, w: 1, h: 1 }, rect: [Math.round(F.x * 16), Math.round(F.y * 16) - 4, 16, 20], label: F.crates.length ? `Forklift · ${F.crates.length} on the forks. Get on` : F.thing?.kind === 'cattle' ? `Forklift · ${F.thing.bs?.length || 0} cattle on the forks. Get on` : 'Get on the forklift' }; }
  // Build 805: the horse cart: its box and wheel, as it stands
  hcartHit(s, it) { const H = s.hcart, side = H.face !== 'up' && H.face !== 'down'; return { kind: 'hcart', x: Math.floor(H.x), y: Math.floor(H.y - 0.1), near: { x: H.x - 0.9, y: H.y - 0.8, w: 1.8, h: 0.8 }, rect: [Math.round(H.x * 16) - (side ? 14 : 13), Math.round(H.y * 16) - 28, side ? 29 : 27, 29], label: H.held ? 'Let go of the cart' : s.barrow?.held ? 'Tip the barrow in' : s.riding ? 'Hitch the cart' : it && it.kind !== 'tool' ? 'Put it in the cart' : 'Horse cart  (E: open)' }; }
  barrowHit(s, it) { const b = s.barrow, bx = Math.round(b.x), by = Math.round(b.y); return { kind: 'barrow', x: bx, y: by, near: { x: b.x, y: b.y, w: 1, h: 1 }, rect: [Math.round((b.dx ?? b.x) * 16), Math.round((b.dy ?? b.y + 1 - 14 / 16) * 16), b.face === 'up' || b.face === 'down' ? 16 : 20, b.face === 'up' ? 26 : 14], label: b.held ? (it && it.kind !== 'tool' ? 'Put it in the barrow' : 'Let go of the barrow  (E: open)') : it && it.kind !== 'tool' ? 'Put it in the barrow' : 'Take the handles  (E: open)' }; }
  marketInteractables() {
    const s = this.state, it = this.hotbarItem(), out = [];
    if (HL.inHall(s)) return this.hallInteractables();   // Build 222
    if (CZ.inVault(s)) return this.vaultInteractables();   // Build 203
    if (CZ.inCellar(s)) return this.cellarInteractables();
    if (CR.inCourse(s)) return this.courseInteractables();   // Build 484
    if (CR.inConcourse(s)) return this.concInteractables();   // Build 487
    if (FMK.inFishMarket(s)) { const F = FMK.FISHMKT, ry = F.rows[F.mine], tub = s.carrying === 'thing' && s.carriedThing?.kind === 'tub' && s.carriedThing.fish?.length; return [{ kind: 'fishLots', near: { x: 1.5, y: ry - 1, w: 15.5, h: 3 }, rect: [2 * 16, ry * 16, 14.5 * 16, 14], label: tub && FMK.myLots(s).length < F.palletX.length ? 'Your pallets  (click: lay the fish out)' : 'Your pallets  (E: the auction)' }, { kind: 'auctioneer', near: { x: F.box.x - 1, y: F.box.y - 1.5, w: 2.5, h: 2.5 }, rect: [Math.round((F.box.x - 0.5) * 16), Math.round(F.box.y * 16) - 30, 16, 30], label: 'The auctioneer  (E: the auction)' }]; }   // Build 730
    if (BU.inButcher(s)) { const Bc = BU.BUTCHER.counter; return [{ kind: 'butcher', near: { x: Bc.x, y: Bc.y, w: Bc.w, h: 2 }, rect: [Bc.x * 16, (Bc.y + 1) * 16 - 26, Bc.w * 16, 26], label: 'The butcher  (E: open)' }]; }   // Build 333
    { const Cd = MARKET.course.door; out.push({ kind: 'courseGate', near: { x: Cd.x - 0.6, y: Cd.y - 0.5, w: 1.2, h: 1.5 }, rect: [Math.round((Cd.x - 1.1) * 16), Math.round(Cd.y * 16) - 30, 36, 30], label: 'The racecourse: walk in  (the stand, the tote, the entries)' }); }   // Build 479 (509: says what is inside)
    { const Fd = MARKET.fishmkt; out.push({ kind: 'fishDoor', near: { x: Fd.door.x - 0.7, y: Fd.door.y - 0.5, w: 1.4, h: 1.5 }, rect: [Math.round((Fd.door.x - 0.95) * 16), Math.round((Fd.y + Fd.h) * 16 - 36), 30, 34], label: 'The fish market  (walk in)' }); }   // Build 729
    { const Bd = MARKET.butcher; out.push({ kind: 'butcherDoor', near: { x: Bd.door.x - 0.5, y: Bd.door.y - 0.5, w: 1, h: 1.5 }, rect: [Math.round((Bd.door.x - 0.6) * 16), Math.round((Bd.y + Bd.h) * 16 - 40), 20, 38], label: "The butcher's  (walk in)" }); }
    if (S.hcartHere(s)) out.push(this.hcartHit(s, it));   // Build 805
    if (barrowHere(s)) out.push(this.barrowHit(s, it));   // Build 331
    if (forkHere(s)) out.push(this.forkHit(s));   // Build 664
    for (const [k, p] of (s.market.parked || []).entries()) out.push({ kind: 'phorse', k, x: Math.round(p.x), y: Math.round(p.y), near: { x: p.x - 0.5, y: p.y - 0.5, w: 1, h: 1 }, rect: [Math.round((p.x - 1) * 16), Math.round(p.y * 16) - 28, 32, 30], label: `${S.horseRef(s, p.h)} waits here. Get on` });   // Build 666
    { const c = s.market.cake, n = c && s.market.npcs.find(q => q.id === c.npc), R = n => [Math.round(n.x * 16) - 8, Math.round(n.y * 16) - 29, 16, 32]; if (n) out.push({ kind: 'cakeasker', near: { x: 9, y: 4, w: 3, h: 3 }, rect: R(n), label: `${c.order.who} would like a cake made  (E: hear it)` }); for (const q of s.market.npcs) { const w = q.cakeFor && q.phase === 'do' && S.cakeOrder(s, q.cakeFor); if (w) out.push({ kind: 'cakecollect', id: w.id, near: { x: 8, y: 4, w: 5.5, h: 3 }, rect: R(q), label: `${w.who} is here for the cake  (E: hand it over)` }); } }   // Build 836
    { const c = s.market.caller, n = c && s.market.npcs.find(q => q.id === c.npc); if (n) out.push({ kind: 'artcaller', near: { x: 9, y: 4, w: 3, h: 3 }, rect: [Math.round(n.x * 16) - 8, Math.round(n.y * 16) - 29, 16, 32], label: c.buy ? `${c.name} wants to buy ${isGood(c.key) ? `your ${titleOf(s, c.key).toLowerCase()}` : 'a picture'}  (E: hear the offer)` : `${c.name} has ${isGood(c.key) ? 'something' : 'a picture'} to sell  (E: look at it)` }); }   // Build 761
    for (const st of Object.values(MARKET.stalls)) {
      const near = { x: st.x, y: st.y, w: st.w, h: 2 };
      if (st.key === 'yours') out.push({ kind: 'stall', x: st.x, y: st.y, near: { x: st.x, y: st.y - 1, w: st.w, h: 3 }, rect: [st.x * 16, st.y * 16 - 2, st.w * 16, 16], label: M.sellable(it) ? 'Price it and put it out' : `Your stall · ${M.counterCount(s)} on the counter  (E: open)` });
      else out.push({ kind: 'merchant', key: st.key, x: st.x, y: st.y + 1, near, rect: [st.x * 16, st.y * 16 - 12, st.w * 16, 44], label: `${st.name}  (E: open)` });
    }
    M.stallsToday(s).forEach((d, i) => out.push({ kind: 'merchant', key: 'deco' + i, x: d.x, y: d.y + 1, near: { x: d.x, y: d.y, w: 2, h: 2 }, rect: [d.x * 16, d.y * 16 - 12, 32, 44], label: `${d.name}  (E: open)` }));
    { const Is = MARKET.icestore, st = s.icecream?.store; if (st?.open) out.push({ kind: 'storeDoor', near: { x: Is.door.x - 0.5, y: Is.door.y - 0.5, w: 1, h: 1.5 }, rect: [Math.round((Is.door.x - 0.6) * 16), Math.round((Is.y + Is.h) * 16 - 40), 20, 38], label: 'Your ice cream store  (walk in)' }); else out.push({ kind: 'iceplot', near: { x: Is.x, y: Is.y + 1, w: Is.w, h: Is.h }, rect: [Math.round(Is.x * 16), Math.round((Is.y + Is.h) * 16 - 40), 80, 40], label: st ? `Your ice cream store: open on day ${st.ready}` : s.icecream?.truck ? `To let: an ice cream store (${Math.min(s.icecream.sold || 0, CONFIG.kitchen.icecream.store.unlockTubs)} of ${CONFIG.kitchen.icecream.store.unlockTubs} tubs sold)  (E)` : 'To let' }); }   // Build 452
    if (s.icecream?.truck) { const K = MARKET.icetruck; out.push({ kind: 'icetruck', near: { x: K.x, y: K.y, w: K.w, h: K.h + 1 }, rect: [Math.round(K.x * 16), Math.round((K.y + K.h) * 16 - 44), 64, 44], label: (S.isIceCream(it) ? 'Into its freezer' : it?.kind === 'fuel' ? 'Fuel its freezer' : `Ice cream truck · ${S.truckTubs(s)} ${S.truckTubs(s) === 1 ? 'tub' : 'tubs'}`) + '  (E: open)' }); }   // Build 451
    const St = MARKET.store; out.push({ kind: 'mstore', near: { x: St.x, y: St.y, w: 1, h: 1 }, rect: [St.x * 16 - 1, (St.y + 1) * 16 - 15, 18, 15], label: (it && it.kind !== 'tool' ? 'Put away' : 'Tent chest') + '  (E: open)' });
    { const B = MARKET.computer; out.push({ kind: 'computer', near: { x: B.x, y: B.y, w: B.w, h: 1.4 }, rect: [Math.round(B.x * 16 - 1), Math.round((B.y + 1) * 16 - 28), 26, 28], label: 'The computer  (E: sit down)' }); }   // Build 760
    { const B = MARKET.board; out.push({ kind: 'townboard', near: { x: B.x, y: B.y, w: B.w, h: 1.2 }, rect: [Math.round(B.x * 16 - 1), Math.round((B.y + 1) * 16 - 32), 36, 32], label: 'The notice board  (E: read)' }); }   // Build 757
    const F = MARKET.fountain; out.push({ kind: 'fountain', near: F, rect: [F.x * 16, F.y * 16 - 4, F.w * 16, F.h * 16 + 4], label: it ? 'The fountain' : 'Drink' });
    if (!s.player.sit) MARKET.seats.forEach((q, bi) => out.push({ kind: 'seat', bench: bi, near: { x: q.x, y: q.y, w: q.w, h: 1 }, rect: [q.x * 16, (q.y + 1) * 16 - 16, q.w * 16, 16], label: 'Sit down' }));   // Build 127
    // Build 232: the Exchange has no click: you walk in at its door, as at the cellar
    const H = MARKET.homeSign; out.push({ kind: 'homesign', near: { x: H.x, y: H.y, w: 1, h: 1 }, rect: [H.x * 16 - 10, (H.y + 1) * 16 - 22, 36, 12], label: "Walk home  (an hour)" });
    return out;
  }
  // the pulsing outline round what the mouse is on (Build 154: the square and the cellar too, not just the farm)
  // Build 765 (Cillian: it should be clear the bed you click is the tree's top-left): a tree seed in hand over tilled soil shows the
  // tree faint on its 2×2, each bed green or red as it can or cannot take it, and the bed you point at marked with a corner
  treePlan(ctx, s, cx, cy, now) {
    const it = this.hotbarItem(), sp = it?.kind === 'seed' && s.species[it.species], x = this.mouse.tx, y = this.mouse.ty; if (!sp || s.market?.at || !S.isTreeSpecies(sp)) return false; const t = tileAt(s.world, x, y); if (!t?.tilled || t.crop || t.part) return false;
    const T = CONFIG.tile * CONFIG.scale, u = CONFIG.scale, near = S.inReach(s, x, y), px = x * T - cx, py = y * T - cy, all = S.treeFits(s, x, y);
    for (const [bx, by, b] of S.spanTiles(s, x, y)) { const ok = b && b.t === 'grass' && b.tilled && !b.crop && !b.part && !b.obj && !b.belt; ctx.fillStyle = ok ? 'rgba(140,200,90,0.35)' : 'rgba(217,69,61,0.45)'; ctx.fillRect(bx * T - cx + u, by * T - cy + u, T - 2 * u, T - 2 * u); }
    if (all) { const im = cropSprite(sp, 2, 0, false, false, 2); ctx.globalAlpha = 0.65 + 0.1 * Math.sin(now / 300); ctx.drawImage(im, px - CROP_OFF * u, py - CROP_OFF * u, im.width * u, im.height * u); ctx.globalAlpha = 1; }
    ctx.strokeStyle = all ? near ? 'rgba(255,241,184,0.95)' : 'rgba(255,241,184,0.45)' : 'rgba(217,69,61,0.95)'; ctx.lineWidth = 3; ctx.strokeRect(px + 2, py + 2, T * 2 - 4, T * 2 - 4);
    ctx.fillStyle = '#3b2314'; ctx.fillRect(px - 2 * u, py - 2 * u, 9 * u, 4 * u); ctx.fillRect(px - 2 * u, py - 2 * u, 4 * u, 9 * u); ctx.fillStyle = all ? '#f6c453' : '#e8705a'; ctx.fillRect(px - u, py - u, 7 * u, 2 * u); ctx.fillRect(px - u, py - u, 2 * u, 7 * u); return true;
  }
  outlineHit(ctx, hit, cx, cy, now) {
    const u = CONFIG.scale, [rx, ry, rw, rh] = hit.rect, pulse = 0.7 + 0.3 * Math.sin(now / 180);
    ctx.strokeStyle = `rgba(59,35,20,0.8)`; ctx.lineWidth = 2; ctx.strokeRect(rx * u - cx - 3, ry * u - cy - 3, rw * u + 6, rh * u + 6);
    ctx.strokeStyle = `rgba(255,241,184,${pulse.toFixed(2)})`; ctx.lineWidth = 3; ctx.strokeRect(rx * u - cx - 1.5, ry * u - cy - 1.5, rw * u + 3, rh * u + 3);
  }
  // Build 151: a stall shut for the night: a tarp tied down over the counter
  tarp(ctx, sx, sy, u) {
    ctx.fillStyle = '#4a5866'; ctx.fillRect(sx + 1 * u, sy + 10 * u, 30 * u, 16 * u); ctx.fillStyle = '#5a6a7a'; ctx.fillRect(sx + 1 * u, sy + 10 * u, 30 * u, 2 * u);
    ctx.fillStyle = '#3b4652'; for (const x of [8, 16, 24]) ctx.fillRect(sx + x * u, sy + 11 * u, u, 15 * u);   // its folds
    ctx.fillStyle = '#8c5a2b'; ctx.fillRect(sx + 1 * u, sy + 17 * u, 30 * u, u); ctx.fillRect(sx + 1 * u, sy + 23 * u, 30 * u, u);   // the ropes
  }
  cellarInfo(x, y) {
    const Cl = CZ.CELLAR, inR = (r, pad = 0) => x >= r.x - pad && x < r.x + r.w + pad && y >= r.y - 1 && y < r.y + r.h;
    if (inR(Cl.wheel) || inR(Cl.rail)) return { title: 'The harvest wheel', sub: 'Chips on a kind of crop, then spin. Click to play.' };
    if (inR(Cl.basket)) return { title: 'The basket', sub: 'Draw cards, cash out before a second pest spoils it. Click to play.' };
    if (inR(Cl.roots)) return { title: 'Root war', sub: 'Four crops, their roots fighting for the soil. Click to bet.' };
    if (inR(Cl.egg, 0.5)) return { title: 'Rotten Egg', sub: 'Hettie, Bram and Wren. Sell your crates, call the liars, and don\'t crack the rotten egg. Click to sit down.' };
    if (inR(Cl.bar)) return { title: 'The bar', sub: 'A drink, and the cashier\'s tally. Click to open.' };
    if (inR({ ...Cl.stairs, h: 3 })) return { title: 'Up to the market', sub: 'Walk up the stairs.' };
    { const D = CZ.CELLAR_VAULT_DOOR; if (inR({ ...D, h: 3 })) return CZ.vaultOpen(this.state) ? { title: 'The Vault', sub: 'High stakes, behind the iron door. The Auction: bid against the regulars for crates of produce. Walk up into the door.' } : { title: 'The Vault', sub: CZ.repBarred(this.state, 'vault') ? CZ.barredWords('vault') : `Shut to you. It opens to farms that have sold ${formatMoney(CONFIG.casino.vault.unlock)} in their life. Yours so far: ${formatMoney(this.state.lifetime || 0)}.` }; }   // Build 203
    return null;
  }
  concInfo(x, y) {
    const C1 = CR.CONC, inR = (r, pad = 0) => x >= r.x - pad && x < r.x + r.w + pad && y >= r.y - 1.5 && y < r.y + 1;
    if (inR(C1.entries)) return { title: 'Entries', sub: 'Enter a horse of yours for a race, ride her or hire a jockey; the standings and the jockeys. E to open.' };
    if (inR(C1.tote)) return { title: 'The tote', sub: RA.ownsHorse(this.state) ? 'Bets on the day\'s races. E to open.' : 'Bets on the day\'s races, for horse owners. E to open.' };
    if (inR(C1.bar)) return { title: 'The bar', sub: 'A bottle of ale. E to open.' };
    if (y < 2.9 && Math.abs(x - C1.up.x) < 1.2) return { title: 'To the stand', sub: 'Walk up into the doorway: out to the terrace, the seats and the track.' };
    if (y < 2.9 && Math.abs(x - C1.padDoor.x) < 1.2) return { title: 'To the start', sub: 'Walk up into the doorway: the walk to the gate, with a horse entered.' };
    if (y < 2.9 && x >= C1.board.x && x < C1.board.x + C1.board.w) return { title: 'The odds board', sub: 'The next race, its field and the prices: 7/2 means 7 won for every 2 staked, and the stake back, so it pays ×4.5. The last result under.' };   /* Build 531 */
    if (y > C1.h - 2 && Math.abs(x - C1.door.x) < 1.2) return { title: 'Out to the square', sub: 'Walk down into the door.' };
    return null;
  }
  courseInfo(x, y) {
    const C0 = CR.COURSE, St = C0.stand;
    if (y < C0.rail + 0.5) return { title: 'The track', sub: 'The home straight. Sit in the stand to watch a race run.' };
    if (x >= St.x0 && x < St.x1 && y >= St.rows[0] - 0.5 && y < St.rows[St.rows.length - 1] + 0.6) return { title: 'The stand', sub: x >= St.aisle.x0 && x < St.aisle.x1 ? 'The stair up the middle. E beside a row to sit.' : 'Rows of seats, most of them the town\'s. Stand beside a row and press E to take a free seat; any move gets you up.' };
    if (x >= C0.walk.x0 && x < C0.walk.x1) return { title: 'The walk to the start', sub: 'From the START door up to the gate onto the track, with your horse entered.' };
    if (y > C0.h - 2 && Math.abs(x - C0.door.x) < 1.2) return { title: 'Back inside', sub: 'Walk down into the door.' };
    if (y > C0.h - 2 && Math.abs(x - C0.padIn.x) < 1.2) return { title: 'The START door', sub: 'Back inside, by the bar.' };
    return null;
  }
  marketInfo(x, y) {
    { const Ce = MARKET.cellar; if (x >= Ce.x && x < Ce.x + Ce.w + 0.5 && y >= Ce.y - 1 && y < Ce.y + Ce.h + 1) return { title: 'The Root Cellar', sub: CZ.repBarred(this.state, 'cellar') ? CZ.barredWords('cellar') : S.cellarOpen(this.state) ? 'Steps down to the casino under the market. Open all hours. Walk up into the door.' : S.lockWords('Shut. The casino under the market', CONFIG.unlocks.cellar, this.state) }; }
    const s = this.state, F = MARKET.fountain;
    for (const st of Object.values(MARKET.stalls)) if (y >= st.y - 1 && y <= st.y + 1 && x >= st.x && x < st.x + st.w) {
      if (st.key === 'yours') return { title: 'Your stall', sub: `${M.counterCount(s)} on the counter. Shoppers buy what they like at full price and tip as they pass. Sold today: ${s.market.today.sold} for ${formatMoney(s.market.today.money)}. The chest in the back keeps stock between visits.` };
      return { title: st.name, sub: st.key === 'seeds' ? 'Seeds from elsewhere, three kinds a day, never what the catalogue has.' : 'Fuel, pipe, line and belt in your pocket now, at a markup.' };
    }
    if (x === MARKET.store.x && y === MARKET.store.y) return { title: 'Tent chest', sub: `${s.market.store.slots.filter(Boolean).length} / ${s.market.store.slots.length} slots. Stock you leave here waits for your next visit.` };
    if (x >= F.x && x < F.x + F.w && y >= F.y && y < F.y + F.h) return { title: 'The fountain', sub: 'Empty hands to drink.' };
    if (MARKET.seats.some(q => y === q.y && x >= q.x && x < q.x + (q.w || 1))) return { title: 'A bench', sub: x >= 20 ? 'A seat on the lane, looking at the butcher\'s.' : 'A seat looking at the fountain.' };
    { const Bd = MARKET.butcher; if (x >= Math.floor(Bd.x) && x < Bd.x + Bd.w && y >= Math.floor(Bd.y) && y < Bd.y + Bd.h) return { title: "The butcher's", sub: 'Birds bought whole or in pieces, cut to order. Walk in at the door.' }; }   // Build 343
    for (const d of M.stallsToday(s)) if (y >= d.y - 1 && y <= d.y + 1 && x >= d.x && x < d.x + 2) return { title: d.name, sub: d.sub };
    if (x === MARKET.homeSign.x && y === MARKET.homeSign.y) return { title: 'To the farm', sub: "An hour's walk back down the track." };
    { const Ex = MARKET.exchange; if (x >= Math.floor(Ex.x) && x < Ex.x + Ex.w && y >= Ex.y - 1 && y <= Ex.y + Ex.h) return { title: 'The Exchange', sub: S.exchangeOpen(s) ? `Shares, the Bank and the Treasury, under one roof. The market is ${EX.moodWord(s)}. Walk up into the door to go in.` : S.lockWords('Shut to you. Shares, the Bank and the Treasury: the Exchange', CONFIG.unlocks.exchange, s) }; }
    if (x >= MARKET.gate.x && x < MARKET.gate.x + MARKET.gate.w && y >= MARKET.gate.y0) return { title: 'The gate', sub: 'Shoppers come and go this way.' };
    if (M.paved(x, y)) return { title: 'The square', sub: M.marketOpen(s) ? 'Shoppers walk the round between 8 and 7 and buy as they pass your counter.' : 'Quiet: the market is shut.' };
    return { title: '' };
  }
  // The market scene: the square under the trees, the fountain, three stalls across the top, the shoppers on their round, you.
  // Build 92: drawn in front of you pushing toward the camera, behind you pushing away, beside you otherwise (Build 331:
  // where it is, the farm or the market square)
  // Build 474: the parked forklift, drawn where it is (the farm or the market square, like the barrow), what is on its forks with it
  pushForklift(ctx, s, cx, cy, drawables) {
    if (forkHere(s) && !s.forklift.mounted && s.forklift.by == null) { const F = s.forklift, u = CONFIG.scale; drawables.push({ y: F.y + 1, draw: () => { const left = F.face === 'left', fx0 = Math.round(F.x * T) - cx, fy0 = Math.round((F.y + 1) * T) - cy - 20 * u;
      const thingIcon = !!F.thing && F.thing.kind !== 'casks', PL = F.thing?.kind === 'casks' ? F.thing.bs : F.crates, drawThing = (x, y, w, h) => this.drawForkThing(ctx, s, F, x, y, w, h);   // Build 225: a machine left on the forks (Build 474: cattle each as theirs; 658: casks as crates)
      if (F.face === 'down' || F.face === 'up') { const crate = (i, y) => S.isCask(PL[i]) ? caskAt(ctx, PL[i], fx0 + 3.5 * u, y) : crateAt(ctx, crateSprite(S.dcrateCount(PL[i]) ? 1 : 0, true, S.isBin(PL[i]) ? 2 : S.crateSize(s)), fx0 + 3.5 * u, y, 9 * u, 8 * u);
        if (thingIcon) drawThing(fx0 + 2.5 * u, F.face === 'up' ? fy0 - 8 * u : fy0 + 8 * u, 11 * u, 11 * u);
        if (F.face === 'up') for (let i = 0; i < PL.length; i++) crate(i, fy0 - 5 * u - i * 5 * u);
        ctx.drawImage(forkliftSprite(F.face), fx0, fy0, T, 20 * u);
        if (F.face === 'down') { ctx.drawImage(forkliftMastSprite(), fx0, fy0, T, 20 * u); for (let i = 0; i < PL.length; i++) crate(i, fy0 + 11 * u - i * 6 * u); }
        return; }
      drawFacing(ctx, forkliftSprite(), fx0, fy0, T, 20 * u, left); if (thingIcon) drawThing(Math.round(F.x * T) - cx + (left ? -5 : 10) * u, Math.round((F.y + 1) * T) - cy - 12 * u, 11 * u, 11 * u); for (let i = 0; i < PL.length; i++) { if (S.isCask(PL[i])) caskAt(ctx, PL[i], Math.round(F.x * T) - cx + (left ? -4 : 11) * u, Math.round((F.y + 1) * T) - cy - 8 * u - i * 6 * u); else crateAt(ctx, crateSprite(S.dcrateCount(PL[i]) ? 1 : 0, true, S.isBin(PL[i]) ? 2 : S.crateSize(s)), Math.round(F.x * T) - cx + (left ? -4 : 11) * u, Math.round((F.y + 1) * T) - cy - 8 * u - i * 6 * u, 9 * u, 8 * u); } } }); }
  }
  drawForkThing(ctx, s, F, x, y, w, h) {   // Build 474: a machine as its icon; cattle each as theirs, up to three on the forks
    const u = CONFIG.scale; if (F.thing.kind === 'casks') { const bs = F.thing.bs || [], step = Math.round(h * 0.78); for (let k = 0; k < bs.length; k++) ctx.drawImage(caskIcon(S.caskFull(bs[k]) ? bs[k].colours : null, !S.caskFull(bs[k])), x, y - k * step, w, h); return; }   /* Build 657 (658: stacked straight up, Cillian: not diagonally) */
    if (F.thing.kind !== 'cattle') { const im = itemSprite({ kind: F.thing.kind, level: F.thing.level || 0, qty: 1 }, s.species); if (im) ctx.drawImage(im, x, y, w, h); return; }   // Build 619: a thing with no picture draws nothing, never a crash
    const bs = F.thing.bs || [], kind = 'cattle'; for (let k = bs.length - 1; k >= 0; k--) ctx.drawImage(itemSprite({ kind, level: bs[k].look || 0, qty: 1 }, s.species), x + k * 2 * u, y - k * 3 * u, w, h);   // Build 477: horses too
  }
  // Build 805: the horse cart where it stands, or behind the horse pulling it (a friend's where their figure is this frame);
  // while a barrow is tipped into it, the crops go across in an arc and its heap comes up under them
  pushHcart(ctx, s, cx, cy, drawables) {
    const P = s.hcart && !this.title && this.coop?.others().find(q => q.crt && q.place !== 'road'), me = !P && s.hcart && (this.coop?.visiting ? s.hcart.by === this.coop.slot : s.hcart.held); if (!P && !S.hcartHere(s)) return;
    const H = P ? { ...s.hcart } : s.hcart, who = P || (me ? s.player : null); if (who) S.placeHcart(H, who);
    const u = CONFIG.scale, view = H.face === 'up' || H.face === 'down' ? H.face : 'side', flip = H.face === 'left', X = Math.round(H.x * T) - cx, Y = Math.round(H.y * T) - cy, tip = this.tipNow(s);
    let level = S.hcartLevel(H); if (tip && tip.f > 0.5) level = Math.max(level, Math.min(3, 1 + Math.floor((S.hcartUsed(H) + s.barrow.slots.slots.filter(Boolean).length - 1) / 4)));
    const turn = view === 'side' ? ((Math.floor(H.x * 16 / 3) * (flip ? -1 : 1)) % 4 + 4) % 4 : 0, C = hcartSprite(view, level, turn, !!who);
    drawables.push({ y: who ? who.y + (H.face === 'up' ? 0.002 : -0.002) : H.y, draw: () => drawFacing(ctx, C.c, X - (flip ? C.c.width - C.ax : C.ax) * u, Y - C.gy * u, C.c.width * u, C.c.height * u, flip) });
    if (tip && s.barrow) { const [a, b] = TIP.pour, B = tip.b, left = B.face === 'left', items = B.slots.slots.filter(Boolean), sx = (B.dx * 16 + (left ? 1 : 19)) * u - cx, sy = (B.dy * 16 + 4) * u - cy, ex = X, ey = Y - 24 * u, N = 14;
      drawables.push({ y: 1e6, draw: () => { for (let i = 0; i < N; i++) { const t0 = a + (b - a) * 0.62 * i / (N - 1), k = (tip.f - t0) / ((b - a) * 0.38); if (k <= 0 || k >= 1) continue; const src = itemSprite(items[i % items.length], s.species); if (!src) continue; const im = cropBit(midColour(src)); const x = sx + (ex + ((i * 5) % 11 - 5) * u - sx) * k, y = sy + (ey - sy) * k - Math.sin(Math.PI * k) * 15 * u; ctx.drawImage(im, Math.round((x + cx) / u) * u - cx - 3 * u, Math.round((y + cy) / u) * u - cy - 3 * u, im.width * u, im.height * u); } } }); }
  }
  // the barrow being tipped, if one is: how far along (0 to 1) and the barrow as it is drawn
  tipNow(s) {
    if (!s.barrow || this.title) return null; const B = s.barrow, V = this.coop?.visiting, P = this.coop?.others().find(q => q.bar && q.place !== 'road'), mine = V ? B.by === this.coop.slot : B.held;
    const a = P ? liveAct(P.act) : mine ? (V ? liveAct(this.coop.selfNow?.act) : this.action) : null; if (a?.type !== 'tip') return null;
    const b = { ...B }; placeBarrow(b, P ? { x: P.x, y: P.y, dir: P.dir === 'left' ? 'left' : 'right' } : { x: s.player.x, y: s.player.y, dir: a.x + 0.5 < s.player.x ? 'left' : 'right' }); return { f: Math.min(1, a.t / a.dur), b };
  }
  pushBarrow(ctx, s, cx, cy, drawables) {
    // Build 789 (Cillian: a friend's barrow lagged behind them): theirs goes where their figure is this frame, not where the last copy of the farm had it
    const P = s.barrow && !this.title && this.coop?.others().find(q => q.bar && q.place !== 'road'); if (!P && !barrowHere(s)) return;
    { const tp = this.tipNow(s); if (tp) { const u = CONFIG.scale, B = tp.b, left = B.face === 'left', C = barrowTip(tipTilt(tp.f), tp.f < 0.6 && B.slots.slots.some(Boolean)), wx = Math.round((B.dx * 16 + (left ? 4 : 16)) * u) - cx, wy = Math.round((B.dy * 16 + 13) * u) - cy; drawables.push({ y: (P || s.player).y + 0.001, draw: () => drawFacing(ctx, C.c, wx - (left ? C.c.width - C.ax : C.ax) * u, wy - C.gy * u, C.c.width * u, C.c.height * u, left) }); return; } }   // Build 805: going over on its wheel
    if (!P && s.barrow.held && s.barrow.dx == null) placeBarrow(s.barrow, s.player);   // just arrived with it: in your hands, the way you face
      const b = P && !this.coop.visiting ? { ...s.barrow } : s.barrow; if (P) placeBarrow(b, P);
      const u = CONFIG.scale, full = b.slots.slots.some(Boolean), face = b.face || 'right', side = face === 'left' || face === 'right', view = side ? 'side' : face;
      if (b.dx == null) { b.dx = b.x + 0.5 - BARROW_W[view] / 32; b.dy = b.y + 1 - BARROW_H[view] / 16; }
      const sortY = P ? P.y + (face === 'down' ? 0.001 : -0.001) : b.held ? s.player.y + (face === 'down' ? 0.001 : -0.001) : b.dy + (BARROW_H[view] - 3) / 16;
      drawables.push({ y: sortY, draw: () => drawFacing(ctx, barrowViewSprite(view, !!P || !!b.held || b.by != null, full), Math.round(b.dx * T) - cx - u, Math.round(b.dy * T) - cy - u, (BARROW_W[view] + 2) * u, (BARROW_H[view] + 2) * u, face === 'left') });
  }
  // Build 333: inside the butcher's: the tiled floor, white walls, the price board, the cold room's door, the counter with
  // its glass case and the butcher behind it, a block with a cleaver in it at the back
  // Build 484: the racecourse: the home straight along the top behind its rail, the stand facing it, the office desk in the
  // yard, the paddock and its gate at the right, the way out below
  renderCourse(now) {
    // Build 487: the terrace, out through the concourse: the stand's five rows under the back wall, most seats taken by the town,
    // the home straight beyond the rail, the paddock at the right, the two doors back inside below
    const ctx = this.ctx, s = this.state, u = CONFIG.scale, C0 = CR.COURSE, W = C0.w, Hh = C0.h, cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    const X = x => x * T - cx, Y = y => y * T - cy, img = (im, x, y, w = im.width, h = im.height) => ctx.drawImage(im, Math.round(x), Math.round(y), w * u, h * u);
    const wood = '#8a6238', woodLo = '#64452a', cream = '#f1e6d2', ink = '#2b2420', slate = '#55606a', slateHi = '#7a858f', conc = '#9a948a', concHi = '#b3ada2', concLo = '#7c766c';
    ctx.fillStyle = '#16120e'; ctx.fillRect(0, 0, this.vw, this.vh);
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) ctx.drawImage(grassTile((x * 7 + y * 13) % 6), X(x), Y(y), T, T);
    for (let y = 10; y < Hh - 1; y++) for (let x = 1; x < W - 1; x++) ctx.drawImage(cobbleTile((x * 5 + y * 3) % 4), X(x), Y(y), T, T);   // the walk behind the stand, door to door
    for (let y = 3; y < 11; y++) for (const x of [1, 2, 3, 29, 30]) ctx.drawImage(cobbleTile((x * 5 + y * 3) % 4), X(x), Y(y), T, T);   // the aisles up either end
    ctx.fillStyle = '#c9a86a'; ctx.fillRect(X(0), Y(0), W * T, Math.round(C0.rail * T)); ctx.fillStyle = '#bf9d5e'; for (let x = 0; x < W * 16; x += 16) ctx.fillRect(X(0) + x * u, Y(0), 2 * u, Math.round(C0.rail * T));   // the home straight
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; for (let k = 1; k < 6; k++) { const yy = Y(0) + Math.round(C0.rail * T * k / 6); for (let x = 0; x < W * T; x += 12 * u) ctx.fillRect(X(0) + x, yy, 6 * u, u); }   // the lanes
    ctx.fillStyle = '#f4f0e6'; ctx.fillRect(X(0), Y(C0.rail) - 2 * u, W * T, 2 * u); for (let x = 0.5; x < W; x += 2) { ctx.fillStyle = ink; ctx.fillRect(X(x) - u, Y(C0.rail) - 8 * u, 2 * u, 8 * u); ctx.fillStyle = '#f4f0e6'; ctx.fillRect(X(x) - u, Y(C0.rail) - 9 * u, 2 * u, u); if (x % 6 === 0.5) { ctx.fillStyle = ['#b8322a', '#2b4f9e', '#f0c040'][Math.round(x / 6) % 3]; ctx.fillRect(X(x) + u, Y(C0.rail) - 16 * u + Math.round(Math.sin(now / 400 + x)) * u, 6 * u, 4 * u); ctx.fillStyle = ink; ctx.fillRect(X(x) - u, Y(C0.rail) - 17 * u, 2 * u, 9 * u); } }   // the rail, flags along it
    ctx.fillStyle = '#3e6330'; ctx.fillRect(X(0), Y(0) - 8 * u, W * T, 8 * u);   // the far hedge
    { const st = C0.stand, A = st.aisle, x0 = X(st.x0) - 8 * u, w = (st.x1 - st.x0) * T + 16 * u, wallY = Y(C0.back - 0.6), wallH = Y(C0.back + 0.7) - wallY;   // the terrace: concrete steps, a row a step, the rail at the front
      ctx.fillStyle = conc; ctx.fillRect(x0, Y(st.front), w, wallY - Y(st.front)); for (const yy of st.rows) { ctx.fillStyle = concLo; ctx.fillRect(x0, Y(yy) + 12 * u, w, 2 * u); ctx.fillStyle = concHi; ctx.fillRect(x0, Y(yy) - 10 * u, w, u); }
      ctx.fillStyle = concHi; ctx.fillRect(X(A.x0), Y(st.front), (A.x1 - A.x0) * T, wallY - Y(st.front) + wallH); ctx.fillStyle = concLo; for (let y = Y(st.front) + 6 * u; y < wallY + wallH; y += 8 * u) ctx.fillRect(X(A.x0) + 2 * u, y, (A.x1 - A.x0) * T - 4 * u, u); ctx.fillStyle = '#f0c040'; ctx.fillRect(X(A.x0) + u, Y(st.front), u, wallY - Y(st.front) + wallH); ctx.fillRect(X(A.x1) - 2 * u, Y(st.front), u, wallY - Y(st.front) + wallH);   // Build 488: the stair up the middle, its steps and yellow edges
      ctx.fillStyle = '#f4f0e6'; ctx.fillRect(x0, Y(st.front) - u, w, 2 * u); for (let x = st.x0; x <= st.x1; x += 2) if (x < A.x0 || x > A.x1) ctx.fillRect(X(x) - u, Y(st.front) - 6 * u, 2 * u, 6 * u);
      for (const [wx, ww] of [[x0 - 4 * u, X(A.x0) - x0 + 4 * u], [X(A.x1), x0 + w + 4 * u - X(A.x1)]]) { ctx.fillStyle = slate; ctx.fillRect(wx, wallY, ww, wallH); ctx.fillStyle = slateHi; ctx.fillRect(wx, wallY, ww, 2 * u); ctx.fillStyle = '#3e474f'; ctx.fillRect(wx, wallY + wallH - 2 * u, ww, 2 * u); }   // the back wall, the stair through it
      for (let x = st.x0; x <= st.x1; x += 5) if (x < A.x0 || x >= A.x1) { ctx.fillStyle = concLo; ctx.fillRect(X(x) - 2 * u, Y(st.front) + 2 * u, 4 * u, wallY - Y(st.front) - 2 * u); } }   // the stanchions
    const drawables = [];   // Build 532: declared up here, the scoreboard being the first of them
    drawables.push({ y: C0.back - 0.05, draw: () => { const B0 = C0.board, M = RA.meeting(s), next = M.find(c => !c.ran), on = this.raceOn(), bw = B0.w * T, bx = X(B0.x), by = Y(C0.back) - 18 * u;   // the scoreboard, up on the back wall: the race on, its clock, or the next (Build 532: the second line turns between the word, the card and an announcement)
      ctx.fillStyle = ink; ctx.fillRect(bx - 2 * u, by - 2 * u, bw + 4 * u, 26 * u); ctx.fillStyle = '#1f2e28'; ctx.fillRect(bx, by, bw, 22 * u); ctx.fillStyle = '#f0c040'; ctx.fillRect(bx, by, bw, u);
      const l1 = on ? (on.t < 0 ? `${on.name.toUpperCase()}  OFF IN ${Math.max(0, Math.ceil(-on.t - 3))}` : on.done ? `${on.name.toUpperCase()}  RUN` : `${on.name.toUpperCase()}  RUNNING`) : next ? `${next.when}  ${next.name.toUpperCase()}  ${next.len} LENGTHS  ${next.going.toUpperCase()}` : RA.meetingOn(s) ? 'RACING OVER FOR TODAY' : `NO MEETING TODAY  NEXT IN ${RA.nextMeetingIn(s)} DAY${RA.nextMeetingIn(s) === 1 ? '' : 'S'}`, l2 = on ? (on.t >= 0 && !on.done ? RA.raceCall(on, Math.floor(on.t / 2.5)) : on.done ? `WON BY  ${(on.horses.slice().sort((a, b) => a.done - b.done)[0]?.name || '').toUpperCase()}` : 'AT THE POST') : next ? `OFF ${this.raceIn(next)}  PURSE $${next.purse}` : 'THE STAND IS OPEN';
      const l3 = RA.meetingOn(s) ? `CARD  ${M.map(r => `${r.name.toUpperCase().replace(/^THE /, '')}${r.ran ? ' RUN' : r === next ? ' NEXT' : ''}`).join('  ·  ')}` : `A MEETING EVERY OTHER DAY  NEXT IN ${RA.nextMeetingIn(s)} DAY${RA.nextMeetingIn(s) === 1 ? '' : 'S'}`;
      const last = RA.ensureRaces(s).results[0], ann = [next ? `GOING ${next.going.toUpperCase()}  ${next.field.length} RUNNERS  PURSE $${next.purse}` : 'THANK YOU FOR COMING', `THE BAR IS OPEN INSIDE  A MUG OF ALE $${CR.COURSE.ale.price}`, last ? `LAST RESULT  ${(last.winner || '').toUpperCase()}${last.horse ? `  YOURS ${RA.placeWord(last.place).toUpperCase()}` : ''}` : 'BETS AT THE TOTE INSIDE  OWNERS ONLY', next ? `RACES AT ${RA.timesLine().toUpperCase()}` : 'MIND THE RAIL  NO ONE ON THE TRACK'], l4 = ann[Math.floor(performance.now() / 6000) % ann.length];
      const f3 = Math.max(1, u - 2), turn = on ? 0 : Math.floor(performance.now() / 6000) % 3, line2 = turn === 1 ? l3 : turn === 2 ? l4 : l2;   // a race on: its own word stays; else the word, the card and an announcement take turns
      drawText(ctx, l1, bx + 6 * u, by + 4 * u, '#e9c25a', f3); drawText(ctx, line2, bx + 6 * u, by + 13 * u, turn === 1 ? '#cfd8c6' : '#f5e6c3', f3); } });   // Build 532: drawn at the wall's depth, in front of the back row (it hid behind the crowd)
    { const Wk = C0.walk, x0 = X(Wk.x0), x1 = X(Wk.x1), top = Y(C0.rail) - 2 * u, bot = Y(Hh - 1);   // Build 490: the walk to the start: sand between two white rails, from the paddock door up through the track rail
      ctx.fillStyle = '#c9a86a'; ctx.fillRect(x0, top, x1 - x0, bot - top); ctx.fillStyle = '#bf9d5e'; for (let y = top + 8 * u; y < bot; y += 16 * u) ctx.fillRect(x0 + 4 * u, y, x1 - x0 - 8 * u, 2 * u);
      for (const rx of [x0 + 2 * u, x1 - 4 * u]) { ctx.fillStyle = '#f4f0e6'; ctx.fillRect(rx, top + 6 * u, 2 * u, bot - top - 6 * u); for (let y = top + 6 * u; y < bot; y += 12 * u) { ctx.fillStyle = ink; ctx.fillRect(rx - u, y - 4 * u, 4 * u, 6 * u); ctx.fillStyle = '#f4f0e6'; ctx.fillRect(rx - u, y - 5 * u, 4 * u, u); } } }
    ctx.fillStyle = slate; ctx.fillRect(X(0), Y(Hh - 1) - 4 * u, W * T, T + 4 * u); ctx.fillStyle = slateHi; ctx.fillRect(X(0), Y(Hh - 1) - 4 * u, W * T, 2 * u);   // the building's back: the two doors in it
    for (const [d, word] of [[C0.door, 'INSIDE'], [C0.padIn, 'THE START']]) { const f = Math.max(1, u - 2), w = textWidth(word, f) + 8 * u; const sx = X(d.x) + 19 * u, sy = Y(Hh - 1) + 2 * u; ctx.fillStyle = cream; ctx.fillRect(sx, sy, w, 10 * u); ctx.fillStyle = ink; ctx.fillRect(sx, sy, w, u); drawText(ctx, word, sx + 4 * u, sy + 3 * u, ink, f); }   /* Build 748: on the wall beside the door (it stood on the floor above it, and you walked through it) */
    for (const yy of C0.stand.rows) { const A = C0.stand.aisle; drawables.push({ y: yy + 0.6, draw: () => { img(longBenchSprite('up', (A.x0 - C0.stand.x0) * 16), X(C0.stand.x0), Y(yy + 0.6) - 16 * u); img(longBenchSprite('up', (C0.stand.x1 - A.x1) * 16), X(A.x1), Y(yy + 0.6) - 16 * u); } }); }   // the stand's benches, either side of the stair
    for (const q of CR.seatsOf()) { const c = CR.crowdAt(q.x, q.y, q.row, S.dayOf(s), RA.crowdFill(s)); if (c) drawables.push({ y: q.y, draw: () => ctx.drawImage(villagerSprite(c.look, 'up', 0), Math.round(X(q.x) - T / 2), Math.round(Y(q.y)) - PLAYER_H * u + 3 * u, T, PLAYER_H * u) }); }   // the crowd
    { const e = this.myEntry(), E = e ? RA.entrant(s, e.i) : null; if (E) {   // Build 490: the entered horse waits at the gate with her groom, and her jockey if one is hired
        const hx = C0.gate.x, hy = C0.gate.y + 1.3, im = horseSprite(E.h.look || 0, 0, 'mare'); drawables.push({ y: hy, draw: () => { ctx.save(); ctx.translate(Math.round(X(hx)), 0); ctx.scale(-1, 1); ctx.drawImage(im, -(im.width / 2) * u, Math.round(Y(hy)) - (im.height - 1) * u, im.width * u, im.height * u); ctx.restore(); } });   // Build 503: her own size
        drawables.push({ y: hy + 0.6, draw: () => ctx.drawImage(villagerSprite(9, 'up', 0), Math.round(X(hx - 0.55) - T / 2), Math.round(Y(hy + 0.6)) - PLAYER_H * u + 3 * u, T, PLAYER_H * u) });
        if (e.jockey) { const jx = hx + 0.55, jy = hy + 0.6; drawables.push({ y: jy, draw: () => { ctx.drawImage(playerSprite('up', 0, 'idle'), Math.round(X(jx) - T / 2), Math.round(Y(jy)) - PLAYER_H * u + 3 * u, T, PLAYER_H * u); ctx.fillStyle = '#f0c040'; ctx.globalAlpha = 0.8; ctx.fillRect(Math.round(X(jx)) - 4 * u, Math.round(Y(jy)) - 13 * u, 8 * u, 6 * u); ctx.globalAlpha = 1; } }); } } }
    drawables.push({ y: C0.gate.y + 0.4, draw: () => img(raceGateSprite(!!this.myEntry()), X(C0.gate.x) - 18 * u, Y(C0.gate.y + 0.4) - 30 * u) });   // the paddock gate, open when a horse is entered
    img(hallDoorSprite(/^terrace/.test(this.stairs?.dir || '')), X(C0.door.x) - 16 * u, Y(Hh - 1)); img(hallDoorSprite(/^paddock/.test(this.stairs?.dir || '')), X(C0.padIn.x) - 16 * u, Y(Hh - 1));   /* Build 748: open both ways, coming out too (Cillian: you came out of a shut door) */
    { const f = Math.max(1, u - 2), t = 'TO THE START', tx = X(C0.gate.x) - Math.round(textWidth(t, f) / 2); ctx.fillStyle = cream; ctx.fillRect(tx - 3 * u, Y(C0.rail) + 2 * u, textWidth(t, f) + 6 * u, 9 * u); ctx.fillStyle = ink; ctx.fillRect(tx - 3 * u, Y(C0.rail) + 2 * u, textWidth(t, f) + 6 * u, u); drawText(ctx, t, tx, Y(C0.rail) + 4 * u, ink, f); }   // Build 488: the sign over the gate
    const { p, px, py } = this.pushPlayer(ctx, s, cx, cy, now, drawables);
    this.pushOthers(ctx, s, cx, cy, now, drawables);
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();
    if (this.hit && this.mouse.inside && !this.ui.openPanel) this.outlineHit(ctx, this.hit, cx, cy, now);
    this.renderOverlay(ctx, s, cx, cy, now, p, px, py, { w: W, h: Hh });
  }
  courseInteractables() {
    const s = this.state, C0 = CR.COURSE, out = [], e = this.myEntry();
    out.push({ kind: 'paddockGate', near: { x: C0.gate.x - 1, y: C0.gate.y - 0.5, w: 2, h: 1.6 }, rect: [Math.round((C0.gate.x - 1.1) * 16), Math.round(C0.gate.y * 16) - 24, 36, 30], label: e ? `Her race goes off at ${RA.meeting(s).find(q => q.id === e.raceId)?.when || ''}: be here and you ride her  (E)`: 'The start gate: enter a race at the counter inside first' });
    if (!CR.isSeated(s.player)) { const st = C0.stand, rect = [st.x0 * 16, Math.round(st.rows[0] * 16) - 8, (st.x1 - st.x0) * 16, Math.round((st.rows[st.rows.length - 1] - st.rows[0] + 1) * 16)]; out.push({ kind: 'stand', near: { x: st.x0, y: st.front, w: st.x1 - st.x0, h: 0.8 }, rect, label: 'The stand: take a seat and watch  (click)' }); out.push({ kind: 'stand', near: { x: st.x0, y: C0.back + 0.7, w: st.x1 - st.x0, h: 0.8 }, rect, label: 'The stand: up the stair to a seat  (click)' }); out.push({ kind: 'stand', near: { x: st.aisle.x0, y: st.front, w: st.aisle.x1 - st.aisle.x0, h: C0.back - st.front }, rect, label: 'The stand: click a row to sit  (any move gets you up)' }); }
    return out;
  }
  // Build 487: the concourse, inside the stadium: the odds board on the back wall, the entries counter, the tote's windows, the
  // bar, and the two doors out at the top
  renderConcourse(now) {
    const ctx = this.ctx, s = this.state, u = CONFIG.scale, C1 = CR.CONC, W = C1.w, Hh = C1.h, cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    const X = x => x * T - cx, Y = y => y * T - cy, img = (im, x, y, w = im.width, h = im.height) => ctx.drawImage(im, Math.round(x), Math.round(y), w * u, h * u);
    const ink = '#2b2420', cream = '#f1e6d2', wood = '#8a6238', woodHi = '#a87c4c', woodLo = '#64452a', brass = '#c9a24a';
    ctx.fillStyle = '#16120e'; ctx.fillRect(0, 0, this.vw, this.vh);
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) img(y < 2 && x > 0 && x < W - 1 ? hallWallTile(y, x) : x === 0 || x === W - 1 || y === Hh - 1 || y < 2 ? hallEdgeTile(x + y) : hallFloorTile(x, y), X(x), Y(y));
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(X(1), Y(2), (W - 2) * T, 3 * u);
    for (const [d, word, open] of [[C1.up, 'TO THE STAND', /^terraceUp/.test(this.stairs?.dir || '')], [C1.padDoor, 'TO THE START', /^paddockOut/.test(this.stairs?.dir || '')]]) {   // the doorways out: daylight in them
      ctx.fillStyle = ink; ctx.fillRect(X(d.x) - 14 * u, Y(0.3), 28 * u, Y(2.2) - Y(0.3)); { const nt = RDR.nightAlpha(S.hourOf(s)) / 0.62, mix = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * nt)).join(',')})`;   /* Build 701 (Cillian: so bright, even at night): the light outside, soft by day, dark at night */ ctx.fillStyle = mix(open ? [150, 172, 186] : [124, 146, 160], [30, 38, 56]); ctx.fillRect(X(d.x) - 12 * u, Y(0.3) + 2 * u, 24 * u, Y(2.2) - Y(0.3) - 2 * u); ctx.fillStyle = mix([78, 104, 62], [24, 34, 26]); ctx.fillRect(X(d.x) - 12 * u, Y(1.6), 24 * u, Y(2.2) - Y(1.6)); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(X(d.x) - 12 * u, Y(0.3) + 2 * u, 24 * u, 3 * u); }
      { const f = Math.max(2, u - 1), tw = textWidth(word, f), by = Y(0.3) + 3 * u;   /* Build 531: a size up (Cillian: text unclear) */ ctx.fillStyle = ink; ctx.fillRect(X(d.x) - Math.round(tw / 2) - 5 * u, by, tw + 10 * u, 12 * u); ctx.fillStyle = cream; ctx.fillRect(X(d.x) - Math.round(tw / 2) - 4 * u, by + u, tw + 8 * u, 10 * u); drawText(ctx, word, X(d.x) - Math.round(tw / 2), by + 4 * u, ink, f); }   // Build 498: the word a size up, framed (509: hung in the doorway, where the hint bar can't hide it)
      { const f = Math.max(2, u - 1), mw = word === 'TO THE STAND' ? 'THE STAND' : 'THE START', tw = textWidth(mw, f), mx = X(d.x) - Math.round(tw / 2) - 7 * u, my = Y(2.95), mh = 12 * u; ctx.fillStyle = '#7a2a1e'; ctx.fillRect(mx, my, tw + 14 * u, mh); ctx.fillStyle = '#b8322a'; ctx.fillRect(mx + u, my + u, tw + 12 * u, mh - 2 * u); drawText(ctx, mw, mx + 7 * u, my + 4 * u, cream, f);
        ctx.fillStyle = cream; for (let k = 0; k < 4; k++) ctx.fillRect(X(d.x) - (k + 1) * u, my - (5 - k) * u, (k + 1) * 2 * u, u); ctx.fillRect(X(d.x) - u, my - u, 2 * u, u); } }   // Build 509: a mat on the floor at the doorway's foot, an arrow up on it
    { const B0 = C1.board, M = RA.meeting(s), next = M.find(c => !c.ran), bx = X(B0.x), by = Y(B0.y), bw = B0.w * T, bh = Y(2.1) - by;   // the odds board on the back wall
      ctx.fillStyle = ink; ctx.fillRect(bx - 2 * u, by - 2 * u, bw + 4 * u, bh + 4 * u); ctx.fillStyle = '#1f2e28'; ctx.fillRect(bx, by, bw, bh); ctx.fillStyle = '#f0c040'; ctx.fillRect(bx, by, bw, u);
      const f = Math.max(1, u - 2), title = next ? `${next.when}  ${next.name.toUpperCase()}  ${next.len} LENGTHS  ${next.going.toUpperCase()}  PURSE $${next.purse}` : RA.meetingOn(s) ? 'RACING OVER FOR TODAY' : `NO MEETING TODAY  NEXT IN ${RA.nextMeetingIn(s)} DAY${RA.nextMeetingIn(s) === 1 ? '' : 'S'}`;
      drawText(ctx, title, bx + 4 * u, by + 3 * u, '#e9c25a', f); if (next) { const fb = Math.max(2, u - 1); next.field.forEach((h, k) => { const col = k < 3 ? 0 : 1, row = k < 3 ? k : k - 3; drawText(ctx, `${h.name.toUpperCase().slice(0, 9)}`, bx + (4 + col * 62) * u, by + (9 + row * 7) * u, '#f5e6c3', fb); drawText(ctx, h.odds, bx + (44 + col * 62) * u, by + (9 + row * 7) * u, '#e9c25a', fb); }); }   /* Build 531: the field a size up */   // Build 498: a narrower board, between the doors
      const last = RA.ensureRaces(s).results[0]; if (last) drawText(ctx, `LAST RACE  WON BY ${(last.winner || '').toUpperCase()}${last.horse ? `  YOURS ${RA.placeWord(last.place).toUpperCase()}` : ''}`, bx + 4 * u, by + 28 * u, '#f5e6c3', f); }   // and the last result under
    const counterBack = (q, sign, tone, windows = 0) => { const x = X(q.x), w = q.w * T;   // Build 488: behind the clerks: the sign hung from the wall, the tote's grilled windows, a shelf
      if (windows) for (let k = 0; k < windows; k++) { const wx = x + (w / windows) * k + (w / windows - 20 * u) / 2; ctx.fillStyle = ink; ctx.fillRect(wx, Y(3.1), 20 * u, Y(4.2) - Y(3.1)); ctx.fillStyle = '#3b3430'; for (let g2 = 2; g2 < 20; g2 += 4) ctx.fillRect(wx + g2 * u, Y(3.1) + 2 * u, u, Y(4.2) - Y(3.1) - 4 * u); ctx.fillStyle = brass; ctx.fillRect(wx - u, Y(4.2) - 2 * u, 22 * u, 2 * u); }
      else { ctx.fillStyle = woodLo; ctx.fillRect(x + 6 * u, Y(3.3), w - 12 * u, 2 * u); ctx.fillStyle = wood; ctx.fillRect(x + 6 * u, Y(3.3) - 10 * u, w - 12 * u, 10 * u); for (let k = 0; k < (w - 12 * u) / (6 * u); k++) { ctx.fillStyle = ['#b8322a', '#2b4f9e', '#6fbf4a', '#f0c040', '#f1e6d2'][k % 5]; ctx.fillRect(x + (8 + k * 6) * u, Y(3.3) - 8 * u, 3 * u, 7 * u); } }   // a shelf of ledgers, or of bottles
      { const f = Math.max(2, u - 1), tw = textWidth(sign, f), bw = Math.max(w - 8 * u, tw + 16 * u), bx = x + Math.round((w - bw) / 2), by = Y(2.45) - 3 * u; ctx.fillStyle = brass; ctx.fillRect(bx, by, bw, 13 * u); ctx.fillStyle = tone; ctx.fillRect(bx + u, by + u, bw - 2 * u, 11 * u); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(bx + u, by + u, bw - 2 * u, 2 * u); drawText(ctx, sign, bx + Math.round((bw - tw) / 2), by + 4 * u, '#f6c453', f, '#1c1612'); } };   // Build 497: a dark board in the counter's colour, a brass frame, gold letters a size up
    const counterFront = (q, windows = 0) => { const x = X(q.x), y = Y(q.y), w = q.w * T;   // the counter itself, drawn over the clerks' legs: wood, a brass rail; the tote's with a grille along it
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, y - 2 * u, w, 6 * u); ctx.fillStyle = wood; ctx.fillRect(x, y - 16 * u, w, 16 * u); ctx.fillStyle = woodLo; for (let k = 8; k < w / u; k += 16) ctx.fillRect(x + k * u, y - 16 * u, u, 16 * u); ctx.fillStyle = woodHi; ctx.fillRect(x, y - 18 * u, w, 3 * u); ctx.fillStyle = brass; ctx.fillRect(x, y - 19 * u, w, u);
      if (windows) for (let k = 0; k < windows; k++) { const wx = x + (w / windows) * k + (w / windows - 20 * u) / 2; ctx.fillStyle = cream; ctx.fillRect(wx + 4 * u, y - 15 * u, 12 * u, 6 * u); drawText(ctx, String(k + 1), wx + 8 * u, y - 14 * u, ink, Math.max(1, u - 2)); } };   // numbered windows
    counterBack(C1.entries, 'ENTRIES', '#55606a'); counterBack(C1.tote, 'THE TOTE', '#4a2a3a', 3); counterBack(C1.bar, 'THE BAR', '#b8322a');
    for (const [x, y] of C1.pillars) { ctx.fillStyle = '#a8a196'; ctx.fillRect(X(x) - 6 * u, Y(y) - 60 * u, 12 * u, 62 * u); ctx.fillStyle = '#d2cbbd'; ctx.fillRect(X(x) - 6 * u, Y(y) - 60 * u, 2 * u, 62 * u); ctx.fillStyle = '#7c766c'; ctx.fillRect(X(x) + 4 * u, Y(y) - 60 * u, 2 * u, 62 * u); ctx.fillRect(X(x) - 8 * u, Y(y) - 2 * u, 16 * u, 4 * u); }   // the pillars
    img(hallDoorSprite(/^course/.test(this.stairs?.dir || '')), X(C1.door.x) - 16 * u, Y(Hh - 1));   /* Build 748: open coming in as well as going out */
    const drawables = [];
    for (const [x, y] of C1.plants) drawables.push({ y, draw: () => img(palmSprite(), X(x) - 8 * u, Y(y) - 28 * u) });
    for (const b of C1.benches) drawables.push({ y: b.y, draw: () => img(hallBenchSprite(), X(b.x), Y(b.y) - 12 * u) });
    for (const [who, look, dir] of [[C1.entries.clerk, 13, 'down'], ...C1.tote.clerks.map((x, k) => [{ x, y: C1.tote.y - 0.6 }, [8, 11, 3][k], 'down']), [C1.bar.keeper, 6, 'down']]) drawables.push({ y: who.y, draw: () => ctx.drawImage(villagerSprite(look, dir, Math.floor(now / 900 + look) % 6 === 0 ? 1 : 0), Math.round(X(who.x) - T / 2), Math.round(Y(who.y)) - PLAYER_H * u + 3 * u, T, PLAYER_H * u) });   // the clerks, behind their counters
    drawables.push({ y: C1.entries.y, draw: () => counterFront(C1.entries) }, { y: C1.tote.y, draw: () => counterFront(C1.tote, 3) }, { y: C1.bar.y, draw: () => counterFront(C1.bar) });   // Build 488: the counters over their legs
    for (const wk of C1.walkers) { const P = wk.path, segs = P.map((q, k) => Math.hypot(P[(k + 1) % P.length][0] - q[0], P[(k + 1) % P.length][1] - q[1])), tot = segs.reduce((a, b) => a + b, 0); let d = (now / 1000 * 0.9 + wk.v * 7) % tot, k = 0; while (d > segs[k]) { d -= segs[k]; k = (k + 1) % P.length; } const a = P[k], b = P[(k + 1) % P.length], f = d / segs[k], x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, dir = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? (b[0] > a[0] ? 'right' : 'left') : (b[1] > a[1] ? 'down' : 'up');
      drawables.push({ y, draw: () => ctx.drawImage(villagerSprite(wk.v, dir, Math.floor(now / 180) % 4), Math.round(X(x) - T / 2), Math.round(Y(y)) - PLAYER_H * u + 3 * u, T, PLAYER_H * u) }); }   // racegoers crossing the hall
    const { p, px, py } = this.pushPlayer(ctx, s, cx, cy, now, drawables);
    this.pushOthers(ctx, s, cx, cy, now, drawables);
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();
    if (this.hit && this.mouse.inside && !this.ui.openPanel) this.outlineHit(ctx, this.hit, cx, cy, now);
    this.renderOverlay(ctx, s, cx, cy, now, p, px, py, { w: W, h: Hh });
  }
  concInteractables() {
    const C1 = CR.CONC, out = [], box = q => ({ near: { x: q.x, y: q.y - 0.5, w: q.w, h: 1.5 }, rect: [Math.round(q.x * 16), Math.round(q.y * 16) - 20, q.w * 16, 22] });
    out.push({ kind: 'courseDesk', ...box(C1.entries), label: 'Entries  (E: enter a horse, hire a jockey)' });
    out.push({ kind: 'bookie', ...box(C1.tote), label: 'The tote  (E: a bet to win)' });
    out.push({ kind: 'snacks', ...box(C1.bar), label: 'The bar  (E)' });   // Build 499
    return out;
  }
  // Build 729: the fish market inside (mocked from Cillian's photos and agreed 26 Dec): a pale back wall with pipes, two yellow shutters down,
  // the banner, tube lights; a wet concrete floor with yellow walkway lines and a drain; three rows of pallets, the back two other farms'
  // lots this morning, the front row yours; in the mornings the buyers walk the rows and the auctioneer stands on his box with his bell
  renderFishMarket(now) {
    const ctx = this.ctx, s = this.state, u = CONFIG.scale, F = FMK.FISHMKT, W = F.w, Hh = F.h, cx = Math.round(this.cam.x), cy = Math.round(this.cam.y), busy = FMK.fishMarketBusy(s);
    const X = x => x * T - cx, Y = y => y * T - cy, img = (im, x, y) => ctx.drawImage(im, Math.round(x), Math.round(y), im.width * u, im.height * u), fill = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    fill(0, 0, this.vw, this.vh, '#16120e');
    img(fmBackWall(W - 2), X(1), Y(0)); img(fmFloor(W - 2, Hh - 4), X(1), Y(3)); fill(X(1), Y(3), (W - 2) * T, 3 * u, 'rgba(0,0,0,0.22)');
    img(fmBanner('TREAT THE FISH WITH CARE', 120), X(10) - 60 * u, Y(0) + 12 * u); img(fmTube(), X(5.2), Y(0) + 9 * u); img(fmTube(), X(13.4), Y(0) + 9 * u);
    for (const ry of F.rows) fill(X(1.6), Y(ry) - 2 * u, 15.6 * T, 1.25 * T, 'rgba(70,84,100,0.28)');
    fill(X(1), Y(9.75), (W - 2) * T, u, '#d8a42e'); fill(X(1), Y(3.55), (W - 2) * T, u, '#d8a42e');
    fill(X(1), Y(10.5), (W - 2) * T, 3 * u, '#3a3e44'); for (let x = 0; x < (W - 2) * 16; x += 3) fill(X(1) + x * u, Y(10.5) + u, u, u, '#25282c');
    fill(X(0), Y(0), T, Hh * T, '#2a2420'); fill(X(W - 1), Y(0), T, Hh * T, '#2a2420'); fill(X(0), Y(Hh - 1), W * T, T, '#2a2420');
    for (const bx of [3, 13]) { fill(X(bx) - u, Y(Hh - 1), 4 * T + 2 * u, T, '#6a6a66'); fill(X(bx), Y(Hh - 1) + 2 * u, 4 * T, T - 2 * u, '#f0c040'); for (let y = 4; y < 16; y += 3) fill(X(bx), Y(Hh - 1) + y * u, 4 * T, u, '#d8a42e'); fill(X(bx), Y(Hh - 1) + 2 * u, 4 * T, u, '#a87a1e'); }   /* 731: the two shut bays of the front, seen from inside */
    fill(X(8), Y(Hh - 1), 4 * T, T, '#cfdcc0'); fill(X(8), Y(Hh - 1), 4 * T, 2 * u, '#8a8a84'); fill(X(7.85), Y(Hh - 1), 0.15 * T, T, '#6a6a66'); fill(X(12), Y(Hh - 1), 0.15 * T, T, '#6a6a66');
    for (const [k, a] of [[2.2, 0.05], [1.6, 0.06], [1.0, 0.07]]) fill(X(9 - k), Y(Hh - 1) - k * T * 0.6, (2 + k) * T, k * T * 0.6, `rgba(255,250,220,${a})`);
    const D = [], lots = busy ? FMK.otherLots(s) : [[], []], pal = fmPallet();
    const plan = busy ? FMK.marketDay(s) : null, person = (k, x, y, dir, lift = 0, extra, frame = 0) => D.push({ y, draw: () => { const im = fmPerson(k, dir, frame); fill(X(x) - 5 * u, Y(y) + 2 * u, 10 * u, 2 * u, 'rgba(0,0,0,0.22)'); const top = Math.round(Y(y)) - im.height * u + 3 * u - lift * u; ctx.drawImage(im, Math.round(X(x) - T / 2), top, im.width * u, im.height * u); if (extra) extra(X(x), top); } });
    const mine = FMK.myLots(s);
    F.rows.forEach((ry, r) => F.palletX.forEach((px, i) => { const k = r < 2 && !(plan && FMK.lotGone(plan, r, i, s.minutes)) ? lots[r]?.[i] : null, my = r === F.mine ? mine[i] : null;   /* 733: a sold lot goes when its porter lifts it */ D.push({ y: ry + 0.6, draw: () => { img(pal, X(px), Y(ry)); if (my) { const f = fmLaidFish(my); img(f, X(px + 1) - f.width * u / 2, Y(ry) + 6 * u - f.height * u / 2); img(fmTag(true), X(px) + 2 * u, Y(ry) + 9 * u); } if (k) { const f = fmLaid(k, i + r * 10 + 1, (i + r) % 2 === 1); img(f, X(px + 1) - f.width * u / 2, Y(ry) + 6 * u - f.height * u / 2); img(fmTag(false), X(px) + 2 * u, Y(ry) + 9 * u); } } }); }));
    D.push({ y: F.box.y, draw: () => img(fmBox(), X(F.box.x - 0.45) - u, Y(F.box.y) - 6 * u) }); D.push({ y: 8.95, draw: () => { const sl = fmSlate(); img(sl, X(16.6), Y(8.95) - sl.height * u); } });   /* 733: your row's slate */
    D.push({ y: 3.7, draw: () => { const st = fmStyro(3); img(st, X(17.2), Y(3.7) - st.height * u); const bc = fmCrates(2); img(bc, X(1.3), Y(3.7) - bc.height * u); } });
    D.push({ y: 5.6, draw: () => img(fmBucket(), X(1.3), Y(5.6) - 11 * u) }); D.push({ y: 10.1, draw: () => img(fmBucket(), X(17.8), Y(10.1) - 11 * u) });
    const A = this.auctionShow, nowP = performance.now(), live = A && nowP < A.until, upHand = who => live && A.bids.slice(0, Math.min(A.bids.length, Math.floor((nowP - A.t0) / A.step) + 1)).some(b => b.who === who) && (nowP - A.t0 < A.step * A.bids.length || who === A.winner);
    const raise = (x, top) => { fill(x + 4 * u, top + 2 * u, 2 * u, 8 * u, '#2f4a8a'); fill(x + 4 * u, top - u, 3 * u, 3 * u, '#f1c7a1'); }, hand = who => (x, top) => { if (upHand(who)) raise(x, top); };
    if (busy) { person('auction', F.box.x, F.box.y, 'right', 6, (x, top) => img(fmBell(), x + 13 * u, top + 13 * u - (live && Math.floor(nowP / 140) % 2 ? u : 0)));
      const mineP = (this.fmCarry || []).map(c => FMK.porterFor(c.x, FMK.CROWD.front, c.t));   /* 733: the morning's crowd, the other lots' auction, the porters (yours too) */
      for (const a of FMK.crowdAt(plan, s.minutes, mineP)) person(a.look, a.x, a.y, a.dir, 0, (x, top) => { if (a.role === 'buyer' && (a.hand || upHand(FMK.FISH_BUYERS[a.n]))) raise(x, top); if (a.carry) img(fmStyro(1), x - 9 * u, top + 11 * u); if (a.role === 'auction2') img(fmBell(), x + 13 * u, top + 13 * u - (a.bell && Math.floor(nowP / 140) % 2 ? u : 0)); }, a.frame); }
    const { p, px, py } = this.pushPlayer(ctx, s, cx, cy, now, D);
    this.pushOthers(ctx, s, cx, cy, now, D);
    D.sort((a, b) => a.y - b.y); for (const d of D) d.draw();
    if (this.hit && this.mouse.inside && !this.ui.openPanel) this.outlineHit(ctx, this.hit, cx, cy, now);
    this.renderOverlay(ctx, s, cx, cy, now, p, px, py, { w: W, h: Hh });
  }
  renderButcher(now) {
    const ctx = this.ctx, s = this.state, u = CONFIG.scale, B = BU.BUTCHER, W = B.w, Hh = B.h, cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    const X = x => x * T - cx, Y = y => y * T - cy, img = (im, x, y, w = im.width, h = im.height) => ctx.drawImage(im, Math.round(x), Math.round(y), w * u, h * u);
    ctx.fillStyle = '#16120e'; ctx.fillRect(0, 0, this.vw, this.vh);
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) img(y < 2 && x > 0 && x < W - 1 ? butcherWallTile(y) : x === 0 || x === W - 1 || y === Hh - 1 || y < 2 ? butcherEdgeTile() : butcherFloorTile(x, y), X(x), Y(y));
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(X(1), Y(2), (W - 2) * T, 3 * u);
    img(coldDoorSprite(), X(B.cold.x), Y(B.cold.y)); img(meatRailSprite(), X(B.rail.x), Y(B.rail.y)); img(sausageSprite(), X(B.links.x), Y(B.links.y));   // Build 343: birds hung on the wall
    { const bx = X(B.board.x), by = Y(B.board.y), bw = Math.round(B.board.w * T), bh = 23 * u; ctx.fillStyle = '#3e2a1c'; ctx.fillRect(bx - u, by - u, bw + 2 * u, bh + 2 * u); ctx.fillStyle = '#1f2e28'; ctx.fillRect(bx, by, bw, bh);
      ['BIRDS BOUGHT', 'WHOLE OR PIECES', 'CUT TO ORDER'].forEach((t, k) => drawText(ctx, t, bx + Math.round((bw - textWidth(t, u)) / 2), by + (3 + k * 7) * u, k ? '#f5e6c3' : '#e9c25a', u, null)); }   // the board, in chalk
    img(hallDoorSprite(/^butcher/.test(this.stairs?.dir || '')), X(B.door.x) - 16 * u, Y(Hh - 1));
    const drawables = [];
    drawables.push({ y: B.block.y + 1, draw: () => img(chopBlockSprite(), X(B.block.x), Y(B.block.y + 1) - 18 * u) });
    drawables.push({ y: B.keeper.y, draw: () => ctx.drawImage(villagerSprite(11, 'down', Math.floor(now / 900) % 6 === 0 ? 1 : 0), Math.round(X(B.keeper.x) - T / 2), Math.round(Y(B.keeper.y)) - PLAYER_H * u + 3 * u, T, PLAYER_H * u) });
    drawables.push({ y: B.counter.y + 1, draw: () => img(butcherCounterSprite(B.counter.w * 16), X(B.counter.x), Y(B.counter.y + 1) - 26 * u) });
    drawables.push({ y: B.seat.y + 0.3, draw: () => img(butcherStoolSprite(), X(B.seat.x) - 6 * u, Y(B.seat.y + 0.3) - 14 * u) });
    drawables.push({ y: B.plant.y + 0.3, draw: () => img(palmSprite(), X(B.plant.x) - 8 * u, Y(B.plant.y + 0.3) - palmSprite().height * u) });
    const { p, px, py } = this.pushPlayer(ctx, s, cx, cy, now, drawables);
    this.pushOthers(ctx, s, cx, cy, now, drawables);
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();
    if (this.hit && this.mouse.inside && !this.ui.openPanel) this.outlineHit(ctx, this.hit, cx, cy, now);
    this.renderOverlay(ctx, s, cx, cy, now, p, px, py, { w: W, h: Hh });
  }
  renderMarket(now) {
    const xm = festive();   // Build 624: the square dressed for Christmas: garlands and bulbs on the stalls, snow on the fountain, a tree, hats on everyone
    if (CR.inCourse(this.state)) return this.renderCourse(now);   // Build 484
    if (CR.inConcourse(this.state)) return this.renderConcourse(now);   // Build 487
    if (BU.inButcher(this.state)) return this.renderButcher(now);   // Build 333
    if (FMK.inFishMarket(this.state)) return this.renderFishMarket(now);   // Build 729
    if (HL.inHall(this.state)) return this.renderHall(now);   // Build 222
    if (CZ.inVault(this.state)) return this.renderVault(now);   // Build 203
    if (CZ.inCellar(this.state)) return this.renderCellar(now);
    const ctx = this.ctx, s = this.state, m = s.market, u = CONFIG.scale, W = MARKET.w, H = MARKET.h, G = MARKET.gate;
    const cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    ctx.fillStyle = '#2b4a26'; ctx.fillRect(0, 0, this.vw, this.vh);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sx = x * T - cx, sy = y * T - cy; const gate = x >= G.x && x < G.x + G.w && y >= G.y0; if (gate) ctx.drawImage(trackTile((x + y) % 3), sx, sy, T, T); else if (M.paved(x, y)) ctx.drawImage(cobbleTile((x * 5 + y * 3) % 4), sx, sy, T, T); else ctx.drawImage(grassTile((x * 7 + y * 13) % 6), sx, sy, T, T); }
    const drawables = [];
    const Ce = MARKET.cellar, inGap = (x, y) => x >= Ce.x && x < Ce.x + Ce.w && y >= Ce.y - 1 && y <= Ce.y + Ce.h;   // Build 138: the trees part for the cellar's mound
    for (let x = 20; x < 22; x++) ctx.drawImage(trackTile((x + 6) % 3), x * T - cx, (Ce.y + Ce.h) * T - cy, T, T);   // a path round to it
    drawables.push({ y: Ce.y + Ce.h, draw: () => { ctx.drawImage(cellarEntranceSprite(), Ce.x * T - cx, (Ce.y + Ce.h) * T - cy - 36 * u, 32 * u, 36 * u); } });   // Build 143: its name on a plank over the arch
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((y <= 1 || y >= H - 1 || x === 0 || x === W - 1 || (x === MARKET.gap.x && (y < MARKET.gap.y0 || y > MARKET.gap.y1))) && !(y >= H - 1 && x >= G.x && x < G.x + G.w) && !inGap(x, y)) { const v = (x * 7 + y * 13) % 3; const wk = treeKind(x + 10, y + 3); drawables.push({ y: y + 1, draw: () => ctx.drawImage(wk ? woodSprite(wk, v) : treeSprite(v), x * T - cx - 2 * u, y * T - cy - T, 20 * u, 32 * u) }); }
    for (const st of Object.values(MARKET.stalls)) {
      const sx = st.x * T - cx;
      if (st.key === 'yours') {
        // Build 127: the awning on its posts behind you, the counter in front; nothing behind the stall but the square
        drawables.push({ y: st.y - 0.7, draw: () => { if (pawnOpen(s)) ctx.drawImage(pawnSignSprite(), sx, st.y * T - cy - 38 * u, 48 * u, 20 * u); ctx.drawImage(yourStallBackSprite(xm), sx, st.y * T - cy - 24 * u, 48 * u, 26 * u);   /* Build 773: its sign */
          outNow(s).forEach((o, i) => { const px = sx + (5 + i * 13) * u, py = st.y * T - cy - 13 * u; if (isGood(o.key)) { const im = goodSmall(o.key); ctx.drawImage(im, sx + Math.round(11 + i * 13 - im.width / 2) * u, st.y * T - cy + (1 - im.height) * u, im.width * u, im.height * u); return; }   /* 774: standing on the counter, in the farm's own pixels */ ctx.fillStyle = '#3b2314'; ctx.fillRect(px - 2, py - 2, 12 * u + 4, 9 * u + 4); ctx.fillStyle = '#b98a2e'; ctx.fillRect(px, py, 12 * u, 9 * u); ctx.drawImage(realCanvas(s, o.key, o.fake), px + 2, py + 2, 12 * u - 4, 9 * u - 4); }); } });   // Build 763: the pictures you have out hang under the awning
        drawables.push({ y: st.y + 0.9, draw: () => {
          ctx.drawImage(yourStallFrontSprite(!!m.open), sx, st.y * T - cy, 48 * u, 14 * u);
          S.cakeOrders(s).filter(q => q.left).slice(0, 2).forEach((q, i) => ctx.drawImage(cakeBoxIcon(q.left), sx + (33 - i * 13) * u, st.y * T - cy - 13 * u, 16 * u, 16 * u));   // Build 836: cakes waiting to be collected
          let k = 0; for (const it of m.counter.slots) { if (!it || k >= 6) continue; const sp = s.species[it.species], im = it.kind === 'dish' ? wheelIcon(S.wheelLookOf(it)) : it.kind === 'fert' ? fertIcon(fertLook(it.fert)) : !sp ? null : it.kind === 'seed' ? plantIcon(sp.genome) : it.kind === 'product' ? driedSprite(sp, true) : produceSprite(sp, true, !!it.u); if (!im) continue; ctx.drawImage(im, sx + (2 + k * 7.5) * u, st.y * T - cy - 6 * u, 8 * u, 8 * u); k++; }
        } });
      } else {
        const v = st.key === 'seeds' ? 1 : 2, sy = st.y * T - cy - 12 * u;
        drawables.push({ y: st.y + 1, draw: () => { ctx.drawImage(stallSprite(v, xm), sx, sy, 32 * u, 28 * u); if (!M.marketOpen(s)) this.tarp(ctx, sx, sy, u); } });   // Build 151: sorted at its counter's front; covered at night
      }
    }
    { const Bd = MARKET.computer; drawables.push({ y: Bd.y + 1, draw: () => ctx.drawImage(computerDeskSprite(Math.floor(now / 700) % 2), Math.round(Bd.x * T - cx - u), Math.round((Bd.y + 1) * T - cy - 28 * u), 26 * u, 28 * u) }); }   // Build 760
    { const Bd = MARKET.board; drawables.push({ y: Bd.y + 1, draw: () => ctx.drawImage(townBoardSprite(), Math.round(Bd.x * T - cx - u), Math.round((Bd.y + 1) * T - cy - 32 * u), 36 * u, 32 * u) }); }   // Build 757
    { const St = MARKET.store; drawables.push({ y: St.y + 1, draw: () => ctx.drawImage(chestSprite(this.ui.chestOpen === m.store && !!this.ui.openPanel, true), St.x * T - cx - u, (St.y + 1) * T - cy - 15 * u, 18 * u, 16 * u) }); }   // a chest like the farm's, standing on the cobbles
    { const F = MARKET.fountain; drawables.push({ y: F.y + F.h, draw: () => ctx.drawImage(bigFountainSprite(Math.floor(now / 260) % 2, xm), F.x * T - cx, (F.y + F.h) * T - cy - 52 * u, 64 * u, 56 * u) }); }
    if (xm) { const F = MARKET.xmasTree, tx = F.x * T - cx, ty = F.y * T - cy; drawables.push({ y: F.y, draw: () => ctx.drawImage(xmasTreeSprite(true, Math.floor(now / 450)), tx, ty - 54 * u, 24 * u, 54 * u) }); }   // Build 624: the square's tree, between the seed merchant and your stall, its lights always on
    for (const q of MARKET.seats) drawables.push({ y: q.y + 1, draw: () => ctx.drawImage(longBenchSprite(q.face, (q.w || 1) * 16), q.x * T - cx, (q.y + 1) * T - cy - 16 * u, (q.w || 1) * T, 16 * u) });
    for (const [i, d] of M.stallsToday(s).entries()) {   // the other stalls (Build 121: today's keepers, mostly the regulars)
      const sx = d.x * T - cx, sy = d.y * T - cy - 12 * u, keeper = villagerSprite(d.vendor, d.back ? 'up' : 'down', 0, xm);
      // Build 135: what they really sell, set out on the counter (the compost sellers' sacks are drawn on the stall)
      const wares = d.theme === 'compost' ? [] : M.vendorOffers(s, i).filter(o => M.stockLeft(s, 'deco' + i, o) !== 0).map(o => { const k = itemKey(o.item); this.wareIcons = this.wareIcons || new Map(); if (!this.wareIcons.has(k)) this.wareIcons.set(k, itemIcon(o.item, s.species, 16)); return this.wareIcons.get(k); });   // icons made once
      const setOut = y0 => wares.forEach((im, k) => ctx.drawImage(im, sx + (3 + k * 9) * u, sy + (y0 - 8) * u, 8 * u, 8 * u));
      const shut = !M.marketOpen(s);   // Build 151: at night the keepers have gone and the stalls are covered
      if (d.back) drawables.push({ y: d.y + 1.3, draw: () => { ctx.drawImage(stallBackSprite(d.variant, xm), sx, sy, 32 * u, 28 * u); if (shut) { this.tarp(ctx, sx, sy, u); return; } setOut(18); ctx.drawImage(keeper, sx + 8 * u, sy + 10 * u, T, PLAYER_H * u); if (xm) ctx.drawImage(santaHatSprite(), sx + 12 * u, sy + 11 * u, 8 * u, 6 * u); } });   // across the square: the keeper on our side, facing the fountain
      else drawables.push({ y: d.y + 1, draw: () => { if (!shut) { ctx.drawImage(keeper, sx + 8 * u, sy + 4 * u, T, PLAYER_H * u); if (xm) ctx.drawImage(santaHatSprite(), sx + 12 * u, sy + 5 * u, 8 * u, 6 * u); } ctx.drawImage(stallSprite(d.variant, xm), sx, sy, 32 * u, 28 * u); if (shut) this.tarp(ctx, sx, sy, u); else setOut(19); } });   // the keeper behind the counter, under the awning
    }
    { const Cs = MARKET.course; drawables.push({ y: Cs.y + Cs.h + 0.01, draw: () => { const x0 = Math.round(Cs.x * T - cx), y0 = Math.round((Cs.y + Cs.h) * T - cy) - 80 * u; ctx.drawImage(stadiumFrontSprite(/^course/.test(this.stairs?.dir || '')), x0, y0, 112 * u, 80 * u); if (RDR.nightAlpha(S.hourOf(s)) < 0.3) [10, 30, 70, 90].forEach((ax, k) => glassSweep(ctx, x0 + (ax + 2) * u, y0 + 42 * u, 8, 26, u, now, 8800, 520, 2400 - k * 300));   /* 716: and along the racecourse's arches, by day */ const w = 'THE RACECOURSE', f = Math.max(1, u - 1); drawText(ctx, w, x0 + 56 * u - Math.round(textWidth(w, f) / 2), y0 + 28 * u, '#2b2420', f); } }); }   // Build 479: the racecourse (487: its stadium front, the name across it)
    { const Fm = MARKET.fishmkt; for (let x = Math.floor(Fm.x); x < Fm.x + Fm.w; x++) for (const y of [7, 8]) ctx.drawImage(fmConcrete((x * 3 + y) % 4), x * T - cx, y * T - cy, T, T);   // Build 729: the fish market's shed, its concrete apron, crates and boxes by the bays
      drawables.push({ y: Fm.y + Fm.h, draw: () => { const sh = fmShed(); ctx.drawImage(sh, Math.round(Fm.x * T - cx), Math.round((Fm.y + Fm.h) * T - cy) - 76 * u, sh.width * u, sh.height * u); } });
      const st = fmStyro(3), bc = fmCrates(2), bk = fmBucket(); drawables.push({ y: 8.4, draw: () => ctx.drawImage(bc, Math.round(42.6 * T - cx), Math.round(8.4 * T - cy) - bc.height * u, bc.width * u, bc.height * u) }); drawables.push({ y: 8.5, draw: () => ctx.drawImage(st, Math.round(50.0 * T - cx), Math.round(8.5 * T - cy) - st.height * u, st.width * u, st.height * u) }); drawables.push({ y: 8.6, draw: () => ctx.drawImage(bk, Math.round(44.6 * T - cx), Math.round(8.6 * T - cy) - 11 * u, bk.width * u, bk.height * u) }); }
    { const Bd = MARKET.butcher, open = /^butcher/.test(this.stairs?.dir || ''), Ls = MARKET.laneSign; drawables.push({ y: Bd.y + Bd.h, draw: () => { const bx = Bd.x * T - cx, by = (Bd.y + Bd.h) * T - cy - 72 * u; ctx.drawImage(butcherFrontSprite(open), bx, by, 80 * u, 72 * u); glassSweep(ctx, bx + 6 * u, by + 28 * u, 40, 23, u, now); if (!open) glassSweep(ctx, bx + 55 * u, by + 29 * u, 17, 14, u, now, 6500, 450, -900); } })   /* 701: the light runs across the glass now and then */; drawables.push({ y: Ls.y + 1, draw: () => ctx.drawImage(roadSignSprite('BUTCHER'), Ls.x * T - cx - 10 * u, (Ls.y + 1) * T - cy - 24 * u, 36 * u, 24 * u) }); }   // Build 333: the butcher's, down the lane, and a sign at the gap
    if (s.icecream?.truck) { const K = MARKET.icetruck, open = M.marketOpen(s), you = S.atTruck(s, MARKET), selling = open && (s.icecream.server || you), q = selling ? Math.min(3, 1 + Math.floor(S.customersPerDay(s, !!S.weatherToday(s)?.rain, S.seasonIndex(s), !!S.weatherToday(s)?.heat) / 25)) : 0;   // Build 451: the ice cream truck, a little queue at its hatch while it sells
      drawables.push({ y: K.y + K.h, draw: () => ctx.drawImage(iceTruckSprite(open, open && !!s.icecream.server, 0), Math.round(K.x * T - cx), Math.round((K.y + K.h) * T - cy - 44 * u), 64 * u, 44 * u) });
      if (s.icecream.ups?.truckSeats) { const sat = selling ? Math.min(2, 1 + Math.floor(S.customersPerDay(s, false, S.seasonIndex(s)) / 40)) : 0; this.drawCafeSet(ctx, cx, cy, drawables, K.x - 2.2, K.y + K.h + 0.75, sat, [2, 4], 'pink', true); }   // Build 458 (459: sat behind the table)
      this.drawIceLine(ctx, s, cx, cy, now, drawables, 'truck'); const ql = s.icecream.line?.place === 'truck' ? s.icecream.line.list.length : 0;   // Build 456: your line at the hatch
      for (let k = ql ? q : 0; k < q; k++) { const qx = K.hatch.x - 0.75 * k, qy = K.hatch.y + 0.25 * k, v = [3, 8, 5][k], f = Math.floor(now / 600 + k) % 2 && k ? 1 : 0; drawables.push({ y: qy, draw: () => { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(Math.round(qx * T) - cx - 10, Math.round(qy * T) - cy + 6, 20, 5); ctx.drawImage(villagerSprite(v, 'up', f), Math.round(qx * T - T / 2) - cx, Math.round(qy * T) - cy - PLAYER_H * u + 3 * u, T, PLAYER_H * u); } }); } }
    { const Is = MARKET.icestore, st = s.icecream?.store, open = /^store/.test(this.stairs?.dir || '');   // Build 452: the ice cream store past the butcher's, or its plot
      if (st?.open) drawables.push({ y: Is.y + Is.h, draw: () => { const ix = Is.x * T - cx, iy = (Is.y + Is.h) * T - cy - 72 * u; ctx.drawImage(iceStoreFrontSprite(open), ix, iy, 80 * u, 72 * u); glassSweep(ctx, ix + 6 * u, iy + 28 * u, 40, 23, u, now, 7300, 700, 2100); if (!open) glassSweep(ctx, ix + 55 * u, iy + 29 * u, 17, 14, u, now, 7300, 450, 1200); } });   /* 704: its glass catches the light too */
      else drawables.push({ y: Is.y + Is.h, draw: () => ctx.drawImage(iceStorePlotSprite(!!st), Is.x * T - cx, (Is.y + Is.h) * T - cy - 40 * u, 80 * u, 40 * u) }); }
    if (s.icecream?.ups?.sign) { const gx = 25.6, gy = 11.9; drawables.push({ y: gy, draw: () => ctx.drawImage(iceSignSprite(), Math.round(gx * T - cx), Math.round(gy * T - cy - 26 * u), 20 * u, 26 * u) }); }   // Build 458: the painted sign by the lane
    { const Hs = MARKET.homeSign; drawables.push({ y: Hs.y + 1, draw: () => ctx.drawImage(roadSignSprite('FARM'), Hs.x * T - cx - 10 * u, (Hs.y + 1) * T - cy - 24 * u, 36 * u, 24 * u) }); }
    { const Ex = MARKET.exchange, ups = EX.COMPANIES.slice(0, 3).map(c => EX.change(s, c.id) >= 0 ? 1 : 0), open = /^hall/.test(this.stairs?.dir || ''); drawables.push({ y: Ex.y + Ex.h, draw: () => { const ex = Ex.x * T - cx, ey = (Ex.y + Ex.h) * T - cy - 72 * u; ctx.drawImage(exchangeFrontSprite(open, ups), ex, ey, 76 * u, 72 * u); [8, 22, 48, 62].forEach((wx, k) => glassSweep(ctx, ex + (wx - 1) * u, ey + 27 * u, 9, 12, u, now, 8100, 380, 3000 - k * 260)); } }); }   // Build 222: the Exchange's front (704: the light runs along its windows, one after another)
    if (m.artSold && m.artSold.n !== this.artSoldN) { const q = m.artSold; if (this.artSoldN !== undefined && q.n > this.artSoldN) { this.ui.toast(`Sold: ${titleOf(s, q.key)}, to ${q.who} for ${formatMoney(q.price)}. ${q.people} more ${q.people === 1 ? 'person knows' : 'people know'} your farm.`); this.sound.play('coins'); } this.artSoldN = q.n; } else if (!m.artSold) this.artSoldN = 0;   // Build 763: one bought at your price
    for (const n of m.npcs) { const q = n.cakeFor && n.phase === 'do' && S.cakeOrder(s, n.cakeFor); if (q && !(this.cakeHere || (this.cakeHere = new Set())).has(`${q.id}:${q.day}`)) { this.cakeHere.add(`${q.id}:${q.day}`); this.ui.toast(`${q.who} is at your stall for the cake.`); } }   // Build 836
    for (const n of m.npcs) {
      const sat = M.sitting(n), frame = n.phase === 'do' || n.phase === 'buy' ? 0 : Math.floor((now / 110 + n.id * 3) % 4), nx = Math.round(n.x * T - T / 2) - cx, ny = Math.round(n.y * T) - cy - PLAYER_H * u + 3 * u;
      drawables.push({ y: n.y, draw: () => {
        if (!sat) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(Math.round(n.x * T) - cx - 10, Math.round(n.y * T) - cy + 6, 20, 5); }
        if (sat) ctx.drawImage(villagerSprite(n.variant, n.dir, frame, xm), 0, 0, 16, 16, nx, ny + 4 * u, T, 16 * u);   // Build 142: sat on the bench, legs behind its back
        else ctx.drawImage(villagerSprite(n.variant, n.dir, frame, xm), nx, ny, T, PLAYER_H * u);
        if (xm) ctx.drawImage(santaHatSprite(), nx + 4 * u, ny + (sat ? 5 : 1) * u, 8 * u, 6 * u);   // Build 624: a red hat on every shopper
        if (n.bubble) {   // what they think: the thing they bought, what they wanted, or nothing
          const bx = nx + 10 * u, by = ny - 12 * u; ctx.fillStyle = '#3b2314'; ctx.fillRect(bx - u, by - u, 12 * u, 12 * u); ctx.fillStyle = '#f5e6c3'; ctx.fillRect(bx, by, 10 * u, 10 * u); ctx.fillRect(bx + 2 * u, by + 10 * u, 2 * u, u);
          const b = n.bubble;
          if (b.kind === 'bought') { const sp = s.species[b.species]; if (b.machine) { const key = b.machine.kind + (b.machine.level || 0), ic = (this.usedIcons = this.usedIcons || new Map()).get(key) || itemIcon({ ...b.machine, qty: 1 }, s.species, 32); this.usedIcons.set(key, ic); ctx.drawImage(ic, bx + u, by + u, 8 * u, 8 * u); } else if (b.fert) ctx.drawImage(fertIcon(fertLook(b.fert)), bx + u, by + u, 8 * u, 8 * u); else if (sp) ctx.drawImage(b.seed ? plantIcon(sp.genome) : b.product ? driedSprite(sp, true) : produceSprite(sp, true), bx + u, by + u, 8 * u, 8 * u); if (b.match) { ctx.fillStyle = '#f6c453'; ctx.fillRect(bx + 8 * u, by - u, 2 * u, 2 * u); } }
          else if (b.kind === 'offer' || b.kind === 'dear') {   // a coin and "?" (an offer) or "!" (too dear)
            const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(bx + x * u, by + y * u, w * u, h * u); };
            P(1, 3, 4, 4, '#b57a1f'); P(2, 2, 2, 6, '#b57a1f'); P(1, 3, 4, 4, '#b57a1f'); P(2, 3, 2, 4, '#f6c453'); P(2, 3, 1, 1, '#fff3cf');
            const c = b.kind === 'offer' ? '#3b2314' : '#b5532b';
            if (b.kind === 'offer') { P(6, 2, 3, 1, c); P(8, 3, 1, 2, c); P(7, 5, 1, 1, c); P(7, 7, 1, 1, c); } else { P(7, 2, 1, 4, c); P(7, 7, 1, 1, c); }
          }
          else if (b.kind === 'cake') { const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(bx + x * u, by + y * u, w * u, h * u); }; P(1, 8, 8, 1, '#8b93a0'); P(2, 5, 6, 3, '#e88fb0'); P(2, 5, 6, 1, '#f8e8cf'); P(3, 3, 4, 2, '#e88fb0'); P(3, 3, 4, 1, '#f8e8cf'); P(4, 1, 2, 2, '#c8323c'); P(7, 5, 1, 3, '#c76a8d'); }   // Build 836
          else if (b.kind === 'goods') { const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(bx + x * u, by + y * u, w * u, h * u); }; P(1, 4, 8, 5, '#8c5a2b'); P(1, 4, 8, 1, '#b98a4c'); P(3, 2, 4, 1, '#5a3a1e'); P(3, 2, 1, 2, '#5a3a1e'); P(6, 2, 1, 2, '#5a3a1e'); P(4, 6, 2, 1, '#f6c453'); }   // Build 773: a case under their arm
          else if (b.kind === 'art') { const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(bx + x * u, by + y * u, w * u, h * u); }; P(1, 1, 8, 8, '#8c5a2b'); P(2, 2, 6, 6, '#8fc4ef'); P(6, 3, 1, 1, '#f6c453'); P(2, 6, 6, 2, '#5fa14a'); P(3, 5, 3, 1, '#5fa14a'); }   // Build 761: a picture under their arm
          else { ctx.fillStyle = '#8a6a44'; ctx.fillRect(bx + 2 * u, by + 5 * u, u, u); ctx.fillRect(bx + 4.5 * u, by + 5 * u, u, u); ctx.fillRect(bx + 7 * u, by + 5 * u, u, u); }
        }
      } });
    }
    this.pushPrints(ctx, cx, cy, drawables);
    this.pushHcart(ctx, s, cx, cy, drawables); this.pushBarrow(ctx, s, cx, cy, drawables);   // Build 331: brought along
    this.pushForklift(ctx, s, cx, cy, drawables);   // Build 474: and the forklift
    this.pushParkedHorses(ctx, s, cx, cy, drawables);   // Build 666: a horse left in the square
    const { p, px, py } = this.pushPlayer(ctx, s, cx, cy, now, drawables);
    this.pushOthers(ctx, s, cx, cy, now, drawables);   // Build 289: co-op friends in the same place
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();
    if (this.hit && this.mouse.inside && !this.ui.openPanel) this.outlineHit(ctx, this.hit, cx, cy, now);   // Build 154
    this.renderOverlay(ctx, s, cx, cy, now, p, px, py, { w: W, h: H });
  }
}

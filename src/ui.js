// DOM UI: HUD, hotbar, hover card, toasts and the panels (catalogue, chest, crate, seed rack, bench, compost, seed book, morning, settings).
import { watchZoom } from './render/zoom.js';   // Build 765
import { drawSide as fishSide, fishLook, tubSprite } from './render/fish.js';   // Build 723
import { drainIcon, fishCatIcon, fishFeederIcon, pondMatIcon } from './render/pond.js';
import { pawnSignSprite } from './render/sprites.js';   // Build 773
import { repair } from './render/faultart.js';   // Build 782
import { decoIcon } from './render/deco.js';   // Build 791
import { pictureOf } from './art.js';
import { easelIcon, pictureIcon } from './render/easel.js';   // Build 768
import { stockBoardIcon } from './render/stockboard.js';   // Build 734   // Build 718 (725)
import * as ST from './station.js';   // Build 376
import { freightIcon } from './render/station.js';   // Build 378
import { CONFIG } from './config.js';
import { hasRelay, tidyCode } from './relay.js';   // Build 659
import * as S from './sim.js';
import { itemName, itemKey, isFood } from './items.js';
import { bredInBook, formatMoney, titleFor, salePrice, seedBookBonus, driedFactor, dryHours, birdValue, earn, dailySales, salesDay, DAILY_KEEP } from './economy.js';
import { coneSprite, parasolSprite, cafeTableSprite, iceSignSprite } from './render/icestore.js';   // Build 456 (458: the upgrades)
import { meatIcon } from './render/butcher.js';
import { cropSprite, produceSprite, driedSprite } from './render/crops.js';
import { kfloorTile, stoveSprite, dispatchSprite, jarSprite, vanSprite, jamColour, sugarWorksSprite, sugarIcon, kitchenIcon, bakeryLook, CUT_W, CUT_H, cheeseAim, cutLayout, chopSpots, drawCutScene, VAT_W, VAT_H, VAT_IN, drawVatScene, vatCurds, pieSprite, pieBoxIcon, iceMachineSprite, iceTruckIcon, caskIcon, aleBottleIcon, drinkBottleIcon, BAR_ALE } from './render/kitchen.js';
import { caveStairsSprite } from './render/cave.js';   // Build 465: catalogue icons
import { breedBenchIcon, cormIcon, horseSprite, stableIcon, stableSprite, horseIcon, birdCrateSprite, eggLook, barnIcon, cowIcon, milkIcon, barnSprite, cowSprite, fenceIcon, fenceGateIcon, henSprite, birdKey, roosterSprite, chickSprite, roosterIcon, birdCrateIcon, feederIcon, henEggIcon, henIcon, coopIcon, trayIcon, soilTile, grassTile, chipSprite, bottleIcon, villagerSprite, regrowIcon, seedRackIcon, compostBinIcon, stallSprite, boardSprite, roadSignSprite } from './render/sprites.js';
import { toolIcon, seedIcon, parcelSprite, fertIcon, fuelIcon, stationPlanIcon, powerStationSprite, waterTowerSprite, coverIcon, coinIcon, sprinklerSprite, pipeSprite, witheredSprite, seedRackSprite, crateSprite, treeSprite, benchSprite, cartSprite, handsIcon, compostSprite, pumpIcon, stationIcon, chestSprite, basketIcon, barrowSprite, forkliftSprite } from './render/sprites.js';
import { drawFarmMap, MAP_GROUPS } from './render/farmmap.js';   // Build 278
import { farmerSprite, FARMER_TAGS, lookTag, LOOK_PARTS, LOOK_ORDER, LOOK_SEASONAL, partsOfLook, lookCode, lookParts } from './render/sprites.js';   // Build 281 (Build 319: your own look)
import { CHUNK_RANGE } from './world.js';
import { catalog, placeOrder, cancelOrder, roles, seedSpecies, bankItems, kitchenItems, freightItems } from './catalog.js';
import { loanRate, bankRate, pct, ensureBank, bondRate, bondValue, longRate, rateGap, gapWord, bondSellValue, sellBond, creditOf, creditWord, loanCap } from './bank.js';
import * as EX from './stocks.js';
import * as CZ from './casino.js';
import { hcartIcon } from './render/cart.js';   // Build 805
import { hotbarRects, paperIcon, itemSprite } from './render/hud.js';   // Build 676: the waybill's crate cards
import { whIcon, whColdIcon, whReeferIcon, whCraneIcon, whRollerIcon } from './render/warehouse.js';
import { plantSprite, twinSprite, bigTankSprite, xmasTreeIcon, presentsSprite, snowballIcon } from './render/sprites.js';
import { unlockPath, unlockWords } from './unlocks.js';
import { CHAPTERS, entries as guideEntries, find as guideFind, panelLink, tileLink } from './guide.js';   // Build 646: Farm 101 (649: the links to it)   // Build 414, 620: the twin, 632: the tree's icon
import { webLogo } from './render/web.js';   // Build 408   // Build 399 (407: the cold room's)
import * as DIAG from './diag.js';
import { CHANGES } from './changes.js';   // Build 365
import { friendPages, setFriendPages, tipsyScreen, setTipsyScreen } from './prefs.js';
import { festive, festivePref, setFestive } from './festive.js';   // Build 622
import { drawCakeAsk, drawCakeOrders } from './render/cakeorders.js';   // Build 836
import { drawCakeTable } from './render/cakepanel.js';   // Build 835
import { drawStand, drawOffer, drawPictures } from './render/offer.js';   // Build 761
import * as DL from './dealer.js';
import { drawComputer } from './render/computer.js';   // Build 760
import * as MS from './measures.js';   // Build 428
import { HOW_W, HOW_H, HOW_Z, HOW_STEP, HOW_DISHES, HOW_FARM, HOW_SHOP, howCard, howAt, drawHow } from './render/howto.js';
import * as RA from './races.js';   // Build 479
import * as CRc from './course.js';   // Build 485
import { wheelImage, pestIcon, eggIcon, bjCardSprite } from './render/cellar.js';
import { drawText, textWidth } from './render/font.js';
import * as M from './market.js';
import { MARKET } from './market.js';
import { fertDescribe, STAT_LABEL, contributions, pulls, fertGrade, GRADE_WORD, starsWord, fertLook } from './fertiliser.js';
import { gameHoursWord, gameAndReal, RARE_TRAITS, shownSurface, defaultSurface, scoville, scovilleText, makeSpecies, STARTER_GENOMES } from './genetics.js';
import { savedCopy, SLOTS, activeSlot, slotRaw, slotFarm, deserialize } from './save.js';
const isDone = it => /^(You have|All trays|Biggest|Sharpest|Quickest|Fully extended)/.test(it.blocked || '');   // bought, or as far as it goes
const shapeWord = g => `${shownSurface(g) !== defaultSurface(g.archetype) ? shownSurface(g) + ' ' : ''}${g.archetype}${g.shapeMix > 0 ? '–' + g.shape2 : ''} ${g.family}`;   // the skin only when it is not the shape's own

// Build 285: the page the UI draws into. Normally the document; while the host draws a co-op guest's panel, a hidden copy
// of the panel (inRoot), so the guest's panel never touches the host's screen. An element the copy lacks (the money, the
// hotbar) is a stand-in nobody sees.
let ROOT = document; const STANDIN = {};
const $ = id => ROOT === document ? document.getElementById(id) : ROOT.querySelector('#' + id) || STANDIN[id] || (STANDIN[id] = document.createElement('div'));
export const standIn = id => STANDIN[id] || null;   // Build 290: what a guest's hover card would show
export const inRoot = (root, fn) => { const r0 = ROOT; ROOT = root; try { return fn(); } finally { ROOT = r0; } };
// what a guest is sent of a panel the host drew for them: its words and layout, and each canvas's picture
export function panelSnapshot(root) {
  const body = root.querySelector('#panel-body'), copy = body.cloneNode(true), cv = body.querySelectorAll('canvas'), cc = copy.querySelectorAll('canvas'), pics = [], seen = new Map();
  cc.forEach((c, i) => { let u = ''; try { u = cv[i].toDataURL(); } catch {} if (!seen.has(u)) { seen.set(u, pics.length); pics.push(u); } c.dataset.pic = seen.get(u); });
  const ia = body.querySelectorAll('input, select, textarea'), ib = copy.querySelectorAll('input, select, textarea');
  ib.forEach((x, i) => { if (x.type === 'checkbox' || x.type === 'radio') { if (ia[i].checked) x.setAttribute('checked', ''); else x.removeAttribute('checked'); } else if (x.tagName === 'TEXTAREA') x.textContent = ia[i].value; else x.setAttribute('value', ia[i].value); });
  return { title: root.querySelector('#panel-title').textContent, key: root.querySelector('#panel-box').dataset.key || '', html: copy.innerHTML, pics, how: (b => !b ? false : b.title === 'How this works' ? (b.classList.contains('on') ? 'help-on' : 'help') : 'howto')(root.querySelector('#panel-how')) };   /* Build 751: which button it is */
}
// where an element sits under the panel body, as child indexes, and back
const pathTo = (body, e) => { const p = []; while (e && e !== body) { const par = e.parentElement; if (!par) return null; p.unshift([...par.children].indexOf(e)); e = par; } return e === body ? p : null; };
// Build 793: one part of a panel made like its new copy without replacing it, so the slider being dragged stays in your hand
function morph(a, b, held) {
  if (a === held || a.isEqualNode(b)) return; if (a.nodeName !== b.nodeName) return void a.replaceWith(b.cloneNode(true)); if (a.nodeType !== 1) { a.data = b.data; return; }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name); for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  if (a.childNodes.length === b.childNodes.length) [...a.childNodes].forEach((c, i) => morph(c, b.childNodes[i], held)); else if (!a.contains(held)) a.replaceChildren(...[...b.childNodes].map(n => n.cloneNode(true)));
}
export const pathFrom = (body, p) => p.reduce((n, i) => n?.children[i], body);
// money a day for the cards: short, no cents past $10
const perDay = v => (v >= 1000 ? formatMoney(v) : '$' + (v >= 10 ? Math.round(v) : v.toFixed(1))) + ' a day';
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
// Fill a details box without letting the panel shrink back: the box keeps the tallest height it has shown, so the
// slots under the cursor never jump away and back as the card changes (the flicker at a slot's edge).
function setDetails(d, html) { d.innerHTML = html; const h = d.offsetHeight; if (h > (d.minH || 0)) { d.minH = h; d.style.minHeight = h + 'px'; } }
// Build 290: the stack under a drag: a copy of the slot, its picture drawn in again (a copied canvas comes blank)
const ghostOf = sl => { const gh = sl.cloneNode(true), a = sl.querySelectorAll('canvas'); gh.querySelectorAll('canvas').forEach((c, i) => { try { c.getContext('2d').drawImage(a[i], 0, 0); } catch {} }); gh.className = 'pslot drag-ghost'; return gh; };
// Build 767 (Cillian: show the multipliers where you cook): what every grade pays, the one you are on lit
/* Build 796: a line of food by grade: how many of each, and what one fetches */
const each2 = k => k.hi - k.lo < 0.01 ? formatMoney(k.hi) : `${formatMoney(k.lo)} to ${formatMoney(k.hi)}`;
const gradeBits = l => (l.kinds || []).map(k => `<span class="kt-g g${k.grade}">${S.GRADES[k.grade]?.word || ''}</span> ×${k.qty} · ${each2(k)}`).join('<br>');
const gradeRows = l => (l.kinds || []).map(k => `<div class="pc-row muted"><span><span class="kt-g g${k.grade}">${S.GRADES[k.grade]?.word || ''}</span> ×${k.qty}</span><span>${each2(k)} each</span></div>`).join('');
const gradeLadder = (mults, on) => `<div class="kt-ladder">${mults.slice(0, 5).map((v, i) => `<span class="${i === on ? 'on' : ''}"><i>${S.GRADES[i].word}</i>×${v}</span>`).join('')}</div>`;
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const cap = t => t ? t[0].toUpperCase() + t.slice(1) : t;   // Build 705: a bottle's name starts with a capital on its card

// Build 242: a sprite that isn't square, centred on a square canvas so the icon keeps its shape
const freshLine = (it, s) => { const L = S.freshLook(it, s.minutes); return L ? `<div class="pc-fresh ${L.frozen ? 'ice' : L.f >= 1 ? 'ok' : L.f > 0.6 ? 'old' : 'bad'}">${S.freshNote(it, s.minutes)}</div>` : ''; };   // Build 252
export const joinNews = lines => lines.reduce((out, l) => { if (out.length && /^[a-z]/.test(l)) out[out.length - 1] += ' ' + l; else out.push(l); return out; }, []);   // Build 614: see the What's new panel
export function itemIcon(item, species, size = 48) {
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
  let src = null;
  if (item.kind === 'tool') src = toolIcon(item.tool);
  else if (item.kind === 'seed') { const g = species[item.species]?.genome; src = g ? ((g.corm || 0) >= 0.5 ? cormIcon(g) : seedIcon(Math.round(g.hue1), g.sat1, g.light1)) : null; }   // Build 482: saffron's corm as a bulb
  else if (item.kind === 'crop') { const sp = species[item.species]; src = sp ? produceSprite(sp, false, !!item.u) : null; }
  else if (item.kind === 'product') { const sp = species[item.species]; src = sp ? driedSprite(sp) : null; }
  else if (item.kind === 'fert') src = fertIcon(fertLook(item.fert));
  else if (item.kind === 'fuel') src = fuelIcon();
  else if (item.kind === 'fueltank') src = stationIcon('fueltank');   // Build 247
  else if (item.kind === 'drain') src = drainIcon();   // Build 718
  else if (item.kind === 'fishfeeder') src = fishFeederIcon();   // Build 725
  else if (item.kind === 'path' || item.kind === 'lamp') src = decoIcon(item);   // Build 791
  else if (item.kind === 'easel') src = easelIcon();
  else if (item.kind === 'picture') src = pictureIcon(item);   // Build 795
  else if (item.kind === 'stockboard') src = stockBoardIcon();   // Build 734
  else if (item.kind === 'pondmat') src = pondMatIcon();   // Build 728
  else if (['desal', 'cistern', 'solar', 'battery', 'cable', 'bin'].includes(item.kind)) src = stationIcon(item.kind);   // Build 384: and the bulk bin   // Build 349 (Build 358: solar)
  else if (item.kind === 'stationplan') src = stationPlanIcon();   // Build 307
  else if (item.kind === 'cover') src = coverIcon();
  else if (item.kind === 'bottle') src = bottleIcon(item.sips ?? 0);
  else if (item.kind === 'ale') src = aleBottleIcon(BAR_ALE);   // Build 499 (663: a bottle)
  else if (item.kind === 'sprinkler') src = sprinklerSprite(item.level || 0, 0);
  else if (item.kind === 'pipe') src = pipeSprite(10);
  else if (item.kind === 'pump') src = pumpIcon(item.level || 0);
  else if (['generator', 'line', 'belt', 'picker', 'hopper', 'dryer', 'splitter', 'filter', 'gate', 'dcrate', 'planter', 'pusher', 'coverrail'].includes(item.kind)) src = stationIcon(item.level && ['generator', 'picker', 'planter', 'dryer', 'belt'].includes(item.kind) ? item.kind + item.level : item.kind);
  else if (item.kind === 'chest') src = chestSprite(false, false, item.level || 0);
  else if (item.kind === 'seedrack') src = seedRackIcon();   // Build 195
  else if (item.kind === 'compostbin') src = compostBinIcon();
  else if (item.kind === 'breedbench') src = breedBenchIcon();   // Build 762
  else if (item.kind === 'xmastree') src = xmasTreeIcon();   // Build 632: the catalogue row had a blank
  else if (item.kind === 'presents') src = presentsSprite(); else if (item.kind === 'snowball') src = snowballIcon();   // Build 644
  else if (item.kind === 'egg') src = henEggIcon(eggLook(species[item.species]));   // Build 316
  else if (item.kind === 'hen') src = henIcon(item.level ?? 1);
  else if (item.kind === 'rooster') src = roosterIcon(item.level ?? 1);   // Build 332
  else if (item.kind === 'bird' || item.kind === 'bcrate') src = item.birds ? birdCrateSprite(item.birds) : birdCrateIcon();
  else if (item.kind === 'fence') src = fenceIcon();   // Build 336
  else if (item.kind === 'fgate') src = fenceGateIcon();
  else if (item.kind === 'meat') src = meatIcon(item.product);   // Build 333
  else if (item.kind === 'feeder') src = feederIcon(item.level || 0);
  else if (item.kind === 'coop') src = coopIcon();
  else if (item.kind === 'barn') src = barnIcon();   // Build 360
  else if (item.kind === 'stable') src = stableIcon();   // Build 477
  else if (item.kind === 'mare' || item.kind === 'stallion' || item.kind === 'horse') src = horseIcon('mare', item.level || 0);
  else if (item.kind === 'cow' || item.kind === 'bull') src = cowIcon(item.kind, item.kind === 'bull' ? 2 : 0);
  else if (item.kind === 'milk') src = milkIcon();
  else if (item.kind === 'withered') src = witheredSprite();
  else if (kitchenIcon(item)) src = kitchenIcon(item);   // Build 247: the kitchen's, all in one place
  else if (item.kind === 'pulled') { const sp = species[item.species]; src = sp ? cropSprite(sp, item.unknown ? 1 : 2, 0) : witheredSprite(); }
  if (src) ctx.drawImage(src, 0, 0, size, size);
  if (item.kind === 'dish' && item.mt > 0) { const u = size / 24; ctx.fillStyle = '#3a2a1a'; ctx.fillRect(1 * u, 1 * u, (2 + 3 * item.mt) * u, 4 * u); for (let i = 0; i < item.mt; i++) { ctx.fillStyle = '#f2c230'; ctx.fillRect((2 + 3 * i) * u, 2 * u, 2 * u, 2 * u); } }   // Build 612: a pip for each tier of mastery it was made under
  return c;
}

// Build 312: the controls, as Settings lists them
const CONTROLS = [
  [['W', 'A', 'S', 'D'], 'Walk (the arrow keys too)'], [['Click'], 'Use what you hold on the tile you point at'], [['Hold click'], 'Pick up a machine, a rack or a chest to carry it'],
  [['Right click'], 'Take the crops off a belt or out of a machine'], [['E'], 'Open or use what you stand by'], [['1 – 0'], 'Pick a pocket (the mouse wheel too)'],
  [['Drag'], 'Move things between pockets'], [['T'], 'Hold for emotes, point at one, let go'], [['M'], 'The farm map'], [['P'], 'The planting plan'], [['Q'], 'Drop one of what is in hand (Shift+Q: the stack; or drag it out of the pockets); walk over it to pick it up'],
  [['N'], 'The network view: what is fed, powered and running'], [['I'], 'How things work, on the hover card'], [['Tab'], 'On the walk to the market: watch a friend'],
  [['Space', 'Enter'], 'Skip a scene'], [['F3'], 'Frame rate and lag spikes'], [['Esc'], 'Close a panel, or open Settings'],
];
// Build 765: what the plant earns: a bed's worth, or a tree's with its beds said (Cillian: a tree takes four and read as poor)
const earnsRows = (s, sp, beds) => { const r = S.bedRatePerDay(s, sp); return beds > 1 ? `<div class="pc-row"><span>Tree earns</span><span>${perDay(r * beds)}</span></div><div class="pc-row"><span>Each of its ${beds} beds</span><span>${perDay(r)}</span></div>` : `<div class="pc-row"><span>Bed earns</span><span>${perDay(r)}</span></div>`; };
if (typeof document !== 'undefined' && document.addEventListener) watchZoom();
const BIG_TEXT = new Set(['caketable', 'cakeask', 'cakeorders', 'stove', 'bowl', 'oven', 'cutboard', 'mill', 'churn', 'crock', 'cold', 'cheesevat', 'henhouse', 'barn', 'stable', 'pond', 'stock', 'catalogue', 'wheel', 'basket', 'roots', 'egg', 'crash', 'bj', 'pk', 'pkc', 'plinko', 'cashier', 'bookie', 'stand', 'snacks', 'raceres', 'course', 'ex', 'bank', 'treasury']);   // Builds 815-817, 832-833
export class UI {
  constructor(game) {
    this.game = game; this.root = ROOT;   // Build 289
    this.held = null;   // {inv, index} item picked up in a slot UI
    this.openPanel = null;
    try { this.helpOpen = localStorage.getItem('farm.help') === '1'; } catch { this.helpOpen = false; }   // Build 171: the hover card's how-it-works, kept open or shut
    $('panel-close').onclick = () => this.closePanel();
    $('panel').addEventListener('mousedown', e => { if (e.target === $('panel')) this.closePanel(); });
  }
  get state() { return this.game.state; }
  // Build 289: a lookup inside this UI's own page (the document, or the hidden copy a co-op guest's panels are drawn in), for
  // the cellar's games that draw as they run
  q(sel) { return (this.root || document).querySelector(sel); }
  qa(sel) { return (this.root || document).querySelectorAll(sel); }

  // ---------- HUD ----------
  updateHud() {
    if (!$('money')) return;
    const s = this.state;
    $('money').textContent = formatMoney(s.money);
    $('title').textContent = titleFor(s.lifetime) + (seedBookBonus(s) ? ` · seed book +${Math.round(seedBookBonus(s) * 100)}%` : '');
    $('clock').textContent = S.clockText(s) + (s.rainToday ? ' ☂' : '');
    const pct = Math.max(0, s.energy / S.energyCap(s) * 100);   // Build 431: the bar is bigger while you are well fed
    $('energy-fill').style.width = pct + '%';
    $('energy-fill').style.background = pct < 20 ? 'var(--red)' : pct < 50 ? 'var(--gold)' : 'var(--green)';
    $('energy-text').textContent = `${Math.round(s.energy)} / ${S.energyCap(s)}`;
  }
  renderHotbar() {
    const bar = $('hotbar'); if (!bar) return; bar.innerHTML = '';
    for (let i = 0; i < this.state.inventory.slots.length; i++) {
      const slot = this.slotEl(this.state.inventory, i, i === this.game.selected, String(i + 1));
      slot.onclick = () => { this.game.selected = i; this.renderHotbar(); };
      bar.appendChild(slot);
    }
  }
  slotEl(inv, i, active, key) {
    const it = inv.slots[i];
    const d = el('div', 'slot' + (active ? ' active' : ''));
    if (key) d.appendChild(el('span', 'key', key));
    if (it) {
      d.appendChild(itemIcon(it, this.state.species));
      if (it.kind !== 'tool') d.appendChild(el('span', 'qty', it.qty));
      d.title = itemName(it, this.state.species) + (it.kind === 'fert' ? ` (${GRADE_WORD[fertGrade(it.fert)]}): ` + fertDescribe(it.fert) : '');
    }
    return d;
  }
  toastRes(r) { this.toast(r?.msg, r?.ok === false ? 'warn' : ''); }   /* Build 565: an action's result: refused is a warning */
  // Build 564: a toast is a note (a coloured left rule: bark; clay for `warn`, leaf for `good`); at most three on screen, the oldest going first
  toast(msg, kind = '') { if (!msg) return; if (!kind && /^\+/.test(msg)) kind = 'good';   /* Build 565: a plus is a gain */
    const box = $('toasts'), t = el('div', 'toast' + (kind ? ' ' + kind : ''), esc(msg)); while (box.children.length >= 3) box.firstChild.remove(); box.appendChild(t); setTimeout(() => t.remove(), 3000); }

  // ---------- hover card: everything on the tile, layered ----------
  hover(tile, x, y, screenX, screenY) {
    const card = $('hover-card');
    const s = this.state; if (tile?.part && !s.market?.at) { const A = S.cropAnchor(s, x, y); if (A) { tile = A.t; x = A.x; y = A.y; } }   // Build 765: any of a tree's four beds shows the tree
    { const it = this.game.hotbarItem?.(); if (it?.kind === 'seed' && tile?.tilled && !tile.crop && S.isTreeSpecies(s.species[it.species])) screenX += CONFIG.tile * CONFIG.scale * 1.7; }   // clear of the tree shown there
    if (!tile || this.game.hit?.kind === 'eat' || this.game.emoteWheel) { card.classList.add('hidden'); return; }   // Build 312: not over the emote wheel
    const info = this.game.tileInfo(x, y);
    if (!info || !info.title) { card.classList.add('hidden'); return; }   // Build 343: an empty card is no card   // Build 152: nothing to say here (the cellar's bare floor crashed this)
    const more = this.helpOpen, folded = !!tile.crop && !tile.crop.dead;   // Build 630: a growing crop's card is folded: the plant, its progress, the harvest; the soil, the notes and the traits behind I (Cillian: taller than the screen)
    let html = `<div class="pc-title">${esc(info.title)}${info.help || folded ? `<span class="pc-info${more ? ' on' : ''}">${more ? 'I: less' : folded ? 'I: more' : 'I: how it works'}</span>` : ''}</div>`;   // Build 171: how it works sits behind the i (the I key)
    if (info.sub) html += `<div class="pc-sub">${esc(info.sub)}</div>`;
    if (info.help) html += this.helpOpen ? `<div class="pc-help"><div class="pc-help-head">How it works</div>${esc(info.help)}</div>` : '';
    for (const p of info.parts || []) html += `<div class="pc-part"><div class="pc-part-head">${esc(p.head)}</div><div class="pc-sub">${esc(p.text)}</div></div>`;   // Build 168: a section a machine
    if (tile.t === 'grass' && tile.tilled) {   /* Build 750: the moisture always (Cillian: without I); the water's cleanness and the fertiliser stay folded */
      const m = Math.round(S.moistureOf(tile)), st = S.moistureState(tile);
      const col = { dry: '#c98a3c', moist: '#7fb04a', wet: '#3f8fd6', soggy: '#5a4ea8' }[st];
      const note = { dry: 'Too dry to grow. Water it.', moist: 'Growing slowly. A little more water.', wet: 'Just right.', soggy: 'Waterlogged: roots can\'t breathe.' }[st];
      html += `${folded ? '' : '<div class="pc-sec">Soil</div>'}<div class="pc-row"><span>Moisture</span><span>${m}% · ${S.litres(m).toFixed(2)} of ${CONFIG.soil.bedLitres} L · ${st}</span></div>${bar(m, col, [CONFIG.soil.idealMin, CONFIG.soil.idealMax])}${folded && st === 'wet' ? '' : `<div class="pc-note">${note}</div>`}`;   /* Build 825: on a crop's card the word 'wet' says it */   // Build 406: the just-right band marked
      if (m > 0 && !folded) html += `<div class="pc-row"><span>Water in it now</span><span>${Math.round((tile.cw || 0) * 100)}% clean</span></div>`;   // Build 349
      if (tile.fert && (!folded || more)) html += `<div class="pc-row"><span>Fertiliser</span><span>${esc(tile.fert.name)}</span></div>${folded ? `<div class="pc-row pc-why"><span></span><span>${esc(fertDescribe(tile.fert))}</span></div>` : `<div class="pc-note">${esc(fertDescribe(tile.fert))}</div>`}`;
    }
    if (tile.crop) {
      const c = tile.crop, sp = s.species[c.speciesId], g = sp.genome, stage = S.cropStage(c);
      const m = S.feltMoisture(tile, g), wg = S.weatherGrowth(s, g, !!tile.cover), factor = S.moistureGrowthFactor(m) * wg;   // Build 344: the season and the day's weather in the estimate
      let name, hint = '';
      if (c.dead) name = c.unknown ? 'A withered plant' : `Withered ${sp.name}`;
      else if (c.unknown) { name = stage === 0 ? 'A seed' : stage === 1 ? 'An unknown sprout' : `Looks like a ${FAMILY_WORD[g.family]}`; hint = c.fromBird && stage === 0 ? 'Dropped by a bird. Keep the soil moist.' : stage === 1 ? 'Too small to tell yet.' : 'You\'ll know it when it ripens.'; }
      else name = sp.name;
      html += `${folded ? '' : `<div class="pc-sec">${stage === 0 ? 'In the soil' : 'Plant'}</div>`}<div class="pc-row pc-who"><span class="pc-name tier-${c.unknown ? 'unknown' : sp.tier}">${esc(name)}</span><span>${c.unknown ? '' : `${sp.tier} · gen ${g.gen || 0}`}</span></div>`;   // Build 236 (825: on the name's own line)
      if (hint) html += `<div class="pc-note">${esc(hint)}</div>`;
      if (!c.dead) {
        const rf = S.rotFactor(s, c), rp = stage === 3 && c.ripeAt != null && S.ripensOf(s, sp) ? S.ripeness(s, c) : null, stageName = stage === 3 ? (rf < 1 ? 'Overripe' : rp == null ? 'Ripe' : rp < 1 ? 'Ripening' : 'At its peak') : ['Seed', 'Sprout', 'Growing'][stage];   // Build 346: fruit ripens on after it is grown
        html += rp != null && rf >= 1 ? `<div class="pc-row"><span>${stageName}</span><span>${Math.floor(rp * 100)}%</span></div>${bar(rp * 100, '#e9a93a')}` : `<div class="pc-row"><span>${stageName}</span><span>${Math.floor(c.growth)}%</span></div>${bar(c.growth, '#5cb85c')}`;
        html += `<div class="pc-row"><span>Health</span><span>${Math.round(c.health)}%</span></div>${bar(c.health, c.health > 50 ? '#5cb85c' : '#d9453d')}`;
        const gameH = gameAndReal;   // Build 397: game time, as the other rows (Build 398: and real minutes beside it)
        if (stage === 3 && rf >= 1 && rp != null && rp < 1) { const h = (1 - rp) * g.ripeHours * CONFIG.crop.ripenShare; html += `<div class="pc-row"><span>Ripe in</span><span>${gameH(h)}</span></div><div class="pc-note">Pick it now, or ripe for a star more.</div>`; }
        else if (stage === 3 && rf >= 1 && rp != null) { const left = S.ripeHoursLeft(s, c); html += `<div class="pc-note good">At its peak: pick it now for a star more.${left != null ? ` It holds for ${left < 1 ? 'under an hour' : '~' + Math.ceil(left) + ' h'}, then it starts to rot.` : ''}</div>`; }
        else if (stage === 3 && rf >= 1) { const left = S.ripeHoursLeft(s, c); html += `<div class="pc-note">Ripe. Click it to harvest.${(g.corm || 0) >= 0.5 && !more ? ' Pickers leave it: it is too delicate for them.' : ''}${left != null ? ` It keeps for ${left < 1 ? 'under an hour' : '~' + Math.ceil(left) + ' h'}, then it starts to rot.` : ''}</div>`; }
        if (stage === 3 && rf < 1) html += `<div class="pc-note warn">Overripe: left standing too long. Worth ${Math.round(rf * 100)}% of its price now, and it withers in ~${Math.ceil(rf * CONFIG.crop.rotHours)} h unless you pick it.</div>`;
        const f = tile.fert?.stats || {};
        if (stage < 3) { const base = S.growHoursLeft(s, tile, c, g), hrs = f.speed ? S.growHoursLeft(s, tile, c, g, f.speed) : base, rip = S.ripensOf(s, sp) ? g.ripeHours * CONFIG.crop.ripenShare : 0;   // Build 397: grown, then (fruit that ripens on) ripe; in game time, not real minutes (Build 406: walked hour by hour through nights and seasons)
          html += `<div class="pc-row"><span>Grown in</span><span>${hrs == null ? (factor > 0 ? 'over 120 days' : 'not growing (dry)') : f.speed && gameH(base) !== gameH(hrs) ? `${gameH(base)} → ${gameH(hrs)}` : gameH(hrs)}</span></div>`;
          if (rip && hrs != null) html += `<div class="pc-row"><span>Ripe in</span><span>${gameH(hrs + rip)}</span></div>`; }
        if (more && stage < 3 && !tile.cover && wg < 0.85) html += `<div class="pc-note warn">The cold and the weather slow it today: ${Math.round(wg * 100)}% speed. Under a bed cover it would grow at ${Math.round(S.weatherGrowth(s, g, true) * 100)}%.</div>`;   // Build 344
        if (!c.unknown) { const beds = S.bedsOf(c), g0 = g.count * beds, fy = (f.yield || 0) * 3 * beds, cw = (g0 + fy) * CONFIG.clean.yield * S.cleanShare(c), n = g0 + fy + cw, nStr = v => Number.isInteger(v) ? `${v}` : v.toFixed(1);   // Build 410: what the yield bag and clean water add, as it stands
          html += c.left ? `<div class="pc-row"><span>Still on the tree</span><span>${c.left.qty}× · ${formatMoney(salePrice(s, { species: sp.id }))} each</span></div>` : `<div class="pc-row"><span>Harvest</span><span>${n > g0 + 0.05 ? `about ${nStr(Math.round(n * 10) / 10)}` : g0} · ${formatMoney(salePrice(s, { species: sp.id }))} each</span></div>`;   /* 796 (Cillian: what does 2× → 2.5× mean): one number, and the line under it says where it comes from */
          if (n > g0 + 0.05) html += `<div class="pc-row pc-why"><span></span><span>${[`${g0} from the plant`, fy ? `+${nStr(Math.round(fy * 10) / 10)} yield bag` : '', cw >= 0.05 ? `+${nStr(Math.round(cw * 10) / 10)} clean water` : ''].filter(Boolean).join(', ')}</span></div>`; }
        if (more) html += `<div class="pc-row"><span>Clean water</span><span>${Math.round((tile.cw || 0) * 100)}% now${!c.unknown && c.ch > 0 ? ` · ${Math.round(S.cleanShare(c) * 100)}% of its life` : ''}</span></div>`;   // Build 349 (825: one row; the harvest line says what it adds)
        if (c.need) html += `<div class="pc-note good">A weed has come up beside it: click to pull it. Seeing to it grows it on a little and counts toward a star.</div>`;   // Build 322
        if (more && c.tends) html += `<div class="pc-row"><span>Tended</span><span>${c.tends}× · ${Math.round(Math.min(1, c.tends * CONFIG.tend.starPerTend) * 100)}% chance of a star more</span></div>`;
        if (!c.unknown) html += earnsRows(s, sp, S.bedsOf(c));
        if (more && !c.unknown) html += `<div class="pc-row"><span>Water</span><span>~${(S.poursPerDay(g) * S.L_PER_POUR()).toFixed(1)} L a day</span></div>` + (S.sprinklerCovers(s, x, y) ? `<div class="pc-row"><span>Sprinkler</span><span>keeps it just right</span></div>` : '') + traitRows(sp, s, true);   // Build 630: the water, the measures and the traits behind I
      }
    }
    if (tile.t === 'seedrack' && S.activeTray(s)) {
      s.seedRack.trays.forEach((tr, k) => {
        if (!tr.item) return;
        const sp = s.species[tr.item.species], [lo, hi] = S.seedRange(sp), ready = S.trayReady(s, tr), pct = Math.round(S.trayProgress(s, tr) * 100);
        const realMin = Math.max(0, tr.readyAt - s.minutes) / S.gameMinutesPerRealSecond() / 60;
        html += `<div class="pc-sec">Tray ${k + 1}</div><div class="pc-name tier-${sp.tier}">${esc(sp.name)}</div>`;
        if (ready) html += `<div class="pc-row"><span>Dried</span><span>${tr.item.seeds} seeds</span></div><div class="pc-note">Click to take them.</div>`;
        else html += `<div class="pc-row"><span>Drying</span><span>${pct}%</span></div>${bar(pct, '#e8a23b')}<div class="pc-row"><span>Ready in</span><span>${realMin < 1 ? 'under a minute' : `~${Math.ceil(realMin)} min`}</span></div><div class="pc-note">Click the tray to take the crop back, undried.</div><div class="pc-row"><span>Will give</span><span>${lo === hi ? lo : `${lo}–${hi}`} seeds</span></div>`;
      });
    }
    if (tile.obj?.kind === 'dcrate') {   // Build 171: what is in it, and what it fetches if it goes on tonight
      const its = tile.obj.items || [], n = S.dcrateCount(tile.obj);
      html += `<div class="pc-sec">Inside</div>${bar(n / S.crateHolds(s) * 100, '#f6c453')}`;
      if (n && S.railFood(tile.obj)) html += `<div class="pc-row"><span>${esc(S.crateWords(s, tile.obj))}</span><span>${formatMoney(tile.obj.sold.value)}</span></div><div class="pc-note">Food for a far buyer: it goes by train, not the van.</div>`;   // Build 776
      else if (n && S.foodCrate(tile.obj)) { const P = S.vanPrice(s, its); for (const l of P.lines) html += `<div class="pc-row"><span>${esc(l.name)} ×${l.qty}</span><span>${formatMoney(l.total)}</span></div>${gradeRows(l)}`; html += `<div class="pc-row"><span>On the van tonight</span><span>+${formatMoney(P.total)}</span></div><div class="pc-note">Food: it goes on the van, not the truck.</div>`; }   // Build 275
      else if (n) { const P = S.crateWorth(s, its);
        for (const l of P.lines) { html += `<div class="pc-row"><span>${esc(l.name)} ×${l.qty}</span><span>${formatMoney(l.total)}</span></div>`; if (l.cut) html += `<div class="pc-row muted"><span>&nbsp;&nbsp;${l.full} at the buyer's price, ${l.cut} sold on cheaper</span><span></span></div>`; }
        html += `<div class="pc-row"><span>If it goes tonight</span><span>+${formatMoney(P.total)}</span></div>`;
        if (P.lines.some(l => l.cut)) html += `<div class="pc-note">The buyer takes ${CONFIG.demand.full} of a kind at full price${P.loadedFirst ? ', counting what is on the truck already' : ''}; the rest at ${Math.round(CONFIG.demand.steps[0] * 100)}%, never less.</div>`; }
      else html += `<div class="pc-note">Empty.</div>`;
    }
    if (tile.t === 'crate') {
      const n = S.crateCount(s);
      html += `<div class="pc-sec">Inside</div><div class="pc-row"><span>Filled</span><span>${n} / ${s.crate.capacity}</span></div>${bar(n / s.crate.capacity * 100, '#f6c453')}`;
      const P = S.priceCrate(s, S.allCrateItems(s));
      for (const l of P.lines) { html += `<div class="pc-row"><span>${esc(l.name)} ×${l.qty}</span><span>${formatMoney(l.total)}</span></div>`; if (l.cut) html += `<div class="pc-row muted"><span>&nbsp;&nbsp;${l.full} at the buyer's price, ${l.cut} sold on cheaper</span><span></span></div>`; }
      if (n) { html += `<div class="pc-row"><span>Tonight</span><span>+${formatMoney(P.total)}</span></div>`; if (P.lines.some(l => l.cut)) html += `<div class="pc-note">The buyer takes ${CONFIG.demand.full} of a kind at full price; the rest at ${Math.round(CONFIG.demand.steps[0] * 100)}%, never less.</div>`; }
      else if (s.crate.lastSale) html += `<div class="pc-note">Last pickup: ${s.crate.lastSale.count} crops for ${formatMoney(s.crate.lastSale.total)}.</div>`;
      else html += `<div class="pc-note">Empty. Harvest something and drop it in.</div>`;
    }
    if (tile.tilled && !tile.obj && S.sprinklerCovers(s, x, y) && !folded) html += `<div class="pc-note">Under a sprinkler: kept in the just-right band, day and night.</div>`;   // Build 406
    { const L = tileLink(tile); this.hoverGuide = L; if (L) html += `<div class="pc-hint">H: Farm 101, ${esc(L[1])}</div>`; }   // Build 649
    if (html !== this.lastCard) { card.innerHTML = html; this.lastCard = html; }
    card.classList.remove('hidden');
    const gw = $('game').clientWidth, gh = $('game').clientHeight;
    // Build 150: beside the cursor, never over it: to the right, or to the left when there's no room
    this.fitCard(card, gh); const cw = card.offsetWidth, chh = card.offsetHeight;
    card.style.left = (screenX + 24 + cw <= gw - 8 ? screenX + 24 : Math.max(8, screenX - 24 - cw)) + 'px';
    card.style.top = Math.min(gh - chh - 8, Math.max(8, screenY - 12)) + 'px';
  }
  // Build 813: a card taller than the screen goes in two columns (measured again only when its words or the screen change)
  fitCard(card, gh) { const k = gh + card.innerHTML; if (k === this.fitKey) return; this.fitKey = k; card.classList.remove('two'); if (card.offsetHeight > gh - 16) card.classList.add('two'); }
  hideHover() { $('hover-card').classList.add('hidden'); this.panelHover = false; this.hoverGuide = null; }
  // Build 369: a short card of its own (an effect by the bars), placed as the others are
  hoverNote(title, text, screenX, screenY, good = true) {
    const card = $('hover-card'), html = `<div class="pc-title">${esc(title)}</div><div class="pc-note${good ? '' : ' warn'}">${esc(text)}</div>`; if (html !== this.lastCard) { card.innerHTML = html; this.lastCard = html; } card.classList.remove('hidden');
    const gw = $('game').clientWidth, gh = $('game').clientHeight; this.fitCard(card, gh); const cw = card.offsetWidth, chh = card.offsetHeight;
    card.style.left = (screenX + 24 + cw <= gw - 8 ? screenX + 24 : Math.max(8, screenX - 24 - cw)) + 'px'; card.style.top = Math.min(gh - chh - 8, Math.max(8, screenY - 12)) + 'px';
  }
  // the hotbar card: what the thing in your hand is and the few numbers that matter
  hoverItem(it, screenX, screenY) {
    const card = $('hover-card'), s = this.state, sp = it.species ? s.species[it.species] : null, g = sp?.genome;
    const ageT = it.stage && S.STAGE_TIER[it.stage], ageRing = '', drink = it.kind === 'dish' && it.dish === 'ale' && !!it.stage;   /* Build 695: a drink's stage colours its name like a crop's rank */ /* 705: a cask drink's card shows it as a chip instead */
    let html = `<div class="pc-title${sp ? ' tier-' + sp.tier : ageT && !drink ? ' tier-' + ageT + ageRing : ''}">${drink ? esc(cap(itemName(it, s.species).replace(/ \([a-z]+\)$/, ''))) : esc(itemName(it, s.species))}${it.qty > 1 && it.kind !== 'tool' ? ` <span class="muted">×${it.qty}</span>` : ''}</div>`;
    if (it.kind === 'crop' && sp) {
      const hunger = CONFIG.needs.eatBase + CONFIG.needs.eatPerSize * g.size, energy = Math.round(hunger * CONFIG.needs.eatEnergyPerHunger), [lo, hi] = S.seedRange(sp);
      html += `<div class="pc-sub">${esc(sp.tier)} · gen ${g.gen || 0} · ${esc(shapeWord(g))}</div>` + traitRows(sp, s, true);
      html += `<div class="pc-row"><span>Sells for</span><span>${formatMoney(salePrice(s, it))}${it.qty > 1 ? ` <span class="muted">×${it.qty} = ${formatMoney(salePrice(s, it) * it.qty)}</span>` : ''}</span></div>`;
      if (S.ripensOf(s, sp)) html += it.u ? `<div class="pc-row"><span>Ripeness</span><span class="warn-text">unripe</span></div><div class="pc-note">Picked before its peak. Left in a chest overnight it ripens and gains the star.</div>` : `<div class="pc-row"><span>Ripeness</span><span>ripe</span></div>`;   // Build 356 (393: says which, and a chest ripens it)
      html += `<div class="pc-row"><span>Eat</span><span>+${Math.round(hunger)} food · +${energy} energy</span></div>`;
      const cook = ['factory', 'stove', 'bowl', 'cutboard'].includes(this.openPanel?.key); if (!cook) {   /* Build 793: over a kitchen panel, only what matters there: the whole card was taller than the panel */
      html += sp.sterile ? `<div class="pc-row"><span>On the rack</span><span>nothing (sterile)</span></div>` : `<div class="pc-row"><span>On the rack</span><span>${lo === hi ? lo : `${lo}–${hi}`} seeds</span></div>`;
      html += `<div class="pc-row"><span>Dried</span><span>${formatMoney(salePrice(s, { ...it, kind: 'product', product: 'dried' }))} · ${+dryHours(sp).toFixed(1)} h</span></div>`;   // Build 393: one line
      { const B = CONFIG.brew, f = sp.genome?.family, M = S.isPress(s, { kind: 'crop', species: sp.id }) ? S.makingOf(s, { malt: [{ species: sp.id }], press: true }) : null, w = S.isHops(s, { kind: 'crop', species: sp.id }) ? (a => `a hop: ${a} aroma · +${B.ale.aromaStep[a] ?? 1}`)(S.aromaOf(s, sp.id)) : M ? `presses into ${M.words.split(',')[0]}${M.style ? ` (${S.WINE_RANKS[M.rank]})` : ''}` : B.pressed[f] ? `too little fruit to press (${S.pressFruit(s, sp.id)} of ${B.press.fruit})` : B.brewed[f] ? (b => `dried, brews ${b} ${B.brewed[f]} · +${S.bodyStep(B.brewed[f], b)}`)(S.bodyOf(s, sp.id, B.brewed[f])) : null;   /* 712: a malt's body and a hop's aroma, with their steps */ if (w) html += `<div class="pc-row"><span>Brewing</span><span>${w.replace('rose ', 'rosé ')}</span></div>`; }   /* Build 698: what it makes in the brewery, so a bred crop can be read */
      html += earnsRows(s, sp, S.isTreeSpecies(sp) ? 4 : 1) + `<div class="pc-row"><span>Water</span><span>~${(S.poursPerDay(g) * S.L_PER_POUR()).toFixed(1)} L a day</span></div>`;
      html += `<div class="pc-note">Click yourself to eat it. Drop it in the crate to sell.</div>`; }
    } else if ((it.kind === 'egg' || it.kind === 'milk' || it.kind === 'butter' || it.kind === 'meat') && sp) {   // Build 368: what the farm's animal food is worth and what it is for
      const each = salePrice(s, it), fed = `${esc(sp.name)}-fed${it.q ? ' ' + '★'.repeat(it.q) : ''}`;
      html += `<div class="pc-sub">${it.kind === 'egg' ? `laid by a hen fed on ${esc(sp.name)}` : it.kind === 'milk' ? `from a cow fed on ${esc(sp.name)}` : it.kind === 'butter' ? `churned from ${fed} milk` : CONFIG.beef.cuts[it.product] != null ? `from a ${fed} beast` : `from a ${fed} bird`}</div>`;
      html += `<div class="pc-row"><span>${it.kind === 'butter' ? 'Worth' : 'Sells for'}</span><span>${formatMoney(each)}${it.qty > 1 ? ` <span class="muted">×${it.qty} = ${formatMoney(each * it.qty)}</span>` : ''}</span></div>` + freshLine(it, s);
      html += `<div class="pc-note">${it.kind === 'egg' ? `Worth ${CONFIG.hens.eggMult}× the grain its hen ate, stars and all. It keeps. Sells by the crate on the truck. Left in the nest for a broody hen, a hen chick from it is a golden hen or a silkie ${Math.round(S.giftChance(s, it.species) * 100)}% of the time: the dearer the grain, the likelier. In a dough at the mixing bowl it makes bread golden and soft (with butter, a brioche crumb) and pastry richer; at the oven, an egg wash glazes the crust. Stirred into soup it goes silky: an egg drop soup.` : it.kind === 'milk' ? 'Sells by the crate on the truck. In soup it makes a cream soup, in a dough a soft loaf; the butter churn turns it to butter. Keeps longer in the fridge.' : it.kind === 'butter' ? 'Can\'t be sold as it is: wrap it at the churn with butter paper. In the mixing bowl: flaky pastry, a rich loaf. Keeps for weeks in the fridge.' : it.product === 'whole' ? 'Sells by the crate on the truck. A whole bird won\'t go in a pot: the butcher cuts it into pieces.' : it.product === 'bones' ? 'Sells by the crate on the truck. In soup it makes stock.' : it.product === 'beefbones' ? 'Sells by the crate on the truck. In soup the marrow makes a rich stock, creamy as a splash of milk.' : it.product === 'steak' || it.product === 'roast' ? 'Sells by the crate on the truck. No dish takes it yet.' : 'Sells by the crate on the truck. In soup, pie or bread; cook it through, or it is still pink.'}</div>`;   /* 607: beef */
    } else if (it.kind === 'product' && sp) {
      html += `<div class="pc-sub">dried ${esc(shapeWord(g))} · gen ${g.gen || 0}</div>`;
      html += `<div class="pc-row"><span>Sells for</span><span>${formatMoney(salePrice(s, it))}${it.qty > 1 ? ` <span class="muted">×${it.qty} = ${formatMoney(salePrice(s, it) * it.qty)}</span>` : ''}</span></div>`;
      html += `<div class="pc-row"><span>Fresh it was</span><span>${formatMoney(salePrice(s, { kind: 'crop', species: it.species, q: it.q }))} · dried ×${driedFactor(sp).toFixed(2)}</span></div>`;
      html += `<div class="pc-note">Its own line at the cart's buyer, apart from the fresh crop. Shoppers at the market ask for dried goods by name.${it.q ? ' Stars count for half once it is dried.' : ''}</div>`;
    } else if (drink) {   // Build 705 (Cillian: what a bottle's card should tell you): its age and how rare it is as two chips, how long it aged, its strength, the crop and its parents, what it pays and what it would have
      const K = CONFIG.brew.cask, st = it.stage, P = K.peak[it.strength] || K.peak.session, stages = K.stages, at = stages.findIndex(([id]) => id === st), next = stages[at + 1], resDays = Math.round(stages[stages.length - 1][1] * P), RC = UI.LIST_RC;
      const chipCol = { flat: '#4d4d4d', young: '#4d4d4d', conditioned: '#3f7a1f', aged: '#2a5f9a', vintage: '#7a2a9a', reserve: '#a86a00' }[st] || '#4d4d4d';
      html += `<div class="drink-chips"><span class="age-chip${st === 'reserve' ? ' age-reserve' : ''}" style="background:${chipCol}">${st.toUpperCase()}</span>${it.style ? `<span class="rar-chip${(it.rank || 0) >= 4 ? ' rar-top' : ''}" style="border-color:${RC[it.rank || 0]};color:${RC[it.rank || 0]}">${S.WINE_RANKS[it.rank || 0].toUpperCase()} ×${CONFIG.brew.press.rankMult[it.rank || 0]}</span>` : ''}</div>`;
      if (it.days != null) html += `<div class="pc-row"><span>Aged</span><span>${it.days} ${it.days === 1 ? 'day' : 'days'}${st === 'flat' ? ' · opened flat' : st === 'reserve' ? ' · at its best' : next ? ` · ${next[0]} at ${Math.ceil(next[1] * P)}` : ''}</span></div><div class="age-bar"><b style="width:${Math.min(100, Math.round(it.days / resDays * 100))}%;background:${chipCol}"></b></div>`;
      html += `<div class="pc-row"><span>Strength</span><span>${it.strength || 'session'}${it.units ? ` · ${it.units} ${it.brewKind === 'wine' || it.brewKind === 'cider' ? 'fruit' : 'malt'}` : ''}</span></div>`;
      { const c = it.crop && s.species[it.crop]; if (c) { const ps = (c.parents || []).map(id => s.species[id]?.name).filter(Boolean); html += `<div class="pc-row"><span>${it.brewKind === 'wine' || it.brewKind === 'cider' ? 'Pressed from' : 'Brewed from'}</span><span>${esc(c.name)}</span></div><div class="pc-row pc-from"><span></span><span class="muted">${ps.length === 2 ? `${esc(ps[0])} × ${esc(ps[1])}` : ps.length ? `from ${esc(ps[0])}` : 'wild'}</span></div>`; } const h = it.hop && s.species[it.hop]; if (h) html += `<div class="pc-row"><span>Hopped with</span><span>${esc(h.name)} · ${it.aroma}</span></div>`; }   /* 712: the hop, named here now its taste is in the drink's name */
      if (S.MASTERY_TYPES.includes(S.dishType(it.dish)) && it.mt > 0) html += `<div class="pc-row"><span>Known for</span><span>made at ×${CONFIG.kitchen.mastery.mults[it.mt - 1]}</span></div>`;
      { const now = S.eachNow(it, s.minutes); html += `<div class="pc-row"><span>The van pays</span><span><b>${formatMoney(now)}</b>${it.qty > 1 ? ` <span class="muted">×${it.qty} = ${formatMoney(now * it.qty)}</span>` : ''}</span></div>`; if (it.best > it.each + 0.01) html += `<div class="pc-row muted"><span>Left in the cask</span><span>up to ${formatMoney(it.best)}</span></div>`; }
      html += `<div class="pc-note drink-note">Bottled: it ages no more.${it.style && it.brewKind !== 'wine' && it.brewKind !== 'cider' ? ' How rare it is: the malt\'s taste and the hop\'s, added.' : it.style ? ((it.rank || 0) >= 4 ? (it.brewKind === 'cider' ? ' A gold seal: the rarest cider.' : ' Gold foil, sealed: the rarest wine.') : ` The ${['red', 'green', 'silver', 'gold'][it.rank || 0]} ${it.brewKind === 'cider' ? 'seal' : 'foil'} says how rare; the label, how old.`) : ' The cask ages it; a bottle keeps as it is.'}</div>`;
    } else if (it.kind === 'dish') {   // Build 242: a jar of jam under your label
      const e = S.ensureKitchen(s).book[it.name];
      html += `<div class="pc-sub">${esc(it.label || S.labelOf(s))} · <span class="kt-g g${it.grade}">${S.GRADES[it.grade]?.word || ''}</span></div>`;
      /* Build 796 (Cillian: two jams of one name at different prices): the price taken apart, then what earned the grade */
      { const known = S.MASTERY_TYPES.includes(S.dishType(it.dish)), mm = it.mt > 0 ? CONFIG.kitchen.mastery.mults[it.mt - 1] : 1, W = it.why;
        if (it.raw > 0 && it.dish !== 'cheese' && !S.isPoor(it)) html += `<div class="pc-row"><span>What went into it</span><span>${formatMoney(it.raw)}</span></div><div class="pc-row"><span>Cooked ${esc(S.GRADES[it.grade]?.word || '')}</span><span>×${(it.each / it.raw / mm).toFixed(2)}</span></div>`;
        if (known && mm > 1) html += `<div class="pc-row"><span>Known for, when made</span><span>×${mm}</span></div>`;
        if (W) html += `<div class="pc-row"><span>Taste</span><span>${Math.round(W.t * 100)}%</span></div><div class="pc-row"><span>Cooking</span><span>${Math.round(W.c * 100)}%</span></div><div class="pc-row"><span>Stars in it</span><span>${W.s ? W.s.toFixed(1) : 0} of 3</span></div>${W.g && s.species[W.g] ? `<div class="pc-row"><span>Sugar</span><span>${esc(s.species[W.g].name)}</span></div>` : ''}`;
        if (known) html += `<div class="pc-note">${esc(S.dishType(it.dish) === 'icecream' ? 'Ice cream' : S.dishType(it.dish)[0].toUpperCase() + S.dishType(it.dish).slice(1))}: ${esc(S.masteryWords(s, it.dish))}, for the ones made after.</div>`; }
      if (it.style) { const R = S.WINE_RANKS[it.rank || 0]; html += `<div class="pc-row"><span>Rarity</span><span>${R}</span><span class="muted">&nbsp;×${CONFIG.brew.press.rankMult[it.rank || 0]}</span></div>`; }   /* Build 700: the wine's rank */
      if (it.dish === 'cheese') { const gm = CONFIG.kitchen.cheese.grade[it.grade ?? 2], raw = it.raw > 0 ? it.raw : it.base || it.each, d = it.aged || 0;   /* Build 808 (Cillian: excellent cheese isn't 1.15x): the price taken apart, so the grade's share can be seen */
        html += `<div class="pc-row"><span>Milk and what went in</span><span>${formatMoney(raw / gm)}</span></div><div class="pc-row"><span>Set ${esc(S.GRADES[it.grade ?? 2].word)}</span><span>×${gm}</span></div>${d > 0 ? `<div class="pc-row"><span>Aged ${Math.floor(d)} ${Math.floor(d) === 1 ? 'day' : 'days'}</span><span>×${S.ageMult(it, d).toFixed(2)}</span></div>` : ''}${it.blue ? `<div class="pc-row"><span>Turned blue</span><span>×${CONFIG.kitchen.cheese.blue.mult}</span></div>` : ''}`;
        html += `<div class="pc-row"><span>Firmness</span><span>${S.firmWord(it.firm ?? 0.6)} · ${Math.round((it.firm ?? 0.6) * 100)}%</span></div>${it.stamp ? `<div class="pc-row"><span>Stamp</span><span>${esc(it.stamp)} · the farm's mark, pressed when it came off the shelf</span></div>` : ''}<div class="pc-note">${it.aged ? '' : `Age it on a shelf in the ageing cave: at its best in about ${Math.round(S.peakDays(it))} days, worth ${S.peakMult(it).toFixed(1)}× more. `}It ages only on a shelf down there. Off the shelf it stays just as it is, and never goes mouldy.</div>`; }   // Build 436: a wheel
      if (S.isPoor(it)) html += '<div class="pc-note warn">Poor: the grocer won\'t have it. Eat it, or put it in the compost.</div>'; else { const now = S.eachNow(it, s.minutes); html += `<div class="pc-row"><span>${it.dish === 'icecream' ? 'At the ice cream truck' : 'The van pays'}</span><span>${formatMoney(now)}${it.qty > 1 ? ` <span class="muted">×${it.qty} = ${formatMoney(now * it.qty)}</span>` : ''}${now < it.each ? ` <span class="muted">fresh ${formatMoney(it.each)}</span>` : ''}</span></div>`; html += freshLine(it, s); }
      if (e?.note) html += `<div class="pc-note">${esc(e.note)}</div>`;
      html += `<div class="pc-note">Put it in a delivery crate on the kitchen floor and onto the grocer's van in its yard north of the track: it goes each night.${S.cuttable(it) ? ' Or cut it up on a cutting board and eat it.' : ''}</div>`;
    } else if (it.kind === 'chopped' && s.species[it.species]) {   // Build 256
      html += `<div class="pc-row"><span>Whole, it sells for</span><span>${formatMoney(salePrice(s, { kind: 'crop', species: it.species, q: it.q }))}</span></div>${freshLine(it, s)}<div class="pc-note">For cooking, not for the truck. In a pot it cooks down up to ${Math.round(CONFIG.kitchen.chop.quick * 100)}% faster and adds up to ${CONFIG.kitchen.chop.mult} to the jam's multiplier; in a dough it gains half what the flour does, not a third. A fridge keeps it three times as long.</div>`;
    } else if (it.kind === 'loose') {   // Build 254: off a machine, not packed yet
      html += `<div class="pc-sub"><span class="kt-g g${it.grade}">${S.GRADES[it.grade]?.word || ''}</span></div><div class="pc-row"><span>Packed, the van pays</span><span>${formatMoney(S.eachNow(it, s.minutes))}</span></div>${freshLine(it, s)}<div class="pc-note">Not packed yet: a packer puts it in ${{ jar: 'jars', tub: 'tubs' }[S.packOf(it.dish)] || 'bags'}.</div>`;
    } else if (it.kind === 'slice') {   // Build 251: bread cut for eating
      html += `<div class="pc-sub"><span class="kt-g g${it.grade}">${S.GRADES[it.grade]?.word || ''}</span></div><div class="pc-row"><span>Fills</span><span>+${Math.min(100, S.sliceFood(it))} food</span></div><div class="pc-row"><span>Energy</span><span>+${Math.round(Math.min(100, S.sliceFood(it)) * S.sliceEnergy(it))}</span></div>${freshLine(it, s)}<div class="pc-note">${it.dish === 'cheese' ? `Click yourself to eat it. A better grade fills you more, and so does age${it.ripe ? `: this one +${Math.round(it.ripe * CONFIG.kitchen.cutboard.aged * 100)}%` : ''}. It keeps, and the van won't take it.` : 'Click yourself to eat it. You only eat for the hunger you have, so a thin slice wastes less when you are nearly full.'}</div>`;
      if (S.croutonOk(it, s.minutes)) html += '<div class="pc-note">Day-old: it makes croutons on a soup at the stove.</div>';   // Build 262
    } else if (it.kind === 'flour') {   // Build 248: what each flour is like
      const [gl, wa] = S.flourOf(s, s.species[it.species]), t = S.tasteOf(s.species[it.species], s);
      html += `<div class="pc-row"><span>Gluten</span><span>${S.glutenWord(gl)} <span class="muted">${Math.round(gl * 100)}%</span></span></div><div class="pc-row"><span>Water it drinks</span><span>${(wa * 12).toFixed(1)} cups to 12</span></div><div class="pc-row"><span>Tastes</span><span>${t.sweet >= 0.6 ? 'sweet' : t.earthy >= 0.62 ? 'malty, earthy' : 'mild'}</span></div>${it.q ? `<div class="pc-row"><span>Stars</span><span>${'★'.repeat(it.q)}</span></div>` : ''}`;
      html += `<div class="pc-note">Gluten is what lets a dough rise. Mixing flours averages them. It goes in the mixing bowl.</div>`;
    } else if (it.kind === 'yeast') { html += `<div class="pc-note">Live yeast from the crock. Spoon it into a dough at the mixing bowl: more rises faster, less rises slower and tastes better.</div>`;
    } else if (it.kind === 'salt') { html += `<div class="pc-note">From the cart: the farm can't make it. About 3 spoons to 12 flour; none is a little flat, too much is too much.</div>`;
    } else if (it.kind === 'breadbag') { html += `<div class="pc-note">Labelled ${esc(S.labelOf(s))}. Bread goes in from the oven: open it and click Bag it.</div>`;
    } else if (it.kind === 'caketin') { const J = S.judgeMix(s, it.cake); html += `<div class="pc-sub">Batter for ${it.cake.layers} ${it.cake.layers === 1 ? 'layer' : 'layers'}</div><div class="pc-row"><span>As it stands</span><span class="kt-g g${J.grade}">${S.GRADES[J.grade].word}</span></div><div class="pc-note">Into the oven on medium, and out when it is golden.</div>`;   /* Build 834 */
    } else if (it.kind === 'cakebox') { html += '<div class="pc-note">A cake goes in it from the decorating table.</div>';
    } else if (it.kind === 'cake') { html += `<div class="pc-row"><span>Made</span><span class="kt-g g${it.grade}">${S.GRADES[it.grade].word}</span></div><div class="pc-row"><span>What went in</span><span>${formatMoney(it.raw)}</span></div>${freshLine(it, s).replace('of its price', 'fresh')}<div class="pc-note">Decorated and boxed. It keeps twice as long in the fridge.</div>`;
    } else if (it.kind === 'layer' || it.kind === 'icing') { const ly = it.kind === 'layer'; html += `<div class="pc-row"><span>${ly ? 'Baked' : 'Made'}</span><span class="kt-g g${it.grade}">${S.GRADES[it.grade].word}</span></div><div class="pc-row"><span>What went in</span><span>${formatMoney(it.raw)}</span></div>${freshLine(it, s).replace('of its price', 'fresh')}<div class="pc-note">${ly ? 'One layer of a cake, bare. Ice it soon: the fridge doubles how long it lasts and the freezer stops it.' : 'Ices one layer, or pipes its edges.'}</div>`;
    } else if (it.kind === 'tray' && it.dough?.pie) { const J = S.judgePie(s, it.dough); html += `<div class="pc-sub">${J.pies} ${J.pies === 1 ? 'pie' : 'pies'}, filled and closed: into the oven</div><div class="pc-row"><span>As it stands</span><span><span class="kt-g g${J.grade}">${S.GRADES[J.grade].word}</span> · ${formatMoney(J.each)} each</span></div><div class="pc-row"><span>Filling</span><span>${S.wetWord(J.wet)} · ${S.LIDS[J.lid].name.toLowerCase()} lid</span></div>${S.isFrozen(it, s.minutes) ? freshLine(it, s) : ''}<div class="pc-note">${esc(J.note)}</div>`;   // Build 294
    } else if (it.kind === 'tray' && it.dough?.shape === 'pastry') { const n = S.piesOf(it.dough); html += `<div class="pc-sub">Pastry for ${n} ${n === 1 ? 'pie' : 'pies'}</div>${it.dough.rest ? `<div class="pc-row"><span>Rested in the cold</span><span>${Math.round(it.dough.rest / 60)} h of ${Math.round(CONFIG.kitchen.fridge.coldMins / 60)}</span></div>` : ''}<div class="pc-note">A night in the fridge first and it bakes up finer. Put it on a cutting board to fill it: crops, chopped crops or jam, about ${CONFIG.kitchen.pie.fill} a pie. Then a lid, then the oven.</div>`;
    } else if (it.kind === 'piebox') { html += `<div class="pc-note">Labelled ${esc(S.labelOf(s))}. Pies go in from the oven: open it and click Box them.</div>`;
    } else if (it.kind === 'tray') { const J = S.judgeBread(s, it.dough); html += `<div class="pc-sub">${J.bags} ${J.bags === 1 ? 'bag' : 'bags'} of ${esc(J.name)}, shaped and ready for the oven</div>${it.dough.yeast ? `<div class="pc-row"><span>Risen</span><span>${S.riseWord(it.dough.proof || 0)} <span class="muted">${Math.floor(it.dough.proof || 0)}%</span></span></div>` : ''}${it.dough.cold ? `<div class="pc-row"><span>In the cold</span><span>${Math.round(it.dough.cold / 60)} h</span></div>` : ''}${S.isFrozen(it, s.minutes) ? freshLine(it, s) : ''}<div class="pc-note">${esc(J.note)}</div>`;
    } else if (it.kind === 'sugar') { const sp = s.species[it.species], hot = sp?.genome.heat || 0; html += `<div class="pc-row"><span>A spoon is worth</span><span>${formatMoney(S.spoonWorth(s, it))}</span></div>`;   /* 796 */
      if (sp) html += `<div class="pc-row"><span>Boiled from</span><span>${esc(sp.name)} <span class="muted">${S.sugarYield(sp)} a root</span></span></div>`; if (it.q) html += `<div class="pc-row"><span>Stars</span><span>${'★'.repeat(it.q)} <span class="muted">up to +${Math.round(it.q * CONFIG.kitchen.sugar.star * 100)}% to a dish's score</span></span></div>`; if (hot >= 0.05) html += `<div class="pc-row"><span>Hot</span><span>it makes the dish spicy too</span></div>`;
      html += `<div class="pc-note">Refined sugar from the sugar works. Spoon it into the pot at the stove, where it sweetens the jam and helps it set, into a dough, or feed it to the yeast. A spoon is ${CONFIG.kitchen.sugar.grams} g. ${sp ? 'Its worth counts in the dish like a crop\'s, times the grade.' : 'Plain: sugar made now remembers its root and is worth more.'}</div>`;   // Build 245
    } else if (it.kind === 'jar') { html += `<div class="pc-note">Labelled ${esc(S.labelOf(s))}. Jam goes in from the stove: open the stove and click Jar it.</div>`;
    } else if (it.kind === 'blender') { html += '<div class="pc-note">At the stove, Blend it turns a simmering soup smooth. Pumpkin and tomato soups want it; a garden soup loses its chunks. Blend once it is soft, or it is gritty.</div>';   // Build 266
    } else if (it.kind === 'tub') { html += `<div class="pc-note">Labelled ${esc(S.labelOf(s))}. Soup goes in from the stove: open the stove and click Ladle it.</div>`;   // Build 262
    } else if (it.kind === 'seed' && sp) {
      html += `<div class="pc-sub">${esc(sp.tier)} · gen ${g.gen || 0} · ${esc(shapeWord(g))}</div>` + traitRows(sp, s, true);
      html += `<div class="pc-row"><span>Grows in</span><span>${gameAndReal(g.growHours)}</span></div>`;   // Build 397: game time
      html += `<div class="pc-row"><span>Harvest</span><span>${g.count * (S.isTreeSpecies(sp) ? 4 : 1)} × ${formatMoney(salePrice(s, { species: sp.id }))}</span></div>`;
      html += earnsRows(s, sp, S.isTreeSpecies(sp) ? 4 : 1) + `<div class="pc-row"><span>Water</span><span>~${(S.poursPerDay(g) * S.L_PER_POUR()).toFixed(1)} L a day</span></div>`;
      html += `<div class="pc-note">${S.isTreeSpecies(sp) ? 'Stands on 2 by 2 tilled beds: click the top-left one.' : 'Click a tilled bed to plant.'}</div>`;
    } else if (it.kind === 'fert') {
      const n = fertGrade(it.fert);
      html += `<div class="pc-row"><span>Grade</span><span>${'●'.repeat(n)}${'○'.repeat(3 - n)} ${GRADE_WORD[n]}</span></div><div class="pc-note">${esc(fertDescribe(it.fert))}</div><div class="pc-note">Click a tilled bed to work it in. One bag, one harvest: a regrowing plant wants a fresh bag each time.</div>`;
    } else if (it.kind === 'picture') {   // Build 795
      const o = DL.yours(s).find(q => q.id === it.pic), X = pictureOf(s, it.key); html += `<div class="pc-sub">${esc(it.by || '')}</div>`; if (o) html += `<div class="pc-row"><span>You paid</span><span>${formatMoney(o.paid)}</span></div><div class="pc-row"><span>Usual price today</span><span>${o.known ? 'none: a known fake' : formatMoney(o.worth)}</span></div>`;
      html += `<div class="pc-row"><span>Condition</span><span>${X.wear ? `${esc(X.wear.name)}, ${Math.round(X.wear.worth * 100)}% of the price` : 'Good'}</span></div><div class="pc-note">Click a picture stand with it in your hand to hang it. To sell it, carry it to your stall.</div>`;
    } else if (it.kind === 'sprinkler') {
      const tier = CONFIG.sprinkler.tiers[it.level || 0], R = tier.radius, n = (2 * R + 1) ** 2 - 1;
      html += `<div class="pc-row"><span>Waters</span><span>the ${n} beds around it</span></div><div class="pc-row"><span>Flow</span><span>drinks ${tier.draw} ${tier.draw === 1 ? 'tile' : 'tiles'} of it</span></div><div class="pc-row"><span>Water bill</span><span>${formatMoney(CONFIG.sprinkler.pricePerPour)} a pour</span></div><div class="pc-note">Set it on pipe the flow reaches with at least that much left. While you are awake it tops up any bed around it the moment it dries below the band. The hoe picks it up.</div>`;
    } else if (it.kind === 'pump') {
      const tier = CONFIG.pump.tiers[it.level || 0];
      html += `<div class="pc-row"><span>Adds</span><span>${tier.head} tiles of flow</span></div>` + (tier.fuelPerDay ? `<div class="pc-row"><span>Fuel</span><span>${tier.fuelPerDay === 1 ? 'a can' : tier.fuelPerDay + ' cans'} a night, holds ${CONFIG.fuel.tank}</span></div>` : '') + `<div class="pc-note">Set it on pipe the flow still reaches: from there the flow carries ${tier.head} tiles further. The well alone gives ${CONFIG.pump.wellHead}, a tile costs 1, a split gives each branch what it asks for and shares the rest, and a sprinkler drinks its draw.${tier.stillBelow != null ? ` On a calm day it turns slowly and adds ${tier.calmHead}.` : ''}${tier.fuelPerDay ? ' Pour fuel in with cans in hand; empty, it stops.' : ''} The hoe picks it up.</div>`;
    } else if (it.kind === 'generator') {
      const G = CONFIG.power.generator;
      html += `<div class="pc-row"><span>Makes</span><span>${G.power} power</span></div><div class="pc-row"><span>Fuel</span><span>up to ${G.fuelPerDay === 1 ? 'a can' : G.fuelPerDay + ' cans'} a night, by what its line draws; holds ${G.tank || CONFIG.fuel.tank}</span></div><div class="pc-note">Set it on your land, pour fuel in with cans in hand, and lay power line from it. Each machine on the line draws its share; when the line asks for more than the generator makes, the nearest run. Click it to switch it off and on: off, it burns nothing. The hoe picks it up.</div>`;
    } else if (it.kind === 'desal') {   // Build 349
      html += `<div class="pc-row"><span>Cleans</span><span>${S.desalLph(it)} L an hour</span></div><div class="pc-row"><span>Pressure needed</span><span>${CONFIG.clean.desal.draw} (tiles of flow)</span></div><div class="pc-note">Set it on the pipe with a pump before it: the pressure pushes the water through. Beside another filter it needs no pipe of its own. Water past it comes out clean: crops grown on clean water give up to ${Math.round(CONFIG.clean.yield * 100)}% more.</div>`;
    } else if (it.kind === 'cistern') {
      html += `<div class="pc-row"><span>Holds</span><span>${S.tankHolds(it).toLocaleString()} L</span></div><div class="pc-note">Set it on the pipe: it fills from the line, and from the rain. The flow goes on through it, ${CONFIG.clean.cistern.boost} stronger while it has water. Drink from it, fill the can at it. Clean if a water filter stands before it on the line.</div>`;
    } else if (it.kind === 'fueltank') {
      html += `<div class="pc-row"><span>Holds</span><span>${CONFIG.power.fueltank.holds} cans</span></div><div class="pc-note">Set it beside a generator: it keeps that one topped up. Fill it by hand.</div>`;   // Build 247 (Build 358)
    } else if (it.kind === 'solar' || it.kind === 'battery' || it.kind === 'cable') {   // Build 358
      const SO = CONFIG.solar; html += it.kind === 'solar' ? `<div class="pc-row"><span>Makes</span><span>up to ${SO.panel.power} kW in full sun</span></div><div class="pc-note">Set it on solar cable that runs to a battery.</div>` : it.kind === 'battery' ? `<div class="pc-row"><span>Holds</span><span>${SO.battery.holds} kWh</span></div><div class="pc-note">Set it beside a generator or an engine pump, on solar cable from the panels. What it hooks to draws on it before it burns fuel.</div>` : `<div class="pc-note">Lay it from the panels to a battery. It runs apart from the power line.</div>`;
    } else if (it.kind === 'fuel') {
      html += `<div class="pc-row"><span>Runs</span><span>a generator or an engine for a night</span></div><div class="pc-row"><span>Tank</span><span>generator ${CONFIG.power.generator.tiers.map(t => t.tank).join(' / ')}, engine ${CONFIG.fuel.tank}</span></div><div class="pc-note">Click a generator or an engine with it in hand to pour cans in, as many as the tank takes. Off, a generator burns nothing. The hoe gives the cans back when it picks the machine up.</div>`;
    } else if (it.kind === 'line') {
      html += `<div class="pc-row"><span>Carries</span><span>power only</span></div><div class="pc-row"><span>Lays</span><span>one tile a section</span></div><div class="pc-note">Wire on posts. Start beside the generator and run it out to where the pickers and the hopper stand, over clear ground or under a bed: laid on a tilled bed it runs beneath, and the bed stays yours to plant. It can share a tile with pipe and belt. Powered line shows a spark. The hoe picks a section up.</div>`;
    } else if (it.kind === 'belt') {
      const B = CONFIG.power.belt;
      html += `<div class="pc-row"><span>Carries</span><span>crops only</span></div><div class="pc-row"><span>Holds</span><span>${B.holds} crops a tile</span></div><div class="pc-row"><span>Lays</span><span>one tile a section</span></div><div class="pc-note">Run it from beside the pickers to beside a hopper, over clear ground, never through a bed; it can share a tile with pipe and line. The hopper's motor drives it, so a run with no powered hopper at its end stands still. Crops move one tile every ${B.stepMinutes} minutes. The hoe picks a section up; empty hands take what lies on it.</div>`;
    } else if (it.kind === 'picker') {
      const P = CONFIG.power.picker, n = (2 * P.radius + 1) ** 2 - 1;
      html += `<div class="pc-row"><span>Works</span><span>the ${n} beds around it</span></div><div class="pc-row"><span>Takes</span><span>${P.perHour} ripe ${P.perHour === 1 ? 'crop' : 'crops'} an hour</span></div><div class="pc-row"><span>Basket</span><span>${P.holds} crops</span></div><div class="pc-row"><span>Draws</span><span>${P.power} power</span></div><div class="pc-note">Stands on powered line. Each hour it drops its basket on a running belt beside it; with no belt the basket fills and waits for your empty hands. The hoe picks it up. Picker II and III can wait for fruit to reach its peak (E).</div>`;
    } else if (it.kind === 'pusher') {   // Build 198
      html += `<div class="pc-row"><span>Ships</span><span>full crates</span></div><div class="pc-row"><span>Draws</span><span>${CONFIG.power.pusher.power} power</span></div><div class="pc-note">Stands on powered line on the gravel of the loading bay. Each crate touching it that fills goes onto the truck while it has a slot, and an empty takes its place. Half-full crates wait for you.</div>`;
    } else if (it.kind === 'coverrail') {   // Build 390
      const R = CONFIG.power.coverrail; html += `<div class="pc-row"><span>Reach</span><span>${R.radius} tiles each way</span></div><div class="pc-row"><span>Holds</span><span>${R.holds} bed covers</span></div><div class="pc-row"><span>Draws</span><span>${R.power} power</span></div><div class="pc-note">Set it on powered line beside the beds and click it with bed covers. It covers the beds the moment frost, hail or a storm comes (or the cold, where a cover helps), night or day, and rolls them back in once it has passed.</div>`;
    } else if (it.kind === 'hopper') {
      html += `<div class="pc-row"><span>Holds</span><span>${CONFIG.power.hopper.holds} crops</span></div><div class="pc-row"><span>Draws</span><span>${CONFIG.power.hopper.power} power</span></div><div class="pc-note">Stands on powered line where the belt ends: its motor drives the belt, which is why it draws more. Beside the crate it tips into the crate when the cart comes, as much as fits. Anywhere else it is a store you empty with empty hands. The hoe picks it up.</div>`;
    } else if (it.kind === 'pipe') {
      html += `<div class="pc-row"><span>Lays</span><span>one tile a section</span></div><div class="pc-note">Start beside the well and run it out to the field, over clear ground or under a bed: laid on a tilled bed it runs beneath, and the bed stays yours to plant. Fed pipe shows a blue core. The hoe picks a section up from open ground; under a bed, flatten the bed first.</div>`;
    } else if (it.kind === 'tool' && it.tool === 'can') {
      html += `<div class="pc-row"><span>Water</span><span>${(s.can.water * S.L_PER_POUR()).toFixed(1)} / ${(s.can.capacity * S.L_PER_POUR()).toFixed(1)} L</span></div>${bar(s.can.water / s.can.capacity * 100, '#3f8fd6')}<div class="pc-note">Fill it at the well. A pour is ${S.L_PER_POUR()} L, a bed's watering. A second pour on a wet bed waterlogs it: turn it with the hoe.</div>`;   // Build 411: litres
    } else if (it.kind === 'tool' && it.tool === 'hoe') {
      html += `<div class="pc-row"><span>Level</span><span>${S.hoeLevel(s) + 1} · ${S.hoeSeconds(s)}s a bed</span></div><div class="pc-row"><span>Energy</span><span>${S.hoeEnergy(s)} a bed</span></div><div class="pc-note">Tills grass, and flattens an empty bed back to grass. Turns a waterlogged bed. Digs up a plant: a seed comes back as a seed, anything bigger is pulled up for the compost. Lifts pipe, line, belt and any machine from open ground; pipe and line under a bed come up once the bed is flattened.</div>`;
    } else if (it.kind === 'withered' || it.kind === 'pulled') {
      html += `<div class="pc-note">${it.kind === 'pulled' ? 'Dug up before it ripened. It won\'t grow again.' : 'Dried out and died in the bed.'} Drop it in the compost bin: it rots down into fertiliser.</div>`;
    }
    { const way = S.shipWay(it); if (way) html += `<div class="pc-row"><span>Goes out</span><span>${way === 'cold' && !S.shopOpen(s) ? 'in a crate, by truck (once the online shop opens: the cold room, then the refrigerated truck)' : S.SHIP_WORDS[way]}</span></div>`; }   // Build 473: milk's card read as if the refrigerated truck were needed now   // Build 401: how it leaves the farm
    if (html !== this.lastCard) { card.innerHTML = html; this.lastCard = html; } card.classList.remove('hidden');
    const gw = $('game').clientWidth, gh = $('game').clientHeight;
    this.fitCard(card, gh); card.style.left = Math.min(gw - card.offsetWidth - 8, Math.max(8, screenX - card.offsetWidth / 2)) + 'px';
    card.style.top = (screenY - card.offsetHeight - 28 >= 8 ? screenY - card.offsetHeight - 28 : Math.min(gh - card.offsetHeight - 8, screenY + 28)) + 'px';   // above the cursor, or below it near the top
  }

  // ---------- panels ----------
  closePanel() { if (this.openPanel?.remote && ROOT === document) { this.game.coop?.uiClose(); if (this.panelHover) this.hideHover(); } else if (this.game.coop?.visiting && ROOT === document && /^(wheel|basket|race|egg|crash|bj|pk|plinko|cutboard|computer|artoffer|pictures|fault)$/.test(this.openPanel?.key || '')) this.game.coop.uiClose(true);   // Build 291: a table closed on a guest's screen   // Build 285; Build 290: its card goes with it
    $('panel-body').style.minHeight = ''; if (this.onClosePanel) { this.onClosePanel(); this.onClosePanel = null; } if (this.openPanel) this.game.sound.play(this.openPanel.key === 'chest' ? 'chestClose' : 'close'); const pn = $('panel'); pn.classList.remove('open'); setTimeout(() => { if (!this.openPanel) pn.classList.add('hidden'); }, 220); this.openPanel = null; this.held = null; this.renderHotbar(); }
  // Build 194: hold a slot that loads or takes back (data-hold) and after a moment it goes on, one at a time, until you let
  // go or move off it. The panel is rebuilt after each one, so each repeat clicks whatever slot is now under the cursor.
  holdSlots() {
    if (this.holdReady) return; this.holdReady = true;
    const stop = () => { clearTimeout(this.holdT); clearInterval(this.holdI); this.holdT = this.holdI = this.holdAt = null; };
    $('panel-body').addEventListener('mousedown', e => {
      const sl = e.button === 0 && e.target.closest('.pslot[data-hold]'); if (!sl) return; stop();
      const shiftKey = e.shiftKey; this.holdAt = [e.clientX, e.clientY];
      this.holdT = setTimeout(() => { this.holdI = setInterval(() => { const at = this.holdAt && document.elementFromPoint(...this.holdAt)?.closest('.pslot[data-hold]'); if (!at?.onclick || !this.openPanel) return stop(); at.onclick({ shiftKey }); }, 110); }, 380);
    });
    window.addEventListener('mousemove', e => { if (this.holdAt) this.holdAt = [e.clientX, e.clientY]; });   // off the slot, it stops
    window.addEventListener('mouseup', stop);
  }
  // Build 815: the panels in the bigger reading font (style.css, .big); a friend's copy of one too
  boxKey(key) { const b = $('panel-box'); b.dataset.key = key || ''; b.classList.toggle('big', BIG_TEXT.has(key)); }
  show(title, builder, key = null) {
    this.holdSlots();
    if (this.onClosePanel) { this.onClosePanel(); this.onClosePanel = null; }   // a panel's window listeners (the chest's drag) go with it
    const fresh = !this.openPanel || this.openPanel.title !== title || this.openPanel.key !== key;
    $('panel-title').textContent = title; const body = $('panel-body'); body.innerHTML = ''; if (fresh) body.style.minHeight = '';
    if (!this.openPanel) this.game.sound.play(key === 'chest' ? 'chest' : 'ui');
    this.boxKey(key);   // Build 144: some panels (the cellar's tables) are wider
    this.helpText = null; this.helpCard = null; if (fresh) this.panelHelp = false; builder(body); this.helpBox(body, title, key);   /* Build 560: a panel's long words go to its ? (help) */ const pn = $('panel'); pn.classList.remove('hidden'); this.howButton(title, key);
    requestAnimationFrame(() => requestAnimationFrame(() => pn.classList.add('open')));
    this.openPanel = { title, builder, key }; this.renderHotbar();
    // Build 210: an open panel never shrinks below the height it opened at, so what it shows on hover can't make it jump
    if (fresh) requestAnimationFrame(() => { if (this.openPanel?.title !== title) return; const cs = getComputedStyle(body); body.style.minHeight = (cs.boxSizing === 'border-box' ? body.offsetHeight : body.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) + 'px'; });
  }
  // Build 560: the system's pieces. help(text): a panel's long explanation, HTML allowed, shown by the ? in its head (the
  // body keeps at most a line or two of guidance); uiStats: the boxes of numbers at the top ([value, label, cls?]); uiEmpty
  // Build 804 (Cillian: a click on the churn shut the info card): panelHelp is the ?'s own; the I card's switch (helpOpen) stays as you left it
  help(text, card = null) { this.helpText = text; this.helpCard = card; }   /* Build 563: card [dish, mode] when the panel has a how-to of its own */
  helpBox(body, title = this.openPanel?.title, key = this.openPanel?.key) { if (!this.helpText || !this.panelHelp) return; const box = el('div', 'ui-help', this.helpText); const card = this.helpCard || this.howCard(title, key); if (card) { const acts = el('div', 'ui-help-acts'), b = el('button', 'small', 'How to make it'); b.onclick = () => this.openHowTo(card[0], card[1]); acts.appendChild(b); box.appendChild(acts); } body.prepend(box); }
  uiStats(parent, list) { const g = el('div', 'ui-stats'); for (const [v, label, cls] of list) g.appendChild(el('div', 'ui-stat' + (cls ? ' ' + cls : ''), `<b>${v}</b><span>${label}</span>`)); parent.appendChild(g); return g; }
  uiEmpty(text) { return el('div', 'ui-empty', text); }
  // the how-to card a panel has, if any (Build 259): [dish, mode]
  howCard(title = this.openPanel?.title, key = this.openPanel?.key) { const P = this.openPanel || {}; if (!title && !key) return null; if (key === 'shopdesk') return [{ web: 'website', ads: 'adverts' }[this.deskTab] || 'shop', 'machine']; const NAMES = { 'Jam kettle': 'kettle', Packer: 'packer', Chopper: 'chopper', Mixer: 'mixer', Proofer: 'proofer', 'Belt oven': 'tunnel', 'Yeast vat': 'vat', 'Soup kettle': 'stockpot', 'Pie filler': 'piefill' }, k = key === 'factory' ? NAMES[title] : key, card = S.HOWTO[k] || (title === 'Kitchen supplies' ? ['jam', 'hand'] : null); if (!card) return null; const st = P.stove; return k === 'packer' && S.soldOf(this.state, 'bread') > 0 ? ['bread', 'machine'] : k === 'stove' && st && S.isSoup(st) ? ['soup', 'hand'] : card; }
  // Build 259: a kitchen station's panel has a button to its how-to card; Build 560: every panel with help or a card has a ?
  howButton(title, key) {
    this.guideButton(title, key); const card = this.howCard(title, key), hasHelp = !!this.helpText;
    this.headButton('panel-how', !card && !hasHelp ? null : { text: '?', cls: this.panelHelp && hasHelp ? 'on' : '', title: hasHelp ? 'How this works' : 'How to make it', go: () => { if (hasHelp) { this.panelHelp = !this.panelHelp; this.refresh(); } else this.openHowTo(card[0], card[1]); } });
  }
  guideButton(title, key) { const L = key === 'guide' ? null : panelLink(key, title); this.headButton('panel-101', L && { text: 'Farm 101', cls: '', title: `Farm 101: ${L[1]}`, go: () => { if (this.openPanel?.remote) { this.game.coop?.uiClose(); this.openPanel = null; } this.openGuide(L[0], L[1]); } }); }   /* Build 649: the book, at this panel's entry (654: named, beside the ?) */
  // Build 775: a button in the panel's head stays the same button while the panel is drawn again (made anew each time, it flickered under the mouse)
  headButton(id, B) {
    let b = $('panel-head').querySelector('#' + id); if (!B) { b?.remove(); return; }
    if (!b) { b = el('button'); b.id = id; $('panel-head').insertBefore(b, id === 'panel-101' && $('panel-head').querySelector('#panel-how') || $('panel-close')); }
    if (b.textContent !== B.text) b.textContent = B.text; if (b.className !== B.cls) b.className = B.cls; if (b.title !== B.title) b.title = B.title; b.onclick = B.go;
  }
  refresh() { if (this.panelHover) this.hideHover();   // Build 143: the slot under the mouse goes with the rebuild, so its card must too
    if (this.openPanel) { const b = $('panel-body'); const sc = b.scrollTop; b.innerHTML = ''; this.helpText = null; this.helpCard = null; this.openPanel.builder(b); this.helpBox(b); this.howButton(this.openPanel.title, this.openPanel.key); b.scrollTop = sc; } this.renderHotbar(); this.updateHud(); }


  // Compost bin: the heap on the left (click a plant to take it back), what it will make on the right, your crops and
  // withered plants below (click to add one, shift-click the stack). The lid shuts at bedtime; the bags wait by morning.
  openCompost(cp = this.state.compost) {   // Build 195: whichever bin
    const s = this.state, g = this.game, F = CONFIG.fertiliser;
    let details;
    const gradeRow = f => { const n = fertGrade(f); return `<div class="pc-row"><span>Grade</span><span>${'●'.repeat(n)}${'○'.repeat(3 - n)} ${GRADE_WORD[n]}</span></div>`; };
    const binDetails = () => {
      if (cp.ready) return `<div class="pc-name">${esc(cp.ready.name)} ×${cp.readyCount || 1}</div>${gradeRow(cp.ready)}<div class="pc-note">${esc(fertDescribe(cp.ready))}</div><div class="pc-note">Click the bag to take it. Click a tilled bed with it in hand to work it in.</div>`;
      if (cp.running) return `<div class="pc-name">Rotting down</div><div class="pc-row"><span>Will make</span><span>${esc(cp.running.fert.name)} ×${cp.running.count}</span></div>${gradeRow(cp.running.fert)}<div class="pc-note">${esc(fertDescribe(cp.running.fert))}</div><div class="pc-note">Ready by morning.</div>`;
      const n = S.compostCount(s, cp), pv = S.compostPreview(s, cp);
      if (!pv) return `<div class="pc-name">Empty</div><div class="pc-note">Takes spare crops and seeds, and the plants the hoe pulls up or clears. ${F.compostMinInputs} or more rot down into fertiliser overnight: one bag for every three.</div><div class="pc-note">First win: Speed compost on the bed of your best seller. Rarer crops make Quality, and Quality means stars.</div>`;
      const short = Math.max(0, F.compostMinInputs - n), bags = S.compostBags(n, s);
      return `<div class="pc-name">${esc(pv.name)}</div><div class="pc-row"><span>Will give</span><span>${bags} ${bags === 1 ? 'bag' : 'bags'}</span></div>${gradeRow(pv)}<div class="pc-note">${esc(fertDescribe(pv))}</div>` + (short ? `<div class="pc-note">${short} more and it starts at bedtime.</div>` : `<div class="pc-note">The lid shuts when you sleep. Ready by morning.</div>`);
    };
    const produceDetails = it => { const sp = it.kind === 'crop' ? s.species[it.species] : null, c = pulls(sp), mx = Math.max(1, ...c.map(q => q.w)); return `<div class="pc-name${sp ? ' tier-' + sp.tier : ''}">${esc(sp ? sp.name : itemName(it, s.species))}</div>${c.length ? c.map(q => `<div class="pc-row"><span>${STAT_LABEL[q.k]}</span><span class="cp-pull"><b><i style="width:${Math.max(12, Math.round(q.w / Math.max(4, mx) * 100))}%"></i></b> ${q.w >= 2 ? 'strong' : q.w >= 1 ? 'full' : q.w >= 0.4 ? 'some' : 'a little'}</span></div>`).join('') : '<div class="pc-row"><span>Adds</span><span>bulk only</span></div>'}<div class="pc-note">Click to drop one in. Shift-click for the stack.</div>`; };
    this.show('Compost bin', body => {
      const info = el('button', 'info-btn', 'i'); info.title = 'How it works'; body.appendChild(info);
      const row = el('div', 'station-row');
      const left = el('div'); left.appendChild(el('div', 'pc-sec', cp.ready ? 'Ready' : cp.running ? 'Rotting down' : `In the bin · ${S.compostCount(s, cp)} / ${S.compostCap(s)}`));
      const heap = el('div', 'pslots');
      if (cp.ready) { const sl = this.pslot({ kind: 'fert', fert: cp.ready, qty: cp.readyCount || 1 }, s.species, { cls: 'ready' }); sl.onclick = () => { const r = S.takeCompost(s, cp); if (r.msg) this.toastRes(r); if (r.float) { g.addFloat(r.float, s.player.x, s.player.y - 1.6, '#f6c453'); g.sound.play('harvest'); } this.refresh(); }; heap.appendChild(sl); }
      else if (cp.running) heap.appendChild(this.pslot(null, s.species, { hint: 'lid shut', cls: 'locked' }));
      else if (!cp.inputs.length) heap.appendChild(this.pslot(null, s.species, { hint: 'empty' }));
      else cp.inputs.forEach((inp, k) => {
        const sl = this.pslot(inp.species ? (inp.sd ? { kind: 'seed', species: inp.species, qty: inp.qty } : { kind: 'crop', species: inp.species, q: inp.q || 0, qty: inp.qty }) : { kind: 'withered', qty: inp.qty }, s.species);   /* Build 633: a seed shows as a seed */
        sl.title = 'Click to take one back'; sl.dataset.hold = 1; sl.onclick = () => { const r = S.takeFromCompost(s, k, cp); if (r.msg) this.toastRes(r); else g.sound.play('move'); this.refresh(); };
        heap.appendChild(sl);
      });
      left.appendChild(heap);
      details = el('div', 'details'); setDetails(details, binDetails());
      row.appendChild(left); row.appendChild(details); body.appendChild(row);
      body.appendChild(el('div', 'pc-sec', 'Your produce'));
      const grid = el('div', 'pslots'); let any = false; const open = S.canCompost(s, cp).ok;
      s.inventory.slots.forEach((it, i) => {
        if (!S.compostable(s, it)) return; any = true;
        const sl = this.pslot(it, s.species, { cls: open ? '' : 'locked' });
        sl.onmouseenter = () => { setDetails(details, produceDetails(it)); }; sl.onmouseleave = () => { setDetails(details, binDetails()); };
        sl.dataset.hold = 1; sl.onclick = e => { const r = S.addToCompost(s, i, e.shiftKey ? it.qty : 1, cp); if (r.msg) this.toastRes(r); else g.sound.play('move'); this.refresh(); };
        grid.appendChild(sl);
      });
      if (!any) grid.appendChild(el('div', 'muted', 'Nothing in your pockets to rot down. Spare crops or seeds, or the plants the hoe pulls up.'));
      body.appendChild(grid);
      const box = el('div', 'info-box hidden', `What goes in sets what comes out. Fast crops give <b>Speed</b> (plants grow faster), many-fruited give <b>Yield</b> (more per harvest), hardy give <b>Hardiness</b>, low-thirst give <b>Water keep</b> (the bed dries slower), rarer crops give <b>Quality</b> (stars on the harvest, each worth +${Math.round(F.qualityStarValue * 100)}% fresh and half that dried: every 25% of Quality is a sure star, the rest a chance of one more, three at most; only crops above common count, and the bin's cap rises with how rare they are: a bin of uncommon stops at 60% (two stars and a chance of a third), rare at 75%, epic at 90% (three stars sure), so a slow, single-fruited rare or epic crop is worth breeding for the bin alone), bred crops give <b>Mutation</b>. Feeding one kind concentrates the power; mixing spreads it thin. The grade (I to III) is how much power the batch holds: more plants and rarer plants make a richer batch. A bag works into one tilled bed and lasts until that plant is pulled.<br><br><b>What each crop pulls toward</b> (hover a crop below to see its own):<br>Speed: ripens in under 8 hours (full), under 14 hours (a little)<br>Yield: 3 or more a harvest (full), 2 (a little)<br>Hardiness: a hardy crop (full); a withered plant (a little)<br>Water keep: a crop that drinks little<br>Quality: any tier above common, rarer harder (rare twice, epic three times uncommon)<br>Mutation: any bred crop, a little more each generation up to gen 3`);
      info.onclick = () => box.classList.toggle('hidden'); body.appendChild(box);
    }, 'compost');
    this.openPanel.watch = () => JSON.stringify([cp.inputs, !!cp.running, cp.ready && cp.readyCount]);   // Build 194: redrawn when the bin changes under it
  }


  // A slot showing an item (or a hint when empty).
  pslot(item, species, opts = {}) {
    const sl = el('div', 'pslot' + (item ? '' : ' empty') + (opts.cls ? ' ' + opts.cls : '')); sl.dataset.k = item ? itemKey(item) : 'empty:' + (opts.hint || '');   // Build 393: what it holds, so a friend's click lands on the same thing or nothing
    if (item) { sl.appendChild(itemIcon(item, species, 44)); if (item.qty > 1) sl.appendChild(el('div', 'qty', `×${item.qty}`)); { const L = S.freshLook(item, this.state.minutes); if (L) { const b = el('div', 'fresh' + (L.frozen ? ' ice' : L.f >= 1 ? '' : L.f > 0.6 ? ' old' : ' bad')); b.title = L.frozen ? 'Frozen' : S.freshWord(L.f); sl.appendChild(b); } } }
    else if (opts.hint) sl.appendChild(el('div', 'hint', opts.hint));
    if (item && opts.hover) {   // the same card as the hotbar, over the slot
      const at = e => { const r = $('game').getBoundingClientRect(); this.panelHover = true; this.hoverItem(item, e.clientX - r.left, e.clientY - r.top); };
      sl.onmouseenter = at; sl.onmousemove = at; sl.onmouseleave = () => { this.panelHover = false; this.hideHover(); };
    }
    return sl;
  }
  // Seed rack: tray slots on the left, a details box on the right, your produce as slots below. Click a crop to dry it,
  // click a finished tray to take the seeds. The (i) button shows how it works.
  openSeedRack(rack = this.state.seedRack) {   // Build 195: whichever rack
    const s = this.state, g = this.game, trays = rack.trays;
    let details, bars = [], lastReady = S.seedRackReady(s, rack), focus = -1;
    const trayDetails = k => {
      const R = trays[k];
      if (!R.item) return `<div class="muted">Tray ${k + 1}: empty. Click a crop below to dry it here.</div>`;
      const sp = s.species[R.item.species], [lo, hi] = S.seedRange(sp), ready = S.trayReady(s, R), pct = Math.round(S.trayProgress(s, R) * 100), realMin = Math.max(0, R.readyAt - s.minutes) / S.gameMinutesPerRealSecond() / 60;
      return `<div class="pc-name tier-${sp.tier}">${esc(sp.name)}</div>` + (ready
        ? `<div class="pc-row"><span>Dried</span><span><b>${R.item.seeds} seeds</b></span></div><div class="pc-note">Click the tray to take them.</div>`
        : `<div class="pc-row"><span>Drying</span><span>${pct}%</span></div>${bar(pct, '#e8a23b')}<div class="pc-row"><span>Ready in</span><span>${realMin < 1 ? 'under a minute' : `~${Math.ceil(realMin)} min`}</span></div><div class="pc-note">Click the tray to take the crop back, undried.</div><div class="pc-row"><span>Will give</span><span>${lo === hi ? lo : `${lo}–${hi}`} seeds</span></div>`);
    };
    const defaultDetails = () => { const k = trays.findIndex(t => t.item); return trayDetails(k < 0 ? 0 : k); };
    const produceDetails = sp => { const [lo, hi] = S.seedRange(sp), secs = Math.round(S.dryHoursFor(sp, s) * 60 / S.gameMinutesPerRealSecond()); return `<div class="pc-name tier-${sp.tier}">${esc(sp.name)}</div>` + (sp.sterile ? `<div class="pc-note">Sterile: its seeds are dead.</div>` : `<div class="pc-row"><span>Seeds</span><span>${lo === hi ? lo : `${lo}–${hi}`}</span></div><div class="pc-row"><span>Drying time</span><span>${secs} s</span></div><div class="pc-note">Click to lay one on a free tray.</div>`); };
    const freeTray = () => trays.some(t => !t.item);
    this.show(this.state.seedRack.level ? 'Seed rack II · dries twice as fast' : 'Seed rack', body => {   // Build 190: say which
      const info = el('button', 'info-btn', 'i'); info.title = 'How it works'; body.appendChild(info);
      const row = el('div', 'station-row');
      const left = el('div'); left.appendChild(el('div', 'pc-sec', `Trays · ${trays.length}`));
      const slots = el('div', 'pslots'); bars = [];
      trays.forEach((R, k) => {
        const ready = S.trayReady(s, R);
        const sl = this.pslot(R.item ? { kind: ready ? 'seed' : 'crop', species: R.item.species, qty: ready ? R.item.seeds : 1 } : null, s.species, { hint: `tray ${k + 1}`, cls: ready ? 'ready' : '' });
        if (R.item && !ready) { const b = el('div', 'pslot-bar'); const inner = el('div'); inner.style.width = Math.round(S.trayProgress(s, R) * 100) + '%'; b.appendChild(inner); sl.appendChild(b); bars[k] = inner; }
        sl.onmouseenter = () => { focus = k; setDetails(details, trayDetails(k)); }; sl.onmouseleave = () => { focus = -1; setDetails(details, defaultDetails()); };
        sl.onclick = () => { if (!R.item) return; const r = S.takeTray(s, rack, k); this.toastRes(r); if (r.float) { g.addFloat(r.float, s.player.x, s.player.y - 1.6, '#f6c453'); g.sound.play(S.trayReady(s, R) ? 'seeds' : 'scoop'); } this.refresh(); };   // 618: a drying tray gives its crop back
        slots.appendChild(sl);
      });
      if (trays.length < 4) slots.appendChild(this.pslot(null, s.species, { hint: 'order a tray', cls: 'locked' }));
      left.appendChild(slots);
      details = el('div', 'details'); setDetails(details, defaultDetails());
      row.appendChild(left); row.appendChild(details); body.appendChild(row);
      body.appendChild(el('div', 'pc-sec', 'Your produce'));
      const grid = el('div', 'pslots'); let any = false;
      s.inventory.slots.forEach((it, i) => {
        if (!it || it.kind !== 'crop') return; any = true;
        const sp = s.species[it.species], sl = this.pslot(it, s.species, { cls: !freeTray() || sp.sterile ? 'locked' : '' });
        sl.onmouseenter = () => { setDetails(details, produceDetails(sp)); }; sl.onmouseleave = () => { setDetails(details, defaultDetails()); };
        sl.dataset.hold = 1; sl.onclick = () => { const r = S.putOnSeedRack(s, i, -1, rack); this.toastRes(r); this.refresh(); };
        grid.appendChild(sl);
      });
      if (!any) grid.appendChild(el('div', 'muted', 'Nothing to dry. Harvest something first.'));
      body.appendChild(grid);
      const box = el('div', 'info-box hidden', `One crop dries into seeds: about fruits-per-harvest × ${CONFIG.seedRack.seedsPerFruit}, give or take ${Math.round(CONFIG.seedRack.seedVariance * 100)}%, never under ${CONFIG.seedRack.minSeeds}. Big juicy fruit dries slowly, small dry grain fast. Sterile crops give none. More trays come from the cart catalogue.`);
      info.onclick = () => box.classList.toggle('hidden'); body.appendChild(box);
    }, 'seedrack');
    this.openPanel.watch = () => JSON.stringify(rack.trays.map(t => [t.item?.species, t.item?.seeds, S.trayReady(s, t)]));   // Build 194
    this.openPanel.tick = () => {
      const ready = S.seedRackReady(s, rack); if (ready !== lastReady) { lastReady = ready; this.refresh(); return; }
      trays.forEach((R, k) => { if (bars[k] && R.item) bars[k].style.width = Math.round(S.trayProgress(s, R) * 100) + '%'; });
      if (details && details.innerHTML.includes('Drying')) setDetails(details, focus >= 0 ? trayDetails(focus) : defaultDetails());
    };
  }
  // Breeding bench: two parent slots, a verdict box, your seeds and produce to pick parents from. Breed runs overnight.
  openBench(b = this.state.breeder) {   // Build 762: whichever bench
    const s = this.state, g = this.game;
    let details;
    const spDetails = sp => `<div class="pc-name tier-${sp.tier}">${esc(sp.name)}</div><div class="pc-note">${sp.tier} · gen ${sp.genome.gen || 0}</div><div class="pc-row"><span>Harvest</span><span>${sp.genome.count} × ${formatMoney(salePrice(s, { species: sp.id }))}</span></div><div class="pc-row"><span>Bed earns</span><span>${perDay(S.bedRatePerDay(s, sp))}</span></div><div class="pc-row"><span>Water</span><span>~${S.poursPerDay(sp.genome)} pours/day</span></div><div class="pc-note">${esc(traitList(sp).join(' · '))}</div>${sp.sterile ? '<div class="pc-note">Sterile: cannot breed.</div>' : ''}` + traitRows(sp, s);
    const verdict = () => {
      if (b.running && !S.benchHasRoom(s, b) && !(b.a && b.b)) { const A = s.species[b.running.a], B = s.species[b.running.b], Q = b.queue && [s.species[b.queue.a], s.species[b.queue.b]]; return `<div class="pc-name">${esc(A.name)} × ${esc(B.name)}</div>` + (Q ? `<div class="pc-name">${esc(Q[0].name)} × ${esc(Q[1].name)}</div><div class="pc-note">Two seedlings under two glasses. Sleep to see what they become.</div>` : `<div class="pc-note">A seedling is under the glass. Sleep to see what it becomes.</div>`); }
      if (b.running && !b.a && !b.b) { const A = s.species[b.running.a], B = s.species[b.running.b]; return `<div class="pc-name">${esc(A.name)} × ${esc(B.name)}</div><div class="pc-note">Under the first glass. The second is free: pick two more parents below for tonight.</div>`; }
      if (b.result) { const sp = s.species[b.result.species]; return `<div class="pc-name tier-${sp?.tier}">${esc(sp?.name || '?')}</div><div class="pc-row"><span>On the bench</span><span><b>${b.result.seeds} seeds</b></span></div><div class="pc-note">Click the glowing slot to take them.</div>`; }
      if (!b.a && !b.b) return `<div class="muted">Pick two parents below. Seeds or produce both work: one of each is used up.</div>`;
      if (!b.a || !b.b) return `<div class="muted">One more parent.</div>`;
      const bonus = S.benchBonus(s, b), pv = S.breedPreview(s, 1, b), pvBag = b.bag ? S.breedPreview(s, bonus, b) : null; if (!pv) return '';
      const risk = Math.round(pv.instability * 100), riskBag = pvBag ? Math.round(pvBag.instability * 100) : null;
      // Build 115: the odds of this pair; with a Mutation bag in, before → after on the lines it changes
      const A = s.species[b.a.species], B = s.species[b.b.species], o0 = S.breedOdds(A, B, 1), o1 = b.bag ? S.breedOdds(A, B, bonus) : null;
      const pc = p => { const v = p * 100; return v <= 0 ? '0%' : v < 10 && Math.abs(v - Math.round(v)) > 0.05 ? `${v.toFixed(1)}%` : `${Math.round(v)}%`; };
      const TRAIT_NAME = { golden: 'Golden', glowing: 'Glowing', multiHarvest: 'Bounty', frostHardy: 'Frost-hardy' };
      const line = (label, p0, p1) => `<div class="pc-row odds"><span>${label}</span><span>${p1 != null && pc(p1) !== pc(p0) ? `${pc(p0)} → <b class="up">${pc(p1)}</b>` : `<b>${pc(p0)}</b>`}</span></div>`;
      let odds = `<div class="pc-sec">Odds${b.bag ? ' · with the bag' : ''}</div>` + line('New shape', o0.shape, o1?.shape) + line('New colour', o0.colour, o1?.colour) + line('New pattern', o0.pattern, o1?.pattern) + line('New skin', o0.skin, o1?.skin);
      for (const [t, v] of Object.entries(o0.traits)) if (v.p > 0) odds += line(`${TRAIT_NAME[t] || t}${v.inherited ? ' ↓' : ''}`, v.p, o1?.traits[t].p);
      if (Object.values(o0.traits).some(v => v.inherited)) odds += `<div class="pc-note">↓ passed down from a parent: a bag does not change those.</div>`;
      if (riskBag != null && riskBag !== risk) odds += `<div class="pc-note">More mutations make the cross less steady: risk ${risk}% → ${riskBag}%.</div>`;
      return `<div class="pc-name">${esc(s.species[b.a.species].name)} × ${esc(s.species[b.b.species].name)}</div><div class="pc-row"><span>Risk of failure</span><span><b>${risk}%</b></span></div>${bar(risk, risk > 50 ? '#d9453d' : '#e8a23b')}<div class="pc-row"><span>Cost</span><span>${formatMoney(pv.cost)}</span></div><div class="pc-note">${pv.crossFamily ? 'Different families: riskier, and the only way a rare trait appears from nothing.' : 'Same family: safer. Rare traits only pass down, never appear.'}</div>` + odds;
    };
    this.show('Breeding bench', body => {
      const info = el('button', 'info-btn', 'i');
      const row = el('div', 'station-row');
      const left = el('div'); left.appendChild(el('div', 'pc-sec', 'Parents'));
      const slots = el('div', 'pslots');
      const busy = !!b.running && !S.benchHasRoom(s, b);
      /* Build 770 (Cillian: the bench kept changing shape): the same three slots always, the glass always under them, the card one size beside it all */
      const glass = el('div', 'bench-glass'), pots = S.benchGlasses(s), pairs = [b.running, b.queue], under = pairs.filter(Boolean).length; for (let gi = 0; gi < pots; gi++) { const run = pairs[gi], lineG = el('div', 'pslots'); lineG.appendChild(el('span', 'bench-n', `Pair ${gi + 1}`)); glass.appendChild(lineG); for (const which of ['a', 'b']) { if (!run) { lineG.appendChild(this.pslot(null, s.species, { hint: 'free' })); continue; } const sl = this.pslot({ kind: 'seed', species: run[which], qty: 1 }, s.species, { hint: which === 'a' ? 'parent A' : 'parent B', cls: 'locked' }); const sp = s.species[run[which]]; sl.onmouseenter = () => { setDetails(details, spDetails(sp)); }; sl.onmouseleave = () => { setDetails(details, verdict()); }; lineG.appendChild(sl); } }   /* 796: every glass drawn, used or not, so a bench with two shows two */
      for (const which of ['a', 'b']) {
        const it = b[which];
        const sl = this.pslot(it, s.species, { hint: which === 'a' ? 'parent A' : 'parent B', cls: busy ? 'locked' : '' });
        if (it) { const sp = s.species[it.species]; sl.onmouseenter = () => { setDetails(details, spDetails(sp)); }; sl.onmouseleave = () => { setDetails(details, verdict()); }; }
        if (it) sl.onclick = () => { const r = S.clearBreederParent(s, which, b); if (r.msg) this.toastRes(r); this.refresh(); };
        slots.appendChild(sl);
      }
      {   // Build 115: the third slot, a compost bag whose Mutation raises this cross's mutation chances
        const bag = b.bag, sl = this.pslot(bag, s.species, { hint: 'mutation bag', cls: busy ? 'locked' : '' });
        if (bag) { sl.onclick = () => { const r = S.clearBreederBag(s, b); if (r.msg) this.toastRes(r); this.refresh(); }; sl.onmouseenter = () => setDetails(details, `<div class="pc-name">Mutation bag</div><div class="pc-row"><span>Mutation</span><span><b>+${Math.round(bag.fert.stats.mutation * 100)}%</b></span></div><div class="pc-row"><span>Mutation chances</span><span><b>×${S.bagBonus(bag).toFixed(2)}</b></span></div><div class="pc-note">On the bench only its Mutation counts; its other stats are for beds. It goes into the cross. Click to take it back.</div>`); sl.onmouseleave = () => setDetails(details, verdict()); }
        slots.appendChild(sl);
      }
      left.appendChild(slots);
      const seedRow = el('div', 'pslots'); for (const res of [b.result, b.result2, ...(b.more || [])]) if (res) {   // the morning's seeds, waiting to be taken
        const sp = s.species[res.species], rs = this.pslot({ kind: 'seed', species: res.species, qty: res.seeds }, s.species, { cls: 'ready' });
        rs.onclick = () => { const r = S.takeBreedResult(s, b); if (r.msg) this.toastRes(r); if (r.float) g.addFloat(r.float, s.player.x, s.player.y - 1.6, '#f6c453'); this.refresh(); };
        rs.onmouseenter = () => { if (sp) setDetails(details, spDetails(sp) + `<div class="pc-note">${res.seeds} seeds. Click to take them.</div>`); }; rs.onmouseleave = () => { setDetails(details, verdict()); };
        seedRow.appendChild(rs);
      }
      if (seedRow.children.length) { seedRow.prepend(el('span', 'bench-n', 'Seeds')); glass.appendChild(seedRow); }
      const go = el('button', 'primary', busy ? 'Breeding…' : b.running ? 'Second glass tonight' : 'Breed overnight'); go.disabled = busy || !b.a || !b.b; go.classList.add('bench-go');
      go.onclick = () => { const r = S.startBreed(s, null, b); this.toastRes(r); this.refresh(); };
      left.appendChild(go);
      const book = el('button', null, 'Seed book'); book.style.marginLeft = '8px'; book.onclick = () => this.openLineage(); left.appendChild(book); left.appendChild(info); left.appendChild(el('div', 'pc-sec', `Under the glass · ${under} of ${pots} ${pots === 1 ? 'pair' : 'pairs'} tonight${pots === 1 ? ' · a second glass, from the catalogue, adds one to every bench' : ''}`)); left.appendChild(glass);
      details = el('div', 'details'); setDetails(details, verdict());
      row.appendChild(left); row.appendChild(details); body.appendChild(row);
      left.appendChild(el('div', 'pc-sec', 'Your seeds and produce · click to use'));
      const grid = el('div', 'pslots'); let any = false;
      s.inventory.slots.forEach((it, i) => {
        if (it?.kind === 'fert') {   // compost bags: one with Mutation goes in the bench's third slot
          any = true; const mut = it.fert?.stats?.mutation || 0, sl = this.pslot(it, s.species, { cls: busy || !mut ? 'locked' : '' });
          sl.title = mut ? `Mutation +${Math.round(mut * 100)}%: mutation chances ×${S.bagBonus(it).toFixed(2)} on the bench` : 'No Mutation in this bag: on the bench only Mutation counts';
          sl.onclick = () => { if (busy) return; const r = S.setBreederBag(s, i, b); if (r.msg) this.toastRes(r); this.refresh(); };
          grid.appendChild(sl); return;
        }
        if (!it || (it.kind !== 'seed' && it.kind !== 'crop')) return; any = true;
        const sp = s.species[it.species], sl = this.pslot(it, s.species, { cls: busy || sp.sterile ? 'locked' : '' });
        sl.onmouseenter = () => { setDetails(details, spDetails(sp)); }; sl.onmouseleave = () => { setDetails(details, verdict()); };
        sl.onclick = () => { if (busy) return; const which = !b.a ? 'a' : 'b'; const r = S.setBreederParent(s, which, i, b); if (r.msg) this.toastRes(r); this.refresh(); };
        grid.appendChild(sl);
      });
      if (!any) grid.appendChild(el('div', 'muted', 'Nothing to breed with. Seeds or produce go here.'));
      left.appendChild(grid);
      const box = el('div', 'info-box hidden', `Two parents make one child overnight. Every gene comes from one parent, the other, or a blend, with a small chance to mutate. A rare trait (golden, glowing, regrowing, frost-hardy) passes down from a parent that has it, and appears from nothing only when the parents are from different families. Each generation adds rarity, and rarity sets the price: in full up to generation ${CONFIG.genetics.softFrom}, a little less with each one after. A cross between families also carries hybrid vigour: a step on the price that passes down and grows with each cross-family generation, and fades in same-family crosses. Cheap parents drag a child down, so cross your two dearest crops from different families. The cart's buyer takes 8 of a kind a night at full price and sells the rest on cheaper, so a new species is worth more than another row of the old one. Needing little water or shrugging off drought does not change the price; it saves your time. Risk comes from mutations, from crossing different families and from the parents' own rarity: a failed cross withers, reverts to parent A, or gives a sterile plant that grows and sells but makes no seeds. The seeds wait on the bench in the morning.`);
      info.onclick = () => box.classList.toggle('hidden'); body.appendChild(box);
    }, 'bench');
  }
  // The cart catalogue at the delivery sign: order now, pay now, it arrives tonight.
  openCatalogue(which = 'farm') {   // Build 242: 'kitchen' is the Kitchen supplies sign's own
    this.catQ = ''; this.catCart = false; this.catKind = this.catKind || {};   // Build 817: the search and the cart start fresh; the kind you were on is kept
    const s = this.state, kit = which === 'kitchen', fr = which === 'freight';   // Build 373: 'freight' is the freight bay's own
    const icon = item => {
      const c = document.createElement('canvas'); c.width = 48; c.height = 48; const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
      const src = item.id.startsWith('path:') ? decoIcon({ kind: 'path', path: item.id.slice(5) }) : item.id.startsWith('lamp:') ? decoIcon({ kind: 'lamp', lamp: item.id.slice(5) }) : item.id === 'pawn' ? pawnSignSprite() : item.id === 'easel' ? easelIcon() : item.id === 'stockboard' ? stockBoardIcon() : item.id === 'fishfeeder' ? fishFeederIcon() : item.id === 'pondmats' ? pondMatIcon() : item.id === 'tub' ? tubSprite(0) : item.id.startsWith('pair:') ? tubSprite(2, [fishLook({ k: item.id.slice(5), hue: CONFIG.fish.kinds[item.id.slice(5)].hue, sat: CONFIG.fish.kinds[item.id.slice(5)].sat, light: CONFIG.fish.kinds[item.id.slice(5)].light, pattern: CONFIG.fish.kinds[item.id.slice(5)].pattern, fins: CONFIG.fish.kinds[item.id.slice(5)].fins, traits: {} })]) : ['meadow', 'pondplan', 'drain'].includes(item.id) ? fishCatIcon(item.id) : item.id === 'warehouse' ? whIcon() : item.id === 'coldroom' ? whColdIcon() : item.id === 'reefer2' ? whReeferIcon() : item.id === 'whcrane' ? whCraneIcon() : item.id === 'whrollers' ? whRollerIcon() : fr || item.id === 'freight' ? freightIcon(item.id) : ['mill', 'crock', 'bowl', 'oven', 'cutboard', 'caketable', 'fridge', 'freezer', 'kettle', 'packer', 'mixer', 'proofer', 'tunnel', 'vat', 'chopper', 'stockpot', 'piefill', 'cheesevat', 'cshelf', 'mashtun', 'copper'].includes(item.id) ? kitchenIcon({ kind: item.id }) : item.id === 'pie' ? pieSprite('lattice', [[8, 0.6, 0.45]]) : item.id === 'pieboxes' ? pieBoxIcon() : item.id === 'cave' ? caveStairsSprite() : item.id === 'icemachine' ? iceMachineSprite() : item.id === 'icetruck' ? iceTruckIcon() : item.id === 'bakery' ? kitchenIcon({ kind: 'oven' }) : item.id === 'soup' ? kitchenIcon({ kind: 'dish', dish: 'soup', colours: [[28, 0.55, 0.5]] }) : item.id === 'tubs' ? kitchenIcon({ kind: 'tub' }) : item.id === 'blender' ? kitchenIcon({ kind: 'blender' }) : item.id === 'salt' ? kitchenIcon({ kind: 'salt' }) : item.id === 'breadbags' ? kitchenIcon({ kind: 'breadbag' }) : item.id === 'sugarworks' ? sugarWorksSprite(true, true) : item.id === 'kitchen' || item.id === 'stove' ? stoveSprite(item.id === 'kitchen' ? 2 : 0, item.id === 'kitchen' ? [350, 0.7, 0.45] : null) : item.id === 'kfloor' ? kfloorTile(1) : item.id === 'jars' ? jarSprite(null) : item.id === 'van1' || item.id === 'van2' ? kitchenIcon({ kind: item.id }) : item.id === 'crates1' || item.id === 'crates2' ? crateSprite(2, true, +item.id.slice(-1)) : item.id === 'dispatch' ? dispatchSprite([[350, 0.7, 0.45], [230, 0.55, 0.4], [10, 0.7, 0.45]]) : item.id === 'barn' ? barnSprite(1, 1) : item.id === 'cow' ? cowSprite(0, 0, 'cow') : item.id === 'bull' ? cowSprite(2, 0, 'bull') : item.id === 'stable' ? stableSprite(1) : item.id === 'mare' ? horseSprite(0, 0, 'mare') : item.id === 'stallion' ? horseSprite(1, 0, 'mare') : item.id === 'xmastree' ? xmasTreeIcon() : item.id === 'coop' ? coopIcon() : item.id === 'feeder' || item.id === 'feeder2' ? feederIcon(item.id === 'feeder2' ? 1 : 0) :   /* 618: the II had no picture */ item.id === 'hen' ? henIcon(1) : item.id === 'rooster' ? roosterIcon(1) : item.id === 'fence' ? fenceIcon() : item.id === 'fgate' ? fenceGateIcon() : item.id === 'fueltank' ? stationIcon('fueltank') : item.id === 'stall' ? stallSprite(0) : item.id === 'can' ? toolIcon('can') : item.id === 'hoe' ? toolIcon('hoe') : item.id === 'tray' || item.id === 'tray2' ? trayIcon() : item.id === 'seedrack' ? seedRackSprite(0) : item.id === 'crate' ? crateSprite(0) : item.id === 'deed' ? treeSprite(0) : item.id === 'pickup' ? cartSprite(0) : item.id === 'hands' ? handsIcon() : item.id === 'bench' || item.id === 'breedbench' ? benchSprite(0) : item.id === 'compost' || item.id === 'compostbin' ? compostSprite(1) : item.id === 'bin' ? compostSprite(2) : item.id === 'glass' ? benchSprite(2) : item.id.startsWith('chest') ? chestSprite(false, false, +item.id.slice(5) || 0) : item.id === 'dcrate' ? crateSprite(0, true) : /^truck\d?$/.test(item.id) || /^fleet\d-\d$/.test(item.id) || item.id === 'midday' ? stationIcon('truck') : item.id === 'cover' ? coverIcon() : item.id === 'basket' ? basketIcon() : item.id === 'barrow' ? barrowSprite(false) : item.id === 'hcart' || item.id === 'fetchcart' ? hcartIcon() : item.id === 'forklift' ? forkliftSprite() : item.id.startsWith('sprinkler') ? sprinklerSprite(+item.id.slice(9) || 0, 1) : item.id.startsWith('pump') ? pumpIcon(+item.id.slice(4) || 0) : /^belt\d$/.test(item.id) ? stationIcon(item.id) : ['generator', 'line', 'belt', 'picker', 'hopper', 'dryer', 'splitter', 'filter', 'gate', 'dcrate', 'planter', 'pusher', 'pallet', 'desal', 'cistern', 'solar', 'battery', 'cable', 'coverrail'].includes(item.id) || /^(generator|picker|planter|dryer)\d$/.test(item.id) ? stationIcon(item.id) : item.id === 'churn' || item.id === 'bpaper' ? kitchenIcon({ kind: item.id }) : item.id === 'fuel' ? fuelIcon() : item.id.startsWith('repay:') || item.id.startsWith('loan:') || item.id.startsWith('bond:') || item.id === 'bonds' ? coinIcon() : item.id === 'pipe' ? pipeSprite(10, true) : item.id === 'fetchbarrow' ? barrowSprite(false) : item.id === 'fetchfork' ? forkliftSprite() : item.id === 'presents' ? presentsSprite() : item.id === 'cask' ? caskIcon(null, true) : item.id === 'snowballs' ? snowballIcon() : item.species ? seedIcon(Math.round(item.species.genome.hue1), item.species.genome.sat1, item.species.genome.light1) : parcelSprite();   /* Build 643: the fetch rows, and a parcel for any row the chain does not know, never a blank */
      if (src) { const sc = Math.min(48 / src.width, 48 / src.height); ctx.drawImage(src, (48 - src.width * sc) / 2, (48 - src.height * sc) / 2, src.width * sc, src.height * sc); }
      return c;
    };
    this.show(fr ? 'Freight bay' : kit ? 'Kitchen supplies' : 'Cart catalogue', body => {
      // the catalogue by group
      const items = fr ? freightItems(s) : kit ? kitchenItems(s) : [...catalog(s), ...bankItems(s).filter(i => i.id.startsWith('repay:') || (i.id.startsWith('loan:') && +i.id.slice(5) <= CONFIG.loan.catalogMax)).map(i => ({ ...i, afford: !i.blocked && (i.id.startsWith('loan:') || s.money > 0) }))], groups = fr ? ['Freight'] : kit ? ['Kitchen', 'Bakery', 'Ice cream', 'Soup', 'Pie', 'Brewery', 'Machines'] : ['Tools', 'Market', 'Stations', 'Online', 'Water', 'Power', 'Processing', 'Livestock', 'Fish', 'Land', 'Decorations', 'Christmas', 'Bank'];   /* Build 747: Fish was missing, so its things never showed */   /* Build 701: Brewery and Christmas were missing from the lists, so their rows never showed */   // Build 222: the Bank and the Treasury are in the Exchange; Build 239: small loans (and paying back) here too
      const subs = { Market: 'your stall, the pawnshop, and stands for your pictures; the computer in the square is free to use', Water: `the well gives ${CONFIG.pump.wellHead} tiles of flow; a pump adds tiles from where it stands; a split gives each branch what it asks for`, Power: 'line carries power, belt carries crops', Processing: 'turns crops into goods worth more', Fish: 'the water meadow, its ponds, and the fish to stock them', Brewery: 'malt and hops into ale, bottled for the van', Christmas: 'a look and a laugh, while the theme is on; what you set up stays', Bank: `small loans, one at a time, ${pct(loanRate(s))} a night on what you owe (your name in town: ${creditWord(s)}); bigger loans and bonds at the Bank in the Exchange` };
      const units = [], haves = new Map(); this.catTier = this.catTier || {}; this.catMore = this.catMore || new Set();
      for (const gname of groups) {
        const list = items.filter(i => i.group === gname); if (!list.length) continue;
        const seen = new Set();
        for (const first of list) {
          // a family (Sprinkler I/II/III, the pumps, the loans) is one row with a chip a tier: the chip picks which one the row shows and orders
          let fam = first.family ? list.filter(i => i.family === first.family) : [first];
          if (first.family) { if (seen.has(first.family)) continue; seen.add(first.family); }
          // Build 174: what you have (or have maxed) leaves the list; a family shows only what comes next, and a name in the line below
          { const left = fam.filter(f => !isDone(f)); if (!left.length) { (haves.get(gname) || haves.set(gname, []).get(gname)).push(first.family ? `${first.family} (${fam[fam.length - 1].tier})` : first.name); continue; } fam = left; }
          const sel = first.family ? Math.min(this.catTier[first.family] ?? 0, fam.length - 1) : 0;
          units.push({ gname, first, fam, sel, item: fam[sel] });
        }
      }
      const cost = u => { const p = u.fam.filter(f => !f.blocked).map(f => f.price || 0); return p.length ? Math.min(...p) : Infinity; }, money = u => u.gname === 'Bank';   // Build 343: a family sorts by its cheapest tier, so picking a dearer one doesn't move the row
      const drawRow = ({ first, fam, sel, item }, to, chip) => {
          const row = el('div', 'cat-row' + (item.blocked ? ' blocked' : item.afford ? ' afford' : ' cant'));
          row.appendChild(icon(item));
          const grow = el('div', 'grow');
          const head = el('div', 'cat-head-line', `<b>${esc(first.family || item.name)}</b>${chip ? `<span class="cat-chip">${esc(chip)}</span>` : ''}`);
          if (first.family) fam.forEach((f, i) => { const c = el('button', 'tier' + (i === sel ? ' sel' : '') + (f.blocked ? ' off' : ''), esc(f.tier)); c.title = f.blocked || f.effect; c.onclick = () => { this.catTier[first.family] = i; this.refresh(); }; head.appendChild(c); });
          if (item.level) head.appendChild(el('span', 'muted', esc(item.level)));
          grow.appendChild(head);
          row.appendChild(grow);
          const loan = item.id.startsWith('loan:'), repay = item.id.startsWith('repay:'), bond = item.id.startsWith('bond:');   // Build 215: bonds
          row.appendChild(el('div', 'cat-price', item.blocked ? '' : item.priceText ? esc(item.priceText) : loan ? `+${formatMoney(+item.id.slice(5))}` : item.afford ? formatMoney(item.price) : `${formatMoney(item.price)}<br><span class="gap">${formatMoney(item.price - s.money)} to go</span>`));
          const b = el('button', item.blocked || s.money < item.price ? null : 'primary', item.blocked ? '—' : item.verb || (loan ? 'Borrow' : repay ? 'Pay' : bond ? 'Buy' : 'Order')); b.disabled = !!item.blocked || (repay ? s.money <= 0 : s.money < item.price);
          b.onclick = () => {
            const r = placeOrder(s, item.id); if (!r.ok) { this.toastRes(r); return; }
            if (r.pondPlan) { this.closePanel(); this.game.startPondPlan(); return; }   // Build 717
            if (r.kitchen) { this.game.save(); this.closePanel(); this.game.sound.play('stake'); this.game.startKitchenCut(r.kitchen); return; }   // Build 243: built at once, with its cutscene
            // the row lights up, the price floats away, the order slides into the cart box
            row.classList.add('bought'); b.textContent = loan ? 'Borrowed' : repay ? 'Paid' : bond ? 'Bought' : 'Ordered'; b.disabled = true; if (r.loan) this.toastRes(r);
            const fl = el('div', 'cat-float', loan ? `+${formatMoney(+item.id.slice(5))}` : `−${formatMoney(item.price)}`); const pr = row.querySelector('.cat-price').getBoundingClientRect(), pb = $('panel-body').getBoundingClientRect();
            fl.style.left = (pr.left - pb.left) + 'px'; fl.style.top = (pr.top - pb.top + $('panel-body').scrollTop) + 'px'; $('panel-body').appendChild(fl);
            this.game.onPurchase(loan || repay ? 'loan' : 'buy'); this.justOrdered = item.id;
            setTimeout(() => { fl.remove(); this.refresh(); }, 900);   // Build 632: the price floats for most of a second before the panel redraws (Cillian: it looked rushed)
          };
          row.appendChild(b);
          const more = this.catMore.has(item.id), d = el('div', 'cat-desc' + (more ? ' more' : ''), `${first.family ? `<span>${esc(item.name)}</span> · ` : ''}<span class="muted">${esc(item.blocked || item.effect)}</span>`);
          if ((item.blocked || item.effect || '').length > 150) { d.classList.add('long'); d.title = more ? 'Click to fold it' : 'Click for the rest'; d.onclick = () => { if (more) this.catMore.delete(item.id); else this.catMore.add(item.id); this.refresh(); }; } row.appendChild(d);   // Build 817
          if (item.why && !item.blocked) row.appendChild(el('div', 'cat-desc why', esc(item.why)));
          to.appendChild(row);
      };
      // tonight's cart, behind its button
      const drawCart = to => { const cart = el('div', 'cart-box');
      if (s.orders.length) {
        cart.appendChild(el('div', 'pc-sec', `Your orders · arrive tomorrow morning · ${formatMoney(s.orders.reduce((v, o) => v + o.price, 0))}`));
        s.orders.forEach((o, i) => { const r = el('div', 'cat-row small' + (this.justOrdered === o.id && i === s.orders.length - 1 ? ' slide-in' : '')); r.appendChild(el('div', 'grow', esc(o.name))); r.appendChild(el('div', 'cat-price', formatMoney(o.price))); const b = el('button', null, 'Cancel'); b.onclick = () => { const res = cancelOrder(s, i); if (!res.ok) { this.toastRes(res); return; } b.disabled = true; r.classList.add('fade-out'); setTimeout(() => { this.toastRes(res); this.refresh(); }, 260); }; r.appendChild(b); cart.appendChild(r); });   // Build 632: the row fades out before the cart redraws
      } else cart.appendChild(el('div', 'pc-note', 'No orders yet. What you order is paid for now, and the cart brings it in the morning.'));
      to.appendChild(cart); };
      const drawDeed = to => { if (!(s.deeds > 0) || kit) return;   // a deed in hand: claim first, shop after
        const r = el('div', 'cat-row afford deed-row'); r.appendChild(icon({ id: 'deed' }));
        r.appendChild(el('div', 'grow', `<b>Land deed ${s.deeds > 1 ? '×' + s.deeds : ''}</b><br><span class="muted">Claim one 4×4 plot next to your land. The trees on it come down.</span>`));
        const b = el('button', 'primary', 'Claim'); b.onclick = () => { this.game.landMode = true; this.closePanel(); this.toast('Click a highlighted plot to claim it (Esc = later)'); }; r.appendChild(b); to.appendChild(r);
      };

      // Build 817 (Cillian: annoying to keep clicking into the folders): a box that finds anything, the kinds always down the left, one click each
      const able = u => u.fam.some(f => f.afford && !f.blocked), kinds = groups.filter(k => units.some(u => u.gname === k) || haves.has(k)), many = kinds.length > 1, spent = s.orders.reduce((v, o) => v + o.price, 0);
      if (this.catKind[which] !== 'All' && !kinds.includes(this.catKind[which])) this.catKind[which] = 'All';
      const top = el('div', 'cat-top'), inp = el('input', 'cat-find'), cb = el('button', 'small cat-cart' + (this.catCart ? ' primary' : ''), s.orders.length ? `Cart: ${s.orders.length} · ${formatMoney(spent)}` : 'Cart: empty'), wrap = el('div', 'cat-wrap' + (many ? '' : ' one')), side = el('div', 'cat-side'), list = el('div', 'cat-list');
      inp.type = 'text'; inp.placeholder = kit ? 'Find anything: jar, oven, yeast' : fr ? 'Find anything: crane, wagon' : 'Find anything: pump, hen, belt'; inp.value = this.catQ; inp.spellcheck = false; inp.autocomplete = 'off'; cb.title = 'What you have ordered for tomorrow morning';
      cb.onclick = () => { this.catCart = !this.catCart; this.game.sound.play('ui'); this.refresh(); body.scrollTop = 0; };
      top.append(inp, cb, el('span', 'cat-money', formatMoney(s.money))); if (many) wrap.append(side); wrap.append(list); body.append(top, wrap);
      const render = () => {
        const q = this.catQ.trim().toLowerCase(), words = q.split(/[^a-z0-9]+/).filter(Boolean).map(w => (w.length > 3 ? w.replace(/s$/, '') : w)), kind = this.catKind[which]; inp.setAttribute('value', this.catQ); side.innerHTML = ''; list.innerHTML = ''; wrap.dataset.at = q ? 'find:' + q : kind;
        const has = (txt, W = words) => { const x = ' ' + txt.toLowerCase().replace(/[^a-z0-9]+/g, ' '); return W.every(w => x.includes(' ' + w)); }, nameOf = u => `${u.first.family || ''} ${u.fam.map(f => `${f.name} ${f.tier || ''}`).join(' ')}`;
        for (const k of ['All', ...kinds]) { const n = k === 'All' ? 0 : units.filter(u => u.gname === k && able(u)).length, b = el('button', 'cat-kind' + (!q && k === kind ? ' on' : '') + (k !== 'All' && !n ? ' none' : ''), `<span>${k}</span><i>${n || ''}</i>`); if (n) b.title = `${n} you can ${k === 'Bank' ? 'take' : 'buy'} now`; b.onclick = () => { this.catKind[which] = k; this.catQ = ''; inp.value = ''; this.catCart = false; this.game.sound.play('ui'); this.refresh(); body.scrollTop = 0; }; side.appendChild(b); }
        if (this.catCart) drawCart(list);
        if (q) {   // whole words from their start (hen is not in kitchen); the ones named so first, then those whose words say it
          const hit = units.filter(u => has(`${nameOf(u)} ${u.gname} ${u.fam.map(f => f.effect || '').join(' ')}`)).sort((a, b) => has(nameOf(b)) - has(nameOf(a)) || has(b.gname) - has(a.gname) || cost(a) - cost(b)), got = [...haves.values()].flat().filter(h => has(h));
          if (!kit && !fr && words.some(w => /^seed|^packet/.test(w))) list.appendChild(el('div', 'pc-note', 'Seeds are sold by the seed merchant at the market, an hour down the track. You can haggle.'));
          for (const u of hit) drawRow(u, list, many ? u.gname : null); if (got.length) list.appendChild(el('div', 'pc-note', `You have ${got.map(esc).join(' · ')}`));
          if (!hit.length && !got.length) list.appendChild(this.uiEmpty(`Nothing for "${esc(this.catQ.trim())}". Try a shorter word.`)); return;
        }
        drawDeed(list); if (kit && S.ensureKitchen(s).on && kind === 'All') this.ladderStrip(list);   // Build 258
        if (kind === 'All') { list.appendChild(el('div', 'pc-note', `Pay now; the cart brings it in the morning${kit ? `, labelled ${esc(S.labelOf(s))}` : ''}.${kit || fr ? '' : ' Seeds are sold by the seed merchant at the market.'}${many ? ' Everything is here, cheapest first.' : ''}`));   // Build 129; Build 321's list by price is this one
          for (const u of [...units].sort((a, b) => money(a) - money(b) || cost(a) - cost(b))) drawRow(u, list, many ? u.gname : null); return; }   // the bank's loans at the end
        if (subs[kind]) list.appendChild(el('div', 'pc-note', subs[kind][0].toUpperCase() + subs[kind].slice(1) + '.'));
        const mine = units.filter(u => u.gname === kind), have = haves.get(kind) || []; for (const u of kind === 'Bank' ? mine : mine.sort((a, b) => cost(a) - cost(b))) drawRow(u, list); if (have.length) list.appendChild(el('div', 'pc-note', `You have ${have.map(esc).join(' · ')}`));
      };
      inp.oninput = () => { this.catQ = inp.value; render(); body.scrollTop = 0; }; render();
    }, 'catalogue');
  }
  // The chest by the porch: your five pockets on top, the chest below. Click moves a stack across, right-click moves
  // one, and dragging a stack onto any slot puts it there (onto a like stack it merges, onto another it swaps).
  // The dryer: what waits on top, the batch under way, the tray; your crops to load; the tray to take.
  // Build 178: the seed gate's panel: how many it keeps, and which way the kept ones go
  openGate(x, y) {
    const s = this.state, g = this.game, t = s.world.tiles[y * s.world.w + x], o = t.obj; if (!o || o.kind !== 'gate') return;
    this.show('Splitter', body => {
      const v = S.gateView(s, x, y), name = d => S.DIR_WORD[d][0].toUpperCase() + S.DIR_WORD[d].slice(1), word = oo => `${name(oo.dir)}${oo.sink ? ', into the ' + oo.sink : ''}`;
      const done = r => { if (r?.msg) this.toastRes(r); g.sound.play('switch'); g.save(); this.refresh(); };
      body.appendChild(el('div', 'muted', 'Sends some of every crop one way: the first of each, then every Nth, goes the kept way; the rest, and all dried goods, go the other way to sell. If one way is jammed full they go the other way.'));
      body.appendChild(el('div', 'pc-sec', 'Keep'));
      const ks = el('div', 'flt-chips'); S.GATE_KEEP.map((n, k) => [n, k]).sort((a, b) => a[0] - b[0]).forEach(([n, k]) => { const b = el('button', !o.keepN && S.gateKeepIdx(o) === k ? 'primary small' : 'small', n === 2 ? '1 in 2 (half)' : `1 in ${n}`); b.onclick = () => done(S.setGateKeep(s, x, y, k)); ks.appendChild(b); });
      { const cu = el('span', 'gate-custom'), cur = S.gateKeepN(o), step = d => { const r = S.setGateKeepN(s, x, y, Math.min(S.GATE_CUSTOM[1], Math.max(S.GATE_CUSTOM[0], cur + d))); done(r); };   // Build 232: any ratio
        cu.innerHTML = `<span>or 1 in</span>`; const mi = el('button', 'small', '−'); mi.onclick = () => step(cur > 20 ? -5 : -1); const inp = document.createElement('input'); inp.type = 'number'; inp.min = S.GATE_CUSTOM[0]; inp.max = S.GATE_CUSTOM[1]; inp.value = cur; inp.className = o.keepN ? 'on' : '';
        inp.onchange = () => done(S.setGateKeepN(s, x, y, +inp.value)); const pl = el('button', 'small', '+'); pl.onclick = () => step(cur >= 20 ? 5 : 1);
        cu.appendChild(mi); cu.appendChild(inp); cu.appendChild(pl); ks.appendChild(cu); }
      body.appendChild(ks);
      body.appendChild(el('div', 'pc-sec', 'Only keep crops with'));
      { const qs = el('div', 'flt-chips'); ['No stars', 'Up to ★', 'Up to ★★', 'Any stars'].forEach((w, q) => { const b = el('button', S.gateMaxQ(o) === q ? 'primary small' : 'small', w); b.onclick = () => done(S.setGateMaxQ(s, x, y, q)); qs.appendChild(b); }); body.appendChild(qs);
        body.appendChild(el('div', 'muted', 'Seeds come out the same from any crop, and stars sell: crops with more stars always go to sell and don\'t count toward the 1 in N.')); }
      { const per = o.per || {}, ids = Object.keys(per); body.appendChild(el('div', 'pc-sec', `Crops with their own ratio · ${ids.length} / ${S.GATE_PER}`));   // Build 236
        const say = n => n === 0 ? 'none' : n === 1 ? 'all' : `1 in ${n}`;
        if (!ids.length) body.appendChild(el('div', 'muted', 'Every crop keeps 1 in ' + S.gateKeepN(o) + '. Click a crop from your pockets below to give it a ratio of its own.'));
        for (const id of ids) { const r = el('div', 'gate-per'), n = per[id], sl = this.pslot({ kind: 'crop', species: id, qty: 1 }, s.species); r.appendChild(sl); r.appendChild(el('span', 'gate-per-name', esc(s.species[id]?.name || '?')));
          const set = m => done(S.setGateCropN(s, x, y, id, Math.max(0, Math.min(S.GATE_CUSTOM[1], m)))), cu = el('span', 'gate-custom');
          const mi = el('button', 'small', '−'); mi.onclick = () => set(n > 20 ? n - 5 : n - 1); const inp = document.createElement('input'); inp.type = 'number'; inp.min = 0; inp.max = S.GATE_CUSTOM[1]; inp.value = n; inp.className = 'on'; inp.onchange = () => set(+inp.value);
          const pl = el('button', 'small', '+'); pl.onclick = () => set(n >= 20 ? n + 5 : n + 1); cu.appendChild(el('span', null, 'keep 1 in')); cu.appendChild(mi); cu.appendChild(inp); cu.appendChild(pl); r.appendChild(cu);
          r.appendChild(el('span', 'gate-per-say', say(n)));
          const x0 = el('button', 'small', 'Remove'); x0.onclick = () => done(S.setGateCropN(s, x, y, id, null)); r.appendChild(x0); body.appendChild(r); }
        if (ids.length) body.appendChild(el('div', 'muted', '0 keeps none of it (all to sell), 1 keeps all of it. Every other crop keeps 1 in ' + S.gateKeepN(o) + '.'));
        const grid = el('div', 'pslots'), seen = new Set();
        s.inventory.slots.forEach(it => { if (!it || !['crop', 'product', 'seed'].includes(it.kind) || seen.has(it.species) || it.species in per) return; seen.add(it.species);
          const sl = this.pslot({ kind: 'crop', species: it.species, qty: 1 }, s.species); sl.title = `${s.species[it.species]?.name || '?'}: give it its own ratio (it reads it, you keep it)`; sl.onclick = () => done(S.setGateCropN(s, x, y, it.species, S.gateKeepN(o))); grid.appendChild(sl); });
        if (seen.size && ids.length < S.GATE_PER) { body.appendChild(el('div', 'flt-lbl', 'Your crops · click one to give it its own ratio')); body.appendChild(grid); } }
      body.appendChild(el('div', 'pc-sec', 'The kept ones go'));
      if (!v?.A) { body.appendChild(el('div', 'muted', esc(v?.why || 'It needs belt leading away on two sides.'))); return; }
      if (v.still) body.appendChild(el('div', 'pc-note', esc(S.beltStill(s, x, y) + ' You can set it up now; it works once the belt runs.')));
      const ws = el('div', 'flt-chips'); for (const oo of v.outs.slice(0, 2)) { const b = el('button', oo.dir === v.B.dir ? 'primary small' : 'small', esc(word(oo))); b.onclick = () => done(S.setGateWay(s, x, y, oo.dir)); ws.appendChild(b); } body.appendChild(ws);
      const N = S.gateKeepN(o); body.appendChild(el('div', 'muted', `1 in ${N} of each crop${S.gateMaxQ(o) < 3 ? ` with ${S.gateMaxQ(o) ? 'up to ' + '★'.repeat(S.gateMaxQ(o)) : 'no stars'}` : ''} goes ${esc(word(v.B).toLowerCase())}; the rest, and dried goods, go ${esc(word(v.A).toLowerCase())} to sell.`));
      if (S.toSeed(s, v.B)) { const full = [...S.seedEnough(s)].map(id => s.species[id]?.name).filter(Boolean); body.appendChild(el('div', full.length ? 'pc-note' : 'muted', full.length ? `Seed enough already of ${esc(full.join(', '))}: every bed its planters reach can be sown again, so all of it goes to sell until they use some.` : 'Toward a chest or the seed rack it keeps seed only while there is too little to sow every bed the planters reach again.')); }   // Build 314
      body.appendChild(el('div', 'pc-sec', 'Ways in'));   // Build 236: a way in can skip the count
      if (!v.ins.length) body.appendChild(el('div', 'muted', 'No belt runs into it yet.'));
      else { const is = el('div', 'gate-ins'); for (const d of v.ins) { const r = el('div', 'gate-in'), p = o.pass?.includes(d); r.appendChild(el('span', null, `<b>From the ${esc(S.DIR_WORD[d])}</b>`));
          const a = el('button', p ? 'small' : 'primary small', 'Through the splitter'), b = el('button', p ? 'primary small' : 'small', `Straight on to ${esc(name(v.A.dir).toLowerCase())}`); a.onclick = () => { if (p) done(S.toggleGatePass(s, x, y, d)); }; b.onclick = () => { if (!p) done(S.toggleGatePass(s, x, y, d)); }; r.appendChild(a); r.appendChild(b); is.appendChild(r); }
        body.appendChild(is); body.appendChild(el('div', 'muted', `Straight on: what comes in that side goes ${esc(word(v.A).toLowerCase())} to sell and isn't counted, so it doesn't change the 1 in N for the rest.`)); }
    }, 'gate');
  }
  // Build 242: the stove. Overcooked-plain: the pot, the heat, a doneness bar with its set window, every taste against
  // the dish's target, the pairs, the tasting note, and what a jar would fetch, all live while it cooks
  openStove(x, y) {
    const s = this.state, g = this.game, t = s.world.tiles[y * s.world.w + x], o = t.obj; if (!o || o.kind !== 'stove') return;
    const KC = CONFIG.kitchen, pct = v => Math.round(v * 100);
    const done = r => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play('switch'); g.save(); } this.refresh(); };
    this.show('Stove', body => {
      if (this.stoveTimer) clearInterval(this.stoveTimer);
      const soup = S.isSoup(o), D = S.DISHES[o.dish || 'jam'], powered = S.machinePowered(s, x, y), cooking = S.started(o) || o.ready || o.burnt, pack = soup ? ['tub', 'tubs'] : ['jar', 'jars'];   // Build 262: water in it makes it soup
      // the verdict banner
      const ban = el('div', 'kt-ban'); body.appendChild(ban);
      const row = el('div', 'kt-row'), left = el('div', 'kt-left'), right = el('div', 'kt-right'); row.append(left, right); body.appendChild(row);
      // the pot
      left.appendChild(el('div', 'pc-sec', `In the pot · ${S.potCount(o)} / ${KC.pot}${o.ready ? ' · cooked' : ''}`));
      { const sl = el('div', 'pslots'); if (!o.pot?.length) sl.appendChild(this.pslot(null, s.species, { hint: 'empty' }));
        (o.pot || []).forEach((it, i) => { const p = this.pslot(S.ingItem(s, it), s.species); if (!S.started(o)) { p.title = 'Click to take them back'; p.onclick = () => done(S.takeFromPot(s, x, y, i)); } sl.appendChild(p); }); left.appendChild(sl); }
      // Build 262: soup: each pile as it softens, raw to tender to mush
      const bits = el('div', 'kt-bits'); if (soup && o.pot?.length) left.appendChild(bits);
      // Build 814: the long words behind the ?; a row each for water, salt and sugar: its name, the buttons, what is to hand
      this.help(soup ? `Low simmers slowly: long and low, kept rich, makes a broth. High boils the water off fast.<br>Croutons: day-old bread on top, a slice for two tubs, is a step up in price. Click a stale slice in your pockets.<br>Salt comes from the Kitchen supplies sign.` : `Low cooks slowly and a little better; high is quick, and burns fast once it sets.<br>Sugar makes it sweeter and helps the jam set. With none added, if it still tastes right, the label says no added sugar. The sugar works makes it from root crops.<br>Water from the can makes the pot soup, a cup for each crop.`, this.howCard('Stove', 'stove'));
      const line = (name, ...kids) => { const r = el('div', 'kt-sugar'); r.append(el('b', 'kt-lbl', name), ...kids); left.appendChild(r); return r; };
      // the heat
      left.appendChild(el('div', 'pc-sec', 'Heat'));
      { const hs = el('div', 'kt-heat'); KC.heats.forEach((h, k) => { const b = el('button', (o.heat || 0) === k ? 'primary small' : 'small', h.name); b.disabled = !!o.ready || !!o.burnt || (k > 0 && !S.potCount(o)); b.onclick = () => done(S.setHeat(s, x, y, k)); hs.appendChild(b); }); left.appendChild(hs);
        left.appendChild(el('div', 'muted', o.heat && !powered ? 'No power: the line under the floor needs a generator. It isn\'t cooking.' : `Power: ${KC.heats.map((h, k) => k ? `${h.name.toLowerCase()} ${h.power}` : '').filter(Boolean).join(', ')}`)); }
      // Build 262: water from the can: soup's, or the way to make it soup
      const canW = s.can?.water || 0, P = KC.soup.pour, block = S.soupBlock(s);
      if (soup) {
        left.appendChild(el('div', 'pc-sec', 'What goes in'));
        const mi = el('button', 'small', '−'), pl = el('button', 'small', '+'), us = el('button', 'small', `Usual: ${S.usualPours(o) * P}`), want = S.usualPours(o) - Math.round((o.waterIn || 0) / P);
        mi.disabled = S.started(o) || !o.water; pl.disabled = !!o.ready || !!o.burnt || canW < 1; us.disabled = S.started(o) || want <= 0 || canW < 1;
        mi.onclick = () => done(S.takeWater(s, x, y, 1)); pl.onclick = () => done(S.addWater(s, x, y, 1)); us.onclick = () => done(S.addWater(s, x, y, want));
        line('Water', us, mi, el('span', 'kt-spoons water', `${'<i></i>'.repeat(Math.min(12, Math.round((o.water || 0) / P)))}`), pl, el('span', 'muted', `${Math.round(o.water || 0)} cups · ${canW >= 1 ? `can: ${Math.floor(canW)} × ${P} cups` : 'the can is empty'}`));
        { const have = [s.inventory, s.chest].reduce((a, inv) => a + inv.slots.reduce((n, it) => n + (it?.kind === 'salt' ? it.qty : 0), 0), 0), m2 = el('button', 'small', '−'), p2 = el('button', 'small', '+'), u2 = el('button', 'small', `Usual: ${S.usualSalt(o)}`);
          m2.disabled = S.started(o) || !o.salt; p2.disabled = !!o.ready || !!o.burnt || !have; u2.disabled = S.started(o) || !have || (o.salt || 0) >= S.usualSalt(o);
          m2.onclick = () => done(S.takeSalt(s, x, y, 1)); p2.onclick = () => done(S.addSalt(s, x, y, 1)); u2.onclick = () => done(S.addSalt(s, x, y, S.usualSalt(o) - (o.salt || 0)));
          line('Salt', u2, m2, el('span', 'kt-spoons', `${'<i></i>'.repeat(Math.min(12, o.salt || 0))}`), p2, el('span', 'muted', `${o.salt || 0} ${(o.salt || 0) === 1 ? 'spoon' : 'spoons'} · ${have || 'none'} to hand`)); }
        { const want = o.ready ? Math.ceil(o.ready.jars / KC.soup.crouton.tubs) : S.croutonsWanted(o); line('Croutons', el('span', 'muted', `${o.croutons || 0} of ${want} · click a stale slice below`)); }
        left.appendChild(el('div', 'pc-sec', 'Richness'));
      } else if (S.potCount(o) && !cooking) {
        left.appendChild(el('div', 'pc-sec', 'What goes in'));
        const b = el('button', 'small', 'Make it soup'); b.disabled = !!block || canW < 1; b.onclick = () => done(S.addWater(s, x, y, S.usualPours(o))); line('Water', b, el('span', 'muted', block ? `Soup opens after ${esc(block.replace(/^Needs /, ''))}` : canW < 1 ? 'The can is empty: fill it at the well' : 'A cup for each crop, from the can'));
      }
      // Build 245: added sugar, a spoon at a time
      if (!soup) { const have = [s.inventory, s.chest].reduce((a, inv) => a + inv.slots.reduce((n, it) => n + (it?.kind === 'sugar' ? it.qty : 0), 0), 0);
        if (!S.potCount(o) || cooking) left.appendChild(el('div', 'pc-sec', 'What goes in'));
        const mi = el('button', 'small', '−'), pl = el('button', 'small', '+');
        mi.disabled = cooking || !o.sugar; pl.disabled = cooking || !have || !S.potCount(o); mi.onclick = () => done(S.takeSugar(s, x, y, 1)); pl.onclick = () => done(S.addSugar(s, x, y, 1)); const us = el('button', 'small', `Usual: ${S.usualSugar(o)}`); us.disabled = cooking || !have || !S.potCount(o) || (o.sugar || 0) >= S.usualSugar(o); us.onclick = () => done(S.usualJam(s, x, y));
        line('Sugar', us, mi, el('span', 'kt-spoons', `${'<i></i>'.repeat(Math.min(12, o.sugar || 0))}${(o.sugar || 0) > 12 ? ` +${o.sugar - 12}` : ''}`), pl, el('span', 'muted', `${o.sugar || 0} ${(o.sugar || 0) === 1 ? 'spoon' : 'spoons'} (${(o.sugar || 0) * CONFIG.kitchen.sugar.grams} g) · ${have || 'none'} to hand`));   // Build 472: in grams too
        { const kinds = S.sugarHand(s); if (kinds.some(k => k.species)) { const row = el('div', 'pslots'); for (const k of kinds) { const sl = this.pslot(S.sugarItem(s, k), s.species, { hover: true, cls: cooking || !S.potCount(o) ? 'locked' : '' }); sl.dataset.hold = 1; sl.onclick = () => { if (!cooking) done(S.addSugar(s, x, y, 1, { species: k.species, q: k.q || 0 })); }; row.appendChild(sl); } left.appendChild(row); } }   /* 796: each kind to hand; a click puts a spoon of it in */
        if (o.sugs) left.appendChild(el('div', 'muted', 'In it: ' + esc(S.sugarItems(s, o.sugs, o.sugar).map(i => `${i.qty} ${itemName(i, s.species)}`).join(', ')))); }
      // doneness: how far it has cooked down; past the red line it catches
      const bar = el('div', 'kt-done'), win = KC.window; bar.innerHTML = `<i class="hot" style="left:${win[1]}%;width:${100 - win[1]}%"></i><b></b>`;
      const setBar = el('div', 'kt-set'), SB = KC.setBand, RB = KC.soup.rich, RT = 3; setBar.innerHTML = soup ? `<i class="band" style="left:${RB[0] / RT * 100}%;width:${(RB[1] - RB[0]) / RT * 100}%"></i><b></b><span>watery</span><span>rich</span><span>stew</span>` : `<i class="band" style="left:${SB[0] / 1.3 * 100}%;width:${(SB[1] - SB[0]) / 1.3 * 100}%"></i><b></b><span>runny</span><span>set</span><span>stiff</span>`;
      if (soup) { setBar.classList.add('rich'); left.appendChild(setBar); if (o.done > 0) { left.appendChild(el('div', 'pc-sec', 'Catching')); left.appendChild(bar); } }
      else { left.appendChild(el('div', 'pc-sec', 'Cooking down')); left.appendChild(bar); left.appendChild(el('div', 'pc-sec', 'Set')); left.appendChild(setBar); }
      const state = el('div', 'kt-state'); left.appendChild(state);
      const acts = el('div', 'kt-acts'); left.appendChild(acts);
      if (o.burnt) { const b = el('button', 'primary', 'Scrape it out'); b.onclick = () => done(S.scrapeOut(s, x, y)); acts.appendChild(b); }
      else if (o.ready) { const jars = [s.inventory, s.chest].reduce((a, inv) => a + inv.slots.reduce((n, it) => n + (it?.kind === pack[0] ? it.qty : 0), 0), 0), b = el('button', jars ? 'primary' : null, `${soup ? 'Ladle it' : 'Jar it'} · ${o.ready.jars} ${pack[1]} (${jars} empty to hand)`); b.disabled = !jars; b.onclick = () => done(S.jarIt(s, x, y)); acts.appendChild(b); { const k = this.keepButton(S.batchOf(s, o.ready.name), false); if (k) acts.appendChild(k); } if (!jars) acts.appendChild(el('div', 'muted', `No empty ${pack[1]} in your pockets or the porch chest: order some at the Kitchen supplies sign.`)); }
      else { if (soup && S.started(o)) { const bl = el('button', null, (o.pot || []).every(p => p.blend) ? 'Blended' : 'Blend it'); bl.disabled = !S.hasBlender(s) || (o.pot || []).every(p => p.blend); bl.title = S.hasBlender(s) ? 'Smooth: pumpkin and tomato soups want it; a garden soup loses its chunks' : 'No stick blender in your pockets or the porch chest'; bl.onclick = () => done(S.blendPot(s, x, y)); acts.appendChild(bl); }   // Build 266
        const b = el('button', 'primary', 'Take it off the heat'); b.disabled = !S.started(o); b.onclick = () => done(S.takeOff(s, x, y)); acts.appendChild(b); }
      // the tastes against the target
      const tastes = this.tasteBars(right, soup), note = el('div', 'kt-note'), score = el('div', 'kt-score'); right.append(note, score);
      // your crops to add
      body.appendChild(el('div', 'pc-sec', soup ? 'Your crops, salt and stale bread · click to put it in (crops go in as it simmers too)' : 'Your crops · click to put the stack in the pot'));
      { const grid = el('div', 'pslots'); let any = false;
        s.inventory.slots.forEach((it, i) => { const crop = S.potIng(it), extra = soup && (it?.kind === 'salt' || S.croutonOk(it, s.minutes)); if (!crop && !extra) return; any = true; const sl = this.pslot(it, s.species, { hover: true });
          if (o.ready && it.kind === 'slice') sl.onclick = () => done(S.addCroutons(s, x, y, i)); else if (o.ready || o.burnt || (!soup && o.done > 0) || (it.kind === 'salt' && S.started(o))) sl.classList.add('locked'); else sl.onclick = () => done(it.kind === 'salt' ? S.addSalt(s, x, y, 1) : it.kind === 'slice' ? S.addCroutons(s, x, y, i) : S.addToPot(s, x, y, i, Infinity)); grid.appendChild(sl); });
        if (!any) grid.appendChild(el('div', 'muted', 'No crops in your pockets.')); body.appendChild(grid); }
      this.recipeBook(body, e => (e.dish || 'jam') === 'jam' || e.dish === 'soup');
      // live: the bar, the meters, the verdict
      const live = () => {
        if (!ban.isConnected) { clearInterval(this.stoveTimer); return; }
        const J = S.judge(s, o), dn = o.done || 0, [lo, hi] = KC.window;
        bar.querySelector('b').style.width = Math.min(100, dn) + '%'; bar.className = 'kt-done' + (dn > hi ? ' hot' : '');
        if (soup) { const w = S.richWord(J.rich); setBar.querySelector('b').style.left = `calc(${Math.min(100, J.rich / RT * 100)}% - 3px)`; setBar.className = 'kt-set rich ' + (w === 'just right' || w === 'rich' ? 'ok' : w === 'watery' || w === 'more stew than soup' ? 'off' : 'near');
          const MX = 2.6; bits.innerHTML = (o.pot || []).map(p => { const z = S.sizeOf(p), m = S.mushOf(p), lo = KC.soup.raw, hi = m || MX, w = S.bitWord(p), ok = w === 'tender' || w.endsWith('ribbons') || w === 'stirred in' || w.startsWith('melt') || w === 'smooth' || w.startsWith('giv'); return `<div class="kt-bit"><span>${p.qty} ${esc(S.pileName(s, p))} <i>${p.meat || p.egg || p.milk ? '' : S.SIZE_WORD[z]}</i></span><div class="kt-mbar"><i class="band" style="left:${lo / MX * 100}%;width:${(Math.min(hi, MX) - lo) / MX * 100}%"></i>${m ? `<i class="mush" style="left:${m / MX * 100}%"></i>` : ''}<b style="left:calc(${Math.min(100, (p.soft || 0) / MX * 100)}% - 2px)"></b></div><em class="${ok ? 'ok' : w === 'nearly mush' || w === 'still firm' ? '' : 'off'}">${w}</em></div>`; }).join(''); }
        else { const w = S.setWord(J.set); setBar.querySelector('b').style.left = `calc(${Math.min(100, J.set / 1.3 * 100)}% - 3px)`; setBar.className = 'kt-set ' + (w === 'set' ? 'ok' : w === 'runny' || w === 'stiff' ? 'off' : 'near'); }
        if (soup) state.innerHTML = o.burnt ? '<b class="down">Burnt.</b> Scrape it out for the compost.' : o.ready ? `<b class="up">Off the heat.</b> ${o.ready.jars} tubs of ${esc(o.ready.name)} to ladle.` : !o.heat ? (S.started(o) ? `Off the heat · ${S.richWord(J.rich)}.` : 'Set a heat to simmer it.') : `Simmering · ${Math.round(o.water || 0)} cups · ${S.richWord(J.rich)}${dn > hi ? ' · <b class="down">catching: add water!</b>' : ''} · ${Math.floor((o.allMins || 0) / 60)} h ${Math.floor((o.allMins || 0) % 60)} min`;
        else state.innerHTML = o.burnt ? '<b class="down">Burnt.</b> Scrape it out for the compost.' : o.ready ? `<b class="up">Off the heat.</b> ${o.ready.jars} jars of ${esc(o.ready.name)} to jar.` : !S.potCount(o) ? 'The pot is empty.' : !o.heat ? (dn > 0 ? `Off the heat at ${Math.floor(dn)}% · ${S.setWord(J.set)}.` : 'Set a heat to start.') : `${Math.floor(dn)}% cooked down · ${dn > hi ? '<b class="down">catching!</b>' : S.setWord(J.set) === 'set' ? '<b class="up">set: take it off!</b>' : S.setWord(J.set)}`;
        tastes(J);
        note.textContent = J.note;
        const R = o.ready, gr = R ? R.grade : J.grade, nm = R ? R.name : J.name, each = R ? R.each : J.each, jars = R ? R.jars : J.jars;
        ban.innerHTML = S.potCount(o) || R ? `<span class="kt-g g${gr}">${S.GRADES[gr].word}</span> <b>${esc(nm)}</b><span>${jars} ${jars === 1 ? pack[0] : pack[1]} · <b>${formatMoney(each)}</b> a ${pack[0]}</span>` : '<b>An empty pot</b><span>Put crops in, set the heat, take it off when it sets. With water from the can, it is soup</span>';
        if (soup) { score.innerHTML = S.potCount(o) ? [['Taste', pct(J.balance) + '%'], ['Depth', J.depth >= 0.99 ? 'full' : `${J.kinds.toFixed(1)} crops' worth`], ['Body', J.hearty >= 0.95 ? 'just right' : J.soak > CONFIG.kitchen.soup.soak[2] ? 'stodgy' : 'wants more to soak it up'], ['Richness', pct(J.richScore) + '%'], ['The pieces', pct(J.texture) + '%'], ['Salt', pct(J.salt) + '%'], ...(J.deep > 0.05 ? [['Slow broth', pct(J.deep) + '%']] : []), ...(J.hearty > 0.05 ? [[J.style === 'garden' ? 'Hearty chunks' : 'Smooth and thick', pct(J.hearty) + '%']] : []), ['Stars in it', pct(J.stars) + '%'], ...(J.croutons ? [['Croutons', pct(J.croutons) + '%']] : []), ['Raw, at full price', formatMoney(J.raw)], [J.cutting || J.croutons ? 'Grade and extras' : 'Grade', `×${J.mult}`], ['Cooked', `<b>${formatMoney(J.total)}</b>`]].map(([a, b]) => `<div class="pc-row"><span>${a}</span><span>${b}</span></div>`).join('') + gradeLadder(KC.soup.mults, J.grade) : ''; return; }
        score.innerHTML = S.potCount(o) ? `<div class="pc-row"><span>Taste</span><span>${pct(J.balance)}%</span></div><div class="pc-row"><span>Set and cooking</span><span>${pct(J.cook)}%</span></div><div class="pc-row"><span>Stars in it</span><span>${pct(J.stars)}%</span></div>${J.cutting ? `<div class="pc-row"><span>Chopped</span><span>${pct(J.cutting)}%</span></div>` : ''}<div class="pc-row"><span>Raw, at full price</span><span>${formatMoney(J.raw)}</span></div><div class="pc-row"><span>Grade${J.cutting ? ' and chopping' : ''}</span><span>×${J.mult}</span></div>${gradeLadder(KC.jamMults, J.grade)}<div class="pc-row"><span>Cooked</span><span><b>${formatMoney(J.total)}</b>${J.total / J.raw < J.mult - 0.1 ? ` <span class="muted">×${(J.total / J.raw).toFixed(1)}</span>` : ''}</span></div>${J.mult > 1 && J.total / J.raw < J.mult - 0.1 ? `<div class="muted">The grade counts in full on the first ${formatMoney(CONFIG.kitchen.pay.knee)} of each crop, less above.</div>` : ''}` : '';
      };
      live(); this.stoveTimer = setInterval(live, 120);
      this.onClosePanel = () => { clearInterval(this.stoveTimer); this.stoveTimer = null; };
    }, 'stove');
    this.openPanel.watch = () => JSON.stringify([o.sugar, o.heat, S.potCount(o), o.pot?.length, !!o.ready, o.ready?.jars, !!o.burnt, (o.done || 0) > 0, S.started(o), o.dish, o.waterIn, o.salt, o.croutons, Math.floor(s.can?.water || 0), s.inventory.slots.map(it => it && it.kind + it.qty)]); this.openPanel.stove = o;
  }
  // Build 245: the sugar works: root crops waiting, the sugar made, your root crops to load
  openSugarWorks(x, y) {
    const s = this.state, g = this.game, t = s.world.tiles[y * s.world.w + x], o = t.obj; if (!o || o.kind !== 'sugarworks') return; const SW = CONFIG.kitchen.sugarworks;
    const done = r => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play('scoop'); g.save(); } this.refresh(); };
    this.show('Sugar works', body => {
      const powered = S.machinePowered(s, x, y);
      this.help(`Root crops in, sugar out: ${SW.perHour} crops an hour while it has power. Each crop gives sugar by how sweet it is, so sweet roots give the most. The sugar remembers its root: a dear root makes dear sugar, a starred one starred sugar, a hot one hot sugar. A belt that ends at it brings it root crops; anything else waits on the belt.`); this.uiStats(body, [[`${S.heldOf(o)} / ${SW.holds}`, 'waiting'], [`${o.made || 0}`, 'sugar made'], [powered ? 'On' : 'Off', 'power', powered ? 'good' : 'warn']]);   /* Build 560 */
      body.appendChild(el('div', 'pc-sec', `Waiting · ${S.heldOf(o)} / ${SW.holds}`));
      { const sl = el('div', 'pslots'); if (!o.held?.length) sl.appendChild(this.pslot(null, s.species, { hint: 'empty' })); for (const h of o.held || []) { const p = this.pslot({ kind: 'crop', species: h.species, q: h.q, qty: h.qty }, s.species, { hover: true }); p.title = `${S.sugarYield(s.species[h.species])} sugar each`; sl.appendChild(p); } body.appendChild(sl); }
      body.appendChild(el('div', powered ? 'muted' : 'pc-note warn', powered ? ((o.made || 0) >= SW.out ? 'Full of sugar: take it out.' : S.heldOf(o) ? `Working: a crop every ${Math.round(60 / SW.perHour)} minutes, its sugar into the sack as it goes; the next in ${Math.max(1, Math.round((1 - (o.prog || 0)) * 60 / SW.perHour))} min, about ${Math.ceil(S.heldOf(o) / SW.perHour)} h for all that is waiting.` : 'Idle: give it root crops.') : 'No power: lay line under it to a generator.'));
      body.appendChild(el('div', 'pc-sec', `Sugar made · ${o.made || 0}`));
      if (o.made) { const sl = el('div', 'pslots'); for (const it of S.sugarItems(s, o.madeSugs, o.made)) sl.appendChild(this.pslot(it, s.species, { hover: true })); body.appendChild(sl); }   /* 796 */
      { const b = el('button', o.made ? 'primary' : null, o.made ? `Take ${o.made} sugar` : 'Nothing made yet'); b.disabled = !o.made; b.onclick = () => done(S.takeMadeSugar(s, x, y)); body.appendChild(b); }
      body.appendChild(el('div', 'pc-sec', 'Your root crops · click to put the stack in'));
      { const grid = el('div', 'pslots'); let any = false; s.inventory.slots.forEach((it, i) => { if (it?.kind !== 'crop' || !S.sugarTakes(s.species[it.species])) return; any = true; const sl = this.pslot(it, s.species, { hover: true }); sl.title = `${S.sugarYield(s.species[it.species])} sugar each`; sl.onclick = () => done(S.loadSugarWorks(s, x, y, i)); grid.appendChild(sl); }); if (!any) grid.appendChild(el('div', 'muted', 'No root crops in your pockets. Their seeds are at the seed merchant.')); body.appendChild(grid); }
    }, 'sugarworks');
    this.openPanel.watch = () => JSON.stringify([S.heldOf(o), o.made, s.inventory.slots.map(it => it && it.kind + it.qty)]);
  }
  // the taste of a pot against the kind it is aiming at, and what lifts or clashes: the stove's, and (Build 793) the jam kettle's
  tasteBars(box, soup) {
    const shown = soup ? S.SOUP_TASTES : S.JAM_TASTES, STY = soup ? S.SOUP_STYLES : S.JAM_STYLES, mEls = {}, head = el('div', 'pc-sec', `${soup ? 'Soup' : 'Jam'}: the taste it wants`), meters = el('div', 'kt-meters'), pairs = el('div', 'kt-pairs'), top = k => k === 'sweet' ? 1.3 : k === 'savoury' ? 1.4 : 1;   // Build 245: sugar can take sweet past 1; Build 265 savoury is earthy and green together
    for (const [k, w] of shown) { const m = mEls[k] = el('div', 'kt-m', `<span>${w}</span><div class="kt-mbar"><i class="band"></i><b></b></div><em></em>`); meters.appendChild(m); } box.append(head, meters, pairs);
    return J => { const St = STY[J.style]; if (!St) return; head.textContent = `${soup ? 'Soup' : 'Jam'}: it is aiming at a ${St.word}`;
      for (const [k] of shown) { const m = mEls[k], v = soup && k === 'savoury' ? J.savoury : J.taste[k], ok = J.per?.[k] >= 0.8, a = Math.max(0, St.ideal[k] - St.tol[k] * 0.6), b = Math.min(top(k), St.ideal[k] + St.tol[k] * 0.6), band = m.querySelector('.band'); band.style.left = a / top(k) * 100 + '%'; band.style.width = (b - a) / top(k) * 100 + '%';
        m.style.display = S.NOTE_KEYS.has(k) && !(v >= 0.02) && !(St.ideal[k] >= 0.02) ? 'none' : '';   /* Build 271: the new notes show when there is some, or the dish wants some (Build 272: all four) */ m.querySelector('b').style.left = `calc(${Math.min(100, v / top(k) * 100)}% - 2px)`; m.querySelector('em').textContent = ok ? 'on' : v < St.ideal[k] ? 'low' : 'high'; m.className = 'kt-m ' + (ok ? 'ok' : 'off'); }
      pairs.innerHTML = J.pairs.map(p => `<span class="chip ${p.good > 0 ? 'good' : 'bad'}">${esc(p.word)}</span>`).join(''); };
  }
  // Build 254: a kitchen machine: what it is set to, what it would make of what is in it, what it is waiting for
  openFactory(x, y) {
    const s = this.state, g = this.game, o = s.world.tiles[y * s.world.w + x].obj; if (!S.FACTORY.includes(o?.kind)) return; const KC = CONFIG.kitchen, kettle = o.kind === 'kettle' || o.kind === 'stockpot', nm = itemName(o, s.species);
    this.show(nm, body => {
      const done = (r, snd = 'switch') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
      const ban = el('div', 'kt-ban'), need = el('div', 'fx-need'); body.append(ban, need);
      const top = el('div', 'kt-top'), art = this.stationArt(() => bakeryLook(S, s, o, Math.floor(Date.now() / 250) % 4), 6), r = el('div', 'grow'), side = el('div', 'fx-side'); side.appendChild(art); top.append(side, r); body.appendChild(top);
      const live = [];
      const row = (word, key, step, say) => { const [, lo, hi] = S.SETTINGS[o.kind][key], d = el('div', 'fx-set'); d.innerHTML = `<span>${word}</span>`; const mi = el('button', 'small', '−'), inp = document.createElement('input'), pl = el('button', 'small', '+'), v = el('b', null, say(S.factorySet(o)[key])); inp.type = 'range'; inp.min = lo; inp.max = hi; inp.step = step; inp.value = S.factorySet(o)[key]; const set = n => { S.setFactory(s, x, y, key, n); inp.value = S.factorySet(o)[key]; v.textContent = say(S.factorySet(o)[key]); g.save(); paint(); }; inp.oninput = () => set(+inp.value); mi.onclick = () => set(S.factorySet(o)[key] - step); pl.onclick = () => set(S.factorySet(o)[key] + step); d.append(mi, inp, pl, v); r.appendChild(d); };
      const heatWord = extra => v => `${KC.heats[v].name.toLowerCase()}, ${(o.kind === 'tunnel' ? KC.oven.heats : KC.heats)[v].power + extra} power`, banner = (g0, name, tail) => `${g0 == null ? '' : `<span class="kt-g g${g0}">${S.GRADES[g0].word}</span> `}<b>${esc(name)}</b><span>${tail}</span>`, lastMade = empty => o.last?.grade != null ? `<b>Last made</b> <span class="kt-g g${o.last.grade}">${S.GRADES[o.last.grade].word}</span> ${esc(o.last.name)}<span>${o.last.jars} · <b>${formatMoney(o.last.each)}</b> each</span>` : empty;
      if (!['packer', 'vat', 'chopper'].includes(o.kind)) { r.appendChild(el('div', 'pc-sec', 'Set it to')); { const lr = this.likeRow(r, o, x, y); if (lr) live.push(lr); } }
      // how many crops a batch: off any belt, or so many by each (Build 257)
      const cropRows = (word, key, step) => { const sides = S.beltsIn(s, x, y), split = S.sideSum(o) > 0, crop0 = sides.filter(j => kettle || !S.bringsFlour(s, x, y, j)); if (!split) row(word, key, step, v => v ? `${v} a batch` : 'none'); else for (const j of [0, 1, 2, 3]) if (crop0.includes(j) || S.factorySet(o)['s' + j]) row(`${['North', 'East', 'South', 'West'][j]} belt`, 's' + j, 1, v => v ? `${v} crops` : kettle ? 'none' : 'no crops');
        const crop = crop0; if (crop.length > 1 || split) { const b = el('button', 'small', split ? 'Take crops off any belt' : 'Set an amount for each belt'); b.onclick = () => { for (const j of [0, 1, 2, 3]) S.setFactory(s, x, y, 's' + j, split ? 0 : crop.includes(j) ? Math.max(1, Math.floor((S.factorySet(o)[key] || crop.length) / crop.length)) : 0); done({ ok: true }); }; r.appendChild(b); if (split) { const t = el('span', 'muted fx-tot'); live.push(() => { t.textContent = ` ${S.cropsWanted(o)} crops a batch, ${S.SETTINGS[o.kind].s0[2]} at most`; }); r.appendChild(t); } } };
      const trays = (full, bar) => { const box = el('div', 'fx-trays'); r.appendChild(box); live.push(() => { box.innerHTML = (o.trays || []).map(bar).join('') || ''; const n = (o.trays || []).length; box.insertAdjacentHTML('afterbegin', `<div class="pc-sec">Trays in it · ${n} / ${full}</div>`); }); };
      if (o.kind === 'stockpot') {   // Build 263
        cropRows('Crops', 'batch', 2); row('Water', 'water', 10, v => `${(v / 100).toFixed(1)} cups a crop`); row('Salt', 'salt', 1, v => v ? `${v} spoons` : 'none'); row('Croutons', 'croutons', 1, v => v ? `${v} stale slices` : 'none'); row('Heat', 'heat', 1, heatWord(KC.stockpot.extra)); row('Simmer', 'mins', 5, v => v >= 60 ? `${Math.floor(v / 60)} h ${v % 60 ? `${v % 60} min` : ''}` : `${v} min`); row('Blend', 'blend', 1, v => v ? 'smooth, at the end' : 'no: chunks stay');
        const bar = el('div', 'kt-done bake'); bar.innerHTML = '<b></b>'; r.appendChild(bar); const say = el('div', 'kt-note'); r.appendChild(say);
        live.push(() => { const J = S.stockpotJudge(s, o), k2 = S.factorySet(o); bar.querySelector('b').style.width = Math.min(100, (o.allMins || 0) / k2.mins * 100) + '%'; say.textContent = J.n ? `As it is set: ${S.richWord(J.rich)}, the pieces ${J.texture >= 0.95 ? 'just right' : J.texture >= 0.75 ? 'a little off' : 'raw or mush'}. ${J.note}` : 'Feed it some crops and it says what they would make. Chop them on the way in, as finely as you like.'; ban.innerHTML = J.n ? banner(J.grade, J.name, `${J.jars} tubs · <b>${formatMoney(J.each)}</b> each`) : lastMade('<b>An empty soup kettle</b><span>What comes in is what it makes</span>'); });
      } else if (kettle) {
        cropRows('Crops', 'batch', 2); row('Sugar', 'sugar', 1, v => v ? `${v} spoons, ${v * CONFIG.kitchen.sugar.grams} g` : 'none'); row('Heat', 'heat', 1, heatWord(KC.kettle.extra)); row('Stop at', 'until', 1, v => `${v}% cooked`);
        const bar = el('div', 'kt-done bake'); bar.innerHTML = `<i class="hot" style="left:${KC.window[1]}%;width:${100 - KC.window[1]}%"></i><i class="best"></i><b></b>`; r.appendChild(bar); const now = el('div', 'fx-now'); r.appendChild(now);
        // Build 793: the stove's taste bars, and everything judged on the next batch: what is cooking has its crops and sugar in already, so moving those changed nothing you could see
        const tb = el('div', 'fx-taste'); body.appendChild(tb); const tastes = this.tasteBars(tb, false), say = el('div', 'kt-note'); tb.appendChild(say);
        live.push(() => { const J = S.kettleNext(s, x, y), k2 = S.factorySet(o), C = o.done > 0 ? S.kettleJudge(s, o) : null; bar.querySelector('b').style.width = (o.done || 0) + '%'; bar.querySelector('.best').style.left = k2.until + '%'; tb.style.display = J.n ? '' : 'none'; if (J.n) tastes(J);
          now.innerHTML = C ? `<b>Cooking now</b> <span class="kt-g g${C.grade}">${S.GRADES[C.grade].word}</span> ${C.jars} jars, ${formatMoney(C.each)} each. Its crops and sugar are in: a change to those is for the next batch.` : J.n ? '' : 'Feed it some crops and it shows how they would taste.';
          say.textContent = `${S.setWord(J.set)[0].toUpperCase()}${S.setWord(J.set).slice(1)}. ${J.note}`; ban.innerHTML = J.n ? banner(J.grade, J.name, `${C ? 'next: ' : ''}${J.jars} jars · <b>${formatMoney(J.each)}</b> each`) : lastMade('<b>An empty kettle</b><span>What comes in is what it makes</span>'); });
      } else if (o.kind === 'piefill') {   // Build 296: the pie filler
        cropRows('Filling a tray', 'batch', 1); row('Sugar', 'sugar', 1, v => v ? `${v} spoons` : 'none'); row('Rest the pastry', 'rest', 1, v => v ? `${v} h, cool` : 'no rest');   // Build 301
        const lids = el('div', 'kt-heat'); S.LID_ORDER.forEach((k, i) => { const b = el('button', S.factorySet(o).lid === i ? 'primary small' : 'small', S.LIDS[k].name); b.title = S.LIDS[k].says; b.onclick = () => done(S.setFactory(s, x, y, 'lid', i)); lids.appendChild(b); }); r.appendChild(el('div', 'pc-sec', 'Lid')); r.appendChild(lids);
        const say = el('div', 'kt-note'); r.appendChild(say); trays(KC.piefill.holds, t => `<div class="fx-tray"><span>${esc(t.name)}</span><em>${S.piesOf(t.dough)} pies</em></div>`);
        live.push(() => { const k2 = S.factorySet(o), pie = { fill: o.pot || [], jam: o.jam || [], sugar: k2.sugar, sugs: o.boxSugs, lid: S.LID_ORDER[k2.lid] }, F = S.fillingOf(s, pie), t = o.trays?.[0], J = t && F.units ? S.judgePie(s, { ...t.dough, pie }) : null;
          say.textContent = J ? `As it is set, baked well: ${J.note}` : F.units ? `A ${S.wetWord(F.wet)} filling. ${S.LIDS[pie.lid].says}.` : 'A mixer set to Pastry sends it trays. Belt it the filling, and send what it makes on to a belt oven.';
          ban.innerHTML = J ? banner(J.grade, J.name, `${J.pies} pies · <b>${formatMoney(J.each)}</b> each if baked well`) : o.last ? banner(o.last.grade, o.last.name, `last tray: ${o.last.jars} pies`) : '<b>A pie filler</b><span>Pastry and filling in, pies on their way to the oven</span>'; });
      } else if (o.kind === 'mixer') {
        const sh = el('div', 'kt-heat'); for (const k of Object.keys(S.BREADS)) { const b = el('button', S.mixerShape(o) === k ? 'primary small' : 'small', S.BREADS[k].name); b.onclick = () => done(S.setMixerShape(s, x, y, k)); sh.appendChild(b); } r.appendChild(sh);
        cropRows('Crops in', 'extra', 1); row('Wetness', 'wet', 5, v => v < 90 ? 'drier' : v > 110 ? 'wetter' : v === 100 ? 'just right' : 'about right'); row('Salt', 'salt', 1, v => `${v} spoons`); row('Yeast', 'yeast', 1, v => v ? `${v} spoons` : 'none'); row('Sugar', 'sugar', 1, v => v ? `${v} spoons` : 'none');
        const say = el('div', 'kt-note'); r.appendChild(say);
        live.push(() => { const d = S.mixerPreview(s, o), J = S.judgeBread(s, d); say.textContent = J.n ? `As it is set, risen and baked well: ${J.note} The water follows the flour: ${d.water.toFixed(1)} cups.` : `${KC.mixer.flour} flour a batch. The water follows the flour by itself. Feed flour and crops by belts of their own, so one can't jam the other.`; ban.innerHTML = J.n ? banner(J.grade, J.name, `${J.bags} ${J.bags === 1 ? 'bag' : 'bags'} · <b>${formatMoney(J.each)}</b> each if baked well`) : '<b>An empty mixer</b><span>What comes in is what it makes</span>'; });
      } else if (o.kind === 'proofer') {
        row('Rise to', 'until', 1, v => `${v}%${v < 60 ? ', little' : v < 75 ? ', well risen' : ', doubled'}`); row('Then rest', 'rest', 1, v => v ? `${v} h in the cool` : 'no rest'); r.appendChild(el('div', 'muted', 'Loaves like about 75 to 110, rolls 60 to 105, flatbread little or none. Less yeast rises slower and tastes better. A rest in the cool afterwards (Build 301), a night or so, is nearly as good as a night in a fridge.'));
        trays(KC.proofer.holds, t => `<div class="fx-tray"><span>${esc(t.name)}</span><div class="kt-done rise${S.trayDone(o, t) ? ' set' : ''}"><i class="best" style="left:${S.factorySet(o).until / 1.1}%"></i><b style="width:${Math.min(100, (t.dough.proof || 0) / 1.1)}%"></b></div><em>${t.dough.yeast ? Math.floor(t.dough.proof || 0) + '%' : 'no yeast'}</em></div>`);
        live.push(() => { const n = (o.trays || []).length; ban.innerHTML = n ? `<b>${esc(o.trays[0].name)}</b><span>${n} ${n === 1 ? 'tray' : 'trays'} rising</span>` : '<b>An empty proofer</b><span>Trays of dough off the mixer</span>'; });
      } else if (o.kind === 'tunnel') {
        row('Heat', 'heat', 1, heatWord(KC.tunnel.extra)); row('Bake to', 'until', 1, v => `${v}%, ${S.bakeWord(v)}`); const say = el('div', 'kt-note'); r.appendChild(say);
        { const ew = el('div', 'muted'); r.appendChild(ew); live.push(() => { const n = S.eggsHeld(o); ew.textContent = n ? `Egg wash: ${n} ${n === 1 ? 'egg' : 'eggs'}, one a tray as it goes in.` : `Egg wash: belt eggs in (up to ${KC.tunnel.eggs}) and it glazes each tray as it goes in.`; }); } const W = KC.oven.window;   // Build 395: the egg box
        trays(KC.tunnel.holds, t => `<div class="fx-tray"><span>${esc(t.name)}</span><div class="kt-done bake"><i class="win" style="left:${W[0]}%;width:${W[1] - W[0]}%"></i><i class="hot" style="left:${W[1]}%;width:${100 - W[1]}%"></i><i class="best" style="left:${S.factorySet(o).until}%"></i><b style="width:${t.dough.baked || 0}%"></b></div><em>${Math.floor(t.dough.baked || 0)}%</em></div>`);
        live.push(() => { const t = o.trays?.[0], J = t && S.tunnelJudge(s, o, t); say.textContent = J ? `As it is set: ${J.note}` : 'Loaves and rolls like a medium oven; flatbread a hot one. Golden is 62 to 82%.'; ban.innerHTML = J ? banner(J.grade, J.name, `${J.bags} ${J.bags === 1 ? 'bag' : 'bags'} · <b>${formatMoney(J.each)}</b> each`) : lastMade('<b>An empty oven</b><span>Trays of dough off the proofer</span>'); });
      } else if (o.kind === 'chopper') {
        row('Cut', 'size', 1, v => ['', 'in chunks', 'diced', 'fine'][v]); const rate = el('div', 'muted'); r.appendChild(rate); live.push(() => { rate.textContent = `Chops ${Math.round(S.chopperRate(o))} crops an hour: the finer, the slower. Chopped, they cook down faster and make a dearer dish; in a soup, chunks stay hearty and fine melts in. They go off in a day or two: belt them straight on.`; });
        live.push(() => { const n = (o.box || []).reduce((a, p) => a + p.qty, 0); ban.innerHTML = n ? `<b>${esc(s.species[o.box[0].species]?.name || '')}</b><span>${n} to chop</span>` : '<b>Nothing to chop</b><span>Belt it crops</span>'; });
      } else if (o.kind === 'vat') {
        r.appendChild(el('div', 'muted', `Grows day and night on sugar (${KC.vat.perSugar} spoons a sugar) and piped water. It keeps ${KC.vat.keep} spoons to grow from and gives everything over that: lay a belt leading away to a chest on the power line, and the mixers take it from there.`)); const bar = el('div', 'kt-done yeast'); bar.innerHTML = `<i class="best" style="left:${KC.vat.keep / KC.vat.cap * 100}%"></i><b></b>`; r.appendChild(bar); const say = el('div', 'kt-state'); r.appendChild(say);
        live.push(() => { const v = o.yeast || 0; bar.querySelector('b').style.width = v / KC.vat.cap * 100 + '%'; say.textContent = `${v.toFixed(1)} spoons growing, ${o.sugarBox || 0} sugar waiting${v && !o.need ? `, about ${(Math.min(v, KC.vat.cap) * KC.vat.grow).toFixed(1)} more an hour` : ''}`; ban.innerHTML = v ? `<b>Live yeast</b><span>${v.toFixed(1)} spoons</span>` : '<b>An empty vat</b><span>Start it with a few spoons from a crock</span>'; });
      } else {
        r.appendChild(el('div', 'muted', `Packs ${KC.packer.perHour} an hour under your label: jam in jars, bread in bags, soup in tubs, butter in paper. They come out of the field chests on its power line, or off a belt.`));
        const sup = el('div', 'fx-sup'); r.appendChild(sup);
        live.push(() => { const n = (o.box || []).reduce((a, p) => a + p.qty, 0), f = o.box?.[0]?.g; ban.innerHTML = f ? banner(f.grade, f.kind === 'butter' ? S.butterName(s, f) : f.name, `${n} to pack`) : '<b>Nothing to pack</b><span>Belt it jam, bread or butter</span>'; sup.innerHTML = `<span class="${o.jars ? '' : 'none'}"><b>${o.jars || 0}</b> jars</span><span class="${o.bags ? '' : 'none'}"><b>${o.bags || 0}</b> bags</span><span class="${o.tubs ? '' : 'none'}"><b>${o.tubs || 0}</b> tubs</span>${o.papers || o.box?.some(b => b.g?.kind === 'butter') ? `<span class="${o.papers ? '' : 'none'}"><b>${o.papers || 0}</b> butter paper</span>` : ''}`; });
      }
      const inside = el('div', 'fx-io'); body.appendChild(inside); const col = (t, list, empty, go) => { const c = el('div'); c.appendChild(el('div', 'pc-sec', t)); const sl = el('div', 'pslots'); if (!list.length) sl.appendChild(this.pslot(null, s.species, { hint: empty })); for (const it of list) { const p = this.pslot(it, s.species, { hover: true, cls: go ? 'ready' : '' }); if (go) p.onclick = go; sl.appendChild(p); } c.appendChild(sl); inside.appendChild(c); };
      const ins = [...(o.pot || []).map(p => S.ingItem(s, p)), ...(o.flour || []).map(p => S.flourItem(s, p)), ...(o.extra || []).map(p => S.ingItem(s, p)), ...(o.box || []).map(p => p.g ? { ...p.g, qty: p.qty } : S.ingItem(s, p)), ...[...(o.kind === 'stockpot' ? [] : [['salt', 'salt']]), ['sugarBox', 'sugar'], ['jars', 'jar'], ['bags', 'breadbag'], ['tubs', 'tub'], ['pieboxes', 'piebox'], ['papers', 'bpaper'], ['saltBox', 'salt'], ...(o.kind === 'mixer' ? [['yeast', 'yeast']] : [])].filter(([k]) => o[k] > 0).flatMap(([k, kind]) => kind === 'sugar' ? S.sugarItems(s, o.boxSugs, o[k]) : [{ kind, qty: o[k] }])];
      if (!o.trays || o.kind === 'piefill') col('In it', [...ins, ...(o.jam || []).map(j => ({ ...j }))], 'empty'); col(o.out?.length ? 'Going out · click to take' : 'Going out', (o.out || []).map(p => ({ ...p.g, qty: p.qty })), 'empty', () => done(S.takeOut(s, x, y), 'scoop'));
      const acts = el('div', 'kt-acts row'), sw = el('button', 'small', o.off ? 'Switch on' : 'Switch off'); sw.onclick = () => done(S.toggleMachine(s, x, y)); side.appendChild(sw); if ((ins.length || o.trays?.length) && !(o.done > 0) && !(o.kind === 'mixer' && o.prog > 0) && !(o.kind === 'stockpot' && S.potStarted(o))) { const b = el('button', 'small', 'Take it all back'); b.onclick = () => done(S.emptyFactory(s, x, y), 'scoop'); acts.appendChild(b); body.appendChild(acts); }
      this.pocketGrid(body, 'Your pockets · click to put the stack in', it => S.factoryWants(o, it), i => done(S.loadFactory(s, x, y, i), 'rackPlace'), 'Nothing for it in your pockets. A belt that ends at it feeds it.');
      const paint = () => { if (!ban.isConnected) { clearInterval(this.stoveTimer); return; } art.paint(); for (const f of live) f(); const N = o.off ? { k: 'stop', msg: 'Switched off' } : o.need; need.className = 'fx-need ' + (N ? N.k : 'ok'); need.textContent = N ? N.msg + '.' : { kettle: `Cooking: ${Math.floor(o.done || 0)}%.`, packer: 'Packing.', mixer: `Mixing and kneading: ${Math.floor((o.prog || 0) / KC.mixer.minutes * 100)}%.`, proofer: 'Rising.', tunnel: 'Baking.', vat: 'Growing.', chopper: 'Chopping.', stockpot: `Simmering: ${Math.floor(o.allMins || 0)} of ${S.factorySet(o).mins} min${o.water != null ? `, ${Math.round(o.water)} cups` : ''}.` }[o.kind]; };
      paint(); this.stoveTimer = setInterval(paint, 150); this.onClosePanel = () => { clearInterval(this.stoveTimer); this.stoveTimer = null; };
    }, 'factory');
    this.openPanel.watch = () => JSON.stringify([o.off, (o.pot || []).map(p => p.qty), o.sugarBox, (o.box || []).map(p => p.qty), (o.flour || []).map(p => p.qty), (o.extra || []).map(p => p.qty), (o.trays || []).length, o.salt, o.kind === 'mixer' && o.yeast, o.shape, o.prog > 0, (o.jars || 0) > 0, (o.bags || 0) > 0, (o.out || []).map(p => p.qty), o.done > 0, S.potStarted(o), o.saltBox, o.crumbs, o.tubs, s.inventory.slots.map(it => it && it.kind + it.qty)]);
  }
  // Build 260: what has stopped, and why; click one and an arrow shows the way
  openProblems() {
    const s = this.state, g = this.game;
    this.show('What needs you', body => {
      const list = S.problems(s), part = (title, k) => { const L = list.filter(p => p.k === k); if (!L.length) return; body.appendChild(el('div', 'pc-sec', `${title} · ${L.reduce((a, p) => a + p.n, 0)}`)); for (const p of L) { const r = el('div', 'prob ' + k); r.append(itemIcon(p.icon, s.species, 36), el('div', 'grow', `<b>${p.n > 1 ? `${p.n} × ` : ''}${esc(p.name)}</b><br><span>${esc(p.msg)}</span>`)); const far = Math.round(Math.hypot(p.x + 0.5 - s.player.x, p.y + 0.5 - s.player.y)); const b = el('button', 'small', far < 3 ? 'Right here' : `Show me · ${far} steps`); r.appendChild(b); r.onclick = () => { if (g.guest) g.guest.link.send({ t: 'point', x: p.x, y: p.y }); else g.pointTo = { x: p.x, y: p.y, until: performance.now() + 60000 }; this.closePanel(); };   /* Build 471: a friend's Show me points on their screen, not the host's */ body.appendChild(r); } };
      part('Stopped', 'stop'); part('Soon', 'soon'); if (!list.length) body.appendChild(el('div', 'prob-none', 'Everything is running.'));
    }, 'problems');
    this.openPanel.watch = () => JSON.stringify(S.problems(s).map(p => [p.key, p.n]));
  }
  // Build 374: the freight bay: your vehicle, its load, the drive to the station, its catalogue
  openFreight() {
    const s = this.state, g = this.game, F = S.freightVehicle(s); if (!F) return;
    this.show('Freight bay', body => {
      const tier = S.truckTier(s, 3), n = (F.bed || []).length;
      body.appendChild(el('div', 'pc-row', `<span>${esc(tier.name)}</span><span>${n} / ${tier.slots} crates</span>`));
      if (F.impound) { body.appendChild(el('div', 'pc-note', `In the police yard: ${esc(F.impound.why.toLowerCase())}. Bail ${formatMoney(F.impound.bail)} brings it back with its load.`)); const r0 = el('div', 'coop-row'), p0 = el('button', 'primary', `Pay bail ${formatMoney(F.impound.bail)}`); p0.disabled = s.money < F.impound.bail; p0.onclick = () => { const r = S.payBail(s); this.toastRes(r); if (r.ok) { g.save(); this.openFreight(); } }; r0.appendChild(p0); body.appendChild(r0); return; }   // Build 375
      body.appendChild(el('div', 'pc-note', F.at === 'haul' ? `It is with the haulier, taking its load to the station yard: back by ${ST.hourWords(CONFIG.freight.train.depart)}.` : F.at ? 'It is out on the road.' : 'Load it with crates (by hand, the forklift or a crate pusher), get in and drive it to the railway station. Mind the road: over the limit, on the wrong side, through a red light or past the stop sign without stopping, and the police take you in.'));
      { const Fr = ST.ensureFreight(s), TC = CONFIG.freight.train, d = ST.nextTrains(s, 1)[0]; body.appendChild(el('div', 'pc-row', `<span>Next goods train</span><span>${d === S.dayOf(s) ? 'today' : `day ${d}`}, ${ST.hourWords(TC.arrive)} to ${ST.hourWords(TC.depart)}</span>`)); if (Fr.yard.length) body.appendChild(el('div', 'pc-row', `<span>Waiting in the station yard</span><span>${Fr.yard.length} crates</span>`)); if (Fr.wagons.length) body.appendChild(el('div', 'pc-row', `<span>On the train</span><span>${Fr.wagons.length} crates</span>`)); }   // Build 376
      { const Fr = ST.ensureFreight(s); if (Fr.haul) { const r0 = el('div', 'pc-row'), b0 = el('button', Fr.noHaul ? null : 'primary', Fr.noHaul ? 'Haulier: off' : 'Haulier: on'); b0.onclick = () => { Fr.noHaul = !Fr.noHaul; g.save(); this.openFreight(); }; r0.appendChild(el('span', null, Fr.noHaul ? 'You drive every load yourself. Switch the haulier on and, on days with no train, it takes the load to the station yard.' : `On days with no train, from ${ST.hourWords(CONFIG.freight.train.arrive)}, the haulier takes its load to the station yard. On train days you go: the yard onto the train, the waybill.`)); r0.appendChild(b0); body.appendChild(r0); } }   // Build 388
      if (g.coop?.together && !F.at) body.appendChild(el('div', 'pc-note', 'Friends standing by the vehicle when it sets off ride along: to the station to help load and file, and to the police station if it comes to that.'));   // Build 381
      const r = el('div', 'coop-row'), b1 = el('button', 'primary', 'Drive to the station'); b1.onclick = () => g.startDrive(); r.appendChild(b1);
      const b2 = el('button', null, 'Freight catalogue'); b2.style.marginLeft = '6px'; b2.onclick = () => this.openCatalogue('freight'); r.appendChild(b2); body.appendChild(r);
    }, 'freightbay');
  }
  // Build 376: the station office: the timetable, the price rule, what is on the train and in the yard, the last train
  // Build 676: the goods waybill as a panel (it was drawn on the canvas, Build 377): the crates as cards to tick, a box to sign in,
  // the goods line to type, the FILED stamp. The state P lives in game.station.paper and the game's loop steps it; this is the view
  openWaybill(P) {
    const s = this.state, g = this.game, F = ST.ensureFreight(s), TS = ST.trainSize(s), step = ['count', 'sign', 'type', 'stamp'].indexOf(P.step), counted = P.crates.filter(c => c.ticked).length;
    if (this.openPanel?.key === 'waybill') this.onClosePanel = null;   // a re-render is not a closing: the sheet stays in hand
    this.show(`Goods waybill No. ${P.no}`, body => {
      body.appendChild(el('div', 'pc-note', `Farm to city · day ${P.day} · ${esc(TS.name)} train. The train takes only crates on a filed waybill: count them, sign, type the goods line, and the office stamps it.`));
      const head = (k, text, on, done) => { const h = el('div', 'pc-sec wb-head' + (done ? ' done' : on ? ' on' : '')); h.innerHTML = `<span>${k}. ${text}</span><span>${done ? 'done' : on ? 'now' : ''}</span>`; body.appendChild(h); };
      head(1, 'Count the crates: click each one', step === 0, step > 0);
      const grid = el('div', 'wb-crates');
      P.crates.forEach((c, i) => { const card = el('div', 'wb-crate' + (c.ticked ? ' ticked' : '')), cv = el('canvas'); cv.width = 48; cv.height = 48; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(crateSprite(0, true, 0), 4, 10, 40, 32);
        const sp = c.sp && s.species[c.sp], im = sp ? itemSprite({ kind: 'crop', species: c.sp, qty: 1 }, s.species) : null; if (im) x.drawImage(im, 12, 4, 24, 24); card.appendChild(cv);
        card.appendChild(el('div', 'wb-cap', sp ? esc(sp.name) : 'crate')); card.title = sp ? `A crate of ${sp.name}` : 'A crate';
        card.onclick = () => { if (P.step !== 'count' || c.ticked || P.next) return; c.ticked = true; card.classList.add('ticked'); g.sound.play('pencil'); if (P.crates.every(k => k.ticked)) P.next = performance.now() + 450; P.rev = (P.rev || 0) + 1; this.openWaybill(P); };
        grid.appendChild(card); });
      body.appendChild(grid);
      { const marks = []; for (let k = 0; k < counted; k++) marks.push(k % 5 === 4 ? '|' : '|'); body.appendChild(el('div', 'pc-row', `<span class="wb-tally">${Array.from({ length: Math.ceil(counted / 5) }, (_, gI) => marks.slice(gI * 5, gI * 5 + 5).join('')).join(' ')}</span><span>${counted} of ${P.crates.length} counted</span>`)); }
      head(2, 'Sign here', step === 1, step > 1);
      const cv = el('canvas', 'wb-sign' + (step === 1 ? ' on' : '')); cv.width = 320; cv.height = 80; body.appendChild(cv);
      const ink = () => { const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.fillStyle = '#7a6a58'; x.fillRect(12, 60, 296, 2); x.font = '10px "Press Start 2P", monospace'; x.fillText('X', 14, 54); x.strokeStyle = '#1e2a6b'; x.lineWidth = 3; x.lineCap = 'round'; x.lineJoin = 'round'; for (const st of P.ink) { x.beginPath(); st.forEach(([a, b], k) => { const X = a * cv.width, Y = b * cv.height; if (k) x.lineTo(X, Y); else x.moveTo(X, Y); }); x.stroke(); } }; ink();
      const at = e => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
      cv.onpointerdown = e => { if (P.step !== 'sign' || P.next) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); P.down = true; P.ink.push([at(e)]); ink(); };
      cv.onpointermove = e => { if (!P.down || P.step !== 'sign' || P.next) return; const st = P.ink[P.ink.length - 1], pt = at(e), last = st[st.length - 1]; if (last) { const d = Math.hypot((pt[0] - last[0]) * cv.width, (pt[1] - last[1]) * cv.height); if (d < 2) return; P.inkLen += d; if (Math.random() < 0.3) g.sound.play('pencil'); } st.push(pt); ink(); };
      cv.onpointerup = cv.onpointercancel = () => { if (!P.down) return; P.down = false; if (P.step === 'sign' && !P.next) { const xs = P.ink.flat().map(p => p[0]); if (P.inkLen > 140 && xs.length && Math.max(...xs) - Math.min(...xs) > 0.3) P.next = performance.now() + 500; } };
      if (step === 1) body.appendChild(el('div', 'pc-note', 'Hold the mouse and write your name in the box: it wants a real scrawl, not a dot.'));
      head(3, 'Type the goods', step === 2, step > 2);
      const line = el('div', 'wb-line' + (step === 2 ? ' on' : '') + (P.bad && performance.now() - P.bad < 260 ? ' bad' : '')); line.innerHTML = `<span class="done">${esc(P.target.slice(0, P.typed))}</span><span class="cursor">${step === 2 ? '_' : ''}</span><span class="todo">${esc(P.target.slice(P.typed + (step === 2 ? 0 : 0)))}</span>`; body.appendChild(line);
      if (step === 2) body.appendChild(el('div', 'pc-note', 'Type the line on the form, letter by letter. A wrong key flashes red.'));
      if (P.step === 'stamp') body.appendChild(el('div', 'wb-stamp', 'FILED'));
    }, 'waybill');
    this.onClosePanel = () => { if (g.station?.paper === P) { g.station.paper = null; } };
    P.shown = P.rev || 0;
  }
  openStationOffice() {   // Build 675: the paperwork first, the day's train as bars, the timetable, the takings, the way home (Cillian: clearer, the planned paperwork up front)
    const s = this.state, g = this.game, TC = CONFIG.freight.train, TS = ST.trainSize(s), F = ST.ensureFreight(s), q = ST.trainQuote(s), hours = `${ST.hourWords(TC.arrive)} to ${ST.hourWords(TC.depart)}`, tin = ST.trainIn(s), unfiled = tin ? ST.unfiled(s) : 0, slots = ST.trainSlots(s), yardMax = ST.yardMax(s);
    const bar = (parent, n, max, col) => { const b = el('div', 'pc-bar'); const f = el('div'); f.style.width = `${max ? Math.round(100 * Math.min(1, n / max)) : 0}%`; f.style.background = col; b.appendChild(f); parent.appendChild(b); };
    this.show('Station office', body => {
      body.appendChild(el('div', 'pc-sec', tin ? `${TS.name} train in until ${ST.hourWords(TC.depart)}` : `No train today · the next is day ${ST.nextTrains(s, 1)[0]}, ${hours}`));
      this.uiStats(body, [[`${F.wagons.length} / ${slots}`, 'on the train'], [`${F.yard.length} / ${yardMax}`, 'in the yard'], [tin && F.wagons.length ? `${F.filed} / ${F.wagons.length}` : '-', 'on a waybill', unfiled ? 'warn' : '']]);
      body.appendChild(el('div', 'pc-row', `<span>The train's load</span><span>${F.wagons.length} of ${slots} crates</span>`)); bar(body, F.wagons.length, slots, '#5fa14a');
      body.appendChild(el('div', 'pc-row', `<span>The yard</span><span>${F.yard.length} of ${yardMax} crates</span>`)); bar(body, F.yard.length, yardMax, '#c9a46b');
      // the paperwork: a train takes only crates on a filed waybill (Build 377); the clipboard is the work
      body.appendChild(el('div', 'pc-sec', 'Paperwork'));
      if (unfiled) { const r = el('div', 'coop-row'), b = el('button', 'primary', `File the waybill: ${unfiled} crate${unfiled === 1 ? '' : 's'}`); b.onclick = () => { this.closePanel(); g.openWaybill(); }; r.appendChild(b); body.appendChild(r); body.appendChild(el('div', 'pc-note', `Count the crates, sign, type the goods line; the office stamps it. Crates without a waybill at ${ST.hourWords(TC.depart)} are left in the yard for the next train.`)); }
      else body.appendChild(el('div', 'pc-note', tin ? (F.wagons.length ? `Every crate on the train is on a filed waybill (No. ${F.trains + 1}).` : 'Nothing on the train yet: move crates from your vehicle or the yard, then file the waybill here.') : 'The waybill is filed here while a train stands at the platform.'));
      if (F.wagons.length) { body.appendChild(el('div', 'pc-sec', 'What it pays'));
        for (const l of q.lines || []) body.appendChild(el('div', 'pc-row', `<span>${esc(l.name)} × ${l.qty}${l.cut ? ` (${l.cut} at ${Math.round(TC.demand.steps[0] * 100)}%)` : ''}</span><span>${formatMoney(l.total)}</span>`));
        if (q.chill) body.appendChild(el('div', 'pc-row', `<span>Refrigerated wagon</span><span>+${formatMoney(q.chill)}</span>`));   // Build 378
        body.appendChild(el('div', 'pc-row', `<span>Less the ${formatMoney(q.fee)} fee</span><span><b>${ST.netWords(q.net)}</b></span>`)); }
      body.appendChild(el('div', 'pc-sec', 'Timetable'));
      for (const d of ST.nextTrains(s, 4)) body.appendChild(el('div', 'pc-row' + (d === S.dayOf(s) ? ' good' : ''), `<span>Day ${d}${d === S.dayOf(s) ? ' · today' : ''}</span><span>${hours}</span>`));
      if (F.last) body.appendChild(el('div', 'pc-note', `The last train, day ${F.last.day}: ${esc(ST.lastTrainWords(F.last))}`));
      const r2 = el('div', 'coop-row'); if (!g.coop?.visiting) { const b = el('button', null, 'Station catalogue'); b.onclick = () => this.openCatalogue('freight'); r2.appendChild(b); }   // Build 381: a friend orders at the freight bay   // Build 378: longer trains, more departures, the wagon, the crane, the haulier
      const h = el('button', null, 'Drive home'); h.onclick = () => { this.closePanel(); g.stationAct('home'); }; r2.appendChild(h); body.appendChild(r2);
      this.help(`A goods train ${ST.trainEvery(s) === 1 ? 'every day' : `every ${ST.trainEvery(s)} days`}, ${hours}. ${TS.name}: ${TS.wagons} wagons, ${slots} crates, a ${formatMoney(TS.fee)} fee for each train that carries anything. The first ${TC.demand.full} of each crop pay full price, every one after ${Math.round(TC.demand.steps[0] * 100)}%, never lower.${F.reefer ? ` Refrigerated wagon: fresh crops pay ${Math.round(TC.reefer.bonus * 100)}% more.` : ''}${F.haul ? ' On days with no train the haulier brings the freight bay\'s load to the yard.' : ''}${F.crane ? ' The crane loads the yard onto the train: click it.' : ''} Move crates by clicking your vehicle's bed or the yard; the cab drives home.`);
    }, 'office');
  }
  // Build 375: the front desk after the hours in the cell: what you did, the bail, pay it or go home without
  // the vehicle. Closing it is going home without
  openBail() {
    const s = this.state, g = this.game, F = S.freightVehicle(s), J = g.jail; if (!J) return;
    this.show('Front desk', body => {
      body.appendChild(el('div', 'pc-note', J.rider ? `"${esc(J.by)} is in the cells: ${esc(J.why.toLowerCase())}. The vehicle and what's on it are in our yard. Bail is ${formatMoney(J.bail)}."` : `"${esc(J.why)}. Your ${esc(S.truckTier(s, 3).name.toLowerCase())} and what's on it are in our yard. Bail is ${formatMoney(J.bail)}."`));   // Build 381: a friend who rode along waits out here
      body.appendChild(el('div', 'pc-row', `<span>Bail</span><span>${formatMoney(J.bail)}</span>`)); body.appendChild(el('div', 'pc-row', `<span>You have</span><span>${formatMoney(s.money)}</span>`));
      const r = el('div', 'coop-row'), pay = el('button', 'primary', `Pay ${formatMoney(J.bail)}`); pay.disabled = s.money < J.bail || (!J.together && !F?.impound);
      pay.onclick = () => { if (J.together) { g.runOut({ a: 'bail' }); return; } const x = S.payBail(s); if (!x.ok) { this.toastRes(x); return; } this.onClosePanel = null; g.leaveJail(x.msg); }; r.appendChild(pay);
      const wait = el('button', null, J.rider ? 'Take the bus home' : 'Wait the night'); wait.style.marginLeft = '6px'; wait.onclick = () => g.jailNight(); r.appendChild(wait); body.appendChild(r);   // Build 380
      body.appendChild(el('div', 'pc-note', J.rider ? `Pay and you both walk out now with the vehicle and its whole load. Or go home: ${esc(J.by)} can still be bailed out at the freight bay, or waits the night.` : `Pay and you walk out now with the vehicle and its whole load. Or spend the night in the cell: in the morning you go free with the vehicle, but the police keep crates worth the bail.${J.together ? ' The night passes when the others go to bed; any of them can pay at the freight bay meanwhile.' : ''}`));
    }, 'bail');
    this.onClosePanel = () => g.jailNight();
  }
  // Build 365: what's new since this player last played: a few short lines an update, newest first
  // Build 614: a line that starts with a small letter carries on the one before (the entries are wrapped at 80), so a wrapped sentence is one bullet, not three
  openNews(list = CHANGES.slice(0, 6), again = false) {
    this.show(again ? 'Recent updates' : 'What\'s new', body => {
      if (!again) body.appendChild(el('div', 'muted', 'Since you last played:'));
      const box = el('div', 'news-box');   // Build 383: every line, update by update, newest first, in a box that scrolls
      for (const c of list) { box.appendChild(el('div', 'pc-sec news-head', `Update ${c.build}`)); const ul = el('ul', 'news-list'); for (const line of joinNews(c.lines)) ul.appendChild(el('li', null, esc(line))); box.appendChild(ul); }
      body.appendChild(box);
      const b = el('button', 'primary', 'Back to the farm'); b.onclick = () => this.closePanel(); body.appendChild(b);
    }, 'news');
  }
  // Build 259: how a dish is made, as a picture. fresh: a dish (or its machines) has just opened
  openHowTo(dish = 'jam', mode = 'hand', fresh = null) {
    const g = this.game; let d = dish, m = mode;
    const shop = HOW_SHOP.some(([k]) => k === dish), farm = shop || HOW_FARM.some(([k]) => k === dish), LIST = shop ? HOW_SHOP : farm ? HOW_FARM : HOW_DISHES;   // Build 339: the farm's own cards, how it runs itself (Build 424: and the shop's)
    this.show(shop ? (fresh ? 'Something new at the shop' : 'How the online shop works') : farm ? (fresh ? 'Something new on the farm' : 'How the farm runs itself') : fresh ? 'Something new to make' : 'How to make it', body => {
      const tabs = el('div', 'how-tabs'); if (!fresh) { const ds = el('div'), ms = el('div'); for (const [k, w] of LIST) { const b = el('button', d === k ? 'primary' : null, w); b.onclick = () => { d = k; this.refresh(); g.sound.play('ui'); }; ds.appendChild(b); } for (const [k, w] of farm ? [] : [['hand', 'By hand'], ['machine', 'By machine']]) { const none = k === 'machine' && !howCard(d, 'machine'), b = el('button', m === k && !none ? 'primary' : null, none ? 'By machine: none' : w); if (none) { b.disabled = true; b.title = 'Made by hand only: no machines for this'; } b.onclick = () => { m = k; this.refresh(); g.sound.play('ui'); }; ms.appendChild(b); }   /* Build 738 (Cillian: it looked broken) */ tabs.append(ds, ms); body.appendChild(tabs); }
      const card = howCard(d, m) || howCard(d, m = 'hand'), c = document.createElement('canvas'); c.width = HOW_W * HOW_Z; c.height = HOW_H * HOW_Z; c.className = 'how-card'; body.appendChild(c); const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; const tip = el('div', 'how-tip'); body.appendChild(tip);
      let over = -1, last = -1; const t0 = performance.now(); c.onmousemove = e => { const r = c.getBoundingClientRect(); over = howAt(card, (e.clientX - r.left) * HOW_W / r.width, (e.clientY - r.top) * HOW_H / r.height); c.style.cursor = over >= 0 ? 'pointer' : 'default'; }; c.onmouseleave = () => { over = -1; };
      const main = card.nodes.map((n, i) => i).filter(i => !card.nodes[i].opt), title = `${fresh ? 'New: ' : ''}${LIST.find(([k]) => k === d)[1]}${farm ? (shop || ['hens', 'cows', 'solar', 'freight'].includes(d) ? '' : ' on its own') : m === 'machine' ? ' by machine' : ''}`;
      const paint = now => { if (!c.isConnected) return; const lit = over >= 0 ? over : main[Math.max(0, Math.floor((now - t0) / HOW_STEP)) % main.length]; drawHow(ctx, card, title, now, lit, fresh ? 1 : 0); if (lit !== last) { last = lit; const n = card.nodes[lit]; tip.innerHTML = `<b>${n.opt ? 'Extra' : lit + 1}</b><span>${esc(n.tip)}</span>`; } requestAnimationFrame(paint); };
      paint(performance.now());   // Build 472: painted now, not at the next frame: a guest's copy is sent at once, and came blank
      if (shop && !fresh) body.appendChild(el('div', 'pc-note', 'Hover a plate to read it. The model farm in Settings has the warehouse machines set up and running.'));   // Build 424
      else if (farm && !fresh) body.appendChild(el('div', 'pc-note', 'Hover a plate to read it. N shows your pipes, power line and belts on the farm; the model farm in Settings has all of it set up and running.'));
      if (fresh) { const b = el('button', 'primary', farm ? 'Got it' : 'Let\'s make some'); b.onclick = () => this.closePanel(); body.appendChild(b); }
    }, 'howto');
  }
  // Build 258: the kitchen's ladder: what is open, what is next and how far off it is
  ladderStrip(body) {
    const s = this.state, box = el('div', 'kt-ladder'); S.rungs().forEach(R => { const st = S.rungState(s, R), [t, n] = Object.entries(R.need || {})[0] || [], have = t ? Math.min(n, S.soldOf(s, t)) : 0, d = el('div', 'kt-rung ' + st); d.onclick = () => { const c = S.RUNG_CARD[R.id]; if (c) this.openHowTo(c[0], c[1]); }; d.title = 'How to make it'; d.innerHTML = `<b>${esc(R.title || R.name)}</b>${st === 'open' ? '<i>open</i>' : st === 'ready' ? `<i>ready: ${formatMoney(R.fee)}</i>` : R.people && have >= n ? `<i>${s.unlocks?.stall ? `needs ${R.people} people` : 'needs a stall'}</i>` : `<div class="kt-done"><b style="width:${have / n * 100}%"></b></div><i>${have} / ${n} ${{ jam: 'jars', soup: 'tubs', bread: 'bags', pie: 'pies', ale: 'bottles' }[t] || 'sold'}</i>`}`; box.appendChild(d); }); body.appendChild(box);
    if (!s.kitchen.all) body.appendChild(el('div', 'pc-note', 'Each step opens on what the one before has sold to the van. Every one sold at Good or better counts, to the van or online.'));
  }
  // Build 253: the planting plan: the beds as they stand, every planter's block on them; pick blocks, then pick a seed
  // Build 279: co-op (on any connection since 660): share this farm (make a code, paste the reply) or join one (paste the code, send a reply).
  // The codes go by copy and paste, however you like to send them; nothing passes through any server.
  // Build 279/281: co-op. Not in a game: Host a game, or Join one. The host's side is the lobby: four slots, an invite for
  // each friend (a code each way), which farm, and Play. A guest's side: the code steps, then the same lobby until the host
  // presses Play. In a game already going the host can still invite: the newcomer comes in by the house.
  openCoop() {
    const g = this.game, C = g.coop, U = this.coopUI || (this.coopUI = { code: '', hostIn: '', joinIn: '', reply: '', err: '', busy: '', mode: '', name: '' }), online = hasRelay();   // Build 659: online, six letters by the code server; U.paste: the old way, asked for
    if (U.letters == null) Object.assign(U, { letters: '', joinCode: '', paste: false });
    const box = (val, ro, ph, on) => { const t = el('textarea', 'coop-code'); t.value = val; t.readOnly = ro; t.placeholder = ph || ''; t.spellcheck = false; t.rows = 3; if (on) t.oninput = () => on(t.value); if (ro) t.onclick = () => t.select(); return t; };
    // Build 280: on a plain http address (a phone opening the host's Mac) the browser's clipboard is shut, so the old way of copying
    // stands in; the button itself says whether it worked, since a toast hides behind the panel
    const copyBtn = val => { const b = el('button', 'small', 'Copy'); b.onclick = async () => { let ok = false; try { if (window.isSecureContext && navigator.clipboard) { await navigator.clipboard.writeText(val); ok = true; } } catch {}
      if (!ok) { const t = document.createElement('textarea'); t.value = val; t.readOnly = true; t.style.cssText = 'position:fixed;left:-999px;top:0;opacity:0'; document.body.appendChild(t); t.select(); t.setSelectionRange(0, val.length); try { ok = document.execCommand('copy'); } catch {} t.remove(); }
      b.textContent = ok ? 'Copied' : 'Select the code above and copy it'; b.classList.toggle('done', ok); clearTimeout(b.tm); b.tm = setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('done'); }, 2500); }; return b; };
    const status = (who, body) => { const st = C.status; if (st?.who !== who) return; body.appendChild(el('div', `pc-note coop-status ${st.kind === 'ok' ? 'good' : st.kind === 'fail' ? 'warn' : 'wait'}`, esc(st.text))); };
    const run = (what, fn) => async () => { U.err = ''; U.busy = what; this.refresh(); try { await fn(); } catch (e) { U.err = e.message || String(e); } U.busy = ''; if (this.openPanel?.key === 'coop') this.refresh(); };
    const btn = (label, cls, fn, to) => { const b = el('button', cls, label); b.onclick = fn; to.appendChild(b); return b; };
    // the four places at the table: each farmer in their colours, an empty place a shadow
    // Build 283: your own place has arrows to change your look; a look someone else wears is skipped
    const slots = (players, body, mine) => { const row = el('div', 'coop-slots');
      for (let k = 0; k < C.max; k++) { const P = players.find(q => q.slot === k), card = el('div', `coop-slot${P ? ' on' : ''}${P && k === mine ? ' mine' : ''}`), cv = document.createElement('canvas'); cv.width = 16; cv.height = 22; cv.className = 'coop-face';
        const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(farmerSprite(P ? P.look || 0 : 0, 'down', 0), 0, 0);
        if (P && k === mine) { const face = el('div', 'coop-look'), arrow = (d, t) => { const b = el('button', 'coop-arrow', t); b.title = d < 0 ? 'Previous look' : 'Next look'; b.onclick = () => { C.cycleLook(d); g.sound.play('ui'); this.refresh(); }; return b; }; face.appendChild(arrow(-1, '◀')); face.appendChild(cv); face.appendChild(arrow(1, '▶')); card.appendChild(face); }
        else card.appendChild(cv);
        card.appendChild(el('div', 'coop-name', P ? esc(P.name) : 'Open')); card.appendChild(el('div', 'coop-role', P ? (k === mine ? 'You' : k === 0 ? 'Host' : `Player ${k + 1}`) : '')); { const w = P && k !== mine && C.linkWord(k); if (w) card.appendChild(el('div', 'coop-link', w)); } if (P) card.style.setProperty('--tag', lookTag(P.look)); row.appendChild(card); }
      body.appendChild(row); if (mine != null) { const r = el('div', 'coop-row'), b = el('button', 'small', 'Your farmer: make your own look'); b.onclick = () => this.openLookMaker(() => this.openCoop()); r.appendChild(b); body.appendChild(r); } };   // Build 319
    // Build 392: Host or Join at the top, so a friend's code can always be pasted without hunting for Back at the bottom
    const tabs = (body, on) => { if (on === 'host' ? C.guests.length || U.code || U.letters : U.reply || C.role === 'joining') return; const row = el('div', 'coop-tabs');
      for (const [m, label] of [['host', g.title ? 'Host a game' : 'Invite friends'], ['join', 'Join a friend']]) { const b = el('button', 'small' + (m === on ? ' primary' : ''), label); b.disabled = m === on; b.onclick = () => { if (on === 'host') C.dropPending(); else { C.hush(); C.role = null; C.status = null; } Object.assign(U, { code: '', hostIn: '', joinIn: '', reply: '', err: '', mode: m, letters: '', joinCode: '' }); this.refresh(); }; row.appendChild(b); }
      body.appendChild(row); };
    const wayBtn = (row, toPaste, reset) => { if (!online) return; btn(toPaste ? 'Can\'t connect with a code? Link with long codes instead' : 'Back to the six letters', 'small', () => { reset(); U.paste = toPaste; U.err = ''; this.refresh(); }, row); };   // Build 659
    const joinSteps = body => {
      if (online && !U.paste) {   // Build 659: the six letters
        const j1 = el('div', 'coop-step'); j1.appendChild(el('div', 'plan-step', '<b>1</b> Type the six letters the host gave you'));
        const inp = el('input', 'coop-letters-in'); inp.type = 'text'; inp.maxLength = 6; inp.value = U.joinCode; inp.placeholder = 'ABCDEF'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.autocapitalize = 'characters';
        const go = el('button', 'primary', U.busy === 'join' ? 'Joining…' : 'Join'); go.disabled = !!U.busy || C.role === 'joining' && C.status?.kind === 'wait'; go.onclick = run('join', async () => { await C.joinOnline(U.joinCode); });
        inp.oninput = () => { U.joinCode = inp.value = tidyCode(inp.value); }; inp.onkeydown = e => { if (e.key === 'Enter' && !go.disabled) go.click(); };
        j1.appendChild(inp); j1.appendChild(go); body.appendChild(j1); status('guest', body);
        const row = el('div', 'coop-row'); const reset = () => { C.hush(); C.role = null; C.status = null; U.joinCode = ''; U.joinIn = ''; U.reply = ''; U.err = ''; };
        if (C.role === 'joining' || C.status?.who === 'guest') btn('Start over', 'small', () => { reset(); this.refresh(); }, row); btn('Back', 'small', () => { reset(); U.mode = ''; this.refresh(); }, row); wayBtn(row, true, reset); body.appendChild(row); return;
      }
      if (online) body.appendChild(el('div', 'pc-note', 'Open the game while you have internet. Then long codes work over a shared Wi-Fi or hotspot, even with no internet.'));   /* Build 747 */
      const j1 = el('div', 'coop-step'); j1.appendChild(el('div', 'plan-step', '<b>1</b> Paste the code the host sends you'));
      j1.appendChild(box(U.joinIn, false, 'their code', v => { U.joinIn = v; }));
      const rp = el('button', 'primary', U.busy === 'join' ? 'Making…' : 'Make my reply'); rp.disabled = !!U.busy; rp.onclick = run('join', async () => { U.reply = await C.join(U.joinIn); }); j1.appendChild(rp); body.appendChild(j1);
      if (C.status?.who === 'guest' && C.status.kind === 'fail') U.reply = '';   // that reply is spent
      if (U.reply) { const j2 = el('div', 'coop-step'); j2.appendChild(el('div', 'plan-step', '<b>2</b> Send this reply back to the host, then wait here'));
        j2.appendChild(box(U.reply, true)); j2.appendChild(copyBtn(U.reply)); body.appendChild(j2); }
      status('guest', body);
      const row = el('div', 'coop-row'); btn('Start over', 'small', () => { C.hush(); C.role = null; C.status = null; U.joinIn = ''; U.reply = ''; U.err = ''; this.refresh(); }, row); btn('Back', 'small', () => { C.hush(); C.role = null; C.status = null; U.joinIn = ''; U.reply = ''; U.mode = ''; U.err = ''; this.refresh(); }, row); wayBtn(row, false, () => { C.hush(); C.role = null; C.status = null; U.joinIn = ''; U.reply = ''; }); body.appendChild(row);
    };
    const inviteSteps = body => {
      body.appendChild(el('div', 'pc-sec', 'Invite a friend'));
      if (online && !U.paste) {   // Build 659: six letters from the code server; the link opens by itself once the friend types them
        const s1 = el('div', 'coop-step'); s1.appendChild(el('div', 'plan-step', '<b>1</b> Make a code and tell your friend the six letters'));
        const mk = el('button', 'primary', U.busy === 'make' ? 'Making…' : U.letters ? 'Make a new code' : 'Make my code'); mk.disabled = !!U.busy; mk.onclick = run('make', async () => { U.letters = await C.inviteOnline(); }); s1.appendChild(mk);
        if (U.letters) { s1.appendChild(el('div', 'coop-letters', esc(U.letters))); s1.appendChild(copyBtn(U.letters)); s1.appendChild(el('div', 'pc-note', 'They type it under Join a friend. It lets one friend in; the next friend\'s code then shows here by itself. A code keeps for ten minutes.')); }
        body.appendChild(s1); status('host', body);
        const row = el('div', 'coop-row'); if (U.letters) btn('Start over', 'small', () => { C.dropPending(); U.letters = ''; U.err = ''; this.refresh(); }, row); wayBtn(row, true, () => { C.dropPending(); U.letters = ''; }); body.appendChild(row); return;
      }
      if (online) body.appendChild(el('div', 'pc-note', 'Open the game while you have internet. Then long codes work over a shared Wi-Fi or hotspot, even with no internet.'));   /* Build 747 */
      const s1 = el('div', 'coop-step'); s1.appendChild(el('div', 'plan-step', '<b>1</b> Make a code and send it to your friend'));
      const mk = el('button', 'primary', U.busy === 'make' ? 'Making…' : U.code ? 'Make a new code' : 'Make my code'); mk.disabled = !!U.busy; mk.onclick = run('make', async () => { U.code = await C.invite(); U.hostIn = ''; }); s1.appendChild(mk);
      if (U.code) { s1.appendChild(box(U.code, true)); s1.appendChild(copyBtn(U.code)); }
      body.appendChild(s1);
      if (U.code) { const s2 = el('div', 'coop-step'); s2.appendChild(el('div', 'plan-step', '<b>2</b> Paste the reply your friend sends back'));
        s2.appendChild(box(U.hostIn, false, 'their reply', v => { U.hostIn = v; }));
        const go = el('button', 'primary', U.busy === 'accept' ? 'Connecting…' : 'Connect'); go.disabled = !!U.busy; go.onclick = run('accept', async () => { await C.acceptReply(U.hostIn); U.code = ''; U.hostIn = ''; }); s2.appendChild(go); body.appendChild(s2); }
      status('host', body);
      { const row = el('div', 'coop-row'); if (U.code || U.hostIn) btn('Start over', 'small', () => { C.dropPending(); U.code = ''; U.hostIn = ''; U.err = ''; this.refresh(); }, row); wayBtn(row, false, () => { C.dropPending(); U.code = ''; U.hostIn = ''; }); if (row.children.length) body.appendChild(row); }
    };
    this.show('Co-op', body => {
      body.appendChild(el('div', 'coop-build', `Your game: build ${CONFIG.build}${C.hostBuild && C.role === 'guest' ? ` · ${esc(C.host)}'s: build ${C.hostBuild}` : ''}. Everyone needs the same build.`));   // Build 318
      if (U.err) body.appendChild(el('div', 'pc-note warn', esc(U.err)));
      if (C.visiting) {   // on a friend's farm
        body.appendChild(el('div', 'pc-sec', `${esc(C.host)}'s farm`)); slots(C.roster(), body, C.slot);
        body.appendChild(el('div', 'pc-note', 'You walk your own farmer here; working the farm together comes next. Their farm runs on their computer and is saved there. Yours is safe and untouched; Leave takes you back to it, and a copy of theirs is kept in your browser in case theirs is ever lost.'));
        btn('Leave', 'primary', () => C.leave('Back on your own farm'), body); return;
      }
      if (C.inLobby) {   // linked, in the host's lobby
        const L = C.lobby; body.appendChild(el('div', 'pc-sec', `${esc(C.host)}'s game`)); slots(C.roster(), body, C.slot); body.appendChild(el('div', 'pc-note', 'Pick your look with the arrows: everyone wears a different one.'));
        if (L) body.appendChild(el('div', 'coop-farm', `Farm: <b>${esc(L.farm)}</b>`));
        body.appendChild(el('div', 'pc-note coop-status wait', L?.phase === 'play' ? 'The game is on: bringing you in…' : `Waiting for ${esc(C.host)} to press Play`));
        btn('Leave', 'small', () => { C.leave('Left the game'); U.mode = ''; U.reply = ''; U.joinIn = ''; this.openCoop(); }, body); return;
      }
      if (C.role === 'joining' || U.mode === 'join') { tabs(body, 'join'); body.appendChild(el('div', 'pc-sec', 'Join a game')); joinSteps(body); return; }
      if (C.role === 'host' || U.mode === 'host') {
        const lobby = !!g.title, hasSave = !!g.title?.hasSave, players = C.role === 'host' ? C.roster() : [{ slot: 0, name: g.state.player.name || 'You', look: C.myLook }], n = players.length;
        tabs(body, 'host'); body.appendChild(el('div', 'pc-sec', lobby ? 'Your game' : 'Playing together')); slots(players, body, 0);
        if (n < C.max) inviteSteps(body); else body.appendChild(el('div', 'pc-note', `All ${C.max} places are taken.`));
        if (lobby) {
          body.appendChild(el('div', 'pc-sec', 'The farm'));
          // Build 313: either save slot, or a new farm in a free slot (or, when both are full, in the one the host says to replace)
          const pick = hasSave ? C.pick : 'new', row = el('div', 'coop-picks'), me = activeSlot(), free = [...Array(SLOTS).keys()].find(i => !slotRaw(i));
          for (let i = 0; i < SLOTS; i++) if (slotRaw(i)) btn(`Carry on: ${esc(this.slotLine(i))}`, `coop-pick${pick === 'continue' && i === me ? ' sel' : ''}`, () => { if (i !== me && !g.playSlot(i)) return; C.setPick('continue'); this.refresh(); }, row);
          btn('A new farm, everyone starts together', `coop-pick${pick === 'new' ? ' sel' : ''}`, () => { C.newSlot = free ?? null; C.setPick('new'); this.refresh(); }, row); body.appendChild(row);
          if (pick === 'continue' && hasSave) { const r = el('div', 'coop-row'); btn('Download a copy first', 'small', () => this.downloadSlot(me), r); body.appendChild(r); body.appendChild(el('div', 'pc-note', 'The farm is saved on this computer only, as you play. A copy in your downloads keeps it safe; Settings → Import brings it back.')); }
          if (pick === 'new' && free === undefined && hasSave) {
            body.appendChild(el('div', 'pc-note', 'Both save slots have a farm. Pick the one the new farm replaces:')); const r = el('div', 'coop-picks');
            for (let i = 0; i < SLOTS; i++) btn(`Replace slot ${i + 1}: ${esc(this.slotLine(i))}`, `coop-pick${C.newSlot === i ? ' sel' : ''}`, () => { C.newSlot = i; this.refresh(); }, r); body.appendChild(r);
            if (C.newSlot != null) { body.appendChild(el('div', 'pc-row trait bad', `This farm is gone once you press Play: ${esc(this.slotLine(C.newSlot))}`)); const r2 = el('div', 'coop-row'); btn('Download its save first', 'small', () => this.downloadSlot(C.newSlot), r2); body.appendChild(r2); }
          } else if (pick === 'new' && hasSave) body.appendChild(el('div', 'pc-note', `The new farm goes in slot ${free + 1}. Your farm stays as it is in its slot.`));
          let nameIn = null; if (pick === 'new' && !g.state.player.name) { nameIn = el('input'); nameIn.type = 'text'; nameIn.maxLength = 14; nameIn.className = 'label-name'; nameIn.placeholder = 'your name'; nameIn.value = U.name; nameIn.oninput = () => { U.name = nameIn.value; }; body.appendChild(nameIn); }
          const go = btn(`Play · ${n} ${n === 1 ? 'player' : 'players'}`, 'primary coop-play', () => { if (pick === 'new') C.pick = 'new'; const nm = (U.name || '').trim().replace(/\s+/g, ' '); U.code = ''; U.hostIn = ''; U.mode = ''; C.dropPending(); C.play(nm || null); }, body);
          if (pick === 'new' && hasSave && free === undefined && C.newSlot == null) go.disabled = true;
          if (n < 2) { go.disabled = true; body.appendChild(el('div', 'pc-note', 'Play opens once a friend has joined. To play alone, close this and pick from the title.')); }
        } else body.appendChild(el('div', 'pc-note', 'Friends who join now come in by the house.'));
        const row = el('div', 'coop-row');
        if (C.guests.length) btn('Close the game', 'small', () => { C.stopSharing(); U.code = ''; U.hostIn = ''; U.mode = ''; this.refresh(); }, row);
        else btn('Back', 'small', () => { C.dropPending(); U.code = ''; U.hostIn = ''; U.mode = ''; U.err = ''; this.refresh(); }, row);
        body.appendChild(row); return;
      }
      body.appendChild(el('div', 'pc-note', online ? `Play one farm together, up to ${C.max} of you, over the internet or on one Wi-Fi: one purse, one farm, a farmer each. The host makes a six-letter code and each friend types it in; then the game runs straight between your computers until one of you closes it.` : `Play one farm together on the same Wi-Fi, up to ${C.max} of you: one purse, one farm, a farmer each. You swap a code each way with each friend, by copy and paste (a message, AirDrop, anything); then the link holds until one of you closes the game. Nothing goes through the internet.`));   // Build 659: the online words once the code server is set
      const row = el('div', 'coop-choose');
      btn(g.title ? 'Host a game' : 'Invite friends to this farm', 'primary', () => { U.mode = 'host'; U.err = ''; this.refresh(); }, row);
      btn('Join a game', 'primary', () => { U.mode = 'join'; U.err = ''; this.refresh(); }, row); body.appendChild(row);
      body.appendChild(el('div', 'pc-note', 'Both of you need the same version of the game: if one of you has just updated, both refresh the page first. Each code works once.'));
    }, 'coop');
  }
  // Build 285: a co-op guest's panel, drawn by the host as them: shown here as it came, with each click, shift-click and
  // typed value sent back to be done there. The host sends the panel again whenever it changes.
  showRemote(m) {
    const fresh = !this.openPanel?.remote || this.openPanel.title !== m.title;
    $('panel-title').textContent = m.title; this.boxKey(m.key);
    { const hp = /^help/.test(m.how || ''); this.guideButton(m.title, m.key); this.headButton('panel-how', m.how ? { text: hp ? '?' : 'How to make it', cls: hp ? (m.how === 'help-on' ? 'on' : '') : 'text', title: hp ? 'How this works' : 'How to make it', go: () => this.game.coop.uiEvent({ type: 'how' }) } : null); }   // Build 290: a kitchen station's how-to, for a guest too (632: in words; 751: the help box's ? as on the host; 775: and this panel's own page of Farm 101)
    const body = $('panel-body'), focus = document.activeElement, typing = focus && body.contains(focus) && /^(INPUT|TEXTAREA)$/.test(focus.tagName) && focus.type !== 'range', finding = typing && focus.matches('.cat-find'), held = !fresh && this.slideHeld && body.contains(this.slideHeld) ? this.slideHeld : finding && !fresh ? focus : null, at0 = body.querySelector('[data-at]')?.dataset.at;   /* Build 793: a slider keeps the focus once touched, so nothing the host sent showed until you clicked elsewhere */
    if (typing && !finding && !fresh) return;   // not while they type: the next copy brings it (Build 817: but the catalogue's search shows what it finds as they type)
    const sc = body.scrollTop, before = fresh ? [] : [...body.querySelectorAll('canvas[data-pic]')];
    if (fresh) { body.innerHTML = m.html; body.style.minHeight = ''; }
    else { body.querySelectorAll('.sent').forEach(e => { e.classList.remove('sent'); if (!e.classList.length) e.removeAttribute('class'); });   // Build 478: a copy sent again replaces only the rows that changed: the rest keep their pictures, their place and their size (every row rebuilt blinked its icons and made the bench jump about)
      const tmp = document.createElement('div'); tmp.innerHTML = m.html; const was = [...body.children], now = [...tmp.children];
      if (was.length === now.length) { for (let i = 0; i < now.length; i++) if (was[i].outerHTML !== now[i].outerHTML) { if (held && was[i].contains(held)) morph(was[i], now[i], held); else body.replaceChild(now[i], was[i]); } }
      else if (held) return;   // rows come or go: once they let go of it
      else body.innerHTML = m.html;
    }
    body.scrollTop = body.querySelector('[data-at]')?.dataset.at === at0 ? sc : 0;
    if (this.minePath && performance.now() - (this.mineAt || 0) < 1500) { const mine = pathFrom(body, this.minePath); if (mine && mine.tagName === 'INPUT' && mine.type === 'range') mine.value = this.mineVal; }   // Build 751: a slider you moved in the last moment and a half keeps your value: copies sent while you dragged arrive after it
    const cache = this.picCache || (this.picCache = new Map()); if (cache.size > 400) cache.clear();   // Build 290: pictures kept, so a panel sent again draws at once (no blink)
    const imgs = (m.pics || []).map(u => { let im = cache.get(u); if (!im) { im = new Image(); im.src = u; cache.set(u, im); } return im; });
    body.querySelectorAll('canvas[data-pic]').forEach((c, i) => { const im = imgs[+c.dataset.pic]; if (!im) return; const last = before[i]; if (last && last !== c && last.width === c.width && last.height === c.height && !(im.complete && im.naturalWidth)) c.getContext('2d').drawImage(last, 0, 0);   /* 806: the last picture stays till the new one lands */ const put = () => { if (!c.isConnected) return; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0); }; if (im.complete && im.naturalWidth) put(); else im.addEventListener('load', put, { once: true }); });   // Build 478: a picture still loading draws when it lands, on whichever copy is up
    if (!this.openPanel) this.game.sound.play(m.key === 'chest' ? 'chest' : 'ui');
    const pn = $('panel'); pn.classList.remove('hidden'); requestAnimationFrame(() => pn.classList.add('open'));
    this.openPanel = { title: m.title, key: m.key, remote: true, builder: () => {} }; this.remoteWired();
  }
  remoteWired() {
    if (this.remoteReady) return; this.remoteReady = true; const body = $('panel-body');
    const spot = (c, ev) => { const r = c.getBoundingClientRect(); return r.width && r.height ? { fx: +((ev.clientX - r.left) / r.width).toFixed(4), fy: +((ev.clientY - r.top) / r.height).toFixed(4) } : {}; };   // Build 290: where on a canvas, as a share of it
    const send = (type, e, value) => { const p = pathTo(body, e); if (p) this.game.coop.uiEvent({ type, path: p, value, ...(e.tagName === 'CANVAS' && window.event ? spot(e, window.event) : {}), shift: !!window.event?.shiftKey, text: e.closest('button') ? (e.textContent || '').trim().slice(0, 40) : '', sig: e.closest('.pslot')?.dataset.k ?? null }); if (p && (type === 'click' || type === 'contextmenu')) { const b = e.closest('button, .pslot:not(.empty)'); if (b) { b.classList.add('sent'); setTimeout(() => b.classList.remove('sent'), 1200); } } };   /* 798: it looks pressed until the host's answer redraws it */   // Build 290: words checked on buttons only: a slot's count changes as it is clicked
    body.addEventListener('click', e => { if (!this.openPanel?.remote) return; e.preventDefault(); e.stopPropagation(); if (dragged) return; if (e.target.closest('button') && document.activeElement?.matches?.('.cat-find')) document.activeElement.blur(); if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'checkbox' && e.target.type !== 'radio') return; send('click', e.target); }, true);
    body.addEventListener('contextmenu', e => { if (!this.openPanel?.remote) return; e.preventDefault(); e.stopPropagation(); send('contextmenu', e.target); }, true);   // right-click moves one
    body.addEventListener('change', e => { if (this.openPanel?.remote) send('change', e.target, e.target.type === 'checkbox' || e.target.type === 'radio' ? e.target.checked : e.target.value); }, true);
    body.addEventListener('input', e => { if (!this.openPanel?.remote) return; send('input', e.target, e.target.value); this.mineAt = performance.now(); this.minePath = pathTo(body, e.target); this.mineVal = e.target.value; }, true);   /* Build 751: what you just set, kept over late copies */
    body.addEventListener('pointerdown', e => { this.slideHeld = this.openPanel?.remote && e.target.type === 'range' ? e.target : null; if (!this.slideHeld) this.minePath = null; }, true);   // Build 793: the slider in hand is left alone while the rest of the panel goes on
    for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, () => { this.slideHeld = null; }, true);
    // Build 290: hovering: what is under the cursor goes to the host, whose card (and details box) come back
    let over = '', hold = null, drag = null, dragged = false;
    const hoverTo = e => { const p = e ? pathTo(body, e) : null, k = p ? p.join('.') : ''; if (k === over) return; over = k; this.game.coop.uiEvent({ type: 'hover', path: p, help: !!this.helpOpen }); };
    body.addEventListener('mouseover', e => { if (this.openPanel?.remote && !drag?.live) hoverTo(e.target); }, true);
    body.addEventListener('mouseleave', () => { if (!this.openPanel?.remote) return; hoverTo(null); this.hideHover(); });
    // a canvas you draw or aim on (not a slot's picture): its presses and moves go across, the moves at most 30 a second
    let cvAt = 0, cvOn = null; const board = t => t?.tagName === 'CANVAS' && !t.closest('.pslot') && t.width > 80 ? t : null;
    const cv = (ev, c, e) => { const p = pathTo(body, c); if (p) this.game.coop.uiEvent({ type: 'cv', ev, path: p, ...spot(c, e), buttons: e.buttons | 0, shift: !!e.shiftKey }); };
    for (const ev of ['mousedown', 'mouseup']) body.addEventListener(ev, e => { const c = this.openPanel?.remote && board(e.target); if (c) cv(ev, c, e); }, true);
    body.addEventListener('mousemove', e => { if (!this.openPanel?.remote) return; const c = board(e.target); if (cvOn && cvOn !== c && cvOn.isConnected) cv('mouseleave', cvOn, e); cvOn = c; if (!c) return; const now = performance.now(); if (now - cvAt < 33) return; cvAt = now; cv('mousemove', c, e); }, true);
    window.addEventListener('mousemove', e => { this.remoteAt = [e.clientX, e.clientY]; if (hold) hold.at = [e.clientX, e.clientY]; if (this.panelHover && this.openPanel?.remote) this.placeRemoteHover();
      if (drag && !drag.live && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) >= 6) { drag.live = true; dragged = true; this.hideHover(); hoverTo(null); const gh = ghostOf(drag.sl); document.body.appendChild(gh); drag.ghost = gh; drag.sl.classList.add('dragging'); }
      if (drag?.live) { drag.ghost.style.left = (e.clientX - 28) + 'px'; drag.ghost.style.top = (e.clientY - 28) + 'px'; const to = document.elementFromPoint(e.clientX, e.clientY)?.closest('.pslot'); body.querySelectorAll('.pslot.over').forEach(x => x.classList.remove('over')); if (to && to !== drag.sl && body.contains(to) && to.dataset.inv && !to.classList.contains('locked')) to.classList.add('over'); } });
    // holding a slot that goes on (data-hold): the same 0.38 seconds, then a click every 0.11 while held
    const stopHold = () => { if (!hold) return; clearTimeout(hold.t); clearInterval(hold.i); hold = null; };
    body.addEventListener('mousedown', e => {
      if (!this.openPanel?.remote || e.button !== 0) return; stopHold();
      const sl = e.target.closest('.pslot'); if (sl?.dataset.inv && !sl.classList.contains('locked') && !sl.classList.contains('empty')) drag = { sl, path: pathTo(body, sl), x0: e.clientX, y0: e.clientY, live: false, ghost: null };   // a stack to drag (the chest)
      if (!e.target.closest('.pslot[data-hold]')) return;
      hold = { at: [e.clientX, e.clientY] }; hold.t = setTimeout(() => { if (hold) hold.i = setInterval(() => { const at = hold && document.elementFromPoint(...hold.at)?.closest('.pslot[data-hold]'); if (!at || !body.contains(at) || !this.openPanel?.remote) return stopHold(); send('click', at); }, 110); }, 380);
    }, true);
    window.addEventListener('mouseup', e => {
      stopHold(); const d = drag; drag = null; if (!d?.live) return;
      d.ghost.remove(); body.querySelectorAll('.pslot.dragging, .pslot.over').forEach(x => x.classList.remove('dragging', 'over'));
      const to = document.elementFromPoint(e.clientX, e.clientY)?.closest('.pslot'); if (to && to !== d.sl && body.contains(to) && to.dataset.inv && !to.classList.contains('locked') && this.openPanel?.remote) this.game.coop.uiEvent({ type: 'drag', path: d.path, to: pathTo(body, to) });
      setTimeout(() => { dragged = false; }, 0);
    });
  }
  // Build 290: the host's card for what a guest's cursor is on, shown beside it
  remoteHover(html) {
    const card = $('hover-card'); if (!html || !this.openPanel?.remote) { if (this.panelHover) this.hideHover(); return; }
    card.innerHTML = html; this.lastCard = null; card.classList.remove('hidden'); this.panelHover = true; this.placeRemoteHover();
  }
  placeRemoteHover() {
    const card = $('hover-card'), at = this.remoteAt; if (!at) return; const r = $('game').getBoundingClientRect(), x = at[0] - r.left, y = at[1] - r.top, gw = r.width, gh = r.height; this.fitCard(card, gh); const cw = card.offsetWidth, ch = card.offsetHeight;
    card.style.left = (x + 24 + cw <= gw - 8 ? x + 24 : Math.max(8, x - 24 - cw)) + 'px'; card.style.top = Math.min(gh - ch - 8, Math.max(8, y - 12)) + 'px';
  }
  // the line under the screen while a farm is shared or visited
  // Build 756: what is slowing you, at the top of the screen: the link, the other side, or this computer
  lagChip(L) {
    let b = document.getElementById('lag-chip'); if (!L) { b?.remove(); return; }
    if (!b) { b = el('div'); b.id = 'lag-chip'; document.getElementById('game').appendChild(b); } b.className = L.k; b.innerHTML = `<i></i><b>${esc(L.t)}</b><span>${esc(L.s)}</span>`;
  }
  coopBanner() {
    const C = this.game.coop; let b = document.getElementById('coop-banner');
    const txt = C?.visiting ? `On ${esc(C.host)}'s farm · Esc, then Co-op, to leave` : C?.role === 'host' && C.guests.length && !this.game.title ? `Playing with ${C.guests.map(l => esc(l.name || 'a friend')).join(', ')}` : '';
    const bed = C?.beds && (C.visiting || C.role === 'host') ? `Bed: ${C.beds.n}/${C.beds.of} ready · walk away to get up` : '';   // Build 286
    if (!txt && !bed) { if (b) b.remove(); return; }
    if (!b) { b = el('div'); b.id = 'coop-banner'; document.getElementById('game').appendChild(b); } b.innerHTML = bed ? `<b>${bed}</b>` : txt;
  }
  setGuest(on) { document.getElementById('game')?.classList.toggle('coop-guest', !!on); this.coopBanner(); }
  // Build 278: the farm map (M, or the map button by the pockets): the whole farm from above, each part coloured by what it is for
  // Build 723: the pond's panel: its water and room, and its fish drawn from the side (the size shows), a page of twelve at a time
  openPond(x, y) {
    const s = this.state, P = S.pondAt(s, x, y); if (!P) return; this.pondPage = this.pondPage || 0;
    this.show('Pond', body => {
      const Wt = S.pondWater(s, P), fish = S.fishIn(s, P).slice().sort((a, b) => (a.dead ? 1 : 0) - (b.dead ? 1 : 0) || S.fishWorth(b) - S.fishWorth(a)), room = Math.floor(P.tiles.length * Wt.fill), load = S.fishLoad(fish.filter(f => !f.dead));
      this.help('Fish grow over their kind\'s nights and breed while there is room: two fry every six nights a pair (a sturgeon twelve). A perch takes half the room of one, a sturgeon two. Each kind wants its own clarity (carp cloudy, salmon the clearest), and the more fish, the faster they cloud the water. Under foul water the weakest die. Net a fish into the tub you hold, or the nearest tub with room beside you, and carry the tub to the fish market to sell them. A fish that dies is kept under Lost lately for two weeks. Click the pond with a tub to let its fish in.');
      const top = el('div', 'grow'); this.uiStats(top, [[Wt.litres < 1 ? 'dry' : `${Wt.litres.toLocaleString()} L`, `of ${Wt.cap.toLocaleString()}`], [Wt.clarity == null ? '—' : `${Wt.clarity}`, Wt.clarity == null ? 'clarity' : S.clarityWord(Wt.clarity), (Wt.clarity ?? 100) < 40 ? 'warn' : ''], [`${fish.filter(f => !f.dead).length}`, `fish · room ${Math.round(load * 10) / 10} of ${room}`, load > room ? 'warn' : '']]); body.appendChild(top);
      const T = S.tubFor(s, x, y); body.appendChild(el('div', T && T.room > 0 ? 'muted' : 'pc-note warn', T ? (T.room > 0 ? `Nets into ${T.held ? 'the tub in your arms' : 'the tub beside you'} · room for ${T.room}` : `${T.held ? 'The tub in your arms' : 'The tub beside you'} is full`) : 'No tub with room within reach: set one down beside the pond, or hold one, to net fish.'));   /* Build 724: where netted fish go, said before you net */
      { const cov = S.pondCovered(s, P), fro = S.pondFrozen(s, P), some = P.tiles.some(i => s.world.tiles[i].mat); const r = el('div', fro ? 'pc-note warn' : 'muted', fro ? (some ? 'Frozen over: some tiles have no mat. Lay mats on the rest to open it.' : 'Frozen over: the fish don\'t grow or eat, can\'t be netted, and the weak ones die now and then. Reed mats keep it open.') : cov ? 'Under reed mats: the fish grow at half pace. Take them up in spring.' : S.isWinter(s) ? '' : 'In winter an uncovered pond freezes: reed mats keep it open.');
        if (some) { const b = el('button', 'small', 'Take up the mats'); b.style.marginLeft = '8px'; b.onclick = () => { const q = S.uncoverPond(s, x, y); if (q.msg) this.toastRes(q); if (q.ok) { this.game.addFloat?.(q.float, x + 0.5, y); this.game.save(); } this.refresh(); }; r.appendChild(b); }
        if (r.textContent || some) body.appendChild(r); }   /* Build 728: winter, said here */
      const L = S.lostIn(s, P), today = Math.floor(s.minutes / 1440); if (!L.length) this.pondTab = 'fish';   /* Build 732: who you lost, and how, on its own tab */
      if (L.length) { const tabs = el('div', 'fm-tabs'); for (const [k, nm] of [['fish', `Fish · ${fish.filter(f => !f.dead).length}`], ['lost', `Lost lately · ${L.length}`]]) { const b = el('button', 'small' + ((this.pondTab || 'fish') === k ? ' on' : ''), nm); b.onclick = () => { this.pondTab = k; this.refresh(); }; tabs.appendChild(b); } body.appendChild(tabs); }
      const lostBox = () => { const g = el('div', 'pf-lost');
        for (const x of L.slice(0, 12)) { const it = el('div', 'pf-lost-i'), cv = document.createElement('canvas'); fishSide(cv, fishLook(x.fish), x.fish.id); cv.style.width = '64px'; it.appendChild(cv); const rt = S.fishRating(x.fish), n = today - x.day;
          it.appendChild(el('div', 'pf-name', esc(S.fishName(x.fish)))); it.appendChild(el('div', 'pf-row', `<span class="pf-chip pf-${rt}">${rt}</span><span>${formatMoney(S.fishWorth(x.fish))}</span>`)); it.appendChild(el('div', 'pf-row', `${S.lostWhy[x.why] || 'died'} · ${n <= 1 ? 'last night' : n + ' nights ago'}`)); g.appendChild(it); }
        body.appendChild(g); if (L.length > 12) body.appendChild(el('div', 'muted', `and ${L.length - 12} more before them`)); body.appendChild(el('div', 'muted', 'Kept here two weeks.')); };
      if (this.pondTab === 'lost') { lostBox(); return; }
      if (!fish.length) { body.appendChild(el('div', 'muted', Wt.fill < 0.5 ? 'No fish, and too little water for them yet.' : 'No fish yet: buy a pair in a tub and click the pond with it.')); return; }
      const pages = Math.ceil(fish.length / 12); this.pondPage = Math.min(this.pondPage, pages - 1); const grid = el('div', 'pond-fish');
      for (const f of fish.slice(this.pondPage * 12, this.pondPage * 12 + 12)) { const card = el('div', 'pf-card' + (f.dead ? ' pf-dead' : '')), cv = document.createElement('canvas'); fishSide(cv, fishLook(f), f.id); const band = S.fishBand(f), sc = band === 'fry' ? 0.5 : band === 'small' ? 0.72 : 0.86 + 0.28 * f.size; cv.style.width = `${Math.round(112 * sc)}px`; card.appendChild(cv);
        const rt = S.fishRating(f); card.appendChild(el('div', 'pf-name', esc(S.fishName(f)))); card.appendChild(el('div', 'pf-row', `<span class="pf-chip pf-${rt}">${rt}</span><span>${band}${S.fishFat(f) ? ' · ' + S.fishFat(f) : ''}</span><span>${band === 'fry' ? '—' : formatMoney(S.fishWorth(f))}</span>`));   /* 725: how much it has eaten */
        if (band !== 'fry') { const b = el('button', 'small pf-net', 'Net'); b.disabled = !T || T.room <= 0; b.onclick = () => { const r = S.netFish(s, x, y, f.id); this.toastRes(r); if (r.ok) { this.game.netShow(f, r.tub, x, y); this.game.sound.play('scoop'); this.game.save(); } this.refresh(); }; card.appendChild(b); }   /* Build 724 */
        grid.appendChild(card); }
      body.appendChild(grid);
      if (pages > 1) { const r = el('div', 'coop-row'); const prev = el('button', 'small', '‹ Back'); prev.disabled = this.pondPage <= 0; prev.onclick = () => { this.pondPage--; this.refresh(); }; const next = el('button', 'small', 'More ›'); next.disabled = this.pondPage >= pages - 1; next.onclick = () => { this.pondPage++; this.refresh(); }; r.appendChild(prev); r.appendChild(el('span', 'muted', ` ${this.pondPage + 1} of ${pages} `)); r.appendChild(next); body.appendChild(r); }
    }, 'pond');
    this.openPanel.watch = () => JSON.stringify([S.tubFor(s, x, y)?.room ?? -1, S.fishIn(s, P).length, Math.round(S.pondWater(s, P).litres / 50), Math.round(S.pondWater(s, P).clarity || 0), S.fishIn(s, P).filter(f => f.dead).length, (s.fishLost || []).length]);
  }
  // Build 734: the stock board: every animal on the farm, its building, and how many nights the feed near it lasts
  openStockBoard() {
    const s = this.state, g = this.game; this.stockTabK = this.stockTabK || 'hens'; this.stockPage = this.stockPage || 0;
    const go = (r, a) => { this.closePanel(); g.stockShow({ tab: this.stockTabK, bx: r.x, by: r.y, w: r.w, h: r.h, i: a && this.stockTabK !== 'fish' ? a.i : null, name: a ? a.name : r.name }); };
    this.show('Stock board', body => {
      this.help('The farm\'s records: every animal you own, wherever it lives. The nights count the grain in each building\'s own dish or trough and in the feeders near it, eaten the way the night eats it, so two buildings sharing a feeder share its grain. An unfed fish only grows at half pace. Click a building for who lives there; Show, or an animal, to see it on the farm.');
      const tabs = el('div', 'fm-tabs'); for (const [k, nm] of S.STOCK_TABS) { const b = el('button', 'small' + (k === this.stockTabK ? ' on' : ''), nm); b.onclick = () => { this.stockTabK = k; this.stockRow = null; this.stockPage = 0; this.refresh(); }; tabs.appendChild(b); } body.appendChild(tabs);
      const T = S.stockTab(s, this.stockTabK), fish = T.tab === 'fish', unit = { hens: 'birds', cows: 'cattle', horses: 'horses', fish: 'fish' }[T.tab], WORD = { hens: 'coop', cows: 'barn', horses: 'stable', fish: 'pond' }[T.tab], n = T.nights;
      this.uiStats(body, [[`${T.count}`, `${unit} · ${T.rows.length} ${T.rows.length === 1 ? WORD : WORD + 's'}`], [`${T.eat}`, fish ? 'meals a night' : 'grain a night'], T.short ? [`${T.short}`, fish ? 'unfed tonight' : 'hungry tonight', 'warn'] : [n == null ? '—' : n >= S.STOCK_NIGHTS ? `${S.STOCK_NIGHTS}+` : `${n}`, n === 1 ? 'night fed' : 'nights fed', n === 0 || n === 1 ? 'warn' : '']]);
      if (!T.rows.length) { body.appendChild(this.uiEmpty(fish ? 'No ponds yet: dig one on the water meadow.' : `No ${WORD}s yet: buy one in the Livestock group.`)); return; }
      if (this.stockRow == null || this.stockRow >= T.rows.length) this.stockRow = Math.max(0, T.rows.findIndex(r => r.who.length));
      const list = el('div', 'sb-list');
      T.rows.forEach((r, ri) => { const open = ri === this.stockRow, row = el('div', 'sb-row' + (open ? ' open' : ''));
        const st = !r.who.length ? ['empty', ''] : r.frozen ? ['frozen over: not eating', ''] : r.nofeeder ? ['no feeder: half growth', 'warn'] : !r.eat ? ['none eating', ''] : r.short ? [`${r.short} ${fish ? 'unfed' : 'hungry'} tonight`, 'warn'] : r.nights == null || r.nights >= S.STOCK_NIGHTS ? [`fed ${S.STOCK_NIGHTS}+ nights`, 'ok'] : [`fed ${r.nights} ${r.nights === 1 ? 'night' : 'nights'}`, r.nights <= 1 ? 'warn' : 'ok'];
        row.innerHTML = `<span class="sb-caret">${open ? '▾' : '▸'}</span><span class="sb-n">${esc(r.name)}</span><span class="sb-c">${r.who.length} / ${r.cap}</span><span class="sb-f">feed ${r.feed}</span><span class="sb-st ${st[1]}">${st[0]}</span>`;
        const show = el('button', 'small', 'Show'); show.onclick = e => { e.stopPropagation(); go(r, null); }; row.appendChild(show);
        row.onclick = () => { this.stockRow = open ? -1 : ri; this.stockPage = 0; this.refresh(); }; list.appendChild(row);
        if (open && r.animals.length) { const per = 12, pages = Math.ceil(r.animals.length / per), pg = Math.min(this.stockPage, pages - 1), box = el('div', 'sb-animals');
          for (const a of r.animals.slice(pg * per, pg * per + per)) { const it = el('div', 'sb-an', `<b>${esc(a.name)}</b><span>${esc(a.sub)}</span><span class="sb-w">${a.worth > 0 ? formatMoney(a.worth) : ''}</span>`); it.title = `${a.name}: ${fish ? 'show the pond' : 'show on the farm'}`; it.onclick = () => go(r, a); box.appendChild(it); }
          list.appendChild(box);
          if (pages > 1) { const pr = el('div', 'coop-row'), prev = el('button', 'small', '‹ Back'), next = el('button', 'small', 'More ›'); prev.disabled = pg <= 0; next.disabled = pg >= pages - 1; prev.onclick = () => { this.stockPage = pg - 1; this.refresh(); }; next.onclick = () => { this.stockPage = pg + 1; this.refresh(); }; pr.appendChild(prev); pr.appendChild(el('span', 'muted', ` ${pg + 1} of ${pages} `)); pr.appendChild(next); list.appendChild(pr); } } });
      body.appendChild(list);
    }, 'stock');
    this.openPanel.watch = () => { const T = S.stockTab(s, this.stockTabK); return JSON.stringify([T.count, T.eat, T.short, T.nights, T.rows.map(r => r.feed)]); };
  }
  openMap() {
    const s = this.state;
    this.show('Farm map', body => {
      // Build 309: layers: everything, or one network drawn clear over the rest
      const LAYERS = [['all', 'Everything'], ['water', 'Water'], ['power', 'Power'], ['belts', 'Belts']], layer = LAYERS.some(([k]) => k === this.mapLayer) ? this.mapLayer : 'all';
      { const tabs = el('div', 'fm-tabs'); for (const [k, nm] of LAYERS) { const b = el('button', 'small' + (k === layer ? ' on' : ''), nm); b.onclick = () => { this.mapLayer = k; this.openMap(); }; tabs.appendChild(b); } body.appendChild(tabs); }
      const M = drawFarmMap(s, 12, this.game.coop?.others() || [], layer), c = M.canvas; c.className = 'farm-map'; body.appendChild(c);
      if (layer !== 'all') {
        const Pr = S.pressure(s), net = S.lineNet(s), made = Math.round(net.cap.reduce((a, b) => a + b, 0)), drawn = Math.round(net.used.reduce((a, b) => a + b, 0)), belts = s.world.tiles.filter(t => t.belt).length;
        const L = { water: { fact: `${Pr.on.size} of ${Pr.fed} sprinklers on the pipe running · ${Pr.running} ${Pr.running === 1 ? 'pump' : 'pumps'} in the flow`, items: [['Pipe the water reaches', '#5aa8f0'], ['Dry pipe', '#8b93a6'], ['Sprinkler running', '#7fe07f'], ['Sprinkler dry', '#e0605a'], ['Pump in the flow (white X)', '#ffffff']] },
          power: { fact: `${made} power made · ${drawn} drawn`, items: [['Powered line', '#f6c453'], ['Dead line', '#8b8478'], ['Generator', '#d9574a'], ['Machine running', '#7fe07f'], ['Machine without power', '#e0605a']] },
          belts: { fact: `${belts} tiles of belt`, items: [['Belt (arrows: the way it runs)', '#7d6fc4'], ['Machine', '#46405a'], ['Chest or crate', '#8c5a2b'], ['Kitchen station', '#6e3424']] } }[layer];
        const key = el('div', 'fm-key fm-one'), col = el('div', 'fm-group'); col.appendChild(el('div', 'fm-fact', esc(L.fact))); for (const [nm, cl] of L.items) { const r = el('div', 'fm-item'); const sw = el('span', 'fm-sw'); sw.style.background = cl; r.appendChild(sw); r.appendChild(document.createTextNode(nm)); col.appendChild(r); } key.appendChild(col); body.appendChild(key);
        body.appendChild(el('div', 'pc-note', 'Everything else is dimmed so this one reads clearly. M opens and closes the map.')); return;
      }
      const k = M.count, trucks = S.truckBays(s).length, all = (CHUNK_RANGE.cxMax - CHUNK_RANGE.cxMin + 1) * (CHUNK_RANGE.cyMax - CHUNK_RANGE.cyMin + 1), own = all - k.buy;
      const facts = { Fields: `${k.fields} tiles of farmland, ${k.beds} beds, ${k.crops} growing`, Kitchen: s.kitchen?.on ? `${k.kitchen} tiles of kitchen floor` : 'Not built yet', Delivery: s.truck ? `${trucks} ${trucks === 1 ? 'truck' : 'trucks'}, ${S.allTruckSlots(s)} crate slots${s.van ? `; the ${S.vanTier(s).name.toLowerCase()}, ${S.vanSlots(s)}` : ''}` : 'The porch crate', Home: `${own} of ${all} plots of land owned` };
      const key = el('div', 'fm-key');
      const groups = MAP_GROUPS.filter(g => g.name !== 'Fish' || s.world.meadow); if (s.world.meadow) { const P = S.pondsOf(s); facts.Fish = `${P.length} ${P.length === 1 ? 'pond' : 'ponds'}, ${P.reduce((a, q) => a + q.tiles.length, 0)} tiles`; }   /* Build 722: the fish ground, once it is yours */
      let kitchenCol = null; for (const g of groups) { const under = g.name === 'Fish' && kitchenCol, col = under ? kitchenCol : el('div', 'fm-group'); if (g.name === 'Kitchen') kitchenCol = col; const hd = el('div', 'fm-head', under ? `Fish · ${facts.Fish}` : g.name); if (under) { hd.style.marginTop = '8px'; col.appendChild(hd); const row = el('div', 'fm-item'); row.style.gap = '10px'; for (const [nm, cl] of g.items) { const sw = el('span', 'fm-sw'); sw.style.background = cl; row.appendChild(sw); row.appendChild(document.createTextNode(nm)); } col.appendChild(row); continue; } col.appendChild(hd);   /* 722: Fish in the kitchen column's spare room, one line and one row, so four columns still fit */ col.appendChild(el('div', 'fm-fact', esc(facts[g.name] || ''))); for (const [nm, cl] of g.items) { const r = el('div', 'fm-item'); const sw = el('span', 'fm-sw'); sw.style.background = cl; r.appendChild(sw); r.appendChild(document.createTextNode(nm)); col.appendChild(r); } key.appendChild(col); }
      body.appendChild(key); body.appendChild(el('div', 'pc-note', `The pin marked YOU is you${this.game.coop?.others().length ? '; your friends are a pin each, in their shirt colour' : ''}. Belts show the way they run; dotted squares are land you can still buy. M opens and closes the map.`));
    }, 'map');
  }
  openPlan(pick = null) {
    const s = this.state, g = this.game; this.planSel = new Set((pick || []).map(p => `${p.x},${p.y}`));
    this.show('Planting plan', body => {
      const plan = S.plantingPlan(s), key = p => `${p.x},${p.y}`, sel = () => plan.filter(p => this.planSel.has(key(p)));
      if (!plan.length) { body.appendChild(el('div', 'muted', 'No planters yet. Set one by some beds (the sign at your land sells them) and this is where you tell it, and every other one, what to sow.')); return; }
      if (![...this.planSel].some(k => plan.some(p => key(p) === k))) this.planSel.clear();
      const done = r => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play('rackPlace'); g.save(); } this.refresh(); };
      const row = el('div', 'plan-row'), left = el('div', 'plan-left'), right = el('div', 'plan-right'); row.append(left, right); body.appendChild(row);
      // the map
      const x0 = Math.min(...plan.map(p => p.x - p.r)) - 1, y0 = Math.min(...plan.map(p => p.y - p.r)) - 1, x1 = Math.max(...plan.map(p => p.x + p.r)) + 1, y1 = Math.max(...plan.map(p => p.y + p.r)) + 1, W = x1 - x0 + 1, H = y1 - y0 + 1;
      const c = document.createElement('canvas'); c.width = W * 16; c.height = H * 16; c.className = 'plan-map'; const z = Math.max(1, Math.min(4, Math.floor(Math.min(620 / c.width, 500 / c.height) * 4) / 4)); c.style.width = `min(100%, ${c.width * z}px)`; left.appendChild(el('div', 'plan-step', '<b>1</b> Click a block on the map, or drag over several')); left.appendChild(c);
      const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; let over = null, drag = false;
      const at = e => { const r = c.getBoundingClientRect(), tx = Math.floor((e.clientX - r.left) * c.width / r.width / 16) + x0, ty = Math.floor((e.clientY - r.top) * c.height / r.height / 16) + y0; let best = null; for (const p of plan) { const d = Math.max(Math.abs(p.x - tx), Math.abs(p.y - ty)); if (d <= p.r && (!best || d < best.d)) best = { p, d }; } return best?.p || null; };
      const paint = () => {
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const t = s.world.tiles[y * s.world.w + x], px = (x - x0) * 16, py = (y - y0) * 16; if (!t || x < 0 || y < 0 || x >= s.world.w) { ctx.fillStyle = '#5f8f45'; ctx.fillRect(px, py, 16, 16); continue; }
          ctx.drawImage(t.tilled ? soilTile(1, (x * 3 + y) % 2) : grassTile((x * 7 + y * 13) % 3, 1), px, py, 16, 16); if (t.kfloor) ctx.drawImage(kfloorTile(x + y), px, py); if (t.belt) { ctx.fillStyle = 'rgba(58,58,74,0.75)'; ctx.fillRect(px + 2, py + 2, 12, 12); }
          if (t.crop && s.species[t.crop.speciesId]) { const im = t.crop.dead ? witheredSprite() : cropSprite(s.species[t.crop.speciesId], S.cropStage(t.crop), t.crop.v || 0); ctx.drawImage(im, px - 4, py - 4); }   /* Build 566: the bigger frame on the tile (Build 567: a 2×2 tree's too) */
          if (t.obj?.kind === 'chest') ctx.drawImage(chestSprite(false, false, t.obj.level || 0), px, py); else if (t.obj && !t.obj.kind.startsWith('planter') && !S.isPlanter(t)) { ctx.fillStyle = 'rgba(40,30,24,0.55)'; ctx.fillRect(px + 4, py + 4, 8, 8); } }
        for (const p of plan) {   // each block: a tint and a frame of its crop's colour, bright when picked
          const px = (p.x - p.r - x0) * 16, py = (p.y - p.r - y0) * 16, n = (2 * p.r + 1) * 16, on = this.planSel.has(key(p)), ge = p.crop && s.species[p.crop]?.genome, col = ge ? (ge.traits?.golden ? [45, 95, 55] : [ge.hue1, Math.round(Math.max(0.45, ge.sat1) * 100), 55]) : [0, 0, 60];
          ctx.fillStyle = p.paused ? 'rgba(30,30,40,0.45)' : `hsla(${col[0]},${col[1]}%,${col[2]}%,${on ? 0.34 : over === p ? 0.28 : 0.16})`; ctx.fillRect(px, py, n, n);
          ctx.lineWidth = on ? 3 : 2; ctx.strokeStyle = on ? '#ffffff' : p.paused ? '#b8b8c4' : `hsl(${col[0]},${col[1]}%,${col[2]}%)`; ctx.strokeRect(px + 2, py + 2, n - 4, n - 4); if (on) { ctx.lineWidth = 1; ctx.strokeStyle = '#3b2314'; ctx.strokeRect(px + 4, py + 4, n - 8, n - 8); }
        }
        for (const p of plan) {   // and on its planter a card with what it sows
          const px = (p.x - x0) * 16 + 8, py = (p.y - y0) * 16 + 8, two = p.was && !p.paused, w = two ? 44 : 22; ctx.fillStyle = '#3b2314'; ctx.fillRect(px - w / 2, py - 11, w, 22); ctx.fillStyle = p.paused ? '#c9c9d4' : p.off || !p.on ? '#e0c8b8' : '#fff5d8'; ctx.fillRect(px - w / 2 + 1, py - 10, w - 2, 20);
          const icon = (id, x) => { const sp = s.species[id]; if (sp) ctx.drawImage(produceSprite(sp), x, py - 8, 16, 16); };
          if (two) { icon(p.was, px - 20); ctx.fillStyle = '#a0562f'; ctx.fillRect(px - 2, py - 1, 4, 2); ctx.fillRect(px + 1, py - 3, 1, 6); ctx.fillRect(px + 2, py - 2, 1, 4); icon(p.crop, px + 4); }
          else if (p.crop) icon(p.crop, px - 8); else { ctx.fillStyle = '#8a7a5a'; ctx.fillRect(px - 3, py - 1, 6, 2); }
          if (p.paused) { ctx.fillStyle = '#3b2314'; ctx.fillRect(px - 5, py - 6, 4, 12); ctx.fillRect(px + 1, py - 6, 4, 12); ctx.fillStyle = '#ffd36a'; ctx.fillRect(px - 4, py - 5, 2, 10); ctx.fillRect(px + 2, py - 5, 2, 10); }
        }
      };
      const side = () => {
        right.innerHTML = ''; const list = sel(), crops = S.planCrops(s, plan), names = [...new Set(list.map(p => p.crop))];
        right.appendChild(el('div', 'plan-step', `<b>2</b> ${list.length ? 'Click what it should grow' : 'Then click what it should grow'}`));
        const box = el('div', 'plan-box' + (list.length ? '' : ' dim')); right.appendChild(box);
        box.appendChild(el('div', 'plan-now', !list.length ? 'Nothing picked yet.' : `<b>${list.length} ${list.length === 1 ? 'planter' : 'planters'}</b> · ${list.reduce((a, p) => a + p.beds, 0)} beds · now ${names.map(id => esc(s.species[id]?.name || 'nothing')).join(', ')}${list.every(p => p.paused) ? ', paused' : ''}`));
        const grid = el('div', 'plan-seeds'), seeds = S.planSeeds(s, list), same = names.length === 1 && !list.some(p => p.paused) ? names[0] : null;
        for (const e of seeds) { const sp = s.species[e.species], sl = this.pslot({ kind: 'crop', species: e.species, qty: 1 }, s.species), cell = el('div', 'plan-seed' + (e.species === same ? ' on' : '') + (list.length && !e.store ? ' far' : '')); cell.append(sl, el('div', 'plan-name', esc(sp.name)), el('div', 'plan-qty', list.length ? (e.store ? `${e.store} seeds` : `${e.else} elsewhere`) : `${e.store + e.else} seeds`)); cell.title = list.length && !e.store ? 'Not in a chest on their power line yet: put the seeds in one. Until then they keep sowing what they have.' : sp.name; if (list.length) cell.onclick = () => { done(S.setPlanCrop(s, list, e.species)); if (!e.store) this.toast('Its seeds aren\'t in a chest on their power line yet: put them in one'); }; grid.appendChild(cell); }
        if (!seeds.length) grid.appendChild(el('div', 'muted', 'You have no seeds. The seed rack makes them from crops.')); box.appendChild(grid);
        const acts = el('div', 'plan-acts'); if (list.length) { const all = list.every(p => p.paused), b = el('button', 'small', all ? 'Sow again' : 'Pause sowing'); b.onclick = () => done(S.setPlanPaused(s, list, !all)); acts.appendChild(b); const n = el('button', 'small', 'Pick none'); n.onclick = () => { this.planSel.clear(); paint(); side(); }; acts.appendChild(n); } box.appendChild(acts);
        if (list.some(p => p.was)) box.appendChild(el('div', 'pc-note', 'Changing over: each bed takes the new crop when it comes free. A regrowing plant makes way after its next picking. Until there is new seed, the old is sown.'));
        else if (list.length && list.every(p => p.paused)) box.appendChild(el('div', 'pc-note', 'Paused: what grows is still picked, no bed is sown, and everything else runs on.'));
        right.appendChild(el('div', 'pc-sec', 'Growing now · click to pick all of it'));
        for (const R of crops) { const sp = s.species[R.species], r = el('div', 'plan-crop' + (R.planters.length && R.planters.every(p => this.planSel.has(key(p))) ? ' on' : '')), low = R.seeds < Math.max(4, R.planters.length * 2); r.append(itemIcon({ kind: 'crop', species: R.species, qty: 1 }, s.species, 32), el('div', 'grow', `<b>${esc(sp.name)}</b><br><span class="muted">${R.beds} beds · ${R.planters.length} ${R.planters.length === 1 ? 'planter' : 'planters'}${R.paused ? ` · ${R.paused === R.planters.length ? 'paused' : R.paused + ' paused'}` : ''}</span>`), el('div', 'plan-left-n' + (low && !sp.genome.regrow && !R.paused ? ' low' : ''), `${R.seeds}<br><span>seeds left</span>`)); r.onclick = () => { this.planSel = new Set(R.planters.map(key)); paint(); side(); g.sound.play('ui'); }; right.appendChild(r); }
      };
      c.onmousedown = e => { const p = at(e); drag = true; if (!e.shiftKey && !(p && this.planSel.has(key(p)) && this.planSel.size === 1)) this.planSel.clear(); else if (p && !e.shiftKey) { this.planSel.clear(); paint(); side(); return; } if (p) { this.planSel.add(key(p)); g.sound.play('ui'); } paint(); side(); };
      c.onmousemove = e => { const p = at(e); if (drag && e.buttons && p && !this.planSel.has(key(p))) { this.planSel.add(key(p)); paint(); side(); } if (!e.buttons) drag = false; if (over !== p) { over = p; c.style.cursor = p ? 'pointer' : 'default'; paint(); } };
      c.onmouseleave = () => { over = null; paint(); };
      paint(); side();
    }, 'plan');
    this.openPanel.watch = () => JSON.stringify([Math.floor(s.minutes / 20), s.planRev]);
  }
  // Build 252: the fridge and the freezer: what is on the shelves, how each dough is coming on, your own food to put in
  // Build 307: four Generator IIIs in a square, and the crew who can make them one Power Station
  openGenSquare(x, y) {
    const s = this.state, g = this.game, o = s.world.tiles[y * s.world.w + x].obj, sq = S.genSquare(s, x, y); if (!sq) return; const T = CONFIG.power.station, G3 = CONFIG.power.generator.tiers[2];
    this.show('Generator III', body => {
      const done = r => { if (r?.msg) this.toastRes(r); if (r?.ok) g.save(); this.refresh(); };
      const top = el('div', 'kt-top'); top.appendChild(this.stationArt(() => powerStationSprite(1), 3)); const r = el('div', 'grow'); top.appendChild(r); body.appendChild(top);
      r.appendChild(el('div', 'muted', `Four Generator IIIs stand in a square. The crew can build them into one Power Station overnight, on the same four tiles: ${T.power} power on up to ${T.fuelPerDay} cans a night, where the four make ${G3.power * 4} on ${G3.fuelPerDay * 4}. Their fuel goes into it, and line on or beside any of its sides connects.`));
      this.bigBookSection(r, sq, 'station', done);
      body.appendChild(el('div', 'pc-sec', 'This generator'));
      const row = el('div', 'pc-row'); row.innerHTML = `<span>${o.off ? 'Switched off' : 'Running'}</span><span>${S.fuelText(S.fuelOf(o))} / ${S.fuelTank(o)} cans</span>`; body.appendChild(row);
      const sw = el('button', 'small', o.off ? 'Switch on' : 'Switch off'); sw.onclick = () => done(S.toggleGenerator(s, x, y)); body.appendChild(sw);
    }, 'gensquare');
  }
  // Build 308: the crew's move, for anything four tiles big
  bigMoveSection(body, x, y, done) {
    const s = this.state, g = this.game, c = s.crew, kind = S.bigKind(S.bigAt(s, x, y)?.o);
    body.appendChild(el('div', 'pc-sec', 'Moving it'));
    if (c?.job === 'move' && c.from.x === x && c.from.y === y) { body.appendChild(el('div', 'muted', 'The crew moves it tonight.')); const b = el('button', 'small', `Cancel: ${formatMoney(c.fee)} back`); b.onclick = () => done(S.cancelCrew(s)); body.appendChild(b); }
    else if (c) body.appendChild(el('div', 'pc-note', 'The crew is booked for another job tonight.'));
    else { body.appendChild(el('div', 'muted', `Too big to lift. The crew moves it overnight for ${formatMoney(S.bigMoveFee(kind))}: take their plan, then click where its top-left corner should go${kind === 'tower' || kind === 'bigtank' ? ' (on pipe)' : ''}. It is off for that night.`)); const b = el('button', 'small', "Take the crew's plan"); b.onclick = () => { const q = S.takeStationPlan(s, x, y); if (q.msg) this.toastRes(q); if (q.ok) { g.save(); this.closePanel(); } }; body.appendChild(b); }
  }
  // Build 308: the crew's booking, for four of a kind in a square
  bigBookSection(r, sq, kind, done) {
    const s = this.state, c = s.crew, here = c?.job === 'build' && (c.kind || 'station') === kind && c.x === sq.x && c.y === sq.y;
    if (here) { r.appendChild(el('div', 'pc-row', '<span>The crew</span><span><b>comes tonight</b></span>')); const b = el('button', 'small', `Cancel: ${formatMoney(c.fee)} back`); b.onclick = () => done(S.cancelCrew(s)); r.appendChild(b); }
    else if (c) r.appendChild(el('div', 'pc-note', 'The crew is booked for another job tonight.'));
    else { const b = el('button', 'primary', `Book the crew · ${formatMoney(S.bigFee(kind))}`); b.disabled = s.money < S.bigFee(kind); b.onclick = () => done(S.bookBig(s, sq.x, sq.y, kind)); r.appendChild(b); }
  }
  // Build 786: four water tanks in a square: the crew builds them into one overnight; and the big tank's own panel
  drinkRow(r, x, y) { const s = this.state, b = el('button', 'small', 'Drink'); b.disabled = (s.world.tiles[y * s.world.w + x]?.obj?.water || 0) < 1; b.onclick = () => { this.closePanel(); const g = this.game; g.startAction('drink', x, y, CONFIG.actions.drinkSeconds); if (g.action) g.action.cistern = true; }; r.appendChild(b); }
  openTankSquare(x, y) {
    const s = this.state, g = this.game, sq = S.tankSquare(s, x, y); if (!sq) return; const T = CONFIG.clean.bigtank, C = CONFIG.clean.cistern;
    this.show('Water tank', body => {
      const done = r => { if (r?.msg) this.toastRes(r); if (r?.ok) g.save(); this.refresh(); };
      const top = el('div', 'kt-top'); top.appendChild(this.stationArt(() => bigTankSprite(6, true), 3)); const r = el('div', 'grow'); top.appendChild(r); body.appendChild(top);
      r.appendChild(el('div', 'muted', `Four water tanks stand in a square. The crew can build them into one ${T.name} overnight, on the same four tiles: ${T.holds.toLocaleString()} L, where the four hold ${(C.holds * 4).toLocaleString()}, and ${T.boost} more pressure past it, where one tank adds ${C.boost}. The water in them goes into it, and it needs pipe under only one of its tiles.`));
      this.bigBookSection(r, sq, 'bigtank', done); this.drinkRow(r, x, y);
    }, 'tanksquare');
  }
  openBigTank(x, y) {
    const s = this.state, g = this.game, st = S.bigAt(s, x, y); if (!st || !S.isBigTank(st.o)) return; const T = CONFIG.clean.bigtank; x = st.x; y = st.y;
    this.show(T.name, body => {
      const o = s.world.tiles[y * s.world.w + x]?.obj; if (!S.isBigTank(o)) { body.appendChild(this.uiEmpty('The tank is gone.')); return; }
      const done = r => { if (r?.msg) this.toastRes(r); if (r?.ok) g.save(); this.refresh(); }, src = S.tankFeed(s, x, y), clean = S.cisternClean(o);
      const top = el('div', 'kt-top'); top.appendChild(this.stationArt(() => bigTankSprite(Math.min(8, Math.ceil((o.water || 0) / T.holds * 8)), clean), 3)); const r = el('div', 'grow'); top.appendChild(r); body.appendChild(top);
      const row = (a, b) => { const d = el('div', 'pc-row'); d.innerHTML = `<span>${a}</span><span>${b}</span>`; r.appendChild(d); };
      row('Holds', `<b>${Math.floor(o.water || 0).toLocaleString()}</b> / ${T.holds.toLocaleString()} L`); row('Water', clean ? 'clean' : 'brackish'); row('Pressure past it', !src ? 'none: no water reaches its pipe' : S.tankOpen(o) ? `+${T.boost}` : `none until it holds ${CONFIG.clean.cistern.reserve} L`); row('Fills from', src ? (src.F != null ? 'the filter, and the rain' : 'the line, and the rain') : 'the rain only');
      this.drinkRow(r, x, y); this.bigMoveSection(body, x, y, done);
    }, 'bigtank');
  }
  // Build 414: four water filters in a square: the crew builds them into a Filtration plant overnight
  openFilterSquare(x, y) {
    const s = this.state, g = this.game, sq = S.filterSquare(s, x, y); if (!sq) return; const T = CONFIG.clean.plant, D = CONFIG.clean.desal;
    this.show('Water filter', body => {
      const done = r => { if (r?.msg) this.toastRes(r); if (r?.ok) g.save(); this.refresh(); };
      const top = el('div', 'kt-top'); top.appendChild(this.stationArt(() => plantSprite(true, 1), 3)); const r = el('div', 'grow'); top.appendChild(r); body.appendChild(top);
      r.appendChild(el('div', 'muted', `Four filter tiles stand in a square: single filters, or twins. The crew can build them into one ${T.name} overnight, on the same four tiles: ${T.lph} L an hour, where four single filters give ${D.lph * 4}. Enough for the whole farm, and it drinks through the pipe under any one of its tiles.`));
      this.bigBookSection(r, sq, 'plant', done);
    }, 'filtersquare');
  }
  // Build 620: two water filters side by side: the crew builds them into a Twin filter overnight, the midpoint to the plant
  openFilterPair(x, y) {
    const s = this.state, g = this.game, sq = S.filterPair(s, x, y); if (!sq) return; const T = CONFIG.clean.twin, D = CONFIG.clean.desal;
    this.show('Water filter', body => {
      const done = r => { if (r?.msg) this.toastRes(r); if (r?.ok) g.save(); this.refresh(); };
      const top = el('div', 'kt-top'); top.appendChild(this.stationArt(() => twinSprite(true, 1, 'h'), 3)); const r = el('div', 'grow'); top.appendChild(r); body.appendChild(top);
      r.appendChild(el('div', 'muted', `Two water filters stand side by side. The crew can build them into one ${T.name} overnight, on the same two tiles: ${T.lph} L an hour, where the two give ${D.lph * 2}. It drinks through the pipe under either tile. Two more filters beside it in a square, or two twins, and the crew builds a ${CONFIG.clean.plant.name}.`));
      this.bigBookSection(r, sq, 'twin', done);
    }, 'filterpair');
  }
  openEngSquare(x, y) {
    const s = this.state, g = this.game, o = s.world.tiles[y * s.world.w + x].obj, sq = S.engineSquare(s, x, y); if (!sq) return; const T = CONFIG.pump.tower, E3 = CONFIG.pump.tiers[2];
    this.show('Engine', body => {
      const done = r => { if (r?.msg) this.toastRes(r); if (r?.ok) g.save(); this.refresh(); };
      const top = el('div', 'kt-top'); top.appendChild(this.stationArt(() => waterTowerSprite(1), 3)); const r = el('div', 'grow'); top.appendChild(r); body.appendChild(top);
      r.appendChild(el('div', 'muted', `Four Engines stand in a square. The crew can build them into one Water Tower overnight, on the same four tiles: ${T.head} tiles of flow on ${T.fuelPerDay} cans a night, where the four give ${E3.head * 4} on ${E3.fuelPerDay * 4}. Their fuel goes into it, and it joins the pipe where the water first reaches it.`));
      this.bigBookSection(r, sq, 'tower', done);
      const row = el('div', 'pc-row'); row.innerHTML = `<span>This engine</span><span>${S.fuelText(S.fuelOf(o))} / ${S.fuelTank(o)} cans</span>`; body.appendChild(row);
    }, 'engsquare');
  }
  openTower(x, y) {
    const s = this.state, g = this.game, st = S.waterTowerAt(s, x, y); if (!st) return; const o = st.o, T = CONFIG.pump.tower; x = st.x; y = st.y;
    this.show(T.name, body => {
      const done = r => { if (r?.msg) this.toastRes(r); if (r?.ok) g.save(); this.refresh(); };
      const on = S.pumpInFlow(s, x, y), top = el('div', 'kt-top'); top.appendChild(this.stationArt(() => waterTowerSprite(on ? 1 : 0), 3)); const r = el('div', 'grow'); top.appendChild(r); body.appendChild(top);
      const f = S.fuelOf(o), row = (a, b) => { const d = el('div', 'pc-row'); d.innerHTML = `<span>${a}</span><span>${b}</span>`; r.appendChild(d); };
      row('Adds', `${T.head} tiles of flow`); row('Now', !S.pumpWet(s, x, y) ? 'dry: no fed pipe under it' : !f ? 'no fuel' : on ? '<b>running</b>' : 'idle'); row('Tank', `${S.fuelText(f)} / ${S.fuelTank(o)} cans`); row('Burns', `${T.fuelPerDay} cans a night while the water reaches it`);
      this.bigMoveSection(body, x, y, done);
    }, 'wtower');
  }
  openStation(x, y) {
    const s = this.state, g = this.game, st = S.stationAt(s, x, y); if (!st) return; const o = st.o, T = CONFIG.power.station; x = st.x; y = st.y;
    this.show(T.name, body => {
      const done = r => { if (r?.msg) this.toastRes(r); if (r?.ok) g.save(); this.refresh(); };
      const top = el('div', 'kt-top'); top.appendChild(this.stationArt(() => powerStationSprite(S.generatorLive(s, x, y) ? 1 : 0), 3)); const r = el('div', 'grow'); top.appendChild(r); body.appendChild(top);
      const f = S.fuelOf(o), burn = S.generatorBurn(s, x, y), sh = S.genShares(s, x, y), drawn = Math.round(sh.reduce((a, q) => a + q.draw, 0) * 10) / 10;
      const row = (a, b) => { const d = el('div', 'pc-row'); d.innerHTML = `<span>${a}</span><span>${b}</span>`; r.appendChild(d); };
      row('Makes', `${T.power} power`); row('Drawn now', o.off ? 'switched off' : !S.genFed(s, x, y, o) ? 'no fuel' : `<b>${drawn}</b> on ${sh.length} ${sh.length === 1 ? 'line' : 'lines'}`); row('Tank', `${S.fuelText(f)} / ${S.fuelTank(o)} cans`); row('Burns', `${S.fuelText(burn)} a night at this load`); { const b = S.genBattery(s, x, y); if (b) row('Battery', `${Math.round(S.chargeOf(b))} / ${S.batteryHolds()} kWh: it pays first`); }   // Build 358
      const sw = el('button', 'small', o.off ? 'Switch on' : 'Switch off'); sw.onclick = () => done(S.toggleGenerator(s, x, y)); r.appendChild(sw);
      if (sh.length > 1) { body.appendChild(el('div', 'pc-sec', 'Its lines · each gets what it draws')); sh.forEach((q, i) => { const d = el('div', 'pc-row'); d.innerHTML = `<span>Line ${i + 1}</span><span>draws ${Math.round(q.draw * 10) / 10} of ${Math.round(q.give * 10) / 10}</span>`; body.appendChild(d); }); }
      this.bigMoveSection(body, x, y, done);
    }, 'station');
  }
  openCold(x, y) {
    const s = this.state, g = this.game, o = s.world.tiles[y * s.world.w + x].obj; if (!S.COLD.includes(o?.kind)) return; const fr = o.kind === 'fridge', C = CONFIG.kitchen[o.kind], nm = fr ? 'Fridge' : 'Freezer';
    this.show(nm, body => {
      const done = (r, snd = 'fridge') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
      const on = S.coldOn(s, x, y), top = el('div', 'kt-top'); top.appendChild(this.stationArt(() => bakeryLook(S, s, o, 0), 5)); const r = el('div', 'grow'); top.appendChild(r); body.appendChild(top);
      r.appendChild(el('div', 'muted', fr ? 'For dough: put a shaped tray in at night, a little over half risen. It goes on rising at a fifth of the pace and tastes better for every hour, up to eight. Bread keeps twice as long in it.' : `Nothing in it ages. Food out of it thaws in ${C.thaw / 60} hours, wherever it is: then it can be cut, baked or sold.`));
      r.appendChild(el('div', o.off || on ? 'pc-row' : 'pc-note warn', o.off ? 'Switched off' : on ? `${C.power} power, day and night` : 'No power: it is warming up. It needs a generator on the line under it.'));
      { const b = el('button', 'small', o.off ? 'Switch on' : 'Switch off'); b.onclick = () => done(S.toggleMachine(s, x, y), 'switch'); r.appendChild(b); }
      body.appendChild(el('div', 'pc-sec', `On the shelves · ${S.coldCount(o)} / ${o.slots.length} · click to take, right-click for one`));
      const grid = el('div', 'kt-shelves ' + o.kind); o.slots.forEach((it, i) => { const sl = this.pslot(it, s.species, { hover: true }); if (it) { sl.onclick = () => done(S.outOfCold(s, x, y, i)); sl.oncontextmenu = e => { e.preventDefault(); done(S.outOfCold(s, x, y, i, 1)); }; } grid.appendChild(sl); }); body.appendChild(grid);
      const doughs = o.slots.filter(it => it?.kind === 'tray'); if (fr && doughs.length) { body.appendChild(el('div', 'pc-sec', 'Dough in the cold')); for (const it of doughs) { const d = it.dough, B = S.breadOf(d), rate = S.coldRise(d), p = d.proof || 0, row = el('div', 'kt-dough'); row.innerHTML = `<b>${esc(it.name)}</b><div class="kt-done rise${p > 110 ? ' hot' : p >= B.proof[0] && p <= B.proof[1] ? ' set' : ''}"><i class="win" style="left:${B.proof[0] / 1.5}%;width:${(B.proof[1] - B.proof[0]) / 1.5}%"></i><b style="width:${Math.min(100, p / 1.5)}%"></b></div><span>${!d.yeast ? 'no yeast' : `${S.riseWord(p)}, ${Math.floor(p)}%`}${rate && on && p < B.proof[0] ? ` · ready in ${Math.ceil((B.proof[0] - p) / rate / 60)} h` : rate && on && p < 110 ? ` · too far in ${Math.ceil((110 - p) / rate / 60)} h` : ''}${d.cold ? ` · ${Math.floor(d.cold / 60)} h cold` : ''}</span>`; body.appendChild(row); } }
      this.pocketGrid(body, 'Your food · click to put the stack in', it => S.coldTakes(it), i => done(S.intoCold(s, x, y, i)), 'No cooked food or dough in your pockets.');
    }, 'cold');
    this.openPanel.watch = () => JSON.stringify([o.off, S.coldOn(s, x, y), o.slots.map(it => it && [it.kind, it.qty, Math.floor(it.dough?.proof || 0), !!it.fz]), Math.floor(s.minutes / 60), s.inventory.slots.map(it => it && it.kind + it.qty)]);
  }
  // Build 251: the cutting board. The bread lies big on the board; the knife follows the mouse and a click cuts where it is
  openCakeTable(x, y) { const at = () => this.state.world.tiles[y * this.state.world.w + x]?.obj; if (at()?.kind !== 'caketable') return; if (this.deco?.boxed) this.deco = null; this.show('Decorating table', body => drawCakeTable(this, body, x, y), 'caketable'); this.openPanel.watch = () => JSON.stringify([S.cakeOn(at()), this.state.inventory.slots.map(it => it?.kind === 'layer' ? it.qty : 0)]); }   // Build 835
  openCutboard(x, y) {
    const s = this.state, g = this.game; let o = s.world.tiles[y * s.world.w + x].obj; if (o?.kind !== 'cutboard') return;
    const board = () => { const b = s.world.tiles[y * s.world.w + x]?.obj; if (b?.kind === 'cutboard') o = b; return o; };   // Build 292: the board as it is now (a guest's farm is sent afresh)
    this.show('Cutting board', body => {
      board(); const done = (r, snd) => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); }, move = (name, args, snd) => this.cz(name, [x, y, ...args], r => done(r, snd), 'S');
      if (o.pie) return this.pieBoard(body, o, move);   // Build 294: a pie being filled
      const ban = el('div', 'kt-ban'); body.appendChild(ban);
      const c = document.createElement('canvas'); c.width = CUT_W; c.height = CUT_H; c.className = 'kt-cut'; body.appendChild(c); const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
      const hint = el('div', 'kt-state'), acts = el('div', 'kt-acts row'), take = el('button', 'primary'), back = el('button', null, 'Put it back in its bag'); body.append(hint, acts); acts.append(take, back);
      take.onclick = () => move(o.chop ? 'takeChopped' : 'takeSlices', [], 'scoop'); back.onclick = () => move('offBoard', [], 'rackPlace');
      let mouse = null, cut = null, seenCuts = -1; const crumbs = [];
      const spot = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * CUT_W / r.width, (e.clientY - r.top) * CUT_H / r.height]; };
      const aim = () => { if (!o.bread || !mouse) return null; if (o.bread.dish === 'cheese') { const A = cheeseAim(o, mouse); return A && S.cheeseCuts(o, A.k) ? A : null; } for (const P of cutLayout(o)) if (P.len > 1 && mouse[0] >= P.x - 2 && mouse[0] < P.x + P.w + 2 && mouse[1] > 14) { const w = Math.max(1, Math.min(P.len - 1, Math.round((mouse[0] - P.x) / P.unit))); return { ...P, cutW: w, cx: P.x + w * P.unit }; } return null; };
      c.onmousemove = e => { mouse = spot(e); }; c.onmouseleave = () => { mouse = null; };
      let overI = -1, dip = 0; const chopping = e => { if (!o.chop) return; const i = chopSpots(o).findIndex(P => Math.abs(mouse[0] - P.x - 8) < 9 && Math.abs(mouse[1] - P.y - 8) < 12); if (i === overI) return; overI = i; if (i < 0 || !(e.buttons & 1)) return; hit(i); }, hit = i => this.cz('chopAt', [x, y, i], r => { if (!r.ok) return; dip = performance.now(); g.sound.play('chop'); const P = chopSpots(o)[i]; for (let k = 0; k < 4; k++) crumbs.push({ c: P.c, x: P.x + 8 + (Math.random() - 0.5) * 8, y: P.y + 8, vx: (Math.random() - 0.5) * 0.8, vy: -0.5 - Math.random() * 0.4, base: P.y + 14 + Math.random() * 3 }); label(); if (S.chopDone(o) === o.chop.cuts.length) g.save(); }, 'S');
      c.onmousedown = e => { if (!o.chop) return; mouse = spot(e); overI = -1; chopping({ buttons: 1 }); }; c.addEventListener('mousemove', e => { mouse = spot(e); chopping(e); });
      c.onclick = e => { if (o.chop) return; mouse = spot(e); const A = aim(); if (!A || cut) return; cut = { A, t: performance.now() }; g.sound.play('knife'); };
      const label = () => {
        if (o.chop) { const n = S.chopDone(o), all = o.chop.cuts.length, fresh = o.chop.cuts.filter(k => !k).length; const by = [1, 2, 3].map(z => [z, o.chop.cuts.filter(k => S.cutSize(k) === z).length]).filter(([, m]) => m).map(([z, m]) => `${m} ${['', 'in chunks', 'diced', 'fine'][z]}`).join(', '); ban.innerHTML = `<b>${esc(s.species[o.chop.species]?.name || 'Crops')}</b><span>${n} of ${all} chopped${by ? ` · ${by}` : ''}</span>`; take.textContent = n ? `Take ${n} chopped` : 'Take the chopped'; take.disabled = !n; back.textContent = 'Take back the whole ones'; back.style.display = fresh ? '' : 'none'; acts.style.display = ''; hint.textContent = (n === all ? 'All chopped. Sweep again to cut them finer. ' : 'Hold the mouse down and sweep across them. ') + 'Two passes cut chunks, four dice them, six chop them fine: the finer, the quicker it gives its taste to a soup.'; return; }
        const wheel = o.bread?.dish === 'cheese'; back.textContent = wheel ? 'Take the wheel back' : 'Put it back in its bag'; const n = S.toTake(o), cuts = S.cutsIn(o), B = o.bread;
        ban.innerHTML = B ? `<span class="kt-g g${B.grade}">${S.GRADES[B.grade].word}</span> <b>${esc(B.name)}</b><span>${cuts && wheel && !n ? 'cut it into wedges' : cuts ? `${n} ${wheel ? (n === 1 ? 'wedge' : 'wedges') : n === 1 ? 'piece' : 'pieces'} to take` : 'not cut yet'}</span>` : '<b>An empty board</b><span>Bread or cheese to cut, or crops to chop</span>';
        take.textContent = wheel ? (n ? `Take ${n === 1 ? 'the wedge' : `the ${n} wedges`}` : 'Take the wedges') : n ? `Take ${n === 1 ? 'the piece' : `the ${n} pieces`}` : 'Take the slices'; take.disabled = !n; back.style.display = B && !cuts ? '' : 'none'; acts.style.display = B ? '' : 'none';
        const A = aim(), food = w => `${S.pieceWord(B.dish, w).toLowerCase()} <b class="up">+${Math.min(100, S.sliceFood(S.pieceOf(B, w)))} food</b>`;
        hint.innerHTML = !B ? 'Click some bread, cheese or crops below to put them on the board.' : wheel ? ((o.parts[0] || []).every(([, w]) => w === 1) ? `Eight wedges a wheel, <b class="up">+${S.sliceFood(S.pieceOf(B, 1))} food</b> each.` : `Click the wheel to cut straight across it. Four cuts make eight wedges, <b class="up">+${S.sliceFood(S.pieceOf(B, 1))} food</b> each.`) : A && !cut ? `${food(A.cutW)} <span class="muted">|</span> ${food(A.len - A.cutW)}` : 'Click along the bread to cut it there. Thin or thick is up to you: the thicker the piece, the more it fills.';
      };
      const paint = now => {
        if (!c.isConnected) return; board(); { const n = S.cutsIn(o); if (n !== seenCuts) { seenCuts = n; label(); } } const A = aim(); let k = null;   /* Build 820: a guest's cut comes back a moment later: the words follow the picture */
        if (cut) { k = Math.min(1, (now - cut.t) / 340); if (k > 0.75 && !cut.did) { cut.did = true; const { A: a } = cut; this.cz(a.cheese ? 'cutCheese' : 'cutBread', a.cheese ? [x, y, a.k] : [x, y, a.b, a.p, a.cutW], () => { g.save(); label(); }, 'S'); for (let i = 0; i < 9; i++) crumbs.push({ x: a.cx + (Math.random() - 0.5) * 6, y: a.base - Math.random() * 10, vx: (Math.random() - 0.5) * 0.5, vy: -0.4 - Math.random() * 0.5, base: a.base + 2 + Math.random() * 3, t: 0 }); label(); } if (k >= 1) cut = null; }
        for (const m of crumbs) if (m.y < m.base || m.vy < 0) { m.x += m.vx; m.y += m.vy; m.vy += 0.09; } if (crumbs.length > 60) crumbs.splice(0, crumbs.length - 60);
        drawCutScene(ctx, o, { aim: cut ? null : A, knife: cut ? [cut.A.cx, cut.A.top, k] : mouse ? (o.chop ? [mouse[0], mouse[1] - 14, now - dip < 110 ? 0.5 : null, true] : [A ? A.cx : mouse[0], A ? A.top : 24, null]) : null, crumbs: o.bread || o.chop ? crumbs : [], species: o.chop ? s.species[o.chop.species] : null });
        requestAnimationFrame(paint);
      };
      label(); paint(performance.now()); c.addEventListener('mousemove', label); c.addEventListener('mouseleave', label);
      if (!S.onBoard(o) || (o.chop && o.chop.cuts.length < CONFIG.kitchen.chop.batch)) this.pocketGrid(body, o.chop ? `Add more · a click puts one on, shift-click as many as fit (${CONFIG.kitchen.chop.batch} at most)` : `Your bread, cheese, crops and pastry · a click puts one crop on, shift-click as many as fit (${CONFIG.kitchen.chop.batch} at most)`, it => o.chop ? it.kind === 'crop' && it.species === o.chop.species && (it.q || 0) === o.chop.q : S.boardTakes(it), (i, it, e) => move('putOnBoard', [i, e?.shiftKey ? 99 : 1], 'rackPlace'), o.chop ? 'No more of it in your pockets.' : 'No bread or crops in your pockets.');   // Build 326
    }, 'cutboard');
    this.openPanel.watch = () => JSON.stringify([!!o.bread, o.chop?.cuts.length, s.inventory.slots.map(it => it && it.kind + it.qty)]);
  }
  // Build 294: filling a pie on the cutting board. The pies as they stand; how wet the filling is against the lids; the lid;
  // what is in it (click to take back); your crops, chopped crops and jam to fill it with; then close it onto its tray
  pieBoard(body, o, move) {
    const s = this.state, pie = o.pie, F = S.fillingOf(s, pie), C = CONFIG.kitchen.pie, want = S.fillWanted(pie.dough), lidNow = pie.lid || 'closed';
    const J = S.judgePie(s, { ...pie.dough, pie: { fill: pie.fill, jam: pie.jam, sugar: pie.sugar || 0, sugs: pie.sugs, lid: lidNow } }), pies = S.piesOf(pie.dough);
    body.appendChild(el('div', 'kt-ban', F.units ? `<span class="kt-g g${J.grade}">${S.GRADES[J.grade].word}</span> <b>${esc(J.name)}</b><span>${J.pies} ${J.pies === 1 ? 'pie' : 'pies'} · ${formatMoney(J.each)} each</span>` : `<b>Pastry for ${pies} ${pies === 1 ? 'pie' : 'pies'}</b><span>fill it from your pockets</span>`));
    const two = el('div', 'kt-row pie'), left = el('div', 'kt-left'), right = el('div', 'kt-right'); two.append(left, right); body.appendChild(two);   // Build 815: side by side, so it fits
    const c = document.createElement('canvas'); c.width = CUT_W; c.height = CUT_H; c.className = 'kt-cut'; left.appendChild(c); const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; drawCutScene(ctx, o, {});
    { const r = Math.min(1, (pie.dough.rest || 0) / CONFIG.kitchen.fridge.coldMins); right.appendChild(el('div', r >= 1 ? 'pc-note' : 'muted', r >= 1 ? 'The pastry has rested a night in the cold: it bakes up finer.' : r > 0 ? `The pastry has rested ${Math.round((pie.dough.rest || 0) / 60)} h in the cold: a night (${Math.round(CONFIG.kitchen.fridge.coldMins / 60)} h) bakes it up finer.` : 'Rest the pastry a night in a fridge before you fill it and it bakes up finer.')); }   // Build 301
    // the filling: how full, and how wet against the lids
    const fullBar = el('div', 'kt-done'); fullBar.innerHTML = `<b style="width:${Math.min(100, F.units / Math.max(1, want) * 100)}%"></b>`; left.appendChild(el('div', 'pc-row', `<span>Filling</span><span>${F.units} of ${want}${F.units >= want ? ' · full' : ''}</span>`)); left.appendChild(fullBar);
    if (F.units) {
      const bands = [[0, C.bands[0], 'Dry'], [C.bands[0], C.bands[1], 'Juicy'], [C.bands[1], C.soggy, 'Very juicy'], [C.soggy, 1, 'Soggy']], wet = el('div', 'pie-wet');   // Build 299: how juicy, and where it soaks the pastry
      wet.innerHTML = bands.map(([a, b, w], i) => `<i class="b${i}${F.wet >= a && (F.wet < b || i === 3) ? ' on' : ''}" style="left:${a * 100}%;width:${(b - a) * 100}%">${w}</i>`).join('') + `<b style="left:calc(${Math.min(100, F.wet * 100)}% - 2px)"></b>`;
      left.appendChild(el('div', 'pc-row', `<span>How juicy</span><span>${S.wetWord(F.wet)}${F.wet > C.soggy || F.watery > C.wateryShare ? ' · it will soak the pastry' : ''}</span>`)); left.appendChild(wet);
      const lids = el('div', 'kt-heat'); for (const k of S.LID_ORDER) { const L = S.LIDS[k], b = el('button', pie.lid === k ? 'primary small' : 'small', L.name); b.title = L.says; b.onclick = () => move('setLid', [k], 'ui'); lids.appendChild(b); } right.appendChild(el('div', 'pc-sec', 'Lid · your choice: the look, the name, and how fast it bakes')); right.appendChild(lids);
      if (pie.lid) right.appendChild(el('div', 'muted', S.LIDS[pie.lid].says + '.'));
      right.appendChild(el('div', 'kt-score', `<div class="pc-row"><span>Raw, at full price</span><span>${formatMoney(J.raw)}</span></div><div class="pc-row"><span>Baked well, at ×${J.mult}</span><span><b>${formatMoney(J.total)}</b></span></div>${gradeLadder(C.mults, J.grade)}`));   /* Build 767 */
      right.appendChild(el('div', 'kt-state', esc(J.note)));
    }
    // what is in it: click a pile to take it back
    if (F.units) { const row = el('div', 'pslots'); pie.fill.forEach((p, i) => { const sl = this.pslot(S.ingItem(s, p), s.species, { hover: true }); sl.title = 'Click to take it back'; sl.onclick = () => move('unfillPie', ['fill', i], 'rackPlace'); row.appendChild(sl); }); pie.jam.forEach((j, i) => { const sl = this.pslot(j, s.species, { hover: true }); sl.title = 'Click to take it back (into an empty jar)'; sl.onclick = () => move('unfillPie', ['jam', i], 'rackPlace'); row.appendChild(sl); }); for (const zk of S.sugarItems(s, pie.sugs, pie.sugar || 0)) { const sl = this.pslot(zk, s.species, { hover: true }); sl.title = 'Click to take a spoon back'; sl.dataset.hold = 1; sl.onclick = () => move('unfillPie', ['sugar', 0], 'rackPlace'); row.appendChild(sl); } left.appendChild(el('div', 'pc-sec', 'In it · click to take back')); left.appendChild(row); }
    // to fill it with: a click puts one in, shift-click all you can; hold to go on
    left.appendChild(el('div', 'pc-sec', 'Fill it with · crops, chopped crops, jam or sugar (shift-click: all that fits)')); const grid = el('div', 'pslots'); let any = false;
    s.inventory.slots.forEach((it, i) => { if (!it || !(S.isIngredient(it) || it.kind === 'sugar' || (it.kind === 'dish' && it.dish === 'jam'))) return; any = true; const sl = this.pslot(it, s.species, { hover: true }); sl.dataset.hold = 1; sl.onclick = e => move('fillPie', [i, e?.shiftKey ? 99 : 1], 'rackPlace'); grid.appendChild(sl); });
    if (!any) grid.appendChild(el('div', 'muted', 'No crops, chopped crops or jam in your pockets.')); left.appendChild(grid);
    const acts = el('div', 'kt-acts row'), close = el('button', 'primary', !F.units ? 'Fill it first' : !pie.lid ? 'Pick a lid' : `Close ${pies === 1 ? 'it' : 'them'}: onto the tray`); close.disabled = !F.units || !pie.lid; close.onclick = () => move('closePie', [], 'rackPlace');
    const off = el('button', null, 'Off the board, as it is'); off.onclick = () => move('offBoard', [], 'rackPlace'); acts.append(close, off); right.appendChild(acts);
  }
  // Build 248: the bakery's panels. A big picture of the station, as it stands, leads each of them.
  stationArt(get, scale = 5) { const c = document.createElement('canvas'); c.className = 'kt-art'; const paint = () => { const img = get(); c.width = img.width; c.height = img.height; c.style.width = img.width * scale + 'px'; c.style.height = img.height * scale + 'px'; c.getContext('2d').drawImage(img, 0, 0); }; paint(); c.paint = paint; return c; }
  // the slots of your pockets that a station takes, each put in with a click
  pocketGrid(body, title, want, go, none) {
    const s = this.state; body.appendChild(el('div', 'pc-sec', title)); const grid = el('div', 'pslots'); let any = false;
    s.inventory.slots.forEach((it, i) => { if (!it || !want(it)) return; any = true; const sl = this.pslot(it, s.species, { hover: true }); sl.onclick = e => go(i, it, e); grid.appendChild(sl); });
    if (!any) grid.appendChild(this.uiEmpty(none)); body.appendChild(grid);
  }
  // what a recipe is made of, in words
  mixWords(e) { const s = this.state, M = e.mix; if (!M) return ''; const list = P => (P || []).map(([id, q, c]) => `${q} ${['', 'chopped ', 'diced ', 'finely chopped '][c] || ''}${esc(s.species[id]?.name || '?')}`).join(', '); if (e.dish === 'soup') return `${list(M.crops)}, ${M.water} cups of water, ${M.salt} salt${M.croutons ? `, ${M.croutons} croutons` : ''}; ${['', 'low', 'medium', 'high'][M.heat] || 'medium'} for ${M.mins >= 60 ? `${Math.floor(M.mins / 60)} h ` : ''}${M.mins % 60} min`; if (e.dish === 'jam') return `${list(M.crops)}${M.sugar ? `, ${M.sugar} sugar` : ''}; ${['', 'low', 'medium', 'high'][M.heat] || 'medium'} heat, off at ${M.until}%`; return `${M.flours ? list(M.flours) + ' flour' : `${M.flour} flour`}${M.crops?.length ? `, ${list(M.crops)}` : ''}, ${M.water} water, ${M.salt} salt, ${M.yeast} yeast${M.sugar ? `, ${M.sugar} sugar` : ''}; risen ${M.proof}%, baked ${M.baked}% on ${['', 'low', 'medium', 'high'][M.heat] || 'medium'}`; }
  keepButton(name, small = true) { const s = this.state, g = this.game, e = S.recipeOf(s, name); if (!e) return null; const kept = name[0] === '#' ? !!S.keptAs(s, e) : !!e.kept, b = el('button', small ? (kept ? 'small primary' : 'small') : null, kept ? 'Kept' : small ? 'Keep' : 'Keep this recipe'); b.title = kept ? 'Click to let it go' : 'A machine can be set like a recipe you keep'; b.onclick = ev => { ev.preventDefault(); const r = S.keepRecipe(s, name, !kept); if (r.msg) this.toastRes(r); if (r.ok) { g.sound.play('ui'); g.save(); } this.bookOpen = true; this.refresh(); }; return b; }
  // Build 261: the ones you keep first (for the machines), then the last few you tried
  recipeBook(body, want) {
    const s = this.state, ago = m => (d => d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`)(Math.floor(s.minutes / 1440) - Math.floor(m / 1440)), B = S.ensureKitchen(s).book, names = Object.keys(B).filter(n => want(B[n])), kept = names.filter(n => B[n].kept), made = S.recentBatches(s, want), tried = names.filter(n => !B[n].kept && !made.some(b => b.name === n)), d = document.createElement('details'); d.className = 'cz-how'; d.open = !!this.bookOpen; d.ontoggle = () => { this.bookOpen = d.open; }; d.innerHTML = `<summary>Recipe book · ${kept.length} kept, ${made.length} made lately</summary>`;
    { const known = S.MASTERY_TYPES.filter(t => S.soldOf(s, t) > 0).map(t => `${t === 'icecream' ? 'ice cream' : t}: ${S.masteryWords(s, t)}`); if (known.length) d.appendChild(el('div', 'pc-note', 'Known for · ' + esc(known.join(' · ')))); }   // Build 612: mastery, by dish
    const list = el('div', 'kt-book'), row = n => { const e = S.recipeOf(s, n), r = el('div', 'kt-brow' + (e.kept ? ' kept' : '')); r.appendChild(itemIcon({ kind: 'dish', dish: e.dish, colours: e.colours, tops: e.tops }, s.species, 32)); r.appendChild(el('div', 'grow', `<b>${esc(e.id ? e.name : n)}</b> <span class="kt-g g${e.best}">${S.GRADES[Math.max(0, e.best)].word}</span>${e.id ? ` <span class="muted">${ago(e.last)}${e.auto ? ', by machine' : ''}</span>` : ''}<br><span class="muted">${e.mix ? this.mixWords(e) : esc(e.note || '')}</span>`)); r.appendChild(el('div', 'cat-price', `${e.made} made${e.each ? `<br>${formatMoney(e.each)} each` : ''}`)); const k = this.keepButton(n); if (k) r.appendChild(k); list.appendChild(r); };
    if (kept.length) { list.appendChild(el('div', 'pc-sec', `Kept · ${S.keptRecipes(s).length} / ${CONFIG.kitchen.book.keep}`)); kept.sort().forEach(row); }
    if (made.length) { list.appendChild(el('div', 'pc-sec', 'Made lately · the newest first')); made.forEach(b => row('#' + b.id)); }
    if (tried.length) { list.appendChild(el('div', 'pc-sec', 'Before that · your best of each')); tried.sort((a, b) => (B[b].last || 0) - (B[a].last || 0)).forEach(row); }
    if (!names.length && !made.length) list.appendChild(el('div', 'muted', 'Nothing made yet. What you make is written in here; keep the ones worth making again.'));
    d.appendChild(list); body.appendChild(d);
  }
  // a machine's: the recipes you kept that it could be set like
  likeRow(box, o, x, y) {
    const s = this.state, g = this.game, want = S.likeFor(o.kind); if (!want) return; const names = S.keptRecipes(s, want), made = S.recentBatches(s, want), r = el('div', 'fx-like'); let sel = null, wantBox = null;
    if (names.length || made.length) {   /* Build 793: what you kept, and what you made lately with its own mix; "Copy from" with nothing picked is what the sliders say */
      const opt = (v, t) => `<option value="${esc(v)}"${o.like === v ? ' selected' : ''}>${esc(t)}</option>`, when = b => `${S.GRADES[b.best].word} · ${(b.mix.crops || []).map(([id, q, , k]) => `${q} ${k || s.species[id]?.name || '?'}`).join(', ')}${b.mix.sugar ? `, ${b.mix.sugar} sugar` : ''}`;
      r.appendChild(el('span', null, 'Copy from')); sel = document.createElement('select'); sel.innerHTML = `<option value="">nothing: set by hand</option>${names.length ? `<optgroup label="Recipes you keep">${names.map(n => opt(n, n)).join('')}</optgroup>` : ''}${made.length ? `<optgroup label="Made lately">${made.map(b => opt('#' + b.id, `${b.name} · ${when(b)}`)).join('')}</optgroup>` : ''}`;
      sel.onchange = () => { if (!sel.value) { delete o.like; this.refresh(); return; } const q = S.setLike(s, x, y, sel.value); if (q.ok) { g.sound.play('switch'); g.save(); } this.refresh(); }; r.appendChild(sel); box.appendChild(r);
    }
    const e = S.recipeOf(s, o.like); if (e) { const wants = [...(o.kind === 'mixer' && e.mix.flours ? e.mix.flours.map(([id, q]) => ({ it: S.flourItem(s, { species: id, q: 0, qty: 1 }), q })) : []), ...S.recipeWants(o, e).map(([id, q, c, k]) => ({ it: k ? (k === 'chicken' || k === 'beef' ? { kind: 'meat', species: id, product: k === 'beef' ? 'mince' : 'breast', q: 0, qty: 1 } : { kind: k, species: id, q: 0, qty: 1 }) : c ? S.choppedItem(s, id, 0, 1, s.minutes, c) : { kind: 'crop', species: id, qty: 1 }, q }))]; if (wants.length) { const w = el('div', 'fx-wants'); w.appendChild(el('span', null, 'Send it')); for (const { it, q } of wants) { const c = el('div'); c.append(itemIcon(it, s.species, 26), el('b', null, `×${q}`), el('i', null, esc(s.species[it.species]?.name || ''))); w.appendChild(c); } wantBox = w; box.appendChild(w); } }
    return () => { if (!o.like) { if (sel?.value) sel.value = ''; if (wantBox) { wantBox.remove(); wantBox = null; } } };   // a slider moved: it is your own now
  }
  openMill(x, y) {
    const s = this.state, g = this.game, o = s.world.tiles[y * s.world.w + x].obj; if (o?.kind !== 'mill') return; const M = CONFIG.kitchen.mill;
    const done = r => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play('scoop'); g.save(); } this.refresh(); };
    this.show('Mill', body => {
      const powered = S.machinePowered(s, x, y), top = el('div', 'kt-top'); top.appendChild(this.stationArt(() => bakeryLook(S, s, o, 0))); this.help(`Grain in, flour out, one for one: ${M.perHour} an hour while it has power. Each flour keeps the grain it came from, so a grain you bred makes a flour of its own. A belt that ends at it brings it grain; anything else waits on the belt.`); { const st = el('div', 'grow'); top.appendChild(st); this.uiStats(st, [[`${S.grainIn(o)} / ${M.holds}`, 'grain waiting'], [`${S.flourIn(o)}`, 'flour ground'], [powered ? 'On' : 'Off', 'power', powered ? 'good' : 'warn']]); }   /* Build 560 */ body.appendChild(top);
      const two = el('div', 'kt-parts even'), left = el('div'), right = el('div'); two.append(left, right); body.appendChild(two);
      left.appendChild(el('div', 'pc-sec', `Grain waiting · ${S.grainIn(o)} / ${M.holds}`));
      { const sl = el('div', 'pslots'); if (!o.held?.length) sl.appendChild(this.pslot(null, s.species, { hint: 'empty' })); for (const h of o.held || []) sl.appendChild(this.pslot({ kind: 'crop', species: h.species, q: h.q, qty: h.qty }, s.species, { hover: true })); left.appendChild(sl); }
      left.appendChild(el('div', powered ? 'muted' : 'pc-note warn', !powered ? 'No power: lay line under it to a generator.' : S.flourIn(o) >= M.out ? 'Full of flour: take it out.' : S.grainIn(o) ? `Grinding: about ${Math.ceil(S.grainIn(o) / M.perHour * 60)} minutes for what is waiting.` : 'Idle: give it grain.'));
      right.appendChild(el('div', 'pc-sec', `Flour ground · ${S.flourIn(o)}`));
      { const sl = el('div', 'pslots'); for (const f of o.out || []) sl.appendChild(this.pslot(S.flourItem(s, f), s.species, { hover: true })); if (!S.flourIn(o)) sl.appendChild(this.pslot(null, s.species, { hint: 'empty' })); right.appendChild(sl);
        const b = el('button', S.flourIn(o) ? 'primary' : null, S.flourIn(o) ? `Take ${S.flourIn(o)} flour` : 'Nothing ground yet'); b.disabled = !S.flourIn(o); b.onclick = () => done(S.takeFlour(s, x, y)); right.appendChild(b); }
      this.pocketGrid(body, 'Your grain · click to put the stack in', it => it.kind === 'crop' && S.millTakes(s.species[it.species]), i => done(S.loadMill(s, x, y, i)), 'No grain in your pockets. Wheat, barley and sweetcorn are grains, and so is most of what is bred from them.');
    }, 'mill');
    this.openPanel.watch = () => JSON.stringify([S.grainIn(o), S.flourIn(o), s.inventory.slots.map(it => it && it.kind + it.qty)]);
  }
  // Build 451: the ice cream truck at the market: its freezer and how long it lasts, its fuel, the server, its hype, the day
  // Build 457: the ice cream panels in pictures. A card with a small heading; a row of pips (icons lit or faint); a meter
  vkCard(parent, head, cls = '') { const c = el('div', 'vk-card' + (cls ? ' ' + cls : '')); if (head) c.appendChild(el('div', 'vk-h', head)); parent.appendChild(c); return c; }
  vkPips(parent, img, on, total, size = 22) { const r = el('div', 'vk-pips'); for (let k = 0; k < total; k++) { const c = itemIcon(img, this.state.species, size); if (k >= on) c.classList.add('vk-off'); r.appendChild(c); } parent.appendChild(r); return r; }
  vkMeter(parent, f, col = '#e8a33a') { const m = el('div', 'vk-bar'); m.innerHTML = `<i style="width:${Math.round(Math.max(0, Math.min(1, f)) * 100)}%;background:${col}"></i>`; parent.appendChild(m); return m; }
  vkPerson(v, label, sub, on = true) { const c = el('div', 'vk-person' + (on ? '' : ' vk-empty')), cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; if (on) x.drawImage(villagerSprite(v, 'down', 0), 0, 0, 16, 16, 0, 0, 40, 40); else { x.fillStyle = '#c9b08a'; x.font = '24px monospace'; x.fillText('+', 13, 28); } c.appendChild(cv); c.appendChild(el('div', 'vk-pl', label)); if (sub) c.appendChild(el('small', '', sub)); return c; }
  vkTubs(parent, tubs, days) { const r = el('div', 'vk-tubs'); for (const t of tubs) { const b = el('div', 'vk-tub'); b.appendChild(itemIcon({ kind: 'dish', dish: 'icecream', colours: t.colours }, this.state.species, 36)); b.appendChild(el('span', '', `${t.qty}`)); b.title = `${t.name} · ${t.qty}`; r.appendChild(b); } if (!tubs.length) r.appendChild(el('div', 'muted', 'none')); if (days != null) r.appendChild(el('div', 'vk-badge', `≈ ${days} ${days === 1 ? 'day' : 'days'}`)); parent.appendChild(r); return r; }
  vkUps(parent, s, place, done) {   // Build 458: the upgrades for this place, each a card with its picture
    const c = this.vkCard(parent, 'Upgrades · hover for what each does', 'vk-wide'), r = el('div', 'vk-shop vk-ups'); c.appendChild(r);
    const art = { freezer: () => itemIcon({ kind: 'freezer', qty: 1 }, s.species, 40), truckSeats: () => { const cv = document.createElement('canvas'); cv.width = 32; cv.height = 40; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(parasolSprite(), 0, 0); return cv; }, storeSeats: () => { const cv = document.createElement('canvas'); cv.width = 48; cv.height = 36; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(cafeTableSprite(), 0, 0, 48, 36); return cv; }, sign: () => { const cv = document.createElement('canvas'); cv.width = 30; cv.height = 39; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(iceSignSprite(), 0, 0, 30, 39); return cv; } };
    for (const u of S.ICE_UPS(s).filter(u => u.place === place || u.place === 'both')) { const b = el('div', 'vk-item vk-up' + (u.have ? ' vk-have' : '')); b.title = u.words; b.appendChild(art[u.id]()); b.appendChild(el('div', 'vk-pl', u.name));
      if (u.have) b.appendChild(el('div', 'vk-price', 'Yours')); else { const btn = el('button', 'small primary', formatMoney(u.price)); btn.disabled = s.money < u.price || !u.ok; btn.onclick = () => done(S.buyIceUp(s, u.id), 'pickup'); b.appendChild(btn); } r.appendChild(b); }
  }
  vkHype(parent, s, perDay) { const c = this.vkCard(parent, 'Hype', 'vk-hype'); const h = S.hypeOf(s); c.appendChild(el('div', 'vk-big', `${h}`)); this.vkMeter(c, h / 100, h >= 60 ? '#f08aa6' : h >= 30 ? '#e8a33a' : '#c9b08a'); c.appendChild(el('small', '', `≈ ${perDay} customers a day`)); return c; }
  openIceTruck() {
    const s = this.state, g = this.game, TK = CONFIG.kitchen.icecream.truck, MK = M.MARKET; if (!s.icecream?.truck) return;
    const done = (r, snd = 'ui') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
    this.show('Ice cream truck', body => {
      const I = s.icecream, T = I.truck, here = S.atTruck(s, MK), open = M.marketOpen(s), wet = !!S.weatherToday(s)?.rain, hot = !!S.weatherToday(s)?.heat, cpd = Math.round(S.customersPerDay(s, wet, S.seasonIndex(s), hot)), D = I.today?.day === S.dayOf(s) ? I.today : null;
      const top = el('div', 'vk-row'); body.appendChild(top); this.vkHype(top, s, cpd);
      { const c = this.vkCard(top, 'Today'); c.appendChild(el('div', 'vk-big', formatMoney((D?.money || 0) + (D?.tips || 0)))); c.appendChild(el('small', '', D ? `${D.customers - D.walked} served · ${D.scoops} scoops${D.walked ? ` · ${D.walked} turned away` : ''}` : open ? 'nothing sold yet' : 'shut: 8am to 7pm')); }
      { const c = this.vkCard(top, 'Server'); const p = this.vkPerson(11, I.server ? 'Hired' : 'Hire', I.server ? `${formatMoney(TK.wage)} a day` : `${formatMoney(TK.wage)} a day`, I.server); p.classList.add('vk-click'); p.title = I.server ? 'Let them go' : 'Hire a server: they sell while you are away'; p.onclick = () => done(S.setServer(s, !I.server)); c.appendChild(p); }
      const mid = el('div', 'vk-row'); body.appendChild(mid);
      { const c = this.vkCard(mid, `Freezer · ${S.truckTubs(s)} / ${S.truckCap(s)}`, 'vk-wide'); this.vkTubs(c, T.tubs, S.truckDays(s)); if (here) { const row = el('div', 'pslots'); s.inventory.slots.forEach((it, i) => { if (!S.isIceCream(it)) return; const sl = this.pslot(it, s.species); sl.title = 'Put it in'; sl.onclick = () => done(S.truckStock(s, i, MK), 'pickup'); row.appendChild(sl); }); if (row.children.length) { c.appendChild(el('div', 'vk-h', 'Your tubs · click to put in')); c.appendChild(row); } } else c.appendChild(el('small', '', 'Stand at the truck to stock it')); }
      { const c = this.vkCard(mid, `Fuel · ${T.fuel || 0} / ${TK.tank}`); this.vkPips(c, { kind: 'fuel', qty: 1 }, T.fuel || 0, TK.tank, 18); c.appendChild(el('small', '', ((T.fuel || 0) <= 0 && S.truckTubs(s) ? 'Empty: the tubs are melting. ' : `${TK.fuelPerDay} can a day. `) + 'Hold a can of fuel and click the truck'));   /* Build 545 */ if (here) s.inventory.slots.forEach((it, i) => { if (it?.kind !== 'fuel') return; const b = el('button', 'small primary', `Pour in ${it.qty}`); b.onclick = () => done(S.truckFuel(s, i, MK), 'pickup'); c.appendChild(b); }); }
      if (here && open) { const b = el('button', 'primary', 'Serve at the hatch'); b.onclick = () => this.openIceServe('truck'); body.appendChild(b); }
      this.vkUps(body, s, 'truck', done);   // Build 458
      { const SC = CONFIG.kitchen.icecream.store, st = I.store, c = this.vkCard(body, 'A store of your own', 'vk-wide');   // Build 452
        if (st) c.appendChild(el('div', 'muted', st.open ? 'Your store stands past the butcher\'s.' : `Being built: it opens on day ${st.ready}. The truck retires when it does.`));
        else { const n = Math.min(I.sold || 0, SC.unlockTubs); c.appendChild(el('small', '', `Once the truck has sold ${SC.unlockTubs} tubs: ${n} so far`)); this.vkMeter(c, n / SC.unlockTubs, '#7fcfb4'); const b = el('button', 'primary small', `Build the store · ${formatMoney(SC.price)}`); b.disabled = !S.storeUnlocked(s) || s.money < SC.price; b.onclick = () => done(S.buyStore(s)); c.appendChild(b); } }
    }, 'icetruck');
    this.openPanel.watch = () => JSON.stringify([S.truckTubs(s), s.icecream?.truck?.fuel, s.icecream?.today?.scoops, s.icecream?.server, S.atTruck(s, M.MARKET), s.inventory.slots.map(it => it && it.kind + it.qty).join()]);
  }
  // Build 456: serving by hand: the customer and their order (as a cone), their patience; your flavours as tubs to scoop
  // from; the cone you are making; the bin, sorry, hand it over. Stays open from one customer to the next
  openIceServe(place) {
    const s = this.state, g = this.game, LN = CONFIG.kitchen.icecream.line, freezers = S.storeFreezers;
    const big = (img, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, w, h); return c; };
    const done = (r, snd = 'ui') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
    this.show(place === 'truck' ? 'At the hatch' : 'Behind the counter', body => {
      const I = s.icecream, L = S.lineOf(s), mine = L?.place === place ? L.list : [], c = mine[0], show = S.onShow(s, place, freezers), colourOf = n => show.find(f => f.name === n)?.colours?.[0] || null;
      const top = el('div', 'sv-top'); body.appendChild(top);
      if (!c) top.appendChild(el('div', 'sv-none', !M.marketOpen(s) ? 'Shut: customers come from 8am to 7pm' : !show.length ? 'Nothing on show: put tubs in the freezer' : 'Nobody waiting yet...'));
      else { const card = el('div', 'sv-cust'), pv = document.createElement('canvas'); pv.width = 64; pv.height = 64; const px = pv.getContext('2d'); px.imageSmoothingEnabled = false; px.drawImage(villagerSprite(c.v, 'down', 0), 0, 0, 16, 16, 0, 0, 64, 64); card.appendChild(pv);
        const bub = el('div', 'sv-bubble'); bub.appendChild(big(coneSprite(c.want.map(colourOf)), 48, 78)); bub.appendChild(el('div', 'sv-want', c.want.map(n => esc(n.replace(/ ice cream$/, ''))).join(' + '))); card.appendChild(bub);
        const pat = S.patienceLeft(s, c), bar = el('div', 'sv-pat'); bar.innerHTML = `<i style="width:${Math.round(pat * 100)}%;background:${pat > 0.5 ? '#6ab04c' : pat > 0.25 ? '#e8a33a' : '#d9453d'}"></i>`; card.appendChild(bar); top.appendChild(card);
        if (mine.length > 1) { const q = el('div', 'sv-queue'); for (const o of mine.slice(1)) { const m = document.createElement('canvas'); m.width = 32; m.height = 32; const mx = m.getContext('2d'); mx.imageSmoothingEnabled = false; mx.drawImage(villagerSprite(o.v, 'down', 0), 0, 0, 16, 16, 0, 0, 32, 32); q.appendChild(m); } top.appendChild(q); } }
      const mid = el('div', 'sv-mid'); body.appendChild(mid);
      const tubs = el('div', 'sv-tubs'); for (const f of show) { const b = el('button', 'sv-tub'); b.appendChild(big(kitchenIcon({ kind: 'dish', dish: 'icecream', colours: f.colours }), 40, 40)); b.appendChild(el('span', '', esc(f.name.replace(/ ice cream$/, '')))); b.appendChild(el('small', '', `${f.scoops} ${f.scoops === 1 ? 'scoop' : 'scoops'}`)); b.disabled = !c; b.onclick = () => done(S.serveScoop(s, f.name, freezers), 'scoop'); tubs.appendChild(b); } if (!show.length) tubs.appendChild(el('div', 'muted', 'No tubs on show.')); mid.appendChild(tubs);
      const cone = el('div', 'sv-cone'), cn = I.cone || []; cone.appendChild(big(coneSprite(cn.map(sc => sc.colours?.[0] || null)), 48, 78)); cone.appendChild(el('div', 'sv-price', cn.length ? formatMoney(cn.reduce((a, sc) => a + sc.price, 0)) : 'Your cone'));
      const bh = el('button', 'primary', 'Hand it over'); bh.disabled = !c || !cn.length; bh.onclick = () => { const r = S.serveHand(s, earn); done(r, r?.right ? 'register' : 'ui'); }; cone.appendChild(bh);
      const bb = el('button', 'small', 'Bin it'); bb.disabled = !cn.length; bb.onclick = () => done(S.serveBin(s)); cone.appendChild(bb);
      if (c && c.want.some(n => !show.some(f => f.name === n))) { const bs = el('button', 'small', '"Sorry, none of that"'); bs.onclick = () => done(S.serveSorry(s, freezers)); cone.appendChild(bs); }
      mid.appendChild(cone);
      const D = place === 'truck' ? I.today : I.shopDay; body.appendChild(el('div', 'sv-foot', `Served by you today: ${D?.mine || 0} · tips ${formatMoney(D?.tips || 0)} · a quick, right order tips up to ${Math.round(LN.tip * 100)}%`));
      { const b = el('button', 'small', place === 'truck' ? 'The truck' : 'The store'); b.onclick = () => place === 'truck' ? this.openIceTruck() : this.openIceStore(); body.appendChild(b); }
    }, 'iceserve');
    this.openPanel.watch = () => { const L = S.lineOf(s), c = L?.list[0]; return JSON.stringify([L?.list.map(o => o.id), c ? Math.floor(S.patienceLeft(s, c) * 20) : 0, (s.icecream?.cone || []).length, S.onShow(s, place, freezers).map(f => f.scoops), M.marketOpen(s)]); };
  }
  // Build 452: the store's counter: who serves, the hype and customers, what is in its freezers and how long it lasts, the day
  openIceStore() {
    const s = this.state, g = this.game, SC = CONFIG.kitchen.icecream.store; if (!s.icecream?.store?.open) return;
    const done = (r, snd = 'ui') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
    this.show('Ice cream store', body => {
      const I = s.icecream, S0 = I.store, open = M.marketOpen(s), wet = !!S.weatherToday(s)?.rain, hot = !!S.weatherToday(s)?.heat, you = S.behindCounter(s), cpd = Math.round(S.storeCustomersPerDay(s, wet, S.seasonIndex(s), hot)), hands = S.storeHands(s, you), D = I.shopDay?.day === S.dayOf(s) ? I.shopDay : null;
      const top = el('div', 'vk-row'); body.appendChild(top); this.vkHype(top, s, cpd);
      { const c = this.vkCard(top, 'Today'); c.appendChild(el('div', 'vk-big', formatMoney((D?.money || 0) + (D?.tips || 0)))); c.appendChild(el('small', '', D ? `${D.customers - D.walked} served · ${D.scoops} scoops${D.queue ? ` · ${D.queue} gave up` : ''}` : open ? 'nothing sold yet' : 'shut: 8am to 7pm')); }
      { const c = this.vkCard(top, 'Each night'); c.appendChild(el('div', 'vk-big', formatMoney((S0.servers || 0) * SC.wage + (S0.maker ? SC.makerWage : 0) + S.storeKw(s) * SC.powerRate))); c.appendChild(el('small', '', `wages and ${S.storeKw(s)} kW of power`)); }
      { const c = this.vkCard(body, `Staff · up to ${hands} customers a day${open && hands && hands < cpd ? ' · the queue gives up' : ''}`, 'vk-wide'), r = el('div', 'vk-staff'); c.appendChild(r);
        for (let k = 0; k < SC.maxServers; k++) { const on = k < (S0.servers || 0), p = this.vkPerson([11, 7, 10][k], on ? 'Server' : 'Hire', `${formatMoney(SC.wage)} a day`, on); p.classList.add('vk-click'); p.title = on ? 'Let one go' : 'Hire a server'; p.onclick = () => done(S.setServers(s, on ? k : k + 1)); r.appendChild(p); }
        { const p = this.vkPerson(9, S0.maker ? 'Maker' : 'Hire a maker', `${formatMoney(SC.makerWage)} a day`, !!S0.maker); p.classList.add('vk-click', 'vk-maker'); p.title = S0.maker ? 'Let them go' : 'They run the machines from the chests and fridges'; p.onclick = () => done(S.setMaker(s, !S0.maker)); r.appendChild(p); } }
      const mid = el('div', 'vk-row'); body.appendChild(mid);
      { const tubs = []; for (const { t } of S.storeFreezers(s)) for (const it of t.obj.slots) if (S.isIceCream(it)) { const h = tubs.find(x => x.name === it.name); if (h) h.qty += it.qty; else tubs.push({ ...it }); }
        const c = this.vkCard(mid, `In the freezers · ${S.storeTubs(s)}`, 'vk-wide'); this.vkTubs(c, tubs, S.storeDays(s)); if (!S.storeFreezers(s).length) c.appendChild(el('small', 'warn', 'No freezer yet: buy one at the menu board')); }
      { const k = S.storeStock(s), pace = S.storePace(s), fg = CONFIG.kitchen.icecream.fruitG, c = this.vkCard(mid, 'To make with'), row = el('div', 'vk-stock'); c.appendChild(row);
        const one = (item, n, words, units) => { const b = el('div', 'vk-st'); b.appendChild(itemIcon(item, s.species, 28)); b.appendChild(el('b', '', words)); if (pace) { const d = Math.round(units / pace * 10) / 10; b.appendChild(el('small', d < 1 ? 'warn' : '', `${d} ${d === 1 ? 'day' : 'days'}`)); } row.appendChild(b); };
        const grain = Object.values(s.species).find(q => q.genome.family === 'grain'), fruit = Object.values(s.species).find(q => q.genome.family === 'bush');
        one({ kind: 'milk', species: grain?.id, qty: 1 }, k.milk, `${k.milk}`, k.milk); one({ kind: 'sugar', qty: 1 }, k.sugar, `${k.sugar}`, k.sugar); one({ kind: 'crop', species: fruit?.id, qty: 1 }, k.fruitG, k.fruitG >= 1000 ? `${(k.fruitG / 1000).toFixed(1)} kg` : `${k.fruitG} g`, k.fruitG / fg); }
      if (you && open) { const b = el('button', 'primary', 'Serve at the counter'); b.onclick = () => this.openIceServe('store'); body.appendChild(b); }
      this.vkUps(body, s, 'store', done);   // Build 458
    }, 'icestore');
    this.openPanel.watch = () => JSON.stringify([S.storeTubs(s), s.icecream?.shopDay?.scoops, s.icecream?.store?.servers, s.icecream?.store?.maker, S.behindCounter(s), M.marketOpen(s), S.storeStock(s)]);
  }
  // Build 452: the menu board: what the store sells you, into your pockets at once
  openIceBoard() {
    const s = this.state, g = this.game; if (!s.icecream?.store?.open) return;
    const done = r => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play('pickup'); g.save(); } this.refresh(); };
    this.show('The menu board', body => {
      const grid = el('div', 'vk-shop'); body.appendChild(grid);
      for (const b of S.BOARD()) { const c = el('div', 'vk-item'); c.appendChild(itemIcon(b.item, s.species, 56)); c.appendChild(el('div', 'vk-pl', esc(b.name.replace(/ \(.*\)$/, '')))); c.appendChild(el('div', 'vk-price', formatMoney(b.price))); const btn = el('button', 'small primary', 'Buy'); btn.disabled = s.money < b.price; btn.onclick = () => done(S.boardBuy(s, b.id)); c.appendChild(btn); grid.appendChild(c); }
      body.appendChild(el('small', 'muted', 'Straight to your pockets: set it on the floor behind the counter (on the mains). A machine from the farm can come too: lift it with the hoe.'));
    }, 'iceboard');
  }
  // Build 450: the ice cream machine: fill it (milk, sugar, fruit by weight), churn it and stop it in the green, take the tubs
  openIceMachine(x, y) {
    const s = this.state, g = this.game, Q = CONFIG.kitchen.icecream, o = s.world.tiles[y * s.world.w + x]?.obj; if (o?.kind !== 'icemachine') return;
    const done = (r, snd = 'ui') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
    this.show('Ice cream machine', body => {
      const ph = S.icePhase(o), n = S.iceBatch(o), H = Q.holds, grain = (o.milk || [])[0]?.species || Object.values(s.species).find(q => q.genome.family === 'grain')?.id;
      const row = el('div', 'vk-row'); body.appendChild(row);
      { const c = this.vkCard(row, `Milk · ${S.iceMilk(o)} / ${H}`); this.vkPips(c, { kind: 'milk', species: grain, qty: 1 }, S.iceMilk(o), H, 26); }
      { const c = this.vkCard(row, `Sugar · ${o.sugar || 0} / ${H}`); this.vkPips(c, { ...(S.sugarItems(s, o.sugs, o.sugar || 0)[0] || { kind: 'sugar' }), qty: 1 }, o.sugar || 0, H, 26); }
      { const c = this.vkCard(row, `Fruit · ${S.iceFruitG(o)} g`), f = el('div', 'vk-pips'); for (const fr of o.fruit || []) { const b = el('div', 'vk-tub'); b.appendChild(itemIcon({ kind: 'crop', species: fr.species, qty: 1 }, s.species, 24)); b.appendChild(el('span', '', `${fr.qty}`)); f.appendChild(b); } if (!(o.fruit || []).length) f.appendChild(el('small', 'muted', `${Q.fruitG} g a tub, by weight`)); c.appendChild(f); this.vkMeter(c, S.iceFruitG(o) / (H * Q.fruitG), '#f08aa6'); }
      { const c = this.vkCard(row, `Makes ${n} ${n === 1 ? 'tub' : 'tubs'}`, 'vk-make'), col = (o.fruit || [])[0] ? [S.iceColour(s, o.fruit)] : null;   /* Build 546 */ this.vkPips(c, { kind: 'dish', dish: 'icecream', colours: col }, n, H, 26); }
      if (ph === 'fill') {
        body.appendChild(el('div', 'muted', `A tub is a bottle of milk, a sugar and ${Q.fruitG} g of fruit${S.iceFruitG(o) < Q.fruitG * Math.max(1, Math.min(S.iceMilk(o), o.sugar || 0)) ? ` · fruit ${S.iceFruitG(o)} / ${Q.fruitG * Math.max(1, Math.min(S.iceMilk(o), o.sugar || 0))} g for ${Math.max(1, Math.min(S.iceMilk(o), o.sugar || 0)) === 1 ? 'the first tub' : 'the tubs the milk and sugar make'}` : ''}. Fruits mix: the colour and the name by their share, the flavour of all.`));   /* Build 545: the recipe */
        if (S.iceMilk(o) || o.sugar || S.iceFruitG(o)) { const b = el('button', 'small', 'Take it all out'); b.onclick = () => done(S.iceEmpty(s, x, y), 'scoop'); body.appendChild(b); }
        this.pocketGrid(body, 'Your milk, sugar and fruit · click to put in', it => it.kind === 'milk' || it.kind === 'sugar' || it.kind === 'crop', i => done(S.icePut(s, x, y, i), 'scoop'), 'Milk from the barn, sugar from the sugar works, fruit from the fields: a sweet one makes the best.');
        const b = el('button', 'primary', n ? `Churn ${n} ${n === 1 ? 'tub' : 'tubs'}` : 'Churn it'); b.disabled = !n; b.onclick = () => done(S.iceStart(s, x, y), 'switch'); body.appendChild(b);
      } else { const c = this.vkCard(body, 'Churning: stop it in the green', 'vk-wide'), t = Math.min(1.2, S.iceTexture(s, o)), m = el('div', 'cv-meter vk-churn'); m.innerHTML = `<i class="cv-green" style="left:${Q.green[0] / 1.2 * 100}%;width:${(Q.green[1] - Q.green[0]) / 1.2 * 100}%"></i><i class="cv-hot" style="left:${1 / 1.2 * 100}%"></i><b style="left:${t / 1.2 * 100}%"></b>`; c.appendChild(m); c.appendChild(el('div', 'vk-ends', '<span>icy</span><span>smooth</span><span>grainy</span>')); const b = el('button', 'primary', 'Stop'); b.onclick = () => done(S.iceStop(s, x, y), 'switch'); c.appendChild(b); }
      if (S.iceOut(o)) { const c = this.vkCard(body, 'Ready', 'vk-wide'); this.vkTubs(c, (o.out || []).map(t => ({ ...t, name: `${t.name} (${S.GRADES[t.grade]?.word || ''}, ${formatMoney(t.each)})` }))); const b = el('button', 'primary', 'Take the tubs'); b.onclick = () => done(S.iceTake(s, x, y), 'pickup'); c.appendChild(b); c.appendChild(el('small', '', 'Out of the machine they melt within the day: keep them in a freezer')); }
    }, 'icemachine');
    this.openPanel.watch = () => { const ph = S.icePhase(o); return `${ph}:${ph === 'churn' ? Math.floor(S.iceTexture(s, o) * 60) : ''}:${S.iceOut(o)}:${S.iceBatch(o)}:${S.iceMilk(o)}:${o.sugar}:${S.iceFruitG(o)}:${s.inventory.slots.map(it => it && it.kind + it.qty).join()}`; };
  }
  // Build 436: the cheese vat: fill it, warm it, let it set, stir the curd, drain it into a wheel. Build 554 (Cillian: show the
  // process): the vat is a scene like the board's (drawVatScene): the milk going in, the burner and steam and the dial as
  // it warms (click the vat to stop it), the curd setting; Build 555 (not a knife): the paddle in your hand, stirred round
  // the vat, each full turn a stir (the sim still counts them as `cuts`)
  openCheeseVat(x, y) {
    const s = this.state, g = this.game, Q = CONFIG.kitchen.cheese, o = s.world.tiles[y * s.world.w + x]?.obj; if (o?.kind !== 'cheesevat') return;
    const done = (r, snd = 'ui') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
    this.show('Cheese vat', body => {
      const ph = S.vatPhase(s, o), [IX, IT, IW, IB] = VAT_IN;
      const ban = el('div', 'kt-ban'); body.appendChild(ban);
      const c = document.createElement('canvas'); c.width = VAT_W; c.height = VAT_H; c.className = 'kt-cut vat-cut'; body.appendChild(c); const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
      const hint = el('div', 'kt-state'); body.appendChild(hint);
      const spot = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * VAT_W / r.width, (e.clientY - r.top) * VAT_H / r.height]; };
      if (this.vatHand?.o !== o || !this.openPanel) this.vatHand = { o, mouse: null, stir: null, flash: 0 }; const V = this.vatHand;   // Build 806: the paddle stays in your hand when the panel is made again (a friend's is, every moment)
      const CX = IX + IW / 2, CY = (IT + IB) / 2, angle = m => Math.atan2(m[1] - CY, m[0] - CX);
      const stirNow = () => { const r = S.vatCut(s, x, y); if (!r.ok) { if (r.msg) this.toastRes(r); return; } g.sound.play('scoop'); V.flash = performance.now(); g.save(); label(); };
      c.onmousemove = e => { V.mouse = spot(e); const q = V.stir; if (q && (e.buttons & 1)) { const a = angle(V.mouse); q.turn += Math.abs(S.turnDelta(q.a, a)); q.a = a; if (q.turn >= 2 * Math.PI) { stirNow(); q.turn -= 2 * Math.PI; } } };
      c.onmouseleave = () => { V.mouse = null; V.stir = null; }; c.onmouseup = () => { V.stir = null; };
      c.onmousedown = e => { V.mouse = spot(e); if (ph === 'cut') V.stir = { a: angle(V.mouse), turn: 0 }; else if (ph === 'warm') done(S.vatStop(s, x, y), 'switch'); };
      const label = () => {
        const n = S.vatMilk(o), adds = (o.adds || []).map(a => `${a.qty} ${esc(s.species[a.species]?.name || 'crop')}`).join(', ');
        if (ph === 'fill') { const wet = (o.adds || []).filter(a => S.wateriness(s.species[a.species]?.genome) >= 0.3).map(a => s.species[a.species]?.name).filter(Boolean); ban.innerHTML = `<b>Fill the vat</b><span>${n} of ${Q.holds} bottles of milk (at least ${Q.minMilk}) · ${o.salt ? 'salted' : 'no salt yet'}${adds ? ` · ${adds} stirred in` : ''}</span>`; hint.textContent = wet.length ? `${wet.join(' and ')} ${wet.length > 1 ? 'are' : 'is'} watery: it makes a poor, wet cheese, worth much less.` : `Milk from the barn, a pinch of salt from the Kitchen supplies sign, and any crops you like stirred in (up to ${Q.adds}): herbs, a chilli, garlic, nuts. A big watery crop like a melon or a cabbage makes a poor cheese. Then warm it.`; }   /* Build 558 */
        else if (ph === 'warm') { const t = S.vatTemp(s, o); ban.innerHTML = `<b>Warming</b><span>${t > Q.green[1] ? 'past the green: it is going rubbery' : t >= Q.green[0] ? 'in the green: stop it now' : 'not yet in the green'}</span>`; hint.textContent = 'Watch the dial on the vat: click the vat to stop it in the green. The middle of the green is best; too hot and it is rubbery, barely warm and it hardly sets.'; }
        else if (ph === 'set') { ban.innerHTML = `<b>Setting</b><span>${S.GRADES[o.grade]?.word || ''} · about ${Math.max(1, Math.ceil((o.until - s.minutes) / S.gameMinutesPerRealSecond()))} seconds</span>`; hint.textContent = 'The curd is firming up. Nothing to do but wait.'; }
        else { ban.innerHTML = `<b>Stir the curd</b><span>${o.cuts || 0} of ${Q.cuts} stirs · ${o.cuts ? S.firmWord(S.firmOf(o.cuts)).toLowerCase() : 'not stirred yet'}</span>`; hint.textContent = (o.cuts || 0) >= Q.cuts ? 'Stirred as far as it goes: drain it.' : 'Hold the mouse down and stir it round the vat: each full turn is a stir. A few stirs make a soft cheese, many a hard one.'; }
      };
      const paint = now => {
        if (!c.isConnected) return; const pn = S.vatPhase(s, o);
        const paddle = pn === 'cut' && V.mouse ? [Math.round(Math.max(IX + 7, Math.min(IX + IW - 8, V.mouse[0]))), Math.round(Math.max(IT + 10, Math.min(IB - 2, V.mouse[1])))] : null, curds = pn === 'cut' ? vatCurds(V, o.cuts || 0, Q.cuts, V.stir ? paddle : null, now) : null;   // Build 807: the curd moves with the paddle while you hold it
        drawVatScene(ctx, { phase: pn, milk: S.vatMilk(o), holds: Q.holds, salt: !!o.salt, adds: (o.adds || []).map(a => s.species[a.species]?.genome).filter(Boolean).map(S.cropTint), temp: S.vatTemp(s, o), green: Q.green, hot: 1, setK: pn === 'set' ? 1 - Math.max(0, o.until - s.minutes) / Q.setMins : 0, stirs: o.cuts || 0, maxStirs: Q.cuts, paddle, curds, now });
        if (now - V.flash < 120) { ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(IX, IT, IW, IB - IT); }
        if (pn === 'set' && ph === 'set') { const left = Math.ceil((o.until - s.minutes) / S.gameMinutesPerRealSecond()); if (left !== V.left) { V.left = left; label(); } }   // the seconds count down in place
        requestAnimationFrame(paint);
      };
      label(); paint(performance.now());   // Build 806 (Cillian: an empty box, blinking): painted now, not at the next frame: a friend's copy is sent at once
      if (ph === 'fill') {
        this.pocketGrid(body, 'Your milk, salt and crops · click to put in', it => it.kind === 'milk' || it.kind === 'salt' || it.kind === 'crop', i => done(S.vatPut(s, x, y, i), 'scoop'), 'Milk from the barn, salt from the Kitchen supplies sign.');
        const b = el('button', 'primary', 'Warm it'); b.disabled = S.vatMilk(o) < Q.minMilk || !o.salt; b.onclick = () => done(S.vatStart(s, x, y), 'switch'); body.appendChild(b);
      }
      if (ph === 'warm') { const b = el('button', 'primary', 'Stop'); b.onclick = () => done(S.vatStop(s, x, y), 'switch'); body.appendChild(b); }
      if (ph === 'cut') { const r = el('div', 'coop-row'), d = el('button', 'primary', `Drain into a wheel: ${o.cuts ? S.firmWord(S.firmOf(o.cuts)).toLowerCase() : 'stir it first'}`); d.disabled = !o.cuts; d.onclick = () => done(S.vatDrain(s, x, y), 'pickup'); r.append(d); body.appendChild(r); }
      this.help(`Milk from the barn, a pinch of salt from the Kitchen supplies sign, any crops stirred in (up to ${Q.adds}; a big watery one like a melon makes a poor cheese). Warm it and stop it in the green: the middle is best. Let it set, then stir: a few stirs make a soft cheese, many a hard one. Drain it into a wheel. Age the wheel on a shelf in the ageing cave: it grows dearer to its best, a soft one in about ${Q.age.soft} days (${Q.age.softMult}×), a hard one in about ${Q.age.hard} (${Q.age.hardMult}×), then slowly less. Now and then one turns blue.`);   /* Build 560 */
    }, 'cheesevat');
    this.openPanel.live = true;   // Build 806: a friend's copy follows it, as the stove's does
    this.openPanel.watch = () => { const ph = S.vatPhase(s, o); return `${ph}:${ph === 'cut' ? o.cuts || 0 : ''}:${S.vatMilk(o)}:${o.salt ? 1 : 0}:${(o.adds || []).length}`; };
  }
  // Build 363: the butter churn: milk in, blocks out, wrapped for selling
  // Build 399: the online shop, on the warehouse desk's computer. The rating and the rate (part by part: it is a share the
  // shop pays of the goods' worth, never the goods being worth more), the buyers' pace, the crates bought and waiting to go
  // out, those listed with when they should sell, and the last orders
  openShopDesk() {
    const s = this.state, g = this.game;
    this.show('The online shop', body => {
      if (!S.shopOpen(s)) { body.appendChild(el('div', 'muted', 'The shop is not open yet.')); return; }
      { const row = el('div', 'coop-tabs'); for (const [k, label] of [['shop', 'Orders'], ['web', 'Website'], ['ads', 'Adverts']]) { const b = el('button', 'small' + ((this.deskTab || 'shop') === k ? ' primary' : ''), label); b.disabled = (this.deskTab || 'shop') === k; b.onclick = () => { this.deskTab = k; g.sound.play('ui'); this.refresh(); }; row.appendChild(b); } body.appendChild(row); }   // Build 408
      if (this.deskTab === 'web') { this.webTab(body); return; }
      if (this.deskTab === 'ads') { this.adsTab(body); return; }   // Build 417
      const R = S.shopRate(s), rt = S.shopRating(s), n = s.shop.reviews.length, pct = v => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}`;
      const top = el('div', 'shop-top'); body.appendChild(top);
      top.appendChild(el('div', 'shop-stat', `<b>${rt == null ? '—' : rt.toFixed(1) + ' ★'}</b><span>${n ? `${n} review${n === 1 ? '' : 's'}` : 'no reviews yet'}</span>`));
      top.appendChild(el('div', 'shop-stat', `<b>×${R.total.toFixed(2)}</b><span>base ${R.base.toFixed(2)}${R.website ? ` · website ${pct(R.website)}` : ''} · reviews ${pct(R.reviews)}${R.people ? ` · people ${pct(R.people)}` : ''}${S.farOpen(s) ? ` · far buyers ${pct(CONFIG.online.far)} more` : ''}</span>`));
      { const today = S.shopToday(s), word = today >= 0.08 ? `busy today (+${Math.round(today * 100)}%)` : today <= -0.08 ? `quiet today (${Math.round(today * 100)}%)` : 'an ordinary day', ord = n => `${n} ${n === 1 ? 'order' : 'orders'}`;   // Build 410: in orders, each a crate
        top.appendChild(el('div', 'shop-stat', S.farOpen(s) ? `<b>${ord(Math.round((S.shopDemand(s) + S.shopFarDemand(s)) * 10) / 10)} a day</b><span>about: ${S.shopDemand(s)} near, ${S.shopFarDemand(s)} far (up to ${ST.trainSlots(s)} crates a train) · ${word}</span>` : `<b>${ord(S.shopDemand(s))} a day</b><span>about, a crate each · ${S.regularsOf(s) ? `${S.regularsOf(s)} ${S.regularsOf(s) === 1 ? 'regular' : 'regulars'} · ` : ''}${word}</span>`)); }
      { const P = CONFIG.known.online, k = Math.floor(S.known(s)), f = n => n.toLocaleString('en-US'); body.appendChild(el('div', 'pc-note', `<b>${f(k)} people</b> know your farm: they pay <b>${pct(R.people)}</b> on the price. Next ${pct(P.pay)} at ${f((Math.floor(k / P.per) + 1) * P.per)}. A crate on time brings ${P.crate} more people.`)); }   // Build 777
      body.appendChild(el('div', 'muted', 'Each order buys one crate and pays the shop\'s rate of what its goods fetch at the town\'s full price: better crates earn more. Every crate on a rack is listed; the oldest sells first. A crate far dearer than your usual counts as a little more than one order.'));
      const where = c => S.crateWhere(s, c);
      { const I = S.inboxOf(s); if ((s.shop.web?.stage || 0) >= 4 || I.length) { body.appendChild(el('div', 'pc-sec', `Customer service · ${I.length} waiting`)); if (!I.length) body.appendChild(el('div', 'muted', 'No complaints. For now.'));   // Build 416
        for (const m of I) { const box = el('div', 'web-mail'); box.appendChild(el('div', null, `<b>${esc(m.who)}</b> · order ${m.id}<br>“${esc(m.says)}”`)); const rr = el('div', 'web-replies');
          S.COMPLAINTS[m.c].replies.map((rp, j) => [rp, j]).sort((a, b) => ((m.id * 7 + a[1] * 13) % 5) - ((m.id * 7 + b[1] * 13) % 5)).forEach(([[t], j]) => { const b = el('button', 'small', esc(t));   // in an order of its own, so the kind answer is not always first
 b.onclick = () => { const res = S.answerComplaint(s, m.id, j); if (res.msg) this.toastRes(res); if (res.ok) { g.sound.play('ui'); g.save(); } this.refresh(); }; rr.appendChild(b); }); box.appendChild(rr); body.appendChild(box); } } }
      const sold = S.allCrates(s).filter(c => c.sold).sort((a, b) => a.sold.no - b.sold.no);
      body.appendChild(el('div', 'pc-sec', `Bought, to go out · ${sold.length}`));
      if (!sold.length) body.appendChild(el('div', 'muted', 'Nothing waiting.'));
      for (const c of sold) body.appendChild(el('div', 'pc-row shop-row sold', `<span><b>Order ${c.sold.no}</b> ${esc(S.crateWords(s, c))}<small>${c.sold.far ? `far buyer: on the day ${c.sold.day} train` : `near buyer: on the next ${S.foodCrate(c) ? 'van' : 'truck'}`} · ${esc(where(c))}</small></span><span class="up">${formatMoney(c.sold.value)}<small>${c.sold.far ? 'Far' : 'Near'}</small></span>`));
      const L = S.listedCrates(s);
      body.appendChild(el('div', 'pc-sec', `Listed · ${L.length}`));
      if (!L.length) body.appendChild(el('div', 'muted', 'No crates on the racks. Set full crates on them to sell.'));
      for (const r of L) { const w = S.goodsWorth(s, r.c), h = S.crateEta(s, r.c); body.appendChild(el('div', 'pc-row shop-row', `<span>${esc(S.crateWords(s, r.c))}<small>worth ${formatMoney(w)} · ${esc(where(r.c))}</small></span><span>${formatMoney(Math.round(w * R.total * 100) / 100)}<small>${h == null ? '' : h < 1 ? 'within the hour' : 'in ' + gameAndReal(h)}</small></span>`)); }
      if (s.shop.log.length) { body.appendChild(el('div', 'pc-sec', 'Last orders')); for (const o of s.shop.log.slice(0, 6)) body.appendChild(el('div', 'pc-row shop-row', `<span>Order ${o.no}<small>${o.far ? 'far buyer, by train' : 'near buyer, by truck'}</small></span><span>${formatMoney(o.value)}</span>`)); }
    }, 'shopdesk');
    this.openPanel.watch = () => JSON.stringify([this.deskTab, s.shop?.ads?.hourKey, S.listedCrates(s).length, S.allCrates(s).filter(c => c.sold).length, s.shop?.reviews.length, Math.floor((s.shop?.pool || 0) / 10), s.shop?.web?.stage, s.shop?.web?.build, S.dayOf(s)]);
  }
  // Build 417: adverts, at the desk. How it works in two lines, today's totals, each campaign with every number and the
  // last hour's auction on its crop (who bid what, the quality, the place, what a click cost you), a new campaign, the ticker
  adsTab(body) {
    const s = this.state, g = this.game, AD = CONFIG.online.ads, done = r => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play('ui'); g.save(); } this.refresh(); };
    if (!S.adsOpen(s)) { body.appendChild(el('div', 'muted', 'Adverts need a page to send people to: build and publish your page first (Website, stage 1).')); return; }
    const D = S.adsOf(s), pct = v => `${(v * 100).toFixed(1)}%`, m = v => formatMoney(v), sub = this.adSub || 'camps';   // Build 420: three smaller tabs, so none runs long
    { const row = el('div', 'coop-tabs ad-sub'); for (const [k, label] of [['camps', 'Campaigns'], ['funnel', 'Funnel'], ['ups', 'Upgrades']]) { const b = el('button', 'small' + (sub === k ? ' primary' : ''), label); b.disabled = sub === k; b.onclick = () => { this.adSub = k; this.refresh(); }; row.appendChild(b); } body.appendChild(row); }
    if (sub === 'ups') { this.adUpgrades(body); return; }
    if (sub === 'funnel') body.appendChild(el('div', 'muted', 'Each game hour, people search for your crops. Every farm advertising that crop is ranked by bid × quality, and the top three are seen. You pay only for a click, just over what would keep the ad below yours. Follow the funnel down: the upgrades on each step make more people reach the next.'));
    if (sub === 'funnel') { this.adFunnel(body, D); return; }   // Build 419
    const T = D.camps.reduce((a, c) => { const t = c.today?.day === S.dayOf(s) ? c.today : null; if (t) { a.cost += t.cost; a.clk += t.clk; a.ord += t.ord; a.rev += t.rev; } return a; }, { cost: 0, clk: 0, ord: 0, rev: 0 });
    const top = el('div', 'shop-top'); body.appendChild(top);
    top.appendChild(el('div', 'shop-stat', `<b>${m(T.cost)}</b><span>spent today on ${T.clk} ${T.clk === 1 ? 'click' : 'clicks'}</span>`));
    top.appendChild(el('div', 'shop-stat', `<b>${T.ord} ${T.ord === 1 ? 'order' : 'orders'}</b><span>from adverts today: ${m(T.rev)}</span>`));
    top.appendChild(el('div', 'shop-stat', `<b>${T.cost ? (T.rev / T.cost).toFixed(1) + '×' : '—'}</b><span>return on what you spent</span>`));
    for (const c of D.camps) {
      const sp = s.species[c.sp], t = c.today?.day === S.dayOf(s) ? c.today : { imp: 0, clk: 0, cost: 0, ord: 0, rev: 0 }, y = c.yday, q = S.adQuality(s, c), Au = s.shop.ads.auctions?.[c.sp];
      const box = el('div', 'ad-camp' + (c.on ? '' : ' off')); body.appendChild(box);
      box.appendChild(el('div', 'ad-head', `<b>${esc(sp?.name || '?')}</b> · “${esc(c.head)}” <span class="${c.on ? 'up' : 'muted'}">${!c.on ? 'paused' : c.budget - t.cost < 0.01 ? "the day's budget is spent" : 'running'}</span>`));
      const open = D.camps.length === 1 || this.adOpen === c.id; box.firstChild.classList.add('ad-toggle'); box.firstChild.onclick = () => { this.adOpen = open ? null : c.id; this.refresh(); };   // Build 420: one line each, opened to see it all
      if (!open) { box.appendChild(el('div', 'ad-sum', `${m(t.cost)} of ${m(c.budget)} spent · ${t.clk} ${t.clk === 1 ? 'click' : 'clicks'} · ${t.ord} ${t.ord === 1 ? 'order' : 'orders'} · return ${t.cost ? (t.rev / t.cost).toFixed(1) + '×' : '—'} <u>▸</u>`)); box.firstChild.nextSibling.onclick = box.firstChild.onclick; continue; }
      const tb = el('div', 'ad-stats'); box.appendChild(tb);
      for (const [k, v, ys] of [['Seen', t.imp, y?.imp], ['Clicks', t.clk, y?.clk], ['Click rate', t.imp ? pct(t.clk / t.imp) : '—', y?.imp ? pct(y.clk / y.imp) : null], ['Cost a click', t.clk ? m(t.cost / t.clk) : '—', y?.clk ? m(y.cost / y.clk) : null], ['Spent', `${m(t.cost)} of ${m(c.budget)}`, y ? m(y.cost) : null], ['Orders', t.ord, y?.ord], ['Conversion', t.clk ? pct(t.ord / t.clk) : '—', y?.clk ? pct(y.ord / y.clk) : null], ['Earned', m(t.rev), y ? m(y.rev) : null], ['Return', t.cost ? (t.rev / t.cost).toFixed(1) + '×' : '—', y?.cost ? (y.rev / y.cost).toFixed(1) + '×' : null]])
        tb.appendChild(el('div', 'ad-stat', `<span>${k}</span><b>${v}</b>${ys != null ? `<small>yesterday ${ys}</small>` : ''}`));
      box.appendChild(el('div', 'ad-q', `Quality ${Math.round(q * 100)}%: ${S.photoOf(s, c.sp) ? 'a photo of it' : 'no photo of it'} · ${S.shopRating(s) == null ? 'no reviews yet' : `rated ${S.shopRating(s).toFixed(1)}`} · ${c.head.toLowerCase().includes((sp?.name || '#').toLowerCase().split(' ').pop()) ? 'named in the headline' : 'not named in the headline'}${S.listedCrates(s).some(r => S.leadSpecies(r.c) === c.sp) ? '' : ' · <span class="down">none listed: shown less, and nothing to buy</span>'}`));
      if (Au) { const at = el('div', 'ad-auction'); at.appendChild(el('div', 'ad-at-head', `The ${Au.hr}:00 auction · ${Au.searches} looking · ${Au.under ? `your rank was under the least shown (${Au.reserve.toFixed(2)}): not shown` : Au.place ? `you placed ${Au.place}${Au.place <= AD.show.length ? `, paid ${m(Au.paid)} a click` : ': not shown'}` : 'you sat it out (no budget)'}`));
        Au.field.forEach((b, i) => at.appendChild(el('div', 'ad-at-row' + (b.you ? ' you' : '') + (i >= AD.show.length ? ' out' : ''), `<span>${i + 1}. ${esc(b.name)}</span><span>bid ${m(b.bid)}</span><span>quality ${Math.round(b.q * 100)}%</span><span>rank ${b.rank.toFixed(2)}</span>`))); box.appendChild(at); }
      const ctl = el('div', 'coop-row'), btn = (label, fn) => { const b = el('button', 'small', label); b.onclick = fn; ctl.appendChild(b); };
      btn(c.on ? 'Pause' : 'Run', () => done(S.editCampaign(s, c.id, { on: !c.on })));
      btn(`Bid − (${m(c.bid)})`, () => done(S.editCampaign(s, c.id, { bid: Math.max(0.01, Math.round(c.bid * 90) / 100) }))); btn('Bid +', () => done(S.editCampaign(s, c.id, { bid: Math.round(c.bid * 110 + 1) / 100 })));
      btn(`Budget − (${m(c.budget)})`, () => done(S.editCampaign(s, c.id, { budget: Math.max(S.adMinBudget(s, c.sp), Math.round(c.budget * 0.8)) }))); btn('Budget +', () => done(S.editCampaign(s, c.id, { budget: Math.round(c.budget * 1.25 + 1) })));
      btn('Stop', () => done(S.dropCampaign(s, c.id))); box.appendChild(ctl);
    }
    if (D.camps.length < S.adUpValue(s, 'slots') && !this.adForm) { const nb = el('button', 'small', `+ A new campaign (${D.camps.length} of ${S.adUpValue(s, 'slots')})`); nb.onclick = () => { this.adForm = true; this.refresh(); }; body.appendChild(nb); }   // Build 420: the form when asked for
    if (D.camps.length < S.adUpValue(s, 'slots') && this.adForm) {
      const N = this.adDraft || (this.adDraft = { sp: '', head: '', budget: 20, bid: 0 }), kinds = [...new Set(S.listedCrates(s).map(r => S.leadSpecies(r.c)).filter(k => k && !D.camps.some(c => c.sp === k)))];
      body.appendChild(el('div', 'pc-sec', 'A new campaign'));
      if (!kinds.length) body.appendChild(el('div', 'muted', 'List crates of a crop first: you advertise what you have.'));
      else { if (!kinds.includes(N.sp)) { N.sp = kinds[0]; N.bid = S.fairBid(s, N.sp); N.budget = S.adBudgetHint(s, N.sp); }   // Build 425: a budget for about ten clicks
        const f1 = el('div', 'web-field'); f1.appendChild(el('span', null, 'Crop')); const sel = document.createElement('select'); for (const k of kinds) { const o = document.createElement('option'); o.value = k; o.textContent = s.species[k].name; if (k === N.sp) o.selected = true; sel.appendChild(o); } sel.onchange = () => { N.sp = sel.value; N.bid = S.fairBid(s, N.sp); N.budget = S.adBudgetHint(s, N.sp); this.refresh(); }; f1.appendChild(sel); body.appendChild(f1);
        const f2 = el('div', 'web-field'); f2.appendChild(el('span', null, 'Headline')); const hi = document.createElement('input'); hi.type = 'text'; hi.maxLength = AD.head; hi.value = N.head; hi.placeholder = `${s.species[N.sp].name}, fresh from the farm`; hi.oninput = () => { N.head = hi.value; }; f2.appendChild(hi); body.appendChild(f2);
        for (const [k, label, hint] of [['budget', 'Budget a day', `$ (about ten clicks: ${m(S.adBudgetHint(s, N.sp))})`], ['bid', 'Most a click', `$ (going rate: ${m(S.fairBid(s, N.sp))})`]]) { const f = el('div', 'web-field'); f.appendChild(el('span', null, label)); const ni = document.createElement('input'); ni.type = 'number'; ni.step = k === 'bid' ? '0.01' : '1'; ni.min = k === 'bid' ? '0.01' : AD.minBudget; ni.value = N[k]; ni.oninput = () => { N[k] = +ni.value; }; f.appendChild(ni); f.appendChild(el('small', 'muted', hint)); body.appendChild(f); }
        const go = el('button', 'primary', 'Start the campaign'); go.onclick = () => { const r = S.newCampaign(s, { ...N, head: N.head || `${s.species[N.sp].name}, fresh from the farm` }); if (r.ok) { this.adDraft = null; this.adForm = false; } done(r); }; const row = el('div', 'coop-row'); row.appendChild(go); const no = el('button', 'small', 'Cancel'); no.onclick = () => { this.adForm = false; this.refresh(); }; row.appendChild(no); body.appendChild(row); }
    }
    if (D.log.length) { body.appendChild(el('div', 'pc-sec', 'As it happens')); for (const t of D.log.slice(0, 5)) body.appendChild(el('div', 'ad-tick', esc(t))); }
  }
  // Build 419: the funnel, today: each step a band narrower than the one above, its number, the share that made it from
  // the step above, and what raises it (the upgrades as chips, ticked once bought). Under it, your regulars and what they add
  adFunnel(body, D) {
    const s = this.state, day = S.dayOf(s), sum = k => D.camps.reduce((a, c) => a + (c.today?.day === day ? c.today[k] || 0 : 0), 0), RG = CONFIG.online.regulars;
    const chip = id => { const U = S.adUpOf(id), lv = S.adUpLevel(s, id); return `<i class="ad-chip${lv ? ' got' : ''}">${lv ? '✓ ' : ''}${esc(U.names[Math.max(0, lv - 1)])}${U.names.length > 1 ? ` ${lv}/${U.names.length}` : ''}</i>`; };
    const steps = [['search', 'People searching', sum('srch'), null, ['reach', 'slots'].map(chip).join('')],
      ['seen', 'See your advert', sum('imp'), 'see it', '<i class="ad-chip how">your bid × quality</i>'],
      ['click', 'Click it', sum('clk'), 'click', chip('picture') + '<i class="ad-chip how">quality</i>'],
      ['buy', 'Buy a crate', sum('ord'), 'buy', '<i class="ad-chip how">good reviews</i>'],
      ['regular', 'Become regulars', D.regDay?.day === day ? D.regDay.n : 0, 'stay', '<i class="ad-chip how">on time · complaints answered</i>']];
    body.appendChild(el('div', 'pc-sec', 'Your funnel today')); const F = el('div', 'ad-funnel'); body.appendChild(F);
    steps.forEach(([k, label, n, verb, chips], i) => { const prev = i ? steps[i - 1][2] : 0;
      if (i) F.appendChild(el('div', 'ad-arrow', `▼ ${prev ? `${Math.round(n / prev * 1000) / 10}%` : '—'} ${verb}`));
      const row = el('div', 'ad-step'); row.appendChild(el('div', `ad-band s-${k}`, `<span>${label}</span><b>${n}</b>`)).style.width = `${62 - i * 8}%`; row.appendChild(el('div', 'ad-chips', chips)); F.appendChild(row); });
    const n = S.regularsOf(s), every = 1 / S.adUpValue(s, 'loyalty'), drift = RG.leave * S.adUpValue(s, 'newsletter');
    const reg = el('div', 'ad-regbox'); reg.innerHTML = `<div><b>${n}</b> ${n === 1 ? 'regular' : 'regulars'} · each orders every ${every.toFixed(every % 1 ? 1 : 0)} days → <b>+${(n / every).toFixed(2)}</b> orders a day (${S.shopDemand(s)} in all)<br><small>${(drift * 100).toFixed(1)}% drift off a night (more if nothing is listed) · a missed order or a complaint not made good loses one${S.adUpValue(s, 'friend') ? ` · ${Math.round(S.adUpValue(s, 'friend') * 100)} in 100 bring a friend each night` : ''}</small></div><div class="ad-chips">${['loyalty', 'newsletter', 'friend'].map(chip).join('')}</div>`; F.appendChild(reg);
  }
  // Build 419: the upgrades, bought once: a card each, striped in its step's colour, with what it changes, now → after
  adUpgrades(body) {
    const s = this.state, g = this.game, AD = CONFIG.online.ads, RG = CONFIG.online.regulars; body.appendChild(el('div', 'pc-sec', 'Upgrades · buy once'));
    const best = Math.max(0, ...Object.values(s.shop.web?.page?.photos || {})), n = S.regularsOf(s), grid = el('div', 'ad-ups'); body.appendChild(grid);
    const say = (id, a, b) => ({ reach: () => `People searching an hour, per crop: <b>${Math.round(AD.searches * a)} → ${Math.round(AD.searches * b)}</b>`, slots: () => `Crops advertised at once: <b>${a} → ${b}</b>`,
      picture: () => `Clicks: <b>+${Math.round(a * 100)}% → +${Math.round(b * 100)}%</b> with a perfect photo (your best now: +${Math.round(b * best * 100)}%)`,
      loyalty: () => `A regular orders every <b>${(1 / a).toFixed(0)} → ${(1 / b).toFixed(0)} days</b> (your ${n}: +${(n * a).toFixed(2)} → +${(n * b).toFixed(2)} orders a day)`,
      newsletter: () => `Regulars drifting off a night: <b>${(RG.leave * a * 100).toFixed(0)}% → ${(RG.leave * b * 100).toFixed(0)}%</b>`, friend: () => `Regulars bringing a friend each night: <b>${Math.round(a * 100)} → ${Math.round(b * 100)} in 100</b>` })[id]();
    for (const U of CONFIG.online.adUps) {
      const lv = S.adUpLevel(s, U.id), done = lv >= U.prices.length, card = el('div', `ad-up s-${U.step}${done ? ' got' : ''}`); grid.appendChild(card);
      card.appendChild(el('div', 'ad-up-name', `${esc(U.names[Math.min(lv, U.names.length - 1)])}${U.names.length > 1 ? ` <small>level ${Math.min(lv + 1, U.names.length)} of ${U.names.length}</small>` : ''}`));
      card.appendChild(el('div', 'ad-up-words', esc(U.words)));
      if (done) { card.appendChild(el('div', 'ad-up-eff', say(U.id, U.v[0], U.v[lv]).replace(/<b>(.*?) → /, '<b>'))); card.appendChild(el('div', 'ad-up-got', '✓ Bought')); continue; }
      card.appendChild(el('div', 'ad-up-eff', say(U.id, U.v[lv], U.v[lv + 1])));
      const b = el('button', 'small' + (s.money >= U.prices[lv] ? ' primary' : ''), `Buy · ${formatMoney(U.prices[lv])}`); b.onclick = () => { const r = S.buyAdUp(s, U.id); if (r.msg) this.toastRes(r); if (r.ok) { g.sound.play('buy'); g.save(); } this.refresh(); }; card.appendChild(b);
    }
  }
  // Build 415: the camera. The crop sits somewhere in view and the right light is new each time: move the frame onto it
  // with the arrows and set the light with the slider (too dark or too bright shows), then take the shot
  cameraView(body) {
    const s = this.state, g = this.game, Sh = this.photoShot, sp = s.species[Sh.shot.sp], P = S.webOf(s).page, C = CONFIG.online.webColours;
    body.appendChild(el('div', 'pc-sec', `Photographing ${esc(sp?.name || 'a crop')}`));
    const cv = document.createElement('canvas'); cv.width = 96; cv.height = 64; cv.className = 'web-cam'; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
    x.fillStyle = P.c1 != null ? C[P.c1] : '#d9cfb8'; x.fillRect(0, 0, 96, 64); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(0, 40, 96, 24);
    x.save(); x.filter = `brightness(${(Sh.light / Sh.shot.ideal).toFixed(2)})`; if (sp) x.drawImage(produceSprite(sp), 48 - 16 + (Sh.shot.ox + Sh.cx) * 2, 32 - 16 + (Sh.shot.oy + Sh.cy) * 2, 32, 32); x.restore();   // the arrows move the crop
    x.strokeStyle = '#ffffff'; x.lineWidth = 2; for (const [a, b2, c2, d] of [[30, 14, 38, 14], [30, 14, 30, 22], [66, 14, 58, 14], [66, 14, 66, 22], [30, 50, 38, 50], [30, 50, 30, 42], [66, 50, 58, 50], [66, 50, 66, 42]]) { x.beginPath(); x.moveTo(a, b2); x.lineTo(c2, d); x.stroke(); }
    body.appendChild(cv);
    const row = el('div', 'web-cam-row'), mv = (dx, dy, t) => { const b = el('button', 'small', t); b.onclick = () => { Sh.cx += dx; Sh.cy += dy; this.refresh(); }; row.appendChild(b); };
    mv(-1, 0, '◀'); mv(0, -1, '▲'); mv(0, 1, '▼'); mv(1, 0, '▶'); body.appendChild(row);
    const lr = el('div', 'web-field'); lr.appendChild(el('span', null, 'Light')); const sl = document.createElement('input'); sl.type = 'range'; sl.min = 0; sl.max = 100; sl.value = Sh.light; sl.oninput = () => { Sh.light = +sl.value; }; sl.onchange = () => this.refresh(); lr.appendChild(sl); body.appendChild(lr);
    body.appendChild(el('div', 'muted', 'Centre the crop in the white corners and set the light so it looks true: not dark, not washed out.'));
    const act = el('div', 'coop-row'), take = el('button', 'primary', 'Take the photo'); take.onclick = () => { const r = S.takePhoto(s, Sh.shot, Sh.cx, Sh.cy, Sh.light); if (r.msg) this.toastRes(r); if (r.ok) { g.sound.play('register'); g.save(); } this.photoShot = null; this.refresh(); };
    const back = el('button', 'small', 'Back'); back.onclick = () => { this.photoShot = null; this.refresh(); }; act.append(take, back); body.appendChild(act);
  }
  // Build 408: the website, at the desk. Your shop's page as a buyer sees it; the stage being built and its design work (for
  // the first, the banner: a name typed, two colours, a logo); then the next stage to buy, with what it does to the numbers
  webTab(body) {
    const s = this.state, g = this.game, OL = CONFIG.online, W = S.webOf(s), P = W.page, C = OL.webColours, done = r => { if (r.msg) this.toastRes(r); if (r.ok) { g.sound.play('register'); g.save(); } this.refresh(); };
    if (this.photoShot) { this.cameraView(body); return; }   // Build 415: the camera, taking a crop's photo
    const page = el('div', 'web-page'), slug = S.webAddress(s);
    page.appendChild(el('div', 'web-bar', `<i></i><i></i><i></i><span>www.${esc(slug)}.farm</span>`));
    const live = W.stage >= 1 || W.build?.stage === 1, ban = el('div', 'web-banner'); if (live && P.c1 != null) { ban.style.background = C[P.c1]; ban.style.color = C[P.c2 ?? 8]; }
    if (P.logo) { const cv = document.createElement('canvas'); cv.width = 12; cv.height = 12; cv.className = 'web-logo'; cv.getContext('2d').drawImage(webLogo(P.logo, C[P.c2 ?? 7]), 0, 0); ban.appendChild(cv); }
    const nm = el('b', 'web-name', esc(P.name || (live ? 'Name your shop' : 'No page yet'))); ban.appendChild(nm); page.appendChild(ban);
    const L = S.listedCrates(s), wb = el('div', 'web-body'); page.appendChild(wb);   // Build 415: what is listed shows on the page by itself, a tile a crate
    if (W.stage < 1) wb.appendChild(el('span', 'muted', 'Buyers find the shop by its listings alone.'));
    else if (!L.length) wb.appendChild(el('span', 'muted', 'Nothing for sale: set crates on the racks.'));
    else { wb.appendChild(el('div', 'web-sub', `${L.length} ${L.length === 1 ? 'crate' : 'crates'} for sale`)); const grid = el('div', 'web-grid'); wb.appendChild(grid);
      for (const r0 of L.slice(0, 8)) { const sp = S.leadSpecies(r0.c), ph = S.photoOf(s, sp), tile = el('div', 'web-tile' + (ph ? ' photo' : '')), cv = document.createElement('canvas'); cv.width = 16; cv.height = 16;
        if (sp && s.species[sp]) cv.getContext('2d').drawImage(produceSprite(s.species[sp]), 0, 0, 16, 16); tile.appendChild(cv);
        tile.appendChild(el('span', null, esc(S.crateWords(s, r0.c)))); tile.appendChild(el('b', null, formatMoney(Math.round(S.goodsWorth(s, r0.c) * S.shopRate(s).total * 100) / 100))); grid.appendChild(tile); }
      if (L.length > 8) grid.appendChild(el('div', 'web-tile more', `+${L.length - 8} more`)); }
    if (W.stage >= 3 && (P.featured || []).length) { const strip = el('div', 'web-reviews'); for (const f of P.featured) strip.appendChild(el('div', 'web-review', `<b>${'★'.repeat(f.stars)}</b><span>“${esc(f.text)}”</span><small>${esc(f.who)}</small>`)); page.appendChild(strip); }   // Build 416: the reviews you chose
    if (!W.stage && !W.build) page.classList.add('blank'); body.appendChild(page);
    if (W.stage) body.appendChild(el('div', 'web-now', `The site now: rate <b>+${S.webRate(s).toFixed(2)}</b> (×${S.shopRate(s).total.toFixed(2)} in all), buyers <b>+${Math.round(S.webPace(s) * 100)}%</b> (${S.shopDemand(s)} orders a day)`));   // Build 408: what it adds, in numbers
    if (W.build) {
      const st = OL.web[W.build.stage - 1], ready = S.webReady(s);
      body.appendChild(el('div', 'pc-sec', `${esc(st.name)} · ${ready ? 'built: design it, then publish' : `being built, ready on day ${W.build.ready}`}`));
      if (W.build.stage === 1) {
        { const ra = el('div', 'web-field'); ra.appendChild(el('span', null, 'Web address')); const ai = document.createElement('input'); ai.type = 'text'; ai.maxLength = 24; ai.value = P.addr || ''; ai.placeholder = S.webAddress(s); ai.oninput = () => { S.setAddress(s, ai.value); page.querySelector('.web-bar span').textContent = `www.${S.webAddress(s)}.farm`; }; ai.onchange = () => { g.save(); this.refresh(); }; ra.appendChild(ai); body.appendChild(ra); }   // Build 415: yours to choose
        const r1 = el('div', 'web-field'); r1.appendChild(el('span', null, 'Shop name')); const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 20; inp.value = P.name || ''; inp.placeholder = 'Type a name';
        inp.oninput = () => { S.setPage(s, { name: inp.value }); nm.textContent = P.name || 'Name your shop'; }; inp.onchange = () => { g.save(); this.refresh(); }; r1.appendChild(inp); body.appendChild(r1);
        for (const [k, label] of [['c1', 'Banner colour'], ['c2', 'Lettering colour']]) { const r = el('div', 'web-field'); r.appendChild(el('span', null, label)); const sw = el('div', 'web-swatches');
          C.forEach((c, i) => { const b = el('button', 'web-sw' + (P[k] === i ? ' on' : '')); b.style.background = c; b.title = c; b.onclick = () => { S.setPage(s, { [k]: i }); g.sound.play('ui'); g.save(); this.refresh(); }; sw.appendChild(b); }); r.appendChild(sw); body.appendChild(r); }
        { const r = el('div', 'web-field'); r.appendChild(el('span', null, 'Logo')); const lg = el('div', 'web-swatches');
          for (const k of OL.webLogos) { const b = el('button', 'web-lg' + (P.logo === k ? ' on' : '')), cv = document.createElement('canvas'); cv.width = 12; cv.height = 12; cv.getContext('2d').drawImage(webLogo(k, C[P.c2 ?? 7]), 0, 0); b.appendChild(cv); b.title = k; if (P.c1 != null) b.style.background = C[P.c1]; b.onclick = () => { S.setPage(s, { logo: k }); g.sound.play('ui'); g.save(); this.refresh(); }; lg.appendChild(b); }
          r.appendChild(lg); body.appendChild(r); }
        if (P.c1 != null && P.c1 === P.c2) body.appendChild(el('div', 'pc-note warn', 'The banner and its lettering need different colours.'));
      }
      const pb = el('button', ready && (W.build.stage !== 1 || S.bannerDone(s)) ? 'primary' : null, 'Publish'); pb.disabled = !ready || (W.build.stage === 1 && !S.bannerDone(s)); pb.onclick = () => done(S.publishStage(s)); body.appendChild(pb);
    }
    if (W.stage >= 2 || W.build?.stage === 2) {   // Build 415: photos, a crop at a time
      const kinds = [...new Set([...L.map(r0 => S.leadSpecies(r0.c)).filter(Boolean), ...Object.keys(P.photos || {})])].filter(k => s.species[k]);
      body.appendChild(el('div', 'pc-sec', `Your crops' photos · ${Object.keys(P.photos || {}).length}`)); body.appendChild(el('div', 'muted', `A crate of a crop with a photo sells sooner: up to ${Math.round(CONFIG.online.photoSpeed * 100)}% faster for a perfect shot. Each crop you list can have one; your best is kept.`));
      if (!kinds.length) body.appendChild(el('div', 'muted', 'List some crates first: their crops show here.'));
      for (const k of kinds) { const q = (P.photos || {})[k] || 0, row = el('div', 'pc-row shop-row web-stage', `<span><b>${esc(s.species[k].name)}</b><small>${q ? `photo ${Math.round(q * 100)}%: sells ${Math.round(q * CONFIG.online.photoSpeed * 100)}% faster` : 'no photo yet'}</small></span>`), b = el('button', 'small' + (q ? '' : ' primary'), q ? 'Retake' : 'Photograph'); b.onclick = () => { this.photoShot = { shot: S.newShot(s, k), cx: 0, cy: 0, light: 50 }; g.sound.play('ui'); this.refresh(); }; row.appendChild(b); body.appendChild(row); }
    }
    if (W.stage >= 3 || W.build?.stage === 3) {   // Build 416: choose the reviews to show
      const R = s.shop.reviews, F = P.featured || [], on = r0 => F.some(f => f.who === r0.who && f.text === r0.text && f.day === r0.day);
      body.appendChild(el('div', 'pc-sec', `Reviews on show · ${F.length} / ${CONFIG.online.feature}`));
      if (!R.length) body.appendChild(el('div', 'muted', 'No reviews yet: deliver some orders.'));
      [...R.keys()].reverse().slice(0, 10).forEach(i => { const r0 = R[i], row = el('div', 'pc-row shop-row web-stage', `<span><b>${'★'.repeat(r0.stars)}${'☆'.repeat(5 - r0.stars)}</b> ${esc(r0.who || '')}<small>“${esc(r0.text || '')}” · day ${r0.day}</small></span>`), b = el('button', 'small' + (on(r0) ? ' primary' : ''), on(r0) ? 'On show' : 'Show it'); b.onclick = () => { const res = S.featureReview(s, i); if (res.msg) this.toastRes(res); g.save(); this.refresh(); }; row.appendChild(b); body.appendChild(row); });
    }
    const N = S.webNext(s);
    body.appendChild(el('div', 'pc-sec', 'Stages'));
    OL.web.forEach((st, i) => { const isLive = i < W.stage, isBuild = W.build?.stage === i + 1, isNext = !W.build && N?.i === i;
      const row = el('div', 'pc-row shop-row web-stage' + (isLive ? ' sold' : ''), `<span><b>${i + 1}. ${esc(st.name)}</b><small>${isLive ? 'live' : isBuild ? 'being built' : `${formatMoney(st.price)} · ${st.days} ${st.days === 1 ? 'day' : 'days'} to build${st.open ? '' : ' · coming soon'}`}</small>${isNext && st.open && st.rate ? `<small>Rate ×${N.rateNow.toFixed(2)} → ×${N.rateAfter.toFixed(2)} · buyers ${N.paceNow} → ${N.paceAfter} orders a day</small>` : ''}${!isLive && i > 0 ? `<small>${['', `crates of a photographed crop sell up to ${Math.round(CONFIG.online.photoSpeed * 100)}% sooner`, `reviews count double on the rate: ±${(CONFIG.online.reviewSpan * 2).toFixed(1)}`, 'answer complaints for good reviews; a late order gets a day\'s grace'][i]}</small>` : ''}</span>`);
      if (isNext && st.open) { const b = el('button', s.money >= st.price ? 'primary small' : 'small', 'Build it'); b.disabled = s.money < st.price; b.onclick = () => done(S.buyWebStage(s)); row.appendChild(b); }
      body.appendChild(row); });
  }
  // Build 650: the brewery's two panels
  openMashTun(x, y) {
    const s = this.state, g = this.game, o = s.world.tiles[y * s.world.w + x].obj; if (o?.kind !== 'mashtun') return; const T = CONFIG.brew.tun;
    const done = (r, snd = 'scoop') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
    this.show('Mash tun', body => {
      const powered = S.machinePowered(s, x, y), top = el('div', 'kt-top'); top.appendChild(this.stationArt(() => bakeryLook(S, s, o, 0))); this.help(`One crop to a tun, two ways. Brewed: a grain, root or flower dried in the dryer is malt; ${T.per} or more and ${T.water} pours of water mash into wort in ${T.mins} minutes, for the copper. Grain makes ale, a root root beer, a flower mead. Pressed: fresh fruit goes in dry; ${T.per} or more press into juice in ${T.mins} minutes, and a spoon of yeast casks it straight off, no boil. Vine fruit makes wine, other fruit cider. More in it, stronger.`);   /* Build 696 */
      { const st = el('div', 'grow'); top.appendChild(st); const M = S.makingOf(s, o), press = !!M?.press, ready = S.tunMalt(o) >= T.per && (press || (o.water || 0) >= T.water); this.uiStats(st, [[`${S.tunMalt(o)} / ${T.holds}`, press ? 'fruit' : 'malt', S.tunMalt(o) < T.per && !o.wort ? 'warn' : ''], press ? ['—', 'no water for fruit'] : [`${o.water || 0} / ${T.water}`, 'water', (o.water || 0) < T.water && !o.wort ? 'warn' : ''], [o.wort ? `${o.wort.units}` : ready ? `${Math.max(1, Math.ceil(T.mins - (o.prog || 0)))} min` : '—', o.wort ? (press ? 'juice, in fruit' : 'wort, in malt') : press ? 'to the juice' : 'to the wort']]); body.appendChild(top); }
      { const mk = S.makingOf(s, o); body.appendChild(el('div', 'tun-making', mk ? `Making <b>${mk.words.replace(', from ', '</b> from <b>')}</b>` : 'Making nothing yet: one crop decides the drink')); { const r = el('div', 'coop-row'), b = el('button', 'small', `Wine list · ${S.kindsFound(s, 'wine')} of ${S.WINE_STYLES.length * S.WINE_COLOURS.length}`); b.onclick = () => this.openWineList(x, y, 'wine'); r.appendChild(b); const b2 = el('button', 'small', `Cider list · ${S.kindsFound(s, 'cider')} of ${S.CIDER_STYLES.length * S.CIDER_COLOURS.length}`); b2.style.marginLeft = '6px'; b2.onclick = () => this.openWineList(x, y, 'cider'); r.appendChild(b2); body.appendChild(r); }   /* 711: and the cider list */ }   /* Build 696: what the crop in it makes, always said (700: and the wine list) */
      { const M = S.makingOf(s, o), press = !!M?.press; body.appendChild(el('div', powered && !o.off ? 'muted' : 'pc-note warn', o.off ? 'Switched off.' : !powered ? 'No power: lay line under it to a generator.' : o.wort ? (press ? 'Pressed: stand an empty cask beside the tun and fill it with a spoon of yeast.' : 'Mashed: pour the wort into the copper.') : S.tunMalt(o) >= T.per && (press || (o.water || 0) >= T.water) ? (press ? 'Pressing.' : 'Mashing.') : press ? `Wants ${T.per} fruit or more.` : `Wants ${T.per} malt and ${T.water} pours of water: click it with the can.`)); }
      if (o.wort?.press) this.pocketGrid(body, 'Your yeast · click a spoon to fill an empty cask stood beside the tun', it => it?.kind === 'yeast', i => done(S.tunCask(s, x, y, i), 'drop'), 'No yeast in your pockets: the yeast crock in the bakery keeps it.');
      if (o.wort && !o.wort.press) { const r = el('div', 'coop-row'), b = el('button', 'primary small', 'Pour the wort into the copper'); b.onclick = () => done(S.tunPour(s, x, y), 'drop'); r.appendChild(b); body.appendChild(r); }
      if (!o.wort) body.appendChild(el('div', 'pc-sec', `In it · ${S.tunMalt(o)}`)); if (!o.wort) { const sl = el('div', 'pslots'); if (!o.malt?.length) sl.appendChild(this.pslot(null, s.species, { hint: 'empty' })); for (const m of o.malt || []) sl.appendChild(this.pslot(o.press ? { kind: 'crop', species: m.species, q: m.q, qty: m.qty } : { kind: 'product', product: 'dried', species: m.species, q: m.q, qty: m.qty }, s.species, { hover: true })); body.appendChild(sl); }
      if (!o.wort) this.pocketGrid(body, o.malt?.length ? 'More of the same crop · click to tip the stack in' : 'Malt to brew, or fresh fruit to press · click to tip the stack in', it => (S.isMalt(s, it) || S.isPress(s, it)) && (!o.malt?.length || it.species === o.malt[0].species), i => done(S.tunLoad(s, x, y, i)), o.malt?.length ? 'No more of that crop in your pockets.' : 'Nothing for the tun in your pockets: dry a grain, root or flower in the dryer, or bring fresh fruit.');
    }, 'mashtun');
    this.openPanel.watch = () => JSON.stringify([S.tunMalt(o), o.water, !!o.wort, Math.floor((o.prog || 0) / 5), s.inventory.slots.map(it => it && it.kind + it.qty), S.objTiles(s, 'cask').filter(q => !S.caskFull(q.t.obj)).length]);
  }
  // Build 700 (Cillian: kinds of wine, found by breeding but never blind): every wine, its rank and what it pays; the clues on the
  // rows (the fruit's taste) and the columns (its skin); the ones you have casked show their bottle
  // Build 713 (Cillian: the lists looked bland): each taste, skin and aroma its own colour, as a pill; the rarity colours brighter, each cell tinted by its rarity;
  // the lists of one station as tabs along the top
  static LIST_RC = ['#8a7a62', '#3f9a2a', '#7d92a8', '#d29a14', '#d29a14'];   /* 715 (Cillian: why is it red if it is made?): everyday a plain warm grey, red read as wrong */
  static LIST_COL = { herbal: '#3e8e2e', citrus: '#d1a000', tropical: '#e0762a', floral: '#a050c0', spicy: '#d23a2a', malty: '#9a6a2a', earthy: '#7a5634', plain: '#8f8170', sweet: '#d48a12', nutty: '#a0643a', zesty: '#8fae12', fruity: '#e0762a', grassy: '#5aa02a', crisp: '#b8b012', spiced: '#d23a2a', red: '#a8263a', rose: '#e0688a', white: '#c4ae2c', golden: '#d1a000', pink: '#e682a4', dark: '#6a3a8a' };
  listPill(k, word) { return `<b class="wl-pill" style="background:${UI.LIST_COL[k] || '#8f8170'}">${word}</b>`; }
  listTabs(body, kinds, kind, open) { const t = el('div', 'st-tabs wl-tabs'); for (const k of kinds) { const b = el('button', k === kind ? 'primary small' : 'small', k[0].toUpperCase() + k.slice(1)); b.onclick = () => open(k); t.appendChild(b); } body.appendChild(t); }
  listCell(rk, got, top) { const RC = UI.LIST_RC, c = el('div', 'wl-cell' + (got ? '' : ' off') + (top ? ' wl-top' : '')); c.style.borderColor = RC[rk]; c.style.background = `${RC[rk]}${got ? '38' : '14'}`; return c; }
  openWineList(x, y, kind = 'wine') {   // Build 711: the cider list too, on the same lines
    if (S.BREW_KINDS.includes(kind)) return this.openBrewList(x, y, kind);   /* 712 */
    const s = this.state, P = CONFIG.brew.press, RC = UI.LIST_RC, cider = kind === 'cider';   /* 703 (Cillian: the colours, so the list is bright); 705: the foil's colours, so a rarity looks the same on the bottle, the card and the list */
    const STYLE = cider ? { plain: ['Plain', 'no strong note, like an apple'], grassy: ['Grassy', 'tastes green, like a rhubarb'], tropical: ['Tropical', 'tastes tropical, like a mango'], crisp: ['Crisp', 'tastes of citrus, like a lemon'], floral: ['Floral', 'tastes floral, like a pear'], spiced: ['Spiced', 'hot, like a chilli'] }
      : { plain: ['Plain', 'no strong note, like a grape · +0'], grassy: ['Grassy', 'tastes green, like a cucumber or pea · +1'], tropical: ['Tropical', 'tastes tropical, like a passion fruit · +0'], crisp: ['Crisp', 'tastes of citrus, like a lime · +1'], floral: ['Floral', 'tastes floral, like a pear · +1'] };   /* 709: the steps that make the rank (711: said by taste, never by pairing) */
    const SKIN = cider ? { golden: ['Golden', 'yellow or green skin'], pink: ['Pink', 'red or orange skin'], dark: ['Dark', 'blue or purple skin, like a blueberry'] }
      : { red: ['Red', 'red, blue or purple skin · +0'], rose: ['Rosé', 'orange skin, the rare one between · +3'], white: ['White', 'yellow or green skin · +1'] };
    const STYLES = cider ? S.CIDER_STYLES : S.WINE_STYLES, COLOURS = cider ? S.CIDER_COLOURS : S.WINE_COLOURS, found = cider ? s.ciders : s.wines, word = cider ? 'cider' : 'wine';
    this.show(cider ? 'Cider list' : 'Wine list', body => {
      this.help(cider ? 'A cider is named by its fruit: the taste picks the style, the skin the colour, and heat makes it spiced. A cider a wild fruit already makes is everyday; one that takes a cross (a dark floral, say) is uncommon and pays a little more. It matures in the cave like wine, and the bottle takes its fruit\'s own colour. Cider is pressed from tree, bush or gourd fruit; a crop\'s card says what it presses into before you plant it.'
        : 'A wine is named by its fruit: the taste picks the style, the skin the colour. How rare it is adds up: the skin\'s step (red +0, white +1, rosé +3) and the taste\'s (plain and tropical +0, the rest +1): everyday, uncommon, rare, very rare, rarest. A rarer wine pays more a bottle, and ageing in the cave multiplies that. A first rosé is luck, about one cross in eight; a rosé crossed with a rosé is rosé nine times in ten. A wine is pressed from vine fruit; a cross keeps its parents\' tastes, half and half. A crop\'s card says what it presses into before you plant it.');
      this.listTabs(body, ['wine', 'cider'], kind, k => this.openWineList(x, y, k)); body.appendChild(el('div', 'muted wl-count', `${S.kindsFound(s, kind)} of ${STYLES.length * COLOURS.length} made`));
      const grid = el('div', 'wine-list'); grid.appendChild(el('div', '')); for (const c of COLOURS) grid.appendChild(el('div', 'wl-head', `${this.listPill(c, SKIN[c][0])}<span>${SKIN[c][1]}</span>`));
      for (const st of STYLES) { grid.appendChild(el('div', 'wl-head wl-row', `${this.listPill(st, STYLE[st][0])}<span>${STYLE[st][1]}</span>`));
        for (const c of COLOURS) { const rk = S.kindRank(kind, st, c), R = S.WINE_RANKS[rk], got = !!found?.[`${st} ${c}`], cell = this.listCell(rk, got, rk >= 4);
          const cv = document.createElement('canvas'); cv.width = 48; cv.height = 48; const X = cv.getContext('2d'); X.imageSmoothingEnabled = false; X.drawImage(drinkBottleIcon({ brewKind: kind, colours: [S.listColour(s, kind, `${st} ${c}`) || P.colours[c]], rank: rk }), 0, 0, 48, 48);   /* 714: the one you made, in its colour */ cell.appendChild(cv);
          cell.appendChild(el('div', 'wl-text', `<span style="color:${RC[rk]}">${R}</span><span>×${P.rankMult[rk]}</span><span class="muted">${got ? 'made' : 'not yet'}</span>`)); cell.title = `${S.wineWords(st, c)} ${word}: ${STYLE[st][1]}, ${SKIN[c][1]}`; grid.appendChild(cell); } }
      body.appendChild(grid);
      const r = el('div', 'coop-row'), b = el('button', 'small', 'Back to the tun'); b.onclick = () => this.openMashTun(x, y); r.appendChild(b); body.appendChild(r);
    }, 'winelist');
  }
  // Build 712 (Cillian: hops must matter, with their own rarity): ale, root beer and mead on the same lines as wine. The rows are the
  // malt's taste (the body), the columns the hop's own taste (the aroma); the steps add up to the rarity. Kept by the copper
  openBrewList(x, y, kind = 'ale') {
    const s = this.state, P = CONFIG.brew.press, A = CONFIG.brew.ale, RC = UI.LIST_RC, BODIES = S.bodiesOf(kind), found = s[S.LIST_OF[kind]];
    const LIKE = { ale: { malty: 'barley or wheat', sweet: 'corn', nutty: 'oats' }, 'root beer': { earthy: 'potato or turnip', sweet: 'beetroot', nutty: 'peanut', zesty: 'ginger' }, mead: { floral: 'lavender or saffron' } }[kind];
    const TASTE = { malty: 'no strong note', earthy: 'no strong note', plain: 'no strong note', sweet: 'tastes sweet', nutty: 'tastes nutty', zesty: 'tastes of citrus', floral: 'tastes floral', fruity: 'tastes tropical' };
    const BODY = b => `${TASTE[b]}${LIKE[b] ? `, like ${LIKE[b]}` : ', from a cross'} · +${S.bodyStep(kind, b)}`;
    const AROMA = { herbal: ['Herbal', 'tastes green, the wild hop'], citrus: ['Citrus', 'the hop tastes of citrus'], tropical: ['Tropical', 'the hop tastes tropical'], floral: ['Floral', 'the hop tastes floral'], spicy: ['Spicy', 'the hop is hot, like a chilli'] };
    this.show(`${kind[0].toUpperCase() + kind.slice(1)} list`, body => {
      this.help(`A ${kind} is named by its two crops' tastes: the malt's strongest taste is its body, the hop's own taste its aroma. How rare it is adds up: the body (a taste a wild ${kind === 'ale' ? 'grain' : kind === 'mead' ? 'flower' : 'root'} has +0, one a cross brings +1) and the aroma (herbal, the wild hop's, +0; any other +1). Rarer pays more a bottle. A crop bred to keep the hops' trait and pick up a citrus, tropical, floral or hot taste is a new aroma. A crop's card says its body or its aroma before you plant it. The boil's colour is a look, not a rarity.`);
      this.listTabs(body, S.BREW_KINDS, kind, k => this.openBrewList(x, y, k)); body.appendChild(el('div', 'muted wl-count', `${S.kindsFound(s, kind)} of ${BODIES.length * S.AROMAS.length} made`));
      const grid = el('div', 'wine-list'); grid.style.gridTemplateColumns = `130px repeat(${S.AROMAS.length}, 1fr)`; grid.appendChild(el('div', '')); for (const a of S.AROMAS) grid.appendChild(el('div', 'wl-head', `${this.listPill(a, AROMA[a][0])}<span>${AROMA[a][1]} · +${A.aromaStep[a] ?? 1}</span>`));
      for (const b of BODIES) { grid.appendChild(el('div', 'wl-head wl-row', `${this.listPill(b, b[0].toUpperCase() + b.slice(1))}<span>${BODY(b)}</span>`));
        for (const a of S.AROMAS) { const rk = S.kindRank(kind, b, a), got = !!found?.[`${b} ${a}`], cell = this.listCell(rk, got, rk >= 4); cell.classList.add('wl-brew');
          const cv = document.createElement('canvas'); cv.width = 32; cv.height = 32; const X = cv.getContext('2d'); X.imageSmoothingEnabled = false; X.drawImage(drinkBottleIcon({ brewKind: kind, colours: [S.listColour(s, kind, `${b} ${a}`) || CONFIG.brew.copper.colours.amber], rank: rk }), 0, 0, 32, 32);   /* 714 */ cell.appendChild(cv);
          cell.appendChild(el('div', 'wl-text', `<span style="color:${RC[rk]}">${S.WINE_RANKS[rk]}</span><span>×${P.rankMult[rk]}</span><span class="muted">${got ? 'made' : 'not yet'}</span>`)); cell.title = `${b} ${kind}, ${a}-hopped: ${BODY(b)}; ${AROMA[a][1]}`; grid.appendChild(cell); } }
      body.appendChild(grid);
      const r = el('div', 'coop-row'), bk = el('button', 'small', 'Back to the copper'); bk.onclick = () => this.openCopper(x, y); r.appendChild(bk); body.appendChild(r);
    }, 'brewlist');
  }
  openCopper(x, y) {
    const s = this.state, g = this.game, o = s.world.tiles[y * s.world.w + x].obj; if (o?.kind !== 'copper') return; const K = CONFIG.brew.copper;
    const done = (r, snd = 'scoop') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
    this.show('Copper', body => {
      const powered = S.machinePowered(s, x, y), top = el('div', 'kt-top'), A = S.aleOf(s, o); top.appendChild(this.stationArt(() => bakeryLook(S, s, o, 0))); this.help(`The wort boils with power. One hop crop to a copper, up to ${K.hops}: they make it bitter and are worth more a bottle; none, and it is flat. A crop bred to carry the hops' trait is a hop: its own taste is the drink's aroma (herbal, citrus, tropical, floral or spicy), a dearer one pays more. The malt names the drink and its taste the body; the two add up to how rare it is. The boil sets the colour: under ${K.pale} minutes pale, under ${K.amber} amber, longer a stout. The malt sets the strength: ${K.session} and up ale, ${K.strong} and up strong ale, under that small beer. Stop it after ${K.minBoil} minutes at the earliest, then take the bottles.`);
      { const st = el('div', 'grow'); top.appendChild(st); this.uiStats(st, [[o.wort ? `${Math.floor(o.boil || 0)} min` : '—', 'on the boil'], [o.wort ? S.colourOf(o) : '—', 'colour'], [`${S.copperHopsIn(o)} / ${K.hops}`, 'hops', o.wort && !S.copperHopsIn(o) ? 'warn' : ''], [A ? `${A.bottles}` : '—', A ? `bottles · ${formatMoney(A.each)} each` : 'bottles']]); body.appendChild(top); }
      { const kd = (o.wort && CONFIG.brew.brewed[s.species[o.wort.species]?.genome?.family]) || 'ale', r = el('div', 'coop-row'), b = el('button', 'small', `${kd[0].toUpperCase() + kd.slice(1)} list · ${S.kindsFound(s, kd)} of ${S.bodiesOf(kd).length * S.AROMAS.length}`); b.onclick = () => this.openBrewList(x, y, kd); r.appendChild(b); body.appendChild(r); }   /* 712: the list for what is in it */
      body.appendChild(el('div', powered && !o.off ? 'muted' : 'pc-note warn', o.off ? 'Switched off.' : !o.wort ? 'Empty: the tun pours its wort in.' : !powered ? 'No power: lay line under it to a generator.' : o.done ? `Off the boil: ${A.name}. Take the bottles.` : (o.boil || 0) < K.minBoil ? 'Coming to the boil.' : `Boiling: ${A.name} if you stop it now.`));
      if (o.wort) { const r = el('div', 'coop-row'); if (!o.done) { const b = el('button', (o.boil || 0) >= K.minBoil ? 'primary small' : 'small', 'Stop the boil'); b.disabled = (o.boil || 0) < K.minBoil; b.onclick = () => done(S.copperStop(s, x, y), 'drop'); r.appendChild(b); } else { const b = el('button', 'small', `Bottle it green · ${Math.round(CONFIG.brew.cask.green * 100)}%`); b.title = 'Straight from the copper, flat: a cask in the cave makes more of it'; b.onclick = () => done(S.takeBottles(s, x, y), 'pickup'); r.appendChild(b); } body.appendChild(r); }
      if (o.wort && o.done) this.pocketGrid(body, 'Your yeast · click a spoon to fill an empty cask stood beside the copper', it => it?.kind === 'yeast', i => done(S.copperCask(s, x, y, i), 'drop'), 'No yeast in your pockets: the yeast crock in the bakery keeps it. A cask conditions on a shelf in the cave and is worth more by the day.');   /* Build 651 (657: the cask stands by) */
      body.appendChild(el('div', 'pc-sec', `Hops · ${S.copperHopsIn(o)}`)); { const sl = el('div', 'pslots'); if (!o.hops?.length) sl.appendChild(this.pslot(null, s.species, { hint: 'none' })); for (const h of o.hops || []) sl.appendChild(this.pslot({ kind: 'crop', species: h.species, q: h.q, qty: h.qty }, s.species, { hover: true })); body.appendChild(sl); }
      if (o.wort && !o.done) this.pocketGrid(body, 'Your hops, or a crop bred to carry their trait · one kind to a copper', it => S.isHops(s, it), i => done(S.copperHops(s, x, y, i)), 'No hops in your pockets: they grow on a bine from the brewery\'s seeds, and a crop bred with them may carry their trait.');
    }, 'copper');
    this.openPanel.watch = () => JSON.stringify([!!o.wort, Math.floor(o.boil || 0), S.copperHopsIn(o), !!o.done, s.inventory.slots.map(it => it && it.kind + it.qty)]);
  }
  openChurn(x, y) {
    const s = this.state, g = this.game, o = s.world.tiles[y * s.world.w + x].obj; if (o?.kind !== 'churn') return; const C = CONFIG.kitchen.churn;
    const done = (r, snd = 'scoop') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
    this.show('Butter churn', body => {
      const powered = S.machinePowered(s, x, y), top = el('div', 'kt-top'); top.appendChild(this.stationArt(() => bakeryLook(S, s, o, 0))); this.help(`Milk in, butter out: ${C.per} bottles make a block every ${C.mins / 60 === 1 ? 'hour' : C.mins / 60 + ' hours'} while it has power, worth ${C.mult}× the milk. Butter keeps a few days, far longer in the fridge. It goes in a dough at the mixing bowl, or wrapped in butter paper it sells by the van. Butter you took out can be wrapped here later; the paper comes from your pockets, the porch chest or a chest on the churn's power line. A belt leading away takes the blocks to a packer or a mixer.`); { const st = el('div', 'grow'); top.appendChild(st); this.uiStats(st, [[`${S.churnMilk(o)} / ${C.holds}`, 'milk'], [`${S.churnButter(o)}`, 'butter'], [o.off ? 'Off' : powered ? 'On' : 'No power', 'power', !o.off && powered ? 'good' : 'warn']]); }   /* Build 560 */ body.appendChild(top);
      const two = el('div', 'kt-parts even'), left = el('div'), right = el('div'); two.append(left, right); body.appendChild(two);
      left.appendChild(el('div', 'pc-sec', `Milk · ${S.churnMilk(o)} / ${C.holds}`));
      { const sl = el('div', 'pslots'); if (!o.milk?.length) sl.appendChild(this.pslot(null, s.species, { hint: 'empty' })); for (const m of o.milk || []) sl.appendChild(this.pslot({ kind: 'milk', species: m.species, q: m.q, made: m.made, qty: m.qty }, s.species, { hover: true })); left.appendChild(sl); }
      left.appendChild(el('div', powered && !o.off ? 'muted' : 'pc-note warn', o.off ? 'Switched off.' : !powered ? 'No power: lay line under it to a generator.' : S.churnButter(o) >= C.out ? 'Full of butter: take it out.' : S.churnMilk(o) >= C.per ? `Churning: ${Math.max(1, Math.ceil(C.mins - (o.prog || 0)))} minutes to the next block.` : `Idle: ${C.per} bottles make a block.`));
      right.appendChild(el('div', 'pc-sec', `Butter · ${S.churnButter(o)}`));
      { const sl = el('div', 'pslots'); for (const b of o.out || []) sl.appendChild(this.pslot({ kind: 'butter', species: b.species, q: b.q, made: b.made, qty: b.qty }, s.species, { hover: true })); if (!S.churnButter(o)) sl.appendChild(this.pslot(null, s.species, { hint: 'empty' })); right.appendChild(sl);
        const r = el('div', 'coop-row'), b1 = el('button', S.churnButter(o) ? 'primary small' : 'small', 'Take the butter'); b1.disabled = !S.churnButter(o); b1.onclick = () => done(S.takeButter(s, x, y)); r.appendChild(b1);
        const held = s.inventory.slots.reduce((n, it) => n + (it?.kind === 'butter' ? it.qty : 0), 0), all = S.churnButter(o) + held, paper = S.butterPaper(s, x, y), b2 = el('button', 'small', all ? `Wrap all ${all} to sell` : 'Wrap to sell'); b2.disabled = !all || !paper; b2.title = 'The butter here and in your pockets, a sheet of butter paper each'; b2.onclick = () => done(S.wrapButter(s, x, y), 'drop'); r.appendChild(b2);
        r.appendChild(el('span', paper ? 'muted' : 'pc-note warn', paper ? `${paper} butter paper` : 'No butter paper: order some at the Kitchen supplies sign')); right.appendChild(r);
        if (held) this.pocketGrid(body, 'Your butter · click to wrap the stack', it => it.kind === 'butter', i => done(S.wrapButter(s, x, y, i), 'drop'), ''); }
      this.pocketGrid(body, 'Your milk · click to pour the stack in', it => it.kind === 'milk', i => done(S.loadChurn(s, x, y, i)), 'No milk in your pockets. Cows give it at the barn.');
    }, 'churn');
    this.openPanel.watch = () => JSON.stringify([S.butterPaper(s, x, y), S.churnMilk(o), S.churnButter(o), Math.floor((o.prog || 0) / 5), s.inventory.slots.map(it => it && it.kind + it.qty)]);
  }
  // the crock: four steps down the side, the one you are on lit
  openCrock(x, y) {
    const s = this.state, g = this.game, o = s.world.tiles[y * s.world.w + x].obj; if (o?.kind !== 'crock') return; const C = CONFIG.kitchen.crock;
    this.show('Yeast crock', body => {
      const done = (r, snd = 'switch') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
      const st = S.crockStage(o), fruit = (o.fruit || []).reduce((a, it) => a + it.qty, 0), pressed = o.pressed || 0, step = st === 'live' ? 4 : st === 'strain' ? 3 : st === 'ferment' ? 2 : pressed >= C.presses ? 1 : 0;
      const top = el('div', 'kt-top'); top.appendChild(this.stationArt(() => bakeryLook(S, s, o, 0), 7));
      const steps = el('div', 'kt-steps grow'); [['Mash', `${C.fruit} sweet fruit, pressed to pulp: wild yeast lives on their skins`], ['Water', `${C.water} cups from the can, and the lid goes on`], ['Ferment', 'Two nights: the yeast eats the fruit\'s sugar'], ['Strain', 'The pulp comes out for the compost'], ['Grow', 'Sugar and water; it grows as long as some is left in']].forEach(([h, t], i) => steps.appendChild(el('div', 'kt-step' + (i === step ? ' on' : i < step ? ' done' : ''), `<b>${i + 1}</b><span><b>${h}</b> ${t}</span>`))); top.appendChild(steps); body.appendChild(top);
      const btn = (label, go, can = true, snd) => { const b = el('button', can ? 'primary' : null, label); b.disabled = !can; b.onclick = () => done(go(), snd); acts.appendChild(b); }, acts = el('div', 'kt-acts');
      if (step === 0) {
        body.appendChild(el('div', 'pc-sec', `Fruit · ${fruit} / ${C.fruit}${pressed ? ` · pressed ${pressed} / ${C.presses}` : ''}`));
        { const sl = el('div', 'pslots'); if (!fruit) sl.appendChild(this.pslot(null, s.species, { hint: 'empty' })); for (const it of o.fruit || []) sl.appendChild(this.pslot({ kind: 'crop', species: it.species, q: it.q, qty: it.qty }, s.species, { hover: true })); body.appendChild(sl); }
        body.appendChild(el('div', 'kt-done', `<b style="width:${pressed / C.presses * 100}%"></b>`)); body.appendChild(acts); btn(fruit < C.fruit ? `${C.fruit - fruit} more fruit to press` : 'Press the fruit', () => S.crockPress(s, x, y), fruit >= C.fruit, 'splat');
        this.pocketGrid(body, 'Your sweet fruit · click to put it in', it => it.kind === 'crop' && S.crockFruit(s.species[it.species]), i => done(S.crockAddFruit(s, x, y, i), 'rackPlace'), 'No sweet fruit in your pockets: strawberry, blueberry, melon, tomato or pumpkin.');
      } else if (step === 1) { body.appendChild(el('div', 'pc-sec', `Water · ${o.water || 0} / ${C.water} cups`)); body.appendChild(el('div', 'kt-done water', `<b style="width:${(o.water || 0) / C.water * 100}%"></b>`)); body.appendChild(acts); btn(`Pour a cup in · ${Math.floor(s.can.water)} left in the can`, () => S.crockPour(s, x, y), s.can.water >= 1, 'water'); if (s.can.water < 1) acts.appendChild(el('div', 'muted', 'The can is empty. Fill it at the well.')); }
      else if (step === 2) { body.appendChild(el('div', 'pc-sec', 'Fermenting')); const bar = el('div', 'kt-done', '<b></b>'), w = el('div', 'kt-state'); body.append(bar, w); const live = () => { if (!bar.isConnected) return clearInterval(this.stoveTimer); bar.querySelector('b').style.width = (1 - Math.max(0, o.left) / C.fermentMins) * 100 + '%'; w.textContent = `About ${Math.max(1, Math.ceil(o.left / 60))} hours to go. It works while you sleep.`; }; live(); this.stoveTimer = setInterval(live, 400); }
      else if (step === 3) { body.appendChild(el('div', 'pc-note', 'It has stopped bubbling: clear on top, a pale layer of yeast at the bottom.')); body.appendChild(acts); btn('Strain the pulp out', () => S.crockStrain(s, x, y), true, 'scoop'); }
      else {
        const sec = el('div', 'pc-sec'), bar = el('div', 'kt-done yeast', '<b></b>'), w = el('div', 'kt-state'); body.append(sec, bar, w, acts); const sugar = S.toHand(s, 'sugar');
        const live = () => { if (!bar.isConnected) return clearInterval(this.stoveTimer); sec.textContent = `Live yeast · ${Math.floor(o.yeast + 1e-6)} / ${C.cap} spoons`; bar.querySelector('b').style.width = o.yeast / C.cap * 100 + '%'; w.textContent = o.yeast >= C.cap ? 'Full: scoop some out and it grows again.' : o.sugar > 0 ? `Feeding on ${o.sugar.toFixed(1)} sugar: about ${(o.yeast * C.grow).toFixed(1)} spoons an hour. The more there is, the faster it grows.` : 'Out of sugar: alive, but not growing.'; }; live(); this.stoveTimer = setInterval(live, 400);
        const free = Math.floor(o.yeast + 1e-6) - C.keep; btn(`Scoop out 4`, () => S.scoopYeast(s, x, y, 4), free >= 1, 'scoop'); btn(`Scoop out ${Math.max(0, free)}, leaving ${C.keep} to grow`, () => S.scoopYeast(s, x, y, 99), free >= 1, 'scoop');
        btn(`Feed it 4 sugar and a cup of water · ${sugar} sugar to hand`, () => S.crockFeed(s, x, y, 4), sugar > 0 && s.can.water >= 1, 'water'); body.appendChild(el('div', 'muted', `Each sugar makes ${C.perSugar} spoons. ${!sugar ? 'The sugar works makes it from root crops. ' : s.can.water < 1 ? 'The can is empty: fill it at the well. ' : ''}Unfed, it only waits; it never dies.`));
      }
      this.onClosePanel = () => { clearInterval(this.stoveTimer); this.stoveTimer = null; };
    }, 'crock');
    this.openPanel.watch = () => JSON.stringify([o.stage, o.pressed, o.water, Math.floor(o.yeast || 0), Math.ceil(o.sugar || 0), s.can.water, s.inventory.slots.map(it => it && it.kind + it.qty)]);
  }
  // a meter with the band it should land in, and your best go at this bread marked on it
  bandMeter(label, [lo, hi], top, mark = null) { const m = el('div', 'kt-m'); m.innerHTML = `<span>${label}</span><div class="kt-mbar"><i class="band" style="left:${lo / top * 100}%;width:${(Math.min(hi, top) - lo) / top * 100}%"></i>${mark != null ? `<i class="best" title="Your best" style="left:${Math.min(100, mark / top * 100)}%"></i>` : ''}<b></b></div><em></em>`;
    m.band = (a, b) => { lo = a; hi = b; const i = m.querySelector('.band'); i.style.left = a / top * 100 + '%'; i.style.width = (Math.min(b, top) - a) / top * 100 + '%'; };   // Build 267: a band that moves
    m.set = (v, word, ok = v >= lo && v <= hi) => { m.querySelector('b').style.left = `calc(${Math.min(100, v / top * 100)}% - 2px)`; m.querySelector('em').textContent = word ?? (ok ? 'on' : v < lo ? 'low' : 'high'); m.className = 'kt-m ' + (ok ? 'ok' : 'off'); }; return m; }
  openBowl(x, y) {
    const s = this.state, g = this.game, o = s.world.tiles[y * s.world.w + x].obj; if (o?.kind !== 'bowl') return; const BW = CONFIG.kitchen.bowl;
    this.show('Mixing bowl', body => {
      const done = (r, snd = 'switch') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
      if (o.mix) return this.mixPanel(body, x, y, o, done);   /* Build 834 */
      const B = S.breadOf(o), n = S.doughIn(o), kn = o.knead || 0, open = !kn, up = kn >= 100, J0 = S.judgeBread(s, o), best = S.ensureKitchen(s).book[J0.name]?.mix;
      const ban = el('div', 'kt-ban'); body.appendChild(ban);
      const row = el('div', 'kt-row'), left = el('div', 'kt-left'), right = el('div', 'kt-right'); row.append(left, right); body.appendChild(row);
      const top = el('div', 'kt-top'), art = this.stationArt(() => bakeryLook(S, s, o, 0), 5); top.appendChild(art); const sh = el('div', 'grow'); sh.appendChild(el('div', 'pc-sec', 'Shape'));
      { const hs = el('div', 'kt-heat'); for (const [k, b] of Object.entries(S.BREADS)) { const bt = el('button', (o.shape || 'loaf') === k ? 'primary small' : 'small', b.name); bt.onclick = () => done(S.setShape(s, x, y, k)); hs.appendChild(bt); } this.mixButtons(hs, x, y, o, done); sh.appendChild(hs); sh.appendChild(el('div', 'muted', B.says + '.')); } top.appendChild(sh); left.appendChild(top);
      const parts = el('div', 'kt-parts'); left.appendChild(parts);
      const part = (title, list, key, hint) => { const box = el('div'); parts.appendChild(box); box.appendChild(el('div', 'pc-sec', title)); const sl = el('div', 'pslots'); if (!list?.length) sl.appendChild(this.pslot(null, s.species, { hint })); (list || []).forEach((it, i) => { const p = this.pslot(key === 'flour' ? S.flourItem(s, it) : S.ingItem(s, it), s.species, { hover: true }); if (open) { p.title = 'Click to take it back'; p.onclick = () => done(S.takeFromBowl(s, x, y, key, i), 'scoop'); } sl.appendChild(p); }); box.appendChild(sl); };
      part(`Flour · ${n} / ${BW.flour}`, o.flour, 'flour', 'flour'); part(`In the dough · ${J0.ex} / ${BW.extra}`, o.extra, 'extra', 'fruit, seeds, herbs');
      const pinch = (label, v, have, plus, minus, word) => { const r = el('div', 'kt-pinch'), mi = el('button', 'small', '−'), pl = el('button', 'small', '+'); mi.disabled = !open || !v; pl.disabled = !open || !have || !n; mi.onclick = () => done(minus()); pl.onclick = () => done(plus(), label === 'Water' ? 'water' : 'scoop'); r.append(el('span', null, label), mi, el('b', null, String(v || 0)), pl, el('span', 'muted', word)); left.appendChild(r); };
      pinch('Water', o.water, s.can.water >= 1, () => S.pourWater(s, x, y), () => S.pourOff(s, x, y), s.can.water >= 1 ? `cups · ${Math.floor(s.can.water)} in the can` : 'the can is empty: fill it at the well');
      for (const [k, w, none] of [['yeast', 'Yeast', 'none to hand: the crock grows it'], ['salt', 'Salt', 'none to hand: at the Kitchen supplies sign'], ['sugar', 'Sugar', 'none to hand: the sugar works makes it']]) { const have = S.toHand(s, k); pinch(w, o[k], have, () => S.addPinch(s, x, y, k, 1), () => S.takePinch(s, x, y, k), have ? `spoons · ${have} to hand` : none); }
      // knead, then rise
      const state = el('div', 'kt-state'), acts = el('div', 'kt-acts'), rise = el('div', 'kt-done rise'), pMax = 150;
      if (!up) { const kb = el('div', 'kt-done', `<b style="width:${kn}%"></b>`); left.append(el('div', 'pc-sec', 'Knead'), kb); }
      else { rise.innerHTML = `<i class="win" style="left:${B.proof[0] / pMax * 100}%;width:${(B.proof[1] - B.proof[0]) / pMax * 100}%"></i><i class="hot" style="left:${110 / pMax * 100}%;width:${40 / pMax * 100}%"></i>${best?.proof ? `<i class="best" style="left:${best.proof / pMax * 100}%"></i>` : ''}<b></b>`; left.append(el('div', 'pc-sec', 'Rise'), rise); }
      left.append(state, acts);
      if (open && n) { const b = el('button', o.water ? null : 'primary', 'The usual: water, salt and yeast'); b.title = 'As much as this flour and shape want. You can change it after.'; b.onclick = () => done(S.usualDough(s, x, y), 'water'); acts.appendChild(b); }
      if (!up) { const b = el('button', 'primary', kn ? 'Keep kneading' : 'Knead it'); b.disabled = n < BW.perBag || !o.water; b.onclick = () => done(S.kneadDough(s, x, y), 'flatten'); acts.appendChild(b); }
      else { const b = el('button', 'primary', 'Shape it onto a tray'); b.onclick = () => done(S.ontoTray(s, x, y), 'rackPlace'); acts.appendChild(b); }
      if (n && kn) { const b = el('button', 'small', 'Throw the dough out'); b.onclick = () => done(S.emptyBowl(s, x, y), 'drop'); acts.appendChild(b); }
      // the dough against the shape
      right.appendChild(el('div', 'pc-sec', `${B.name}: the dough it wants`)); const meters = el('div', 'kt-meters'); right.appendChild(meters); const per = v => n ? v / n * 12 : 0;
      const mW = this.bandMeter('Water', B.water, 1.6, best && J0.soak ? best.water / best.flour / J0.soak : null), mS = this.bandMeter('Salt', [2, 4], 8, best ? best.salt / best.flour * 12 : null), mG = this.bandMeter('Gluten', [Math.min(0.9, B.lift[0]), B.lift[0] ? 1 : 1], 1), mL = this.bandMeter('Lift', B.lift, 1);
      meters.append(mW, mS, mG, mL); const tHead = el('div', 'pc-sec', 'Taste'); right.appendChild(tHead); const tm = el('div', 'kt-meters'), tEls = {}; right.appendChild(tm);
      for (const [k, w] of S.BREAD_TASTES) { tEls[k] = this.bandMeter(w, [0, 0], k === 'sweet' ? 1.3 : 1); tm.appendChild(tEls[k]); }
      const pairs = el('div', 'kt-pairs'), note = el('div', 'kt-note'), score = el('div', 'kt-score'); right.append(pairs, note, score);
      this.pocketGrid(left, 'Your flour and crops · click to put them in', it => it.kind === 'flour' || ((S.isIngredient(it) || it.kind === 'butter' || it.kind === 'egg') && n > 0), (i, it) => { if (!open) return this.toast('It is kneaded: what is in stays in'); done(S.addToBowl(s, x, y, i, it.kind === 'flour' ? Infinity : 1), 'scoop'); }, 'No flour in your pockets: the mill grinds grain.');
      { const d = document.createElement('details'); d.className = 'cz-how'; d.innerHTML = '<summary>On the card: a plain wheat loaf</summary><div class="kt-card"><b>A plain wheat loaf</b><span>12 wheat flour</span><span>8 cups of water</span><span>3 spoons of salt</span><span>2 spoons of yeast</span><p>Knead it smooth. Leave it until it has doubled, then shape it onto a tray. Bake on medium until golden, and no longer.</p><p>The rest you can find out: every flour takes water and rises in its own way, and hovering over one tells you how.</p></div>'; left.appendChild(d); }   /* Build 815: under the bowl, beside the meters */
      this.recipeBook(left, e => S.BREADS[e.dish]);
      const live = () => {
        if (!ban.isConnected) { clearInterval(this.stoveTimer); return; }
        const J = S.judgeBread(s, o), p = o.proof || 0, rate = S.riseRate(o); art.paint();
        ban.innerHTML = n ? `<span class="kt-g g${up ? J.grade : 0}">${up ? S.GRADES[J.grade].word : 'Dough'}</span> <b>${esc(J.name)}</b><span>${J.bags} ${J.bags === 1 ? 'bag' : 'bags'}${up ? ` · <b>${formatMoney(J.each)}</b> each if baked well` : ''}</span>` : '<b>An empty bowl</b><span>Flour, water, salt, yeast: then knead it</span>';
        mW.set(J.feel, J.feel < B.water[0] ? 'dry' : J.feel > B.water[1] ? 'wet' : 'on'); mS.set(per(o.salt || 0)); mG.set(J.gluten, S.glutenWord(J.gluten), B.lift[0] ? J.gluten >= B.lift[0] : true); mL.set(J.lift, up || !o.yeast || J.lift < B.lift[0] ? undefined : 'could');
        tHead.textContent = J.n ? `Taste: ${J.style === 'plain' ? 'a plain loaf' : `aiming at a ${S.BREAD_STYLES[J.style].word} loaf`}` : 'Taste'; for (const k in tEls) { if (J.ideal) tEls[k].band(Math.max(0, J.ideal[k] - S.BREAD_TOL[k] * 0.7), J.ideal[k] + S.BREAD_TOL[k] * 0.7); tEls[k].set(J.taste[k], undefined, J.per ? J.per[k] >= 0.8 : undefined); tEls[k].style.display = S.NOTE_KEYS.has(k) && !(J.taste[k] >= 0.02) && !(J.ideal?.[k] >= 0.02) ? 'none' : ''; }
        if (up) { rise.querySelector('b').style.width = Math.min(100, p / pMax * 100) + '%'; rise.className = 'kt-done rise' + (p > 110 ? ' hot' : p >= B.proof[0] && p <= B.proof[1] ? ' set' : ''); state.innerHTML = !o.yeast ? 'No yeast in it: it stays as it is.' : `${S.riseWord(p)} · ${Math.floor(p)}%${p < B.proof[0] && rate ? ` · ready in about ${Math.ceil((B.proof[0] - p) / rate)} minutes` : p > 110 ? ' · <b class="down">shape it now!</b>' : p >= B.proof[0] && p <= B.proof[1] ? ' · <b class="up">ready to shape</b>' : ''}`; }
        else state.textContent = !n ? '' : kn ? `${Math.round(kn)}% kneaded.` : !o.water ? 'Dry flour: pour water in.' : `The dough feels ${S.feelWord(J.feel, B.water)}.`;
        pairs.innerHTML = J.pairs.map(pp => `<span class="chip ${pp.good > 0 ? 'good' : 'bad'}">${esc(pp.word)}</span>`).join(''); note.textContent = J.note;
        score.innerHTML = n ? `<div class="pc-row"><span>Taste</span><span>${Math.round(J.balance * 100)}%</span></div><div class="pc-row"><span>Dough</span><span>${Math.round(J.water * J.salt * (up ? J.rise : 1) * 100)}%</span></div><div class="pc-row"><span>Slow rise</span><span>${Math.round(J.slow * 100)}%</span></div>${J.cold ? `<div class="pc-row"><span>Overnight in the cold</span><span>${Math.round(J.cold * 100)}%</span></div>` : ''}<div class="pc-row"><span>Stars in it</span><span>${Math.round(J.stars * 100)}%</span></div><div class="pc-row"><span>Raw, at full price</span><span>${formatMoney(J.raw)}</span></div>${up ? `${gradeLadder(B.mults, J.grade)}<div class="pc-row"><span>Cooked</span><span><b>${formatMoney(J.total)}</b>${J.raw && J.total / J.raw < J.mult - 0.1 ? ` <span class="muted">×${(J.total / J.raw).toFixed(1)}</span>` : ''}</span></div>${J.mult > 1 && J.total / J.raw < J.mult - 0.1 ? `<div class="muted">${J.inIt ? 'What is stirred in gains a third of what flour does' : 'The grade counts in full on the first ' + formatMoney(CONFIG.kitchen.pay.knee) + ' of each crop, less above'}.</div>` : ''}` : ''}` : '';
      };
      live(); this.stoveTimer = setInterval(live, 150); this.onClosePanel = () => { clearInterval(this.stoveTimer); this.stoveTimer = null; };
    }, 'bowl');
    this.openPanel.watch = () => JSON.stringify([o.shape, S.doughIn(o), o.water, o.salt, o.yeast, o.sugar, o.knead, s.can.water, o.mix?.type, o.mix?.stir, S.mixIn(o), s.inventory.slots.map(it => it && it.kind + it.qty)]);
  }
  // Build 834: the bowl set for cake batter or icing: what is in it against what it wants, and your pockets
  mixButtons(hs, x, y, o, done) {
    const s = this.state; if (!S.cakesOpen(s)) return; for (const [k, m] of Object.entries(S.MIXES)) { const b = el('button', o.mix?.type === k ? 'primary small' : 'small', m.name); b.onclick = () => done(S.setMix(s, x, y, k)); hs.appendChild(b); }
  }
  mixPanel(body, x, y, o, done) {
    const s = this.state, m = o.mix, K = CONFIG.kitchen.cake, batter = m.type === 'batter', J = S.judgeMix(s, m), up = m.stir >= 100, any = S.mixIn(o) > 0, sumOf = L => (L || []).reduce((a, p) => a + p.qty, 0);
    const makes = batter ? `${J.makes} ${J.makes === 1 ? 'layer' : 'layers'}` : `ices ${J.makes} ${J.makes === 1 ? 'layer' : 'layers'}`;
    body.appendChild(el('div', 'kt-ban', any ? `<span class="kt-g g${J.grade}">${S.GRADES[J.grade].word}</span> <b>${esc(J.name)}</b><span>${J.makes ? makes : batter ? `${K.perLayer} flour a layer` : ''}${batter && J.makes ? ', if baked well' : ''}</span>` : `<b>An empty bowl</b><span>${batter ? 'Flour, eggs, butter and sugar' : 'Butter, sugar and a splash of milk'}</span>`));
    const row = el('div', 'kt-row'), left = el('div', 'kt-left'), right = el('div', 'kt-right'), top = el('div', 'kt-top'), sh = el('div', 'grow'), hs = el('div', 'kt-heat'); row.append(left, right); body.appendChild(row);
    top.append(this.stationArt(() => bakeryLook(S, s, o, 0), 5), sh); sh.append(el('div', 'pc-sec', 'Shape'), hs); for (const [k, b] of Object.entries(S.BREADS)) { const bt = el('button', 'small', b.name); bt.onclick = () => { const r = S.setMix(s, x, y, null); done(r.ok ? S.setShape(s, x, y, k) : r); }; hs.appendChild(bt); } this.mixButtons(hs, x, y, o, done);
    sh.appendChild(el('div', 'muted', batter ? `${K.perLayer} flour a layer, ${K.tins.holds} layers at most.` : 'Cream by itself. A crop a block of butter colours it.')); left.appendChild(top);
    const parts = el('div', 'kt-parts'), list = (title, L, key, hint) => { const box = el('div'), sl = el('div', 'pslots'); box.append(el('div', 'pc-sec', title), sl); if (!L?.length) sl.appendChild(this.pslot(null, s.species, { hint })); (L || []).forEach((p, i) => { const q = this.pslot(key === 'flour' ? S.flourItem(s, p) : S.ingItem(s, p), s.species, { hover: true }); if (!up) { q.title = 'Click to take it back'; q.onclick = () => done(S.takeFromMix(s, x, y, key, i), 'scoop'); } sl.appendChild(q); }); parts.appendChild(box); };
    if (batter) list(`Flour · ${sumOf(m.flour)} / ${K.batter.flour}`, m.flour, 'flour', 'flour'); list(batter ? 'Eggs, butter, milk' : 'Butter, milk, colour', m.extra, 'extra', batter ? 'eggs, butter' : 'butter'); left.appendChild(parts);
    { const have = S.toHand(s, 'sugar'), r = el('div', 'kt-pinch'), mi = el('button', 'small', '−'), pl = el('button', 'small', '+'); mi.disabled = up || !m.sugar; pl.disabled = up || !have; mi.onclick = () => done(S.takeFromMix(s, x, y, 'sugar')); pl.onclick = () => done(S.addMixSugar(s, x, y), 'scoop'); r.append(el('span', null, 'Sugar'), mi, el('b', null, String(m.sugar || 0)), pl, el('span', 'muted', have ? `spoons · ${have} to hand` : 'none to hand: the sugar works makes it')); left.appendChild(r); }
    left.appendChild(el('div', 'kt-done', `<b style="width:${m.stir || 0}%"></b>`)); const acts = el('div', 'kt-acts'); left.appendChild(acts);
    if (!up) { const b = el('button', 'primary', m.stir ? 'Keep mixing' : 'Mix it'); b.disabled = !any; b.onclick = () => done(S.stirMix(s, x, y), 'flatten'); acts.appendChild(b); } else { const b = el('button', 'primary', batter ? 'Pour it into the tins' : 'Scoop it out'); b.onclick = () => done(S.mixOut(s, x, y), 'rackPlace'); acts.appendChild(b); }
    if (any && m.stir) { const b = el('button', 'small', 'Throw it out'); b.onclick = () => done(S.emptyMix(s, x, y), 'drop'); acts.appendChild(b); }
    right.appendChild(el('div', 'pc-sec', batter ? 'What this much flour wants' : 'What this much butter wants')); for (const w of J.wants) { const by = batter ? sumOf(m.flour) : w.hi; right.appendChild(el('div', 'pc-row', `<span>${w.name}</span><span class="${!by ? 'muted' : w.ok ? 'up' : 'down'}">${by ? `${w.have} <span class="muted">· wants ${!w.lo ? `up to ${w.hi}` : w.lo === w.hi ? w.lo : `${w.lo} to ${w.hi}`}</span>` : '-'}</span>`)); }
    if (!batter && any) { const c = S.icingHue(J.colour); right.appendChild(el('div', 'pc-row', `<span>Colour</span><span><i class="mix-dot" style="background:hsl(${c.c[0]} ${c.c[1] * 100}% ${c.c[2] * 100}%)"></i>${c.name}</span>`)); }
    right.append(el('div', 'pc-row', `<span>Stars in it</span><span>${Math.round(J.stars * 100)}%</span>`), el('div', 'pc-row', `<span>What is in it</span><span>${formatMoney(J.raw)}</span>`), el('div', 'kt-note', esc(J.note))); if (any) right.insertAdjacentHTML('beforeend', gradeLadder(K.mults, J.grade));
    if (batter && !S.tinsOwned(s)) right.appendChild(el('div', 'pc-note warn', 'No cake tins yet: a set is at the Kitchen supplies sign.'));
    this.pocketGrid(left, 'Your pockets · click to put it in', it => S.mixTakes(s, o, it), (i, it) => done(S.addToMix(s, x, y, i, it.kind === 'flour' ? K.perLayer : 1), 'scoop'), up ? 'It is mixed: take it out.' : batter ? 'No flour, eggs, butter or milk in your pockets.' : 'No butter, milk or colouring crop in your pockets.');
  }
  openOven(x, y) {
    const s = this.state, g = this.game, o = s.world.tiles[y * s.world.w + x].obj; if (o?.kind !== 'oven') return; const OV = CONFIG.kitchen.oven;
    this.show('Oven', body => {
      const done = (r, snd = 'switch') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
      const jd = t => S.isCakeTray(t) ? cakeJ(t) : t.pie ? S.judgePie(s, t) : S.judgeBread(s, t), cakeJ = t => { const J = S.judgeMix(s, t); return { ...J, bags: t.layers }; }, unit = t => S.isCakeTray(t) ? ['layer', 'layers'] : t?.pie ? ['pie', 'pies', 'box', 'boxes'] : ['bag', 'bags', 'bag', 'bags'];   // Build 294: a pie is judged as a pie, and boxed
      const powered = S.machinePowered(s, x, y), d = o.tray, B = d && S.breadOf(d), name = d && jd(d).name, best = name && S.ensureKitchen(s).book[name]?.mix;
      const ban = el('div', 'kt-ban'); body.appendChild(ban);
      const top = el('div', 'kt-top'), art = this.stationArt(() => bakeryLook(S, s, o, Math.floor(Date.now() / 300) % 2), 7); top.appendChild(art); const r = el('div', 'grow'); top.appendChild(r); body.appendChild(top);
      r.appendChild(el('div', 'pc-sec', 'Heat')); const hs = el('div', 'kt-heat'); OV.heats.forEach((h, k) => { const b = el('button', (o.heat || 0) === k ? 'primary small' : 'small', `${h.name}${k ? ` · ${h.power} power` : ''}`); b.disabled = !!o.ready || !!o.burnt || (k > 0 && !d); b.onclick = () => done(S.setOven(s, x, y, k)); hs.appendChild(b); }); r.appendChild(hs);
      r.appendChild(el('div', o.heat && !powered ? 'pc-note warn' : 'muted', o.heat && !powered ? 'No power: the line under the floor needs a generator. It isn\'t baking.' : d ? `${S.isCakeTray(d) ? 'A cake' : d.pie ? 'A pie' : B.name} likes ${OV.heats[S.isCakeTray(d) ? CONFIG.kitchen.cake.heat : d.pie ? CONFIG.kitchen.pie.heat : B.heat].name.toLowerCase()}. Hotter is quicker, and burns quicker.` : 'Loaves, rolls and pies like a medium oven; flatbread a hot one.'));
      r.appendChild(el('div', 'pc-sec', 'Bake')); const bar = el('div', 'kt-done bake'); bar.innerHTML = `<i class="win" style="left:${OV.window[0]}%;width:${OV.window[1] - OV.window[0]}%"></i><i class="hot" style="left:${OV.window[1]}%;width:${100 - OV.window[1]}%"></i>${best?.baked ? `<i class="best" style="left:${best.baked}%"></i>` : ''}<b></b>`; r.appendChild(bar);
      const state = el('div', 'kt-state'), note = el('div', 'kt-note'), acts = el('div', 'kt-acts'); r.append(state, note, acts);
      if (o.burnt) { const b = el('button', 'primary', 'Scrape it out'); b.onclick = () => done(S.scrapeOven(s, x, y), 'dig'); acts.appendChild(b); }
      else if (o.ready) { const pie = o.ready.dish === 'pie', bags = S.toHand(s, pie ? 'piebox' : 'breadbag'), b = el('button', bags ? 'primary' : null, pie ? `Box them · ${o.ready.bags} to box (${bags} boxes to hand)` : `Bag it · ${o.ready.bags} to bag (${bags} bags to hand)`); b.disabled = !bags; b.onclick = () => done(S.bagIt(s, x, y), 'rackPlace'); acts.appendChild(b); { const k = this.keepButton(S.batchOf(s, o.ready.name), false); if (k) acts.appendChild(k); } if (!bags) acts.appendChild(el('div', 'muted', `No ${pie ? 'pie boxes' : 'bread bags'} in your pockets or the porch chest: order some at the Kitchen supplies sign.`)); }
      else if (d?.baked > 0) { const b = el('button', 'primary', 'Take it out of the oven'); b.onclick = () => done(S.breadOut(s, x, y), 'scoop'); acts.appendChild(b); }
      else if (d) { const b = el('button', null, 'Take the tray back'); b.onclick = () => done(S.trayOut(s, x, y), 'scoop'); acts.appendChild(b);
        if (S.isCakeTray(d)) { /* no wash on a cake */ } else if (!d.wash) { const eggs = s.inventory.slots.some(it => it?.kind === 'egg'), w = el('button', eggs ? 'primary' : null, 'Egg wash'); w.disabled = !eggs; w.title = eggs ? 'Brush a beaten egg over it: a glossy golden crust' : 'An egg from the coop, in your pockets'; w.onclick = () => done(S.eggWash(s, x, y), 'scoop'); acts.appendChild(w); } else acts.appendChild(el('span', 'muted', ' Egg-washed.')); }   // Build 394
      if (!d && !o.ready) this.pocketGrid(body, 'Your trays · click to put one in', it => it.kind === 'caketin' || (it.kind === 'tray' && !S.isPastry(it)), (i, it) => done(it.kind === 'caketin' ? S.tinIn(s, x, y, i) : S.trayIn(s, x, y, i), 'rackPlace'), 'No tray in your pockets: the mixing bowl shapes dough onto one (pastry is filled on the cutting board first).');
      this.recipeBook(body, e => S.BREADS[e.dish] || e.dish === 'pie');
      const live = () => {
        if (!bar.isConnected) { clearInterval(this.stoveTimer); return; } art.paint(); const J = d && jd(d), b = d?.baked || 0, R = o.ready, U = unit(d || (R?.dish === 'pie' ? { pie: 1 } : null)), nJ = J ? J.pies ?? J.bags : 0;
        bar.querySelector('b').style.width = b + '%'; bar.className = 'kt-done bake' + (b > OV.window[1] ? ' hot' : b >= OV.window[0] ? ' set' : '');
        ban.innerHTML = R ? `<span class="kt-g g${R.grade}">${S.GRADES[R.grade].word}</span> <b>${esc(R.name)}</b><span>${R.bags} to ${U[2]} · <b>${formatMoney(R.each)}</b> each</span>` : d && !o.burnt ? `<span class="kt-g g${J.grade}">${S.GRADES[J.grade].word}</span> <b>${esc(J.name)}</b><span>${nJ} ${nJ === 1 ? U[0] : U[1]}${J.each == null ? '' : ` · <b>${formatMoney(J.each)}</b> each`}${b ? ' taken out now' : ' if baked well'}</span>` : o.burnt ? '<b>Burnt</b><span>It will do for the compost</span>' : '<b>An empty oven</b><span>A tray of dough from the mixing bowl goes in</span>';
        state.innerHTML = o.burnt ? '<b class="down">Burnt.</b>' : R ? `<b class="up">Out of the oven.</b> ${esc(R.note || '')}` : !d ? '' : !b ? (o.heat ? 'Warming up.' : 'Set a heat to start.') : `${Math.floor(b)}% · ${b > OV.window[1] ? '<b class="down">burning!</b>' : b >= OV.window[0] ? '<b class="up">golden: take it out!</b>' : S.bakeWord(b)}`; note.textContent = d && !o.burnt ? J.note : '';
      };
      live(); this.stoveTimer = setInterval(live, 120); this.onClosePanel = () => { clearInterval(this.stoveTimer); this.stoveTimer = null; };
    }, 'oven');
    this.openPanel.watch = () => JSON.stringify([o.heat, !!o.tray, (o.tray?.baked || 0) > 0, o.ready?.bags, !!o.burnt, S.machinePowered(s, x, y), s.inventory.slots.map(it => it && it.kind + it.qty)]);
  }
  // Build 242: the dispatch crate: what waits for the grocer's van, and your jars to put in
  openDispatch(x, y) {
    const s = this.state, g = this.game, t = s.world.tiles[y * s.world.w + x], o = t.obj; if (!o || o.kind !== 'dispatch') return;
    const done = r => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play('drop'); g.save(); } this.refresh(); };
    this.show('Dispatch crate', body => {
      const hd = el('div', 'kt-van'); const c = document.createElement('canvas'); c.width = 84; c.height = 54; const cx = c.getContext('2d'); cx.imageSmoothingEnabled = false; cx.drawImage(vanSprite(), 0, 0, 84, 54); hd.appendChild(c);
      hd.appendChild(el('div', 'grow', `<b>The grocer's van</b><br><span class="muted">Comes each evening for what is in the crate.</span>`)); this.help(`Comes each evening and takes every jar and bag in your dispatch crates, under your label, ${esc(S.labelOf(s))}. Each dish is its own line: the first ${CONFIG.kitchen.demand.full} of each at full price. Past that he still pays what went into a dish, plus ${Math.round(CONFIG.kitchen.demand.steps[0] * 100)}% of the margin on top, then ${Math.round(CONFIG.kitchen.demand.steps[1] * 100)}%: cooking never sells below its ingredients, it just earns less once he has plenty of one dish. The fresher it is the more it pays, and it won't have Poor food at all. It never takes crops: those go on the truck.</span>`);   /* Build 560 */ body.appendChild(hd);
      const n = S.dispatchCount(o); body.appendChild(el('div', 'pc-sec', `In the crate · ${n} / ${CONFIG.kitchen.dispatch.holds}`));
      { const sl = el('div', 'pslots'); if (!o.items?.length) sl.appendChild(this.pslot(null, s.species, { hint: 'empty' })); (o.items || []).forEach((it, i) => { const p = this.pslot(it, s.species, { hover: true }); p.onclick = () => done(S.takeFromDispatch(s, x, y, i)); sl.appendChild(p); }); body.appendChild(sl); }
      if (o.items?.length) { const at = Math.max(s.minutes, (S.dayOf(s) - 1) * 1440 + CONFIG.kitchen.vanHour * 60), tot = o.items.reduce((a, it) => a + (S.isFrozen(it, at) ? 0 : S.eachNow(it, at)) * it.qty, 0); body.appendChild(el('div', 'pc-note', `About ${formatMoney(tot)} tonight if all of it sold in full, as fresh as it will be then.${o.items.some(it => S.isFrozen(it, at)) ? ' Frozen food waits until it has thawed.' : ''}`)); }
      body.appendChild(el('div', 'pc-sec', 'Your jars · click to put the stack in'));
      { const grid = el('div', 'pslots'); let any = false; s.inventory.slots.forEach((it, i) => { if (it?.kind !== 'dish') return; any = true; const sl = this.pslot(it, s.species, { hover: true }); sl.onclick = () => done(S.putInDispatch(s, x, y, i)); grid.appendChild(sl); }); if (!any) grid.appendChild(el('div', 'muted', 'No jarred goods in your pockets.')); body.appendChild(grid); }
    }, 'dispatch');
    this.openPanel.watch = () => JSON.stringify([S.dispatchCount(o), s.inventory.slots.map(it => it && it.kind + it.qty)]);
  }
  // Build 176: the filter's panel: a column a way out, each naming what it takes by type (words) and by crops put in from
  // your pockets (read, not used up); one way marked for everything else
  openFilter(x, y) {
    const s = this.state, g = this.game, t = s.world.tiles[y * s.world.w + x], o = t.obj; if (!o || o.kind !== 'filter') return;
    this.show('Filter', body => {
      const v = S.filterView(s, x, y), name = d => S.DIR_WORD[d][0].toUpperCase() + S.DIR_WORD[d].slice(1), word = oo => `${name(oo.dir)}${oo.sink ? ', into the ' + oo.sink : ''}`;
      if (!v?.two) { body.appendChild(el('div', 'muted', esc(v?.why || 'It needs belt leading away on two sides.'))); return; }
      if (v.still) body.appendChild(el('div', 'pc-note', esc(S.beltStill(s, x, y) + ' You can set it up now; it sorts once the belt runs.')));
      const done = r => { if (r?.msg) this.toastRes(r); g.sound.play('switch'); g.save(); this.refresh(); };
      if (!v.two.some(oo => oo.dir === this.filterSide)) this.filterSide = v.two[0].dir;
      this.help('Each way takes what it names. What neither names goes the way marked Everything else. Name the same thing on both ways and they take turns, half each. A full way waits.');   /* Build 560 */   // Build 246: grouped and tidied
      const cols = el('div', 'flt-cols');
      for (const oo of v.two) {
        const w = v.ways[oo.dir], on = this.filterSide === oo.dir, col = el('div', 'flt-col' + (on ? ' on' : '')), isRest = v.rest.dir === oo.dir;
        col.onclick = () => { if (this.filterSide !== oo.dir) { this.filterSide = oo.dir; this.refresh(); } };
        const head = el('div', 'flt-head', `<b class="flt-dir">${esc(word(oo))}</b>`), rest = el('button', isRest ? 'primary small' : 'small', 'Everything else');
        rest.title = 'Crops neither way names go this way'; rest.onclick = e => { e.stopPropagation(); done(S.setFilterRest(s, x, y, oo.dir)); }; head.appendChild(rest); col.appendChild(head);
        // what it takes, at a glance
        const said = S.filterWords(s, w), sum = el('div', 'flt-sum'); sum.innerHTML = `<span>Takes</span> ${said ? esc(said) + (isRest ? ', and everything else' : '') : isRest ? 'everything else' : '<i>nothing yet</i>'}`; col.appendChild(sum);
        { const other = v.two.find(q => q.dir !== oo.dir), ow = other && v.ways[other.dir], split = ow ? [...w.types.filter(k => ow.types.includes(k)).map(k => S.FILTER_TYPES.find(f => f[0] === k)?.[1].toLowerCase()), ...w.crops.filter(c => ow.crops.includes(c)).map(c => s.species[c]?.name)].filter(Boolean) : [];
          if (split.length) col.appendChild(el('div', 'pc-note', `Split with ${esc(name(other.dir).toLowerCase())}, half each: ${esc(split.join(', '))}.`)); }   // Build 235
        // the types, a row a group
        const grid = el('div', 'flt-groups');
        for (const [g0, keys] of S.FILTER_GROUPS) { grid.appendChild(el('div', 'flt-g', esc(g0))); const row = el('div', 'flt-row');
          for (const k of keys) { const wd = S.filterTypeWord(k), b = el('button', w.types.includes(k) ? 'primary small' : 'small', esc({ once: 'Picked once' }[k] || wd)); b.title = wd; b.onclick = e => { e.stopPropagation(); done(S.toggleFilterType(s, x, y, oo.dir, k)); }; row.appendChild(b); }
          grid.appendChild(row); }
        col.appendChild(grid);
        col.appendChild(el('div', 'flt-lbl', `Crops by name · ${w.crops.length} / ${S.FILTER_CROPS}${on ? '' : ' · click this side first'}`));
        const slots = el('div', 'pslots flt-slots');
        for (const id of w.crops) { const sl = this.pslot({ kind: 'crop', species: id, qty: 1 }, s.species); sl.title = `${s.species[id]?.name || '?'}: click to take it out`; sl.onclick = e => { e.stopPropagation(); done(S.removeFilterCrop(s, x, y, oo.dir, id)); }; slots.appendChild(sl); }
        if (w.crops.length < S.FILTER_CROPS) slots.appendChild(this.pslot(null, s.species, { hint: on ? 'put in' : '' }));
        col.appendChild(slots);
        cols.appendChild(col);
      }
      body.appendChild(cols);
      body.appendChild(el('div', 'pc-sec', `Your crops · click one to put it in: ${esc(name(this.filterSide))}`));
      const grid = el('div', 'pslots'), seen = new Set();
      s.inventory.slots.forEach(it => {
        if (!it || !['crop', 'product', 'seed'].includes(it.kind) || seen.has(it.species)) return; seen.add(it.species);
        const sl = this.pslot({ kind: 'crop', species: it.species, qty: 1 }, s.species); sl.title = `${s.species[it.species]?.name || '?'}: it reads it, you keep it`;
        sl.onclick = () => done(S.addFilterCrop(s, x, y, this.filterSide, it.species)); grid.appendChild(sl);
      });
      if (!seen.size) grid.appendChild(el('div', 'muted', 'No crops in your pockets: bring the ones you want it to read (seeds work too).'));
      body.appendChild(grid);
    }, 'filter');
  }
  openDryer(x, y) {
    const s = this.state, g = this.game, t = s.world.tiles[y * s.world.w + x], o = t.obj; if (!o || o.kind !== 'dryer') return; const D = { ...CONFIG.power.dryer, ...S.dryerTier(o) };
    this.show('Dryer', body => {
      const powered = S.machinePowered(s, x, y);
      this.help(`<ul><li><b>In a line:</b> lay the belt into one side of it and on out of the other (picker → belt → dryer → belt → hopper). It takes the crops worth drying while its top has room (${D.holds}); bland crops, dried ones and whatever doesn't fit ride straight through and out the far side, so the line never stops.</li><li><b>By hand:</b> click the dryer with a crop in hand, or click your crops at the bottom here (shift-click for the stack).</li><li><b>Power:</b> it stands on power line from a generator with fuel. Switched off or without power, it stops and waits, the batch with it.</li><li><b>Drying:</b> ${D.batch} of one kind at a time, ${D.baseHours}–${D.baseHours + D.skinHours} hours by the crop's skin (thin skins are quick). It keeps going while you sleep.</li><li><b>Out:</b> dried crops come out the far side onto the belt with the rest. With no belt leading on, they wait under Going out (${D.output}): click them here, or click the dryer with empty hands.</li><li><b>Why:</b> dried crops are their own line at the truck, so the first of each sell at full price again, times the drying boost (×${CONFIG.dried.base.toFixed(1)} to ×${(CONFIG.dried.base + CONFIG.dried.sugar).toFixed(1)}, the sweeter the more). The bigger your harvest of one crop, the more it pays.</li><li><b>Moving it:</b> hold on it to lift it with what is in it. Empty, the hoe takes it back into a pocket.</li></ul>`); this.uiStats(body, [[`${S.heldCount(o.held)} / ${D.holds}`, 'waiting on top'], [o.doing ? `${Math.round(S.dryerProgress(s, o) * 100)}%` : 'Idle', 'drying', o.doing && powered ? 'good' : ''], [`${S.heldCount(o.out)} / ${D.output}`, 'going out'], [o.off ? 'Off' : powered ? 'On' : 'No power', 'power', !o.off && powered ? 'good' : 'warn']]);   /* Build 560: the how-it-works behind the ?, the numbers on top */
      const row = el('div', 'station-row'); const left = el('div');
      left.appendChild(el('div', 'pc-sec', `Waiting on top · ${S.heldCount(o.held)} / ${D.holds}`));
      const q = el('div', 'pslots'); if (!o.held?.length) q.appendChild(this.pslot(null, s.species, { hint: 'empty' })); else for (const it of o.held) q.appendChild(this.pslot(S.pileItem(it), s.species)); left.appendChild(q);
      left.appendChild(el('div', 'pc-sec', 'Drying'));
      if (o.doing) { const sp = s.species[o.doing.species], pct = Math.round(S.dryerProgress(s, o) * 100), realMin = Math.max(0, o.doing.done - s.minutes) / S.gameMinutesPerRealSecond() / 60; left.appendChild(el('div', null, `<div class="pc-row"><span>${esc(sp?.name || '?')} ×${o.doing.qty}</span><span>${pct}%</span></div>${bar(pct, '#e8a23b')}<div class="pc-row"><span>Done in</span><span>${!powered ? 'no power' : realMin < 1 ? 'under a minute' : `~${Math.ceil(realMin)} min`}</span></div>`)); }
      else left.appendChild(el('div', 'muted', powered ? 'Nothing in it.' : S.linePowered(s, x, y) ? 'No power: the generator runs all it can.' : 'Dead: no generator on this line.'));
      if (o.doing && !powered) left.appendChild(el('div', 'pc-note warn', o.off ? 'Paused: switched off.' : 'Paused: no power.'));   // Build 207
      left.appendChild(el('div', 'pc-sec', `Going out · ${S.heldCount(o.out)} / ${D.output}`));   // Build 210: was 'On the tray'
      left.appendChild(el('div', 'pc-note', S.dryerOuts(s, x, y).length ? 'What comes out: dried crops, and what rode through. A belt leads on, so it goes straight onto it.' : 'No belt leads on from it, so what comes out waits here: click to take it.'));
      const tray = el('div', 'pslots'); if (!o.out?.length) tray.appendChild(this.pslot(null, s.species, { hint: 'empty' })); else for (const it of o.out) { const sl = this.pslot(S.pileItem(it), s.species, { cls: 'ready' }); sl.title = 'Click to take them'; sl.onclick = () => { const r = S.takeHeld(s, x, y); if (r.msg) this.toastRes(r); if (r.float) { g.addFloat(r.float, s.player.x, s.player.y - 1.6, '#f6c453'); g.sound.play('scoop'); } this.refresh(); }; tray.appendChild(sl); } left.appendChild(tray);
      const details = el('div', 'details'); setDetails(details, `<div class="pc-name">${esc(D.name || 'Dryer')}</div><div class="facts"><div><i>A batch</i><b>${D.batch} of one kind</b></div><div><i>Holds</i><b>${D.holds} on top, ${D.output} going out</b></div><div><i>Takes</i><b>${D.baseHours}–${D.baseHours + D.skinHours} h</b><small>longer for thick skins</small></div><div><i>Dried price</i><b>×${CONFIG.dried.base.toFixed(1)} to ×${(CONFIG.dried.base + CONFIG.dried.sugar).toFixed(1)}</b><small>sweeter crops dry dearer</small></div></div><div class="pc-note">In a belt line it takes the crops worth drying and lets the rest ride through. It runs through the night. Dried goods are their own line at the truck, so the first of each sell at full price again.</div>`);   // Build 241: one fact a line, label over value
      row.appendChild(left); row.appendChild(details); body.appendChild(row);
      { const sw = el('button', 'small', o.off ? 'Switch on' : 'Switch off'); sw.style.marginBottom = '6px'; sw.onclick = () => { S.toggleMachine(s, x, y); g.sound.play('switch'); this.refresh(); }; body.appendChild(sw); }
      body.appendChild(el('div', 'pc-sec', 'Your crops'));
      const grid = el('div', 'pslots'); let any = false;
      s.inventory.slots.forEach((it, i) => {
        if (it?.kind !== 'crop') return; any = true; const sp = s.species[it.species];
        const sl = this.pslot(it, s.species); sl.title = `Dries to ${formatMoney(salePrice(s, { ...it, kind: 'product', product: 'dried' }))} each in ${dryHours(sp).toFixed(1)} h. Click to load, shift-click for the stack.`;
        sl.dataset.hold = 1; sl.onclick = e => { const r = e.shiftKey ? S.loadDryer(s, i, x, y) : S.loadDryer(s, i, x, y, 1); if (r.msg) this.toastRes(r); else g.sound.play('rackPlace'); this.refresh(); };
        grid.appendChild(sl);
      });
      if (!any) grid.appendChild(el('div', 'muted', 'No crops in your pockets. Sweet, thin-skinned ones dry best.'));
      body.appendChild(grid);
    }, 'dryer');
    this.openPanel.watch = () => JSON.stringify([o.held, o.out, o.doing?.done, o.off]);   // Build 194
  }
  // The planter: its seed box and its fertiliser, the switch, and your pockets to load it from.
  openPlanter(x, y) {
    const s = this.state, g = this.game, C = CONFIG.power.planter, t = s.world.tiles[y * s.world.w + x], o = S.stackedOf(t, 'planter'); if (!o) return;
    const P = S.machineTier(o);
    this.show(P.name, body => {
      const row = el('div', 'station-row'); const left = el('div');
      const ns = (o.seeds || []).reduce((a, p) => a + p.qty, 0), nb = (o.bags || []).reduce((a, p) => a + p.qty, 0);
      left.appendChild(el('div', 'pc-sec', `Seed box · ${ns} / ${C.seeds}`)); const sg = el('div', 'pslots'); if (!o.seeds?.length) sg.appendChild(this.pslot(null, s.species, { hint: 'empty' })); else o.seeds.forEach((p, i) => { const sl = this.pslot({ kind: 'seed', species: p.species, qty: p.qty }, s.species, { hover: true }); sl.dataset.hold = 1; sl.onclick = () => { const r = S.unloadPlanter(s, x, y, { pile: 'seeds', i }); if (r.msg) this.toastRes(r); else g.sound.play('scoop'); this.refresh(); }; sg.appendChild(sl); }); left.appendChild(sg);   // Build 186: click one to take it back
      left.appendChild(el('div', 'pc-sec', `Fertiliser · ${nb} / ${C.bags}`)); const bg = el('div', 'pslots'); if (!o.bags?.length) bg.appendChild(this.pslot(null, s.species, { hint: 'none' })); else o.bags.forEach((p, i) => { const sl = this.pslot({ kind: 'fert', fert: p.fert, qty: p.qty }, s.species, { hover: true }); sl.dataset.hold = 1; sl.onclick = () => { const r = S.unloadPlanter(s, x, y, { pile: 'bags', i }); if (r.msg) this.toastRes(r); else g.sound.play('scoop'); this.refresh(); }; bg.appendChild(sl); }); left.appendChild(bg);
      if (!o.crop && o.seeds?.[0]) o.crop = o.seeds[0].species;   // a planter loaded before Build 181 keeps the seeds it holds
      left.appendChild(el('div', 'pl-crop', o.crop && s.species[o.crop] ? `Refills with <b>${esc(s.species[o.crop].name)}</b> seeds from the chests on its power line. Load another kind to change it.` : 'Refills with nothing yet: load some seeds by hand and it keeps that crop, topping up from the chests on its power line.'));   // Build 231
      { const kinds = S.planterFertKinds(s, x, y), cur = o.fertOnly, fx = el('div', 'pl-fert');   // Build 230: which bags it takes from the chests on its line
        fx.appendChild(el('div', 'muted', cur ? 'Tops up only with bags like this one:' : 'Tops up with any bag from the chests on its line. Show it a bag to take only that kind:'));
        const ch = el('div', 'pl-fert-pick'); const any = el('button', cur ? 'small' : 'small primary', 'Any bag'); any.onclick = () => { S.setPlanterFert(s, x, y, null); this.refresh(); }; ch.appendChild(any);
        if (cur && !kinds.some(k => k.key === cur)) ch.appendChild(el('span', 'pl-fert-gone', `${esc(cur)} (none about now)`));
        for (const k of kinds) { const b = el('button', k.key === cur ? 'small primary' : 'small', esc(k.fert.name || k.key)); b.onclick = () => { S.setPlanterFert(s, x, y, k.key); g.sound.play('ui'); this.refresh(); }; ch.appendChild(b); }
        fx.appendChild(ch); left.appendChild(fx); }
      if (o.paused || (o.was && o.was !== o.crop)) left.appendChild(el('div', 'pl-crop', o.paused ? 'Paused on the planting plan: it sows nothing, and still fertilises.' : `Changing over from ${esc(s.species[o.was]?.name || 'the old crop')} as its beds come free.`));   // Build 253
      const btns = el('div'); btns.style.marginTop = '6px'; const pb = el('button', 'small primary', 'Planting plan (P)'); pb.style.marginRight = '6px'; pb.onclick = () => this.openPlan([{ x, y }]); btns.appendChild(pb);
      const sw = el('button', 'small', o.off ? 'Switch on' : 'Switch off'); sw.onclick = () => { S.toggleMachine(s, x, y); g.sound.play('switch'); this.refresh(); }; btns.appendChild(sw);
      { const pk = S.stackedOf(t, 'picker'); if ((pk?.level || 0) >= 1) { const b = el('button', 'small', pk.peak ? 'Picker: pick when grown' : 'Picker: wait for the peak'); b.style.marginLeft = '6px'; b.onclick = () => { S.togglePeak(s, x, y); g.sound.play('switch'); this.refresh(); }; btns.appendChild(b); } }   // Build 352: the picker on the same tower
      if (ns + nb) { const back = el('button', 'small', 'Take it all back'); back.style.marginLeft = '6px'; back.onclick = () => { const r = S.unloadPlanter(s, x, y); if (r.msg) this.toastRes(r); else g.sound.play('scoop'); this.refresh(); }; btns.appendChild(back); }
      left.appendChild(btns);
      const details = el('div', 'details'); setDetails(details, `<div class="pc-name">${esc(P.name)}</div><div class="pc-row"><span>Reach</span><span>the ${(2 * P.radius + 1) ** 2 - 1} beds around it</span></div><div class="pc-row"><span>Plants</span><span>${P.perHour} empty beds an hour</span></div><div class="pc-row"><span>Power</span><span>${P.power}</span></div><div class="pc-note">${o.off ? 'Switched off.' : S.machinePowered(s, x, y) ? 'Running.' : S.linePowered(s, x, y) ? 'No power: the generator runs all it can.' : 'Dead: no generator on this line.'} It plants the seed it holds in any empty bed in reach, working fertiliser in first when it has some. A bed with a plant in it only gets fertiliser, when it has none (a regrowing crop just picked).</div>`);
      row.appendChild(left); row.appendChild(details); body.appendChild(row);
      body.appendChild(el('div', 'pc-sec', 'Your seeds and fertiliser · click to load, shift-click for the stack · click one in the planter to take it back'));
      const grid = el('div', 'pslots'); let any = false;
      s.inventory.slots.forEach((it, i) => { if (it?.kind !== 'seed' && it?.kind !== 'fert') return; any = true; const sl = this.pslot(it, s.species, { hover: true }); sl.dataset.hold = 1; sl.onclick = e => { const was = o.crop, r = S.loadPlanter(s, i, x, y, e.shiftKey ? Infinity : 1); if (r.msg) this.toastRes(r); else { g.sound.play('rackPlace'); if (o.crop && o.crop !== was) this.toast(`This planter now refills with ${s.species[o.crop]?.name || 'that seed'} from the chests on its line.`); } this.refresh(); }; grid.appendChild(sl); });   // Build 231: say so when its crop changes
      if (!any) grid.appendChild(el('div', 'muted', 'No seeds or fertiliser in your pockets.'));
      body.appendChild(grid);
    }, 'planter');
    this.openPanel.watch = () => JSON.stringify([o.seeds, o.bags, o.off, o.fertOnly, o.crop]);   // Build 194: a running planter uses bags and seeds while you look, so the counts must follow
  }
  openChest(chest = this.state.chest) {
    const s = this.state, invs = { pocket: s.inventory, chest }, field = chest !== s.chest, hcart = chest === s.hcart?.slots, barrow = hcart || chest === s.barrow?.slots, tent = chest === s.market?.store; this.chestOpen = chest;   /* Build 752: tent: the market's, called so */
    let drag = null, dragged = false;
    const endDrag = () => { if (!drag) return; drag.ghost.remove(); drag.sl.classList.remove('dragging'); $('panel-body').querySelectorAll('.pslot.over').forEach(e => e.classList.remove('over')); drag = null; };
    const grid = (inv, other, hintWord, key) => {
      const g = el('div', 'pslots');
      inv.slots.forEach((it, i) => {
        const sl = this.pslot(it, s.species, { hint: hintWord ? `${hintWord} ${i + 1}` : '', hover: true });
        sl.dataset.inv = key; sl.dataset.i = i;
        if (it) {
          sl.onclick = () => { if (dragged) { dragged = false; return; } const r = S.moveSome(s, inv, i, other, Infinity); if (r.msg) this.toastRes(r); else this.game.sound.play(barrow && other === chest ? 'drop' : 'move'); this.refresh(); };
          sl.oncontextmenu = e => { e.preventDefault(); const r = S.moveSome(s, inv, i, other, 1); if (r.msg) this.toastRes(r); else this.game.sound.play(barrow && other === chest ? 'drop' : 'move'); this.refresh(); };
          sl.onmousedown = e => { if (e.button !== 0) return; e.preventDefault(); drag = { inv, i, sl, x0: e.clientX, y0: e.clientY, ghost: null, live: false }; };
        }
        g.appendChild(sl);
      });
      return g;
    };
    const onMove = e => {
      if (!drag) return;
      if (!drag.live) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return; drag.live = true; dragged = true; this.hideHover(); const gh = ghostOf(drag.sl); document.body.appendChild(gh); drag.ghost = gh; drag.sl.classList.add('dragging'); }
      drag.ghost.style.left = (e.clientX - 28) + 'px'; drag.ghost.style.top = (e.clientY - 28) + 'px';
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.pslot');
      $('panel-body').querySelectorAll('.pslot.over').forEach(x => x.classList.remove('over'));
      if (over && over !== drag.sl && over.dataset.inv && !over.classList.contains('locked')) over.classList.add('over');
    };
    const onUp = e => {
      if (!drag) return;
      if (!drag.live) { drag = null; return; }
      const at = document.elementFromPoint(e.clientX, e.clientY), over = at?.closest('.pslot');
      const { inv, i } = drag; endDrag();
      if (!at?.closest('#panel') && inv === s.inventory && inv.slots[i]?.kind !== 'tool') { this.closePanel(); this.game.dropFrom(i, true); return; }   // Build 393: out of the panel, onto the farm: dropped
      if (over && over.dataset.inv && !over.classList.contains('locked')) { const to = invs[over.dataset.inv], ti = +over.dataset.i; if (!(to === inv && ti === i)) { S.moveSlot(s, inv, i, to, ti); this.game.sound.play(barrow && to === chest && inv !== chest ? 'drop' : 'move'); } }
      this.refresh();
    };
    const dropOn = (a, b) => { if (!a?.dataset.inv || !b?.dataset.inv || b.classList.contains('locked')) return; const inv = invs[a.dataset.inv], i = +a.dataset.i, to = invs[b.dataset.inv], ti = +b.dataset.i; if (!inv?.slots[i] || !to || (to === inv && ti === i)) return; S.moveSlot(s, inv, i, to, ti); this.game.sound.play(barrow && to === chest && inv !== chest ? 'drop' : 'move'); };   // Build 290: a co-op guest's drag, done here
    this.show(hcart ? 'Horse cart' : barrow ? 'Wheelbarrow' : tent ? 'Tent chest' : field ? 'Field chest' : 'Chest', body => {
      if (field && !barrow && !tent) { const T = S.takersOf(s, chest); if (T.length) body.appendChild(el('div', 'pc-note', `Kitchen machines on its power line take what they need from here. ${T.slice(0, 4).map(q => `${itemName({ kind: q.kind }, s.species)}: ${q.has.join(', ') || 'nothing yet'}`).join('. ')}.`)); }   /* Build 794: jars left the chest and nothing said where to */
      if (!barrow) {   // the label (Build 106), first so a big chest's grid never hides it: a name you type and an item set beside it, both your choice
        const lab = chest.label || {};
        const row = el('div', 'pc-sec amt-row'); row.appendChild(el('span', null, 'Label · '));
        const name = el('input'); name.type = 'text'; name.maxLength = S.LABEL_MAX; name.placeholder = 'name it'; name.value = lab.text || ''; name.className = 'label-name';
        name.oninput = () => { const v = S.cleanLabel(name.value); if (v !== name.value) name.value = v; S.setChestLabel(chest, { text: v }); };
        row.appendChild(name);
        const clear = el('button', 'small', 'Clear'); clear.onclick = () => { S.setChestLabel(chest, { text: '', item: null }); this.refresh(); }; row.appendChild(clear);
        body.appendChild(row);
        const irow = el('div', 'pc-sec amt-row'); irow.appendChild(el('span', null, 'Show an item · '));
        const kinds = new Map(); for (const inv of [chest, s.inventory]) for (const it of inv.slots) if (it && it.kind !== 'tool') kinds.set(itemKey(it), it);
        if (lab.item && !kinds.has(itemKey(lab.item))) kinds.set(itemKey(lab.item), lab.item);
        for (const [k, it] of kinds) { const on = lab.item && itemKey(lab.item) === k, b = el('button', on ? 'primary small sign-pick' : 'small sign-pick'); b.title = itemName(it, s.species); b.appendChild(itemIcon(it, s.species, 24)); b.onclick = () => { S.setChestLabel(chest, { item: on ? null : it }); this.refresh(); }; irow.appendChild(b); }
        if (!kinds.size) irow.appendChild(el('span', 'muted', 'anything in the chest or your pockets'));
        body.appendChild(irow);
      }
      body.appendChild(el('div', 'pc-sec', `Pockets · ${S.carriedCount(s)} things${S.isHeavy(s) ? ' · heavy' : ''}`));
      body.appendChild(grid(s.inventory, chest, 'pocket', 'pocket'));
      const used = chest.slots.filter(Boolean).length;
      body.appendChild(el('div', 'pc-sec', `${hcart ? 'Horse cart' : barrow ? 'Wheelbarrow' : tent ? 'Tent chest' : field ? 'Field chest' : 'Chest'} · ${used} / ${chest.slots.length} slots`));   // Build 364: the barrow said field chest
      body.appendChild(grid(chest, s.inventory, '', 'chest'));
      body.appendChild(el('div', 'pc-note', 'Click a stack to move it across, right-click moves one. Drag a stack onto a slot to put it there.'));
    }, 'chest');
    this.openPanel.drop = dropOn;
    window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp);
    this.onClosePanel = () => { endDrag(); window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }
  // Delivery crate: what is inside and what it pays tonight, your produce as slots to add.
  // Build 94: how the truck works, shown once when it first parks and from its panel after
  openTruckGuide() {
    const s = this.state, n = S.truckSlots(s), holds = S.crateHolds(s);
    this.show('How the truck works', body => {
      const steps = [
        ['1 · Crates are free', 'Click any open gravel in the loading bay, beside the truck, to set a crate down. Set as many as you like; nothing to buy. Too many? The hoe lifts an empty one away, or carry it to the truck and it goes back.'],
        ['2 · Fill a crate', `A crate holds ${holds}. Click it with crops or dried goods in hand. A hopper standing beside a crate tips into it as the belt runs, and a belt can end at a crate.`],
        ['3 · Lift it', S.crateSize(s) >= 2 ? 'A bulk bin is too heavy to lift by hand: the forklift takes two at a time, and a crate pusher loads them.' : `Hold the click on a ${S.crateKind(s).name.toLowerCase()} to pick it up. You walk slower carrying it${S.crateSize(s) ? ', slower still than a small crate' : ''}. Any crate with something in it can go on the truck.`],
        ['4 · Load the truck', S.handLoads(s) ? `Carry it over and click the truck: it goes in over the tailgate. Your ${S.truckTier(s).name.toLowerCase()} takes ${n} crates. A full crate is heavy: you walk slowly with it.` : `Your ${S.truckTier(s).name.toLowerCase()} takes ${n} crates, and its bed is too high to lift one onto by hand: get on the forklift, lift crates onto the forks and click the truck.`],
        ['5 · It leaves at night', 'The truck drives off overnight with what is on its bed and pays for it; you see it under Sold last night. The board by the bay shows tonight\'s count and money. Crates left on the gravel wait for tomorrow.'],
        S.handLoads(s) ? ['6 · Later', `The forklift lifts ${S.crateKind(s).forks} ${S.crateKind(s).many} at a time and loads them all with one click. The medium and large trucks carry more, but their beds are too high for hands: only the forklift loads them.`] : ['6 · The forklift', `It lifts ${S.crateKind(s).forks} ${S.crateKind(s).many} at a time and loads them all with one click. Drive it up to a crate and click to lift.`],
      ];
      for (const [h, t] of steps) { body.appendChild(el('div', 'pc-sec', h)); body.appendChild(el('div', 'pc-note', t)); }
      const ok = el('button', 'primary', 'Got it'); ok.onclick = () => this.closePanel(); body.appendChild(ok);
    });
  }
  openCrate() {
    const s = this.state, g = this.game;
    if (s.truck) return this.openTruck();   // Build 273: the truck has its own panel
    this.show(s.truck ? S.truckTier(s).name : 'Delivery crate', body => {
      const row = el('div', 'station-row');
      const left = el('div'); left.appendChild(el('div', 'pc-sec', s.truck ? `On the ${S.truckBays(s).length > 1 ? 'beds' : 'bed'} · ${S.allLoaded(s)} / ${S.allTruckSlots(s)} crates` : `Inside · ${S.crateCount(s)} / ${s.crate.capacity}`));
      const inside = el('div', 'pslots');
      const listed = s.truck ? S.allCrateItems(s) : s.crate.items;
      for (const it of listed) inside.appendChild(this.pslot(it.kind ? { kind: it.kind, level: it.level, qty: it.qty } : { kind: it.product ? 'product' : 'crop', product: it.product, species: it.species, q: it.q, qty: it.qty }, s.species, { hover: true }));   // Build 190: its card on hover
      if (!listed.length) inside.appendChild(this.pslot(null, s.species, { hint: 'empty' }));
      left.appendChild(inside);
      const details = el('div', 'details');
      const sum = () => { const P = S.priceCrate(s, S.allCrateItems(s)); return `<div class="pc-row"><span>Tonight</span><span><b>+${formatMoney(P.total)}</b></span></div>` + P.lines.map(l => `<div class="pc-row"><span>${esc(l.name)} ×${l.qty}</span><span>${formatMoney(l.total)}</span></div>` + (l.cut ? `<div class="pc-row muted"><span>&nbsp;&nbsp;${l.full} at the buyer's price, ${l.cut} sold on cheaper</span><span></span></div>` : '')).join('') + (P.lines.some(l => l.cut) ? `<div class="pc-note">The buyer takes ${CONFIG.demand.full} of a kind at full price. The cart sells the rest on cheaper: mix your crops.</div>` : '') + (s.crate.lastSale ? `<div class="pc-note">Last pickup: ${s.crate.lastSale.count} crops for ${formatMoney(s.crate.lastSale.total)}.</div>` : ''); };
      setDetails(details, sum());
      row.appendChild(left); row.appendChild(details); body.appendChild(row);
      if (s.truck) { const gb = el('button', 'small', 'How the truck works'); gb.onclick = () => this.openTruckGuide(); body.appendChild(gb); }
      if (s.truck && g.demo) {   // model farm only: try each size without buying it
        const tr = el('div', 'pc-sec amt-row'); tr.appendChild(el('span', null, 'Model farm · try a truck: '));
        CONFIG.truck.tiers.forEach((tier, i) => { const b = el('button', (s.truck.level || 0) === i ? 'primary small' : 'small', tier.name.replace(' truck', '')); b.onclick = () => { const r = S.demoTruck(s, i); this.toastRes(r); g.sound.play('stake'); this.refresh(); }; tr.appendChild(b); });
        body.appendChild(tr);
      }
      const amt = this.crateAmount || 1;
      const amtRow = el('div', 'pc-sec amt-row'); amtRow.appendChild(el('span', null, 'Your produce and loose machines · click adds '));
      for (const n of [1, 5, 'all']) { const bb = el('button', n === amt ? 'primary small' : 'small', String(n)); bb.onclick = () => { this.crateAmount = n; this.refresh(); }; amtRow.appendChild(bb); }
      body.appendChild(amtRow);
      const grid = el('div', 'pslots'); let any = false;
      s.inventory.slots.forEach((it, i) => {
        if (!it || (it.kind !== 'crop' && !S.SELLABLE.includes(it.kind))) return; any = true;
        const sp = s.species[it.species], sl = this.pslot(it, s.species, { hover: true }), card = sl.onmouseenter, uncard = sl.onmouseleave;   // Build 190: the crop's card as well as its price
        const each = it.kind === 'crop' ? salePrice(s, it) : S.secondHand(it);
        sl.onmouseenter = e => { card(e); setDetails(details, `<div class="pc-name${sp ? ' tier-' + sp.tier : ''}">${esc(itemName(it, s.species))}</div><div class="pc-row"><span>${it.kind === 'crop' ? 'Each' : 'Second-hand, each'}</span><span>${formatMoney(each)}</span></div><div class="pc-row"><span>Stack</span><span>${formatMoney(each * it.qty)}</span></div>${it.kind === 'crop' ? '' : `<div class="pc-note">The cart buys it back at half the list price of ${formatMoney(S.listPrice(it))}.</div>`}`); };
        sl.onmouseleave = () => { uncard(); setDetails(details, sum()); };
        sl.dataset.hold = 1; sl.onclick = () => { const r = S.putInCrate(s, i, amt === 'all' ? Infinity : amt); this.toastRes(r); this.refresh(); };
        grid.appendChild(sl);
      });
      if (!any) grid.appendChild(el('div', 'muted', 'Nothing to sell. Harvest something first. A machine in a pocket sells second-hand.'));
      body.appendChild(grid);
    }, 'crate');
  }
  // Build 273: the truck: a table of what is on it, a crop a row (how many, how many at the
  // buyer's price, what it fetches tonight), and what still waits in the bay or outside it, not loaded
  openTruck() {
    const s = this.state, g = this.game;
    this.show(S.truckTier(s).name, body => {
      const B = S.bayBoard(s), on = S.allCrateItems(s);
      body.appendChild(el('div', 'pc-sec', `On the ${S.truckBays(s).length > 1 ? 'beds' : 'bed'} · ${B.loaded} / ${B.slots} crates · ${B.count} crops`));
      if (!on.length) body.appendChild(el('div', 'muted', 'Nothing loaded yet. Carry a crate onto the truck, or let a crate pusher load it.'));
      if (B.lines.length) {
        const tb = el('table', 'st-table tk-table'); tb.innerHTML = '<tr><th>What</th><th>How many</th><th>At full price</th><th>Tonight</th></tr>';
        for (const l of B.lines) { const tr = document.createElement('tr'), td = document.createElement('td'), ic = l.species ? itemIcon({ kind: l.product ? 'product' : 'crop', product: l.product, species: l.species, qty: 1 }, s.species, 22) : itemIcon({ kind: l.kind, level: l.level || 0, qty: 1 }, s.species, 22);
          const nm = el('span', 'tk-name'); nm.appendChild(ic); nm.appendChild(document.createTextNode(l.name)); td.appendChild(nm); tr.appendChild(td);
          tr.insertAdjacentHTML('beforeend', `<td>×${l.qty}</td><td class="${l.cut ? 'down' : ''}">${l.species ? (l.cut ? `${l.full}, ${l.cut} cheaper` : 'all') : 'second-hand'}</td><td>${formatMoney(l.total)}</td>`); tb.appendChild(tr); }
        tb.insertAdjacentHTML('beforeend', `<tr class="tk-total"><td>Tonight</td><td>×${B.count}</td><td></td><td>+${formatMoney(B.total)}</td></tr>`);
        body.appendChild(tb);
        if (B.lines.some(l => l.cut)) body.appendChild(el('div', 'pc-note', `The buyer takes ${CONFIG.demand.full} of a kind at full price; the rest at ${Math.round(CONFIG.demand.steps[0] * 100)}%. Mix your crops.`));
      }
      // what is not on the truck yet
      if (B.waiting || B.outside) {
        const wait = new Map(); for (const { t } of S.dcrateTiles(s)) if (!S.foodCrate(t.obj)) for (const it of t.obj.items || []) { const n = it.kind ? itemName(it, s.species) : (it.product ? 'Dried ' : '') + (s.species[it.species]?.name || '?'); wait.set(n, (wait.get(n) || 0) + it.qty); }
        body.appendChild(el('div', 'pc-sec', `Not on the truck yet · ${B.waiting} in ${B.crates} crate${B.crates === 1 ? '' : 's'} in the bay${B.outside ? `, ${B.outside} in crates outside it` : ''}`));
        body.appendChild(el('div', 'tk-wait', [...wait].sort((a, b) => b[1] - a[1]).map(([n, q]) => `<span>${esc(n)} ×${q}</span>`).join('')));
        body.appendChild(el('div', 'pc-note', 'Only what is on the truck sells tonight. Load the full crates, or let a crate pusher do it.'));
      }
      const btns = el('div', 'pc-sec amt-row'); const gb = el('button', 'small', 'How the truck works'); gb.onclick = () => this.openTruckGuide(); btns.appendChild(gb); body.appendChild(btns);
      if (g.demo) {   // model farm only: try each size without buying it
        const tr = el('div', 'pc-sec amt-row'); tr.appendChild(el('span', null, 'Model farm · try a truck: '));
        CONFIG.truck.tiers.forEach((tier, i) => { const b = el('button', (s.truck.level || 0) === i ? 'primary small' : 'small', tier.name.replace(' truck', '')); b.onclick = () => { const r = S.demoTruck(s, i); this.toastRes(r); g.sound.play('stake'); this.refresh(); }; tr.appendChild(b); });
        body.appendChild(tr);
      }
    }, 'truck');
  }
  // Build 275: the van: what is on it, a dish a row (how many, how many at full price, what it fetches tonight), and what
  // still waits in crates of food on the kitchen floor
  openVan() {
    const s = this.state, g = this.game;
    this.show(S.vanTier(s).name, body => {
      const P = S.vanPrice(s, S.vanItems(s)), waiting = S.dcrateTiles(s).filter(({ t }) => S.foodCrate(t.obj));
      body.appendChild(el('div', 'pc-sec', `On the van · ${S.vanLoaded(s)} / ${S.vanSlots(s)} crates · ${P.count + P.left} jars, tubs and bags`));
      if (!S.vanLoaded(s)) body.appendChild(el('div', 'muted', 'Nothing loaded yet. Fill a crate with food (on the kitchen floor, or on the van\'s gravel) and carry it here, load it from the forklift, or let a crate pusher on the van\'s gravel do it. Belts can bring food from the kitchen to crates on the gravel.'));
      if (P.lines.length) {
        const tb = el('table', 'st-table tk-table'); tb.innerHTML = '<tr><th>What</th><th>How many</th><th>At full price</th><th>Tonight</th></tr>';
        for (const l of P.lines) { const tr = document.createElement('tr'), td = document.createElement('td'), nm = el('span', 'tk-name'); nm.appendChild(itemIcon({ kind: 'dish', dish: l.dish, colours: l.colours, qty: 1 }, s.species, 22)); nm.appendChild(document.createTextNode(l.name)); td.appendChild(nm); td.insertAdjacentHTML('beforeend', `<div class="tk-kinds">${gradeBits(l)}</div>`); tr.appendChild(td);
          tr.insertAdjacentHTML('beforeend', `<td>×${l.qty}</td><td class="${l.cut ? 'down' : ''}">${l.cut ? `${l.full}, ${l.cut} cheaper` : 'all'}</td><td>${formatMoney(l.total)}</td>`); tb.appendChild(tr); }
        tb.insertAdjacentHTML('beforeend', `<tr class="tk-total"><td>Tonight</td><td>×${P.count}</td><td></td><td>+${formatMoney(P.total)}</td></tr>`); body.appendChild(tb);
        if (P.lines.some(l => l.cut)) body.appendChild(el('div', 'pc-note', `The grocer takes ${CONFIG.kitchen.demand.full} of a dish at full price; past that he pays what went into it plus part of the margin. Make more kinds.`));
      }
      if (P.left) body.appendChild(el('div', 'pc-note warn', `${P.left} on it would fetch nothing (gone off, Poor or frozen): the grocer throws those away.`));
      if (waiting.length) { const n = waiting.reduce((a, { t }) => a + S.dcrateCount(t.obj), 0), m = new Map(); for (const { t } of waiting) for (const d of t.obj.items) { const k = `${d.name}${d.grade != null ? ` (${S.GRADES[d.grade]?.word})` : ''}`; m.set(k, (m.get(k) || 0) + d.qty); }
        body.appendChild(el('div', 'pc-sec', `Not on the van yet · ${n} in ${waiting.length} crate${waiting.length === 1 ? '' : 's'}`));
        body.appendChild(el('div', 'tk-wait', [...m].sort((a, b) => b[1] - a[1]).map(([k, q]) => `<span>${esc(k)} ×${q}</span>`).join('')));
        body.appendChild(el('div', 'pc-note', 'Only what is on the van sells tonight.')); }
    }, 'van');
  }
  // Build 233: the morning paper. A masthead, the night's biggest story as the headline, then two columns: the takings
  // and the farm on the left; the weather and the markets on the right. Everything the night wrote down.
  openMorning(report, reread = false) {   // reread: from the newsstand in the Exchange (Build 233)
    const s = this.state, N = report.notes || {}, wx = report.weather || {}, H = report.harm || {};
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`, money = v => `${v >= 0 ? '+' : '−'}${formatMoney(Math.abs(v))}`;
    this.show(`Day ${report.day}`, body => {
      const paper = el('div', 'np'); body.appendChild(paper);
      const mast = el('div', 'np-mast'); mast.appendChild(el('div', 'np-name', 'The Valley Furrow'));
      mast.appendChild(el('div', 'np-date', `<span>No. ${report.day}</span><span>${esc(S.seasonName(s))}, day ${S.seasonDay(s)} of ${CONFIG.seasons.length}</span><span>One penny</span>`)); paper.appendChild(mast);
      // the headline: the night's biggest story
      const breeds = [report.breeder, report.breeder2, ...(report.breeds || [])].filter(Boolean), br = breeds.find(r => r.isNew && r.outcome === 'success') || breeds[0], brSp = br?.species ? s.species[br.species] : null;
      const hold = report.exchange?.holdings || [], bust = hold.find(h => h.bust), mover = [...hold].filter(h => !h.bust && h.was && Math.abs(h.price / h.was - 1) >= 0.05 && Math.abs(h.move) >= 25).sort((a, b) => Math.abs(b.move) - Math.abs(a.move))[0];   // Build 234: your own shares make news
      const sold = report.sale?.total || 0, before = report.dayBefore?.takings, tonight = S.nightNet(report), wxNote = start => (N.weather || []).find(l => l.startsWith(start)) || '';
      const [head, deck] = report.railway ? ['Railway opens to farm goods', (N.town || []).find(l => l.startsWith('The railway')) || ''] : brSp && br.isNew && br.outcome === 'success' ? [`New crop bred: ${brSp.name}`, `${br.parents[0]} × ${br.parents[1]} gave ${plural(br.seeds, 'seed', 'seeds')}. They wait on the bench.`]
        : bust ? [`${bust.id} goes bust`, `Your ${bust.shares.toLocaleString('en-US')} shares are worthless: ${formatMoney(-bust.move)} gone.`]
        : H.died ? [`Weather kills ${plural(H.died, 'crop', 'crops')}`, (N.weather || []).find(l => l.includes('did not survive')) || '']
        : wx.hail && H.hail ? [`Hail bruises ${plural(H.hail, 'crop', 'crops')}`, wxNote('Hail')]
        : wx.frost && H.frost ? [`Frost sets back ${plural(H.frost, 'crop', 'crops')}`, wxNote('Frost')]
        : wx.storm && H.storm ? [`Storm batters ${plural(H.storm, 'crop', 'crops')}`, wxNote('A storm')]
        : report.hens?.fox?.length ? [report.hens.fox.some(f => f.n) ? 'Fox raids the hen coop' : 'Fox prowls round the hen coop', (N.farm || []).find(l => l.startsWith('A fox')) || '']   // Build 448
        : report.forced ? ['Farmer passes out at 2am', report.night]
        : mover ? [`${mover.id} ${mover.move > 0 ? 'jumps' : 'falls'} ${(Math.abs(mover.price / mover.was - 1) * 100).toFixed(1)}%`, `Your ${mover.shares.toLocaleString('en-US')} shares ${mover.move > 0 ? 'made' : 'lost'} ${formatMoney(Math.abs(mover.move))} overnight.`]
        : report.season ? [`${report.season} arrives`, (N.season || [])[0] || '']
        : wx.closed ? ['Road to the market closed', (N.town || [])[0] || '']
        : report.bank?.moved ? [`Bank ${report.bank.moved > 0 ? 'raises' : 'cuts'} its rate`, report.bank.lines[0]]
        : sold ? [`${s.truck ? 'Truck' : 'Cart'} fetches ${formatMoney(sold)}`, before ? `The night ${tonight >= before ? 'up' : 'down'} ${formatMoney(Math.abs(tonight - before))} on the night before.` : `${plural(report.sale.count, 'crop', 'crops')} sold.`]
        : S.quietHead(s, report.day);   // Build 339: a night with no story gets one of the valley's (how you slept is on the strip under it)
      paper.appendChild(el('div', 'np-head', esc(head))); if (deck) paper.appendChild(el('div', 'np-deck', esc(deck)));
      const night = [report.night || 'You slept well.', ...(N.night || [])].filter(l => l !== deck);
      { const strip = el('div', 'np-strip'); strip.appendChild(paperIcon('night')); strip.appendChild(el('span', null, esc(night.join(' ')))); paper.appendChild(strip); }
      // the breeder's child, across both columns
      for (const r of [report.breeder, report.breeder2, ...(report.breeds || [])]) if (r) {
        const sp = r.species ? s.species[r.species] : null, d = el('div', 'np-sec');
        { const h = el('div', 'np-kicker'); h.appendChild(paperIcon('flower')); h.appendChild(el('span', null, 'From the breeder')); d.appendChild(h); }
        if (sp && (r.outcome === 'success' || r.outcome === 'sterile' || r.outcome === 'revert')) {
          const card = el('div', 'mr-breed');
          const c = document.createElement('canvas'); c.width = 64; c.height = 64; const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.drawImage(cropSprite(sp, 3), 0, 0, 64, 64); ctx.drawImage(produceSprite(sp), 36, 0, 28, 28);
          card.appendChild(c);
          const txt = el('div', 'grow');
          const hd = r.outcome === 'revert' ? `It reverted to <b class="tier-${sp.tier}">${esc(sp.name)}</b>.` : r.outcome === 'sterile' ? `<b class="tier-${sp.tier}">${esc(sp.name)}</b>, sterile.` : r.isNew ? `New species: <b class="tier-${sp.tier}">${esc(sp.name)}</b>` : `<b class="tier-${sp.tier}">${esc(sp.name)}</b> again.`;
          txt.appendChild(el('div', 'mr-breed-name', hd));
          txt.appendChild(el('div', 'np-line muted', `${esc(r.parents[0])} × ${esc(r.parents[1])}`));
          txt.appendChild(el('div', 'pc-row', `<span>Sells</span><span>${formatMoney(sp.value)} × ${sp.genome.count} a harvest</span>`));
          { const ps = (sp.parents || []).map(id => s.species[id]).filter(Boolean); if (ps.length) { const best = Math.max(...ps.map(p => p.value)), step = sp.value / Math.max(0.01, best);
            txt.appendChild(el('div', 'pc-row', `<span>Parents</span><span>${ps.map(p => `${esc(p.name)} ${formatMoney(p.value)} × ${p.genome.count}`).join(' · ')}</span>`));
            txt.appendChild(el('div', 'pc-row', `<span>Each crop sells</span><span class="${step >= 1 ? 'up' : 'down'}">${step >= 1 ? '▲' : '▼'} ×${step.toFixed(1)} the dearer parent</span>`)); } }
          txt.appendChild(el('div', 'pc-row', `<span>Grows in</span><span>${gameAndReal(sp.genome.growHours)}</span>`));
          txt.appendChild(el('div', 'pc-row', `<span>Tier</span><span class="tier-${sp.tier}">${esc(sp.tier)} · gen ${sp.genome.gen || 0}</span>`));
          if (r.mutations?.length) { const line = el('div', 'np-line muted', 'Changed: '); for (const m of r.mutations) line.appendChild(el('span', 'chip', esc(mutationWord(m)))); txt.appendChild(line); }
          txt.appendChild(el('div', 'np-line', `<b>${r.seeds} seeds</b> wait on the bench.`));
          card.appendChild(txt); d.appendChild(card);
        } else d.appendChild(el('div', 'np-line', esc(describeBreed(s, r))));
        paper.appendChild(d);
      }
      const cols = el('div', 'np-cols'), left = el('div', 'np-col'), right = el('div', 'np-col'); cols.append(left, right); paper.appendChild(cols);
      const sec = (col, icon, title, nodes) => { nodes = nodes.filter(Boolean); if (!nodes.length) return; const d = el('div', 'np-sec'), h = el('div', 'np-kicker'); h.appendChild(paperIcon(icon)); h.appendChild(el('span', null, esc(title))); d.appendChild(h); for (const n of nodes) d.appendChild(typeof n === 'string' ? el('div', 'np-line', esc(n)) : n); col.appendChild(d); };
      // the takings: every dollar the night moved, and what it came to
      const led = el('div', 'np-ledger'), row = (k, v, cls = '') => led.appendChild(el('div', `np-row ${cls}`, `<span>${k}</span><i></i><span>${v}</span>`));
      let net = 0;
      if (sold) {
        row(`${s.truck ? 'The truck' : 'The cart'} · ${plural(report.sale.count, 'crop', 'crops')}`, money(sold), 'up'); net += sold;
        const ls = [...report.sale.lines].sort((a, b) => b.total - a.total);
        for (const l of ls.slice(0, 6)) row(`${esc(l.name)} ×${l.qty}${l.cut ? ` (${l.cut} cheaper)` : ''}`, formatMoney(l.total), 'sub');
        if (ls.length > 6) row(`${ls.length - 6} more kinds`, formatMoney(ls.slice(6).reduce((v, l) => v + l.total, 0)), 'sub');
        if (seedBookBonus(s)) row(`Seed book, ${bredInBook(s)} bred`, `+${Math.round(seedBookBonus(s) * 100)}% a sale`, 'sub');
      }
      if (report.van?.total) { row(`The grocer's van · ${report.van.count} ${report.van.count === 1 ? 'item' : 'items'}`, money(report.van.total), 'up'); net += report.van.total; for (const l of report.van.lines.slice(0, 4)) row(`${esc(l.name)} ×${l.qty}${l.cut ? ` (${l.cut} cheaper)` : ''}`, formatMoney(l.total), 'sub'); }   // Build 242
      if (report.bank?.paid) { row('Bonds came due', money(report.bank.paid), 'up'); net += report.bank.paid; }
      if (report.exchange?.divs) { row('Dividends', money(report.exchange.divs), 'up'); net += report.exchange.divs; }
      if (report.water) { row(`Water · ${Math.round(report.water.pours * S.L_PER_POUR()).toLocaleString()} L`, money(-report.water.bill), 'down'); net -= report.water.bill; }
      if (report.fuelBill?.bill) { row(`Fuel delivery · ${plural(Math.round(report.fuelBill.cans), 'can', 'cans')}`, money(-report.fuelBill.bill), 'down'); net -= report.fuelBill.bill; }   // Build 315
      if (report.loan?.taken) { row(report.loan.late ? 'The bank took its share (overdue)' : `The bank's ${Math.round(CONFIG.loan.cut * 100)}% of tonight's sales, toward the loan`, money(-report.loan.taken), 'down'); net -= report.loan.taken; }   // Build 427
      if (led.children.length > 1 || !sold && led.children.length) row('The night', money(Math.round(net * 100) / 100), `total ${net >= 0 ? 'up' : 'down'}`);
      const takings = [led.children.length ? led : `${s.truck ? 'The truck' : 'The cart'} had nothing to take.`];
      if (led.children.length && before != null) takings.push(el('div', 'np-line muted', `The night before: ${money(before)} <span class="${tonight >= before ? 'up' : 'down'}">${tonight >= before ? '▲' : '▼'} ${formatMoney(Math.abs(tonight - before))}</span>`));   // Build 314: the whole night against the whole night
      if (report.loan?.fee) takings.push(el('div', 'np-line down', `The loan went overdue: a ${formatMoney(report.loan.fee)} late fee, and your name in town took a knock (${esc(creditWord(s))}).`));   // Build 238
      if (report.loan?.paid) takings.push(el('div', 'np-line up', 'The loan is paid off.'));
      else if (report.loan?.late) takings.push(el('div', 'np-line muted', `The loan is overdue: ${formatMoney(report.loan.interest)} interest added, ${formatMoney(report.loan.owed)} owed. The bank takes a quarter of each night's sales until it is paid.`));
      else if (report.loan?.interest != null) takings.push(el('div', 'np-line muted', `Loan: ${formatMoney(report.loan.interest)} interest added${report.loan.taken ? `, ${formatMoney(report.loan.taken)} paid from tonight's sales` : ''}; ${formatMoney(report.loan.owed)} owed.`));
      sec(left, 'coin', 'The takings', takings);
      // on the farm
      const farm = [...(N.farm || [])];
      if (report.picked) farm.push(`The pickers took ${plural(report.picked, 'crop', 'crops')}.`);
      if (report.fuel?.cans) farm.push(`Engines and generators burned ${plural(report.fuel.cans, 'can', 'cans')} of fuel: ${S.co2Text(report.co2Fuel ?? report.co2 ?? 0)} of CO2 into the air.`);   // Build 349
      if (report.co2Crops) farm.push(`The crops you picked took in ${S.co2Text(report.co2Crops)} of CO2 as they grew.`);   // Build 447
      if (report.co2Life) farm.push(`Breathing on the farm (you${report.breathers?.people > 1 ? ` and ${plural(report.breathers.people - 1, 'friend', 'friends')}` : ''}${report.breathers?.birds ? `, ${plural(report.breathers.birds, 'bird', 'birds')}` : ''}${report.breathers?.herd ? `, ${plural(report.breathers.herd, 'head of cattle', 'cattle')}` : ''}): ${S.co2Text(report.co2Life)} of CO2.`);   // Build 371
      if (report.fuel?.dry) farm.push(`${report.fuel.dry === 1 ? 'A machine is' : report.fuel.dry + ' machines are'} out of fuel: pour a can in.`);
      if (report.compost) farm.push(`The compost rotted down: ${report.compost} waits in the bin.`);
      if (report.delivery?.count) { farm.push(`The cart left ${report.delivery.count === 1 ? 'a parcel' : report.delivery.count + ' parcels'} ${S.parcelPlace(s)}. Click the ${s.truck ? 'sign' : 'crate'} to open ${report.delivery.count === 1 ? 'it' : 'them'}.`); const list = el('ul', 'mr-list'); for (const p of s.parcels || []) list.appendChild(el('li', null, esc(p.name))); farm.push(list); }
      sec(left, 'sprout', 'On the farm', farm.length ? farm : ['All quiet in the beds.']);
      sec(left, 'flower', 'Around the valley', S.valleyNews(s, report.day, 2));   // Build 339: odds and ends
      // the weather: last night, today's air, tomorrow
      const wIcon = wx.snow ? 'snow' : wx.storm ? 'storm' : wx.hail ? 'hail' : wx.frost ? 'frost' : report.rain ? 'rain' : wx.heat ? 'heat' : 'night';
      const weather = N.weather?.length ? N.weather.filter(l => l !== deck) : [report.rain ? 'It rained overnight: every field is watered.' : 'A dry night.'];
      if (report.season && head !== `${report.season} arrives`) weather.unshift(...(N.season || []));
      if (report.humidity != null) weather.push(`${S.humidityWord(report.humidity)[0].toUpperCase() + S.humidityWord(report.humidity).slice(1)} air today (${report.humidity}%): beds ${report.humidity >= 65 ? 'hold their water' : report.humidity < 40 ? 'dry out fast' : 'dry at the usual pace'}.`);
      if (N.forecast?.length) { const top = S.forecastWords(report.forecast)[0], fi = !top ? 'sun' : top.word === 'snow' ? 'snow' : top.k === 'closed' ? 'cloud' : top.k, fc = el('div', 'np-fc'); fc.appendChild(paperIcon(fi)); fc.appendChild(el('span', null, esc(N.forecast[0]))); weather.push(fc); }
      if (N.town?.length && head !== 'Road to the market closed') weather.push(...N.town);
      sec(right, wIcon, 'Weather', weather);
      // the markets: the bank, the Exchange's news, and the day's quotes
      const mk = [...(report.bank?.lines || []), ...(report.exchange?.lines || []).filter(l => !l.startsWith('Dividends') && !l.startsWith('Your shares are worth')).map(l => l.replace(/^The Exchange: (.)/, (m, c) => c.toUpperCase()))];
      if (hold.length) {   // Build 234: your holdings overnight, each and all told
        const box = el('div', 'np-hold'), night = hold.reduce((a, h) => a + h.move, 0);
        for (const h of hold) box.appendChild(el('div', 'np-hrow', `<b>${esc(h.id)}</b><span>${h.shares.toLocaleString('en-US')} sh</span><span>${h.bust ? 'bust' : '$' + h.price.toFixed(2)}</span><span class="${h.move >= 0 ? 'up' : 'down'}">${h.bust ? '−100%' : `${h.price >= h.was ? '+' : '−'}${(Math.abs(h.price / h.was - 1) * 100).toFixed(1)}%`}</span><span class="${h.move >= 0 ? 'up' : 'down'}">${money(h.move)}</span>`));
        box.appendChild(el('div', 'np-row total', `<span>Overnight</span><i></i><span class="${night >= 0 ? 'up' : 'down'}">${money(Math.round(night * 100) / 100)}</span>`));
        const gain = (report.exchange.worth || 0) - (report.exchange.cost || 0);
        if (report.exchange.worth) box.appendChild(el('div', 'np-line muted', `Worth ${formatMoney(report.exchange.worth)} · <span class="${gain >= 0 ? 'up' : 'down'}">${gain >= 0 ? 'up' : 'down'} ${formatMoney(Math.abs(gain))}</span> on what you paid`));
        mk.unshift(box);
      }
      if (report.bonds) mk.splice(hold.length ? 1 : 0, 0, el('div', 'np-line muted', `Bonds: ${report.bonds.n} held, ${formatMoney(report.bonds.amount)} lent, the next due ${report.bonds.next <= 0 ? 'today' : report.bonds.next === 1 ? 'tomorrow' : `in ${report.bonds.next} nights`}.`));
      mk.push(el('div', 'np-quote', `Bank rate ${pct(bankRate(s))} a night · long bonds ${pct(longRate(s))}`));
      sec(right, 'chart', 'The markets', mk);
      { const [q, a] = S.valleyJoke(s, report.day); sec(right, 'flower', 'Joke corner', [el('div', 'np-line np-joke', `${esc(q)}<br><i>${esc(a)}</i>`)]); }   // Build 465: a farm joke each morning
      const ok = el('button', 'primary', reread ? 'Fold it up' : 'Good morning'), foot = el('div', 'np-foot'); foot.appendChild(ok); body.appendChild(foot);
      ok.onclick = () => { this.closePanel(); if (!reread) this.game.afterMorning(); };
    }, 'paper');
    if (report.railway && !reread) this.onClosePanel = () => setTimeout(() => this.game.startTrainCut(true), 300);   // Build 386: the paper put down, the railway's opening scene
  }

  // Build 236: the Exchange's own paper, from the newsstand in its lobby: the markets only (the farm's news is the
  // morning paper at home). The board, the night's news, the talk going round, your book, and the price of money.
  openGazette() {
    const s = this.state, X = EX.ensureEx(s), day = S.dayOf(s), bk = ensureBank(s);
    const sign = v => `${v >= 0 ? '+' : '−'}${(Math.abs(v) * 100).toFixed(1)}%`, money = v => `${v >= 0 ? '+' : '−'}${formatMoney(Math.abs(v))}`;
    const spark = hist => { const w = 70, h = 16, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), lo = Math.min(...hist), hi = Math.max(...hist); x.strokeStyle = hist.at(-1) >= hist[0] ? '#3f7a1f' : '#a0462f'; x.lineWidth = 1.5; x.beginPath();
      hist.forEach((v, i) => { const px = hist.length > 1 ? i / (hist.length - 1) * (w - 4) + 2 : w / 2, py = hi > lo ? h - 3 - (v - lo) / (hi - lo) * (h - 6) : h / 2; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke(); return c; };
    this.show(`Day ${day}`, body => {
      const paper = el('div', 'np np-ex'); body.appendChild(paper);
      const mast = el('div', 'np-mast'); mast.appendChild(el('div', 'np-name', 'The Ticker'));
      mast.appendChild(el('div', 'np-date', `<span>No. ${day}</span><span>The market is ${esc(EX.moodWord(s))}</span><span>Two pennies</span>`)); paper.appendChild(mast);
      // the headline: a bust, a strike or a takeover first, then the biggest mover, then the mood
      const live = EX.COMPANIES.filter(c => !X.delisted[c.id]), moves = live.map(c => ({ c, ch: EX.change(s, c.id) })).sort((a, b) => Math.abs(b.ch) - Math.abs(a.ch));
      const big = X.news.find(n => n.kind === 'bust') || X.news.find(n => n.kind === 'strike') || X.news.find(n => n.kind === 'takeover'), top = moves[0], why = id => X.news.find(n => n.id === id && !['rumour', 'weather', 'results'].includes(n.kind))?.text;
      const [head, deck] = big ? [big.text.replace(/^Gold! /, '').replace(/\. .*$/, ''), big.kind === 'bust' ? 'Its shares are worthless. It may list again in a few days.' : `${big.id} ${sign(EX.change(s, big.id))} overnight.`]
        : top && Math.abs(top.ch) >= 0.03 ? [`${top.c.name} ${top.ch > 0 ? 'jumps' : 'slides'} ${(Math.abs(top.ch) * 100).toFixed(1)}%`, why(top.c.id) ? `${why(top.c.id)}.` : `Shares closed at $${X.prices[top.c.id].toFixed(2)}.`]
        : [`A ${EX.moodWord(s) === 'steady' ? 'quiet' : EX.moodWord(s)} night on the Exchange`, top ? `The biggest move: ${top.c.id}, ${sign(top.ch)}.` : ''];
      paper.appendChild(el('div', 'np-head', esc(head))); if (deck) paper.appendChild(el('div', 'np-deck', esc(deck)));
      const sec = (col, icon, title, nodes) => { nodes = nodes.filter(Boolean); if (!nodes.length) return; const d = el('div', 'np-sec'), h = el('div', 'np-kicker'); h.appendChild(paperIcon(icon)); h.appendChild(el('span', null, esc(title))); d.appendChild(h); for (const n of nodes) d.appendChild(typeof n === 'string' ? el('div', 'np-line', esc(n)) : n); col.appendChild(d); };
      // the board: every company, overnight and four weeks
      { const board = el('div', 'np-board');
        for (const c of EX.COMPANIES) { const h = EX.holding(s, c.id), off = X.delisted[c.id], ch = EX.change(s, c.id), r = el('div', 'np-brow' + (h.shares ? ' mine' : ''));
          r.innerHTML = `<b>${c.id}</b><span>${esc(c.name)}</span><span>${off ? 'suspended' : '$' + X.prices[c.id].toFixed(2)}</span><span class="${off ? 'down' : ch >= 0 ? 'up' : 'down'}">${off ? `back day ${off}` : sign(ch)}</span><span class="sp"></span><span>${h.shares ? h.shares.toLocaleString('en-US') + ' yours' : ''}</span>`;
          if (!off && X.hist[c.id]?.length > 1) r.querySelector('.sp').appendChild(spark(X.hist[c.id])); board.appendChild(r); }
        sec(paper, 'chart', 'The board · overnight and the last four weeks', [board]); }
      const cols = el('div', 'np-cols'), left = el('div', 'np-col'), right = el('div', 'np-col'); cols.append(left, right); paper.appendChild(cols);
      // the night's news, and the talk still going round
      const nl = X.news.filter(n => n.kind !== 'rumour').map(n => el('div', 'np-line', `<b>${n.id}</b> ${esc(n.text.replace(/^Gold! /, ''))}.${n.move ? ` <span class="${n.move > 0 ? 'up' : 'down'}">${n.move > 0 ? '▲' : '▼'}</span>` : ''}`));
      sec(left, 'box', 'Overnight', nl.length ? nl : ['No news from the companies last night: the prices moved on the mood alone.']);
      sec(left, 'cloud', 'Word on the floor', X.rumours.length ? X.rumours.map(q => el('div', 'np-line', `<b>${q.id}</b> "${esc(EX.rumourClaim(q))}" · ${esc(q.source)}, ${esc(EX.sourceWord(q.source))}.`)).concat([el('div', 'np-line muted', 'Half of each is already in the price. Whether it is true comes out in a few nights.')]) : ['Nothing going round.']);
      // your book: what you hold, what it's worth and what it has made
      const book = [], ids = Object.keys(X.holdings);
      if (ids.length) { const box = el('div', 'np-hold'); let worth = 0, cost = 0;
        for (const id of ids) { const h = X.holdings[id], v = h.shares * X.prices[id], g = v - h.cost; worth += v; cost += h.cost; box.appendChild(el('div', 'np-hrow', `<b>${esc(id)}</b><span>${h.shares.toLocaleString('en-US')} sh</span><span>$${X.prices[id].toFixed(2)}</span><span>${formatMoney(v)}</span><span class="${g >= 0 ? 'up' : 'down'}">${money(Math.round(g * 100) / 100)}</span>`)); }
        box.appendChild(el('div', 'np-row total', `<span>Worth</span><i></i><span>${formatMoney(Math.round(worth * 100) / 100)}</span>`));
        box.appendChild(el('div', 'np-line muted', `<span class="${worth >= cost ? 'up' : 'down'}">${worth >= cost ? 'Up' : 'Down'} ${formatMoney(Math.abs(Math.round((worth - cost) * 100) / 100))}</span> on what you paid`)); book.push(box); }
      else book.push('You hold no shares. The trading counter is across the floor.');
      if (X.realized) book.push(el('div', 'np-line', `Sold, all told: <span class="${X.realized >= 0 ? 'up' : 'down'}">${money(X.realized)}</span> on what those shares cost.`));
      if (X.divsTotal) book.push(`Dividends paid you so far: ${formatMoney(X.divsTotal)}.`);
      if (bk.bonds.length) { const next = Math.min(...bk.bonds.map(b => b.due)) - day; book.push(`Bonds: ${bk.bonds.length} held, ${formatMoney(bk.bonds.reduce((a, b) => a + b.amount, 0))} lent, the next due ${next <= 0 ? 'today' : next === 1 ? 'tomorrow' : `in ${next} nights`}.`); }
      sec(right, 'coin', 'Your book', book);
      // the price of money
      const toNext = CONFIG.seasons.length - S.seasonDay(s) + 1, gw = gapWord(s);
      sec(right, 'chart', 'Money', [el('div', 'np-hold', `<div class="np-row"><span>Bank rate</span><i></i><span>${pct(bankRate(s))} a night</span></div><div class="np-row"><span>Loans cost</span><i></i><span>${pct(loanRate(s))} a night</span></div><div class="np-row"><span>Long bonds pay</span><i></i><span>${pct(longRate(s))} a night</span></div>`),
        ({ inverted: 'Long bonds pay less than short ones: lenders expect the bank to cut.', flat: 'Long and short bonds pay about the same: lenders can\'t tell which way it goes.', normal: 'Long bonds pay a little more than short ones, as usual.', steep: 'Long bonds pay well over short ones: lenders expect the bank to raise its rate.' })[gw],
        `The bank sets its rate again in ${toNext === 1 ? 'a night' : toNext + ' nights'}, with the new season.`]);
      const ok = el('button', 'primary', 'Fold it up'), foot = el('div', 'np-foot'); foot.appendChild(ok); body.appendChild(foot); ok.onclick = () => this.closePanel();
    }, 'paper');
  }

  // The seed book, organised: what you bred (newest first, with its parents and what it does), what the starters and the
  // catalogue gave you, and what the birds brought. Every row carries the species' traits as chips.
  openLineage() {
    const s = this.state, TRAIT = { golden: 'golden (×3 price)', glowing: 'glowing', multiHarvest: 'bounty', frostHardy: 'frost-hardy' };
    this.show('Seed book', body => {
      const known = Object.values(s.species).filter(sp => s.discovered.includes(sp.id) || sp.sterile);
      const bred = known.filter(sp => sp.parents).sort((a, b) => (a.genome.gen || 0) - (b.genome.gen || 0) || (b.discoveredDay || 0) - (a.discoveredDay || 0));   // Build 190: by generation, first to last, newest first within one
      const byFamily = arr => arr.sort((a, b) => (a.genome.family || '').localeCompare(b.genome.family || '') || b.value - a.value);
      const base = byFamily(known.filter(sp => !sp.parents && !sp.wild)), wild = byFamily(known.filter(sp => !sp.parents && sp.wild));
      body.appendChild(el('div', 'muted', `${known.length} species known · ${bred.length} bred by you`));
      { const hot = known.filter(sp => (sp.genome.heat || 0) > 0.02).sort((a, b) => b.genome.heat - a.genome.heat)[0]; if (hot) body.appendChild(el('div', 'pc-note', `Hottest you know: <b>${esc(hot.name)}</b>, ${scovilleText(hot.genome.heat)}. Cross your two hottest; the top is over ${scoville(1).toLocaleString('en-US')}.`)); }   // Build 192: the heat chase
      body.appendChild(el('div', 'pc-note', `Every species you have bred adds +${Math.round(CONFIG.economy.seedBookBonusPerSpecies * 100)}% to every sale, for good, up to +${Math.round(CONFIG.economy.seedBookBonusMax * 100)}% (bought and wild ones don't count). Right now: <b class="up">+${Math.round(seedBookBonus(s) * 100)}%</b>. Each generation of breeding steps the price up about ×1.5.`));
      const icon = sp => { const c = document.createElement('canvas'); c.width = 40; c.height = 40; const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.drawImage(cropSprite(sp, 3), 0, 0, 40, 40); return c; };
      const chips = sp => { const g = sp.genome, out = roles(sp).map(r => r.replace(/:.*$/, '')); if ((g.heat || 0) > 0.02) out.push(scovilleText(g.heat)); for (const t of RARE_TRAITS) if (g.traits?.[t]) out.unshift(TRAIT[t]); if (sp.sterile) out.push('sterile'); return out.map(c => `<span class="lin-chip">${esc(c)}</span>`).join(''); };
      const row = sp => {
        const r = el('div', 'lin-row'); r.appendChild(icon(sp)); const g = sp.genome;
        const from = sp.parents ? `from ${sp.parents.map(p => esc(s.species[p]?.name || '?')).join(' × ')} · day ${sp.discoveredDay ?? '?'}` : sp.wild ? 'brought by a bird' : sp.starter ? 'starter' : 'catalogue';
        r.appendChild(el('div', 'grow', `<b class="tier-${sp.tier}">${esc(sp.name)}</b> <span class="muted">${sp.tier} · gen ${g.gen || 0} · ${from}</span><br>${chips(sp)}<br><span class="muted">${formatMoney(sp.value)} × ${g.count} a harvest</span>`));
        return r;
      };
      const section = (title, arr, empty) => { body.appendChild(el('div', 'pc-sec', `${title} · ${arr.length}`)); if (!arr.length && empty) body.appendChild(el('div', 'muted', empty)); for (const sp of arr) body.appendChild(row(sp)); };
      { // Build 116: what is still to find, six finite lists; a found one shows the first crop it was seen on
        const NAME = { multiHarvest: 'bounty', frostHardy: 'frost-hardy', none: 'plain' }, cats = S.discoveryChecklist(s);
        const got = cats.reduce((n, c) => n + Object.keys(c.found).length, 0), all = cats.reduce((n, c) => n + c.all.length, 0);
        body.appendChild(el('div', 'pc-sec', `To find · ${got} / ${all}`));
        for (const c of cats) {
          const n = Object.keys(c.found).length, row = el('div', 'find-row');
          row.appendChild(el('div', 'find-label', `${c.label} <b>${n} / ${c.all.length}</b>`));
          const grid = el('div', 'find-grid');
          for (const v of c.all) {
            const id = c.found[v], cell = el('div', id ? 'find' : 'find no');
            if (id) { const cv = document.createElement('canvas'); cv.width = 32; cv.height = 32; const cx2 = cv.getContext('2d'); cx2.imageSmoothingEnabled = false; cx2.drawImage(produceSprite(s.species[id]), 0, 0, 32, 32); cell.appendChild(cv); cell.title = `${NAME[v] || v}: first seen on ${s.species[id].name}`; }
            else cell.appendChild(el('div', 'find-q', '?'));
            cell.appendChild(el('div', 'find-name', id ? esc(NAME[v] || v) : '???'));
            grid.appendChild(cell);
          }
          row.appendChild(grid); body.appendChild(row);
        }
      }
      body.appendChild(el('div', 'pc-sec', `Bred by you · ${bred.length}`)); if (!bred.length) body.appendChild(el('div', 'muted', 'Nothing bred yet. Two parents on the bench, one child by morning.'));
      for (const gen of [...new Set(bred.map(sp => sp.genome.gen || 0))]) { const arr = bred.filter(sp => (sp.genome.gen || 0) === gen); body.appendChild(el('div', 'lin-gen', `Generation ${gen} · ${arr.length}`)); for (const sp of arr) body.appendChild(row(sp)); }   // Build 190: a heading for each generation
      section('Starters and the catalogue', base, '');
      if (wild.length) section('Brought by birds', wild, '');
    }, 'lineage');
  }

  // Your market stall: the counter on top, your pockets below. Click a pocket stack to put it on the counter, a counter
  // stack to take it back. The day's takings, and the button that walks you home.
  // Build 757: the people who know your farm: the number, today's, and how far to the next word
  knownBar(s) {
    const n = Math.floor(S.known(s)), t = S.knownToday(s), nx = S.knownNext(n), d = el('div', 'kn'); d.title = 'Grows with every sale, faster for rarer things, fair deals and selling under worth. A shopper walking off loses a few';
    d.innerHTML = `<div class="kn-top"><span><b>${n.toLocaleString('en-US')}</b> ${n === 1 ? 'person knows' : 'people know'} your farm</span>${t ? `<i class="${t > 0 ? 'up' : 'down'}">${t > 0 ? '+' : '−'}${Math.abs(t).toLocaleString('en-US')} today</i>` : ''}</div>`
      + (nx ? `<div class="kn-bar"><i style="width:${Math.round((n - nx.from) / (nx.at - nx.from) * 100)}%"></i></div><div class="kn-sub"><span>${esc(S.knownWord(n))}</span><span>${nx.at.toLocaleString('en-US')}: ${esc(nx.word)}</span></div>` : `<div class="kn-sub"><span>${esc(S.knownWord(n))}</span></div>`);
    return d;
  }
  // Build 757: the notice board in the square: the farms by how many know them, yours among them, and who took what job
  // Build 760: the computer in the square: a browser, on the screen of whoever sits at it
  openComputer() { this.show('Computer', body => drawComputer(this, body), 'computer'); }
  // Build 761: a picture at your counter, and the ones you have bought (each on the screen of whoever opened it)
  // Build 789: one customer each. Who I am at the market, and why I may not answer this one now (or '')
  meSlot() { const g = this.game; return g.coop?.visiting ? g.coop.slot : g.guest ? g.guest.slot : 0; }
  notMine(kind) { const m = this.state.market, X = m?.[kind], me = this.meSlot(), mine = m ? M.talking(m, me) : null; if (!X) return ''; if (X.by != null && X.by !== me) return `${this.game.coop?.nameOf(X.by) || 'A friend'} is dealing with them`; return mine && mine !== kind ? 'Finish with the one you are talking to first' : ''; }
  openCakeAsk() { if (!this.state.market?.cake) return this.toast('They have gone'); const no = this.notMine('cake'); if (no) return this.toast(no, 'warn'); this.cz('cakeStay', [], () => {}, 'S'); this.show(`${this.state.market.cake.order.who} would like a cake`, body => drawCakeAsk(this, body), 'cakeask'); }   // Build 836
  openCakeOrders(id = null) { if (id != null) this.cakeSel = id; this.cakeGave = null; this.show('Cake orders', body => drawCakeOrders(this, body), 'cakeorders'); this.openPanel.watch = () => this.cakeGave ? '' : JSON.stringify([S.cakeOrders(this.state).map(o => [o.id, o.day, !!o.left, S.cakeWaiting(this.state, o)]), this.state.inventory.slots.map(it => it?.kind === 'cake' ? it.made : 0)]); }
  openOffer() { if (!this.state.market?.caller) return this.toast('They have gone'); { const no = this.notMine('caller'); if (no) return this.toast(no, 'warn'); } this.artDo('stay'); const c = this.state.market.caller; this.show(c.buy ? `${c.name} wants to buy` : `${c.name} has ${DL.isGood(c.key) ? 'something' : 'a picture'} to sell`, body => drawOffer(this, body), 'artoffer'); }
  // Build 782: mending what broke, by hand (render/faultart.js); done, the panel closes itself so you see it work again
  openFault(x, y) {
    const g = this.game, s = () => g.state, look = S.faultLook(s()); if (!look || look.x !== x || look.y !== y) return; let stop = null;
    this.show(S.FAULTS[look.kind].name, body => {
      const c = document.createElement('canvas'), say = el('div', 'fault-say'); c.className = 'fault-cv'; body.append(c, say); stop?.();
      stop = repair(c, look, { say: h => { say.innerHTML = h; }, sound: n => g.sound.play(n), fixed: () => { this.closePanel(); this.faultDo(x, y); } });
      const watch = () => { if (this.openPanel?.key !== 'fault' || !c.isConnected) return stop?.(); if (!S.faultAt(s(), x, y)) { this.closePanel(); return this.toast('Mended already.'); } setTimeout(watch, 300); }; setTimeout(watch, 300);   /* a friend got there first */
    }, 'fault');
    this.onClosePanel = () => stop?.();
  }
  faultDo(x, y) {
    const g = this.game; if (g.coop?.visiting) return g.coop.input('mend', { x, y });
    const r = S.mendFault(g.state, x, y); if (!r.ok) return this.toastRes(r);
    g.sound.play('pumpSet'); g.addFloat(r.float, x + 0.5, y - 0.3, '#f6c453'); g.coop?.markDirty(); g.save();
  }
  openEasel(x, y) { this.artPage = 0; this.standPick = false; this.show('Picture stand', body => drawStand(this, body, x, y), 'easel'); this.openPanel.watch = () => JSON.stringify([this.state.world.tiles[y * this.state.world.w + x]?.obj?.pic ?? null, (this.state.art?.own || []).map(o => [o.id, !!o.out, !!o.item, !!o.hung]), this.state.inventory.slots.map(it => it?.pic ?? 0)]); }   // Build 768
  openPictures() { this.artPage = 0; this.artSel = null; this.show('Your pawnshop', body => drawPictures(this, body), 'pictures'); }
  // your answer: stay (you are looking), pay, offer, no; 763: accept, ask (a buyer); out, in, copy (one of your pictures, by id). A guest's goes to the host, who gives it as them
  artDo(act, price, id) {
    const g = this.game, s = g.state; if (g.coop?.visiting) return g.coop.input('art', { act, price, id });
    if (['stay', 'pay', 'offer', 'no', 'accept', 'ask'].includes(act)) { const no = this.notMine('caller'); if (no) return g.ui.toast(no, 'warn'); }
    const r = act === 'pay' ? DL.payAsk(s) : act === 'offer' ? DL.offerFor(s, price) : act === 'no' ? DL.sendOff(s) : act === 'accept' ? DL.acceptBuyer(s) : act === 'ask' ? DL.askBuyer(s, price) : act === 'out' ? DL.putOut(s, id, price) : act === 'in' ? DL.takeIn(s, id) : act === 'copy' ? DL.sellCopy(s, id) : act === 'home' ? DL.takeHome(s, id) : act === 'hang' ? DL.hangUp(s, price, id) : act === 'off' ? DL.takeDown(s, price) : DL.stay(s); if (act === 'stay') return;
    if (!r.ok) return g.ui.toastRes(r);
    if (r.hung) { g.sound.play('rackPlace'); g.coop?.markDirty(); g.save(); if (this.openPanel?.key === 'easel') this.refresh(); return; }   // Build 768
    if (r.home) { g.sound.play('move'); g.ui.toast('In your pocket: click a picture stand at home to hang it'); g.coop?.markDirty(); g.save(); return; }   // Build 795
    if (r.bought) { g.sound.play('coins'); g.addFloat(r.float, s.player.x, s.player.y - 1.6, '#f6c453'); g.ui.toast(`Yours: ${DL.titleOf(s, r.bought)}, for ${formatMoney(r.paid)}.${r.people ? ` ${r.people} more ${r.people === 1 ? 'person knows' : 'people know'} your farm.` : ''} ${DL.isGood(r.bought) ? 'It is in your pawnshop, at your stall.' : r.pocket ? 'It is in your pocket: hang it on a picture stand at home, or sell it from your pawnshop.' : 'Your pockets are full, so it waits at your pawnshop.'}`); }
    else if (r.sold) { g.sound.play('coins'); g.addFloat(r.float, s.player.x, s.player.y - 1.6, '#f6c453'); g.ui.toast(`Sold: ${DL.titleOf(s, r.sold)}, to ${r.who} for ${formatMoney(r.total)}. ${r.people} more ${r.people === 1 ? 'person knows' : 'people know'} your farm.`); }
    else if (r.copy) { g.sound.play('coins'); g.addFloat(r.float, s.player.x, s.player.y - 1.6, '#f6c453'); }
    else if (r.walked) g.ui.toast('They gave up and left.', 'warn'); else if (r.rude) g.ui.toast('That was an insult. People will hear about it.', 'warn'); g.save();
  }
  openTownBoard() {
    const s = this.state;
    this.show('The notice board', body => {
      body.appendChild(this.knownBar(s)); body.appendChild(el('div', 'pc-sec', 'The farms')); const R = S.ranking(s), tb = el('div', 'kn-rank');
      R.forEach((f, i) => tb.appendChild(el('div', 'kn-row' + (f.you ? ' me' : ''), `<span>${i + 1}</span><b>${f.you ? 'You' : esc(f.name)}</b><em class="${f.up > 0 ? 'up' : f.up < 0 ? 'down' : ''}">${f.you ? '' : f.up > 0 ? 'growing' : f.up < 0 ? 'slipping' : 'steady'}</em><strong>${f.n.toLocaleString('en-US')}</strong>`))); body.appendChild(tb);
      const above = R[R.findIndex(f => f.you) - 1]; body.appendChild(el('div', 'pc-note', above ? `${esc(above.name)} is next: ${(above.n - Math.floor(S.known(s)) + 1).toLocaleString('en-US')} more people.` : 'Nobody is better known than you.'));
      const F = s.market.farms;
      if (F?.news && S.dayOf(s) - F.news.day < 7) body.appendChild(el('div', 'kn-job', esc(F.news.text)));
    }, 'townboard');
  }
  openStall() {
    const s = this.state, g = this.game, m = s.market;
    this.show('Your stall', body => {
      const t = m.today;
      if (!S.stallOpen(s)) { body.appendChild(el('div', 'pc-note warn', esc(M.STALL_LOCKED() + '.'))); body.appendChild(el('div', 'muted', 'With a licence you set your own prices, bargain with shoppers and sell far more of a kind at a good price than the cart takes. The merchants round the square sell to you either way.')); return; }   // Build 237
      { const ob = el('button', m.open ? 'small' : 'primary', m.open ? 'Close the stall' : M.feePaid(s) ? 'Open the stall' : `Open the stall · ${formatMoney(M.pitchFee(s))} pitch`); ob.title = 'The pitch fee is paid the first time you open each day'; ob.style.marginBottom = '6px';   // Build 132: shut, nobody buys; set out your counter first if you like
        ob.onclick = () => { const r = M.setOpen(s, !m.open); if (!r.ok) { this.toastRes(r); return; } g.sound.play('drop'); this.refresh(); };
        const top = el('div', 'stall-open'); top.appendChild(el('span', m.open ? 'stall-flag open' : 'stall-flag shut', m.open ? 'OPEN' : 'CLOSED')); top.appendChild(ob); if (DL.pawnOpen(s)) { const pb = el('button', 'small', `Your pawnshop: ${s.art?.own?.length || 0}`); pb.style.marginBottom = '6px'; pb.onclick = () => this.openPictures(); top.appendChild(pb); } if (S.cakesOpen(s)) { const cb = el('button', 'small', `Cake orders: ${S.cakeOrders(s).length}`); cb.style.marginBottom = '6px'; cb.onclick = () => this.openCakeOrders(); top.appendChild(cb); }   /* Build 761; 836 */
        body.appendChild(top); }
      { // Build 133: reputation and the crowd, and what is drawing it
        body.appendChild(this.knownBar(s));   // Build 757: how many know the farm, in place of the five pips
        const c = M.crowd(s), bar = el('div', 'stall-crowd');
        bar.innerHTML = `<span title="Your name ×${c.fromRep.toFixed(2)} · your counter ×${c.fromCounter.toFixed(2)} (${c.kinds} ${c.kinds === 1 ? 'kind' : 'kinds'}, best ${CONFIG.tiers.order[c.best]})">Crowd <b>~${c.perHour}</b> shoppers an hour <span class="muted">(×${c.mult.toFixed(2)})</span></span>`;
        body.appendChild(bar); }
      if (!DL.pawnOpen(s) && S.known(s) >= CONFIG.goods.people) body.appendChild(el('div', 'pc-note', `${CONFIG.goods.people} people know you: you can run a pawnshop from this stall. It is ${formatMoney(CONFIG.goods.price)} in the catalogue, at the DELIVERY sign.`));   /* Build 773 */
      body.appendChild(el('div', 'muted', !m.open ? 'Closed: shoppers walk past. Set out the counter, then open.' : M.marketOpen(s) ? `Open till ${CONFIG.market.close - 12}pm · ${t.visitors} ${t.visitors === 1 ? 'shopper' : 'shoppers'} so far` : 'Shut for the day: shoppers come between 8 and 6'));
      // Build 180: price first, then put out: pick a stack in your pockets, set its price and how many, then put it out
      const priceRow = it => {
        const w = M.worth(s, it), tag = M.priceOf(s, it), row = el('div', 'price-row');
        row.appendChild(el('div', 'price-name', `${esc(itemName(it, s.species))}${it.kind === 'seed' ? ' <span class="muted">(packets of 3)</span>' : ''}<br><span class="muted">${M.isUsed(it) ? `second-hand, worth ${formatMoney(w)}${['pipe', 'line', 'belt'].includes(it.kind) ? ' a piece' : ''}` : `worth ${formatMoney(w)}`}${it.kind === 'fert' ? ' at the compost sellers' : ''}</span>`));
        const sl = el('input'); sl.type = 'range'; sl.min = Math.max(0.05, Math.round(w * 0.5 * 100) / 100); sl.max = Math.round(w * 3 * 100) / 100; sl.step = 0.01; sl.value = tag; sl.className = 'haggle-slider';
        const lab = el('div', 'price-tag' + (tag > w + 0.001 ? ' dear' : tag < w - 0.001 ? ' cheap' : ''), formatMoney(tag));
        // Build 133: live odds for a shopper who comes for it at this price: pay outright, bargain, walk on
        const odds = el('div', 'price-odds'), showOdds = p => { const o = M.priceOdds(s, it, p), [a, b] = M.appetiteOf(s, it), pc = v => Math.round(v * 100);
          odds.innerHTML = `<div class="odds-bar${p < M.worth(s, it) - 0.001 ? ' value' : ''}"><i class="pay" style="width:${pc(o.pay)}%"></i><i class="barg" style="width:${pc(o.bargain)}%"></i><i class="walk" style="width:${pc(o.walk)}%"></i></div>`
            + `<span>${o.tip ? (p < M.worth(s, it) - 0.001 ? 'everyone buys · word spreads faster' : 'everyone buys and tips') : `${pc(o.pay)}% pay · ${pc(o.bargain)}% bargain · ${pc(o.walk)}% walk`}</span><span class="muted">${o.comp ? `${esc(o.comp.name)} sells these at ${formatMoney(o.comp.each)}: nobody pays you more` : `keenest ×${b.toFixed(2)}`}</span>`; };
        showOdds(tag);
        sl.oninput = () => { const v = +sl.value; M.setPrice(s, it, v); lab.innerHTML = formatMoney(M.priceOf(s, it)); lab.className = 'price-tag' + (v > w + 0.001 ? ' dear' : v < w - 0.001 ? ' cheap' : ''); showOdds(M.priceOf(s, it)); const pb = body.querySelector('.put-out'); if (pb) pb.dataset.price = M.priceOf(s, it); };
        const rs = el('button', 'small', 'Worth'); rs.title = 'Back to what it is worth'; rs.onclick = () => { M.setPrice(s, it, null); this.refresh(); };
        row.appendChild(sl); row.appendChild(lab); row.appendChild(rs); body.appendChild(row); body.appendChild(odds);
      };
      body.appendChild(el('div', 'pc-sec', 'Put something out <span class="muted">· pick a stack, price it, then put it out</span>'));
      const pk = el('div', 'pslots');
      if (this.stallPick != null && !M.sellable(s.inventory.slots[this.stallPick])) this.stallPick = null;
      s.inventory.slots.forEach((it, i) => { const sl = this.pslot(it, s.species, { hint: `pocket ${i + 1}`, cls: it && !M.sellable(it) ? 'locked' : i === this.stallPick ? 'ready' : '', hover: true }); if (M.sellable(it)) sl.onclick = () => { this.stallPick = this.stallPick === i ? null : i; g.sound.play('move'); this.refresh(); }; pk.appendChild(sl); });
      body.appendChild(pk);
      { const it = this.stallPick != null ? s.inventory.slots[this.stallPick] : null;
        if (it) {
          priceRow(it);
          const amt = this.stallAmount || 'all', ar = el('div', 'amt-row'); ar.appendChild(el('span', null, 'How many '));
          for (const n of [1, 5, 10, 'all']) { const bb = el('button', n === amt ? 'primary small' : 'small', String(n)); bb.onclick = () => { this.stallAmount = n; this.refresh(); }; ar.appendChild(bb); }
          const n = amt === 'all' ? it.qty : Math.min(it.qty, amt), put = el('button', 'primary put-out', `Put out ${n}`); put.style.marginLeft = '8px';
          put.onclick = () => { const r = M.stock(s, this.stallPick, amt === 'all' ? Infinity : amt); if (r.msg) this.toastRes(r); else g.sound.play('drop'); if (!s.inventory.slots[this.stallPick]) this.stallPick = null; this.refresh(); };
          ar.appendChild(put); body.appendChild(ar);
        } else body.appendChild(el('div', 'muted', 'Click a stack in your pockets to price it.'));
      }
      body.appendChild(el('div', 'pc-sec', `On the counter · ${M.counterCount(s)} <span class="muted">· click to take back</span>`));
      const grid = el('div', 'pslots');
      m.counter.slots.forEach((it, i) => { const sl = this.pslot(it, s.species, { hint: 'empty', hover: true }); if (it) sl.dataset.hold = 1; sl.onclick = () => { const r = M.takeBack(s, i); if (r.msg) this.toastRes(r); else g.sound.play('move'); this.refresh(); }; grid.appendChild(sl); });
      body.appendChild(grid);
      // Build 131: your prices. One tag per kind of thing on the counter, set with a slider; its worth beside it
      const kinds = new Map(); m.counter.slots.forEach(it => { if (it && !kinds.has(itemKey(it))) kinds.set(itemKey(it), it); });
      if (kinds.size) {
        body.appendChild(el('div', 'pc-sec', 'Prices on the counter <span class="muted">· each · at its worth or under they tip; over it, some bargain</span>'));
        for (const it of kinds.values()) priceRow(it);
      }
      { const cr = M.compostRates(s); body.appendChild(el('div', 'pc-note', `The compost sellers ask ${cr.map((p, i) => ['I', 'II', 'III'][i] + ' ' + formatMoney(p)).join(' · ')} a bag today: price yours against them.`)); }
      body.appendChild(el('div', 'pc-sec', 'Today'));
      body.appendChild(el('div', 'pc-row', `<span>Sold</span><span>${t.sold} for <b>${formatMoney(t.money)}</b>${t.tips ? ` <span class="up">(${formatMoney(t.tips)} in tips)</span>` : ''}</span></div>`));
      { // Build 136: the ledger: each market day's takings, stock bought to sell on, the pitch fee, and the net; supplies (seeds, hardware) apart
        const rows = M.ledgerRows(s).slice(-7).reverse();
        if (rows.length) {
          body.appendChild(el('div', 'pc-sec', 'Ledger <span class="muted">· takings - stock bought to sell on - pitch = net</span>'));
          const tb = el('table', 'ledger'); tb.innerHTML = `<tr><th>Day</th><th>Takings</th><th>Stock</th><th>Pitch</th><th>Net</th><th class="muted">Supplies</th></tr>` + rows.map(r => { const net = M.dayNet(r); return `<tr${r.live ? ' class="live"' : ''}><td>${r.live ? 'Today' : S.seasonName({ minutes: (r.day - 1) * 1440 }) + ' ' + S.seasonDay({ minutes: (r.day - 1) * 1440 })}</td><td>${formatMoney(r.money || 0)}</td><td>${r.spentTrade ? '-' + formatMoney(r.spentTrade) : '·'}</td><td>${r.fee ? '-' + formatMoney(r.fee) : '·'}</td><td class="${net < 0 ? 'down' : 'up'}"><b>${net < 0 ? '-' : '+'}${formatMoney(Math.abs(net))}</b></td><td class="muted">${(r.spent || 0) - (r.spentTrade || 0) > 0.001 ? formatMoney(r.spent - r.spentTrade) : '·'}</td></tr>`; }).join('');
          body.appendChild(tb);
          const all = M.ledgerRows(s), tot = all.reduce((a, r) => a + M.dayNet(r), 0);
          body.appendChild(el('div', 'pc-row', `<span>${all.length} market ${all.length === 1 ? 'day' : 'days'}</span><span class="${tot < 0 ? 'down' : 'up'}">net <b>${tot < 0 ? '-' : '+'}${formatMoney(Math.abs(tot))}</b></span>`));
        }
      }

      // Build 133: how selling works, short, one line per idea, the strategy last; folded away once read
      this.help(`<dl>
        <dt>Worth</dt><dd>What the truck pays for a crop, with no daily limit here. Seeds: the seed price, more for rarer bred kinds. Compost: what the compost sellers ask.</dd>
        <dt>Under worth</dt><dd>Everyone buys and tips, and good value gets about: reputation grows faster the more you take off.</dd>
        <dt>At worth</dt><dd>Everyone who wants it buys, and tips a little.</dd>
        <dt>Above worth</dt><dd>Only keen shoppers pay. The rarer it is, the keener they get: common up to ×1.25, rare ×1.7, epic ×2.2, legendary ×3. Fans of its kind pay a bit more.</dd>
        <dt>Competition</dt><dd>If another stall sells the very same thing today, nobody pays you more than it asks. Buy its stock out and you're the only seller.</dd>
        <dt>Bargaining</dt><dd>Close to their limit, they stop and offer, never under worth. Counter at or under their hidden limit and it sells at your price. Over it, they come up a little each round until their patience runs out. Greedy counters use it up twice as fast.</dd>
        <dt>Crowd</dt><dd>Reputation brings more shoppers and bigger orders. It grows with every sale (faster with rarer things) and fair deals, and drops when people walk off at a too-dear price. A varied counter with rare things on it draws more too.</dd>
        <dt>Amounts</dt><dd>Usually 1–3, sometimes a big order (more packets or bags too), which expects a little off each. The biggest orders grow with your reputation: up to ${M.bigMax(s)} now, ${Math.round(CONFIG.market.sell.many[1] * (1 + CONFIG.market.sell.bigRep))} when famous.</dd>
        <dt>Trading</dt><dd>Every stall sells: crops, dried goods, seeds, compost, used parts. Bargain a cheerful keeper down below worth (watch their patience), then sell at your stall over it. A price you agree holds all day; stock is limited.</dd>
        <dt>Strategy</dt><dd>Lots of common crops: price at worth (or send them on the truck). A few rare ones: price high, wait for a keen buyer, bargain the rest. Watch the bar under each price.</dd></dl>`);   /* Build 561: the selling guide behind the ? */
      const home = el('button', 'primary', 'Pack up and walk home'); home.style.marginTop = '10px';
      home.onclick = () => { const r = M.packUp(s); if (r.left) this.toast(`${r.left} stay on the counter for next time: no pocket for them`); g.travelTo('farm'); };
      body.appendChild(home);
    }, 'stall');
  }
  // Another stall: rows with a price and a Buy button; what you buy goes straight into a pocket.
  openMerchant(key) {
    const s = this.state, g = this.game, st = MARKET.stalls[key] || (key.startsWith('deco') ? M.stallsToday(s)[+key.slice(4)] : null); if (!st) return;
    if (!M.marketOpen(s)) { this.show(st.name, body => body.appendChild(el('div', 'pc-note', 'Shut for the night: the stall is covered and the keeper has gone home. Back at 8am. (The Root Cellar never shuts.)'))); return; }   // Build 151
    this.show(st.name, body => {
      this.help(key.startsWith('deco') ? `${esc(st.sub.replace(' Click to buy.', ''))} A few of each today; a price you agree holds all day.` : key === 'seeds' ? 'The basics every day, and three kinds from other valleys: new families to cross.' : 'What the catalogue delivers overnight, in your pocket now, for a bit more.');   /* Build 561 */
      // Build 129/130: haggling. Today's mood up top; on a row, Haggle opens a strip: a slider for your offer, their ask, their reply
      const H = M.haggleDay(s, key);   // Build 182: words, no emoji
      body.appendChild(el('div', 'pc-sec haggle-mood', `${st.name} · ${M.moodWord(H)} today`));
      for (const o of M.merchantOffers(s, key)) {
        const row = el('div', 'cat-row' + (s.money >= o.price ? ' afford' : ' cant'));
        const left = M.stockLeft(s, key, o), out = left === 0;
        row.appendChild(itemIcon(o.item, s.species, 40));   // Build 135: whatever it is, its own icon
        const grow = el('div', 'grow'); grow.appendChild(el('div', 'cat-head-line', `<b class="nowrap">${esc(o.name)}</b>${left != null ? `<span class="muted cat-left">${out ? 'sold out' : left + ' left'}</span>` : ''}`)); row.appendChild(grow);   // Build 338: what is left under the name, so a long name never breaks
        const d = H.deals[o.id], ask = d ? d.ask : o.price, paid = r => { g.sound.play('coins'); g.addFloat(r.float, s.player.x, s.player.y - 1.6, '#f6c453'); this.gotItem(o.item); };   // Build 162: into your pocket
        const per = o.item?.qty > 1 && (o.item.kind === 'crop' || o.item.kind === 'product') ? `<small>${formatMoney(Math.round(ask / o.item.qty * 100) / 100)} each</small>` : '';   // Build 159: a bunch's price, and what that is for one
        row.appendChild(el('div', 'cat-price', (ask < o.price ? `<s class="muted">${formatMoney(o.price)}</s> ${formatMoney(ask)}` : formatMoney(o.price)) + per));
        const b = el('button', s.money >= ask && !out ? 'primary' : null, 'Buy'); b.disabled = s.money < ask || out;
        b.onclick = () => { const r = M.buyAtAsk(s, key, o.id); if (!r.ok) { this.toastRes(r); return; } paid(r); this.haggleOpen = null; this.refresh(); };
        const btns = el('div', 'cat-btns'); btns.appendChild(b); row.appendChild(btns);   // Build 393: Buy over Haggle, one column, so a narrow window never drops Haggle under the icon
        const hb = el('button', this.haggleOpen === o.id ? 'small primary' : 'small', d?.agreed ? 'Agreed' : 'Haggle'); hb.disabled = out; hb.onclick = () => { this.haggleOpen = this.haggleOpen === o.id ? null : o.id; this.haggleLine = ''; this.refresh(); }; btns.appendChild(hb);
        if (this.haggleOpen === o.id) {   // the bargaining strip
          const strip = el('div', 'haggle-strip'), lo = Math.max(0.5, Math.round(o.price * 0.4 * 100) / 100);
          const dd = M.dealFor(s, key, o.id), pmax = CONFIG.market.haggle.patience[0] + CONFIG.market.haggle.patience[1];   // Build 135: their patience, in pips
          strip.appendChild(el('div', 'haggle-pat', `Patience <span class="rep-pips">${Array.from({ length: pmax }, (_, i) => `<i class="${i < Math.max(0, dd.patience) ? 'on' : ''}"></i>`).join('')}</span>${dd.agreed ? ' · agreed: this price holds today' : ''}`));
          strip.appendChild(el('div', 'haggle-say', this.haggleLine ? esc(this.haggleLine) : d?.firm ? `"${formatMoney(ask)}. I'm not moving again today."` : `"${formatMoney(ask)}. What are you offering?"`));
          if (!d?.firm) {
            const v = Math.min(ask, Math.max(lo, (this.haggleVal ?? Math.round(ask * 0.8 * 100) / 100))), sl = el('input'); sl.type = 'range'; sl.min = lo; sl.max = ask; sl.step = 0.01; sl.value = v; sl.className = 'haggle-slider';
            const ob = el('button', 'small primary', `Offer ${formatMoney(v)}`);
            sl.oninput = () => { this.haggleVal = +sl.value; ob.innerHTML = `Offer ${formatMoney(+sl.value)}`; };
            ob.onclick = () => { const r = M.offer(s, key, o.id, +sl.value); if (!r.ok) { this.toastRes(r); return; } if (r.accepted) { paid(r); this.haggleOpen = null; this.toast(r.line); } this.haggleLine = r.accepted ? '' : r.line; this.haggleVal = null; this.refresh(); };
            strip.appendChild(sl); strip.appendChild(ob);
          }
          const tb = el('button', 'small', `Buy at ${formatMoney(ask)}`); tb.disabled = s.money < ask; tb.onclick = () => { const r = M.buyAtAsk(s, key, o.id); if (!r.ok) { this.toastRes(r); return; } paid(r); this.haggleOpen = null; this.toast(r.line); this.refresh(); }; strip.appendChild(tb);
          const wb = el('button', 'small', 'Walk away'); wb.onclick = () => { this.haggleOpen = null; this.haggleLine = ''; this.refresh(); }; strip.appendChild(wb);
          row.appendChild(strip);
        }
        row.appendChild(el('div', 'cat-desc', `<span class="muted">${esc(o.effect)}${o.species ? ' · ' + esc(roles(o.species).map(r => r.replace(/:.*$/, '')).join(' · ')) : ''}</span>`));
        body.appendChild(row);
      }
    }, 'merchant');
  }

  // ---------- the Root Cellar's tables (Build 144: felt, big play, clear results) ----------
  // A table's head: its terms as tags, and how to play folded away
  casinoHead(body, tags, how) {
    const row = el('div', 'cz-tags'); for (const t of tags) row.appendChild(el('span', 'cz-tag', t)); body.appendChild(row);
    this.help(`<ul>${how.map(h => `<li>${h}</li>`).join('')}</ul>`);   /* Build 561: behind the ? */
  }
  // What came of it: a big WIN or LOST, and the stake against what came back
  resultBanner(staked, won, what = '') {
    const net = Math.round((won - staked) * 100) / 100, big = won >= staked * 5 && won > 0, cls = net > 0 ? 'win' : net < 0 && won > 0 ? 'part' : net < 0 ? 'lose' : 'even';
    const head = net > 0 ? `${big ? 'BIG WIN' : 'WIN'} +${formatMoney(net)}` : net < 0 ? `${won > 0 ? 'DOWN' : 'LOST'} -${formatMoney(-net)}` : 'EVEN';
    return el('div', `cz-banner ${cls}${big ? ' big' : ''}`, `<b>${head}</b><span>${what ? esc(what) + ' · ' : ''}staked ${formatMoney(staked)} · paid ${formatMoney(won)}</span>`);
  }
  r2u(v) { return Math.round(v * 100) / 100; }
  // Build 162: something bought or handed over: its icon flies from the button you pressed down into the pocket it went to,
  // which flashes; with the purchase sound
  gotItem(item, fromEl = document.activeElement) {
    const g = this.game, s = this.state; g.sound.play('buy');
    let slot = s.inventory.slots.findIndex(x => x && itemKey(x) === itemKey(item)); if (slot < 0) slot = s.inventory.slots.findIndex(x => x && x.kind === item.kind); if (slot < 0) slot = s.inventory.slots.findIndex(x => !x); if (slot < 0) slot = 0;   /* Build 753: the pocket it goes to, or the first free (a guest's pockets arrive after it) */
    const R = hotbarRects(g.vw, g.vh, s.inventory.slots.length).slots[slot]; if (!R) return;
    const game = $('game'), gr = game.getBoundingClientRect(), fr = fromEl?.getBoundingClientRect ? fromEl.getBoundingClientRect() : { left: gr.left + gr.width / 2, top: gr.top + gr.height / 2, width: 0, height: 0 };
    const x0 = fr.left - gr.left + fr.width / 2 - 20, y0 = fr.top - gr.top + fr.height / 2 - 20, x1 = R.x + R.w / 2 - 20, y1 = R.y + R.h / 2 - 20;
    const ic = itemIcon(item, s.species, 40); ic.className = 'fly-icon'; ic.style.left = x0 + 'px'; ic.style.top = y0 + 'px'; game.appendChild(ic);
    requestAnimationFrame(() => requestAnimationFrame(() => { ic.style.transform = `translate(${x1 - x0}px, ${y1 - y0}px) scale(0.85)`; }));
    setTimeout(() => { ic.remove(); g.sound.play('drop'); const fl = el('div', 'slot-flash'); Object.assign(fl.style, { left: R.x + 'px', top: R.y + 'px', width: R.w + 'px', height: R.h + 'px' }); game.appendChild(fl); setTimeout(() => fl.remove(), 600); this.renderHotbar(); }, 600);
  }
  // Build 291: a move at a cellar table, then what follows from it. Here it is made at once; on a co-op guest's screen it is
  // asked of the host, who makes it as them, and the table carries on when the answer comes (the game drawn here, smoothly)
  cz(name, args, then, mod = 'CZ') { const g = this.game; if (g.coop?.visiting) return g.coop.czAsk(name, args, then, mod); then((mod === 'S' ? S : CZ)[name](this.state, ...args)); }   // Build 292: mod 'S' for the cutting board's moves
  // Build 210: a stake the table won't take; past your daily limit, the game closes on you
  czRefused(r) { if (r.limit) this.closePanel(); this.toastRes(r); }
  resultSound(staked, won) { this.game.sound.play(won >= staked * 5 && won > 0 ? 'bigwin' : won > staked ? 'win' : 'lose'); }   // Build 156
  chipRow(values, current, pick) {
    const row = el('div', 'cz-chips'), col = { 1: 'c1', 5: 'c5', 10: 'c10', 25: 'c25', 50: 'c50', 100: 'c100' };
    const FACE = { 1: ['#d8d2c4', '#3b2314'], 5: ['#c8553d', '#fff3cf'], 10: ['#3f72a8', '#fff3cf'], 25: ['#4a7f33', '#fff3cf'], 50: ['#6a3a8a', '#fff3cf'], 100: ['#26201c', '#f6c453'], 250: ['#2f7a8a', '#fff3cf'], 500: ['#8a2f5a', '#fff3cf'], 1000: ['#e6c23a', '#3b2314'], 2500: ['#1f3329', '#ffe27a'] };   // Build 205: the Vault's
    for (const v of values) { const b = el('button', `cz-chip px${v === current ? ' on' : ''}`); const cv = document.createElement('canvas'); cv.width = 20; cv.height = 20; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(chipSprite(v, ...(FACE[v] || FACE[1])), 0, 0); b.appendChild(cv); b.title = `$${v} chips`; b.onclick = () => { this.game.sound.play('chip'); pick(v); }; row.appendChild(b); }   // Build 154: pixel-art chips
    return row;
  }
  // The harvest wheel. Pick a chip, put it on kinds, spin. It lands; the segment it stopped on flashes; the result says it plain.
  openWheel() {
    const s = this.state, g = this.game, C = CONFIG.casino.wheel, K = CZ.WHEEL_KINDS, n = CZ.WHEEL.length;
    this.wheelBets = this.wheelBets || {}; this.wheelChip = this.wheelChip || 5;
    const total = () => Object.values(this.wheelBets).reduce((a, b) => a + b, 0), SZ = 44, SC = 5;
    const paint = () => { const cv = this.q('.wheel-canvas'); if (!cv) return; const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false; cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(wheelImage(CZ.WHEEL, K, this.wheelTurn ?? 0, SZ, this.spinning ? -1 : this.wheelHi ?? -1, !this.spinning && this.wheelHi != null && this.wheelGlow !== false), 0, 0, SZ * SC, SZ * SC); };
    this.show('The harvest wheel', body => {
      this.casinoHead(body, [`House edge ${Math.round(C.edge * 100)}%`, `$${C.min}–$${C.max} a spin`, `${n} segments`], ['Put chips on one or more kinds of crop.', 'Spin. If it stops on a kind you backed, that bet pays its stake × the payout shown.', 'The fewer segments a kind has, the more it pays. Right-click a kind to take its chips back.']);
      const felt = el('div', 'cz-felt wheel-felt'), cv = document.createElement('canvas'); cv.width = SZ * SC; cv.height = SZ * SC; cv.className = 'wheel-canvas'; felt.appendChild(cv);
      const side = el('div', 'wheel-side');
      const res = this.wheelResult;
      if (this.spinning) side.appendChild(el('div', 'cz-prompt', 'Round she goes...'));
      else if (res && res.jackpot && this.jackpotRolling) side.appendChild(el('div', 'cz-jackpot rolling', `JACKPOT<b>×${this.jackpotShow ?? '?'}</b>`));   // Build 145: the jackpot ticks over before it settles
      else if (res) { side.appendChild(el('div', 'cz-landed', `Landed on <i style="background:${K[res.kind].colour}"></i><b>${K[res.kind].name}</b>`)); if (res.jackpot) side.appendChild(el('div', 'cz-jackpot', `JACKPOT<b>×${res.jackpot}</b>`)); side.appendChild(this.resultBanner(res.staked, res.won)); }
      else side.appendChild(el('div', 'cz-prompt', 'Place your bets.'));
      const hist = (s.market.cellar?.history || []).slice(-12); side.appendChild(el('div', 'wheel-hist', hist.length ? `<span>Last spins</span>${hist.map(k => `<i style="background:${K[k].colour}" title="${K[k].name}"></i>`).join('')}` : ''));
      felt.appendChild(side); body.appendChild(felt);
      const grid = el('div', 'wheel-bets');
      for (const k of Object.keys(K)) {
        const bet = this.wheelBets[k] || 0, hit = res && !this.spinning && res.kind === k, spot = el('button', `wheel-spot${hit ? ' hit' : ''}${bet ? ' backed' : ''}`);
        spot.style.setProperty('--kc', K[k].colour); spot.style.setProperty('--kd', K[k].dark);
        const J = C.jackpot; spot.innerHTML = `<b>${K[k].name}</b><span>${K[k].n} of ${n}</span><strong>${k === 'golden' ? `JACKPOT ×${J[0]}–${J.at(-1)}` : `×${CZ.wheelPays(k)}`}</strong>${bet ? `<em>${formatMoney(bet)}</em>` : ''}`; if (k === 'golden') spot.classList.add('jackpot');
        spot.onclick = () => { if (this.spinning) return; if (total() + this.wheelChip > C.max) { this.toast(`The table takes at most $${C.max} a spin`); return; } this.wheelBets[k] = bet + this.wheelChip; g.sound.play('chip'); this.refresh(); };
        spot.oncontextmenu = e => { e.preventDefault(); if (this.spinning) return; delete this.wheelBets[k]; this.refresh(); };
        grid.appendChild(spot);
      }
      body.appendChild(grid);
      const bar = el('div', 'cz-bar');
      bar.appendChild(this.chipRow([1, 5, 10, 25, 50], this.wheelChip, v => { this.wheelChip = v; this.refresh(); }));
      const clr = el('button', 'small', 'Clear'); clr.onclick = () => { if (!this.spinning) { this.wheelBets = {}; this.refresh(); } }; bar.appendChild(clr);
      bar.appendChild(el('div', 'cz-total', `<span>on the table</span><b>${formatMoney(total())}</b>`));
      const spin = el('button', 'cz-go', this.spinning ? '...' : 'SPIN'); spin.disabled = !total() || this.spinning;
      spin.onclick = () => {
        if (this.spinning || this.wheelAsk) return; this.wheelAsk = true; this.cz('spinWheel', [this.wheelBets], r => { this.wheelAsk = false; if (!r.ok) { this.czRefused(r); return; } g.save();   // saved at once: reloading can't take a spin back
        this.spinning = true; this.wheelResult = null; this.wheelHi = null; clearInterval(this.wheelFlash); g.sound.play('move'); this.moneyHeld = (this.moneyHeld || 0) + r.won; this.refresh();   // Build 163: the winnings stay hidden till it stops
        const from = this.wheelTurn ?? 0, base = -(r.seg + 0.3 + Math.random() * 0.4) / n * 2 * Math.PI, two = 2 * Math.PI;
        const to = base - two * (Math.ceil((base - from) / two) + 4), dur = 3800, t0 = performance.now();
        const step = now => {
          const f = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - f, 3); this.wheelTurn = from + (to - from) * e; paint();
          { const seg = Math.floor(-this.wheelTurn / (2 * Math.PI) * n); if (seg !== this.wheelSeg) { this.wheelSeg = seg; g.sound.play('tick'); } }   // Build 156: a tick for every peg past the pointer
          if (f < 1) { requestAnimationFrame(step); return; }
          this.wheelTurn = ((to % two) + two) % two; this.spinning = false; this.wheelHi = r.seg; this.wheelResult = r;
          this.cz('wheelLog', [r.kind], () => {});
          const settle = () => { this.moneyHeld = Math.max(0, (this.moneyHeld || 0) - r.won); this.resultSound(r.staked, r.won); if (r.won) g.addFloat(`+${formatMoney(r.won)}`, s.player.x, s.player.y - 1.6, '#f6c453'); this.updateHud(); this.refresh(); };
          if (r.jackpot) {   // the jackpot: the multipliers tick over, slowing, then stop on the one it is
            const J = C.jackpot; this.jackpotRolling = true; let tick = 0; const roll = () => { tick++; this.jackpotShow = tick < 14 ? J[tick % J.length] : r.jackpot; g.sound.play('tick'); this.refresh(); if (tick < 14) setTimeout(roll, 70 + tick * 22); else { this.jackpotRolling = false; settle(); } }; roll();
          } else settle();
          let blinks = 0; this.wheelGlow = true; this.wheelFlash = setInterval(() => { blinks++; this.wheelGlow = blinks >= 9 ? true : blinks % 2 === 0; paint(); if (blinks >= 9) clearInterval(this.wheelFlash); }, 220);   // the segment it stopped on flashes, then stays lit
          if (!r.jackpot) this.refresh();
        };
        requestAnimationFrame(step); });
      };
      bar.appendChild(spin); body.appendChild(bar);
      requestAnimationFrame(paint);
    }, 'wheel');
  }
  // The basket: stake, draw, cash out. The cards big on the felt; the basket's worth, the risk of the next card and the pests
  // you've seen plain to read; the result in a banner.
  openBasket() {
    const s = this.state, g = this.game, C = CONFIG.casino.basket, B = CZ.BASKET_CARDS;
    this.basketChip = this.basketChip || 5;
    const cardIcon = (k, size = 40) => { const c = document.createElement('canvas'); c.width = size; c.height = size; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      const sp = B[k].pest ? null : seedSpecies(s, k === 'golden' ? 'carrot' : k), im = B[k].pest ? pestIcon(k) : produceSprite(sp);
      if (im) x.drawImage(im, 0, 0, size, size); if (k === 'golden') { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,215,60,0.55)'; x.fillRect(0, 0, size, size); } return c; };
    this.show('The basket', body => {
      this.casinoHead(body, [`House cut ${Math.round(C.edge * 100)}% on cashing out`, `$${C.min}–$${C.max}`, '24 cards: 18 crops, 6 pests'], ['Stake, then draw cards one at a time. Each crop adds to the basket: it pays your stake × its worth. The one golden carrot multiplies the whole basket: ×3 most often, ×5 one time in four, ×10 one time in ten.', 'Two each of slugs, aphids and crows. The first of a kind you shoo off. A second of the same kind spoils the basket: the stake is lost.', 'Cash out whenever you like. The bar shows the chance the next card spoils it.']);
      const legend = el('div', 'bk-legend'); for (const [k, c] of Object.entries(B)) { const m = el('div', 'bk-mini' + (c.pest ? ' pest' : '')); m.appendChild(cardIcon(k, 20)); m.appendChild(el('span', '', `${c.pest ? 'pest' : c.mult ? `<b>×3 / ×5 / ×10 basket</b>` : '+' + c.v.toFixed(2)} <i>×${c.n}</i>`)); legend.appendChild(m); } body.appendChild(legend);
      const game = CZ.basketGame(s), live = game && !game.over, felt = el('div', 'cz-felt bk-felt');
      if (game) {
        const top = el('div', 'bk-top'), o = live ? CZ.basketOdds(s) : null;
        top.appendChild(el('div', 'bk-worth', `<span>basket</span><b>×${game.worth.toFixed(2)}</b><em>${live ? `cash out ${formatMoney(o.cashNow)}` : ''}</em>`));
        const pests = el('div', 'bk-pests'); for (const k of ['slug', 'aphid', 'crow']) { const p = el('div', 'bk-pest' + (game.seen[k] ? ' seen' : '') + (game.spoiled === k ? ' spoilt' : '')); p.appendChild(cardIcon(k, 24)); p.appendChild(el('span', '', game.spoiled === k ? 'SPOILT' : game.seen[k] ? 'one more spoils' : 'none yet')); pests.appendChild(p); } top.appendChild(pests);
        felt.appendChild(top);
        if (live) { const risk = Math.round(o.spoil * 100), meter = el('div', 'bk-risk'); meter.innerHTML = `<div class="bk-risk-bar"><i style="width:${Math.max(2, risk)}%;background:${risk >= 25 ? '#c8553d' : risk >= 12 ? '#e6c23a' : '#5fa14a'}"></i></div><span>Next card spoils it: <b>${risk}%</b> · ${o.left} cards left</span>`; felt.appendChild(meter); }
        const row = el('div', 'bk-cards'); game.drawn.forEach((k, i) => { const last = i === game.drawn.length - 1, card = el('div', 'bk-card' + (B[k].pest ? ' pest' : '') + (k === 'golden' ? ' gold' : '') + (game.spoiled && last ? ' spoilt' : '') + (last && this.basketFresh ? ' fresh' : '')); card.appendChild(cardIcon(k, 40)); card.appendChild(el('span', '', B[k].pest ? (game.spoiled && last ? 'SPOILT' : 'shoo!') : B[k].mult ? `×${CZ.goldMult(game)}!` : '+' + B[k].v.toFixed(2))); row.appendChild(card); });
        if (live) { const back = el('div', 'bk-card back'); back.appendChild(el('span', '', `${game.deck.length}`)); row.appendChild(back); }
        felt.appendChild(row); this.basketFresh = false;
        if (live) {
          const act = el('div', 'cz-bar');
          const dr = el('button', 'cz-go', 'DRAW'); dr.onclick = () => this.cz('basketDraw', [], r => { if (!r.ok) { this.toastRes(r); return; } g.save(); this.basketFresh = true; const B0 = CZ.BASKET_CARDS[r.card];
            g.sound.play(r.spoiled ? 'rottenEgg' : B0?.pest ? 'pest' : r.card === 'golden' ? 'golden' : 'card');   // Build 156
            if (r.spoiled) setTimeout(() => g.sound.play('lose'), 450); else if (r.won != null) { setTimeout(() => this.resultSound(CZ.basketGame(s).stake, r.won), 300); g.addFloat(`+${formatMoney(r.won)}`, s.player.x, s.player.y - 1.6, '#f6c453'); }
            this.updateHud(); this.refresh(); });
          const co = el('button', 'cz-go gold', `CASH OUT ${formatMoney(o.cashNow)}`); co.disabled = !game.drawn.length; co.onclick = () => this.cz('basketCash', [], r => { if (!r.ok) { this.toastRes(r); return; } g.save(); this.resultSound(game.stake, r.won); if (r.won > 0) g.addFloat(`+${formatMoney(r.won)}`, s.player.x, s.player.y - 1.6, '#f6c453'); this.updateHud(); this.refresh(); });
          act.appendChild(dr); act.appendChild(co); felt.appendChild(act);
        } else { felt.appendChild(this.resultBanner(game.stake, game.spoiled ? 0 : game.won, game.spoiled ? `a second ${B[game.spoiled].name.toLowerCase()}` : `cashed out at ×${game.worth.toFixed(2)}`));
          const nx = CZ.basketNext(s); if (nx) {   // Build 185: what was coming, up to the card that would have spoiled it
            const n = nx.cards.length, more = nx.best > game.worth;
            felt.appendChild(el('div', 'bk-next', `What was coming: ${nx.spoils ? `card ${n} would have spoiled it` : 'no spoiler before the deck ran out'}. ${more ? `Best you could have stopped at: <b>×${nx.best.toFixed(2)}</b>, ${formatMoney(nx.bestPay)}.` : '<b>You stopped at the top.</b>'}`));
            const ahead = el('div', 'bk-cards ahead'); nx.cards.forEach(c => { const card = el('div', 'bk-card ghost' + (B[c.k].pest ? ' pest' : '') + (c.k === 'golden' ? ' gold' : '') + (c.spoils ? ' spoils' : '')); card.appendChild(cardIcon(c.k, 40)); card.appendChild(el('span', '', c.spoils ? 'SPOILS' : B[c.k].pest ? 'shoo!' : `×${c.worth.toFixed(2)}`)); ahead.appendChild(card); }); felt.appendChild(ahead);
          } }
      } else felt.appendChild(el('div', 'cz-prompt', 'Pick a stake and deal yourself in.'));
      body.appendChild(felt);
      if (!live) {
        const bar = el('div', 'cz-bar'); bar.appendChild(this.chipRow([1, 5, 10, 25, 50, 100], this.basketChip, v => { this.basketChip = v; this.refresh(); }));
        const st = el('button', 'cz-go', `DEAL · ${formatMoney(this.basketChip)}`); st.onclick = () => this.cz('basketStart', [this.basketChip], r => { if (!r.ok) { this.czRefused(r); return; } g.save(); g.sound.play('deal'); this.updateHud(); this.refresh(); }); bar.appendChild(st); body.appendChild(bar);
      }
    }, 'basket');
  }
  // Build 549: Root war. The glass case of soil with the four crops' roots flooding it; each crop's row with its style,
  // its form, its share of the soil and two prices (most, least). Betting, then the playback (nothing to press), then
  // the result and the next game
  openRoots() {
    const s = this.state, g = this.game, C = CONFIG.casino.roots, W = C.w, H = C.h, N = W * H, CELL = 12;
    if (g.coop?.visiting) { const c0 = CZ.ensureCellar(s); if (!c0.roots) return this.cz('rootsPost', [], () => this.openRoots()); }   // a guest's game is posted by the host
    const current = () => CZ.ensureCellar(s).roots || CZ.rootsPost(s);
    let G = current();
    this.rwBets = this.rwBets || {}; this.rwL = this.rwL || {}; this.rwChip = this.rwChip || 5;
    const tot = () => [...Object.values(this.rwBets), ...Object.values(this.rwL)].reduce((a, b) => a + b, 0);
    const SOIL = { stony: '#6e6a62', wet: '#3b2e3a', dry: '#8a6a3c' }, startFrame = () => { const f = new Array(N).fill(-1); for (let i = 0; i < 4; i++) f[CZ.rootStart(i, W)] = i; return f; };
    const DARK = ['#8a2e14', '#9a7418', '#3a7aa6', '#7b3f98'], hsh = (a, b) => ((a * 7349 + b * 1973) ^ 0x5bd1) % 97;   /* Build 550: the roots drawn as mats */
    const drawCase = (cv, frame, age) => { const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#5a3a1e'; x.fillRect(0, 0, cv.width, cv.height);
      if (G.soil.kind !== 'loam') { x.fillStyle = SOIL[G.soil.kind]; x.fillRect(0, G.soil.from * CELL, cv.width, (G.soil.to - G.soil.from) * CELL); }
      for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const h = hsh(xx, y), px = xx * CELL, py = y * CELL, inBand = G.soil.kind !== 'loam' && y >= G.soil.from && y < G.soil.to;   /* the soil's grain, and the band's */
        if (!inBand) { if (h < 14) { x.fillStyle = h < 5 ? '#6b4524' : '#4a2e15'; x.fillRect(px + h % CELL, py + (h * 3) % CELL, 2, 1); } }
        else if (G.soil.kind === 'stony') { if (h < 30) { x.fillStyle = '#8c887e'; x.fillRect(px + h % (CELL - 3), py + (h * 5) % (CELL - 2), 3, 2); x.fillStyle = '#4c4a44'; x.fillRect(px + h % (CELL - 3), py + (h * 5) % (CELL - 2) + 2, 3, 1); } }
        else if (G.soil.kind === 'wet') { if (h < 20) { x.fillStyle = '#5a6a8e'; x.fillRect(px + h % CELL, py + (h * 3) % CELL, 2, 2); } }
        else if (h < 24) { x.fillStyle = '#6a4a22'; x.fillRect(px + h % (CELL - 4), py + (h * 3) % CELL, 4, 1); } }
      for (const [inset, pal] of [[1, DARK], [2, CZ.ROOT_COLOURS]]) for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const c = y * W + xx, o = frame[c]; if (o < 0) continue; const px = xx * CELL, py = y * CELL; x.fillStyle = pal[o]; x.fillRect(px + inset, py + inset, CELL - 2 * inset, CELL - 2 * inset);   /* a dark pass, then the colour: one mat per crop with a dark edge, joined where it holds both cells */
        if (xx + 1 < W && frame[c + 1] === o) x.fillRect(px + CELL - inset, py + inset, 2 * inset, CELL - 2 * inset); if (y + 1 < H && frame[c + W] === o) x.fillRect(px + inset, py + CELL - inset, CELL - 2 * inset, 2 * inset); }
      x.fillStyle = 'rgba(255,255,255,0.22)'; for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const c = y * W + xx; if (frame[c] < 0) continue; const h = hsh(xx + 3, y + 1) % 4; x.fillRect(xx * CELL + CELL / 2 - 1 + (h === 1 ? 2 : h === 2 ? -2 : 0), y * CELL + CELL / 2 - 1 + (h === 3 ? 2 : 0), 2, 2); }   /* a pale vein in each cell */
      if (age) for (let c = 0; c < N; c++) if (age[c] > 0) { x.fillStyle = `rgba(255,246,214,${Math.min(0.85, 0.14 * age[c])})`; x.fillRect((c % W) * CELL + 1, Math.floor(c / W) * CELL + 1, CELL - 2, CELL - 2); } };   /* just taken: a flash, brighter for a bite */
    const frameNow = () => this.rwPlaying ? this.rwFrame : G.over ? (this.rwLast && this.rwLast.seed === G.seed ? this.rwLast.frame : (this.rwLast = { seed: G.seed, frame: CZ.rootsFrames(G).at(-1) }).frame) : startFrame();
    const countsOf = frame => { const c = [0, 0, 0, 0]; for (const o of frame) if (o >= 0) c[o]++; return c; };
    this.show('Root war', body => {
      G = current(); const frame = frameNow(), counts = this.rwPlaying ? countsOf(frame) : G.over ? G.counts : [1, 1, 1, 1];
      this.casinoHead(body, [`Bookie keeps ${Math.round(C.margin * 100)}% · $${C.min}–$${C.max} a game`, `Soil: ${CZ.soilWord(G.soil)}`], ['Four crops are planted along the top of the case. Every moment each root takes empty soil beside it, and now and then bites into a neighbour\'s. When the soil is full, the game is over.', 'Bet on who holds the MOST soil at the end, or the LEAST: a winning bet pays its stake × its price. 5.0× means the bookie thinks it comes in one game in five.', 'Each crop has its style, written by its name: how fast it spreads, how hard it bites, how well it holds what it has, and whether it runs deep or wide.', 'The bookie prices the styles alone. Two things he ignores: the soil of the day and form.', 'The soil: a stony band is slow going, a wet band lets roots bite deep in it, a dry band makes them cling. Where the band lies matters: deep roots meet it, shallow ones may not.', 'Form runs in streaks. Each crop\'s last five finishes are by its name (1 = held the most, newest first).']);
      const felt = el('div', 'cz-felt roots-felt');
      const tops = el('div', 'roots-tops'); tops.style.width = `${W * CELL}px`; G.runners.forEach((q, i) => { const cv = document.createElement('canvas'); cv.width = 32; cv.height = 32; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; const im = cropSprite(seedSpecies(s, q.key), 3); if (im) x.drawImage(im, 0, 0, 32, 32); cv.style.left = `${(CZ.rootStart(i, W) + 0.5) * CELL - 16}px`; tops.appendChild(cv); }); felt.appendChild(tops);
      const cv = document.createElement('canvas'); cv.width = W * CELL; cv.height = H * CELL; cv.className = 'roots-case'; drawCase(cv, frame); felt.appendChild(cv); this.rwCanvas = cv;
      G.runners.forEach((q, i) => {
        const row = el('div', `roots-row${G.over && !this.rwPlaying && G.most === i ? ' most' : ''}`), sw = el('span', 'roots-sw'); sw.style.background = CZ.ROOT_COLOURS[i]; row.appendChild(sw);
        const fm = CZ.rootsForm(s, q.key, 5); row.appendChild(el('div', 'rc-name', `<b>${esc(q.name)}</b><span class="race-form">${fm.length ? fm.map(p => `<i class="p${p}">${p}</i>`).join('') : '<em>no form yet</em>'}</span><span>${esc(q.word)}</span>`));
        const share = el('div', 'roots-share'); const bar = el('i'); bar.style.background = CZ.ROOT_COLOURS[i]; bar.style.width = `${(counts[i] / N * 100).toFixed(1)}%`; bar.dataset.i = i; share.appendChild(bar); share.appendChild(el('small', '', `${Math.round(counts[i] / N * 100)}%`)); row.appendChild(share);
        for (const side of ['most', 'least']) {
          const book = side === 'most' ? this.rwBets : this.rwL, laid = (G.over || this.rwPlaying ? (side === 'most' ? G.bets : G.lbets)?.[i] : book[i]) || 0, hit = G.over && !this.rwPlaying && G[side] === i && laid;
          const b = el('button', `race-odds roots-odds${laid ? ' on' : ''}${hit ? ' hit' : ''}`, `<b>${G.odds[side][i].toFixed(1)}×</b><small>${side}${laid ? ` · ${laid % 1 ? formatMoney(laid) : `$${laid}`}` : ''}</small>`); b.disabled = G.over || this.rwPlaying;   /* Build 550: two lines */
          b.onclick = () => { if (tot() + this.rwChip > C.max) { this.toast(`The bookie takes at most $${C.max} a game`); return; } book[i] = (book[i] || 0) + this.rwChip; g.sound.play('chip'); this.refresh(); };
          b.oncontextmenu = e => { e.preventDefault(); if (!G.over && !this.rwPlaying) { delete book[i]; this.refresh(); } };
          row.appendChild(b);
        }
        felt.appendChild(row);
      });
      if (this.rwPlaying) felt.appendChild(el('div', 'cz-prompt racing', 'THE ROOTS ARE DOWN'));
      else if (G.over) felt.appendChild(this.resultBanner(G.staked, G.won, `${G.runners[G.most].name} held the most, ${Math.round(G.counts[G.most] / N * 100)}%; ${G.runners[G.least].name} the least, ${Math.round(G.counts[G.least] / N * 100)}%`));
      body.appendChild(felt);
      const bar = el('div', 'cz-bar');
      if (this.rwPlaying) bar.appendChild(el('div', 'cz-total', '<span>Growing... no bets now</span>'));
      else if (G.over) { const nx = el('button', 'cz-go', 'NEXT GAME'); nx.onclick = () => this.cz('rootsNext', [], () => { this.rwBets = {}; this.rwL = {}; g.save(); this.refresh(); }); bar.appendChild(nx); }
      else {
        bar.appendChild(this.chipRow([1, 5, 10, 25, 50], this.rwChip, v => { this.rwChip = v; this.refresh(); })); bar.appendChild(el('div', 'pc-note', 'A chip is the size of your next bet: lay it by clicking MOST or LEAST under a crop, as often as you like. Right-click takes a bet off.'));   /* Build 640: Cillian: clicked the chip three times and saw $0 */
        bar.appendChild(el('div', 'cz-total', `<span>on the game</span><b>${formatMoney(tot())}</b>`));
        const clr = el('button', 'small', 'Clear'); clr.disabled = !tot(); clr.onclick = () => { this.rwBets = {}; this.rwL = {}; this.refresh(); }; bar.appendChild(clr);
        const go = el('button', 'cz-go', 'PLANT'); go.disabled = !tot();
        go.onclick = () => {
          if (this.rwPlaying || this.rwAsk) return; this.rwAsk = true; this.cz('rootsStart', [this.rwBets, this.rwL], r => { this.rwAsk = false; if (!r.ok) { this.czRefused(r); return; } g.save(); this.rwBets = {}; this.rwL = {}; this.moneyHeld = (this.moneyHeld || 0) + r.won;
            const frames = CZ.rootsFrames(r.game), n = frames.length, dur = Math.min(16000, 6000 + n * 60), t0 = performance.now(), age = new Array(N).fill(0); let kAt = 0; this.rwPlaying = true; this.rwFrame = frames[0]; this.rwLast = { seed: r.game.seed, frame: frames[n - 1] }; g.sound.play('bell'); this.refresh();
            const step = now => {
              const f = Math.max(0, Math.min(1, (now - t0) / dur)), k = Math.min(n - 1, Math.floor(f * n)); this.rwFrame = frames[k];
              for (; kAt < k; kAt++) { const a = frames[kAt], b = frames[kAt + 1]; for (let c = 0; c < N; c++) age[c] = a[c] !== b[c] ? (a[c] >= 0 ? 6 : 4) : Math.max(0, age[c] - 1); }   /* Build 550: each tick, what changed hands flashes; a bite longer */
              if (this.rwCanvas?.isConnected) { drawCase(this.rwCanvas, this.rwFrame, age); const c = countsOf(this.rwFrame); this.qa('.roots-share i').forEach(el2 => { const i = +el2.dataset.i; el2.style.width = `${(c[i] / N * 100).toFixed(1)}%`; el2.nextSibling.textContent = `${Math.round(c[i] / N * 100)}%`; }); }
              if (f < 1) { requestAnimationFrame(step); return; }
              this.rwPlaying = false; this.moneyHeld = Math.max(0, (this.moneyHeld || 0) - r.won); g.sound.play('cheer'); setTimeout(() => this.resultSound(r.staked, r.won), 500); if (r.won) g.addFloat(`+${formatMoney(r.won)}`, s.player.x, s.player.y - 1.6, '#f6c453');
              this.updateHud(); this.refresh();
            };
            requestAnimationFrame(step); });
        };
        bar.appendChild(go);
      }
      body.appendChild(bar);
    }, 'roots');
  }
  // Build 149: Rotten Egg. The regulars across the table (cards face down, crates sold), the crop called this round, the
  // crate with the last play on it, the egg box in the middle; your cards to pick from (up to three) and lay as the crop,
  // or ROTTEN! on the last play. The regulars take their turns by themselves while the panel is open.
  // (Build 159) money rounded to the penny
  // a call's sounds: the sting, then the egg (a good one, or the rotten one), then how the game came out for you
  eggCallSounds(r) {
    const g = this.game, s = this.state, game = CZ.eggGame(s);
    // Build 162: from where you sit: you caught a liar, or they wrongly called you: good; you were caught, or called wrong: bad;
    // between the regulars: just the sting. Then the egg: your own (relief, or the rotten one), or theirs (a crack)
    const v = r.reveal, good = (v.caller === 0 && v.liar) || (v.by === 0 && !v.liar), bad = v.loser === 0;
    g.sound.play(good ? 'caught' : bad ? 'oops' : 'rotten');
    setTimeout(() => g.sound.play(game.crack?.rotten ? 'rottenEgg' : v.loser === 0 ? 'phew' : 'crack'), 550);
    if (r.over) setTimeout(() => { this.resultSound(game.stake, game.won); if (game.won) g.addFloat(`+${formatMoney(game.won)}`, s.player.x, s.player.y - 1.6, '#f6c453'); this.updateHud(); }, 1200);
  }
  openEgg() {
    const s = this.state, g = this.game, C = CONFIG.casino.egg;
    const card = (c, up = true, cls = '') => { const d = el('div', `eg-card ${cls}${up ? '' : ' down'}${up && c === 'golden' ? ' gold' : ''}`); if (up) { const cv = document.createElement('canvas'); cv.width = 24; cv.height = 24; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; const im = produceSprite(seedSpecies(s, c === 'golden' ? 'carrot' : c)); if (im) x.drawImage(im, 0, 0, 24, 24); if (c === 'golden') { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,215,60,0.6)'; x.fillRect(0, 0, 24, 24); } d.appendChild(cv); d.appendChild(el('span', '', c === 'golden' ? 'golden' : CZ.cropWord(c, 1))); } return d; };
    const egg = kind => { const c = document.createElement('canvas'); c.width = 30; c.height = 36; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(eggIcon(kind), 0, 0, 30, 36); return c; };
    const portrait = v => { const c = document.createElement('canvas'); c.width = 32; c.height = 32; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(villagerSprite(v, 'down', 0), 0, 0, 16, 16, 0, 0, 32, 32); return c; };
    this.eggChip = this.eggChip || 10; this.eggSel = this.eggSel || [];
    this.show('Rotten Egg', body => {
      clearTimeout(this.eggTimer); this.eggTimer = null;
      this.casinoHead(body, [`House fee ${Math.round(C.fee * 100)}%`, `$${C.min}–$${C.max} a seat`, 'Pot shared by crates sold', '1 rotten egg in 6'], ['Each round the whole deck of 20 is shuffled and dealt, five to each of the four players: 6 pumpkins, 6 carrots, 6 corn, and 2 golden that count as any crop. Then a crop is called: there are 8 cards on the table that can honestly be it (its 6 and the 2 golden).', 'On your turn lay one to three cards face down, saying they are all that crop. Or call ROTTEN! on the last play.', 'A play nobody calls is sold: a point a card. Catch a liar and they crack an egg, and you take that play\'s points. Call an honest play and you crack an egg.', 'One egg in the box is rotten. Whoever cracks it ends the game and gets nothing.', `The pot (all four stakes, less the house\'s ${Math.round(C.fee * 100)}%) is then shared by the other three by the crates they sold. Surviving isn\'t enough: sell more crates and you get more; sell fewer than the others and you can get back less than you staked.`, 'Calling: count. The line under the crate adds up what has been claimed as the crop this round against the 8 there can be. You know your own: if the others have claimed more than are left, someone is lying, and the more someone has claimed, the likelier it\'s them.', 'Bluffing: small and early. One fake card hidden among real ones, while the box is still full and the claims are low, is rarely called. Three fakes when the count is already high gets you caught.', 'You play the regulars, not the house. Each has their own way of playing: watch and learn it.']);
      { // Build 157: the deck, plain: what's in it and how it's dealt
        const deck = el('div', 'bk-legend eg-deck'); deck.appendChild(el('span', 'eg-deck-head', '20 cards, 5 each:'));
        for (const [c, n, label] of [['pumpkin', 6, 'pumpkins'], ['carrot', 6, 'carrots'], ['corn', 6, 'corn'], ['golden', 2, 'golden, any crop']]) {
          const m = el('div', 'bk-mini' + (c === 'golden' ? ' gold' : '')), cv = document.createElement('canvas'); cv.width = 20; cv.height = 20; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
          const im = produceSprite(seedSpecies(s, c === 'golden' ? 'carrot' : c)); if (im) x.drawImage(im, 0, 0, 20, 20); if (c === 'golden') { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,215,60,0.6)'; x.fillRect(0, 0, 20, 20); }
          m.appendChild(cv); m.appendChild(el('span', '', `<b>${n}</b> ${label}`)); deck.appendChild(m); }
        body.appendChild(deck); }
      const g0 = CZ.eggGame(s), done = g0 && g0.phase === 'over' && g0.seen, game = done ? null : g0, felt = el('div', 'cz-felt egg-felt');   // Build 158: a finished game shows its result, then the table goes back to its start
      if (!game) { felt.appendChild(el('div', 'cz-prompt', 'Hettie pulls out a chair. "Mind the eggs."')); if (done) felt.appendChild(el('div', 'eg-last', `Last game: ${g0.rotten === 0 ? `you cracked the rotten egg and lost your ${formatMoney(g0.stake)}` : `${g0.players[g0.rotten].name} cracked the rotten egg; you sold ${g0.players[0].sold} crates and got ${formatMoney(g0.won)} of the pot for your ${formatMoney(g0.stake)}`}`)); }
      else {
        const rev = game.reveal, seats = el('div', 'liar-seats');
        game.players.forEach((p, i) => { if (!i) return; const B = CZ.EGG_BOTS[i - 1], seat = el('div', 'liar-seat' + (game.turn === i && game.phase === 'play' ? ' turn' : '') + (game.rotten === i ? ' lost' : ''));
          const head = el('div', 'liar-who'); head.appendChild(portrait(B.v)); head.appendChild(el('span', '', `<b>${B.name}</b>${p.hand.length} card${p.hand.length === 1 ? '' : 's'} · <em class="eg-sold">${p.sold} sold</em>`)); seat.appendChild(head);
          if (p.said) seat.appendChild(el('div', 'eg-said' + (p.said === 'ROTTEN!' ? ' call' : '') + (game.event?.by === i ? ' fresh' : ''), esc(p.said)));   // Build 156: what they said this round
          const row = el('div', 'eg-hand small'); for (let k = 0; k < p.hand.length; k++) row.appendChild(card(null, false)); seat.appendChild(row); seats.appendChild(seat); });
        felt.appendChild(seats);
        const mid = el('div', 'eg-mid');
        mid.appendChild(el('div', 'eg-called', `<span>Round ${game.round} · the crop is</span><b>${CZ.cropWord(game.crop).toUpperCase()}!</b>`));
        if (game.event) mid.appendChild(el('div', 'eg-event' + (game.event.kind === 'call' ? ' call' : ''), esc(game.event.text)));   // Build 156: what just happened, plain
        const crate = el('div', 'eg-crate');
        if (rev) { crate.appendChild(el('div', 'eg-crate-who', `${esc(game.players[rev.by].name)}'s cards`)); const row = el('div', 'eg-hand'); rev.cards.forEach(c => row.appendChild(card(c, true, (c === game.crop || c === 'golden') ? 'ok' : 'liar'))); crate.appendChild(row); crate.appendChild(el('div', 'liar-reveal ' + (rev.liar ? 'lie' : 'held'), rev.liar ? `Caught! ${esc(game.players[rev.by].name)} ${rev.by ? 'cracks' : 'crack'} an egg` : `All good. ${esc(game.players[rev.caller].name)} ${rev.caller ? 'cracks' : 'crack'} an egg`)); }
        else if (game.last) { crate.appendChild(el('div', 'eg-crate-who', `${esc(game.players[game.last.by].name)}: "${game.last.cards.length} ${CZ.cropWord(game.crop, game.last.cards.length)}"`)); const row = el('div', 'eg-hand'); game.last.cards.forEach(() => row.appendChild(card(null, false))); crate.appendChild(row); }
        else crate.appendChild(el('div', 'eg-crate-who', 'The crate is empty'));
        mid.appendChild(crate);
        const box = el('div', 'eg-box');   // cracked good ones first, then the rotten one if it's out, then the whole ones
        for (let k = 0; k < 6; k++) box.appendChild(egg(k < 6 - game.eggs ? 'good' : game.phase === 'over' && k === 6 - game.eggs ? 'rotten' : 'whole'));
        mid.appendChild(box); mid.appendChild(el('div', 'liar-count', game.phase === 'over' ? 'The rotten egg is out.' : `${game.eggs} eggs left · the next one cracked is rotten 1 time in ${game.eggs}`));
        // Build 182: no counting helper: keeping count is the player's own job (the user found it unfair)
        const log = el('div', 'liar-log'); for (const l of game.log.slice(-3)) log.appendChild(el('div', '', esc(l))); mid.appendChild(log);
        felt.appendChild(mid);
        const me = game.players[0], mine = el('div', 'liar-mine' + (game.turn === 0 && game.phase === 'play' ? ' turn' : '') + (game.rotten === 0 ? ' lost' : ''));
        mine.appendChild(el('div', 'liar-who', `<span><b>You</b>${me.hand.length} card${me.hand.length === 1 ? '' : 's'} · <em class="eg-sold">${me.sold} sold</em></span>`));
        if (me.said) mine.appendChild(el('div', 'eg-said mine' + (me.said === 'ROTTEN!' ? ' call' : ''), esc(me.said)));
        const hand = el('div', 'eg-hand mine'); me.hand.forEach((c, k) => { const d = card(c, true, this.eggSel.includes(k) ? 'sel' : ''); if (game.phase === 'play' && game.turn === 0) d.onclick = () => { const at = this.eggSel.indexOf(k); if (at >= 0) this.eggSel.splice(at, 1); else if (this.eggSel.length < 3) this.eggSel.push(k); this.refresh(); }; hand.appendChild(d); }); mine.appendChild(hand); felt.appendChild(mine);
        if (game.phase === 'over') {   // the result first, where it can't be missed
          felt.prepend(el('div', 'eg-shares', game.players.map((p, k) => `<span${p === me ? ' class="me"' : ''}>${esc(p.name)}: ${k === game.rotten ? 'cracked the rotten egg: nothing' : `${p.sold} sold → ${formatMoney(p.paid)}`}</span>`).join('')));
          { const sold = game.players.reduce((t, p, k) => t + (k === game.rotten ? 0 : p.sold), 0);
            felt.prepend(this.resultBanner(game.stake, game.won, game.rotten === 0 ? 'you cracked the rotten egg' : `${game.players[game.rotten].name} cracked the rotten egg · you sold ${me.sold} of the ${sold} crates the three of you sold, so you get ${sold ? Math.round(me.sold / sold * 100) : 33}% of the pot`)); } }
      }
      body.appendChild(felt);
      const bar = el('div', 'cz-bar');
      if (game && game.phase === 'over') {   // the result, a moment, then back to the start
        const back = () => { clearTimeout(this.eggTimer); this.eggTimer = null; this.cz('eggSeen', [], () => { g.save(); this.refresh(); }); };
        const ok = el('button', 'cz-go', 'BACK TO THE TABLE'); ok.onclick = back; bar.appendChild(ok);
        this.eggTimer = setTimeout(() => { if (this.openPanel?.key === 'egg') back(); else this.cz('eggSeen', [], () => {}); }, 6000);
      } else if (!game) {
        bar.appendChild(this.chipRow([5, 10, 25, 50, 100], this.eggChip, v => { this.eggChip = v; this.refresh(); }));
        bar.appendChild(el('div', 'cz-total', `<span>pot if all four sit · shared by crates sold</span><b>${formatMoney(this.eggChip * 4)}</b>`));
        const go = el('button', 'cz-go', `SIT DOWN · ${formatMoney(this.eggChip)}`); go.onclick = () => this.cz('eggStart', [this.eggChip], r => { if (!r.ok) { this.czRefused(r); return; } g.save(); g.sound.play('deal'); this.eggSel = []; this.updateHud(); this.refresh(); }); bar.appendChild(go);
      } else if (game.phase === 'reveal') {   // Build 156: the next round deals itself after a moment (or now)
        const next = () => { clearTimeout(this.eggTimer); this.eggTimer = null; if (CZ.eggGame(s)?.phase !== 'reveal') return; this.cz('eggNextRound', [], () => { g.save(); g.sound.play('deal'); this.eggSel = []; this.refresh(); }); };
        const nx = el('button', 'cz-go', 'NEXT ROUND'); nx.onclick = next; bar.appendChild(nx); bar.appendChild(el('div', 'cz-total', '<span>dealing in a moment...</span>'));
        this.eggTimer = setTimeout(() => { if (this.openPanel?.key === 'egg') next(); }, 4000); }
      else if (game.turn === 0) {
        const n = this.eggSel.length, lay = el('button', 'cz-go gold', n ? `LAY ${n} AS ${CZ.cropWord(game.crop, n).toUpperCase()}` : 'PICK 1–3 CARDS'); lay.disabled = !n;
        lay.onclick = () => this.cz('eggPlay', [this.eggSel], r => { if (!r.ok) { this.toastRes(r); return; } this.eggSel = []; g.save(); g.sound.play('card'); this.refresh(); }); bar.appendChild(lay);
        if (game.last) { const rb = el('button', 'cz-go', 'ROTTEN!'); rb.onclick = () => this.cz('eggCall', [], r => { if (!r.ok) { this.toastRes(r); return; } this.eggSel = []; g.save(); this.eggCallSounds(r); this.refresh(); }); bar.appendChild(rb); }
        bar.appendChild(el('div', 'cz-total', `<span>click cards to pick them</span>`));
      } else {
        bar.appendChild(el('div', 'cz-total', `<span>${esc(game.players[game.turn].name)} is thinking...</span>`));
        this.eggTimer = setTimeout(() => { this.eggTimer = null; if (this.openPanel?.key !== 'egg') return; this.cz('eggBotStep', [], r => { g.save(); if (r.reveal) this.eggCallSounds(r); else g.sound.play('card'); this.refresh(); }); }, 1300);
      }
      body.appendChild(bar);
    }, 'egg');
  }
  // Build 224: Crash, in the Auction's old corner (the Auction is gone). Pick a bet and, if you like, a multiplier to cash
  // out at by itself; BET (or Space) and after a short count the multiplier climbs, the balloon with it. CASH OUT (or
  // Space) before it crashes and you're paid at the multiplier you stopped at. The regulars bet beside you; their cash-outs
  // show on the right as they happen. The round is settled as it goes, so the money moves when you cash out.
  openClock() { return this.openCrash(); }
  openCrash() {
    const s = this.state, g = this.game, C = CZ.CRASH, SC = 2, W = 300, H = 170;
    this.crBet = this.crBet || 50; this.crAuto = this.crAuto ?? 0; this.crStats = this.crStats || { n: 0, staked: 0, won: 0 };
    const multTxt = m => '×' + m.toFixed(2), col = m => m < 2 ? '#e0604a' : m < 10 ? '#5fd16a' : '#ffe27a';
    const live = () => { const R = this.crRun, gm = CZ.crashGame(s); return R && gm && gm.n === R.n ? { R, gm } : null; };
    const go = () => {
      if ((this.crRun && !this.crRun.over) || this.crAsk) return; this.crAsk = true;
      this.cz('crashStart', [this.crBet, this.crAuto], r => { this.crAsk = false; if (!r.ok) { this.czRefused(r); return; }
        this.crRun = { n: r.round.n, t0: performance.now() + 2200, over: false, botsOut: [] }; this.crStats.n++; this.crStats.staked += this.crBet;
        g.sound.play('chip'); g.save(); this.updateHud(); this.refresh(); });
    };
    const cash = () => { const L = live(); if (!L || L.gm.phase !== 'run' || L.R.asked) return; const m = Math.max(1, CZ.crashMult((performance.now() - L.R.t0) / 1000)); L.R.asked = true; this.cz('crashCash', [m], r => { L.R.asked = false; if (r.ok) paid(r); }); };   // Build 291: asked once, till the answer
    const paid = r => { this.crStats.won += r.got; g.save(); this.updateHud(); this.resultSound(this.crBet, r.got); if (r.got > this.crBet) g.addFloat(`+${formatMoney(r.got - this.crBet)}`, s.player.x, s.player.y - 1.6, '#f6c453'); this.refresh(); };
    const tick = now => {   // the round's clock: auto cash-out, the regulars, the crash
      const L = live(); if (!L || L.R.over) return; const t = (now - L.R.t0) / 1000; if (t < 0) return;
      const m = CZ.crashMult(t), gm = L.gm;
      if (gm.phase === 'run' && gm.auto && m >= gm.auto && gm.auto <= gm.point && !L.R.asked) { L.R.asked = true; this.cz('crashCash', [gm.auto], r => { L.R.asked = false; if (r.ok) paid(r); }); }
      gm.bots.forEach((b, i) => { if (!L.R.botsOut[i] && b.out <= gm.point && m >= b.out) { L.R.botsOut[i] = true; const e = this.q(`.cr-bot[data-i="${i}"] .st`); if (e) { e.textContent = `cashed ${multTxt(b.out)}`; e.className = 'st up'; } } });
      if (m >= gm.point) { L.R.over = true; L.R.endAt = now; if (gm.phase === 'run') { this.cz('crashEnd', [], () => { g.save(); this.refresh(); }); g.sound.play('lose'); } else g.sound.play('drop'); this.crShake = now; this.refresh(); }
    };
    const draw = (ctx, now) => {
      ctx.fillStyle = '#12161c'; ctx.fillRect(0, 0, W, H);
      const L = live(), R = L?.R, gm = L?.gm, t = R ? (now - R.t0) / 1000 : -1, running = R && !R.over && t >= 0;
      const mNow = !R ? 1 : R.over ? gm.point : t < 0 ? 1 : CZ.crashMult(t), tEnd = R && R.over ? CZ.crashTime(gm.point) : Math.max(0, t);
      const tMax = Math.max(8, tEnd * 1.15), mMax = Math.max(2, mNow * 1.25), X0 = 22, Y0 = H - 16, px = tt => X0 + (W - X0 - 10) * tt / tMax, py = mm => Y0 - (Y0 - 14) * (mm - 1) / (mMax - 1);
      ctx.fillStyle = '#1e2630'; for (const k of [1.5, 2, 3, 5, 10, 25, 50, 100, 250, 500]) { if (k >= mMax) break; const y = Math.round(py(k)); ctx.fillRect(X0, y, W - X0 - 8, 1); drawText(ctx, k + 'X', 2, y - 2, '#4a5664', 1, null); }
      ctx.fillStyle = '#3a4654'; ctx.fillRect(X0, Y0, W - X0 - 8, 1); ctx.fillRect(X0, 14, 1, Y0 - 14);
      if (R && t >= 0) {   // the curve, the balloon at its tip
        const crashed = R.over, lineCol = crashed ? '#e0604a' : gm.phase === 'done' && gm.out ? '#ffe27a' : '#5fd16a';
        ctx.fillStyle = lineCol; let lx = px(0), ly = py(1); for (let k = 1; k <= 60; k++) { const tt = tEnd * k / 60, x = px(tt), y = py(Math.exp(C.rate * tt)); const n = Math.max(1, Math.ceil(Math.hypot(x - lx, y - ly))); for (let j = 0; j < n; j++) ctx.fillRect(Math.round(lx + (x - lx) * j / n), Math.round(ly + (y - ly) * j / n), 2, 2); lx = x; ly = y; }
        if (gm.out) { const y = Math.round(py(gm.out)); ctx.fillStyle = '#ffe27a'; for (let x = X0; x < W - 10; x += 4) ctx.fillRect(x, y, 2, 1); }
        const bx = Math.round(lx), by = Math.round(ly) - 14;
        if (!crashed) { const bob = Math.round(Math.sin(now / 300)); ctx.fillStyle = '#c8402a'; for (let y = -7; y <= 7; y++) { const w = Math.round(Math.sqrt(49 - y * y)); ctx.fillRect(bx - w, by + y + bob, w * 2, 1); } ctx.fillStyle = '#f6c453'; for (const dx of [-4, 0, 4]) ctx.fillRect(bx + dx - 1, by - 6 + bob, 2, 13); ctx.fillStyle = '#ffb0a0'; ctx.fillRect(bx - 4, by - 4 + bob, 2, 2); ctx.fillStyle = '#6b4a2a'; ctx.fillRect(bx - 1, by + 7 + bob, 1, 4); ctx.fillRect(bx + 1, by + 7 + bob, 1, 4); ctx.fillRect(bx - 2, by + 11 + bob, 5, 3); }
        else { const a = Math.min(1, (now - R.endAt) / 400); ctx.fillStyle = `rgba(255,${Math.round(180 - 120 * a)},80,${1 - a * 0.6})`; for (let k = 0; k < 10; k++) { const an = k * Math.PI / 5, r0 = 3 + a * 12; ctx.fillRect(Math.round(bx + Math.cos(an) * r0) - 1, Math.round(by + Math.sin(an) * r0) - 1, 3, 3); } ctx.fillStyle = '#6b4a2a'; ctx.fillRect(bx - 2, Math.round(by + 11 + a * 20), 5, 3); }
      }
      // the big number
      const mc = m => m.toFixed(2) + 'X', big = !R ? 'PLACE A BET' : t < 0 ? `STARTS IN ${Math.max(0, -t).toFixed(1)}` : R.over ? `CRASHED ${mc(gm.point)}` : mc(mNow), bc = !R ? '#8a96a4' : t < 0 ? '#cfe6ee' : R.over ? '#e0604a' : '#f5f7fa', sc = R && t >= 0 ? 4 : 2;
      const shake = this.crShake && now - this.crShake < 300 ? Math.round(Math.sin(now / 20) * 2) : 0;
      drawText(ctx, big, Math.round(W / 2 - textWidth(big, sc) / 2) + shake, 40, bc, sc, '#000');
      if (gm?.out && R) { const tx = `YOU CASHED ${mc(gm.out)}  +${formatMoney(gm.got)}`; drawText(ctx, tx, Math.round(W / 2 - textWidth(tx, 1) / 2), 70, '#ffe27a', 1, null); }
    };
    this.show('Crash', body => {
      this.onClosePanel = () => { cancelAnimationFrame(this.crRaf); window.removeEventListener('keydown', this.crKey); const L = live(); if (L && L.gm.phase === 'run') { const t = (performance.now() - L.R.t0) / 1000, m = Math.max(1, CZ.crashMult(t)); this.cz(m < L.gm.point ? 'crashCash' : 'crashEnd', m < L.gm.point ? [m] : [], r => { if (r.got) { this.crStats.won += r.got; this.toast(`You walked away at ${multTxt(Math.max(1, m))}: ${formatMoney(r.got)}.`); } g.save(); this.updateHud(); }); } this.crRun = null; };
      this.casinoHead(body, [`$${C.min}–$${C.max.toLocaleString('en-US')} a round`, 'Pays back about 97%', 'Up to ×1,000'], ['Pick a bet and press BET (or Space). After a short count the multiplier starts at ×1.00 and climbs, faster and faster.', 'Press CASH OUT (or Space) whenever you like: you are paid your bet times the multiplier at that moment. If it crashes first, the bet is lost.', 'Where it crashes is drawn when the round starts, and nothing before tells you. Half of rounds get past about ×1.9, one in ten past ×10; three in a hundred crash at once.', 'Auto cash-out takes you out by itself at the multiplier you set, if the round gets that far. Close the panel mid-round and you are cashed out where it stands.', 'The regulars bet too, and cash out where they like; what they do has no bearing on where the round crashes.']);
      const L = live(), running = L && !L.R.over, R = L?.R;
      const wrap = el('div', 'cr-wrap'), left = el('div', 'cr-left'), cv = document.createElement('canvas'); cv.width = W * SC; cv.height = H * SC; cv.className = 'cr-graph'; left.appendChild(cv);
      const log = (CZ.ensureCellar(s).crashLog || []); left.appendChild(el('div', 'cr-log', log.length ? log.map(p => `<i style="background:${col(p)}">${multTxt(p)}</i>`).join('') : '<span class="muted">No rounds yet</span>'));
      wrap.appendChild(left);
      const side = el('div', 'pk-side');
      if (!running) {
        side.appendChild(el('div', 'pc-sec', 'Bet')); side.appendChild(this.chipRow(C.bets, this.crBet, v => { this.crBet = v; g.sound.play('chip'); this.refresh(); }));
        const au = el('div', 'pl-opt'); au.appendChild(el('span', '', 'Auto')); for (const a of C.autos) { const b = el('button', a === this.crAuto ? 'primary small' : 'small', a ? `×${a}` : 'Off'); b.onclick = () => { this.crAuto = a; this.refresh(); }; au.appendChild(b); } side.appendChild(au);
        const b = el('button', 'cz-go pk-hold', `BET ${formatMoney(this.crBet)}`); b.onclick = go; side.appendChild(b);
      } else { const b = el('button', 'cz-go gold pk-hold cr-cash', 'CASH OUT'); b.onclick = cash; b.disabled = L.gm.phase !== 'run'; side.appendChild(b); side.appendChild(el('div', 'muted', L.gm.phase === 'run' ? `Bet ${formatMoney(L.gm.bet)}${L.gm.auto ? ` · auto at ×${L.gm.auto}` : ''}` : `Cashed at ${multTxt(L.gm.out)}: ${formatMoney(L.gm.got)}`)); }
      side.appendChild(el('div', 'muted', 'or press Space'));
      side.appendChild(el('div', 'pc-sec', 'The regulars'));
      const gm = L?.gm; const bl = el('div', 'cr-bots'); CZ.CLOCK_BOTS.forEach((B, i) => { const b = gm?.bots?.[i], out = R?.botsOut?.[i], st = !b ? 'waiting' : out ? `cashed ${multTxt(b.out)}` : R.over ? 'crashed' : running ? 'in' : '—';
        bl.appendChild(el('div', 'cr-bot', `<b>${B.name}</b><span>${b ? formatMoney(b.bet) : ''}</span><span class="st ${out ? 'up' : R?.over && b ? 'down' : 'muted'}">${st}</span>`)); bl.lastChild.dataset.i = i; }); side.appendChild(bl);
      const S0 = this.crStats, net = S0.won - S0.staked; side.appendChild(el('div', 'pc-sec', 'This sitting')); side.appendChild(el('div', 'pl-stats', `<span>Rounds <b>${S0.n}</b></span><span>Bet <b>${formatMoney(S0.staked)}</b></span><span>Back <b>${formatMoney(S0.won)}</b></span><span>Net <b class="${net >= 0 ? 'up' : 'down'}">${net >= 0 ? '+' : '-'}${formatMoney(Math.abs(net))}</b></span>`));
      wrap.appendChild(side); body.appendChild(wrap);
      const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.setTransform(SC, 0, 0, SC, 0, 0);
      cancelAnimationFrame(this.crRaf);
      const loop = now => { if (this.openPanel?.key !== 'crash') return; tick(now); draw(ctx, now); this.crRaf = requestAnimationFrame(loop); };
      this.crRaf = requestAnimationFrame(loop);
      window.removeEventListener('keydown', this.crKey);
      this.crKey = e => { if (e.key === ' ' && this.openPanel?.key === 'crash') { e.preventDefault(); e.stopPropagation(); if (e.repeat) return; const L2 = live(); if (L2 && !L2.R.over) cash(); else go(); } };
      window.addEventListener('keydown', this.crKey);
    }, 'crash');
  }
  // Build 213: blackjack. The dealer's cards above (one face down while you play), yours below; chips and DEAL between
  // hands, HIT / STAND / DOUBLE / SPLIT during one. When you're done the dealer's cards turn and draw one by one; the
  // money shows once they have.
  openBlackjack(table) {
    const s = this.state, g = this.game, T = CZ.BJ_TABLES[table];
    this.bjBet = this.bjBet || 0; this.bjChip = this.bjChip && this.bjChip >= T.min ? this.bjChip : T.min;
    const chips = [100, 250, 500, 1000, 2500].filter(v => v <= T.max);
    const card = (c, back = false, fresh = 0) => { const cv = document.createElement('canvas'); cv.width = 44; cv.height = 60; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(bjCardSprite(c, back), 0, 0, 44, 60); const w = el('div', 'bj-card' + (fresh ? ' fresh' : '')); if (fresh) w.style.animationDelay = `${(fresh - 1) * 0.18}s`; w.appendChild(cv); return w; };
    const OUT = { blackjack: 'BLACKJACK', win: 'WIN', push: 'PUSH', lose: 'LOSE', bust: 'BUST' };
    const after = r => {   // an action done: if the hand is over, the dealer's cards turn one by one, then the money
      g.save(); this.updateHud();
      const gm = CZ.bjGame(s);
      if (gm.phase === 'over') {
        this.moneyHeld = (this.moneyHeld || 0) + gm.won; this.bjShown = 1; this.bjBusy = true;
        const step = () => { this.bjShown++; g.sound.play('card'); this.refresh();
          if (this.bjShown < gm.dealer.length) this.bjTimer = setTimeout(step, 650);
          else this.bjTimer = setTimeout(() => { this.bjBusy = false; this.moneyHeld = Math.max(0, (this.moneyHeld || 0) - gm.won); this.resultSound(gm.staked, gm.won); if (gm.won > gm.staked) g.addFloat(`+${formatMoney(gm.won - gm.staked)}`, s.player.x, s.player.y - 1.6, '#f6c453'); this.updateHud(); this.refresh(); }, 450); };
        this.bjTimer = setTimeout(step, 500);
      } else g.sound.play('card');
      this.refresh();
    };
    this.show(T.name, body => {
      this.onClosePanel = () => { clearTimeout(this.bjTimer); if (this.bjBusy) { this.bjBusy = false; const gm = CZ.bjGame(s); this.moneyHeld = Math.max(0, (this.moneyHeld || 0) - (gm?.won || 0)); this.updateHud(); } };
      const gm = CZ.bjGame(s), live = gm && gm.table === table ? gm : null, playing = live?.phase === 'play', over = live?.phase === 'over';
      this.casinoHead(body, [`$${T.min}–$${T.max.toLocaleString('en-US')} a hand`, 'Blackjack pays 3 to 2', 'Dealer stands on 17', 'Double on any two · split a pair once'],
        ['Get closer to 21 than the dealer without going over. Number cards count as marked, picture cards 10, an ace 1 or 11.', 'HIT takes a card; STAND keeps what you have. DOUBLE doubles your bet for exactly one more card. A pair can be SPLIT into two hands, each with your bet.', 'The dealer draws to 16 and stands on any 17. Go over 21 and you lose straight away, whatever the dealer does.', 'An ace and a ten-card dealt to you is blackjack: it pays 3 to 2, unless the dealer has one too.', 'Played well (the right hit, stand and double for each total against the dealer\'s card) the house keeps about half a percent. Played on hunches, much more.', 'The suits are crops: carrots, tomatoes, pumpkins and corn.']);
      const felt = el('div', `cz-felt bj-felt${table === 1 ? ' high' : ''}`);
      // the dealer
      const dRow = el('div', 'bj-row'), shownN = playing ? 1 : over && this.bjBusy ? this.bjShown : live ? live.dealer.length : 0;
      dRow.appendChild(el('div', 'bj-lab', `Dealer${live && !playing && !(this.bjBusy && shownN < 2) ? ` · ${CZ.bjValue(live.dealer.slice(0, shownN)).total}` : live ? ` · ${CZ.bjValue([live.dealer[0]]).total} showing` : ''}`));
      // Build 221: only the cards dealt so far: the hole card face down while you play, then the dealer's draws come out one at a time
      const dCards = el('div', 'bj-cards'), dealt = !live ? 0 : playing ? 2 : this.bjBusy ? Math.max(2, shownN) : live.dealer.length;
      if (live) live.dealer.slice(0, dealt).forEach((c, i) => dCards.appendChild(card(c, i >= shownN, this.bjBusy && i >= 2 && i === shownN - 1 ? 1 : 0))); else dCards.appendChild(el('div', 'bj-empty', 'the dealer waits'));
      dRow.appendChild(dCards); felt.appendChild(dRow);
      // the result, or a line for what to do
      const settled = over && !this.bjBusy;
      if (settled) { const net = live.won - live.staked, big = live.hands.some(h => h.outcome === 'blackjack'); felt.appendChild(el('div', `cz-banner ${net > 0 ? 'win' : net < 0 ? (live.won > 0 ? 'part' : 'lose') : 'even'}${big ? ' big' : ''}`, `<b>${live.hands.map(h => OUT[h.outcome]).join(' · ')}${net ? ` ${net > 0 ? '+' : '-'}${formatMoney(Math.abs(net))}` : ''}</b><span>staked ${formatMoney(live.staked)} · paid ${formatMoney(live.won)}</span>`)); }
      else felt.appendChild(el('div', 'bj-msg', playing ? (live.hands.length > 1 ? `Hand ${live.cur + 1} of 2: hit or stand?` : 'Hit or stand?') : this.bjBusy ? 'The dealer plays...' : 'Place your bet with the chips below, then DEAL.'));
      // your hands
      const pRow = el('div', 'bj-hands');
      if (live) live.hands.forEach((h, i) => { const v = CZ.bjValue(h.cards), box = el('div', `bj-hand${playing && i === live.cur ? ' now' : ''}${settled ? ' ' + h.outcome : ''}`);
        box.appendChild(el('div', 'bj-lab', `${live.hands.length > 1 ? `Hand ${i + 1} · ` : 'You · '}${v.total}${v.soft && v.total < 21 ? ' soft' : ''}${v.total > 21 ? ' bust' : ''} · ${formatMoney(h.bet)}${h.doubled ? ' doubled' : ''}${settled ? ` · <b>${OUT[h.outcome]}</b>` : ''}`));
        const cs = el('div', 'bj-cards'); const seen = this.bjSeen?.[i] || 0; h.cards.forEach((c, k) => cs.appendChild(card(c, false, k >= seen ? k - seen + 1 : 0))); box.appendChild(cs); pRow.appendChild(box); });
      else pRow.appendChild(el('div', 'bj-empty', `your bet: ${formatMoney(this.bjBet)}`));
      felt.appendChild(pRow); body.appendChild(felt);
      this.bjSeen = live ? live.hands.map(h => h.cards.length) : [];
      const bar = el('div', 'cz-bar');
      if (playing) {
        const act = (label, fn, ok = true, cls = 'cz-go') => { const b = el('button', cls, label); b.disabled = !ok; b.onclick = () => { if (this.bjAsk) return; this.bjAsk = true; this.cz(fn, [], r => { this.bjAsk = false; if (!r.ok) { if (r.msg) this.czRefused(r); return; } after(r); }); }; bar.appendChild(b); };
        act('HIT', 'bjHit'); act('STAND', 'bjStand', true, 'cz-go gold'); act('DOUBLE', 'bjDouble', CZ.bjCanDouble(live), 'cz-go small-go'); act('SPLIT', 'bjSplit', CZ.bjCanSplit(live), 'cz-go small-go');
      } else if (!this.bjBusy) {
        bar.appendChild(this.chipRow(chips, this.bjChip, v => { this.bjChip = v; if (this.bjBet + v > T.max) { this.toast(`The table takes at most $${T.max.toLocaleString('en-US')} a hand`); return; } this.bjBet += v; g.sound.play('chip'); this.refresh(); }));
        bar.appendChild(el('div', 'cz-total', `<span>bet</span><b>${formatMoney(this.bjBet)}</b>`));
        const clr = el('button', 'small', 'Clear'); clr.disabled = !this.bjBet; clr.onclick = () => { this.bjBet = 0; this.refresh(); }; bar.appendChild(clr);
        const deal = el('button', 'cz-go', over ? 'DEAL AGAIN' : 'DEAL'); deal.disabled = this.bjBet < T.min;
        deal.onclick = () => { if (this.bjAsk) return; this.bjAsk = true; this.cz('bjDeal', [table, this.bjBet], r => { this.bjAsk = false; if (!r.ok) { this.czRefused(r); return; } this.bjSeen = []; g.sound.play('deal'); after(r); }); };
        bar.appendChild(deal);
      }
      body.appendChild(bar);
    }, 'bj');
  }
  // Build 214: a pachinko machine. The board on the left (drawn live: pins, the tulips, the start pocket under its reel
  // window, the gate at the bottom that opens in fever, and the balls falling along the paths the machine drew for
  // them); on the right your balls, the aim dial, the handle (hold it, or hold Space) and the money slot.
  openPachinko(m) {
    const s = this.state, g = this.game, PK = CZ.PK, HUE = [['#c8553d', '#f08a73'], ['#3f72a8', '#8cc6f0'], ['#6a3a8a', '#c49ae0'], ['#4a7f33', '#9fd67a'], ['#c9a227', '#ffe27a']][m % 5];
    this.pkAim = this.pkAim ?? 0.5; this.pkFlights = this.pkFlights || []; this.pkPending = this.pkPending || 0;
    const SC = 2, W = 132, H = 200, cx = c => 10 + c * 11, ry = r => 16 + r * 13;
    const stopShoot = () => { clearInterval(this.pkTimer); this.pkTimer = null; };
    const shoot = () => {
      if (this.pkAsk) return; this.pkAsk = true;   // Build 291: one ball asked for at a time
      this.cz('pkShoot', [this.pkAim, m], r => { this.pkAsk = false; if (!r.ok) { stopShoot(); this.toastRes(r); return; }
        this.pkPending += r.win; this.pkFlights.push({ ...r, t0: performance.now() }); g.sound.play('tick'); });
    };
    const startShoot = () => { if (this.pkTimer) return; shoot(); this.pkTimer = setInterval(shoot, 280); window.addEventListener('mouseup', stopShoot, { once: true }); };   // let go anywhere and it stops
    const land = f => {   // a ball arrives: its winnings show, a start spins the reels, a jackpot opens the gate
      this.pkPending = Math.max(0, this.pkPending - f.win);
      if (f.end === 'tulip') g.sound.play('chip'); if (f.end === 'gate') g.sound.play('golden');
      if (f.reel) { this.pkReel = { ...f.reel, t0: performance.now() }; g.sound.play('deal'); setTimeout(() => { if (f.reel.jackpot) { g.sound.play('bigwin'); this.pkFlash = performance.now(); } else if (f.reel.reach) g.sound.play('lose'); }, 1500); }
      if (f.win) this.pkPops = [...(this.pkPops || []), { t0: performance.now(), x: f.end === 'gate' ? cx(5) : cx(f.path.at(-1)), y: f.end === 'gate' ? ry(13) : ry(f.path.length - 1), win: f.win }];
    };
    // Build 223: a proper machine: a chrome cabinet and a lit marquee, brass pins on a deep field, the launch rail up the
    // left with an arrow where the dial sends the balls in, red tulips, a START cup under the reels' screen, the big gate
    const pin = (ctx, x, y) => { ctx.fillStyle = '#7a5a14'; ctx.fillRect(x, y + 1, 2, 1); ctx.fillStyle = '#e8c86a'; ctx.fillRect(x, y, 2, 1); ctx.fillStyle = '#fff3b0'; ctx.fillRect(x, y, 1, 1); };
    const lab = (ctx, t, x, y, col) => drawText(ctx, t, Math.round(x - (t.length * 4 - 1) / 2), y, col, 1, null);
    const draw = (ctx, now) => {
      const P = CZ.pkState(s), fever = P.fever > 0;
      ctx.fillStyle = '#4a4f55'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#9aa1a8'; ctx.fillRect(0, 0, W, 1); ctx.fillRect(0, 0, 1, H); ctx.fillStyle = '#2a2e33'; ctx.fillRect(W - 1, 0, 1, H); ctx.fillRect(0, H - 1, W, 1);
      // the marquee
      ctx.fillStyle = HUE[0]; ctx.fillRect(2, 2, W - 4, 11); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(2, 2, W - 4, 2);
      lab(ctx, fever ? 'FEVER!' : 'PACHINKO', W / 2, 5, fever && Math.floor(now / 150) % 2 ? '#ffe27a' : '#fffbe6');
      for (let i = 0; i < 9; i++) { const on = (i + Math.floor(now / (fever ? 80 : 220))) % 3 === 0; ctx.fillStyle = on ? '#fffbe6' : HUE[1]; ctx.fillRect(5 + i * 3, 6, 2, 2); ctx.fillRect(W - 7 - i * 3, 6, 2, 2); }
      // the field: deep blue to plum, a soft ring of light behind the screen
      const gr = ctx.createLinearGradient(0, 14, 0, H - 4); gr.addColorStop(0, '#1c2a48'); gr.addColorStop(1, '#2a1c3c'); ctx.fillStyle = gr; ctx.fillRect(4, 14, W - 8, H - 18);
      const rg = ctx.createRadialGradient(cx(5), ry(7), 4, cx(5), ry(7), 52); rg.addColorStop(0, fever ? 'rgba(255,226,122,0.28)' : 'rgba(140,198,240,0.16)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = rg; ctx.fillRect(4, 14, W - 8, H - 18);
      // the side lights
      for (let i = 0; i < 12; i++) { const on = (i + Math.floor(now / (fever ? 70 : 260))) % 4 === 0; ctx.fillStyle = on ? HUE[1] : 'rgba(255,255,255,0.12)'; ctx.fillRect(2, 20 + i * 14, 1, 6); ctx.fillRect(W - 3, 20 + i * 14, 1, 6); }
      // the launch rail up the left and over the top, and the arrow where the dial sends balls in
      ctx.fillStyle = '#b8bec4'; ctx.fillRect(5, 16, 1, H - 24); ctx.fillRect(5, 16, W - 12, 1);
      { const ax = cx(Math.max(0, Math.min(PK.cols - 1, Math.round(this.pkAim * (PK.cols - 1))))); ctx.fillStyle = '#ffe27a'; ctx.fillRect(ax - 2, 18, 5, 1); ctx.fillRect(ax - 1, 19, 3, 1); ctx.fillRect(ax, 20, 1, 1); }
      // the pins
      for (let r = 0; r < PK.rows; r++) for (let c = -1; c < PK.cols; c++) { const x = Math.round(cx(c + 0.5) + (r % 2 ? 2 : -2)), y = ry(r) + 7; if (x > 7 && x < W - 8 && !(y > ry(6.1) && y < ry(6.2) + 30 && x > cx(2.9) && x < cx(7.1))) pin(ctx, x, y); }
      // the screen over the start cup: three reels; START spins them, three alike is FEVER
      { const x0 = cx(3.1), x1 = cx(6.9), y0 = ry(6.2), R = this.pkReel, spin = R && now - R.t0 < 1500, mid = (x0 + x1) / 2;
        ctx.fillStyle = '#9aa1a8'; ctx.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, 30); ctx.fillStyle = '#15161a'; ctx.fillRect(x0, y0, x1 - x0, 26); ctx.fillStyle = HUE[0]; ctx.fillRect(x0, y0, x1 - x0, 1);
        for (let i = 0; i < 3; i++) { const bx = Math.round(mid - 19 + i * 13), settled = R && now - R.t0 > 500 + i * (R.reach && i === 2 ? 1000 : 300), d = !R ? 7 : settled ? R.digits[i] : 1 + Math.floor((now / 60 + i * 3) % 7);
          ctx.fillStyle = R && settled && R.jackpot && !spin ? '#5a4410' : '#22262c'; ctx.fillRect(bx, y0 + 3, 11, 13);
          drawText(ctx, String(d), bx + 3, y0 + 4, R && settled && R.jackpot && !spin ? '#ffe27a' : R && R.reach && settled ? '#f08a73' : '#e8f6fa', 2, null); }
        lab(ctx, '3 ALIKE', mid, y0 + 19, '#8cc6f0'); }
      // the tulips: red petals open to catch; +3
      for (const c of PK.tulips.cols) { const x = cx(c), y = ry(PK.tulips.row);
        ctx.fillStyle = '#a8323a'; ctx.fillRect(x - 6, y + 1, 3, 6); ctx.fillRect(x + 4, y + 1, 3, 6); ctx.fillStyle = '#e0505a'; ctx.fillRect(x - 5, y + 1, 2, 5); ctx.fillRect(x + 4, y + 1, 2, 5); ctx.fillStyle = '#ff9aa0'; ctx.fillRect(x - 5, y + 1, 1, 2); ctx.fillRect(x + 5, y + 1, 1, 2);
        ctx.fillStyle = '#e0505a'; ctx.fillRect(x - 3, y + 5, 7, 3); ctx.fillStyle = '#5a1a20'; ctx.fillRect(x - 2, y + 5, 5, 1); ctx.fillStyle = '#4a9a3a'; ctx.fillRect(x, y + 8, 1, 3); ctx.fillRect(x - 2, y + 9, 2, 1);
        lab(ctx, '+3', x + 1, y + 12, '#ff9aa0'); }
      // the START cup: +2 and a spin
      { const x = cx(PK.start.col), y = ry(PK.start.row); ctx.fillStyle = '#8a6a18'; ctx.fillRect(x - 7, y + 2, 15, 7); ctx.fillStyle = '#e8c86a'; ctx.fillRect(x - 6, y + 2, 13, 1); ctx.fillStyle = '#0c0d10'; ctx.fillRect(x - 4, y + 3, 9, 3); lab(ctx, 'START', x + 1, y + 10, '#ffe27a'); }
      // the gate: shut, or open in fever (every ball in it +15)
      { const x0 = cx(PK.gate.cols[0]) - 6, x1 = cx(PK.gate.cols.at(-1)) + 7, y = ry(13) - 2, w = x1 - x0;
        ctx.fillStyle = '#9aa1a8'; ctx.fillRect(x0 - 1, y - 1, w + 2, 10); ctx.fillStyle = fever ? '#0c0d10' : '#c9a227'; ctx.fillRect(x0, y, w, 8);
        if (fever) { ctx.fillStyle = `rgba(255,226,122,${0.45 + 0.35 * Math.sin(now / 90)})`; ctx.fillRect(x0, y, w, 8); ctx.fillStyle = '#c9a227'; ctx.fillRect(x0 - 4, y - 5, 5, 2); ctx.fillRect(x1 - 1, y - 5, 5, 2); lab(ctx, 'OPEN +15', (x0 + x1) / 2, y + 2, '#2a1a10'); }
        else { ctx.fillStyle = '#8a6a18'; ctx.fillRect(x0 + w / 2, y, 1, 8); lab(ctx, 'GATE', (x0 + x1) / 2, y + 2, '#2a1a10'); } }
      ctx.fillStyle = '#0c0d10'; ctx.fillRect(cx(5) - 7, H - 9, 15, 5); lab(ctx, 'OUT', cx(5) + 1, H - 9, '#4a4f55');   // the out hole
      // the balls in flight
      this.pkFlights = this.pkFlights.filter(f => {
        const n = f.path.length, per = 75, k = (now - f.t0) / per; if (k >= n + (f.end === 'out' || f.end === 'gate' ? 1 : 0)) { land(f); return false; }
        const i = Math.min(n - 1, Math.floor(k)), j = Math.min(n - 1, i + 1), u = Math.min(1, k - i), x = cx(f.path[i]) + (cx(f.path[j]) - cx(f.path[i])) * u, y = k >= n ? ry(n - 1) + (k - n + 1) * 14 : ry(i) + 13 * u - Math.sin(u * Math.PI) * 3;
        ctx.fillStyle = '#6b7178'; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 1, 4, 3); ctx.fillStyle = '#d8dde2'; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 3, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 1, 1); return true; });
      this.pkPops = (this.pkPops || []).filter(p => { const a = (now - p.t0) / 900; if (a > 1) return false; drawText(ctx, `+${p.win}`, p.x - 4, p.y - a * 12, `rgba(255,226,122,${1 - a})`, 1, '#000'); return true; });
      if (this.pkFlash && now - this.pkFlash < 1500) { ctx.fillStyle = `rgba(255,226,122,${0.35 * (1 - (now - this.pkFlash) / 1500)})`; ctx.fillRect(0, 0, W, H); }
    };
    this.show(`Pachinko ${m + 1}`, body => {
      this.onClosePanel = () => { stopShoot(); cancelAnimationFrame(this.pkRaf); window.removeEventListener('keydown', this.pkKeyD); window.removeEventListener('keyup', this.pkKeyU); for (const f of this.pkFlights) land(f); this.pkFlights = []; this.pkPending = 0; };
      const P = CZ.pkState(s);
      this.casinoHead(body, [`$${PK.ballValue} a ball`, 'Cash out at the ball counter', `Jackpot: the gate opens for ${PK.fever} balls`], ['Feed the machine for balls, set the dial, then hold the handle (or Space): it shoots a ball every moment you hold it.', 'The dial (the gold arrow at the top) sets where balls enter the pins. Each pin knocks a ball left, right or on.', `A tulip pays ${PK.tulips.pays} balls. The START cup in the middle pays ${PK.start.pays} and spins the three reels on the screen above it: three alike is the jackpot (FEVER). For the next ${PK.fever} balls the gate at the bottom stands open and pays ${PK.gate.pays} for every ball it catches.`, 'The START cup and the gate are in the middle. But every machine\'s pins are set a little differently each day, so on some days the balls drift left or right as they fall: watch where yours go and turn the dial to suit. The same machine can want a different aim tomorrow.', 'Take the balls you hold to the ball counter to turn them back into money.']);
      const wrap = el('div', 'pk-wrap'), cv = document.createElement('canvas'); cv.width = W * SC; cv.height = H * SC; cv.className = 'pk-board'; wrap.appendChild(cv);
      const side = el('div', 'pk-side');
      side.appendChild(el('div', 'pk-balls', `<small>BALLS</small><b class="pk-n">${P.balls - this.pkPending}</b><span class="pk-w">worth ${formatMoney((P.balls - this.pkPending) * PK.ballValue)}</span>`));
      side.appendChild(el('div', `pk-fever${P.fever > 0 ? ' on' : ''}`, P.fever > 0 ? `FEVER · gate open · ${P.fever} balls` : 'Gate shut'));
      side.appendChild(el('div', 'pk-pays', `<div><i class="t"></i>Tulip <b>+${PK.tulips.pays}</b></div><div><i class="s"></i>START <b>+${PK.start.pays}</b>, spins the reels</div><div><i class="r"></i>3 alike: <b>FEVER</b>, the gate opens for ${PK.fever} balls</div><div><i class="g"></i>Ball in the open gate <b>+${PK.gate.pays}</b></div>`));   // Build 223
      const aim = el('div', 'pk-aim'); aim.appendChild(el('span', '', 'Aim')); const rg = el('input'); rg.type = 'range'; rg.min = 0; rg.max = 100; rg.value = Math.round(this.pkAim * 100); rg.oninput = () => { this.pkAim = rg.value / 100; }; aim.appendChild(rg); aim.appendChild(el('span', 'muted', 'left · middle · right')); side.appendChild(aim);
      const hold = el('button', 'cz-go pk-hold', 'HOLD TO SHOOT'); hold.onmousedown = e => { e.preventDefault(); startShoot(); }; hold.onmouseup = hold.onmouseleave = stopShoot; side.appendChild(hold);
      side.appendChild(el('div', 'muted', 'or hold Space'));
      const feed = el('div', 'pk-feed'); feed.appendChild(el('span', '', 'Feed it:')); for (const a of PK.feeds) { const b = el('button', 'small', `${formatMoney(a)} · ${a / PK.ballValue} balls`); b.onclick = () => this.cz('pkFeed', [a], r => { if (!r.ok) { this.czRefused(r); return; } g.save(); g.sound.play('chip'); this.toast(`+${formatMoney(a)}: paid: +${a / PK.ballValue} balls in your tray.`); g.addFloat(`-${formatMoney(a)}`, s.player.x, s.player.y - 1.6, '#e07060'); this.updateHud(); this.refresh(); }); feed.appendChild(b); } side.appendChild(feed);
      wrap.appendChild(side); body.appendChild(wrap);
      const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.setTransform(SC, 0, 0, SC, 0, 0);
      cancelAnimationFrame(this.pkRaf);
      const loop = now => { if (this.openPanel?.key !== 'pk') return; draw(ctx, now); const nEl = this.q('.pk-n'), nb = CZ.pkState(s).balls - this.pkPending; if (nEl && nEl.textContent !== String(nb)) { nEl.textContent = nb; const wEl = this.q('.pk-w'); if (wEl) wEl.textContent = `worth ${formatMoney(nb * PK.ballValue)}`; } const fv = this.q('.pk-fever'), F = CZ.pkState(s).fever; if (fv) { fv.className = `pk-fever${F > 0 ? ' on' : ''}`; fv.textContent = F > 0 ? `FEVER · gate open · ${F} balls` : 'Gate shut'; } this.pkRaf = requestAnimationFrame(loop); };
      this.pkRaf = requestAnimationFrame(loop);
      window.removeEventListener('keydown', this.pkKeyD); window.removeEventListener('keyup', this.pkKeyU);
      this.pkKeyD = e => { if (e.key === ' ' && this.openPanel?.key === 'pk') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) startShoot(); } };
      this.pkKeyU = e => { if (e.key === ' ') stopShoot(); };
      window.addEventListener('keydown', this.pkKeyD); window.addEventListener('keyup', this.pkKeyU);
    }, 'pk');
    this.openPanel.watch = () => { const P = CZ.pkState(s); return JSON.stringify([P.fever > 0, Math.floor(P.balls / 1000)]); };
  }
  // Build 223: Plinko. The pyramid on the left, drawn live: the pins, the slots along the bottom with what each pays, the
  // balls bouncing down to them. On the right: your bet, the rows and the risk, the button to drop (hold it, or Space),
  // and how this sitting is going. Each ball is settled the moment it drops; the money shows when it lands.
  openPlinko(m) {
    const s = this.state, g = this.game, PL = CZ.PLINKO, SC = 2, W = 240, H = 224, TOP = 18;
    this.plBet = this.plBet || 10; this.plRows = this.plRows || 12; this.plRisk = this.plRisk || 'medium'; this.plFlights = this.plFlights || []; this.plHist = this.plHist || []; this.plStats = this.plStats || { n: 0, staked: 0, won: 0 };
    const geo = n => { const dx = (W - 24) / (n + 2), dy = (H - TOP - 34) / n; return { dx, dy, x: k => W / 2 + k * dx, y: r => TOP + 6 + r * dy }; };
    const slotCol = (k, n) => { const d = Math.abs(k - n / 2) / (n / 2); return d > 0.85 ? '#e0303a' : d > 0.6 ? '#f0603a' : d > 0.4 ? '#f08a3a' : d > 0.2 ? '#f6b443' : '#ffe27a'; };
    const multTxt = v => v >= 1000 ? (v / 1000) + 'K' : v < 1 ? String(v).replace(/^0/, '') : String(v);
    const stopDrop = () => { clearInterval(this.plTimer); this.plTimer = null; };
    const drop = () => {
      if (this.plAsk) return; this.plAsk = true; const rows = this.plRows, risk = this.plRisk;   // Build 291: one ball asked for at a time
      this.cz('plinkoDrop', [this.plBet, rows, risk], r => { this.plAsk = false; if (!r.ok) { stopDrop(); this.czRefused(r); return; }
        this.moneyHeld = (this.moneyHeld || 0) + r.won; this.plStats.n++; this.plStats.staked += r.bet;
        this.plFlights.push({ ...r, rows, risk, t0: performance.now() }); g.sound.play('tick'); this.updateHud(); g.save(); });
    };
    const startDrop = () => { if (this.plTimer) return; drop(); this.plTimer = setInterval(drop, 330); window.addEventListener('mouseup', stopDrop, { once: true }); };
    const land = f => {
      this.moneyHeld = Math.max(0, (this.moneyHeld || 0) - f.won); this.plStats.won += f.won; this.plHist = [{ mult: f.mult, k: f.slot, n: f.rows }, ...this.plHist].slice(0, 10);
      this.plHit = { k: f.slot, n: f.rows, t0: performance.now() };
      if (f.mult >= 50) { g.sound.play('bigwin'); this.plFlash = performance.now(); } else if (f.mult >= 3) g.sound.play('win'); else if (f.mult >= 1) g.sound.play('chip'); else g.sound.play('drop');
      if (f.won > f.bet) g.addFloat(`+${formatMoney(f.won - f.bet)}`, s.player.x, s.player.y - 1.6, '#f6c453');
      this.updateHud(); const st = this.q('.pl-stats'); if (st) st.innerHTML = statsHtml(); const hi = this.q('.pl-hist'); if (hi) hi.innerHTML = histHtml();
    };
    const statsHtml = () => { const S0 = this.plStats, net = S0.won - S0.staked; return `<span>Balls <b>${S0.n}</b></span><span>Bet <b>${formatMoney(S0.staked)}</b></span><span>Back <b>${formatMoney(S0.won)}</b></span><span>Net <b class="${net >= 0 ? 'up' : 'down'}">${net >= 0 ? '+' : '-'}${formatMoney(Math.abs(net))}</b></span>`; };
    const histHtml = () => this.plHist.map(h => `<i style="background:${slotCol(h.k, h.n)}">×${multTxt(h.mult)}</i>`).join('') || '<span class="muted">No balls yet</span>';
    const draw = (ctx, now) => {
      const n = this.plRows, G = geo(n), tab = CZ.plinkoTable(n, this.plRisk);
      ctx.fillStyle = '#3a3e43'; ctx.fillRect(0, 0, W, H); const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#16233a'); gr.addColorStop(1, '#221a36'); ctx.fillStyle = gr; ctx.fillRect(3, 3, W - 6, H - 6);
      ctx.fillStyle = '#2f7a8a'; ctx.fillRect(3, 3, W - 6, 10); drawText(ctx, 'PLINKO', Math.round(W / 2 - 11), 5, '#e8f6fa', 1, null);
      for (let r = 0; r < n; r++) for (let j = 0; j <= r + 2; j++) { const x = Math.round(G.x(j - (r + 2) / 2)), y = Math.round(G.y(r) + G.dy / 2); ctx.fillStyle = '#7a5a14'; ctx.fillRect(x - 1, y, 3, 2); ctx.fillStyle = '#e8c86a'; ctx.fillRect(x - 1, y - 1, 2, 2); ctx.fillStyle = '#fff3b0'; ctx.fillRect(x - 1, y - 1, 1, 1); }
      const sy = Math.round(G.y(n) + 4), hit = this.plHit && this.plHit.n === n && now - this.plHit.t0 < 450 ? this.plHit.k : -1;
      for (let k = 0; k <= n; k++) { const x = Math.round(G.x(k - n / 2) - G.dx / 2) + 1, w = Math.round(G.dx) - 2, up = k === hit ? 3 : 0; ctx.fillStyle = slotCol(k, n); ctx.fillRect(x, sy + up, w, 14); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, sy + up + 12, w, 2);
        const t = multTxt(tab[k]); drawText(ctx, t, Math.round(x + w / 2 - (t.length * 4 - 1) / 2), sy + up + 4, '#2a1a10', 1, null); }
      this.plFlights = this.plFlights.filter(f => {
        const Gf = geo(f.rows), per = 62, k = (now - f.t0) / per, nr = f.rows; if (f.rows !== n) { land(f); return false; }
        if (k >= nr + 1) { land(f); return false; }
        const i = Math.max(0, Math.floor(k)), u = Math.min(1, k - i); let pos = 0; for (let q = 0; q < Math.min(i, nr); q++) pos += f.path[q] ? 0.5 : -0.5;
        const next = i < nr ? pos + (f.path[i] ? 0.5 : -0.5) : pos, x = Gf.x(pos + (next - pos) * u), y = (i < nr ? Gf.y(i) + Gf.dy * u - Math.sin(u * Math.PI) * 4 : Gf.y(nr) + u * 6);
        ctx.fillStyle = '#6b7178'; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 1, 4, 3); ctx.fillStyle = '#f2f4f6'; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 3, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 1, 1); return true; });
      if (this.plFlash && now - this.plFlash < 1200) { ctx.fillStyle = `rgba(255,226,122,${0.3 * (1 - (now - this.plFlash) / 1200)})`; ctx.fillRect(0, 0, W, H); }
    };
    this.show(`Plinko ${m + 1}`, body => {
      this.onClosePanel = () => { stopDrop(); cancelAnimationFrame(this.plRaf); window.removeEventListener('keydown', this.plKeyD); window.removeEventListener('keyup', this.plKeyU); for (const f of this.plFlights) land(f); this.plFlights = []; };
      this.casinoHead(body, [`$${PL.min}–$${PL.max.toLocaleString('en-US')} a ball`, 'Up to ×1,000', 'Pays back about 97%'], ['Pick your bet, how many rows of pins and the risk, then hold DROP (or Space): a ball drops for every moment you hold it, each one its own bet.', 'At every pin the ball goes left or right, even odds. The slot it lands in pays your bet times its number.', 'Most balls land near the middle. The big numbers are at the edges, and rarer the more rows there are: with 16 rows the ×1,000 slots catch one ball in about 33,000.', 'Low risk loses little in the middle and wins little at the edges; high risk loses most of the bet in the middle and pays far more at the edges.']);
      const wrap = el('div', 'pk-wrap'), cv = document.createElement('canvas'); cv.width = W * SC; cv.height = H * SC; cv.className = 'pk-board pl-board'; wrap.appendChild(cv);
      const side = el('div', 'pk-side');
      side.appendChild(el('div', 'pc-sec', 'Bet a ball')); side.appendChild(this.chipRow(PL.bets, this.plBet, v => { this.plBet = v; g.sound.play('chip'); this.refresh(); }));
      const opt = (label, vals, cur, set, txt) => { const r = el('div', 'pl-opt'); r.appendChild(el('span', '', label)); for (const v of vals) { const b = el('button', v === cur ? 'primary small' : 'small', txt(v)); b.onclick = () => { set(v); this.refresh(); }; r.appendChild(b); } side.appendChild(r); };
      opt('Rows', PL.rows, this.plRows, v => { this.plRows = v; }, v => String(v)); opt('Risk', PL.risks, this.plRisk, v => { this.plRisk = v; }, v => v[0].toUpperCase() + v.slice(1));
      const hold = el('button', 'cz-go pk-hold', `HOLD TO DROP · ${formatMoney(this.plBet)} A BALL`); hold.onmousedown = e => { e.preventDefault(); startDrop(); }; hold.onmouseup = hold.onmouseleave = stopDrop; side.appendChild(hold);
      side.appendChild(el('div', 'muted', 'or hold Space'));
      side.appendChild(el('div', 'pc-sec', 'This sitting')); side.appendChild(el('div', 'pl-stats', statsHtml()));
      side.appendChild(el('div', 'pc-sec', 'Last balls')); side.appendChild(el('div', 'pl-hist', histHtml()));
      wrap.appendChild(side); body.appendChild(wrap);
      const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.setTransform(SC, 0, 0, SC, 0, 0);
      cancelAnimationFrame(this.plRaf);
      const loop = now => { if (this.openPanel?.key !== 'plinko') return; draw(ctx, now); this.plRaf = requestAnimationFrame(loop); };
      this.plRaf = requestAnimationFrame(loop);
      window.removeEventListener('keydown', this.plKeyD); window.removeEventListener('keyup', this.plKeyU);
      this.plKeyD = e => { if (e.key === ' ' && this.openPanel?.key === 'plinko') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) startDrop(); } };
      this.plKeyU = e => { if (e.key === ' ') stopDrop(); };
      window.addEventListener('keydown', this.plKeyD); window.addEventListener('keyup', this.plKeyU);
    }, 'plinko');
  }
  // Build 214: the ball counter: your balls back into money, and balls for money. Build 221: plainer: what you hold (a tray
  // you can see filling), what each button costs and gives, and a line for every sale or purchase
  openPkCounter() {
    const s = this.state, g = this.game, PK = CZ.PK;
    const tray = n => { const c = document.createElement('canvas'); c.width = 240; c.height = 60; const x = c.getContext('2d'); x.fillStyle = '#2a2e33'; x.fillRect(0, 0, 240, 60); x.fillStyle = '#4a4f55'; x.fillRect(0, 0, 240, 3);
      const shown = Math.min(n, 180); for (let i = 0; i < shown; i++) { const col = i % 30, row = Math.floor(i / 30), bx = 6 + col * 7.6 + (row % 2) * 3, by = 52 - row * 7; x.fillStyle = '#9aa1a8'; x.fillRect(bx, by, 6, 6); x.fillStyle = '#e8e8f0'; x.fillRect(bx, by, 5, 5); x.fillStyle = '#ffffff'; x.fillRect(bx + 1, by + 1, 1, 1); }
      if (!n) { x.fillStyle = '#6b7178'; x.font = '10px monospace'; x.fillText('empty', 100, 34); } return c; };
    this.show('The ball counter', body => {
      const P = CZ.pkState(s);
      const top = el('div', 'pk-counter'); top.appendChild(el('div', 'pk-balls', `<small>BALLS IN YOUR TRAY</small><b>${P.balls.toLocaleString('en-US')}</b><span>worth ${formatMoney(P.balls * PK.ballValue)} back, at $${PK.ballValue} a ball</span>`)); const tv = tray(P.balls); tv.className = 'pk-tray'; top.appendChild(tv); body.appendChild(top);
      const cols = el('div', 'pkc-cols');
      const buy = el('div', 'pkc-col'); buy.appendChild(el('div', 'pc-sec', `Buy balls · $${PK.ballValue} each`));
      for (const a of PK.feeds) { const b = el('button', 'cz-go small-go pkc-btn', `PAY ${formatMoney(a)} → ${a / PK.ballValue} BALLS`); b.disabled = s.money < a;
        b.onclick = () => { const r = CZ.pkFeed(s, a); if (!r.ok) { this.czRefused(r); return; } g.save(); g.sound.play('chip'); this.toast(`+${formatMoney(a)}: paid: +${a / PK.ballValue} balls. You hold ${r.balls}.`); g.addFloat(`-${formatMoney(a)}`, s.player.x, s.player.y - 1.6, '#e07060'); this.updateHud(); this.refresh(); }; buy.appendChild(b); }
      const cash = el('div', 'pkc-col'); cash.appendChild(el('div', 'pc-sec', 'Cash out'));
      const cb = el('button', 'cz-go gold pkc-btn', P.balls ? `CASH ${P.balls.toLocaleString('en-US')} BALLS → ${formatMoney(P.balls * PK.ballValue)}` : 'NO BALLS TO CASH'); cb.disabled = !P.balls;
      cb.onclick = () => { const n = P.balls, r = CZ.pkCash(s); if (!r.ok) { this.toastRes(r); return; } g.save(); g.sound.play('coin'); this.toast(`Cashed ${n} balls: +${formatMoney(r.got)}.`); g.addFloat(`+${formatMoney(r.got)}`, s.player.x, s.player.y - 1.6, '#f6c453'); this.updateHud(); this.refresh(); };
      cash.appendChild(cb); cash.appendChild(el('div', 'pc-note', 'Balls keep in your tray between visits; every machine plays from it.'));
      cols.appendChild(buy); cols.appendChild(cash); body.appendChild(cols);
    }, 'pkc');
  }
  // Build 216: the Exchange. The board (each company's price, tonight's move, the last few weeks, its dividend and what you
  // hold), the one you pick to buy and sell, and the news: what came out overnight and the rumours still going round.
  openExchange() {
    const s = this.state, g = this.game;
    this.exPick = this.exPick || 'MILL';
    const spark = (hist, w = 84, h = 22, big = false) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const lo = Math.min(...hist), hi = Math.max(...hist), up = hist.at(-1) >= hist[0];
      x.fillStyle = big ? '#15161a' : 'transparent'; x.fillRect(0, 0, w, h); x.strokeStyle = up ? '#5fd16a' : '#e0604a'; x.lineWidth = big ? 2 : 1.5; x.beginPath();
      hist.forEach((v, i) => { const px = hist.length > 1 ? i / (hist.length - 1) * (w - 4) + 2 : w / 2, py = hi > lo ? h - 3 - (v - lo) / (hi - lo) * (h - 6) : h / 2; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke(); return c; };
    const money = v => '$' + (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2));
    this.show('The Exchange', body => {
      const X = EX.ensureEx(s), worth = EX.portfolioValue(s), cost = Object.values(X.holdings).reduce((a, h) => a + h.cost, 0), gain = worth - cost;
      this.uiStats(body, [[formatMoney(s.money), 'cash'], [formatMoney(worth), cost ? `your shares · ${gain >= 0 ? '+' : '-'}${formatMoney(Math.abs(gain))}` : 'your shares', cost ? (gain >= 0 ? 'good' : 'warn') : ''], [EX.moodWord(s), 'the market'], [pct(bankRate(s)), 'bank rate / night']]);   /* Build 561 */
      const wrap = el('div', 'ex-wrap'), left = el('div', 'ex-left'), board = el('div', 'ex-board');   /* Build 833: your shares and the news under the board, beside the company picked */
      board.appendChild(el('div', 'ex-row ex-hd', '<span>Company</span><span>Price</span><span>Today</span><span>Last 4 weeks</span><span>Dividend</span>'));
      for (const c of EX.COMPANIES) {
        const p = X.prices[c.id], ch = EX.change(s, c.id), h = X.holdings[c.id], off = X.delisted[c.id], row = el('div', `ex-row${this.exPick === c.id ? ' sel' : ''}${off ? ' off' : ''}`);
        row.innerHTML = `<span><b>${c.id}</b> ${esc(c.name)}</span><span>${off ? '—' : money(p)}</span><span class="${ch >= 0 ? 'up' : 'down'}">${off ? 'bust' : `${ch >= 0 ? '▲' : '▼'} ${(Math.abs(ch) * 100).toFixed(1)}%`}</span><span class="sp"></span><span class="${X.divs[c.id] ? 'ex-div' : 'muted'}">${X.divs[c.id] ? '● ' + (X.divs[c.id] * 100).toFixed(1) + '%' : 'none'}</span>`;
        row.querySelector('.sp').appendChild(spark([...(X.candles[c.id] || []).map(k => k.c), X.prices[c.id]]));   // Build 311: the closes, and now
        row.onclick = () => { this.exPick = c.id; this.refresh(); }; board.appendChild(row);
      }
      // the one picked: what it is, its chart, its numbers, buy and sell, and the orders waiting on it
      const c = EX.company(this.exPick), p = X.prices[c.id], h = X.holdings[c.id], off = X.delisted[c.id], det = el('div', 'ex-det'), st = EX.exStats(s, c.id), open = EX.tradingNow(s);
      det.appendChild(el('div', 'ex-name', `<b>${esc(c.name)}</b> <span>${c.id} · ${off ? `not trading until day ${off}` : money(p) + ' a share'} · ${open ? '<i class="up">market open</i>' : 'market shut: after-hours trading overnight'}</span>`));
      det.appendChild(el('div', 'pc-note', esc(c.about)));
      // Build 311: the chart: four weeks of candles, or today (the night before dim, then the day so far); the order lines on it
      { const mode = this.exChart || 'days', tabs = el('div', 'ex-tabs'); for (const [k, nm] of [['days', '4 weeks'], ['today', 'Today']]) { const b = el('button', 'small' + (k === mode ? ' on' : ''), nm); b.onclick = () => { this.exChart = k; this.refresh(); }; tabs.appendChild(b); } det.appendChild(tabs);
        const cv = document.createElement('canvas'); cv.width = 440; cv.height = 170; cv.className = 'ex-chart ex-big'; det.appendChild(cv);
        const orders = X.orders.filter(o => o.id === c.id), drag = { kind: null, at: null };
        const draw = () => this.exDrawChart(cv, mode, X, c.id, orders, st.avg, drag); draw();
        // drag a line to move its order (a little way off it, nothing moves); let go to set it
        const yToPrice = y => { const R = cv._range; return R ? R.hi - (y - R.top) / R.h * (R.hi - R.lo) : null; }, yOf = e => { const r = cv.getBoundingClientRect(); return (e.clientY - r.top) * cv.height / r.height; };
        cv.onpointerdown = e => { const y = yOf(e), R = cv._range; if (!R) return; const near = orders.map(o => ({ o, d: Math.abs(R.y(o.price) - y) })).sort((a, b) => a.d - b.d)[0]; if (near && near.d < 8) { drag.kind = near.o.kind; drag.at = near.o.price; cv.setPointerCapture(e.pointerId); } };
        cv.onpointermove = e => { if (!drag.kind) return; drag.at = Math.max(0.05, Math.round(yToPrice(yOf(e)) * 100) / 100); draw(); };
        cv.onpointerup = () => { if (!drag.kind) return; const o = orders.find(q => q.kind === drag.kind), r = EX.setOrder(s, c.id, drag.kind, drag.at, o?.dollars || 0); drag.kind = null; if (r.msg) this.toastRes(r); if (r.ok) g.save(); this.refresh(); };
      }
      { const days = CONFIG.seasons.length - ((S.dayOf(s) - 1) % CONFIG.seasons.length); if (X.divs[c.id]) det.appendChild(el('div', 'pc-note ex-div', `Pays ${(X.divs[c.id] * 100).toFixed(1)}% each season, next in ${days} ${days === 1 ? 'day' : 'days'}${h ? ` (about ${formatMoney(h.shares * p * X.divs[c.id])} to you)` : ''}.`)); }
      if (h) { const v = h.shares * p, gn = v - h.cost; det.appendChild(el('div', 'pc-row', `<span>${h.shares.toLocaleString('en-US')} held at ${money(h.cost / h.shares)}</span><span class="${gn >= 0 ? 'up' : 'down'}">${formatMoney(v)} · ${gn >= 0 ? '+' : '-'}${formatMoney(Math.abs(gn))} (${(gn / h.cost * 100).toFixed(1)}%)</span>`)); }
      const act = (label, fn, cls = 'small') => { const b = el('button', cls, label); b.disabled = !!off; b.onclick = () => { const r = fn(); if (!r.ok) { this.toastRes(r); return; } g.save(); if (r.got || r.cost) this.cashDone(r.got ? r.got : -r.cost, r.msg); else this.toastRes(r); this.refresh(); }; return b; };   // Build 232: the till rings
      const buys = el('div', 'ex-acts'); buys.appendChild(el('span', '', 'Buy')); for (const a of [1000, 10000, 100000]) buys.appendChild(act(formatMoney(a), () => EX.exBuy(s, c.id, a))); buys.appendChild(act('All in', () => EX.exBuy(s, c.id, s.money)));
      const sells = el('div', 'ex-acts'); sells.appendChild(el('span', '', 'Sell')); for (const [l, f] of [['a quarter', 0.25], ['half', 0.5], ['all', 1]]) { const b = act(l, () => EX.exSell(s, c.id, f)); b.disabled = !h || !!off; sells.appendChild(b); }
      det.appendChild(buys); det.appendChild(sells);
      // the numbers
      const exT = this.exTab || 'numbers'; { const n = X.orders.filter(o => o.id === c.id).length, tabs = el('div', 'ex-tabs ex-two'); for (const [k, nm] of [['numbers', 'The numbers'], ['orders', `Orders${n ? ` (${n})` : ''}`]]) { const b = el('button', 'small' + (k === exT ? ' on' : ''), nm); b.onclick = () => { this.exTab = k; this.refresh(); }; tabs.appendChild(b); } det.appendChild(tabs); }   /* Build 833: one or the other, so it fits */
      if (exT === 'numbers') { const pc = v => `${(v * 100).toFixed(1)}%`, big = v => v >= 1e9 ? `$${(v / 1e9).toFixed(2)}bn` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}m` : formatMoney(v);
        const rng = (a, b) => `${a.toFixed(b < 100 ? 2 : 0)}–${b.toFixed(b < 100 ? 2 : 0)}`, rows = [['Open', money(st.open)], ['Day range', rng(st.lo, st.hi)], ['Yesterday', money(st.close)], ['Volume', st.volume.toLocaleString('en-US')],
          ['4 weeks', rng(st.lo4, st.hi4)], ['Mkt value', big(st.cap)], ['EPS (yr)', st.eps > 0 ? `$${st.eps.toFixed(2)}` : 'a loss'], ['P/E', st.pe ? st.pe.toFixed(1) : '—'],
          ['Yield (yr)', st.yieldYr ? pc(st.yieldYr) : 'none'], ['Swing/day', pc(st.daySd)], ['Beta', st.beta.toFixed(1)], ['Shares', (c.shares / 1e6).toFixed(1) + 'm']];
        const g2 = el('div', 'ex-stats'); g2.innerHTML = rows.map(([k, v]) => `<span>${k}</span><b>${v}</b>`).join(''); det.appendChild(g2); }
      // Build 311: orders: a line each on the chart (drag it to move it), set here by price
      if (exT === 'orders') { const box = el('div', 'ex-orders');
        const row = (kind, presets, note) => { const o = EX.orderOf(s, c.id, kind), r = el('div', `ex-order ${kind}`), inp = document.createElement('input'); inp.type = 'number'; inp.step = '0.01'; inp.min = '0.05'; inp.value = (o?.price ?? p * presets[0]).toFixed(2);
          r.appendChild(el('span', 'ex-ok', `${EX.ORDER_WORDS[kind]}${o ? ` <b>${money(o.price)}</b> <i>${((o.price / p - 1) * 100).toFixed(1)}%</i>` : ' <i>none</i>'}`)); r.appendChild(inp);
          for (const k of presets) { const b = el('button', 'small', `${k < 1 ? '' : '+'}${Math.round((k - 1) * 100)}%`); b.onclick = () => { inp.value = (p * k).toFixed(2); }; r.appendChild(b); }
          let amt = null; if (kind === 'buy') { amt = document.createElement('input'); amt.type = 'number'; amt.step = '100'; amt.min = '0'; amt.value = String(o?.dollars ?? 1000); amt.title = 'How much to spend'; r.appendChild(el('span', 'muted', 'spend $')); r.appendChild(amt); }
          r.appendChild(act(o ? 'Move' : 'Set', () => EX.setOrder(s, c.id, kind, +inp.value, amt ? +amt.value : 0)));
          if (o) r.appendChild(act('Cancel', () => EX.cancelOrder(s, c.id, kind)));
          if (kind !== 'buy' && !h) r.querySelectorAll('button, input').forEach(x => { x.disabled = true; });
          r.title = note; box.appendChild(r); };
        row('stop', [0.95, 0.9], 'Sells all you hold if the price falls to it. It sells at the first price past the line: after bad news in the night that can be well under it.');
        row('take', [1.1, 1.2], 'Sells all you hold if the price rises to it. When one of the pair fills, the other goes.');
        row('buy', [0.95, 0.9], 'Buys for the sum you set if the price drops to it, at the first price past the line, if the cash is there.');
        det.appendChild(box); }
      if (exT === 'numbers') det.appendChild(el('div', 'muted', `Each trade costs ${(CONFIG.exchange.fee * 100).toFixed(1)}%.`));
      left.appendChild(board); wrap.appendChild(left); wrap.appendChild(det); body.appendChild(wrap);
      { const hs = Object.entries(X.holdings), tr = el('div', 'ex-track');   // Build 221: your shares, win and loss
        tr.appendChild(el('div', 'pc-sec', 'Your shares'));
        if (!hs.length) tr.appendChild(el('div', 'muted', 'You hold no shares yet.'));
        else { const tb = el('table', 'ex-table'); let tp = 0, tv = 0;
          tb.innerHTML = '<tr><th>Company</th><th>Shares</th><th>Paid</th><th>Worth</th><th>Gain / loss</th><th>Dividends</th></tr>' + hs.map(([id, hh]) => { const v = hh.shares * X.prices[id], gn = v - hh.cost; tp += hh.cost; tv += v;
            return `<tr><td><b>${id}</b></td><td>${hh.shares.toLocaleString('en-US')}</td><td>${formatMoney(hh.cost)}</td><td>${formatMoney(v)}</td><td class="${gn >= 0 ? 'up' : 'down'}">${gn >= 0 ? '+' : '-'}${formatMoney(Math.abs(gn))} (${hh.cost ? (gn / hh.cost * 100).toFixed(1) : 0}%)</td><td>${hh.divs ? formatMoney(hh.divs) : '—'}</td></tr>`; }).join('')
            + `<tr class="tot"><td>All</td><td></td><td>${formatMoney(tp)}</td><td>${formatMoney(tv)}</td><td class="${tv >= tp ? 'up' : 'down'}">${tv >= tp ? '+' : '-'}${formatMoney(Math.abs(tv - tp))} (${tp ? ((tv - tp) / tp * 100).toFixed(1) : 0}%)</td><td></td></tr>`;
          tr.appendChild(tb); }
        if (X.realized || X.divsTotal) tr.appendChild(el('div', 'pc-row', `<span>Made on shares you have sold: <b class="${(X.realized || 0) >= 0 ? 'up' : 'down'}">${(X.realized || 0) >= 0 ? '+' : '-'}${formatMoney(Math.abs(X.realized || 0))}</b></span><span>Dividends received: <b class="up">${formatMoney(X.divsTotal || 0)}</b></span>`));
        left.appendChild(tr); }
      // the news
      const nw = el('div', 'ex-news'); nw.appendChild(el('div', 'pc-sec', `This morning · day ${X.day || S.dayOf(s)}`));
      { const mine = X.fills.filter(f => f.day >= (X.day || 0) - 1).slice(0, 6); for (const f of mine) nw.appendChild(el('div', `ex-item ${f.kind === 'buy' ? 'confirmed' : f.gain >= 0 ? 'confirmed' : 'scandal'}`, `<b>${f.id}</b> ${f.when === 'night' ? 'After hours: ' : ''}${esc(EX.fillWords(f))}`)); }   // Build 311: what your orders did
      if (!X.news.length) nw.appendChild(el('div', 'muted', 'Nothing much in the papers.'));
      for (const n of X.news) nw.appendChild(el('div', `ex-item ${n.kind}`, `<b>${n.id}</b> ${esc(n.text)}`));
      if (X.rumours.length) { nw.appendChild(el('div', 'pc-sec', 'Rumours going round')); for (const q of X.rumours) { const n = Math.max(1, q.due - S.dayOf(s)); nw.appendChild(el('div', 'ex-item rumour', `<b>${q.id}</b> "${esc(EX.rumourClaim(q))}" · said by ${esc(q.source)} (${EX.sourceWord(q.source)}) · whether it's true should be out in about ${n} ${n === 1 ? 'night' : 'nights'}. It is already half in the price.`)); } }   // Build 221: what it claims, and how far to trust it
      this.help(`<ul><li>Buy shares in any of six businesses; sell them back any time you are here. The market trades 8am to 7pm, a price every half hour; after hours it goes on overnight, and the night's news lands somewhere in it.</li><li>Orders wait for you, day and night: a stop-loss sells if the price falls to it, a take-profit if it rises to it, a limit buy buys if it drops to it. Each fills at the first price past its line, so after bad news in the night a stop can sell well under it. Drag a line on the chart to move it.</li><li>The numbers: Volume is shares traded today; EPS a year's earnings a share; P/E the price over that; Yield the dividend a year; Swings how far it moves on a usual day; Beta how hard it follows the whole market.</li><li>What moves them: each company's own fortunes, the mood of the whole market (booms and slumps run for a while), the bank's rate (when it rises, prices dip, the borrowers' most), the seasons, the weather, and the news.</li><li>News is in the price by morning. Rumours come first, from sources that are right more or less often: the Gazette usually, market talk half the time, a man in the tavern seldom. A rumour is half believed at once; when the truth comes out the price follows it, or gives the rumour back.</li><li>Steady companies pay dividends at the end of each season. Golden Acre Mining pays none: it is a lottery ticket, and it can go bust.</li><li>Shares are slower and riskier than bonds, and steadier than the casino.</li><li>Each trade costs ${(CONFIG.exchange.fee * 100).toFixed(1)}%. After bad news in the night a stop-loss can sell well under its line. When one of a stop-loss and a take-profit fills, the other goes.</li></ul>`);   /* Build 833: behind the ?, like every panel */
      left.appendChild(nw);
    }, 'ex');
    { const X = EX.ensureEx(s); this.openPanel.watch = () => document.activeElement?.closest?.('#panel') && document.activeElement.tagName === 'INPUT' ? this.openPanel.sig : `${X.sess?.step}|${X.day}|${X.fills.length}|${X.orders.length}`; }   // Build 311: prices move while it is open
  }
  // Build 311: the Exchange's chart. days: the last four weeks as candles (open, high, low, close: green up, red down) and
  // today's so far; today: last night's after-hours prices dim, then the day's half hours. Order lines across it: the
  // stop-loss red, the take-profit green, a limit buy blue; what you paid a share dotted grey. The range keeps them in view.
  exDrawChart(cv, mode, X, id, orders, avg, drag) {
    const x = cv.getContext('2d'), W = cv.width, H = cv.height, padR = 98, top = 8, h = H - 18, Ss = X.sess;
    x.fillStyle = '#15161a'; x.fillRect(0, 0, W, H);
    const cs = [...(X.candles[id] || [])]; if (Ss) cs.push({ o: Ss.open[id], h: Ss.hi[id], l: Ss.lo[id], c: X.prices[id], today: true });
    const night = X.night?.[id] || [], day = Ss?.ticks[id] || [X.prices[id]], line = mode === 'today' ? [...night, ...day] : null;
    const levels = orders.map(o => drag.kind === o.kind ? drag.at : o.price); if (avg) levels.push(avg);
    const vals = mode === 'today' ? [...line, ...levels] : [...cs.flatMap(k => [k.h, k.l]), ...levels];
    let lo = Math.min(...vals), hi = Math.max(...vals); const pad = (hi - lo) * 0.08 || hi * 0.02; lo -= pad; hi += pad;
    const y = v => top + (hi - v) / (hi - lo) * h; cv._range = { lo, hi, top, h, y };
    x.strokeStyle = 'rgba(255,255,255,0.07)'; x.lineWidth = 1; for (let i = 0; i <= 4; i++) { const yy = Math.round(top + h * i / 4) + 0.5; x.beginPath(); x.moveTo(0, yy); x.lineTo(W - padR, yy); x.stroke(); if ([...levels, X.prices[id]].some(v => Math.abs(y(v) - yy) < 19)) continue;   /* 833: no grid price under an order's */
      x.fillStyle = 'rgba(255,255,255,0.35)'; x.font = '22px VT323, monospace'; x.fillText((hi - (hi - lo) * i / 4).toFixed(2), W - padR + 5, Math.min(H - 4, Math.max(14, yy + 6))); }
    if (mode === 'today') {
      const n = Math.max(2, night.length + CONFIG.exchange.steps + 1), xs = i => 4 + i / (n - 1) * (W - padR - 8);
      if (night.length) { x.fillStyle = 'rgba(90,110,170,0.12)'; x.fillRect(xs(0), top, xs(night.length - 1) - xs(0) + 2, h); x.fillStyle = 'rgba(160,175,220,0.6)'; x.fillText('after hours', xs(0) + 3, top + 16); }
      const up = X.prices[id] >= (X.close[id] || X.prices[id]);
      line.forEach((v, i) => { if (!i) return; x.strokeStyle = i < night.length ? 'rgba(170,180,210,0.6)' : up ? '#5fd16a' : '#e0604a'; x.lineWidth = 2; x.beginPath(); x.moveTo(xs(i - 1), y(line[i - 1])); x.lineTo(xs(i), y(v)); x.stroke(); });
      if (!Ss) { x.fillStyle = 'rgba(255,255,255,0.45)'; x.fillText(`opens at ${CONFIG.exchange.open}am`, xs(night.length) + 6, top + 16); }
    } else {
      const n = cs.length, cw = (W - padR - 8) / Math.max(1, n);
      cs.forEach((k, i) => { const cx = 4 + i * cw + cw / 2, upk = k.c >= k.o, col = upk ? '#5fd16a' : '#e0604a'; x.strokeStyle = col; x.lineWidth = 1; x.beginPath(); x.moveTo(Math.round(cx) + 0.5, y(k.h)); x.lineTo(Math.round(cx) + 0.5, y(k.l)); x.stroke();
        const y0 = y(Math.max(k.o, k.c)), y1 = y(Math.min(k.o, k.c)); x.fillStyle = col; x.globalAlpha = k.today ? 0.6 : 1; x.fillRect(Math.round(cx - cw * 0.32), Math.round(y0), Math.max(2, Math.round(cw * 0.64)), Math.max(1, Math.round(y1 - y0))); x.globalAlpha = 1; });
    }
    const hline = (v, col, label, dash) => { const yy = Math.round(y(v)) + 0.5; x.strokeStyle = col; x.lineWidth = 1.5; x.setLineDash(dash); x.beginPath(); x.moveTo(0, yy); x.lineTo(W - padR, yy); x.stroke(); x.setLineDash([]); x.fillStyle = col; x.fillRect(W - padR, yy - 9, padR, 18); x.fillStyle = '#15161a'; x.font = '22px VT323, monospace'; x.fillText(label, W - padR + 5, yy + 6); };
    if (avg) hline(avg, '#9a9a9a', `PAID ${avg.toFixed(2)}`, [2, 3]);
    const COL = { stop: '#e0604a', take: '#5fd16a', buy: '#5aa8f0' }, WORD = { stop: 'STOP', take: 'TAKE', buy: 'BUY' };
    for (const o of orders) { const v = drag.kind === o.kind ? drag.at : o.price; hline(v, COL[o.kind], `${WORD[o.kind]} ${v.toFixed(2)}`, [6, 4]); }
    { const yy = Math.round(y(X.prices[id])); x.fillStyle = '#f6c453'; x.fillRect(W - padR, yy - 9, padR, 18); x.fillStyle = '#15161a'; x.font = '22px VT323, monospace'; x.fillText(X.prices[id].toFixed(2), W - padR + 5, yy + 6); }
  }
  // Build 222: the Bank's counter in the Exchange: today's rate, your loan, borrowing and paying back
  openBank() {
    const s = this.state, g = this.game, Lo = CONFIG.loan;
    const run = id => { const before = s.money, r = placeOrder(s, id); if (!r.ok) { this.toastRes(r); return; } g.save(); this.cashDone(s.money - before, r.msg); this.refresh(); };
    this.show('The Bank', body => {
      const rows = bankItems(s), rate = loanRate(s), H = ensureBank(s).history;
      this.uiStats(body, [[pct(bankRate(s)), 'bank rate / night'], [pct(rate), 'loans / night'], [formatMoney(s.money), 'cash'], [esc(creditWord(s)), 'your name in town']]);   /* Build 561 */
      { const c = creditOf(s), at = Math.round(c), pips = Array.from({ length: 7 }, (_, k) => `<i class="${k - 3 === at ? 'on' : ''} ${k < 3 ? 'neg' : k > 3 ? 'pos' : ''}"></i>`).join(''), K = Lo.credit;   // Build 238; Build 240: your name in town
        const eff = c <= K.cellar ? 'The casino turns you away, and the bank lends only its smallest loan.' : c <= K.vault ? 'The Vault turns you away, and the bank lends a size less.' : c >= 0.5 ? `${Math.round(c * K.rateStep * 100)}% off the loan rate${c >= 2 ? ', and a loan size more' : ''}.` : 'Nothing for or against you yet.';
        body.appendChild(el('div', 'bk-credit', `<span>Your name in town <b>${esc(creditWord(s))}</b></span><span class="bk-pips">${pips}</span><span class="muted">${esc(eff)} Biggest loan ${formatMoney(Lo.sizes[loanCap(s)])}.</span>`)); }
      if (H.length > 1) body.appendChild(el('div', 'pc-note', `The rate is set at the start of each season. Last few: ${H.slice(-6).map(h => pct(h.rate)).join(' → ')}`));
      if (s.loan) { const L = s.loan, days = S.dayOf(s) - 1 - L.day, left = Lo.graceDays - days;
        body.appendChild(el('div', 'pc-sec', 'Your loan'));
        body.appendChild(el('div', 'bk-loan', `<span>Owed <b>${formatMoney(L.owed)}</b> of ${formatMoney(L.size)} borrowed</span><span>Tonight adds <b class="down">${formatMoney(L.owed * rate)}</b></span><span>${left > 0 ? `Each night the bank takes ${Math.round(Lo.cut * 100)}% of your sales toward it. ${left} ${left === 1 ? 'day' : 'days'} to pay it off in time. After that: a ${Math.round(Lo.lateFee * 100)}% late fee, a knock to your name in town, and the bank takes ${Math.round(Lo.share * 100)}% of each night's sales` : `Overdue: the bank takes ${Math.round(Lo.share * 100)}% of each night's sales and the interest runs on until it is paid`}</span>`));
        const pay = el('div', 'bk-btns'); for (const it of rows.filter(i => i.id.startsWith('repay:'))) { const b = el('button', it.id === 'repay:all' ? 'danger small' : 'small', it.name);   /* Build 561: a cost is clay */ b.disabled = s.money <= 0; b.onclick = () => run(it.id); pay.appendChild(b); } body.appendChild(pay); }
      body.appendChild(el('div', 'pc-sec', s.loan ? 'Borrow (one loan at a time)' : 'Borrow'));
      body.appendChild(el('div', 'muted', `Loans up to ${formatMoney(Lo.catalogMax)} are in the catalogue at the DELIVERY sign; the Bank lends the big ones.`));
      const tb = el('div', 'bk-list');
      for (const it of rows.filter(i => i.id.startsWith('loan:') && +i.id.slice(5) > Lo.catalogMax)) { const size = +it.id.slice(5), r = el('div', `bk-row${it.blocked ? ' off' : ''}`);   // Build 239: the small ones are in the catalogue
        r.innerHTML = `<b>${formatMoney(size)}</b><span>${formatMoney(size * rate)} the first night</span><span class="muted">${it.blocked && it.blocked !== 'One loan at a time' ? esc(it.blocked) : ''}</span>`;
        const b = el('button', 'small', 'Borrow'); b.disabled = !!it.blocked; b.onclick = () => run(it.id); r.appendChild(b); tb.appendChild(r); }
      body.appendChild(tb);
      this.help(`Your name in town goes up when you pay a loan off in time and trade at your stall; an overdue loan knocks it two steps (clearing it gives one back), and a bad mark fades a step each season.<br><br>Interest is added each night on what you still owe, at the bank's rate as it moves, and each night the bank takes ${Math.round(Lo.cut * 100)}% of your sales toward the loan. Pay back the rest when you like. After ${Lo.graceDays} days it is overdue: a ${Math.round(Lo.lateFee * 100)}% late fee, a knock to your name in town, and the bank takes ${Math.round(Lo.share * 100)}% of each night's sales as well as the interest, until it is paid; it never takes your things. Bigger loans open as your farm's lifetime sales grow.`);   /* Build 561 */
    }, 'bank');
  }
  // Build 222: the Treasury's window: bonds for 7 or 28 nights at a rate locked when you buy, and the ones you hold.
  // Build 226: dressed in the Treasury's green: a card for each term with its rate and what each sum comes back as, the
  // bank's rate over the last seasons, and your bonds as certificates with how far each has to run
  openTreasury() {
    const s = this.state, g = this.game, B = CONFIG.bank.bonds;
    this.show('The Treasury', body => {
      const bonds = ensureBank(s).bonds, day = S.dayOf(s), lent = bonds.reduce((a, b) => a + b.amount, 0), back = bonds.reduce((a, b) => a + bondValue(b), 0), H = ensureBank(s).history;
      body.appendChild(el('div', 'tr-head', `<div class="tr-seal"></div><div><b>THE VALLEY TREASURY</b><span>Lend to the Treasury: a fixed rate, paid back with interest the night it is due.</span></div>`));
      this.uiStats(body, [[formatMoney(s.money), 'cash'], [formatMoney(lent), 'lent out'], [formatMoney(back), 'coming back', 'good'], [`+${formatMoney(back - lent)}`, 'interest to come', 'good']]);   /* Build 561 */
      { const row = el('div', 'coop-tabs'); this.trTab = this.trTab || 'lend'; for (const [k, label] of [['lend', 'Lend'], ['bonds', `Your bonds (${bonds.length})`], ['rates', 'Past rates']]) { const b = el('button', (this.trTab === k ? 'primary ' : '') + 'small', label); b.onclick = () => { this.trTab = k; this.refresh(); }; row.appendChild(b); } body.appendChild(row); }   /* Build 833: tabs, so it fits */
      const tab = this.trTab; if (tab === 'lend') { const w = gapWord(s), gp = rateGap(s), txt = { inverted: 'Long bonds pay <b>less</b> than short ones. Lenders are rushing to lock in today\'s rate: they expect the bank to cut, and the bank cuts when times turn bad.', flat: 'Long and short bonds pay about the same. Lenders can\'t tell which way things are going.', normal: 'Long bonds pay a little more than short ones, for tying your money up longer. The usual state of things.', steep: 'Long bonds pay <b>well over</b> short ones. Lenders expect good times, and the bank to raise its rate.' }[w];   // Build 227
        body.appendChild(el('div', `tr-gap ${w}`, `<div class="tr-gap-l"><small>The gap</small><b>${gp >= 0 ? '+' : '-'}${pct(Math.abs(gp))}</b><span>${w.toUpperCase()}</span></div><div class="tr-gap-r">${txt}<small>28-night ${pct(longRate(s))} less 7-night ${pct(bankRate(s))}. A hint from the lenders, not a promise.</small></div>`)); }
      if (tab === 'lend') { const cards = el('div', 'tr-cards');
      for (const term of B.terms) { const r = bondRate(s, term), c = el('div', 'tr-card');
        c.appendChild(el('div', 'tr-term', `<b>${term} nights</b><span class="tr-rate">${pct(r)}<small> a night</small></span><span class="muted">${pct(Math.pow(1 + r, term) - 1)} over the term${term === B.terms[1] ? ` · ${r >= bankRate(s) ? 'more' : 'less'} a night than the 7-night` : ''}</span>`));
        for (const amount of B.sizes) { const backV = bondValue({ amount, term, rate: r }), btn = el('button', 'tr-buy', `<span>Lend ${formatMoney(amount)}</span><b>→ ${formatMoney(backV)}</b>`); btn.disabled = s.money < amount;
          btn.onclick = () => { const res = placeOrder(s, `bond:${term}:${amount}`); if (!res.ok) { this.toastRes(res); return; } g.save(); this.cashDone(-amount, res.msg); this.refresh(); }; c.appendChild(btn); }
        cards.appendChild(c); }
      body.appendChild(cards); }
      if (tab === 'rates' && H.length < 2) body.appendChild(el('div', 'muted', 'One season so far: the rates are kept here from the next.'));
      if (tab === 'rates' && H.length > 1) { const pts = H.slice(-8), mx = Math.max(...pts.map(h => Math.max(h.rate, h.long || 0))), close = pts.some((h, k) => k && pct(h.rate) === pct(pts[k - 1].rate) && h.rate !== pts[k - 1].rate);   // Build 236: from zero, so a bar's height is its rate; three places when two would read the same
        const fmt = v => close ? `${(v * 100).toFixed(3)}%` : pct(v), when = d => { const q = Math.floor((d - 1) / CONFIG.seasons.length); return `${CONFIG.seasons.names[q % CONFIG.seasons.names.length]} ${Math.floor(q / CONFIG.seasons.names.length) + 1}`; };
        body.appendChild(el('div', 'tr-hist', `<small>The rate the bank set at the start of each season, and what long bonds paid (the line). The last ${pts.length} seasons.</small><div class="tr-bars">${pts.map(h => `<i style="height:${Math.round(60 * h.rate / mx)}px" title="${when(h.day)}, from day ${h.day}: the bank ${fmt(h.rate)}${h.long ? `, long bonds ${fmt(h.long)}` : ''}" class="${h.long != null && h.long < h.rate ? 'inv' : ''}"><em style="top:auto;bottom:${Math.round(60 * Math.max(h.rate, h.long || 0) / mx) + 3}px">${fmt(h.rate)}</em>${h.long ? `<u style="bottom:${Math.round(60 * h.long / mx)}px"></u>` : ''}<b>${when(h.day)}</b></i>`).join('')}</div><small>a red bar: long bonds paid less than short that season (lenders expected a cut)</small>`)); }
      if (tab === 'bonds' && !bonds.length) body.appendChild(el('div', 'muted', 'None yet. Lend, and the certificate is kept here.'));
      else if (tab === 'bonds') { const list = el('div', 'tr-certs'); bonds.forEach((b, bi) => { const done = Math.min(1, Math.max(0, (day - b.bought) / b.term)), left = Math.max(0, b.due - day), sv = bondSellValue(s, b), dv = sv - b.amount;
        const cert = el('div', 'tr-cert', `<div class="tr-cert-top"><b>${formatMoney(b.amount)}</b><span>${b.term}-night bond at ${pct(b.rate)}</span><b class="up">→ ${formatMoney(bondValue(b))}</b></div><div class="tr-prog"><i style="width:${Math.round(done * 100)}%"></i></div><div class="tr-cert-foot"><span>bought day ${b.bought}</span><span>${left ? `${left} ${left === 1 ? 'night' : 'nights'} to go` : 'paid tonight'}</span><span>due day ${b.due}</span></div>`);
        if (left) { const sb = el('button', 'tr-sell', `Sell it back now: ${formatMoney(sv)} <i class="${dv >= 0 ? 'up' : 'down'}">(${dv >= 0 ? '+' : '-'}${formatMoney(Math.abs(dv))})</i>`); sb.onclick = () => { const r = sellBond(s, bi); if (!r.ok) { this.toastRes(r); return; } g.save(); this.cashDone(r.got, r.msg); this.refresh(); }; cert.appendChild(sb); }
        list.appendChild(cert); });   // Build 227: sold back at today's rates: worth more if rates have fallen since you bought, less if they've risen
        body.appendChild(list); }
      if (tab === 'bonds') body.appendChild(el('div', 'pc-note', 'Held to the end, a bond pays exactly what it says, whatever happens. Sold back early it fetches what it\'s worth at today\'s rates: more than you lent if rates have fallen since, less if they\'ve risen (and a small cut). Shares do better over time, but can fall; a bond can\'t.'));
    }, 'treasury');
  }
  // Build 232: money changed hands at a counter: the till rings, the sum floats up off you (green in, red out), and a
  // slip says what was done, so there's no wondering whether it went through
  cashDone(delta, msg) {
    const g = this.game, s = this.state; g.sound.play('register');
    if (delta) g.addFloat(`${delta > 0 ? '+' : '-'}${formatMoney(Math.abs(delta))}`, s.player.x, s.player.y - 1.6, delta > 0 ? '#7fe08a' : '#f08a73');
    if (msg) this.toast(msg); this.updateHud(); const hb = $('panel-box'); if (hb) { hb.classList.remove('rung'); void hb.offsetWidth; hb.classList.add('rung'); }
  }
  // The cashier: what the cellar has had from you, and given back, today and all told
  openCashier() {
    const s = this.state, c = CZ.ensureCellar(s), g = this.game;
    this.show('The bar', body => {
      body.appendChild(el('div', 'muted', '"What\'ll it be? And chips? We take cash here, love. Every table pays out on the spot."'));
      // Build 143: drinks. Water is on the house for now
      body.appendChild(el('div', 'pc-sec', 'Drinks'));
      { // Build 153: a water bottle to take away: four sips; click yourself to drink. Empties come back over the bar
        const row = el('div', 'cat-row afford'); row.appendChild(itemIcon({ kind: 'bottle', sips: 4 }, s.species, 40));
        row.appendChild(el('div', 'grow', `<div class="cat-head-line"><b>Water bottle</b></div><div class="muted">Cold from the well. Four sips: hold it and click yourself to drink.</div>`)); row.appendChild(el('div', 'cat-price', 'Free'));
        const b = el('button', 'primary', 'Take one'); b.onclick = () => { const r = CZ.takeBottle(s); if (!r.ok) { this.toastRes(r); return; } this.gotItem({ kind: 'bottle', sips: CONFIG.bottle.sips }); this.toast('A water bottle, on the house'); this.refresh(); }; row.appendChild(b); body.appendChild(row);
        const empties = s.inventory.slots.filter(it => it?.kind === 'bottle' && !(it.sips > 0)).length;
        if (empties) { const rb = el('button', null, `Hand back ${empties} empty bottle${empties === 1 ? '' : 's'}`); rb.onclick = () => { const r = CZ.returnEmpties(s); if (!r.ok) { this.toastRes(r); return; } g.sound.play('move'); this.toast('"Ta, love."'); this.refresh(); }; body.appendChild(rb); }
      }
      const row = (label, t) => { const net = t.won - t.staked; body.appendChild(el('div', 'pc-row', `<span>${label}</span><span>staked ${formatMoney(t.staked)} · won ${formatMoney(t.won)} · <b class="${net < 0 ? 'down' : 'up'}">${net < 0 ? '-' : '+'}${formatMoney(Math.abs(net))}</b></span>`)); };
      body.appendChild(el('div', 'pc-sec', 'Your tally')); row('Today', c.today); row('All told', c.lifetime);
      // Build 164: a limit for the day, set by you: the tables won't take a stake that would put you further down than this
      body.appendChild(el('div', 'pc-sec', 'Your limit for a day'));
      body.appendChild(el('div', 'muted', c.limit ? `The tables stop you once you're $${c.limit} down in a day. You're ${formatMoney(Math.max(0, c.today.staked - c.today.won))} down today.` : 'No limit: the tables take whatever you stake. Set one if you like: once you are that far down in a day, they stop taking your money.'));
      const lr = el('div', 'haggle-row'); lr.style.justifyContent = 'flex-start';
      for (const v of CZ.LIMITS) { const b = el('button', 'small' + ((c.limit || 0) === v ? ' primary' : ''), v ? `$${v}` : 'None'); b.onclick = () => { CZ.setLimit(s, v); g.save(); this.refresh(); }; lr.appendChild(b); }
      body.appendChild(lr);
      body.appendChild(el('div', 'pc-note', 'Every game here is fair to its odds, less the house\'s cut. In the long run the house wins; on the night, anyone can.'));
    }, 'cashier');
  }

  // Build 166: the beginner's notebook: a small card under the money panel with the step you're on, ticked off by doing
  // it. Folds to one line (–) or closes (×; Settings brings it back). Out of the way during scenes and when a panel is open.
  renderGuide() {
    const s = this.state, g = this.game, V = g.coop?.visiting, G = V ? (this.guestGuide = this.guestGuide || { small: false, hidden: false }) : s.guide; let card = document.getElementById('guide-card');   // Build 292: a guest's notebook follows the farm's steps; folding or closing it is theirs
    const hide = !s.guide || !G || G.hidden || g.title || g.intro || g.arrive || g.trip || g.drive || g.race || g.jail || g.station || g.trainCut || g.stairs || g.sleeping || this.openPanel;
    if (hide) { if (card) card.style.display = 'none'; return; }
    const i = S.guideStep(s), N = S.GUIDE_STEPS.length, GV = i < 0 ? S.goalsView(s) : null, key = `${i}:${G.small ? 1 : 0}:${GV ? `${GV.index}:${GV.goals?.map(g => g.have).join(',')}` : ''}`;   // Build 323: the goals' progress redraws it
    if (!card) { card = el('div', 'guide-card'); card.id = 'guide-card'; document.getElementById('game').appendChild(card); }
    card.style.display = '';
    if (key === this.guideKey) return;
    if (this.guideKey != null && (+this.guideKey.split(':')[0] !== i || this.guideKey.split(':')[2] !== key.split(':')[2])) { g.sound.play('ui'); card.classList.remove('ding'); void card.offsetWidth; card.classList.add('ding'); }   // a step done
    this.guideKey = key; card.innerHTML = '';
    const head = el('div', 'guide-head', i < 0 ? (GV.chapter ? `Notebook · goals ${GV.index + 1} of ${GV.n}` : 'Notebook · every goal done') : `Notebook · step ${i + 1} of ${N}`);
    const fold = el('button', 'guide-btn', G.small ? '+' : '–'); fold.title = G.small ? 'Show the tip' : 'Fold it away'; fold.onclick = () => { G.small = !G.small; this.renderGuide(); };
    const shut = el('button', 'guide-btn', '×'); shut.title = 'Close the notebook (Settings brings it back)'; shut.onclick = () => { G.hidden = true; this.toast('The notebook is in Settings if you want it back.'); this.renderGuide(); };
    head.appendChild(fold); head.appendChild(shut); card.appendChild(head);
    if (i < 0 && !GV.chapter) {
      card.appendChild(el('div', 'guide-title', 'Every goal done'));
      if (!G.small) card.appendChild(el('div', 'guide-hint', 'The rest is yours to choose: the hens, the kitchen, the Exchange, the Root Cellar, or the finest crop you can breed.'));
    } else if (i < 0) {   // Build 323: the chapter's three goals, ticked or how far along, the hint for the next and what it pays
      const C = GV.chapter, fmt = (g, v) => g.money ? formatMoney(v) : String(v); card.appendChild(el('div', 'guide-title', esc(C.title)));
      const list = el('div', 'goal-list'); for (const g of GV.goals) list.appendChild(el('div', `goal${g.done ? ' done' : ''}`, `<i></i><span>${esc(g.title)}</span>${!g.done && g.of > 1 ? `<b>${fmt(g, g.have)} / ${fmt(g, g.of)}</b>` : ''}`)); card.appendChild(list);
      const next = GV.goals.find(g => !g.done); if (!G.small && next) card.appendChild(el('div', 'guide-hint', esc(next.hint)));
      if (!G.small) card.appendChild(el('div', 'goal-reward', `All three: +${formatMoney(C.reward.money)}${C.reward.item ? ` and ${C.reward.item.qty} ${C.reward.item.kind === 'fuel' ? 'cans of fuel' : C.reward.item.kind}` : ''}`));
    } else {
      card.appendChild(el('div', 'guide-title', S.GUIDE_STEPS[i].title));
      if (!G.small) { card.appendChild(el('div', 'guide-hint', S.GUIDE_STEPS[i].hint)); const dots = el('div', 'guide-dots'); for (let k = 0; k < N; k++) dots.appendChild(el('i', k < i ? 'done' : k === i ? 'now' : '')); card.appendChild(dots); }
    }
  }

  // Build 131: a shopper bargaining at your stall: what they want, your price, their offer; accept, counter or refuse.
  // Rebuilt only when the bargain changes (game.js calls this every frame).
  haggleCard() {
    const s = this.state, road = !!this.game.trip, h = !road && s.market?.at && s.market.haggle && !this.notMine('haggle') ? s.market.haggle : null, c = !h && !road && !this.openPanel && !this.notMine('caller') && s.market?.at && (s.market.room || 'square') === 'square' ? s.market.caller : null, k = !h && !c && !road && !this.openPanel && !this.notMine('cake') && s.market?.at && (s.market.room || 'square') === 'square' ? s.market.cake : null, key = h ? `${h.npc}:${h.v}` : c ? `art${c.npc}` : k ? `cake${k.npc}` : '';
    { const q = s.market?.cake; if (this.openPanel?.key === 'cakeask' && (!q || (q.by != null && q.by !== this.meSlot()))) { const no = q ? this.notMine('cake') : ''; this.closePanel(); if (no) this.toast(no, 'warn'); } }   // Build 836
    { const a = s.market?.caller, k = a ? `${a.npc}:${a.v}` : '', w = this.openPanel?.key === 'pictures' ? (s.art?.own || []).map(o => `${o.id}${o.out ? o.out.price : ''}`).join() : ''; if (w !== (this.artOwn || '')) { const was = this.artOwn; this.artOwn = w; if (w && was) this.refresh(); } if (a && this.openPanel?.key === 'artoffer' && a.by != null && a.by !== this.meSlot()) { this.closePanel(); this.toast(this.notMine('caller'), 'warn'); }   /* 789: a friend was quicker */ if (k !== this.artKey) { this.artKey = k; if (this.openPanel?.key === 'artoffer') { if (a) this.refresh(); else this.closePanel(); } } }   // Build 761: the bargain moved on, or they left
    if (key === this.haggleKey) return; this.haggleKey = key;
    let card = document.getElementById('haggle-card');
    if (!h && !c && !k) { card?.remove(); return; }
    if (!card) { card = el('div', 'haggle-card'); card.id = 'haggle-card'; document.getElementById('game').appendChild(card); }
    if (k) { card.innerHTML = ''; card.appendChild(el('div', 'haggle-say ao-card-say', `${esc(k.order.who)} would like a cake for ${esc(k.order.why)}.`)); const row = el('div', 'haggle-row'), b = el('button', 'small primary', 'Hear it'), no = el('button', 'small', 'Not for me'); b.onclick = () => this.openCakeAsk(); no.onclick = () => this.cz('cakeNo', [], r => { if (r?.msg) this.toastRes(r); }, 'S'); row.append(b, no); card.appendChild(row); return; }   // Build 836
    if (c) { card.innerHTML = ''; card.appendChild(el('div', 'haggle-say ao-card-say', `${esc(c.name)} ${c.buy ? `wants to buy ${esc(DL.titleOf(s, c.key))}` : DL.isGood(c.key) ? `has something to sell: ${esc(DL.titleOf(s, c.key).toLowerCase())}` : 'has a picture to sell'}.`)); const row = el('div', 'haggle-row'), b = el('button', 'small primary', 'Look at it'), no = el('button', 'small', 'Not for me'); b.onclick = () => this.openOffer(); if (c.buy) { b.textContent = `Hear the offer`; no.textContent = 'No deal'; } no.onclick = () => this.artDo('no'); row.append(b, no); card.appendChild(row); return; }   // Build 761
    const it = s.market.counter.slots.find(x => x && itemKey(x) === h.key);
    card.innerHTML = '';
    card.appendChild(el('div', 'haggle-say', esc(h.line)));
    card.appendChild(el('div', 'haggle-pat', `Patience <span class="rep-pips">${Array.from({ length: CONFIG.market.sell.patience[1] + S.knownPatience(this.state) }, (_, i) => `<i class="${i < h.patience ? 'on' : ''}"></i>`).join('')}</span> <span class="muted">· a greedy counter costs two</span>`));
    const tot = v => h.qty > 1 ? ` (${formatMoney(Math.round(v * h.qty * 100) / 100)} for ${h.qty})` : '';
    card.appendChild(el('div', 'muted', `${it ? esc(itemName(it, s.species)) : 'Your stock'} ×${h.qty} · your price ${formatMoney(h.tag)} each${tot(h.tag)} · they offer <b>${formatMoney(h.offer)}</b>${h.qty > 1 ? ' each' : ''}${tot(h.offer)}`));
    const row = el('div', 'haggle-row');
    const ac = el('button', 'small primary', `Accept ${formatMoney(h.offer)}`); ac.onclick = () => this.haggleDo('accept'); row.appendChild(ac);
    const sl = el('input'); sl.type = 'range'; sl.min = h.offer; sl.max = h.tag; sl.step = 0.01; sl.value = Math.round((h.offer + h.tag) / 2 * 100) / 100; sl.className = 'haggle-slider';
    const co = el('button', 'small', `Counter ${formatMoney(+sl.value)}`); sl.oninput = () => { co.innerHTML = `Counter ${formatMoney(+sl.value)}`; }; co.onclick = () => this.haggleDo('counter', +sl.value);
    row.appendChild(sl); row.appendChild(co);
    const no = el('button', 'small', 'No deal'); no.onclick = () => this.haggleDo('refuse'); row.appendChild(no);
    card.appendChild(row);
  }

  // Build 290: an answer to the shopper. A co-op guest's goes to the host, who gives it as them (words and coins to them)
  haggleDo(act, price) {
    const g = this.game, s = g.state; if (g.coop?.visiting) return g.coop.input('haggle', { act, price });
    { const no = this.notMine('haggle'); if (no) return g.ui.toast(no, 'warn'); }
    const r = act === 'accept' ? M.acceptOffer(s) : act === 'counter' ? M.counterOffer(s, +price) : M.refuseOffer(s);
    if (!r.ok) { g.ui.toastRes(r); return; } if (r.total) { g.sound.play('coins'); g.addFloat(r.float, s.player.x, s.player.y - 1.6, '#f6c453'); } g.ui.refresh();
  }

  // Build 313: a save slot in a line (whose farm, the season and day, the money), and its save downloaded as a file
  slotLine(i) {
    const f = slotRaw(i) && slotFarm(i); if (!f) return 'Empty'; if (f.broken) return 'A save this version cannot open';
    try { return `${f.player?.name || 'Your farm'} · ${S.seasonName(f)} ${S.seasonDay(f)} · day ${S.dayOf(f)} · ${formatMoney(f.money)}`; } catch { return `Slot ${i + 1}: a farm`; }
  }
  downloadSlot(i) {
    const g = this.game; if (i === activeSlot() && !g.title) g.save(); const raw = slotRaw(i); if (!raw) return this.toast('That slot is empty');
    const f = slotFarm(i), nm = String(f?.player?.name || 'farm').replace(/[^A-Za-z0-9-]+/g, '').toLowerCase() || 'farm', when = f?.broken ? '' : (() => { try { return `-${S.seasonName(f)}-${S.seasonDay(f)}`.toLowerCase(); } catch { return ''; } })();
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([raw], { type: 'text/plain' })); a.download = `farm-${nm}${when}.txt`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    this.toast('Saved to your downloads');
  }
  // The title screen (Build 117): the logo over the farm, and the choices. step: 'menu' | 'replace' | 'confirm' | 'name'
  showTitle(step = 'menu', slot = null) {
    const g = this.game, s = g.state, hasSave = g.title?.hasSave, me = activeSlot(), free = [...Array(SLOTS).keys()].find(i => !slotRaw(i));
    let root = document.getElementById('title');
    if (!root) { root = el('div'); root.id = 'title'; document.getElementById('game').appendChild(root); }
    root.innerHTML = ''; root.classList.remove('hidden');
    const col = el('div', 't-col'); root.appendChild(col);   // the sign and the menu stand together on the right; the scene keeps the left
    col.appendChild(el('div', 't-logo', 'FARM'));
    const box = el('div', 't-planks'); col.appendChild(box);   // Build 124: the choices hang from the sign on ropes, swaying
    const who = s.player.name ? esc(s.player.name) : 'Your farm';
    const where = `${S.seasonName(s)} ${S.seasonDay(s)} · day ${S.dayOf(s)} · ${formatMoney(s.money)}`;
    let n = 0;
    const btn = (label, cls, fn, to = box) => { const b = el('button', `t-plank ${cls || ''}`, `<span>${label}</span>`); b.style.animationDelay = `${-(n++ * 1.37) % 4}s`; b.onclick = () => { g.sound.unlock(); g.sound.play('ui'); fn(); }; to.appendChild(b); return b; };
    if (step === 'menu') {
      if (hasSave) { const c = btn('Continue', 't-main', () => g.continueFarm()); c.appendChild(el('div', 't-tag', `${who} · ${where}`)); }
      for (let i = 0; i < SLOTS; i++) { const f = i !== me && slotRaw(i) && slotFarm(i); if (!f) continue; const c = btn('Your other farm', 't-other', () => { if (g.playSlot(i)) g.continueFarm(); }); c.appendChild(el('div', 't-tag', esc(this.slotLine(i)))); }   // Build 313: the second slot
      btn('New farm', hasSave ? '' : 't-main', () => free !== undefined ? this.showTitle('name', free) : this.showTitle('replace'));
      const row = el('div', 't-row'); box.appendChild(row);
      btn('Model farm', 't-small', () => { location.search = '?demo'; }, row);
      btn('Co-op', 't-small', () => this.openCoop(), row);   // Build 279: join a friend's farm from here
      btn('Settings', 't-small', () => this.openSettings(), row);
      btn('Farm 101', 't-small', () => this.openGuide(), row);   // Build 646
    } else if (step === 'replace') {   // Build 313: both slots full: which farm the new one takes the place of
      box.appendChild(el('div', 't-note', `<b>Both save slots have a farm.</b><br>Pick the one the new farm replaces. You will be asked again before anything is lost.`));
      for (let i = 0; i < SLOTS; i++) { const c = btn(`Replace slot ${i + 1}`, '', () => this.showTitle('confirm', i)); c.appendChild(el('div', 't-tag', esc(this.slotLine(i)))); }
      btn('Back', 't-small', () => this.showTitle('menu'));
    } else if (step === 'confirm') {
      box.appendChild(el('div', 't-note', `<b>Replace this farm?</b><br>${esc(this.slotLine(slot))}<br><br>The new farm takes its slot and this one is gone from the title. Download its save first to keep it: Settings → Import brings it back.`));
      btn('Download its save', '', () => this.downloadSlot(slot));
      btn('Replace it', 't-danger', () => this.showTitle('name', slot));
      btn('Keep it', 't-small', () => this.showTitle('menu'));
    } else {
      const note = el('div', 't-note', '<b>What is your name?</b>'); box.appendChild(note);
      const inp = el('input'); inp.type = 'text'; inp.maxLength = 14; inp.className = 'label-name t-name'; inp.placeholder = 'your name'; note.appendChild(inp);
      const go = btn('Begin', 't-main', () => { const nm = inp.value.trim().replace(/\s+/g, ' ') || 'Farmer'; g.startNewFarm(nm, slot ?? me); });
      inp.onkeydown = e => { if (e.key === 'Enter') go.click(); };
      btn('Your farmer', 't-small', () => this.openLookMaker());   // Build 319: your look, before you begin
      btn('Back', 't-small', () => this.showTitle('menu'));
      let first = false; try { first = !localStorage.getItem('farm.look'); } catch {} if (first) setTimeout(() => this.openLookMaker(), 0); else setTimeout(() => inp.focus(), 0);
    }
  }
  // Build 118: the arrival's caption box and its Skip button
  caption(text) {
    let c = document.getElementById('caption');
    if (!c) { c = el('div'); c.id = 'caption'; document.getElementById('game').appendChild(c); }
    if (!text) { c.classList.remove('on'); return; }
    c.textContent = text; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
  }
  showSkip(fn) { document.getElementById('game')?.classList.add('cut'); let b = document.getElementById('skip'); if (!b) { b = el('button', null, 'Skip ▸'); b.id = 'skip'; document.getElementById('game').appendChild(b); } b.onclick = () => fn(); b.classList.remove('hidden'); }
  hideSkip() { const b = document.getElementById('skip'); if (b) b.classList.add('hidden'); document.getElementById('game')?.classList.remove('cut'); }
  hideTitle() { const root = document.getElementById('title'); if (root) root.classList.add('hidden'); }
  // Build 202: the stats panel, three tabs. What the farm has done, its crops one by one, and where the money came from.
  openStats() {
    const s = this.state, st = s.stats || {}, T = CONFIG.titles;
    const num = n => Math.round(n || 0).toLocaleString('en-US');
    const dist = m => m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`;
    const time = sec => { const m = Math.floor((sec || 0) / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
    this.statsTab = this.statsTab || 'general';
    this.show('Statistics', body => {
      const tabs = el('div', 'st-tabs');
      for (const [k, label] of [['general', 'General'], ['crops', 'Crops'], ...(s.kitchen?.on ? [['kitchen', 'Kitchen']] : []), ['animals', 'Animals'], ['daily', 'Daily'], ['money', 'Money']]) { const b = el('button', this.statsTab === k ? 'primary small' : 'small', label); b.onclick = () => { this.statsTab = k; this.refresh(); }; tabs.appendChild(b); }
      body.appendChild(tabs);
      const sec = t => body.appendChild(el('div', 'pc-sec', t));
      const row = (k, v, cls = '') => body.appendChild(el('div', 'pc-row st-row' + (cls ? ' ' + cls : ''), `<span>${k}</span><span>${v}</span>`));
      const since = st.since ? `Counted from build ${st.since}, when this panel came in.` : '';
      if (this.statsTab === 'general') {
        const life = s.lifetime || 0, at = T.filter(([min]) => life >= min).length - 1, next = T[at + 1];
        sec('Your title');
        body.appendChild(el('div', 'st-title', esc(T[at][1])));
        if (next) { const from = T[at][0], f = Math.max(0, Math.min(1, (life - from) / (next[0] - from)));
          body.appendChild(el('div', 'pc-row st-row', `<span><span class="ct-bar st-bar"><i class="done" style="width:${(f * 100).toFixed(1)}%"></i></span></span><span>${formatMoney(next[0] - life)} to ${esc(next[1])}</span>`)); }
        body.appendChild(el('div', 'pc-note', 'Titles come from lifetime sales: everything sold off the farm, by truck, stall or online. Spending never takes it back.'));
        sec('The farm');
        row('Days farmed', num(S.dayOf(s)));
        { const shed = S.shedsWorth(s); if (shed > 0) { row('The sheds tonight', formatMoney(shed)); body.appendChild(el('div', 'pc-note', 'The eggs the hens will lay and the milk the cows will give tonight, at the price they sell for: a bird or a cow counts only with grain to eat and grass to roam, and only as much as its nest or churn has room for.')); } }   // Build 631: from the HUD's In the ground line
        row('Time played', time(st.played));
        row('Walked', dist(st.walked));
        if (st.drove) row('Driven on the forklift', dist(st.drove));
        if (st.tended) row('Plants tended by hand', num(st.tended));   // Build 322
        if (st.co2 || st.co2In) { const sk = `${Math.floor((S.dayOf(s) - 1) / CONFIG.seasons.length)}`, out = st.co2 || 0, inn = st.co2In || 0, sOut = st.co2Season?.k === sk ? st.co2Season.kg : 0, sIn = st.co2InSeason?.k === sk ? st.co2InSeason.kg : 0, net = v => v >= 0 ? `${S.co2Text(v)} into the air` : `${S.co2Text(-v)} taken out`;   // Build 447: and what the crops took in
          sec('The air'); row('CO2 out (fuel, you and the animals)', S.co2Text(out)); row('Taken in by the crops you picked', S.co2Text(inn)); row('Net, all told', net(out - inn)); row('Net this season', net(sOut - sIn));
          body.appendChild(el('div', 'pc-note', `Fuel: a can is ${CONFIG.fuel.litres} litres of diesel, ${CONFIG.fuel.co2PerLitre} kg of CO2 a litre. Crops: what each took in as it grew, counted when picked (one left to rot gives it back). Eaten or composted, a crop's carbon goes back to the air in time: only trees and soil keep it for long.`)); }   // Build 349
        if (s.market?.lifetime?.trips) row('Trips to market', num(s.market.lifetime.trips));
        if (since) body.appendChild(el('div', 'pc-note', `Time and distance: ${since}`));
      } else if (this.statsTab === 'crops') {
        sec('All crops');
        row('Harvests', num(st.harvests));
        row('Crops sold', num(st.sold));
        if (st.picked) row('Picked by the pickers', num(st.picked));   // Build 797
        if (st.dried) row('Crops dried', num(st.dried));
        row('Crosses bred', num(st.breeds));
        row('Varieties discovered', num(st.discoveries));
        row('Species in the seed book', num(s.discovered?.length));
        if (st.stars) { const all = st.stars.reduce((a, v) => a + v, 0); sec('Picked, by stars'); st.stars.forEach((v, q) => { if (v) row(q ? '★'.repeat(q) : 'No star', `${num(v)} · ${Math.round(v / all * 100)}%`); }); body.appendChild(el('div', 'pc-note', 'Counted from build 797.')); }
        sec('Variety by variety');
        const list = Object.entries(st.crops || {}).filter(([id]) => s.species[id]).sort((a, b) => (b[1].harvested - a[1].harvested) || (b[1].sold - a[1].sold));
        if (!list.length) body.appendChild(el('div', 'muted', 'Nothing counted yet. Plant, harvest or sell a crop.'));
        else {
          const tb = el('table', 'st-table'); tb.innerHTML = '<tr><th>Variety</th><th>Planted</th><th>Harvested</th><th>Sold</th></tr>' +
            list.map(([id, c]) => { const sp = s.species[id]; return `<tr><td class="tier-${sp.tier}">${esc(sp.name)}</td><td>${num(c.planted)}</td><td>${num(c.harvested)}</td><td>${num(c.sold)}</td></tr>`; }).join('');
          body.appendChild(tb);
        }
        if (since) body.appendChild(el('div', 'pc-note', since));
      } else if (this.statsTab === 'kitchen') {   // Build 797
        const M = st.made || {}, W = { jam: 'Jam', bread: 'Bread', soup: 'Soup', pie: 'Pies', cheese: 'Cheese', icecream: 'Ice cream', butter: 'Butter', ale: 'Ale' }, sum = a => (a || []).reduce((x, v) => x + v, 0), kinds = Object.keys(W).filter(k => sum(M[k]) || S.soldOf(s, k));
        sec('Kind by kind');
        if (!kinds.length) body.appendChild(el('div', 'muted', 'Nothing yet. Cook something, and sell it.'));
        else { const tb = el('table', 'st-table'); tb.innerHTML = '<tr><th>Kind</th><th>Made</th><th>Sold, Good up</th><th>Price</th></tr>' + kinds.map(k => `<tr><td>${W[k]}</td><td>${M[k] ? num(sum(M[k])) : '-'}</td><td>${num(S.soldOf(s, k))}</td><td>${S.MASTERY_TYPES.includes(k) ? `×${S.masteryMult(s, k)}` : '-'}</td></tr>`).join(''); body.appendChild(tb); }
        const by = [0, 1, 2, 3, 4].map(g => Object.values(M).reduce((a, r) => a + (r[g] || 0), 0)), all = sum(by);
        if (all) { sec('Made, by grade'); for (let g = 4; g >= 0; g--) if (by[g]) row(S.GRADES[g].word, `${num(by[g])} · ${Math.round(by[g] / all * 100)}%`); }
        if (st.bestDish) row('Dearest made', `${esc(st.bestDish.name)} · ${formatMoney(st.bestDish.each)}`);
        if (st.bestVanNight) row('Most crates on the van in a night', num(st.bestVanNight));
        { const C = st.cheese || {}, shelf = S.caveShelves(s).flatMap(q => q.o.wheels).filter(S.isWheel), n = s.cheeseNo || 0;   // Build 821 (Cillian: a cheese statistic)
          if (n || shelf.length) { sec('Cheese'); row('Wheels made', num(n)); if (C.firm) row('Soft, medium, hard', C.firm.map(num).join(' · ')); if (C.made?.some(Boolean)) row('Best grade', S.GRADES[C.made.reduce((a, v, g) => v ? g : a, 0)].word);
            if (shelf.length) row('Ageing now', `${num(shelf.length)} · worth ${formatMoney(shelf.reduce((a, w) => a + S.wheelWorth(s, w), 0))}`); if (C.blued) row('Turned blue', num(C.blued)); if (C.oldest >= 1) row('Oldest taken off a shelf', `${Math.floor(C.oldest)} ${Math.floor(C.oldest) === 1 ? 'day' : 'days'}`); if (C.best) row('Dearest wheel', `${esc(C.best.name.replace(/ \([^)]*\)$/, ''))} · ${formatMoney(C.best.each)}`); if (C.eaten) row('Wedges eaten', num(C.eaten)); } }
        body.appendChild(el('div', 'pc-note', 'Made: jam, bread, soup and pies counted from build 797, cheese from 821.'));
      } else if (this.statsTab === 'animals') {
        const RC = s.races?.record, L = [['Eggs laid', st.eggs], ['Birds sold', st.birdsSold], ['Birds cut for meat', st.birdsCut], ['Bottles of milk', st.milk], ['Cattle sold', st.cattleSold], ['Cattle cut for meat', st.cattleCut], ['Fish sold', st.fishSold], ['Horses sold', st.horsesSold], ['Horses to the riding school', st.horsesSchooled]].filter(([, v]) => v);
        sec('Your animals'); for (const [k, v] of L) row(k, num(v)); if (!L.length) body.appendChild(el('div', 'muted', 'Nothing counted yet.'));
        if (RC?.runs) { sec('At the races'); row('Races run', num(RC.runs)); row('Won', `${num(RC.wins)} · ${Math.round(RC.wins / RC.runs * 100)}%`); row('Placed', num(RC.places)); row('Purses', formatMoney(RC.won)); }
        body.appendChild(el('div', 'pc-note', 'Eggs and milk are counted from build 797.'));
      } else if (this.statsTab === 'daily') this.dailyGraph(body, sec, row);   // Build 823
      else {
        const inc = st.income || {};
        sec('Lifetime sales');
        row('<b>All told</b>', `<b>${formatMoney(s.lifetime || 0)}</b>`);
        // Build 797: every way of selling, the biggest first, with its share: it adds up to the total
        { const W = { truck: s.truck ? 'By the cart and the truck' : 'By the cart', stall: 'At your stall', kitchen: "By the grocer's van", shop: 'Online', train: 'By train', icecream: 'Ice cream', butcher: 'At the butcher', fish: 'At the fish market', art: 'From the pawnshop', cakes: 'Cakes made to order', races: 'Race purses', bets: 'Bets at the races', contracts: 'From old contracts' }, all = s.lifetime || 0, L = Object.entries(inc).filter(([k, v]) => v > 0 && W[k]).sort((a, b) => b[1] - a[1]), rest = all - L.reduce((a, [, v]) => a + v, 0);
          for (const [k, v] of L) row(W[k], `${formatMoney(v)} · ${Math.round(v / Math.max(1, all) * 100)}%`); if (rest > Math.max(1, all * 0.005)) row('Not told apart (older builds)', formatMoney(rest)); }
        if (st.bestTruckNight || st.bestTrain) { sec('Best nights'); if (st.bestTruckNight) row('Most crops on the truck in a night', num(st.bestTruckNight)); if (st.bestTrain) row('Most crates on one train', num(st.bestTrain)); }
        const m = s.market;
        if (m?.lifetime?.sold) { sec('Your stall'); row('Crops sold', num(m.lifetime.sold)); row('Takings', formatMoney(m.lifetime.money)); }
        const cz = m?.cellar?.lifetime;
        if (cz?.staked) { const net = cz.won - cz.staked; sec('The Root Cellar'); row('Staked', formatMoney(cz.staked)); row('Won back', formatMoney(cz.won)); row(net >= 0 ? 'Up' : 'Down', formatMoney(Math.abs(net)), net >= 0 ? 'st-up' : 'st-down');
          body.appendChild(el('div', 'pc-note', 'Casino winnings are not sales: they never count toward your title.')); }
      }
    }, 'stats');
  }
  // Build 823 (Cillian: your daily selling as a graph): a bar a day, point at one for where it came from. Only elements and styles, so a guest's copy works too
  dailyGraph(body, sec, row) {
    const s = this.state, L = dailySales(s), by = new Map(L.map(e => [e.d, e])), now = salesDay(s), span = this.dailySpan || 28, SL = CONFIG.seasons.length, v = d => by.get(d)?.v || 0, sum = (a, b) => { let t = 0; for (let d = a; d <= b; d++) t += v(d); return t; };
    const when = d => { const q = { minutes: (d - 1) * 1440 }; return `${S.seasonName(q)} ${S.seasonDay(q)}`; }, W = { truck: 'Truck', stall: 'Stall', kitchen: "Grocer's van", shop: 'Online', train: 'Train', icecream: 'Ice cream', butcher: 'Butcher', fish: 'Fish market', art: 'Pawnshop', cakes: 'Cakes', races: 'Race purses', bets: 'Bets', contracts: 'Contracts' };
    row('Today so far', formatMoney(v(now))); const best = L.reduce((a, e) => !a || e.v > a.v ? e : a, null); if (best) row('Best day', `${formatMoney(best.v)} · ${when(best.d)}`);
    { const a = sum(now - 7, now - 1), b = sum(now - 14, now - 8); if (a > 0) row('Last 7 days', `${formatMoney(a / Math.min(7, Math.max(1, now - 1)))} a day${b > 0 && now > 14 && by.has(now - 14) ? ` · ${a >= b ? 'up' : 'down'} ${Math.round(Math.abs(a / b - 1) * 100)}%` : ''}`); }
    const tabs = el('div', 'st-tabs dg-tabs'); for (const [n, w] of [[7, '7 days'], [SL * 4, 'A year'], [DAILY_KEEP, 'All']]) { const b = el('button', span === n ? 'primary small' : 'small', w); b.onclick = () => { this.dailySpan = n; this.refresh(); }; tabs.appendChild(b); } body.appendChild(tabs);
    if (!L.length) { body.appendChild(el('div', 'muted', 'Nothing sold yet. The first sale starts the graph.')); return; }
    const from = Math.max(1, Math.min(now - Math.min(7, span) + 1, span === DAILY_KEEP ? L[0].d : now - span + 1)), n = Math.max(7, now - from + 1), top = Math.max(1, ...Array.from({ length: n }, (_, i) => v(from + i))), p = 10 ** Math.floor(Math.log10(top)), hi = [1, 2, 3, 4, 5, 6, 8, 10].map(k => k * p).find(k => k >= top);
    const g = el('div', 'dg' + (n > 40 ? ' thin' : '')); g.innerHTML = [1, 0.5, 0].map(f => `<i class="dg-line" style="bottom:${f * 100}%"><em>${f ? formatMoney(hi * f) : '$0'}</em></i>`).join('');
    const bars = el('div', 'dg-bars'); for (let i = 0; i < n; i++) { const d = from + i, e = by.get(d), sd = S.seasonDay({ minutes: (d - 1) * 1440 }), c = el('div', 'dg-day' + (d === now ? ' now' : '') + (d > now ? ' off' : '') + (i > n * 0.55 ? ' left' : '') + (sd === 1 && i ? ' turn' : ''));
      const parts = Object.entries(e?.by || {}).sort((a, b) => b[1] - a[1]); if (d <= now) c.innerHTML = `<b style="height:${e ? Math.max(1, e.v / hi * 100).toFixed(1) : 0}%"></b><span class="dg-tip"><b>${when(d)}${d === now ? ', so far' : ''}</b><u>${formatMoney(e?.v || 0)}</u>${e?.part ? '<s>Truck, van and online</s>' : parts.slice(0, 5).map(([k, q]) => `<s>${W[k] || esc(k)} <q>${formatMoney(q)}</q></s>`).join('')}</span>`;
      const lab = n <= 7 ? when(d).replace(/^(\w{3})\w*/, '$1') : sd === 1 || !i ? (n <= 40 ? (i || SL - sd >= 3 ? S.seasonName({ minutes: (d - 1) * 1440 }) : '') : (d - 1) % (SL * 4) === 0 ? `Year ${(d - 1) / (SL * 4) + 1}` : '') : ''; if (lab) c.appendChild(el('small', '', lab)); bars.appendChild(c); }
    g.appendChild(bars); body.appendChild(g);
    body.appendChild(el('div', 'pc-note', `Point at a day to see where its money came from. The night's trucks count for the day they were loaded.${L.some(e => e.part) ? ' The first few days are from the old ledger: truck, van and online only.' : ''}`));
  }
  // Build 319: make your farmer. A big preview turning and walking, and arrows for each part; Random rolls them all. Saved in
  // this browser (not the farm), so it is you on every farm and in co-op. then: what to do on Done (back to the Co-op panel).
  openLookMaker(then = null) {
    const g = this.game, C = g.coop, NAMES = { skin: 'Skin', hair: 'Hair colour', style: 'Hair', hat: 'Hat', hatCol: 'Hat colour', shirt: 'Shirt', bib: 'Overalls', face: 'Face' };
    const WORDS = { style: ['Short', 'Long', 'Ponytail', 'Bun', 'Spiky', 'Bald', 'Bob', 'Side braid', 'Waves', 'Curls'], face: ['Plain', 'Big eyes', 'Blush', 'Big eyes, blush'], hat: ['Straw hat', 'Cap', 'Beanie', 'Bandana', 'No hat', 'Santa hat'] }, count = k => LOOK_PARTS[k].length - (festive() ? 0 : LOOK_SEASONAL[k] || 0);   // Build 628: the Christmas parts at the end of a row, in season
    let parts = partsOfLook(C ? C.myLook : 0);
    const apply = () => { const code = lookCode(parts); if (C) C.setLook(code); else { try { localStorage.setItem('farm.look', code); } catch {} } };
    this.show('Your farmer', body => {
      const wrap = el('div', 'lm-wrap'), cv = document.createElement('canvas'); cv.width = 16 * 6; cv.height = 22 * 6; cv.className = 'lm-preview'; wrap.appendChild(cv);
      const rows = el('div', 'lm-rows'); wrap.appendChild(rows); body.appendChild(wrap);
      const draw = () => { const ctx = cv.getContext('2d'), t = performance.now() / 1000, dir = ['down', 'right', 'up', 'left'][Math.floor(t / 1.6) % 4], fr = Math.floor(t * 6) % 4; ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(farmerSprite(lookCode(parts), dir, fr), 0, 0, cv.width, cv.height); if (cv.isConnected) requestAnimationFrame(draw); };
      requestAnimationFrame(draw);
      const fill = () => { rows.innerHTML = '';
        for (const k of LOOK_ORDER) { if (k === 'hatCol' && LOOK_PARTS.hat[parts.hat] === 'none') continue;
          const r = el('div', 'lm-row'), n = count(k), v = parts[k], col = Array.isArray(LOOK_PARTS[k][v]) ? LOOK_PARTS[k][v][0] : k === 'hair' ? LOOK_PARTS.hair[v] : null;
          const arrow = (d, t) => { const b = el('button', 'coop-arrow', t); b.onclick = () => { parts[k] = (parts[k] + d + n) % n; apply(); fill(); g.sound.play('ui'); }; return b; };
          r.appendChild(el('span', 'lm-name', NAMES[k])); r.appendChild(arrow(-1, '◀'));
          r.appendChild(el('span', 'lm-val', col ? `<i style="background:${col}"></i>${Array.isArray(LOOK_PARTS[k][v]) && LOOK_PARTS[k][v][3] ? esc(LOOK_PARTS[k][v][3]) : `${v + 1} / ${n}`}` : esc(WORDS[k][v]))); r.appendChild(arrow(1, '▶')); rows.appendChild(r); } };
      fill();
      const bar = el('div', 'coop-row');
      const rnd = el('button', 'small', 'Random'); rnd.onclick = () => { for (const k of LOOK_ORDER) parts[k] = Math.floor(Math.random() * count(k)); apply(); fill(); g.sound.play('ui'); }; bar.appendChild(rnd);
      const done = el('button', 'primary', 'Done'); done.onclick = () => { apply(); this.closePanel(); then?.(); }; bar.appendChild(done);
      body.appendChild(bar); body.appendChild(el('div', 'pc-note', 'Kept in this browser: you look like this on every farm, and to friends in co-op.'));
      if (festive()) body.appendChild(el('div', 'pc-note', 'Christmas: a Santa hat at the end of the Hat row and two jumpers at the end of the Shirt row. Yours to keep after, until you change it.'));
    }, 'look');
  }
  // Build 327: the coop: its hens (pick one up to carry her), room to roam, the grain in the feeders near it, the nest
  openHenhouse(x, y) {
    const s = this.state, g = this.game, HC = CONFIG.hens, o = s.world.tiles[y * s.world.w + x]?.obj; if (o?.kind !== 'coop') return;
    const done = (r, snd = 'ui') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
    this.show('Coop', body => {
      const v = S.coopView(s, x, y);
      { const G = S.guardOf(s, x, y), need = v.need || v.hens * HC.room, short = v.happy < v.hens;   /* Build 562: the coop at a glance in stat boxes, its warnings under them, the rest behind the ? */
        this.uiStats(body, [[`${v.hens} / ${HC.perCoop}`, 'birds'], [`${v.room} / ${need}`, 'grass tiles', short ? 'warn' : ''], [v.feed ? `${v.feed}` : 'None', v.feed && v.hens ? `grain · ${v.nights} ${v.nights === 1 ? 'night' : 'nights'}` : 'grain', v.feed ? '' : 'warn'], G.hens ? [G.safe ? 'Safe' : 'Fox', 'guard', G.safe ? 'good' : 'warn'] : [v.sitting ? `${v.sitting} ${v.sitting === 1 ? 'night' : 'nights'}` : v.rooster ? 'Yes' : 'No', 'chicks']]);
        if (v.happy < v.hens) body.appendChild(el('div', 'pc-note warn', v.shared ? `Short of grass: ${HC.room === 1 ? 'a tile' : HC.room + ' tiles'} a bird for all ${v.penBirds} sharing it, and the coops set down first fill up first. More grass, or fewer birds.` : `${HC.room === 1 ? 'A tile' : HC.room + ' tiles'} of open grass a bird, within ${HC.radius} of the coop: no beds, crops, machines, belts or paths on them. Or fence off a pen: the birds share all the grass inside.`));   // Build 467: a pen's shortfall said as the pen's
        if (v.hens && !v.feed) body.appendChild(el('div', 'pc-note warn', 'No grain: the birds go hungry tonight. Click the coop with grain, or set a feeder by it: either is enough.'));
        if (G.hens && !G.safe) body.appendChild(el('div', 'pc-note warn', `No guard: some nights a fox raids the nest and takes up to ${HC.fox.take} eggs. A rooster for every ${HC.fox.perRooster} hens keeps it off.`));
        if (G.hens && o.fox?.day === S.henDay(s)) body.appendChild(el('div', 'pc-note warn', o.fox.n ? `A fox raided this nest last night and took ${o.fox.n} ${o.fox.n === 1 ? 'egg' : 'eggs'}.` : 'A fox prowled round last night, but the nest was empty.'));
        const r = el('div', 'coop-row'), b = el('button', 'small', 'Show on the farm'); b.title = 'Close this and colour their ground on the farm: green they can use, red is in the way'; b.onclick = () => { if (g.guest) g.guest.link.send({ t: 'ground', x, y }); else g.coopShow = { x, y, until: performance.now() + 9000 }; this.closePanel(); }; r.appendChild(b); body.appendChild(r); }
      body.appendChild(el('div', 'pc-sec', `Birds · ${v.hens} / ${HC.perCoop}${v.hens ? ' · click a picture to find one' : ''}`));    /* Build 634 */
      const row = el('div', 'hen-row by3'); if (!v.hens) row.appendChild(this.uiEmpty('No birds yet: hens and roosters come from the catalogue. Click the coop with one to move it in.'));
      o.hens.forEach((hen, i) => { const card = el('div', 'hen-card'), cv = document.createElement('canvas'); cv.width = 15; cv.height = 16; const cx = cv.getContext('2d'), img = hen.chick ? chickSprite(0, birdKey(hen)) : S.isRooster(hen) ? roosterSprite(birdKey(hen), 0) : henSprite(birdKey(hen), 0); cx.imageSmoothingEnabled = false; cx.drawImage(img, Math.floor((15 - img.width) / 2), 16 - img.height); card.appendChild(cv); cv.className = 'find'; cv.title = `Click to find ${hen.chick ? 'it' : S.isRooster(hen) ? 'him' : 'her'} on the farm`; cv.onclick = () => { g.findAnimal = { kind: 'hen', x, y, i: i, until: performance.now() + 9000 }; this.closePanel(); };   /* Build 634: an arrow over that one for nine seconds */   // Build 332: hens, roosters, chicks
        card.appendChild(el('div', 'hen-name', `${S.featherName(hen)} ${S.birdWord(s, hen).toLowerCase()}`)); card.appendChild(el('div', 'hen-tag', `${S.birdKg(hen)} kg · ${S.birdAge(s, hen)} ${S.birdAge(s, hen) === 1 ? 'day' : 'days'}${hen.chick ? '' : ' · ' + S.meatBand(S.birdBand(hen)).name}${hen.chick || S.isRooster(hen) ? '' : ` · lays ${Math.round(S.layOf(hen) * 100)}%`}${hen.gift === 'gold' ? ` · ${HC.gift.gold} eggs at a time` : hen.gift === 'brood' ? ` · sits on up to ${HC.gift.clutch}` : ''}`));   // Build 337 (Build 442: what a rare one does)
        if (S.parentsLine(hen)) card.title = S.parentsLine(hen);   // Build 333: and how well fed
        if (!hen.chick) { const bs = el('div', 'hen-btns'), b = el('button', 'small', 'Into the crate'); b.title = 'Into the crate in your arms (four to a crate): for another coop, the barrow or the butcher'; b.onclick = () => this.cz('pickHen', [x, y, i, true], r => done(r, 'pickup'), 'S'); bs.appendChild(b); card.appendChild(bs); }   // Build 336
        row.appendChild(card); });
      body.appendChild(row);
      const hi = s.inventory.slots.findIndex(it => it?.kind === 'hen' || it?.kind === 'rooster'); if (hi >= 0 && v.hens < HC.perCoop) { const r = el('div', 'coop-row'), b = el('button', 'primary small', `Move in the ${s.inventory.slots[hi].kind} you carry`); b.onclick = () => this.cz('addHen', [hi, x, y], r2 => done(r2), 'S'); r.appendChild(b); body.appendChild(r); }
      if (S.carriedBirds(s).length) { const r = el('div', 'coop-row'), b = el('button', 'primary small', `Let in the ${S.carriedBirds(s).length} in your crate`); b.onclick = () => this.cz('releaseBirds', [x, y], r2 => done(r2, 'drop'), 'S'); r.appendChild(b); body.appendChild(r); }
      body.appendChild(el('div', 'pc-sec', `The nest · ${v.eggs} / ${HC.nestHolds}`));
      const nest = el('div', 'pslots'); if (!o.eggs.length) nest.appendChild(this.pslot(null, s.species, { hint: 'empty' })); o.eggs.forEach((e, k) => { const sl = this.pslot({ kind: 'egg', species: e.species, q: e.q || 0, qty: e.qty }, s.species, { hover: true }); sl.title = 'Click: take one · Shift-click: take them all'; sl.dataset.hold = 1; sl.onclick = ev => this.cz('takeEgg', [x, y, k, ev.shiftKey], r2 => done(r2, 'pickup'), 'S'); nest.appendChild(sl); });   // Build 470: one at a time
      if (o.sitting) { const left = Math.max(1, HC.hatchNights - (o.sitting.nights || 0)), sl = this.pslot({ kind: 'egg', species: o.sitting.species, q: o.sitting.q || 0, qty: o.sitting.n || 1 }, s.species, { cls: 'hatching' }); sl.title = 'Under the sitting hen: hers, they can\'t be taken'; sl.appendChild(el('div', 'hatch-tag', `hatching · ${left} ${left === 1 ? 'night' : 'nights'}`)); nest.appendChild(sl); }   // Build 434: the egg she sits on, shown and locked
      body.appendChild(nest);
      if (o.sitting) body.appendChild(el('div', 'pc-note', `Under the sitting hen: ${(o.sitting.n || 1) > 1 ? `${o.sitting.n} eggs (the first ${esc(s.species[o.sitting.species]?.name || 'grain')}-fed)` : `a ${esc(s.species[o.sitting.species]?.name || 'grain')}-fed egg`}, ${Math.max(1, HC.hatchNights - (o.sitting.nights || 0))} ${HC.hatchNights - (o.sitting.nights || 0) === 1 ? 'night' : 'nights'} to hatch. ${(o.sitting.n || 1) > 1 ? 'They are hers' : 'It is hers'}, not in the nest: taking eggs never takes ${(o.sitting.n || 1) > 1 ? 'them' : 'it'}.`));   // Build 433: which egg is hatching, and how to let them breed
      else if (v.rooster) body.appendChild(el('div', 'pc-note', 'Want chicks? Leave an egg in the nest overnight, and a hen may sit on it.'));
      if (v.eggs) { const r = el('div', 'coop-row'), b = el('button', 'primary small', 'Take the eggs'); b.onclick = () => this.cz('takeEggs', [x, y], r2 => done(r2, 'pickup'), 'S'); r.appendChild(b); body.appendChild(r); }
      this.help(`Every bird eats a grain a night. A hen lays an egg named for it, worth ${HC.eggMult}× that grain, on her share of nights (her laying gene; less past ${HC.layDays} days). A chick has its mother's or its father's feathers (a touch of the other's, or speckled with both) and lays about as well as its parents. Now and then a hen chick is a golden hen (${HC.gift.gold} eggs a night) or a silkie (sits on up to ${HC.gift.clutch} eggs at once); neither passes it on. With a grown rooster roaming with them, now and then a hen sits on an egg for ${HC.hatchNights} nights instead, and the chick, a hen or a rooster, is grown ${HC.growNights} nights later. Picked up, birds go in a crate in your arms, four to a crate: let them into another coop, set the crate in the barrow (six crates), or take it to the butcher at the market.<br><br>Grain, two ways, one is enough: the coop's own dish holds ${HC.dishHolds} and is filled by clicking the coop with grain; a feeder within ${HC.feedReach} tiles feeds the coop too, holds more, and a belt can fill it. The birds eat the dish first.<br><br>Click a picture to find that animal on the farm: an arrow marks it for a few seconds.`);   /* Build 562 */
    }, 'henhouse');
  }
  // Build 435: a cheese shelf in the cave: its wheels (how long each has aged, what it would fetch now), take one,
  // or set one of yours on it
  // Build 657: a full cask on the ground: what it is, and tap it or pick it up. An empty one is picked up by the click itself
  openCask(x, y) {
    const s = this.state, g = this.game, c = s.world.tiles[y * s.world.w + x]?.obj; if (!S.caskFull(c)) return;
    const done = (r, snd = 'ui') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.closePanel(); };
    this.show('Cask', body => {
      const top = el('div', 'kt-top'); top.appendChild(this.stationArt(() => caskIcon(c.colours))); { const st = el('div', 'grow'); top.appendChild(st); this.uiStats(st, [[c.bottles, 'bottles in it'], [formatMoney(S.caskWorth(s, c)), 'a bottle now'], [`${Math.floor(S.caskDays(s, c))}d`, S.caskWords(s, c)]]); } body.appendChild(top);
      { const st = S.caskStage(s, c), col = { common: '#4d4d4d', uncommon: '#3f7a1f', rare: '#2a5f9a', epic: '#7a2a9a', legendary: '#a86a00' }[S.STAGE_TIER[st]], h = el('div', 'cask-name', `<span style="color:${col}">${esc(c.name)}</span><span class="age-chip${st === 'reserve' ? ' age-reserve' : ''}" style="background:${col}">${st.toUpperCase()}</span>`);   /* 697: readable, the chip carries the stage */ body.appendChild(h); }   /* Build 695: the stage on the cask's card */ body.appendChild(el('div', 'muted', S.caskClimbs(c) ? 'Wine and strong ale keep gaining past their best, slowly, for months. It conditions only on a cave shelf.' : 'It conditions only on a cave shelf.')); body.appendChild(el('div', 'muted', 'Tapped, its bottles go into your pockets and the cask is empty again, yours to fill. The racecourse bar buys it whole and hands it back.'));
      const r = el('div', 'coop-row'); const b1 = el('button', 'primary small', `Tap it · ${c.bottles} bottles`); b1.onclick = () => done(S.caskBottle(s, x, y), 'pickup'); r.appendChild(b1); const b2 = el('button', 'small', 'Pick it up'); b2.onclick = () => done(S.pickUpThing(s, x, y), 'pickup'); r.appendChild(b2); body.appendChild(r);
    }, 'cask');
  }
  openCaveShelf(x, y) {
    const s = this.state, g = this.game, o = S.shelfAt(s, x, y); if (!o) return;
    const done = (r, snd = 'ui') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
    this.show('Cave shelf', body => {
      body.appendChild(el('div', 'pc-sec', `On the shelf · ${o.wheels.filter(Boolean).length} / ${CONFIG.cave.shelfHolds}`));
      const row = el('div', 'pslots'); o.wheels.forEach((wl, i) => { const sl = this.pslot(wl, s.species, { hint: 'empty', hover: !!wl }); if (wl) { sl.title = 'Take it'; sl.onclick = () => done(S.shelfTake(s, x, y, i), 'pickup'); if (S.isCask(wl)) { const d = S.caskDays(s, wl); sl.appendChild(el('div', 'hatch-tag', S.caskFull(wl) ? `${Math.floor(d)}d · ${wl.bottles} × ${formatMoney(S.caskWorth(s, wl))}` : 'empty')); sl.title = S.caskFull(wl) ? `${wl.name}: ${S.caskWords(s, wl)} · ${wl.bottles} bottles at ${formatMoney(S.caskWorth(s, wl))}. Click to take the cask into your arms; the button below taps it` : 'An empty cask. Click to take it'; } else { const d = S.wheelDays(s, wl); sl.appendChild(el('div', 'hatch-tag', `${Math.floor(d)}d · ${formatMoney(Math.round(S.wheelWorth(s, wl)))}`)); sl.title = `${S.wheelAgeWords(s, wl)} · ${formatMoney(S.wheelWorth(s, wl))} now. Click to take it`; } } row.appendChild(sl); }); body.appendChild(row);   // Build 437: a short tag, so the wheel shows
      { const casks = o.wheels.map((wl, i) => [wl, i]).filter(([wl]) => S.caskFull(wl)); if (casks.length) { const r = el('div', 'coop-row'); for (const [wl, i] of casks) { const b = el('button', 'small', `Tap ${wl.name} · ${wl.bottles} bottles`); b.title = `${S.caskWords(s, wl)}: ${formatMoney(S.caskWorth(s, wl))} a bottle now. The empty cask stays on the shelf`; b.onclick = () => done(S.shelfBottle(s, x, y, i), 'pickup'); r.appendChild(b); } body.appendChild(r); } }   /* Build 657 */
      if (s.carrying === 'thing' && S.isCask(s.carriedThing)) { const b = el('button', 'primary small', 'Set the cask on this shelf'); b.onclick = () => done(S.shelfPutCask(s, x, y), 'drop'); body.appendChild(b); }
      this.pocketGrid(body, 'Your wheels · click one to set it on the shelf', it => S.isWheel(it), i => done(S.shelfPut(s, x, y, i), 'drop'), 'No wheels in your pockets: wheels come from the cheese vat. A cask goes on from your arms: carry it here and click the shelf.');
      body.appendChild(el('div', 'pc-note', `A wheel ages while it sits on a shelf down here, and is worth more as it does, up to its best: a soft cheese in a few days, a hard one in a couple of weeks. Now and then one turns blue. A cask of ale conditions the same way: small beer in ${CONFIG.brew.cask.peak.small} days, ale in ${CONFIG.brew.cask.peak.session}, strong ale in ${CONFIG.brew.cask.peak.strong}, up to ${CONFIG.brew.cask.peakMult}× a bottle; off before a day it is flat.`));
    }, 'cshelf');
  }
  // Build 435: digging another room: one for each land deed, each dearer
  openCaveDig() {
    const s = this.state, g = this.game, K = s.cave; if (!K?.open) return;
    this.show('Dig another room', body => {
      const free = S.roomsFree(s), price = S.digPrice(s);
      body.appendChild(el('div', 'pc-row', `<span>Rooms dug</span><span>${S.roomsDug(s)}</span>`));
      body.appendChild(el('div', 'pc-row', `<span>Land deeds that open one</span><span>${free} free (${S.deedsOwned(s)} owned)</span>`));
      if (K.dig) body.appendChild(el('div', 'pc-note', `Being dug: ready on day ${K.dig.ready}.`));
      else if (!free) body.appendChild(el('div', 'pc-note', 'Each land deed you own takes in the ground under it: buy another plot, and another room can be dug down here.'));
      else { const b = el('button', 'primary', `Dig it · ${formatMoney(price)} · ${CONFIG.cave.digDays} ${CONFIG.cave.digDays === 1 ? 'day' : 'days'}`); b.disabled = s.money < price; b.onclick = () => { const r = S.digRoom(s); if (r.msg) this.toastRes(r); if (r.ok) { g.sound.play('buy'); g.save(); } this.refresh(); }; body.appendChild(b);
        body.appendChild(el('div', 'pc-note', `A room ${CONFIG.cave.shelvesPerRoom === 1 ? 'with a shelf' : `with ${CONFIG.cave.shelvesPerRoom} shelves`} (${CONFIG.cave.shelvesPerRoom * CONFIG.cave.shelfHolds} wheels), through a propped opening east.`)); }
    }, 'cdig');
  }
  // Build 360: the barn: its cattle, room to graze, grain, calves and the churn
  // Build 485: the bookie's booth: a bet to win on any horse in a race not yet run, at the board's odds
  openBookie() {
    // Build 492: one race at a time (tabs), the odds as the board writes them everywhere, the form as words, your bets
    // on a line of their own with what they bring back, the horse you backed marked
    const s = this.state, g = this.game;
    this.show('The tote', body => {
      const M = RA.meeting(s), on = RA.meetingOn(s), open = M.filter(r => !r.ran); if (!M.some(r => r.id === this.toteTab)) this.toteTab = (open[0] || M[0])?.id;   // Build 828: read afresh each time it is drawn: the first bet on a race did not show until it was opened again
      this.help(`"To win, at the odds on the board. Paid on the winner when the race is run: at its hour, whether you are there or not." Up to ${CONFIG.races.betsPerRace} bets a race. The price is the board's: 5/1 pays five on the stake, and the stake back. Form is her last runs, newest last; the going is the ground today.`, ['racing', 'machine']);   /* Build 563 */
      if (!RA.ownsHorse(s)) { body.appendChild(el('div', 'pc-note warn', `"Owners only at this window." Bets are laid once you have a horse of your own${(s.lifetime || 0) < CONFIG.horses.gate ? `: stables come into the catalogue once the farm has sold ${formatMoney(CONFIG.horses.gate)} (so far ${formatMoney(s.lifetime || 0)})` : ': a stable and a horse are in the catalogue'}. The stand is open to all: take a seat and watch.`)); return; }   // Build 496
      if (!on) { body.appendChild(el('div', 'pc-note warn', `No meeting today: the book opens ${RA.nextMeetingIn(s) === 1 ? 'tomorrow' : `in ${RA.nextMeetingIn(s)} days`}.`)); return; }
      { const row = el('div', 'coop-tabs'); for (const r of M) { const b = el('button', (this.toteTab === r.id ? 'primary ' : '') + 'small', `${r.name}${r.ran ? ' (run)' : r.bets.length ? ` (${r.bets.length})` : ''}`); b.onclick = () => { this.toteTab = r.id; this.refresh(); }; row.appendChild(b); } body.appendChild(row); }
      const r = M.find(q => q.id === this.toteTab); if (!r) return;
      body.appendChild(el('div', 'pc-sec', `Race ${RA.raceNo(s, r.id)} of ${M.length} · ${r.when} · ${r.name} · ${r.len} lengths · ${r.going} · purse ${formatMoney(r.purse)}`));
      if (r.bets.length) { const wrap = el('div', 'rc-slips'); for (const b of r.bets) { const f = r.field.find(q => q.id === b.ref) || (r.yours?.id === b.ref ? r.yours : null); wrap.appendChild(el('div', 'rc-slip', `<b>${formatMoney(b.stake)}</b> on <b>${esc(b.name)}</b> at ${RA.oddsText(b.odds)} · <span class="muted">${formatMoney(b.stake * (b.odds + 1))} ${f ? 'back if she wins' : 'back if she wins; the stake back if she does not run'}</span>`)); } body.appendChild(wrap); }
      if (r.ran) { body.appendChild(el('div', 'muted', 'Run. Bets on it are settled.')); return; }
      const full = r.bets.length >= CONFIG.races.betsPerRace; if (full) body.appendChild(el('div', 'muted', `${CONFIG.races.betsPerRace} bets laid on this race: the limit.`));
      const bets = el('div', 'rc-bets'); [...(r.yours ? [[r.yours, -1]] : []), ...r.field.map((f, k) => [f, k])].forEach(([f, fi]) => { const mine = r.bets.some(b => b.ref === f.id), line = el('div', 'rc-bet' + (mine ? ' mine' : '') + (f.own ? ' own' : ''));
        { const nm = el('span', 'rc-name', `${mine ? '★ ' : ''}${esc(f.name)} <small>${esc(f.stable.name)}</small>`); nm.title = `${f.stable.name}${f.form.length ? ' · form ' + RA.formWord(f.form) : ''}`; line.appendChild(nm); const od = el('b', 'rc-odds', f.odds); od.title = `${f.odds}: ${RA.paysWord(f.oddsNum)} on the stake`; line.appendChild(od); line.appendChild(el('small', 'rc-pays', RA.paysWord(f.oddsNum).replace('pays ', ''))); }   /* Build 531: the price and what it pays outside the name, which is the part that shrinks */
        CONFIG.races.stakes.forEach((st, si) => { const b = el('button', 'small', formatMoney(st)); b.disabled = s.money < st || full; b.title = `${formatMoney(st)} on ${f.name} to win at ${f.odds}: ${formatMoney(st * (f.oddsNum + 1))} back`; b.onclick = () => this.cz('placeBet', [M.indexOf(r), fi, si], r2 => { if (r2?.msg) this.toastRes(r2); if (r2?.ok) { g.sound.play('coin'); g.save(); } this.refresh(); }, 'S'); line.appendChild(b); }); bets.appendChild(line); }); body.appendChild(bets);
      body.appendChild(el('div', 'muted', `${r.yours ? '' : 'Enter a horse of yours at the office and she is on this list too. '}Odds are a price, not a tip: the short ones win more often, and pay less.`));
    }, 'bookie');
  }
  // Build 485: pies and ale for the crowd (499: the bar sells one thing, a mug of ale, as an item in your pocket: drink it where you like)
  openSnacks() {
    const s = this.state, g = this.game, A = CRc.COURSE.ale, have = s.inventory.slots.filter(it => it?.kind === 'ale').reduce((a, it) => a + (it.qty || 1), 0);
    this.show('The bar', body => {
      this.help('"A bottle of ale, drawn from the barrel. Take it to your seat." Hold the bottle and click yourself to drink; a few make you tipsy, and you wander.');   /* Build 563 */
      const row = el('div', 'cat-row afford'); row.appendChild(itemIcon({ kind: 'ale', qty: 1 }, s.species, 40));
      row.appendChild(el('div', 'grow', `<div class="cat-head-line"><b>A bottle of ale</b></div><div class="muted">A long drink and a bite: +${A.thirst} thirst, +${A.food} food. Hold it and click yourself to drink.</div>`)); row.appendChild(el('div', 'cat-price', formatMoney(A.price)));
      const b = el('button', 'primary', 'Take one'); b.disabled = s.money < A.price; b.onclick = () => this.cz('buyAle', [], r => { if (r?.msg) this.toastRes(r); if (r?.ok) { this.gotItem({ kind: 'ale', qty: 1 }); g.addFloat('A mug of ale', s.player.x, s.player.y - 1.4, '#f6c453'); g.sound.play('pickup'); g.save(); } this.refresh(); }, 'S'); row.appendChild(b); body.appendChild(row);
      body.appendChild(el('div', 'muted', `${have ? `${have} in your pockets · ` : ''}Thirst ${Math.round(s.thirst ?? 100)} · hunger ${Math.round(s.hunger ?? 100)}`));
      { const casks = []; if (s.carrying === 'thing' && S.caskFull(s.carriedThing)) casks.push([s.carriedThing, -1]); { const F = s.forklift; if (F?.at === 'market' && F.thing?.kind === 'casks') F.thing.bs.forEach((c, i) => { if (S.caskFull(c)) casks.push([c, i]); }); }   /* Build 657: in your arms or on the forks */
        if (casks.length) { body.appendChild(el('div', 'pc-sec', 'Your casks · the bar buys the ale and hands the cask back')); for (const [it, i] of casks) { const price = Math.round(it.bottles * S.caskWorth(s, it) * CONFIG.brew.bar.mult * 100) / 100, r = el('div', 'cat-row afford'); r.appendChild(itemIcon(it, s.species, 40)); r.appendChild(el('div', 'grow', `<div class="cat-head-line"><b>${esc(it.name)}</b></div><div class="muted">${it.bottles} bottles, ${S.caskWords(s, it)}: ${Math.round(CONFIG.brew.bar.mult * 100)}% of what they are worth</div>`)); r.appendChild(el('div', 'cat-price', formatMoney(price))); const b = el('button', 'primary', 'Sell it'); b.onclick = () => this.cz('sellCask', [i, 0], r2 => { if (r2?.msg) this.toastRes(r2); if (r2?.ok) { g.addFloat(r2.float, s.player.x, s.player.y - 1.4, '#f6c453'); g.sound.play('stake'); g.save(); } this.refresh(); }, 'S'); r.appendChild(b); body.appendChild(r); } } }   /* Build 652 */
    }, 'snacks');
  }
  // Build 484: sat in the stand: the race on, or the ones that could be run to watch; any move gets you up
  openStand() {
    const s = this.state, g = this.game, M = RA.meeting(s);
    this.show('The stand', body => {
      const on = g.race && !g.race.result ? g.race.R : g.coop?.view?.R;
      if (on) body.appendChild(el('div', 'pc-note', `${on.name} is being run. Watch it on the course: close this.`));
      else { this.help('A race run from the stand has no horse of yours in it: the town\'s horses race each other, and your bets on it are paid on the winner. Any move gets you up out of the seat.'); body.appendChild(el('div', 'muted', 'Nothing is being run.'));   /* Build 563 */
        for (const r of M) { if (r.ran) continue; const b = el('button', 'small', `Run ${r.name} now${r.bets.length ? ` (${r.bets.length} ${r.bets.length === 1 ? 'bet' : 'bets'} on it)` : ''}`); b.onclick = () => { this.closePanel(); g.startRace(r.id, null); }; body.appendChild(b); } }
      const up = el('button', 'primary', 'Watch from the seat'); up.onclick = () => this.closePanel(); body.appendChild(up);
    }, 'stand');
  }
  // Build 482: the result of a race, in a panel of its own over the course: the placings with their colours and times,
  // your place and winnings, any bet, and the line on how you rode
  openRaceResult(res, R) {
    const g = this.game;
    this.show(`${R.name} · the result`, body => {
      { const K = res.take || { prize: 0, cut: 0, fee: 0, staked: 0, back: 0, net: 0 };   // Build 829 (Cillian: the earnings were not clear): the money first, large, then where it came from
        if (res.place || K.staked) { const up = K.net > 0, box = el('div', 'rc-take' + (up ? ' up' : K.net < 0 ? ' down' : '')); box.appendChild(el('b', null, res.place ? `${RA.placeWord(res.place)} place: ${res.pay ? `you won ${formatMoney(res.pay)}` : 'no prize'}` : res.betPay ? `Your bet won ${formatMoney(res.betPay)}` : res.betBack && K.back === K.staked ? 'Your stake is back' : 'Your bet lost'));
          const rows = [['Prize money', K.prize], [`${res.jockey || 'The jockey'}'s share`, -K.cut], [res.jockey ? 'Entry and jockey' : 'Entry', -K.fee], ['Staked on bets', -K.staked], ['Back from bets', K.back]].filter(q => q[1]); for (const [w, n] of rows) box.appendChild(el('div', 'rc-money', `<span>${esc(w)}</span><span>${RA.netWord(n)}</span>`)); box.appendChild(el('div', 'rc-money all', `<span>${up ? 'You made' : K.net < 0 ? 'You lost' : 'You broke even'}</span><span>${RA.netWord(K.net)}</span>`)); body.appendChild(box); } }
      const list = el('div', 'rc-result'); for (const o of res.order) { const row = el('div', 'rc-row' + (o.you ? ' you' : '')); const sw = el('span', 'rc-silks'); sw.style.background = o.silks; row.append(el('span', 'rc-place', RA.placeWord(o.place)), sw, el('span', 'rc-name', `${esc(o.name)}${o.you ? ' <small>you</small>' : ''}`), el('span', 'rc-odds', `${o.time.toFixed(1)}s`)); list.appendChild(row); } body.appendChild(list);
      if (res.betBack) body.appendChild(el('div', 'muted', `Your horse did not run: ${formatMoney(res.betBack)} staked on her is back.`));
      body.appendChild(el('div', 'pc-note', esc(res.line)));
      const b = el('button', 'primary', g.race ? 'Back to the office' : 'Close'); b.onclick = () => { this.closePanel(); g.endRace(); }; body.appendChild(b);
    }, 'raceres');
  }
  // Build 497: the course's tables in colour: a place as a medal (gold, silver, bronze, else the number), the last five runs as pips
  placeMedal(p) { return el('span', 'rc-pl' + (p === 1 ? ' g' : p === 2 ? ' s' : p === 3 ? ' b' : ''), String(p)); }
  formPips(form) { const w = el('span', 'rc-pips'); if (!form?.length) { w.appendChild(el('em', '', 'first run')); return w; } for (const p of form.slice(-5)) w.appendChild(el('i', 'p' + (p >= 1 && p <= 3 ? p : 0), p >= 1 && p <= 3 ? String(p) : '·')); return w; }
  // Build 479: the racecourse's office: today's meeting and its fields, your horses in the square to enter
  openCourse() {
    const s = this.state, g = this.game, M = RA.meeting(s), E = RA.entrants(s), Rs = RA.ensureRaces(s), going = RA.goingToday(s);
    this.show('The racecourse', body => {
      this.help(`"Four meetings a season, on its odd days, three races at each against the town's stables: the Town's, the County's and the Open, each a class up in horses and purses. A horse runs in her class or above; two wins and she goes up. They go off at ${RA.timesLine()}, whoever is there. Enter a horse for any of them before its hour: be at the racecourse when it goes off and you ride her, or hire a jockey and she runs wherever you are."`, ['racing', 'machine']);   /* Build 563: behind the ?, with the how-to card */
      { const Et = RA.entriesToday(s), onDay = RA.meetingOn(s), nx = RA.nextMeetingIn(s); this.uiStats(body, [[onDay ? 'Today' : nx === 1 ? 'Tomorrow' : `${nx} days`, 'next meeting', onDay ? 'good' : ''], [going, going === 'soft' ? 'going · rain' : 'going'], [`${E.length}`, 'horses here', E.length ? '' : 'warn'], [`${Et.length}`, 'entered today']]); }
      const open = M.find(r => !r.ran); if (!['standings', 'jockeys', 'you'].includes(this.courseTab) && !M.some(r => r.id === this.courseTab)) this.courseTab = open ? open.id : M[0] ? M[0].id : 'you'; const tab = this.courseTab;   // Build 494: tabs, so the panel fits
      { const row = el('div', 'coop-tabs'); for (const [k, label] of [...M.map(r => [r.id, r.name.replace(/^The /, '') + (r.ran ? ' (run)' : '')]), ['standings', 'Standings'], ['jockeys', 'Jockeys'], ['you', 'You']]) { const b = el('button', (tab === k ? 'primary ' : '') + 'small', label); b.onclick = () => { this.courseTab = k; this.refresh(); }; row.appendChild(b); } body.appendChild(row); }
      const showOffer = () => { const o = RA.offerNow(s); if (o) { const box = el('div', 'pc-note good'); box.innerHTML = `<b>An offer.</b> ${esc(o.from)} will pay <b>${formatMoney(o.sum)}</b> for <b>${esc(o.name)}</b>, good ${o.until - S.dayOf(s) === 0 ? 'today only' : `for ${o.until - S.dayOf(s)} more ${o.until - S.dayOf(s) === 1 ? 'day' : 'days'}`}. `; const row = el('div', 'coop-row'); const a = el('button', 'primary', 'Accept'); a.onclick = () => { if (g.coop?.visiting) return this.toast('The owner decides'); const r = RA.takeOffer(s); this.toastRes(r); if (r.ok) { g.earned(o.sum); g.save(); } this.refresh(); }; const d = el('button', 'small', 'Decline'); d.onclick = () => { if (g.coop?.visiting) return this.toast('The owner decides'); const r = RA.declineOffer(s); this.toastRes(r); this.refresh(); }; row.append(a, d); box.appendChild(row); body.appendChild(box); } }   /* Build 538: an offer for a horse */;
      if (M.some(r => r.id === tab)) {
      if (!RA.meetingOn(s)) body.appendChild(el('div', 'pc-note warn', `No meeting today. The next is ${RA.nextMeetingIn(s) === 1 ? 'tomorrow' : `in ${RA.nextMeetingIn(s)} days`}: a meeting every ${CONFIG.races.meetingEvery === 2 ? 'other day' : CONFIG.races.meetingEvery + ' days'}, at ${RA.timesLine()}, whether you come or not.`));   // Build 486
      { const E = RA.entriesToday(s); if (E.length) body.appendChild(el('div', 'pc-note', `Entered today: ${E.map(e => { const q = M.find(c => c.id === e.raceId); return `${e.ref || `the ${e.name}`} in ${q?.name || e.raceId} at ${q?.when || ''}, ${e.jockey ? `${RA.jockeyOf(e.jockey, s)?.name || 'a jockey'} up: she runs wherever you are` : 'you ride her: be at the racecourse by then, or she is withdrawn and the fee comes back'}`; }).join('; ')}.`)); }
      showOffer();
      body.appendChild(el('div', 'pc-sec', 'Your horses · in the square'));
      if (!E.length) body.appendChild(this.uiEmpty('None here. Ride her to the market: E in the square and she waits where you got off; ride another over the same way.'));   // Build 666
      else for (const { h, ok, why } of E) body.appendChild(el('div', ok ? '' : 'muted', `${S.horseName(s, h)} · ${RA.className(s, h)} class · ${S.feedWord(s, h)}${h.rec ? ` · ${h.rec.runs} ${h.rec.runs === 1 ? 'run' : 'runs'}, ${h.rec.wins} ${h.rec.wins === 1 ? 'win' : 'wins'}` : ''}${why ? ` · ${why}` : ''}`));
      for (const r of M) { if (r.id !== tab) continue;
        body.appendChild(el('div', 'pc-sec', `Race ${RA.raceNo(s, r.id)} of ${M.length} · ${r.when} · ${r.name} · ${r.len} lengths · entry ${formatMoney(r.fee)} · purse ${formatMoney(r.purse)}`));
        const tbl = el('div', 'rc-table'), fav = r.field.slice().sort((a, b) => a.oddsNum - b.oddsNum)[0]; for (const f of r.field) { const row = el('div', 'rc-tr' + (f === fav ? ' top' : '')); const sw = el('span', 'rc-silks'); sw.style.background = f.stable.silks; row.append(sw, el('span', 'rc-name', `<b>${esc(f.name)}</b> <small>${esc(f.stable.name)}</small>${f === fav ? ' <em class="rc-fav">fav</em>' : ''}`), this.formPips(f.form), el('span', 'rc-oddp', f.odds)); tbl.appendChild(row); } body.appendChild(tbl);   // Build 497: in colour: the favourite marked, the form as pips, the odds in a pill
        if (r.ran) { const res = Rs.results.find(q => q.day === S.dayOf(s) && q.id === r.id); if (res?.order?.length) { body.appendChild(el('div', 'pc-sec', 'The result')); res.order.forEach((o, k) => body.appendChild(el('div', 'pc-row' + (o.you ? ' good' : ''), `<span>${k + 1}${['st', 'nd', 'rd'][k] || 'th'}</span><span>${esc(o.name)}${o.you ? ' · yours' : ''}</span>`))); } else body.appendChild(el('div', 'muted', 'Run today.')); }   /* Build 639: who came where. Cillian */
        else {
          const row = el('div', 'coop-row'); let any = false;
          for (const { h, i, ok } of E) { if (!ok) continue; any = true; const who = S.horseRef(s, h);
            { const en = RA.entriesToday(s).find(q => q.i === i); if (en) {   /* Build 749: entered already: in another race, with a jockey, or to ride yourself (a jockey can still be hired) */
              if (en.raceId !== r.id) { row.appendChild(el('div', 'muted', `${esc(S.horseName(s, h))}: entered in ${esc(RA.COURSES.find(c => c.id === en.raceId)?.name || 'another race')} today`)); continue; }
              if (en.jockey) { row.appendChild(el('div', 'muted', `${esc(S.horseName(s, h))} is entered: ${esc(RA.jockeyOf(en.jockey, s)?.name || 'a jockey')} rides her`)); continue; }
              const key = `hire:${r.id}:${i}`; row.appendChild(el('div', 'muted', `${esc(S.horseName(s, h))} is entered: you ride her.`));
              const jb = el('button', 'small' + (this.courseJockey === key ? ' primary' : ''), this.courseJockey === key ? 'Hire a jockey instead ▴' : 'Hire a jockey instead ▾'); jb.title = `He rides her in this race for his fee, and takes ${Math.round(CONFIG.races.jockeyCut * 100)}% of what she wins`; jb.onclick = () => { this.courseJockey = this.courseJockey === key ? null : key; this.refresh(); }; row.appendChild(jb);
              if (this.courseJockey === key) { const jr = el('div', 'rc-jockeys'); for (const j of RA.jockeysOf(s)) { const b = el('button', 'small', `${j.name} · ${formatMoney(j.fee)}`); b.title = `${RA.STYLE_WORDS[j.style]}. ${j.line}`; b.disabled = s.money < j.fee; b.onclick = () => g.hireFor(r.id, i, j.id); jr.appendChild(b); } row.appendChild(jr); }
              continue; } }
            const b = el('button', 'primary small', `Enter ${who}: ride her yourself`); const below = RA.classIdx(r.cls) < RA.horseClass(s, h); b.disabled = below || s.money < r.fee; b.title = below ? `${S.horseName(s, h)} is ${RA.className(s, h)} class: this race is below her` : s.money < r.fee ? `The entry is ${formatMoney(r.fee)}` : `${formatMoney(r.fee)} to enter; ${formatMoney(r.purse * CONFIG.races.share[0])} to the winner. Be at the racecourse at ${r.when} and you ride her`; b.onclick = () => g.enterFor(r.id, i); row.appendChild(b);   // Build 484: entered here, run from the gate
            const jb = el('button', 'small' + (this.courseJockey === `${r.id}:${i}` ? ' primary' : ''), this.courseJockey === `${r.id}:${i}` ? 'Hire a jockey ▴' : 'Hire a jockey ▾'); jb.disabled = below; jb.title = `A jockey rides her for you, to his style with some luck, and takes ${Math.round(CONFIG.races.jockeyCut * 100)}% of what she wins`; jb.onclick = () => { this.courseJockey = this.courseJockey === `${r.id}:${i}` ? null : `${r.id}:${i}`; this.refresh(); }; row.appendChild(jb);
            if (this.courseJockey === `${r.id}:${i}`) { const jr = el('div', 'rc-jockeys'); for (const j of RA.jockeysOf(s)) { const b = el('button', 'small', `${j.name} · ${formatMoney(j.fee)}`); b.title = `${RA.STYLE_WORDS[j.style]}. ${j.line}`; b.disabled = s.money < r.fee + j.fee; b.onclick = () => g.enterFor(r.id, i, j.id); jr.appendChild(b); } row.appendChild(jr); } }   // Build 480 (482: buttons, not a dropdown)
          if (any) body.appendChild(row);
          body.appendChild(el('div', 'muted', `Bets are laid at the tote${r.bets.length ? `: ${r.bets.map(b2 => `${formatMoney(b2.stake)} on ${b2.name}`).join(', ')} laid on this one` : ''}.`));   // Build 485: the bookie has a booth of his own
          body.appendChild(el('div', 'muted', 'To watch: take a seat in the stand before its hour.'));   // Build 484
        }
      }
      }
      if (tab === 'you') {
      showOffer();
      }
      if (tab === 'standings') {
      { const ST = RA.standings(s), B = RA.rivalsBoard(s), top = ST.table[0]?.pts || 0; body.appendChild(el('div', 'rc-head', `<span>The standings · season ${ST.season + 1}</span><b>${ST.daysLeft} ${ST.daysLeft === 1 ? 'day' : 'days'} left</b>`));
        body.appendChild(el('div', 'muted', 'Three points for a win, two for second, one for third. The most when the season ends takes the Cup. The badge: how much of her own best a horse has today.'));   // Build 501   // Build 493: every race counts, yours or not; the horses' table, who is rising and who is going (497: in colour)
        const board = (list, all) => { const tbl = el('div', 'rc-table'); list.forEach(([h, k]) => { const row = el('div', 'rc-tr' + (k === 0 && h.pts ? ' top' : '') + (h.yours ? ' yours' : '')), sw = el('span', 'rc-silks'); sw.style.background = h.stable.silks; row.append(this.placeMedal(k + 1), sw, el('span', 'rc-name', `<b>${esc(h.name)}</b> <small>${all ? RA.classNameOf(h) + ' · ' : ''}${esc(h.stable.name)}${h.wins ? ` · ${h.wins} ${h.wins === 1 ? 'win' : 'wins'}` : ''}</small>`), el('span', 'rc-pts', `<i class="rc-bar"><b style="width:${top ? Math.round(h.pts / top * 100) : 0}%"></b></i><b>${h.pts} pt${h.pts === 1 ? '' : 's'}</b>`), h.yours ? el('span', 'rc-arc peak', 'yours') : el('span', 'rc-arc ' + (h.word === 'rising' ? 'up' : h.word === 'at her best' ? 'peak' : 'down'), h.word === 'rising' ? `▲ rising · ${Math.round(h.shape * 100)}%` : h.word === 'at her best' ? '★ at her best' : `▼ fading · ${Math.round(h.shape * 100)}%`)); if (!h.yours) row.lastChild.title = `${h.word === 'rising' ? 'Rising' : h.word === 'at her best' ? 'At her best' : 'Past her best'}: running at ${Math.round(h.shape * 100)}% of her own best, ${h.word === 'rising' ? 'still climbing to it' : h.word === 'at her best' ? 'there, give or take a good or bad week' : 'sliding away from it toward retirement'}`; tbl.appendChild(row); }); body.appendChild(tbl); };
        /* Build 809: one table of every class was all Open horses: the Cup's first three, then the class your best horse runs in, with every horse of yours in it */
        const mine = ST.table.filter(h => h.yours), cls = RA.classIdx((mine[0] || {}).cls), inCls = ST.table.filter(h => RA.classIdx(h.cls) === cls).map((h, k) => [h, k]), shown = inCls.filter(([h, k]) => k < 5 || h.yours).slice(0, 7);
        body.appendChild(el('div', 'pc-sec', 'For the Cup · every class together')); board(ST.table.slice(0, 3).map((h, k) => [h, k]), true); body.appendChild(el('div', 'pc-sec', `${CONFIG.races.classes[cls].name} class${mine.length ? ' · yours' : ''}`)); board(shown);   // Build 501: how much of herself she is running at
        const chips = el('div', 'rc-chips'); B.slice(0, 3).forEach((st, k) => { const c = el('span', 'rc-chip'), sw = el('span', 'rc-silks'); sw.style.background = st.silks; c.append(el('span', 'muted', `${k + 1}.`), sw, el('span', '', esc(st.name)), el('b', '', `${st.points} pt${st.points === 1 ? '' : 's'}`)); chips.appendChild(c); }); body.appendChild(chips);
        const more = el('div', 'rc-chips'); for (const c of (s.races?.cups || []).slice(-4)) more.appendChild(el('span', 'rc-chip gold', `★ The ${esc(c.season)} Cup <b>${esc(c.name)}</b> <small>${c.pts} points</small>`));   /* Build 537: your cups */ if (ST.rising) more.appendChild(el('span', 'rc-chip up', `▲ On the way up <b>${esc(ST.rising.name)}</b> <small>${esc(ST.rising.stable.name)} · ${Math.round(ST.rising.shape * 100)}%</small>`)); if (ST.fading) more.appendChild(el('span', 'rc-chip down', `▼ On the way down <b>${esc(ST.fading.name)}</b> <small>${esc(ST.fading.stable.name)} · ${Math.round(ST.fading.shape * 100)}%</small>`)); for (const c of ST.champions) more.appendChild(el('span', 'rc-chip gold', `★ Champion, season ${c.sk + 1} <b>${esc(c.name)}</b> <small>${esc(c.stable)}</small>`)); for (const n of (Rs.gone || []).slice(-3)) more.appendChild(el('span', 'rc-chip', `Retired <b>${esc(n)}</b>`)); if (more.children.length) body.appendChild(more); }
      }
      if (tab === 'jockeys') {
      body.appendChild(el('div', 'rc-head', `<span>The jockeys</span><b>${Math.round(CONFIG.races.jockeyCut * 100)}% of the winnings</b>`));   // Build 497: a card each, the cap in his colour, his style as a badge
      const grid = el('div', 'rc-cards'); RA.jockeysOf(s).forEach((j, k) => { const c = el('div', 'rc-card'), cap = el('span', 'rc-cap'); cap.style.background = ['#c8342c', '#2b4f9e', '#2f7a3e', '#f0c040', '#7a3a8a', '#e07a2a'][k % 6]; c.append(cap, el('span', 'grow', `<b>${esc(j.name)}</b><br><span class="rc-sty ${j.style}">${RA.STYLE_WORDS[j.style]}</span>${j.rides ? ` <small>${j.rides} ${j.rides === 1 ? 'ride' : 'rides'} for you, ${j.wins} ${j.wins === 1 ? 'win' : 'wins'}</small>` : ''}<br><i>${esc(j.line)}</i>`), el('span', 'rc-oddp', formatMoney(j.fee))); grid.appendChild(c); }); body.appendChild(grid);
      if (Rs.retired?.length) { const more = el('div', 'rc-chips'); for (const n of Rs.retired.slice(-3)) more.appendChild(el('span', 'rc-chip', `Hung up his boots <b>${esc(n)}</b>`)); body.appendChild(more); }
      }
      if (tab === 'you') {
      body.appendChild(el('div', 'rc-head', `<span>Your record · ${Rs.record.runs} ${Rs.record.runs === 1 ? 'run' : 'runs'} · ${Rs.record.wins} ${Rs.record.wins === 1 ? 'win' : 'wins'}</span><b>${formatMoney(Rs.record.won)} won</b>`));   // Build 497: a row a race, your place as a medal
      { const tbl = el('div', 'rc-table'); for (const q of Rs.results.slice(0, 5)) { const row = el('div', 'rc-tr' + (q.place === 1 ? ' top' : '')); row.append(q.horse ? this.placeMedal(q.place) : el('span', 'rc-pl', '·'), el('span', 'rc-name', `<b>${esc(RA.COURSES.find(c => c.id === q.id)?.name || q.id)}</b> <small>day ${q.day}${q.horse ? ` · the ${esc(q.horse)}${q.jockey ? `, ${esc(q.jockey)} up` : ''}` : ` · watched: ${esc(q.winner || '')} won`}</small>`), el('span', 'rc-oddp' + (q.pay || q.betPay ? ' win' : ''), q.pay || q.betPay ? `${q.pay ? formatMoney(q.pay) : ''}${q.pay && q.betPay ? ' + ' : ''}${q.betPay ? `bet ${formatMoney(q.betPay)}` : ''}` : '–')); tbl.appendChild(row); } if (tbl.children.length) body.appendChild(tbl); else body.appendChild(el('div', 'muted', 'No race of yours yet.')); }
      body.appendChild(el('div', 'pc-note', `It is nine parts the horse and one part the rider. Pushing runs at her top speed and burns stamina; settled she cruises and gets a little back; empty, she fades. A hot horse keeps pulling when you let go. A length behind another horse is cover: it spares her. The field's form and odds shift day to day with no formula. One race a horse a day; she comes back fit.`));
      }
    }, 'course');
  }
  // Build 477: the stable: a card a horse with her coat, her age, her condition, her feed and, once she is grown, her three
  // genes as bars: full is her own best, the green what she shows of it on what she has eaten
  openStable(x, y) {
    const s = this.state, g = this.game, HR = CONFIG.horses, o = s.world.tiles[y * s.world.w + x]?.obj; if (o?.kind !== 'stable') return;
    const done = (r, snd = 'ui') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
    this.show('Stable', body => {
      const v = S.stableView(s, x, y);
      { const short = v.happy < v.horses;   /* Build 562: at a glance */
        this.uiStats(body, [[`${v.horses} / ${HR.perStable}`, 'horses'], [`${v.room} / ${v.need}`, 'grass tiles', short ? 'warn' : ''], [v.feed ? `${v.feed}` : 'None', v.feed && v.eat ? `grain · ${v.nights} ${v.nights === 1 ? 'night' : 'nights'}` : 'grain · oats best', v.feed ? '' : 'warn'], [v.expecting ? `${v.expecting} ${v.expecting === 1 ? 'night' : 'nights'}` : !v.stallion ? 'No' : v.horses >= HR.perStable ? 'Full' : 'Yes', v.expecting ? 'foal coming' : 'foals']]);
        if (v.happy < v.horses) body.appendChild(el('div', 'pc-note warn', `${HR.room} tiles of open grass a head, within ${HR.radius} of the stable: no beds, crops, machines, belts or paths on them. Stables whose grass overlaps, or fenced into a field, share it. A mare without grass has no foal.`));
        if (v.horses && !v.feed) body.appendChild(el('div', 'pc-note warn', 'No grain: the horses go hungry tonight and show less of themselves. Click the stable with grain (oats best), or set a feeder by it: either is enough.'));
        const r = el('div', 'coop-row'), b = el('button', 'small', 'Show on the farm'); b.title = 'Close this and colour their ground on the farm: green they can use, red is in the way'; b.onclick = () => { if (g.guest) g.guest.link.send({ t: 'ground', x, y }); else g.coopShow = { x, y, until: performance.now() + 9000 }; this.closePanel(); }; r.appendChild(b); body.appendChild(r); }
      body.appendChild(el('div', 'pc-sec', `Horses · ${v.horses} / ${HR.perStable}${v.horses ? ' · click a picture to find one' : ''}`));    /* Build 634 */
      const row = el('div', 'hen-row by4'); if (!v.horses) row.appendChild(this.uiEmpty('No horses yet: mares and stallions come from the catalogue. Click the stable with one to move it in.'));
      o.horses.forEach((h, hi) => { const card = el('div', 'hen-card horse-card'), cv = document.createElement('canvas'); cv.width = 36; cv.height = 26; const cx = cv.getContext('2d'), img = horseSprite(h.look || 0, 0, h.foal ? 'foal' : 'mare'); cx.imageSmoothingEnabled = false; cx.drawImage(img, h.foal ? 8 : 0, h.foal ? 5 : 0); cv.style.width = '72px'; cv.style.height = '52px';   /* Build 503: the new size */ card.appendChild(cv); cv.className = 'find'; cv.title = `Click to find ${S.isStallion(h) ? 'him' : 'her'} on the farm`; cv.onclick = () => { g.findAnimal = { kind: 'horse', x, y, i: hi, until: performance.now() + 9000 }; this.closePanel(); };   /* Build 634: an arrow over that one for nine seconds */
        card.appendChild(el('div', 'hen-name', S.horseName(s, h))); { const nm = el('input'); nm.type = 'text'; nm.maxLength = 14; nm.className = 'label-name horse-name'; nm.placeholder = S.isStallion(h) ? 'name him' : 'name her'; nm.value = h.name || ''; nm.title = 'A name of up to 14 letters: on the card, the board, the standings and in the paper'; nm.onchange = () => this.cz('nameHorse', [x, y, hi, nm.value], r => { if (r?.msg) this.toastRes(r); this.refresh(); }, 'S'); card.appendChild(nm); }   /* Build 536: a name */ card.appendChild(el('div', 'hen-tag', `${S.horseAge(s, h)} ${S.horseAge(s, h) === 1 ? 'day' : 'days'} · ${S.conditionWord(S.condition(s, h)).split(':')[0].toLowerCase()}`));
        if (S.parentsOfHorse(h)) card.title = S.parentsOfHorse(h);
        if (h.foal) card.appendChild(el('div', 'hen-tag', `Her genes show once she is grown: ${Math.max(0, HR.growNights - (h.gn || 0))} fed ${HR.growNights - (h.gn || 0) === 1 ? 'night' : 'nights'} to go`));
        else if (S.horsePastBest(s, h)) card.appendChild(el('div', 'hen-tag warn', `Past ${S.isStallion(h) ? 'his' : 'her'} best: slower in a race (${Math.round(CONFIG.races.oldShow * 100)}% of ${S.isStallion(h) ? 'himself' : 'herself'}), still breeds and carries you`));   // Build 481
        if (h.rec?.runs) card.appendChild(el('div', 'hen-tag', `${h.rec.runs} ${h.rec.runs === 1 ? 'run' : 'runs'} · ${h.rec.wins} ${h.rec.wins === 1 ? 'win' : 'wins'}`));
        if (!h.foal) { const ci = S.horseClass(s, h), own = CONFIG.races.classes[S.classIdx(h.cls)].name, top = ci >= CONFIG.races.classes.length - 1, left = CONFIG.races.upWins - (h.rec?.cw || 0); card.appendChild(el('div', 'hen-tag', own !== S.className(s, h) ? `${own} class, past her best: runs a class down` : `${own} class${top ? '' : ` · ${left} ${left === 1 ? 'win' : 'wins'} to go up`}`)); }   /* Build 539 */
        if (!h.foal) { const f = S.feedFactor(s, h), bars = el('div', 'gene-bars');   /* Build 483: the bars for every grown horse (481 left them on the wrong branch, and they vanished) */ for (const k of S.GENES) { const gv = h.genes?.[k] || 0, sv = S.shownGene(s, h, k), r = el('div', 'gene-row'); r.appendChild(el('span', 'gene-name', S.GENE_WORDS[k] + (k === 'speed' ? ' <small>km/h</small>' : ''))); const bar = el('div', 'gene-bar'), show = el('div', 'gene-show'), num = k === 'speed' ? S.kmh : v => Math.round(v * 100); show.style.width = `${gv ? Math.round(Math.min(1, num(sv) / Math.max(1, num(gv))) * 100) : 0}%`;   /* Build 831 (Cillian: 55/63, half full): the bar by the numbers beside it */ r.title = `${num(sv)} on what she eats now; ${num(gv)} is her own best, on the best feed. The best any horse is born with is ${num(1)}${k === 'speed' ? ' km/h, in a race' : ''}`;   /* Build 808 (Cillian: 47/55, yet the bar half full): the bar is full at her own best */ if (sv > gv) show.classList.add('over'); bar.append(show); r.appendChild(bar); r.appendChild(el('span', 'gene-num', `${num(sv)}<small>/${num(gv)}</small>`)); bars.appendChild(r); }
          card.appendChild(bars); card.appendChild(el('div', 'hen-tag' + (f < 1 ? ' warn' : ''), S.feedShort(s, h))); }   // Build 483: short, so the card is not a wall of words
        if (!h.foal) { const ask = this.schoolPick === `${x},${y},${hi}`, bs = el('div', 'hen-btns'); if (!ask) { const b = el('button', 'small', 'Riding school...'); b.title = `${S.isStallion(h) ? 'He' : 'She'} leaves for a good home at the riding school, ${formatMoney(HR.schoolFee)}. How a horse leaves the farm: never the butcher`; b.onclick = () => { this.schoolPick = `${x},${y},${hi}`; this.refresh(); }; bs.appendChild(b); }
          else { const b = el('button', 'small primary', `Send ${S.isStallion(h) ? 'him' : 'her'}, ${formatMoney(HR.schoolFee)}`); b.onclick = () => { this.schoolPick = null; this.cz('toRidingSchool', [x, y, hi], r => done(r, 'coin'), 'S'); }; const no = el('button', 'small', 'Keep'); no.onclick = () => { this.schoolPick = null; this.refresh(); }; bs.append(b, no); } card.appendChild(bs); }   // Build 481
        row.appendChild(card); });
      body.appendChild(row);
      const hi = s.inventory.slots.findIndex(it => it?.kind === 'mare' || it?.kind === 'stallion'); if (hi >= 0 && v.horses < HR.perStable) { const r = el('div', 'coop-row'), b = el('button', 'primary small', `Move in the ${s.inventory.slots[hi].kind} you have`); b.onclick = () => this.cz('addHorse', [hi, x, y], r2 => done(r2), 'S'); r.appendChild(b); body.appendChild(r); }
      this.help(`A horse eats ${HR.eats} grain a night, a foal one. Her genes, speed, stamina and temper, are fixed at birth: a foal takes each from one parent, the other, or a blend, now and then with a change, and shows them once grown (${HR.growNights} fed nights). What she has eaten lately sets how much of them she shows: oats all of it, other grain most, a star on the grain a touch more, hungry well under. Ridden lately she is fit; left standing a week she goes soft. Click a grown horse on the grass with empty hands to ride her, ${HR.rideSpeed}× your walk; E by a stable gets you off, into it. The forklift lifts a horse as it lifts a cow.<br><br>Grain, two ways, one is enough: the stable's own trough holds ${HR.troughHolds} and is filled by clicking the stable with grain (oats best); a feeder within ${HR.feedReach} tiles feeds the stable too, holds more, and a belt can fill it. The horses eat the trough first.<br><br>Click a picture to find that animal on the farm: an arrow marks it for a few seconds.`);   /* Build 562 */
    }, 'stable');
  }
  openBarn(x, y) {
    const s = this.state, g = this.game, CW = CONFIG.cows, o = s.world.tiles[y * s.world.w + x]?.obj; if (o?.kind !== 'barn') return;
    const done = (r, snd = 'ui') => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); } this.refresh(); };
    this.show('Barn', body => {
      const v = S.barnView(s, x, y);
      { const short = v.happy < v.cows;   /* Build 562: at a glance */
        this.uiStats(body, [[`${v.cows} / ${CW.perBarn}`, 'cattle'], [`${v.room} / ${v.need}`, 'grass tiles', short ? 'warn' : ''], [v.feed ? `${v.feed}` : 'None', v.feed && v.eat ? `grain · ${v.nights} ${v.nights === 1 ? 'night' : 'nights'}` : 'grain', v.feed ? '' : 'warn'], [v.expecting ? `${v.expecting} ${v.expecting === 1 ? 'night' : 'nights'}` : !v.bull ? 'No' : v.cows >= CW.perBarn ? 'Full' : 'Yes', v.expecting ? 'calf coming' : 'calves']]);
        if (v.happy < v.cows) body.appendChild(el('div', 'pc-note warn', `${CW.room} tiles of open grass a head, within ${CW.radius} of the barn: no beds, crops, machines, belts or paths on them. Barns whose grass overlaps, or fenced into a pasture, share it, the ones set down first filling up first. A cow without grass gives no milk.`));
        if (v.cows && !v.feed) body.appendChild(el('div', 'pc-note warn', 'No grain: the cattle go hungry tonight and give no milk. Click the barn with grain, or set a feeder by it: either is enough.'));
        const r = el('div', 'coop-row'), b = el('button', 'small', 'Show on the farm'); b.title = 'Close this and colour their ground on the farm: green they can use, red is in the way'; b.onclick = () => { if (g.guest) g.guest.link.send({ t: 'ground', x, y }); else g.coopShow = { x, y, until: performance.now() + 9000 }; this.closePanel(); }; r.appendChild(b); body.appendChild(r); }
      body.appendChild(el('div', 'pc-sec', `Cattle · ${v.cows} / ${CW.perBarn}${v.cows ? ' · click a picture to find one' : ''}`));    /* Build 634 */
      const row = el('div', 'hen-row by2'); if (!v.cows) row.appendChild(this.uiEmpty('No cattle yet: cows and bulls come from the catalogue. Click the barn with one to move it in.'));
      o.herd.forEach((b, bi) => { const card = el('div', 'hen-card'), cv = document.createElement('canvas'); cv.width = 26; cv.height = 17; const cx = cv.getContext('2d'), img = cowSprite(b.look || 0, 0, b.calf ? 'calf' : S.isBull(b) ? 'bull' : 'cow'); cx.imageSmoothingEnabled = false; cx.drawImage(img, 0, 0); cv.style.width = '52px'; cv.style.height = '34px'; card.appendChild(cv); cv.className = 'find'; cv.title = `Click to find ${S.isBull(b) ? 'him' : 'her'} on the farm`; cv.onclick = () => { g.findAnimal = { kind: 'cow', x, y, i: bi, until: performance.now() + 9000 }; this.closePanel(); };   /* Build 634: an arrow over that one for nine seconds */
        // Build 468: her name over her numbers, as a hen's; the butcher's lorry behind one button, so selling is never a slip
        card.appendChild(el('div', 'hen-name', `${S.coatName(b)} ${S.cowWord(s, b).toLowerCase()}`)); card.appendChild(el('div', 'hen-tag', `${S.cowKg(b)} kg · ${S.cowAge(s, b)} ${S.cowAge(s, b) === 1 ? 'day' : 'days'}${b.calf || S.isBull(b) ? '' : ` · milks ${Math.round(S.yieldOf(b) * 100)}%`}`));
        if (S.parentsOfCow(b)) card.title = S.parentsOfCow(b);
        if (!b.calf && S.asBeef(s, b)) card.appendChild(el('div', 'hen-tag', `${formatMoney(S.cowWorth(s, b))} at the butcher's`));   // Build 474: the lorry is gone
        row.appendChild(card); });
      body.appendChild(row);
      const hi = s.inventory.slots.findIndex(it => it?.kind === 'cow' || it?.kind === 'bull'); if (hi >= 0 && v.cows < CW.perBarn) { const r = el('div', 'coop-row'), b = el('button', 'primary small', `Move in the ${s.inventory.slots[hi].kind} you have`); b.onclick = () => this.cz('addCow', [hi, x, y], r2 => done(r2), 'S'); r.appendChild(b); body.appendChild(r); }
      body.appendChild(el('div', 'pc-sec', `The churn · ${v.milk} / ${CW.churnHolds}`));
      const churn = el('div', 'pslots'); if (!o.milk?.length) churn.appendChild(this.pslot(null, s.species, { hint: 'empty' })); for (const m of o.milk || []) churn.appendChild(this.pslot({ kind: 'milk', species: m.species, q: m.q || 0, made: m.made, qty: m.qty }, s.species, { hover: true })); body.appendChild(churn);
      if (v.milk) { const r = el('div', 'coop-row'), b = el('button', 'primary small', 'Take the milk'); b.onclick = () => this.cz('takeMilk', [x, y], r2 => done(r2, 'pickup'), 'S'); r.appendChild(b); body.appendChild(r); }
      this.help(`A cow eats ${CW.eats} grain a night, a calf one. Fed full, with ${CW.room} tiles of grass to graze, a cow gives up to ${CW.milk} bottles of milk named for the grain, each worth ${CW.milkMult}× it (her yield gene; less past ${CW.milkDays} days). Milk goes off in ${CONFIG.kitchen.keep.milk.spoil} days, more slowly in the fridge. A calf has its mother's or its father's coat, now and then a rare one, and milks about as well as its parents. With a grown bull grazing with them, now and then a cow is in calf: ${CW.calfNights} nights later a calf is born, grown ${CW.growNights} nights after. A belt leading away beside the barn takes the milk.<br><br>Grain, two ways, one is enough: the barn's own trough holds ${CW.troughHolds} and is filled by clicking the barn with grain; a feeder within ${CW.feedReach} tiles feeds the barn too, holds more, and a belt can fill it. The cattle eat the trough first, then the feeder.<br><br>Click a picture to find that animal on the farm: an arrow marks it for a few seconds, to pick it up and walk it to another barn. To sell one to the butcher, lift it with the forklift and drive to the market.`);   /* Build 562 */
    }, 'barn');
  }
  // Build 333: the butcher's counter: crated birds from your pockets, or from the barrow if it waits at the market; sold as
  // they are, or cut (a fee a bird) whole or into pieces, the cuts going back where the birds came from
  // Build 730: the fish auction. What each kind is fetching, your lots one by one (the side drawing, its worth, its line), and the bids:
  // each buyer's comes in turn, the highest takes it; in the scene each bidder's hand goes up and the bell rings. Sell one, or all.
  openFishAuction() {
    const s = this.state, g = this.game, MC = CONFIG.fish.market;
    this.show('The fish auction', body => {
      this.help(`Lay your tub's fish out on your pallets, one to a pallet; each is a lot. The buyers bid in turn and the highest takes it. A bid is the fish's worth times what its line is fetching (hungry, fair or glutted) and a little luck. A plain fish sells on its kind's line; a fish with a trait, a veil tail or a real blend is new to them and its own line, keen at first. Each sale takes a little off its line; a few nights give it back. In winter they pay a third more. The auction runs from five till noon; unsold fish go back in your tub when you leave.`);
      const chips = el('div', 'fa-lines'); for (const k of Object.keys(CONFIG.fish.kinds)) { const d = S.lineDemand(s, k), w = S.demandWord(d); chips.appendChild(el('span', 'fa-chip fa-' + w.replace(/ /g, ''), `${CONFIG.fish.kinds[k].name} <b>${w}</b>`)); }
      body.appendChild(chips); if (S.isWinter(s)) body.appendChild(el('div', 'muted', 'Winter: the buyers pay a third more.'));
      if (!S.fishMarketBusy(s)) body.appendChild(el('div', 'pc-note warn', 'The auction runs in the mornings, five till noon.'));
      const lots = S.myLots(s), T = s.carrying === 'thing' && s.carriedThing?.kind === 'tub' ? s.carriedThing : null, A = this.fishSale;
      if (T?.fish?.length && lots.length < S.FISHMKT.palletX.length && !A) { const b = el('button', 'small primary', `Lay out the tub (${T.fish.length} ${T.fish.length === 1 ? 'fish' : 'fish'})`); b.onclick = () => this.cz('layOutLots', [], r => { if (r.msg) this.toastRes(r); if (r.ok) { g.sound.play('drop'); g.save(); } this.refresh(); }, 'S'); body.appendChild(b); }
      if (!lots.length && !A) { body.appendChild(el('div', 'muted', T?.fish?.length ? 'Your pallets are empty: lay the tub out.' : 'Nothing on your pallets. Net fish into a tub at home and carry it here.')); return; }
      if (A) { const box = el('div', 'fa-bids'); box.appendChild(el('div', '', `<b>${esc(A.res.name)}</b> · worth ${formatMoney(A.res.worth)}`)); A.res.bids.slice(0, A.k).forEach(b => box.appendChild(el('div', 'pc-row' + (A.k > A.res.bids.length && b.who === A.res.winner ? ' fa-win' : ''), `<span>${esc(b.who)}</span><span>${formatMoney(b.amt)}</span>`)));
        if (A.k > A.res.bids.length) box.appendChild(el('div', 'fa-sold', `Sold to ${esc(A.res.winner)} for <b>${formatMoney(A.res.price)}</b>`)); body.appendChild(box); }
      if (lots.length) { const bar = el('div', 'coop-row'), all = el('button', 'small primary', `Sell them all (${lots.length})`), back = el('button', 'small', 'Take them back'); all.disabled = !!A || !S.fishMarketBusy(s); back.disabled = !!A || !T; back.style.marginLeft = '6px';
        all.onclick = () => this.fishSell(true); back.onclick = () => this.cz('takeBackLots', [], r => { if (r.msg) this.toastRes(r); if (r.ok) g.save(); this.refresh(); }, 'S'); bar.appendChild(all); bar.appendChild(back); body.appendChild(bar);
        const grid = el('div', 'pond-fish'); lots.forEach((f, i) => { const card = el('div', 'pf-card'), cv = document.createElement('canvas'); fishSide(cv, fishLook(f), f.id); cv.style.width = '96px'; card.appendChild(cv); card.appendChild(el('div', 'pf-name', esc(S.fishName(f))));
          const line = S.fishLine(f), d = S.lineDemand(s, line); card.appendChild(el('div', 'muted', `worth ${formatMoney(S.fishWorth(f))} · ${S.demandWord(d)}`)); const b = el('button', 'small', 'Sell'); b.disabled = !!A || !S.fishMarketBusy(s); b.onclick = () => this.fishSell(false, i); card.appendChild(b); grid.appendChild(card); });
        body.appendChild(grid); }
    }, 'fishauction');
  }
  // one lot, its bids shown in turn (all: then the next, till the pallets are empty)
  fishSell(all, i = 0) {
    const g = this.game, step = all ? 380 : 600;
    this.cz('sellFishLot', [i], r => { if (!r.ok) { if (r.msg) this.toastRes(r); return; }
      this.fishSale = { res: r, k: 0 }; g.fmCarry = [...(g.fmCarry || []).filter(c => this.state.minutes - c.t < 30), { x: S.FISHMKT.palletX[i] + 1, t: this.state.minutes }];   /* 733: a porter comes for it */ g.auctionShow = { bids: r.bids, winner: r.winner, t0: performance.now(), step, until: performance.now() + step * (r.bids.length + 2) }; g.sound.play('ui');
      const tick = () => { if (!this.fishSale) return; this.fishSale.k++; this.refresh(); if (this.fishSale.k <= r.bids.length) setTimeout(tick, step); else { g.sound.play('coins'); g.addFloat(r.float, this.state.player.x, this.state.player.y - 1.2, '#f6c453'); g.save(); setTimeout(() => { this.fishSale = null; this.refresh(); if (all && S.myLots(this.state).length && S.fishMarketBusy(this.state)) this.fishSell(true, 0); }, step * 1.5); } };
      setTimeout(tick, step / 2); }, 'S');
  }
  openButcher() {
    const s = this.state, g = this.game, BC = CONFIG.butcher, per = BC.cuts.breast * 2 + BC.cuts.leg * 2 + BC.cuts.bones;
    const done = (r, snd) => { if (r?.msg) this.toastRes(r); if (r?.ok) { g.sound.play(snd); g.save(); if (r.float) g.addFloat(r.float, s.player.x, s.player.y - 1.2, r.float[0] === '+' ? '#f6c453' : '#e0604a'); } this.refresh(); };
    this.show("The butcher's", body => {
      this.help('"Bring me your birds in their crates, and your cattle on the forklift. I buy them as they are, or I cut them for you: a bird whole or in pieces, two breasts, two legs and the bones for stock; a beast into steaks, a roast, mince and bones. Cut meat fetches more, by the cart or the truck."');   /* Build 561 */
      const lots = S.birdStacks(s);   // Build 336: crates of birds, each bird as it is
      if (!lots.length && !S.forkCattle(s).length) body.appendChild(el('div', 'muted', `No birds or cattle with you${s.barrow?.at === 'market' ? ' or in the barrow' : ''}. Pick them up at the coop into a crate in your arms, four to a crate; the barrow takes six crates to the market.`));
      for (const { from, slot, birds } of lots) {
        const v = S.lotWorth(s, birds), fee = S.lotFee(s, birds), row = el('div', 'butch-row'), unfed = birds.some(b => !b.fed);
        row.appendChild(this.pslot({ kind: 'bcrate', birds, qty: 1 }, s.species, {}));
        const words = ['Hen', 'Old hen', 'Rooster'].map(w => [w, birds.filter(b => S.birdWord(s, b) === w).length]).filter(([, n]) => n).map(([w, n]) => `${n} ${n === 1 ? w.toLowerCase() : w.toLowerCase() + 's'}`).join(', ');
        const info = el('div', 'butch-info'); info.appendChild(el('div', '', `${from === 'carried' ? 'The crate in your arms' : from === 'barrow' ? 'A crate in the barrow' : 'Crated birds in your pockets'}: ${words || birds.length + ' birds'}`));
        info.appendChild(el('div', 'muted', unfed ? 'One has not eaten on your farm yet: the butcher takes them fed.' : `${formatMoney(v)} as they are · cut for ${formatMoney(fee)}: whole they sell for ${formatMoney(v * BC.cuts.whole)}, in pieces ${formatMoney(v * per)}`)); row.appendChild(info);
        const bs = el('div', 'butch-btns');
        const b1 = el('button', 'small primary', `Sell for ${formatMoney(v)}`); b1.onclick = () => this.cz('sellBirds', [from, slot], r => done(r, 'coins'), 'S'); bs.appendChild(b1);
        const b2 = el('button', 'small', 'Cut whole'); b2.onclick = () => this.cz('cutBirds', [from, slot, 'whole'], r => done(r, 'scoop'), 'S'); bs.appendChild(b2);
        const b3 = el('button', 'small', 'Cut in pieces'); b3.onclick = () => this.cz('cutBirds', [from, slot, 'pieces'], r => done(r, 'scoop'), 'S'); bs.appendChild(b3);
        if (unfed) [b1, b2, b3].forEach(b => { b.disabled = true; });
        row.appendChild(bs); body.appendChild(row);
      }
      if (s.forklift?.at === 'market') S.forkCattle(s).forEach((cow, i) => {   // Build 474: the cattle on the forklift parked outside: sold as they are, or cut into beef
        const m = S.asBeef(s, cow), v = S.cowWorth(s, cow), BF = CONFIG.beef, fee = Math.round(v * BF.fee * 100) / 100, cuts = Math.round(v * BF.pieces.reduce((a, [k, n]) => a + BF.cuts[k] * n, 0) * 100) / 100, row = el('div', 'butch-row'), him = S.isBull(cow);
        const cv = document.createElement('canvas'), img = cowSprite(cow.look || 0, 0, him ? 'bull' : 'cow'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false; cx.drawImage(img, 0, 0); cv.style.width = `${img.width * 2}px`; cv.style.height = `${img.height * 2}px`; cv.style.imageRendering = 'pixelated'; row.appendChild(cv);
        const info = el('div', 'butch-info'); info.appendChild(el('div', '', `On the forklift: ${S.coatName(cow)} ${S.cowWord(s, cow).toLowerCase()}, ${S.cowKg(cow)} kg`));
        info.appendChild(el('div', 'muted', !m ? 'Not fed on your farm yet: the butcher takes them fed.' : `${formatMoney(v)} as ${him ? 'he' : 'she'} is · cut for ${formatMoney(fee)}: steaks, a roast, mince and bones, ${formatMoney(cuts)}`)); row.appendChild(info);
        const bs = el('div', 'butch-btns'), b1 = el('button', 'small primary', `Sell for ${formatMoney(v)}`), b2 = el('button', 'small', 'Cut into beef'); b1.onclick = () => this.cz('sellCow', [i, 0], r => done(r, 'coins'), 'S'); b2.onclick = () => this.cz('cutCow', [i, 0], r => done(r, 'scoop'), 'S'); if (!m) [b1, b2].forEach(b => { b.disabled = true; }); bs.append(b1, b2); row.appendChild(bs); body.appendChild(row);
      });
    }, 'butcher');
  }
  // Build 646: Farm 101, the book of every mechanic (Cillian: to find what you don't know; clear, cohesive, succinct, read
  // down, the focus words bold). A search box; chapters down the left; entries folded to their titles, a click opens one.
  // Typing searches every chapter; the matches open. H opens and closes it anywhere.
  openGuide(chapter = null, title = null) {
    const s = this.state; this.guideChap = chapter || this.guideChap || CHAPTERS[0].id; this.guideOpenSet = this.guideOpenSet || new Set(); this.guideQ = title ? '' : this.guideQ || ''; if (title) this.guideOpenSet.add(`${this.guideChap}:${title}`);   /* Build 649: opened at an entry */ this.guideTo = title;
    this.show('Farm 101', body => {
      const all = guideEntries(), inp = el('input'); inp.type = 'search'; inp.placeholder = 'Find a word: egg, pressure, forklift'; inp.value = this.guideQ; inp.spellcheck = false;
      const top = el('div', 'g-search'); top.appendChild(inp); body.appendChild(top);
      const wrap = el('div', 'g-wrap'), chaps = el('div', 'g-chaps'), list = el('div', 'g-list'); wrap.append(chaps, list); body.appendChild(wrap);
      const render = () => { chaps.innerHTML = ''; list.innerHTML = ''; const q = inp.value.trim(), pool = q ? guideFind(q, all) : all.filter(e => e.chapter === this.guideChap);
        for (const c of CHAPTERS) { const n = all.filter(e => e.chapter === c.id).length, b = el('button', 'g-chap' + (!q && c.id === this.guideChap ? ' on' : ''), `${esc(c.name)}${n || c.path ? '' : '<small>soon</small>'}`); b.disabled = !n && !c.path; b.onclick = () => { this.guideChap = c.id; inp.value = ''; this.guideQ = ''; render(); }; chaps.appendChild(b); }
        if (q) list.appendChild(el('div', 'g-found', pool.length ? `${pool.length} ${pool.length === 1 ? 'entry' : 'entries'} for "${esc(q)}"` : `Nothing for "${esc(q)}" . Try a shorter word`));
        if (!q && this.guideChap === 'path') { this.pathList(list, render); return; }   // Build 754
        for (const e of pool) { const key = `${e.chapter}:${e.title}`, open = q || this.guideOpenSet.has(key), row = el('div', 'g-entry' + (open ? ' open' : '')), head = el('div', 'g-head');
          if (e.icon) { try { head.appendChild(itemIcon(e.icon, s.species, 20)); } catch {} } head.appendChild(el('span', 'g-title', esc(e.title))); if (q) head.appendChild(el('small', 'g-chapname', esc(CHAPTERS.find(c => c.id === e.chapter)?.name || '')));
          head.onclick = () => { if (this.guideOpenSet.has(key)) this.guideOpenSet.delete(key); else this.guideOpenSet.add(key); render(); }; row.appendChild(head); if (open) for (const l of e.lines) row.appendChild(el('div', 'g-line', l)); list.appendChild(row); } };
      inp.oninput = () => { this.guideQ = inp.value; render(); }; render(); if (this.guideTo) { const want = this.guideTo; this.guideTo = null; setTimeout(() => { const t = [...list.querySelectorAll('.g-entry.open .g-title')].find(x => x.textContent === want); t?.closest('.g-entry')?.scrollIntoView({ block: 'start' }); }, 0); } else setTimeout(() => inp.focus(), 0);
      body.appendChild(el('div', 'pc-note', 'H opens this book anywhere. Type a word to search every chapter.'));
    }, 'guide');
  }
  // Build 754: the unlock path (Cillian: into the game). Each part of the farm, folded once all of it is open; a tick for what
  // is, the next with how far along it is, the rest greyed with what they need. Read off the farm each time it is drawn
  pathList(list, render) {
    const fmt = (q, v) => q.sales ? `$${Math.floor(v).toLocaleString('en-US')}` : Math.floor(v).toLocaleString('en-US'), shown = this.pathOpen || (this.pathOpen = new Set());
    for (const G of unlockPath(this.state)) {
      const n = G.steps.filter(q => q.done).length, all = n === G.steps.length, open = !all || shown.has(G.name), box = el('div', 'up-group' + (all ? ' all' : '')), head = el('div', 'up-head', `<span>${esc(G.name)}</span><small>${n} of ${G.steps.length}</small>`);
      if (all) { head.classList.add('fold'); head.onclick = () => { if (shown.has(G.name)) shown.delete(G.name); else shown.add(G.name); render(); }; } box.appendChild(head);
      if (open) for (const q of G.steps) { const row = el('div', `up-step ${q.status}`); row.appendChild(el('i')); const t = el('div', 'up-text', `<b>${esc(q.name)}</b><span>${esc(unlockWords(q))}</span>${q.what && q.status !== 'later' ? `<p>${esc(q.what)}</p>` : ''}`);
        if (q.status === 'next' && q.of > 1) t.appendChild(el('div', 'up-bar', `<div><i style="width:${Math.round(q.have / q.of * 100)}%"></i></div><small>${fmt(q, q.have)} / ${fmt(q, q.of)}</small>`)); row.appendChild(t); box.appendChild(row); }
      list.appendChild(box);
    }
  }
  openSettings() {
    const g = this.game, s = this.state;   // Build 193: the notebook button (Build 166) needs the farm; without it Settings never opened
    this.show('Settings', body => {
      // sound: three sliders and a mute, kept in the browser rather than the save
      const snd = g.sound, P = snd.prefs;
      { const grid = el('div', 'set-grid');   // Build 647: one grid of equal buttons (Cillian: cramped)
        for (const [label, cls, fn] of [['Farm 101', 'primary', () => this.openGuide()], ['Statistics', 'primary', () => this.openStats()], ['How the farm runs itself', 'primary', () => this.openHowTo('water', 'machine')], ['Recent updates', null, () => this.openNews(CHANGES.slice(0, 6), true)], [g.coop?.visiting ? 'Co-op: leave' : 'Co-op: play together', 'primary', () => this.openCoop()]]) { const b = el('button', cls, label); b.onclick = fn; grid.appendChild(b); }
        body.appendChild(grid); }   // Build 646, 202, 339, 365, 279
      { const W = g.coop?.who() || []; if (W.length) { body.appendChild(el('div', 'pc-sec', `Playing now · ${W.length}`)); const PLACE = { farm: 'on the farm', road: 'on the road', square: 'at the market', hall: 'in the Exchange', butcher: 'at the butcher', cellar: 'in the Root Cellar', vault: 'in the Vault', cave: 'in the ageing cave', store: 'in the ice cream store', fish: 'at the fish market', concourse: 'at the racecourse', course: 'at the racecourse' };
        const list = el('div', 'who-list'); for (const P of W) { const r = el('div', 'who-row'), cv = document.createElement('canvas'); cv.width = 16; cv.height = 22; cv.className = 'coop-face'; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(farmerSprite(P.look || 0, 'down', 0), 0, 0); r.style.setProperty('--tag', lookTag(P.look)); r.append(cv, el('div', 'grow', `<b>${esc(P.name || 'Farmer')}</b>${P.mine ? ' <span class="muted">· you</span>' : P.slot === 0 ? ' <span class="muted">· host</span>' : ''}<br><span class="muted">${PLACE[P.place] || 'about'}</span>`)); list.appendChild(r); } body.appendChild(list); } }
      body.appendChild(el('div', 'pc-sec', 'Sound'));
      const slider = (label, key) => {
        const row = el('div', 'set-row'); row.appendChild(el('span', null, label));
        const r = el('input'); r.type = 'range'; r.min = 0; r.max = 100; r.value = Math.round(P[key] * 100);
        const val = el('span', 'set-val', `${r.value}%`);
        r.oninput = () => { snd.set(key, r.value / 100); val.textContent = `${r.value}%`; }; r.onchange = () => { snd.unlock(); if (key !== 'music') snd.play('coin'); };
        row.appendChild(r); row.appendChild(val); body.appendChild(row);
      };
      slider('Master', 'master'); slider('Effects', 'sfx'); slider('Music', 'music');
      const mute = el('label', 'set-row'); const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!P.muted; cb.onchange = () => snd.set('muted', cb.checked);
      mute.appendChild(cb); mute.appendChild(el('span', null, 'Mute everything')); body.appendChild(mute);
      body.appendChild(el('div', 'pc-sec', 'Christmas'));   // Build 622: a look only, kept in the browser
      { const row = el('label', 'set-row'); const xb = el('input'); xb.type = 'checkbox'; xb.checked = festive(); xb.onchange = () => { setFestive(xb.checked ? 'on' : 'off'); this.refresh(); }; row.appendChild(xb); row.appendChild(el('span', null, 'Lights and decorations')); body.appendChild(row);
        body.appendChild(el('div', 'pc-note', `On by itself from 1 December to 6 January${festivePref() ? ', set by hand for now' : ''}. A look only: nothing in the game changes.`)); }
      body.appendChild(el('div', 'pc-sec', 'The model farm'));
      { const demo = el('button', 'primary', g.demo ? 'Back to my farm' : 'Visit the model farm'); demo.onclick = () => { location.search = g.demo ? '' : '?demo'; }; body.appendChild(demo); body.appendChild(el('div', 'pc-note', g.demo ? 'This is the guide farm. Nothing here is saved.' : 'A farm with every machine set up and running, to walk through and hover: the block of beds, the planter, the picker, the belt, the splitter, the dryer, the truck. Your own farm is untouched.')); }
      // view: how big a tile is. Wide suits a half-screen window beside a video.
      body.appendChild(el('div', 'pc-sec', 'Co-op'));   // Build 818
      { const row = el('label', 'set-row'), xb = el('input'); xb.type = 'checkbox'; xb.className = 'set-pages'; xb.checked = friendPages(); xb.onchange = () => setFriendPages(xb.checked); row.append(xb, el('span', null, 'Show me the page when a friend opens something')); body.append(row, el('div', 'pc-note', 'Off: a short line tells you, and nothing covers your screen. What you open yourself always shows.')); }
      body.appendChild(el('div', 'pc-sec', 'View'));
      const vrow = el('div', 'set-row'); vrow.appendChild(el('span', null, 'Zoom'));
      for (const [label, sc] of [['Close', 4], ['Wide', 3]]) { const b = el('button', CONFIG.scale === sc ? 'primary small' : 'small', label); b.onclick = () => { try { localStorage.setItem('farm-scale', String(sc)); } catch {} g.save(); location.reload(); }; vrow.appendChild(b); }
      vrow.appendChild(el('span', 'muted', 'reloads the page'));
      body.appendChild(vrow);
      { const row = el('label', 'set-row'), xb = el('input'); xb.type = 'checkbox'; xb.className = 'set-tipsy'; xb.checked = tipsyScreen(); xb.onchange = () => setTipsyScreen(xb.checked); row.append(xb, el('span', null, 'Tipsy: soft edges and seeing double')); body.append(row, el('div', 'pc-note', 'Off: you still stumble about, but the screen stays clear and still.')); }   // Build 819
      const rrow = el('div', 'set-row'); rrow.appendChild(el('span', null, 'Drawing'));
      for (const [label, mode] of [['Sharp', 'sharp'], ['Fast', 'fast']]) { const b = el('button', CONFIG.render === mode ? 'primary small' : 'small', label); b.onclick = () => { try { localStorage.setItem('farm-render', mode); } catch {} g.save(); location.reload(); }; rrow.appendChild(b); }
      rrow.appendChild(el('span', 'muted', 'Fast helps an old machine'));
      body.appendChild(rrow);
      { const r = el('div', 'coop-row'), b = el('button', 'small', 'Your farmer: change your look'); b.onclick = () => this.openLookMaker(); r.appendChild(b); body.appendChild(r); }   // Build 319
      // Build 338: your name, as your friends see it and on your kitchen's labels; and who is playing now
      { const r = el('div', 'set-row'), inp = el('input'), visiting = !!g.coop?.visiting; r.appendChild(el('span', null, 'Name')); inp.type = 'text'; inp.maxLength = 14; inp.className = 'label-name'; inp.value = (visiting ? g.coop.myName : s.player?.name) || ''; inp.placeholder = 'your name'; inp.disabled = visiting || !!g.demo;
        const set = () => { const nm = inp.value.trim().replace(/\s+/g, ' ').slice(0, 14); if (!nm || nm === s.player?.name) return; s.player.name = nm; try { localStorage.setItem('farm-name', nm); } catch {} g.save(); g.coop?.markDirty?.(); this.toast(`You are ${nm} now`); };
        inp.onchange = set; inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') inp.blur(); }; r.appendChild(inp); if (visiting) r.appendChild(el('span', 'muted', 'change it on your own farm')); body.appendChild(r); }
      body.appendChild(el('div', 'pc-sec', 'Controls'));   // Build 312: every key and click, as a list
      { const box = el('div', 'ctl-list'); for (const [keys, what] of CONTROLS) { const k = el('div', 'ctl-keys'); for (const c of keys) k.appendChild(el('kbd', null, esc(c))); box.append(k, el('div', null, esc(what))); } body.appendChild(box); }
      body.appendChild(el('div', 'pc-sec', 'Save'));
      body.appendChild(el('div', null, 'The game saves when you sleep and every 30 seconds. The farm stands still while the game is closed or the tab is hidden: nothing grows, dries or withers behind your back.'));
      // Build 313: the two save slots, each with its download; an import asks which slot, and warns before it replaces a farm
      const host = !g.coop?.visiting && !g.demo;
      if (host) { const box = el('div', 'save-slots'); for (let i = 0; i < SLOTS; i++) { const r = el('div', 'save-slot'); r.appendChild(el('div', 'grow', `<b>Slot ${i + 1}${i === activeSlot() && !g.title ? ' · playing now' : ''}</b><br><span>${esc(this.slotLine(i))}</span>`)); if (slotRaw(i)) { const d = el('button', 'small', 'Download'); d.onclick = () => this.downloadSlot(i); r.appendChild(d); } box.appendChild(r); } body.appendChild(box); }
      const row = el('div'), ask = el('div', 'imp-ask'); row.style.margin = '8px 0';
      const take = (text, i) => { try { g.importSave(text, i); this.toast('Imported'); this.closePanel(); } catch (e) { this.toast('Import failed: ' + e.message); } };
      const askSlot = text => { try { deserialize(text); } catch (e) { return this.toast('Import failed: ' + e.message); } ask.innerHTML = ''; ask.appendChild(el('div', 'pc-note', 'Import into which slot?'));
        for (let i = 0; i < SLOTS; i++) { const b = el('button', 'small', `Slot ${i + 1}: ${esc(this.slotLine(i))}`); b.onclick = () => { if (!slotRaw(i)) return take(text, i); ask.innerHTML = ''; ask.appendChild(el('div', 'pc-row trait bad', `This replaces ${esc(this.slotLine(i))}. Download it first to keep it.`)); for (const [w, f] of [['Download it', () => this.downloadSlot(i)], ['Replace it', () => take(text, i)], ['Cancel', () => { ask.innerHTML = ''; }]]) { const c = el('button', 'small', w); c.onclick = f; ask.appendChild(c); ask.appendChild(document.createTextNode(' ')); } }; ask.appendChild(b); ask.appendChild(document.createTextNode(' ')); }
        const c = el('button', 'small', 'Cancel'); c.onclick = () => { ask.innerHTML = ''; }; ask.appendChild(c); };
      const save = el('button', null, 'Save now'); save.onclick = () => { g.save(); this.toast('Saved'); };
      const exp = el('button', null, 'Export to text'); exp.onclick = () => { ta.value = g.exportSave(); ta.select(); };
      const imp = el('button', null, 'Import from text'); imp.onclick = () => askSlot(ta.value);
      const file = el('input'); file.type = 'file'; file.accept = '.txt,.json,text/plain'; file.style.display = 'none'; file.onchange = async () => { const f = file.files?.[0]; if (f) askSlot(await f.text()); file.value = ''; };
      const impF = el('button', null, 'Import from file'); impF.onclick = () => file.click(); body.appendChild(file);
      const reset = el('button', null, 'Title screen'); reset.onclick = () => g.toTitle();   // Build 117: a new farm starts from the title, where the old one is put aside first
      if (g.coop?.visiting) { reset.textContent = 'Leave, to the title'; reset.onclick = () => { g.coop.leave(); g.toTitle(); }; }   // Build 290: on a friend's farm nothing saves here and nothing is imported over theirs
      for (const b of host ? [save, exp, imp, impF, reset] : [reset]) {   // Build 313: saving and moving farms is the host's; a guest has none of it
        row.appendChild(b); row.appendChild(document.createTextNode(' ')); }
      // Build 152: the problem report: errors and lag spikes the game noticed, to copy and send
      const gd = g.coop?.visiting ? (this.guestGuide = this.guestGuide || { small: false, hidden: false }) : null;   // Build 292: on a friend's farm, your own notebook's
      const guideBtn = el('button', null, (gd || s.guide)?.hidden ? 'Show the notebook' : 'Hide the notebook'); guideBtn.onclick = () => { if (gd) gd.hidden = !gd.hidden; else { s.guide = s.guide || {}; s.guide.hidden = !s.guide.hidden; } this.guideKey = null; this.refresh(); };   // Build 166
      row.appendChild(guideBtn); row.appendChild(document.createTextNode(' '));
      const diagBtn = el('button', null, 'Problem report'); diagBtn.onclick = () => { ta.value = DIAG.report(); ta.select(); this.toast('Copy the text below and send it over'); };
      const diagClr = el('button', null, 'Clear report'); diagClr.onclick = () => { DIAG.clearDiag(); this.toast('Cleared'); };
      row.appendChild(diagBtn); row.appendChild(document.createTextNode(' ')); row.appendChild(diagClr);
      body.appendChild(row); body.appendChild(ask);
      const ta = el('textarea'); ta.placeholder = 'Save text appears here / paste a save here'; body.appendChild(ta);
      // copies kept by the loader (Build 102): the farm as it was before the last update, and a farm this version could not open
      const before = savedCopy('backup'), lost = savedCopy('rescue');
      if (lost) {
        body.appendChild(el('div', 'pc-row trait bad', `Your old farm could not be opened by this version (${lost.error}). It is kept here untouched.`));
        const r2 = el('div'); r2.style.margin = '6px 0';
        const show = el('button', null, 'Show the old farm\'s save'); show.onclick = () => { ta.value = lost.save; ta.select(); };
        const again = el('button', null, 'Try opening it again'); again.onclick = () => { if (!confirm('Swap to the old farm? The farm you are playing now is replaced.')) return; try { g.retryRescue(lost.save); this.toast('Your old farm is back'); this.closePanel(); } catch (e) { this.toast('Still cannot open it: ' + e.message); } };
        for (const b of [show, again]) { r2.appendChild(b); r2.appendChild(document.createTextNode(' ')); }
        body.appendChild(r2);
      }
      if (before && before.build) {
        const r3 = el('div'); r3.style.margin = '6px 0';
        const b = el('button', 'small', typeof before.build === 'number' ? `Show the save from before the update (build ${before.build})` : 'Show the save of the farm last replaced'); b.onclick = () => { ta.value = before.save; ta.select(); };
        r3.appendChild(b); body.appendChild(r3);
      }
    });
  }
}

const FAMILY_WORD = { root: 'root vegetable', bush: 'fruit bush', vine: 'climbing vine', grain: 'grain', flower: 'flower', gourd: 'leafy sprawler', tree: 'small tree' };
function bar(pct, color, band = null) { return `<div class="pc-bar${band ? ' banded' : ''}">${band ? `<i class="pc-band" style="left:${band[0]}%;width:${band[1] - band[0]}%"></i>` : ''}<div style="width:${Math.max(0, Math.min(100, pct))}%;background:${color}"></div></div>`; }   // Build 406: band, a stretch marked under it (the soil's just-right water)
// The genes that matter to the farmer, each with a mark (▲ good, ▼ bad) and what it does. Shown as rows on the cards.
export function traitNotes(sp, state = null) {
  const g = sp.genome, out = [];
  if (g.family === 'grain') out.push({ word: 'grain', good: 1, why: 'hens and cows eat it as it is; the mill makes flour of it for bread', brief: 'feed, or flour at the mill' });   // Build 371: say so
  if (S.ripensOf(state, sp)) out.push({ word: 'ripens on plant', good: null, why: '+1 ★ at peak' });   // Build 346 (393: a fact of the crop, not a gene: no arrow)
  if (g.thirst < 0.3) out.push({ word: 'low water', good: 1, why: 'drinks less' });
  else if (g.thirst > 0.7) out.push({ word: 'thirsty', good: -1, why: 'dries the bed fast' });
  if (g.hardiness > 0.7) out.push({ word: 'hardy', good: 1, why: 'rarely withers' });
  else if (g.hardiness < 0.3) out.push({ word: 'fragile', good: -1, why: 'withers when dry or soggy' });
  if (g.size > 0.75) out.push({ word: 'big', good: 1, why: 'sells dearer' }); else if (g.size < 0.25) out.push({ word: 'small', good: -1, why: 'sells cheaper' });
  if (g.regrow) out.push({ word: 'regrows', good: 1, why: 'picks again' });
  if ((g.sugar ?? 0.4) >= 0.7) out.push({ word: 'sweet', good: 1, why: `dries to ×${(CONFIG.dried.base + CONFIG.dried.sugar * g.sugar).toFixed(1)}` }); else if ((g.sugar ?? 0.4) <= 0.25) out.push({ word: 'bland', good: -1, why: 'loses by drying: sell it fresh' });
  if ((g.skin ?? 0.5) <= 0.3) out.push({ word: 'thin skin', good: 1, why: 'dries fast' }); else if ((g.skin ?? 0.5) >= 0.7) out.push({ word: 'thick skin', good: -1, why: 'slow in the dryer' });
  if ((g.heat || 0) > 0.02) out.push({ word: g.heat >= 0.9 ? 'record heat' : g.heat >= 0.75 ? 'searing' : g.heat >= 0.55 ? 'very hot' : g.heat >= 0.25 ? 'hot' : 'mild', good: g.heat >= 0.75 ? 1 : 0, why: scovilleText(g.heat) + (g.heat >= 0.75 ? ' · rare' : '') });   // Build 192: heat, in Scoville
  if ((g.corm || 0) >= 0.5) out.push({ word: 'corm', good: 1, why: `sets no seed: regrows from its corm, now and then a corm to plant at harvest (about 1 in ${Math.round(1 / CONFIG.genetics.corm.drop)}); too delicate for a picker; rare, so it sells for more`, brief: 'regrows · pick by hand · rare' });   // Build 463
  if ((g.brew || 0) >= 0.5) out.push({ word: 'brews', good: 1, why: `a hop: it goes in the copper, makes the brew bitter, and its name, worth and colour go in the drink's; ${Math.round(CONFIG.genetics.brew.one * 100)}% of children keep it from one parent, ${Math.round(CONFIG.genetics.rareInheritBoth * 100)}% from two`, brief: 'a hop, for the copper' });   // Build 661
  if ((g.spice || 0) >= 0.05) out.push({ word: 'spice', good: 1, why: `sells ×${(1 + CONFIG.genetics.spiceValue * g.spice).toFixed(1)}; only a cross of two spiced parents keeps it`, brief: `sells ×${(1 + CONFIG.genetics.spiceValue * g.spice).toFixed(1)} · rare` });   // Build 430
  if ((g.warmth || 0) <= -0.2) out.push({ word: 'cold-loving', good: null, why: 'grows faster in winter, slower in summer', brief: 'fast in winter' }); else if ((g.warmth || 0) >= 0.3) out.push({ word: 'likes warmth', good: null, why: 'grows faster in summer, slower in winter', brief: 'fast in summer' });
  if ((g.vigor || 0) >= 0.05) out.push({ word: 'hybrid vigour', good: 1, why: `sells ×${(1 + CONFIG.genetics.vigorValue * g.vigor).toFixed(2)}` });
  const T = { golden: 'sells for 3×', glowing: 'rare: sells dearer', multiHarvest: 'regrows after each pick', frostHardy: 'rare: sells dearer' };
  for (const [k, v] of Object.entries(g.traits)) if (v) out.push({ word: '★ ' + k.replace(/([A-Z])/g, ' $1').toLowerCase(), good: 1, why: T[k] || 'rare' });
  if (sp.sterile) out.push({ word: 'sterile', good: -1, why: 'its seeds are dead' });
  return out;
}
// Build 428: the crop in numbers (weight, sugar, acidity) above its traits, and what it does eaten raw
const measureRows = (sp, state, brief = false) => { if (!sp?.genome?.family) return ''; const kg = MS.weightKg(sp), su = MS.sugarG(sp), ph = MS.acidPh(sp, state), raw = MS.rawWords(sp, state);
  return `${brief ? '' : `<div class="pc-row"><span>Family</span><span>${esc(sp.genome.family[0].toUpperCase() + sp.genome.family.slice(1))}</span></div>`}<div class="pc-row"><span>Weight</span><span>~${MS.weightWord(kg)}${brief ? ` · ${esc(sp.genome.family)}` : ' each'}</span></div><div class="pc-row"><span>Sugar</span><span>${su.toFixed(1)} g per 100 g · ${MS.sweetWord(su)}</span></div><div class="pc-row"><span>Acidity</span><span>pH ${ph.toFixed(1)} · ${MS.sourWord(ph)}</span></div>${raw.length ? `<div class="pc-note">Eaten raw: ${raw.join(', ')}.</div>` : ''}`; };
export const traitRows = (sp, state = null, brief = false) => measureRows(sp, state, brief) + traitNotes(sp, state).map(n => `<div class="pc-row trait ${n.good == null ? 'plain' : n.good > 0 ? 'good' : n.good < 0 ? 'bad' : 'heat'}"><span>${n.good > 0 ? '▲' : n.good < 0 ? '▼' : '•'} ${esc(n.word)}</span><span>${esc(brief && n.brief || n.why)}</span></div>`).join('');
export function traitList(sp) {
  const g = sp.genome, out = [];
  out.push(shapeWord(g));
  if (g.pattern !== 'none') out.push(g.pattern);
  if (g.regrow) out.push('regrows');
  if (g.thirst < 0.3) out.push('needs little water'); else if (g.thirst > 0.7) out.push('thirsty');
  if (g.hardiness > 0.7) out.push('hardy'); else if (g.hardiness < 0.3) out.push('fragile');
  if (g.size > 0.75) out.push('big'); else if (g.size < 0.25) out.push('small');
  for (const [k, v] of Object.entries(g.traits)) if (v) out.push('★ ' + k.replace(/([A-Z])/g, ' $1').toLowerCase());
  if (sp.sterile) out.push('sterile');
  return out;
}
// a gene name as a farmer would say it
const MUT_WORD = { family: 'new family', archetype: 'new shape', surface: 'new skin', pattern: 'new pattern', hue1: 'colour', sat1: 'colour', light1: 'colour', hue2: 'second colour', sat2: 'second colour', light2: 'second colour', leafHue: 'leaf colour', leafShape: 'leaf shape', leafDensity: 'leafiness', size: 'size', count: 'yield', growHours: 'growth speed', thirst: 'thirst', hardiness: 'hardiness', regrow: 'regrowth', elongation: 'shape', width: 'shape', tip: 'shape', curve: 'shape', ribs: 'shape', bumpiness: 'shape', bulge: 'shape', pinch: 'shape', height: 'height', top: 'top', ripeHours: 'ripening', heat: 'heat' };
export function mutationWord(m) { if (m.startsWith('trait:')) return '★ ' + m.slice(6).replace(/([A-Z])/g, ' $1').toLowerCase(); return MUT_WORD[m] || m; }
export function describeBreed(s, r) {
  const name = r.species ? s.species[r.species]?.name : '';
  switch (r.outcome) {
    case 'success': return `${r.parents.join(' × ')} → ${r.isNew ? 'new species: ' : ''}${name}. ${r.seeds} seeds wait on the bench.${r.mutations.length ? ' Changed: ' + r.mutations.map(mutationWord).join(', ') + '.' : ''}`;
    case 'sterile': return `${r.parents.join(' × ')} → ${name}. It grows, but makes no seeds. 1 seed waits on the bench.`;
    case 'wither': return `${r.parents.join(' × ')} → the seedling withered. Nothing survived.`;
    case 'revert': return `${r.parents.join(' × ')} → it reverted to ${name}. 2 seeds wait on the bench.`;
  }
  return '';
}

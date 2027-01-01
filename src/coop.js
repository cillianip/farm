// Build 279: co-op, the game's side of it. The host's tab runs the farm as always and sends it to each guest: the whole farm
// every two seconds (packed small), and where everyone is fifteen times a second so the others glide rather than jump.
// Build 281: a lobby, and a farmer each. Friends link up while the host is on the title screen and gather in up to four
// slots; the host picks the farm (carry on, or a new one everyone starts together) and presses Play. Each guest walks
// their own farmer on their own screen; everyone sees everyone. Working the farm together is the next step: for now a
// guest walks and looks. Someone can join a game already going: they come in by the house. Their own farm stays saved
// and untouched in their browser, and they keep a copy of the shared farm in case the host's computer is lost.
import { Link, packFarm, unpackFarm } from './net.js';
import { boomNews, boomLay, boomHear, beltsOn } from './booms.js';   // Build 802
import { overlay, applyGuess, guessPress, guessHold, GUESS_KEEP } from './guess.js';   // Build 769
import { slimPose, fullPose, holdDrift, farmParts, deltaJson, applyDelta, partsSum } from './farmdelta.js';   // Build 746: what changed, not the whole farm
import { relay, tidyCode } from './relay.js';   // Build 659: the code server
import { serialize, deserialize } from './save.js';
import { CONFIG } from './config.js';
import * as CRs from './course.js';   // Build 484
import { crowdFill } from './races.js';   // Build 532: the stand's crowd of the day
import { PLAYER_START, tileAt } from './world.js';
import { makeInventory } from './items.js';
import { drainNeeds } from './sim.js';
import * as S from './sim.js';
import * as M from './market.js';
import * as CZ from './casino.js';
import * as ST from './station.js';   // Build 381
import { formatMoney } from './economy.js';
import { LOOK_COUNT, playerLook, setPlayerLook, normLook, lookParts } from './render/sprites.js';
import { inRoot, panelSnapshot, pathFrom, standIn } from './ui.js';

// Build 283: your farmer's look, kept in the browser (not the save): yours on every farm, and what you ask for when you join
export const LOOK_KEY = 'farm.look';
export const savedLook = () => { try { const v = localStorage.getItem(LOOK_KEY) || ''; return normLook(v.startsWith('c:') ? v : +v || 0); } catch { return 0; } };   // Build 319: a ready look's number, or a code of your own

// Build 282: what is each farmer's own, not the farm's (Build 350: listed in farmer.js). A guest keeps theirs across each
// copy of the farm the host sends; the host's own are kept aside to draw the host by.
import { OWN_KEYS, dress } from './farmer.js';
import { roadFalls, roadNow } from './tipsy.js'; import { tipsyOf } from './food.js';   // Build 830
export { OWN_KEYS };
// a friend arrives with their own hoe and watering can: the rack's pair is the host's
const freshOwn = () => ({ inventory: { ...makeInventory(CONFIG.inventory.slots), slots: [{ kind: 'tool', tool: 'hoe', qty: 1 }, { kind: 'tool', tool: 'can', qty: 1 }, ...new Array(Math.max(0, CONFIG.inventory.slots - 2)).fill(null)], pocket: true, basket: 0 }, carrying: null, carriedCrate: null, carriedThing: null, carriedChest: null, energy: CONFIG.energy.max, energyMax: CONFIG.energy.max, hunger: 100, thirst: 100, effects: {}, can: { water: 0 } });
// Build 284: the game's own hands, per farmer: what is in hand, the action running, a press being held, the cursor and the
// rest. The host keeps a set for each guest and swaps it in to run their clicks (game.asGuest)
export const GUEST_HANDS = ['selected', 'action', 'press', 'hit', 'mouse', 'mouseHeld', 'holdFrom', 'holdPath', 'holdLift', 'lastHoldKey', 'holdT', 'dropAgain', 'drag', 'forkAnim', 'rollV', 'jolt', 'moving', 'walkT', 'landMode', 'heldKey', 'heldLabel', 'wasTired', 'wasHeavy', 'hotbarHover', 'playerFx', 'trip', 'travelling', 'stairs'];
const hands = () => ({ selected: 0, action: null, press: null, hit: null, mouse: { x: 0, y: 0, tx: 0, ty: 0, inside: true }, mouseHeld: false, holdFrom: null, holdPath: false, holdLift: false, lastHoldKey: null, holdT: 0, dropAgain: false, drag: null, forkAnim: null, rollV: 0, jolt: 0, moving: false, walkT: 0, landMode: false, heldKey: '', heldLabel: null, wasTired: false, wasHeavy: false, hotbarHover: -1, playerFx: null, trip: null, travelling: false, stairs: null });
// how far along the road, and face down on it or not (830)
const roadWord = (dest, falls, t, s) => { const N = roadNow(falls, t - 0.35), w = { home: dest === 'farm', k: +Math.max(0, Math.min(1, (N.walked + 0.35) / (s || 1))).toFixed(4), s }; if (N.down != null) w.down = +N.down.toFixed(2); return w; };
// how a farmer looks this moment, for every screen: where, which way, at what, what in hand, what overhead, what they ate
function pose(base, own, g, extra) {
  const a = g.action, slots = own.inventory?.slots || [], held = a ? slots[a.slot] : slots[g.selected];
  const fx = {}; for (const [k, e] of Object.entries(own.effects || {})) if (e) fx[k] = e;
  return { ...base, act: a ? { type: a.type, t: +a.t.toFixed(2), dur: a.dur, x: a.x, y: a.y, src: a.cistern ? 'tank' : a.clean ? 'clean' : null } : null, held: held || null, carrying: own.carrying || null, cc: own.carriedCrate || null, ride: own.riding?.h || null, ct: own.carriedThing || null, ch: own.carriedChest || null, fx, ...extra };
}

// Build 798: what a guest's own screen may draw before the host's copy comes: plain panels, nothing that acts as it opens
const PEEKS = new Set(['chest', 'fchest', 'bench', 'seedrack', 'compost', 'crate', 'board', 'truck', 'dryer', 'henhouse', 'barn', 'stable', 'planter', 'stove', 'dispatch', 'sugarworks', 'mill', 'churn', 'mashtun', 'copper', 'cheesevat', 'icemachine', 'crock', 'bowl', 'oven', 'fridge', 'freezer', 'stockboard', 'kettle', 'packer', 'mixer', 'proofer', 'tunnel', 'vat', 'chopper', 'stockpot', 'piefill']);
const QUIET = new Proxy({}, { get: () => () => {} });

const quick = (l, m) => l.quick ? l.quick(m) : l.behind ? false : l.send(m);

// Build 291: the cellar's games a guest plays on their own screen (drawn there, smoothly), and the moves they may ask of the host
export const LOCAL_GAMES = ['openWheel', 'openBasket', 'openRace', 'openEgg', 'openClock', 'openCrash', 'openBlackjack', 'openPachinko', 'openPlinko', 'openCutboard', 'openCakeTable', 'openCakeAsk', 'openCakeOrders', 'openRoots', 'openComputer', 'openOffer', 'openPictures', 'openEasel', 'openFault'];   /* Build 738: Root war was left off: a guest's bets never went on */
export const LOCAL_KEYS = new Set(['stand', 'raceres', 'wheel', 'basket', 'roots', 'egg', 'crash', 'bj', 'pk', 'plinko', 'cutboard', 'caketable', 'cakeask', 'cakeorders', 'computer', 'artoffer', 'pictures', 'easel', 'fault']);
const CAKE_MOVES = new Set(['putLayer', 'takeLayer', 'saveDeco', 'boxCake', 'binCake']);   /* Build 835: the decorating table */
const ORDER_MOVES = new Set(['cakeStay', 'cakeYes', 'cakeNo', 'giveCake', 'leaveCake', 'takeCakeBack']);   /* Build 836: cake orders, at the market */
const S_MOVES = new Set([...CAKE_MOVES, 'layOutLots', 'takeBackLots', 'sellFishLot', 'nameHorse', 'buyAle', 'sellCask', 'toRidingSchool', 'placeBet', 'addHorse', 'feedStable', 'mountHorse', 'dismountHorse', 'sellCow', 'cutCow', 'markForButcher', 'takeMilk', 'addCow', 'feedBarn', 'takeEggs', 'takeEgg', 'pickHen', 'addHen', 'crateBird', 'setHatch', 'sellBirds', 'cutBirds', 'releaseBirds', 'crateToBarrow', 'chopAt', 'cutBread', 'cutCheese', 'takeChopped', 'takeSlices', 'offBoard', 'putOnBoard', 'fillPie', 'unfillPie', 'setLid', 'closePie']);   // Build 294: and filling a pie   // Build 292: the cutting board's, at (x, y)
const CZ_MOVES = new Set(['spinWheel', 'wheelLog', 'basketStart', 'basketDraw', 'basketCash', 'rootsPost', 'rootsNext', 'rootsStart', 'eggStart', 'eggPlay', 'eggCall', 'eggNextRound', 'eggBotStep', 'eggSeen', 'crashStart', 'crashCash', 'crashEnd', 'bjDeal', 'bjHit', 'bjStand', 'bjDouble', 'bjSplit', 'pkShoot', 'pkFeed', 'plinkoDrop']);
export const COOP_BACKUP_KEY = 'farm-coop-backup';
const NO_LINK = 'Could not reach the other device. Check you are both on the same Wi-Fi, and turn off any VPN on both. Then the host makes a new code and you swap again.';
// Build 659: online, the code reached the friend but the link never opened: the networks between would not let it through
const NO_LINK_NET = 'The link did not open. You do not need the same Wi-Fi, but you both need internet: check that, turn off any VPN, both refresh the page, then try again with a new code.';
const FARM_EVERY = 2000, ME_EVERY = 66, QUICK_EVERY = 100, BACKUP_EVERY = 30000, FULL_EVERY = 30000;   // Build 746: the whole farm at least this often, the changes between
// where each player stands when they come in, beside the host by the house door
export const SPOTS = [[0, 0], [1, 0.1], [-1, 0.1], [0, 1], [2, 0.2], [-2, 0.2]];   /* Build 745: six */
// Build 286: where each farmer sits on the porch steps to wait for the others at bedtime
export const BED_SEATS = [[27.4, 18.05], [28.4, 18.05], [26.9, 17.55], [28.9, 17.55], [26.35, 18.1], [29.45, 18.1]];   /* Build 745: the fifth and sixth on the grass either side of the bottom step */   // Build 292: two on the bottom step, two on the one above

export class Coop {
  constructor(game) {
    this.game = game; this.role = null; this.links = []; this.pending = null; this.status = null;
    this.host = ''; this.slot = 0; this.lobby = null; this.own = null; this.me = null; this.fresh = false; this.pick = 'continue'; this.look = 0;
    this.peers = new Map(); this.lastFarm = 0; this.lastMe = 0; this.lastBackup = 0; this.packing = false; this.sentPhase = null;
  }
  get snd() { const gs = this.game.sound; if (!this.game.guest && !gs?.guestProxy) this.realSound = gs; return this.realSound && !this.realSound.guestProxy ? this.realSound : gs?.guestProxy ? { play() {} } : gs; }   /* Build 738: never a guest's stand-in speaker (it called itself for ever: a guest's Root war never planted) */   // and the host's own speaker
  get ui() { if (!this.game.guest) this.realUI = this.game.ui; return this.realUI || this.game.ui; }   // Build 285: the host's own screen, even while a guest's is swapped in
  get max() { return CONFIG.coop?.maxPlayers || 4; }
  get guests() { return this.links.filter(l => l.state === 'open' && l.name); }
  get visiting() { return this.role === 'guest' && !!this.own; }   // on someone else's farm
  get inLobby() { return this.role === 'guest' && !this.own; }      // linked, waiting for the host to press Play
  get phase() { return this.game.title ? 'lobby' : 'play'; }          // the host: the lobby is the title screen
  // close every link on purpose: no "the link closed" messages for it
  hush() { const ls = this.links; this.wasOnline = ls.some(l => l.online); this.links = []; for (const l of ls) { if (l.state === 'open') l.send({ t: 'bye' }); l.onClose = null; setTimeout(() => l.close(), 150); l.C?.skel?.remove(); } }   // Build 317: a goodbye first, so a leaving isn't taken for a drop
  // Build 280: how the link is going, for the Co-op panel: who ('host' or 'guest'), kind ('wait', 'busy', 'ok', 'fail') and words
  say(who, kind, text) { this.status = kind ? { who, kind, text } : null; this.redraw(); }
  redraw() { if (this.ui.openPanel?.key === 'coop') this.ui.refresh(); this.ui.coopBanner?.(); }
  // everyone in the game, the host first: { slot, name }
  roster() {
    if (this.role === 'host') return [{ slot: 0, name: this.game.state.player.name || 'Host', look: playerLook() }, ...this.guests.map(l => ({ slot: l.slot, name: l.name, look: l.look }))].sort((a, b) => a.slot - b.slot);
    return this.lobby?.players || [];
  }

  // ---------- the host ----------
  inviteLink() {
    if (this.role === 'guest' || this.role === 'joining') throw new Error('Leave the game you joined first');
    if (this.guests.length >= this.max - 1) throw new Error(`The game is full: ${this.max} players at most`);
    // Build 404: an unused code is set aside quietly. Closing it the usual way ran gone(), which, with no other link left,
    // stopped this game hosting before the new code was made: the friend then linked to a game that listed nobody
    { const P = this.pending; if (P && P.state !== 'open') { this.links = this.links.filter(x => x !== P); P.onClose = null; P.close(); } }
    this.role = 'host'; this.status = null;
    const L = this.pending = new Link({ onOpen: () => this.say('host', 'busy', 'Linked. Saying hello…'), onMsg: (m, l) => this.hostMsg(m, l), onClose: l => this.gone(l), onState: (st, l) => this.shaky(st, l.name) });
    this.links.push(L); return L;
  }
  async invite() { const L = this.inviteLink(); return await L.offer(); }
  // Build 659: over the internet: the note goes to the code server for six letters; the server is then asked every couple
  // of seconds for the friend's reply, for as long as the code keeps
  async inviteOnline() {
    const L = this.inviteLink(), ice = await relay.ice(), sdp = await L.offerSdp(ice), code = await relay.offer(sdp); L.code = code;
    const until = Date.now() + CONFIG.coop.codeMs;
    L.poll = setInterval(async () => {
      if (L.closed || L.state !== 'offered') return clearInterval(L.poll);
      if (Date.now() > until) { clearInterval(L.poll); this.say('host', 'fail', 'That code ran out (ten minutes).'); this.renewCode(); return; }
      let a = null; try { a = await relay.getAnswer(code); } catch {} if (!a || L.closed || L.state !== 'offered') return;
      clearInterval(L.poll); { const U = this.panelState(); if (U.letters === code) { U.letters = ''; U.spent = true; } } try { await L.acceptSdp(a); L.tried = true; this.say('host', 'busy', 'Your friend typed the code. Linking…'); setTimeout(() => { if (!L.closed && !L.name) L.close(); }, 25000); } catch (e) { this.say('host', 'fail', e.message || String(e)); }
    }, CONFIG.coop.poll);
    return code;
  }
  // Build 793: a code lets one friend in, then it is spent. It stayed on the host's screen, so the next friend typed it and was
  // told someone had answered it. Now it goes as it is used (or runs out, or fails), and while you are inviting the next one is there by itself
  async renewCode() {
    const U = this.panelState(); if (!U.letters && !U.spent) return; U.letters = ''; U.spent = false;
    if (this.ui.openPanel?.key !== 'coop' || U.paste || U.busy || this.role === 'guest' || this.role === 'joining' || this.guests.length >= this.max - 1) return this.redraw();
    const st = this.status; U.busy = 'make'; this.redraw(); try { const c = await this.inviteOnline(); U.letters = c; if (!this.status) this.status = st; } catch (e) { U.err = e.message || String(e); } U.busy = ''; this.redraw();
  }
  async acceptReply(code) {
    const L = this.pending; if (!L || L.closed) throw new Error('Make your code first'); await L.accept(code); L.tried = true; this.say('host', 'busy', 'Linking to your friend…');
    setTimeout(() => { if (!L.closed && !L.name) L.close(); }, 25000);   // never linked: give up and say so
  }
  // Start over: forget a half-made code
  dropPending() { const L = this.pending; this.pending = null; { const U = this.panelState(); U.letters = ''; U.spent = false; } if (L && !L.name) { this.links = this.links.filter(x => x !== L); L.onClose = null; L.close(); } if (this.role === 'host' && !this.links.length) this.role = null; this.status = null; }
  // Build 283: looks. Nobody shares one: a look someone else wears is skipped
  // Build 769: a guest's own field work, shown at once (guess.js). `doing` is the stroke now, `guesses` what it came to, till the host's farm has it
  guessDown(hold = false) {
    const g = this.game, s = g.state; if (!this.visiting || this.doing || g.trip || g.stairs || g.sleeping || g.ui.openPanel || g.landMode || g.pondMode) return false; const F = s.forklift, B = s.barrow; if ((F && F.by === this.slot) || (B && B.by === this.slot) || this.self?.ride || tipsyOf(s) > 1) return false;   /* 830: drunk, only the host knows where a stroke lands */
    const G = (hold ? guessHold : guessPress)(s, g.hotbarItem(), g.mouse.tx, g.mouse.ty, g.hit); if (!G || (this.guesses || []).some(q => q.x === G.x && q.y === G.y)) return false;
    const now = performance.now(), wait = (this.rtt || 100) + GUESS_KEEP; g.facePoint(G.x + 0.5, G.y + 0.5); this.guessKey = `${g.mouse.tx},${g.mouse.ty}`;
    if (!G.dur) { this.guessed(G, now); g.sound.play('harvest'); g.applyFx('burst', { x: G.x + 0.5, y: G.y + 0.55 }); this.echo('harvest', now + wait); this.echo('burst', now + wait); return true; }
    this.doing = { ...G, t: 0, slot: g.selected, held: g.hotbarItem(), src: G.type === 'water' && s.can?.clean ? 'clean' : null, next: 0 }; this.echo(g.actSound(G.type), now + G.dur * 1000 + wait); return true;
  }
  guessed(G, now) { G.until = now + (this.rtt || 100) + GUESS_KEEP; applyGuess(this.game.state, G); (this.guesses || (this.guesses = [])).push(G); }
  // a sound or a puff the host will send back for what this screen has already shown
  echo(n, until) { (this.echoes || (this.echoes = new Map())).set(n, until); }
  echoed(n) { return (this.echoes?.get(n) || 0) > performance.now(); }
  // Build 802: the farm's clock on a friend's screen, running on between what the host sends (never a small step back: a copy of the farm is a second old by the time it is read)
  farmNow() { const F = this.clockF, s = this.game.state; return F ? F.m + Math.min(6, (performance.now() - F.at) / 1000 * S.gameMinutesPerRealSecond()) : s.minutes; }
  beltsRun() { if (this.clockF && this.myGuestPlace() === 'farm') beltsOn(this.game.state, this.farmNow()); }   // Build 803
  setClock(m) { if (this.clockF) { const n = this.farmNow(); if (m < n && n - m < 4) m = n; } this.clockF = { m, at: performance.now() }; }
  guessTick(dt) {
    const g = this.game, now = performance.now(), D = this.doing; if (!this.visiting) { this.doing = null; this.guesses = []; return; }
    if (D) { D.t += dt; const p = g.actPeriod(D.type); if (D.t >= D.next && (D.next === 0 || (p && D.next < D.dur - 0.08))) { g.sound.play(g.actSound(D.type)); D.next += p || 1e9; }
      if (g.selected !== D.slot) { this.doing = null; return; }   /* another pocket stops it, as it does on the host */
      if (D.t >= D.dur) { this.doing = null; this.last = { type: D.type, x: D.x, y: D.y, until: now + (this.rtt || 100) + GUESS_KEEP }; this.guessed({ type: D.type, x: D.x, y: D.y, species: D.species }, now); if (D.type === 'plant') { g.applyFx('plant', { x: D.x, y: D.y }); this.echo('plant!', now + (this.rtt || 100) + GUESS_KEEP); } this.holdAt = now + 120; } return; }
    if (g.mouseHeld && !g.holdLift && now >= (this.holdAt || 0) && !g.drag && `${g.mouse.tx},${g.mouse.ty}` !== this.guessKey) this.guessDown(true);
  }
  // your own farmer as drawn here: the stroke from this screen; the host's telling of the same one is not shown again after it
  get selfNow() { const P = this.self, D = this.doing; if (!P) return P; if (D) return { ...P, held: D.held, act: { type: D.type, t: D.t, dur: D.dur, x: D.x, y: D.y, src: D.src } }; const L = this.last, a = P.act; return a && L && performance.now() < L.until && a.type === L.type && a.x === L.x && a.y === L.y ? { ...P, act: null } : P; }
  // Build 766: how a friend is linked, for the Co-op panel: direct or through the relay, and the time there and back
  linkWord(slot) { const l = this.role === 'host' ? this.guests.find(q => q.slot === slot) : slot === 0 ? this.links[0] : null, ms = this.role === 'host' ? l?.rtt : this.rtt; return !l ? '' : [l.path === 'relay' ? 'Cloudflare' : l.path === 'direct' ? 'Direct' : '', ms != null ? `${Math.max(1, Math.round(ms))} ms` : ''].filter(Boolean).join('<br>'); }
  get mySlot() { return this.role === 'guest' ? this.slot : 0; }
  get myLook() { return this.role === 'guest' ? this.look : playerLook(); }
  takenLooks(but) { return new Set(this.roster().filter(p => p.slot !== but).map(p => p.look)); }
  freeLook(want, slot) { if (lookParts(want)) return want;   // Build 319: a look of your own: shared looks only matter among the ready ones
    const T = this.takenLooks(slot); for (let n = 0; n < LOOK_COUNT; n++) { const k = ((want | 0) + n) % LOOK_COUNT; if (!T.has(k)) return k; } return 0; }
  cycleLook(d) { const T = this.takenLooks(this.mySlot); let k = typeof this.myLook === 'number' ? this.myLook : 0; for (let n = 0; n < LOOK_COUNT; n++) { k = (k + d + LOOK_COUNT) % LOOK_COUNT; if (!T.has(k)) break; } this.setLook(k); }
  setLook(k) {
    try { localStorage.setItem(LOOK_KEY, String(k)); } catch {}
    if (this.role === 'guest') { this.look = k; if (!this.own) setPlayerLook(k); this.links[0]?.send({ t: 'look', look: k }); this.redraw(); }
    else { setPlayerLook(k); if (this.role === 'host') this.sendLobby(); else this.redraw(); }
  }
  // Build 284: a guest's farmer on the host: their things (kept in the farm's save by name, so they come back to them), their
  // hands, where they stand and point, and a screen and speaker of their own (words and sounds go to them)
  makeCtx(l) {
    const s = this.game.state, book = s.coopPlayers || (s.coopPlayers = {}), own = book[l.name] || (book[l.name] = freshOwn()), [dx, dy] = SPOTS[l.slot % SPOTS.length];
    const back = this.spots?.get(l.name); this.spots?.delete(l.name);
    const C = { back: back || null, slot: l.slot, name: l.name, link: l, own, g: hands(), place: { at: false, room: 'square', farmPos: null }, player: { x: back ? back.x : PLAYER_START.x + dx, y: back ? back.y : PLAYER_START.y + dy, dir: back?.dir || 'down', name: l.name }, wx: PLAYER_START.x, wy: PLAYER_START.y, sent: '' };
    let lastNote = 0; const send = m => l.send(m);
    // Build 285: their screen. Words go to them; a panel opened for them is drawn here on a hidden copy, as them, and sent
    C.ui = new Proxy({}, { get: (_, k) => {
      if (k === 'toast') return (msg, kind) => { if (msg) send({ t: 'toast', msg, ...(kind === 'warn' ? { ok: false } : {}) }); };
      if (k === 'toastRes') return r => { if (r?.msg) send({ t: 'toast', msg: r.msg, ...(r.ok === false ? { ok: false } : {}) }); };   /* Build 750: refusals reach a guest (every one was dropped: Not hungry, and the rest) */
      if (k === 'openPanel') return C.rui?.openPanel || null;
      if (k === 'closePanel') return () => this.panelClose(C);
      if (k === 'refresh') return () => this.panelRefresh(C);
      if (LOCAL_GAMES.includes(k)) return (...args) => { this.panelClose(C); C.localGame = k; send({ t: 'game', m: k, args }); };   // Build 291: a table: opened on their screen
      const v = this.ui[k]; if (typeof v !== 'function') return v;
      if (/^open/.test(k) || k === 'show') return (...args) => this.panelOpen(C, k, args);
      return () => {};
    } });
    C.sound = new Proxy({}, { get: (_, k) => k === 'guestProxy' ? true : k === 'play' ? name => this.shareSound(name, C.player.x, C.player.y, false, this.placeOfC(C)) : () => {} });
    return C;
  }
  // ---------- Build 285: a guest's panels ----------
  // each guest has a UI of their own on the host, drawing into a hidden copy of the panel; its words go to them
  uiFor(C) {
    if (C.rui) return C.rui; const g = this.game, skel = C.skel = document.getElementById('panel').cloneNode(true);
    skel.querySelector('#panel-body').innerHTML = ''; skel.querySelector('#panel-how')?.remove();
    skel.classList.remove('hidden'); skel.classList.add('open', 'coop-skel'); skel.setAttribute('aria-hidden', 'true'); for (const t of ['click', 'contextmenu', 'mousedown', 'mouseup', 'mousemove', 'change', 'input']) skel.addEventListener(t, e => e.stopPropagation()); document.body.appendChild(skel);   // Build 290: on the page but out of sight, so it lays out and its live parts keep going (they stop when off the page)
    const R = inRoot(skel, () => new this.ui.constructor(g)); R.toast = (msg, kind) => { if (msg) C.link.send({ t: 'toast', msg, ...(kind === 'warn' ? { ok: false } : {}) }); };
    const close0 = R.closePanel.bind(R); R.closePanel = () => { const was = !!R.openPanel; inRoot(skel, close0); if (was) { C.lastPanel = ''; C.hoverEl = C.hoverPath = C.hoverCard = null; C.link.send({ t: 'panel', close: true }); } };
    const refresh0 = R.refresh.bind(R); R.refresh = () => { if (C.link.closed) return; this.asPanel(C, refresh0); };   /* Build 818: a redraw on a timer (0.9 s after an order) drew their catalogue over whatever the host had open */
    return C.rui = R;
  }
  // run fn as the guest, with their UI drawing into their copy
  asPanel(C, fn) { const R = this.uiFor(C); let out; const inGuest = this.game.guest === C, run = () => { out = inRoot(C.skel, () => fn(R)); }; if (inGuest) run(); else this.game.asGuest(C, run); return out; }
  panelOpen(C, k, args) { const R = this.uiFor(C); if (typeof R[k] !== 'function') return; this.asPanel(C, R => R[k](...args)); this.sendPanel(C); }
  panelRefresh(C) { if (!C.rui?.openPanel) return; this.asPanel(C, R => R.refresh()); if (C.hoverPath) this.panelHoverAt(C, C.hoverPath); this.sendPanel(C); }
  // Build 290: what a guest's cursor is on in their panel: it is hovered here as them (its card, its details box), and the
  // card goes back to them. After the panel is rebuilt the same spot is hovered again, so the card and box stay up.
  panelHoverAt(C, path) {
    const R = C.rui; if (!R?.openPanel) return; C.hoverPath = Array.isArray(path) ? path : null; let card, ran = false;
    this.asPanel(C, R => {
      const body = C.skel.querySelector('#panel-body'); let at = C.hoverPath ? pathFrom(body, C.hoverPath) : null; while (at && at !== body && !at.onmouseenter) at = at.parentElement; if (at === body) at = null;
      if (at === C.hoverEl) return; ran = true; const ev = { clientX: 0, clientY: 0, target: at, currentTarget: at, shiftKey: false, preventDefault() {}, stopPropagation() {} };
      R.hideHover(); if (C.hoverEl?.isConnected) C.hoverEl.onmouseleave?.(ev); C.hoverEl = at; if (at) at.onmouseenter(ev);
      const H = standIn('hover-card'); card = H && !H.classList.contains('hidden') && H.innerHTML.trim() ? H.innerHTML : null;
    });
    if (!ran) return; if (card !== C.hoverCard) { C.hoverCard = card; C.link.send({ t: 'hover', html: card }); } this.sendPanel(C);
  }
  panelClose(C) { if (C.localGame) { C.localGame = null; C.link.send({ t: 'panel', close: true }); } if (C.rui?.openPanel) this.asPanel(C, R => R.closePanel()); }
  // Build 291: a guest's move at a table, made here as them; the answer goes back with their cellar and the purse as they now stand
  czDo(C, m) {
    const g = this.game; let r = { ok: false, msg: '' }, cel = null, tile = null;
    if (m.mod === 'S' && ORDER_MOVES.has(m.name)) { if (C.place?.at && !C.trip && Array.isArray(m.args)) g.asGuest(C, () => { r = S[m.name](g.state, ...m.args.slice(0, 1).map(Number)); }); }
    else if (m.mod === 'S' ? S_MOVES.has(m.name) && Array.isArray(m.args) && Number.isInteger(m.args[0]) && Number.isInteger(m.args[1]) : CZ_MOVES.has(m.name) && Array.isArray(m.args)) g.asGuest(C, () => {
      if (m.mod === 'S') { const w = g.state.world, [x, y] = m.args; if (w.tiles[y * w.w + x]?.obj?.kind !== (CAKE_MOVES.has(m.name) ? 'caketable' : 'cutboard')) return; r = S[m.name](g.state, ...m.args) ?? { ok: true, msg: '' }; tile = { i: y * w.w + x, obj: JSON.parse(JSON.stringify(w.tiles[y * w.w + x].obj)) }; }
      else { r = CZ[m.name](g.state, ...m.args) ?? { ok: true, msg: '' }; cel = JSON.parse(JSON.stringify(CZ.ensureCellar(g.state))); } });
    C.link.send({ t: 'czr', id: m.id, r, cel, tile, money: g.state.money }); g.save(); this.touched(C, true);
  }
  sendPanel(C) {
    const R = C.rui; if (!R?.openPanel) { if (C.lastPanel) { C.lastPanel = ''; C.link.send({ t: 'panel', close: true }); } return; }
    C.panelSentAt = performance.now(); const snap = panelSnapshot(C.skel), sig = snap.title + '|' + snap.how + '|' + snap.html + '|' + snap.pics.join(); if (sig === C.lastPanel) return; C.lastPanel = sig; C.link.send({ t: 'panel', ...snap });   // Build 290: a canvas redrawn counts as a change
  }
  // a guest clicked, shift-clicked, ticked or typed in their panel: the same element on their copy here gets it
  panelEvent(C, m) {
    const R = C.rui; if (m.type === 'hover') { if (R && m.help != null && R.helpOpen !== !!m.help) { R.helpOpen = !!m.help; C.hoverEl = null; } return this.panelHoverAt(C, m.path); }   // Build 291: their I (how things work) on the cards too
    if (m.type === 'how') { if (R?.openPanel) { this.asPanel(C, () => C.skel.querySelector('#panel-how')?.click()); this.sendPanel(C); } return; }
    if (!R?.openPanel || !Array.isArray(m.path)) return;
    const at0 = (body, e) => { const r = e.getBoundingClientRect(); return m.fx != null ? { clientX: r.left + m.fx * r.width, clientY: r.top + m.fy * r.height } : {}; };   // Build 290: the same spot on this copy's canvas
    if (m.type === 'cv') { if (!['mousedown', 'mouseup', 'mousemove', 'mouseleave'].includes(m.ev)) return; let moved = false; this.asPanel(C, () => { const body = C.skel.querySelector('#panel-body'), c = pathFrom(body, m.path); if (c?.tagName !== 'CANVAS') return; c.dispatchEvent(new MouseEvent(m.ev, { bubbles: m.ev !== 'mouseleave', cancelable: true, button: 0, buttons: m.buttons | 0, shiftKey: !!m.shift, ...at0(body, c) })); moved = true; });
      if (moved) { if (m.ev === 'mousemove') C.panelSoon = true; else this.sendPanel(C); this.touched(C, m.ev === 'mouseup'); } return; }
    if (m.type === 'drag') { if (!Array.isArray(m.to)) return; this.asPanel(C, R => { const body = C.skel.querySelector('#panel-body'), a = pathFrom(body, m.path)?.closest?.('.pslot'), b = pathFrom(body, m.to)?.closest?.('.pslot'); if (a && b) R.openPanel?.drop?.(a, b); if (R.openPanel) R.refresh(); }); if (C.hoverPath) this.panelHoverAt(C, C.hoverPath); this.sendPanel(C); this.touched(C, true); return; }   // Build 290: a stack dragged onto a slot
    this.asPanel(C, R => {
      const body = C.skel.querySelector('#panel-body'); let at = pathFrom(body, m.path);
      if ((!at || (at.textContent || '').trim().startsWith(m.text.slice(0, 12)) === false) && (m.type === 'click' || m.type === 'contextmenu') && m.text) at = [...body.querySelectorAll('button, .pslot, [onclick]')].find(e => (e.textContent || '').trim().slice(0, 40) === m.text) || at || null;   // it moved: find it by its words (Build 478: even when nothing stands at that spot any more: the stove's panel grows a row as the jam cooks, and Take it out landed on nothing)
      if (at && m.sig != null && (m.type === 'click' || m.type === 'contextmenu') && at.closest('.pslot')?.dataset.k !== m.sig) at = null;   // Build 393: the slot under that spot holds something else now (someone else just changed it): do nothing
      if (!at) { this.sendPanel(C); return C.link.send({ t: 'toast', msg: 'That changed just now: try again' }); }
      if (m.type === 'click' || m.type === 'contextmenu') at.dispatchEvent(new MouseEvent(m.type, { bubbles: true, cancelable: true, shiftKey: !!m.shift, button: m.type === 'contextmenu' ? 2 : 0, ...at0(body, at) }));
      else { if (at.type === 'checkbox' || at.type === 'radio') at.checked = !!m.value; else at.value = m.value; at.dispatchEvent(new Event(m.type, { bubbles: true })); }
      // Build 407: a click that plays something in the panel (a row lit as bought, a price floating off) is sent as it
      // stands, so the guest sees it too; the panel is rebuilt a moment later, as the host's own is
      const fx = !!body.querySelector('.bought, .cat-float');
      if (m.type !== 'input' && R.openPanel) { if (fx) setTimeout(() => this.panelRefresh(C), 900); else R.refresh(); }
    });
    if (m.type === 'input') C.panelSoon = true;   /* Build 793: a slider's numbers come back as it moves */ else { if (C.hoverPath) this.panelHoverAt(C, C.hoverPath); this.sendPanel(C); } this.touched(C, true);
  }
  // Build 287: a guest driving the forklift or pushing the barrow moves it with them
  carryWheels(C) {
    const s = this.game.state, F = s.forklift, B = s.barrow, p = C.player;
    if (F && F.by === C.slot) { F.x = p.x - 0.5; F.y = p.y - 0.5; F.face = p.dir; }
    if (B && B.by === C.slot) this.game.placeBarrowFor?.(B, p);
    if (s.hcart && s.hcart.by === C.slot) S.placeHcart(s.hcart, p);   // Build 805
  }
  nameOf(slot) { if (slot == null) return ''; if (this.role === 'guest') return slot === 0 ? this.host : (this.lobby?.players || []).find(q => q.slot === slot)?.name || ''; return slot === 0 ? this.game.state.player.name || 'The host' : this.guests.find(l => l.slot === slot)?.name || ''; }
  get ctxs() { return this.guests.map(l => l.C).filter(Boolean); }
  // a guest pressed, let go, right-clicked or swapped two pockets: the host does it as them, now
  guestInput(C, m) {
    if (C?.g.action && ['down', 'up'].includes(m.k) && (C.later?.length || (m.k === 'down' && C.g.action.dur - C.g.action.t < 0.5))) { (C.later || (C.later = [])).push(m); return; }   /* Build 769: a friend sees their stroke end before it does here: the next press waits for it, not lost */
    const g = this.game; if (!C || this.phase !== 'play' || g.sleeping || g.intro || g.arrive) return;
    if (C.trip || this.inRun(C.slot)) return; if (m.wx != null) { C.wx = m.wx; C.wy = m.wy; } if (m.sel != null) C.g.selected = Math.max(0, Math.min((C.own.inventory?.slots?.length || 1) - 1, m.sel | 0)); C.g.mouse = g.guestMouse(C.wx, C.wy); const x0 = C.player.x, y0 = C.player.y, pl0 = `${!!C.place.at}|${C.place.room}`;   // Build 405: even mid-action: picking another pocket stops it, as the host's own does
    g.asGuest(C, () => {
      if (m.k === 'down') { C.pressN = m.pn ?? C.pressN; g.mouseHeld = true; g.aimHit(); g.mouseDown(); }
      else if (m.k === 'up') { g.mouseHeld = false; g.lastHoldKey = null; g.holdT = 0; g.mouseUp(); }
      else if (m.k === 'right') { g.aimHit(); g.rightClick(); }
      else if (m.k === 'e') { g.aimHit(); g.interactKey(); }
      else if (m.k === 'drop') g.dropKey(m.all !== false);   // Build 318: Q   // Build 285: E opens what they stand by
      else if (m.k === 'hic') { const a = g.action; if (a && m.fresh) { a.t = 0; if (a.period) a.nextSound = a.period; } g.addFloat('hic!', C.player.x, C.player.y - 1.6, '#fff4d6'); g.sound.play('hic'); }   // Build 788
      else if (m.k === 'stairs' && typeof m.dir === 'string') g.guestStairs(m.dir);
      else if (m.k === 'pond' && Array.isArray(m.tiles)) { const r = S.pondDig(g.state, m.tiles.slice(0, 400)); g.ui.toastRes(r); if (r.ok) { const i = m.tiles[0] | 0, w = g.state.world.w; g.addFloat(r.float, i % w + 0.5, Math.floor(i / w), '#f6c453'); this.dirty = true; } }   // Build 756: a guest's pond, marked on their screen
      else if (m.k === 'land') g.landMode = false;   // Build 291: Esc: the deed kept for later   // Build 289: through a door at the market
      else if (m.k === 'open' && ['openProblems', 'openStats', 'openPlan', 'openCourse', 'openBookie', 'openSnacks'].includes(m.m)) g.ui[m.m]();   // Build 480: the racecourse's office for a guest
      else if (m.k === 'snow') { let r = { ok: false, msg: '' }; g.asGuest(C, () => { r = S.throwSnowball(g.state, C.g.selected | 0); }); if (r.msg) C.link.send({ t: 'toast', msg: r.msg }); if (r.ok) { const a = [C.player.x, C.player.y - 0.6, +m.x || 0, +m.y || 0]; g.snowAt(...a); this.shareSnow(a); } }   // Build 644: a guest's snowball
      else if (m.k === 'sit') { const crowd = CRs.crowdSeats(S.dayOf(g.state), crowdFill(g.state)), r = g.state.market?.room === 'course' ? (m.y != null ? CRs.sitAt(g.state, +m.x || 0, +m.y || 0, this.seatsTaken(), crowd) : CRs.sitDown(g.state, +m.x || 0, this.seatsTaken(), crowd)) : { ok: false, msg: '' };   /* Build 530: the seat clicked */ if (r.msg) C.link.send({ t: 'toast', msg: r.msg }); if (r.ok) { C.player = g.state.player; C.link.send({ t: 'sat', x: g.state.player.x, y: g.state.player.y, sit: g.state.player.sit }); } }   // Build 484: a guest takes a seat in the stand
      else if (m.k === 'haggle' && C.place?.at && ['accept', 'counter', 'refuse'].includes(m.act)) this.ui.haggleDo(m.act, m.price);   // Build 290: a guest answers the shopper at the stall
      else if (m.k === 'mend' && !C.place?.at && Number.isInteger(m.x) && Number.isInteger(m.y)) this.ui.faultDo(m.x, m.y);   // Build 782: a guest mended what broke
      else if (m.k === 'art' && !C.place?.at && ['hang', 'off'].includes(m.act)) this.ui.artDo(m.act, m.price, m.id);   // Build 768
      else if (m.k === 'art' && C.place?.at && ['stay', 'pay', 'offer', 'no', 'accept', 'ask', 'out', 'in', 'copy', 'home'].includes(m.act)) this.ui.artDo(m.act, m.price, m.id);   // Build 761: a guest deals for a picture
      else if (m.k === 'swap') { const inv = g.state.inventory.slots, a = m.a | 0, b = m.b | 0; if (a !== b && a < inv.length && b < inv.length) { S.moveSlot(g.state, g.state.inventory, a, g.state.inventory, b); g.selected = b; g.sound.play('move'); } }
    });
    if (C.trip) {}   // set off: their walk has begun
    else if (m.k === 'stairs' ? Math.hypot(C.player.x - x0, C.player.y - y0) > 0.05 : `${!!C.place.at}|${C.place.room}` !== pl0) {   /* Build 808 (Cillian: the cave doesn't work in multiplayer): any door taken is answered, not only one between two rooms of the market: the cave is on the farm, so a guest waited in the dark and was put back */ C.link.send({ t: 'place', place: C.place, x: C.player.x, y: C.player.y, dir: C.player.dir }); C.placeSent = performance.now(); }   // Build 289: somewhere else now
    else if (Math.hypot(C.player.x - x0, C.player.y - y0) > 0.05) { C.link.send({ t: 'pos', x: C.player.x, y: C.player.y, dir: C.player.dir }); this.carryWheels(C); }   // Build 287: moved by what they did (onto the forklift's seat)
    this.touched(C, true);
  }
  // every frame on the host: each guest's action runs on, their held button sweeps, and so on
  // Build 753: garlic breath reaches friends: one within 1.6 tiles of a garlicky farmer (on the farm) says phew and steps back, every 3 s at most
  garlicTick() {
    if (this.role !== 'host' || this.phase !== 'play' || !this.guests.length) return; const g = this.game, s = g.state, now = performance.now(), cd = this.phewAt || (this.phewAt = new Map());
    const ppl = [{ slot: 0, p: s.player, fx: S.fx(s, 'garlic') > 0, at: this.myPlace() }, ...this.guests.filter(l => l.C).map(l => ({ slot: l.slot, p: l.C.player, fx: (l.C.own.effects?.garlic?.until || 0) > s.minutes, at: this.placeOfC(l.C), l }))];
    for (const A of ppl) { if (!A.fx || A.at !== 'farm') continue; for (const B of ppl) { if (B === A || B.fx || B.at !== 'farm') continue; const dx = B.p.x - A.p.x, dy = B.p.y - A.p.y, d = Math.hypot(dx, dy); if (d > 1.6 || d < 0.01 || (cd.get(B.slot) || 0) > now) continue;
      cd.set(B.slot, now + 3000); const kx = dx / d * 0.7, ky = dy / d * 0.7; if (B.slot === 0) g.nudgeMe(kx, ky); else { B.l.send({ t: 'nudge', dx: kx, dy: ky }); g.addFloat('Phew!', B.p.x, B.p.y - 1.5, '#b8d870'); } } }
  }
  guestTicks(dt) {
    const g = this.game; if (this.role !== 'host' || this.phase !== 'play') return;
    const now = performance.now(), dm = g.state.minutes - (this.lastMin ?? g.state.minutes); this.lastMin = g.state.minutes;
    if (dm > 0 && dm < 240) for (const C of this.ctxs) g.asGuest(C, () => drainNeeds(g.state, dm));   // Build 286: guests get hungry and thirsty too
    if (dm > 0 && dm < 240 && !g.state.market?.at) { const C0 = this.ctxs.find(C => !C.trip && C.place?.at); if (C0) g.asGuest(C0, () => M.marketTick(g.state, dm)); }   // Build 289: the market goes on while a friend is there
    for (const C of this.ctxs) {   // Build 289: a guest's walk ends: there, and their screen told
      if (C.trip && now >= C.trip.until) { const dest = C.trip.dest, shared = (!!g.state.market?.at && !g.trip) || this.ctxs.some(D => D !== C && !D.trip && D.place?.at); C.trip = null; g.asGuest(C, () => M.arrive(g.state, dest, shared)); if (dest === 'market') this.spread(C.player, C.slot); C.link.send({ t: 'place', place: C.place, x: C.player.x, y: C.player.y, dir: C.player.dir }); C.placeSent = now; this.dirty = true; this.sendFarm(true); }   /* Build 751: the farm at once (the barrow they brought was missing till the next copy: Cillian) */
      const pl = this.placeOfC(C); if (C.lastPlace && pl !== C.lastPlace && !(pl === 'road' && this.inRun(C.slot))) { const mine = this.myPlace(); if (pl === 'road') this.ui.toast(`${C.name} set off down the track`); else if (pl === mine) this.ui.toast(`${C.name} is here`); } /* Build 788: somewhere new: their figure goes there now, not when their screen next says so */ if (pl !== C.lastPlace && pl !== 'road') { const P = this.peers.get(C.slot); if (P) { P.x = P.tx = C.player.x; P.y = P.ty = C.player.y; } } C.lastPlace = pl;
    }
    for (const C of this.ctxs) { const a0 = C.g.action, p0 = C.g.press; C.g.mouse = g.guestMouse(C.wx, C.wy); g.asGuest(C, () => g.guestTick(dt)); if (C.later?.length && !C.g.action) { const L = C.later; C.later = []; for (const m of L) this.guestInput(C, m); } this.touched(C, a0 !== C.g.action || p0 !== C.g.press);
      if (C.rui?.openPanel && now - (C.panelAt || 0) > 700) { C.panelAt = now; this.panelRefresh(C); }   // Build 285: an open panel keeps up with the farm
      else if (C.rui?.openPanel && (C.panelSoon || C.rui.stoveTimer || C.rui.openPanel.live) && now - (C.panelSentAt || 0) > 120) { C.panelSoon = false; this.sendPanel(C); } }   // Build 290: a live panel (the kitchen's) and a board being drawn on, about 8 times a second
  }
  // after a guest did something: their pockets and needs back to them if changed, and the farm to everyone soon
  touched(C, changed) {
    const coarse = (k, v) => typeof v === 'number' && !Number.isInteger(v) ? Math.round(v) : v, j = JSON.stringify(C.own, coarse);   /* Build 746: hunger, thirst and energy drift every frame: their pockets and needs go when a whole point moves, not sixty times a second, and the farm only when more than the needs changed */
    if (j !== C.sent) { C.sent = j; C.link.send({ t: 'own', own: C.own }); const what = JSON.stringify(C.own, (k, v) => ['energy', 'energyMax', 'hunger', 'thirst'].includes(k) ? undefined : coarse(k, v)); if (what !== C.sentWhat) { C.sentWhat = what; changed = true; } }
    if (C.g.landMode && !(this.game.state.deeds > 0)) C.g.landMode = false;   // Build 820: the last deed used by someone else: off here too, or the next one never lights up
    if (!!C.g.landMode !== !!C.sentLand) { C.sentLand = !!C.g.landMode; C.link.send({ t: 'land', on: C.sentLand }); }   // Build 291: a deed in hand: the plots light up on their screen
    if (changed) this.dirty = this.poseNow = true;
  }
  // ---------- Build 289: places ----------
  // where a farmer is: 'farm', a room of the market ('square', 'cellar', 'vault', 'hall'), or 'road' on the walk between
  placeOf(s) { return s.market?.at ? s.market.room || 'square' : 'farm'; }
  // Build 338: everyone in the game now and where they are, for Settings
  who() {
    if (this.role !== 'host' && !this.visiting) return [];
    return this.roster().map(P => { const mine = P.slot === (this.role === 'host' ? 0 : this.slot), l = this.guests.find(q => q.slot === P.slot), at = mine ? this.myPlace() : this.role === 'host' ? (l?.C ? this.placeOfC(l.C) : 'farm') : this.peers.get(P.slot)?.place || 'farm', body = mine ? this.game.state.player : this.role === 'host' ? l?.C?.player : this.peers.get(P.slot), place = at === 'farm' && body && S.inCave({ player: body }) ? 'cave' : at; return { ...P, mine, place }; });
  }
  placeOfC(C) { return C.trip || this.inRun(C.slot) ? 'road' : C.place?.at ? C.place.room || 'square' : 'farm'; }   // Build 381: out on the freight run
  atMarket() { const g = this.game, L = this.ctxs.filter(C => !C.trip && C.place?.at).map(C => C.slot); if (g.state.market?.at && !g.trip) L.unshift(0); return L; }   // Build 789
  myPlace() { const g = this.game; if (this.role === 'guest') return this.myGuestPlace(); if (g.guest) return this.hostPlace || 'farm'; return this.hostPlace = (g.trip && !g.inWatch) || g.drive || g.station || g.jail ? 'road' : this.placeOf(g.state); }
  // in co-op a trip to or from the market is walked: the hour passes for everyone as it does
  get together() { return (this.role === 'host' && this.phase === 'play' && this.guests.length > 0) || this.visiting; }
  walk(dest) {
    const g = this.game, C = g.guest, secs = S.roadMinutes(g.state) /* 805: a friend on horseback had the hour's walk; as them, their own horse and cart */ * CONFIG.time.dayRealSeconds / 1440;   /* Build 751: a load makes it longer (as them, a guest's own pockets and barrow) */   // Build 666: a trot is quicker
    if (C) { const s0 = g.state; C.trip = { dest, secs, until: performance.now() + secs * 1000, falls: C.own.riding || s0.barrow?.by === C.slot || s0.hcart?.by === C.slot ? [] : roadFalls(tipsyOf({ effects: C.own.effects, minutes: s0.minutes }), secs - 0.8) };   /* 830: falls and all, the same on every screen */ C.g.action = null; C.g.press = null; C.player.sit = null; C.link.send({ t: 'trip', dest, secs, falls: C.trip.falls }); this.panelClose(C); return; }
    g.travelling = true; g.ui.hideHover(); g.ui.closePanel(); g.action = null; g.press = null; g.state.player.sit = null; g.spectate = null; g.trip = { t: 0, dest, walk: secs, moved: false, at: performance.now() };
  }
  // the host reaches the market or home: the market's day goes on as it is if a friend is there
  arriveHost(dest) { const g = this.game, shared = this.ctxs.some(C => !C.trip && C.place?.at); M.arrive(g.state, dest, shared); g.save(); this.dirty = true; }
  // arriving in the square together: a step apart, not on top of each other
  spread(p, slot) { if (!slot) return; const [dx, dy] = SPOTS[slot % SPOTS.length]; p.x += dx * 0.9; p.y += dy * 0.6; }
  // whoever is on the farm, to look at from the road: their poses
  watchList() { const me = this.role === 'guest' ? this.slot : 0; return [...this.peers.values()].filter(P => P.seen && P.slot !== me && (this.role === 'host' ? this.placeOfC(this.guests.find(l => l.slot === P.slot)?.C || {}) === 'farm' : P.place === 'farm')); }
  nextWatch(cur) { const L = this.watchList().map(P => P.slot).sort((a, b) => a - b); if (!L.length) return null; if (cur == null) return L[0]; const i = L.indexOf(cur); return i < 0 || i === L.length - 1 ? null : L[i + 1]; }
  watchTarget(slot) { return this.watchList().find(P => P.slot === slot) || null; }

  // ---------- Build 286: bedtime together ----------
  // Going to bed is a vote: your farmer sits on the porch steps and waits, everyone sees how many are in, walking away gets
  // you up again, and when everyone is in the night passes for all. True if the game should wait (or has gone to sleep).
  get playing() { return this.role === 'host' && this.phase === 'play' && this.ctxs.length > 0; }
  bedCount() { return (this.hostBed ? 1 : 0) + this.ctxs.filter(C => C.bed).length; }
  voters() { return 1 + this.ctxs.length - (this.run?.waiting ? 1 : 0); }   // Build 381: one waiting the night in the cell sits out the vote
  sleepVote() {
    if (!this.playing) return false;
    const g = this.game, C = g.guest, slot = C ? C.slot : 0, [x, y] = BED_SEATS[slot % BED_SEATS.length];
    if (C) { if (!C.bed) { C.bed = true; Object.assign(C.player, { x, y, dir: 'down', sit: 'bed' }); C.link.send({ t: 'bed', x, y }); } }
    else if (!this.hostBed) { this.hostBed = true; Object.assign(g.state.player, { x, y, dir: 'down', sit: 'bed' }); g.keys.clear(); }
    if (this.checkBeds()) return true;
    g.ui.toast(`Off to bed: waiting for the others (${this.bedCount()}/${this.voters()}). Walk away to get up.`); this.sendBeds(); return true;
  }
  // everyone in (or the one still up just left): the night passes for all
  checkBeds() {
    const n = this.bedCount(), of = this.voters(); if (!n || n < of) return false;
    this.hostBed = false; for (const D of this.ctxs) D.bed = false; this.beds = null; setTimeout(() => this.game.goToSleep(true), 0); return true;
  }
  // up again: C is the guest who walked off, or nobody for the host
  wakeVote(C) {
    if (this.role === 'guest') { this.links[0]?.send({ t: 'wake' }); return; }
    if (C) { if (!C.bed) return; C.bed = false; C.player.sit = null; } else { if (!this.hostBed) return; this.hostBed = false; }
    this.sendBeds();
  }
  sendBeds() { const n = this.bedCount(), of = this.voters(); this.beds = n ? { n, of } : null; for (const l of this.guests) l.send({ t: 'beds', n, of }); this.ui.coopBanner?.(); }
  night() { if (this.playing) for (const l of this.guests) l.send({ t: 'night' }); }
  // a new morning: each guest slept as well as they were fed at bedtime, the night ran their needs down, and they get their
  // own morning card (forced: everyone passed out at 2am)
  morning(report, slept = 0, forced = false) {
    if (this.role !== 'host') return; const g = this.game, F = CONFIG.needs.wakeFloor; this.runOver();   // Build 381: a run still out comes home with the morning
    for (const C of this.ctxs) {
      const own = C.own, fed = Math.min(own.hunger ?? 100, own.thirst ?? 100) / 100;
      if (slept > 0) g.asGuest(C, () => drainNeeds(g.state, slept, true));
      const max = own.energyMax || CONFIG.energy.max, rested = Math.round(max * (F + (1 - F) * fed)); own.energy = forced ? Math.round(rested * 0.6) : rested;
      const pct = Math.round(own.energy / max * 100), need = (own.hunger ?? 100) <= (own.thirst ?? 100) ? 'hungry' : 'thirsty';
      const line = forced ? `You passed out at 2am${fed < 0.5 ? ', ' + need + ',' : ''} and woke groggy with ${pct}% energy.` : fed < 0.5 ? `You slept ${need} and woke with ${pct}% energy. Eat and drink before bed.` : `You slept well. ${pct}% energy.`;
      C.bed = false; C.player.sit = null; C.link.send({ t: 'morning', report: report ? { ...report, night: line } : null }); this.touched(C, true);
    }
    this.hostBed = false; this.beds = null; this.lastMin = g.state.minutes; if (g.state.player.sit === 'bed') g.state.player.sit = null; this.sendBeds();
  }
  markDirty() { if (this.role === 'host') this.dirty = true; }
  // Build 387: a cutscene everyone watches (the arrival, the railway's opening): each farmer's Skip, or its end, is a vote;
  // when all have voted it ends for all
  cutSkip(slot, kind) {
    if (this.role !== 'host' || !['arrival', 'train'].includes(kind)) return; const V = this.cutVotes || (this.cutVotes = new Map()), s = V.get(kind) || new Set(); s.add(slot); V.set(kind, s); this.cutCheck();
  }
  sendPodium(c) { for (const l of this.guests) l.send({ t: 'podium', c, owner: this.game.state.player.name || 'Host', look: playerLook() }); }   // Build 543
  cutCheck() { for (const [kind, s] of this.cutVotes || []) if (s.size >= 1 + this.ctxs.length) { this.cutVotes.delete(kind); for (const l of this.guests) l.send({ t: 'cutend', kind }); this.game.cutEndAll(kind); } }
  // ---------- Build 381: the freight run together ----------
  // One vehicle and one driver. Whoever stands by it when it sets off rides along and sees the road as it is driven (the
  // driver's browser runs the road, as alone; the host passes on where the vehicle is). At the station everyone moves crates
  // and fills in waybills; whoever leaves drives home, the rest ride. An arrest takes the driver to the cell and the riders
  // to the front desk: anyone, a friend at home too (at the freight bay), can pay the bail and everyone is out with the
  // vehicle and its load. Or the driver waits the night (the riders take the bus), sitting out the vote for bed, and is let
  // go in the morning. The host keeps this.run: { driver, riders, phase: 'road' | 'station' | 'jail', waiting }
  runSlots() { const R = this.run; return R ? [R.driver, ...R.riders] : []; }
  inRun(slot) { return this.runSlots().includes(slot); }
  runSend(slot, m) { if (slot === 0) this.game.runMsg(m); else this.guests.find(l => l.slot === slot)?.send({ ...m, t: 'fr' }); }
  runTell(slot, msg) { if (slot === 0) this.ui.toast(msg); else this.guests.find(l => l.slot === slot)?.send({ t: 'toast', msg }); }
  runOthers(msg) { if (!this.inRun(0)) this.ui.toast(msg); for (const l of this.guests) if (!this.inRun(l.slot)) l.send({ t: 'toast', msg }); }
  runStart(driver) {
    const g = this.game, s = g.state; if (this.run) { this.runTell(driver, 'The vehicle is already out'); return; }
    const r = S.startDrive(s); if (!r.ok) { this.runTell(driver, r.msg); return; }
    const T = S.truckSpotOf(s, 3), near = p => Math.hypot(p.x - (T.x + T.w / 2), p.y - (T.y + T.h / 2)) < 3.5, riders = [];
    if (driver !== 0 && near(s.player) && !g.trip && !s.market?.at && !g.sleeping) riders.push(0);
    for (const C of this.ctxs) if (C.slot !== driver && !C.trip && !C.place?.at && near(C.player)) riders.push(C.slot);
    this.run = { driver, riders, phase: 'road' };
    for (const k of this.runSlots()) { this.runSend(k, { a: 'drive', dir: 1, level: r.level, load: r.load, slots: r.slots, ride: k !== driver, by: this.nameOf(driver), crew: this.runSlots().length }); if (k) { const C = this.ctxs.find(D => D.slot === k); if (C) { C.g.action = null; C.g.press = null; this.panelClose(C); } } }
    this.runOthers(`${this.nameOf(driver)} set off for the station${riders.length ? ` with ${riders.map(k => this.nameOf(k)).join(' and ')}` : ''}`); this.dirty = true; g.save();
  }
  runIn(slot, m) {
    const g = this.game, s = g.state, R = this.run; if (!R || !this.inRun(slot)) return;
    if (m.a === 'd' && slot === R.driver && R.phase === 'road') { for (const k of R.riders) this.runSend(k, { a: 'd', x: m.x, y: m.y, heading: m.heading, speed: m.speed, time: m.time, tractors: m.tractors, caught: m.caught || null }); return; }
    if (m.a === 'end' && slot === R.driver && R.phase === 'road') { const res = m.res || {}; this.runEnd({ done: res.done === 'arrest' ? 'arrest' : 'arrived', dir: res.dir < 0 ? -1 : 1, why: String(res.why || 'A road offence').slice(0, 80), crime: typeof res.crime === 'string' ? res.crime : null, over: +res.over || 0, limit: +res.limit || 0 }); return; }
    if (R.phase === 'station') {
      if (m.a === 'st' && ['van', 'yard'].includes(m.from) && ['yard', 'train', 'van'].includes(m.to)) { ST.moveCrate(s, m.from, m.to); this.dirty = true; return; }
      if (m.a === 'file') { ST.fileWaybill(s, +m.upTo || 0); this.dirty = true; return; }
      if (m.a === 'home') { const r = ST.leaveStation(s); if (!r.ok) return; R.riders = this.runSlots().filter(k => k !== slot); R.driver = slot; R.phase = 'road';
        for (const k of this.runSlots()) this.runSend(k, { a: 'drive', dir: -1, level: r.level, load: r.load, slots: r.slots, ride: k !== slot, by: this.nameOf(slot), crew: this.runSlots().length }); this.dirty = true; g.save(); return; }
    }
    if (R.phase === 'jail') {
      if (m.a === 'bail') { const r = S.payBail(s); if (!r.ok) { this.runTell(slot, r.msg); return; } this.runFree(r.msg, slot); return; }
      if (m.a === 'wait' && slot === R.driver) { R.waiting = true; for (const k of R.riders) this.runSend(k, { a: 'free', msg: `${this.nameOf(R.driver)} waits the night in the cell. You took the bus home.` }); R.riders = [];
        this.runOthers(`${this.nameOf(R.driver)} waits the night in the cell: the night passes when the rest of you go to bed. Bail can still be paid at the freight bay.`); this.sendBeds(); this.checkBeds(); return; }
      if (m.a === 'bus' && slot !== R.driver) { R.riders = R.riders.filter(k => k !== slot); this.runSend(slot, { a: 'free', msg: `Home by bus. ${this.nameOf(R.driver)} can still be bailed out at the freight bay.` }); return; }
    }
  }
  runEnd(res) {
    const g = this.game, s = g.state, R = this.run, r = S.endDrive(s, res, true), who = this.nameOf(R.driver);
    if (res.done === 'arrest') { R.phase = 'jail'; for (const k of this.runSlots()) this.runSend(k, { a: 'jail', why: res.why, bail: r.bail, cell: k === R.driver, by: who }); this.runOthers(`${who} was arrested: ${res.why.toLowerCase()}. Bail ${formatMoney(r.bail)}, at the freight bay.`); }
    else if (res.dir > 0 && r.station) { R.phase = 'station'; for (const k of this.runSlots()) this.runSend(k, { a: 'station' }); }
    else { const slots = this.runSlots(); this.run = null; for (const k of slots) this.runSend(k, { a: 'home', msg: r.msg }); this.runOthers(`${who} is back from the station`); }
    this.dirty = true; g.save();
  }
  // out of the police station: the bail is paid
  runFree(msg, by = null) { const slots = this.runSlots(), R = this.run; this.run = null; for (const k of slots) this.runSend(k, { a: 'free', msg: k === R.driver && by != null && by !== k ? `${this.nameOf(by)} paid your bail. ${msg}` : msg }); if (by == null || !slots.includes(by)) this.runOthers(msg); this.sendBeds(); this.dirty = true; }
  // the run cut short (the morning, a driver gone): everyone home, the vehicle with them; one waiting in the cell wakes there
  runOver(msg = 'You all fell asleep on the run: someone drove you home.') { const R = this.run; if (!R) return; this.run = null; const V = S.freightVehicle(this.game.state); if (V && V.at !== 'haul') delete V.at;
    for (const k of [R.driver, ...R.riders]) if (!(R.waiting && k === R.driver)) this.runSend(k, { a: 'home', msg: R.phase === 'jail' ? null : msg }); this.dirty = true; }
  // everyone's pose, for the 15-a-second message: the host, then each guest
  poses() {
    const g = this.game, s = g.state, p = s.player, own = {}; for (const k of OWN_KEYS) own[k] = s[k];
    const out = [pose({ slot: 0, name: p.name || 'Host', look: playerLook(), x: +p.x.toFixed(3), y: +p.y.toFixed(3), dir: p.dir, sit: p.sit || null, emo: g.emote ? { id: g.emote.id, n: g.emote.n } : null, moving: !!g.moving, place: g.trip || this.inRun(0) ? 'road' : this.placeOf(s), road: g.trip ? roadWord(g.trip.dest, g.trip.falls, g.trip.t, g.trip.walk || 0) : null, run: this.inRun(0) }, own, g, { fork: !!s.forklift?.mounted, bar: !!s.barrow?.held, crt: !!s.hcart?.held })];
    for (const l of this.guests) { const C = l.C; if (!C) continue; out.push(pose({ slot: l.slot, name: l.name, look: l.look, x: +C.player.x.toFixed(3), y: +C.player.y.toFixed(3), dir: C.player.dir, sit: C.player.sit || null, emo: this.peers.get(l.slot)?.emo || null, moving: !!C.g.moving, place: this.placeOfC(C), run: this.inRun(l.slot), road: C.trip ? roadWord(C.trip.dest, C.trip.falls, (C.trip.secs || 0) - (C.trip.until - performance.now()) / 1000, C.trip.secs || 0) : null }, C.own, C.g, { fork: s.forklift?.by === C.slot, bar: s.barrow?.by === C.slot, crt: s.hcart?.by === C.slot })); }
    return out;
  }
  // a float over someone's head, and a sound somewhere on the farm: everyone sees it, whoever is near hears it
  shareSnow(a) { if (this.role === 'host' && this.phase === 'play') for (const l of this.guests) l.send({ t: 'snow', a }); }   // Build 644
  shareFx(k, o, place = 'farm') { if (this.role === 'host' && this.phase === 'play') for (const l of this.guests) l.send({ t: 'fx', k, o, place }); }   // Build 701: the weed flying, the seedling, the harvest pop
  shareFloat(text, x, y, color, place = 'farm') { if (this.role === 'host' && this.phase === 'play') for (const l of this.guests) l.send({ t: 'float', a: [text, x, y, color], place }); }
  shareSound(name, x, y, fromFarm = false, place = 'farm') {
    if (this.role !== 'host' || this.phase !== 'play') return;
    const g = this.game, p = g.guest ? null : g.state.player; if (!fromFarm && p && place === this.myPlace() && Math.hypot(x - p.x, y - p.y) < 9) this.snd.play(name);   // the host hears a guest's work nearby
    for (const l of this.guests) l.send({ t: 'sfx', n: name, x, y, place });
  }
  freeSlot() { for (let k = 1; k < this.max; k++) if (!this.guests.some(l => l.slot === k)) return k; return -1; }
  hostMsg(m, l) {
    l.heard = performance.now(); if (m.t === 'ping') { l.send({ t: 'pong', at: m.at }); return; } if (m.t === 'pong') { l.rtt = l.heard - m.at; return; }   // Build 756
    if (m.t === 'bye') { l.bye = true; return; }   // Build 317: they meant to go
    if (m.t === 'needfull') { l.needFull = true; this.dirty = true; return; }   // Build 746: a guest's copy went astray: the whole farm next
    if (m.t === 'rpos' && !m.R) { if (this.view?.by === l.slot) { this.view = null; for (const q of this.links) if (q !== l) q.send({ t: 'rpos', R: null }); } return; }   /* 792: a guest's race put away: the stand goes back to the meeting */
    if (m.t === 'rpos' && m.R) { const C = l.C; this.view = { R: m.R, at: performance.now(), by: l.slot }; for (const q of this.links) if (q !== l) q.send({ t: 'rpos', R: m.R }); if (C) this.dirty = true; return; }   // Build 484: a guest's race, for every stand
    if (m.t === 'rsettle') { const C = l.C; if (C && m.R) this.game.asGuest(C, () => { const res = this.game.settleRaceFor(m.R); if (res) l.send({ t: 'rres', res }); }); this.dirty = true; return; }   // Build 480: a guest's race run on their screen: the host settles it as them
    if (m.t === 'me' && l.name) { const P = this.peers.get(l.slot), late = !!l.C && (!!l.C.trip || performance.now() - (l.C.placeSent || 0) <= 900); if (P) { if (!late) { P.tx = m.x; P.ty = m.y; } P.dir = m.dir || P.dir; P.moving = !!m.moving; P.emo = m.emo || null; if (!P.seen) { P.seen = true; P.x = m.x; P.y = m.y; } }
      const C = l.C; if (C && !C.trip && performance.now() - (C.placeSent || 0) > 900) { C.player.x = m.x; C.player.y = m.y; C.player.dir = m.dir || C.player.dir; C.player.sit = m.sit || null; C.g.moving = !!m.moving; this.carryWheels(C); if (m.wx != null) { C.wx = m.wx; C.wy = m.wy; } if (!((C.pressN || 0) > (m.pn ?? Infinity))) C.g.mouseHeld = !!m.held && C.g.mouseHeld;   /* 766: not by a word sent before the press */ const n = C.own.inventory?.slots?.length || 1; if (m.sel != null && !((C.pressN || 0) > (m.pn ?? Infinity))) C.g.selected = Math.max(0, Math.min(n - 1, m.sel | 0));   /* 772: nor the pocket of a word sent before the press: it stopped the stroke */ } return; }   // Build 405: even mid-action: picking another pocket stops it, as the host's own does
    if (m.t === 'in' && m.k === 'cz' && l.C) { this.czDo(l.C, m); return; }
    if (m.t === 'in' && l.C) { this.guestInput(l.C, m); return; }
    if (m.t === 'uiev' && l.C) { this.panelEvent(l.C, m); return; }
    if (m.t === 'uiclose' && l.C) { if (m.local) l.C.localGame = null; else this.panelClose(l.C); return; }
    if (m.t === 'wake' && l.C) { this.wakeVote(l.C); return; }
    if (m.t === 'fr' && l.C) { this.runIn(l.slot, m); return; }   // Build 381
    if (m.t === 'cutskip' && l.C) { this.cutSkip(l.slot, m.kind); return; }   // Build 387
    if (m.t === 'look' && l.name) { const k = this.freeLook(m.look, l.slot); if (k === normLook(m.look)) { l.look = k; const P = this.peers.get(l.slot); if (P) P.look = k; } this.sendLobby(); return; }   // taken already: the lobby puts them right
    if (m.t !== 'hello' || l.name) return;
    if (m.build !== CONFIG.build) { l.send({ t: 'old', build: CONFIG.build }); l.old = true; setTimeout(() => l.close(), 300); this.say('host', 'fail', `${m.name || 'Your friend'} has a different version of the game (build ${m.build}, yours is ${CONFIG.build}). Both refresh the page, then swap codes again.`); return; }
    this.role = 'host';   // Build 404: a friend saying hello is joining this game, whatever went before
    const slot = this.freeSlot(); if (slot < 0) { l.send({ t: 'full', max: this.max }); l.old = true; setTimeout(() => l.close(), 300); return; }
    l.look = this.freeLook(m.look, slot); l.name = String(m.name || 'Guest').slice(0, 14); l.slot = slot; if (this.pending === l) this.pending = null;
    this.peers.set(slot, { slot, name: l.name, look: l.look, x: 0, y: 0, tx: 0, ty: 0, dir: 'down', moving: false, walkT: 0, seen: false });
    l.send({ t: 'welcome', host: this.game.state.player.name || 'Host', build: CONFIG.build, slot, look: l.look });
    this.sendLobby();
    if (this.phase === 'play') { l.C = this.makeCtx(l); l.send({ t: 'start', fresh: false, at: l.C.back }); this.sendFarm(true); l.send({ t: 'own', own: l.C.own }); }
    this.ui.toast(`${l.name} joined`); this.say('host', 'ok', `Linked: ${l.name} is in`); this.game.sound.play('ui'); if (l.code) this.renewCode();
  }
  // what the guests' lobby shows: who is in, and which farm
  sendLobby() {
    const s = this.game.state, m = { t: 'lobby', phase: this.phase, players: this.roster(), pick: this.pick, farm: this.pick === 'new' ? 'A new farm' : `${s.player.name || 'The host'}'s farm, day ${Math.floor(s.minutes / 1440) + 1}` };
    for (const l of this.guests) l.send(m); this.redraw();
  }
  setPick(p) { this.pick = p; this.sendLobby(); }
  // the host presses Play: everyone goes in. A new farm starts with the arrival, for everyone at once
  play(name) {
    const g = this.game;
    if (this.pick === 'new' || !g.title?.hasSave) { this.fresh = true; g.startNewFarm(name || g.state.player.name || 'Farmer', this.newSlot ?? undefined); } else g.continueFarm();   // Build 313: in the slot the host chose
    this.ui.closePanel();
  }
  // Build 756 (Cillian: a freeze should say it is lag, and whose): the two sides ping each other every two seconds, and note when
  // they last heard anything (the host speaks 15 times a second). `lag` is what to say, or null: the other side silent, this
  // computer too slow to keep up, or a slow road between. A stretch when this page itself stood still is not the link's
  health(now) {
    const still = now - (this.healthAt || now) > 700; this.healthAt = now; const g = this.game, host = this.role === 'host', on = this.phase === 'play' && (host ? this.guests.length > 0 : !!this.visiting);
    if (!on) { this.heard = null; if (this.lag) { this.lag = null; this.ui.lagChip?.(null); } return; }
    if (still) { this.heard = now; for (const l of this.links) l.heard = now; }
    if (now - (this.pingAt || 0) > 2000) { this.pingAt = now; if (now - (this.pathAt || -1e9) > 10000) { this.pathAt = now; for (const l of this.links) l.findPath?.(); } for (const l of host ? this.guests : this.links) l.send({ t: 'ping', at: now }); }
    if (now - (this.lagAt || 0) < 250) return; this.lagAt = now; let L = null; const fps = g.perf?.fps || 60; this.slowN = fps < 20 ? (this.slowN || 0) + 1 : 0;
    if (host) { const q = this.guests.filter(l => l.heard && now - l.heard > 4000).sort((a, b) => a.heard - b.heard)[0]; if (q) L = { k: 'lost', t: `${q.name || 'A friend'} is not answering`, s: `${Math.round((now - q.heard) / 1000)} s: their link, or their tab is hidden` }; }
    else { const gap = this.heard ? now - this.heard : 0; if (gap > 800) L = { k: 'lost', t: 'Connection lag', s: `Waiting for ${this.host}'s game: ${(gap / 1000).toFixed(gap < 10000 ? 1 : 0)} s` }; else if (this.rtt > 350) L = { k: 'slow', t: 'Slow connection', s: `${Math.round(this.rtt)} ms there and back${this.links[0]?.path === 'relay' ? ', through Cloudflare' : ''}` }; }
    if (!L && this.slowN > 8) L = { k: 'slow', t: 'This computer is slow', s: `${fps} frames a second` };
    if (JSON.stringify(L) !== JSON.stringify(this.lag)) { this.lag = L; this.ui.lagChip?.(L); }
  }
  // every frame: the host sends where everyone is often and the whole farm now and then; a guest sends where they are
  tick(now, dt = 0) {
    this.glide(dt); this.health(now);
    if (this.role === 'host') {
      const G = this.guests; if (!G.length) { delete this.game.state.company; this.sentPhase = this.phase; return; }
      const ph = this.phase;
      if (ph !== this.sentPhase) { this.sentPhase = ph; this.sendLobby(); if (ph === 'play') { for (const l of G) { l.C = this.makeCtx(l); l.send({ t: 'start', fresh: this.fresh, at: l.C.back }); l.send({ t: 'own', own: l.C.own }); } this.fresh = false; this.sendFarm(true); } else for (const l of G) { l.C?.skel?.remove(); l.C = null; } }
      if (ph !== 'play') return;
      this.game.state.company = 1 + this.ctxs.length;   // Build 387: every farmer here breathes
      if (this.run?.phase === 'jail' && !S.freightVehicle(this.game.state)?.impound) this.runFree(`Bail paid: the ${S.truckTier(this.game.state, 3).name.toLowerCase()} is back in the bay with its load.`);   // Build 381: paid, at the desk or the freight bay
      { const s = this.game.state, F = s.forklift, sig = `${!!F?.mounted}|${F?.crates?.length || 0}|${!!F?.thing}|${!!s.barrow?.held}|${!!s.hcart?.held}|${s.carrying || ''}`;   // Build 282: the host gets on the forklift, takes the barrow, lifts something: guests see it now, not at the next copy
        if (sig !== this.poseSig && now - (this.lastPose || 0) > 250) { this.poseSig = sig; this.lastPose = now; this.dirty = true; } }   /* 764: with the next send, not past a full queue */
      if (now - this.lastMe >= (this.poseNow ? 16 : ME_EVERY)) { this.lastMe = now; this.poseNow = false; const ps = this.poses().map(slimPose); for (const l of G) quick(l, { t: 'all', ps }); }   /* Build 764: not onto a pile: it would only come late. 766: at once when a friend starts or ends something */
      if (now - (this.lastBoom || 0) >= 100) { this.lastBoom = now; const l0 = boomNews(this.game.state, this.boomSeen || (this.boomSeen = new Map())); if (l0.length) for (const l of G) quick(l, { t: 'boom', m: this.game.state.minutes, l: l0 }); }   // Build 802: the machines' arms
      if (now - (this.lastMk || 0) >= 200) { this.lastMk = now; const mk = this.game.state.market, away = G.filter(l => l.C && !l.C.trip && l.C.place?.at); if (mk && away.length) { const m = { t: 'mk', npcs: mk.npcs, haggle: mk.haggle, caller: mk.caller || null, cake: mk.cake || null, artSold: mk.artSold || null, open: mk.open, counter: mk.counter }; for (const l of away) quick(l, m); } }   // Build 289: the shoppers move smoothly for a guest at the market
      if (now - this.lastFarm >= FARM_EVERY || (this.dirty && now - this.lastFarm >= QUICK_EVERY)) { const quick = now - (this.lastSlow || 0) < FARM_EVERY; if (this.packing || G.every(l => l.busy)) this.dirty = true; else { this.dirty = false; if (!quick) this.lastSlow = now; this.sendFarm(false, quick); } }   // Build 284: soon after anyone changes the farm
    } else if (this.visiting && this.peekTick(now)) {} else if (this.visiting && now - this.lastMe >= ME_EVERY && !this.game.stairs) {   // Build 343: not while walking through a door: the host has them in the new place
      this.lastMe = now; const g = this.game, p = g.state.player, w = g.worldMouse(); if (this.links[0]) quick(this.links[0], { t: 'me', pn: this.pressN || 0, x: +p.x.toFixed(3), y: +p.y.toFixed(3), dir: p.dir, sit: p.sit || null, emo: g.emote ? { id: g.emote.id, n: g.emote.n } : null, moving: !!g.moving, sel: g.selected, wx: +w.x.toFixed(3), wy: +w.y.toFixed(3), held: !!g.mouseHeld });
    }
  }
  async sendFarm(now = false, quick = false) {
    if (this.packing || (!now && this.guests.every(l => l.busy))) return; this.packing = true; this.lastFarm = performance.now();
    try { const json = serialize(this.game.state), parts = farmParts(JSON.parse(json)), seq = this.farmSeq = (this.farmSeq || 0) + 1, at = performance.now(), packed = new Map(); let full = null;   /* Build 746: each guest gets what changed since what it last got */
      for (const l of this.guests) { if (l.busy && !now) { this.dirty = true; continue; }
        if (!l.sentParts || l.needFull) { full = full || await packFarm(json); l.send({ t: 'farm', p: full, seq }); l.sentParts = parts; l.sentSeq = seq; l.needFull = false; l.fullAt = at; this.sentBytes = (this.sentBytes || 0) + full.d.length; continue; }
        const mine = quick ? holdDrift(l.sentParts, parts) : parts, dj = deltaJson(l.sentParts, mine); if (dj == null) { this.checkSum(l, at); continue; }
        let p = packed.get(l.sentSeq); if (!p) { p = await packFarm(dj); packed.set(l.sentSeq, p); } l.send({ t: 'fdelta', p, seq, base: l.sentSeq }); l.sentParts = mine; l.sentSeq = seq; this.sentBytes = (this.sentBytes || 0) + p.d.length; this.checkSum(l, at); }
    } catch {} finally { this.packing = false; }
  }
  // Build 798: now and then a guest's copy is checked by one short number; only a copy that has gone wrong gets the whole farm again
  // (every guest got it every 30 seconds: a hiccup each time on a thin line)
  checkSum(l, at) { if (at - (l.fullAt || 0) < FULL_EVERY) return; l.fullAt = at; l.send({ t: 'sum', seq: l.sentSeq, h: partsSum(l.sentParts) }); }
  // the others ease towards where they were last said to be, and their feet move while they do
  glide(dt) {
    for (const P of this.peers.values()) {
      if (!P.seen) continue; const dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy);
      if (d > 3) { P.x = P.tx; P.y = P.ty; } else { const k = Math.min(1, dt * 14); P.x += dx * k; P.y += dy * k; }
      if (P.moving) P.walkT += dt; else P.walkT = 0;
    }
  }
  // who to draw on this screen: the others on the farm with you
  others() {
    const here = this.myPlace();
    if (this.role === 'host') { const ps = this.phase === 'play' ? this.poses() : []; return [...this.peers.values()].filter(P => P.seen).map(P => ({ ...(ps.find(q => q.slot === P.slot) || {}), x: P.x, y: P.y, walkT: P.walkT, moving: P.moving })).filter(P => P.place === here); }
    if (!this.visiting) return []; return [...this.peers.values()].filter(P => P.seen && P.place === here);
  }
  panelState() { return this.ui.coopUI || (this.ui.coopUI = { code: '', hostIn: '', joinIn: '', reply: '', err: '', busy: '', mode: '', name: '' }); }   // the Co-op panel's own fields (see ui.openCoop)
  // Build 317: a link going quiet and coming back, said on both sides
  shaky(st, who) {
    if (!who) return;
    if (st === 'disconnected') { this.wobbly = true; this.ui.toast(`The link to ${who} is shaky: holding on…`); }
    else if (st === 'connected' && this.wobbly) { this.wobbly = false; this.ui.toast(`Back in touch with ${who}`); }
  }
  gone(l) {
    if (l.name && l.C && !l.C.place?.at) (this.spots || (this.spots = new Map())).set(l.name, { x: l.C.player.x, y: l.C.player.y, dir: l.C.player.dir });   // Build 317: back where they stood
    if (l.name && !l.bye && this.phase === 'play') Object.assign(this.panelState(), { mode: 'host', code: '', hostIn: '', err: '' });   // the panel ready to make them a new code
    this.links = this.links.filter(x => x !== l); if (this.pending === l) this.pending = null;
    if (l.tried && !l.name && !l.old) this.say('host', 'fail', l.online ? NO_LINK_NET : NO_LINK);   // the reply was pasted (or fetched, 659) but the link never opened
    l.C?.skel?.remove();
    if (l.name) { this.peers.delete(l.slot); if (this.status?.who === 'host') this.say('host', 'fail', `${l.name} ${l.bye ? 'left' : 'dropped out'}. Make a new code to bring them back.`); this.ui.toast(this.phase === 'play' && !l.bye ? `${l.name} dropped out. Their things wait for them: open Co-op and make a new code to bring them back` : `${l.name} left`); this.sendLobby(); const s = this.game.state; for (const W of [s.forklift, s.barrow, s.hcart]) if (W?.by === l.slot) { W.by = null; delete W.going; } }
    if (this.run && l.slot != null && this.inRun(l.slot)) { if (l.slot === this.run.driver) this.runOver(`${l.name} dropped out: the run is over, everyone home`); else this.run.riders = this.run.riders.filter(k => k !== l.slot); }   // Build 381
    for (const s of (this.cutVotes || new Map()).values()) s.delete(l.slot); this.cutCheck();   // Build 387: one gone no longer holds a cutscene up
    if (this.beds && !this.checkBeds()) this.sendBeds();   // Build 286: the one still up went home
    if (!this.links.length && this.role === 'host') this.role = null; if (l.code && !l.name) this.renewCode(); this.redraw();
  }
  stopSharing() { const n = this.guests.length; this.hush(); this.pending = null; this.role = null; this.status = null; this.peers.clear(); if (n) this.ui.toast('The game is closed: your friends are back on their own farms'); this.redraw(); }

  // ---------- a guest ----------
  joinLink(online = false) {
    if (this.role === 'host' && this.guests.length) throw new Error('Friends are in your game: close it first');
    this.hush(); this.role = 'joining'; this.status = null; this.lobby = null; this.peers.clear(); this.byeFrom = false; this.myName = this.game.state.player.name || (() => { try { return localStorage.getItem('farm-name'); } catch { return null; } })() || 'Guest';   // Build 338: the name from Settings
    const L = new Link({ onOpen: l => { l.send({ t: 'hello', name: this.myName, build: CONFIG.build, look: playerLook() }); this.say('guest', 'busy', 'Linked. Saying hello…'); }, onMsg: m => this.guestMsg(m), onClose: () => this.lost(),
      onState: st => { if (st === 'connecting') this.say('guest', 'busy', online ? 'The host has your reply. Linking…' : 'The host pasted your reply. Linking…'); else this.shaky(st, this.host); } });
    this.links.push(L); return L;
  }
  async join(code) { const L = this.joinLink(); const reply = await L.answer(code); this.say('guest', 'wait', 'Waiting for the host to paste your reply. It keeps: no rush.'); return reply; }
  // Build 659: by six letters: the host's note fetched from the code server, the reply posted back; the host picks it up by itself
  async joinOnline(codeIn) {
    const code = tidyCode(codeIn); if (code.length !== 6) throw new Error('A farm code is six letters');
    const L = this.joinLink(true);
    try {
      const sdp = await relay.getOffer(code).catch(e => { throw e.status === 404 ? new Error('No game with that code. Check the letters with the host: a code keeps for ten minutes') : e; });
      const ice = await relay.ice(), reply = await L.answerSdp(sdp, ice); await relay.answer(code, reply).catch(e => { throw e.status === 409 ? new Error('That code has been used: each one lets one friend in. The host\'s screen has a new one') : e; });
    } catch (e) { this.hush(); this.role = null; this.status = null; throw e; }   // Build 793: ready for the next try at once
    this.say('guest', 'wait', 'Sent. Waiting for the host: a few seconds, usually.'); return code;
  }
  async guestMsg(m) {
    this.heard = performance.now(); if (m.t === 'ping') { this.links[0]?.send({ t: 'pong', at: m.at }); return; } if (m.t === 'pong') { this.rtt = this.heard - m.at; return; }   // Build 756
    if (m.t === 'bye') { this.byeFrom = true; return; }   // Build 317: the host closed the game on purpose
    if (m.t === 'welcome') { this.host = m.host || 'the host'; this.hostBuild = m.build; this.slot = m.slot || 1; this.look = normLook(m.look); this.role = 'guest'; this.say('guest', 'ok', `Linked to ${this.host}'s game`); return; }
    if (m.t === 'old') { this.old = m.build; return; }
    if (m.t === 'full') { this.full = m.max; return; }
    if (m.t === 'lobby') { this.lobby = m; { const mine = (m.players || []).find(q => q.slot === this.slot); if (mine) this.look = normLook(mine.look); } if (m.phase === 'lobby' && this.own) this.backToLobby(); this.redraw(); return; }
    if (m.t === 'start') { this.fresh = !!m.fresh; this.at = m.at || null; this.farmBase = null; this.farmSeq = null; return; }   /* Build 746: a new game: no copy to build on */   // Build 318: at: where they stood before a drop
    if (m.t === 'own') { this.mine = m.own; const g = this.game; if (this.own) { const was = JSON.stringify(g.state.inventory?.slots); dress(g.state, this.mine); this.ownTables(g.state); if (['cutboard', 'cakeorders'].includes(this.ui.openPanel?.key) && JSON.stringify(g.state.inventory?.slots) !== was) this.ui.refresh(); } return; }   // Build 292: the board's pocket row follows your pockets   // Build 284: your pockets and needs, as the host has them
    if (m.t === 'toast') { if (m.ok === false && this.peeked) this.peeked.until = 0;   /* 798: refused */ if (this.visiting) this.ui.toastRes(m); return; }
    if (m.t === 'ground') { if (this.visiting && Number.isInteger(m.x) && Number.isInteger(m.y)) this.game.coopShow = { x: m.x, y: m.y, until: performance.now() + 9000 }; return; }   // Build 471: a coop's or barn's ground, shown on the guest's screen
    if (m.t === 'sat') { if (this.visiting) { const p = this.game.state.player; p.x = m.x; p.y = m.y; p.sit = m.sit; p.dir = 'up'; this.ui.closePanel(); this.game.sound.play('drop'); } return; }   // Build 484: sat down, by the host (488: the seat is the view, no panel)
    if (m.t === 'rpos') { if (this.visiting && !m.R) this.view = null; if (this.visiting && m.R && !(this.game.race && !this.game.race.result)) this.view = { R: m.R, at: performance.now() }; return; }   // Build 484: a race being run, for the stand
    if (m.t === 'race') { if (this.visiting && m.R) { this.ui.closePanel(); if (m.R.jockey) { this.game.bg = { R: m.R, look: m.look || 0, result: null, remote: true, at: performance.now() }; this.ui.toast('She is at the post with her jockey up: take a seat in the stand to watch'); } else { this.game.race = { R: m.R, look: m.look || 0, result: null, remote: true }; this.game.racePush = false; } this.game.sound.play('cheer'); } return; }   // Build 480: a guest's race, run on their own screen (488: with a jockey up it runs behind the day)
    if (m.t === 'rres') { if (this.visiting && (this.game.race || this.game.bg)) { const Rc = this.game.race || this.game.bg; Rc.result = m.res; this.game.sound.play(m.res.place === 1 ? 'win' : m.res.pay || m.res.betPay ? 'coin' : 'lose'); this.ui.openRaceResult(m.res, Rc.R); } return; }
    if (m.t === 'point') { if (this.visiting && Number.isFinite(m.x) && Number.isFinite(m.y)) this.game.pointTo = { x: m.x, y: m.y, until: performance.now() + 60000 }; return; }   // Build 471: Show me, from the problems list, on the guest's own screen
    if (m.t === 'fr') { if (this.visiting) this.game.runMsg(m); return; }   // Build 381: the freight run
    if (m.t === 'page' || m.t === 'kcut') { if (!this.visiting) return; const g = this.game, fn = m.t === 'kcut' ? () => g.playKitchenCut(m.K) : () => g.openPage(m.card, m.mode, m.fresh); if (m.line == null) g.pageQ.push(fn); else g.friendPage(m.line, fn); return; }   // Build 818: yours at once; a friend's as your setting says
    if (m.t === 'cutend') { if (this.visiting) this.game.cutEndAll(m.kind); return; }   // Build 387
    if (m.t === 'podium') { if (this.visiting && ['course', 'concourse'].includes(this.game.state.market?.room)) this.game.startPodium({ ...m.c, owner: m.owner, ownerLook: m.look }, true); return; }   // Build 543: a friend at the course sees the Cup presented too
    if (m.t === 'bed') { const p = this.game.state.player; if (this.visiting) Object.assign(p, { x: m.x, y: m.y, dir: 'down', sit: 'bed' }); if (this.me) Object.assign(this.me, { x: m.x, y: m.y, sit: 'bed' }); return; }
    if (m.t === 'mk') { const mk = this.game.state.market; if (this.visiting && mk) Object.assign(mk, { npcs: m.npcs || [], haggle: m.haggle || null, caller: m.caller || null, cake: m.cake || null, artSold: m.artSold || null, open: !!m.open, counter: m.counter || mk.counter }); return; }
    if (m.t === 'trip') { if (!this.visiting) return; const g = this.game; g.ui.closePanel(); g.ui.hideHover?.(); g.travelling = true; g.spectate = null; g.trip = { t: 0, dest: m.dest, walk: m.secs, falls: Array.isArray(m.falls) ? m.falls : [], remote: true, moved: false, at: performance.now() }; return; }
    if (m.t === 'nudge') { if (this.visiting) this.game.nudgeMe(+m.dx || 0, +m.dy || 0); return; }   // Build 753: a friend's garlic breath
    if (m.t === 'door') { if (this.visiting && typeof m.dir === 'string') this.game.useStairs(m.dir); return; }   // Build 756: E at a door
    if (m.t === 'pond') { if (this.visiting) this.game.startPondPlan(); return; }   // Build 756
    if (m.t === 'stairsNo') { const g = this.game, st = g.stairs; if (st?.remote && !st.landed) { Object.assign(g.state.player, st.start); g.stairs = null; g.playerFx = null; } return; }   // Build 750: the host said no at the door
    if (m.t === 'place') { if (!this.visiting) return; const g = this.game, s = g.state, p = s.player; this.place = m.place; const mk = M.ensureMarket(s); Object.assign(mk, m.place); Object.assign(p, { x: m.x, y: m.y, dir: m.dir || p.dir, sit: null }); const st = g.stairs; if (st?.remote && st.done && !st.landed) { st.landed = true; st.to = { x: m.x, y: m.y }; st.from = { x: m.x, y: m.y + (m.dir === 'up' ? 0.9 : -0.9) }; Object.assign(p, st.from); } g.cam && g.followCam(s); if (g.trip?.remote) { g.trip.landed = true; if (g.trip.t < g.trip.walk - 0.45) g.trip.t = g.trip.walk - 0.45; } return; }   // Build 343: a guest through a door comes out of the dark walking in from it
    if (m.t === 'pos') { const p = this.game.state.player; if (this.visiting) Object.assign(p, { x: m.x, y: m.y, dir: m.dir || p.dir }); return; }
    if (m.t === 'beds') { this.beds = m.n ? { n: m.n, of: m.of } : null; this.ui.coopBanner?.(); return; }
    if (m.t === 'night') { if (!this.visiting) return; const g = this.game; g.sleeping = true; g.ui.hideHover?.(); g.ui.closePanel(); document.getElementById('fade')?.classList.add('on'); return; }
    if (m.t === 'morning') { if (!this.visiting) return; const g = this.game, p = g.state.player; g.sleeping = false; document.getElementById('fade')?.classList.remove('on'); if (p.sit === 'bed') { p.sit = null; p.y += 0.8; } this.beds = null; this.ui.coopBanner?.(); if (m.report) g.wakeAfter(m.report); return; }   // Build 381: one who waited the night wakes in the cell
    if (m.t === 'hover') { if (this.visiting) this.ui.remoteHover(m.html); return; }
    if (m.t === 'land') { if (this.visiting) { this.game.landMode = !!m.on; this.game.landAt = performance.now(); } return; }
    if (m.t === 'game') { if (!this.visiting || !LOCAL_GAMES.includes(m.m)) return; const U = this.ui; if (U.openPanel) { U.openPanel.remote = false; U.openPanel.key = ''; U.closePanel(); } U[m.m](...(Array.isArray(m.args) ? m.args : [])); return; }   // Build 291: a table, drawn here
    if (m.t === 'czr') { const then = this.czWait?.get(m.id); this.czWait?.delete(m.id); if (!this.visiting) return; const s = this.game.state;
      if (m.cel && s.market) { const c = CZ.ensureCellar(s); for (const k of Object.keys(c)) if (!(k in m.cel)) delete c[k]; Object.assign(c, m.cel); if (this.mine) { this.mine.cellar = {}; for (const k of CZ.OWN_TABLES) if (m.cel[k] != null) this.mine.cellar[k] = m.cel[k]; } }
      if (m.tile && s.world?.tiles[m.tile.i]) s.world.tiles[m.tile.i].obj = m.tile.obj;   // Build 292: the board as the move left it
      if (m.money != null) s.money = m.money; then?.(m.r || { ok: false, msg: '' }); return; }
    if (m.t === 'panel') { if (!this.visiting) return; { const K = this.peeked; this.peeked = null; if (K?.shut) { if (!m.close) this.peeked = K; return; } }   /* Build 798: shut again before the host's copy came: that copy is let go by */ if (m.close) { if (this.ui.openPanel?.remote) { this.ui.openPanel.remote = false; this.ui.closePanel(); } else if (LOCAL_KEYS.has(this.ui.openPanel?.key)) this.ui.closePanel(); } else if (!this.ui.openPanel || this.ui.openPanel.remote) this.ui.showRemote(m); return; }
    if (m.t === 'snow') { if (this.visiting && this.myGuestPlace() === 'farm' && Array.isArray(m.a)) this.game.snowAt(...m.a.map(Number)); return; }   // Build 644
    if (m.t === 'fx') { if (this.visiting && this.echoed(m.k === 'plant' ? 'plant!' : m.k) && Math.hypot((m.o?.x ?? 0) - this.game.state.player.x, (m.o?.y ?? 0) - this.game.state.player.y) < 4) return; if (this.visiting && (m.place || 'farm') === this.myGuestPlace() && m.o) this.game.applyFx(m.k, m.o); return; }   // Build 701
    if (m.t === 'float') { if (this.visiting && (m.place || 'farm') === this.myGuestPlace()) this.game.floats.push({ text: m.a[0], x: m.a[1], y: m.a[2], color: m.a[3], t: 0 }); return; }
    if (m.t === 'sfx') { const p = this.game.state.player; if (this.visiting && this.echoed(m.n) && Math.hypot(m.x - p.x, m.y - p.y) < 2) return; if (this.visiting && (m.place || 'farm') === this.myGuestPlace() && Math.hypot(m.x - p.x, m.y - p.y) < 9) this.game.sound.play(m.n); return; }
    if (m.t === 'all') { const seen = new Set(), at = performance.now(); for (const q0 of m.ps || []) { const q = fullPose(q0); if (q.act) q.act.at = at;   // Build 405: when it came, so it runs on smoothly between packets (Game.liveAct)
 if (q.slot === this.slot) { this.self = q; continue; } seen.add(q.slot); let P = this.peers.get(q.slot); if (!P) this.peers.set(q.slot, P = { slot: q.slot, x: q.x, y: q.y, walkT: 0, seen: true }); const was = P.place; Object.assign(P, q, { look: typeof q.look === 'string' ? q.look : q.look | 0, tx: q.x, ty: q.y, x: P.x, y: P.y, moving: !!q.moving });
        if (this.visiting && was !== undefined && was !== P.place) { const mine = this.myGuestPlace(); if (P.place === 'road') { if (!q.run) this.ui.toast(`${q.name} set off down the track`); } else if (P.place === mine) this.ui.toast(`${q.name} is here`); } }
      for (const k of [...this.peers.keys()]) if (!seen.has(k)) this.peers.delete(k); return; }
    if (m.t === 'boom') { if (this.visiting && this.own) { this.setClock(m.m); boomHear(this.game.state, this.boomKeep || (this.boomKeep = new Map()), m); } return; }   // Build 802
    if (m.t === 'sum') { this.farmQ = (this.farmQ || Promise.resolve()).then(() => { if (this.farmBase && this.farmSeq === m.seq && partsSum(farmParts(this.farmBase)) !== m.h) { this.sumBad = (this.sumBad || 0) + 1; this.links[0]?.send({ t: 'needfull' }); } }).catch(() => {}); return; }   // Build 798
    if ((m.t !== 'farm' && m.t !== 'fdelta') || this.role !== 'guest') return;
    this.farmIn = (this.farmIn || 0) + 1; const job = async () => { this.farmStart = (this.farmStart || 0) + 1; try {   /* Build 746: the whole farm, or the changes laid on the copy they were made against; one at a time, in order */
      if (m.t === 'farm') { const j = await unpackFarm(m.p); this.farmBase = JSON.parse(j); this.farmSeq = m.seq ?? null; return j; }
      if (!this.farmBase || m.base !== this.farmSeq) { this.links[0]?.send({ t: 'needfull' }); return null; }
      applyDelta(this.farmBase, JSON.parse(await unpackFarm(m.p))); this.farmSeq = m.seq; return JSON.stringify(this.farmBase); } catch { return null; } finally { this.farmDone = (this.farmDone || 0) + 1; } };
    const json = await (this.farmQ = (this.farmQ || Promise.resolve()).then(job, job)); if (json == null) return;
    let st; try { st = deserialize(json); } catch { return; }
    const g = this.game, first = !this.own;
    if (first) {
      if (!g.title && !g.demo) g.save(); this.own = { state: g.state, title: g.title };
      const [dx, dy] = SPOTS[this.slot % SPOTS.length]; this.me = { ...st.player, name: this.myName, x: this.at ? this.at.x : PLAYER_START.x + dx, y: this.at ? this.at.y : PLAYER_START.y + dy, dir: this.at?.dir || 'down', sit: null }; this.mine = this.mine || freshOwn(); this.game.selected = 0;
      g.title = null; this.ui.hideTitle?.(); this.ui.closePanel(); this.ui.setGuest?.(true);
    }
    dress(st, this.mine); this.ownTables(st);   // Build 282: your own pockets and needs, not a copy of the host's
    st.player = this.me; if (st.market) Object.assign(st.market, this.place || { at: false, room: 'square', farmPos: null });   // Build 289: where this guest is (the host keeps it)
    this.guesses = first ? [] : overlay(st, this.guesses || [], performance.now());   // Build 769
    this.setClock(st.minutes); if (first) this.boomKeep = new Map(); else if (this.boomKeep) boomLay(st, this.boomKeep); st.beltAt = st.minutes;   // Build 802
    if (first) g.state = st; else { const cur = g.state; for (const k of Object.keys(cur)) if (!(k in st)) delete cur[k]; Object.assign(cur, st); }   // Build 291: the same farm object, filled afresh: an open table holds on to it
    if (first) {   // Build 318: the whole arrival, as in solo, on a new farm or the first time on a farm still on its first day; otherwise straight in
      const seen = this.arrived || (this.arrived = new Set()), firstDay = S.dayOf(st) === 1 && !this.at && !seen.has(this.host);
      if (this.fresh || firstDay) g.startArrival(); else this.ui.toast(this.at ? `Back on ${this.host}'s farm` : `On ${this.host}'s farm: your own hoe and watering can are in your pockets`);
      seen.add(this.host); this.at = null; g.last = performance.now(); }
    this.ui.renderHotbar?.(); this.ui.coopBanner?.();
    if (performance.now() - this.lastBackup > BACKUP_EVERY || first) { this.lastBackup = performance.now(); try { localStorage.setItem(COOP_BACKUP_KEY, JSON.stringify({ host: this.host, at: Date.now(), save: json })); } catch {} }
  }
  myGuestPlace() { const g = this.game; return (g.trip && !g.inWatch) || g.drive || g.station || g.jail ? 'road' : this.placeOf(g.state); }
  // Build 285: a guest's panel: what they did in it, and closing it
  // Build 798 (Cillian: the wait after E). A guest's own screen draws the panel the moment they ask, from the farm it already has,
  // with the same code and into a hidden copy, as the host does for them; it shows as if it had come from the host, whose own
  // copy lands on it a round trip later and puts right whatever differs. What they click before then goes across in order
  peek(t) {
    const g = this.game, ui = g.ui, snd = g.sound; if (!this.visiting || !t || !PEEKS.has(t.key) || ui.openPanel || this.peeked || g.stairs || g.trip || g.sleeping || g.state.riding || g.state.carrying || this.self?.act || this.doing) return;
    if ((t.key === 'crate' || t.key === 'sign') && g.state.parcels?.length) return; const C = this.peekC || (this.peekC = { link: { send() {} } }); let snap = null;
    try { const R = this.uiFor(C); R.toast = () => {}; g.ui = R; g.sound = QUIET; inRoot(C.skel, t.open); if (R.openPanel) snap = panelSnapshot(C.skel); R.closePanel(); } catch { snap = null; } finally { g.ui = ui; g.sound = snd; }
    if (!snap) return; this.peeked = { until: performance.now() + (this.rtt || 100) + 2500 }; ui.showRemote(snap);
  }
  // the host never opened it (somebody got there first, or it is gone): put it away
  peekTick(now) { const K = this.peeked; if (!K || now < K.until) return; this.peeked = null; if (!K.shut && this.ui.openPanel?.remote) { this.ui.closePanel(); this.peeked = null; } }
  uiEvent(m) { if (this.visiting) this.links[0]?.send({ t: 'uiev', ...m }); }
  uiClose(local = false) { if (this.peeked) this.peeked.shut = true; if (this.visiting) this.links[0]?.send({ t: 'uiclose', local }); }
  // Build 291: a move at a table, asked of the host; then() runs with the answer
  czAsk(name, args, then, mod = 'CZ') { if (!this.visiting) return; const id = this.czN = (this.czN || 0) + 1; (this.czWait || (this.czWait = new Map())).set(id, then); this.links[0]?.send({ t: 'in', k: 'cz', name, args, id, mod }); }
  // your own games at the tables over the cellar the host sent (the farm comes with the host's)
  ownTables(st) { if (!st.market) return; const c = CZ.ensureCellar(st), mine = this.mine?.cellar || {}; for (const k of CZ.OWN_TABLES) { if (mine[k] != null) c[k] = mine[k]; else delete c[k]; } }
  // Build 284: a guest's press, let go, right-click or pocket swap, sent to the host with where the cursor is on the farm
  seatsTaken() { const out = new Set(); for (const C of this.ctxs || []) if (C.player?.sit?.startsWith?.('stand:')) out.add(C.player.sit.slice(6)); if (this.visiting) for (const P of this.others?.() || []) if (P.sit?.startsWith?.('stand:')) out.add(P.sit.slice(6)); return out; }   // Build 484: seats friends sit in
  // Build 484: the race being run, as the stand sees it: at the start, every tenth of a second, at the end. The host keeps
  // one view for its own stand and passes it on; a guest's race comes to the host first
  raceView(R, phase, by = null) { const slim = { id: R.id, name: R.name, len: R.len, going: R.going, t: R.t, done: R.done, you: -1, talk: R.talk, horses: R.horses.map(h => ({ name: h.name, ref: h.ref, own: h.own, silks: h.silks, look: h.look, x: Math.round(h.x * 10) / 10, v: h.v, stam: h.stam, pushing: h.pushing, done: h.done, you: false })) }; if (phase === 'end') { if (this.role === 'host') { this.view = null; for (const q of this.links) q.send({ t: 'rpos', R: null }); } else if (this.visiting) this.links[0]?.send({ t: 'rpos', R: null }); return; } if (this.role === 'host') { this.view = { R: slim, at: performance.now(), by }; for (const q of this.links) q.send({ t: 'rpos', R: slim }); } else if (this.visiting) this.links[0]?.send({ t: 'rpos', R: slim }); }
  input(k, extra = {}) { if (!this.visiting) return; const w = this.game.worldMouse(); if (k === 'down') { const g0 = this.game, t0 = tileAt(g0.state.world, g0.mouse.tx, g0.mouse.ty); g0.holdLift = !!(g0.state.carrying || g0.hit?.hoe || (g0.hotbarItem()?.tool === 'hoe' && (t0?.obj || t0?.path || t0?.belt))); this.game.mouseHeld = true; extra = { ...extra, pn: this.pressN = (this.pressN || 0) + 1 }; } if (k === 'up') this.game.mouseHeld = false; this.links[0]?.send({ t: 'in', k, wx: +w.x.toFixed(3), wy: +w.y.toFixed(3), sel: this.game.selected, ...extra }); if (k === 'down') this.guessDown(); }   // Build 318: the pocket in hand with every press, not only with the next step
  // back to your own farm (or title), the link kept or not
  restoreOwn() {
    const g = this.game; if (!this.own) return; g.intro = null; g.arrive = null; this.ui.caption?.(''); this.ui.hideSkip?.();
    g.state = this.own.state; g.title = this.own.title; this.own = null; this.me = null; this.mine = null; this.self = null; this.place = null; g.selected = 0; g.trip = null; g.travelling = false; this.ui.setGuest?.(false); this.ui.renderHotbar?.();
  }
  // the host went back to the title: back to the lobby, still linked
  backToLobby() { const g = this.game; this.restoreOwn(); this.peers.clear(); if (!g.title) g.title = { hasSave: true }; this.ui.showTitle(); this.ui.openCoop(); }
  leave(msg = '') {
    const wasTitle = !!this.own?.title; this.hush(); this.pending = null; this.restoreOwn(); if (wasTitle) this.ui.showTitle();
    this.role = null; this.host = ''; this.status = null; this.lobby = null; this.peers.clear(); this.ui.closePanel(); this.ui.coopBanner?.(); if (msg) this.ui.toast(msg);
  }
  lost() {
    if (this.own && this.byeFrom) { this.byeFrom = false; return this.leave(`${this.host} closed the game. Their farm is saved on their computer; you are back on your own.`); }
    if (this.own) { const who = this.host; this.leave(); this.say('guest', 'fail', `The link to ${who} dropped. You are back on your own farm. Ask ${who} for a new code and paste it below: your things on their farm wait for you.`); Object.assign(this.panelState(), { mode: 'join', joinIn: '', reply: '', err: '' }); this.ui.openCoop(); return; }   // Build 317: straight back to the join steps
    if (this.role !== 'joining' && this.role !== 'guest') return;   // not in a game yet: say why on the panel, which stays open
    const old = this.old, full = this.full, was = this.role === 'guest' ? this.host : ''; this.old = null; this.full = null; this.hush(); this.role = null; this.lobby = null; this.peers.clear();
    this.say('guest', 'fail', old ? `The host has a different version of the game (build ${old}, yours is ${CONFIG.build}). Both refresh the page, then swap codes again.` : full ? `That game is full: ${full} players at most.` : was ? `${was} closed the game.` : this.wasOnline ? NO_LINK_NET : NO_LINK);
    if (this.ui.openPanel?.key !== 'coop') this.ui.toast('The co-op link closed. Open Co-op to see why');
  }
}
// the guest's copy of the shared farm, if the host's is ever lost: { host, at, save }
export const coopBackup = () => { try { return JSON.parse(localStorage.getItem(COOP_BACKUP_KEY)); } catch { return null; } };

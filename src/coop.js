// Build 279: co-op, the game's side of it. The host's tab runs the farm as always and sends it to each guest: the whole farm
// every two seconds (packed small), and where everyone is fifteen times a second so the others glide rather than jump.
// Build 281: a lobby, and a farmer each. Friends link up while the host is on the title screen and gather in up to four
// slots; the host picks the farm (carry on, or a new one everyone starts together) and presses Play. Each guest walks
// their own farmer on their own screen; everyone sees everyone. Working the farm together is the next step: for now a
// guest walks and looks. Someone can join a game already going: they come in by the house. Their own farm stays saved
// and untouched in their browser, and they keep a copy of the shared farm in case the host's computer is lost.
import { Link, packFarm, unpackFarm } from './net.js';
import { serialize, deserialize } from './save.js';
import { CONFIG } from './config.js';
import { PLAYER_START } from './world.js';
import { makeInventory } from './items.js';
import { LOOK_COUNT, playerLook, setPlayerLook } from './render/sprites.js';

// Build 283: your farmer's look, kept in the browser (not the save): yours on every farm, and what you ask for when you join
export const LOOK_KEY = 'farm.look';
export const savedLook = () => { try { return (+localStorage.getItem(LOOK_KEY) || 0) % LOOK_COUNT; } catch { return 0; } };

// Build 282: what is each farmer's own, not the farm's: pockets, what is held over the head, energy and needs, food effects.
// A guest keeps theirs across each copy of the farm the host sends; the host's own are kept aside to draw the host by.
export const OWN_KEYS = ['inventory', 'carrying', 'energy', 'energyMax', 'hunger', 'thirst', 'effects'];
const freshOwn = () => ({ inventory: { ...makeInventory(CONFIG.inventory.slots), pocket: true, basket: 0 }, carrying: null, energy: CONFIG.energy.max, energyMax: CONFIG.energy.max, hunger: 100, thirst: 100, effects: {} });

export const COOP_BACKUP_KEY = 'farm-coop-backup';
const NO_LINK = 'Could not reach the other device. Check you are both on the same Wi-Fi, and turn off any VPN on both. Then the host makes a new code and you swap again.';
const FARM_EVERY = 2000, ME_EVERY = 66, BACKUP_EVERY = 30000;
// where each player stands when they come in, beside the host by the house door
export const SPOTS = [[0, 0], [1, 0.1], [-1, 0.1], [0, 1]];

export class Coop {
  constructor(game) {
    this.game = game; this.role = null; this.links = []; this.pending = null; this.status = null;
    this.host = ''; this.slot = 0; this.lobby = null; this.own = null; this.me = null; this.fresh = false; this.pick = 'continue'; this.look = 0;
    this.peers = new Map(); this.lastFarm = 0; this.lastMe = 0; this.lastBackup = 0; this.packing = false; this.sentPhase = null;
  }
  get ui() { return this.game.ui; }
  get max() { return CONFIG.coop?.maxPlayers || 4; }
  get guests() { return this.links.filter(l => l.state === 'open' && l.name); }
  get visiting() { return this.role === 'guest' && !!this.own; }   // on someone else's farm
  get inLobby() { return this.role === 'guest' && !this.own; }      // linked, waiting for the host to press Play
  get phase() { return this.game.title ? 'lobby' : 'play'; }          // the host: the lobby is the title screen
  // close every link on purpose: no "the link closed" messages for it
  hush() { const ls = this.links; this.links = []; for (const l of ls) { l.onClose = null; l.close(); } }
  // Build 280: how the link is going, for the Co-op panel: who ('host' or 'guest'), kind ('wait', 'busy', 'ok', 'fail') and words
  say(who, kind, text) { this.status = kind ? { who, kind, text } : null; this.redraw(); }
  redraw() { if (this.ui.openPanel?.key === 'coop') this.ui.refresh(); this.ui.coopBanner?.(); }
  // everyone in the game, the host first: { slot, name }
  roster() {
    if (this.role === 'host') return [{ slot: 0, name: this.game.state.player.name || 'Host', look: playerLook() }, ...this.guests.map(l => ({ slot: l.slot, name: l.name, look: l.look }))].sort((a, b) => a.slot - b.slot);
    return this.lobby?.players || [];
  }

  // ---------- the host ----------
  async invite() {
    if (this.role === 'guest' || this.role === 'joining') throw new Error('Leave the game you joined first');
    if (this.guests.length >= this.max - 1) throw new Error(`The game is full: ${this.max} players at most`);
    this.role = 'host'; if (this.pending && this.pending.state !== 'open') this.pending.close(); this.status = null;
    const L = this.pending = new Link({ onOpen: () => this.say('host', 'busy', 'Linked. Saying hello…'), onMsg: (m, l) => this.hostMsg(m, l), onClose: l => this.gone(l) });
    this.links.push(L); return await L.offer();
  }
  async acceptReply(code) {
    const L = this.pending; if (!L || L.closed) throw new Error('Make your code first'); await L.accept(code); L.tried = true; this.say('host', 'busy', 'Linking to your friend…');
    setTimeout(() => { if (!L.closed && !L.name) L.close(); }, 25000);   // never linked: give up and say so
  }
  // Start over: forget a half-made code
  dropPending() { const L = this.pending; this.pending = null; if (L && !L.name) { this.links = this.links.filter(x => x !== L); L.onClose = null; L.close(); } if (this.role === 'host' && !this.links.length) this.role = null; this.status = null; }
  // Build 283: looks. Nobody shares one: a look someone else wears is skipped
  get mySlot() { return this.role === 'guest' ? this.slot : 0; }
  get myLook() { return this.role === 'guest' ? this.look : playerLook(); }
  takenLooks(but) { return new Set(this.roster().filter(p => p.slot !== but).map(p => p.look)); }
  freeLook(want, slot) { const T = this.takenLooks(slot); for (let n = 0; n < LOOK_COUNT; n++) { const k = ((want | 0) + n) % LOOK_COUNT; if (!T.has(k)) return k; } return 0; }
  cycleLook(d) { const T = this.takenLooks(this.mySlot); let k = this.myLook; for (let n = 0; n < LOOK_COUNT; n++) { k = (k + d + LOOK_COUNT) % LOOK_COUNT; if (!T.has(k)) break; } this.setLook(k); }
  setLook(k) {
    try { localStorage.setItem(LOOK_KEY, String(k)); } catch {}
    if (this.role === 'guest') { this.look = k; if (!this.own) setPlayerLook(k); this.links[0]?.send({ t: 'look', look: k }); this.redraw(); }
    else { setPlayerLook(k); if (this.role === 'host') this.sendLobby(); else this.redraw(); }
  }
  freeSlot() { for (let k = 1; k < this.max; k++) if (!this.guests.some(l => l.slot === k)) return k; return -1; }
  hostMsg(m, l) {
    if (m.t === 'me' && l.name) { const P = this.peers.get(l.slot); if (P) { P.tx = m.x; P.ty = m.y; P.dir = m.dir || P.dir; P.moving = !!m.moving; if (!P.seen) { P.seen = true; P.x = m.x; P.y = m.y; } } return; }
    if (m.t === 'look' && l.name) { const k = this.freeLook(m.look, l.slot); if (k === (m.look | 0) % LOOK_COUNT) { l.look = k; const P = this.peers.get(l.slot); if (P) P.look = k; } this.sendLobby(); return; }   // taken already: the lobby puts them right
    if (m.t !== 'hello' || l.name) return;
    if (m.build !== CONFIG.build) { l.send({ t: 'old', build: CONFIG.build }); l.old = true; setTimeout(() => l.close(), 300); this.say('host', 'fail', `${m.name || 'Your friend'} has a different version of the game (build ${m.build}, yours is ${CONFIG.build}). Both refresh the page, then swap codes again.`); return; }
    const slot = this.freeSlot(); if (slot < 0) { l.send({ t: 'full', max: this.max }); l.old = true; setTimeout(() => l.close(), 300); return; }
    l.look = this.freeLook(m.look, slot); l.name = String(m.name || 'Guest').slice(0, 14); l.slot = slot; if (this.pending === l) this.pending = null;
    this.peers.set(slot, { slot, name: l.name, look: l.look, x: 0, y: 0, tx: 0, ty: 0, dir: 'down', moving: false, walkT: 0, seen: false });
    l.send({ t: 'welcome', host: this.game.state.player.name || 'Host', build: CONFIG.build, slot, look: l.look });
    this.sendLobby();
    if (this.phase === 'play') { l.send({ t: 'start', fresh: false }); this.sendFarm(true); }
    this.ui.toast(`${l.name} joined`); this.say('host', 'ok', `Linked: ${l.name} is in`); this.game.sound.play('ui');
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
    if (this.pick === 'new' || !g.title?.hasSave) { this.fresh = true; g.startNewFarm(name || g.state.player.name || 'Farmer'); } else g.continueFarm();
    this.ui.closePanel();
  }
  // every frame: the host sends where everyone is often and the whole farm now and then; a guest sends where they are
  tick(now, dt = 0) {
    this.glide(dt);
    if (this.role === 'host') {
      const G = this.guests; if (!G.length) { this.sentPhase = this.phase; return; }
      const ph = this.phase;
      if (ph !== this.sentPhase) { this.sentPhase = ph; this.sendLobby(); if (ph === 'play') { for (const l of G) l.send({ t: 'start', fresh: this.fresh }); this.fresh = false; this.sendFarm(true); } }
      if (ph !== 'play') return;
      { const s = this.game.state, F = s.forklift, sig = `${!!F?.mounted}|${F?.crates?.length || 0}|${!!F?.thing}|${!!s.barrow?.held}|${s.carrying || ''}`;   // Build 282: the host gets on the forklift, takes the barrow, lifts something: guests see it now, not at the next copy
        if (sig !== this.poseSig && now - (this.lastPose || 0) > 250) { this.poseSig = sig; this.lastPose = now; this.sendFarm(true); } }
      if (now - this.lastMe >= ME_EVERY) { this.lastMe = now; const g = this.game, p = g.state.player, a = g.action, ps = [{ slot: 0, name: p.name || 'Host', look: playerLook(), x: +p.x.toFixed(3), y: +p.y.toFixed(3), dir: p.dir, moving: !!g.moving, away: !!g.state.market?.at || !!g.trip, sel: g.selected, act: a ? { type: a.type, t: +a.t.toFixed(2), dur: a.dur, slot: a.slot, x: a.x, y: a.y } : null }];
        for (const l of G) { const P = this.peers.get(l.slot); if (P?.seen) ps.push({ slot: l.slot, name: l.name, look: l.look, x: P.tx, y: P.ty, dir: P.dir, moving: P.moving }); }
        for (const l of G) l.send({ t: 'all', ps }); }
      if (now - this.lastFarm >= FARM_EVERY) this.sendFarm();
    } else if (this.visiting && now - this.lastMe >= ME_EVERY) {
      this.lastMe = now; const g = this.game, p = g.state.player; this.links[0]?.send({ t: 'me', x: +p.x.toFixed(3), y: +p.y.toFixed(3), dir: p.dir, moving: !!g.moving });
    }
  }
  async sendFarm(now = false) {
    if (this.packing || (!now && this.guests.every(l => l.busy))) return; this.packing = true; this.lastFarm = performance.now();
    try { const p = await packFarm(serialize(this.game.state)); for (const l of this.guests) if (!l.busy || now) l.send({ t: 'farm', p }); } catch {} finally { this.packing = false; }
  }
  // the others ease towards where they were last said to be, and their feet move while they do
  glide(dt) {
    for (const P of this.peers.values()) {
      if (!P.seen) continue; const dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy);
      if (d > 3) { P.x = P.tx; P.y = P.ty; } else { const k = Math.min(1, dt * 14); P.x += dx * k; P.y += dy * k; }
      if (P.moving) P.walkT += dt; else P.walkT = 0;
    }
  }
  // who to draw on this screen: the others on the farm with you
  others() { if (this.role !== 'host' && !this.visiting) return []; return [...this.peers.values()].filter(P => P.seen && !P.away); }
  gone(l) {
    this.links = this.links.filter(x => x !== l); if (this.pending === l) this.pending = null;
    if (l.tried && !l.name && !l.old) this.say('host', 'fail', NO_LINK);   // the reply was pasted but the link never opened
    if (l.name) { this.peers.delete(l.slot); this.ui.toast(`${l.name} left`); this.sendLobby(); }
    if (!this.links.length && this.role === 'host') this.role = null; this.redraw();
  }
  stopSharing() { const n = this.guests.length; this.hush(); this.pending = null; this.role = null; this.status = null; this.peers.clear(); if (n) this.ui.toast('The game is closed: your friends are back on their own farms'); this.redraw(); }

  // ---------- a guest ----------
  async join(code) {
    if (this.role === 'host' && this.guests.length) throw new Error('Friends are in your game: close it first');
    this.hush(); this.role = 'joining'; this.status = null; this.lobby = null; this.peers.clear(); this.myName = this.game.state.player.name || 'Guest';
    const L = new Link({ onOpen: l => { l.send({ t: 'hello', name: this.myName, build: CONFIG.build, look: playerLook() }); this.say('guest', 'busy', 'Linked. Saying hello…'); }, onMsg: m => this.guestMsg(m), onClose: () => this.lost(),
      onState: st => { if (st === 'connecting') this.say('guest', 'busy', 'The host pasted your reply. Linking…'); } });
    this.links.push(L); const reply = await L.answer(code); this.say('guest', 'wait', 'Waiting for the host to paste your reply. It keeps: no rush.'); return reply;
  }
  async guestMsg(m) {
    if (m.t === 'welcome') { this.host = m.host || 'the host'; this.slot = m.slot || 1; this.look = m.look | 0; this.role = 'guest'; this.say('guest', 'ok', `Linked to ${this.host}'s game`); return; }
    if (m.t === 'old') { this.old = m.build; return; }
    if (m.t === 'full') { this.full = m.max; return; }
    if (m.t === 'lobby') { this.lobby = m; { const mine = (m.players || []).find(q => q.slot === this.slot); if (mine) this.look = mine.look | 0; } if (m.phase === 'lobby' && this.own) this.backToLobby(); this.redraw(); return; }
    if (m.t === 'start') { this.fresh = !!m.fresh; return; }
    if (m.t === 'all') { const seen = new Set(); for (const q of m.ps || []) { if (q.slot === this.slot) continue; seen.add(q.slot); let P = this.peers.get(q.slot); if (!P) this.peers.set(q.slot, P = { slot: q.slot, x: q.x, y: q.y, walkT: 0, seen: true }); const was = P.away; Object.assign(P, { name: q.name, look: q.look | 0, tx: q.x, ty: q.y, dir: q.dir, moving: !!q.moving, away: !!q.away, sel: q.sel || 0, act: q.act || null });
        if (this.visiting && was !== undefined && was !== P.away) this.ui.toast(P.away ? `${q.name} went down the track to the market` : `${q.name} is back on the farm`); }
      for (const k of [...this.peers.keys()]) if (!seen.has(k)) this.peers.delete(k); return; }
    if (m.t !== 'farm' || this.role !== 'guest') return;
    let json, st; try { json = await unpackFarm(m.p); st = deserialize(json); } catch { return; }
    const g = this.game, first = !this.own;
    if (first) {
      if (!g.title && !g.demo) g.save(); this.own = { state: g.state, title: g.title };
      const [dx, dy] = SPOTS[this.slot % SPOTS.length]; this.me = { ...st.player, name: this.myName, x: PLAYER_START.x + dx, y: PLAYER_START.y + dy, dir: 'down', sit: null }; this.mine = freshOwn(); this.game.selected = 0;
      g.title = null; this.ui.hideTitle?.(); this.ui.closePanel(); this.ui.setGuest?.(true);
    }
    this.hostOwn = {}; for (const k of OWN_KEYS) { this.hostOwn[k] = st[k]; st[k] = this.mine[k]; }   // Build 282: your own pockets and needs, not a copy of the host's
    st.player = this.me; if (st.market) { st.market.at = null; st.market.room = null; }   // a guest stays on the farm: the square and its rooms come later
    g.state = st;
    if (first) { if (this.fresh) g.startArrival(); else this.ui.toast(`On ${this.host}'s farm. WASD walks. Working it together comes next.`); g.last = performance.now(); }
    this.ui.renderHotbar?.(); this.ui.coopBanner?.();
    if (performance.now() - this.lastBackup > BACKUP_EVERY || first) { this.lastBackup = performance.now(); try { localStorage.setItem(COOP_BACKUP_KEY, JSON.stringify({ host: this.host, at: Date.now(), save: json })); } catch {} }
  }
  // back to your own farm (or title), the link kept or not
  restoreOwn() {
    const g = this.game; if (!this.own) return; g.intro = null; g.arrive = null; this.ui.caption?.(''); this.ui.hideSkip?.();
    g.state = this.own.state; g.title = this.own.title; this.own = null; this.me = null; this.mine = null; this.hostOwn = null; g.selected = 0; this.ui.setGuest?.(false); this.ui.renderHotbar?.();
  }
  // the host went back to the title: back to the lobby, still linked
  backToLobby() { const g = this.game; this.restoreOwn(); this.peers.clear(); if (!g.title) g.title = { hasSave: true }; this.ui.showTitle(); this.ui.openCoop(); }
  leave(msg = '') {
    const wasTitle = !!this.own?.title; this.hush(); this.pending = null; this.restoreOwn(); if (wasTitle) this.ui.showTitle();
    this.role = null; this.host = ''; this.status = null; this.lobby = null; this.peers.clear(); this.ui.closePanel(); this.ui.coopBanner?.(); if (msg) this.ui.toast(msg);
  }
  lost() {
    if (this.own) return this.leave(`The link to ${this.host} closed. Their farm is saved on their computer; you are back on your own.`);
    if (this.role !== 'joining' && this.role !== 'guest') return;   // not in a game yet: say why on the panel, which stays open
    const old = this.old, full = this.full, was = this.role === 'guest' ? this.host : ''; this.old = null; this.full = null; this.hush(); this.role = null; this.lobby = null; this.peers.clear();
    this.say('guest', 'fail', old ? `The host has a different version of the game (build ${old}, yours is ${CONFIG.build}). Both refresh the page, then swap codes again.` : full ? `That game is full: ${full} players at most.` : was ? `${was} closed the game.` : NO_LINK);
    if (this.ui.openPanel?.key !== 'coop') this.ui.toast('The co-op link closed. Open Co-op to see why');
  }
}
// the guest's copy of the shared farm, if the host's is ever lost: { host, at, save }
export const coopBackup = () => { try { return JSON.parse(localStorage.getItem(COOP_BACKUP_KEY)); } catch { return null; } };

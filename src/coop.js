// Build 279: co-op, the game's side of it. The host's tab runs the farm as always and sends it to each guest: the whole farm
// every two seconds (packed small), and where the farmer is fifteen times a second so the guest's view moves smoothly.
// A guest watches; nothing they do changes the farm yet. Their own farm stays saved and untouched in their browser, and
// they keep a copy of the shared farm in case the host's computer is lost.
import { Link, packFarm, unpackFarm } from './net.js';
import { serialize, deserialize } from './save.js';
import { CONFIG } from './config.js';

export const COOP_BACKUP_KEY = 'farm-coop-backup';
const NO_LINK = 'Could not reach the other device. Check you are both on the same Wi-Fi, and turn off any VPN on both. Then the host makes a new code and you swap again.';
const FARM_EVERY = 2000, ME_EVERY = 66, BACKUP_EVERY = 30000;

export class Coop {
  constructor(game) { this.game = game; this.role = null; this.links = []; this.pending = null; this.host = ''; this.lastFarm = 0; this.lastMe = 0; this.lastBackup = 0; this.packing = false; this.watch = null; this.own = null; this.status = null; }
  // Build 280: how the link is going, for the Co-op panel: who ('host' or 'guest'), kind ('wait', 'busy', 'ok', 'fail') and words
  // close every link on purpose: no "the link closed" messages for it
  hush() { const ls = this.links; this.links = []; for (const l of ls) { l.onClose = null; l.close(); } }
  say(who, kind, text) { this.status = kind ? { who, kind, text } : null; if (this.ui.openPanel?.key === 'coop') this.ui.refresh(); }
  get ui() { return this.game.ui; }
  get guests() { return this.links.filter(l => l.state === 'open'); }
  get watching() { return this.role === 'guest' && !!this.own; }

  // ---------- the host ----------
  async invite() {
    if (this.role === 'guest') throw new Error('Leave the farm you are watching first');
    this.role = 'host'; if (this.pending && this.pending.state !== 'open') this.pending.close(); this.status = null;
    const L = this.pending = new Link({ onOpen: () => this.say('host', 'busy', 'Linked. Sending your farm…'), onMsg: (m, l) => this.hostMsg(m, l), onClose: l => this.gone(l) });
    this.links.push(L); return await L.offer();
  }
  async acceptReply(code) {
    const L = this.pending; if (!L || L.closed) throw new Error('Make your code first'); await L.accept(code); L.tried = true; this.say('host', 'busy', 'Linking to your friend…');
    setTimeout(() => { if (!L.closed && !L.name) L.close(); }, 25000);   // never linked: give up and say so
  }
  hostMsg(m, l) {
    if (m.t !== 'hello') return;
    if (m.build !== CONFIG.build) { l.send({ t: 'old', build: CONFIG.build }); l.old = true; setTimeout(() => l.close(), 300); this.say('host', 'fail', `${m.name || 'Your friend'} has a different version of the game (build ${m.build}, yours is ${CONFIG.build}). Both refresh the page, then swap codes again.`); return; }
    l.name = (m.name || 'Guest').slice(0, 14); if (this.pending === l) this.pending = null;
    l.send({ t: 'welcome', host: this.game.state.player.name || 'Host', build: CONFIG.build }); this.sendFarm(true);
    this.ui.toast(`${l.name} is watching your farm`); this.say('host', 'ok', `Linked: ${l.name} is watching your farm`); this.game.sound.play('ui'); this.ui.coopBanner(); if (this.ui.openPanel?.key === 'coop') this.ui.refresh();
  }
  // every frame on the host: where you are often, the whole farm now and then
  tick(now) {
    if (this.role !== 'host' || !this.guests.length) return;
    const p = this.game.state.player;
    if (now - this.lastMe >= ME_EVERY) { this.lastMe = now; for (const l of this.guests) l.send({ t: 'me', x: +p.x.toFixed(3), y: +p.y.toFixed(3), dir: p.dir, moving: !!this.game.moving }); }
    if (now - this.lastFarm >= FARM_EVERY) this.sendFarm();
  }
  async sendFarm(now = false) {
    if (this.packing || (!now && this.guests.every(l => l.busy))) return; this.packing = true; this.lastFarm = performance.now();
    try { const p = await packFarm(serialize(this.game.state)); for (const l of this.guests) if (!l.busy || now) l.send({ t: 'farm', p }); } catch {} finally { this.packing = false; }
  }

  // ---------- a guest ----------
  async join(code) {
    if (this.role === 'host' && this.guests.length) throw new Error('Friends are watching your farm: stop sharing it first');
    this.hush(); this.role = 'joining'; this.status = null;
    const L = new Link({ onOpen: l => { l.send({ t: 'hello', name: this.game.state.player.name || 'Guest', build: CONFIG.build }); this.say('guest', 'busy', 'Linked. Their farm is on its way…'); }, onMsg: m => this.guestMsg(m), onClose: () => this.lost(),
      onState: st => { if (st === 'connecting') this.say('guest', 'busy', 'The host pasted your reply. Linking…'); } });
    this.links.push(L); const reply = await L.answer(code); this.say('guest', 'wait', 'Waiting for the host to paste your reply. It keeps: no rush.'); return reply;
  }
  async guestMsg(m) {
    if (m.t === 'welcome') { this.host = m.host || 'the host'; return; }
    if (m.t === 'old') { this.old = m.build; return; }
    if (m.t === 'me') { this.watch = m; return; }
    if (m.t !== 'farm') return;
    let json, st; try { json = await unpackFarm(m.p); st = deserialize(json); } catch { return; }
    const g = this.game, first = !this.own;
    if (first) { if (!g.title && !g.demo) g.save(); this.own = { state: g.state, title: g.title }; g.title = null; this.ui.hideTitle?.(); this.ui.closePanel(); this.role = 'guest'; this.ui.toast(`Watching ${this.host}'s farm`); }
    const was = g.state.player; g.state = st; if (!first && this.watch) { st.player.x = was.x; st.player.y = was.y; }   // keep the view where it was: the next position update moves it on smoothly
    this.ui.renderHotbar?.(); this.ui.coopBanner?.();
    if (performance.now() - this.lastBackup > BACKUP_EVERY || first) { this.lastBackup = performance.now(); try { localStorage.setItem(COOP_BACKUP_KEY, JSON.stringify({ host: this.host, at: Date.now(), save: json })); } catch {} }
  }
  // the guest's view: the host's farmer glides to where the host says it is
  follow(dt) {
    const p = this.game.state.player, w = this.watch; if (!w) { this.game.moving = false; return; }
    const dx = w.x - p.x, dy = w.y - p.y, d = Math.hypot(dx, dy);
    if (d > 3) { p.x = w.x; p.y = w.y; } else { const k = Math.min(1, dt * 14); p.x += dx * k; p.y += dy * k; }
    p.dir = w.dir || p.dir; this.game.moving = !!w.moving; if (w.moving) this.game.walkT += dt;
  }
  leave(msg = '') {
    const g = this.game; this.hush(); this.pending = null;
    if (this.own) { g.state = this.own.state; g.title = this.own.title; this.own = null; if (g.title) this.ui.showTitle(); }
    this.role = null; this.watch = null; this.host = ''; this.status = null; this.ui.closePanel(); this.ui.coopBanner?.(); this.ui.renderHotbar?.(); if (msg) this.ui.toast(msg);
  }
  lost() {
    if (this.own) return this.leave(`The link to ${this.host} closed. Their farm is saved on their computer; you are back on your own.`);
    if (this.role !== 'joining') return;   // never linked: say why on the panel, which stays open
    const old = this.old; this.old = null; this.hush(); this.role = null;
    this.say('guest', 'fail', old ? `The host has a different version of the game (build ${old}, yours is ${CONFIG.build}). Both refresh the page, then swap codes again.` : NO_LINK);
    if (this.ui.openPanel?.key !== 'coop') this.ui.toast('The co-op link could not be made. Open Co-op to see why');
  }
  gone(l) {
    this.links = this.links.filter(x => x !== l); if (this.pending === l) this.pending = null;
    if (l.tried && !l.name && !l.old) this.say('host', 'fail', NO_LINK);   // the reply was pasted but the link never opened
    if (l.name) this.ui.toast(`${l.name} left`); if (!this.links.length && this.role === 'host') this.role = null; this.ui.coopBanner(); if (this.ui.openPanel?.key === 'coop') this.ui.refresh();
  }
  stopSharing() { const n = this.guests.length; this.hush(); this.pending = null; this.role = null; this.status = null; if (n) this.ui.toast('Stopped sharing your farm'); this.ui.coopBanner(); }
}
// the guest's copy of the shared farm, if the host's is ever lost: { host, at, save }
export const coopBackup = () => { try { return JSON.parse(localStorage.getItem(COOP_BACKUP_KEY)); } catch { return null; } };

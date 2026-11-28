// Build 279: co-op, the game's side of it. The host's tab runs the farm as always and sends it to each guest: the whole farm
// every two seconds (packed small), and where the farmer is fifteen times a second so the guest's view moves smoothly.
// A guest watches; nothing they do changes the farm yet. Their own farm stays saved and untouched in their browser, and
// they keep a copy of the shared farm in case the host's computer is lost.
import { Link, packFarm, unpackFarm } from './net.js';
import { serialize, deserialize } from './save.js';
import { CONFIG } from './config.js';

export const COOP_BACKUP_KEY = 'farm-coop-backup';
const FARM_EVERY = 2000, ME_EVERY = 66, BACKUP_EVERY = 30000;

export class Coop {
  constructor(game) { this.game = game; this.role = null; this.links = []; this.pending = null; this.host = ''; this.lastFarm = 0; this.lastMe = 0; this.lastBackup = 0; this.packing = false; this.watch = null; this.own = null; }
  get ui() { return this.game.ui; }
  get guests() { return this.links.filter(l => l.state === 'open'); }
  get watching() { return this.role === 'guest' && !!this.own; }

  // ---------- the host ----------
  async invite() {
    if (this.role === 'guest') throw new Error('Leave the farm you are watching first');
    this.role = 'host'; if (this.pending && this.pending.state !== 'open') this.pending.close();
    const L = this.pending = new Link({ onOpen: () => {}, onMsg: (m, l) => this.hostMsg(m, l), onClose: l => this.gone(l) });
    this.links.push(L); return await L.offer();
  }
  async acceptReply(code) { if (!this.pending) throw new Error('Make your code first'); await this.pending.accept(code); }
  hostMsg(m, l) {
    if (m.t !== 'hello') return;
    if (m.build !== CONFIG.build) { l.send({ t: 'old', build: CONFIG.build }); setTimeout(() => l.close(), 300); this.ui.toast(`${m.name || 'Your friend'} has a different version of the game: both refresh the page, then swap codes again`); return; }
    l.name = (m.name || 'Guest').slice(0, 14); if (this.pending === l) this.pending = null;
    l.send({ t: 'welcome', host: this.game.state.player.name || 'Host', build: CONFIG.build }); this.sendFarm(true);
    this.ui.toast(`${l.name} is watching your farm`); this.game.sound.play('ui'); this.ui.coopBanner(); if (this.ui.openPanel?.key === 'coop') this.ui.refresh();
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
    for (const l of this.links) l.close(); this.links = []; this.role = 'joining';
    const L = new Link({ onOpen: l => l.send({ t: 'hello', name: this.game.state.player.name || 'Guest', build: CONFIG.build }), onMsg: m => this.guestMsg(m), onClose: () => this.lost() });
    this.links.push(L); return await L.answer(code);
  }
  async guestMsg(m) {
    if (m.t === 'welcome') { this.host = m.host || 'the host'; return; }
    if (m.t === 'old') { this.ui.toast('The host has a different version of the game: both refresh the page, then swap codes again'); return; }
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
    const g = this.game; for (const l of this.links) l.close(); this.links = []; this.pending = null;
    if (this.own) { g.state = this.own.state; g.title = this.own.title; this.own = null; if (g.title) this.ui.showTitle(); }
    this.role = null; this.watch = null; this.host = ''; this.ui.closePanel(); this.ui.coopBanner?.(); this.ui.renderHotbar?.(); if (msg) this.ui.toast(msg);
  }
  lost() { if (this.role === 'guest' || this.role === 'joining') this.leave(this.own ? `The link to ${this.host} closed. Their farm is saved on their computer; you are back on your own.` : 'The link closed before it opened. Swap codes again'); }
  gone(l) {
    this.links = this.links.filter(x => x !== l); if (this.pending === l) this.pending = null;
    if (l.name) this.ui.toast(`${l.name} left`); if (!this.links.length && this.role === 'host') this.role = null; this.ui.coopBanner(); if (this.ui.openPanel?.key === 'coop') this.ui.refresh();
  }
  stopSharing() { const n = this.guests.length; for (const l of [...this.links]) l.close(); this.links = []; this.pending = null; this.role = null; if (n) this.ui.toast('Stopped sharing your farm'); this.ui.coopBanner(); }
}
// the guest's copy of the shared farm, if the host's is ever lost: { host, at, save }
export const coopBackup = () => { try { return JSON.parse(localStorage.getItem(COOP_BACKUP_KEY)); } catch { return null; } };

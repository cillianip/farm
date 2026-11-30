// Save/load to localStorage with export/import, plus offline progress from the saved timestamp.
import { CONFIG } from './config.js';
import { advance, gameMinutesPerRealSecond, migrate } from './sim.js';

export const SAVE_KEY = 'farm-save-v1';
// Build 102, the game is public: an update must never lose a farm. The save as it was before an update is copied to
// BACKUP_KEY; a save this build cannot open is moved to RESCUE_KEY untouched and a fresh farm starts beside it.
export const BACKUP_KEY = 'farm-save-before-update', RESCUE_KEY = 'farm-save-rescued';

export function serialize(state) {
  return JSON.stringify({ ...state, savedAt: Date.now() });
}
export function deserialize(json) {
  const s = JSON.parse(json);
  if (!s || s.version !== 1 || !s.world || !s.species) throw new Error('Not a farm save');
  return s;
}
// Open a save text the way the game does: check it, bring it up to this build, and only then run the time it was away
// (the catch-up runs this build's rules, so it needs the upgraded farm). Throws if it cannot.
export function openSave(json, nowReal = Date.now()) {
  const s = deserialize(json);
  if (s.layout !== CONFIG.layout) throw new Error(`made for map layout ${s.layout}, this game has ${CONFIG.layout}`);
  const from = s.build || 0;
  migrate(s);
  const { hours } = applyOffline(s, nowReal);
  s.build = CONFIG.build;
  return { state: s, hours, from };
}
// Apply the time that passed while the game was closed. Returns the game hours simulated.
export function applyOffline(state, nowReal = Date.now()) {
  const elapsed = Math.max(0, (nowReal - (state.savedAt || nowReal)) / 1000);
  const maxReal = CONFIG.time.offlineMaxHours * 60 / gameMinutesPerRealSecond();
  const realSeconds = Math.min(elapsed, maxReal);
  if (realSeconds < 5) return { hours: 0, events: [] };
  const events = advance(state, realSeconds);
  return { hours: realSeconds * gameMinutesPerRealSecond() / 60, events };
}
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
// Build 313: two save slots. The first keeps the old key, so every farm saved before is slot 1; which one you play is
// kept in the browser too. A farm put aside by a new one before this build (the hidden backup) moves into slot 2 if
// that is free, so it shows on the title instead of only in Settings.
export const SLOTS = 2, SLOT_KEYS = [SAVE_KEY, 'farm-save-v1-slot2'], ACTIVE_KEY = 'farm-slot';
export const activeSlot = () => { const i = +get(ACTIVE_KEY) || 0; return i >= 0 && i < SLOTS ? i : 0; };
export const setActiveSlot = i => set(ACTIVE_KEY, String(i));
export const slotRaw = i => get(SLOT_KEYS[i]);
export function slotFarm(i) { const raw = slotRaw(i); if (!raw) return null; try { return deserialize(raw); } catch { return { broken: true }; } }
export function adoptAside() {
  if (slotRaw(1)) return false; let b; try { b = JSON.parse(get(BACKUP_KEY)); } catch { return false; }
  if (!b?.save || b.build !== 'new farm' || b.save === slotRaw(0)) return false;
  try { deserialize(b.save); } catch { return false; }
  return set(SLOT_KEYS[1], b.save);
}
// a save text checked and opened into a slot (Settings' import): the slot's old farm goes to the backup first
export function putInSlot(i, json) { const r = openSave(json); setAside('replaced', i); set(SLOT_KEYS[i], serialize(r.state)); return r; }
export function saveLocal(state) { try { localStorage.setItem(SLOT_KEYS[activeSlot()], serialize(state)); return true; } catch { return false; } }
// The game's start-up load. Returns null (no save), { state, hours, from } or { rescued: message }.
export function loadLocal(nowReal = Date.now(), slot = activeSlot()) {
  const raw = get(SLOT_KEYS[slot]); if (!raw) return null;
  try {
    const r = openSave(raw, nowReal);
    if (r.from !== CONFIG.build) set(BACKUP_KEY, JSON.stringify({ build: r.from, at: Date.now(), save: raw }));
    return r;
  } catch (e) {
    const msg = String(e?.message || e);
    set(RESCUE_KEY, JSON.stringify({ build: CONFIG.build, at: Date.now(), error: msg, save: raw }));
    try { console.error('Save could not be opened, kept under ' + RESCUE_KEY, e); } catch {}
    return { rescued: msg };
  }
}
// Starting a new farm over an old one (Build 117): the old save goes to the backup first, so Settings can still show it
// (Build 313: only when a farm is replaced after the warning; a new farm in a free slot touches nothing)
export function setAside(reason = 'new farm', slot = activeSlot()) { const raw = get(SLOT_KEYS[slot]); if (raw) set(BACKUP_KEY, JSON.stringify({ build: reason, at: Date.now(), save: raw })); }
export const savedCopy = which => { try { return JSON.parse(get(which === 'rescue' ? RESCUE_KEY : BACKUP_KEY)); } catch { return null; } };
export const dropRescue = () => { try { localStorage.removeItem(RESCUE_KEY); } catch {} };
export function clearLocal(slot = activeSlot()) { try { localStorage.removeItem(SLOT_KEYS[slot]); } catch {} }

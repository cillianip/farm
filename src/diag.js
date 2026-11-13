// Diagnostics (Build 152): errors and lag spikes, recorded with what was going on, kept in the browser so a player can
// copy a report from Settings. Errors are counted, not repeated; spikes are frames that took far longer than they should.
import { CONFIG } from './config.js';
const KEY = 'farm-diag';
let diag = null, dirty = false, lastWrite = 0;
function load() { if (diag) return diag; try { diag = JSON.parse(localStorage.getItem(KEY)) || null; } catch { diag = null; } if (!diag || !diag.errors) diag = { errors: [], spikes: [] }; return diag; }
function flush(force = false) { const now = performance.now(); if (!dirty || (!force && now - lastWrite < 5000)) return; try { localStorage.setItem(KEY, JSON.stringify(diag)); } catch {} dirty = false; lastWrite = now; }
// An error: returns true the first time this one is seen (so the game can say so once)
export function logError(e, where = '') {
  const d = load(), msg = String(e?.message || e).slice(0, 300), stack = String(e?.stack || '').split('\n').slice(0, 6).join('\n');
  const known = d.errors.find(x => x.msg === msg);
  if (known) { known.count++; known.last = Date.now(); dirty = true; flush(); return false; }
  d.errors.push({ msg, stack, where, build: CONFIG.build, first: Date.now(), last: Date.now(), count: 1 }); if (d.errors.length > 20) d.errors.shift();
  dirty = true; flush(true); try { console.error(e); } catch {} return true;
}
// A slow frame: how long, how long the update and the drawing took, and where you were
export function logSpike(ms, upd, ren, where) {
  const d = load(); d.spikes.push({ ms: Math.round(ms), upd: Math.round(upd), ren: Math.round(ren), where, at: Date.now() }); if (d.spikes.length > 40) d.spikes.shift();
  dirty = true; flush();
}
export const report = () => { flush(true); const d = load(); return JSON.stringify({ build: CONFIG.build, browser: navigator.userAgent, screen: `${innerWidth}×${innerHeight} @${devicePixelRatio}`, errors: d.errors, spikes: d.spikes.slice(-25) }, null, 1); };
export function clearDiag() { diag = { errors: [], spikes: [] }; dirty = true; flush(true); }

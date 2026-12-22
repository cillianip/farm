// Build 659: the game's side of the code server (worker/src/index.js): a note posted for six letters, a note fetched by them,
// the reply each way, and the list of servers a browser finds its public address by. CONFIG.coop.server is the Worker's
// address; empty, the Co-op panel offers only the paste way (one Wi-Fi), as before.
import { CONFIG } from './config.js';

export const hasRelay = () => !!CONFIG.coop.server;
export const tidyCode = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6);
const NO_SERVER = 'Could not reach the farm\'s code server. Check your internet; on the same Wi-Fi the paste way works without it';
async function call(path, body) {
  let r; try { r = await fetch(CONFIG.coop.server.replace(/\/$/, '') + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined); } catch { throw new Error(NO_SERVER); }
  let d = null; try { d = await r.json(); } catch {}
  if (!r.ok) { const e = new Error(d?.error || NO_SERVER); e.status = r.status; throw e; }
  return d || {};
}
export const relay = {
  ice: async () => { try { return (await call('/ice')).iceServers || []; } catch { return [{ urls: 'stun:stun.cloudflare.com:3478' }]; } },   // no word from the server: a free STUN server will do
  offer: sdp => call('/offer', { sdp }).then(d => d.code),
  getOffer: code => call(`/offer/${code}`).then(d => d.sdp),
  answer: (code, sdp) => call(`/answer/${code}`, { sdp }),
  getAnswer: async code => { try { return (await call(`/answer/${code}`)).sdp || null; } catch (e) { if (e.status === 404) return null; throw e; } },   // null: not yet
};

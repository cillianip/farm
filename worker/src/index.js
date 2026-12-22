// Build 659: the farm's code server. Co-op over the internet needs one thing a browser cannot do by itself: hand its
// connection note (where it can be reached, a login pair, a security key) to a friend it has no link to yet. Until now the
// two of you copied those notes to each other by hand, which worked on one Wi-Fi only, since the notes named home
// addresses. This Worker is the postbox: the host posts its note and gets six letters back; the friend types the letters,
// fetches the note, posts a reply; the host, asking every couple of seconds, picks the reply up. Then the two browsers
// connect to each other directly (WebRTC, a STUN server having told each its public address) and the farm never passes
// through here. Each code lives in a Durable Object (strongly consistent: a note written here is read anywhere at once)
// and is wiped by an alarm after ten minutes.
//
// Doors (JSON in and out, only from the game's own address):
//   POST /offer          { sdp }  →  { code }            the host's note; a fresh six-letter code
//   GET  /offer/CODE              →  { sdp } or 404      the friend fetches the host's note
//   POST /answer/CODE    { sdp }  →  { ok }              the friend's reply
//   GET  /answer/CODE             →  { sdp } or 404      the host asks for the reply
//   GET  /ice                     →  { iceServers, turn } the servers to find a public address by: STUN, or TURN when the secrets are set

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';   // no I or O: nothing to mistake for a 1 or a 0
export const CODE_LEN = 6, TTL_MS = 10 * 60 * 1000, MAX_SDP = 20000;
export const STUN = { urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] };
const secureRnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
export const makeCode = (rnd = secureRnd) => { let s = ''; for (let i = 0; i < CODE_LEN; i++) s += LETTERS[Math.floor(rnd() * LETTERS.length)]; return s; };
export const parseCode = s => { const c = String(s || '').toUpperCase().replace(/[^A-Z]/g, ''); return c.length === CODE_LEN && [...c].every(ch => LETTERS.includes(ch)) ? c : null; };
// who may knock: the game where it is published, and a game served at home (localhost or a home address, any port)
const HOME = /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/;
export const okOrigin = o => o === 'https://cillianip.github.io' || HOME.test(o || '');

const cors = origin => ({ 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin', 'Cache-Control': 'no-store' });
const json = (obj, status, origin) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...(origin ? cors(origin) : {}) } });
const room = (env, code) => env.ROOMS.get(env.ROOMS.idFromName(code));
const put = (env, code, what, sdp) => room(env, code).fetch(`https://room/${what}`, { method: 'PUT', body: JSON.stringify({ sdp }) });

// the servers a browser asks for its public address: free STUN, or Cloudflare's TURN relay for a day when the secrets are set
export async function ice(env) {
  if (!env.TURN_KEY_ID || !env.TURN_TOKEN) return { iceServers: [STUN], turn: false };
  try {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, { method: 'POST', headers: { Authorization: `Bearer ${env.TURN_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ ttl: 86400 }) });
    if (!r.ok) return { iceServers: [STUN], turn: false };
    const d = await r.json(), got = d.iceServers ? (Array.isArray(d.iceServers) ? d.iceServers : [d.iceServers]) : [];
    return got.length ? { iceServers: [STUN, ...got], turn: true } : { iceServers: [STUN], turn: false };
  } catch { return { iceServers: [STUN], turn: false }; }
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    if (!okOrigin(origin)) return json({ error: 'This server only answers the farm' }, 403, '');
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (env.LIMIT) { const { success } = await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') || 'none' }); if (!success) return json({ error: 'Too many tries from here. Wait a moment' }, 429, origin); }
    const m = new URL(req.url).pathname.match(/^\/(offer|answer|ice)(?:\/([A-Za-z0-9]*))?\/?$/);
    if (!m) return json({ error: 'No such door' }, 404, origin);
    const [, what, codeIn] = m;
    if (what === 'ice') return req.method === 'GET' ? json(await ice(env), 200, origin) : json({ error: 'No such door' }, 404, origin);
    const readSdp = async () => { const b = await req.json().catch(() => null), sdp = b?.sdp; if (typeof sdp !== 'string' || !sdp.startsWith('v=0') || sdp.length > MAX_SDP) throw 400; return sdp; };
    try {
      if (what === 'offer' && req.method === 'POST' && !codeIn) {
        const sdp = await readSdp();
        for (let i = 0; i < 8; i++) { const code = makeCode(); if ((await put(env, code, 'offer', sdp)).status === 200) return json({ code }, 200, origin); }   // a code in use (rare): another
        return json({ error: 'No free code just now. Try again' }, 503, origin);
      }
      const code = parseCode(codeIn); if (!code) return json({ error: 'A farm code is six letters' }, 400, origin);
      if (req.method === 'GET') { const r = await room(env, code).fetch(`https://room/${what}`); return r.status === 200 ? json(await r.json(), 200, origin) : json({ error: what === 'offer' ? 'No game with that code' : 'No reply yet' }, 404, origin); }
      if (what === 'answer' && req.method === 'POST') { const sdp = await readSdp(), r = await put(env, code, 'answer', sdp); return r.status === 200 ? json({ ok: true }, 200, origin) : json({ error: r.status === 404 ? 'No game with that code' : 'Someone already answered that code' }, r.status, origin); }
    } catch (e) { if (e === 400) return json({ error: 'That is not a connection note' }, 400, origin); throw e; }
    return json({ error: 'No such door' }, 404, origin);
  }
};

// One code's room: the host's note and the friend's reply, each written once; wiped ten minutes after the note arrives
export class Room {
  constructor(state) { this.state = state; }
  async fetch(req) {
    const key = new URL(req.url).pathname.slice(1), st = this.state.storage;
    if (key !== 'offer' && key !== 'answer') return new Response('no', { status: 404 });
    if (req.method === 'GET') { const sdp = await st.get(key); return sdp ? Response.json({ sdp }) : new Response('none', { status: 404 }); }
    if (req.method !== 'PUT') return new Response('no', { status: 404 });
    const { sdp } = await req.json();
    if (await st.get(key)) return new Response('taken', { status: 409 });
    if (key === 'answer' && !await st.get('offer')) return new Response('none', { status: 404 });
    await st.put(key, sdp); if (key === 'offer') await st.setAlarm(Date.now() + TTL_MS);
    return new Response('ok');
  }
  async alarm() { await this.state.storage.deleteAll(); }
}

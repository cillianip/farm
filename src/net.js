// Build 279: co-op on the same Wi-Fi. Two browsers connect straight to each other (WebRTC) after swapping a code each way
// by copy and paste: no server and nothing third party. The host's tab runs the farm; a guest watches it live (the first
// step: walking, pockets and the rest come later). Everything the link carries goes through the home router only.
//
// The code: what a browser needs to reach this one, packed small. A browser's connection note (its SDP, ~600 characters)
// is mostly fixed text; the parts that change are a login pair (ice-ufrag and ice-pwd), the security key (the sha-256
// fingerprint of its certificate), its role, and where to find it (a hidden .local name or an address, and a port).
// Those go in the code, about 100 characters; the rest is put back from a template on the other side.
//
// Build 659: over the internet, through the code server (relay.js, worker/): the whole note goes as it is, with the public
// address a STUN server found, and the two swap by six letters instead of by paste. The paste way stays for one Wi-Fi.

export const CODE_TAG = 'F1';
export const SHAKY_MS = 30000;
const SEP = '~';
const SETUPS = { a: 'actpass', c: 'active', p: 'passive' }, SETUP_OF = { actpass: 'a', active: 'c', passive: 'p' };
const b64u = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => { const t = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); return [...t].map(c => c.charCodeAt(0)); };
const hexOf = bytes => bytes.map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(':');
const UUID = /^([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{12})\.local$/i;
// where: a hidden name (a uuid.local, 22 characters as *xxxx), an IPv4 address, or anything else as it is
const packAddr = a => { const m = a.match(UUID); if (m) return '*' + b64u(m.slice(1).join('').match(/../g).map(h => parseInt(h, 16))); return a; };
const unpackAddr = a => { if (a[0] !== '*') return a; const h = unb64u(a.slice(1)).map(b => b.toString(16).padStart(2, '0')).join(''); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}.local`; };

// A browser's note → the code. kind: 'o' the host's (an offer), 'a' the guest's reply (an answer).
export function packSdp(sdp, kind) {
  const get = re => (sdp.match(re) || [])[1];
  const ufrag = get(/a=ice-ufrag:(\S+)/), pwd = get(/a=ice-pwd:(\S+)/), fp = get(/a=fingerprint:sha-256 (\S+)/), setup = get(/a=setup:(\S+)/) || (kind === 'o' ? 'actpass' : 'active');
  if (!ufrag || !pwd || !fp) throw new Error('The connection note is missing a part');
  const cands = [...sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)].map(m => `${packAddr(m[1])}:${(+m[2]).toString(36)}`);
  if (!cands.length) throw new Error('This browser found no way to be reached on the network');
  return [CODE_TAG + kind + (SETUP_OF[setup] || 'a'), ufrag, pwd, b64u(fp.split(':').map(h => parseInt(h, 16))), ...[...new Set(cands)].slice(0, 4)].join(SEP);
}
// The code → a browser's note again, from the template. Throws with a plain reason when the code is not one of ours.
// Build 280: quiet, for the guest: the host's addresses are left out, so the guest waits to be called rather than calling.
// A guest that calls first gives up after about 15 seconds of no answer, long before the host has pasted the reply; the
// host calls once it has the reply, and the guest answers it then, however long the copying took.
export function unpackCode(code, quiet = false) {
  const parts = String(code || '').replace(/\s+/g, '').split(SEP);
  const head = parts[0] || '';
  if (!head.startsWith(CODE_TAG) || parts.length < 5) throw new Error('That is not a farm code. Copy the whole code and paste it again');
  const kind = head[2], setup = SETUPS[head[3]] || 'actpass', [ufrag, pwd, fpb] = parts.slice(1, 4);
  const cands = quiet ? [] : parts.slice(4).map((c, i) => { const k = c.lastIndexOf(':'), addr = unpackAddr(c.slice(0, k)), port = parseInt(c.slice(k + 1), 36); return `a=candidate:${i + 1} 1 udp ${2122260223 - i * 256} ${addr} ${port} typ host generation 0`; });
  const fp = hexOf(unb64u(fpb));
  if (fp.split(':').length !== 32) throw new Error('That code is cut short. Copy the whole code and paste it again');
  const L = ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=msid-semantic: WMS', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', ...cands, ...(cands.length ? ['a=end-of-candidates'] : []),
    `a=ice-ufrag:${ufrag}`, `a=ice-pwd:${pwd}`, 'a=ice-options:trickle', `a=fingerprint:sha-256 ${fp}`, `a=setup:${setup}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144'];
  return { type: kind === 'a' ? 'answer' : 'offer', sdp: L.join('\r\n') + '\r\n' };
}

// wait for the browser to find every way it can be reached (no servers: only this machine's own, so it is quick)
const gathered = (pc, ms = 4000) => new Promise(res => { if (pc.iceGatheringState === 'complete') return res(); const done = () => { if (pc.iceGatheringState === 'complete') res(); }; pc.addEventListener('icegatheringstatechange', done); setTimeout(res, ms); });

// Messages are JSON; a big one (the farm) goes in parts, since a link takes a few tens of KB at a time
const PART = 16000;
function sendTo(ch, obj) {
  if (!ch || ch.readyState !== 'open') return false;
  const s = JSON.stringify(obj);
  if (s.length <= PART) { ch.send(s); return true; }
  const id = Math.random().toString(36).slice(2, 8), n = Math.ceil(s.length / PART);
  for (let i = 0; i < n; i++) ch.send(JSON.stringify({ t: 'part', id, i, n, d: s.slice(i * PART, (i + 1) * PART) }));
  return true;
}
function receiver(onMsg) {
  const parts = new Map();
  return e => { let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.t !== 'part') return onMsg(m);
    const P = parts.get(m.id) || { n: m.n, got: 0, d: [] }; if (P.d[m.i] == null) { P.d[m.i] = m.d; P.got++; } parts.set(m.id, P);
    if (P.got === P.n) { parts.delete(m.id); try { onMsg(JSON.parse(P.d.join(''))); } catch {} } };
}
// the farm, packed: gzip where the browser has it (about a tenth the size), else plain
export async function packFarm(json) {
  if (typeof CompressionStream === 'undefined') return { z: 0, d: json };
  const buf = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(), u = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return { z: 1, d: btoa(s) };
}
export async function unpackFarm(p) {
  if (!p.z) return p.d;
  const bin = atob(p.d), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}

// One end of the link. The host keeps one per guest; a guest has one.
export class Link {
  constructor({ onOpen, onMsg, onClose, onState }) { this.onOpen = onOpen; this.onMsg = onMsg; this.onClose = onClose; this.onState = onState; this.pc = null; this.ch = null; this.state = 'new'; this.closed = false; }
  // Build 766: a second road beside the first, for what is stale a moment later (where everybody is): nothing on it is sent twice or
  // waited for. On the one ordered road a single lost packet held everything behind it, up to half a second. Numbered, so one
  // that comes late is dropped
  watchFast(ch) { this.fch = ch; ch.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } const L = this.fgot || (this.fgot = {}); if (!(m.q > (L[m.t] || 0))) return; L[m.t] = m.q; this.onMsg?.(m, this); }; }
  take(ch) { if (ch.label === 'fast') this.watchFast(ch); else this.watch(ch); }
  makeRoads(pc) { this.watch(pc.createDataChannel('farm', { ordered: true })); this.watchFast(pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 })); }
  quick(obj) {
    const f = this.fch; if (!f || f.readyState !== 'open') return this.behind ? false : this.send(obj);
    if (f.bufferedAmount > 6000) return false; const s = JSON.stringify({ ...obj, q: this.fq = (this.fq || 0) + 1 }); if (s.length > PART) return this.behind ? false : this.send(obj); f.send(s); return true;
  }
  // direct, or through the relay (Cloudflare's, when a network will not let two computers talk): asked of the browser now and then
  async findPath() {
    try { const R = await this.pc.getStats(); let pair = null; for (const r of R.values()) if (r.type === 'transport' && r.selectedCandidatePairId) pair = R.get(r.selectedCandidatePairId); if (!pair) for (const r of R.values()) if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') pair = r;
      if (pair) this.path = [pair.localCandidateId, pair.remoteCandidateId].some(k => R.get(k)?.candidateType === 'relay') ? 'relay' : 'direct'; } catch {}
    return this.path || null;
  }
  watch(ch) {
    this.ch = ch;
    ch.onopen = () => { this.state = 'open'; this.onOpen?.(this); };
    ch.onmessage = receiver(m => this.onMsg?.(m, this));
    ch.onclose = () => this.close();
  }
  makePc(ice = []) {
    const pc = this.pc = new RTCPeerConnection({ iceServers: ice });   // by paste: the same router, no outside servers; online (659): the STUN or TURN servers the code server named
    // Build 317: 'disconnected' is often a Wi-Fi blip that mends itself: hold on SHAKY_MS before giving up (it was 4 s, which threw
    // friends out on any hiccup); 'failed' and 'closed' are final
    pc.onconnectionstatechange = () => { const st = pc.connectionState; this.onState?.(st, this); clearTimeout(this.drop); if (st === 'failed' || st === 'closed') this.close(); else if (st === 'disconnected') this.drop = setTimeout(() => { if (pc.connectionState !== 'connected') this.close(); }, SHAKY_MS); };
    return pc;
  }
  // the host: a code to send to the guest
  async offer() {
    const pc = this.makePc(); this.makeRoads(pc);
    await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); this.state = 'offered';
    return packSdp(pc.localDescription.sdp, 'o');
  }
  // the host: the guest's reply
  async accept(code) {
    const d = unpackCode(code); if (d.type !== 'answer') throw new Error('That is your own code. Paste the reply your friend sends back');
    await this.pc.setRemoteDescription(d); this.state = 'connecting';
  }
  // the guest: the host's code in, a reply out
  async answer(code) {
    const d = unpackCode(code, true); if (d.type !== 'offer') throw new Error('That is a reply code. Paste the code the host sends you');
    const pc = this.makePc(); pc.ondatachannel = e => this.take(e.channel);
    await pc.setRemoteDescription(d); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); this.state = 'answered';
    return packSdp(pc.localDescription.sdp, 'a');
  }
  // Build 659: online, through the code server: whole notes, with the public addresses; the server's ice list on both sides
  async offerSdp(ice) {
    const pc = this.makePc(ice); this.online = true; this.makeRoads(pc);
    await pc.setLocalDescription(await pc.createOffer()); await gathered(pc, 6000); this.state = 'offered';
    return pc.localDescription.sdp;
  }
  async acceptSdp(sdp) { await this.pc.setRemoteDescription({ type: 'answer', sdp }); this.state = 'connecting'; }
  async answerSdp(sdp, ice) {
    const pc = this.makePc(ice); this.online = true; pc.ondatachannel = e => this.take(e.channel);
    await pc.setRemoteDescription({ type: 'offer', sdp }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc, 6000); this.state = 'answered';
    return pc.localDescription.sdp;
  }
  send(obj) { return sendTo(this.ch, obj); }
  // Build 764: what still waits to go. It was a megabyte before a farm update was skipped: ten seconds and more on a weak link, and
  // everything after it stood in the same queue. Now the farm waits while 48 KB does, and positions while 12 KB does (stale by then)
  get waiting() { return this.ch?.bufferedAmount || 0; }
  get busy() { return this.waiting > 48000; }
  get behind() { return this.waiting > 12000; }
  close() { if (this.closed) return; this.closed = true; this.state = 'closed'; clearInterval(this.poll); clearTimeout(this.drop); try { this.ch?.close(); } catch {} try { this.pc?.close(); } catch {} this.onClose?.(this); }
}

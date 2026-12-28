// Build 746: the co-op test with several guests (see below).
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const DIR = fs.mkdtempSync(path.join((await import('node:os')).tmpdir(), 'farm-coop-')), sleep = ms => new Promise(r => setTimeout(r, ms));
const PORT0 = 9300 + Math.floor(Math.random() * 400); let nPort = 0;   /* each browser its own port: two on one port hung the test */
const kids = []; process.on('exit', () => { for (const k of kids) try { k.kill(); } catch {} }); for (const q of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(q, () => process.exit(1));  /* Build 774: however it ends, its Chromes end with it (two left behind ran for an hour and a half) */ setTimeout(() => { console.log('FAIL the test took over five minutes'); for (const k of kids) try { k.kill(); } catch {} process.exit(1); }, 300000).unref();
async function browser(tag, url = 'http://localhost:8766/') {
  const port = PORT0 + (nPort++), prof = path.join(DIR, 'prof-' + tag); fs.rmSync(prof, { recursive: true, force: true });
  const ch = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--window-size=1300,850', '--hide-scrollbars', '--mute-audio', '--no-first-run', ...(process.env.NOMDNS ? ['--disable-features=WebRtcHideLocalIpsWithMdns'] : []), ...(process.env.ALLIF ? ['--force-webrtc-ip-handling-policy=default'] : []), 'about:blank'], { stdio: 'ignore' }); kids.push(ch);
  let ws; for (let i = 0; i < 50; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const p = l.find(t => t.type === 'page'); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {} await sleep(200); }
  await new Promise(r => ws.onopen = r); let id = 0; const wait = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } if (d.method === 'Runtime.exceptionThrown') console.log(tag, 'PAGE ERR', JSON.stringify(d.params.exceptionDetails).slice(0, 400)); };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const run = async code => { const r = await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) { console.log(tag, 'ERR', JSON.stringify(r.result.exceptionDetails).slice(0, 300), '\n  CODE', code.slice(0, 200)); return null; } return r.result?.result?.value; };
  await send('Emulation.setDeviceMetricsOverride', { width: 1300, height: 850, deviceScaleFactor: 1, mobile: false }); await send('Runtime.enable');
  await send('Page.navigate', { url }); await sleep(2500);
  const shot = async f => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(DIR, f), Buffer.from(r.result.data, 'base64')); console.log('saved', f); };
  const click = async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); }; return { run, shot, click, kill: () => { ws.close(); ch.kill(); } };
}

// Build 746: a host and three guests at once. Every guest's copy of the farm must match the host's (tile for tile) as the
// farm changes, the changes must travel as deltas (far smaller than the whole farm), and a guest whose copy goes astray
// must get the whole farm back by itself.   PORT=8766 node server.js   then   node tests/coop-multi.mjs
const N = +(process.env.GUESTS || 3), H = await browser('host'), Gs = []; for (let i = 0; i < N; i++) Gs.push(await browser('guest' + i));
const results = [], check = (name, ok, info = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  · ' + info : ''}`);
await H.run(`window.__e = []; window.addEventListener('error', e => window.__e.push(e.message)); localStorage.clear(); localStorage.setItem('farm-seen-build', '999'); const g = window.farm; g.startNewFarm('Cillian'); g.endArrival();
  const C = g.coop; C.role = 'host'; window.__out = {}; window.__in = {}; window.__count = { farm: 0, fdelta: 0, fb: 0, db: 0 };
  window.__mk = i => { window.__out[i] = []; const L = { state: 'open', busy: false, closed: false, send: m => { if (m.t === 'all' || m.t === 'sfx' || m.t === 'mk') return true; /* positions and sounds stay out of this test (the sweep has them): the relay is the slow part */ if (m.t === 'farm') { __count.farm++; __count.fb += m.p.d.length; } if (m.t === 'fdelta') { __count.fdelta++; __count.db += m.p.d.length; } window.__out[i].push(JSON.stringify(m)); return true; }, close() { if (this.closed) return; this.closed = true; this.state = 'closed'; this.onClose?.(this); } };
    L.onMsg = (m, l) => C.hostMsg(m, l); L.onClose = l => C.gone(l); C.links.push(L); window.__in[i] = s => L.onMsg(JSON.parse(s), L); return 1; }; return 1;`);
for (let i = 0; i < N; i++) {
  await H.run(`return window.__mk(${i});`);
  await Gs[i].run(`window.__e = []; window.addEventListener('error', e => window.__e.push(e.message)); localStorage.clear(); localStorage.setItem('farm-seen-build', '999'); const g = window.farm; g.startNewFarm('friend${i}'); g.endArrival(); g.toTitle(); g.ui.openCoop();
    const C = g.coop; window.__out = []; const L = { state: 'open', busy: false, closed: false, send: m => { window.__out.push(JSON.stringify(m)); return true; }, close() { if (this.closed) return; this.closed = true; this.state = 'closed'; this.onClose?.(this); } };
    L.onMsg = m => C.guestMsg(m); L.onClose = () => C.lost(); C.role = 'joining'; C.myName = 'friend${i}'; C.links = [L]; window.__in = s => L.onMsg(JSON.parse(s), L); window.__L = L;
    L.send({ t: 'hello', name: 'friend${i}', build: (await import('/src/config.js')).CONFIG.build, look: ${i + 1} }); return 1;`);
}
let relay = true, relayErr = null, relayed = 0; (async () => { while (relay) { try { for (let i = 0; i < N; i++) { const a = JSON.parse(await H.run(`const o = window.__out[${i}] || []; window.__out[${i}] = []; return JSON.stringify(o);`) || '[]'); for (const m of a) await Gs[i].run(`window.__in(${JSON.stringify(m)})`);
  const b = JSON.parse(await Gs[i].run(`const o = window.__out || []; window.__out = []; return JSON.stringify(o);`) || '[]'); for (const m of b) await H.run(`window.__in[${i}](${JSON.stringify(m)})`); relayed += a.length + b.length; } } catch (e) { relayErr = String(e).slice(0, 300); console.log('RELAY ERR', relayErr); } await sleep(30); } })();
for (let k = 0; k < 150; k++) { await sleep(200); const v = await Promise.all(Gs.map(G => G.run(`return !!window.farm.coop.visiting;`))); if (v.every(Boolean)) break; }
for (const G of Gs) await G.run(`window.farm.endArrival(); window.farm.ui.closePanel(); return 1;`);
const vis = await Promise.all(Gs.map(G => G.run(`return !!window.farm.coop.visiting;`))); check(`${N} guests in at once`, vis.every(Boolean), JSON.stringify(vis));
/* what each tile is (ground, bed, crop, ripe, object), not how far a crop has grown this second: the host's crops grow every frame */
const sig = `const w = window.farm.state.world, h = s => { let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return x; }; return JSON.stringify({ tiles: h(JSON.stringify(w.tiles.map(t => [t.t, !!t.tilled, t.crop?.speciesId || 0, (t.crop?.growth || 0) >= 100, t.obj?.kind || 0, t.obj?.slots?.length || 0]))), n: w.tiles.length, money: Math.round(window.farm.state.money * 100), min: Math.floor(window.farm.state.minutes / 10) });`;
const same = async label => { let hs, gs, ok = false; for (let k = 0; k < 10 && !ok; k++) { await sleep(1000); hs = JSON.parse(await H.run(sig)); gs = (await Promise.all(Gs.map(G => G.run(sig)))).map(s => JSON.parse(s));   /* up to ten seconds for every copy to match */
    ok = gs.every(g => g.tiles === hs.tiles && g.n === hs.n && g.money === hs.money); } let why = '';
  if (!ok) why = ' · host links ' + await H.run(`return JSON.stringify(window.farm.coop.guests.map(l => ({ sent: l.sentSeq, need: !!l.needFull, busy: !!l.busy })));`) + ' guests ' + JSON.stringify(await Promise.all(Gs.map(G => G.run(`const C = window.farm.coop; return JSON.stringify({ seq: C.farmSeq, base: !!C.farmBase, role: C.role, jobs: [C.farmIn, C.farmStart, C.farmDone] });`))));
  check(label, ok, ok ? `tiles ${hs.n}` : JSON.stringify({ host: hs, guests: gs }) + why); };
await same('every guest\'s farm matches the host\'s');
// the host changes the farm: beds tilled and planted, a crop grown, money, an object set down, the clock on
await H.run(`const g = window.farm, s = g.state, S = await import('/src/sim.js'), W = await import('/src/world.js'), w = s.world, sp = Object.keys(s.species)[0]; let n = 0;
  for (let i = 0; i < w.tiles.length && n < 12; i++) { const x = i % w.w, y = Math.floor(i / w.w), t = w.tiles[i]; if (W.isOwnedFarmland(w, x, y) && t.t === 'grass' && !t.obj && !t.tilled && !t.crop) { t.tilled = true; t.moisture = 70; if (n % 2) t.crop = { speciesId: sp, growth: 30, plantedAt: s.minutes, q: 0 }; if (n === 5) t.obj = { kind: 'chest', level: 0, slots: new Array(12).fill(null) }; n++; } }
  s.money += 1234.56; s.minutes += 90; g.coop.dirty = true; return n;`);
await same('changes on the host reach every guest');
await H.run(`const s = window.farm.state, w = s.world; for (const t of w.tiles) if (t.crop) t.crop.growth = Math.min(100, t.crop.growth + 40); for (const t of w.tiles) if (t.obj?.kind === 'chest') t.obj = null; s.money -= 500; window.farm.coop.dirty = true; return 1;`);
await same('crops grow and an object goes: every guest sees it');
// a guest's copy goes astray: it asks for the whole farm and is right again
await Gs[N - 1].run(`window.farm.coop.farmSeq = -7; return 1;`); await H.run(`window.farm.state.money += 1; window.farm.coop.dirty = true; return 1;`);
await same('a guest out of step asks for the whole farm and catches up');
// what travels: deltas against a whole farm each time
await H.run(`window.__count = { farm: 0, fdelta: 0, fb: 0, db: 0 }; return 1;`); const t0 = Date.now();
for (let k = 0; k < 5; k++) { await H.run(`const s = window.farm.state; s.money += 3; const t = s.world.tiles.find(t => t.crop); if (t) t.crop.growth = Math.min(100, t.crop.growth + 1); window.farm.coop.dirty = true; return 1;`); await sleep(1000); }
const cnt = JSON.parse(await H.run(`return JSON.stringify(window.__count);`)), fullSize = +await H.run(`const N = await import('/src/net.js'), sv = await import('/src/save.js'); return (await N.packFarm(sv.serialize(window.farm.state))).d.length;`);
const sends = cnt.farm + cnt.fdelta, would = sends * fullSize, sent = cnt.fb + cnt.db;
check('changes travel as deltas, far smaller than the farm', cnt.fdelta > 0 && sent < would / 5, `${(Date.now() - t0) / 1000}s: ${cnt.fdelta} deltas ${cnt.db} chars, ${cnt.farm} whole ${cnt.fb} chars; the whole farm is ${fullSize} chars, so whole every time would be ${would} (sent ${Math.round(sent / Math.max(1, would) * 100)}%)`);
await same('still every guest matches after the deltas');
console.log(results.join('\n')); console.log('relayed', relayed, 'relay error', relayErr);
console.log('page errors host', await H.run(`return JSON.stringify(window.__e);`), 'guests', JSON.stringify(await Promise.all(Gs.map(G => G.run(`return JSON.stringify(window.__e);`)))));
console.log('host problem log', await H.run(`const D = await import('./src/diag.js'); const R = JSON.parse(D.report()); return JSON.stringify(R.errors || R).slice(0, 800);`));
relay = false; H.kill(); for (const G of Gs) G.kill(); process.exit(results.some(r => r.startsWith('FAIL')) ? 1 : 0);

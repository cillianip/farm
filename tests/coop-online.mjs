// Build 660: co-op over the internet, tried for real: two separate headless Chromes at the local game, one makes a six-letter
// code through the deployed Worker (CONFIG.coop.server), the other types it; the link must open (real WebRTC, the real postbox).
// Run with the local server up (localhost:8766): node tests/coop-online.mjs
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const DIR = fs.mkdtempSync(path.join((await import('node:os')).tmpdir(), 'farm-online-')), sleep = ms => new Promise(r => setTimeout(r, ms));
async function browser(tag, url = process.env.URL || 'http://localhost:8766/') {
  const port = 9300 + Math.floor(Math.random() * 500), prof = path.join(DIR, 'prof-' + tag);
  const ch = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--window-size=1000,700', '--hide-scrollbars', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  let ws; for (let i = 0; i < 50; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const p = l.find(t => t.type === 'page'); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {} await sleep(200); }
  await new Promise(r => ws.onopen = r); let id = 0; const wait = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } if (d.method === 'Runtime.exceptionThrown') console.log(tag, 'PAGE ERR', JSON.stringify(d.params.exceptionDetails).slice(0, 400)); };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const run = async code => { const r = await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) { console.log(tag, 'ERR', JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return null; } return r.result?.result?.value; };
  await send('Runtime.enable'); await send('Page.navigate', { url }); await sleep(2500);
  const shot = async f => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(f, Buffer.from(r.result.data, 'base64')); console.log('saved', f); };
  return { run, shot, kill: () => { ws.close(); ch.kill(); } };
}
const H = await browser('host'), G = await browser('guest');
await H.run(`localStorage.clear(); localStorage.setItem('farm-seen-build', '999'); const g = window.farm; g.startNewFarm('Cillian'); g.endArrival(); return 1;`);
await G.run(`localStorage.clear(); localStorage.setItem('farm-seen-build', '999'); const g = window.farm; g.startNewFarm('antony'); g.endArrival(); g.toTitle(); return 1;`);
const t0 = Date.now();
const code = await H.run(`const g = window.farm; g.ui.openCoop(); const U = g.ui.coopUI; U.mode = 'host'; try { U.letters = await g.coop.inviteOnline(); } catch (e) { return 'ERR ' + e.message; } g.ui.refresh(); return U.letters;`);
console.log('host code', code, `(${Date.now() - t0} ms)`); if (!/^[A-Z]{6}$/.test(code || '')) { H.kill(); G.kill(); process.exit(1); }
const joined = await G.run(`const g = window.farm; g.ui.openCoop(); const U = g.ui.coopUI; U.mode = 'join'; U.joinCode = ${JSON.stringify(code)}; try { await g.coop.joinOnline(U.joinCode); } catch (e) { return 'ERR ' + e.message; } g.ui.refresh(); return 'sent';`);
console.log('guest', joined, `(${Date.now() - t0} ms)`);
let st = ''; for (let k = 0; k < 120; k++) { await sleep(250); st = await G.run(`const C = window.farm.coop; return JSON.stringify({ role: C.role, host: C.host, status: C.status, lobby: !!C.lobby });`); if (/"role":"guest"/.test(st) && /"lobby":true/.test(st)) break; }
console.log('guest state', st, `(${Date.now() - t0} ms)`);
console.log('host state', await H.run(`const C = window.farm.coop; return JSON.stringify({ role: C.role, guests: C.guests.map(l => l.name), status: C.status, online: C.links.map(l => !!l.online) });`));
if (process.env.SHOT) { await H.shot(process.env.SHOT + '-host.png'); await G.shot(process.env.SHOT + '-guest.png'); }
// Build 793: a second friend. The used code tells them so; the host's screen has a fresh one by itself, and that lets them in
let next = ''; for (let k = 0; k < 40 && !/^[A-Z]{6}$/.test(next || ''); k++) { await sleep(250); next = await H.run(`return window.farm.ui.coopUI.letters;`); }
const G2 = await browser('guest2'); await G2.run(`localStorage.clear(); localStorage.setItem('farm-seen-build', '999'); const g = window.farm; g.startNewFarm('Robin'); g.endArrival(); g.toTitle(); return 1;`);
const type = c => G2.run(`const g = window.farm; g.ui.openCoop(); const U = g.ui.coopUI; U.mode = 'join'; try { await g.coop.joinOnline('CODE'); } catch (e) { return 'ERR ' + e.message; } return 'sent';`.replace('CODE', c));
const used = await type(code), again = await type(next); let in2 = false; for (let k = 0; k < 80 && !in2; k++) { await sleep(250); in2 = await G2.run(`return window.farm.coop.role === 'guest' && !!window.farm.coop.lobby;`); }
const all = await H.run(`return window.farm.coop.guests.map(l => l.name).join();`), two = next !== code && /has been used/.test(used) && again === 'sent' && in2 && all === 'antony,Robin'; console.log(two ? 'PASS' : 'FAIL', ' the second friend:', JSON.stringify({ code, next, used, again, in2, all })); G2.kill();
const ok = two && /"role":"guest"/.test(st) && /"lobby":true/.test(st); console.log(ok ? 'PASS  the link opened through the Worker' : 'FAIL  no link'); H.kill(); G.kill(); process.exit(ok ? 0 : 1);

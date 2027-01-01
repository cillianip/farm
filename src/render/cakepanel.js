// The decorating table's panel (Build 835): stack the layers, ice them, pipe them, set fruit on them, turn it, box it. It
// runs on the screen of whoever opened it, a guest's too; each stroke goes through ui.cz as it is finished (saveDeco).
import * as S from '../sim.js';
import { CONFIG } from '../config.js';
import { formatMoney } from '../economy.js';
import { cakeScene, cakeButton, cakeTones, cakeAim, CAKE_TOOLS, CAKE_W, CAKE_H } from './cakeart.js';

import { askRows } from './cakeorders.js';
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const TAU = Math.PI * 2, pc = v => Math.floor(v * 100) + '%';
const HINT = { spread: 'Drag to spread. Or hold still and turn the cake under the knife.', shell: 'Drag along the edge, or hold still there and turn the cake.', rose: 'Hold to squeeze: longer is bigger.', line: 'Trace the dots, or draw anything you like.', top: 'Click to put one down. Drag one to move it, or off to remove it.' };

export function drawCakeTable(ui, body, x, y) {
  const s = ui.state, g = ui.game, C = CONFIG.kitchen.cake, table = () => { const o = s.world.tiles[y * s.world.w + x]?.obj; return o?.kind === 'caketable' ? o : {}; }, key = `${x},${y}`;
  // what the table holds is news only when its revision is past ours: on a slow link an older copy of the farm can come in after our own
  // stroke was taken. One that stays older for three seconds is another cake (Build 836)
  const news = D => { const r = table().cake?.rev ?? 0; if (r >= D.rev) D.oldAt = 0; if (r === D.rev) return false; if (r > D.rev) return true; D.oldAt = D.oldAt || performance.now(); return performance.now() - D.oldAt > 3000; };
  const fresh = () => ({ key, ops: table().cake?.ops?.slice() || [], rev: table().cake?.rev ?? 0, past: [], rot: 0, icing: null, tool: 'spread', fruit: null, view: 'top' });
  if (ui.deco?.key !== key || (!S.cakeOn(table()) && !ui.deco.boxed) || (!ui.deco.busy && !ui.deco.boxed && news(ui.deco))) ui.deco = fresh(); const D = ui.deco; if (D.boxed && table().cake && performance.now() - D.boxed.at > 3000) ui.deco = Object.assign(D, fresh(), { boxed: null });
  const n = S.cakeOn(table()), list = () => S.cakeOrders(s).filter(o => !o.left); if (D.order === undefined || (D.order && !list().some(o => o.id === D.order))) D.order = (list().find(o => o.size === n) || (n ? null : list()[0]))?.id ?? null; const order = () => list().find(o => o.id === D.order) || null, T = S.CAKE_TIERS[D.boxed?.tiers || n] || [40], off = n && S.cakeOff(s, table().cake), live = n > 0 && !off && !D.boxed, scene = cakeScene();
  const ban = el('div', 'kt-ban'), row = el('div', 'ck-row'), left = el('div', 'ck-left'), side = el('div', 'ck-side'), cv = el('canvas', 'ck-cv'), tools = el('div', 'ck-tools'), hint = el('div', 'kt-state'); cv.width = CAKE_W; cv.height = CAKE_H; body.append(ban, row); row.append(left, side); left.append(cv, tools, hint);
  const ctx = cv.getContext('2d'); let masks = S.icingMasks(T, D.ops), ptr = null, down = false, cur = null, held = null, last = null, spin = 0, stirred = false;
  const move = (name, args, then) => ui.cz(name, [x, y, ...args], r => { if (r?.msg) ui.toastRes(r); if (r?.ok) g.save(); then?.(r); }, 'S'), remask = () => { masks = S.icingMasks(T, D.ops); };
  const adopt = () => { D.ops = table().cake?.ops?.slice() || []; D.rev = table().cake?.rev ?? 0; D.used = null; D.oldAt = 0; D.past = []; remask(); };
  const save = () => { if (D.busy) { D.again = true; return; } D.busy = true; move('saveDeco', [S.tidyOps(D.ops, T), D.rev], r => { D.busy = false; if (r?.ok) { D.rev = r.rev; D.used = r.used; if (D.again) { D.again = false; save(); } } else { D.again = false; adopt(); } if (cv.isConnected && S.cakeOn(table()) === n) { paintTools(); words(); } }); };
  const keep = () => { D.past.push(D.ops.slice()); if (D.past.length > 100) D.past.shift(); };
  // ---------- what there is to use ----------
  const used = () => D.used || table().cake?.used || { icing: {}, tops: {} }, hues = () => Object.keys(C.colours).filter(c => S.icingHeld(s, c) || used().icing[c]), fruits = () => Object.keys(C.tops).filter(k => S.topsHeld(s, k) || used().tops[k]);
  function paintTools() {
    tools.textContent = ''; if (!live) return; const H = hues(), F = fruits(); if (!H.includes(D.icing)) D.icing = H[0] || null; if (D.fruit && !F.includes(D.fruit)) D.fruit = null;
    const grp = (name, list, none) => { const d = el('div'), r = el('div', 'ck-set'); d.append(el('div', 'pc-sec', name), r); for (const [kind, id, title, count, on, go] of list) { const b = el('button', 'ck-t' + (on ? ' on' : '')), k = document.createElement('canvas'), p = cakeButton(kind, id); k.width = k.height = 18; k.getContext('2d').drawImage(p, 0, 0); b.appendChild(k); b.dataset.id = id; b.title = title; if (count != null) b.appendChild(el('i', null, String(count))); b.onclick = () => { D.view = 'top'; go(); g.sound.play('ui'); paintTools(); words(); }; r.appendChild(b); } if (!list.length) r.appendChild(el('span', 'muted', none)); tools.appendChild(d); };
    grp('Icing', H.map(c => ['icing', c, C.colours[c].name, S.icingHeld(s, c), D.icing === c && !D.fruit, () => { D.icing = c; D.fruit = null; }]), 'None in your pockets');
    grp('Tool', CAKE_TOOLS.map(([id, name]) => ['tool', id, name, null, !D.fruit && D.tool === id, () => { D.tool = id; D.fruit = null; }]));
    grp('Toppings', F.map(k => ['top', k, C.tops[k], S.topsHeld(s, k), D.fruit === k, () => { D.fruit = k; }]), 'None');
  }
  // ---------- the words beside it ----------
  const bar = (w, v) => `<div class="ck-n"><span>${w}</span><div class="ck-bar${v >= .9 ? ' ok' : ''}"><u style="width:${v * 100}%"></u></div><b>${pc(v)}</b></div>`;
  function words() {
    const K = table().cake; side.textContent = '';
    if (D.boxed) { ban.innerHTML = `<b>Boxed</b><span>It is in your pockets</span>`; hint.textContent = 'A and D turn it.'; const b = el('button', 'primary', 'Done'); b.onclick = () => ui.closePanel(); const a = el('div', 'ck-acts'); a.appendChild(b); side.appendChild(a); return; }
    if (!n) { ban.innerHTML = '<b>An empty table</b><span>Put a cake layer on it</span>'; hint.textContent = ''; layersBox(); orderBox(null); return; }
    const J = S.cakeSum(K), Q = order(), A = Q?.size === n ? S.cakeAsked(Q, D.ops, masks) : null, M = A ? A.m : S.cakeNeat(T, D.ops, masks); ban.innerHTML = `<span class="kt-g g${J.grade}">${S.GRADES[J.grade].word}</span> <b>${K.layers[0].name}</b><span>${S.CAKE_SIZE[n]} · ${formatMoney(J.raw)} in it</span>`;
    if (off) { hint.textContent = ''; side.appendChild(el('div', 'pc-note warn', 'It has gone off: only the compost wants it.')); const b = el('button', 'primary', 'Throw it out'); b.onclick = () => move('binCake', [], () => ui.refresh()); side.appendChild(b); return; }
    if (!D.ops.length && !K.used) layersBox(); const neat = el('div', 'ck-box'); neat.innerHTML = '<div class="pc-sec">Neatness</div>' + bar('Icing covers it', M.cover) + bar('Border goes round', M.edge) + bar('Evenly spaced', M.even); side.append(neat); orderBox(A);
    const a = el('div', 'ck-acts'), btn = (t, go, cls = null, dis = false) => { const b = el('button', cls, t); b.disabled = dis; b.onclick = go; a.appendChild(b); return b; }, boxes = S.toHand(s, 'cakebox');
    btn('Undo', undo, null, !D.past.length); btn(D.view === 'top' ? 'Side view' : 'Top view', () => { D.view = D.view === 'top' ? 'front' : 'top'; words(); }); btn(D.turning ? 'Stop' : 'Turn', () => { D.turning = !D.turning; words(); });
    const go = btn('Box it up', () => { const last = { tiers: n, ops: D.ops.slice(), at: performance.now() }; if (D.busy) return ui.toast('One moment: the last stroke is still going on'); go.disabled = true; move('boxCake', [], r => { if (!r?.ok) { go.disabled = false; return; } last.at = performance.now(); D.boxed = last; D.turning = false; g.sound.play('rackPlace'); ui.refresh(); }); }, 'primary', M.cover < .9 || !boxes || (A && !A.ok)); go.classList.add('wide'); side.appendChild(a);
    if (!boxes) side.appendChild(el('div', 'muted', 'No cake box: they are at the Kitchen supplies sign.')); else if (M.cover < .9) side.appendChild(el('div', 'muted', 'Ice it all over to box it.')); else if (A && !A.ok) side.appendChild(el('div', 'muted', `Box it once it has all ${Q.who} asked for.`));
    hint.textContent = D.view === 'front' ? 'How it looks from the front. A and D turn it.' : !hues().length && !D.ops.length ? 'Make icing in the mixing bowl, and have it in your pockets.' : HINT[D.fruit ? 'top' : D.tool]; cv.style.cursor = D.view === 'top' ? 'none' : 'default';
  }
  // Build 836: the order it is for: what was asked, ticked off as it goes on; the arrow goes to the next order, or none
  function orderBox(A) {
    if (!list().length) return; const o = order(), b = el('div', 'ck-box'), head = el('div', 'pc-sec ck-for', `<span>${o ? `For ${o.who}, ${S.cakeDayWord(s, o)}` : 'For nobody yet'}</span>`), nx = el('button', 'small', '>'); nx.title = 'The next order'; nx.onclick = () => { const ids = [...list().map(q => q.id), null]; D.order = ids[(ids.indexOf(D.order) + 1) % ids.length]; D.peek = false; words(); }; head.appendChild(nx); b.appendChild(head); side.appendChild(b); if (!o) return;
    b.appendChild(el('div', null, `${S.CAKE_SIZE[o.size]}, for ${o.why}`)); b.appendChild(el('div', null, askRows((A || S.cakeAsked(o, [])).list))); if (A?.wrong) b.appendChild(el('div', 'pc-note warn', A.wrong)); else if (!A && n) b.appendChild(el('div', 'muted', `This one has ${S.CAKE_SIZE[n].toLowerCase()}.`));
    if (o.size === n) { const pk = el('button', D.peek ? 'small on' : 'small', D.peek ? 'Back to your cake' : 'Show me'); pk.onclick = () => { D.peek = !D.peek; words(); }; b.appendChild(pk); }
  }
  function layersBox() {
    const b = el('div', 'ck-box'); side.appendChild(b); if (n < C.tins.holds) ui.pocketGrid(b, n ? 'Another layer' : 'Your layers · click to put one on', it => it.kind === 'layer', i => move('putLayer', [i], () => { g.sound.play('rackPlace'); ui.refresh(); }), 'No cake layers in your pockets: bake some in the oven.');
    if (n) { const t = el('button', 'small', 'Take the top layer off'); t.onclick = () => move('takeLayer', [], () => ui.refresh()); b.appendChild(t); }
  }
  // ---------- your hands ----------
  const spot = e => { const r = cv.getBoundingClientRect(), b = cv.clientLeft || 0; return [(e.clientX - r.left - b) * CAKE_W / (r.width - 2 * b) - .5, (e.clientY - r.top - b) * CAKE_H / (r.height - 2 * b) - .5]; }, tierAt = (a, b) => S.cakeTier(T, a, b), cakeAt = p => { scene.set({ rot: D.rot }); return scene.toCake(...p); };
  function step(p) {
    const [a, b] = cakeAt(p); if (!cur || cur.t === 'rose') return; if (!last) last = [a, b]; const d = Math.hypot(a - last[0], b - last[1]);
    if (cur.t === 'shell') { let L = last; const gap = 6.4; let rest = d; while (rest >= gap * (cur.any ? 1 : .35)) { const w = Math.atan2(b - L[1], a - L[0]), q = cur.any ? gap : 0, p2 = [L[0] + Math.cos(w) * q, L[1] + Math.sin(w) * q], t = tierAt(...p2); if (t >= 0) { D.ops.push({ t: 'shell', c: D.icing, x: p2[0], y: p2[1], a: w - Math.PI / 2, tier: t }); stirred = true; } cur.any = true; L = p2; rest -= q || rest; } last = L; return; }
    const N = Math.max(1, Math.ceil(d)); for (let i = cur.op ? 1 : 0; i <= N; i++) { const q = [last[0] + (a - last[0]) * i / N, last[1] + (b - last[1]) * i / N], t = tierAt(...q); if (t < 0) { cur.op = null; continue; } if (!cur.op || cur.op.tier !== t) { cur.op = { t: cur.t, c: D.icing, pts: [], tier: t }; D.ops.push(cur.op); } cur.op.pts.push(q); if (cur.t === 'spread') S.daubOn(T, masks, cur.op, cur.op.pts.length - 1); stirred = true; } last = [a, b];
  }
  cv.onpointerdown = e => {
    if (!live || D.peek || D.view !== 'top' || e.button) return; try { cv.setPointerCapture(e.pointerId); } catch { /* a made-up pointer */ } ptr = spot(e); last = null; const [a, b] = cakeAt(ptr), t = tierAt(a, b);
    if (D.fruit) { const near = D.ops.filter(o => o.t === 'top').map(o => [o, Math.hypot(o.x - a, o.y - b)]).sort((p, q) => p[1] - q[1])[0]; if (near && near[1] < 4.5) { keep(); held = near[0]; down = true; return; } if (t < 0) return; keep(); down = true; D.ops.push({ t: 'top', k: D.fruit, x: a, y: b, a: cakeAim(a, b, D.fruit), tier: t }); return; }
    if (!D.icing) return ui.toast('No icing in your pockets'); if (D.tool === 'rose') { if (t < 0) return; keep(); down = true; cur = { t: 'rose', op: { t: 'rose', c: D.icing, x: a, y: b, r: 2.4, tier: t } }; D.ops.push(cur.op); return; }
    keep(); down = true; cur = { t: D.tool, op: null }; step(ptr);
  };
  cv.onpointermove = e => { const E = e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]; for (const q of E) { ptr = spot(q); if (down) step(ptr); } };
  const lift = () => {
    if (!down) return; if (cur?.t === 'shell' && !cur.any && last) { const [a, b] = last, k = tierAt(a, b); if (k >= 0) D.ops.push({ t: 'shell', c: D.icing, x: a, y: b, a: Math.atan2(b, a), tier: k }); }
    if (held) { const [a, b] = cakeAt(ptr), t = tierAt(a, b), i = D.ops.indexOf(held); D.ops = D.ops.filter(o => o !== held); if (t >= 0) D.ops.splice(i, 0, { ...held, x: a, y: b, a: cakeAim(a, b, held.k), tier: t }); held = null; }
    down = false; cur = null; last = null; stirred = false; const was = D.past[D.past.length - 1]; if (was && was.length === D.ops.length && was.every((o, i) => o === D.ops[i])) { D.past.pop(); return; }
    const no = D.busy ? null : S.cakeShort(s, { used: used() }, D.ops);   /* one still on its way: whoever holds the farm says */
    if (no) { D.ops = D.past.pop(); remask(); ui.toast(no); words(); return; } save(); words();
  };
  cv.onpointerup = lift; cv.onpointercancel = lift; cv.onpointerleave = () => { if (!down) ptr = null; };
  function undo() { if (!D.past.length || down) return; D.ops = D.past.pop(); remask(); save(); words(); }
  const keyDown = e => { const k = e.key.toLowerCase(); if (k === 'a' || k === 'arrowleft') spin = -1; else if (k === 'd' || k === 'arrowright') spin = 1; else if (k === 'z' && !D.boxed) { if (!e.repeat) undo(); } else return; e.preventDefault(); e.stopPropagation(); }, keyUp = e => { if (/^(a|d|arrowleft|arrowright)$/i.test(e.key)) spin = 0; }, blur = () => { spin = 0; };
  window.addEventListener('keydown', keyDown, true); window.addEventListener('keyup', keyUp, true); window.addEventListener('blur', blur); ui.onClosePanel = () => { window.removeEventListener('keydown', keyDown, true); window.removeEventListener('keyup', keyUp, true); window.removeEventListener('blur', blur); };
  const held0 = () => JSON.stringify([s.inventory.slots.map(i => i && [i.kind, i.species, i.colour, i.qty]), S.toHand(s, 'cakebox')]); let peeked = null, dotsOf = null, was = performance.now(), told = 0, seen = 0, had = held0(); const frame = now => {
    if (!cv.isConnected) return; const dt = Math.min(.05, (now - was) / 1000); was = now; const v = spin || (D.turning ? 1 : 0); if (v) { D.rot = (D.rot + v * dt * 1.15) % TAU; if (down && ptr && cur) step(ptr); } if (cur?.t === 'rose') cur.op.r = Math.min(6.6, cur.op.r + dt * 7);
    if (!D.boxed && !D.busy && S.cakeOn(table()) !== n) { ui.refresh(); return; }   /* somebody boxed it, or changed the layers: the panel as the table is now */
    if (now - seen > 300) { seen = now; const q = held0(); if (q !== had) { had = q; paintTools(); if (!down) words(); } }   /* a guest's pockets come a moment after the stroke */
    if (live && !down && !D.busy && news(D)) { adopt(); paintTools(); words(); }   /* somebody else's stroke */
    if (stirred && now - told > 250) { told = now; stirred = false; words(); }
    const Q = order(), peek = D.peek && live && Q?.size === n ? (peeked?.id === Q.id ? peeked : (peeked = { id: Q.id, ops: S.wantedOps(Q), m: S.icingMasks(T, S.wantedOps(Q)) })) : null, dots = live && Q?.name && Q.size === n && !peek ? (dotsOf?.id === Q.id ? dotsOf.d : (dotsOf = { id: Q.id, d: S.nameDots(Q.name, n) }).d) : [];
    const ops = D.boxed ? D.boxed.ops : peek ? peek.ops : D.ops; scene.set({ guide: dots, T, ops, masks: peek ? peek.m : masks, rot: D.rot, held, icing: D.icing || 'cream', tool: D.tool, fruit: D.fruit, ptr: live && !peek && D.view === 'top' && (D.icing || D.fruit) ? ptr : null, view: D.boxed ? 'box' : D.view, ribbon: cakeTones({ ops }).ribbon });
    if (n || D.boxed) scene.paint(ctx); else scene.bare(ctx); requestAnimationFrame(frame);
  };
  if (D.boxed) masks = S.icingMasks(T, D.boxed.ops); paintTools(); words(); requestAnimationFrame(frame);
}

// Cake orders (Build 836): somebody asking for a cake at your stall, and the orders you have taken. Both run on the screen of
// whoever opened them, a guest's too; the answers go through ui.cz.
import * as S from '../sim.js';
import { CONFIG } from '../config.js';
import { formatMoney } from '../economy.js';
import { cakeScene, cakeTones, CAKE_W, CAKE_H } from './cakeart.js';
import { villagerSprite } from './sprites.js';
import { festive } from '../festive.js';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const rgbOf = c => { const [h, s, l] = CONFIG.kitchen.cake.colours[c].c; return `hsl(${h} ${s * 100}% ${l * 100}%)`; }, dot = c => c ? `<em class="co-dot" style="background:${rgbOf(c)}"></em>` : '';
const cash = v => formatMoney(Math.round(v)).replace(/\.00$/, '');
export const askRows = L => L.map(l => `<div class="co-l${l[0] === true ? ' yes' : ''}"><span>${l[1]}</span>${dot(l[3])}<b>${l[2]}</b></div>`).join('');
// a cake on a canvas of its own: top, front or box
export function cakePicture(tiers, ops, view = 'front') { const c = el('canvas', 'co-cv'); c.width = CAKE_W; c.height = CAKE_H; const s = cakeScene(); c.look = (v, rot = 0) => { s.set({ T: S.CAKE_TIERS[tiers], ops, masks: S.icingMasks(S.CAKE_TIERS[tiers], ops), rot, ptr: null, view: v, ribbon: cakeTones({ ops }).ribbon }); s.paint(c.getContext('2d')); }; c.look(view); return c; }
// what they want, in words: nothing made yet, so only how many
const wants = o => S.cakeAsked(o, []).list.map(l => [false, l[1], / of /.test(l[2]) ? l[2].replace(/^.* of /, '') : '', l[3]]);
const takes = o => { const U = S.cakeUses(S.wantedOps(o)), C = CONFIG.kitchen.cake; return [`${o.size} cake ${o.size === 1 ? 'layer' : 'layers'}`, ...Object.entries(U.icing).map(([c, n]) => `${n} ${C.colours[c].name.toLowerCase()} icing`), ...Object.entries(U.tops).map(([k, n]) => `${n} ${C.tops[k].toLowerCase()}`)].join(', '); };
const face = (o, n) => { const c = el('canvas', 'ao-face'); c.width = c.height = 16; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(villagerSprite(n ?? o.look, 'down', 0, festive()), 0, 0, 16, 16, 0, 0, 16, 16); return c; };
const turner = (cv, hold, first = 'front') => { let v = first; const b = el('button', 'small', v === 'front' ? 'Top view' : 'Side view'); b.onclick = () => { v = v === 'front' ? 'top' : 'front'; cv.look(v); b.textContent = v === 'front' ? 'Top view' : 'Side view'; }; hold.appendChild(b); };

export function drawCakeAsk(ui, body) {
  const s = ui.state, c = S.cakeAsker(s); if (!c) { body.appendChild(el('div', 'pc-note', 'They have gone.')); return; } const o = c.order, E = S.cakeExtras(o), row = el('div', 'ck-row'), left = el('div', 'co-left'), side = el('div', 'ck-side'); body.appendChild(row); row.append(left, side);
  const cv = cakePicture(o.size, S.wantedOps(o)), acts = el('div', 'co-acts'); left.append(cv, acts); turner(cv, acts); const who = el('div', 'ao-who'); who.append(face(o), el('div', 'ao-say', `"Could you make a cake for ${o.why}? ${['', 'Just the one layer', 'Two layers', 'Three layers, a proper tall one'][o.size]}."`)); side.appendChild(who);
  side.appendChild(el('div', 'ck-box', `<div class="pc-sec">What ${o.who} wants</div>${askRows(wants(o))}<div class="co-takes">It takes ${takes(o)}.</div>`));
  side.appendChild(el('div', 'ck-box', `<div class="pc-sec">What it pays</div><div class="pc-row"><span>Decorating</span><b>${cash(o.fee)}</b></div>${E.map(e => `<div class="pc-row co-in"><span>${e[0]}</span><span>+${Math.round(e[1] * 100)}%</span></div>`).join('')}<div class="pc-row"><span>The cake</span><span>what goes in, by its grade</span></div><div class="pc-row"><span>Tip, if it is neat and fresh</span><span>${cash(o.fee * CONFIG.kitchen.cake.order.tip)}</span></div>`));
  const day = el('div', 'co-days'), due = ['Tomorrow', 'In 2 days', 'In 3 days']; body.append(el('div', 'pc-sec co-when', 'When can it be ready? They come from noon till the market shuts.'), day);
  const go = (name, args) => { for (const b of day.children) b.disabled = true; ui.cz(name, args, r => { if (r?.msg) ui.toastRes(r); if (!r?.ok) { for (const b of day.children) b.disabled = false; return; } ui.game.save(); if (r.day) { ui.game.sound.play('coins'); ui.toast(`${o.who} comes for the cake on day ${r.day}, from noon.`); } ui.closePanel(); }, 'S'); };
  CONFIG.kitchen.cake.order.late.forEach((_, i) => { const b = el('button', 'primary', `${due[i]}<br>${cash(S.lateFee(o.fee, i + 1))}`); b.onclick = () => go('cakeYes', [i + 1]); day.appendChild(b); }); const n = el('button', null, 'Not for me'); n.onclick = () => go('cakeNo', []); day.appendChild(n);
}

export function drawCakeOrders(ui, body) {
  const s = ui.state, g = ui.game, L = S.cakeOrders(s);
  if (ui.cakeGave) return thanks(ui, body, ui.cakeGave);
  if (!L.length) { body.appendChild(el('div', 'pc-note', 'No cakes to make. Somebody asks at your stall once a day, while it is open.')); return; }
  const o = L.find(q => q.id === ui.cakeSel) || L[0]; ui.cakeSel = o.id; if (L.length > 1) { const tabs = el('div', 'co-tabs'); for (const q of L) { const b = el('button', q === o ? 'small primary' : 'small', `${q.who}, ${S.cakeDayWord(s, q)}`); b.onclick = () => { ui.cakeSel = q.id; ui.refresh(); }; tabs.appendChild(b); } body.appendChild(tabs); }
  const row = el('div', 'ck-row'), left = el('div', 'co-left'), side = el('div', 'ck-side'), i = S.cakeFor(s, o), it = o.left || s.inventory.slots[i] || null, any = s.inventory.slots.find(q => q?.kind === 'cake'), at = !!s.market?.at, here = S.cakeWaiting(s, o); body.appendChild(row); row.append(left, side);
  const ops = it ? it.ops : S.wantedOps(o), cv = cakePicture(o.size, ops), acts = el('div', 'co-acts'); left.append(cv, acts); turner(cv, acts); acts.appendChild(el('span', 'muted', o.left ? 'Waiting at your stall' : it ? 'The cake in your pockets' : 'How they want it'));
  const who = el('div', 'ao-who'); who.append(face(o), el('div', 'ao-say', `${o.who}, for ${o.why}.<br>${S.cakeToday(s, o) ? here ? 'Here for it now, until the market shuts.' : 'Comes at noon today.' : `Comes ${S.cakeDayWord(s, o)}, day ${o.day}, at noon.`}`)); side.appendChild(who);
  side.appendChild(el('div', 'ck-box', `<div class="pc-sec">${S.CAKE_SIZE[o.size]}</div>${askRows(it ? S.cakeAsked(o, it.ops).list : wants(o))}${it ? '' : `<div class="co-takes">It takes ${takes(o)}.</div>`}`));
  const P = it ? S.cakePay(s, o, it) : null; side.appendChild(el('div', 'ck-box', P ? payRows(P, 'They will pay') : `<div class="pc-row"><span>Decorating</span><b>${cash(S.lateFee(o.fee, o.late))}</b></div><div class="pc-row"><span>The cake</span><span>what goes in, by its grade</span></div>`));
  if (!it && any) side.appendChild(el('div', 'pc-note warn', S.cakeWrong(s, o, any) + '.'));
  const go = (name, then) => { for (const b of foot.children) b.disabled = true; ui.cz(name, [o.id], r => { if (r?.msg) ui.toastRes(r); if (r?.ok) { g.save(); then?.(r); } if (ui.openPanel?.key === 'cakeorders') ui.refresh(); }, 'S'); }, foot = el('div', 'ck-acts'), btn = (t, cls, go1, dis) => { const b = el('button', cls, t); b.disabled = !!dis; b.onclick = go1; foot.appendChild(b); };
  if (at) {
    if (here) btn('Hand it over', 'primary wide', () => go('giveCake', r => { ui.cakeGave = r.gave; g.sound.play('coins'); }), !it); else if (o.left) btn('Take it back', 'wide', () => go('takeCakeBack', () => g.sound.play('move'))); else btn('Leave it here for them', 'primary wide', () => go('leaveCake', () => g.sound.play('drop')), !it); side.appendChild(foot);
    if (!here && !o.left) side.appendChild(el('div', 'muted', it ? 'Left here, they collect it and pay without you.' : 'Bring the cake, boxed. Left here, they collect it and pay without you.'));
  }
}
const payRows = (P, word) => `<div class="pc-row"><span>The cake</span><span>${cash(P.base)}</span></div><div class="pc-row"><span>Decorating</span><span>${cash(P.fee)}</span></div><div class="pc-row"><span>Tip</span><span>${P.tip ? cash(P.tip) : P.fresh ? 'none: not neat enough' : 'none: not fresh'}</span></div><div class="pc-row co-sum"><span>${word}</span><b>${cash(P.total)}</b></div>`;
// handed over: the lid comes off, the cake once more, and what they say
function thanks(ui, body, G) {
  const o = G.order, row = el('div', 'ck-row'), left = el('div', 'co-left'), side = el('div', 'ck-side'), cv = cakePicture(G.cake.tiers, G.cake.ops, 'box'); body.appendChild(row); row.append(left, side); left.appendChild(cv); let t0 = performance.now(), up = false;
  const say = G.pay.tip ? o.name ? `Oh, it's perfect! ${o.name} will love it.` : 'Oh, it\'s perfect! Everybody will want to know who made it.' : G.pay.fresh ? 'Lovely. Just what I asked for.' : 'It looks lovely. A day old, is it?', who = el('div', 'ao-who'); who.append(face(o), el('div', 'ao-say', `"${say}"`)); side.append(who, el('div', 'ck-box', payRows(G.pay, `${o.who} paid`)));
  const a = el('div', 'ck-acts'), b = el('button', 'primary wide', 'Done'); b.onclick = () => ui.closePanel(); a.appendChild(b); side.appendChild(a); const step = now => { if (!cv.isConnected) return; const t = now - t0; if (t > 900) { if (!up) { up = true; ui.game.sound.play('win'); } cv.look('front', Math.min(1, (t - 900) / 2600) * Math.PI * 2); if (t > 3500) return; } requestAnimationFrame(step); }; requestAnimationFrame(step);
}

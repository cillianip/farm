// Build 765 (Cillian: any picture can be looked at up close by clicking it): a big frame over everything. Click in it to go in
// closer and move about with the pointer, click again to come back out; the cross, Esc or outside the frame puts it away.
// A canvas may carry `zoom`: { img() the picture itself, title, seen() when opened, done() when closed }; else what it shows is copied.
let box = null;
export const zoomOpen = () => !!box;
export function closeZoom() { if (!box) return; const b = box; box = null; window.removeEventListener('keydown', b.key, true); b.el.remove(); b.done?.(); }
export function openZoom(cv) {
  closeZoom(); const Z = cv.zoom || {}, src = Z.img?.() || cv, el = document.createElement('div'); el.className = 'az';
  el.innerHTML = '<div class="az-in"><div class="az-bar"><b></b><button aria-label="Close">×</button></div><div class="az-pic"><canvas></canvas></div><div class="az-tip">Click the picture to go closer</div></div>';
  el.querySelector('b').textContent = Z.title || 'Picture'; const c = el.querySelector('canvas'), pic = el.querySelector('.az-pic'), tip = el.querySelector('.az-tip'), room = Math.min((window.innerWidth - 60) / src.width, (window.innerHeight - 170) / src.height), k = room >= 1 ? Math.floor(room) : room;
  c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); pic.style.width = src.width * k + 'px'; pic.style.height = src.height * k + 'px'; let near = false;
  const aim = e => { const r = pic.getBoundingClientRect(); c.style.transformOrigin = `${Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100))}% ${Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100))}%`; };
  pic.onpointermove = e => { if (near) aim(e); }; pic.onclick = e => { near = !near; aim(e); pic.classList.toggle('near', near); tip.textContent = near ? 'Move about to look; click to step back' : 'Click the picture to go closer'; };
  const stop = e => e.stopPropagation(); for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'wheel', 'contextmenu']) el.addEventListener(t, stop, { passive: true });
  el.addEventListener('click', e => { e.stopPropagation(); if (e.target === el || e.target.closest('button')) closeZoom(); });
  const key = e => { e.stopImmediatePropagation(); if (['Escape', 'e', 'E'].includes(e.key)) { e.preventDefault(); closeZoom(); } };
  box = { el, key, done: Z.done }; window.addEventListener('keydown', key, true); document.body.appendChild(el); Z.seen?.();
}
// every picture there is to click: the stall's, and those on the computer's sites that are not a link to their own page
export function watchZoom() { document.addEventListener('click', e => { const c = e.target.closest?.('.ao-frame canvas, canvas.w-art'); if (c && !c.closest('[data-go]')) openZoom(c); }); }

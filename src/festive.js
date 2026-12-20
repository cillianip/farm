// Build 622: Christmas. A look only: the normal drawings stay as they are, and each decorated thing is drawn over a copy
// of its original under a key of its own, so turning it off needs no redrawing (Cillian). On by itself from 1 December
// to 6 January by the computer's clock; the switch in the Esc menu overrides either way, kept in the browser, not the
// save, so each player sees it as they like
let pref = null; try { pref = localStorage.getItem('farm-festive'); } catch { pref = null; }
export const festiveSeason = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
export const festive = () => pref === 'on' ? true : pref === 'off' ? false : festiveSeason();
export const festivePref = () => pref;
export function setFestive(v) { pref = v; try { if (v == null) localStorage.removeItem('farm-festive'); else localStorage.setItem('farm-festive', v); } catch {} }
// the bulbs' colours, in turn: red, green, gold, blue. bulb(i, frame) is the i-th bulb's colour this frame
export const LIGHTS = ['#ff4a4a', '#52d66a', '#ffd34a', '#4fa8ff'];
export const bulb = (i, frame) => LIGHTS[((i + frame) % LIGHTS.length + LIGHTS.length) % LIGHTS.length];

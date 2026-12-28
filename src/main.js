import { Game } from './game.js';
// Build 755 (Cillian: plain text first, then the font): both fonts in before the first screen is drawn, three seconds at most
const fonts = () => Promise.race([Promise.all(['8px "Press Start 2P"', '25px VT323'].map(f => document.fonts.load(f))).catch(() => {}), new Promise(r => setTimeout(r, 3000))]);
window.addEventListener('DOMContentLoaded', async () => { if (document.fonts) await fonts(); window.farm = new Game(document.getElementById('canvas')); document.getElementById('loading')?.remove(); });   // Build 318: the note shows while the files come in

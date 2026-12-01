import { Game } from './game.js';
window.addEventListener('DOMContentLoaded', () => { window.farm = new Game(document.getElementById('canvas')); document.getElementById('loading')?.remove(); });   // Build 318: the note shows while the files come in

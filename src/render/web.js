// Build 408: the shop's website art: the logos you can pick for its banner, 12×12, in a colour of your choosing.
import { pixelDrawer, makeCanvas } from './palette.js';

const cache = new Map();
function sprite(key, w, h, draw) {
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); cache.set(key, c); return c;
}
const SHAPES = {
  leaf: (P, c, d) => { for (let i = 0; i < 9; i++) { const w = Math.round(5 - Math.abs(i - 4) * 1.1); P.rect(6 - w + Math.round(i / 3), 1 + i, w * 2, 1, c); } P.rect(6, 3, 1, 8, d); P.px(5, 11, d); },
  carrot: (P, c, d) => { for (let i = 0; i < 8; i++) P.rect(5 - Math.max(0, 2 - Math.floor(i / 3)), 3 + i, 1 + 2 * Math.max(0, 2 - Math.floor(i / 3)) + 1, 1, c); P.rect(4, 0, 1, 3, '#5fa14a'); P.rect(6, 0, 1, 3, '#5fa14a'); P.rect(5, 1, 1, 2, '#5fa14a'); P.px(5, 6, d); P.px(6, 8, d); },
  sun: (P, c, d) => { P.disc(6, 6, 3, c); for (const [x, y] of [[6, 0], [6, 11], [0, 6], [11, 6], [2, 2], [10, 2], [2, 10], [10, 10]]) P.rect(x, y, 1, 1, c); P.px(5, 5, d); },
  barn: (P, c, d) => { P.rect(2, 5, 8, 6, c); P.rect(1, 4, 10, 1, d); P.rect(3, 2, 6, 2, d); P.rect(5, 1, 2, 1, d); P.rect(5, 7, 2, 4, d); },
  drop: (P, c, d) => { for (let i = 0; i < 10; i++) { const w = i < 4 ? i : Math.round(4 - Math.max(0, i - 7)); P.rect(6 - w, 1 + i, w * 2 || 1, 1, c); } P.px(4, 6, '#ffffff'); },
  star: (P, c, d) => { P.rect(5, 0, 2, 3, c); P.rect(1, 4, 10, 2, c); P.rect(3, 6, 6, 2, c); P.rect(2, 8, 3, 3, c); P.rect(7, 8, 3, 3, c); P.rect(4, 3, 4, 1, c); P.px(6, 5, d); },
};
const darker = hex => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.round(v * 0.6)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
export const webLogo = (kind, colour = '#3b2314') => sprite('weblogo' + kind + colour, 12, 12, P => (SHAPES[kind] || SHAPES.leaf)(P, colour, darker(colour)));

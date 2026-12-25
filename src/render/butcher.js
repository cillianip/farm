// The butcher's art (Build 333): the shop front on its lane off the square, the shop inside (a tiled floor, white tiles
// on the walls, the counter with its glass case, the cold room's steel door), and the cuts as pocket icons. Pixel art at
// 1 unit = 1 pixel, cached.
import { pixelDrawer, makeCanvas, ownOutline } from './palette.js';   /* 603; 605: no shadows */
import { drawText } from './font.js';
import { grid } from './sprites.js';

const cache = new Map();
function sprite(key, w, h, draw, outline = null) {   /* Build 573: outline 'own' as in sprites.js */
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = makeCanvas(w, h); draw(pixelDrawer(ctx), ctx); if (outline === 'own') ownOutline(ctx, w, h); cache.set(key, c); return c;
}
const label = (ctx, t, cx, y, col) => drawText(ctx, t, Math.round(cx - (t.length * 4 - 1) / 2), y, col, 1, null);
const GREEN = ['#2f5a3e', '#3f7a58', '#21402c', '#5c9a74'], TILE = ['#f2efe8', '#d9d4c8', '#ffffff'], RED = '#c4453a', GOLD = '#e9c25a';

// Build 701 (Cillian: a window's flash should cut through, so it reads as alive, not a still frame): now and then a band of light
// runs across a pane on the slant, a bright stripe and a faint one beside it, then the glass rests. w×h in sprite pixels
export function glassSweep(ctx, x, y, w, h, u, now, period = 6500, run = 700, phase = 0) {   /* phase: panes on one front catch it one after another */
  const t = ((now + phase) % period) / run; if (t >= 1) return; const pos = Math.round(-h + t * (w + h + 6)); ctx.save(); ctx.beginPath(); ctx.rect(x, y, w * u, h * u); ctx.clip();
  for (let r = 0; r < h; r++) { const c = pos + (h - 1 - r); ctx.fillStyle = 'rgba(255,255,255,0.42)'; ctx.fillRect(x + c * u, y + r * u, 2 * u, u); ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(x + (c + 4) * u, y + r * u, u, u); }
  ctx.restore();
}
// The front (80×72): a slate roof edge, a green fascia with BUTCHER in gold, a red and white awning over the big window
// (a glass case inside, a few cuts on show), a green tiled base, the door on the right with a glass pane
export function butcherFrontSprite(open = false) {
  return sprite(`bFront${open ? 1 : 0}`, 80, 72, (P, ctx) => {
    P.rect(0, 0, 80, 4, '#4a4f5a'); P.rect(0, 3, 80, 1, '#2f333b'); P.rect(66, 0, 6, 2, '#7a3a2a');   // the roof's edge, a chimney pot
    P.rect(1, 4, 78, 60, TILE[0]); for (let y = 24; y < 52; y += 4) P.rect(1, y, 78, 1, TILE[1]); for (let y = 24; y < 52; y += 4) for (let x = (y / 4) % 2 ? 1 : 5; x < 79; x += 8) P.px(x, y + 1, TILE[1]);   // white tiles
    P.rect(4, 6, 72, 10, GREEN[2]); P.rect(5, 7, 70, 8, GREEN[0]); P.rect(5, 7, 70, 1, GREEN[3]); label(ctx, 'BUTCHER', 40, 9, GOLD);   // the fascia
    for (let x = 2; x < 78; x++) { const red = Math.floor((x - 2) / 6) % 2 === 0; P.rect(x, 17, 1, 6, red ? RED : '#f7f1e6'); if (x % 6 < 3) P.px(x, 23, red ? RED : '#f7f1e6'); }   // the awning, scalloped
    P.rect(2, 17, 76, 1, '#8a2c24'); P.rect(2, 22, 76, 1, 'rgba(0,0,0,0.12)');
    P.rect(5, 27, 42, 25, '#3a2c26'); P.rect(6, 28, 40, 23, '#5c4a40');   // the window: the shop inside
    P.rect(8, 40, 36, 9, '#b8c8cc'); P.rect(8, 40, 36, 1, '#e6f0f2'); P.rect(8, 48, 36, 1, '#7a8a8e');   // the glass case
    for (const [x, c] of [[10, '#f0d2b4'], [17, '#e8a08a'], [24, '#d98a6a'], [31, '#f0d2b4'], [38, '#e8a08a']]) { P.rect(x, 43, 5, 3, c); P.px(x, 43, '#fff3e6'); }   // cuts on trays
    P.rect(18, 31, 16, 6, '#efe6d2'); P.rect(19, 32, 14, 1, '#7a5a3a'); P.rect(19, 34, 10, 1, '#7a5a3a');   // a price card
    P.rect(6, 28, 1, 23, 'rgba(255,255,255,0.25)');   // the glass's lit edge (701: the shine runs across it, glassSweep)
    P.rect(1, 52, 78, 12, GREEN[1]); for (let x = 1; x < 79; x += 6) P.rect(x, 52, 1, 12, GREEN[0]); P.rect(1, 52, 78, 1, GREEN[3]); P.rect(1, 58, 78, 1, GREEN[0]);   // the green tiled base
    P.rect(53, 26, 20, 38, '#2a1e18'); P.rect(54, 27, 18, 37, open ? '#100c0a' : GREEN[0]);   // the door
    if (!open) { P.rect(55, 29, 17, 14, '#a8c4ca'); P.rect(55, 29, 17, 1, '#e6f0f2'); P.rect(57, 46, 12, 1, GREEN[2]); P.rect(57, 52, 12, 1, GREEN[2]); P.px(69, 47, GOLD); P.px(69, 48, '#b8902a'); label(ctx, 'OPEN', 63, 33, RED); }
    P.rect(50, 64, 26, 3, '#b8b0a0'); P.rect(50, 64, 26, 1, '#d8d0c0'); P.rect(0, 64, 80, 1, 'rgba(0,0,0,0.25)');   // the step
  });
}
// inside: the floor, small black and white tiles; the walls, white tiles over a green band; the edge, dark wood
export const butcherFloorTile = (x, y) => sprite(`bFloor${(x + y) % 2}`, 16, 16, P => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) P.rect(i * 4, j * 4, 4, 4, (i + j + x + y) % 2 ? '#2b2b30' : '#e9e6df'); P.rect(0, 0, 16, 1, 'rgba(0,0,0,0.06)'); });
export const butcherWallTile = row => sprite(`bWall${row}`, 16, 16, P => { P.rect(0, 0, 16, 16, TILE[0]); for (let y = 3; y < 16; y += 4) P.rect(0, y, 16, 1, TILE[1]); for (let y = 0; y < 16; y += 4) P.px((y / 4) % 2 ? 3 : 11, y + 1, TILE[1]); if (row === 1) { P.rect(0, 10, 16, 4, GREEN[1]); P.rect(0, 10, 16, 1, GREEN[3]); P.rect(0, 14, 16, 2, '#cfc9bc'); } });
export const butcherEdgeTile = () => sprite('bEdge', 16, 16, P => { P.rect(0, 0, 16, 16, '#3e2a1c'); P.rect(0, 0, 16, 1, '#5a3e2a'); P.rect(0, 8, 16, 1, '#2e1e14'); });
// the counter (112×26): a wooden back where the butcher works, a glass case in front with the cuts on trays
export function butcherCounterSprite(w = 112) {
  return sprite(`bCounter${w}`, w, 26, P => {
    P.rect(0, 0, w, 4, '#8a5a34'); P.rect(0, 0, w, 1, '#b07a4a');   // the top, a wooden board
    P.rect(0, 4, w, 18, '#2a1e18'); P.rect(1, 5, w - 2, 16, '#b8c8cc'); P.rect(1, 5, w - 2, 1, '#e6f0f2');   // the glass
    for (let k = 0, x = 4; x + 12 < w; k++, x += 15) { P.rect(x, 12, 12, 6, '#f2efe8'); const c = ['#f0d2b4', '#e8a08a', '#d98a6a'][k % 3]; P.rect(x + 1, 13, 10, 4, c); P.rect(x + 2, 13, 3, 1, '#fff3e6'); P.rect(x + 6, 9, 4, 3, '#efe6d2'); P.px(x + 7, 10, '#7a5a3a'); }   // trays of cuts, a price card on each
    P.rect(1, 18, w - 2, 1, '#7a8a8e'); P.rect(0, 22, w, 4, GREEN[1]); P.rect(0, 22, w, 1, GREEN[3]);
    for (let k = 0; k < 10; k++) P.px(6 + k * 2, 6 + k, 'rgba(255,255,255,0.35)');
  }, 'own');
}
export const chopBlockSprite = () => sprite('bBlock', 16, 18, P => { P.rect(2, 4, 12, 13, '#8a5a34'); P.rect(2, 4, 12, 3, '#c49060'); for (const x of [4, 8, 11]) P.px(x, 5, '#8a5a34'); P.rect(2, 16, 12, 1, '#5a3a1c'); P.rect(4, 1, 2, 5, '#5a3a1c'); P.rect(3, 0, 6, 3, '#c8ccd2'); P.rect(3, 0, 6, 1, '#eef0f2'); });   // a block with a cleaver in it
export const coldDoorSprite = () => sprite('bCold', 28, 30, P => { P.rect(0, 0, 28, 30, '#7d8a92'); P.rect(2, 2, 24, 28, '#aab6bd'); P.rect(2, 2, 24, 1, '#d6dee2'); P.rect(21, 12, 3, 8, '#5d6870'); P.rect(22, 13, 1, 6, '#d6dee2'); for (const y of [6, 24]) P.rect(3, y, 4, 2, '#5d6870'); P.rect(7, 4, 12, 5, '#3f6a8a'); P.rect(8, 5, 10, 1, '#cfe6f2'); });   // the cold room's steel door, a blue sign on it
export const butcherStoolSprite = () => sprite('bStool', 12, 14, P => { P.rect(1, 2, 10, 3, '#8a5a34'); P.rect(1, 2, 10, 1, '#b07a4a'); for (const x of [2, 9]) P.rect(x, 5, 1, 8, '#5a3a1c'); P.rect(2, 9, 8, 1, '#5a3a1c'); });

// the cuts (16×16): a whole bird, plucked and plump, its legs up; a breast; a leg; the bones, tied for stock. Each on a
// sheet of butcher's paper
const WHOLE = ['................', '..oo........oo..', '.ohho......ohho.', '..oho......oho..', '...oso....oso...', '...osooooooso...', '..osssssssssso..', '.osshhsssssssso.', '.osshssssssssSo.', '.ossssssssssSSo.', '..ossssssssSSo..', '...oooooooooo...', 'pppppppppppppppp', 'PPPPPPPPPPPPPPPP'];
const BREAST = ['......oooo......', '....oosssso.....', '...oshhsssso....', '..oshssssssso...', '..osssssssssso..', '..ossssssssSSo..', '...ossssssSSo...', '....ooSSSSoo....', '......oooo......', 'pppppppppppppppp', 'PPPPPPPPPPPPPPPP'];
const LEG = ['..........WW....', '.........WhhW...', '..........WhW...', '.........WhW....', '....oooooWo.....', '...ossssssso....', '..osshhsssso....', '..osshsssssSo...', '..ossssssSSSo...', '...osssSSSSo....', '....oooooo......', 'pppppppppppppppp', 'PPPPPPPPPPPPPPPP'];
const MEAT = { o: '#9a5a44', s: '#f2c4a4', S: '#dc9c80', h: '#fff0e4', W: '#a8987c', p: '#e8dcc0', P: '#c9b894' };
// Build 343: a steel rail on the wall with two plucked birds hung by their feet from its hooks; a string of sausages on a nail
export const meatRailSprite = () => sprite('bRail', 35, 20, (P, ctx) => {
  P.rect(0, 0, 2, 5, '#5d6870'); P.rect(33, 0, 2, 5, '#5d6870'); P.rect(0, 2, 35, 2, '#8a949c'); P.rect(0, 2, 35, 1, '#c8d0d6');   // the rail on its brackets
  for (const hx of [8, 25]) { P.rect(hx, 4, 1, 3, '#5d6870'); P.px(hx + 1, 6, '#5d6870'); ctx.drawImage(hungBird(), 0, 1, 16, 12, hx - 7, 6, 16, 12); }   // the hooks, a bird on each (603: its own 16-px drawing)
});
export const sausageSprite = () => sprite('bSausage', 5, 20, P => {
  P.rect(1, 0, 2, 2, '#5d6870'); P.px(2, 2, '#e8dcc0');   // the nail, the string
  for (let k = 0; k < 4; k++) { const y = 3 + k * 4; P.rect(1, y, 3, 3, '#b8574a'); P.px(1, y, '#d8806e'); P.px(3, y + 2, '#8a3a30'); if (k < 3) P.px(2, y + 3, '#e8dcc0'); }
});
const hungBird = () => sprite('meat-hung', 16, 16, P => grid(P, WHOLE, MEAT, 0, 1));
// Build 604 (Cillian: the board gone, the whole 24 used, the cuts themselves drawn better; his steak as the model):
// every cut stands alone with its own outline (605: no shadow). 605: the drumsticks thicker, knuckle, short shin and
// meat widening into the body; the roast seen from its end, the fat spiral showing, the body going back under its strings;
// the mince a round heap; the marrow paler. 606 (Cillian: too big in the pocket): the steak, roast and mince drawn
// smaller, 18 across at most, leaving the frame's margin; the bird, breast and leg stay as he passed them. 608 (Cillian:
// the bones not crossed, the mince not round, the roast's lines read as bones): two bones laid side by side; the mince
// a loose lumpy heap; the roast's cut end plain, a rim of fat and a few flecks. 609 (Cillian: the knots made a T, not
// string): three strings round the joint with nothing showing on top, a fat cap along the body, marbling and a sheen.
// 611 (Cillian: the wrong structure, no edit would save it): the roast remodelled as a rolled joint seen from the side,
// a plump oblong with rounded ends, pinched in where each of the three strings goes round it so the meat bulges
// between them, the fat cap along the top with its underside in shade, marbling and a sheen on each bulge; no cut end. The bird:
// plucked, breast up, the drumsticks raised, the neck end at the left; a breast fillet with its strip of fat; a drumstick,
// the bone coming out of the thin end. Beef: a thick steak with a fat cap and marbling; a rolled roast tied with string;
// a heap of mince; two marrow bones cut across, the marrow showing
const CUT = { s: '#f2c4a4', S: '#dc9c80', h: '#fff0e4', d: '#c67c5c', W: '#b8a888', w: '#e8dcc4', p: '#f0b8a0', P: '#d8907a', q: '#fbe0d0', f: '#fff4ea',
  r: '#c23b2e', R: '#9a2a20', m: '#e8786a', M: '#f4a898', c: '#f4ecdc', C: '#d8ccb4', t: '#efe3c4', T: '#c9b894', b: '#f1e8d6', B: '#cbbfa6', o: '#fffdf8', n: '#f3dcd0', N: '#ddbcac' };   /* 605: the marrow paler; 608: o, the bone's shine */
const WHOLE24 = ['................whhw..', '.....whhw......whhhhw.', '....whhhhw......wWw...', '.....wWw.......sssS...', '....sssSs.....ssssS...', '....ssssSs...sssssS...', '....sssssS..ssssssS...', '....ssSSSssssSSSSs....', '..sshhssssssssssssss..', '.sshhsssssssssssssSs..', '.sdhsssssssssssssSSs..', '.sddsssssssssssssSSs..', '.ssdsssssssssssssSSs..', '..ssssssssssssssSSS...', '...sssssssssssSSSS....', '....SSSSSSSSSSSS......', '......SSSSSSSS........'];
const BREAST24 = ['....ppppp.............', '..pppqqpppp...........', '.ppqqqpppppppp........', '.ppqqppppppppppp......', 'pppqpppppffpppppp.....', 'ppppppppppffppppppp...', 'pppppppppppffpppppppp.', 'pppppppppppppffpppppp.', 'pPppppppppppppffpppppp', 'pPPpppppppppppppfpppp.', '.PPPpppppppppppppPPP..', '..PPPPpppppppppPPP....', '....PPPPPPPPPPP.......', '.......PPPPP..........'];
const LEG24 = ['..................ww..', '.................whhw.', '................whhww.', '...............wwhw...', '..............wWw.....', '.............wW.......', '............sWs.......', '...........ssWsS......', '.........ssssssS......', '.......ssssssssS......', '.....sshhsssssssS.....', '....sshhhssssssssS....', '...sshhssssssssssS....', '..ssshsssssssssssS....', '..ssssssssssssssSS....', '.sssssssssssssssSS....', '.ssssssssssssssSSS....', '.sssssssssssssSSS.....', '..ssssssssssssSS......', '...SSsssssssSSS.......', '.....SSSSSSSS.........'];
const STEAK24 = ['...cccccccccccc...', '.cCcccccccccccccR.', '.CCCrrrrrrrrrrrrR.', 'ccCrrrrrrrrmrrmrRR', 'ccCrrmmrrrrrrrrrRR', 'ccrrrrrrrrrrrmrrRR', 'ccrrrrrrrmmrrrrrRR', 'ccrrmrrrrrrrrrrrRR', 'ccrrrrrmmrrrmrrrRR', '.crrrrrrrrrrrrrrR.', '.RRRRRRRRRRRRRRRR.', '...RRRRRRRRRRRR...'];
const ROAST24 = ['..................', '...cc.ccc.ccc.c...', '..cccTcccTcccTcc..', '.ccCCTCCCTCCCTCcc.', '.cCrrTrrrTrrrTrCc.', 'cCmmrtmmrtmmrtmmCc', 'RrrrrtrrrtrrrtrrRR', 'RrrcctrrrtrcctrcRR', '.RcrrtrcrtrrrtrrR.', '.RrrrtcrrtcrrtcrR.', '..RRR.RRR.RRR.RR..', '..................'];   /* 611: remodelled, see above */
const MINCE24 = ['..................', '..................', '........M.r.......', '.....r.Mrmm.r.....', '...r.rrrrrMrmR....', '...mrrmmrrrRrMrR..', '..rrmrrrmMrmmmrR..', '.rrrRMmrrRrrrrrrR.', '.rmmrrRmrrmmrrmMR.', 'rmMrrmrrrmrrrmrRrR', 'RRRRRRRRRRRRRRRRRR'];
const BONES24 = ['........................', '.................oo.....', '...............obbbo....', '...............bbbbo....', '.oo.......ooooobbbb.....', 'obbboooooobbbbbbbbbb....', 'obbbbbbbbbBBBBBbbBBB....', '.bbbbBBBBB.......BB.....', 'bbbbb...................', 'bbBBB...................', '.BB.....................', '........................', '.....................oo.', '...................obbbo', '...................bbbbo', '.....oo.......ooooobbbb.', '....obbboooooobbbbbbbbbb', '....obbbbbbbbbBBBBBbbBBB', '.....bbbbBBBBB.......BB.', '....bbbbb...............', '....bbBBB...............', '.....BB.................'];   /* 608: two bones side by side */
const SLICE24 = ['....rrrrrr....', '..rrrrrrrrrr..', '.rrrbbbbbbrrr.', '.rrbbbbbbbbrr.', 'rrbbbnnnnbbbrr', 'rrbbnnnnnnbbrr', 'rrbbnnnnNnbbrr', 'rrbbnnnNNNbbrr', 'rrbbbnNNNbbbrr', '.rrbbbbbbBbrr.', '.rrrbbbBBrrrr.', '..rrRRRRRRrr..', '....RRRRRR....'];
export function meatIcon(cut = 'whole') {
  return sprite(`meat4:${cut}`, 24, 24, P => {
    if (cut === 'whole') return grid(P, WHOLE24, CUT, 1, 4);
    if (cut === 'breast') return grid(P, BREAST24, CUT, 1, 5);
    if (cut === 'leg') return grid(P, LEG24, CUT, 1, 1);
    if (cut === 'steak') { grid(P, STEAK24, CUT, 3, 6); P.px(7, 7, '#f8d0c0'); P.px(8, 7, '#f8d0c0'); return; }   // a shine on the fat cap (606: 18 wide, not 22)
    if (cut === 'roast') return grid(P, ROAST24, CUT, 3, 6);   // 606: smaller; 608: the cut end plain; 609: three plain strings, a fat cap, marbling; 611: remodelled
    if (cut === 'mince') return grid(P, MINCE24, CUT, 3, 7);   // 608: a loose heap, 18 across, strands through it
    if (cut === 'beefbones') { grid(P, SLICE24, CUT, 1, 3); grid(P, SLICE24, CUT, 9, 8); return; }   // two slices, the near one in front
    grid(P, BONES24, CUT, 0, 1);   // 608 (Cillian: not crossed): two bones laid side by side, rising a little to the right
  }, 'own');
}
function meatIcon16(cut = 'whole') {   // the 16-px cuts are not drawn anywhere since 603; kept a build in case a renderer is found wanting one
  return sprite(`meat2:${cut}`, 16, 16, P => {
    if (cut === 'whole') return grid(P, WHOLE, MEAT, 0, 1);
    // Build 370: beef: a T-bone steak, a tied roast, mince on butcher's paper, a marrow bone
    if (cut === 'steak') { P.rect(2, 4, 12, 9, '#f2e6d0'); P.rect(3, 5, 10, 7, '#b8322a'); P.rect(3, 5, 10, 1, '#d4493e'); P.rect(4, 11, 8, 1, '#8a2219'); P.rect(8, 5, 1, 7, '#f4ecdc'); P.rect(5, 8, 7, 1, '#f4ecdc'); P.px(5, 6, '#e06a5c'); P.px(11, 9, '#e06a5c'); P.rect(1, 13, 14, 1, 'rgba(40,20,10,0.25)'); return; }
    if (cut === 'roast') { P.rect(2, 6, 12, 7, '#9c3a26'); P.rect(2, 6, 12, 2, '#c4573e'); P.rect(2, 12, 12, 1, '#6e2416'); P.rect(1, 7, 1, 5, '#e8d8bc'); P.rect(14, 7, 1, 5, '#e8d8bc'); for (const x of [5, 8, 11]) P.rect(x, 6, 1, 7, '#efe3c4'); P.rect(1, 13, 14, 1, 'rgba(40,20,10,0.25)'); return; }
    if (cut === 'mince') { P.rect(1, 11, 14, 3, '#f4efe2'); P.rect(1, 13, 14, 1, '#cfc6b2'); P.rect(3, 7, 10, 5, '#c0453a'); P.rect(5, 5, 6, 2, '#c0453a'); for (const [x, y] of [[4, 8], [7, 6], [10, 9], [6, 10], [9, 7], [12, 10], [5, 11]]) P.px(x, y, '#e8857a'); for (const [x, y] of [[6, 8], [9, 10], [11, 8], [7, 11]]) P.px(x, y, '#8a2a20'); return; }
    if (cut === 'beefbones') { P.rect(3, 7, 10, 3, '#f1e8d6'); P.rect(1, 5, 4, 3, '#f1e8d6'); P.rect(1, 9, 4, 3, '#f1e8d6'); P.rect(11, 5, 4, 3, '#f1e8d6'); P.rect(11, 9, 4, 3, '#f1e8d6'); P.rect(6, 8, 4, 1, '#c26a54'); P.rect(3, 9, 10, 1, '#cbbfa6'); P.rect(1, 12, 14, 1, 'rgba(40,20,10,0.25)'); return; }
    if (cut === 'breast') return grid(P, BREAST, MEAT, 0, 4);
    if (cut === 'leg') return grid(P, LEG, { ...MEAT, h: '#f8f2e6' }, 0, 2);
    P.rect(2, 12, 12, 3, MEAT.p); P.rect(2, 14, 12, 1, MEAT.P); for (const [x, y] of [[3, 6], [6, 4], [9, 6]]) { P.rect(x, y, 2, 8, '#f4ecdc'); P.rect(x, y, 2, 1, '#ffffff'); P.rect(x, y + 7, 2, 1, '#c9bca4'); } P.rect(2, 9, 12, 1, '#b5532b');   // the bones, tied with string
  });
}

// Build 818: choices of the player at this screen, kept in the browser rather than the save
const KEY = 'farm-friend-pages';
let pages = false; try { pages = localStorage.getItem(KEY) === 'on'; } catch {}
// open the full page (a recipe, a guide, the kitchen going up) when a friend opens something; off: a line of words only
export const friendPages = () => pages;
export function setFriendPages(on) { pages = !!on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {} }
// Build 819: the soft edges, the double sight and the sway of a tipsy screen. Off by itself where the computer asks for less motion
const TKEY = 'farm-tipsy-screen';
let tipsy = null; try { tipsy = localStorage.getItem(TKEY); } catch {}
const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
export const tipsyScreen = () => (tipsy == null ? !calm() : tipsy === 'on');
export function setTipsyScreen(on) { tipsy = on ? 'on' : 'off'; try { localStorage.setItem(TKEY, tipsy); } catch {} }
// what a friend did, in a line. `id`: the page's; `who`: whose doing, or null when sales opened it
const DID = { bakery: 'opened the bakery', soup: 'opened soup in the kitchen', pie: 'opened pies in the kitchen', truck: 'bought the truck', shop: 'opened the online shop', warehouse: 'put a crane in the warehouse', cheese: 'had the ageing cave dug', kitchen: 'built the kitchen' };
export const pageLine = (id, who, name = '') => (id === 'jam' ? '' : who && DID[id] ? `${who} ${DID[id]}` : `New: ${name || id}`);

// Items and slot inventories. Items: {kind, qty, species?, q?, fert?, tool?, unknown?}
// kinds: tool, seed, crop, fert, sprinkler, pump (level = tier), pipe (a section to lay), generator, line (a section of power line), belt (a section of belt), fuel (a can for a generator or an engine), picker, hopper, dryer, withered (a dead plant the hoe cleared), pulled (a living plant the hoe dug up),
// product (something made from a crop: {product: 'dried', species, q})
import { CONFIG } from './config.js';
import { pieceWord } from './board.js';
import { meatBand } from './economy.js';

export const madeKey = it => (it.made == null ? '' : ':' + Math.floor(it.made / 1440)) + (it.fz ? 'f' : '');   // Build 252: food that goes off stacks by the day it was made (a frozen one by itself)
export const itemKey = it => it.kind === 'picture' ? `picture:${it.pic}` : it.kind === 'path' ? `path:${it.path}` : it.kind === 'lamp' ? `lamp:${it.lamp}` : it.kind === 'cup' ? `cup:${it.sk ?? ''}:${it.season || ''}` : it.kind === 'layer' || it.kind === 'icing' ? `${it.kind}:${it.name}:${it.grade}:${it.raw}:${it.gain}${madeKey(it)}` : it.kind === 'chopped' ? `chopped:${it.species}:${it.q || 0}${it.size > 1 ? ':z' + it.size : ''}${madeKey(it)}` : it.kind === 'slice' ? `slice:${it.name}:${it.grade}:${it.w}${it.dish === 'cheese' ? `:${it.ripe || 0}` : madeKey(it)}` : it.kind === 'dish' || it.kind === 'loose' ? `${it.kind}:${it.name}:${it.grade}:${it.each}${madeKey(it)}` : it.kind === 'bottle' ? `bottle:${it.sips ?? 0}` : it.kind === 'fert' ? `fert:${it.fert.id || it.fert.name}` : `${it.kind}:${it.species || ''}:${it.q || 0}:${it.tool || ''}${it.level ? ':' + it.level : ''}${it.product ? ':' + it.product : ''}${it.f != null && it.f !== 1 ? ':f' + it.f : ''}${it.u ? ':u' : ''}${it.kind === 'meat' || it.kind === 'milk' || it.kind === 'butter' ? madeKey(it) : ''}`;
// Build 316: an item as a pile on a belt or in a crate: crops and dried goods as they are, an egg as its grain with product 'egg'
export const asPile = it => ({ species: it.species, q: it.q || 0, qty: it.qty, ...(it.u ? { u: 1 } : {}), ...(it.kind === 'egg' ? { product: 'egg' } : it.kind === 'milk' ? { product: 'milk', ...(it.made != null ? { made: it.made } : {}) } : it.kind === 'meat' ? { product: `m:${it.product}:${it.level ?? 1}${it.f != null && it.f !== 1 ? ':' + it.f : ''}`, ...(it.made != null ? { made: it.made } : {}) } : it.product ? { product: it.product } : {}) });   // Build 333: meat as 'm:' and its cut
export const isFood = it => !!it && (it.kind === 'crop' || it.kind === 'product');   // what sells as food: at the cart, on the counter
export const makeInventory = n => ({ slots: new Array(n).fill(null) });
export const stackable = it => it.kind !== 'tool' && it.kind !== 'bottle' && it.kind !== 'tray' && it.kind !== 'caketin' && it.kind !== 'cake' && it.kind !== 'picture' && it.kind !== 'hen' && it.kind !== 'rooster' && it.kind !== 'bcrate';   // Build 332: a bird you carry is herself (her age, what she ate); Build 336: a crate of birds is its own   // Build 153: a bottle is its own thing (its sips left)
// true when addItem would take all of it (a stack with room, or a free slot)
// how high a stack goes: pockets hold few crops and few bags (Build 212: a basket adds pockets, not stack); seeds and parts stack high; a chest or a counter stacks everything high; a barrow has its own cap
export const stackMax = (inv, item) => { if (item.kind === 'bcrate') return inv?.pocket ? 0 : 1; if (item.kind === 'bird' && !inv?.pocket) return CONFIG.hens.crateHolds;   // Build 336: no crate of birds in a pocket; a crate holds four
  if (inv?.pocket) { if (item.kind === 'crop' || item.kind === 'product' || item.kind === 'egg' || item.kind === 'milk' || item.kind === 'butter' || item.kind === 'bird' || item.kind === 'meat') return CONFIG.inventory.cropStack[0]; if (item.kind === 'fert') return CONFIG.inventory.fertStack; } return inv?.stackCap || CONFIG.inventory.stack; };
export const hasRoom = (inv, item) => { if (stackMax(inv, item) <= 0) return false; const key = itemKey(item); return inv.slots.some(s => !s || (stackable(item) && itemKey(s) === key && s.qty + item.qty <= stackMax(inv, item))); };

// how many of this item would fit (Build 93)
export function roomFor(inv, item) { const key = itemKey(item), max = stackMax(inv, item); if (!stackable(item)) return inv.slots.filter(s => !s).length; let n = 0; for (const s of inv.slots) { if (!s) n += max; else if (itemKey(s) === key) n += Math.max(0, max - s.qty); } return n; }
// returns leftover quantity (0 if all added)
export function addItem(inv, item) {
  let qty = item.qty;
  const key = itemKey(item);
  const max = stackMax(inv, item); if (max <= 0) return qty;
  if (stackable(item)) for (const s of inv.slots) {
    if (s && itemKey(s) === key && s.qty < max) { const take = Math.min(max - s.qty, qty); if (item.made != null && s.made != null) s.made = (s.made * s.qty + item.made * take) / (s.qty + take); if (item.fz) s.fz = Math.max(s.fz || 0, item.fz); s.qty += take; qty -= take; if (!qty) return 0; }
  }
  for (let i = 0; i < inv.slots.length && qty > 0; i++) {
    if (!inv.slots[i]) { const take = stackable(item) ? Math.min(max, qty) : 1; inv.slots[i] = { ...item, qty: take }; qty -= take; }
  }
  return qty;
}
export function countItem(inv, key) { return inv.slots.reduce((n, s) => n + (s && itemKey(s) === key ? s.qty : 0), 0); }
export function removeFromSlot(inv, i, n = 1) {
  const s = inv.slots[i]; if (!s) return null;
  const take = Math.min(n, s.qty);
  const out = { ...s, qty: take };
  s.qty -= take; if (s.qty <= 0) inv.slots[i] = null;
  return out;
}
export function removeByKey(inv, key, n) {
  let left = n;
  for (let i = 0; i < inv.slots.length && left > 0; i++) { const s = inv.slots[i]; if (s && itemKey(s) === key) { const r = removeFromSlot(inv, i, left); left -= r.qty; } }
  return n - left;
}
export function growInventory(inv, extra) { for (let i = 0; i < extra; i++) inv.slots.push(null); }
export function itemName(it, species) {
  if (!it) return '';
  if (it.kind === 'tool') return it.tool === 'hoe' ? 'Hoe' : 'Watering can';
  if (it.kind === 'seed') return (species[it.species]?.genome?.corm || 0) >= 0.5 ? `${species[it.species]?.name || '?'} corm${it.qty === 1 ? '' : 's'}` : `${species[it.species]?.name || '?'} seeds`;   // Build 463: a corm, not seeds
  if (it.kind === 'crop') return `${species[it.species]?.name || '?'}${it.q ? ' ' + '★'.repeat(it.q) : ''}`;
  if (it.kind === 'egg') return `${species[it.species]?.name || 'Grain'}-fed eggs${it.q ? ' ' + '★'.repeat(it.q) : ''}`;
  if (it.kind === 'milk') return `${species[it.species]?.name || 'Grain'}-fed milk${it.q ? ' ' + '★'.repeat(it.q) : ''}`;   // Build 360
  if (it.kind === 'butter') return `${species[it.species]?.name || 'Grain'}-fed butter${it.q ? ' ' + '★'.repeat(it.q) : ''}`;   // Build 363: a block, unwrapped
  if (it.kind === 'ale') return 'Bottle of ale';   // Build 499 (663: a bottle, the mug gone)
  if (it.kind === 'picture') return it.name || 'A picture';   // Build 795
  if (it.kind === 'cup') return `The ${it.season || 'Season'} Cup`;   // Build 542
  if (it.kind === 'bpaper') return 'Butter paper';
  if (it.kind === 'churn') return 'Butter churn';
  if (it.kind === 'cheesevat') return 'Cheese vat';   // Build 436
  if (it.kind === 'icemachine') return 'Ice cream machine';   // Build 450
  if (it.kind === 'cshelf') return 'Cave shelf';   // Build 438
  if (it.kind === 'barn') return 'Barn';
  if (it.kind === 'stable') return 'Stable';   // Build 477
  if (it.kind === 'mare') return 'Mare';
  if (it.kind === 'stallion') return 'Stallion';
  if (it.kind === 'cow') return 'Cow';
  if (it.kind === 'bull') return 'Bull';   // Build 316
  if (it.kind === 'hen') return 'Hen';
  if (it.kind === 'rooster') return 'Rooster';   // Build 332
  if (it.kind === 'bcrate') return `A crate of ${it.birds.length} ${it.birds.length === 1 ? 'bird' : 'birds'}`;   // Build 336
  if (it.kind === 'fence') return 'Fence';
  if (it.kind === 'fgate') return 'Gate';
  if (it.kind === 'meat') { const g = species[it.species]?.name || 'Grain', st = it.q ? ' ' + '★'.repeat(it.q) : ''; const b = it.level != null && it.level !== 1 ? ` (${meatBand(it.level).name})` : ''; if (CONFIG.beef.cuts[it.product] != null) return ({ steak: `${g}-fed steak`, roast: `${g}-fed beef roast`, mince: `${g}-fed beef mince`, beefbones: 'Marrow bones, for stock' })[it.product] + st;   /* Build 370: beef */ return ({ whole: `${g}-fed chicken, whole`, breast: `${g}-fed chicken breast`, leg: `${g}-fed chicken leg`, bones: `Chicken bones, for stock` })[it.product] + b + st; }   // Build 333
  if (it.kind === 'bird') return `${species[it.species]?.name || 'Grain'}-fed chickens, ${meatBand(it.level ?? 1).name}, crated${it.q ? ' ' + '★'.repeat(it.q) : ''}`;
  if (it.kind === 'coop') return 'Coop';
  if (it.kind === 'feeder') return it.level >= 1 ? 'Feeder II' : 'Feeder';   // Build 489
  if (it.kind === 'product') return `Dried ${species[it.species]?.name || '?'}${it.q ? ' ' + '★'.repeat(it.q) : ''}`;
  if (it.kind === 'fert') return it.fert.name;
  if (it.kind === 'sprinkler') return CONFIG.sprinkler.tiers[it.level || 0].name;
  if (it.kind === 'pipe') return 'Pipe';
  if (it.kind === 'pump') return CONFIG.pump.tiers[it.level || 0].name;
  if (it.kind === 'generator') return CONFIG.power.generator.tiers[Math.min(2, it.level || 0)].name;
  if (it.kind === 'line') return 'Power line';
  if (it.kind === 'fuel') return 'Fuel';
  if (it.kind === 'fueltank') return 'Fuel tank';   // Build 247
  if (it.kind === 'bin') return 'Bulk bin';   // Build 384
  if (it.kind === 'cable') return 'Solar cable';   // Build 358
  if (it.kind === 'solar') return 'Solar panel';
  if (it.kind === 'battery') return 'Battery';
  if (it.kind === 'desal') return 'Water filter';   // Build 349
  if (it.kind === 'cistern') return 'Water tank';
  if (it.kind === 'drain') return 'Drain';   // Build 718
  if (it.kind === 'fishfeeder') return 'Fish feeder';   // Build 725
  if (it.kind === 'path') return CONFIG.deco.paths[it.path].name;   // Build 791
  if (it.kind === 'lamp') return CONFIG.deco.lamps[it.lamp].name;
  if (it.kind === 'easel') return 'Picture stand';   // Build 768
  if (it.kind === 'stockboard') return 'Stock board';   // Build 734
  if (it.kind === 'pondmat') return it.qty === 1 ? 'Reed mat' : 'Reed mats';   // Build 728
  if (it.kind === 'stationplan') return "The crew's plan";   // Build 307: where to move the Power Station
  if (it.kind === 'cover') return 'Bed cover';
  if (it.kind === 'bottle') return it.sips > 0 ? `Water bottle (${it.sips}/4)` : 'Empty bottle';
  if (it.kind === 'belt') return CONFIG.power.belt.tiers[Math.min(2, it.level || 0)].name;   // Build 217: Belt, Belt II, Belt III
  if (it.kind === 'picker') return CONFIG.power.picker.tiers[Math.min(2, it.level || 0)].name;
  if (it.kind === 'planter') return CONFIG.power.planter.tiers[Math.min(2, it.level || 0)].name;
  if (it.kind === 'hopper') return 'Hopper';
  if (it.kind === 'pusher') return 'Crate pusher';
  if (it.kind === 'coverrail') return 'Cover rail';
  if (it.kind === 'dryer') return CONFIG.power.dryer.tiers[Math.min(CONFIG.power.dryer.tiers.length - 1, it.level || 0)].name;
  if (it.kind === 'chest') return CONFIG.chest.field.tiers[Math.min(CONFIG.chest.field.tiers.length - 1, it.level || 0)].name;
  if (it.kind === 'splitter') return 'Even splitter';
  if (it.kind === 'dcrate') return 'Delivery crate';
  if (it.kind === 'filter') return 'Filter';
  if (it.kind === 'gate') return 'Splitter';   // Build 314: the seed gate, renamed
  if (it.kind === 'seedrack') return 'Seed rack';   // Build 195: another one
  if (it.kind === 'compostbin') return 'Compost bin';
  if (it.kind === 'breedbench') return 'Breeding bench';   // Build 762
  if (it.kind === 'withered') return 'Withered plant';
  if (it.kind === 'dish') return it.name; if (it.kind === 'loose') return `${it.name}, unpacked`;   // Build 242: the kitchen
  if (it.kind === 'jar') return 'Empty jar'; if (it.kind === 'tub') return 'Empty tub'; if (it.kind === 'blender') return 'Stick blender';   // Build 262, 266
  if (it.kind === 'sugar') return species[it.species] ? `${species[it.species].name} sugar${it.q ? ' ' + '★'.repeat(it.q) : ''}` : 'Sugar';   /* 796 */
  if (it.kind === 'sugarworks') return 'Sugar works';
  if (it.kind === 'flour') return `${species[it.species]?.name || '?'} flour`;   // Build 248: the bakery
  if (it.kind === 'caketin') return `${it.cake.layers} cake ${it.cake.layers === 1 ? 'tin' : 'tins'}: ${it.name}`; if (it.kind === 'layer') return `${it.name} layer`; if (it.kind === 'icing') return it.name; if (it.kind === 'cake') return `${it.name}, ${['', 'one layer', 'two layers', 'three layers'][it.tiers]}`; if (it.kind === 'cakebox') return 'Cake box'; if (it.kind === 'caketable') return 'Decorating table';   /* Build 834 */
  if (it.kind === 'tray') return `Tray: ${it.name || 'dough'}`;
  { const nm = { yeast: 'Yeast', salt: 'Salt', breadbag: 'Bread bag', mill: 'Mill', crock: 'Yeast crock', bowl: 'Mixing bowl', oven: 'Oven', cutboard: 'Cutting board', fridge: 'Fridge', freezer: 'Freezer', kettle: 'Jam kettle', packer: 'Packer', mixer: 'Mixer', proofer: 'Proofer', tunnel: 'Belt oven', vat: 'Yeast vat', chopper: 'Chopper', stockpot: 'Soup kettle', piefill: 'Pie filler', piebox: 'Pie box' }[it.kind]; if (nm) return nm; }
  if (it.kind === 'cask') return it.bottles ? `Cask of ${it.name}` : 'Empty cask';   /* Build 657 */
  if (it.kind === 'chopped') return `${['', 'Chopped', 'Diced', 'Finely chopped'][it.size || 1]} ${species[it.species]?.name || '?'}${it.q ? ' ' + '★'.repeat(it.q) : ''}`;   // Build 256
  if (it.kind === 'slice') return `${pieceWord(it.dish, it.w)} · ${it.name}`;   // Build 251
  if (it.kind === 'kfloor') return 'Kitchen floor';
  if (it.kind === 'stove') return 'Stove';
  if (it.kind === 'dispatch') return 'Dispatch crate';
  if (it.kind === 'vanstop') return 'Van stop';   // Build 275
  if (it.kind === 'ksign') return 'Kitchen supplies sign';
  if (it.kind === 'pulled') return it.unknown ? 'Pulled sprout' : `Pulled ${species[it.species]?.name || 'plant'}`;
  return it.kind;
}

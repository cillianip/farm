// The how-to cards (Build 259): how each kind of dish is made, as a picture: plates joined by dotted arrows, each with
// the station and what goes into it, lit one after another. By hand and by machine. 1 unit = 1 pixel, drawn big.
import { cheeseVatSprite } from './kitchen.js';   // Build 437
import { cakeBoxIcon } from './cakeart.js';   // Build 836
import { wheelIcon, cshelfSprite } from './cave.js';
import { makeCanvas, hsl } from './palette.js';
import { produceSprite } from './crops.js';
import { WILD_BASES, WILD_NAMES, makeSpecies } from '../genetics.js';
import { villagerSprite, horseIcon, raceGateSprite, chestSprite, pipeSprite, pickerSprite, wellSprite, sprinklerSprite, soilTile, pumpSprite, lineSprite, beltSprite, fuelIcon, stationIcon, seedRackIcon, compostBinIcon, coopIcon, henIcon, henEggIcon, feederIcon, roosterIcon, birdCrateIcon, barnSprite, cowSprite, milkIcon, solarSprite, batterySprite, cableSprite, fenceIcon, forkliftSprite } from './sprites.js';
import { cropSprite } from './crops.js';
import { freightIcon } from './station.js';   // Build 379
import { whIcon, whDeskSprite, soldTagSprite } from './warehouse.js';   // Build 424: the shop's cards
import { stoveSprite, jarSprite, vanSprite, sugarIcon, millSprite, crockSprite, bowlSprite, ovenSprite, breadSprite, flourIcon, yeastIcon, saltIcon, breadBagIcon, trayIcon, cutboardSprite, cakeTableSprite, cakeLayerIcon, icingIcon, coldSprite, dispatchSprite, kettleSprite, packerSprite, mixerSprite, prooferSprite, tunnelSprite, vatSprite, chopperSprite, looseIcon, tubSprite, sliceIcon, stockpotSprite, pieSprite, pieTrayIcon, pieFillerSprite, pieBoxIcon, emptyCakeBoxIcon, churnSprite, butterIcon, butterPacketIcon, bpaperIcon, tunSprite, copperSprite, caskIcon, aleBottleIcon, drinkBottleIcon } from './kitchen.js';   /* 653: the brewery */

export const HOW_W = 344, HOW_H = 208, HOW_Z = 3;   // drawn at HOW_Z times that, so the words are sharp
const FONT = '"Press Start 2P", monospace';
const SP = {}, crop = k => produceSprite(SP[k] = SP[k] || makeSpecies(WILD_BASES[k], { name: WILD_NAMES[k] }));
const RED = [355, 0.8, 0.45], CREAM = [38, 0.45, 0.84], CRUST = [32, 0.65, 0.5], BROTH = [28, 0.6, 0.5], GREEN = [100, 0.5, 0.42];
const drop = () => { if (!SP.drop) { const [c, x] = makeCanvas(16, 16); const R = (a, b, w, h, k) => { x.fillStyle = k; x.fillRect(a, b, w, h); }; R(7, 1, 2, 2, '#3f8fd6'); R(6, 3, 4, 2, '#3f8fd6'); R(5, 5, 6, 2, '#3f8fd6'); R(4, 7, 8, 5, '#3f8fd6'); R(5, 12, 6, 2, '#3f8fd6'); R(5, 7, 2, 4, '#a9d8f7'); R(6, 5, 1, 2, '#a9d8f7'); R(10, 8, 1, 4, '#2a6cb0'); SP.drop = c; } return SP.drop; };
const moon = () => { if (!SP.moon) { const [c, x] = makeCanvas(16, 16); const R = (a, b, w, h, k) => { x.fillStyle = k; x.fillRect(a, b, w, h); }; R(5, 2, 6, 1, '#f6d86a'); R(4, 3, 5, 2, '#f6d86a'); R(3, 5, 5, 6, '#f6d86a'); R(4, 11, 5, 2, '#f6d86a'); R(5, 13, 6, 1, '#f6d86a'); R(4, 5, 1, 5, '#fff3b8'); R(12, 4, 1, 1, '#fff3b8'); R(13, 9, 2, 1, '#fff3b8'); SP.moon = c; } return SP.moon; };
// the cards. A node: at x,y its plate; art(frame) its picture; `add` what goes in there; `face` gives it one; opt: an extra step
const van = f => vanSprite();
const CARDS = {
  jam: {
    hand: { nodes: [
      { x: 36, y: 88, label: 'Fruit', art: () => crop('strawberry'), face: [8, 9], pair: () => crop('blueberry'), tip: 'Sweet fruit with a little sharpness. Any crop can go in.' },
      { x: 106, y: 88, label: 'Pot', art: () => stoveSprite(0, RED), add: [[sugarIcon, 'SUGAR']], tip: 'Up to 24 crops. A spoon of sugar to every four.' },
      { x: 176, y: 88, label: 'Cook', art: f => stoveSprite(2, RED), steam: true, tip: 'Low heat is slow and a little better; high is quick.' },
      { x: 246, y: 88, label: 'Off when set', art: () => stoveSprite(0, RED), meter: true, tip: 'Take it off in the green: too soon runny, too late burnt.' },
      { x: 246, y: 166, label: 'Jar it', big: true, art: () => jarSprite([RED]), face: [8, 10], tip: 'Into jars from your pockets. It keeps for ever.' },
      { x: 150, y: 166, label: 'Sell', art: van, wide: true, tip: 'Dispatch crate on the kitchen floor; the van takes it at night.' },
      { x: 60, y: 166, label: 'Chop it', opt: true, art: () => cutboardSprite('chop', [RED], 3, 16), tip: 'Optional: chopped first, it cooks faster and sells dearer.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6, 1], [6, 1, 1]] },
    machine: { nodes: [
      { x: 36, y: 88, label: 'Field', art: () => pickerSprite(0, true, 0), add: [[() => crop('strawberry'), '']], tip: 'Pickers put fruit on a belt: the crop you send is the jam.' },
      { x: 112, y: 88, label: 'Kettle', art: f => kettleSprite(RED, true, f), steam: true, add: [[sugarIcon, 'SUGAR']], tip: 'Set the batch, sugar, heat and when to stop.' },
      { x: 188, y: 88, label: 'Packer', art: f => packerSprite({ dish: 'jam', colours: [RED] }, f), add: [[() => jarSprite(null), 'JARS']], tip: 'Jars it under your label.' },
      { x: 274, y: 88, label: 'Crate', big: true, art: () => jarSprite([RED]), face: [8, 10], tip: 'A belt into a dispatch crate; a pusher loads the van.' },
      { x: 274, y: 166, label: 'Sell', art: van, wide: true, tip: 'The van empties it every night.' },
      { x: 150, y: 166, label: 'Chest', opt: true, art: () => chestSprite(false, false, 0), tip: 'A chest on its power line hands out sugar and jars.' },
      { x: 60, y: 166, label: 'Chopper', opt: true, art: f => chopperSprite(RED, f), tip: 'Optional: chopped on the way in, it sells dearer.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 1, 1], [5, 2, 1], [0, 6, 1], [6, 1, 1]] },
  },
  bread: {
    hand: { nodes: [
      { x: 34, y: 88, label: 'Grain', art: () => crop('wheat'), face: [8, 8], tip: 'Wheat rises best; barley and corn suit flatbread.' },
      { x: 102, y: 88, label: 'Mill', art: f => millSprite(true, CREAM, f), tip: 'Grain to flour, one for one.' },
      { x: 170, y: 88, label: 'Mix', art: () => bowlSprite('wet', 0, CREAM), add: [[drop, ''], [saltIcon, ''], [yeastIcon, '']], tip: 'Press The usual, stir in any crops, then knead.' },
      { x: 238, y: 88, label: 'Rise', art: f => bowlSprite('rise', 1 + (f % 4), CREAM), clock: true, tip: 'Leave it until it has doubled.' },
      { x: 306, y: 88, label: 'Shape', art: () => trayIcon('loaf', CREAM), tip: 'Onto a tray: a loaf, rolls or flatbread.' },
      { x: 306, y: 166, label: 'Bake', art: f => ovenSprite(2, CRUST), steam: true, meter: true, tip: 'Medium oven for loaves, hot for flatbread. Out when golden.' },
      { x: 222, y: 166, label: 'Bag it', big: true, art: () => breadSprite('loaf', [CRUST]), face: [8, 11], tip: 'Into bags. It goes stale: sell it fresh, or freeze it.' },
      { x: 140, y: 166, label: 'Sell', art: van, wide: true, tip: 'Dispatch crate, then the van.' },
      { x: 54, y: 166, label: 'Yeast', opt: true, art: f => crockSprite('live', 3, f % 2), add: [[() => crop('strawberry'), ''], [drop, ''], [moon, '']], tip: 'Once: 6 sweet fruit, water, two nights. Then feed it sugar.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [8, 2, 1]] },
    machine: { nodes: [
      { x: 30, y: 88, label: 'Field', art: () => pickerSprite(0, true, 0), add: [[() => crop('wheat'), '']], tip: 'Pickers put the grain on a belt.' },
      { x: 96, y: 88, label: 'Mill', art: f => millSprite(true, CREAM, f), tip: 'Grain to flour, straight onto the next belt.' },
      { x: 164, y: 88, label: 'Mixer', art: f => mixerSprite(CREAM, f, true), add: [[drop, ''], [saltIcon, '']], tip: 'Water from a pipe, salt and yeast from a chest on its line.' },
      { x: 234, y: 88, label: 'Proofer', art: () => prooferSprite(3, CREAM), clock: true, tip: 'Trays rise here, as far as you set.' },
      { x: 304, y: 88, label: 'Belt oven', art: f => tunnelSprite(2, CRUST, f), steam: true, tip: 'Bakes to just what you set.' },
      { x: 304, y: 166, label: 'Packer', art: f => packerSprite({ dish: 'loaf', colours: [CRUST] }, f), add: [[breadBagIcon, 'BAGS']], tip: 'Bags it under your label.' },
      { x: 220, y: 166, label: 'Crate', big: true, art: () => breadSprite('loaf', [CRUST]), face: [8, 11], tip: 'A belt into a dispatch crate; a pusher loads the van.' },
      { x: 138, y: 166, label: 'Sell', art: van, wide: true, tip: 'The van empties it every night.' },
      { x: 52, y: 166, label: 'Yeast vat', opt: true, art: f => vatSprite(2, f), add: [[sugarIcon, ''], [drop, '']], tip: 'Start it with yeast from a crock; it grows day and night.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [8, 2, 1]] },
  },
  // Build 262
  soup: {
    hand: { nodes: [
      { x: 36, y: 88, label: 'Veg', art: () => crop('carrot'), face: [8, 9], pair: () => crop('onion'), tip: 'Roots and greens; a little tomato or chilli. No fruit or flowers.' },
      { x: 106, y: 88, label: 'Pot', art: () => stoveSprite(0, BROTH), add: [[drop, 'WATER'], [saltIcon, 'SALT']], tip: 'Crops, a cup of water each from the can, and salt.' },
      { x: 176, y: 88, label: 'Simmer', art: f => stoveSprite(2, BROTH), steam: true, clock: true, tip: 'Simmer until tender: not raw, not mush.' },
      { x: 246, y: 88, label: 'Rich enough', art: () => stoveSprite(0, BROTH), meter: true, tip: 'Thin is poor; nearly dry it catches, so top it up.' },
      { x: 306, y: 166, label: 'Ladle it', big: true, art: () => tubSprite([BROTH, GREEN]), face: [8, 12], tip: 'Into tubs. It keeps a day, about four in the fridge.' },
      { x: 200, y: 166, label: 'Sell', art: van, wide: true, tip: 'Dispatch crate, then the van.' },
      { x: 60, y: 166, label: 'Chop it', opt: true, art: () => cutboardSprite('chop', [[28, 0.7, 0.5]], 3, 16), tip: 'Optional: chunks stay hearty, fine melts in.' },
      { x: 306, y: 88, label: 'Croutons', opt: true, art: () => sliceIcon('loaf', 2, [CRUST]), tip: 'Optional: day-old bread on top sells for more.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6, 1], [6, 1, 1], [7, 4, 1]] },
    machine: { nodes: [   // Build 263
      { x: 36, y: 88, label: 'Field', art: () => pickerSprite(0, true, 0), add: [[() => crop('carrot'), '']], tip: 'Pickers put crops on belts; an amount each keeps a mix.' },
      { x: 112, y: 88, label: 'Soup kettle', art: f => stockpotSprite(BROTH, true, f), steam: true, add: [[drop, 'PIPE'], [saltIcon, 'SALT']], tip: 'Set the batch, water, salt, heat and time. Pipe under it.' },
      { x: 188, y: 88, label: 'Packer', art: f => packerSprite({ dish: 'soup', colours: [BROTH] }, f), add: [[() => tubSprite(null), 'TUBS']], tip: 'Tubs it under your label.' },
      { x: 274, y: 88, label: 'Crate', big: true, art: () => tubSprite([BROTH, GREEN]), face: [8, 12], tip: 'A belt into a dispatch crate. Freeze what the van can\'t take.' },
      { x: 274, y: 166, label: 'Sell', art: van, wide: true, tip: 'The van empties it every night.' },
      { x: 150, y: 166, label: 'Chest', opt: true, art: () => chestSprite(false, false, 0), add: [[() => sliceIcon('loaf', 2, [CRUST]), '']], tip: 'A chest on its line hands out salt, tubs and old bread.' },
      { x: 60, y: 166, label: 'Chopper', opt: true, art: f => chopperSprite([28, 0.7, 0.5], f), tip: 'Optional: set to chunks, diced or fine on the way in.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 1, 1], [5, 2, 1], [0, 6, 1], [6, 1, 1]] },
  },
  // Build 836
  cake: {
    hand: { nodes: [
      { x: 34, y: 88, label: 'Batter', art: () => bowlSprite('wet', 0, CREAM), add: [[henEggIcon, ''], [butterIcon, '']], tip: 'Flour, eggs, butter and sugar: 4 flour a layer.' },
      { x: 102, y: 88, label: 'Bake', art: f => ovenSprite(2, CRUST, false, RED), steam: true, meter: true, tip: 'In the tins, a medium oven. Out when golden.' },
      { x: 170, y: 88, label: 'Icing', art: () => icingIcon([342, 0.62, 0.79]), add: [[() => crop('beetroot'), '']], tip: 'Butter, sugar and milk in the bowl. A crop gives it colour.' },
      { x: 238, y: 88, label: 'Decorate', art: () => cakeTableSprite(2, 'pink', 'cream'), tip: 'Stack, ice, pipe a border, add fruit.' },
      { x: 306, y: 88, label: 'Box it', art: () => emptyCakeBoxIcon(), tip: 'Once it has all they asked for.' },
      { x: 306, y: 166, label: 'Stall', big: true, art: () => cakeBoxIcon({ tiers: 2, ops: [{ t: 'spread', c: 'pink', tier: 0, pts: [[0, 0]] }, { t: 'shell', c: 'cream', x: 0, y: 0, a: 0, tier: 0 }] }), tip: 'At your stall from noon on the day: hand it over or leave it.' },
      { x: 50, y: 166, label: 'Order', opt: true, art: () => villagerSprite(0, 'down', 0), tip: 'Somebody asks at your stall once a day.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [6, 0]] } },
  // Build 294
  pie: {
    hand: { nodes: [
      { x: 34, y: 88, label: 'Flour', art: () => flourIcon(CREAM), tip: 'Any flour makes pastry; wheat is easiest.' },
      { x: 102, y: 88, label: 'Pastry', art: () => bowlSprite('wet', 0, CREAM), add: [[drop, ''], [saltIcon, '']], tip: 'Pick Pastry at the bowl, press The usual, knead: 3 flour a pie.' },
      { x: 170, y: 88, label: 'Fill it', art: () => cutboardSprite('pie', [CREAM, RED], 3, 16), add: [[() => crop('strawberry'), ''], [() => crop('potato'), '']], tip: 'On the cutting board: about 3 crops or chopped crops a pie.' },
      { x: 238, y: 88, label: 'Lid', art: () => pieTrayIcon(CREAM, RED, 'lattice'), tip: 'Pick a lid. A watery filling soaks any of them.' },
      { x: 306, y: 88, label: 'Bake', art: f => ovenSprite(2, CRUST, false, RED), steam: true, meter: true, tip: 'A medium oven. Out when golden.' },
      { x: 306, y: 166, label: 'Box it', big: true, art: () => pieSprite('lattice', [CRUST, RED]), face: [8, 6], tip: 'Into pie boxes. It keeps about a day.' },
      { x: 222, y: 166, label: 'Sell', art: van, wide: true, tip: 'Dispatch crate, then the van.' },
      { x: 50, y: 166, label: 'Jam', opt: true, art: () => jarSprite([RED]), tip: 'Optional: a jar of jam sweetens it, or makes a tart.' },
      { x: 136, y: 166, label: 'Rest it', opt: true, art: () => coldSprite('fridge', 2), add: [[moon, '']], tip: 'Optional: a night in the fridge first makes it finer.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [7, 2, 1], [1, 8, 1], [8, 2, 1]] },
    machine: { nodes: [   // Build 296
      { x: 30, y: 88, label: 'Grain', art: () => pickerSprite(0, true, 0), add: [[() => crop('wheat'), '']], tip: 'Pickers to the mill, the mill\'s flour on to the mixer.' },
      { x: 96, y: 88, label: 'Mixer', art: f => mixerSprite(CREAM, f, true), add: [[drop, ''], [saltIcon, '']], tip: 'Set to Pastry: piped water, salt from a chest, no yeast.' },
      { x: 164, y: 88, label: 'Pie filler', art: f => pieFillerSprite(RED, CREAM, f, true), tip: 'Set filling, sugar, lid and rest. Filling comes by belt.' },
      { x: 234, y: 88, label: 'Belt oven', art: f => tunnelSprite(2, CRUST, f), steam: true, tip: 'Bakes the pies golden.' },
      { x: 304, y: 88, label: 'Packer', art: f => packerSprite({ dish: 'pie', colours: [CRUST, RED] }, f), add: [[pieBoxIcon, 'BOXES']], tip: 'Boxes them under your label.' },
      { x: 304, y: 166, label: 'Crate', big: true, art: () => pieSprite('lattice', [CRUST, RED]), face: [8, 6], tip: 'A belt into a dispatch crate. A pie keeps about a day.' },
      { x: 200, y: 166, label: 'Sell', art: van, wide: true, tip: 'The van empties it every night.' },
      { x: 96, y: 166, label: 'Filling', opt: true, art: () => pickerSprite(0, true, 0), add: [[() => crop('pumpkin'), '']], tip: 'Its own field, belted to the pie filler.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [7, 2, 1]] },
  },
};
// Build 363: butter, from the barn's milk
CARDS.butter = { hand: { nodes: [
  { x: 40, y: 88, label: 'Milk', art: () => milkIcon(), tip: 'Cows give it at the barn each night.' },
  { x: 124, y: 88, label: 'Churn', art: f => churnSprite(true, false, f), tip: 'On the kitchen floor and line: milk by hand or by belt.' },
  { x: 208, y: 88, label: 'Butter', art: () => butterIcon(), tip: 'Worth more than its milk. Keeps for weeks in the fridge.' },
  { x: 296, y: 88, label: 'In a dough', big: true, art: () => bowlSprite('rise', 3), tip: 'In the mixing bowl: flaky pastry, a rich loaf.' },
  { x: 208, y: 166, label: 'Wrap it', art: () => butterPacketIcon(), tip: 'Butter paper by hand, or belt it to a packer.' },
  { x: 112, y: 166, label: 'Sell', art: van, wide: true, tip: 'Packets go in the dispatch crate for the van.' },
  { x: 296, y: 166, label: 'Fridge', opt: true, art: () => coldSprite('fridge', 3), tip: 'About ten times as long in the fridge.' }],
  edges: [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [6, 2, 1]] } };
// Build 437: cheese: milk in the vat, warmed to the green, the curd cut, a wheel aged in the cave
CARDS.cheese = { hand: { nodes: [
  { x: 36, y: 88, label: 'Milk', art: () => milkIcon(), tip: 'From the barn, named for the grain the cows ate: the dearer the grain, the dearer the cheese.' },
  { x: 112, y: 88, label: 'Vat', art: () => cheeseVatSprite('milk', 0, 0), add: [[saltIcon, 'SALT'], [() => crop('chilli'), '+']], tip: '4 to 8 bottles and a pinch of salt; stir in a few crops if you like.' },
  { x: 188, y: 88, label: 'Warm it', art: f => cheeseVatSprite('warm', 0, f), meter: true, tip: 'Stop it in the green: the middle of it makes the finest cheese.' },
  { x: 274, y: 88, label: 'Stir it', art: () => cheeseVatSprite('cut', 9, 0), tip: 'Once it sets: a few stirs for a soft cheese, many for a hard one. Drain it into a wheel.' },
  { x: 274, y: 166, label: 'A wheel', big: true, art: () => wheelIcon('hard'), tip: 'Soft or hard, named for its milk and what went in.' },
  { x: 176, y: 166, label: 'The cave', wide: true, art: () => cshelfSprite(['hard', 'soft', 'blue']), tip: 'It ages on a shelf: soft at its best in days, hard in two weeks and far dearer. Now and then one turns blue.' },
  { x: 72, y: 166, label: 'Sell', art: van, wide: true, tip: 'The van and the online shop take it. Cheese never goes mouldy: sell it when you like.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] } };
// Build 653: ale, brewing's card (the plan of 21 Dec, build four): grain to malt, the mash, the boil with hops, a cask with yeast, the cave, the bottles, the van and the bar
const AMBER = [30, 0.85, 0.45];
CARDS.ale = { hand: { nodes: [
  { x: 34, y: 88, label: 'Grain', art: () => crop('barley'), tip: 'One crop, dried in the dryer, is malt. Grain makes ale, a root root beer, a flower mead.' },
  { x: 102, y: 88, label: 'Malt', art: () => stationIcon('dryer'), tip: 'The dryer, on power: a grain in, malt out.' },
  { x: 170, y: 88, label: 'Mash', art: f => tunSprite(true, false, true, f), add: [[drop, '']], clock: true, tip: 'Eight malt or more and two pours of water; with power, wort in ninety minutes.' },
  { x: 238, y: 88, label: 'Boil', art: f => copperSprite(true, true, false, f), add: [[() => crop('hops'), 'HOPS']], steam: true, meter: true, tip: 'Pour the wort in, and one kind of hop: bitter, and worth more. Pale, amber or stout by the boil; more malt, stronger.' },
  { x: 306, y: 88, label: 'Cask', art: () => caskIcon([AMBER]), add: [[yeastIcon, '']], tip: 'An empty cask stood beside the copper, and a spoon of yeast fills it. Or bottle it green now, at seventy percent.' },
  { x: 306, y: 166, label: 'Cave', art: () => cshelfSprite([{ look: 'cask', colour: 'amber' }, null, null]), clock: true, tip: 'Carry it to a cave shelf: it conditions there, small beer in three days, ale in five, strong ale in eight.' },
  { x: 222, y: 166, label: 'Bottles', big: true, art: () => aleBottleIcon([AMBER]), tip: 'Tap the cask where it stands: its bottles, worth more, and the cask is yours again. Drink one and you wander.' },
  { x: 140, y: 166, label: 'Sell', art: van, wide: true, tip: 'The van takes the bottles; the racecourse bar buys a cask whole and hands it back empty.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]] } };   /* 654: no hops plate (Cillian: its long arrow was not clear): the cone on the boil's plate says where the hops go; no faces */
// Build 696: the press, brewing's second route: fresh fruit in the tun dry, pressed, casked straight off with yeast; no copper, no hops
const WINE = [350, 0.6, 0.3];
CARDS.wine = { hand: { nodes: [
  { x: 68, y: 88, label: 'Fruit', art: () => crop('grape'), tip: 'Fresh fruit, one kind; leaves, pods and nuts will not ferment. Grapes make wine, tree and bush fruit cider. Its colour makes it red, rose or white.' },
  { x: 170, y: 88, label: 'Press', art: f => tunSprite(true, false, true, f), clock: true, tip: 'Into the mash tun, dry: no water. Eight fruit or more press into juice in ninety minutes, with power. More fruit, stronger.' },
  { x: 272, y: 88, label: 'Cask', art: () => caskIcon([WINE]), add: [[yeastIcon, '']], tip: 'No copper, no boil, no hops. An empty cask beside the tun and a spoon of yeast fill it straight off. Juice is never bottled young.' },
  { x: 272, y: 166, label: 'Cave', art: () => cshelfSprite([{ look: 'cask', colour: 'stout' }, null, null]), clock: true, tip: 'On a cave shelf it ages. Cider peaks and holds; wine keeps gaining for months.' },
  { x: 188, y: 166, label: 'Bottles', big: true, art: () => drinkBottleIcon({ brewKind: 'wine', colours: [WINE] }), tip: 'Tap the cask where it stands for its bottles; the cask is yours again.' },
  { x: 106, y: 166, label: 'Sell', art: van, wide: true, tip: 'The van takes the bottles; the racecourse bar buys a cask whole and hands it back empty.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] } };   /* 697: centred on the card */
export const HOW_DISHES = [['jam', 'Jam'], ['bread', 'Bread'], ['soup', 'Soup'], ['pie', 'Pie'], ['cake', 'Cake'], ['butter', 'Butter'], ['cheese', 'Cheese'], ['ale', 'Ale'], ['wine', 'Wine & cider']];
// Build 339: how the farm runs itself, for a beginner: water, power, picking and sowing, on the same cards as the kitchen's
const fit = (key, img) => { if (!SP['fit:' + key]) { const [c, x] = makeCanvas(16, 16), k = Math.min(16 / img.width, 16 / img.height), w = Math.round(img.width * k), h = Math.round(img.height * k); x.imageSmoothingEnabled = false; x.drawImage(img, Math.round((16 - w) / 2), 16 - h, w, h); SP['fit:' + key] = c; } return SP['fit:' + key]; };
const grow = (k, stage) => cropSprite(SP[k] = SP[k] || makeSpecies(WILD_BASES[k], { name: WILD_NAMES[k] }), stage);
const wetBed = (k, stage) => { const key = 'bed:' + k + stage; if (!SP[key]) { const [c, x] = makeCanvas(16, 16); x.drawImage(soilTile(2, 0), 0, 0); x.globalCompositeOperation = 'destination-in'; x.fillStyle = '#000'; x.fillRect(2, 10, 12, 5); x.fillRect(1, 11, 14, 3); x.globalCompositeOperation = 'source-over'; x.drawImage(grow(k, stage), 0, 0); SP[key] = c; } return SP[key]; };   // a watered bed with its plant
const planIcon = () => { if (!SP.plan) { const [c, x] = makeCanvas(16, 16), R = (a, b, w, h, k) => { x.fillStyle = k; x.fillRect(a, b, w, h); }; R(1, 2, 14, 12, '#3b2314'); R(2, 3, 12, 10, '#f3e2bd'); R(3, 4, 4, 4, '#e0503f'); R(9, 4, 4, 4, '#f2b33d'); R(3, 9, 4, 3, '#7ac04a'); R(9, 9, 4, 3, '#7ac04a'); R(4, 5, 2, 2, '#ffffff'); SP.plan = c; } return SP.plan; };
CARDS.water = { machine: { nodes: [
  { x: 40, y: 88, label: 'Well', art: f => fit('well' + (f % 2), wellSprite(f % 2)), tip: 'Everything starts at the well.' },
  { x: 124, y: 88, label: 'Pipe', art: () => pipeSprite(10, true), tip: 'Lay it from the well. Each tile costs a little flow.' },
  { x: 208, y: 88, label: 'Sprinkler', art: f => sprinklerSprite(0, f), tip: 'Stand it on the pipe among the beds.' },
  { x: 296, y: 88, label: 'Beds stay wet', big: true, art: () => wetBed('tomato', 2), tip: 'Beds in reach stay watered. Rain does it free.' },
  { x: 124, y: 166, label: 'Pump', opt: true, art: f => fit('pump' + f, pumpSprite(1, f)), tip: 'Dry at the far end? A pump on the pipe adds flow.' }],
  edges: [[0, 1], [1, 2], [2, 3], [4, 1, 1]] } };
CARDS.power = { machine: { nodes: [
  { x: 40, y: 88, label: 'Fuel', art: () => fuelIcon(), tip: 'Pour cans in by hand.' },
  { x: 124, y: 88, label: 'Generator', art: () => stationIcon('generator'), tip: 'Makes power for its line while it has fuel.' },
  { x: 208, y: 88, label: 'Power line', art: () => lineSprite(10, true), tip: 'Lay it from the generator. Machines stand on it.' },
  { x: 296, y: 88, label: 'Machines', big: true, art: () => stationIcon('picker'), pair: () => stationIcon('planter'), tip: 'Each draws power. Past the limit, the far ones stop.' },
  { x: 124, y: 166, label: 'Battery', opt: true, art: () => stationIcon('battery'), tip: 'Late on, solar panels charge it: no fuel burnt.' }],   // Build 383: no fuel tank
  edges: [[0, 1], [1, 2], [2, 3], [4, 1, 1]] } };
CARDS.picking = { machine: { nodes: [
  { x: 36, y: 88, label: 'Ripe beds', art: () => wetBed('tomato', 3), tip: 'Ripe crops in a picker\'s reach.' },
  { x: 112, y: 88, label: 'Picker', art: f => stationIcon('picker'), tip: 'On powered line by the beds: it picks what is ripe.' },
  { x: 190, y: 88, label: 'Belt', art: f => beltSprite(10, 1, f), tip: 'From beside the picker: it carries the crops along.' },
  { x: 272, y: 88, label: 'Hopper', art: () => stationIcon('hopper'), tip: 'At the belt\'s end, on powered line: it drives the belt.' },
  { x: 272, y: 166, label: 'Crate', art: () => stationIcon('dcrate'), tip: 'Beside a delivery crate in the bay, it tips in.' },
  { x: 176, y: 166, label: 'Truck', big: true, art: () => stationIcon('truck'), tip: 'Full crates go on the truck; it pays at night.' },
  { x: 72, y: 166, label: 'Pusher', opt: true, art: () => stationIcon('pusher'), tip: 'On powered line in the bay: it loads full crates for you.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [6, 5, 1]] } };
CARDS.sowing = { machine: { nodes: [
  { x: 36, y: 88, label: 'Crops', art: () => crop('carrot'), tip: 'Seed comes from your own crops.' },
  { x: 112, y: 88, label: 'Seed rack', art: () => seedRackIcon(), tip: 'Dry crops on it for seed.' },
  { x: 190, y: 88, label: 'Chest', art: () => chestSprite(false, false, 0), tip: 'On the planters\' line, with seed and compost in it.' },
  { x: 272, y: 88, label: 'Planter', art: () => stationIcon('planter'), tip: 'On powered line by the beds: it sows the empty ones.' },
  { x: 272, y: 166, label: 'Beds sown', big: true, art: () => wetBed('carrot', 2), tip: 'Picker and planter on one block: it runs itself.' },
  { x: 176, y: 166, label: 'The plan', opt: true, art: () => planIcon(), tip: 'P: pick blocks on the map and the crop each sows.' },
  { x: 72, y: 166, label: 'Compost', opt: true, art: () => compostBinIcon(), tip: 'Optional: compost bags in the chest feed each bed.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 3, 1], [6, 2, 1]] } };
// Build 363: the animals and the sun
CARDS.hens = { machine: { nodes: [
  { x: 40, y: 88, label: 'Coop', art: () => coopIcon(), tip: 'On open grass: each hen needs 4 tiles of grass to roam.' },
  { x: 124, y: 88, label: 'Hens', art: () => henIcon(1), tip: 'Click the coop with a hen. Six to a coop.' },
  { x: 208, y: 88, label: 'Grain', art: () => crop('corn'), tip: 'A grain a night: in the coop\'s dish, or a feeder near it.' },
  { x: 296, y: 88, label: 'Eggs', big: true, art: () => henEggIcon(), tip: 'One a night, named for her grain, worth twice it.' },
  { x: 208, y: 166, label: 'Sell', art: () => stationIcon('dcrate'), tip: 'Into a delivery crate for the truck.' },
  { x: 112, y: 166, label: 'Rooster', opt: true, art: () => roosterIcon(1), tip: 'With a rooster about, now and then a chick hatches.' },
  { x: 40, y: 166, label: 'Butcher', opt: true, art: () => birdCrateIcon(), tip: 'Crate them up for the butcher at the market.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 1, 1], [6, 1, 1]] } };
CARDS.cows = { machine: { nodes: [
  { x: 40, y: 88, label: 'Barn', art: () => barnSprite(1, 1), tip: 'On open grass: each cow needs 9 tiles to graze.' },
  { x: 124, y: 88, label: 'Cows', art: () => cowSprite(0, 0, 'cow'), tip: 'Click the barn with a cow. Four to a barn.' },
  { x: 208, y: 88, label: 'Grain', art: () => crop('corn'), tip: 'Three grain a night, from its trough or a feeder.' },
  { x: 296, y: 88, label: 'Milk', big: true, art: () => milkIcon(), tip: 'Up to three bottles a night. It goes off in three days.' },
  { x: 208, y: 166, label: 'Sell', art: () => stationIcon('dcrate'), tip: 'Into a delivery crate; a belt by the barn carries it.' },
  { x: 112, y: 166, label: 'Bull', opt: true, art: () => cowSprite(2, 0, 'bull'), tip: 'With a bull about, now and then a calf is born.' },
  { x: 40, y: 166, label: 'Forklift', opt: true, art: () => fit('forklift', forkliftSprite()), tip: 'On the forklift, lift a cow into another barn.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 1, 1], [6, 1, 1]] } };
CARDS.solar = { machine: { nodes: [
  { x: 40, y: 88, label: 'Panels', art: () => solarSprite(2), tip: 'Up to 2 kW each in full sun; none at night.' },
  { x: 124, y: 88, label: 'Cable', art: () => cableSprite(10, true), tip: 'Its own wire: panels charge every battery on it.' },
  { x: 208, y: 88, label: 'Battery', art: () => batterySprite(3), tip: 'Holds 80 kWh, by a generator or an engine. It pays first.' },
  { x: 296, y: 88, label: 'Generator', big: true, art: () => stationIcon('generator'), tip: 'Still feeds the line. With charge, it burns no fuel.' },
  { x: 296, y: 166, label: 'Machines', art: () => stationIcon('picker'), tip: 'Everything on its line runs as before.' },
  { x: 176, y: 166, label: 'Fuel', opt: true, art: () => fuelIcon(), tip: 'A dark week? It burns fuel again: keep a little in.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 3, 1]] } };
// Build 379: the freight run, from the bay to the paid train
const fr = id => SP['fit:fr:' + id] || fit('fr:' + id, freightIcon(id));
CARDS.freight = { machine: { nodes: [
  { x: 40, y: 88, label: 'Load', art: () => fr('freight2'), tip: 'Load your freight vehicle at the bay, lane 4.' },
  { x: 124, y: 88, label: 'Drive', art: () => fr('road'), tip: 'Drive to the station: the limit, your side, lights, stop sign.' },
  { x: 208, y: 88, label: 'Yard', art: () => fr('yard'), tip: 'No train in? Leave crates in the yard to wait for one.' },
  { x: 296, y: 88, label: 'Train', big: true, art: () => fr('train1'), tip: 'On train days, 9am to 4pm. Click your vehicle or the yard.' },
  { x: 208, y: 166, label: 'Waybill', art: () => fr('waybill'), tip: 'Click the office: tick each crate, sign, type the line.' },
  { x: 112, y: 166, label: 'Paid', art: () => fr('paid'), tip: 'At 4pm: 15 of a crop at full price, then 80%, less the fee.' },
  { x: 40, y: 166, label: 'Police', opt: true, art: () => fr('police'), tip: 'Break a rule: hours in the cell and bail for the vehicle.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [6, 1, 1]] } };
// Build 422: the warehouse's machines, as a little map from above: the truck and the bay, the docks and rollers, the racks
// under the crane, the dispatch row and the cold room, with numbered pins where a crate goes, lit in the order it travels
const PX = x => 8 + (x - 37) * 14, PY = y => 38 + (y - 26) * 14, pin = (x, y) => ({ x: PX(x) + 7, y: PY(y) + 7 });
function warehousePlan(R, ctx, now, frame) {
  const T = (x, y, w, h, c) => R(PX(x), PY(y), w * 14, h * 14, c), word = (t, x, y, c, size = 5) => { ctx.font = `${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.fillText(t, x, y); };
  T(37, 26, 22, 10, '#9fca6a'); for (let i = 0; i < 60; i++) R(PX(37) + (i * 53) % 306, PY(26) + (i * 29) % 138, 2, 1, '#8dba5a');   // grass
  T(37, 27, 7, 2, '#b9a27e'); T(37, 29, 6, 4, '#cdbd98'); for (let i = 0; i < 40; i++) R(PX(37) + (i * 37) % 84, PY(29) + (i * 23) % 56, 1, 1, '#a99a78');   // the track, the bay's gravel
  T(38, 27.15, 3, 1.7, '#eef0f2'); R(PX(38), PY(27.15), 42, 1, '#9aa4ae'); T(41, 27.15, 1, 1.7, '#3d7fc4'); R(PX(41) + 9, PY(27.15) + 4, 4, 8, '#bfe3ff'); for (const x of [38.4, 40.3, 41.3]) R(PX(x), PY(28.85) - 1, 5, 3, '#2a2620');   // the truck
  word('TRUCK', PX(39.5) + 7, PY(26.5), '#3b2314'); word('BAY', PX(39.5) + 7, PY(31) + 7, '#7a6648');
  // the warehouse: walls, floor, two doors in the west wall; the cold room east of it
  T(45, 29, 10, 6, '#68737d'); T(46, 30, 8, 4, '#c9c5bb'); T(54.2, 29, 4.8, 6, '#7fb2d9'); T(55, 30, 3, 4, '#e8f0f6'); T(54, 31, 1, 1, '#c9c5bb');
  for (const [y, c] of [[31, '#e8862a'], [33, '#4fae4a']]) { T(45, y, 1, 1, '#c9c5bb'); R(PX(45), PY(y), 14, 2, c); R(PX(45), PY(y) + 12, 14, 2, c); }
  for (const y of [30, 32]) for (let x = 46; x <= 51; x++) { T(x, y, 1, 1, '#e07b2a'); R(PX(x) + 2, PY(y) + 2, 10, 10, '#3f6fb0'); R(PX(x) + 3, PY(y) + 3, 8, 8, '#a0703c'); R(PX(x) + 4, PY(y) + 5, 6, 3, '#f5efd8'); }   // racks with crates
  for (let x = 55; x <= 57; x++) { T(x, 30, 1, 1, '#a9d0ec'); R(PX(x) + 3, PY(30) + 3, 8, 8, '#a0703c'); R(PX(x) + 4, PY(30) + 5, 6, 3, '#f6f4ee'); }
  T(52, 30, 2, 1, '#7a5530'); R(PX(52) + 2, PY(30) + 2, 24, 10, '#c79a5c');   // the desk
  for (let x = 47; x <= 52; x++) { R(PX(x) + 1, PY(33) + 1, 12, 12, '#f2c230'); R(PX(x) + 2, PY(33) + 2, 10, 10, '#c9c5bb'); }   // the dispatch row
  word('DISPATCH', PX(50) - 0, PY(34) + 7, '#fff4cf', 5); word('COLD ROOM', PX(56.5) + 7, PY(32.6), '#3f6a8a', 4);
  // the docks and the rollers through both doors, turning
  for (const [y, dir] of [[31, -1], [33, 1]]) { T(44, y, 1, 1, '#a9a59b'); for (let i = 0; i < 14; i += 4) { R(PX(44) + i, PY(y), 2, 2, '#f2c230'); R(PX(44) + i, PY(y) + 12, 2, 2, '#f2c230'); }
    R(PX(44), PY(y) + 3, 42, 8, '#3a3f46'); for (let x = (dir > 0 ? frame : 3 - frame) * 2; x < 42; x += 6) R(PX(44) + x, PY(y) + 4, 2, 6, '#c3ccd4'); }
  word('OUT', PX(44) + 7, PY(30.3), '#c25e10', 5); word('IN', PX(44) + 7, PY(34.7) + 1, '#2f7a2c', 5);
  R(PX(44) + 2, PY(34) + 2, 10, 8, '#7b8894'); R(PX(44) + 4, PY(34) + 10, 6, 3, '#56616b');   // a hopper beside the IN dock
  // the crane: its rails, and the bridge running to and fro
  for (const y of [29.6, 34.1]) R(PX(45.5), PY(y), PX(57.6) - PX(45.5), 2, '#2a2f36');
  const cx = 46.5 + (Math.sin(now / 1400) + 1) / 2 * 10; R(PX(cx) - 1, PY(29.5), 4, PY(34.3) - PY(29.5), '#f2c230'); for (let y = PY(29.5); y < PY(34.3); y += 6) R(PX(cx) - 1, y, 4, 2, '#2a2620');
  const cy = 30.5 + (Math.sin(now / 900) + 1) / 2 * 3; R(PX(cx) - 4, PY(cy) - 3, 10, 6, '#3a3f46'); R(PX(cx) - 4, PY(cy) - 3, 10, 2, '#f2c230');
}
CARDS.warehouse = { machine: { plan: warehousePlan, nodes: [
  { ...pin(44, 33), label: 'IN dock', tip: 'Set a crate on the IN dock: by hand, by forklift, or let a hopper fill it. Full, it rolls in through the door.' },
  { ...pin(48, 30), label: 'Shelved', tip: 'The crane lifts it onto a free shelf, and it is listed for sale. Keep the rollers inside clear.' },
  { ...pin(50, 32), label: 'Bought', tip: 'A buyer orders it: the crane brings it down, oldest order first.' },
  { ...pin(44, 31), label: 'OUT dock', tip: 'Near orders roll out to the OUT dock, which loads them onto the truck when it is here with room.' },
  { ...pin(39, 28), label: 'Truck', tip: 'The truck takes them at night, and the shop is paid on delivery.' },
  { ...pin(49, 33), label: 'Dispatch', tip: 'Van and train orders (and milk or meat without the refrigeration unit) go on the dispatch row: take them on yourself.' },
  { ...pin(44, 34), label: 'Hopper', opt: true, tip: 'A hopper beside the IN dock, on powered line at a belt\'s end: it fills the crate, and an empty takes the full one\'s place.' },
  { ...pin(56, 30), label: 'Cold room', opt: true, tip: 'Built, the cold room is in the crane\'s reach: milk and meat are shelved and fetched there too.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5, 1], [6, 0, 1], [7, 2, 1]] } };
// Build 424: the online shop's cards: selling, the website, adverts (and the warehouse machines' map). Small icons drawn here
const icon = (key, w, h, draw) => { if (!SP[key]) { const [c, x] = makeCanvas(w, h); const R = (a, b, ww, hh, k) => { x.fillStyle = k; x.fillRect(a, b, ww, hh); }; draw(R, x); SP[key] = c; } return SP[key]; };
const pageIcon = () => icon('i-page', 16, 14, R => { R(0, 0, 16, 14, '#3b2314'); R(1, 1, 14, 12, '#fffaf0'); R(1, 1, 14, 2, '#c9c5bb'); R(2, 1, 1, 1, '#e0503c'); R(4, 1, 1, 1, '#f2c230'); R(1, 3, 14, 4, '#5f9e45'); R(3, 4, 6, 2, '#fffaf0'); R(2, 8, 5, 4, '#f3e2bd'); R(9, 8, 5, 4, '#f3e2bd'); R(4, 9, 1, 2, '#e8862a'); R(11, 9, 1, 2, '#c0618f'); });
const cameraIcon = () => icon('i-cam', 16, 12, (R, x) => { R(0, 2, 16, 10, '#3a3f46'); R(1, 3, 14, 8, '#56616b'); R(3, 0, 5, 3, '#3a3f46'); R(12, 3, 2, 1, '#ffe9a6'); R(5, 4, 6, 6, '#2a2f36'); R(6, 5, 4, 4, '#3d7fc4'); R(7, 6, 1, 1, '#bfe3ff'); });
const starsIcon = () => icon('i-stars', 17, 6, R => { for (const k of [0, 6, 12]) { R(k + 2, 0, 1, 1, '#f2c230'); R(k + 1, 1, 3, 1, '#f2c230'); R(k, 2, 5, 1, '#f2c230'); R(k + 1, 3, 3, 1, '#f2c230'); R(k, 4, 2, 1, '#f2c230'); R(k + 3, 4, 2, 1, '#f2c230'); R(k + 2, 2, 1, 1, '#fff4cf'); } });
const letterIcon = () => icon('i-letter', 16, 11, R => { R(0, 0, 16, 11, '#8a6a44'); R(1, 1, 14, 9, '#fffaf0'); for (let i = 0; i < 7; i++) { R(1 + i, 1 + i, 1, 1, '#c9a86c'); R(14 - i, 1 + i, 1, 1, '#c9a86c'); } R(6, 6, 4, 3, '#d9453d'); });
const adIcon = () => icon('i-ad', 16, 13, R => { R(0, 0, 16, 13, '#3b2314'); R(1, 1, 14, 11, '#fffaf0'); R(2, 2, 4, 3, '#5f9e45'); R(3, 3, 2, 1, '#fffaf0'); R(7, 2, 7, 1, '#3d7fc4'); R(7, 4, 5, 1, '#c9a86c'); R(2, 7, 5, 4, '#e8862a'); R(3, 8, 3, 2, '#f6c453'); R(8, 7, 6, 1, '#c9a86c'); R(8, 9, 4, 1, '#c9a86c'); });
const podiumIcon = () => icon('i-pod', 16, 13, R => { R(5, 3, 6, 10, '#f2c230'); R(0, 6, 5, 7, '#c3ccd4'); R(11, 8, 5, 5, '#d49155'); R(5, 3, 6, 1, '#fff4cf'); R(7, 5, 2, 5, '#b8901c'); R(2, 8, 1, 3, '#7b8894'); R(13, 9, 1, 3, '#8a5a2a'); R(7, 0, 2, 2, '#e0503c'); });
const pointerIcon = () => icon('i-ptr', 11, 15, R => { const rows = [1, 2, 3, 4, 5, 6, 7, 8, 9, 5, 5, 2, 2, 2]; rows.forEach((w, y) => { R(0, y, w + 1, 1, '#2a2620'); if (w > 1) R(1, y, w - 1, 1, '#f6c453'); }); R(4, 11, 2, 3, '#f6c453'); R(6, 12, 1, 3, '#2a2620'); R(3, 14, 4, 1, '#2a2620'); });
const heartIcon = () => icon('i-heart', 15, 13, R => { const rows = [[1, 4, 8, 4], [0, 6, 7, 6], [0, 15], [0, 15], [0, 15], [1, 13], [2, 11], [3, 9], [4, 7], [5, 5], [6, 3], [7, 1]]; rows.forEach((q, y) => { for (let i = 0; i < q.length; i += 2) R(q[i], y, q[i + 1], 1, '#d9453d'); }); R(3, 2, 2, 2, '#f6a0a0'); });
const upIcon = () => icon('i-up', 13, 14, R => { for (let y = 0; y < 7; y++) R(6 - y, y, 1 + 2 * y, 1, '#5f9e45'); R(4, 7, 5, 7, '#5f9e45'); R(5, 8, 1, 5, '#8fd06a'); });
const taggedCrate = () => icon('i-tagged', 18, 16, (R, x) => { x.drawImage(stationIcon('dcrate'), 0, 0); x.drawImage(soldTagSprite(), 11, 0); });
const truckBig = () => stationIcon('truck');
CARDS.shop = { machine: { nodes: [
  { x: 36, y: 88, label: 'Crate', art: () => stationIcon('dcrate'), tip: 'Fill a crate: crops, eggs, dried goods. Milk and meat need the cold room.' },
  { x: 112, y: 88, label: 'Rack', art: () => whIcon(), tip: 'Set it on a warehouse rack: it is listed on your page at once.' },
  { x: 188, y: 88, label: 'Orders', art: () => pageIcon(), tip: 'Buyers order whole crates, oldest listed first: a few a day, busier some days.' },
  { x: 274, y: 88, label: 'Bought', art: () => taggedCrate(), tip: 'A bought crate wears an orange tag: take it to the truck that day.' },
  { x: 274, y: 166, label: 'Truck', big: true, art: truckBig, tip: 'The truck takes it at night, and you are paid the shop\'s rate of its worth.' },
  { x: 176, y: 166, label: 'Reviews', art: () => starsIcon(), tip: 'On time: five stars. Missed: one. Your rating moves the rate up or down.' },
  { x: 72, y: 166, label: 'Desk', opt: true, wide: true, art: () => whDeskSprite(true), tip: 'The desk shows orders, your rate, and where each bought crate is.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [6, 2, 1]] } };
CARDS.website = { machine: { nodes: [
  { x: 36, y: 88, label: 'Your page', art: () => pageIcon(), tip: 'Stage 1: a name, two colours, a logo. Published, more buyers come.' },
  { x: 112, y: 88, label: 'Photos', art: () => cameraIcon(), tip: 'Stage 2: photograph each crop. A good shot sells its crates sooner.' },
  { x: 188, y: 88, label: 'Reviews', art: () => starsIcon(), tip: 'Stage 3: choose three reviews to show. Reviews count double on the rate.' },
  { x: 274, y: 88, label: 'Service', art: () => letterIcon(), tip: 'Stage 4: answer complaints. A good answer wins a good review.' },
  { x: 274, y: 166, label: 'More sold', big: true, art: () => taggedCrate(), tip: 'Each stage live: more buyers, or a better rate, or both.' },
  { x: 150, y: 166, label: 'Built', opt: true, art: () => upIcon(), tip: 'Buy a stage at the desk: it is built over days. Design it meanwhile, then publish.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 0, 1]] } };
CARDS.adverts = { machine: { nodes: [
  { x: 36, y: 88, label: 'Campaign', art: () => adIcon(), tip: 'At the desk: a listed crop, a headline, a budget a day, the most a click.' },
  { x: 112, y: 88, label: 'Auction', art: () => podiumIcon(), tip: 'Each game hour, every farm on that crop is ranked by bid × quality. The top three are seen.' },
  { x: 188, y: 88, label: 'Clicks', art: () => pointerIcon(), tip: 'You pay only for a click: just over what keeps the ad below yours.' },
  { x: 274, y: 88, label: 'Bought', art: () => taggedCrate(), tip: 'About one click in eight buys a crate of that crop at once.' },
  { x: 274, y: 166, label: 'Regulars', big: true, art: () => heartIcon(), tip: 'On time, some buyers stay: each orders again every few days.' },
  { x: 72, y: 166, label: 'Quality', opt: true, art: () => cameraIcon(), tip: 'A photo of the crop, good reviews and its name in the headline: a better rank for less.' },
  { x: 176, y: 166, label: 'Upgrades', opt: true, art: () => upIcon(), tip: 'Bought once: more searches, picture adverts, a loyalty card, a newsletter.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 1, 1], [6, 4, 1]] } };
// Build 479: racing, from the stable to the line
CARDS.racing = { machine: { nodes: [
  { x: 40, y: 88, label: 'Breed', art: () => horseIcon('foal', 2), tip: 'Her speed, stamina and temper come only from her parents. A foal shows them once grown.' },
  { x: 124, y: 88, label: 'Feed', art: () => crop('corn'), tip: 'What she ate sets how much of herself she shows: oats all of it, hungry little.' },
  { x: 208, y: 88, label: 'Forklift', art: () => horseIcon('mare', 0), tip: 'Lift her with the forklift and drive to the market: it waits in the square.' },
  { x: 296, y: 88, label: 'The gate', art: () => raceGateSprite(false), big: true, tip: 'At the lane\'s end. Pay the entry; the gallop is free. Three classes a meeting, Town, County and Open: better horses, five times the purse each step. Two wins and she goes up.' },
  { x: 296, y: 166, label: 'Push, settle', art: () => horseIcon('mare', 4), tip: 'Hold to push: top speed, stamina burns. Let go: she cruises and gets a little back.' },
  { x: 208, y: 166, label: 'Cover', art: () => horseIcon('mare', 2), tip: 'A length behind another horse spares her. Pull out before the line.' },
  { x: 112, y: 166, label: 'The board', opt: true, art: () => horseIcon('mare', 1), tip: 'Form and odds shift day to day with no formula: read them, never count on them.' },
  { x: 40, y: 166, label: 'Temper', opt: true, art: () => horseIcon('mare', 3), tip: 'A hot horse keeps pulling when you let go; a calm one settles but is slower flat out.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [6, 3, 1], [7, 4, 1]] } };
export const HOW_FARM = [['water', 'Water'], ['power', 'Power'], ['picking', 'Picking'], ['sowing', 'Sowing'], ['hens', 'Hens'], ['cows', 'Cows'], ['racing', 'Racing'], ['solar', 'Solar power'], ['freight', 'Freight run']];
export const HOW_SHOP = [['shop', 'Selling online'], ['website', 'Your website'], ['adverts', 'Adverts'], ['warehouse', 'Warehouse machines']];

export const howCard = (dish, mode) => CARDS[dish]?.[mode] || null;
export const howAt = (card, x, y) => { let best = -1, bd = 27; card.nodes.forEach((n, i) => { const d = Math.hypot(n.x - x, n.y - y); if (d < bd) { bd = d; best = i; } }); return best; };
export const HOW_STEP = 1500;   // ms a plate stays lit
export function drawHow(ctx, card, title, now, lit, fresh = 0) {
  ctx.setTransform(HOW_Z, 0, 0, HOW_Z, 0, 0); ctx.imageSmoothingEnabled = false;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }, frame = Math.floor(now / 220) % 4;
  const disc = (cx, cy, r, c) => { ctx.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } };
  // the card: cream, a gingham edge, the title on a ribbon
  R(0, 0, HOW_W, HOW_H, '#fdf3d9'); for (let y = 10; y < HOW_H; y += 12) for (let x = 10 + (y % 24 ? 6 : 0); x < HOW_W; x += 12) R(x, y, 1, 1, '#f1e0b4');
  for (let x = 0; x < HOW_W; x += 8) for (const y of [0, HOW_H - 8]) { R(x, y, 8, 8, (x / 8) % 2 ? '#f6c9bf' : '#fff8ea'); R(x, y + ((x / 8) % 2 ? 0 : 4), 8, 4, (x / 8) % 2 ? '#d9564a' : '#f6c9bf'); }
  const words = (t, x, y, size, c, o = null) => { ctx.font = `${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (o) { ctx.fillStyle = o; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [0, 2]]) ctx.fillText(t, x + a * 0.8, y + b * 0.8); } ctx.fillStyle = c; ctx.fillText(t, x, y); };
  ctx.font = `${32 / 3}px ${FONT}`; const tw = Math.round(ctx.measureText(title).width), bx = Math.round((HOW_W - tw) / 2); R(bx - 22, 12, 12, 17, '#8f2c22'); R(bx + tw + 10, 12, 12, 17, '#8f2c22'); R(bx - 22, 18, 5, 6, '#fdf3d9'); R(bx + tw + 17, 18, 5, 6, '#fdf3d9'); R(bx - 12, 8, tw + 24, 21, '#3b2314'); R(bx - 11, 9, tw + 22, 19, '#d9453d'); R(bx - 11, 9, tw + 22, 2, '#f08a7d'); R(bx - 11, 26, tw + 22, 2, '#a8302a'); words(title, HOW_W / 2, 19, 32 / 3, '#fff8e2', '#7a1f18');
  if (card.plan) card.plan(R, ctx, now, frame);   // Build 422: a map under the pins
  // the dotted ways between the plates, marching
  for (const [a, b, opt] of card.edges) {
    const A = card.nodes[a], B = card.nodes[b], dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, s0 = card.plan ? 9 : 26, s1 = L - (card.plan ? 10 : 28), hot = b === lit, col = opt ? '#c9a86c' : hot ? '#e8743a' : '#b5834f';
    for (let d = s0 + (now / 60) % 7; d < s1 - 4; d += 7) R(A.x + ux * d - 1, A.y + uy * d - 1, 3, 3, col);
    const hx = A.x + ux * s1, hy = A.y + uy * s1; for (let i = 0; i < 6; i++) for (const sgn of [-1, 1]) R(hx - ux * i - uy * sgn * i * 0.8 - 1, hy - uy * i + ux * sgn * i * 0.8 - 1, 2, 2, col);
  }
  if (card.plan) { let k = 0; card.nodes.forEach((n, i) => { const on = i === lit, num = n.opt ? '+' : String(++k), y = n.y + (on ? Math.round(Math.abs(Math.sin(now / 170)) * -3) : 0); disc(n.x + 1, y + 2, 8, 'rgba(40,30,20,0.3)'); disc(n.x, y, 8, '#3b2314'); disc(n.x, y, 7, n.opt ? '#c9a86c' : on ? '#e8743a' : '#8fb35f'); disc(n.x, y, 5, on ? '#fff4cf' : '#ffffff'); words(num, n.x + 1, y + 1, 6, '#3b2314'); }); }   // Build 422: numbered pins
  else card.nodes.forEach((n, i) => {
    const on = i === lit, bob = on ? Math.round(Math.abs(Math.sin(now / 170)) * -3) : 0, r = n.big ? 27 : 23, ring = n.opt ? '#c9a86c' : on ? '#e8743a' : '#8fb35f';
    if (n.big) for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + now / 2600; for (let d = 26; d < 36 + (k % 2) * 5; d += 2) R(n.x + Math.cos(a) * d - 1, n.y + Math.sin(a) * d - 1, 3, 3, k % 2 ? '#ffd86a' : '#ffe9a6'); }   // the finished dish shines
    disc(n.x + 1, n.y + 3, r, 'rgba(90,60,20,0.22)'); disc(n.x, n.y, r, '#3b2314'); disc(n.x, n.y, r - 1, ring); disc(n.x, n.y, r - 3, '#ffffff'); disc(n.x, n.y, r - 5, on ? '#fff4cf' : '#f4f6ee');
    if (n.opt) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; R(n.x + Math.cos(a) * (r - 2) - 1, n.y + Math.sin(a) * (r - 2) - 1, 2, 2, '#fdf3d9'); }
    // its picture, stood on the plate
    const img = n.art(frame), z = n.wide ? 1.35 : (n.big ? 48 : 32) / img.width, w = img.width * z   /* Build 601: 24 icons at 2x and 1.33x */, h = img.height * z, iy = n.y + (n.big ? 21 : 15) - h + (h < 34 ? -(34 - h) / 2 + 2 : 0) + bob;
    if (n.pair) { const p = n.pair(); ctx.drawImage(p, n.x - 1, Math.round(n.y - 13) + bob, 24, 24); ctx.drawImage(img, n.x - 21, Math.round(n.y - 13) + bob, 28, 28); }
    else ctx.drawImage(img, Math.round(n.x - w / 2), Math.round(iy), w, h);
    if (n.face) { const q = n.big ? 1.4 : 1, fx = n.pair ? n.x - 7 : n.x, fy = n.pair ? n.y + 2 + bob : Math.round(iy) + n.face[1] * z, blink = Math.floor(now / 160) % 22 === 0; for (const s of [-1, 1]) { R(fx + s * 4 * q - 1, fy - 3 + (blink ? 1 : 0), 2 * q, blink ? 1 : 3 * q, '#2a1a12'); if (!blink) R(fx + s * 4 * q - 1, fy - 3, 1, 1, '#ffffff'); R(fx + s * 7 * q - 1, fy + 1, 2 * q, q, '#ff9a8a'); } R(fx - 2, fy + 1, 1, 1, '#2a1a12'); R(fx - 1, fy + 2, 2, 1, '#2a1a12'); R(fx + 1, fy + 1, 1, 1, '#2a1a12'); }
    if (n.steam) for (let k = 0; k < 3; k++) { const t = ((now / 1300) + k / 3) % 1, s = 2 + Math.round(t * 2); ctx.fillStyle = `rgba(150,140,125,${(0.5 * (1 - t)).toFixed(2)})`; ctx.fillRect(Math.round(n.x - 8 + k * 7 + Math.sin(t * 5 + k) * 2), Math.round(n.y - 24 - t * 14), s, s); }
    if (n.meter) { const t = (now / 1800) % 1, mx = n.x - 17, my = n.y + 17; R(mx - 1, my - 1, 36, 7, '#3b2314'); R(mx, my, 34, 5, '#f3e2bd'); R(mx + 20, my, 8, 5, '#6fbf4a'); R(mx + 28, my, 6, 5, '#e0503c'); R(mx + Math.round(t * 25), my - 2, 2, 9, '#3b2314'); }
    if (n.clock) { const a = now / 500; disc(n.x + 19, n.y + 13, 8, '#3b2314'); disc(n.x + 19, n.y + 13, 7, '#ffffff'); for (let d = 0; d < 5; d++) { R(n.x + 19 + Math.cos(a) * d, n.y + 13 + Math.sin(a) * d, 1, 1, '#d9453d'); if (d < 4) R(n.x + 19 + Math.cos(a / 8) * d, n.y + 13 + Math.sin(a / 8) * d, 1, 1, '#3b2314'); } }
    // what goes in here: little bubbles over the plate, each with a plus
    (n.add || []).forEach(([im, word], k, all) => { const ax = n.x + (k - (all.length - 1) / 2) * 20 + (all.length === 1 ? 20 : 0), ay = n.y - r - (all.length === 1 ? -6 : 1) + Math.round(Math.sin(now / 300 + k) * 1.2); disc(ax, ay, 10, '#3b2314'); disc(ax, ay, 9, '#fff8e2'); const p = im(); ctx.drawImage(p, Math.round(ax - 7), Math.round(ay - 7), 14, 14); R(ax - 12, ay + 3, 7, 3, '#3b2314'); R(ax - 10, ay + 1, 3, 7, '#3b2314'); R(ax - 11, ay + 4, 5, 1, '#7ac04a'); R(ax - 9, ay + 2, 1, 5, '#7ac04a'); });
    // its number and its name on a tag
    const word = n.label, lw = (ctx.font = `${16 / 3}px ${FONT}`, Math.round(ctx.measureText(word).width)), ly = n.y + r + (n.meter ? 2 : -3); R(n.x - lw / 2 - 5, ly - 1, lw + 10, 12, '#3b2314'); R(n.x - lw / 2 - 4, ly, lw + 8, 10, on ? '#ffd86a' : n.opt ? '#f3e2bd' : '#ffffff'); words(word, n.x, ly + 5.3, 16 / 3, '#3b2314');
    if (!n.opt) { const no = String(i + 1); disc(n.x - r + 5, n.y - r + 8, 7, '#3b2314'); disc(n.x - r + 5, n.y - r + 8, 6, on ? '#e8743a' : '#5f9a3f'); words(no, n.x - r + 5.5, n.y - r + 8.6, 16 / 3, '#ffffff'); }
  });
  if (fresh > 0) for (let k = 0; k < 60; k++) { const t = ((now / 2600) + (k * 0.618) % 1) % 1; R(((k * 53) % HOW_W) + Math.sin(now / 400 + k) * 5, t * HOW_H, 2, 3, ['#e8743a', '#7ac04a', '#ffd86a', '#6fb1e8', '#d9453d'][k % 5]); }   // confetti for a new dish
}

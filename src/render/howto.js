// The how-to cards (Build 259): how each kind of dish is made, as a picture: plates joined by dotted arrows, each with
// the station and what goes into it, lit one after another. By hand and by machine. 1 unit = 1 pixel, drawn big.
import { makeCanvas, hsl } from './palette.js';
import { produceSprite } from './crops.js';
import { WILD_BASES, WILD_NAMES, makeSpecies } from '../genetics.js';
import { chestSprite, pipeSprite, pickerSprite, wellSprite, sprinklerSprite, soilTile, pumpSprite, lineSprite, beltSprite, fuelIcon, stationIcon, seedRackIcon, compostBinIcon, coopIcon, henIcon, henEggIcon, feederIcon, roosterIcon, birdCrateIcon, barnSprite, cowSprite, milkIcon, solarSprite, batterySprite, cableSprite, fenceIcon, forkliftSprite } from './sprites.js';
import { cropSprite } from './crops.js';
import { stoveSprite, jarSprite, vanSprite, sugarIcon, millSprite, crockSprite, bowlSprite, ovenSprite, breadSprite, flourIcon, yeastIcon, saltIcon, breadBagIcon, trayIcon, cutboardSprite, coldSprite, dispatchSprite, kettleSprite, packerSprite, mixerSprite, prooferSprite, tunnelSprite, vatSprite, chopperSprite, looseIcon, tubSprite, sliceIcon, stockpotSprite, pieSprite, pieTrayIcon, pieFillerSprite, pieBoxIcon, churnSprite, butterIcon, butterPacketIcon, bpaperIcon } from './kitchen.js';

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
      { x: 36, y: 88, label: 'Fruit', art: () => crop('strawberry'), face: [8, 9], pair: () => crop('blueberry'), tip: 'Sweet fruit with a bit of sharpness. Any crops can go in: the taste is yours to find.' },
      { x: 106, y: 88, label: 'Pot', art: () => stoveSprite(0, RED), add: [[sugarIcon, 'SUGAR']], tip: 'Up to 24 crops in the pot at the stove. A spoon of sugar to four of them is the usual.' },
      { x: 176, y: 88, label: 'Cook', art: f => stoveSprite(2, RED), steam: true, tip: 'Set the heat. Low is slow and a little better, high is quick and burns.' },
      { x: 246, y: 88, label: 'Off when set', art: () => stoveSprite(0, RED), meter: true, tip: 'Take it off in the green. Too soon is runny, too late is burnt: only Good or better counts.' },
      { x: 246, y: 166, label: 'Jar it', big: true, art: () => jarSprite([RED]), face: [8, 10], tip: 'Into jars from your pockets. It keeps for ever.' },
      { x: 150, y: 166, label: 'Sell', art: van, wide: true, tip: 'In a delivery crate on the kitchen floor, then onto the grocer\'s van in its yard north of the track: it goes each night and pays full price for 12 of a kind.' },
      { x: 60, y: 166, label: 'Chop it', opt: true, art: () => cutboardSprite('chop', [RED], 3, 16), tip: 'If you like: chopped on the cutting board first, it cooks faster and makes a dearer jam.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6, 1], [6, 1, 1]] },
    machine: { nodes: [
      { x: 36, y: 88, label: 'Field', art: () => pickerSprite(0, true, 0), add: [[() => crop('strawberry'), '']], tip: 'Pickers put the fruit on a belt. What you send is what it makes: change the crop, change the jam.' },
      { x: 112, y: 88, label: 'Kettle', art: f => kettleSprite(RED, true, f), steam: true, add: [[sugarIcon, 'SUGAR']], tip: 'Set the batch, the sugar, the heat and when to stop. Two belts in: an amount for each keeps a mix.' },
      { x: 188, y: 88, label: 'Packer', art: f => packerSprite({ dish: 'jam', colours: [RED] }, f), add: [[() => jarSprite(null), 'JARS']], tip: 'Jars it under your label.' },
      { x: 274, y: 88, label: 'Crate', big: true, art: () => jarSprite([RED]), face: [8, 10], tip: 'A belt into a delivery crate; a crate pusher puts the full ones on the van.' },
      { x: 274, y: 166, label: 'Sell', art: van, wide: true, tip: 'The van empties it every night.' },
      { x: 150, y: 166, label: 'Chest', opt: true, art: () => chestSprite(false, false, 0), tip: 'A field chest with power line under it: sugar and jars come out of it by themselves.' },
      { x: 60, y: 166, label: 'Chopper', opt: true, art: f => chopperSprite(RED, f), tip: 'If you like: chopped on the way in, it cooks faster and sells dearer.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 1, 1], [5, 2, 1], [0, 6, 1], [6, 1, 1]] },
  },
  bread: {
    hand: { nodes: [
      { x: 34, y: 88, label: 'Grain', art: () => crop('wheat'), face: [8, 8], tip: 'Wheat rises best. Barley and corn make flatbread; a grain you bred takes after its parents.' },
      { x: 102, y: 88, label: 'Mill', art: f => millSprite(true, CREAM, f), tip: 'Grain to flour, one for one.' },
      { x: 170, y: 88, label: 'Mix', art: () => bowlSprite('wet', 0, CREAM), add: [[drop, ''], [saltIcon, ''], [yeastIcon, '']], tip: 'Press The usual for water, salt and yeast, stir in any crops you like, then knead.' },
      { x: 238, y: 88, label: 'Rise', art: f => bowlSprite('rise', 1 + (f % 4), CREAM), clock: true, tip: 'Leave it until it has doubled. More yeast is quicker, less tastes better.' },
      { x: 306, y: 88, label: 'Shape', art: () => trayIcon('loaf', CREAM), tip: 'Onto a tray: a loaf, rolls or flatbread.' },
      { x: 306, y: 166, label: 'Bake', art: f => ovenSprite(2, CRUST), steam: true, meter: true, tip: 'Medium for loaves and rolls, hot for flatbread. Take it out golden.' },
      { x: 222, y: 166, label: 'Bag it', big: true, art: () => breadSprite('loaf', [CRUST]), face: [8, 11], tip: 'Into bags. Sell it the day it is baked, or freeze it: it goes stale.' },
      { x: 140, y: 166, label: 'Sell', art: van, wide: true, tip: 'In a delivery crate, onto the van.' },
      { x: 54, y: 166, label: 'Yeast', opt: true, art: f => crockSprite('live', 3, f % 2), add: [[() => crop('strawberry'), ''], [drop, ''], [moon, '']], tip: 'Once: 6 sweet fruit, mashed, with water, two nights in the crock. After that it grows on sugar.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [8, 2, 1]] },
    machine: { nodes: [
      { x: 30, y: 88, label: 'Field', art: () => pickerSprite(0, true, 0), add: [[() => crop('wheat'), '']], tip: 'Pickers put the grain on a belt.' },
      { x: 96, y: 88, label: 'Mill', art: f => millSprite(true, CREAM, f), tip: 'Grain to flour, straight onto the next belt.' },
      { x: 164, y: 88, label: 'Mixer', art: f => mixerSprite(CREAM, f, true), add: [[drop, ''], [saltIcon, '']], tip: 'Pipe under it for water; salt, yeast and sugar out of a chest on its line. Crops in by a belt of their own.' },
      { x: 234, y: 88, label: 'Proofer', art: () => prooferSprite(3, CREAM), clock: true, tip: 'Trays rise here and go on when they have risen as far as you set.' },
      { x: 304, y: 88, label: 'Belt oven', art: f => tunnelSprite(2, CRUST, f), steam: true, tip: 'Bakes to just what you set.' },
      { x: 304, y: 166, label: 'Packer', art: f => packerSprite({ dish: 'loaf', colours: [CRUST] }, f), add: [[breadBagIcon, 'BAGS']], tip: 'Bags it under your label; the bags come out of a chest on its line.' },
      { x: 220, y: 166, label: 'Crate', big: true, art: () => breadSprite('loaf', [CRUST]), face: [8, 11], tip: 'A belt into a delivery crate; a crate pusher puts the full ones on the van.' },
      { x: 138, y: 166, label: 'Sell', art: van, wide: true, tip: 'The van empties it every night.' },
      { x: 52, y: 166, label: 'Yeast vat', opt: true, art: f => vatSprite(2, f), add: [[sugarIcon, ''], [drop, '']], tip: 'Started once with a few spoons from a crock, it grows day and night. Belt it to a chest on the line.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [8, 2, 1]] },
  },
  // Build 262
  soup: {
    hand: { nodes: [
      { x: 36, y: 88, label: 'Veg', art: () => crop('carrot'), face: [8, 9], pair: () => crop('onion'), tip: 'Anything from the field and the garden: roots, greens, a bit of tomato or chilli. Fruit and flowers spoil it.' },
      { x: 106, y: 88, label: 'Pot', art: () => stoveSprite(0, BROTH), add: [[drop, 'WATER'], [saltIcon, 'SALT']], tip: 'Crops in the pot at the stove, about a cup of water for each from the can, and salt. The water makes it soup.' },
      { x: 176, y: 88, label: 'Simmer', art: f => stoveSprite(2, BROTH), steam: true, clock: true, tip: 'Chopped pieces want to go tender: not raw, not mush. Low and long, whole crops make a rich broth.' },
      { x: 246, y: 88, label: 'Rich enough', art: () => stoveSprite(0, BROTH), meter: true, tip: 'The water boils off and it gets richer. Thin is poor; nearly dry it catches, so top it up from the can. Pumpkin or tomato soup: blend it smooth once it is soft.' },
      { x: 306, y: 166, label: 'Ladle it', big: true, art: () => tubSprite([BROTH, GREEN]), face: [8, 12], tip: 'Into tubs. It keeps a day, about four in the fridge.' },
      { x: 200, y: 166, label: 'Sell', art: van, wide: true, tip: 'In a delivery crate, onto the van.' },
      { x: 60, y: 166, label: 'Chop it', opt: true, art: () => cutboardSprite('chop', [[28, 0.7, 0.5]], 3, 16), tip: 'If you like: chunks stay hearty, diced cooks quicker, fine melts in. Keep chopping on the board to cut finer.' },
      { x: 306, y: 88, label: 'Croutons', opt: true, art: () => sliceIcon('loaf', 2, [CRUST]), tip: 'If you like: day-old slices of bread on top, a step up in price. Fresh bread is for eating.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6, 1], [6, 1, 1], [7, 4, 1]] },
    machine: { nodes: [   // Build 263
      { x: 36, y: 88, label: 'Field', art: () => pickerSprite(0, true, 0), add: [[() => crop('carrot'), '']], tip: 'Pickers put the crops on a belt. Two or three belts in, with an amount for each, keep a mix.' },
      { x: 112, y: 88, label: 'Soup kettle', art: f => stockpotSprite(BROTH, true, f), steam: true, add: [[drop, 'PIPE'], [saltIcon, 'SALT']], tip: 'Set the batch, the water for each crop, the salt, the heat and how long it simmers. Pipe from the well under it.' },
      { x: 188, y: 88, label: 'Packer', art: f => packerSprite({ dish: 'soup', colours: [BROTH] }, f), add: [[() => tubSprite(null), 'TUBS']], tip: 'Tubs it under your label.' },
      { x: 274, y: 88, label: 'Crate', big: true, art: () => tubSprite([BROTH, GREEN]), face: [8, 12], tip: 'A belt into a delivery crate; a crate pusher puts the full ones on the van. It keeps a day: freeze what the van can\'t take tonight.' },
      { x: 274, y: 166, label: 'Sell', art: van, wide: true, tip: 'The van empties it every night.' },
      { x: 150, y: 166, label: 'Chest', opt: true, art: () => chestSprite(false, false, 0), add: [[() => sliceIcon('loaf', 2, [CRUST]), '']], tip: 'A field chest with power line under it: salt, tubs and day-old bread for croutons come out of it by themselves.' },
      { x: 60, y: 166, label: 'Chopper', opt: true, art: f => chopperSprite([28, 0.7, 0.5], f), tip: 'If you like: set to chunks, diced or fine, on the way in.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 1, 1], [5, 2, 1], [0, 6, 1], [6, 1, 1]] },
  },
  // Build 294
  pie: {
    hand: { nodes: [
      { x: 34, y: 88, label: 'Flour', art: () => flourIcon(CREAM), tip: 'Any flour makes pastry: wheat is easiest to work. No yeast: pastry doesn\'t rise.' },
      { x: 102, y: 88, label: 'Pastry', art: () => bowlSprite('wet', 0, CREAM), add: [[drop, ''], [saltIcon, '']], tip: 'At the mixing bowl pick Pastry: flour, water and salt. The usual gets it right. Knead it, then onto a tray: 3 flour a pie.' },
      { x: 170, y: 88, label: 'Fill it', art: () => cutboardSprite('pie', [CREAM, RED], 3, 16), add: [[() => crop('strawberry'), ''], [() => crop('potato'), '']], tip: 'On the cutting board: crops, chopped crops or jam, about 3 a pie. Fruit, the field or pumpkin: each makes its own kind of pie.' },
      { x: 238, y: 88, label: 'Lid', art: () => pieTrayIcon(CREAM, RED, 'lattice'), tip: 'Pick a lid: closed, vented, a lattice, or none for a tart. It is the look and the name; a closed pie bakes slowest, a tart quickest. A filling that is too watery soaks the pastry whatever the lid.' },
      { x: 306, y: 88, label: 'Bake', art: f => ovenSprite(2, CRUST, false, RED), steam: true, meter: true, tip: 'A medium oven. Take it out golden.' },
      { x: 306, y: 166, label: 'Box it', big: true, art: () => pieSprite('lattice', [CRUST, RED]), face: [8, 6], tip: 'Into pie boxes from your pockets. It keeps about a day, longer in the fridge.' },
      { x: 222, y: 166, label: 'Sell', art: van, wide: true, tip: 'In a delivery crate, onto the van.' },
      { x: 50, y: 166, label: 'Jam', opt: true, art: () => jarSprite([RED]), tip: 'If you like: a jar of jam from the stove sweetens a fruit pie, or on its own makes an open tart.' },
      { x: 136, y: 166, label: 'Rest it', opt: true, art: () => coldSprite('fridge', 2), add: [[moon, '']], tip: 'If you like: the tray of pastry a night in the fridge before you fill it. It bakes up finer: with starred crops, Excellent.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [7, 2, 1], [1, 8, 1], [8, 2, 1]] },
    machine: { nodes: [   // Build 296
      { x: 30, y: 88, label: 'Grain', art: () => pickerSprite(0, true, 0), add: [[() => crop('wheat'), '']], tip: 'Pickers put the grain on a belt to the mill, and the mill\'s flour on to the mixer.' },
      { x: 96, y: 88, label: 'Mixer', art: f => mixerSprite(CREAM, f, true), add: [[drop, ''], [saltIcon, '']], tip: 'Set it to Pastry: flour, piped water and salt from a chest on its line, no yeast. A tray of pastry comes out.' },
      { x: 164, y: 88, label: 'Pie filler', art: f => pieFillerSprite(RED, CREAM, f, true), tip: 'Set how much filling a tray, the sugar, the lid, and how long the pastry rests in it first (a night makes it finer). The filling comes by belts: crops, chopped crops, or jam straight off a kettle.' },
      { x: 234, y: 88, label: 'Belt oven', art: f => tunnelSprite(2, CRUST, f), steam: true, tip: 'Bakes the pies to just what you set: golden is 62 to 82%.' },
      { x: 304, y: 88, label: 'Packer', art: f => packerSprite({ dish: 'pie', colours: [CRUST, RED] }, f), add: [[pieBoxIcon, 'BOXES']], tip: 'Boxes them under your label; the boxes come out of a chest on its line.' },
      { x: 304, y: 166, label: 'Crate', big: true, art: () => pieSprite('lattice', [CRUST, RED]), face: [8, 6], tip: 'A belt into a delivery crate; a crate pusher puts the full ones on the van. A pie keeps about a day.' },
      { x: 200, y: 166, label: 'Sell', art: van, wide: true, tip: 'The van empties it every night.' },
      { x: 96, y: 166, label: 'Filling', opt: true, art: () => pickerSprite(0, true, 0), add: [[() => crop('pumpkin'), '']], tip: 'A field of its own, belted to the pie filler: two or three belts with an amount for each keep a mix.' }],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [7, 2, 1]] },
  },
};
// Build 363: butter, from the barn's milk
CARDS.butter = { hand: { nodes: [
  { x: 40, y: 88, label: 'Milk', art: () => milkIcon(), tip: 'Cows give milk at the barn each night. Take it from the churn there, or belt it away.' },
  { x: 124, y: 88, label: 'Churn', art: f => churnSprite(true, false, f), tip: 'A butter churn on the kitchen floor, on the power line. Pour milk in: three bottles make a block, an hour apiece.' },
  { x: 208, y: 88, label: 'Butter', art: () => butterIcon(), tip: 'A block, worth more than its milk. It keeps a few days; in the fridge it keeps for weeks.' },
  { x: 296, y: 88, label: 'In a dough', big: true, art: () => bowlSprite('rise', 3), tip: 'Into the mixing bowl with the flour: pastry turns short and flaky (a better pie), a loaf rich.' },
  { x: 208, y: 166, label: 'Wrap it', art: () => butterPacketIcon(), tip: 'Butter can\'t be sold as it is. Click the churn with butter paper in hand: wrapped under your label, it is a packet.' },
  { x: 112, y: 166, label: 'Sell', art: van, wide: true, tip: 'Packets go in a dispatch crate like jars of jam, and the grocer\'s van takes them each night.' },
  { x: 296, y: 166, label: 'Fridge', opt: true, art: () => coldSprite('fridge', 3), tip: 'Blocks and packets keep about ten times as long in the fridge.' }],
  edges: [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [6, 2, 1]] } };
export const HOW_DISHES = [['jam', 'Jam'], ['bread', 'Bread'], ['soup', 'Soup'], ['pie', 'Pie'], ['butter', 'Butter']];
// Build 339: how the farm runs itself, for a beginner: water, power, picking and sowing, on the same cards as the kitchen's
const fit = (key, img) => { if (!SP['fit:' + key]) { const [c, x] = makeCanvas(16, 16), k = Math.min(16 / img.width, 16 / img.height), w = Math.round(img.width * k), h = Math.round(img.height * k); x.imageSmoothingEnabled = false; x.drawImage(img, Math.round((16 - w) / 2), 16 - h, w, h); SP['fit:' + key] = c; } return SP['fit:' + key]; };
const grow = (k, stage) => cropSprite(SP[k] = SP[k] || makeSpecies(WILD_BASES[k], { name: WILD_NAMES[k] }), stage);
const wetBed = (k, stage) => { const key = 'bed:' + k + stage; if (!SP[key]) { const [c, x] = makeCanvas(16, 16); x.drawImage(soilTile(2, 0), 0, 0); x.globalCompositeOperation = 'destination-in'; x.fillStyle = '#000'; x.fillRect(2, 10, 12, 5); x.fillRect(1, 11, 14, 3); x.globalCompositeOperation = 'source-over'; x.drawImage(grow(k, stage), 0, 0); SP[key] = c; } return SP[key]; };   // a watered bed with its plant
const planIcon = () => { if (!SP.plan) { const [c, x] = makeCanvas(16, 16), R = (a, b, w, h, k) => { x.fillStyle = k; x.fillRect(a, b, w, h); }; R(1, 2, 14, 12, '#3b2314'); R(2, 3, 12, 10, '#f3e2bd'); R(3, 4, 4, 4, '#e0503f'); R(9, 4, 4, 4, '#f2b33d'); R(3, 9, 4, 3, '#7ac04a'); R(9, 9, 4, 3, '#7ac04a'); R(4, 5, 2, 2, '#ffffff'); SP.plan = c; } return SP.plan; };
CARDS.water = { machine: { nodes: [
  { x: 40, y: 88, label: 'Well', art: f => fit('well' + (f % 2), wellSprite(f % 2)), tip: 'Everything starts at the well: its flow reaches a few tiles of pipe.' },
  { x: 124, y: 88, label: 'Pipe', art: () => pipeSprite(10, true), tip: 'Lay it from the well a tile at a time, over grass or under beds. Every tile it travels costs a little of the flow.' },
  { x: 208, y: 88, label: 'Sprinkler', art: f => sprinklerSprite(0, f), tip: 'Stand it on the pipe among the beds. It waters the square round it by itself; the bigger ones reach further.' },
  { x: 296, y: 88, label: 'Beds stay wet', big: true, art: () => wetBed('tomato', 2), tip: 'The beds in reach stay watered: no more trips with the can. Rain does the same for free.' },
  { x: 124, y: 166, label: 'Pump', opt: true, art: f => fit('pump' + f, pumpSprite(1, f)), tip: 'Pipe dry at the far end? A pump on it adds flow: a hand pump, a windmill, or an engine that burns fuel.' }],
  edges: [[0, 1], [1, 2], [2, 3], [4, 1, 1]] } };
CARDS.power = { machine: { nodes: [
  { x: 40, y: 88, label: 'Fuel', art: () => fuelIcon(), tip: 'Generators burn cans of fuel from the catalogue. Click the generator with a can in hand to pour one in.' },
  { x: 124, y: 88, label: 'Generator', art: () => stationIcon('generator'), tip: 'It makes power for the line laid from it while it has fuel. A bigger one makes more and burns more.' },
  { x: 208, y: 88, label: 'Power line', art: () => lineSprite(10, true), tip: 'Lay it like pipe, from the generator. Machines standing on it draw power; it can share a tile with pipe and belt.' },
  { x: 296, y: 88, label: 'Machines', big: true, art: () => stationIcon('picker'), pair: () => stationIcon('planter'), tip: 'Pickers, planters, hoppers, dryers: each draws some power. Ask for more than the generator makes and the far ones stop.' },
  { x: 124, y: 166, label: 'Fuel tank', opt: true, art: () => stationIcon('fueltank'), tip: 'Set beside a generator, it keeps it topped up. It holds 30 cans: fill it once and the generator runs a good while.' }],
  edges: [[0, 1], [1, 2], [2, 3], [4, 1, 1]] } };
CARDS.picking = { machine: { nodes: [
  { x: 36, y: 88, label: 'Ripe beds', art: () => wetBed('tomato', 3), tip: 'Ripe crops in a picker\'s reach. One crop to a block keeps it simple.' },
  { x: 112, y: 88, label: 'Picker', art: f => stationIcon('picker'), tip: 'On powered line beside the beds: it picks what is ripe in its square into its basket, a few an hour.' },
  { x: 190, y: 88, label: 'Belt', art: f => beltSprite(10, 1, f), tip: 'Lay belt from beside the picker. Its basket tips onto it, and the belt carries the crops along a tile at a time.' },
  { x: 272, y: 88, label: 'Hopper', art: () => stationIcon('hopper'), tip: 'At the belt\'s end, on powered line. Its motor is what moves the belt: no powered hopper, no moving belt.' },
  { x: 272, y: 166, label: 'Crate', art: () => stationIcon('dcrate'), tip: 'Stand the hopper beside a delivery crate in the loading bay and it tips in as the belt runs.' },
  { x: 176, y: 166, label: 'Truck', big: true, art: () => stationIcon('truck'), tip: 'Full crates go on the truck, which drives off at night and pays. The first 8 of each crop a night get full price.' },
  { x: 72, y: 166, label: 'Pusher', opt: true, art: () => stationIcon('pusher'), tip: 'A crate pusher on powered line in the bay puts full crates on the truck for you, and sets an empty down.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [6, 5, 1]] } };
CARDS.sowing = { machine: { nodes: [
  { x: 36, y: 88, label: 'Crops', art: () => crop('carrot'), tip: 'Seed comes from your own crops.' },
  { x: 112, y: 88, label: 'Seed rack', art: () => seedRackIcon(), tip: 'Dry crops on the seed rack and they give seed back.' },
  { x: 190, y: 88, label: 'Chest', art: () => chestSprite(false, false, 0), tip: 'A field chest standing on the planters\' power line. Put the seed in it, and compost bags too if you like.' },
  { x: 272, y: 88, label: 'Planter', art: () => stationIcon('planter'), tip: 'On powered line by the beds: once an hour it sows the empty beds in its reach, with seed from a chest on its line.' },
  { x: 272, y: 166, label: 'Beds sown', big: true, art: () => wetBed('carrot', 2), tip: 'Beds fill again by themselves. Put a picker on the same beds and the block runs itself.' },
  { x: 176, y: 166, label: 'The plan', opt: true, art: () => planIcon(), tip: 'P opens the planting plan: pick blocks on the map, then the crop each sows. A bed changes over when it next comes free.' },
  { x: 72, y: 166, label: 'Compost', opt: true, art: () => compostBinIcon(), tip: 'Bags in the chest too: the planter works one into each bed it sows, for bigger crops.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 3, 1], [6, 2, 1]] } };
// Build 363: the animals and the sun
CARDS.hens = { machine: { nodes: [
  { x: 40, y: 88, label: 'Coop', art: () => coopIcon(), tip: 'Set a coop on open grass. Each hen needs 4 tiles of open grass near it to roam, or she lays nothing.' },
  { x: 124, y: 88, label: 'Hens', art: () => henIcon(1), tip: 'Hens come from the catalogue: click the coop with one to move her in. Six to a coop.' },
  { x: 208, y: 88, label: 'Grain', art: () => crop('corn'), tip: 'Each hen eats a grain a night: click the coop with grain for its dish, or set a feeder near it (a belt can fill a feeder).' },
  { x: 296, y: 88, label: 'Eggs', big: true, art: () => henEggIcon(), tip: 'Each night a hen lays an egg named for the grain she ate, worth twice it. Take them from the coop, or let a belt beside it carry them away.' },
  { x: 208, y: 166, label: 'Sell', art: () => stationIcon('dcrate'), tip: 'Eggs go in a delivery crate for the truck.' },
  { x: 112, y: 166, label: 'Rooster', opt: true, art: () => roosterIcon(1), tip: 'With a rooster about, now and then a hen sits on an egg and a chick hatches. Fences make a pen they share.' },
  { x: 40, y: 166, label: 'Butcher', opt: true, art: () => birdCrateIcon(), tip: 'Picked up into a crate, birds can go to the butcher at the market: sold as they are, or cut.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 1, 1], [6, 1, 1]] } };
CARDS.cows = { machine: { nodes: [
  { x: 40, y: 88, label: 'Barn', art: () => barnSprite(1, 1), tip: 'Set a barn on open grass. Each cow needs 9 tiles of open grass near it to graze, or she gives no milk.' },
  { x: 124, y: 88, label: 'Cows', art: () => cowSprite(0, 0, 'cow'), tip: 'Cows come from the catalogue: click the barn with one to move her in. Four to a barn.' },
  { x: 208, y: 88, label: 'Grain', art: () => crop('corn'), tip: 'A cow eats three grain a night, from the barn\'s trough or a feeder near it. Short of grain, she gives no milk.' },
  { x: 296, y: 88, label: 'Milk', big: true, art: () => milkIcon(), tip: 'Fed and grazing, a cow gives up to three bottles a night into the churn, named for the grain. It goes off in three days: sell it, cook with it, or keep it in the fridge.' },
  { x: 208, y: 166, label: 'Sell', art: () => stationIcon('dcrate'), tip: 'Milk goes in a delivery crate for the truck. A belt beside the barn carries it away.' },
  { x: 112, y: 166, label: 'Bull', opt: true, art: () => cowSprite(2, 0, 'bull'), tip: 'With a bull grazing with them, now and then a cow is in calf: a calf is born nine nights later.' },
  { x: 40, y: 166, label: 'Forklift', opt: true, art: () => fit('forklift', forkliftSprite()), tip: 'On the forklift, click a cow at grass to lift her, then a barn with room to let her in.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 1, 1], [6, 1, 1]] } };
CARDS.solar = { machine: { nodes: [
  { x: 40, y: 88, label: 'Panels', art: () => solarSprite(2), tip: 'Solar panels make power from the sun: the most at noon, nothing at night, less under cloud and in winter.' },
  { x: 124, y: 88, label: 'Cable', art: () => cableSprite(10, true), tip: 'Solar cable, its own wire along the ground: the panels on it charge every battery on it.' },
  { x: 208, y: 88, label: 'Battery', art: () => batterySprite(3), tip: 'Set a battery beside a generator, on the cable. What the generator supplies comes out of it first.' },
  { x: 296, y: 88, label: 'Generator', big: true, art: () => stationIcon('generator'), tip: 'The generator still feeds the line and sets how much power it gets. With charge in its battery it burns no fuel at all.' },
  { x: 296, y: 166, label: 'Machines', art: () => stationIcon('picker'), tip: 'Everything on its power line runs as before.' },
  { x: 176, y: 166, label: 'Fuel', opt: true, art: () => fuelIcon(), tip: 'On a dark week the battery runs flat and the generator burns fuel again: keep a little in it.' }],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 3, 1]] } };
export const HOW_FARM = [['water', 'Water'], ['power', 'Power'], ['picking', 'Picking'], ['sowing', 'Sowing'], ['hens', 'Hens'], ['cows', 'Cows'], ['solar', 'Solar power']];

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
  // the dotted ways between the plates, marching
  for (const [a, b, opt] of card.edges) {
    const A = card.nodes[a], B = card.nodes[b], dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, s0 = 26, s1 = L - 28, hot = b === lit, col = opt ? '#c9a86c' : hot ? '#e8743a' : '#b5834f';
    for (let d = s0 + (now / 60) % 7; d < s1 - 4; d += 7) R(A.x + ux * d - 1, A.y + uy * d - 1, 3, 3, col);
    const hx = A.x + ux * s1, hy = A.y + uy * s1; for (let i = 0; i < 6; i++) for (const sgn of [-1, 1]) R(hx - ux * i - uy * sgn * i * 0.8 - 1, hy - uy * i + ux * sgn * i * 0.8 - 1, 2, 2, col);
  }
  card.nodes.forEach((n, i) => {
    const on = i === lit, bob = on ? Math.round(Math.abs(Math.sin(now / 170)) * -3) : 0, r = n.big ? 27 : 23, ring = n.opt ? '#c9a86c' : on ? '#e8743a' : '#8fb35f';
    if (n.big) for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + now / 2600; for (let d = 26; d < 36 + (k % 2) * 5; d += 2) R(n.x + Math.cos(a) * d - 1, n.y + Math.sin(a) * d - 1, 3, 3, k % 2 ? '#ffd86a' : '#ffe9a6'); }   // the finished dish shines
    disc(n.x + 1, n.y + 3, r, 'rgba(90,60,20,0.22)'); disc(n.x, n.y, r, '#3b2314'); disc(n.x, n.y, r - 1, ring); disc(n.x, n.y, r - 3, '#ffffff'); disc(n.x, n.y, r - 5, on ? '#fff4cf' : '#f4f6ee');
    if (n.opt) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; R(n.x + Math.cos(a) * (r - 2) - 1, n.y + Math.sin(a) * (r - 2) - 1, 2, 2, '#fdf3d9'); }
    // its picture, stood on the plate
    const img = n.art(frame), z = n.wide ? 1.35 : n.big ? 3 : 2, w = img.width * z, h = img.height * z, iy = n.y + (n.big ? 21 : 15) - h + (h < 34 ? -(34 - h) / 2 + 2 : 0) + bob;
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

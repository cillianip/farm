// Build 365: what's new. After the game updates, each player sees once (their own browser keeps what they last saw) the
// short lines of every update since then, newest first. Add a line or two here with each build: what a player notices,
// in a few words, never how it works inside.
export const CHANGES = [
  { build: 369, lines: ['Effects by your bars are bigger, and glow when new', 'Hovering an effect shows what it does, not the ground behind it', 'A crate of birds shows each bird\'s head'] },
  { build: 368, lines: ['Eggs, milk, butter and meat in your pockets show their price and uses'] },
  { build: 367, lines: ['Carrying a crate over the truck or van outlines it when it can go on', 'Crates can stand on the track by the truck'] },
  { build: 366, lines: ['Eggs look as dear as their grain: cream, speckled, blue, golden', 'A feeder\'s card shows its grain, who eats it and how long it lasts', 'A coop with grain in its own dish no longer says it has none'] },
  { build: 365, lines: ['This list: what changed, once after each update', 'How-to cards with short tips'] },
  { build: 364, lines: ['Hungry animals make nothing: chicks and calves only grow when fed', 'A clutch or a calf on the way waits while its mother goes hungry'] },
  { build: 363, lines: ['Butter churn (Kitchen supplies): milk into butter', 'Butter in pastry makes a flaky crust, in a loaf a rich one', 'Wrap butter in butter paper to sell it by the van', 'How-to cards for hens, cows, solar power and butter'] },
  { build: 362, lines: ['Milk in soup makes a cream soup; in bread, a soft loaf'] },
  { build: 361, lines: ['The forklift carries cows to another barn'] },
  { build: 360, lines: ['Cows: barns, milk, bulls and calves (open at $20,000 sold)'] },
  { build: 359, lines: ['Solar power opens at $50,000 sold'] },
  { build: 358, lines: ['Solar panels, batteries and solar cable', 'No more fuel truck: fill fuel tanks by hand'] },
  { build: 357, lines: ['Raw chicken goes off in two days, slower in the fridge'] },
  { build: 356, lines: ['The mango, a new tropical tree', 'Fruit picked before its peak looks unripe', 'A picked tree stays full size while its next crop grows'] },
  { build: 355, lines: ['Chicken in soup, pie and bread; bones make stock'] },
  { build: 354, lines: ['Meat pays more at the butcher'] },
  { build: 353, lines: ['A bird is worth what it ate, every meal, not just its last'] },
  { build: 352, lines: ['Picker II and III can wait for fruit to ripen (E on it)'] },
  { build: 351, lines: ['The water filter runs on pump pressure, no power'] },
  { build: 350, lines: ['Co-op: each friend\'s watering can is their own'] },
  { build: 349, lines: ['Clean water: a water filter and a water tank; crops on it give more'] },
  { build: 348, lines: ['Fruit that ripens on the plant looks green until its peak'] },
  { build: 347, lines: ['A fourth star: tending and picking at the peak add one'] },
  { build: 346, lines: ['Some fruit ripens on the plant: pick it at its peak for a star more'] },
  { build: 345, lines: ['Eating a crop raw gets a reaction: sour, sweet or juicy'] },
  { build: 344, lines: ['Bad weather slows crops; a bed cover keeps most of their speed'] },
  { build: 343, lines: ['A bench to sit on by the butcher\'s'] },
];
export const SEEN_KEY = 'farm-seen-build';
export const changesSince = seen => CHANGES.filter(c => c.build > seen);

// Build 339: the paper's odds and ends. A couple of small stories from round the valley every morning, and a headline of its
// own when the night had none. Nothing in them changes the game; they are for reading over breakfast. Picked by the day and
// the farm, so the same morning reads the same; {crop} is one of the crops growing on your farm, {name} is you.
import { makeRng, hashString } from './rng.js';

const ODDS = [
  'The bus driver reports the brakes are fine. Passengers report otherwise.',
  'A hen was seen in a farmer\'s pocket. Officials have asked how. The farmer has not answered.',
  'Barrow makers deny a barrow ever carried 288 birds. "Twenty-four, tops," says one, "and that was a squeeze."',
  'The caterpillars have left the valley. Nobody has written to ask them back.',
  'The greengrocer was grumpy again yesterday. Friends say that is just their face.',
  'A shopper haggled a turnip down to four cents, then paid a dollar out of guilt.',
  'The truck driver takes only eight of anything at full price. "It\'s a system," he says, and will not explain it.',
  'A bird dropped a seed on a farm. The farmer calls it luck; the bird calls it a gift and expects thanks.',
  'Regulars at the Root Cellar say they are on a hot streak. They have been on it for eleven years.',
  'The big board at the Exchange flickered for an hour. Three traders sold everything, then bought it all back at noon.',
  'The market fountain was drained: $3.40 in coins, a spoon and one boot. The boot is being held for its owner.',
  'A weather forecaster admits to "mostly guessing" and is praised for her honesty.',
  '{crop} voted the valley\'s crop of the week by a committee of one.',
  'A farmer was found asleep in a field at 2am. "Resting my eyes," they said, face down in a bed of {crop}.',
  'The butcher has put up a sign: NO LIVE BIRDS IN POCKETS. Nobody will say who it is for.',
  'The council debated a speed limit for forklifts. The only forklift owner in the room abstained.',
  'Belt enthusiasts met last night to talk about belts. The meeting moved at one tile every six minutes.',
  'A jam judge gave first prize to a jar later found to be soup.',
  'The bakery says its bread is "rising to the occasion". The Furrow regrets printing this.',
  'Residents are asked to stop drinking soup through a straw. It upsets the cook.',
  'Lost: one watering can, last seen with someone who swears they put it back on the rack.',
  'A rooster crowed at 3pm. Experts say he has never owned a clock.',
  'A hen laid an egg shaped almost exactly like a potato. On closer inspection it was a potato.',
  'Two farmers with the same name met on the road and argued over which was the real one. Both lost.',
  'A generator ran out of fuel last night. It wants you to know it is fine. It is not fine.',
  'The mayor cut the ribbon on a new fence. The hens got out anyway.',
  'Survey: nine carrots in ten prefer the shade. The tenth was a parsnip.',
  'A shopper offered half price for a pumpkin, then asked whether it came smaller.',
  'The well gave water again yesterday. It gives water every day. It is a slow week.',
  'A goose was seen at the market. There are no geese in the valley. The goose is being looked into.',
  'The bus timetable has changed. The bus has not noticed.',
  'A child named a chicken Dinner. The parents say this is "a bit much".',
  'A crate of {crop} sold at full price. The ninth one did not. Economists are puzzled; the truck driver is not.',
  'The valley\'s oldest resident turns 104 and credits a lifetime of {crop}. The doctor credits luck.',
  'A sprinkler watered the road for an hour. The road is said to be thriving.',
  'Gardening tip of the week: plant seeds the right way up. Readers report this helps.',
  'The model farm is open to visitors. Its farmer has not been seen in years.',
  'A hen crossed the road yesterday. Her motive is still unclear.',
  'Correction: yesterday\'s giant marrow was an ordinary marrow photographed very close up.',
  'A planter sowed a bed with the wrong seed. "It was in the plan," said the plan.',
  'The weather service apologises for Tuesday\'s rain, which it says was meant for the next valley.',
  'A cow was seen in the valley. There are no cows in the valley. Somebody check on the goose.',
  'The butcher says business is slow but tender.',
  'The card dealer at the Root Cellar smiled, for the first time on record. Regulars are alarmed.',
  'The postman reports a week with no dogs. The dog reports a week with no postman.',
  'The old fuel truck driver has taken up beekeeping. He says the bees never ask for a top-up.',
  'A retired farmer remembers when crops grew with no belts, no pickers and nobody watching. "Dark times," she says.',
  'A strawberry left on the seed rack too long is now a raisin with ambitions.',
  'The pineapple has its crown back. "I always had it," the pineapple says.',
  'Mint is greener than ever, sources close to the mint confirm.',
  'A farmer who bowed to a shopper insists it was a bow. Witnesses say it was a nap.',
  'Two hens are in a dispute over a single worm. The worm has left.',
  'The moon was out all night, as reported.',
  'The valley haggling champion won this year by saying nothing at all for six minutes.',
  'The library asks for the return of "Belts: A Love Story", overdue since spring.',
  '{name} was seen talking to a {crop}. Neighbours say the {crop} seemed to be listening.',
  'A shopper asked the greengrocer for "something like {crop}, but cheaper". The greengrocer has not recovered.',
  'Exchange traders deny they check the weather before buying. Umbrellas sold out at the Exchange by noon.',
  'Somebody left a tray of bread on a bench by the fountain. The pigeons have formed a committee.',
  'A scarecrow has been asked to stop scaring the shoppers. It says it was only standing there.',
];
const QUIET = [
  ['Nothing happens, again', 'The Furrow\'s reporter slept through it too.'],
  ['Valley holds its breath', 'For no reason. It has let it out now.'],
  ['Slow news night', 'Our reporter counted the stars. Still all there.'],
  ['Hen does something', 'Details unclear. The hen is not talking.'],
  ['All quiet on every front', 'Even the goose kept its head down.'],
  ['Farmer sleeps, farm grows', 'Experts call it "the whole idea".'],
];
const pick = (state, day, salt) => makeRng((state.seed ^ hashString(salt + day)) >>> 0);
const fill = (state, line, r) => {
  const grown = [...new Set((state.world?.tiles || []).filter(t => t?.crop && !t.crop.dead).map(t => t.crop.speciesId))].map(id => state.species?.[id]?.name).filter(Boolean);
  const crop = grown.length ? grown[Math.floor(r() * grown.length)] : 'turnips';
  return line.replaceAll('{crop}', crop).replaceAll('{name}', state.player?.name || 'A farmer');
};
// n small stories for the morning of `day`, never the same two
export function valleyNews(state, day, n = 2) {
  const r = pick(state, day, 'odds'), out = [], used = new Set();
  while (out.length < n && used.size < ODDS.length) { const i = Math.floor(r() * ODDS.length); if (used.has(i)) continue; used.add(i); out.push(fill(state, ODDS[i], r)); }
  return out;
}
// a headline for a night with no story of its own
export function quietHead(state, day) { const r = pick(state, day, 'quiet'); return QUIET[Math.floor(r() * QUIET.length)]; }

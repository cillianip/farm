// Every tunable number lives here. Times are in GAME HOURS unless the name says "real".
// Conversion: one game day of 24 hours lasts time.dayRealSeconds real seconds (9.6 minutes → 1 game hour = 24 real seconds).
export const CONFIG = {
  tile: 16,
  // scale 4 = 64 px per tile: a closer, cosier view. Settings can set 3 for a wider view in a small window (saved in the browser).
  // Rendering: 'sharp' draws at the screen's pixel ratio (crisp on retina, four times the pixels); 'fast' draws at 1 for old machines.
  render: (typeof localStorage !== 'undefined' && localStorage.getItem('farm-render')) || 'sharp',
  scale: (typeof localStorage !== 'undefined' && [3, 4].includes(+localStorage.getItem('farm-scale'))) ? +localStorage.getItem('farm-scale') : 4,
  screenEdge: 12,
  build: 836,
  emoteMs: 2200,   // Build 310: how long an emote's bubble stays over the head                  // bump every build: a save from an older build is copied aside before it is upgraded
  layout: 8,                   // never bump: the game is public, so a map change must move old saves over in migrate(), not drop them            // px of margin around the near-fullscreen canvas
  world: { w: 64, h: 56, border: 3, chunk: 4, startChunks: 4 },   // tree border depth; 4×4 chunks; start with 2×2 chunks. Build 613 (Cillian: more land, not cheaper land): 8 rows more to the south, two rows of plots (CHUNK_RANGE in world.js); an older save gets the rows put in above the cave's (migrate)

  time: {
    dayRealSeconds: 576,     // one full 24h game day in real seconds (Build 174: 480 → 576, a fifth slower)
    wakeHour: 6,             // the day starts here after sleeping
    passOutHour: 26,         // 2:00 next day → forced sleep
    offlineMaxHours: 0,      // the farm stands still while the game is closed or the tab is hidden (set hours to let it catch up)
  },

  // Soil moisture 0–100 %. Each pour adds waterPerPour; the sun takes evaporationPerHour; a night takes nightDry.
  // Plants grow between growMin and 100 %, fastest between idealMin and idealMax; drought stress below droughtBelow,
  // waterlogging (roots suffocate) above soggyAbove. A second pour on a wet bed waterlogs it; the hoe turns it dry.
  soil: { bedLitres: 5, waterPerPour: 35, evaporationPerHour: 2, nightDry: 15, rainMoisture: 85, rainPerHour: 8,   // Build 388: rain by day waters this much an hour, up to rainMoisture
    growMin: 20, idealMin: 40, idealMax: 85, droughtBelow: 15, soggyAbove: 90,
    // The thirst gene (0–1): a plant drinks uptakePerHour × thirst from its tile while growing, and reads the soil
    // thirstShift × (0.5 − thirst) wetter than it is, so low-thirst plants grow in drier beds and need fewer pours.
    uptakePerHour: 7, thirstShift: 24 },   // the plant's drinking, not the sun, is most of what a bed loses: thirst 0.2 ≈ 1.5 pours a day, 0.8 ≈ 4
  can: { capacity: 8 },         // pours per fill at the well
  // The hoe: seconds per bed and energy per bed at each level. Level 1 is the rusty starter.
  hoe: { seconds: [0.9, 0.6, 0.4], energy: [2, 1.5, 1] },
  // Delivery crate: crops dropped in are collected by the cart overnight and paid in the morning. Base version: one
  // crate, one pickup. SCALING LATER: bigger crates, more crates (eats land), extra pickups per day (carrier upgrades).
  crate: { capacity: 12, middayHour: 12, secondHand: 0.5 },   // with the midday pickup the cart also comes at this hour; the cart buys machines back at this share of the list price
  // The bird is the starter event: it happens once, a few game minutes after the first bed is tilled, and plants one of
  // the 15 basic species. After that, seeds come from the seed rack.
  bird: { firstDelayMinutes: [3, 8], maxTotal: 1, flightSeconds: 2.6 },
  // Seed rack: one produce dries into seeds. seeds = max(minSeeds, round(fruits per harvest × seedsPerFruit)).
  // Base version: one tray. SCALING LATER: more trays, faster drying.
  // seeds = fruits per harvest × seedsPerFruit, rolled within ±seedVariance, never below minSeeds. Drying takes dryHours
  // × (0.7 + size × 0.6) × (0.8 + thirst × 0.4): big, juicy fruit dries slowly, small dry grain fast.
  seedRack: { trays: 1, dryHours: 4, seedsPerFruit: 2, minSeeds: 2, seedVariance: 0.35, tray2: { price: 450, speed: 2 }, extraPrice: 350, extraGrowth: 1.6 },   // Build 195: another rack $350, each after ×1.6   // Build 188: Drying tray II, every tray dries twice as fast
  actions: { hoeSeconds: 0.9, waterSeconds: 0.7, fillSeconds: 1.0, drinkSeconds: 0.9, eatSeconds: 1.6, plantSeconds: 0.5, sipSeconds: 1.5, eatWalk: 0.45 },   // Build 638: eatWalk, your speed while eating
  // Build 153: the cellar's water bottle: four sips, each puts this much of your thirst right
  bottle: { sips: 4, sip: 30 },
  // Quick hands: seconds per crop into the crate (or onto a tray) at each level. Level 1 is you, untrained.
  hands: { dropSeconds: [0.35, 0.22, 0.12] },
  // Sprinkler I (stage 3, the first automation). Sits on a tile of your land and, day and night (Build 406), gives a pour to
  // any bed within radius the moment it dries below idealMin (planted or not, so a bed is wet when you plant it). It
  // never goes above the band, so it cannot waterlog. The water is metered: pricePerPour is charged against the night's sale. Sized so
  // a sprinkler over beds the cart can sell runs at 10–20% of what they earn, and one over beds it cannot sell loses
  // money. Prices are flat per tier: scaling comes from the tiers and the infrastructure under them, not a rising price
  // tag. II and III reach 2 and 3 tiles (24 and 48 beds) and draw 2 and 4 of the line's pressure (see `pump`).
  // A sprinkler wets a bed gradually: a pour's worth of water over sprayMinutes, from the moment the bed drops below the band until it is topped up.
  sprinkler: { pricePerPour: 0.2, sprayMinutes: 20, tiers: [
    { name: 'Sprinkler I', radius: 1, price: 140, draw: 1 },
    { name: 'Sprinkler II', radius: 2, price: 350, draw: 2 },
    { name: 'Sprinkler III', radius: 3, price: 900, draw: 4 },
  ] },
  // Pipe: the infrastructure under the sprinklers. Sections come in packs; each one laid takes a clear tile (yard or
  // your land, never a bed). A sprinkler runs only on a pipe tile with an unbroken line back to the well. The limit on
  // automation is what you can lay and where, not a rising price tag.
  pipe: { packSize: 10, packPrice: 20 },
  // Pumps: flow. (The old model: the well ran `wellFeeds` sprinklers and every pump on fed pipe added
  // its `feeds`. Past the cap the sprinklers furthest down the line (by pipe distance) run dry. The windmill stands
  // the engine burns fuel every day it stands on fed pipe. Every pump gives a constant feed: a farm that stops when you are not looking is misery.
  // Power (the start of stage 4). A generator stands on your land and, while switched on and fuelled, burns a can of fuel a night and
  // makes `power` for the line laid from it; each machine on the line draws its own `power`, nearest the generator
  // first by line distance. The line carries power only. A picker on powered line takes `perHour` ripe crops an hour
  // from the beds in its reach into a basket and drops the basket on a belt beside it. Belt is laid a tile a section
  // like pipe and line (it can share a tile with both); a run of belt moves its crops one tile every `stepMinutes`
  // toward the powered hopper it reaches (the hopper's motor drives the belt, which is why it draws more power),
  // each tile holding `holds` crops. A hopper beside the crate tips into it when the cart comes; a hopper anywhere
  // else is a store you empty by hand. Tiers (faster, stronger) come later with a level like pumps.
  power: { generator: { price: 600, fuelPerDay: 1, power: 6, idleBurn: 0.25, tiers: [{ name: 'Generator', power: 6, fuelPerDay: 1, tank: 10, price: 600 }, { name: 'Generator II', power: 12, fuelPerDay: 2, tank: 24, price: 1400 }, { name: 'Generator III', power: 20, fuelPerDay: 3, tank: 45, price: 3000 }] }, line: { packSize: 10, packPrice: 25 }, fueltank: { price: 800, holds: 30 },   // Build 338: 30, not 200: the truck tops it up every night and the most anything burns in one is 9   // generator tiers (Build 82): more power, more cans a night   // Build 210: a bigger tank each generator tier; fuelPerDay is its burn flat out, less when its line draws less (never under idleBurn of it)
    // Build 307: the Power Station: four Generator IIIs in a square and the fee, built by the crew overnight. More than the
    // four (80 power on 12 cans) on less fuel; the crew moves it for `moveShare` of the fee
    station: { name: 'Power Station', power: 100, fuelPerDay: 9, tank: 150, fee: 8000, moveShare: 0.1 },
    belt: { packSize: 10, packPrice: 40, holds: 4, stepMinutes: 6, tick: 1.5, tiers: [{ name: 'Belt', every: 4, packPrice: 40 }, { name: 'Belt II', every: 2, packPrice: 160 }, { name: 'Belt III', every: 1, packPrice: 600 }] },   // Build 217: the belts step every `tick` game minutes; a tier's tile moves its crops on every `every`th (6, 3, 1.5 minutes)
    picker: { price: 250, radius: 1, perHour: 1, holds: 6, power: 1, tiers: [{ name: 'Picker', radius: 1, block: 1, perHour: 4, holds: 8, power: 1, price: 250 }, { name: 'Picker II', radius: 2, block: 2, perHour: 8, holds: 16, power: 2, price: 650 }, { name: 'Picker III', radius: 3, block: 3, perHour: 16, holds: 32, power: 3, price: 1400 }] },   // Build 352: II and III a little dearer, for waiting for the peak; a tier reaches as far as the sprinkler of the same tier: stacked on it (Build 89) they work the same square
    // The planter (Build 81): on powered line like a picker; holds seeds and bags you load by hand; once an hour it plants the empty
    // beds in its reach with the seed it holds, working a bag in first when it has one. Planting and fertilising in one machine.
    planter: { seeds: 30, bags: 10, tiers: [{ name: 'Planter', radius: 1, block: 1, perHour: 2, power: 1, price: 350 }, { name: 'Planter II', radius: 2, block: 2, perHour: 4, power: 2, price: 800 }, { name: 'Planter III', radius: 3, block: 3, perHour: 6, power: 3, price: 1700 }] },
    hopper: { price: 400, holds: 30, power: 2 },
    // The dryer (Build 67): the first thing that turns a crop into a product. On powered line like a picker; belt run to it feeds
    // it (its motor drives that belt, like a hopper's) and it sets what it has dried on any running belt beside it that leads away.
    // It dries `batch` of one kind at a time, taking baseHours + skinHours × the skin gene; `holds` wait in the hopper on top, `output` on the tray.
    dryer: { price: 320, holds: 8, output: 12, batch: 4, power: 1, baseHours: 3, skinHours: 5, tiers: [{ name: 'Dryer', holds: 8, output: 12, batch: 4, power: 1, price: 320 }, { name: 'Dryer II', holds: 16, output: 24, batch: 8, power: 2, price: 850 }, { name: 'Dryer III', holds: 32, output: 48, batch: 16, power: 3, price: 2200 }] },   // Build 174: Dryer II dries twice as many at once; Build 188: Dryer III twice that again
    // Build 71: a splitter sits on a belt tile and sends each crop that arrives down a different way in turn; a filter sends dried
    // goods one way and everything else the other (click it to swap the sides). Neither needs power: the belt carries them.
    splitter: { price: 60 }, filter: { price: 90 },
    // Build 167: the gate sits on a belt tile (Build 175: the seed gate, keeping 1 in 4, 8 or 16 back for seed; it used to let the first `demand.full` of each
    // crop through toward the crate each pickup, the rest the other way: only what fetches full price goes to sell
    gate: { price: 150 },
    // Build 198: the crate pusher stands on powered line on the bay's gravel; a full crate touching it goes onto the truck while
    // it has a slot, and an empty is set down in its place. Sold after the medium truck; each one more dear by `extraGrowth`.
    pusher: { name: 'Crate pusher', price: 2500, power: 1, extraGrowth: 1.6 },
    // Build 390: the cover rail: on power line beside a block, it holds bed covers and lays them over the beds in `radius`
    // while frost, hail, a storm or the cold is on them (Build 391: a sensor, not a forecast)
    coverrail: { name: 'Cover rail', price: 1500, power: 1, radius: 4, holds: 80 },
    // Build 623: the Christmas tree, a look: on powered line its lights run through their colours; sold while the theme is on
    xmastree: { name: 'Christmas tree', price: 600, power: 1 } },
  // Flow has a range in tiles, like a signal. The well gives `wellHead` tiles of flow to the pipe leaving it; every tile
  // travelled costs 1; where the pipe splits, each branch gets what it asks for (the sprinklers and tiles beyond it) and
  // what none asked for is shared evenly, so a short stub never starves a long run; a sprinkler drinks its
  // `draw` from the flow at its tile and runs only when that much arrives; a running pump standing in the flow adds its
  // `head` tiles from where it stands. Pipe the flow does not reach is dry. The well alone wets the yard, not the farm.
  pump: { wellHead: 6, tiers: [
    { name: 'Hand pump', head: 16, price: 200 },   // priced so two of them cost a windmill and give less, on two tiles
    { name: 'Windmill', head: 36, price: 400 },
    { name: 'Engine', head: 180, price: 1200, fuelPerDay: 1, power: 3 },   // Build 392: `power` kW it draws from a battery hooked to it, a can's worth a day at half a generator's: a motor on a battery wastes less than an engine on fuel   // five windmills of head on one tile for three windmills' money; it burns a can a night (see `fuel`)
  ],
  // Build 308: the Water Tower: four Engines in a square and the fee, built by the crew overnight. More flow than the four
  // (720 on 4 cans) on less fuel; the crew moves it for `moveShare` of the fee
  tower: { name: 'Water Tower', head: 900, fuelPerDay: 3, power: 9, tank: 60, fee: 4000, moveShare: 0.1 } },
  // Fuel is a thing you carry: the catalogue sells it by the can, you pour cans into a generator or an engine, and each
  // running one burns `fuelPerDay` cans a night. A tank holds `tank` cans. Empty, the machine stops until you fill it.
  breath: { person: 1, hen: 0.08, cow: 8, young: 0.5 },
  uptake: { perKgDry: 1.65, dry: { root: 0.13, bush: 0.12, gourd: 0.08, grain: 0.88, flower: 0.15, vine: 0.12, tree: 0.15 }, index: { root: 0.6, grain: 0.45, other: 0.5 } },   // Build 447: CO2 a crop took in as it grew, counted when picked: its weight × the share of it that is dry matter (`dry`), over the share of the plant that is the crop (`index`), × 1.65 kg of CO2 a kg of dry matter (dry matter is about 45% carbon)   // Build 371: kg of CO2 a day from living things: you, a hen, a cow (her breath and the methane, as CO2); a chick or calf `young` of that
  fuel: { price: 8, packSize: 5, tank: 7, litres: 20, co2PerLitre: 2.68 },   // Build 349: a can is 20 litres of diesel; burning a litre gives 2.68 kg of CO2
  // Build 358: solar. Panels on the solar cable charge the batteries on the same run of it, by daylight (`day`, a curve
  // through noon), the sky (clear at `clear` humidity or under, `dim` less at `clear` + `cloudy`) and the season. A battery
  // hooked to a generator beside it pays for what that generator supplies, in power-hours, before any fuel burns.
  solar: { gate: 50000, panel: { price: 6000, power: 2 }, battery: { price: 40000, holds: 80 }, cable: { packSize: 10, packPrice: 250 },   // Build 359: late in the game: shut till the farm has sold `gate`, so the early farm still fuels by hand
    day: [6, 20], clear: 30, cloudy: 60, dim: 0.7, season: [0.9, 1, 0.7, 0.45] },
  // Build 349: clean water. The well and the pipes from it give brackish water: crops grow on it as they always have, but
  // a bed watered clean (through a water filter on the line, from a water tank filled clean, or by rain, which washes the
  // salt down: rainKeep is the share of it left) yields up to `yield` more. Brackish water to drink quenches, then leaves you
  // thirsty sooner (the salty effect, `drink`). The filter is a machine on the pipe, powered by line under it; the tank
  // stands on pipe, fills from it (`fillPerHour` pours an hour) and catches `rain` pours on a wet day.
  // Build 411 (WATER.md): litres. A bed full to 100% holds soil.bedLitres. The filter costs `draw` of the pressure and
  // cleans up to `lph` litres an hour, running all the time water reaches it. A tank holds `holds` litres, fills from
  // pressured pipe at up to `lineLph` (clean if a filter before it, up to what the filter has to spare) and with `rain` a
  // wet night; Build 752: the flow goes on through it with `boost` more while it has water; Build 786: dry, the line's own
  // water goes past it to the sprinklers. `outHead` is no longer read
  clean: { yield: 0.25, rainKeep: 0.3, drink: { mins: 120, power: 0.6 }, desal: { price: 900, draw: 2, lph: 20 }, cistern: { price: 350, holds: 2000, lineLph: 240, rain: 100, outHead: 2, boost: 1, sip: 0.5, oldHolds: 40, reserve: 50 },   // Build 617: reserve, the litres a tank that ran dry holds before its outlet opens again
    // Build 414: one filter (20 L an hour, some 90 beds); four standing in a square the crew builds overnight into a
    // Filtration plant, enough for the whole farm (the land holds some 670 beds)
    bigtank: { name: 'Big water tank', holds: 10000, boost: 4, lineLph: 960, rain: 400, fee: 1000, moveShare: 0.1 },   // Build 786: four tanks in a square, built into one by the crew
    twin: { name: 'Twin filter', lph: 60, fee: 1200, moveShare: 0.1 },   // Build 620: two side by side, the crew's midpoint
    plant: { name: 'Filtration plant', lph: 160, fee: 3000, moveShare: 0.1 } },
  // Build 316: hens (see hens.js): shown once the farm has sold `gate`; an egg sells for eggMult × the grain its hen ate
  butcher: { meatMult: 14, fee: 0.1, cuts: { whole: 1.25, breast: 0.4, leg: 0.25, bones: 0.1 }, bands: [{ name: 'small', meals: 0, mult: 0.5 }, { name: 'grown', meals: 6, mult: 1 }, { name: 'plump', meals: 12, mult: 1.4 }], more: { meals: 6, mult: 0.3, names: ['heavy', 'hefty', 'huge'] } },   // Build 444: past plump a bird keeps filling out: every `more.meals` meals another `more.mult`, for ever   // Build 333: a bird is worth meatMult × the grain it ate last (stars and all) × its band's mult, by the meals it has eaten on your farm; cutting costs `fee` of that a bird; a cut sells for its share of it   // Build 354: meatMult 14 (was 8), so meat pays a little better than eggs
  // Build 360: cows. Shut until the farm has sold `gate`. A barn houses `perBarn` cattle; a cow eats `eats` grain a night and,
  // fed full with `room` tiles of grass to graze within `radius`, gives `milk` bottles × her yield gene into the churn, each
  // worth `milkMult` × the grain she ate. A bull about: now and then (`calve` a night) a cow is in calf, born `calfNights` later
  // and grown `growNights` after. Past `milkDays` a cow gives `oldMilk` as much. Coats: as the hens' feathers.
  // Build 370: beef. Cattle marked in the barn go to the butcher on his lorry at night: sold as they are, or cut (a fee of
  // `fee` of their worth) into steaks, a roast, mince and bones that come back to the porch chest. A beast is worth `mult` ×
  // the average grain it ate × its band's mult, by the nights it was fed here; a bought one's earlier meals count as plain feed
  // Build 373: the freight run, piece 1: the freight bay in the fourth lane (the fourth truck's place) and your own road
  // vehicle there, loaded with crates to drive to the station. Shut (`open` false) until the road and the station are built.
  // It opens once the first three trucks are the largest and the farm has sold `gate`.
  // Build 399: the online shop (ONLINE.md). A crate on a warehouse rack is listed; buyers come at `demand` dollars of goods a
  // day (what the goods fetch at the town's full price), set when the shop opens at `demandStart` times the farm's average
  // day of sales (never under `demandFloor`), and take the oldest crate first. A bought crate goes out on the next truck: if
  // a night's truck goes without it (and it was bought `grace` minutes before), the order is cancelled. The shop pays the
  // goods' worth times its rate: `base`, and a share from reviews (the last `reviews`, up to ±`reviewSpan`)
  // Build 410: buyers counted in orders a day, not dollars: each takes one crate, so a dearer crate earns more. A crate
  // far dearer than your usual one counts as a little more than one order: (its worth ÷ your usual) ^ sizeExp, between
  // sizeMin and sizeMax; your usual follows the crates you sell (refKeep). Starts at perDayStart × the crates the farm
  // sold a day, never under perDayFloor; each day busier or quieter by up to `noise`
  cave: { price: 25000, days: 3, dig: [8000, 11000, 15000, 20000, 27000, 36000, 48000, 64000, 85000, 110000, 145000, 190000], digDays: 1, shelvesPerRoom: 2, shelfHolds: 3, shelfPrice: 1200 },   // Build 438: more shelves are bought, three wheels each   // Build 435: the cheese cave: bought and dug over `days`; a room more for each land deed, each dearer
  whauto: { crane: 0.5, hook: 2.5, roll: 0.4, cranePrice: 300000, rollersPrice: 200000 },   // Build 421: the crane (tiles a game minute, minutes to lower or raise its hook), the rollers (tiles a game minute)
  online: { base: 0.8, perDayStart: 0.75, perDayFloor: 4, sizeExp: 0.3, sizeMin: 0.5, sizeMax: 3, refKeep: 0.9, demandStart: 1.5, demandFloor: 400, noise: 0.25, grace: 240, reviews: 20, reviewSpan: 0.1, website: 0.05, log: 30,
    warehouse: 100000, railway: 2500000, railCrops: 8640, railDays: 3,
    far: 0.25, farDemand: 1, trainMargin: 3, cold: 0.05, coldroom: 250000, reefer: 150000,
    // Build 408: the website, in stages: each bought, built over `days`, then published once your design work on it is
    // done. `rate`: added to the shop's rate; `pace`: a share more buyers. Only the first is built yet
    web: [{ name: 'Your page', price: 50000, days: 1, rate: 0.05, pace: 0.25, open: true }, { name: 'Photos', price: 150000, days: 2, open: true }, { name: 'Reviews on show', price: 400000, days: 2, open: true }, { name: 'Customer service', price: 600000, days: 3, open: true }],
    webColours: ['#c8553d', '#e8a33a', '#e8d14a', '#5fa14a', '#3d8f8a', '#3d6fb0', '#7a4fa0', '#3b2314', '#f5efd8'], webLogos: ['leaf', 'carrot', 'sun', 'barn', 'drop', 'star'],
    photoSpeed: 0.3, photoReach: 12, photoLight: 60, feature: 3, complain: 0.12, inboxDays: 1,
    // Build 417: adverts (Google Ads, made a game). Each game hour, for each crop advertised, `searches` people look for
    // it (a day busier or quieter); the ads on it are ranked by bid × quality and the top `show.length` are seen by those
    // shares; a click rate by place × quality; you pay just over the next one down. A click buys with `conv` chance, if a
    // crate of it is listed. A fair click: `fair` of what a crate of it fetches (the rivals bid about it, and it is suggested)
    ads: { camps: 3, reserve: 0.25, searches: 24, show: [1, 0.7, 0.4], ctr: [0.07, 0.045, 0.025], conv: 0.12, fair: 0.045, minBudget: 5, head: 30, log: 12 },   // Build 416: up to `feature` reviews shown on the page; a share `complain` of delivered orders brings a complaint, answered within `inboxDays` at the desk once customer service is live   // Build 415: a photographed crop's crates count up to `photoSpeed` less of an order (they sell faster), by the shot: how centred (off by `photoReach` pixels is nothing) and how well lit (off by `photoLight` is nothing)   // Build 403: cold goods pay `cold` more; the cold room's and the refrigeration unit's prices   // Build 400: far buyers (with the railway) pay `far` more on the rate, bring as much again in orders as near buyers, and want their crates on a train at least `trainMargin` hours off   // the warehouse's price; the railway: crops sold through the shop first, then its price, then built over `railDays`
    // Build 418: regulars. A buyer an advert brought may stay (`stay`, `stayLate` if the order came late, or after a
    // complaint made good); each regular adds `regular` orders a day to your usual. Each night a share `leave` drift off,
    // `leaveEmpty` if buyers found nothing listed that day; a missed order or a complaint not made good loses one
    regulars: { regular: 0.25, stay: 0.3, stayLate: 0.1, leave: 0.03, leaveEmpty: 0.1 },
    // Build 419: the adverts' upgrades, each bought once (some in levels), each on one step of the funnel. `v` is the
    // number at each level, from none bought: searches ×, campaigns, clicks × (1 + v × the photo), drift ×, orders a
    // day a regular, a share of regulars bringing a friend each night
    adUps: [
      { id: 'reach', step: 'search', names: ['County reach', 'Country reach'], prices: [300000, 2000000], v: [1, 2.5, 6], words: 'more people searching each hour; bigger rival farms bid too' },
      { id: 'slots', step: 'search', names: ['More campaigns', 'Even more campaigns'], prices: [200000, 1000000], v: [3, 5, 8], words: 'more crops advertised at once' },
      { id: 'picture', step: 'click', names: ['Picture adverts'], prices: [100000], v: [0, 0.6], words: 'your crop photo in the advert: more clicks, the better the photo' },
      { id: 'loyalty', step: 'regular', names: ['Loyalty card'], prices: [500000], v: [0.25, 1 / 3], words: 'regulars order more often' },
      { id: 'newsletter', step: 'regular', names: ['Newsletter'], prices: [250000], v: [1, 0.66], words: 'fewer regulars drift off' },
      { id: 'friend', step: 'regular', names: ['Tell a friend'], prices: [750000], v: [0, 0.02], words: 'regulars bring friends, who become regulars' },
    ] },
  freight: { open: true,   // Build 376: open: the road, the police and the station are built
    gate: 1000000, price: 150000, vehicles: [{ name: 'Farm truck', slots: 6, price: 0 }, { name: 'Freight van', slots: 12, price: 60000 }, { name: 'Lorry', slots: 24, price: 250000 }],
    // Build 375: bail, a share of what the load is worth, by the offence (speeding: a base and more for each km/h over, to a
    // cap); never under `min` scaled the same way (at the middle rate, 5%, the floor is exactly `min`); hours in the cell
    bail: { min: 2000, mid: 0.05, rate: { stop: 0.03, off: 0.04, side: 0.05, red: 0.06, wrong: 0.06, tractor: 0.08, car: 0.1 }, speed: { base: 0.02, perKmh: 0.002, cap: 0.1 }, cellHours: 2 },
    // Build 376: the goods train: every `every` days from day `first`, at the platform from `arrive` to `depart` (hours); the
    // yard holds `yard` crates; per crop the first `full` at full price, then `steps` (never lower); a fee per train that carries
    train: { first: 2, every: 3, arrive: 9, depart: 16, yard: 48, demand: { full: 15, steps: [0.8] }, sizes: [{ name: 'Short goods', wagons: 4, per: 4, fee: 5000, price: 0 }, { name: 'Long goods', wagons: 8, per: 4, fee: 10000, price: 200000 }, { name: 'Freight liner', wagons: 16, per: 4, fee: 20000, price: 600000 }],   // Build 379: fees ×5 (Build 384: four bins a wagon: 16, 32, 64)
      bins: { pack: 6, price: 3000 },   // Build 384: bulk bins, freight only, sold six at a time
      // Build 378: the station's catalogue: more departures, a refrigerated wagon (fresh crops pay `bonus` more), the yard crane
      // (the whole yard onto the train, `each` seconds a crate), a haulage contract (on train days the freight vehicle goes off on
      // its own with its load to the train, paperwork and all, for `cut` of what those crates make; Build 380)
      departures: [{ name: 'Every three days', every: 3, price: 0 }, { name: 'Every other day', every: 2, price: 250000 }],   // Build 379: no daily train (an older save's is every other day)
      reefer: { price: 300000, bonus: 0.15 }, crane: { price: 400000, each: 0.15 }, haul: { price: 750000, cut: 0.1 } } },
  beef: { mult: 230, fee: 0.1, boughtNights: 20, boughtFeed: 1.2, bands: [{ name: 'young', nights: 0, mult: 0.5 }, { name: 'grown', nights: 15, mult: 1 }, { name: 'prime', nights: 40, mult: 1.4 }],
    cuts: { steak: 0.25, roast: 0.4, mince: 0.4, beefbones: 0.1 }, pieces: [['steak', 2], ['roast', 1], ['mince', 1], ['beefbones', 1]] },
  cows: { gate: 20000, perBarn: 4, barnPrice: 3000, cowPrice: 1200, bullPrice: 1500, eats: 3, milk: 3, milkMult: 2.5, churnHolds: 30, troughHolds: 30, radius: 3, room: 4, feedReach: 3, penMax: 300,
    calve: 0.15, calfNights: 9, growNights: 14, milkDays: 80, oldMilk: 0.6, boughtAge: 20, yield: { bought: [0.8, 1], jitter: 0.06, min: 0.5 }, rareCoat: 0.06, drink: { thirst: 40, food: 8 } },
  // Build 477: horses (see horses.js). Shut until the farm has sold `gate`. A stable on four tiles houses `perStable`; `room` tiles
  // of grass a head within `radius` (or a fenced field up to `penMax`); `eats` grain a night. Genes 0..1: a bought horse rolls in
  // `bought`; a foal takes each from a parent or a blend, mutating `mutate` of the time by up to `mutateBy`. `potential`: how much
  // of her genes she shows by what she ate (oats, other grain, a star each, hungry; capped at `max`). Fit `fitDays` after a ride,
  // soft past `softDays`. `rideSpeed`: the walk on horseback.
  horses: { gate: 80000, perStable: 4, stablePrice: 10000, horsePrice: 5000, eats: 2, rideMinutes: 40, troughHolds: 30, radius: 3, room: 4, feedReach: 3, penMax: 300, foal: 0.12, foalNights: 12, growNights: 20, oldDays: 120, boughtAge: 30, bought: [0.3, 0.6], mutate: 0.15, mutateBy: 0.12, rareCoat: 0.06, potential: { oats: 1, grain: 0.85, star: 0.04, hungry: 0.55, max: 1.1 }, fitDays: 3, softDays: 7, rideSpeed: 1.7, schoolFee: 300 },
  // Build 479: the races (races.js). Fees and purses (purse = fee × purseMult, shared by place); lengths in track units;
  // a horse runs `top` + `topS` × speed a second pushing, `cruise` of it settled, `empty` of it out of puff; stamina drains
  // `drain` / (drainSt + stamina) a second pushing (× cover in cover, × soft.drain on soft going), recovers `recover` settled;
  // a hot horse leaks `hot` × temper of a push when settled. Rivals' genes roll in `class`, their rating drifts `noise` a day.
  races: { classes: [{ id: 'town', name: 'Town', band: [0.3, 0.75], mult: 1, crowd: 0.62 }, { id: 'county', name: 'County', band: [0.55, 0.85], mult: 5, crowd: 0.82 }, { id: 'open', name: 'Open', band: [0.75, 1], mult: 25, crowd: 1 }], perClass: 2, upWins: 2, fees: { sprint: 200, middle: 400, long: 800 }, purseMult: 6, share: [0.6, 0.25, 0.15], lengths: { sprint: 320, middle: 460, long: 620 }, top: 10, topS: 6, kmh: 4.4,   /* Build 829: a length a second in km/h: 44 for the slowest, 70 for the fastest, as real racehorses */
    cruise: 0.88, empty: 0.84, drain: 0.1, drainSt: 0.5, recover: 0.025, cover: 0.6, coverBehind: [0.4, 1.6], hot: 0.35, soft: { speed: 0.96, drain: 1.25 }, rival: { class: [0.3, 0.75], noise: 0.08, days: [60, 140], arc: { green: [0.04, 0.24], peakAt: [0.2, 0.65], hold: [0.05, 0.3], fade: [0.06, 0.32], drift: 0.08, step: 0.035 } }, field: 5, meetingEvery: 2, offIn: 15, times: [11, 14, 17], offLead: 10, warnMins: 120,   /* Build 810: the hours the three races go off, the seconds the field takes to line up, and how long before hers you are told */
    jockeyCut: 0.15, jockeyLuck: 1, stakes: [10, 50, 100, 500], betsPerRace: 3, odds: { steep: 12, cut: 1.1, least: 0.2 },   /* Build 828: how much a better rating counts (12 is what the races come out at; it was 6, and the favourite was free money), the board's cut, its shortest price */
    career: 70, seasonDays: 7, oldShow: 0.85 },
  // Build 760: the art world (art.js). `before`: days of records behind the first day; `sales`: how many change hands a night, `swing`
  // round what each is worth, `keep` days before it is sold again, `fresh`: new pictures only since so many days before, `often` how much of it is each painter's; `worn`: the share with something wrong; `unknown`: the
  // share nobody has seen for years; `lost`: the chance of a fire a night; `death`: not before `after` days, about `mean` after
  // that, and how far the price goes up for good; `sizes` with their share of the usual price
  // Build 761: pictures brought to your stall: how many must know you for each painter, and how the sellers bargain. ask, floor: shares of its worth [neighbours, professionals, a fake]
  art: { deal: { people: { abara: 500, quill: 500, holt: 1000, pask: 1000, marlow: 1000, okoro: 1000, wren: 2500, calloway: 5000, varga: 10000, marsh: 10000, fen: 25000, mori: 1000, vural: 5000, lund: 10000, voss: 10000, costa: 25000, bakker: 50000 }, famous: 50000, fameChance: 0.1, perDay: 3, first: [10, 30], gap: [60, 130], wait: 180, after: 25, fake: 0.22, attic: 0.5, ask: [[0.75, 1.15], [0.95, 1.2]], floor: [[0.45, 0.75], [0.6, 0.82], [0.35, 0.6]], patience: [3, 4], give: [0.3, 0.55], insult: 0.5, rudePeople: 3, fair: 0.6, buyPeople: 0.25,
    // Build 763: selling them: how many can be out, buyers a day (one more at each of `more` people), what they would pay as a share of its worth, how far over that still gets an offer, their first offer; a fake sold is found out this often, `foundDays` later, and costs `foundPeople` of all who know you; `copy`: a fake sold honestly
    sell: { out: 3, perDay: 2, more: [2000, 10000, 50000], first: [15, 45], gap: [40, 90], top: [0.85, 1.2], reach: 1.25, open: [0.72, 0.9], insult: 1.5, people: 1, found: 0.7, foundOwned: 0.95, foundDays: [1, 3], foundPeople: 0.05, copy: 0.03 } },
    before: 180, fresh: 40, keep: 30, sales: [4, 8], sales2: [3, 6], swing: [0.87, 1.15], often: { pask: 1.6, marlow: 1.4, okoro: 1.2, abara: 3, quill: 2, holt: 1.2, wren: 1.1, calloway: 1, marsh: 0.8, varga: 0.6, fen: 0.4, mori: 1.2, vural: 1.1, lund: 1, voss: 0.8, costa: 0.7, bakker: 0.4 }, worn: 0.45, unknown: 0.12, lost: 0.006,
    // Build 778: news and what follows (artprice.js): `first` of a move comes that day; what does not stay wears off over `fade` days and the rest is forgotten slowly; `often` times each painter's own rate; deaths and illness, of living painters
    news: { first: 0.2, fade: 35, forget: 120, often: 1.5, far: 1.1, ill: { often: 0.004, days: [14, 30], up: 0.22 }, death: { up: 0.5, days: 40 },
      // Build 779: lives (a year every `year` days; a young painter's luck: chance, and the usual price times from, to) and the famous
      life: { year: 7, end: [58, 91], start: 0.35, luck: [[0.7, 0.05, 0.25], [0.2, 1, 2.5], [0.1, 10, 22]], gallery: 0.45, come: [20, 60], rise: { before: 18, days: 45, settle: 90, times: [null, [6, 10], [12, 20]] } }, fame: { with: 0.33, creep: 0.0004, fade: 0.004, often: 0.03, ask: 0.15, real: 0.8 } },
    sizes: [{ name: 'Small', k: 0.6 }, { name: 'Medium', k: 1 }, { name: 'Large', k: 1.7 }] },
  // Build 757: how many people know your farm: `full` of them are the old 0 to 100; the words by the number; a haggler's patience
  // grows by one at each of `patience`; online, each `per` people add `pay` to the shop's rate (777), and a crate delivered brings `crate` (late, missed)
  known: { full: 500, words: [[0, 'new here'], [50, 'known locally'], [150, 'well known'], [275, 'popular'], [400, 'famous in the square'], [2000, 'known across the valley'], [10000, 'known across the county'], [50000, 'known across the country'], [150000, 'a household name']], patience: [150, 500],
    online: { per: 10000, pay: 0.01, crate: 60, late: 15, missed: -60 }, farmsN: 6,
    farms: [{ name: 'Hollow Oak Farm', n: 9200 }, { name: 'Greenvale Estates', n: 4100 }, { name: 'Old Mill Orchard', n: 1700 }, { name: 'Bramblewick Acres', n: 720 }, { name: 'Sunny Patch Co.', n: 310 }, { name: 'Mossgate Growers', n: 110 }, { name: 'Larkspur Lodge' }, { name: 'Fenwick Fields' }, { name: 'Thistledown Farm' }, { name: 'Copper Beech' }, { name: 'Two Rivers' }, { name: 'Pebble Lane' }] },
  // Build 773: the pawnshop: bought once from the catalogue when `people` know your farm; then tools, toys and the first pictures come.
  // base: a good maker's, in order; makes: no name, good, best; bad: the share left when broken or a part is gone; lie: how often a
  // opens: how many people each sort needs; comes: how often each sort comes beside the others (Build 774: clocks, jewellery);
  // seller says a better name; waves: [days, how far] the going rate drifts; share: [people, how many callers bring one of these]
  goods: { price: 1000, people: 500, base: { plane: 18, brace: 15, lamp: 24, scales: 28, car: 42, bear: 60, horse: 95, train: 80, watch: 180, alarm: 110, carriage: 420, cuckoo: 270, locket: 450, bracelet: 780, ring: 1300, tiara: 2100 }, opens: { tool: 500, toy: 500, clock: 1500, jewel: 4000 }, comes: { tool: 1, toy: 1, clock: 2, jewel: 3 }, makes: [0.55, 1, 1.4], odds: [0.4, 0.4, 0.2], bad: { tool: 0.35, toy: 0.35, clock: 0.35, jewel: 0.15 }, badOdds: 0.35, lie: 0.3, waves: [[23, 0.1], [61, 0.1]], daily: 0.03, share: [[0, 0.65], [2500, 0.5], [10000, 0.4], [50000, 0.25]] },
  // Build 782: machine faults: how many parts before any breaks; the hours a day's one may come (from, to, and never after `last`)
  faults: { from: 10, hours: [8, 16], last: 20 },
  deco: { pack: 10, paths: { gravel: { name: 'Gravel path', price: 20 }, step: { name: 'Stepping stones', price: 20 }, board: { name: 'Boardwalk', price: 60 }, brick: { name: 'Brick path', price: 100 }, flag: { name: 'Flagstone path', price: 100 } },
    lamps: { ground: { name: 'Ground lantern', price: 75 }, post: { name: 'Lantern post', price: 150 }, string: { name: 'String light post', price: 200 }, iron: { name: 'Iron lamp', price: 500 } }, lit: [18.5, 6] },   // Build 791: looks, bought once; the lamps light themselves
  easel: { price: 40 },   // Build 768: a stand for a picture, as many as you like
  stockboard: { price: 150 },   // Build 734: the stock board, bought once
  hens: { gate: 5000, perCoop: 6, feedHolds: 40, nestHolds: 24, radius: 2, room: 1, eggMult: 2, coopPrice: 900, henPrice: 150, feederPrice: 120, feeder2Holds: 160, feeder2Price: 480, feedReach: 3, dishHolds: 12,
    boughtFeed: 1.2, roosterPrice: 200, hatchNights: 3, growNights: 4, layDays: 40, oldLay: 0.5, boughtAge: 6,
    broody: 0.3, penMax: 160, crateHolds: 4, fencePack: 10, fencePrice: 30, gatePrice: 25,
    lay: { bought: [0.8, 1], jitter: 0.06, min: 0.5, old: 0.9 }, speckled: 0.25, fox: { perRooster: 6, chance: 0.35, take: 6 }, gift: { chance: [0.06, 0.09, 0.13, 0.18, 0.25], gold: 5, clutch: 4, broody: 0.6 } },   // Build 502: `chance` by the egg's tier (common to legendary): a dearer grain's egg hatches a gifted chick more often   // Build 442: a hen chick is now and then (chance) a golden hen, laying `gold` eggs a night, or a silkie, who goes broody more often (`broody`) and sits on up to `clutch` eggs at once; neither passes it on   // Build 441: of the chicks with parents of two colours, those speckled with both (the rest tinted a little toward the other's)   // Build 337: a hen lays on `lay` of her nights: bought ones between the two, a chick the mean of her mother's and father's give or take jitter; birds from before 0.9. A chick's feathers are her mother's or her father's, or now and then (rareFeather) one of the rare three   // Build 336: with a rooster about, the chance a night a hen in a coop with room goes broody; the most ground a pen can be; birds to a crate; fences and gates   // Build 332: a rooster makes the eggs fertile; with hatching on, a hen sits on one for hatchNights instead of laying, and the chick is grown in growNights. A hen past layDays lays oldLay as often   // Build 329: dishHolds, the coop's own grain dish, filled by hand   // Build 327: the feeder, and how far from a coop its hens come to eat
  // Build 322: tending. A growing plant now and then wants a hand (a weed beside it; Build 331: no more bugs): chance a half hour,
  // between minGrowth and maxGrowth %, gone by itself after lastHours. Seeing to it: `growth` % more grown at once, and each
  // tend (up to maxTends) a starPerTend chance of a star more at harvest. Nothing is lost by leaving it. Build 328: only on beds no planter reaches.
  tend: { perHalfHour: 0.02, minGrowth: 8, maxGrowth: 92, lastHours: 8, growth: 6, starPerTend: 0.25, maxTends: 3, seconds: 1.1, energy: 0.5 },
  // The bank, at the delivery sign. One loan at a time: the money comes at once, and every night the bank adds
  // `nightly` of what you owe as interest. Nothing is taken from you: you pay back what you like, when you like, in
  // the catalogue (`payments`, or everything). The rate is the same at every size; bigger loans open once you have
  // sold `gates` worth of crops in all.
  loan: { sizes: [250, 600, 1500, 5000, 15000, 50000, 150000, 400000], gates: [0, 500, 2000, 10000, 40000, 100000, 250000, 600000], nightly: 0.02, payments: [25, 100, 1000, 10000, 100000], graceDays: 14, cut: 0.1, share: 0.25, lateFee: 0.1, catalogMax: 5000,   // Build 239: loans up to this size from the catalogue, bigger ones at the Bank in the Exchange
   
    credit: { min: -3, max: 3, paid: 1, late: -2, rateStep: 0.1, held: 3, cleared: 1, stallDay: 0.05, stallHit: 5, vault: -0.5, cellar: -1.5 } },   // Build 238: past the grace a one-off fee and the interest runs on; your credit (paid on time up, late down; a bad mark fades a step a season) moves your rate and your biggest loan   // Build 215: sizes to $400K by lifetime sales; the nightly rate is now the bank's (see bank)
  // Build 215: the bank's rate (a nightly rate, set each season: drifting back toward `start` by `revert`, nudged by `vol`),
  // a loan's cost over it, and treasury bonds: sizes, terms in nights, a long bond paying `longBonus` × the rate
  // Build 216: the Exchange: commission each way; the market's mood (kept, nudged); a night's chance of news / a rumour for each company;
  // how much of a rumour's effect is priced in at once; a gold strike / a bust; the seed company on bad / fair weather; season results' spread
  exchange: { growth: 0.002, fee: 0.005, moodKeep: 0.85, moodVol: 0.004, news: 0.05, rumour: 0.04, priced: 0.5, strike: 0.006, bust: 0.005, weatherUp: 0.03, weatherDrag: 0.0075, earnings: 0.04,
    // Build 311: the trading day: prices tick every half hour from `open` to `close` (`steps` of them), carrying `daySplit` of a
    // day's jitter and a shared market wobble; the rest comes overnight, after hours, in `nightTicks` hourly prices (news lands as
    // a jump at one of them). `turnover`: the share of a company's stock that changes hands in a day
    open: 8, close: 19, steps: 22, daySplit: 0.5, tickMarket: 0.0012, nightTicks: 13, turnover: 0.003 },
  // Build 228: the rate has no floor or ceiling: it moves in proportion (log), a part of the way toward start × e^(tilt × outlook) each season, so the further out it is the harder it's pulled back
  bank: { rate: { start: 0.0015, vol: 0.12, follow: 0.6, tilt: 0.45 }, loanBase: 0.025, loanSpread: 3, bonds: { sizes: [1000, 10000, 50000, 250000], terms: [7, 28], longBonus: 1.2, sellFee: 0.0025 },
    // Build 227: the valley's outlook: kept season to season by `keep`, nudged by `vol`; the long bond's rate leans toward where lenders
    // think the rate goes next (`expect`), read with `noise`; shares lean with the outlook by `moodTilt` a night
    outlook: { keep: 0.55, vol: 0.6, expect: 0.25, noise: 0.5, moodTilt: 0.0006, rateBite: 0.35 } },
  // Build 111: a loan left unpaid past graceDays stops growing: from then the bank takes `share` of each night's sales
  // until it is paid (Build 238: and the interest runs on, after a late fee and a mark on your credit). Never your things.
  // Seasons (Build 111): four of `length` days, spring first. Mild on purpose: winter slows crops, it never stops a farm.
  // growth multiplies how fast crops grow, thirst how fast they drink, rain the chance of a rainy day.
  // Weather (Build 113): each morning tomorrow gets odds from its season, swung by the dice (`swing`, at most maxOdds);
  // that night the weather rolls with exactly those odds. Damage bruises and slows more than it kills: a healthy crop
  // takes one hit; only a weak one dies. Covered beds (Build 114) are spared. hardiness softens frost; frost-hardy is immune.
  // Bed covers (Build 114): a fleece pegged over a bed. It spares the crop frost, hail and storm wind, lets rain and
  // sprinklers through, and costs `growth` of its speed while it is on: leave it on in fine weather and you pay for it.
  cover: { packSize: 6, price: 6, keep: 0.75, growth: 0.9 },   // Build 344: a cover gives back this share of the growth cold and bad weather take   // Build 390: and, as in Build 114, it never grows faster than `growth` under one: a fleece left on in fine weather costs a tenth
  weatherEvents: { swing: [0.3, 2.2], maxOdds: 0.9,
    chances: [{ storm: 0.08 }, { heat: 0.18 }, { storm: 0.12 }, { frost: 0.3, hail: 0.1 }],   // spring, summer, autumn, winter (rain/snow is seasons.rain)
    frost: { health: 22, growth: 14, seedling: 1.6, nip: 0.6 },   // Build 187: growth 8 → 14, and `nip`: the chance a frost leaves lasting damage (× (1 − hardiness))
    hail: { share: 0.33, health: 30 }, storm: { share: 0.2, health: 18 }, heat: { thirst: 1.6, humidity: [12, 28] },
    slow: { frost: 0.5, storm: 0.6, hail: 0.6, snow: 0.7, blizzard: 0.4 },   // Build 344: how fast crops grow on a day of each (a cover gives most of it back)
    // Build 168: the worst days close the road to the market: a storm can be a gale, snow a blizzard, frost a hard one (sheet ice)
    closed: { storm: 0.35, snow: 0.25, frost: 0.3 } },
  // Build 271: warmth: what a crop's warmth gene (0–1) adds to its growth each season (summer faster, winter slower)
  seasons: { length: 7, names: ['Spring', 'Summer', 'Autumn', 'Winter'], growth: [1.1, 1, 1, 0.6], warmth: [0, 0.3, 0, -0.45], thirst: [1, 1.25, 1, 0.85], rain: [0.32, 0.12, 0.24, 0.16] },
  // Humidity 0–100 is rolled each morning (rain days are near 100). Evaporation × (evapBase − humidity/100 × evapSpan):
  // dry air (20%) dries beds at full speed, a rainy day (95%) at about a third.
  weather: { humidityRain: [85, 98], humidityRange: [20, 70], evapBase: 1.2, evapSpan: 0.9, drainPerTurn: 35 },
  catalogSeedDays: 3,
  // The market: an hour's walk down the track. Shoppers come along the lane between open and close while you stand at
  // your stall, one every arrivalMinutes; each wants a family of food (wantChance) or anything, buys one (or two, twoChance)
  // of what matches, or of anything half the time when nothing matches, at full price plus a tip of up to tipMax, more for a
  // match and for stars. The seed merchant marks packets up, the hardware stall marks packs up; both sell on the spot.
  // The Root Cellar (Build 138): the casino under the market. Table limits a go; the wheel's edge is the house's cut.
  // Build 145: bigger swings: tables to $250; the wheel's golden segment spins a jackpot (× from `jackpot`, chances
  // `jackpotP`, about the same average as before); the race's long shots go to 80×, and forecasts (first and second in
  // order) pay up to 400×.
  // Build 149: Rotten Egg: four at the table; the pot (four stakes, less the fee) is shared by crates sold among all but the rotten egg's
  // Rotten Egg's fee: the house's share of the pot (Build 161: 5%, so the table isn't a losing game for good players)
  casino: { vault: { unlock: 100000, clock: { crates: 5, per: 4, shown: 2, sizes: [100, 250, 500, 1000, 2500], unitDiv: 12.5, purse: 2.5, open: 0.3, step: 0.05, fee: 0.05, mood: 0.05, wobble: 0.08 } },   // Build 211: five crates; Build 209: the auction. A unit of produce value is the crate size ÷ unitDiv; the buy-in purse is the size × purse; a crate opens at `open` × a fair price and bids rise by `step` × the size; the house takes `fee` on top of a winning bid; each regular goes up to a fair price × exp(mood + wobble × a normal draw), fresh each crate   // Build 206: an auction day of three crates; a unit of produce value is the crate size ÷ unitDiv; purses are the crate size × purse; the clock runs from start to floor × a crate's fair price; each regular's stop wanders `wobble` (log) round a fair price, fresh each crate
    egg: { min: 1, max: 250, fee: 0.05, honestPrior: 0.85 }, wheel: { min: 1, max: 250, edge: 0.06, jackpot: [8, 12, 20, 40, 100, 220], jackpotP: [0.44, 0.25, 0.15, 0.09, 0.05, 0.02] }, basket: { min: 1, max: 250, edge: 0.05 },
    // Build 549: Root war (it replaces the seed race): the bookie's cut, the longest price, how many games he plays to price
    // a card, the case in cells, luck on the day (log sd), form (Build 146: keeps `formKeep` of yesterday's, sways by about
    // ±formWeight), and the hours the cellar runs a game through the day, so every crop has recent results on the board
    roots: { min: 1, max: 250, margin: 0.08, maxOdds: 40, sims: 400, w: 20, h: 10, form: 0.18, formKeep: 0.8, formWeight: 0.1, bgHours: [9, 11, 13, 15, 17, 19, 21, 23] } },
  market: { travelMinutes: 60, open: 8, close: 19,   // Build 289: shoppers until 7pm
    arrivalMinutes: [7, 13], pauseMinutes: 4, laneSpeed: 0.45, counterSlots: 6,
    // Build 129: haggling with the merchants. Their mood is rolled each day; an offer this far under the price is taken
    // with a chance that falls the deeper it cuts; a refusal sours them by `sour` and they counter halfway; below
    // `firmBelow` they will not haggle again that day.
    // Build 130: a bargain is rounds of offers. maxCut: how far under the price a merchant will go on the best of days
    // (scaled by mood); patience: rounds they stand (base + mood × extra); insult: an offer under this share of their
    // bottom price costs two rounds; give: how far toward your offer their ask comes each round (base + mood × extra).
    haggle: { mood: [0.35, 0.95], maxCut: 0.35, patience: [2, 3], insult: 0.75, give: [0.25, 0.35], sour: 0.05 },
    // Build 131: your stall's price tags and shoppers who bargain. Each thing on the counter has a worth (a crop: its
    // sale price; seeds: the seed price, more for a rarer bred species, by tier; compost: what the compost sellers ask today
    // for its grade, which moves a little day to day). A shopper's top price is worth × their appetite (wider for rare
    // seeds, tight for compost: they can buy it elsewhere). Priced at its worth or under, they buy and tip as before; up
    // to their top, they buy, no tip; up to reach × their top, they stop and bargain; beyond that it is too dear.
    sell: { seedPremium: { common: 1, uncommon: 1.25, rare: 1.6, epic: 2.2, legendary: 3 }, compostRate: [3, 6, 10], compostSwing: 0.15,
      // Build 133: the rarer the thing, the keener the buyer: appetite by tier (crops, dried goods, bred seeds); plain shop
      // seeds and compost have a narrow one (you can buy them elsewhere)
      appetite: { common: [1, 1.25], uncommon: [1, 1.4], rare: [1.05, 1.7], epic: [1.1, 2.2], legendary: [1.2, 3], shopSeed: [1, 1.2], fert: [0.9, 1.12], used: [0.95, 1.2] }, usedWorth: 0.65, matchAppetite: 0.15, starAppetite: 0.05,
      // reputation 0–100: each sale raises it (more for rarer things), a fair deal a little more; a shopper walking off
      // at a too-dear price lowers it, an insulted one more. The crowd: shoppers come `rep` × faster at full reputation, and
      // a varied, rare counter draws more (per extra kind, per tier of the best thing), all capped at crowdMax. Big orders
      // get likelier with reputation too.
      // Build 135: selling under worth gets about: extra reputation per sale = value × the share off
      // the other stalls (Build 135) sell real goods: their ask is worth × a markup rolled per stall per day; stock is
      // limited per day; second-hand goods go at `used` of the new price
      vendor: { markup: [1.0, 1.25], used: 0.8 },   // Build 159: a little lower, so a good bargain leaves room to sell on
      // Build 136: the pitch: a small fee the first time you open the stall each day, a little more the better known it is;
      // the ledger keeps this many past market days
      pitchFee: { base: 1, perRep: 0.04 }, ledgerDays: 28,
      rep: { value: 2, sale: 0.08, tier: 0.04, deal: 0.15, dear: 0.3, insult: 0.8, crowd: 0.8, kinds: 0.08, kindsMax: 0.4, best: 0.1, crowdMax: 2.2, bulkRep: 0.25 },
      reach: 1.45, opening: [0.7, 0.88], patience: [2, 4], insult: 1.3, waitMinutes: 90, seedPacket: 3, gardenerChance: 0.25,
      // Build 132: how many a shopper wants: usually 1–3, now and then a big order of 4–8 (seeds: two packets, compost:
      // two bags); a big order expects a little off each: their top price drops `bulk` per extra one, up to `bulkMax`
      // Build 134: a big order's top end grows with reputation: 8 for a new stall, up to 8 × (1 + bigRep) for a famous one
      few: [1, 3], bulkChance: 0.25, many: [4, 8], bigRep: 3, bulk: 0.03, bulkMax: 0.2 },
    wantChance: 0.6, buyAnyChance: 0.5, twoChance: 0.35, tipMax: 0.1, matchTip: 0.05, starTip: 0.03, seedMarkup: 1.5, hardwareMarkup: 1.25, storeSlots: 16 },   // storeSlots: the chest in the back of your tent          // seed packets rotate every this many days
  // The cart's buyer has a daily order per kind of crop: the first `full` of a species in one pickup fetch the full price,
  // the next `full` the first step, and so on; the cart sells the surplus on cheaper. A crate of one crop pays less
  // per crop than a crate of three, so variety (and every new species bred) is worth money.
  demand: { full: 8, steps: [0.6] },   // Build 385: the town pays 60% past the first 8 of a crop, never less (was 60% then 40%)
  // The truck (Build 72): once the crate is fully extended the catalogue sells a truck that replaces the cart and empties every
  // delivery crate on the farm along with the one by the porch; delivery crates are set where the belts end.
  // The truck (Build 76) stands in the bay by day with crate slots on its bed; that is the night's capacity. The haulier's
  // crates are free: each morning the truck leaves as many empties on the gravel as it has slots. Belts and hoppers fill them;
  // a full crate is lifted and carried to the truck by hand (the forklift comes later). Bigger trucks replace the small one.
  // Build 97: the small truck is 800 for 96 a night (the maxed porch crate cost 285 for 48, but the truck is a vehicle);
  // each tier after costs a little under its load ratio: medium 1500 for 192 (x1.9), large 2200 for 288 (x1.47). From the medium up the bed is too high to load by hand: the forklift does it.
  // Build 95: a crate holds 24, so the small truck (4 crates, 96) carries twice the fully extended porch crate (48).
  // Build 236→237: what opens what. Bought: your stall at the market. Earned: the
  // Root Cellar and the Exchange open once the farm has sold this much in its life (the Vault is in casino.vault.unlock)
  oldBoard: 1500,   // Build 759: what the contract board cost, given back to farms that had it
  unlocks: { stall: 250, cellar: 5000, exchange: 25000 },
  // Build 242: the kitchen (K1: jam). It shows in the catalogue once the farm has sold `gate`; opening it brings the
  // Kitchen supplies sign, a dispatch crate and some floor. Heats: how fast the pot cooks (doneness a game minute) and
  // the power it draws. It sets between `window`, best at `best`; 100 is burnt.
  kitchen: { gate: 30000, oldGate: 10000,
    // Build 436: cheese: the vat holds `holds` bottles (at least `minMilk`), a pinch of salt, up to `adds` crops; warmed over `warmMins`, stopped in `green` (of 1; past
    // `overheat` it stops itself, rubbery); it sets in `setMins`; `cuts` cuts make the hardest. A wheel is worth its milk × `mult` (and what was stirred in × `addValue`)
    // × its grade's; on a cave shelf it grows to `softMult`..`hardMult` that at its best, `soft`..`hard` days by firmness, then `fall` a day less (never under `floor`)
    cheese: { price: 2500, power: 1, holds: 8, minMilk: 4, adds: 3, warmMins: 40, overheat: 1.3, green: [0.62, 0.78], setMins: 30, cuts: 12, mult: 1.3, addValue: 1.2, grade: [0.6, 0.8, 0.9, 1, 1.15, 1.3], wateryCut: 0.5, wateryWord: 0.5,   // Build 558: the wettest crop stirred in takes up to `wateryCut` off the wheel; past `wateryWord` of wateriness it is called Watery
      age: { soft: 3, hard: 16, softMult: 1.6, hardMult: 3.6, fall: 0.03, floor: 0.7 }, blue: { perDay: 0.004, max: 0.05, mult: 2, minFirm: 0.3 } },
    // Build 450: ice cream (ICECREAM.md): opens at `gate` sold. The machine makes up to `holds` tubs a batch, each a bottle of milk, a sugar and `fruitG` grams of fruit;
    // churned over `churnMins`, stopped in `green` (past `over` it stops itself, grainy). A tub is worth its milk, sugar and fruit × `mult` × its grade's × the fruit's sweetness (0.5 + sugar)
    // Build 460: priced as what went into it (milk, sugar, fruit at their worth) plus `margin` a tub × the grade's × the fruit's sweetness (0.5 + sugar, at most `flavourMax`) × (1 + the milk's
    // richness: its worth over `plainMilk`, per `richSpan`, at most `richMax`). `mult` is gone
    icecream: { gate: 75000, price: 4000, power: 2, holds: 8, fruitG: 150, churnMins: 30, green: [0.55, 0.72], over: 1.3, margin: 24, dearShare: 0.6, flavourMax: 1.4, plainMilk: 6.55, richSpan: 20, richMax: 0.5, grade: [0.4, 0.6, 0.8, 1, 1.25, 1.6],
      // Build 451: the ice cream truck at the market: its freezer holds `tubs`, its generator burns `fuelPerDay` cans while it has tubs (tank `tank`). Customers a day from
      // `customers` (at no hype) to (at full), × the season's and × `rain` on a wet day; each buys 1 scoop, or 2 one time in `two`; `scoops` a tub. A server (`wage` a day) sells
      // while you are away; serving yourself adds `tip`. Hype: + `served` a customer, + `flavours` each kind on sale (up to `flavourMax`), + `fine` if they were Fine or better,
      // + `you` for a day you served; − `walked` each turned away with nothing left, − `drift` a night
      truck: { price: 12000, tubs: 10, tank: 7, fuelPerDay: 1, customers: [20, 60], season: [1, 1.3, 1, 0.5], rain: 0.7, hot: 1.3, two: 4, scoops: 8, wage: 100, tip: 0.2, reach: 1.8,
        hype: { served: 0.06, staff: 0.5, flavours: 1, flavourMax: 4, fine: 2, you: 3, walked: 0.4, drift: 2 } },   // Build 455: servers $100 a day, and a customer they serve counts `staff` toward hype
      // Build 452: the store: `price`, once the truck has sold `unlockTubs`, built in `days`. Customers a day `customers` by hype (the truck's season and weather); a server serves
      // up to `perServer` a day, you behind the counter `perYou` (and they tip); the rest give up the queue. `wage` a server a day; the power for what stands inside, `powerRate` a kW a night
      line: { max: 4, patience: 45, tip: 0.4, odd: 0.08, twoSeated: 2, sitMins: 30 },
      // Build 458: upgrades, each bought once: the truck's bigger freezer, a parasol and stools at the truck, tables and chairs in the store (with seats one customer in
      // `line.twoSeated` takes a second scoop, and some sit to eat), the painted sign (hype from customers and kinds × `gain`, and it drifts `drift` a night)
      ups: { freezer: { price: 5000, tubs: 20 }, truckSeats: { price: 3000 }, storeSeats: { price: 6000 }, sign: { price: 4000, gain: 1.5, drift: 1 } },   // Build 456: serving by hand: the most waiting in your line, game minutes each waits, the most tip (a quick, right order), the share asking for a flavour you lack, 1 in so many seated customers taking two scoops, how long they sit
      store: { price: 50000, unlockTubs: 300, days: 1, customers: [60, 240], perServer: 120, perYou: 150, maxServers: 3, wage: 100, powerRate: 1.5,
        // Build 453: the maker: a day's wage, the hours they work, where in the green they stop (0 its start, 1 its end; the middle is the best)
        makerWage: 50, makerHours: [7, 20], makerAim: 0.25 } }, pay: { knee: 15, ease: 0.6, floor: 0.25, inDough: 1 / 3 },   // Build 250: a grade multiplies the first `knee` dollars of each crop in full and eases off above (power `ease`), but never below `floor` of it (Build 251); a crop in the dough gains `inDough` of that
    price: 3000, startFloor: 12, floor: { pack: 12, price: 60 }, stove: { price: 900 }, pot: 24, jars: { pack: 12, price: 6 }, jamDepth: [0.95, 2.5],   // Build 268: one fruit alone is this much plainer; full at so many fruits' worth
    dispatch: { price: 250, holds: 96 },   // Build 275: dispatch crates are gone (they became delivery crates); the van has crate slots, like the truck
    van: { tiers: [{ name: 'Small van', slots: 4 }, { name: 'Medium van', slots: 8, price: 3000 }, { name: 'Large van', slots: 12, price: 7000 }] },
    heats: [{ name: 'Off', rate: 0, power: 0 }, { name: 'Low', rate: 0.8, power: 1 }, { name: 'Medium', rate: 1.6, power: 2 }, { name: 'High', rate: 3.2, power: 4 }], window: [70, 86], best: 78,
    // Build 245: sugar (a spoon per unit; `sweet` is how far one per crop lifts the sweetness; `worth` what one adds to a dish), the set (a jam is set between setBand), the sugar works
    sugar: { sweet: 0.8, worth: 1, grams: 15, heat: 2, star: 0.01 }, setBand: [0.4, 0.8], sugarworks: { price: 1200, holds: 24, perHour: 6, perSugar: 4, out: 99, power: 2 },
    // Build 248: the bakery. The mill; the crock (yeast: fruit, presses, cups of water, how long it ferments; then `start` spoons that grow by `grow` an hour on sugar, `perSugar` each, up to `cap`, `keep` always left in); the bowl; the oven
    egg: { soup: [0.06, 0.25], silky: 0.1, inDough: 0.04, brioche: 0.03, pastry: 0.03, wash: 0.04, cup: 0.5 },   // Build 394: eggs in the kitchen: what an egg in a dough lifts its score by (with butter as well, a brioche crumb, more), in pastry; an egg wash before the oven; an egg is half a cup of liquid in a dough
    churn: { price: 900, holds: 12, per: 3, mins: 60, out: 24, power: 1, mult: 1.3, flaky: 0.06, rich: 0.05 }, bpaper: { pack: 12, price: 6 },   // Build 363: the butter churn: `per` bottles a block every `mins`, the block worth `mult` × that milk; butter in pastry lifts a pie by `flaky`, in a loaf by `rich`; butter paper
    mill: { price: 1000, holds: 24, perHour: 12, out: 99, power: 2 }, crock: { price: 350, fruit: 6, presses: 5, water: 3, fermentMins: 2400, start: 4, cap: 40, perSugar: 4, grow: 0.15, keep: 2, worth: 0.5 },
    bowl: { price: 300, flour: 12, extra: 12, light: 1 / 3, heavy: 0.45, perBag: 3, knead: 1 }, oven: { price: 1400, window: [62, 82], heats: [{ name: 'Off', rate: 0, power: 0 }, { name: 'Low', rate: 0.9, power: 2 }, { name: 'Medium', rate: 1.5, power: 3 }, { name: 'High', rate: 3, power: 5 }] },
    // Build 251: the cutting board. bodies: how many pieces of bread a bag holds and how many slice-widths long each is; food: hunger a width fills; by grade, how much more it fills and the energy per point; slice: the thickest that still counts as a slice of a loaf
    cutboard: { price: 120, bodies: { loaf: [1, 16], rolls: [3, 4], flat: [2, 8], cheese: [1, 8] }, slice: 4, food: { loaf: 18, rolls: 18, flat: 13, cheese: 28 }, aged: 0.5,   /* Build 820: cheese: eight wedges a wheel; aged: how much more one at its best fills than a fresh one */
      fills: [0.75, 0.9, 1, 1.15, 1.3, 1.5], energy: [0.5, 0.65, 0.8, 0.95, 1.1, 1.3] },
    // Build 252: shelf life, in days: full price up to `fresh`, then falling to nothing at `spoil`; fridge: how fast it ages in one. What isn't listed keeps. The cold stores; the fridge's `rise` is how fast dough rises in it, coldMins a full overnight and coldLift what that adds; thaw in minutes. The van's own demand
    keep: { cake: { fresh: 2, spoil: 3, fridge: 0.5 }, layer: { fresh: 1, spoil: 2, fridge: 0.5 }, icing: { fresh: 3, spoil: 6, fridge: 0.3 }, loaf: { fresh: 1, spoil: 5, fridge: 0.5 }, rolls: { fresh: 1, spoil: 5, fridge: 0.5 }, flat: { fresh: 1, spoil: 4, fridge: 0.5 }, slice: { fresh: 0.5, spoil: 3, fridge: 0.5 }, chopped: { fresh: 0.5, spoil: 2, fridge: 0.33 }, meat: { fresh: 0.5, spoil: 2, fridge: 0.2 }, milk: { fresh: 1, spoil: 3, fridge: 0.25 }, icecream: { fresh: 0.15, spoil: 0.5, fridge: 0.85 }, butter: { fresh: 2, spoil: 5, fridge: 0.1 }, soup: { fresh: 1, spoil: 3, fridge: 0.25 }, pie: { fresh: 1, spoil: 4, fridge: 0.5 } },
    // Build 476: the grocer's fall-off cuts only the margin: past `full` of a dish he pays what went into it plus `steps` of the margin, never less than the ingredients (at 60%, then 40%, a jar sold below what was in it); `rawShare`: what counts as the ingredients of a dish from before, which carries no raw worth
    fridge: { price: 900, slots: 10, power: 2, rise: 0.2, coldMins: 480, coldLift: 0.06 }, freezer: { price: 1600, slots: 10, power: 3, thaw: 180 }, demand: { full: 12, steps: [0.6, 0.4], rawShare: 0.4 }, vanHour: 20,
    // Build 254: the kitchen's machines. The kettle draws a point more than a stove at the same heat
    // Build 255: the bread line. Mixer: minutes a batch; the proofer's trays; the belt oven's trays and what it draws over the oven's heat; the vat keeps `keep` spoons and gives the rest
    // Build 256: chopping. A board's worth of crops, two cuts each; chopped crops cook down `quick` faster, add `mult` to a jam's multiplier, and stirred into a dough gain `inDough` of the gain in place of pay.inDough
    // Build 262: two cuts chop a crop in chunks, four dice it, six chop it fine (`sizes`: the cuts for each)
    chop: { batch: 12, cuts: 2, sizes: [2, 4, 6], quick: 0.4, mult: 0.2, inDough: 0.5 }, chopper: { price: 1400, power: 2, perHour: 90, holds: 24, out: 24 },
    mixer: { price: 6000, power: 3, minutes: 20, flour: 12, out: 4, box: 24 }, proofer: { price: 4000, power: 1, holds: 8 }, tunnel: { price: 8000, holds: 3, extra: 1, out: 24, eggs: 12 }, vat: { price: 4000, power: 1, cap: 60, keep: 12, sugarBox: 24, perSugar: 4, grow: 0.15, cups: 0.25 },
    kettle: { price: 2600, sugarBox: 48, out: 24, extra: 1 }, stockpot: { price: 3500, power: 1, extra: 1, box: 24, out: 24 },   // Build 263: the soup kettle draws a point over the stove's heat
    piefill: { price: 5000, power: 2, holds: 8, out: 4, box: 24, mins: 10 },   // Build 296: the pie filler: pastry trays it holds, pies waiting to go out, sugar it keeps, minutes to fill and close a tray
    packer: { price: 1800, power: 2, perHour: 60, holds: 24, box: 24, out: 24 },
    // Build 258: the ladder. need: sold at Good or better, by type; fee: paid once to open it; items: what it lets you order. copyGrowth: each machine you have makes the next dearer
    // Build 262: soup. Water in the pot makes it soup. soften: how far a chunk softens a minute for each point of the heat's rate, times its size's `speed` (whole, chunks, diced, fine); raw under `raw`, mush past `mush` (whole and fine never do);
    // boil: cups a minute each heat boils off; under `dry` cups a crop it catches; rich: the band of crops given up for each cup (Build 264: narrower, and the water boils off faster, so too much is boiled down); past `deepRich`, slow and long (`deepMins`) it is a broth and earns `deep`; tender chunks earn `hearty`; a stale slice tops `crouton.tubs` tubs; a pour of the can is `pour` cups. Build 265: Excellent from `excellent`; depth: how flat one crop is, full at `depth[1]` crops' worth; good pairs count `pairs` of themselves; fruit and flowers spoil past a share, by so much; soak: what soaks it up, from nothing to full to stodgy
    milk: { curdle: 0.2, creamy: [0.08, 0.4] },   // Build 362: a soup this sharp or more curdles the milk; this share of milk makes it creamy
    meat: { soften: { breast: 1, leg: 0.75, bones: 0.5, mince: 1.2, beefbones: 0.5 }, dry: 1.9, stock: 2, marrowCream: 0.6, pink: 0.5, share: [0.08, 0.5] },   // Build 607: mince and marrow bones too; marrow's share of the pot times `marrowCream` counts as milk for creaminess. Build 355: chicken in the kitchen: how fast each cut cooks through in soup (as chunks), past `dry` a breast goes stringy, bones give `stock` times the richness, still pink takes `pink` off the balance; a soup with `share` of chicken is a chicken soup
    soup: { perTub: 2, water: 36, pour: 3, mults: [0.8, 1.5, 3.5, 5, 7], excellent: 0.95, lumpy: 0.3, depth: [0.82, 4], pairs: 0.3, fruit: [0.08, 1.6], flower: [0.05, 2.5], soak: [0.12, 0.3, 0.55], soften: 1 / 64, speed: [0.35, 1, 1.6, 2.6], raw: 0.6, mush: [0, 2.2, 1.8, 0], boil: [0, 0.02, 0.06, 0.15], dry: 0.3, rich: [0.9, 1.7], deepRich: 1.4, deepMins: 180, deep: 0.08, hearty: 0.06, crouton: { tubs: 2, mult: 0.5 } }, tubs: { pack: 12, price: 5 }, blender: { price: 150 },
    book: { keep: 12, log: 30, recent: 8 }, excellent: { score: 0.95, stars: 0.25 }, jamMults: [0.8, 1.5, 2, 3, 4], machineRest: 0.75,   // Build 261: recipes you can keep for the machines, and how many others the book remembers
    // Build 612 (Cillian): mastery. What you have sold of a dish (the ladder's count: Good or better; ice cream, the tubs
    // its truck and store sold) earns a standing multiplier on every one made from then on: tiny at the first tier, more further up; never lost
    mastery: { tiers: [500, 2000, 5000, 10000], mults: [1.05, 1.1, 1.2, 1.3] },
    copyGrowth: 1.5, ladder: [
      { id: 'jam', name: 'Jam', items: [] },
      { id: 'jamline', name: 'Jam machines', need: { jam: 100 }, items: ['kettle', 'packer', 'chopper'] },
      { id: 'bakery', name: 'the bakery', title: 'Bread', need: { jam: 500 }, fee: 10000, items: ['mill', 'crock', 'bowl', 'oven', 'salt', 'breadbags', 'fridge', 'freezer'] },
      { id: 'breadline', name: 'Bread machines', need: { bread: 100 }, items: ['mixer', 'proofer', 'tunnel', 'vat'] }, { id: 'brewery', name: 'the brewery', title: 'Ale', need: { bread: 300 }, fee: 20000, items: ['mashtun', 'copper', 'hopseeds', 'cask'] },
      { id: 'soup', name: 'soup', title: 'Soup', need: { bread: 500 }, fee: 40000, items: ['tubs', 'blender'] },
      { id: 'soupline', name: 'Soup machines', need: { soup: 100 }, items: ['stockpot'] },
      { id: 'cake', name: 'cakes', title: 'Cake', need: { bread: 100 }, people: 500, stall: true, fee: 75000, items: ['caketable', 'cakeboxes', 'caketins'] },
      { id: 'pie', name: 'pies', title: 'Pie', need: { soup: 500 }, fee: 100000, items: ['pieboxes'] },
      { id: 'pieline', name: 'Pie machines', need: { pie: 100 }, items: ['piefill'] }],
    // Build 301: the ladder raised (needs 48 to 100, 300 to 500; fees $6,000/$25,000/$60,000 to $10,000/$40,000/$100,000); Excellent needs a score of excellent.score and on average excellent.stars stars; jam's multiplier by grade; machineRest: how much of a cold rest a machine gives against a fridge   // Build 294
    // Build 295: grain: raw grain's penalty a share; garlic: past this share it is too much; sugarMax spoons at most; soften: how much of sugar's sweetness takes off the sharpness; past wateryShare of crops `watery` or wetter it floods; floral past this is soapy; Build 296: past sharpShare of crops this sharp, a harvest pie clashes
    // Build 299: lidBake: how fast each lid bakes, against an uncovered loaf's pace (the lid never changes the grade)
    // Build 298: garlic past a fifth (garlicSlope how hard); a third of a very watery crop (melon, cucumber, lettuce: `watery` and up) floods it; vegetables (vegGreen or vegEarthy and up) clash in a fruit pie
    // Build 294: pie. fill: crops' worth of filling a pie (a jar of jam is jarUnits); wet bands: under bands[0] wants a closed lid, under bands[1] vented, above a lattice; past soggy it soaks the pastry (soak: how fast); chopped is cutDrier drier; depth: one kind of filling is depth[0] as good, full at depth[1] kinds; heat: the oven it likes; a jar's gain share in it is jamShare
    pie: { fill: 3, jarUnits: 2, jamWet: 0.3, cutDrier: 0.05, bands: [0.5, 0.66], soggy: 0.8, soak: 3, depth: [0.88, 3], heat: 2, excellent: 0.95, mults: [0.8, 2, 4, 5.5, 7.5], jamShare: 0.3, grain: 2, garlic: 0.2, garlicSlope: 1.2, sugarMax: 12, soften: 0.6, watery: 0.88, wateryShare: 0.25, floral: 0.2, sharp: 0.4, dessert: 0.75, sharpShare: 0.2, vegGreen: 0.12, vegEarthy: 0.25, lidBake: { closed: 0.85, vented: 0.95, lattice: 1, open: 1.15 }, restLift: 0.06 }, pieboxes: { pack: 12, price: 6 },
    // Build 834: cakes, part one. perLayer: flour a tin; wants: how much of each to one flour (batter) or one block of butter (icing); perButter: what a block ices; strokes: how long it takes to mix; dyes: what a crop colours icing
    cake: { perLayer: 4, extra: 36, sugarMax: 24, strokes: 4, heat: 2, table: { price: 5000 }, order: { people: 500, base: 2200, pow: 0.7, size: [0, 0.5, 1, 2.5], colour: 0.15, topping: 0.15, name: 0.1, tip: 0.15, late: [0, 0.03, 0.06], from: 12, mix: [0.5, 0.38, 0.12], fancy: 0.4, named: 0.45, first: [10, 90], most: 4, lose: 5 }, box: { pack: 6, price: 30 }, tops: { strawberry: 'Strawberries', blueberry: 'Blueberries', lavender: 'Lavender' }, mults: [0.8, 2, 4, 5.5, 7.5], tins: { price: 300, holds: 3 }, batter: { flour: 12, wants: { egg: [0.4, 0.65], butter: [0.2, 0.4], sugar: [0.8, 1.25], milk: [0, 0.3] } }, icing: { perButter: 2, wants: { sugar: [2.5, 4.5], milk: [0.2, 1] } },
      dyes: { beetroot: 'pink', saffron: 'yellow', carrot: 'orange', spinach: 'green', blueberry: 'lilac' },
      colours: { cream: { name: 'Cream', c: [40, 0.62, 0.9] }, pink: { name: 'Pink', c: [342, 0.62, 0.79] }, yellow: { name: 'Yellow', c: [45, 0.82, 0.72] }, orange: { name: 'Orange', c: [24, 0.8, 0.7] }, green: { name: 'Green', c: [92, 0.36, 0.68] }, lilac: { name: 'Lilac', c: [268, 0.42, 0.8] }, purple: { name: 'Purple', c: [262, 0.36, 0.42] } } },
    breadbags: { pack: 12, price: 4 }, salt: { pack: 12, price: 3, worth: 0.25 } },
  truck: { midday: { price: 4500, hour: 12, away: 60 }, second: [6000, 9000, 13000], third: [14000, 21000, 30000], fourth: [30000, 45000, 64000],   // Build 219: the second truck's tiers, in its own lane (Build 276: and a third and fourth, each in a lane of its own)   // Build 218: the midday run: the truck also goes at noon with what is loaded, back an hour later
    crateHolds: 24, emptiesOut: 4,   // Build 274: crateHolds is the first size's; every delivery crate on the farm is the size you have bought
    crates: [{ name: 'Crate', many: 'crates', holds: 24, forks: 3 }, { name: 'Big crate', many: 'big crates', holds: 48, price: 6000, forks: 3, carry: 0.75 }, { name: 'Bulk bin', many: 'bulk bins', holds: 96, price: 15000, forks: 3, stack: 3 }], tiers: [{ name: 'Small truck', slots: 4, price: 800 }, { name: 'Medium truck', slots: 8, price: 1500 }, { name: 'Large truck', slots: 12, price: 2200 }] },
  // What drying does to a price: a dried crop is worth its fresh price × (base + sugar × the sugar gene), so a bland crop loses
  // by drying and a sweet one doubles; stars count for half as much once it is dried (the product is the thing, not the fruit).
  // Dried goods are their own line at the cart's buyer (their own `demand.full`) and the market's shoppers ask for them by name.
  dried: { base: 0.7, sugar: 1.6, starValue: 0.5, wantChance: 0.3 },
  wild: { numericJitter: 0.12, growJitter: 0.25 },   // bird seeds vary this much from their base species

  crop: {
    dryHealthLossPerHour: 4, // base health lost per dry hour (scaled by thirst and hardiness)
    wetHealthGainPerHour: 2,
    soggyHealthLossPerHour: 3,
    starMax: 4,              // Build 347: a crop's most stars. Compost gives up to three; a tended plant, and fruit picked at its peak, can go on to four
    ripenShare: 0.6,         // Build 346: a crop that ripens on the plant takes this share of its ripe window to reach its peak (a star more if picked then); the rest it holds there
    sleepGrace: 4,           // Build 797: what goes past ripe while you sleep waits this many hours after you wake: the pickers sleep too (Cillian)
    rotHours: 48,            // after the ripe window, value falls to 0 over this long (two days: it browns visibly first), then the crop dies
    regrowResetTo: 55,       // growth % a regrowing crop drops back to after harvest
    neighbourBonus: 0.05,    // +growth speed per different neighbouring species (max 4)
    nightGrowth: 0.5,        // growth speed from 8pm to 6am, awake or asleep: plants slow down in the dark
  },

  energy: { max: 100, hoe: 2, water: 1, plant: 0.5, harvest: 1, clear: 1, place: 1 },
  needs: { hungerHours: 36, thirstHours: 24, starvingEnergyPerHour: 3,     // hours for a full bar to empty; energy lost per hour at 0
    weakBelow: 25, weakSpeed: 0.7,                                          // under this hunger or thirst you walk slower
    thirstySlow: 1.3, dryEnergyPerHour: 10,                                 // Build 371: thirsty (under weakBelow) every action takes longer; dried out (empty) energy drains this fast
    tiredBelow: 20, tiredSpeed: 0.6, tiredActionSlow: 1.5,                 // under this energy you drag your feet and every action takes longer
    sleepDrain: 0.5,                                                        // hunger and thirst drain at this rate while asleep
    wakeFloor: 0.4,                                                         // waking energy = max × (floor + (1 − floor) × lower of hunger/thirst)
    eatEnergyPerHunger: 0.6, drinkEnergy: 5,                                // food gives energy right away (fraction of the hunger it restores); a drink gives a little
    eatBase: 15, eatPerSize: 35 },                                          // hunger restored by one produce: base + size × perSize
  // Build 270: what food does to you. A tub of soup or a jar of jam fills `dish` (soup tops up thirst too), more the better it is
  // made (`fill` by grade); a good one gives an effect as strong as `power` by grade, lasting its `mins` (half at the weakest).
  // warm: soup, hunger and thirst go down slower; steady: bread, hunger slower; sugar: jam, faster walking, then a dip (slower,
  // and some energy); fed: Excellent or better, work costs less energy. The bad: hot (heat over `at`: thirst faster, and a gulp
  // of it at once), salty (salt past the usual), queasy (Poor, or going off below `fresh`: slower, and some energy).
  food: { dish: { soup: 50, jam: 30, pie: 60, icecream: 25 }, soupThirst: 20, fill: [0.7, 1, 1.15, 1.3, 1.45, 1.6], energy: 0.1, power: [0, 0.4, 0.6, 0.8, 1, 1],
    warm: { mins: 240, hunger: 0.4, thirst: 0.4 }, steady: { mins: 300, hunger: 0.35 }, sugar: { mins: 60, walk: 0.4, act: 0.25 }, dip: { mins: 30, walk: 0.15, energy: 8 },   // Build 431: a sugar rush up to +40% walking, jobs 25% quicker
    fed: { mins: 360, work: 0.5, grade: 4, bonus: 20 }, hot: { at: 0.12, full: 0.5, mins: 90, thirst: 1.5, gulp: 25, act: 0.15 },   // Build 431: well fed six hours, half the energy, the bar 20 bigger; a chilli fires you up
    coma: { walk: 0.5 }, quirks: { big: 30, comaWithin: 120, coma: 40, hiccupWithin: 45, gulpWithin: 15, gulpChance: 0.5, hiccup: 60, hicStop: 0.55, hicKick: 0.4, hicRun: [3, 5], hicGap: 0.45, hicPause: [1.5, 3],   /* Build 750: oftener, longer, harder (Cillian: they did nothing) */ garlic: 120, tears: 20, freeze: 5, pucker: { at: 0.75, mins: 6 } }, salty: { mins: 90, thirst: 1, gulp: 10 },
    queasy: { fresh: 0.5, mins: 120, walk: 0.2, energy: 5 },
    // Build 345: a crop eaten raw. sour: from this tart up the mouth waters (sip: thirst back at full strength; thirst goes down slower by `thirst`), `very` says so louder; sweet: a small sugar rush; juicy: from this much water it quenches
    raw: { sour: { at: 0.45, full: 0.85, very: 0.75, mins: 60, thirst: 0.35, sip: 8 }, sweet: { at: 0.78, top: 0.95, power: 1, mins: 60 }, juicy: { at: 0.85, sip: 15 } } },
  // crateSpeed (Build 96): a delivery crate slows you from the first number (empty) to the second (full)
  coop: { maxPlayers: 6, server: 'https://farm-coop.cillianip.workers.dev', poll: 2000, codeMs: 600000 },   // Build 281: you and three friends on one farm (745, Cillian: six)   // Build 659: `server`: the code server's address (worker/), empty until it is deployed; the host asks it for the reply every `poll` ms while a code keeps (`codeMs`, the Worker's ten minutes)
  player: { speed: 5.5, reach: 1.7, carrySpeed: 0.55, crateSpeed: [0.5, 0.3], pickUpSeconds: 0.5,     // tiles per second, tiles; carrying slows you; hold LMB this long to lift
    heavyAt: 40, heavySpeed: 0.75 },                                           // this many crops in your pockets and you walk slower
  inventory: { slots: 5, hotbar: 5, stack: 99, cropStack: [24], fertStack: 10 },   // pockets hold few crops (Build 85): a basket raises the stack; seeds are light and stack to 99; chests and counters stack to 99
  basket: { prices: [60], slots: [0, 3] },    // Build 742 (Cillian: too good, five feels better): no longer sold; `prices` is what a bought one is paid back. Build 605 (Cillian): one basket, 5 pockets to 8. Build 212: more pocket slots (kinds of thing at once), not bigger stacks
  barrow: { price: 120, slots: 6, stack: 48, speed: 0.75 }, hcart: { price: 4000, slots: 12, stack: 48, speed: 0.75 },   /* Build 805: the horse cart, its speed a share of the horse's alone */
  // Build 644: Christmas things, a look and a laugh: the presents stand on your grass; snowballs come twenty to a pack and fly `range` tiles
  // Build 650: brewing (the plan of 21 Dec). The tun takes `holds` malt and `water` pours from the can and mashes `per` or more into wort
  // over `mins` with power; the copper boils the wort with up to `hops` hops: under `pale` minutes pale, under `amber` amber, past it
  // stout; `minBoil` before it can be stopped. Strength by malt units: `session` and up is ale, `strong` and up strong ale, under
  // small beer. A bottle is `perBottle` malt at `mult` × the malt's price, × the strength's, + `hopBonus` a hop, × `flat` with none
  brew: { tun: { price: 2200, power: 1, holds: 24, water: 2, per: 8, mins: 90 }, copper: { price: 2600, power: 2, hops: 6, pale: 40, amber: 90, minBoil: 20, perBottle: 2, mult: 2.4, session: 12, strong: 20, strengthMult: { small: 0.8, session: 1, strong: 1.3 }, hopBonus: 0.08, flat: 0.6, colours: { pale: [45, 0.8, 0.6], amber: [30, 0.85, 0.45], stout: [20, 0.6, 0.18] } }, hops: { seeds: 6, price: 60, ref: 1.62 },
    // Build 661: the brewing trait. A crop that carries it goes in the copper as hops do; each counts as its worth over a wild hop's (`hops.ref`) toward the hop
    // bonus, so a golden or a starred hop pays more (662, Cillian: no cap, so a drink of dear crops keeps up with the crops sold as they are and with cheese, which follows its milk). The crop's family names the drink (`kinds`); heat past `fireHeat` makes a fire ale; spice a golden ale
    kinds: { vine: 'ale', grain: 'ale', tree: 'cider', bush: 'cider', gourd: 'cider', root: 'root beer', flower: 'flower ale' }, fireHeat: 0.25,
    // Build 696 (Cillian: the crop you brew from decides the drink; no mixing). Two routes. Brewed: a dried crop of a `brewed` family is mashed with water and boiled with hops,
    // its family the kind. Pressed: fresh fruit of a `pressed` family goes in the tun dry, is pressed into juice and casked straight off with yeast; no copper, no hops, never bottled young.
    // A bottle of juice is `press.per` fruit at `press.mult` of the fresh fruit's price; wine's colour is the fruit's hue (red, rose, white), cider's golden or pink
    brewed: { grain: 'ale', root: 'root beer', flower: 'mead' }, pressed: { vine: 'wine', tree: 'cider', bush: 'cider', gourd: 'cider' },
    press: { per: 2, mult: 2, fruit: 0.15,   /* Build 698: how much fruit (tart + tropical + citrus in the kitchen's taste) a crop needs to ferment */ colours: { red: [350, 0.6, 0.3], rose: [350, 0.5, 0.62], white: [55, 0.55, 0.72], golden: [42, 0.75, 0.58], pink: [355, 0.5, 0.68], dark: [300, 0.45, 0.32] },
      styles: [['grassy', 'green', 0.35], ['tropical', 'tropical', 0.3], ['crisp', 'citrus', 0.3], ['floral', 'floral', 0.25]],   /* Build 700: a wine's style, the first of the fruit's tastes strong enough, else plain */
      skinStep: { red: 0, white: 1, rose: 3 }, tasteStep: { plain: 0, tropical: 0, grassy: 1, crisp: 1, floral: 1 },   /* Build 709 (Cillian: rarity must follow a rule): a wine's rank is its skin's step and its taste's, added: red is wild, white one cross, rosé the rare in-between skin; plain and tropical are wild tastes, the rest take a cross */
      rankMult: [1, 1.2, 1.5, 1.8, 2.2],
      cider: { spiced: ['spiced', 'heat', 0.3], wild: ['plain pink', 'spiced pink', 'floral pink', 'tropical pink', 'grassy pink', 'plain golden', 'tropical golden', 'crisp golden', 'floral golden', 'plain dark'] } },   /* Build 714 (Cillian: no step for what is no harder to get): the ciders a wild fruit makes (apple, chilli, peach, mango, rhubarb, melon, pineapple, lemon, pear, blueberry) are everyday; the other eight take a cross, uncommon */
    // Build 712 (Cillian: hops must matter, with a rarity of their own; spicy +1 like the rest): a brewed drink's body is its malt's strongest taste (the first strong
    // enough, else the kind's plain word), its aroma the hop's own taste (else herbal, the wild hop's). Rarity is the two steps added: a body a wild malt of its kind has +0, one a cross brings +1; herbal +0, any other aroma +1
    ale: { bodies: [['fruity', 'tropical', 0.3], ['zesty', 'citrus', 0.3], ['floral', 'floral', 0.25], ['nutty', 'nutty', 0.3], ['sweet', 'sweet', 0.6]], plain: { ale: 'malty', 'root beer': 'earthy', mead: 'plain' },
      bodyStep: { ale: { malty: 0, sweet: 0, nutty: 0, zesty: 1, floral: 1, fruity: 1 }, 'root beer': { earthy: 0, sweet: 0, nutty: 0, zesty: 0, floral: 1, fruity: 1 }, mead: { floral: 0, plain: 1, sweet: 1, nutty: 1, zesty: 1, fruity: 1 } },
      aromas: [['spicy', 'heat', 0.3], ['citrus', 'citrus', 0.3], ['tropical', 'tropical', 0.3], ['floral', 'floral', 0.25]], aromaStep: { herbal: 0, citrus: 1, tropical: 1, floral: 1, spicy: 1 } },   /* Build 711: cider on wine's lines, its kind and rank from taste and skin alone: heat makes it spiced; a blue or purple skin is dark, the rare one */   /* common, uncommon, rare, epic, legendary: the rarer wine pays more */
    // Build 651: casks. Bottled straight from the copper an ale is green, `green` of its price. With a spoon of yeast the copper fills a cask that conditions on a cave shelf: at `peak` days by strength it is worth `peakMult`, climbing from `flatDays` on; off before that it is flat
    cask: { name: 'Oak cask', price: 150, green: 0.7, flatDays: 1, flatMult: 0.6, peak: { small: 3, session: 5, strong: 8 }, peakMult: 1.6, climb: 0.012, cap: 3.4, steps: [[1, 1.6], [2, 2.0], [4, 2.6], [8, 3.4]],   /* Build 705 (Cillian: 200 days for a little more was dog): each stage a clear step for wine and strong drinks, in peaks */ stages: [['young', 0], ['conditioned', 1], ['aged', 2], ['vintage', 4], ['reserve', 8]] },   // Build 695: wine and strong ale climb `climb` a day past the peak to `cap`; the stages by days over the peak
    // Build 652: the racecourse bar buys a cask at `bar.mult` × what its bottles are worth as it stands. Drinking: a bottle is `thirst` and `food`, and
    // `mins` of tipsy at `power` by strength, each drink adding to what is on you up to `max` (the bar's mug `mug`); past `stumbleAt` you stumble now and then
    bar: { mult: 1.15 },   /* Build 656: Cillian: 1.15 */ drink: { thirst: 35, food: 6, mins: 90, power: { small: 1, session: 1.6, strong: 2.6 }, mug: 1.3, max: 6, stumbleAt: 1.3, stumble: 0.14, sway: [0, 1, 3, 5], clumsy: [0, 0, 0.125, 0.333], fall: { secs: 1.6, gap: 6, walk: [0, 0, 0.03, 0.12], road: [0, 0, 20, 7], short: [0, 0, 0.35, 0.9] }, /* Build 830: by level: the share of strokes that go wrong; falling over: seconds down, the least between two, the chance a second on foot, the seconds between them on the road, the chance on the short solo walk */ /* Build 819: three levels: II from the first of `levels`, III from the second; worn off, it drops a level for `stepMins` at `stepTo`. `sway`: screen pixels by level (it was 3 a point, 18 at most) */ levels: [1.3, 2.6], stepMins: 30, stepTo: [1, 1.6] }   /* Build 753: harder all round, the strength counting for more (was 60 min, 0.8 / 1.2 / 1.8, mug 1, max 4, stumbles from 2 at 0.06) */ },
  // Build 717: fish (FISH.md). The Fish group opens at `gate` sold (Cillian: $5M, after the railway, so unlocks are spread out); the water
  // meadow west of the house is bought once at `meadowPrice`; a pond is dug at `dig` a tile. Dials to tune
  fish: { gate: 5000000, meadowPrice: 600000, dig: 2500,
    // Build 718: water. A pond holds `litres` a tile; a fed pipe ending at its edge is an inlet pouring `inletLph` (its float valve shuts at the top);
    // a drain beside it lets `drainLph` out once it is full, so the inlets keep pouring fresh water through. Clarity is the mix of fresh (100) and pond
    // water, and falls `still` points an hour standing; rain adds `rain` litres a tile an hour. The inlet's water is billed like the sprinklers'
    litres: 200, inletLph: 480, drainLph: 120, still: 0.3, rain: 6, drainPrice: 1500,
    // Build 719: the loop. An overflowing drain is a source for the pipe beside it, pushing `drainHead` tiles of flow like the well; its water is free
    drainHead: 6,
    // Build 723: the fish. Each kind: grow `nights`, worth `rate` a night grown, `room` tiles each, grows only in `clarity` and up, `pair` the price of two in a tub, its look
    // Build 726: seven kinds (FISH.md, 26 Dec table). `eat` pellets a night (perch half, sturgeon two), `foul` how much it clouds the water (catfish half),
    // `every` its clutch (sturgeon 12 nights), `rare` rarity points it is born with (koi, sold on looks: choice from birth), `says` its line in the catalogue
    kinds: { carp: { name: 'Carp', nights: 10, rate: 3, room: 1, ret: 1.8, clarity: 20, pair: 120, hardy: 0.75, hue: 38, hue2: 45, sat: 0.5, light: 0.42, pattern: 'plain', fins: 'long', ice: true, says: 'grows even in cloudy water and shrugs off the ice' },
      perch: { name: 'Perch', nights: 6, rate: 3, room: 0.5, eat: 0.5, ret: 1.8, clarity: 30, pair: 72, hardy: 0.6, hue: 78, hue2: 14, sat: 0.5, light: 0.46, pattern: 'banded', fins: 'short', says: 'is small and quick: half the room and half a pellet a night, so twice the fish to net' },
      catfish: { name: 'Catfish', nights: 14, rate: 4, room: 1, ret: 2.0, clarity: 20, pair: 224, foul: 0.5, hardy: 0.7, hue: 215, hue2: 40, sat: 0.14, light: 0.36, pattern: 'plain', fins: 'short', says: 'fouls the water half as much as the others' },
      trout: { name: 'Trout', nights: 15, rate: 4.5, room: 1, ret: 2.3, clarity: 50, pair: 270, hardy: 0.4, hue: 88, hue2: 350, sat: 0.32, light: 0.42, pattern: 'spotted', fins: 'short', says: 'wants clear water' },
      salmon: { name: 'Salmon', nights: 20, rate: 6, room: 1, ret: 2.6, clarity: 60, pair: 480, hardy: 0.4, hue: 205, hue2: 210, sat: 0.26, light: 0.52, pattern: 'plain', fins: 'short', says: 'wants the clearest water' },
      sturgeon: { name: 'Sturgeon', nights: 40, rate: 8, room: 2, eat: 2, ret: 3.2, clarity: 45, pair: 1280, every: 12, hardy: 0.8, hue: 210, hue2: 40, sat: 0.1, light: 0.44, pattern: 'plain', fins: 'short', ice: true, says: 'is big and slow: the room of two, two pellets a night, a clutch every 12 nights; shrugs off the ice' },
      koi: { name: 'Koi', nights: 10, rate: 3, room: 1, ret: 1.8, clarity: 30, pair: 210, rare: 2.5, hardy: 0.6, hue: 18, hue2: 40, sat: 0.85, light: 0.55, pattern: 'mottled', fins: 'long', says: 'is sold on its looks: choice from birth' } },
    // breeding (26 Dec, Cillian: a little slower): a clutch of `clutch` every `every` nights a pair while there is room; `mut` a fry for a new pattern or fin, `traitMut` a fry per trait from nothing; ×`perPoint` a rarity point. Under `foul` clarity the weakest dies each night
    breed: { every: 6, clutch: 2, mut: 0.01, traitMut: 0.001, perPoint: 1.25 }, foul: 20, tubPrice: 60, tubHolds: 6,
    // Build 725: the feeder, set against a pond: holds `holds` crops, by hand or belt; each night every fish not yet huge eats a pellet: its worth grows by the crop's price × its kind's
    // return (`ret`), up to `huge` × its grow nights of pellets. A fed fish grows at its pace, an unfed one at half
    feeder: { price: 900, holds: 60 }, huge: 1.5,
    // Build 726: fish cloud the water: a pond stocked to its room loses `fishFoul` clarity points an hour on top of the still water's (a fish by its room, fry a quarter, × its kind's foul)
    fishFoul: 0.3,
    // Build 728: winter. An uncovered pond freezes: no growing, breeding, feeding or netting, and on a frozen night the weakest fish not `ice`-proof dies
    // one time in `iceDie` (never the last two). Reed mats (`mat` a tile, sold `matPack` together) laid over every tile keep it open: under them fish grow at
    // `matGrow` pace, eat and can be netted; nothing breeds in winter
    iceDie: 3, mat: 40, matPack: 10, matGrow: 0.5,
    // Build 730: the auction. Each buyer bids worth × demand × season × (1 ± `luck`); a kind's line rests at fair (1), climbs to `hungry` unsold, a new line
    // (a trait, a veil tail, a blend) opens at `hype`; each sale takes `drop` off its line, never below `floor`; a night gives `back` up to fair, `backHi` above it
    market: { luck: 0.15, hype: 1.6, hungry: 1.3, floor: 0.6, drop: 0.025, back: 0.1, backHi: 0.05, winter: 1.33 } },
  xmas: { presents: { name: 'Pile of presents', price: 120 }, snow: { name: 'Snowballs', pack: 20, price: 20, range: 7, boopMs: 700 } },   // 645: boopMs, how long a hit farmer staggers
  forklift: { price: 700, speed: 1.8, forks: 3, load: { crate: 0.08, thing: 0.2, beast: 0.15, cask: 0.1, min: 0.5 } },   // Build 642: `load`, how much of its pace each thing on the forks takes, never below `min`   // the forklift (Build 86): get on, drive fast, lift three crates at once, load the truck in one go   // the wheelbarrow: pushed along behind you, six stacks of 48, and you walk slower with it   // what you carry IS the hotbar: five pockets. Everything else lives in the chest.
  chest: { slots: 24, field: { price: 80, slots: 16, tiers: [{ name: 'Field chest', slots: 16, price: 80 }, { name: 'Large chest', slots: 32, price: 220 }, { name: 'Great chest', slots: 56, price: 500 }] } },   // field chests come in three sizes (Build 71); a belt can end at any of them   // the chest by the porch, and the field chests the catalogue sells: set anywhere on your land

  economy: {
    startMoney: 15,
    landBase: 45, landGrowth: 1.5, landCurve: { slowAt: 500000, tail: 1.25, far: 11000000, farTail: 1.1 },   // Build 613: past `far` the step gentles again for the south field. Build 615 (Cillian: the S lower, about $300M for the lot): ×1.25 past $500K (the 38th ≈ $11.5M, the old valley ≈ $56M), ×1.05 past $11M; 616 (Cillian): ×1.1 there, the 52nd ≈ $43.6M, the south field ≈ $353M, all 52 deeds ≈ $410M   // a land deed: the big-ticket item. Build 548 (Cillian): × landGrowth a deed until a deed passes slowAt, then × tail: the 24th deed ≈ $505K as before, the 38th ≈ $20M (was $147M), the valley ≈ $85M (was $442M)
    compostBinCost: 60,
    breedCostBase: 5,                 // + rarity-based extra
    seedPriceFraction: 0.35,          // catalogue seed price as a fraction of one harvest's value
    seedBookBonusPerSpecies: 0.02, seedBookBonusMax: 0.2,   // +2% sale price per species you have bred (Build 324: bred only), at most +20% (Build 325)
    rainChance: 0.2,
  },

  // Coins per real minute of growing, per tile = rateBase × rateGrowth^rarity. No cap: rarity keeps rising with
  // generations and rare traits, so price grows exponentially. Tiers are just labels on the rarity score.
  tiers: {
    order: ['common', 'uncommon', 'rare', 'epic', 'legendary'],
    thresholds: { uncommon: 4, rare: 10, epic: 20, legendary: 34 },   // rarity score needed
    rateBase: 1.0, rateGrowth: 1.12,
    seedDrops: { common: [1, 3], uncommon: [1, 2], rare: [0, 1], epic: [0, 1], legendary: [0, 1] },
    seedDropChance: { common: 1, uncommon: 0.9, rare: 0.6, epic: 0.4, legendary: 0.15 },
  },

  genetics: {
    mutationChance: 0.05,        // per gene
    heatStable: 0.65, heatInstability: 0.6,   // Build 192: past this heat a cross gets riskier, up to +0.21 at the very top
    numericNoise: 0.08,
    corm: { weight: 3, drop: 0.12 },
    brew: { weight: 0, one: 0.5 },   // Build 661: the brewing trait's rarity (none: it pays in the copper, not at the cart), and the chance a child of one brewing parent keeps it (two: rareInheritBoth)   // Build 463: a corm's rarity (each point ×1.12 on the price), and the chance a harvest gives a corm to plant
    spiceValue: 3, growSkew: 0.7, growNoise: 0.12,   // Build 402: how far grow time leans to the longer parent at legendary parents (less below), and its spread, a share of its length
    overshoot: 0.3,              // a blended number lands up to this far (of the parents' gap) beyond either parent          // blend noise (fraction of range)
    mutationSize: 0.35,          // numeric mutation jump (fraction of range)
    familyDistancePenalty: 0.35, // instability added when parents are different families
    mutationInstability: 0.12,   // instability per unit of mutation mass
    rarityInstability: 0.006,    // instability per point of combined parent rarity
    minInstability: 0.06, maxInstability: 0.9,
    baseInstability: 0.02,   // Build 304: every cross a touch riskier (and the floor 0.04 → 0.06)
    rareInheritOne: 0.25, rareInheritBoth: 0.75, rareGainChance: 0.011,   // Build 304: a rare trait from nothing a touch rarer (was 0.012)
    rareGainCrossFamilyBonus: 2.5,   // multiplies rareGainChance; a rare trait appears from nothing ONLY when the families differ (same-family crosses only inherit)
    failureSplit: { sterile: 0.5, wither: 0.3, revert: 0.2 },
    // Hybrid vigour (the vigor gene, 0–1): a cross between families takes the better parent's vigour plus a step; a
    // same-family cross lets it fade. Each point multiplies the price by (1 + vigorValue), so a first cross-family child
    // sells about 15–22% dearer than its blend would, and the step passes down.
    vigorStep: 0.3, vigorJitter: 0.15, vigorFade: 0.85, vigorValue: 0.5,
    generationRarity: 2.5, generationRarityWas: 3.5, maxGenerationRarity: Infinity,   // Build 385: 3.5 → 2.5 (a crop bred before keeps its rarity: genome.legacy)
    yieldValue: 0.1,   // Build 385: each crop a harvest gives past the first adds this share to the harvest's worth (it used to be split, no more)
      // each generation adds this much rarity: about ×1.5 on the price, uncapped (the Cookie Clicker curve)
    softFrom: 6, softSpan: 3, softFromWas: 10, softSpanWas: 8,   // Build 743 (Cillian, 27 Dec: generation 20 to 30 went x5): the bend from 6, softer (gen 20 ~$150, 30 ~$370, 100 ~$7,800 from a carrot); crops bred before keep their price (genome.legacy). Build 334: a soft cap. Past generation softFrom each generation adds less (softSpan / (softSpan + gens past it) of the full step): ×1.5 a generation at 10, about ×1.25 at 20, ×1.1 at 40, never quite stopping
    // No premium for care genes: the cart buys a carrot and cannot tell how often it was watered. Thirst and hardiness pay
    // in your time (fewer pours, fewer withered beds), not in the price.
    breederSeedsOnSuccess: [2, 4],
    extraBench: 350,   // Build 762: another breeding bench, each after × seedRack.extraGrowth
  },

  // Compost bin: crops and withered plants go in by hand during the day (one at a time, like the crate); the lid shuts
  // at bedtime and the heap has rotted into fertiliser by morning. One bag per 3 plants. What goes in sets what comes
  // out: fast crops give Speed, many-fruited give Yield, hardy give Hardiness, low-thirst give Water keep, rarer give
  // Quality (stars on the harvest, +30% price each), bred give Mutation.
  fertiliser: {
    compostHours: 12,             // when started by hand (tests); sleeping finishes it by morning regardless
    compostMinInputs: 3, compostMax: 12,
    extraBinPrice: 200,   // Build 195: another compost bin, each after ×1.6
    compostTiers: [{ max: 12, perBag: 3 }, { max: 24, perBag: 2.5 }, { max: 40, perBag: 2 }, { max: 64, perBag: 1.75 }, { max: 96, perBag: 1.5, hot: 6 }],   // the bin and its extensions (Build 68; Build 183: two more, the last a hot bin that rots by day in `hot` hours)
    binPrices: [150, 400, 900, 2000],
    compostBudgetPerInput: 0.08,  // budget grows with how many and how good the inputs were
    compostBudgetCap: 0.6,          // the cap for common and uncommon inputs; rarer inputs raise it (Build 79)
    compostCapByTier: [0.6, 0.6, 0.75, 0.9, 0.95],   // by the inputs' average tier: common, uncommon, rare, epic, legendary
    qualityPullByTier: [0, 1, 2, 3, 4],             // how hard a crop of each tier pulls the bag toward Quality
    statCap: 0.8,
    qualityStarValue: 0.3,        // each quality star adds +30% value
    mutationBonusPerPoint: 1.5,
  },

  titles: [
    [0, 'Backyard Gardener'], [500, 'Market Gardener'], [5e3, 'Family Farmer'], [5e4, 'Estate Owner'],
    [5e5, 'Agribusiness'], [5e6, 'Biotech Pioneer'], [5e7, 'Seed Baron'], [5e8, 'Terraformer'], [5e9, 'World Gardener'],
  ],
};

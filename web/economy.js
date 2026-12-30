(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CropEconomy = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Game version 1.6.x. Checked 2026-12-29 against Stardew Valley Wiki.
  // Growth days exclude the planting day. Last season day is 28.
  const GAME_VERSION = '1.6';
  const CHECKED_ON = '2026-12-29';

  const raw = [
    ['Parsnip', 'S', 4, 0, 20, 35, 'Normal', '🥕'],
    ['Green Bean', 'S', 10, 3, 60, 40, 'Trellis', '🫛'],
    ['Cauliflower', 'S', 12, 0, 80, 175, 'Giant', '🥦'],
    ['Potato', 'S', 6, 0, 50, 80, 'Normal', '🥔'],
    ['Garlic', 'S', 4, 0, 40, 60, 'Normal', '🧄'],
    ['Kale', 'S', 6, 0, 70, 110, 'Normal', '🥬'],
    ['Rhubarb', 'S', 13, 0, 100, 220, 'Normal', '🌿'],
    ['Strawberry', 'S', 8, 4, 100, 120, 'Normal', '🍓'],
    ['Blue Jazz', 'S', 7, 0, 30, 50, 'Normal', '🪻'],
    ['Tulip', 'S', 6, 0, 20, 30, 'Normal', '🌷'],
    ['Unmilled Rice', 'S', 8, 0, 40, 30, 'Normal', '🌾'],
    ['Blueberry', 'U', 13, 4, 80, 50, 'Normal', '🫐', 3],
    ['Corn', 'UF', 14, 4, 150, 50, 'Normal', '🌽'],
    ['Hot Pepper', 'U', 5, 3, 40, 40, 'Normal', '🌶️'],
    ['Radish', 'U', 6, 0, 40, 90, 'Normal', '🥬'],
    ['Red Cabbage', 'U', 9, 0, 100, 260, 'Normal', '🥬'],
    ['Starfruit', 'U', 13, 0, 400, 750, 'Normal', '⭐'],
    ['Melon', 'U', 12, 0, 80, 250, 'Giant', '🍈'],
    ['Poppy', 'U', 7, 0, 100, 140, 'Normal', '🌺'],
    ['Hops', 'U', 11, 1, 60, 25, 'Trellis', '🌿'],
    ['Sunflower', 'UF', 8, 0, 200, 80, 'Normal', '🌻'],
    ['Wheat', 'UF', 4, 0, 10, 25, 'Normal', '🌾'],
    ['Tomato', 'U', 11, 4, 50, 60, 'Normal', '🍅'],
    ['Summer Spangle', 'U', 8, 0, 50, 90, 'Normal', '🌸'],
    ['Amaranth', 'F', 7, 0, 70, 150, 'Normal', '🌾'],
    ['Artichoke', 'F', 8, 0, 30, 160, 'Normal', '🌱'],
    ['Beet', 'F', 6, 0, 20, 100, 'Normal', '🫜'],
    ['Bok Choy', 'F', 4, 0, 50, 80, 'Normal', '🥬'],
    ['Cranberry', 'F', 7, 5, 240, 75, 'Normal', '🔴', 2],
    ['Eggplant', 'F', 5, 5, 20, 60, 'Normal', '🍆'],
    ['Fairy Rose', 'F', 12, 0, 200, 290, 'Normal', '🌹'],
    ['Grape', 'F', 10, 3, 60, 80, 'Trellis', '🍇'],
    ['Pumpkin', 'F', 13, 0, 100, 320, 'Giant', '🎃'],
    ['Yam', 'F', 10, 0, 60, 160, 'Normal', '🍠'],
    ['Ancient Fruit', 'SUF', 28, 7, 0, 550, 'Normal', '🫐'],
    ['Cactus Fruit', 'SUFW', 12, 3, 150, 75, 'Normal', '🌵'],
    ['Pineapple', 'U', 14, 7, 0, 300, 'Normal', '🍍'],
    ['Taro Root', 'U', 10, 0, 0, 100, 'Normal', '🥔'],
    ['Fiber', 'SUF', 7, 0, 0, 1, 'Normal', '🌿', 4],
    ['Coffee Bean', 'SU', 10, 2, 2500, 15, 'Normal', '🫘', 4],
    ['Mixed Seeds', 'SUF', 0, 0, 0, 0, 'Normal', '🌱'],
    ['Spring Seeds', 'S', 7, 0, 0, 35, 'Normal', '🌱'],
    ['Summer Seeds', 'U', 7, 0, 0, 35, 'Normal', '🌱'],
    ['Fall Seeds', 'F', 7, 0, 0, 35, 'Normal', '🌱'],
    ['Winter Seeds', 'W', 7, 0, 0, 35, 'Normal', '🌱'],
    ['Carrot', 'S', 3, 0, 0, 35, 'Normal', '🥕'],
    ['Summer Squash', 'U', 6, 3, 0, 45, 'Normal', '🥒'],
    ['Broccoli', 'F', 8, 4, 0, 70, 'Normal', '🥦'],
    ['Powdermelon', 'W', 7, 0, 0, 60, 'Giant', '🍈'],
    ['Qi Fruit', 'SUFW', 4, 0, 0, 1, 'Giant', '🔵'],
    ['Sweet Gem Berry', 'F', 24, 0, 1000, 3000, 'Normal', '🍓'],
    ['Tea Leaves', 'SUF', 20, 1, 0, 50, 'Normal', '🍃']
  ];

  const sourceDefs = {
    pierre: {label: "Pierre's General Store", short: 'General Store'},
    joja: {label: 'JojaMart', short: 'JojaMart'},
    oasis: {label: 'Oasis (Sandy)', short: 'Oasis'},
    cart: {label: 'Traveling Cart (slumpmässigt lager)', short: 'Traveling Cart'},
    night: {label: 'Night Market · Magic Shop Boat', short: 'Night Market'},
    egg: {label: 'Egg Festival', short: 'Egg Festival'},
    desertFest: {label: 'Desert Festival', short: 'Desert Festival'},
    island: {label: 'Island Trader', short: 'Island Trader'},
    desert: {label: 'Desert Trader', short: 'Desert Trader'},
    raccoon: {label: "Raccoon Wife's Shop", short: 'Raccoon Shop'},
    drops: {label: 'Monster drops', short: 'Drops'},
    dig: {label: 'Seed Spots / Artifact Spots', short: 'Grävning'},
    loot: {label: 'Kistor, lådor, Mystery Boxes / geoder', short: 'Loot / boxes'},
    fish: {label: 'Fishing / Fishing Treasure Chests', short: 'Fishing'},
    pond: {label: 'Fish Pond', short: 'Fish Pond'},
    weed: {label: 'Weeds / insamling', short: 'Insamling'},
    maker: {label: 'Seed Maker', short: 'Seed Maker'},
    craft: {label: 'Crafting', short: 'Crafting'},
    reward: {label: 'Quest / Bundle / Museum / gåva', short: 'Belöning'},
    mixed: {label: 'Mixed Seeds (slumpmässig gröda)', short: 'Mixed Seeds'},
    replant: {label: 'Återplantera skördade frön', short: 'Återplantering'}
  };

  const sourceMap = {};
  function sourceGroup(names, codes) {
    for (const name of names.split('|')) sourceMap[name] = codes.split(' ');
  }
  sourceGroup('Parsnip|Green Bean|Cauliflower|Potato|Kale|Blue Jazz|Tulip|Corn|Hot Pepper|Radish|Melon|Poppy|Hops|Sunflower|Wheat|Tomato|Summer Spangle|Amaranth|Bok Choy|Cranberry|Eggplant|Fairy Rose|Grape|Pumpkin|Yam', 'pierre joja night cart maker loot');
  sourceGroup('Garlic|Blueberry|Red Cabbage|Artichoke', 'pierre night cart maker loot');
  sourceGroup('Rhubarb|Starfruit|Beet', 'oasis cart maker loot');
  sourceGroup('Strawberry', 'egg desertFest maker');
  sourceGroup('Unmilled Rice', 'pierre cart drops fish dig maker');
  sourceGroup('Ancient Fruit', 'reward craft maker');
  sourceGroup('Cactus Fruit', 'oasis pond loot');
  sourceGroup('Coffee Bean', 'cart drops replant');
  sourceGroup('Fiber', 'craft');
  sourceGroup('Pineapple', 'island drops loot maker mixed');
  sourceGroup('Taro Root', 'island drops loot weed pond dig maker');
  sourceGroup('Mixed Seeds', 'weed dig drops maker raccoon desertFest loot reward');
  sourceGroup('Spring Seeds|Summer Seeds|Fall Seeds|Winter Seeds', 'craft maker desert cart reward loot');
  sourceGroup('Carrot|Summer Squash|Broccoli|Powdermelon', 'dig raccoon drops fish loot reward maker');
  sourceGroup('Qi Fruit', 'drops weed dig loot fish maker');
  sourceGroup('Sweet Gem Berry', 'cart maker');
  sourceGroup('Tea Leaves', 'craft cart desertFest');
  for (const name of 'Parsnip|Cauliflower|Potato|Corn|Hot Pepper|Radish|Wheat|Artichoke|Eggplant|Pumpkin|Blueberry|Melon|Rhubarb'.split('|')) sourceMap[name].push('mixed');
  sourceMap.Parsnip.push('reward');
  sourceMap.Starfruit.push('reward');

  const sourceNotes = {
    Garlic: 'General Store och Night Market från år 2.',
    'Red Cabbage': 'General Store och Night Market från år 2; kan finnas hos Traveling Cart redan år 1.',
    Artichoke: 'General Store och Night Market från år 2; Mixed Seeds kan ge Artichoke redan år 1.',
    'Unmilled Rice': 'Pierre säljer Rice Shoot från år 2. Kan fås från bland annat Grubs och fiskeskatter under våren. Bevattnad ruta ger 6 dagars växttid; kalkylen använder 8 dagar utan bevattning.',
    Parsnip: 'Startgåva på de flesta farmtyper. Mixed Seeds kan ge Parsnip på våren.',
    Strawberry: 'Egg Festival dag 13 på våren; Desert Festival eller Seed Maker. Köpdatum begränsar när du faktiskt kan plantera.',
    'Coffee Bean': 'Traveling Cart har rörligt pris, eller Dust Sprite-drops. Själva bönan kan planteras direkt. 2 500 g är speciallagrets listpris, inte ett garanterat köppris.',
    'Ancient Fruit': 'Donera Ancient Seed-artefakten till Museum för fröpaket och recept. Seed Maker kan också ge Ancient Seeds. Guldkostnad är inte ett fast butikspris.',
    'Cactus Fruit': 'Oasis. Fish Pond med Sandfish/Scorpion Carp kan ge frön; kräver skyddad odling.',
    Fiber: 'Fiber Seeds craftas med Mixed Seeds, Sap och Clay efter upplåst recept. Guldpris för material är inte modellerat.',
    Pineapple: 'Island Trader: 1 Magma Cap. Hot Heads/Tiger Slimes, Golden Coconut, Seed Maker eller Mixed Seeds på Ginger Island.',
    'Taro Root': 'Island Trader: 2 Bone Fragments. Även Tiger Slimes/Magma Duggies, Golden Coconut, Seed Maker, Lionfish-damm m.m.',
    'Sweet Gem Berry': 'Rare Seed säljs hos Traveling Cart, 1 000 g under vår och sommar, annars 600–1 000 g med låg chans.',
    'Tea Leaves': 'Tea Sapling: crafting efter Carolines 2-heart event eller Traveling Cart; även Desert Festival.',
    'Qi Fruit': "Qi Beans finns endast när Qi's Crop-uppdraget är aktivt, via bland annat monster, grävning, fiskeskatter och Seed Maker.",
    'Mixed Seeds': 'Slumpmässig gröda. Vanliga vägar är ogräs, grävning, Seed Maker och byten.',
    Sunflower: "Pierre 200 g; JojaMart 125 g. Night Market säljer till Pierres pris. Solrosen ger också 0–2 extra frön; de ingår inte i basutfallet.",
    Carrot: 'Seed Spots ungefär Winter 21–Spring 23. Även Raccoon, Seed Maker och säsongsbundet loot.',
    'Summer Squash': 'Seed Spots ungefär Spring 24–Summer 20. Även Raccoon, Seed Maker och säsongsbundet loot.',
    Broccoli: 'Seed Spots ungefär Summer 21–Fall 20. Även Raccoon, Seed Maker och säsongsbundet loot.',
    Powdermelon: 'Seed Spots ungefär Fall 21–Winter 20. Även Raccoon, Seed Maker och säsongsbundet loot.'
  };

  const seedWiki = {
    'Green Bean': 'Bean_Starter', 'Blue Jazz': 'Jazz_Seeds', Tulip: 'Tulip_Bulb', 'Unmilled Rice': 'Rice_Shoot',
    'Hot Pepper': 'Pepper_Seeds', Hops: 'Hops_Starter', 'Summer Spangle': 'Spangle_Seeds', Cranberry: 'Cranberry_Seeds',
    Grape: 'Grape_Starter', 'Fairy Rose': 'Fairy_Seeds', 'Ancient Fruit': 'Ancient_Seeds', 'Cactus Fruit': 'Cactus_Seeds',
    'Taro Root': 'Taro_Tuber', Fiber: 'Fiber_Seeds', 'Coffee Bean': 'Coffee_Bean', 'Mixed Seeds': 'Mixed_Seeds',
    'Spring Seeds': 'Spring_Seeds', 'Summer Seeds': 'Summer_Seeds', 'Fall Seeds': 'Fall_Seeds', 'Winter Seeds': 'Winter_Seeds',
    'Qi Fruit': 'Qi_Bean', 'Sweet Gem Berry': 'Rare_Seed', 'Tea Leaves': 'Tea_Sapling'
  };

  // In-season gold prices. Joja without membership. Night Market matches Pierre.
  // Sources: Pierre's General Store, JojaMart, Oasis, Night Market, Strawberry Seeds. 1.6, 2026-12-29.
  const pierre = {
    Parsnip: 20, 'Green Bean': 60, Cauliflower: 80, Potato: 50, Tulip: 20, Kale: 70, 'Blue Jazz': 30, Garlic: 40,
    'Unmilled Rice': 40, Melon: 80, Tomato: 50, Blueberry: 80, 'Hot Pepper': 40, Wheat: 10, Radish: 40, Poppy: 100,
    'Summer Spangle': 50, Hops: 60, Corn: 150, Sunflower: 200, 'Red Cabbage': 100, Eggplant: 20, Pumpkin: 100,
    'Bok Choy': 50, Yam: 60, Cranberry: 240, 'Fairy Rose': 200, Amaranth: 70, Grape: 60, Artichoke: 30
  };
  const joja = {
    Parsnip: 25, 'Green Bean': 75, Cauliflower: 100, Potato: 62, Tulip: 25, Kale: 87, 'Blue Jazz': 37,
    Tomato: 62, 'Hot Pepper': 50, Wheat: 12, Radish: 50, Melon: 100, Hops: 75, Poppy: 125, 'Summer Spangle': 62,
    Sunflower: 125, Corn: 187, Eggplant: 25, Pumpkin: 125, Amaranth: 87, Grape: 75, Yam: 75, 'Bok Choy': 62,
    Cranberry: 300, 'Fairy Rose': 250
  };
  const night = Object.assign({}, pierre);
  const oasis = {Rhubarb: 100, Starfruit: 400, Beet: 20, 'Cactus Fruit': 150};
  const egg = {Strawberry: 100};

  const shopTables = {pierre, joja, night, oasis, egg};
  const purchaseShops = ['pierre', 'joja', 'oasis', 'egg', 'night'];

  // ExtraHarvestChance: expected extra = p/(1-p). Wiki crop pages + Modding:Crop data 1.6.8.
  // Daily luck doubling is excluded. Rice uses the wiki average 1.61 at Farming 0, unirrigated base still 1.
  const extraChance = {
    Potato: 0.2, Tomato: 0.05, Cranberry: 0.1, Blueberry: 0.02, Strawberry: 0.02,
    'Hot Pepper': 0.03, 'Coffee Bean': 0.02, Eggplant: 0.002
  };
  const expectedYieldOverride = {'Unmilled Rice': 1.61};

  const offerLimits = {
    Strawberry: 'Egg Festival dag 13, 100 g. Desert Festival tar Calico Eggs, inte guld.',
    Garlic: 'Pierre och Night Market från år 2.',
    'Red Cabbage': 'Pierre och Night Market från år 2.',
    Artichoke: 'Pierre och Night Market från år 2.',
    'Unmilled Rice': 'Pierre från år 2.',
    night: 'Night Market Winter 15–17, samma guldpris som Pierre.',
    ParsnipReward: 'Startgåva, högst 15 frön. Inte ett obegränsat gratisutbud.'
  };

  const STARTING_PARSNIP_SEEDS = 15;
  const STRAWBERRY_EGG_DAY = 13;
  // Pierre and Night Market sell these only from year 2. Checked 2026-12-29, version 1.6.
  // Sources: Garlic Seeds, Rice Shoot, Red Cabbage Seeds, Artichoke Seeds, Pierre's General Store, Night Market.
  const YEAR2_SHOP_SEEDS = new Set(['Garlic', 'Red Cabbage', 'Artichoke', 'Unmilled Rice']);

  // DaysInPhase from Stardew Valley Wiki crop stage tables, checked 2026-12-29, version 1.6.
  // Speed-Gro shortens these phases via HoeDirt.applySpeedIncreases. Regrowth is unchanged.
  const phaseDays = {
    Parsnip: [1, 1, 1, 1],
    'Green Bean': [1, 1, 1, 3, 4],
    Cauliflower: [1, 2, 4, 4, 1],
    Potato: [1, 1, 1, 2, 1],
    Garlic: [1, 1, 1, 1],
    Kale: [1, 2, 2, 1],
    Rhubarb: [2, 2, 2, 3, 4],
    Strawberry: [1, 1, 2, 2, 2],
    'Blue Jazz': [1, 2, 2, 2],
    Tulip: [1, 1, 2, 2],
    'Unmilled Rice': [1, 2, 2, 3],
    Blueberry: [1, 3, 3, 4, 2],
    Corn: [2, 3, 3, 3, 3],
    'Hot Pepper': [1, 1, 1, 1, 1],
    Radish: [2, 1, 2, 1],
    'Red Cabbage': [2, 1, 2, 2, 2],
    Starfruit: [2, 3, 2, 3, 3],
    Melon: [1, 2, 3, 3, 3],
    Poppy: [1, 2, 2, 2],
    Hops: [1, 1, 2, 3, 4],
    Sunflower: [1, 2, 3, 2],
    Wheat: [1, 1, 1, 1],
    Tomato: [2, 2, 2, 2, 3],
    'Summer Spangle': [1, 2, 3, 2],
    Amaranth: [1, 2, 2, 2],
    Artichoke: [2, 2, 1, 2, 1],
    Beet: [1, 1, 2, 2],
    'Bok Choy': [1, 1, 1, 1],
    Cranberry: [1, 2, 1, 1, 2],
    Eggplant: [1, 1, 1, 1, 1],
    'Fairy Rose': [1, 4, 4, 3],
    Grape: [1, 1, 2, 3, 3],
    Pumpkin: [1, 2, 3, 4, 3],
    Yam: [1, 3, 3, 3],
    'Ancient Fruit': [2, 7, 7, 7, 5],
    'Cactus Fruit': [2, 2, 2, 3, 3],
    Pineapple: [1, 3, 3, 4, 3],
    'Taro Root': [1, 2, 3, 4],
    Fiber: [1, 2, 2, 2],
    'Coffee Bean': [1, 2, 2, 3, 2],
    'Spring Seeds': [3, 4],
    'Summer Seeds': [3, 4],
    'Fall Seeds': [3, 4],
    'Winter Seeds': [3, 4],
    Carrot: [1, 1, 1],
    'Summer Squash': [1, 1, 1, 2, 1],
    Broccoli: [2, 2, 2, 2],
    Powdermelon: [1, 2, 1, 2, 1],
    'Qi Fruit': [1, 1, 1, 1],
    'Sweet Gem Berry': [2, 4, 6, 6, 6]
  };

  const noQuality = new Set(['Fiber', 'Tea Leaves', 'Qi Fruit', 'Mixed Seeds']);
  const noTiller = new Set(['Coffee Bean', 'Sweet Gem Berry', 'Fiber', 'Mixed Seeds', 'Spring Seeds', 'Summer Seeds', 'Fall Seeds', 'Winter Seeds']);
  const wildSeeds = new Set(['Spring Seeds', 'Summer Seeds', 'Fall Seeds', 'Winter Seeds']);
  const multiYield = new Set(['Blueberry', 'Cranberry', 'Coffee Bean', 'Potato']);

  const fertilizerDefs = {
    none: {label: 'Ingen gödsel', kind: 'none'},
    basic: {label: 'Basic Fertilizer', kind: 'quality', level: 1, pierre: 100, from: 'y1s15'},
    quality: {label: 'Quality Fertilizer', kind: 'quality', level: 2, pierre: 150, from: 'y2'},
    deluxe: {label: 'Deluxe Fertilizer', kind: 'quality', level: 3, pierre: null, from: 'craft'},
    speed: {label: 'Speed-Gro', kind: 'speed', speed: 0.1, pierre: 100, from: 'y1s15'},
    deluxeSpeed: {label: 'Deluxe Speed-Gro', kind: 'speed', speed: 0.25, pierre: 150, oasis: 80, from: 'y2'},
    hyper: {label: 'Hyper Speed-Gro', kind: 'speed', speed: 0.33, pierre: null, from: 'craft'}
  };

  const crops = raw.map(([name, seasons, growth, regrow, seed, normal, feature, icon, yieldCount = 1]) => ({
    name, seasons, growth, regrow, seed, normal,
    gold: normal === 1 ? 1 : normal * 2,
    goldGame: ['Fiber', 'Tea Leaves', 'Qi Fruit', 'Mixed Seeds'].includes(name) || /^(Spring|Summer|Fall|Winter) Seeds$/.test(name) ? null : Math.floor(normal * 1.5),
    feature, icon, yieldCount,
    sources: sourceMap[name] || [],
    sourceNote: sourceNotes[name] || '',
    seedWiki: seedWiki[name] || name.replaceAll(' ', '_') + '_Seeds',
    extraChance: extraChance[name] || 0,
    expectedYield: expectedYieldOverride[name] || null,
    phaseDays: phaseDays[name] || null,
    wild: wildSeeds.has(name),
    qualityCrop: wildSeeds.has(name) || (!noQuality.has(name) && name !== 'Mixed Seeds'),
    tiller: !noTiller.has(name),
    offers: {
      pierre: pierre[name], joja: joja[name], night: night[name], oasis: oasis[name], egg: egg[name]
    }
  }));

  function cropByName(name) {
    return crops.find((c) => c.name === name);
  }

  function markedShops(opts) {
    if (Array.isArray(opts.shops) && opts.shops.length) return opts.shops.slice();
    const source = opts.source || 'all';
    if (source === 'all') return purchaseShops.slice();
    if (purchaseShops.includes(source)) return [source];
    return [];
  }

  function inventoryCount(opts) {
    if (opts.freeSeedInventory != null) return opts.freeSeedInventory;
    if (opts.seedInventory != null) return opts.seedInventory;
    return null;
  }

  function ownedSeedCount(crop, opts) {
    if (opts && Object.prototype.hasOwnProperty.call(opts, 'remainingOwned') && opts.remainingOwned != null) {
      return Math.max(0, Number(opts.remainingOwned) || 0);
    }
    const source = opts.source || 'all';
    const stock = inventoryCount(opts);
    if (crop.name === 'Parsnip' && source === 'reward') {
      return stock == null ? STARTING_PARSNIP_SEEDS : stock;
    }
    if (crop.name === 'Strawberry') {
      if (stock != null) return stock;
      if (opts.existingInventory) return opts.desired != null ? opts.desired : (opts.plants == null ? 0 : opts.plants);
      return 0;
    }
    return 0;
  }

  // The Egg Festival is held on spring day 13 only.
  function eggShopOpen(day, group) {
    return (!group || group === 'S') && day <= STRAWBERRY_EGG_DAY;
  }

  function eggMissedReason(group) {
    return !group || group === 'S'
      ? 'Inga jordgubbsfrön. Egg Festival var dag 13.'
      : 'Inga jordgubbsfrön. Egg Festival hålls bara vår dag 13.';
  }

  function scenarioYear(opts) {
    return opts && opts.year != null ? opts.year : 1;
  }

  function year2ShopSeedLocked(crop, opts) {
    return YEAR2_SHOP_SEEDS.has(crop.name) && scenarioYear(opts) < 2;
  }

  function shopSellsSeed(crop, shop, opts) {
    if (!year2ShopSeedLocked(crop, opts)) return true;
    return shop !== 'pierre' && shop !== 'night';
  }

  function year2GoldPurchaseBlocked(crop, opts, remainingOwned) {
    if (!year2ShopSeedLocked(crop, opts)) return false;
    if (remainingOwned > 0) return false;
    const source = (opts && opts.source) || 'all';
    if (source === 'all' || purchaseShops.includes(source)) return true;
    if (Array.isArray(opts && opts.shops) && opts.shops.some((shop) => purchaseShops.includes(shop))) return true;
    return false;
  }

  function selectSeedOffer(crop, opts) {
    const source = opts.source || 'all';
    const day = opts.day == null ? 1 : opts.day;
    const ownedSeeds = ownedSeedCount(crop, opts);
    if (ownedSeeds > 0 && crop.name === 'Strawberry') {
      const notes = [];
      if (offerLimits[crop.name]) notes.push(offerLimits[crop.name]);
      notes.push('Befintligt frölager, ' + ownedSeeds + ' frön.');
      return {costKind: 'free', seed: 0, shop: 'reward', giftSeeds: ownedSeeds, offerNote: notes.join(' '), limitations: notes};
    }
    const shops = markedShops(opts);
    const notes = [];
    if (offerLimits[crop.name]) notes.push(offerLimits[crop.name]);
    const giftSeeds = crop.name === 'Parsnip' && source === 'reward' ? ownedSeeds : 0;
    let best = null;
    for (const shop of shops) {
      const price = crop.offers[shop];
      if (price == null) continue;
      if (!shopSellsSeed(crop, shop, opts)) {
        notes.push(crop.name + ' säljs hos den butiken från år 2.');
        continue;
      }
      if (shop === 'egg' && crop.name === 'Strawberry' && !eggShopOpen(day, opts.group) && !ownedSeeds) {
        notes.push(opts.group && opts.group !== 'S'
          ? 'Egg Festival hålls bara vår dag 13.'
          : 'Egg Festival (dag 13) har passerat. Inget fler köp den säsongen.');
        continue;
      }
      if (!best || price < best.seed) best = {costKind: 'purchase', seed: price, shop, offerNote: '', limitations: notes};
    }
    if (best) {
      if (best.shop === 'night') notes.push(offerLimits.night);
      if (crop.name === 'Sunflower' && best.shop === 'joja') notes.push('JojaMart utan medlemskap.');
      if (giftSeeds) notes.push(offerLimits.ParsnipReward);
      best.giftSeeds = giftSeeds;
      best.offerNote = notes.filter(Boolean).join(' ');
      best.limitations = notes;
      return best;
    }
    if (giftSeeds && crop.name === 'Parsnip' && source === 'reward') {
      return {costKind: 'free', seed: 0, shop: 'reward', giftSeeds, offerNote: offerLimits.ParsnipReward, limitations: notes};
    }
    if (source === 'cart' || (source === 'all' && crop.sources.includes('cart'))) {
      notes.push('Traveling Cart har rörligt pris och lager.');
    }
    notes.push('Inget verifierat guldköp bland valda källor. Okänd kostnad räknas inte som gratis.');
    return {costKind: 'unknown', seed: null, shop: source === 'all' ? null : source, offerNote: notes.join(' '), limitations: notes};
  }

  function eggPurchaseMissed(crop, opts, remainingOwned) {
    const day = opts.day == null ? 1 : opts.day;
    const owned = remainingOwned != null ? remainingOwned : ownedSeedCount(crop, opts);
    const eggOnly = opts.source === 'egg' || (Array.isArray(opts.shops) && opts.shops.length === 1 && opts.shops[0] === 'egg');
    return crop.name === 'Strawberry' && owned <= 0 && eggOnly && !eggShopOpen(day, opts.group);
  }

  function firstPlantDay(crop, opts) {
    const day = opts.day == null ? 1 : opts.day;
    const offer = selectSeedOffer(crop, {...opts, day});
    const owned = ownedSeedCount(crop, opts);
    const deferEgg = crop.name === 'Strawberry' && offer.shop === 'egg' && offer.costKind === 'purchase'
      && owned <= 0 && day < STRAWBERRY_EGG_DAY;
    return deferEgg ? STRAWBERRY_EGG_DAY : day;
  }

  function canAcquireSeeds(crop, opts, remainingOwned) {
    const remaining = remainingOwned == null ? ownedSeedCount(crop, opts) : remainingOwned;
    if (remaining > 0) return {ok: true, reason: null};
    if (eggPurchaseMissed(crop, opts, remaining)) {
      return {ok: false, reason: eggMissedReason(opts.group)};
    }
    if (year2GoldPurchaseBlocked(crop, opts, remaining)) {
      return {ok: false, reason: crop.name + ' säljs hos Pierre från år 2.'};
    }
    const offer = selectSeedOffer(crop, {...opts, remainingOwned: remaining});
    if (offer.costKind === 'purchase') return {ok: true, reason: null};
    const startedWithStock = ownedSeedCount(crop, {...opts, remainingOwned: undefined}) > 0;
    if (startedWithStock || (opts.source || 'all') === 'reward' || crop.name === 'Strawberry') {
      return {ok: false, reason: crop.name === 'Strawberry'
        ? eggMissedReason(opts.group)
        : 'Frölagret är slut och ingen giltig frökälla finns.'};
    }
    if (offer.costKind === 'unknown') return {ok: true, reason: null};
    return {ok: false, reason: 'Ingen giltig frökälla eller mer lager.'};
  }

  function planCyclePlanting(input) {
    const desired = input.desired == null ? 0 : input.desired;
    const maxTiles = input.maxTiles == null ? null : input.maxTiles;
    const remainingGift = Math.max(0, input.remainingGift || 0);
    const paidPrice = input.paidPrice;
    const costKind = input.costKind;
    const fertUnit = input.fertUnit;
    const unlimited = !!input.unlimited;
    const spendable = unlimited ? Infinity : (input.spendable == null ? 0 : input.spendable);
    let plants = desired;
    if (maxTiles != null) plants = Math.min(plants, maxTiles);
    if (plants < 0) plants = 0;

    if (remainingGift <= 0 && costKind !== 'purchase' && costKind !== 'unknown') {
      return {plantedNow: 0, giftUsed: 0, paidNow: 0, blocked: true, reason: 'Frölagret är slut och ingen giltig frökälla finns.'};
    }
    if (remainingGift <= 0 && costKind === 'unknown' && input.requireKnownOrOwned) {
      return {plantedNow: 0, giftUsed: 0, paidNow: 0, blocked: true, reason: input.blockReason || 'Ingen giltig frökälla eller mer lager.'};
    }

    const fertilizedTiles = Math.max(0, input.fertilizedTiles || 0);

    let affordable = plants;
    if (fertilizedTiles > 0 && !unlimited && fertUnit > 0
      && (remainingGift > 0 || paidPrice != null || costKind === 'unknown')) {
      // Tiles that still hold fertilizer only cost the seed.
      const limit = paidPrice == null && remainingGift > 0 ? Math.min(plants, remainingGift) : plants;
      const seedPrice = paidPrice || 0;
      const costOf = (n) => Math.max(0, n - remainingGift) * seedPrice + Math.max(0, n - fertilizedTiles) * fertUnit;
      let low = 0;
      let high = limit;
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        if (costOf(mid) <= spendable + 1e-9) low = mid;
        else high = mid - 1;
      }
      affordable = low;
    } else if (paidPrice == null && remainingGift > 0) {
      affordable = Math.min(plants, remainingGift);
      if (!unlimited && fertUnit != null && fertUnit > 0) affordable = Math.min(affordable, Math.floor(spendable / fertUnit));
    } else if (paidPrice != null) {
      const giftUse = Math.min(remainingGift, plants);
      const paidWanted = plants - giftUse;
      const unit = (paidPrice || 0) + (fertUnit || 0);
      const giftUnit = fertUnit || 0;
      let giftPlant = giftUse;
      if (!unlimited && giftUnit > 0) giftPlant = Math.min(giftPlant, Math.floor(spendable / giftUnit));
      const afterGift = unlimited ? Infinity : spendable - giftPlant * giftUnit;
      let paidPlant = paidWanted;
      if (!unlimited && unit > 0) paidPlant = Math.min(paidPlant, Math.floor(afterGift / unit));
      affordable = giftPlant + paidPlant;
    } else if (!unlimited && fertUnit != null && fertUnit > 0 && costKind === 'unknown') {
      affordable = Math.min(plants, Math.floor(spendable / fertUnit));
    } else if (costKind === 'free' || (paidPrice == null && remainingGift <= 0 && costKind !== 'unknown')) {
      affordable = 0;
    }

    if (affordable <= 0) {
      return {plantedNow: 0, giftUsed: 0, paidNow: 0, blocked: true, reason: null};
    }

    let plantedNow = affordable;
    let paidNow = 0;
    let giftUsed = 0;
    if (remainingGift >= plantedNow) {
      giftUsed = plantedNow;
    } else if (paidPrice != null) {
      giftUsed = remainingGift;
      paidNow = plantedNow - remainingGift;
    } else if (remainingGift > 0) {
      plantedNow = remainingGift;
      giftUsed = remainingGift;
    } else if (costKind === 'unknown') {
      plantedNow = affordable;
    } else {
      plantedNow = 0;
    }

    return {plantedNow, giftUsed, paidNow, blocked: plantedNow <= 0, reason: plantedNow <= 0 ? 'Ingen giltig frökälla eller mer lager.' : null};
  }

  function seasonOnDay(group, calendarDay) {
    const order = 'SUFW';
    const base = order.indexOf(group);
    const start = base < 0 ? 0 : base;
    const seasonIndex = Math.floor((calendarDay - 1) / 28);
    return order[(start + seasonIndex) % 4];
  }

  function survivesFarmDay(crop, group, calendarDay) {
    const season = seasonOnDay(group, calendarDay);
    if (crop.name === 'Cactus Fruit') return false;
    if (crop.name === 'Fiber' || crop.name === 'Qi Fruit') {
      return crop.seasons.includes(season) || season === 'W';
    }
    return crop.seasons.includes(season);
  }

  function scenarioStartDay(opts) {
    if (opts && opts.startDay != null) return opts.startDay;
    return (opts && opts.day) || 1;
  }

  function reportEndDay(crop, group, period, opts) {
    const location = (opts && opts.location) || 'farm';
    const startDay = scenarioStartDay(opts);
    if (opts && opts.horizonDays) return startDay + opts.horizonDays - 1;
    let last = 28;
    const seasonal = location === 'farm';
    if (period === 'continuous' || period === 'first') {
      const order = 'SUFW';
      let i = order.indexOf(group);
      if (i < 0) i = 0;
      for (let j = 1; j < 4; j++) {
        const next = order[(i + j) % 4];
        if (seasonal && !crop.seasons.includes(next)) break;
        last += 28;
      }
    }
    if (!seasonal && period === 'continuous') last = 112;
    return last;
  }

  function lastSeasonDay(crop, group, period, opts) {
    const location = (opts && opts.location) || 'farm';
    const day = (opts && opts.day) || 1;
    const reportEnd = reportEndDay(crop, group, period, opts);
    if (location !== 'farm') return reportEnd;
    let last = day - 1;
    for (let calendarDay = day; calendarDay <= reportEnd; calendarDay++) {
      if (!survivesFarmDay(crop, group, calendarDay)) break;
      last = calendarDay;
    }
    return last;
  }

  function canGrowHere(crop, group, location) {
    if (location === 'greenhouse' || location === 'island') {
      if (crop.name === 'Tea Leaves') return true;
      return true;
    }
    if (crop.name === 'Tea Leaves') return crop.seasons.includes(group);
    if (crop.name === 'Cactus Fruit') return false;
    if (crop.name === 'Fiber' || crop.name === 'Qi Fruit') {
      return crop.seasons.includes(group) || group === 'W';
    }
    return crop.seasons.includes(group);
  }

  function cannotGrowReason(crop) {
    return crop.name === 'Cactus Fruit'
      ? 'Cactus Fruit växer bara i växthus eller på Ginger Island.'
      : 'Grödan växer inte under vald säsong på gården.';
  }

  function speedIncrease(opts) {
    const fert = fertilizerDefs[opts.fertilizer || 'none'] || fertilizerDefs.none;
    let speed = fert.speed || 0;
    if (opts.profession10 === 'agriculturist' && (opts.farming || 0) >= 10) speed += 0.1;
    return speed;
  }

  function boostedGrowthDays(crop, opts) {
    if (!crop.phaseDays || !crop.growth) return crop.growth;
    const speed = speedIncrease(opts);
    if (!speed) return crop.growth;
    const phases = crop.phaseDays.slice();
    const total = phases.reduce((sum, n) => sum + n, 0);
    let daysToRemove = Math.ceil(total * speed);
    let tries = 0;
    while (daysToRemove > 0 && tries < 3) {
      for (let i = 0; i < phases.length; i++) {
        if ((i > 0 || phases[i] > 1) && phases[i] > 0) {
          phases[i] -= 1;
          daysToRemove -= 1;
        }
        if (daysToRemove <= 0) break;
      }
      tries += 1;
    }
    return phases.reduce((sum, n) => sum + n, 0);
  }

  function harvestOffsets(crop, group, day, period, opts) {
    const options = opts || {};
    const location = options.location || 'farm';
    const unavailable = !crop.growth || crop.name === 'Mixed Seeds';
    if (unavailable) return [];
    if (!canGrowHere(crop, group, location)) return [];
    const growth = options.growthDays || crop.growth;
    const last = lastSeasonDay(crop, group, period, {...options, day});
    const dates = [];
    if (location === 'farm' && !survivesFarmDay(crop, group, day)) return dates;
    if (crop.name === 'Tea Leaves') {
      const indoor = location === 'greenhouse';
      for (let t = crop.growth; day + t <= last; t++) {
        const calendar = day + t;
        const seasonDay = ((calendar - 1) % 28) + 1;
        const seasonCode = seasonOnDay(group, calendar);
        if (seasonDay >= 22 && (seasonCode !== 'W' || indoor)) {
          dates.push(t);
          if (period === 'first') break;
        }
      }
      return dates;
    }
    const step = crop.regrow || growth;
    for (let t = growth; day + t <= last; t += step) {
      const harvestDay = day + t;
      if (location === 'farm' && !survivesFarmDay(crop, group, harvestDay)) break;
      dates.push(t);
      if (period === 'first') break;
    }
    return dates;
  }

  function yieldPerHarvest(crop, outcome) {
    if (outcome === 'expected') {
      if (crop.expectedYield != null) return crop.expectedYield;
      if (crop.extraChance > 0) return crop.yieldCount + crop.extraChance / (1 - crop.extraChance);
    }
    return crop.yieldCount;
  }

  function shopOpen(from, opts) {
    const year = opts.year == null ? 1 : opts.year;
    const group = opts.group || 'S';
    const day = opts.day == null ? 1 : opts.day;
    if (from === 'craft') return false;
    if (from === 'y2') return year >= 2;
    if (from === 'y1s15') {
      if (year > 1) return true;
      if (group !== 'S') return true;
      return day >= 15;
    }
    return false;
  }

  function fertilizerOffer(opts) {
    const id = opts.fertilizer || 'none';
    const def = fertilizerDefs[id] || fertilizerDefs.none;
    if (def.kind === 'none') return {id: 'none', cost: 0, kind: 'none', available: true, note: ''};
    if (opts.fertilizerOwned) return {id, cost: 0, kind: 'owned', available: true, note: 'Gödsel från eget lager, kostnad 0 g.'};
    if (def.from === 'craft' || def.pierre == null) {
      return {id, cost: null, kind: 'unknown', available: true, note: def.label + ' har inget verifierat guldpris. Kostnaden räknas inte som gratis.'};
    }
    if (!shopOpen(def.from, opts)) {
      return {id, cost: null, kind: 'unavailable', available: false, note: def.label + ' säljs inte ännu vid valt år och datum.'};
    }
    let cost = def.pierre;
    let shop = 'pierre';
    const day = opts.day == null ? 1 : opts.day;
    if (def.oasis && [4, 11, 18, 25].includes(day) && def.oasis < cost) {
      cost = def.oasis;
      shop = 'oasis';
    }
    return {id, cost, kind: 'purchase', available: true, shop, note: def.label + ' ' + cost + ' g.'};
  }

  function fertilizerUnitCost(fert) {
    if (!fert.available) return 0;
    return fert.kind === 'unknown' ? null : (fert.cost || 0);
  }

  function fertilizerLevel(fert) {
    const def = fertilizerDefs[fert.id];
    return fert.available && def && def.kind === 'quality' ? def.level : 0;
  }

  // Only fertilizer sold from spring day 15 of year 1 can become buyable later in a plan.
  function laterFertilizerNote(fert, day, unit) {
    return fertilizerDefs[fert.id].label + ' säljs från vår dag 15 år 1. Planen köper gödseln från dag ' + day
      + ' för ' + unit + ' g/st. Tidigare sådd sker utan gödsel, och växttiden gäller första sådden.';
  }

  // Tracks which tiles still hold fertilizer between plantings of one plan.
  // Fertilizer lasts all season. Outdoors it is lost at a season change, except under a
  // planted crop that survives into the new season. Greenhouse and island keep it.
  function createFertilizedSoil(crop, group, opts) {
    const location = opts.location || 'farm';
    const seasonOf = (day) => Math.floor((day - 1) / 28);
    let tiles = 0;
    let planted = 0;
    let plantedOn = null;
    let harvestedOn = null;

    function remainingOn(day) {
      if (!tiles || location !== 'farm') return tiles;
      const from = seasonOf(plantedOn);
      const to = seasonOf(day);
      if (to <= from) return tiles;
      for (let season = from + 1; season <= to; season++) {
        const firstDay = season * 28 + 1;
        if (harvestedOn < firstDay || !survivesFarmDay(crop, group, firstDay)) return 0;
      }
      return Math.min(tiles, planted);
    }

    function on(day) {
      const fert = fertilizerOffer({...opts, group, day});
      const usable = !!fert.available && fert.id !== 'none';
      return {
        fert, usable, fertUnit: fertilizerUnitCost(fert), fertLevel: fertilizerLevel(fert),
        fertilizedTiles: usable ? remainingOn(day) : 0,
        growthDays: boostedGrowthDays(crop, fert.available ? opts : {...opts, fertilizer: 'none'})
      };
    }

    // Returns the number of tiles that need new fertilizer for this planting.
    function plant(day, count, harvestDay) {
      const state = on(day);
      const added = state.usable ? Math.max(0, count - state.fertilizedTiles) : 0;
      tiles = state.usable ? Math.max(state.fertilizedTiles, count) : 0;
      planted = count;
      plantedOn = day;
      harvestedOn = harvestDay;
      return added;
    }

    return {on, plant};
  }

  function allocatePlants(input) {
    const desired = input.desired == null ? 0 : input.desired;
    const maxTiles = input.maxTiles == null ? null : input.maxTiles;
    const capital = input.capital == null ? null : input.capital;
    const unitCost = input.unitCost;
    let plants = desired;
    if (maxTiles != null) plants = Math.min(plants, maxTiles);
    if (capital != null && unitCost != null && unitCost > 0) plants = Math.min(plants, Math.floor(capital / unitCost));
    if (plants < 0) plants = 0;
    let constraint = 'desired';
    const affordable = capital != null && unitCost != null && unitCost > 0 ? Math.floor(capital / unitCost) : null;
    if (affordable != null && affordable <= desired && (maxTiles == null || affordable <= maxTiles) && plants === affordable && affordable < desired) constraint = 'capital';
    else if (maxTiles != null && maxTiles <= desired && plants === maxTiles && maxTiles < desired) constraint = 'tiles';
    else if (plants === desired) constraint = 'desired';
    else if (affordable != null && plants === affordable) constraint = 'capital';
    else if (maxTiles != null && plants === maxTiles) constraint = 'tiles';
    const cost = unitCost == null ? null : plants * unitCost;
    const moneyLeft = capital == null || cost == null ? null : capital - cost;
    return {plants, cost, moneyLeft, constraint, desired, maxTiles, capital};
  }

  function qualityPrice(normal, tier) {
    if (tier === 'silver') return Math.floor(normal * 1.25);
    if (tier === 'gold') return Math.floor(normal * 1.5);
    if (tier === 'iridium') return normal * 2;
    return normal;
  }

  function applyTiller(price, crop, opts) {
    if (!crop.tiller || opts.profession5 !== 'tiller' || (opts.farming || 0) < 5) return price;
    return Math.floor(price * 1.1);
  }

  function farmingChances(level, fertLevel) {
    const gold = 0.2 * (level / 10) + 0.2 * fertLevel * ((level + 2) / 12) + 0.01;
    if (fertLevel >= 3) {
      const iridium = gold / 2;
      const pIridium = iridium;
      const pGold = (1 - pIridium) * gold;
      const pSilver = Math.max(0, 1 - pIridium - pGold);
      return {normal: 0, silver: pSilver, gold: pGold, iridium: pIridium};
    }
    const pGold = gold;
    const pSilver = (1 - pGold) * Math.min(0.75, 2 * gold);
    return {normal: Math.max(0, 1 - pGold - pSilver), silver: pSilver, gold: pGold, iridium: 0};
  }

  function forageChances(level, botanist) {
    if (botanist) return {normal: 0, silver: 0, gold: 0, iridium: 1};
    const pGold = level / 30;
    const pSilver = (1 - pGold) * (level / 15);
    return {normal: Math.max(0, 1 - pGold - pSilver), silver: pSilver, gold: pGold, iridium: 0};
  }

  function expectedQualityPrice(crop, opts, fertLevel) {
    if (!crop.qualityCrop) return applyTiller(crop.normal, crop, opts);
    const chances = crop.wild
      ? forageChances(opts.foraging || 0, opts.professionForage10 === 'botanist' && (opts.foraging || 0) >= 10)
      : farmingChances(Math.min(14, (opts.farming || 0) + (opts.farmingBuff || 0)), fertLevel);
    const raw = chances.normal * qualityPrice(crop.normal, 'normal')
      + chances.silver * qualityPrice(crop.normal, 'silver')
      + chances.gold * qualityPrice(crop.normal, 'gold')
      + chances.iridium * qualityPrice(crop.normal, 'iridium');
    return applyTiller(raw, crop, opts);
  }

  function unitRevenue(crop, opts, fertLevel, yieldCount) {
    const mode = opts.qualityMode || 'manual';
    const normalPrice = applyTiller(crop.normal, crop, opts);
    if (mode === 'normal' || !crop.qualityCrop) return yieldCount * normalPrice;
    if (mode === 'auto') {
      const first = expectedQualityPrice(crop, opts, fertLevel);
      const rest = Math.max(0, yieldCount - 1);
      if (multiYield.has(crop.name) || crop.yieldCount > 1) return first + rest * normalPrice;
      return yieldCount * first;
    }
    const quality = opts.quality == null ? 0 : opts.quality;
    const goldPrice = crop.goldGame == null ? normalPrice : applyTiller(crop.goldGame, crop, opts);
    const goldUnits = crop.goldGame == null ? 0 : yieldCount * (quality / 100);
    return (yieldCount - goldUnits) * normalPrice + goldUnits * goldPrice;
  }

  function defaultProfile() {
    return {
      group: 'all', day: 1, period: 'season', query: '', source: 'all',
      plants: 10, quality: 0, qualityMode: 'manual',
      capital: null, maxTiles: null, seedInventory: null, year: 1,
      farming: 0, farmingBuff: 0, foraging: 0,
      profession5: 'none', profession10: 'none', professionForage10: 'none',
      fertilizer: 'none', fertilizerOwned: false,
      location: 'farm', horizonDays: null,
      sellMethod: 'direct', reinvest: true
    };
  }

  function normalizeProfile(input) {
    const profile = Object.assign(defaultProfile(), input || {});
    if (profile.capital === '' || profile.capital == null) profile.capital = null;
    else profile.capital = Number(profile.capital);
    if (profile.maxTiles === '' || profile.maxTiles == null) profile.maxTiles = null;
    else profile.maxTiles = Number(profile.maxTiles);
    if (profile.horizonDays === '' || profile.horizonDays == null) profile.horizonDays = null;
    else profile.horizonDays = Number(profile.horizonDays);
    if (profile.seedInventory === '' || profile.seedInventory == null) profile.seedInventory = null;
    else profile.seedInventory = Number(profile.seedInventory);
    if (profile.sellMethod !== 'shipping') profile.sellMethod = 'direct';
    profile.reinvest = profile.reinvest !== false && profile.reinvest !== 'false' && profile.reinvest !== 'off';
    return profile;
  }

  function calculate(crop, opts) {
    const group = opts.group || crop.seasons[0];
    const day = opts.day == null ? 1 : opts.day;
    const period = opts.period || 'season';
    const desired = opts.desired != null ? opts.desired : (opts.plants == null ? 1 : opts.plants);
    const quality = opts.quality == null ? 0 : opts.quality;
    const outcome = opts.outcome || 'base';
    const location = opts.location || 'farm';
    const offer = selectSeedOffer(crop, {...opts, day, group});
    const ownedSeeds = ownedSeedCount(crop, opts);
  const deferEggPurchase = crop.name === 'Strawberry' && offer.shop === 'egg' && offer.costKind === 'purchase' && !ownedSeeds && day < STRAWBERRY_EGG_DAY;
    const plantDay = deferEggPurchase ? STRAWBERRY_EGG_DAY : day;
    const soil = createFertilizedSoil(crop, group, opts);
    const {fert, fertUnit, growthDays} = soil.on(plantDay);
    const fertUsable = !!fert.available;
    const seedUnit = offer.costKind === 'purchase' ? offer.seed : offer.costKind === 'free' ? 0 : null;
    const unitCost = seedUnit == null || fertUnit == null ? null : seedUnit + fertUnit;
    const planned = harvestOffsets(crop, group, plantDay, period, {...opts, location, day: plantDay, startDay: day, growthDays});
    const missedEgg = eggPurchaseMissed(crop, {...opts, day, group}, ownedSeeds);
    const acquire = canAcquireSeeds(crop, {...opts, day, group}, ownedSeeds);
    const plantingViable = planned.length > 0 && canGrowHere(crop, group, location) && crop.growth && crop.name !== 'Mixed Seeds' && !missedEgg && acquire.ok;
    const useBudget = opts.capital != null || opts.maxTiles != null || opts.desired != null;
    const suggested = plantingViable && useBudget
      ? allocatePlants({capital: opts.capital, unitCost: unitCost == null ? seedUnit : unitCost, maxTiles: opts.maxTiles, desired})
      : {plants: desired, cost: unitCost == null ? null : desired * unitCost, moneyLeft: opts.capital, constraint: 'desired'};
    const budgetPlants = plantingViable ? suggested.plants : 0;
    const perHarvest = yieldPerHarvest(crop, outcome);
    const paidPrice = offer.costKind === 'purchase' ? offer.seed : null;
    const giftAtStart = offer.giftSeeds || 0;
    let remainingGift = giftAtStart;
    const dates = [];
    let plantsPlanted = 0;
    let plantsActual = 0;
    let unitsGuaranteed = 0;
    let units = 0;
    let revenue = 0;
    let costTotal = 0;
    let fertCost = 0;
    let seedPurchases = 0;
    let usedPaid = false;
    let usedFree = false;
    let revenueKnown = true;
    let firstCycleCost = 0;
    let laterFert = null;
    let cycleDay = plantDay;
    let cycleOffsets = plantingViable && budgetPlants > 0 ? planned : [];
    for (let i = 0; cycleOffsets.length; i++) {
      const cycleSoil = soil.on(cycleDay);
      let plantedNow = budgetPlants;
      let paidNow = 0;
      if (remainingGift >= plantedNow) {
        remainingGift -= plantedNow;
        usedFree = true;
      } else if (paidPrice != null) {
        paidNow = plantedNow - remainingGift;
        if (remainingGift) usedFree = true;
        remainingGift = 0;
        usedPaid = true;
      } else if (offer.costKind === 'unknown') {
        plantedNow = budgetPlants;
      } else if (remainingGift > 0) {
        plantedNow = remainingGift;
        remainingGift = 0;
        usedFree = true;
      } else {
        break;
      }
      if (plantedNow <= 0) break;
      const harvestDay = cycleDay + cycleOffsets[crop.regrow ? cycleOffsets.length - 1 : 0];
      const newFertilizer = soil.plant(cycleDay, plantedNow, harvestDay);
      if (!crop.regrow) dates.push(harvestDay - plantDay);
      else planned.forEach((t) => dates.push(t));
      if (i === 0) {
        plantsPlanted = plantedNow;
        const seedSpend = paidNow * (paidPrice || 0);
        const fertSpend = fertUnit != null ? fertUnit * plantedNow : 0;
        firstCycleCost = seedSpend + fertSpend;
      }
      plantsActual = Math.max(plantsActual, plantedNow);
      const harvestCount = crop.regrow ? planned.length : 1;
      unitsGuaranteed += harvestCount * crop.yieldCount * plantedNow;
      const cycleUnits = harvestCount * perHarvest * plantedNow;
      units += cycleUnits;
      if (revenueKnown) {
        if (crop.regrow) {
          revenue += plantedNow * planned.length * unitRevenue(crop, {...opts, quality}, cycleSoil.fertLevel, perHarvest);
        } else {
          revenue += plantedNow * unitRevenue(crop, {...opts, quality}, cycleSoil.fertLevel, perHarvest);
        }
      }
      costTotal += paidNow * paidPrice;
      if (cycleSoil.fertUnit != null) {
        fertCost += cycleSoil.fertUnit * newFertilizer;
        if (!laterFert && newFertilizer > 0 && cycleSoil.fertUnit > 0) laterFert = {day: cycleDay, unit: cycleSoil.fertUnit};
      } else revenueKnown = false;
      seedPurchases += 1;
      if (crop.regrow || period === 'first') break;
      cycleDay = harvestDay;
      cycleOffsets = harvestOffsets(crop, group, cycleDay, period, {...opts, location, day: cycleDay, startDay: day, growthDays: soil.on(cycleDay).growthDays});
    }
    const boughtLater = !fertUsable && laterFert;
    const harvests = dates.length;
    const calendarDays = dates.map((t) => plantDay + t);
    const mode = opts.qualityMode || 'manual';
    const goldUnits = mode === 'manual' && crop.goldGame != null ? units * (quality / 100) : 0;
    const normalUnits = units - goldUnits;
    const plants = harvests ? (plantsPlanted || plantsActual) : 0;
    let cost = null;
    let costKind = offer.costKind;
    if (!harvests) revenue = null;
    else if (!revenueKnown) revenue = null;
    if (harvests && (offer.costKind === 'unknown' || (fertUnit == null && fert.kind === 'unknown'))) cost = null;
    else if (harvests) cost = costTotal + fertCost;
    if (harvests && usedFree && !usedPaid) costKind = 'free';
    else if (harvests && usedPaid) costKind = 'purchase';
    const cash = revenue == null || cost == null ? null : revenue - cost;
    const roi = cost > 0 && cash != null ? cash / cost * 100 : null;
    let horizon;
    if (opts.horizonDays) horizon = opts.horizonDays;
    else if (period === 'first') horizon = dates[0] || growthDays || crop.growth;
    else if (period === 'season') horizon = 29 - day;
    else horizon = lastSeasonDay(crop, group, period, {...opts, day, location}) - day + 1;
    const daily = cash == null ? null : cash / horizon;
    let skipReason = null;
    if (!crop.growth || crop.name === 'Mixed Seeds') skipReason = 'Ingen definierad skörd för den här grödan.';
    else if (!canGrowHere(crop, group, location)) skipReason = cannotGrowReason(crop);
    else if (!plantingViable) skipReason = missedEgg
      ? eggMissedReason(group)
      : (!acquire.ok && acquire.reason)
        ? acquire.reason
        : 'Hinner inte skördas före periodens slut.';
    else if (harvests === 0 && budgetPlants === 0 && opts.capital != null && unitCost != null && unitCost > 0 && opts.capital < unitCost) {
      skipReason = 'Otillräckligt kapital för minsta planteringsköp.';
    } else if (harvests === 0) skipReason = 'Inga plantor ryms inom kapital, rutor eller önskat antal.';
    const capitalSnapshot = opts.capital;
    const unknownFertCost = harvests > 0 && fertUnit == null;
    const initialCost = unknownFertCost ? null : (plantingViable && harvests ? firstCycleCost : 0);
    const moneyLeft = capitalSnapshot == null || initialCost == null
      ? null
      : (plantingViable && harvests ? capitalSnapshot - initialCost : capitalSnapshot);
    let constraint = plantingViable ? suggested.constraint : null;
    if (plantingViable && harvests > 0 && plantsPlanted < desired) {
      if (plantsPlanted === suggested.plants && (suggested.constraint === 'tiles' || suggested.constraint === 'capital')) {
        constraint = suggested.constraint;
      } else if (giftAtStart > 0 && plantsPlanted <= giftAtStart) {
        const seedLimited = paidPrice == null || plantsPlanted < budgetPlants;
        if (seedLimited) constraint = 'inventory';
      }
    }
    return {
      ...crop,
      group, harvests, units, unitsGuaranteed, normalUnits, goldUnits, plants, desired, plantsPlanted: plantsPlanted || plants, quality, outcome,
      cost, revenue, cash, roi, daily, horizon, dates, calendarDays, seedPurchases, plantDay,
      seed: costKind === 'free' ? 0 : offer.seed, shop: costKind === 'free' ? 'reward' : offer.shop, costKind, offerNote: [offer.offerNote, boughtLater ? laterFertilizerNote(fert, laterFert.day, laterFert.unit) : fert.note].filter(Boolean).join(' '),
      limitations: offer.limitations, action: crop.name,
      yieldUsed: perHarvest, growthDays: growthDays || crop.growth, location,
      constraint, moneyLeft, initialCost,
      suggestedPlants: plantingViable ? suggested.plants : 0, ownedSeeds, capitalSnapshot,
      skipReason, qualityMode: mode, qualityEstimated: mode === 'auto',
      fertilizer: fertUsable || boughtLater ? fert.id : 'none', fertilizerCost: unknownFertCost ? null : fertCost
    };
  }

  return {
    GAME_VERSION, CHECKED_ON, crops, sourceDefs, sourceMap, sourceNotes, seedWiki,
    cropByName, selectSeedOffer, harvestOffsets, calculate, purchaseShops, ownedSeedCount,
    allocatePlants, fertilizerDefs, fertilizerOffer, defaultProfile, normalizeProfile,
    boostedGrowthDays, lastSeasonDay, reportEndDay, canGrowHere, cannotGrowReason, yieldPerHarvest, unitRevenue,
    eggShopOpen, eggPurchaseMissed, eggMissedReason, firstPlantDay, canAcquireSeeds, planCyclePlanting,
    year2ShopSeedLocked, createFertilizedSoil, fertilizerUnitCost, laterFertilizerNote
  };
});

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

  function selectSeedOffer(crop, opts) {
    const source = opts.source || 'all';
    const shops = markedShops(opts);
    const notes = [];
    if (offerLimits[crop.name]) notes.push(offerLimits[crop.name]);
    const giftSeeds = crop.name === 'Parsnip' && source === 'reward'
      ? (opts.freeSeedInventory == null ? STARTING_PARSNIP_SEEDS : opts.freeSeedInventory)
      : 0;
    let best = null;
    for (const shop of shops) {
      const price = crop.offers[shop];
      if (price == null) continue;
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
    if (giftSeeds) {
      return {costKind: 'free', seed: 0, shop: 'reward', giftSeeds, offerNote: offerLimits.ParsnipReward, limitations: notes};
    }
    if (source === 'cart' || (source === 'all' && crop.sources.includes('cart'))) {
      notes.push('Traveling Cart har rörligt pris och lager.');
    }
    notes.push('Inget verifierat guldköp bland valda källor. Okänd kostnad räknas inte som gratis.');
    return {costKind: 'unknown', seed: null, shop: source === 'all' ? null : source, offerNote: notes.join(' '), limitations: notes};
  }

  function lastSeasonDay(crop, group, period) {
    let last = 28;
    if (period === 'continuous' || period === 'first') {
      const order = 'SUFW';
      let i = order.indexOf(group);
      if (i < 0) i = 0;
      for (let j = 1; j < 4; j++) {
        const next = order[(i + j) % 4];
        if (!crop.seasons.includes(next)) break;
        last += 28;
      }
    }
    return last;
  }

  function harvestOffsets(crop, group, day, period) {
    const unavailable = !crop.growth || crop.name === 'Mixed Seeds' || /^(Spring|Summer|Fall|Winter) Seeds$/.test(crop.name);
    if (unavailable) return [];
    const last = lastSeasonDay(crop, group, period);
    const dates = [];
    if (crop.name === 'Tea Leaves') {
      for (let t = crop.growth; day + t <= last; t++) {
        if ((((day + t - 1) % 28) + 1) >= 22) {
          dates.push(t);
          if (period === 'first') break;
        }
      }
      return dates;
    }
    const step = crop.regrow || crop.growth;
    for (let t = crop.growth; day + t <= last; t += step) {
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

  function calculate(crop, opts) {
    const group = opts.group || crop.seasons[0];
    const day = opts.day == null ? 1 : opts.day;
    const period = opts.period || 'season';
    const plants = opts.plants == null ? 1 : opts.plants;
    const quality = opts.quality == null ? 0 : opts.quality;
    const outcome = opts.outcome || 'base';
    const offer = selectSeedOffer(crop, opts);
    const plantDay = crop.name === 'Strawberry' && offer.shop === 'egg' && !opts.existingInventory
      ? Math.max(day, STRAWBERRY_EGG_DAY)
      : day;
    const planned = harvestOffsets(crop, group, plantDay, period);
    const perHarvest = yieldPerHarvest(crop, outcome);
    const paidPrice = offer.costKind === 'purchase' ? offer.seed : null;
    let remainingGift = offer.giftSeeds || 0;
    const dates = [];
    let plantsPlanted = 0;
    let unitsGuaranteed = 0;
    let units = 0;
    let costTotal = 0;
    let seedPurchases = 0;
    let usedPaid = false;
    let usedFree = false;
    const cycles = crop.regrow ? (planned.length ? 1 : 0) : planned.length;
    for (let i = 0; i < cycles; i++) {
      let plantedNow = plants;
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
        plantedNow = plants;
      } else if (remainingGift > 0) {
        plantedNow = remainingGift;
        remainingGift = 0;
        usedFree = true;
      } else {
        break;
      }
      if (!crop.regrow) dates.push(planned[i]);
      else planned.forEach((t) => dates.push(t));
      if (i === 0) plantsPlanted = plantedNow;
      const harvestCount = crop.regrow ? planned.length : 1;
      unitsGuaranteed += harvestCount * crop.yieldCount * plantedNow;
      units += harvestCount * perHarvest * plantedNow;
      costTotal += paidNow * paidPrice;
      seedPurchases += 1;
    }
    const harvests = dates.length;
    const calendarDays = dates.map((t) => plantDay + t);
    const goldUnits = crop.goldGame == null ? 0 : units * (quality / 100);
    const normalUnits = units - goldUnits;
    const revenue = harvests ? normalUnits * crop.normal + goldUnits * (crop.goldGame == null ? crop.normal : crop.goldGame) : null;
    let cost = null;
    let costKind = offer.costKind;
    if (harvests && offer.costKind === 'unknown') cost = null;
    else if (harvests) cost = costTotal;
    if (harvests && usedFree && !usedPaid) costKind = 'free';
    else if (harvests && usedPaid) costKind = 'purchase';
    const cash = revenue == null || cost == null ? null : revenue - cost;
    const roi = cost > 0 && cash != null ? cash / cost * 100 : null;
    let horizon;
    if (period === 'first') horizon = dates[0] || crop.growth;
    else if (period === 'season') horizon = 29 - day;
    else horizon = lastSeasonDay(crop, group, period) - day + 1;
    const daily = cash == null ? null : cash / horizon;
    return {
      ...crop,
      group, harvests, units, unitsGuaranteed, normalUnits, goldUnits, plants, plantsPlanted: plantsPlanted || plants, quality, outcome,
      cost, revenue, cash, roi, daily, horizon, dates, calendarDays, seedPurchases, plantDay,
      seed: costKind === 'free' ? 0 : offer.seed, shop: costKind === 'free' ? 'reward' : offer.shop, costKind, offerNote: offer.offerNote,
      limitations: offer.limitations, action: crop.name,
      yieldUsed: perHarvest
    };
  }

  return {
    GAME_VERSION, CHECKED_ON, crops, sourceDefs, sourceMap, sourceNotes, seedWiki,
    cropByName, selectSeedOffer, harvestOffsets, calculate, purchaseShops
  };
});

'use strict';

const {describe, it} = require('node:test');
const assert = require('node:assert/strict');
const Economy = require('../web/economy.js');

function crop(name) {
  const found = Economy.crops.find((c) => c.name === name);
  assert.ok(found, 'saknad gröda: ' + name);
  return found;
}

function calc(name, opts) {
  return Economy.calculate(crop(name), opts);
}

describe('T1 Parsnip seed offers', () => {
  const base = {group: 'S', day: 1, period: 'first', plants: 100, quality: 0};

  it('Pierre costs 2000, net 1500, ROI 75%', () => {
    const r = calc('Parsnip', {...base, shops: ['pierre']});
    assert.equal(r.seed, 20);
    assert.equal(r.shop, 'pierre');
    assert.equal(r.costKind, 'purchase');
    assert.equal(r.cost, 2000);
    assert.equal(r.cash, 1500);
    assert.equal(r.roi, 75);
    assert.equal(r.revenue, 3500);
  });

  it('Joja only costs 2500, net 1000, ROI 40%', () => {
    const r = calc('Parsnip', {...base, shops: ['joja']});
    assert.equal(r.seed, 25);
    assert.equal(r.shop, 'joja');
    assert.equal(r.cost, 2500);
    assert.equal(r.cash, 1000);
    assert.equal(r.roi, 40);
  });

  it('both shops selected picks Pierre', () => {
    const r = calc('Parsnip', {...base, shops: ['pierre', 'joja']});
    assert.equal(r.shop, 'pierre');
    assert.equal(r.seed, 20);
    assert.equal(r.cost, 2000);
    assert.equal(r.roi, 75);
  });

  it('source filter joja uses Joja price', () => {
    const r = calc('Parsnip', {...base, source: 'joja'});
    assert.equal(r.seed, 25);
    assert.equal(r.cost, 2500);
  });
});

describe('T2 Parsnip last plant days', () => {
  it('plant day 24 harvests on day 28', () => {
    const r = calc('Parsnip', {group: 'S', day: 24, period: 'season', plants: 1, quality: 0, shops: ['pierre']});
    assert.equal(r.harvests, 1);
    assert.deepEqual(r.calendarDays, [28]);
  });

  it('plant day 25 has no harvest and no auto-replant', () => {
    const r = calc('Parsnip', {group: 'S', day: 25, period: 'season', plants: 1, quality: 0, shops: ['pierre']});
    assert.equal(r.harvests, 0);
    assert.deepEqual(r.dates, []);
    assert.equal(r.cost, null);
    assert.equal(r.cash, null);
    assert.equal(r.roi, null);
  });
});

describe('T3 Blueberry regrowth', () => {
  it('four harvests, twelve berries, one seed cost', () => {
    const r = calc('Blueberry', {group: 'U', day: 1, period: 'season', plants: 1, quality: 0, shops: ['pierre']});
    assert.deepEqual(r.calendarDays, [14, 18, 22, 26]);
    assert.equal(r.harvests, 4);
    assert.equal(r.units, 12);
    assert.equal(r.cost, 80);
    assert.equal(r.seedPurchases, 1);
  });

  it('unknown cost is not treated as free', () => {
    const r = calc('Ancient Fruit', {group: 'S', day: 1, period: 'continuous', plants: 1, quality: 0, source: 'all'});
    assert.equal(r.costKind, 'unknown');
    assert.equal(r.cost, null);
    assert.equal(r.cash, null);
    assert.equal(r.roi, null);
    assert.ok(r.harvests > 0);
    assert.ok(r.revenue > 0);
  });
});

describe('harvest rules', () => {
  it('season harvest on day 28 is allowed', () => {
    const r = calc('Parsnip', {group: 'S', day: 24, period: 'season', plants: 1, quality: 0, shops: ['pierre']});
    assert.equal(r.calendarDays.at(-1), 28);
  });

  it('first harvest period is separate from whole season', () => {
    const first = calc('Parsnip', {group: 'S', day: 1, period: 'first', plants: 10, quality: 0, shops: ['pierre']});
    const season = calc('Parsnip', {group: 'S', day: 1, period: 'season', plants: 10, quality: 0, shops: ['pierre']});
    assert.equal(first.harvests, 1);
    assert.equal(season.harvests, 6);
    assert.deepEqual(season.calendarDays, [5, 9, 13, 17, 21, 25]);
    assert.equal(first.cost, 200);
    assert.equal(season.cost, 1200);
  });

  it('Ancient Fruit planted Spring 1 first harvests Summer 1, not during Spring season view', () => {
    const season = calc('Ancient Fruit', {group: 'S', day: 1, period: 'season', plants: 1, quality: 0});
    const first = calc('Ancient Fruit', {group: 'S', day: 1, period: 'first', plants: 1, quality: 0});
    const cont = calc('Ancient Fruit', {group: 'S', day: 1, period: 'continuous', plants: 1, quality: 0});
    assert.equal(season.harvests, 0);
    assert.equal(first.harvests, 1);
    assert.equal(first.dates[0], 28);
    assert.ok(cont.harvests >= 1);
    assert.equal(cont.dates[0], 28);
  });

  it('does not plant a crop that cannot mature', () => {
    const r = calc('Cauliflower', {group: 'S', day: 17, period: 'season', plants: 1, quality: 0, shops: ['pierre']});
    assert.equal(r.harvests, 0);
  });
});

describe('cost kinds and ROI', () => {
  it('undefined ROI is null when cost is unknown or zero purchase', () => {
    const fiber = calc('Fiber', {group: 'S', day: 1, period: 'season', plants: 1, quality: 0});
    assert.equal(fiber.costKind, 'unknown');
    assert.equal(fiber.roi, null);
    assert.equal(fiber.cash, null);
  });

  it('reward filter can mark limited free Parsnip stock', () => {
    const r = calc('Parsnip', {group: 'S', day: 1, period: 'first', plants: 10, quality: 0, source: 'reward'});
    assert.equal(r.costKind, 'free');
    assert.equal(r.cost, 0);
    assert.equal(r.cash, 350);
    assert.equal(r.roi, null);
    assert.match(r.offerNote, /begräns/i);
  });

  it('Sunflower with all shops picks cheaper Joja price', () => {
    const r = calc('Sunflower', {group: 'U', day: 1, period: 'first', plants: 1, quality: 0, source: 'all'});
    assert.equal(r.shop, 'joja');
    assert.equal(r.seed, 125);
  });

  it('Blueberry is not sold at Joja', () => {
    const r = calc('Blueberry', {group: 'U', day: 1, period: 'season', plants: 1, quality: 0, shops: ['joja']});
    assert.equal(r.costKind, 'unknown');
    assert.equal(r.cost, null);
  });

  it('Traveling Cart variable price stays unknown', () => {
    const r = calc('Coffee Bean', {group: 'U', day: 1, period: 'season', plants: 1, quality: 0, source: 'cart'});
    assert.equal(r.costKind, 'unknown');
    assert.equal(r.cost, null);
  });
});

describe('base versus expected yield', () => {
  it('T3 uses guaranteed base yield, extras stay separate', () => {
    const base = calc('Blueberry', {group: 'U', day: 1, period: 'season', plants: 1, quality: 0, shops: ['pierre'], outcome: 'base'});
    const expected = calc('Blueberry', {group: 'U', day: 1, period: 'season', plants: 1, quality: 0, shops: ['pierre'], outcome: 'expected'});
    assert.equal(base.units, 12);
    assert.ok(expected.units > 12);
    assert.equal(base.outcome, 'base');
    assert.equal(expected.outcome, 'expected');
    assert.equal(base.unitsGuaranteed, 12);
  });

  it('Potato guaranteed yield is 1, expected includes verified extra chance', () => {
    const base = calc('Potato', {group: 'S', day: 1, period: 'first', plants: 1, quality: 0, shops: ['pierre'], outcome: 'base'});
    const expected = calc('Potato', {group: 'S', day: 1, period: 'first', plants: 1, quality: 0, shops: ['pierre'], outcome: 'expected'});
    assert.equal(base.units, 1);
    assert.equal(expected.units, 1.25);
  });

  it('Fiber guaranteed yield is the minimum 4', () => {
    const r = calc('Fiber', {group: 'S', day: 1, period: 'first', plants: 1, quality: 0, outcome: 'base'});
    assert.equal(r.yieldCount, 4);
    assert.equal(r.units, 4);
  });
});

describe('quality rounding', () => {
  it('gold sell price is floor of 1.5 times normal', () => {
    assert.equal(crop('Parsnip').goldGame, 52);
    const r = calc('Parsnip', {group: 'S', day: 1, period: 'first', plants: 10, quality: 100, shops: ['pierre']});
    assert.equal(r.revenue, 520);
  });
});

describe('limitations', () => {
  it('Strawberry notes Egg Festival purchase day', () => {
    const r = calc('Strawberry', {group: 'S', day: 1, period: 'season', plants: 1, quality: 0, source: 'all'});
    assert.equal(r.seed, 100);
    assert.match(r.offerNote, /Egg Festival|dag 13/i);
  });
});

describe('Strawberry Egg Festival availability', () => {
  it('Egg Festival purchase from Spring 1 plants on day 13', () => {
    const r = calc('Strawberry', {group: 'S', day: 1, period: 'season', plants: 15, quality: 0, source: 'egg'});
    assert.equal(r.plantDay, 13);
    assert.deepEqual(r.calendarDays, [21, 25]);
    assert.equal(r.harvests, 2);
    assert.equal(r.cost, 1500);
    assert.equal(r.cash, 2100);
    assert.equal(r.roi, 140);
    assert.equal(r.revenue, 3600);
  });

  it('existing seed inventory allows planting before Spring 13', () => {
    const r = calc('Strawberry', {
      group: 'S', day: 1, period: 'season', plants: 15, quality: 0,
      source: 'egg', existingInventory: true
    });
    assert.equal(r.plantDay, 1);
    assert.deepEqual(r.calendarDays, [9, 13, 17, 21, 25]);
    assert.equal(r.harvests, 5);
  });
});

describe('limited Parsnip starting gift', () => {
  it('reward-only season stops after the 15 free seeds are used', () => {
    const r = calc('Parsnip', {group: 'S', day: 1, period: 'season', plants: 15, quality: 0, source: 'reward'});
    assert.equal(r.costKind, 'free');
    assert.equal(r.harvests, 1);
    assert.deepEqual(r.calendarDays, [5]);
    assert.equal(r.plantsPlanted, 15);
    assert.equal(r.cost, 0);
    assert.equal(r.cash, 525);
    assert.equal(r.roi, null);
    assert.equal(r.seedPurchases, 1);
  });

  it('later cycles buy from Pierre when a paid source is available', () => {
    const r = calc('Parsnip', {
      group: 'S', day: 1, period: 'season', plants: 15, quality: 0,
      source: 'reward', shops: ['pierre']
    });
    assert.equal(r.harvests, 6);
    assert.deepEqual(r.calendarDays, [5, 9, 13, 17, 21, 25]);
    assert.equal(r.cost, 1500);
    assert.equal(r.revenue, 3150);
    assert.equal(r.cash, 1650);
    assert.equal(Math.round(r.roi * 1e9) / 1e9, 110);
    assert.equal(r.seedPurchases, 6);
  });
});

describe('T4 starting capital and tiles', () => {
  it('4000g, 20g seed, max 20 tiles, desired 200 buys 20 and leaves 3600g', () => {
    const plan = Economy.allocatePlants({capital: 4000, unitCost: 20, maxTiles: 20, desired: 200});
    assert.equal(plan.plants, 20);
    assert.equal(plan.cost, 400);
    assert.equal(plan.moneyLeft, 3600);
    assert.equal(plan.constraint, 'tiles');
    const r = calc('Parsnip', {
      group: 'S', day: 1, period: 'first', plants: 200, quality: 0, shops: ['pierre'],
      capital: 4000, maxTiles: 20, desired: 200
    });
    assert.equal(r.plants, 20);
    assert.equal(r.cost, 400);
    assert.equal(r.moneyLeft, 3600);
    assert.equal(r.constraint, 'tiles');
    assert.equal(r.cash, 300);
  });

  it('190g buys 9 and leaves 10g', () => {
    const plan = Economy.allocatePlants({capital: 190, unitCost: 20, maxTiles: 20, desired: 200});
    assert.equal(plan.plants, 9);
    assert.equal(plan.cost, 180);
    assert.equal(plan.moneyLeft, 10);
    assert.equal(plan.constraint, 'capital');
  });

  it('desired 5 with the same budget buys 5', () => {
    const plan = Economy.allocatePlants({capital: 4000, unitCost: 20, maxTiles: 20, desired: 5});
    assert.equal(plan.plants, 5);
    assert.equal(plan.cost, 100);
    assert.equal(plan.moneyLeft, 3900);
    assert.equal(plan.constraint, 'desired');
  });
});

describe('Speed-Gro and extra harvests', () => {
  it('Parsnip on day 25 still misses, but Speed-Gro harvests on day 28', () => {
    const base = calc('Parsnip', {group: 'S', day: 25, period: 'season', plants: 1, quality: 0, shops: ['pierre']});
    const boosted = calc('Parsnip', {
      group: 'S', day: 25, period: 'season', plants: 1, quality: 0, shops: ['pierre'],
      fertilizer: 'speed', fertilizerOwned: true, year: 1
    });
    assert.equal(base.harvests, 0);
    assert.match(base.skipReason, /hinner inte/i);
    assert.equal(boosted.growthDays, 3);
    assert.equal(boosted.harvests, 1);
    assert.deepEqual(boosted.calendarDays, [28]);
  });

  it('Cauliflower on day 17 misses, Speed-Gro adds the missed harvest', () => {
    const base = calc('Cauliflower', {group: 'S', day: 17, period: 'season', plants: 1, quality: 0, shops: ['pierre']});
    const boosted = calc('Cauliflower', {
      group: 'S', day: 17, period: 'season', plants: 1, quality: 0, shops: ['pierre'],
      fertilizer: 'speed', fertilizerOwned: true
    });
    assert.equal(base.harvests, 0);
    assert.equal(boosted.growthDays, 10);
    assert.equal(boosted.harvests, 1);
    assert.deepEqual(boosted.calendarDays, [27]);
  });

  it('Speed-Gro does not shorten Blueberry regrowth, and can add a day-28 harvest', () => {
    const base = calc('Blueberry', {group: 'U', day: 1, period: 'season', plants: 1, quality: 0, shops: ['pierre']});
    const boosted = calc('Blueberry', {
      group: 'U', day: 1, period: 'season', plants: 1, quality: 0, shops: ['pierre'],
      fertilizer: 'speed', fertilizerOwned: true
    });
    assert.deepEqual(base.calendarDays, [14, 18, 22, 26]);
    assert.equal(boosted.growthDays, 11);
    assert.deepEqual(boosted.calendarDays, [12, 16, 20, 24, 28]);
    assert.equal(boosted.harvests, 5);
  });
});

describe('quality, tiller and forage', () => {
  it('Tiller raises Parsnip normal price from 35g to 38g', () => {
    const r = calc('Parsnip', {
      group: 'S', day: 1, period: 'first', plants: 10, quality: 0, shops: ['pierre'],
      farming: 5, profession5: 'tiller', qualityMode: 'normal'
    });
    assert.equal(r.revenue, 380);
    assert.equal(r.cash, 180);
  });

  it('Coffee Bean does not get the Tiller bonus', () => {
    const plain = calc('Coffee Bean', {group: 'S', day: 1, period: 'first', plants: 1, quality: 0, source: 'replant', qualityMode: 'normal'});
    const tiller = calc('Coffee Bean', {
      group: 'S', day: 1, period: 'first', plants: 1, quality: 0, source: 'replant',
      farming: 5, profession5: 'tiller', qualityMode: 'normal'
    });
    assert.equal(plain.revenue, tiller.revenue);
  });

  it('automatic quality is an expected value, not a guaranteed drop', () => {
    const r = calc('Parsnip', {
      group: 'S', day: 1, period: 'first', plants: 1, shops: ['pierre'],
      farming: 0, qualityMode: 'auto'
    });
    assert.equal(r.qualityEstimated, true);
    assert.ok(r.revenue > 35);
    assert.ok(r.revenue < 36);
  });

  it('Botanist makes wild seed crops iridium in automatic mode', () => {
    const r = calc('Spring Seeds', {
      group: 'S', day: 1, period: 'first', plants: 1,
      foraging: 10, professionForage10: 'botanist', qualityMode: 'auto'
    });
    assert.equal(r.revenue, 70);
  });
});

describe('farm, greenhouse and island seasons', () => {
  it('farm winter cannot grow Parsnip and says why', () => {
    const r = calc('Parsnip', {group: 'W', day: 1, period: 'season', plants: 1, quality: 0, shops: ['pierre'], location: 'farm'});
    assert.equal(r.harvests, 0);
    assert.match(r.skipReason, /säsong/i);
  });

  it('greenhouse grows Parsnip in winter', () => {
    const r = calc('Parsnip', {
      group: 'W', day: 1, period: 'season', plants: 1, quality: 0, shops: ['pierre'],
      location: 'greenhouse', horizonDays: 28
    });
    assert.equal(r.harvests, 6);
    assert.equal(r.skipReason, null);
  });

  it('Ginger Island grows Parsnip outside spring', () => {
    const r = calc('Parsnip', {
      group: 'U', day: 1, period: 'season', plants: 1, quality: 0, shops: ['pierre'],
      location: 'island', horizonDays: 8
    });
    assert.ok(r.harvests >= 1);
    assert.equal(r.calendarDays[0], 5);
  });
});

describe('player profile defaults', () => {
  it('reset returns the documented starting profile', () => {
    const profile = Economy.defaultProfile();
    assert.equal(profile.plants, 10);
    assert.equal(profile.qualityMode, 'manual');
    assert.equal(profile.location, 'farm');
    assert.equal(profile.capital, null);
    assert.equal(profile.maxTiles, null);
    const reset = Economy.normalizeProfile({plants: 99, location: 'greenhouse', capital: 4000});
    assert.equal(reset.plants, 99);
    assert.equal(Economy.defaultProfile().plants, 10);
  });
});

describe('review: revenue and limited inventory', () => {
  it('reward Parsnip season uses actual harvested plants for revenue, not desired 20', () => {
    const r = calc('Parsnip', {
      group: 'S', day: 1, period: 'season', plants: 20, desired: 20, quality: 0,
      source: 'reward', capital: 4000, maxTiles: 20, qualityMode: 'normal'
    });
    assert.equal(r.plants, 15);
    assert.equal(r.constraint, 'inventory');
    assert.equal(r.harvests, 1);
    assert.equal(r.units, 15);
    assert.equal(r.revenue, 525);
    assert.equal(r.cost, 0);
    assert.equal(r.cash, 525);
  });

  it('10 desired Parsnip with 15 free seeds gives two partial cycles and 525g total', () => {
    const r = calc('Parsnip', {
      group: 'S', day: 1, period: 'season', plants: 10, desired: 10, quality: 0,
      source: 'reward', freeSeedInventory: 15, qualityMode: 'normal'
    });
    assert.equal(r.harvests, 2);
    assert.equal(r.units, 15);
    assert.equal(r.revenue, 525);
    assert.equal(r.seedPurchases, 2);
  });

  it('fertilizer cost follows actually planted tiles, not desired count', () => {
    const r = calc('Parsnip', {
      group: 'S', day: 1, period: 'first', plants: 20, desired: 20, quality: 0,
      source: 'reward', capital: 4000, maxTiles: 20,
      fertilizer: 'basic', year: 1, day: 15
    });
    assert.equal(r.plants, 15);
    assert.equal(r.fertilizerCost, 1500);
  });

  it('first purchase and money left use first-cycle actual plants, not suggested 20', () => {
    const r = calc('Parsnip', {
      group: 'S', day: 15, period: 'first', plants: 20, desired: 20, quality: 0,
      source: 'reward', capital: 4000, maxTiles: 20,
      fertilizer: 'basic', year: 1, qualityMode: 'normal'
    });
    assert.equal(r.plants, 15);
    assert.equal(r.fertilizerCost, 1500);
    assert.equal(r.cost, 1500);
    assert.equal(r.initialCost, 1500);
    assert.equal(r.moneyLeft, 2500);
    assert.ok(r.moneyLeft >= 0);
  });
});

describe('review: zero capital and unharvestable crops', () => {
  it('zero capital gives no planting, harvests or spend', () => {
    const r = calc('Parsnip', {
      group: 'S', day: 1, period: 'season', plants: 10, quality: 0, shops: ['pierre'], capital: 0
    });
    assert.equal(r.plants, 0);
    assert.equal(r.harvests, 0);
    assert.deepEqual(r.calendarDays, []);
    assert.equal(r.cost, null);
    assert.equal(r.initialCost, 0);
    assert.equal(r.moneyLeft, 0);
    assert.match(r.skipReason, /kapital/i);
  });

  it('unharvestable Parsnip day 25 does not reserve capital', () => {
    const r = calc('Parsnip', {
      group: 'S', day: 25, period: 'season', plants: 20, desired: 20, quality: 0, shops: ['pierre'],
      capital: 4000, maxTiles: 20
    });
    assert.equal(r.plants, 0);
    assert.equal(r.harvests, 0);
    assert.equal(r.initialCost, 0);
    assert.equal(r.moneyLeft, 4000);
    assert.match(r.skipReason, /hinner inte/i);
  });
});

describe('review: strawberry inventory and Egg Festival', () => {
  it('after Spring 13 without owned seeds, Egg Festival purchase is not assumed', () => {
    const r = calc('Strawberry', {group: 'S', day: 14, period: 'season', plants: 5, quality: 0, source: 'egg'});
    assert.equal(r.harvests, 0);
    assert.match(r.skipReason, /Egg Festival|frön|skörd/i);
  });

  it('owned strawberry seeds plant before day 13 without charging again', () => {
    const r = calc('Strawberry', {
      group: 'S', day: 1, period: 'season', plants: 15, quality: 0,
      source: 'egg', freeSeedInventory: 15
    });
    assert.equal(r.plantDay, 1);
    assert.equal(r.cost, 0);
    assert.deepEqual(r.calendarDays, [9, 13, 17, 21, 25]);
    assert.equal(r.harvests, 5);
  });

  it('strawberry owned inventory limits constraint when desired exceeds stock', () => {
    const r = calc('Strawberry', {
      group: 'S', day: 1, period: 'season', plants: 20, desired: 20, quality: 0,
      source: 'egg', freeSeedInventory: 15
    });
    assert.equal(r.plants, 15);
    assert.equal(r.constraint, 'inventory');
  });
});

describe('review: invariants', () => {
  function assertInvariants(r) {
    assert.ok(r.plants >= 0);
    if (r.moneyLeft != null && r.capitalSnapshot != null) assert.ok(r.moneyLeft >= 0);
    if (r.harvests === 0) assert.deepEqual(r.calendarDays, []);
    if (r.plants === 0) assert.equal(r.harvests, 0);
    if (r.initialCost === 0 && r.costKind === 'purchase' && r.harvests === 0) {
      assert.equal(r.cost == null || r.cost === 0, true);
    }
  }

  it('holds across representative crops', () => {
    const cases = [
      ['Parsnip', {group: 'S', day: 1, period: 'season', plants: 20, capital: 4000, maxTiles: 20, shops: ['pierre']}],
      ['Parsnip', {group: 'S', day: 25, period: 'season', plants: 20, capital: 4000, shops: ['pierre']}],
      ['Strawberry', {group: 'S', day: 1, period: 'season', plants: 15, source: 'egg'}]
    ];
    for (const [name, opts] of cases) {
      assertInvariants(calc(name, {...opts, quality: 0}));
    }
  });
});

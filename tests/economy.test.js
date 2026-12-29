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

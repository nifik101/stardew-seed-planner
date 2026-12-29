'use strict';

const {describe, it} = require('node:test');
const assert = require('node:assert/strict');
const Artisan = require('../web/artisan.js');
const Economy = require('../web/economy.js');

const EVENT_KEYS = [
  'id', 'scenarioId', 'day', 'eventType', 'crop', 'product',
  'quantity', 'quality', 'amount', 'batch', 'source', 'destination', 'dependencies'
];

function potatoScenario(overrides) {
  return Object.assign({
    scenarioId: 't7-potato',
    crop: 'Potato',
    units: 20,
    quality: 'normal',
    machine: 'preservesJar',
    machineCount: 1,
    harvestDay: 7,
    saleMode: 'direct',
    profession10: 'none',
    farming: 0
  }, overrides);
}

function assertEventShape(event) {
  for (const key of EVENT_KEYS) {
    assert.ok(Object.prototype.hasOwnProperty.call(event, key), 'saknar fält: ' + key);
  }
}

describe('T7 potato preserve split', () => {
  it('25% or count 5 processes 5 and sells 15 raw', () => {
    const byPercent = Artisan.compareHarvest(potatoScenario({percent: 25}));
    const byCount = Artisan.compareHarvest(potatoScenario({count: 5}));
    for (const result of [byPercent, byCount]) {
      assert.equal(result.processedUnits, 5);
      assert.equal(result.rawUnits, 15);
      assert.equal(result.rawRevenue, 15 * 80);
      assert.equal(result.processedRevenue, 5 * 210);
    }
  });

  it('40% or count 8 processes 8 and sells 12 raw', () => {
    const byPercent = Artisan.compareHarvest(potatoScenario({percent: 40}));
    const byCount = Artisan.compareHarvest(potatoScenario({count: 8}));
    for (const result of [byPercent, byCount]) {
      assert.equal(result.processedUnits, 8);
      assert.equal(result.rawUnits, 12);
    }
  });

  it('60% or count 12 processes 12 and sells 8 raw', () => {
    const byPercent = Artisan.compareHarvest(potatoScenario({percent: 60}));
    const byCount = Artisan.compareHarvest(potatoScenario({count: 12}));
    for (const result of [byPercent, byCount]) {
      assert.equal(result.processedUnits, 12);
      assert.equal(result.rawUnits, 8);
    }
  });

  it('0% matches the raw scenario exactly', () => {
    const raw = Artisan.compareHarvest(potatoScenario({percent: 0}));
    assert.equal(raw.processedUnits, 0);
    assert.equal(raw.rawUnits, 20);
    assert.equal(raw.rawRevenue, 20 * 80);
    assert.equal(raw.processedRevenue, 0);
    assert.equal(raw.extraRevenue, 0);
    assert.equal(raw.scenarioRevenue, raw.rawOnlyRevenue);
    assert.equal(raw.rawOnlyRevenue, 1600);
  });

  it('100% yields no direct raw income', () => {
    const all = Artisan.compareHarvest(potatoScenario({percent: 100}));
    assert.equal(all.processedUnits, 20);
    assert.equal(all.rawUnits, 0);
    assert.equal(all.rawRevenue, 0);
    assert.equal(all.processedRevenue, 20 * 210);
  });

  it('accounts for every harvested unit exactly once', () => {
    const result = Artisan.compareHarvest(potatoScenario({percent: 40}));
    assert.equal(result.rawUnits + result.processedUnits + result.leftoverRawUnits, 20);
    const soldRaw = result.events.filter((e) => e.eventType === 'sell' && e.product == null);
    const started = result.events.filter((e) => e.eventType === 'processStart');
    const rawQty = soldRaw.reduce((sum, e) => sum + e.quantity, 0);
    const processedQty = started.reduce((sum, e) => sum + e.quantity, 0);
    assert.equal(rawQty + processedQty, 20);
  });
});

describe('T8 synthetic machine queue', () => {
  const recipe = {
    scenarioId: 't8-queue',
    crop: 'Synthetic',
    product: 'SyntheticGood',
    units: 5,
    recipeSize: 1,
    outputPerBatch: 1,
    machineCount: 2,
    processDays: 2,
    startDay: 0,
    rawPrice: 80,
    productPrice: 200,
    immediateReload: true,
    immediatePayment: true
  };

  it('finishes after 2, 4 and 6 days in groups 2, 2, 1', () => {
    const result = Artisan.simulateQueue(recipe);
    const finished = result.events.filter((e) => e.eventType === 'processFinish');
    const byDay = {};
    for (const event of finished) {
      byDay[event.day] = (byDay[event.day] || 0) + event.quantity;
    }
    assert.equal(byDay[2], 2);
    assert.equal(byDay[4], 2);
    assert.equal(byDay[6], 1);
  });

  it('leaves one unit remaining at day 4', () => {
    const result = Artisan.simulateQueue(recipe);
    assert.equal(result.remainingAtDay(4), 1);
  });

  it('extra revenue after 6 days is 600g', () => {
    const result = Artisan.simulateQueue(recipe);
    assert.equal(result.extraRevenueAfter(6), 600);
    assert.equal(result.processedRevenue, 5 * 200);
    assert.equal(result.rawOnlyRevenue, 5 * 80);
  });
});

describe('artisan events and cash rules', () => {
  it('emits ledger-shaped events and separates start, finish, pickup and payment', () => {
    const result = Artisan.compareHarvest(potatoScenario({count: 5, saleMode: 'shipping'}));
    assert.ok(result.events.length > 0);
    result.events.forEach(assertEventShape);
    const types = new Set(result.events.map((e) => e.eventType));
    assert.ok(types.has('processStart'));
    assert.ok(types.has('processFinish'));
    assert.ok(types.has('pickup'));
    assert.ok(types.has('payment'));
    const start = result.events.find((e) => e.eventType === 'processStart');
    const finish = result.events.find((e) => e.eventType === 'processFinish');
    const pickup = result.events.find((e) => e.eventType === 'pickup');
    const payment = result.events.find((e) => e.eventType === 'payment' && e.product);
    assert.ok(finish.day >= start.day);
    assert.ok(pickup.day >= finish.day);
    assert.ok(payment.day > pickup.day);
    assert.ok(payment.dependencies.includes(pickup.id));
  });

  it('does not treat unpaid future revenue as available cash', () => {
    const result = Artisan.compareHarvest(potatoScenario({count: 20, saleMode: 'shipping'}));
    const firstPay = Math.min(...result.events.filter((e) => e.eventType === 'payment').map((e) => e.day));
    assert.equal(result.availableAmountOn(firstPay - 1), 0);
    assert.ok(result.availableAmountOn(firstPay) > 0);
  });

  it('does not process probability-weighted fractions as physical units', () => {
    const result = Artisan.compareHarvest(potatoScenario({
      units: 20.25,
      guaranteedUnits: 20,
      percent: 100
    }));
    assert.equal(result.physicalUnits, 20);
    assert.equal(result.processedUnits, 20);
    assert.equal(result.unprocessedFractional, 0.25);
  });
});

describe('verified 1.6 recipes and prices', () => {
  it('potato pickles sell for 210g and potato juice for 180g', () => {
    const jar = Artisan.recipeFor('Potato', 'preservesJar');
    const keg = Artisan.recipeFor('Potato', 'keg');
    assert.equal(jar.product, 'Pickles');
    assert.equal(jar.inputCount, 1);
    assert.equal(jar.sellPrice, 210);
    assert.equal(keg.product, 'Juice');
    assert.equal(keg.sellPrice, 180);
    assert.equal(Artisan.recipeFor('Potato', 'dehydrator'), null);
    assert.equal(Artisan.recipeFor('Potato', 'cask'), null);
  });

  it('melon can use jar, keg, dehydrator and cask-aged wine', () => {
    assert.equal(Artisan.recipeFor('Melon', 'preservesJar').sellPrice, 550);
    assert.equal(Artisan.recipeFor('Melon', 'keg').sellPrice, 750);
    assert.equal(Artisan.recipeFor('Melon', 'dehydrator').inputCount, 5);
    assert.equal(Artisan.recipeFor('Melon', 'dehydrator').sellPrice, 1900);
    const aged = Artisan.recipeFor('Melon', 'cask', {caskQuality: 'iridium'});
    assert.equal(aged.product, 'Wine');
    assert.equal(aged.sellPrice, 1500);
    assert.equal(aged.inputCount, 1);
  });

  it('dehydrator leaves incomplete batches as raw leftovers', () => {
    const result = Artisan.compareHarvest({
      scenarioId: 'melon-dry',
      crop: 'Melon',
      units: 12,
      count: 12,
      machine: 'dehydrator',
      machineCount: 1,
      harvestDay: 13,
      saleMode: 'direct',
      quality: 'normal'
    });
    assert.equal(result.processedUnits, 10);
    assert.equal(result.leftoverRawUnits, 2);
    assert.equal(result.rawUnits, 2);
    assert.equal(result.batchCount, 2);
  });

  it('artisan profession raises processed price by 40% and ignores input quality', () => {
    const goldRaw = Artisan.compareHarvest(potatoScenario({
      count: 1,
      quality: 'gold',
      profession10: 'artisan',
      farming: 10
    }));
    assert.equal(goldRaw.rawUnitPrice, 120);
    assert.equal(goldRaw.productUnitPrice, 294);
    const normal = Artisan.compareHarvest(potatoScenario({count: 1, quality: 'normal'}));
    const gold = Artisan.compareHarvest(potatoScenario({count: 1, quality: 'gold'}));
    assert.equal(normal.productUnitPrice, gold.productUnitPrice);
  });

  it('fertilizer does not change machine processing', () => {
    const plain = Artisan.compareHarvest(potatoScenario({count: 5, fertilizer: 'none'}));
    const fertilized = Artisan.compareHarvest(potatoScenario({count: 5, fertilizer: 'deluxe'}));
    assert.equal(plain.processDays, fertilized.processDays);
    assert.equal(plain.productUnitPrice, fertilized.productUnitPrice);
    assert.equal(plain.processedUnits, fertilized.processedUnits);
  });

  it('juice and pickles rounding matches wiki floors', () => {
    assert.equal(Artisan.recipeFor('Parsnip', 'keg').sellPrice, 78);
    assert.equal(Artisan.recipeFor('Parsnip', 'preservesJar').sellPrice, 120);
    assert.equal(Artisan.recipeFor('Wheat', 'keg').product, 'Beer');
    assert.equal(Artisan.recipeFor('Hops', 'keg').product, 'Pale Ale');
    assert.equal(Artisan.recipeFor('Coffee Bean', 'keg').inputCount, 5);
    assert.equal(Artisan.recipeFor('Coffee Bean', 'keg').artisanBonus, false);
  });
});

describe('slider sync helpers', () => {
  it('converts percent and count with documented rounding', () => {
    assert.equal(Artisan.countFromPercent(20, 25), 5);
    assert.equal(Artisan.countFromPercent(20, 40), 8);
    assert.equal(Artisan.countFromPercent(20, 60), 12);
    assert.equal(Artisan.percentFromCount(20, 5), 25);
    assert.equal(Artisan.percentFromCount(20, 8), 40);
    assert.equal(Artisan.countFromPercent(20, 0), 0);
    assert.equal(Artisan.countFromPercent(20, 100), 20);
  });
});

describe('reinvestment comparison without a second ledger', () => {
  it('shows delayed processed payment against the next planting day', () => {
    const crop = Economy.calculate(Economy.crops.find((c) => c.name === 'Potato'), {
      group: 'S', day: 1, period: 'season', plants: 20, quality: 0, shops: ['pierre'], qualityMode: 'normal'
    });
    const outlook = Artisan.reinvestmentOutlook({
      harvest: Artisan.compareHarvest(potatoScenario({
        units: crop.unitsGuaranteed,
        count: crop.unitsGuaranteed,
        harvestDay: crop.calendarDays[0],
        saleMode: 'shipping'
      })),
      nextPlantDay: crop.calendarDays[0],
      nextSeedCost: 20 * 50,
      cashAfterHarvestSaleRaw: 0,
      cashAfterHarvestSaleProcessedStart: 0
    });
    assert.equal(outlook.raw.canBuyNext, false);
    assert.ok(outlook.processed.availableOnNextPlant < outlook.raw.availableOnNextPlant || outlook.processed.canBuyNext === false);
    assert.ok(outlook.processed.firstPaymentDay > outlook.raw.firstPaymentDay);
  });
});

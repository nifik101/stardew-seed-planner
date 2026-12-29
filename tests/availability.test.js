'use strict';

const {describe, it} = require('node:test');
const assert = require('node:assert/strict');
const Economy = require('../web/economy.js');
const Ledger = require('../web/ledger.js');

function crop(name) {
  const found = Economy.crops.find((c) => c.name === name);
  assert.ok(found, 'saknad gröda: ' + name);
  return found;
}

function plan(name, opts) {
  return Ledger.planScenario(crop(name), opts);
}

function calc(name, opts) {
  return Economy.calculate(crop(name), opts);
}

const C2_PARSNIP = {
  group: 'S', day: 1, period: 'season', desired: 60, plants: 60,
  capital: 500, maxTiles: 60, year: 1, quality: 0, qualityMode: 'normal',
  sellMethod: 'direct', reinvest: true
};

function fertilizeEvents(scenario) {
  return scenario.events.filter((e) => e.eventType === 'fertilize');
}

function purchaseEvents(scenario) {
  return scenario.events.filter((e) => e.eventType === 'purchase');
}

describe('Speed-Gro availability before unlock', () => {
  it('C2 Parsnip day 1 year 1 with Deluxe Speed-Gro matches the unfertilized cash of 4620g', () => {
    const plain = plan('Parsnip', C2_PARSNIP);
    const deluxe = plan('Parsnip', {...C2_PARSNIP, fertilizer: 'deluxeSpeed'});
    assert.equal(plain.cash, 4620);
    assert.equal(plain.growthDays, 4);
    assert.deepEqual(plain.calendarDays, [5, 9, 13, 17, 21, 25]);
    assert.equal(deluxe.cash, 4620);
    assert.equal(deluxe.growthDays, 4);
    assert.deepEqual(deluxe.calendarDays, [5, 9, 13, 17, 21, 25]);
    assert.equal(deluxe.fertilizerCost, 0);
    assert.equal(fertilizeEvents(deluxe).length, 0);
    assert.equal(deluxe.harvests, 6);
    assert.equal(deluxe.plants, 25);
  });

  it('Speed-Gro on spring day 1 year 1 does not shorten growth or charge gold before day 15', () => {
    const boostedTooEarly = plan('Parsnip', {...C2_PARSNIP, fertilizer: 'speed'});
    assert.equal(boostedTooEarly.growthDays, 4);
    assert.equal(boostedTooEarly.calendarDays[0], 5);
    const earlyFert = fertilizeEvents(boostedTooEarly).filter((e) => e.day < 15);
    assert.equal(earlyFert.length, 0);
    const earlyPlants = boostedTooEarly.plantDays.filter((d) => d < 15);
    assert.ok(earlyPlants.length > 0);
    for (const day of earlyPlants) {
      const harvest = boostedTooEarly.calendarDays.find((h) => h > day);
      assert.equal(harvest, day + 4);
    }
  });

  it('owned Speed-Gro on spring day 1 year 1 still shortens Parsnip to 3 days', () => {
    const owned = plan('Parsnip', {...C2_PARSNIP, fertilizer: 'speed', fertilizerOwned: true});
    assert.equal(owned.growthDays, 3);
    assert.equal(owned.calendarDays[0], 4);
    assert.equal(owned.fertilizerCost, 0);
  });

  it('Speed-Gro from spring day 15 year 1 is bought at 100g and shortens growth', () => {
    const open = plan('Parsnip', {
      group: 'S', day: 15, period: 'first', desired: 1, plants: 1,
      capital: 200, year: 1, quality: 0, qualityMode: 'normal',
      fertilizer: 'speed', sellMethod: 'direct'
    });
    assert.equal(open.growthDays, 3);
    assert.deepEqual(open.calendarDays, [18]);
    assert.equal(open.fertilizerCost, 100);
    assert.equal(fertilizeEvents(open)[0].amount, 100);
  });

  it('Deluxe Speed-Gro in year 2 is bought and shortens Parsnip to 3 days', () => {
    const year2 = plan('Parsnip', {
      group: 'S', day: 1, period: 'first', desired: 1, plants: 1,
      capital: 200, year: 2, quality: 0, qualityMode: 'normal',
      fertilizer: 'deluxeSpeed', sellMethod: 'direct'
    });
    assert.equal(year2.growthDays, 3);
    assert.deepEqual(year2.calendarDays, [4]);
    assert.equal(year2.fertilizerCost, 150);
  });
});

describe('Hyper Speed-Gro cost', () => {
  it('Hyper Speed-Gro without owned stock is not counted as 0g', () => {
    const hyper = plan('Parsnip', {...C2_PARSNIP, fertilizer: 'hyper'});
    const offer = Economy.fertilizerOffer({fertilizer: 'hyper', year: 1, group: 'S', day: 1});
    assert.equal(offer.cost, null);
    assert.equal(offer.kind, 'unknown');
    assert.equal(hyper.growthDays, 2);
    assert.equal(hyper.cost, null);
    assert.equal(hyper.cash, null);
    assert.equal(hyper.endingBalance, null);
    assert.equal(hyper.costKind, 'purchase');
    assert.equal(hyper.seed, 20);
    assert.ok(fertilizeEvents(hyper).length > 0);
    assert.ok(fertilizeEvents(hyper).every((e) => e.amount == null));
    assert.notEqual(hyper.cash, 11175);
  });

  it('owned Hyper Speed-Gro keeps cost 0g and the 33% growth boost', () => {
    const owned = plan('Parsnip', {...C2_PARSNIP, fertilizer: 'hyper', fertilizerOwned: true});
    assert.equal(owned.growthDays, 2);
    assert.equal(owned.calendarDays[0], 3);
    assert.equal(owned.fertilizerCost, 0);
    assert.ok(owned.cash > 4620);
    assert.equal(owned.cost == null, false);
  });
});

describe('year 2 shop seeds', () => {
  const locked = [
    {name: 'Garlic', group: 'S', seed: 40},
    {name: 'Unmilled Rice', group: 'S', seed: 40},
    {name: 'Red Cabbage', group: 'U', seed: 100},
    {name: 'Artichoke', group: 'F', seed: 30}
  ];

  for (const item of locked) {
    it(item.name + ' cannot be bought from Pierre or Night Market in year 1', () => {
      const opts = {
        group: item.group, day: 1, period: 'season', desired: 10, plants: 10,
        capital: 5000, maxTiles: 10, year: 1, quality: 0, qualityMode: 'normal',
        sellMethod: 'direct', reinvest: true
      };
      const offer = Economy.selectSeedOffer(crop(item.name), opts);
      const ledger = plan(item.name, opts);
      const economy = calc(item.name, opts);
      assert.notEqual(offer.costKind, 'purchase');
      assert.equal(ledger.harvests, 0);
      assert.equal(ledger.plants, 0);
      assert.equal(purchaseEvents(ledger).length, 0);
      assert.equal(ledger.revenue, null);
      assert.match(ledger.skipReason || '', /år 2/i);
      assert.equal(economy.harvests, 0);
      assert.equal(economy.cost, null);
    });

    it(item.name + ' can still be bought from Pierre in year 2', () => {
      const opts = {
        group: item.group, day: 1, period: 'season', desired: 10, plants: 10,
        capital: 5000, maxTiles: 10, year: 2, quality: 0, qualityMode: 'normal',
        sellMethod: 'direct', reinvest: true, source: 'pierre', shops: ['pierre']
      };
      const offer = Economy.selectSeedOffer(crop(item.name), opts);
      const ledger = plan(item.name, opts);
      assert.equal(offer.costKind, 'purchase');
      assert.equal(offer.seed, item.seed);
      assert.equal(offer.shop, 'pierre');
      assert.ok(ledger.harvests > 0);
      assert.equal(ledger.plants, 10);
    });
  }

  it('Blueberry stays buyable in summer year 1', () => {
    const ledger = plan('Blueberry', {
      group: 'U', day: 1, period: 'season', desired: 10, plants: 10,
      capital: 5000, maxTiles: 10, year: 1, quality: 0, qualityMode: 'normal'
    });
    assert.ok(ledger.harvests > 0);
    assert.equal(ledger.shop, 'pierre');
    assert.equal(ledger.seed, 80);
  });
});

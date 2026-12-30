'use strict';

const {describe, it} = require('node:test');
const assert = require('node:assert/strict');
const Economy = require('../web/economy.js');
const Ledger = require('../web/ledger.js');

function plan(name, opts) {
  return Ledger.planScenario(Economy.cropByName(name), {
    group: 'S', day: 1, period: 'season', desired: 1, capital: 100000,
    qualityMode: 'normal', sellMethod: 'direct', reinvest: true, ...opts
  });
}

const days = (r, type) => r.events.filter((e) => e.eventType === type).map((e) => e.day);
const jar = {desired: 15, capital: 5000, source: 'pierre', processPercent: 100, artisanMachine: 'preservesJar', artisanMachines: 1};

describe('machine time in minutes', () => {
  it('one Preserves Jar loaded on day 7 finishes 8 batches by day 28', () => {
    // 4 000 of 1 600 minutes per day: one batch every 2.5 days, alternating 19:20 and 06:00.
    const r = plan('Potato', jar);
    assert.deepEqual(days(r, 'processFinish').slice(0, 9), [9, 12, 14, 17, 19, 22, 24, 27, 29]);
    assert.equal(r.unfinishedProcessed, 52);
    assert.equal(r.paidWithinPeriod, 1680);
    assert.equal(r.cash, -1320);
    assert.equal(r.periodEndBalance, 3680);
    assert.equal(r.paidLater, 10920);
    assert.equal(r.projectedProfit, 9600);
    assert.equal(r.completionDay, 157);
  });

  it('a later harvest continues from the minute the jar became free', () => {
    // Three batches from day 7 end on day 14 at 19:20. The fourth, from the day 13 harvest, ends day 17.
    const r = plan('Potato', {...jar, processCount: 3});
    assert.deepEqual(days(r, 'processStart').slice(0, 4), [7, 9, 12, 14]);
    assert.deepEqual(days(r, 'processFinish').slice(0, 4), [9, 12, 14, 17]);
  });

  it('an idle machine starts the next harvest in the morning', () => {
    const r = plan('Potato', {...jar, processCount: 1});
    assert.deepEqual(days(r, 'processFinish'), [9, 15, 21, 27]);
  });
});

describe('night boundary', () => {
  it('one Keg makes 9 Coffee while the player is awake, not 80', () => {
    // 100 plants give 400 beans on day 11, enough for 80 batches of 120 minutes.
    // Batch 10 ends at 02:00, when the player passes out, and is collected next morning.
    const r = plan('Coffee Bean', {period: 'first', desired: 100, processPercent: 100, artisanMachine: 'keg'});
    const done = days(r, 'processFinish');
    assert.equal(done.length, 80);
    assert.equal(done.filter((d) => d === 11).length, 9);
    assert.equal(done[9], 12);
    assert.equal(done[79], 19);
    assert.equal(days(r, 'payment')[0], 12);
  });

  it('a batch that ends between 02:00 and 06:00 waits for the morning', () => {
    // Juice takes 6 000 minutes: 3 days + 1 200, 2 400, 3 600 and 4 800 minutes.
    const r = plan('Potato', {...jar, period: 'first', processCount: 4, artisanMachine: 'keg'});
    assert.deepEqual(days(r, 'processStart'), [7, 11, 15, 19]);
    assert.deepEqual(days(r, 'processFinish'), [11, 15, 19, 23]);
  });

  it('the Dehydrator is ready the next morning for every batch', () => {
    const r = plan('Melon', {group: 'U', period: 'first', desired: 60, processPercent: 100, artisanMachine: 'dehydrator'});
    assert.deepEqual(days(r, 'processFinish'), [14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]);
  });

  it('Cask aging starts when the wine is collected', () => {
    // Wine from day 13 is ready on day 19 and then ages 28 days to gold.
    const r = plan('Melon', {group: 'U', period: 'first', processPercent: 100, artisanMachine: 'cask', artisanCask: 'gold'});
    assert.deepEqual(days(r, 'processFinish'), [47]);
  });

  it('machine days count the actual processing time', () => {
    assert.equal(plan('Potato', {...jar, period: 'first', processCount: 4}).machineDays, 10);
  });
});

describe('crop rules', () => {
  it('Cactus Fruit does not grow outdoors on the farm', () => {
    for (const group of 'SUFW') {
      const r = plan('Cactus Fruit', {group, location: 'farm'});
      assert.equal(r.harvests, 0);
      assert.equal(r.cost, null);
      assert.match(r.skipReason, /växthus/);
    }
  });

  it('Cactus Fruit grows in the greenhouse and on Ginger Island', () => {
    for (const location of ['greenhouse', 'island']) {
      const r = plan('Cactus Fruit', {location});
      assert.deepEqual(r.calendarDays, [13, 16, 19, 22, 25, 28]);
      assert.equal(r.revenue, 450);
    }
  });

  it('Sweet Gem Berry gets no Tiller bonus', () => {
    const r = plan('Sweet Gem Berry', {group: 'F', farming: 5, profession5: 'tiller'});
    assert.equal(r.revenue, 3000);
  });

  it('Sweet Gem Berry is sold raw whatever machine is chosen', () => {
    for (const artisanMachine of ['preservesJar', 'keg', 'dehydrator', 'cask']) {
      const r = plan('Sweet Gem Berry', {group: 'F', desired: 5, processPercent: 100, artisanMachine});
      assert.deepEqual(days(r, 'processStart'), []);
      assert.equal(r.revenue, 15000);
    }
  });
});

describe('Egg Festival in the greenhouse', () => {
  const berry = {location: 'greenhouse', desired: 5, horizonDays: 56};

  it('buys on spring day 13', () => {
    const r = plan('Strawberry', berry);
    assert.deepEqual(days(r, 'purchase'), [13]);
    assert.equal(r.cost, 500);
  });

  it('buys nothing in other seasons', () => {
    for (const group of 'UFW') {
      for (const source of ['all', 'egg']) {
        const r = plan('Strawberry', {...berry, group, source});
        assert.deepEqual(days(r, 'purchase'), []);
        assert.equal(r.harvests, 0);
        assert.match(r.skipReason, /Egg Festival/);
      }
    }
  });

  it('owned seeds can be planted in any season', () => {
    const r = plan('Strawberry', {...berry, group: 'F', seedInventory: 5});
    assert.deepEqual(r.plantDays, [1]);
    assert.equal(r.cost, 0);
    assert.equal(r.calendarDays[0], 9);
  });
});

describe('Artisan rounding', () => {
  const artisan = {period: 'first', farming: 10, profession5: 'tiller', profession10: 'artisan', processPercent: 100};

  it('Potato Juice sells for 252 g', () => {
    assert.equal(plan('Potato', {...artisan, artisanMachine: 'keg'}).revenue, 252);
  });

  it('Dried Starfruit sells for 7 910 g', () => {
    assert.equal(plan('Starfruit', {...artisan, group: 'U', desired: 5, artisanMachine: 'dehydrator'}).revenue, 7910);
  });
});

describe('period length', () => {
  const long = {location: 'greenhouse'};

  it('a 400-day period is calculated to the end', () => {
    // Parsnip every 4 days from day 1: the 99th harvest is on day 397.
    const r = plan('Parsnip', {...long, horizonDays: 400});
    assert.equal(r.harvests, 99);
    assert.equal(r.calendarDays[98], 397);
  });

  it('a longer period is rejected with a reason', () => {
    const r = plan('Parsnip', {...long, horizonDays: 401});
    assert.equal(r.harvests, 0);
    assert.equal(r.cash, null);
    assert.match(r.skipReason, /högst 400 dagar/);
  });
});

describe('Unmilled Rice in a Keg', () => {
  const rice = {year: 2, period: 'first', processPercent: 100, artisanMachine: 'keg'};

  it('makes one Juice in 6 000 minutes for 67 g', () => {
    // Harvested on day 9. 6 000 / 1 600 = 3.75 machine days, collected on day 13.
    const r = plan('Unmilled Rice', rice);
    const paid = r.events.filter((e) => e.eventType === 'payment');
    assert.deepEqual(paid.map((e) => [e.product, e.quantity, e.amount, e.day]), [['Juice', 1, 67, 13]]);
    assert.equal(r.machineDays, 3.75);
  });

  it('sells for 93 g with Artisan', () => {
    assert.equal(plan('Unmilled Rice', {...rice, farming: 10, profession10: 'artisan'}).revenue, 93);
  });
});

describe('unfinished processing counts ingredients', () => {
  const dry = {group: 'U', year: 1, capital: 10000, desired: 5, maxTiles: 5, shops: ['oasis'],
    processPercent: 100, artisanMachine: 'dehydrator', artisanMachines: 1};

  it('five Starfruit are unfinished until the Dried Fruit is ready', () => {
    const before = plan('Starfruit', {...dry, horizonDays: 14});
    assert.equal(before.unfinishedProcessed, 5);
    assert.equal(before.cash, -2000);
    const after = plan('Starfruit', {...dry, horizonDays: 15});
    assert.equal(after.unfinishedProcessed, 0);
    assert.equal(after.paidWithinPeriod, 5650);
    assert.equal(after.cash, 3650);
  });

  it('two finished batches leave nothing unfinished', () => {
    const r = plan('Starfruit', {...dry, horizonDays: 28});
    assert.deepEqual(days(r, 'processFinish'), [15, 28]);
    assert.equal(r.unfinishedProcessed, 0);
    assert.equal(r.cash, 7300);
  });

  it('Coffee counts five beans per unfinished batch', () => {
    // 15 plants give 60 beans on day 11, which is 12 batches. Nine finish that day.
    const coffee = {period: 'first', desired: 15, processPercent: 100, artisanMachine: 'keg'};
    const before = plan('Coffee Bean', {...coffee, horizonDays: 11});
    assert.equal(before.unfinishedProcessed, 15);
    const after = plan('Coffee Bean', {...coffee, horizonDays: 12});
    assert.equal(after.unfinishedProcessed, 0);
    assert.equal(after.paidWithinPeriod, 1350);
    assert.equal(after.paidLater, 450);
  });
});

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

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

const YAM = {
  group: 'F', period: 'season', desired: 15, plants: 15,
  capital: 5000, shops: ['pierre'], source: 'pierre',
  quality: 0, qualityMode: 'normal', sellMethod: 'direct', reinvest: true,
  location: 'farm'
};

const CORN = {
  desired: 1, plants: 1, shops: ['pierre'], source: 'pierre',
  quality: 0, qualityMode: 'normal', sellMethod: 'direct', reinvest: true,
  location: 'farm'
};

function both(name, opts) {
  return {economy: calc(name, opts), ledger: plan(name, opts)};
}

function assertNoPlanting(economy, ledger) {
  assert.equal(economy.harvests, 0);
  assert.equal(economy.revenue, null);
  assert.equal(economy.cost, null);
  assert.equal(ledger.harvests, 0);
  assert.equal(ledger.revenue, null);
  assert.equal(ledger.cost, null);
  assert.equal(ledger.events.filter((e) => e.eventType === 'purchase').length, 0);
  assert.equal(ledger.events.filter((e) => e.eventType === 'plant' || e.eventType === 'replant').length, 0);
  assert.equal(ledger.events.filter((e) => e.eventType === 'harvest').length, 0);
}

function assertOutdoorHarvestsStayInSeason(ledger, lastGrowDay) {
  for (const day of ledger.calendarDays) {
    assert.ok(day <= lastGrowDay, 'utomhusskörd dag ' + day + ' ligger efter sista giltiga dag ' + lastGrowDay);
  }
  for (const day of ledger.plantDays) {
    assert.ok(day <= lastGrowDay, 'plantering dag ' + day + ' ligger efter sista giltiga dag ' + lastGrowDay);
  }
}

describe('season boundary: Yam outdoors', () => {
  it('fall day 18 harvests on day 28 in both engines, with and without a 56-day horizon', () => {
    for (const horizonDays of [null, 56]) {
      const opts = {...YAM, day: 18, ...(horizonDays ? {horizonDays} : {})};
      const {economy, ledger} = both('Yam', opts);
      assert.deepEqual(economy.calendarDays, [28]);
      assert.equal(economy.harvests, 1);
      assert.equal(economy.cost, 900);
      assert.equal(economy.revenue, 2400);
      assert.deepEqual(ledger.calendarDays, [28]);
      assert.deepEqual(ledger.plantDays, [18]);
      assert.equal(ledger.harvests, 1);
      assert.equal(ledger.cost, 900);
      assert.equal(ledger.revenue, 2400);
      if (horizonDays) assert.equal(ledger.periodEnd, 73);
      else assert.equal(ledger.periodEnd, 28);
    }
  });

  it('fall day 19 and 20 give no planting, cost, harvest or income, with and without a 56-day horizon', () => {
    for (const day of [19, 20]) {
      for (const horizonDays of [null, 56]) {
        const opts = {...YAM, day, ...(horizonDays ? {horizonDays} : {})};
        const {economy, ledger} = both('Yam', opts);
        assertNoPlanting(economy, ledger);
        assert.match(economy.skipReason || '', /hinner inte skördas/i);
        assert.match(ledger.skipReason || '', /hinner inte skördas/i);
        if (horizonDays) assert.equal(ledger.periodEnd, day + 55);
      }
    }
  });

  it('does not replant Yam after the last possible fall harvest', () => {
    const {ledger} = both('Yam', {...YAM, day: 18, horizonDays: 56});
    assert.deepEqual(ledger.plantDays, [18]);
    assert.deepEqual(ledger.calendarDays, [28]);
    assert.equal(ledger.events.filter((e) => e.eventType === 'replant').length, 0);
    assertOutdoorHarvestsStayInSeason(ledger, 28);
  });

  it('Speed-Gro uses the adjusted growth time when deciding the last outdoor planting day', () => {
    const boosted = Economy.boostedGrowthDays(crop('Yam'), {fertilizer: 'speed'});
    assert.equal(boosted, 9);
    for (const horizonDays of [null, 56]) {
      const extra = horizonDays ? {horizonDays} : {};
      const tooLate = both('Yam', {...YAM, day: 20, fertilizer: 'speed', year: 1, ...extra});
      assertNoPlanting(tooLate.economy, tooLate.ledger);
      const justInTime = both('Yam', {...YAM, day: 19, fertilizer: 'speed', year: 1, ...extra});
      assert.deepEqual(justInTime.economy.calendarDays, [28]);
      assert.deepEqual(justInTime.ledger.calendarDays, [28]);
      assert.deepEqual(justInTime.ledger.plantDays, [19]);
    }
  });
});

describe('season boundary: Corn multi-season', () => {
  it('summer day 20 first harvests on fall day 6 and keeps growing through fall', () => {
    const {economy, ledger} = both('Corn', {...CORN, group: 'U', day: 20, period: 'continuous'});
    assert.equal(economy.calendarDays[0], 34);
    assert.equal(ledger.calendarDays[0], 34);
    assert.deepEqual(economy.calendarDays, [34, 38, 42, 46, 50, 54]);
    assert.deepEqual(ledger.calendarDays, [34, 38, 42, 46, 50, 54]);
    assert.equal(economy.cost, 150);
    assert.equal(ledger.cost, 150);
    assert.equal(economy.revenue, 300);
    assert.equal(ledger.revenue, 300);
  });

  it('fall day 20 does not give a winter harvest, with or without a 56-day horizon', () => {
    for (const horizonDays of [null, 56]) {
      const opts = {...CORN, group: 'F', day: 20, period: 'season', ...(horizonDays ? {horizonDays} : {})};
      const {economy, ledger} = both('Corn', opts);
      assertNoPlanting(economy, ledger);
    }
  });

  it('a 56-day horizon on summer Corn still stops outdoor harvests before winter', () => {
    const {economy, ledger} = both('Corn', {
      ...CORN, group: 'U', day: 20, period: 'continuous', horizonDays: 56
    });
    assert.equal(economy.calendarDays[0], 34);
    assert.ok(economy.calendarDays.every((day) => day <= 56));
    assert.ok(ledger.calendarDays.every((day) => day <= 56));
    assert.ok(!ledger.calendarDays.some((day) => day > 56));
    assert.equal(ledger.periodEnd, 75);
  });
});

describe('season boundary: greenhouse and Ginger Island', () => {
  it('greenhouse keeps Yam growing across the fall-winter boundary', () => {
    const {economy, ledger} = both('Yam', {...YAM, day: 20, horizonDays: 56, location: 'greenhouse'});
    assert.deepEqual(economy.calendarDays, [30, 40, 50, 60, 70]);
    assert.deepEqual(ledger.calendarDays, [30, 40, 50, 60, 70]);
    assert.deepEqual(ledger.plantDays, [20, 30, 40, 50, 60]);
    assert.equal(ledger.periodEnd, 75);
    assert.equal(economy.cost, 4500);
    assert.equal(ledger.cost, 4500);
    assert.ok(economy.harvests > 1);
    assert.equal(ledger.harvests, economy.harvests);
  });

  it('Ginger Island keeps Yam growing across the fall-winter boundary', () => {
    const {economy, ledger} = both('Yam', {...YAM, day: 20, horizonDays: 56, location: 'island'});
    assert.deepEqual(economy.calendarDays, [30, 40, 50, 60, 70]);
    assert.deepEqual(ledger.calendarDays, [30, 40, 50, 60, 70]);
    assert.deepEqual(ledger.plantDays, [20, 30, 40, 50, 60]);
    assert.equal(ledger.cost, economy.cost);
    assert.equal(ledger.harvests, economy.harvests);
  });
});

describe('season boundary: processing after the season', () => {
  it('shipping payment for a day-28 Yam harvest is reported after the season cash period', () => {
    const ledger = plan('Yam', {...YAM, day: 18, sellMethod: 'shipping'});
    assert.deepEqual(ledger.calendarDays, [28]);
    assert.equal(ledger.periodEnd, 28);
    assert.equal(ledger.paidWithinPeriod, 0);
    assert.equal(ledger.paidLater, 2400);
    const payment = ledger.events.find((e) => e.eventType === 'payment');
    assert.equal(payment.day, 29);
    assert.equal(ledger.endingBalance, 5000 - 900 + 2400);
  });

  it('Preserves Jar may finish after day 28 and payment waits until the jar is done', () => {
    const ledger = plan('Yam', {
      ...YAM, day: 18, processPercent: 100, artisanMachine: 'preservesJar',
      artisanMachines: 1, artisanSale: 'direct'
    });
    assert.deepEqual(ledger.calendarDays, [28]);
    assert.deepEqual(ledger.plantDays, [18]);
    const finish = ledger.events.find((e) => e.eventType === 'processFinish');
    const payment = ledger.events.find((e) => e.eventType === 'payment' && e.product === 'Pickles');
    assert.ok(finish);
    assert.ok(payment);
    assert.equal(finish.day, 30);
    assert.ok(payment.day >= finish.day);
    assert.equal(ledger.paidWithinPeriod, 0);
    assert.ok(ledger.paidLater > 0);
    assert.equal(ledger.unfinishedProcessed, 15);
  });

  it('a 56-day report window can include post-season processing payments without allowing a new outdoor planting', () => {
    const ledger = plan('Yam', {
      ...YAM, day: 18, horizonDays: 56, processPercent: 100,
      artisanMachine: 'preservesJar', artisanMachines: 1, artisanSale: 'direct'
    });
    assert.deepEqual(ledger.calendarDays, [28]);
    assert.deepEqual(ledger.plantDays, [18]);
    assert.equal(ledger.periodEnd, 73);
    const payments = ledger.events.filter((e) => e.eventType === 'payment' && e.product === 'Pickles');
    assert.ok(payments.length > 0);
    assert.equal(payments[0].day, 30);
    assert.ok(payments.every((e) => e.day <= ledger.periodEnd));
    assert.equal(ledger.paidWithinPeriod, payments.reduce((sum, e) => sum + e.amount, 0));
    assert.equal(ledger.paidLater, 0);
  });
});

describe('season boundary: existing spring cycle stays intact', () => {
  it('Parsnip on spring day 1 still gets six harvests', () => {
    const opts = {
      group: 'S', day: 1, period: 'season', desired: 15, plants: 15,
      capital: 5000, shops: ['pierre'], source: 'pierre',
      quality: 0, qualityMode: 'normal', sellMethod: 'direct', reinvest: true
    };
    const {economy, ledger} = both('Parsnip', opts);
    assert.equal(economy.harvests, 6);
    assert.equal(ledger.harvests, 6);
    assert.equal(economy.cost, 1800);
    assert.equal(ledger.cost, 1800);
    assert.equal(economy.revenue, 3150);
    assert.equal(ledger.revenue, 3150);
  });
});

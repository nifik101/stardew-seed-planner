'use strict';

const {describe, it} = require('node:test');
const assert = require('node:assert/strict');
const Economy = require('../web/economy.js');
const Ledger = require('../web/ledger.js');
const Artisan = require('../web/artisan.js');

function crop(name) {
  const found = Economy.crops.find((c) => c.name === name);
  assert.ok(found, 'saknad gröda: ' + name);
  return found;
}

function plan(name, opts) {
  return Ledger.planScenario(crop(name), opts);
}

const T5 = {
  group: 'S', day: 1, period: 'season', plants: 100, desired: 100,
  quality: 0, qualityMode: 'normal', shops: ['pierre'], source: 'pierre',
  capital: 2000, reinvest: true, sellMethod: 'direct'
};

const POTATO = {
  group: 'S', day: 1, period: 'first', plants: 20, desired: 20,
  quality: 0, qualityMode: 'normal', shops: ['pierre'], source: 'pierre',
  capital: 1000, reinvest: true, sellMethod: 'direct',
  artisanMachine: 'preservesJar', artisanMachines: 1, artisanSale: 'direct'
};

function harvestedQty(scenario) {
  return scenario.events.filter((e) => e.eventType === 'harvest').reduce((sum, e) => sum + e.quantity, 0);
}

function rawSoldQty(scenario) {
  return scenario.events
    .filter((e) => e.eventType === 'sell' || e.eventType === 'ship')
    .filter((e) => !e.product || e.product === e.crop)
    .reduce((sum, e) => sum + e.quantity, 0);
}

function processedInputQty(scenario) {
  return scenario.events
    .filter((e) => e.eventType === 'processStart')
    .reduce((sum, e) => sum + e.quantity, 0);
}

function assertViewsMatch(scenario) {
  const start = scenario.startingCapital == null ? 0 : scenario.startingCapital;
  const views = Ledger.viewsFromEvents(scenario.events, start, scenario.periodEnd);
  assert.equal(views.table.cost, views.card.cost);
  assert.equal(views.table.revenue, views.card.revenue);
  assert.equal(views.table.cash, views.card.cash);
  assert.equal(views.table.roi, views.card.roi);
  assert.equal(views.table.endingBalance, views.card.endingBalance);
  assert.equal(views.calendar.revenue, views.card.revenue);
  assert.equal(views.calendar.cost, views.card.cost);
  assert.equal(scenario.revenue, views.table.revenue);
  assert.equal(scenario.cost, views.table.cost);
  assert.equal(scenario.endingBalance, views.table.endingBalance);
  if (views.graph.length) assert.equal(views.graph.at(-1).balance, views.card.endingBalance);
}

function assertCashNeverFinancesFuture(scenario) {
  let cash = scenario.startingCapital == null ? Infinity : scenario.startingCapital;
  for (const event of scenario.events) {
    if (event.eventType === 'payment' && event.amount != null) cash += event.amount;
    if ((event.eventType === 'purchase' || event.eventType === 'fertilize') && event.amount != null) {
      assert.ok(cash + 1e-9 >= event.amount, 'köp dag ' + event.day + ' saknar täckning');
      cash -= event.amount;
    }
    assert.ok(cash + 1e-9 >= 0, 'kassan blev negativ dag ' + event.day);
  }
}

describe('phase 3 and 4 share one ledger', () => {
  it('0% processing keeps T5 cash-flow totals', () => {
    const scenario = plan('Parsnip', T5);
    assert.equal(scenario.cost, 12000);
    assert.equal(scenario.revenue, 21000);
    assert.equal(scenario.cash, 9000);
    assert.equal(scenario.endingBalance, 11000);
    assert.equal(scenario.roi, 75);
  });

  it('T7 split is applied inside the ledger: 5, 8 and 12 processed potatoes', () => {
    for (const [percent, count, raw] of [[25, 5, 15], [40, 8, 12], [60, 12, 8]]) {
      const byPercent = plan('Potato', {...POTATO, processPercent: percent});
      const byCount = plan('Potato', {...POTATO, processCount: count});
      for (const scenario of [byPercent, byCount]) {
        assert.equal(harvestedQty(scenario), 20);
        assert.equal(processedInputQty(scenario), count);
        assert.equal(rawSoldQty(scenario), raw);
        assert.equal(rawSoldQty(scenario) + processedInputQty(scenario), 20);
        const processedPay = scenario.events
          .filter((e) => e.eventType === 'payment' && e.product === 'Pickles')
          .reduce((sum, e) => sum + e.amount, 0);
        const rawPay = scenario.events
          .filter((e) => e.eventType === 'payment' && e.product === 'Potato')
          .reduce((sum, e) => sum + e.amount, 0);
        assert.equal(processedPay, count * 210);
        assert.equal(rawPay, raw * 80);
        assertViewsMatch(scenario);
      }
    }
  });

  it('each harvested unit is recorded once as raw or processed, never both', () => {
    const scenario = plan('Potato', {...POTATO, processCount: 8});
    const harvest = scenario.events.find((e) => e.eventType === 'harvest');
    const rawSale = scenario.events.find((e) => (e.eventType === 'sell' || e.eventType === 'ship') && e.product === 'Potato');
    const starts = scenario.events.filter((e) => e.eventType === 'processStart');
    assert.equal(harvest.quantity, 20);
    assert.equal(rawSale.quantity, 12);
    assert.equal(starts.reduce((sum, e) => sum + e.quantity, 0), 8);
    assert.equal(scenario.events.filter((e) => e.eventType === 'sell' && e.product === 'Potato' && e.quantity === 20).length, 0);
  });

  it('processed shipping income cannot finance a purchase before payment', () => {
    const scenario = plan('Potato', {
      ...POTATO, period: 'season', processCount: 20, artisanSale: 'shipping', sellMethod: 'direct',
      capital: 1000, reinvest: true
    });
    const firstHarvest = scenario.events.find((e) => e.eventType === 'harvest');
    assert.equal(firstHarvest.day, 7);
    const picklePays = scenario.events.filter((e) => e.eventType === 'payment' && e.product === 'Pickles');
    assert.ok(picklePays.length > 0);
    const firstPayDay = Math.min(...picklePays.map((e) => e.day));
    assert.ok(firstPayDay > firstHarvest.day);
    const sameDayBuy = scenario.events.filter((e) => e.eventType === 'purchase' && e.day === firstHarvest.day);
    assert.equal(sameDayBuy.length, 0);
    const cashOnHarvest = Ledger.balanceOnDay(scenario.events, scenario.startingCapital, firstHarvest.day);
    assert.equal(cashOnHarvest, 0);
    const nextPlant = scenario.events
      .filter((e) => (e.eventType === 'plant' || e.eventType === 'replant') && e.day > 1)
      .map((e) => e.day)[0];
    assert.ok(nextPlant == null || nextPlant >= firstPayDay);
    assertCashNeverFinancesFuture(scenario);
    assertViewsMatch(scenario);
  });

  it('direct processed payment can finance a later purchase only on the payment day', () => {
    const scenario = plan('Potato', {
      ...POTATO, period: 'season', processCount: 20, artisanSale: 'direct',
      capital: 1000, reinvest: true
    });
    const firstHarvest = scenario.events.find((e) => e.eventType === 'harvest');
    const picklePay = scenario.events.find((e) => e.eventType === 'payment' && e.product === 'Pickles');
    assert.ok(picklePay);
    assert.ok(picklePay.day > firstHarvest.day);
    assert.equal(scenario.events.filter((e) => e.eventType === 'purchase' && e.day === firstHarvest.day).length, 0);
    assertCashNeverFinancesFuture(scenario);
  });

  it('artisan comparison revenue matches ledger payments for the same split', () => {
    const comparison = Artisan.compareHarvest({
      scenarioId: 't7-potato', crop: 'Potato', units: 20, count: 5,
      machine: 'preservesJar', machineCount: 1, harvestDay: 7, saleMode: 'direct', quality: 'normal'
    });
    const scenario = plan('Potato', {...POTATO, processCount: 5});
    assert.equal(comparison.processedUnits, 5);
    assert.equal(comparison.rawUnits, 15);
    assert.equal(scenario.revenue, comparison.scenarioRevenue);
  });
});

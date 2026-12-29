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

const T5 = {
  group: 'S', day: 1, period: 'season', plants: 100, desired: 100,
  quality: 0, qualityMode: 'normal', shops: ['pierre'], source: 'pierre',
  capital: 2000, reinvest: true, sellMethod: 'direct'
};

function harvestDays(scenario) {
  return scenario.events.filter((e) => e.eventType === 'harvest').map((e) => e.day);
}

function plantDays(scenario) {
  return scenario.events.filter((e) => e.eventType === 'plant' || e.eventType === 'replant').map((e) => e.day);
}

function purchaseCount(scenario) {
  return scenario.events.filter((e) => e.eventType === 'purchase' && e.crop === 'Parsnip').length;
}

function assertEventShape(event) {
  for (const key of ['id', 'scenarioId', 'day', 'eventType', 'crop', 'product', 'quantity', 'quality', 'amount', 'batch', 'source', 'destination', 'dependencies']) {
    assert.ok(Object.prototype.hasOwnProperty.call(event, key), 'saknat fält ' + key);
  }
  assert.ok(Array.isArray(event.dependencies));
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

describe('ledger event list and authoritative balance', () => {
  it('every event has the shared fields and ledger balance matches start + in - out', () => {
    const scenario = plan('Parsnip', T5);
    assert.ok(scenario.events.length > 0);
    scenario.events.forEach(assertEventShape);
    const totals = Ledger.summarize(scenario.events, scenario.startingCapital, scenario.periodEnd);
    assert.equal(totals.endingBalance, scenario.startingCapital + totals.inflows - totals.outflows);
    assert.equal(scenario.endingBalance, totals.endingBalance);
    assert.equal(scenario.revenue, totals.inflows);
    assert.equal(scenario.cost, totals.outflows);
  });

  it('table, card, graph and calendar read the same amounts from the same events', () => {
    const scenario = plan('Parsnip', T5);
    const views = Ledger.viewsFromEvents(scenario.events, scenario.startingCapital, scenario.periodEnd);
    assert.equal(views.table.cost, views.card.cost);
    assert.equal(views.table.revenue, views.card.revenue);
    assert.equal(views.table.cash, views.card.cash);
    assert.equal(views.table.roi, views.card.roi);
    assert.equal(views.table.endingBalance, views.card.endingBalance);
    assert.equal(views.graph.at(-1).balance, views.card.endingBalance);
    assert.equal(views.calendar.revenue, views.card.revenue);
    assert.equal(views.calendar.cost, views.card.cost);
    assert.equal(scenario.revenue, views.table.revenue);
    assert.equal(scenario.cost, views.table.cost);
    assert.equal(scenario.endingBalance, views.table.endingBalance);
  });

  it('harvest, sale and payment are separate events', () => {
    const scenario = plan('Parsnip', T5);
    const harvest = scenario.events.find((e) => e.eventType === 'harvest' && e.day === 5);
    const sale = scenario.events.find((e) => e.eventType === 'sell' && e.day === 5);
    const payment = scenario.events.find((e) => e.eventType === 'payment' && e.day === 5);
    assert.ok(harvest);
    assert.ok(sale);
    assert.ok(payment);
    assert.ok(sale.dependencies.includes(harvest.id));
    assert.ok(payment.dependencies.includes(sale.id));
    assert.equal(harvest.amount, 0);
    assert.equal(payment.amount, 3500);
  });

  it('each harvested unit is recorded exactly once as a whole number', () => {
    const scenario = plan('Potato', {
      group: 'S', day: 1, period: 'first', plants: 4, desired: 4, quality: 0,
      qualityMode: 'normal', shops: ['pierre'], capital: 400, reinvest: true, sellMethod: 'direct',
      outcome: 'expected'
    });
    const harvests = scenario.events.filter((e) => e.eventType === 'harvest');
    const sold = scenario.events.filter((e) => e.eventType === 'sell');
    const harvestedQty = harvests.reduce((sum, e) => sum + e.quantity, 0);
    const soldQty = sold.reduce((sum, e) => sum + e.quantity, 0);
    assert.equal(harvestedQty, 4);
    assert.equal(soldQty, 4);
    for (const event of harvests.concat(sold)) {
      assert.equal(event.quantity, Math.floor(event.quantity));
      assert.ok(Number.isInteger(event.quantity));
    }
  });

  it('cash never finances a purchase with future income', () => {
    assertCashNeverFinancesFuture(plan('Parsnip', T5));
    assertCashNeverFinancesFuture(plan('Parsnip', {...T5, sellMethod: 'shipping'}));
  });

  it('ledger accepts a later processing event type without changing cash rules', () => {
    const events = [
      {id: 'e1', scenarioId: 'demo', day: 1, eventType: 'purchase', crop: 'Potato', product: 'Potato Seeds', quantity: 1, quality: null, amount: 50, batch: 'b1', source: 'pierre', destination: 'inventory', dependencies: []},
      {id: 'e2', scenarioId: 'demo', day: 7, eventType: 'harvest', crop: 'Potato', product: 'Potato', quantity: 1, quality: 'normal', amount: 0, batch: 'b1', source: 'farm', destination: 'inventory', dependencies: ['e1']},
      {id: 'e3', scenarioId: 'demo', day: 7, eventType: 'process', crop: 'Potato', product: 'Pickles', quantity: 1, quality: 'normal', amount: 0, batch: 'b1', source: 'inventory', destination: 'preserves-jar', dependencies: ['e2']},
      {id: 'e4', scenarioId: 'demo', day: 8, eventType: 'payment', crop: 'Potato', product: 'Pickles', quantity: 1, quality: 'normal', amount: 140, batch: 'b1', source: 'shipping', destination: 'wallet', dependencies: ['e3']}
    ];
    const totals = Ledger.summarize(events, 50, 28);
    assert.equal(totals.outflows, 50);
    assert.equal(totals.inflows, 140);
    assert.equal(totals.endingBalance, 140);
  });
});

describe('T5 Parsnip direct sale with reinvestment', () => {
  it('six harvests, six purchases, 12000 spent, 21000 income, net 9000, balance 11000, ROI 75%', () => {
    const scenario = plan('Parsnip', T5);
    assert.deepEqual(harvestDays(scenario), [5, 9, 13, 17, 21, 25]);
    assert.equal(purchaseCount(scenario), 6);
    assert.equal(scenario.cost, 12000);
    assert.equal(scenario.revenue, 21000);
    assert.equal(scenario.cash, 9000);
    assert.equal(scenario.endingBalance, 11000);
    assert.equal(scenario.roi, 75);
    assert.equal(plantDays(scenario).includes(25), false);
    assert.equal(scenario.events.some((e) => (e.eventType === 'plant' || e.eventType === 'replant') && e.day === 25), false);
    assert.equal(scenario.paidWithinPeriod, 21000);
    assert.equal(scenario.paidLater, 0);
  });
});

describe('T6 Parsnip shipping bin and reserved cash', () => {
  const t6 = {...T5, sellMethod: 'shipping'};

  it('day 5 has no money after harvest and next sowing waits for payment on day 6', () => {
    const scenario = plan('Parsnip', t6);
    const day5Payments = scenario.events.filter((e) => e.eventType === 'payment' && e.day === 5);
    const day5Purchases = scenario.events.filter((e) => e.eventType === 'purchase' && e.day === 5);
    const day5Harvest = scenario.events.find((e) => e.eventType === 'harvest' && e.day === 5);
    assert.ok(day5Harvest);
    assert.equal(day5Payments.length, 0);
    assert.equal(day5Purchases.length, 0);
    const cashOnDay5 = Ledger.balanceOnDay(scenario.events, scenario.startingCapital, 5);
    assert.equal(cashOnDay5, 0);
    const nextPlant = plantDays(scenario).find((day) => day > 1);
    assert.equal(nextPlant, 6);
    const day6Payment = scenario.events.find((e) => e.eventType === 'payment' && e.day === 6);
    assert.ok(day6Payment);
    assert.equal(day6Payment.amount, 3500);
    assert.ok(scenario.events.some((e) => (e.eventType === 'plant' || e.eventType === 'replant') && e.day === 6));
  });

  it('reinvestment off and no reserved capital makes no new purchase', () => {
    const scenario = plan('Parsnip', {...t6, reinvest: false});
    assert.equal(purchaseCount(scenario), 1);
    assert.deepEqual(harvestDays(scenario), [5]);
    assert.equal(plantDays(scenario).filter((day) => day > 1).length, 0);
    assert.equal(scenario.cost, 2000);
    assert.equal(scenario.revenue, 3500);
    assert.equal(scenario.endingBalance, 3500);
    assert.match(scenario.cashShortfall || scenario.skipReason || '', /pengar|återinvestering|kapital/i);
  });
});

describe('cash calendar extras', () => {
  it('shipping payment after the last season day is reported as later income', () => {
    const scenario = plan('Parsnip', {
      group: 'S', day: 24, period: 'season', plants: 1, desired: 1, quality: 0,
      qualityMode: 'normal', shops: ['pierre'], capital: 20, reinvest: false, sellMethod: 'shipping'
    });
    assert.deepEqual(harvestDays(scenario), [28]);
    assert.equal(scenario.paidWithinPeriod, 0);
    assert.equal(scenario.paidLater, 35);
    assert.equal(scenario.periodEndBalance, 0);
    assert.equal(scenario.endingBalance, 35);
  });

  it('counts work days and sow, harvest and replant actions', () => {
    const scenario = plan('Parsnip', T5);
    assert.equal(scenario.workDays, 7);
    assert.ok(scenario.actionCount >= 12);
    assert.equal(scenario.paybackDay, 5);
    const views = Ledger.viewsFromEvents(scenario.events, scenario.startingCapital, scenario.periodEnd);
    assert.equal(views.calendar.workDays, scenario.workDays);
    assert.equal(views.calendar.actionCount, scenario.actionCount);
  });
});

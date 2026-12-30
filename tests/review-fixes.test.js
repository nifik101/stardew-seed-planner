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

function calc(name, opts) {
  return Economy.calculate(crop(name), opts);
}

const POTATO_QUEUE = {
  group: 'S', day: 1, period: 'season', desired: 15, plants: 15,
  capital: 5000, shops: ['pierre'], source: 'pierre',
  quality: 0, qualityMode: 'normal', sellMethod: 'direct', reinvest: true,
  processPercent: 100, artisanMachine: 'preservesJar', artisanMachines: 1, artisanSale: 'direct'
};

const PARSNIP_REWARD = {
  group: 'S', day: 1, period: 'season', desired: 15, plants: 15,
  capital: 5000, source: 'reward', quality: 0, qualityMode: 'normal',
  sellMethod: 'direct', reinvest: true
};

const STRAWBERRY_DAY_14 = {
  group: 'S', day: 14, period: 'season', desired: 15, plants: 15,
  source: 'egg', quality: 0, qualityMode: 'normal',
  sellMethod: 'direct', reinvest: true
};

function harvestQty(scenario) {
  return scenario.events.filter((e) => e.eventType === 'harvest').reduce((sum, e) => sum + e.quantity, 0);
}

function processedQty(scenario) {
  return scenario.events.filter((e) => e.eventType === 'processStart').reduce((sum, e) => sum + e.quantity, 0);
}

function rawSoldQty(scenario) {
  return scenario.events
    .filter((e) => e.eventType === 'sell' || e.eventType === 'ship')
    .filter((e) => !e.product || e.product === e.crop)
    .reduce((sum, e) => sum + e.quantity, 0);
}

function machineJobs(scenario) {
  const starts = scenario.events.filter((e) => e.eventType === 'processStart');
  const finishes = scenario.events.filter((e) => e.eventType === 'processFinish');
  return starts.map((start) => {
    const finish = finishes.find((event) => event.dependencies.includes(start.id));
    return {start: start.day, finish: finish ? finish.day : null, machine: start.destination, batch: start.batch};
  });
}

function assertNoOverlappingJobs(scenario, machineCount) {
  const jobs = machineJobs(scenario);
  for (const job of jobs) {
    assert.ok(job.finish != null, 'jobb saknar processFinish');
    assert.ok(job.finish >= job.start, 'jobb slutar före start');
  }
  const days = new Set();
  for (const job of jobs) {
    days.add(job.start);
    days.add(job.finish);
  }
  for (const day of days) {
    const busy = jobs.filter((job) => job.start <= day && day < job.finish).length;
    assert.ok(busy <= machineCount, 'dag ' + day + ' hade ' + busy + ' samtidiga jobb med ' + machineCount + ' maskiner');
    const started = jobs.filter((job) => job.start === day).length;
    assert.ok(started <= machineCount, 'dag ' + day + ' startade ' + started + ' jobb med ' + machineCount + ' maskiner');
  }
}

function finishedProcessedBy(scenario, day) {
  return scenario.events
    .filter((e) => e.eventType === 'processFinish' && e.day <= day)
    .reduce((sum, e) => sum + e.quantity, 0);
}

function paidProcessedBy(scenario, day) {
  return scenario.events
    .filter((e) => e.eventType === 'payment' && e.product && e.product !== e.crop && e.day <= day)
    .reduce((sum, e) => sum + e.quantity, 0);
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

function assertViewsMatch(scenario) {
  const start = scenario.startingCapital == null ? 0 : scenario.startingCapital;
  const views = Ledger.viewsFromEvents(scenario.events, start, scenario.periodEnd);
  assert.equal(views.table.cost, views.card.cost);
  assert.equal(views.table.revenue, views.card.revenue);
  assert.equal(views.table.cash, views.card.cash);
  assert.equal(views.table.endingBalance, views.card.endingBalance);
  assert.equal(views.calendar.revenue, views.card.revenue);
  assert.equal(scenario.revenue, views.table.revenue);
  assert.equal(scenario.endingBalance, views.table.endingBalance);
  if (views.graph.length) assert.equal(views.graph.at(-1).balance, views.card.endingBalance);
}

function plantedSeedQty(scenario) {
  return scenario.events
    .filter((e) => e.eventType === 'plant' || e.eventType === 'replant')
    .reduce((sum, e) => sum + e.quantity, 0);
}

function inventorySeedQty(scenario) {
  return scenario.events
    .filter((e) => e.eventType === 'inventory')
    .reduce((sum, e) => sum + e.quantity, 0);
}

function purchasedSeedQty(scenario) {
  return scenario.events
    .filter((e) => e.eventType === 'purchase' && e.product && /Seeds$/.test(e.product))
    .reduce((sum, e) => sum + e.quantity, 0);
}

describe('review: persistent machine capacity', () => {
  it('Preserves Jar potato recipe is 4000 minutes and finishes two days after a 06:00 load', () => {
    const recipe = Artisan.recipeFor('Potato', 'preservesJar');
    assert.equal(recipe.processMinutes, 4000);
    assert.equal(Artisan.readyOffsetDays(4000, 0), 2);
    assert.equal(recipe.processDays, 2);
  });

  it('one jar starting day 7 finishes 8 potatoes by day 28', () => {
    const scenario = plan('Potato', POTATO_QUEUE);
    assert.equal(harvestQty(scenario), 60);
    assert.equal(processedQty(scenario), 60);
    assert.equal(rawSoldQty(scenario), 0);
    assert.equal(finishedProcessedBy(scenario, 28), 8);
    assert.equal(paidProcessedBy(scenario, 28), 8);
    const paidWithin = scenario.events
      .filter((e) => e.eventType === 'payment' && e.product === 'Pickles' && e.day <= 28)
      .reduce((sum, e) => sum + e.amount, 0);
    assert.equal(paidWithin, 1680);
    assert.equal(scenario.paidWithinPeriod, 1680);
    assert.ok(scenario.unfinishedProcessed > 0);
    assert.equal(scenario.unfinishedProcessed, 52);
    assertNoOverlappingJobs(scenario, 1);
    assertCashNeverFinancesFuture(scenario);
    assertViewsMatch(scenario);
  });

  it('shared queue with 1, 2 and 5 machines never overlaps jobs across harvests', () => {
    for (const machines of [1, 2, 5]) {
      const scenario = plan('Potato', {...POTATO_QUEUE, artisanMachines: machines});
      assert.equal(harvestQty(scenario), 60);
      assert.equal(processedQty(scenario) + rawSoldQty(scenario), 60);
      assertNoOverlappingJobs(scenario, machines);
      const expectedBy28 = Math.min(60, machines * 8);
      assert.equal(finishedProcessedBy(scenario, 28), expectedBy28);
      assert.equal(paidProcessedBy(scenario, 28), expectedBy28);
      assert.equal(scenario.unfinishedProcessed, 60 - expectedBy28);
      assertCashNeverFinancesFuture(scenario);
    }
  });

  it('a later harvest waits for the machine that is still busy', () => {
    const scenario = plan('Potato', POTATO_QUEUE);
    const starts = scenario.events.filter((e) => e.eventType === 'processStart');
    // The 15th batch from day 7 ends on day 44 at 19:20, so the day 13 harvest starts then.
    assert.equal(starts[15].day, 44);
    const firstFinish = scenario.events.find((e) => e.eventType === 'processFinish');
    assert.equal(firstFinish.day, 9);
  });

  it('capacity continues across the season boundary and payment waits for finish', () => {
    const scenario = plan('Potato', POTATO_QUEUE);
    const lateFinish = scenario.events.filter((e) => e.eventType === 'processFinish' && e.day > 28);
    assert.ok(lateFinish.length > 0);
    for (const finish of lateFinish) {
      const pay = scenario.events.find((e) => e.eventType === 'payment' && e.dependencies.includes(finish.id)
        || (e.eventType === 'payment' && e.product === 'Pickles' && e.batch === finish.batch && e.day >= finish.day));
      assert.ok(pay, 'betalning saknas för färdig sats ' + finish.batch);
      assert.ok(pay.day >= finish.day);
    }
    assert.ok(scenario.paidLater > 0);
    assert.equal(scenario.endingBalance, scenario.startingCapital + scenario.revenue - scenario.cost);
  });
});

describe('review: limited free seed stock', () => {
  for (const desired of [10, 15, 20]) {
    it('reward Parsnip with ' + desired + ' desired plants uses the 15 gift seeds once', () => {
      const scenario = plan('Parsnip', {...PARSNIP_REWARD, desired, plants: desired});
      const expectedPlants = Math.min(desired, 15);
      if (desired === 10) {
        assert.equal(scenario.harvests, 2);
        assert.equal(scenario.units, 15);
        assert.equal(scenario.revenue, 525);
        assert.deepEqual(scenario.calendarDays, [5, 9]);
      } else {
        assert.equal(scenario.harvests, 1);
        assert.equal(scenario.units, 15);
        assert.equal(scenario.revenue, 525);
        assert.deepEqual(scenario.calendarDays, [5]);
      }
      assert.equal(scenario.plantsPlanted, expectedPlants);
      assert.equal(inventorySeedQty(scenario), 15);
      assert.equal(purchasedSeedQty(scenario), 0);
      assert.equal(plantedSeedQty(scenario), 15);
      assert.equal(scenario.cost, 0);
      const economy = calc('Parsnip', {...PARSNIP_REWARD, desired, plants: desired});
      assert.equal(scenario.harvests, economy.harvests);
      assert.equal(scenario.units, economy.unitsGuaranteed);
      assert.equal(scenario.revenue, economy.revenue);
    });
  }
});

describe('review: strawberry availability', () => {
  it('Spring 14 Egg Festival with no stock buys nothing and harvests nothing', () => {
    const scenario = plan('Strawberry', STRAWBERRY_DAY_14);
    assert.equal(scenario.harvests, 0);
    assert.equal(scenario.units, 0);
    assert.equal(scenario.revenue, null);
    assert.equal(scenario.plants, 0);
    assert.equal(scenario.events.filter((e) => e.eventType === 'purchase').length, 0);
    assert.equal(scenario.events.filter((e) => e.eventType === 'plant' || e.eventType === 'replant').length, 0);
    assert.equal(scenario.events.filter((e) => e.eventType === 'harvest').length, 0);
    assert.match(scenario.skipReason || '', /jordgubb|Egg Festival|frön/i);
    const economy = calc('Strawberry', STRAWBERRY_DAY_14);
    assert.equal(economy.harvests, 0);
    assert.equal(economy.revenue, null);
  });

  it('day 13 still allows Egg Festival purchase', () => {
    const scenario = plan('Strawberry', {...STRAWBERRY_DAY_14, day: 13});
    assert.ok(scenario.harvests > 0);
    assert.equal(scenario.plantDays[0], 13);
    assert.ok(scenario.events.some((e) => e.eventType === 'purchase' && e.day === 13));
  });

  it('owned strawberry stock still plants after day 13', () => {
    const scenario = plan('Strawberry', {...STRAWBERRY_DAY_14, seedInventory: 15});
    assert.equal(scenario.plantDays[0], 14);
    assert.ok(scenario.harvests > 0);
    assert.equal(purchasedSeedQty(scenario), 0);
    assert.equal(inventorySeedQty(scenario), 15);
    assert.equal(scenario.cost, 0);
  });

  it('Spring 1 Egg Festival still plants on day 13', () => {
    const scenario = plan('Strawberry', {
      group: 'S', day: 1, period: 'season', desired: 15, plants: 15,
      source: 'egg', quality: 0, qualityMode: 'normal', sellMethod: 'direct', reinvest: true
    });
    assert.equal(scenario.plantDays[0], 13);
    assert.deepEqual(scenario.calendarDays, [21, 25]);
    assert.equal(scenario.harvests, 2);
    assert.equal(scenario.cost, 1500);
    assert.equal(scenario.revenue, 3600);
  });
});

describe('cross-regression: economy and ledger share planting rules', () => {
  const shared = {quality: 0, qualityMode: 'normal', sellMethod: 'direct', reinvest: true};

  function sameOutcome(name, opts, fields) {
    const economy = calc(name, opts);
    const ledger = plan(name, opts);
    for (const field of fields) {
      assert.equal(ledger[field], economy[field], name + ' ' + field + ' skiljer sig');
    }
    return {economy, ledger};
  }

  it('limited seed inventory matches', () => {
    sameOutcome('Parsnip', {...shared, group: 'S', day: 1, period: 'season', desired: 20, plants: 20, source: 'reward', capital: 4000, maxTiles: 20},
      ['harvests', 'plants', 'revenue']);
  });

  it('unavailable seed sources do not become free', () => {
    const {ledger} = sameOutcome('Blueberry', {...shared, group: 'U', day: 1, period: 'season', desired: 1, plants: 1, shops: ['joja']},
      ['harvests']);
    assert.equal(ledger.cost, null);
    assert.notEqual(ledger.cost, 0);
    const unknown = plan('Ancient Fruit', {...shared, group: 'S', day: 1, period: 'continuous', desired: 1, plants: 1, source: 'all'});
    assert.equal(unknown.costKind, 'unknown');
    assert.equal(unknown.cost, null);
    assert.ok(unknown.harvests > 0);
  });

  it('festival dates match before, on and after day 13', () => {
    sameOutcome('Strawberry', {...shared, group: 'S', day: 1, period: 'season', desired: 15, plants: 15, source: 'egg'},
      ['harvests', 'cost', 'revenue']);
    sameOutcome('Strawberry', {...shared, group: 'S', day: 13, period: 'season', desired: 5, plants: 5, source: 'egg'},
      ['harvests']);
    sameOutcome('Strawberry', {...shared, group: 'S', day: 14, period: 'season', desired: 15, plants: 15, source: 'egg'},
      ['harvests']);
  });

  it('zero capital plants nothing', () => {
    const {ledger} = sameOutcome('Parsnip', {...shared, group: 'S', day: 1, period: 'season', desired: 10, plants: 10, shops: ['pierre'], capital: 0},
      ['harvests', 'plants']);
    assert.equal(ledger.harvests, 0);
    assert.match(ledger.skipReason || '', /kapital/i);
  });

  it('insufficient grow time plants nothing', () => {
    sameOutcome('Parsnip', {...shared, group: 'S', day: 25, period: 'season', desired: 1, plants: 1, shops: ['pierre'], capital: 20},
      ['harvests']);
  });

  it('fertilizer cost follows planted tiles', () => {
    const {ledger, economy} = sameOutcome('Parsnip', {
      ...shared, group: 'S', day: 15, period: 'first', desired: 20, plants: 20,
      source: 'reward', capital: 4000, maxTiles: 20, fertilizer: 'basic', year: 1
    }, ['harvests', 'plants']);
    assert.equal(ledger.plants, 15);
    assert.equal(economy.fertilizerCost, 1500);
    assert.equal(ledger.events.filter((e) => e.eventType === 'fertilize').reduce((s, e) => s + e.amount, 0), 1500);
  });

  it('multiple harvests and regrowth match when capital covers every cycle', () => {
    sameOutcome('Parsnip', {...shared, group: 'S', day: 1, period: 'season', desired: 10, plants: 10, shops: ['pierre']},
      ['harvests', 'units', 'revenue', 'cost']);
    sameOutcome('Blueberry', {...shared, group: 'U', day: 1, period: 'season', desired: 1, plants: 1, shops: ['pierre']},
      ['harvests', 'units', 'cost']);
  });

  it('greenhouse ignores farm season limits', () => {
    const {ledger, economy} = sameOutcome('Parsnip', {
      ...shared, group: 'S', day: 1, period: 'season', desired: 1, plants: 1,
      shops: ['pierre'], location: 'greenhouse', horizonDays: 28
    }, ['harvests']);
    assert.ok(economy.harvests > 0);
    assert.equal(ledger.harvests, economy.harvests);
  });

  it('partial processing records each harvested unit once', () => {
    const scenario = plan('Potato', {
      ...POTATO_QUEUE, desired: 20, plants: 20, period: 'first', processPercent: 40, processCount: 8
    });
    assert.equal(harvestQty(scenario), 20);
    assert.equal(processedQty(scenario), 8);
    assert.equal(rawSoldQty(scenario), 12);
    assert.equal(processedQty(scenario) + rawSoldQty(scenario), harvestQty(scenario));
  });

  it('delayed shipping payment cannot fund the next purchase', () => {
    const scenario = plan('Parsnip', {
      group: 'S', day: 1, period: 'season', plants: 100, desired: 100,
      quality: 0, qualityMode: 'normal', shops: ['pierre'], source: 'pierre',
      capital: 2000, reinvest: true, sellMethod: 'shipping'
    });
    assert.equal(scenario.events.filter((e) => e.eventType === 'payment' && e.day === 5).length, 0);
    assert.equal(scenario.events.filter((e) => e.eventType === 'purchase' && e.day === 5).length, 0);
    const nextPlant = scenario.plantDays.find((day) => day > 1);
    assert.equal(nextPlant, 6);
    assertCashNeverFinancesFuture(scenario);
  });

  it('processed shipping income waits until the morning after finish', () => {
    const scenario = plan('Potato', {...POTATO_QUEUE, artisanSale: 'shipping'});
    const finish = scenario.events.find((e) => e.eventType === 'processFinish');
    const pay = scenario.events.find((e) => e.eventType === 'payment' && e.product === 'Pickles');
    assert.ok(finish);
    assert.ok(pay);
    assert.equal(pay.day, finish.day + 1);
    assertCashNeverFinancesFuture(scenario);
    assertNoOverlappingJobs(scenario, 1);
  });
});

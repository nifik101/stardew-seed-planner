'use strict';

const {describe, it} = require('node:test');
const assert = require('node:assert/strict');
const Economy = require('../web/economy.js');
const Artisan = require('../web/artisan.js');
const Ledger = require('../web/ledger.js');
const Processing = require('../web/processing.js');

const crop = (name) => Economy.cropByName(name);
const base = {group: 'S', day: 1, period: 'first', desired: 4, capital: 10000,
  qualityMode: 'normal', sellMethod: 'direct', reinvest: true, source: 'pierre'};
const plan = (name, opts) => Ledger.planScenario(crop(name), {...base, ...opts});
const best = (machines, goal) => Processing.create({method: 'best', machines, goal});
const run = (name, settings, opts) => Processing.planCrop(crop(name), {...base, ...opts}, settings);
const until = (end, over) => ({horizonDays: end, ...over});

// Four Potato cost 200 g and are harvested on day 7 for 80 g each. One Preserves Jar makes
// Pickles for 210 g every 4 000 minutes: ready on day 9, 12, 14 and 17. Juice is 180 g.
describe('best per crop, counted by hand', () => {
  const jar = best({preservesJar: 1});

  it('raw wins on a short horizon', () => {
    const r = run('Potato', jar, until(8));
    assert.equal(r.method, 'raw');
    assert.equal(r.best.value, 4 * 80 - 200);
    assert.equal(r.best.gain, 0);
    assert.equal(plan('Potato', until(8, {processCount: 1, artisanMachine: 'preservesJar', artisanMachines: 1})).cash, 3 * 80 - 200);
  });

  it('processing wins on a long horizon', () => {
    const r = run('Potato', jar, until(20));
    assert.equal(r.method, 'preservesJar');
    assert.equal(r.count, 4);
    assert.equal(r.best.value, 4 * 210 - 200);
    assert.equal(r.best.gain, 4 * (210 - 80));
    assert.equal(r.plan.completionDay, 17);
    const direct = plan('Potato', until(20, {processCount: 4, artisanMachine: 'preservesJar', artisanMachines: 1}));
    assert.deepEqual(r.plan.events, direct.events);
  });

  it('partial processing wins in between', () => {
    const r = run('Potato', jar, until(12));
    assert.equal(r.method, 'preservesJar');
    assert.equal(r.count, 2);
    assert.equal(r.totals.raw, 2);
    assert.equal(r.best.value, 2 * 210 + 2 * 80 - 200);
    assert.equal(r.best.gain, 2 * 130);
  });

  // Juice takes 6 000 minutes and is ready on day 11.
  it('another number of machines changes the winner', () => {
    const one = best({preservesJar: 1, keg: 1});
    const a = run('Potato', one, until(11));
    assert.deepEqual([a.method, a.count, a.best.value], ['preservesJar', 1, 210 + 3 * 80 - 200]);
    const b = run('Potato', Processing.setMachines(one, 'keg', 4), until(11));
    assert.deepEqual([b.method, b.count, b.best.value], ['keg', 4, 4 * 180 - 200]);
  });
});

describe('goals and ranking', () => {
  it('defaults to net within the period', () => {
    assert.equal(Processing.create({method: 'best'}).goal, 'cash');
    assert.equal(Processing.create({goal: 'hours'}).goal, 'cash');
  });

  it('final profit and ROI count later money and keep it separate', () => {
    const r = run('Potato', best({preservesJar: 1}, 'profit'), until(8));
    assert.equal(r.count, 4);
    assert.equal(r.best.value, 640);
    assert.equal(r.plan.cash, -200);
    assert.equal(r.plan.paidLater, 840);
    assert.equal(r.plan.completionDay, 17);
    const roi = run('Potato', best({preservesJar: 1}, 'roi'), until(8));
    assert.equal(roi.best.value, 320);
    assert.equal(roi.best.gain, 320 - 60);
  });

  it('ranks every crop by the chosen goal', () => {
    const crops = ['Potato', 'Parsnip', 'Cauliflower', 'Kale', 'Tulip'].map(crop);
    const field = {cash: 'cash', profit: 'projectedProfit', roi: 'roi'};
    for (const goal of Processing.GOALS) {
      const rows = Processing.compare(crops, {...base, ...until(14), desired: 10}, best({preservesJar: 3, keg: 3}, goal));
      const values = rows.map((r) => r.plan[field[goal]]);
      assert.deepEqual(values, values.slice().sort((x, y) => y - x), goal);
      assert.deepEqual(rows.map((r) => r.best.value), values);
    }
  });

  it('ROI is undefined without cost and unknown cost never wins', () => {
    const s = best({preservesJar: 5}, 'roi');
    const free = run('Parsnip', s, until(10, {source: 'reward'}));
    assert.equal(free.plan.cost, 0);
    assert.equal(free.best.value, null);
    assert.equal(free.best.gain, null);
    assert.equal(free.best.used, 'profit');
    assert.equal(free.count, 4);

    const unknown = run('Potato', s, until(10, {fertilizer: 'deluxe'}));
    assert.equal(unknown.plan.cost, null);
    assert.equal(unknown.best.value, null);
    assert.equal(unknown.best.reason, 'unknownCost');
    assert.equal(unknown.method, 'raw');

    for (const goal of Processing.GOALS) {
      const rows = Processing.compare(['Carrot', 'Tulip'].map(crop), {...base, ...until(20), source: 'all'}, best({keg: 5}, goal));
      assert.deepEqual(rows.map((r) => r.name), ['Tulip', 'Carrot'], goal);
    }
  });

  it('explains why a crop stays raw', () => {
    assert.equal(run('Tulip', best({keg: 5}), until(20)).best.reason, 'noRecipe');
    assert.equal(run('Potato', best({dehydrator: 5}), until(20)).best.reason, 'noCapacity');
    assert.equal(run('Melon', best({dehydrator: 5}), until(20, {group: 'U', desired: 3})).best.reason, 'tooFew');
  });

  it('a row choice overrides the search and a new goal clears it', () => {
    const s = Processing.setRow(best({preservesJar: 1}), 'Potato', {method: 'raw'});
    const r = run('Potato', s, until(20));
    assert.equal(r.method, 'raw');
    assert.equal(r.custom, true);
    assert.equal(run('Potato', Processing.setGoal(s, 'profit'), until(20)).method, 'preservesJar');
  });
});

describe('search', () => {
  it('tries every whole count in small cases, in whole batches', () => {
    const r = run('Melon', best({keg: 2, dehydrator: 1}), until(28, {group: 'U', desired: 12}));
    assert.equal(r.best.exhaustive, true);
    assert.deepEqual(r.best.tested.map((t) => [t.method, t.counts]), [
      ['keg', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]], ['dehydrator', [5, 10]]]);
    assert.equal(r.best.alternatives, 15);
  });

  it('matches a full sweep through the ledger with reinvestment', () => {
    const opts = {period: 'season', horizonDays: 28, desired: 16, capital: 300};
    for (const goal of Processing.GOALS) {
      const r = run('Potato', best({preservesJar: 3, keg: 4}, goal), opts);
      assert.equal(r.best.exhaustive, true);
      let top = Processing.score(plan('Potato', opts), goal);
      for (const [artisanMachine, artisanMachines] of [['preservesJar', 3], ['keg', 4]]) {
        for (let processCount = 1; processCount <= 16; processCount++) {
          top = Math.max(top, Processing.score(plan('Potato', {...opts, processCount, artisanMachine, artisanMachines}), goal));
        }
      }
      assert.equal(r.best.value, top, goal);
    }
  });

  it('reports the tested alternatives when the search is limited', () => {
    const r = run('Potato', best({preservesJar: 5, keg: 5}), {period: 'season', horizonDays: 28, desired: 100});
    assert.equal(r.best.exhaustive, false);
    assert.equal(r.best.tested.length, 2);
    for (const t of r.best.tested) {
      assert.ok(t.counts.includes(100) && t.counts.includes(5));
      assert.ok(t.counts.length < 100);
    }
    assert.ok(r.best.tested.find((t) => t.method === r.method).counts.includes(r.count));
  });

  it('the limited search finds the best count in cases it used to miss', () => {
    const season = {period: 'season', source: 'all', compact: true};
    const melon = run('Melon', best({preservesJar: 20, keg: 8, dehydrator: 5, cask: 5}, 'profit'),
      {...season, group: 'U', year: 2, capital: 2000, desired: 53, maxTiles: 53, horizonDays: 28, sellMethod: 'shipping'});
    assert.deepEqual([melon.best.exhaustive, melon.method, melon.count, melon.best.value], [false, 'cask', 19, 39685]);
    const wheat = run('Wheat', best({preservesJar: 5, keg: 5, dehydrator: 5, cask: 5}, 'profit'),
      {...season, group: 'U', capital: 1500, desired: 100, maxTiles: 100, horizonDays: 28});
    assert.equal(wheat.best.value, 122450);
    const choy = run('Bok Choy', best({preservesJar: 5, keg: 5}),
      {...season, group: 'F', capital: 150, desired: 59, maxTiles: 59, horizonDays: 21, sellMethod: 'shipping'});
    assert.equal(choy.best.value, 2070);
  });

  it('a search narrowed by scarce capital still covers every reachable count', () => {
    const opts = {period: 'season', source: 'all', capital: 100, desired: 54, maxTiles: 54, horizonDays: 14, compact: true};
    const r = run('Potato', best({preservesJar: 5, keg: 5}, 'profit'), opts);
    assert.equal(r.best.exhaustive, true);
    let top = -Infinity;
    for (const artisanMachine of ['preservesJar', 'keg']) {
      for (let processCount = 0; processCount <= 54; processCount++) {
        top = Math.max(top, plan('Potato', {...opts, processCount, artisanMachine, artisanMachines: 5}).projectedProfit);
      }
    }
    assert.equal(r.best.value, top);
  });

  it('the series over end days agrees with a search per end day', () => {
    const cases = [
      ['Potato', {capital: 400, desired: 40}, 'cash'],
      ['Wheat', {group: 'U', capital: 600, desired: 90, sellMethod: 'shipping'}, 'profit'],
      ['Bok Choy', {group: 'F', capital: 300, desired: 80}, 'cash'],
      ['Melon', {group: 'U', capital: 1000, desired: 12, sellMethod: 'shipping'}, 'profit'],
      ['Hops', {group: 'U', desired: 30}, 'roi'],
      ['Starfruit', {location: 'greenhouse', source: 'all', shops: ['oasis'], fertilizer: 'speed', capital: 20000, desired: 30}, 'cash']
    ];
    for (const [name, over, goal] of cases) {
      const s = best({preservesJar: 3, keg: 4, dehydrator: 2, cask: 4}, goal);
      const opts = {...base, period: 'season', compact: true, ...over};
      for (const {day, value} of Processing.bestSeries(crop(name), opts, s, 2, 32)) {
        const p = Processing.planCrop(crop(name), {...opts, horizonDays: day}, s).plan;
        assert.equal(value, p.harvests ? Processing.score(p, goal) : null, name + ' day ' + day);
      }
    }
  });
});

describe('limits and workload', () => {
  const season = {period: 'season', horizonDays: 28, desired: 20, maxTiles: 20};
  const limits = (name, over) => Processing.limits(plan(name, {...season, ...over}), {...base, ...season, ...over});
  const kinds = (name, over) => limits(name, over).map((l) => l.kind);

  it('names what actually limited the plan', () => {
    assert.deepEqual(limits('Parsnip', {capital: 200})[0], {kind: 'capital', day: 1, plants: 10});
    assert.deepEqual(limits('Parsnip')[0], {kind: 'tiles', plants: 20});
    assert.deepEqual(limits('Parsnip', {desired: 8})[0], {kind: 'desired', plants: 8});
    assert.deepEqual(limits('Parsnip')[1], {kind: 'time', day: 25, seasonEnd: false});
    assert.deepEqual(kinds('Parsnip', {source: 'reward'}), ['seeds']);
    assert.deepEqual(kinds('Parsnip', {period: 'first'}), ['tiles', 'once']);
    assert.deepEqual(limits('Parsnip', {reinvest: false, capital: 400}), [{kind: 'capital', day: 5, plants: 20}]);
  });

  it('reports a machine queue only when batches waited', () => {
    const jar = {period: 'first', desired: 4, processCount: 4, artisanMachine: 'preservesJar'};
    assert.ok(!kinds('Potato', {...jar, artisanMachines: 4}).includes('queue'));
    const q = limits('Potato', {...jar, artisanMachines: 1}).find((l) => l.kind === 'queue');
    assert.deepEqual([q.batches, q.total, q.wait], [3, 4, 7]);
  });

  it('separates occasions from units and ignores automatic completion', () => {
    // Two jars: loaded day 7 and 9, fetched day 9 and 12.
    const opts = until(10, {processCount: 4, artisanMachine: 'preservesJar', artisanMachines: 2});
    const expected = {
      workDays: 3, workDaysTotal: 4,
      plant: {occasions: 1, units: 4}, harvest: {occasions: 1, units: 4},
      load: {occasions: 2, units: 4}, age: {occasions: 0, units: 0}, fetch: {occasions: 1, units: 2}
    };
    assert.deepEqual(Processing.workload(plan('Potato', opts)), expected);
    assert.deepEqual(Processing.workload(plan('Potato', {...opts, compact: true})), expected);
    assert.equal(Processing.workload({periodEnd: 9, events: [{day: 5, eventType: 'processFinish', quantity: 1}]}).workDays, 0);
  });
});

describe('cash per end day with Speed-Gro', () => {
  const review = {group: 'S', day: 1, year: 1, period: 'season', capital: 50000, maxTiles: 60, desired: 60,
    location: 'greenhouse', shops: ['pierre', 'joja', 'egg', 'oasis'], source: 'all', qualityMode: 'normal', fertilizer: 'speed'};
  const dry = {processPercent: 100, artisanMachine: 'dehydrator', artisanMachines: 5};
  const crops = Economy.crops.filter((c) => c.growth && c.name !== 'Mixed Seeds' && Economy.canGrowHere(c, 'S', 'greenhouse'));

  it('waits for Speed-Gro on a short horizon, unlike the long plan', () => {
    const short = Ledger.planScenario(crop('Starfruit'), {...review, horizonDays: 26});
    assert.deepEqual(short.plantDays, [1, 15]);
    assert.equal(short.cash, 36000);
    assert.equal(Ledger.planScenario(crop('Starfruit'), {...review, horizonDays: 56}).plantDays[1], 14);
  });

  for (const [label, extra, winner, cash] of [['Dehydrator', dry, 'Cranberry', 36669], ['raw', {}, 'Starfruit', 36000]]) {
    it('matches one plan per end day, ' + label, () => {
      let top = null;
      for (const c of crops) {
        const opts = {...review, ...extra};
        for (const {day, cash: value} of Ledger.cashSeries(c, opts, 14, 56)) {
          if (day > 30 && day % 9) continue;
          const p = Ledger.planScenario(c, {...opts, horizonDays: day, compact: true});
          assert.equal(value, p.harvests ? p.cash : null, c.name + ' day ' + day);
          if (day === 26 && value != null && (!top || value > top.cash)) top = {name: c.name, cash: value};
        }
      }
      assert.deepEqual(top, {name: winner, cash});
    });
  }

  it('also holds when the series itself ends inside the waiting window', () => {
    for (const {day, cash} of Ledger.cashSeries(crop('Starfruit'), review, 2, 26)) {
      const p = Ledger.planScenario(crop('Starfruit'), {...review, horizonDays: day});
      assert.equal(cash, p.harvests ? p.cash : null);
    }
  });

  it('holds for other growth boosts', () => {
    const variants = [{fertilizer: 'speed', fertilizerOwned: true}, {fertilizer: 'deluxeSpeed', year: 2},
      {fertilizer: 'hyper', fertilizerOwned: true, farming: 10, profession10: 'agriculturist'},
      {fertilizer: 'none', farming: 10, profession10: 'agriculturist'}];
    for (const v of variants) {
      for (const name of ['Eggplant', 'Cranberry', 'Hot Pepper', 'Summer Squash', 'Starfruit', 'Parsnip']) {
        const opts = {...review, capital: 4000, desired: 20, ...v};
        for (const {day, cash} of Ledger.cashSeries(crop(name), opts, 2, 40)) {
          const p = Ledger.planScenario(crop(name), {...opts, horizonDays: day});
          assert.equal(cash, p.harvests ? p.cash : null, name + ' ' + v.fertilizer + ' day ' + day);
        }
      }
    }
  });
});

describe('compact plans', () => {
  const keys = ['harvests', 'units', 'plants', 'cost', 'revenue', 'projectedProfit', 'completionDay', 'cash', 'roi', 'daily',
    'calendarDays', 'plantDays', 'endingBalance', 'periodEndBalance', 'paidWithinPeriod', 'paidLater', 'paybackDay',
    'workDays', 'actionCount', 'cashShortfall', 'unfinishedProcessed', 'assignedProcessed', 'machineDays', 'processing', 'constraint'];
  const perDay = (p) => {
    const out = {};
    for (const e of p.events) {
      const k = e.day + e.eventType;
      if (['processStart', 'caskStart', 'processFinish', 'pickup', 'payment'].includes(e.eventType)) out[k] = (out[k] || 0) + e.quantity + e.amount;
    }
    return out;
  };

  it('give the same results as full plans for every crop and machine', () => {
    const variants = [
      {capital: 1500, sellMethod: 'shipping', processPercent: 100},
      {location: 'greenhouse', horizonDays: 40, capital: 4000, processCount: 7},
      {period: 'first', horizonDays: undefined, processPercent: 60}
    ];
    let n = 0;
    for (const c of Economy.crops) {
      for (const artisanMachine of Artisan.machinesFor(c.name)) {
        for (const v of variants) {
          const opts = {...base, group: c.seasons[0], source: 'all', period: 'season', horizonDays: 28, desired: 17,
            artisanMachine, artisanMachines: 3, artisanKegs: 2, ...v};
          const full = Ledger.planScenario(c, opts), compact = Ledger.planScenario(c, {...opts, compact: true});
          for (const k of keys) assert.deepEqual(compact[k], full[k], c.name + ' ' + artisanMachine + ' ' + k);
          assert.deepEqual(perDay(compact), perDay(full));
          n++;
        }
      }
    }
    assert.ok(n > 200);
  });
});

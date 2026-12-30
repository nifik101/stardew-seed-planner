'use strict';

const {describe, it} = require('node:test');
const assert = require('node:assert/strict');
const Economy = require('../web/economy.js');
const Ledger = require('../web/ledger.js');
const Processing = require('../web/processing.js');

const crop = (name) => Economy.cropByName(name);
const base = {group: 'S', day: 1, period: 'first', desired: 1, capital: 100000,
  qualityMode: 'normal', sellMethod: 'direct', reinvest: true, source: 'pierre'};
const plan = (name, opts) => Ledger.planScenario(crop(name), {...base, ...opts});
const events = (r, type) => r.events.filter((e) => e.eventType === type);
const days = (r, type) => events(r, type).map((e) => e.day);
const fleet = (over) => ({preservesJar: 5, keg: 5, dehydrator: 5, cask: 5, ...over});
const shared = (method, over) => Processing.create({method, machines: fleet(), percent: 100, ...over});
const run = (name, settings, opts) => Processing.planCrop(crop(name), {...base, ...opts}, settings);
const summer = {group: 'U'};

describe('Ledger: machine choice and capacity', () => {
  it('never swaps a missing recipe for another machine', () => {
    for (const artisanMachine of ['dehydrator', 'cask']) {
      const r = plan('Potato', {desired: 10, processPercent: 100, artisanMachine});
      assert.deepEqual(days(r, 'processStart'), []);
      assert.equal(r.revenue, 800);
    }
    const coffee = plan('Coffee Bean', {source: 'all', desired: 5, processPercent: 100, artisanMachine: 'preservesJar'});
    assert.equal(coffee.assignedProcessed, 0);
    assert.equal(coffee.revenue, 300);
  });

  it('zero machines give no capacity', () => {
    const r = plan('Potato', {desired: 10, processPercent: 100, artisanMachine: 'preservesJar', artisanMachines: 0});
    assert.deepEqual(days(r, 'processStart'), []);
    assert.equal(r.revenue, 800);
  });

  it('the Cask chain needs both a Keg and a Cask', () => {
    const cask = {...summer, desired: 3, processPercent: 100, artisanMachine: 'cask'};
    for (const counts of [{artisanMachines: 3, artisanKegs: 0}, {artisanMachines: 0, artisanKegs: 3}]) {
      const r = plan('Melon', {...cask, ...counts});
      assert.deepEqual(days(r, 'processStart'), []);
      assert.equal(r.revenue, 750);
    }
  });

  it('the Keg is free again while the wine ages', () => {
    // Wine takes 10 000 minutes from day 13: ready day 19, 25 and 32. Gold adds 28 days.
    const r = plan('Melon', {...summer, desired: 3, processPercent: 100, artisanMachine: 'cask', artisanMachines: 3, artisanKegs: 1});
    assert.deepEqual(days(r, 'processStart'), [13, 19, 25]);
    assert.deepEqual(events(r, 'processStart').map((e) => e.destination), ['keg', 'keg', 'keg']);
    assert.deepEqual(days(r, 'caskStart'), [19, 25, 32]);
    assert.deepEqual(days(r, 'processFinish'), [47, 53, 60]);
    assert.equal(r.revenue, 3 * 1125);
    assert.equal(r.machineDays, 3 * (6.25 + 28));
    assert.equal(r.unfinishedProcessed, 3);
  });

  it('wine waits for a free Cask', () => {
    const r = plan('Melon', {...summer, desired: 3, processPercent: 100, artisanMachine: 'cask', artisanMachines: 1, artisanKegs: 3});
    assert.deepEqual(days(r, 'processStart'), [13, 13, 13]);
    assert.deepEqual(days(r, 'caskStart'), [19, 47, 75]);
    assert.deepEqual(days(r, 'processFinish'), [47, 75, 103]);
    assert.equal(r.processing.queuedCaskBatches, 2);
    assert.equal(r.processing.longestCaskWait, 56);
  });

  it('both pools carry over between harvests', () => {
    // Wheat every four days from day 5. Beer is ready the next day and silver takes 7 days.
    const r = plan('Wheat', {...summer, period: 'season', desired: 1, processPercent: 100,
      artisanMachine: 'cask', artisanCask: 'silver', artisanMachines: 1, artisanKegs: 1});
    assert.deepEqual(days(r, 'processStart').slice(0, 3), [5, 9, 13]);
    assert.deepEqual(days(r, 'caskStart'), [6, 13, 20, 27, 34, 41]);
    assert.deepEqual(days(r, 'processFinish'), [13, 20, 27, 34, 41, 48]);
    assert.equal(r.unfinishedProcessed, 3);
  });

  it('without a separate Keg count the same number of Kegs is used as its own pool', () => {
    const r = plan('Wheat', {...summer, desired: 2, processPercent: 100, artisanMachine: 'cask', artisanCask: 'silver', artisanMachines: 1});
    assert.deepEqual(days(r, 'processStart'), [5, 6]);
    assert.deepEqual(days(r, 'processFinish'), [13, 20]);
  });

  it('reports incomplete batches and the queue', () => {
    const r = plan('Melon', {...summer, desired: 17, horizonDays: 14, processPercent: 100, artisanMachine: 'dehydrator', artisanMachines: 1});
    assert.deepEqual(r.processing.harvests, [{day: 13, units: 17, requested: 17, processed: 15, incomplete: 2, raw: 2}]);
    assert.equal(r.processing.batches, 3);
    assert.equal(r.processing.queuedBatches, 2);
    assert.equal(r.processing.longestWait, 2);
    assert.equal(r.processing.waitingAtEnd, 1);
    assert.equal(r.processing.lastStartDay, 15);
    assert.equal(r.revenue, 3 * 1900 + 2 * 250);
  });

  it('keeps the incomplete batch even when nothing could be processed', () => {
    const r = plan('Melon', {...summer, desired: 3, processPercent: 100, artisanMachine: 'dehydrator'});
    assert.deepEqual(r.processing.harvests, [{day: 13, units: 3, requested: 3, processed: 0, incomplete: 3, raw: 3}]);
    assert.equal(r.revenue, 750);
  });

  it('cash for every end day matches a separate plan per end day', () => {
    const cases = [
      ['Potato', {desired: 15, capital: 5000, processPercent: 100, artisanMachines: 1}],
      ['Potato', {desired: 15, capital: 750, processPercent: 60, artisanMachines: 3, sellMethod: 'shipping'}],
      ['Parsnip', {desired: 10, capital: 10000, fertilizer: 'speed'}],
      ['Parsnip', {desired: 10, capital: 10000, fertilizer: 'hyper'}],
      ['Melon', {group: 'U', desired: 20, capital: 2000, processPercent: 80, artisanMachine: 'cask', artisanMachines: 4, artisanKegs: 2}],
      ['Corn', {group: 'U', desired: 20, fertilizer: 'speed', processPercent: 50, artisanMachines: 4}],
      ['Hops', {group: 'U', location: 'greenhouse', desired: 10, fertilizer: 'speed', processPercent: 100, artisanMachine: 'keg', artisanMachines: 4}],
      ['Strawberry', {source: 'all', shops: ['egg'], desired: 10, sellMethod: 'shipping'}]
    ];
    for (const [name, opts] of cases) {
      const full = plan(name, {...opts, period: 'season', horizonDays: 56});
      const series = Ledger.cashByEndDay(full, 2, 56);
      for (const {day, cash} of series) {
        const one = plan(name, {...opts, period: 'season', horizonDays: day});
        assert.equal(cash, one.harvests ? one.cash : null, name + ' day ' + day);
      }
    }
  });
});

describe('shared processing choice', () => {
  const crops = ['Melon', 'Radish', 'Wheat', 'Hops', 'Poppy'].map(crop);
  const compare = (settings, opts) => Processing.compare(crops, {...base, ...summer, desired: 20, horizonDays: 28, ...opts}, settings);
  const by = (rows) => Object.fromEntries(rows.map((r) => [r.name, r]));

  it('starts with raw sales', () => {
    const r = run('Potato', Processing.create(), {desired: 10});
    assert.equal(r.method, 'raw');
    assert.equal(r.status, 'raw');
    assert.equal(r.plan.revenue, 800);
  });

  it('zero machines sell raw and say why', () => {
    const r = run('Potato', shared('preservesJar', {machines: fleet({preservesJar: 0})}), {desired: 10});
    assert.equal(r.status, 'noCapacity');
    assert.equal(r.method, 'raw');
    assert.deepEqual(r.missing, ['preservesJar']);
    assert.equal(r.plan.revenue, 800);
  });

  it('Cask needs capacity in the Keg step', () => {
    const r = run('Melon', shared('cask', {machines: fleet({keg: 0})}), {...summer, desired: 2});
    assert.equal(r.status, 'noCapacity');
    assert.deepEqual(r.missing, ['keg']);
    assert.equal(r.plan.revenue, 500);
    const ok = run('Melon', shared('cask', {machines: fleet({keg: 3, cask: 1})}), {...summer, desired: 3});
    assert.deepEqual(days(ok.plan, 'processFinish'), [47, 75, 103]);
    assert.deepEqual(ok.machines, {keg: 3, cask: 1});
  });

  it('machine counts are whole numbers of at least zero', () => {
    const s = shared('keg', {machines: {keg: 2.7, cask: -4, dehydrator: 'x'}});
    assert.deepEqual(s.machines, {preservesJar: 0, keg: 2, dehydrator: 0, cask: 0});
    assert.equal(Processing.setMachines(s, 'keg', 7).machines.keg, 7);
    assert.equal(Processing.setMachines(s, 'keg', -1).machines.keg, 0);
  });

  it('mixed recipes use the actual product of the chosen machine', () => {
    const rows = by(compare(shared('keg')));
    assert.deepEqual(crops.map((c) => rows[c.name].product), ['Wine', 'Juice', 'Beer', 'Pale Ale', null]);
    assert.equal(rows.Melon.plan.revenue, 20 * 750);
    assert.equal(rows.Radish.plan.revenue, 20 * 202);
    assert.equal(rows.Wheat.plan.revenue, 20 * 200);
    assert.equal(rows.Poppy.status, 'noRecipe');
    assert.equal(rows.Poppy.method, 'raw');
    assert.equal(rows.Poppy.plan.revenue, 20 * 140);
  });

  it('a missing recipe is sold raw instead of moving to another machine', () => {
    const rows = by(compare(shared('dehydrator')));
    assert.equal(rows.Melon.product, 'Dried Fruit');
    assert.equal(rows.Melon.plan.revenue, 4 * 1900);
    for (const name of ['Radish', 'Wheat', 'Hops']) {
      assert.equal(rows[name].status, 'noRecipe');
      assert.equal(rows[name].requested, 'dehydrator');
      assert.deepEqual(days(rows[name].plan, 'processStart'), []);
    }
    assert.equal(rows.Radish.plan.revenue, 20 * 90);
  });

  it('every row is an alternative with the full budget and fleet', () => {
    const rows = compare(shared('preservesJar', {machines: fleet({preservesJar: 2})}), {capital: 400});
    for (const r of rows) assert.equal(r.plan.startingCapital, 400);
    const {Melon, Radish} = by(rows);
    assert.equal(Melon.plan.plants, 5);
    assert.equal(Radish.plan.plants, 10);
    assert.deepEqual(days(Melon.plan, 'processStart').slice(0, 3), [13, 13, 15]);
    assert.deepEqual(days(Radish.plan, 'processStart').slice(0, 3), [7, 7, 9]);
  });

  it('the percentage follows the actual harvest when capital changes', () => {
    const s = shared('preservesJar', {percent: 25});
    const small = run('Potato', s, {desired: 200, capital: 1000});
    assert.deepEqual(small.plan.processing.harvests[0], {day: 7, units: 20, requested: 5, processed: 5, incomplete: 0, raw: 15});
    assert.equal(small.plan.revenue, 5 * 210 + 15 * 80);
    const large = run('Potato', s, {desired: 200, capital: 5000});
    assert.deepEqual(large.plan.processing.harvests[0], {day: 7, units: 100, requested: 25, processed: 25, incomplete: 0, raw: 75});
    assert.equal(large.plan.revenue, 25 * 210 + 75 * 80);
  });

  it('a fixed count stays fixed and is capped by the harvest', () => {
    const s = Processing.setRow(shared('preservesJar'), 'Potato', {method: 'preservesJar', count: 30});
    assert.equal(run('Potato', s, {desired: 200, capital: 5000}).totals.processed, 30);
    assert.equal(run('Potato', s, {desired: 200, capital: 1000}).totals.processed, 20);
  });

  it('switching between two global choices recalculates and reranks every row', () => {
    const jar = shared('preservesJar');
    const keg = Processing.choose(jar, 'keg');
    const a = compare(jar), b = compare(keg);
    assert.equal(a[0].name, 'Melon');
    assert.equal(by(a).Wheat.product, 'Pickles');
    assert.equal(by(b).Wheat.product, 'Beer');
    assert.equal(by(a).Wheat.plan.cash, 20 * 90);
    assert.equal(by(b).Wheat.plan.cash, 20 * 190);
    for (const r of b) {
      const direct = plan(r.name, {...summer, desired: 20, horizonDays: 28, processPercent: 100, artisanMachine: 'keg', artisanMachines: 5});
      assert.deepEqual(r.plan.events, direct.events);
    }
    assert.notDeepEqual(a.map((r) => r.name), b.map((r) => r.name));
  });

  it('a new global choice replaces every earlier row choice', () => {
    let s = shared('preservesJar');
    s = Processing.setRow(s, 'Wheat', {method: 'raw'});
    s = Processing.setRow(s, 'Melon', {method: 'dehydrator', count: 5});
    assert.equal(by(compare(s)).Wheat.status, 'raw');
    assert.equal(by(compare(s)).Melon.product, 'Dried Fruit');
    assert.equal(by(compare(s)).Melon.custom, true);
    assert.equal(Object.keys(Processing.setMachines(s, 'keg', 9).rows).length, 2);
    for (const next of [Processing.choose(s, 'keg'), Processing.choose(s, 'preservesJar'), Processing.setPercent(s, 50), Processing.clearRows(s)]) {
      assert.deepEqual(next.rows, {});
      assert.ok(compare(next).every((r) => !r.custom && r.requested === next.method));
    }
    assert.equal(run('Wheat', Processing.clearRow(s, 'Wheat'), summer).product, 'Pickles');
  });

  it('reports incomplete batches, queues and shares too small to process', () => {
    const r = run('Melon', shared('dehydrator', {machines: fleet({dehydrator: 1})}), {...summer, desired: 17});
    assert.deepEqual(r.totals, {units: 17, requested: 17, processed: 15, incomplete: 2, raw: 2, batches: 3, products: 3});
    assert.equal(r.queue.queuedBatches, 2);
    const few = run('Melon', shared('dehydrator'), {...summer, desired: 3});
    assert.equal(few.status, 'tooFew');
    assert.equal(few.method, 'raw');
    assert.equal(few.totals.incomplete, 3);
    const none = run('Potato', shared('keg', {percent: 10}), {desired: 2});
    assert.equal(none.status, 'noShare');
    assert.equal(none.method, 'raw');
  });

  it('shows the actual machine time per batch', () => {
    assert.equal(run('Potato', shared('preservesJar')).days, 2.5);
    assert.equal(run('Potato', shared('keg')).days, 3.75);
    assert.equal(run('Melon', shared('cask'), summer).days, 34.25);
  });
});

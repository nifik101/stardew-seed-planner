import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createModel, DEFAULTS, PRESETS} from '../app/model.js';
import {parseFoodSource, listFood} from '../app/food-model.js';

const require = createRequire(import.meta.url);
const Economy = require('../../../web/economy.js');
const Artisan = require('../../../web/artisan.js');
const Ledger = require('../../../web/ledger.js');
const model = createModel({Economy, Ledger, Artisan});
const state = (over) => ({...structuredClone(DEFAULTS), parsnipSeeds: 0, ...structuredClone(over)});
const row = (name, s) => model.evaluate(Economy.cropByName(name), s);

test('T5 keeps its totals through the presentation model', () => {
  const r = row('Parsnip', state({capital: 2000, tiles: 100, shops: ['pierre']}));
  assert.equal(r.plan.cost, 12000);
  assert.equal(r.plan.cash, 9000);
  assert.equal(r.plan.periodEndBalance, 11000);
  assert.equal(r.cycles.length, 6);
  assert.equal(r.lastSow, 24);
});

test('curve, diary, furrow and headline agree with the ledger in every preset', () => {
  for (const [id, preset] of Object.entries(PRESETS)) {
    const s = {...structuredClone(DEFAULTS), ...structuredClone(preset.set)};
    const {ok} = model.evaluateAll(s, 'gold');
    assert.ok(ok.length, id);
    for (const r of ok) {
      const at = id + '/' + r.name;
      const p = r.plan;
      assert.ok(Math.abs(model.balance(p, s.goal) - p.periodEndBalance) < 1e-6, at + ' kurva');
      const diary = model.diary(p);
      const sum = (k) => diary.reduce((a, d) => a + d[k], 0);
      assert.ok(Math.abs(sum('into') - p.revenue) < 1e-6, at + ' in');
      assert.ok(Math.abs(sum('out') - p.cost) < 1e-6, at + ' ut');
      assert.ok(Math.min(...diary.map((d) => d.balance)) >= -1e-6, at + ' minus');
      const raw = p.events.filter((e) => e.eventType === 'payment' && e.product === r.name).reduce((a, e) => a + e.amount, 0);
      const drawn = r.cycles.flatMap((c) => c.harvests).reduce((a, h) => a + h.income, 0);
      assert.ok(Math.abs(raw - drawn) < 1e-6, at + ' fåra');
    }
  }
});

test('an earlier goal day stops sowing that cannot be harvested in time', () => {
  const r = row('Parsnip', state({goal: 13}));
  assert.equal(r.lastSow, 9);
  assert.ok(r.plan.events.every((e) => e.day <= 13));
});

test('sowing deadlines follow the engine', () => {
  assert.equal(row('Yam', state({season: 'F', day: 18, capital: 5000})).status, 'ok');
  const late = row('Yam', state({season: 'F', day: 19, capital: 5000}));
  assert.equal(late.status, 'no');
  assert.equal(late.reason, 'Sista sådd var dag 18');
});

test('seeds sold from year 2 are not recommended in year 1', () => {
  assert.equal(row('Garlic', state({})).status, 'no');
  assert.equal(row('Garlic', state({year: 2})).status, 'ok');
});

test('no reachable shop means unknown price, never free seeds', () => {
  const {ok, unknown} = model.evaluateAll(state({shops: []}), 'gold');
  assert.equal(ok.length, 0);
  assert.ok(unknown.length > 5);
});

test('fertiliser that is not on sale yet neither costs nor speeds growth', () => {
  const plain = row('Cauliflower', state({}));
  const early = row('Cauliflower', state({fertilizer: 'speed'}));
  assert.equal(early.plan.growthDays, plain.plan.growthDays);
  assert.equal(early.plan.cash, plain.plan.cash);
});

test('processing curve starts at the raw result', () => {
  const s = state({season: 'F', capital: 5000, machine: 'keg'});
  const pumpkin = Economy.cropByName('Pumpkin');
  const curve = model.processingCurve(pumpkin, {...s, share: {Pumpkin: 70}});
  assert.equal(curve[0].inPeriod, model.plan(pumpkin, s).cash);
  assert.equal(curve[7].inPeriod, model.plan(pumpkin, {...s, share: {Pumpkin: 70}}).cash);
});

test('food costs use the values in web/food.js', () => {
  const data = parseFoodSource(readFileSync(new URL('../../../web/food.js', import.meta.url), 'utf8'));
  const base = {need: 200, early: false, shop: '', methods: [], query: ''};
  const bread = listFood(data, {...base, mode: 'buy'}).find((m) => m.name === 'Bread');
  assert.equal(bread.unit, 120);
  assert.equal(bread.count, 4);
  assert.equal(bread.cost, 480);
  const eat = listFood(data, {...base, mode: 'eat'}).find((m) => m.name === 'Salad');
  assert.equal(eat.unit, data.food.Salad[2]);
});

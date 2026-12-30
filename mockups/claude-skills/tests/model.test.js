const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadModel() {
  const root = path.join(__dirname, '../../..');
  const page = {};
  page.window = page;
  vm.createContext(page);
  for (const file of ['web/economy.js', 'web/artisan.js', 'web/ledger.js', 'mockups/claude-skills/js/model.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), page, {filename: file});
  }
  return page.Model;
}

const Model = loadModel();
const spring = {...Model.initialState(), season: 'S', year: 1, capital: 10000, sow: 1};
const plain = (value) => JSON.parse(JSON.stringify(value));
const text = (value) => value.replace(/\s/g, ' ');

test('C2: motorn köper Speed-Gro först när det säljs, en gång per ruta', () => {
  const state = {...spring, tiles: 10, need: 28, fertilizer: 'speed'};
  const parsnip = Model.crop('Parsnip');
  const plan = Model.plan(parsnip, state);
  const direct = Model.Ledger.planScenario(parsnip, {
    group: 'S', day: 1, year: 1, period: 'season', horizonDays: 28, capital: 10000, maxTiles: 10, desired: 10,
    location: 'farm', shops: ['pierre', 'joja'], source: 'all', qualityMode: 'normal', quality: 0,
    sellMethod: 'direct', reinvest: true, fertilizer: 'speed'
  });
  assert.deepEqual(plain(plan.events), plain(direct.events));
  assert.equal(plan.harvests, 7);
  assert.deepEqual(plain(plan.events.filter((e) => e.eventType === 'fertilize').map((e) => [e.day, e.amount])), [[17, 1000]]);
  assert.equal(plan.projectedProfit, 50);

  const note = Model.fertilizerState(state, Model.evaluate(state).ranked);
  assert.equal(note.used, true);
  assert.match(note.note, /vår dag 15 år 1/);
});

const potatoes = (tiles) => {
  const state = {
    ...spring, tiles, need: 9, sell: 'shipping',
    processing: {Potato: {machine: 'preservesJar', machines: 1, percent: 100}}
  };
  return {state, plan: Model.processingEffect(Model.crop('Potato'), state).made};
};

test('C2: ofärdiga råvaror och senare betalningar redovisas var för sig', () => {
  const {state, plan} = potatoes(2);
  const late = plan.events.filter((e) => e.eventType === 'payment' && e.day > 9);
  assert.deepEqual(plain(late.map((e) => e.amount)), [210, 210]);
  assert.equal(late[0].day, 10);
  assert.equal(text(Model.afterNeed(plan, state)), '1 råvara är inte färdigförädlad dag 9. Totalt betalas 420 g efter dag 9.');
});

test('C2: senare betalning visas även när all förädling är klar', () => {
  const {state, plan} = potatoes(1);
  assert.equal(plan.unfinishedProcessed, 0);
  assert.equal(text(Model.afterNeed(plan, state)), 'Totalt betalas 210 g efter dag 9.');
});

test('C2: inget besked när allt är klart och betalt', () => {
  const {state, plan} = potatoes(1);
  assert.equal(plan.paidLater, 210);
  const direct = {...state, sell: 'direct'};
  assert.equal(Model.afterNeed(Model.plan(Model.crop('Potato'), direct), direct), '');
});

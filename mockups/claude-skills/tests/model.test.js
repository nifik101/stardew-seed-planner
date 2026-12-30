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
  for (const file of ['web/economy.js', 'web/artisan.js', 'web/ledger.js', 'web/processing.js', 'mockups/claude-skills/js/model.js']) {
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
    processing: Model.Processing.create({method: 'preservesJar', machines: {preservesJar: 1}, percent: 100})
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

const P = Model.Processing;
const fleet = {preservesJar: 5, keg: 8, dehydrator: 2, cask: 10};
const summer = {...Model.initialState(), capital: 6000, tiles: 40};

test('C2: ett gemensamt val räknar om alla rader med motorns belopp', () => {
  const state = {...summer, processing: P.create({method: 'keg', machines: fleet, percent: 50})};
  const {ranked} = Model.evaluate(state);
  assert.ok(ranked.length > 8);
  for (const e of ranked) {
    const direct = Model.Ledger.planScenario(e.crop, {
      group: 'U', day: 1, year: 1, period: 'season', horizonDays: 28, capital: 6000, maxTiles: 40, desired: 40,
      location: 'farm', shops: ['pierre', 'joja'], source: 'all', qualityMode: 'normal', quality: 0,
      sellMethod: 'direct', reinvest: true, processPercent: 50, artisanMachine: 'keg', artisanMachines: 8
    });
    assert.equal(e.cash, direct.cash, e.name);
  }
  const by = Object.fromEntries(ranked.map((e) => [e.name, e.made]));
  assert.equal(by.Melon.product, 'Wine');
  assert.equal(by.Poppy.status, 'noRecipe');
  assert.ok(Model.processingSummary(ranked).noRecipe >= 3);
});

test('C2: bandet med bästa val per slutdag följer förädlingen och stämmer med enskilda planer', () => {
  const cases = [
    {...summer, processing: P.create({method: 'preservesJar', machines: fleet})},
    {...spring, capital: 1500, tiles: 30, sell: 'shipping', fertilizer: 'speed', processing: P.create({method: 'keg', machines: fleet, percent: 70})},
    {...summer, span: 56, need: 56, sow: 4, processing: P.create({method: 'cask', machines: fleet, caskQuality: 'silver'})}
  ];
  for (const state of cases) {
    const runs = Model.winners(state);
    for (let need = state.sow + 1; need <= state.span; need += 3) {
      const top = Model.evaluate({...state, need}).ranked[0];
      const run = runs.find((r) => need >= r.from && need <= r.to);
      const expected = top && top.cash > 0 ? top : null;
      if (!expected) assert.equal(run.name, null);
      else assert.equal(Model.plan(Model.crop(run.name), state, {need}).cash, expected.cash, 'dag ' + need);
    }
  }
});

test('C2: maskinvalet visar faktisk tid och maskinparken', () => {
  const state = {...spring, processing: P.create({machines: {...fleet, keg: 0}})};
  const choices = Model.machineChoices(Model.crop('Potato'), state);
  assert.deepEqual(plain(choices.map((c) => [c.id, c.days])), [['preservesJar', 2.5], ['keg', 3.75]]);
  const effects = Model.machineEffects(Model.crop('Potato'), state);
  assert.equal(effects.keg, null);
  assert.equal(typeof effects.preservesJar, 'number');
});

test('C2: saldokurvan stämmer med motorns saldo', () => {
  const state = {...summer, processing: P.create({method: 'cask', machines: fleet})};
  const plan = Model.plan(Model.crop('Melon'), state);
  for (const {day, cash} of Model.balances(plan, 5, 120)) assert.equal(cash, Model.Ledger.balanceOnDay(plan.events, 6000, day));
});

test('C2: datum efter ett årsskifte visar året', () => {
  assert.equal(Model.dayLabel(157, spring), 'sommar 17 år 2');
  assert.equal(Model.dayLabel(100, spring), 'vinter 16');
  assert.equal(Model.dayLabel(90, summer), 'vår 6 år 2');
});

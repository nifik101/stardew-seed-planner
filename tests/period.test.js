const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../web/economy');
const L = require('../web/ledger');
const base = {group:'F', day:20, period:'season', capital:5000, desired:15,
  source:'pierre', qualityMode:'normal', reinvest:true, sellMethod:'direct', horizonDays:56};
test('Potato: period liquidity excludes later payments', () => {
  const r = L.planScenario(E.cropByName('Potato'), {...base, group:'S', day:1, horizonDays:28,
    processPercent:100, artisanMachine:'preservesJar', artisanMachines:1});
  assert.equal(r.cash,-900);
  const views = L.viewsFromEvents(r.events,5000,28);
  assert.equal(views.table.cash,-900);
  assert.equal(views.card.cash,-900);
  assert.equal(r.daily,-900/28);
  assert.equal(r.projectedProfit,9600);
  assert.equal(r.paidLater,10500);
  assert.equal(r.roi,320);
  assert.equal(r.completionDay,127);
});
test('shipping on day 28 is paid outside spring', () => {
  const r = L.planScenario(E.cropByName('Parsnip'), {...base, group:'S', day:24, horizonDays:5,
    desired:1, sellMethod:'shipping'});
  assert.equal(r.cash,-20);
  assert.equal(r.projectedProfit,15);
  assert.equal(r.paidLater,35);
  assert.equal(r.completionDay,29);
  assert.equal(r.periodEndBalance,4980);
});

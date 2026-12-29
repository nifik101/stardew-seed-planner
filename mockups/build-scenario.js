#!/usr/bin/env node
'use strict';

// Builds frozen mockup data from the same Ledger.planScenario the app uses.
// Does not change web/. Re-run after engine changes: node mockups/build-scenario.js

const fs = require('fs');
const path = require('path');
const E = require('../web/economy');
const L = require('../web/ledger');
const A = require('../web/artisan');

const SPRING = 'Parsnip|Green Bean|Cauliflower|Potato|Garlic|Kale|Rhubarb|Strawberry|Blue Jazz|Tulip|Unmilled Rice|Ancient Fruit|Cactus Fruit|Fiber|Coffee Bean|Mixed Seeds|Spring Seeds|Carrot|Qi Fruit|Tea Leaves'.split('|');

const scenario = {
  season: 'Vår',
  seasonCode: 'S',
  startDay: 1,
  periodEnd: 28,
  capital: 5000,
  maxTiles: 15,
  desired: 15,
  source: 'Pierre',
  quality: 'Normal kvalitet',
  sellMethod: 'Direktbetalning',
  artisanSale: 'Direktbetalning',
  reinvest: true,
  machine: 'Preserves Jar',
  machines: 1,
  location: 'Farm',
  year: 1,
  farming: 0,
  fertilizer: 'Ingen gödsel',
  gameVersion: '1.6',
  checkedOn: '2026-12-29',
  sourceNote: 'Förberäknat med Ledger.planScenario, samma underlag som appen. Basutfall, normal kvalitet, inga bonusar.'
};

const optsBase = {
  group: 'S', day: 1, period: 'season', capital: 5000, desired: 15, plants: 15, maxTiles: 15,
  source: 'pierre', qualityMode: 'normal', quality: 0, reinvest: true, sellMethod: 'direct',
  horizonDays: 28, location: 'farm', year: 1, farming: 0, farmingBuff: 0, foraging: 0,
  profession5: 'none', profession10: 'none', professionForage10: 'none',
  fertilizer: 'none', fertilizerOwned: false, seedInventory: null,
  artisanMachine: 'preservesJar', artisanMachines: 1, artisanSale: 'direct'
};

function constraintLabel(value) {
  return value === 'tiles' ? 'Rutor' : value === 'capital' ? 'Kapital' : value === 'inventory' ? 'Frölager' : value === 'desired' ? 'Önskat antal' : null;
}

function seriesThrough(plan, startCapital, throughDay) {
  const byDay = new Map();
  byDay.set(scenario.startDay, startCapital);
  for (const point of plan.series || []) byDay.set(point.day, point.balance);
  const days = [...byDay.keys()].sort((a, b) => a - b);
  const lastKnown = days.filter((d) => d <= throughDay).pop();
  if (lastKnown == null || lastKnown < throughDay) {
    byDay.set(throughDay, L.balanceOnDay(plan.events, startCapital, throughDay));
  }
  return [...byDay.entries()].sort((a, b) => a[0] - b[0]).map(([day, balance]) => {
    const src = (plan.series || []).find((p) => p.day === day) || {inflow: 0, outflow: 0};
    return {day, balance, inflow: src.inflow || 0, outflow: src.outflow || 0};
  });
}

function groupCalendar(events, kind) {
  const farmTypes = new Set(['purchase', 'plant', 'replant', 'harvest', 'sell']);
  const prodTypes = new Set(['processStart', 'processFinish', 'pickup', 'sell', 'payment']);
  const labels = {
    purchase: 'Köp av frön',
    plant: 'Sådd',
    replant: 'Omplantering',
    harvest: 'Skörd',
    sell: 'Försäljning',
    processStart: 'Maskinstart',
    processFinish: 'Färdig produkt',
    pickup: 'Hämtning',
    payment: 'Betalning'
  };
  const wanted = kind === 'farm' ? farmTypes : prodTypes;
  const buckets = new Map();
  for (const event of events) {
    if (!wanted.has(event.eventType)) continue;
    if (kind === 'prod' && (event.eventType === 'sell' || event.eventType === 'payment') && event.source !== 'merchant' && event.product !== 'Pickles' && event.source !== 'preservesJar') {
      if (event.product !== 'Pickles') continue;
    }
    if (kind === 'prod' && event.eventType === 'sell' && event.product !== 'Pickles') continue;
    if (kind === 'prod' && event.eventType === 'payment' && event.product !== 'Pickles') continue;
    if (kind === 'farm' && event.eventType === 'sell' && event.product === 'Pickles') continue;
    const key = event.day + ':' + event.eventType + ':' + (event.product || event.crop || '');
    const prev = buckets.get(key) || {
      day: event.day,
      type: event.eventType,
      label: labels[event.eventType] || event.eventType,
      product: event.product || event.crop || '',
      quantity: 0,
      amount: 0
    };
    prev.quantity += event.quantity || 0;
    prev.amount += event.amount || 0;
    buckets.set(key, prev);
  }
  return [...buckets.values()].sort((a, b) => a.day - b.day || a.label.localeCompare(b.label, 'sv'));
}

function summarizePlan(plan, processPercent) {
  const harvestUnits = plan.harvests ? Math.round(plan.units / plan.harvests) : 0;
  const processedPerHarvest = A.countFromPercent(harvestUnits, processPercent);
  return {
    processPercent,
    processedPerHarvest,
    rawPerHarvest: Math.max(0, harvestUnits - processedPerHarvest),
    harvestUnits,
    plants: plan.plants,
    constraint: constraintLabel(plan.constraint),
    availableTiles: scenario.maxTiles - (plan.plants || 0),
    moneyLeft: plan.moneyLeft,
    initialCost: plan.initialCost,
    harvests: plan.harvests,
    units: plan.units,
    seed: plan.seed,
    costKind: plan.costKind,
    cost: plan.cost,
    revenue: plan.revenue,
    cash: plan.cash,
    daily: plan.daily,
    projectedProfit: plan.projectedProfit,
    roi: plan.roi,
    paybackDay: plan.paybackDay,
    periodEndBalance: plan.periodEndBalance,
    endingBalance: plan.endingBalance,
    paidWithinPeriod: plan.paidWithinPeriod,
    paidLater: plan.paidLater,
    completionDay: plan.completionDay,
    workDays: plan.workDays,
    actionCount: plan.actionCount,
    unfinishedProcessed: plan.unfinishedProcessed,
    assignedProcessed: plan.assignedProcessed,
    skipReason: plan.skipReason,
    plantDays: plan.plantDays,
    harvestDays: plan.calendarDays,
    series: seriesThrough(plan, scenario.capital, Math.max(scenario.periodEnd, plan.completionDay || scenario.periodEnd)),
    periodSeries: seriesThrough(plan, scenario.capital, scenario.periodEnd),
    farmCalendar: groupCalendar(plan.events, 'farm'),
    prodCalendar: groupCalendar(plan.events, 'prod'),
    extraProfitVsRaw: null
  };
}

const crops = SPRING.map((name) => {
  const crop = E.cropByName(name);
  const plan = L.planScenario(crop, {...optsBase, processPercent: 0});
  const row = summarizePlan(plan, 0);
  return {
    name,
    growthDays: plan.growthDays,
    feature: crop.feature,
    seed: plan.seed,
    shop: plan.costKind === 'unknown' ? null : 'Pierre',
    ...row
  };
});

const potatoPlans = {};
for (const percent of [0, 50, 100]) {
  const plan = L.planScenario(E.cropByName('Potato'), {...optsBase, processPercent: percent});
  potatoPlans[percent] = summarizePlan(plan, percent);
}
const rawPotatoProfit = potatoPlans[0].projectedProfit;
for (const percent of [0, 50, 100]) {
  potatoPlans[percent].extraProfitVsRaw = potatoPlans[percent].projectedProfit - rawPotatoProfit;
}

function winner(list, key, dir) {
  const ranked = list.filter((r) => r[key] != null && r.harvests > 0 && r.plants > 0)
    .sort((a, b) => dir * (b[key] - a[key]) || a.name.localeCompare(b.name, 'sv'));
  return ranked[0] ? {name: ranked[0].name, value: ranked[0][key], paybackDay: ranked[0].paybackDay} : null;
}

const recommendations = {
  profit: winner(crops, 'projectedProfit', 1),
  roi: winner(crops, 'roi', 1),
  cash: winner(crops, 'cash', 1),
  payback: winner(crops.filter((c) => c.paybackDay != null), 'paybackDay', -1)
};

if (recommendations.payback) {
  const day = recommendations.payback.value;
  recommendations.payback.tied = crops.filter((c) => c.paybackDay === day).map((c) => c.name);
}

const payload = {
  scenario,
  sort: {key: 'cash', dir: 'desc'},
  check: {
    potato100: {
      cash: potatoPlans[100].cash,
      periodEndBalance: potatoPlans[100].periodEndBalance,
      paidLater: potatoPlans[100].paidLater,
      projectedProfit: potatoPlans[100].projectedProfit
    },
    halfOfTwenty: A.countFromPercent(20, 50)
  },
  recommendations,
  crops,
  potatoPlans
};

const expected = payload.check.potato100;
if (expected.cash !== -900 || expected.periodEndBalance !== 4100 || expected.paidLater !== 10500 || expected.projectedProfit !== 9600) {
  throw new Error('Potato 100% figures drifted from DESIGN.md: ' + JSON.stringify(expected));
}
if (payload.check.halfOfTwenty !== 10) {
  throw new Error('50% of 20 harvested units must equal 10');
}

const out = path.join(__dirname, 'shared', 'scenario-data.js');
fs.writeFileSync(out, 'window.MOCK_SCENARIO = ' + JSON.stringify(payload) + ';\n');
console.log('Wrote', out);
console.log('Recommendations', recommendations);
console.log('Potato 100%', expected);

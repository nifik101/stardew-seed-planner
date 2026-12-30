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

function calc(name, opts) {
  return Economy.calculate(crop(name), opts);
}

const C2_PARSNIP = {
  group: 'S', day: 1, period: 'season', desired: 60, plants: 60,
  capital: 500, maxTiles: 60, year: 1, quality: 0, qualityMode: 'normal',
  sellMethod: 'direct', reinvest: true
};

function fertilizeEvents(scenario) {
  return scenario.events.filter((e) => e.eventType === 'fertilize');
}

function purchaseEvents(scenario) {
  return scenario.events.filter((e) => e.eventType === 'purchase');
}

describe('Speed-Gro availability before unlock', () => {
  it('C2 Parsnip day 1 year 1 with Deluxe Speed-Gro matches the unfertilized cash of 4620g', () => {
    const plain = plan('Parsnip', C2_PARSNIP);
    const deluxe = plan('Parsnip', {...C2_PARSNIP, fertilizer: 'deluxeSpeed'});
    assert.equal(plain.cash, 4620);
    assert.equal(plain.growthDays, 4);
    assert.deepEqual(plain.calendarDays, [5, 9, 13, 17, 21, 25]);
    assert.equal(deluxe.cash, 4620);
    assert.equal(deluxe.growthDays, 4);
    assert.deepEqual(deluxe.calendarDays, [5, 9, 13, 17, 21, 25]);
    assert.equal(deluxe.fertilizerCost, 0);
    assert.equal(fertilizeEvents(deluxe).length, 0);
    assert.equal(deluxe.harvests, 6);
    assert.equal(deluxe.plants, 25);
  });

  it('Speed-Gro on spring day 1 year 1 does not shorten growth or charge gold before day 15', () => {
    const boostedTooEarly = plan('Parsnip', {...C2_PARSNIP, fertilizer: 'speed'});
    assert.equal(boostedTooEarly.growthDays, 4);
    assert.equal(boostedTooEarly.calendarDays[0], 5);
    const earlyFert = fertilizeEvents(boostedTooEarly).filter((e) => e.day < 15);
    assert.equal(earlyFert.length, 0);
    const earlyPlants = boostedTooEarly.plantDays.filter((d) => d < 15);
    assert.ok(earlyPlants.length > 0);
    for (const day of earlyPlants) {
      const harvest = boostedTooEarly.calendarDays.find((h) => h > day);
      assert.equal(harvest, day + 4);
    }
  });

  it('owned Speed-Gro on spring day 1 year 1 still shortens Parsnip to 3 days', () => {
    const owned = plan('Parsnip', {...C2_PARSNIP, fertilizer: 'speed', fertilizerOwned: true});
    assert.equal(owned.growthDays, 3);
    assert.equal(owned.calendarDays[0], 4);
    assert.equal(owned.fertilizerCost, 0);
  });

  it('Speed-Gro from spring day 15 year 1 is bought at 100g and shortens growth', () => {
    const open = plan('Parsnip', {
      group: 'S', day: 15, period: 'first', desired: 1, plants: 1,
      capital: 200, year: 1, quality: 0, qualityMode: 'normal',
      fertilizer: 'speed', sellMethod: 'direct'
    });
    assert.equal(open.growthDays, 3);
    assert.deepEqual(open.calendarDays, [18]);
    assert.equal(open.fertilizerCost, 100);
    assert.equal(fertilizeEvents(open)[0].amount, 100);
  });

  it('Deluxe Speed-Gro in year 2 is bought and shortens Parsnip to 3 days', () => {
    const year2 = plan('Parsnip', {
      group: 'S', day: 1, period: 'first', desired: 1, plants: 1,
      capital: 200, year: 2, quality: 0, qualityMode: 'normal',
      fertilizer: 'deluxeSpeed', sellMethod: 'direct'
    });
    assert.equal(year2.growthDays, 3);
    assert.deepEqual(year2.calendarDays, [4]);
    assert.equal(year2.fertilizerCost, 150);
  });
});

describe('Hyper Speed-Gro cost', () => {
  it('Hyper Speed-Gro without owned stock is not counted as 0g', () => {
    const hyper = plan('Parsnip', {...C2_PARSNIP, fertilizer: 'hyper'});
    const offer = Economy.fertilizerOffer({fertilizer: 'hyper', year: 1, group: 'S', day: 1});
    assert.equal(offer.cost, null);
    assert.equal(offer.kind, 'unknown');
    assert.equal(hyper.growthDays, 2);
    assert.equal(hyper.cost, null);
    assert.equal(hyper.cash, null);
    assert.equal(hyper.endingBalance, null);
    assert.equal(hyper.costKind, 'purchase');
    assert.equal(hyper.seed, 20);
    assert.ok(fertilizeEvents(hyper).length > 0);
    assert.ok(fertilizeEvents(hyper).every((e) => e.amount == null));
    assert.notEqual(hyper.cash, 11175);
  });

  it('owned Hyper Speed-Gro keeps cost 0g and the 33% growth boost', () => {
    const owned = plan('Parsnip', {...C2_PARSNIP, fertilizer: 'hyper', fertilizerOwned: true});
    assert.equal(owned.growthDays, 2);
    assert.equal(owned.calendarDays[0], 3);
    assert.equal(owned.fertilizerCost, 0);
    assert.ok(owned.cash > 4620);
    assert.equal(owned.cost == null, false);
  });
});

describe('year 2 shop seeds', () => {
  const locked = [
    {name: 'Garlic', group: 'S', seed: 40},
    {name: 'Unmilled Rice', group: 'S', seed: 40},
    {name: 'Red Cabbage', group: 'U', seed: 100},
    {name: 'Artichoke', group: 'F', seed: 30}
  ];

  for (const item of locked) {
    it(item.name + ' cannot be bought from Pierre or Night Market in year 1', () => {
      const opts = {
        group: item.group, day: 1, period: 'season', desired: 10, plants: 10,
        capital: 5000, maxTiles: 10, year: 1, quality: 0, qualityMode: 'normal',
        sellMethod: 'direct', reinvest: true
      };
      const offer = Economy.selectSeedOffer(crop(item.name), opts);
      const ledger = plan(item.name, opts);
      const economy = calc(item.name, opts);
      assert.notEqual(offer.costKind, 'purchase');
      assert.equal(ledger.harvests, 0);
      assert.equal(ledger.plants, 0);
      assert.equal(purchaseEvents(ledger).length, 0);
      assert.equal(ledger.revenue, null);
      assert.match(ledger.skipReason || '', /år 2/i);
      assert.equal(economy.harvests, 0);
      assert.equal(economy.cost, null);
    });

    it(item.name + ' can still be bought from Pierre in year 2', () => {
      const opts = {
        group: item.group, day: 1, period: 'season', desired: 10, plants: 10,
        capital: 5000, maxTiles: 10, year: 2, quality: 0, qualityMode: 'normal',
        sellMethod: 'direct', reinvest: true, source: 'pierre', shops: ['pierre']
      };
      const offer = Economy.selectSeedOffer(crop(item.name), opts);
      const ledger = plan(item.name, opts);
      assert.equal(offer.costKind, 'purchase');
      assert.equal(offer.seed, item.seed);
      assert.equal(offer.shop, 'pierre');
      assert.ok(ledger.harvests > 0);
      assert.equal(ledger.plants, 10);
    });
  }

  it('Blueberry stays buyable in summer year 1', () => {
    const ledger = plan('Blueberry', {
      group: 'U', day: 1, period: 'season', desired: 10, plants: 10,
      capital: 5000, maxTiles: 10, year: 1, quality: 0, qualityMode: 'normal'
    });
    assert.ok(ledger.harvests > 0);
    assert.equal(ledger.shop, 'pierre');
    assert.equal(ledger.seed, 80);
  });
});

describe('Speed-Gro unlock boundary', () => {
  const FUNDED = {...C2_PARSNIP, desired: 10, plants: 10, capital: 10000, fertilizer: 'speed'};

  it('Speed-Gro is not sold on spring day 14 of year 1', () => {
    const offer = Economy.fertilizerOffer({fertilizer: 'speed', year: 1, group: 'S', day: 14});
    assert.equal(offer.available, false);
    const r = plan('Parsnip', {...FUNDED, day: 14, period: 'first'});
    assert.equal(r.growthDays, 4);
    assert.deepEqual(r.calendarDays, [18]);
    assert.equal(fertilizeEvents(r).length, 0);
    assert.equal(r.cost, 200);
  });

  it('a plan from spring day 1 buys Speed-Gro from the first planting after day 15', () => {
    const r = plan('Parsnip', FUNDED);
    assert.deepEqual(r.plantDays, [1, 5, 9, 13, 17, 20, 23]);
    assert.deepEqual(r.calendarDays, [5, 9, 13, 17, 20, 23, 26]);
    assert.deepEqual(fertilizeEvents(r).map((e) => [e.day, e.amount]), [[17, 1000]]);
    assert.equal(r.fertilizerCost, 1000);
    assert.equal(r.cost, 7 * 200 + 1000);
    assert.equal(r.cash, 50);
  });

  it('the note for a plan that buys Speed-Gro later says when it is bought', () => {
    const r = plan('Parsnip', FUNDED);
    assert.equal(r.fertilizer, 'speed');
    assert.doesNotMatch(r.offerNote, /säljs inte/);
    assert.match(r.offerNote, /dag 17/);
    assert.match(r.offerNote, /100 g/);
    const summary = Ledger.fertilizerNote({fertilizer: 'speed', year: 1, group: 'S', day: 1}, [r]);
    assert.doesNotMatch(summary, /säljs inte/);
    assert.match(summary, /dag 15/);
    assert.match(summary, /100 g/);
  });

  it('the note still says Speed-Gro is not sold when no plan buys it', () => {
    const r = plan('Parsnip', {...FUNDED, period: 'first'});
    assert.equal(r.fertilizer, 'none');
    assert.match(r.offerNote, /säljs inte/);
    assert.match(Ledger.fertilizerNote({fertilizer: 'speed', year: 1, group: 'S', day: 1}, [r]), /säljs inte/);
  });
});

describe('unknown fertilizer cost', () => {
  for (const fertilizer of ['hyper', 'deluxe']) {
    const unknown = {...C2_PARSNIP, fertilizer};
    const owned = {...unknown, fertilizerOwned: true};

    it(fertilizer + ': known seed costs are paid from the cash that exists', () => {
      const r = plan('Parsnip', unknown);
      const buys = purchaseEvents(r);
      assert.deepEqual(buys.slice(0, 2).map((e) => e.amount), [500, 860]);
      let cash = 500;
      for (const e of r.events) {
        if (e.eventType === 'payment') cash += e.amount;
        if (e.eventType === 'purchase') cash -= e.amount;
        assert.ok(cash >= 0, 'negativ kassa dag ' + e.day);
      }
      const reference = plan('Parsnip', owned);
      assert.equal(r.units, reference.units);
      assert.equal(r.revenue, reference.revenue);
    });

    it(fertilizer + ': without reinvestment only the starting capital buys seeds', () => {
      const r = plan('Parsnip', {...unknown, reinvest: false});
      assert.deepEqual(purchaseEvents(r).map((e) => e.amount), [500]);
      assert.equal(r.harvests, 1);
    });

    it(fertilizer + ': first purchase, money left, payback and balance curve are unknown', () => {
      const r = plan('Parsnip', unknown);
      assert.equal(r.fertilizerCost, null);
      assert.equal(r.initialCost, null);
      assert.equal(r.moneyLeft, null);
      assert.equal(r.paybackDay, null);
      assert.ok(r.series.length > 0);
      assert.ok(r.series.every((p) => p.balance === null));
      assert.ok(r.views.graph.every((p) => p.balance === null));
      assert.equal(r.views.card.cost, null);
      assert.equal(r.views.calendar.cost, null);
      assert.equal(Ledger.balanceOnDay(r.events, 500, 28), null);
      const free = plan('Parsnip', {...unknown, capital: null});
      assert.equal(free.initialCost, null);
      assert.ok(free.views.graph.every((p) => p.balance === null));
    });

    it(fertilizer + ': extra net profit from processing is unknown', () => {
      const processed = plan('Parsnip', {...unknown, processPercent: 50, artisanMachines: 20});
      assert.ok(processed.assignedProcessed > 0);
      assert.equal(Ledger.extraProfit(processed, plan('Parsnip', unknown)), null);
    });

    it(fertilizer + ': Economy.calculate keeps the cost unknown and respects capital', () => {
      const r = calc('Parsnip', unknown);
      assert.equal(r.plants, 25);
      assert.equal(r.cost, null);
      assert.equal(r.cash, null);
      assert.equal(r.fertilizerCost, null);
      assert.equal(r.initialCost, null);
      assert.equal(r.moneyLeft, null);
    });
  }

  it('Hyper Speed-Gro with unknown cost harvests the same 728 Parsnip as owned stock', () => {
    const r = plan('Parsnip', {...C2_PARSNIP, fertilizer: 'hyper'});
    assert.equal(r.units, 728);
    assert.equal(r.revenue, 25480);
  });

  it('extra net profit is still a number when both profits are known', () => {
    const base = {group: 'S', day: 1, period: 'first', desired: 10, plants: 10, capital: 5000, qualityMode: 'normal'};
    const raw = plan('Potato', base);
    const processed = plan('Potato', {...base, processPercent: 100, artisanMachines: 10});
    assert.equal(Ledger.extraProfit(processed, raw), 1300);
  });
});

describe('year 2 seed sources', () => {
  const base = {group: 'S', day: 1, period: 'season', desired: 10, plants: 10, capital: 5000, year: 1, qualityMode: 'normal'};

  for (const source of ['pierre', 'night']) {
    it('choosing ' + source + ' explicitly in year 1 buys no Garlic', () => {
      const r = plan('Garlic', {...base, source});
      assert.equal(r.harvests, 0);
      assert.equal(purchaseEvents(r).length, 0);
      assert.match(r.skipReason, /år 2/);
      assert.equal(calc('Garlic', {...base, source}).harvests, 0);
    });
  }

  it('Traveling Cart stays available for Garlic in year 1 with unknown cost', () => {
    const r = plan('Garlic', {...base, source: 'cart'});
    assert.ok(r.harvests > 0);
    assert.equal(r.costKind, 'unknown');
    assert.equal(r.cost, null);
  });
});

describe('fertilizer stays in the soil', () => {
  const base = {
    group: 'S', day: 15, period: 'season', desired: 10, plants: 10, maxTiles: 10,
    capital: 10000, year: 1, quality: 0, qualityMode: 'normal',
    sellMethod: 'direct', reinvest: true, fertilizer: 'speed'
  };
  const charges = (r) => fertilizeEvents(r).map((e) => [e.day, e.quantity, e.amount]);

  it('Speed-Gro is bought once for the season and keeps boosting later plantings', () => {
    const r = plan('Parsnip', base);
    assert.deepEqual(r.calendarDays, [18, 21, 24, 27]);
    assert.deepEqual(charges(r), [[15, 10, 1000]]);
    assert.equal(r.cost, 1800);
  });

  it('quality fertilizer is also bought once per tile', () => {
    const r = plan('Parsnip', {...base, fertilizer: 'basic'});
    assert.deepEqual(r.calendarDays, [19, 23, 27]);
    assert.deepEqual(charges(r), [[15, 10, 1000]]);
  });

  it('tight capital can replant because the fertilizer is already paid', () => {
    // 120 g buys one seed and one Speed-Gro. The 35 g from the harvest covers only a new seed.
    const r = plan('Parsnip', {...base, desired: 1, plants: 1, maxTiles: 1, capital: 120});
    assert.deepEqual(r.plantDays, [15, 18, 21, 24]);
    assert.deepEqual(r.calendarDays, [18, 21, 24, 27]);
    assert.equal(r.cost, 180);
    assert.equal(r.endingBalance, 80);
    assert.equal(r.cashShortfall, null);
  });

  it('only newly used tiles need more fertilizer', () => {
    // 240 g: two tiles. After harvest 70 g replants both for 40 g and cannot pay 120 g for a third.
    const tight = plan('Parsnip', {...base, capital: 240});
    assert.deepEqual(charges(tight), [[15, 2, 200]]);
    // 350 g: two tiles and 110 g left. After harvest 180 g replants two and adds one new tile.
    const grow = plan('Parsnip', {...base, capital: 350});
    assert.deepEqual(charges(grow).slice(0, 2), [[15, 2, 200], [18, 1, 100]]);
    assert.equal(grow.events.find((e) => e.eventType === 'replant').quantity, 3);
  });

  it('owned seeds on fertilized tiles need no more money', () => {
    const r = plan('Parsnip', {...base, source: 'reward', desired: 5, plants: 5, capital: 500, reinvest: false});
    assert.deepEqual(r.calendarDays, [18, 21, 24]);
    assert.deepEqual(charges(r), [[15, 5, 500]]);
  });

  const wheat = {...base, group: 'U', period: 'continuous', desired: 2, plants: 2, shops: ['pierre']};

  it('outdoors, fertilizer on empty tiles disappears at the season change', () => {
    // The harvest on day 28 goes into kegs, so the tiles are empty when fall starts.
    const waiting = {...wheat, day: 25, desired: 10, plants: 10, capital: 1100,
      processPercent: 100, artisanMachine: 'keg', artisanMachines: 10};
    const outdoors = plan('Wheat', waiting);
    assert.equal(outdoors.calendarDays[0], 28);
    assert.equal(outdoors.plantDays[1], 29);
    assert.deepEqual(charges(outdoors), [[25, 10, 1000], [29, 10, 1000]]);
    const indoors = plan('Wheat', {...waiting, location: 'greenhouse'});
    assert.equal(indoors.plantDays[1], 29);
    assert.deepEqual(charges(indoors), [[25, 10, 1000]]);
  });

  it('the soil rule keeps fertilizer only under tiles planted across the change', () => {
    const soil = Economy.createFertilizedSoil(crop('Wheat'), 'U', {fertilizer: 'speed'});
    assert.equal(soil.plant(20, 10, 23), 10);
    assert.equal(soil.plant(27, 4, 30), 0);
    assert.equal(soil.on(28).fertilizedTiles, 10);
    assert.equal(soil.on(30).fertilizedTiles, 4);
    assert.equal(soil.plant(30, 10, 33), 6);
  });

  it('outdoors, fertilizer under a crop that survives into the next season stays', () => {
    const r = plan('Wheat', {...wheat, day: 26});
    assert.deepEqual(r.calendarDays.slice(0, 2), [29, 32]);
    assert.deepEqual(charges(r), [[26, 2, 200]]);
  });

  for (const location of ['greenhouse', 'island']) {
    it(location + ' keeps fertilizer across season changes', () => {
      const r = plan('Parsnip', {...base, location, day: 25, horizonDays: 12, capital: 1200, sellMethod: 'shipping'});
      assert.deepEqual(r.plantDays, [25, 29, 32]);
      assert.deepEqual(charges(r), [[25, 10, 1000]]);
    });
  }

  it('unknown fertilizer cost is recorded once per tile and stays unknown', () => {
    const r = plan('Parsnip', {...base, fertilizer: 'hyper'});
    assert.ok(r.harvests > 1);
    assert.deepEqual(charges(r), [[15, 10, null]]);
    assert.equal(r.cost, null);
    assert.equal(r.fertilizerCost, null);
  });

  const shared = [
    ['Parsnip', {...base, day: 1, maxTiles: 10}],
    ['Parsnip', base],
    ['Parsnip', {...base, day: 1, fertilizer: 'basic', qualityMode: 'auto'}],
    ['Parsnip', {...base, source: 'reward', desired: 10}],
    ['Wheat', {...wheat, day: 20}],
    ['Parsnip', {...base, day: 1, location: 'greenhouse', horizonDays: 56}],
    ['Blueberry', {...base, group: 'U', day: 1}],
    ['Parsnip', {...base, fertilizer: 'hyper'}]
  ];
  shared.forEach(([name, opts], i) => {
    it('Economy.calculate and Ledger.planScenario agree, case ' + (i + 1) + ' ' + name, () => {
      const e = calc(name, opts);
      const l = plan(name, opts);
      assert.deepEqual(e.calendarDays, l.calendarDays);
      assert.equal(e.fertilizerCost, l.fertilizerCost);
      assert.equal(e.fertilizer, l.fertilizer);
      assert.equal(e.cost, l.cost);
      assert.equal(e.cash, l.cash);
      assert.equal(e.offerNote, l.offerNote);
    });
  });
});

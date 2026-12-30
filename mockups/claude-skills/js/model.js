// Läser motorerna i web/ och översätter resultatet till vyn. Ingen DOM och ingen egen ekonomi:
// varje belopp kommer från Ledger.planScenario eller dess händelselista.
window.Model = (function () {
  'use strict';
  const Economy = window.CropEconomy;
  const Ledger = window.CropLedger;
  const Processing = window.CropProcessing;

  const SEASONS = [
    {code: 'S', name: 'Vår'}, {code: 'U', name: 'Sommar'}, {code: 'F', name: 'Höst'}, {code: 'W', name: 'Vinter'}
  ];
  const ORDER = 'SUFW';
  const SHOPS = {pierre: 'Pierre', joja: 'JojaMart', oasis: 'Oasis', egg: 'Egg Festival', night: 'Night Market'};
  const MACHINES = {preservesJar: 'Preserves Jar', keg: 'Keg', dehydrator: 'Dehydrator', cask: 'Cask'};

  function initialState() {
    return {
      season: 'U', year: 1, capital: 3000, tiles: 60, sow: 1, need: 28, span: 28,
      location: 'farm', shops: {pierre: true, joja: true, egg: true, oasis: false, night: false},
      gift: false, berrySeeds: null,
      farming: 0, farmingBuff: 0, profession5: 'none', profession10: 'none', foraging: 0, botanist: false,
      fertilizer: 'none', fertilizerOwned: false, qualityMode: 'normal', quality: 0,
      sell: 'direct', reinvest: true, once: false,
      processing: Processing.create({machines: {preservesJar: 5, keg: 5, dehydrator: 5, cask: 5}})
    };
  }

  function shopsFor(s) {
    let list = Object.keys(s.shops).filter((id) => s.shops[id]);
    if (s.season !== 'S') list = list.filter((id) => id !== 'egg');
    if (s.season !== 'W') list = list.filter((id) => id !== 'night');
    // En tom lista betyder "alla butiker" för motorn.
    return list.length ? list : ['none'];
  }

  // Motorn prövar gödslet vid varje sådd. Texten bygger därför på om någon plan verkligen köper det.
  function fertilizerState(s, entries) {
    const opts = {fertilizer: s.fertilizer, fertilizerOwned: s.fertilizerOwned, year: s.year, group: s.season, day: s.sow};
    const offer = Economy.fertilizerOffer(opts);
    const plans = entries.map((e) => e.plan);
    const used = offer.available || plans.some((p) => p.events.some((e) => e.eventType === 'fertilize'));
    return {used, priceless: offer.kind === 'unknown', note: Ledger.fertilizerNote(opts, plans)};
  }

  function optionsFor(crop, s, over) {
    const o = over || {};
    const day = o.sow == null ? s.sow : o.sow;
    const need = o.need == null ? s.need : o.need;
    const giftParsnip = crop.name === 'Parsnip' && s.gift;
    return {
      group: s.season, day, year: s.year, period: s.once ? 'first' : 'season', horizonDays: need - day + 1,
      capital: o.capital === undefined ? s.capital : o.capital,
      maxTiles: o.tiles === undefined ? s.tiles : o.tiles,
      desired: (o.tiles === undefined ? s.tiles : o.tiles) || 100,
      location: s.location, shops: shopsFor(s), source: giftParsnip ? 'reward' : 'all',
      seedInventory: crop.name === 'Strawberry' ? s.berrySeeds : null,
      farming: s.farming, farmingBuff: s.farmingBuff, foraging: s.foraging,
      profession5: s.profession5, profession10: s.profession10, professionForage10: s.botanist ? 'botanist' : 'none',
      fertilizer: s.fertilizer, fertilizerOwned: s.fertilizerOwned,
      qualityMode: s.qualityMode, quality: s.qualityMode === 'manual' ? s.quality : 0,
      sellMethod: s.sell, artisanSale: s.sell, reinvest: s.reinvest
    };
  }

  function plan(crop, s, over) {
    const o = over || {};
    if (o.raw) return Ledger.planScenario(crop, optionsFor(crop, s, over));
    return Processing.plan(crop, optionsFor(crop, s, over), o.processing || s.processing);
  }

  // Vyn läser bara summor per dag, så maskinhändelserna slås ihop. Beloppen är desamma.
  const quick = (crop, s, over) => ({...optionsFor(crop, s, over), compact: true});
  function quickPlan(crop, s, over) {
    const o = over || {};
    return o.raw ? Ledger.planScenario(crop, quick(crop, s, over)) : Processing.plan(crop, quick(crop, s, over), o.processing || s.processing);
  }

  const seeking = (s) => s.processing.method === 'best';
  const goalOf = (s) => (seeking(s) ? s.processing.goal : 'cash');
  const GOAL_SORT = {cash: 'cash', profit: 'profit', roi: 'roi'};

  function growsHere(crop, s) {
    if (!crop.growth || crop.name === 'Mixed Seeds') return false;
    return Economy.canGrowHere(crop, s.season, s.location);
  }

  function candidates(s) {
    return Economy.crops.filter((crop) => growsHere(crop, s));
  }

  function payments(p) {
    const byDay = new Map();
    for (const e of p.events) if (e.eventType === 'payment') byDay.set(e.day, (byDay.get(e.day) || 0) + (e.amount || 0));
    return [...byDay].map(([day, amount]) => ({day, amount})).sort((a, b) => a.day - b.day);
  }

  function growth(p) {
    return p.plantDays.map((from, i) => {
      const next = p.plantDays[i + 1] || Infinity;
      const harvests = p.calendarDays.filter((d) => d > from && d <= next);
      return {from, to: harvests.length ? harvests[harvests.length - 1] : from};
    });
  }

  function entry(crop, made, s) {
    const p = made.plan;
    const kind = !p.harvests ? 'late' : p.cash == null ? 'unknown' : 'ranked';
    // Motorns ROI och arbetsdagar gäller tills allt är sålt. Tabellen jämför fram till slutdatumet,
    // så båda tas ur samma händelser men bara till och med den dagen.
    const within = p.events.filter((e) => e.day <= s.need);
    const goal = goalOf(s);
    return {
      name: crop.name, crop, plan: p, made, kind, cash: p.cash, back: p.paybackDay,
      work: Ledger.workFromEvents(within).workDays,
      // I läget Bäst per gröda gäller ROI när allt är sålt, som målet är definierat.
      roi: seeking(s) ? Processing.score(p, 'roi') : Ledger.summarize(within, p.startingCapital).roi,
      profit: p.projectedProfit, later: p.paidLater, last: p.completionDay, score: Processing.score(p, goal),
      pays: payments(p), bars: growth(p)
    };
  }

  const SORTS = {
    cash: {dir: -1, of: (e) => e.cash}, back: {dir: 1, of: (e) => e.back},
    work: {dir: 1, of: (e) => e.work}, roi: {dir: -1, of: (e) => e.roi},
    profit: {dir: -1, of: (e) => e.profit}, later: {dir: -1, of: (e) => e.later}, last: {dir: 1, of: (e) => e.last}
  };

  function sortEntries(list, key, flip) {
    const sort = SORTS[key];
    return list.slice().sort((a, b) => {
      const x = sort.of(a), y = sort.of(b);
      if (x == null || y == null) return (x == null) - (y == null) || b.cash - a.cash;
      return (x - y) * sort.dir * (flip ? -1 : 1) || b.cash - a.cash || a.name.localeCompare(b.name);
    });
  }

  function evaluate(s) {
    const all = Processing.compare(candidates(s), (crop) => quick(crop, s), s.processing)
      .map((made) => entry(Economy.cropByName(made.name), made, s));
    return {
      sort: GOAL_SORT[goalOf(s)],
      ranked: sortEntries(all.filter((e) => e.kind === 'ranked'), GOAL_SORT[goalOf(s)]),
      unknown: all.filter((e) => e.kind === 'unknown').sort((a, b) => b.plan.revenue - a.plan.revenue),
      late: all.filter((e) => e.kind === 'late')
    };
  }

  // Vem som vinner för varje möjligt slutdatum, hopslaget till sträckor.
  function winners(s) {
    const from = s.sow + 1;
    const pool = candidates(s).map((crop) => {
      const opts = quick(crop, s, {need: s.span});
      const series = seeking(s)
        ? Processing.bestSeries(crop, opts, s.processing, from, s.span).map((x) => x.value)
        : Ledger.cashSeries(crop, Processing.ledgerOptions(crop.name, opts, s.processing), from, s.span).map((x) => x.cash);
      return {name: crop.name, series};
    });
    const runs = [];
    for (let need = from; need <= s.span; need++) {
      let best = null;
      for (const crop of pool) {
        const cash = crop.series[need - from];
        if (cash != null && cash > 0 && (!best || cash > best.cash)) best = {name: crop.name, cash};
      }
      const name = best ? best.name : null;
      const last = runs[runs.length - 1];
      if (last && last.name === name) last.to = need;
      else runs.push({name, from: need, to: need});
    }
    return runs;
  }

  function balances(p, from, to) {
    // Samma saldo som Ledger.balanceOnDay, men i ett svep eftersom maskinköer kan bli långa.
    const out = [];
    let cash = p.startingCapital == null ? 0 : p.startingCapital, i = 0;
    for (let day = from; day <= to; day++) {
      for (; i < p.events.length && p.events[i].day <= day; i++) {
        const e = p.events[i];
        if (e.eventType === 'fertilize' && e.amount == null) cash = null;
        if (cash != null) cash += Ledger.cashDelta(e);
      }
      out.push({day, cash});
    }
    return out;
  }

  // Utlagt på frön och gödsel i omgångar som ännu inte gett sin första skörd.
  function inSoil(p, from, to) {
    const batches = {};
    for (const e of p.events) {
      if (!e.batch) continue;
      const b = batches[e.batch] || (batches[e.batch] = {cost: 0, from: null, to: Infinity});
      if (e.eventType === 'purchase' || e.eventType === 'fertilize') b.cost += e.amount || 0;
      if (e.eventType === 'plant' || e.eventType === 'replant') b.from = e.day;
      if (e.eventType === 'harvest') b.to = Math.min(b.to, e.day);
    }
    const list = Object.values(batches).filter((b) => b.from != null);
    const out = [];
    for (let day = from; day <= to; day++) {
      out.push({day, cost: list.reduce((sum, b) => sum + (day >= b.from && day < b.to ? b.cost : 0), 0)});
    }
    return out;
  }

  // Jämförelser runt en vald rad behåller radens metod och antal.
  const kept = (s, e) => (e && e.made && e.made.fixed) || s.processing;
  const measure = (s, e) => (e && e.made && e.made.best ? e.made.best.used : goalOf(s));

  function waiting(crop, s, e) {
    const out = [], processing = kept(s, e), goal = measure(s, e);
    for (let day = 1; day < s.need; day++) {
      const p = quickPlan(crop, s, {sow: day, processing});
      out.push({day, cash: p.harvests ? Processing.score(p, goal) : null});
    }
    return out;
  }

  function leverage(crop, s, base) {
    const goldStep = s.capital == null ? 0 : s.capital >= 5000 ? 1000 : s.capital >= 1000 ? 500 : 100;
    const processing = kept(s, base), goal = measure(s, base);
    const now = goal === 'cash' ? base.cash : Processing.score(base.plan, goal);
    const gain = (over) => {
      const v = Processing.score(quickPlan(crop, s, {...over, processing}), goal);
      return v == null || now == null ? 0 : v - now;
    };
    return {
      goldStep, gold: goldStep ? gain({capital: s.capital + goldStep}) : 0,
      tileStep: 10, tiles: s.tiles == null ? 0 : gain({tiles: s.tiles + 10})
    };
  }

  function machineChoices(crop, s) {
    return Processing.alternatives(crop, optionsFor(crop, s), s.processing).map((c) => ({...c, label: MACHINES[c.id]}));
  }

  // Skillnaden mot rått för varje maskin, med samma maskinpark och samma andel.
  function machineEffects(crop, s, e) {
    const made = e && e.made, goal = measure(s, e), out = {};
    if (made && made.best) {
      const b = made.best, raw = Processing.score(b.raw, goal);
      for (const c of machineChoices(crop, s)) {
        const t = b.tested.find((x) => x.method === c.id);
        out[c.id] = c.missing.length ? null : t && t.value != null && raw != null ? t.value - raw : 0;
      }
      return out;
    }
    const raw = Processing.score(quickPlan(crop, s, {raw: true}), goal);
    for (const c of machineChoices(crop, s)) {
      out[c.id] = c.missing.length ? null : Processing.score(quickPlan(crop, s, {processing: Processing.preview(s.processing, crop.name, c.id)}), goal) - raw;
    }
    return out;
  }

  // Besked när ingen rad kan utses till bästa val. Gratis frön kan ge vinst fast ROI saknas.
  function noLeader(ranked, s) {
    const free = ranked.filter((e) => e.score == null && e.profit > 0).sort((a, b) => b.profit - a.profit);
    if (free.length) {
      return {title: 'Ingen ROI att jämföra', short: 'Ingen ROI att jämföra',
        text: free.map((e) => e.name).join(', ') + ' ger vinst, men fröna är gratis så ROI är odefinierad. Välj raden för att se planen, eller byt mål till slutlig vinst.'};
    }
    return {title: 'Köp inget i dag', short: 'Inget ger vinst',
      text: 'Inga frön ger vinst mellan ' + dayLabel(s.sow, s) + ' och ' + dayLabel(s.need, s) + '.'};
  }

  function limits(e, s) { return Processing.limits(e.plan, optionsFor(e.crop, s)); }
  function workload(e) { return Processing.workload(e.plan); }
  function firstHarvest(crop, s) {
    const p = quickPlan(crop, s, {need: s.span, raw: seeking(s)});
    return p.harvests ? p.calendarDays[0] : null;
  }

  function moreMachines(e, s) {
    return Processing.moreMachines(e.crop, optionsFor(e.crop, s), s.processing, e.made, 5);
  }

  function processingActive(s) {
    return s.processing.method !== 'raw' || Object.keys(s.processing.rows).length > 0;
  }

  // Hur många av raderna som förädlas och hur många som säljs råa trots valet.
  function processingSummary(entries) {
    const count = (status) => entries.filter((e) => e.made.status === status).length;
    return {processed: count('processed'), noRecipe: count('noRecipe'), noCapacity: count('noCapacity'), other: count('tooFew') + count('noShare'),
      raw: count('raw'), limited: entries.filter((e) => e.made.best && !e.made.best.exhaustive).length};
  }

  function processingEffect(crop, s, made) {
    const raw = made ? quickPlan(crop, s, {raw: true}) : plan(crop, s, {raw: true});
    made = made || plan(crop, s);
    const end = Math.max(s.need, raw.completionDay || 0, made.completionDay || 0);
    const a = balances(raw, s.sow, end), b = balances(made, s.sow, end);
    let ahead = null;
    for (let i = b.length - 1; i >= 0 && b[i].cash >= a[i].cash; i--) if (b[i].cash > a[i].cash) ahead = b[i].day;
    return {raw, made, a, b, end, ahead, atNeed: made.cash - raw.cash, atEnd: b[b.length - 1].cash - a[a.length - 1].cash};
  }

  // Färdiga varor kan också vänta på betalning, så antalet ofärdiga och beloppet hör inte ihop.
  function afterNeed(p, s) {
    const end = dayLabel(s.need, s), number = new Intl.NumberFormat('sv-SE');
    const left = p.unfinishedProcessed, out = [];
    if (left) out.push(number.format(left) + (left === 1 ? ' råvara är inte färdigförädlad ' : ' råvaror är inte färdigförädlade ') + end + '.');
    if (p.paidLater) out.push('Totalt betalas ' + number.format(p.paidLater) + ' g efter ' + end + '.');
    return out.join(' ');
  }

  function dayLabel(day, s) {
    if (day <= 28 || s.location !== 'farm') return 'dag ' + day;
    const index = ORDER.indexOf(s.season) + Math.floor((day - 1) / 28);
    const season = SEASONS[index % 4], years = Math.floor(index / 4);
    // Långa maskinköer sträcker sig över årsskiften.
    return season.name.toLowerCase() + ' ' + ((day - 1) % 28 + 1) + (years ? ' år ' + (s.year + years) : '');
  }

  // Samma formler som web/food.js: uteblivet säljpris, lägsta butikspris eller fröpris delat med energi.
  function foodRows(f) {
    const data = window.FoodData;
    const out = [];
    for (const [name, [energy, health, sell, type]] of Object.entries(data.food)) {
      const value = f.stat === 'health' ? health : energy;
      if (!(value > 0)) continue;
      const crop = type === 'Odla' ? data.crops.find((c) => c.name === (name === 'Cranberries' ? 'Cranberry' : name)) : null;
      const place = data.locationsFood[name];
      const ways = new Set([type]);
      if ((type !== 'Hitta' && place) || name === 'Seaweed' || name === 'Joja Cola') ways.add('Hitta');
      const offers = Object.entries(data.offers[name] || {})
        .filter(([shop]) => (!f.early || data.startShops.includes(shop)) && (!f.shops.size || f.shops.has(shop)))
        .sort((a, b) => a[1] - b[1]);
      if (f.early && !data.early.includes(name) && !offers.length) continue;
      if (f.shops.size && !offers.length) continue;
      if (offers.length) ways.add('Köp');
      if (f.ways.size && ![...f.ways].some((w) => ways.has(w))) continue;
      const fixed = offers.find(([shop]) => f.shops.size || !['Traveling Cart', 'Krobus · lördag'].includes(shop));
      const source = [type === 'Köp' ? null : type, place, ...offers.map(([shop, price]) => shop + ' ' + price + ' g')].filter(Boolean).join(', ');
      if (f.query && !(name + ' ' + source).toLowerCase().includes(f.query)) continue;
      let unit = null, per = value, seeds = 0;
      if (f.mode === 'eat') unit = sell;
      else if (f.mode === 'buy') unit = fixed ? fixed[1] : null;
      else if (crop && crop.seed > 0) {
        seeds = crop.yieldCount * (1 + (crop.regrow ? Math.floor((27 - crop.growth) / crop.regrow) : 0));
        unit = crop.seed; per = value * seeds;
      }
      if (unit == null) continue;
      const count = Math.ceil(f.need / per);
      out.push({name, energy, health, sell, type, source, unit, per, seeds, count, total: count * unit, rate: unit / per, shop: fixed ? fixed[0] : null});
    }
    const keys = {total: (r) => r.total, rate: (r) => r.rate, energy: (r) => -r.energy, health: (r) => -r.health, sell: (r) => r.sell, name: null};
    const of = keys[f.sort];
    return out.sort((a, b) => (of ? of(a) - of(b) : 0) || (f.sort === 'name' ? 0 : a.rate - b.rate) || a.name.localeCompare(b.name));
  }

  return {
    SEASONS, SHOPS, MACHINES, Economy, Ledger, Processing, initialState, machineEffects, moreMachines, processingActive, processingSummary, plan, evaluate, winners, sortEntries, balances, inSoil,
    noLeader, seeking, goalOf, goalSort: (s) => GOAL_SORT[goalOf(s)], measure, limits, workload, firstHarvest, waiting, leverage, machineChoices, processingEffect, afterNeed, dayLabel, fertilizerState, foodRows,
    crop: (name) => Economy.cropByName(name)
  };
})();

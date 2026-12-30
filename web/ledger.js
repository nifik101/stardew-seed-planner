(function (root, factory) {
  const economy = typeof module === 'object' && module.exports
    ? require('./economy.js')
    : root.CropEconomy;
  const artisan = typeof module === 'object' && module.exports
    ? require('./artisan.js')
    : root.CropArtisan;
  const api = factory(economy, artisan);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CropLedger = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Economy, Artisan) {
  'use strict';

  // Game version 1.6. Cash rules checked 2026-12-29.
  // Direct merchant sale pays the same day. Shipping bin pays the next morning.
  // Sources: https://stardewvalleywiki.com/Shipping, https://stardewvalleywiki.com/Pierre%27s_General_Store

  const CASH_IN = new Set(['payment']);
  const CASH_OUT = new Set(['purchase', 'fertilize']);

  function cashDelta(event) {
    if (event.amount == null) return 0;
    if (CASH_IN.has(event.eventType)) return event.amount;
    if (CASH_OUT.has(event.eventType)) return -event.amount;
    return 0;
  }

  const MAX_PERIOD_DAYS = 400;

  function isUnknownFertilizer(event) {
    return event.eventType === 'fertilize' && event.amount == null;
  }

  function makeEvent(partial) {
    return {
      id: partial.id,
      scenarioId: partial.scenarioId,
      day: partial.day,
      eventType: partial.eventType,
      crop: partial.crop == null ? null : partial.crop,
      product: partial.product == null ? null : partial.product,
      quantity: partial.quantity == null ? 0 : partial.quantity,
      quality: partial.quality == null ? null : partial.quality,
      amount: Object.prototype.hasOwnProperty.call(partial, 'amount') ? partial.amount : 0,
      batch: partial.batch == null ? null : partial.batch,
      source: partial.source == null ? null : partial.source,
      destination: partial.destination == null ? null : partial.destination,
      dependencies: Array.isArray(partial.dependencies) ? partial.dependencies.slice() : []
    };
  }

  function summarize(events, startingCapital, periodEnd) {
    let inflows = 0;
    let outflows = 0;
    let paidWithinPeriod = 0;
    let paidLater = 0;
    let completionDay = null;
    let periodExpenses = 0;
    let unknown = false;
    let unknownFertilizer = false;
    for (const event of events) {
      if (event.amount == null) unknown = true;
      if (isUnknownFertilizer(event)) unknownFertilizer = true;
      if (CASH_IN.has(event.eventType) && event.amount != null) {
        inflows += event.amount;
        completionDay = Math.max(completionDay || 0, event.day);
        if (periodEnd != null && event.day > periodEnd) paidLater += event.amount;
        else paidWithinPeriod += event.amount;
      }
      if (CASH_OUT.has(event.eventType) && event.amount != null) {
        outflows += event.amount;
        if (periodEnd == null || event.day <= periodEnd) periodExpenses += event.amount;
      }
    }
    const start = startingCapital == null ? null : startingCapital;
    const endingBalance = start == null || unknown ? null : start + inflows - outflows;
    const periodEndBalance = start == null || unknown ? null : start + paidWithinPeriod - periodExpenses;
    return {
      inflows, outflows, unknownFertilizer, paidWithinPeriod, paidLater, endingBalance, periodEndBalance,
      periodCash: unknown ? null : paidWithinPeriod - periodExpenses,
      completionDay,
      net: unknown ? null : inflows - outflows,
      roi: unknown || outflows <= 0 ? null : (inflows - outflows) / outflows * 100
    };
  }

  function applyEvents(events, startingCapital) {
    let cash = startingCapital == null ? null : startingCapital;
    const series = [];
    let lastDay = null;
    let dayIn = 0;
    let dayOut = 0;
    for (const event of events) {
      if (lastDay != null && event.day !== lastDay) {
        series.push({day: lastDay, balance: cash, inflow: dayIn, outflow: dayOut});
        dayIn = 0;
        dayOut = 0;
      }
      lastDay = event.day;
      const delta = cashDelta(event);
      if (delta > 0) dayIn += delta;
      if (delta < 0) dayOut += -delta;
      if (isUnknownFertilizer(event)) cash = null;
      if (cash != null) cash += delta;
    }
    if (lastDay != null) series.push({day: lastDay, balance: cash, inflow: dayIn, outflow: dayOut});
    return {cash, series};
  }

  function balanceOnDay(events, startingCapital, day) {
    let cash = startingCapital == null ? null : startingCapital;
    for (const event of events) {
      if (event.day > day) break;
      if (isUnknownFertilizer(event)) return null;
      if (cash != null) cash += cashDelta(event);
    }
    return cash;
  }

  // Cash for every end day from one plan that runs to the last of them. A shorter horizon drops
  // plantings whose first harvest is too late, and the payments of later harvests come after it.
  function cashByEndDay(plan, from, to) {
    const firstHarvest = new Map();
    const delta = new Map();
    let unknownFrom = Infinity;
    for (const event of plan.events) {
      if (event.eventType === 'harvest' && !firstHarvest.has(event.batch)) firstHarvest.set(event.batch, event.day);
    }
    for (const event of plan.events) {
      const out = CASH_OUT.has(event.eventType);
      if (!out && !CASH_IN.has(event.eventType)) continue;
      const day = out ? Math.max(event.day, firstHarvest.get(event.batch) || event.day) : event.day;
      if (event.amount == null) unknownFrom = Math.min(unknownFrom, day);
      else delta.set(day, (delta.get(day) || 0) + cashDelta(event));
    }
    const start = plan.harvests ? plan.calendarDays[0] : Infinity;
    let cash = 0;
    for (const [day, value] of delta) if (day < from) cash += value;
    const out = [];
    for (let day = from; day <= to; day++) {
      cash += delta.get(day) || 0;
      out.push({day, cash: day < start || day >= unknownFrom ? null : cash});
    }
    return out;
  }

  // Tells which end days need their own plan because a shorter plan is not the beginning of the
  // plan that ends on `to`. That happens when waiting for growth fertilizer that goes on sale on
  // spring day 15 ripens sooner than sowing now, or when a replanted crop ripens sooner than the
  // standing one regrows.
  function ownPlanDays(crop, opts, to) {
    const fastest = Economy.boostedGrowthDays(crop, opts);
    if (crop.regrow && fastest < crop.regrow) return () => true;
    const def = Economy.fertilizerDefs[opts.fertilizer || 'none'];
    if (!def || def.kind !== 'speed') return () => false;
    const group = opts.group && opts.group !== 'all' ? opts.group : crop.seasons[0];
    const now = Economy.fertilizerOffer({...opts, group, day: opts.day == null ? 1 : opts.day});
    if (now.available || !Economy.fertilizerOffer({...opts, group, day: 15}).available) return () => false;
    const first = 15 + fastest, last = 14 + Economy.boostedGrowthDays(crop, {...opts, fertilizer: 'none'}) - 1;
    const waits = (day) => day >= first && day <= last;
    return waits(to) ? () => true : waits;
  }

  function cashSeries(crop, opts, from, to) {
    const start = opts.day == null ? 1 : opts.day;
    const at = (end) => planScenario(crop, {...opts, horizonDays: end - start + 1, compact: true});
    const own = ownPlanDays(crop, opts, to);
    const series = own(to) ? [] : cashByEndDay(at(to), from, to);
    for (let day = from; day <= to; day++) {
      if (!own(day)) continue;
      const p = at(day);
      series[day - from] = {day, cash: p.harvests ? p.cash : null};
    }
    return series;
  }

  // Scores of one traced plan for every end day up to its own, except on ownPlanDays.
  function scoresByEndDay(plan, from, to) {
    const out = [];
    const cuts = plan.trace.harvests, spends = plan.trace.spends;
    const paid = [];
    let h = 0, k = 0, cost = 0, revenue = 0, within = 0, last = null;
    for (let day = from; day <= to; day++) {
      while (k < spends.length && spends[k].from <= day) cost += spends[k++].amount;
      while (h < cuts.length && cuts[h].day <= day) {
        const cut = cuts[h++];
        revenue += cut.total;
        if (cut.last > (last || 0)) last = cut.last;
        for (const [payDay, amount] of cut.pays) {
          if (payDay <= day) within += amount; else paid[payDay] = (paid[payDay] || 0) + amount;
        }
      }
      within += paid[day] || 0;
      if (!h) { out.push(null); continue; }
      const profit = revenue - cost;
      out.push({day, cash: within - cost, projectedProfit: profit, roi: cost > 0 ? profit / cost * 100 : null,
        cost, completionDay: last, harvestCount: h,
        sizes: function () { return cuts.slice(0, this.harvestCount).map((c) => c.units); }});
    }
    return out;
  }

  function workFromEvents(events) {
    const workDays = new Set();
    let actionCount = 0;
    let plants = 0;
    for (const event of events) {
      if (event.eventType === 'plant' || event.eventType === 'harvest' || event.eventType === 'replant'
        || event.eventType === 'processStart' || event.eventType === 'caskStart' || event.eventType === 'pickup') {
        workDays.add(event.day);
        actionCount += event.count || 1;
      }
      if (event.eventType === 'plant' || event.eventType === 'replant') plants += 1;
    }
    return {workDays: workDays.size, actionCount, plantings: plants};
  }

  function calendarFromEvents(events, startingCapital, periodEnd) {
    const totals = summarize(events, startingCapital, periodEnd);
    const work = workFromEvents(events);
    const days = {};
    for (const event of events) {
      if (!days[event.day]) days[event.day] = [];
      days[event.day].push(event);
    }
    return {
      revenue: totals.inflows,
      cost: totals.unknownFertilizer ? null : totals.outflows,
      cash: totals.periodCash, projectedProfit: totals.net,
      endingBalance: totals.endingBalance,
      paidWithinPeriod: totals.paidWithinPeriod,
      paidLater: totals.paidLater,
      workDays: work.workDays,
      actionCount: work.actionCount,
      days
    };
  }

  function viewsFromEvents(events, startingCapital, periodEnd) {
    const totals = summarize(events, startingCapital, periodEnd);
    const applied = applyEvents(events, startingCapital);
    const calendar = calendarFromEvents(events, startingCapital, periodEnd);
    const card = {
      cost: totals.unknownFertilizer ? null : totals.outflows,
      revenue: totals.inflows,
      cash: totals.periodCash, projectedProfit: totals.net,
      roi: totals.roi,
      endingBalance: totals.endingBalance,
      paidWithinPeriod: totals.paidWithinPeriod,
      paidLater: totals.paidLater
    };
    return {
      table: Object.assign({}, card),
      card,
      graph: applied.series,
      calendar
    };
  }

  function extraProfit(processed, raw) {
    if (processed.projectedProfit == null || raw.projectedProfit == null) return null;
    return processed.projectedProfit - raw.projectedProfit;
  }

  function laterPurchaseNote(fert, purchase) {
    return Economy.laterFertilizerNote(fert, purchase.day, purchase.amount / purchase.quantity);
  }

  function fertilizerNote(opts, plans) {
    const fert = Economy.fertilizerOffer(opts);
    if (fert.available) return fert.note;
    const bought = (plans || []).some((plan) => (plan.events || [])
      .some((e) => e.eventType === 'fertilize' && e.product === fert.id && e.amount > 0));
    if (!bought) return fert.note;
    const def = Economy.fertilizerDefs[fert.id];
    return def.label + ' ' + def.pierre + ' g. Säljs från vår dag 15 år 1 och köps en gång per ruta vid första sådden från det datumet. Tidigare sådd sker utan gödsel.';
  }

  function periodEndDay(crop, group, opts) {
    const day = opts.day == null ? 1 : opts.day;
    const period = opts.period || 'season';
    const location = opts.location || 'farm';
    return Economy.reportEndDay(crop, group, period, {...opts, day, location, period, group});
  }

  function planScenario(crop, opts) {
    const options = Economy.normalizeProfile(opts || {});
    const group = options.group && options.group !== 'all' ? options.group : (opts.group || crop.seasons[0]);
    const startDay = opts.day == null ? 1 : opts.day;
    const period = opts.period || 'season';
    const desired = opts.desired != null ? opts.desired : (opts.plants == null ? 1 : opts.plants);
    const location = opts.location || 'farm';
    const sellMethod = opts.sellMethod === 'shipping' ? 'shipping' : 'direct';
    const artisanSale = opts.artisanSale === 'shipping' || opts.artisanSale === 'direct'
      ? opts.artisanSale
      : sellMethod;
    const reinvest = opts.reinvest !== false && opts.reinvest !== 'false' && opts.reinvest !== 'off';
    const processCount = opts.processCount == null || opts.processCount === ''
      ? null
      : Math.max(0, Math.floor(Number(opts.processCount) || 0));
    const processPercent = opts.processPercent == null ? 0 : Number(opts.processPercent) || 0;
    const artisanMachine = opts.artisanMachine || 'preservesJar';
    const artisanMachines = Artisan ? Artisan.machineCountOf(opts.artisanMachines) : 0;
    const artisanKegs = Artisan ? Artisan.machineCountOf(opts.artisanKegs, artisanMachines) : 0;
    const caskQuality = opts.artisanCask || opts.caskQuality || 'gold';
    const recipe = Artisan && (processCount > 0 || (processCount == null && processPercent > 0))
      ? Artisan.recipeFor(crop.name, artisanMachine, {...opts, caskQuality}) : null;
    const canProcess = !!recipe && artisanMachines > 0 && (artisanMachine !== 'cask' || artisanKegs > 0);
    const qualityMode = opts.qualityMode || 'manual';
    const unlimited = opts.capital == null;
    const startingCapital = unlimited ? null : Number(opts.capital);
    const scenarioId = [crop.name, group, startDay, sellMethod, reinvest ? 'reinvest' : 'cash'].join(':');
    const events = [];
    let seq = 0;
    function add(partial) {
      seq += 1;
      const event = makeEvent(Object.assign({id: scenarioId + '#' + seq, scenarioId}, partial));
      events.push(event);
      return event;
    }

    const lastGrow = Economy.lastSeasonDay(crop, group, period, {...opts, day: startDay, location});
    const soil = Economy.createFertilizedSoil(crop, group, opts);
    function fertilizerOn(day) {
      return Economy.fertilizerOffer({...opts, group, day});
    }
    function growthDaysOn(day) {
      return soil.on(day).growthDays;
    }
    let plantedFertLevel = 0;
    let growthDays = growthDaysOn(startDay);
    let periodEnd = periodEndDay(crop, group, {...opts, day: startDay, location, period, group});
    const loopEnd = periodEnd + 1;

    let cash = unlimited ? Infinity : startingCapital;
    let reserved = unlimited ? Infinity : startingCapital;
    let remainingGift = Economy.ownedSeedCount(crop, opts);
    const firstPlantDay = Economy.firstPlantDay(crop, {...opts, day: startDay, group});

    let occupied = false;
    let plantsInGround = 0;
    let nextHarvests = [];
    let batch = 0;
    let lastPlantId = null;
    let lastHarvestId = null;
    let plantedOnce = false;
    let plantsPlanted = 0;
    let firstCycleCost = 0;
    let cashShortfall = null;
    let skipReason = null;
    const limits = {capital: false, shortDay: null, seeds: false, stoppedOn: null, stopReason: null};
    const plantDayList = [];
    const harvestDayList = [];
    const pendingPayments = [];
    const pendingArtisan = new Map();
    // Compact plans merge each day's machine steps into one event per type and skip the views.
    const compact = !!opts.compact;
    const machinePool = canProcess && !compact ? Artisan.createMachinePool(artisanMachines, artisanKegs) : null;
    const scheduler = canProcess && compact ? Artisan.createScheduler(recipe, artisanMachines, artisanKegs, artisanSale) : null;
    const merged = new Map();
    const trace = compact && opts.trace ? {harvests: [], spends: []} : null;
    let cut = null, owed = 0;
    const earn = (day, amount) => {
      cut.total += amount;
      if (day > cut.last) cut.last = day;
      const prev = cut.pays[cut.pays.length - 1];
      if (prev && prev[0] === day) prev[1] += amount; else cut.pays.push([day, amount]);
    };
    const processing = {
      machine: canProcess ? artisanMachine : null, harvests: [], batches: 0,
      queuedBatches: 0, longestWait: 0, waitingAtEnd: 0, lastStartDay: null,
      queuedCaskBatches: 0, longestCaskWait: 0
    };
    const byOrder = (a, b) => a._order - b._order;
    let assignedProcessed = 0;
    let machineDays = 0;

    function spendable() {
      if (unlimited) return Infinity;
      return reinvest ? cash : reserved;
    }

    function pay(day, payment) {
      const paid = add({
        day, eventType: 'payment', crop: crop.name, product: payment.product,
        quantity: payment.quantity, quality: payment.quality, amount: payment.amount,
        batch: payment.batch, source: payment.source, destination: 'wallet',
        dependencies: payment.dependencies
      });
      if (!unlimited && payment.amount != null) cash += payment.amount;
      return paid;
    }

    function collectDuePayments(day) {
      const due = pendingPayments.filter((p) => p.day === day);
      for (const payment of due) pay(day, payment);
      for (let i = pendingPayments.length - 1; i >= 0; i--) {
        if (pendingPayments[i].day === day) pendingPayments.splice(i, 1);
      }
    }

    function mergedOn(day) {
      let slot = merged.get(day);
      if (!slot) { slot = {start: 0, cask: 0, finish: 0, pay: 0, raw: null}; merged.set(day, slot); }
      return slot;
    }

    function flushMerged(day) {
      const slot = merged.get(day);
      if (!slot) return;
      merged.delete(day);
      const put = (eventType, count, quantity, extra) => {
        const event = {id: null, day, eventType, crop: crop.name, product: recipe.product, quantity, quality: null,
          amount: 0, batch: null, source: null, destination: null, dependencies: null, count, ...extra};
        events.push(event);
        return event;
      };
      if (slot.raw) for (const e of slot.raw) { events.push(e); if (e.eventType === 'payment' && !unlimited) cash += e.amount; }
      if (slot.start) put('processStart', slot.start, slot.start * recipe.inputCount, {source: 'harvest', destination: recipe.machine === 'cask' ? 'keg' : recipe.machine});
      if (slot.cask) put('caskStart', slot.cask, slot.cask * recipe.outputCount, {source: 'keg', destination: 'cask'});
      if (slot.finish) {
        put('processFinish', slot.finish, slot.finish * recipe.outputCount, {source: recipe.machine, destination: recipe.machine});
        put('pickup', slot.finish, slot.finish * recipe.outputCount, {source: recipe.machine, destination: 'inventory', quality: recipe.caskQuality || 'normal'});
      }
      if (slot.pay) {
        const amount = slot.pay * recipe.outputCount * recipe.sellPrice;
        put('payment', slot.pay, slot.pay * recipe.outputCount, {amount, destination: 'wallet'});
        if (!unlimited) cash += amount;
      }
    }

    function visit(start, finish, pay, waitDays, waited, caskDay, caskWaitDays, caskWaited) {
      processing.batches += 1;
      if (waited) processing.queuedBatches += 1;
      if (waitDays > processing.longestWait) processing.longestWait = waitDays;
      if (start > periodEnd) processing.waitingAtEnd += 1;
      if (!(processing.lastStartDay >= start)) processing.lastStartDay = start;
      if (caskWaited) processing.queuedCaskBatches += 1;
      if (caskWaitDays > processing.longestCaskWait) processing.longestCaskWait = caskWaitDays;
      mergedOn(start).start += 1;
      if (recipe.machine === 'cask') mergedOn(caskDay).cask += 1;
      mergedOn(finish).finish += 1;
      mergedOn(pay).pay += 1;
      if (trace) earn(pay, recipe.outputCount * recipe.sellPrice);
    }

    function flushArtisan(day) {
      if (compact) return flushMerged(day);
      const due = pendingArtisan.get(day);
      if (!due) return;
      pendingArtisan.delete(day);
      for (const event of due.sort(byOrder)) {
        delete event._order;
        events.push(event);
        if (event.eventType === 'payment' && !unlimited && event.amount != null) cash += event.amount;
      }
    }

    function processHarvest(day, harvest, qty, saleEach) {
      if (!canProcess || qty <= 0) return false;
      const requested = processCount != null
        ? Math.min(qty, processCount)
        : Artisan.countFromPercent(qty, processPercent);
      const processed = Math.floor(requested / recipe.inputCount) * recipe.inputCount;
      processing.harvests.push({day, units: qty, requested, processed, incomplete: requested - processed, raw: qty - processed});
      if (processed <= 0) return false;
      const machine = artisanMachine;
      if (compact) {
        const batches = processed / recipe.inputCount;
        const rawUnits = qty - processed;
        if (rawUnits > 0) {
          const amount = rawUnits * (crop.yieldCount ? saleEach / crop.yieldCount : saleEach);
          const ship = sellMethod === 'shipping';
          const base = {id: null, crop: crop.name, product: crop.name, quantity: rawUnits, quality: null, amount, batch: harvest.batch, dependencies: null};
          if (trace) earn(ship ? day + 1 : day, amount);
          const sell = mergedOn(day), paid = mergedOn(ship ? day + 1 : day);
          (sell.raw || (sell.raw = [])).push({...base, day, eventType: ship ? 'ship' : 'sell', source: 'inventory', destination: ship ? 'shipping-bin' : 'merchant'});
          (paid.raw || (paid.raw = [])).push({...base, day: ship ? day + 1 : day, eventType: 'payment', source: ship ? 'shipping-bin' : 'merchant', destination: 'wallet'});
        }
        assignedProcessed += processed;
        machineDays += scheduler.machineDays(batches);
        scheduler.run(day, batches, visit);
        return true;
      }
      const quality = qualityMode === 'manual' && Number(opts.quality) === 100 && crop.goldGame != null
        ? 'gold'
        : 'normal';
      const rawPrice = crop.yieldCount ? saleEach / crop.yieldCount : saleEach;
      const result = Artisan.enqueueHarvest(machinePool, {
        scenarioId: scenarioId + '-h' + harvestDayList.length,
        crop: crop.name,
        units: qty,
        guaranteedUnits: qty,
        count: requested,
        machine,
        machineCount: artisanMachines,
        harvestDay: day,
        saleMode: artisanSale,
        quality,
        profession5: opts.profession5,
        profession10: opts.profession10,
        farming: opts.farming,
        fertilizer: opts.fertilizer,
        caskQuality,
        rawPrice
      });
      if (!result.processedUnits) return false;
      assignedProcessed += result.processedUnits;
      machineDays += result.machineDays;
      for (const job of result.schedule) {
        processing.batches += 1;
        if (job.waited) processing.queuedBatches += 1;
        processing.longestWait = Math.max(processing.longestWait, job.waitDays);
        if (job.start > periodEnd) processing.waitingAtEnd += 1;
        processing.lastStartDay = Math.max(processing.lastStartDay || 0, job.start);
        if (job.caskWaited) processing.queuedCaskBatches += 1;
        processing.longestCaskWait = Math.max(processing.longestCaskWait, job.caskWaitDays);
      }
      const idMap = {};
      result.events.forEach((src, index) => {
        seq += 1;
        const id = scenarioId + '#' + seq;
        idMap[src.id] = id;
        const rawProduct = src.product == null && (src.eventType === 'sell' || src.eventType === 'payment' || src.eventType === 'ship');
        const deps = (src.dependencies || []).map((dep) => idMap[dep] || dep);
        if (src.eventType === 'sell' && rawProduct) deps.unshift(harvest.id);
        if (src.eventType === 'processStart') deps.unshift(harvest.id);
        let eventType = src.eventType;
        let eventDay = src.day;
        let source = src.source;
        let destination = src.destination;
        if (rawProduct && src.eventType === 'sell') {
          eventType = sellMethod === 'shipping' ? 'ship' : 'sell';
          destination = sellMethod === 'shipping' ? 'shipping-bin' : 'merchant';
        }
        if (rawProduct && src.eventType === 'payment') {
          eventDay = sellMethod === 'shipping' ? day + 1 : day;
          source = sellMethod === 'shipping' ? 'shipping-bin' : 'merchant';
        }
        const event = makeEvent({
          id,
          scenarioId,
          day: eventDay,
          eventType,
          crop: crop.name,
          product: rawProduct ? crop.name : src.product,
          quantity: src.quantity,
          quality: src.quality,
          amount: src.amount,
          batch: src.batch == null ? harvest.batch : String(src.batch),
          source,
          destination,
          dependencies: deps
        });
        event._order = index;
        const due = pendingArtisan.get(eventDay);
        if (due) due.push(event); else pendingArtisan.set(eventDay, [event]);
      });
      return true;
    }

    function canPlantOn(day) {
      if (day < firstPlantDay || day > periodEnd) return false;
      if (occupied) return false;
      if (period === 'first' && plantedOnce) return false;
      if (!crop.growth || crop.name === 'Mixed Seeds') return false;
      if (!Economy.canGrowHere(crop, group, location)) return false;
      const offsets = Economy.harvestOffsets(crop, group, day, period, {...opts, location, day, startDay, growthDays: growthDaysOn(day), group});
      return offsets.length > 0;
    }

    function tryPlant(day) {
      if (!canPlantOn(day)) return false;
      const acquire = Economy.canAcquireSeeds(crop, {...opts, day, group}, remainingGift);
      if (!acquire.ok) {
        if (!plantedOnce) skipReason = acquire.reason;
        return false;
      }
      const offer = Economy.selectSeedOffer(crop, {...opts, day, group, remainingOwned: remainingGift});
      const cycleSoil = soil.on(day);
      const {fert, fertUnit, fertilizedTiles} = cycleSoil;
      const paidPrice = offer.costKind === 'purchase' ? offer.seed : null;
      const cycle = Economy.planCyclePlanting({
        desired, maxTiles: opts.maxTiles, remainingGift, paidPrice, costKind: offer.costKind,
        fertUnit, fertilizedTiles, spendable: spendable(), unlimited
      });
      let plantedNow = cycle.plantedNow;
      let paidNow = cycle.paidNow;
      let giftUsed = cycle.giftUsed;

      const wanted = opts.maxTiles != null ? Math.min(desired, opts.maxTiles) : desired;
      const capped = remainingGift > 0 && paidPrice == null ? Math.min(wanted, remainingGift) : wanted;
      if (capped < wanted && plantedNow > 0) limits.seeds = true;
      if (!unlimited && plantedNow < capped && (plantedNow > 0 || !cycle.reason)) {
        limits.capital = true;
        if (limits.shortDay == null) limits.shortDay = day;
      }
      if (plantedNow <= 0) {
        if (!unlimited && plantedOnce) {
          cashShortfall = reinvest
            ? 'Planen saknar pengar till nästa köp. Framtida intäkter används inte i förväg.'
            : 'Återinvestering är av och inget reserverat kapital finns kvar. Inget nytt köp.';
        } else if (!unlimited && !plantedOnce) {
          skipReason = 'Otillräckligt kapital för minsta planteringsköp.';
        } else if (!plantedOnce && cycle.reason) {
          skipReason = cycle.reason;
        }
        return false;
      }
      const unknownCost = offer.costKind === 'unknown' && paidNow === 0 && giftUsed === 0;
      const seedCost = unknownCost ? null : paidNow * (paidPrice || 0);
      const newFertilizer = cycleSoil.usable ? Math.max(0, plantedNow - fertilizedTiles) : 0;
      const fertCost = newFertilizer === 0 ? 0 : (fertUnit != null ? fertUnit * newFertilizer : null);
      const totalCost = seedCost == null || fertCost == null ? null : seedCost + fertCost;
      // An unknown fertilizer price must not hide the known seed cost from the budget.
      const knownCost = fertCost == null ? seedCost : totalCost;
      if (!unlimited && knownCost != null && knownCost > spendable() + 1e-9) {
        cashShortfall = 'Planen saknar pengar till nästa köp. Framtida intäkter används inte i förväg.';
        return false;
      }
      remainingGift -= giftUsed;
      if (trace) owed = knownCost || 0;

      batch += 1;
      const batchId = 'batch-' + batch;
      const deps = [];
      if (unknownCost) {
        const buy = add({
          day, eventType: 'purchase', crop: crop.name, product: crop.name + ' Seeds',
          quantity: plantedNow, quality: null, amount: null, batch: batchId,
          source: offer.shop, destination: 'inventory', dependencies: lastHarvestId ? [lastHarvestId] : []
        });
        deps.push(buy.id);
      } else if (paidNow > 0) {
        const buy = add({
          day, eventType: 'purchase', crop: crop.name, product: crop.name + ' Seeds',
          quantity: paidNow, quality: null, amount: seedCost, batch: batchId,
          source: offer.shop, destination: 'inventory', dependencies: lastHarvestId ? [lastHarvestId] : []
        });
        deps.push(buy.id);
      } else if (giftUsed > 0) {
        const take = add({
          day, eventType: 'inventory', crop: crop.name, product: crop.name + ' Seeds',
          quantity: giftUsed, quality: null, amount: 0, batch: batchId,
          source: 'inventory', destination: 'inventory', dependencies: []
        });
        deps.push(take.id);
      }
      if (newFertilizer > 0 && (fertCost == null || fertCost > 0 || fert.kind === 'purchase')) {
        const fertilize = add({
          day, eventType: 'fertilize', crop: crop.name, product: fert.id,
          quantity: newFertilizer, quality: null, amount: fertCost, batch: batchId,
          source: fert.shop || (fert.kind === 'unknown' ? 'craft' : 'pierre'), destination: 'tiles', dependencies: deps.slice()
        });
        deps.push(fertilize.id);
      }
      const plantType = plantedOnce ? 'replant' : 'plant';
      const planted = add({
        day, eventType: plantType, crop: crop.name, product: crop.name,
        quantity: plantedNow, quality: null, amount: 0, batch: batchId,
        source: 'inventory', destination: 'tiles', dependencies: deps
      });
      if (!unlimited && knownCost != null) {
        cash -= knownCost;
        reserved = Math.max(0, reserved - knownCost);
      }
      occupied = true;
      plantsInGround = plantedNow;
      plantedOnce = true;
      lastPlantId = planted.id;
      plantDayList.push(day);
      if (plantDayList.length === 1) {
        plantsPlanted = plantedNow;
        firstCycleCost = fertCost == null ? null : (totalCost == null ? 0 : totalCost);
      }
      growthDays = cycleSoil.growthDays;
      const offsets = Economy.harvestOffsets(crop, group, day, period, {...opts, location, day, startDay, growthDays, group});
      nextHarvests = offsets.map((t) => day + t);
      soil.plant(day, plantedNow, crop.regrow ? nextHarvests[nextHarvests.length - 1] : nextHarvests[0]);
      plantedFertLevel = cycleSoil.fertLevel;
      return true;
    }

    function harvestIfDue(day) {
      if (!occupied || !nextHarvests.includes(day)) return;
      const qty = plantsInGround * crop.yieldCount;
      const harvest = add({
        day, eventType: 'harvest', crop: crop.name, product: crop.name,
        quantity: qty, quality: qualityMode === 'normal' ? 'normal' : qualityMode,
        amount: 0, batch: 'batch-' + batch, source: 'tiles', destination: 'inventory',
        dependencies: lastPlantId ? [lastPlantId] : []
      });
      lastHarvestId = harvest.id;
      harvestDayList.push(day);
      if (trace) {
        cut = {day, units: qty, total: 0, last: 0, pays: []};
        trace.harvests.push(cut);
        if (owed) { trace.spends.push({from: day, amount: owed}); owed = 0; }
      }
      const saleEach = Economy.unitRevenue(crop, {...opts, quality: opts.quality == null ? 0 : opts.quality, qualityMode}, plantedFertLevel, crop.yieldCount);
      if (processHarvest(day, harvest, qty, saleEach)) {
        nextHarvests = nextHarvests.filter((d) => d !== day);
        if (!crop.regrow || nextHarvests.length === 0) {
          occupied = false;
          plantsInGround = 0;
        }
        return;
      }
      const saleAmount = plantsInGround * saleEach;
      const saleType = sellMethod === 'shipping' ? 'ship' : 'sell';
      const sale = add({
        day, eventType: saleType, crop: crop.name, product: crop.name,
        quantity: qty, quality: qualityMode === 'normal' ? 'normal' : qualityMode,
        amount: saleAmount, batch: 'batch-' + batch,
        source: 'inventory', destination: sellMethod === 'shipping' ? 'shipping-bin' : 'merchant',
        dependencies: [harvest.id]
      });
      const payDay = sellMethod === 'shipping' ? day + 1 : day;
      if (trace) earn(payDay, saleAmount);
      const payment = {
        day: payDay, product: crop.name, quantity: qty,
        quality: sale.quality, amount: saleAmount, batch: sale.batch,
        source: sale.destination, dependencies: [sale.id]
      };
      if (payDay === day) pay(day, payment);
      else pendingPayments.push(payment);

      nextHarvests = nextHarvests.filter((d) => d !== day);
      if (!crop.regrow || nextHarvests.length === 0) {
        occupied = false;
        plantsInGround = 0;
      }
    }

    add({
      day: startDay, eventType: 'start', crop: crop.name, product: null,
      quantity: 0, quality: null, amount: 0, batch: null,
      source: 'profile', destination: 'wallet', dependencies: []
    });

    if (periodEnd - startDay + 1 > MAX_PERIOD_DAYS) {
      skipReason = 'Perioden är för lång. Kalkylen stöder högst ' + MAX_PERIOD_DAYS + ' dagar.';
    } else if (!crop.growth || crop.name === 'Mixed Seeds') {
      skipReason = 'Ingen definierad skörd för den här grödan.';
    } else if (!Economy.canGrowHere(crop, group, location)) {
      skipReason = Economy.cannotGrowReason(crop);
    } else if (Economy.eggPurchaseMissed(crop, {...opts, day: startDay, group}, remainingGift)) {
      skipReason = Economy.eggMissedReason(group);
    } else if (!Economy.canAcquireSeeds(crop, {...opts, day: startDay, group}, remainingGift).ok) {
      skipReason = Economy.canAcquireSeeds(crop, {...opts, day: startDay, group}, remainingGift).reason;
    } else if (!Economy.harvestOffsets(crop, group, firstPlantDay, period, {...opts, location, day: firstPlantDay, startDay, growthDays: growthDaysOn(firstPlantDay), group}).length) {
      skipReason = 'Hinner inte skördas före periodens slut.';
    }

    let day = startDay;
    let guard = 0;
    while ((day <= loopEnd || pendingPayments.length || pendingArtisan.size || merged.size) && guard < MAX_PERIOD_DAYS) {
      guard += 1;
      collectDuePayments(day);
      flushArtisan(day);
      if (day <= periodEnd) {
        harvestIfDue(day);
        flushArtisan(day);
        if (!skipReason) tryPlant(day);
      }
      day += 1;
    }
    while (pendingPayments.length) {
      const payment = pendingPayments.shift();
      pay(payment.day, payment);
    }
    if (plantedOnce) {
      const lastHarvest = harvestDayList[harvestDayList.length - 1];
      if (period === 'first') limits.stopReason = 'once';
      else if (occupied) limits.stopReason = 'time';
      else if (!canPlantOn(lastHarvest)) limits.stopReason = 'time';
      else if (!Economy.canAcquireSeeds(crop, {...opts, day: lastHarvest, group}, remainingGift).ok) limits.stopReason = 'seeds';
      else limits.stopReason = 'capital';
      limits.stoppedOn = lastHarvest;
      limits.seasonEnd = location === 'farm' && lastGrow < periodEnd;
    }
    for (const later of [...pendingArtisan.keys(), ...merged.keys()].sort((a, b) => a - b)) flushArtisan(later);

    if (period === 'first' && harvestDayList.length && !opts.horizonDays) {
      periodEnd = harvestDayList[0];
      processing.waitingAtEnd = events.reduce((n, e) => n + (e.eventType === 'processStart' && e.day > periodEnd ? e.count || 1 : 0), 0);
    }
    const totals = summarize(events, startingCapital, periodEnd);
    const views = compact ? {graph: null, calendar: null} : viewsFromEvents(events, startingCapital == null ? 0 : startingCapital, periodEnd);
    const work = workFromEvents(events);
    const harvests = harvestDayList.length;
    const units = events.filter((e) => e.eventType === 'harvest').reduce((sum, e) => sum + e.quantity, 0);
    const seedPurchases = events.filter((e) => e.eventType === 'purchase' && e.product && /Seeds$/.test(e.product)).length
      + events.filter((e) => e.eventType === 'inventory').length;
    const unknownFertCost = events.some(isUnknownFertilizer);
    const laterFert = events.find((e) => e.eventType === 'fertilize' && e.amount > 0) || null;
    let paybackDay = null;
    let spent = 0;
    let received = 0;
    for (const event of events) {
      if (CASH_OUT.has(event.eventType) && event.amount != null) spent += event.amount;
      if (CASH_IN.has(event.eventType) && event.amount != null) received += event.amount;
      if (!unknownFertCost && paybackDay == null && spent > 0 && received >= spent) paybackDay = event.day;
    }

    if (!harvests && !skipReason) {
      skipReason = cashShortfall || 'Inga plantor ryms inom kapital, rutor eller önskat antal.';
    }

    const offer = Economy.selectSeedOffer(crop, {...opts, day: firstPlantDay, group});
    const fert = fertilizerOn(firstPlantDay);
    const fertUsable = !!fert.available;
    growthDays = growthDaysOn(plantDayList[0] || firstPlantDay);
    const seedUnit = offer.costKind === 'purchase' ? offer.seed : offer.costKind === 'free' ? 0 : null;
    const fertUnit = Economy.fertilizerUnitCost(fert);
    const unitCost = seedUnit == null ? null : seedUnit + (fertUnit || 0);
    const suggested = Economy.allocatePlants({capital: opts.capital, unitCost, maxTiles: opts.maxTiles, desired});
    let constraint = harvests ? suggested.constraint : null;
    if (harvests && plantsPlanted < desired) {
      if (opts.maxTiles != null && plantsPlanted === opts.maxTiles) constraint = 'tiles';
      else if (!unlimited && plantsPlanted < desired) constraint = plantsPlanted === suggested.plants ? suggested.constraint : 'capital';
      else if (Economy.ownedSeedCount(crop, opts) > 0 && plantsPlanted <= Economy.ownedSeedCount(crop, opts) && offer.costKind !== 'purchase') constraint = 'inventory';
    }
    const moneyLeft = startingCapital == null || firstCycleCost == null ? null : startingCapital - firstCycleCost;
    const unknownCost = events.some((e) => e.amount == null);
    // Count ingredients on both sides: five fruit give one Dried Fruit.
    const inputByStart = compact ? null : new Map(events.filter((e) => e.eventType === 'processStart').map((e) => [e.id, e.quantity]));
    const finishedProcessed = compact
      ? events.reduce((n, e) => n + (e.eventType === 'processFinish' && e.day <= periodEnd ? e.count * recipe.inputCount : 0), 0)
      : events
      .filter((e) => e.eventType === 'processFinish' && e.day <= periodEnd)
      .reduce((sum, e) => sum + (inputByStart.get(e.dependencies[0]) || 0), 0);
    const unfinishedProcessed = Math.max(0, assignedProcessed - finishedProcessed);
    const revenue = harvests ? totals.inflows : null;
    const cost = !harvests || unknownCost ? null : totals.outflows;
    const projectedProfit = cost == null ? null : totals.net;
    const cashFlow = cost == null ? null : totals.periodCash;
    const roi = cost > 0 && projectedProfit != null ? projectedProfit / cost * 100 : null;
    let horizon;
    if (opts.horizonDays) horizon = opts.horizonDays;
    else if (period === 'first') horizon = (harvestDayList[0] ? harvestDayList[0] - startDay : growthDays || crop.growth);
    else if (period === 'season') horizon = 29 - startDay;
    else horizon = lastGrow - startDay + 1;

    return {
      ...crop,
      group, harvests, units, unitsGuaranteed: units, plants: harvests ? plantsPlanted : 0,
      desired, plantsPlanted, quality: opts.quality == null ? 0 : opts.quality, outcome: 'base',
      cost, revenue, projectedProfit, completionDay: totals.completionDay, cash: cashFlow, roi, daily: cashFlow == null ? null : cashFlow / horizon,
      horizon, dates: harvestDayList.map((d) => d - (plantDayList[0] || startDay)),
      calendarDays: harvestDayList, seedPurchases, plantDay: plantDayList[0] || firstPlantDay,
      seed: offer.costKind === 'free' ? 0 : offer.seed,
      shop: offer.costKind === 'free' ? 'reward' : offer.shop,
      costKind: harvests && events.some((e) => e.eventType === 'purchase')
        ? (events.some((e) => e.eventType === 'purchase' && e.amount == null) ? 'unknown' : 'purchase')
        : (harvests && events.some((e) => e.eventType === 'inventory') ? 'free' : offer.costKind),
      offerNote: [offer.offerNote, !fertUsable && laterFert ? laterPurchaseNote(fert, laterFert) : fert.note].filter(Boolean).join(' '),
      limitations: offer.limitations, action: crop.name,
      yieldUsed: crop.yieldCount, growthDays: growthDays || crop.growth, location,
      constraint, moneyLeft, initialCost: firstCycleCost,
      suggestedPlants: suggested.plants, ownedSeeds: Economy.ownedSeedCount(crop, opts),
      capitalSnapshot: startingCapital, skipReason, qualityMode,
      qualityEstimated: qualityMode === 'auto',
      fertilizer: fertUsable || laterFert ? fert.id : 'none',
      fertilizerCost: unknownFertCost
        ? null
        : events.filter((e) => e.eventType === 'fertilize').reduce((s, e) => s + (e.amount || 0), 0),
      events, scenarioId, startingCapital, periodEnd, sellMethod, reinvest,
      endingBalance: unknownCost ? null : (harvests ? totals.endingBalance : startingCapital),
      periodEndBalance: unknownCost ? null : (harvests ? totals.periodEndBalance : startingCapital),
      paidWithinPeriod: totals.paidWithinPeriod, paidLater: totals.paidLater,
      paybackDay, workDays: work.workDays, actionCount: work.actionCount,
      cashShortfall, series: views.graph, calendar: views.calendar, views,
      plantDays: plantDayList, normalUnits: units, goldUnits: 0,
      unfinishedProcessed, assignedProcessed, machineDays, processing, trace, limits
    };
  }

  return {
    makeEvent, summarize, applyEvents, balanceOnDay, cashByEndDay, cashSeries, ownPlanDays, scoresByEndDay, viewsFromEvents,
    calendarFromEvents, workFromEvents, planScenario, cashDelta, extraProfit, fertilizerNote
  };
});

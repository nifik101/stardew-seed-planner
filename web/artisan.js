(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CropArtisan = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Game version 1.6. Checked 2026-12-29 against Stardew Valley Wiki.
  // Processing is DOM-free and emits ledger-shaped events. No cash balance is kept here.
  const GAME_VERSION = '1.6';
  const CHECKED_ON = '2026-12-29';
  const MINUTES_PER_DAY = 1600;
  const DAYTIME_MINUTES = 1200;
  const DEFAULT_LOAD_MINUTE = 0;

  const BASE_PRICE = {
    Parsnip: 35, 'Green Bean': 40, Cauliflower: 175, Potato: 80, Garlic: 60, Kale: 110,
    Rhubarb: 220, Strawberry: 120, 'Unmilled Rice': 30, Blueberry: 50, Corn: 50,
    'Hot Pepper': 40, Radish: 90, 'Red Cabbage': 260, Starfruit: 750, Melon: 250,
    Hops: 25, Sunflower: 80, Wheat: 25, Tomato: 60, Amaranth: 150, Artichoke: 160,
    Beet: 100, 'Bok Choy': 80, Cranberry: 75, Eggplant: 60, Grape: 80, Pumpkin: 320,
    Yam: 160, 'Ancient Fruit': 550, 'Cactus Fruit': 75, Pineapple: 300, 'Taro Root': 100,
    'Coffee Bean': 15, Carrot: 35, 'Summer Squash': 45, Broccoli: 70, Powdermelon: 60,
    'Qi Fruit': 1, 'Sweet Gem Berry': 3000, 'Tea Leaves': 50
  };

  const FRUITS = new Set([
    'Ancient Fruit', 'Blueberry', 'Cactus Fruit', 'Cranberry', 'Grape', 'Hot Pepper',
    'Melon', 'Pineapple', 'Powdermelon', 'Qi Fruit', 'Rhubarb', 'Starfruit',
    'Strawberry'
  ]);
  const VEGETABLES = new Set([
    'Amaranth', 'Artichoke', 'Beet', 'Bok Choy', 'Broccoli', 'Carrot', 'Cauliflower',
    'Corn', 'Eggplant', 'Garlic', 'Green Bean', 'Hops', 'Kale', 'Parsnip', 'Potato',
    'Pumpkin', 'Radish', 'Red Cabbage', 'Summer Squash', 'Taro Root', 'Tea Leaves',
    'Tomato', 'Unmilled Rice', 'Wheat', 'Yam'
  ]);
  const NO_TILLER = new Set(['Coffee Bean', 'Sweet Gem Berry']);
  const CASK_PRODUCTS = {
    Wine: {silver: 14, gold: 28, iridium: 56},
    Beer: {silver: 7, gold: 14, iridium: 28},
    'Pale Ale': {silver: 9, gold: 17, iridium: 34}
  };
  const QUALITY_MULT = {normal: 1, silver: 1.25, gold: 1.5, iridium: 2};

  function qualityPrice(base, quality) {
    const mult = QUALITY_MULT[quality] || 1;
    return Math.floor(base * mult);
  }

  function applyTiller(price, crop, opts) {
    if (!opts || NO_TILLER.has(crop) || opts.profession5 !== 'tiller' || (opts.farming || 0) < 5) return price;
    return Math.floor(price * 1.1);
  }

  function applyArtisan(price, artisanBonus, opts) {
    if (!artisanBonus) return price;
    if (!opts || opts.profession10 !== 'artisan' || (opts.farming || 0) < 10) return price;
    // Integer arithmetic: 180 * 1.4 is 251.99999999999997 in floating point.
    return Math.floor(price * 14 / 10);
  }

  // Machine clock in minutes since 06:00 on day 0. The player is awake for the first
  // 1 200 minutes of each 1 600-minute day and passes out at 02:00.
  function awakeAt(clock) {
    const day = Math.floor(clock / MINUTES_PER_DAY);
    return clock - day * MINUTES_PER_DAY < DAYTIME_MINUTES ? clock : (day + 1) * MINUTES_PER_DAY;
  }

  function clockDay(clock) {
    return Math.floor(clock / MINUTES_PER_DAY);
  }

  function readyOffsetDays(processMinutes, startMinute) {
    const start = startMinute == null ? DEFAULT_LOAD_MINUTE : startMinute;
    return clockDay(awakeAt(start + processMinutes));
  }

  function kegProduct(crop, base) {
    if (crop === 'Wheat') return {product: 'Beer', sellPrice: 200, processMinutes: 1750, artisanBonus: true, outputCount: 1, inputCount: 1, cask: true};
    if (crop === 'Hops') return {product: 'Pale Ale', sellPrice: 300, processMinutes: 2250, artisanBonus: true, outputCount: 1, inputCount: 1, cask: true};
    if (crop === 'Tea Leaves') return {product: 'Green Tea', sellPrice: 100, processMinutes: 180, artisanBonus: true, outputCount: 1, inputCount: 1, cask: false};
    if (crop === 'Coffee Bean') return {product: 'Coffee', sellPrice: 150, processMinutes: 120, artisanBonus: false, outputCount: 1, inputCount: 5, sameQuality: true, shippingOnly: true, cask: false};
    if (FRUITS.has(crop)) return {product: 'Wine', sellPrice: base * 3, processMinutes: 10000, artisanBonus: true, outputCount: 1, inputCount: 1, cask: true};
    if (VEGETABLES.has(crop)) return {product: 'Juice', sellPrice: Math.floor(base * 2.25), processMinutes: 6000, artisanBonus: true, outputCount: 1, inputCount: 1, cask: false};
    return null;
  }

  function recipeFor(crop, machine, opts) {
    const base = BASE_PRICE[crop];
    if (base == null) return null;
    const options = opts || {};
    if (machine === 'preservesJar') {
      if (!FRUITS.has(crop) && !VEGETABLES.has(crop)) return null;
      return {
        crop, machine, product: FRUITS.has(crop) ? 'Jelly' : 'Pickles',
        inputCount: 1, outputCount: 1, processMinutes: 4000,
        processDays: readyOffsetDays(4000, DEFAULT_LOAD_MINUTE),
        sellPrice: applyArtisan(2 * base + 50, true, options),
        artisanBonus: true, sameQuality: false, shippingOnly: false, cask: false
      };
    }
    if (machine === 'keg') {
      const keg = kegProduct(crop, base);
      if (!keg) return null;
      return {
        crop, machine, product: keg.product, inputCount: keg.inputCount, outputCount: keg.outputCount,
        processMinutes: keg.processMinutes, processDays: readyOffsetDays(keg.processMinutes, DEFAULT_LOAD_MINUTE),
        sellPrice: applyArtisan(keg.sellPrice, keg.artisanBonus, options),
        artisanBonus: keg.artisanBonus, sameQuality: !!keg.sameQuality, shippingOnly: !!keg.shippingOnly, cask: !!keg.cask
      };
    }
    if (machine === 'dehydrator') {
      if (!FRUITS.has(crop)) return null;
      const raisins = crop === 'Grape';
      const sell = raisins ? 600 : Math.floor(base * 7.5) + 25;
      return {
        crop, machine, product: raisins ? 'Raisins' : 'Dried Fruit',
        // DaysUntilReady 1 in Data/Machines: always ready the next morning.
        inputCount: 5, outputCount: 1, processMinutes: MINUTES_PER_DAY,
        processDays: 1, nextMorning: true,
        sellPrice: applyArtisan(sell, true, options),
        artisanBonus: true, sameQuality: true, shippingOnly: false, cask: false
      };
    }
    if (machine === 'cask') {
      const keg = recipeFor(crop, 'keg', options);
      if (!keg || !keg.cask) return null;
      const target = options.caskQuality || 'gold';
      const aging = CASK_PRODUCTS[keg.product];
      if (!aging || !aging[target]) return null;
      const unaged = kegProduct(crop, base);
      const agedSell = applyArtisan(Math.floor(unaged.sellPrice * QUALITY_MULT[target]), true, options);
      return {
        crop, machine, product: keg.product, inputCount: 1, outputCount: 1,
        processMinutes: keg.processMinutes, processDays: keg.processDays + aging[target],
        kegDays: keg.processDays, agingDays: aging[target],
        sellPrice: agedSell, artisanBonus: true, sameQuality: false, shippingOnly: false,
        cask: true, caskQuality: target, unagedPrice: keg.sellPrice
      };
    }
    return null;
  }

  function machinesFor(crop) {
    return ['preservesJar', 'keg', 'dehydrator', 'cask'].filter((machine) => recipeFor(crop, machine));
  }

  function physicalUnits(units, guaranteedUnits) {
    if (guaranteedUnits != null) return Math.max(0, Math.floor(guaranteedUnits));
    if (!Number.isFinite(units)) return 0;
    return Math.max(0, Math.floor(units));
  }

  function countFromPercent(units, percent) {
    const physical = physicalUnits(units);
    const pct = Math.max(0, Math.min(100, Number(percent) || 0));
    return Math.max(0, Math.min(physical, Math.round(physical * pct / 100)));
  }

  function percentFromCount(units, count) {
    const physical = physicalUnits(units);
    if (!physical) return 0;
    const n = Math.max(0, Math.min(physical, Math.floor(Number(count) || 0)));
    return Math.round(n / physical * 100);
  }

  function resolveCount(input, physical) {
    if (input.count != null && input.count !== '') {
      return Math.max(0, Math.min(physical, Math.floor(Number(input.count) || 0)));
    }
    return countFromPercent(physical, input.percent == null ? 0 : input.percent);
  }

  function nextId(state) {
    state.seq += 1;
    return state.scenarioId + '-' + state.seq;
  }

  function emit(state, fields) {
    const event = {
      id: nextId(state),
      scenarioId: state.scenarioId,
      day: fields.day,
      eventType: fields.eventType,
      crop: fields.crop == null ? null : fields.crop,
      product: fields.product == null ? null : fields.product,
      quantity: fields.quantity == null ? 0 : fields.quantity,
      quality: fields.quality == null ? null : fields.quality,
      amount: fields.amount == null ? 0 : fields.amount,
      batch: fields.batch == null ? null : fields.batch,
      source: fields.source == null ? null : fields.source,
      destination: fields.destination == null ? null : fields.destination,
      dependencies: fields.dependencies ? fields.dependencies.slice() : []
    };
    state.events.push(event);
    return event;
  }

  function paymentDay(pickupDay, saleMode) {
    return saleMode === 'shipping' ? pickupDay + 1 : pickupDay;
  }

  function rawUnitPrice(crop, quality, opts) {
    const base = BASE_PRICE[crop];
    if (base == null) return opts && opts.rawPrice != null ? opts.rawPrice : 0;
    return applyTiller(qualityPrice(base, quality || 'normal'), crop, opts);
  }

  // An omitted count keeps the old default of one machine. An explicit zero means no capacity.
  function machineCountOf(value, fallback) {
    if (value == null || value === '') return fallback == null ? 1 : fallback;
    const n = Math.floor(Number(value));
    return Number.isFinite(n) ? Math.max(0, n) : 0;
  }

  function machineList(count) {
    return Array.from({length: count}, (_, index) => ({id: index + 1, freeAt: null}));
  }

  // For the Cask chain, machineCount is the number of Casks and kegCount the Kegs before them.
  function createMachinePool(machineCount, kegCount) {
    const count = machineCountOf(machineCount);
    const kegs = machineCountOf(kegCount, count);
    return {machineCount: count, machines: machineList(count), kegCount: kegs, kegs: machineList(kegs), seq: 0};
  }

  function earliestMachine(machines, notBefore) {
    let best = machines[0];
    let bestAt = Infinity;
    for (const m of machines) {
      const at = m.freeAt == null ? notBefore : Math.max(notBefore, m.freeAt);
      if (at < bestAt) { best = m; bestAt = at; }
      if (bestAt === notBefore) break;
    }
    return {machine: best, at: bestAt};
  }

  // Same choice as earliestMachine for a pool used by one recipe only: a binary heap on
  // (free time, index), where machines that are already free count as equally free.
  function machineQueue(count) {
    const free = new Float64Array(count).fill(-Infinity);
    const heap = Array.from({length: count}, (_, i) => i);
    let floor = -Infinity;
    const key = (i) => (free[i] > floor ? free[i] : floor);
    const before = (a, b) => { const x = key(a), y = key(b); return x < y || (x === y && a < b); };
    const sink = (k) => {
      const i = heap[k];
      for (;;) {
        let c = 2 * k + 1;
        if (c >= count) break;
        if (c + 1 < count && before(heap[c + 1], heap[c])) c += 1;
        if (!before(heap[c], i)) break;
        heap[k] = heap[c];
        k = c;
      }
      heap[k] = i;
    };
    return {
      from(at) {
        if (at === floor) return;
        floor = at;
        for (let k = (count >> 1) - 1; k >= 0; k--) sink(k);
      },
      take() { return key(heap[0]); },
      release(at) { free[heap[0]] = at; sink(0); }
    };
  }

  // Schedules batches exactly like enqueueHarvest, without one event per step.
  // visit(startDay, finishDay, payDay, waitDays, waited, caskDay, caskWaitDays, caskWaited).
  function createScheduler(recipe, machineCount, kegCount, saleMode) {
    const chained = recipe.machine === 'cask';
    const first = machineQueue(chained ? kegCount : machineCount);
    const casks = chained ? machineQueue(machineCount) : null;
    const aging = (recipe.agingDays || 0) * MINUTES_PER_DAY;
    const delay = recipe.shippingOnly || saleMode === 'shipping' ? 1 : 0;
    const perBatch = (recipe.processMinutes + aging) / MINUTES_PER_DAY;
    return {
      machineDays(batches) { let sum = 0; for (let i = 0; i < batches; i++) sum += perBatch; return sum; },
      run(harvestDay, batches, visit) {
        const harvestAt = harvestDay * MINUTES_PER_DAY;
        first.from(harvestAt);
        for (let i = 0; i < batches; i++) {
          const startAt = first.take();
          const readyAt = recipe.nextMorning ? (clockDay(startAt) + 1) * MINUTES_PER_DAY : awakeAt(startAt + recipe.processMinutes);
          first.release(readyAt);
          let caskAt = readyAt;
          if (casks) { casks.from(readyAt); caskAt = casks.take(); casks.release(caskAt + aging); }
          const start = clockDay(startAt), finish = clockDay(caskAt + aging), caskDay = clockDay(caskAt);
          visit(start, finish, finish + delay, start - harvestDay, startAt > harvestAt, caskDay, caskDay - clockDay(readyAt), caskAt > readyAt);
        }
      }
    };
  }

  function batchDays(recipe) {
    return recipe.processMinutes / MINUTES_PER_DAY + (recipe.agingDays || 0);
  }

  function simulateQueue(input) {
    const scenarioId = input.scenarioId || 'queue';
    const state = {scenarioId, seq: input.seq == null ? 0 : input.seq, events: []};
    const units = physicalUnits(input.units, input.guaranteedUnits);
    const recipeSize = input.recipeSize == null ? 1 : input.recipeSize;
    const outputPerBatch = input.outputPerBatch == null ? 1 : input.outputPerBatch;
    const machineCount = machineCountOf(input.machineCount);
    const processDays = input.processDays == null
      ? readyOffsetDays(input.processMinutes || 0, input.loadMinute || 0)
      : input.processDays;
    const startDay = input.startDay == null ? 0 : input.startDay;
    const saleMode = input.immediatePayment ? 'direct' : (input.saleMode || 'direct');
    const rawPrice = input.rawPrice == null ? 0 : input.rawPrice;
    const productPrice = input.productPrice == null ? 0 : input.productPrice;
    const machines = input.machines || Array.from({length: machineCount}, () => ({freeAt: null}));
    const casks = input.casks || null;
    const capacity = machines.length > 0 && (!casks || casks.length > 0);
    const requested = !capacity ? 0 : input.count == null ? units : Math.max(0, Math.min(units, Math.floor(input.count)));
    const batchesPossible = Math.floor(requested / recipeSize);
    const processedUnits = batchesPossible * recipeSize;
    const leftoverAssigned = requested - processedUnits;
    const rawUnits = units - processedUnits;
    const processMinutes = input.processDays != null ? processDays * MINUTES_PER_DAY : (input.processMinutes || 0);
    const agingMinutes = (input.agingDays || 0) * MINUTES_PER_DAY;
    const harvestAt = awakeAt(startDay * MINUTES_PER_DAY + (input.loadMinute || 0));
    const finishByDay = {};
    const schedule = [];
    const firstMachine = casks ? 'keg' : (input.machine || 'machine');
    let processedRevenue = 0;
    let rawRevenue = 0;
    let lastPaymentDay = startDay;
    let machineDays = 0;

    if (rawUnits > 0) {
      const sell = emit(state, {
        day: startDay, eventType: 'sell', crop: input.crop, product: null,
        quantity: rawUnits, quality: input.quality || 'normal', amount: rawUnits * rawPrice,
        source: 'harvest', destination: saleMode === 'shipping' ? 'shippingBin' : 'merchant'
      });
      const payDay = paymentDay(startDay, saleMode);
      emit(state, {
        day: payDay, eventType: 'payment', crop: input.crop, product: null,
        quantity: rawUnits, quality: input.quality || 'normal', amount: rawUnits * rawPrice,
        source: sell.destination, destination: 'wallet', dependencies: [sell.id]
      });
      rawRevenue = rawUnits * rawPrice;
      lastPaymentDay = Math.max(lastPaymentDay, payDay);
    }

    for (let batch = 1; batch <= batchesPossible; batch++) {
      const {machine, at: startAt} = earliestMachine(machines, harvestAt);
      const readyAt = input.nextMorning ? (clockDay(startAt) + 1) * MINUTES_PER_DAY : awakeAt(startAt + processMinutes);
      // The Keg is emptied when the product is collected. It waits outside if every Cask is busy.
      const cask = casks ? earliestMachine(casks, readyAt) : null;
      const finishAt = (cask ? cask.at : readyAt) + agingMinutes;
      const start = clockDay(startAt);
      const finish = clockDay(finishAt);
      const pickup = finish;
      const pay = paymentDay(pickup, saleMode);
      const startEvent = emit(state, {
        day: start, eventType: 'processStart', crop: input.crop, product: input.product,
        quantity: recipeSize, quality: input.quality || 'normal', amount: 0, batch,
        source: 'harvest', destination: firstMachine
      });
      const caskEvent = cask ? emit(state, {
        day: clockDay(cask.at), eventType: 'caskStart', crop: input.crop, product: input.product,
        quantity: outputPerBatch, quality: 'normal', amount: 0, batch,
        source: 'keg', destination: 'cask', dependencies: [startEvent.id]
      }) : null;
      const finishEvent = emit(state, {
        day: finish, eventType: 'processFinish', crop: input.crop, product: input.product,
        quantity: outputPerBatch, quality: 'normal', amount: 0, batch,
        source: input.machine || 'machine', destination: input.machine || 'machine',
        dependencies: caskEvent ? [startEvent.id, caskEvent.id] : [startEvent.id]
      });
      const pickupEvent = emit(state, {
        day: pickup, eventType: 'pickup', crop: input.crop, product: input.product,
        quantity: outputPerBatch, quality: input.caskQuality || 'normal', amount: 0, batch,
        source: input.machine || 'machine', destination: 'inventory',
        dependencies: [finishEvent.id]
      });
      const amount = outputPerBatch * productPrice;
      const sell = emit(state, {
        day: pickup, eventType: 'sell', crop: input.crop, product: input.product,
        quantity: outputPerBatch, quality: input.caskQuality || 'normal', amount, batch,
        source: 'inventory', destination: saleMode === 'shipping' ? 'shippingBin' : 'merchant',
        dependencies: [pickupEvent.id]
      });
      emit(state, {
        day: pay, eventType: 'payment', crop: input.crop, product: input.product,
        quantity: outputPerBatch, quality: input.caskQuality || 'normal', amount, batch,
        source: sell.destination, destination: 'wallet', dependencies: [pickupEvent.id, sell.id]
      });
      finishByDay[finish] = (finishByDay[finish] || 0) + outputPerBatch;
      processedRevenue += amount;
      lastPaymentDay = Math.max(lastPaymentDay, pay);
      machineDays += (processMinutes + agingMinutes) / MINUTES_PER_DAY;
      const reloadAt = (at) => (input.immediateReload === false ? (clockDay(at) + 1) * MINUTES_PER_DAY : at);
      machine.freeAt = reloadAt(cask ? readyAt : finishAt);
      if (cask) cask.machine.freeAt = reloadAt(finishAt);
      schedule.push({
        start, finish, waited: startAt > harvestAt, waitDays: start - clockDay(harvestAt),
        caskWaited: !!cask && cask.at > readyAt, caskWaitDays: cask ? clockDay(cask.at) - clockDay(readyAt) : 0
      });
    }

    function finishedBy(day) {
      return state.events
        .filter((e) => e.eventType === 'processFinish' && e.day <= day)
        .reduce((sum, e) => sum + e.quantity, 0);
    }

    return {
      events: state.events,
      processedUnits,
      rawUnits,
      leftoverRawUnits: leftoverAssigned + (units - requested),
      batchCount: batchesPossible,
      processedRevenue,
      rawRevenue,
      rawOnlyRevenue: units * rawPrice,
      extraRevenue: processedRevenue + rawRevenue - units * rawPrice,
      lastPaymentDay,
      machineDays,
      schedule,
      remainingAtDay(day) {
        return Math.max(0, processedUnits - finishedBy(day) * recipeSize / outputPerBatch);
      },
      seq: state.seq,
      machines,
      extraRevenueAfter(day) {
        const paidProcessed = state.events
          .filter((e) => e.eventType === 'payment' && e.product && e.day <= day)
          .reduce((sum, e) => sum + e.amount, 0);
        const paidRaw = state.events
          .filter((e) => e.eventType === 'payment' && !e.product && e.day <= day)
          .reduce((sum, e) => sum + e.amount, 0);
        const processedPaidUnits = state.events
          .filter((e) => e.eventType === 'payment' && e.product && e.day <= day)
          .reduce((sum, e) => sum + e.quantity, 0);
        const rawPaidUnits = state.events
          .filter((e) => e.eventType === 'payment' && !e.product && e.day <= day)
          .reduce((sum, e) => sum + e.quantity, 0);
        const forgoneRaw = (processedPaidUnits + rawPaidUnits) * rawPrice;
        return paidProcessed + paidRaw - forgoneRaw;
      }
    };
  }

  function enqueueHarvest(pool, input) {
    const machineCount = pool ? pool.machineCount : machineCountOf(input.machineCount);
    const kegCount = pool ? machineCountOf(pool.kegCount, machineCount) : machineCountOf(input.kegCount, machineCount);
    const queueInput = Object.assign({}, input, {
      machineCount,
      machines: pool ? pool.machines : undefined,
      seq: pool ? pool.seq : 0
    });
    const crop = queueInput.crop;
    const quality = queueInput.quality || 'normal';
    const physical = physicalUnits(queueInput.units, queueInput.guaranteedUnits);
    const requested = resolveCount(queueInput, physical);
    const machine = queueInput.machine || 'preservesJar';
    const recipe = recipeFor(crop, machine, queueInput);
    const rawPrice = queueInput.rawPrice != null ? queueInput.rawPrice : rawUnitPrice(crop, quality, queueInput);
    const saleMode = recipe && recipe.shippingOnly ? 'shipping' : (queueInput.saleMode || 'direct');
    const harvestDay = queueInput.harvestDay == null ? 0 : queueInput.harvestDay;
    const rawOnlyRevenue = physical * rawPrice;

    const chained = !!recipe && recipe.machine === 'cask';
    if (!recipe || requested <= 0 || !machineCount || (chained && !kegCount)) {
      const queue = simulateQueue({
        scenarioId: queueInput.scenarioId || crop,
        crop, product: null, units: physical, count: 0, recipeSize: 1, outputPerBatch: 1,
        machineCount, processDays: 0, startDay: harvestDay, rawPrice, productPrice: 0,
        saleMode, quality, immediateReload: true, machines: pool ? pool.machines : undefined,
        seq: pool ? pool.seq : 0
      });
      if (pool) pool.seq = queue.seq;
      return wrapResult({
        input: queueInput, crop, quality, physical, fractional: Number(queueInput.units) - physical,
        requested: 0, recipe: null, rawPrice, productPrice: 0, queue, rawOnlyRevenue, saleMode, harvestDay
      });
    }

    const queue = simulateQueue({
      scenarioId: queueInput.scenarioId || crop,
      crop, product: recipe.product, units: physical, count: requested,
      recipeSize: recipe.inputCount, outputPerBatch: recipe.outputCount,
      machineCount, agingDays: recipe.agingDays, nextMorning: recipe.nextMorning,
      processMinutes: recipe.processMinutes, startDay: harvestDay, rawPrice,
      productPrice: recipe.sellPrice, saleMode, quality: recipe.cask ? recipe.caskQuality : 'normal',
      machine, caskQuality: recipe.caskQuality, immediateReload: queueInput.immediateReload !== false,
      loadMinute: queueInput.loadMinute || 0,
      machines: chained ? (pool && pool.kegs ? pool.kegs : machineList(kegCount)) : (pool ? pool.machines : undefined),
      casks: chained ? (pool ? pool.machines : machineList(machineCount)) : null,
      seq: pool ? pool.seq : 0
    });
    if (pool) pool.seq = queue.seq;
    return wrapResult({
      input: queueInput, crop, quality, physical, fractional: Number(queueInput.units) - physical,
      requested, recipe, rawPrice, productPrice: recipe.sellPrice, queue, rawOnlyRevenue, saleMode, harvestDay
    });
  }

  function compareHarvest(input) {
    const crop = input.crop;
    const quality = input.quality || 'normal';
    const physical = physicalUnits(input.units, input.guaranteedUnits);
    const fractional = Number(input.units) - physical;
    const requested = resolveCount(input, physical);
    const machine = input.machine || 'preservesJar';
    const recipe = recipeFor(crop, machine, input);
    const rawPrice = input.rawPrice != null ? input.rawPrice : rawUnitPrice(crop, quality, input);
    const saleMode = recipe && recipe.shippingOnly ? 'shipping' : (input.saleMode || 'direct');
    const harvestDay = input.harvestDay == null ? 0 : input.harvestDay;
    const rawOnlyRevenue = physical * rawPrice;

    const machineCount = machineCountOf(input.machineCount);
    const kegCount = machineCountOf(input.kegCount, machineCount);
    const chained = !!recipe && recipe.machine === 'cask';
    if (!recipe || requested <= 0 || !machineCount || (chained && !kegCount)) {
      const queue = simulateQueue({
        scenarioId: input.scenarioId || crop,
        crop, product: null, units: physical, count: 0, recipeSize: 1, outputPerBatch: 1,
        machineCount: 1, processDays: 0, startDay: harvestDay, rawPrice, productPrice: 0,
        saleMode, quality, immediateReload: true
      });
      return wrapResult({
        input, crop, quality, physical, fractional, requested: 0, recipe: null, rawPrice,
        productPrice: 0, queue, rawOnlyRevenue, saleMode, harvestDay
      });
    }

    const queue = simulateQueue({
      scenarioId: input.scenarioId || crop,
      crop, product: recipe.product, units: physical, count: requested,
      recipeSize: recipe.inputCount, outputPerBatch: recipe.outputCount,
      machineCount, agingDays: recipe.agingDays, nextMorning: recipe.nextMorning,
      processMinutes: recipe.processMinutes, startDay: harvestDay, rawPrice,
      productPrice: recipe.sellPrice, saleMode, quality: recipe.cask ? recipe.caskQuality : 'normal',
      machine, caskQuality: recipe.caskQuality, immediateReload: input.immediateReload !== false,
      loadMinute: input.loadMinute || 0,
      machines: chained ? machineList(kegCount) : undefined,
      casks: chained ? machineList(machineCount) : null
    });

    return wrapResult({
      input, crop, quality, physical, fractional, requested, recipe, rawPrice,
      productPrice: recipe.sellPrice, queue, rawOnlyRevenue, saleMode, harvestDay
    });
  }

  function wrapResult(ctx) {
    const queue = ctx.queue;
    const extraRevenue = queue.processedRevenue + queue.rawRevenue - ctx.rawOnlyRevenue;
    const extraNet = extraRevenue;
    const machineDays = queue.machineDays;
    const payments = queue.events.filter((e) => e.eventType === 'payment');
    const firstPaymentDay = payments.length ? payments.reduce((d, e) => Math.min(d, e.day), Infinity) : ctx.harvestDay;
    const lastPaymentDay = payments.length ? payments.reduce((d, e) => Math.max(d, e.day), -Infinity) : ctx.harvestDay;
    const rawPay = paymentDay(ctx.harvestDay, ctx.saleMode);
    return {
      crop: ctx.crop,
      machine: ctx.recipe ? ctx.recipe.machine : null,
      product: ctx.recipe ? ctx.recipe.product : null,
      recipe: ctx.recipe,
      physicalUnits: ctx.physical,
      unprocessedFractional: ctx.fractional > 1e-9 ? ctx.fractional : 0,
      requestedUnits: ctx.requested,
      processedUnits: queue.processedUnits,
      leftoverRawUnits: Math.max(0, ctx.requested - queue.processedUnits),
      rawUnits: queue.rawUnits,
      roundingNote: roundingNote(ctx),
      incompleteNote: incompleteNote(ctx, queue),
      rawUnitPrice: ctx.rawPrice,
      productUnitPrice: ctx.productPrice,
      rawRevenue: queue.rawRevenue,
      processedRevenue: queue.processedRevenue,
      rawOnlyRevenue: ctx.rawOnlyRevenue,
      scenarioRevenue: queue.rawRevenue + queue.processedRevenue,
      extraRevenue,
      extraNet,
      processDays: ctx.recipe ? ctx.recipe.processDays : 0,
      batchCount: queue.batchCount,
      schedule: queue.schedule,
      machineDays,
      profitPerMachineDay: machineDays ? extraNet / machineDays : null,
      delayedLiquidityDays: lastPaymentDay - rawPay,
      firstPaymentDay,
      lastPaymentDay,
      rawPaymentDay: rawPay,
      saleMode: ctx.saleMode,
      events: queue.events,
      calendar: queue.events.filter((e) => ['processStart', 'processFinish', 'pickup', 'payment', 'sell'].includes(e.eventType)),
      availableAmountOn(day) {
        return queue.events
          .filter((e) => e.eventType === 'payment' && e.day <= day)
          .reduce((sum, e) => sum + e.amount, 0);
      }
    };
  }

  function roundingNote(ctx) {
    if (ctx.input.percent == null || ctx.input.count != null) {
      return 'Heltalsfältet styr antalet. Procent avrundas till närmaste fysiska enhet.';
    }
    return ctx.input.percent + ' % av ' + ctx.physical + ' = ' + ctx.requested + ' (närmaste heltal).';
  }

  function incompleteNote(ctx, queue) {
    if (!ctx.recipe) return 'Ingen giltig maskin. Hela skörden säljs rå.';
    const leftoverAssigned = Math.max(0, ctx.requested - queue.processedUnits);
    if (ctx.recipe.inputCount <= 1 && leftoverAssigned === 0) {
      return 'Receptet tar 1 enhet. Inga ofullständiga satser.';
    }
    if (leftoverAssigned > 0) {
      return 'Ofullständig sats: ' + leftoverAssigned + ' enheter räcker inte till receptet (' + ctx.recipe.inputCount + ') och säljs råa.';
    }
    return 'Satser om ' + ctx.recipe.inputCount + '. Rest under receptstorlek säljs rå.';
  }

  function reinvestmentOutlook(input) {
    const harvest = input.harvest;
    const nextPlantDay = input.nextPlantDay;
    const nextSeedCost = input.nextSeedCost || 0;
    const rawCash = (input.cashAfterHarvestSaleRaw || 0) + harvest.rawOnlyRevenue * (harvest.rawPaymentDay <= nextPlantDay ? 1 : 0);
    const processedCash = (input.cashAfterHarvestSaleProcessedStart || 0) + harvest.availableAmountOn(nextPlantDay);
    return {
      raw: {
        firstPaymentDay: harvest.rawPaymentDay,
        availableOnNextPlant: rawCash,
        canBuyNext: rawCash >= nextSeedCost
      },
      processed: {
        firstPaymentDay: harvest.firstPaymentDay,
        availableOnNextPlant: processedCash,
        canBuyNext: processedCash >= nextSeedCost
      },
      note: 'Köp finansieras bara av redan mottagna betalningar. Framtida intäkter räknas inte som kassa.'
    };
  }

  return {
    GAME_VERSION, CHECKED_ON, BASE_PRICE, recipeFor, machinesFor, compareHarvest, simulateQueue,
    countFromPercent, percentFromCount, physicalUnits, rawUnitPrice, readyOffsetDays,
    reinvestmentOutlook, createMachinePool, enqueueHarvest, machineCountOf, batchDays, createScheduler
  };
});

(function (root, factory) {
  const node = typeof module === 'object' && module.exports;
  const api = factory(node ? require('./artisan.js') : root.CropArtisan, node ? require('./ledger.js') : root.CropLedger);
  if (node) module.exports = api;
  else root.CropProcessing = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Artisan, Ledger) {
  'use strict';

  // One processing choice and one machine fleet for every crop. Each crop is planned as a
  // separate alternative that gets the whole budget, field and fleet. No DOM, no own economy.
  const MACHINES = ['preservesJar', 'keg', 'dehydrator', 'cask'];
  const METHODS = ['raw', ...MACHINES];
  const CASK_QUALITIES = ['silver', 'gold', 'iridium'];

  const whole = (value) => Artisan.machineCountOf(value, 0);
  const percentOf = (value) => Math.min(100, whole(value));
  const methodOf = (value) => (METHODS.includes(value) ? value : 'raw');

  function create(input) {
    const o = input || {};
    const machines = {};
    for (const id of MACHINES) machines[id] = whole((o.machines || {})[id]);
    return {
      method: methodOf(o.method), machines,
      percent: o.percent == null ? 100 : percentOf(o.percent),
      caskQuality: CASK_QUALITIES.includes(o.caskQuality) ? o.caskQuality : 'gold',
      rows: {...(o.rows || {})}
    };
  }

  // A new shared choice replaces every choice made for a single crop.
  const choose = (s, method) => ({...s, method: methodOf(method), rows: {}});
  const setPercent = (s, percent) => ({...s, percent: percentOf(percent), rows: {}});
  const clearRows = (s) => ({...s, rows: {}});
  const setMachines = (s, id, count) => ({...s, machines: {...s.machines, [id]: whole(count)}});
  const setCaskQuality = (s, quality) => ({...s, caskQuality: CASK_QUALITIES.includes(quality) ? quality : s.caskQuality});

  function setRow(s, name, choice) {
    const row = {method: methodOf(choice.method)};
    if (choice.count != null) row.count = whole(choice.count);
    else row.percent = choice.percent == null ? (s.percent || 100) : percentOf(choice.percent);
    return {...s, rows: {...s.rows, [name]: row}};
  }

  function clearRow(s, name) {
    const rows = {...s.rows};
    delete rows[name];
    return {...s, rows};
  }

  function choiceFor(name, s) {
    const row = s.rows[name];
    if (!row) return {method: s.method, percent: s.percent, count: null, custom: false};
    return {method: row.method, percent: row.count == null ? row.percent : null, count: row.count == null ? null : row.count, custom: true};
  }

  function fleetFor(method, s) {
    if (method === 'raw') return {};
    return method === 'cask' ? {keg: s.machines.keg, cask: s.machines.cask} : {[method]: s.machines[method]};
  }

  function recipeFor(name, method, opts, s) {
    if (method === 'raw') return null;
    return Artisan.recipeFor(name, method, {profession10: opts.profession10, farming: opts.farming, caskQuality: s.caskQuality});
  }

  function ledgerOptions(name, opts, s) {
    const choice = choiceFor(name, s);
    return {
      ...opts, artisanMachine: choice.method === 'raw' ? undefined : choice.method,
      artisanMachines: s.machines[choice.method] || 0, artisanKegs: s.machines.keg, artisanCask: s.caskQuality,
      processPercent: choice.method === 'raw' ? 0 : choice.percent || 0,
      processCount: choice.method === 'raw' ? null : choice.count
    };
  }

  function plan(crop, opts, s) {
    return Ledger.planScenario(crop, ledgerOptions(crop.name, opts, s));
  }

  function describe(crop, opts, s, result) {
    const choice = choiceFor(crop.name, s);
    const recipe = recipeFor(crop.name, choice.method, opts, s);
    const machines = fleetFor(choice.method, s);
    const missing = Object.keys(machines).filter((id) => !machines[id]);
    const q = result.processing;
    const totals = {units: result.units, requested: 0, processed: 0, incomplete: 0, raw: 0, batches: q.batches, products: 0};
    for (const h of q.harvests) {
      totals.requested += h.requested;
      totals.processed += h.processed;
      totals.incomplete += h.incomplete;
    }
    totals.raw = totals.units - totals.processed;
    if (recipe) totals.products = q.batches * recipe.outputCount;

    let status = 'processed';
    if (choice.method === 'raw') status = 'raw';
    else if (!recipe) status = 'noRecipe';
    else if (missing.length) status = 'noCapacity';
    else if (!totals.processed) status = totals.incomplete ? 'tooFew' : 'noShare';
    const active = status === 'processed';

    return {
      name: crop.name, plan: result, status, requested: choice.method, method: active ? choice.method : 'raw',
      custom: choice.custom, mode: choice.count == null ? 'percent' : 'count', percent: choice.percent, count: choice.count,
      product: active ? recipe.product : null, caskQuality: active && recipe.caskQuality ? recipe.caskQuality : null,
      price: recipe ? recipe.sellPrice : null, input: recipe ? recipe.inputCount : null,
      days: recipe ? Artisan.batchDays(recipe) : null, machines, missing: recipe ? missing : [],
      totals, harvests: q.harvests,
      queue: {
        queuedBatches: q.queuedBatches, longestWait: q.longestWait, waitingAtEnd: q.waitingAtEnd,
        lastStartDay: q.lastStartDay, queuedCaskBatches: q.queuedCaskBatches, longestCaskWait: q.longestCaskWait
      }
    };
  }

  function planCrop(crop, opts, s) {
    return describe(crop, opts, s, plan(crop, opts, s));
  }

  // options is one scenario for all crops, or a function that builds it per crop.
  function compare(crops, options, s) {
    const rows = crops.map((crop) => planCrop(crop, typeof options === 'function' ? options(crop) : options, s));
    return rows.sort((a, b) => (a.plan.cash == null) - (b.plan.cash == null)
      || (b.plan.cash || 0) - (a.plan.cash || 0) || a.name.localeCompare(b.name));
  }

  // What the detail controls show for the first harvest.
  function share(row) {
    const first = row.plan.events.find((e) => e.eventType === 'harvest');
    const units = first ? first.quantity : 0;
    const count = row.mode === 'count' ? Math.min(units, row.count) : Artisan.countFromPercent(units, row.percent);
    const percent = row.mode === 'count' ? Artisan.percentFromCount(units, count) : row.percent;
    return {units, count, percent};
  }

  // The same crop with another method, keeping its share. An empty share is previewed at 100 %.
  function preview(s, name, method) {
    const choice = choiceFor(name, s);
    if (choice.count) return setRow(s, name, {method, count: choice.count});
    return setRow(s, name, {method, percent: choice.percent || 100});
  }

  function alternatives(crop, opts, s) {
    return Artisan.machinesFor(crop.name).map((id) => {
      const recipe = recipeFor(crop.name, id, opts, s);
      const machines = fleetFor(id, s);
      return {
        id, product: recipe.product, price: recipe.sellPrice, input: recipe.inputCount,
        days: Artisan.batchDays(recipe), machines, missing: Object.keys(machines).filter((m) => !machines[m])
      };
    });
  }

  // The machine whose extra capacity raises cash at the end day the most.
  function moreMachines(crop, opts, s, row, extra) {
    let best = null;
    if (row.status !== 'processed') return best;
    for (const id of Object.keys(row.machines)) {
      const gain = plan(crop, opts, setMachines(s, id, s.machines[id] + extra)).cash - row.plan.cash;
      if (gain > 0 && (!best || gain > best.gain)) best = {machine: id, extra, gain};
    }
    return best;
  }

  return {
    MACHINES, METHODS, CASK_QUALITIES, create, choose, setPercent, setMachines, setCaskQuality,
    setRow, clearRow, clearRows, choiceFor, ledgerOptions, plan, planCrop, compare, share, preview,
    alternatives, moreMachines
  };
});

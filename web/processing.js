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
  const METHODS = ['raw', ...MACHINES, 'best'];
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
      goal: GOALS.includes(o.goal) ? o.goal : 'cash',
      rows: {...(o.rows || {})}
    };
  }

  // A new shared choice replaces every choice made for a single crop.
  const choose = (s, method) => ({...s, method: methodOf(method), rows: {}});
  const setPercent = (s, percent) => ({...s, percent: percentOf(percent), rows: {}});
  const setGoal = (s, goal) => ({...s, goal: GOALS.includes(goal) ? goal : 'cash', rows: {}});
  const clearRows = (s) => ({...s, rows: {}});
  const setMachines = (s, id, count) => ({...s, machines: {...s.machines, [id]: whole(count)}});
  const setCaskQuality = (s, quality) => ({...s, caskQuality: CASK_QUALITIES.includes(quality) ? quality : s.caskQuality});

  function setRow(s, name, choice) {
    const row = {method: choice.method === 'best' ? 'raw' : methodOf(choice.method)};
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

  const searching = (name, s) => s.method === 'best' && !s.rows[name];

  function plan(crop, opts, s) {
    if (searching(crop.name, s)) return bestCrop(crop, opts, s).plan;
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
    if (searching(crop.name, s)) return bestCrop(crop, opts, s);
    return describe(crop, opts, s, plan(crop, opts, s));
  }

  // options is one scenario for all crops, or a function that builds it per crop.
  function compare(crops, options, s) {
    const rows = crops.map((crop) => planCrop(crop, typeof options === 'function' ? options(crop) : options, s));
    const goal = s.method === 'best' ? s.goal : 'cash';
    return rows.sort((a, b) => {
      const x = score(a.plan, goal), y = score(b.plan, goal);
      return (x == null) - (y == null) || (y || 0) - (x || 0) || a.name.localeCompare(b.name);
    });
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
  function preview(s, name, method, row) {
    if (searching(name, s)) {
      const t = row && row.best && row.best.tested.find((x) => x.method === method);
      return setRow(s, name, t && t.count ? {method, count: t.count} : {method, percent: 100});
    }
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
    const goal = row.best ? row.best.used : s.method === 'best' ? s.goal : 'cash';
    if (row.fixed) s = row.fixed;
    if (row.status !== 'processed') return best;
    for (const id of Object.keys(row.machines)) {
      const gain = score(plan(crop, {...opts, compact: true}, setMachines(s, id, s.machines[id] + extra)), goal) - score(row.plan, goal);
      if (gain > 0 && (!best || gain > best.gain)) best = {machine: id, extra, gain};
    }
    return best;
  }

  // ---------- Best per crop ----------

  const GOALS = ['cash', 'profit', 'roi'];
  const EXHAUSTIVE_MAX = 20;
  const EXHAUSTIVE_WORK = 6000;
  const LARGE_WORK = 4000;

  function score(p, goal) {
    if (!p) return null;
    const v = goal === 'profit' ? p.projectedProfit : goal === 'roi' ? p.roi : p.cash;
    return v == null || !Number.isFinite(v) ? null : v;
  }

  // Batches one machine finishes in time when it starts on `from` and must pay by `to`.
  function rounds(route, from, to) {
    const limit = to - route.delay - route.aging;
    let n = 0, at = from * 1600;
    for (;;) {
      const done = route.nextMorning ? (Math.floor(at / 1600) + 1) * 1600 : at + route.minutes;
      let day = Math.floor(done / 1600);
      at = done;
      if (done - day * 1600 >= 1200) { day += 1; at = day * 1600; }
      if (day > limit) return n;
      n += 1;
    }
  }

  function routesFor(name, opts, s) {
    return alternatives({name}, opts, s).filter((a) => !a.missing.length).map((a) => {
      const recipe = recipeFor(name, a.id, opts, s);
      const first = a.id === 'cask' ? s.machines.keg : s.machines[a.id];
      const firstDays = (recipe.processMinutes / 1600);
      const rate = a.id === 'cask' ? Math.min(first / firstDays, s.machines.cask / recipe.agingDays) : first / firstDays;
      const sale = opts.artisanSale === 'shipping' || opts.artisanSale === 'direct' ? opts.artisanSale : opts.sellMethod;
      return {...a, cap: a.id === 'cask' ? Math.min(first, s.machines.cask) : first, rate, first,
        minutes: recipe.processMinutes, nextMorning: !!recipe.nextMorning, aging: recipe.agingDays || 0,
        delay: recipe.shippingOnly || sale === 'shipping' ? 1 : 0,
        each: recipe.sellPrice * recipe.outputCount / recipe.inputCount};
    });
  }

  function ladder(full) {
    const steps = new Set();
    for (let b = 1; b < full; b = Math.max(b + 1, Math.round(b * 1.6))) steps.add(b);
    return [...steps];
  }

  // Reinvested income can make a later harvest larger than any in the raw plan. The bound assumes
  // every unit sells at the best price and all money goes back into seeds.
  function roomFor(harvests, field) {
    let top = 0;
    for (const h of harvests) if (h.units > top) top = h.units;
    if (!field || field.ceiling <= top || harvests.length < 2) return top;
    if (!field.seed) return field.ceiling;
    let money = field.capital, units = harvests[0].units, most = top;
    for (let i = 1; i < harvests.length && most < field.ceiling; i++) {
      money += units * field.each - (i > 1 ? units / field.yield * field.seed : 0);
      units = Math.min(field.ceiling, Math.floor(money / field.seed) * field.yield);
      if (units > most) most = units;
    }
    return Math.min(most, field.ceiling);
  }

  // Fixed counts per harvest to try, in whole batches. Depends only on the raw harvests and the end day.
  function candidates(route, harvests, end, room) {
    const size = route.input;
    let top = 0, total = 0;
    for (const h of harvests) { if (h.units > top) top = h.units; total += h.units; }
    const most = Math.floor(room / size);
    if (!most) return {counts: [], exhaustive: true};
    if ((most <= EXHAUSTIVE_MAX && total / size * most <= EXHAUSTIVE_WORK) || (most <= 40 && total / size * most <= 1500)) {
      return {counts: Array.from({length: most}, (_, i) => (i + 1) * size), exhaustive: true};
    }
    const full = Math.max(1, Math.floor(top / size));
    const large = total > LARGE_WORK;
    const set = new Set([full, most]);
    const add = (b) => { b = Math.floor(b); if (b >= 1 && b <= most) set.add(b); };
    // Capacity-based counts snap down to a fixed ladder, so nearby end days share candidates.
    const snap = (b) => { let pick = 0; for (const step of ladder(full)) if (step <= b) pick = step; add(pick); };
    const gap = harvests.length > 1 ? harvests[1].day - harvests[0].day : end - harvests[0].day;
    add(route.cap);
    snap(route.rate * Math.max(gap, 1));
    const start = harvests[0].day, put = large ? snap : add;
    const fit = route.first * rounds(route, start, end);
    put(Math.min(fit, route.first * rounds(route, start, start + gap)));
    put(fit / harvests.length);
    if (harvests.length > 1 && !large) add(route.first * rounds(route, harvests[harvests.length - 1].day, end));
    const parts = large ? 4 : 6;
    for (let i = 1; i < parts; i++) add(Math.round(full * i / parts));
    if (most > full) for (const f of large ? [0.5] : [0.2, 0.4, 0.7]) add(full + (most - full) * f);
    // When capital limits the early harvests, the counts that matter lie around their sizes.
    if (!large) {
      const early = Math.floor(harvests[0].units / size);
      if (early < full / 2) {
        for (let i = 1; i <= 4; i++) add(Math.round(early * i / 4));
        for (const h of harvests) add(h.units / size);
        for (let b = Math.max(early, 2) * 1.5; b < full / 3; b *= 1.5) add(b);
      }
    }
    if (!large) add(route.cap * 2);
    return {counts: [...set].sort((a, b) => a - b).map((b) => b * size), exhaustive: false};
  }

  function fieldFor(crop, opts, raw, routes) {
    if (crop.regrow || opts.period === 'first' || opts.reinvest === false || opts.capital == null) return null;
    const desired = opts.desired != null ? opts.desired : (opts.plants == null ? 1 : opts.plants);
    const ceiling = (opts.maxTiles != null ? Math.min(desired, opts.maxTiles) : desired) * crop.yieldCount;
    const sale = raw.events.find((e) => e.eventType === 'payment');
    const each = Math.max(sale ? sale.amount / sale.quantity : 0, ...routes.map((r) => r.each));
    const known = raw.seed > 0 && !raw.ownedSeeds && !raw.fertilizerCost && !(opts.fertilizer && opts.fertilizer !== 'none');
    return {ceiling, seed: known ? raw.seed : 0, capital: known ? opts.capital - raw.initialCost : 0, each, yield: crop.yieldCount};
  }

  // Higher score wins. On a tie the earlier last payment wins, then the earlier candidate.
  function better(a, b, goal) {
    const x = score(a, goal), y = score(b, goal);
    if (x == null) return false;
    if (y == null) return true;
    if (Math.abs(x - y) > 1e-9) return x > y;
    return a.completionDay < b.completionDay;
  }

  // Without any cost ROI is undefined for every alternative, so final profit decides within the crop.
  const goalFor = (raw, goal) => (goal === 'roi' && raw.cost === 0 ? 'profit' : goal);

  const rawOptions = (opts) => ({...opts, processPercent: 0, processCount: null});
  const tryOptions = (name, opts, s, method, count) => ledgerOptions(name, opts, {...s, rows: {[name]: {method, count}}});

  // One search shared by a single end day and the series over all end days.
  // evaluate(method, count) returns the scored plan, or null when nothing was processed.
  function explore(raw, harvests, end, field, routes, goal, evaluate) {
    let best = {method: 'raw', count: 0, plan: raw};
    let exhaustive = true;
    const tested = [];
    const room = roomFor(harvests, field);
    const attempt = (t, count) => {
      if (t.seen.has(count)) return false;
      const p = evaluate(t.method, count);
      t.seen.set(count, p);
      t.counts.push(count);
      if (!p) return true;
      if (!t.plan || better(p, t.plan, goal)) { t.plan = p; t.count = count; }
      if (better(p, best.plan, goal)) best = {method: t.method, count, plan: p};
      return true;
    };
    for (const route of routes) {
      const c = candidates(route, harvests, end, room);
      if (!c.counts.length) continue;
      if (!c.exhaustive) exhaustive = false;
      const t = {method: route.id, product: route.product, counts: [], exhaustive: c.exhaustive, size: route.input, count: 0, plan: null, seen: new Map()};
      tested.push(t);
      for (const count of c.counts) attempt(t, count);
    }
    // Narrow in around a count, halfway to its tested neighbours.
    const refine = (t, from, limit) => {
      let at = from;
      for (let round = 0; round < limit; round++) {
        const sorted = [0, ...t.counts].sort((x, y) => x - y), i = sorted.indexOf(at);
        const mid = (x, y) => Math.round((x + y) / 2 / t.size) * t.size;
        const near = [mid(sorted[i - 1], sorted[i])];
        if (i + 1 < sorted.length) near.push(mid(sorted[i], sorted[i + 1]));
        let moved = false;
        for (const n of near) {
          if (n <= 0 || !attempt(t, n)) continue;
          moved = true;
          const p = t.seen.get(n);
          if (p && better(p, t.seen.get(at), goal)) at = n;
        }
        if (!moved) break;
      }
    };
    let total = 0;
    for (const h of harvests) total += h.units;
    const large = total > LARGE_WORK;
    const floor = score(raw, goal), lead = score(best.plan, goal) - floor, leader = best.method;
    for (const t of tested) {
      if (t.exhaustive || !t.plan) continue;
      // Routes far behind the leader are left as they are, and very large plans refine only the leader.
      if (large ? t.method !== leader : score(t.plan, goal) - floor < lead / 2) continue;
      const sorted = t.counts.filter((n) => t.seen.get(n));
      const peaks = sorted.filter((n, i) => (i === 0 || better(t.seen.get(n), t.seen.get(sorted[i - 1]), goal))
        && (i === sorted.length - 1 || !better(t.seen.get(sorted[i + 1]), t.seen.get(n), goal)));
      peaks.sort((x, y) => (better(t.seen.get(x), t.seen.get(y), goal) ? -1 : 1));
      for (const n of peaks.slice(0, large ? 1 : 2)) refine(t, n, large ? 3 : 5);
    }
    // A processed plan can have harvests of other sizes than the raw one. Try those sizes too.
    if (!large && best.method !== 'raw') {
      const t = tested.find((x) => x.method === best.method);
      if (!t.exhaustive) {
        const sizes = new Set(best.plan.sizes ? best.plan.sizes() : best.plan.processing.harvests.map((h) => h.units));
        for (const n of sizes) { const c = Math.floor(n / t.size) * t.size; if (c > 0) attempt(t, c); }
      }
    }
    for (const t of tested) { t.counts.sort((x, y) => x - y); t.value = score(t.plan, goal); delete t.plan; delete t.seen; }
    return {...best, exhaustive, tested};
  }

  function search(crop, opts, s) {
    const raw = Ledger.planScenario(crop, {...rawOptions(opts), compact: true});
    const routes = routesFor(crop.name, opts, s);
    const result = {raw, winner: raw, method: 'raw', count: 0, used: s.goal, exhaustive: true, tested: [], reason: null};
    if (!raw.harvests) return {...result, reason: 'noHarvest'};
    if (raw.cash == null) return {...result, reason: 'unknownCost'};
    result.used = goalFor(raw, s.goal);
    if (!routes.length) return {...result, reason: Artisan.machinesFor(crop.name).length ? 'noCapacity' : 'noRecipe'};
    const harvests = raw.events.filter((e) => e.eventType === 'harvest').map((e) => ({day: e.day, units: e.quantity}));
    const found = explore(raw, harvests, raw.periodEnd, fieldFor(crop, opts, raw, routes), routes, result.used, (method, count) => {
      const p = Ledger.planScenario(crop, {...tryOptions(crop.name, opts, s, method, count), compact: true});
      return p.assignedProcessed ? p : null;
    });
    return {...result, winner: found.plan, method: found.method, count: found.count, exhaustive: found.exhaustive,
      tested: found.tested, reason: found.tested.length ? null : 'tooFew'};
  }

  function bestCrop(crop, opts, s) {
    const found = search(crop, opts, s);
    const fixed = found.method === 'raw' ? {...s, rows: {[crop.name]: {method: 'raw', percent: 0}}} : {...s, rows: {[crop.name]: {method: found.method, count: found.count}}};
    const winner = found.winner;
    const plan = opts.compact ? winner : Ledger.planScenario(crop, ledgerOptions(crop.name, opts, fixed));
    const rawPlan = found.method === 'raw' ? plan : opts.compact ? found.raw : Ledger.planScenario(crop, rawOptions(opts));
    const row = describe(crop, opts, fixed, plan);
    const value = score(plan, s.goal), rawValue = score(rawPlan, s.goal);
    const usedValue = score(plan, found.used), usedRaw = score(rawPlan, found.used);
    return {
      ...row, custom: false, fixed,
      best: {
        goal: s.goal, used: found.used, value, rawValue, gain: value == null || rawValue == null ? null : value - rawValue,
        usedGain: usedValue == null || usedRaw == null ? null : usedValue - usedRaw,
        exhaustive: found.exhaustive, tested: found.tested, reason: found.reason, raw: rawPlan,
        alternatives: 1 + found.tested.reduce((n, t) => n + t.counts.length, 0)
      }
    };
  }

  // The winning score for every end day, consistent with bestCrop at each of them.
  // A row with its own choice keeps that choice and is scored by the same goal.
  function bestSeries(crop, opts, s, from, to) {
    const start = opts.day == null ? 1 : opts.day;
    const at = (end) => ({...opts, horizonDays: end - start + 1, compact: true});
    const own = Ledger.ownPlanDays(crop, opts, to);
    const auto = searching(crop.name, s);
    const one = (day) => {
      const p = auto ? search(crop, at(day), s).winner : plan(crop, at(day), s);
      return {day, value: p.harvests ? score(p, s.goal) : null};
    };
    const out = [];
    if (own(to)) {
      for (let day = from; day <= to; day++) out.push(one(day));
      return out;
    }
    const long = Ledger.planScenario(crop, {...(auto ? rawOptions(at(to)) : ledgerOptions(crop.name, at(to), s)), trace: true});
    const base = long.harvests && long.cash != null ? Ledger.scoresByEndDay(long, from, to) : [];
    const routes = auto && base.length ? routesFor(crop.name, opts, s) : [];
    const field = routes.length ? fieldFor(crop, opts, long, routes) : null;
    const cache = new Map();
    const seriesFor = (method, count) => {
      const key = method + count;
      if (!cache.has(key)) {
        const p = Ledger.planScenario(crop, {...tryOptions(crop.name, at(to), s, method, count), trace: true});
        const first = p.processing.harvests.find((h) => h.processed);
        cache.set(key, {scores: Ledger.scoresByEndDay(p, from, to), first: first ? first.day : Infinity});
      }
      return cache.get(key);
    };
    for (let day = from; day <= to; day++) {
      if (own(day)) { out.push(one(day)); continue; }
      const i = day - from, raw = base[i];
      if (!raw) { out.push({day, value: null}); continue; }
      if (!routes.length) { out.push({day, value: score(raw, s.goal)}); continue; }
      const found = explore(raw, long.trace.harvests.slice(0, raw.harvestCount), day, field, routes, goalFor(raw, s.goal), (method, count) => {
        const c = seriesFor(method, count);
        return c.first <= day ? c.scores[i] : null;
      });
      out.push({day, value: score(found.plan, s.goal)});
    }
    return out;
  }

  // ---------- What limited the plan, and the work it takes ----------

  function limits(plan, opts) {
    const out = [];
    if (!plan.harvests) return out;
    const l = plan.limits, q = plan.processing;
    if (l.capital) out.push({kind: 'capital', day: l.shortDay, plants: plan.plants});
    if (l.seeds) out.push({kind: 'seeds', plants: plan.plants});
    else if (!l.capital && opts.maxTiles != null && plan.plants >= opts.maxTiles) out.push({kind: 'tiles', plants: plan.plants});
    else if (!l.capital) out.push({kind: 'desired', plants: plan.plants});
    if (l.stopReason === 'time') out.push({kind: 'time', day: l.stoppedOn, seasonEnd: !!l.seasonEnd});
    if (l.stopReason === 'once') out.push({kind: 'once', day: l.stoppedOn});
    if (l.stopReason === 'seeds' && !out.some((x) => x.kind === 'seeds')) out.push({kind: 'seeds', day: l.stoppedOn});
    if (q.queuedBatches || q.queuedCaskBatches) {
      out.push({kind: 'queue', batches: q.queuedBatches, caskBatches: q.queuedCaskBatches, total: q.batches,
        wait: Math.max(q.longestWait, q.longestCaskWait), waitingAtEnd: q.waitingAtEnd});
    }
    return out;
  }

  // Occasions are days with that kind of work. Machine completion is automatic and not counted.
  function workload(plan) {
    const make = () => ({days: new Set(), units: 0});
    const all = {plant: make(), harvest: make(), load: make(), age: make(), fetch: make()};
    const kind = {plant: 'plant', replant: 'plant', harvest: 'harvest', processStart: 'load', caskStart: 'age', pickup: 'fetch'};
    const within = new Set(), total = new Set();
    for (const e of plan.events) {
      const k = kind[e.eventType];
      if (!k) continue;
      total.add(e.day);
      if (e.day > plan.periodEnd) continue;
      within.add(e.day);
      all[k].days.add(e.day);
      all[k].units += k === 'plant' || k === 'harvest' ? e.quantity : e.count || 1;
    }
    const out = {workDays: within.size, workDaysTotal: total.size};
    for (const k of Object.keys(all)) out[k] = {occasions: all[k].days.size, units: all[k].units};
    return out;
  }

  return {
    GOALS, setGoal, score, bestSeries, limits, workload, searching,
    MACHINES, METHODS, CASK_QUALITIES, create, choose, setPercent, setMachines, setCaskQuality,
    setRow, clearRow, clearRows, choiceFor, ledgerOptions, plan, planCrop, compare, share, preview,
    alternatives, moreMachines
  };
});

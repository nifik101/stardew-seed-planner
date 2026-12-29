// Presentation model for Fåran. Every gold amount comes from Ledger.planScenario
// or Ledger.balanceOnDay in web/. Nothing here computes money on its own, except
// "guld per arbetsdag", which divides the ledger's cash flow by its work days.

export const SEASONS = {
  S: {name: 'Vår', lower: 'vår'},
  U: {name: 'Sommar', lower: 'sommar'},
  F: {name: 'Höst', lower: 'höst'},
  W: {name: 'Vinter', lower: 'vinter'}
};
export const ORDER = 'SUFW';
export const PLACES = {farm: 'Gården', greenhouse: 'Växthuset', island: 'Ginger Island'};
export const SHOPS = {
  pierre: 'Pierre', joja: 'JojaMart', egg: 'Egg Festival', oasis: 'Oasis', night: 'Night Market'
};
export const MACHINES = {preservesJar: 'Preserves Jar', keg: 'Keg', dehydrator: 'Dehydrator', cask: 'Cask'};
const CRAFT_ONLY = new Set(['deluxe', 'hyper']);

export const DEFAULTS = {
  season: 'S', place: 'farm', day: 1, goal: 28, span: 28,
  capital: 500, tiles: 40, parsnipSeeds: 15, strawberrySeeds: 0,
  shops: ['pierre', 'joja', 'egg'], year: 1,
  sell: 'direct', reinvest: true, period: 'season',
  qualityMode: 'normal', quality: 0, farming: 0, buff: 0, foraging: 0,
  prof5: 'none', prof10: 'none', botanist: false,
  fertilizer: 'none', fertilizerOwned: false,
  machine: 'preservesJar', machines: 5, artisanSale: 'direct', cask: 'gold', share: {}
};

export const PRESETS = {
  ny: {label: 'Ny gård, vår dag 1', set: {}},
  agg: {label: 'Egg Festival, vår dag 13', set: {day: 13, capital: 2500, tiles: 60, parsnipSeeds: 0}},
  sommar: {label: 'Växande gård, sommar', set: {season: 'U', capital: 6000, tiles: 100, parsnipSeeds: 0, farming: 5, prof5: 'tiller', qualityMode: 'auto'}},
  sen: {label: 'Sen höst, dag 17', set: {season: 'F', day: 17, capital: 3000, tiles: 80, parsnipSeeds: 0}},
  artisan: {label: 'Artisan med kegs, höst år 2', set: {season: 'F', year: 2, capital: 12000, tiles: 60, parsnipSeeds: 0, farming: 10, prof5: 'tiller', prof10: 'artisan', shops: ['pierre', 'joja', 'egg', 'oasis'], machine: 'keg', machines: 20, share: {Pumpkin: 60, Cranberry: 40}}},
  vaxthus: {label: 'Växthus, vinter till vår', set: {season: 'W', place: 'greenhouse', year: 2, capital: 8000, tiles: 116, span: 56, goal: 56, parsnipSeeds: 0, shops: ['pierre', 'joja', 'oasis']}}
};

export const GOALS = {
  gold: {label: 'Mest guld', key: (r) => r.plan.cash, dir: -1},
  roi: {label: 'Mest per satsad krona', key: (r) => r.plan.roi, dir: -1},
  payback: {label: 'Snabbast tillbaka', key: (r) => r.payback, dir: 1},
  work: {label: 'Mest per arbetsdag', key: (r) => r.perWorkDay, dir: -1}
};

export function createModel({Economy, Ledger, Artisan}) {
  function fertilizerState(s) {
    const owned = s.fertilizerOwned || CRAFT_ONLY.has(s.fertilizer);
    const offer = Economy.fertilizerOffer({
      fertilizer: s.fertilizer, fertilizerOwned: owned, year: s.year, group: s.season, day: s.day
    });
    return {owned, offer, used: offer.available ? s.fertilizer : 'none'};
  }

  function optsFor(crop, s, override) {
    const fert = fertilizerState(s);
    const plainSeason = s.goal === 28 || s.period === 'first';
    const opts = {
      group: s.season, day: s.day, period: s.period, location: s.place,
      horizonDays: plainSeason ? null : s.goal - s.day + 1,
      capital: s.capital, desired: s.tiles, plants: s.tiles, maxTiles: s.tiles,
      shops: s.shops, source: 'all', year: s.year,
      sellMethod: s.sell, reinvest: s.reinvest,
      qualityMode: s.qualityMode, quality: s.qualityMode === 'manual' ? s.quality : 0,
      farming: s.farming, farmingBuff: s.buff, foraging: s.foraging,
      profession5: s.farming >= 5 ? s.prof5 : 'none',
      profession10: s.farming >= 10 ? s.prof10 : 'none',
      professionForage10: s.botanist ? 'botanist' : 'none',
      fertilizer: fert.used, fertilizerOwned: fert.owned,
      processPercent: s.share[crop.name] || 0, artisanMachine: s.machine,
      artisanMachines: s.machines, artisanSale: s.artisanSale, artisanCask: s.cask
    };
    if (crop.name === 'Parsnip' && s.parsnipSeeds > 0) {
      opts.source = 'reward';
      opts.seedInventory = s.parsnipSeeds;
    }
    if (crop.name === 'Strawberry' && s.strawberrySeeds > 0) opts.seedInventory = s.strawberrySeeds;
    return Object.assign(opts, override);
  }

  // An empty shops array makes the engine fall back to every shop, so "no shops"
  // has to be expressed as a source that never sells for gold.
  function plan(crop, s, override) {
    const opts = optsFor(crop, s, override);
    if (!opts.shops.length && opts.source === 'all') opts.source = 'craft';
    return Ledger.planScenario(crop, opts);
  }

  function lastSowDay(crop, s, opts, growthDays) {
    for (let d = s.goal; d >= 1; d--) {
      const offsets = Economy.harvestOffsets(crop, s.season, d, s.period === 'first' ? 'season' : s.period, {
        ...opts, day: d, startDay: s.day, growthDays
      });
      if (offsets.length) return d;
    }
    return null;
  }

  function cyclesOf(p) {
    const cycles = [];
    for (const e of p.events) {
      if (e.eventType === 'plant' || e.eventType === 'replant') {
        cycles.push({day: e.day, plants: e.quantity, batch: e.batch, harvests: []});
      }
      if (e.eventType === 'harvest') {
        const cycle = cycles.find((c) => c.batch === e.batch);
        if (cycle) cycle.harvests.push({day: e.day, units: e.quantity, income: 0});
      }
      if (e.eventType === 'payment') {
        // Raw payments land on the harvest day or the morning after.
        for (const c of cycles) {
          const h = c.harvests.find((x) => e.product === p.name && (x.day === e.day || (e.source === 'shipping-bin' && x.day === e.day - 1)));
          if (h && c.batch === e.batch) h.income += e.amount;
        }
      }
    }
    return cycles;
  }

  function blockedReason(crop, s) {
    if (crop.name === 'Mixed Seeds') return 'Slumpmässig gröda';
    if (crop.name === 'Cactus Fruit' && s.place === 'farm') return 'Kräver växthus eller ön';
    const needsYear2 = /från år 2/.test(Economy.selectSeedOffer(crop, {shops: s.shops, day: s.day}).offerNote || '');
    const listed = s.shops.some((shop) => crop.offers[shop] != null);
    if (s.year < 2 && needsYear2 && listed) return 'Fröna säljs från år 2';
    return null;
  }

  function evaluate(crop, s) {
    const p = plan(crop, s);
    const opts = optsFor(crop, s);
    const lastSow = crop.growth ? lastSowDay(crop, s, opts, p.growthDays) : null;
    const row = {crop, name: crop.name, plan: p, lastSow, status: 'ok', reason: '', cycles: cyclesOf(p)};
    const blocked = blockedReason(crop, s);
    if (blocked) {
      row.status = 'no';
      row.reason = blocked;
    } else if (!p.harvests) {
      row.status = 'no';
      if (/kapital|Otillräckligt/i.test(p.skipReason)) row.reason = 'Ett frö kostar ' + p.seed + ' g';
      else if (/jordgubb/i.test(p.skipReason)) row.reason = 'Egg Festival var dag 13';
      else if (lastSow != null && lastSow < s.day) row.reason = 'Sista sådd var dag ' + lastSow;
      else row.reason = 'Hinner inte mogna till dag ' + s.goal;
    } else if (p.cost == null) {
      row.status = 'unknown';
      row.reason = 'Okänt fröpris';
    }
    row.payback = p.paybackDay != null && p.paybackDay <= p.periodEnd ? p.paybackDay : null;
    row.perWorkDay = p.cash != null && p.workDays ? p.cash / p.workDays : null;
    row.full = row.cycles.find((c) => c.plants >= s.tiles) || null;
    return row;
  }

  function candidates(s) {
    const indoor = s.place !== 'farm';
    return Economy.crops.filter((c) => indoor || c.seasons.includes(s.season));
  }

  function rank(rows, goal) {
    const {key, dir} = GOALS[goal];
    return rows.slice().sort((a, b) => {
      const x = key(a), y = key(b);
      if (x == null) return y == null ? a.name.localeCompare(b.name) : 1;
      if (y == null) return -1;
      return (x - y) * dir || (b.plan.cash - a.plan.cash) || a.name.localeCompare(b.name);
    });
  }

  function evaluateAll(s, goal) {
    const rows = candidates(s).map((c) => evaluate(c, s));
    return {
      ok: rank(rows.filter((r) => r.status === 'ok'), goal),
      unknown: rows.filter((r) => r.status === 'unknown').sort((a, b) => (b.plan.revenue || 0) - (a.plan.revenue || 0)),
      no: rows.filter((r) => r.status === 'no').sort((a, b) => a.name.localeCompare(b.name))
    };
  }

  function balance(p, day) {
    return Ledger.balanceOnDay(p.events, p.startingCapital == null ? 0 : p.startingCapital, day);
  }

  function balances(p, from, to) {
    const out = [];
    for (let d = from; d <= to; d++) out.push({day: d, value: balance(p, d)});
    return out;
  }

  // Same scenario at eleven processing shares, straight through the ledger.
  function processingCurve(crop, s) {
    const points = [];
    for (let share = 0; share <= 100; share += 10) {
      const p = plan(crop, s, {processPercent: share});
      points.push({share, inPeriod: p.cash, allSold: p.projectedProfit, unfinished: p.unfinishedProcessed});
    }
    return points;
  }

  function machineJobs(p) {
    const finishes = new Map();
    for (const e of p.events) if (e.eventType === 'processFinish') finishes.set(e.dependencies[0], e);
    const lanes = [];
    const jobs = [];
    for (const e of p.events.filter((x) => x.eventType === 'processStart').sort((a, b) => a.day - b.day)) {
      const end = finishes.get(e.id);
      if (!end) continue;
      let lane = lanes.findIndex((free) => free <= e.day);
      if (lane < 0) lane = lanes.push(0) - 1;
      lanes[lane] = end.day;
      jobs.push({lane, from: e.day, to: end.day, product: e.product});
    }
    return {jobs, lanes: lanes.length};
  }

  const SELLER = {pierre: 'Pierre', joja: 'JojaMart', egg: 'Egg Festival', oasis: 'Oasis', night: 'Night Market'};
  const n = (v) => Math.round(v).toLocaleString('sv-SE');

  // Turns ledger events into the to-do list a player follows.
  function diary(p) {
    const days = new Map();
    const crop = p.name;
    for (const e of p.events) {
      if (e.eventType === 'start') continue;
      if (!days.has(e.day)) days.set(e.day, {day: e.day, tasks: [], into: 0, out: 0, start: 0, pickup: {}, sold: {}});
      const d = days.get(e.day);
      if (e.eventType === 'purchase') {
        d.tasks.push('Köp ' + n(e.quantity) + ' frön' + (SELLER[e.source] ? ' hos ' + SELLER[e.source] : ''));
        d.out += e.amount || 0;
      } else if (e.eventType === 'inventory') d.tasks.push('Ta fram ' + n(e.quantity) + ' egna frön');
      else if (e.eventType === 'fertilize') { d.tasks.push('Gödsla ' + n(e.quantity) + ' rutor'); d.out += e.amount || 0; }
      else if (e.eventType === 'plant' || e.eventType === 'replant') d.tasks.push('Så ' + n(e.quantity));
      else if (e.eventType === 'harvest') { d.tasks.push('Skörda ' + n(e.quantity)); d.cut = e.quantity; }
      else if (e.eventType === 'processStart') { d.start += 1; d.startProduct = e.product; }
      else if (e.eventType === 'pickup') d.pickup[e.product] = (d.pickup[e.product] || 0) + e.quantity;
      else if (e.eventType === 'sell' || e.eventType === 'ship') {
        const bin = e.eventType === 'ship' || e.destination === 'shippingBin';
        const k = (bin ? 'Lägg i leveranslådan: ' : 'Sälj ') + '|' + (e.product || crop);
        d.sold[k] = (d.sold[k] || 0) + e.quantity;
      } else if (e.eventType === 'payment') d.into += e.amount || 0;
    }
    return [...days.values()].sort((a, b) => a.day - b.day).map((d) => {
      const tasks = [];
      for (const [product, qty] of Object.entries(d.pickup)) tasks.push('Töm maskiner: ' + n(qty) + ' ' + product);
      const isHarvest = (t) => t.startsWith('Skörda');
      const rawKey = Object.keys(d.sold).find((k) => k.endsWith('|' + crop));
      const allRaw = d.cut && rawKey && d.sold[rawKey] === d.cut;
      if (allRaw) {
        tasks.push(rawKey.startsWith('Sälj') ? 'Skörda och sälj ' + n(d.cut) : 'Skörda ' + n(d.cut) + ' och lägg i leveranslådan');
        delete d.sold[rawKey];
      } else tasks.push(...d.tasks.filter(isHarvest));
      for (const [k, qty] of Object.entries(d.sold)) { const [verb, product] = k.split('|'); tasks.push(verb + n(qty) + ' ' + (product === crop ? 'råa' : product)); }
      if (d.start) tasks.push('Fyll ' + d.start + ' ' + (d.start === 1 ? 'maskin' : 'maskiner') + ' för ' + d.startProduct);
      tasks.push(...d.tasks.filter((t) => !isHarvest(t)));
      if (!tasks.length && d.into) tasks.push('Betalning från leveranslådan');
      return {day: d.day, tasks, into: d.into, out: d.out, balance: balance(p, d.day)};
    });
  }

  return {
    optsFor, plan, evaluate, evaluateAll, rank, balance, balances, processingCurve, machineJobs, diary,
    fertilizerState, Economy, Ledger, Artisan
  };
}

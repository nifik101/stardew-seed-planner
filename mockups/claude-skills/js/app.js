(function () {
  'use strict';
  const M = window.Model, G = window.Glyphs;
  const $ = (id) => document.getElementById(id);
  const state = M.initialState();
  const ui = {sort: 'cash', flip: false, query: '', pick: null, compare: [], all: false, tab: 'plan', open: {}, sheet: false};
  const wide = matchMedia('(min-width: 1140px)');
  const ultra = matchMedia('(min-width: 2200px)');
  let model = null, runs = [], drag = null;

  const nf = new Intl.NumberFormat('sv-SE', {maximumFractionDigits: 0});
  const num = (n) => nf.format(Math.round(n));
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n));
  const g = (n) => (state.qualityMode === 'auto' ? 'ca ' : '') + num(n) + ' g';
  const plural = (n, one, many) => num(n) + ' ' + (n === 1 ? one : many);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const day = (d) => M.dayLabel(d, state);
  const edge = (d) => (d - 1) / state.span * 100;
  const mid = (d) => (d - 0.5) / state.span * 100;
  const icon = (d) => '<svg class="ico" viewBox="0 0 12 12" aria-hidden="true"><path d="' + d + '"/></svg>';
  const PLUS = 'M6 1.500v9M1.500 6h9', CHECK = 'm2 6.500 2.700 2.700L10 3.500', DOWN = 'm2 4 4 4 4-4';

  // Behåller fokus när innehåll byts ut.
  function put(el, html) {
    if (el._html === html) return;
    const active = document.activeElement;
    const id = active && el.contains(active) ? active.id : null;
    el._html = html;
    el.innerHTML = html;
    if (id && $(id)) $(id).focus({preventScroll: true});
  }

  let runsCost = 0, runsTimer;
  function findRuns() {
    const start = performance.now();
    runs = M.winners(state);
    runsCost = performance.now() - start;
    $('runs').removeAttribute('data-busy');
  }

  function update(change, how) {
    const conditions = Object.keys(change).some((k) => k !== 'need');
    Object.assign(state, change);
    if (state.location !== 'farm' && state.span === 28 && change.location) { state.span = 56; state.need = 56; }
    if (change.location === 'farm' || change.span) state.need = change.need || state.span;
    state.sow = Math.max(1, Math.min(state.sow, state.span - 1));
    state.need = Math.max(state.sow + 1, Math.min(state.need, state.span));
    document.documentElement.dataset.calm = how === 'key' ? '1' : '';
    if (conditions) {
      clearTimeout(runsTimer);
      // Bandet får vänta medan reglaget dras, och i stora sökningar tills tabellen syns.
      const heavy = M.seeking(state) && (runsCost > 150 || (state.tiles || 100) * state.span > 5000);
      if ((drag && runsCost > 16) || heavy) {
        if (heavy) $('runs').setAttribute('data-busy', '');
        runsTimer = setTimeout(() => { findRuns(); renderAxis(); if (!model.ranked.length) renderRows(); }, heavy ? 250 : 90);
      } else findRuns();
    }
    clearTimeout(dragTimer);
    dragTimer = null;
    // En tung sökning väntar medan fliken dras. Släppet räknar alltid fram det valda läget.
    if (drag && M.seeking(state) && modelCost > 60) { dragTimer = setTimeout(refresh, 150); return; }
    refresh();
  }
  let modelCost = 0, dragTimer = null;
  function refresh() {
    clearTimeout(dragTimer);
    dragTimer = null;
    const start = performance.now();
    model = M.evaluate(state);
    render();
    modelCost = performance.now() - start;
  }

  function ranked() {
    const list = M.sortEntries(model.ranked, ui.sort, ui.flip);
    return ui.query ? list.filter((e) => e.name.toLowerCase().includes(ui.query)) : list;
  }
  const leader = () => model.ranked.find((e) => e.score > 0) || null;
  const selected = () => model.ranked.find((e) => e.name === ui.pick) || leader();
  const compared = () => ui.compare.map((n) => model.ranked.find((e) => e.name === n)).filter(Boolean);

  // ---------- Diagram ----------

  function place() {
    const l = edge(state.sow), r = state.need / state.span * 100;
    $('pane').style.clipPath = 'inset(0 ' + (100 - r) + '% 0 ' + l + '%)';
    const width = $('handles').clientWidth;
    $('chart').toggleAttribute('data-dense', state.span === 28 && width / 28 < 21);
    setHandle($('h-sow'), l / 100 * width, width);
    setHandle($('h-need'), r / 100 * width, width);
    arrangeFlags(l / 100 * width, r / 100 * width, width);
    placeBlank(l / 100 * width, r / 100 * width, width);
  }
  // Tomlägets text får plats i fönstret, bredvid det eller som kort under dagarna.
  function placeBlank(l, r, width) {
    const blank = $('blank');
    const room = [['in', l, width - r, r - l], ['right', r + 8, 0, width - r], ['left', 0, width - l + 8, l]].find((x) => x[3] >= 340);
    blank.dataset.at = room ? room[0] : 'below';
    blank.style.marginInline = room ? room[1] + 'px ' + room[2] + 'px' : '';
  }
  function setHandle(el, x) { el.style.transform = 'translateX(' + x + 'px)'; }

  function arrangeFlags(l, r, width) {
    const a = $('h-sow').firstElementChild, b = $('h-need').firstElementChild;
    const wa = a.offsetWidth, wb = b.offsetWidth;
    const roomy = r - l > wa + wb + 8;
    $('hint').hidden = ui.moved || r - l < wa + wb + 230;
    $('hint').style.left = (l + wa + r - wb) / 2 + 'px';
    const outer = wide.matches ? 150 : 0;
    a.dataset.side = roomy || l + outer < wa ? 'in' : 'out';
    b.dataset.side = roomy || width + outer - r < wb ? 'in' : 'out';
    if (!roomy && a.dataset.side === 'in' && b.dataset.side === 'in') b.dataset.side = 'out';
  }

  function renderHandles() {
    const flags = [['h-sow', 'Så', state.sow, 1, state.need - 1], ['h-need', 'Pengar', state.need, state.sow + 1, state.span]];
    for (const [id, word, value, min, max] of flags) {
      const el = $(id);
      el.firstElementChild.innerHTML = '<i></i>' + word + ' <b>' + day(value) + '</b>';
      el.setAttribute('aria-valuemin', min);
      el.setAttribute('aria-valuemax', max);
      el.setAttribute('aria-valuenow', value);
      el.setAttribute('aria-valuetext', day(value));
    }
    if (!drag) place();
  }

  function niceTicks(max) {
    if (max <= 0) return [];
    const raw = max / 3, pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 5, 10].map((m) => m * pow).find((v) => v >= raw);
    const out = [];
    for (let v = step; v <= max; v += step) out.push(v);
    return out;
  }

  function renderBand() {
    const sel = selected(), others = compared().filter((e) => e !== sel);
    const W = $('plot').clientWidth, H = $('plot').clientHeight;
    const svg = $('curve');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    $('plot').querySelectorAll('.end').forEach((n) => n.remove());
    if (!sel) { svg.innerHTML = ''; put($('ticks'), ''); put($('legend'), ''); $('band')._data = null; return; }

    const start = state.capital == null ? 0 : state.capital;
    const lines = [sel, ...others].map((e) => ({e, pts: M.balances(e.plan, state.sow, state.need)}));
    const soil = M.inSoil(sel.plan, state.sow, state.need);
    const high = Math.max(1, start, ...lines.flatMap((l) => l.pts.map((p) => p.cash)));
    const low = Math.max(...soil.map((p) => p.cost), ...lines.flatMap((l) => l.pts.map((p) => -p.cash)), 0);
    const k = (H - 34) / (high + low);
    const ground = Math.min(14 + high * k, H - 20);
    const y = (v) => ground - v * k;
    const x = (d) => mid(d) / 100 * W;
    const x0 = edge(state.sow) / 100 * W, x1 = state.need / state.span * W;
    const stairs = (first, pts, of) => {
      let path = 'M' + x0 + ' ' + y(first);
      for (const p of pts) path += 'H' + x(p.day) + 'V' + y(of(p));
      return path + 'H' + x1;
    };
    const cash = stairs(start, lines[0].pts, (p) => p.cash);
    const earth = stairs(0, soil, (p) => -p.cost);
    const ticks = niceTicks(high);
    svg.innerHTML =
      ticks.map((t) => '<path class="grid" d="M' + x0 + ' ' + y(t) + 'H' + x1 + '"/>').join('') +
      '<path class="cash" d="' + cash + 'V' + ground + 'H' + x0 + 'Z"/>' +
      '<path class="soil" d="' + earth + 'V' + ground + 'H' + x0 + 'Z"/>' +
      lines.slice(1).map((l, i) => '<path class="other o' + i + '" d="' + stairs(start, l.pts, (p) => p.cash) + '"/>').join('') +
      '<path class="cash-line" d="' + cash + '"/>' +
      '<path class="ground" d="M0 ' + ground + 'H' + W + '"/>';
    put($('ticks'), ticks.map((t) => '<span style="top:' + y(t) + 'px">' + num(t) + '</span>').join(''));
    $('band').style.setProperty('--ground', ground + 'px');
    $('band')._data = {sel, pts: lines[0].pts, soil, others: lines.slice(1), y};

    const ends = lines.map((l, i) => ({i, name: l.e.name, cash: l.pts[l.pts.length - 1].cash})).map((e) => ({...e, y: y(e.cash)}));
    if (wide.matches) {
      const sorted = ends.slice().sort((a, b) => a.y - b.y);
      const tall = (e) => (e.i === 0 ? 42 : 20);
      let floor = 0;
      for (const e of sorted) { e.top = Math.max(floor, e.y - (e.i === 0 ? 14 : 10)); floor = e.top + tall(e); }
      const spill = floor - H;
      if (spill > 0) sorted.forEach((e) => { e.top -= spill; });
      for (const e of sorted) {
        const node = document.createElement('div');
        node.className = 'end ' + (e.i === 0 ? 'main' : 'o' + (e.i - 1));
        node.style.cssText = 'left:' + (x1 + 12) + 'px;top:' + e.top + 'px';
        node.innerHTML = e.i === 0
          ? '<b>' + g(e.cash) + '</b><span>' + (state.capital == null ? 'netto ' : 'i kassan ') + day(state.need) + '</span>'
          : '<span>' + e.name + '</span> ' + num(e.cash) + ' g';
        $('plot').append(node);
      }
    }
    put($('legend'), ends.map((e) => '<span class="' + (e.i === 0 ? 'main' : 'o' + (e.i - 1)) + '"><i></i>' + e.name + ' <b>' + g(e.cash) + '</b></span>').join(''));
  }

  function renderAxis() {
    let html = '';
    for (let d = 1; d <= state.span; d++) {
      const local = (d - 1) % 28 + 1;
      const long = state.span > 28, named = long && local === 1 && state.location === 'farm';
      const major = local === 1 || local % 7 === 0;
      if (long && !(state.location === 'farm' ? named || local === 14 || state.span < 112 && (local === 7 || local === 21) : d === 1 || d % (state.span / 8) === 0)) continue;
      const text = named ? M.SEASONS.find((x) => x.name.toLowerCase() === (d === 1 ? M.SEASONS.find((y) => y.code === state.season).name.toLowerCase() : day(d).split(' ')[0])).name : state.location === 'farm' ? local : d;
      html += '<span style="left:' + mid(d) + '%" class="' + (major ? 'major' : '') + (named ? ' named' : '') + '"' + (d < state.sow || d > state.need ? ' data-out' : '') + '>' + text + '</span>';
    }
    if (state.season === 'S' && state.location === 'farm' && state.shops.egg) html += '<em style="left:' + mid(13) + '%">Egg Festival</em>';
    put($('days'), html);
    $('chart').toggleAttribute('data-lost', !runs.some((r) => r.name));
    put($('runs'), runs.map((r, i) => {
      const on = state.need >= r.from && state.need <= r.to;
      const span = r.from === r.to ? day(r.from) : day(r.from) + ' till ' + (r.to > 28 ? day(r.to) : r.to);
      const at = 'left:' + edge(r.from) + '%;width:' + (r.to - r.from + 1) / state.span * 100 + '%';
      const says = (M.goalOf(state) === 'cash' ? 'Behövs pengarna ' : 'Slutar odlingen ') + span + ' är ' + r.name + ' bäst' + (M.goalOf(state) === 'cash' ? '' : ' för ' + GOALS[M.goalOf(state)].word);
      return r.name
        ? '<button type="button" id="run-' + i + '" data-to="' + r.to + '" style="' + at + '" aria-pressed="' + on + '" title="' + says + '" aria-label="' + says + '" data-n="' + r.name + '">' + G.crop(r.name) + '<span>' + r.name + '</span></button>'
        : '<span class="none" style="' + at + '" title="' + (M.goalOf(state) === 'roi' ? 'Ingen positiv ROI ' : 'Inget ger vinst ') + span + '"></span>';
    }).join(''));
  }

  function track(e, top) {
    let html = '';
    for (const b of e.bars) html += '<i class="grow" style="left:' + mid(b.from) + '%;width:' + (mid(b.to) - mid(b.from)) + '%"></i>';
    for (const p of e.pays) {
      if (p.day > state.span) continue;
      const size = 6 + 16 * Math.sqrt(p.amount / top);
      html += '<b class="pay' + (p.day > state.need ? ' later' : '') + (p.day === e.back ? ' back' : '') + '" style="left:' + mid(p.day) + '%;--d:' + size.toFixed(1) + 'px">'
        + '<span>' + num(p.amount) + '</span></b>';
    }
    return html;
  }

  const rowNodes = new Map();
  function rowNode(name) {
    if (rowNodes.has(name)) return rowNodes.get(name);
    const li = document.createElement('li');
    li.className = 'row';
    li.innerHTML = '<button type="button" class="pick">' + G.crop(name) + '<span class="nm">' + name + '</span><small></small></button>'
      + '<button type="button" class="cmp" aria-label="Jämför ' + name + ' i kurvan" title="Jämför i kurvan">' + icon(PLUS) + icon(CHECK) + '</button>'
      + '<div class="track" aria-hidden="true"></div>'
      + '<span class="v cash"></span><span class="v profit"></span><span class="v back"></span><span class="v toil"></span><span class="v roi"></span>';
    li.querySelector('.pick').onclick = () => { ui.pick = name; render(); say(name + ' vald'); };
    li.querySelector('.cmp').onclick = () => toggleCompare(name);
    rowNodes.set(name, li);
    return li;
  }

  function toggleCompare(name) {
    const dropped = !ui.compare.includes(name) && ui.compare.length > 1 ? ui.compare[0] : null;
    say(ui.compare.includes(name) ? name + ' borttagen ur kurvan' : name + ' visas i kurvan' + (dropped ? '. ' + dropped + ' togs bort, två ryms' : ''));
    ui.compare = ui.compare.includes(name) ? ui.compare.filter((n) => n !== name) : [...ui.compare, name].slice(-2);
    render();
  }

  function renderRows() {
    const list = ranked(), shown = ui.all || ui.query ? list : list.slice(0, 12);
    const top = Math.max(1, ...shown.flatMap((e) => e.pays.map((p) => p.amount)));
    const sel = selected(), box = $('rows');
    const keep = new Set(shown.map((e) => e.name));
    for (const [name, node] of rowNodes) if (!keep.has(name)) { node.remove(); rowNodes.delete(name); }
    const height = parseFloat(getComputedStyle(box).getPropertyValue('--row'));
    const others = compared().filter((e) => e !== sel);
    shown.forEach((e, i) => {
      const li = rowNode(e.name);
      li.style.transform = 'translateY(' + i * height + 'px)';
      li.classList.toggle('on', e === sel);
      const slot = others.indexOf(e);
      li.dataset.slot = slot < 0 ? '' : slot;
      const how = howShort(e.made), tag = li.querySelector('small'), seeking = M.seeking(state);
      const pick = li.querySelector('.pick');
      pick.setAttribute('aria-pressed', e === sel);
      pick.setAttribute('aria-label', (i + 1) + '. ' + e.name + (how ? ', ' + how : '') + ', vinst ' + g(e.cash) + (e.back ? ', insatsen tillbaka ' + day(e.back) : ', insatsen kommer inte tillbaka')
        + (seeking ? ', slutlig vinst ' + g(e.profit) + ', ' + g(e.later) + ' betalas senare, sista betalning ' + day(e.last) + ', ROI ' + amount(e.roi, 'roi') : ''));
      const lines = [how, ...(seeking ? [howExtra(e), laterLine(e)].filter(Boolean) : [])];
      put(tag, esc(how) + lines.slice(1).map((l) => '<span>' + esc(l) + '</span>').join('')); tag.title = lines.join(', ');
      tag.toggleAttribute('data-fallback', fallback(e.made));
      const cmp = li.querySelector('.cmp');
      cmp.hidden = e === sel;
      cmp.setAttribute('aria-pressed', ui.compare.includes(e.name));
      put(li.querySelector('.track'), track(e, top));
      const cell = (key, text, neg) => { const c = li.querySelector('.v.' + key); c.textContent = text; c.classList.toggle('neg', !!neg); };
      const short = (d) => (d ? (d > 28 && state.location === 'farm' ? day(d) : d) : '–');
      cell('cash', signed(e.cash), e.cash < 0);
      cell('back', short(e.back));
      cell('toil', e.work);
      cell('roi', seeking ? amount(e.roi, 'roi') : e.roi == null ? '–' : num(e.roi) + ' %');
      if (seeking) cell('profit', signed(e.profit), e.profit < 0);
      // DOM-ordningen följer rangordningen så att tabb och skärmläsare gör det också.
      if (box.children[i] !== li) {
        const had = li.contains(document.activeElement) ? document.activeElement : null;
        box.insertBefore(li, box.children[i] || null);
        if (had) had.focus({preventScroll: true});
      }
    });
    box.style.height = shown.length * height + 'px';
    box.hidden = !shown.length;

    const heads = M.seeking(state)
      ? [['cash', 'Vinst', 'Vinst till slutdatumet'], ['profit', 'Slutlig', 'Slutlig vinst när allt är sålt'], ['back', 'Åter dag', 'Dag då insatsen är tillbaka'], ['work', 'Arbete', 'Dagar med sådd, skörd eller maskiner till slutdatumet'], ['roi', 'ROI', 'Slutlig vinst i procent av alla utgifter']]
      : [['cash', 'Vinst', 'Vinst till slutdatumet'], ['back', 'Åter dag', 'Dag då insatsen är tillbaka'], ['work', 'Arbete', 'Dagar med sådd, skörd eller maskiner till slutdatumet'], ['roi', 'Vinst %', 'Vinst till slutdatumet i procent av insatsen (ROI)']];
    put($('heads'), heads.map(([key, label, title]) => '<button type="button" id="sort-' + key + '" data-sort="' + key + '" title="' + title + '" aria-label="' + title + '" aria-pressed="' + (ui.sort === key) + '"' + (ui.flip && ui.sort === key ? ' data-flip' : '') + '>' + label + icon(DOWN) + '</button>').join(''));
    renderRest(list, shown);
  }

  function renderRest(list, shown) {
    const match = (e) => !ui.query || e.name.toLowerCase().includes(ui.query);
    const unknown = model.unknown.filter(match), late = model.late.filter(match);
    let html = '';
    $('chart').toggleAttribute('data-empty', !model.ranked.length);
    put($('blank'), model.ranked.length ? '' : emptyState());
    if (!model.ranked.length) html = '';
    else if (!list.length && !unknown.length && !late.length) html += '<p class="empty">Ingen gröda heter ”' + esc(ui.query) + '” den här säsongen. <button type="button" class="link" id="clear-query">Rensa sökningen</button></p>';
    if (list.length > 12 && !ui.query) html += '<button type="button" class="more" id="more">' + (ui.all ? 'Visa de tolv bästa' : 'Visa alla ' + list.length) + '</button>';
    const group = (key, title, items, line) => items.length
      ? '<details id="d-' + key + '" data-key="' + key + '"' + (ui.open[key] ? ' open' : '') + '><summary>' + icon(DOWN) + title + '</summary><ul>' + items.map((e) => '<li>' + G.crop(e.name) + '<b>' + e.name + '</b><span>' + line(e) + '</span></li>').join('') + '</ul></details>' : '';
    const priceless = M.fertilizerState(state, model.ranked).priceless;
    html += group('unknown', plural(unknown.length, 'gröda', 'grödor') + ' utan säker' + (priceless ? ' kostnad' : 't fröpris'), unknown,
      (e) => e.plan.plants + ' plantor säljs för ' + g(e.plan.revenue) + (howShort(e.made) ? ' (' + howShort(e.made) + ')' : '') + '. ' + esc(priceless ? 'Gödslets pris är okänt.' : M.Economy.sourceNotes[e.name] || 'Fröna säljs inte för guld i butikerna du valt.')
        + (M.seeking(state) ? ' Vinst och ROI är odefinierade, så grödan rangordnas inte.' : ''));
    html += group('late', plural(late.length, 'gröda', 'grödor') + ' ger ingen skörd', late, (e) => {
      const first = M.firstHarvest(e.crop, state);
      return first ? 'Första skörden är ' + day(first) + '.' : esc(e.plan.skipReason);
    });
    put($('rest'), html);
  }

  function emptyState() {
    if (state.season === 'W' && state.location === 'farm') {
      return '<div class="empty"><h2>Inget du kan köpa växer ute på vintern</h2><p>I växthuset spelar säsongen ingen roll.</p><button type="button" class="solid" id="to-greenhouse">Räkna på växthuset</button></div>';
    }
    if (M.fertilizerState(state, model.ranked).priceless && model.unknown.length) {
      return '<div class="empty"><h2>Gödslets pris är okänt</h2><p>' + M.Economy.fertilizerDefs[state.fertilizer].label + ' säljs inte för guld, så vinsten går inte att räkna ut. Har du redan gödslet kan du räkna det som gratis.</p><button type="button" class="solid" id="own-fertilizer">Jag har redan gödslet</button></div>';
    }
    if (state.capital != null) {
      const prices = M.evaluate({...state, capital: null, tiles: 1, processing: P.create()}).ranked.map((e) => e.plan.initialCost).filter((v) => v > 0);
      const least = Math.min(...prices);
      if (state.capital < least && prices.length) return '<div class="empty"><h2>Pengarna räcker inte till ett enda frö</h2><p>Billigaste fröet som hinner ge skörd kostar ' + num(least) + ' g.</p></div>';
    }
    const first = runs.find((r) => r.name);
    if (!first && M.processingActive(state) && M.evaluate({...state, need: state.span, processing: P.create()}).ranked.some((e) => e.cash > 0)) {
      return '<div class="empty"><h2>Förädlingen ger ingen vinst till ' + day(state.span) + '</h2><p>Pengarna kommer senare eller inte alls med det här valet.</p><button type="button" class="solid" id="to-raw">Sälj allt rått</button></div>';
    }
    if (first) return '<div class="empty"><h2>Inget hinner ge skörd till ' + day(state.need) + '</h2><p>Tidigast är ' + first.name + ', som ger vinst ' + day(first.from) + '.</p><button type="button" class="solid" id="to-first" data-day="' + first.from + '">Flytta slutet till ' + day(first.from) + '</button></div>';
    return '<div class="empty"><h2>För sent att så den här säsongen</h2><p>Inget du kan köpa hinner mogna från ' + day(state.sow) + '. Spara guldet till nästa säsong.</p></div>';
  }

  // ---------- Köplappen ----------

  function shopName(p) {
    return p.shop === 'reward' ? 'eget lager' : M.SHOPS[p.shop] || p.shop;
  }

  function lede(p) {
    const bought = p.events.filter((e) => e.eventType === 'purchase' && e.day === p.plantDay).reduce((s, e) => s + e.quantity, 0);
    const own = p.plants - bought;
    const parts = [];
    const fertilized = p.events.some((e) => e.eventType === 'fertilize' && e.day === p.plantDay && e.amount > 0);
    if (bought) parts.push('Hos ' + shopName({shop: p.shop === 'reward' ? 'pierre' : p.shop}) + ' för ' + num(p.initialCost / bought) + ' g styck' + (fertilized ? ', gödsel inräknad' : '') + '.');
    if (own > 0) parts.push(plural(own, 'frö', 'frön') + ' ur eget lager.');
    if (p.plantDay > state.sow) parts.push('Fröna säljs först ' + day(p.plantDay) + '.');
    return parts.join(' ');
  }

  function diary(p) {
    const days = new Map();
    const at = (d) => days.get(d) || days.set(d, {}).get(d);
    const add = (d, key, q) => { const o = at(d); o[key] = (o[key] || 0) + q; };
    for (const e of p.events) {
      const t = e.eventType;
      if (t === 'purchase') { add(e.day, 'buy', e.quantity); add(e.day, 'out', e.amount || 0); }
      if (t === 'fertilize') { add(e.day, 'fert', e.quantity); add(e.day, 'fertOut', e.amount || 0); }
      if (t === 'inventory') add(e.day, 'own', e.quantity);
      if (t === 'plant' || t === 'replant') add(e.day, 'sow', e.quantity);
      if (t === 'harvest') add(e.day, 'cut', e.quantity);
      if (t === 'processStart') { add(e.day, 'load', e.count || 1); at(e.day).machine = M.MACHINES[e.destination] || 'maskin'; }
      if (t === 'caskStart') { add(e.day, 'age', e.quantity); at(e.day).product = e.product; }
      if (t === 'pickup') { add(e.day, 'fetch', e.quantity); at(e.day).product = e.product; }
      if (t === 'payment') add(e.day, 'in', e.amount || 0);
    }
    const list = [...days].filter(([, o]) => Object.keys(o).length).sort((a, b) => a[0] - b[0]);
    let late = false, cash = state.capital == null ? 0 : state.capital, next = 0;
    return '<ol class="diary">' + list.map(([d, o]) => {
      const t = [];
      if (o.cut) t.push('skörda ' + num(o.cut));
      if (o.fetch) t.push('hämta ' + num(o.fetch) + ' ' + o.product);
      if (o.in) t.push('få <b class="in">' + num(o.in) + ' g</b>');
      if (o.load) t.push('ladda ' + plural(o.load, 'gång', 'gånger') + ' i ' + o.machine);
      if (o.age) t.push('flytta ' + num(o.age) + ' ' + o.product + ' till Cask');
      if (o.buy) t.push('köp ' + num(o.buy) + ' frön för ' + num(o.out) + ' g');
      if (o.fertOut) t.push('gödsla ' + plural(o.fert, 'ruta', 'rutor') + ' för ' + num(o.fertOut) + ' g');
      if (o.own) t.push('ta ' + num(o.own) + ' egna frön');
      if (o.sow) t.push('så ' + num(o.sow));
      const text = t.join(', ');
      for (; next < p.events.length && p.events[next].day <= d; next++) cash += M.Ledger.cashDelta(p.events[next]);
      const split = d > state.need && !late ? (late = true, '<li class="split">Efter ' + day(state.need) + '</li>') : '';
      return split + '<li><span>' + day(d) + '</span><p>' + text.charAt(0).toUpperCase() + text.slice(1) + '</p><span>' + num(cash) + '</span></li>';
    }).join('') + '</ol>';
  }

  // Belopp i målets enhet. ROI mäts i procent och skillnader i procentenheter.
  const amount = (v, goal) => (v == null ? 'odefinierad' : goal === 'roi' ? num(v) + ' %' : g(v));
  const unit = (goal) => (goal === 'roi' ? ' %-enh.' : ' g');
  const diff = (v, goal) => (Math.round(v) === 0 ? '±0' : signed(v)) + unit(goal);
  const when = (goal) => (goal === 'cash' ? ' ' + day(state.need) : goal === 'roi' ? ' i ROI' : ' i slutlig vinst');

  function limitText(l, e) {
    const p = e.plan;
    if (l.kind === 'capital') {
      if (l.day === p.plantDay) return '<b>Kapitalet</b> räckte till ' + plural(l.plants, 'planta', 'plantor') + ' av ' + num(p.desired) + '.';
      return '<b>Kapitalet</b> räckte inte till alla ' + num(p.desired) + ' plantor ' + day(l.day) + '.';
    }
    if (l.kind === 'tiles') return '<b>Rutorna</b> är fulla med ' + plural(l.plants, 'planta', 'plantor') + '.';
    if (l.kind === 'desired') return '<b>Antalet</b> stannar på ' + plural(l.plants, 'planta', 'plantor') + ', som planeraren räknar med när rutorna är fria.';
    if (l.kind === 'seeds') return l.day ? '<b>Fröna</b> tog slut efter skörden ' + day(l.day) + '.' : '<b>Frölagret</b> räckte till ' + plural(l.plants, 'planta', 'plantor') + '.';
    if (l.kind === 'once') return '<b>En skörd</b> är vald, så planen slutar ' + day(l.day) + '.';
    if (l.kind === 'time') return '<b>Tiden</b> tar slut efter skörden ' + day(l.day) + '. Ingen mer skörd hinns ' + (l.seasonEnd ? 'innan säsongen är slut.' : 'till ' + day(state.need) + '.');
    const first = M.MACHINES[e.made.method === 'cask' ? 'keg' : e.made.method];
    const what = l.batches ? num(l.batches) + ' av ' + plural(l.total, 'sats', 'satser') + ' väntade på en ledig ' + first + (l.caskBatches ? ' och ' + num(l.caskBatches) + ' på en ledig Cask' : '')
      : num(l.caskBatches) + ' av ' + plural(l.total, 'sats', 'satser') + ' väntade på en ledig Cask';
    return '<b>Maskinkön</b>: ' + what + (l.wait ? ', som längst ' + plural(l.wait, 'dag', 'dagar') : ', inom samma dag') + '.';
  }

  function brake(e) {
    const lev = M.leverage(e.crop, state, e), more = M.moreMachines(e, state), goal = M.measure(state, e);
    const hit = '<ul class="limits" id="limits">' + M.limits(e, state).map((l) => '<li data-limit="' + l.kind + '">' + limitText(l, e) + '</li>').join('') + '</ul>';
    const gain = (v) => '<b>' + diff(v, goal) + '</b>' + (goal === 'cash' ? ' ' + day(state.need) : when(goal));
    const same = e.made.best && e.made.method !== 'raw' ? ' Jämförelsen behåller samma metod och antal.' : '';
    if (more && more.gain > Math.max(lev.gold, lev.tiles, 0)) return hit + '<p class="fine">' + more.extra + ' ' + M.MACHINES[more.machine] + ' till ger ' + gain(more.gain) + ', utan maskinernas eget pris.' + same + '</p>';
    if (lev.gold <= 0 && lev.tiles <= 0) return hit + '<p class="fine">Varken mer guld eller fler rutor förbättrar utfallet i det här läget.' + same + '</p>';
    const bits = [];
    if (lev.gold > 0) bits.push(num(lev.goldStep) + ' g till i dag ger ' + gain(lev.gold) + '.');
    if (lev.tiles > 0) bits.push(lev.tileStep + ' rutor till ger ' + gain(lev.tiles) + '.');
    return hit + '<p class="fine">' + bits.join(' ') + same + '</p>';
  }

  function workBlock(e) {
    const w = M.workload(e), m = e.made;
    const rows = [['Sådd', w.plant, 'frö', 'frön'], ['Skörd', w.harvest, 'råvara', 'råvaror']];
    if (m.method !== 'raw') {
      rows.push(['Ladda ' + M.MACHINES[m.method === 'cask' ? 'keg' : m.method], w.load, 'sats', 'satser']);
      if (m.method === 'cask') rows.push(['Flytta till Cask', w.age, 'sats', 'satser']);
      rows.push(['Hämta ur ' + M.MACHINES[m.method], w.fetch, 'sats', 'satser']);
    }
    const after = w.workDaysTotal - w.workDays;
    return '<p>' + plural(w.workDays, 'arbetsdag', 'arbetsdagar') + ' till ' + day(state.need) + (after ? ' och ytterligare ' + num(after) + ' efteråt' : '') + '.</p>'
      + '<table class="toil-table" id="workload"><thead><tr><th scope="col"><span class="sr">Arbete</span></th><th scope="col">Tillfällen</th><th scope="col">Mängd</th></tr></thead><tbody>'
      + rows.map(([k, x, one, many]) => '<tr><th scope="row">' + k + '</th><td>' + num(x.occasions) + '</td><td>' + plural(x.units, one, many) + '</td></tr>').join('') + '</tbody></table>'
      + '<p class="fine">Ett tillfälle är en dag med det arbetet.' + (m.method !== 'raw' ? ' Att maskinen blir klar sker av sig själv och räknas inte.' : '') + '</p>';
  }

  function waitBlock(e) {
    const goal = M.measure(state, e), now = P.score(e.plan, goal), u = unit(goal);
    const all = M.waiting(e.crop, state, e);
    const list = all.slice(0, all.reduce((n, w, i) => w.cash == null ? n : i + 1, state.sow));
    const top = Math.max(1, ...list.map((w) => w.cash || 0));
    let free = state.sow;
    while (list[free] && list[free].cash === now) free++;
    const next = list[free];
    const last = [...list].reverse().find((w) => w.cash != null);
    let text;
    if (!next || next.cash == null) text = free > state.sow ? 'Du kan vänta till ' + day(free) + '. Sedan är det för sent.' : 'I dag är sista chansen att så.';
    else {
      const loss = now - next.cash;
      text = (free > state.sow ? 'Vänta till ' + day(free) + ' kostar inget. ' : '')
        + (loss > 0 ? day(free + 1).replace(/^./, (c) => c.toUpperCase()) + ' har du förlorat <b>' + num(loss) + u + '</b>' + (goal === 'cash' ? '' : when(goal)) + '.' : 'Att så ' + day(free + 1) + ' ger ' + num(-loss) + u + ' mer.')
        + (last ? ' Sista sådag är ' + day(last.day) + '.' : '');
    }
    return '<p>' + text + '</p><div class="wait" id="wait" aria-hidden="true">' + list.map((w) =>
      '<i data-day="' + w.day + '"' + (w.day === state.sow ? ' class="now"' : '') + ' title="Så ' + day(w.day) + ': ' + (w.cash == null ? 'ingen skörd' : goal === 'roi' ? amount(w.cash, goal) : signed(w.cash) + ' g') + '"><b style="transform:scaleY(' + Math.max(0.03, (w.cash || 0) / top) + ')"></b></i>').join('') + '</div>'
      + '<div class="wait-scale" aria-hidden="true"><span>Så ' + day(1) + '</span><span>' + (list.length > 1 ? day(list.length) : '') + '</span></div>';
  }

  function versus(e) {
    const first = leader(), goal = M.goalOf(state);
    const rival = compared().find((c) => c !== e) || (e === first ? model.ranked.filter((c) => c !== e)[0] : first);
    if (!rival || !(rival.score > 0) || e.score == null) return '';
    const gap = rival.score - e.score;
    const money = gap === 0 ? 'ger lika mycket' : 'ger <b>' + num(Math.abs(gap)) + unit(goal) + ' ' + (gap > 0 ? 'mer' : 'mindre') + '</b>' + (goal === 'cash' ? '' : when(goal));
    const back = !rival.back || !e.back ? '' : rival.back === e.back ? 'Insatsen är tillbaka samma dag.' : 'Insatsen är tillbaka ' + day(rival.back) + ' i stället för ' + day(e.back) + '.';
    const work = rival.work === e.work ? '' : ' Det tar ' + plural(rival.work, 'arbetsdag', 'arbetsdagar') + ' mot ' + num(e.work) + '.';
    const on = ui.compare.includes(rival.name);
    return '<section><h3>Mot ' + rival.name + '</h3><p>' + rival.name + ' ' + money + '. ' + back + work + '</p><div class="acts">'
      + '<button type="button" id="vs-curve" data-name="' + rival.name + '">' + (on ? 'Ta bort ur kurvan' : 'Visa i kurvan') + '</button>'
      + '<button type="button" id="vs-pick" data-name="' + rival.name + '">Välj ' + rival.name + '</button></div></section>';
  }

  function figures(e) {
    const p = e.plan, c = e.crop;
    const each = M.Economy.yieldPerHarvest(c, 'expected');
    const expected = p.unitsGuaranteed * each / c.yieldCount;
    const rows = [
      ['Insats första dagen', g(p.initialCost)], ['Kvar efter köpet', p.moneyLeft == null ? '–' : num(p.moneyLeft) + ' g'],
      ['Alla köp', num(p.cost) + ' g'], ['Intäkt', g(p.revenue)],
      ['Vinst till ' + day(state.need), g(p.cash)], ['Betalas senare', p.paidLater ? g(p.paidLater) : '–'],
      ['Slutlig vinst', g(p.projectedProfit)], ['ROI till ' + day(state.need), M.seeking(state) ? amount(M.Ledger.summarize(p.events.filter((x) => x.day <= state.need), p.startingCapital).roi, 'roi') : e.roi == null ? '–' : num(e.roi) + ' %'],
      ['ROI när allt är sålt', M.seeking(state) ? amount(p.roi, 'roi') : p.roi == null ? '–' : num(p.roi) + ' %'], ['Arbetsdagar totalt', num(p.workDays)],
      ['Per kalenderdag', g(p.daily)], ['Sista betalning', p.completionDay ? day(p.completionDay) : '–'],
      ['Växttid', p.growthDays + ' dagar' + (c.regrow ? ', sedan var ' + c.regrow + ':e' : '')], ['Skördar', num(p.harvests)],
      ['Garanterad skörd', num(p.unitsGuaranteed) + ' st'], ['Väntad skörd', expected > p.unitsGuaranteed ? 'ca ' + num(expected) + ' st' : 'samma'],
      ['Säljpris, normal', num(c.normal) + ' g'], ['Säljpris, guld', c.goldGame == null ? '–' : num(c.goldGame) + ' g']
    ];
    if (M.processingActive(state)) {
      const m = e.made;
      rows.push(['Metod', m.method === 'raw' ? 'Säljs rått' : route(m.method)]);
      if (m.product) rows.push(['Produkt', num(m.totals.products) + ' ' + product(m)], ['Förädlade råvaror', num(m.totals.processed)], ['Säljs rått', num(m.totals.raw)]);
    }
    const notes = [p.offerNote, M.Economy.sourceNotes[c.name]].filter(Boolean).filter((n, i, a) => a.indexOf(n) === i);
    return '<dl>' + rows.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') + '</dl>'
      + '<p class="fine">Fröna finns hos ' + c.sources.map((s) => M.Economy.sourceDefs[s].short).join(', ') + '.</p>'
      + notes.map((n) => '<p class="fine">' + esc(n) + '</p>').join('')
      + '<p class="fine">Vinsten bygger på garanterad skörd. Bonusskörd räknas aldrig som pengar.' + (state.qualityMode === 'auto' ? ' Kvaliteten är ett väntat medelvärde.' : '') + '</p>'
      + '<p class="fine"><a target="_blank" rel="noopener" href="https://stardewvalleywiki.com/' + encodeURIComponent(c.name.replaceAll(' ', '_')) + '">' + c.name + ' på wikin</a></p>';
  }

  // ---------- Förädling ----------

  const P = M.Processing;
  const AGED = {silver: 'silver', gold: 'guld', iridium: 'iridium'};
  const agedOptions = [['silver', 'Silver'], ['gold', 'Guld'], ['iridium', 'Iridium']];
  const df = new Intl.NumberFormat('sv-SE', {maximumFractionDigits: 2});
  const duration = (d) => (d < 1 ? num(d * 1600) + ' min' : df.format(d) + (d === 1 ? ' dag' : ' dagar'));
  const route = (id) => (id === 'cask' ? 'Keg → Cask' : M.MACHINES[id]);
  const product = (m) => m.product + (m.caskQuality ? ' (' + AGED[m.caskQuality] + ')' : '');
  const lacking = (m) => m.missing.map((id) => '0 ' + M.MACHINES[id]).join(' och ');
  const GOALS = {
    cash: {label: 'Mest pengar på slutdagen', word: 'vinst till slutdagen', name: () => 'Vinst till ' + day(state.need)},
    profit: {label: 'Högst slutlig vinst', word: 'slutlig vinst', name: () => 'Slutlig vinst'},
    roi: {label: 'Högst ROI', word: 'ROI', name: () => 'ROI när allt är sålt'}
  };
  const WHY_RAW = {noRecipe: 'inget recept', noCapacity: 'inga maskiner', tooFew: 'för få till en sats', unknownCost: 'okänd kostnad'};
  // Sökningen kan pröva fler än som faktiskt skördas. Visa det antal som används.
  const perHarvest = (m) => Math.min(m.count, Math.max(...m.harvests.map((h) => h.processed)));
  const shareOf = (m) => Math.round(m.totals.processed / m.totals.units * 100) + ' %';

  const fallback = (m) => m.status !== 'processed' && m.status !== 'raw';
  const FALLBACK = {noRecipe: () => 'inget recept', noCapacity: lacking, tooFew: () => 'för få till en sats', noShare: () => 'andelen ger 0'};

  function howShort(m) {
    const own = m.custom ? 'Eget val: ' : '';
    if (m.best) return m.status === 'processed' ? route(m.method) + ' · ' + product(m) : 'Rått' + (WHY_RAW[m.best.reason] ? ' · ' + WHY_RAW[m.best.reason] : '');
    if (m.status === 'processed') return own + product(m) + ' · ' + route(m.method);
    if (fallback(m)) return own + 'Rått · ' + FALLBACK[m.status](m);
    return M.processingActive(state) ? own + 'Rått' : '';
  }
  function howExtra(e) {
    const m = e.made, b = m.best;
    if (!b) return m.status === 'processed' ? num(m.totals.processed) + ' av ' + num(m.totals.units) + ' (' + shareOf(m) + ')' : '';
    if (m.status === 'processed') return num(perHarvest(m)) + '/skörd (' + shareOf(m) + ') · ' + diff(b.usedGain, b.used) + ' mot rått';
    return b.reason ? '' : 'Ingen förädling ger mer';
  }
  const laterLine = (e) => (e.later ? num(e.later) + ' g senare, sist ' + day(e.last) : 'Allt betalt ' + day(e.last));
  function howLong(e) {
    const m = e.made;
    if (m.best) {
      const b = m.best, verdict = b.exhaustive ? 'Bäst: ' : 'Bäst av testade alternativ: ';
      if (m.status === 'processed') return verdict + product(m) + ' i ' + route(m.method) + ', ' + num(perHarvest(m)) + ' per skörd. ' + num(m.totals.processed) + ' av ' + num(m.totals.units) + ' förädlas (' + shareOf(m) + ').';
      if (b.reason === 'noRecipe') return 'Säljs rått. ' + e.name + ' har inget recept i maskinerna.';
      if (b.reason === 'noCapacity') return 'Säljs rått. Du har inga maskiner som kan förädla ' + e.name + '.';
      if (b.reason === 'tooFew') return 'Säljs rått. Ingen skörd räcker till en hel sats.';
      return verdict + 'sälj rått. Ingen förädling ger mer.';
    }
    if (m.status === 'processed') return product(m) + ' i ' + route(m.method) + ', ' + num(m.totals.processed) + ' av ' + num(m.totals.units) + ' förädlas';
    if (m.status === 'noRecipe') return 'Säljs rått. ' + e.name + ' har inget recept i ' + M.MACHINES[m.requested] + '.';
    if (m.status === 'noCapacity') return 'Säljs rått. Du har ' + lacking(m) + (m.requested === 'cask' ? ', och lagring kräver både Keg och Cask.' : '.');
    if (m.status === 'tooFew') return 'Säljs rått. ' + M.MACHINES[m.requested] + ' tar ' + m.input + ' per sats, och ingen skörd ger så många att förädla.';
    if (m.status === 'noShare') return 'Säljs rått. ' + (m.mode === 'count' ? 'Antalet' : 'Andelen') + ' ger 0 att förädla per skörd.';
    return M.processingActive(state) ? 'Säljs rått.' : '';
  }
  const howTag = (e) => { const t = howLong(e); return t ? '<p class="how"' + (fallback(e.made) ? ' data-fallback' : '') + '>' + t + '</p>' : ''; };

  function goalFacts(e) {
    const p = e.plan, b = e.made.best, goal = M.goalOf(state);
    const fact = (id, k, v, sub, hot) => '<div id="' + id + '"><dt>' + k + '</dt><dd' + (hot ? ' class="hot"' : '') + '>' + v + (sub ? '<small>' + sub + '</small>' : '') + '</dd></div>';
    const versusRaw = !b ? 'eget val' : b.used !== b.goal ? 'ingen kostnad, slutlig vinst avgör' : e.made.status === 'processed' ? diff(b.gain, goal) + ' mot rått' : b.reason ? '' : 'rått ger mest';
    return fact('f-goal', GOALS[goal].name(), amount(e.score, goal), versusRaw, true)
      + (goal === 'cash' ? '' : fact('f-cash', 'Vinst till ' + day(state.need), g(p.cash), state.capital == null ? '' : 'i kassan ' + g(p.periodEndBalance)))
      + (goal === 'cash' && state.capital != null ? fact('f-cash', 'I kassan ' + day(state.need), g(p.periodEndBalance)) : '')
      + fact('f-later', 'Betalas efter ' + day(state.need), g(p.paidLater), p.paidLater && goal !== 'profit' ? 'slutlig vinst ' + g(p.projectedProfit) : '')
      + fact('f-last', 'Sista betalning', p.completionDay ? day(p.completionDay) : '–');
  }

  function testedBlock(e) {
    const b = e.made.best;
    if (!b || !b.tested.length) return '';
    const list = b.tested.map((t) => {
      const c = t.counts, span = c.length === 1 ? num(c[0]) : t.exhaustive ? num(c[0]) + '–' + num(c[c.length - 1]) + (t.size > 1 ? ' i steg om ' + t.size : '') : c.map(num).join(', ');
      return '<li><b>' + route(t.method) + '</b> (' + t.product + '): ' + span + '</li>';
    }).join('');
    return '<section id="tested"><h3>' + (b.exhaustive ? 'Alla fasta antal prövade' : 'Bäst av testade alternativ') + '</h3><p>'
      + (b.exhaustive ? 'Sökningen jämförde rått med varje fast antal per skörd, ' : 'Sökningen jämförde rått med ett urval av fasta antal per skörd, ') + plural(b.alternatives, 'alternativ', 'alternativ') + ':</p><ul class="limits">' + list + '</ul>'
      + '<p class="fine">Samma antal gäller varje skörd. Procentandelar och olika antal för olika skördar prövas inte.</p></section>';
  }

  function buildWorks() {
    $('works').innerHTML = '<div class="works-group"><b id="g-label">Förädla alla</b><div class="methods" role="group" aria-labelledby="g-label">'
      + P.METHODS.map((id) => '<button type="button" id="g-' + id + '" data-method="' + id + '">' + (id === 'raw' ? 'Sälj rått' : id === 'best' ? 'Bäst per gröda' : route(id)) + '</button>').join('') + '</div></div>'
      + '<div class="works-group" id="g-goals"><b id="g-goal-label">Mål</b><div class="methods" role="group" aria-labelledby="g-goal-label">'
      + P.GOALS.map((id) => '<button type="button" id="goal-' + id + '" data-goal="' + id + '">' + GOALS[id].label + '</button>').join('') + '</div></div>'
      + '<div class="works-group" id="g-share"><label for="g-percent"><b>Andel per skörd</b><input id="g-percent" inputmode="numeric" autocomplete="off">%</label>'
      + '<label for="g-age">Lagra till<select id="g-age">' + agedOptions.map(([v, l]) => '<option value="' + v + '">' + l + '</option>').join('') + '</select></label></div>'
      + '<div class="works-group" role="group" aria-labelledby="g-fleet"><b id="g-fleet">Maskiner jag äger</b>'
      + P.MACHINES.map((id) => '<label for="g-n-' + id + '">' + M.MACHINES[id] + '<input id="g-n-' + id + '" data-fleet="' + id + '" inputmode="numeric" autocomplete="off"></label>').join('') + '</div>'
      + '<button type="button" class="link" id="g-clear" hidden></button>'
      + '<p class="note" id="g-note" role="status"></p>';
  }

  let worksError = '';
  function renderWorks() {
    const s = state.processing, own = Object.keys(s.rows).length;
    for (const id of P.METHODS) $('g-' + id).setAttribute('aria-pressed', id === s.method);
    const set = (id, v) => { if ($(id) !== document.activeElement) $(id).value = v; };
    set('g-percent', s.percent);
    $('g-age').value = s.caskQuality;
    const seeking = s.method === 'best';
    $('g-goals').hidden = !seeking;
    for (const id of P.GOALS) $('goal-' + id).setAttribute('aria-pressed', id === s.goal);
    $('g-share').hidden = s.method === 'raw';
    $('g-percent').closest('label').hidden = seeking;
    $('g-age').closest('label').hidden = s.method !== 'cask' && !seeking;
    for (const id of P.MACHINES) {
      set('g-n-' + id, s.machines[id]);
      $('g-n-' + id).closest('label').toggleAttribute('data-used', id === s.method || id === 'keg' && s.method === 'cask' || seeking && s.machines[id] > 0);
    }
    $('g-clear').hidden = !own;
    $('g-clear').textContent = 'Ersätt ' + plural(own, 'eget radval', 'egna radval');
    let text = '';
    if (seeking) {
      const c = M.processingSummary(model.ranked);
      text = plural(c.processed, 'gröda förädlas', 'grödor förädlas') + ', ' + num(model.ranked.length - c.processed) + ' säljs rått. '
        + (c.limited ? 'För ' + plural(c.limited, 'gröda', 'grödor') + ' visas bäst av testade alternativ, se Förädla. ' : '')
        + 'Varje rad är ett eget alternativ med hela kassan, alla rutor och alla maskiner.';
    } else if (M.processingActive(state)) {
      const c = M.processingSummary(model.ranked), bits = [plural(c.processed, 'gröda förädlas', 'grödor förädlas')];
      if (c.noRecipe) bits.push(num(c.noRecipe) + ' säljs rått utan recept');
      if (c.noCapacity) bits.push(num(c.noCapacity) + ' säljs rått utan maskiner');
      if (c.other) bits.push(num(c.other) + ' säljs rått för att andelen är för liten');
      text = bits.join(', ') + '. Varje rad är ett eget alternativ med hela kassan, alla rutor och alla maskiner.';
    }
    $('g-note').textContent = worksError || text;
    $('g-note').classList.toggle('wrong', !!worksError);
    $('g-note').hidden = !$('g-note').textContent;
  }

  function setProcessing(next, how) {
    const sort = M.goalSort({processing: next});
    // Ett nytt mål, eller ett byte till eller från Bäst per gröda, rangordnar om tabellen.
    if (sort !== model.sort || (next.method === 'best') !== M.seeking(state) || how === 'goal') { ui.sort = sort; ui.flip = false; }
    update({processing: next}, how === 'goal' ? undefined : how); announce();
  }
  const wholeIn = (el, max) => { const raw = el.value.replace(/\s/g, ''); return /^\d+$/.test(raw) && +raw <= max ? +raw : undefined; };
  const MAX_MACHINES = 999, MAX_COUNT = 99999;

  function processControls(e) {
    const choices = M.machineChoices(e.crop, state), m = e.made;
    if (!choices.length) return '<p>' + e.name + ' går inte att förädla i någon maskin som planeraren känner till. Sälj den som den är.</p>';
    const current = choices.some((c) => c.id === m.requested) ? m.requested : 'raw';
    const used = current === 'raw' ? [] : current === 'cask' ? ['keg', 'cask'] : [current];
    return '<p class="fine" id="own"></p><fieldset class="machines"><legend class="sr">Maskin för ' + e.name + '</legend>'
      + [{id: 'raw', label: 'Sälj rått', product: null, price: e.crop.normal}, ...choices].map((c) =>
        '<label><input type="radio" name="machine" id="m-' + c.id + '" value="' + c.id + '"' + (current === c.id ? ' checked' : '') + '><span><b>' + (c.id === 'raw' ? c.label : route(c.id)) + '</b>'
        + '<span>' + (c.product ? c.product + ' ' + num(c.price) + ' g, ' + duration(c.days) + (c.input > 1 ? ', ' + c.input + ' går åt' : '') : num(c.price) + ' g, direkt efter skörd') + '</span>'
        + '<span data-effect="' + c.id + '"></span></span></label>').join('') + '</fieldset><p class="fine" id="effect-note"></p>'
      + (current === 'raw' ? '' : '<div class="dials">'
        + used.map((id) => '<label for="p-n-' + id + '">' + M.MACHINES[id] + ' jag äger</label><div class="step"><button type="button" id="p-less-' + id + '" data-step="-1" data-fleet="' + id + '" aria-label="En ' + M.MACHINES[id] + ' färre">−</button><input id="p-n-' + id + '" data-fleet="' + id + '" inputmode="numeric"><button type="button" id="p-more-' + id + '" data-step="1" data-fleet="' + id + '" aria-label="En ' + M.MACHINES[id] + ' till">+</button></div>').join('')
        + '<div class="modes" role="group" aria-label="Mängd per skörd"><button type="button" id="p-mode-percent" data-mode="percent" aria-pressed="' + (m.mode === 'percent') + '">Procent</button><button type="button" id="p-mode-count" data-mode="count" aria-pressed="' + (m.mode === 'count') + '">Fast antal</button></div>'
        + (m.mode === 'percent'
          ? '<label for="p-percent">Andel per skörd</label><div class="share"><input type="range" id="p-share" aria-label="Andel per skörd" min="0" max="100" step="1"><input id="p-percent" inputmode="numeric"><span>%</span></div>'
          : '<label for="p-fixed">Antal per skörd</label><div class="step"><button type="button" id="p-fixed-less" data-fixed="-1" aria-label="En färre per skörd">−</button><input id="p-fixed" inputmode="numeric"><button type="button" id="p-fixed-more" data-fixed="1" aria-label="En till per skörd">+</button></div>')
        + (current === 'cask' ? '<label for="p-cask">Lagra till</label><select id="p-cask">' + agedOptions.map(([v, l]) => '<option value="' + v + '"' + (state.processing.caskQuality === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' : '')
        + '</div><p class="fine" id="p-out"></p>');
  }

  function syncProcess(e) {
    const m = e.made, s = state.processing;
    if (!$('own')) return;
    const common = s.method === 'raw' ? 'sälj rått' : s.method === 'best' ? 'bäst per gröda' : route(s.method) + ', ' + s.percent + ' %';
    put($('own'), m.custom ? 'Eget val för ' + e.name + '. <button type="button" class="link" id="p-follow">Följ det gemensamma valet (' + common + ')</button>'
      : (m.best ? 'Valt av Bäst per gröda.' : 'Följer det gemensamma valet.') + ' Ändrar du här gäller det bara ' + e.name + '.');
    const set = (id, v) => { const el = $(id); if (el && el !== document.activeElement) el.value = v; };
    for (const id of P.MACHINES) set('p-n-' + id, s.machines[id]);
    const share = P.share(m);
    set('p-share', share.percent); set('p-percent', share.percent); set('p-fixed', m.count);
    if ($('p-out')) {
      $('p-out').textContent = m.mode === 'percent'
        ? share.percent + ' % av ' + num(share.units) + ' i första skörden = ' + num(share.count) + '. Antalet räknas om för varje skörd.'
        : 'Högst ' + num(m.count) + ' per skörd. I första skörden ' + num(share.count) + ' av ' + num(share.units) + ' (' + share.percent + ' %).';
    }
    const effects = M.machineEffects(e.crop, state, e), goal = M.measure(state, e);
    for (const el of $('proc-in').querySelectorAll('[data-effect]')) {
      const id = el.dataset.effect, gap = effects[id];
      el.textContent = id === 'raw' ? 'utgångsläge' : gap == null ? 'saknas' : goal === 'cash' ? (gap === 0 ? '±0 g' : signed(gap) + ' g') : diff(gap, goal);
    }
    const seen = P.choiceFor(e.name, P.preview(s, e.name, 'keg'));
    $('effect-note').textContent = 'Skillnad' + when(goal) + ' med maskinerna du äger och ' + (m.best ? 'varje maskins bästa antal' : seen.count != null ? num(seen.count) + ' per skörd' : seen.percent + ' % av skörden') + '. Maskinernas eget pris ingår inte.';
  }

  function tally(m) {
    const t = m.totals, q = m.queue;
    const rows = [['Skördat', num(t.units)], ['Förädlas', num(t.processed)], [m.product ? product(m) : 'Produkter', num(t.products)], ['Säljs rått', num(t.raw)]];
    if (m.input > 1) rows.push(['Varav ofullständiga satser', num(t.incomplete)]);
    const notes = [];
    if (t.incomplete) notes.push(plural(t.incomplete, 'råvara räcker', 'råvaror räcker') + ' inte till en hel sats om ' + m.input + ' och säljs rått.');
    if (t.batches) {
      notes.push(q.queuedBatches
        ? 'Kö: ' + num(q.queuedBatches) + ' av ' + plural(t.batches, 'sats', 'satser') + ' väntar på en ledig ' + M.MACHINES[m.method === 'cask' ? 'keg' : m.method] + (q.longestWait ? ', som längst ' + plural(q.longestWait, 'dag', 'dagar') : ', inom samma dag') + '. Sista satsen startar ' + day(q.lastStartDay) + '.' + (q.waitingAtEnd ? ' ' + plural(q.waitingAtEnd, 'sats står', 'satser står') + ' kvar i kön ' + day(state.need) + '.' : '')
        : 'Ingen kö. Alla ' + plural(t.batches, 'sats', 'satser') + ' startar direkt efter skörd.');
      if (q.queuedCaskBatches) notes.push('Kö till Cask: ' + num(q.queuedCaskBatches) + ' ' + m.product + ' väntar på en ledig Cask' + (q.longestCaskWait ? ', som längst ' + plural(q.longestCaskWait, 'dag', 'dagar') : '') + '.');
    }
    return '<dl class="tally">' + rows.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') + '</dl>'
      + (notes.length ? '<p class="fine queue">' + notes.join(' ') + '</p>' : '');
  }

  function processResult(e) {
    if (e.made.best) return testedBlock(e) + (e.made.status === 'processed' ? resultBody(e) : '');
    return resultBody(e);
  }
  function resultBody(e) {
    const m = e.made;
    if (m.status === 'tooFew') return tally(m);
    if (m.status !== 'processed') return fallback(m) ? '' : M.machineChoices(e.crop, state).length ? '<p>Välj en maskin för att se när förädlingen går om rå försäljning.</p>' : '';
    const fx = M.processingEffect(e.crop, state, e.plan);
    const verdict = fx.atNeed > 0 ? '<b class="big">' + signed(fx.atNeed) + ' g</b> ' + day(state.need) + ' jämfört med att sälja rått.'
      : fx.atNeed < 0 ? '<b class="big">' + signed(fx.atNeed) + ' g</b> ' + day(state.need) + ' jämfört med att sälja rått.' : 'Ingen skillnad ' + day(state.need) + '.';
    const after = fx.ahead && fx.ahead > state.need ? 'Går om ' + day(fx.ahead) + ' och slutar på <b>' + signed(fx.atEnd) + ' g</b> ' + day(fx.end) + '.'
      : fx.atEnd <= 0 ? 'Går aldrig om. Skillnaden blir <b>' + signed(fx.atEnd) + ' g</b> när allt är sålt.'
      : 'Ligger före från ' + day(fx.ahead) + (fx.end > state.need ? ' och slutar på <b>' + signed(fx.atEnd) + ' g</b> när allt är sålt ' + day(fx.end) : '') + '.';
    const W = 320, H = 92, peak = (pts) => pts.reduce((v, p) => Math.max(v, p.cash), 1), top = Math.max(peak(fx.a), peak(fx.b));
    const from = state.sow, span = Math.max(1, fx.end - from);
    const X = (d) => (d - from) / span * W, Y = (v) => H - 4 - Math.max(0, v) / top * (H - 10);
    const line = (pts) => pts.map((p, i) => i && p.cash === pts[i - 1].cash && i < pts.length - 1 ? '' : (i ? 'H' + X(p.day).toFixed(1) + 'V' : 'M0 ') + Y(p.cash).toFixed(1)).join('');
    const later = M.afterNeed(fx.made, state);
    return tally(m) + '<p>' + verdict + ' ' + after + '</p>'
      + '<svg class="duel" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Kassan med rå försäljning mot förädling, ' + day(from) + ' till ' + day(fx.end) + '"><path class="now" d="M' + X(Math.min(state.need, fx.end)) + ' 0V' + H + '"/><path class="raw" d="' + line(fx.a) + '"/><path class="made" d="' + line(fx.b) + '"/></svg>'
      + '<p class="duel-key"><span class="raw"><i></i>Rått</span><span class="made"><i></i>' + route(m.method) + '</span><span>till ' + day(fx.end) + '</span></p>'
      + (later ? '<p class="fine">' + later + '</p>' : '')
      + (state.qualityMode === 'manual' && state.quality > 0 && state.quality < 100 || state.qualityMode === 'auto' ? '<p class="fine">Maskinerna räknar på normal kvalitet, eftersom blandad kvalitet är en uppskattning.</p>' : '');
  }

  function renderSlip() {
    const e = selected(), first = leader();
    const slip = $('slip');
    if (!e) {
      const priceless = model.unknown.length && M.fertilizerState(state, []).priceless;
      const none = priceless ? {title: 'Inget köpråd', text: 'Vinsten är okänd så länge gödslets pris saknas.'} : M.noLeader(model.ranked, state);
      put(slip, '<div class="slip-none"><h2>' + none.title + '</h2><p>' + none.text + '</p></div>');
      return;
    }
    if (!slip.querySelector('#s-head')) {
      put(slip, '<button type="button" class="slip-bar" id="slip-bar" aria-expanded="false" aria-controls="slip-body"></button><div class="slip-body" id="slip-body"><div id="s-head"></div>'
        + '<div class="tabs" role="tablist" aria-label="Köplappens delar">' + [['plan', 'Plan'], ['process', 'Förädla'], ['figures', 'Siffror']].map(([id, l]) => '<button type="button" role="tab" id="t-' + id + '" aria-controls="p-' + id + '">' + l + '</button>').join('') + '</div>'
        + '<div class="panels"><div role="tabpanel" id="p-plan" aria-labelledby="t-plan"></div><div role="tabpanel" id="p-process" aria-labelledby="t-process"><h3 class="ultra">Förädla</h3><div id="proc-in"></div><div id="proc-out"></div></div><div role="tabpanel" id="p-figures" aria-labelledby="t-figures"><h3 class="ultra">Siffror</h3><div id="fig"></div></div></div></div>');
    }
    const p = e.plan, title = 'Köp ' + num(p.plants) + ' ' + e.name;
    const nowCost = state.capital == null || p.moneyLeft == null ? '' : ', ' + num(p.moneyLeft) + ' g kvar';
    const end = state.capital == null ? g(p.cash) + ' vinst' : g(p.periodEndBalance);
    put($('slip-bar'), G.crop(e.name) + '<span><b>' + title + '</b><span>' + num(p.initialCost) + ' g nu, ' + end + ' ' + day(state.need) + '</span></span>' + icon(DOWN));
    put($('s-head'), '<h2>' + G.crop(e.name) + '<span>' + title + '</span></h2><p class="lede">' + lede(p) + '</p>' + howTag(e)
      + (M.seeking(state)
        ? '<dl class="facts tight">' + goalFacts(e) + '<div><dt>Kostar nu</dt><dd>' + num(p.initialCost) + ' g</dd></div><div><dt>Insatsen tillbaka</dt><dd>' + (e.back ? day(e.back) : 'aldrig') + '</dd></div>'
        : '<dl class="facts"><div><dt>Kostar nu</dt><dd>' + num(p.initialCost) + ' g<small>' + nowCost.replace(', ', '') + '</small></dd></div>'
      + '<div><dt>Insatsen tillbaka</dt><dd>' + (e.back ? day(e.back) : 'aldrig') + '<small>' + plural(e.work, 'arbetsdag', 'arbetsdagar') + ' till ' + day(state.need) + '</small></dd></div>'
      + '<div><dt>' + (state.capital == null ? 'Vinst ' : 'I kassan ') + day(state.need) + '</dt><dd class="hot">' + end.replace(' vinst', '') + '<small>' + (state.capital == null ? '' : signed(e.cash) + ' g') + '</small></dd></div>') + '</dl>'
      + (e !== first && first ? '<button type="button" class="back-best" id="back-best">Tillbaka till bästa valet, ' + first.name + '</button>' : ''));
    put($('p-plan'), '<section><h3>Vad bromsar?</h3>' + brake(e) + '</section><section><h3>Arbetsinsats</h3>' + workBlock(e) + '</section><section><h3>Kan det vänta?</h3>' + waitBlock(e) + '</section>' + versus(e)
      + '<section><h3>Dag för dag</h3>' + (p.cashShortfall ? '<p class="warn">' + esc(p.cashShortfall) + '</p>' : '') + diary(p) + '</section>');
    renderProcess(e);
    put($('fig'), figures(e));
    syncTabs();
    const compact = !wide.matches;
    slip.classList.toggle('open', compact && ui.sheet);
    $('slip-bar').setAttribute('aria-expanded', compact && ui.sheet);
    $('slip-body').inert = compact && !ui.sheet;
  }

  // Förädlingsfliken räknar flera extra planer och fylls först när den syns.
  function renderProcess(e) {
    if (ui.tab !== 'process' && !ultra.matches) return;
    put($('proc-in'), processControls(e));
    syncProcess(e);
    put($('proc-out'), processResult(e));
  }

  function syncTabs() {
    for (const id of ['plan', 'process', 'figures']) {
      const on = ui.tab === id;
      $('t-' + id).setAttribute('aria-selected', on);
      $('t-' + id).tabIndex = on ? 0 : -1;
      $('p-' + id).hidden = !on && !ultra.matches;
    }
  }

  // ---------- Villkor ----------

  const radio = (name, value, label) => '<label class="opt"><input type="radio" name="' + name + '" value="' + value + '"><span>' + label + '</span></label>';
  const check = (id, label) => '<label class="tick"><input type="checkbox" id="' + id + '"><span>' + label + '</span></label>';
  const select = (id, label, options) => '<label class="fld" for="' + id + '"><span>' + label + '</span><select id="' + id + '">' + options.map(([v, l]) => '<option value="' + v + '">' + l + '</option>').join('') + '</select></label>';
  const small = (id, label, hint) => '<label class="fld" for="' + id + '"><span>' + label + (hint ? ' <small>' + hint + '</small>' : '') + '</span><input id="' + id + '" inputmode="numeric" class="w3"></label>';

  function buildTerms() {
    $('terms').innerHTML =
      '<fieldset><legend>Handla</legend><div class="opts">' + radio('year', 1, 'År 1') + radio('year', 2, 'År 2 eller senare') + '</div><div class="ticks-list">'
      + Object.entries(M.SHOPS).map(([id, l]) => check('shop-' + id, l)).join('') + '</div>' + check('gift', 'Jag har startgåvans 15 Parsnip-frön') + small('berrySeeds', 'Jordgubbsfrön i lager') + '</fieldset>'
      + '<fieldset><legend>Jorden</legend>' + select('location', 'Plats', [['farm', 'Gården'], ['greenhouse', 'Växthuset'], ['island', 'Ginger Island']])
      + select('fertilizer', 'Gödsel', Object.entries(M.Economy.fertilizerDefs).map(([id, d]) => [id, d.label])) + check('fertilizerOwned', 'Jag har redan gödslet') + '<p class="note" id="fert-note"></p>'
      + select('qualityMode', 'Kvalitet', [['normal', 'Bara normal'], ['auto', 'Väntad, efter min nivå'], ['manual', 'Egen andel guld']]) + small('quality', 'Andel guld', 'procent') + '</fieldset>'
      + '<fieldset><legend>Min bonde</legend>' + small('farming', 'Farming', '0–10') + small('farmingBuff', 'Bonus från mat', '0–4')
      + select('profession5', 'Yrke nivå 5', [['none', 'Rancher eller inget'], ['tiller', 'Tiller, +10 % på grödor']]) + select('profession10', 'Yrke nivå 10', [['none', 'Inget'], ['agriculturist', 'Agriculturist, växer 10 % fortare'], ['artisan', 'Artisan, +40 % på förädlat']])
      + small('foraging', 'Foraging', '0–10') + check('botanist', 'Botanist') + '</fieldset>'
      + '<fieldset><legend>Sälja</legend><div class="opts col">' + radio('sell', 'direct', 'Till butiken, betalt samma dag') + radio('sell', 'shipping', 'Leveranslådan, betalt nästa morgon') + '</div>'
      + check('reinvest', 'Köp nya frön för intäkterna') + check('once', 'Räkna bara till första skörden')
      + select('span', 'Hur långt jag tittar', [[28, '28 dagar'], [56, '56 dagar'], [112, '112 dagar']]) + '<button type="button" class="link" id="reset">Återställ allt</button></fieldset>';
  }

  function syncTerms() {
    const t = $('terms');
    const set = (id, v) => { const el = $(id); if (el === document.activeElement && el.matches('input:not([type=checkbox])')) return; if (el.type === 'checkbox') el.checked = !!v; else el.value = v == null ? '' : v; };
    for (const id of ['gift', 'berrySeeds', 'location', 'fertilizer', 'fertilizerOwned', 'qualityMode', 'quality', 'farming', 'farmingBuff', 'profession5', 'profession10', 'foraging', 'botanist', 'reinvest', 'once', 'span']) set(id, state[id]);
    for (const id of Object.keys(M.SHOPS)) set('shop-' + id, state.shops[id]);
    for (const name of ['year', 'sell']) for (const r of t.querySelectorAll('[name=' + name + ']')) r.checked = r.value === String(state[name]);
    const show = (id, on) => { const el = $(id); (el.closest('label') || el).hidden = !on; };
    show('shop-egg', state.season === 'S'); show('shop-night', state.season === 'W');
    show('gift', state.season === 'S' || state.location !== 'farm'); show('berrySeeds', state.season === 'S' || state.location !== 'farm');
    show('fertilizerOwned', state.fertilizer !== 'none'); show('quality', state.qualityMode === 'manual');
    show('profession5', state.farming >= 5); show('profession10', state.farming >= 10); show('botanist', state.foraging >= 10);
    const fert = M.fertilizerState(state, model.ranked);
    $('fert-note').textContent = fert.used ? fert.note : fert.note + ' Planen räknar utan gödsel.';
    $('fert-note').hidden = state.fertilizer === 'none';

    const now = ['År ' + (state.year > 1 ? '2+' : '1')];
    if (state.location !== 'farm') now.push(state.location === 'greenhouse' ? 'Växthuset' : 'Ginger Island');
    const visible = Object.keys(M.SHOPS).filter((id) => state.shops[id] && !(id === 'egg' && state.season !== 'S') && !(id === 'night' && state.season !== 'W'));
    now.push(visible.length ? visible.map((id) => M.SHOPS[id]).join(', ') : 'ingen butik');
    if (state.fertilizer !== 'none') now.push(M.Economy.fertilizerDefs[state.fertilizer].label);
    if (state.farming) now.push('Farming ' + state.farming);
    if (state.qualityMode !== 'normal') now.push(state.qualityMode === 'auto' ? 'väntad kvalitet' : state.quality + ' % guld');
    if (state.sell === 'shipping') now.push('leveranslådan');
    if (!state.reinvest) now.push('ingen återinvestering');
    if (state.once) now.push('första skörden');
    $('terms-now').textContent = now.join(' · ');
  }

  // ---------- Helhet ----------

  function renderAsk() {
    for (const [id, v] of [['capital', state.capital], ['tiles', state.tiles], ['sow', state.sow], ['need', state.need]]) {
      const el = $(id);
      if (el !== document.activeElement) el.value = v == null ? '' : id === 'capital' ? num(v) : v;
    }
    put($('seasons'), M.SEASONS.map((s) => '<button type="button" id="season-' + s.code + '" data-code="' + s.code + '" aria-pressed="' + (s.code === state.season) + '">' + s.name + '</button>').join(''));
    document.documentElement.dataset.season = state.season;
  }

  function render() {
    renderAsk(); syncTerms(); renderWorks(); $('chart').toggleAttribute('data-made', M.processingActive(state));
    if (M.seeking(state)) $('chart').dataset.goal = model.sort; else delete $('chart').dataset.goal; renderAxis(); renderBand(); renderRows(); renderHandles(); renderSlip();
  }

  let sayTimer;
  function say(text) { clearTimeout(sayTimer); sayTimer = setTimeout(() => { $('live').textContent = text; }, 250); }
  function announce() {
    const e = leader(), goal = M.goalOf(state);
    say(e ? 'Bäst ' + day(state.need) + ': ' + e.name + ', ' + (goal === 'cash' ? 'vinst ' : GOALS[goal].word + ' ') + amount(e.score, goal) : M.noLeader(model.ranked, state).short);
  }

  // ---------- Händelser ----------

  const LIMITS = {capital: [0, 99999999, true], tiles: [1, 9999, true], sow: [1, 111], need: [2, 112], berrySeeds: [0, 999, true], quality: [0, 100], farming: [0, 10], farmingBuff: [0, 4], foraging: [0, 10]};
  function readNumber(el) {
    const [min, max, blank] = LIMITS[el.id];
    const raw = el.value.replace(/\s/g, '');
    if (raw === '') return blank ? null : undefined;
    if (!/^\d+$/.test(raw)) return undefined;
    const n = +raw;
    if (n < min || n > max) return undefined;
    if (el.id === 'sow' && n >= state.need || el.id === 'need' && (n <= state.sow || n > state.span)) return undefined;
    return n;
  }
  function note(el, wrong) {
    const text = !wrong ? {capital: 'Lämna tomt om guldet inte ska begränsa.', tiles: 'Lämna tomt om rutorna inte ska begränsa.'}[el.id]
      : el.id === 'sow' ? 'Sådagen måste vara före ' + day(state.need) + '.'
      : el.id === 'need' ? 'Välj en dag mellan ' + (state.sow + 1) + ' och ' + state.span + '. Längre sikt finns under Villkor.'
      : 'Skriv ett heltal från ' + LIMITS[el.id][0] + ' till ' + num(LIMITS[el.id][1]) + '.';
    $('ask-note').textContent = text || '';
    $('ask-note').classList.toggle('wrong', !!wrong);
  }
  function onNumber(e) {
    const el = e.target;
    if (!LIMITS[el.id]) return;
    if (e.type === 'input') {
      const n = readNumber(el);
      n === undefined ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
      note(el, n === undefined);
      if (n !== undefined && n !== state[el.id]) { update({[el.id]: n}, 'key'); announce(); }
    } else if (e.type === 'keydown' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      const step = (el.id === 'capital' ? 100 : el.id === 'tiles' || el.id === 'quality' ? 5 : 1) * (e.shiftKey ? 10 : 1) * (e.key === 'ArrowUp' ? 1 : -1);
      const [min, max] = LIMITS[el.id];
      const before = el.value;
      el.value = Math.max(min, Math.min(max, (state[el.id] || 0) + step));
      const n = readNumber(el);
      if (n === undefined) el.value = before; else { update({[el.id]: n}, 'key'); announce(); }
    } else if (e.type === 'focusout') { el.removeAttribute('aria-invalid'); $('ask-note').textContent = ''; el.value = state[el.id] == null ? '' : el.id === 'capital' ? num(state.capital) : state[el.id]; }
  }
  for (const type of ['input', 'keydown', 'focusout']) { $('ask').addEventListener(type, onNumber); $('terms').addEventListener(type, onNumber); }
  $('ask').addEventListener('focusin', (e) => { if (e.target.matches('input')) { e.target.select(); note(e.target); } });
  $('ask').addEventListener('submit', (e) => e.preventDefault());

  $('terms-toggle').onclick = () => {
    const open = $('terms').hidden;
    $('terms').hidden = !open;
    $('terms-toggle').setAttribute('aria-expanded', open);
    requestAnimationFrame(place);
  };
  $('terms').addEventListener('change', (e) => {
    const el = e.target;
    if (LIMITS[el.id]) return;
    if (el.id.startsWith('shop-')) update({shops: {...state.shops, [el.id.slice(5)]: el.checked}});
    else if (el.name === 'year') update({year: +el.value});
    else if (el.name === 'sell') update({sell: el.value});
    else if (el.id === 'span') update({span: +el.value});
    else if (el.type === 'checkbox') update({[el.id]: el.checked});
    else update({[el.id]: el.value});
    announce();
  });
  $('terms').addEventListener('click', (e) => {
    if (e.target.id !== 'reset') return;
    Object.assign(ui, {pick: null, compare: [], query: '', sort: 'cash', flip: false});
    $('query').value = '';
    update(M.initialState());
  });

  $('seasons').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b || b.dataset.code === state.season) return;
    ui.pick = null; ui.compare = [];
    update({season: b.dataset.code, sow: 1, need: state.span});
    announce();
  };
  $('runs').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    ui.pick = null;
    update({need: +b.dataset.to}); announce();
  };
  $('query').oninput = (e) => { ui.query = e.target.value.trim().toLowerCase(); renderRows(); };
  $('heads').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    ui.flip = ui.sort === b.dataset.sort ? !ui.flip : false;
    ui.sort = b.dataset.sort;
    document.documentElement.dataset.calm = '';
    renderRows();
  };
  $('chart').addEventListener('click', onAdvice);
  $('rest').addEventListener('click', onAdvice);
  function onAdvice(e) {
    const id = e.target.id;
    if (id === 'more') { ui.all = !ui.all; renderRows(); }
    if (id === 'clear-query') { ui.query = $('query').value = ''; renderRows(); $('query').focus(); }
    if (id === 'to-raw') setProcessing(P.choose(state.processing, 'raw'));
    if (id === 'to-greenhouse') update({location: 'greenhouse'});
    if (id === 'own-fertilizer') update({fertilizerOwned: true});
    if (id === 'to-first') update({need: +e.target.dataset.day});
  }
  $('rest').addEventListener('toggle', (e) => { ui.open[e.target.dataset.key] = e.target.open; }, true);

  // Reglagen följer pekaren steglöst, siffrorna räknas om per dag.
  for (const [id, key] of [['h-sow', 'sow'], ['h-need', 'need']]) {
    const el = $(id);
    el.addEventListener('pointerdown', (e) => {
      if (drag || e.button) return;
      e.preventDefault();
      el.focus({preventScroll: true});
      const box = $('handles').getBoundingClientRect();
      drag = {id: e.pointerId, key, box, offset: e.clientX - box.left - (key === 'sow' ? edge(state.sow) : state.need / state.span * 100) / 100 * box.width};
      el.setPointerCapture(e.pointerId);
      document.documentElement.dataset.drag = key;
      ui.moved = true;
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const {box} = drag, cell = box.width / state.span;
      const min = key === 'sow' ? 0 : (state.sow + 1) * cell, max = key === 'sow' ? (state.need - 2) * cell : box.width;
      const x = Math.max(min, Math.min(max, e.clientX - box.left - drag.offset));
      const value = Math.round(x / cell) + (key === 'sow' ? 1 : 0);
      if (value !== state[key]) update({[key]: value});
      const l = key === 'sow' ? x : (state.sow - 1) * cell, r = key === 'need' ? x : state.need * cell;
      setHandle(el, x);
      $('pane').style.clipPath = 'inset(0 ' + (box.width - r) + 'px 0 ' + l + 'px)';
      arrangeFlags(l, r, box.width);
      placeBlank(l, r, box.width);
    });
    const stop = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      drag = null;
      delete document.documentElement.dataset.drag;
      if (dragTimer) refresh();
      place(); announce();
    };
    el.addEventListener('pointerup', stop);
    el.addEventListener('pointercancel', stop);
    el.addEventListener('lostpointercapture', stop);
    el.addEventListener('keydown', (e) => {
      const step = {ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 7, PageDown: -7}[e.key];
      const min = key === 'sow' ? 1 : state.sow + 1, max = key === 'sow' ? state.need - 1 : state.span;
      let v = step ? state[key] + step : e.key === 'Home' ? min : e.key === 'End' ? max : null;
      if (v == null) return;
      e.preventDefault();
      v = Math.max(min, Math.min(max, v));
      if (v !== state[key]) { ui.moved = true; update({[key]: v}, 'key'); announce(); }
    });
  }

  $('plot').addEventListener('pointermove', cross);
  $('plot').addEventListener('pointerdown', cross);
  $('plot').addEventListener('pointerleave', () => { $('cross').hidden = true; });
  function cross(e) {
    const data = $('band')._data;
    if (!data || drag) return;
    const box = $('plot').getBoundingClientRect();
    const d = Math.floor((e.clientX - box.left) / box.width * state.span) + 1;
    const i = d - state.sow;
    if (!data.pts[i]) { $('cross').hidden = true; return; }
    const paid = data.sel.pays.find((p) => p.day === d);
    $('cross').hidden = false;
    $('cross').style.left = mid(d) + '%';
    $('cross').dataset.side = mid(d) > 60 ? 'l' : 'r';
    put($('cross'), '<div><b>' + day(d).replace(/^./, (c) => c.toUpperCase()) + '</b><span>' + num(data.pts[i].cash) + ' g i kassan</span>'
      + (paid ? '<span>' + signed(paid.amount) + ' g för skörden</span>' : '') + (data.soil[i].cost ? '<span>' + num(data.soil[i].cost) + ' g i jorden</span>' : '')
      + data.others.map((o, n) => '<span class="o' + n + '">' + o.e.name + ' ' + num(o.pts[i].cash) + ' g</span>').join('') + '</div>');
  }

  const slip = $('slip');
  $('works').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.method) setProcessing(P.choose(state.processing, b.dataset.method), b.dataset.method === 'best' ? 'goal' : undefined);
    if (b.dataset.goal) setProcessing(P.setGoal(state.processing, b.dataset.goal), 'goal');
    if (b.id === 'g-clear') { setProcessing(P.clearRows(state.processing)); $('g-' + state.processing.method).focus(); }
  });
  $('works').addEventListener('change', (e) => { if (e.target.id === 'g-age') setProcessing(P.setCaskQuality(state.processing, e.target.value)); });
  $('works').addEventListener('input', (e) => {
    const el = e.target;
    if (el.tagName !== 'INPUT') return;
    const max = el.dataset.fleet ? MAX_MACHINES : 100, n = wholeIn(el, max);
    worksError = n === undefined ? 'Skriv ett heltal från 0 till ' + max + '.' : '';
    n === undefined ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
    if (n === undefined) return renderWorks();
    if (el.dataset.fleet) setProcessing(P.setMachines(state.processing, el.dataset.fleet, n), 'key');
    else if (n !== state.processing.percent) setProcessing(P.setPercent(state.processing, n), 'key');
    else renderWorks();
  });
  $('works').addEventListener('focusin', (e) => { if (e.target.matches('input')) e.target.select(); });
  $('works').addEventListener('focusout', (e) => {
    if (!e.target.matches('input')) return;
    e.target.removeAttribute('aria-invalid');
    worksError = '';
    e.target.value = e.target.dataset.fleet ? state.processing.machines[e.target.dataset.fleet] : state.processing.percent;
    renderWorks();
  });

  function setProc(change, how) {
    const e = selected(), m = e.made;
    ui.pick = e.name;
    const now = m.mode === 'count' ? {method: m.requested, count: m.count} : {method: m.requested, percent: m.percent};
    update({processing: P.setRow(state.processing, e.name, {...now, ...change})}, how);
  }
  slip.addEventListener('click', (e) => {
    const b = e.target.closest('button, #wait i');
    if (!b) return;
    if (b.id === 'slip-bar') { ui.sheet = !ui.sheet; renderSlip(); }
    if (b.id === 'back-best') { ui.pick = null; render(); }
    if (b.id === 'vs-curve') toggleCompare(b.dataset.name);
    if (b.id === 'vs-pick') { const old = selected().name; ui.pick = b.dataset.name; if (ui.compare.includes(b.dataset.name)) ui.compare = ui.compare.map((n) => n === b.dataset.name ? old : n); render(); }
    if (b.matches('#wait i')) update({sow: +b.dataset.day});
    if (b.getAttribute('role') === 'tab') { ui.tab = b.id.slice(2); renderProcess(selected()); syncTabs(); }
    const s = state.processing;
    if (b.dataset.step) setProcessing(P.setMachines(s, b.dataset.fleet, Math.max(0, Math.min(MAX_MACHINES, s.machines[b.dataset.fleet] + +b.dataset.step))));
    if (b.dataset.fixed) setProc({count: Math.max(0, Math.min(MAX_COUNT, selected().made.count + +b.dataset.fixed))});
    if (b.dataset.mode && b.dataset.mode !== selected().made.mode) {
      const share = P.share(selected().made);
      setProc(b.dataset.mode === 'count' ? {count: share.count} : {count: null, percent: share.percent});
    }
    if (b.id === 'p-follow') { ui.pick = selected().name; setProcessing(P.clearRow(s, ui.pick)); }
  });
  slip.addEventListener('keydown', (e) => {
    if (e.target.getAttribute('role') !== 'tab') return;
    const ids = ['plan', 'process', 'figures'], move = {ArrowRight: 1, ArrowLeft: -1}[e.key];
    if (!move) return;
    ui.tab = ids[(ids.indexOf(ui.tab) + move + 3) % 3];
    renderProcess(selected()); syncTabs(); $('t-' + ui.tab).focus();
  });
  slip.addEventListener('input', (e) => {
    const el = e.target;
    if (el.name === 'machine') {
      ui.pick = selected().name;
      update({processing: P.preview(state.processing, ui.pick, el.value, selected().made)});
    }
    if (el.id === 'p-share') setProc({percent: +el.value});
    if (el.id === 'p-cask') setProcessing(P.setCaskQuality(state.processing, el.value));
    if (!el.matches('input[inputmode]')) return;
    const n = wholeIn(el, el.dataset.fleet ? MAX_MACHINES : el.id === 'p-fixed' ? MAX_COUNT : 100);
    n === undefined ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
    if (n === undefined) return;
    if (el.dataset.fleet) setProcessing(P.setMachines(state.processing, el.dataset.fleet, n), 'key');
    if (el.id === 'p-fixed') setProc({count: n}, 'key');
    if (el.id === 'p-percent') setProc({percent: n}, 'key');
  });
  slip.addEventListener('focusout', (e) => {
    if (!e.target.matches('#proc-in input[inputmode]')) return;
    e.target.removeAttribute('aria-invalid');
    setTimeout(() => { if (selected() && $('proc-in')) syncProcess(selected()); });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ui.sheet && !wide.matches) { ui.sheet = false; renderSlip(); $('slip-bar').focus(); }
  });
  document.addEventListener('pointerdown', (e) => {
    if (ui.sheet && !wide.matches && !slip.contains(e.target)) { ui.sheet = false; renderSlip(); }
  });

  document.querySelector('.views').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const eat = b.dataset.view === 'eat';
    $('grow').hidden = eat; $('eat').hidden = !eat; $('seasons').hidden = eat;
    for (const x of b.parentElement.children) x.toggleAttribute('aria-current', x === b);
    if (eat) window.Eat.show(); else render();
    scrollTo(0, 0);
  };

  buildTerms();
  buildWorks();
  update(state, 'key');
  let frame;
  new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { if (!$('grow').hidden) render(); }); }).observe($('chart'));
  wide.addEventListener('change', () => { ui.sheet = false; render(); });
  ultra.addEventListener('change', render);
  document.fonts.ready.then(place);
})();

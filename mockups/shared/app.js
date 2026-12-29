(function () {
  const data = window.MOCK_SCENARIO;
  const layout = document.body.dataset.layout;
  const state = {
    sortKey: data.sort.key,
    sortDir: data.sort.dir === 'asc' ? 1 : -1,
    selected: null,
    processPercent: 0,
    processCount: 0,
    cal: 'farm',
    view: 'chart',
    settingsOpen: true,
    mobileDetail: false
  };

  const fmt = new Intl.NumberFormat('sv-SE', {maximumFractionDigits: 1});
  const gold = (n) => n == null ? '—' : fmt.format(n) + ' g';
  const pct = (n) => n == null ? '—' : fmt.format(n) + ' %';
  const signed = (n) => {
    if (n == null) return '—';
    const abs = fmt.format(Math.abs(n)) + ' g';
    if (n > 0) return 'vinst +' + abs;
    if (n < 0) return 'förlust −' + abs;
    return '0 g';
  };

  function cropByName(name) {
    return data.crops.find((c) => c.name === name);
  }

  function activePlan() {
    if (state.selected === 'Potato') return data.potatoPlans[String(state.processPercent)] || data.potatoPlans['0'];
    return cropByName(state.selected);
  }

  function sortedCrops() {
    const rows = data.crops.slice();
    const key = state.sortKey;
    const value = (row, sortKey) => sortKey === 'availableTiles' ? data.scenario.maxTiles - (row.plants || 0) : row[sortKey];
    rows.sort((a, b) => {
      const av = value(a, key), bv = value(b, key);
      if (av == null && bv == null) return a.name.localeCompare(b.name, 'sv');
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'string') return state.sortDir * av.localeCompare(bv, 'sv');
      return state.sortDir * (av - bv) || a.name.localeCompare(b.name, 'sv');
    });
    return rows;
  }

  function maxAbs(key) {
    return Math.max(1, ...data.crops.map((c) => Math.abs(c[key] || 0)));
  }

  function headerHtml() {
    return '<div class="mock-banner"><span>Fas 5A mockup · ' + layout.toUpperCase() + ' · inte produktionsappen</span><a href="index.html">Tillbaka till förhandsvisningen</a></div>' +
      '<header class="scene"><svg viewBox="0 0 1440 148" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Vårlandskap med fält, kullar och sol">' +
      '<rect width="1440" height="148" fill="#8fc0d4"/>' +
      '<rect y="86" width="1440" height="62" fill="#6f9a4c"/>' +
      '<rect y="78" width="1440" height="12" fill="#86b35a"/>' +
      '<rect x="1248" y="18" width="32" height="32" fill="#ffe59c"/>' +
      '<rect x="1240" y="26" width="48" height="16" fill="#ffe59c"/>' +
      '<rect x="980" y="30" width="78" height="14" fill="#eef6ea"/>' +
      '<rect x="998" y="22" width="46" height="14" fill="#eef6ea"/>' +
      '<polygon points="0,98 160,52 320,98" fill="#5d8a45"/>' +
      '<polygon points="240,104 470,36 720,104" fill="#4f7d3c"/>' +
      '<polygon points="860,108 1040,58 1240,108" fill="#578848"/>' +
      '<rect x="40" y="108" width="220" height="8" fill="#c4a15a"/>' +
      '<rect x="52" y="100" width="8" height="16" fill="#3f6b28"/>' +
      '<rect x="78" y="98" width="8" height="18" fill="#3f6b28"/>' +
      '<rect x="104" y="100" width="8" height="16" fill="#3f6b28"/>' +
      '<rect x="1300" y="92" width="10" height="28" fill="#6a4228"/>' +
      '<rect x="1284" y="78" width="42" height="18" fill="#3f6b28"/>' +
      '</svg><div class="hero"><div class="wordmark"><h1>Valley Crop Ledger</h1><p>Vår · vilken gröda har du råd och tid att odla?</p></div></div></header>';
  }

  function field(label, value) {
    return '<label class="field"><span>' + label + '</span><strong class="static-value">' + value + '</strong></label>';
  }

  function settingsHtml() {
    const s = data.scenario;
    return '<section class="panel settings" aria-label="Scenariots indata">' +
      '<div class="settings-head"><h2>Scenario</h2><span class="lock">statiska kontroller</span></div>' +
      '<div class="settings-body"><div class="primary-fields">' +
      field('Säsong', s.season) + field('Startdag', String(s.startDay)) + field('Kapital', gold(s.capital)) +
      field('Max rutor', String(s.maxTiles)) + field('Önskade plantor', String(s.desired)) +
      '</div><p class="facts"><span>Faktiskt antal följer önskat antal när priset är känt: <b>15 plantor</b></span>' +
      '<span>Begränsning i scenariot: <b>önskat antal</b> eller <b>okänt pris</b></span>' +
      '<span>Yta: <b>15 rutor</b></span></p>' +
      '<details class="advanced"><summary>Fler inställningar <span class="lock">låsta</span></summary><div class="adv-grid">' +
      field('Frökälla', s.source) + field('Befintligt lager', 'Inget') + field('Farming', '0') +
      field('Yrken', 'Inga') + field('Kvalitet', s.quality) + field('Gödsel', s.fertilizer) +
      field('Odlingsplats', s.location) + field('Betalning', s.sellMethod) +
      field('Återinvestering', 'På') + field('Maskin', s.machines + ' × ' + s.machine) +
      '</div></details></div></section>';
  }

  function recsHtml() {
    const r = data.recommendations;
    const cards = [
      ['Högst prognostiserad nettovinst', r.profit, gold(r.profit && r.profit.value)],
      ['Högst prognostiserad ROI', r.roi, pct(r.roi && r.roi.value)],
      ['Bäst kassaflöde inom perioden', r.cash, gold(r.cash && r.cash.value)],
      ['Snabbast återbetalning', r.payback, r.payback ? 'dag ' + r.payback.value : '—']
    ];
    return '<section class="recs" aria-label="Rekommendationer">' + cards.map(([title, win, value]) => {
      if (!win) return '<article class="rec"><small>' + title + '</small><strong>Inget alternativ</strong><p>Ingen gröda kvalificerar sig i det här scenariot.</p></article>';
      const tie = win.tied && win.tied.length > 1 ? ' · samma dag som ' + win.tied.filter((n) => n !== win.name).join(', ') : '';
      return '<article class="rec"><small>' + title + '</small><strong>' + win.name + '</strong><span class="metric">' + value + '</span><p>Råförsäljning, samma startläge' + tie + '</p></article>';
    }).join('') + '</section>';
  }

  function sortButton(key, label, numeric) {
    const active = state.sortKey === key;
    const mark = !active ? '↕' : state.sortDir === 1 ? '▲' : '▼';
    return '<th class="' + (numeric ? 'num' : '') + '" aria-sort="' + (active ? (state.sortDir === 1 ? 'ascending' : 'descending') : 'none') + '"><button type="button" data-sort="' + key + '">' + label + ' <span>' + mark + '</span></button></th>';
  }

  function cellMoney(n) {
    if (n == null) return '<span class="dash">—</span>';
    const cls = n < 0 ? 'neg' : n > 0 ? 'pos' : '';
    const text = (n > 0 ? '+' : n < 0 ? '−' : '') + fmt.format(Math.abs(n)) + ' g';
    return '<span class="' + cls + '">' + text + '</span>';
  }

  function columns() {
    if (layout === 'b2') {
      return [
        ['name', 'Gröda', false],
        ['plants', 'Plantor', true],
        ['constraint', 'Begränsning', false],
        ['roi', 'ROI', true],
        ['cash', 'Kassaflöde', true],
        ['projectedProfit', 'Vinst', true]
      ];
    }
    return [
      ['name', 'Gröda', false],
      ['growthDays', 'Tillväxt', true],
      ['seed', 'Fröpris', true],
      ['plants', 'Plantor', true],
      ['constraint', 'Begränsning', false],
      ['moneyLeft', 'Kvar', true],
      ['availableTiles', 'Yta', false],
      ['initialCost', 'Första köpet', true],
      ['roi', 'Prognos ROI', true],
      ['cash', 'Kassaflöde i perioden', true],
      ['projectedProfit', 'Prognos vinst', true]
    ];
  }

  function tableHtml() {
    const cashMax = maxAbs('cash');
    const cols = columns();
    const rows = sortedCrops().map((c) => {
      const selected = state.selected === c.name;
      const skip = c.skipReason ? '<span class="skip">' + c.skipReason + '</span>' : '';
      const constraint = c.skipReason ? '—' : (c.constraint || (c.costKind === 'unknown' ? 'Okänt pris' : '—'));
      const tiles = c.plants ? (data.scenario.maxTiles - c.plants) + ' lediga' : data.scenario.maxTiles + ' lediga';
      const bar = c.cash == null ? '' : '<span class="bar' + (c.cash < 0 ? ' negbar' : '') + '"><i style="width:' + Math.round(Math.abs(c.cash) / cashMax * 100) + '%"></i></span>';
      const cells = {
        name: '<td><span class="crop">' + window.cropIcon(c.name) + '<span>' + c.name + skip + '</span></span></td>',
        growthDays: '<td class="num">' + c.growthDays + ' d</td>',
        seed: '<td class="num">' + (c.seed == null ? '<span class="dash">—</span>' : gold(c.seed)) + '</td>',
        plants: '<td class="num">' + (c.plants || 0) + '</td>',
        constraint: '<td>' + constraint + '</td>',
        moneyLeft: '<td class="num nowrap">' + gold(c.moneyLeft) + '</td>',
        availableTiles: '<td class="nowrap">' + tiles + '</td>',
        initialCost: '<td class="num nowrap">' + gold(c.initialCost) + '</td>',
        roi: '<td class="num">' + (c.roi == null ? '<span class="dash">—</span>' : pct(c.roi)) + '</td>',
        cash: '<td class="num nowrap">' + cellMoney(c.cash) + bar + '</td>',
        projectedProfit: '<td class="num nowrap">' + cellMoney(c.projectedProfit) + '</td>'
      };
      const showExpand = layout === 'b1' && selected && !isNarrow();
      return '<tr tabindex="0" data-crop="' + c.name + '" aria-selected="' + selected + '">' +
        cols.map(([key]) => cells[key]).join('') +
        '</tr>' + (showExpand ? '<tr class="expand"><td colspan="' + cols.length + '">' + detailHtml() + '</td></tr>' : '');
    }).join('');
    return '<section class="panel table-panel"><div class="table-head"><h2>Jämför grödor</h2><span>Samma sortering i B1, B2 och B3</span></div>' +
      '<p class="table-note">Tabellen visar råförsäljning. Periodens kassaflöde är skilt från prognosen för vinst. Okänt pris visas som streck. Yta och första köp syns när kapital eller rutor styr.</p>' +
      '<div class="tablewrap"><table><thead><tr>' +
      cols.map(([key, label, numeric]) => sortButton(key, label, numeric)).join('') +
      '</tr></thead><tbody>' + rows + '</tbody></table></div></section>';
  }

  function isNarrow() {
    return window.matchMedia('(max-width: 760px)').matches;
  }

  function useOverlay() {
    return isNarrow() || (layout === 'b2' && window.matchMedia('(max-width: 1100px)').matches);
  }

  function chartSvg(plan) {
    if (!plan || !plan.series || plan.cash == null && plan.periodEndBalance == null) {
      return '<p>Saldokurva saknas när kostnaden är okänd.</p>';
    }
    const period = plan.periodSeries || plan.series.filter((p) => p.day <= 28);
    const later = (plan.series || []).filter((p) => p.day >= 28);
    const all = period.concat(later.filter((p) => p.day > 28));
    const w = 640, h = 180, pad = 24;
    const minD = 1, maxD = Math.max(28, ...all.map((p) => p.day));
    const bals = all.map((p) => p.balance).concat([data.scenario.capital]);
    const minB = Math.min(0, ...bals), maxB = Math.max(...bals, 1);
    const x = (d) => pad + (d - minD) / (maxD - minD) * (w - pad * 2);
    const y = (b) => h - pad - (b - minB) / (maxB - minB) * (h - pad * 2);
    const line = (pts) => pts.map((p) => x(p.day) + ',' + y(p.balance)).join(' ');
    const day28 = plan.periodEndBalance;
    return '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Saldokurva. Dag 28 är markerad. Senare betalningar visas separat.">' +
      '<polyline fill="none" stroke="#3d6a38" stroke-width="2.5" points="' + line(period) + '"/>' +
      (later.length > 1 ? '<polyline fill="none" stroke="#3d5a78" stroke-width="2.5" stroke-dasharray="5 4" points="' + line(later) + '"/>' : '') +
      '<line x1="' + x(28) + '" y1="' + pad + '" x2="' + x(28) + '" y2="' + (h - pad) + '" stroke="#7a4a28" stroke-dasharray="3 3"/>' +
      '<text x="' + Math.min(x(28) + 6, w - 150) + '" y="16" font-size="12" fill="#3a2818">dag 28 · ' + gold(day28) + '</text>' +
      '</svg><div class="legend-line"><span><i class="swatch season"></i>Säsongens saldo</span><span><i class="swatch later"></i>Senare betalningar</span></div>' +
      '<p class="work">Textalternativ: start ' + gold(data.scenario.capital) + ', saldo dag 28 ' + gold(day28) + ', slutsaldo ' + gold(plan.endingBalance) + '.</p>';
  }

  function calendarHtml(plan) {
    const rows = (state.cal === 'prod' ? plan.prodCalendar : plan.farmCalendar) || [];
    const body = rows.length ? rows.map((e) => '<tr><td>' + e.day + '</td><td>' + e.label + '</td><td>' + e.product + '</td><td class="num">' + fmt.format(e.quantity) + '</td><td class="num">' + (e.amount ? gold(e.amount) : '—') + '</td></tr>').join('') : '<tr><td colspan="5">Inga händelser i den här kalendern.</td></tr>';
    return '<div class="cal-tabs" role="tablist" aria-label="Kalender">' +
      '<button type="button" data-cal="farm" aria-pressed="' + (state.cal === 'farm') + '">Odlingskalender</button>' +
      '<button type="button" data-cal="prod" aria-pressed="' + (state.cal === 'prod') + '">Produktionskalender</button></div>' +
      '<table class="calendar"><thead><tr><th>Dag</th><th>Händelse</th><th>Vara</th><th class="num">Antal</th><th class="num">Belopp</th></tr></thead><tbody>' + body + '</tbody></table>';
  }

  function processHtml(plan) {
    const potato = state.selected === 'Potato';
    const harvestUnits = 15;
    const count = potato ? plan.processedPerHarvest : 0;
    return '<div class="process"><h3>Förädling mot råförsäljning</h3>' +
      '<p class="table-note">' + (potato ? 'Förberäknade lägen 0, 50 och 100 %. 50 % av 20 skördade enheter är 10.' : 'Förädlingsexemplet är byggt för Potato. Välj Potato för att växla andel.') + '</p>' +
      '<div class="process-row"><label>Andel per skörd <input id="process-range" type="range" min="0" max="100" step="50" value="' + (potato ? state.processPercent : 0) + '"' + (potato ? '' : ' disabled') + '></label>' +
      '<label>Antal <input id="process-count" type="number" min="0" max="' + harvestUnits + '" step="1" value="' + count + '"' + (potato ? '' : ' disabled') + '></label>' +
      '<span>' + (potato ? count + ' av ' + harvestUnits + ' förädlas, ' + (harvestUnits - count) + ' säljs råa' : '—') + '</span></div>' +
      (potato ? '<p class="facts"><span>Maskiner: <b>1 Preserves Jar</b></span><span>Kö: <b>' + (plan.unfinishedProcessed || 0) + ' ofärdiga</b></span><span>Mer vinst mot rått: <b>' + gold(plan.extraProfitVsRaw) + '</b></span><span>Sista betalningsdag: <b>' + (plan.completionDay || '—') + '</b></span></p>' : '') +
      '</div>';
  }

  function detailHtml() {
    if (!state.selected) return '<section class="panel detail"><p class="detail-empty">Välj en gröda i tabellen. Potato öppnar förädlingsflödet.</p></section>';
    const plan = activePlan();
    const crop = cropByName(state.selected);
    if (!plan) return '';
    return '<section class="panel detail"><div class="detail-head"><h2>' + state.selected + '</h2><button type="button" class="ghost" data-close-detail>Stäng</button></div>' +
      (crop.skipReason ? '<p class="skip">' + crop.skipReason + '</p>' : '') +
      '<div class="kpis">' +
      '<div><small>Investering</small><b>' + gold(plan.cost) + '</b></div>' +
      '<div><small>Inbetalningar</small><b>' + gold(plan.revenue) + '</b></div>' +
      '<div><small>Kassaflöde i perioden</small><b>' + signed(plan.cash) + '</b></div>' +
      '<div><small>Saldo dag 28</small><b>' + gold(plan.periodEndBalance) + '</b></div>' +
      '<div class="later-box"><small>Väntande betalningar efter våren</small><b>' + gold(plan.paidLater) + '</b></div>' +
      '<div><small>Slutvinst / ROI</small><b>' + signed(plan.projectedProfit) + ' · ' + pct(plan.roi) + '</b></div>' +
      '</div>' + processHtml(plan) +
      (layout === 'b3' ? '' : chartSvg(plan) + calendarHtml(plan)) +
      '<p class="work">Arbetsdagar: <b>' + (plan.workDays || 0) + '</b> · åtgärder: <b>' + (plan.actionCount || 0) + '</b></p></section>';
  }

  function timelineHtml() {
    const plan = activePlan();
    if (!state.selected || !plan) return '<section class="panel timeline"><p class="detail-empty">Välj en gröda för att synka tidslinjen.</p></section>';
    const views = [['chart', 'Saldokurva'], ['farm', 'Odlingskalender'], ['prod', 'Produktionskalender']];
    let body = '';
    if (state.view === 'chart') body = chartSvg(plan);
    else {
      state.cal = state.view;
      body = calendarHtml(plan);
    }
    return '<section class="panel timeline"><div class="timeline-head"><h2>Tidslinje · ' + state.selected + '</h2><div class="view-tabs">' +
      views.map(([id, label]) => '<button type="button" data-view="' + id + '" aria-pressed="' + (state.view === id) + '">' + label + '</button>').join('') +
      '</div></div>' + body +
      '<p class="work">Väntetid syns i kalendern. Arbetsdagar: <b>' + (plan.workDays || 0) + '</b>. Kassaflöde i perioden: <b>' + signed(plan.cash) + '</b>.</p></section>';
  }

  function render() {
    const root = document.getElementById('app');
    let html = headerHtml() + '<main class="shell">';
    if (layout === 'b1') {
      html += '<div class="settings-row">' + settingsHtml() + '</div>' + recsHtml() + tableHtml();
    } else if (layout === 'b2') {
      html += recsHtml() + '<div class="workspace' + (state.settingsOpen ? '' : ' settings-collapsed') + '">' +
        '<div>' + '<button type="button" class="icon-btn side-toggle" data-toggle-settings>' + (state.settingsOpen ? 'Fäll ihop inställningar' : 'Visa') + '</button>' + settingsHtml() + '</div>' +
        tableHtml() + (useOverlay() ? '' : '<div class="detail-pane">' + detailHtml() + '</div>') + '</div>';
    } else {
      html += '<div class="settings-row">' + settingsHtml() + '</div>' + recsHtml() + tableHtml() +
        (useOverlay() ? '' : '<div class="detail-pane">' + detailHtml() + '</div>') + timelineHtml();
    }
    html += '</main>';
    if (useOverlay()) html += '<div class="mobile-detail' + (state.mobileDetail ? ' open' : '') + '"><div>' + detailHtml() + '</div></div>';
    root.innerHTML = html;
    bind();
  }

  function setProcessFromPercent(percent) {
    const snapped = percent >= 75 ? 100 : percent >= 25 ? 50 : 0;
    state.processPercent = snapped;
    const plan = data.potatoPlans[String(snapped)];
    state.processCount = plan.processedPerHarvest;
  }

  function setProcessFromCount(count) {
    const n = Math.max(0, Math.min(15, Math.round(Number(count) || 0)));
    if (n <= 3) setProcessFromPercent(0);
    else if (n <= 11) setProcessFromPercent(50);
    else setProcessFromPercent(100);
    state.processCount = data.potatoPlans[String(state.processPercent)].processedPerHarvest;
  }

  function bind() {
    document.querySelectorAll('[data-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.sort;
        if (state.sortKey === key) state.sortDir *= -1;
        else { state.sortKey = key; state.sortDir = key === 'name' || key === 'constraint' ? 1 : -1; }
        render();
      });
    });
    document.querySelectorAll('[data-crop]').forEach((row) => {
      const open = () => {
        state.selected = row.dataset.crop;
        if (state.selected !== 'Potato') setProcessFromPercent(0);
        state.mobileDetail = useOverlay();
        render();
        const again = document.querySelector('tr[data-crop="' + state.selected + '"]');
        if (again) again.scrollIntoView({block: 'nearest'});
      };
      row.addEventListener('click', open);
      row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    const range = document.getElementById('process-range');
    const count = document.getElementById('process-count');
    if (range) range.addEventListener('input', () => { setProcessFromPercent(Number(range.value)); render(); });
    if (count) count.addEventListener('change', () => { setProcessFromCount(count.value); render(); });
    document.querySelectorAll('[data-cal]').forEach((btn) => btn.addEventListener('click', () => { state.cal = btn.dataset.cal; render(); }));
    document.querySelectorAll('[data-view]').forEach((btn) => btn.addEventListener('click', () => { state.view = btn.dataset.view; render(); }));
    document.querySelectorAll('[data-close-detail]').forEach((btn) => btn.addEventListener('click', () => { state.mobileDetail = false; if (layout !== 'b2') state.selected = layout === 'b3' ? state.selected : null; render(); }));
    const toggle = document.querySelector('[data-toggle-settings]');
    if (toggle) toggle.addEventListener('click', () => { state.settingsOpen = !state.settingsOpen; render(); });
  }

  render();
})();

const Economy = window.CropEconomy;
const Ledger = window.CropLedger;
const Artisan = window.CropArtisan;
const crops = Economy.crops;
const sourceDefs = Economy.sourceDefs;
const groups = [
  {code: 'S', name: 'Spring', icon: '🌷', members: 'Parsnip|Green Bean|Cauliflower|Potato|Garlic|Kale|Rhubarb|Strawberry|Blue Jazz|Tulip|Unmilled Rice|Ancient Fruit|Cactus Fruit|Fiber|Coffee Bean|Mixed Seeds|Spring Seeds|Carrot|Qi Fruit|Tea Leaves'},
  {code: 'U', name: 'Summer', icon: '☀️', members: 'Blueberry|Corn|Hot Pepper|Radish|Red Cabbage|Starfruit|Melon|Poppy|Hops|Sunflower|Wheat|Tomato|Summer Spangle|Ancient Fruit|Cactus Fruit|Pineapple|Taro Root|Fiber|Coffee Bean|Mixed Seeds|Summer Seeds|Qi Fruit|Tea Leaves|Summer Squash'},
  {code: 'F', name: 'Fall', icon: '🍂', members: 'Corn|Sunflower|Wheat|Amaranth|Artichoke|Beet|Bok Choy|Cranberry|Eggplant|Fairy Rose|Grape|Pumpkin|Yam|Ancient Fruit|Cactus Fruit|Fiber|Mixed Seeds|Fall Seeds|Broccoli|Qi Fruit|Sweet Gem Berry|Tea Leaves'},
  {code: 'W', name: 'Special', icon: '❄️', members: 'Winter Seeds|Powdermelon'}
];
const seasonNames = {S: 'Spring', U: 'Summer', F: 'Fall', W: 'Winter'}, seasonIcons = {S: '🌷', U: '☀️', F: '🍂', W: '❄️'};
const PROFILE_KEY = 'stardew-seed-planner-profile';
const state = Object.assign(Economy.defaultProfile(), {
  sort: {all: {key: 'daily', dir: -1}},
  artisanMachine: 'preservesJar', artisanMachines: 1, artisanSale: 'direct',
  artisanCask: 'gold', artisanReinvest: 'off', processByCrop: {}
});
function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
    if (saved) {
      Object.assign(state, Economy.normalizeProfile(saved));
      if (saved.artisanMachine) state.artisanMachine = saved.artisanMachine;
      if (saved.artisanMachines) state.artisanMachines = saved.artisanMachines;
      if (saved.artisanSale) state.artisanSale = saved.artisanSale;
      if (saved.artisanCask) state.artisanCask = saved.artisanCask;
      if (saved.artisanReinvest) state.artisanReinvest = saved.artisanReinvest;
      if (saved.processByCrop && typeof saved.processByCrop === 'object') state.processByCrop = saved.processByCrop;
    }
  } catch (err) { /* lokal profil är valfri */ }
}
function saveProfile() {
  const copy = Economy.normalizeProfile(state);
  copy.artisanMachine = state.artisanMachine;
  copy.artisanMachines = state.artisanMachines;
  copy.artisanSale = state.artisanSale;
  copy.artisanCask = state.artisanCask;
  copy.artisanReinvest = state.artisanReinvest;
  copy.processByCrop = state.processByCrop;
  localStorage.setItem(PROFILE_KEY, JSON.stringify(copy));
}
loadProfile();
const fmt = new Intl.NumberFormat('sv-SE', {maximumFractionDigits: 2});
const gold = n => n == null ? '—' : fmt.format(n) + 'g';
const pct = n => n == null ? '—' : fmt.format(n) + '%';
const columns = [['name', 'Crop'], ['seasons', 'Season'], ['growth', 'Growth Time'], ['seed', 'Seed Price'], ['normal', 'Normal Price'], ['gold', 'Gold Price · källa'], ['goldGame', 'Gold Price · spel'], ['feature', 'Features'], ['sources', 'Anskaffningsplats'], ['plants', 'Plantor'], ['constraint', 'Begränsning'], ['moneyLeft', 'Kvar'], ['harvests', 'Harvests'], ['units', 'Skörd totalt'], ['roi', 'Prognos ROI'], ['cash', 'Periodens kassaflöde'], ['daily', 'Kassaflöde / dag'], ['action', 'Action']];
function processPref(name, units) {
  const saved = state.processByCrop[name] || {percent: 0, count: 0};
  const count = saved.count != null ? Math.max(0, Math.min(units, saved.count)) : Artisan.countFromPercent(units, saved.percent || 0);
  return {percent: Artisan.percentFromCount(units, count), count};
}
function harvestUnits(r) {
  return Artisan.physicalUnits((r.plants || 0) * (r.yieldCount || 1));
}
function calcOpts(group, outcome, cropName) {
  const units = cropName ? Artisan.physicalUnits((state.plants || 0) * ((crops.find(c => c.name === cropName) || {}).yieldCount || 1)) : 0;
  const pref = cropName ? processPref(cropName, units) : {percent: 0, count: 0};
  return {
    group, day: state.day, period: state.period, plants: state.plants, desired: state.plants,
    quality: state.qualityMode === 'manual' ? state.quality : 0, qualityMode: state.qualityMode,
    source: state.source, outcome: outcome || 'base', capital: state.capital, maxTiles: state.maxTiles,
    year: state.year, farming: state.farming, farmingBuff: state.farmingBuff, foraging: state.foraging,
    profession5: state.profession5, profession10: state.profession10, professionForage10: state.professionForage10,
    fertilizer: state.fertilizer, fertilizerOwned: state.fertilizerOwned, location: state.location, horizonDays: state.horizonDays,
    seedInventory: state.seedInventory, sellMethod: state.sellMethod, reinvest: state.reinvest,
    processCount: pref.count, processPercent: pref.percent, artisanMachine: state.artisanMachine,
    artisanMachines: state.artisanMachines, artisanSale: state.artisanSale, artisanCask: state.artisanCask
  };
}
function showSeedInventoryField() {
  return state.source === 'reward' || state.source === 'egg' || state.source === 'all';
}
function calculate(c, group) {
  return Ledger.planScenario(c, calcOpts(group, 'base', c.name));
}
function constraintLabel(value) {
  return value === 'tiles' ? 'Rutor' : value === 'capital' ? 'Kapital' : value === 'inventory' ? 'Frölager' : value === 'desired' ? 'Önskat antal' : '—';
}
const $ = id => document.getElementById(id);
$('day').innerHTML = Array.from({length: 28}, (_, i) => '<option value="' + (i + 1) + '">' + (i + 1) + '</option>').join('');
$('tabs').innerHTML = [{code: 'all', name: 'Alla', icon: '🌱'}, ...groups].map(g => '<button class="tab" data-group="' + g.code + '" aria-pressed="' + (g.code === 'all') + '">' + g.icon + ' ' + g.name + '</button>').join('');
$('tabs').addEventListener('click', e => { let b = e.target.closest('button'); if (!b) return; state.group = b.dataset.group; for (let b of $('tabs').children) b.setAttribute('aria-pressed', String(b.dataset.group === state.group)); render() });
$('day').onchange = e => { state.day = +e.target.value; render() };
$('period').onchange = e => { state.period = e.target.value; render() };
$('query').oninput = e => { state.query = e.target.value.toLowerCase().trim(); render() };
$('source').innerHTML = '<option value="all">Alla anskaffningsplatser</option>' + Object.entries(sourceDefs).map(([id, s]) => '<option value="' + id + '">' + s.label + '</option>').join('');
$('source').onchange = e => { state.source = e.target.value; $('seed-inventory-field').hidden = !showSeedInventoryField(); render() };
function updatePlants() { const n = Number($('plants').value); if (!Number.isFinite(n) || n < 1 || n > 1000000 || !Number.isInteger(n)) return; state.plants = n; render() }
$('plants').addEventListener('input', updatePlants);
$('plants').addEventListener('change', () => { $('plants').value = state.plants });
function optionalInt(id, key, min) {
  const raw = $(id).value;
  if (raw === '') { state[key] = null; render(); return; }
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || !Number.isInteger(n)) return;
  state[key] = n; render();
}
$('capital').addEventListener('input', () => optionalInt('capital', 'capital', 0));
$('tiles').addEventListener('input', () => optionalInt('tiles', 'maxTiles', 1));
$('seed-inventory').addEventListener('input', () => optionalInt('seed-inventory', 'seedInventory', 0));
$('horizon').addEventListener('input', () => optionalInt('horizon', 'horizonDays', 1));
function setQuality(value) { if (value === '') return; let n = Number(value); if (!Number.isFinite(n) || n < 0 || n > 100 || !Number.isInteger(n)) return; state.quality = n; $('quality').value = n; $('quality-number').value = n; render() }
$('quality').oninput = e => setQuality(e.target.value);
$('quality-number').oninput = e => setQuality(e.target.value);
$('quality-number').onchange = () => { $('quality-number').value = state.quality };
$('quality-mode').onchange = e => { state.qualityMode = e.target.value; render() };
$('location').onchange = e => { state.location = e.target.value; render() };
$('year').onchange = e => { state.year = +e.target.value; render() };
$('farming').oninput = e => { const n = +e.target.value; if (n >= 0 && n <= 10) { state.farming = n; render() } };
$('farming-buff').oninput = e => { const n = +e.target.value; if (n >= 0 && n <= 4) { state.farmingBuff = n; render() } };
$('foraging').oninput = e => { const n = +e.target.value; if (n >= 0 && n <= 10) { state.foraging = n; render() } };
$('profession5').onchange = e => { state.profession5 = e.target.value; render() };
$('profession10').onchange = e => { state.profession10 = e.target.value; render() };
$('botanist').onchange = e => { state.professionForage10 = e.target.value; render() };
$('fertilizer').innerHTML = Object.entries(Economy.fertilizerDefs).map(([id, def]) => '<option value="' + id + '">' + def.label + '</option>').join('');
$('fertilizer').onchange = e => { state.fertilizer = e.target.value; render() };
$('fertilizer-owned').onchange = e => { state.fertilizerOwned = e.target.value === 'yes'; render() };
$('sell-method').onchange = e => { state.sellMethod = e.target.value; render() };
$('reinvest').onchange = e => { state.reinvest = e.target.value !== 'off'; render() };
$('artisan-machine').onchange = e => { state.artisanMachine = e.target.value; render(); refreshOpenDetail() };
$('artisan-count').oninput = e => { const n = +e.target.value; if (Number.isInteger(n) && n >= 1 && n <= 500) { state.artisanMachines = n; render(); refreshOpenDetail() } };
$('artisan-sale').onchange = e => { state.artisanSale = e.target.value; render(); refreshOpenDetail() };
$('artisan-cask').onchange = e => { state.artisanCask = e.target.value; render(); refreshOpenDetail() };
$('artisan-reinvest').onchange = e => { state.artisanReinvest = e.target.value; render(); refreshOpenDetail() };
$('reset-profile').onclick = () => { Object.assign(state, Economy.defaultProfile(), {artisanMachine: 'preservesJar', artisanMachines: 1, artisanSale: 'direct', artisanCask: 'gold', artisanReinvest: 'off', processByCrop: {}}); localStorage.removeItem(PROFILE_KEY); syncControls(); render() };
function syncControls() {
  $('day').value = state.day;
  $('period').value = state.period;
  $('query').value = state.query;
  $('source').value = state.source;
  $('plants').value = state.plants;
  $('capital').value = state.capital == null ? '' : state.capital;
  $('tiles').value = state.maxTiles == null ? '' : state.maxTiles;
  $('seed-inventory').value = state.seedInventory == null ? '' : state.seedInventory;
  $('seed-inventory-field').hidden = !showSeedInventoryField();
  $('horizon').value = state.horizonDays == null ? '' : state.horizonDays;
  $('quality-mode').value = state.qualityMode;
  $('quality').value = state.quality;
  $('quality-number').value = state.quality;
  $('location').value = state.location;
  $('year').value = state.year;
  $('farming').value = state.farming;
  $('farming-buff').value = state.farmingBuff;
  $('foraging').value = state.foraging;
  $('profession5').value = state.profession5;
  $('profession10').value = state.profession10;
  $('botanist').value = state.professionForage10;
  $('fertilizer').value = state.fertilizer;
  $('fertilizer-owned').value = state.fertilizerOwned ? 'yes' : 'no';
  $('sell-method').value = state.sellMethod === 'shipping' ? 'shipping' : 'direct';
  $('reinvest').value = state.reinvest === false ? 'off' : 'on';
  $('artisan-machine').value = state.artisanMachine;
  $('artisan-count').value = state.artisanMachines;
  $('artisan-sale').value = state.artisanSale;
  $('artisan-cask').value = state.artisanCask;
  $('artisan-reinvest').value = state.artisanReinvest;
  for (let b of $('tabs').children) b.setAttribute('aria-pressed', String(b.dataset.group === state.group));
}
const sortValue = (r, k) => k === 'growth' ? (r.growthDays || r.growth || null) : k === 'sources' ? r.sources.map(s => sourceDefs[s].short).join(', ') : r[k];
function sourceBadges(r) {
  const all = r.sources; const ordered = state.source !== 'all' && all.includes(state.source) ? [state.source, ...all.filter(s => s !== state.source)] : all;
  return '<div class="source-list" title="' + all.map(s => sourceDefs[s].label).join(' • ').replaceAll('"', '&quot;') + '">' + ordered.slice(0, 3).map(s => '<span class="source-tag' + (state.source === s ? ' active' : '') + '">' + sourceDefs[s].short + '</span>').join('') + (all.length > 3 ? '<span class="source-more">+' + (all.length - 3) + '</span>' : '') + '</div>';
}
function sortRows(rows, sort) { return [...rows].sort((a, b) => { let x = sortValue(a, sort.key), y = sortValue(b, sort.key); if (x == null) return y == null ? 0 : 1; if (y == null) return -1; let d = typeof x === 'number' ? x - y : String(x).localeCompare(String(y)); return d * sort.dir || a.name.localeCompare(b.name) }) }
function shopLabel(r) {
  if (r.costKind === 'free') return 'Gratis lager';
  if (r.costKind === 'unknown' || !r.shop) return 'Okänt pris';
  return sourceDefs[r.shop] ? sourceDefs[r.shop].short : r.shop;
}
const machineNames = {preservesJar: 'Preserves Jar', keg: 'Keg', dehydrator: 'Dehydrator', cask: 'Cask'};
function missingRecipe(r) {
  return r.harvests && processPref(r.name, harvestUnits(r)).count > 0 && !Artisan.machinesFor(r.name).includes(state.artisanMachine);
}
function valueCell(r, k) {
  if (k === 'name') return '<div class="crop-name"><span class="crop-icon">' + r.icon + '</span>' + r.name + (missingRecipe(r) ? '<small class="skip-reason">Säljs rå: inget recept i ' + (machineNames[state.artisanMachine] || state.artisanMachine) + '.</small>' : '') + (r.harvests ? (r.cashShortfall ? '<small class="skip-reason">' + r.cashShortfall + '</small>' : '') : '<small class="skip-reason">' + (r.skipReason || '') + '</small>') + '</div>';
  if (k === 'seasons') return '<span class="season-icons" title="' + [...r.seasons].map(s => seasonNames[s]).join(', ') + '" aria-label="' + [...r.seasons].map(s => seasonNames[s]).join(', ') + '">' + [...r.seasons].map(s => seasonIcons[s]).join('') + '</span>';
  if (k === 'sources') return sourceBadges(r);
  if (k === 'units') return fmt.format(r.units);
  if (k === 'feature') return '<span class="feature">' + r.feature + '</span>';
  if (k === 'action') return '<button class="detail-btn" data-name="' + r.name + '" data-season="' + r.group + '">Detail</button>';
  if (k === 'harvests') return r.harvests;
  if (k === 'roi') return pct(r.roi);
  if (k === 'seed') return r.costKind === 'unknown' ? '—' : gold(r.seed);
  if (k === 'plants') return fmt.format(r.plants) + (r.suggestedPlants > r.plants ? ' / ' + fmt.format(r.suggestedPlants) : '');
  if (k === 'constraint') return constraintLabel(r.constraint);
  if (k === 'moneyLeft') return gold(r.moneyLeft);
  if (k === 'growth') return r.growthDays ? (r.growthDays + ' d' + (r.regrow ? ' <span style="color:#816d4c">+' + r.regrow + ' d</span>' : '')) : '?';
  return gold(r[k]);
}
let lastRows = [];
function render() {
  let all = [];
  const indoor = state.location !== 'farm';
  const calendar = state.group === 'all' ? 'S' : state.group;
  const sections = indoor
    ? [{code: calendar, name: state.location === 'greenhouse' ? 'Greenhouse' : 'Ginger Island', icon: state.location === 'greenhouse' ? '🏡' : '🏝️', members: [...new Set(groups.flatMap(g => g.members.split('|')))].join('|')}]
    : groups.filter(g => state.group === 'all' || state.group === g.code);
  let tables = sections.map(g => {
    let rows = g.members.split('|').map(name => crops.find(c => c.name === name)).filter(c => c && c.name.toLowerCase().includes(state.query) && (state.source === 'all' || c.sources.includes(state.source))).map(c => calculate(c, indoor ? calendar : g.code)); all.push(...rows);
    const sort = state.sort[g.code] || state.sort.all;
    const head = columns.map(([key, label]) => '<th scope="col" class="' + (key === 'gold' ? 'price-reference' : '') + '" aria-sort="' + (sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none') + '"><button data-sort="' + key + '" data-season="' + g.code + '">' + label + '<span class="sort">' + (sort.key === key ? (sort.dir === 1 ? '▲' : '▼') : '↕') + '</span></button></th>').join('');
    const body = sortRows(rows, sort).map(r => '<tr>' + columns.map(([k]) => { let classes = (['seed', 'normal', 'gold', 'goldGame', 'plants', 'moneyLeft', 'harvests', 'units', 'roi', 'cash', 'daily'].includes(k) ? 'num ' : '') + (['roi', 'cash', 'daily'].includes(k) ? 'calculated ' : '') + (typeof r[k] === 'number' && r[k] < 0 ? 'negative ' : '') + (k === 'gold' ? 'price-reference ' : k === 'goldGame' ? 'price-gold ' : '') + (r[k] == null || (k === 'seed' && r.costKind === 'unknown') ? 'unavailable' : ''); return '<td class="' + classes + '">' + valueCell(r, k) + '</td>' }).join('') + '</tr>').join('');
    return '<section class="section"><h2 class="season-title">' + g.icon + ' ' + g.name + ' <small>' + rows.length + ' grödor</small></h2><div class="tablewrap"><table><thead><tr>' + head + '</tr></thead><tbody>' + body + (body ? '' : '<tr><td class="empty" colspan="' + columns.length + '">Inga matchande grödor.</td></tr>') + '</tbody></table></div></section>'
  });
  lastRows = all; $('tables').innerHTML = tables.join('');
  const splitGold = state.plants * state.quality / 100;
  $('quality-split').textContent = fmt.format(state.plants - splitGold) + ' normal · ' + fmt.format(splitGold) + ' gold per ' + fmt.format(state.plants) + ' produkter';
  $('normal-segment').style.width = (100 - state.quality) + '%'; $('gold-segment').style.width = state.quality + '%';
  $('plants-label').textContent = 'önskat ' + fmt.format(state.plants);
  $('price-mode').textContent = state.qualityMode === 'auto' ? 'Förväntad kvalitet' : state.qualityMode === 'normal' || !state.quality ? 'Normal Price' : ((100 - state.quality) + '% Normal · ' + state.quality + '% Gold');
  $('plan-label').textContent = (state.capital == null ? 'kapital fritt' : fmt.format(state.capital) + ' g') + ' · ' + (state.maxTiles == null ? 'rutor fria' : state.maxTiles + ' rutor') + ' · ' + (state.location === 'farm' ? 'Farm' : state.location === 'greenhouse' ? 'Greenhouse' : 'Ginger Island');
  $('quality-manual').hidden = state.qualityMode !== 'manual';
  $('profession5-field').hidden = state.farming < 5;
  $('profession10-field').hidden = state.farming < 10;
  $('botanist-field').hidden = state.foraging < 10;
  $('horizon-field').hidden = state.location === 'farm';
  const fertNote = Ledger.fertilizerNote({fertilizer: state.fertilizer, fertilizerOwned: state.fertilizerOwned, year: state.year, group: state.group === 'all' ? 'S' : state.group, day: state.day}, all);
  $('fertilizer-note').textContent = fertNote || 'En gödseltyp per ruta.';
  for (const node of document.querySelectorAll('.season-data')) node.classList.toggle('active', state.group === node.dataset.code);
  $('days-label').textContent = state.horizonDays ? state.horizonDays + ' dagars horisont' : state.period === 'season' ? (29 - state.day) + ' dagar kvar' : state.period === 'first' ? 'första skörden' : 'flera växtsäsonger';
  $('count').textContent = new Set(all.map(r => r.name)).size + ' unika grödor';
  saveProfile();
  $('leaders').innerHTML = [['roi', 'HÖGST PROGNOSTISERAD ROI', pct], ['cash', 'HÖGST KASSAFLÖDE', gold], ['daily', 'HÖGST KASSAFLÖDE / DAG', n => n == null ? '—' : gold(n) + '/d']].map(([key, title, formatter]) => {
    let ranked = all.filter(r => r[key] != null && r.harvests > 0 && r.plants > 0).sort((a, b) => b[key] - a[key] || a.name.localeCompare(b.name)); let winner = ranked[0];
    return '<article class="card"><small>' + title + '</small><h2>' + (winner ? winner.icon + ' ' + winner.name : '—') + '</h2><div class="metric">' + formatter(winner?.[key]) + '</div><p>' + (winner ? seasonIcons[winner.group] + ' ' + seasonNames[winner.group] + ' · ' + winner.harvests + ' skördar' : 'Inget tillgängligt resultat') + '</p></article>'
  }).join('');
}
function cashChart(series, startingCapital) {
  const points = [{day: series[0] ? series[0].day : 1, balance: startingCapital}].concat(series || []);
  if (points.length < 2 || points.some(p => p.balance == null)) return '<p>Saldokurva saknas när kostnaden är okänd.</p>';
  const width = 640, height = 140, pad = 18;
  const days = points.map(p => p.day);
  const bals = points.map(p => p.balance);
  const minD = Math.min(...days), maxD = Math.max(...days);
  const minB = Math.min(0, ...bals), maxB = Math.max(...bals, 1);
  const x = d => pad + (maxD === minD ? 0 : (d - minD) / (maxD - minD) * (width - pad * 2));
  const y = b => height - pad - (b - minB) / (maxB - minB) * (height - pad * 2);
  const line = points.map(p => x(p.day) + ',' + y(p.balance)).join(' ');
  const marks = (series || []).filter(p => p.inflow || p.outflow).map(p => '<circle cx="' + x(p.day) + '" cy="' + y(p.balance) + '" r="3" fill="' + (p.inflow ? '#376539' : '#8a4b32') + '"><title>Dag ' + p.day + ': in ' + gold(p.inflow) + ', ut ' + gold(p.outflow) + ', saldo ' + gold(p.balance) + '</title></circle>').join('');
  return '<h3>Saldokurva</h3><svg class="cash-chart" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Saldokurva med in- och utbetalningar"><polyline fill="none" stroke="#376539" stroke-width="2" points="' + line + '"></polyline>' + marks + '</svg>';
}
function workCalendar(events) {
  const rows = events.filter(e => ['plant', 'replant', 'harvest', 'sell', 'ship', 'payment', 'purchase', 'processStart', 'processFinish', 'pickup'].includes(e.eventType)).map(e => '<tr><td>' + e.day + '</td><td>' + e.eventType + '</td><td>' + (e.product || e.crop || '') + '</td><td>' + fmt.format(e.quantity) + '</td><td>' + gold(e.amount) + '</td></tr>').join('');
  return '<h3>Kalender för sådd, skörd och omplantering</h3><table class="work-calendar"><thead><tr><th>Dag</th><th>Händelse</th><th>Vara</th><th>Antal</th><th>Belopp</th></tr></thead><tbody>' + (rows || '<tr><td colspan="5">Inga arbetsdagar.</td></tr>') + '</tbody></table>';
}
function harvestQuality(r) {
  if (state.qualityMode === 'manual' && state.quality === 100 && r.goldGame != null) return 'gold';
  return 'normal';
}
function artisanHtml(r) {
  const units = harvestUnits(r);
  if (!r.harvests || !units) return '<div class="artisan-panel"><h3>Förädling</h3><p class="artisan-note">Ingen fysisk skörd att jämföra.</p></div>';
  const machines = Artisan.machinesFor(r.name);
  if (!machines.length) return '<div class="artisan-panel"><h3>Förädling</h3><p class="artisan-note">Ingen verifierad Preserves Jar-, Keg-, Dehydrator- eller Cask-produkt för den här grödan. Jämförelsen stannar vid rå försäljning.</p></div>';
  if (!machines.includes(state.artisanMachine)) return '<div class="artisan-panel"><h3>Förädling</h3><p class="artisan-note">Inget recept för ' + r.name + ' i ' + (machineNames[state.artisanMachine] || state.artisanMachine) + '. Hela skörden säljs rå. Välj en annan maskin ovanför tabellen: ' + machines.map(m => machineNames[m]).join(', ') + '.</p></div>';
  const machine = state.artisanMachine;
  const pref = processPref(r.name, units);
  const days = r.calendarDays && r.calendarDays.length ? r.calendarDays : [state.day];
  const quality = harvestQuality(r);
  const mixedQuality = state.qualityMode !== 'normal' && !(state.qualityMode === 'manual' && (state.quality === 0 || state.quality === 100));
  const harvests = days.map((harvestDay, index) => Artisan.compareHarvest({
    scenarioId: r.name + '-' + r.group + '-' + index, crop: r.name, units, guaranteedUnits: units,
    count: pref.count, machine, machineCount: state.artisanMachines, harvestDay,
    saleMode: state.artisanSale, quality, profession5: state.profession5, profession10: state.profession10,
    farming: state.farming, fertilizer: state.fertilizer, caskQuality: state.artisanCask
  }));
  const result = harvests[0];
  const sum = key => harvests.reduce((total, item) => total + (item[key] || 0), 0);
  const ledgerPays = (r.events || []).filter(e => e.eventType === 'payment');
  const lastPaymentDay = ledgerPays.length ? Math.max(...ledgerPays.map(e => e.day)) : result.lastPaymentDay;
  const machineDays = r.machineDays || 0;
  const nextPlantDay = days.length > 1 ? days[1] : (r.regrow ? days[0] + r.regrow : days[0]);
  const seedCost = r.regrow ? 0 : (r.costKind === 'purchase' && r.seed != null ? r.plants * r.seed : 0);
  const rawPlan = Ledger.planScenario(crops.find(c => c.name === r.name), Object.assign(calcOpts(r.group, 'base', r.name), {processCount: 0, processPercent: 0}));
  const extraNet = Ledger.extraProfit(r, rawPlan);
  const buyState = cash => cash == null ? 'okänd kassa' : cash >= seedCost ? 'kan köpa' : 'saknar mottagen kassa';
  const rawCash = rawPlan.startingCapital == null ? Infinity : Ledger.balanceOnDay(rawPlan.events, rawPlan.startingCapital, nextPlantDay);
  const processedCash = r.startingCapital == null ? Infinity : Ledger.balanceOnDay(r.events || [], r.startingCapital, nextPlantDay);
  const calendarEvents = (r.events || []).filter(e => ['processStart', 'caskStart', 'processFinish', 'pickup', 'payment', 'sell', 'ship'].includes(e.eventType));
  const calendar = calendarEvents.slice(0, 24).map(e => '<li>Dag ' + e.day + ': ' + e.eventType + (e.product ? ' · ' + e.product : ' · rå') + ' · ' + fmt.format(e.quantity) + (e.amount ? ' · ' + gold(e.amount) : '') + '</li>').join('');
  const reinvestOn = state.reinvest !== false && state.artisanReinvest === 'on';
  return '<div class="artisan-panel"><h3>Förädling mot rå försäljning</h3>'
    + '<p class="artisan-note">Andelen gäller varje skördetillfälle: ' + fmt.format(units) + ' fysiska enheter per skörd, ' + days.length + ' skördar. Tabell, kort, graf och kalender läser samma ledgerhändelser. Ledger är den enda kassan.</p>'
    + '<div class="artisan-controls"><div class="field"><label for="process-percent">ANDEL %</label><div class="quality-control"><input id="process-percent" type="range" min="0" max="100" step="1" value="' + pref.percent + '"><input id="process-count" type="number" min="0" max="' + units + '" step="1" value="' + pref.count + '"></div></div></div>'
    + '<p class="artisan-note" id="process-split">' + result.roundingNote + ' Förädla ' + fmt.format(result.processedUnits) + ', sälj ' + fmt.format(result.rawUnits) + ' råa per skörd. ' + result.incompleteNote + '</p>'
    + (mixedQuality ? '<p class="artisan-note">Blandad eller automatisk kvalitet är inte fysiska bråkdelar. Förädlingen räknar garanterade enheter som normal kvalitet.</p>' : '')
    + (quality === 'gold' ? '<p class="artisan-note">Guldkvalitet höjer råpriset. Maskinprodukten använder baspris, inte insatsens stjärna.</p>' : '')
    + '<dl>'
    + [['Maskin', (machine === 'cask' ? 'Keg × ' + state.artisanMachines + ' → ' : '') + machineNames[machine] + ' × ' + state.artisanMachines], ['Produkt', result.product || '—'], ['Rå intäkt, samma skördar', gold(sum('rawOnlyRevenue'))], ['Scenariointäkt', gold(r.revenue)], ['Merintäkt', gold((r.revenue || 0) - (rawPlan.revenue || 0))], ['Extra nettovinst', gold(extraNet)], ['Fördröjd likviditet', (lastPaymentDay - result.rawPaymentDay) + ' dagar'], ['Vinst per maskindag', machineDays && extraNet != null ? gold(extraNet / machineDays) : '—'], ['Första betalning, rå', 'dag ' + result.rawPaymentDay], ['Sista betalning, scenario', 'dag ' + lastPaymentDay], ['Ledgerintäkt', gold(r.revenue)], ['Slutsaldo', gold(r.endingBalance)]].map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('')
    + '</dl>'
    + (r.unfinishedProcessed ? '<p class="artisan-note">Ofärdigt förädlingslager vid periodens slut: ' + fmt.format(r.unfinishedProcessed) + ' enheter. Maskinkön delas mellan skördar och fortsätter efter säsongsgränsen.</p>' : '')
    + '<p class="artisan-note">Gödsel påverkar skörden före maskinen, inte recept eller processtid. Jämförelsen mot rå försäljning använder samma skörd. Maskinantalet gäller hela scenariot, inte varje skörd för sig.</p>'
    + (reinvestOn
      ? '<p class="artisan-note">Återinvestering på, nästa köp dag ' + nextPlantDay + ' för ' + gold(seedCost) + '. Rå: ' + buyState(rawCash) + ' (' + gold(rawCash) + '). Förädlat: ' + buyState(processedCash) + ' (' + gold(processedCash) + '). Köp finansieras bara av redan mottagna betalningar.</p>'
      : '<p class="artisan-note">Återinvestering av. Nästa köp använder inte skördeintäkten. Utan återinvestering jämförs bara likviditeten: rå betalning dag ' + result.rawPaymentDay + ', förädlad första betalning dag ' + result.firstPaymentDay + '.</p>')
    + '<h3>Maskinkalender</h3><ol class="artisan-calendar">' + (calendar || '<li>Inga maskinhändelser.</li>') + '</ol>'
    + (calendarEvents.length > 24 ? '<p class="artisan-note">Visar de första 24 händelserna av ' + calendarEvents.length + '.</p>' : '')
    + '</div>';
}
function renderDetail(r) {
  const cropInfo = crops.find(c => c.name === r.name);
  const expectedEach = Economy.yieldPerHarvest(cropInfo, 'expected');
  const expectedUnits = r.unitsGuaranteed * (cropInfo.yieldCount ? expectedEach / cropInfo.yieldCount : 1);
  const expectedText = expectedUnits === r.unitsGuaranteed ? 'samma som basutfallet' : fmt.format(expectedUnits) + ' produkter, uppskattat utifrån faktisk skörd';
  const ownedText = r.ownedSeeds ? fmt.format(r.ownedSeeds) + ' frön i lager' : '—';
  const suggestedText = r.suggestedPlants > r.plants ? fmt.format(r.suggestedPlants) + ' (ej alla hinner/planeras)' : fmt.format(r.suggestedPlants || r.plants);
  const chartStart = r.startingCapital == null ? 0 : r.startingCapital;
  const views = r.views || Ledger.viewsFromEvents(r.events || [], chartStart, r.periodEnd);
  $('detail-body').innerHTML = '<h2 id="detail-title">' + r.icon + ' ' + r.name + '</h2><p>' + seasonNames[r.group] + ' · planteringsdag ' + (r.plantDay || state.day) + '</p><dl>' + [['Normal Price', gold(r.normal)], ['Gold Price (originalkälla)', gold(r.gold)], ['Gold Price (spel)', gold(r.goldGame)], ['Vald butik', shopLabel(r)], ['Fröpris', r.costKind === 'unknown' ? '—' : gold(r.seed)], ['Kostnadstyp', r.costKind === 'purchase' ? 'Köpta frön' : r.costKind === 'free' ? 'Gratis lager' : 'Okänt pris'], ['Befintligt frölager', ownedText], ['Önskat antal', fmt.format(r.desired || state.plants)], ['Föreslaget antal', suggestedText], ['Faktiskt planterat', fmt.format(r.plants)], ['Bindande begränsning', constraintLabel(r.constraint)], ['Första köpet', gold(r.initialCost)], ['Pengar kvar', gold(r.moneyLeft)], ['Investering', gold(r.cost)], ['Intäkter', gold(r.revenue)], ['Prognos för nettovinst', gold(r.projectedProfit)], ['Sista betalningsdag', r.completionDay ?? '—'], ['Prognos ROI', pct(r.roi)], ['Slutsaldo', gold(r.endingBalance)], ['Första återbetalningsdag', r.paybackDay == null ? '—' : r.paybackDay], ['Betalt inom perioden', gold(r.paidWithinPeriod)], ['Kommer senare', gold(r.paidLater)], ['Saldo vid periodens slut', gold(r.periodEndBalance)], ['Arbetsdagar', r.workDays], ['Antal åtgärder', r.actionCount], ['Växtdagar', r.growthDays || r.growth], ['Antal produkter per planta och skörd', r.yieldCount], ['Skördetillfällen per planta', r.harvests], ['Basutfall, garanterat', fmt.format(r.unitsGuaranteed)], ['Förväntat utfall', expectedText], ['Normal kvalitet', fmt.format(r.normalUnits)], ['Gold kvalitet', fmt.format(r.goldUnits)], ['Totala intäkter', gold(r.revenue)], ['Totala kostnader', gold(r.cost)], ['Periodens kassaflöde', gold(r.cash)], ['Kassaflöde / dag', r.daily == null ? '—' : gold(r.daily) + '/d'], ['Beräknade dagar', r.horizon]].map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('') + '</dl>' + (r.cashShortfall ? '<p class="cash-shortfall">' + r.cashShortfall + '</p>' : '') + cashChart(views.graph, chartStart) + workCalendar(r.events || []) + artisanHtml(r) + '<p>' + (r.harvests ? 'Skördar på dag ' + (r.calendarDays || r.dates.map(n => (r.plantDay || state.day) + n)).map(d => d > 28 ? ((d - 1) % 28 + 1) + ' (+' + Math.floor((d - 1) / 28) + ' säs.)' : d).join(', ') + '.' : (r.skipReason || 'Ingen definierad skörd under vald period.')) + '</p>' + (r.qualityEstimated ? '<p>Automatisk kvalitet är ett förväntat medelvärde, inte en garanterad drop.</p>' : '') + (r.name === 'Cactus Fruit' ? '<p>Endast under skyddade odlingsförhållanden.</p>' : r.name === 'Qi Fruit' ? '<p>Kräver ett särskilt uppdrag.</p>' : '') + (r.offerNote ? '<p>' + r.offerNote + '</p>' : '') + '<h3>Anskaffningsplatser</h3><div class="source-list">' + r.sources.map(s => '<span class="source-tag">' + sourceDefs[s].label + '</span>').join('') + '</div>' + (r.sourceNote ? '<p>' + r.sourceNote + '</p>' : '') + '<p><small>Tabellen visar garanterat basutfall. Extra slumpskörd ingår bara i det förväntade utfallet och planteras eller säljs inte som fysiska bråkdelar. Okänt pris räknas inte som gratis. Beloppen kommer från samma händelselista som grafen och kalendern.</small></p><p><a target="_blank" rel="noopener" href="https://stardewvalleywiki.com/' + encodeURIComponent(r.seedWiki) + '">Fröets källor på Wiki</a> · <a target="_blank" rel="noopener" href="https://stardewvalleywiki.com/' + encodeURIComponent(r.name.replaceAll(' ', '_')) + '">Grödan på Wiki</a></p>';
  $('detail').setAttribute('aria-labelledby', 'detail-title');
  $('detail-body').dataset.name = r.name;
  $('detail-body').dataset.season = r.group;
}
function refreshOpenDetail() {
  if (!$('detail').open) return;
  const name = $('detail-body').dataset.name;
  const season = $('detail-body').dataset.season;
  const r = lastRows.find(x => x.name === name && x.group === season);
  if (r) renderDetail(r);
}
function setProcess(name, units, count) {
  const n = Math.max(0, Math.min(units, Math.floor(Number(count) || 0)));
  state.processByCrop[name] = {count: n, percent: Artisan.percentFromCount(units, n)};
  saveProfile();
  render();
  refreshOpenDetail();
}
$('tables').onclick = e => {
  let sort = e.target.closest('[data-sort]'); if (sort) { let g = sort.dataset.season, k = sort.dataset.sort, old = state.sort[g] || state.sort.all; state.sort[g] = {key: k, dir: old.key === k ? -old.dir : ['name', 'seasons', 'feature', 'sources', 'action', 'growth', 'seed'].includes(k) ? 1 : -1}; render(); return }
  let btn = e.target.closest('[data-name]'); if (btn) {
    let r = lastRows.find(x => x.name === btn.dataset.name && x.group === btn.dataset.season); if (!r) return;
    renderDetail(r);
    $('detail').showModal();
  }
};
$('detail').addEventListener('change', e => {
  const name = $('detail-body').dataset.name;
  const season = $('detail-body').dataset.season;
  const r = lastRows.find(x => x.name === name && x.group === season); if (!r) return;
  const units = harvestUnits(r);
  if (e.target.id === 'process-percent') setProcess(name, units, Artisan.countFromPercent(units, e.target.value));
  if (e.target.id === 'process-count') setProcess(name, units, e.target.value);
});
$('close').onclick = () => $('detail').close();
$('detail').onclick = e => { if (e.target === $('detail')) $('detail').close() };
syncControls();
render();

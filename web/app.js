const Economy = window.CropEconomy;
const crops = Economy.crops;
const sourceDefs = Economy.sourceDefs;
const groups = [
  {code: 'S', name: 'Spring', icon: '🌷', members: 'Parsnip|Green Bean|Cauliflower|Potato|Garlic|Kale|Rhubarb|Strawberry|Blue Jazz|Tulip|Unmilled Rice|Ancient Fruit|Cactus Fruit|Fiber|Coffee Bean|Mixed Seeds|Spring Seeds|Carrot|Qi Fruit|Tea Leaves'},
  {code: 'U', name: 'Summer', icon: '☀️', members: 'Blueberry|Corn|Hot Pepper|Radish|Red Cabbage|Starfruit|Melon|Poppy|Hops|Sunflower|Wheat|Tomato|Summer Spangle|Ancient Fruit|Cactus Fruit|Pineapple|Taro Root|Fiber|Coffee Bean|Mixed Seeds|Summer Seeds|Qi Fruit|Tea Leaves|Summer Squash'},
  {code: 'F', name: 'Fall', icon: '🍂', members: 'Corn|Sunflower|Wheat|Amaranth|Artichoke|Beet|Bok Choy|Cranberry|Eggplant|Fairy Rose|Grape|Pumpkin|Yam|Ancient Fruit|Cactus Fruit|Fiber|Mixed Seeds|Fall Seeds|Broccoli|Qi Fruit|Sweet Gem Berry|Tea Leaves'},
  {code: 'W', name: 'Special', icon: '❄️', members: 'Winter Seeds|Powdermelon'}
];
const seasonNames = {S: 'Spring', U: 'Summer', F: 'Fall', W: 'Winter'}, seasonIcons = {S: '🌷', U: '☀️', F: '🍂', W: '❄️'};
const state = {group: 'all', day: 1, period: 'season', query: '', source: 'all', plants: 10, quality: 0, sort: {all: {key: 'daily', dir: -1}}};
const fmt = new Intl.NumberFormat('sv-SE', {maximumFractionDigits: 2});
const gold = n => n == null ? '—' : fmt.format(n) + 'g';
const pct = n => n == null ? '—' : fmt.format(n) + '%';
const columns = [['name', 'Crop'], ['seasons', 'Season'], ['growth', 'Growth Time'], ['seed', 'Seed Price'], ['normal', 'Normal Price'], ['gold', 'Gold Price · källa'], ['goldGame', 'Gold Price · spel'], ['feature', 'Features'], ['sources', 'Anskaffningsplats'], ['harvests', 'Harvests'], ['units', 'Skörd totalt'], ['roi', 'ROI'], ['cash', 'Cash Flow'], ['daily', 'Cash Flow / day'], ['action', 'Action']];
function calculate(c, group, day = state.day, period = state.period, plants = state.plants, quality = state.quality) {
  return Economy.calculate(c, {group, day, period, plants, quality, source: state.source, outcome: 'base'});
}
const $ = id => document.getElementById(id);
$('day').innerHTML = Array.from({length: 28}, (_, i) => '<option value="' + (i + 1) + '">' + (i + 1) + '</option>').join('');
$('tabs').innerHTML = [{code: 'all', name: 'Alla', icon: '🌱'}, ...groups].map(g => '<button class="tab" data-group="' + g.code + '" aria-pressed="' + (g.code === 'all') + '">' + g.icon + ' ' + g.name + '</button>').join('');
$('tabs').addEventListener('click', e => { let b = e.target.closest('button'); if (!b) return; state.group = b.dataset.group; for (let b of $('tabs').children) b.setAttribute('aria-pressed', String(b.dataset.group === state.group)); render() });
$('day').onchange = e => { state.day = +e.target.value; render() };
$('period').onchange = e => { state.period = e.target.value; render() };
$('query').oninput = e => { state.query = e.target.value.toLowerCase().trim(); render() };
$('source').innerHTML = '<option value="all">Alla anskaffningsplatser</option>' + Object.entries(sourceDefs).map(([id, s]) => '<option value="' + id + '">' + s.label + '</option>').join('');
$('source').onchange = e => { state.source = e.target.value; render() };
function updatePlants() { const n = Number($('plants').value); if (!Number.isFinite(n) || n < 1 || n > 1000000 || !Number.isInteger(n)) return; state.plants = n; render() }
$('plants').addEventListener('input', updatePlants);
$('plants').addEventListener('change', () => { $('plants').value = state.plants });
function setQuality(value) { if (value === '') return; let n = Number(value); if (!Number.isFinite(n) || n < 0 || n > 100 || !Number.isInteger(n)) return; state.quality = n; $('quality').value = n; $('quality-number').value = n; render() }
$('quality').oninput = e => setQuality(e.target.value);
$('quality-number').oninput = e => setQuality(e.target.value);
$('quality-number').onchange = () => { $('quality-number').value = state.quality };
const sortValue = (r, k) => k === 'growth' ? (r.growth || null) : k === 'sources' ? r.sources.map(s => sourceDefs[s].short).join(', ') : r[k];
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
function valueCell(r, k) {
  if (k === 'name') return '<div class="crop-name"><span class="crop-icon">' + r.icon + '</span>' + r.name + '</div>';
  if (k === 'seasons') return '<span class="season-icons" title="' + [...r.seasons].map(s => seasonNames[s]).join(', ') + '" aria-label="' + [...r.seasons].map(s => seasonNames[s]).join(', ') + '">' + [...r.seasons].map(s => seasonIcons[s]).join('') + '</span>';
  if (k === 'growth') return r.growth ? (r.growth + ' d' + (r.regrow ? ' <span style="color:#816d4c">+' + r.regrow + ' d</span>' : '')) : '?';
  if (k === 'sources') return sourceBadges(r);
  if (k === 'units') return fmt.format(r.units);
  if (k === 'feature') return '<span class="feature">' + r.feature + '</span>';
  if (k === 'action') return '<button class="detail-btn" data-name="' + r.name + '" data-season="' + r.group + '">Detail</button>';
  if (k === 'harvests') return r.harvests;
  if (k === 'roi') return pct(r.roi);
  if (k === 'seed') return r.costKind === 'unknown' ? '—' : gold(r.seed);
  return gold(r[k]);
}
let lastRows = [];
function render() {
  let all = [];
  let tables = groups.filter(g => state.group === 'all' || state.group === g.code).map(g => {
    let rows = g.members.split('|').map(name => crops.find(c => c.name === name)).filter(c => c.name.toLowerCase().includes(state.query) && (state.source === 'all' || c.sources.includes(state.source))).map(c => calculate(c, g.code)); all.push(...rows);
    const sort = state.sort[g.code] || state.sort.all;
    const head = columns.map(([key, label]) => '<th scope="col" class="' + (key === 'gold' ? 'price-reference' : '') + '" aria-sort="' + (sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none') + '"><button data-sort="' + key + '" data-season="' + g.code + '">' + label + '<span class="sort">' + (sort.key === key ? (sort.dir === 1 ? '▲' : '▼') : '↕') + '</span></button></th>').join('');
    const body = sortRows(rows, sort).map(r => '<tr>' + columns.map(([k]) => { let classes = (['seed', 'normal', 'gold', 'goldGame', 'harvests', 'units', 'roi', 'cash', 'daily'].includes(k) ? 'num ' : '') + (['roi', 'cash', 'daily'].includes(k) ? 'calculated ' : '') + (typeof r[k] === 'number' && r[k] < 0 ? 'negative ' : '') + (k === 'gold' ? 'price-reference ' : k === 'goldGame' ? 'price-gold ' : '') + (r[k] == null || (k === 'seed' && r.costKind === 'unknown') ? 'unavailable' : ''); return '<td class="' + classes + '">' + valueCell(r, k) + '</td>' }).join('') + '</tr>').join('');
    return '<section class="section"><h2 class="season-title">' + g.icon + ' ' + g.name + ' <small>' + rows.length + ' grödor</small></h2><div class="tablewrap"><table><thead><tr>' + head + '</tr></thead><tbody>' + body + (body ? '' : '<tr><td class="empty" colspan="' + columns.length + '">Inga matchande grödor.</td></tr>') + '</tbody></table></div></section>'
  });
  lastRows = all; $('tables').innerHTML = tables.join('');
  const splitGold = state.plants * state.quality / 100;
  $('quality-split').textContent = fmt.format(state.plants - splitGold) + ' normal · ' + fmt.format(splitGold) + ' gold per ' + fmt.format(state.plants) + ' produkter';
  $('normal-segment').style.width = (100 - state.quality) + '%'; $('gold-segment').style.width = state.quality + '%';
  $('plants-label').textContent = fmt.format(state.plants) + ' plantor';
  $('price-mode').textContent = state.quality ? ((100 - state.quality) + '% Normal · ' + state.quality + '% Gold') : 'Normal Price';
  for (const node of document.querySelectorAll('.season-data')) node.classList.toggle('active', state.group === node.dataset.code);
  $('days-label').textContent = state.period === 'season' ? (29 - state.day) + ' dagar kvar' : state.period === 'first' ? 'första skörden' : 'flera växtsäsonger';
  $('count').textContent = new Set(all.map(r => r.name)).size + ' unika grödor';
  $('leaders').innerHTML = [['roi', 'HÖGST ROI', pct], ['cash', 'HÖGST CASH FLOW', gold], ['daily', 'HÖGST CASH FLOW / DAG', n => n == null ? '—' : gold(n) + '/d']].map(([key, title, formatter]) => {
    let ranked = all.filter(r => r[key] != null).sort((a, b) => b[key] - a[key] || a.name.localeCompare(b.name)); let winner = ranked[0];
    return '<article class="card"><small>' + title + '</small><h2>' + (winner ? winner.icon + ' ' + winner.name : '—') + '</h2><div class="metric">' + formatter(winner?.[key]) + '</div><p>' + (winner ? seasonIcons[winner.group] + ' ' + seasonNames[winner.group] + ' · ' + winner.harvests + ' skördar' : 'Inget tillgängligt resultat') + '</p></article>'
  }).join('');
}
$('tables').onclick = e => {
  let sort = e.target.closest('[data-sort]'); if (sort) { let g = sort.dataset.season, k = sort.dataset.sort, old = state.sort[g] || state.sort.all; state.sort[g] = {key: k, dir: old.key === k ? -old.dir : ['name', 'seasons', 'feature', 'sources', 'action', 'growth', 'seed'].includes(k) ? 1 : -1}; render(); return }
  let btn = e.target.closest('[data-name]'); if (btn) {
    let r = lastRows.find(x => x.name === btn.dataset.name && x.group === btn.dataset.season); if (!r) return;
    const expected = Economy.calculate(crops.find(c => c.name === r.name), {group: r.group, day: state.day, period: state.period, plants: state.plants, quality: state.quality, source: state.source, outcome: 'expected'});
    const expectedText = expected.units === r.unitsGuaranteed ? 'samma som basutfallet' : fmt.format(expected.units) + ' produkter, uppskattat';
    $('detail-body').innerHTML = '<h2>' + r.icon + ' ' + r.name + '</h2><p>' + seasonNames[r.group] + ' · planteringsdag ' + (r.plantDay || state.day) + '</p><dl>' + [['Normal Price', gold(r.normal)], ['Gold Price (originalkälla)', gold(r.gold)], ['Gold Price (spel)', gold(r.goldGame)], ['Vald butik', shopLabel(r)], ['Fröpris', r.costKind === 'unknown' ? '—' : gold(r.seed)], ['Kostnadstyp', r.costKind === 'purchase' ? 'Köpta frön' : r.costKind === 'free' ? 'Gratis lager' : 'Okänt pris'], ['Plantor', fmt.format(r.plants)], ['Antal produkter per planta och skörd', r.yieldCount], ['Skördetillfällen per planta', r.harvests], ['Basutfall, garanterat', fmt.format(r.unitsGuaranteed)], ['Förväntat utfall', expectedText], ['Normal kvalitet', fmt.format(r.normalUnits)], ['Gold kvalitet', fmt.format(r.goldUnits)], ['Totala intäkter', gold(r.revenue)], ['Totala frökostnader', gold(r.cost)], ['Cash Flow', gold(r.cash)], ['ROI', pct(r.roi)], ['Cash Flow / day', r.daily == null ? '—' : gold(r.daily) + '/d'], ['Beräknade dagar', r.horizon]].map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('') + '</dl><p>' + (r.harvests ? 'Skördar på dag ' + (r.calendarDays || r.dates.map(n => (r.plantDay || state.day) + n)).map(d => d > 28 ? ((d - 1) % 28 + 1) + ' (+' + Math.floor((d - 1) / 28) + ' säs.)' : d).join(', ') + '.' : 'Ingen definierad skörd under vald period.') + '</p>' + (r.name === 'Cactus Fruit' ? '<p>Endast under skyddade odlingsförhållanden.</p>' : r.name === 'Qi Fruit' ? '<p>Kräver ett särskilt uppdrag.</p>' : '') + (r.offerNote ? '<p>' + r.offerNote + '</p>' : '') + '<h3>Anskaffningsplatser</h3><div class="source-list">' + r.sources.map(s => '<span class="source-tag">' + sourceDefs[s].label + '</span>').join('') + '</div>' + (r.sourceNote ? '<p>' + r.sourceNote + '</p>' : '') + '<p><small>Tabellen visar garanterat basutfall. Extra slumpskörd ingår bara i det förväntade utfallet. Okänt pris räknas inte som gratis.</small></p><p><a target="_blank" rel="noopener" href="https://stardewvalleywiki.com/' + encodeURIComponent(r.seedWiki) + '">Fröets källor på Wiki</a> · <a target="_blank" rel="noopener" href="https://stardewvalleywiki.com/' + encodeURIComponent(r.name.replaceAll(' ', '_')) + '">Grödan på Wiki</a></p>';
    $('detail').showModal()
  }
};
$('close').onclick = () => $('detail').close();
$('detail').onclick = e => { if (e.target === $('detail')) $('detail').close() };
render();

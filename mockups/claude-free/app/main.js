import {createModel, DEFAULTS, PRESETS, SEASONS, ORDER, PLACES, GOALS, MACHINES} from './model.js';
import {glyph, cropColor} from './glyphs.js';
import {furrow, wallet, bigWallet, machineLanes, shareCurve, rulerTicks, dayX, xDay} from './draw.js';
import {setupHtml, syncSetup, readField, assumptionLine} from './setup.js';
import {createFoodView} from './food-view.js';

const $ = (id) => document.getElementById(id);
if (!window.CropLedger) {
  $('fatal').hidden = false;
  $('fatal').textContent = 'Hittar inte motorerna i web/. Starta servern från repots rot, inte från den här mappen.';
  throw new Error('web/ledger.js saknas');
}
const model = createModel({Economy: window.CropEconomy, Ledger: window.CropLedger, Artisan: window.CropArtisan});
const {Economy, Artisan} = model;

const KEY = 'faran-prototype-v1';
const PAGE = 14;
const freshUi = () => ({goal: 'gold', lens: 'plants', pins: [], open: null, query: '', all: false, unknown: false, follow: null});
let s = structuredClone(DEFAULTS);
let ui = freshUi();
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (saved) { s = {...structuredClone(DEFAULTS), ...saved.s}; ui = {...freshUi(), ...saved.ui, query: ''}; }
} catch { /* a broken save just means a fresh farm */ }

const nf = new Intl.NumberFormat('sv-SE', {maximumFractionDigits: 0});
const num = (v) => nf.format(v).replace('-', '−');
const signed = (v) => (v > 0 ? '+' : '') + num(v);
const about = () => (s.qualityMode === 'auto' ? '≈\u00a0' : '');
const plural = (n, one, many) => num(n) + ' ' + (n === 1 ? one : many);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const calendarName = (day) => {
  const code = ORDER[(ORDER.indexOf(s.season) + Math.floor((day - 1) / 28)) % 4];
  return day <= 28 ? 'dag ' + day : SEASONS[code].lower + ' dag ' + ((day - 1) % 28 + 1);
};
const set = (el, html) => { if (el.__html !== html) { el.innerHTML = html; el.__html = html; } };

let data = {ok: [], unknown: [], no: []};
let trackW = 0;
const rowEls = new Map();

/* ---------- what each goal reads out ---------- */
function metric(r) {
  const p = r.plan;
  const later = p.paidLater > 0 ? `${signed(p.paidLater)} g senare` : '';
  if (ui.goal === 'roi') return {big: p.roi == null ? 'gratis frö' : about() + num(p.roi) + ' %', small: signed(p.projectedProfit) + ' g vinst', bar: p.roi};
  if (ui.goal === 'payback') return {big: r.payback == null ? 'aldrig' : 'dag ' + r.payback, small: signed(p.cash) + ' g till ' + calendarName(s.goal), bar: r.payback == null ? 0 : s.span - r.payback + 1};
  if (ui.goal === 'work') return {big: about() + num(r.perWorkDay) + ' g', small: plural(p.workDays, 'arbetsdag', 'arbetsdagar'), bar: r.perWorkDay};
  if (s.capital == null) return {big: about() + signed(p.cash) + ' g', small: later || 'netto', bar: p.cash};
  return {big: about() + num(p.periodEndBalance) + ' g', small: later || signed(p.cash) + ' g', bar: p.cash};
}
const resultLabel = () => ({
  gold: (s.capital == null ? 'Netto ' : 'I kassan ') + calendarName(s.goal),
  roi: 'Avkastning', payback: 'Pengarna tillbaka', work: 'Guld per arbetsdag'
}[ui.goal]);

/* ---------- the answer ---------- */
function capacity(r) {
  const c = r.cycles;
  if (c[0].plants >= s.tiles) return `Alla ${num(s.tiles)} rutor används från start.`;
  const why = r.plan.constraint === 'inventory' ? 'Frölagret' : 'Guldet';
  const head = `${why} räcker till ${num(c[0].plants)} av ${num(s.tiles)} rutor.`;
  if (r.full) return head + ` Från ${calendarName(r.full.day)} är hela åkern sådd.`;
  if (c.length > 1) return head + ` Vid sista sådden är du uppe i ${num(c[c.length - 1].plants)}.`;
  return head + ' Resten ligger tomt tills plantorna är borta.';
}
function answerHtml() {
  const best = data.ok[0];
  if (!best || (ui.goal !== 'payback' && best.plan.cash <= 0) || (ui.goal === 'payback' && best.payback == null)) {
    const winter = s.season === 'W' && s.place === 'farm';
    const later = data.no.filter((r) => r.lastSow != null).map((r) => r.lastSow);
    return `<div><h1>${winter ? 'Åkern vilar.' : 'Behåll pengarna.'}</h1>
      <p>${winter ? 'Inga frön med känt pris växer ute på vintern.'
        : later.length && Math.max(...later) < s.day ? `Den sista grödan behövde sås dag ${Math.max(...later)} för att hinna till ${calendarName(s.goal)}.`
          : `Ingen gröda går med vinst till ${calendarName(s.goal)} i det här läget.`}
      ${winter ? '<button type="button" class="ghost" data-act="greenhouse">Räkna i växthuset</button>' : ''}</p></div>`;
  }
  const p = best.plan, first = best.cycles[0];
  const wait = first.day > s.day;
  const again = best.cycles.length - 1;
  const harvests = p.harvests;
  const own = Math.min(p.ownedSeeds || 0, first.plants);
  const cost = p.initialCost ? `för ${num(p.initialCost)} g` : 'ur eget lager';
  const flow = best.crop.regrow
    ? `${harvests === 1 ? 'En skörd' : num(harvests) + ' skördar på samma plantor'}, första ${calendarName(p.calendarDays[0])}.`
    : `Skörd ${calendarName(p.calendarDays[0])}${again ? `, sedan ny sådd ${again === 1 ? 'en gång' : num(again) + ' gånger'}` : ''}.`;
  const end = s.capital == null
    ? `Netto ${about()}<b>${signed(p.cash)} g</b> till ${calendarName(s.goal)}.`
    : `${calendarName(s.goal).replace(/^./, (c) => c.toUpperCase())} har du ${about()}<b>${num(p.periodEndBalance)} g</b>.`;
  const second = data.ok[1];
  return `${glyph(best.name, 96, 'hero')}<div>
    <h1>${wait ? `Vänta till dag ${first.day}, så ${best.name}.` : `Så ${best.name} idag.`}</h1>
    <p>${num(first.plants)} frön${own && own < first.plants ? `, varav ${num(own)} egna,` : ''} ${cost}. ${flow} ${end}</p>
    <p class="why">${capacity(best)}${second && second.plan.cash > 0 ? ` Näst bäst är <button type="button" class="link" data-open="${second.name}">${second.name}</button>, ${metric(second).big}.` : ''}</p>
    <p class="cta"><button type="button" class="solid" data-act="follow" data-name="${best.name}">Följ planen</button>
    <button type="button" class="ghost" data-open="${best.name}">Visa dag för dag</button></p></div>`;
}

/* ---------- rows ---------- */
function makeRow(name) {
  const el = document.createElement('article');
  el.className = 'crop';
  el.dataset.name = name;
  el.innerHTML = `<div class="line grid">
    <button type="button" class="who" aria-expanded="false" data-open="${name}"></button>
    <div class="soil track" data-open="${name}"><svg aria-hidden="true"></svg><i class="cross"></i><span class="slice"></span></div>
    <div class="result"></div>
    <button type="button" class="pin" data-pin="${name}" aria-pressed="false"><span class="sr">Jämför ${name}</span></button>
  </div>`;
  return el;
}
const rowHeight = () => (innerWidth >= 1900 ? 88 : innerWidth < 760 ? 60 : 68);

function updateRow(el, r, best, maxCash) {
  const share = s.share[r.name] || 0;
  const note = r.crop.regrow ? `${r.plan.growthDays} d, sedan var ${r.crop.regrow === 1 ? 'dag' : r.crop.regrow + ':e dag'}` : `${r.plan.growthDays} dagar`;
  set(el.querySelector('.who'), `${glyph(r.name, 34)}<span><b>${r.name}</b><small>${share ? `Förädlar ${share} %` : note}</small></span>`);
  const h = rowHeight();
  const svg = el.querySelector('.track > svg');
  svg.setAttribute('width', trackW);
  svg.setAttribute('height', h);
  set(svg, ui.lens === 'cash' && r.status === 'ok'
    ? wallet(r.balances, s, trackW, h, maxCash, r.name) : furrow(r, s, trackW, h));
  const res = el.querySelector('.result');
  if (r.status === 'unknown') set(res, `<b>okänt pris</b><small>${num(r.plan.revenue)} g intäkt</small>`);
  else {
    const m = metric(r);
    const w = best > 0 ? Math.max(0, Math.min(100, m.bar / best * 100)) : 0;
    set(res, `<b${r.plan.cash < 0 ? ' class="loss"' : ''}>${m.big}</b><small>${m.small}</small><i style="width:${w.toFixed(1)}%"></i>`);
  }
  const open = ui.open === r.name;
  el.classList.toggle('open', open);
  el.querySelector('.who').setAttribute('aria-expanded', open);
  const pinned = ui.pins.includes(r.name);
  const pin = el.querySelector('.pin');
  pin.hidden = r.status !== 'ok';
  pin.setAttribute('aria-pressed', pinned);
  pin.title = pinned ? 'Ta bort ur jämförelsen' : 'Jämför';
  let detail = el.querySelector('.detail');
  if (open && !detail) { detail = makeDetail(r); el.append(detail); }
  if (!open && detail) detail.remove();
  if (open) updateDetail(detail, r);
}

/* ---------- the opened furrow ---------- */
function makeDetail(r) {
  const el = document.createElement('div');
  el.className = 'detail';
  const wiki = (page) => 'https://stardewvalleywiki.com/' + encodeURIComponent(page);
  el.innerHTML = `<div class="grid under">
      <div class="acts"><button type="button" class="solid" data-act="follow" data-name="${r.name}">Följ planen</button>
        <button type="button" class="ghost" data-pin="${r.name}">Jämför</button></div>
      <div class="soil chart"><div data-slot="chart"></div><i class="cross"></i><span class="slice"></span></div>
      <div class="facts" data-slot="facts"></div>
    </div>
    <div class="columns">
      <section class="diary"><h3>Dag för dag</h3><div data-slot="diary"></div></section>
      <section class="process"><h3>Sälj rått eller förädla</h3><div data-slot="process-top"></div>
        <div class="process-ui"><div class="soil curve"><svg data-slot="curve" role="img"></svg></div>
          <input type="range" min="0" max="100" step="5" data-share="${r.name}" aria-label="Andel av skörden som förädlas">
          <div class="ends"><span>Allt rått</span><output></output><span>Allt förädlat</span></div>
          <div class="machine-pick"><label><span>Maskin</span><select data-machine></select></label>
            <label><span>Antal</span><input type="number" min="1" max="500" data-machines inputmode="numeric"></label></div></div>
        <div data-slot="process-text"></div></section>
      <section class="figures"><h3>Hela räkningen</h3><div data-slot="figures"></div></section>
      <section class="seeds"><h3>Frön</h3><div data-slot="seeds"></div>
        <p><a target="_blank" rel="noopener" href="${wiki(r.crop.seedWiki)}">Fröet på wikin</a> <a target="_blank" rel="noopener" href="${wiki(r.name.replaceAll(' ', '_'))}">Grödan på wikin</a></p></section>
    </div>`;
  return el;
}

function updateDetail(el, r) {
  const p = r.plan;
  const slot = (n) => el.querySelector(`[data-slot="${n}"]`);
  const known = r.status === 'ok';
  const machines = Artisan.machinesFor(r.name);
  const machine = machines.includes(s.machine) ? s.machine : machines[0];
  const share = s.share[r.name] || 0;
  el.querySelector('.acts').hidden = !known;
  el.querySelector('.acts [data-pin]').textContent = ui.pins.includes(r.name) ? 'Sluta jämföra' : 'Jämför';

  const lanes = model.machineJobs(p);
  let chart = '';
  if (known) {
    const h = innerWidth >= 1900 ? 230 : 196;
    chart = `<svg width="${trackW}" height="${h}" role="img" aria-label="Saldo per dag, från ${num(r.balances[0].value)} till ${num(r.balances.at(-1).value)} g">${bigWallet([{name: r.name, points: r.balances}], s, trackW, h)}</svg><span class="chart-label">Kassan, dag för dag</span>`;
  }
  if (lanes.jobs.length) {
    const drawn = machineLanes(lanes, s, trackW, r.name, 20);
    chart += `<div class="lanes"><svg width="${trackW}" height="${drawn.h}" role="img" aria-label="Maskinernas arbete">${drawn.svg}</svg></div><p class="lane-note">${lanes.lanes} av ${s.machines} ${MACHINES[machine]} arbetar${lanes.lanes > 20 ? ', de första 20 visas' : ''}. Bleka staplar blir klara efter måldagen.</p>`;
  }
  set(slot('chart'), chart || `<p class="lane-note">Kassan går inte att räkna när fröpriset är okänt.</p>`);

  set(slot('facts'), known ? `<dl>
    <dt>Vinst när allt är sålt</dt><dd>${about()}${signed(p.projectedProfit)} g</dd>
    <dt>Pengarna tillbaka</dt><dd>${r.payback ? calendarName(r.payback) : 'inte i tid'}</dd>
    <dt>Arbetsdagar</dt><dd>${p.workDays}</dd>
    <dt>Sista sådd</dt><dd>${r.lastSow ? calendarName(r.lastSow) : '–'}</dd></dl>` : `<dl>
    <dt>Sista sådd</dt><dd>${r.lastSow ? calendarName(r.lastSow) : '–'}</dd>
    <dt>Arbetsdagar</dt><dd>${p.workDays}</dd></dl>`);

  const log = model.diary(p);
  set(slot('diary'), `<ol>${log.map((d) => `<li${d.day > s.goal ? ' class="late"' : ''}><b>${calendarName(d.day)}</b><span>${d.tasks.join('. ')}.</span><em>${[d.into ? '+' + num(d.into) : '', d.out ? '−' + num(d.out) : ''].filter(Boolean).join(' ')}</em></li>`).join('')}</ol>`
    + (known ? '' : '<p>Inköpet saknar belopp eftersom priset är okänt.</p>'));

  const ui2 = el.querySelector('.process-ui');
  ui2.hidden = !machines.length || !known;
  if (!machines.length) set(slot('process-top'), '<p>Ingen maskin tar den här grödan. Sälj den som den är.</p>');
  else if (!known) set(slot('process-top'), '<p>Förädling jämförs när fröpriset är känt.</p>');
  else {
    const recipe = Artisan.recipeFor(r.name, machine, {...model.optsFor(r.crop, s), caskQuality: s.cask});
    const raw = Artisan.rawUnitPrice(r.name, 'normal', model.optsFor(r.crop, s));
    set(slot('process-top'), `<p>${recipe.inputCount} ${r.name} blir ${recipe.outputCount > 1 ? recipe.outputCount + ' ' : ''}${recipe.product} efter ${plural(recipe.processDays, 'dag', 'dagar')}. Rått ger ${num(raw * recipe.inputCount)} g, förädlat ${num(recipe.sellPrice * recipe.outputCount)} g.</p>`);
    const svg = slot('curve');
    const w = svg.parentElement.clientWidth || 320;
    svg.setAttribute('width', w);
    svg.setAttribute('height', 130);
    const curve = model.processingCurve(r.crop, s);
    set(svg, shareCurve(curve, share, w, 130, r.name));
    svg.setAttribute('aria-label', 'Vinst till måldagen vid olika andel förädling');
    const range = el.querySelector('[data-share]');
    if (+range.value !== share) range.value = share;
    el.querySelector('output').textContent = share + ' % förädlas';
    const pick = el.querySelector('[data-machine]');
    set(pick, machines.map((m) => `<option value="${m}">${MACHINES[m]}</option>`).join(''));
    pick.value = machine;
    const count = el.querySelector('[data-machines]');
    if (document.activeElement !== count) count.value = s.machines;
    const rawPlan = curve[0];
    const now = p.cash - rawPlan.inPeriod, all = p.projectedProfit - rawPlan.allSold;
    set(slot('process-text'), `<p class="key"><span class="k1">Vinst till ${calendarName(s.goal)}</span><span class="k2">när allt är sålt</span></p>` + (share
      ? `<p><b>${signed(now)} g</b> jämfört med rått till ${calendarName(s.goal)}, <b>${signed(all)} g</b> när allt är sålt${p.completionDay > s.goal ? ' ' + calendarName(p.completionDay) : ''}.${p.unfinishedProcessed ? ` ${num(p.unfinishedProcessed)} st är inte klara i tid.` : ''}</p>`
      : '<p>Dra reglaget för att se vad maskinerna tillför. Kurvan visar utfallet för varje andel.</p>'));
  }

  const expected = p.unitsGuaranteed * Economy.yieldPerHarvest(r.crop, 'expected') / (r.crop.yieldCount || 1);
  const line = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`;
  set(slot('figures'), `<dl>${[
    known && s.capital != null ? line('Startkapital', num(s.capital) + ' g') : '',
    line('Frön och gödsel', known ? '−' + num(p.cost) + ' g' : 'okänt'),
    line('Försäljning till ' + calendarName(s.goal), '+' + num(p.paidWithinPeriod) + ' g'),
    p.paidLater ? line('Försäljning senare', '+' + num(p.paidLater) + ' g') : '',
    known && s.capital != null ? line(`<b>I kassan ${calendarName(s.goal)}</b>`, `<b>${num(p.periodEndBalance)} g</b>`) : '',
    known ? line('Per dag', about() + num(p.daily) + ' g') : '',
    known && p.roi != null ? line('Avkastning på frön', num(p.roi) + ' %') : '',
    line('Garanterad skörd', num(p.unitsGuaranteed) + ' st'),
    expected > p.unitsGuaranteed ? line('Förväntad skörd', '≈ ' + num(expected) + ' st') : '',
    line('Pris normal / guld', num(r.crop.normal) + ' / ' + (r.crop.goldGame == null ? '–' : num(r.crop.goldGame)) + ' g')
  ].join('')}</dl>${expected > p.unitsGuaranteed ? '<p>Extra skörd är slump och ingår inte i beloppen.</p>' : ''}${s.qualityMode === 'auto' ? '<p>≈ betyder väntat medelvärde av kvaliteten, inte ett löfte.</p>' : ''}${p.cashShortfall ? `<p>${p.cashShortfall}</p>` : ''}`);

  const prices = Object.entries(r.crop.offers).filter(([, v]) => v != null);
  set(slot('seeds'), `${prices.length ? `<dl>${prices.map(([k, v]) => line(Economy.sourceDefs[k].label, v + ' g')).join('')}</dl>` : '<p>Säljs inte för ett fast guldpris.</p>'}
    <p>${r.crop.sourceNote || ''}</p><p class="ways">Finns även via: ${r.crop.sources.filter((x) => r.crop.offers[x] == null).map((x) => Economy.sourceDefs[x].short).join(', ') || 'inget annat'}.</p>`);
}

/* ---------- compare ---------- */
function compareHtml() {
  const rows = ui.pins.map((n) => data.ok.find((r) => r.name === n)).filter(Boolean);
  if (!rows.length) return '';
  if (rows.length === 1) return `<p class="pin-hint">${glyph(rows[0].name, 20)} ${rows[0].name} är vald. Markera en gröda till för att jämföra. <button type="button" class="link" data-act="unpin">Ångra</button></p>`;
  const [a, b] = rows.slice().sort((x, y) => y.plan.cash - x.plan.cash);
  let lead = null;
  for (let i = a.balances.length - 1; i >= 0 && a.balances[i].value > b.balances[i].value; i--) lead = a.balances[i].day;
  const diff = a.plan.cash - b.plan.cash;
  const work = a.plan.workDays - b.plan.workDays;
  const back = a.payback != null && b.payback != null ? a.payback - b.payback : null;
  const says = [
    diff ? `${a.name} ger ${num(diff)} g mer än ${b.name} till ${calendarName(s.goal)}.` : `${a.name} och ${b.name} ger lika mycket till ${calendarName(s.goal)}.`,
    diff && lead ? (lead <= s.day ? 'Den leder hela vägen.' : `Den går om för gott ${calendarName(lead)}.`) : '',
    work ? `Den kostar ${plural(Math.abs(work), 'arbetsdag', 'arbetsdagar')} ${work > 0 ? 'mer' : 'mindre'}.` : 'Arbetsdagarna är lika många.',
    back ? `Pengarna är tillbaka ${plural(Math.abs(back), 'dag', 'dagar')} ${back > 0 ? 'senare' : 'tidigare'}.` : ''
  ].filter(Boolean).join(' ');
  const h = innerWidth >= 1900 ? 280 : 210;
  const swatch = (i) => `<svg width="26" height="8" aria-hidden="true"><path d="M0 4H26" stroke="${cropColor(rows[i].name)}" stroke-width="4" stroke-dasharray="${['', '9 5', '2 5'][i]}"/></svg>`;
  return `<section class="compare" aria-label="Jämförelse"><p class="verdict">${says}</p><div class="grid">
    <ul>${rows.map((r, i) => `<li>${glyph(r.name, 24)}<b>${r.name}</b><span class="soil sw">${swatch(i)}</span><button type="button" class="x" data-pin="${r.name}" aria-label="Ta bort ${r.name}">×</button></li>`).join('')}
      <li><button type="button" class="link" data-act="unpin">Rensa jämförelsen</button></li></ul>
    <div class="soil chart"><svg width="${trackW}" height="${h}" role="img" aria-label="${says}">${bigWallet(rows.map((r) => ({name: r.name, points: r.balances})), s, trackW, h)}</svg><i class="cross"></i></div>
    <table><thead><tr><th><span class="sr">Gröda</span></th><th>${s.capital == null ? 'Netto' : 'Kassa'}</th><th>Arb.</th><th>Åter</th></tr></thead><tbody>${rows.map((r) =>
    `<tr><th>${glyph(r.name, 18)}<span class="sr">${r.name}</span></th><td>${about()}${num(s.capital == null ? r.plan.cash : r.plan.periodEndBalance)}</td><td>${r.plan.workDays}</td><td>${r.payback ? 'd ' + r.payback : '–'}</td></tr>`).join('')}</tbody></table>
  </div></section>`;
}

/* ---------- following a plan ---------- */
function dockHtml() {
  const f = ui.follow;
  if (!f) return '';
  const crop = Economy.cropByName(f.name);
  const p = model.plan(crop, f.s);
  const log = model.diary(p);
  const today = log.find((d) => d.day === f.day);
  const next = log.find((d) => d.day > f.day);
  const lastDay = Math.max(f.s.goal, log.length ? log.at(-1).day : 1);
  const cash = f.s.capital == null ? null : model.balance(p, f.day);
  const dots = Array.from({length: Math.min(lastDay, 60)}, (_, i) => i + 1).filter((d) => d >= f.s.day).map((d) =>
    `<i class="${log.some((l) => l.day === d) ? 'busy' : ''}${d === f.day ? ' now' : ''}${d < f.day ? ' done' : ''}"></i>`).join('');
  return `<div class="dock-day"><button type="button" data-follow="-1" aria-label="Föregående dag"${f.day <= f.s.day ? ' disabled' : ''}>‹</button>
      <strong>${SEASONS[ORDER[(ORDER.indexOf(f.s.season) + Math.floor((f.day - 1) / 28)) % 4]].name} ${(f.day - 1) % 28 + 1}</strong>
      <button type="button" data-follow="1" aria-label="Nästa dag"${f.day >= lastDay ? ' disabled' : ''}>›</button></div>
    <div class="dock-task" aria-live="polite">${glyph(f.name, 30)}<div>${today
    ? `<b>${today.tasks.join('. ')}.</b>` : `<b>Inget att göra${next ? '' : '. Planen är klar'}.</b>`}
      <small>${next ? `Nästa: dag ${next.day}, ${next.tasks[0].toLowerCase().replace(f.name.toLowerCase(), f.name)}. ` : ''}${cash != null ? `Kassan ikväll: ${num(cash)} g.` : ''}</small></div></div>
    <div class="dots" aria-hidden="true">${dots}</div>
    <div class="dock-end">${next ? '<button type="button" class="light" data-follow="next">Till nästa uppgift</button>' : ''}<button type="button" class="quiet" data-act="unfollow">Sluta följa</button></div>`;
}

/* ---------- render ---------- */
function evaluateNow() {
  data = model.evaluateAll(s, ui.goal);
  for (const r of data.ok) r.balances = model.balances(r.plan, s.day, Math.max(s.goal, s.day));
  ui.pins = ui.pins.filter((n) => data.ok.some((r) => r.name === n));
}

function render({animate = false} = {}) {
  evaluateNow();
  const theme = s.place === 'farm' ? s.season : s.place;
  document.documentElement.dataset.season = document.documentElement.dataset.view === 'food' ? 'food' : theme;
  for (const b of $('seasons').children) b.setAttribute('aria-pressed', b.dataset.season === s.season);
  $('place').value = s.place;
  for (const b of $('goals').children) b.setAttribute('aria-pressed', b.dataset.goal === ui.goal);
  $('goal-pick').value = ui.goal;
  for (const b of $('lens').children) b.setAttribute('aria-pressed', b.dataset.lens === ui.lens);
  for (const b of $('span').children) b.setAttribute('aria-pressed', +b.dataset.span === s.span);
  const put = (id, v) => { if (document.activeElement !== $(id)) $(id).value = v; };
  put('in-day', s.day);
  put('in-capital', s.capital == null ? '' : num(s.capital));
  put('in-tiles', num(s.tiles));
  $('in-capital').style.width = Math.max(4.6, $('in-capital').value.length * 0.98) + 'ch';
  $('in-tiles').style.width = Math.max(2.8, $('in-tiles').value.length * 0.98) + 'ch';
  $('day-label').textContent = SEASONS[s.season].name + ', dag';
  $('assumptions').textContent = assumptionLine(s, Economy);
  syncSetup($('setup'), s, model.fertilizerState(s));
  set($('answer'), answerHtml());
  $('result-label').textContent = resultLabel();

  trackW = $('axis').clientWidth;
  set($('ticks'), rulerTicks(s, trackW)
    + (s.season === 'S' && s.place === 'farm' && s.shops.includes('egg') && trackW > 620 ? `<span class="event" style="left:${dayX(13, s, trackW)}px">Egg Festival</span>` : ''));
  const flag = (el, day, x, text) => {
    el.style.left = x + 'px';
    el.classList.toggle('left', el.id === 'flag-day' ? x > 76 : trackW - x < 76);
    el.firstElementChild.textContent = text;
    el.setAttribute('aria-valuenow', day);
    el.setAttribute('aria-valuemin', 1);
    el.setAttribute('aria-valuemax', el.id === 'flag-day' ? 28 : s.span);
    el.setAttribute('aria-valuetext', calendarName(day));
  };
  const short = trackW < 480;
  flag($('flag-day'), s.day, (s.day - 1) * trackW / s.span, short ? 'Idag' : 'Idag ' + s.day);
  flag($('flag-goal'), s.goal, s.goal * trackW / s.span, short ? 'Mål' : 'Mål ' + ((s.goal - 1) % 28 + 1));

  set($('compare'), compareHtml());

  const match = (r) => r.name.toLowerCase().includes(ui.query);
  const hits = data.ok.filter(match);
  const limit = ui.all || ui.query ? Infinity : PAGE;
  let shown = hits.slice(0, limit);
  const opened = ui.open && [...data.ok, ...data.unknown].find((r) => r.name === ui.open);
  if (opened && match(opened) && !shown.includes(opened) && opened.status === 'ok') shown.push(opened);
  const best = Math.max(0, ...data.ok.map((r) => metric(r).bar || 0));
  const maxCash = Math.max(1, ...data.ok.flatMap((r) => r.balances.map((b) => b.value)));
  $('more').hidden = hits.length <= shown.length;
  $('more').textContent = `Visa ${hits.length - shown.length} grödor till`;

  const unknownOpen = ui.unknown || !!ui.query;
  placeRows($('rows'), shown, best, maxCash, animate);
  if (!shown.length) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = ui.query ? `Ingen gröda med känt pris heter ”${ui.query}”.` : 'Inget med känt fröpris hinner skördas i det här läget. Dra Idag bakåt eller Mål framåt.';
    $('rows').append(p);
  }
  renderRest(match, unknownOpen, best, maxCash);

  $('dock').hidden = !ui.follow;
  document.body.classList.toggle('following', !!ui.follow);
  set($('dock'), dockHtml());
  localStorage.setItem(KEY, JSON.stringify({s, ui}));
}

function placeRows(host, rows, best, maxCash, animate) {
  const before = new Map();
  if (animate && !reduced.matches) for (const el of host.children) if (el.dataset.name) before.set(el.dataset.name, el.getBoundingClientRect().top);
  const nodes = rows.map((r) => {
    if (!rowEls.has(r.name)) rowEls.set(r.name, makeRow(r.name));
    const el = rowEls.get(r.name);
    return el;
  });
  const same = host.children.length === nodes.length && nodes.every((n, i) => host.children[i] === n);
  if (!same) {
    const focus = document.activeElement;
    host.replaceChildren(...nodes);
    if (focus && focus !== document.activeElement && host.contains(focus)) focus.focus({preventScroll: true});
  }
  rows.forEach((r, i) => updateRow(nodes[i], r, best, maxCash));
  for (const el of nodes) {
    const old = before.get(el.dataset.name);
    if (old == null) continue;
    const dy = old - el.getBoundingClientRect().top;
    if (Math.abs(dy) > 1) el.animate([{transform: `translateY(${dy}px)`}, {transform: 'none'}], {duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)'});
  }
}

function renderRest(match, unknownOpen, best, maxCash) {
  const rest = $('rest');
  if (!rest.firstChild) {
    rest.innerHTML = `<details class="unknown"><summary></summary><div class="unknown-rows"></div></details><section class="cant"><h2></h2><ul></ul></section>`;
    rest.querySelector('summary').addEventListener('click', (e) => {
      e.preventDefault();
      ui.unknown = !rest.querySelector('details').open;
      render();
    });
  }
  const unknown = data.unknown.filter(match), no = data.no.filter(match);
  const box = rest.querySelector('.unknown');
  box.hidden = !unknown.length;
  if (box.open !== !!unknownOpen) box.open = !!unknownOpen;
  box.querySelector('summary').textContent = `${plural(unknown.length, 'gröda', 'grödor')} utan känt fröpris`;
  if (box.open) placeRows(box.querySelector('.unknown-rows'), unknown, best, maxCash, false);
  const cant = rest.querySelector('.cant');
  cant.hidden = !no.length;
  cant.querySelector('h2').textContent = 'Går inte nu';
  set(cant.querySelector('ul'), no.map((r) => `<li>${glyph(r.name, 26)}<span><b>${r.name}</b><small>${r.reason}</small></span></li>`).join(''));
}

let queued = false;
function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; render(); });
}

/* ---------- state changes ---------- */
function setDay(d) {
  s.day = Math.max(1, Math.min(28, d));
  if (s.goal < s.day) s.goal = s.day;
}
function setGoal(d) { s.goal = Math.max(s.day, Math.min(s.span, d)); }
function setSpan(n) {
  const atEnd = s.goal === s.span;
  s.span = n;
  s.goal = atEnd ? n : Math.min(s.goal, n);
}
function niceStep(v, dir) {
  const base = dir < 0 ? v - 1 : v;
  const unit = base < 200 ? 10 : base < 1000 ? 100 : base < 5000 ? 500 : base < 20000 ? 1000 : 5000;
  return Math.max(0, dir > 0 ? Math.floor(v / unit) * unit + unit : Math.ceil(v / unit) * unit - unit);
}
function toggleOpen(name) {
  ui.open = ui.open === name ? null : name;
  render();
  if (ui.open) {
    const el = rowEls.get(name);
    if (el && el.isConnected) {
      const top = el.getBoundingClientRect().top;
      const bar = document.querySelector('.ruler').offsetHeight;
      if (top < bar || top > innerHeight * 0.45) scrollTo({top: scrollY + top - bar - 8, behavior: reduced.matches ? 'auto' : 'smooth'});
    }
  }
}
function follow(name) {
  ui.follow = {name, day: s.day, s: structuredClone(s)};
  render();
  $('dock').animate?.([{transform: 'translateY(100%)'}, {transform: 'none'}], {duration: reduced.matches ? 0 : 320, easing: 'cubic-bezier(.2,.8,.2,1)'});
}
function stepFollow(by) {
  const f = ui.follow;
  if (by === 'next') f.day = model.diary(model.plan(Economy.cropByName(f.name), f.s)).find((d) => d.day > f.day)?.day ?? f.day;
  else f.day = Math.max(f.s.day, f.day + Number(by));
  const active = document.activeElement?.dataset?.follow;
  render();
  const back = active && $('dock').querySelector(`[data-follow="${active}"]:not([disabled])`);
  if (back) back.focus();
}
function toggleSetup(open) {
  $('setup').classList.toggle('shown', open);
  $('open-setup').setAttribute('aria-expanded', open);
  if (open) $('close-setup').focus(); else $('open-setup').focus();
}

/* ---------- wiring ---------- */
$('seasons').innerHTML = [...ORDER].map((c) => `<button type="button" data-season="${c}">${SEASONS[c].name}</button>`).join('');
$('place').innerHTML = Object.entries(PLACES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
$('preset').innerHTML = '<option value="">Exempel</option>' + Object.entries(PRESETS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('');
$('goals').innerHTML = Object.entries(GOALS).map(([k, v]) => `<button type="button" data-goal="${k}">${v.label}</button>`).join('');
$('goal-pick').innerHTML = Object.entries(GOALS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('');
$('goal-pick').onchange = (e) => { ui.goal = e.target.value; render({animate: true}); };
$('setup').innerHTML = setupHtml(Economy);

document.addEventListener('click', (e) => {
  const t = e.target.closest('button, [data-open]');
  if (!t) return;
  const d = t.dataset;
  if (d.pin) {
    ui.pins = ui.pins.includes(d.pin) ? ui.pins.filter((n) => n !== d.pin) : [...ui.pins, d.pin].slice(-3);
    const y = t.getBoundingClientRect().top;
    render();
    // The panel opens above the list: show it once it has something to compare, otherwise hold the list still.
    const panel = document.querySelector('.compare');
    if (panel && ui.pins.includes(d.pin)) scrollTo({top: scrollY + panel.getBoundingClientRect().top - document.querySelector('.ruler').offsetHeight, behavior: reduced.matches ? 'auto' : 'smooth'});
    else if (t.isConnected) scrollBy(0, t.getBoundingClientRect().top - y);
  } else if (d.open) toggleOpen(d.open);
  else if (d.act === 'follow') follow(d.name);
  else if (d.act === 'unfollow') { ui.follow = null; render(); }
  else if (d.act === 'unpin') { ui.pins = []; render(); }
  else if (d.act === 'greenhouse') { s.place = 'greenhouse'; render(); }
  else if (d.follow) stepFollow(d.follow);
  else if (d.step) {
    const by = Number(d.by);
    if (d.step === 'day') setDay(s.day + by);
    if (d.step === 'capital') s.capital = niceStep(s.capital ?? 0, by);
    if (d.step === 'tiles') s.tiles = Math.max(1, Math.min(9999, by > 0 ? (Math.floor(s.tiles / 5) + 1) * 5 : (Math.ceil(s.tiles / 5) - 1) * 5));
    render({animate: true});
  } else if (d.goal) { ui.goal = d.goal; render({animate: true}); }
  else if (d.lens) { ui.lens = d.lens; render(); }
  else if (d.span) { setSpan(+d.span); render({animate: true}); }
  else if (d.season && t.parentElement.id === 'seasons') { s.season = d.season; ui.open = null; ui.all = false; render(); }
  else if (t.id === 'more') { ui.all = true; render(); }
  else if (t.id === 'open-setup') toggleSetup(!$('setup').classList.contains('shown'));
  else if (t.id === 'close-setup') toggleSetup(false);
  else if (t.id === 'reset') { s = structuredClone(DEFAULTS); ui = {...freshUi(), follow: ui.follow}; render(); }
});

$('place').onchange = (e) => { s.place = e.target.value; ui.open = null; render(); };
$('preset').onchange = (e) => {
  const p = PRESETS[e.target.value];
  if (!p) return;
  s = {...structuredClone(DEFAULTS), ...structuredClone(p.set)};
  ui = {...freshUi(), follow: ui.follow};
  $('query').value = '';
  e.target.value = '';
  render();
};
$('query').oninput = (e) => { ui.query = e.target.value.trim().toLowerCase(); render(); };
const wholeNumber = (v) => { const t = v.replace(/[\s\u00a0\u202f]/g, ''); return /^\d+$/.test(t) ? Number(t) : null; };
$('in-day').oninput = (e) => { const n = wholeNumber(e.target.value); if (n >= 1 && n <= 28) { setDay(n); render({animate: true}); } };
$('in-capital').oninput = (e) => {
  const n = wholeNumber(e.target.value);
  if (e.target.value.trim() === '') s.capital = null; else if (n != null && n <= 99999999) s.capital = n; else return;
  render({animate: true});
};
$('in-tiles').oninput = (e) => { const n = wholeNumber(e.target.value); if (n >= 1 && n <= 9999) { s.tiles = n; render({animate: true}); } };
for (const id of ['in-day', 'in-capital', 'in-tiles']) {
  $(id).onfocus = (e) => e.target.select();
  $(id).onblur = () => render();
}
$('have').onsubmit = (e) => { e.preventDefault(); document.activeElement.blur(); };

$('setup').addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.shop) {
    const id = el.dataset.shop;
    s.shops = el.checked ? [...new Set([...s.shops, id])] : s.shops.filter((x) => x !== id);
  } else if (el.dataset.bind) {
    const v = readField(el);
    if (v === undefined) return;
    s[el.dataset.bind] = v;
  } else return;
  schedule();
});
$('setup').addEventListener('focusout', (e) => { if (e.target.dataset.bind) schedule(); });

$('field').addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.share) { s.share[el.dataset.share] = +el.value; schedule(); }
  else if ('machine' in el.dataset) { s.machine = el.value; schedule(); }
  else if ('machines' in el.dataset) { const n = Number(el.value); if (Number.isInteger(n) && n >= 1 && n <= 500) { s.machines = n; schedule(); } }
});

function draggable(el, apply) {
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    el.focus({preventScroll: true});
    el.setPointerCapture(e.pointerId);
    el.classList.add('held');
    const move = (ev) => {
      const box = $('axis').getBoundingClientRect();
      const before = s.day + ':' + s.goal;
      apply((ev.clientX - box.left) / (box.width / s.span));
      if (before !== s.day + ':' + s.goal) render({animate: true});
    };
    const up = () => { el.classList.remove('held'); el.removeEventListener('pointermove', move); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up, {once: true});
    el.addEventListener('pointercancel', up, {once: true});
  });
  el.addEventListener('keydown', (e) => {
    const by = {ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -7, PageUp: 7}[e.key];
    const isDay = el.id === 'flag-day';
    if (by) isDay ? setDay(s.day + by) : setGoal(s.goal + by);
    else if (e.key === 'Home') isDay ? setDay(1) : setGoal(s.day);
    else if (e.key === 'End') isDay ? setDay(28) : setGoal(s.span);
    else return;
    e.preventDefault();
    render({animate: true});
  });
}
draggable($('flag-day'), (at) => setDay(Math.round(at) + 1));
draggable($('flag-goal'), (at) => setGoal(Math.round(at)));

// Hover any day: every furrow answers "how much is in the wallet that evening?"
const field = $('field');
field.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const box = $('axis').getBoundingClientRect();
  const over = e.target.closest('.soil.track, .soil.chart, .axis-track');
  const x = e.clientX - box.left;
  if (!over || x < 0 || x > box.width) { field.classList.remove('slicing'); return; }
  const day = xDay(x, s, box.width);
  field.classList.add('slicing');
  field.classList.toggle('flip', x > box.width - 90);
  field.style.setProperty('--cx', dayX(day, s, box.width) + 'px');
  for (const r of data.ok) {
    const el = rowEls.get(r.name);
    if (!el || !el.isConnected) continue;
    const b = r.balances.find((v) => v.day === day);
    for (const pill of el.querySelectorAll('.slice')) pill.textContent = b ? num(b.value) + ' g' : '';
  }
  $('axis').dataset.hover = calendarName(day);
});
field.addEventListener('pointerleave', () => field.classList.remove('slicing'));

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if ($('setup').classList.contains('shown')) toggleSetup(false);
  else if (ui.open && document.documentElement.dataset.view !== 'food') {
    const name = ui.open;
    toggleOpen(name);
    rowEls.get(name)?.querySelector('.who').focus({preventScroll: true});
  }
});

const food = createFoodView($('food-view'));
function route() {
  const view = location.hash === '#matsacken' ? 'food' : 'field';
  document.documentElement.dataset.view = view;
  $('field-view').hidden = view !== 'field';
  $('food-view').hidden = view !== 'food';
  $('when').hidden = view !== 'field';
  document.querySelector('.preset').hidden = view !== 'field';
  for (const a of document.querySelectorAll('nav a')) a.dataset.view === view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  scrollTo(0, 0);
  if (view === 'food') { document.documentElement.dataset.season = 'food'; food.show(); set($('dock'), dockHtml()); $('dock').hidden = !ui.follow; }
  else render();
}
addEventListener('hashchange', route);
let lastWidth = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === lastWidth) return;
  lastWidth = innerWidth;
  if (document.documentElement.dataset.view === 'food') food.show(); else schedule();
});
route();
document.fonts?.ready.then(() => { if (document.documentElement.dataset.view === 'field') render(); });
document.documentElement.classList.add('ready');

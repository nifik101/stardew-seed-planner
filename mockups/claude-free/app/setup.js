import {SHOPS, MACHINES, DEFAULTS} from './model.js';

const opt = (v, t) => `<option value="${v}">${t}</option>`;
const select = (key, label, options, note = '') =>
  `<label class="row" data-row="${key}"><span>${label}</span><select data-bind="${key}">${options.map(([v, t]) => opt(v, t)).join('')}</select>${note}</label>`;
const number = (key, label, min, max) =>
  `<label class="row" data-row="${key}"><span>${label}</span><input type="number" data-bind="${key}" data-type="int" min="${min}" max="${max}" step="1" inputmode="numeric"></label>`;
const toggle = (key, label) =>
  `<label class="row check" data-row="${key}"><input type="checkbox" data-bind="${key}"><span>${label}</span></label>`;

export function setupHtml(Economy) {
  const ferts = Object.entries(Economy.fertilizerDefs).map(([id, d]) => [id, d.label]);
  return `<div class="setup-head"><h2>Förutsättningar</h2><button type="button" class="ghost" id="close-setup">Klar</button></div>
  <fieldset><legend>Fröbutiker jag når</legend><div class="chips">${Object.entries(SHOPS).map(([id, t]) =>
    `<label class="chip"><input type="checkbox" data-shop="${id}"><span>${t}</span></label>`).join('')}</div>
    ${select('year', 'Spelår', [[1, 'År 1'], [2, 'År 2 eller senare']])}
    ${number('parsnipSeeds', 'Egna Parsnip-frön', 0, 9999)}
    ${number('strawberrySeeds', 'Egna Strawberry-frön', 0, 9999)}
  </fieldset>
  <fieldset><legend>Så säljer jag</legend>
    ${select('sell', 'Betalning', [['direct', 'I butik, samma dag'], ['shipping', 'Leveranslåda, nästa morgon']])}
    ${toggle('reinvest', 'Köp nya frön för det jag tjänar')}
    ${select('period', 'Räkna', [['season', 'Så om till måldagen'], ['first', 'Bara första skörden']])}
  </fieldset>
  <fieldset><legend>Skicklighet</legend>
    ${number('farming', 'Farming', 0, 10)}
    ${number('buff', 'Tillfällig bonus', 0, 4)}
    ${select('prof5', 'Yrke nivå 5', [['none', 'Inget eller Rancher'], ['tiller', 'Tiller']])}
    ${select('prof10', 'Yrke nivå 10', [['none', 'Inget'], ['artisan', 'Artisan'], ['agriculturist', 'Agriculturist']])}
    ${number('foraging', 'Foraging', 0, 10)}
    ${toggle('botanist', 'Botanist')}
  </fieldset>
  <fieldset><legend>Kvalitet och gödsel</legend>
    ${select('qualityMode', 'Skördens kvalitet', [['normal', 'Bara normal'], ['auto', 'Uppskatta från Farming'], ['manual', 'Egen andel guld']])}
    <label class="row range" data-row="quality"><span>Andel guld <output id="quality-out"></output></span><input type="range" min="0" max="100" data-bind="quality" data-type="int"></label>
    ${select('fertilizer', 'Gödsel', ferts, '<small id="fert-note"></small>')}
    ${toggle('fertilizerOwned', 'Ta gödseln från eget lager')}
  </fieldset>
  <fieldset><legend>Maskiner</legend>
    ${select('machine', 'Typ', Object.entries(MACHINES))}
    ${number('machines', 'Antal', 1, 500)}
    ${select('artisanSale', 'Betalning', [['direct', 'I butik, samma dag'], ['shipping', 'Leveranslåda, nästa morgon']])}
    ${select('cask', 'Lagra i cask till', [['silver', 'Silver'], ['gold', 'Guld'], ['iridium', 'Iridium']])}
    <small>Hur stor andel du förädlar väljer du inne i varje fåra.</small>
  </fieldset>
  <button type="button" class="ghost" id="reset">Börja om med en ny gård</button>`;
}

export function syncSetup(root, s, fert) {
  for (const el of root.querySelectorAll('[data-bind]')) {
    const v = s[el.dataset.bind];
    if (el.type === 'checkbox') el.checked = !!v;
    else if (document.activeElement !== el) el.value = v;
  }
  for (const el of root.querySelectorAll('[data-shop]')) el.checked = s.shops.includes(el.dataset.shop);
  const show = (key, on) => { root.querySelector(`[data-row="${key}"]`).hidden = !on; };
  show('prof5', s.farming >= 5);
  show('prof10', s.farming >= 10);
  show('botanist', s.foraging >= 10);
  show('quality', s.qualityMode === 'manual');
  show('cask', s.machine === 'cask');
  show('fertilizerOwned', s.fertilizer !== 'none' && !['deluxe', 'hyper'].includes(s.fertilizer));
  root.querySelector('#quality-out').textContent = s.quality + ' %';
  root.querySelector('#fert-note').textContent = ['deluxe', 'hyper'].includes(s.fertilizer)
    ? 'Har inget butikspris. Räknas som eget lager, 0 g.'
    : fert.used !== s.fertilizer ? fert.offer.note + ' Räknar utan gödsel.' : fert.offer.note;
}

export function readField(el) {
  if (el.type === 'checkbox') return el.checked;
  if (el.dataset.type === 'int' || el.dataset.bind === 'year') {
    const n = Number(el.value);
    if (el.value === '' || !Number.isInteger(n)) return undefined;
    if (el.min !== undefined && el.min !== '' && (n < +el.min || n > +el.max)) return undefined;
    return n;
  }
  return el.value;
}

const NAMES = {tiller: 'Tiller', artisan: 'Artisan', agriculturist: 'Agriculturist'};
export function assumptionLine(s, Economy) {
  const parts = ['År ' + (s.year < 2 ? '1' : '2+')];
  parts.push(s.shops.length ? s.shops.map((x) => SHOPS[x]).join(', ') : 'inga fröbutiker');
  if (s.parsnipSeeds) parts.push(s.parsnipSeeds + ' egna Parsnip-frön');
  if (s.strawberrySeeds) parts.push(s.strawberrySeeds + ' egna Strawberry-frön');
  if (s.sell !== DEFAULTS.sell) parts.push('leveranslåda');
  if (!s.reinvest) parts.push('ingen återinvestering');
  if (s.period === 'first') parts.push('bara första skörden');
  if (s.farming) parts.push('Farming ' + s.farming + (s.farming >= 5 && NAMES[s.prof5] ? ', ' + NAMES[s.prof5] : '') + (s.farming >= 10 && NAMES[s.prof10] ? ', ' + NAMES[s.prof10] : ''));
  if (s.qualityMode === 'auto') parts.push('uppskattad kvalitet');
  if (s.qualityMode === 'manual' && s.quality) parts.push(s.quality + ' % guld');
  if (s.fertilizer !== 'none') parts.push(Economy.fertilizerDefs[s.fertilizer].label);
  return parts.join(' · ');
}

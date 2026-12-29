import {parseFoodSource, listFood, FOOD_MODES} from './food-model.js';
import {glyph, hasGlyph} from './glyphs.js';

const PAGE = 24;
const nf = new Intl.NumberFormat('sv-SE', {maximumFractionDigits: 0});
const n2 = new Intl.NumberFormat('sv-SE', {maximumFractionDigits: 2});
const METHODS = {Hitta: '#8FC66B', Köp: '#FFC93C', Odla: '#F0453F', Fiska: '#6BB7E8', Laga: '#FF9A4D', Djur: '#FFF1D0', Fruktträd: '#FF7FA6', Tillverka: '#B68BE0'};
const cropOf = (name) => (name === 'Cranberries' ? 'Cranberry' : name);
const money = (v) => (v > 0 && v < 10 ? n2 : nf).format(v) + ' g';

export function createFoodView(root) {
  const f = {need: 200, mode: 'eat', early: true, methods: [], shop: '', query: ''};
  let data = null, limit = PAGE, failed = false;
  root.innerHTML = `<section class="head">
      <div class="answer" id="food-answer" aria-live="polite"></div>
      <form class="have"><div class="big-input wide"><label for="need">Energi jag behöver</label>
        <div><button type="button" data-need="-50" aria-label="Mindre energi">−</button><input id="need" inputmode="numeric" autocomplete="off"><button type="button" data-need="50" aria-label="Mer energi">+</button></div></div>
        <label class="row check early"><input type="checkbox" id="food-early"><span>Bara det jag kan få tag på vår år 1</span></label></form>
    </section>
    <section class="food-list">
      <div class="tools"><div class="seg" role="group" aria-label="Hur du får maten" id="food-mode">${Object.entries(FOOD_MODES).map(([k, v]) => `<button type="button" data-mode="${k}">${v.label}</button>`).join('')}</div>
        <label class="pick"><span class="sr">Butik</span><select id="food-shop"></select></label>
        <input type="search" id="food-query" placeholder="Sök mat eller plats" aria-label="Sök mat eller plats" autocomplete="off"></div>
      <div class="chips" id="food-methods">${Object.entries(METHODS).map(([m, c]) => `<label class="chip"><input type="checkbox" value="${m}"><span><i style="background:${c}"></i>${m}</span></label>`).join('')}</div>
      <div class="meal grid meal-head"><span id="food-count"></span><span id="food-axis"></span><span id="food-cost"></span></div>
      <div id="meals"></div><button type="button" class="more" id="food-more" hidden></button>
      <p class="fineprint">Normal kvalitet, utan yrkesbonus. Vagnen och Krobus lördagslåda har rörliga priser och räknas bara när du väljer dem. Odlat räknar frökostnad delat på en säsongs garanterade skörd från dag 1.</p>
    </section>`;
  const $ = (id) => root.querySelector('#' + id);

  function draw() {
    if (!data) { $('food-answer').innerHTML = failed ? '<div><h1>Matdatan kunde inte läsas.</h1><p>Starta servern från repots rot så att web/food.js går att nå.</p></div>' : ''; return; }
    if (document.activeElement !== $('need')) $('need').value = f.need;
    $('food-early').checked = f.early;
    for (const b of $('food-mode').children) b.setAttribute('aria-pressed', b.dataset.mode === f.mode);
    const shops = data.shops.filter((x) => !f.early || data.startShops.includes(x));
    if (f.shop && !shops.includes(f.shop)) f.shop = '';
    $('food-shop').innerHTML = '<option value="">Alla butiker</option>' + shops.map((x) => `<option${x === f.shop ? ' selected' : ''}>${x}</option>`).join('');
    const list = listFood(data, f);
    const best = list[0];
    const how = {eat: 'Ät', buy: 'Köp', grow: 'Odla'}[f.mode];
    $('food-answer').innerHTML = best ? `<div><h1>${how} ${best.count} ${best.name}.</h1>
      <p>Det ger ${nf.format(best.count * best.energy)} energi och ${nf.format(best.count * best.health)} hälsa för <b>${money(best.cost)}</b> i ${FOOD_MODES[f.mode].cost}.${best.shop ? ' Finns hos ' + best.shop + '.' : ''}</p>
      <p class="why">${list[1] ? `Näst billigast är ${list[1].count} ${list[1].name} för ${money(list[1].cost)}.` : ''}</p></div>`
      : '<div><h1>Inget passar.</h1><p>Ta bort ett filter eller byt sätt att få maten.</p></div>';
    $('food-count').textContent = list.length + ' val';
    $('food-axis').textContent = 'Varje bit är en portion. Linjen är ' + f.need + ' energi.';
    $('food-cost').textContent = FOOD_MODES[f.mode].cost.replace(/^./, (c) => c.toUpperCase());
    const shown = list.slice(0, limit);
    const max = f.need * 1.5;
    $('meals').innerHTML = shown.map((m) => {
      const w = Math.min(100, m.energy / max * 100);
      const bits = Math.min(m.count, 60);
      return `<div class="meal grid"><div class="food-name${hasGlyph(cropOf(m.name)) ? ' has-glyph' : ''}">${hasGlyph(cropOf(m.name)) ? glyph(cropOf(m.name), 26) : ''}<b><a target="_blank" rel="noopener" href="https://stardewvalleywiki.com/${encodeURIComponent(m.name.split(' · ')[0].replaceAll(' ', '_'))}">${m.name}</a></b><small title="${m.source}">${m.source}</small></div>
        <div class="soil portions" role="img" aria-label="${m.count} portioner à ${m.energy} energi">${Array.from({length: bits}, () => `<i style="width:${w}%;background:${METHODS[m.type]}"></i>`).join('')}<u style="left:${100 / 1.5}%"></u><em>${m.count} × ${m.energy}</em></div>
        <div class="result"><b>${money(m.cost)}</b><small>${n2.format(m.perEnergy)} g per energi</small></div></div>`;
    }).join('');
    $('food-more').hidden = list.length <= limit;
    $('food-more').textContent = `Visa ${Math.min(PAGE, list.length - limit)} till`;
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.need) f.need = Math.max(10, Math.min(2000, f.need + Number(b.dataset.need)));
    else if (b.dataset.mode) { f.mode = b.dataset.mode; limit = PAGE; }
    else if (b.id === 'food-more') limit += PAGE;
    else return;
    draw();
  });
  root.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'need') { const n = Number(t.value.replace(/\s/g, '')); if (!Number.isInteger(n) || n < 1 || n > 2000) return; f.need = n; }
    else if (t.id === 'food-early') f.early = t.checked;
    else if (t.id === 'food-shop') f.shop = t.value;
    else if (t.id === 'food-query') f.query = t.value.trim().toLowerCase();
    else if (t.closest('#food-methods')) f.methods = [...root.querySelectorAll('#food-methods input:checked')].map((x) => x.value);
    limit = PAGE;
    draw();
  });
  root.addEventListener('focusout', (e) => { if (e.target.id === 'need') e.target.value = f.need; });
  root.addEventListener('submit', (e) => { e.preventDefault(); document.activeElement.blur(); });

  return {
    async show() {
      if (!data && !failed) {
        try {
          const res = await fetch('../../web/food.js');
          if (!res.ok) throw new Error(res.status);
          data = parseFoodSource(await res.text());
        } catch { failed = true; }
      }
      draw();
    }
  };
}

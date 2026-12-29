window.Eat = (function () {
  'use strict';
  const M = window.Model, G = window.Glyphs, D = window.FoodData;
  const root = document.getElementById('eat');
  const $ = (id) => document.getElementById(id);
  const f = {need: 200, stat: 'energy', mode: 'buy', early: true, shops: new Set(), ways: new Set(), query: '', sort: 'total', limit: 14, pick: null};
  const num = (n, d) => n.toLocaleString('sv-SE', {maximumFractionDigits: d || 0});
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const MODES = {eat: 'äta det jag har', buy: 'köpa', grow: 'odla'};
  const WAYS = ['Hitta', 'Köp', 'Odla', 'Fiska', 'Laga', 'Djur', 'Fruktträd', 'Tillverka'];
  const SHOPS = [...new Set(Object.values(D.offers).flatMap(Object.keys))];
  let built = false;

  function build() {
    const box = (kind, v) => '<label class="tick"><input type="checkbox" data-kind="' + kind + '" value="' + esc(v) + '"><span>' + esc(v) + '</span></label>';
    root.innerHTML = '<form class="ask" autocomplete="off"><p class="sentence">'
      + '<span class="clause">Jag behöver <label><span class="sr">Hur mycket</span><input id="f-need" class="w3" inputmode="numeric" value="200"></label></span> '
      + '<span class="clause"><label><span class="sr">Energi eller hälsa</span><select id="f-stat"><option value="energy">energi</option><option value="health">hälsa</option></select></label></span> '
      + '<span class="clause">och tänker <label><span class="sr">Hur</span><select id="f-mode">' + Object.entries(MODES).map(([v, l]) => '<option value="' + v + '"' + (v === 'buy' ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label></span></p>'
      + '<button type="button" class="terms-toggle" id="f-toggle" aria-expanded="false" aria-controls="f-terms"><span>Källor</span><span class="terms-now" id="f-now"></span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m2 4 4 4 4-4"/></svg></button></form>'
      + '<section class="terms two" id="f-terms" aria-label="Källor" hidden><fieldset><legend>Hur jag får tag i det</legend><div class="ticks-list">' + WAYS.map((w) => box('ways', w)).join('') + '</div></fieldset>'
      + '<fieldset><legend>Butiker</legend><div class="ticks-list">' + SHOPS.map((s) => box('shops', s)).join('') + '</div></fieldset></section>'
      + '<div class="work"><section class="menu" aria-label="Mat"><div class="menu-head"><label class="find"><span class="sr">Sök mat eller plats</span><input id="f-query" type="search" placeholder="Sök mat eller plats"></label>'
      + '<label class="tick"><input type="checkbox" id="f-early" checked><span>Bara sådant som finns i början av spelet</span></label>'
      + '<label class="sorter">Sortera <select id="f-sort"><option value="total">Billigast</option><option value="rate">Minst guld per poäng</option><option value="energy">Mest energi</option><option value="health">Mest hälsa</option><option value="sell">Lägst säljpris</option><option value="name">Namn</option></select></label></div>'
      + '<ol class="foods" id="foods"></ol><div class="rest" id="f-rest"></div></section><aside class="slip" id="f-slip" aria-label="Matlapp"></aside></div>';
    root.addEventListener('submit', (e) => e.preventDefault());
    root.addEventListener('input', onInput);
    root.addEventListener('focusout', (e) => { if (e.target.id === 'f-need') { e.target.value = f.need; e.target.removeAttribute('aria-invalid'); } });
    root.addEventListener('click', onClick);
    built = true;
  }

  function onInput(e) {
    const el = e.target;
    if (el.id === 'f-need') { const n = +el.value; const ok = Number.isInteger(n) && n >= 1 && n <= 9999; if (!ok) { el.setAttribute('aria-invalid', 'true'); return; } el.removeAttribute('aria-invalid'); f.need = n; }
    if (el.id === 'f-stat') f.stat = el.value;
    if (el.id === 'f-mode') f.mode = el.value;
    if (el.id === 'f-query') f.query = el.value.trim().toLowerCase();
    if (el.id === 'f-sort') f.sort = el.value;
    if (el.id === 'f-early') f.early = el.checked;
    if (el.dataset.kind) f[el.dataset.kind][el.checked ? 'add' : 'delete'](el.value);
    f.limit = 14; f.pick = null;
    draw();
  }

  function onClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'f-toggle') { const open = $('f-terms').hidden; $('f-terms').hidden = !open; b.setAttribute('aria-expanded', open); }
    if (b.id === 'f-more') { f.limit += 30; draw(); }
    if (b.id === 'f-clear') { f.query = ''; f.early = false; f.shops.clear(); f.ways.clear(); $('f-query').value = ''; $('f-early').checked = false; root.querySelectorAll('[data-kind]').forEach((x) => { x.checked = false; }); draw(); }
    if (b.dataset.food) { f.pick = b.dataset.food; draw(); root.querySelector('[data-food="' + CSS.escape(f.pick) + '"]').focus({preventScroll: true}); }
  }

  const verb = {eat: 'Ät', buy: 'Köp', grow: 'Så'};
  function draw() {
    const list = M.foodRows(f), shown = list.slice(0, f.limit);
    const top = Math.max(1, ...shown.map((r) => r.total));
    const pick = list.find((r) => r.name === f.pick) || list[0];
    const stat = f.stat === 'health' ? 'hälsa' : 'energi';
    $('f-now').textContent = [f.ways.size ? [...f.ways].join(', ') : 'alla sätt', f.shops.size ? [...f.shops].join(', ') : f.early ? 'butiker nära byn' : 'alla butiker'].join(' · ');
    $('foods').innerHTML = shown.map((r) => '<li' + (r === pick ? ' class="on"' : '') + '><button type="button" class="pick" data-food="' + esc(r.name) + '" aria-pressed="' + (r === pick) + '">' + G.food(r.name, r.type)
      + '<span class="nm">' + esc(r.name) + '</span></button><span class="meter" aria-hidden="true"><i style="transform:scaleX(' + Math.max(0.004, r.total / top) + ')"></i></span>'
      + '<span class="v">' + num(r.count) + ' st</span><span class="v cash">' + num(r.total) + ' g</span><span class="src">' + num(r.energy) + ' energi, ' + num(r.health) + ' hälsa. ' + esc(r.source) + '</span></li>').join('');
    $('f-rest').innerHTML = !list.length
      ? '<div class="empty"><h2>Ingen mat passar</h2><p>Sökningen och källorna utesluter allt.</p><button type="button" class="solid" id="f-clear">Visa all mat</button></div>'
      : list.length > shown.length ? '<button type="button" class="more" id="f-more">Visa fler av ' + num(list.length) + '</button>' : '';
    if (!pick) { $('f-slip').innerHTML = '<div class="slip-none"><h2>Inget valt</h2></div>'; return; }
    const got = pick.count * pick.per;
    const why = {
      eat: 'Du avstår från ' + num(pick.sell) + ' g styck om du äter i stället för att sälja.',
      buy: 'Billigast hos ' + pick.shop + ', ' + num(pick.unit) + ' g styck.',
      grow: 'Ett frö för ' + num(pick.unit) + ' g ger ' + num(pick.seeds) + ' st om det sås dag 1 och skördas säsongen ut.'
    }[f.mode];
    $('f-slip').innerHTML = '<div class="slip-body"><h2>' + G.food(pick.name, pick.type) + '<span>' + verb[f.mode] + ' ' + num(pick.count) + ' ' + esc(pick.name) + '</span></h2><p class="lede">' + esc(why) + '</p>'
      + '<dl class="facts"><div><dt>Kostar</dt><dd class="hot">' + num(pick.total) + ' g</dd></div><div><dt>Ger</dt><dd>' + num(got) + ' ' + stat + '</dd></div><div><dt>Guld per poäng</dt><dd>' + num(pick.rate, 2) + ' g</dd></div></dl>'
      + '<section><h3>Var det finns</h3><p>' + esc(pick.source) + '.</p></section>'
      + '<section><p class="fine">Normal kvalitet utan yrkesbonus. Handelsvagnens och Krobus priser varierar och räknas bara om du väljer dem. Arbetstid ingår inte.</p>'
      + '<p class="fine"><a target="_blank" rel="noopener" href="https://stardewvalleywiki.com/' + encodeURIComponent(pick.name.split(' · ')[0].replaceAll(' ', '_')) + '">' + esc(pick.name) + ' på wikin</a></p></section></div>';
  }

  return {show() { if (!built) build(); draw(); }};
})();

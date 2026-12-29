// web/food.js draws straight to the DOM and exports nothing. The prototype reads
// the file as text and evaluates only its data section, so the numbers have one source.
export function parseFoodSource(text) {
  const end = text.indexOf('const el=');
  if (end < 0) throw new Error('web/food.js har ändrat struktur');
  const data = new Function(text.slice(0, end) + ';return {food, offers, locationsFood, crops}')();
  const startShops = new Function('return ' + text.match(/startShops=(\[[^\]]*\])/)[1])();
  const earlyList = text.match(/earlyList='([^']*)'/)[1].split('|');
  return {...data, startShops, earlyList, shops: [...new Set(Object.values(data.offers).flatMap(Object.keys))]};
}

const VARIABLE_PRICE = ['Traveling Cart', 'Krobus · lördag'];
export const FOOD_MODES = {
  eat: {label: 'Äta det jag har', cost: 'utebliven försäljning'},
  buy: {label: 'Köpa', cost: 'butikspris'},
  grow: {label: 'Odla', cost: 'frökostnad'}
};

// The unit costs follow drawF() in web/food.js line for line.
export function listFood(data, f) {
  const out = [];
  for (const [name, [energy, health, sell, type]] of Object.entries(data.food)) {
    const crop = data.crops.find((x) => x.name === (name === 'Cranberries' ? 'Cranberry' : name));
    const seed = type === 'Odla' && crop?.seed > 0 ? crop.seed : null;
    const where = data.locationsFood[name];
    const ways = [type];
    if ((type !== 'Hitta' && where) || ['Seaweed', 'Joja Cola'].includes(name)) ways.push('Hitta');
    const prices = Object.entries(data.offers[name] || {})
      .filter(([k]) => (!f.early || data.startShops.includes(k)) && (!f.shop || f.shop === k))
      .sort((a, b) => a[1] - b[1]);
    if (f.early && !data.earlyList.includes(name) && !prices.length) continue;
    if (f.shop && !prices.length) continue;
    if (prices.length) ways.push('Köp');
    if (f.methods.length && !f.methods.some((x) => ways.includes(x))) continue;
    const buy = prices.find(([k]) => f.shop || !VARIABLE_PRICE.includes(k)) || null;
    const harvested = seed ? crop.yieldCount * (1 + (crop.regrow ? Math.floor((27 - crop.growth) / crop.regrow) : 0)) : 0;
    const source = [...(type === 'Köp' ? [] : [type]), where,
      ...prices.map(([k, v]) => k + ' ' + (VARIABLE_PRICE.includes(k) ? 'från ' : '') + v + ' g')].filter(Boolean).join(' · ');
    if (f.query && !(name + ' ' + source).toLowerCase().includes(f.query)) continue;
    if (!(energy > 0)) continue;
    const unit = f.mode === 'eat' ? sell : f.mode === 'buy' ? (buy ? buy[1] : null) : (harvested ? seed / harvested : null);
    if (unit == null || (f.mode === 'buy' && !unit)) continue;
    const count = Math.ceil(f.need / energy);
    out.push({
      name, energy, health, type, unit, count, source, shop: f.mode === 'buy' ? buy[0] : null,
      perEnergy: unit / energy, cost: unit * count
    });
  }
  return out.sort((a, b) => a.cost - b.cost || a.count - b.count || a.name.localeCompare(b.name));
}

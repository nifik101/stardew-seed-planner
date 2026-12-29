// Egna växtsymboler: ett fåtal former, en färg per gröda. Inga spelbilder används.
window.Glyphs = (function () {
  'use strict';
  const leaf = '#3f8f4f';
  const SHAPES = {
    root: (c) => `<path d="M10 3c0-2 2-2 3-2M10 3C10 1 8 1 7 1" stroke="${leaf}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M5 7c0-3 10-3 10 0 0 5-3 9-5 12C8 16 5 12 5 7Z" fill="${c}"/>`,
    bulb: (c) => `<path d="M10 5V1M10 4c1-2 3-3 4-3" stroke="${leaf}" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="10" cy="12" r="7" fill="${c}"/>`,
    tuber: (c) => `<rect x="2" y="5" width="16" height="11" rx="5.5" transform="rotate(-24 10 10)" fill="${c}"/><path d="M7 9h.1M11 12h.1M13 7h.1" stroke="#0005" stroke-width="2" stroke-linecap="round"/>`,
    head: (c) => `<path d="M2 12c0 5 4 7 8 7s8-2 8-7c-2 0-3 1-4 2H6c-1-1-2-2-4-2Z" fill="${leaf}"/><circle cx="6.5" cy="9" r="4" fill="${c}"/><circle cx="13.5" cy="9" r="4" fill="${c}"/><circle cx="10" cy="6" r="4.4" fill="${c}"/>`,
    greens: (c) => `<path d="M10 19C4 17 1 12 3 6c3 0 5 2 7 5 2-3 4-5 7-5 2 6-1 11-7 13Z" fill="${c}"/><path d="M10 19C7 13 7 6 10 1c3 5 3 12 0 18Z" fill="${c}"/><path d="M10 6v12" stroke="#fff9" stroke-width="1.4" stroke-linecap="round"/>`,
    berries: (c) => `<path d="M10 6V1" stroke="${leaf}" stroke-width="2" stroke-linecap="round"/><circle cx="6" cy="9" r="4" fill="${c}"/><circle cx="14" cy="9" r="4" fill="${c}"/><circle cx="10" cy="15" r="4" fill="${c}"/>`,
    round: (c) => `<path d="M10 5c0-2 1-4 3-4" stroke="${leaf}" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="10" cy="12" r="7.5" fill="${c}"/><path d="M10 4.8v14.4M6 6c-2 4-2 8 0 12M14 6c2 4 2 8 0 12" stroke="#0002" stroke-width="1.3" fill="none"/>`,
    pod: (c) => `<path d="M4 2c0 9 5 15 13 16C17 9 12 3 4 2Z" fill="${c}"/><path d="M7 6.500c1 3 4 6 7 8" stroke="#fff7" stroke-width="1.6" stroke-linecap="round" stroke-dasharray=".1 3.200" fill="none"/>`,
    fruit: (c) => `<path d="M6 4h8l-4-3Z" fill="${leaf}"/><path d="M4 6c2-3 10-3 12 0 1 5-3 10-6 13C7 16 3 11 4 6Z" fill="${c}"/><path d="M8 8h.1M12 8h.1M10 12h.1" stroke="#fff9" stroke-width="1.8" stroke-linecap="round"/>`,
    star: (c) => `<path d="m10 1 2.700 5.800 6.300.7-4.700 4.300 1.300 6.200L10 14.900 4.400 18l1.300-6.200L1 7.500l6.300-.7Z" fill="${c}" stroke="${c}" stroke-linejoin="round"/>`,
    flower: (c) => `<g fill="${c}"><circle cx="10" cy="4.500" r="3.500"/><circle cx="15.200" cy="8.300" r="3.500"/><circle cx="13.200" cy="14.500" r="3.500"/><circle cx="6.800" cy="14.500" r="3.500"/><circle cx="4.800" cy="8.300" r="3.500"/></g><circle cx="10" cy="10" r="3" fill="#5b2f1f"/>`,
    grain: (c) => `<path d="M10 19V6" stroke="${leaf}" stroke-width="2" stroke-linecap="round"/><g fill="${c}"><ellipse cx="10" cy="3.500" rx="2" ry="3"/><ellipse cx="6.500" cy="7.500" rx="2" ry="3" transform="rotate(-28 6.500 7.500)"/><ellipse cx="13.500" cy="7.500" rx="2" ry="3" transform="rotate(28 13.500 7.500)"/><ellipse cx="6.500" cy="12.500" rx="2" ry="3" transform="rotate(-28 6.500 12.500)"/><ellipse cx="13.500" cy="12.500" rx="2" ry="3" transform="rotate(28 13.500 12.500)"/></g>`,
    cone: (c) => `<path d="M10 3V1" stroke="${leaf}" stroke-width="2" stroke-linecap="round"/><path d="M10 2c4 2 6 5 6 9s-3 7-6 8c-3-1-6-4-6-8s2-7 6-9Z" fill="${c}"/><path d="M5 8c2 2 3 2 5 0 2 2 3 2 5 0M4.500 12.500c2 2 3.500 2 5.500 0 2 2 3.500 2 5.500 0" stroke="#0003" stroke-width="1.300" fill="none"/>`,
    bowl: (c) => `<path d="M7 6c-1.500-1.500 1-2.500 0-4.500M11 6c-1.500-1.500 1-2.500 0-4.500" stroke="${c}" stroke-width="1.500" fill="none" stroke-linecap="round"/><path d="M1.500 9h17c0 4-2 7-5 8.500h-7c-3-1.500-5-4.500-5-8.500Z" fill="${c}"/>`,
    fish: (c) => `<path d="M1.500 10c3-5 9-6 13-1.500l4-3v9l-4-3C10.500 16 4.500 15 1.500 10Z" fill="${c}"/><circle cx="6" cy="9" r="1.100" fill="#fff"/>`,
    egg: (c) => `<path d="M10 2c4 0 6.500 6 6.500 10a6.500 6.500 0 0 1-13 0C3.500 8 6 2 10 2Z" fill="${c}"/>`,
    packet: (c) => `<rect x="4" y="2" width="12" height="16" rx="1.500" fill="${c}"/><path d="M4 6h12" stroke="#0003" stroke-width="1.400"/><circle cx="10" cy="12" r="2.600" fill="#fff9"/>`
  };
  const CROPS = {
    Parsnip: ['root', '#e2b765'], 'Green Bean': ['pod', '#5fa845'], Cauliflower: ['head', '#cfc6a4'], Potato: ['tuber', '#b98350'],
    Garlic: ['bulb', '#b9aabf'], Kale: ['greens', '#3c8a55'], Rhubarb: ['greens', '#c0395a'], Strawberry: ['fruit', '#e03a45'],
    'Blue Jazz': ['flower', '#3f74d8'], Tulip: ['flower', '#e0568b'], 'Unmilled Rice': ['grain', '#c2b25a'], Blueberry: ['berries', '#3d5bc4'],
    Corn: ['cone', '#e8b021'], 'Hot Pepper': ['pod', '#dd3b2a'], Radish: ['bulb', '#d63864'], 'Red Cabbage': ['head', '#8e3f8f'],
    Starfruit: ['star', '#e9a800'], Melon: ['round', '#ec7f8e'], Poppy: ['flower', '#ea6a21'], Hops: ['cone', '#86b23c'],
    Sunflower: ['flower', '#e7a90f'], Wheat: ['grain', '#d29a2c'], Tomato: ['round', '#dc3a2c'], 'Summer Spangle': ['flower', '#d857a8'],
    Amaranth: ['grain', '#a63a78'], Artichoke: ['cone', '#6d9a62'], Beet: ['bulb', '#8d2350'], 'Bok Choy': ['greens', '#66a94a'],
    Cranberry: ['berries', '#c2233f'], Eggplant: ['pod', '#5d3a8c'], 'Fairy Rose': ['flower', '#b06ad6'], Grape: ['berries', '#7b45a6'],
    Pumpkin: ['round', '#e8791c'], Yam: ['tuber', '#b5532c'], 'Ancient Fruit': ['fruit', '#3aa0b8'], 'Cactus Fruit': ['fruit', '#cf4f9a'],
    Pineapple: ['cone', '#e0a21a'], 'Taro Root': ['tuber', '#8a6a7e'], Fiber: ['grain', '#5f9a3f'], 'Coffee Bean': ['berries', '#8a4a2a'],
    'Mixed Seeds': ['packet', '#9a8455'], 'Spring Seeds': ['packet', '#6fb052'], 'Summer Seeds': ['packet', '#e0ae1c'],
    'Fall Seeds': ['packet', '#d2712b'], 'Winter Seeds': ['packet', '#6f9fc4'], Carrot: ['root', '#ea7d22'],
    'Summer Squash': ['pod', '#dda51d'], Broccoli: ['head', '#4f9446'], Powdermelon: ['round', '#8fb6d4'],
    'Qi Fruit': ['round', '#2f8fae'], 'Sweet Gem Berry': ['fruit', '#c93f86'], 'Tea Leaves': ['greens', '#6aa35a']
  };
  const TYPES = {
    Fiska: ['fish', '#5f93b8'], Tillverka: ['packet', '#a8743f'], Djur: ['egg', '#d9b98a'], Fruktträd: ['bulb', '#dc5a3a'],
    Laga: ['bowl', '#c9762f'], Hitta: ['greens', '#5b9a4a'], Köp: ['packet', '#7a6bb0'], Odla: ['greens', '#4a9a55']
  };
  const draw = (pair) => '<svg class="glyph" viewBox="0 0 20 20" aria-hidden="true">' + SHAPES[pair[0]](pair[1]) + '</svg>';
  return {
    crop: (name) => draw(CROPS[name] || ['packet', '#9a8455']),
    food: (name, type) => draw(CROPS[name === 'Cranberries' ? 'Cranberry' : name] || TYPES[type] || TYPES.Laga)
  };
})();

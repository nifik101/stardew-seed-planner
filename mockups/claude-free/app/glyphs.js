// Original paper-cut produce, drawn for this prototype. Each crop is one shape
// family plus its own two colours, so a harvest is recognisable at 14 px.
const L = 'var(--leaf)';
const SHAPES = {
  root: `<path fill="${L}" d="M12 9C9 7 7 4 8 1c3 1 4 3 4 5 0-3 2-5 5-5 0 4-2 6-5 8z"/><path fill="currentColor" d="M5.5 11c0-3 3-4.500 6.500-4.500s6.500 1.500 6.500 4.500c0 5-4.500 8.500-6 12.500-.3.700-.7.700-1 0-1.500-4-6-7.500-6-12.500z"/>`,
  tuber: `<path fill="currentColor" d="M3 14C2 8 7 5 12 5.500s10 3 9 9-6 7-10 6.500S3.500 18 3 14z"/><path fill="#0004" d="M8 11.500a1 1 0 1 0 .1 0zM15 10a1 1 0 1 0 .1 0zM13 16a1 1 0 1 0 .1 0z"/>`,
  bulb: `<path fill="${L}" d="M10.500 8 11 1h2l.5 7z"/><path fill="currentColor" d="M12 6c1 3 8 4 8 10 0 4-3.500 6-8 6s-8-2-8-6c0-6 7-7 8-10z"/><path stroke="#0003" stroke-width="1.200" fill="none" d="M12 9v12M8.500 12c-1.500 3-1.300 6 .5 9M15.500 12c1.500 3 1.300 6-.5 9"/>`,
  head: `<path fill="${L}" d="M1 13c4-3 7 0 11 4 4-4 7-7 11-4-1 6-5 10-11 10S2 19 1 13z"/><path fill="currentColor" d="M4.500 13a4 4 0 0 1 2.300-6A5.500 5.500 0 0 1 17.200 7a4 4 0 0 1 2.300 6c-1.500 3.500-4 5-7.500 5s-6-1.500-7.500-5z"/>`,
  leafy: `<path fill="currentColor" d="M12 23C4 20 2 13 5 6c3 1 4 2 5 4 0-4 .5-7 2-9 1.500 2 2 5 2 9 1-2 2-3 5-4 3 7 1 14-7 17z"/><path stroke="${L}" stroke-width="1.600" fill="none" stroke-linecap="round" d="M12 22V9M12 18l-4-5M12 18l4-5"/>`,
  stalk: `<path fill="currentColor" d="M8 23 6.500 9h3L11 23zM13 23l1.500-14h3L16 23z"/><path fill="${L}" d="M8 11C2 10 1 5 4 1c3 0 7 2 7 6 0 2-1 4-3 4zM16 11c6-1 7-6 4-10-3 0-7 2-7 6 0 2 1 4 3 4z"/>`,
  berry: `<path fill="currentColor" d="M12 23C6 20 2.500 14 4 9c3-3 13-3 16 0 1.500 5-2 11-8 14z"/><path fill="${L}" d="M12 3l2 3 5-1-2 4-5-1-5 1-2-4 5 1z"/><path fill="#fff8" d="M8.500 12h1.200v2H8.500zM14.300 12h1.200v2h-1.200zM11.400 15.500h1.200v2h-1.200z"/>`,
  cluster: `<path fill="${L}" d="M11 7c-4 1-7-1-8-5 4-1 7 0 9 3 1-2 3-4 6-4 0 4-3 6-7 6z"/><g fill="currentColor"><circle cx="7" cy="11" r="4"/><circle cx="17" cy="11" r="4"/><circle cx="12" cy="12" r="4"/><circle cx="9" cy="17" r="4"/><circle cx="15" cy="17" r="4"/></g><g fill="#fff6"><circle cx="6" cy="10" r="1"/><circle cx="16" cy="10" r="1"/><circle cx="8" cy="16" r="1"/><circle cx="14" cy="16" r="1"/></g>`,
  round: `<circle cx="12" cy="14" r="9" fill="currentColor"/><path fill="${L}" d="M11 7c-3-1-5 0-6 2 1-4 4-5 6-4l0-3h2l.3 3c3-1 5 0 6 3-3-1-5-1-6-1z"/><path stroke="#0002" stroke-width="1.500" fill="none" d="M8 8c-2 4-2 9 0 13M16 8c2 4 2 9 0 13"/>`,
  star: `<path fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="m12 2 3 6.500 7 .8-5.200 4.800L18.300 21 12 17.500 5.700 21l1.500-6.900L2 9.300l7-.8z"/>`,
  long: `<path fill="currentColor" d="M15.500 6.500c4 1.500 4 6 1 10-3 4-8 6.500-12.500 6-.8-.1-1-1-.3-1.400 4-2.600 4.800-5.600 5.800-9.100 1-3.500 3-6.500 6-5.500z"/><path fill="${L}" d="M11.500 8.500c1-3 3-4 4.500-4L18 1l1.800 1L18 5.300c1.500 1 1.800 3 1 5-2-2.300-4.500-2.800-7.500-1.800z"/>`,
  ear: `<path fill="currentColor" d="M12 1c3.500 3 4.500 7 4.500 11S15 20 12 21c-3-1-4.500-5-4.500-9S8.500 4 12 1z"/><path fill="${L}" d="M12 23C5 21 3 15 4 9c4 2 7 6 8 14zM12 23c7-2 9-8 8-14-4 2-7 6-8 14z"/>`,
  pod: `<path fill="currentColor" d="M20 3c2 8-3 17-14 19-2 .4-3-.8-2-2.300C8 14 12 12 14 6c.8-2.500 5-5 6-3z"/><g fill="#fff5"><circle cx="16.500" cy="8.500" r="1.700"/><circle cx="13.500" cy="13" r="1.700"/><circle cx="9.500" cy="17" r="1.700"/></g>`,
  flower: `<path stroke="${L}" stroke-width="2" d="M12 12v11"/><path fill="${L}" d="M12 21c-4 0-6-2-6-5 4 0 6 2 6 5z"/><g fill="currentColor"><circle cx="12" cy="4.500" r="3.700"/><circle cx="6.500" cy="8.500" r="3.700"/><circle cx="17.500" cy="8.500" r="3.700"/><circle cx="8.700" cy="14" r="3.700"/><circle cx="15.300" cy="14" r="3.700"/></g><circle cx="12" cy="9.500" r="3" fill="#ffe27a"/>`,
  tulip: `<path stroke="${L}" stroke-width="2" d="M12 12v11"/><path fill="${L}" d="M12 22C7 21 5 17 5 13c4 1 7 4 7 9z"/><path fill="currentColor" d="M5 2l3.500 3L12 1l3.500 4L19 2c1.500 7-1 12-7 12S3.500 9 5 2z"/>`,
  grain: `<path stroke="${L}" stroke-width="1.800" d="M12 10v13"/><g fill="currentColor"><path d="M12 1c2 2 2 5 0 7-2-2-2-5 0-7zM11 11C8 11 6 9 6 6c3 0 5 2 5 5zM13 11c3 0 5-2 5-5-3 0-5 2-5 5zM11 17c-3 0-5-2-5-5 3 0 5 2 5 5zM13 17c3 0 5-2 5-5-3 0-5 2-5 5z"/></g>`
};

const CROPS = {
  Parsnip: ['root', '#F4DFA0'], 'Green Bean': ['pod', '#8FD05A'], Cauliflower: ['head', '#FFF6E0'], Potato: ['tuber', '#D9A766'],
  Garlic: ['bulb', '#F3ECF4'], Kale: ['leafy', '#4FA66B', '#CFEBB5'], Rhubarb: ['stalk', '#E0526E'], Strawberry: ['berry', '#F0453F'],
  'Blue Jazz': ['flower', '#6BA4FF'], Tulip: ['tulip', '#FF7FA6'], 'Unmilled Rice': ['grain', '#EAD9A6'], Blueberry: ['cluster', '#5C7CF0'],
  Corn: ['ear', '#FFD34A'], 'Hot Pepper': ['long', '#FF5A36'], Radish: ['root', '#EE5A86'], 'Red Cabbage': ['head', '#B15BC4'],
  Starfruit: ['star', '#FFE14D'], Melon: ['round', '#FF9FA0'], Poppy: ['tulip', '#FF6B3D'], Hops: ['cluster', '#B7DD6B'],
  Sunflower: ['flower', '#FFC62E'], Wheat: ['grain', '#F0C35A'], Tomato: ['round', '#FF4F38'], 'Summer Spangle': ['tulip', '#FF9BD2'],
  Amaranth: ['grain', '#D94C7F'], Artichoke: ['head', '#8DBB74'], Beet: ['root', '#C23B62'], 'Bok Choy': ['leafy', '#D8EFC2', '#4FA66B'],
  Cranberry: ['cluster', '#E93A4B'], Eggplant: ['long', '#9A62D8'], 'Fairy Rose': ['flower', '#FFB3DC'], Grape: ['cluster', '#A86BE0'],
  Pumpkin: ['round', '#FF8A2B'], Yam: ['root', '#D9743A'], 'Ancient Fruit': ['round', '#5FC8E8'], 'Cactus Fruit': ['tuber', '#F06FA0'],
  Pineapple: ['ear', '#FFB938'], 'Taro Root': ['tuber', '#B58BB0'], Fiber: ['leafy', '#9CCB57', '#5C8C3A'], 'Coffee Bean': ['cluster', '#C98A5A'],
  'Mixed Seeds': ['tuber', '#C9B78A'], 'Spring Seeds': ['leafy', '#A9DD7A'], 'Summer Seeds': ['leafy', '#F3CE52', '#6E9A3A'],
  'Fall Seeds': ['leafy', '#F0A052', '#6E7A3A'], 'Winter Seeds': ['leafy', '#BFE3F5', '#5C8CA8'], Carrot: ['root', '#FF9440'],
  'Summer Squash': ['long', '#FFDC52'], Broccoli: ['head', '#56A84E'], Powdermelon: ['round', '#CFE8F5'], 'Qi Fruit': ['round', '#4BE0D0'],
  'Sweet Gem Berry': ['berry', '#FF5FA8'], 'Tea Leaves': ['leafy', '#7CBF6A', '#3F7A45']
};

export const cropColor = (name) => (CROPS[name] || CROPS.Parsnip)[1];
export const hasGlyph = (name) => name in CROPS;
const leafColor = (name) => (CROPS[name] || [])[2] || '#4E9A54';
const shapeOf = (name) => (CROPS[name] || CROPS.Parsnip)[0];

export function glyph(name, size, cls = '') {
  return `<svg class="glyph ${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" style="color:${cropColor(name)};--leaf:${leafColor(name)}" aria-hidden="true">${SHAPES[shapeOf(name)]}</svg>`;
}

// Nested in a larger svg, centred on x and standing on y.
export function glyphAt(name, x, y, size) {
  return `<svg x="${(x - size / 2).toFixed(1)}" y="${(y - size).toFixed(1)}" width="${size}" height="${size}" viewBox="0 0 24 24" style="color:${cropColor(name)};--leaf:${leafColor(name)}">${SHAPES[shapeOf(name)]}</svg>`;
}

(function () {
  const palette = {
    Parsnip: ['#e6d3a1', '#c4a15a'],
    'Green Bean': ['#7dae4a', '#3f6b28'],
    Cauliflower: ['#f2efe4', '#c9c2ae'],
    Potato: ['#c4a06a', '#8a6840'],
    Garlic: ['#efe6d2', '#c8b89a'],
    Kale: ['#4f8a3c', '#2d5a28'],
    Rhubarb: ['#c24b4b', '#7a3030'],
    Strawberry: ['#d64545', '#3f7a32'],
    'Blue Jazz': ['#5b6fd6', '#2f3f8a'],
    Tulip: ['#e06a8a', '#3f7a32'],
    'Unmilled Rice': ['#d8c56a', '#8a7a32'],
    'Ancient Fruit': ['#6a4aa8', '#3a2868'],
    'Cactus Fruit': ['#d24b6a', '#3f7a48'],
    Fiber: ['#8aaa4a', '#4a6a28'],
    'Coffee Bean': ['#6a4228', '#3a2414'],
    'Mixed Seeds': ['#c4b48a', '#6a5a38'],
    'Spring Seeds': ['#8fbf62', '#3f6a32'],
    Carrot: ['#e08932', '#3f7a32'],
    'Qi Fruit': ['#c9a0e8', '#6a4a88'],
    'Tea Leaves': ['#6a9a48', '#3a5a28']
  };

  const shapes = {
    root: '<rect x="6" y="2" width="4" height="3" fill="#3f6b28"/><rect x="4" y="5" width="8" height="8" fill="A"/><rect x="5" y="12" width="6" height="2" fill="B"/>',
    leaf: '<rect x="7" y="2" width="2" height="12" fill="#3f6b28"/><rect x="3" y="4" width="5" height="4" fill="A"/><rect x="8" y="6" width="5" height="4" fill="B"/><rect x="4" y="9" width="4" height="3" fill="A"/>',
    flower: '<rect x="7" y="8" width="2" height="6" fill="#3f6b28"/><rect x="6" y="3" width="4" height="4" fill="A"/><rect x="3" y="5" width="3" height="3" fill="B"/><rect x="10" y="5" width="3" height="3" fill="B"/><rect x="6" y="6" width="4" height="3" fill="#ffe7a8"/>',
    berry: '<rect x="7" y="2" width="2" height="3" fill="#3f6b28"/><rect x="4" y="5" width="8" height="8" fill="A"/><rect x="6" y="7" width="2" height="2" fill="#fff6de"/>',
    stalk: '<rect x="7" y="2" width="2" height="12" fill="B"/><rect x="4" y="3" width="3" height="2" fill="A"/><rect x="9" y="5" width="3" height="2" fill="A"/><rect x="4" y="8" width="3" height="2" fill="A"/>'
  };
  const kind = {
    Parsnip: 'root', Potato: 'root', Carrot: 'root', Garlic: 'root', 'Unmilled Rice': 'stalk',
    Kale: 'leaf', Cauliflower: 'leaf', 'Green Bean': 'leaf', Tea: 'leaf', 'Tea Leaves': 'leaf', Fiber: 'leaf',
    'Blue Jazz': 'flower', Tulip: 'flower', Strawberry: 'berry', Rhubarb: 'stalk',
    'Ancient Fruit': 'berry', 'Cactus Fruit': 'berry', 'Coffee Bean': 'berry', 'Qi Fruit': 'berry',
    'Mixed Seeds': 'stalk', 'Spring Seeds': 'leaf'
  };

  function svg(name) {
    const pair = palette[name] || ['#c4a06a', '#6a4a28'];
    const body = (shapes[kind[name] || 'root']).replaceAll('A', pair[0]).replaceAll('B', pair[1]);
    return '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' + body + '</svg>';
  }

  window.cropIcon = svg;
})();

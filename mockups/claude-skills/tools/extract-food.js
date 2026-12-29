// Läser datatabellerna i web/food.js utan att köra dess gränssnittskod och skriver js/food-data.js.
// Kör: node mockups/claude-skills/tools/extract-food.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const source = fs.readFileSync(path.join(__dirname, '../../../web/food.js'), 'utf8');
const data = source.slice(0, source.indexOf('const el='));
const early = source.match(/earlyList='([^']+)'/)[1].split('|');
const startShops = JSON.parse(source.match(/startShops=(\[[^\]]+\])/)[1].replaceAll("'", '"'));
const context = {};
vm.runInNewContext(data + ';out={food,offers,locationsFood,crops:crops.map(c=>({name:c.name,seed:c.seed,growth:c.growth,regrow:c.regrow,yieldCount:c.yieldCount}))}', context);
const out = Object.assign({}, context.out, {early, startShops});
fs.writeFileSync(path.join(__dirname, '../js/food-data.js'),
  '// Genererad av tools/extract-food.js från web/food.js. Ändra inte för hand.\nwindow.FoodData = ' + JSON.stringify(out) + ';\n');

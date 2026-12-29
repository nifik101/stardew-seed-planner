#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'shared', 'scenario-data.js'), 'utf8');
const data = JSON.parse(src.replace(/^window\.MOCK_SCENARIO = /, '').replace(/;\s*$/, ''));
const p = data.potatoPlans['100'];
const assert = require('assert');
assert.equal(p.cash, -900);
assert.equal(p.periodEndBalance, 4100);
assert.equal(p.paidLater, 10500);
assert.equal(p.projectedProfit, 9600);
assert.equal(data.check.halfOfTwenty, 10);
assert.equal(data.potatoPlans['50'].processedPerHarvest, 8);
assert.equal(data.crops.length, 20);
console.log('scenario ok', data.check);

'use strict';
const assert = require('node:assert/strict');
const control = require('../static/wallbox-control.js');

const limits = { min: 6, max: 16 };
assert.equal(control.configuredDraft({ manual: { current_ma: 8000 } }, limits), 8);
assert.equal(control.configuredDraft({ manual: { current_ma: 15500 } }, limits), 15);
assert.equal(control.configuredDraft({ manual: { current_ma: 5500 } }, limits), null);
assert.equal(control.configuredDraft({ manual: { current_ma: 33000 } }, limits), null);
assert.equal(control.configuredDraft({ manual: { current_ma: '8000' } }, limits), null);
assert.equal(control.configuredDraft({ manual: { current_ma: 8000 } }, null), null);
assert.equal(control.configuredDraft({ manual: { current_ma: 32000 } }, limits), 16);
assert.equal(control.configuredDraft({ manual: { current_ma: null } }, limits), null);
console.log('wallbox settings draft tests passed');

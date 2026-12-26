'use strict';
// Consume the actual Reader Engine's synthetic trace. No application services.
const assert = require('node:assert/strict');
const { createPreview } = require('../static/preview.js');
const lines = require('node:fs').readFileSync(0, 'utf8').trim().split('\n');
assert.equal(lines.length, 36 * 96);
const seen = new Set(), operations = new Set();
let preview;
for (const [index, line] of lines.entries()) {
  const [type, phases, included, allowance, tick, grid, actual, target, current, op, remaining] =
    line.split(' ').map((v, k) => k === 9 ? v : Number(v));
  assert.equal(tick, index % 96);
  if (!tick) {
    preview = createPreview();
    seen.add([type, phases, included, allowance].join(':'));
  }
  const mode = type ? 'custom' : 'pv';
  const config = { timezone: 'Europe/Vienna', installation: { phases, meter_includes_wallbox: !!included },
    [mode]: { max_import_w: allowance, max_current_ma: 20500, adjust_seconds: 4, resume_seconds: 6,
      pause_seconds: 8, pv_enabled: type !== 2, use_schedule: false } };
  const r = preview.step({ config, mode, now: 102 + tick * 2, utc: 1793383202 + tick * 2,
    voltage_v: [230,235,240], hardware_max_ma: 22000, installation_max_ma: 16500,
    active_power_w: actual, power_w: grid });
  assert.deepEqual([r.target_ma, r.current_ma, r.operation ?? '-', r.remaining_seconds ?? 0],
    [target, current, op, remaining], 'Reader/preview mismatch: ' + line);
  operations.add(op);
}
assert.equal(seen.size, 36);
assert.deepEqual(operations, new Set(['-', 'start', 'stop', 'set_current']));
console.log('Reader/preview: 3456 matching targets, simulated currents, operations and delays');

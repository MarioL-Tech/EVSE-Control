'use strict';
// Consume the actual Reader Engine's synthetic trace. No application services.
const assert = require('node:assert/strict');
const { createPreview } = require('../static/preview.js');
const lines = require('node:fs').readFileSync(0, 'utf8').trim().split('\n');
const scenarios = {
  load: ['2026-10-30T18:00:00Z'],
  night: ['2026-01-05T22:58:56Z', 1, '23:59', '00:01'],
  manual: ['2026-01-05T22:58:56Z', 1, '23:59', '00:01'],
  spring: ['2026-03-29T00:58:56Z', 7, '01:59', '02:01'],
  'summer-fold': ['2026-10-25T00:09:56Z', 7, '02:10', '02:11'],
  'winter-fold': ['2026-10-25T01:09:56Z', 7, '02:10', '02:11']
};
const traces = 36 + 5 * 24;
assert.equal(lines.length, traces * 96);
const seen = new Set(), operations = new Set();
let preview;
for (const [index, line] of lines.entries()) {
  const [name, type, phases, included, allowance, tick, grid, actual, houseGap, boxGap, target, current, op, remaining, status] =
    line.split(' ').map((v, k) => [0,12,14].includes(k) ? v : Number(v));
  const [epoch, day, from, to] = scenarios[name];
  assert.equal(tick, index % 96);
  if (!tick) {
    preview = createPreview();
    seen.add([name, type, phases, included, allowance].join(':'));
  }
  const mode = type ? 'custom' : 'pv';
  const config = { timezone: 'Europe/Vienna', installation: { phases, meter_includes_wallbox: !!included },
    [mode]: { max_import_w: allowance, max_current_ma: 20500, adjust_seconds: 4, resume_seconds: 6,
      pause_seconds: 8, pv_enabled: type !== 2, use_schedule: !!day, weekdays: [day], windows: [{ from, to }],
      outside_window: name === 'manual' ? 'manual' : 'pause' } };
  const r = preview.step({ config, mode, now: 102 + tick * 2, utc: Date.parse(epoch) / 1000 + 2 + tick * 2,
    voltage_v: [230,235,240], hardware_max_ma: boxGap ? null : 22000, installation_max_ma: 16500,
    active_power_w: actual, power_w: houseGap ? null : grid });
  // Only the Reader can issue a protective Stop. Preview discards its
  // hypothetical vehicle and displays neither a target nor an operation.
  const lost = boxGap || (houseGap && type !== 2);
  if (lost) {
    assert.deepEqual([status, target, current, op, remaining],
      ['source_unavailable', -1, 0, tick === 3 ? '-' : 'stop', 0], line);
  }
  assert.deepEqual([r.status, r.target_ma, r.current_ma, r.operation ?? '-', r.remaining_seconds ?? 0],
    [status, target === -1 ? null : target, target === -1 ? null : current, lost ? '-' : op, remaining],
    'Reader/preview mismatch: ' + line);
  if (day) {
    const night = day === 1, end = night ? 61 : 31;
    if (tick === 1 || (night && (tick === 22 || (type === 1 && [4,13].includes(tick)))))
      assert.deepEqual([status, remaining], ['resuming', 6], line);
    if (tick === end) assert.deepEqual([status, remaining], name === 'manual' ? ['manual_handling', 0] : ['pausing', 8], line);
    if (tick === end + 4) assert.equal(op, name === 'manual' ? '-' : 'stop', line);
  }
  operations.add(op);
}
assert.equal(seen.size, traces);
assert.deepEqual(operations, new Set(['-', 'start', 'stop', 'set_current']));
console.log('Reader/preview:', lines.length, 'samples including Vienna windows, DST and measurement gaps');

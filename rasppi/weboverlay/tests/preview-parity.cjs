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
// Hand-calculated breakpoints, independent of both implementations. At
// 240 V, +500 W adds 2/1/0 whole A for 1/2/3 phases. Even one watt below
// the six-amp threshold, that allowance puts each case in the same whole
// amp bucket as the next plateau. No allowance means waiting until tick 24.
function reference(name, type, phases, allowance, tick) {
  const extra = allowance ? [0,2,1,0][phases] : 0;
  const starting = (begin, amps) => {
    const age = tick - begin;
    return age <= 3 ? ['resuming', amps, 6 - age * 2, age === 3 ? 'start' : '-'] :
      ['charging', amps, 0, '-'];
  };
  const stopping = begin => ['pausing', 0, Math.max(0, 8 - (tick - begin) * 2), tick === begin + 4 ? 'stop' : '-'];
  if (name === 'load') {
    if (type === 2) return starting(0, 16);
    const begin = allowance ? 12 : 24;
    if (tick < begin) return ['pausing', 0, 0, '-'];
    if (tick < 36) return starting(begin, 6 + extra);
    if (tick >= 72) return stopping(72);
    const amps = tick < 48 ? 9 + extra : tick < 60 ? 7 + extra : 16;
    const age = tick % 12;
    return age <= 2 ? ['adjusting', amps, 4 - age * 2, age === 2 ? 'set_current' : '-'] :
      ['charging', amps, 0, '-'];
  }
  const night = name === 'night' || name === 'manual';
  const end = night ? 61 : 31;
  if (!tick || tick >= end) {
    if (name === 'manual') return ['manual_handling', null, 0, '-'];
    return tick ? stopping(end) : ['pausing', 0, 0, '-'];
  }
  const amps = type === 2 ? 16 : 9 + extra;
  if (night && tick >= 22) return starting(22, amps);
  if (night && (tick === 21 || (type === 1 && [3,12].includes(tick))))
    return ['source_unavailable', null, 0, tick === 3 ? '-' : 'stop'];
  if (night && type === 1 && tick >= 4) return starting(tick >= 13 ? 13 : 4, amps);
  return starting(1, amps);
}
let preview;
for (const [index, line] of lines.entries()) {
  const [name, type, phases, included, allowance, tick, grid, actual, houseGap, boxGap, target, current, op, remaining, status, reason] =
    line.split(' ').map((v, k) => [0,12,14,15].includes(k) ? v : Number(v));
  assert.deepEqual([status, target === -1 ? null : target / 1000, remaining, op],
    reference(name, type, phases, allowance, tick), 'Reference mismatch: ' + line);
  assert.equal(reason, target < 0 ? '-' : target > 0 ? 'current' : name === 'load' ? 'budget' : 'schedule', line);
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
  operations.add(op);
}
assert.equal(seen.size, traces);
assert.deepEqual(operations, new Set(['-', 'start', 'stop', 'set_current']));
console.log('Reader/preview:', lines.length, 'samples including Vienna windows, DST and measurement gaps');

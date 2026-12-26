'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createPreview, scheduleContains, liveSample } = require('../static/preview.js');

const utc = iso => Date.parse(iso + 'Z') / 1000;
const start = utc('2026-01-05T12:00:00');
function fixture() {
  const pv = { max_current_ma: 16750, max_import_w: 0, adjust_seconds: 3, pause_seconds: 5, resume_seconds: 8 };
  const custom = { ...pv, max_import_w: null, pv_enabled: false, use_schedule: false,
    weekdays: [1], windows: [{ from: '23:30', to: '01:00' }], outside_window: 'pause' };
  const config = { schema_version: 1, timezone: 'Europe/Vienna', installation: { phases: 3, meter_includes_wallbox: false }, pv, custom };
  return { config, mode: 'pv', hardware_max_ma: 32000, installation_max_ma: 20000, voltage_v: [225, 228, 230],
    now: 0, utc: start, power_w: -4140, active_power_w: 0 };
}
const once = input => createPreview().step(input);

test('PV: reset on changed whole-amp target, not on fluctuations within it; pause and restart', () => {
  const input = fixture(), engine = createPreview();
  for (const [now, power_w, status, target, remaining, action, current] of [
    [0, -4139, 'pausing', 0, null, null, 0],
    [1, -4140, 'resuming', 6000, 8, null, 0],
    [8.9, -4150, 'resuming', 6000, 1, null, 0],
    [9, -4150, 'resuming', 6000, null, 'start', 6000],
    [10, -4830, 'adjusting', 7000, 3, null, 6000],
    [12, -6900, 'adjusting', 10000, 3, null, 6000],
    [15, -7000, 'adjusting', 10000, null, 'set_current', 10000],
    [16, -100, 'pausing', 0, 5, null, 10000],
    [20, -7000, 'charging', 10000, null, null, 10000],
    [21, 100, 'pausing', 0, 5, null, 10000],
    [26, 0, 'pausing', 0, null, 'stop', 0],
    [27, -5000, 'resuming', 7000, 8, null, 0]
  ]) {
    const r = engine.step({ ...input, now, utc: start + now, power_w });
    assert.deepEqual([r.status, r.target_ma, r.remaining_seconds, r.operation, r.current_ma],
      [status, target, remaining, action, current], 'second ' + now);
    assert.equal(r.budget_w, power_w === 0 ? 0 : -power_w);
  }
});

test('meter topology, positive import, highest valid voltage and no simulated feedback', () => {
  const input = fixture();
  input.config.pv.max_import_w = 260;
  input.config.pv.resume_seconds = 0;
  input.power_w = 120;
  input.active_power_w = 4000;
  assert.equal(once(input).budget_w, 140);
  input.config.installation.meter_includes_wallbox = true;
  const engine = createPreview();
  assert.equal(engine.step(input).operation, 'start');
  const second = engine.step({ ...input, now: 1, utc: start + 1 });
  assert.deepEqual([second.budget_w, second.target_ma, second.power_w], [4140, 6000, 4140]);
  input.voltage_v = [240, 230, 301];
  assert.equal(once(input).target_ma, null);
  input.config.installation.phases = 2;
  assert.equal(once(input).target_ma, 8000);
  input.config.installation.phases = 1;
  assert.equal(once(input).target_ma, 16000);
  input.installation_max_ma = 12750;
  assert.equal(once(input).target_ma, 12000);
  input.hardware_max_ma = 9900;
  assert.equal(once(input).target_ma, 9000);
});

test('missing prerequisites never become defaults; no countdown survives a gap', () => {
  for (const remove of [i => i.config.installation.phases = null, i => i.config.installation.meter_includes_wallbox = null,
    i => i.config.pv.max_import_w = null, i => i.config.pv.pause_seconds = null, i => i.hardware_max_ma = null,
    i => i.installation_max_ma = 0, i => i.power_w = null, i => i.voltage_v = [230],
    i => { i.config.installation.meter_includes_wallbox = true; i.active_power_w = null; }]) {
    const input = fixture(), engine = createPreview();
    engine.step(input);
    remove(input);
    const r = engine.step(input);
    assert.deepEqual([r.operation, r.target_ma, r.budget_w, r.remaining_seconds], [null, null, null, null]);
    assert.equal(engine.step({ ...fixture(), now: 10, utc: start + 10 }).remaining_seconds, 8);
  }
});

test('Vienna: overnight window belongs to start day; skip missing hour and include both autumn hours', () => {
  const p = fixture().config.custom;
  const inside = time => scheduleContains(p, utc(time));
  assert.equal(inside('2026-01-05T22:29:59'), false);
  assert.equal(inside('2026-01-05T22:30:00'), true);
  assert.equal(inside('2026-01-05T23:59:59'), true);
  assert.equal(inside('2026-01-06T00:00:00'), false);
  p.weekdays = [7]; p.windows = [{ from: '02:10', to: '02:30' }];
  assert.equal(inside('2026-03-29T00:59:59'), false);
  assert.equal(inside('2026-03-29T01:00:00'), false);
  assert.equal(inside('2026-10-25T00:15:00'), true);
  assert.equal(inside('2026-10-25T01:15:00'), true);
});

test('custom can ignore house and topology; pause differs from manual handling', () => {
  const i = fixture(), p = i.config.custom;
  i.mode = 'custom'; i.power_w = null; i.config.installation.meter_includes_wallbox = null;
  assert.equal(once(i).target_ma, 16000);
  assert.equal(once(i).budget_w, null);
  p.use_schedule = true;
  assert.equal(once(i).target_ma, 0);
  p.outside_window = 'manual';
  assert.equal(once(i).status, 'manual_handling');
  p.use_schedule = false; p.pv_enabled = true;
  assert.equal(once(i).status, 'invalid_configuration');
  i.config.installation.meter_includes_wallbox = false; p.max_import_w = 4140; i.power_w = 0;
  assert.equal(once(i).target_ma, 6000);
});

test('window closes during simulated charging: delay only for pause, not manual handling', () => {
  for (const outside_window of ['pause', 'manual']) {
    const i = fixture(), engine = createPreview();
    i.mode = 'custom';
    Object.assign(i.config.custom, { use_schedule: true, resume_seconds: 0, outside_window });
    const step = now => engine.step({ ...i, now, utc: utc('2026-01-05T23:59:59') + now });
    assert.equal(step(0).operation, 'start');
    const edge = step(1);
    if (outside_window === 'manual') {
      assert.deepEqual([edge.status, edge.target_ma, edge.remaining_seconds], ['manual_handling', null, null]);
      assert.equal(step(6).operation, null);
    } else {
      assert.deepEqual([edge.status, edge.target_ma, edge.remaining_seconds], ['pausing', 0, 5]);
      assert.equal(step(6).operation, 'stop');
    }
  }
});

test('time drift or rollback blocks until a fresh experiment', () => {
  for (const [now, stamp] of [[1, start + 4], [1, start - 1], [0, NaN], [NaN, start]]) {
    const engine = createPreview(); engine.step(fixture());
    assert.equal(engine.step({ ...fixture(), now, utc: stamp }).status, 'frozen');
    assert.equal(engine.step({ ...fixture(), now: 10, utc: start + 10 }).target_ma, null);
  }
});

test('read-only live inputs: round trip, original deadlines, timestamps, offline and NULL', () => {
  const timestamp = new Date(start * 1000).toISOString();
  const meta = { schema_version: 1, status: 'live', read_only: true, fresh_for_seconds: 4, age_seconds: 0 };
  const box = { ...meta, timestamp, last_success_at: timestamp, broker_connected: true, availability: 'online',
    values: { error_code: 0, plugged_in: false, voltage_v: [230, 231, 232], active_power_w: 0 } };
  const meter = { ...meta, fetched_at: timestamp, power_w: -4200 };
  const at = now => ({ now, utc: start + now });
  const last = liveSample(box, meter, true, at(0), at(1));
  assert.equal(last.house.now, 4);
  assert.equal(last.values.power_w, -4200);
  assert.equal(liveSample(box, null, false, at(0), at(1)).values.power_w, null);
  assert.equal(liveSample(box, meter, true, at(0), at(3)), null);
  assert.equal(liveSample(box, meter, true, at(4), at(5)), null);
  const renewed = { ...meter, age_seconds: 3, fresh_for_seconds: 60 };
  const newerBox = { ...box, fresh_for_seconds: 60 };
  assert.ok(liveSample(newerBox, renewed, true, at(3), at(4)));
  assert.equal(liveSample(newerBox, renewed, true, at(3), at(4), { house: last.house }), null);
  for (const patch of [{ power_w: null }, { age_seconds: null }, { status: 'offline' }, { read_only: false },
    { fresh_for_seconds: 0 }, { fetched_at: '2026-01-05T12:00:10Z' }, { fetched_at: null }])
    assert.equal(liveSample(box, { ...meter, ...patch }, true, at(0), at(1)), null);
  for (const patch of [{ broker_connected: false }, { status: 'stale' }, { values: null }, { availability: 'offline' }])
    assert.equal(liveSample({ ...box, ...patch }, meter, true, at(0), at(1)), null);
});

test('HOUSE: microsecond future bound, age at receipt and full RTT debit', () => {
  const timestamp = '2026-01-05T12:00:00Z';
  const meta = { schema_version: 1, status: 'live', read_only: true, fresh_for_seconds: 10, age_seconds: 0 };
  const box = { ...meta, timestamp, last_success_at: timestamp, broker_connected: true, availability: 'online',
    values: { error_code: 0, voltage_v: [230, 231, 232], active_power_w: 0 } };
  const sample = (patch, wall = 1, mono = wall) => liveSample(box, { ...meta, fetched_at: timestamp, power_w: 0, ...patch },
    true, { now: 0, utc: start }, { now: mono, utc: start + wall });
  assert.ok(sample({ fetched_at: '2026-01-05T12:00:01.250000Z' }));
  assert.equal(sample({ fetched_at: '2026-01-05T12:00:01.250001Z' }), null);
  assert.ok(sample({}, 2));
  assert.equal(sample({}, 2.001), null);
  assert.ok(sample({ age_seconds: 3 }));
  assert.equal(sample({ age_seconds: 3.001 }), null);
  assert.equal(sample({ fresh_for_seconds: 120.0001 }), null);
  assert.equal(sample({ age_seconds: 2, fresh_for_seconds: 1 }, 0.5, 1), null);
  assert.equal(sample({ age_seconds: 2, fresh_for_seconds: 1 }, 1, 0.5), null);
  assert.equal(sample({ age_seconds: 1 }, 1, 1.5).house.now, 10);
  assert.equal(sample({ age_seconds: 1 }, 1.5, 1).house.now, 9.5);
});

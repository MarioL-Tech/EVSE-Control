'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const calendar = require('../static/newcalendar.js');
const charts = require('../static/charts.js');
const { calendarQuery } = require('../static/history.js');
const now = Date.parse('2026-10-27T12:00:00Z');
function mountedCalendar(saved = null, clock = () => now) {
  class Element extends EventTarget {
    constructor() { super(); this.value = ''; this.hidden = false; this.attributes = {}; this.textContent = ''; }
    setAttribute(key, value) { this.attributes[key] = String(value); }
    getAttribute(key) { return this.attributes[key] ?? null; }
    removeAttribute(key) { delete this.attributes[key]; }
    closest() { return this.wrapper || null; }
  }
  const ids = Object.fromEntries(['calendar-mode', 'calendar-date', 'calendar-custom', 'calendar-label',
    'chart-range', 'calendar-picker-label', 'calendar-picker-caption', 'calendar-from', 'calendar-to',
    'calendar-prev', 'calendar-next', 'calendar-now'].map(id => [id, new Element()]));
  ids['chart-range'].wrapper = new Element();
  const buttons = calendar.PERIODS.map(period => {
    const button = new Element(); button.setAttribute('data-calendar-period', period); return button;
  });
  const calls = [], writes = [], events = [], eventTarget = new EventTarget();
  eventTarget.addEventListener('evse:calendar-change', event => events.push(event.detail));
  const instance = calendar.mount({
    eventTarget,
    clock,
    document: { hidden: false, getElementById: id => ids[id], querySelectorAll: () => buttons },
    loader: { select: value => calls.push(value), setVisible() {}, tick() {}, suspend() { calls.push('suspend'); } },
    archive: { clear() {} }, onChange() {},
    storage: { getItem: () => JSON.stringify(saved), setItem: (key, value) => writes.push([key, value]) }
  });
  const click = period => buttons.find(b => b.getAttribute('data-calendar-period') === period).dispatchEvent(new Event('click'));
  const pressed = () => buttons.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.getAttribute('data-calendar-period'));
  return { ids, buttons, instance, calls, writes, click, pressed, events, eventTarget };
}
test('calendar failure ends loading without inventing a range; retained snapshots keep their period title', () => {
  const ui = mountedCalendar({ period: 'year', date: '2024', tz: calendar.ZONE });
  assert.match(ui.ids['calendar-label'].textContent, /wird geladen/);
  ui.instance.status('unavailable', false);
  assert.match(ui.ids['calendar-label'].textContent, /nicht verfügbar/);
  assert.doesNotMatch(ui.ids['calendar-label'].textContent, /geladen/);
  assert.equal(calendar.currentRange, null);
  assert.equal(ui.ids['calendar-date'].value, '2024');
  ui.instance.status('disabled', false);
  assert.match(ui.ids['calendar-label'].textContent, /deaktiviert/);
  const title = ui.ids['calendar-label'].textContent;
  ui.instance.status('unavailable', true);
  assert.equal(ui.ids['calendar-label'].textContent, title);
  ui.click('live'); ui.instance.status('unavailable', false);
  assert.equal(ui.ids['calendar-label'].textContent, 'Live-Verlauf');
});
test('native period buttons reuse hidden mode change selection and synchronize captions/wrappers', () => {
  const ui = mountedCalendar(), { ids } = ui;
  assert.deepEqual(ui.pressed(), ['live']); assert(ids['calendar-picker-label'].hidden);
  let changes = 0;
  ids['calendar-mode'].addEventListener('change', () => changes++);
  for (const [period, caption, type] of [['hour', 'Stunde', 'datetime-local'], ['day', 'Datum', 'date'],
    ['week', 'Kalenderwoche', 'week'], ['month', 'Monat', 'month'], ['year', 'Jahr', 'number']]) {
    ui.click(period);
    assert.equal(ids['calendar-mode'].value, period); assert.deepEqual(ui.pressed(), [period]);
    assert.deepEqual(ui.instance.selection, { period, date: 'now', tz: calendar.ZONE });
    assert.equal(ids['calendar-picker-caption'].textContent, caption);
    assert.equal(ids['calendar-date'].getAttribute('aria-label'), `${caption} wählen · ${calendar.ZONE}`);
    assert.equal(ids['calendar-date'].type, type);
    assert(!ids['calendar-picker-label'].hidden); assert(ids['calendar-custom'].hidden);
    assert(ids['chart-range'].disabled); assert(ids['chart-range'].wrapper.hidden);
  }
  ui.click('custom'); assert.deepEqual(ui.pressed(), ['custom']);
  assert(ids['calendar-picker-label'].hidden); assert(!ids['calendar-custom'].hidden);
  assert.equal(ui.calls.at(-1), 'suspend');
  ids['calendar-from'].value = '2026-10-25T01:00'; ids['calendar-to'].value = '2026-10-25T04:00';
  ids['calendar-custom'].dispatchEvent(new Event('submit', { cancelable: true }));
  assert.deepEqual(ui.instance.selection, { period: 'custom', date_from: '2026-10-25T01:00', date_to: '2026-10-25T04:00', tz: calendar.ZONE });
  ui.click('live'); assert.deepEqual(ui.pressed(), ['live']); assert.equal(ui.instance.selection, null);
  assert(ids['calendar-picker-label'].hidden); assert(ids['calendar-custom'].hidden);
  assert(!ids['chart-range'].disabled); assert(!ids['chart-range'].wrapper.hidden);
  assert.equal(changes, 7);
});
test('future calendar selections are bounded in Vienna and UTC, including ISO year and repeated DST hour', () => {
  const wall = Date.parse('2026-10-29T18:30:00Z');
  assert.deepEqual(calendar.calendarLimits(wall), { hour: '2026-10-29T19:00', day: '2026-10-29',
    week: '2026-W44', month: '2026-10', year: '2026', custom: '2026-10-29T19:30' });
  assert.equal(calendar.calendarLimits(Date.parse('2027-01-01T00:00:00Z'), 'UTC').week, '2026-W53');
  for (const [period, date] of [['hour', '2026-10-29T20:00'], ['day', '2026-10-30'],
    ['week', '2026-W45'], ['month', '2026-11'], ['year', '2027']]) {
    assert(!calendar.selectionAllowed({ period, date, tz: calendar.ZONE }, wall));
    assert(calendar.selectionAllowed({ period, date: 'now', tz: calendar.ZONE }, wall));
  }
  for (const value of [
    { period: 'custom', from: '2026-10-01T00:00:00Z', to: '2026-10-29T18:30:01Z', tz: 'UTC' },
    { period: 'custom', date_from: '2026-10-01T00:00', date_to: '2026-10-29T19:31', tz: calendar.ZONE },
    { period: 'hour', at: '2026-10-25T01:00:00Z', tz: calendar.ZONE }
  ]) assert(!calendar.selectionAllowed(value, value.at ? Date.parse('2026-10-25T00:30:00Z') : wall));
  const ui = mountedCalendar({ period: 'year', date: '2027', tz: calendar.ZONE }, () => wall);
  assert.equal(ui.instance.selection, null, 'Future persisted preference falls back to Live without a request');
  assert.deepEqual(ui.calls, [null]);
  ui.click('day');
  assert.equal(ui.ids['calendar-date'].max, '2026-10-29');
  assert.equal(ui.ids['calendar-to'].max, '2026-10-29T19:30');
  const before = ui.calls.length, writes = ui.writes.length;
  ui.ids['calendar-date'].value = '2026-10-30'; ui.ids['calendar-date'].dispatchEvent(new Event('change'));
  assert.equal(ui.calls.length, before); assert.equal(ui.writes.length, writes);
  const b = fixture(); b.navigation.next = { period: 'day', at: '2026-10-30T00:00:00Z', tz: calendar.ZONE };
  ui.instance.loaded(b); assert(ui.ids['calendar-next'].disabled);
  ui.ids['calendar-next'].dispatchEvent(new Event('click')); assert.equal(ui.calls.length, before);
});
test('Vienna-only UI rejects stored UTC selection; API helpers still distinguish both calendar days', () => {
  const wall = Date.parse('2026-10-28T23:30:00Z');
  const ui = mountedCalendar({ period: 'hour', at: '2026-10-28T23:00:00Z', tz: 'UTC' }, () => wall);
  assert.equal(ui.instance.selection, null);
  assert.deepEqual(ui.calls, [null]);
  assert.equal(ui.ids['calendar-to'].max, '2026-10-29T00:30');
  assert.equal(calendar.calendarLimits(wall, 'UTC').custom, '2026-10-28T23:30');
});
test('restoration, UTC navigation and existing mode/date change handlers keep period buttons in sync', () => {
  const ui = mountedCalendar({ period: 'hour', at: '2026-10-25T01:00:00Z', tz: calendar.ZONE });
  assert.deepEqual(ui.pressed(), ['hour']); assert.equal(ui.writes.length, 0);
  assert.equal(ui.instance.selection.at, '2026-10-25T01:00:00Z');
  const b = fixture();
  b.selection = { period: 'hour', date: '2026-10-25T02:00', timezone: calendar.ZONE };
  b.navigation.previous = { period: 'hour', at: '2026-10-25T00:00:00Z', tz: calendar.ZONE };
  ui.instance.loaded(b);
  ui.ids['calendar-prev'].dispatchEvent(new Event('click'));
  assert.equal(ui.instance.selection.at, '2026-10-25T00:00:00Z');
  assert.deepEqual(ui.pressed(), ['hour']);
  ui.ids['calendar-mode'].value = 'week'; ui.ids['calendar-mode'].dispatchEvent(new Event('change'));
  assert.deepEqual(ui.pressed(), ['week']);
  ui.ids['calendar-date'].value = '2026-W44'; ui.ids['calendar-date'].dispatchEvent(new Event('change'));
  assert.deepEqual(ui.instance.selection, { period: 'week', date: '2026-W44', tz: calendar.ZONE });
  ui.instance.reset(); assert.deepEqual(ui.pressed(), ['week']);
  assert(ui.ids['calendar-prev'].disabled); assert(ui.ids['calendar-next'].disabled);
});
const metrics = samples => Object.fromEntries(calendar.FIELDS.map((key, i) => {
  const flags = i >= 9 && i <= 11, value = flags ? 0 : i === 2 ? 6 : 0;
  return [key, { count: samples, nulls: 0,
    mean: samples && (i === 0 || i >= 3 && i <= 8) ? value : null,
    min: samples ? value : null, max: samples ? value : null,
    last: samples ? flags ? false : value : null, mixed: false }];
}));
function fixture(overrides = {}) {
  return { schema_version: 2, read_only: true, status: 'ok', reason: 'Archiv', generated_at: new Date(now).toISOString(),
    range: { from: '2026-10-26T23:00:00Z', to: '2026-10-27T23:00:00Z', timezone: 'Europe/Vienna' },
    selection: { period: 'day', date: '2026-10-27', timezone: 'Europe/Vienna' },
    navigation: { previous: { period: 'day', at: '2026-10-25T23:00:00Z', tz: 'Europe/Vienna' },
      next: { period: 'day', at: '2026-10-27T23:00:00Z', tz: 'Europe/Vienna' },
      now: { period: 'day', date: 'now', tz: 'Europe/Vienna' } },
    aggregation: 'sample_mean', complete: true, progress: { samples_done: true, events_done: true },
    buckets: [{ from: '2026-10-26T23:00:00Z', to: '2026-10-26T23:05:00Z', samples: 150,
      has_gap: false, complete: true, coverage_seconds: 298, metrics: metrics(150) }], ...overrides };
}
test('calendar request whitelist is fixed-endpoint, single-form, no DTO URL or unknown fields', () => {
  for (const [period, date] of [['hour', '2026-10-27T12:00'], ['day', '2026-10-27'], ['week', '2026-W44'],
    ['month', '2026-10'], ['year', '2026']]) {
    const url = calendarQuery({ period, date, tz: 'Europe/Vienna' });
    assert(url.startsWith('/api/history?'));
    assert.equal(new URL(url, 'http://test').searchParams.get('date'), date);
  }
  assert(calendarQuery({ period: 'hour', at: '2026-10-25T01:00:00Z', tz: 'Europe/Vienna' }));
  assert(calendarQuery({ period: 'custom', from: '2026-01-01T00:00:00Z', to: '2027-01-01T00:00:00Z', tz: 'UTC' }));
  assert(calendarQuery({ period: 'custom', date_from: '2026-10-01T00:00', date_to: '2026-10-30T00:00', tz: 'Europe/Vienna' }));
  for (const value of [null, [], { period: 'day', date: 'now', tz: 'America/New_York' },
    { period: 'day', date: 'now', tz: 'UTC', url: 'https://foreign/' },
    { period: 'day', date: 'now', at: '2026-10-25T01:00:00Z', tz: 'UTC' },
    { period: 'year', date: '2026&minutes=15', tz: 'UTC' },
    { period: 'custom', date: 'now', tz: 'UTC' }]) assert.equal(calendarQuery(value), null);
});
test('archive remains independent of raw/live buffer, has copy ownership and preserves false/zero', () => {
  const store = calendar.createArchiveStore(), b = fixture();
  assert(store.importHistory(b, now, { period: 'day', date: '2026-10-27', tz: 'Europe/Vienna' }));
  b.buckets[0].metrics.active_power_w.last = 99;
  const first = store.snapshot();
  assert.equal(first.buckets[0].metrics.active_power_w.last, 0);
  assert.equal(first.buckets[0].metrics.charging.last, false);
  first.buckets.length = 0; assert.equal(store.size, 1);
  store.clear(); assert.equal(store.snapshot(), null); assert.equal(store.size, 0);
});
test('existing aggregates draw lines without rebuilding zero-coverage data; missing intervals remain gaps', () => {
  const b = fixture(), start = calendar.utc(b.range.from), store = calendar.createArchiveStore();
  b.buckets = Array.from({ length: 5 }, (_, i) => {
    const bin = { from: new Date(start + i * 300000).toISOString(), to: new Date(start + (i + 1) * 300000).toISOString(),
      samples: 150, complete: true, has_gap: true, coverage_seconds: 0, metrics: metrics(150) };
    bin.metrics.charging = { count: 0, nulls: 150, mean: null, min: null, max: null, last: null, mixed: false };
    bin.metrics.voltage_l1_v = { count: 150, nulls: 0, mean: 230 + i, min: 230 + i, max: 230 + i, last: 230 + i, mixed: false };
    return bin;
  });
  const group = charts.GROUPS.find(g => g.id === 'voltage');
  const plot = () => calendar.buildSummaryPlot(store.view(), group, charts.defaults().selected, charts).paths[0].path;
  b.buckets[2].samples = 0; b.buckets[2].metrics = metrics(0);
  assert(store.importHistory(b, now));
  assert.equal((plot().match(/L/g) || []).length, 2);
  assert.equal((plot().match(/M/g) || []).length, 2);
  assert.equal(store.view().buckets[0].coverage_seconds, 0);
  assert.match(calendar.buildSummaryPlot(store.view(), group, charts.defaults().selected, charts).paths[0].labelAt(0), /Lücken/);
  const revision = store.revision;
  // Metadata updates cannot make these same aggregate values flash back
  // into isolated dots; no DB refresh or quality rewrite is required.
  for (const [i, bin] of b.buckets.entries()) if (i !== 2) { bin.has_gap = false; bin.coverage_seconds = 300; }
  assert(store.importHistory(b, now)); assert.equal(store.revision, revision + 1);
  assert.equal((plot().match(/L/g) || []).length, 2);
  assert.equal((plot().match(/M/g) || []).length, 2);
  assert.equal(store.view().buckets[2].has_gap, true);
});
test('immutable render views and unchanged data revisions avoid archive copies and duplicate rebuilding', () => {
  const store = calendar.createArchiveStore(), b = fixture();
  assert(store.importHistory(b, now));
  const view = store.view(), revision = store.revision;
  assert(Object.isFrozen(view)); assert(Object.isFrozen(view.buckets[0].metrics));
  assert.throws(() => { view.buckets.length = 0; }, TypeError);
  const newer = fixture({ generated_at: new Date(now + 1000).toISOString(), reason: 'Neu abgerufen' });
  assert(store.importHistory(newer, now + 1000));
  assert.equal(store.revision, revision); assert.equal(store.view(), view);
  newer.buckets[0].metrics.active_power_w.max = 100;
  assert(store.importHistory(newer, now + 1000));
  assert.equal(store.revision, revision + 1); assert.notEqual(store.view(), view);
});
test('archive plotting reads only selected group metrics and formats interval labels lazily', () => {
  const b = fixture();
  b.selection.period = 'custom'; b.navigation = { previous: null, next: null, now: null };
  for (const field of calendar.FIELDS.filter(f => f !== 'active_power_w'))
    Object.defineProperty(b.buckets[0].metrics, field, { get() { throw Error('unselected metric touched'); } });
  const p = calendar.buildSummaryPlot(b, charts.GROUPS[0], charts.defaults().selected, charts);
  assert.equal(p.count, 150); assert.equal(p.paths.length, 1);
  assert(p.paths[0].renderPaths.length > 0);
  assert.match(p.paths[0].labelAt(0), /150 Werte/);
  assert.equal(p.paths[0].labelAt(9), null);
  assert.equal(p.paths[0].glyphs.length, 2, 'Optional logical glyph access stays compatible');
  b.selection.period = 'hour';
  const line = calendar.buildSummaryPlot(b, charts.GROUPS[0], charts.defaults().selected, charts);
  assert.equal(line.paths.length, 1); assert(line.paths[0].path.startsWith('M'));
  assert.deepEqual(line.paths[0].renderPaths, []); assert.match(line.paths[0].labelAt(0), /150 Werte/);
});
test('full response validation is atomic, bounded, rejects foreign navigation and wrong selection', () => {
  const invalid = [b => b.buckets.push(...Array(512).fill(b.buckets[0])),
    b => b.buckets[0].metrics.active_power_w.mean = Infinity,
    b => b.buckets[0].metrics.active_power_w.last = '0',
    b => b.buckets[0].metrics.charging.last = 0,
    b => b.buckets[0].metrics.charging.mean = 0,
    b => b.buckets[0].metrics.error_code.max = 4294967296,
    b => b.buckets[0].metrics.active_power_w.count = -1,
    b => b.buckets[0].coverage_seconds = 301,
    b => b.buckets[0].metrics.extra = {}, b => b.buckets[0].metrics = [],
    b => b.navigation.next.url = 'https://foreign/',
    b => b.generated_at = '2026-02-30T00:00:00Z',
    b => b.generated_at = new Date(now + 6000).toISOString(),
    b => b.range.to = '2028-01-01T00:00:00Z',
    b => b.selection.date = '2026-10-26', b => b.read_only = false];
  for (const corrupt of invalid) {
    const store = calendar.createArchiveStore(); assert(store.importHistory(fixture(), now));
    const previous = store.snapshot(), b = fixture(); corrupt(b);
    assert.equal(store.importHistory(b, now, { period: 'day', date: '2026-10-27', tz: 'Europe/Vienna' }), false);
    assert.deepEqual(store.snapshot(), previous);
  }
});
test('compact axes omit repeated date/zone while full labels retain DST context', () => {
  const stamp = Date.parse('2026-10-28T12:30:00Z');
  for (const period of ['hour', 'day']) {
    assert.match(calendar.axisLabel(stamp, period, calendar.ZONE, true), /^13:30$/);
    assert.match(calendar.axisLabel(stamp, period), /GMT\+1/);
  }
  assert(calendar.axisLabel(stamp, 'year', calendar.ZONE, true).length < 10);
});
test('server supplied DST/leap ranges are retained exactly, never fixed-24h civil arithmetic', () => {
  for (const [date, from, to, hours] of [
    ['2026-03-29', '2026-03-28T23:00:00Z', '2026-03-29T22:00:00Z', 23],
    ['2026-10-25', '2026-10-24T22:00:00Z', '2026-10-25T23:00:00Z', 25],
    ['2024-02-29', '2024-02-28T23:00:00Z', '2024-02-29T23:00:00Z', 24]
  ]) {
    const b = fixture({ range: { from, to, timezone: 'Europe/Vienna' }, buckets: [] });
    b.selection.date = date;
    assert(calendar.validate(b, now)); assert.equal((calendar.utc(to) - calendar.utc(from)) / 3600000, hours);
    assert(calendar.axisLabel(calendar.utc(from), 'day').includes(date.slice(8, 10)));
  }
  assert.notEqual(calendar.axisLabel(Date.parse('2026-10-25T00:30:00Z'), 'hour'),
    calendar.axisLabel(Date.parse('2026-10-25T01:30:00Z'), 'hour'), 'Duplicate civil hours have explicit distinct UTC offsets');
  const leap = fixture({ range: { from: '2023-12-31T23:00:00Z', to: '2024-12-31T23:00:00Z', timezone: 'Europe/Vienna' }, buckets: [] });
  leap.selection = { period: 'year', date: '2024', timezone: 'Europe/Vienna' };
  leap.navigation = { previous: null, next: null, now: { period: 'year', date: 'now', tz: 'Europe/Vienna' } };
  assert(calendar.validate(leap, now));
});
test('summary plots use weighted API mean and interval ranges, no connected line/marker pills', () => {
  const b = fixture();
  b.selection.period = 'custom'; b.navigation = { previous: null, next: null, now: null };
  b.buckets[0].metrics.active_power_w = { count: 150, nulls: 0, mean: 1000, min: 0, max: 4000, last: 3000, mixed: true };
  const p = calendar.buildSummaryPlot(b, charts.GROUPS[0], charts.defaults().selected, charts);
  assert.equal(p.count, 150); assert.equal(p.paths[0].markers.length, 0);
  const [range, value] = p.paths[0].glyphs;
  assert.equal(p.paths[0].glyphs.length, 2);
  assert.equal(range.kind, 'range'); assert(range.path.endsWith('Z')); assert(!range.path.includes('H'));
  assert.equal(value.kind, 'value'); assert(value.path.includes('H')); assert(!value.path.includes('V'));
  assert.equal(p.paths[0].path, '');
  assert.equal(Number(value.path.split(',')[1].split('H')[0]), Number((180 - (1 - p.lo) / (p.hi - p.lo) * 155).toFixed(2)), 'API mean, not last or min/max midpoint reconstruction');
  assert(p.paths[0].glyphs.every(g => !/NaN|Infinity/.test(g.path)));
  b.buckets[0].has_gap = true; b.buckets[0].metrics.charging = { count: 150, nulls: 0, mean: null, min: 0, max: 1, last: false, mixed: true };
  const mixed = calendar.buildSummaryPlot(b, charts.GROUPS.find(g => g.id === 'flags'), charts.defaults().selected, charts)
    .paths.find(p => p.metric.id === 'charging').glyphs[0];
  assert(mixed.gap); assert(mixed.mixed); assert.equal(mixed.kind, 'range');
  assert(mixed.path.endsWith('Z')); assert(!mixed.path.includes('H'));
});
test('empty/pre-data archive has no fabricated zero samples; null-only bins produce no glyph', () => {
  for (const buckets of [[], [{ ...fixture().buckets[0], samples: 0, metrics: metrics(0), coverage_seconds: 0 }]]) {
    const b = fixture({ buckets }); assert(calendar.validate(b, now));
    const p = calendar.buildSummaryPlot(b, charts.GROUPS[0], charts.defaults().selected, charts);
    assert.equal(p.count, 0); assert.equal(p.paths[0].glyphs.length, 0);
  }
  const b = fixture();
  b.buckets[0].metrics.active_power_w = { count: 0, nulls: 150, mean: null, min: null, max: null, last: null, mixed: false };
  assert(calendar.validate(b, now));
  assert.equal(calendar.buildSummaryPlot(b, charts.GROUPS[0], charts.defaults().selected, charts).paths[0].glyphs.length, 0);
});
test('custom ranges permit the server null-navigation DTO and never invent adjacent civil periods', () => {
  const b = fixture({ navigation: null, buckets: [] });
  b.selection = { period: 'custom', date: 'custom', timezone: 'Europe/Vienna' };
  assert(calendar.validate(b, now, { period: 'custom', from: b.range.from, to: b.range.to, tz: 'Europe/Vienna' }));
  b.selection.period = 'day'; assert.equal(calendar.validate(b, now), null);
});
test('floating aggregate rounding is tolerated at the server precision, not converted into null/zero', () => {
  const b = fixture(), m = b.buckets[0].metrics.current_l1_a;
  m.min = m.max = m.last = 6.123; m.mean = 6.123 - 1e-14;
  assert(calendar.validate(b, now));
  m.mean = 5; assert.equal(calendar.validate(b, now), null);
});
test('latest NULL is not replaced by an older known state; partial last marks are bucket-local', () => {
  const b = fixture();
  b.selection.period = 'custom'; b.navigation = { previous: null, next: null, now: null };
  b.buckets[0].metrics.charging = { count: 149, nulls: 1, mean: null, min: 0, max: 0, last: null, mixed: false };
  assert(calendar.validate(b, now));
  const group = charts.GROUPS.find(g => g.id === 'flags');
  const p = calendar.buildSummaryPlot(b, group, charts.defaults().selected, charts);
  assert(p.paths.find(s => s.metric.id === 'charging').glyphs.every(g => g.kind === 'range'));
  b.buckets[0].has_gap = true;
  const q = calendar.buildSummaryPlot(b, group, charts.defaults().selected, charts);
  assert(q.paths.every(s => s.glyphs.every(g => g.gap)));
  assert(q.paths.find(s => s.metric.id === 'plugged').glyphs.some(g => g.kind === 'value'), 'known false last remains visible');
});

function hourSeries(period = 'custom') {
  const b = fixture(), start = calendar.utc(b.range.from);
  b.range.to = new Date(start + 3600000).toISOString();
  b.selection = { period, date: '2026-10-27T00:00', timezone: 'Europe/Vienna' };
  b.navigation = { previous: null, next: null, now: null };
  b.buckets = Array.from({ length: 60 }, (_, i) => ({
    from: new Date(start + i * 60000).toISOString(), to: new Date(start + (i + 1) * 60000).toISOString(),
    samples: 30, has_gap: true, complete: false, coverage_seconds: 58, metrics: metrics(30)
  }));
  return b;
}
const summary = (b, field) => {
  const metric = charts.METRICS.find(m => calendar.fieldFor(m) === field);
  const group = charts.GROUPS.find(g => g.id === metric.group);
  return calendar.buildSummaryPlot(b, group, charts.defaults().selected, charts).paths.find(p => p.metric.id === metric.id);
};
test('hour/day/week draw only mean/last centre lines, with live-style steps and no bands or bucket ticks', () => {
  for (const period of ['hour', 'day', 'week', 'month', 'year']) {
    const b = hourSeries(period);
    for (const [i, bin] of b.buckets.entries()) {
      bin.has_gap = false; bin.complete = true; bin.coverage_seconds = 60;
      Object.assign(bin.metrics.voltage_l1_v, { min: 228, max: 242, mean: 230 + i % 5, last: 240, mixed: true });
      Object.assign(bin.metrics.charging, { count: 0, nulls: 30, min: null, max: null, last: null });
      Object.assign(bin.metrics.plugged_in, { min: i % 2, max: i % 2, last: Boolean(i % 2) });
    }
    for (const field of ['active_power_w', 'current_limit_a', 'voltage_l1_v']) {
      const s = summary(b, field);
      assert.equal((s.path.match(/M/g) || []).length, 1);
      assert.equal((s.path.match(/L/g) || []).length, 59);
      assert(!/[HVZ]/.test(s.path)); assert.deepEqual(s.renderPaths, []); assert.deepEqual(s.glyphs, []);
      assert.equal(s.markers.length, 1, 'Same last-point marker convention as Live');
      assert.match(s.labelAt(0), field === 'current_limit_a' ? /letzter Wert 6/ : field === 'active_power_w' ? /Stichprobenmittel 0/ : /Stichprobenmittel 230/);
    }
    const p = calendar.buildSummaryPlot(b, charts.GROUPS.find(g => g.id === 'voltage'), { 'voltage-0': true }, charts);
    assert.equal(p.paths.length, 1);
    assert.equal(Number(p.paths[0].path.match(/^M[^,]+,([\d.]+)/)[1]),
      Number((180 - (230 - p.lo) / (p.hi - p.lo) * 155).toFixed(2)), 'Use the API mean, not last or extrema midpoint');
    const steps = summary(b, 'plugged_in').path;
    assert.equal((steps.match(/H/g) || []).length, 59); assert.equal((steps.match(/V/g) || []).length, 59);
    assert.equal(summary(b, 'charging').path, '', 'Unrelated NULL has no global effect');
  }
});
test('119 measurements in four pending minutes already form aggregate lines and do not flash with quality updates', () => {
  for (const period of ['hour', 'day', 'week', 'month', 'year']) {
    const b = hourSeries(period); b.buckets = b.buckets.slice(0, 4);
    for (const [i, bin] of b.buckets.entries()) {
      bin.samples = i === 2 ? 29 : 30; bin.metrics = metrics(bin.samples);
      bin.coverage_seconds = 0; // Keep the original quality metadata.
      Object.assign(bin.metrics.voltage_l1_v, { mean: 230 + i, min: 229 + i, max: 232 + i, last: 230 + i });
      bin.metrics.charging = { count: 0, nulls: bin.samples, mean: null, min: null, max: null, last: null, mixed: false };
    }
    assert.equal(b.buckets.reduce((n, bin) => n + bin.samples, 0), 119);
    const path = summary(b, 'voltage_l1_v').path;
    assert.equal((path.match(/M/g) || []).length, 1);
    assert.equal((path.match(/L/g) || []).length, 3);
    assert.equal((summary(b, 'active_power_w').path.match(/L/g) || []).length, 3, 'Real zero means remain a line');
    assert.equal(summary(b, 'charging').path, '', 'Unknown charging never becomes false');
    for (const bin of b.buckets) { bin.has_gap = false; bin.complete = true; bin.coverage_seconds = 60; }
    assert.equal(summary(b, 'voltage_l1_v').path, path);
  }
});
test('partial NULL preserves an existing mean; entirely unknown, empty and missing intervals split calendar lines', () => {
  const partial = hourSeries('day');
  partial.buckets[20].metrics.active_power_w.nulls = 1;
  partial.buckets[20].metrics.active_power_w.count = 29;
  assert.equal((summary(partial, 'active_power_w').path.match(/L/g) || []).length, 59);
  for (const change of [
    b => { b.buckets[20].metrics.active_power_w = { count: 0, nulls: 30, mean: null, min: null, max: null, last: null, mixed: false }; },
    b => { b.buckets[20].samples = 0; b.buckets[20].metrics = metrics(0); },
    b => { b.buckets.splice(20, 1); }
  ]) {
    const b = hourSeries('week');
    b.buckets.forEach(bin => { bin.has_gap = false; bin.complete = true; bin.coverage_seconds = 60; });
    change(b);
    const s = summary(b, 'active_power_w');
    assert.equal((s.path.match(/M/g) || []).length, 2);
    assert.deepEqual(s.renderPaths, []);
  }
});
test('short-period isolated values and mixed/NULL states never invent a line or an averaged state', () => {
  const b = hourSeries('hour'); b.buckets = b.buckets.slice(0, 1);
  const s = summary(b, 'active_power_w');
  assert.match(s.path, /^M[\d.]+,[\d.]+$/); assert.equal(s.markers.length, 1);
  Object.assign(b.buckets[0].metrics.charging, { mixed: true, min: 0, max: 1, last: true });
  assert.equal(summary(b, 'charging').path, '');
  b.buckets[0].metrics.current_limit_a.last = null;
  assert.equal(summary(b, 'current_limit_a').path, '');
});
function assertIndependentTicks(series, expected) {
  assert.equal(series.path, ''); assert.deepEqual(series.markers, []);
  const values = series.glyphs.filter(g => g.kind === 'value');
  assert.equal(values.length, expected);
  let previous = -Infinity;
  for (const glyph of values) {
    const match = /^M([\d.]+),([\d.]+)H([\d.]+)$/.exec(glyph.path);
    assert(match, 'one solid aggregate tick, no multi-bucket path');
    const left = Number(match[1]), right = Number(match[3]);
    assert(left > previous); assert(right > left); previous = right;
  }
}
test('all calendar line periods expose mixed categorical last values only as separate state markers', () => {
  for (const period of ['hour', 'day', 'week', 'month', 'year']) {
    for (const field of calendar.FIELDS.slice(9)) {
      const b = hourSeries(period); b.buckets = b.buckets.slice(0, 5);
      for (const bin of b.buckets) { bin.has_gap = false; bin.complete = true; bin.coverage_seconds = 60; }
      const flag = calendar.FIELDS.slice(9, 12).includes(field);
      Object.assign(b.buckets[2].metrics[field], { mixed: true, min: 0, max: 1, last: flag ? false : 0 });
      assert(calendar.validate(b, now));
      const s = summary(b, field);
      assert.equal((s.path.match(/M/g) || []).length, 2, `${period}/${field}: mixed bucket splits both edges`);
      assert.equal((s.path.match(/H/g) || []).length, 2, 'Only the two healthy adjacent pairs connect');
      assert.equal(s.stateMarkers.length, 1);
      assert(s.stateMarkers[0].x > Number(s.path.match(/^M([^,]+)/)[1])
        && s.stateMarkers[0].x < s.markers.at(-1).x, 'Marker lies between the disconnected healthy runs');
      assert(s.markers.every(p => p.x !== s.stateMarkers[0].x), 'Separate marker is not a regular line marker');
      assert.equal(s.stateMarkers[0].y, 180, 'Known false/zero last is retained, never averaged');
      assert.deepEqual(s.qualityPaths.map(p => p.kind), ['mixed']);
      assert.match(s.qualityPaths[0].path, /^M[\d.]+,194\.00H[\d.]+$/);
      assert.match(s.labelAt(2), /letzter Wert 0.*gemischt/);
      const isolated = structuredClone(b); isolated.buckets = [isolated.buckets[2]];
      const single = summary(isolated, field);
      assert.equal(single.path, ''); assert.deepEqual(single.markers, []);
      assert.equal(single.stateMarkers.length, 1, 'No regular mixed path/marker is reintroduced');
    }
  }
});
test('categorical unknown, partial and pre-data intervals stay distinct in every calendar line period', () => {
  for (const period of ['hour', 'day', 'week', 'month', 'year']) for (const field of ['charging', 'error_code']) {
    for (const lastKnown of [false, true]) {
      const b = hourSeries(period); b.buckets = b.buckets.slice(0, 1);
      const stat = b.buckets[0].metrics[field];
      Object.assign(stat, { count: 29, nulls: 1, min: 0, max: 1,
        last: field === 'charging' ? lastKnown : Number(lastKnown) });
      const partial = summary(b, field);
      assert.deepEqual(partial.qualityPaths.map(p => p.kind), ['partial']);
      assert.equal(partial.stateMarkers.length, 0, 'A known last observation is a regular data point, not an extra uncertainty marker');
      assert.equal(partial.markers.length, 1);
      assert(Number.isFinite(partial.markers[0].y));
      assert.equal((partial.path.match(/[HV]/g) || []).length, 0, 'Partial known state has no curve edge');
      stat.last = null;
      let unknown = summary(b, field);
      assert.equal(unknown.path, ''); assert.deepEqual(unknown.markers, []); assert.deepEqual(unknown.stateMarkers, []);
      assert.deepEqual(unknown.qualityPaths.map(p => p.kind), ['unknown']);
      assert.match(unknown.labelAt(0), /letzter Wert unbekannt/);
      Object.assign(stat, { count: 0, nulls: 30, min: null, max: null });
      unknown = summary(b, field);
      assert.equal(unknown.path, ''); assert.deepEqual(unknown.stateMarkers, []);
      assert.deepEqual(unknown.qualityPaths.map(p => p.kind), ['unknown']);
      assert.match(unknown.labelAt(0), /0 Werte.*letzter Wert unbekannt/);
      assert.doesNotMatch(unknown.labelAt(0, true), /\d+ s\b/, 'No bucket-wide coverage attributed to an unknown flag');
      b.buckets[0].samples = 0; b.buckets[0].metrics = metrics(0); b.buckets[0].coverage_seconds = 0;
      const empty = summary(b, field);
      assert.equal(empty.labelAt(0), null); assert.equal(empty.path, '');
      assert.deepEqual(empty.markers, []); assert.deepEqual(empty.stateMarkers, []); assert.deepEqual(empty.qualityPaths, []);
    }
  }
});
test('512 categorical buckets batch quality into at most three paths below the plot, never numeric data', () => {
  for (const period of ['hour', 'day', 'week', 'month', 'year']) {
    const b = hourSeries(period), start = calendar.utc(b.range.from), first = b.buckets[0];
    b.buckets = Array.from({ length: 512 }, (_, i) => {
      const bin = { ...first, metrics: metrics(30),
        from: new Date(start + i * 6000).toISOString(), to: new Date(start + (i + 1) * 6000).toISOString(), coverage_seconds: 6 };
      if (i % 3 === 0) Object.assign(bin.metrics.charging, { mixed: true, min: 0, max: 1, last: true });
      if (i % 3 === 1) Object.assign(bin.metrics.charging, { count: 0, nulls: 30, min: null, max: null, last: null });
      return bin;
    });
    assert(calendar.validate(b, now));
    const s = summary(b, 'charging');
    assert.equal(s.qualityPaths.length, 3);
    assert.deepEqual(s.qualityPaths.map(p => p.kind).sort(), ['mixed', 'partial', 'unknown']);
    assert.equal(s.qualityPaths.reduce((n, p) => n + (p.path.match(/M/g) || []).length, 0), 512);
    for (let i = 0; i < s.stateMarkers.length; i++) for (let j = i + 1; j < s.stateMarkers.length; j++)
      assert(Math.abs(s.stateMarkers[i].x - s.stateMarkers[j].x) >= 7 || Math.abs(s.stateMarkers[i].y - s.stateMarkers[j].y) >= 5,
        'Dense isolated state marks cannot merge visually into a false constant-state line');
    for (const lane of s.qualityPaths) {
      const strokes = [...lane.path.matchAll(/M([\d.]+),([\d.]+)H([\d.]+)/g)];
      assert(strokes.length > 0); assert.equal(strokes.map(m => m[0]).join(''), lane.path);
      for (const [, left, y, right] of strokes) {
        assert.equal(Number(y), 194, 'Quality sits at bounds.bottom + 14, not false/zero');
        assert(Number(right) > Number(left));
      }
    }
    assert(!/[HV]/.test(s.path), 'All uncertain buckets remain disconnected');
    const numeric = summary(b, 'active_power_w');
    assert.deepEqual(numeric.stateMarkers, []); assert.deepEqual(numeric.qualityPaths, []);
    assert.equal((numeric.path.match(/L/g) || []).length, 511, 'Numeric mean-line behavior is unchanged');
  }
});
test('coarse and partial acquisition quality preserve actual known categorical last-observation steps', () => {
  for (const change of [bin => { bin.has_gap = true; }, bin => { bin.complete = false; },
    bin => { bin.metrics.charging.count = 29; bin.metrics.charging.nulls = 1; }]) {
    const b = hourSeries('day'); b.buckets = b.buckets.slice(0, 5);
    b.buckets.forEach(bin => { bin.has_gap = false; bin.complete = true; bin.coverage_seconds = 60; });
    change(b.buckets[2]);
    const s = summary(b, 'charging');
    assert.equal((s.path.match(/M/g) || []).length, 1, 'A known unmixed last observation is not a missing value');
    assert.equal((s.path.match(/H/g) || []).length, 4, 'Connect the five actual last observations, not just hidden marker overlays');
    assert.deepEqual(s.qualityPaths.map(p => p.kind), ['partial']);
    assert.equal(s.stateMarkers.length, 0);
    assert.equal(s.markers.length, 1, 'Only the normal last-point marker remains');
  }
});
test('day diagnostics retain 136 known last observations despite 13 partial NULL bins and 3 coarse quality bins', () => {
  // Structural regression for the reported pattern; never imports a private dump.
  const b = hourSeries('day'), start = calendar.utc(b.range.from);
  b.range.to = new Date(start + 86400000).toISOString();
  b.selection.date = '2026-10-27';
  const states = { plugged_in: true, charging: false, below_commanded_current: true,
    error_code: 0, charging_state: 1, charging_state_raw: 33024, socket_lock_state: 257 };
  b.buckets = Array.from({ length: 288 }, (_, i) => {
    const samples = i < 136 ? i < 8 ? 147 : 148 : 0;
    const partial = i <= 120 && i % 10 === 0, coarse = [1, 2, 135].includes(i);
    const stat = metrics(samples);
    for (const [field, value] of Object.entries(states)) if (samples) Object.assign(stat[field], {
      count: samples - Number(partial), nulls: Number(partial), mean: null,
      min: Number(value), max: Number(value), last: value, mixed: false
    });
    return { from: new Date(start + i * 300000).toISOString(), to: new Date(start + (i + 1) * 300000).toISOString(),
      samples, has_gap: !samples || partial || coarse, complete: Boolean(samples) && i !== 135,
      coverage_seconds: !samples || coarse ? 0 : partial ? 180 : 300, metrics: stat };
  });
  assert(calendar.validate(b, now));
  assert.equal(b.buckets.reduce((n, bin) => n + bin.samples, 0), 20120);
  for (const period of ['hour', 'day', 'week', 'month', 'year']) {
    b.selection.period = period;
    for (const field of Object.keys(states)) {
      const s = summary(b, field);
      assert.equal((s.path.match(/M/g) || []).length, 1, `${period}/${field}: one observed-last trend`);
      assert.equal((s.path.match(/H/g) || []).length, 135);
      assert.equal((s.path.match(/V/g) || []).length, 135);
      assert.equal(s.stateMarkers.length, 0);
      assert.equal(s.qualityPaths.reduce((n, p) => n + (p.path.match(/M/g) || []).length, 0), 16,
        'Acquisition uncertainty stays below the main state metric');
      assert.match(s.labelAt(0), /Lücken \/ unvollständig/);
    }
  }
  b.selection.period = 'day';
  for (const damage of ['null-last', 'all-null', 'mixed', 'empty', 'missing']) {
    const broken = structuredClone(b), bin = broken.buckets[50], s = bin.metrics.charging;
    if (damage === 'null-last') Object.assign(s, { count: bin.samples - 1, nulls: 1, last: null });
    if (damage === 'all-null') Object.assign(s, { count: 0, nulls: bin.samples, min: null, max: null, last: null });
    if (damage === 'mixed') Object.assign(s, { min: 0, max: 1, last: false, mixed: true });
    if (damage === 'empty') { bin.samples = 0; bin.metrics = metrics(0); bin.coverage_seconds = 0; bin.complete = false; bin.has_gap = true; }
    if (damage === 'missing') broken.buckets.splice(50, 1);
    const series = summary(broken, 'charging');
    assert.equal((series.path.match(/M/g) || []).length, 2, `${damage}: split both neighbouring edges`);
    assert.equal((series.path.match(/H/g) || []).length, 133);
  }
});
test('legacy long-range constant zero W and 6 A retain local aggregates despite incomplete/gap context', () => {
  const b = hourSeries(); assert(calendar.validate(b, now));
  for (const field of ['active_power_w', 'current_limit_a']) {
    const series = summary(b, field);
    assertIndependentTicks(series, 60);
    assert(series.glyphs.every(g => g.gap));
    assert(series.glyphs.filter(g => g.kind === 'value').every(g => g.label.includes(field === 'active_power_w' ? 'Stichprobenmittel 0' : 'letzter Wert 6')));
  }
});
test('only complete adjacent buckets connect; empty, NULL, offline and missing intervals split paths', () => {
  const b = hourSeries();
  b.buckets.forEach(bin => { bin.complete = true; bin.has_gap = false; bin.coverage_seconds = 60; });
  assertIndependentTicks(summary(b, 'active_power_w'), 60);
  assert.equal(summary(b, 'active_power_w').renderPaths.find(p => p.kind === 'value').path.match(/M/g).length, 1);
  b.buckets[10].samples = 0; b.buckets[10].metrics = metrics(0); b.buckets[10].coverage_seconds = 0;
  b.buckets[20].metrics.active_power_w = { count: 0, nulls: 30, mean: null, min: null, max: null, last: null, mixed: false };
  b.buckets[30].has_gap = true;
  b.buckets[31].complete = false;
  b.buckets.splice(40, 1);
  assert(calendar.validate(b, now));
  const series = summary(b, 'active_power_w');
  assertIndependentTicks(series, 57);
  assert.equal(series.glyphs.filter(g => g.kind === 'value' && g.gap).length, 2);
  const normal = series.renderPaths.find(p => p.kind === 'value' && !p.gap);
  assert.equal(normal.path.match(/M/g).length, 5, 'Five separated fully observed runs; no path across missing data');
  assert.equal(series.renderPaths.find(p => p.kind === 'value' && p.gap).path.match(/M/g).length, 2);
});
test('varying numeric means connect despite mixed ranges and an unrelated unknown charging state', () => {
  const b = hourSeries();
  for (const [i, bin] of b.buckets.entries()) {
    bin.complete = true; bin.has_gap = false; bin.coverage_seconds = 60;
    bin.metrics.voltage_l1_v = { count: 30, nulls: 0, min: 228, max: 236, mean: 230 + i % 5, last: 232, mixed: true };
    bin.metrics.charging = { count: 0, nulls: 30, min: null, max: null, mean: null, last: null, mixed: false };
  }
  assert(calendar.validate(b, now));
  const path = summary(b, 'voltage_l1_v').renderPaths.find(p => p.kind === 'value').path;
  assert.equal((path.match(/M/g) || []).length, 1);
  assert.equal((path.match(/L/g) || []).length, 59);
  assert.equal(summary(b, 'charging').renderPaths.length, 0);
  b.buckets[20].metrics.voltage_l1_v.nulls = 1;
  b.buckets[20].metrics.voltage_l1_v.count = 29;
  const broken = summary(b, 'voltage_l1_v').renderPaths;
  assert.equal((broken.find(p => p.kind === 'value' && !p.gap).path.match(/M/g) || []).length, 2);
  assert(broken.some(p => p.kind === 'value' && p.gap));
});
test('partial physical min/max stays separate from mean and never fabricates a zero for missing mean', () => {
  const b = hourSeries();
  b.buckets = b.buckets.slice(0, 1);
  b.buckets[0].metrics.voltage_l1_v = { count: 29, nulls: 1, min: 220, max: 240, mean: 231, last: null, mixed: true };
  assert(calendar.validate(b, now));
  const series = summary(b, 'voltage_l1_v');
  assert.equal(series.glyphs.length, 2);
  assert(series.glyphs.every(g => g.gap && g.mixed));
  assert(series.glyphs[0].path.endsWith('Z'));
  assert(series.glyphs[1].label.includes('Stichprobenmittel 231'));
  b.buckets[0].metrics.voltage_l1_v.mean = null;
  assert.deepEqual(summary(b, 'voltage_l1_v').glyphs.map(g => g.kind), ['range']);
});
test('flags/codes never average mixed states; limit/session use actual last including NULL', () => {
  const b = fixture();
  b.selection.period = 'custom'; b.navigation = { previous: null, next: null, now: null };
  for (const field of ['charging', 'error_code']) {
    b.buckets[0].metrics[field] = { count: 150, nulls: 0, min: 0, max: 1, mean: null, last: field === 'charging' ? false : 0, mixed: true };
    assert.deepEqual(summary(b, field).glyphs.map(g => g.kind), ['range']);
  }
  for (const field of ['current_limit_a', 'session_energy_wh']) {
    b.buckets[0].metrics[field] = { count: 149, nulls: 1, min: 6, max: 16, mean: null, last: 7, mixed: true };
    const series = summary(b, field);
    assert.deepEqual(series.glyphs.map(g => g.kind), ['range', 'value']);
    assert(series.glyphs[1].label.includes(`letzter Wert ${new Intl.NumberFormat('de-AT', { maximumSignificantDigits: 6 }).format(7 / series.metric.divisor)}`));
    b.buckets[0].metrics[field].last = null;
    assert.deepEqual(summary(b, field).glyphs.map(g => g.kind), ['range']);
  }
  assert(calendar.validate(b, now));
});

test('512 buckets retain every extreme and label but need at most four paths per series', () => {
  const b = hourSeries(), start = calendar.utc(b.range.from);
  b.buckets = Array.from({ length: 512 }, (_, i) => ({
    ...b.buckets[0], metrics: metrics(30), has_gap: i % 7 === 0, complete: true,
    from: new Date(start + i * 6000).toISOString(), to: new Date(start + (i + 1) * 6000).toISOString(), coverage_seconds: 6
  }));
  b.buckets.forEach((bin, i) => Object.assign(bin.metrics.active_power_w, { min: i, max: i + 1000, mean: i + 500, last: i }));
  const p = calendar.buildSummaryPlot(b, charts.GROUPS[0], charts.defaults().selected, charts);
  const s = p.paths[0];
  assert.equal(p.bucketCount, 512); assert.equal(p.count, 15360);
  assert.equal(s.glyphs.length, 1024); assert(s.renderPaths.length <= 4);
  for (let i = 0; i < 512; i++) {
    const glyph = s.glyphs.find(g => g.bucketIndex === i && g.kind === 'range');
    assert(glyph); assert(glyph.label.includes('30 Werte'));
  }
  assert(p.hi >= 1.511); assert(p.lo <= 0);
  assert(s.renderPaths.every(g => !/NaN|Infinity/.test(g.path)));
  const uncertain = s.renderPaths.find(g => g.kind === 'value' && g.gap);
  assert(!uncertain.path.includes('L'), 'Incomplete intervals are independent subpaths, not a repaired trend');
});
test('calendar publishes metadata only and accepts HOUSE navigation only for the exact current query', () => {
  const ui = mountedCalendar();
  assert.equal(calendar.currentSelection, null); assert.equal(calendar.currentRange, null);
  assert.deepEqual(ui.events[0], { selection: null, range: null }, 'Late modules can read properties and early modules receive initial live state');
  ui.click('day');
  const original = { period: 'day', date: 'now', tz: calendar.ZONE };
  assert.deepEqual(calendar.currentSelection, original);
  const b = fixture(), metadata = { range: b.range, selection: b.selection, navigation: b.navigation };
  function deliver(query, value = metadata) {
    const event = new Event('evse:calendar-range');
    Object.defineProperty(event, 'detail', { value: { query, metadata: value } });
    ui.eventTarget.dispatchEvent(event);
  }
  deliver(calendarQuery({ period: 'year', date: 'now', tz: calendar.ZONE }));
  assert(ui.ids['calendar-prev'].disabled);
  deliver(calendarQuery(original), { ...metadata, buckets: [] });
  assert(ui.ids['calendar-prev'].disabled, 'Unknown metadata fields are not admitted');
  deliver(calendarQuery(original));
  assert(!ui.ids['calendar-prev'].disabled);
  assert.deepEqual(calendar.currentRange, b.range);
  assert.deepEqual(calendar.currentSelection, { period: 'day', at: b.range.from, tz: calendar.ZONE });
  assert.deepEqual(ui.instance.selection, original, 'Relative Now preference is not rewritten');
  assert(ui.events.every(e => Object.keys(e).sort().join() === 'range,selection'));
  const savedRange = calendar.currentRange;
  deliver(calendarQuery(original), metadata);
  assert.equal(ui.events.length, 3, 'Resolved fallback metadata is accepted only once');
  deliver(calendarQuery(calendar.currentSelection), { ...metadata, range: { ...b.range, from: 'invalid' } });
  assert.deepEqual(calendar.currentRange, savedRange);
  ui.click('live');
  deliver(calendarQuery(original));
  assert.equal(calendar.currentSelection, null); assert.equal(calendar.currentRange, null);
  assert(ui.ids['calendar-prev'].disabled);
});

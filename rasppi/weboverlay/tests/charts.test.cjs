'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const { METRICS, GROUPS, MAX_POINTS, RETENTION_MS, createHistory, buildPlot, observationIndex, timeTicks,
  defaults, normalizePreferences, loadPreferences, savePreferences, editPreferences, readings } = require('../static/charts.js');
const epoch = Date.parse('2026-10-04T12:00:00Z');
test('live time labels fit even at the minimum uint32 plot width across midnight', () => {
  const end = new Date(2026, 9, 4, 0, 0, 58).getTime();
  for (const left of [54, 64, 108]) for (const width of [240, 550]) {
    const right = width - 18;
    const ticks = timeTicks(end - 60000, end, { width, left, right });
    assert(ticks.length >= (width >= 550 ? 5 : 2));
    assert.deepEqual([ticks[0].text, ticks.at(-1).text], ['23:59:58', '00:00:58']);
    assert.deepEqual([ticks[0].x, ticks.at(-1).x], [left, right]);
    // Synthetic wide font: reserve eight units for every digit and colon.
    let previous = -Infinity;
    for (const { text, anchor, x } of ticks) {
      const size = text.length * 8;
      const start = x - size * { start: 0, middle: .5, end: 1 }[anchor];
      assert(start >= 0 && start + size <= width && start > previous, `${width}/${left}: ${text}`);
      previous = start + size;
    }
  }
});
test('inspection uses half-open real intervals, never evenly spaced indexes or a nearby reading in a long gap', () => {
  const iso = minutes => new Date(epoch + minutes * 60000).toISOString();
  const bins = [[0, 3], [3, 63], [90, 92]].map(([from, to]) => ({ from: iso(from), to: iso(to) }));
  for (const [minute, expected] of [[-1, -1], [1, 0], [3, 1], [62, 1], [63, -1], [80, -1], [91, 2], [92, -1]])
    assert.equal(observationIndex(bins, epoch + minute * 60000, true), expected);
  const raw = [{ t: epoch, power_w: null }, { t: epoch + 30000, power_w: 1000 }];
  assert.equal(observationIndex(raw, epoch, false), 0, 'NULL itself stays selectable');
  assert.equal(observationIndex(raw, epoch + 15000, false), -1);
  assert.equal(observationIndex(raw, epoch + 29999, false), 1);
});
test('hidden chart mount queues no frames; live pointer movement reads no inspection geometry', () => {
  const nodes = [], listeners = {}, frames = [];
  let geometryReads = 0;
  const element = () => {
    const attributes = new Map(), events = {};
    const node = { textContent: '', hidden: false, events,
      append() {}, remove() {}, setAttribute: (key, value) => attributes.set(key, String(value)),
      getAttribute: key => attributes.get(key) ?? null,
      toggleAttribute() {}, addEventListener: (key, fn) => { events[key] = fn; },
      getBoundingClientRect() { geometryReads++; return { width: 390, left: 0 }; } };
    nodes.push(node); return node;
  };
  const grid = element();
  const document = { hidden: true, getElementById: id => id === 'chart-grid' ? grid : null,
    createElement: element, createElementNS: element,
    addEventListener: (key, fn) => { (listeners[key] ||= []).push(fn); } };
  const window = { addEventListener() {}, requestAnimationFrame: fn => { frames.push(fn); return frames.length; } };
  vm.runInNewContext(fs.readFileSync(require.resolve('../static/charts.js'), 'utf8'), { document, window });
  const mounted = window.OverlayCharts.mount();
  assert.equal(frames.length, 0);
  mounted.update({ status: 'waiting', values: null, envelope: null });
  assert.equal(frames.length, 0); assert.equal(geometryReads, 0);
  document.hidden = false;
  for (const fn of listeners.visibilitychange) fn();
  assert.equal(frames.length, 1);
  frames.shift()();
  const before = geometryReads;
  assert(before > 0, 'visible charts measure their actual cards');
  for (const node of nodes) node.events.pointermove?.({ clientX: 50 });
  assert.equal(geometryReads, before, 'raw/live charts have no archive bucket inspection');
});
const values = { active_power_w: 7400, session_energy_wh: 1500, current_limit_a: 16,
  current_a: [6.123, 5, 0], voltage_v: [235.7, 234, 236], plugged_in: true, charging: false,
  below_commanded_current: true, error_code: 0, charging_state: 1, charging_state_raw: 33024, socket_lock_state: 273 };
const live = (t, overrides = {}) => ({ status: 'live', envelope: { timestamp: new Date(t).toISOString() },
  values: { ...values, ...overrides } });
const plot = (history, id, now, selected = defaults().selected) => buildPlot(history.window(now, 15),
  GROUPS.find(g => g.id === id), selected, now - RETENTION_MS, now);

test('window-edge display context clips a proven raw segment, without counting or inventing a measurement', () => {
  const h = createHistory();
  h.observe(live(epoch - 4000, { active_power_w: 1000 }), epoch - 4000);
  h.observe(live(epoch + 4000, { active_power_w: 3000 }), epoch + 4000);
  const now = epoch + 60000;
  assert.equal(h.window(now, 1).length, 1, 'Public measurement window remains unchanged');
  const context = h.window(now, 1, true);
  assert.equal(context.length, 2); assert.equal(context[1].breakBefore, false);
  const p = buildPlot(context, GROUPS[0], defaults().selected, epoch, now);
  assert.equal(p.count, 1); assert.equal(p.points.length, 1);
  assert.match(p.paths[0].path, /^M62\.00,[\d.]+L/);
  assert(p.paths[0].markers.every(m => Number(m.x) >= 62));
  for (const change of [
    list => { list[1].breakBefore = true; },
    list => { list[0].values.power = null; },
    list => { list[0].seriesBreak.power = true; },
    list => { list[1].t = epoch + 8000; }, // More than the raw 10s limit.
    list => { list[0].recordType = 'minute'; }
  ]) {
    const list = h.window(now, 1, true); change(list);
    const q = buildPlot(list, GROUPS[0], defaults().selected, epoch, now);
    assert(!q.paths[0].path.includes('L'), 'NULL, explicit barrier, raw timeout and product seam cannot acquire a boundary connection');
  }
});

test('boolean boundary clipping uses a held step, never a fractional state', () => {
  const points = [{ t: epoch - 4000, values: { plugged: 0 } }, { t: epoch + 4000, values: { plugged: 1 } }];
  const group = GROUPS.find(g => g.id === 'flags');
  const p = buildPlot(points, group, { plugged: true }, epoch, epoch + 60000);
  assert.match(p.paths[0].path, /^M62\.00,180\.00H[\d.]+V25\.00$/);
  assert.equal(p.count, 1);
});

test('hidden outliers cannot flatten visible axes across a timeout, explicit barrier or product seam', () => {
  const group = GROUPS.find(g => g.id === 'voltage'), selected = { 'voltage-0': true };
  const visible = [{ t: epoch + 4000, values: { 'voltage-0': 230 } }, { t: epoch + 8000, values: { 'voltage-0': 231 } }];
  const reference = buildPlot(visible, group, selected, epoch, epoch + 60000);
  for (const [time, block] of [
    [epoch - 40000, () => {}],
    [epoch - 4000, p => { p.breakBefore = true; }],
    [epoch - 4000, (p, prior) => { prior.recordType = 'minute'; }],
    [epoch - 4000, (p, prior) => { prior.seriesBreak = { 'voltage-0': true }; }]
  ]) {
    const prior = { t: time, values: { 'voltage-0': 1000 } }, list = structuredClone(visible);
    block(list[0], prior);
    const p = buildPlot([prior, ...list], group, selected, epoch, epoch + 60000);
    assert.equal(p.lo, reference.lo); assert.equal(p.hi, reference.hi);
  }
  const p = buildPlot([{ t: epoch - 4000, values: { 'voltage-0': 1000 } }, ...visible], group, selected, epoch, epoch + 60000);
  assert(p.hi >= 615 && p.hi < 1000, 'Only the actual interpolated boundary value belongs to the visible scale');
  assert.match(p.paths[0].path, /^M62\.00,[\d.]+L/);
});

function minuteBatch() {
  const iso = t => new Date(t).toISOString(), now = epoch + 180000;
  return { schema_version: 3, read_only: true, status: 'ok', reason: 'fixture', generated_at: iso(now),
    minutes: 15, range: { from: iso(now - RETENTION_MS), to: iso(now) }, complete: true,
    samples: [0, 1, 2].map(i => ({ id: String(epoch / 60000 + i + 1), timestamp: iso(epoch + i * 60000 + 30000),
      received_at: iso(epoch + (i + 1) * 60000), status: 'ok', values: { ...values, current_a: [...values.current_a], voltage_v: [...values.voltage_v] },
      break_before: i === 0, interval: { from: iso(epoch + i * 60000), to: iso(epoch + (i + 1) * 60000),
        complete: true, has_gap: false, break_fields: [] } })) };
}
test('inspection prefers the covered SQL minute at both raw seams, even for NULL and broken series', () => {
  const b = minuteBatch(), h = createHistory(), end = epoch + 180000;
  b.samples[0].values.active_power_w = null;
  b.samples[2].interval.has_gap = true;
  b.samples[2].interval.break_fields = ['charging'];
  b.samples.unshift({ id: '99', timestamp: iso(epoch - 2000), received_at: iso(epoch - 1000),
    status: 'ok', values, break_before: true, interval: null });
  assert(h.importHistory(b, end));
  h.observe(live(end + 2000), end + 2000);
  const rows = h.window(end + 2000, 15);
  for (const [offset, expected] of [[-7001, -1], [-7000, 0], [-1, 0], [0, 1], [8000, 1],
    [59999, 1], [60000, 2], [120000, 3], [172000, 3], [179999, 3], [180000, 4], [182000, 4]])
    assert.equal(observationIndex(rows, epoch + offset, false), expected, `offset ${offset}`);
  assert.equal(rows[1].values.power, null);
  assert(rows[1].seriesBreak.power && rows[3].seriesBreak.charging);
  assert(rows[1].breakBefore && rows[3].breakBefore && rows[4].breakBefore);
});
test('inspection never extends a minute into a missing capture or beyond the final interval', () => {
  const b = minuteBatch(), h = createHistory(), end = epoch + 180000;
  b.samples.splice(1, 1);
  assert(h.importHistory(b, end));
  const rows = h.window(end, 15);
  for (const offset of [-1, 60000, 90000, 119999, 180000])
    assert.equal(observationIndex(rows, epoch + offset, false), -1, `offset ${offset}`);
  assert.equal(observationIndex(rows, epoch + 120000, false), 1);
  assert(rows[1].breakBefore);
});
test('schema 3 validates true minute products and preserves own NULL/mixed break evidence without globalizing it', () => {
  const now = epoch + 180000, b = minuteBatch(), h = createHistory();
  assert(h.importHistory(b, now));
  assert.equal((plot(h, 'power', now).paths[0].path.match(/L/g) || []).length, 2);
  b.samples[1].interval.break_fields = ['charging', 'current_l2_a'];
  assert(h.importHistory(b, now));
  assert.equal((plot(h, 'power', now).paths[0].path.match(/L/g) || []).length, 2);
  const currents = plot(h, 'current', now).paths;
  assert.equal((currents.find(p => p.metric.id === 'current-0').path.match(/L/g) || []).length, 2);
  assert.equal((currents.find(p => p.metric.id === 'current-1').path.match(/M/g) || []).length, 3);
  assert.equal((plot(h, 'flags', now).paths.find(p => p.metric.id === 'charging').path.match(/M/g) || []).length, 3);
  const points = h.window(now, 15);
  assert.equal(points[0].recordType, 'minute'); assert.equal(points[0].source, 'sql');
  b.samples[0].interval.has_gap = true; b.samples[0].values.active_power_w = 9999;
  assert.equal(h.window(now, 15)[0].values.power, 7.4, 'Caller retains no ownership of stored data');
  assert.equal((plot(h, 'power', now).paths[0].path.match(/L/g) || []).length, 2);
});
test('schema 3 fails closed for partial/global gaps, missing captures, raw cutover and independent live tail', () => {
  const now = epoch + 180000;
  for (const cause of ['has_gap', 'complete', 'missing']) {
    const b = minuteBatch(), h = createHistory();
    if (cause === 'missing') b.samples.splice(1, 1);
    else b.samples[1].interval[cause] = cause === 'has_gap';
    assert(h.importHistory(b, now));
    assert(!plot(h, 'power', now).paths[0].path.includes('L'));
  }
  const b = minuteBatch(), h = createHistory();
  b.samples.unshift({ id: '99', timestamp: new Date(epoch - 2000).toISOString(), received_at: new Date(epoch - 1000).toISOString(),
    status: 'ok', values, break_before: true, interval: null });
  b.samples[1].break_before = false; // Even a bad seam flag cannot bridge different products.
  assert(h.importHistory(b, now));
  h.observe(live(epoch + 150000), now); // Centre timestamp does not outrank the interval end.
  h.observe(live(now + 1000), now + 1000);
  const p = h.window(now + 1000, 15);
  assert.equal(p.at(-1).source, 'live'); assert(p.at(-1).breakBefore); assert(p[1].breakBefore);
  assert.equal(p.filter(v => v.source === 'live').length, 1);
});
test('schema 3 interval evidence is strict and cannot be forged through arbitrary buildPlot input', () => {
  for (const mutate of [b => delete b.samples[0].interval, b => b.samples[0].interval.extra = true,
    b => b.samples[0].interval.break_fields = ['voltage_v'], b => b.samples[0].interval.break_fields = ['charging', 'charging'],
    b => b.samples[0].id = '1', b => b.samples[0].timestamp = b.samples[0].interval.from,
    b => b.samples[0].received_at = b.samples[0].timestamp, b => b.samples[0].interval.complete = 1,
    b => b.samples[0].interval.to = b.samples[1].interval.to]) {
    const b = minuteBatch(); mutate(b); assert.equal(createHistory().importHistory(b, epoch + 180000), false);
  }
  const forged = [0, 1].map(i => ({ t: epoch + i * 60000 + 30000, source: 'sql', recordType: 'minute',
    values: { power: 1 }, breakBefore: false, interval: minuteBatch().samples[i].interval }));
  assert(!buildPlot(forged, GROUPS[0], defaults().selected, epoch, epoch + 180000).paths[0].path.includes('L'));
});

test('HOUSE hour/day/week use signed mean centre lines without bands; raw 10s limit is unchanged', () => {
  const house = require('../static/smartmeter-chart.js');
  for (const period of ['hour', 'day', 'week', 'month', 'year', 'custom']) {
    const b = { selection: { period }, range: { from: new Date(epoch).toISOString(), to: new Date(epoch + 240000).toISOString() },
      buckets: [0, -1000, 2000, 0].map((value, i) => ({ from: new Date(epoch + i * 60000).toISOString(),
        to: new Date(epoch + (i + 1) * 60000).toISOString(), samples: 30, complete: true, has_gap: false, coverage_seconds: 60,
        metrics: { power_w: { count: 30, nulls: 0, mean: value, min: value, max: value, last: value, mixed: false } } })) };
    const p = house.buildArchivePlot(b);
    assert.equal((p.path.match(/L/g) || []).length, 3); assert.equal((p.path.match(/M/g) || []).length, 1);
    assert.equal(p.band === '', period !== 'custom');
    if (period !== 'custom') {
      for (const reason of ['has_gap', 'complete', 'nulls', 'coverage']) {
        const copy = JSON.parse(JSON.stringify(b)), bin = copy.buckets[1];
        if (reason === 'has_gap') bin.has_gap = true;
        if (reason === 'complete') bin.complete = false;
        if (reason === 'nulls') { bin.metrics.power_w.nulls = 1; bin.metrics.power_w.count = 29; }
        if (reason === 'coverage') bin.coverage_seconds = 59;
        const broken = house.buildArchivePlot(copy);
        assert.equal(broken.band, '');
        assert.equal(broken.path, p.path, 'Partial NULL and coarse quality changes cannot erase known aggregate means');
        assert.equal(broken.markers.length, 0);
        assert(!broken.path.includes('H'), 'No short aggregate ticks');
      }
    }
  }
  assert(!house.buildPlot([{ t: epoch, power_w: 0 }, { t: epoch + 60000, power_w: 0 }], epoch, epoch + 60000).path.includes('L'));
  const raw = buildPlot([{ t: epoch, values: { power: 0 } }, { t: epoch + 60000, values: { power: 0 } }],
    GROUPS[0], defaults().selected, epoch, epoch + 60000);
  assert(!raw.paths[0].path.includes('L'), 'Wallbox raw 10s boundary also remains unchanged');
});

test('readings keep units, genuine zero, and unknown flags distinct', () => {
  const v = readings({ ...values, plugged_in: null, charging: false });
  assert.equal(v.power, 7.4); assert.equal(v.energy, 1.5); assert.equal(v['current-0'], 6.123);
  assert.equal(v.plugged, null); assert.equal(v.charging, 0); assert.equal(v.below, 1);
  assert.equal(readings({ ...values, active_power_w: Infinity }).power, null);
});
test('polling a cached timestamp adds no measurements, same-second updates replace only values', () => {
  const h = createHistory();
  for (let i = 0; i < 50; i++) h.observe(live(epoch), epoch + i * 100);
  assert.equal(h.size, 1);
  h.observe(live(epoch, { active_power_w: 8000 }), epoch + 5000);
  assert.equal(h.size, 1); assert.equal(h.window(epoch + 5000, 15)[0].values.power, 8);
});
test('identical freshness ticks do not reread metrics but still enforce clock, age and outage barriers', () => {
  const h = createHistory(), view = live(epoch);
  let reads = 0;
  Object.defineProperty(view.values, 'active_power_w', { get() { reads++; return 7400; } });
  h.observe(view, epoch);
  const first = reads, revision = h.revision;
  for (let i = 1; i <= 100; i++) h.observe(view, epoch + i * 100);
  assert.equal(reads, first); assert.equal(h.revision, revision);
  h.observe({ status: 'stale', values: null }, epoch + 10100);
  h.observe(view, epoch + 10200);
  h.observe(live(epoch + 12000), epoch + 12000);
  assert.equal((plot(h, 'power', epoch + 12000).paths[0].path.match(/M/g) || []).length, 2);
  h.observe(view, epoch - 1); assert.equal(h.size, 1, 'Rollback clears the old timeline even for a reused envelope');
  h.observe(view, epoch + RETENTION_MS + 1); assert.equal(h.size, 0);
});
test('page restoration clears measurements, timestamp identity and clock anchors', () => {
  const h = createHistory();
  h.observe(live(epoch), epoch); h.observe(live(epoch + 2000), epoch + 2000);
  const revision = h.revision;
  h.clear();
  assert.equal(h.size, 0); assert(h.revision > revision);
  h.observe(live(epoch), epoch);
  assert.equal(h.size, 1);
  const p = plot(h, 'power', epoch);
  assert(!p.paths[0].path.includes('L')); assert.equal(p.paths[0].markers.length, 1);
});
test('offline/recovery gaps cannot be filled by the same cached timestamp', () => {
  const h = createHistory();
  h.observe(live(epoch), epoch);
  h.observe({ status: 'offline', values: null }, epoch + 1000);
  h.observe(live(epoch, { active_power_w: 9000 }), epoch + 2000);
  assert.equal(h.size, 1); assert.equal(h.window(epoch + 2000, 15)[0].values.power, 7.4);
  h.observe(live(epoch + 4000), epoch + 4000);
  const path = plot(h, 'power', epoch + 4000).paths[0].path;
  assert.equal((path.match(/M/g) || []).length, 2); assert(!path.includes('L'));
  assert.equal(plot(h, 'power', epoch + 4000).paths[0].markers.length, 1,
    'Subpixel-near isolated markers are thinned without joining their paths');
});
test('all nonlive states create gaps, without invented zero measurements', () => {
  for (const status of ['waiting', 'offline', 'stale', 'clock_error', 'invalid', 'read_error']) {
    const h = createHistory(); h.observe(live(epoch), epoch);
    h.observe({ status, values: null }, epoch + 1000);
    h.observe(live(epoch + 2000), epoch + 2000);
    assert.equal(h.size, 2);
    assert.equal((plot(h, 'power', epoch + 2000).paths[0].path.match(/M/g) || []).length, 2);
  }
});
test('regular samples connect; unknown values and missed intervals break individual lines', () => {
  const h = createHistory();
  h.observe(live(epoch), epoch); h.observe(live(epoch + 2000), epoch + 2000);
  assert(plot(h, 'power', epoch + 2000).paths[0].path.includes('L'));
  assert.equal(plot(h, 'power', epoch + 2000).paths[0].markers.length, 1);
  h.observe(live(epoch + 4000, { plugged_in: null }), epoch + 4000);
  h.observe(live(epoch + 6000), epoch + 6000);
  const flag = plot(h, 'flags', epoch + 6000).paths.find(p => p.metric.id === 'plugged').path;
  assert.equal((flag.match(/M/g) || []).length, 2); assert(flag.includes('H') && flag.includes('V'));
  h.observe(live(epoch + 20000), epoch + 20000);
  assert.equal((plot(h, 'power', epoch + 20000).paths[0].path.match(/M/g) || []).length, 2);
});
test('buffer has point and 15 minute bounds even at high sample rates', () => {
  const h = createHistory();
  for (let i = 0; i < MAX_POINTS + 100; i++) h.observe(live(epoch + i), epoch + i);
  assert.equal(h.size, MAX_POINTS);
  h.observe({ status: 'offline' }, epoch + RETENTION_MS + 5000);
  assert.equal(h.size, 0);
});
test('offline and responsive geometry preserve already observed connected history', () => {
  const h = createHistory();
  h.observe(live(epoch), epoch); h.observe(live(epoch + 2000), epoch + 2000);
  const narrow = { width: 244, height: 230, left: 54, right: 226, top: 20, bottom: 188 };
  const group = GROUPS.find(g => g.id === 'power');
  h.observe({ status: 'offline', values: null }, epoch + 3000);
  const p = buildPlot(h.window(epoch + 3000, 1), group, defaults().selected,
    epoch + 3000 - 60000, epoch + 3000, narrow);
  assert.equal(p.count, 2); assert(p.paths[0].path.includes('L'));
  assert(!/NaN|Infinity/.test(p.paths[0].path));
});
test('same-second unknown transitions keep gaps on both sides of only that series', () => {
  for (const key of ['plugged_in', 'charging']) {
    const id = key === 'plugged_in' ? 'plugged' : 'charging';
    const h = createHistory();
    h.observe(live(epoch, { [key]: true }), epoch);
    h.observe(live(epoch + 2000, { [key]: null }), epoch + 2000);
    h.observe(live(epoch + 2000, { [key]: true }), epoch + 2100);
    h.observe(live(epoch + 4000, { [key]: true }), epoch + 4000);
    const path = plot(h, 'flags', epoch + 4000).paths.find(p => p.metric.id === id).path;
    assert.equal((path.match(/M/g) || []).length, 3);
    assert.equal((plot(h, 'power', epoch + 4000).paths[0].path.match(/M/g) || []).length, 1);
    const copy = h.window(epoch + 4000, 15); copy[1].seriesBreak[id] = false;
    assert(h.window(epoch + 4000, 15)[1].seriesBreak[id]);
  }
});
test('clock reversal resets history; future/old/invalid timestamps do not enter it', () => {
  const h = createHistory(); h.observe(live(epoch), epoch);
  h.observe({ status: 'waiting' }, epoch - 1000); assert.equal(h.size, 0);
  h.observe(live(epoch + 20000), epoch); assert.equal(h.size, 0);
  h.observe(live(epoch - RETENTION_MS - 1), epoch); assert.equal(h.size, 0);
  h.observe({ status: 'live', values, envelope: { timestamp: 'not-a-date' } }, epoch);
  assert.equal(h.size, 0);
});
test('late out-of-order samples cannot rewrite time order or bridge a gap', () => {
  const h = createHistory(); h.observe(live(epoch), epoch);
  h.observe(live(epoch - 1000), epoch + 1000); h.observe(live(epoch + 2000), epoch + 2000);
  assert.equal(h.size, 2);
  assert.equal((plot(h, 'power', epoch + 2000).paths[0].path.match(/M/g) || []).length, 2);
});
test('window has copy ownership and restricts selected time range', () => {
  const h = createHistory(); h.observe(live(epoch), epoch);
  const result = h.window(epoch, 1); result[0].values.power = 99;
  assert.equal(h.window(epoch, 1)[0].values.power, 7.4);
  assert.equal(h.window(epoch + 120000, 1).length, 0);
  assert.equal(h.window(epoch + 120000, 5).length, 1);
});
test('hidden metrics vanish from plot series; booleans use fixed 0/1 axes', () => {
  const h = createHistory(); h.observe(live(epoch), epoch);
  const selected = { ...defaults().selected, 'current-1': false };
  assert(!plot(h, 'current', epoch, selected).metrics.some(m => m.id === 'current-1'));
  const flags = plot(h, 'flags', epoch); assert.equal(flags.lo, 0); assert.equal(flags.hi, 1);
  assert.deepEqual(plot(h, 'current', epoch, Object.fromEntries(METRICS.map(m => [m.id, false]))).paths, []);
});
test('empty and constant charts have finite coordinates and defined axes', () => {
  for (const g of GROUPS) {
    const p = buildPlot([], g, defaults().selected, epoch - 60000, epoch);
    assert(Number.isFinite(p.lo) && Number.isFinite(p.hi) && p.hi > p.lo);
  }
  const h = createHistory(); h.observe(live(epoch, { active_power_w: 0 }), epoch);
  assert(!/NaN|Infinity/.test(plot(h, 'power', epoch).paths[0].path));
});
test('bounds-only archive scaling retains extrema without constructing raw paths', () => {
  const geometry = { width: 320, height: 230, left: 54, right: 302, top: 20, bottom: 188 };
  const points = [{ t: epoch - 1000, values: { power: 0 } },
    { t: epoch, values: { power: Number.MAX_SAFE_INTEGER / 1000 } }];
  const p = buildPlot(points, GROUPS[0], defaults().selected, epoch - 1000, epoch, geometry, true);
  assert.deepEqual(p.paths, []); assert.equal(p.count, 2); assert.equal(p.points, points);
  assert.equal(p.lo, 0); assert(p.hi > Number.MAX_SAFE_INTEGER / 1000);
  assert(Number.isFinite(p.hi), 'Extreme but valid input keeps a finite archive scale');
});
test('preferences persist booleans only and whitelist IDs/ranges', () => {
  const normal = normalizePreferences({ minutes: 15, selected: { power: false, charging: 'false', injected: true } });
  assert.equal(normal.minutes, 15); assert.equal(normal.selected.power, false);
  assert.equal(normal.selected.charging, true); assert(!Object.hasOwn(normal.selected, 'injected'));
  assert.equal(normalizePreferences({ minutes: Infinity }).minutes, 5);
  const storage = { value: null, getItem() { return this.value; }, setItem(key, value) { this.value = value; } };
  assert(savePreferences(storage, normal)); assert.deepEqual(loadPreferences(storage), normal);
  storage.value = '{broken'; assert.deepEqual(loadPreferences(storage), defaults());
});
test('disabled/unavailable storage degrades without losing current-page preferences', () => {
  const denied = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('quota'); } };
  assert.deepEqual(loadPreferences(denied), defaults()); assert.equal(savePreferences(denied, defaults()), false);
  assert.deepEqual(loadPreferences(null), defaults());
});
test('a diagnostics reset and a stale diagram tab edit retain all 16 choices across both pages', () => {
  const storage = { value: null, getItem() { return this.value; }, setItem(key, value) { this.value = value; } };
  const staleTab = defaults();
  const draft = editPreferences(storage, staleTab, { power: false, charging: false }, 15);
  savePreferences(storage, draft);
  const reset = editPreferences(storage, staleTab, Object.fromEntries(METRICS.filter(m =>
    GROUPS.find(g => g.id === m.group).step).map(m => [m.id, true])));
  assert.equal(reset.selected.power, false); assert.equal(reset.selected.charging, true); assert.equal(reset.minutes, 15);
  savePreferences(storage, editPreferences(storage, reset, { lock: false }));
  const updated = editPreferences(storage, staleTab, { 'current-1': false });
  assert.equal(updated.selected.lock, false); assert.equal(updated.selected['current-1'], false);
  assert.equal(Object.keys(updated.selected).length, 16); assert.equal(updated.minutes, 15);
});

const iso = t => new Date(t).toISOString();
const row = (t, id = '18446744073709551615', overrides = {}) => ({ id, timestamp: iso(t), received_at: iso(t),
  status: 'ok', values: { ...values }, break_before: true, ...overrides });
const batch = (samples, overrides = {}) => ({ schema_version: 1, read_only: true, status: 'ok', reason: 'Archiv',
  generated_at: iso(epoch), minutes: 15, range: { from: iso(epoch - RETENTION_MS), to: iso(epoch) },
  complete: true, samples, ...overrides });

test('archive import is independent, bounded and idempotent; string uint64 IDs stay exact', () => {
  const h = createHistory(), data = batch([row(epoch - 2000), row(epoch, '2', { break_before: false })]);
  assert.equal(h.importHistory(data, epoch), true);
  assert.equal(h.size, 2);
  assert.equal(h.window(epoch, 15)[0].id, '18446744073709551615');
  assert.equal(h.window(epoch, 15)[0].values.charging, 0);
  assert(plot(h, 'power', epoch).paths[0].path.includes('L'));
  const revision = h.revision;
  assert.equal(h.importHistory(data, epoch), true); assert.equal(h.revision, revision);
  assert.equal(h.importHistory(batch([], { status: 'disabled' }), epoch), true);
  assert.equal(h.size, 2);
});
test('archive validation is whole-batch atomic and rejects type, shape, time and uint64 errors', () => {
  const invalids = [
    b => { b.schema_version = 2; }, b => { b.read_only = false; }, b => { b.complete = null; },
    b => { b.extra = 'secret'; }, b => { b.samples[1].id = 9007199254740992; },
    b => { b.samples[1].id = '18446744073709551616'; }, b => { b.samples[1].id = '01'; },
    b => { b.samples[1].values.charging = 0; }, b => { b.samples[1].values.plugged_in = 'false'; },
    b => { b.samples[1].values.current_a = [0, 0]; }, b => { b.samples[1].values.active_power_w = Infinity; },
    b => { b.samples[1].values.error_code = -1; }, b => { b.samples[1].values.charging_state_raw = 4294967296; },
    b => { b.samples[1].timestamp = iso(epoch + 6000); }, b => { b.generated_at = iso(epoch + 6000); },
    b => { b.samples[1].received_at = iso(epoch + 6000); },
    b => { b.samples[1].received_at = '2026-02-30T00:00:00Z'; },
    b => { b.samples[1].timestamp = iso(epoch - RETENTION_MS - 1); },
    b => { b.samples.reverse(); }, b => { b.samples[0].break_before = false; },
    b => { b.range.from = iso(epoch - 60000); }, b => { b.status = 'disabled'; },
    b => { b.samples[1].status = 'error'; }, b => { b.samples[1].values = null; }
  ];
  for (const corrupt of invalids) {
    const h = createHistory(); h.observe(live(epoch - 1000), epoch);
    const before = h.window(epoch, 15), revision = h.revision;
    const data = batch([row(epoch - 2000, '1'), row(epoch, '2', { break_before: false })]); corrupt(data);
    assert.equal(h.importHistory(data, epoch), false);
    assert.deepEqual(h.window(epoch, 15), before); assert.equal(h.revision, revision);
  }
});
test('same-time SQL null/error transitions protect both neighbours, including receipt/ID ties', () => {
  for (const error of [false, true]) {
    const h = createHistory();
    const middle = error ? { status: 'error', values: null } : { values: { ...values, plugged_in: null } };
    const data = batch([
      row(epoch - 4000, '1'),
      row(epoch - 2000, '9007199254740992', { break_before: false }),
      row(epoch - 2000, '9007199254740993', { break_before: false, ...middle }),
      row(epoch - 2000, '9007199254740994', { break_before: false }),
      row(epoch, '5', { break_before: false })
    ]);
    assert(h.importHistory(data, epoch)); assert.equal(h.size, 3);
    const path = plot(h, 'flags', epoch).paths.find(p => p.metric.id === 'plugged').path;
    assert.equal((path.match(/M/g) || []).length, 3);
    if (error) assert.equal((plot(h, 'power', epoch).paths[0].path.match(/M/g) || []).length, 3);
    const rev = h.revision; h.importHistory(data, epoch); assert.equal(h.revision, rev);
  }
});
test('receipt timestamps normalize Z/+00:00 and retain submillisecond ordering', () => {
  const h = createHistory();
  assert(h.importHistory(batch([
    row(epoch, '9', { received_at: '2026-10-04T12:00:00.000001+00:00' }),
    row(epoch, '1', { received_at: '2026-10-04T12:00:00.000002Z', values: { ...values, active_power_w: 8000 } })
  ]), epoch));
  assert.equal(h.window(epoch, 15)[0].values.power, 8);
});
test('six-fraction live and SQL timestamps share precise keys, live priority and the normal live edge', () => {
  for (const sqlFirst of [false, true]) {
    const h = createHistory();
    const stamps = [iso(epoch - 2000), iso(epoch - 1000)].map(s => s.replace('.000Z', '.123456Z'));
    const data = batch(stamps.map((timestamp, i) => row(epoch - 2000 + i * 1000, String(i + 1), {
      timestamp: timestamp.replace('Z', '+00:00'), break_before: i === 0,
      values: { ...values, active_power_w: 99000 }
    })));
    if (sqlFirst) assert(h.importHistory(data, epoch));
    stamps.forEach((timestamp, i) => h.observe({ ...live(epoch), envelope: { timestamp },
      values: { ...values, active_power_w: 7000 + i * 1000 } }, epoch));
    if (!sqlFirst) assert(h.importHistory(data, epoch));
    assert.equal(h.size, 2);
    const points = h.window(epoch, 15);
    assert(points.every(p => p.source === 'live'));
    assert.deepEqual(points.map(p => p.values.power), [7, 8]);
    assert(points.every(p => p.t !== Math.trunc(p.t)), 'Keys retain the fractional milliseconds');
    const path = plot(h, 'power', epoch).paths[0].path;
    assert.equal((path.match(/M/g) || []).length, 1); assert(path.includes('L'));
  }
});
test('distinct SQL microsecond timestamps within one millisecond retain null barriers and separate points', () => {
  const h = createHistory();
  const stamps = ['123455', '123456', '123457'].map(fraction => iso(epoch - 1000).replace('.000Z', `.${fraction}Z`));
  assert(h.importHistory(batch(stamps.map((timestamp, i) => row(epoch - 1000, String(i + 1), {
    timestamp, break_before: i === 0, values: { ...values, plugged_in: i === 1 ? null : true }
  }))), epoch));
  const points = h.window(epoch, 15);
  assert.equal(h.size, 3); assert(points[0].t < points[1].t && points[1].t < points[2].t);
  assert.equal(Math.trunc(points[0].t), Math.trunc(points[2].t));
  assert.deepEqual(points.map(p => p.values.plugged), [1, null, 1]);
  const flags = plot(h, 'flags', epoch).paths.find(p => p.metric.id === 'plugged').path;
  assert.equal((flags.match(/M/g) || []).length, 2); assert(!flags.includes('H'));
  assert(plot(h, 'power', epoch).paths[0].path.includes('L'));
});
test('receipt/ID metadata-only changes do not redraw; newer SQL values win independently of import order', () => {
  for (const reverse of [false, true]) {
    const h = createHistory();
    const a = batch([row(epoch, '9007199254740992')]);
    const b = batch([row(epoch, '9007199254740993', { values: { ...values, active_power_w: 8000 } })]);
    for (const data of reverse ? [b, a] : [a, b]) assert(h.importHistory(data, epoch));
    assert.equal(h.window(epoch, 15)[0].values.power, 8);
    const rev = h.revision;
    assert(h.importHistory(batch([row(epoch, '9007199254740994', { values: { ...values, active_power_w: 8000 } })]), epoch));
    assert.equal(h.revision, rev);
  }
});
test('SQL cannot overwrite live or heal an offline same-timestamp gap; seams disconnect', () => {
  const h = createHistory(); h.observe(live(epoch - 4000), epoch - 4000);
  h.observe({ status: 'offline' }, epoch - 3000);
  const data = batch([row(epoch - 4000, '1', { values: { ...values, active_power_w: 99000 } }),
    row(epoch - 2000, '2', { break_before: false }), row(epoch, '3', { break_before: false })]);
  assert(h.importHistory(data, epoch));
  h.observe(live(epoch - 4000, { active_power_w: 12000 }), epoch - 1000);
  assert.equal(h.window(epoch, 15)[0].values.power, 7.4);
  h.observe(live(epoch), epoch);
  const path = plot(h, 'power', epoch).paths[0].path;
  assert.equal((path.match(/M/g) || []).length, 3);
  assert.equal(h.window(epoch, 15).at(-1).source, 'live');
});
test('newer SQL points never steal live timestamp anchors or clock anchors', () => {
  const h = createHistory(); h.observe(live(epoch - 4000), epoch - 4000);
  assert(h.importHistory(batch([row(epoch - 2000), row(epoch, '2', { break_before: false })]), epoch));
  h.observe(live(epoch - 4000, { active_power_w: 8000 }), epoch - 3000);
  assert.equal(h.window(epoch, 15)[0].values.power, 8);
  assert.equal(h.window(epoch, 15).at(-1).values.power, 7.4);
  h.observe(live(epoch - 1000), epoch - 1000);
  assert.equal(h.size, 4);
  assert.equal((plot(h, 'power', epoch).paths[0].path.match(/M/g) || []).length, 1,
    'Overlapping measured live and SQL edges prove continuity without changing live clocks');
});
test('shared SQL/live retained allocation never exceeds 1200; rollback and clear remove both', () => {
  const h = createHistory();
  for (let i = 0; i < MAX_POINTS; i++) h.observe(live(epoch - 5000 + i), epoch - 5000 + i);
  const rows = Array.from({ length: MAX_POINTS }, (_, i) => row(epoch - 2400 + i, String(i + 1), { break_before: i === 0 }));
  assert(h.importHistory(batch(rows), epoch)); assert.equal(h.size, MAX_POINTS);
  h.observe(live(epoch), epoch); assert.equal(h.size, MAX_POINTS);
  h.observe({ status: 'offline' }, epoch - 1); assert.equal(h.size, 0);
  h.importHistory(batch(rows), epoch); h.clear(); assert.equal(h.size, 0);
  assert.equal(h.importHistory(batch([...rows, row(epoch)]), epoch), false);
});
test('partial archives preserve proven edges; error rows are gaps not zeros', () => {
  const h = createHistory();
  assert(h.importHistory(batch([row(epoch - 4000), row(epoch - 2000, '2', { status: 'error', values: null }),
    row(epoch, '3', { break_before: false })], { complete: false }), epoch));
  assert.equal(h.window(epoch, 15)[1].values.power, null);
  assert(!plot(h, 'power', epoch).paths[0].path.includes('L'));
});

for (const status of ['waiting', 'read_error']) test(`browser ${status} transport gap is repaired by continuous SQL, not permanent gapFloor poisoning`, () => {
  const h = createHistory();
  h.observe(live(epoch - 10000, { active_power_w: 0 }), epoch - 10000);
  h.observe({ status }, epoch - 9000);
  h.observe(live(epoch - 6000, { active_power_w: 0 }), epoch - 6000);
  const data = batch(Array.from({ length: 6 }, (_, i) => row(epoch - 10000 + i * 2000, String(i + 1), {
    break_before: i === 0, values: { ...values, active_power_w: 0, current_limit_a: 6 }
  })), { complete: false });
  assert(h.importHistory(data, epoch));
  const p = plot(h, 'power', epoch).paths[0];
  assert.equal((p.path.match(/M/g) || []).length, 1); assert(p.path.includes('L'));
  assert.equal(p.markers.length, 1);
  assert.equal(h.window(epoch, 15).filter(p => p.source === 'live').length, 2);
});
test('a lone unproven seam does not isolate all later SQL edges', () => {
  const h = createHistory(); h.observe(live(epoch - 6000), epoch - 6000);
  assert(h.importHistory(batch([row(epoch - 4000, '1'), row(epoch - 2000, '2', { break_before: false }),
    row(epoch, '3', { break_before: false })]), epoch));
  assert.equal((plot(h, 'power', epoch).paths[0].path.match(/M/g) || []).length, 2);
});
test('explicit offline/clock/error barriers survive SQL overlap but do not poison subsequent edges', () => {
  for (const status of ['offline', 'clock_error', 'read_error', 'invalid']) {
    const h = createHistory(); h.observe(live(epoch - 8000), epoch - 8000);
    h.observe({ status, envelope: { timestamp: new Date(epoch - 7000).toISOString() } }, epoch - 7000);
    h.observe(live(epoch - 4000), epoch - 4000);
    assert(h.importHistory(batch([row(epoch - 8000, '1'), row(epoch - 6000, '2', { break_before: false }),
      row(epoch - 4000, '3', { break_before: false }), row(epoch - 2000, '4', { break_before: false }),
      row(epoch, '5', { break_before: false })]), epoch));
    const path = plot(h, 'power', epoch).paths[0].path;
    assert.equal((path.match(/M/g) || []).length, 3); assert(path.includes('L'));
  }
});
test('break_before belongs to its SQL predecessor edge, not an arbitrary merged predecessor', () => {
  const h = createHistory();
  assert(h.importHistory(batch([row(epoch - 8000, '1'), row(epoch - 4000, '2', { break_before: false }),
    row(epoch, '3', { break_before: true })]), epoch));
  h.observe(live(epoch - 6000), epoch - 6000);
  h.observe(live(epoch - 2000), epoch - 2000);
  const p = h.window(epoch, 15);
  assert.equal(p[1].breakBefore, false); assert.equal(p[2].breakBefore, false);
  assert.equal(p[3].breakBefore, true); assert.equal(p[4].breakBefore, true);
});
test('dense isolated flat samples have sparse pixel markers, never a marker pill or fabricated line', () => {
  const h = createHistory();
  assert(h.importHistory(batch(Array.from({ length: 1000 }, (_, i) => row(epoch - 1000 + i, String(i + 1), {
    values: { ...values, active_power_w: 0 }, break_before: true
  }))), epoch));
  const p = plot(h, 'power', epoch).paths[0];
  assert(!p.path.includes('L')); assert(p.markers.length <= 2);
});

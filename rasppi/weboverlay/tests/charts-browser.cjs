'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { METRICS } = require('../static/charts.js');
// Unsigned 32-bit raw-code boundary fixture: retain the original low bytes/state
// while exercising billion-scale diagnostic axis labels (not a hardware claim).
const LIVE_RAW_CODE = 0x80008100;

async function liveChartGeometry(page, width, diagnosis) {
  const figures = page.locator('#chart-grid > figure, #chart-diagnostics-grid > figure');
  assert.equal(await figures.count(), diagnosis ? 5 : 4);
  for (const figure of await figures.all()) {
    const id = await figure.getAttribute('id');
    const svg = figure.locator('svg');
    assert(await svg.isVisible(), `${width} ${id}: selected chart is visible, including open diagnostics`);
    const geometry = await svg.evaluate(element => {
      const view = element.viewBox.baseVal;
      const luminance = color => color.match(/[\d.]+/g).slice(0, 3).reduce((sum, component, i) => {
        const c = Number(component) / 255;
        return sum + [.2126, .7152, .0722][i] * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
      }, 0);
      const background = luminance(getComputedStyle(element.closest('figure')).backgroundColor);
      const contrast = color => {
        const ink = luminance(color);
        return (Math.max(ink, background) + .05) / (Math.min(ink, background) + .05);
      };
      return {
        axisContrast: contrast(getComputedStyle(element.querySelector('.chart-axis')).fill),
        view: { x: view.x, y: view.y, width: view.width, height: view.height },
        axes: element.querySelectorAll('.chart-axis').length,
        timeLabels: [...element.querySelectorAll('.chart-time')].map(t => {
          const box = t.getBoundingClientRect(); return { left: box.left, right: box.right, height: box.height };
        }),
        gridlines: element.querySelectorAll('.chart-gridline').length,
        series: [...element.querySelectorAll('path[data-series]')].map(path => ({
          id: path.dataset.series, d: path.getAttribute('d'), dash: getComputedStyle(path).strokeDasharray,
          color: getComputedStyle(path).stroke,
          contrast: contrast(getComputedStyle(path).stroke),
          legend: getComputedStyle(document.getElementById(`show-${path.dataset.series}`).closest('label')).color
        })),
        boxes: [...element.querySelectorAll('.chart-gridline, .chart-axis, .chart-line')].map(node => {
          const box = node.getBBox();
          return { label: node.getAttribute('data-series') || node.textContent || node.tagName,
            x: box.x, y: box.y, width: box.width, height: box.height };
        })
      };
    });
    assert(geometry.view.width > 0 && geometry.view.height > 0, `${width} ${id}: usable viewBox`);
    assert(geometry.axes >= 4 && geometry.gridlines >= 2, `${width} ${id}: numeric/boolean and time axes plus grid exist`);
    assert(geometry.series.length > 0, `${width} ${id}: actual data series exist`);
    assert.equal(new Set(geometry.series.map(s => s.color)).size, geometry.series.length, 'Distinct strokes per series');
    assert(geometry.axisContrast >= 4.5, `${id}: axis contrast against the rendered card`);
    assert(geometry.timeLabels.length >= (geometry.view.width >= 550 ? 5 : 2));
    geometry.timeLabels.forEach((box, i, all) => {
      assert(box.height >= 11 && (!i || box.left > all[i - 1].right),
        `${width} ${id}: rendered time labels legible and separate (viewBox ${geometry.view.width}, ${JSON.stringify(all)})`);
    });
    for (const series of geometry.series) {
      assert.equal(series.color, series.legend, `${id}/${series.id}: stroke matches selected label`);
      assert(series.contrast >= 3, `${id}/${series.id}: curve contrast against the rendered card`);
      assert(series.d && /[LH]/.test(series.d), `${width} ${id}/${series.id}: collected Live samples form a nonempty line or step`);
      if (id === 'chart-voltage') assert.equal(series.dash, 'none',
        `${width} ${series.id}: actual Live voltage path is solid (not merely the legend)`);
    }
    if (id === 'chart-voltage') assert.equal(geometry.series.length, 3, 'All three voltage phases checked');
    assert(geometry.boxes.length > geometry.series.length, `${width} ${id}: axes/grid are checked too`);
    for (const box of geometry.boxes) {
      assert(Object.values(box).filter(value => typeof value === 'number').every(Number.isFinite),
        `${width} ${id}/${box.label}: finite SVG geometry`);
      // One SVG unit tolerates glyph rounding, not an axis label outside the viewport.
      assert(box.x >= geometry.view.x - 1 && box.y >= geometry.view.y - 1
        && box.x + box.width <= geometry.view.x + geometry.view.width + 1
        && box.y + box.height <= geometry.view.y + geometry.view.height + 1,
      `${width} ${id}/${box.label}: SVG grid/axis/line bounding box stays inside viewBox: ${JSON.stringify(box)}`);
    }
  }
  if (diagnosis) {
    const flagLabels = await page.locator('#chart-flags .chart-axis').allTextContents();
    assert(flagLabels.includes('Nein') && flagLabels.includes('Ja'), 'Boolean 0/1 endpoints remain labelled');
  }
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1050 }, colorScheme: 'dark' });
  // Observe the application's already validated render event on pages without diagnosis fields.
  await page.addInitScript(() => window.addEventListener('evse:state', ({detail}) => {
    window.testView = {status: detail.status, reason: detail.reason, stamp: detail.envelope?.timestamp};
  }));
  const errors = [];
  // Independent inspection fixture: never contact the ESP32 MQTT gateway.
  await page.route('**/api/charging-mode', route => {
    assert.equal(route.request().method(), 'GET');
    return route.fulfill({ json: { schema_version: 1, status: 'disabled', csrf: null, automation_available: true, semantics: 'activation_requested' } });
  });
  await page.route('**/api/esp32-control', route => {
    assert.equal(route.request().method(), 'GET', 'No ESP32 commands in this fixture');
    return route.fulfill({ json: { status: 'unavailable', csrf: null, inspection: null,
      command: null, command_sent: false } });
  });
  page.on('pageerror', e => errors.push(String(e)));
  let sequence = 0, offline = false;
  await page.clock.install();
  // Keep elapsed test time explicit. Full-page captures / responsive viewport
  // work must not advance a one-minute history window behind our assertions.
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000));
  const paint = () => page.clock.runFor(32);
  async function resize(width, height) {
    // Native resize delivery is independent of the paused animation clock.
    // Let the chart listener queue its frame before advancing that clock,
    // otherwise a desktop viewBox can still be scaled into a 320px page.
    await page.evaluate(({ width, height }) => {
      window.testResized = false;
      window.addEventListener('resize', function resized() {
        if (innerWidth !== width || innerHeight !== height) return;
        window.removeEventListener('resize', resized);
        window.testResized = true;
      });
    }, { width, height });
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => window.testResized, null, { timeout: 5000 });
    await paint();
  }
  const visit = async route => {
    await page.locator(`nav a[href="${route}"]`).click();
    await page.waitForURL(`**${route}`);
    await page.waitForFunction(() => window.testView?.status === 'live');
    await paint();
  };
  const collect = async count => {
    for (let i = 0; i < count; i++) {
      const previous = await page.evaluate(() => window.testView.stamp);
      await page.clock.runFor(1100);
      await page.waitForFunction(before => window.testView?.status === 'live'
        && window.testView.stamp !== before, previous);
      await paint();
    }
  };
  const owners = () => page.locator('ul.chart-options').evaluateAll(lists => Object.fromEntries(lists.map(list =>
    [list.closest('figure').id, [...list.querySelectorAll('input')].map(input => input.id).sort()])));
  async function allOff(count) {
    const figures = page.locator('figure:has(ul.chart-options)');
    for (const checkbox of await page.locator('ul.chart-options input').all()) await checkbox.uncheck();
    await paint();
    if (new URL(page.url()).pathname === '/diagnose') assert(await page.locator('#status').isVisible());
    assert(await page.locator('#wallbox-warning').isVisible());
    assert.equal(await figures.count(), count);
    for (const figure of await figures.all()) {
      assert(await figure.isVisible(), 'All-off figure remains visible');
      assert(!await figure.locator('svg').isVisible(), 'Only SVG is hidden');
      const controls = figure.locator('ul.chart-options input');
      assert(await controls.first().isVisible(), 'Own controls remain available');
      await controls.first().check();
      await paint();
      assert(await figure.locator('svg').isVisible(), 'Each figure can recover without global reset');
    }
  }
  await page.route('**/api/state', async route => {
    const now = await page.evaluate(() => Date.now());
    const timestamp = new Date(now).toISOString();
    sequence++;
    await route.fulfill({ json: {
      schema_version: 1, read_only: true, status: offline ? 'offline' : 'live', reason: offline ? 'Reader offline' : 'Aktuelle Messwerte',
      broker_connected: true, availability: offline ? 'offline' : 'online', timestamp, last_success_at: timestamp,
      age_seconds: 0, fresh_for_seconds: offline ? 0 : 8, error: null,
      values: offline ? null : { error_code: 7, socket_lock_state: 273, charging_state_raw: LIVE_RAW_CODE, charging_state: 1,
        below_commanded_current: true, plugged_in: true, charging: false, current_limit_a: 6,
        current_a: [2 + Math.sin(sequence / 3), 1 + Math.cos(sequence / 4), 0],
        voltage_v: [235.7 + Math.sin(sequence / 5), 233.4, 235.3],
        active_power_w: 1500 + Math.sin(sequence / 5) * 250, session_energy_wh: sequence * 2 }
    } });
  });
  try {
    await page.goto(process.env.WEB_TEST_URL || 'http://127.0.0.1:8080');
    await page.waitForFunction(() => window.testView?.status === 'live');
    assert.equal(await page.locator('.chart-card, #chart-range').count(), 0, 'Dashboard has no charts');
    assert.equal(await page.locator('.display-options, #metric-options, #reset-display').count(), 0);
    // Seed diagram-only preferences before navigation. Overview must ignore them.
    await page.evaluate(ids => localStorage.setItem('evse-display-v1', JSON.stringify({ minutes: 1,
      selected: Object.fromEntries(ids.map(id => [id, false])) })), METRICS.map(m => m.id));
    await page.reload();
    await page.waitForFunction(() => window.testView?.status === 'live');
    for (const id of ['power', 'current-0', 'current-1', 'current-2', 'voltage-1']) assert(await page.locator(`#${id}`).isVisible(), id);
    assert(await page.locator('thead .phase-current').isVisible());
    assert.equal(await page.locator('.summary-card:visible').count(), 4);
    for (const metric of await page.locator('[data-metric]').all()) assert(await metric.isVisible(), 'Overview ignores all-off diagram preferences');
    assert(await page.locator('#wallbox-warning').isVisible());
    assert.equal(await page.locator('#timestamp').count(), 0);
    await visit('/diagnose');
    assert(await page.locator('#timestamp').isVisible());
    assert.equal(await page.locator('#chart-grid, #chart-house, #wallbox-control').count(), 0);
    assert.equal(await page.locator('#chart-diagnostics-grid > figure > ul.chart-options').count(), 5);
    assert.equal(await page.locator('ul.chart-options input').count(), 7);
    assert.equal(await page.locator('#chart-diagnostics-grid svg:visible').count(), 0);
    assert.equal(await page.locator('#below').innerText(), 'Ja', 'All-off preferences never hide the live reading');
    assert.deepEqual(await owners(), {
      'chart-flags': ['show-below', 'show-charging', 'show-plugged'], 'chart-error': ['show-wallbox-error'],
      'chart-state': ['show-charging-state'], 'chart-raw': ['show-charging-raw'], 'chart-lock': ['show-lock']
    });
    await page.locator('#reset-display').click();
    await collect(3);
    for (const width of [1920, 2560, 320]) {
      await resize(width, width === 320 ? 844 : 1050);
      await liveChartGeometry(page, width, true);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}: diagnoses fit viewport`);
      if (width !== 2560) {
        fs.mkdirSync('/artifacts', { recursive: true });
        await page.screenshot({ path: `/artifacts/live-diagnostics-${width}.png`, fullPage: true });
        await page.locator('#chart-raw').screenshot({ path: `/artifacts/live-raw-code-${width}.png` });
      }
    }
    await allOff(5);
    await page.locator('#reset-display').click();
    await resize(1440, 1050);
    await visit('/diagramme');
    assert.deepEqual(errors, [], 'Initial calendar publication must not access uninitialized renderer state');
    await page.waitForFunction(() => window.testView?.status === 'live');
    await paint();
    assert(new URL(page.url()).pathname === '/diagramme');
    assert.equal(await page.locator('#chart-grid > figure').count(), 4);
    assert.equal(await page.locator('#chart-diagnostics-grid').count(), 0);
    assert.equal(await page.locator('.display-options, #metric-options, .history-note').count(), 0);
    assert.equal(await page.locator('#chart-grid > figure > ul.chart-options').count(), 4);
    assert.equal(await page.locator('ul.chart-options input[type="checkbox"]').count(), 9);
    assert.deepEqual(await owners(), {
      'chart-power': ['show-power'], 'chart-current': ['show-current-0', 'show-current-1', 'show-current-2', 'show-limit'],
      'chart-voltage': ['show-voltage-0', 'show-voltage-1', 'show-voltage-2'], 'chart-energy': ['show-energy']
    }, 'Each metric belongs to its own figure, exactly once');
    assert(await page.locator('#chart-power').isVisible(), 'Figure and controls remain reachable');
    assert(!await page.locator('#chart-power svg').isVisible(), 'Diagram preference hides only SVG');
    assert.equal(await page.locator('#smartmeter #chart-house').count(), 1);
    assert.equal(await page.locator('#chart-grid #chart-house, ul.chart-options #show-house-power').count(), 0);
    assert(await page.locator('#show-house-power').isVisible());
    assert.equal(await page.locator('[data-series="current-1"], [data-legend="current-1"]').count(), 0);
    assert(await page.locator('#wallbox-warning').isVisible());
    await page.locator('#chart-range').selectOption('1');
    await page.reload();
    await page.waitForFunction(() => window.testView?.status === 'live');
    await paint();
    assert(!await page.locator('#chart-power svg').isVisible(), 'Selection must survive reload');
    assert.equal(await page.locator('#chart-range').inputValue(), '1');
    assert(!await page.locator('#show-current-1').isChecked());
    await page.locator('#reset-display').click();
    await paint();
    assert(await page.locator('#chart-energy svg').isVisible());
    assert(await page.locator('#chart-power').isVisible());
    const initialColor = await page.locator('[data-series="current-1"]').getAttribute('class');
    await page.locator('#show-current-1').uncheck();
    await paint();
    assert.equal(await page.locator('[data-series="current-1"], [data-legend="current-1"]').count(), 0);
    await page.locator('#show-current-1').check();
    await paint();
    assert.equal(await page.locator('[data-series="current-1"]').getAttribute('class'), initialColor);
    const energyAxes = (await page.locator('#chart-energy .chart-axis').allTextContents()).slice(0, 2);
    assert.notEqual(energyAxes[0], energyAxes[1], 'Small kWh ranges must not round both axes to zero');
    for (const minutes of [15, 5, 1]) {
      await page.locator('#chart-range').selectOption(String(minutes)); await paint();
      for (const id of ['chart-house', 'chart-power']) {
        const times = await page.locator(`#${id} .chart-time`).allTextContents();
        const seconds = value => value.split(':').reduce((n, part) => 60 * n + Number(part), 0);
        assert.equal((86400 + seconds(times.at(-1)) - seconds(times[0])) % 86400, minutes * 60,
          `${id}: rendered live bounds follow ${minutes} min`);
      }
    }

    // Fast-forward browser timers, not host time: collect multiple real HTTP
    // responses through the chart integration without a long wall-clock test.
    await collect(25);
    const line = await page.locator('[data-series="power"]').getAttribute('d');
    assert(line.includes('L'), 'Distinct sample timestamps should form a line');
    // Reuse the collected HTTP samples; resizing must not need fabricated chart
    // points or longer polling deadlines.
    for (const width of [1920, 2560, 320]) {
      await resize(width, width === 320 ? 844 : 1050);
      await liveChartGeometry(page, width, false);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${width}: diagrams do not overflow the browser`);
    }
    await resize(1440, 1050);
    fs.mkdirSync('/artifacts', { recursive: true });
    await page.screenshot({ path: '/artifacts/weboverlay-charts-desktop.png', fullPage: true });
    await resize(390, 844);
    await page.emulateMedia({ colorScheme: 'light' });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Charts overflow mobile width');
    await page.screenshot({ path: '/artifacts/weboverlay-charts-mobile.png', fullPage: true });
    await liveChartGeometry(page, 390, false);
    const power = page.locator('#chart-power svg');
    await power.press('End');
    const last = await page.locator('#chart-power-inspection').innerText();
    assert.match(last, /Wirkleistung: .* kW/);
    await power.press('ArrowLeft');
    assert.notEqual(await page.locator('#chart-power-inspection').innerText(), last);
    await page.locator('#chart-power').screenshot({ path: '/artifacts/live-inspection-mobile.png' });
    await power.press('Escape');
    assert.equal(await power.locator('.plot-cursor').getAttribute('visibility'), 'hidden');
    offline = true;
    await page.clock.runFor(1100);
    await page.waitForFunction(() => window.testView?.status === 'offline');
    assert.equal(await page.locator('#wallbox-warning').isVisible(), false, 'No stale warning is presented as current');
    assert((await page.locator('[data-series="power"]').getAttribute('d')).includes('L'), 'Past history should remain, labelled historical');
    offline = false;
    await page.clock.runFor(1100);
    // Live can precede the next distinct plottable timestamp (history correctly
    // ignores duplicate/out-of-order measurements). Wait for the same SVG
    // evidence asserted below, not merely the transport/status label.
    await page.waitForFunction(() => window.testView?.status === 'live'
      && ((document.querySelector('[data-series="power"]').getAttribute('d') || '').match(/M/g) || []).length >= 2);
    assert(((await page.locator('[data-series="power"]').getAttribute('d')).match(/M/g) || []).length >= 2,
      'Recovery must start a disconnected segment');
    await allOff(4);
    await page.locator('#reset-display').click();
    await paint();
    const prefs = await page.evaluate(() => JSON.parse(localStorage.getItem('evse-display-v1')));
    assert.deepEqual(Object.keys(prefs).sort(), ['minutes', 'selected']);
    assert.equal(Object.keys(prefs.selected).length, 16);
    assert(!Object.hasOwn(prefs.selected, 'house-power'), 'House selection is not a wallbox preference');
    assert(Object.values(prefs.selected).every(v => typeof v === 'boolean'));
    await page.evaluate(() => localStorage.setItem('evse-display-v1', '{broken'));
    await page.reload();
    await page.waitForFunction(() => window.testView?.status === 'live');
    await paint();
    assert(await page.locator('#chart-power').isVisible(), 'Corrupt storage should fall back to defaults');
    assert(!(await page.locator('[data-series="power"]').getAttribute('d')).includes('L'), 'Reload discards history');
    await page.evaluate(() => {
      const prefs = JSON.parse(localStorage.getItem('evse-display-v1'));
      prefs.minutes = 15; prefs.selected.power = false; prefs.selected['current-1'] = false;
      localStorage.setItem('evse-display-v1', JSON.stringify(prefs));
      const event = new Event('pageshow');
      Object.defineProperty(event, 'persisted', { value: true });
      window.dispatchEvent(event);
    });
    await page.waitForFunction(() => window.testView?.status === 'live');
    await paint();
    assert(!(await page.locator('[data-series="energy"]').getAttribute('d')).includes('L'), 'Cached page restoration starts fresh history');
    assert(!await page.locator('#chart-power svg').isVisible(), 'Cached page reloads diagram preferences');
    assert.equal(await page.locator('#chart-range').inputValue(), '15');
    assert(!await page.locator('#show-current-1').isChecked());
    assert.equal(await page.locator('[data-series="current-1"], [data-legend="current-1"]').count(), 0);
    assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem('evse-display-v1')))).minutes, 15);
    assert.deepEqual(errors, []);
    console.log('Charts browser: solid Live voltage, 1920/2560/320px SVG bounds including billion-scale raw codes and boolean diagnostics, mobile, selection, persistence, reset, warnings and outage gaps passed');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

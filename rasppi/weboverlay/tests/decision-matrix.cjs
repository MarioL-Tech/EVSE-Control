'use strict';
// Dockerfile.browser, --network none. stdin: wallbox/tests/preview_vectors.cpp.
// Each page samples one point, not a 2 s replay via the lease-issuing inspect.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { chromium } = require('playwright');
const origin = 'http://127.0.0.1:8080';
const vectors = new Map();
for (const line of readFileSync(0, 'utf8').trim().split('\n')) {
  const fields = line.trim().split(/\s+/);
  assert.equal(fields.length, 16, line);
  const [name, type, phases, included, allowance, tick, grid, actual, houseGap, boxGap,
    target, current, op, remaining, state] = fields.map((v, i) => [0, 12, 14].includes(i) ? v : Number(v));
  const key = [name, type, phases, included, allowance, tick].join(':');
  assert(!vectors.has(key), key);
  vectors.set(key, { type, phases, included, allowance, grid, actual, houseGap, boxGap,
    target, current, op, remaining, state, reason: fields[15] });
}

// Independent checkpoints: 3 x 240 W/A; the 16.5 A installation cap rounds down.
// Measured draw refers to the previous tick, current to the simulated action AFTER it.
const cases = [];
function sample(key, state, budget, amps, seconds, measured, op = '-', gap = '') {
  const v = vectors.get(key);
  assert(v, key);
  assert.deepEqual([v.state, v.target, v.remaining, v.actual, v.op, v.houseGap, v.boxGap],
    [state, amps === null ? -1 : amps * 1000, seconds, measured * 720, op,
      Number(gap === 'house'), Number(gap === 'box')], key);
  assert.equal(v.current, (op === 'stop' ? 0 : op === '-' ? measured : amps) * 1000, key);
  cases.push({ key, v, state, budget, amps, seconds, measured, gap });
}
sample('load:0:3:1:0:12', 'pausing', 4319, 0, 0, 0);
sample('load:0:3:1:0:24', 'resuming', 4320, 6, 6, 0);
sample('load:0:3:1:0:26', 'resuming', 4320, 6, 2, 0);
sample('load:0:3:1:0:27', 'resuming', 4320, 6, 0, 0, 'start');
sample('load:0:3:1:0:28', 'charging', 4320, 6, 0, 6);
sample('load:0:3:1:0:36', 'adjusting', 6480, 9, 4, 6);
sample('load:0:3:1:0:38', 'adjusting', 6480, 9, 0, 6, 'set_current');
sample('load:0:3:1:0:48', 'adjusting', 5040, 7, 4, 9);
sample('load:0:3:1:0:60', 'adjusting', 20000, 16, 4, 7);
sample('load:0:3:1:0:72', 'pausing', 720, 0, 8, 16);
sample('load:0:3:1:0:75', 'pausing', 720, 0, 2, 16);
sample('load:0:3:1:0:76', 'pausing', 720, 0, 0, 16, 'stop');
sample('load:0:3:1:0:77', 'pausing', 720, 0, 0, 0);
sample('load:0:3:0:500:12', 'resuming', 4819, 6, 6, 0);
sample('load:1:3:0:500:36', 'adjusting', 6980, 9, 4, 6);
sample('night:1:3:1:0:3', 'source_unavailable', null, null, 0, 0, '-', 'house');
sample('night:1:3:1:0:4', 'resuming', 6480, 9, 6, 0);
sample('night:1:3:1:0:12', 'source_unavailable', null, null, 0, 9, 'stop', 'house');
sample('night:1:3:1:0:13', 'resuming', 6480, 9, 6, 0);
sample('night:1:3:1:0:21', 'source_unavailable', null, null, 0, 9, 'stop', 'box');
sample('night:2:3:1:0:12', 'charging', null, 16, 0, 16, '-', 'house');
sample('night:1:3:1:0:61', 'pausing', 6480, 0, 8, 9);
sample('manual:1:3:1:0:61', 'manual_handling', null, null, 0, 9);
for (const name of ['spring', 'summer-fold', 'winter-fold'])
  sample(name + ':2:3:1:0:31', 'pausing', null, 0, 8, 16);

const id = 'd'.repeat(32), guard = 'a'.repeat(32), revision = 'c'.repeat(64);
function fixtures(v, now) {
  const mode = v.type ? 'custom' : 'pv', pv = v.type !== 2;
  // Engine::complete clears decision. Never transform an action (especially a
  // protective stop) into an inspect target, an ACK message or a measurement.
  const decision = v.target < 0 || v.op !== '-' ? null : {
    budget_w: pv ? v.allowance - v.grid + v.included * v.actual : null,
    max_import_w: pv ? v.allowance : null, target_ma: v.target, reason: v.reason,
    remaining_ms: v.remaining ? 1000 * v.remaining : null, valid_for_ms: 2000
  };
  const automation = { schema_version: 1, guard, requested_mode: mode, activation_id: id,
    config_revision: revision, state: v.state, plan: 'ok', house: v.houseGap ? 'invalid_response' : 'ok', decision };
  const reading = gap => ({ schema_version: 1, read_only: true, status: gap ? 'stale' : 'live',
    reason: gap ? 'Messung veraltet' : 'Messung', age_seconds: gap ? 60 : 0, fresh_for_seconds: gap ? 0 : 6 });
  const time = gap => new Date(now - (gap ? 60000 : 0)).toISOString();
  const charging = v.actual > 0, observed = v.actual / (240 * v.phases);
  return {
    '/api/state': { ...reading(v.boxGap), broker_connected: true, availability: 'online',
      timestamp: time(v.boxGap), last_success_at: time(v.boxGap), error: null,
      values: v.boxGap ? null : { charging, plugged_in: true, below_commanded_current: false,
        error_code: 0, socket_lock_state: 273, charging_state_raw: charging ? 1024 : 256,
        charging_state: charging ? 4 : 1, current_limit_a: observed, current_a: Array(3).fill(observed),
        voltage_v: [230, 235, 240], active_power_w: v.actual, session_energy_wh: 12400 } },
    '/api/smartmeter': { ...reading(v.houseGap), fetched_at: time(v.houseGap), power_w: v.houseGap ? null : v.grid },
    '/api/charging-settings': { schema_version: 1, status: 'ok', config: { manual: { current_ma: 10000 } } },
    '/api/charging-mode': { schema_version: 1, status: 'ok', csrf: revision, mode_revision: null,
      config_revision: revision, activation: { id, guard, mode }, required: [], automation_available: true,
      semantics: 'activation_requested' },
    '/api/wallbox-control': { status: 'ok', csrf: revision, command_sent: false, command: null,
      inspection: { schema_version: 1, id: '6576736564656331' + '1'.repeat(16), status: 'ok', operation: 'inspect',
        reason: 'read_only_inspection', session: 'e'.repeat(32), lease: 'f'.repeat(32), fresh_for_seconds: 8,
        read_only: true, minimum_ma: 6000, software_max_ma: 32000, hardware_max_ma: 22000,
        installation_max_ma: 16500, effective_max_ma: 16500, firmware_raw: 0x01021300,
        write: null, preparation: null, automation } }
  };
}

const reasons = { pausing: 'Ladepause', resuming: 'Wiederaufnahme', adjusting: 'passt Strom an',
  charging: 'Ladebetrieb', manual_handling: 'Manueller Eingriff erforderlich', source_unavailable: 'Messquelle nicht verfügbar' };
const delays = { pausing: 'Pause', adjusting: 'Stromanpassung', resuming: 'Wiederaufnahme' };
const watts = n => n === null ? 'Ohne PV-Grenze' : n.toLocaleString('de-DE') + ' W';
async function check(browser, width, { key, v, state, budget, amps, seconds, measured, gap }) {
  const page = await browser.newPage({ viewport: { width, height: 980 }, serviceWorkers: 'block',
    colorScheme: width === 390 ? 'light' : 'dark', reducedMotion: 'reduce' });
  page.setDefaultTimeout(6000);
  const errors = [];
  let inspects = 0;
  page.on('pageerror', error => errors.push(error.message));
  const now = Date.parse('2026-10-25T01:10:00Z');
  // Loopback-only Chromium; the intercepted LAN endpoints are reachable.
  await page.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => true }));
  await page.clock.install({ time: new Date(now - 60000) });
  await page.clock.pauseAt(new Date(now));
  const api = fixtures(v, now);
  const latePanel = key === 'load:0:3:1:0:36';
  let releasePanel, espReads = 0;
  const panelGate = new Promise(resolve => { releasePanel = resolve; });
  await page.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url()), path = url.pathname;
    if (url.origin !== origin || request.method() !== 'GET') {
      errors.push(request.method() + ' ' + path);
      return route.abort();
    }
    if (path === '/') return route.fulfill({ path: '/static/index.html', contentType: 'text/html' });
    if (latePanel && path === '/static/esp32.js') await panelGate;
    if (path === '/api/esp32-control') espReads++;
    if (/^\/static\/[\w.-]+\.(js|css|svg|png)$/.test(path)) return route.fulfill({ path });
    if (path === '/api/wallbox-control') inspects++;
    return route.fulfill({ json: api[path] ?? { status: 'unavailable', csrf: null, command: null,
      inspection: null, command_sent: false } });
  });
  await page.goto(origin, { waitUntil: 'commit' });
  if (latePanel) {
    try { await page.locator('#automation-status').filter({ hasText: reasons[state] }).waitFor(); }
    finally { releasePanel(); }
  }
  await page.waitForLoadState('load');
  assert(await page.evaluate(() => {
    const scripts = [...document.scripts].filter(s => s.defer).map(s => new URL(s.src).pathname);
    const listener = scripts.indexOf('/static/charging-mode.js');
    return listener >= 0 && listener < scripts.indexOf('/static/wallbox-control.js');
  }), 'Mode listener installed before first Inspect, even with a slow mode script');
  const el = selector => page.locator(selector);
  const text = async (selector, expected) => {
    await el(selector).filter({ hasText: expected }).waitFor();
    assert.equal(await el(selector).innerText(), expected, selector);
  };
  await el('#automation-status').filter({ hasText: reasons[state] }).waitFor();
  await text('#control-draft', '10 A');
  // pageshow may cancel the initial HOUSE request. Keep the clock paused
  // for the original countdown assertion, then allow its regular 1 s poll.
  const live = amps !== null && v.op === '-';
  const why = amps !== 0 ? '' : key.startsWith('load:') ? 'Budget reicht nicht für 6 A. ' : 'Außerhalb des Zeitfensters. ';
  const delay = s => why + delays[state] + ' in ca. ' + s + ' s bei unveränderten Bedingungen.';
  if (seconds) await text('#reg-delay', delay(seconds));
  await page.clock.runFor(1000);
  await text('#status', gap === 'box' ? 'Daten veraltet' : 'Live');
  await text('#grid-status', gap === 'house' ? 'Veraltet' : 'Live');
  await text('#grid-direction', gap === 'house' ? 'Unbekannt' :
    v.grid > 0 ? 'Netzbezug' : v.grid < 0 ? 'Einspeisung' : 'Ausgeglichen');
  assert.match(await el('.connections').innerText(), /PV-Erzeugung nicht gemessen/);
  assert(await el('#control-mode-' + (v.type ? 'custom' : 'pv')).isChecked());
  assert(await el('#esp32-control').isHidden());
  if (latePanel) assert.equal(espReads, 0, 'No manual panel poll after automatic mode was already observed');
  assert(await el('#control-stop').isEnabled());
  assert(await el('#control-start').isDisabled());
  assert(await el('#control-result').isHidden());
  await text('#charging', gap === 'box' ? 'Unbekannt' : measured ? 'Ja' : 'Nein');
  for (const selector of ['#limit', '#current-0', '#current-1', '#current-2'])
    await text(selector, gap === 'box' ? '—' : measured + ',0 A');
  assert(await el('#reg-history').isHidden());
  assert.equal(await el('#regulation').isVisible(), live);
  const brief = el('#reg-brief');
  assert.equal(await brief.isVisible(), width === 390 && live);
  if (!live) assert.equal(await brief.textContent(), '');
  if (live) {
    if (width === 390) {
      await text('#reg-brief', ('Reglerziel: ' + (amps ? amps + ' A' : 'Pause') + '. ' + why +
        (seconds ? 'Noch ca. ' + (seconds - 1) + ' s bei gleichem Ziel.' : '')).trim());
      assert(await brief.evaluate(el => el.getBoundingClientRect().bottom <
        document.querySelector('.sidebar nav').getBoundingClientRect().top));
    }
    await text('#reg-budget', watts(budget));
    await text('#reg-import', watts(budget === null ? null : v.allowance));
    await text('#reg-target', amps ? amps + ' A' : 'Pause');
    await text('#reg-delay', seconds ? delay(seconds - 1) : why + 'Berechnung, keine Ladebestätigung.');
  }
  assert.equal(await el('.brand-logo').getAttribute('src'), '/static/icon.svg');
  assert(await el('.brand-logo').evaluate(img => img.naturalWidth > 0));
  assert.deepEqual(await el('nav .nav-link').allTextContents(), ['Übersicht', 'Diagramme', 'Diagnose', 'Settings']);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const path = '/artifacts/decision-' + width + '-' + key.replaceAll(':', '-') + '.png';
  await page.screenshot({ path, fullPage: true, animations: 'disabled' });
  if (seconds) {
    await page.clock.runFor(1000);
    assert(await el('#regulation').isHidden());
    const history = el('#reg-history');
    assert(await history.isVisible());
    assert.match(await history.innerText(), /Nicht mehr aktuell · Abfrage \d\d:\d\d:\d\d/);
    assert.doesNotMatch(await history.innerText(), /in ca\.|\d+ s\b/);
    assert.match(await brief.textContent(), /^Nicht mehr aktuell · \d\d:\d\d:\d\d · Ziel:/);
    assert.doesNotMatch(await brief.textContent(), /Noch ca\.|\d+ s\b/);
    // No earlier inspection even when the candidate deadline has passed.
    await page.clock.fastForward(12999);
  }
  assert.equal(inspects, 1);
  if (key === 'load:0:3:1:0:36') {
    // The vectors cover manual_handling outside a window, not a local override.
    // Simulate the latter separately on the already scheduled 15 s GET. No
    // radio click, synthetic observation event, extra request or POST.
    const next = fixtures(v, now + 15000);
    const inspect = next['/api/wallbox-control'].inspection;
    inspect.id = '6576736564656331' + '2'.repeat(16);
    inspect.lease = '2'.repeat(32);
    inspect.automation.state = 'manual_override';
    inspect.automation.decision = null;
    Object.assign(api, next);
    await page.clock.runFor(1);
    await el('#automation-status').filter({ hasText: 'Automatik durch manuellen Eingriff gesperrt' }).waitFor();
    assert.equal(inspects, 2);
    assert(await el('#control-mode-manual').isChecked());
    assert.equal(await brief.textContent(), '');
    await el('#esp32-control').waitFor();
    assert(await el('#regulation').isHidden());
    assert(await el('#reg-history').isHidden());
    assert(await el('#control-stop').isEnabled());
  }
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 1440]) for (const c of cases) {
      try { await check(browser, width, c); }
      catch (error) { throw new Error(width + ' px: ' + c.key, { cause: error }); }
    }
    console.log('Reader decision matrix:', cases.length, 'checkpoints at 390 and 1440 px');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

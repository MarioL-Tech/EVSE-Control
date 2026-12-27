'use strict';
// Standalone mode contracts plus an isolated real dashboard with mocked API reads.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../static/charging-mode.js'), 'utf8');
const H = (n, c = 'a') => c.repeat(n);
const origin = 'http://charging-mode.test';
const auto = overrides => ({ schema_version: 1, guard: H(32), requested_mode: 'manual', activation_id: H(32, '0'),
  config_revision: H(64), state: 'manual', plan: 'ok', house: 'ok', ...overrides });
const draft = overrides => ({ schema_version: 1, status: 'ok', csrf: H(64), mode_revision: null, config_revision: H(64),
  activation: { mode: 'manual', id: H(32, '0'), guard: H(32, '0') }, automation_available: true,
  semantics: 'activation_requested', required: [], ...overrides });
const control = automation => ({ status: 'ok', csrf: H(64), command_sent: false, command: null, inspection: {
  schema_version: 1, id: H(32), operation: 'inspect', status: 'ok', reason: 'read_only_inspection',
  session: H(32), lease: H(32), fresh_for_seconds: 8, read_only: true, minimum_ma: 6000, software_max_ma: 32000,
  hardware_max_ma: 32000, installation_max_ma: 16000, effective_max_ma: 16000, firmware_raw: null,
  write: null, preparation: null, ...(automation ? { automation } : {}) } });
function measurement(path, now, gap = false) {
  const common = { schema_version: 1, read_only: true, reason: '', status: gap ? 'stale' : 'live',
    fresh_for_seconds: gap ? 0 : 10, age_seconds: gap ? 60 : 0 };
  const time = new Date(now - common.age_seconds * 1000).toISOString();
  if (path === '/api/smartmeter') return { ...common, fetched_at: time, power_w: gap ? null : -6000 };
  return { ...common, timestamp: time, last_success_at: time, broker_connected: true, availability: 'online',
    values: gap ? null : { error_code: 0, socket_lock_state: 273, charging_state_raw: 256, charging_state: 1,
      current_limit_a: 6, active_power_w: 0, session_energy_wh: 0, current_a: [0, 0, 0], voltage_v: [230, 230, 230],
      plugged_in: true, charging: false, below_commanded_current: false } };
}
async function dashboardReaderFeedback(browser) {
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  const base = process.env.WEB_TEST_URL || 'http://127.0.0.1:8080';
  let reader = auto({ requested_mode: 'pv', state: 'adjusting', decision: {
    budget_w: 6300, max_import_w: 300, target_ma: 9000, remaining_ms: 9000, valid_for_ms: 2000
  } }), choose = false, failDraft = false, profileStatus, release;
  const gate = new Promise(resolve => { release = resolve; });
  const writes = [];
  try {
    await ctx.route('**/api/**', async route => {
      const req = route.request(), path = new URL(req.url()).pathname;
      if (req.method() !== 'GET') { writes.push(path); return route.abort(); }
      if (path === '/api/state' || path === '/api/smartmeter') return route.fulfill({ json: measurement(path, Date.now()) });
      if (path === '/api/wallbox-control') {
        if (failDraft) await gate;
        return route.fulfill({ json: control(reader) });
      }
      if (path === '/api/charging-mode') {
        if (profileStatus) return route.fulfill({ json: draft({ status: profileStatus, csrf: null }) });
        if (failDraft) return route.abort();
        // The existing post-selection control refresh now sees a new house/read
        // state, but the same guard, activation and plan as the preflight read.
        if (choose) reader = { ...reader, state: 'source_unavailable', house: 'transport_unavailable' };
        return route.fulfill({ json: draft({ missing_by_mode: { pv: [], custom: ['custom.windows'] } }) });
      }
      return route.fulfill({ status: 503, json: {} });
    });
    const page = await ctx.newPage();
    await page.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => true }));
    const region = (id, text) => page.locator(`#${id}[role="status"]`).filter({ hasText: text }).waitFor();
    await page.goto(base);
    await region('automation-status', /letzter Stand.*passt Strom an/);
    await page.locator('#regulation').waitFor();
    assert.equal(await page.locator('#reg-budget').innerText(), '6.300 W');
    assert.equal(await page.locator('#reg-import').innerText(), '300 W');
    assert.equal(await page.locator('#reg-target').innerText(), '9 A');
    const first = await page.locator('#reg-delay').innerText();
    assert.match(first, /Stromanpassung in ca\./);
    await page.waitForFunction(t => document.querySelector('#reg-delay').textContent !== t, first);
    await page.locator('#regulation').waitFor({ state: 'hidden' });
    assert.match(await page.locator('#reg-history').innerText(), /Nicht mehr aktuell.*9 A.*6.300 W.*300 W/);
    assert.doesNotMatch(await page.locator('#reg-history').innerText(), /in ca\./);
    reader = { ...reader, decision: null };
    choose = true; await page.locator('#control-mode-custom').click();
    await region('automation-feedback', /Benutzerdefiniert.*Zeitfenster/);
    await region('automation-status', /Kein frischer Hauswert für PV/);
    assert(await page.locator('#reg-history').isHidden());
    assert(await page.locator('#control-mode-pv').isChecked());
    for (const [id, fragment] of [['automation-setup-link', 'env-heading'], ['automation-profile-link', 'charging-heading']]) {
      const link = page.locator(`#${id}`); assert(await link.isVisible());
      assert.equal(await link.getAttribute('href'), `/einstellungen#${fragment}`);
    }
    // Fail the passive draft GET before the delayed existing control GET returns.
    failDraft = true; reader = { ...reader, state: 'frozen', plan: 'clock_error' };
    await page.reload({ waitUntil: 'domcontentloaded' });
    await region('automation-feedback', /Regelprofile nicht abrufbar/); release();
    await region('automation-status', /Automatik gesperrt/);
    await region('automation-feedback', /Regelprofile nicht abrufbar/);
    for (const [status, message] of [['disabled', 'Regelprofile deaktiviert.'], ['unavailable', 'Derzeit nicht verfügbar.']]) {
      profileStatus = status;
      await page.reload();
      await page.waitForFunction(text => document.querySelector('#automation-feedback').textContent === text, 'Moduswahl: ' + message);
      const link = page.locator('#automation-profile-link');
      assert(await link.isVisible());
      assert.equal(await link.getAttribute('href'), '/einstellungen#charging-heading');
    }
    assert.deepEqual(writes, [], 'Neither a rejected choice nor passive observation sends any POST');
  } finally { release(); await ctx.close(); }
}
async function dashboardMeasurementLoss(browser) {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  await page.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => true }));
  page.setDefaultTimeout(6000);
  const now = Date.parse('2026-10-25T01:10:00Z');
  await page.clock.install({ time: new Date(now - 60000) });
  await page.clock.pauseAt(new Date(now));
  let gap, release, first = true, inspects = 0;
  const gate = new Promise(resolve => { release = resolve; });
  const writes = [];
  const reader = auto({ requested_mode: 'custom', state: 'resuming', decision: {
    budget_w: 6300, max_import_w: 300, target_ma: 9000, remaining_ms: 9000, valid_for_ms: 6000
  } });
  await page.route('**/api/**', async route => {
    const req = route.request(), path = new URL(req.url()).pathname;
    if (req.method() !== 'GET') { writes.push(path); return route.abort(); }
    if (path === '/api/wallbox-control') { inspects++; return route.fulfill({ json: control(reader) }); }
    if (path === '/api/charging-mode') return route.fulfill({ json: draft() });
    if (path === '/api/state' || path === '/api/smartmeter') {
      if (first) await gate;
      if (path === '/api/state' && gap === path) return route.fulfill({ status: 503, json: {} });
      return route.fulfill({ json: measurement(path, now, path === gap) });
    }
    return route.fulfill({ status: 503, json: {} });
  });
  const panel = page.locator('#regulation'), delay = page.locator('#reg-delay');
  const inspect = () => page.evaluate(() => new Promise(resolve => {
    addEventListener('evse:automation-observation', () => resolve(), { once: true });
    dispatchEvent(new Event('evse:refresh-control'));
  }));
  const cleared = async () => {
    assert(await panel.isHidden());
    assert.deepEqual(await panel.locator('dd').allTextContents(), ['—', '—', '—']);
    assert.equal(await delay.textContent(), '');
    assert.equal(await page.locator('#reg-brief').textContent(), '');
    assert(await page.locator('#reg-history').isHidden());
    assert(await page.locator('#control-stop').isEnabled());
    assert(await page.locator('#control-start').isDisabled());
    assert(await page.locator('#control-mode-custom').isChecked());
  };
  try {
    await page.goto(process.env.WEB_TEST_URL || 'http://127.0.0.1:8080');
    await panel.waitFor(); // Neither measurement has answered yet.
    assert.match(await delay.innerText(), /Wiederaufnahme in ca. 9 s/);
    first = false; release();
    await page.locator('#status').filter({ hasText: 'Live' }).waitFor();
    await page.clock.runFor(1000); // pageshow may have cancelled the first HOUSE request
    await page.locator('#grid-status').filter({ hasText: 'Live' }).waitFor();
    assert.match(await delay.innerText(), /in ca. 8 s/);
    gap = '/api/smartmeter';
    await page.clock.runFor(1000);
    await page.locator('#grid-status').filter({ hasText: 'Veraltet' }).waitFor();
    await cleared();
    assert.equal(inspects, 1);
    await inspect(); await cleared(); // Still unavailable even with a new Reader sample.
    gap = null;
    await page.clock.runFor(1000);
    await page.locator('#grid-status').filter({ hasText: 'Live' }).waitFor();
    await cleared(); // Recovery alone cannot revive the old countdown.
    await inspect(); await panel.waitFor();
    reader.decision.budget_w = reader.decision.max_import_w = null;
    await inspect();
    gap = '/api/smartmeter';
    await page.clock.runFor(1000);
    await page.locator('#grid-status').filter({ hasText: 'Veraltet' }).waitFor();
    assert.match(await delay.innerText(), /in ca. 8 s/); // No PV limit: HOUSE is irrelevant.
    assert(await panel.isVisible());
    gap = '/api/state';
    await page.clock.runFor(1000);
    await page.locator('#status').filter({ hasText: 'Lesefehler' }).waitFor();
    await cleared();
    gap = null;
    await page.clock.runFor(1000);
    await page.locator('#status').filter({ hasText: 'Live' }).waitFor();
    await cleared(); await inspect(); await panel.waitFor();
    await page.evaluate(() => dispatchEvent(new Event('offline')));
    await cleared(); await inspect(); await cleared();
    await page.evaluate(() => dispatchEvent(new Event('online')));
    await cleared(); await inspect(); await panel.waitFor();
    assert.equal(inspects, 7);
    assert.deepEqual(writes, []);
  } finally { release(); await page.close(); }
}
(async () => {
  const browser = await chromium.launch({ headless: true });
  const errors = [];
  try {
    const context = await browser.newContext({ serviceWorkers: 'block' });
    let current = draft(), reader = auto(), failure = null, held = null, controlCount = 0, getCount = 0;
    const posts = [], calls = [];
    await context.route(`${origin}/fixture`, route => route.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="de"><meta charset="utf-8">
      <a id="mode-shortcut" href="#wallbox-control"></a>
      <div id="wallbox-control"><label><input type="radio" id="control-mode-pv" name="charging-mode">PV-Regelung</label>
      <label><input type="radio" id="control-mode-manual" name="charging-mode">Manuell</label>
      <label><input type="radio" id="control-mode-custom" name="charging-mode">Benutzerdefiniert</label>
      <p id="automation-status" role="status"></p><div id="automation-feedback" role="status"></div><button id="control-stop">Stop</button></div>
      <script>window.modeEvents=[];window.refreshes=0;addEventListener('evse:automation-mode',e=>modeEvents.push(e.detail));
      addEventListener('evse:refresh-control',()=>refreshes++);</script><script src="/charging-mode.js"></script></html>` }));
    await context.route(`${origin}/charging-mode.js`, route => route.fulfill({ contentType: 'application/javascript', body: source }));
    await context.route(`${origin}/api/wallbox-control`, route => {
      assert.equal(route.request().method(), 'GET'); controlCount++; calls.push('control');
      return route.fulfill({ json: control(reader) });
    });
    await context.route(`${origin}/api/charging-mode`, async route => {
      if (route.request().method() === 'GET') { getCount++; calls.push('mode'); return route.fulfill({ json: current }); }
      calls.push('post');
      const body = route.request().postDataJSON(); posts.push(body);
      assert.deepEqual(Object.keys(body).sort(), ['config_revision', 'guard', 'mode', 'revision']);
      assert.equal(route.request().headers()['x-csrf-token'], H(64));
      const response = draft({ mode_revision: H(64, 'b'), activation: { mode: body.mode, id: posts.length.toString(16).padStart(32, '0'), guard: body.guard } });
      if (held) { const wait = held; held = null; wait.enter(); await wait.promise; }
      if (failure === 'abort') return route.abort().catch(() => {});
      if (failure === 'oversize') return route.fulfill({ contentType: 'application/json', body: ' '.repeat(16385) }).catch(() => {});
      if (failure === 'duplicate') return route.fulfill({ contentType: 'application/json', body: '{"schema_version":1,"schema_version":1}' }).catch(() => {});
      if (failure) return route.fulfill({ status: failure, json: draft({ status: failure === 409 ? 'conflict' : failure === 403 ? 'forbidden' : 'invalid',
        ...(failure === 400 ? { reason: 'missing_configuration', required: ['installation.phases', 'pv.max_import_w'] } : {}) }) }).catch(() => {});
      current = response;
      return route.fulfill({ json: response }).catch(() => {});
    });
    const page = await context.newPage(); page.setDefaultTimeout(12000);
    page.on('pageerror', error => errors.push(String(error)));
    const settle = () => page.waitForFunction(() => window.modeEvents.length && !window.modeEvents.at(-1).pending);
    const observe = value => page.evaluate(automation => dispatchEvent(new CustomEvent('evse:automation-observation', { detail: { automation } })), value);
    const actual = () => page.locator('#automation-status').textContent();
    const shortcut = () => page.locator('#mode-shortcut').textContent();
    const feedback = () => page.locator('#automation-feedback').textContent();
    const checked = async mode => { assert.equal(await page.locator('input:checked').count(), 1); assert.equal(await page.locator(`#control-mode-${mode}`).isChecked(), true); };
    const select = async mode => { await page.locator(`#control-mode-${mode}`).click(); await settle(); };
    await page.goto(`${origin}/fixture`); await settle();
    assert.equal(posts.length, 0); assert.equal(controlCount, 0); await checked('manual');
    assert.equal(await page.locator('#control-mode-pv').isDisabled(), true);
    await page.reload(); await settle();
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))); await settle();
    assert.equal(posts.length, 0); assert.equal(controlCount, 0);
    // Backend support is insufficient; legacy reader remains manual.
    await observe(null); await checked('manual'); assert.equal(await page.locator('#control-mode-custom').isDisabled(), true);
    assert.match(await shortcut(), /Status unbekannt/);
    await observe(reader); calls.length = 0;
    await select('pv');
    assert.deepEqual(calls, ['control', 'mode', 'post']);
    assert.match(await feedback(), /angefordert/); assert.doesNotMatch(await feedback(), /aktiviert/);
    assert.match(await actual(), /Reader: Manuell/);
    assert.match(await shortcut(), /PV-Regelung · Bestätigung offen/);
    await checked('pv');
    reader = auto({ requested_mode: 'pv', activation_id: current.activation.id, state: 'adjusting' });
    await observe(reader); assert.match(await actual(), /passt Strom an/); assert.equal(await feedback(), '');
    assert.equal(await shortcut(), 'Moduswahl: PV-Regelung ↓');
    const beforeForeign = posts.length;
    reader = auto({ requested_mode: 'custom', activation_id: H(32, '9'), state: 'resuming' });
    await observe(reader); await checked('custom');
    assert.equal(posts.length, beforeForeign, 'Another operator activation is observed, never overwritten or replayed');
    reader = auto({ guard: H(32, 'e'), state: 'manual_override', requested_mode: 'pv' });
    await observe(reader); await checked('manual'); assert.match(await actual(), /manuellen Eingriff/);
    await select('pv'); await checked('pv');
    assert.match(await feedback(), /angefordert/, 'New matching-guard intent is pending, not the old manual override');
    reader = auto({ guard: H(32, 'd'), state: 'manual_override', requested_mode: 'pv' });
    await observe(reader); await checked('manual');
    // Reader restart requires deliberate reselection, no automatic replay.
    reader = auto({ guard: H(32, 'f'), requested_mode: 'pv', state: 'awaiting_activation' });
    const beforeRestart = posts.length; await observe(reader); await checked('pv');
    assert.match(await shortcut(), /PV-Regelung · neu wählen/);
    assert.match(await actual(), /erneut wählen/); assert.equal(posts.length, beforeRestart);
    await select('pv'); assert.equal(posts.at(-1).guard, H(32, 'f')); assert.equal(posts.length, beforeRestart + 1);
    // Frozen state remains visible and can only be retried by an explicit click.
    reader = auto({ guard: H(32, 'f'), requested_mode: 'pv', state: 'frozen' }); await observe(reader);
    assert.match(await actual(), /gesperrt/); await select('pv');
    // Every native arrow action produces exactly one request, still exclusive.
    reader = auto(); await observe(reader); await select('manual');
    const beforeKeys = posts.length;
    await page.locator('#control-mode-manual').focus(); await page.keyboard.press('ArrowRight'); await settle(); await checked('custom');
    await page.keyboard.press('ArrowRight'); await settle(); await checked('pv');
    await page.keyboard.press('ArrowRight'); await settle(); await checked('manual');
    assert.equal(posts.length, beforeKeys + 3);
    for (const code of [400, 403, 409]) {
      failure = code; const before = posts.length; await select('pv'); assert.equal(posts.length, before + 1);
      assert.match(await feedback(), code === 400 ? /Settings ergänzen: Phasenanzahl, Netzbezugsgrenze/ : code === 403 ? /nicht erlaubt/ : /Konflikt/);
      assert.doesNotMatch(await feedback(), /installation\.phases/);
      await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow'))); await settle(); assert.equal(posts.length, before + 1);
    }
    for (const kind of ['abort', 'oversize', 'duplicate']) {
      failure = kind; const before = posts.length; await select('pv');
      assert.match(await feedback(), /Ausgang unbekannt|Aktivierungsausgang unbekannt/);
      await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow'))); await settle();
      await observe(reader); assert.match(await feedback(), /unbekannt/); assert.equal(posts.length, before + 1);
    }
    failure = null;
    // Support cached from an earlier observation cannot replace the fresh inspection.
    reader = null; const beforeLegacy = posts.length; await select('pv');
    assert.equal(posts.length, beforeLegacy); await checked('manual');
    assert.equal(await page.locator('#control-mode-pv').isDisabled(), true);
    reader = auto(); await observe(reader);
    // A wall-clock jump between user action and read completion cannot POST.
    const beforeClock = posts.length;
    await page.evaluate(() => { window.realNow = Date.now; Date.now = () => realNow() - 60000; });
    await select('pv'); assert.equal(posts.length, beforeClock);
    await page.evaluate(() => { Date.now = window.realNow; });
    await select('pv'); assert.equal(posts.length, beforeClock, 'Restoring the clock also invalidates that old request epoch');
    // A timed-out POST is ambiguous and never queued/retried in the background.
    let timeoutRelease, timeoutEnter;
    const timeoutEntered = new Promise(resolve => { timeoutEnter = resolve; });
    held = { promise: new Promise(resolve => { timeoutRelease = resolve; }), enter: timeoutEnter };
    await page.locator('#control-mode-pv').click(); await timeoutEntered; await settle();
    const afterTimeout = posts.length; assert.match(await feedback(), /unbekannt/);
    timeoutRelease();
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow'))); await settle();
    assert.equal(posts.length, afterTimeout); assert.match(await feedback(), /unbekannt/);
    // A later manual Stop is independent, cancels our local flow and changes guard.
    let release, enter;
    const entered = new Promise(resolve => { enter = resolve; });
    held = { promise: new Promise(resolve => { release = resolve; }), enter };
    const beforePending = posts.length; await page.locator('#control-mode-pv').click();
    await entered;
    assert.equal(await page.locator('#control-stop').isEnabled(), true);
    await page.evaluate(() => dispatchEvent(new CustomEvent('evse:wallbox-busy', { detail: { busy: true } })));
    reader = auto({ guard: H(32, 'e'), state: 'manual_override' }); await observe(reader);
    release(); await settle(); await checked('manual');
    assert.match(await feedback(), /unbekannt|keine Aktivierung gesendet/);
    await page.evaluate(() => dispatchEvent(new CustomEvent('evse:wallbox-busy', { detail: { busy: false } })));
    await settle(); assert.ok(posts.length <= beforePending + 1);
    // Foreground refresh is readonly, no control polling or queued activation.
    const beforeForeground = posts.length, beforeControl = controlCount, beforeGet = getCount;
    await page.evaluate(() => { dispatchEvent(new Event('pagehide')); dispatchEvent(new PageTransitionEvent('pageshow')); });
    await settle(); assert.equal(posts.length, beforeForeground); assert.equal(controlCount, beforeControl); assert.ok(getCount > beforeGet);
    // Clock correction cancels the current flow, but a later explicit fresh
    // selection must work without reviving/retrying the cancelled request.
    const beforeRecoveryClock = posts.length;
    await page.evaluate(() => { window.realModeNow = Date.now; Date.now = () => window.realModeNow() + 10000; });
    await select('pv'); assert.equal(posts.length, beforeRecoveryClock); assert.match(await feedback(), /Zeitfehler/);
    await select('pv'); assert.equal(posts.length, beforeRecoveryClock + 1);
    await page.evaluate(() => { Date.now = window.realModeNow; delete window.realModeNow; });
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    assert.deepEqual(errors, []);
    await context.close();
    if (!process.argv.includes('--standalone-only')) {
      await dashboardReaderFeedback(browser);
      await dashboardMeasurementLoss(browser);
      console.log('Integrated reader/draft feedback passed');
    }
    console.log('Standalone charging mode browser contracts passed');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

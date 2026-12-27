'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.TEST_URL || process.env.WEB_TEST_URL || 'http://127.0.0.1:8080';
const artifacts = process.env.ARTIFACT_DIR || '/artifacts';
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const inspection = (extra = {}) => ({ schema_version: 1, status: 'ok', minimum_ma: 6000, software_max_ma: 32000,
  id: 'a'.repeat(32), operation: 'inspect', reason: 'read_only_inspection', session: 'b'.repeat(32),
  lease: 'c'.repeat(32), fresh_for_seconds: 8, read_only: true,
  hardware_max_ma: 22000, installation_max_ma: 13700, effective_max_ma: 13700, firmware_raw: 123,
  write: null, preparation: null, ...extra });
const ack = { status: 'acknowledged', attempted: true, acknowledged: true };
(async () => {
  fs.mkdirSync(artifacts, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ serviceWorkers: 'block' });
    // Independent inspection fixture: never contact the ESP32 MQTT gateway.
    await context.route('**/api/esp32-control', route => {
      assert.equal(route.request().method(), 'GET', 'No ESP32 commands in this fixture');
      return route.fulfill({ json: { status: 'unavailable', csrf: null, inspection: null,
        command: null, command_sent: false } });
    });
    let configMissing = false, hardwareUnknown = false, onlySix = false, getFailure = false, outcomeUnknown = false, partial = false, live = true;
    let postCount = 0, getCount = 0;
    let settingsGetCount = 0, settingsConfig = { manual: { current_ma: 8650 } }, holdSettingsGet = false, releaseSettingsGet = null;
    let modePosts = 0;
    let automatic = { schema_version: 1, guard: 'd'.repeat(32), requested_mode: 'manual', activation_id: '0'.repeat(32),
      config_revision: 'e'.repeat(64), state: 'manual', plan: 'ok', house: 'ok' };
    const modeEnvelope = () => ({ schema_version: 1, status: 'ok', csrf: 'f'.repeat(64),
      automation_available: true, semantics: 'activation_requested', required: [],
      mode_revision: modePosts ? modePosts.toString(16).padStart(64, '0') : null, config_revision: automatic.config_revision,
      activation: { mode: automatic.requested_mode, id: automatic.activation_id, guard: automatic.guard } });
    await context.route('**/api/charging-mode', route => {
      if (route.request().method() === 'POST') {
        const body = route.request().postDataJSON();
        assert.equal(body.guard, automatic.guard);
        assert.equal(route.request().headers()['x-csrf-token'], 'f'.repeat(64));
        assert.deepEqual(Object.keys(body).sort(), ['config_revision', 'guard', 'mode', 'revision']);
        modePosts++;
        automatic = { ...automatic, requested_mode: body.mode, activation_id: modePosts.toString(16).padStart(32, '0'),
          state: body.mode === 'manual' ? 'manual' : 'resuming' };
      }
      return route.fulfill({ json: modeEnvelope() });
    });
    let postMode = null, hangState = false, stateCharging = null, invalidCurrent = null, freshSeconds = 10;
    let stateResponses = 0, onStateHang = null;
    const payloads = [], errors = [];
    await context.route('**/api/charging-settings', async route => {
      assert.equal(route.request().method(), 'GET', 'Control draft inspection never writes charging settings');
      settingsGetCount++;
      if (holdSettingsGet) await new Promise(resolve => { releaseSettingsGet = resolve; });
      return route.fulfill({ json: { schema_version: 1, status: 'ok', csrf: null,
        config: settingsConfig, automation_available: false } });
    });
    const envelope = () => ({ status: 'ok', csrf: 'fixture-csrf', inspection: inspection({
      automation: automatic,
      installation_max_ma: configMissing ? null : onlySix ? 6000 : 13700, hardware_max_ma: hardwareUnknown ? null : 22000,
      effective_max_ma: configMissing || hardwareUnknown ? null : onlySix ? 6000 : 13700 }), command: null, command_sent: false });
    await context.route('**/api/wallbox-control', async route => {
      if (route.request().method() === 'GET') {
        getCount++;
        if (getFailure === 403 || getFailure === 503) return route.fulfill({ status: getFailure, json: {
          status: getFailure === 403 ? 'forbidden' : 'unavailable',
          csrf: null, inspection: null, command: null, command_sent: false } });
        if (getFailure === 'session') return route.fulfill({ json: { ...envelope(), csrf: null } });
        if (typeof getFailure === 'string') return route.fulfill({ json: {
          ...envelope(), inspection: inspection({ status: getFailure === 'busy' ? 'busy' : 'unavailable',
            reason: getFailure, lease: null, fresh_for_seconds: 0,
            hardware_max_ma: null, effective_max_ma: null, firmware_raw: null })
        } });
        if (getFailure) return route.abort();
        return route.fulfill({ json: envelope() });
      }
      assert.equal(route.request().method(), 'POST');
      assert.equal(route.request().headers()['x-csrf-token'], 'fixture-csrf');
      const body = route.request().postDataJSON();
      assert.deepEqual(Object.keys(body).sort(), ['current_ma', 'operation']);
      payloads.push(body); postCount++;
      const mode = postMode || { responseCode: outcomeUnknown ? 504 : 200,
        status: outcomeUnknown ? 'outcome_unknown' : 'ok', commandSent: true };
      await pause(250); // Exposes duplicate-click races while a response is pending.
      return route.fulfill({ status: mode.responseCode, json: { ...envelope(),
        ...(mode.commandSent ? {} : { csrf: null, inspection: null }), status: mode.status,
        command_sent: mode.commandSent,
        command: !mode.commandSent || mode.status === 'outcome_unknown' ? null : inspection({ operation: body.operation, write: partial ? null : ack,
          preparation: body.operation === 'start' ? { ...ack, effective_current_ma: partial ? 12000 : body.current_ma } : null }) } });
    });
    await context.route('**/api/state', async route => {
      if (hangState) {
        if (onStateHang) { onStateHang(); onStateHang = null; }
        // No API response reaches the page. Bound fixture cleanup even if the
        // application never aborts the request itself.
        await pause(5500);
        await route.abort().catch(() => {});
        return;
      }
      stateResponses++;
      return route.fulfill({ json: {
      schema_version: 1, read_only: true, status: live ? 'live' : 'offline', reason: 'Simulierte Messwerte',
      broker_connected: live, availability: live ? 'online' : 'offline', timestamp: new Date().toISOString(),
      last_success_at: new Date().toISOString(), age_seconds: 0, fresh_for_seconds: live ? freshSeconds : 0, error: null,
      values: live ? { active_power_w: 0, session_energy_wh: 0, current_limit_a: 6,
        current_a: invalidCurrent === 'array' ? null : invalidCurrent === 'member' ? [0, null, 0] : [0, 0, 0],
        voltage_v: [230, 231, 232], error_code: 0, socket_lock_state: 257, charging_state_raw: 34048,
        charging_state: 5, plugged_in: true, charging: stateCharging, below_commanded_current: false } : null
    } });
    });
    await context.route('**/api/smartmeter', route => route.fulfill({ json: { schema_version: 1, read_only: true,
      status: 'disabled', reason: 'Test deaktiviert', power_w: null, fetched_at: null, age_seconds: null, fresh_for_seconds: 0 } }));
    // No archive/database or hardware is exercised by these fixtures.
    await context.route('**/api/history?**', route => route.fulfill({ json: { schema_version: 1, read_only: true,
      status: 'disabled', samples: [], complete: false, minutes: 15, generated_at: new Date().toISOString(),
      range: { from: new Date(Date.now() - 900000).toISOString(), to: new Date().toISOString() } } }));
    await context.route('**/api/house-history?**', route => route.fulfill({ json: { schema_version: 1, read_only: true,
      status: 'disabled', samples: [], complete: false, minutes: 15, generated_at: new Date().toISOString(),
      range: { from: new Date(Date.now() - 900000).toISOString(), to: new Date().toISOString() } } }));
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', error => errors.push(error.stack || String(error)));
    const untilText = (id, pattern, timeout = 10000) => page.waitForFunction(({ id, source }) => new RegExp(source).test(document.getElementById(id)?.textContent || ''), { id, source: pattern.source }, { timeout });
    const ready = () => page.waitForFunction(() => !document.getElementById('control-stop').disabled);
    const refresh = async () => {
      const previous = getCount;
      await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
      await page.waitForFunction(() => document.getElementById('control-status')?.textContent.includes('geprüft'));
      assert(getCount > previous);
    };
    holdSettingsGet = true;
    await page.goto(base); await ready();
    const range = page.locator('#control-current');
    await range.evaluate(el => { el.value = '9'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.waitForFunction(() => document.getElementById('control-draft')?.textContent.includes('9 A'));
    assert(releaseSettingsGet, 'Charging-settings GET is held until after the user edits');
    holdSettingsGet = false; releaseSettingsGet(); releaseSettingsGet = null;
    await page.waitForFunction(() => document.getElementById('control-status')?.textContent.includes('geprüft'));
    assert.equal(await range.inputValue(), '9', 'User draft wins over delayed settings response');
    assert.equal(postCount, 0, 'Initial settings GET and local input never POST');
    await range.focus(); await page.keyboard.press('Home');
    assert.equal(await range.inputValue(), '6');
    assert.equal(await page.locator('.dashboard .summary-card').count(), 4);
    assert(await page.locator('.overview').evaluate(el => el.nextElementSibling.id === 'wallbox-control'));
    assert.equal(await page.locator('.page-header .readonly').count(), 0);
    assert.equal(await page.locator('main > section.current-data').count(), 0);
    assert(await page.locator('#control-result').isHidden(), 'No empty no-command explanation before an action');
    assert.equal(await page.locator('summary').filter({ hasText: 'Auftragsdetails und Grenzen' }).count(), 0);
    assert.equal(await page.locator('details.technical-details').count(), 0);
    assert.equal(await page.locator('#wallbox-control details.control-details').count(), 0,
      'Removed action-details group remains absent');
    assert.equal(await page.locator('#control-actual, #control-requested').count(), 0);
    assert.equal(await page.locator('#charging').count(), 1);
    assert.equal(await page.locator('.diagnostic-card').count(), 0, 'Removed diagnostic card remains absent');
    assert.equal(await page.locator('#control-result').isHidden(), true);
    assert.equal(await page.locator('#control-hint').textContent(), '6–13 A');
    assert.deepEqual(await page.locator('.control-mode-options label').allTextContents(), ['PV-Regelung', 'Manuell', 'Benutzerdefiniert']);
    assert.equal(await page.locator('input[name="charging-mode"]:checked').count(), 1);
    for (const mode of ['pv', 'custom']) {
      await page.locator(`#control-mode-${mode}`).click();
      await page.waitForFunction(id => document.getElementById(id).checked && !document.getElementById(id).disabled, `control-mode-${mode}`);
      assert.equal(await page.locator('input[name="charging-mode"]:checked').count(), 1);
      await untilText('control-hint', /^Nur im Modus Manuell\.$/);
      assert(await page.locator('#control-start').isDisabled());
      assert(await page.locator('#control-apply').isDisabled());
      assert(!await page.locator('#control-stop').isDisabled());
      await page.locator('#control-apply').evaluate(el => el.click());
      assert.equal(postCount, 0, 'Mode activation never sends a manual Wallbox POST');
    }
    await page.locator('#control-mode-manual').click();
    await page.waitForFunction(() => !document.getElementById('control-apply').disabled);
    assert(!await page.locator('#control-apply').isDisabled());
    await page.locator('#control-mode-manual').focus(); await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => document.getElementById('control-mode-custom').checked && !document.getElementById('control-mode-custom').disabled);
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(() => document.getElementById('control-mode-manual').checked && !document.getElementById('control-apply').disabled);
    assert.equal(postCount, 0, 'Keyboard activation never sends a manual Wallbox command');
    assert.equal(modePosts, 5, 'Every explicit mouse/keyboard choice posts one guarded mode intent');
    await untilText('charging', /Unbekannt/);
    assert(settingsGetCount > 0, 'Control retrieves charging-settings draft');
    assert.equal(await range.inputValue(), '6', 'Deliberate keyboard edit remains in place');
    assert.equal(postCount, 0, 'Initial settings GET does not POST a command');
    await page.evaluate(() => {
      window.controlMutations = 0;
      new MutationObserver(records => { window.controlMutations += records.length; })
        .observe(document.getElementById('charging'), { subtree: true, childList: true, characterData: true });
    });
    await pause(350); assert.equal(await page.evaluate(() => window.controlMutations), 0, 'Unchanged 100ms view ticks do not mutate control text');
    assert.equal(await page.locator('#limit').textContent(), '6,0 A');
    for (const [width, colorScheme] of [[1440, 'dark'], [390, 'light']]) {
      await page.setViewportSize({ width, height: 1000 }); await page.emulateMedia({ colorScheme });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.body.scrollWidth <= innerWidth));
      await page.screenshot({ path: path.join(artifacts, `wallbox-overview-${width}-${colorScheme}.png`), fullPage: true, animations: 'disabled' });
    }
    assert.equal(postCount, 0, 'Overview screenshot/layout changes never send commands');
    assert.equal(await range.getAttribute('max'), '13');
    await range.focus(); await page.keyboard.press('ArrowRight');
    assert.equal(await range.inputValue(), '7');
    assert.equal(await page.locator('#control-draft').textContent(), '7 A');
    await range.evaluate(el => { el.value = '10'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await pause(150); assert.equal(postCount, 0, 'Keyboard and slider change only draft');
    await page.locator('#control-apply').evaluate(el => { el.click(); el.click(); });
    await untilText('control-result', /Protokoll-ACK/); await ready();
    assert(await page.locator('#control-result').isVisible(), 'Actual command outcome stays visible outside details');
    assert.equal(await page.locator('summary').filter({ hasText: 'Auftragsdetails und Grenzen' }).count(), 0);
    assert.equal(postCount, 1); assert.deepEqual(payloads[0], { operation: 'set_current', current_ma: 10000 });
    assert.equal(await page.locator('#limit').textContent(), '6,0 A', 'ACK never overwrites actual telemetry');
    partial = true;
    await page.locator('#control-start').click(); await untilText('control-result', /Start: Nicht gesendet/); await ready();
    assert.equal(postCount, 2); assert.deepEqual(payloads[1], { operation: 'start', current_ma: 10000 });
    await untilText('control-result', /Stromvorbereitung: Protokoll-ACK/);
    await untilText('control-result', /Angefordert: 10 A.*Limit zurückgelesen: 12 A.*Achtung: Limit über Vorgabe!/);
    for (const [width, colorScheme] of [[1440, 'dark'], [390, 'light']]) {
      await page.setViewportSize({ width, height: 1000 }); await page.emulateMedia({ colorScheme });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.locator('#wallbox-control').screenshot({ path: path.join(artifacts, `phase1-limit-${width}.png`), animations: 'disabled' });
    }
    partial = false;
    assert(await page.locator('#control-stop').evaluate(header => {
      const inline = document.getElementById('control-stop-inline');
      header.click();
      inline.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      return header.disabled && inline.disabled;
    }), 'Both Stop buttons lock synchronously, including against a second synthetic click');
    await untilText('control-result', /^Stop:/); await untilText('control-result', /Protokoll-ACK/); await ready();
    assert.equal(postCount, 3); assert.deepEqual(payloads[2], { operation: 'stop', current_ma: 0 });
    assert.equal(await page.evaluate(() => Object.keys(localStorage).some(key => /wallbox|command|control-request/.test(key))), false);
    await page.goto(new URL('/wallbox', base).href); await ready();
    await untilText('control-draft', /^8 A$/); // 8650 mA -> 8 A, no POST on load.
    assert.equal(postCount, 3, 'Navigation never replays');
    assert.equal(new URL(page.url()).pathname, '/', 'Old Wallbox URL redirects to the only overview');
    assert.equal(await page.locator('h1').textContent(), 'Übersicht');
    assert.equal(await page.locator('a[href="/wallbox"]').count(), 0, 'No duplicate navigation or details link');
    for (const [width, colorScheme] of [[1440, 'dark'], [390, 'light'], [320, 'light'], [320, 'dark']]) {
      await page.setViewportSize({ width, height: 1000 }); await page.emulateMedia({ colorScheme });
      assert.equal(await page.locator('.brand img').count(), 1);
      assert.equal(await page.locator('nav .nav-link[aria-current="page"]').count(), 1);
      assert.deepEqual(await page.locator('nav .nav-link').allTextContents(), ['Übersicht', 'Diagramme', 'Diagnose', 'Settings']);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.body.scrollWidth <= innerWidth));
      assert(await page.locator('.control-mode-options label').evaluateAll(cards => cards.every(card => card.getBoundingClientRect().height >= 80)), 'Large selectable mode cards');
      assert(await page.locator('.control-actions button').evaluateAll(buttons => buttons.every(button => button.getBoundingClientRect().height >= 58)), 'Larger manual actions');
      assert(await page.locator('#control-current').evaluate(input => input.getBoundingClientRect().height >= 56), 'Touch-sized thicker slider');
      await page.screenshot({ path: path.join(artifacts, `overview-control-${width}-${colorScheme}.png`), fullPage: true, animations: 'disabled' });
    }
    configMissing = true; await refresh(); await ready();
    assert(await page.locator('#control-start').isDisabled()); assert(await page.locator('#control-apply').isDisabled());
    assert(!await range.isDisabled(), 'Missing cap must not disable local editing');
    await untilText('control-hint', /^Installationsmaximum fehlt\.$/);
    assert.equal(await page.locator('#control-apply').getAttribute('title'), 'Installationsmaximum fehlt.');
    assert.equal(await page.locator('#control-start').getAttribute('title'), 'Installationsmaximum fehlt.');
    for (const id of ['apply', 'start']) assert.equal(await page.locator(`#control-${id}`).getAttribute('aria-describedby'), 'control-hint');
    await range.focus(); await page.keyboard.press('Home'); await page.keyboard.press('ArrowRight');
    assert.equal(await range.inputValue(), '7');
    await untilText('control-draft', /^7 A$/);
    assert.match(await page.locator('label[for="control-current"]').innerText(), /Entwurf/);
    // A real pointer gesture, not just a synthetic input event, must move it.
    await range.evaluate(el => el.scrollIntoView({ block: 'center' }));
    const slider = await range.boundingBox();
    await page.mouse.move(slider.x + 5, slider.y + slider.height / 2);
    await page.mouse.down();
    await page.mouse.move(slider.x + slider.width * .5, slider.y + slider.height / 2, { steps: 8 });
    await page.mouse.up();
    assert(Number(await range.inputValue()) > 7, 'Pointer gesture edits an unapproved local draft');
    const localDraft = await range.inputValue();
    await refresh(); await ready();
    assert.equal(await range.inputValue(), localDraft, 'Metadata refresh preserves valid local draft');
    await page.locator('#control-apply').evaluate(el => el.click());
    await page.locator('#control-start').evaluate(el => el.click());
    await pause(150); assert.equal(postCount, 3, 'Local draft and disabled actions cannot dispatch');
    await page.screenshot({ path: path.join(artifacts, 'overview-control-missing-cap-320.png'), fullPage: true, animations: 'disabled' });
    await page.locator('#control-stop-inline').click(); await untilText('control-result', /Protokoll-ACK/); await ready();
    assert.equal(postCount, 4, 'Stop needs no installation maximum');
    configMissing = false; onlySix = true; await refresh(); await ready();
    assert.equal(await range.getAttribute('max'), '6');
    assert.equal(await range.inputValue(), '6');
    await untilText('control-hint', /Nur 6 A zulässig/);
    assert(await range.isDisabled(), 'A single permitted value is not an adjustable slider');
    assert.match(await page.locator('#control-hint').innerText(), /nicht verstellbar/);
    assert(!await page.locator('#control-apply').isDisabled(), 'Verified 6 A is valid, just not an adjustable range');
    assert.equal(postCount, 4, 'Tighter verified limit only changes draft');
    onlySix = false; hardwareUnknown = true; await refresh();
    assert(await page.locator('#control-start').isDisabled()); assert(!await page.locator('#control-stop').isDisabled());
    await untilText('control-hint', /^Wallboxmaximum unbekannt\.$/);
    assert(!await range.isDisabled()); assert.equal(await range.getAttribute('max'), '32');
    await range.focus(); await page.keyboard.press('Home'); await page.keyboard.press('ArrowRight');
    await untilText('control-draft', /^7 A$/);
    await pause(100); assert.equal(postCount, 4, 'Unknown hardware draft never dispatches');
    hardwareUnknown = false; live = false; await refresh(); await untilText('charging', /^Unbekannt$/);
    assert.equal(await page.locator('#current-0').textContent(), '—');
    outcomeUnknown = true;
    await page.locator('#control-start').click(); await untilText('control-result', /Ausgang unbekannt.*nicht automatisch wiederholt/); await ready();
    assert.equal(postCount, 5);
    getFailure = true;
    const retained = await page.locator('#control-result').textContent();
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await untilText('control-status', /fehlgeschlagen/);
    assert(await page.locator('#control-hint').isHidden());
    assert(await page.locator('#control-result').isVisible(), 'Inspection failure never hides prior uncertain outcome');
    assert.equal(await page.locator('#control-result').textContent(), retained, 'GET failure retains last command outcome');
    assert(await page.locator('#control-stop').isDisabled());
    assert(!await range.isDisabled(), 'Failed inspection still allows local draft, never a write');
    for (const [code, reason] of [
      [403, /Zugriff gesperrt.*403.*Webadresse/], [503, /nicht verfügbar.*503/],
      ['busy', /^Reader ausgelastet\.$/],
      ['session', /^Bediensitzung fehlt\.$/],
      ['modbus_unavailable', /^Keine Verbindung zur Wallbox\.$/],
      ['inspection_read_failed', /^Wallbox konnte nicht ausgelesen werden\.$/],
      ['unknown_fixture', /^Bedienverbindung nicht verfügbar\.$/]
    ]) {
      getFailure = code;
      await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
      await untilText('control-status', reason);
      assert(await page.locator('#control-hint').isHidden());
      assert.equal(await range.getAttribute('aria-describedby'), 'control-status');
      for (const action of ['apply', 'start', 'stop-inline', 'stop']) {
        const button = page.locator('#control-' + action);
        assert(await button.isDisabled());
        await button.dispatchEvent('click');
      }
      assert.equal(await page.locator('#control-result').textContent(), retained);
      assert.equal(postCount, 5);
    }
    await range.focus(); await page.keyboard.press('ArrowRight');
    assert.equal(postCount, 5);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const before = getCount; await pause(100); assert.equal(getCount, before);
    getFailure = false;
    await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
    await ready(); assert.equal(postCount, 5, 'Visibility/pageshow never repeat a command');
    await page.reload(); await ready(); assert.equal(postCount, 5, 'Reload never replays');
    await page.locator('#control-start').click();
    await page.waitForFunction(() => document.getElementById('control-start').disabled);
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
    await untilText('control-result', /Ausgang unbekannt.*nicht automatisch wiederholt/);
    await pause(350);
    const afterAbort = postCount;
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await ready(); assert.equal(postCount, afterAbort, 'Aborted POST is never replayed');
    // Non-2xx HTTP responses carry meaningful command_sent evidence. These
    // are UI fixtures, not coverage of the real PHP/MQTT/serial transport.
    for (const mode of [
      { responseCode: 403, status: 'forbidden', commandSent: false },
      { responseCode: 400, status: 'invalid', commandSent: false },
      { responseCode: 503, status: 'unavailable', commandSent: false },
      { responseCode: 504, status: 'outcome_unknown', commandSent: true }
    ]) {
      postMode = mode;
      const beforePost = postCount;
      await page.locator('#control-stop').click();
      await untilText('control-result', mode.commandSent ? /Ausgang unbekannt.*nicht automatisch wiederholt/ : /Kein Schreibauftrag versendet/);
      await ready();
      const result = await page.locator('#control-result').textContent();
      if (mode.commandSent) {
        assert.doesNotMatch(result, /Kein Schreibauftrag versendet/, `HTTP ${mode.responseCode}`);
        await untilText('control-result', /Ausgang unbekannt/);
      } else {
        assert.doesNotMatch(result, /Ausgang unbekannt/, `HTTP ${mode.responseCode}`);
        await untilText('control-result', /Kein Schreibauftrag versendet/);
        if (mode.responseCode === 403) assert.match(result, /403.*Webadresse und Sitzung/);
        if (mode.responseCode === 503) assert.match(result, /Bedienverbindung nicht verfügbar.*503/);
      }
      await pause(350);
      assert.equal(postCount, beforePost + 1, `HTTP ${mode.responseCode}: no automatic POST retry`);
      await refresh(); await ready();
      assert.equal(postCount, beforePost + 1, `HTTP ${mode.responseCode}: pageshow only refreshes GET`);
      assert.equal(await page.locator('#control-result').textContent(), result, 'Inspection preserves command evidence');
    }
    postMode = null; outcomeUnknown = false;
    const beforeFreshness = postCount;
    live = true; stateCharging = true; freshSeconds = 2;
    await page.reload(); await ready();
    await untilText('charging', /^Ja$/);
    const hung = new Promise(resolve => { onStateHang = resolve; });
    hangState = true;
    await Promise.race([hung, pause(2500).then(() => { throw new Error('State poll did not enter bounded hanging fixture'); })]);
    const fulfilledBeforeExpiry = stateResponses;
    await untilText('charging', /^Unbekannt$/, 3500);
    await untilText('status', /Daten veraltet/, 500);
    assert.equal(stateResponses, fulfilledBeforeExpiry, 'Actual view expires without a new API response');
    assert.doesNotMatch(await page.locator('#current-0').textContent(), /\d/);
    assert.equal(await page.locator('#current-0').textContent(), '—');
    assert.equal(postCount, beforeFreshness, 'Freshness expiry/hanging telemetry never creates a POST');
    hangState = false; freshSeconds = 10;
    for (const invalid of ['array', 'member']) {
      invalidCurrent = null;
      await page.reload(); await ready();
      await untilText('charging', /^Ja$/);
      invalidCurrent = invalid;
      await untilText('status', /Ungültige Daten/);
      await untilText('charging', /^Unbekannt$/);
      assert.doesNotMatch(await page.locator('#current-0').textContent(), /\d/,
        `Null current ${invalid} must not become zero or preserve charging`);
      for (const id of ['current-0', 'current-1', 'current-2', 'voltage-0', 'limit', 'power']) {
        assert.equal(await page.locator(`#${id}`).textContent(), '—', `Null ${invalid} invalidates whole validated view: ${id}`);
      }
      assert.equal(await page.locator('#charging').textContent(), 'Unbekannt');
      assert.equal(postCount, beforeFreshness, 'Invalid telemetry/reloads never replay commands');
    }
    invalidCurrent = null; stateCharging = null;
    // A passive mode lookup may hang or fail without blocking a verified manual panel.
    const modeUrl = '**/api/charging-mode';
    let passive = true, releaseGet, releasePost;
    const heldGet = new Promise(resolve => { releaseGet = resolve; });
    const heldPost = new Promise(resolve => { releasePost = resolve; });
    await page.route(modeUrl, async route => {
      if (route.request().method() === 'GET') {
        if (!passive) return route.fallback();
        await heldGet;
      } else await heldPost;
      await route.abort().catch(() => {}); // Stop cancels the in-flight activation.
    });
    const modeRequest = method => page.waitForRequest(req =>
      new URL(req.url()).pathname === '/api/charging-mode' && req.method() === method);
    await Promise.all([modeRequest('GET'), page.reload()]);
    await ready();
    for (const id of ['start', 'apply']) assert(await page.locator('#control-' + id).isEnabled());
    releaseGet();
    await untilText('automation-feedback', /Regelprofile nicht abrufbar/);
    for (const id of ['start', 'apply']) assert(await page.locator('#control-' + id).isEnabled());
    passive = false;
    await Promise.all([modeRequest('POST'), page.locator('#control-mode-pv').click()]);
    await untilText('control-hint', /^Moduswahl wird geprüft\.$/);
    for (const id of ['start', 'apply']) {
      const button = page.locator('#control-' + id);
      assert(await button.isDisabled());
      await button.dispatchEvent('click'); // Unlike click(), bypass native disabled suppression.
      assert(await page.locator('#control-stop').isEnabled(), 'No manual command became busy');
    }
    assert.equal(postCount, beforeFreshness);
    await page.locator('#control-stop').click();
    releasePost();
    await untilText('control-result', /^Stop: Protokoll-ACK/); await ready();
    assert.deepEqual(payloads.slice(beforeFreshness), [{ operation: 'stop', current_ma: 0 }]);
    for (const id of ['start', 'apply']) assert(await page.locator('#control-' + id).isEnabled());
    await page.unroute(modeUrl);
    for (const target of ['/diagramme', '/diagnose', '/einstellungen']) {
      await page.goto(new URL(target, base).href);
      assert.equal(await page.locator('nav .nav-link').count(), 4);
      assert.equal(await page.locator('nav .nav-link[aria-current="page"]').count(), 1);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    assert.deepEqual(errors, []);
    let reads = 0;
    await context.route('**/api/wallbox-diagnostics', route => {
      assert.equal(route.request().method(), 'GET');
      reads++;
      if (reads > 2) return route.fulfill({ status: 503, json: { status: 'unavailable' } });
      return route.fulfill({ json: { status: 'ok', firmware_raw: 0x01021300, hardware_max_ma: 32000,
        effective_ma: 6000, ...(reads === 1
          ? { requested_ma: 16000, source: 'manual', acknowledged: true, age_s: 30, timeout_s: 60 }
          : { requested_ma: null, source: null, acknowledged: null, age_s: null, timeout_s: null }) } });
    });
    await page.goto(new URL('/diagnose', base).href);
    assert.equal(reads, 0);
    const read = page.locator('#read-limits');
    await read.click();
    await untilText('diag-difference', /^-10 A$/);
    await untilText('diag-firmware', /^v1\.2\.13 · 0x01021300$/);
    for (const [width, colorScheme] of [[1440, 'dark'], [390, 'light'], [320, 'light']]) {
      await page.setViewportSize({ width, height: 1000 }); await page.emulateMedia({ colorScheme });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.locator('#limit-check').screenshot({ path: path.join(artifacts, `diagnose-limit-${width}.png`), animations: 'disabled' });
    }
    await read.click();
    await untilText('diag-difference', /^—$/);
    await untilText('diag-timeout', /^—$/);
    await read.click();
    await untilText('limit-status', /nicht verfügbar/);
    assert(await page.locator('#limit-values').isHidden());
    assert.equal(reads, 3);
    assert.equal(postCount, beforeFreshness + 1);
    // Mix current deferred scripts with both older editor structures. Move
    // the hint before boot; a DOM change after mounting would miss listeners.
    const html = fs.readFileSync(path.join(__dirname, '../static/index.html'), 'utf8');
    const hint = html.match(/<p id="control-hint"[^>]*>[^<]*<\/p>/)[0];
    for (const stepper of [false, true]) {
      let shell = html.replace(hint, '').replace('<p id="control-result"', hint + '<p id="control-result"');
      shell = shell.replace(/<button id="control-stop-inline"[^>]*>Stop<\/button>/, '');
      if (!stepper) shell = shell.replace(/<label for="control-current">[\s\S]*?<input id="control-current"/,
        '<label for="control-current">Manueller Entwurf <output id="control-draft" for="control-current">—</output></label><input id="control-current"');
      const url = new URL('/', base).href;
      await page.route(url, route => route.fulfill({ contentType: 'text/html', body: shell }), { times: 1 });
      const before = postCount;
      await page.goto(url); await ready();
      assert.equal(await page.locator('.control-editor + #control-hint').count(), 1);
      assert.equal(await page.locator('#control-plus').count(), Number(stepper));
      assert.equal(await page.locator('#control-stop-inline').count(), 0);
      await range.fill('9');
      for (const [action, message] of [['apply', /^Stromvorgabe: Protokoll-ACK/], ['start', /Start: Protokoll-ACK/],
        ['stop', /^Stop: Protokoll-ACK/]]) {
        await page.locator('#control-' + action).click();
        await untilText('control-result', message); await ready();
      }
      assert.deepEqual(payloads.slice(before), [
        { operation: 'set_current', current_ma: 9000 }, { operation: 'start', current_ma: 9000 },
        { operation: 'stop', current_ma: 0 }
      ]);
      assert.equal(await page.locator('.page-header #control-result').count(), 1);
      console.log('Older editor with current JS: Apply, Start, Stop; stepper:', stepper);
    }
    // Model an older controller that knows only the header Stop.
    const controller = fs.readFileSync(path.join(__dirname, '../static/wallbox-control.js'), 'utf8');
    await page.route('**/static/wallbox-control.js', route => route.fulfill({
      contentType: 'application/javascript', body: controller.replaceAll("'stop-inline'", "'absent-in-old-controller'")
    }), { times: 1 });
    const beforeLegacy = postCount;
    await page.goto(new URL('/', base).href); await ready();
    assert.equal(await page.locator('#control-stop-inline[hidden]').count(), 1);
    await page.locator('#control-stop').click(); await untilText('control-result', /^Stop: Protokoll-ACK/); await ready();
    assert.deepEqual(payloads.slice(beforeLegacy), [{ operation: 'stop', current_ma: 0 }]);
    console.log('Current editor with header-only controller: one Stop');
    assert.deepEqual(errors, []);
    await context.close();
    console.log('Wallbox mocked browser checks passed');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

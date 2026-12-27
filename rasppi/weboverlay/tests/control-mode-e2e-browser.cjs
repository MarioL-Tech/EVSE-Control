'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  // Docker has loopback only. In the keyboard run the listening socket
  // represents the local end of a TCP forward, not the allowed web address.
  const tunnel = process.env.CONTROL_INPUT === 'keyboard';
  const origin = tunnel ? 'http://192.0.2.1:18080' : 'http://127.0.0.1:8080';
  const browser = await chromium.launch({args: tunnel ?
    ['--host-resolver-rules=MAP 192.0.2.1:18080 127.0.0.1:8080'] : []});
  try {
    const input = process.env.CONTROL_INPUT || 'mouse';
    assert(['keyboard', 'touch', 'mouse'].includes(input));
    const touch = input === 'touch';
    const page = await browser.newPage({serviceWorkers: 'block', hasTouch: touch,
      viewport: {width: touch ? 390 : 1440, height: touch ? 844 : 900}});
    const posts = [];
    page.on('request', r => { if (r.method() === 'POST') posts.push(new URL(r.url()).pathname); });
    page.setDefaultTimeout(15000);
    // CDP's response.json() can lose a completed stream. Observe one clone in
    // the actual page instead; never replay a request or replace its response.
    await page.addInitScript(() => {
      // Docker exposes only loopback, but the fixture is reachable there.
      Object.defineProperty(navigator, 'onLine', {get: () => true});
      // The real Reader decision expires by the next 200 ms poll. Capture
      // the rendered fields together, after the application's event handlers,
      // rather than racing four Playwright round trips against that deadline.
      window.addEventListener('evse:automation-observation', ({detail}) => {
        const a = detail.automation, d = a?.decision;
        if (!detail.started || a?.requested_mode !== 'pv' || !d) return;
        queueMicrotask(() => {
          const fields = ['budget', 'import', 'target', 'delay'].map(k => document.getElementById('reg-' + k));
          if (!fields.every(el => el.checkVisibility())) return;
          const age = Math.max(Date.now() - detail.started.wall, performance.now() - detail.started.mono);
          if (age >= d.valid_for_ms) return;
          window.pvSample = {id: a.activation_id, state: a.state, budget: d.budget_w, allowance: d.max_import_w,
            target: d.target_ma, remaining: d.remaining_ms, age, text: fields.map(el => el.innerText)};
        });
      });
      const send = window.fetch.bind(window);
      let armed = null;
      window.armPost = path => { armed = path; window.postReceipt = null; };
      window.fetch = function(input, init) {
        const request = send(input, init);
        if (armed !== null && init?.method === 'POST' && new URL(input, location.href).pathname === armed) {
          armed = null;
          request.then(r => r.clone().json().then(b => {
            // Only assertion fields from the synthetic response, never CSRF.
            window.postReceipt = { http: r.status, status: b.status, sent: b.command_sent,
              activation: b.activation && { id: b.activation.id, mode: b.activation.mode },
              command: b.command && { operation: b.command.operation, write: {
                status: b.command.write?.status, acknowledged: b.command.write?.acknowledged
              }, preparation: { acknowledged: b.command.preparation?.acknowledged } } };
          })).catch(() => { window.postReceipt = { unreadable: true }; });
        }
        return request;
      };
    });
    async function clickPost(path, button) {
      await page.evaluate(p => window.armPost(p), path);
      if (path !== '/api/wallbox-control') await button.click();
      else {
        await page.waitForFunction(id => !document.getElementById(id).disabled, await button.getAttribute('id'));
        if (await button.getAttribute('id') !== 'control-stop')
          await button.evaluate(el => el.scrollIntoView({block: 'center', behavior: 'instant'}));
        if (touch) await button.tap();
        else if (input === 'keyboard') {
          await button.focus();
          assert(await button.evaluate(el => el === document.activeElement));
          await page.keyboard.press('Enter');
        } else await button.click();
      }
      const receipt = await (await page.waitForFunction(() => window.postReceipt)).jsonValue();
      assert(!receipt.unreadable, 'Browser must receive a readable response to the original POST');
      return receipt;
    }
    if (tunnel) {
      const denied = page.waitForResponse(r => r.url() === 'http://127.0.0.1:8080/api/wallbox-control');
      await page.goto('http://127.0.0.1:8080/');
      assert.equal((await denied).status(), 403);
      await page.waitForFunction(() => document.getElementById('control-status').textContent.includes('(403)'));
      for (const id of ['apply', 'start', 'stop', 'stop-inline'])
        assert(await page.locator('#control-' + id).isDisabled());
      assert.deepEqual(posts, []);
    }
    const inspection = page.waitForResponse(r => r.url() === origin + '/api/wallbox-control');
    await page.goto(origin + '/');
    assert.equal((await inspection).status(), 200);
    assert.equal(await page.evaluate(() => location.origin), origin);
    if (tunnel) console.log('Same loopback socket: local URL 403, mapped allowed origin 200, no header override');
    const limit = (value, timeout = 20000) => page.waitForFunction(v =>
      document.getElementById('status').textContent === 'Live' &&
      document.getElementById('limit').textContent === v, value, {timeout});
    await limit('6,0 A');
    await page.waitForFunction(() => document.getElementById('control-current').value === '9');
    assert.deepEqual(posts, [], 'Showing the saved 9.5 A draft is not a write');
    await page.locator('#control-mode-pv').click();
    await page.waitForFunction(() => /Settings ergänzen: Netzbezugsgrenze/u.test(document.getElementById('automation-feedback').textContent));
    assert.deepEqual(posts, [], 'Incomplete draft must not be activated');
    await page.goto(origin + '/einstellungen');
    const watts = page.locator('#charging-pv-max_import_w');
    await page.locator('details.charging-profile').filter({has: watts}).locator('summary').first().click();
    assert.equal(await watts.inputValue(), '');
    await watts.fill('10000');
    // Keep the 10 A custom limit while PV considers the reduction to 8 A.
    await page.locator('#charging-pv-adjust_seconds').fill('12');
    const saved = await clickPost('/api/charging-settings', page.locator('#charging-save'));
    assert.equal(saved.status, 'ok');
    await page.goto(origin + '/'); await limit('6,0 A');
    assert.deepEqual(posts, ['/api/charging-settings'], 'Saving the draft did not activate it');
    let previous;
    for (const [mode, label] of [['custom','10,0 A'], ['pv','8,0 A']]) {
      const radio = page.locator('#control-mode-'+mode);
      const body = await clickPost('/api/charging-mode', radio);
      assert.equal(body.http, 200); assert.equal(body.activation.mode, mode);
      assert.match(body.activation.id, /^[a-f0-9]{32}$/);
      assert.notEqual(body.activation.id, previous); previous = body.activation.id;
      const deadline = performance.now() + 20000;
      const timeLeft = () => {
        const ms = Math.ceil(deadline - performance.now());
        assert(ms > 0, 'Mode readback deadline exceeded');
        return ms;
      };
      if (mode === 'pv') {
        // The immediate post-activation Inspect can still report custom, or
        // expire in transit. Reopen the overview only on a new telemetry GET,
        // never replay activation or manufacture an observation/lease.
        let sample;
        for (let attempt = 0; attempt < 10; attempt++) {
          await limit('10,0 A', timeLeft());
          await page.waitForResponse(r => new URL(r.url()).pathname === '/api/state' && r.ok(), {timeout: timeLeft()});
          sample = await page.evaluate(() => window.pvSample);
          if (sample) break;
          if (attempt < 9) await page.reload({timeout: timeLeft()});
        }
        assert(sample, 'No live Reader PV decision rendered before the 8 A write');
        assert.equal(sample.id, body.activation.id);
        assert.equal(sample.state, 'adjusting');
        // HOUSE = 0 W, 3 x 230 V: floor(10000 / 690) = 14 A, capped at 8 A.
        assert.deepEqual([sample.budget, sample.allowance, sample.target], [10000, 10000, 8000]);
        assert.deepEqual(sample.text.slice(0, 3), ['10.000 W', '10.000 W', '8 A']);
        assert(sample.remaining > sample.age && sample.remaining <= 12000);
        const seconds = /^Stromanpassung in ca\. (\d+) s bei unveränderten Bedingungen\.$/u.exec(sample.text[3]);
        assert(seconds && Number(seconds[1]) >= Math.ceil((sample.remaining - sample.age) / 1000) &&
          Number(seconds[1]) <= Math.ceil(sample.remaining / 1000), sample.text[3]);
        console.log('Reader → PHP → Browser: PV', ...sample.text);
      }
      // Comes back from the PTY on a new FC03 poll, through the real MQTT
      // publisher, PHP subscriber and normal /api/state (no browser routing).
      await limit(label, timeLeft());
      assert(await radio.isChecked());
    }
    assert.deepEqual(posts, ['/api/charging-settings','/api/charging-mode','/api/charging-mode']);
    // Both observations come through production PHP/Reader paths. The HOUSE
    // fixture remains offline until the PTY receives the separate manual Stop.
    await page.waitForFunction(() => document.getElementById('charging').textContent === 'Nein' &&
      document.getElementById('grid-status').textContent === 'Offline' &&
      document.getElementById('regulation').hidden && document.getElementById('reg-history').hidden &&
      document.getElementById('reg-delay').textContent === '' &&
      /Kein frischer Hauswert für PV/u.test(document.getElementById('automation-status').textContent), null, {timeout: 30000});
    assert((await command('stop-inline','stop','acknowledged')).write.acknowledged);
    await feedback('Stop: Protokoll-ACK. Laden bei Rücklesung: Nein');
    await page.waitForFunction(() => /durch manuellen Eingriff gesperrt/u.test(document.getElementById('automation-status').textContent)
      && document.getElementById('control-mode-manual').checked && document.getElementById('grid-status').textContent === 'Live',
      null, {timeout: 30000});
    const manual = await clickPost('/api/charging-mode', page.locator('#control-mode-manual'));
    assert.equal(manual.activation.mode, 'manual');
    async function command(button, operation, status) {
      const result = await clickPost('/api/wallbox-control', page.locator('#control-'+button));
      assert.equal(result.command?.operation, operation);
      assert.equal(result.command?.write?.status, status);
      return result.command;
    }
    async function feedback(message) {
      await page.waitForFunction(m => document.getElementById('control-result').textContent.includes(m), message);
    }
    const slider = page.locator('#control-current');
    async function selectAmps(value) {
      await page.waitForFunction(() => !document.getElementById('control-start').disabled);
      await slider.fill(String(value));
      assert.equal(await slider.inputValue(), String(value));
    }
    await selectAmps(12);
    const partial = await command('start','start',undefined);
    assert(partial.preparation.acknowledged);
    await feedback('Angefordert: 12 A. Limit zurückgelesen: 13 A. Achtung: Limit über Vorgabe! Start: Nicht gesendet');
    await limit('13,0 A');
    assert.equal(await page.locator('#charging').textContent(), 'Nein');
    await page.goto(origin + '/diagnose');
    await page.locator('#read-limits').click();
    await page.locator('#limit-values').waitFor();
    for (const [key, value] of Object.entries({request: '12 A', effective: '13 A', difference: '+1 A',
      max: '16 A', timeout: '60 s'}))
      assert.equal(await page.locator('#diag-' + key).textContent(), value);
    assert.match(await page.locator('#diag-source').textContent(), /Manuell.*Protokoll-ACK erhalten/);
    await page.goto(origin + '/'); await limit('13,0 A');
    await selectAmps(9);
    await command('apply','set_current','acknowledged'); await limit('9,0 A');
    await feedback('Stromvorgabe: Protokoll-ACK. Angefordert: 9 A. Limit zurückgelesen: 9 A.');
    const start = await command('start','start','acknowledged'); assert(start.preparation.acknowledged);
    await feedback('Start: Protokoll-ACK. Laden bei Rücklesung: Ja');
    await page.waitForFunction(() => document.getElementById('charging').textContent === 'Ja' &&
      document.getElementById('current-0').textContent === '4,3 A');
    const before = posts.length;
    await slider.focus(); await slider.press('ArrowRight'); await slider.press('ArrowRight');
    assert.equal(await slider.inputValue(), '11'); assert.equal(posts.length, before);
    await command('apply','set_current','rejected_by_device'); await limit('9,0 A');
    await feedback('Stromvorgabe: Vom Gerät abgelehnt');
    await command('stop','stop','outcome_unknown');
    await page.waitForFunction(() => /unbekannt/i.test(document.getElementById('control-result').textContent));
    await page.reload(); await limit('9,0 A');
    await page.waitForFunction(() => document.getElementById('charging').textContent === 'Nein');
    await selectAmps(14);
    await command('apply','set_current','outcome_unknown');
    await feedback('Ausgang unbekannt');
    await page.reload(); await limit('14,0 A');
    // The PTY applies Start and immediately stops the isolated broker.
    // Neither a successful preparation nor actual execution proves HTTP delivery.
    await selectAmps(15);
    const disconnected = await clickPost('/api/wallbox-control', page.locator('#control-start'));
    assert.equal(disconnected.http, 504);
    assert.equal(disconnected.status, 'outcome_unknown');
    assert.equal(disconnected.sent, true);
    await feedback('Ausgang unbekannt – nicht automatisch wiederholt');
    const inspectionLost = () => page.waitForFunction(() =>
      document.getElementById('control-status').textContent === 'Bedienverbindung nicht verfügbar (503).');
    await inspectionLost();
    const blockedCount = posts.length;
    for (const id of ['apply', 'start', 'stop-inline', 'stop']) {
      const button = page.locator('#control-' + id);
      assert(await button.isDisabled());
      if (input === 'keyboard') {
        await slider.focus();
        await button.evaluate(el => el.focus());
        assert(await slider.evaluate(el => document.activeElement === el));
        await page.keyboard.press('Enter');
      } else {
        const [x, y, hit] = await button.evaluate(el => {
          if (el.id !== 'control-stop') el.scrollIntoView({block: 'center', behavior: 'instant'});
          const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
          return [x, y, document.elementFromPoint(x, y) === el];
        });
        assert(hit, id + ' is unobscured after broker loss');
        if (touch) await page.touchscreen.tap(x, y);
        else await page.mouse.click(x, y);
      }
    }
    assert.equal(posts.length, blockedCount);
    await feedback('Ausgang unbekannt – nicht automatisch wiederholt');
    await page.reload();
    await inspectionLost();
    assert.deepEqual(posts, ['/api/charging-settings', '/api/charging-mode', '/api/charging-mode', '/api/wallbox-control',
      '/api/charging-mode', ...Array(7).fill('/api/wallbox-control')]);
    console.log('Browser: Moduswahl und Limits; manuelle Vorlage, Apply/Stop/Start, Geräteablehnung und ungewisser Ausgang ohne Nachholen.');
    console.log('PTY browser input and blocked controls:', input);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });

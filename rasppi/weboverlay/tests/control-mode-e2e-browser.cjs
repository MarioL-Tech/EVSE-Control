'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({serviceWorkers: 'block'});
    const posts = [];
    page.on('request', r => { if (r.method() === 'POST') posts.push(new URL(r.url()).pathname); });
    page.setDefaultTimeout(15000);
    // CDP's response.json() can lose a completed stream. Observe one clone in
    // the actual page instead; never replay a request or replace its response.
    await page.addInitScript(() => {
      const send = window.fetch.bind(window);
      let armed = null;
      window.armPost = path => { armed = path; window.postReceipt = null; };
      window.fetch = function(input, init) {
        const request = send(input, init);
        if (armed !== null && init?.method === 'POST' && new URL(input, location.href).pathname === armed) {
          armed = null;
          request.then(r => r.clone().json().then(b => {
            // Only assertion fields from the synthetic response, never CSRF.
            window.postReceipt = { http: r.status, status: b.status,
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
      await button.click();
      const receipt = await (await page.waitForFunction(() => window.postReceipt)).jsonValue();
      assert(!receipt.unreadable, 'Browser must receive a readable response to the original POST');
      return receipt;
    }
    await page.goto('http://127.0.0.1:8080/');
    const limit = value => page.waitForFunction(v =>
      document.getElementById('status').textContent === 'Live' &&
      document.getElementById('limit').textContent === v, value, {timeout: 20000});
    await limit('6,0 A');
    await page.waitForFunction(() => document.getElementById('control-current').value === '9');
    assert.deepEqual(posts, [], 'Showing the saved 9.5 A draft is not a write');
    await page.locator('#control-mode-pv').click();
    await page.waitForFunction(() => /Settings ergänzen: Netzbezugsgrenze/u.test(document.getElementById('automation-feedback').textContent));
    assert.deepEqual(posts, [], 'Incomplete draft must not be activated');
    await page.goto('http://127.0.0.1:8080/einstellungen');
    const watts = page.locator('#charging-pv-max_import_w');
    await page.locator('details.charging-profile').filter({has: watts}).locator('summary').first().click();
    assert.equal(await watts.inputValue(), '');
    await watts.fill('10000');
    const saved = await clickPost('/api/charging-settings', page.locator('#charging-save'));
    assert.equal(saved.status, 'ok');
    await page.goto('http://127.0.0.1:8080/'); await limit('6,0 A');
    assert.deepEqual(posts, ['/api/charging-settings'], 'Saving the draft did not activate it');
    let previous;
    for (const [mode, label] of [['custom','10,0 A'], ['pv','8,0 A']]) {
      const radio = page.locator('#control-mode-'+mode);
      const body = await clickPost('/api/charging-mode', radio);
      assert.equal(body.http, 200); assert.equal(body.activation.mode, mode);
      assert.match(body.activation.id, /^[a-f0-9]{32}$/);
      assert.notEqual(body.activation.id, previous); previous = body.activation.id;
      // Comes back from the PTY on a new FC03 poll, through the real MQTT
      // publisher, PHP subscriber and normal /api/state (no browser routing).
      await limit(label);
      assert(await radio.isChecked());
    }
    assert.deepEqual(posts, ['/api/charging-settings','/api/charging-mode','/api/charging-mode']);
    // Both observations come through production PHP/Reader paths. The HOUSE
    // fixture remains offline until the PTY receives the separate manual Stop.
    await page.waitForFunction(() => document.getElementById('charging').textContent === 'Nein' &&
      document.getElementById('grid-status').textContent === 'Offline' &&
      /Kein frischer Hauswert für PV/u.test(document.getElementById('automation-status').textContent), null, {timeout: 30000});
    assert((await command('stop','stop','acknowledged')).write.acknowledged);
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
    await command('apply','set_current','acknowledged'); await limit('9,0 A');
    const start = await command('start','start','acknowledged'); assert(start.preparation.acknowledged);
    await page.waitForFunction(() => document.getElementById('charging').textContent === 'Ja');
    const slider = page.locator('#control-current'), before = posts.length;
    await slider.focus(); await slider.press('ArrowRight'); await slider.press('ArrowRight');
    assert.equal(await slider.inputValue(), '11'); assert.equal(posts.length, before);
    await command('apply','set_current','rejected_by_device'); await limit('9,0 A');
    await command('stop','stop','outcome_unknown');
    await page.waitForFunction(() => /unbekannt/i.test(document.getElementById('control-result').textContent));
    await page.reload(); await limit('9,0 A');
    await page.waitForFunction(() => document.getElementById('charging').textContent === 'Nein');
    assert.deepEqual(posts, ['/api/charging-settings', '/api/charging-mode', '/api/charging-mode', '/api/wallbox-control',
      '/api/charging-mode', ...Array(4).fill('/api/wallbox-control')]);
    console.log('Browser: Moduswahl und Limits; manuelle Vorlage, Apply/Stop/Start, Geräteablehnung und ungewisser Ausgang ohne Nachholen.');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });

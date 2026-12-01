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
    await page.goto('http://127.0.0.1:8080/');
    const limit = value => page.waitForFunction(v =>
      document.getElementById('status').textContent === 'Live' &&
      document.getElementById('limit').textContent === v, value, {timeout: 20000});
    await limit('6,0 A');
    await page.waitForFunction(() => document.getElementById('control-current').value === '9');
    assert.deepEqual(posts, [], 'Showing the saved 9.5 A draft is not a write');
    let previous;
    for (const [mode, label] of [['custom','10,0 A'], ['pv','8,0 A']]) {
      const radio = page.locator('#control-mode-'+mode);
      const response = page.waitForResponse(r => r.url().endsWith('/api/charging-mode') && r.request().method()==='POST');
      await radio.click();
      const reply = await response, body = await reply.json();
      assert.equal(reply.status(), 200); assert.equal(body.activation.mode, mode);
      assert.match(body.activation.id, /^[a-f0-9]{32}$/);
      assert.notEqual(body.activation.id, previous); previous = body.activation.id;
      // Comes back from the PTY on a new FC03 poll, through the real MQTT
      // publisher, PHP subscriber and normal /api/state (no browser routing).
      await limit(label);
      assert(await radio.isChecked());
    }
    assert.deepEqual(posts, ['/api/charging-mode','/api/charging-mode']);
    const manual = page.waitForResponse(r => r.url().endsWith('/api/charging-mode') && r.request().method()==='POST');
    await page.locator('#control-mode-manual').click();
    assert.equal((await (await manual).json()).activation.mode, 'manual');
    async function command(button, operation, status) {
      const response = page.waitForResponse(r => r.url().endsWith('/api/wallbox-control') && r.request().method()==='POST');
      await page.locator('#control-'+button).click();
      const result = await (await response).json();
      assert.equal(result.command?.operation, operation);
      assert.equal(result.command?.write?.status, status);
      return result.command;
    }
    await command('apply','set_current','acknowledged'); await limit('9,0 A');
    await command('stop','stop','acknowledged');
    await page.waitForFunction(() => document.getElementById('charging').textContent === 'Nein');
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
    assert.deepEqual(posts, [...Array(3).fill('/api/charging-mode'), ...Array(5).fill('/api/wallbox-control')]);
    console.log('Browser: Moduswahl und Limits; manuelle Vorlage, Apply/Stop/Start, Geräteablehnung und ungewisser Ausgang ohne Nachholen.');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });

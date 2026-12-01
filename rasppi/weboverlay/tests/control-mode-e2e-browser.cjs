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
    console.log('Reale Browserwahl Custom/PV: zwei Aktivierungen und passende Live-Limits, keine manuellen Writes.');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });

'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.WEB_TEST_URL || 'http://127.0.0.1:8080';
const pv = { max_import_w: 500, max_current_ma: 16000, adjust_seconds: 1, pause_seconds: 1, resume_seconds: 2 };
const config = { schema_version: 1, timezone: 'Europe/Vienna', installation: { phases: 3, meter_includes_wallbox: true },
  manual: { current_ma: null }, pv, custom: { ...pv, max_current_ma: 9500, pv_enabled: false,
    use_schedule: false, outside_window: null, weekdays: [], windows: [] } };
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ serviceWorkers: 'block' });
    // Docker has loopback only. Model a reachable LAN explicitly; the API
    // remains intercepted and the offline event below must disarm the trial.
    await page.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => true }));
    page.setDefaultTimeout(10000);
    const unexpected = [], errors = [], reads = [];
    page.on('pageerror', e => errors.push(e.message));
    let live = true, blocked = '', fault = '', pending = null, gate, arrived, faultAfter;
    await page.route('**/api/**', async route => {
      const req = route.request(), path = new URL(req.url()).pathname;
      const send = json => route.fulfill({ json });
      if (req.method() !== 'GET' || !['/api/charging-settings','/api/settings-env','/api/esp32-control',
          '/api/state','/api/smartmeter'].includes(path)) {
        unexpected.push([req.method(),path]); return route.abort();
      }
      if (path === '/api/charging-settings') return send({ schema_version: 1, status: 'ok', automation_available: false,
        csrf: 'a'.repeat(64), revision: null, config });
      if (path === '/api/settings-env' || path === '/api/esp32-control') return send({ status:'unavailable' });
      reads.push(path);
      if (fault && reads.length > faultAfter) {
        if (path === blocked) { pending = route; arrived(); return; }
        await gate;
        return send({ status: fault });
      }
      const common = { schema_version: 1, read_only: true, status: live ? 'live' : 'offline', fresh_for_seconds: live ? 8 : 0, age_seconds: 0 };
      const time = new Date().toISOString();
      if (path === '/api/smartmeter') return send({ ...common, fetched_at: time, power_w: -6400 });
      return send({ ...common, timestamp: time, last_success_at: time, broker_connected: true, availability: 'online',
        values: { voltage_v: [230,230,230], active_power_w: 0, charging: false, plugged_in: false, error_code: 0 } });
    });
    const field = name => page.locator('#preview-' + name);
    const until = (key, value) => page.waitForFunction(([k,v]) => document.getElementById('preview-' + k).textContent === v, [key,value])
      .catch(async err => { console.error(key, await field('status').textContent(), reads.length, errors); throw err; });
    await page.goto(base + '/einstellungen');
    await page.waitForFunction(() => !document.getElementById('charging-fields').disabled);
    assert.equal(await field('source').inputValue(), 'off');
    await field('source').selectOption('synthetic');
    for (const [k,v] of Object.entries({installation:'16', hardware:'32', voltage:'230', grid:'-6400', wallbox:'0'}))
      await field(k).fill(v);
    await field('countdown').waitFor();
    await until('target','10 A'); await until('current','10 A');
    await field('grid').fill('-5020');
    await until('target','8 A'); await until('current','8 A');
    await field('grid').fill('0');
    await until('target','0 A'); await until('current','0 A');
    await field('mode').selectOption('custom');
    await until('target','9 A');
    assert.deepEqual(reads, []);
    await field('mode').selectOption('pv');
    await field('source').selectOption('live');
    await until('target','10 A'); await until('current','10 A');
    assert.deepEqual(new Set(reads), new Set(['/api/state','/api/smartmeter']));
    for (const [width, colorScheme] of [[1440,'dark'], [390,'light'], [320,'dark']]) {
      await page.setViewportSize({width,height:1000}); await page.emulateMedia({colorScheme});
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.locator('#preview').screenshot({ path: '/artifacts/preview-' + width + '.png', animations: 'disabled' });
      // The fixed dock can cross a stitched full-section screenshot. Also
      // check the actual viewport after scrolling to the calculation.
      await field('results').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      assert(await field('results').evaluate(el => {
        const box = el.getBoundingClientRect(), nav = document.querySelector('.sidebar nav');
        const bottom = getComputedStyle(nav).position === 'fixed' ? nav.getBoundingClientRect().top : innerHeight;
        return box.top >= 0 && box.bottom <= bottom && box.height > 0;
      }), 'All calculation rows visible above navigation at ' + width);
      await page.screenshot({ path: '/artifacts/preview-results-' + width + '.png', animations: 'disabled' });
    }
    // Neither an offline report nor a clock error may wait for the other
    // source's 3 s timeout. The previous pair would still be fresh for 8 s.
    for (const [slow, status] of [['/api/smartmeter','offline'], ['/api/state','clock_error']]) {
      gate = new Promise(resolve => { arrived = resolve; });
      // Do not split a pair already in flight at the end of a screenshot.
      faultAfter = reads.length + reads.length % 2;
      blocked = slow; fault = status;
      await field('results').waitFor({ state: 'hidden', timeout: 2400 });
      await until('target', '');
      assert.equal(await field('source').inputValue(), status === 'clock_error' ? 'off' : 'live');
      blocked = fault = '';
      assert(pending, slow + ' still pending when the other source invalidated the display');
      await pending.abort();
      pending = null;
      if (status === 'clock_error') await field('source').selectOption('live');
      await until('current', '10 A');
    }
    live=false;
    await field('results').waitFor({state:'hidden'});
    await until('target','');
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    assert.equal(await field('source').inputValue(), 'off');
    live = true;
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    assert.equal(await field('source').inputValue(), 'off', 'No automatic preview on reconnect');
    await field('source').selectOption('live');
    await until('target', '10 A');
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
    assert.equal(await field('source').inputValue(), 'off');
    await until('target', '');
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await page.waitForFunction(() => !document.getElementById('charging-fields').disabled);
    assert.equal(await field('source').inputValue(), 'off', 'BFCache lifecycle never restores a trial');
    // Reload during an active countdown rather than only after disarming it.
    await field('source').selectOption('live');
    await until('target', '10 A');
    await field('countdown').waitFor();
    await page.reload();
    await page.waitForFunction(() => !document.getElementById('charging-fields').disabled);
    assert.equal(await field('source').inputValue(), 'off');
    assert(await field('results').isHidden());
    const before = reads.length;
    await page.waitForTimeout(2200);
    assert.equal(reads.length, before, 'No polling or deadline carried across reload');
    assert.deepEqual(unexpected, []); assert.deepEqual(errors, []);
    console.log('Preview: local PV, adjustment, pause, custom, unplugged read-only HOUSE, loss and reload without POST or control access');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });

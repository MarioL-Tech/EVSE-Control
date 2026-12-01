'use strict';
// Runs in the isolated Playwright container against the actual stack API/SQL.
// This file deliberately installs no routes or response mocks.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.TEST_URL || 'http://weboverlay:8080';
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    const historic = (response, path) => { const url = new URL(response.url()); return url.pathname === path && url.searchParams.get('date') === '2024-06-02' && url.searchParams.get('period') === 'day'; };
    const trace = [];
    for (const event of ['request','response','requestfinished','requestfailed']) page.on(event, obj => {
      const u = new URL(obj.url());
      if (!['/api/history','/api/house-history'].includes(u.pathname) || !u.searchParams.has('period')) return;
      if (trace.length < 60) trace.push([event, u.pathname, historic(obj,u.pathname) ? 'historic' : 'other', event === 'response' ? obj.status() : null]);
    });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(`${base}/diagramme`);
    await page.locator('[data-calendar-period="day"]').click();
    // The first ("today") load normalizes the date control asynchronously.
    // Wait for that real calendar result before editing the native picker.
    await page.waitForFunction(() => /^\d{4}-\d\d-\d\d$/.test(document.querySelector('#calendar-date').value)
      && document.querySelector('#history-source').dataset.historyStatus === 'ok');
    const requests = Promise.all(['/api/history','/api/house-history'].map(path => page.waitForRequest(req => historic(req,path))));
    await page.locator('#calendar-date').fill('2024-06-02');
    await page.locator('#calendar-date').press('Tab');
    const issued = await requests;
    await page.waitForFunction(() => {
      const a = document.querySelector('#chart-power .archive-line[data-series="power"]');
      const b = document.querySelector('#house-chart-svg [data-house-series]');
      return [a,b].every(p => p?.getAttribute('d')?.includes('L'));
    }, null, { timeout: 30000 }).catch(async error => {
      console.error(JSON.stringify({trace, selected: await page.locator('#calendar-date').inputValue(),
        archive: await page.locator('#history-source').getAttribute('data-history-status'),
        house: await page.locator('#house-chart-description').innerText()})); throw error;
    });
    const curves = await page.evaluate(() => ({
      wallbox: document.querySelector('#chart-power .archive-line[data-series="power"]')?.getAttribute('d'),
      house: document.querySelector('#house-chart-svg [data-house-series]')?.getAttribute('d'),
    }));
    for (const [name, path] of Object.entries(curves)) {
      const segment = /^M([-\d.]+),([-\d.]+)L([-\d.]+),([-\d.]+)$/.exec(path || '');
      assert(segment, name+' shows exactly the expected two adjacent means');
      const [x0,y0,x1,y1] = segment.slice(1).map(Number);
      assert(x1 > x0 && (name === 'wallbox' ? y1 < y0 : y1 > y0), name+' segment has expected direction');
    }
    // Independent readback, after both UI curves are present. Do not equate
    // CDP requestfinished/body-cache lifetime with successful rendering.
    const [wallbox, house] = await Promise.all(issued.map(async request => {
      assert.equal(request.method(), 'GET'); assert.equal(new URL(request.url()).origin, new URL(base).origin);
      const response = await page.request.get(request.url(), {maxRedirects:0});
      assert.equal(response.status(),200);
      const body = await response.json(); assert.equal(body.read_only,true); assert.equal(body.status,'ok'); return body;
    }));
    assert.deepEqual(wallbox.buckets.map(b=>b.metrics.active_power_w.mean).filter(v=>v!==null), [1729,2201]);
    assert.deepEqual(house.buckets.map(b=>b.metrics.power_w.mean).filter(v=>v!==null), [-251,-401]);
    assert.deepEqual(errors, [], 'no browser JavaScript errors');
    console.log(`SQL calendar browser proof passed: wallbox=${curves.wallbox}; house=${curves.house}`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

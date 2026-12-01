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
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(`${base}/diagramme`);
    await page.locator('[data-calendar-period="day"]').click();
    const responses = Promise.all(['/api/history','/api/house-history'].map(path =>
      page.waitForEvent('requestfinished', req => historic(req, path) && !req.failure())));
    await page.locator('#calendar-date').fill('2024-06-02');
    const [wallbox, house] = await Promise.all((await responses).map(async request => {
      const r = await request.response(); assert(r.ok(), request.url()); assert.equal(r.request().method(), 'GET');
      const body = await r.json(); assert.equal(body.read_only, true); assert.equal(body.status,'ok'); return body;
    }));
    assert.deepEqual(wallbox.buckets.map(b => b.metrics.active_power_w.mean).filter(v => v !== null), [1729, 2201]);
    assert.deepEqual(house.buckets.map(b => b.metrics.power_w.mean).filter(v => v !== null), [-251, -401]);
    await page.waitForFunction(() => {
      const a = document.querySelector('#chart-power .archive-line[data-series="power"]');
      const b = document.querySelector('#house-chart-svg [data-house-series]');
      return [a,b].every(p => p?.getAttribute('d')?.includes('L'));
    }, null, { timeout: 30000 });
    const curves = await page.evaluate(() => ({
      wallbox: document.querySelector('#chart-power .archive-line[data-series="power"]')?.getAttribute('d'),
      house: document.querySelector('#house-chart-svg [data-house-series]')?.getAttribute('d'),
    }));
    for (const [name, path] of Object.entries(curves)) {
      assert(path && /^M[-\d.]+,[-\d.]+/.test(path), `${name} calendar curve is rendered`);
      assert(!path.includes('NaN'), `${name} SVG curve contains finite coordinates`);
    }
    assert.deepEqual(errors, [], 'no browser JavaScript errors');
    console.log(`SQL calendar browser proof passed: wallbox=${curves.wallbox}; house=${curves.house}`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

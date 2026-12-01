'use strict';
// Use the served pages (not exported HTML). UI placement only, no writes.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.TEST_URL || process.env.WEB_TEST_URL || 'http://127.0.0.1:8080';
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 950 }]) {
      const page = await browser.newPage({ viewport, serviceWorkers: 'block' });
      for (const route of ['/', '/diagramme', '/diagnose']) {
        assert.equal((await page.goto(base + route)).status(), 200);
        const nav = await page.locator('nav a').evaluateAll(links => links.map(a => a.pathname));
        assert.equal(nav.indexOf('/diagnose') + 1, nav.indexOf('/einstellungen'));
        assert(nav.includes('/diagnose'));
        assert.equal(await page.getByRole('heading', { name: 'Aktuelle Wallbox-Messdaten', exact: true }).count(),
          route === '/diagnose' ? 1 : 0);
        assert.equal(await page.locator('#grid-age, .control-details').count(), 0);
        if (route === '/diagramme') {
          assert.equal(await page.locator('#chart-grid, #house-chart-svg').count(), 2);
          assert.doesNotMatch(await page.locator('main').innerText(), /Aktueller HTTP-Abruf|Aktuelle Netzaustauschleistung/);
        } else if (route === '/') {
          assert.equal(await page.locator('#control-result, #control-stop, #charging, #status').count(), 4);
        }
      }
      for (const scheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme: scheme });
        await page.reload();
        const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        assert.equal(bg, scheme === 'light' ? 'rgb(243, 246, 248)' : 'rgb(12, 21, 28)', 'Reload uses the redesigned system palette');
      }
      await page.close();
    }
    console.log('Seitenzuordnung: Desktop und Mobil bestanden.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

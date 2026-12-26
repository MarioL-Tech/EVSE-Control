'use strict';
// Visual design review only. No application, user data or network requests.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1440,390]) for (const colorScheme of ['light','dark']) {
      const page = await browser.newPage({ viewport: { width, height: 980 }, colorScheme });
      await page.route('**/*', route => route.abort());
      await page.setContent(require('node:fs').readFileSync('/design.html','utf8'));
      for (const variant of ['a','b']) for (const route of ['uebersicht','diagramme','diagnose','einstellungen']) {
        await page.evaluate(id => { location.hash = id; }, variant + '-' + route);
        for (const state of ['laden','pause','fehlt','fehler']) {
          await page.locator('label[for="' + state + '"]').click();
          assert.equal(await page.locator('main > section.page:visible').count(),1);
          assert.equal(await page.locator('main .status strong .sample:visible').count(),1);
          const name = [variant,route,state,width,colorScheme].join('-');
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),name);
          if (route === 'uebersicht' || state === 'laden')
            await page.screenshot({path:'/out/' + name + '.png',fullPage:true,animations:'disabled'});
        }
      }
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

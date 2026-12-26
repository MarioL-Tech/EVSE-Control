'use strict';
// Visual design review only. No application, user data or network requests.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1440,390]) for (const colorScheme of ['light','dark']) {
      const page = await browser.newPage({ viewport: { width, height: 980 }, colorScheme });
      await page.route('**/*', route => {
        const path = new URL(route.request().url()).pathname;
        if (path === '/docs/web-entwuerfe.html') return route.fulfill({ path: '/design.html' });
        if (path === '/rasppi/weboverlay/static/icon.svg') return route.fulfill({ path: '/static/icon.svg' });
        return route.abort();
      });
      await page.goto('http://127.0.0.1/docs/web-entwuerfe.html');
      assert(await page.locator('.brand img').evaluate(img => img.naturalWidth > 0 && img.offsetHeight > 0));
      for (const variant of ['a','b']) for (const route of ['uebersicht','diagramme','diagnose','einstellungen']) {
        await page.evaluate(id => { location.hash = id; }, variant + '-' + route);
        for (const state of ['laden','pause','fehlt','fehler']) {
          await page.locator('label[for="' + state + '"]').click();
          assert.equal(await page.locator('main > section.page:visible').count(),1);
          assert.equal(await page.locator('main .status strong .sample:visible').count(),1);
          const name = [variant,route,state,width,colorScheme].join('-');
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),name);
          assert.equal(await page.locator('main h1:visible').innerText(),
            ({uebersicht:'Übersicht',diagramme:'Diagramme',diagnose:'Diagnose',einstellungen:'Einstellungen'})[route]);
          await page.screenshot({path:'/out/' + name + '.png',fullPage:true,animations:'disabled'});
          await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
          assert(await page.evaluate(() => {
            const stop = document.querySelector('.stop').getBoundingClientRect();
            const last = [...document.querySelectorAll('main > section.page')].find(el => el.offsetHeight);
            const bar = [...document.querySelectorAll('nav')].find(el => el.offsetHeight);
            return stop.top >= 0 && stop.bottom <= innerHeight &&
              last.getBoundingClientRect().bottom <= (innerWidth > 920 ? innerHeight : bar.getBoundingClientRect().top) + 1;
          }), name + ' end of page');
          if (state === 'laden' && width === 390)
            await page.screenshot({path:'/out/end-' + name + '.png',animations:'disabled'});
          await page.evaluate(() => window.scrollTo(0,0));
        }
      }
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

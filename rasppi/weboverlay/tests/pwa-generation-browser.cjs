'use strict';
// Separate from the trusted TLS test: exercise a real waiting worker with an
// open, controlled client. Only the test container's own loopback is bound.
const {chromium} = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../static');
const {CACHE_NAME, CACHE_PREFIX, STATIC_PATHS} = require('../static/service-worker.js');
const current = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
const old = CACHE_PREFIX + 'fixture-previous';
const previous = current.replace(/^const CACHE_NAME = .*;$/m, 'const CACHE_NAME = ' + JSON.stringify(old) + ';');
assert.notEqual(previous, current);
let upgraded = false;
const server = http.createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.url === '/sw.js') {
    res.setHeader('Content-Type', 'text/javascript'); res.end(upgraded ? current : previous);
  } else if (STATIC_PATHS.includes(req.url)) {
    const bytes = fs.readFileSync(path.join(root, path.basename(req.url)));
    res.end(!upgraded && req.url === '/static/style.css' ? '/* old fixture stylesheet */' : bytes);
  } else if (req.url === '/' || req.url === '/scope/') {
    res.setHeader('Content-Type', 'text/html'); res.end('<title>Workerwechsel</title>');
  } else { res.writeHead(404); res.end(); }
});
(async () => {
  await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  let browser;
  try {
    browser = await chromium.launch();
    const ctx = await browser.newContext(), page = await ctx.newPage();
    const origin = 'http://127.0.0.1:' + server.address().port;
    await page.goto(origin + '/scope/');
    await page.evaluate(() => navigator.serviceWorker.register('/sw.js', {scope: '/scope/'}));
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
    await page.evaluate(() => {
      window.controllerChanges = 0;
      navigator.serviceWorker.addEventListener('controllerchange', () => ++window.controllerChanges);
    });
    assert.equal(await page.evaluate(async k => (await (await caches.open(k)).match('/static/style.css')).text(), old), '/* old fixture stylesheet */');
    upgraded = true;
    await page.evaluate(async () => {
      window.testRegistration = await navigator.serviceWorker.ready;
      await window.testRegistration.update();
    });
    await page.waitForFunction(() => window.testRegistration.waiting?.state === 'installed');
    assert.deepEqual(await page.evaluate(async () => {
      const r = await navigator.serviceWorker.getRegistration();
      return [window.controllerChanges, navigator.serviceWorker.controller?.state, r.active?.state, r.waiting?.state];
    }), [0, 'activated', 'activated', 'installed'], 'Old open client still controlled, no skipWaiting');
    assert.deepEqual((await page.evaluate(() => caches.keys())).sort(), [old, CACHE_NAME].sort());
    // Observe the actual waiting worker from an uncontrolled page on the
    // same origin. Opening a new controlled tab too early can delay activation.
    const observer = await ctx.newPage(); await observer.goto(origin);
    await observer.evaluate(async () => {
      if (navigator.serviceWorker.controller) throw Error('Observer unexpectedly controlled');
      window.waitingWorker = (await navigator.serviceWorker.getRegistration('/scope/')).waiting;
    });
    await page.close();
    await observer.waitForFunction(() => window.waitingWorker?.state === 'activated');
    const next = await ctx.newPage(); await next.goto(origin + '/scope/');
    await next.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
    assert.deepEqual(await next.evaluate(() => caches.keys()), [CACHE_NAME]);
    const css = await next.evaluate(async k => (await (await caches.open(k)).match('/static/style.css')).text(), CACHE_NAME);
    assert.equal(css, fs.readFileSync(path.join(root, 'style.css'), 'utf8'));
    console.log('PWA: offener Altclient bleibt kontrolliert, neue Generation wartet; nach Schließen nur aktuelle Shell mit exakter CSS.');
  } finally { if (browser) await browser.close(); await new Promise(ok => server.close(ok)); }
})().catch(err => { console.error(err); process.exitCode = 1; });

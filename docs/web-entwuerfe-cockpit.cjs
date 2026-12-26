'use strict';
// Statischer Entwurf mit lokalen Originaldateien, ohne Anwendung oder Server.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const url = 'file:///docs/web-entwuerfe-cockpit.html';
const scenes = { charging: '6,76', paused: '0,00', missing: '—', blocked: '6,76' };
const tabs = ['Übersicht', 'Diagramme', 'Diagnose', 'Settings'];

async function checkDesign(browser, design, width, height, colorScheme) {
  const mobile = width < 1000;
  const page = await browser.newPage({
    viewport: { width, height }, colorScheme, isMobile: mobile, hasTouch: mobile,
    offline: true, serviceWorkers: 'block'
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  const activate = locator => mobile ? locator.tap() : locator.click();
  const text = async (selector, expected) => {
    const element = page.locator(selector);
    assert(await element.isVisible(), `${selector} nicht sichtbar`);
    assert.equal((await element.innerText()).trim(), expected, selector);
  };
  const scenario = page.locator('select#scenario');
  let step = 'Laden';
  try {
    page.on('pageerror', error => errors.push(error.message));
    page.on('worker', () => errors.push('Web Worker gestartet'));
    await page.context().route(/^https?:/i, route => {
      errors.push('HTTP-Anfrage blockiert');
      return route.abort();
    });
    await page.goto(url);
    await page.locator('select#design').selectOption(design);
    for (const [state, power] of Object.entries(scenes)) {
      step = state;
      await scenario.selectOption(state);
      await text('#power', power);
      assert.equal(await page.locator('#stop').isDisabled(), state === 'blocked', '#stop');
      for (const id of ['#apply', '#start']) {
        assert.equal(await page.locator(id).isDisabled(), state === 'blocked' || state === 'missing', id);
      }
      const logo = page.locator('img#logo');
      assert(await logo.isVisible(), 'Logo nicht sichtbar');
      assert(await logo.evaluate(img => img.currentSrc === new URL('../rasppi/weboverlay/static/icon.svg', document.URL).href
        && img.complete && img.naturalWidth > 0), 'Original-Icon nicht geladen');
      await page.locator('img:visible').evaluateAll(images => Promise.all(images.map(img => img.decode())));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Horizontaler Überlauf');
      assert.equal(await page.evaluate(() => scrollY), 0, 'Ansicht gescrollt');
      const name = [design, state, width, colorScheme].join('-');
      await page.screenshot({ path: `/out/${name}.png`, fullPage: false, animations: 'disabled' });
      if (state === 'missing') {
        await activate(page.locator('#stop'));
        await text('#power', '—');
        await text('#notice', 'Stop bestätigt · Messung fehlt.');
      }
      assert.deepEqual(errors, []);
    }

    step = 'paused: Stromvorgabe';
    await scenario.selectOption('paused');
    await text('#limit', '10 A');
    await activate(page.locator('#increase'));
    await text('#limit', '10 A');
    await activate(page.locator('#apply'));
    await text('#limit', '11 A');
    for (const input of mobile ? ['Touch'] : ['Maus', 'Tastatur']) {
      for (const [id, power] of [['#start', '7,59'], ['#stop', '0,00']]) {
        step = `paused: ${input} ${id}`;
        const button = page.locator(id);
        if (input === 'Tastatur') await button.press('Enter');
        else await activate(button);
        await text('#power', power);
      }
    }

    const buttons = page.locator('nav button');
    for (const index of [0, 1, 2, 3, 0]) {
      step = `Navigation: ${tabs[index]}`;
      assert.equal(await buttons.count(), tabs.length);
      const button = buttons.nth(index);
      assert((await button.textContent()).includes(tabs[index]), tabs[index]);
      await activate(button);
      assert.equal(await button.getAttribute('aria-current'), 'page');
      assert.equal(await page.locator('nav button[aria-current="page"]').count(), 1);
    }
    await text('#power', '0,00');
    assert.deepEqual(errors, []);
  } catch (error) {
    console.error(`${design} ${width}x${height} ${colorScheme} – ${step}`, errors);
    throw error;
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [width, height] of [[1440, 900], [390, 844], [320, 740]]) {
      for (const colorScheme of ['light', 'dark']) {
        for (const design of ['dial', 'studio', 'pulse']) {
          await checkDesign(browser, design, width, height, colorScheme);
        }
      }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
// This fixed DNS alias exists only on the newly created internal Docker network.
const origin = 'http://c4-fixture:8080';
const inputs = require('/fixture-input.json');
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const posts = [];
    page.on('request', r => { if (r.method() === 'POST') posts.push(new URL(r.url()).pathname); });
    for (const [service, fields] of Object.entries(inputs)) {
      await page.goto(origin+'/einstellungen');
      const item = page.locator('#env-services details[data-service="'+service+'"]');
      await item.locator(':scope > summary').click();
      const keys = Object.keys(fields);
      const ready = () => page.waitForFunction(([s,k]) => {
        const selected = document.querySelector('#env-services details[data-selected]');
        return selected?.dataset.service === s && !document.getElementById('env-fields').disabled &&
          !!selected.querySelector('#env-key-'+k);
      }, [service, keys[0]]);
      await ready();
      for (const [key, {value}] of Object.entries(fields)) {
        const input = item.locator('#env-key-'+key);
        const group = input.locator('xpath=ancestor::details[contains(@class,"env-group")][1]');
        if (!await group.evaluate(el=>el.open)) await group.locator(':scope > summary').click();
        assert(await input.isEnabled(), service+'/'+key);
        if (await input.evaluate(e=>e.tagName === 'SELECT')) await input.selectOption(value);
        else await input.fill(value);
      }
      await item.locator('#env-create').check();
      const saved = page.waitForResponse(r => r.url() === origin+'/api/settings-env' && r.request().method()==='POST');
      await item.locator('#env-save').click();
      const response = await saved;
      assert.equal(response.status(), 200, service+' save status');
      const body = await response.json();
      assert.equal(body.snapshot.status, 'ok');
      const reload = page.waitForResponse(r=>r.url()===origin+'/api/settings-env?service='+service);
      await item.locator('#env-reload').click();
      const read = await (await reload).json();
      assert.equal(read.snapshot.revision, body.snapshot.revision);
      await page.waitForFunction(()=>document.getElementById('env-status').textContent === 'Konfiguration geladen.');
      await ready();
      for (const [key, {value, secret}] of Object.entries(fields)) {
        const entry = read.snapshot.entries[key];
        assert(entry.present && !entry.readonly);
        if (secret) {
          assert(!Object.hasOwn(entry,'value') && !Object.hasOwn(body.snapshot.entries[key],'value'));
          assert.equal(await item.locator('#env-key-'+key).inputValue(), '');
        } else {
          assert.equal(entry.value, value, service+'/'+key);
          assert.equal(await item.locator('#env-key-'+key).inputValue(), value, service+'/'+key+' UI');
        }
      }
      console.log(service+': '+keys.length+' Eingaben, HTTP-Speicherung und erneutes Lesen bestätigt');
    }
    assert.deepEqual(posts, Array(4).fill('/api/settings-env'));
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });

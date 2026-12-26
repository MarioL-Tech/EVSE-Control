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

    // Non-env settings use their real PHP endpoints/storage too. Keep this a
    // rules draft only: saving must never select or activate an automation mode.
    await page.goto(origin+'/einstellungen');
    await page.waitForFunction(() => !document.getElementById('charging-fields').disabled);
    for (const summary of await page.locator('details.charging-profile > summary').all()) await summary.click();
    const values = {
      'charging-installation-phases': '2',
      'charging-installation-meter_includes_wallbox': 'false',
      'charging-manual-current_ma': '8.5',
      'charging-pv-max_import_w': '250', 'charging-pv-max_current_ma': '10',
      'charging-pv-adjust_seconds': '20', 'charging-pv-pause_seconds': '45',
      'charging-pv-resume_seconds': '90',
      'charging-custom-pv_enabled': 'true',
      'charging-custom-max_import_w': '300', 'charging-custom-max_current_ma': '9.5',
      'charging-custom-adjust_seconds': '30', 'charging-custom-pause_seconds': '60',
      'charging-custom-resume_seconds': '120',
      'charging-custom-use_schedule': 'true', 'charging-custom-outside_window': 'pause'
    };
    for (const [id, value] of Object.entries(values)) {
      const field = page.locator('#'+id);
      if (await field.evaluate(el => el.tagName === 'SELECT')) await field.selectOption(value);
      else await field.fill(value);
    }
    await page.locator('#charging-day-1').check();
    await page.locator('#charging-day-5').check();
    await page.locator('#charging-add-window').click();
    await page.locator('.charging-window').last().locator('[data-time="from"]').fill('07:30');
    await page.locator('.charging-window').last().locator('[data-time="to"]').fill('09:00');
    await page.locator('#charging-add-window').click();
    await page.locator('.charging-window').last().locator('[data-time="from"]').fill('22:00');
    await page.locator('.charging-window').last().locator('[data-time="to"]').fill('06:00');
    assert.equal(await page.locator('#charging-status').innerText(), 'Ungespeichert.');
    // Exercise the unsaved two-phase draft against the real settings UI.
    // The meter excludes the Wallbox: (250 + 3430) / (2 * 230) = 8 A.
    await page.locator('#preview-source').selectOption('synthetic');
    for (const [field, value] of Object.entries({installation:'16',hardware:'32',voltage:'230',grid:'-3430'}))
      await page.locator('#preview-' + field).fill(value);
    await page.waitForFunction(() => document.getElementById('preview-target').textContent === '8 A');
    assert(await page.locator('#preview-wallbox').isDisabled());
    assert(await page.locator('#preview-countdown').isVisible());
    assert.deepEqual(posts, Array(4).fill('/api/settings-env'));
    const profileSave = page.waitForResponse(r => r.url() === origin+'/api/charging-settings' && r.request().method()==='POST');
    await page.locator('#charging-save').click();
    const profileResponse = await profileSave;
    assert.equal(profileResponse.status(), 200);
    const savedProfile = await profileResponse.json();
    assert.equal(savedProfile.status, 'ok');
    assert.equal(savedProfile.automation_available, false);
    assert.equal(savedProfile.config.manual.current_ma, 8500);
    assert.equal(savedProfile.config.installation.phases, 2);
    assert.equal(savedProfile.config.custom.windows.length, 2);
    await page.waitForFunction(() => document.getElementById('charging-status').textContent === 'Gespeichert.');
    assert.equal(await page.locator('#preview-source').inputValue(), 'off');
    assert(await page.locator('#preview-results').isHidden());
    const profileReload = page.waitForResponse(r => r.url() === origin+'/api/charging-settings' && r.request().method()==='GET');
    await page.locator('#charging-reload').click();
    const reloadedProfile = await (await profileReload).json();
    assert.equal(reloadedProfile.revision, savedProfile.revision);
    assert.deepEqual(reloadedProfile.config, savedProfile.config);
    for (const [id, value] of Object.entries(values)) {
      const expected = id.endsWith('current_ma') ? String(Number(value)) : value;
      assert.equal(await page.locator('#'+id).inputValue(), expected, id+' after profile reload');
    }
    assert.equal(await page.locator('.charging-window').count(), 2);
    assert.deepEqual(await page.locator('#charging-day-1, #charging-day-5').evaluateAll(es => es.map(e => e.checked)), [true, true]);

    // Display preference is local to this browser, not a PHP/Env setting.
    const theme = page.locator('#theme-toggle');
    await page.waitForFunction(() => !document.getElementById('theme-toggle').disabled);
    await theme.setChecked(true);
    assert.equal(await page.evaluate(() => localStorage.getItem('evse-theme-v1')), 'dark');
    await page.reload();
    await page.waitForFunction(() => !document.getElementById('theme-toggle').disabled);
    assert.equal(await page.locator('#theme-toggle').isChecked(), true);
    assert.equal(await page.evaluate(() => localStorage.getItem('evse-theme-v1')), 'dark');

    assert.deepEqual(posts, [...Array(4).fill('/api/settings-env'), '/api/charging-settings']);
    console.log('Nicht-Env: Regelprofile über PHP gespeichert und wieder gelesen; Theme blieb nach Reload erhalten, kein Steuer-POST.');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });

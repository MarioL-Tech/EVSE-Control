'use strict';
// Capture the checked-out product UI using the same four cases as the boards.
// Only synthetic HTTP replies. Never forward a request, even on an unknown path.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const origin = 'http://127.0.0.1:8080';
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1440,390]) for (const colorScheme of ['light','dark']) {
      const page = await browser.newPage({viewport:{width,height:980},colorScheme,serviceWorkers:'block'});
      page.setDefaultTimeout(6000);
      // Intercepted LAN on an isolated Docker network, not an offline page.
      await page.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => true }));
      let state, attempts = 0;
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', route => {
        const req = route.request(), path = new URL(req.url()).pathname;
        const send = json => route.fulfill({ json });
        if (req.method() !== 'GET') {
          attempts++;
          assert.equal(path, '/api/wallbox-control');
          assert.equal(state, 'fehler');
          assert.deepEqual(req.postDataJSON(), {operation:'set_current',current_ma:10000});
          return send({ status:'outcome_unknown',csrf:null,command_sent:true,command:null,inspection:null });
        }
        if (path === '/') return route.fulfill({ path:'/static/index.html',contentType:'text/html' });
        if (/^\/static\/[\w.-]+\.(js|css|svg|png)$/.test(path)) return route.fulfill({path});
        const failed = state === 'fehler', live = state !== 'fehlt', paused = state === 'pause';
        const now = new Date().toISOString();
        const api = { schema_version:1,read_only:true,status:live?'live':'stale',reason:live?'Messung':'Messwerte fehlen',
          age_seconds:live?0:60,fresh_for_seconds:live?10:0 };
        if (path === '/api/state') return send({...api, broker_connected:true, availability:'online',timestamp:now,
          last_success_at:now,error:null,values:live?{charging:!paused, plugged_in:true,below_commanded_current:false,
            error_code:0,socket_lock_state:273,charging_state_raw:paused?256:1024,charging_state:paused?1:4,current_limit_a:10,
            current_a:Array(3).fill(paused?0:9.8), voltage_v:[230,230,230],active_power_w:paused?0:6760,session_energy_wh:12400}:null});
        if (path === '/api/smartmeter') return send({...api,power_w:live?(paused?-1380:-140):null,fetched_at:now});
        const id='a'.repeat(32), revision='c'.repeat(64), guard='b'.repeat(32);
        const activation={id,guard,mode:failed?'manual':'pv'};
        if (path === '/api/charging-settings') return send({schema_version:1,status:'ok',config:{manual:{current_ma:10000}}});
        if (path === '/api/charging-mode') return send({schema_version:1,status:'ok',csrf:revision,mode_revision:null,
          config_revision:revision,activation,required:[],automation_available:true,semantics:'activation_requested'});
        if (path === '/api/wallbox-control') return send({status:'ok',csrf:revision,command_sent:false,command:null,
          inspection:{schema_version:1,id,status:'ok',operation:'inspect',reason:'read_only_inspection',session:id,
            lease:id,fresh_for_seconds:8,read_only:true,minimum_ma:6000,software_max_ma:32000,hardware_max_ma:16000,
            installation_max_ma:16000,effective_max_ma:16000,firmware_raw:1,write:null,preparation:null,
            automation:{schema_version:1,guard,requested_mode:activation.mode,activation_id:id,config_revision:revision,
              state:failed?'manual':!live?'source_unavailable':paused?'pausing':'charging',plan:'ok',house:live?'ok':'invalid_response',
              decision:live && !failed?{budget_w:paused?1380:6900,max_import_w:0,target_ma:paused?0:10000,
                reason:paused?'budget':'current',remaining_ms:null,valid_for_ms:9000}:null}}});
        return send({status:'unavailable',csrf:null,command:null,inspection:null,command_sent:false});
      });
      for (state of ['laden','pause','fehlt','fehler']) {
        await page.goto(origin);
        await page.waitForFunction(() => !document.getElementById('control-stop').disabled);
        if (state === 'fehler') {
          await page.locator('#control-current').fill('10');
          await page.locator('#control-apply').click();
          await page.locator('#control-result').filter({ hasText:/unbekannt/i }).waitFor();
          assert(await page.locator('.page-header #control-result').isVisible());
          assert(await page.locator('#wallbox-control[data-uncertain]').evaluate(el =>
            getComputedStyle(el.querySelector('#control-start')).backgroundColor !==
            getComputedStyle(el.querySelector('a[href="/diagnose#read-limits"]')).backgroundColor));
        }
        await page.waitForFunction(expected => document.querySelector('#charging').textContent === expected,
          state==='fehlt'?'Unbekannt':state==='pause'?'Nein':'Ja');
        await page.waitForFunction(expected => document.querySelector('#grid-status').textContent === expected,
          state==='fehlt'?'Veraltet':'Live');
        await page.waitForFunction(() => document.getElementById('control-draft').textContent === '10 A');
        assert.equal(await page.locator('#grid-power').innerText(),
          state==='fehlt'?'—':state==='pause'?'-1,38 kW':'-0,14 kW');
        assert.equal(await page.locator('#grid-direction').innerText(), state==='fehlt'?'Unbekannt':'Einspeisung');
        assert.equal(await page.locator('.grid-path').getAttribute('data-flow'), state==='fehlt'?'':'export');
        assert.equal(await page.locator('.car-path').evaluate(el=>el.hasAttribute('data-flow')), ['laden','fehler'].includes(state));
        assert.equal(await page.locator('.brand-logo').getAttribute('src'), '/static/icon.svg');
        await page.emulateMedia({reducedMotion:'reduce'});
        assert(await page.locator('.paths i').evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el,'::before').animationName==='none')));
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.waitForFunction(expected => document.querySelector('#control-mode-'+expected).checked,
          state==='fehler'?'manual':'pv');
        if (state==='laden' || state==='pause') await page.locator('#regulation').waitFor();
        const brief = page.locator('#reg-brief');
        const showBrief = width === 390 && (state === 'laden' || state === 'pause');
        assert.equal(await brief.isVisible(), showBrief);
        if (showBrief) {
          assert.match(await brief.innerText(), state === 'pause' ? /Reglerziel: Pause.*Budget reicht nicht für 6 A/ : /Reglerziel: 10 A/);
          const box = await brief.boundingBox();
          assert(box.y >= 0 && box.y + box.height < (await page.locator('.sidebar nav').boundingBox()).y);
        }
        if (state==='pause') assert.match(await page.locator('#reg-delay').innerText(),/Budget reicht nicht für 6 A/);
        if (state==='fehler') {
          assert.equal(await page.locator('#wallbox-control').evaluate(el=>getComputedStyle(el).display),'block');
          await page.locator('#mode-shortcut').click();
          await page.waitForFunction(()=>document.querySelector('#control-heading').getBoundingClientRect().top <
            innerHeight - 80);
        }
        await page.evaluate(() => window.scrollTo(0,0));
        await page.screenshot({path:'/out/produkt-'+state+'-'+width+'-'+colorScheme+'.png',fullPage:true,animations:'disabled'});
      }
      assert.equal(attempts,1);
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode=1;});

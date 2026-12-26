'use strict';
// Disposable Docker stage only. No production endpoint, secrets, or serial device.
const assert = require('node:assert/strict');
const http = require('node:http');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');

const session = 'b'.repeat(32), lease = 'c'.repeat(32);
const diagnostics = { timeout_s: 65535, effective_ma: 7100, requested_ma: 8200,
  source: 'automation', acknowledged: false, age_s: 0 };
const string = text => { const b = Buffer.from(text); const n = Buffer.alloc(2); n.writeUInt16BE(b.length); return Buffer.concat([n, b]); };
const automation = { schema_version: 1, guard: 'a'.repeat(32), requested_mode: 'pv', activation_id: session,
  config_revision: 'c'.repeat(64), state: 'charging', plan: 'ok', house: 'ok' };
const displayPrefix = '6576736564656331';
function frame(type, body) {
  let n = body.length; const length = [];
  do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 128; length.push(b); } while (n);
  return Buffer.concat([Buffer.from([type, ...length]), body]);
}
function result(id, operation) {
  return { schema_version: 1, id, operation, status: operation === 'inspect' ? 'ok' : 'acknowledged',
    reason: operation === 'inspect' ? 'inspection_complete' : 'protocol_ack_only', session,
    lease: operation === 'inspect' ? lease : null, fresh_for_seconds: operation === 'inspect' ? 8 : 0,
    read_only: operation === 'inspect', minimum_ma: 6000, software_max_ma: 32000,
    hardware_max_ma: 32000, installation_max_ma: 16000, effective_max_ma: 16000, firmware_raw: 1,
    write: null, preparation: null };
}
(async () => {
  let mode = 'normal'; let commands = []; let subscriptions = []; const sockets = new Set();
  const broker = net.createServer(socket => {
    sockets.add(socket); socket.on('close', () => sockets.delete(socket)); socket.on('error', () => {});
    let pending = Buffer.alloc(0); let acked = new Set();
    socket.on('data', data => {
      pending = Buffer.concat([pending, data]);
      while (pending.length >= 2) {
        let n = 0, shift = 0, pos = 1, byte;
        do { if (pos >= pending.length) return; byte = pending[pos++]; n += (byte & 127) * 2 ** shift; shift += 7; } while (byte & 128);
        if (pending.length < pos + n) return;
        const type = pending[0], body = pending.subarray(pos, pos + n); pending = pending.subarray(pos + n);
        if ((type >> 4) === 1) socket.write(Buffer.from([0x20, 2, 0, 0]));
        if ((type >> 4) === 8) {
          const topic = body.subarray(4, 4 + body.readUInt16BE(2)).toString(); subscriptions.push(topic);
          if (mode !== 'no-suback') {
            acked.add(topic); socket.write(Buffer.from([0x90, 3, body[0], body[1], 0]));
          }
        }
        if ((type >> 4) === 3) {
          const size = body.readUInt16BE(0), topic = body.subarray(2, 2 + size).toString();
          const payload = body.subarray(2 + size).toString();
          commands.push({ type, topic, payload, socket });
          const [v, id, s, l, operation, ma] = payload.split('|');
          assert.equal(type, 0x30, 'only QoS0 non-retained'); assert.equal(v, 'v1'); assert.match(id, /^[a-f0-9]{32}$/);
          const replyTopic = `fixture/control/result/${id}`;
          assert(acked.has(replyTopic), 'matching SUBACK precedes publish');
          assert.equal(topic, 'fixture/control/request');
          if (operation === 'inspect' || operation === 'diagnose') { assert.equal(s, '-'); assert.equal(l, '-'); assert.equal(ma, '0'); }
          else { assert.equal(s, session); assert.equal(l, lease); }
          if (mode === 'disconnect-command' && operation !== 'inspect') { socket.destroy(); continue; }
          const r = result(id, operation);
          if (operation === 'inspect') {
            r.automation = { ...automation };
            if (id.startsWith(displayPrefix) || mode === 'unexpected-field') r.automation.decision = null;
          }
          if (operation === 'diagnose') {
            Object.assign(r, { status: 'ok', reason: 'read_only_inspection', read_only: true, diagnostics });
            if (mode === 'diagnosis-failed') Object.assign(r, { status: 'unavailable', reason: 'inspection_read_failed', diagnostics: null });
          }
          if (mode === 'invalid-result') r.firmware_raw = 'secret-marker';
          const response = frame(mode === 'retained' ? 0x31 : 0x30, Buffer.concat([string(replyTopic), Buffer.from(JSON.stringify(r))]));
          socket.write(response);
        }
        if ((type >> 4) === 12) socket.write(Buffer.from([0xd0, 0]));
      }
    });
  });
  await new Promise(resolve => broker.listen(0, '127.0.0.1', resolve));
  const probe = net.createServer(); await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
  const port = probe.address().port; await new Promise(resolve => probe.close(resolve));
  const origin = `http://127.0.0.1:${port}`, endpoint = `${origin}/api/wallbox-control`;
  const diagnosticEndpoint = `${origin}/api/wallbox-diagnostics`;
  const router = '/app/public/index.php';
  const child = spawn('php', ['-d', 'display_errors=0', '-S', `127.0.0.1:${port}`, router], {
    cwd: '/app', stdio: 'ignore', env: { ...process.env, WEB_CONTROL_ORIGIN: origin,
      SETTINGS_EDITOR_ORIGIN: 'http://wrong.invalid', MQTT_HOST: '127.0.0.1', MQTT_PORT: String(broker.address().port),
      MQTT_TOPIC_PREFIX: 'fixture', MQTT_USERNAME: '', MQTT_PASSWORD: '', MQTT_PASSWORD_FILE: '' }
  });
  const request = (options = {}) => fetch(endpoint, { signal: AbortSignal.timeout(15000), ...options });
  try {
    let ready = false;
    for (let i = 0; i < 100; i++) {
      try { const r = await fetch(endpoint, { method: 'OPTIONS' }); if (r.status === 405) { ready = true; break; } } catch (_) {}
      if (child.exitCode !== null) break;
      await delay(30);
    }
    assert(ready);
    const get = await request(); assert.equal(get.status, 200);
    assert.match(get.headers.get('cache-control'), /no-store/);
    const cookieHeader = get.headers.get('set-cookie');
    assert.match(cookieHeader, /HttpOnly/i); assert.match(cookieHeader, /SameSite=Strict/i);
    assert.match(cookieHeader, /path=\/api\/wallbox-control/i);
    const cookie = cookieHeader.split(';')[0], data = await get.json();
    assert.match(data.csrf, /^[a-f0-9]{64}$/); assert.equal(data.command_sent, false);
    assert.equal(data.command, null); assert.equal(data.inspection.read_only, true);
    assert.deepEqual(data.inspection.automation, automation, 'old tabs require the exact PV observation');
    assert(!data.inspection.id.startsWith(displayPrefix));
    for (const version of ['1', '2']) {
      const current = await (await request({ headers: { 'X-EVSE-Decision': version } })).json();
      assert.equal(current.inspection.id.startsWith(displayPrefix), version === '1');
      assert.deepEqual(current.inspection.automation, version === '1' ? { ...automation, decision: null } : automation);
    }
    mode = 'unexpected-field';
    assert.deepEqual((await (await request()).json()).inspection.automation, automation);
    mode = 'normal';
    const headers = { Cookie: cookie, Origin: origin, 'X-CSRF-Token': data.csrf, 'Content-Type': 'application/json' };
    const body = JSON.stringify({ operation: 'start', current_ma: 6000 });
    const post = (h = headers, b = body) => request({ method: 'POST', headers: h, body: b });
    let before = commands.length;
    const snapshot = await fetch(diagnosticEndpoint, { headers: { Origin: origin } });
    assert.equal(snapshot.status, 200); assert.equal(snapshot.headers.get('set-cookie'), null);
    assert.match(snapshot.headers.get('cache-control'), /no-store/);
    assert.deepEqual(await snapshot.json(), { status: 'ok', firmware_raw: 1, hardware_max_ma: 32000, ...diagnostics });
    assert.equal(commands.length, before + 1);
    assert.match(commands.at(-1).payload, /^v1\|[a-f0-9]{32}\|-\|-\|diagnose\|0$/);
    before = commands.length;
    for (const [options, code] of [[{ method: 'POST', headers, body }, 405], [{ method: 'HEAD' }, 405],
      [{ headers: { Origin: 'http://foreign.invalid' } }, 403], [{ headers: { 'Sec-Fetch-Site': 'cross-site' } }, 403]]) {
      const denied = await fetch(diagnosticEndpoint, options);
      assert.equal(denied.status, code); assert.equal(denied.headers.get('set-cookie'), null);
      if (code === 405) assert.equal(denied.headers.get('allow'), 'GET');
      if (options.method !== 'HEAD') assert.deepEqual(await denied.json(), { status: code === 405 ? 'invalid' : 'forbidden' });
    }
    assert.equal((await fetch(`${diagnosticEndpoint}?operation=inspect`)).status, 400);
    assert.equal(commands.length, before);
    mode = 'diagnosis-failed';
    const unavailable = await fetch(diagnosticEndpoint);
    assert.equal(unavailable.status, 503); assert.deepEqual(await unavailable.json(), { status: 'unavailable' });
    assert.equal(commands.length, before + 1);
    mode = 'normal'; before = commands.length;
    const response = await post({ ...headers, 'X-EVSE-Decision': '1' }); assert.equal(response.status, 200);
    const sent = await response.json(); assert.equal(sent.status, 'ok'); assert.equal(sent.command_sent, true);
    assert.equal(commands.length, before + 2); assert.equal(commands.at(-1).socket, commands.at(-2).socket);
    assert.notEqual(sent.command.id, sent.inspection.id);
    assert(!sent.inspection.id.startsWith(displayPrefix));
    assert.deepEqual(sent.inspection.automation, automation);
    before = commands.length;
    assert.equal((await post({ ...headers, Origin: 'http://foreign.invalid' })).status, 403);
    const noOrigin = { ...headers }; delete noOrigin.Origin;
    assert.equal((await post(noOrigin)).status, 403);
    assert.equal((await post({ ...headers, 'X-CSRF-Token': 'wrong' })).status, 403);
    assert.equal((await post({ ...headers, 'Sec-Fetch-Site': 'cross-site' })).status, 403);
    assert.equal((await post({ ...headers, 'Content-Type': 'text/plain' })).status, 415);
    for (const b of ['[]', '{}', '{"operation":"start","current_ma":6000.0}',
      '{"operation":"stop","current_ma":0,"lease":"browser"}',
      '{"operation":"stop","current_ma":0,"current_ma":0}', ' '.repeat(1025)]) {
      assert.equal((await post(headers, b)).status, 400);
    }
    assert.equal((await fetch(`${endpoint}?x=1`)).status, 400);
    assert.equal((await fetch(`${endpoint}?x=1`, { method: 'POST', headers, body })).status, 400);
    assert.equal((await request({ headers: { Origin: 'http://foreign.invalid' } })).status, 403);
    // Forwarding TCP does not rewrite HTTP Host, even for the same loopback IP.
    for (const host of ['foreign.invalid', `localhost:${port}`, `127.0.0.1:${port === 8081 ? 8082 : 8081}`]) {
      const denied = await new Promise((resolve, reject) => {
        const r = http.get(endpoint, { headers: { Host: host } }, res => { res.resume(); resolve(res); });
        r.on('error', reject);
      });
      assert.equal(denied.statusCode, 403);
      assert.equal(denied.headers['set-cookie'], undefined);
    }
    assert.equal(commands.length, before, 'invalid HTTP requests never contact control channel');
    const head = await request({ method: 'HEAD', headers: { Cookie: cookie } });
    assert.equal(head.status, 200); assert.equal(await head.text(), '');
    assert.equal(commands.length, before + 1, 'HEAD only inspects');
    mode = 'disconnect-command'; before = commands.length;
    const unknown = await post(); assert.equal(unknown.status, 504);
    assert.equal((await unknown.json()).command_sent, true);
    assert.equal(commands.length, before + 2, 'no reconnect or resend after possible publish');
    for (const failure of ['retained', 'invalid-result', 'no-suback']) {
      mode = failure; before = commands.length;
      const failed = await post(); assert.equal(failed.status, 503);
      const json = await failed.json(); assert.equal(json.command_sent, false); assert(json.csrf);
      assert.equal(commands.length - before, failure === 'no-suback' ? 0 : 1);
      assert(!JSON.stringify(json).includes('secret-marker'));
    }
    for (const socket of sockets) socket.destroy();
    await new Promise(resolve => broker.close(resolve));
    const offline = await request(); assert.equal(offline.status, 503);
    const offlineData = await offline.json(); assert(offlineData.csrf); assert.equal(offlineData.command_sent, false);
    assert.equal(new Set(subscriptions).size, subscriptions.length, 'unique result topic for every phase');
    console.log('Control HTTP and isolated MQTT checks passed (Docker only)');
  } finally {
    const done = new Promise(resolve => child.once('exit', resolve)); child.kill('SIGTERM');
    await Promise.race([done, delay(2000)]); if (child.exitCode === null) child.kill('SIGKILL');
    for (const socket of sockets) socket.destroy();
    if (broker.listening) await new Promise(resolve => broker.close(resolve));
  }
})().catch(() => { console.error('Control HTTP fixture failed'); process.exitCode = 1; });

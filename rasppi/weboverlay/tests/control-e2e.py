"""Disposable Docker-only HTTP -> PHP -> real broker -> C++ -> PTY integration.

No production networks, device mounts, credentials, database or external endpoints.
"""
import errno
import hashlib
import http.cookiejar
import json
import os
import pty
import select
import signal
import socket
import struct
import subprocess
import sys
import tempfile
import termios
import threading
import time
import urllib.error
import urllib.request


def check(ok, message):
    if not ok:
        raise AssertionError(message)


def port():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        return sock.getsockname()[1]


def wait(predicate, message, seconds=5):
    until = time.monotonic() + seconds
    while time.monotonic() < until:
        if predicate():
            return
        time.sleep(0.03)
    raise AssertionError(message)


def crc(data):
    value = 0xFFFF
    for byte in data:
        value ^= byte
        for _ in range(8):
            value = (value >> 1) ^ (0xA001 if value & 1 else 0)
    return struct.pack('<H', value)


class Simulator:
    def __init__(self, mode_test=False):
        self.master, self.slave = pty.openpty()
        self.original = termios.tcgetattr(self.slave)
        self.path = os.ttyname(self.slave)
        self.closed = threading.Event()
        self.lock = threading.Lock()
        self.frames, self.writes, self.errors = [], [], []
        self.mode_test = mode_test
        self.fixture_broker = None
        self.limit, self.state = 6000, 4 if mode_test else 1
        self.drop_ack = False
        self.thread = threading.Thread(target=self.serve, daemon=True)
        self.thread.start()

    def count(self):
        with self.lock:
            return len(self.writes)

    def serve(self):
        buffer = bytearray()
        custom_at = None
        try:
            while not self.closed.is_set():
                if not select.select([self.master], [], [], .05)[0]:
                    continue
                try:
                    buffer.extend(os.read(self.master, 256))
                except OSError as error:
                    if error.errno == errno.EIO:
                        continue
                    raise
                while len(buffer) >= 2:
                    function = buffer[1]
                    check(function in (3, 6, 16), 'Unexpected function')
                    if function == 16 and len(buffer) < 7:
                        break
                    size = 9 + buffer[6] if function == 16 else 8
                    check(size <= 32, 'Frame too large')
                    if len(buffer) < size:
                        break
                    frame = bytes(buffer[:size]); del buffer[:size]
                    check(frame[0] == 9 and crc(frame[:-2]) == frame[-2:], 'Bad request/slave CRC')
                    address, count = struct.unpack('>HH', frame[2:6])
                    self.frames.append((function, address, count))
                    if function == 3:
                        if (address, count) == (0x4004, 4):
                            words = [0, 0x0107, 0, 16000]
                        elif (address, count) == (0x4020, 1):
                            words = [60]
                        elif (address, count) == (0x4006, 2):
                            words = [0, 16000]
                        elif (address, count) == (0x400E, 2):
                            words = [0, self.limit]
                        elif (address, count) == (0x400C, 2):
                            words = [0, self.state << 8]
                        elif (address, count) == (0x4008, 24):
                            words = [0] * 24
                            words[5], words[7] = self.state << 8, self.limit
                            if self.mode_test:
                                # L1 measurement is independent of the effective limit.
                                words[9] = 4250 if self.state == 4 else 0
                                words[15], words[17], words[19] = 2300, 2300, 2300
                        else:
                            raise AssertionError('Unexpected read register range')
                        response = bytes([9, 3, len(words) * 2]) + struct.pack('>' + 'H' * len(words), *words)
                    else:
                        with self.lock:
                            self.writes.append(frame[:-2])
                        if function == 16:
                            check(address == 0x4100 and count == 2 and frame[6] == 4,
                                  'Current must use exact FC16 pair')
                            target = struct.unpack('>I', frame[7:11])[0]
                            if self.mode_test and target == 11000:
                                response = bytes([9, 0x90, 3])  # Illegal data value; did not apply.
                                os.write(self.master, response + crc(response))
                                continue
                            self.limit = target
                            if self.mode_test and target == 12000:
                                # Valid FC16 ACK but the effective limit is too high.
                                self.limit = 13000
                            if self.mode_test and target == 14000:
                                # Valid CRC, wrong echoed quantity: not a confirmation.
                                response = frame[:5] + bytes([1])
                                os.write(self.master, response + crc(response))
                                continue
                            if self.mode_test and target == 10000:
                                custom_at = time.monotonic()
                            if self.mode_test and target == 8000:
                                # PV was selected only after the browser read back 10 A.
                                # The preceding FC16 is a conservative lower bound for
                                # the start of the 12 s adjustment window, not a timer
                                # for taking HOUSE offline.
                                check(custom_at is not None and time.monotonic() - custom_at >= 12,
                                      'PV write before adjustment window elapsed')
                                # The station observed the actual PV setpoint. Remove
                                # HOUSE now; neither HTTP client controls this fault.
                                open('/tmp/mode-fixture-house-offline', 'x').close()
                            check(6000 <= self.limit <= 16000, 'Install/hardware limit exceeded')
                        else:
                            check(address == 0x4105 and count in (0, 1), 'Start/Stop address or value')
                            self.state = 4 if count == 0 else 1
                            if self.mode_test and count == 0 and self.limit == 15000:
                                # Last synthetic Start reached the station. Break the
                                # return path before any serial confirmation can arrive.
                                self.fixture_broker.kill()
                                self.fixture_broker.wait(timeout=2)
                                continue
                            if self.mode_test and count == 1:
                                stops = self.writes.count(frame[:-2])
                                if stops == 2:  # explicit manual Stop after the protective Stop
                                    os.unlink('/tmp/mode-fixture-house-offline')
                                self.drop_ack = stops == 3
                        if self.drop_ack:
                            self.drop_ack = False
                            continue  # Device applied it; client MUST NOT blindly resend.
                        response = frame[:6]
                    os.write(self.master, response + crc(response))
        except BaseException as error:
            self.errors.append(str(error))

    def close(self):
        self.closed.set(); self.thread.join(timeout=2)
        check(not self.thread.is_alive(), 'Simulator leaked')
        check(not self.errors, 'Simulator errors: ' + repr(self.errors))
        check(termios.tcgetattr(self.slave) == self.original, 'Serial ownership/settings not restored')
        os.close(self.master); os.close(self.slave)


def main():
    mode_test = sys.argv[1:] == ['--browser-modes']
    check(mode_test or len(sys.argv) == 1, 'Unknown fixture argument')
    web_port = 8080 if mode_test else port()
    mqtt_port = port()
    origin = f'http://127.0.0.1:{web_port}'
    tunnel = mode_test and os.environ.get('CONTROL_INPUT') == 'keyboard'
    browser_origin = 'http://192.0.2.1:18080' if tunnel else origin
    simulator = Simulator(mode_test)
    processes = []
    try:
        with tempfile.TemporaryDirectory(prefix='evse-control-test-') as root:
            config = root + '/broker.conf'
            with open(config, 'w') as file:
                file.write(f'listener {mqtt_port} 127.0.0.1\nallow_anonymous true\npersistence false\n')
            broker = subprocess.Popen(['mosquitto', '-c', config], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            processes.append(broker)
            if mode_test:
                simulator.fixture_broker = broker
            def broker_ready():
                try:
                    with socket.create_connection(('127.0.0.1', mqtt_port), timeout=.1):
                        return True
                except OSError:
                    return False
            wait(broker_ready, 'Broker startup')
            env = {**os.environ, 'MQTT_HOST': '127.0.0.1', 'MQTT_PORT': str(mqtt_port),
                   'MQTT_ENABLED': 'true', 'MQTT_TOPIC_PREFIX': 'evse/test',
                   'MQTT_CLIENT_ID': 'control-e2e-reader', 'MQTT_USERNAME': '',
                   'MQTT_PASSWORD': '', 'MQTT_PASSWORD_FILE': '',
                   'WALLBOX_INSTALLATION_MAX_MA': '16000', 'WALLBOX_AUTOMATION_WEB_URL': '',
                   'SETTINGS_EDITOR_ENABLED': '0', 'WEB_CONTROL_ORIGIN': browser_origin}
            router = '/app/public/index.php'
            if mode_test:
                root_settings = root + '/settings'
                os.makedirs(root_settings + '/weboverlay', mode=0o700)
                env.update(SETTINGS_EDITOR_ROOT=root_settings, SETTINGS_EDITOR_ENABLED='1',
                           SETTINGS_EDITOR_ORIGIN=browser_origin, WALLBOX_AUTOMATION_WEB_URL=origin)
                subprocess.run(['php', '/app/tests/mode-profile.php'], env=env, check=True, timeout=5)
                router = '/app/tests/mode-router.php'
                processes.append(subprocess.Popen(['php', '/app/php/worker.php'],
                    env={**env, 'MQTT_CLIENT_ID': 'mode-e2e-web-reader'}))
            reader_args = ['/usr/local/bin/evse-wallbox', '--device', simulator.path,
                           '--interval-ms', '200', '--timeout-ms', '100']
            reader = subprocess.Popen(reader_args, env=env,
                                      stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            processes.append(reader)
            # A waiting ESP inspection must not serialize the independent
            # plan/telemetry requests behind it, unlike a single-threaded CLI server.
            if mode_test:
                env['PHP_CLI_SERVER_WORKERS'] = '6'
            web = subprocess.Popen(['php', '-S', f'127.0.0.1:{web_port}', '-t', '/app/public', router],
                                   env=env, cwd='/app', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            processes.append(web)
            jar = http.cookiejar.CookieJar()
            client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar), urllib.request.ProxyHandler({}))
            def request(path='/api/wallbox-control', body=None, token=None):
                headers = {'Origin': browser_origin}
                if tunnel:  # Python readiness only; Chromium below sends its own unmodified headers.
                    headers['Host'] = '192.0.2.1:18080'
                if body is not None:
                    headers.update({'Content-Type': 'application/json', 'X-CSRF-Token': token})
                req = urllib.request.Request(origin + path, data=json.dumps(body).encode() if body is not None else None,
                                             headers=headers)
                try:
                    with client.open(req, timeout=15) as response:
                        return response.status, json.load(response)
                except urllib.error.HTTPError as error:
                    return error.code, json.load(error)
            def web_ready():
                try:
                    return request('/healthz')[0] == 200
                except OSError:
                    return False
            wait(web_ready, 'PHP startup')
            wait(lambda: len(simulator.frames) >= 3, 'Unchanged telemetry polls')
            check(simulator.count() == 0, 'Startup emitted write')
            code, initial = request()
            check(code == 200 and initial['status'] == 'ok', 'Read-only inspection failed: ' + repr(initial))
            check(initial['inspection']['hardware_max_ma'] == 16000, 'Hardware cap missing')
            check(initial['inspection']['installation_max_ma'] == 16000, 'Explicit synthetic installation cap missing')
            automation = initial['inspection']['automation']
            if mode_test:
                # The UI must see a real manual baseline before issuing a
                # fresh nonce; never prime the mode with an activation POST.
                def baseline():
                    a = (request()[1].get('inspection') or {}).get('automation') or {}
                    return (a.get('activation_id') == '0' * 32 and a.get('requested_mode') == 'manual'
                            and a.get('house') == a.get('plan') == 'ok')
                wait(baseline, 'Mode fixture baseline', seconds=15)
                check(simulator.count() == 0, 'Draft or baseline wrote to the PTY')
                open('/tmp/mode-fixture-ready', 'x').close()
                wait(lambda: os.path.exists('/tmp/mode-browser-done'), 'Browser did not finish', seconds=160)
                cur = lambda ma: bytes.fromhex('09104100000204') + struct.pack('>I', ma)
                stop, start = bytes.fromhex('090641050001'), bytes.fromhex('090641050000')
                with simulator.lock:
                    check(simulator.writes == [cur(10000), cur(8000), stop, stop, cur(12000),
                          cur(9000), cur(9000), start, cur(11000), stop, cur(14000), cur(15000), start],
                          'Unexpected PTY write or missing/retried command')
                check(broker.poll() == -signal.SIGKILL and simulator.state == 4,
                      'Missing broker interruption after applied Start')
                print('Browser: 13 exact PTY writes; excessive limit, lost/wrong ACK and broker loss after Start; no replay')
                return
            check(automation['plan'] == automation['house'] == 'disabled' and automation['activation_id'] is None,
                  'Empty reader URL must report disabled, not an active/staged automation')
            token = initial['csrf']
            check(simulator.count() == 0, 'GET emitted write')
            code, invalid = request(body={'operation': 'set_current', 'current_ma': 17000}, token=token)
            check(simulator.count() == 0, 'Over-installation request wrote')
            code, result = request(body={'operation': 'set_current', 'current_ma': 10000}, token=token)
            check(code == 200 and result['command']['write']['acknowledged'], 'Apply not acknowledged: ' + repr(result))
            check(simulator.count() == 1 and simulator.limit == 10000, 'Apply exact-once/value')
            code, result = request(body={'operation': 'start', 'current_ma': 10000}, token=token)
            command = result['command']
            check(code == 200 and command['preparation']['acknowledged'] and command['write']['acknowledged'],
                  'Start sequence failed: ' + repr(result))
            check(command['write']['charging_observed'] is True and simulator.count() == 3,
                  'Start must report both current preparation and observed charge')
            code, result = request(body={'operation': 'stop', 'current_ma': 0}, token=token)
            check(code == 200 and result['command']['write']['acknowledged'] and simulator.state == 1, 'Stop failed')
            check(simulator.count() == 4, 'Stop duplicate')
            simulator.drop_ack = True
            code, result = request(body={'operation': 'set_current', 'current_ma': 6000}, token=token)
            check(result['command']['write']['status'] == 'outcome_unknown', 'Lost ACK must remain unknown')
            check(simulator.limit == 6000 and simulator.count() == 5, 'Unknown commit was retried')
            code, recovered = request()
            check(code == 200 and recovered['status'] == 'ok', 'Explicit inspection recovery')
            check(simulator.count() == 5, 'Recovery GET resent command')
            # Replayed command ID/payload may only return a cached result, never
            # enqueue a second serial action, including after completion.
            inspect = recovered['inspection']
            duplicate_id = hashlib.sha256(b'control-dedupe-synthetic-only').hexdigest()[:32]
            duplicate = f'v1|{duplicate_id}|{inspect["session"]}|{inspect["lease"]}|stop|0'
            publish = ['mosquitto_pub', '-h', '127.0.0.1', '-p', str(mqtt_port),
                       '-t', 'evse/test/control/request', '-m', duplicate]
            subprocess.run(publish, check=True, capture_output=True, timeout=3)
            subprocess.run(publish, check=True, capture_output=True, timeout=3)
            wait(lambda: simulator.count() == 6, 'Duplicate command first execution')
            time.sleep(.3)
            subprocess.run(publish, check=True, capture_output=True, timeout=3)
            time.sleep(.3)
            check(simulator.count() == 6, 'Duplicate logical command repeated a write')
            # Combined stale-session + retained-delivery/restart evidence,
            # not an independent retained-bit proof with a valid unused lease.
            inspect = recovered['inspection']
            # MQTT 3.1.1 clears RETAIN for live subscription deliveries. Therefore
            # only reader-issued leases/current sessions authorize an action;
            # the retained-delivery bit additionally rejects stored replays.
            for retained, session in ((True, '0' * 32), (False, '0' * 32)):
                ident = hashlib.sha256(str((retained, session)).encode()).hexdigest()[:32]
                payload = f'v1|{ident}|{session}|{inspect["lease"]}|stop|0'
                args = ['mosquitto_pub', '-h', '127.0.0.1', '-p', str(mqtt_port),
                        '-t', 'evse/test/control/request', '-m', payload]
                if retained:
                    args.append('-r')
                subprocess.run(args, check=True, capture_output=True, timeout=3)
            time.sleep(.5)
            check(simulator.count() == 6, 'Retained/stale session accepted')
            check(reader.poll() is None and broker.poll() is None and web.poll() is None, 'Process unexpectedly exited')
            reader.send_signal(signal.SIGTERM); reader.wait(timeout=4)
            previous_frames = len(simulator.frames)
            reader = subprocess.Popen(reader_args, env={**env, 'WALLBOX_INSTALLATION_MAX_MA': ''},
                                      stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            processes.append(reader)
            wait(lambda: len(simulator.frames) >= previous_frames + 3, 'Reader restart polling')
            code, no_installation = request()
            check(code == 200 and no_installation['inspection']['installation_max_ma'] is None and
                  no_installation['inspection']['effective_max_ma'] is None, 'Missing cap must remain unknown')
            check(no_installation['inspection']['session'] != inspect['session'], 'Reader restart reused session')
            check(simulator.count() == 6, 'Retained/restart replay emitted write')
            code, no_start = request(body={'operation': 'start', 'current_ma': 6000}, token=token)
            check(simulator.count() == 6 and not no_start['command']['preparation']['attempted'],
                  'Missing cap permitted Start/current preparation')
            code, stop_without_cap = request(body={'operation': 'stop', 'current_ma': 0}, token=token)
            check(code == 200 and stop_without_cap['command']['write']['acknowledged'] and simulator.count() == 7,
                  'Stop must remain usable without an installation cap or feature unlock')
            print('HTTP -> PHP -> MQTT -> C++ -> PTY: inspect, limits, Apply/Start/Stop, unknown commit, recovery, duplicate/stale-session/restart rejection passed')
    finally:
        for process in reversed(processes):
            if process.poll() is None:
                process.send_signal(signal.SIGTERM)
                try:
                    process.wait(timeout=4)
                except subprocess.TimeoutExpired:
                    process.kill(); process.wait(timeout=2)
        simulator.close()


if __name__ == '__main__':
    main()

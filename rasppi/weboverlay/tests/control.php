<?php
declare(strict_types=1);

// Run only in the project's disposable Docker test stage, after vendor autoload.
require_once __DIR__ . '/../vendor/autoload.php';
require_once __DIR__ . '/../php/ControlHttp.php';
require_once __DIR__ . '/../php/ControlMqttTransport.php';

use EvseOverlay\ControlHttp;
use EvseOverlay\ControlMqttTransport;

$checks = 0;
function check(bool $ok): void {
    global $checks;
    ++$checks;
    if (!$ok) { throw new RuntimeException('Control validation check failed'); }
}
foreach (['start', 'set_current'] as $op) {
    foreach ([6000, 32000, 12345] as $ma) {
        check(ControlHttp::validateCommand(json_encode(['operation' => $op, 'current_ma' => $ma]))['current_ma'] === $ma);
    }
}
check(ControlHttp::validateCommand('{"operation":"stop","current_ma":0}')['operation'] === 'stop');
foreach (['{}', '[]', 'null', '{"operation":"stop","current_ma":6000}',
    '{"operation":"start","current_ma":5999}', '{"operation":"start","current_ma":32001}',
    '{"operation":"start","current_ma":6000.0}', '{"operation":"start","current_ma":"6000"}',
    '{"operation":"start","current_ma":true}', '{"operation":"inspect","current_ma":0}',
    '{"operation":"diagnose","current_ma":0}', '{"operation":"stop","current_ma":0,"lease":"x"}',
    '{"operation":"stop","operation":"start","current_ma":6000}',
    '{"operation":"stop","current_ma":0,"current_\u006da":0}', str_repeat(' ', 1025)] as $bad) {
    $rejected = false;
    try { ControlHttp::validateCommand($bad); } catch (Throwable) { $rejected = true; }
    check($rejected);
}
foreach (['http://localhost:8080', 'https://example.test', 'http://[::1]:8080'] as $origin) {
    check(ControlHttp::originParts($origin) !== null);
}
foreach (['', 'http://', 'http://x/', 'http://user@x', 'http://x?y', 'http://x#y',
    'ftp://x', "http://x\r\n", 'http://x:0', 'http://x:65536', 'http://x\\y'] as $origin) {
    check(ControlHttp::originParts($origin) === null);
}
$id = str_repeat('a', 32);
$r = (object) ['schema_version' => 1, 'id' => $id, 'operation' => 'inspect', 'status' => 'ok',
    'reason' => 'inspection_complete', 'session' => str_repeat('b', 32), 'lease' => str_repeat('c', 32),
    'fresh_for_seconds' => 8, 'read_only' => true, 'minimum_ma' => 6000, 'software_max_ma' => 32000,
    'hardware_max_ma' => null, 'installation_max_ma' => null, 'effective_max_ma' => null, 'firmware_raw' => null,
    'write' => null, 'preparation' => null];
$encode = static fn(object $v): string => json_encode($v, JSON_THROW_ON_ERROR | JSON_PRESERVE_ZERO_FRACTION);
check(ControlMqttTransport::validateResult($encode($r), $id, 'inspect') instanceof stdClass);
check(ControlMqttTransport::validateResult($encode($r), str_repeat('d', 32), 'inspect') === null);
foreach (['schema_version' => 2, 'id' => strtoupper($id), 'operation' => 'stop', 'session' => '-',
    'lease' => '-', 'fresh_for_seconds' => 7, 'read_only' => false, 'minimum_ma' => 0,
    'software_max_ma' => 64000, 'hardware_max_ma' => -1, 'installation_max_ma' => 6000.0,
    'effective_max_ma' => '6000', 'firmware_raw' => 4294967296, 'status' => 'raw-secret',
    'reason' => 'raw-secret', 'extra' => 'raw-secret'] as $key => $value) {
    $copy = clone $r; $copy->$key = $value;
    check(ControlMqttTransport::validateResult($encode($copy), $id, 'inspect') === null);
}
foreach (array_keys(get_object_vars($r)) as $key) {
    $copy = clone $r; unset($copy->$key);
    check(ControlMqttTransport::validateResult($encode($copy), $id, 'inspect') === null);
}
check(ControlMqttTransport::validateResult(str_repeat(' ', 4097), $id, 'inspect') === null);
check(ControlMqttTransport::validateResult(substr($encode($r), 0, -1) . ',"id":"' . $id . '"}', $id, 'inspect') === null);
$inspect = clone $r;
$r->operation = 'start'; $r->read_only = false; $r->lease = null; $r->fresh_for_seconds = 0;
$r->status = 'acknowledged'; $r->reason = 'protocol_ack_only';
$r->write = (object) ['status' => 'acknowledged', 'reason' => 'protocol_ack_only', 'attempted' => true,
    'acknowledged' => true, 'hardware_max_ma' => 32000, 'effective_current_ma' => 6000,
    'charging_state_raw' => 0, 'charging_observed' => false];
$r->preparation = clone $r->write;
check(ControlMqttTransport::validateResult($encode($r), $id, 'start')?->write->charging_observed === false);
foreach (['status' => 'payload', 'reason' => 'payload', 'attempted' => 1, 'acknowledged' => null,
    'hardware_max_ma' => -1, 'effective_current_ma' => '6000', 'charging_state_raw' => 1.5,
    'charging_observed' => 0, 'extra' => 'secret'] as $key => $value) {
    $copy = clone $r; $copy->write = clone $r->write; $copy->write->$key = $value;
    check(ControlMqttTransport::validateResult($encode($copy), $id, 'start') === null);
}
foreach (['attempted' => false, 'acknowledged' => false, 'status' => 'outcome_unknown'] as $key => $value) {
    $copy = clone $r; $copy->write = clone $r->write; $copy->write->$key = $value;
    check(ControlMqttTransport::validateResult($encode($copy), $id, 'start') === null);
}
$automatic = (object) ['schema_version' => 1, 'guard' => str_repeat('a', 32), 'requested_mode' => 'pv',
    'activation_id' => str_repeat('b', 32), 'config_revision' => str_repeat('c', 64), 'state' => 'frozen', 'plan' => 'ok', 'house' => 'clock_error'];
check(ControlMqttTransport::validAutomation(null));
check(ControlMqttTransport::validAutomation($automatic));
$with = clone $r; $with->automation = $automatic;
check(ControlMqttTransport::validateResult($encode($with), $id, 'start') instanceof stdClass);

$diagnose = clone $inspect;
$diagnose->operation = 'diagnose'; $diagnose->reason = 'read_only_inspection';
$diagnose->lease = null; $diagnose->fresh_for_seconds = 0;
$valid = static fn(object $reply): bool => ControlMqttTransport::validateResult($encode($reply), $id, 'diagnose') !== null;
check(!$valid($diagnose));
$diagnose->diagnostics = (object) ['timeout_s' => null, 'effective_ma' => null, 'requested_ma' => null,
    'source' => null, 'acknowledged' => null, 'age_s' => null];
check($valid($diagnose));
$diagnose->automation = $automatic;
$view = clone $inspect;
$view->id = ControlMqttTransport::inspectId(true);
check(preg_match('/\A6576736564656331[0-9a-f]{16}\z/', $view->id) === 1);
check($view->id !== ControlMqttTransport::inspectId(true));
$preflight = ControlMqttTransport::inspectId(false);
check(ControlMqttTransport::validId($preflight) && !str_starts_with($preflight, '6576736564656331'));
// Even readers predating automation echo the marked ID in a normal v1 result.
check(ControlMqttTransport::validateResult($encode($view), $view->id, 'inspect')?->lease === $inspect->lease);
$view->automation = clone $automatic;
$accept = static fn(object $v): bool => ControlMqttTransport::validateResult($encode($v), $v->id, $v->operation) !== null;
check($accept($view)); // Legacy automation without a decision.
$classic = clone $view;
$classic->id = $preflight;
check($accept($classic));
check(ControlMqttTransport::validateResult($encode($classic), $view->id, 'inspect') === null);
$a = $view->automation;
$a->decision = null;
check($accept($view));
$a->state = 'pausing'; $a->house = 'ok';
$d = (object) ['budget_w' => -1, 'max_import_w' => 0, 'target_ma' => 0, 'remaining_ms' => 3600000, 'valid_for_ms' => 10000];
$a->decision = $d;
check($accept($view));
foreach ([$with, $diagnose] as $other) {
    $copy = clone $other; $copy->automation = clone $a;
    check(!$accept($copy));
    $copy->automation->decision = null;
    check(!$accept($copy));
}
foreach ((array) $d as $field => $_) {
    $a->decision = clone $d;
    unset($a->decision->$field);
    check(!$accept($view));
}
foreach (['budget_w' => [null, 1.0, '-1', 9007199254740992], 'max_import_w' => [null, -1, 100001, false],
    'target_ma' => [null, -1, 5999, 32001, 6000.0], 'remaining_ms' => [0, -1, 3600001, '1'],
    'valid_for_ms' => [0, 10001, true, null], 'reason' => [null, true, 0, [], 'unknown', 'current', 'schedule'],
    'extra' => [null]] as $field => $values) {
    foreach ($values as $bad) {
        $a->decision = clone $d;
        $a->decision->$field = $bad;
        check(!$accept($view));
    }
}
$a->decision = $d;
$d->reason = 'budget';
check($accept($view));
$a->requested_mode = 'custom';
check($accept($view));
$d->reason = 'schedule';
check($accept($view)); // Closed window can coincide with insufficient budget.
$d->budget_w = $d->max_import_w = null;
check($accept($view));
$d->reason = 'budget';
check(!$accept($view)); // No PV feedback, no budget reason.
$d->budget_w = -1; $d->max_import_w = 0; $a->requested_mode = 'pv';
$d->remaining_ms = null;
check($accept($view)); // Already paused; no running timer.
$a->state = 'charging'; $d->target_ma = 6000; $d->budget_w = 4140; $d->valid_for_ms = 1;
check(!$accept($view)); // Positive targets cannot be budget pauses.
$d->reason = 'current';
check($accept($view));
$d->remaining_ms = 1;
check(!$accept($view));
$a->state = 'resuming';
check($accept($view));
$d->target_ma = 6001;
check(!$accept($view)); // The regulator produces whole amps only.
$d->target_ma = 32000; $d->budget_w = $d->max_import_w = null;
check(!$accept($view));
$a->requested_mode = 'custom'; $a->house = 'disabled';
check($accept($view));
$d->reason = 'schedule';
check(!$accept($view));
$d->reason = 'current';
foreach (['manual_override', 'manual', 'frozen', 'source_unavailable', 'awaiting_stop'] as $state) {
    $a->state = $state;
    check(!$accept($view));
}
$diagnose->hardware_max_ma = 4294967295; $diagnose->firmware_raw = 0;
$diagnose->diagnostics = (object) ['timeout_s' => 65535, 'effective_ma' => 4294967295, 'requested_ma' => 6000,
    'source' => 'manual', 'acknowledged' => false, 'age_s' => 0];
check($valid($diagnose));
check(ControlMqttTransport::validateResult(str_replace('"age_s":0', '"age_s":0,"age_s":1', $encode($diagnose)), $id, 'diagnose') === null);
foreach ([$inspect, $r] as $legacy) {
    $copy = clone $legacy; $copy->diagnostics = null;
    check(ControlMqttTransport::validateResult($encode($copy), $id, $legacy->operation) === null);
}
foreach (['diagnostics' => null, 'lease' => $inspect->lease, 'fresh_for_seconds' => 8, 'read_only' => false,
    'write' => $r->write, 'preparation' => $r->write, 'reason' => 'inspection_complete', 'status' => 'unavailable',
    'firmware_raw' => -1, 'hardware_max_ma' => 4294967296] as $field => $value) {
    $copy = clone $diagnose; $copy->$field = $value;
    check(!$valid($copy));
}
foreach ((array) $diagnose->diagnostics as $field => $_) {
    $copy = clone $diagnose; $copy->diagnostics = clone $diagnose->diagnostics;
    unset($copy->diagnostics->$field);
    check(!$valid($copy));
}
foreach (['timeout_s' => [-1, 65536, 1.0], 'effective_ma' => [-1, 4294967296, '0'],
    'requested_ma' => [null, 5999, 32001, 6000.0], 'source' => [null, 'unknown'], 'acknowledged' => [null, 0],
    'age_s' => [null, -1, 4294967296, false], 'extra' => [null]] as $field => $values) {
    foreach ($values as $value) {
        $copy = clone $diagnose; $copy->diagnostics = clone $diagnose->diagnostics;
        $copy->diagnostics->$field = $value;
        check(!$valid($copy));
    }
}
$diagnose->diagnostics = (object) ['timeout_s' => 0, 'effective_ma' => 0, 'requested_ma' => 32000,
    'source' => 'automation', 'acknowledged' => true, 'age_s' => 4294967295];
check($valid($diagnose));
$diagnose->status = 'unavailable'; $diagnose->reason = 'inspection_read_failed';
check(!$valid($diagnose));
$diagnose->diagnostics = null;
check($valid($diagnose));

foreach (['schema_version' => 2, 'guard' => '-', 'requested_mode' => 'other', 'activation_id' => 'bad',
    'config_revision' => '', 'state' => 'secret', 'plan' => 'unknown', 'house' => 'secret', 'extra' => true] as $field => $value) {
    $copy = clone $automatic; $copy->$field = $value;
    check(!ControlMqttTransport::validAutomation($copy));
}
echo "Control pure validation checks passed ($checks, Docker only)\n";

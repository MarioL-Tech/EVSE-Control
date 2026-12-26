<?php
declare(strict_types=1);

namespace EvseOverlay;

use PhpMqtt\Client\ConnectionSettings;

// BoundedMqttClient is a secondary class, not independently PSR-4 autoloadable.
require_once __DIR__ . '/MqttTransport.php';
require_once __DIR__ . '/StrictJson.php';
require_once __DIR__ . '/ControlHttp.php';

/** One HTTP exchange, one connection, no reconnect or command retransmission. */
final class ControlMqttTransport
{
    private const STATUSES = ['ok', 'busy', 'rejected', 'unavailable', 'disabled', 'invalid_request',
        'expired_not_sent', 'cancelled_not_sent', 'wrong_thread', 'not_connected',
        'preflight_failed_not_sent', 'preparation_required', 'recovery_required',
        'acknowledged', 'rejected_by_device', 'outcome_unknown'];
    private const REASONS = ['ok', 'inspection_complete', 'reader_unavailable', 'busy', 'queue_full',
        'lease_capacity', 'invalid_session', 'invalid_lease', 'deadline_elapsed', 'invalid_request',
        'writes_disabled', 'owner_thread_required', 'new_session_required', 'invalid_operation',
        'explicit_installation_limit_required', 'invalid_current', 'deadline_too_distant',
        'shutdown_requested', 'connected_context_required', 'unicast_rtu_context_required',
        'fresh_limit_ack_required', 'cancelled_after_ack', 'deadline_after_ack',
        'timeout_configuration_failed', 'observation_read_failed', 'invalid_hardware_limit',
        'above_hardware_limit', 'active_wallbox_fault', 'charging_state_unknown',
        'effective_limit_above_request', 'write_outcome_unknown', 'device_exception',
        'protocol_ack_only', 'session_changed', 'inspection_failed', 'serial_unavailable',
        'inspection_read_failed', 'hardware_read_failed', 'modbus_unavailable',
        'read_only_inspection', 'fresh_inspection_required'];

    public function __construct(private readonly Config $config) {}

    /** Only display inspections request decisions. Legacy readers echo the ID unchanged. */
    public static function inspectId(bool $observe): string
    {
        $prefix = '6576736564656331'; // "evsedec1"; see control_channel.cpp
        if ($observe) return $prefix . bin2hex(random_bytes(8));
        $id = bin2hex(random_bytes(16));
        // Keep command preflight (including Stop) on the classic reply shape.
        if (str_starts_with($id, $prefix)) $id[0] = '0';
        return $id;
    }

    public static function validId(mixed $id): bool
    {
        return is_string($id) && preg_match('/\A[0-9a-f]{32}\z/D', $id) === 1;
    }

    private static function keys(\stdClass $value, array $keys): bool
    {
        $actual = array_keys(get_object_vars($value));
        sort($actual); sort($keys);
        return $actual === $keys;
    }

    private static function uint(mixed $value): bool
    {
        return $value === null || (is_int($value) && $value >= 0 && $value <= 4294967295);
    }

    private static function labels(\stdClass $value): bool
    {
        return in_array($value->status, self::STATUSES, true) && in_array($value->reason, self::REASONS, true);
    }

    private static function validDecision(\stdClass $a): bool
    {
        $d = $a->decision ?? null;
        if ($d === null) return true;
        if (!$d instanceof \stdClass || !self::keys($d, ['budget_w', 'max_import_w', 'target_ma', 'remaining_ms', 'valid_for_ms',
            ...(property_exists($d, 'reason') ? ['reason'] : [])]) ||
            $a->requested_mode === 'manual' || $a->activation_id === null || $a->config_revision === null ||
            !in_array($a->plan, ['ok', 'transport_unavailable'], true) ||
            !is_int($d->valid_for_ms) || $d->valid_for_ms < 1 || $d->valid_for_ms > 10000 ||
            !is_int($d->target_ma) || $d->target_ma % 1000 !== 0 ||
            ($d->target_ma !== 0 && ($d->target_ma < 6000 || $d->target_ma > 32000))) return false;
        if ($d->budget_w === null) {
            if ($a->requested_mode !== 'custom' || $d->max_import_w !== null) return false;
        } elseif (!is_int($d->budget_w) || abs($d->budget_w) > 9007199254740991 ||
            !is_int($d->max_import_w) || $d->max_import_w < 0 || $d->max_import_w > 100000 ||
            !in_array($a->house, ['ok', 'transport_unavailable'], true)) return false;
        if (property_exists($d, 'reason') && !match ($d->reason) {
            'schedule' => $d->target_ma === 0 && $a->requested_mode === 'custom',
            'budget' => $d->target_ma === 0 && $d->budget_w !== null,
            'current' => $d->target_ma > 0,
            default => false,
        }) return false;
        $waiting = is_int($d->remaining_ms) && $d->remaining_ms >= 1 && $d->remaining_ms <= 3600000;
        return match ($a->state) {
            'pausing' => $d->target_ma === 0 && ($waiting || $d->remaining_ms === null),
            'resuming', 'adjusting' => $d->target_ma > 0 && $waiting,
            'charging', 'awaiting_start', 'vehicle_finished' => $d->target_ma > 0 && $d->remaining_ms === null,
            default => false,
        };
    }

    public static function validAutomation(mixed $a, bool $inspect = true): bool
    {
        if ($a === null) return true;
        return $a instanceof \stdClass && self::keys($a, ['schema_version', 'guard', 'requested_mode',
            'activation_id', 'config_revision', 'state', 'plan', 'house',
            ...($inspect && property_exists($a, 'decision') ? ['decision'] : [])]) && $a->schema_version === 1 &&
            self::validId($a->guard) && in_array($a->requested_mode, ['manual', 'pv', 'custom'], true) &&
            ($a->activation_id === null || self::validId($a->activation_id)) &&
            ($a->config_revision === null || is_string($a->config_revision) && preg_match('/\A[a-f0-9]{64}\z/D', $a->config_revision)) &&
            in_array($a->state, ['awaiting_activation', 'manual', 'manual_override', 'frozen', 'invalid_configuration',
                'source_unavailable', 'manual_handling', 'unplugged', 'adjusting', 'pausing', 'resuming',
                'awaiting_start', 'awaiting_stop', 'charging', 'vehicle_finished'], true) &&
            in_array($a->plan, ['waiting', 'ok', 'transport_unavailable', 'invalid_response', 'disabled', 'clock_error', 'invalid_base'], true) &&
            in_array($a->house, ['waiting', 'ok', 'transport_unavailable', 'invalid_response', 'disabled', 'clock_error', 'invalid_base'], true) &&
            self::validDecision($a);
    }

    private static function validDiagnostics(\stdClass $reply): bool
    {
        $d = $reply->diagnostics;
        if ($reply->status !== 'ok') {
            return $d === null && $reply->reason !== 'read_only_inspection' &&
                in_array($reply->status, ['busy', 'rejected', 'unavailable', 'expired_not_sent', 'cancelled_not_sent'], true);
        }
        if ($reply->reason !== 'read_only_inspection' || !$d instanceof \stdClass ||
            !self::keys($d, ['timeout_s', 'effective_ma', 'requested_ma', 'source', 'acknowledged', 'age_s']) ||
            !self::uint($d->timeout_s) || $d->timeout_s > 65535 || !self::uint($d->effective_ma)) { return false; }
        if ($d->requested_ma === null) {
            return $d->source === null && $d->acknowledged === null && $d->age_s === null;
        }
        return is_int($d->requested_ma) && $d->requested_ma >= 6000 && $d->requested_ma <= 32000 &&
            in_array($d->source, ['manual', 'automation'], true) && is_bool($d->acknowledged) &&
            $d->age_s !== null && self::uint($d->age_s);
    }

    /** Pure strict wire validator. Never returns raw/unrecognised result fields. */
    public static function validateResult(string $json, string $id, string $operation): ?\stdClass
    {
        try {
            if (strlen($json) > 4096 || !self::validId($id) ||
                !in_array($operation, ['inspect', 'diagnose', 'start', 'stop', 'set_current'], true)) { return null; }
            $readOnly = $operation === 'inspect' || $operation === 'diagnose';
            $r = StrictJson::decode($json);
            if (!$r instanceof \stdClass || !self::keys($r, ['schema_version', 'id', 'operation', 'status',
                'reason', 'session', 'lease', 'fresh_for_seconds', 'read_only', 'minimum_ma', 'software_max_ma',
                'hardware_max_ma', 'installation_max_ma', 'effective_max_ma', 'firmware_raw', 'write', 'preparation',
                ...(property_exists($r, 'automation') ? ['automation'] : []),
                ...($operation === 'diagnose' ? ['diagnostics'] : [])]) ||
                !self::validAutomation($r->automation ?? null, $operation === 'inspect') ||
                (isset($r->automation->decision) && ($r->status !== 'ok' || $r->lease === null)) ||
                $r->schema_version !== 1 || $r->id !== $id || $r->operation !== $operation ||
                !self::labels($r) || !self::validId($r->session) ||
                $r->read_only !== $readOnly || $r->minimum_ma !== 6000 || $r->software_max_ma !== 32000 ||
                ($operation === 'diagnose' && !self::validDiagnostics($r))) {
                return null;
            }
            if ($r->lease !== null) {
                if ($operation !== 'inspect' || !self::validId($r->lease) || $r->status !== 'ok' ||
                    $r->fresh_for_seconds !== 8) { return null; }
            } elseif ($r->fresh_for_seconds !== 0) { return null; }
            foreach (['hardware_max_ma', 'installation_max_ma', 'effective_max_ma', 'firmware_raw'] as $field) {
                if (!self::uint($r->$field)) { return null; }
            }
            foreach (['write', 'preparation'] as $field) {
                $w = $r->$field;
                if ($w === null) { continue; }
                if ($readOnly || !$w instanceof \stdClass ||
                    !self::keys($w, ['status', 'reason', 'attempted', 'acknowledged', 'hardware_max_ma',
                        'effective_current_ma', 'charging_state_raw', 'charging_observed']) ||
                    !self::labels($w) || !is_bool($w->attempted) || !is_bool($w->acknowledged) ||
                    ($w->acknowledged !== ($w->status === 'acknowledged')) ||
                    ($w->acknowledged && !$w->attempted) ||
                    (in_array($w->status, ['outcome_unknown', 'rejected_by_device'], true) && !$w->attempted) ||
                    ($w->charging_observed !== null && !is_bool($w->charging_observed))) { return null; }
                foreach (['hardware_max_ma', 'effective_current_ma', 'charging_state_raw'] as $n) {
                    if (!self::uint($w->$n)) { return null; }
                }
            }
            return $r;
        } catch (\Throwable) { return null; }
    }

    /** command=null is inspection only; command shape is revalidated at this boundary. */
    public function exchange(?array $command = null, bool $observe = false): array
    {
        return $this->run('inspect', $command, $observe && $command === null);
    }

    public function diagnose(): ?\stdClass
    {
        $result = $this->run('diagnose', null);
        $reply = $result['inspection'];
        return $result['status'] === 'ok' && $reply?->status === 'ok' ? $reply : null;
    }

    private function run(string $operation, ?array $command, bool $observe = false): array
    {
        $result = ['status' => 'unavailable', 'inspection' => null, 'command' => null, 'command_sent' => false];
        $client = null;
        try {
            if ($command !== null) { $command = ControlHttp::validateCommand(json_encode($command, JSON_THROW_ON_ERROR)); }
            $started = hrtime(true) / 1e9;
            // Reserve two seconds for the adapter's longest blocking socket read.
            $deadline = $started + 10;
            $id = $operation === 'inspect' ? self::inspectId($observe) : bin2hex(random_bytes(16));
            $topic = $this->config->prefix . '/control/result/' . $id;
            $acked = false; $reply = null; $published = false;
            $config = new Config($this->config->host, $this->config->port, $this->config->prefix,
                'evse-control-' . bin2hex(random_bytes(16)), $this->config->username, $this->config->password(),
                $this->config->staleSeconds);
            $client = new BoundedMqttClient($config,
                static function (string $name) use (&$topic, &$acked): void { if ($name === $topic) { $acked = true; } },
                static function (string $name, string $payload, bool $retained) use (&$topic, &$reply, &$id, &$operation, &$published): void {
                    if ($name === $topic && !$retained && $published && $reply === null) {
                        $reply = self::validateResult($payload, $id, $operation);
                    }
                });
            $settings = (new ConnectionSettings())->setKeepAliveInterval(15)->setConnectTimeout(2)
                ->setSocketTimeout(2)->setReconnectAutomatically(false);
            if ($config->username !== '') { $settings = $settings->setUsername($config->username)->setPassword($config->password()); }
            $client->connect($settings, true);
            $loopStarted = microtime(true);
            $wait = static function (callable $done, float $until) use ($client, $loopStarted, $deadline): void {
                while (!$done()) {
                    if (hrtime(true) / 1e9 >= min($until, $deadline)) { throw new \RuntimeException(); }
                    $client->checkFrameDeadline();
                    $client->loopOnce($loopStarted, false);
                    usleep(1000);
                }
                if (hrtime(true) / 1e9 >= min($until, $deadline)) { throw new \RuntimeException(); }
            };
            $send = function (string $session, string $lease, int $ma) use ($client, $wait, &$acked, &$reply,
                &$published, &$topic, &$id, &$operation, &$result): void {
                $acked = false; $reply = null; $published = false;
                $client->subscribe($topic, null, 0);
                $wait(static function () use (&$acked): bool { return $acked; }, hrtime(true) / 1e9 + 3);
                // Set before the publish call: partial/failed writes cannot prove non-delivery.
                $readOnly = $operation === 'inspect' || $operation === 'diagnose';
                if (!$readOnly) { $result['command_sent'] = true; }
                $published = true;
                $client->publish($this->config->prefix . '/control/request',
                    "v1|$id|$session|$lease|$operation|$ma", 0, false);
                $wait(static function () use (&$reply): bool { return $reply !== null; }, hrtime(true) / 1e9 + ($readOnly ? 3 : 8));
            };
            $send('-', '-', 0);
            // The browser charges the entire round trip against both timers.
            // Drop already expired evidence here too, without deducting twice.
            $decision = $reply->automation->decision ?? null;
            if ($decision !== null && ($command !== null || (hrtime(true) / 1e9 - $started) * 1000 >= $decision->valid_for_ms)) {
                $reply->automation->decision = null;
            }
            $result['inspection'] = $reply;
            if ($command !== null) {
                if ($reply->status !== 'ok' || !self::validId($reply->lease)) { return $result; }
                $session = $reply->session; $lease = $reply->lease;
                $id = bin2hex(random_bytes(16)); $operation = $command['operation'];
                $topic = $this->config->prefix . '/control/result/' . $id;
                $send($session, $lease, $command['current_ma']);
                $result['command'] = $reply;
            }
            $result['status'] = 'ok';
        } catch (\Throwable) {
            $result['status'] = $result['command_sent'] ? 'outcome_unknown' : 'unavailable';
        } finally {
            try { $client?->forceClose(); } catch (\Throwable) { /* Never mask delivery uncertainty. */ }
        }
        return $result;
    }
}

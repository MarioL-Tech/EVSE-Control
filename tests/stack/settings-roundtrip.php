<?php
declare(strict_types=1);

use EvseOverlay\EnvSettingsCatalog;

require '/src/rasppi/weboverlay/php/EnvSettingsCatalog.php';


// Only synthetic browser input. The real HTTP editor will perform the writes.
$manifest = [];
foreach (EnvSettingsCatalog::SERVICES as $service) {
    $changes = [];
    foreach (EnvSettingsCatalog::entries($service) as $key => $entry) {
        if ($entry['readonly']) continue;
        $value = match ($entry['type']) {
            'integer' => (string) min(max((int) $entry['min'] + 1, 2), (int) $entry['max']),
            'enum' => $entry['choices'][1] ?? $entry['choices'][0],
            'text' => 'fixture-' . strtolower($key),
            'identifier' => 'fixture_' . strtolower($key),
            'database' => 'fixture_db',
            'host', 'optional-host' => 'fixture.invalid',
            'ipv4' => '192.0.2.10',
            'device' => '/dev/ttyS9',
            'topic' => 'fixture/' . strtolower($key),
            'network' => 'fixture-net',
            'url' => $key === 'WALLBOX_AUTOMATION_WEB_URL' ? 'http://fixture-web:8080' : 'http://fixture-meter/value',
            default => throw new RuntimeException("Kein synthetischer Generator: $service/$key ({$entry['type']})"),
        };
        $changes[$key] = $value;
    }
    // Related constraints are deliberately valid and remain synthetic.
    if (isset($changes['MQTT_PASSWORD'])) $changes['MQTT_USERNAME'] = 'fixture-user';
    if (isset($changes['WALLBOX_INTERVAL_MS'], $changes['WALLBOX_TIMEOUT_MS'])) {
        $changes['WALLBOX_INTERVAL_MS'] = '2350';
        $changes['WALLBOX_TIMEOUT_MS'] = '735';
    }
    if (isset($changes['STORAGE_RETENTION_MINUTE_DAYS'])) {
        $changes['STORAGE_RETENTION_MINUTE_DAYS'] = '30';
        $changes['STORAGE_RETENTION_HOUR_DAYS'] = '365';
        $changes['STORAGE_RETENTION_DAY_DAYS'] = '3650';
    }
    if ($service === 'weboverlay') { $changes['WEB_PORT'] = '18080'; $changes['WEB_HTTPS_PORT'] = '18443'; }
    foreach ($changes as $key => $value) {
        $manifest[$service][$key] = ['value' => $value, 'secret' => EnvSettingsCatalog::entries($service)[$key]['secret']];
    }
}
echo json_encode($manifest, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);

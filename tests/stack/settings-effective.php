<?php
declare(strict_types=1);
// stdin is a purely synthetic Compose JSON; never print any environment value.
[$script,$service,$target,$phase] = $argv;
$entries = json_decode(file_get_contents('/fixture-input.json'), true, flags: JSON_THROW_ON_ERROR)[$service];
$model = json_decode(stream_get_contents(STDIN), true, flags: JSON_THROW_ON_ERROR);
$svc = $model['services'][$target];
foreach ($entries as $key => $meta) {
    $needed = match (true) {
        $key === 'HOUSE_MQTT_TOPIC_PREFIX' => 'legacy', // masked when HOUSE_HISTORY_SOURCE is set
        $service === 'weboverlay' && (str_starts_with($key,'HISTORY_DB_') || $key === 'DB_NETWORK') => 'history',
        default => 'base',
    };
    if ($needed !== $phase) continue;
    $actual = match ($key) {
        'UART_DEVICE','WALLBOX_DEVICE' => $svc['devices'][0]['source'],
        'DB_NETWORK' => $model['networks']['database']['name'],
        'DB_MIGRATION_USERNAME' => $model['services']['migrate']['environment']['DB_USERNAME'],
        'WEB_PORT' => $svc['ports'][0]['published'],
        'WEB_BIND_ADDRESS' => $svc['ports'][0]['host_ip'],
        'WEB_HTTPS_PORT' => $model['services']['https']['ports'][0]['published'],
        'WEB_TLS_HOST' => $model['services']['https']['environment']['EVSE_TLS_HOST'],
        'HOUSE_MQTT_TOPIC_PREFIX' => $svc['environment']['HOUSE_HISTORY_SOURCE'],
        default => $svc['environment'][$key] ?? null,
    };
    if ($actual === null || (string)$actual !== $meta['value']) throw new RuntimeException("Modell abweichend: $service/$phase/$key");
    echo "$service/$key\n";
}

<?php
declare(strict_types=1);
// Offline inventory check: reads only the checked-in catalogue, Markdown and
// the listed production Compose files. Never read a real .env or a secret.
use EvseOverlay\EnvSettingsCatalog;
$root = dirname(__DIR__, 2);
require "$root/rasppi/weboverlay/php/EnvSettingsCatalog.php";
$matrix = [];
foreach (file("$root/docs/settings-feldmatrix.md", FILE_IGNORE_NEW_LINES) as $line) {
    if (!preg_match('/^\| `(uart|wallbox|storage|weboverlay)`: ([^|]+) \| (Bearbeitbar|Geschützt|Write-only)/u', $line, $row)) continue;
    preg_match_all('/`([A-Z][A-Z_0-9]+)`/', $row[2], $vars);
    foreach ($vars[1] as $var) {
        if (isset($matrix[$row[1]][$var])) throw new RuntimeException("Doppelte Angabe: $row[1] $var");
        $matrix[$row[1]][$var] = $row[3];
    }
}
foreach (EnvSettingsCatalog::SERVICES as $service) {
    $files = ['compose.yaml'];
    if ($service !== 'uart') $files[] = 'compose.auth.yaml';
    if ($service === 'weboverlay') $files[] = 'compose.history.yaml';
    $dir = "$root/rasppi" . ($service === 'uart' ? '' : "/$service");
    $vars = [];
    foreach ($files as $file) {
        preg_match_all('/\$\{([A-Z][A-Z_0-9]*)/', file_get_contents("$dir/$file"), $refs);
        foreach ($refs[1] as $key) $vars[$key] = 'Geschützt'; // non-catalogued operator input
    }
    foreach (EnvSettingsCatalog::entries($service) as $key => $entry) {
        $vars[$key] = $entry['readonly'] ? 'Geschützt' : ($entry['secret'] ? 'Write-only' : 'Bearbeitbar');
    }
    $rows = $matrix[$service] ?? [];
    foreach (array_unique(array_merge(array_keys($vars), array_keys($rows))) as $key) {
        if (($rows[$key] ?? null) !== ($vars[$key] ?? null)) throw new RuntimeException("Matrix abweichend: $service/$key");
    }
    printf("%s: %d Einstufungen geprüft\n", $service, count($vars));
}

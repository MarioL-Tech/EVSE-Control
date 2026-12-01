<?php
declare(strict_types=1);
// Each CLI invocation represents a fresh request, including routes that exit.
$root = dirname(__DIR__);
$cases = [
    '/healthz' => [200, '{"status":"ok","read_only":true}', false],
    '/diagramme' => [200, file_get_contents($root . '/static/diagrams.html'), false],
    '/static/style.css' => [200, file_get_contents($root . '/static/style.css'), false],
    '/api/charging-plan' => [200, '{"schema_version":1,"status":"disabled"}', true],
];
$route = $argv[1] ?? '';
if (!isset($cases[$route])) exit(2);
[$code, $expected, $needsLoader] = $cases[$route];
putenv('SETTINGS_EDITOR_ENABLED=0'); // no store, device, DB or broker
$_SERVER['REQUEST_METHOD'] = 'GET';
$_SERVER['REQUEST_URI'] = $route;
http_response_code(200);
ob_start();
register_shutdown_function(static function () use ($root, $route, $code, $expected, $needsLoader) {
    $body = ob_get_clean();
    $loaded = in_array($root . '/vendor/autoload.php', get_included_files(), true);
    if ($loaded !== $needsLoader || http_response_code() !== $code || $body !== $expected) {
        fwrite(STDERR, "Router regression: $route (composer=" . (int)$loaded . ")\n");
        exit(1);
    }
    echo "Router: $route (composer=" . (int)$loaded . ")\n";
});
require $root . '/public/index.php';

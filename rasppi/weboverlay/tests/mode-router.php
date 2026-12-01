<?php
declare(strict_types=1);
// Only the external HOUSE measurement is simulated at the HTTP interface.
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $_SERVER['REQUEST_URI'] === '/api/smartmeter') {
    header('Content-Type: application/json'); header('Cache-Control: no-store');
    $now = new DateTimeImmutable('now', new DateTimeZone('UTC'));
    echo json_encode(['schema_version'=>1, 'read_only'=>true, 'status'=>'live', 'reason'=>'Fixture',
        'power_w'=>0, 'fetched_at'=>$now->format('Y-m-d\TH:i:s.u\Z'), 'age_seconds'=>0,
        'fresh_for_seconds'=>10], JSON_THROW_ON_ERROR);
    return;
}
require '/app/public/index.php';

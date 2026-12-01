<?php
declare(strict_types=1);
require_once __DIR__ . '/../php/ChargingSettings.php';
use EvseOverlay\ChargingSettings;
$cfg = ChargingSettings::defaults();
$cfg['manual']['current_ma'] = 9500; // whole-amp UI floors, never rounds the request upwards
$cfg['installation'] = ['phases' => 3, 'meter_includes_wallbox' => false];
$cfg['pv'] = ['max_import_w' => 10000, 'max_current_ma' => 8000,
    'adjust_seconds' => 0, 'pause_seconds' => 0, 'resume_seconds' => 0];
$cfg['custom'] = [...$cfg['pv'], 'max_current_ma' => 10000, 'pv_enabled' => false,
    'use_schedule' => false, 'weekdays' => [], 'windows' => [], 'outside_window' => 'pause'];
$r = (new ChargingSettings(getenv('SETTINGS_EDITOR_ROOT'), true))->operate(null, $cfg);
exit($r['status'] === 'ok' ? 0 : 1);

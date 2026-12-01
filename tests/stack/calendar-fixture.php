<?php
declare(strict_types=1);
// Emits only synthetic SQL on stdout; the generator has no DB connection.
require '/app/vendor/autoload.php';
require '/fixture/rows.php';
echo "INSERT INTO evse_history_state (source,algorithm_version,sample_cursor,sample_highwater,samples_done,events_done,updated_at,initialized,event_cursor_at,event_cursor_id,event_highwater_at,event_highwater_id) VALUES ('evse/wallbox',1,1,1,1,1,UTC_TIMESTAMP(6),1,'1000-01-01',UNHEX(REPEAT('00',16)),'1000-01-01',UNHEX(REPEAT('00',16)));\n";
foreach ([0, 5] as $i) {
    $start = strtotime("2024-06-02 12:00:00 UTC") + 60 * $i;
    $row = archiveFixture($start, 60, 2, $i === 0 ? 1729 : 2201);
    $time = $row['bucket_start'];
    $hex = bin2hex($row['data_json']);
    echo "INSERT INTO evse_history_buckets (source,resolution_seconds,bucket_start,data_json,updated_at) VALUES ('evse/wallbox',60,'$time',UNHEX('$hex'),UTC_TIMESTAMP(6));\n";
    $w = $i === 0 ? -251 : -401;
    echo "INSERT INTO evse_house_buckets (source,level,bucket_start,bucket_end,samples,valid_count,null_count,sum_w,min_w,max_w,first_w,last_w,first_at,last_at,coverage_ms,has_gap,complete) VALUES ('evse/house','minute','$time',DATE_ADD('$time',INTERVAL 1 MINUTE),1,1,0,$w,$w,$w,$w,$w,'$time','$time',0,1,1);\n";
}

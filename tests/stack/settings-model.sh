#!/usr/bin/env bash
# Offline Compose-model proof; no service start or device access. Argument is
# the local Web runtime image. Do not mount the checkout (it may contain secrets).
set -euo pipefail
[[ $# == 1 && -n $1 && $1 != -* ]]
image=$(docker image inspect --format '{{.Id}}' "$1")
cd "$(dirname "$0")/../.."
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
for f in docs/settings-feldmatrix.md tests/stack/settings-matrix.php rasppi/weboverlay/php/{EnvSettingsCatalog,EnvSettingsStore}.php \
  rasppi/compose.yaml rasppi/{wallbox,storage,weboverlay}/compose{,.auth}.yaml rasppi/weboverlay/compose.history.yaml; do
  install -D -m 0644 "$f" "$work/src/$f"
done
mkdir -m 0700 "$work/data" "$work/data/"{uart,wallbox,storage,weboverlay}
phpcli=(docker run --rm -i --network none --read-only --cap-drop ALL --user "$(id -u):$(id -g)" -v "$work/src:/src:ro" --entrypoint php)
"${phpcli[@]}" "$image" /src/tests/stack/settings-matrix.php
"${phpcli[@]}" -v "$work/data:/data" "$image" <<'PHP'
<?php
use EvseOverlay\EnvSettingsStore;
require '/src/rasppi/weboverlay/php/EnvSettingsCatalog.php';
require '/src/rasppi/weboverlay/php/EnvSettingsStore.php';
$store = new EnvSettingsStore('/data', true);
foreach (['uart'=>['ESP32_MQTT_CLIENT_ID','fixture-uart'], 'wallbox'=>['WALLBOX_TIMEOUT_MS','735'],
          'storage'=>['DB_TIMEOUT_SECONDS','7'], 'weboverlay'=>['WEB_STALE_SECONDS','17']] as $svc=>[$key,$value]) {
    $changes = [$key=>$value];
    if ($svc === 'storage') $changes['DB_HOST'] = 'fixture-db';
    $write = $store->update($svc, null, $changes, true);
    $reload = (new EnvSettingsStore('/data', true))->read($svc);
    if (($write['status'] ?? '') !== 'ok' || ($reload['entries'][$key]['value'] ?? null) !== $value ||
        $reload['revision'] !== $write['revision']) throw new RuntimeException("Save/Reload: $svc");
}
PHP
check() {
  local svc=$1 path=$2 target=$3 key=$4 expected=$5
  # Synthetic project copies have no default .env. Ignore ambient Compose
  # interpolation variables rather than letting them mask the saved values.
  env -i PATH="$PATH" HOME="$HOME" docker compose --env-file "$work/data/$svc/.env" -p c4-test \
    -f "$work/src/$path/compose.yaml" --profile '*' config --format json |
    "${phpcli[@]}" "$image" -r '
      $model=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);
      if (($model["services"][$argv[1]]["environment"][$argv[2]] ?? null) !== $argv[3]) exit(1);
    ' "$target" "$key" "$expected"
  printf 'Save → Reload → Compose-Modell: %s/%s\n' "$svc" "$key"
}
check uart rasppi uart-bridge ESP32_MQTT_CLIENT_ID fixture-uart
check wallbox rasppi/wallbox wallbox-reader WALLBOX_TIMEOUT_MS 735
check storage rasppi/storage storage DB_TIMEOUT_SECONDS 7
check weboverlay rasppi/weboverlay weboverlay WEB_STALE_SECONDS 17

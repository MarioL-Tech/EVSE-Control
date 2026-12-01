#!/usr/bin/env bash
# Four real HTTP form saves and fresh reads, then Compose config on those exact
# files. No service recreation, site settings, host port, device or Docker API
# in the web/browser container. Requires two local images from this checkout.
set -euo pipefail
[[ $# == 2 && -n $1 && -n $2 && $1 != -* && $2 != -* ]]
image=$(docker image inspect --format '{{.Id}}' "$1")
browser=$(docker image inspect --format '{{.Id}}' "$2")
cd "$(dirname "$0")/../.."
work=$(mktemp -d); net=; web=
cleanup() {
  [[ ! $web ]] || docker rm -f "$web" >/dev/null
  [[ ! $net ]] || docker network rm "$net" >/dev/null
  rm -rf -- "$work"
}
trap cleanup EXIT
for f in docs/settings-feldmatrix.md tests/stack/{settings-matrix.php,settings-roundtrip.php,settings-input-browser.cjs,settings-effective.php} rasppi/weboverlay/php/EnvSettingsCatalog.php \
  rasppi/compose.yaml rasppi/{wallbox,storage,weboverlay}/compose{,.auth}.yaml rasppi/weboverlay/compose.history.yaml; do
  install -D -m 0644 "$f" "$work/src/$f"
done
mkdir -m 0700 "$work/data" "$work/data/"{uart,wallbox,storage,weboverlay}
uid="$(id -u):$(id -g)"
phpcli=(docker run --rm -i --network none --read-only --cap-drop ALL --user "$uid" -v "$work/src:/src:ro" --entrypoint php)
"${phpcli[@]}" "$image" /src/tests/stack/settings-matrix.php
"${phpcli[@]}" "$image" /src/tests/stack/settings-roundtrip.php > "$work/inputs.json"
net=$(docker network create --internal "evse-c4-${work##*.}")
web=$(docker run -d --network "$net" --network-alias c4-fixture --read-only --cap-drop ALL --user "$uid" --tmpfs /tmp:mode=1777 \
  -v "$work/data:/run/evse-settings" -e SETTINGS_EDITOR_ENABLED=1 -e SETTINGS_EDITOR_ORIGIN=http://c4-fixture:8080 \
  --entrypoint php "$image" -S 0.0.0.0:8080 -t /app/public /app/public/index.php)
docker run --rm --network "$net" --cap-drop ALL -e NODE_PATH=/tests/node_modules \
  -v "$work/src/tests/stack/settings-input-browser.cjs:/tests/c4-browser.cjs:ro" \
  -v "$work/inputs.json:/fixture-input.json:ro" --entrypoint node "$browser" /tests/c4-browser.cjs
check() {
  local svc=$1 path=$2 target=$3 mode=$4
  local envs=() files=(-f "$work/src/$path/compose.yaml")
  if [[ $mode == legacy ]]; then envs+=(HOUSE_HISTORY_SOURCE=); fi
  if [[ $mode == history ]]; then files+=(-f "$work/src/$path/compose.history.yaml"); envs+=(HISTORY_DB_PASSWORD_HOST_FILE=./dummy-reader); fi
  env -i PATH="$PATH" HOME="$HOME" "${envs[@]}" docker compose --env-file "$work/data/$svc/.env" -p c4-test \
    "${files[@]}" --profile '*' config --format json |
    "${phpcli[@]}" -v "$work/inputs.json:/fixture-input.json:ro" "$image" /src/tests/stack/settings-effective.php "$svc" "$target" "$mode" >> "$work/verified"
}
check uart rasppi uart-bridge base
check wallbox rasppi/wallbox wallbox-reader base
check storage rasppi/storage storage base
check storage rasppi/storage storage legacy
check weboverlay rasppi/weboverlay weboverlay base
check weboverlay rasppi/weboverlay weboverlay legacy
check weboverlay rasppi/weboverlay weboverlay history
"${phpcli[@]}" "$image" -r 'foreach(json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR) as $s=>$keys) foreach ($keys as $k=>$_) echo "$s/$k\n";' < "$work/inputs.json" > "$work/expected"
diff -u <(LC_ALL=C sort "$work/expected") <(LC_ALL=C sort "$work/verified")
echo "Browser → PHP/Store → Reload → Compose: $(wc -l < "$work/verified") editierbare Felder geprüft."

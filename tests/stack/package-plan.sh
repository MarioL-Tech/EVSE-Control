#!/usr/bin/env bash
# CI delivery: emit a tar with the actual editable bin/.env, never an operator's
# working file. Use the reviewed Git blob (also gives canonical LF on Windows).
set -euo pipefail
root=$(cd "$(dirname "$0")/../.." && pwd -P)
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
umask 077
mkdir -p "$work/out/bin" "$work/fresh/bin"
git -C "$root" show HEAD:bin/stack-plan.example > "$work/out/bin/.env"
# The release plan cannot enable a site or select unknown overlays/profiles.
[[ $(awk 'NF && $1 !~ /^#/' "$work/out/bin/.env") == 'web base' ]]
tar --format=ustar --mtime=@0 --owner=0 --group=0 --numeric-owner \
  -cf "$work/plan.tar" -C "$work/out" bin/.env
[[ $(tar -tf "$work/plan.tar") == bin/.env ]]
tar -xkf "$work/plan.tar" -C "$work/fresh"
cmp "$work/out/bin/.env" "$work/fresh/bin/.env"
[[ -w $work/fresh/bin/.env && $(stat -c %a "$work/fresh/bin/.env") == 600 ]]
printf 'ready yes\nweb history\n' > "$work/fresh/bin/.env"
if tar -xkf "$work/plan.tar" -C "$work/fresh" 2>/dev/null; then exit 1; fi
printf 'ready yes\nweb history\n' | cmp - "$work/fresh/bin/.env"
cat "$work/plan.tar"

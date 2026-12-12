#!/usr/bin/env bash
# Publishes this checkout to Finito's Android app over the air through
# ota.finito.fit, or rolls a channel back to the bundle built into the APK
# (ota/0001, docs/releases.md). The server holds no key: eoas signs every
# update and rollback here with the private key of certs/certificate.pem.
#   EOO_TOKEN=<API token of Finito on ota.finito.fit> bun run ota publish|rollback production|edge [eoas flags, e.g. -m "<message>"]
# Needs eoas built from github.com/kaladivo/xprem (the npm one has no --private-key-path).
set -euo pipefail
cd "$(dirname "$0")/.."

usage="usage: bun run ota publish|rollback production|edge [eoas flags]"
command=${1:-}
channel=${2:-}
[[ $command == publish || $command == rollback ]] || { echo "$usage" >&2; exit 1; }
[[ $channel == production || $channel == edge ]] || { echo "$usage" >&2; exit 1; }
shift 2
: "${EOO_TOKEN:?set EOO_TOKEN to an API token of Finito on ota.finito.fit}"
key=${FINITO_OTA_PRIVATE_KEY:-$HOME/.config/finito-ota/private-key.pem}
[[ -r $key ]] || { echo "no private key at $key (FINITO_OTA_PRIVATE_KEY)" >&2; exit 1; }

# Each channel serves the branch of its name (the dashboard's Channels page).
flags=(--branch "$channel" --platform android --private-key-path "$key")
# Not eoas' default `dist`, which holds the PWA's export.
if [[ $command == publish ]]; then flags+=(--outputDir .expo/ota-dist); fi
exec eoas "$command" "${flags[@]}" "$@"

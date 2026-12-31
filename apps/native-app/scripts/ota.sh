#!/usr/bin/env bash
# Publishes this checkout to Finito's Android app over the air through
# ota.finito.fit, or rolls production back to the bundle built into the APK
# (ota/0002, docs/releases.md). The server holds no key: eoas signs every
# update and rollback here with the private key of certs/certificate.pem.
#   EOO_TOKEN=<API token of Finito on ota.finito.fit> bun run ota publish production|edge [eoas flags, e.g. -m "<message>"]
#   EOO_TOKEN=<...> bun run ota rollback production
# Needs eoas built from github.com/kaladivo/xprem (the npm one has no --private-key-path).
set -euo pipefail
cd "$(dirname "$0")/.."

usage="usage: bun run ota publish production|edge | rollback production [eoas flags]"
command=${1:-}
channel=${2:-}
[[ $command == publish || $command == rollback ]] || { echo "$usage" >&2; exit 1; }
[[ $channel == production || $channel == edge ]] || { echo "$usage" >&2; exit 1; }
shift 2
# The APK's bundle counts as production's: an edge device never launches it,
# and the directive would still date it after production's updates. Roll
# edge back by publishing an older commit to it.
if [[ $command == rollback && $channel == edge ]]; then
  echo "edge cannot roll back to the APK's bundle; publish an older commit to edge instead" >&2
  exit 1
fi
: "${EOO_TOKEN:?set EOO_TOKEN to an API token of Finito on ota.finito.fit}"
# The export inlines EXPO_PUBLIC_* from this shell, which the release build
# never sets: a stray one would ship its value to every phone, and
# EXPO_PUBLIC_PAYKY_E2E would even target a runtime no APK has.
# PAYKY_APP_VERSION would replace the version the app shows.
if stray=$(env | grep -oE '^(EXPO_PUBLIC_[A-Z0-9_]*|PAYKY_APP_VERSION)'); then
  echo "unset these first, the release build has none: $(echo $stray)" >&2
  exit 1
fi
# Production takes only what was reviewed and passes the checks (ota/0007).
# A rollback ships no code and must work in a hurry, so it skips both.
if [[ $command == publish && $channel == production ]]; then
  # eoas would offer to commit the changes, and publish that commit.
  if [[ -n $(git status --porcelain) ]]; then
    echo "production needs a clean tree; commit or stash your changes" >&2
    exit 1
  fi
  git fetch --quiet --prune origin \
    '+refs/heads/main:refs/remotes/origin/main' \
    '+refs/heads/hotfix/*:refs/remotes/origin/hotfix/*'
  if [[ -z $(git for-each-ref --contains HEAD refs/remotes/origin/main 'refs/remotes/origin/hotfix/*') ]]; then
    echo "production takes only a commit pushed to main or a hotfix/* branch" >&2
    exit 1
  fi
fi
# The runtime is the fingerprint of the installed native dependencies: stale
# node_modules would publish to a runtime no APK has, and nothing would say so.
(cd ../.. && bun install --frozen-lockfile)
key=${FINITO_OTA_PRIVATE_KEY:-$HOME/.config/finito-ota/private-key.pem}
[[ -r $key ]] || { echo "no private key at $key (FINITO_OTA_PRIVATE_KEY)" >&2; exit 1; }
# Here, since CI checks pull requests and release tags, not commits on main.
if [[ $command == publish && $channel == production ]]; then
  (cd ../.. && bun run check)
fi

# Each channel serves the branch of its name (the dashboard's Channels page).
# The server is Linky's ota.linky.fit, of which ota.finito.fit is a CNAME, and
# hands out upload URLs on its own host: eoas sends its token only to URLs on
# the server it was given, so an upload through ota.finito.fit is refused.
flags=(--branch "$channel" --platform android --private-key-path "$key" --serverUrl https://ota.linky.fit)
# Not eoas' default `dist`, which holds the PWA's export.
if [[ $command == publish ]]; then flags+=(--outputDir .expo/ota-dist); fi
exec eoas "$command" "${flags[@]}" "$@"

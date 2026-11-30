#!/usr/bin/env bash
# Remove build-only dependencies from a release that is not yet the live one.
# Run after migration/acceptance in a non-live release. Prisma and tsx are production
# dependencies, so explicit catalogue and migration commands remain available.
set -euo pipefail
release_dir=$(pwd -P)
[[ "$release_dir" == /srv/iceland-taxi/releases/* && "${release_dir#/srv/iceland-taxi/releases/}" != */* ]] || { echo 'Use an isolated release directory' >&2; exit 1; }
live=$(readlink -f /srv/iceland-taxi/current 2>/dev/null || true)
[[ "$release_dir" != "$live" ]] || { echo 'Cannot slim the live release' >&2; exit 1; }
env -i "PATH=$PATH" "HOME=$HOME" "TMPDIR=${TMPDIR:-/tmp}" \
  NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PUBLISH_OFFICIAL_CATALOGUE_ON_START=false ALLOW_DESTRUCTIVE_SEED=false \
  npm prune --omit=dev --ignore-scripts
# Fail before activation if operator tooling was unexpectedly removed.
[[ -f node_modules/prisma/build/index.js && -f node_modules/tsx/dist/cli.mjs && -f node_modules/typescript/lib/typescript.js ]] || { echo 'Required operator tools are missing' >&2; exit 1; }
rm -rf .next/cache node_modules/.cache
mkdir -p .next/cache
echo "Slimmed $release_dir"

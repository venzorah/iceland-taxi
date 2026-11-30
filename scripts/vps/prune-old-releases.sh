#!/usr/bin/env bash
# Explicit selection only. Modification times never identify rollback or pending builds.
# Example: --rollback production-PREVIOUS --candidate production-OLD [--apply]
set -euo pipefail
root=${RELEASE_ROOT:-/srv/iceland-taxi/releases}
current_link=${CURRENT_LINK:-/srv/iceland-taxi/current}
apply=false
rollback_name=''
candidates=()
while (( $# )); do
  case "$1" in
    --apply) apply=true; shift ;;
    --rollback) [[ $# -ge 2 ]] || { echo 'Missing rollback release name' >&2; exit 1; }; rollback_name=$2; shift 2 ;;
    --candidate) [[ $# -ge 2 ]] || { echo 'Missing candidate release name' >&2; exit 1; }; candidates+=("$2"); shift 2 ;;
    *) echo 'Use --rollback NAME and explicit --candidate NAME options; --apply is optional.' >&2; exit 1 ;;
  esac
done
canonical_dir() { (cd -- "$1" && pwd -P); }
[[ -d "$root" && -d "$current_link" ]] || { echo 'Release root or current link is missing' >&2; exit 1; }
root=$(canonical_dir "$root")
[[ "$root" != / ]] || { echo 'Unsafe release root' >&2; exit 1; }
current=$(canonical_dir "$current_link")
[[ "$(dirname -- "$current")" == "$root" ]] || { echo 'Live release must be a direct child of the release root' >&2; exit 1; }
validate_name() { [[ "$1" =~ ^[a-zA-Z0-9][a-zA-Z0-9._-]*$ ]]; }
validate_name "$rollback_name" || { echo 'Specify the actual previous release with --rollback NAME' >&2; exit 1; }
rollback=$(canonical_dir "$root/$rollback_name")
[[ "$(dirname -- "$rollback")" == "$root" && ! "$rollback" -ef "$current" && ! -L "$root/$rollback_name" ]] || { echo 'Invalid rollback release' >&2; exit 1; }
# Validate every target before deleting any target.
selected=()
for name in "${candidates[@]:-}"; do
  [[ -n "$name" ]] || continue
  validate_name "$name" || { echo 'Invalid candidate name' >&2; exit 1; }
  [[ -d "$root/$name" && ! -L "$root/$name" ]] || { echo 'Candidate must be an existing release directory, not a symlink' >&2; exit 1; }
  target=$(canonical_dir "$root/$name")
  [[ "$(dirname -- "$target")" == "$root" && ! "$target" -ef "$current" && ! "$target" -ef "$rollback" ]] || { echo 'Refusing a protected release' >&2; exit 1; }
  selected+=("$target")
done
for target in "${selected[@]:-}"; do
  [[ -n "$target" ]] || continue
  [[ "$(canonical_dir "$current_link")" == "$current" ]] || { echo 'Live release changed; review a fresh plan' >&2; exit 1; }
  if [[ "$apply" == true ]]; then
    rm -rf -- "$target"
    echo "Removed $target"
  else
    echo "Would remove $target"
  fi
done
echo "Keeping live release $current"
echo "Keeping explicit rollback release $rollback"
echo 'Every unselected release, including pending builds, is retained.'
[[ "$apply" == true ]] || echo 'Dry run only. Nothing deleted; review before adding --apply.'

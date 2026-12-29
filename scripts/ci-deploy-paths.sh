#!/usr/bin/env bash
# Classify changed paths for Firebase CD (mirrors .github/workflows/firebase-deploy.yml).
# Usage:
#   scripts/ci-deploy-paths.sh path1 path2 ...
#   git diff --name-only HEAD~1 | scripts/ci-deploy-paths.sh --stdin
# Output (stdout): workflow=skip|run  hosting=true|false  rules=true|false  only=<firebase --only arg>
set -euo pipefail

matches_any() {
  local path=$1
  shift
  local pat
  for pat in "$@"; do
  case "$pat" in
    '*') if [[ "$path" == * ]]; then return 0; fi ;;
    */**) local prefix="${pat%\*\*}"
      if [[ "$path" == "$prefix"* ]]; then return 0; fi
      ;;
    *) if [[ "$path" == "$pat" ]]; then return 0; fi ;;
  esac
  done
  return 1
}

WORKFLOW_PATTERNS=(
  'apps/web/**'
  'packages/core/**'
  'firestore.rules'
  'firebase.json'
  '.firebaserc'
  'package.json'
  'package-lock.json'
)

HOSTING_PATTERNS=(
  'apps/web/**'
  'packages/core/**'
  'firebase.json'
  '.firebaserc'
  'package.json'
  'package-lock.json'
)

RULES_PATTERNS=(
  'firestore.rules'
  'firebase.json'
)

paths=()
if [[ "${1:-}" == --stdin ]]; then
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ -z "$line" ]] && continue
    paths+=("$line")
  done
else
  paths=("$@")
fi

workflow=false
hosting=false
rules=false

for path in "${paths[@]}"; do
  if matches_any "$path" "${WORKFLOW_PATTERNS[@]}"; then workflow=true; fi
  if matches_any "$path" "${HOSTING_PATTERNS[@]}"; then hosting=true; fi
  if matches_any "$path" "${RULES_PATTERNS[@]}"; then rules=true; fi
done

only_parts=()
if $hosting; then only_parts+=('hosting'); fi
if $rules; then only_parts+=('firestore'); fi

only=''
if ((${#only_parts[@]} > 0)); then
  only=$(IFS=,; echo "${only_parts[*]}")
fi

if ! $workflow; then
  echo 'workflow=skip hosting=false rules=false only='
  exit 0
fi

echo "workflow=run hosting=$hosting rules=$rules only=$only"
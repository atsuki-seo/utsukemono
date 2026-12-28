#!/usr/bin/env bash
# Run a command with JAVA_HOME set when the repo fallback JRE exists.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
FALLBACK="$HOME/.local/jdk/jdk-21.0.13.1+2-jre"
if [[ -z "${JAVA_HOME:-}" ]] && [[ -x "$FALLBACK/bin/java" ]]; then
  export JAVA_HOME="$FALLBACK"
fi
export PATH="${JAVA_HOME:+$JAVA_HOME/bin:}$PATH"
cd "$ROOT"
exec "$@"
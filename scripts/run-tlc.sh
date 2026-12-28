#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FORMAL="$ROOT/formal"
JAR="$FORMAL/tla2tools.jar"
TLA_VERSION="${TLA2TOOLS_VERSION:-1.8.0}"

if [[ ! -f "$JAR" ]]; then
  echo "Downloading tla2tools.jar v${TLA_VERSION}..."
  curl -fsSL -o "$JAR" \
    "https://github.com/tlaplus/tlaplus/releases/download/v${TLA_VERSION}/tla2tools.jar"
fi

JAVA_BIN="${JAVA_HOME:+$JAVA_HOME/bin/}java"
if ! command -v "$JAVA_BIN" >/dev/null 2>&1; then
  FALLBACK="$HOME/.local/jdk/jdk-21.0.13.1+2-jre/bin/java"
  if [[ -x "$FALLBACK" ]]; then
    JAVA_BIN="$FALLBACK"
  else
    echo "java not found; set JAVA_HOME or install a JRE" >&2
    exit 1
  fi
fi

exec "$JAVA_BIN" -XX:+UseParallelGC -cp "$JAR" tlc2.TLC \
  -config "$FORMAL/GamePhase.cfg" \
  -workers auto \
  "$FORMAL/GamePhase.tla"
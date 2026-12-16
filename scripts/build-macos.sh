#!/usr/bin/env bash
# App e DMG para macOS. Uso: scripts/build-macos.sh [x86_64|aarch64|universal]. Requer Node, Rust e Xcode CLT.
set -euo pipefail; cd "$(dirname "$0")/.."
case "${1:-universal}" in x86_64|aarch64) T="$1-apple-darwin"; rustup target add "$T";; universal) T=universal-apple-darwin; rustup target add x86_64-apple-darwin aarch64-apple-darwin;; *) echo "unknown target"; exit 1;; esac
node scripts/prepare.mjs; node tests/smoke.mjs; node tests/rules.mjs
npx --yes @tauri-apps/cli@2 build --target "$T" --bundles app,dmg
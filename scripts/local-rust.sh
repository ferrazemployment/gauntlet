#!/bin/sh
set -eu
root=$(pwd)
test -f "$root/AGENTS.md" && test -f "$root/package.json" || exit 1
export RUSTUP_HOME="$root/.cache/rustup"
export CARGO_HOME="$root/.cache/cargo"
export CARGO_TARGET_DIR="$root/.cache/target"
export TMPDIR="$root/.cache/tmp"
export XDG_CACHE_HOME="$root/.cache/xdg"
export CLANG_MODULE_CACHE_PATH="$root/.cache/clang"
export PATH="$CARGO_HOME/bin:$PATH"
mkdir -p "$CARGO_HOME" "$RUSTUP_HOME" "$TMPDIR" "$CLANG_MODULE_CACHE_PATH"
exec "$@"

#!/bin/sh
set -eu
test "$(uname -sm)" = "Darwin arm64"
base=https://static.rust-lang.org/rustup/dist/aarch64-apple-darwin
curl -fSsL --proto '=https' "$base/rustup-init" -o .cache/rustup-init
curl -fSsL --proto '=https' "$base/rustup-init.sha256" -o .cache/rustup-init.sha256
(cd .cache && shasum -a 256 -c rustup-init.sha256)
chmod u+x .cache/rustup-init
.cache/rustup-init -y --no-modify-path --profile minimal --default-toolchain stable
rustc -V
cargo -V

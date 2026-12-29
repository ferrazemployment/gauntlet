#!/bin/sh
set -eu
app=".cache/target/release/bundle/macos/Manopla.app"
test -x "$app/Contents/MacOS/manopla"
codesign --force --sign - --timestamp=none "$app"
codesign --verify --deep --strict --verbose=2 "$app"
mkdir -p dist
ditto "$app" dist/Manopla.app
codesign --verify --deep --strict --verbose=2 dist/Manopla.app

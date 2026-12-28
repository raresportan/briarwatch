#!/bin/sh
set -eu
cd "$(dirname "$0")"
app=Briarwatch.app/Contents
mkdir -p "$app/MacOS" "$app/Resources"
cp src/Info.plist "$app/"
cp src/Briarwatch.icns src/realm.html "$app/Resources/"
( echo '(function(){'; cat src/game.js; echo '})();' ) > "$app/Resources/realm.js"
swiftc -O -module-cache-path "${TMPDIR:-/tmp}/BriarwatchModules" src/main.swift -o "$app/MacOS/Briarwatch"
codesign --force --sign - Briarwatch.app
codesign --verify --strict --deep Briarwatch.app

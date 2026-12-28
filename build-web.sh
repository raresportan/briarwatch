#!/bin/sh
set -eu
cd "$(dirname "$0")"

output=${1:-dist}
mkdir -p "$output"
sed -e '/^<!-- browser-loading-screen -->$/r web/loading.html' \
  -e 's|<script src="realm.js"></script>||' src/realm.html > "$output/index.html"
cp web/loading.js "$output/"
{
  printf '%s\n' '(function(){'
  cat src/game.js
  printf '%s\n' '})();'
} > "$output/game.js"
python3 web/build-offline.py "$output"

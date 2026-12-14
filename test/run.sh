#!/bin/sh
set -eu
work=$(mktemp -d "${TMPDIR:-/tmp}/stardust.XXXXXXXX")
ditto -x -k out/Stardust-0.2.0.zip "$work"
folder="$work/Stardust for Mac"
saver="$folder/Stardust.saver"
codesign --verify --strict --verbose=2 "$saver"
for name in LICENSE NOTICE; do
  cmp "$name" "$folder/$name.txt"
  cmp "$name" "$saver/Contents/Resources/$name.txt"
done
cmp INSTALL.txt "$folder/INSTALL.txt"
cmp out/Stardust.saver/Contents/Resources/scene.html "$saver/Contents/Resources/scene.html"
printf 'Smoke test output: %s\n' "$work"
xcrun swiftc -parse-as-library test/smoke.swift -o "$work/smoke"
"$work/smoke" "$saver"

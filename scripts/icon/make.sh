#!/bin/bash
# Renders the app icon SVGs to 1024px PNGs into the iOS asset catalog (uses macOS qlmanage).
set -e
D="$(cd "$(dirname "$0")" && pwd)"; OUT="$D/../../ios/MoneyManager/Images.xcassets/AppIcon.appiconset"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
render() { cp "$D/$1.svg" "$T/$1.svg"; qlmanage -t -s 1024 -o "$T" "$T/$1.svg" >/dev/null 2>&1; cp "$T/$1.svg.png" "$OUT/$2"; }
render icon AppIcon.png
render icon-dark AppIcon-dark.png

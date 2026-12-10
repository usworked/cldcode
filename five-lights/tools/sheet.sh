#!/bin/sh
# Contact sheet of one frame per shot: sh tools/sheet.sh <out.jpg> [scene]
set -e
HERE=$(cd "$(dirname "$0")/.." && pwd); LIB=${LIB:-/root/lemo-opuscar}
OUT=$1; SC=$2; D=$(mktemp -d)
cd "$LIB" && node core/render/still.mjs "$HERE" $(node "$HERE/tools/ranges.mjs" mids $SC) --out "$D" >/dev/null 2>&1
"$LIB/.venv/bin/python" core/render/sheet.py "$OUT" $(ls "$D"/*.jpg | sort -t_ -k2 -g) --cols 8 --w 360 >/dev/null
rm -rf "$D"; echo "$OUT"

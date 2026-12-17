#!/bin/bash
# Bundle the perf3d harness page (scripts/perf3d/entry.ts: the real match's 3D view, engineView.ts) from a source tree
# into its own folder with /star and /shop linked, for scripts/cam3d/stills.mjs. Usage: match-build.sh <srcRoot> <outDir>
set -e
SRC=$1; OUT=$2
mkdir -p "$OUT"
cd "$SRC"
npx --yes esbuild@0.23 scripts/perf3d/entry.ts --bundle --format=iife --target=es2020 --minify --outfile="$OUT/bundle.js" \
  '--define:process.env.NODE_ENV="production"' --log-level=warning
printf '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%%;background:#000}#stage{position:fixed;inset:0}</style></head><body><div id="stage"></div><script src="bundle.js"></script></body></html>\n' > "$OUT/index.html"
ln -sfn /home/user/Tierlist/public/star "$OUT/star"; ln -sfn /home/user/Tierlist/public/shop "$OUT/shop"

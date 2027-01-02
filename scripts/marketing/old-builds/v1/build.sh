#!/bin/bash
# Version 1 as one file that runs on its own. Usage: build.sh <work folder> <node_modules of the old build> <esbuild>
# Makes <work folder>/index.html. Nothing goes online.
set -e
C=de8efac1706a60ab76ca696fc415ba6bfbeedaac
H=$(cd "$(dirname "$0")" && pwd); W=$1; NM=$2; ES=$3
git -C "$H" cat-file -e $C 2>/dev/null || git -C "$H" fetch -q --depth 1 origin $C
mkdir -p "$W/src"
git -C "$(git -C "$H" rev-parse --show-toplevel)" archive $C app/star-dev components/star lib/star app/globals.css tailwind.config.ts | tar -x -C "$W/src"
ln -sfn "$NM" "$W/src/node_modules"
cp "$H/v1data.ts" "$W/src/lib/"; cp "$H/v1ui.tsx" "$H/main.tsx" "$W/src/app/"
python3 "$H/patch.py" "$W/src"
cd "$W/src"
"$ES" app/main.tsx --bundle --minify --jsx=automatic --alias:@=. --define:process.env.NODE_ENV='"production"' --outfile=../game.js --log-level=warning
printf '@tailwind base;@tailwind components;@tailwind utilities;body{margin:0;background:#030712;font-family:system-ui,sans-serif;-webkit-tap-highlight-color:transparent}button{touch-action:manipulation}' > in.css
node_modules/.bin/tailwindcss -c tailwind.config.ts -i in.css -o ../game.css --minify 2>/dev/null
python3 - <<'P'
js=open('../game.js').read().replace('</script','<\\/script'); css=open('../game.css').read()
open('../index.html','w').write('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Golden Ball version 1</title><meta name="claude:search" content="A playable football career game called Road to the Golden Ball, version 1. Players are coloured dots on a green pitch. You pull back on the ball to shoot, pass or cross, and play one league season."><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><style>'+css+'</style></head><body><div id="root"></div><script>'+js+'</script></body></html>')
P
ls -la ../index.html

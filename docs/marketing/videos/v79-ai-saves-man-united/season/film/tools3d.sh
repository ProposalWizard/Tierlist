#!/bin/bash
# Puts our own copy of the 3D tools back, for when a machine was wiped (that copy is not in git, it is too big).
#
#   bash film/tools3d.sh            make-film.sh does this by itself when the folder is missing
#   bash film/tools3d.sh <folder>   the same into another folder, to compare the two
#
# It takes the shared tools as they were on 25 December 2026, 05:08 (that version is in git), adds film/tools3d.patch (what is
# different in ours: the keeper dives the way the ball goes) and builds the 3D page again. The darker evening crowd and the clean
# boards are put into that page by goals3d.mjs each time it films. Every file is then checked against the list at the bottom.
# It never writes over a folder that is there.
set -euo pipefail
HERE="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"; ROOT=/home/user/Tierlist; TOOLS=docs/marketing/videos/ucl-imperialism
AT=3417ceb5488a69ac23f2ae535ecd021b3642695b; TO="${1:-$ROOT/.recordings/v79-ai-saves-man-united/tools3d}"; TO="${TO%/}"
PARTS=(lib/star lib/supabase lib/useIsAdmin.ts lib/cookieConsent.ts lib/nationalities.ts components/PostHogProvider.tsx tsconfig.json package.json "$TOOLS/engine.mjs" "$TOOLS/match3d")
[ -e "$TO" ] && { echo "   the 3D tools are already there: $TO"; exit 0; }
[ -d "$ROOT/node_modules/three" ] || { echo "MISSING: the project's own packages. Run this first: cd $ROOT && npm ci"; exit 1; }
mkdir -p "$(dirname "$TO")"; W="$(mktemp -d "$TO.making.XXXX")"; trap 'rm -rf "$W"' EXIT; mkdir "$W/src" "$W/new"

# 1. the shared tools and the game's files of that morning: from git here, else that one version is fetched, else today's files
if git -C "$ROOT" cat-file -e "$AT^{commit}" 2>/dev/null; then git -C "$ROOT" archive "$AT" "${PARTS[@]}" | tar -x -C "$W/src"
elif git init -q "$W/src" && cd "$W/src" && git config gc.auto 0 && git remote add origin "$(git -C "$ROOT" remote get-url origin)" && git sparse-checkout set --no-cone "${PARTS[@]/#//}" \
  && git fetch -q --depth=1 --filter=blob:none origin "$AT" && git checkout -q FETCH_HEAD; then echo "   that version was fetched from GitHub"
else echo "   NOTE: the version of 25 December could not be found, so today's files are used"; cd "$HERE"; rm -rf "$W/src"; mkdir "$W/src"; tar -c -C "$ROOT" "${PARTS[@]}" | tar -x -C "$W/src"; fi
cd "$HERE"; S="$W/src/$TOOLS"; mkdir -p "$W/new/match3d/moves"
cp "$S/engine.mjs" "$W/new/"; cp "$S"/match3d/{director,kits}.mjs "$W/new/match3d/"; cp "$S"/match3d/moves/{build-page,check,generate,lib}.mjs "$W/new/match3d/moves/"

# 2. what is different in ours
if patch -s -d "$W/new" -p1 --dry-run < "$HERE/tools3d.patch" > /dev/null; then patch -s -d "$W/new" -p1 --no-backup-if-mismatch < "$HERE/tools3d.patch"
else grep -q IMP_DIVE "$W/new/match3d/moves/generate.mjs" && echo "   NOTE: the patch does not fit, but the shared tools have the keeper's dive by now" || { echo "STOP: film/tools3d.patch does not fit these tools, and without it the keeper dives the wrong way."; exit 1; }; fi

# 3. the 3D page, built the way moves/build-page.mjs does it
ln -s "$ROOT/node_modules" "$W/src/node_modules"
(cd "$W/src" && npx --yes esbuild@0.23.1 "$S/match3d/moves/page/entry.ts" --bundle --format=iife --target=es2020 --minify --outfile="$W/new/page-plain.js" '--define:process.env.NODE_ENV="production"' --log-level=warning "--alias:@=$W/src")

# 4. is it the same as the folder the test film was made with?
if (cd "$W/new" && sha256sum --quiet -c -) <<'SUMS'
44589db48cb7be5418375ed7ffccfc36c33bb688aef9e0425154227b4185a813  engine.mjs
afd12ed53b708b16b978ef756f39b307c3dbdbe552cebb2e8c0e5dc3298df7c6  match3d/director.mjs
877cc4b21722a7cd7455edeb7384cd456fa797605409ee71900f66821b244257  match3d/kits.mjs
26bc8bf77ca1fc925fb4f9c79ddabc02be899d61334ca3cad141686d9f528a0e  match3d/moves/build-page.mjs
e975f77def95f69bbebaa1977907296cca9651797acd7099c84bebe1d1c554b0  match3d/moves/check.mjs
78814d05687436e2c84c17fd8518a41141e961f40d547d9f9eec916a6c3adfde  match3d/moves/generate.mjs
cd610ad654dfb39e9ea92cff59832ed8a8a1a798987ccc5460a15a2af74dd0f7  match3d/moves/lib.mjs
2729dc0f09750341b645a5ce00536fdf09985e31ebab26727ea5cad074350753  page-plain.js
SUMS
then echo "   the 3D tools are back, every file the same as before"
else echo "   NOTE: the 3D tools are back, but the files named above are not the same as before. Look at one goal before you film them all"; fi
mv "$W/new" "$TO"

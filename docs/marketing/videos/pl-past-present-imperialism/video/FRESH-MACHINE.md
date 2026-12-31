# The film on a fresh machine (31 Dec 2026: a new container wiped `.recordings`)
About 5 minutes of set-up, then `run.sh`. All from the repo root:
1. `npm ci --ignore-scripts`; fonts Outfit-VF.ttf and Poppins (ExtraBold, ExtraBoldItalic, Black, BlackItalic, Bold, SemiBold, Medium) from github.com/google/fonts into `.recordings/fonts`.
2. `python3 docs/marketing/brand/socials.py` (the logo on the wheel).
3. In `ucl-imperialism/match3d/moves`: `python3 clips/build_clips.py`, `node build-page.mjs`, then `node film-moves.mjs --measure …/clipdb.json --extra=…/extra-clips.glb` (its README, First run).
4. Copy `ucl-imperialism/moves-www/index.html` into `.recordings/pl-past-present/moves-www/`, then `node build-look3d.mjs` here. It stops when a game line it patches has changed.
5. `mkdir -p .recordings/badges-pl/trim`, `node ../data/badges.mjs | python3 ../data/badges.py`.
6. `npm i d3@7` in `.recordings/libs`; `UCLIMP_LIBS=… IMP_CFG=…/island/config.mjs node build-scene.mjs .recordings/pl-past-present/scene/scene.json` in `ucl-imperialism/style`. `data/island-adj.json` must not change.
7. `cp data/likeness.json SPOILER-locked/likeness-at-lock.json` (only how goals look; the first copy is lost).
8. `node batch3d.mjs 5008 --look=20 --games=early`: look at the practice pictures. Then `JOBS=3 bash run.sh locked`.
When a film is done, put it somewhere off this machine the same day.

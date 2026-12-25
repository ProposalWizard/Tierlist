# How the HALFTURN starter kit is made (Harry does not need this folder)

This tool builds the folder that both AIs get in the video "v80 AI football ad". The video's own files are in `docs/marketing/videos/v80-ai-football-ad/`.
It lives in `scripts/` because it is a build tool: no page of the site uses it, and nothing here goes to the live site.

- `engine/film.js` and `engine/places.js` are written by hand. `node build.mjs` copies them into the video's `starter/engine/` and packs our own 3D people, clips,
  stadium, ball, boot, music and sounds next to them (`library.js`, `files.js`). `node build.mjs js` copies only the two hand-written files.
- `starter/engine/` is not in git (9.8 MB of packed files). After a fresh copy of the repo, run `node build.mjs` once.
- `python3 sounds.py` makes the match and weather sounds from maths, into `sounds/`.
- `node boot.mjs` splits our home-made boot (`public/star/shop3d/items/boot-starter.glb`) into parts, so its colours can change. The result is `boot.glb`.
- `node zip.mjs <out.zip> <empty test folder>` builds everything, makes the zip Harry copies, unpacks it into the empty folder and opens it from there.
- `node test.mjs <starter folder> <job>` opens the starter by file address, like a double-click (the first line of the file lists its jobs).

The starter has been FROZEN since 25 Dec 2026: both AIs get the same zip. Do not change `engine/` or the starter until the video is out.

It reads the repo, and it writes only in this folder, in the video's `starter/engine/` and where you tell it. The game's files are not changed.
esbuild: any copy (set ESBUILD), no install in the repo.

# Champions League 2026/27 Imperialism

36 real league-phase clubs on one map. A wheel picks the attacker, an arrow picks the target,
one match decides it, the winner takes the land and steals a player. Last club standing wins.

Harry records BLIND: he must not see the result before he reacts. So:
- `pick.mjs` runs the war 1,000 times and locks the most dramatic run (upsets, a rebellion,
  a close final, a surprise-but-credible winner). Only its seed is in git (`locked-seed.txt`);
  the full run is rebuilt into `SPOILER-locked/` (git-ignored). Never paste it in chat.
- Style tests use a different seed (seed 1), so nothing shown before recording is the real war.

Files: `engine.mjs` (rules + score model from lib/star/season.ts), `pick.mjs` (1,000 runs + drama
score), `render.html` (the frame drawer), `render.mjs` (Chromium frames into ffmpeg),
`data/squads.json` (FC 27 squads from sofifa_players; FC 26 for LASK and Viking;
Slovan and Sabah from Wikipedia + UEFA squad pages, ratings estimated).

Rules (Claude, the referee): home bonus +2 · overstretch from 5 lands · giant-killer steals two ·
rebellion chance 7% for empires of 6+ lands.

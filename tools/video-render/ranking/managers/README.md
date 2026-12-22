# PL manager ranking (Mikey, 22 Dec 2026)
20 down to 1, one video, in the Ballon d'Or ranking's look. Rank = two scores added with equal weight (standardised across the 20):
points per game under this manager this season, and points per game above what the squad's value predicts (straight line fit of points per game on log squad value, FC 27 values from `sofifa_players`).
Premier League games only. A manager appointed mid-season is judged only on his own games. A vacant club keeps the manager who had the games.
Run: `python3 rank_managers.py WORK_DIR` (needs fpl.json and fx.json from the FPL API in WORK_DIR, figures in fig/, badge/, flag/, podium_pl.png; all stay out of git), then `node ../render.mjs WORK_DIR/managers.json OUT.mp4 MUSIC.wav`.

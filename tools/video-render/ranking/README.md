# Ballon d'Or ranking, every month

Two videos a month in the November 2026 look (r02 top 20, r03 top 5), same `ranking.html`.

1. Mikey ranks the players (his saved page or chat). Repeat the order back to him.
2. Copy `jan27.json`, change `date`, the order, clubs and cut-outs. Cut-outs sit in `docs/marketing/videos/r01-ballon-ranking-assets/cut/`; each man must wear the shirt of the club he plays for now (the script stops if the club does not match our player data). `dx` moves a man sideways when a name hides his face.
3. `python3 tools/video-render/ranking/build_month.py MONTH.json OUT.json`, look at stills (`stills.mjs`), then `render.mjs`. Music: the house track from the r02 `-music.mp4`.
4. Fixed rules: 20 to 18 come up together with no photo, top 5 stay hidden, the front silhouette is always Madueke with the NONZINO chain (Mikey, 26 Nov 2026), the end says TOP 5 REVEALED TOMORROW and WHO'S YOUR TOP 5?
5. Part 2 (top 5) needs each man's stats this season per competition, since 1 August.

January 2027: short 665, 29 s.

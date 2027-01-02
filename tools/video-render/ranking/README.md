# Ballon d'Or ranking, every month

Two videos a month in the November 2026 look (r02 top 20, r03 top 5), same `ranking.html`.

1. Mikey ranks the players (his saved page or chat). Repeat the order back to him.
2. Copy `dec26.json`, change `date`, the order, clubs and cut-outs. Cut-outs sit in `docs/marketing/videos/r01-ballon-ranking-assets/cut/`; each man must wear the shirt of the club he plays for now (the script stops if the club does not match our player data). `dx` moves a man sideways when a name hides his face.
3. Stats: fetch the 20 FotMob player pages (public pages only) into a folder and run `stats_month.py` (edit the names at its top). Every official match since 1 August counts: club, cups, Europe, country; club friendlies don't.
4. `python3 tools/video-render/ranking/build_month.py MONTH.json TOP20.json TOP5.json`, look at stills of EVERY man (`stills.mjs`), then `render.mjs`. `fit` in MONTH.json nudges a man: dx right, dy down, zoom. Music: the house track from the r02 `-music.mp4` (top 20) and the r03 `-music-plain.mp4` (top 5).
5. Fixed rules: 20 to 18 come up together with no photo, top 5 stay hidden, the front silhouette is always Madueke with the NONZINO chain (Mikey, 26 Nov 2026), the end says TOP 5 REVEALED TOMORROW and WHO'S YOUR TOP 5?
6. Mikey, 1 Jan 2027: the top 20 shows goals, assists and games on the plinth too, counted up within half a second, WITHOUT changing the 2 s each man gets; the ending is 1.3 s, never longer (the top 5 ends the same way, 1.3 s after DO YOU AGREE?).
7. Photos (Mikey, 1 Jan 2027): this season's shirt, sharp, big, the whole face clear of the gold panel, head near the top of the list. Good sources: the picture files in match articles on bundesliga.com, arsenal.com, skysports.com and uefa.com. A man overlapped by a team-mate is cut out with a hand-drawn outline on top of the automatic one.

December 2026: short 665 (top 20, 25 s), short 667 (top 5, 27.8 s).

**The month on the plate is the month that has just FINISHED** (Mikey, 1 Jan 2027: "December has been completed, so it is the December version, not January"). Made on 1 January = DEC 2026.

**The fake number 1 in the top 5** (Mikey, 2 Jan 2027: "the fake out player being Madueke ... can it be Marcus Rashford ... it actually glitches into Madueke again. And then for about 0.5 seconds, it then transforms into Rafinha"). `fake` in MONTH.json = that man (name, cut, badge, flag, dx, dy, zoom, his REAL stats, same rule as everyone: official matches since 1 August). He holds 2.6 s, glitches into Madueke for 0.5 s, then 0.5 s into the real number 1. Without `fake` it is Madueke alone, as before. The top 20 is untouched. December 2026: Rashford, 2 goals, 3 assists, 12 games (FotMob, 30 Dec), photo from Sky Sports.

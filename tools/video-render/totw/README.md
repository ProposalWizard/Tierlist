# Team of the Week countdown (Mikey, 30 Nov 2026)
Countdown from the lowest rating to the best (the Player of the Week last), then the whole XI on a pitch.
1. Put each player's cut-out (transparent PNG, full body) anywhere, and set its path in `data.json` → `players[].cut`.
   A player with `cut: ""` shows a "PHOTO NEEDED" silhouette. `dx` and `zoom` nudge a photo sideways / bigger.
2. `node render.mjs data.json out.mp4 [music.mp3]` makes the vertical video (about 30 s).
3. `STILLS=1,12,26 node render.mjs data.json x.mp4` writes still pictures at those seconds instead, to check the layout.
Ratings are FotMob's Team of the Week, Round 12 (read off Mikey's screenshot, 30 Nov 2026).

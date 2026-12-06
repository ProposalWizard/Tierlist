# Bar-chart race: the template

The race format (v24), as a template. Harry, 6 Dec 2026: "most Ballon d'Ors won … top 5 at any given moment … sped up quite a bit", "or another major league, like Serie A", and "make sure we are templating each video".

Each video is a folder with two files:
- **`data.json`:** who won what, and when.
  - `first`, `last`: the first and last year.
  - `count`: how many awards or titles there are in total, checked against a second source.
  - `awards`: `{"1956": {"who": "<key>", "note": "BLACKPOOL 1956"}}`. A year can hold a list of two, for a split season.
  - `gaps`: a line to show in a year with no winner, e.g. `{"2020": "NO AWARD (COVID)"}`.
  - `entities`: `{"<key>": {"label", "code", "c1", "c2", "tx", "logo"}}`. `logo` is optional: a file name in our Supabase `club-logos` store. Without it, the disc shows `code` on the two colours.
- **`config.json`:** how the video looks.
  - `id`, `title1`, `title2`, `sub`, `top` (default 5).
  - `dt`: seconds per year. 0.36 gives 70 years in 26 s; 0.27 gives 129 years in 35 s.
  - `counter`, e.g. "{n} TITLES WON".
  - `final_head`, `final_ask`.
  - `look`: `gradient` (default) or `stripes`.

Commands:
- Stills: `python3 docs/marketing/videos/_template-race/build.py <folder>/config.json --still 5 20 30`
- Full video: the same command without `--still`. It writes `<folder>/knowitball-<id>.mp4` and `cover.jpg`.
- Sound list: add `--events` to print every sound and when it plays.

**Sound:** every award is a marimba note in one key, so the race plays a tune. The note is higher the higher the winner ranks, and it rises a little as the years pass. A new leader gets a chord plus a stamp. The final card gets a full chord, and the Discord card a card slap.

Made so far: v29 (Ballon d'Or by player), v30 (Serie A titles).

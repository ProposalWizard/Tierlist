# Every X v Y game ever: the template

The format that did 142k in the US (v23). One builder, one `config.json` per video (Harry, 6 Dec 2026: "make sure we are templating each video so we can just swap out clubs").

## Make a new one (about 10 minutes)
1. Fetch the results (league games only):
   `python3 docs/marketing/videos/_template-every-game/fetch_h2h.py --a "Inter" --b "Milan" --country italy --out docs/marketing/videos/vNN-every-inter-milan/data/h2h.csv`
   Names must match the data's spelling. List every old name too, e.g. `"Arsenal,Woolwich Arsenal"`.
2. **Check the totals it prints against a second source** (Wikipedia's head-to-head table). If they differ, find out why before building.
3. Copy `v28-every-arsenal-spurs/config.json` into the new folder and change it:
   - `id` (the folder name), `data`, `games` (the checked count), `title1`, `title2`
   - `a` / `b`: `data_name` (team A's name exactly as in the CSV), `short` (column label), `colour` (ring and tile edge), `logo` (file name in our Supabase `club-logos` store, e.g. `tottenhamhotspur`), `espn` (optional, ESPN team id, e.g. Arsenal 359, Spurs 367: a sharp 500 px badge; the store ones are 60 px)
   - `look`: `gradient` (default), `pitch` or `stripes`
4. Stills first: `python3 docs/marketing/videos/_template-every-game/build.py <folder>/config.json --still 5 30 50`
5. Full video: the same command without `--still`. It writes `<folder>/knowitball-<id>.mp4` and `cover.jpg`.

## Sound (Harry 6 Dec: "nice to listen to, each result a slightly different tone")
Marimba notes in one key, G major pentatonic, so every run of results makes a tune:
- **Team A win:** bright high notes that climb with each win in a row.
- **Draw:** one soft middle note.
- **Team B win:** darker low notes that step down with each win in a row.
- **Gold tiles (biggest wins):** a quick chord plus a stamp.
- **Lead pill:** the full chord plus a stamp.
- **Discord card:** a card slapped on a table.

Picture, timing and end cards: see `build.py`. Third-party files (badges, faces) are cached in `.recordings/`, never in the repo.

## Cover (the reel thumbnail)
After the video, run `python3 docs/marketing/videos/_template-every-game/cover.py <folder>/config.json`. It writes `<folder>/cover.jpg`: a face-off (diagonal split in the two clubs' colours, both badges big, VS, the title, "N GAMES · YEAR TO YEAR", "WHO HAS WON MORE?"). It doesn't give the answer away. Set `a.cover` / `b.cover` ([r,g,b]) when a kit colour is too pale for a background (Spurs: navy). Upload it as the reel cover (Facebook: Edit cover → Upload image).

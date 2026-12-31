# Team of the Year vote, one position a video
Mikey, 31 Dec 2026: "just do each position ... base it off of the team of the year vote thing that we made. It was an artifact ... pick all of the strikers for that category." Not called perfected yet.

- **Players:** every player of that position on the Team of the Year 2026 page, in its order (`.recordings/toty26/build.py`, lists `L` + `START`; page slug 6be29651-c490-403f-9767-2c36deb6b2a1).
- **Photos:** `cutoff.py` (official UEFA 2026/27 cutouts, 1080 px, transparent; run in `.recordings/toty26`), then `faces26.py`. Messi: intermiamicf.com player page. No UEFA cutout: Rabiot, Kayode, Laporte, Vušković.
- **Make:** add the position to `POSITIONS` in `build.py`, `python3 build.py <pos> stills 1.2,3.2,4.2,6.5,6.85,9.2,14`, look, then `python3 build.py <pos>`. Thumbnail: `thumb.py <pos>`.
- Up to six men: two rows of three. Seven to nine: three rows, all inside the TikTok safe area (`nine` in `tally/toty.html`). Ten or eleven (CAM, CM): not laid out yet.
- **Look 2 (`tally/toty2.html`), Mikey, 31 Dec 2026:** "not a huge fan of the background design" (it was a dark navy spotlight), nominees part "50% as long", "better transitions between the different pages". Now: the thumbnail's bright blue stripes drifting, Poppins, yellow accents. Nominees 15 names in 2.55 s (was 30 in 5.1 s), never the men in the vote. Transitions: the pitch glides down as nominees slide in; then the voted slot glows yellow, the camera falls into it, and the yellow splits along the stripes to open the vote page. `toty.html` is the old look, do not use.
- Order: empty XI builds up (3.4 s), nominees with a photo each, position title, cards pop in, "Comment your pick, most liked takes the spot". Loudness -14 to -16.
- Made: left winger, goalkeeper (Dec, old photos and picks, not from the page), striker (31 Dec). Mikey did the right winger.

## Second version: nominee by nominee, with their year (31 Dec 2026)
Mikey: "shows all 9 nominees individually one at a time with their stats and their trophies and things like that for 2026, so the year 2026." Waiting for Mikey's verdict.
- `nominees_<pos>.py` is the data (sources written at its top), `nominees.py <pos>` renders in three parts at once (about a minute), page `tally/nominee.html`, cover `thumb.py st-nominees`.
- **Mikey, 31 Dec 2026, after version 1:** "go through each player 25% quicker, and the ending should cut off once you see the players within 2 seconds maximum". So 3.3 s a man (animations sped up to match) and exactly 2.0 s of ending; 33.7 s in all. The highlight lines must be 2026 facts, or name their season ("2025/26"), never a season's goal count.
- Checked 31 Dec: goals of all nine agree with a second source (Yahoo/foot.mundo; footballrankings.app + Wikipedia internationals for Dembélé, Lautaro, Álvarez).
- **Opening (Mikey, 31 Dec 2026):** "I like the part at the beginning of the other style where it's showing that we are picking the striker position ... this is about your 2026 striker in the team of the year." So it opens on the pitch with "Team of the Year 2026, pick your striker", the slot lights up and the camera falls into it (2.9 s); 2026 on every page, the ending and the cover. The nine cards no longer open it. 34.6 s in all.
- One page a man: name, badge, flag, goals/assists/games counting up, trophies won in the calendar year with pictures, three facts. Ends on the vote grid with goals and assists.
- Stats: save each man's public FotMob player page as `<name>.html`, run `year_stats.py` there: it adds up every 2026 match (club and country, no club friendlies). Check goal totals against published year lists. FotMob assists can differ from a league's own (MLS says Messi 17, FotMob 13).
- Trophies: calendar year only. Watch super cups: Paris won January's Trophée des Champions and lost August's; City lost the Community Shield. A man who left mid-season is not given his old club's cup.
- `badges/intermiami.png` is a placeholder "IM"; use `intermiami_real.png`. Trophy names: `|` breaks the line.

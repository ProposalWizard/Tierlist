# Team of the Year vote, one position a video
Mikey, 31 Dec 2026: "just do each position ... base it off of the team of the year vote thing that we made. It was an artifact ... pick all of the strikers for that category." Not called perfected yet.

- **Players:** every player of that position on the Team of the Year 2026 page, in its order (`.recordings/toty26/build.py`, lists `L` + `START`; page slug 6be29651-c490-403f-9767-2c36deb6b2a1).
- **Photos:** `cutoff.py` (official UEFA 2026/27 cutouts, 1080 px, transparent; run in `.recordings/toty26`), then `faces26.py`. Messi: intermiamicf.com player page. No UEFA cutout: Rabiot, Kayode, Laporte, Vušković.
- **Make:** add the position to `POSITIONS` in `build.py`, `python3 build.py <pos> stills 1.2,3.2,4.2,6.5,6.85,9.2,14`, look, then `python3 build.py <pos>`. Thumbnail: `thumb.py <pos>`.
- Up to six men: two rows of three. Seven to nine: three rows, all inside the TikTok safe area (`nine` in `tally/toty.html`). Ten or eleven (CAM, CM): not laid out yet.
- **Look 2 (`tally/toty2.html`), Mikey, 31 Dec 2026:** "not a huge fan of the background design" (it was a dark navy spotlight), nominees part "50% as long", "better transitions between the different pages". Now: the thumbnail's bright blue stripes drifting, Poppins, yellow accents. Nominees 15 names in 2.55 s (was 30 in 5.1 s), never the men in the vote. Transitions: the pitch glides down as nominees slide in; then the voted slot glows yellow, the camera falls into it, and the yellow splits along the stripes to open the vote page. `toty.html` is the old look, do not use.
- Order: empty XI builds up (3.4 s), nominees with a photo each, position title, cards pop in, "Comment your pick, most liked takes the spot". Loudness -14 to -16.
- Made: left winger, goalkeeper (Dec, old photos and picks, not from the page), striker (31 Dec). Mikey did the right winger.

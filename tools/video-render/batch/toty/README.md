# Team of the Year vote, one position a video
Mikey, 31 Dec 2026: "just do each position ... base it off of the team of the year vote thing that we made. It was an artifact ... pick all of the strikers for that category." Not called perfected yet.

- **Players:** every player of that position on the Team of the Year 2026 page, in its order (`.recordings/toty26/build.py`, lists `L` + `START`; page slug 6be29651-c490-403f-9767-2c36deb6b2a1).
- **Photos:** `cutoff.py` (official UEFA 2026/27 cutouts, 1080 px, transparent; run in `.recordings/toty26`), then `faces26.py`. Messi: intermiamicf.com player page. No UEFA cutout: Rabiot, Kayode, Laporte, Vušković.
- **Make:** add the position to `POSITIONS` in `build.py`, `python3 build.py <pos> stills 5,8.3,10.6,16.5`, look, then `python3 build.py <pos>`. Thumbnail: `thumb.py <pos>`.
- Up to six men: two rows of three. Seven to nine: three rows, all inside the TikTok safe area (`nine` in `tally/toty.html`). Ten or eleven (CAM, CM): not laid out yet.
- Order: empty XI builds up (3.4 s), 30 nominees flash with a photo each, position title, cards pop in, "Comment your pick, most liked takes the spot". Loudness -14 to -16.
- Made: left winger, goalkeeper (Dec, old photos and picks, not from the page), striker (31 Dec). Mikey did the right winger.

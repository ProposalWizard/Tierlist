# Handoff: how the squad value and "last to win" videos were made, and the Knowitball look

## For
Mikey (any chat, any branch). From Harry's marketing chat, 13 Dec 2026.

## The goal in one line
Harry, 13 Dec: *"hand off to mikey exactly what u did to make the squad value video and our previous last to win x
videos - also how to keep the same knowitball look across everything"*. The look rules: `2026-12-13-mikey-squad-value-and-last-to-win/look.md`.

## Where it stands (all on branch Harry, pushed; videos and photos stay in `.recordings/`, never in git)
| Video | Script | State |
|---|---|---|
| v55 Squad value, City v Chelsea (your data) | `docs/marketing/videos/v55-squad-value-city-chelsea/mikey_v3.py` | ✓ posted 12 Dec, 12.1 s |
| v51 Last to stay wins the PL (remake of yours) | `docs/marketing/videos/v51-last-to-stay-pl/build.py` | ✓ made 11 Dec, 33.7 s |
`v55 .../build.py` and its `notes.md` are my FIRST rebuild, which Harry rejected; `mikey_v3.py` is the real one.

## Squad value (v55): exactly what was done, in Harry's order of asks (12 Dec)
1. *"you've changed mikey's vid too much, all that was needed was a fix on the names"* → keep your data and layout; fix only what is asked.
2. *"name pops up only of the winner once the bar is complete"* → both names sit grey in the middle of the empty bar; when the row fills, the loser's name fades and the winner's slides out beside its value block.
3. *"swap the faces and font ... like the plain background ... their numbers animation is so much better"* → cut-out heads from our own portraits (public bucket `tierlist-images/player-portraits/<sofifa_id>.png`, saved to `.recordings/v55-squad-value/faces/`), Anton for every number, values count up inside a team-colour block at each end and pop when done.
4. *"audio is really bad ... backing track ... don't like the purple"* → our own v53 house track (132 bpm, `docs/marketing/videos/v53-every-city-chelsea/music.py`), a soft tick as each row starts, a stamp as the totals land.
5. *"top bar should be adjusting ... white doesn't contrast ... maybe green"* → light green background (150,212,140) with a drifting faint white grid; the top bar is a tug of war that moves with the running totals.
6. *"animated the whole time ... why taking seconds to get into it"* → the music starts at its drop (`AUDIO_OFF = 4 * B`), row k starts on beat `2k`, heads and totals pulse on the beat; 361 of 362 frames move.
Rows: `ROWS` at the top of the script (name, €M, sofifa id, per side). Run: `python3 mikey_v3.py <your.mp4> [--still 4 9]`; cover: `--cover` (totals shown as €???M, no winner glow). Measured: row starts 2-4 ms from the beat.

## Last to stay (v51): what was done (full notes: `v51-last-to-stay-pl/script.md`, handoff `docs/handoffs/2026-12-11-last-to-stay-premier-league.md`)
- Engine = v35 (one fixed 32° gap, hard sides). Run the balls with NO badges first, pick the seed by a watch-time rule written BEFORE scanning (first exit within 1.2 s; no wait over 2.5 s while 5+ left; 3 left: 2.5-6 s; the duel 3-6 s; total 30-40 s). Seed 102 was the first to pass.
- Then `--cast`: the big six take the last six places, the rest the first 14 (seeded shuffle). The caption must never say or imply it is random.
- PL colours (#37003C purple, green, pink, cyan), badges 126 px on white discs, a big "N LEFT", a pink "OUT · CLUB · 20TH" pill per exit, winner card. Sound: hits only (no music), bigger for the big six.

## Decisions already made
- Copy a reference's format, never its art or music (CLAUDE.md, games rule; same for videos).
- Real badges and faces are fine in football-format videos (RUL-KIB-011). Logo only via `kit2.brand_big` (RUL-KIB-012).
- Sounds must belong to something on screen; no risers, whooshes or random dings (RUL-KIB-010).

## Open questions
- RUL-KIB-009 asks for a Discord end card; Harry cut it from the tiles video on 12 Dec. Recommend: ask Harry before adding one.

## Next steps (for a new video in either format)
1. Read `look.md` (same folder as this file).
2. Copy the nearest script (`mikey_v3.py` or `v51 build.py`) into a new `vNN-...` folder; change the data block only.
3. Pick the seed by a rule written first; then cast the badges. Render stills first (`--still`), look at them, then render.
4. Upload with `docs/marketing/videos/_shared/frameio_kib.py sched <date> <file> "<name>" "<caption>"` (Harry's Frame.io account only).

## Thumbnail (Mikey, 19 Dec 2026: thumbnails must match the earlier ones of the same kind)
- Squad value: the cover from `mikey_v3.py --cover` with the 22 value boxes blurred by `tools/video-render/batch/squadvalue/blur_thumb.py <cover.png> <out.jpg>` (Mikey: "always do it like the previous one where the numbers are blurred"). Look at the older Squad value cards on the board first.
- Last to stay / last to win: the thumbnail script in the newest video folder (`docs/marketing/videos/v58-last-to-stay-relegated/thumb.py`; older folders have `cover.py`). Copy it, change only the text.
- Never design a new look. Race, transfer and trophy styles are in `docs/handoffs/2026-12-19-race-videos.md`.

## Watch out for
- `.recordings/` is per container: faces, fonts (`.recordings/fonts/`), samples (`.recordings/vsco/vsco`) must be fetched again in a new container; each script says how.
- Cut-outs: rembg `birefnet-general`, one image per process (several at once ran out of memory).
- yt-dlp is blocked; use Apify for reference reels. Facebook: try once, never get round a login wall.

## Still running
- Nothing.

# Last to win: one template, every competition

Harry, 14 Dec 2026: "this video is perfect for all last to win concepts - the timing can change anywhere from 30-45, the
winners can change at random (usually leaning towards big clubs being last), the background can change to match
competition ... we should never have to generate one of these videos again until the competition changes what teams are in it."

## The pieces
| File | What it is |
|---|---|
| `ideas.py` | THE list of videos. Run it: writes `configs/<id>.json` and `IDEAS.md`. Add an idea = add one `add(...)` line. |
| `engine.py` | Renders one config: video + cover. v51/v57's ring, physics, badges, table and sound. |
| `themes.json` | Colours per competition (our own drawing in its colours, never its logo). |
| `teams.py` | Team lists + badges from ESPN (`python3 teams.py espn eng.1`). |
| `skins/` | A full new look for a config (`"skin": "christmas"`): font, background, ring, badges, sound, mirrored run. Use one when a video must not look like a reupload. |
| `batch.py` | Renders every config not in `done.json`, saves a check sheet, uploads video + cover to Frame.io. |
| `seeds/` | Good chases per ring size (team count), ranked by the watch-time rule. Shared by every config. |
| `used.json` | Which chase each video used, so no two videos (and not v51, seed 289) share one. |
| `done.json` | What is made and where it is on Frame.io. |
| `TROPHIES.md` | Where each trophy picture came from, and what it was checked against. |

## Rules the engine keeps
- **Length 30-45 s** (config `length` to change). The chase is the best unused seed for that team count by the watch-time
  rule (first exit within 1.2 s, no wait over 2.5 s while 5+ are left, 3 left 2.5-6 s, the duel 3-6 s, ...).
- **Who is last:** `last` = fixed from the very last one backwards (a club and its rival = a derby final two);
  `late` = the big names, who take the next places in a shuffle (so the winner is random but leans big); everyone else first.
  The run never looks at badges, so casting never changes the motion. Captions never say or hint that it is random.
- **Modes:** `win` (the last one left wins: trophy, confetti, rising bells) and `drop` (escaping = safe/through; the last one
  left loses: red glow, falling bells). Pills: `exit_pill` ("OUT · {name} · {place}" by default), `end_pill`.
- **Trophies, faces:** only cut-outs checked by eye against other photos of the real thing (TROPHIES.md). No trophy file =
  the video waits in batch.py.
- **Sound:** v51's (ticks, marimba notes, bells, a pop per exit); no crowd cheers or stock effects (RUL-KIB-010).

## Frame.io
`Knowitball/Short Form/Bank/Last To Win/` - every last-to-win video in ONE folder, named `006 - <Competition> - <Title> - Short - v<n> - 9x16`.
A remake is the next v<n>, stacked on the old file. Its cover is attached to a "COVER" comment on the video; the caption is a
"CAPTION:" comment; "RESULT:" says who was left (`frameio_kib.py lib`). Once posted: `frameio_kib.py archive <id>` ->
`Short Form/Archive/Last To Win/`. Engagement videos made per platform carry IG/FB/TT/YT in the name (NAMING.md).

## Make one
```
python3 docs/marketing/last-to-win/ideas.py                       # after editing the list
python3 docs/marketing/last-to-win/engine.py --cfg docs/marketing/last-to-win/configs/<id>.json --still 1 30   # look first
python3 docs/marketing/last-to-win/batch.py <id>                  # render + cover + check sheet + Frame.io
```
New container: fonts `.recordings/fonts/Poppins-{Bold,ExtraBold}.ttf` (google/fonts, ofl/poppins); badges come back with
`teams.py`; trophies with the steps in TROPHIES.md. When a league's teams change (new season): run `ideas.py` (it re-reads
ESPN) and re-render that league's ids (delete them from done.json first).

## Scheduling a short (Harry, 14 Dec 2026)
- **Bank** = made, not live yet; **Archive** = gone live (Harry 14 Dec: "'archive' are the uploaded ones, ones yet to go live can be called bank").
- Going out on a day: also copy into `Knowitball/YouTube Long Form/Upload Schedule/2026 W51 (Mon 14 – Sun 20 Dec)/<Mon 14 Dec>/Short form/` (the long-form chat's layout).

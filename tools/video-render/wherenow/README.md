# "Where are they now?" line-up video
## THE RULE THAT COMES FIRST (Mikey, 28 Dec 2026, after 13 club videos were wrongly made as cards)
- **A club or country team = one real line-up photo, camera slides, every man changes into today's shirt. Always.** Benchmarks: Chelsea 2021, Arsenal 2019, Dortmund 2013.
- **Never make a team as cards.** Cards are ONLY for award lists that never stood in one photo (Kopa Trophy, young player and best player nominees).
- **No usable photo? Do not make the video. Do not change the format. Tell Mikey which team, and where you looked.**
- Read this whole file before every video of this type, also in the middle of a big batch.
One team photo, camera slides left to right, each player flashes white and changes into the kit of the club he plays for now.
Work folder: `.recordings/wherenow/` (photo, models, badges, masks: never in git).
1. `upscale.py`: src.jpg -> up.png (4x, RealESRGAN onnx in m/).
2. `seg.py <points>.json`: rough shirt masks (move mask/ to mask_old/), then the people file (move to mask_p/). Points are in source-photo pixels. fg.png = rembg isnet cut-out of the whole team at 2x.
3. `chelsea21_masks.py`: final masks. The hand-set boxes are for THIS photo; copy and redo them for a new one.
4. `boots_badge.py`, `paint.py`: kits (club colours from Wikipedia's 2026/27 kit boxes) and badges (ESPN).
5. `video.py chelsea21.json`: timing copied from the Liverpool 2019 video (13.57 s, first change 0.8 s, one every 1.12 s, title on the first 8 frames only).
6. `realshirt.py <k>`: fits a front-on photo of the real shirt onto a player (free, no AI). List him in `real` in the json. Matching points are set by hand per shirt.
Camera speed in `video.py` (CV) is measured off the Liverpool original; `cropH` 540 gives the same distance travelled.

## Real kits, free (replaces realshirt.py and Higgsfield)
FLUX.2 klein 4B (Apache 2.0, free for business use) runs on this container's CPU: about 60 s a step, 4 steps, about 5 min a player. Work folder `.recordings/openedit/`.
- Setup: venv with `torch` (cpu wheel), `diffusers`, `transformers`, `accelerate`; `klein_download.py` gets about 16 GB. The CPU must have amx_bf16 (the GGUF/stable-diffusion.cpp route took 14.5 min a step).
- `in/<k>.png` = 768x1008 crop around the player (from up.png), `in/kit_<k>.png` = front-on photo of the real shirt. Prompt in `klein_prompts.json`. `klein.py enc`, then `klein.py gen <k> <k> kit_<k> 768 1008 7`.
- It may change other people too, so only the kit is used: `aikit.py` lines it up and joins it in; `person.py` outlines the man in the edit. Faces stay from the photo.
- `mun_clean.py`, `fen_clean.py`, `mun_logo.py`: small joins for this photo. full/fen_real.png already includes Mount's new kit behind him.
- Whole team: `klein_prep.py` (crops, kit pictures, prompts), `klein.py enc`, `klein_batch.py 7 <players>` (3.5 min each), then `aikit.py` + `person.py` per player, `fen_clean.py`, `dress.py`, `video.py chelsea21.json`.
- `dress.py` dresses players left to right; every `full/<k>_real.png` includes everyone before it, and `video.py` plays the difference.
- Mendy wears Al-Ahli's 2026/27 HOME shirt: no photo of the goalkeeper one was found. Sock colours are not checked.
- Camera rule (Mikey, 23 Dec 2026): players must change on the RIGHT side of the screen, about 65% across like the Liverpool 2019 original, so the new club stays in view for about 3 seconds. `video.py` does it from `switchAt` and `centres` in the config. When the photo has no room on the left, `klein_extend.py` adds background (`left`). The camera moves from the first frame; the title fades out.
- Sound rule (Mikey, 23 Dec 2026): sound works like the Liverpool 2019 video. `sound.py` makes it (our own synthesis): one soft bell per player on the flash, rising through a chord, left to right, over a quiet hum. No whoosh, no thud. `trim` in the config = seconds cut off the start and the end.

## APPROVED TYPE (Mikey, 24 Dec 2026: "make this a type that we've perfected"). Every new team follows these
Benchmark: Chelsea 2021 (13.9 s). Camera, sound, badges and title rules are above. His three fixes for every video after it:
1. **Open on players, not on empty background.** Frame 1 shows the first player whole and a clear part of the next ones. Chelsea started too far left and "took basically a whole second to get interested". Set `from` further right; the first player may change a little left of 65% if that is the price.
2. **Each edit touches one player only.** When player A changes, nothing on anyone else may move: Mount's shirt and shorts shifted when Rudiger changed, Jorginho's boot and leg when Havertz changed. Clip every change to that man's own mask, minus everyone standing in front of him.
3. **Check it before sending:** for each player, difference picture before/after his change; every changed pixel must be inside his own outline. Look hardest at legs and boots, where men overlap.
Before building: read any pennant or shirt number to confirm which match the photo is from, and check the eleven against the match report.

## Man United 2017 (27 Dec 2026)
`teams/mu17.json` = every setting used. New team folders need `full/`, `ref/` and `mask/` made first (missing ones fail silently). UEFA "Snap shot" photos carry number circles: `helpers/circles.py` paints them out with klein, and only the circle areas are pasted back.

## Card version: AWARD LISTS ONLY, never a team (see the rule at the top)
`cards.py <key>` (run in `.recordings/wn`): sliding cards, a black-and-white portrait on the old club's colour turns over to a colour portrait at today's club. Same timing and bells as the line-ups.
- Lists: `helpers/cards/lists.py` (Kopa Trophy, Premier League young players and Player of the Season nominees) and `teams.py` (line-ups). Order of work: `tpics.py` (UEFA portraits of the right season) -> `now.py` (club today) -> `pick.py` -> `tsheet.py` (LOOK at every then/now pair) -> `cut.py` + `run.py` -> `look.sh` -> `board.py`.
- UEFA portraits start in 2018.
- Look at every badge (`bsheet.py`): the short code `mil` was Millonarios, not AC Milan.
- Never guess a UEFA player id; take it from the squad lists. A "then" photo must be within about 2 years of the label, or cut it from one of our own line-ups.
- "Now" shirt of the wrong club (moved since the photo): use the FotMob face (`FM` list in pick.py).
- Two men with the same surname, "de Jong", "Di María": give a short name in `clubs.py` SHORT.

**Socks when the old kit's socks are strongly red** (Arsenal 2019): `extra.json` `"sockred":0.12,"sockflat":1` finds them by colour; `"redpoly"` adds shapes (people.jpg pixels) for legs half hidden behind somebody. Pick thumbnail men who stand next to each other, or legs and boots float.

**Dortmund 2013 lessons:** hooped socks need `sockshade:0.02` (plain colour, no old hoops); `fade` (px) melts the edit's bottom edge into an arm that runs on below it; look at every man's mask before joining (a missing shirt mask moves his badge onto his chin and spoils the thumbnail).
**Video Board limit:** 256 MiB in all. Preview clips: `-crf 36 -preset veryslow -ac 1 -b:a 32k` is 31% smaller and looks the same; the full-quality files are on R2.

## Remakes, 28 Dec 2026: what helped
- Photo hunting: `helpers/sitemap.py out.txt <sitemap urls>` lists a site's pages, `helpers/hunt.py <tag> <urls>` keeps pictures with nine or more faces of one size, `helpers/csn.py out.jpg <tags>` shows them on one sheet. Sky Sport Italia's "fotoracconto" pages of Champions League finals show both line-ups (Barcelona 2015, Barcelona 2011, Bayern 2020). It answers with an "Error" page when asked fast: one page every 3 seconds.
- `helpers/esr2.py <folder> <width>` enlarges a small photo; 738 px wide was enough for Barcelona 2015.
- `helpers/fixmask.py` + `fix.json`: hand repairs when legs or dark shirts get the wrong outline; `helpers/mz.py` shows the photo beside the outlines with a ruler.
- Prompts: say the old crest and sponsor are gone (`helpers/fp.py`), and describe the old kit of THAT man (the goalkeeper's is not the team's). Compare every edit with the real shirt photo before joining: PSG kept a Barcelona crest, the yellow Ajax goalkeeper shirt came out orange.
- Before the edits: `helpers/cl.py` wipes the old crest (and sponsor) out of `in/<name>.png`; without it klein kept Barcelona's crest on PSG and Deportivo shirts. After them: `helpers/pair.py` shows before, edit and real shirt side by side.
- Small faces (Bayern 2020, about 35 px): the enlarger bends eyes. `helpers/plainface.py <team> .75` brings the plain photo back over the faces; run it before `swap.py prep`.
- Wrong crest on an edit that is right otherwise: do not run klein again (4 minutes, may fail again). `helpers/crest.py` rubs it out with the shirt's own stripes and puts the real crest from the shirt photo on (Barcelona 2022: Adama, Ferran).
- Thumbnail: `make.py` now rounds the stair steps off the cut-out; add the man in front (`men`) when leaving him out cuts a hole in the man behind.
- Tool grew long hair (Tonali): it read black shirt stripes beside the neck as hair. Paint those stripes red in `in/<k>.png` first, say in the prompt that the hair stays short, new seed. Always compare hair and face with the photo.
- Socks: never trust the automatic socks on dark kits. Look at the legs with a grid and give `sockflat` + `sockpoly` (exact shapes, boots left out). `keepp` = polygon where the photo stays (a neighbour's leg, his hair).
- Thumbnail: `split` (people.jpg x) puts the half-and-half line on the middle of his body when he leans; two rows of players fill the picture better than one.
- A remade video under the same name: `helpers/relist.py <id>` before `ship.sh`.

## Tottenham 2019 Champions League final, with the manager at the end (31 Dec 2026)
Mikey sent the team photo himself (no web search tool here shows pictures, so when a photo exists but no page of it opens, ask him for it early). Final eleven: Lloris; Trippier, Alderweireld, Vertonghen, Rose; Sissoko, Winks; Alli, Eriksen, Son; Kane.
**A manager as twelfth man** (Mikey: "add Pochettino on the end and have him transform as well"). Scripts in `helpers/manager/`:
- Only a real, free photo of him in that job, whole body, facing the camera. Pochettino: Wikimedia Commons "Mauricio Pochettino 2016.jpg", credit "Дмитрий Голубович, soccer.ru, CC BY-SA 3.0". Say the credit to Mikey for the caption.
- Not enough grass at the side: klein extends the picture (`totx`: a 3:4 crop, the new part flat grey), blended in over 100 px with the light matched row by row.
- `cut.py` cuts him out by a hand line (dark coat on a dark crowd beats the automatic outline), `place.py` puts him beside the last man at the same height with a small shadow. When the picture gets wider, every polygon in team.json scales by old width / new width.
- He changes into the club's jacket of this season, not a match shirt. Old coat tails: put the real background back (`post.py`), and match the trousers above and below the edit's edge.
- `make.py` gives a twelfth man his own beat; the video is 15.0 s instead of 13.9.
**Hand repairs that saved a new run:** Bayern's T came out as "ATA" (old AIA letters kept): columns filled from the shirt's own stripes, squares drawn from the real shirt (`kane_son.py`). Wipe the old SPONSOR from `in/<k>.png` as well as the crest next time.


## Overperforming Premier League clubs, photo hunt (31 Dec 2026)
- **A club's own "match gallery" page from a European night is the best source**: wolves.co.uk has a clean 2400 px line-up from nearly every 2019/20 Europa League match (`/news/mens-first-team/<date>-<fixture>-match-gallery/`), newcastleunited.com has one from 2025/26, cpfc.co.uk from 2025/26. League matches have no team photo, so look only at European nights.
- `helpers/h.sh` scans a list of pages five at a time (`tag url` a line); `helpers/gal.cjs` opens pages in the real browser when a gallery is built by script.
- Looked, nothing usable: Brighton 2023/24 (own galleries emptied when the site was rebuilt; Ajax, Roma, AEK and Marseille pages show their own team), Leicester (lcfc.com galleries 404; Legia fan sites, Copenhagen), West Ham 2022 (one picture a page), Forest, Burnley, Southampton, Swansea, Fulham 2010, Everton. Their sites that refuse AI tools (nottinghamforest.co.uk, evertonfc.com, afcb.co.uk, fulhamfc.com, forzaroma.info, gol24.pl) are not used.
- Newcastle 2013 (Kharkiv, Wikimedia Commons, 700 px, CC BY-SA 3.0 Football.ua) exists, but nearly all of them have retired: a dull video.
- A photo over 2400 px wide needs no enlarger: resize `src.jpg` to 3700 wide as `up.png` (saves 9 minutes).
- `helpers/gz.py team x0 y0 x1 y1 out [zoom]` (env `G=.35` for black kits) brightens dark legs under a ruler: read the sock shapes straight off it.

## Wolves 2020 and Newcastle 2025: lessons (31 Dec 2026)
- **Look at `people2.jpg` for a man with only his head coloured** (Jiménez, Doherty's sleeves, Thiaw). The join then leaves his old shirt, or the thumbnail shows a floating head. Add his shirt to `fix.json` as a `fill` polygon before the join. The hand repairs are kept in `teams/fix/`.
- klein made Al Hilal blue grey over an orange shirt: tint the shirt in `in/<name>.png` to the new colour first, then ask for the pattern and badges.
- A kit photo with a ball or a model gives the player a ball: cut the shirt out on plain grey as `in/kit_<name>.png`.
- Orange slivers behind a man in front: `tint` with `h` on the man in FRONT, keep the polygon off ears and arms (skin has the same hue).
- `go.sh` is not executable: run `bash go.sh <team>`, keep its error log, and check the program is running before waiting for it (an hour was lost).

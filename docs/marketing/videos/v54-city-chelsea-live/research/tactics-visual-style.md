# Tactics visual style: what to copy (v54 City 3-3 Chelsea)

12 Dec 2026. Decoded from two reference videos in Harry's Drive. We copy the STYLE only: never their footage, logos, words or graphics.

Contact sheet (22 frames, each with its time): `.recordings/v54-live/style-ref/sheet.jpg` (not in git). Full-size frames: `.recordings/v54-live/style-ref/frames/f_<seconds>.jpg`. The videos are deleted.

## 0. Read this first: the "main" reference has no tactics drawings

- File `1qf0-5TN5...` ("EXPLAINED! How Real Madrid demolished Arsenal") is **not The Athletic**. It is a Sky Sports News "World Football Show" studio segment: 11:44 of two presenters at a desk, training-ground footage and a Champions League table. I saw all 145 change frames. **Zero drawings on footage. Zero tactics boards.** (Seen.)
- So every finding below comes from the second file, `1I1X-mg0...` ("Alonso Just Toyed With Iraola's Tactics", 8:31, Football Made Simple). That video IS a full tactics-visuals video, so it serves as the main reference.
- To decode The Athletic's style, Harry needs to drop a real Athletic video in the Drive. Then re-run this pass.

## 1. The overall shape (Football Made Simple, measured at 2 frames a second)

| Surface | Share of the video | Typical stretch | Seen |
|---|---|---|---|
| Top-down 3D board (dark) | about 68% | median 22 s, longest 47 s | measured |
| Match footage with drawings | about 28% | 3-15 s per clip | measured |
| Talking head (one man, mic, dark grey backdrop) | about 4% | only the outro, 07:51-08:10 | seen |
| Cut-away photo (manager's face) | 2 short shots | under 1 s each | seen |

- **The board carries the explanation. The footage proves it.** The pattern repeats: board shows the shape for ~20 s, then a 3-6 s real clip with drawings shows it happened, then back to the board.
- **Moves between them are hard cuts** (board at 139.12 s, footage at 139.25 s: no fade). One digital "glitch" wipe at 00:24 (green/black blocks) marks the end of the intro. (Seen in 8 fps strips.)
- **No freeze-frames were seen.** Drawings ride on the moving footage and track the players. (Seen in 2 clips at 8 fps.) Our build uses freezes (still + telestrate), which is the honest cheap version of this.
- **No ghost positions, no background dim/blur on footage.** The only blur is a box over the broadcaster's score bug (04:07): they hide TV graphics.

## 2. Every kind of drawing, with how it looks

Sizes measured at 720p (the source) and scaled to **1080p** (x1.5). Colours read from the frames (median of the most saturated pixels).

### On footage

| # | Drawing | Example | Look at 1080p | How it comes in |
|---|---|---|---|---|
| F1 | **Spotlight beam** | 01:10, 02:19, 04:31 | A soft white column (~225 px wide, ~30% white, fades to nothing at the top) from the top of frame down to the player. A pale yellow-green floor glow (`#BBC975`) at his feet, ~150 x 45 px ellipse. | Beam appears with the tag. Stays on him as the camera moves. |
| F2 | **Name tag** | 02:19, 02:54, 03:46 | Small black box (`#000000`, ~33 px tall), white bold CAPS (~21 px), a white slanted notch on the left edge. Sits ~50 px above the head. Tiny: never covers the play. | Pops on (1 frame). Tracks the player. |
| F3 | **Distance measure** | 02:19, 02:54 | Thin white line (~4 px, `#FDFFF1`) along the grass between two players' feet, with the number in the middle: white bold, ~48 px, slight dark shadow, e.g. "6.9m". | **Live:** the number counts down as they close (6.9 → 1.6 m in 2 s). |
| F4 | **Link lines (shape)** | 01:06, 04:07, 06:32 | Neon bar between players' feet: core ~13 px red `#F03956` (or blue `#3551BD`), black edge ~3 px each side. Each end sits in a **segmented ring**: a flat ellipse ~120 x 45 px, alternating red/black dashes, pale centre, soft glow. All flat on the grass in perspective. | A bright light **pulse runs along each bar** about once a second (65.4, 66.0, 66.9, 67.9 s). |
| F5 | **Floor glow only** | 04:11 | The F1 floor glow without the beam, on 3-4 players at once (a back line). Yellow-green, soft. | Fades on. |
| F6 | **Hand-style note on the grass** | 02:54, 03:06, 05:12, 07:42 | White condensed hand-lettering, 2-3 short lines, no box, **skewed to lie on the pitch** (rotated with the touchline). ~40 px. Words like "BARCOLA STILL SLOW TO TRACK". | Pops on. |
| F7 | **Highlight ring** | 02:54, 03:06 | Bigger segmented ring (white/red or yellow/black) at one player's feet. | Pops on. |

### On the board

| # | Drawing | Example | Look at 1080p | How it comes in |
|---|---|---|---|---|
| B1 | **The board itself** | 00:00, 01:17 | Dark charcoal pitch: centre `#4D4D4D`, edges `#171717`, then black (strong round vignette, like a spotlight on a table). Thin white lines (~3 px, `#B9B9B9`). Faint club crests in the margin. Small 3D "camera" props at the corners. | The camera **pushes in, pans and tilts** all the time (03:30 tilted, 05:00 zoomed to one flank). |
| B2 | **Player discs** | everywhere | ~54 px round tokens with the **player's face photo** inside, a team-colour rim (red `#E60000`, blue `#0000D5`, keeper green) and a thin white outer edge. Ball = small white football icon. | Discs **slide** between positions as the move plays. |
| B3 | **Key-player ring** | 01:17 | Bright yellow ring `#FEFF0F`, ~6 px, round the disc. | Pops on. |
| B4 | **Zone** | 01:17, 02:18, 05:00, 07:01 | Flat rectangle on the board. Amber (about `#C08A1E` at ~50%) for "space", strong green `#399C37` at ~85% for "the area they own". No outline. | **Fades in over about 0.5 s** (137.38 → 137.88 s). Holds 1.5-5 s. |
| B5 | **Arrow** | 03:30, 06:48 | White `#EEEEEE`, hand-drawn look, open chevron head, ~6 px. | Draws on. |
| B6 | **Dashed run** | 05:16 | Short red dashes between a player's spot and where he goes. | Draws on. |
| B7 | **Line link** | 05:43 | White bars joining a back line (like F4, flat). | Draws on. |

## 3. Text on screen

- **Very little text.** No title cards mid-video, no subtitles.
- "COMING UP..." (00:16): wide heavy sans, white, CAPS, bottom-right, no box.
- Section/promo line "INSIDE THE WORKSHOP" (05:42): same wide heavy sans, white, bottom-right.
- All the real labelling is the tiny black **name tags** (F2) and the **notes on the grass** (F6). The voice does the explaining.

## 4. How to copy this in our build

Our tools: `telestrate.py` draws on a still (rings, arrows, zones, lines, labels, a caption bar; yellow/red/white; Poppins ExtraBold). `play3d.py` has the 3D ground drawings (`analysis_draw`, already in perspective, 0.3 s fades, arrows draw on) and the top-down board (`board_frame`).

In priority order (biggest look-change for least work first):

| Pri | Drawing to copy | telestrate.py (stills) | play3d.py (3D + board) | What is missing |
|---|---|---|---|---|
| 1 | **Spotlight beam + floor glow** (F1, F5) | No | No | New `"spot"` overlay: a vertical gradient column + a soft ground ellipse at the feet. ~30 lines each. |
| 2 | **Small black name tag** (F2) | Partly: `label` is a big yellow callout | Partly: `tag()` exists | Add a `"tag"` style: black box, white CAPS ~21 px, slanted notch. Keep the big yellow label for the one key line. |
| 3 | **Distance measure** (F3) | No | No | New `"measure": [a, b]` → thin white ground line + "6.9m" text. In 3D the metres are real (from match coordinates); on a still they must be typed in. |
| 4 | **Neon link lines with segmented rings** (F4) | Partly: `line` = white bar with dots | Partly: `line` joins named actors | Restyle: thicker colour core, black edge, dashed ellipse rings at the ends, optional glow. The travelling light pulse is 3D/video only (needs frames). |
| 5 | **Dark board** (B1, B2, B3) | n/a | Partly: board exists, but green grass and flat discs | Charcoal vignette background, team-colour rim + white edge discs, yellow key ring. Faces in discs: we have our own player portraits (`player-portraits/` in Supabase Storage); use those, never theirs. |
| 6 | **Zone that fades in** (B4) | Yes (no animation on a still) | Yes (fades via `FADE = 0.3`) | Raise the fade to ~0.5 s; add a green "owned area" colour; drop the outline on the board. |
| 7 | **Note on the grass** (F6) | No: `text` is a top caption bar | No | New `"note"` overlay: white hand-style font, no box, rotated/skewed to the pitch lines. Needs one free hand-lettering font in `.recordings/fonts/`. |
| 8 | **Board camera moves** (B1) | n/a | No: board is a fixed flat map | Push-in / pan to one flank during a hold. A 2D scale+offset over time gets 80% of it; a true tilt needs the 3D camera. |
| 9 | **Arrow + dashed run on the board** (B5, B6) | Yes (dash option) | Partly: board arrows are solid only | Add `dash` to `board_frame` arrows; allow white. |
| 10 | **Drawings that track moving footage** | No (stills only) | Yes in 3D (drawings ride the replay) | On real broadcast footage this needs player tracking. Not worth it for v54: use freeze + telestrate on footage, and do the moving version in the 3D replay. |

**Pacing to copy:** board ~2/3 of runtime in ~20 s stretches; real clip with drawings 3-6 s; hard cuts between them; zones hold 1.5-5 s; one new drawing per spoken point, never more than ~3 on screen.

**Never copy:** their board's crest placement, the "COMING UP" wording, the FMS/Sky look, any broadcast frame. Credit line on our stills stays.

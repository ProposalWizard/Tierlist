# Knowitball short v20: Fans FC "In this town" (Version A, made)

- Stage: `check`. Made 1 Dec 2026: `knowitball-v20-fans-fc-in-this-town.mp4` (20.4 s, 1080×1920, 30 fps, -14.2 LUFS, peak -1.6 dBFS), `cover.png`, `contact-sheet.png`.
- Format copied from the "In this town" TikTok (decode kept outside the repo): "In this town + a strange rule + Here's the catch.", ONE word at a time in the centre, chunky pale-yellow letters with a thick black outline, a cut every 1 to 1.8 s on a sentence end, never silent. Their sound is not used.
- Voice: ElevenLabs v4 through Higgsfield, preset voice Callum. 1.15 credits, one take. Whisper read the take back word for word, and the finished video word for word (`build/vo-words.json`). Five pauses made longer (+0.2, +0.2, +0.6 after the goal, +0.3, +0.5 before the end card).
- Music: our own CC0 track `public/star/music/08-lobby.mp3` (the game's menu music), ducked under the voice. No trending or licensed sound. Quiet crowd under the match clips, the game's net sound on the goal.
- Gens: **0**. No AI images. Every picture is real: the game's 3D walk-out, two real match-engine clips, and the live page.
- Logo: the Fans FC logo (`public/home/site/fansfc-icon.webp`) is the site's own icon, used as given.

## Script (Version A)

| Time (s) | Voice-over | On screen | Picture (all real) | Sound |
|---|---|---|---|---|
| 0.0–3.7 | "In this town, the most-liked comment runs the football club." | Top line from frame 1 to the end card: "comment a club name 👇". Words one at a time; "club" bigger. | The game's 3D walk-out (`patch-notes/pages/0.150/clips/walk22.mp4`), three cuts: wide with the KNOWITBALL FC tunnel, the players, the tunnel again | Music in from frame 1 |
| 3.7–5.5 | "Here's the catch." | "catch" bigger | Fans FC logo pops in over a blurred walk-out | Pop on the logo |
| 5.5–7.7 | "We start in Sunday league." | Small tag "real match engine". "Sunday" bigger. | `patch-notes/pages/0.108h/clips/buildup-tiki.mp4`, two cuts (cut on "Sunday") | Quiet crowd |
| 7.7–10.62 | "The goal? The Premier League." | "Premier", "League" bigger; the game's own GOAL lands on "League" | `0.108h/clips/header.mp4`: the build-up, then the header and goal. The dev toolbar is cropped off; a dark band sits under the top line so the goal is never behind it. Two glitch frames in the source (163, 164) are skipped. | Net on the goal |
| 10.62–12.0 | "Day one." | Yellow ring round "Day 1 of 30". Tag "knowitball.co.uk/fans-fc · live now" | The live page knowitball.co.uk/fans-fc, captured 1 Dec 2026 at 390 wide (×3), panning down like a scroll, in a card | Whoosh |
| 12.0–14.22 | "And we don't have a name." | Ring round "Name TBD" on "name" | Same page, close on "Name TBD / vote on TikTok" | |
| 14.22–16.0 | "So, name our club." | Ring round the "6 Fans FC" row | The page's Sunday League Division 7 table (all 0s, Day 1) | |
| 16.0–18.3 | "Most-liked comment wins." | | The page's own line: "Can TikTok take a Sunday league club to the Premier League? The most-liked comment makes every decision." and its "Join the squad → Discord" button | |
| 18.3–20.4 | "Follow for more." | End card: Fans FC logo, "Join the squad:" and **discord.gg/4kvXDZRBnh** (biggest), "FOLLOW FOR MORE" | `build/endcard.html` | Pop, fade out |

VO: 43 words.

## Where each claim comes from (RUL-KIB-004)

| Claim | Source |
|---|---|
| Most-liked comment runs the club / makes every decision | The live page, 1 Dec 2026: "The most-liked comment makes every decision." |
| Start in Sunday league, aim for the Premier League | The live page: "Sunday League Division 7 · Day 1 of 30" and "Can TikTok take a Sunday league club to the Premier League?" |
| Day one, no name | The live page: "Name TBD", "Day 1 of 30" |
| Real match footage | The page: "Results come from the same match sim as our football game". The clips are that engine (v0.108h). |

## Post caption

In this town, the most-liked comment runs the football club. Day 1: Sunday league, and no name yet. Comment a club name - the most-liked one becomes our name. Join the squad: discord.gg/4kvXDZRBnh #football #sundayleague #fansfc #footballtiktok #knowitball

## Pinned comment

Name our club 👇 The most-liked comment by tomorrow becomes Fans FC's real name. Want your name on a shirt? Type /join-squad in our Discord: discord.gg/4kvXDZRBnh

No fake comments or accounts (RUL-KIB-009). Check before posting: the pinned comment says "by tomorrow"; change it if the vote closes at another time.

## How it was made (to redo it)

1. Live page: `build/pos.cjs` takes the full-page capture of https://knowitball.co.uk/fans-fc at 390×844, ×3, cookie banner dismissed, and prints where "Name TBD", "Day 1", the Fans FC row and the premise line sit. `build/rec.cjs` is the frame-by-frame scroll recording (not used in the final cut; the pan over the capture reads cleaner).
2. Clips: ffmpeg to JPG frames; `build/segs.json` is the edit (crops, cards, rings, tags).
3. `build/plan.py` (words → plan.json), `node build/overlay.cjs . 0 250` etc. (captions), `python3 build/compose.py frames` and `audio`, then ffmpeg.

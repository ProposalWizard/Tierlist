# Knowitball short v18: "What should we add next?"

- File: `knowitball-v18-what-should-we-add.mp4`. Size: 1080×1920 (9:16), 30 fps, H.264, AAC stereo (FACT-KIB-003). Length: 18.8 s (16.0 s play + 2.8 s end card). Loudness normalised to -14 LUFS.
- Cover: `cover.png` (4.6 s: the keeper's diving save, caption on).
- Format: the "comment your ideas" indie-dev TikTok shape (5.0M views, 19.2K comments): ONE fixed caption for the whole video, over real gameplay that looks like one take, no voice-over during the play, game sounds only. Our own words, our own footage.
- Footage: recorded fresh on 1 Dec 2026 from the real `/star-dev` career (signed-out dev build, offline squads), frame-stepped with `scripts/film/vclock.mjs` via `scripts/film/scenes/vgoal-multi.mjs` and `vgoal.mjs`. One hard cut, between two chances of the same seeded match (see the note under the table).
- Rules: no club badges and no player photos on screen (RUL-KIB-003): the match HUD shows club names as text only, the players are drawn. No "Ballon d'Or" on screen. Nothing claimed that is not live (RUL-KIB-004).
- Safe area: caption and end card stay inside x 64–950 and y 150–1536 (FACT-KIB-004).
- Voice: only on the end card, "Follow for more." (RUL-KIB-005), voice E (Chatterbox, offline) + humanise.sh (FACT-KIB-010); take 1 of 2, checked with faster-whisper ("Follow for more.").
- Engagement (Harry's standing rule, 1 Dec 2026): the caption asks a question (comments), a small "❤️ if you'd play it" pill comes up late in the play (likes), the end card's biggest line after the logo is the Discord.

| Time | Voice | On screen | Source |
|---|---|---|---|
| 0.0–7.0 | none (game sound only) | Caption, top, the whole play: "3 mates making the best / football game ever. / What should we add next? 👇". Take 1: 0–0, the chance, "Where do you strike it?", the shot, the keeper dives: SAVED. | Real gameplay, Scarborough v Chorley, 1 Dec 2026 |
| 7.0–16.0 | none (game sound only) | Hard cut to a chance of the same match (still 0–0): strike, GOAL 1–0 (Vance, assist Watkins), knee-slide celebration. | Same seeded match, second recording |
| 11.5–16.0 | none | Small pill under the score bar: "❤️ if you'd play it" | Engagement rule |
| 16.0–18.8 | "Follow for more." (from 16.35 s) | Knowitball banner; "Join the Discord / discord.gg/4kvXDZRBnh" (biggest line); green pill "knowitball.co.uk/beta"; "FOLLOW FOR MORE". | FACT-KIB-005, RUL-KIB-005 |

Note: the two takes come from two recordings of the same seeded first match (Scarborough v Chorley, 0–0 at both starts), so the score line runs 0–0, 0–0, 1–0 with no jump. Club names show as text only; no badges are on screen.

## Post caption

3 of us are building a football career game in the browser. You decide what goes in next 👇 #football #indiegame #gamedev #footballgame #knowitball

## Pinned comment (suggested)

Best idea goes in the next update — vote in our Discord: discord.gg/4kvXDZRBnh

Do not promise a date for any idea (RUL-KIB-004).

## How it was made
1. A production build (`NEXT_PUBLIC_STAR_OFFLINE_DEV=1 npm run build`, then `next start`), a fresh career seeded past the trial.
2. `node scripts/film/scenes/vgoal-multi.mjs <port> knee-slide <out> --seed seed.json --goals 2` (take 1, the save) and `node scripts/film/scenes/vgoal.mjs <port> knee-slide <out> --seed seed.json` (take 2, the goal): both play the match and take every chance for real (a drag at the far corner), with the game's own sound. Set `PW_CHROMIUM=/opt/pw-browsers/chromium` if the default Chromium path is missing. The seed needs `kib-cookie-consent` set, or the cookie banner covers the Play button.
3. ffmpeg (`render.sh` in the working folder): the takes (phone screen 780×1112 from the top, the strike card shifted to show the ball) scaled to 1080 wide under a black caption band, the caption and heart pill laid over as PNGs (rendered from HTML), the end card a still with the voice line.

Working files (outside the repo): `/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/v18/`.

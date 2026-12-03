# v18b · "We're trying to make the best football game ever. What should we add?"

Final cut of v18 after Harry's notes and the storyboard "Spotted" list (1 Dec 2026).
1080×1920 (9:16), 30 fps, H.264 + AAC, 17.8 s (15.0 s play + 2.8 s end card), -14.0 LUFS, 5.5 MB.
Captions: **CS-2** (docs/marketing/knowitball-editing-style.md, "Caption styles"): Anton keyword in #F0A858, Permanent Marker for the other words, each word lands with scale 140%→100% in 0.12 s, a small turn and motion blur; the keyword flashes #F4E6D8 for 2 frames.

## What changed from v18
1. One fixed top caption for the whole clip, in CS-2: "WE'RE TRYING TO MAKE THE / **BEST FOOTBALL GAME EVER.** / WHAT SHOULD WE ADD? 👇" (built word by word in the first 1.7 s, then still).
2. No voice during play. The only voice line is "Follow for more." on the end card (ElevenLabs v4, Callum, same voice as v17c).
3. The goal is now clear: the shot plays at 0.3× speed (motion-interpolated) while the camera pushes in on the goal, then the picture freezes on the frame the ball crosses the line with an orange ring round the ball, a flash, a boom, the net and the crowd.
4. "SAVED!" and "GOAL! 1–0" pops added (CS-2 keyword style). The game's own SAVED and GOAL banners were there all along but sat below the old crop.
5. The silent stretches are filled: a match crowd bed under the whole play, the keeper-save sound and a groan on the save, a riser into the goal, then crowd roars through the celebration. No gap under -40 dB longer than 0.4 s (was 1.6 s at the start and 4.5 s after the goal).
6. The celebration is punched in about 2× and follows the scorer, so the knee slide fills the frame.
7. The goal punch-in also hides the "PASS 0%" HUD for most of the second half of the clip.

| Time | Voice | On screen | Sound |
|---|---|---|---|
| 0.0–4.9 | none | Fixed caption builds; take 1 (0–0): the chance, the strike card, the shot; push in on the keeper's dive; "SAVED!" at 3.7 s | Crowd bed, kick, keeper save, groan |
| 4.9–8.2 | none | Hard cut to take 2 of the same seeded match (still 0–0): strike card, shot, camera pushes in on the goal | Crowd bed, kick |
| 8.2–9.4 | none | Slow motion (0.3×): the ball past the diving keeper | Riser, crowd rising |
| 9.4–9.9 | none | Freeze on the ball crossing the line, orange ring, flash; "GOAL! 1–0" | Boom, net, roar |
| 9.9–15.0 | none | Play resumes (1–0, confetti), then the knee-slide celebration punched in and followed; pill "❤️ IF YOU'D PLAY IT" from 11.3 s | Crowd roars |
| 15.0–17.8 | "Follow for more." (from 15.4 s) | End card: Knowitball banner, "Join the Discord / discord.gg/4kvXDZRBnh" (biggest), green pill "knowitball.co.uk/beta", "FOLLOW FOR MORE" (RUL-KIB-009) | Voice, whistle |

Rules: real gameplay only (RUL-KIB-002), club names as HUD text only, no badges or player photos (RUL-KIB-003), no feature claimed that is not live (RUL-KIB-004). Caption and pops inside x 64–950, y 150–1536 (FACT-KIB-004).
Checked: final mp4 transcribed with `scripts/screen-video/breakdown.py --model medium.en`: the only words are "Follow for more." at 15 s.

## Post caption

We're 3 mates making the best football game ever, in your browser. What should we add next? 👇 Best idea goes in.
Join the Knowitball Discord: discord.gg/4kvXDZRBnh
#football #indiegame #gamedev #footballgame #knowitball

## Pinned comment

Drop your idea below 👇 the most-liked one goes on our list. Vote and follow the build in our Discord: discord.gg/4kvXDZRBnh

Do not promise a date for any idea (RUL-KIB-004).

## How it was made (all in this folder; working files in git-ignored `.recordings/v18b-work/`)
1. Footage: the two v18 takes of the same seeded match (Scarborough v Chorley, 1 Dec 2026), `take-save.mp4` (keeper save) and `take-goal.mp4` (goal + knee slide), recorded with `scripts/film/scenes/vgoal-multi.mjs` / `vgoal.mjs` (see v18's script.md).
2. `python3 compose.py WORK plan` → `node overlay.cjs WORK 0 451` (CS-2 overlay, transparent frames from `overlay.html`) → `python3 compose.py WORK frames` (crops, punch-ins, slow-mo, freeze, ring, end card from `endcard.html`) → `python3 compose.py WORK audio` (sound bed, -14 LUFS).
3. `ffmpeg -framerate 30 -i frames/f%05d.jpg -i mix.wav -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart`.

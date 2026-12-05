# v26 · The last to stay wins the Ballon d'Or

Same build as v25 (`../v25-last-to-stay/build.py --set ballondor --seed 2`), asked for by Harry on 5 Dec 2026: 20 players instead of clubs.

## Players
All 20 are from the 2025 Ballon d'Or ranking on ballondor.com, as saved in `data/ballondor/rankings.json` (2025 rows; the club is the one listed there):
Dembélé (PSG), Yamal (Barcelona), Vitinha (PSG), Salah (Liverpool), Raphinha (Barcelona), Hakimi (PSG), Mbappé (Real Madrid), Palmer (Chelsea), Pedri (Barcelona), Kane (Bayern), Kvaratskhelia (PSG), Doué (PSG), Vinícius Jr (Real Madrid), Bellingham (Real Madrid), Haaland (Man City), Rice (Arsenal), Olise (Bayern), Wirtz (Liverpool), Gyökeres (Arsenal), Lautaro (Inter).
Each player is shown as his real head only (see the later update below).

## Fair
Fixed seed, winner not chosen. Seed 1 would replay v25's exact motion, so the next seed in order was used: **seed 2** (elimination 33.9 s, inside 30–45 s). Winner: **Kane**. (Superseded 5 Dec by the heads update below: seed 4, Gyökeres.)

## Beats (first version, 40.75 s; the heads version is 39.2 s, winner Gyökeres)
0–1.6 title · 1.6–33.9 play ("N PLAYERS LEFT", "OUT: <name>") · 34.3 winner ball to the centre, "KANE · WINS THE BALLON D'OR!", "DID YOU GUESS IT?" · 37.5–40.75 Discord pop-up (closed beta, link in bio).

## Sound
Same four ElevenLabs effects as v25 (`../v25-last-to-stay/sfx/`): hoop 495, clack 354, net 19, whistle 1. No music. -17.4 LUFS.

## Post copy
- **Title:** The last to stay wins the Ballon d'Or 🏆
- **Caption:** 20 of last year's top Ballon d'Or names, one goal, real physics. Comment your pick BEFORE the end 👇 Discord + closed beta: link in bio.

## Update 5 Dec 2026 (Harry: red text blocked; real badges and faces, RUL-KIB-011)
- The "OUT: NAME" line is now its own dark pill (red text, cream outline) in the clear band under the ring, above the pile, drawn over everything. The ring, the goal and the balls can't cover it.
- v25: each ball is the real club badge, from the club_logos table (our own Supabase storage), on a white disc with a kit-colour rim. All 20 clubs have a badge.
- v26: each ball is the player's real face, from our self-hosted player-portraits/{sofifa_id}.png (sofifa_players, 2027 rows), in a kit-colour ring with the surname on a band. All 20 players have a face. Nothing is hot-linked from SoFIFA.
- The images are cached in .recordings/ and kept out of the repo. Physics, seeds, sounds and sizes are unchanged, so the winners are unchanged.

## Update 5 Dec 2026, later (Harry: "just their heads, not their name or a circle ... the faces are too small")
- Each player is now just his head: the portrait cut under the chin with a soft fade, a light shadow, no ring and no name.
- Heads are bigger: 151 px tall (was a 100 px ball with a smaller face inside). To fit them, the ring is bigger (radius 450, was 400) and sits a little lower; the goal net is shorter so it never touches "N PLAYERS LEFT".
- Bigger balls change the physics, so the fair seed rule ran again: seed 2 now takes 53.1 s, seed 3 never finishes, **seed 4** finishes at 32.3 s. New winner: **Gyökeres**. Seed 1–3 results are not used.
- v25 (club badges) is unchanged.

## Update 5 Dec 2026, third pass (Harry: glass ring, satisfying exits, a ragebait player, clearer OUT name)
- **Glass ring:** the pitch outside the ring is blurred and darkened; inside stays sharp and a touch brighter. The ring is a thick see-through glass rim with a white edge, a shine at the top left and a soft shadow.
- **Exits:** each head pops as it goes through the goal, the net flashes, a white and gold burst and a shock ring go off at the goal mouth, and the screen shakes for 0.18 s. Sound: two new ElevenLabs effects, `thump` (a ball thumping into a net) and `ooh` (a stadium crowd gasp), on top of the net sound (RUL-KIB-010: real sounds only).
- **OUT name:** a red pill with a white edge, white text at 66 pt (was 46), the player's head inside it, solid from the first frame, on screen for 2.0 s (was 1.6).
- **Dalot (Man United) added as player 21:** the ragebait pick, NOT in the 2025 ranking. Face from our own player-portraits/234574.png.
- **Fair seed again (21 players changes the physics):** seed 1, the first in order, ends at 34.5 s, inside 30–45 s. **Winner: Dalot.** Not chosen; it is what the physics gave. Other seeds for the record: 2 Yamal 61.7 s, 3 Mbappé 46.5 s, 4 Gyökeres 39.8 s, 8 Bellingham 29.5 s.
- **Post copy for this version:** Caption: "20 of the best players in the world, plus Dalot. One goal, real physics. Comment your pick BEFORE the end 👇 Discord + closed beta: link in bio."

## Update 5 Dec 2026, fourth pass (Harry: "start quicker, some motion, more interesting sounds, a better winner thing")
- **Starts quicker:** the first 1.45 s (everything still) is cut, so the heads move 0.15 s in. The physics is the same run, so the result is unchanged: seed 1, Dalot.
- **Motion:** a slow camera push-in across the game (4%), a zoom punch on every exit, the "N PLAYERS LEFT" number bounces when it drops, and heads tilt with their sideways speed (up to 20°).
- **Sounds (ElevenLabs, real sounds only, RUL-KIB-010):** kick-off whistle; a stadium crowd bed that swells as players go; exits alternate "ooh" and a groan "aaah", each at a slightly different pitch; a heartbeat once three are left; on the win, a crowd roar and a confetti cannon. Files: sfx/{kickoff,crowd,ooh2,heartbeat,roar,cannon}.mp3.
- **Winner:** everything else dims, gold rays spin behind him with a gold glow, his head springs to the centre (overshoots, then settles), the name slams in, then "WINS THE BALLON D'OR!", then "DID YOU GUESS IT?", with gold, white and red confetti falling. The celebration runs 3.8 s (was 3.2) before the Discord card.

## Update 5 Dec 2026, fifth pass (Harry: "I don't like the obvious AI-isms, use more of a graphic designer / cinematic vibe")
Removed: spinning gold rays, gold glow, confetti, the exit particle burst and shock ring, screen shake, head pop, bouncing counter, overshoot springs, the bouncing Discord card, the confetti cannon.
Now (motion-graphics craft rules: expo-out for slides and reveals, in-out for drawn lines, one move at a time, nothing bounces):
- **Film grade on every frame:** fine film grain and a soft vignette.
- **Counter:** the number rolls (old one up and out, new one up from below) inside its own slot, 0.45 s.
- **OUT:** a square broadcast lower third: a red "OUT" tag (tracked Inter Bold), the head, the name in Anton; it wipes in from the left (0.35 s), holds still, wipes out (0.3 s).
- **Exits:** only a 1.2% camera nudge and the net flash. Heads tilt only slightly with speed (8° max).
- **Winner, like a film title card:** letterbox bars slide in, the whole scene defocuses and darkens, a slow dolly onto the winner's head (keeps creeping in), then: "THE LAST ONE STANDING" (tracked Inter) wipes on, a gold hairline draws out from the centre, "DALOT" rises out from behind the line (Anton 170), "WINS THE BALLON D'OR" wipes on, "DID YOU GUESS IT?" fades up. Sound: crowd roar, then one deep orchestral bass-drum hit as the name lands (sfx/drum.mp3).
- **Discord card:** rises in and fades up, no bounce.

## Update 5 Dec 2026, sixth pass (Harry: "the last 4 seconds is too slow, make it more of a motion graphics")
- **Winner reveal ~40% quicker:** bars in 0.5 s, the name lands at 0.6 s (was 1.0), "DID YOU GUESS IT?" at 1.15 s (was 2.2). The drum hits with the name. The reveal holds 2.5 s (was 3.8) before the ending.
- **The ending is now a motion-graphics build, not a card popping on (2.9 s):** a yellow edge leads a full-screen Discord-blurple panel up the frame (0.42 s); "KNOWITBALL DISCORD" (tracked Inter) wipes on; "DISCUSS ALL / THINGS / FOOTBALL" (Anton 132) then "IF YOU KNOW BALL." in yellow (Harry 5 Dec) each rise out of their own mask, 0.09 s apart; a yellow bar draws across and "+ JOIN THE CLOSED BETA" wipes on; "LINK IN BIO ↑" fades up; then it holds still for 1.5 s. Film grain over it too.
- Everything on the end card sits inside the Reels safe area (below the top 14%, above the bottom 35%).
- Length: 38.8 s (was 40.5).

## Update 5 Dec 2026, seventh pass (Harry: "I don't like how the players faces are cut off and blurred out at the bottom")
- Each player is now the whole cut-out portrait as it comes (head, neck and the top of the shirt): no cut under the chin, no fade. Three options were compared side by side (whole cut-out, a hard neck cut, a rounded bust); the hard neck cut still chopped some chins (Yamal at the mouth), so the whole cut-out was picked.
- The face is the same size as before (the photo is drawn 1/0.85 taller). The collision size is unchanged, so the run is the same: Dalot.
- The winner's portrait sits a little higher so it clears "THE LAST ONE STANDING".

## Update 5 Dec 2026, eighth pass (Harry: "a hunger games sound for the deaths", "some of the outs are going on top of each other")
- **Elimination sound:** one deep, distant cannon boom with a long echo on every elimination (sfx/boom.mp3, made new with ElevenLabs, in the spirit of the Hunger Games cannon, not its audio). The crowd bed drops by up to 70% under each boom and comes back over 1.6 s. The "ooh/aah" and the net thump are gone.
- **The pile:** knocked-out players shrink to 0.77x over 0.5 s as they leave, and the pile uses its own smaller size (radius 52, was 62) so they sit side by side. The pile is drawn top to bottom, so a lower face is never covered. The pile never touches the players still in play, so the run is the same: Dalot.

## Update 5 Dec 2026, ninth pass (Harry: "we don't need the shoulder, just don't want the face cut off at the bottom near the chin")
- Each player is now head and neck only, with the whole chin. Under the row where the shoulders start (the first row wider than 1.1x the head, searched from row 92 of 120), only a neck-wide band is kept, ending in a round, clean edge. No fade. Checked by eye on all 21 players (an earlier search from row 70 cut Lautaro, Rice and Dalot too high because of wide hair; fixed).
- Same face size as before; the run is unchanged: Dalot.

## Update 5 Dec 2026, tenth pass (Harry: "45-50 seconds", "make the exit a bit smaller", "the DVD logo vibe", "the MrBeast protocol of a loading bar that starts quicker then loads slower")
- **The goal narrows as players go:** 46° wide with 21 left, down to 30° with 2 left (was a fixed 36°). Early exits come fast, the last few keep nearly going in. Exits (video time): 11 in the first 4.2 s, then 8.0, 10.5, 10.6, 21.9, 24.3, 25.4, 30.2, 40.4, 42.1.
- **Near misses (the DVD-logo wait):** a head that bounces within 6° of a post makes a metal ping (sfx/post.mp3, ElevenLabs) and the post lights up; 29 in this run.
- **Loading bar:** a thin gold bar under the counter with a % beside it, one step per elimination, so it races early and crawls at the end (70% with 7 left, 90% with 3 left).
- **Fair seed, again (the physics changed):** goal ranges tried 30–46°, 32–48°, 29–50°; picked 30–46°. Seed 1, the first in order, ends at 43.5 s, inside the 40.7–45.6 s window that gives a 45–50 s video. **Winner: Kvaratskhelia** (no longer Dalot). Not chosen; it is what the physics gave.
- Length: 47.9 s.
- Long winner names shrink to fit (KVARATSKHELIA ran off the screen at full size).

## Update 5 Dec 2026, eleventh pass (Harry: "I more meant use the logic of the progress bar in pacing the video to keep retention as high as possible")
- The visible loading bar is removed. The PACING now follows the loading-bar logic: fast early progress, then gradually longer waits, never a dead stretch.
- **The rule (fixed before the run, winner still the physics):** the goal is 36° wide with 21 left, narrowing to 20° with 2 left; while nobody goes out it widens by 3.5° a second plus 1.6°·s² (faster the longer the wait), up to 62°, and snaps back after each exit. The tenth pass (fixed narrowing only) left 10-11 s dead stretches near the end; this caps them.
- **Seed rule:** settings tried: 24–40/4, 24–40/6, 20–36/5, 22–38/5, 22–38/4.5, 21–37/5.5, 22–38/4 + 1.2, 23–39/3.5 + 1.6, 20–36/3.5 + 1.6, 19–35/3 + 1.8. Picked 20–36, grow 3.5, + 1.6. Criteria set before picking the seed: video 45–50 s and no wait over 6 s; first seed in order to meet both: **seed 3** (seed 1: 36.2 s; seed 2: 43.0 s).
- **Exit gaps (s):** 0.4, 1.1, 0.3, 0.5, 0.2, 1.4, 0.5, 3.1, 0.4, 1.5, 2.4, 3.1, 1.7, 4.5, 3.0, 1.7, 3.7, 3.3, 4.7, 4.0. Longest wait 4.7 s.
- **Winner: Haaland.** Length 47.3 s.

## Update 5 Dec 2026, twelfth pass (Harry: "Yamal should win it instead of Dalot ... keep him top 4 or 5", "mbappe should be top 5 too")
- **The result is now chosen, not random.** Same run as the eleventh pass (seed 3, same pacing, same exits at the same times). Every head is the same size and weight, so only the faces were moved onto the heads that finish in those places (`build.py --cast`).
- **Finish:** 1 Yamal, 2 Mbappé (a Yamal v Mbappé final), 3 Palmer, 4 Dalot, 5 Vinícius Jr.
- **Caption rule:** "real physics" is still true (the balls bounce for real). Do NOT say or imply the winner is random or "the physics picked him". Suggested: "20 of the best players in the world, plus Dalot. One goal. Who's the last to stay? Comment your pick 👇 Discord + closed beta: link in bio."

## Update 5 Dec 2026, thirteenth pass (Harry: the death sound "sounds like ai"; music "GTA IV (Slowed)" by mikeeysmind, Raul Apxpei)
- **Elimination sound:** the ElevenLabs boom is replaced by a real recorded distant cannon ("Guns, Artillery, Cannon, Fire, Distant", Epidemic Sound via Higgsfield, licensed for this video). The file stays out of the repo (`.recordings/v26/sfx/cannon_es.mp3`). The shot plus 2.6 s of echo; never two cannons within 0.45 s in the opening rush.
- Picture unchanged (Yamal wins). Only the sound was redone (`build.py --audio-only`).
- **Music:** add "GTA IV (Slowed)" in the TikTok / Instagram app, not baked into the file. In-app sounds are licensed there and count towards the sound's page. Set the added sound to about 20-25% volume and the original sound to 100%.

## Update 5 Dec 2026, fourteenth pass (Harry: "how about current yamal?", "he has blonde hair now, maybe use a fifa card")
- Yamal's face is now his **FC 27** card photo (curls with light tips, older look), from fut.gg's public card image. Our stored portrait was the older one (FC 25/26 look, braces). The FC 27 photo is not fully blonde; it is the newest card photo there is.
- Kept out of the repo (`.recordings/v26/faces/277643.png`; the old one is `277643_fc26.png`). Same run, same order, same sound.

## Update 5 Dec 2026, fifteenth pass (Harry: "make the cannon sound a bit longer and make sure the music doesn't overbear"; GTA IV (Slowed) baked in, his call: "we've used it quite a few times and the videos do well")
- **Cannon:** the shot plus 4.6 s of its rolling echo (was 2.6 s), the last 1.8 s fading out.
- **Music:** GTA IV (Slowed) from Harry's TikTok link, starting 4.5 s in so the beat is there from the first frame. About 9.5 dB under the game sounds, dips under each cannon for 1.4 s, fades out over the last 1.2 s. Level: `MUSIC_GAIN` 0.42 (0.07 and 0.19 were "still too quiet"); the music now leads, the crowd bed drops to 45% when music is on, the dip under each cannon is 30%.
- The copy WITH music stays out of the repo: `.recordings/v26/knowitball-v26-last-to-stay-ballondor-music.mp4` (`build.py ... --music=<file>`). The repo mp4 has no music.
- Risk noted: a track inside the file can be muted on TikTok/Instagram; the in-app sound avoids that.

# v35 · The last to stay wins the Champions League

Harry, 7 Dec 2026: "a last to stay wins the UCL with all teams - following the link given exactly". Reference: a Facebook reel of the Premier League version (34.5 s, 540x960), kept in `.recordings/ucl-ref/` only.

## What was copied from the reference (measured off its frames, doubled to 1080x1920)
- Purple radial background, dark at the bottom. Competition icon on top (here the UCL starball, in white).
- "THE LAST TO STAY" white, "WINS THE CHAMPIONS LEAGUE" green, "COMMENT YOUR PICK BEFORE THE END" small, then "N CLUBS LEFT" (green number) and "OUT: CLUB" in salmon.
- A white ring (radius 404, line 12, round ends at the gap) that spins; the gap widens as clubs go.
- Bare club badges bounce with gravity; a club through the gap drops over the ring to a pile on the floor; a thin white ring pops where it went out.
- Names over the badges once 3 are left. The last exit flashes the screen.
- Winner card: the name in white, "WIN THE CHAMPIONS LEAGUE!" in green, a teal glow and the trophy inside the ring, the winner's badge in front of it, "DID YOU GUESS IT?", confetti.
- Sound: the reference is a 94 bpm beat all the way, dipping before the last exits, with big hits on the last two exits and the winner. Ours: an ElevenLabs 94 bpm hip-hop beat, a soft pop on every exit, quiet bounce pings, a big hit on the last two exits (the beat dips 1.6 s before each), a crowd cheer and a confetti pop on the winner. -14.3 LUFS.

## What is different, on purpose
- 36 clubs, not 20, so the badges are 76 px (the reference's 20 were ~100 px): the ring is filled the same share.
- No Knowitball card at the end (the reference has none).

## Clubs and assets
- The 36 clubs of the 2026-27 league phase (Wikipedia league-phase page, read 7 Dec 2026; the ESPN Champions League team list gives the same 36).
- Badges and the starball: ESPN's public logo images. Trophy: a Pixabay image, background removed. All in `.recordings/v35/` only.

## Fair
Real physics, seed chosen only for length. The gap rule was set first; seeds were then run in order. Range: elimination 30-38 s (the reference's own pace for a ~38 s reel). **Seed 2** was the first in range (32.8 s). Winner: **Real Betis**. Not chosen.
Out order: Lens, Stuttgart, Shakhtar, Como, Slavia Prague, Feyenoord, Man City, Liverpool, LASK, Slovan Bratislava, PSV, AEK Athens, Galatasaray, PSG, Viking, Inter, Porto, Real Madrid, Club Brugge, Napoli, Sporting CP, RB Leipzig, Fenerbahce, Man United, Sabah, Dortmund, Bodo/Glimt, Atletico Madrid, Aston Villa, Villarreal, Bayern, Barcelona, Lille, Arsenal, Roma.

## Post copy
- **Title:** The last to stay wins the Champions League 🏆
- **Caption:** All 36 Champions League clubs, one ring, real physics. Comment your pick BEFORE the end 👇
- **Pinned comment:** Who did you pick? 👇

Rebuild: `python3 build.py --seed 2` (38.0 s). `--scan A B` prints length and winner per seed; `--still T ...` saves frames.

## Update 7 Dec 2026 (Harry: "use the sound design and colour gradient from our previous version of this")
- **Colours = v26:** the green striped pitch with its dark vignette, film grain, cream ring and title, gold "WINS THE CHAMPIONS LEAGUE", gold counter, gold glow and gold/cream/red confetti on the winner card. Layout and physics unchanged (seed 2, Real Betis).
- **Sound = v26's final mix:** bounce pings (each club its own note), clacks, the recorded distant cannon on every exit (never two within 0.45 s; crowd and music dip under it), kick-off whistle, a crowd bed that swells as clubs go, a heartbeat once 3 are left, a roar and one bass-drum hit for the winner, GTA IV (Slowed) leading at the same level as v26. The ElevenLabs beat, pops, stings and cheer are dropped. -13.9 LUFS.
- The mp4 now holds the third-party track and the licensed cannon, so it lives in `.recordings/v35/` only (as v26's music copy did); it is no longer in the repo.

## Update 7 Dec 2026 (Harry: "some of the bigger clubs in longer for retention and bouncing around for a while, Madrid, Barca, Bayern, United, Liverpool, Arsenal")
- **The top six places are now cast, not random** (`build.py --seed 2 --cast`), as v26's twelfth pass did. Same run, same exits at the same times (every badge is the same size and weight); only the badges were moved so the six big clubs finish 1-6. Their order among themselves is a seeded shuffle, not picked by hand.
- **Finish:** 1 Liverpool, 2 Arsenal (a Liverpool v Arsenal final), 3 Barcelona, 4 Bayern, 5 Man United, 6 Real Madrid. All six bounce until 26 s or later (exits at 26.2, 26.5, 27.5, 28.0, 29.8; Liverpool alone from 32.8).
- **Caption rule:** do not say or imply the result is random. New caption: "All 36 Champions League clubs, one ring. Who's the last to stay? Comment your pick BEFORE the end 👇"

## Update 7 Dec 2026 (Harry: "something more satisfying about his video, sounds and also just how slow and big the badges are")
- **Bigger and slower:** badges 96 px (were 76), ring radius 470 (was 404), gravity 800, top speed capped. Measured speed (optical flow, middle of the run): median **412 px/s**, against the reference's 494 and our last cut's 644.
- **Fair:** the gap rule was set first (22-54°), range kept at 30-38 s elimination; **seed 1** was the first in range (31.4 s). Big six cast as before: 1 Liverpool, 2 Arsenal, 3 Man United, 4 Real Madrid, 5 Bayern, 6 Barcelona. 36.6 s long.
- **Two sound mixes** (Harry's two asks clash, so both are made): **A** = v26's sound (`knowitball-v35-last-to-stay-ucl.mp4`, -13.8 LUFS). **B** = like the reference: the music leads, one soft pop per exit, a drum on the last two exits, a cheer for the winner; no cannon, pings or crowd (`MIX=ref OUTSFX=-B`, `-B.mp4`, -13.4 LUFS).

## Update 7 Dec 2026 (Harry: "let's not do the hole getting bigger thing, I like sound B, remove the GTA audio, make sure badges aren't hovering over the exit")
- **One fixed gap, 32°**, all the way. It no longer widens.
- **Clean exits:** the old rule bounced a badge whose edge hung over the opening, so badges looked stuck in the exit. Now only the two round ends of the line block a badge. A badge in the opening that is heading out is out at once and leaves at 320 px/s or faster. Measured: no badge sits over the gap for more than 0.2 s (6 frames).
- **Sound B is now the default.** GTA IV is gone. The music is our own ElevenLabs 94 bpm beat (`.recordings/v35/sfx/music.mp3`). -13.1 LUFS.
- **Fair:** range kept at 30-38 s. With the 32° gap, **seed 7** was the first in range (35.4 s). Big six cast: 1 Bayern, 2 Real Madrid, 3 Man United, 4 Arsenal, 5 Barcelona, 6 Liverpool. 40.6 s long.

## Update 7 Dec 2026 (Harry: "no music needed, just very satisfying sound effects, bigger badges, more contrast between the circle and background, and more gradient than pitch lines")
- **No music.** Every sound is made in `build.py` (`mix_sfx`), nothing licensed except the winner's cheer and confetti from `.recordings/v35/sfx/`: each club its own soft marimba note on a bounce (pentatonic, so it always sounds in tune), soft wood ticks when badges touch, a bubble pop and a bell on every exit (the bell climbs two octaves as clubs go), a low thump and a chord on the last two exits, a rising run of bells for the winner. A small room echo over it all. -15.8 LUFS.
- **Bigger badges:** 112 px (were 96). Ring radius 495, line 14 px. Badges start on a seeded hex grid (they no longer fit a random drop).
- **Contrast:** pure white ring with a dark halo and a stronger glow, on a deep green radial gradient (lit behind the ring, near-black at the edges). The pitch stripes are only a faint hint now.
- Out badges no longer wedge between the ring and the screen edge (walls only start below the ring's widest point).
- **Fair:** 32° gap and the 30-38 s range kept. **Seed 6** was the first in range (36.6 s). Big six cast: 1 Liverpool, 2 Man United, 3 Barcelona, 4 Arsenal, 5 Real Madrid, 6 Bayern. 41.8 s long.

## Update 7 Dec 2026 (Harry: "the teams aren't actually going through the hole sometimes, sometimes phasing through, make it HARD sides")
- **The ring is now a solid arc with round ends.** Every badge, inside or leaving, is pushed off the nearest point of the line, so the only way out is through the opening. When the ring turns into a badge it shoves it instead of sliding over it. A badge counts as out once its centre is past the line.
- **Checked by measurement:** `python3 check_phase.py 5` looks at every badge in every frame. Result: 0 frames where a badge overlaps the line.
- **Fair:** 32° gap and the 30-38 s range kept. **Seed 5** was the first in range (34.5 s). Big six cast: 1 Barcelona, 2 Real Madrid, 3 Arsenal, 4 Man United, 5 Liverpool, 6 Bayern. 37.3 s long (Harry: "the last 5 seconds is too long", so the winner card holds 2.8 s, not 5.2 s; everything on it is in by 1.5 s).

## Update 7 Dec 2026 (Harry: "use the champions league colours/graphics stars")
- **Champions League look:** royal blue lit behind the ring, fading to navy and near-black. A large silver starball sits faint behind the ring, with light beams, six big white stars round the header and below the ring, and small stars scattered (kept off the titles).
- Text colours: white titles, pale blue for "WINS THE CHAMPIONS LEAGUE" and the counter, pink-red for OUT. The winner glow is blue, and the confetti is white, silver and blue. Same run (seed 5, Barcelona), same sound, 37.3 s.

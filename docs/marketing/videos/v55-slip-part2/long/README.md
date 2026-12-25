# v55 long: "Why Is Bellingham Always On The Floor?" (The Slip, Part 2)

16:9 YouTube follow-up to the Cunha slip (v31). Script and sources: `../script.md`. Why Cunha worked: `../why-cunha-worked.md`.
Look: the v32 Tifo print kit (`../../v32-raphinha-explainer/long/kit32.py`, imported, not copied), 3D men marked ILLUSTRATION,
chapter bar, Tifo captions with the spoken word in green. Media lives in `.recordings/v55-slip2/` only (never in git).

## Build (AI guide voice)

| Step | Command | Makes |
|---|---|---|
| 1 voice | `python3 vo55.py` | `voice/lines/Lnn.mp3` + word times (ElevenLabs, needs `ELEVENLABS_API_KEY`) |
| 2 times | `python3 timings55.py` | `timings.json` + `voice.wav` (one table drives scenes, captions and the music) |
| 3 checks | `python3 build55.py --cuts` · `--sheet` · `--still 12.5 40` | cut sweep (0 shots under 1.2 s), captions on every line, pictures in the scratchpad |
| 4 picture | `python3 build55.py --picture --procs 4` | `picture.mp4`, rendered per chapter and cached |
| 5 sound | `python3 mix55.py --mux --name knowitball-v55-slip2-long-v3.mp4` | voice + one music bed 14.5 dB under, no sound effects, -14 LUFS |

## v6.1 (25 Dec 2026): sound effects, and the drop-in proved
Same picture as v6 (copied, not rendered again), new sound. **The "no sound effects" line in the table above is retired: asked for in the 25 Dec brief.**
- `sfx55.py` plays every scene without drawing it and reads the moments off the men and the ball: a foot meets the ball, a body reaches the grass, the
  net, the crowd, the counter, a score card, a whip pan. So a new voice moves every sound with its picture. `python3 sfx55.py` prints the list.
  Every sound belongs to something on the screen (RUL-KIB-010). Volumes are in `SOUNDS`, removed ones in `SKIP`.
- `mix55.py`: effects drop 5 dB under his words and are held about 10 dB below them; music and crowd stop before the hook question and before the verdict.
  `--no-sfx` = voice and music only. `--onto <film.mp4> --name <new.mp4>` puts the mix on a finished film (never over an old one).
- `fit55.py`: makes a pause a little longer wherever Harry's pace would leave a shot under 1.2 s (the Welbeck fault). `drop_in.py` runs it.
- `python3 drop_in.py <any reading> --test` proves the whole chain on a small copy. `build55.py --final` now refuses to write over a file.
- `split_take.py` cuts on loudness (the v56 method): a false start is thrown away, long pauses are closed, and a line he forgot stops the build. In the
  25 Dec test the old cutter left two false starts in and used silence for a missing line.
- The short for this case: `../short-v2.md`, `../short/short55.py` (same men, grounds and sounds, cameras set for 9:16).

## v6 (24 Dec 2026): the case for and against, and film shots

Harry on v5: *"Hook 1 cheating ... re-look at every single video ... re-script redo the visuals"*. Script: `../script.md` (38 lines, 660 words,
word for word `../script-v6.md`; the v5 script is `../script-v5.md`). 3:37, six chapters: the charge, the case against, the case for, the doubters, the
penalty, the verdict. New evidence: a study of men going down hurt at Euro 2016 (Nandi et al., Football Studies, 2026; we read the abstract only).
- **`film55.py`: the film renderer.** A stadium bowl (two tiers of people, LED boards, roof lamps), the full pitch, or a training ground with trees; soft
  background, the v56 grade. Men are solid lit shapes in one depth buffer with real shadows; plain drawn heads. `PLACES` holds the eleven places (light, crowd, grass).
- **`anim6.py`: how the men move.** Clips on the shared skeleton. Men now LIE on the grass (own pelvis height), hands, knees and feet stop at the grass, elbows bend
  forwards (part 1's viewers saw they did not). `python3 anim6.py` checks every clip for limbs through the body (RUL-3D-005).
- **`scenes6.py`: the 74 scenes (79 shots with the chapter cards)** and `SHOTS`, the list of what starts on which word. A change of place = a whip pan (0.5 s, 0.3 s in the opening); another angle of the same moment = a hard cut.
  `scenes55.py` stays: the shared cards, the press stills, the wall, and the v5 scenes. build55.py picks scenes6 when the timings hold line N10.
- **The overlap check** now also uses the men's true shape: no word may sit on a man.
- **`build55.py --patch`** redraws only the seconds that changed in a finished film and copies the rest (RUL-KIB-015).
- The default run folder is now `.recordings/v55-slip2/v6`. An older cut: `export V55_RUN=.recordings/v55-slip2/v5`.
```
python3 vo55.py /home/user/Tierlist/.recordings/v55-slip2/vo_v6      # only missing keys are made (new: O3b, N1 to N10)
python3 timings55.py --v6
python3 build55.py --cuts && python3 build55.py --check --step 8 --procs 2 && python3 mix55.py
python3 build55.py --final ../../../../../.recordings/v55-slip2/v6/mix.wav ../../../../../.recordings/v55-slip2/knowitball-v55-slip2-long-v6.mp4 --procs 2
```

## v5 (18 Dec 2026): a new opening, the guide voice again

Harry on v4: *"the voice sucks and the first 30 seconds of the video sucks"*. Then, on the plan: *"what u said is the changes but i'd also
then back that up with showing the other players in 3d doing the same and then asking a general open question like is this technique
really that good? or smth more interesting"*.
- **Voice:** NOT the clone. The guide voice (vo55.py default, ElevenLabs Axell, as v3.1) reads every line, so Harry can judge the picture
  and then record the whole voiceover himself from `prompter/teleprompter.html` (64 lines, about 958 words).
- **Opening (0:00-0:29), script keys H1, O1, O2, O3, Q1, PR:** Bellingham down three times in 3D (shot, pass, slide tackle) under the title
  question; Cunha (part 1) and the four players the comments named (Mbappé, Pulisic, Dzeko, Welbeck), one 3D beat each with a name tag;
  the real Alavés still; the hook question ("So is it cheating, or the reason he's one of the best players in the world?") over all six
  men on the grass; then part 2's proof in ONE beat. H2, H3 and P1-P4 are cut. Everything after 0:29 is v3.1's lines and picture.
- Files: v3.1 and v4 are not touched. Guide lines in `.recordings/v55-slip2/vo_v5/` (v3.1's lines linked in, only the 5 new ones made),
  everything else in `.recordings/v55-slip2/v5/`.
```
python3 vo55.py /home/user/Tierlist/.recordings/v55-slip2/vo_v5      # only missing keys are made (delete Lnn.json to remake one)
python3 timings55.py --v5                                             # 0.25 s beat after each name in O2 (every 3D beat over 1.2 s)
export V55_RUN=/home/user/Tierlist/.recordings/v55-slip2/v5
python3 build55.py --cuts && python3 mix55.py
python3 build55.py --final $V55_RUN/mix.wav ../../../../../.recordings/v55-slip2/knowitball-v55-slip2-long-v5.mp4 --procs 4
```
Sync pass (18 Dec): each player's beat starts ON his name (word times, 0.03 s before), the O2 caption breaks before "Kylian" (`CAP_BREAK` in
build55.py) so a name never shows before his face, every player is already falling or skidding while his name is said, and the proof beat
has a slow push-in with three real comments landing one by one.
`--final` renders in one pass with the sound, no sections or picture.mp4: about half the disk (the disk had 2.1 GB free on 18 Dec).
`split_take.py` now reads its line list from `../script.md`, and turns numbers whisper writes as digits ("235,000", "64") back into words,
so the PR line matches (0.95, was 0.65). `drop_in.py` writes to `.recordings/v55-slip2/harry_run/`, never over another cut.

## v4 (18 Dec 2026): Harry's ElevenLabs voice CLONE reads every line

Harry: "no I meant use 2 for the full bellingham video" (2 = the clone on eleven_multilingual_v2; RUL-KIB-019, knowitball-explainer §8b rule 21).
Every v3.1 picture decision is kept; only the voice and the timing change. v3.1's files are not touched: v4 lives in `.recordings/v55-slip2/v4/` (V55_RUN).
No facecam in this video, so no line needs Harry on camera.
```
python3 vo55.py --clone            # .recordings/v55-slip2/vo_clone/lines/Lnn.mp3 + alignment (voice ISo8kyWKQQ06muEuLa7A, stability 0.45,
                                   # similarity 0.85, style 0.2, speed 1.05), then EVERY line checked with ElevenLabs scribe_v1 against the script
                                   # (numbers written as digits and centre/center count as the same). Delete Lnn.json to remake a line; old takes
                                   # are kept in vo_clone/rejected/. Respellings only where scribe heard a name wrong: CLONE_SAY.
python3 timings55.py --clone       # trim (0.04 s lead, 0.12 s tail), EQ-matched to Harry's real voice (v56 v6), lines evened +-3 dB, voice -21.5 LUFS,
                                   # a 0.25 s beat after each name in C2 -> v4/timings.json + v4/voice.wav + v4/lines/
export V55_RUN=/home/user/Tierlist/.recordings/v55-slip2/v4
python3 build55.py --cuts && python3 build55.py --picture --procs 4
python3 mix55.py --mux --name knowitball-v55-slip2-long-v4.mp4
python3 chapters55.py              # chapters for ../upload.md (the v4 times)
```
Same gaps as v3.1 (0.36 s, 0.5 after a question, 1.45 at a chapter, the comment-card reading beats in `AFTER`). Lines are laid one after the other, so no two overlap (no echo).

## Harry's voice: two takes, about 10 minutes

| | He reads | Save it as | Claude runs (from this folder) | Out comes |
|---|---|---|---|---|
| Long film | the 38 lines of `../script.md`, 660 words, about 5 minutes | `.recordings/v55-slip2/takes/harry-long.m4a` | `python3 drop_in.py <that file> --procs 2` | `.recordings/v55-slip2/knowitball-v55-slip2-long-harry.mp4` + new chapters for `../upload.md` |
| Short, both versions | the 9 lines of `../short-v2.md`, then line 10 (version B's opening), under a minute | `.recordings/v55-slip2/takes/harry-short.m4a` | `python3 drop_in.py <that file> --short --procs 2` | `knowitball-v55-slip2-short-harry-A.mp4` and `-B.mp4` in the same folder |

**The same two commands without the whooshes** (Harry's call: RUL-KIB-010 is against them, SKILL.md rule 15 asks for one under each whip pan). Run from this folder:
```
python3 drop_in.py /home/user/Tierlist/.recordings/v55-slip2/takes/harry-long.m4a --procs 2 --drop whip
python3 drop_in.py /home/user/Tierlist/.recordings/v55-slip2/takes/harry-short.m4a --short --procs 2 --drop whip
```
- The log must say `LEFT OUT: whip: 42 sounds gone` for the long, 13 for short A, 12 for short B. `--drop whip,tick` takes the counter's clicks out too. A wrong name stops before any work.
- Checked 25 Dec with the guide voice, sound only: all three at -14.1 LUFS, peak -1.5 dBTP; every other sound has the same time and level.
- Film already rendered and he changes his mind? Long film, new sound on the same picture, no render: `V55_RUN=/home/user/Tierlist/.recordings/v55-slip2/harry_run python3 mix55.py --drop whip --onto <full path of the film> --name <new name>.mp4`.

**Harry does 3 things:**
1. Long lines: open the teleprompter: https://htmlpreview.github.io/?https://github.com/ProposalWizard/Tierlist/blob/Harry/docs/marketing/videos/v55-slip-part2/long/prompter/teleprompter.html
   (or download `prompter/teleprompter.html` and open it in a browser). Space starts and stops it; arrow keys change speed. Short lines: read them from the chat.
2. One recording for the long lines, one for the short. Any phone or mic (m4a, mp3, wav, mov, mp4), a quiet room, a 1-second gap between lines.
   Fluffed one? Stop for a second and say the WHOLE line again; only the last full reading is used.
   Two places want a small beat: between the names in O2 ("Kylian Mbappé. Christian Pulisic. Edin Dzeko. Danny Welbeck.") and after "So is it cheating," (Q1, and B2 in the short).
3. Send both files to the chat (or Drive) and say "v55 takes are in".

**What the command does:** cleans the take, cuts it into lines, re-times every scene, caption and sound to his reading, mixes, renders. Nothing older is ever
written over; a second render gets `-2` on its name.
- A line it can't find: it stops and names it, the rest is saved. He reads just that line again, and the same command runs on the small file with `--pickup`.
- Short: A is made first. If line 10 is missing, or he reads too slowly for "in forty seconds" (more than about 38.5 s of voice), it makes A only and says why.
  He reads just that line again: `python3 drop_in.py <small file> --short --pickup --only B`.
- `CHECK BY EAR` in the log = listen to that line before posting (whisper could not read it, or it ran long).
- `--test` runs the whole chain in its own folders (`harry_test`, `short_harry_test`).

**Fallback:** `knowitball-v55-slip2-long-v6.1.mp4` and `short-v2.mp4` (the AI guide voice, 25 Dec) are ready if there is no take.

## House rules for this video

- One music bed from 0:00 (`.recordings/v54-live/music/cunha_bed_long.mp3`), no stings or risers. ~~No whooshes~~: since v6.1 each whip pan has a soft one
  (SKILL.md rule 15), against RUL-KIB-010 ("a whoosh on every cut" is banned): Harry's call. `python3 mix55.py --drop whip` takes them all out, `--drop whip,tick` the counter too.
- One transition: the chapter card. No shot under 1.2 s. Captions on every line.
- No match video. No real face made or changed by AI: the 3D men have plain heads; the only real faces are press-photo cut-outs.

## The comments (17 Dec rework: the comments are the spine)

Harry, 17 Dec: *"I want to say that this is also like a follow up from a viral video ... I want to show all the comments ... and let that show it. It could also be longer if needed"*.
- Fetch: `yt-dlp --cookies <file from $YT_COOKIES_B64> --write-comments --skip-download clzG5u1xcMA` (free; Apify is out of credit).
  Raw file: `.recordings/v55-slip2/comments_2026-12-17.json`. `comments55.py` is generated from it: text and likes only, no usernames;
  an @name inside a comment becomes "@@", drawn as a grey blank bar.
- 64 on YouTube = 5 ours + 1 blank + 58 with words. 53 shown; left out: 1 racist line, and 4 saying the video is AI/Claude-made (Harry, 17 Dec: "Cut AI comments", `CUT_AI` in comments55.py).
  NOTE: the section cache does not hash comments55.py; after editing it, delete `.recordings/v55-slip2/sections/s0_*`, `s5_*`, `s7_*`. Every shown comment is in the opening wall (P3)
  and the closing wall (Z1); each one is also shown readable in its group (names, spotted it, shoot like it, explanations, doubters,
  notes on us, top comment, questions and jokes, the penalty question).
- Part 1's real thumbnail: `.recordings/v55-slip2/part1/thumb.jpg` (i.ytimg.com maxresdefault, our own).
- Every line in `../script.md` carries its own key ({H1}, {P1}, {L05} ...), so adding or cutting a line never renumbers the others.

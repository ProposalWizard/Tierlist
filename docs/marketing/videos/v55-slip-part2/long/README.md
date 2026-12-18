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

, 09:30-10:00 UK, about 15 minutes)

**Harry does 3 things:**
1. Open the teleprompter: https://htmlpreview.github.io/?https://github.com/ProposalWizard/Tierlist/blob/Harry/docs/marketing/videos/v55-slip-part2/long/prompter/teleprompter.html
   (or download `prompter/teleprompter.html` and open it in a browser). Space starts and stops it; arrow keys change speed.
2. Record ALL 64 lines in ONE take, any mic or phone, a quiet room. About 958 words: 7-8 minutes of reading (18 Dec script: the v5 opening).
   Leave a 1-second gap between lines. Fluffed one? Pause, say the WHOLE line again; the last good reading is kept.
   Say the eight names (line C2) clearly: "Pulisic. Dzeko. Mbappé. Henry. Nuno Gomes. Mané. Mount. Højlund." with a beat between each.
3. Send the file to the chat (or Drive / Frame.io) and say "v55 take is in".

**Claude then runs one command** (about 30 min on 1 process, 10-12 min on 4):
`python3 drop_in.py <take file> --procs 2` cleans the take, cuts it into lines, re-times every scene and caption to
his reading, renders, mixes, and prints the new chapters for `../upload.md`. Output:
`.recordings/v55-slip2/knowitball-v55-slip2-long-harry.mp4`. Tested 17 Dec with the guide track as the "take": 47 of 47
lines found, no two lines share audio. Lines whisper can't read are cut from the gap between their neighbours and
flagged CHECK BY EAR.

**Fallback:** if there is no take in time, post `knowitball-v55-slip2-long-v5.mp4` (the AI guide voice, the v5 opening, 18 Dec). v3.1 has the old opening.

The old manual steps still work: `split_take.py <take>`, then `timings55.py .recordings/v55-slip2/harry`, then build steps 4-5.
To go back to the guide voice: `python3 timings55.py` (no folder), then steps 4-5.

## House rules for this video

- One music bed from 0:00 (`.recordings/v54-live/music/cunha_bed_long.mp3`), no stings, whooshes or risers.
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

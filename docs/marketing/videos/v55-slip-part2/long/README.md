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

## Harry's own voice (Thu 17 Dec, 09:30-10:00 UK, about 15 minutes)

**Harry does 3 things:**
1. Open the teleprompter: https://htmlpreview.github.io/?https://github.com/ProposalWizard/Tierlist/blob/Harry/docs/marketing/videos/v55-slip-part2/long/prompter/teleprompter.html
   (or download `prompter/teleprompter.html` and open it in a browser). Space starts and stops it; arrow keys change speed.
2. Record ALL 65 lines in ONE take, any mic or phone, a quiet room. About 973 words: 7-8 minutes of reading (17 Dec script: the comments version).
   Leave a 1-second gap between lines. Fluffed one? Pause, say the WHOLE line again; the last good reading is kept.
   Say the eight names (line C2) clearly: "Pulisic. Dzeko. Mbappé. Henry. Nuno Gomes. Mané. Mount. Højlund." with a beat between each.
3. Send the file to the chat (or Drive / Frame.io) and say "v55 take is in".

**Claude then runs one command** (about 30 min on 1 process, 10-12 min on 4):
`python3 drop_in.py <take file> --procs 2` cleans the take, cuts it into lines, re-times every scene and caption to
his reading, renders, mixes, and prints the new chapters for `../upload.md`. Output:
`.recordings/v55-slip2/knowitball-v55-slip2-long-harry.mp4`. Tested 17 Dec with the guide track as the "take": 47 of 47
lines found, no two lines share audio. Lines whisper can't read are cut from the gap between their neighbours and
flagged CHECK BY EAR.

**Fallback:** if there is no take in time, post `knowitball-v55-slip2-long-v3.mp4` (the AI guide voice, the comments version, 17 Dec). v2 (3:53) is the older script.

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

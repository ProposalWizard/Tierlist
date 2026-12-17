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
| 5 sound | `python3 mix55.py --mux` | `knowitball-v55-slip2-long-v2.mp4`: voice + one music bed 14.5 dB under, no sound effects, -14 LUFS |

## Harry's own voice (Thu 17 Dec, 09:30-10:00 UK, about 15 minutes)

**Harry does 3 things:**
1. Open the teleprompter: https://htmlpreview.github.io/?https://github.com/ProposalWizard/Tierlist/blob/Harry/docs/marketing/videos/v55-slip-part2/long/prompter/teleprompter.html
   (or download `prompter/teleprompter.html` and open it in a browser). Space starts and stops it; arrow keys change speed.
2. Record ALL 47 lines in ONE take, any mic or phone, a quiet room. About 712 words: 5-6 minutes of reading.
   Leave a 1-second gap between lines. Fluffed one? Pause, say the WHOLE line again; the last good reading is kept.
   Say the five names (line 6) clearly: "Pulisic. Dzeko. Henry. Mané. Mbappé." with a beat between each.
3. Send the file to the chat (or Drive / Frame.io) and say "v55 take is in".

**Claude then runs one command** (about 30 min on 1 process, 10-12 min on 4):
`python3 drop_in.py <take file> --procs 2` cleans the take, cuts it into lines, re-times every scene and caption to
his reading, renders, mixes, and prints the new chapters for `../upload.md`. Output:
`.recordings/v55-slip2/knowitball-v55-slip2-long-harry.mp4`. Tested 17 Dec with the guide track as the "take": 47 of 47
lines found, no two lines share audio. Lines whisper can't read are cut from the gap between their neighbours and
flagged CHECK BY EAR.

**Fallback:** if there is no take in time, post `knowitball-v55-slip2-long-v2.mp4` (the AI guide voice). It is finished.

The old manual steps still work: `split_take.py <take>`, then `timings55.py .recordings/v55-slip2/harry`, then build steps 4-5.
To go back to the guide voice: `python3 timings55.py` (no folder), then steps 4-5.

## House rules for this video

- One music bed from 0:00 (`.recordings/v54-live/music/cunha_bed_long.mp3`), no stings, whooshes or risers.
- One transition: the chapter card. No shot under 1.2 s. Captions on every line.
- No match video. No real face made or changed by AI: the 3D men have plain heads; the only real faces are press-photo cut-outs.

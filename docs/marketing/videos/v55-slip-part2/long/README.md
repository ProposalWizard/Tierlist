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
| 5 sound | `python3 mix55.py --mux` | `knowitball-v55-slip2-long-v1.mp4`: voice + one music bed 14.5 dB under, no sound effects, -14 LUFS |

## Harry's own voice

1. Open `prompter/teleprompter.html` (rebuild it with `python3 prompter/make_prompter.py` after a script change). Read all 42 lines in one take.
2. Fluffed a line? Pause and say the whole line again. The last good reading is kept.
3. `python3 split_take.py <your file>` cuts the take into one file per line (`.recordings/v55-slip2/harry/`).
4. `python3 timings55.py .recordings/v55-slip2/harry`, then steps 4 and 5 above. The whole video re-times to your reading.

## House rules for this video

- One music bed from 0:00 (`.recordings/v54-live/music/cunha_bed_long.mp3`), no stings, whooshes or risers.
- One transition: the chapter card. No shot under 1.2 s. Captions on every line.
- No match video. No real face made or changed by AI: the 3D men have plain heads; the only real faces are press-photo cut-outs.

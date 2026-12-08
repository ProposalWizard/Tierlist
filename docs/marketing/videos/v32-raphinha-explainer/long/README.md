# v32 long (16:9): How Barcelona Turned a 10-Goal Winger Into Europe's Top Scorer

Everything in the video (scenes, captions, chapter bar, sound) is timed from ONE table built from the voice.
A new voice re-times the whole video. Media (voice, photos, music, renders) live in `.recordings/v32long/`, never in git.

## Swap in a new voice (for example Harry's own recording)

1. Make a folder with `lines.json` (copy it from `.recordings/v32long/take3/lines/lines.json`) and one audio file per
   line, named by its key: `L01.wav`, `L02.wav` ... `L37.wav` (wav, mp3 or m4a). Same 37 lines, same words.
2. Run, from this folder:

```
python3 timings.py /path/to/that/folder && python3 build32.py --picture && python3 mix32.py --mux
```

`timings.py` finds the word times itself (ElevenLabs alignment when there is a `LNN.json` next to the audio, otherwise
faster_whisper), sets the breaths between lines, and writes `timings.json` + `voice.wav`. The render takes about 30-40
minutes on 4 cores. Output: `.recordings/v32long/knowitball-v32-long.mp4`.

## Files

- `timings.py`  the timings table (gaps between lines are set here: LEAD, GAP, GAP_CHAPTER, GAP_COUNT, AFTER ...)
- `scenes32.py` every scene, and the list of which scene starts on which word (`build_list`)
- `build32.py`  captions, chapter bar, chapter cards, transitions, motion blur, render. `--list`, `--still 12.5`, `--sheet`, `--check`
- `kit32.py`    the look: photos with parallax, cut-outs, stamps, padlock, polaroids, the transitions
- `mix32.py`    voice + music bed ducked + sound effects from the same table; -14 LUFS
- `core_long.py`, `men3d.py`, `fig3d_snap.py`, `poses_snap.py`  the 3D men and pitch (copied from v31, own kits added)

## Version 2 (8 Dec 2026)

`python3 build32.py --picture --tag -v2 && python3 mix32.py --mux --tag -v2` writes `picture-v2.mp4`, `events-v2.json`,
`mix-v2.wav` and `knowitball-v32-long-v2.mp4`, so v1 is kept. New in v2: the real knee-walk frame, Mbappé as a Real Madrid
cut-out everywhere, season cards with a rolling number (no ball nets), the Flick board (left wing to striker spot) that
dives into the 3D, real pressing and Bayern-night cut-outs, the La Liga top-scorer race (`race_laliga.json`, counted from
ESPN's La Liga scoreboard), one accent colour per chapter, and a sting on every chapter card.

End-screen hold (v2): `--hold 6.5` on build32.py adds ~8 s after the last line (no loop; the face-off slides left so
x 1150-1820, y 300-800 stays clear for YouTube's end cards) and `--hold 6.5` on mix32.py fades the music out over it.
v2 was made as the full picture without the hold, then frames from 6975 (232.5 s, identical in both) re-rendered with
`--hold 6.5 --from 6975 --tag -v2tail` and joined with ffmpeg's concat filter.

## Version 3 (8 Dec 2026): the Tifo print look

`python3 build32.py --hold 6.5 --picture --tag -v3 --procs 4` then
`python3 mix32.py --mux --tag -v3 --hold 6.5 --music /home/user/Tierlist/.recordings/v32/v4music/bed5_loop.wav --tick`.
Voice: take4 (only L06, L09, L13 re-voiced; same voice and settings). From Harry's 13 Frame.io notes on v2:
- `kit32.py` v3 block: a flat colour per chapter (`PALC`) with grain and an engraving (`tifo_ground`); greyscale
  cut-outs with flat shadows; every pop-up is a chunky block with a hard ink shadow (`block`, `stamp`, `tifo`,
  `label`, `panel`); a built, lit metal `padlock`.
- `build32.py`: the gold header (logo with a hard shadow) that shakes on chapter changes and reveals (`SHAKE_T`);
  full-screen chapter cards in the chapter colour; the 3D sky and stand take the chapter colour (`SKY_FN`, `SKY_COL`).
- `scenes32.py`: thumbnail-quality title (`title_layers.py` makes its layers), the final whistle as a 3D knee-walk
  (`s_knee3d`), season columns, and `nobar=True` on the full-Tifo scenes.
- `mix32.py`: `--music` picks the bed; `--tick` lays a quiet tick every second under the bar.
v3 was rendered in full, then the question scene was made bar-free (the "A No.9?" words touched the bar), so frames from
4470 (149.0 s) were re-rendered with `--from 4470 --tag -v3tail` and joined to the first 4470 frames with ffmpeg's concat filter.

## Version 4 (8 Dec 2026): Harry's notes on v3

Voice: take5 (only L09 re-voiced: "Keep that passion in mind"). `python3 title_layers.py` (now also writes the split
layers), `python3 timings.py .recordings/v32long/take5`, then the v3 render lines with `--tag -v4`.
- Title builds instead of showing the thumbnail: 2022 slides in, 2026 rises, H-O-W-? slam in one by one, labels pop,
  then both men float (bob, sway, breath, shadow moving against them). `TITLE_LEN` 2.6 -> 3.2 s.
- Every `put_cut` cut-out floats a little (`floatv`, `FLOAT = True`); text never floats.
- Sound: the hard whoosh on plain cuts is gone (Harry hated it at 5 s); tear, whoosh and chapter cards use the light one.
- Knee-walk (`s_knee3d`): a real 105 x 68 m pitch with every marking, both goals, a far stand, a tracking camera and a
  top-down mini pitch; he goes goal line to the other six-yard box.

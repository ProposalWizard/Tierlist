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

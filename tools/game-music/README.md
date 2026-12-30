# Game music (Mikey, 21 Oct 2026)

The 11 tracks behind Settings → Game music (`lib/star/gameMusic.ts`).
They were inspired by the Blue Lock soundtrack: same speed, key and energy,
but every note is new. Mikey's reference tracks are NOT in the repo and must
never be (copyright). The finished files are in `public/star/music/`.

## What each file does
- `analyse.py <folder of mp3s>`: measures speed, key, the energy shape over
  time, brightness, drums and bass for each track. Gives you the style brief.
- `sampler.py`: plays notes through real orchestra recordings. It measures
  each recording's real pitch once (cached in `pitch_cache.json`).
- `cuelib.py`: the shared kit (instruments, chords, themes, loop render).
- `cues_all.py 01 02 …`: the 11 tracks. Loops are written so the end runs
  straight into the start, then padded with half a second of themselves on
  each side, so the game can loop them without a click.
- `final_boss_full.py`: the full 50-second final-boss piece Mikey approved
  (v3), with its own intro and ending. The game plays the loop version (11).

## Make them again
1. Get the free orchestra library VSCO 2 Community Edition (CC0, no conditions):
   `git clone --depth 1 --filter=blob:none --no-checkout https://github.com/sgossner/VSCO-2-CE vsco`
   then in `vsco/`: `git checkout HEAD -- "Strings" "Brass" "Woodwinds" "Percussion" "Keys/Upright Piano"`.
2. `pip install librosa soundfile pyloudnorm scipy`
3. `python3 cues_all.py 01 02 03 04 05 06 07 08 09 10 11` (wavs land in `cues/`)
4. Encode: `ffmpeg -i cues/X.wav -codec:a libmp3lame -b:a 112k ../../public/star/music/X.mp3`
5. Copy each loop's `len` from `cues/X.json` into `CUES` in `lib/star/gameMusic.ts`.

## Where each plays in the game
See the header of `lib/star/gameMusic.ts`.

## The main theme, and its versions (Harry, 28 Dec 2026, card B6)
"We need to work on more custom music." Harry was given four directions and picked **D, "Under the lights"**. It is
`12-under-the-lights` in the game; 13 to 27 are the same tune for each big moment and each everyday screen. Which plays
where: `lib/star/gameMusic.ts` (header) and `lib/star/musicMoments.ts`.
- `moments.py home|training|shop|garden|casino|signing|signed|trophy|matchday|final|night|golden|promotion|relegation|retirement`:
  each version, one function each. `part(a, b)` is bars a to b of the tune, `END` brings it home, `drive()` is the
  theme's full band for a bar, `land()` its last chord. One piece at a time (memory).
- `moments_out.py [name]`: levels them with the older tracks, writes `public/star/music/` and prints the `CUES` lines.
  The theme itself comes from `themes.py D`.
- A new moment: write a function here, a line in `moments_out.py SET`, a scene in `gameMusic.ts`.
- `themekit.py`: the newer kit. Every section has its own place, tone, room and loudness next to the
  tune; held notes speak on the beat; synths, drums and a guitar are written in it; the last stage
  glues, limits (-1.5 dB true peak) and lands on -16 LUFS.
- `themes.py A B C D A2`: A The walk out (stadium orchestra), B Cage nights (UK two-step), C Sunday
  morning (guitar, upright piano, harmonica), D Under the lights (electronic), A2 the walk out twice:
  one old piano for a new career, then everyone for Golden Ball night. `HOOK` is the tune to reuse.
- `themes_check.py <wav>`: loudness, true peak, loop join, clicks, holes, tone balance against the
  eleven, whether the written tune is really heard, tuning, timing, and a picture. A machine's check:
  a person still has to listen.
- `themes/`: the three directions not picked, and A2. Not in the game. Loops carry half a second of themselves each side, like the
  eleven; the loop lengths are in `themes/themes.json`.

These need a second CC0 library beside VSCO 2 CE, the Versilian Community Sample Library:
`git clone --depth 1 --filter=blob:none --no-checkout https://github.com/sgossner/VCSL vcsl`, then check out
Knight upright piano, TX81Z FM Piano, Strumstick, Harmonica Special20-C Sustains, Pipe Organ, Claps, Hi-Hat Cymbal,
Shaker Small and Glockenspiel. `VSCO_DIR`, `VCSL_DIR` and `CUES_OUT` say where things are.

The opening's three pieces (Harry, 30 Dec 2026, card B1) are made on the same bench by
`scripts/loading-stills/opening-music.py` (it also needs Steinway B and the bass drums, toms and snare from VCSL).

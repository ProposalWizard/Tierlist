# v43 Haaland long: how Harry records it, and how his take replaces the guide voice

The guide video uses an AI voice and grey "HARRY ON CAMERA" boards. Your one take replaces both.

## 1. Record
1. Play the teleprompter: `.recordings/v43/long/teleprompter.mp4` (a mirrored copy can be made with `python3 teleprompter.py 2.6 mirror`).
2. Phone on its side (landscape). Portrait is refused.
3. One long take. White lines are voice-over. **Yellow lines are to camera** (5 of them: L09, L26, L42, L48, L49). The yellow note above each says how.
4. Fluffed a line? Say it again from the start of the line. Don't stop. The last good read is used.

## 2. Swap it in (commands, run in this folder)
```
python3 split_take.py harry.mp4                 # add --audio mic.wav if the sound was recorded separately
python3 timings.py /home/user/Tierlist/.recordings/v43/long/take/vo
python3 build.py --picture --cam harry.mp4
python3 mix.py --mux
```
`split_take.py` prints any line it could not find, or matched badly. Re-record only those lines.
Every scene, caption and sound reads `timings.json`, so the whole video re-times to your pace.

## 3. Real stills
Put the six files listed in `script.md` ("Real stills Harry must supply") in `.recordings/v43/long/stills/`.
The build swaps each grey slot for the photo. They never go in git.

## Not tested yet (reasoned, not seen)
- The take swap has not been run on a real take. Lip sync on the CAM lines may be off by up to 0.1 s (the per-line silence trim).

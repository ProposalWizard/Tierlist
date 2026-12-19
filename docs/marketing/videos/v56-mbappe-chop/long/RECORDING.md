# Recording guide: "Why Does Everyone Fall For The Mbappé Chop?"

v1 uses an AI guide voice (Axell, the v31 voice) so you can judge the picture. Your voice replaces it. Voice only: no camera needed.

## 1. Record (about 4 minutes)
1. Open the teleprompter video on a laptop or second screen: `.recordings/v56-mbappe-chop/teleprompter.mp4` (2.6 words a second; it is also on Frame.io if asked).
2. Record your voice with your phone's voice memo app, phone about a hand's width from your mouth, in a quiet room with soft things around.
3. Read every line in order, at the speed you'd talk to a mate. Breathe between lines.
4. Fluffed a line? Pause, then say the WHOLE line again. The build keeps your last good read.
5. Send the file through Google Drive (not WhatsApp, which squashes the sound).

## 2. What Claude runs with your file (nothing for you to do)
```
cd docs/marketing/videos/v56-mbappe-chop/long
python3 split_take.py /path/to/harry.m4a          # one clip per line, last good read wins
python3 timings.py /home/user/Tierlist/.recordings/v56-mbappe-chop/take
python3 build.py --picture                        # every scene and caption re-times to your voice
python3 mix.py --mux --name "v56 The Mbappe Chop long v2.mp4"
```
Captions are word-timed from what you actually said. The music bed stays about 14.5 dB under your voice.

## v5: Harry's facecam recording (14 Dec 2026)
Harry recorded every line to camera in one take with retakes (`.recordings/mb-facecam/video.mp4`, 580.9 s; never in git).
```
python3 timings.py --harry          # the takes in harry_takes.py -> voice.wav (cleaned, -21.5 LUFS like v4's voice) + timings.json
python3 build.py --events && python3 build.py --picture
python3 mix.py --mux --name "v56 The Mbappe Chop long v5.mp4"
```
His face shows only from "Fans" in L03 (the pencil title drawn over him) and on the L38 outro (`harry_takes.FACE`).
Captions are his wording: `lines.json` was changed to what he said. L25 is removed.

## v6 (14 Dec 2026, Harry's Frame.io notes on v5)
- Voice: `python3 timings.py --harry` (delete `.recordings/v56-mbappe-chop/harry/clean48.wav` first when the clean chain changes). No line starts before the last one ends (the v5 echo), tighter gaps, an expander for the room tail. Total 208.6 s.
- Picture: `python3 build.py --picture` (scene cache, RUL-KIB-015; a voice re-time moves every scene, so all redraw once).
- Sound: `python3 build.py --events` writes `sfx_events.json` and `amb.json` (crowd under the 3D shots); new effects (whoosh, pop, thud, trapsnap, scream, ding, crowd) are ElevenLabs sound effects in `.recordings/v56-mbappe-chop/audio/`.
- `python3 mix.py --mux --name "v56 The Mbappe Chop long v6.mp4"`.
- Facecam only in the end screen (L38), in a window; the L03 facecam is gone (full-frame pencil title instead).

## v7 (18 Dec 2026): Harry's ElevenLabs voice CLONE reads every line but L38
Harry heard the clone test: eleven_multilingual_v2 "really close to my voice"; eleven_v3 "MILES off" (never v3). "Use 2 for the full mbappe video".
Every v6 picture and sound decision is kept; only the voice and the timing change. v6's files are not touched: v7 lives in `.recordings/v56-mbappe-chop/v7/` (V56_RUN).
```
python3 vo.py --clone        # .recordings/v56-mbappe-chop/vo_clone/Lnn.mp3 + alignment (voice ISo8kyWKQQ06muEuLa7A, stability 0.45, similarity 0.85, style 0.2, speed 1.05)
                             # then check every line with ElevenLabs scribe_v1 against lines.json (faster_whisper mishears the names on Harry too)
python3 timings.py --clone   # reads v6 from timings_v6.json (a copy of v6 timings.json) + voice.wav; clone lines EQ-matched to his v6 voice (1/3 octave, +-6 dB) and set to its loudness; L38 = his REAL line + room cut from v6 voice.wav (lip sync)
export V56_RUN=/home/user/Tierlist/.recordings/v56-mbappe-chop/v7
python3 build.py --events && python3 build.py --picture
python3 mix.py --mux --name "v56 The Mbappe Chop long v7.mp4"
```
Gaps: 0.24 s inside a chapter, 0.55 s at a chapter change, the v6 picture beats (PAUSE) kept. One line never starts before the last ends (no echo).

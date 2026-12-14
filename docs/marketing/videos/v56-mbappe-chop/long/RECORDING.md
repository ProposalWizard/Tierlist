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

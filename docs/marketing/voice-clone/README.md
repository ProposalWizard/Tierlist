# Harry's voice clone (started 9 Dec 2026)

Harry, 9 Dec 2026: *"could we work to doing a complex clone of my voice the more audio you get - we can use eleven labs"* and *"yes start building it up - I want to train a perfect clone of myself up for personal use aswell, eventually a model too."*

## The plan
1. **Bank:** every recording of Harry (voice-overs, facecam takes, voice notes) is cleaned and added to `.recordings/voice-bank/` (never git: it is his voice).
2. **Target:** 30 min of clean, solo speech is the minimum for an ElevenLabs Professional Voice Clone (PVC). 1-3 hours is best.
3. **Verification:** ElevenLabs makes the speaker read a check line in their web app to prove it is their voice. **Harry does this himself**; Claude cannot.
4. **Train** through the API once the bank passes 30 min. Until then, an Instant Voice Clone (1-5 min of audio) can be made to hear how close it gets.
5. **Later, "a model too":** the same bank (plus the transcripts) is the dataset for a self-hosted voice model. Not started.

## How to add audio
```bash
python3 docs/marketing/voice-clone/add.py <file> [<file> ...]   # cleans each one, adds it, prints the running total
python3 docs/marketing/voice-clone/add.py --total
```
Cleaning: cut below 70 Hz, cut silences over 0.6 s, level to -18 LUFS, 44.1 kHz mono WAV. Each file is named `YYYY-MM-DD_<source>.wav`.

**What makes good clone audio:** only Harry speaking (no music, no other voices), one microphone, a quiet room, his normal speaking voice and range (excited, calm, questions). The Haaland long teleprompter read (about 3.5 min) is the best next batch.

## Bank so far
| Date | Source | Clean minutes |
|---|---|---|
| 2026-12-09 | WhatsApp voice note (UCL race idea) | 1.4 |

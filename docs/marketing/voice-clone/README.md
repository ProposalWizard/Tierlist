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
| 2026-12-09 | Haaland long teleprompter, kept takes | 3.9 |
| 2026-12-18 | Cunha long take (v31) + its extra clip | 8.6 |
| 2026-12-18 | Dele takes (v50 cam4) + Dele facecam (v50) | 9.5 |
| 2026-12-18 | Mbappé chop take (v56 raw48) | 6.9 |

**Total 18 Dec 2026: 30.3 min clean (101%).** The 18 Dec files were checked by ElevenLabs Scribe with speaker detection (1 speaker, no music) on a 60 s sample each.
Why it sat at 5 min: takes were recorded for v31, v50 and v56 but never run through `add.py` (Harry, 18 Dec: *"how do we only have 5 mins?"*). **Rule: every new take Harry records goes through `add.py` the same day.**

## Clones made
- 18 Dec 2026: Instant Voice Clone "Harry clone IVC v2 (30 min, 18 Dec)", voice id `ISo8kyWKQQ06muEuLa7A`, from all 7 bank files. Test: real vs clone on eleven_multilingual_v2 and eleven_v3. Waiting on Harry's ear.
- 25 Dec 2026: Harry heard the 3D short 001 narration in the clone (`ISo8kyWKQQ06muEuLa7A`): *"for now my voice isn't good enough - soon though"*. The 3D shorts keep the stock narrator until the clone is better. "we could change to my ai voice at some point tho".
- Next: Professional Voice Clone from the same bank. Harry reads ElevenLabs' check line in their app himself.

## Keep improving it (Harry, 18 Dec 2026: "as we keep improving it aswell")
1. Every new take (facecam lines included) goes through `add.py` the same day.
2. **Professional clone (next big step):** trained on the whole bank once Harry reads ElevenLabs' check line in their app. Then a blind test: 3 real lines vs the same 3 from the clone; Harry picks. The winner becomes the default id in knowitball-explainer §8b rule 21.
3. **Retrain at every +15 min of new audio** (45, 60, 75 min...), same blind test, keep the old voice id until the new one wins.
4. Any line Harry says sounds off: note the word or name here, and the fix (respelling or a re-read) goes into the build.

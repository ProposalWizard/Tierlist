# Harry's voice clone (started 9 Dec 2026)

Harry, 9 Dec 2026: *"could we work to doing a complex clone of my voice the more audio you get - we can use eleven labs"* and *"yes start building it up - I want to train a perfect clone of myself up for personal use aswell, eventually a model too."*

## THE APPROVED VOICE (28 Dec 2026, RUL-KIB-023)
Harry: *"DAMN new voice is CRAZY lets go save that"*, on Short 1 of v78.
```bash
python3 docs/marketing/voice-clone/say.py lines.txt out.mp3
```
It makes several takes and keeps the one closest to his on-camera voice, with the time of every line. Clone G, `eleven_v4`, stability 0.5, similarity 0.95, no speed-up.
The approved sample: 132 Hz (he is 130), voice match 0.90 (his own takes about 0.93). Adding his calm screen recordings made it worse (0.81 v 0.86), so they stay out.
The sample and the training audio are backed up in the private Knowitball Frame.io, Voice / Approved voice 28 Dec 2026. Never in git.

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

## Second bank, re-cut from full-quality originals (28 Dec 2026)
In `.recordings/voice-bank2/` (never git): sound-only copies in `src/`, verified speech lists in `pick/`, tools in `tools/`. The first bank is untouched.

| Source | Verified minutes of only Harry | Sound |
|---|---|---|
| Knowitball camera takes, Dec 2026 (7 recordings) | 36.6 | One consistent sound, 44-53 dB above the noise. **Core set** |
| 2025 talking-to-camera shoots, lapel mic | 6.9 | 30 dB above the noise, another person nearby. Second tier |
| 2025 talking-to-camera shoot, close mic | 2.6 | 65 dB above the noise, a different sound. Second tier |
| 2025 talking-to-camera shoots, phone | 4.1 | Rooms and shops, short clips. Second tier |
| WhatsApp voice note | 1.4 | Second tier |
| **Total** | **51.6** | |

- Each piece was matched against known Harry audio (his own pieces score about 0.9, a stranger 0.3). Anything unsure was dropped: other people, music, overlaps, off-camera chat.
- Faults found in the first bank: one file was cut from a 16 kHz copy (nothing above 8 kHz), one 2.7 min file repeats part of another, and `add.py` levels and squeezes the pauses. For clones, cut from the original recording at a constant gain.
- **Five screen recordings, sent by Harry on Frame.io, 28 Dec 2026:** 181 min long, **75.1 min verified as only him** (22.3 + 21.4 + 20.2 + 6.1 + 5.1). Clean enough (32-41 dB above the noise) but calm and low: 96-109 Hz, against about 130 Hz on camera. Adding 5 min of them to the clone made it worse (0.81 v 0.86), so they are banked, not used.
- With them the bank holds **126.7 verified minutes**. The lists of verified pieces stay in `pick/`; the screen-recording sound itself was deleted here to save disk and is still on Frame.io.
- Not in: the other Google Drive recordings ("Quota exceeded" on download) and anything only on Harry's computer.

## What was measured (28 Dec 2026)
Speaker match on lines neither clone was trained on. His real takes score 0.93 against each other, a stranger 0.34. "Measured" is not "sounds good": Harry's ear decides.

| | Voice match | Pitch range (semitones) | Words a second |
|---|---|---|---|
| Harry, real | 0.93 | 12.3 | 3.6 |
| Old clone, eleven_v4 | 0.85 | 17.4 | 3.0 |
| Old clone, eleven_v4 + delivery note | 0.87 | 13.5 | 3.2 |
| New clone G (16 min), eleven_v4 | 0.85 | 16.4 | 3.1 |
| New clone G, eleven_v4 + delivery note | 0.86 | 13.8 | 3.3 |

- **Use `eleven_v4`.** On two early lines the old clone scored 0.92 on v4, 0.74 on multilingual_v2 and 0.59 on v3. Those lines were in its training audio, so only the gap between models counts there.
- **Start the text with `[flat, understated, quick]`**, stability 0.5, similarity 0.95. Without it v4 reads him too sing-song and too slowly.
- More or different audio did not move the instant clone (2.9 min and 16 min score the same). The professional clone is the next real step, and eleven_v4 supports it.

## Clones made
- 18 Dec 2026: Instant Voice Clone "Harry clone IVC v2 (30 min, 18 Dec)", voice id `ISo8kyWKQQ06muEuLa7A`, from all 7 bank files. Test: real vs clone on eleven_multilingual_v2 and eleven_v3. Waiting on Harry's ear.
- 25 Dec 2026: Harry heard the 3D short 001 narration in the clone (`ISo8kyWKQQ06muEuLa7A`): *"for now my voice isn't good enough - soon though"*. The 3D shorts keep the stock narrator until the clone is better. "we could change to my ai voice at some point tho".
- 28 Dec 2026: test clones A to G made ("Harry clone IVC v3 ..."). Best new one: G, `NCPfSStnNUHip7Uya6Vh`. **G is the default since Harry approved it the same day (RUL-KIB-023).** Never change, retrain or delete G.
- 28 Dec 2026: H, G's kind of set plus 5 min of screen recording. Worse, not used.
- 28 Dec 2026: **professional clone, a draft**: "Harry professional clone (28 Dec 2026)", `FlhoGOG0PeRCOdZHdfSy`, holding 33.1 min of on-camera takes only. Not verified, not trained. An extra: it replaces G only if Harry prefers it by ear.

### What Harry does to switch the professional clone on
1. Sign in to elevenlabs.io in a browser, open **Voices**, then **My Voices**.
2. Find "Harry professional clone (28 Dec 2026)", marked as a draft, and click its **tick icon**.
3. Allow the microphone. Use the same microphone and room as the camera takes, and the same talking-to-camera voice, not the calm screen-recording voice.
4. Read each line on the screen **once**, then press **Stop**. Reading a line twice can fail the check.
5. If it fails, wait 24 hours and try again, or write to support@elevenlabs.io.
6. When it passes, training should start by itself. If Eleven v4 is not in progress, hover over the voice name and press the **plus** next to Eleven v4. It takes about 3 to 6 hours, sometimes a day.

Only Harry may do this check, live. Never play a recording or a clone into it.

## Keep improving it (Harry, 18 Dec 2026: "as we keep improving it aswell")
1. Every new take (facecam lines included) goes through `add.py` the same day.
2. **Professional clone (next big step):** trained on the whole bank once Harry reads ElevenLabs' check line in their app. Then a blind test: 3 real lines vs the same 3 from the clone; Harry picks. The winner becomes the default id in knowitball-explainer §8b rule 21.
3. **Retrain at every +15 min of new audio** (45, 60, 75 min...), same blind test, keep the old voice id until the new one wins.
4. Any line Harry says sounds off: note the word or name here, and the fix (respelling or a re-read) goes into the build.

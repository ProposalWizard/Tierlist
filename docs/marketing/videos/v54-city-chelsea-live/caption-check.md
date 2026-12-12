# v54 long video: caption check (12 Dec 2026)

Method: every voice file's cleaned audio (`.recordings/v54-live/cache/<key>.wav`) was re-transcribed with faster_whisper **medium.en** (int8, 4 threads) and compared word by word with the cached small.en `<key>.words.json`. script-v6.md was used for spelling only; Harry's spoken words win. The run was cut short by the render deadline, so the multilingual-medium tie-break pass did not finish; calls that rest on one model are marked "unsure".

Edits are TEXT only. Exception: where Whisper split one spoken word into two tokens ("68" + "%", "Don" + "Aruma", "2" + "-1"), the two tokens were merged into one that spans both (start of the first, end of the second). No word was moved in time. Two junk "." tokens were deleted (vo_m7).

## Changed words.json files (re-render these sections)
| Voice file | Cache file | Words fixed |
|---|---|---|
| open | open.mp4_6414129_1797110735.words.json | 2 |
| vo_m1 | vo_m1.wav_3436878_1797108945.words.json | 1 |
| vo_m2 | vo_m2.wav_1998798_1797108947.words.json | 2 |
| vo_m3 | vo_m3.wav_1651278_1797108948.words.json | 2 |
| vo_m4 | vo_m4.wav_2081358_1797108948.words.json | 5 |
| vo_m5 | vo_m5.wav_1611918_1797110717.words.json | 3 |
| vo_m6 | vo_m6.wav_4164558_1797108946.words.json | 5 |
| vo_m7 | vo_m7.wav_2160078_1797110717.words.json | 6 |
| vo_m8 | vo_m8.wav_679758_1797110718.words.json | 2 |
| vo_m9 | vo_m9.wav_1480398_1797108948.words.json | 2 |
| vo_doku | vo_doku.wav_1393998_1797108947.words.json | 5 |
| vo_stats | vo_stats.wav_5109198_1797110950.words.json | 5 |
| end | end.mp4_7544699_1797108954.words.json | 1 |
| outro | outro.mp4_4835504_1797108957.words.json | 0 (checked, clean) |

Total: 41 words fixed.

## Every change (old → new, seconds into the voice file)
**open** — 6.74 "3 -3" → "3-3" · 10.52 "68 %" → "68%"
**vo_m1** — 26.36 "Chavarria" → "Chavarría"
**vo_m2** — 0.62 "to" → "And to" (the "And" was swallowed) · 16.60 "Lavio" → "Lavia"
**vo_m3** — 2.14 "Dokku" → "Doku" · 2.66 "Belestra" → "Palestra"
**vo_m4** — 1.00 "2 -1" → "2-1" · 2.22 "Mareska" → "Maresca" · 6.70 "Aniston's" → "Anderson's" · 10.12 "Injai," → "Ndiaye," · 21.02 "five." → "5."
**vo_m5** — 6.66 "Netto" → "Neto" · 15.20 "Don Aruma" → "Donnarumma" · 16.34 "two -two." → "2-2."
**vo_m6** — 1.04 "is" → "it's" · 2.54 "Esteval" → "Estêvão" · 8.02 "Palma." → "Palmer." · 37.08 "Tabby" → "Xabi" · 38.92 "Palma" → "Palmer"
**vo_m7** — 0.18 "3 -2" → "3-2" · 2.94 "They're working" → "They work it" · 10.78 "3 -3." → "3-3." · 13.30 "it was the man" → "he was the man" (unsure: medium 0.55, matches script) · 22.42 two lone "." tokens deleted (they flashed an empty "." box after "level.")
**vo_m8** — 2.36 "getting" → "get in" ("City get in behind Colwill"; unsure, medium 0.98 on "in") · 4.30 "Injai" → "Ndiaye"
**vo_m9** — 0.50 "in" → "And in" · 1.28 "hundredth" → "100th"
**vo_doku** — 3.12 "Mareska" → "Maresca" · 3.60 "some menial" → "Semenyo" · 4.60 "in Jayon," → "Ndiaye on," · 6.30 "Citi's" → "City's"
**vo_stats** — 5.14 "68 %" → "68%" · 15.90 "Citi's" → "City's" · 24.60 "City made 27 clearances" → "Chelsea made 27 clearances" (medium 0.99) · 28.84 "when City did win it" → "when Chelsea did win it" (medium 0.99) · 51.08 "Dona Romain" → "Donnarumma"
**end** — 10.26 "Harlem's" → "Haaland's"

Kept as Harry said it (differs from script, not an error): vo_m1 "Colwill at centre back" (both models hear "at"); vo_m6 "a man they were meant to be marking" (medium hears "the", 0.81; unsure); vo_m6 "VAR checks him" (medium hears "in", kept "him"); vo_m7 "onto the right side" (both models).

Not re-checked against a bigger model: the old vo_stats cache (vo_stats.wav_5218638_...) is no longer used.

## FIX / PAIRS tables (build.py)
Added so a re-transcription gets these right: mareska, esteval, estebal, palma, tabby, dokku, belestra, ballestra, pelestra, aniston's, lavio, chavarria, netto, injai, harlem('s), citi's, colwell. PAIRS: don aruma, dona romain, some menial, and the split scores 68 %, 2 -1, 3 -2, 3 -3, two -two, 2 -2.

## Timing problems (listed, not changed)
- vo_m5 "74th." runs 4.56 → 6.28 s (1.7 s). The word stays green through the splice gap.
- vo_m4 "City" at 4.02 and 15.80 have zero length (start = end): the highlight never shows on them.
- vo_stats "City" at 37.20 has zero length.
- vo_m1 "672" (vo_stats 7.20 → 8.92, 1.7 s) is long but that is how slowly it is said.
- open "Cole" 1.72 → 1.74 (0.02 s): the green flash is invisible.

## Caption drawing issues (suggestions, draw code not changed)
1. **Junk or empty tokens draw a box.** `chunks()` keeps punctuation-only tokens ("." in vo_m7) as their own chunk, which draws a small white box with a dot. Fix: in `chunks()`, skip any word whose text has no letter or digit (`if not any(ch.isalnum() for ch in w[2]): continue`).
2. **Split scores and percentages.** Whisper writes "3 -3", "68 %". The new PAIRS entries merge them; a general rule in `fix_words` (join a token starting with "-" or equal to "%" onto the previous number) would cover any new score.
3. **Chunks run over silence.** `chunks()` only breaks on length and on . ? !, not on a pause, so a chunk can stay up across a long gap (e.g. a splice). Fix: also break when the next word starts more than ~0.7 s after the previous word ends.
4. **Chunks can exceed `maxw`.** The break test runs after the word is added, so a chunk can be up to ~34 + one long word (45+ chars). Fix: test the length before appending, and break before the word that would overflow.
5. **One-word orphans.** A chunk that ends on "." right after a break can leave one word alone (e.g. "him." or "5."). Fix: if the last chunk of a sentence has one word, merge it into the previous chunk when the result fits on two lines.
6. **Commas never break.** Long run-on lines ("the keeper can't come for it cleanly, it turns into a scramble…") break mid-phrase. Fix: prefer a break after a comma once the chunk passes ~20 chars.

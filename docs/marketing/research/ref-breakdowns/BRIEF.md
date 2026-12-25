# How each reference video is broken down (25 Dec 2026)
Harry put these in Drive "to break down". For personal research only: never re-upload, never commit media, never copy their footage, jokes or lines.

**One video at a time:** `python3 scripts/screen-video/fetch.py <Drive id> --name yt-<code>` then `breakdown.py .recordings/yt-<code>/video.mp4 --mode ad` (over 10 min: `--every 0.5 --threshold 30 --max-gap 3 --width 640 --model base`), in the background at `nice 10`. Read the transcript and index end to end and open the sheets. Then `python3 scripts/screen-video/measure.py`. When done, delete only the `video.mp4` YOU downloaded (Harry has it in Drive), keep sheets and transcript. Check `df` first: stay above 900 MB free.
If ears or eyes were skimmed anywhere, say where.

**Write `docs/marketing/research/ref-breakdowns/<code>.md`, one page, plain English:**
1. In one line: why people watched.
2. First 30 seconds, second by second: what is said (short quotes only), shown, promised.
3. Beat table: time, what happens, why the viewer stays.
4. Voice: talking head, voiceover, or none? Text on screen? Music?
5. Numbers from measure.py: cuts a minute, brightness, share with a face, length.
6. The turn, the ending, the call to action.
7. Weak spots: where it drags or feels fake.
8. **STEAL for Knowitball:** 5 things, each a concrete change to a named video of ours. **DON'T:** 2 things.
Label SEEN / MEASURED / GUESSED.

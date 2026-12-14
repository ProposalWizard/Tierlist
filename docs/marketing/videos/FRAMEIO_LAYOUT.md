# Frame.io layout for YouTube (14 Dec 2026)

Where: Harry's Account > Harry + other clients > **Knowitball**. Never "Personal", never the Zocialgen account.

## The tree

```
Knowitball/
  YouTube Long Form/
    Upload Schedule/
      2026 W51 (Mon 14 – Sun 20 Dec)/
        Mon 14 Dec/  Long form/  Short form/  Static/
        Tue 15 Dec/  Long form/  Short form/  Static/
        Wed 16 Dec/  Long form/  Short form/  Static/
    Yet to upload/
      vNN Name/  long/  short/  thumbnails/recommended/  thumbnails/used/
    Archive (uploaded)/
      vNN Name/  (same inside, with the final file)
    Football Iceberg/
  Short Form/  (Last To Win, To Upload, Uploaded, Archive)
  Upload Schedule/  (the daily statics and shorts by date, from `frameio_kib.py sched`)
  Youtube long form/  (Harry's older folder; leave it as it is)
```

## What goes where

1. **Every long video** has one folder in **Yet to upload**, named with its code: `vNN Name` (for example `v42 Born as Ronaldo v2`). Old 3-digit codes stay in brackets: `v43 The Haaland Paradox (001)`.
2. Inside it: `long/` (every version), `short/` if there is one, `thumbnails/recommended/` (our best 3) and `thumbnails/used/` (the one that went out).
3. **A video with a day** is also copied into that day's folder in **Upload Schedule** (week folder `YYYY Wnn (Mon d – Sun d Mon)`, then `Long form`, `Short form` or `Static`). The file lives in both places.
4. **A video with no day** lives only in Yet to upload.
5. **A short with no long video** goes in `Short Form/To Upload`, not here.

## The rule when a video is posted

When a video goes live on YouTube:
1. Copy its folder from Yet to upload into **Archive (uploaded)**.
2. Put the thumbnail that went out in `thumbnails/used/`.
3. Note the date and the YouTube link on the final file.

## Analytics

Views and other numbers are not kept on Frame.io. They will be linked later through Notion, one page per video, keyed on the same `vNN` code.

## The tool

`docs/marketing/videos/_shared/frameio_kib.py` (run with the frameio-mcp python). Reorganising commands: `tree`, `mkdir`, `mv`, `cp`, `rename`, `put`, `link`, `resolve`. It moves and copies only. It never deletes.

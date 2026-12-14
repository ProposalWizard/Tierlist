# Every Finish / Every Season (Knowitball shorts)

The "every finish" format (Liverpool, Arsenal: 6.8K / 6.9K views on Facebook) was built in another session on branch
`ccr-e4ceba58-g6sz6t`, in `tools/video-render/` (renderer `tally/render2.mjs` + `tally/rows_red.html`, one `batch/<club>/build.py`
per club). That folder is not on branch Harry. To rebuild, take `tools/video-render/tally` and `batch/ucl` from that branch
(`git archive origin/ccr-e4ceba58-g6sz6t tools/video-render/tally tools/video-render/batch/ucl | tar -x -C <dir>`), then drop these in:

| File | What |
|---|---|
| `rows_rm.html` | rows_red.html in Real Madrid colours (royal purple, white bars, gold labels) -> `tally/` |
| `rows_val.html` | rows_rm.html + a VALUE mode (`maxV` in the data): a bar per season to a number (goals), a crest per row, best season flashes -> `tally/` |
| `realmadrid_build.py` | Real Madrid La Liga finish 2000/01-2025/26 -> `batch/realmadrid/build.py` |
| `mbappe_build.py` | Mbappé league goals per season 2015/16-2026/27 so far -> `batch/mbappe/build.py` |
| `covers.py` | both covers, Liverpool/Arsenal cover style in purple |

Data (14 Dec 2026): ESPN standings API (esp.1, season=Y means Y/Y+1) for Real Madrid 2002/03-2025/26 (2000/01 1st and 2001/02 3rd
from memory, before ESPN's data); ESPN athlete stats (id 231388) for Mbappé league goals per club per season.
Codes: 062 Real Madrid Every La Liga Finish, 063 Mbappé Every Season (short-codes.json). YouTube + TikTok only, no Facebook (Harry 14 Dec).

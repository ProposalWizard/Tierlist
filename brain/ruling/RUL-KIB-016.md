---
id: RUL-KIB-016
type: ruling
client: kib
tags: [rule, client-kib]
status: live
date: 2026-12-15
source: "docs/marketing/rulings/2026-12-15-free-first-research.md:2-4"
summary: Save credits. Research runs on free tools first (YouTube search via yt_search_free.py); Apify only when free access is blocked, or to read signals, comments or thumbnails, always with a spend cap.
---
Harry, 15 Dec 2026, after an Apify YouTube search managed 2 searches in 5 minutes: "always save credits where u can and use when acces is blocked only or to read signals, comments or thumbnils".
- YouTube search: `python3 docs/marketing/videos/_shared/yt_search_free.py <queries.json> <out.json>` (132 searches in about a minute, free; gives views, channel, age, length; no subscriber counts).
- Per-video details or comments: try yt-dlp first; if YouTube asks for a sign-in, use Apify with `maxTotalChargeUsd` set (e.g. 0.6 for about 500 comments).
- Say what was spent and what is left after any paid call.

# Comment follow-up praise log

**Update rule.** Harry, 14 Dec 2026: *"make an agent and skill based on the original video and whenever i have praised the output and we can update it - we shld do this for all things we are working on"*.
Whenever Harry praises or criticises a follow-up video, append it here, newest first, in the SAME commit as the work. If the method changes, change `SKILL.md` in that commit too.
Format: date · PRAISE / CRITICISM / RESULT · his exact words · which output · file or link.

**The original video:** our v31 Cunha long, https://www.youtube.com/watch?v=clzG5u1xcMA, and its 62 comments.

**Status:** v55 "The Slip, Part 2" (code 008) is scripted and built; v4 (18 Dec) is voiced by Harry's clone. Harry has not reacted to v4 yet. The method is NOT proven: no praise and no result yet.

## Entries (newest first)

| Date | Kind | Harry's exact words | Output | File / link |
|---|---|---|---|---|
| 18 Dec | DIRECTION | "no I meant use 2 for the full bellingham video" (2 = the clone on eleven_multilingual_v2: "2 - that's really close to my voice - 3 is MILES off") | v55 v4: every one of the 65 lines read by his ElevenLabs clone, each checked with scribe_v1; picture re-timed, every v3.1 picture decision kept | `long/vo55.py --clone`, `long/timings55.py --clone`; `.recordings/v55-slip2/knowitball-v55-slip2-long-v4.mp4` |
| 17 Dec | DIRECTION | "Cut AI comments" | v55 v3.1: the 4 comments saying the video is AI/Claude-made are off every card and wall (53 shown) | `long/comments55.py` `CUT_AI` |
| 17 Dec | CRITICISM | "show the view count on cunha, also show when you say smth like against alaves he got a yello for diving, making the same mistakes again where u are showing a cut out of bellingha instead of full body" | v55 v3 notes: view count made a moment; the real Alavés still; 3 Bellingham cut-outs replaced by full-body 3D / real stills | `v55-slip-part2/long/scenes55.py`; knowitball-explainer rule 20 |
| 17 Dec | DIRECTION | "I want to say that this is also like a follow up from a viral video - have we made it clear in the vid, I want to show all the comments and you can re read them now, and let that show it. It could also be longer if needed" | v55 v2 (3:53) did not say it was a follow-up to a hit, and showed 7 comments. v3 (5:38) says "part two of a video you made blow up" at 0:11 with the real thumbnail + 235,781 views, and shows 57 of 64 comments | `v55-slip-part2/script.md`, `long/comments55.py` |
| 14 Dec | ASK | "follow up to the cunha video - using all the youtube comments (use apify to read the video if needed) ... The cunha vid performed amazing and we need to try and understand why and build on it" | v55 brief | `v55-slip-part2/why-cunha-worked.md` |
| 12 Dec | DIRECTION | "side note on the planned Slip follow up, a commenter mentioned bellingham and that made me realise it's across loads of actions not just shots, and we can use John terry as a joke" | v55 angle | `v55-slip-part2/script.md` |
| 11 Dec | ASK | "on the cunha video the comments are leading me to believe there's enough interest for a follow up ... I want to know how people succesfulyl follow up a 'viral' video" | research | `docs/marketing/research/viral-follow-up-2026-12-11.md` |

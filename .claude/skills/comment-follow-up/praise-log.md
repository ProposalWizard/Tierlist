# Comment follow-up praise log

**Update rule.** Harry, 14 Dec 2026: *"make an agent and skill based on the original video and whenever i have praised the output and we can update it - we shld do this for all things we are working on"*.
Whenever Harry praises or criticises a follow-up video, append it here, newest first, in the SAME commit as the work. If the method changes, change `SKILL.md` in that commit too.
Format: date · PRAISE / CRITICISM / RESULT · his exact words · which output · file or link.

**The original video:** our v31 Cunha long, https://www.youtube.com/watch?v=clzG5u1xcMA, and its 62 comments.

**Status:** v55 "The Slip, Part 2" (code 008). v4 (clone voice) was knocked on 18 Dec ("the voice sucks and the first 30 seconds of the video sucks"). v5 (18 Dec) has a new opening and the guide voice; Harry will record the voiceover himself. Harry has not reacted to v5 yet. The method is NOT proven: no praise and no result yet.

## Entries (newest first)

| Date | Kind | Harry's exact words | Output | File / link |
|---|---|---|---|---|
| 18 Dec | DIRECTION | "what u said is the changes but i'd also then back that up with showing the other players in 3d doing the same and then asking a general open question like is this technique really that good? or smth more interesting" | v55 v5: opens on 3D Bellingham down three times (shot, pass, tackle) under the title question, then Cunha + the 4 players the comments named in 3D (name tags, 1.3-3.2 s each), the Alavés still, ONE open question at 0:18.6, the part-2 proof in one 6 s beat; guide voice | `long/scenes55.py` (v5 OPENING), `long/README.md` "v5"; `.recordings/v55-slip2/knowitball-v55-slip2-long-v5.mp4` |
| 18 Dec | CRITICISM | "the voice sucks and the first 30 seconds of the video sucks" | v55 v4: the clone voice; an opening of one 3D fall, the Alavés stills, then 14 s on a still part-1 thumbnail (0:11-0:25) and a comment wall to 0:31 | `.recordings/v55-slip2/knowitball-v55-slip2-long-v4.mp4` |
| 18 Dec | DIRECTION | "no I meant use 2 for the full bellingham video" (2 = the clone on eleven_multilingual_v2: "2 - that's really close to my voice - 3 is MILES off") | v55 v4: every one of the 65 lines read by his ElevenLabs clone, each checked with scribe_v1; picture re-timed, every v3.1 picture decision kept | `long/vo55.py --clone`, `long/timings55.py --clone`; `.recordings/v55-slip2/knowitball-v55-slip2-long-v4.mp4` |
| 17 Dec | DIRECTION | "Cut AI comments" | v55 v3.1: the 4 comments saying the video is AI/Claude-made are off every card and wall (53 shown) | `long/comments55.py` `CUT_AI` |
| 17 Dec | CRITICISM | "show the view count on cunha, also show when you say smth like against alaves he got a yello for diving, making the same mistakes again where u are showing a cut out of bellingha instead of full body" | v55 v3 notes: view count made a moment; the real Alavés still; 3 Bellingham cut-outs replaced by full-body 3D / real stills | `v55-slip-part2/long/scenes55.py`; knowitball-explainer rule 20 |
| 17 Dec | DIRECTION | "I want to say that this is also like a follow up from a viral video - have we made it clear in the vid, I want to show all the comments and you can re read them now, and let that show it. It could also be longer if needed" | v55 v2 (3:53) did not say it was a follow-up to a hit, and showed 7 comments. v3 (5:38) says "part two of a video you made blow up" at 0:11 with the real thumbnail + 235,781 views, and shows 57 of 64 comments | `v55-slip-part2/script.md`, `long/comments55.py` |
| 14 Dec | ASK | "follow up to the cunha video - using all the youtube comments (use apify to read the video if needed) ... The cunha vid performed amazing and we need to try and understand why and build on it" | v55 brief | `v55-slip-part2/why-cunha-worked.md` |
| 12 Dec | DIRECTION | "side note on the planned Slip follow up, a commenter mentioned bellingham and that made me realise it's across loads of actions not just shots, and we can use John terry as a joke" | v55 angle | `v55-slip-part2/script.md` |
| 11 Dec | ASK | "on the cunha video the comments are leading me to believe there's enough interest for a follow up ... I want to know how people succesfulyl follow up a 'viral' video" | research | `docs/marketing/research/viral-follow-up-2026-12-11.md` |

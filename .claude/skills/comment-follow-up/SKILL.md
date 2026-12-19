---
name: comment-follow-up
description: Follow up a Knowitball video that did well, built from its own comments ("part 2", "you said in the comments") - the method behind v55 "The Slip, Part 2" (code 008), the follow-up to the Cunha slip video. Load WHENEVER someone says "follow up", "part 2", "comment reply video", "use the comments", "the slip follow up", or a video beats the channel's normal views and the next one should ride it. Read praise-log.md first. The look and edit rules come from knowitball-explainer; this skill is the comment research and the script angle.
---

# Comment follow-up

**Why (Harry, 11 Dec 2026):** *"on the cunha video the comments are leading me to believe there's enough interest for a follow up ... I want to know how people succesfulyl follow up a 'viral' video"*.
And 14 Dec: *"follow up to the cunha video - using all the youtube comments (use apify to read the video if needed) ... The cunha vid performed amazing and we need to try and understand why and build on it"*.

**Read first:** `praise-log.md` (here). Then the reference build:
- `docs/marketing/videos/v55-slip-part2/why-cunha-worked.md` (the comment analysis, the model for step 2-4)
- `docs/marketing/videos/v55-slip-part2/script.md` (the script) and `long/README.md` (the build)
- `docs/marketing/research/viral-follow-up-2026-12-11.md` (the evidence: same-topic follow-ups get about 2.19x normal; do not repeat the video)
- Edit and look rules: `.claude/skills/knowitball-explainer/SKILL.md` §8, §8b.

## The original video
Our own v31 Cunha long: https://www.youtube.com/watch?v=clzG5u1xcMA (225,784 views, 6.2% click rate, 62 comments on 14 Dec 2026).

## The method, step by step
1. **Pull the numbers and every comment.** Free first: `yt-dlp --cookies <file decoded from $YT_COOKIES_B64> --write-comments --skip-download <id>` gives views, likes, subscribers and every comment with its likes (v55, 17 Dec: 64 of 64). Apify (`streamers~youtube-comments-scraper`) only if that fails and there is credit. Save raw to `.recordings/<id>/`, never git. Generate the on-screen data file from it (v55 `long/comments55.py`): text and likes only, never the author.
2. **Count, don't guess.** Group the comments. Give each group a count and the like totals. Label each claim MEASURED or REASONED.
3. **Find the 5 reasons it worked.** Quote the comment and its likes for each one (`why-cunha-worked.md` is the model).
4. **Pick the angle from the comments.** The best follow-up widens the idea to a bigger name a commenter gave. v55: a commenter said Bellingham is "ALWAYS on the floor", so the title became "Why Is Bellingham Always On The Floor?".
5. **Take the jokes from the comments** for the twist. v55: John Terry's 2008 penalty slip, given by a commenter. Harry, 12 Dec: *"a commenter mentioned bellingham and that made me realise it's across loads of actions not just shots, and we can use John terry as a joke"*.
6. **Keep the formula** (RUL-KIB-013): question title, 3D in the first 20 s, numbers, 3D mechanics, star comparison, twist, re-hook every 30-40 s.
7. **The comments are the spine, shown, not summarised** (Harry, 17 Dec: "I want to show all the comments ... and let that show it"). Every comment worth showing goes on screen, word for word (spelling and emoji kept), as a Tifo card with NO username (an @name inside the text = a grey blank bar). Group them (players named, "I thought I was the only one", "I do it too", explanations, doubters, notes on our look, top comment, questions and jokes); each group gets a line with its count ("Five of you ..."). A fast wall of ALL of them early ("we read every one") and again at the end. Leave out what is hateful, and comments saying the video is AI- or Claude-made (Harry, 17 Dec: "Cut AI comments"); say so in the script. Hold each card long enough to read (timings `AFTER`). Worked example: v55 `long/scenes55.py` (`ccard`, `grid`, `feed`, `wall_bg`).
8. **Fix what the comments knocked.** v31: "the arms and elbows face the wrong way", "Probably AI generated". Make the 3D men cleaner.
9. **The cold open: show the habit, back it up, ask ONE question, then the proof** (Harry, 18 Dec, on v4: "the first 30 seconds of the video sucks"; then "back that up with showing the other players in 3d doing the same and then asking a general open question ... or smth more interesting"). In order: (a) 3D from frame 0, the main player doing the habit several times, full body, title question on screen; (b) the other players the comments named, in 3D, one quick beat each (1.2-2 s) with a name tag and "YOU NAMED HIM"; (c) ONE open question by about 0:20 that people can argue with in the comments (v55: "So is it cheating, or the reason he's one of the best players in the world?" at 0:18.6); (d) "this is part two" in ONE beat of about 5 s: part 1's REAL thumbnail in a YouTube frame, its real view count (checked that day), our subscriber count, the number of comments read. Never hold a still thumbnail for long (v4: 14 s, knocked). Never an episode number in the title. Worked example: v55 v5 (`long/scenes55.py` "v5 OPENING").
10. **Reply in the old video's comments** once it is posted, and link it from the first video (end screen, pinned comment).

## Hard rules
1. **Never re-cut the first video.** Facebook and YouTube cut reach for duplicates (viral-follow-up research). New question, new pictures.
2. **Every number checked again**, even ones from part 1.
3. **Harry's voice clone** reads the final cut (RUL-KIB-019, 18 Dec 2026; replaces "a guide voice until he records"). Harry records only lines where he is on camera. **BUT on v55 v4, Harry, 18 Dec: "the voice sucks".** v5 went back to the guide voice so he could judge the picture, and he records the whole voiceover himself from the teleprompter. Until Harry passes a clone cut, send a guide-voice cut + a full teleprompter, and ask him which voice. Every clone line is checked with ElevenLabs `scribe_v1` against the script and remade if a word differs. Worked example: v55 v4 (`long/vo55.py --clone`, `long/timings55.py --clone`, `long/README.md` "v4").
4. **No username, no face of a commenter**, ever.
5. **Same edit rules as the explainer long** (knowitball-explainer §8b: his voice only, no wipes, captions on, nothing on screen under 1 s).

## Before sending
- The comment counts in the script match `comments.json`.
- Stills at 6 named seconds; the 3D figures' arms and elbows checked.

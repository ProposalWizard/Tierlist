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
1. **Pull the numbers and every comment.** Apify `streamers~youtube-scraper` (views, likes) and `streamers~youtube-comments-scraper` (all comments, with likes). Save raw to `.recordings/<id>/comments.json`, never git.
2. **Count, don't guess.** Group the comments. Give each group a count and the like totals. Label each claim MEASURED or REASONED.
3. **Find the 5 reasons it worked.** Quote the comment and its likes for each one (`why-cunha-worked.md` is the model).
4. **Pick the angle from the comments.** The best follow-up widens the idea to a bigger name a commenter gave. v55: a commenter said Bellingham is "ALWAYS on the floor", so the title became "Why Is Bellingham Always On The Floor?".
5. **Take the jokes from the comments** for the twist. v55: John Terry's 2008 penalty slip, given by a commenter. Harry, 12 Dec: *"a commenter mentioned bellingham and that made me realise it's across loads of actions not just shots, and we can use John terry as a joke"*.
6. **Keep the formula** (RUL-KIB-013): question title, 3D in the first 20 s, numbers, 3D mechanics, star comparison, twist, re-hook every 30-40 s.
7. **Credit the commenters on screen** as cards with NO usernames ("you said in the comments").
8. **Fix what the comments knocked.** v31: "the arms and elbows face the wrong way", "Probably AI generated". Make the 3D men cleaner.
9. **Open on the first video in one line** ("Last week we showed you ..."), then go straight to the new question by about 0:20.
10. **Reply in the old video's comments** once it is posted, and link it from the first video (end screen, pinned comment).

## Hard rules
1. **Never re-cut the first video.** Facebook and YouTube cut reach for duplicates (viral-follow-up research). New question, new pictures.
2. **Every number checked again**, even ones from part 1.
3. **Harry's voice** for the final cut (RUL-KIB-013). A guide voice is only a placeholder until he records.
4. **No username, no face of a commenter**, ever.
5. **Same edit rules as the explainer long** (knowitball-explainer §8b: his voice only, no wipes, captions on, nothing on screen under 1 s).

## Before sending
- The comment counts in the script match `comments.json`.
- Stills at 6 named seconds; the 3D figures' arms and elbows checked.

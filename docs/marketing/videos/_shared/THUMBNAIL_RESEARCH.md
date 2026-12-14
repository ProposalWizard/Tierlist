# Thumbnail research: do this before any thumbnail

Harry, 14 Dec 2026: *"there are ai faceless videos with this exact niche - u used the same two thumbnails for research every time and never changed ur paremeters - terrible thumbnail planning"*.
First full run: `../v42-born-ronaldo/thumbnail-research.md`.

## The checklist (every video, every lab round)

1. **Write the searches.** `<video>/niche-queries.json`: 20-30 searches. Include the exact title, the player's name with other wordings, the same format for 3-4 other players, the format with no football at all (the packaging the football ones copy), and the faceless AI versions ("POV you are…", "your life as…").
2. **Pull the niche.** `python3 _shared/yt_niche.py <video folder>` (Apify, about $0.005 a result, so about $2 for 28 x 20; `APIFY_TOKEN`, never printed). Writes `.recordings/thumbs/<slug>/niche/niche.json` (views, subs, age, views a day, views / subs) and every thumbnail. Never in git.
3. **Group it.** Write `niche/groups.json`: the exact niche, the format's winners outside football, the life-story / topic winners, and "outliers" (views / subs, channels with 300+ subs). Note each group's size, median views, and how many are under 30 days old: a crowded new niche is not the same as demand.
4. **Look.** `python3 _shared/yt_niche_sheet.py <slug> <group> 30` for each group. Open every sheet and look at every thumbnail.
5. **Count the patterns by hand.** Art style, who is shown (child, "you", the player), the split or contrast, word count and which words, colours, labels. Write each as "N of 30". Find the rivals' exact words so ours are not the same.
6. **Write the brief.** 5-8 rules that follow from the counts. For each old option, one line on how it fails the brief.
7. **Credits.** If the winners depend on something we cannot make for free (AI illustration of a scene, a 3D render), say so with an estimate and let Harry decide. Never an AI-drawn or AI-altered real player's face in a thumbnail without his say (RUL-KIB-014 covers viral video, not thumbnails).
8. **Build 8-10 options** with `_shared/thumb_feed_make.py` (panels, divider, arrows, labels; our own drawings and Commons photo cut-outs). One option should be a control that drops the thing you think is working.
9. **Test in a real feed.** In `thumb-feed.json` set `"niche": {...}` (see `thumb_feed_lab.py`): each option's row gets a DIFFERENT random set of real niche videos, and the tab gets the real search page for the main search, with ours placed in it. Never a fixed pair of neighbours again.
10. **Titles from the formula.** 2-3 titles that follow the winners' title formula, each fact checked against the script.
11. **Publish the lab, write `<video>/thumbnail-research.md`** (top 15 table with links and views a day, the counts, the brief, what you saw and did not).

## Next round = new parameters

A new round on the same video starts again from step 2 (`--refresh`), with new searches if the first round missed a group. Name what changed in the brief and why.

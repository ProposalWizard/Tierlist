---
name: video-concepting
description: The CONCEPTING phase of a Knowitball video, before any script. Research the signals for an idea (is anyone interested, has it been done, did something just happen), find the gap, and turn that into ONE idea = a title + a thumbnail, which then drives the script. Load WHENEVER Harry says "creative strategy", "concept", "research this idea", "is there a signal", "what are people searching", "should we make X", "check the plan", hands over a post/clip as a "signal", or before ANY new long video or Short is scripted. Also for checking the whole content plan or bank against signals. NOT the script (scriptwriting / knowitball-explainer) and NOT the title/thumbnail rescue of a posted video (that uses the same tool, step 5).
---

# video-concepting: signals first, then the idea, then the video

**Why (Harry, 11 Dec 2026):** *"I want to before even thinking about the script, do creative strategy ... the research should lead to an idea (title/thumbnail) and that idea should lead to the final product. I don't think that haaland or raphinha vids would 'fail' because of execution, I think we just didn't find the correct signals for a concept."*
And: *"what you did ... where u found other haaland vids similar to mine and saw their views was interesting not only to find a gap in the market but to see interest. Like i'm sure less people would have done cunha slip videos."*

Tool: `scripts/marketing/concept-research/signal.py` (public YouTube search + autocomplete, no login, no key).

**Read `praise-log.md` first** (Harry's praise and criticism of past concept rounds, newest first). Append his next reaction there in the same commit.

## 0. THE SATURATION GATE - before ANY script, build or recording (Harry, 14 Dec 2026)
Harry, after the Ronaldo niche pull: *"THIS is why research is SO important - here you can see that I was about to spend time on a concept which is EXTREMELY saturated ... niches are getting eaten up and we need to find the gaps - u can also see what video thumbnails BANGED and if u can access transcripts that too - this is an important step of every video"*.
1. Pull the niche (`docs/marketing/videos/_shared/yt_niche.py`, 20+ searches incl. the exact title, the format, the player, and non-football versions of the format).
   **Same depth every time** (Harry, 14 Dec: *"too narrow on those - I want the same level always"*): about 28-32 searches and 400+ videos, the v42 Ronaldo pull being the bar. If Apify's monthly cap is hit (HTTP 403 "Monthly usage hard limit exceeded"), fill the missing searches with `yt-dlp ytsearch40` (details for the top ~20, cookies from YT_COOKIES_B64) and MERGE into `niche.json`; never re-run `yt_niche.py` over a niche.json other agents have added to (it rebuilds from `raw/`). Write the result to `<video>/saturation.md` (v55, v56 are the examples).
2. Count the competition: how many videos on this exact idea, how many in the last 30 days, their median views and views/day. Example that failed the gate: "What If You Were Born as Cristiano Ronaldo?" = 41 videos from 39 channels, 40 under 30 days old, median 100 views, 38 identical titles (v42, 14 Dec).
3. Find what BANGED: the outliers (views/day, views ÷ subs), their thumbnails on a contact sheet (`yt_niche_sheet.py`), and their transcripts where we can get them (hook, structure, length).
4. Verdict, written before anything is built: GAP (go), CROWDED BUT WE HAVE AN EDGE (name it), or SATURATED (change the angle, the player or the story form, then re-run the gate).
5. Only then: script, thumbnail lab, build.

## 1. The four questions (answer all four before an idea is "on")

| # | Question | How to measure | Command |
|---|---|---|---|
| 1 | **Searched:** what do people want to know? | Autocomplete on YouTube AND Google. A search on both is real demand. | `signal.py ac "dele alli"` |
| 2 | **Interest:** are people watching this TOPIC now? | Videos on the wider topic in the last 12 months: how many over 100k, the median. | `--wide "dele alli"` |
| 3 | **Supply / gap:** has THIS idea been made, and did it work? | The similar videos, their views and age. | `signal.py idea "<words>"` |
| 4 | **Trigger:** did something just happen? | By hand: a clip viral on TikTok, a big account posting it (Premier League X), news in the last 72 h. | read it, link it |

## 2. Read the result (our own cases are the key)

| Interest | Similar videos | Trigger | What it means | Our case |
|---|---|---|---|---|
| any | almost none | **yes** | **GAP: make it today** | Cunha slip: before ours, the similar videos had 4k and 1k, nobody searched "cunha slip". The slide was viral on TikTok and the PL posted it. Ours: 174k+, 97% from Browse, 6-7% click rate. |
| low | a few, and they **flopped** | no | **DEAD ZONE, not a gap** | Haaland touches: similar videos 88k, 1k, 1k, 0k. Ours: 1.9% click rate. |
| high | many, recent, 100k+ | any | **CROWDED: only with a new angle** | Dele "what happened": 5+ videos at 300-611k this month. |
| high | none on the exact angle | soft | **GAP inside a hot topic** | Dele's "World Cup 2026" daily alarm: searched ("dele alli 2026 world cup alarm"), only the 282k source clip exists, nobody built a video on it. Harry: not a good title (11 Dec). A gap is not automatically a title; it still has to pass 3d. |
| low | none | no | **SWING**: allowed, labelled, max 1 in 5 videos | Football Iceberg; "If you were born as X" (5k proof) |

- **Similar videos tell you two things at once** (Harry): their views = interest, their count = competition. Few videos with big views = the gap. Few videos with tiny views = nobody cares.
- **Searched is not required for Browse hits.** Cunha had no searches; it lived on Browse. For a trigger video, a trigger + interest is enough. For evergreen, searched matters most.
- **A trigger is required for player videos** (paradox, "why does X"). Evergreen formats (rules, kit, tactics history, iceberg) can go without one.
- **One post is not a signal on its own.** A post + its comments + a matching search or a viral clip is.

## 3. The steps

1. **Topic searches:** `signal.py ac "<topic>"`. Group the searches into 4-6 "what they want to know" buckets (worked example: Dele = is he finished / how good was he / what went wrong / the stream / the 2026 World Cup).
2. **The signal post (if any):** read its comments. X and TikTok photo posts need a login: ask Harry for screenshots in ONE line, keep working meanwhile. Note what commenters argue about; that is the hook.
3. **Supply and interest** for each candidate angle: `signal.py idea "<angle words>" --ac "<start>" --word <key word> --wide "<topic>"`. Look at the similar titles and thumbnails (`i.ytimg.com/vi/<id>/hqdefault.jpg` into a contact sheet).
4. **The trigger:** check the last 72 h (web search, the PL account, TikTok). Write the date.
5. **The idea = title + thumbnail** (then the thumbnail lab, 3e). Build it from what won in step 3, not from our last video:
   - The title is a claim or a story in plain words ("The Striker Who Refused To Run And Still Outscored Everyone" 2.8M), not "Why X does Y".
   - The thumbnail carries 2-4 words that do NOT repeat the title, on a full-bleed real photo.
   - Never copy the "same Cunha vibes" by reflex (Harry, 10 Dec).
6. **The beats** come from the viral moments people already know (from steps 1-3), in the Cunha outline: hook, Harry's face straight after the hook, facecam check-ins through the video. Still no script.
6b. **A format copied from a reference video (a remake, "do Pazjor's Imperialism for the UCL"): measure the reference now** (RUL-KIB-018): `python3 scripts/screen-video/measure.py .recordings/<ref>/video.mp4`. Put its pace, motion, brightness, colour and facecam numbers in `concept.md` as the targets the build must hit (e.g. "cuts 25/min, brightness 0.49+, a face on screen 1 second in 3, at 40% of the height"). The build is held to them with `compare.py` before Harry sees it (`screen-video` playbook D). A cut count alone is not the format: in the UCL animatic the count matched and the video still felt slow, dark and frozen.
7. **Write the concept card** in the video's folder as `concept.md`: the four answers with numbers and links, the idea, the beats, the verdict, and SEEN / MEASURED / NOT CHECKED on each line.
8. **Hand it to Harry in chat in full**, then the script phase starts.

## 3b. Finish ALL the research before the idea (Harry, 11 Dec 2026)

*"finish all research and audience data before building, you may find out more about what people want to know/see."*
Do not offer a title until every source below is read, or marked blocked:
- **The signal post:** its text, numbers (views, likes, replies) and pictures. `api.fxtwitter.com/<user>/status/<id>` reads a public X post without a login (the post only; NOT the replies).
- **The audience's own words:** replies to the post, top YouTube comments on the 3 biggest similar videos, TikTok comments, Reddit threads. From a cloud session X replies, YouTube comments (403) and Reddit (bot page) are all BLOCKED (seen 11 Dec 2026). Never get round a login wall. Ask Harry for screenshots or pasted comments in one line, and say the idea is waiting on them.
- **The searches** (step 1), **similar videos** (step 3), **the trigger** (step 4).

## 3c. Look at other sports for the gap (Harry, 11 Dec 2026)

*"seeing smth the NFL or other sports did (like the iceberg) and finding gaps is great."*
For every format idea, run the same search with the other sport's word: `signal.py idea "nfl iceberg"` against `"football iceberg"`. A format that is big in NFL/NBA/F1 and missing in football is a gap (NFL iceberg 443k in the last 12 months; the football ones are dark/creepy only).

## 3d. Title and thumbnail rules (from the two references Harry sent, 11 Dec 2026)

- **A strong opinion, not a statement** (MrBeast, via TikTok ZN8CuU3MG): not "I like bananas" but "bananas are the best goddamn food on the planet". The title should make people say "what did he just say?". A soft "Why X does Y" is the "I like bananas" version.
- **Simple: say what they get** (TikTok ZN8CuyALX).
- **Thumbnails are scanned top-left to bottom-right:** the main thing (text, an object, a result) on the LEFT, the face on the RIGHT.
- **The first line of the video confirms the click:** it is the title, or its follow-up.
- **Upload 3 completely different thumbnails** to Test & Compare, then build the next versions around the winner.
- **Write the intro so it can be pitched from more than one angle**, so the 3 thumbnails can each sell a different angle.
- Under 3% click rate, YouTube pushes a video slowly (the creator's claim, not measured by us; our Haaland was 1.9%, Cunha 6-7%).

## 3e. The THUMBNAIL LAB: a key part of every video (Harry, 11 Dec 2026)

*"the thumbnail lab should be a key part of concepting/ creating a video too."* From TikTok ZN8Cqsa9k: a Star Wars creator got 6.0% CTR and 285k views in 4 days after about 30 dated rounds of thumbnails and YouTube title + thumbnail A/B tests. His winner was a huge face crop plus 3 words ("I GET IT."), the same shape as our Cunha at 6.2%.
- **Every video gets a lab:** `docs/marketing/videos/<video>/thumb-lab.json` (the rounds, in git) and a page built by `python3 docs/marketing/videos/_shared/thumb_lab.py <video folder>` (images stay in `.recordings/`, published as an artifact). The same link is republished each round.
- **Every round needs a "why" and a "learned → next"** (Harry, 11 Dec 2026: "I want to see why you're making them"): `why` = the research finding or the last round's result that led here; `learned` = what it showed and what the next round does. The page is a timeline, oldest first: Page 0 (what already works, with plain numbers), every round, then "Why these top 3" with each pick's evidence AND honest weakness. Field list: the docstring of `thumb_lab.py`.
- **A round tests ONE idea**, and is named after it ("less is more", "bigger face", "text left vs none"). 6-12 options, each shown at phone size (320 px) beside full size. Harry marks picks; picks go into the next round.
- **Research picks what each round tests, not a fixed pipeline** (Harry, 11 Dec 2026: *"doesn't always have to be blender too - that's just some of the tests - u need to use ur research"*). Before each round, write the idea it tests and the evidence behind it (our CTR log, the similar-video sheet from step 3, the references in 3d). Then use whatever tool tests that idea best: quick sketches, real stills or cut-outs (YouTube is allowed stills), a Blender scene when depth or a pose we can't photograph is the point, a crop or text change on an earlier winner. Higgsfield only with Harry's yes and the credit cost, every time.
- **The test decides, not taste.** The top 3 go into YouTube Test & Compare; both titles into the title test. Winner vs the next challenger, again and again.
- **Log the result** in the lab (CTR, views, test winner) so every video's lab teaches the next. Short-only videos get a lab for the cover too.

## 4. Checking a whole plan or bank

`signal.py plan scripts/marketing/concept-research/bank-ideas.json` gives one line per idea. Rule for the bank (proposed 11 Dec 2026, waiting on Harry's yes):
- every idea carries a signal line before it is scripted;
- 2 of the measured checks + a trigger (player videos) or 2 measured checks (evergreen) = make it;
- otherwise it is a labelled swing, max 1 in 5.
First full run: `docs/marketing/research/signal-check-2026-12-11.md`.

## 5. Limits (say them out loud)

- Search shows about 20 results and moves between runs: numbers rank ideas, they are not facts.
- The words matter. "Ball hexagons" found 7k with one phrasing; the bank's 23M came from another. Try 2-3 phrasings before calling an idea weak.
- `--word` can match the wrong search ("haaland touch hair"). Read the suggestions, do not trust the yes/no.
- Search pages mix in unrelated videos (a Marathi song for "dele alli"). Read the titles.
- Autocomplete shows what people type, not how many. Nothing here measures Browse; the closest stand-in is the wider-topic interest.

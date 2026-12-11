---
name: video-concepting
description: The CONCEPTING phase of a Knowitball video, before any script. Research the signals for an idea (is anyone interested, has it been done, did something just happen), find the gap, and turn that into ONE idea = a title + a thumbnail, which then drives the script. Load WHENEVER Harry says "creative strategy", "concept", "research this idea", "is there a signal", "what are people searching", "should we make X", "check the plan", hands over a post/clip as a "signal", or before ANY new long video or Short is scripted. Also for checking the whole content plan or bank against signals. NOT the script (scriptwriting / knowitball-explainer) and NOT the title/thumbnail rescue of a posted video (that uses the same tool, step 5).
---

# video-concepting: signals first, then the idea, then the video

**Why (Harry, 11 Dec 2026):** *"I want to before even thinking about the script, do creative strategy ... the research should lead to an idea (title/thumbnail) and that idea should lead to the final product. I don't think that haaland or raphinha vids would 'fail' because of execution, I think we just didn't find the correct signals for a concept."*
And: *"what you did ... where u found other haaland vids similar to mine and saw their views was interesting not only to find a gap in the market but to see interest. Like i'm sure less people would have done cunha slip videos."*

Tool: `scripts/marketing/concept-research/signal.py` (public YouTube search + autocomplete, no login, no key).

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
| high | none on the exact angle | soft | **GAP inside a hot topic** | Dele's "World Cup 2026" daily alarm: searched ("dele alli 2026 world cup alarm"), only the 282k source clip exists, nobody built a video on it. |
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
5. **The idea = title + thumbnail.** Build it from what won in step 3, not from our last video:
   - The title is a claim or a story in plain words ("The Striker Who Refused To Run And Still Outscored Everyone" 2.8M), not "Why X does Y".
   - The thumbnail carries 2-4 words that do NOT repeat the title, on a full-bleed real photo.
   - Never copy the "same Cunha vibes" by reflex (Harry, 10 Dec).
6. **The beats** come from the viral moments people already know (from steps 1-3), in the Cunha outline: hook, Harry's face straight after the hook, facecam check-ins through the video. Still no script.
7. **Write the concept card** in the video's folder as `concept.md`: the four answers with numbers and links, the idea, the beats, the verdict, and SEEN / MEASURED / NOT CHECKED on each line.
8. **Hand it to Harry in chat in full**, then the script phase starts.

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

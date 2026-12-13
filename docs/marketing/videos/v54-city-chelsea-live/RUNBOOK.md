# City v Chelsea fast analysis: match-day runbook (12 Dec 2026, KO 17:30 UK)

Goal (Harry): "upload an analysis video after 30 mins - 1 hour - pure speed". Short first (~FT+20), long at ~FT+45.

## What Harry sends (drop in chat, any format)
| When | What | Saved as |
|---|---|---|
| During the game | Each big moment: the minute + one line ("38' Haaland free at back post, Colwill lost him") + a TV screenshot | `still_m1.jpg`, `still_m2.jpg`, ... |
| Full time | Your opening to camera, 15-25 s: ONE question + one surprising claim + "let's take a look". No score recap, no line-ups (see "The first 30 seconds") | `open.mp4` |
| Full time | (optional) You on camera setting up each moment, 15-40 s | `face_m1`, `face_m2`, ... |
| Full time | One voice note per moment, played over the 3D, 30-60 s each | `vo_m1`, `vo_m2`, ... |
| Full time | (optional) You on the numbers, 20-40 s, over the stats card | `vo_stats` |
| Full time | Player of the match, 5-15 s (video or audio) | `end` |
| Full time | The short's voice, 15-25 s, the best moment | `vo_short` |
Everything lives in `.recordings/v54-live/` (never in git).

## The first 30 seconds (12 Dec breakdown of the reference videos; Harry: "make all changes to the plan based on breakdown vids that perform")
Football Made Simple (218k views) asks a question in the first 8 s and starts the first idea at 0:24.
The 3D channel (150 views) does a logo, stats, the result and both line-ups, and reaches its first idea at about 1:45. Copy the first, never the second.
- Order: 3D cold open with the question on it -> 1.6 s score/VS card (`title_line` = the question) -> your opening -> moment 1 -> the numbers (3 rows) -> the rest.
- `cold_hook` and `title_line` are a QUESTION the video answers ("64% of the ball and nothing to show. Why?"), never a summary.
- Your opening: the question, one surprising claim ("X, of all people, ended up..."), then "Let's take a look". Under 25 s.
- No line-ups read out, no form guide, no logo intro, ever.
- Each moment's voice note starts with where to look: "Watch Gvardiol..." (CBS, 0:28: "pay attention to the left back"), then the 3D plays. Explain it as a chain: he goes, so his team-mate follows, so the gap opens.
- Before player of the match: the verdict card with one hero and one villain, you to camera, about 20 s (CBS spends its back half on blame; it is what people comment on).
- End on a question for the comments ("does this change how you see Maresca's City?").

## Clips from X, for reference only (Harry, 12 Dec: "after a big moment - use apify to find it on twitter")
`python3 find_clip.py "Haaland goal" --mins 15 [--get N]` lists the most-viewed X videos of the last N minutes and saves one to `.recordings/v54-live/clips/`.
Use it to see where the men and the ball went, then build the 3D. Never put the clip itself in the video. About 1p a search.

## Length: 5-10 min (Harry, 12 Dec: "this is a 5-10 min vid")
The pictures stretch to your voice, so the length is set by what you record. Rough budget for ~7 min:
reaction 0:40 · score card 0:03 · numbers 0:30 · 4-5 moments x (set-up 0:30 + over the 3D 0:45) · player of the match 0:20 · end 0:03.
Render: about 40 s per minute of video, so an 8 min video renders in about 5 min.

## What Claude does
1. 16:30: `python3 live.py --sync` (line-ups into match.json), fix kits if either side wears away/third.
2. 17:30: `python3 live.py --watch` in the background. Each goal or big chance becomes `moments/mN.json` (copy `example.json`), built from the feed + Harry's line + screenshot, checked by eye (`play3d.py moments/mN.json --still t,cam`).
3. Half time: render the moments so far (`play3d.py moments/mN.json`), check sheets.
4. Full time: set score, `motm`, titles, `short_moment`, `short_hook`, `thumb` in match.json (score from the feed + BBC).
5. `python3 build.py short` (about 20 s) -> check -> send. `python3 build.py long` (about 1 min per minute of video) -> check -> send. `python3 thumb.py`.
6. Upload copy below, then Frame.io (`frameio_kib.py up ...` + `note` with the copy).

**City's manager is Enzo Maresca, not Pep** (Man City channel 'Five In Five: The Enzo Maresca Era Begins'; Sky Sports News 11 Dec: 'Do I have regrets leaving Chelsea? Enzo Maresca weighs up former club clash'). He managed Chelsea before Alonso: his old club, like Enzo Fernandez.

**HARD RULE: no musical stings or fake transitions, ever** (Harry, 12 Dec 2026, Frame comments on v54 long v3: "your obssesed with these werid music filled horrible on screen random transitions innit - stop this"; "trying to sneak in this stupid music lol this should be a hrd rule to ever do this again"). No jingles, stings or music hits on top of the music bed at cuts, cards or graphics. The only music is one bed that starts at 0:00 and rises and falls with the script, louder slightly when no voice plays. Transitions: ONE consistent house transition, with real sound (a soft whoosh, a crowd swell, a kick or stud sound), never a musical one; hard cuts inside a moment. No shot under 1.2 s unless it is meant to be there. build.py asserts no sting file is used.

**Thumbnails ALWAYS go through the thumbnail lab page** (Harry, 12 Dec 2026: "not 3 options - always run the thumbnail artifact"). Each title gets a new round (8-12 variants) in thumb-lab.json, the page is rebuilt and republished to the same lab link (https://claude.ai/artifact/Hkfy84k8e2z7Zzd9oW3C2i). Never hand back a short list of images in chat instead.

**The quality bar for thumbnails (Harry, 12 Dec 2026, on the v54 round 5 remakes: "see this is the level I want from the thumbnail tests").** Copy a proven winner's layout exactly, then match its finish: a sharp real press photo of the manager (Harry finds it), cut out clean with no white sticker outline, one face at the edge taking about 40% of the width, a real wide shot of the pitch with the tactic drawn ON it in perspective (glowing discs, lines, a spotlight), and short tilted text boxes. Builder: `thumbs_r5.py` (inputs at the top, re-renders in about 10 s). Higgsfield only for backgrounds or anonymous figures, never faces.

## Titles and thumbnails by result (12 Dec research: 12 single-match analysis videos, 200k-711k views)
What wins (SEEN, YouTube search, 12 Dec): **12 of 12 lead with the MANAGER, not a player or the score.** Title = "How [manager]'s tactics [beat/broke/won] [opponent or game]", or manager v manager ("How Pep Nullified Arteta", "Arteta Found The Flaw In Alonso's System"). No score in the title.
Thumbnail = manager cut-out on one side (face big, a clear mood: smug, worried, fist) + a tactical drawing on the pitch (glowing lines between 3-4 men, a coloured zone) + 2-3 words in caps in a box (MASTERCLASS, DID YOU SEE IT?, TACTICAL DOMINATION, SECRET WEAPON) + both badges small. Our 3D frame is the drawing (our edge: nobody else has it).
| Result | Long title | Thumbnail | Short hook |
|---|---|---|---|
| City win | How Maresca Found The Flaw In Alonso's Chelsea | Maresca, smug + "TOO EASY" or "MASTERCLASS" | HOW WAS [PLAYER] THIS FREE? |
| Chelsea win | How Alonso Out-Coached Maresca (Chelsea's first PL win at City since 2021: check the record, 2 sources) | Alonso, calm + Maresca, head in hands + "HE DID IT AGAIN" | HOW CHELSEA BROKE CITY |
| Draw | Maresca v Alonso: Who Actually Won The Tactical Battle? | both faces + "WHO WON?" | THE MOMENT [TEAM] LOST 2 POINTS |
| One player decides it, or X won't stop talking about one | Team-weakness form: "How Chelsea Exposed City's Defence" (Brighton/Arsenal, 205k) | the manager + the player ringed in the 3D | -- |
Manager photos are press photos: cut out, kept in .recordings/, never in git. Pick from the X buzz log (buzz.py) at FT: if one name dominates, use the last row.

## Rules
- No match video, ever. Screenshots only, a few seconds, credited (`credit` in match.json).
- Every 3D moment is marked ILLUSTRATION (play3d does it).
- Every number on screen from the feed AND a second source.
- Harry's voice only (no AI voice where he recorded).

## Upload copy template
```
[TITLE]

[Score line]. The 3 moments that decided it, rebuilt in 3D: [moment 1], [moment 2], [moment 3].
Player of the match: [name]. Rate him out of 10 in the comments.

0:00 Full-time reaction
[0:xx] [moment 1]
[0:xx] [moment 2]
[0:xx] [moment 3]
[0:xx] Player of the match

Images: [credit]. 3D recreations are illustrations made by Knowitball.
#ManCity #Chelsea #PremierLeague #MCICHE
```

## Big nights: adapt the shape, not the tools (Harry, 12 Dec: "how do we adapt to big moments, crazy results")
Extras go in match.json `"extras"`: `{"at": "after_stats" | "before:<id>" | "after:<id>" | "before_motm", "kind": "timeline" | "bigstat" | "verdict", "vo": "<stem>", ...}`.
`live.py --sync` fills `"events"` (goals, red cards) for the timeline.

| What happens | Shape of the long video | Extras | Short |
|---|---|---|---|
| Normal game | reaction, numbers, 4-5 moments, player of the match | none | best goal in 3D |
| Thriller (5+ goals) | every goal is a moment, shorter each (30 s voice) | `timeline` after the numbers | the craziest goal |
| One huge call (red, penalty, VAR) | lead with it: moment 1 = the call, 3 cameras | `verdict` after that moment (what + the Law + RIGHT/WRONG CALL) | the call in 3D + "right call?" |
| Late winner / comeback | moments in time order, the turning point last | `timeline` before the last moment | the winner |
| Chelsea win (first in the PL since May 2021) | the curse angle | `bigstat` big "10", line "PL games without a Chelsea win over City. Until tonight." | how Chelsea broke City |
| Record or milestone (e.g. a Haaland landmark) | the record is the hook | `bigstat` with the number, 2 sources in `source` | the record goal |
| 0-0 / dull | "why nobody scored": the 3 best chances + the shape (top camera) | none | the best miss |
Rule for any number on a card: the feed + a second source, written in `source`.

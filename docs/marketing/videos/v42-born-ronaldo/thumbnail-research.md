# v42 "Born as Ronaldo": thumbnail research (round 2, 14 Dec 2026)

Why this exists: Harry, 14 Dec: *"there are ai faceless videos with this exact niche - u used the same two thumbnails for research every time and never changed ur paremeters - terrible thumbnail planning"*. He was right. Round 1 (8 options) showed every option next to the same 2 unrelated videos (a skills compilation and a Zidane tactics video). Nobody looked at the niche first.

Method: `../_shared/THUMBNAIL_RESEARCH.md`. Data: Apify `streamers/youtube-scraper`, 28 searches (`niche-queries.json`), 20 results each, run 14 Dec 2026. 449 unique videos, 437 kept (long-form only, 2 min or more). Raw data, thumbnails and contact sheets: `.recordings/thumbs/v42-born-ronaldo/niche/` (never in git).
Lab page (rebuilt): https://claude.ai/artifact/UMNDKLVagucvTpmci5RRiA (tab "v42 Ronaldo").

## 1. What the niche is

| Group | Videos | Median views | Median views a day | Under 1,000 subs | Made in the last 30 days |
|---|---|---|---|---|---|
| Football "born as / your life as / POV" | 117 | 96 | 7 | 108 | 89 |
| Of those: exactly "Born as Cristiano Ronaldo" | 41 (39 channels) | 100 | n/a | n/a | 40 |
| Non-football "born as / your life as" (the format) | 140 | 255 | 10 | 84 | 93 |
| Ronaldo / Pelé life story (not second person) | 31 | 1.4M | 2,750 | 4 | 5 |

Measured. The plain reading:
1. **The exact niche is a crowd of brand-new AI faceless channels, and it is not working for them.** 41 "What if you were born as Cristiano Ronaldo?" videos in 30 days, from 39 channels. 38 of the 41 titles start with those exact words. The best one (Cradle to GOAT) has 5.5K views, 194 a day.
2. **The demand is the Ronaldo life story,** not the "born as" wrapper: median 1.4M views.
3. **The format's winners are not football.** Born in Lore (the channel Harry gave on 9 Dec, `UCBV6H_ZzQHW8O1h7NoiaW_w`) does 7.6M on "Born as Ghost". Its split thumbnail is what all the football copies copy.

## 2. Top 15 of the niche, by views a day

| # | Video | Channel | Subs | Views | Age | Views a day | Views / subs |
|---|---|---|---|---|---|---|---|
| 1 | [What If You Grew Up in 100x Gravity?](https://www.youtube.com/watch?v=JjM6StimdM4) | Miko | 76K | 3.4M | 2 d | 1.4M | 45x |
| 2 | [What If You Were Reborn With Infinite Money?](https://www.youtube.com/watch?v=vPH0iWGX3OY) | IFNation | 68K | 1.2M | 4 d | 314K | 18x |
| 3 | [What If You Were Born as Ghost? / Call of Duty](https://www.youtube.com/watch?v=pVUgJt1sDmI) | Born in Lore | 81K | 7.6M | 26 d | 298K | 95x |
| 4 | [What If You Were Born As A God?](https://www.youtube.com/watch?v=fHjcjklQ1DI) | Reality Glitch | 14K | 361K | 1 d | 270K | 26x |
| 5 | [What If You Were Born as Leon S. Kennedy?](https://www.youtube.com/watch?v=7lpQJks2LAo) | Born in Lore | 81K | 200K | 2 d | 119K | 2x |
| 6 | [What If You Were Born With 1 IN A BILLION Eyes?](https://www.youtube.com/watch?v=s3f0iDhZuuA) | Just Someone | 3K | 645K | 8 d | 85K | 210x |
| 7 | [The Full Story of Cristiano Ronaldo](https://www.youtube.com/watch?v=VNaj4yhqtQg) | FDOR | 1.4M | 50.5M | 771 d | 65K | 37x |
| 8 | [What If You Were Born With INFINITE IQ in a STRICT FAMILY?](https://www.youtube.com/watch?v=cb9xcGojVWg) | WHATIFLAB | 267 | 160K | 3 d | 61K | 600x |
| 9 | [What If You Were Born as Kratos?](https://www.youtube.com/watch?v=cB5AnPSKXr8) | Born in Lore | 81K | 1.8M | 45 d | 39K | 22x |
| 10 | [What If You Were the Richest Baby on Earth but Understood Everything?](https://www.youtube.com/watch?v=1sm1kKZAxhQ) | Real Aside | 14K | 607K | 19 d | 32K | 44x |
| 11 | [What If You Were Born With Infinite Knowledge?](https://www.youtube.com/watch?v=N3NDJKIvV-g) | ConChaser | 40K | 71K | 2 d | 28K | 2x |
| 12 | [What If You Were Born in a Medieval World With Modern Knowledge?](https://www.youtube.com/watch?v=OCPZGvqIEDk) | Reality Glitch | 14K | 79K | 3 d | 28K | 6x |
| 13 | [Biography of Ronaldo, Part 1 (Malayalam)](https://www.youtube.com/watch?v=8VK2vNRfo_A) | Cinemagic | 1.1M | 112K | 5 d | 24K | 0.1x |
| 14 | [What If You Were Born as Arthur Morgan?](https://www.youtube.com/watch?v=WKJKhnOD65o) | Born in Lore | 81K | 817K | 43 d | 19K | 10x |
| 15 | [POV: You're an AI Born 9 Seconds Ago](https://www.youtube.com/watch?v=9XlOaVItUgI) | Species | 480K | 2.2M | 120 d | 18K | 5x |

**The Ronaldo videos that beat their channel size** (20x subs or more, channels with 300+ subs):

| Video | Subs | Views | Views / subs | Thumbnail |
|---|---|---|---|---|
| [From Slums to Superstar](https://www.youtube.com/watch?v=GXkpFgX4DS0) (luxe legends) | 3.8K | 848K | 222x | poor boy with a ball, left / Ronaldo with Ballon d'Or + jet, right; "FROM NOTHING TO EVERYTHING" |
| [Evolution of Cristiano Ronaldo (animated)](https://www.youtube.com/watch?v=p5SjX8lAph0) (diarymation) | 13K | 2.7M | 202x | three panels 1993 / 2005 / 2026 |
| [Cristiano Ronaldo: The Full Story](https://www.youtube.com/watch?v=tFRc0sXai0c) (Podium) | 2.2K | 350K | 160x | real face + "Don't cry, Cristiano." |
| [Sad Song Ronaldo Story](https://www.youtube.com/watch?v=OQeYEqdx_WA) (Pungoe) | 43K | 5.7M | 131x | poor boy, left / Sporting Ronaldo, right |
| [Transformation From 1985 To 2025](https://www.youtube.com/watch?v=nt4SbEyfbus) (Real Data 360) | 53K | 3.9M | 73x | real photos, one per age, year labels |
| [The Entire History Of Cristiano Ronaldo](https://www.youtube.com/watch?v=d4kNFDwWYWI) (Goal Zone) | 68K | 2.9M | 43x | one face split: young in a poor street / now with a Ferrari |
| [The Boy Who Became the Greatest Goal Scorer](https://www.youtube.com/watch?v=XoSfu32aOv8) (HitoCast) | 35K | 734K | 21x | real face + a boy in a street |

Contact sheets (looked at, every thumbnail): `sheet_niche.jpg` (top 30 overall), `sheet_football_bornas.jpg` (top 30 football copies), `sheet_outliers.jpg` (top 30 by views / subs), all in `.recordings/thumbs/v42-born-ronaldo/niche/`.

## 3. The patterns, with counts (I looked at each sheet and counted by hand)

1. **Art style.** 25 of the top 30 niche thumbnails are drawings (AI illustration or cartoon). 30 of the top 30 football copies are AI drawings. **0 of 30 football copies use a real photo.** Real photos appear only in the life-story group (4 of the top 30 overall: Podium, Pelé poster, DavidMC, KickFlix).
2. **The split.** 16 of the top 30 football copies split the frame "young | grown-up" (left | right); 8 of those use the exact Born in Lore panel (a baby in a cot, label AGE 0, a red label on the right). Born in Lore itself uses it on all 4 of its videos in the top 30 overall. Age or year labels: 12 of 30 football copies.
3. **Words.** 27 of the top 30 niche thumbnails use 4 words or fewer; median 3. Labels are AGE 0 / a name / a big number.
4. **Poor to rich.** 6 of the 9 Ronaldo videos at 20x subs or more show the poor child (or poor street) next to the rich man.
5. **Who is shown.** 14 of the top 30 overall show a baby or child. In the non-football winners the "you" is a faceless figure (a black stick figure in a hoodie: IFNation, WHATIFLAB, Real Aside, Reality Glitch, Just Someone = 7 of the top 30). The football copies show the player as a cartoon, never "you".
6. **Title formula.** 38 of the 41 Ronaldo copies use "What If You Were Born as Cristiano Ronaldo?" with nothing after it or a short "| Football". The format's winners add a twist inside the same sentence ("…With 1 IN A BILLION Eyes", "…in a STRICT FAMILY", "…but Understood Everything"). The Ronaldo outliers use "From X to Y" or "The Boy Who…" or "Full Story / Entire History".

## 4. How each round-1 option failed this

All 8 round-1 options (`thumb-feed.json` → `retired`) show only the grown-up real face. 0 of 8 show the child or the poor start; 0 of 8 have a life-stage contrast (d_then_now has two adult ages). They read as a generic Ronaldo news thumbnail, not as this format.

| Option | Fails because |
|---|---|
| a WOULD YOU? | No child, no start, no format signal; the question means nothing before you watch |
| b BORN WITH NOTHING | Says "nothing" but shows a rich young United player |
| c NOT PLANNED | Grey face only; the fact is the strongest, but there is no picture of it |
| d BE HIM? | Contrast of two adult ages, not poor child to rich man |
| e YOU. | Face crop only; "you" with no child |
| f AGE 0 | The format's label next to a 38-year-old: the label and picture contradict |
| h BOUGHT AT 12 | Good fact; no 12-year-old in the picture |
| i LIVE HIS LIFE | Poster face; nothing a stranger has not seen 1,000 times |

## 5. The new parameters (the brief for round 2)

1. Start AND end in one frame: the child (or his house) left, the man right. Time reads left to right.
2. The man is his **real face** (Commons photo, cut out). It is the one thing none of the 41 rivals has.
3. The child is **our own drawing from the video** (the cot in Santo António, the boy on the plane with the IOU, the crying boy), grey; the man's side warm and saturated.
4. 3 words or fewer, plus an AGE or year label.
5. One true, specific fact over a vague word (AGE 12 + €25K DEBT, CRYBABY). Check the rivals' words: "AGE 0 / 900 GOALS" is already used by Born for Success.
6. Never an AI-drawn Ronaldo face.
7. Test every option between real niche videos (a different random set each row) and in the real search page.

**Credits.** The research does NOT say we need AI illustration. The rivals are 100% AI drawings, which is the reason a real face stands out. Our drawn child scenes are already made (`.recordings/v42/stills/`). Higgsfield credits: not needed for this round. I did not price an AI-drawn option.

## 6. Round 2: 10 options

All in `.recordings/thumbs/v42-born-ronaldo/n*.jpg`; specs in `thumb-feed.json`.

| Option | What it tests |
|---|---|
| N1 AGE 0 / AGE 41 (top 1) | The niche's own split, but the only one with his real face |
| N2 AGE 12 / €25K DEBT (top 3) | The split with the video's first line: the boy on the plane with the IOU |
| N3 YOU + arrow | The "YOU" arrow device pointing at our drawn baby |
| N4 NOTHING / EVERYTHING | The luxe-legends formula: grey tin-roof house vs the man |
| N5 CRYBABY | His real nickname as a stamp on our crying boy |
| N6 1985 / 1997 / 2026 | The timeline strip (diarymation, Real Data 360) |
| N7 control: no face | Our cot + "BORN AS RONALDO?": tests whether the real face does the work |
| N8 AGE 7 / AGE 41 (top 2) | Half drawn boy, half real man (Goal Zone's split face) |
| N9 BORN HERE | Our drawn house + arrow, the real face looming |
| N10 €25K photo | A framed photo of the boy with the IOU: a prop, not a split |

Titles (all facts from `script-v2.md`):
1. "What If You Were Born as Cristiano Ronaldo? (Bought With a Debt at 12)": the search words + the format's twist in brackets.
2. "You Were Born as Ronaldo: From a Tin Roof to 900 Goals": the Ronaldo outliers' "From X to Y".
3. "Cristiano Ronaldo's Whole Life, Lived as You": the life-story formula + "you".

## What I saw and what I did not

- **Saw:** the three contact sheets (90 real thumbnails), the 10 new options at full size and as a sheet, the rebuilt page at 390 px (search page renders, no sideways scroll, the option buttons swap our thumbnail).
- **Measured:** every number above, from Apify's data on 14 Dec. Subscriber counts are YouTube's rounded figures.
- **Not checked:** click rate. Nothing here is a CTR result; only a real A/B test (YouTube's Test & Compare) can say which wins. Hand counts in section 3 are mine, one pass, not double-checked by a second person.

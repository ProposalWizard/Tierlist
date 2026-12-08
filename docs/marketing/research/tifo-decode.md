# Tifo Football decode (8 Dec 2026)

Why: Knowitball wants to make 4 to 8 minute faceless football explainers that get 300k to 700k views. Our own Cunha video (3:40) held viewers for only 1:28 (about 40%). Harry thinks we lose people "in the in-betweens and the hooks and the nuances of the script and the sound". This file shows what Tifo does in exactly those places.

**Labels.** MEASURED = I counted or timed it with a tool. SEEN = I looked at the contact sheets (pictures). GUESSED = my reasoning, not checked.
**Sources.** Six videos Harry put in Drive (full quality, in `.recordings/`, NOT in git). Channel numbers from an Apify scrape of youtube.com/@Tifo on 8 Dec 2026 (150 uploads, 100 Shorts). Apify numbers are **public view counts only. They are not retention.** A video can get views and still lose people.
**How I measured.**
- Words: faster-whisper "small" model on the audio. Names are sometimes misheard. I use the on-screen spelling where I saw it.
- Pace: words divided by the span from first to last word.
- Loudness: ffmpeg `ebur128` (momentary loudness, LUFS), read every 0.1 s. Music and voice are mixed together, so I could NOT split them by measurement.
- Hard cuts: ffmpeg scene detection. It under-counts, because Tifo mostly animates INSIDE a scene instead of cutting. So I also measured "is the picture moving": the share of half-seconds where the frame changed.
- Pictures: a frame every 2 s for the first 60 s, then every 5 s, in contact sheets. Shares of visual types are eyeballed from those sheets (SEEN, rough, plus or minus 10 points).

## The 12 findings in one list

1. Tifo asks the question late: at 14, 28, 29, 41 and 72 s in the five short ones (median 29 s). Before the question they run a "hook story" with a surprising fact. (MEASURED)
2. After the question there is a 10 to 20 second "reset": title card (about 4 s), the "Tifo Football" logo sting (about 3 s), then the body starts. The voice stops for 4 to 9 s. (MEASURED, SEEN)
3. The voice never rests: 161 to 180 words a minute in the short ones, 20 to 25 words a sentence, 1 to 2 real pauses per video. (MEASURED)
4. The rehooks are signposts, not cliffhangers: "The first... The next issue... The third factor..." about every 45 to 75 s. (MEASURED from the transcripts)
5. A new picture idea arrives every 2 to 5 s, but a hard cut happens only 3 to 12 times a minute. The rest is movement inside one scene. (MEASURED, SEEN)
6. Real photos are cut-outs on a flat colour block, in greyscale or duotone, with a flat shadow. Colour changes per chapter. A full real match photo is rare (3 to 7% of screen time). (SEEN)
7. Numbers get one card each: one big number or one big word per screen, built up piece by piece, crossed out when wrong. (SEEN)
8. The long video (19 min) is a different thing: a two-person studio chat with a pitch board and a telestrator pen, not a narrated explainer. 255 words a minute, 37 questions between the two hosts. (MEASURED, SEEN)
9. Channel-wide, the 4 to 8 minute explainer has a median of 218k views (59 videos). The 1-hour pods have 80k (90 videos). Shorts have 464k (100 videos). (MEASURED, Apify)
10. News-peg club drama (sackings, charges, owners, a statement) has a median of 399k. History and trivia has 75k. (MEASURED, Apify, my topic labels)
11. 35 of the 100 Shorts are one game, "Who's on my head?". They have a median of 948k views against 339k for the other 65. 20 of the top 25 Shorts are this game. (MEASURED, Apify)
12. Their non-game Shorts follow one formula: the title question is the first spoken line, then "Well," then a number or a name in the first sentence. About 55 to 80 seconds, 160 to 196 words a minute. (MEASURED from transcripts)

---

# PART 1. Per-video breakdowns

## Summary table

| Video | Length | Views (Apify) | Question asked at | Words/min | Hard cuts/min (scene>0.3) | Picture moving (half-seconds) | Median loudness | Real silences |
|---|---|---|---|---|---|---|---|---|
| Chelsea's owners | 6:02 | 267k | 14 s | 171 | 9.3 | 38% | -16.5 LUFS | none (0 s below -45) |
| Millwall | 6:58 | 141k (7 Dec, new) | 28 s | 168 | 0.3 (one continuous camera, 2 cuts) | 75% | -16.2 | none |
| Schalke | 7:34 | 355k | 29 s | 161 (168 while speaking) | 5.2 | 39% | -17.7 | none |
| Pochettino at Man United | 5:29 | 423k | 41 s | 175 | 5.1 | 55% | -15.5 | none |
| FIFA ranking | 7:28 | 571k | 72 s | 167 | 4.3 | 27% | -15.7 | one near-silent 4 s beat (-36) |
| Man Utd squad (long) | 19:00 | not in last 150 | 5 s (host asks "is that actually fair?") | 254 (two voices) | 7.8 | 74% | -21.5 | none |

Notes. "Hard cuts" under-count (see How I measured). A second pass with a lower threshold (0.12), merging events within 0.5 s, gave 24 to 65 visual events per video: Pochettino 11.9 a minute, Chelsea 9.6, Schalke 6.6, Ranking 5.5, Millwall 3.4. So the safe summary is: **a new scene or hard change every 5 to 12 s, a new picture idea every 2 to 5 s.**

Contact sheets (one 12-column grid of frames, time stamped): see the list at the bottom.

## 1. "What's going on with Chelsea's owners?" (6:02, 267k)

**Hook, word for word (0:00 to 0:14), with what is on screen**
- 0:00 "When Chelsea were taken over by the BlueCo Consortium in 2022," (hands shaking, then a stadium with a FOR SALE sign at 0:02 and Todd Boehly cut-out at 0:04)
- 0:04 "Todd Boehly was the public face of the club's new ownership." (sign changes to UNDER NEW MANAGEMENT)
- 0:08 "But four years later, he has now sold his stake in the club," (black card "4 Years Later...")
- 0:11 "along with fellow co-owner Mark Walter." (cut-outs, money, a pie chart)
- 0:14 "So why has this happened, and what does it mean for Chelsea?" (question)
- 0:16 to 0:18 title card "What's going on with Chelsea's owners?" on cream. 0:20 logo sting. 0:22 to 0:23 near-silence. Body starts 0:23.6.

**Beat map**
| Time | Beat | Picture |
|---|---|---|
| 0:00 | Hook: who, then who left | cut-outs, FOR SALE stadium |
| 0:14 | Question, title card, sting | cream title, logo |
| 0:24 | Backstory: takeover after Russia's invasion | calendar, flags, auction sign |
| 0:36 | Who owns what (4 owners, % stakes) | circle diagram that fills in with a cut-out and a % for each owner |
| 1:18 | The 10-year no-sale clause | paper with CLAUSES |
| 1:27 | Boehly steps back. "The rift boiled down to three key factors." | giant numerals 1, 2, 3 on colour blocks |
| 1:51 | Factor 1: how to run the club | list of 9 signing names, magnifier on a date |
| 2:31 | Factor 2: Pochettino leaves | numeral 2, microphone, plane |
| 3:04 | Factor 3: the stadium | stadium cut-out, map, two silhouettes |
| 3:52 | Clearlake and Boehly can't sell outside the group | Clearlake circle |
| 4:17 | Walter: FBI seized his phone, he needs cash | evidence tape, browser window, yellow vest "$12.5 Billion" |
| 4:52 | "So what does this mean for the club? Well, in short, not a lot." | club statement paper |
| 5:31 | Ending | pointing hands at a cut-out |

**Rehooks (MEASURED).** 1:48 "The rift boiled down to three key factors." 1:51 "The first was..." 2:31 "The second factor was..." 3:04 "The third factor was the stadium." 4:52 "So what does this mean for the club?" That is a signpost every 40 to 75 s. The 3 big numerals are also the on-screen chapter markers.

**Ending, word for word.** "...if they can't, there will now be only one place for supporters to realistically direct their anger and blame." Then the end card (yellow, "Watch next" boxes) at 5:42. No ad read in the voice here.

**Sound.** Voice and a continuous bed. Loudness steady at -15 to -18 LUFS. Sting at 0:20. 9.3 hard cuts a minute, the busiest of the short ones. (MEASURED)

**Visual mix (SEEN, eyeballed).** Cut-out photos on colour 30%. Illustrated icons and diagrams 45% (circles, paper, calendar, money). Stadium cut-out 15%. Text cards 10%. Real full-frame photos or footage: 0%.

## 2. "Why does everyone hate Millwall?" (6:58, 141k, one day old)

**Hook, word for word**
- 0:00 "In south-east London, at a football stadium called The Den, you'll hear a familiar chant," (illustrated street, the stadium behind a winter tree, graffiti)
- 0:05 "no one likes us, we don't care." (a fan with the flag NO ONE LIKES US; 0:16 blue pennant card)
- 0:11 "Now for most teams, there would be a degree of self-deprecating irony in this, but for Millwall, it's a reality." (a fan with a raised middle finger on a red crowd)
- 0:12 "Despite being a club who've spent just two seasons in the top tier of English football in their history, Millwall are certain to feature in the upper echelons of almost any article you read about the most disliked teams in the country."
- 0:28 "So, why does everybody hate Millwall?" (text on a pair of tattooed knuckles)
- 0:30 pause 4.6 s, logo sting 0:34, body 0:35.

**Beat map.** 0:35 East End and the docks (the camera glides through an illustrated arch, Dickens appears) · 1:01 shipping container empties the docks · 1:28 QPR match, March 1966, pitch invasion · 2:04 newspapers invent "hooliganism" · 2:31 PR battle, 1974 manager, 1977 Panorama documentary · 3:30 1978 and 1985 Luton riot (archive footage in red or sepia wash) · 4:25 Thatcher, moral panic · 5:02 "this sums up the paradox" · 5:07 1993 chairman's quote ("a convenient coat peg") · 5:41 later events: 2002, 2013, 2026 stadium closure · 6:28 ending.

**Rehooks.** Fewer than the others: this is a timeline story, so the date cards ("1966", "1974", "1977", "1993") carry it. One question beat at 5:02: "in many ways, this sums up the paradox of Millwall's reputation."

**Ending, word for word.** "...whether or not it's for totally cogent reasons, the vast majority of the country still hates Millwall." Then the voice reads the Athletic ad (6:43 to 6:55), then the end card.

**Visual mix (SEEN).** Illustrated cartoon world 85%. Archive photos and footage 10% (red, sepia or grey wash, with a paper edge). Text cards 5%. **Key fact: only 2 hard cuts in 7 minutes (MEASURED). The first minute is ONE camera that glides through a painted street, arch and docks, like a game level (0:36 to 1:25). New pieces slide in on the same set.** This is the closest thing Tifo has to our 3D scenes. It has the lowest views of the six (but it is also 1 day old, so do not read anything into that).

## 3. "What happened to Schalke?" (7:34, 355k)

**Hook, word for word**
- 0:00 "In Germany, a football club's size is measured by the number of members that it has." (a cream table "Club / Reported Members (2026)")
- 0:05 "Unsurprisingly, Bayern Munich have the most," (row 1 lights red, 500,000)
- 0:08 "Borussia Dortmund are second, but Germany's third biggest team, by some distance, is Schalke." (row 2 yellow, then row 3 lights blue)
- 0:13 "Schalke were Champions League regulars in the late 90s, 2000s and 2010s," (blue card, trophy, cut-outs of two players)
- 0:18 "and boasted players like Raul, Klaas-Jan Huntelaar and Manuel Neuer among their ranks."
- 0:24 "But in recent years, Schalke have suffered two relegations and very nearly went out of existence." (the word SCHALKE with a red strike line)
- 0:28 "So, what happened to Germany's third biggest club?" (question)
- 0:32 title card "WHAT HAPPENED TO SCHALKE?" 0:34 fades. 0:36 logo sting. 0:38 body starts.

**Beat map**
| Time | Beat | Picture |
|---|---|---|
| 0:00 | Size: the member table | table with rows that light up |
| 0:13 | Past glory | trophy, cut-outs |
| 0:38 | Coal region, the religion of the town | map, coal cart rolling down a staircase |
| 1:04 | Last mine closes 2000, trophies | trophy row, "2. Schalke" repeated 4 times |
| 1:27 | The 2007 plane banner | tiny plane with banner |
| 1:50 | 2010s money: Heldt | cut-out, euro sign, mug "the glass here is always half empty" |
| 2:20 | Heidel and Tonnies, big spending | meat cut-out, cash stacks |
| 3:06 | Results fall, free transfers | big rank numbers 10th / 2nd / 14th |
| 3:37 | Wagner, 358 days without a win | row of "L" circles |
| 4:30 | 16 points, relegation, Tonnies out | shirt "POINTS 16", protest signs |
| 5:08 | Debt EUR 200m, Gazprom ends | envelope DEBT, teal shirt |
| 5:37 | Turnover halved, 2025 near-collapse | circle "350 million" vs half-moon |
| 6:23 | Poor budget, a joke, derby | table |
| 7:07 | Ending | |

**Rehooks.** About every 25 s a new character or number is introduced ("Horst Heldt", "Christian Heidel", "Clemens Tonnies") with a name label and a job title. Two real turns: "But as football's finances grew in the 2010s, Schalke strained to keep up." (1:50) and "But unfortunately, this was to be their last league win for 358 days." (4:13).

**Sentence tricks, word for word.** "...they have not spent more than 2.5 million euros on a single transfer since 2019. These struggles for funding have borne out into poor results on the pitch. For example, Kevin Gerwin took over as the club's stadium announcer in the summer of 2026, but at the time of writing, he is still yet to announce a goal at the Veltins Arena." (a joke as proof, 6:23 to 6:47). "this was to be their last league win for 358 days": a number carries the drama.

**Ending, word for word.** "...a team who once had ambitions of becoming one of Europe's heavyweights and now simply focused on survival in every sense."

**Visual mix (SEEN).** Vector scenes (mine, cart, cash, mug, envelopes) 40%. Cut-outs 25%. Text and table cards 25%. Maps 5%. Real match photos 0%. **Colour per chapter: cream, blue, pink, blue, red, teal, pink.** (the colour change is the chapter marker).

## 4. "Why Mauricio Pochettino at Manchester United could actually work" (5:29, 423k)

**Hook, word for word**
- 0:00 "In 2016, Mauricio Pochettino was first linked with the Manchester United job." (red card, "2016", cut-out, name label)
- 0:05 "Then Tottenham Hotspur's manager, the Argentinian coach, was admired for his cutting-edge methods" (blue, "TOTTENHAM HOTSPUR", 2 bullet tags)
- 0:10 "and the intensity of his football. Ten years and several close calls later," (switches to a second Pochettino photo)
- 0:15 "he's finally the Manchester United manager. But a decade is a long time in football." ("MAN UTD. MANAGER")
- 0:20 "No longer is Pochettino viewed as a vanguard of tactical innovation or coveted by the world's top teams, and fan reaction to his appointment has been mixed." (hand-drawn play arrows on red; a black X and a tick)
- 0:30 "Of course, there are downsides, but it's also possible to make an argument in favour of the upsides. So, contrary to some of the prevailing narratives, could appointing Pochettino actually be a good idea?" (question at 0:41)
- 0:40 title card. 0:42.7 voice stops 4.4 s. 0:46 logo sting. 0:48 to 0:53 a full real photo: Spurs celebrating (6 s, voice is on and talking about 2014). Body at 0:47.1.

Note: this video has the longest hook (41 s) and puts one full real photo right after the sting, and has the most "in-between" polish.

**Beat map.** 0:47 Pochettino at Spurs (2014, pressing) · 1:05 "trendsetter?" and a top-down board of Spurs' shape · 1:25 Pochettino next to Guardiola on a play-drawing red card · 1:30 eight shirts with names · 1:40 "Post Spurs: patchy at best" · 1:50 PSG, Chelsea, USMNT cards · 2:00 US flag and a raised fist · 2:15 "?" "?" card · 2:25 "OUTDATED?" · 2:33 "PRESSING REVOLUTION" top-down board (dots, 11 v 11, a glowing ring on the ball) · 2:50 two bullet tags · 3:10 "Chelsea / USMNT: in-possession approach that mirrors what is happening out of possession" · 3:20 to 4:15 the board again: overloads on one side, "one-two" vs "up-back-and-through" · 4:20 Carrick's United (real photo cut-outs with an arrow) · 4:45 "OUT-OF-POSSESSION approach that works with IN-POSSESSION ideas" · 5:00 "CHAMPIONS LEAGUE SPOT?" and "PREPARE FOR FUTURE OVERHAUL?" · 5:07 last line, 5:12 pause, ad read, end card.

**Rehooks.** 0:47 "When people think of Mauricio Pochettino's football, they're almost invariably thinking about his time at Tottenham." · 2:12 "For all of this, though, there are still questions about whether Pochettino's methods work..." (the doubt) · 2:23 "Well, interestingly, if anything, football has moved in a direction that should suit Pochettino's tactical instincts." (the flip) · 2:57 "If this seems like an overly optimistic reading, it's worth noting..." (the pre-empted objection) · 4:30 "However, where Carrick's approach fell down..." · 4:38 "The challenge for Pochettino will be..." Pattern: **claim, doubt, flip, objection, flip back.** About every 40 to 60 s.

**Ending, word for word.** "The only question that will remain is just where this more pragmatic approach will leave them. Will it be enough to get them to a Champions League spot, or will it only get them to a point where they can prepare for a future overhaul? Right now, though, that might be all that Manchester United need." Then a 15 s gap with no voice, the Athletic ad read (5:23), and the yellow end card.

**Visual mix (SEEN).** Cut-outs of the manager 45% (about 12 different photos of one man, re-cropped and re-coloured). Top-down tactic boards 22% (dark chalkboard, white lines, blue/red dots, green keepers, a transparent grey zone for "overload side"). Real full-frame match photos 7%. Vector art (pressing figures, shirts) 8%. Text cards 10%. End card 4%. This is the best match for Knowitball's "board" look.

## 5. "How football finally fixed its ranking problem" (7:28, 571k)

**Hook, word for word (0:00 to 1:14)**
- 0:00 "Take a look at the men's FIFA world rankings from October 1993." (a blue table, top 10, with flags)
- 0:04 "Brazil are top, which is probably to be expected, but in second place it's Norway." (row 1 then row 2 highlighted, a cut-out of a Norway player appears in a green circle)
- 0:09 "Now you might look at this and assume that Norway were regulars in the latter stages of major tournaments at the time, but quite the contrary, they failed to even qualify for Euro 92 or 96 and they finished bottom of a relatively kind group at the 1994 World Cup." (the "Euro 92" and "Euro 96" badges get struck out)
- 0:27 "Now look at the April 2006 rankings. Again Brazil are top, but this time it's Czech Republic that are second and the USA fourth. Both teams would crash out of the same group at that year's World Cup, while Italy ranked 14th won the tournament." (a second table, then a green card with the group; "Ranked 14th" on Italy; Czech Rep. and USA crossed out)
- 0:41 "The December 2015 rankings paint a similarly puzzling picture. Belgium are top..." (a third table)
- 0:54 "But finally, if you look at the 2026 rankings, something has changed. The top four are Spain, Argentina, France, and England, the four teams who reached the semi-finals of the 2026 World Cup. In other words, the rankings are suddenly pretty much spot on." (a fourth table, in purple)
- 1:12 "So what's happened?"
- 1:15 title card in pale green fading in over 4 s of near-silence (-36 LUFS), then the body at 1:19.5.

**The hook here is four tables, the same table four times, each more shocking.** Rule of three plus a flip. 72 s to the question, the longest on the channel in my sample, and it is also one of the best-viewed (571k). It works because every 15 s there is a new "huh?" fact.

**Beat map**
| Time | Beat | Picture |
|---|---|---|
| 0:00 | 4 tables of rankings | tables with row highlights |
| 1:19 | Short history: formula "Result x Importance x Opposition Strength x Opposition Confederation" | typed on a grid-paper card, a calculator drawing |
| 2:02 | Problem 1: result factor (win, draw, loss points) | 3 big circles W / D / L, a real photo of 1-5 Germany v England |
| 2:39 | Problem 2: importance factor | pink card, tiles "F x1, Q x2.5", pitch with stars; Italy example |
| 3:46 | Wales jump from 41st to 10th | pink shirts |
| 4:17 | Problem 3: opposition and confederation strength | "200 - WR", world map in colours, Jordan vs Faroe Islands shirts with numbers 118 / 100.3 and 115 / 113.9 |
| 5:42 | "...a bit of a joke" then 2018: the Elo system | chess king, a rubber "FIFA World Rankings" balloon |
| 6:09 | Formula "p = p before + I x (W - We)" | letters, one at a time |
| 6:43 | What the fix did and what is left | |
| 7:15 | Ending | |

**Rehooks.** Numbered problems with clear words: "But this created several problems. The first was... The next issue was... The next issue was to do with Opposition and Confederation strength." 3 problems, 3 pink-or-blue colour chapters. Then "So it's safe to say that the FIFA world rankings were a bit of a joke, and not to be taken too seriously. However, in 2018, FIFA initiated one final change." (5:42).

**How numbers and lists are shown.** Each rule is a square tile with one symbol. Each example is a pair of shirts with two numbers under them. A wrong item is crossed out with a magenta bar. A list is built one line at a time and the line that matters is highlighted. A formula is typed one piece at a time and then each piece is explained in the same order.

**Ending, word for word.** "But the new system has allowed FIFA to create a more accurate ranking system that reflects the quality of the national teams that we see on the pitch." (A flat factual close, no ad read in the voice here.)

**Visual mix (SEEN).** Tables 20%. Vector tiles, shirts, circles, formulas 65%. Real photos 3% (one: Germany 1-5 England). Maps 5%. Cut-outs 0%. This one is about a SYSTEM, so there are no people at all.

## 6. "Why Man Utd's squad isn't as bad as you think" (19:00, long form, rLsU5aXqcUM)

This is a separate format. It is not in the Apify "last 150" sample, so I have no view count. (The shorter explainers go up 4 to 6 a month, the pods are 56 to 90 minutes, and this 19-minute style looks rare. NOT CHECKED if it is a series.)

**Format (SEEN).** Two hosts in a green-curtain studio: Alex Barker (red hair, asks) and Jon Mackenzie (bald, glasses, explains). A big monitor shows a squad board. A tablet with a pen sits in front of Jon. His hand and pen are filmed over a top-down squad board or over broadcast match footage (a Man Utd v Aston Villa game, a stadium camera) and draw arrows, circles and lines.

**Hook, word for word (0:00 to 1:02).**
- 0:00 "Manchester United squad is not good enough, at least that's what most of the fans are saying, but is that actually fair?" (the host to camera, then a two-shot, then the squad board on the monitor)
- 0:04 "Well, we've got the squad in front of us, and if we look at it, there are some areas that do look a little bit ropey. You've got Luke Shaw pretty much on his own out here..." (a full-screen squad board, a pen points at one player)
- 0:20 "...there's this curious phenomenon, I think, when we're trying to judge how good a squad is, which is that the players themselves are judged on the performances of the team." (the thesis)
- 0:45 "So I think what we're going to try and do today is dig into some of these more dynamic issues and think about how the squad is working as a whole rather than just going through the individual players."
- 0:58 "Okay, so then rather than breaking it down through players, let's look through areas of the pitch. Why don't we start at the attacking end?"

So: the question in the first 5 s, a promise of the method at 0:45, and the structure ("areas of the pitch") at 0:58. The viewer is told what they will get.

**Structure (MEASURED from the transcript, SEEN from the frames).**
| Time | Chapter | What is on screen | On-screen chip |
|---|---|---|---|
| 0:00 | Hook and promise | host, squad board | name labels for each host |
| 1:02 | Attack: xG tables, fourth for non-penalty xG | black-and-gold tables, the club row highlighted | "Is United's attack actually good?" |
| 1:55 | Attack: width, narrow forwards, the Amorim legacy | squad board with pen | |
| 3:00 | **Lesson #1: don't flip-flop between playstyles** | host, then the squad board | "Squad-building lesson #1" |
| 3:15 | Contracts: who is paid until when | a five-column "Contracts Expiring" table | "Why United struggled to sign another forward" |
| 4:41 | Midfield | squad board, news screenshot (an injury story), a TV quote | "Should United have signed more midfielders?" |
| 6:10 | Carrick's tactics, with match footage | a real match, the pen draws yellow lines, then white arrows and circles | "How Carrick's tactics made the midfield worse" |
| 11:20 | **Lesson #2: play tactics to the squad's strengths** | host | "Squad-building lesson #2" |
| 12:05 | Defence: a top-down board with red and blue dots | board with pen | "Why United need to sign better defenders" (14:20) |
| 15:00 | Back to the squad board | | |
| 17:00 | **Lesson #3: everything is interlinked** | host | "Squad-building lesson #3", then "The risk with INEOS's approach" (17:20) |
| 17:40 | Age and minutes chart | scatter plot with a red "PEAK" band | |
| 18:40 | Close, then ad read and end card | | |

**Rehooks.** Questions, 37 of them in 19 minutes (MEASURED, about one every 31 s). The second host asks the question the viewer would ask: "I'm guessing not everything about this is perfect?" The three "lessons" are numbered chips, spread at 3:00, 11:20 and 17:00 (a promise paid off at roughly 6 to 8 minute gaps).

**Sound.** Quiet room sound, no obvious music bed (the loudness is -21.5 median, 5 to 6 LUFS lower than the narrated ones; GUESSED that this is room sound plus a very low bed). 254 words a minute across two voices, with no pauses of 1.2 s or more (MEASURED). Chatty, interrupting, laughing. Loudness is flat, with a slow dip at 14:20.

**Visual mix (SEEN, rough).** Host talking heads and two-shots about 45%. Pitch board with pen 25%. Real match footage with drawn lines 15%. Charts and tables 12%. End card 3%. Camera cuts about every 5.6 s (MEASURED median gap).

**Could this be a series? See Part 2, G.**

---

# PART 2. The channel, from Apify (public view counts only, not retention)

Scrape: `streamers~youtube-scraper` on https://www.youtube.com/@Tifo. 150 items from the Videos tab (6 Nov 2025 to 8 Dec 2026) and 100 items from the Shorts tab (29 May to 6 Dec 2026). Raw JSON in `.recordings/tifo-apify/` (not in git).

**Important:** the "Videos" tab has only 59 videos between 3 and 9 minutes, 90 videos over 50 minutes (pods) and 1 in the 30 to 50 band. There is nothing between 9 and 50 minutes in the sample. The 19-minute video is not in the last 150, so it is not on this channel often.

## Views by format

| Format | Count | Median views | Mean | Best | Worst |
|---|---|---|---|---|---|
| Shorts (40 s to 3 min, vertical) | 100 | 464,414 | 680,912 | 5,053,815 | 47,443 |
| 3 to 9 min explainers | 59 | 217,858 | 269,537 | 778,968 | 14,925 |
| 50 min and longer (pods) | 90 | 79,660 | 93,303 | 268,094 | 14,801 |

Likes per view (median): Shorts 2.9%, explainers 2.4%, pods 1.9%. Comments per view: Shorts 0.04%, explainers 0.16%. So Shorts get more likes but the explainers start more talk. (MEASURED)

Upload rhythm: 3 to 6 explainers a month. Shorts went from 1 a month (May) to 19 to 26 a month (Aug to Oct), 14 in Nov. (MEASURED)

## Views by topic (my labels from the title, so they are a judgement)

| Topic | Count | Median views | Mean | Best |
|---|---|---|---|---|
| A rule or system explained ("How football finally fixed its ranking problem") | 1 | 571,053 | 571,053 | 571,053 |
| Club drama, owners, money, scandal, sacking | 18 | 399,220 | 444,046 | 778,968 |
| Tactics, manager style, how a team plays | 15 | 301,436 | 297,385 | 553,875 |
| Single player, a person, a squad, other | 7 | 194,747 | 209,646 | 351,130 |
| History, trivia, evergreen ("Football Explained") | 18 | 75,254 | 78,362 | 260,326 |

**The difference is the news peg, not the topic.** A live story from the last 2 weeks (a sacking, a charge, a statement, an appointment) gets 300k to 780k. A timeless story gets 15k to 90k. The one rule or system explainer was 571k, but it is a sample of 1, so do not trust it as a rule.

## Title patterns (explainers only, 59 videos)

| Pattern | With it: count / median | Without it: count / median |
|---|---|---|
| Has a question mark | 25 / 267,494 | 34 / 183,266 |
| Contains "actually" | 6 / 511,151 | 53 / 195,169 |
| Names a big club (Real Madrid, Man Utd, Spurs, Chelsea, Barcelona) | 17 / 327,542 | 42 / 139,971 |
| Contains a manager or player name | 29 / 322,167 | 30 / 92,458 |
| Starts "Why" | 15 / 141,336 | 44 / 224,697 |
| Starts "How" | 18 / 268,879 | 41 / 200,559 |
| Starts "What" | 9 / 304,040 | 50 / 208,436 |
| Contains "sack" | 3 / 407,749 | 56 / 208,436 |
| Has the tag "Football Explained" | 5 / 80,178 | 54 / 243,976 |

What this says: **a name in the title is the biggest one (322k against 92k), and "actually" is next (511k against 195k, but n=6).** "Why" does worse than "How" and "What", because most "Why" titles on the channel are history ("Why England chose Football over Cricket"). Titles are short: 43 of the 59 are 45 characters or less. These are medians from small groups. NOT CHECKED for cause.

## Top 15 explainers

| Views | Mins | Date | Title |
|---|---|---|---|
| 778,968 | 5 | 6 Apr 2026 | Why did Italian football fall? |
| 775,550 | 6 | 31 Aug | How Barcelona beat Real Madrid to Rodri's transfer |
| 711,102 | 4 | 30 Sep | What have Manchester City actually been found guilty of? |
| 709,118 | 6 | 9 Oct | Ronaldo's 1740-word statement explained |
| 676,590 | 7 | 26 Jan | Why did Real Madrid actually sack Xabi Alonso? |
| 599,399 | 6 | 23 Feb | What actually happened at Tottenham under Thomas Frank? |
| 571,053 | 7 | 9 Nov | How football finally fixed its ranking problem |
| 553,875 | 6 | 3 Aug | How Jose Mourinho returned to Real Madrid |
| 536,552 | 6 | 24 Aug | The problem with Roberto De Zerbi's football |
| 461,806 | 7 | 4 May | How Leicester City Collapsed |
| 452,273 | 7 | 1 Jun | When did Tottenham's downfall start? |
| 422,903 | 5 | 20 Nov | Why Mauricio Pochettino at Manchester United could actually work |
| 407,749 | 5 | 19 Jan | Why did Man Utd actually sack Ruben Amorim? |
| 407,472 | 6 | 8 Jun | Why Xabi Alonso to Chelsea actually works |
| 390,691 | 4 | 2 Nov | How much does it cost to sack a manager? |

## Bottom 15 explainers

| Views | Mins | Date | Title |
|---|---|---|---|
| 14,925 | 6 | 10 Jul | Why is it called the 'Mexican Wave'? |
| 19,791 | 5 | 1 Jul | Is it called soccer or football? |
| 47,265 | 5 | 16 Mar | The greatest comeback in football history |
| 55,563 | 5 | 10 Nov 2025 | Why women's football was banned / Football Explained |
| 58,164 | 5 | 12 Jan | Why St. Pauli banned one of their own songs |
| 61,176 | 5 | 16 Feb | How he got the nickname 'Pele' |
| 63,747 | 5 | 29 Jun | How the Premier League & Champions League were born |
| 69,055 | 5 | 8 Dec 2025 | The Biggest Shock in World Cup History / Football Explained |
| 72,452 | 5 | 13 Apr | Why We Misremember Football's Greatest Team |
| 78,057 | 5 | 11 May | How Total Football Was Born Overnight |
| 80,178 | 5 | 24 Nov 2025 | What was football like during WW2? / Football Explained |
| 80,950 | 5 | 2 Feb | The Creation of the European Cup |
| 84,649 | 5 | 29 Dec 2025 | Why England chose Football over Cricket / Football Explained |
| 87,501 | 5 | 2 Mar | The Rise of System Football |
| 87,833 | 5 | 30 Mar | How Africa had to fight for its place at the World Cup |

**What separates the two lists (MEASURED + my reading).**
1. Top 15: 13 are about a thing that happened in the last few weeks, or a live manager or player. Bottom 15: 14 are history or trivia with no current peg.
2. Top 15 titles are specific: a name, a number (1740-word), or a verb of conflict ("sack", "guilty", "beat", "collapsed", "fall"). Bottom 15 titles are generic ("Is it called soccer or football?").
3. Top 15 run 4 to 7 minutes and the bottom 15 run 5 to 6. **Length did not decide it.**
4. Several top titles ask "what is the real story under the story" ("actually", "found guilty of", "statement explained").
5. Our six: Millwall (141k) and Chelsea's owners (267k) are mid-table. Schalke 355k, Pochettino 423k, Ranking 571k are above the 218k median. NOT CHECKED: Millwall is 1 day old.

## Their Shorts, ranked

Counts: 35 of 100 are "Who's on my head?" or its siblings. They are 55 to 179 s (median 155 s) and not explainers: two hosts ask yes/no questions to guess a footballer on a card (I have the transcripts, not the picture; GUESSED the format is a head-card guessing game from the title and the "Do I play in Europe?" lines).

| Group | Count | Median views |
|---|---|---|
| "Who's on my head?" | 35 | 947,643 |
| All other Shorts | 65 | 338,663 |
| "Who's on my head?" in the top 25 | 20 | |

Length of the 65 non-game Shorts, median views: under 45 s: 4 / 185,754 · 45 to 60 s: 36 / 334,169 · 60 to 90 s: 17 / 471,863 · over 90 s: 8 / 214,355. So **about 60 to 90 s is the sweet spot of the explainer Shorts**, but the sample sizes are small.

Title openings (all 100): "Who / What / Which" 49 / median 802k (mostly the game) · "Can you guess/name..." 7 / 442k · "How" 6 / 372k · "Why" 16 / 354k · "Did you know" 6 / 228k · "Star of the Week" 7 / 160k (a sponsored series; the lowest).

---

# A. Their script formula

**1. Hook shape (MEASURED on 5 short videos).** A "puzzle" opening in four parts, always spoken, from the first word.
- Part 1, a surprising fact that makes the viewer think "wait, what?" (Norway 2nd in the world rankings; Schalke is Germany's third biggest club; a fan chant that is a boast and an insult).
- Part 2, a quick story of how it used to be: one or two sentences with numbers.
- Part 3, the flip: "But four years later, he has now sold his stake." / "But in recent years, Schalke have suffered two relegations and very nearly went out of existence."
- Part 4, the question, in plain words: "So, what happened to Germany's third biggest club?"

**2. How fast to the question.** 14 s (Chelsea), 28 s (Millwall), 29 s (Schalke), 41 s (Pochettino), 72 s (Ranking). Median 29 s. The longer the setup, the more "wait, what?" facts it carries. A hook of 72 s still worked (571k) because it had four reveals.

**3. The reset after the question.** Title card (about 4 s) then logo sting (about 3 s). The voice stops for 4 to 9 s (Chelsea 6 s, Millwall 4.6 s, Schalke 5 s, Pochettino 4.4 s, Ranking 3.9 s). It acts like a chapter break: "now the real video starts".

**4. Rehooks.** About every 45 to 75 s. Four kinds:
- *Signpost:* "The rift boiled down to three key factors. The first... The second..."
- *Flip:* "But as football's finances grew in the 2010s, Schalke strained to keep up."
- *Objection:* "If this seems like an overly optimistic reading, it's worth noting that..."
- *Number as drama:* "...their last league win for 358 days."
There are almost no cliffhangers and no "stay till the end".

**5. Sentence-level tricks, word for word.**
- Say what to expect and then say the opposite: "Brazil are top, which is probably to be expected, but in second place it's Norway."
- Pair a fact with its weak spot: "...a Wales side, who had not qualified for a major tournament since 1958 at the time, found themselves above a Spain side, who'd won three out of the last four Euros and World Cups but played five friendlies during the same period."
- A joke as evidence, in a flat tone: "Kevin Gerwin took over as the club's stadium announcer in the summer of 2026, but at the time of writing, he is still yet to announce a goal at the Veltins Arena."
- A quote from a person as a closing punch for a section: the Schalke director who said "the glass here is always half empty, never half filled".
- "Well, interestingly, if anything..." (a turn). "In other words, the rankings are suddenly pretty much spot on." (a plain-English summary right after the numbers).
- Examples have a name and a number every time: "Jordan were ranked 82nd, meaning their strength value was 118. But because of the Confederation multiplier, the value was actually 100.3."
- Admit where the idea ends: "The expected result is calculated by a very complex formula that we won't get into here."

**6. Ending.** One forward-looking line, no recap and no "like and subscribe" in the narration. "Right now, though, that might be all that Manchester United need." / "...only one place for supporters to realistically direct their anger and blame." / "...simply focused on survival in every sense." Then, on 3 of 5, a spoken Athletic ad read (13 to 15 s) and a yellow end card with "Watch next" boxes.

# B. Voice

- **Pace.** 161 to 180 words a minute (Chelsea 171, Millwall 168, Schalke 161, Pochettino 175, Ranking 167). Normal English news reading is about 150. So it is a little quick, and it never speeds up or slows down. (MEASURED)
- **Pauses.** None inside the main body. One 4 to 9 s stop after the question, and one at the end. A sentence is 20 to 25 words on average (Ranking is shorter at 19.5). (MEASURED)
- **Tone.** Calm, dry, a bit amused. A single narrator, third person, past tense for the story ("Schalke were...") and present tense for the "so what" ("This means..."). "I" and "you" almost never appear in the five short videos (GUESSED from the transcripts; not counted). The long video does use "I", "you" and "we" a lot.
- **Jokes.** One or two dry ones per video, always in the facts (the stadium announcer). Never a joke about the viewer.
- **No filler.** No "so guys", no "welcome back", no "before we start". (MEASURED: first word at 0.0 s in all five.)

# C. Sound

- **There is a bed under the voice the whole time.** Not one second below -45 LUFS in any short video (one 1 s dip in Schalke and Ranking). Loudness is flat: -15.5 to -17.7 median, with the 10th to 90th percentile spread only about 6 to 7 dB. (MEASURED) Because I cannot split music from voice, the style of the music is GUESSED from what I could hear in the numbers: a steady, medium-tempo, instrumental bed (the beat tracker on the low frequencies gave 117 to 139 BPM, but that picks up voice too, so do not trust it).
- **Between voice and sting, loudness drops by 3 to 5 dB (Pochettino -15.4 speaking to -20.8 over the title card; Chelsea -16.5 to -20.2) and by 10 to 20 dB for the "drop" (Schalke -27.7 on its title; Ranking -36.1 on its title).** That "air" is the chapter break. (MEASURED)
- **The logo sting.** Every short video has the same sting (the "Tifo Football" logo with a small player kicking a ball, 3 s) right after the title card (SEEN, the loudness bump is seen in the per-10 s numbers).
- **Sound effects.** I could not separate them out. NOT CHECKED. (The sheets show visuals that would have a sound: cash stack, stamp "SANCTIONED", camera shutter, but I did not hear them.)
- **Mixing level.** The narrated ones sit at -15.5 to -17.7 LUFS. The long studio video is -21.5. YouTube's own target is about -14. So a narrated Tifo video is a little quieter than "loud".

# D. Visual grammar

**What they show for which kind of line (SEEN)**
| The line is about... | They show |
|---|---|
| A person | A cut-out photo (greyscale or duotone) on a flat colour block with a name label. Often 2 to 3 photos of the same person in different poses, re-cropped. |
| A club or place | A cut-out of the stadium on a coloured disc, or a map with a pin. |
| A number or ranking | One big number, or a table whose rows light up one at a time. |
| A list of 3 | Big numerals "1", "2", "3" on colour blocks, one chapter each. |
| A rule or formula | A tile per symbol ("F x1", "Q x2.5"), typed on grid paper, built piece by piece. |
| A tactic | A dark chalkboard pitch, white lines, dots in two colours, a glowing ring on the ball. Then a real photo cut-out beside it. |
| An emotion or a big moment | One full real photo (6 s, under the voice): the Spurs celebration. |
| Money | Stacks of cash, a $ shirt, an envelope. |
| Something wrong or false | A magenta strike line, a black X, or a stamp. |
| A date | A big year in plain white type ("1966"). |
| A quote | The words in large type, the person's cut-out next to them. |

**Real-image treatment.** Cut-outs with no background, flattened to greyscale or one-colour duotone, with a hard flat shadow on a coloured block that changes per chapter. Real photos are rarely shown full frame and when they are (6 s, Pochettino), it is right after the title sting, under the voice. Archive footage in Millwall is washed in red or sepia, with a paper edge. Real match footage: none in the five short videos (the long video uses a full broadcast pitch view).

**Animated style.** Flat vector drawings, no outlines, a few flat colours, with a small hand-made texture (the cream background has a paper grain, SEEN). Objects roll, drop, slide and build (a coal cart rolls down a staircase of black steps; cash stacks climb; hands shake; a plane flies a banner). Millwall is a different style, 2.5D illustrated and shaded like a graphic novel, with a camera that glides through the set.

**Colours.** Cream (paper), cobalt blue, orange-red, magenta-pink, bright green, teal, near-black and yellow for the end card (SEEN). One strong accent per chapter. A chapter change = a colour change. Headlines are a chunky rounded display sans in white or dark blue. Labels are a clean geometric sans in small white-on-navy boxes (SEEN).

**Transitions and in-betweens.** Mostly not cuts. A colour block slides or wipes over the old one. A card fades. The object that was on screen turns into the next (a shirt becomes a table). New elements pop in with a short bounce. The old picture is often kept and a new piece is added beside it (Chelsea's owner circles fill one at a time). Between chapters: a full colour change and a big numeral or a date.

**Chapter bar.** None. The chapter markers are colour, the big numerals and the date cards. (The long video has numbered lesson chips and question chips.)

# E. What Knowitball should take, and what we should not copy

**Take**
1. Voice from 0:00. No intro, no logo before the first fact.
2. A puzzle hook of four parts: the fact, the old story, the flip, the question.
3. Ask the question inside 30 s. Cut the hook to 20 s if you can.
4. A short reset after the question (title card 2 s, a sound stinger, and a near-silent beat of 1 to 2 s).
5. Voice at 165 to 175 words a minute, 20 words a sentence, no pauses in the body.
6. A signpost every 45 to 60 s. Numbered ("the first, the second") or a flip ("But...").
7. One idea per picture and a new picture idea every 3 to 5 s.
8. One big number or one big word per card. Build it up, then cross out the wrong item.
9. Every example has a name and a number.
10. A bed under the voice from start to end, with dips at chapter breaks.
11. The ending is one forward-looking line.
12. Pick a news peg. Tifo's best videos are about a live story.
13. A name in the title.
14. One dry joke per video, in the facts.
15. One full real photo, full frame, for 5 to 6 s at a chapter start.

**Do NOT copy**
- The Tifo logo sting, the end card, the Athletic ad read, the "A" corner badge, the exact fonts.
- Their cream paper texture, their orange/blue/pink palette and their cut-out-on-block look as a whole. We are green and near-black.
- Their faceless "news desk" voice. Ours should sound like us.
- Their long, calm hook of 40 to 70 s. Our videos are shorter and our viewers are younger: 20 s.
- Their history and trivia topics. They do worst on their own channel.
- The "Who's on my head?" game. It is a studio format that needs two on-camera hosts.
- Their exact scripts or lines. Learn the shape, not the words.

# E2. 14 testable rules for a 5-minute Knowitball explainer

Each one can be checked by watching the cut or the timeline.
1. The first spoken word is before 0.5 s. No logo, no music-only intro.
2. The first sentence has a number or a name and says something odd.
3. The question is spoken by 0:20 (at most 0:30).
4. Before the question there are 2 reveals ("you'd expect X, but Y").
5. After the question there is a 3 to 4 s reset: title card, sound stinger, 1 s of near-silence.
6. The narration runs at 165 to 175 words a minute. Count the words of the script. 5 minutes is about 800 to 850 words.
7. No sentence is longer than 25 words.
8. A signpost every 45 to 60 s: "the first...", "but...", "so what this means is...". At least 5 in a 5-minute video.
9. A new picture idea every 3 to 5 s (about 60 to 100 in the video) and a hard change of scene every 8 to 12 s.
10. One number or one word on a card at a time. Show it, then tell it.
11. The chapter progress bar changes colour or glow on every chapter change.
12. The sound bed is never silent in the body, and drops 4 to 6 dB for 1 to 2 s at each chapter break.
13. A real photo cut-out is on screen for any person we name for the first time, with a name label.
14. The ending is one forward-looking line. Under 20 words. No recap, no "like and subscribe" in the voice.

# F. Proposed 5-minute Knowitball format

Script length: about 830 words at 170 words a minute. Topic: use a news peg (for example a Raphinha story from this week) with a name in the title.

| Time | Beat | Words | Picture (default) |
|---|---|---|---|
| 0:00 to 0:08 | Reveal 1: the surprising fact with a number | 22 | A real photo cut-out and one big number |
| 0:08 to 0:16 | Reveal 2: how it used to be, then "But..." | 22 | Table or chart changes, the number gets crossed out |
| 0:16 to 0:22 | The question, plain words | 14 | Question as big type |
| 0:22 to 0:27 | Reset: title card, sting, 1 s near-silence | 0 | Title card and chapter bar appears |
| 0:27 to 1:15 | Chapter 1: how it started (3 facts, each with a name and a number) | 135 | Cut-outs and big numbers |
| 1:15 to 1:20 | Signpost: "But the real change came here." | 12 | colour change, chapter bar fills |
| 1:20 to 2:25 | Chapter 2: the key mechanism (the tactic) | 180 | Top-down board that turns into the 3D view |
| 2:25 to 2:30 | Signpost: "So why did it work?" | 10 | colour change |
| 2:30 to 3:30 | Chapter 3: the proof (numbers) | 170 | Tables, one row at a time, wrong rows crossed out |
| 3:30 to 3:35 | Rehook / objection: "If this seems too good, here is the catch." | 15 | colour change |
| 3:35 to 4:20 | Chapter 4: the catch or the cost | 130 | 3D scene or cut-outs |
| 4:20 to 4:25 | Full photo, 3 s, voice carries on | 8 | One real photo, full frame |
| 4:25 to 4:50 | Chapter 5: what it means now | 90 | Cut-outs |
| 4:50 to 5:00 | One forward-looking line and our end card | 18 | Chapter bar completes |

## Three visual modes to rotate between videos

Harry asked for variety. Keep the same script shape and the same sound, and change how the pictures are made.

**Mode 1: Cut-out day (the "paper" look, close to Tifo, in our colours).** Real photo cut-outs, greyscale on flat green and near-black blocks, one accent colour per chapter. Transitions: a colour block wipes across, the old picture stays and a new piece is added. Numbers: big tiles. Use this for: a person story, a news peg.

**Mode 2: 3D day.** One 3D set, one continuous camera that glides through it (Millwall used one camera for the first 50 s with only 2 hard cuts in 7 minutes). Top-down tactic board that tilts up and turns into the 3D pitch. Transitions: the camera moves, no wipes. Numbers: floating 3D numbers on the pitch. Use this for: a tactic, a system, a team shape.

**Mode 3: Animated day.** Flat vector scenes that build themselves (a cart rolls down a staircase for "decline", stacks of cash for money, shirts for a table). Transitions: an object turns into the next object. Numbers: tiles. Use this for: a money or rules story, anything with no good photos.

Rotate: do not use the same mode two videos in a row. Every mode keeps the same chapter bar, the same sound, the same script shape, so the channel still feels like one thing.

# G. The 19-minute tactical format as a later series

The long Man Utd video is a two-person studio conversation: one host asks the questions a fan would ask, the other draws on a squad board and on real match footage with a pen, and the structure is promised in the first minute and then paid off through three numbered "lessons" (at 3:00, 11:20 and 17:00) and about a dozen question chips. The talk is fast (254 words a minute) and the camera changes every 5.6 s. A faceless version for Knowitball would not be a chat. It would be a 10 to 15 minute narrated "three lessons" video: a hook with a question in the first 10 s, a promise of the method at 0:45 ("we will go through the pitch area by area"), one chapter per area of the pitch, a numbered lesson chip at each chapter end, and our top-down board that turns into 3D as the drawing hand. We have the board and the 3D, so we would not need match footage or hosts. As a series: one video a month at most, the same three-lessons shape, always a live peg (a new manager, a transfer window). I would not start it until the 5-minute explainer is steady, because retention on long videos is harder to hold and we have no data yet on how our viewers behave past 3 minutes. (The channel itself makes 59 explainers of 3 to 9 minutes and 90 pods of an hour but almost nothing in between, so this 19-minute shape may be a one-off for them. NOT CHECKED.)

# H. Their Shorts, and what our 40 s explainer shorts should take from them

**What I could and could not see.** I have the Apify scrape (title, length, views, likes, comments, date, description) for 100 Shorts and a spoken transcript (Apify `pintostudio~youtube-transcript-scraper`) for the top 10. **I could not download the video, so I have not seen a single Short's picture.** YouTube downloads are blocked from this machine. Everything below is from the words and the numbers. If you want the picture, Harry should drop 3 to 4 into Drive (suggest: the Ronaldo v Messi one, the over-pays one, the stadium-sharing one, one "Who's on my head?").

**Top 10 Shorts by views**
| Views | Length | Title | Type |
|---|---|---|---|
| 5,053,815 | 1:42 | Who's on my head? Anthony Gordon or Rayan Cherki | game |
| 3,371,519 | 2:59 | Who's on my head? Viktor Gyokeres and Leandro Paredes | game |
| 1,907,475 | 2:14 | Who's on my head? Lionel Messi or Lionel Messi | game |
| 1,897,920 | 2:16 | Who's on my head? Danny Welbeck or Alexander Isak | game |
| 1,897,311 | 0:55 | What kind of people prefer Cristiano Ronaldo to Lionel Messi? | explainer |
| 1,845,106 | 1:58 | Who's on my head? Ousmane Dembele or Bruno Guimaraes | game |
| 1,780,862 | 2:39 | Who's on my head? Luis Diaz and Scott McTominay | game |
| 1,735,518 | 2:26 | Who's on my head? Mesut Ozil or Declan Rice | game |
| 1,633,316 | 2:46 | Who's on my head? Mario Gotze or Kylian Mbappe | game |
| 1,541,600 | 1:19 | Who are the biggest transfer overpays in Premier League history? | explainer |

So 8 of the top 10 are the game. Because the game is not what we make, the useful ones to copy are the explainer Shorts below.

**The 5 best explainer Shorts, hook word for word**
| Views | Length | Hook (first 2 sentences) | Words/min |
|---|---|---|---|
| 1,897,311 | 0:55 | "What kind of people prefer Cristiano Ronaldo to Lionel Messi? Well, interestingly, your preference for one footballing great over the other may suggest more about you as a person than you think." Then: "A study... surveyed over 10,000 people in 26 different countries and found that more politically liberal respondents preferred Messi, while more conservative respondents preferred Ronaldo." | 160 |
| 1,541,600 | 1:19 | "What are the biggest over pays in football transfer history? Well, Savio's 75.4 million pound move from Manchester City to Tottenham prompted many to suggest that Spurs paid considerably more than the player was worth." | 182 |
| 1,327,129 | 1:02 | "How does it work when two football teams share a stadium? Well, one of the most famous examples of stadium sharing in club football is San Siro, where both AC Milan and Inter Milan play their football." | 195 |
| 845,206 | 1:03 | "Why don't these national football teams play in the color of their flags, like most countries do? Well, Germany wear white and black as these were the colors of the Prussian Empire..." | 196 |
| 684,060 | 0:53 | "Why do some football players wear specific shirt numbers? Well, generally, as a player develops in seniority in their career, they will wear a lower shirt number as a signifier of their status." | 194 |

**The Shorts formula (MEASURED from 5 transcripts, n is small).**
1. The title question is the first line spoken, word for word. (The viewer who tapped on the title hears the same words and stays.)
2. "Well," and then the answer starts in the same breath.
3. The first answer sentence has a name and a number (a club, a fee, a study of 10,000 people).
4. A short story of 3 to 4 examples, each with a name: Germany / Japan / Australia in the flags Short, Rice / Alexander-Arnold / Bruno in the shirt numbers Short.
5. The last sentence is a plain fact or a mild kicker, not a call to action (I read the ends of the transcripts; GUESSED that there is no like-and-subscribe line in the voice).
6. 147 to 239 words in 55 to 79 seconds, 160 to 196 words a minute, which is the same as the long videos or a little faster. Comments run low (0.04% of views) so the Shorts are for reach.
7. Titles are a plain question or "Who/What/Which...". There is one question per Short. The titles that are a "list" ("The 7 teams who have the most net spend on PL players") do 403k.

**What the numbers say about length.** The 65 non-game Shorts: under 45 s (4 videos) 186k; 45 to 60 s (36) 334k; 60 to 90 s (17) 472k; over 90 s (8) 214k. So their Shorts are 45 to 90 s, not 15 to 30 s. That is **longer than our planned 40 s**, so test a 55 to 65 s version.

**What our 40 s explainer shorts should take (guessed from this evidence, to test, not proven)**
1. Say the title question as the first spoken sentence, in the same words as the title or the on-screen text.
2. Second sentence: a number or a name. For Raphinha: a fee, a goal count, a rank.
3. Keep to one question and one answer per Short. No two-part videos unless it is "Part 1 / Part 2" (they did that for "most expensive at each age", 587k and 238k, and part 2 got 40% of part 1).
4. Speak at 170 to 190 words a minute (about 110 to 130 words for 40 s). Keep the same voice as the long video.
5. Three short examples with a name each, then stop. No outro line.
6. Test a 55 to 65 s version against the 40 s one. We have no data on our own and theirs peak at 60 to 90 s.
7. Make a series with a repeating title shape. They did "Who's on my head?" 35 times, and the most repeated series is also their best. A repeating name is easy to see in the feed. (What could be ours? That is a question for Harry. GUESSED.)
8. Keep the whole short on one picture idea at a time with the same cut-outs and 3D as the long video.

---

# Files

Contact sheets (12-column grids, first 60 s every 2 s, then every 5 s). These are third-party frames: they stay in `.recordings/`, never in git.
- `/home/user/Tierlist/.recordings/tifo-chelsea-owners/sheet_0_first60s.jpg`, `sheet_1.jpg`
- `/home/user/Tierlist/.recordings/tifo-millwall/sheet_0_first60s.jpg`, `sheet_1.jpg`, `sheet_2.jpg`
- `/home/user/Tierlist/.recordings/tifo-schalke/sheet_0_first60s.jpg`, `sheet_1.jpg`, `sheet_2.jpg`
- `/home/user/Tierlist/.recordings/tifo-pochettino/sheet_0_first60s.jpg`, `sheet_1.jpg`
- `/home/user/Tierlist/.recordings/tifo-ranking/sheet_0_first60s.jpg`, `sheet_1.jpg`, `sheet_2.jpg`
- `/home/user/Tierlist/.recordings/tifo-manutd-squad/sheet_0_first60s.jpg`, `sheet_1.jpg` to `sheet_4.jpg`
- Transcripts: `.recordings/tifo-*/transcript.txt` and `transcript.json`.
- Apify data: `/home/user/Tierlist/.recordings/tifo-apify/` (`videos.json`, `shorts.json`, `tr/<shortId>.json` transcripts of the top 10 Shorts).

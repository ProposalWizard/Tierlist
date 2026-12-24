# What the six readers found (24 Dec 2026)

Every line of all 276 stories was read by six readers, one part each. They traced the paths on paper; nothing was played.
**Confirm each item in the story file before fixing it.** HARD = plainly wrong on some path. SOFT = odd.
Story names here leave out the `arc-` at the front; files are in `lib/star/life/book/arcs/`.

---

## Part 1

**Part 1 report.** All 1,646 lines read. I checked the arc JSON for conditions the text file hides (reply `requires`, chances, season-end triggers) and dropped the false alarms.

**1. COUNTS**
45 stories: 30 HARD, 9 only SOFT, 6 clean (the-lap, last-away-trip, unsettled, last-contract, her-song, boots-for-a-kid).

**2. HARD** (id / beat / path → fix)
- hundred-balls / b6: you asked somebody else to talk → still "he picked this one" and "I told you not to mention the soup". Gate on `speech==1`.
- hundred-balls / b6, b7 endings: never promised → "You told him you'd come"; did every Thursday but walk past the kid → "you went in with the others". Split endings.
- spare-room / sr-3, sr-5: hotel path → he is "in the spare room". Gate.
- spare-room / sr-5: "ask" overwrites `stay='hotel'` → hotel lad gets THANKS FOR THE ROOM. Use a new variable.
- documentary / doc-4: pulled out → red light, camera and viral clip still there. Needs a pulled version.
- documentary / doc-5: filmed in the kitchen → "toast on your mum's step". Gate on `mum==1`.
- the-lights / lgt-3: he stayed, path in/help, you pull the lever → ending "groundsman retired that summer". Gate.
- team-sheet / tsh-4: sulked Tuesday, then scored → "Thank Tuesday". Gate.
- crumble / cs-seen: "off sugar" or not scored → scorers-only bowl with your name on it. Gate on scoring.
- play-through-it / ptt-3: rested, or went over her head → "your name on the form", "I begged her to sign me". Require `signed==1`. Same for the "her name is on the form" result in ptt-2.
- the-walk / walk-1: "car" already tells the first-home-game walk, then walk-2 offers it. Cut the left-back line.
- the-walk / walk-4: walked in year 1, says taxi → "You never walked the hill". Split.
- petrol-station / t2: you say "Petrol" → he laughs "Cola bottles". Separate node.
- quiet-lad / qlad-2: stay in your seat → "left in the summer", yet he finds you in qlad-3. Reword.
- quiet-lad / qlad-3: refused to room → "What did you say to me, the first night?" Gate.
- the-van / van-3: any paid path → "number painted small"; wrong for "very big" and for the green van. Gate.
- night-out: "my business" sets `lied` → ending "You lied about the photo". Own path.
- first-session / fs-3: goalkeeper left "to enjoy it" → ending "signed for the academy". Reword.
- her-birthday / bday-3: no chips, stayed at the work do → "since her birthday", "ate chips on a wall". Require `saved`.
- her-birthday / bday-3: forgot in year 2 → "never been late since"; went home with flowers but skipped the do → "You forgot it again". Gate.
- bar-for-breakfast / deep, ending: declined or lost → he talks about the bar; "still owes you four breakfasts". Gate.
- the-shift / sh-4: crossed with the lads → "old striker beside you". New ending.
- groundsman's-goal / gpk-2: declined → "He saved one off you"; poor score → chalk that was never written. Gate.
- standby-list / sbl-2: setup has the coach ringing; "bed" says you're asleep before he rings. Reword setup.
- chairman's-son / cso-3: refused or drove off → "You told the chairman his son was nearly there". Third ending.
- under-nines: did one Sunday → "You lent your neighbour some cones". Gate.
- chip-shop / deep, cs-seen: honest review took your name off → queue still wants your Special. Require `ten`.
- the-pie: chose salad → "You had the lucky pie for a season". Reword.
- checkout: joke, then queue at her till → "You use the self-service now". Reword.
- other-knee / okn-2: "I can't" → "Your letter is in his kit bag". Third ending.
- wednesday-fives: never played → "You still turn out". Split.
- the-bins: gave a quote → padlock in the bin men's hands; later "No" → "Your bins have a lock". Gate.
- dad's-last-shift / cs-seen: 1–3 weeks after he retired, he walks out again (every path). Cut, or same day on "gate" only.
- dad's-last-shift: "Okay" → ending "You sent a video". Split.
- hairdryer: "We're all off it" → ending "you told the gaffer it was your fault". Split.
- boots-auction / auc-2: dad won → stranger has them on his shelf. Gate the setup.
- young-reporter: repeated slowly → ending "you told her the recorder wasn't on". Reword.

*Across stories:* the kit man's wife is dead (her-song) but talking (hundred-balls). The canteen lady has a "late husband" (crumble), then a husband delivering pies. The neighbour is "he" (under-nines) and "she" (checkout). The reporter on her "first ever interview" shares a cast slot with the match-fixing investigator.

**3. SOFT only**
- she-grows-up: "Go to the game" offered, only a card
- last-penalty: you refused, then can take it
- the-flower: "last bunch" flower, possibly months later
- boot-room: hundred in marker, elsewhere it's chalk
- mascot: "grandson" appears only in the endings
- the-scout: second watched night repeats the first
- the-woods: "kept the gaffer dry" by jumping off
- deadline-day: said no, ending says they chose
- dads-last-note: notebook is full, but "No last page"

**4. UNFAIR OR EMPTY CHOICES**
- standby-list: going to bed makes the other lad pass his test; packing gives 50%.
- the-van: checking your app = 40% chance of losing the friend; ringing him is always safe.
- last-penalty: the stutter always scores, hitting it always misses.
- first-session: showering first makes the boy quit football.
- crumble: scoring and eating it blocks the best ending; washing up or giving it away unlocks it.
- unsettled: leaking or refusing never changes the finale or endings.
- documentary: the door row decides the ending, not Mum's kitchen.
- quiet-lad: one bus seat overrides a year of kindness.
- Same result either way: night-out nit-2, petrol pet2-2, last-contract lct-3, mascot msc-2, dad's-shift dls-2, chairman's-son cso-3.
- Never used later: lap-3 gloves, checkout advice (never tested on the pitch), her-song's folding.

**5. SCORES** (average of 45)
Hook 4.0, stakes 2.6, choice 2.7, payoff 3.2.

*Best five*
- hundred-balls: a real skill, a real score, passed on.
- last-penalty: keep it or give it; photo pays off all three.
- chairman's-son: the only truly costly truth.
- hairdryer: "It was your man" is guilt in one line.
- she-grows-up: years pass, and "Row C" lands.

*Weakest eight*
- groundsman's-goal: same ending either way, no stakes.
- bar-for-breakfast: "double or nothing" is never played.
- the-pie: pure whimsy.
- checkout: a joke told twice.
- chip-shop: one gag, contradicted.
- the-bins: petrol-station again, thinner.
- standby-list: a coin flip.
- mascot: free kindness, no cost.

**6. PATTERNS** (rough counts)
1. "A season on" recap then ending: about 44 scenes. Most short stories are choice, wait, echo.
2. The kind option is simply best: about 30 of 45. Real dilemmas: about 8.
3. Silent, meaningful looks: "looks at you" 15, "says nothing"/"doesn't say anything" 16, plus "for a long time". Every man is gruff and tender.
4. Wry last-line button ("Neither would you", "It isn't. It's still on the board"): nearly every ending.
5. Same props and people: notebooks 38 mentions, flasks 13, clocks, tea towels, "thirty-one years" ×5. Retiring or fading old-timers in about 11 stories.
6. "Carry on" filler scenes: 14, no choice, and the source of several contradictions.

**Football rarely matters.** Only 11 playable moments, and few use real results (hundred-balls, team-sheet, crumble, flower). Several stories simply announce "You score on Saturday" (pie, night-out), whatever the player really did.

---

## Part 2

**1) COUNTS**
I read all 45 stories. 34 have a HARD contradiction, 10 have only SOFT ones, 1 is clean (the-tattoo). I traced paths in the text and spot-checked the arc JSON and `lib/star/life/arcs.ts`. I did not play it.

**2) HARD (story / beat: path → fix)**
- **number-nine**
  - n9-6: gave him the shirt, yet "played that crossbar for". Gate on having played.
  - n9-5: he's in the opponents' tunnel, then "gets in his car". Split the ENDs.
  - n9-2: lost the crossbar, but "You let him have nine". Add a lost line.
- **anniversary-season** an-6: any promotion place reads "Top. A trophy". Split it.
- **long-way-back**
  - lwb-4: reply "It twinged" → "It didn't twinge".
  - Ending `back` puts the ten balls on her wall even after a poor drill.
- **title-race**
  - tr-6: feel cold: "one message", then "sent nothing at all".
  - tr-1: says "Pre-season" but can start in autumn.
- **other-you** oth-4
  - Mum "leave", then wave → "Lee comes for Sunday dinner".
  - Dinner, then tunnel → "never saw Lee again".
  - Told to stop → still does christenings.
- **silent-captain** sc-5: shook hands, then "Good luck, skip" with low bond → "never spoke to you again".
- **coach-retires**
  - Skipped the last session → "You were there".
  - cs-seen and cre-3 are two different "last sessions".
- **chairmans-dinner**
  - Refused, dodged or stayed home → "You said the wages were late".
  - chd-1d: stayed home, but can say "I had the fish".
- **best-man**: guest at the wedding → "You didn't make his wedding".
- **stopped-watch**
  - Brushed him off, so never heard the deal, yet sw-2 and sw-3 assume it.
  - Wound watch → "stopped" in the endings.
  - You own it, then "Leave it" → it "stayed in the old man's waistcoat".
- **reality-show**
  - tvs-3: did the villa, gaffer refuses the all-stars → "You said no to the villa".
  - Summer passes instantly in any month.
- **kit-mans-goodbye**
  - Said no or "photo" → kg-2 still puts you in the kit room.
  - Folded → "YOU SAID YOU'D FOLD".
  - Only sent a card → "let you in at the caravan".
- **left-back**
  - Refused, then played midfield → "You played left back", then oop-3 `strikers-only`.
  - Played, then refused → "anywhere I ask".
- **the-swan**
  - Posted one at the end → "never quite sent a swan".
  - Mum's was napkin six → later "Napkin nineteen".
- **the-walkout**: wko-3 can play before wko-2, so the chairman forbids something already done. Chain them.
- **car-park**
  - Any defeat becomes "four-nil".
  - Drove off silently → "So you'd say it again?" and "You lost your head".
  - cs-seen says "after the defeat" with no loss check.
- **ambassador**: signed up but skipped the lounges → "You learned the names of the kids".
- **scout-who-said-no**
  - "I grew" or "letter" → "You said he did".
  - Letter posted to the scout → "framed now".
- **academy-wall**
  - Said no → still handed cones on Tuesday.
  - Skipped Tuesdays → "A boy you coached".
- **her-charity-game**: any good score → "You score seven past her". Use the real score.
- **her-coaching-badge**
  - Her plan word for word → passed "with your drill".
  - Never went → "You ran a session".
- **parking-space**: took his permit or joked, then the far end → "never said a word about it".
- **the-wall**
  - Mural finished in wal-1, unfinished in wal-1d and cs-seen.
  - Said no (rainbow) → still being painted.
- **envelope**
  - Gave the first back, took the second → "in the drawer with the first", ends "handed it back".
  - Counted the fifties → "still sealed".
- **the-ex**: `fine` END tells the Christmas do; exx-1d then plays it.
- **fines-book** fnb-1d: the fine was phone at dinner, now "wrong socks", by a culprit you already knew.
- **passport** psp-1d: stayed, and the passport came at midnight → "still lost". Nobody gets on a foreign tour without one.
- **driving-lessons**: paid for the instructor → "nobody would help".
- **referees-lad**: said nothing or asked about the shirt → "first to wish him luck".
- **neighbours-lad**
  - Only told him → "You got him a trial".
  - Got the trial → "only one who told him why".
  - nbl-2 setup has two versions joined by "Or:".
- **fire-alarm**: "No idea" → "he owned up".
- **tackled-mans-lad**: put a word in, didn't watch → "thanked you for watching".
- **wind-up-call**: played along → "you fell for it".
- **podcast**: never appeared → "Have me back on".

**3) SOFT**
- the-rec: cash offered, Rec's fate ignores it
- tickets: just-mum ending, shop man present
- next-door: friendly bin day during war
- last-ice-bath: assumes you hold the record
- phone-call: "derby night" without any derby
- the-tunnel: same rival, opponent never checked
- caretaker: announces Saturday's win before kick-off
- the-snow: can snow in August
- loan-lad: "Say nothing" → "He laughs"
- groundsmans-dog: chased her, still "every morning"

Across the part: about 31 beats use `training:corridor`, including a wedding, a council meeting and a match. Weddings, tours and snow have no season check.

**4) UNFAIR OR EMPTY CHOICES**
- **the-rec**: missed the fundraiser: you speak, it's lost; Dad speaks, it's saved. Same facts, "Ring him" → flats.
- **her-coaching-badge**: ghosting her passes her; helping with your drill fails her.
- **tackled-mans-lad**: one kind word dooms him. On "no", which button you press decides if he's signed.
- **tickets**: the best ending needs you to refuse the fourteen.
- **coach-retires**: ran his drill at the last session but skipped learning it → no `his-drill`.
- **the-ex**: buying them drinks never repairs "cold".
- **referees-lad**: "Have a good one" causes the penalty.
- **walkout**: your answer to the chairman is never used.
- **anniversary**: refuse the speech, give it anyway.
- **title-race**: his finish is never checked.
- **Last click overrides the story**: loan-lad, dog, fines-book, podcast, tattoo.

**5) SCORES (my judgement, average of 45)**
Hook 3.7, stakes 2.2, choice 2.6, payoff 2.9.

**Best five**
- **walkout**: fans against employer, mid-match; a real dilemma.
- **phone-call**: strongest payoff; an old friendship you can save.
- **number-nine**: the shirt and your place really matter.
- **scout-who-said-no**: great grudge, Dad carries it.
- **last-ice-bath**: win, or lose on purpose; small but true.

**Weakest eight**
- **her-charity-game**: every path the same warm mug.
- **loan-lad**: no decision.
- **neighbours-lad**: broken payoff.
- **podcast**: nothing at risk after the melon.
- **the-tunnel**: generic feud, no football result.
- **referees-lad**: random consequences.
- **tackled-mans-lad**: arbitrary result.
- **ambassador**: a job offer with no cost.

**Filler**: 13 "Carry on" cards, mostly nothing learnt. Exceptions: the captain's armband in the bin, the rival's lost place.

**6) PATTERNS**
1. "A season on", then a message, photo, parcel or invitation. 37 lines open that way or use it; it's nearly the default second act.
2. Kind option simply best, about 25 stories. Cold choices mostly buy a duller scene, not a rival gain.
3. Football rarely matters. Only about 6 stories read a real result, goal or league position. About 12 invent a goal, win or clean sheet the match didn't produce.
4. The ending recaps one path as if it were everyone's: about 25 stories, the main cause of the HARD list.
5. Gruff older person who feels but won't say it (coach, kit man, legends, captain, groundsman, dad): about 15. Mum on the phone as comic chorus: about 10.
6. The same closing beat: a deadpan short last line plus a homely prop (napkin, clipboard, mug, shovel, sign, framed letter): about 30. Lovely once, samey in bulk.

**Biggest single fix:** gate each ENDING text on the path variables, or write it path-neutral.

---

## Part 3

**Part 3 story review.** All 1,615 lines read, and paths traced by hand. The text dump hides some reply conditions, so I checked reply, choice and trigger conditions in the arc JSON (the "tell her the truth" and "fans voted" replies, for example, are properly gated).

## 1) Counts
46 stories, 174 beats. **HARD: 33. SOFT only: 7. Clean: 6** (the-grass, the-gaffers-word, her-job, the-new-menu, the-wellbeing-day, the-last-highlighter).

## 2) HARD (story / beat / path / fix)

**Scene plays after you said no**
- the-bulb / bu-2: no to Friday; he used the mayor, yet waits for you. Require yes.
- his-dads-ticket / dt-2: "Go on your own"; he waits for your car. Require yes.
- the-laces / lc-2: "just laces"; you're at his ironing board. Require yes.
- the-christmas-lights / cs-seen: refused; chairman shakes your hand at the button. Require did. (After yes it repeats the switch-on.)
- the-wedding-party / 1d-deep: went to bed; "say it was your idea". Exclude bed.

**Cut scene breaks order**
- the-cafe / cs-seen: week 1; open with a gold sign before opening day, where the sign is hand-painted. Play after caf-2.
- your-last-derby / cs-seen: "Derby week" can play after the whistle. Put before ld-2.
- the-last-number / cs-seen: the lad wears your number before your last game, even if framed. Play after lnm-2, given only.
- the-team-photo / cs-seen: photo day again, he's at the row's end though you stood together. Cut. Also 1d-deep: "in the middle, next to you" on the "where" path.
- the-chairmans-car / cs-seen: driving it after returning it. Place before the scratch.
- the-heckler / cs-seen, 1d-deep: steward path; seat empty all season, yet he's shouting. Exclude out.

**Later line or ending ignores what happened**
- kid-in-digs / 1d-deep: loaned; you feed him at your gate. Require kept. dig-3: "You've been out there" after refusing and bailing. dig-5: debut plus silence gives "went on loan and never came back". Split the ending.
- the-call-up / cup-5: shirt thrown to fans, then dropped; "captain's shirt on the wall". Add a fans ending.
- the-contract-year / cy-4 to cy-6: signed at Christmas; still courted, still "Your deal ends in a month", can demand double or leave free. Gate on not signed.
- grandads-teammate / gtm-4: put the letter back; ends "sent the photo anyway" after you met Wilf at the goal. Rewrite the ending.
- legends-boots / lgb-2, lgb-5: declined or pride bet; "I took him to school", "your old car". Boots already taken arrive again. Branch on stake and boots.
- the-testimonial / ts-4: ring rival; "Heard about the van" for rec, academy or kept money. Branch on cause.
- the-chairmans-secret / 1b: front page already ran; canteen asks what's wrong. chs-3: "Nobody ever finds out" after the paper. Gate both.
- your-last-derby / ld-3: swap; he returns your shirt, then "Yours is on his wall". "Deal was a deal" with no deal.
- roommates-phone / 1d-deep: promised; "I keep putting it back", later "clean since that night". Require not stopped.
- the-signs / sgl-4: did some lessons, usual celebration; "You never did". Goal path without lessons ends with you knowing signs.
- pe-teacher / pet-2: dig or cold path; shirt "in reception". Sir "retiring at Christmas" but leaves two or more seasons later.
- the-last-year / lyr-4: told the kid, walk out normally; "You said nothing". The banner scene plays with no banner.
- the-ice-bath / ice-3: lost, then won; "You got out first. Twice." Read `ended`.
- the-bulb / bu-4: pylon lit, "keep it"; ends "stayed dark".
- the-snorer / snr-2: never filmed; ends on "the video". Require a video.
- free-kick-duty / fkb-2: yours, you give it away; "captain kept" them.
- two-old-enemies / toe-1: good score ends "all ten"; stopping ends "saved your last penalty".
- the-quiz-night / qzn-2: 2/10; "Defending champions", you won the seat.
- the-charity-ref / 1d-deep: yellow or play on; six-week ban, "Fair red". Require red.
- the-knees / kne-2: "fine" then exercises; she can tell, you still walk sideways.
- keep-ups / kup-2: won or ducked, wave; "A kid beat you".
- the-race / rce-2: won, shake hands; you carried the cones "again".
- bins-and-bottles / bnb-2: "Print it"; line removed "because you asked".
- the-letter-from-inside / lfi-2: "One page" becomes "two pages".

## 3) SOFT only
- her-sisters-wedding: table plan ignores your flat no.
- the-assembly: no-show, yet weekly adoring drawings.
- the-other-agent: "told your agent first" when you didn't.
- reporter-and-the-agent: "after the story" that never visibly ran.
- row-f-again: cut scene spoils him changing.
- the-wrong-like: "on purpose" after the dog joke.
- his-boots: "never spoke again", but leaves a note.

## 4) Unfair or empty choices
- roommates-phone: telling the gaffer or the later phone help always ends in the ban; only secrecy on night one wins.
- chairmans-secret: the dinner ending erases your club-sale vote if the secret got out.
- the-last-year, two-old-enemies: a wave decides one; quitting the game counts as losing in the other.
- reporter-and-the-agent: who you greet in a car park decides the agent's career.
- the-testimonial: "Walk out on your own" becomes "You slept in"; ringing the rival dodges the kept-money ending.
- the-letter: sent a photo, wound the window down; "no-reply".
- the-wrong-like: phone face down still costs boss -2.
- kid-in-digs: feeding results never affect loan or career.
- ice bath: "Stay in" simply wins.
- the-last-number: the wall talk only unlocks an option.
- her-job, other-agent, new-menu, highlighter, team-photo, quiz-night: final choice changes nothing but wording.

## 5) Scores (average, my judgement)
Hook 3.7, stakes 2.5, choice 2.6, payoff 3.4.

**Best**
- the-gaffers-word: a broken promise, real football cost, no clean answer.
- her-job: a true dilemma; both answers cost.
- grandads-teammate: strongest hook and object trail.
- chairmans-secret: secrecy against duty (needs the fixes).
- kid-in-digs: he takes your place; long, earned payoff.

**Weakest**
- keep-ups: result hard-coded, rematch not played.
- the-race: rematch decided a year earlier.
- the-knees: one obvious answer; advice repeated.
- the-new-menu: one joke, no stakes.
- the-ice-bath: no real test.
- the-quiz-night: endings fit only two of three paths.
- the-team-photo: kind or cold, nothing between.
- the-last-year: repeats contract-year; never says what you signed.

**Filler:** nearly all "Carry on" cut scenes; cy-7; heckler 1d, charity-ref 1d and hotel-wedding 1d, which share the stock line "You let it go, and get on with your day."

## 6) Patterns
1. **"A season on" epilogue:** 38 of 46 stories, mostly a text, parcel or meeting, then two choices reading an old flag.
2. **Kind option simply best:** about 30 of 46. Refusing usually means a colder line, not a trade-off.
3. **Silence and small gestures as emotion:** 18 nods, 17 "goes quiet/red/white", 12 "doesn't say anything".
4. **Keepsakes:** frames in 7 stories, parcels or envelopes in 8, toilet display in 3 (derby, quiz, referee).
5. **Food as affection:** pies, sandwiches, crumble, biscuits; 40 mentions, 7 stories.
6. **Same voice:** gruff older man, dry last sentence, warm wistful ending. Little anger, fear or lasting loss.

**Football rarely matters:** 9 stories have a playable game and only about 5 let its result steer the story. Real season form or position matters in about 2 (contract-year, the heckler's start). "You score" is often just written in.

**Best single repair:** gate `-deep`, `-cs-seen` and "come on Thursday" beats on the earlier answer. That clears about a third of the HARD list.

---

## Part 4

**1) COUNTS**
47 stories, all 1,565 lines read. HARD 36, SOFT only 8, clean 3 (godfather, group-chat, pram-in-the-museum). I traced every path in the text. I checked triggers, hidden conditions and starting values in `lib/star/life/book/arcs/*.json`. Nothing was played.

**2) HARD** (story / beat / path / fix)
- brothers-trial / bro-5: trial refused, money lent, ring him → "You got him one session". Require a trial.
- the-banner / ban-1, gaffers-last-season / glt-1, mums-season-ticket / mst-1: all can start in autumn but say "opening day" or "Pre-season". Limit the start or vary the line.
- gaffers-last-season / glt-7: ending "He never rang you again", then he texts. Skip after you-told-them.
- derby-week / cs-seen: you repainted the mural; it's "grey paint now". Also dby-6: "You won a derby week" after losing. Gate both.
- the-wages / wag-5: fiery speech → "spelt 'owed' wrong", a word you never said. Truth path only.
- the-flood / fld-3: money short → he's "walked the new pitch every morning", then "There is no new pitch". Split the scene.
- shoot-at-mums / msh-3: studio + "Next time" → ending cites a washing-line advert that never happened. New ending text.
- head-shave / hsv-2: refused or paid, then "I'll come with you" → "You shaved your head". Gate on shaved.
- guest-book / gb-3: refused to sign, card delivered, post it → "half a million people see your line". Add a variant.
- lucky-scarf / scf-2, cs-seen: refused scarf → "He gave you his scarf". scf-3: Play the game, then Keep it → "you put it on his seat". Reword.
- balls-in-the-car / prk-2, 3: stayed out → "You warned him". Needs a third ending.
- derby-winner / dw-2: fires after your real derby, but scripts 1-1 and a 90th-minute penalty whatever the score. Gate on the result or make it a real penalty.
- coaching-badges / cb-3: said "not for me", or dropped out → "You said you'd do your badge after…". Split.
- whip-round / whp-2, 3: skipped + went → "You put your hand in your pocket"; gave big + sent card → "got it wrong with the envelope". Baby is "one" two seasons after birth.
- dont-post-me / sis-3: took photos down, "Ignore it", ran → "You kept posting her". New ending.
- the-swim / sm-2: setup puts you on the shingle, then offers "Stay in bed". sm-4: held towels last year → "first again".
- pundit-offer / po-2, 3: declined the test, yet "producer in your ear" at home; later "They want the nan line", which only your telly heard. Gate on yes.
- farewell-lap / fl-3: never lapped, "Book me another" → "lap took four minutes".
- the-alibi / ali-3: promised silence, told her anyway → "kept his trap shut". Track it.
- the-sign / sig-2: gave shirt, say nothing → "You walked past her sign"; waved, warm → "You gave a kid your shirt". Nine-year-old is a "teenager" after 2 seasons.
- charity-match / chm-3: didn't play, topped up → "You captained"; same path + high-five → "they fell short".
- the-move / mov-2: moved with her, send flowers → "You fly out on Sundays".
- the-lift / cs-seen: refused lift; he's in your passenger seat. Gate.
- agents-party / agp-1d, 2: gave the speech or refused → billed "You went in"; refused → photo of you in the fountain. Gate.
- the-number / num-1d: took the watch or refused the swap; he offers it anyway. num-2: "He wore it since he was nine", pointing at you (it was him). Swap.
- the-hill / hll-1: "I'll get fit in the games" → "A bug." Never said. hll-2: hill path rubs out BUG that was never written.
- the-christening / xtn-1d: christening already told in beat 1, now "in a fortnight"; baby goes from three months to "eight weeks".
- big-screen / bsc-1d: texted instead; lads printed the screen message. Gate.
- head-tennis / htn-2: never played → "beats you again", "You lost".
- wrong-coach / cs-seen: bus leaves you again weeks later, then "left without you once". Cut.
- hard-shoulder / cs-seen: you're "three cars behind" the coach you were on. Ending: police never appear, taxis worked.
- the-hearing / hrg-2: shouted; read it = "Eight years", don't read = "it was four". Same verdict both ways.
- vans-business / vbz-2: "when my knees go", then text → "You told your mate no thanks".
- the-ankle / ank-2: rested, then run off → "ran it off twice"; played, then told → "both times… straight to the physio".
- the-column / col-2: you stopped it; they "renew" and send this week's.

**3) SOFT**
- red-card: "then yours", red only on one path
- fox: "recovery day", turns up regardless
- last-contract-talk: ignores your real contract
- coach-leaves: offered or waiting, story doesn't know
- investment: half back called "most of it"
- young-lad: mum's question spoken by kid
- phone-in: Dave "rang once", actually three times
- man-from-the-number: ending mixes drove past, moved on

**4) UNFAIR OR EMPTY**
- wages: after money in the bucket, fans or businessman own the club depending on "read the sign" or "train".
- flood: a cheque always saves the ground; trying and missing loses it.
- red-card: refusing once dooms him, even if you ring till one.
- mums-ticket: one taxi plus offering to buy scarves loses her.
- hill: running Sundays still ends last.
- hearing: the verdict depends on reading it.
- fox: "stop the car" is a blind gamble.
- Empty: brothers (tell Mum or not), derby Friday shooting (`sharp` unused), derby-winner ring order (even after promising), investment promise (same results), guest-book second-class stamp, last-contract (staff ending whatever you did).
- About 12 stories are settled in scene one, so scene two only reads it back: lift, young-lad, number, agents-party, hard-shoulder, head-tennis, christening, man-from-number and others.

**5) SCORES** (my judgement, averages of 47)
Hook 3.6, stakes 2.4, choice 2.3, payoff 3.3.

Best:
- gaffers-last-season: results and a betrayal decide it.
- the-wages: real pressure, public words matter.
- brothers-trial: envy, money, pride.
- the-alibi: a lie whose meaning changes.
- guest-book: original, small act, late reward.

Weakest:
- the-lift: yes or no, then a readback.
- hard-shoulder: anecdote, no stakes.
- wrong-coach: same.
- big-screen: raises proposing, drops it.
- the-hill: punishes effort, broken lines.
- the-christening: duplicates the-godfather.
- agents-party: later scenes assume the fountain.
- the-number: watch scene breaks two paths of three.

Filler: most "cs-seen" beats ("Carry on" only) and many "-deep" beats, which add one callback line.

**6) PATTERNS** (word counts exact; "about" = my estimate)
1. "A season on" opener: 39 uses. It becomes a template.
2. Kind or yes option is simply best, no cost: about 28 of 47. Few options hurt either way.
3. The player's football rarely matters: about 8 stories use results, form or position; a few more use a mini-game score. The rest could star anyone.
4. Godfather/christening plot three times (godfather, christening, whip-round), two with the same ending: she calls you by your number.
5. Deadpan button line ending most outcomes ("which from him is a speech", "He says he's fine about it a lot"). Charming once, flat across 47.
6. Stock props and gestures: flasks (7), midnight (6), someone dying off-screen "on Tuesday" or "Sunday", gruff men going quiet or hiding tears (10+). One warm, wry northern tone; almost no anger, fear or lasting loss.

---

## Part 5

**1) COUNTS**
47 stories read, every line. HARD: 36. SOFT only: 10. Clean: 1 (the-white-rose).
The dump hides start nodes, reply/choice conditions and `var` sets, so I read those from `lib/star/life/book/arcs/*.json`. Apparent bugs they explain are left out.

**2) HARD (story / beat / path / fix)**
- kit-mans-job / 6-morning / bonus + drop + drive off: "He doesn't know", but the ending says he does. Split the ending.
- lantern / cs-seen / you talked to her: you "drive past her" after the defeat, 1-3 weeks later, whatever the result. Cut.
- lantern / 4 / no promise + talk to nobody: ending says "she got her interview". New ending.
- on-commentary / 2 / rating 7+, no goal: "put it in the corner". Require a goal.
- his-last-season / 3→5 / ring him first: he gave the paper the story, but the ending says he told the dressing room in May. Reword.
- his-last-season / 4 / starts late in a season: 14-22 weeks runs past the summer, so his "last season" doesn't end. Require same season.
- the-watch / 1d / watch returned, or gaffer told: he believes he dropped it, or it's settled, yet asks "If the lad took it". Gate it.
- the-watch / 3 / went to gaffer: ending "kept the kid's secret". New ending.
- tablets / 2 / told physio already: "You should have told me a year ago". Hide that option.
- tablets / 3 / warning, no ban: "the year it cost". Vary it.
- court / 3 / guilty, own defence or contempt: "the way {legend} did you", but he never defended you. Gate the label (and the his-court ending).
- court / 1 / case thrown out + can't Friday: still pays the tenner. Split.
- tackle / cs-seen: the stretcher replays weeks after the hospital. Cut.
- tackle / 2, 3 / only said sorry: ending "went to see him". New ending.
- clay-tray / 3, 4 / promised Thursday, stayed in bed: "Lovely clean print", then "You had a clean one done". Set `tray` on the skip.
- clay-tray / 4 / kept cracked, ask for the clean one: he casts one that never existed.
- chess / 3 / one-season gap: "Three seasons", forty-one cards. Fix gap at 3.
- chess / 3 / card on your fridge: he posts it back to you. Change the parcel.
- stub / 2, 3 / you refused the stub: all three choices use it, then you hand it back. Gate both.
- stub / 4 / fobbed him off: ending says it came back by post. New ending.
- haircut / cs-seen: replays scene one. Cut.
- haircut / 3 / joked or silent: ending "you told him that". Gate on "Looks better on you".
- kids-team / 3 / nobody took them: setup shows the last Sunday, outcome says they folded in spring. Split setup.
- kids-team / all: the neighbour is "he"; the shared character is "Mrs", and "she" in fans-forum and delay.
- tea-towel / 2 / "Can't Sunday": Sunday plays anyway. Gate.
- tea-towel / 4 / no European night played: "confess about the boot mark". Add a fallback.
- canteen-dance / 2 / refused, or said no to Saturday: class plays anyway. Gate.
- canteen-dance / 4 / danced, skipped class: "You never danced". Danced only in the canteen: "in a derby", booked. Fix both endings.
- clock / 2 / watch set: you're at the car park, then race "through the amber". Gate.
- clock / 3 / watch set + garage: "kept your watch two minutes slow". Split.
- new-signing / 2, 3: no season-phase check, so "Pre-season" and "January" can land any time. Gate.
- sweet-tin / 2 / eat it, within 26 weeks: "three years old". Cut.
- sweet-tin / 1: "Your first game" can fire up to 12 appearances. Use 1.
- loan-abroad / 4 / "Then play me every week": ending "the gaffer said no". Split.
- released / 1d / walked past: boots were in the bin, now he's "back for his boots".
- released / 2 / walked + rang for his trial: "You won't remember me", then he opens with your call. Also "gave him your number" on two paths that didn't.
- stag-do / best-man: "home by midnight", but in bed at quarter to three.
- the-photo / 2 / posted the truth: story "dead", then the stand waves it and mum posts the photo you posted.
- her-shop / cs-seen / after the opening: shutter half up, sign wrapped. Schedule before.
- curfew / 1d / didn't cover: "who covered for him… you're the one". Gate.
- match-ball / 1d, 2 / given + visit: "Yours" is in his shed; after visiting, he says "After you retire".
- cup-final-boot / 2 / never tried it: ending "with your score under it".
- advert / 1d / feet only: lads "learnt the line". Gate.
- fake-you / 1d / already repaid: grandad wants his £200. Ending says you never knew; he told you.
- the-coin / 1d, ending / wrote back: season ticket gone "for life", then he's in the family stand. Lawyer path or later reply: "You didn't read his letter".
- mates-tickets / 1d / one ticket: "eight named people, banned". Eight path: "Gaz behaved", then "It was Gaz".
- karting / 2 / watched or lost: barrier photo that never happened.
- grass / cs-seen / busy: you walk the pitch, then "You still haven't been".
- signing-session / ending / caught her after: "you stopped signing". You didn't.
- delay / 2 / sandwiches: "learned your tell", but no cards were played.
- season-two / 2 / rules: hairdresser's filmed, then "bingo twice" instead.
- highlighter / signed-alone: Dad says "well done", then "found out from the club's website".

**3) SOFT**
- dads-notes: "proud" ending after "Good game".
- penalty-taker: looking or not changes ending.
- referees-son: "a month later" overlaps box scene.
- pigeons: reading or driving decides survival.
- the-referee: "Watch the replay" counts as sorry.
- cafe-van: "Six weeks' wages" costs two.
- gym-board: he left, "still points at it".
- fans-forum: snapping back becomes "club's answer".
- reunion: "didn't go", but you played.
- after-casino: "eleventh ten" after a full season.

**4) UNFAIR / EMPTY CHOICES**
- the-referee: the peace meeting changes one line; still "marked man".
- loan-abroad: every answer means you stay.
- lantern: giving her the dressing room never touches the ending.
- tablets: confessing early, then giving a sample, earns the full scandal.
- tablets: clean players who made the mate confess get "nothing to tell".
- pigeons: alive or dead turns on reading the text or driving round.
- kids-team: buying the kit can't save them.
- penalty-taker 1 and the-photo 1: replies change nothing later, or lead to the same line.
- season-two: not watching costs you money for nothing.
- on-commentary: "My mum wants a word" counts as asking for advice.
- new-signing: promise or refuse, same room.

**5) SCORES (my judgement, average /5)**
Hook 3.9, stakes 2.4, choice 2.6, payoff 3.5.

Best:
- the-watch: a real dilemma with a cost.
- the-coin: letter or court; no clean answer.
- kit-mans-job: your league position decides his job.
- dads-notes: small, true; the notebooks land.
- after-the-casino: refusing can be kinder.

Weakest:
- karting: no stakes.
- advert: nothing at risk.
- cup-final-boot: the first scene barely matters.
- match-ball: every option is nice.
- gym-board: one minigame, no decision.
- her-shop: go or be mean.
- grass-at-the-rec: go or don't.
- season-two: your mum's story, not yours.

Filler: 11 "-cs-seen" scenes plus the kit man's January scene have one button, "Carry on", and decide nothing. At least three are HARD errors above. Cutting them is the cheapest win.

**6) PATTERNS**
1. "A season on" epilogue: 38 of 47. Usually he reappears, quotes you, and two buttons give the same ending.
2. Gentle old man with a keepsake (stub, tin, tea towel, rose, clay, chess, clock hand, boot, ball, gloves): about 15.
3. Kind option simply best: about 30. Few kind acts cost anything.
4. Football told, not used: about 12 stories invent your goals, penalties or wins. Only kit-mans-job is really driven by results; about 6 others just need a goal or rating.
5. Photos as payoff: the word is in 22 stories, 98 uses. "For a long time": 14 stories.
6. Same sentence shape: a deadpan list, then a short twist ("He irons your pants without asking"). In nearly every story, so tense scenes sound as cosy as funny ones. "You let it go, and get on with your day" is pasted into 4.

---

## Part 6

**1) COUNTS.** 46 stories read in full. HARD contradiction: 30. SOFT only: 9. Clean: 7 (old-club-room, team-sheet-poem, national-armband, grandsons-trial, envelope-inquiry, birthday-card, bad-car).
Traced on paper, not played. The season-end counts in golden-boot, bus and road-back are fine: their trigger is season-end, which the dump hides.

**2) HARD** (id / beat / path → fix)
- golden-boot / gb-6 / refused the bet: a tenner is still paid or framed → add no-bet lines.
- ten-minutes:
  - fix-3 / you gave the ball away, or missed honestly: "You scored" → split by result.
  - fix-4 / honest miss, told the truth: six-month ban → require deal=yes.
  - fix-5 / banned, lied or missed: "You scored it, and you told the truth" → new endings.
- dark-week:
  - dwk-4 / walked past, then "talk": "Thanks for knocking" → gate it.
  - cs-seen can play after he is signed off → put before dwk-2.
- bus / bus-6 / told him to cancel: bus is there anyway → read keep=='no'.
- nemesis / nem-5: "five seasons" after one or two → "since that day".
- road-back:
  - rb-5 / fast + skipped pool, then asked for another week: "you said you were ready" → require back=='yes'.
  - rb-6: "in your writing" when she wrote it → split.
- pile-on:
  - pon-3b has no `after`, so it can open before pon-3 → make it scheduled-only.
  - pon-4 / read them all + posted nothing: "never did turn the app back on" → require phone off.
- hill-run:
  - hr-2 / never promised: "like you said" → gate.
  - hr-4 / made him stand: ending says he "took your seat" → new ending.
- centre-spot:
  - spot-2 / "Let it go" or "can't Saturday": tea happens anyway → require yes.
  - spot-4 / one spade + "Let me dig": "turf and all" → bucket ending.
- stowaway:
  - stw-3 / nod or "proud" routes: "never heard from her again" while she stands in the kit room → rewrite ending.
  - stw-3 / three-season ban: can be in the away end after two → lengthen the gap.
- aria / ar-4 / refused (ZERO), then sang: "SIX. Up two". Took lessons, then left: "You never sang for him" → split both.
- unknown-number / txt-2, txt-3 / went to the gaffer late: "never heard from your club" → handle mid=='late'.
- your-first-coach:
  - yfc-4 / whistle in drawer: ending hangs it on your peg. Whistle sent back: you still "bring the whistle". Never waved: "the way he did in the stand" → gate each.
  - cs-seen can play after he posted you the whistle → tie to yfc-2.
- his-old-club / occ-2, occ-3 / slid once: "You kept your word", "You never went to their end" → track both games.
- new-boots / bts-1d: sponsor is "she", then "He goes pale". Painted-boots path still has a bleeding heel → fix pronoun, gate.
- two-old-men / tom-2 / separate tables + slip out: they sit together → split.
- fiver:
  - "Give him it yourself": you still show it and hand it over → gate.
  - fv-2 can follow the handover → require unpaid.
  - Paid, or no derby yet: ends "You spent" it → gate.
- your-grandad / cs-seen / said busy: "You sit with him anyway", yet ending says you never went → gate.
- armband / arm-3 / called heads, then put it on: "captain for one cup game" → new ending.
- statue / cs-seen: plinth empty after the unveiling → delete or move earlier.
- scarf-man / 1d-deep, cs-seen / had the word: he's gone and his pram is in a skip, yet he's still selling → require stayed.
- own-goal / 1d-deep / went straight in: "you came over", and she has the shirt. Shirt path: ending says you wrote → split.
- players-player / ppy-2 / plain thanks: "gave the speech about the lad" → gate.
- ball-girl:
  - bbo-2 / kind word only: "got your boots on" → gate.
  - School visit after the tunnel: "never knew what happened to her" → gate.
- shirt-swap / shs-2 / refused, then held his hand: "wore your shirt" → new ending.
- first-wage / fwg-2 / boiler or saved: a watch you never bought → gate.
- reporters-patch / rpt-2 / anonymous tip + "Read it to me": "on the record" → use the-tip.
- golf-day / glf-2 / you won: "You let the boss win" → add a won ending.
- sons-team / sst-2 / said no: "You talked to" the side. Told him the truth: "story of the lie" → split.
- reporters-book / rbk-2 / "Write about the lads": readers hold "your chapter" → gate.

**3) SOFT**
- collapse: team-mate always twenty-six; box count shifts his fate.
- your-number: "when you go", but you're still there.
- long-read: laid off, yet retiring from the depot.
- kit-row: sponsor changes with which line you click.
- ball-in-the-loft: ball binned though never brought down.
- food-bank: stacked tins, ending says only cheques.
- superfan: "seen it once", after seeing it repeatedly.
- lost-medal: "still looking" while holding it.
- ref-remembers: same memory printed twice in rrm-1.

**4) UNFAIR OR EMPTY CHOICES**
- grandsons-trial: the boy's contract depends on whether you chatted.
- armband: heads or tails decides the cup tie.
- nemesis: finale is a coin flip; press and tunnel choices only change lines.
- road-back: one skipped Christmas swim plus an early line means re-injury.
- new-boots: saying nothing makes you a cheat; owning up never saves the deal.
- collapse: ring or text decides whether he coaches or moves away.
- two-old-men: only the seating matters; the dinner is empty.
- lost-medal: one joke can lose the medal.
- your-number: "There's time" quietly breaks the promise (fair, but no warning).
- ref-remembers: last click alone decides.
- poem: sheet choice and all three "lines" change nothing.
- birthday-card: first answer barely matters.
- Most `-deep` beats (statue, scarf, medal, own goal, ball girl, ref) pay off in one line at most.
- Filler: nearly all `-cs-seen` beats and gb-cs-board (one button, nothing learnt).

**5) SCORES** (my judgement, out of 5): hook 3.6, stakes 2.4, choice 2.7, payoff 3.1.

Best five:
- kit-row: real cost with the chairman against the fans, in one clear image.
- your-number: giving up your place hurts; a forgotten errand breaks a promise.
- long-read: honesty costs your dad something; three defensible answers.
- ten-minutes: strongest hook and stakes here, once its logic is fixed.
- collapse: frightening opening, earned legacy.

Weakest eight:
- ref-remembers: nothing at stake, no consequence.
- golf-day: a joke with no decision.
- ball-girl: obvious kind option.
- own-goal: same story as ball-girl, and broken.
- sons-team: relies on an older story; nothing to lose.
- statue: one good joke ("postman"), no player story.
- grandsons-trial: you watch; arbitrary result.
- shirt-swap: thin, silent payoff.

**6) PATTERNS** (word counts from the text; story counts are estimates)
1. "A season on" opener: 42 uses. Almost every story is ask, small follow-up, one-year coda, so the shape is predictable.
2. Object as payoff (framed, on a peg, in a drawer, on a wall): about 25 stories. "Drawer" 22, "photo" 112.
3. The kind option is simply best: about 25 stories. Kindness gives fans or team, coldness gives a sad line. Rare exceptions: kit-row, reporters-patch, stowaway.
4. Gruff old man hiding his feelings (legend, coach, kit man, groundsman): about 14 stories, often the same "doesn't say anything" beat.
5. Same comic rhythm: flat statement, short undercut ("It wasn't." "He's right."), plus "like he's/you've…" similes (about 29). Funny alone, samey in bulk; most characters share the voice.
6. Football is scenery: only about 8 stories turn on form, fitness or place in the side. About 12 invent goals, misses or results the real match may contradict (old-club, armband, pile-on, own-goal, nemesis).

Also: two stories are titled "The armband" and two "The shirt".

**Biggest single fix:** gate the `-deep` and `-cs-seen` beats, and give each ending text its own condition. That clears most of the HARD list.

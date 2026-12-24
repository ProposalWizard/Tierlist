# Story systems research, and the plan for our spine (28 Nov 2026)

Plan only. No game code changed. Written for Harry (not a coder).
Each claim says how I know it:

- **[sourced]** = I read it in the source linked at the end.
- **[snippet]** = it came from a search summary only; I could not open the page.
- **[seen]** = I read it in our repo.
- **[inference]** = my own judgement. Check it before you build on it.

Two honest warnings first:

1. **The "fake club" moment is not quite what we remembered.** See part 1, section 3. It is a fake *offer*, not a fake club, and the sources disagree about which game it is in.
2. **Our stories are still switched off in real careers** (`LIFE_IN_CAREER = false`, [seen]). Nobody has played any of this on a phone. Everything below is design, not something I tested.

---

## 0. The short version

1. **Three big lessons from the research.**
   1. Players love a game that *says out loud* that a choice mattered (Until Dawn's butterfly, Telltale's "will remember that") even when most choices change little. The feeling matters more than the branching.
   2. Both games keep a **fixed spine** (the "bottleneck") and let the player's choices change *who lives, who trusts you and how scenes feel*. Telltale's own team warned about branching too much.
   3. A twist lands only if it was **planted early**. Until Dawn's totems give a glimpse in advance. The Walking Dead built Clementine first and planned Lee's ending before writing anything.
2. **What we already have is a good base** (part 2): people with feelings and memories, promises, a "ended(...)" chain system, 8 story shapes, rarity tiers, cut scenes, 3D talks.
3. **What we lack** (part 2): one career-long story, a record of the *big* choices, a moment that tells the player "this will be remembered", early clues that pay off, and choice statistics from other players.
4. **The system to borrow** (part 3, section 1): a small "Spine Ledger" in the save, under 0.4 KB.
5. **Three spine options** (part 3, section 2). My pick: **A, "The Wrong Boy"**.
6. **15 standout moments** (part 3, section 3), including a car accident that can be avoided.
7. **Voice acting** (part 3, section 4): 6 voiced spine people, about 700 lines, recorded by hand on phones. No paid voice service.

---

# PART 1 — THE RESEARCH (about a third)

## 1. Until Dawn (Supermassive Games, 2015)

1. **The Butterfly Effect.** A butterfly icon pops up on screen when a choice has changed the story. The producer said the aim was to tell the player a decision "did actually make a massive difference". [sourced: Sixth Axis; wccftech]
2. **It does not show everything.** The producer said tracking every choice "wouldn't fit it on screen". The butterfly is for big decisions. Small ones matter too, and "players may learn why much later". [sourced: Sixth Axis]
3. **How many.** 22 butterfly events decide the fates of the 8 teenagers, giving "hundreds" of ways the night can end. Any of the eight can die, and the story adapts. [sourced: PlayStation trophy guide; Wikipedia]
   - **Real endings versus perceived.** The *story* is the same night on the same mountain with the same villain beats. What changes is who is alive to stand in the last scene. That is why "hundreds of endings" is true as a count of who lives, and false as a count of different stories. [inference from the above]
4. **Totems.** 30 totems of five kinds (Death, Danger, Loss, Guidance, Fortune). You look into a butterfly-shaped hole and see a glimpse of a *possible* future event, so you can avoid it or walk into it. [snippet: Until Dawn wiki] The glimpse is the planted clue.
5. **Hiding the structure.** A strict auto-save stops you reloading, so a bad outcome stays bad. Psychiatrist Dr Hill interrupts the ten chapters to talk about your fears and choices, which also makes the game *feel* like it is watching you. [sourced: Wikipedia; wccftech]
6. **Tracked behind the butterfly.** Character relationships and traits also change with your choices. [snippet: wccftech] I found no source for exactly how. I know from playing it that who trusts whom changes scenes, but treat that as [inference].
7. **Pacing the horror.** The team started with the slasher-film feel, took a camera style from *Heavy Rain* and early *Resident Evil*, and measured scares by galvanic skin response (sweat) on playtesters. [sourced: Wikipedia]
8. **Why it went viral.**
   - YouTube named it the top game of August 2015, helped by PewDiePie and Markiplier. [snippet: MCV / Push Square]
   - "Everyone can die" gives people something to argue about: "who did you lose?". That is [inference].
   - Sony called it a "sleeper hit" with little marketing. [sourced: Wikipedia]
   - Critics also said some early choices were meaningless and the tone was uneven. [sourced: Wikipedia]

## 2. Telltale's The Walking Dead (Season 1, 2012, and after)

1. **Shape of the story.** Telltale games funnel the player back to one baseline every couple of episodes, branch, then funnel again. [snippet: PC Gamer] In Season 1 only one episode (episode 2) splits into two real paths. [snippet: Den of Geek]
2. **What the choices really change.** The strongest argument is that the choices are not about plot but about *characterisation and theme*: who you are to the others. [snippet: PC Gamer] The critics agree the plot rarely moves: Shaun dies whatever you do, Ben's death is only delayed, Sarah's death in season 2 cannot be avoided. [sourced: Game Informer]
3. **"Clementine will remember that."** It became the game's slogan. Critics tested it and found it often did not change much later. [snippet: Den of Geek; sourced: Game Informer] Players loved the game anyway, because the *moment* of being told felt like a real weight.
4. **Designer intent.** Bruner's postmortem: hard choices, little time to decide, lasting fallout, no simple good-versus-evil. Slighting a person is often more interesting than betraying them. Choices are tracked in detail and handed to designers to write content from. [sourced: Game Developer postmortem]
5. **The team's warning about branching.** GDC 2013 panel was headlined "the dangers of branching a story too much". Vanaman: "We can't build a system that locks you in to your choice." [snippet: PC Gamer; Game Informer news] The early draft of episode 2 gave players control of most major plot beats "at the expense of building context". [snippet: search summary of GDC talk]
6. **Doug versus Carley.** Telltale data showed only about 25% saved Doug and about 75% saved Carley, because the game never let you get to know Doug. [snippet: MTV/Game Informer] Lesson: players save the person they *know*. Build the bond first.
7. **Carrying choices across seasons.** Bruner said season 2 would load data from your season 1 and 400 Days saves, and "wouldn't be doing that if those decisions didn't matter". [snippet: GamesRadar]
8. **The timer.** Decisions run on a clock; no answer is an answer (the "silence" option). The CEO said the timer started with Jurassic Park. [snippet: GamesRadar search summary] I did not find a source for the exact silence-option design; the game itself has it [inference from play].
9. **The percentage screen at the end of each episode.** I know the game shows what percentage of players chose each option. I could not find a source on the design reason. [inference] It turns a private choice into a shared one, which is good for talking about it.
10. **Why the ending lands.** Clementine "was literally the first idea" and Lee's death was planned from the start, before a line was written. Lee is a stranger who becomes her guardian, so the player *builds* the bond rather than being handed it. [sourced: Game Informer "Creating Clementine" summary; snippet: search results]
11. **The known criticism: "illusion of choice".** Season 2's multiple endings felt like they ignored earlier choices. [sourced: Game Informer] Grantland blamed the *quality* of the choices more than the lack of them. [snippet]

## 3. FIFA's The Journey (Alex Hunter, FIFA 17 to 19)

1. **The shape.** *The Journey* (FIFA 17) was the first story mode; Alex Hunter is a 17-year-old from Clapham, grandson of an England legend, agent Michael Taylor, friend-turned-rival Gareth Walker, ending in an FA Cup final against Gareth's club. [snippet: mein-mmo recap]
2. **The betrayal moment.** In *Hunter Returns* (FIFA 18), agent Taylor tells Alex that Real Madrid want him. Alex asks to leave, the board demands a transfer request, fans boo him, then it comes out that **Real Madrid were never interested** and the deal was not real. You can fire the agent or keep him. [snippet: mein-mmo; Upcomer; EA]
   - **Correction to the brief:** it is a fake *interest from a real club*, not a fake club. [snippet]
   - **The sources disagree.** Upcomer ties the fraud to the FIFA 19 story. EA, Wikipedia-based summaries and mein-mmo place it in FIFA 18. One summary says Taylor was himself misled; another says he admits he wanted it to boost his own name as an agent. I could not open a primary source to settle it.
   - Why it worked [inference]: the player has *already acted* on the lie (asked to leave), so the betrayal costs something real and has a visible aftermath (fans, club, dropped from the team).
3. **Personality meter.** I could not verify a fiery / cool / balanced meter. I found no source for it. Treat that as unconfirmed. What I did find: EA's producer said FIFA 18 would have "genuine branching" where form and off-pitch decisions shape key moments, and the article itself notes FIFA 17's choices were mostly superficial because the core story stayed the same. [sourced: Engadget]
4. **Why it worked for football fans** [inference]: the stakes are ones we already feel (a move, a rival, a dad, an agent), the club you pick changes the targets, and the story sits next to the match instead of replacing it.

## 4. Two more, kept short

1. **Detroit: Become Human** shows a **flowchart at the end of each scene**: your path, the branches you did not take, how many there were. People then go back and try the others. [snippet: Alphr; Push Square]
2. **Life is Strange (choice statistics) and Mass Effect (choices carried across games):** I did not find sources in this pass. From general knowledge [inference], both do what Telltale does: a visible "this will matter" cue, and one saved record of the big choices read by the next chapter. Not researched further.

---

# PART 2 — WHAT KNOWITBALL HAS TODAY (about a sixth)

Sources: `lib/star/life/README.md`, `docs/plans/STORY_WORLD_PLAN.md`, `STORY_PRESENTATION_REVIEW.md`, `PEOPLE_AND_MEMORY_PLAN.md`, `STORY_BOOK_MAP.md`, and the stories `hundred-balls`, `the-stopped-watch`, `the-wages`. Note: the story world plan, the presentation review, the stopped watch and the wages are on branch `origin/Harry`, not on this worktree's branch. I read them there. [seen]

## 5. What matches the games above

| What the games do | What we already have [seen] |
|---|---|
| Relationships that remember you | Every person has **bond, respect, grudge** (0-100) and up to **6 memories**, with a strength that fades (1 = a season, 2 = three seasons, 3 = for good). Cap of 60 people. |
| "X will remember that" | A story outcome can `remember` a tag on a person. Their later lines can read it. **Nothing tells the player.** |
| Promises | Stories make promises (`p-tea`: "go up to the lounge for tea"). Kept or broken each writes feelings and a strength-3 memory. |
| Snubs | A "no" or a broken promise adds a `turned-me-down` memory; the second time the person says so out loud. |
| Branch and bottleneck | Stories have a main line of numbered beats and several **endings**. Finished stories pack into about 12 bytes. |
| Choices feeding later stories | `ended(arc-x:ending)` makes a story wait on how another one ended. The ending stays in the save for good (`life.fin`). The same role is the same person. 27 follow-on stories exist. |
| Planned scrapbook of your deeds | Planned (`life.sb`, 48 lines, `book('tag')`, `since('tag')`). Not built yet. |
| Rare and common content | Five tiers: common to legendary (about 1 career in 40). An average career meets about 63 of 216 stories. |
| Different ways in | 8 story **shapes**: after-match, phone (let it ring and it is gone or comes back worse), mid-scene, slow-burn, earned, sequel, big-day, walk-up. |
| Timer-like "no answer is an answer" | Phone stories: `"ignored": "gone"` or `"back-worse"`. |
| Every ending matters | A check fails any ending that changes nothing. |
| Cut scenes, 3D talks, 3D phone | Built and growing (775 cut-scene moments, 641 of 839 scenes in a real game area). Only the manager's office is a fully live 3D talk today. |
| Voice | Recorded clips matched to on-screen words by exact text. Only Den (kit man) and the gaffer have clips. |

## 6. What we lack

1. **One story that runs the whole career.** Today the 216 stories are separate. Chains reach three stories deep at most.
2. **A record of the BIG choices that the player can see.** The save keeps endings and the scrapbook is planned, but nothing says "this was one of the twelve things that made your career".
3. **A "this will be remembered" moment on screen.**
4. **Early clues that pay off later** (our totems).
5. **A way to see what other players chose.** No choice statistics exist.
6. **Fixed, voiced characters across a whole career.** People come from pools (4 kit men, etc.). The voice only plays when the voiced man is the one picked. A spine needs one fixed person per part.
7. **Twists.** The book has warm, small stories. I found no betrayal, scam, accident or hidden-identity reveal in the three stories I read, and I did not read all 260.

---

# PART 3 — THE PLAN FOR US (the larger part)

## 1. The system to borrow: the Spine Ledger

Everything here sits **on top of** the existing engine. It adds a few new things and reuses the rest. Size: **under 0.4 KB** in the save. The life block is 15 KB of a 50 KB limit today. [seen: Story book map]

### 1a. The six parts

1. **The Pivots (our butterfly).**
   - A *pivot* is a choice or outcome a story marks as one of the big ones. A career should meet **12 to 20**, never more.
   - Saved as a short list: pivot id (1 byte) + option taken (1 byte) + season (1 byte). 40 slots at most = **120 bytes**. Never trimmed (the scrapbook trims at 48; pivots must not fall off).
   - The story file marks it: `"pivot": "wrong-boy-told"`. The checker fails a pivot id nobody reads.
   - **Show it, rarely.** A small butterfly-style mark and the line "This will be remembered." only on pivots. About one a season. If it appears all the time it means nothing (the Sixth Axis point).

2. **Named echoes: "X will remember that" that is TRUE.**
   - When a pivot involves a person, the mark says who: "Marsh will remember that."
   - **Rule: the promise must be kept.** Every echo must be read by at least one later beat. The checker fails an echo that nobody reads. (Telltale's slogan was criticised for this.)

3. **Three hidden character meters** (like a personality meter, but ours; 3 bytes).
   - **Heart** (team, family, others), **Hunger** (self, winning, money), **Honesty** (truth versus the easy line).
   - Pivot options nudge them. Plain football words on screen at retirement: "You were a Heart-and-Honesty man."
   - They never block anything. They colour **how people speak to you** and **which ending is offered**.
   - Not shown live (hidden structure, like Until Dawn).

4. **Plants and payoffs (our totems).**
   - Any side story can plant a **clue** with `"plant": "marsh-lies"`. 16 clue slots = **2 bytes**.
   - The spine reads *how many* you found. Few clues: the twist hits you cold. Many: you saw it coming and get an early option to act (the Until Dawn totem glimpse).
   - A **glimpse** is a short 3D or phone beat: an old voicemail, a photograph on a wall, a name on a form.

5. **Spine people with phases.**
   - 6 fixed people (not from a pool). Each has a **phase** number (0 to 6), 1 byte each. Side stories that cast that role move the phase on **by their own ending**, so a small story about the agent buying you lunch still moves the agent's arc.
   - Reuses bond, respect, grudge and the 6 memories. Adds only the phase.
   - A person's arc across many stories is simply: phase + pivots + memories.

6. **Choice statistics (optional, needs your yes).**
   - After a pivot, one line: "61% of players told him." Anonymous counts per pivot option, stored in one Supabase table (new migration; see the Pending Migrations rules in CLAUDE.md, so **do not run without Harry's yes**).
   - Needs the pivot ids to be fixed forever (same rule as story ids: never rename).
   - **Why it matters for viral reach** [inference]: players compare. Telltale's percentages and Until Dawn's "who did you lose" do the same job.

### 1b. Bottlenecks: keeping it buildable

1. The spine has about **20 fixed pillars**, each at a set age window using the existing `stage` and `when` words (first seasons, breaking through, established, peak, veteran, last seasons).
2. A pillar **always happens**. Its *flavour* is chosen from the Ledger. Aim for **2 to 4 flavours** per pillar, the same scene with different people, lines and outcomes. That is about 60 scenes, not 20 to the power of 20.
3. Each act ends in a **bottleneck**: all careers meet again at one scene, carrying their different ledgers. (Branch and bottleneck, as in Telltale.)
4. **Real endings versus felt endings.** 5 final endings (part 3, section 2) built from the ledger, plus the "who is in the last scene" variation from Until Dawn: the last scene always has *some* people, and which ones depends on bonds. That gives hundreds of felt combinations for the cost of 5 endings and 8 cameos.
5. **Rule: the player must always be able to see the cause.** Telltale lost trust where choices seemed ignored. Every flavour must change at least one **visible** thing: a line, a person present or missing, a bar, an item.

### 1c. How side stories feed the spine

1. **A side story may carry a tag:** `"feeds": ["spine:agent+1"]` or a plant, or a meter nudge. Every tag must be read by a pillar. The checker fails an orphan.
2. **Only about 40 of the ~260 stories** should feed the spine. The rest stay as they are. A career meets about 63 stories, so about 10 to 14 feeders per career.
3. Existing stories that can be retagged without a rewrite (check each before doing it):
   - `hundred-balls` (Den, loyalty) feeds **Heart**.
   - `the-stopped-watch` and `legends-boots` feed the legend's thread.
   - `the-wages` (who owns the club) can carry the "quiet owner" reveal (moment 10 below).
   - `the-first-wage`, `the-envelope`-type money stories feed **Hunger** and the agent's thread.

### 1d. What gets built, in order (small steps)

| Step | What | Size [inference] |
|---|---|---|
| S1 | The Ledger in the save (pivots, meters, plants, phases) and the checker rules | about 1 day |
| S2 | The "remembered" mark on screen and the Your Path page (a Detroit-style map shown after the season and at retirement) | about 1 day |
| S3 | Fixed spine people and their voiced slots | about 1 day |
| S4 | Spine pillars act by act, 3 pillars per day of writing and wiring | weeks of writing |
| S5 | Choice statistics (only with Harry's yes) | about 1 day |
| S6 | Turn the living world on for the team to play it (the `LIFE_IN_CAREER` switch) | decision for Harry |

## 2. The overarching storyline: three options

All three use **invented people only**. All use the same 7-act frame:

| Act | Ages | What the player feels |
|---|---|---|
| 1. The Find | 16-18 | Someone picks you. A promise is made. |
| 2. The Rise | 18-21 | It works. You owe people. |
| 3. The Price | 22-25 | The first cost shows. A first clue. |
| 4. The Break | 26-28 | The big twist. Nothing is quite what you thought. |
| 5. The Reckoning | 29-31 | You choose what to do with the truth. |
| 6. The Long Way | 32-35 | The consequences play out. |
| 7. The Last Day | 36-37 | One scene brings everyone back. |

The pillars sit in the existing windows, so a career that never reaches 30 still gets acts 1 to 4 and a quiet ending (see section 2 rules below).

### Option A — "THE WRONG BOY" (my pick)

**About:** The scout who found you came for someone else. A mix-up put you in the room.

- **People (6):** **Edwin Marsh** (scout who becomes your agent; kind, anxious, hides it), **Jonah Pike** (your best mate from the park team, the boy Marsh really came to see), **Ruth** (your mum), **Gaffer Pryce** (first manager, a fixed person, not from the pool), **Dessa Okafor** (the reporter who digs), **the quiet owner** (see moment 10).
- **Acts:**
  1. **The Find.** Marsh arrives on a wet Sunday with a clipboard, a shirt number and a mistake. You get the trial; Jonah gets a lift home.
  2. **The Rise.** Marsh is always there. Jonah is on a lower rung and proud of you. You are asked to look after him.
  3. **The Price.** Jonah's career stalls. You can help him, ignore him, or pull strings. A first clue: an old trial sheet with the wrong name.
  4. **The Break (about 27).** Dessa finds the sheet. The truth: Marsh hid a mix-up for ten years and has been paying Jonah's family quietly out of his own pocket.
  5. **The Reckoning.** You decide what to do with it: tell, bury, confront, share.
  6. **The Long Way.** Jonah reappears as a coach, a rival manager, or someone who left football.
  7. **The Last Day.** One scene on your last matchday. Who is in the stand depends on the ledger.
- **Endings (5):** **The Repair** (you gave Jonah what you could), **The Clean Slate** (you told it all in public and paid for it), **The Crown** (kept quiet, won everything, felt hollow), **The Handover** (you stepped aside so Jonah's name finally went on something), **The Fall** (Dessa printed it; the career burned).
- **Why it fits football** [inference]: it is about luck, who gets picked, and who does not. Every fan knows a boy who should have made it.

### Option B — "THE NAME ON THE SHIRT" (the family secret)

**About:** Your dad's old career ended without explanation. Everyone is kind about it. The explanation arrives when you are strong enough to be hurt by it.

- **People (6):** **Tony Reardon** (dad), **Ruth** (mum, who knows), **Lyle Brannock** (a club chairman who sponsors you; the man behind it), **Dessa Okafor** (reporter), **Gaffer Pryce**, **Kit** (your younger brother, who looks up to you).
- **Truth:** Dad took money to lose one match at an invented lower-league club when you were two. Brannock arranged it. Dad has paid for it every day since. Brannock backs you out of guilt, or control, and you never knew which.
- **Acts:** the find (dad coaches you), the rise (Brannock's money), the price (Kit gets a trial; Brannock's favour grows), the break (Dessa's tape), the reckoning (expose, forgive, or take the money), the long way (Kit's choice), the last day.
- **Endings (5):** **Exposed** (the truth is public, dad is cleared of nothing), **Quietly Paid** (you took the deal), **Clean Hands** (you walked from Brannock and lost the money), **Kit's Turn** (you trusted Kit with the truth), **Dad's Match** (a charity match at the old club, the one he never played).
- **Care:** match-fixing is a real subject in football. It stays invented and small, no real case, no real club.

### Option C — "THE RELAY" (a warm one, fewer villains)

**About:** Someone older hands you a thing (a boot, a watch, a drill, a place at the table). You carry it, nearly drop it, and have to decide who to hand it to.

- **People (5):** **Walter "Wally" Birch** (the club's retired legend), **Den-type kit man** (an existing pool role, kept), **Pip** (the 15-year-old who reminds you of yourself), **Ruth** (mum), **Gaffer Pryce**.
- **Twist (act 4):** Wally has been giving *everyone* the same thing for years. You were not chosen. You were the one who stayed.
- **The car accident (moment 2)** sits in act 5 and hits Pip's path.
- **Endings (4):** **The Handover** (Pip gets it), **The Closed Hand** (you keep it), **The Empty Chair** (you let it go), **The Bag Moves On** (the old line from `hundred-balls`: it goes to someone you never met).
- **Why:** it builds on `hundred-balls`, `legends-boots`, `the-stopped-watch`, and `the-wages`, so most of the content already exists. Safest to build. Fewest shocks.

### My recommendation

**Build A.** It has the strongest hook ("you were the wrong boy"), a cheap cast of 6, a real twist, and a clean mirror: two paths from one mistake. It can carry **Option C's warmth** (the kit man, the legend and the kid stay as colour) and can borrow **B's** hidden-money idea as a side story. **B** is the strongest second game. **C** is the safest if the team wants a smaller first version.

### Rules for any option

1. **Short careers still work.** If a career ends at 28 or never reaches act 5, the spine closes by a quiet **short ending** (written as part of act 4), not a hole.
2. **Players who ignore the spine** still get it: Marsh *comes to find you*, as `walk-up` and `phone` shapes already do.
3. **The spine cannot be skipped by money or a transfer.** People are fixed to the career, not the club (the same rule that lets the old kit man ring you after a move).

## 3. Fifteen standout moments

Each: **setup**, **the moment**, **what it changes**, **how earlier choices change it**, **how it is shown**. The "Option" column says which spine it belongs to.

> **Care.** Moments 2 and 12 touch on loss. They are about *people*, never graphic, never from a real event. Cause is not shown. A care line (a way out and a soft cut) is part of the scene, and the **severity can be set by earlier kindness** (see 2).

### The five best (full detail)

**1. The Club That Never Was (scam; our answer to the fake offer). Option: any**
- **Setup.** In act 3, a pal-from-the-park (or an agent) shows you a glossy "academy" in a country with a sun symbol. An invented club, "Real Vitoria del Sol" (not a real place). A render of a stadium with your name on a stand. You are offered a "president" role for money from your Investments.
- **Moment.** The 3D phone: the club's page is gone. A reporter's text: "There is no club." The money, and your name on the posters, are in a shell company.
- **Changes.** You lose money (the existing Investments), your Honesty meter is tested by what you tell the press, and Marsh or the pal is exposed as knowing, or as fooled too.
- **Earlier choices.** If you asked questions in act 2 (plant `club-forms`), the scam is flagged as a warning on the phone before you sign. If you did not, you sign. If Marsh's bond is high he tells you the truth *before* the press does.
- **Shown.** 3D phone for the offer; a cut scene in an empty "training ground" with a hired minibus; a phone call after.
- *How it differs from Alex Hunter* [inference]: it is a fake **club** and fake **role**, it hits your money, not your place in the squad, and the aftermath is a story the press runs.

**2. The Lift (a car accident). Option: C (centre), any as a side story**
- **Who.** Pip, a young team-mate you mentored (the `kid` role already exists in `hundred-balls`). Never the player's own character.
- **Setup.** Four small beats, from act 3 on, *plant* it: Pip says he drives home tired after double sessions (plant 1); a sleeping-in-the-car text (plant 2); the physio mentions fatigue (plant 3); the manager sets a late kick-off (plant 4).
- **Moment.** A phone beat at 11 pm after a night match: "can you give me a lift?" (phone shape, `ignored: gone`). **If you answer and drive him, nothing happens and you get a quiet scene.** If you do not answer or tell him to get a taxi, the next scene is a hospital corridor. We never show the crash. We cut straight to a corridor and a phone ringing.
- **What it changes.** Severity depends on the ledger. Low bond: serious injury, season out. High bond: the clue was caught, a lighter outcome. **We do not kill anyone in this moment.** A loss version is only for an *older* figure (moment 12), by natural causes.
- **Avoidable.** Yes, at four points. Each one is quiet and does not announce itself.
- **Shown.** 3D phone (text) then a short cut scene in the corridor. No sound but the room.
- **Pivot.** `the-lift` (answered, told to get a taxi, no answer).

**3. The Wrong Boy (the reveal). Option: A (centre)**
- **Setup.** Plants across acts 1 to 3: a trial sheet with a crossed-out name; Marsh always asking after Jonah; a photograph where Jonah wears your number.
- **Moment.** Act 4, at the club awards night. Dessa slides a folded sheet across the table: the trial list from the day you were found. The name at the top is Jonah's. Marsh reads your face and says one line: "I was going to tell you at the end."
- **Changes.** Everything Marsh did becomes a different thing. Jonah's career becomes your debt. The rest of the game plays differently: some people know, some do not.
- **Earlier choices.** If you found two or more plants, you get a **"You knew"** option (calm). With none, the scene hits hard and the first option is a reflex (anger meter).
- **Shown.** A 3D talk in a hotel function room. The sheet is a 3D prop.

**4. A Letter From Sixteen. Option: any, built into the start**
- **Setup.** At the start the game asks you three plain questions (what do you want, what are you scared of, who do you do it for). Your answers are **typed or picked from a few words** and saved as a tiny code.
- **Moment.** In the last season, the 16-year-old's words are read back to you by a young voice, in the player's own phone, while you sit alone in a car park before the last home game.
- **Changes.** Nothing mechanical. It changes **how the ending feels**. It also shifts which ending lines are offered (the one you promised yourself).
- **Earlier choices.** Pivots and meters decide whether the final line says "you did it" or "you forgot".
- **Shown.** 3D phone voicemail. About 3 lines of audio.
- **Size.** 1 byte (the answers) plus a few words.

**5. The Quiet Owner (the hidden truth about someone close). Option: any (uses `the-wages` chain)**
- **Setup.** The `the-wages` story ends with "you find out who owns the club". Over seasons a quiet man has been in the background: a kit man (a pool person), or the club's volunteer. He asks for nothing.
- **Moment.** At the end of a title run, at a board meeting: the new majority owner is **the kit man you have known for ten years**. He bought the club through a trust, paid wages, and never said.
- **Changes.** Unlocks a late-game talk, a statue and the retiring option; it recolours every old scene with him in it.
- **Earlier choices.** How well you treated him sets what he offers (a job, a seat, or a thank-you and nothing else).
- **Shown.** A board room cut scene; he is in his kit man's coat.

### The other ten

| # | Moment | Type | Setup (short) | The moment | What it changes | Shown |
|---|---|---|---|---|---|---|
| 6 | **The Group Chat** | Betrayal | A private team chat, plants: a team-mate you lent money to, a bad week | A line from the chat is on the back page. Only 6 people were in it. | Trust in the squad; you suspect the wrong person unless you found the plants | 3D phone; a tunnel cut scene |
| 7 | **The Envelope** | Scandal | After a bad run a man offers an "arranged" result | You say no; years later a recording appears of you saying "I'll think about it" | Honesty meter; a court-room-style interview | 3D talk (car), then a TV-studio cut scene |
| 8 | **The Stranger at the Door** | Hidden truth *(nobody expects this)* | At your house a 16-year-old says he is your half-brother (Option B) | He is not lying. He did the trial that your dad could not | A new person to look after, or to turn away | 3D talk at the front door |
| 9 | **The Fake Quote** | Scandal | A fake interview with your name on it goes round | It is a clip made by a fan site; you can answer it or let it burn | Press tone for a season; Dessa's trust | 3D phone, then a press-room scene |
| 10 | **The Day the Gaffer Left** | Loss without death | Pryce promised you the armband | He is sacked the morning after, on the day you were to be told | New manager (the rival from the park, Option A) | 3D office talk |
| 11 | **The Keeper in the Wrong Kit** | Reveal years later *(nobody expects this)* | A keeper who trained you at 16, never named | In act 6 he is the manager of the team that beats you in the cup final, and he knew your name all along | A "friendly rival" arc | Cut scene, tunnel handshake |
| 12 | **The Seat by the Window** | Loss | The legend (Wally, Option C) sits by the window every match | His seat is empty one Saturday; a note is in your locker | The watch, or the boots, becomes yours | Cut scene, empty seat; quiet. Natural causes, no detail. |
| 13 | **The Tape You Never Heard** | Hidden truth | A voice memo from your dad, left on an old phone | You press play at 33 | A last conversation you did not have | 3D phone, one voice |
| 14 | **The Year Without a Ball** | Twist *(nobody expects this)* | A serious bout of "nothing happens" | The game stops giving you matches for a season by *choice*, to follow Jonah (Option A) | Acts 5 and 6 are the player's own | Cut scenes only, a montage |
| 15 | **The Numbers on the Wall** | Reveal | You see the club museum case with your name | In it, a trial list with a name crossed out in your hand | A different ending for the hidden Jonah thread | 3D museum |

**"Nobody would expect" shortlist:** #8 (the stranger), #11 (the keeper), #14 (the year without a ball).
Moment 4 (the letter) is also unexpected, but it is warm rather than shocking.

### How a pivot is shown (to keep it consistent)

1. Quiet beats use a **3D talk** (two people, one place).
2. Digital betrayals and ambushes use the **3D phone** (text, call, voicemail).
3. The few biggest moments (1, 2, 3, 5, 12) get **a cut scene** from the existing system (`lib/star/cutscene/`). It must be a script on that one system, never a new loop.
4. Moments 2 and 12 end with **a quiet hold** (a held shot, no music), then a soft return to the game. A "talk to someone" note is not needed in the story; the game never shows harm.

## 4. Voice acting

### 4a. Who gets a voice

| Voice | Person | Lines (rough) | Notes |
|---|---|---|---|
| 1 | **Marsh** (scout, agent) | 180 | The heart of Option A. Harry is a good fit if he wants the longest role. |
| 2 | **Jonah** (friend, rival) | 140 | Same actor, **three sessions**: 17, 27, 37. Light voice changes only. |
| 3 | **Ruth** (mum) | 100 | Warm, quick. |
| 4 | **Gaffer Pryce** (manager) | 90 | The existing Yorkshire-style clips are made by a paid voice service. They stay; they are not regenerated here. If you want a human gaffer later, record and replace. |
| 5 | **Dessa** (reporter) | 100 | Sharper, faster. |
| 6 | **The Quiet Owner / Den-type kit man** | 60 | Few lines, big weight. |
| Extras | A young voice for the Letter from Sixteen | 6 | One short session. |
| **Total** | | **about 680** | A line is about 4 to 12 words. About 1 hour of audio in all. |

**The player does not speak.** The player's lines stay as text. (That is what lets us avoid a name in every line; part 4c.)

### 4b. How to record at home

1. **One file per line.** One take per file. Name each file with the **line id** (part 4c).
2. **Kit.** A phone or USB mic. The phone's voice memo app works. Hold the phone 15 cm from the mouth, slightly to the side of the lips to avoid pops.
3. **Room.** A quiet room, door shut, no fan. A wardrobe full of clothes is a good booth. Stop the fridge hum and phone buzz.
4. **Room tone.** Before each session record 10 seconds of silence and save it as `_roomtone.wav`.
5. **Slate.** Say the line number once before you start ("S4-0231"). We trim the slate off later.
6. **Takes.** Three takes of each line. Stop 1 second after the last word. Leave a 1-second gap before the next line.
7. **Acting.** Read the line *before it* out loud first, so you answer it. Do not do a "voice". Speak as you would to someone across a small table. A small smile or frown in the mouth changes the sound; do it.
8. **Same distance, same room, same session.** For one person across one scene, keep it the same, or the cuts will be heard.
9. **Format.** Save as WAV or M4A. We convert to MP3 with free tools (ffmpeg and Audacity).
10. **No filters.** Do not use AI cleaning or beautifying tools. Plain trims only.

### 4c. Writing the lines so they can be recorded

1. **No placeholders in a spoken line.** The engine matches a clip to the on-screen words by **exact text**. A line with `{you.name}` or `{if}` inside it cannot be recorded (the existing tool skips them). So Marsh calls you **"kid"**, Jonah calls you **"mate"**, Ruth calls you **"love"**. The player's name is never spoken.
2. **Short.** 4 to 12 words. A beat of 2 to 4 lines.
3. **No numbers that change** (a score, a club). If a number matters, put it in the on-screen text and keep the voice line general.
4. **Fixed people, not pool people.** The 6 spine people are fixed so the voice always matches the face. Their ids must be added to the pool code as single-person roles, with a voice folder each (the existing `POOL[...].voice` pattern).
5. **A club-neutral way to speak.** The spine must read at any club. Say "the club", "the gaffer", "the ground".
6. **Mood tags.** `warm`, `tired`, `sharp`, `scared`, `flat`. One tag per line in the script.

### 4d. The recording script format

One spreadsheet (a CSV is fine) per actor.

| id | scene | who | line | mood | the line before it | takes done |
|---|---|---|---|---|---|---|
| `sp1-find.talk.say0.q0` | The Find, the clipboard | Marsh | "You. Number nine. Off the bench a second." | warm, quick | (none) | |
| `sp1-find.talk.say1.q0` | The Find, the clipboard | Marsh | "Right. Wrong shirt, but never mind." | covering | Jonah: "That's me, not him." | |

- **Id format.** The same as the existing clips, `beat.node.sayN.qN` and `beat.end.<ending>.N.qN`, so the existing matching tool (`scripts/life/voice-lines.mts`, `lib/star/life/voice.ts`) finds them with no change to its idea.
- **File name.** The id plus the take number: `sp1-find.talk.say0.q0_t2.wav`. The best take is renamed without `_t`.
- **Folder per person.** `public/star/life/voice/<person>/` with a `manifest.json` (id, speaker, text, file, seconds), the same as `hundred-balls`.

### 4e. How it plugs into what exists [seen]

1. **`lib/star/life/voice.ts`** plays recorded clips whose words are on screen. A person's clips play only when he is the person in the story.
2. **`scripts/life/voice-lines.mts`** lists every quoted line with no clip. **It also contains the paid-voice calls** (ElevenLabs, `--make`). **Do not use `--make` for the spine.** What is needed is a small new mode, `--import <folder>`, that reads a folder of human recordings, measures their length (ffprobe, as now) and writes the manifest entries. That is about half a day, and it is a build for later, not now.
3. **`tests/star/lifeVoice.mts`** checks every clip's words are a real line and every line without a placeholder has a clip. It is hard-coded to `hundred-balls` and two voices. It needs to read the spine folders too.
4. **Never regenerate Den's clips** (README rule).
5. **Silent text always works.** A line with no clip just shows as text. So we can ship the spine with a few voices recorded and add the rest.

### 4f. Recording order

1. **The five best moments' lines first** (1, 2, 3, 4, 5): about 120 lines. Record these first because they carry the weight.
2. Then Marsh's acts 1 to 3, then Ruth, then Dessa, then the rest.
3. A first listen with the team before the next batch, so the tone matches.

---

## 5. What I need from you (Harry), short

1. **Pick a spine:** A, B or C. (My pick: A.)
2. **OK to add a "this will be remembered" mark** on screen, about once a season?
3. **OK to build the choice statistics table** in Supabase? (New migration; I will not run it without your yes.)
4. **Fixed spine people:** OK to break the "role, never a name" rule for 6 people only, so their voices match?
5. **Who records which voice?** Even a list of who is willing helps me size the lines.
6. **Switch the living world on for the team to play it?** It is off today.

---

# SOURCES

"[read]" = I opened the page and read it. "[snippet]" = it came from a search result summary; I could not open the page.

**Until Dawn**
1. Wikipedia, *Until Dawn* [read]: https://en.wikipedia.org/wiki/Until_Dawn
2. The Sixth Axis, producer interview [read]: https://www.thesixthaxis.com/2014/12/09/decisions-and-consequence-an-interview-with-until-dawns-producer/
3. wccftech, writer on the Butterfly Effect [snippet]: https://wccftech.com/until-dawn-writer-the-butterly-effect-ridiculously-exciting/
4. PlayStation trophy tips (22 butterfly events) [snippet]: https://www.playstation.com/en-gb/games/until-dawn/until-dawn-trophy-tips/
5. Until Dawn wiki, totems [snippet]: https://until-dawn.fandom.com/wiki/Totems
6. Destructoid, "hundreds of endings and thousands of branches" [snippet; page blocked]: https://www.destructoid.com/until-dawn-has-hundreds-of-endings-and-thousands-of-branches/
7. Push Square, Until Dawn on YouTube [snippet]: https://www.pushsquare.com/news/2015/09/ps4_exclusive_until_dawn_was_hugely_popular_on_youtube_last_month
8. MCV, top YouTube game of August 2015 [snippet]: https://www.mcvuk.com/business-news/until-dawn-was-youtubes-top-august-game/

**Telltale's The Walking Dead**
9. Game Informer, "Why your choices don't matter in Telltale games" [read]: https://www.gameinformer.com/b/features/archive/2015/02/03/why-your-choices-dont-matter-in-telltale-games.aspx
10. Game Developer, postmortem ("no good choice") [read]: https://www.gamedeveloper.com/design/-i-the-walking-dead-i-and-the-art-of-providing-no-good-choice
11. PC Gamer, "Telltale's choices aren't about plot" [snippet; page body not readable]: https://pcgamer.com/telltales-choices-arent-about-plot-but-something-more-significant
12. PC Gamer, GDC 2013, "dangers of branching a story too much" [snippet; body not readable]: https://www.pcgamer.com/the-walking-dead-panel-gdc-2013-clementine
13. GDC Vault, "Saving Doug" talk [snippet]: https://gdcvault.com/play/1017807/Saving-Doug-Empathy-Character-and
14. Game Informer, why fewer people saved Doug [snippet]: https://gameinformer.com/b/news/archive/2013/03/28/telltale-why-fewer-people-saved-doug-in-the-walking-dead.aspx
15. GamesRadar, Season 2 save carry-over [snippet]: https://gamesradar.com/walking-dead-season-2-could-carry-over-saves
16. Game Informer, "Creating Clementine" [snippet]: https://www.gameinformer.com/b/features/archive/2012/12/26/creating-clementine.aspx
17. Den of Geek, "The False Promises of Telltale's Masterpiece" [snippet]: https://www.denofgeek.com/games/the-walking-dead-false-promises-telltale/
18. Grantland, Season 2 and the downside of choice [snippet]: https://grantland.com/hollywood-prospectus/the-walking-dead-telltale-games-clementine-video-games/

**FIFA's The Journey**
19. mein-mmo, Journey 1 and 2 recap [read]: https://mein-mmo.de/en/fifa-19-the-journey-3-the-previous-story-of-alex-hunter-at-a-glance,256079/
20. Engadget, FIFA 18 Journey interview [read]: https://www.engadget.com/2017-08-24-fifa-18-the-journey-alex-hunter-interview.html
21. Upcomer, FIFA 19 Journey (places the fraud in FIFA 19; conflicts with 19) [snippet]: https://upcomer.com/the-journey-fifa-19-story-mode/
22. EA, The Journey recap [snippet only; the page itself opened as an unrelated store page]: https://www.ea.com/games/fifa/news/the-journey-recap
23. Wikipedia, *Alex Hunter (character)* [read; covers FIFA 19 only, did not support the fake-deal claim]: https://en.wikipedia.org/wiki/Alex_Hunter_(character)

**Detroit: Become Human**
24. Push Square, David Cage on branching [snippet]: https://www.pushsquare.com/news/2018/08/david_cage_offers_behind_the_scenes_look_at_detroit_become_humans_complex_branching_narrative
25. Alphr, flowchart per scene [snippet]: https://www.alphr.com/games/1009162/detroit-become-human-preview-interactivity-domestic-abuse

**Our own files** (all [seen]): `CLAUDE.md`, `lib/star/life/README.md` (on `origin/Harry`), `docs/plans/STORY_WORLD_PLAN.md` and `STORY_PRESENTATION_REVIEW.md` (on `origin/Harry`), `docs/plans/PEOPLE_AND_MEMORY_PLAN.md`, `docs/plans/STORY_BOOK_MAP.md`, `lib/star/life/book/arcs/hundred-balls.json`, `the-stopped-watch.json` and `the-wages.json` (the last two on `origin/Harry`), `scripts/life/voice-lines.mts`, `tests/star/lifeVoice.mts`.

**Not researched:** Life is Strange's choice statistics, Mass Effect's cross-game memory, Heavy Rain, Red Dead Redemption 2. The Telltale end-of-episode percentage screen and the "silence" option are from play knowledge, not a source.

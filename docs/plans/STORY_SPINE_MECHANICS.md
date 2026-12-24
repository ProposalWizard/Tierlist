# Story spine: how it can work, and how Until Dawn did it (28 Nov 2026)

For Harry. Research and options only. **No game code changed. No story written.**
Harry owns the creative side (his words, 28 Nov: *"this is something that needs a human touch in
terms of creativity. The storyboard/planning is good but I will have a full say on that"*).
This page gives you mechanics, evidence and choices. Where I show a story example it is short and
marked **example only**.

Every claim carries a tag, so you know how I know it:

| Tag | Meaning |
|---|---|
| **[read]** | I opened the page and read the words myself. |
| **[snippet]** | I only saw a search-result summary, or a page-summary tool paraphrased it. I could not read the page. Treat as a lead, not a fact. |
| **[transcript]** | Words from a video or talk recording. **I have none.** See 1.12. |
| **[seen]** | I read it in our own repo. |
| **[inference]** | My own reasoning. Check it before building on it. |

---

## 0. The short version

1. **How Until Dawn really worked** (part 1). The honest picture is smaller and cleverer than
   "hundreds of endings" sounds.
   1. One fixed story, one night, one mountain. What changes is **who is alive, who trusts whom, and
      how scenes play**. [inference from 1.1 to 1.5]
   2. The studio tracked it with an in-house **node-and-flowchart program**. Story, script, game
      moments and consequences sat in "individual nodes", linked sideways as a network and
      "vertically within a stack". [read: Game Informer]
   3. Writers wrote **every branch as a real script** and read them aloud to each other to check the
      feelings stayed consistent. About **10,000 pages** for a game that plays about nine hours. [read]
   4. They kept it buildable by making many failures **survivable** ("successful failures"), by
      making death **binary**, and by letting branches **come back in**. [read / snippet]
   5. A later Supermassive director put the cost bluntly: control the scope, and make "all roads"
      good. [read]
2. **What this means for us** (part 2). We already have most of the plumbing. The big gaps are small:
   a **priority lane** so a spine beat is never starved by side stories, a **pin** so a spine person is
   never forgotten, and **windows with a floor and a deadline** so fast and slow careers both get the
   whole spine.
3. **Recommended rule for speed** (part 2, section 3): *an act opens on its milestone, but never
   earlier than its floor season and never later than its deadline season. The last act is counted back
   from the final-season notice.*
4. **Catch to know now:** the earlier plan's "age 36-37" finale cannot happen. Careers stop after
   season 20, which is played at age 35 (`lib/star/retirement.ts`, `CAREER_SEASONS = 20`). See 2.3.

---

## 1. PART 1 — UNTIL DAWN, TECHNICALLY

### 1.0 What I could and could not reach

| Looked for | Result |
|---|---|
| A GDC talk about how Until Dawn's branching was built | **None found.** Supermassive's GDC talk I found is Tom Heaton, GDC 2023, on the Dark Pictures games (summary only, 1.9). |
| GDC Vault page for the Telltale talk | Page exists; the **recording and slides are paywalled**. I read the press write-up of it. |
| A "making of" video transcript | **None reachable.** One transcript site (Amara) for a *critic's* video was blocked (403). I did not get to YouTube. See 1.12. |
| Writing-tool name and script format for Until Dawn | The tool is **not named** in any source I found. Script format: **not described** anywhere I found. |
| Exact counts (scenes shot, alternative scenes, variables) | **Not published** in anything I could read. |

So part 1 is built from developer **interviews and conference write-ups**, not recordings. I say so
rather than dress press paraphrase as a transcript.

### 1.1 How the Butterfly Effect was tracked

1. **The idea, in the creative director's words.** Will Byles, Game Informer "Afterwords", 18 Oct 2015
   [read]:
   > "We wanted the decisions that you make to have far reaching consequences and to allow the player
   > to see the chain of events that had led to that consequence. We came up with the idea of the
   > Butterfly Effect to let the player know that they had done something significantly consequential,
   > and to allow them to follow the subsequent knock-ons that would lead to an outcome."
2. **The tool, same interview** [read]:
   > "We used a program that let us put everything from the story and script together with
   > interactions and gameplay into individual nodes, all linked both to a branching network but also
   > vertically within a stack so that we could follow any thread to any consequence."
   - Plain English: each moment was a **node**. Nodes link across (what can follow what) and down (the
     script, the gameplay and the consequence for that same moment, stacked). You can pick any node and
     trace forwards to what it caused. [inference from the quote]
3. **Writers' view of the same tool.** Graham Reznick, Rely on Horror, via Wccftech [read]:
   > "Supermassive had a crazy flow chart program to keep it all consistent!"

   Kotaku (Patrick Klepek, Nov 2015) [read]: the writers "handled this by using a flow chart that kept
   track of how each character should feel based on what had happened to them. (I asked to see a
   screenshot of this, but was turned down.)" So the flowchart tracked **feelings per character**, not
   only plot. That is the closest thing to our bond/respect/grudge.
4. **Not every choice gets the butterfly.** The butterfly marks the big ones. The PlayStation Blog said
   the system gives "thousands of potential branches", and that some choices "might appear to be
   inconsequential – a conversation choice that makes a character come across as a bit of an ass, for
   example – but if you'd made a different choice that character might have ended up the hero." [read]
5. **Players could see the map afterwards.** Game Informer, Gamescom 2014 preview [read]: "At the end of
   each section, you'll see your current story path, of which there are hundreds, illuminate on the
   butterfly." After finishing, you could jump back to any decision point. Byles also pointed players to
   "the global stats feature" for community choice percentages. [read, Afterwords]
6. **Variable names, how many flags, the file format:** not published. **[no source]** Anything I
   say about "flags" below is **[inference]**.

### 1.2 How many branches

| Claim | Source and tag |
|---|---|
| "four key branches early on that lead in different directions"; "Each full playthrough will take approximately nine hours" | Game Informer, Gamescom 2014 preview of Pete Samuels and Will Byles [read] |
| "thousands of potential branches to every player's individual story" | PlayStation Blog, 6 Aug 2015 [read] |
| "hundreds of endings" and "thousands of branches" | Destructoid, Gamescom 2014 session by Pete Samuels and Will Byles [snippet: the page blocked me. Wikipedia cites it] |
| Three core principles: "any character can die, any character can survive, and once a cast member is dead, that's it" | Game Informer 2014 [read] |
| "22 butterfly events" (in our earlier research doc) | **Could not confirm.** I found it nowhere I could open. Treat as unverified. |

**What the number really means** [inference]. A career has eight people. Each can be alive or dead
at the end. That alone is a few hundred combinations. "Hundreds of endings" is mostly *who is in the
last scene*, not hundreds of different stories. Frictional Games' Thomas Grip says the same thing from
the outside: branches in this kind of game "tend to quickly collapse" and Until Dawn escapes by
making "your choice ... determine who lives and dies". [read, frictionalgames.com]

### 1.3 How they kept it buildable (bottleneck, fold-back)

1. **One night, one place, one villain line.** Byles: "The fundamental story remained the same but we
   worked very carefully to add in meaningful branching." [read, Afterwords]
2. **"Successful failures".** Grip, describing what Until Dawn does: if you fail a quick-time event when
   a character jumps a chasm, "the game can show a clip of the character fumbling and just barely
   making it across. So you get feedback for failing the challenge, but your character didn't die and
   the narrative can continue along the same path." [read] This is a **fold-back**: a bad result that
   returns to the main line, so you do not pay to write a whole new branch.
3. **A choice kicks off a branch, it does not instantly kill.** Byles, GamesRadar [read]:
   > "We didn't want to do absolute cause and effect. We didn't want to make it a choice so that you
   > died. We wanted to make it a choice that then kicked off a branch down which you could go, and you
   > could potentially die because of that thing."
   Tom Heaton, via Wikipedia [read]: "an unsuccessful QTE trial or one incorrect choice would not lead
   directly to a character's death, though it would send the characters to 'harder, more treacherous
   paths'."
4. **Permanent saves.** Strict auto-save, so no reloading. Byles: a "narrative perspective shift can
   only be done in a branching storyline if you cannot go back to a previous save". [read] It is also
   a money saver: if you cannot undo, you need not build the paths the average player would have undone.
   [inference]
5. **Death is binary; the rest is where it grows.** Will Byles on The Quarry (2022) [snippet, via IGN
   as reported by Game Informer]: "We worked out 186 different endings for these characters"; "Those
   stories, as you kind of branch through, go wide and they start to come back in again." He also
   called it "a mathematical nightmare" and "exponential" [snippet: Gamingbolt, Gamepur]. One snippet
   says alive-or-dead is binary and it is the non-lethal choices that make branching grow so fast.
   Another says big choices are "Path Changes" and small ones mostly change how characters come across
   or talk about you.
6. **Keep characters apart.** Same Quarry coverage [snippet]: "separating characters, as classic horror
   often does, keeps one character's fate from affecting the others." (Paraphrase, not a quote.)
7. **Pace the dread so payoffs are cheap.** Not branching, but cost-saving: the music is layered by the
   engine from choices, and only 30 minutes of themed music was recorded; 8 to 10 hours of atmosphere
   was recorded and recombined. [read, Wikipedia on Jason Graves]. The same trick, recombining small
   pieces, is what our "flavours" would do for scenes. [inference]

### 1.4 Relationship and trait values, and how scenes read them

1. **Values exist and are shown.** Grip: "each of the characters has meters that go up and down as you
   make choices ... It's sort of an extension of the 'Clementine will remember this'-line from the
   Walking Dead, giving an indicator that your actions have consequences." [read] Wikipedia: "Players
   can view the personality and details of the character they are controlling, and his or her
   relationships with other characters." [read]
2. **How scenes read them.** Wikipedia: choices "influence the story's tone and relationships between
   characters" [read]. The writers (Reznick, Wccftech [read]) read the *relationships at that moment*
   when they wrote each scene: "reading passes where we'd consider which relationships the characters
   currently had with each other."
3. **The exact formula** (thresholds, which scene reads which value): **not published.** **[no source]**
4. **Dark Pictures grew this.** Game Informer, Man of Medan preview, 2019 [read]:
   > "Supermassive quickly realized that the relationships between the various characters were one of
   > the most popular parts of Until Dawn, making the team put even more effort into giving them more
   > depth and reward here. If you invest the time and min/max certain relationships, you unlock bonus
   > scenes. You also can have unique relationship states depending on how you foster your characters,
   > opening up different dialogue and scenes."
   Heaton, same piece [read]: "We have to keep track of everything the player has done, every decision
   they've made, everything they've said. Sometimes those are quite inconsequential things, but you
   know, an hour down the line we can pull back on that and remind the player what they said earlier,
   and that's really satisfying to the player. It says to the player, you're being listened to and what
   you do matters." He also said Supermassive "created its own in-house tool to keep track of it all".

   **This is the most useful quote for us.** A cheap, tiny thing the player said, recalled an hour
   later, is what makes people feel listened to. Our `remember` (person memory) already does exactly
   this.

### 1.5 How death propagates to later chapters

1. **The story adapts.** Wikipedia: "Deaths are permanent; the game's narrative will adapt to these
   changes and continue forward without them." [read]
2. **What that cost the writers.** Reznick [read]: they had to "make sure that no matter what choices
   they made and what characters were killed, they would get a strong and satisfying arc for most of
   them." So every scene that could contain character X was **written both with and without X**, and
   X's lines were handed to someone else or dropped. That is the "alternate scene versions per
   survivor" you asked about. **How many versions existed: not published.** [no source]
3. **Seen in play** (Game Informer 2019, Man of Medan) [read]: "In one playthrough, I had a happy newly
   engaged couple; in another the proposal was denied, which was a total mood-killer for the trip." And
   "One simple choice about going peacefully or struggling with kidnappers ended up determining if I
   knew the whereabouts of a certain character."
4. **Grip's warning about unfairness** [read]: "one character is bound to die pretty early on if you
   haven't made a few specific choices earlier in the game. The big problem here ... is that you can't
   see any reason why it happens." Lesson: **show the cause**, or the player feels cheated.
5. **Another trick** [read, Wikipedia]: death was *not always where you thought*.
   Byles said "some characters may not have died despite their deaths being hinted at".

### 1.6 The writing tools and script format

| Question | What the sources say |
|---|---|
| Screenplay or node graph? | **Both, at different stages.** Supermassive supplied "blueprints" per chapter; the two writers split each chapter, wrote halves alone, then read each other's halves aloud over Skype, "usually at least twice". [read: Wccftech quoting Reznick] Then the lines went into the game tool, which Fessenden called a "more sophisticated gaming tool" (Vice, [snippet]). For The Quarry the studio wrote "a full, hundred page screenplay as if it were a movie" first and then "break[s] that out into a full 10 hour experience" [snippet: Bloody Disgusting / mp1st]. |
| Named software | **Not named** for Until Dawn. A later game's "Storyboard Tool" for Directive 8020 "looks like that flowchart, lots of little nodes you can plug in quickly" [snippet: a search summary]. |
| Script size | Fessenden to Kotaku: "We've written 10,000 pages of dialogue." Why so big: the game was written twice (Move version, then PS4 version) and every branch was a real script. Fessenden joked: "Maybe they meant 1,000 good pages!" The studio's own number was 1,000. [read, Kotaku] The Quarry's script is "over a thousand pages" with about "50 pages a day" shot [snippet]. |
| Who owned branching | Fessenden (Vice [snippet]): Supermassive created the bulk of the plot "and then they would work with their game designers to make sure that the branching patterns would work." |
| Order of writing | Not in story order. "The first section they wrote ... was the game's eighth chapter." [read, Kotaku] Fessenden admitted at least one leftover inconsistency "because, clearly, we had so many things to juggle." |
| Writers' own words | Reznick: "we had to invent a lot of little workflow tricks to make it work." [read] |

### 1.7 Scenes shot and performance-captured

1. The cast was **reshot in full** when the game moved to PS4: "We reshot everything after the changing
   to the PS4, bringing some of the original cast back, recasting others, and adding the Analyst."
   (Byles) [read]
2. The method was new for games: "Capturing every expression of the actors as separate models before
   blending them together in the final performance." [read]
3. **Number of alternate scenes captured: not published.** [no source] For The Quarry only: about 50
   pages a day, repeated material across branches: "a lot of what they're learning is the same thing
   again and again and again, but a different branch." [snippet]
4. Practical lesson for us [inference]: alternate performance is the expensive thing. Our people are
   text, phone and 3D talks, so each alternative costs lines, not a film crew. That is a real advantage.

### 1.8 How they tested every path

1. **I found nothing on systematic path coverage.** [no source] Not for Until Dawn, not for the Dark
   Pictures games.
2. What I did find, Byles [read]: "In the testing environment, we were always surprised by people's
   choices." The gun choice everyone expected to go one way (players shooting Chris) ended "much
   closer to 50-50". So they **playtested with real people** and **published community stats** afterwards.
3. Fear was measured with "a galvanic skin response test" on playtesters (sweat sensors). [read,
   Wikipedia]
4. The Telltale side is better documented (1.10). They hit a nasty bug in their rewind system
   because "most of the episodes didn't exist when the system was implemented, we didn't have the test
   cases", and "some players lost their save data". [read, Game Developer postmortem]
5. Our edge [inference]: we already have `tests/star/lifeArcs.mts` (every story played by the dice),
   `scripts/soak/lifeSoak.mts` (every beat and ending reached across 200 careers), and the ending-effects
   check. Few studios test branching that way. [seen: `lib/star/life/README.md`]

### 1.9 Foreshadowing: totems and the "fairness" rules

1. **Totems.** Items that, when picked up, "give you a brief glimpse of a possible future happening.
   Sometimes they show you how a character dies and sometimes they give you hints on important choices
   to make. For instance, in one totem you see that giving a certain character a flare gun gave you a
   good outcome." (Grip) [read] Wikipedia adds: "An in-game system keeps track of all of the story clues
   and secrets that players have discovered, even across multiple playthroughs." [read]
   - Count and kinds ("30 totems of five kinds") are from a fan wiki [snippet].
   - Grip's design verdict: totems force you to "guess how scenes might unfold", which gives "a certain
     sense of strategy". [read]
2. **The whodunit planted its own clues.** Grip says he guessed the culprit early and used it to choose
   well: "this is probably the only game I have played where it turned out to be beneficial to be a
   skeptic." [read]
3. **Will Doyle (creative director, Dark Pictures), Develop:Brighton 2022**, write-up on Gameranx [read].
   Three rules for a choice: **fairness, drama, agency.**
   > "Any choice that may be fatal to the storyline should be foreshadowed in some way, so that the
   > player isn't blindly choosing wrong."  (the writer's paraphrase, not a direct quote)
   Doyle direct quote: "In a way, you're playing as a director rather than a character in the story."
4. **Dr Hill's therapy sessions** between chapters: reviewers praised them. I found **no developer
   statement** about why they exist. [no source] My read [inference]: they are a free "recap and
   summary of what the game thinks of you", a cheap way to restate state to the player.

### 1.10 Telltale's The Walking Dead (the other big reference)

1. **Tracking.** Telltale postmortem (Game Developer, Kevin Bruner and team) [read]:
   > "our system tracks every choice a player makes at a very detailed level and then makes that
   > information available to designers. They use that information to create narrative-driven logic that
   > controls the content and subsequent choices that are offered to the player. Our version of choice
   > isn't emergent from a system, but a carefully crafted bespoke experience driven by narrative
   > possibility. This is what we mean by 'tailored narrative.'"
   They also said a "statistics-driven AI and NPC system" would not deliver the experience, and that
   they would "still be handcrafting the 'spine' of the story". **They use the word spine themselves.**
2. **Smaller is better.** "smaller, more intimate details often worked much better for us than giant,
   sweeping, branching opportunities ... it's often more interesting to let the player slight or insult
   NPCs than it is to let the player outright steal all their belongings or completely betray them." [read]
3. **Statistics screen.** "at the end of each episode ... a statistics screen that shows five critical
   decisions the player made, and how their choices compared to other players" and "the game also
   tracked dozens of other decisions." They added a REST service and the game was "the first to send
   telemetry back to the Telltale servers". [read]
4. **The warning against too much branching.** GDC 2013, "Saving Doug", Jake Rodkin and Sean Vanaman,
   PC Gamer write-up [read]. Rodkin:
   > "it's really, really easy to get fixated on branching the narrative just for the sake of having
   > more branches ... It turns out that you can branch your narrative all you want, and that doesn't
   > make your narrative any more meaningful if the act of actually making those choices have no meaning."

   Their discarded design: "the result of most every major plot beat in the first act was in the hands
   of the player at the expense of building context." Rodkin: "Creating all of these events and feeling
   like you had all this power actually ended up robbing all of the events of their meaning." And:
   "the more we broke the game down into choice after choice after choice ... the more players in
   playtests and even just the team started to feel untethered from the meaning of things."
   Their conclusion: "the experience of spending time with the world and the characters until you knew
   them the way you would a real place and real people, and then putting those bonds to the test."
5. **Doug and Carley.** "only 25% saved Doug, while the overwhelming 75% picked Carley"; the cause was
   that Carley "had way more relationship-building moments". Quote from Jake Rodkin: "We never gave the
   player the chance to learn who Doug is as a character." [read, Game Informer, 28 Mar 2013]
6. **"Clementine was almost cut"** a week before voice recording; she was built to answer "Why the hell
   would you not leave this group?" [read, PC Gamer]. A reason to stay is a design tool, and it was the
   emotional centre. Useful for our spine: a person who gives the player a reason to **stay** or to
   **care** is worth more than a clever twist. [inference]
7. **Save carry-over across seasons** works through a server-side "choice data" import (the Story
   Builder site) [snippet]. Telltale said choices carry between seasons. Our carry-over is within one
   save, so none of that cost applies.

### 1.11 Supermassive's later games (Dark Pictures, The Quarry)

| What | Source |
|---|---|
| In-house tool to keep track of the variation; "a blend of long-term, short-term, medium-term branches and consequences"; "the whole chapter and scenes may or may not play out depending on what you do" | Heaton, Game Informer 2019 [read] |
| "narrative branching paradox"; "the continuity problem" (two players seeing conflicting beats); "all roads have to deliver a premium narrative experience"; "it's essential to control the scope of it"; tailored **catch-ups** summarising each player's choices | Heaton, GDC 2023, Game Developer write-up [read] |
| 186 endings across nine characters | Byles, April 2022 [snippet, several outlets] |
| Turning Point: a visual map of your choices and the branches you did not take | Will Doyle, Directive 8020 [snippet] |

**Catch-ups matter to us.** If a career joins the spine late (an old save, or a story that was
starved), a tailored short recap fixes continuity. That is exactly Heaton's remedy. [inference]

### 1.12 What I could not find (so you do not rely on it)

1. A **transcript** of any Until Dawn making-of video. Supermassive reposted a text piece, "The making
   of Until Dawn" (originally Edge, March 2018), and I could not open the full text. If you want video
   transcripts, someone with YouTube access should pull the auto-captions for Supermassive's own
   channel and PlayStation's Until Dawn developer diaries; I could not.
2. The **name of the writing tool**, the **script format**, the **number of flags or variables**, the
   **number of alternate scenes shot**, and **how every path was tested**. None are published in what I
   reached.
3. The GDC Vault **recording** of Telltale's talk, and the **Develop:Brighton** recording by Will Doyle.
   Both are talks I only know through write-ups.
4. Sixth Axis's "wouldn't fit it on screen" producer quote (used in the earlier research): the page
   came back empty for me. Still **[snippet]** from the earlier doc.

### 1.13 What Until Dawn teaches us, in six lines [inference]

1. Keep **one fixed night**: a spine with fixed pillars. Vary **who is there** and **how they feel**.
2. Track **feelings per person**, not only plot facts. We already do (bond, respect, grudge, memories).
3. Write each branch as a **real script**, then **read it for consistency** (our checker does the dull
   half of that).
4. Make most bad outcomes **survivable and fold back**. Reserve the fatal ones for a few big moments.
5. Plant **clues** for the big moments and let the player find some, not all.
6. **Show the cause.** A small recalled line beats a big hidden branch.

```
  UNTIL DAWN IN ONE PICTURE (my drawing, from 1.1 and 1.3)  [inference]

   ACROSS (what can follow what)
   [scene]--->[scene]--->[scene]-----+----->[scene]  (branch)
      |                              |          \
      |   [scene]--->[scene]---------+           \--->[scene]
      |        \__ fold back in ____/                  |
      v                                                v
   DOWN (the stack on one node):                  (death = a flag the
   story beat / script lines / interaction /       next scenes read:
   gameplay / what it changes                      "is Ashley here?")
```

---

## 2. PART 2 — HOW SIDE STORIES FIT AN OVERARCHING ARC, FOR US

**What I read first** [seen]: `lib/star/life/README.md` (on `origin/Harry`), the earlier
`docs/plans/STORY_SYSTEMS_RESEARCH.md` (on `origin/Harry`), `lib/star/retirement.ts`,
`lib/star/transferInterest.ts`, `CLAUDE.md` (transfers, world season, promotion). Stories are still
switched off in real careers: `LIFE_IN_CAREER` is false (`lib/adminGuides.ts`, line 654, on
`origin/Harry`). Nothing below has been played.

**Plain words I use**

| Word | Meaning |
|---|---|
| **Spine** | The one career-long story. A few fixed moments (anchors), each with different flavours. |
| **Side story** | One of the ~260 small stories already in the book (`book/arcs/*.json`). |
| **Feeder** | A side story whose ending nudges the spine. |
| **Anchor** | A spine moment that always happens, whatever you did. |
| **Echo** | A person from a side story who turns up again in the spine (or the reverse). |
| **Reshaped** | A side story that plays differently once the spine has moved on. |
| **Act** | A chunk of the spine. How many, and what each means, is Harry's call. |

### 2.1 Side stories and the spine: four ways they can touch

```
                 SPINE:  [Act1]------[Act2]------[Act3]------[Act4]----[Act5]--[End]
                            ^   |        ^           |  ^        |
   FEEDER  (side ->spine)   |   |        |           |  |        |
   ECHO    (same person)    |   v        |           v  |        v
   RESHAPED (spine->side)  (side)-----(side)--------(side)----(side)
   ANCHOR = the [Act] boxes themselves: they always happen
```

#### A. FEEDERS (a side story's ending nudges the spine)

**What exists already** [seen: README, section 0a and 0b]:

| Engine piece | What it gives a feeder |
|---|---|
| `ended(arc-x:ending)` in a story's `start.when` | The spine beat can **wait on how a side story ended**. The ending stays in the save for good (`life.fin`). |
| `remember` (a tagged memory on a person, strength 1/2/3) | The spine person can read a tag a side story wrote (`mem(slot,'tag')`, `{if mem(...)}`). Strength 3 is kept for good. |
| `book`, `book('tag')`, `since('tag')` (the scrapbook) | A side story writes a plain-English fact the whole world reads later. 48 lines at most. |
| `kept(<promise>)` / `broke(<promise>)` | A promise made in a side story pays off in the spine. Last 20 only. |
| `unlock` / `has(id)` | A side story grants a thing (an item, a place). The spine reads `has(...)`. Never trimmed (`life.ul`). |
| The checker | It already **fails a tag that a story reads and nothing writes** (and the reverse for scrapbook tags). That is the "orphan" rule we want. |

So **feeding the spine needs no new engine code today.** Write the spine beat's `start.when` /
`requires` with those words. The earlier plan's "Spine Ledger" is then a convenience, not a necessity.

**What is missing, and small:**
1. **A spine-only list that never trims.** The scrapbook trims at 48 lines and memories at 6 a person.
   A spine fact must survive 20 seasons. Add a tiny `life.sp` (a short list of tag + option + season),
   cost under 0.4 KB. [inference; same idea as the earlier plan]
2. **A way to mark "this outcome feeds the spine"** so the checker can say which side stories matter
   and fail a spine tag that no beat reads. About one new field, e.g. `"feeds": ["tag"]`.
3. **Cap how many feeders.** Earlier plan: about 40 of 260 stories, 10 to 14 met per career. [earlier doc,
   inference]. That keeps the spine from being decided by 100 small things nobody can follow.

**Trade-off.** Few feeders (4 to 8 per career) = the spine feels sharp and you can see cause and
effect (Telltale's lesson: "context" before choices). Many feeders = the spine feels "alive" but
nobody can say why something happened (Grip's unfairness warning).

#### B. ANCHORS (spine moments that always happen)

**What exists:** a story with **no `start` always begins when its first beat can** (README 0). `start`
with `chance: 1` and `careers: 1` is the same in practice. `opts.force` in `arcs.ts` (line 391) skips the
roll and the 3-week gap. [seen]

**What blocks an anchor today** [seen, `arcs.ts`]:
1. **At most one new story per moment, 3 weeks apart** (`START_GAP_WEEKS = 3`).
2. **At most 12 open at once** (`MAX_OPEN_ARCS`).
3. **"never opens a second big story while one is open"** (README 0a, tiered book).
4. A start condition that **never holds** (an anchor that needs `divisionLevel>=5` will never fire for a
   lower-league career).

A side story that is open can therefore **starve** an anchor. **Fix (small):** a spine lane. A spine
beat ignores the gap and the open-story cap, but is limited by its **own** floor (no two spine beats
within N seasons). Anchors need **a deadline version** too (see 2.3), so condition 4 cannot block them.

**Options for an anchor's flavour:**

| Option | What it is | Cost |
|---|---|---|
| **Same scene, 2 to 4 flavours** | One scene; people, lines and result vary by the spine record. (Earlier plan's idea.) | About 60 scenes for 20 anchors [earlier doc, inference] |
| **Same scene, one flavour, extra colour lines** | One scene; only a few lines read the record. | Cheapest. Risk: the "illusion of choice" criticism. |
| **Different scene per big branch** | Truly different. | Expensive. Telltale's discarded design. |

#### C. ECHOES (a person returns)

**What exists** [seen]:
1. **"The same role is the same person"** (README 0a). A career picks one person per role and keeps them
   for good (`pool.ts`, `people.ts`). If a side story cast "the reporter" and the spine casts "the
   reporter", it is the **same man**. This is the main echo tool and it already works.
2. **Club people follow you** after a move: `fromOldClub` in `lib/star/life/people.ts` line 79 and
   `canStillRing` (line 123). Your old kit man can still ring.
3. **Scrapbook echo**: `book` with `"echo": {"seasons":[2,4],"who":"legend","line":...}` books one text
   from that person some seasons later; dropped if he has been forgotten. Six at most.

**What can go wrong:** the **60-person cap** (`PEOPLE_CAP`, `people.ts tidy`). A person is forgotten
unless he is in an open story, is owed a promise, or left a strong feeling (bond 50+ or grudge 40+ with
a strength-2+ memory). A spine person you have not spoken to for six seasons can be **forgotten**.
**Fix (small):** a **pin** list, so tidy never forgets a spine person and they do not count towards the
60. Plus a safety net: if the record is missing anyway, the spine **re-casts the same person from the
role** (the pick is seeded, so the same name returns) and the spine's own record (`life.sp`) holds the
plot state, so only the warm feelings are lost. [inference]

#### D. RESHAPED side stories (the spine changes them)

**What exists** [seen]: every line, beat `requires`, reply `requires`, outcome `if` and result row can
read `{if book('tag')}`, `has(id)`, `ended(...)`, `mem(...)`. So a side story that has **not yet
played, or is still open,** already plays differently if its lines read a spine fact. **A finished
story cannot change**: it is packed to about 12 bytes (story code, ending code, week, beats played),
README 0b. That is correct: you cannot re-write something you already played.

**What is missing, and small:**
1. **One number: "which act are we in".** The condition words are a fixed list (`cond.ts`, line 36
   onwards). Add `spineAct` (and perhaps `spineAct>=4`) so a side story can say "after the turn, this
   line changes" without naming a tag.
2. **A rule for open stories when the spine moves.** Say a side story opened in Act 2 and finishes
   after the twist. Its lines read the fact when played, so it just changes tone. Decide if that is
   wanted (creative, section 5).

**Who decides which side stories get reshaped?** Not all ~260. A handful, reading the spine fact in
one or two lines each (example **only**: a kit man's usual warm line gets colder after a certain
fact becomes known). That is a writing job, Harry's.

### 2.2 TRANSFERS: what moves, what stays

**The rules of our world** [seen: `CLAUDE.md`, `transferInterest.ts`]:
1. Your own player moves **only in the summer window.** No January. (`januaryTransfer.ts` is unused.)
2. Clubs come to you. Your season is a letter: S best, then A, B, C, D. The letter sets **how high clubs
   can come from**: B +1 division, A +2, S +3, never more (`MAX_REACH = 3`).
3. Levels: National League North/South 0, National League 1, League Two 2, League One 3, Championship 4,
   Premier League 5. So the **fastest possible climb** from the bottom is at least two summers of S-grade
   seasons, unless your own club is promoted. [inference from the levels]
4. A club that walks away in talks is off the list until next summer.
5. **Forced moves exist.** In the Step 3/National League North and South ladder, finishing in the bottom
   four with your own club forces a move (`CLAUDE.md`, "North/South 2026/27"). So "I never move" is not
   guaranteed.
6. Not built on purpose: transfer request, loans, agents, promises, moves abroad.

**What belongs to the person, and what to the club** [seen]:

| Belongs to YOU (follows you) | Belongs to a CLUB (stays) |
|---|---|
| Roles: `agent`, `dad`, `mum`, `brother`, `sister`, `partner`, `pal`, `rival`, `sponsor`, `reporter`, `tabloid`, `broadsheet`, `fan` and so on | `CLUB_ROLES`: `kitman`, `groundsman`, `physio`, `canteen`, `coach`, `chairman`, `legend`. A new club gives a new person, pinned in `life.cpool` |
| The people record (bond, respect, grudge, memories) | The 26 fixed club **legends** (`clubLegends.ts`) when you move to one of the 26 |
| Promises, scrapbook, unlocks | Some places (the club's 3D grounds, canteen) |

**Rule for the spine:** every spine person must come from the **follows-you** column, or be given a flag
saying "follows you". Never use `legend`, `kitman`, `chairman` for a spine role: they change when you
move. [inference]

**Side stories when you move** [seen: README 0a, 1]: **"Once started, a story plays on wherever the career
goes."** A club story keeps its original person (your old kit man rings you). A line about "you've
moved" sits behind `sameClub`. Several stories end with an `if: "!sameClub"` outcome already (for
example `left-back`, `hundred-balls`, `kid-in-digs`). So today's behaviour is "carry over", with a text
branch for the move.

**Options for a club-tied side story when you leave:**

| Option | What happens | In the engine today? | Best for |
|---|---|---|---|
| **Carry over** | Keeps running; the old-club person phones or visits | Yes (default) | Stories about a person |
| **Pause until you return** | Story sleeps; resumes if you come back | **No** (new) | Stories about a place |
| **End with a move-ending** | Ends one of its own ways when you leave | Yes (`!sameClub` outcome) | Stories about a job at a club |
| **Convert** | Becomes a different story at the new club (same role, new person) | Partly (new club people) | Stories about a relationship to "a kit man" |

**How a spine moment "at your club" works at any club** [seen]: the beat names a **role** and a **place
word** (`people.ts`, `places.ts`): "your chairman" resolves to **whoever chairs your club now**; "the
gaffer's office" is the real 3D office at **any** club. Never write a club or a person's name into a
spine beat (the checker already fails a pool name). If the beat needs "a big-club" feel, branch on
`divisionLevel` or `clubTop26`, not on a club name.

**What happens to the spine, by how you move:**

| You... | Spine effect | What to design |
|---|---|---|
| **Never move** (one club, 20 seasons) | Spine plays at one club. Club-roles never change. `seasonsAtClub` grows. | Nothing breaks. Possibly a loyalty flavour. A forced move (bottom-four) can still hit you; spine must survive it. |
| **Move once**, up | Club people change; spine people follow. Stage and stakes rise. | Anchors read `divisionLevel` for flavour. |
| **Move once**, down | Same, lower stakes. | A "small stage" flavour for the same anchors. |
| **Move every summer** | Most club side stories never finish (`clubApps<=10` stories fire again and again). | Spine must not depend on a club person. Spine contact is by **phone and visits**. Keep the spine on **time**, not on place. |
| **Giant club** (bench, few games) | Fewer matches, fewer "after-match" openings. | Anchors use non-match shapes (phone, walk-up, big-day). |
| **Tiny club** | Fewer big stages (no Europe, no derby). | Anchors never *require* a stage; they take a flavour from the stage you have. |
| **Up then down** (injury, form) | Level changes both ways. | Do not lock a flavour at the first moment; read level when the beat plays. |

**Fixed spine people and clubs** [inference]: three ways they follow you.
1. **By phone** (the existing phone shape; "let it ring" costs something).
2. **By visit** (a `walk-up` at training, or at your home).
3. **As a rival at another club** (they turn up at the club that signs you, or the one that beats you).
Which of those a given person uses is **creative** (Harry): it says what kind of person they are.

### 2.3 DIFFERENT SPEEDS OF PROGRESSION

**Facts first** [seen]:
1. **Every career is 20 seasons** (`CAREER_SEASONS = 20`). It starts at 16, so the last season is played
   at **35**. There is **no early retirement** and no career-ending injury in the code I read
   (`retirement.ts`: `canRetire` equals `mustRetire` since 5 Oct 2026). Not checked: whether the new-career
   screen lets you start older than 16. The soak starts careers at 17 to 20.
   - **So a "short career" cannot happen as a game result.** It can only mean "a career with little
     story-worthy happening" or a player who abandons a save. I treat it as the first.
   - The comment in `retirement.ts` says the 20 could change to 15, 30 or unlimited. **Key the finale to
     the variable (`CAREER_SEASONS`, `finalSeasonNext`), never to an age.**
   - **The earlier plan's "Act 7, age 36-37" cannot be reached.** The earlier frame ends at age 35.
2. **Story windows already exist:** `stage` words (first seasons, breaking through, established, peak,
   veteran, last seasons) with `when` conditions like `age>=29`, `divisionLevel>=3`, `callUps>=1`.
   They are checked "only when the story would start".
3. **Milestone words exist:** `just(first-call-up)`, `just(new-club)`, `just(promoted)`, `just(trophy)`,
   `just(star-level)` etc. True for 3 weeks after the event. (README, "Caps, trophies, awards".)

**Ways to key a spine act (three plain ones, then the mix)**

| Key | Meaning | Good | Bad |
|---|---|---|---|
| **By AGE** | Act opens at age X | Predictable, easy to test; spine and body ageing line up | The story says "your big break" at 22 to a man in League Two |
| **By SEASONS** | Act opens in season N | Same as age if you start at 16 | Identical to age today. Differs only for late starters |
| **By MILESTONE** | Act opens on an event (first call-up, first big move, a trophy) | The story matches what happened | Some careers never reach the milestone; a wonderkid hits five milestones in one year |
| **MIX with fallbacks** | Milestone first; a floor stops it coming too early; a deadline makes it come anyway | Covers every career | More to design: two flavours per act (a "milestone" one and a "deadline" one) |

**Five example careers** (**example only**; the numbers are mine, made up for the table):

| | A. Wonderkid | B. Late bloomer | C. Journeyman | D. Injury-wrecked | E. Quiet one-clubber |
|---|---|---|---|---|---|
| Shape | Top flight at 19, call-up 19, big move 21, trophy 22 | League Two until 24, Championship 26, top flight 28, call-up 29 | League One/Two, 7 clubs, never top flight, no call-up | Rises to the top by 23; long injury 24 to 26; drops two levels; mid-table at 30 | One lower-league club, 20 seasons, nothing big |
| **Age-keyed** | Acts fire on time, but "first big move" acts come after he has already made it | "Rise" acts land in League Two (wrong stakes). "Turn" acts land when he is just arriving (could be good) | Acts needing a big stage have none. They read wrong | Acts land in the injury years: no matches, so any act needing a match cannot fire | Acts fire; stakes feel empty |
| **Milestone-keyed** | Four or five acts in four seasons. Cramming. | Acts 1 and 2 wait 10 years. The player gets **no spine** until 26 | **Stuck**: milestones never come | Re-fires after the comeback; might repeat acts | **Stuck** |
| **Mix (floor + milestone + deadline)** | Floors spread acts: first act at season 1-3, then at least ~2 seasons between acts | Deadlines drive early acts at a small-stage flavour; the milestone version plays if it arrives first | All acts play at deadline, small-stage flavour | Injury seasons count as time; the act that needs no match fires | All acts play at deadline, quiet flavour |

#### Recommended rule (one line)

> **An act opens on its milestone, but never earlier than its floor season and never later than its
> deadline season. The last act is counted back from the final-season notice.**

**How it works:**
1. Each act has three things: a **floor** (earliest season), one or more **milestones** that open it, and
   a **deadline** (latest season; the beat plays anyway, in its "deadline" flavour).
2. Acts need at least about 2 seasons between them, so a wonderkid does not finish the spine at 22.
3. The **deadline flavour** is written for the *small stage* (no big club needed). The **milestone
   flavour** is the one the writers would love most. If the milestone never happens, you still get the
   story.
4. The **finale** is not an act with an age. It is tied to `retirementCheck(...).finalSeasonNext`
   (season 19) and `mustRetire` (season 20) (`retirement.ts`). It always plays, whatever happened.
5. Because acts read `CAREER_SEASONS`, the spine **rescales** if the length changes.

**Example only: what the windows could look like**, with 6 acts, 20 seasons. The meaning of each act
is Harry's; the numbers are to show the shape.

| Act | Floor season | Milestone examples | Deadline season |
|---|---|---|---|
| 1 | 1 | first senior start | 3 |
| 2 | 3 | first call-up, first big offer | 6 |
| 3 | 5 | first big move, a trophy | 9 |
| 4 | 8 | a Europe night, a transfer up | 13 |
| 5 | 11 | a major trophy, an injury, leaving your club | 16 |
| 6 (finale) | 19 | n/a: the final-season notice | 20 |

**Why a floor and a deadline both:**
1. Floor stops cramming (wonderkid).
2. Deadline stops starving (journeyman, late bloomer).
3. Milestone makes it feel earned when it can.

**How different speeds also change side stories** (works already) [seen]: `stage` and `when` windows mean
a wonderkid meets different side stories than a journeyman; the spine does not need to know. The spine
only needs to read **the same facts** the side stories read (`divisionLevel`, `callUps`, `won(...)`, `age`).

**Careers with no match for a long time** (injury): the engine has an `injured` condition in the story
words. Anchors must have a non-match shape or an injured-friendly flavour. Mikey's injuries revamp plan
(`docs/plans/2026-10-22-injuries-revamp-for-mikey.md`) is the place to check for how long injuries run;
I did not read it. [not checked]

### 2.4 GUARANTEES THE SYSTEM MUST KEEP

Each guarantee, how to hold it, and how to test it.

| # | Guarantee | How | Test |
|---|---|---|---|
| 1 | **Every career reaches a proper ending** | The finale is tied to `finalSeasonNext` / `mustRetire`, not to any act. It picks the best-fitting ending from the spine record. A **default ending** exists that needs nothing. Acts not played are closed quietly (like the `earned` shape's `else`: "It never got that far") | Checker: every ending reachable from an **empty** record. Soak: all five example careers plus "never moved", "moved every summer", "relegated every year" reach it |
| 2 | **Nothing breaks if a spine person is forgotten** | Pin spine people (exempt from `tidy` and the 60 cap). If still gone, re-cast from the role. The plot state sits in `life.sp`, not on the person | Test: force-forget each spine person at every act; spine still plays |
| 3 | **Old saves still load and play the same** | New field `life.sp` is optional; absent means "spine not started". `lifeSaveFixture.mts` and the frozen book (`fixtures/lifeBook-2026-11-27.json.gz`) must stay green. Never regenerate the fixture | Existing test; add one old save with the spine on |
| 4 | **A save joining mid-career is welcome** | A career at season 12 with no spine record starts at the **act that fits** (by floor and deadline) with a **catch-up** scene (Heaton's tailored recap) | New soak: start spine at seasons 5, 12, 17 |
| 5 | **Save size stays small** | Spine record under about 0.4 KB (earlier plan); a packed side story is about 12 bytes (`arcPack.ts`); about 63 stories per career is under 1 KB. The life block was about 15 KB of a 50 KB limit [earlier doc, seen at the time; I did not re-measure] | Add a size assert to `lifeSoak.mts` |
| 6 | **Ids never change** | Never rename a story, ending or beat id; new spine tag ids are fixed forever (old saves name them) | Checker already enforces story codes |
| 7 | **Every spine tag is read** | The checker fails a feeder tag no spine beat reads, and the reverse | Extend `validateArcs.ts` |
| 8 | **Spine is never blocked by side stories** | Spine lane, own floor (see 2.1B) | Soak: count seasons between anchors; none starved |
| 9 | **A spine beat never needs something that never happens** | Every anchor has a deadline flavour whose own conditions hold in every career | Checker: deadline flavour reads only always-true facts (age, season) |
| 10 | **Every spine outcome changes something visible** | The existing ending-effects check (`scripts/life/ending-effects-check.mts`, must print 0) | Existing |

### 2.5 WHO DECIDES WHAT

**Harry's (creative). I will not decide these.**

1. How many acts, and **what each is about**.
2. **Who the spine people are**, what kind of people, and whether any can be lost or leave (an Until
   Dawn-style "they can go for good"), and whether that is ever sad.
3. **Whether there is a twist**, where, and how hard it hits. Whether it can be seen coming.
4. **How much a transfer matters to the story**: is loyalty a theme, or is a move just a move?
5. **Does a lower-league career get the same spine, with smaller stakes**, or a different spine?
6. **Which side stories get reshaped** and how much (one line, or a whole new scene).
7. **How much to tell the player**: a "this will be remembered" cue, a path map, community percentages.
8. **How many endings**, and what each says about a career.
9. **How sad the sad things are** (loss, accident), and how they are shown.
10. **Who plays and voices the spine people** (the earlier plan costed about 700 lines).
11. **Whether the career length stays 20 seasons** (Leo's call: `retirement.ts` says it could be 15, 30 or
    unlimited). The spine will rescale, but the story's *feel* depends on it.
12. **Whether the spine can be ignored by a player** who skips talks (so some players meet it less).

**Engineering (I would just do these, tell Harry only if odd):**

1. Pin list for spine people (no forgetting).
2. A spine lane in `arcs.ts` that skips the gap and the open-story cap.
3. `life.sp`: the never-trimmed spine record (under 0.4 KB), plus migration.
4. New condition words (`spineAct` and the tags).
5. Floor, milestone, deadline fields on a spine beat; deadline-flavour check.
6. Checker rules: orphan feeder tags, ending reachable from empty, deadline flavour holds in every career.
7. Catch-up scene template for late joiners.
8. Soak runs: five example careers plus never-move, every-summer, forced-move, forgotten-person.
9. Size assert, old-save fixture still green.
10. Keep the finale tied to `CAREER_SEASONS`, not an age.
11. Optional, **only with Harry's yes** (database change; see `CLAUDE.md`, Pending Migrations): community
    choice stats (Telltale-style). Needs pivot ids fixed forever.

---

## 3. Sources

**Developer words (primary or close to it)**

1. Will Byles, *Afterwords: Until Dawn*, Game Informer, 18 Oct 2015 [read]:
   https://www.gameinformer.com/b/features/archive/2015/10/18/afterwords-until-dawn.aspx
2. Pete Samuels and Will Byles, Gamescom 2014 rundown, Game Informer, 14 Aug 2014 [read]:
   https://gameinformer.com/games/until_dawn/b/playstation4/archive/2014/08/14/supermassive-games-wants-you-to-forget-everything-you-knew-about-until-dawn.aspx
3. Graham Reznick, Rely on Horror, quoted in Wccftech [read]:
   https://wccftech.com/until-dawn-writer-the-butterly-effect-ridiculously-exciting/
   (original: https://relyonhorror.com/in-depth/interview-from-homage-to-subversion-crafting-until-dawns-narrative-w-graham-reznick)
4. Reznick and Fessenden, Kotaku, "How Until Dawn Ended Up With A 10,000-Page Script" [read]:
   https://kotaku.com/how-until-dawn-ended-up-with-a-10-000-page-script-1732405938
5. Fessenden, Vice / Creators Project, "Inside Until Dawn's 10,000 page video game script" [snippet; page summary tool]:
   https://vice.com/en/article/inside-until-dawns-10000-page-video-game-script
6. PlayStation Blog, "New trailer demonstrates cause and effect in Until Dawn", 6 Aug 2015 [read]:
   https://blog.playstation.com/archive/2015/08/06/new-trailer-demonstrates-cause-and-effect-in-until-dawn/
7. Will Byles, GamesRadar, "Until Dawn's focus on choice saved it from a sad and lonely death" [read]:
   https://www.gamesradar.com/until-dawns-focus-choice-saved-it-sad-and-lonely-death
8. Tom Heaton, Game Informer, Man of Medan hands-on, 7 May 2019 [read]:
   https://www.gameinformer.com/preview/2019/05/07/five-big-takeaways-from-our-hands-on-with-supermassives-next-big-venture
9. Tom Heaton, GDC 2023, Game Developer, "Evolving a horror aesthetic with The Dark Pictures Anthology" [read; the article is a write-up, not a transcript]:
   https://www.gamedeveloper.com/marketing/evolving-a-horror-aesthetic-with-the-dark-pictures-anthology
10. Will Doyle, Develop:Brighton 2022, Gameranx write-up [read; a write-up]:
    https://gameranx.com/updates/id/336024/article/supermassive-games-shares-tips-for-narrative-driven-horror/
11. Will Byles on The Quarry (IGN interview, via Game Informer / Bloody Disgusting / mp1st / Gamingbolt) [snippet]:
    https://gameinformer.com/2022/04/28/the-quarry-supermassive-games-reveals-it-has-186-different-endings
    https://bloody-disgusting.com/video-games/3712839/supermassive-explains-script-process-for-the-quarry-and-its-186-endings/
    https://mp1st.com/news/the-quarry-will-feature-186-endings-with-the-script-at-over-1000-pages
12. Telltale (Game Developer postmortem), *The Walking Dead* [read]:
    https://gamedeveloper.com/design/classic-postmortem-telltale-games-the-walking-dead-2012
13. Jake Rodkin and Sean Vanaman, GDC 2013 "Saving Doug", PC Gamer write-up [read]:
    https://www.pcgamer.com/the-walking-dead-panel-gdc-2013-clementine
    and Game Informer, "Why fewer people saved Doug" [read]:
    https://gameinformer.com/b/news/archive/2013/03/28/telltale-why-fewer-people-saved-doug-in-the-walking-dead.aspx
    (GDC Vault page, recording paywalled: https://gdcvault.com/play/1017807/Saving-Doug-Empathy-Character-and)

**Outside analysis**

14. Thomas Grip, Frictional Games, "Thoughts on Until Dawn and Interactive Movies" [read]:
    https://frictionalgames.com/?p=1424
15. Wikipedia, *Until Dawn* [read; used only for what it cites]:
    https://en.wikipedia.org/wiki/Until_Dawn

**Our own files** [seen]: `lib/star/life/README.md` (on `origin/Harry`), `lib/star/life/arcs.ts`,
`cond.ts`, `people.ts` (on `origin/Harry`), `lib/star/retirement.ts`, `lib/star/transferInterest.ts`,
`CLAUDE.md`, and the earlier `docs/plans/STORY_SYSTEMS_RESEARCH.md` (on `origin/Harry`).

**Not researched:** Life is Strange, Mass Effect, Heavy Rain, Detroit's tooling. No video transcripts
(see 1.12).

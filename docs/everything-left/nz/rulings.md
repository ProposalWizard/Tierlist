# Harry's rulings on N to Z, one at a time (from 25 December 2026)

How we go through them: one item per message, with a real picture or clip, in plain words. Harry, 25 Dec 2026, 04:43:
"we need to go through every fix 1 at a time or I can't really understand everything". Then, about 05:06: "start giving
me in chat 1 in a row in chronological order": straight down the list, N1, N2, N3 ... Z, one a message.

| Nr | Item | His answer (25 Dec 2026) | State |
|---|---|---|---|
| 1 | W26 the 22 bug fixes | "Turn on" | on, on the Harry branch (not live) |
| 2 | W8 goal celebrations | "I like this idea, but I want it completely revamped and upgraded as much as possible with Opus 5.6 Max, using real celebrations of real players, upgrading the animations wherever possible, etc." | rebuild, stage 1: plan + two finished ones (branch lane-celeb) |
| 3 | W9 big moments | "Show me first" | filmed; shown when we reach W9 |
| 4 | W10 faster feed | "Turn on" | on, on the Harry branch (not live) |
| 5 | W11 goal video straight away | asked 04:48, not answered | back in its place under W |
| - | X40 the old goal-replay test page | "Delete the test page" | deleted |
| - | Q9 "it says why you must leave" | "non problem - remove this" | off the list; the sentence is still in the game |
| N1 | the full-time screen | asked 05:08 (pick: keep it) | waiting |

Built ahead, to show him when we reach them:
- **N2** cup draw: the results board no longer names your next opponent before the draw, and the draw has a bowl of balls. Nothing else needs cutting: 77% of matches go feed, then Home (1,438 matches measured).
- **N3** Deadline Day: opens on the news (your club, then the three dearest deals), all clubs one tap away.
- **N4** contract offer: a real offer from how good you are and what your club pays; the cards add 4% each; never a pay cut. A man who stays at his first club all the way to the Championship earned £200 to £280 a week, now £1,770.
- **N6** captaincy: the team bar's line is 70 (was 78), and the phone's Relations page shows the armband, how close you are and what is next. Measured on robot careers: with the Team game every fourth match, captain by season three or four for 17% to 58% of matches; never playing it, still rarely.
- **O1** (with W14): the Goals tab, filmed with a goal playing (16 s).
- **O5** two copies of the seasons page: the spare one on the retirement test page is gone, that page now shows the game's own Stats page. Needs no answer.
- **O15** the phone's texts: 138 lines (lib/star/phoneLines.ts), about your real last match, your deal, who is next and how tired you are.
- **O18** (with O19, O25, V4, V6), the slower climb. His words, 28 Nov 2026: "being a 99 should take years and years". Every skill now has 90 levels in three sets of 30 (was 30 levels), stars are worth less the better you are (76 after the first set, 88 after the second, 99 after the third), and goals and trophies lift your rating more slowly but never stop counting. Old saves keep every point they have. Measured on robot careers of 20 seasons, again on 25 Dec with the automatic rest: a man who trains every week and buys a can whenever he is tired was a 100 in season 4 and is now a 99 in season 7; the same good player with no cans was a 99 in season 8, now season 18; an average one was a 99 in season 10, now never (94 at the end). All of them reach the Premier League at 20 to 22. Real players, 25 Dec: the keenest had done 32 to 35 levels after one season, most 6 to 19. The second set turns each picture to the other side, the third swaps side every level and stands wider. Fixed on the way: on long shots you and the ball were hidden under the label at the bottom; Vision showed the same picture again within three levels; a kick that went between the cones but too high only said "missed" (now "TOO HIGH"); the pitch vanished the moment you scored in a drill; in Pace two messages sat on top of each other. The captain's line moved with it (2.8 stars, was 3.2) so the armband still comes in the same season.
- **O25** Rest: nothing left to decide. Since 24 Dec rest is automatic (every free day gives energy back by itself), so there is no rest button to use or forget.
- **O20** the five 2D drills, filmed at level 1 and a harder level (52 s, one reel). **Over the Wall could not be passed from level 2 up** since the kick speed changed on 26 Oct 2026; fixed (lib/star/kindRules/freeKick.ts, test tests/star/freeKickDrill.mts). First-try pass rates of a good player now: free kick 97% at level 1, 78% at 15, 47% at 30. The Gauntlet and Pick the Pass were checked with their own test players and are passable to the top (level 21 to 30: 37% and 34% a try). Eight newer through balls had never been checked for Pick the Pass; checked now, its test passes again.
- **O21 and O23** the six relationship games, filmed. The manager's penalties, the extra session and the woodwork challenge were 1,026 to 1,178 px tall on an 844 px phone, so the manager's words, the target and the scores were off the top; now each is one phone screen, in the training green, with your own player in your club's kit (he was a stranger in plain blue).
- **O26** the 22 old dilemmas (switched off): shown next to a life story. Pick: drop them, the stories replace them.
- **O29** the old press conference (switched off): shown next to the story press room. Pick: drop it.
- **O31** (with V11, V14, V17), one of each thing. His words, 28 Nov 2026: "instead of 5 tiers of every item — 1 for a lot of them, just DIFFERENT items that cost more or less"; "money must match prices better across divisions". 33 things, £90 to £10m, each dearer one gives more fame; boots and cans stay as they are. £100,000 used to buy 27 of the 33 and 21 of the 40 fame there is; now 17 things and 13 fame. A star career still has the jet and the island to save for in season 20. New pictures of all 33 (the live shop had lost its good ones). Every thing does what it says: a TV, console, gaming PC, speakers, tablet or painting you buy now stands in your home, a better home rests you more, the best cars are parked first, and a villa or island owner no longer has the smallest garden. The Buy button is always on the screen, on small phones too. Old saves keep what they have. Closed on the way: five cheap gadgets at their top level gave 180,000 star points for £28,000.

Merged on 25 Dec, 06:24: his two "Turn on" answers (W26 the bug fixes, W10 the faster feed) are on for every player on the Harry branch (`LEO_LIVE`, lib/star/leoUpdate.ts). Not live until he says push. Found while checking: refreshing in the middle of a TRANSFER talk gives a new random first offer, so a player could reroll it.

Found on the way, not on the list yet:
- **In the 2D match every man has the same baked body**, so everyone has black hair and brown skin, you too, whatever you chose at the start (lib/star/sprites.ts: the kit is tinted, skin and hair are not). Belongs next to F2 "Your style" (the other half of the alphabet).
- Trophy pictures in public/star/trophies are real-world trophies and are still on eleven screens (trophy cabinet, awards, Hall of Fame and others). Harry's rule is our own trophies.
- The page /admin/new-look has no admin lock (the team board's own test says so).
- NS-Flash, "the speed boot", gives no speed: pace on boots does nothing in the game, so it is worse than every other pair. Idea: let it count in the run after a pass and in the dribble.
- At high wages the Basic can costs twice the Premium can (£12,672 against £6,336 for a man on £6,336 a week), so the names mislead.
- A Private Jet (£7m) shows nowhere unless you own the estate or the island.

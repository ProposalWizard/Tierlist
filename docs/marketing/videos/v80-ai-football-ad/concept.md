# v80 ChatGPT vs Claude: Who Makes the Better Football Advert? (concept, 25 Dec 2026)
Harry: "Making a nike ad with claude vs astra". Later: "don't use higgsfield for any videos also - just build - the testing ones aren't even voiceover so can be built in full".

**The idea:** ChatGPT and Claude each direct a 30-second football advert. Both get the same message and the same folder of 3D footballers. You watch both without knowing who made which, and vote A or B.
**No voiceover.** Words on screen, music and the two adverts do the work.
**Status:** the kit, both messages, the edit and the Short are built. **Claude's advert is made, both tries.** ChatGPT's place is empty until Harry runs Codex.

## Verdict: GAP inside a hot topic, with one warning
MEASURED from 10 YouTube searches (178 videos, 25 Dec, run for the thumbnail lab). I counted by the words in the titles. Search moves between runs, and I did not watch the videos.

| Question | Answer |
|---|---|
| Has it been done? | **No.** 0 videos of ChatGPT v Claude making an advert of any kind. Closest: "ChatGPT vs Claude Motion Graphics (Scary Good)", 122K, two months old |
| Do people watch ChatGPT v Claude? | **Yes.** 40 videos, middle one 220K, 12 of them from the last 30 days. Best: chess 4.8M, FIFA 27 1.7M, Rocket League 1.1M |
| Do people watch Claude making animation? | **Yes, right now.** 23 videos, middle one 215K, and 19 of them are from the last 30 days |
| Do people watch AI football adverts? | **No, and this is the warning.** 6 videos, middle one about 500 views, best 53K. All of them are "how I made it" |
| Did something just happen? | NOT CHECKED. A versus video does not need it |
| What do people search for? | "ai nike ad", "ai nike commercial" and "nike's ai powered commercial" come up on YouTube and on Google (autocomplete, 25 Dec, from `kit/upload.md`) |

**What that means:** the versus and the vote sell this video. The advert is only what they compete at. So the title starts with ChatGPT vs Claude, and the first line on screen asks you to guess.

## Title and thumbnail
All the titles are in `kit/upload.md`.
1. **ChatGPT vs Claude: Who Makes the Better Football Advert?** <- the pick. It matches the series and the thumbnail lab
2. One of These Adverts Was Made by ChatGPT. Which One?
3. ChatGPT vs Claude Make a Football Advert (Blind Test) <- the one to test against it. Four of the 1M+ videos in the search are called "ChatGPT vs Claude (vs Gemini) Make ..."

**Thumbnail:** the lab made 13 (`thumb-feed.json`, pictures in `.recordings/thumbs/v80-ai-football-ad/`). Its top pick is c06: two overhead kicks, "PICK ONE". Use the copy with ChatGPT on the left, and never c05, c10 or c13: they give the answer away. The reasons are in `kit/upload.md`.

## Why anyone watches to the end
- You guess who made which in the first 6 seconds, and you only find out in the last 15.
- Halfway through you learn that you just saw their second try, and you see what each one changed.
- There is a reason to comment twice: which is better, and which one ChatGPT made.

## The two rounds
| Round | Message (every word is in `kit/PROMPT.md`) | What comes out |
|---|---|---|
| 1 | "Direct a 30-second football advert." Plus what I want, and the rules | The first try, kept in `first-film` |
| 2 | "Find its three weakest moments and fix them." | The film we show, and three lines on what it changed |

There is no message 3, and nobody helps. Whatever comes out is what we show.

## How it is judged
**The viewer decides.** We do not name a winner. The comments do.
Before the vote we show five things that anyone can check:

| Check | How it is measured, the same for both |
|---|---|
| The first time you see his face | First moment his face is turned to us, big enough to make out (he is about half as tall as the picture) and with light on it. A black outline is not a face |
| The drop | The biggest jump in sound that lands on a big change in the picture (a cut or a flash) |
| How long a shot lasts | The middle one of all its shots |
| Does he come back at the end? | Is he in the picture in the last 5 seconds |
| The last line | Its own words |

A tool measures them (`edit/take-in.mjs`). Then somebody looks at the pictures before any number goes on screen.
The rules were fixed before either advert was measured, all but one word: "with light on it" came after I had seen 24 stills of Claude's film, where he stands as a black outline 2 seconds before his face shows. ChatGPT's film did not exist yet, and it gets the same rule.
For scale, the Nike AI film we studied (G1, not shown in the video): first face 6.5 s, drop 12.5 s, middle shot 1.3 s.

## The video, about 2:50
| Time | On screen |
|---|---|
| 0:00 | Four cuts, A and B. "ChatGPT directed one of these adverts." "Claude directed the other one." |
| 0:07 | The shared kit: same players, stadium, boot, weather, moves and music |
| 0:12 | The message they both got. The score of the series so far, for 2 seconds |
| 0:22 | Half a second of quiet. **Film A**, all of it |
| 0:54 | Half a second of quiet. **Film B**, all of it |
| 1:25 | "Which one did ChatGPT make?" |
| 1:30 | "You just saw their second try." The second message, then before and after, three each |
| 1:56 | The five checks, then the table |
| 2:25 | "Which advert is better?" 8 seconds to vote |
| 2:33 | Half a second of quiet. The reveal: the name, the model, and its idea |
| 2:41 | THE SERIES: the score so far, and "THE COMMENTS DECIDE THIS ONE" |
| 2:44 | "Did you guess right?" Discord. **"Follow for more."** |

If Harry films both screens, 5 more seconds go in at 0:22: both of them at work, side by side.

**Nothing in it may hint at the answer before 2:33:**
- A is white and B is violet. Yellow and light blue were too close to Claude's orange and ChatGPT's green.
- The names, the models and the makers' colours come next to the films in the reveal, not before.
- ChatGPT is named first every time, like in the title. At 0:18 the video says that a coin decided which AI goes first.
- The letters A and B, our small print and every other word of ours stand outside the picture. Claude's film opens with black bars and goes to the full picture at 11.2 seconds, and nothing of ours touches it either way.
- Claude's film says THIS FILM WAS MADE BY AN AI. The message asked for that, and it does not say which AI.
- The video's own music is in neither advert. Claude's film drops on a song from the kit, so our first cut, which opened on that same song, made Film A sound like the house favourite.
- The opening shows no face and no drop. Those belong to the films.

**The Short, 39 seconds, same day:** "A or B?", 16 seconds of each film, one question (`edit/build_short.py`). Both by one rule: from the cut nearest to 5 seconds before its own drop. It does not say who made which. Shots by second: `short.md`.

## The Nike question
**My advice: no Nike in either advert and none on the thumbnail. In the title, only as "Nike-Style", and only if Harry says yes.**
1. The adverts are for HALFTURN, a brand we made up. A title that says "Nike ad" would not be true. "Nike-Style" is as far as I would go.
2. The case for using the word: people do type "ai nike ad". The case against: four of the six AI football adverts in our search have Nike in the title, and they got 53K, 11K, 701 and 192 views. The word alone does not make a video big.
3. No swoosh, no slogan and no copied Nike scene. The message to both AIs says so.
4. HALFTURN gives the viewer a fair test: which advert made you remember a name you had never heard?

A web search on 25 Dec found no football boot brand called Halfturn. That is not a trademark check.

## Is it fair? What we say out loud
- **Claude built the kit.** Another Claude chat made the folder, the guide and the two messages. ChatGPT gets every file and the same guide. The video says this at 0:07.
- **How Claude's film was made.** There are two ways, and the description must match the one we use (`kit/upload.md` has both):
  1. *The one in the edit now.* A new Claude helper got only the unpacked zip and the same messages. It runs inside our own project, so our general project notes were in its view. It was told to ignore them and stay in its folder.
  2. *The cleanest one.* Harry pastes the same messages into a new chat in his own Claude app, with the same zip, and films it. This also gives matching footage of both screens. The edit takes either.
- **ChatGPT's film comes from Harry's Codex, and nowhere else.** Until it is here, its place in the edit is an empty panel.
- **Who is Film A?** A computer flipped a coin before either advert existed. It is written in `edit/edit.json`. Do not flip it again.
- Both adverts are set to the same loudness, and shown whole at 92% of the screen, so our letters stay off them. Nothing else in them is touched.

## Honest risks
1. **It could look like a cartoon next to real adverts.** The players are 3D cartoons. That is the point of a shared kit, but some people will leave.
2. **One film could be broken or dull.** We show it anyway. If one is broken, that is the story, and the title still holds.
3. **One go each is luck as well as skill.** The description says so.
4. **"You used Claude to build it."** True, and it will be in the comments. The answer is on screen at 0:07.
5. **Two 30-second films with no voice can drop viewers.** If the graph falls at 0:25, the Short is the rescue.
6. **ChatGPT may find the kit harder.** The guide was written for both. I could not test it in Codex.

## Files
| What | Where |
|---|---|
| The kit both AIs get | `.recordings/v80-ai-football-ad/halfturn-starter.zip`, built by `scripts/marketing/halfturn-starter/` |
| Both messages, and Harry's five steps | `kit/PROMPT.md` |
| What Harry does, and how long it takes | `kit/FILM.md` |
| Title, description, tags, pinned comment | `kit/upload.md` |
| The Short: shots, words and the one command | `short.md` |
| The edit and its two empty places | `edit/` |
| Our own example of what the kit can do. **Not an entry** | `proof-film/` |

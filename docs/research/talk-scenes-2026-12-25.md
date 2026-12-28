# What makes a conversation look alive (25 Dec 2026)

For the talk scenes. Each line: what the source says, then what we do with it. A number without a source is ours, and says so.

## Where people look

| Found | Source | In the game |
|---|---|---|
| Speakers look at the other man 20 to 65% of the time; listeners 30 to 80% | Ho, Foulsham, Kingstone 2015, [PLOS ONE](https://pmc.ncbi.nlm.nih.gov/articles/PMC4550266) | The listener watches more than the speaker; both look away and come back |
| A speaker starts with his eyes away and brings them back about 0.7 s in; he looks at the other about 0.4 s before he ends | same | `talkRig.ts`: away for 0.6 to 0.95 s at the start of a long line, never away in the last half second |
| A shared look is comfortable for 3.3 s (give or take 0.7) | Binetti 2016, [Royal Society Open Science](https://pmc.ncbi.nlm.nih.gov/articles/PMC4968459) | Nobody stares: eyes leave after a few seconds, longer away with shame or grief |
| Looking away reads as thinking, and keeps the turn | Andrist and others 2013 (DOI 10.1007/978-3-642-40415-3_22), 2014 (DOI 10.1145/2559636.2559666) | He looks off in the middle of a long line |

## Timing

| Found | Source | In the game |
|---|---|---|
| The gap between two speakers is about 0.2 s, in ten languages | Stivers and others 2009, [PNAS](https://pubmed.ncbi.nlm.nih.gov/19553212/) | His face starts to answer before your line is over |
| Planning a reply takes over 0.6 s, so people plan while they listen; a long gap reads as "no" | Levinson and Torreira 2015, [Frontiers](https://www.frontiersin.org/articles/10.3389/fpsyg.2015.00731/full) | The listener acts from half way through the line (ours: 50 to 65%) |

## Shots

| Found | Source | In the game |
|---|---|---|
| Stay on one side of the line between two people | [Adobe](https://www.adobe.com/creativecloud/video/discover/what-is-the-180-degree-rule) | `talkCamera.ts` never crosses it |
| A cut between two near-equal angles jumps: move 30 degrees or change size | [30-degree rule](https://en.wikipedia.com/wiki/30-degree_rule) | Every cut changes size or side |
| Modern shots last 4 to 6 s | [StudioBinder](https://studiobinder.com/blog/how-does-an-editor-control-the-rhythm-of-a-film) | About a line a shot; a long line may move in slowly |
| Over the shoulder ties two people together; a single cuts one off | [StudioBinder](https://www.studiobinder.com/blog/over-the-shoulder-shot/), [No Film School](https://nofilmschool.com/blocking-a-conversation), [Videomaker](https://www.videomaker.com/article/c06/17657-how-to-shoot-dialogue-scenes/) | Over the shoulder is the home shot; the single is for the line that matters |
| On a tall phone stack the two, the listener low in front (a vendor's opinion, not a study) | [Morphic](https://morphic.com/resources/shots/over-the-shoulder-vertical) | Upright framing has its own numbers |

## How the big games do it

- The Witcher 3 made most of its dialogue scenes (about 35 hours) with a generator, then a team of 14 polished them: [PC Gamer](https://pcgamer.com/most-of-the-witcher-3s-dialogue-scenes-was-animated-by-an-algorithm), [GDC talk](https://www.gdcvault.com/play/1023285). Ours is the same idea: a line and a tone become a face, a move and a shot; the writer may overrule it.
- Telltale put the choice and the face that hears it ahead of everything else: [Game Developer](https://gamedeveloper.com/design/q-a-turning-a-telltale-game-into-a-telltale-experience-).

## Reading

160 to 180 words a minute is easy, over 200 is hard for many ([BBC guide, summary](https://clevercast.com/bbc-subtitling-guidelines)). Ours: about 180 a minute for a short line, a little over 200 for a long one, and a tap goes on. The long lines are at the edge: worth slowing if anyone says they are hurried.

## Not settled

Exact seconds in the two Andrist papers were not readable, so none are quoted. Nobody has watched our scenes on a phone yet.

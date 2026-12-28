# How to change the story

The story mode is a film script in plain text: `lib/star/storyMode/script/ch1.txt` to `ch8.txt`, one file a chapter. Change any words you like. Then, for a developer or Claude:

```bash
npx tsx scripts/story-mode/build.mts
```

It reads the script, plays the whole story 1,500 times with random answers, and says what is wrong in plain words (a line too long for a phone, an ending nobody can reach, an answer that leads nowhere). To read one route like a book:

```bash
npx tsx scripts/story-mode/read.mts lies all
```

(`truth` instead of `lies` for the honest route; a number instead of `all` for one chapter; `chips/tell` picks an answer.)

## What a line looks like
| You write | What it is |
|---|---|
| `MARV: It's wet.` | He says it |
| `MARV (grin): It's wet.` | With a face: neutral, smile, grin, elated, proud, determined, focused, tense, sad, crying, angry, shocked, disappointed, smirk, eyes-closed |
| `LEN (phone): Hello?` | Heard, not seen. Also `(telly)`, `(shout)`, `(quiet)` |
| `> He's got no shoes on.` | Words on the screen nobody says: one thing the camera can see |
| `[cam close marv]` | For the 3D only, never shown |
| `[wait 1.4]` | A silence of 1.4 seconds |
| `// a note` | For us, ignored |

## A question
```
CHOICE chips 12
- Not really. -> no {lies+1}
- He thinks I'm you. -> tell {told=chips, trust+3}
- Leave the chips. | - -> leave
- ... -> quiet {lies+1}
= no
MARV: Not really.
= tell
MARV: Who does?
JOIN
```
`CHOICE`, a name, and how many seconds on the clock (leave it out for no clock). Only put a clock on a question that has a `...` answer: at zero he says nothing. The five questions that settle the ending never have one. Each answer: the words on the button, then `->` and a short label. `button | what you really say` when they differ, `| -` when you do it without a word, `...` for saying nothing. `{lies+1}` is what the story remembers. Then what happens after each label, and `JOIN` where they meet again.

People can quote you later: `{said.chips}` becomes the words you used.

## Only sometimes
`IF told and trust>=3` … `ELSIF named` … `ELSE` … `ENDIF`. A whole scene: `when: !told`. `!` means not. `picked.pen=take` means that answer was picked.

## A football match
```
MATCH debut | pitch | floodlit | Kingsmoor City v Tarnwick | 1-1 | #39
* last | 90 | you | left | 0.45 | Last minute. It falls on your left.
```
Place, light, title, score as you join, shirt number. Then one line per chance: a name, the minute, who you play as, what kind (left, right, either, pass, penalty, dribble), how hard (0 easy, 1 very hard), and the words the player reads before he kicks (say "MARV." first when he plays as Marv; never a note to us). `PLAY debut` starts it inside a scene. Afterwards `debut.last` is true if it went in and `debut.goals` is how many did.

## How they talk
`docs/life/HOW_PEOPLE_TALK.md`: short, answers sideways, the big thing hidden in a small one, a joke where the feeling is, nobody explains himself. A spoken line stays under 175 letters, a button under 40.

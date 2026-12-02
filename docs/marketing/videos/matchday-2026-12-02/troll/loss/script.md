# Matchday troll · LOSS cut · Newcastle v Man United, Wed 2 Dec 2026 (20:15)

Post this one only if United lose. Format from @jogaboquizo's "Can Man United keep a clean sheet against a team with no players?"
(decoded in `.recordings/troll-ref/`): an absurd test in a football game, deadpan captions, United still fail.
1080×1920, 30 fps, 23.5 s. File: `knowitball-troll-loss.mp4` (sample score 2–0). Contact sheet (every 0.5 s): `contact-sheet.jpg`.

## Post copy
- **Shorts / TikTok title:** Can Man United score against a team with NO players? 😭
- **Caption:** Tonight wasn't a one-off. We gave United an empty pitch in our game: no keeper, no defenders, nobody. It still finished 0–0. ❤️ if you saw this coming. Join the Discord: discord.gg/4kvXDZRBnh
- **Hashtags (5):** #manutd #newcastle #premierleague #football #footballgame
- **Pinned comment:** Who should United sack next? 👇 Every shot is real gameplay from our game. Play it and tell us what to add: discord.gg/4kvXDZRBnh

## On screen
- Fixed top line (comment bait, whole video): **Who should United sack next? 👇**
- Small tag, whole game part: "made in our game · knowitball"
- Segments: still 0.0s · clip 3.9s · clip 8.4s · clip 12.0s · still 16.5s · ft 18.7s · end 21.1s

| t (s) | Caption |
|---|---|
| 0.0 | Can Man United score |
| 0.6 | against a team with |
| 1.1 | NO players? |
| 2.4 | No keeper. |
| 2.9 | No defenders. |
| 3.4 | Nobody. |
| 4.0 | Penalty. No keeper. |
| 7.4 | Wide. |
| 8.5 | Fine. Open play. |
| 11.2 | Wide. Again. |
| 12.1 | Last chance. |
| 15.1 | The post. |
| 16.5 | Board: **MAN UTD 0–0 NOBODY** (FT) · "❤️ if you saw this coming" |
| 18.7 | Score card: TONIGHT · **NEWCASTLE 2–0 MAN UNITED** (the placeholder) · "Even nobody got a point off them." |
| 21.1 | End card (Discord) |

## Post it tonight (one command)
At full time, in a cloud session on branch Harry (score Newcastle first):

```bash
scripts/matchday/troll.sh loss "2–1"     # writes loss/knowitball-troll-loss.mp4 with "Newcastle 2–1 Man United"
```
About 2 minutes. The mp4 in this folder shows a SAMPLE score (2–0). Leave the sound as it is: it is only the game's own
kick and post sound, so Harry's trending sound goes on top in the app.

## How it was made (all real match-engine footage, one-engine rule)
- Filmed on `/star-troll-dev` (filming-only test page): `EnginePlay` (the real match), Man United at home in red (seed 18),
  opposition taken off the pitch with the existing dials only: `scene.keeper = false` (scenePicture.ts benches the keeper) and the
  opening picture's defenders left out. No engine change. Frame by frame with `scripts/film/vclock.mjs` (`build/film.mjs`).
- Every shot is a real drag + strike in the real game; WIDE / OVER / POST / GOAL are the game's own result and its own pop-up.
- Takes (cropped engine frames + their game sound): `build/takes/*.mp4`. Cut list: `build/cuts.py`. Drawing: `build/compose.html`.
- No real badges or player photos (RUL-KIB-003): drawn players, club names only.
- Safe area (FACT-KIB-019, x 64–940, y 270–1420): bait line y 276–346, captions y 760–1000, board y 795–965, score card y 560–1360,
  end card y 290–1310, "made in our game" tag y 1262–1312. The game picture runs below 1420 at the start of a penalty run-up
  (the drawn player stands at the bottom of the box); he runs up into the box within a second.
- Sound (RUL-KIB-010): no added effects, no crowd, no voice. Only the game's own sounds on the frames they belong to,
  checked with `listen`: kick 6.37 s (penalty struck), kick 9.97 s (open-play shot), kick 14.23 s and post 14.97 s (ball hits the post).
- End card copied from v21b (RUL-KIB-009): logo, JOIN THE DISCORD discord.gg/4kvXDZRBnh, knowitball.co.uk/beta, FOLLOW FOR MORE.
  No voice, so nothing is said; the card's words carry "Follow for more." (RUL-KIB-005).

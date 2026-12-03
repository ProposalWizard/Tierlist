# Matchday troll · WIN cut · Newcastle v Man United, Wed 2 Dec 2026 (20:15)

Post this one only if United win. Format from @jogaboquizo's "Can Man United keep a clean sheet against a team with no players?"
(decoded in `.recordings/troll-ref/`): an absurd test in a football game, deadpan captions, United still fail.
1080×1920, 30 fps, 24.1 s. File: `knowitball-troll-win.mp4` (sample score 0–1). Contact sheet (every 0.5 s): `contact-sheet.jpg`.

## Post copy
- **Shorts / TikTok title:** United finally won… but can they beat a team with NO players?
- **Caption:** United won! So we tested them against an empty pitch in our game: no keeper, no defenders, nobody. Took them three goes. ❤️ if it's two in a row. Join the Discord: discord.gg/4kvXDZRBnh
- **Hashtags (5):** #manutd #newcastle #premierleague #football #footballgame
- **Pinned comment:** Fluke or turning point? 👇 Every shot is real gameplay from our game. Play it and tell us what to add: discord.gg/4kvXDZRBnh

## On screen
- Fixed top line (comment bait, whole video): **Fluke or turning point? 👇**
- Small tag, whole game part: "made in our game · knowitball"
- Segments: still 0.0s · clip 3.9s · clip 8.4s · clip 12.7s · still 17.1s · ft 19.3s · end 21.7s

| t (s) | Caption |
|---|---|
| 0.0 | United finally won… |
| 0.6 | can they beat a team |
| 1.1 | with NO players? |
| 2.4 | No keeper. |
| 2.9 | No defenders. |
| 3.4 | Nobody. |
| 4.0 | Penalty. No keeper. |
| 7.4 | Wide. |
| 8.5 | Again. |
| 11.6 | Over. |
| 12.8 | Third time lucky? |
| 16.0 | IT'S IN. |
| 17.1 | Board: **MAN UTD 1–0 NOBODY** (FT) · "❤️ if it's two in a row" |
| 19.3 | Score card: TONIGHT · **NEWCASTLE 0–1 MAN UNITED** (the placeholder) · "Enjoy it. Seriously." |
| 21.7 | End card (Discord) |

## Post it tonight (one command)
At full time, in a cloud session on branch Harry (score Newcastle first):

```bash
scripts/matchday/troll.sh win "2–1"     # writes win/knowitball-troll-win.mp4 with "Newcastle 2–1 Man United"
```
About 2 minutes. The mp4 in this folder shows a SAMPLE score (0–1). Leave the sound as it is: it is only the game's own
kick and net sound, so Harry's trending sound goes on top in the app.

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
  checked with `listen`: kick 6.37 s, kick 10.83 s, kick 15.13 s, net 15.89 s (GOAL at 16.0 s).
- End card copied from v21b (RUL-KIB-009): logo, JOIN THE DISCORD discord.gg/4kvXDZRBnh, knowitball.co.uk/beta, FOLLOW FOR MORE.
  No voice, so nothing is said; the card's words carry "Follow for more." (RUL-KIB-005).

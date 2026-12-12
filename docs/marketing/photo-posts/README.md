# Photo posts (Facebook / Instagram feed)

One still picture, 1080 x 1350 (4:5), in the Knowitball look. Four kinds, like FotMob's page:

| Template | What it is |
|---|---|
| `stat` | A tweet-style white card with one sentence, over a photo |
| `score` | Two badges, the score, "Full time", scorers if you have them |
| `rating` | A big photo with a small ratings card (name, rating, goals) |
| `profile` | Name plus a strip of facts: age, height, country, value |

## Make a post

1. Copy an example from `examples/` and change the words.
2. Run:

```
python3 docs/marketing/photo-posts/build.py docs/marketing/photo-posts/examples/stat.json
```

3. The picture lands in `.recordings/photo-posts/out/<file name>.png`. Add `--out my.png` to save it somewhere else.

## Photos: the rules

- Every template has a photo slot. Add `"photo": "my-photo.jpg"` (a path next to the JSON file, or a full path).
- Use only photos we own or made. **Never agency match photos. Never player photos downloaded from the web.**
- No photo? Leave `photo` out. The slot gets a designed background: the kit colour, the house gradient and a big faint badge.
- `"photo_focus": [0.5, 0.35]` picks the part of the photo to keep (left-right, top-bottom, 0 to 1). Optional.

## Fields every template takes

- `template`: `stat`, `score`, `rating` or `profile`.
- `photo`, `photo_focus`: see above. Optional.
- Badges are file names in our club-logos store, e.g. `arsenal`, `chelsea`, `tottenhamhotspur`, `manchesterunited`, `liverpool`, `manchestercity`, `coventrycity`. They download once to `.recordings/photo-posts/badges/`.
- Colours are `[red, green, blue]`, e.g. Arsenal `[219, 0, 7]`.
- Anything starting with `_` (like `_note`) is ignored. Use it to say where a fact came from.

## stat

| Field | Meaning |
|---|---|
| `text` | The sentence. Put `**` round words to make them bold. Emoji work. |
| `badges` + `colours` | Two clubs: both badges show in the slot, "A V B". Or use `badge` + `colour` for one club. |
| `source` | Small line under the card, e.g. "Source: Wikipedia". Optional. |
| `name`, `handle` | Card header. Default "Knowitball", "@knowitball". |
| `text_size` | Default 50. Make it smaller for a long sentence. |

```json
{
  "template": "stat",
  "text": "Arsenal have won **75** of 178 league North London derbies. Spurs have won **55**. 👀",
  "badges": ["arsenal", "tottenhamhotspur"],
  "colours": [[219, 0, 7], [19, 34, 87]],
  "source": "League games only. Source: Wikipedia"
}
```

## score

| Field | Meaning |
|---|---|
| `competition`, `date` | The top line, e.g. "Premier League · 23 Nov 2025". |
| `home`, `away` | Each has `name`, `badge`, `colour`, `score`. |
| `home.scorers`, `away.scorers` | Optional list, e.g. `["Saka 12'", "Saka 88' (pen)"]`. Up to 5 each. Leave out if not checked. |
| `status` | Default "FULL TIME". Could be "HALF TIME". |

```json
{
  "template": "score",
  "competition": "Premier League",
  "date": "23 Nov 2025",
  "home": {"name": "Arsenal", "badge": "arsenal", "colour": [219, 0, 7], "score": 4},
  "away": {"name": "Tottenham", "badge": "tottenhamhotspur", "colour": [19, 34, 87], "score": 1}
}
```

## rating

| Field | Meaning |
|---|---|
| `player` | Name on the card. |
| `rating` | A number like 8.7. Colour: blue 9+, green 7+, orange 6+, red under 6. |
| `badge`, `colour` | The player's club. |
| `match` | Grey line, e.g. "Arsenal 4-1 Tottenham". |
| `goals`, `assists` | Numbers. Shown as balls and boots. |
| `tag` | Gold label above the card, e.g. "Player of the match". Optional. |

With no photo, the player's name fills the slot in big faint letters.

```json
{
  "template": "rating",
  "player": "Player Name", "badge": "arsenal", "colour": [219, 0, 7],
  "rating": 8.7, "match": "Home 0-0 Away", "goals": 2, "assists": 1,
  "tag": "Player of the match"
}
```

## profile

| Field | Meaning |
|---|---|
| `player` | Big name. |
| `subtitle` | Gold line under it, e.g. "Arsenal · Winger". |
| `badge`, `colour` | The club. With no photo, the badge sits in the slot. |
| `facts` | Up to 4 boxes: `{"label": "Age", "value": "24"}`. Add `"small"` for a line under the value. |

```json
{
  "template": "profile",
  "player": "Player Name", "subtitle": "Club Name · Position",
  "badge": "arsenal", "colour": [219, 0, 7],
  "facts": [
    {"label": "Age", "value": "00"}, {"label": "Height", "value": "000 cm"},
    {"label": "Country", "value": "Country"}, {"label": "Value", "value": "£00m"}
  ]
}
```

## Facts

Only post facts we have checked. Put the source in `_note` (and in `source` on a stat card).
The `rating` and `profile` examples are placeholders, not real players.

## Premier League round: fixtures or results (`pl_round.py`)

One 1080 x 1350 picture with every game of a matchweek, in the same look (Harry, 12 Dec 2026).

- **Fixtures:** `python3 docs/marketing/photo-posts/pl_round.py docs/marketing/photo-posts/examples/pl_fixtures_mw15.json`
- **Results:** copy `examples/pl_results_mw15.json`, change the games, fill each `"score": [home, away]`, run the same command.
- **Results, fastest:** add `--espn` and ESPN fills the scores of finished games. Then check every score against a second source (BBC Sport or Sky) before posting.
- A game with no score shows an empty pill (not played yet).
- Team names are the short names in `TEAMS` at the top of the script (Spurs, Palace, Forest, Man United). Add a club there with its ESPN team id when one is promoted.
- The picture lands in `.recordings/pl-images/<json name>.png`. `--out` saves it elsewhere.

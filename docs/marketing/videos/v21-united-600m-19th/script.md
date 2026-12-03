# v21 · Man United spent over half a billion… and they're 19th

Topical short for Wed 2 Dec 2026, to post before Newcastle v Man United (20:15). Same pipeline and house look as v17c.
1080×1920, 30 fps, 25.9 s, -14.0 LUFS (true peak -1.2 dB), 14.2 MB. Captions: **CS-1** (Schibsted Grotesk 700, one word at a time, y 470).
Voice: ElevenLabs v4 through Higgsfield, preset voice **Callum** (same as v17c). Music: `public/star/music/05-under-the-cosh.mp3`.

**Why "over half a billion", not "£600m":** the sources disagree (£568m, "over £600m", €649.4m ≈ £560m). Every figure we could check is above £500m;
we could not confirm "£600m" from a second source. So the voice and the screen say "over half a billion" / "OVER £500M". Details in `credits.md`.

## Script

| Time | Voice-over | On screen | Sound |
|---|---|---|---|
| 0.0–5.6 | Man United spent over half a billion pounds on players… and they're in the relegation zone. | Old Trafford from space, zooming in; United badge (0.1) → gold "£500M+" stamp, "SPENT ON PLAYERS" (1.3) → the four signings pop in (3.0) → hazard-striped "RELEGATION ZONE" band, badge drops into it, "19TH" sticker (3.8) | Hit on frame 1 and on "half", whoosh, hit on "relegation" |
| 5.6–9.8 | Šeško. Mbeumo. Baleba. Cunha. | One beat each (~1.1 s): cut-out over Old Trafford, surname in gold above, fee stamp, "from <club> · year", running TOTAL bar counting up: £73.7M → £144.7M → £214.7M → £277.2M | Hit + coin per name |
| 9.8–12.8 | And that's only four of them. | 12-tile grid: the four faces, then 8 grey "unnamed" tiles and "+8 MORE"; the total spins past £277.2M and lands on gold "OVER £500M" (on screen 1.0 s) | Drum roll, ticks, coin on landing |
| 12.8–17.1 | The result? Nineteenth, with one win in twelve games. | Drawn Premier League table, 14th–20th (ESPN, 2 Dec 2026), drop line above 18th; United row turns gold on "nineteenth"; pill "1 WIN IN 12 GAMES"; slow push-in on the bottom rows | Whoosh, hit on 19th, crowd groan |
| 17.1–19.4 | And the man who signed them? Gone. | Name card (no free photo of Wilcox exists): JASON WILCOX · DIRECTOR OF FOOTBALL · APR 2024 – DEC 2026; the four faces under it on "signed"; on "gone" the card is whisked off, a dashed empty frame "LEFT · 1 DEC 2026" | Riser, hit + news sting on "gone" |
| 19.4–22.8 | Which signing was the worst? Comment below. | 2×2 grid of the four with names and fees; a gold ring with "?" hops between them; sticker "COMMENT BELOW ↓" | Pop on "worst", whoosh |
| 22.8–25.9 | Follow for more. (RUL-KIB-005) | End card as v17c: logo, KNOWITBALL, JOIN THE DISCORD discord.gg/4kvXDZRBnh (biggest), knowitball.co.uk/beta, FOLLOW FOR MORE | Full-time whistle, music swells |

Fixed top line from frame 1 to the end: "worst signing? 👇" (small pill, y 172–238). Esri credit sits small under it on every map shot.

## Checks done
- Frame by frame: every 5th frame (155 frames) looked at; the contact sheet is every 15th. Fixed before this cut: surnames hidden by heads, a table title under the "games" caption during the push-in, an arrow covering "19", "OVER £500M" only 0.15 s on screen, the bait grid touching the "worst?" caption.
- Whisper read-back (medium.en) of the final mp4: every line word for word, except the four surnames, which the transcriber cannot spell over the music. On the clean take it heard "Sheshko, Mbilmo, Baleba, Kunya" (right sounds).
- No new visual stretch longer than 1.5 s except the end card (same as v17c). No phrase said twice. One caption font.

## For posting

**Caption (TikTok / Reels):**
Over half a billion spent… 19th in the league 😬 Which signing was the worst? 👇
Join the Knowitball Discord: discord.gg/4kvXDZRBnh
Photos: Werner100359 (CC BY-SA 4.0), Timmy96 (CC0), AFC Bournemouth (CC BY), Bryan Berlin/WikiPortraits (CC BY-SA 4.0), via Wikimedia Commons. Map: Esri.
#manutd #premierleague #football #sesko #mbeumo

**YouTube Shorts title (≤100 chars):**
Man United spent over half a billion… and they're 19th 😬 #shorts

**YouTube Shorts description:**
Šeško £73.7m, Mbeumo £71m, Baleba £70m, Cunha £62.5m, and 8 more signings under Jason Wilcox. United are 19th with one win in 12, and Wilcox left on 1 December. Which signing was the worst?
Join the Knowitball Discord: discord.gg/4kvXDZRBnh
Photos: Werner100359 (CC BY-SA 4.0), Timmy96 (CC0), AFC Bournemouth (CC BY), Bryan Berlin/WikiPortraits (CC BY-SA 4.0), via Wikimedia Commons. Map imagery: Esri, Maxar, Earthstar Geographics.
#manutd #premierleague #football #shorts #manchesterunited

**Pinned comment:**
Šeško, Mbeumo, Baleba or Cunha: who's been the worst for the money? Argue it out in the Knowitball Discord: discord.gg/4kvXDZRBnh

## How it was made (working files in git-ignored `.recordings/v21-work/` and `.recordings/v21-assets/`)
1. Photos from Wikimedia Commons (`credits.md`) → `stylise.py`'s `player()` (cut-out, halftone, paper outline); badges from FotMob → `badge()`; Old Trafford z13/15/17 via `fetch_maps.py` → `mapimg()`.
2. Voice: `python3 voice_requests.py` → Higgsfield `generate_audio_batch` (6 lines, ~2.8 credits); "Follow for more." reused from v17c (same voice). Takes in `vo/`.
3. `python3 build.py WORK` (v17c's, plus per-line `gap` and hand-set word times `at` for the names), then `node render.cjs WORK frames A B` in 250-frame chunks, two-pass x264 at 4.3 Mb/s, audio +1.6 dB through a limiter (-14.0 LUFS).

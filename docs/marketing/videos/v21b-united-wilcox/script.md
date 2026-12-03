# v21b · Man United's director of football has been sacked… finally

Remake of v21 for Wed 2 Dec 2026, to post before Newcastle v Man United (20:15). Harry's notes on v21: more on the Wilcox exit
(curiosity first), safe zones (FACT-KIB-019), and real sounds only (RUL-KIB-010). Hook words are Harry's own.
1080×1920, 30 fps, 26.8 s, -14.1 LUFS (true peak -1.1 dB), 14.9 MB. Captions: **CS-1** (Schibsted Grotesk 700, one word at a time, y 470).
Voice: ElevenLabs v4 through Higgsfield, preset **Callum**. New takes: hook, total, close (4 requests, ~1.8 credits: the first hook
was replaced by Harry's wording). Reused from v21: names, four, table, end. Music: `public/star/music/06-defeat.mp3`, levelled, steady and low.

Table re-checked on ESPN (standings API) at 13:22 UK on 2 Dec 2026: United 19th, P12 W1 D5 L6, 8 pts. Rows 14th–20th unchanged from v21.

## Script

| Time | Voice-over | On screen |
|---|---|---|
| 0.0–3.2 | Manchester United's director of football has been sacked… | An empty director's chair behind a desk; nameplate JASON WILCOX · DIRECTOR OF FOOTBALL (drawn: no free photo of him). Hard cut in on "director" (1.2), gold glint on "football" (1.7). Red **SACKED · 1 DEC 2026** rubber stamp lands on "sacked" (2.70). |
| 3.2–4.3 | (0.68 s beat) **finally.** | "finally" big and gold; the empty chair rolls out of shot (3.84). |
| 4.9–6.7 | But where did he actually go wrong? | A ledger sheet slides over the desk (4.98): SIGNED UNDER WILCOX, four lines of "£ ? ? ?"; a red pen circles the fees on "wrong" and writes WHERE IT WENT WRONG? |
| 6.8–10.8 | Šeško. Mbeumo. Baleba. Cunha. | One beat each (~1.1 s): cut-out over Old Trafford, surname in gold, fee stamped (£73.7M, £71M, £70M, £62.5M), "from <club> · year", TOTAL bar: £73.7M → £144.7M → £214.7M → £277.2M |
| 11.0–12.4 | And that's only four of them. | 12 tiles: the four faces, 8 grey "unnamed" tiles, "+8 MORE" |
| 12.5–15.4 | All in: over half a billion pounds. | The total spins up from £277.2M; gold **OVER £500M** stamped onto the bar on "billion" (14.25), on screen 1.8 s |
| 16.1–19.7 | The result? Nineteenth, with one win in twelve games. | Drawn Premier League table 14th–20th (ESPN, 2 Dec 2026), drop line above 18th; United row turns gold on "19th"; pill 1 WIN IN 12 GAMES; on "games" every other row fades back |
| 20.3–22.9 | So which signing was the final straw? | The nameplate slides back in and is set down (20.57); the four under it with names and fees; a gold ring and "?" hop between them; "straw?" big and gold |
| 23.7–26.8 | Follow for more. (RUL-KIB-005) | End card as v21: logo, KNOWITBALL, JOIN THE DISCORD discord.gg/4kvXDZRBnh (biggest), knowitball.co.uk/beta, FOLLOW FOR MORE |

Gone from v21: the top "worst signing? 👇" pill (it sat at y 172–238, under the TikTok tabs), the white flash on frame 1, the flashes on cuts.

## Safe zones (FACT-KIB-019: x 64–940, y 270–1420)
- Engine constants are the safe box (`L=64, R=940, TOP=270, BOT=1420`); `SAFE=1 node render.cjs …` draws it on every frame.
- `contact-sheet-safe-box.png` = `contact-sheet.png` (every 15th frame) with the box drawn. Every caption, number, name, face, the table,
  the total bar, the question and the end card sit inside it. Only backgrounds and the players' shirts/bodies run past it.
- Fixed on the way: the table's push-in (rows reached x 20 and 1060, so it is now a fade of the other rows), a closing tile row that
  ended at y 1445, the fee stamp's right edge (x 982 → 905), the total bar (y 1354–1486 → 1271–1399), the "1 WIN" pill (y 1480 → 1360).

## Sound (RUL-KIB-010), measured with `listen` on the final mp4
No whooshes, risers, synth hits, drum rolls, crowd, coins, dings or ticks. Every effect is a real object, made with ElevenLabs sound effects
(prompts in `credits.md`), placed from the same event times the picture is drawn from (`timeline.json` → `ev`). Nothing on the cuts, the table or the end card.

| Effect | Attack in the mp4 (s) | Picture event | Event frame (s) | Offset (ms) | Nearest `listen` hit |
|---|---|---|---|---|---|
| stamp-hard | 2.695 | SACKED · 1 DEC 2026 stamp lands on the nameplate | 2.700 | -5 | 2.717 (+17 ms) |
| chair-roll | 3.845 | the empty chair rolls away on "finally" | 3.867 | -22 | 3.843 (-24 ms) |
| paper-slide | 4.985 | ledger sheet slides in over the desk | 5.000 | -15 | 4.830 (-170 ms) |
| stamp-light | 7.018 | ŠEŠKO fee stamp lands | 7.033 | -15 | 7.012 (-21 ms) |
| stamp-light | 8.058 | MBEUMO fee stamp lands | 8.067 | -9 | 8.057 (-10 ms) |
| stamp-light | 9.178 | BALEBA fee stamp lands | 9.200 | -22 | 9.172 (-28 ms) |
| stamp-light | 10.278 | CUNHA fee stamp lands | 10.300 | -22 | 10.275 (-25 ms) |
| stamp-hard | 14.257 | OVER £500M stamp lands on the total bar | 14.267 | -10 | 14.234 (-33 ms) |
| card-flick | 20.577 | Wilcox nameplate slides back in and is set down | 20.600 | -23 | 20.561 (-39 ms) |

"Attack in the mp4" = where the effect's own waveform is found in the final audio (matched filter); offset = attack minus the first
frame showing the event. All 9 are within 25 ms. `listen`'s own hit detector agrees within 40 ms for 8 of 9; the paper slide has a slow
attack it does not mark as a hit (its nearest "hit" is the voice's "But"), so its row relies on the matched filter.
Music: 06-defeat (the game's own loss track), `dynaudnorm` levelled, a 4 dB dip under the voice, no swell, fade in 0.4 s / out 0.6 s.
`listen` (Scribe) read-back of the final mp4: every line word for word, "Šeško" spelled right; the beat before "finally" measures 0.68 s.

## Checks done
- Every 5th frame (161 frames) looked at against the safe box; the hook and the table looked at again after fixes. Frame 1: the chair and
  nameplate, no flash (mean luma 33/255).
- New picture at least every 1.5 s (longest hold: the end card; the hook's longest is 1.2 → 1.7 → 2.7 s steps). Numbers on screen ≥ 1 s
  (each fee 0.9–1.1 s plus the running total; OVER £500M 1.8 s). No phrase said twice. One caption font. No red on red.

## For posting

**Caption (TikTok / Reels):**
United's director of football has been sacked… finally 👀 But where did he go wrong? Which signing was the final straw? 👇
Join the Knowitball Discord: discord.gg/4kvXDZRBnh
Photos: Werner100359 (CC BY-SA 4.0), Timmy96 (CC0), AFC Bournemouth (CC BY), Bryan Berlin/WikiPortraits (CC BY-SA 4.0), via Wikimedia Commons. Map: Esri.
#manutd #premierleague #football #manchesterunited #wilcox

**YouTube Shorts title (≤100 chars):**
Man United's director of football sacked… finally. Where did he go wrong? #shorts

**YouTube Shorts description:**
Jason Wilcox is out (Sky Sports reported it as a sacking; the club said mutual agreement). Šeško £73.7m, Mbeumo £71m, Baleba £70m, Cunha £62.5m and 8 more: over half a billion. United are 19th with one win in 12. Which signing was the final straw?
Join the Knowitball Discord: discord.gg/4kvXDZRBnh
Photos: Werner100359 (CC BY-SA 4.0), Timmy96 (CC0), AFC Bournemouth (CC BY), Bryan Berlin/WikiPortraits (CC BY-SA 4.0), via Wikimedia Commons. Map imagery: Esri, Maxar, Earthstar Geographics.
#manutd #premierleague #football #shorts #manchesterunited

**Pinned comment:**
Šeško, Mbeumo, Baleba or Cunha: which one was the final straw for Wilcox? Argue it out in the Knowitball Discord: discord.gg/4kvXDZRBnh

**Photo credit line:** Photos: Werner100359 (CC BY-SA 4.0), Timmy96 (CC0), AFC Bournemouth (CC BY), Bryan Berlin/WikiPortraits (CC BY-SA 4.0), via Wikimedia Commons. Map: Esri.

## How it was made (working files in git-ignored `.recordings/v21b-work/`)
1. Assets copied from v21 (`.recordings/v21-work/assets`: styled photos, badges, maps, fonts).
2. Voice: Higgsfield `generate_audio_batch`, elevenlabs_v4, Callum; takes in `vo/`. Effects: `sfx/` (ElevenLabs sound-generation, 5 calls).
3. `python3 build.py WORK` (paced VO, word times, events, mix), `node render.cjs WORK frames A B` in 4 parallel chunks,
   two-pass x264 at 4.3 Mb/s, audio +1.6 dB through a limiter.
4. `python3 /home/user/zocial-gen-operations/scripts/listen/listen.py <mp4> <out>` for the sound table.

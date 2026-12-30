# HANDOFF: "Every finish", LEAGUE version (Premier League, Bundesliga, any league)

Give this whole file to an AI and say: "Make the Every finish video for <CLUB>." It must come back with the same video we made for Liverpool, with only the club-specific parts changed. This is the perfected version: Mikey checked it on 15 Dec 2026 and said it needs no further edits. Do not "improve" anything.

Mikey is not a coder. Report in plain English. Say what you SAW (looked at a picture), what you MEASURED, and what you only REASONED. Never say you listened to the audio: you cannot.

## What the video is (the perfect Liverpool one)
One club, one league. One row per year, 2001 to 2026 (26 rows). Each row is a bar that grows from the left to the club's finishing position. The label in the bar is the position ("3RD", "7TH") or "WINNER" for 1st. The club crest pops on the end of the bar. A gold trophy marks position 1 at the right. Position numbers 20 to 2 sit along the top, relegation numbers in red. Vertical lines: last three red, the one above them light red, positions 1 to 6 green (1 is gold and thick), the rest white. The bottom line reads "2001 - <CLUB> - 2026". The Knowitball logo is at the bottom.
- Format: 1080 x 1920, 30 fps, 55.5 seconds, with sound.
- Look: dark club-colour gradient, moving diagonal stripes, a faint crest watermark in the middle, white-on-colour bars, gold year text.
- Timing (do not change): first bar starts 0.1 s in. Each row takes 2.0975 s. The bar grows for 0.95 s, then a pause until the next row. The last bar (2026) lands at about 53.5 s. The video stops 0.86 s after the last row, about 2 s after the 2026 bar lands. Mikey cut the dead time at the start and the end by hand in the old versions. Those cuts are now built in.
- Sound (our own, no copied audio): soft pad, pulse, a swish when a bar starts, a thump and a ding when it lands (the ding is higher for a better finish), a chord for a WINNER row and a chord at the end. It is made in code with a fixed seed, so it is the same every time.

## Pictures to look at (on the Video Board, "Video types" tab)
- ef-league-mid.jpg: Liverpool half built. ef-league-end.jpg: Liverpool finished. ef-league-blue.jpg: Chelsea, to show the colour change.

## Files (all in tools/video-render)
- batch/everyfinish/make.py: the generator. One command per club.
- batch/everyfinish/clubs/<slug>.json: the club's settings (liverpool.json is the model, chelsea.json shows a blue club).
- tally/rows_finish.html: the picture (canvas). Do not edit it for one club.
- batch/ucl/brand.png: the Knowitball logo.
Liverpool through this generator was checked against the perfected video: every frame identical (SSIM 1.000000) and the audio identical.

## Steps for a new club (example: Chelsea)
1. Make `batch/everyfinish/clubs/chelsea.json`:
   `{"name":"CHELSEA","league":"Premier League","title2":"IN THE PREMIER LEAGUE","maxPos":20,"euro":6,"hue":225,"espn":363,"positions":{"2001":6,"2002":6,...,"2026":10}}`
   - name: club in capitals, short form (LIVERPOOL, MAN UNITED).
   - title2: "IN THE PREMIER LEAGUE", "IN THE BUNDESLIGA", and so on, capitals.
   - maxPos: number of clubs in the league that year (Premier League 20, Bundesliga 18). euro: how many top places are green (6 for the Premier League; ask Mikey for other leagues).
   - positions: the year is the year the season ENDS (2000/01 = 2001). Give all 26 years, 2001 to 2026. Source: the club's Wikipedia "List of <club> seasons" page. Check every number twice. 2026 is the 2025/26 season: if it is not final yet, STOP and ask Mikey. If the club was outside the top flight in any of the 26 years, STOP and ask Mikey what to show; do not invent a rule.
   - espn: the club's ESPN team id (the number in a.espncdn.com/i/teamlogos/soccer/500/<id>.png). The generator downloads that crest and checks nothing else, so LOOK at the crest in the preview.
   - hue: turns the red theme into the club's colour. 0 = red (Liverpool, Arsenal, Man United), about 225 = blue (Chelsea), 120 = green, 280 = purple. Use the club's kit colour, then LOOK at the picture. Yellow or white clubs (Dortmund, Spurs, Newcastle) do not work with a plain hue turn because the gold text is lost on the bars: tell Mikey and ask.
2. Look at a still first: `python3 batch/everyfinish/make.py <slug> 28,55` writes tally/still_28.jpg and tally/still_55.jpg. Open them. Check: the crest is on every bar and the right club, every row's label matches your positions list, WINNER rows only where the club won, the colour matches the club, nothing overlaps. Delete the two still files afterwards.
3. Render: `python3 batch/everyfinish/make.py <slug>`. It takes about 2 minutes. Output: `.recordings/everyfinish/<slug>.mp4`, 55.5 seconds. Check the length with ffprobe.
4. Send the video to Mikey. Do not call it "perfect": he decides.
5. Commit ONLY the config file (`clubs/<slug>.json`) and any script change. Never commit the video, crests or stills. Push only to the branch you were given. No pull request unless asked.

## Hard rules (from Mikey)
- Own sound only, never copy someone else's audio, faces or branding. Use the Knowitball logo as is.
- No invented numbers. Positions come from the source and are cross-checked.
- Do not change the timing, the layout or the sound for one club. A change for all clubs needs Mikey's yes first.
- One heavy job at a time (the machine has a shared memory limit; run renders one after another).
- Do not merge, deploy or write patch notes unless Mikey asks.

## Known limits (honest)
- The colour change is a hue turn of the red design. Seen for Chelsea (blue): good. Not yet seen for green, purple, yellow or white clubs.
- Every crest watermark keeps its inner detail (dark parts of the crest draw it). Never a flat blank shape (Mikey, 30 Dec 2026). Five badges that already read as one colour are plain silhouettes: "flatMark": true in the config of Liverpool, Tottenham, Forest, Juventus, Schalke. Look at the crest in a still before rendering.
- The thumbnail (batch/liverpool/thumb.py) is still Liverpool-only and red. Not part of this generator yet.

## Lower divisions, promotion and relegation (Mikey, 22 Dec 2026, checked on Burnley)
Applies to every club. Already in `tally/rows_finish.html`; nothing to do per club except put `[division, position]` in the config for a season outside the top flight.
- A season in a lower division: grey bar, label "2ND DIVISION . 5TH". The bar length follows the real finish in that division on the same axis (the axis is clamped at the league size), not a fixed place.
- One badge per row. Before the row starts it sits in the year box (every row, even a 19th or 20th finish). When the row starts, that same badge travels out with the bar end. Never a second badge left behind.
- Label goes inside the bar when it fits, otherwise to the right of the badge (bottom-of-table finishes and long division labels). Nothing may be hidden behind the badge or cut off.
- A green up arrow after the label of a promotion year, a red down arrow after a relegation year. Read from the next season's division. Last season: bottom three of the top flight is relegated, top two of a second division is promoted.
- A division win (1st) has no winner flash and no winner sound.
- Open question to Mikey: should a lower-division 1st run to the gold line (it does now).
- Thumbnails: `thumb.py` (no white circle, badge cropped and scaled to one box, long names on two lines, glow behind dark badges). Badge pictures must be the 500 px ESPN crest; check the native size (30 clubs had 60 px files).

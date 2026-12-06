# v31: Why does Cunha slip?

Harry, 6 Dec 2026: "make an explainer video about cunha's slip - can't use actual clips but can use images/3d recreations -
the idea is you've seen cunha's slip but why does he do it? Explaining different goals and also comparing to mbappes
technique. All before a minute and with a mr beast progress bar."

Format reference: a TikTok compilation of Cunha goals captioned "The Cunha slip." (1.7M views, 60 s, no voice).
Its top comment (21k likes): "he trade his balance for angle and power". Read with Apify (TikTok search + comments).

| # | Chapter | Voice (voice E) | On screen |
|---|---------|-----------------|-----------|
| l1 | THE SLIP | You've seen Cunha slip every time he scores. But why does he do it? | Real photos: v Coventry 5 Dec 2026, v Bournemouth Dec 2025, Brazil v Haiti (World Cup). Then 3D: he curls it, slips. Freeze, WHY? |
| l2 | THE SLIP | In his last season at Wolves, he scored fifteen goals from just eight point six expected goals. The slip is a big part of that. | Photo + bars: 15 goals v 8.6 xG, +6.4 |
| l3 | REASON 1 | Reason one. Most strikers slow down to set their feet. Cunha shoots at full speed, so the keeper gets no warning. | Split: grey striker slows (speed bar drops), Cunha keeps it full |
| l4 | REASON 1 | But all that speed has to go somewhere, and his standing foot can't hold it. | Slow motion side-on, momentum arrow, SLIP! |
| l5 | REASON 2 | Reason two. He plants his standing foot wide and leans away from the ball... curl it into the far corner. | Behind him: wide plant line, lean line, curl to far corner |
| l6 | REASON 2 | Like his winner at Arsenal. Point zero four expected goals. Bent round Gabriel, into the bottom corner. | Top-down diagram (illustration), 0.04 xG |
| l7 | MBAPPÉ | Mbappé does the same thing. He hits it so hard his standing foot leaves the ground. | Real photos: France 2022 World Cup, PSG Champions League. Then 3D Mbappé, "off the ground" |
| l8 | MBAPPÉ | The difference? Mbappé lands on his shooting foot and keeps running. Cunha's standing foot slides out, and he hits the deck. | Split screen, both replays in sync |
| l9 | MBAPPÉ | Same deal for both. Lose your balance, gain power and angle. | BALANCE down / POWER + ANGLE up |
| l10 | end | Would you hit the deck for a goal? Follow for more. | Question + FOLLOW pop, hit, end 1 s later |

## Facts and where they come from
- 15 goals from 8.6 xG (Wolves, 2024/25); Arsenal winner 0.04 xG, "wrapping the ball around Gabriel ... into the bottom corner":
  https://theconventionalplaymaker.wordpress.com/2026/05/06/analysing-how-matheus-cunha-defies-expected-goals-and-his-role-on-uniteds-left-flank/
- Arsenal 2-3 Man Utd, 25 Jan 2026: https://sports.yahoo.com/articles/matheus-cunha-details-moment-magic-141000017.html
- The two reasons and the Mbappé difference are OUR reading (frames of the reference + the top comments), not a coach's quote.
- Every football picture is our own 3D recreation, marked ILLUSTRATION. The Arsenal diagram's positions are illustrative.
- Photos: Wikimedia Commons (Cunha, Brazil v Morocco 13 Jun 2026; Mbappé, France v Senegal 16 Jun 2026), kept in .recordings/faces.

Build: `python3 pick_voice.py .recordings/v31` after voice_e.py, then `python3 build.py`.

## v2 (Harry, 6 Dec: "the voice should be a bit more uk ai ... start with a picture of the cunha goal vs coventry and some other slip goals, also the same with mbappe, use real image")
- Voice: Kokoro bm_george, en-gb, speed 1.3, then 1.04x (the British AI voice of v01). "Cunha" is spelt "Kunya" and "Mbappé" "Em-bappay" in the read so it says them right.
  Model files live in .recordings/kokoro (never in git).
- Real photos: found with Apify (Google Images), press photos (Getty / Guardian / Straits Times / ESPN etc.), kept in .recordings/v31/photos, never in the repo.
  They are copyright press photos: fine for a draft, a rights risk on a public page.

## v3 (6 Dec 2026): graphics pass + A/B for Facebook
- Progress bar: one solid line, fills at one speed for the whole video; checkpoints where each chapter really starts; the face of the chapter's player rides the front.
- Real faces (photo discs) on the 3D Cunha and Mbappé.
- Wolves scene rebuilt: the real Wolves photo, then 9 grey balls (8.6 xG, last one part-filled) vs 15 white balls dropping in; the extra 6.4 turn green; "+6.4 MORE THAN EXPECTED".
- A/B: `V31=A` (Kokoro bm_george, bold caps captions) and `V31=B` (Kokoro bm_fable, normal-case karaoke captions with a green box). Voice B made with `vo_kokoro.py`, work files in `.recordings/v31B`.

## v4 (6 Dec 2026): Harry's notes on v3
- Voices now ElevenLabs library voices (no cloning): A = "Archie - Social Media Narrator" (young British), B = "Ricky" (East London). `vo_eleven.py`. The Kokoro takes are kept in `.recordings/v31/vo_george` and `.recordings/v31B/vo_fable`.
- Faces: real heads cut out with rembg (no background, shirt trimmed), sat on the 3D men, the progress bar and the name tags. Files in `.recordings/faces/*_head.png`.
- Wolves: a fast collage of 6 real photos of his 2024/25 Wolves goals (Villa, Fulham, Brighton 93rd min, Bournemouth, Spurs, Man Utd straight from a corner), one slam and shutter each, then the Wolves photo settles and the ball counts start on the word "fifteen". The photos are not claimed to be low-xG goals; labels name the opponent only.
- Every section pushes up into the next (0.36 s, eased, light motion blur).
- Sound: our own game track "Working it out" (original, CC0 samples), ducked under the voice; boot on ball at every contact, net, crowd, a groan on the slip, camera shutters on photos, ticks on the ball counts. Loudness -14 LUFS.

## v5 (6 Dec 2026): drawn heads + "salt transition" style moves
- Photo heads looked wrong because the photo never turns with the body. The 3D men now have drawn heads that turn (`fig3d.draw_head`): Cunha's curly top with light tips and a short beard, Mbappé's short hair, eyes, brows, nose and ear placed from where the face points. Photo cut-outs stay only on the progress bar and name tags.
- Transitions, after the TikTok "salt transition" reference (one moving thing carries you into the next scene): the ball struck at the camera with the next scene inside it (l1→l2, l4→l5, l8→l9); Cunha or Mbappé sprinting across the screen with the next scene behind him (l2→l3, l6→l7, l9→l10); a dive into one spot of the scene (l3→l4 into the Cunha half, l5→l6 into the far corner, l7→l8 pulling back out of Mbappé). Each has its sound: the strike, footsteps, a soft hit.

## v6 (6 Dec 2026): every transition is a football thing (Harry: "needs to be football related", the salt video is one reference, not the only one)
| Into | Transition | Sound |
|---|---|---|
| l2 Wolves goals | the ball hits the net, the net fills the screen and bulges | strike + net |
| l3 Reason 1 | stadium scoreboard flip, strip by strip | ticks |
| l4 all that speed | Cunha sprints across, next scene behind him | footsteps |
| l5 Reason 2 | his slide kicks up a wall of turf, clods fall off the next scene | thud + groan |
| l6 Arsenal winner | the keeper dives across at full stretch, next scene where he has been | keeper save |
| l7 Mbappé | the ref draws the VAR screen, we go into the check | short whistle |
| l8 the difference | the ball struck at the camera, next scene inside it | strike |
| l9 same deal | a yellow card held up at the camera | whistle |
| l10 end | Mbappé sprints across | footsteps |

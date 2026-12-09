# The simulated retention panel (fixed, so scores compare)

Used to predict YouTube retention for a long-form video that isn't made yet, from its structure or script.
It was calibrated once, on the Cunha long form (`cunha_v31_long_real.json` vs `cunha_v31_long_pred_blind1.json`).
It is a rough tool: about ±2-3 points on the average, and unproven beyond that one video.

## The 12 viewers (all clicked the thumbnail), with weights
| # | Viewer | Weight |
|---|---|---|
| 1 | Casual City fan, wants Haaland content | 14% |
| 2 | 15-year-old on a phone | 12% |
| 3 | Tactics nerd | 8% |
| 4 | Haaland doubter | 8% |
| 5 | Half-attention viewer, eating | 10% |
| 6 | Shorts-native, impatient | 12% |
| 7 | Messi fan | 5% |
| 8 | Vox-explainer lover | 7% |
| 9 | Casual neutral clicker (thumbnail only) | 10% |
| 10 | Rival fan (Arsenal/Liverpool) | 4% |
| 11 | Fantasy / Golden Boot punter | 6% |
| 12 | Comment-section regular | 4% |

## Method
1. Build a beat sheet of ~10 s beats. For each beat, note whether it gives new info, pays something off, opens a question, or repeats. Flag anything that sounds like "ending" or a "stats list".
2. Walk each viewer through the beats. Give the second they leave (or "end"), with a one-line reason.
3. Raw curve = the weighted share still watching at 0, 5, 10, 15, 20, 30, 45, 60, 75, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360 s. Viewers leave smoothly around their exit second, not all at once.
4. Calibrated curve = raw, plus +10 at 5-60 s, +8 at 75 s, +6 at 90 s, +2 at 120 s, and +0 from 150 s on. Never above 100.
5. Average % viewed = the area under the calibrated curve ÷ the length.

Be realistic: small-channel long-form usually averages 30-50%. A structure doesn't earn credit for promises it hasn't paid off yet.

## Scores so far (Haaland v43, calibrated)
| Draft | Avg viewed | At 3:00 | At 6:00 |
|---|---|---|---|
| 3 | 34.7% | 28% | 9% |
| 4 | 36.6% | 29% | 11% |
| 5 | 37.3% | 29% | 11% |
Harry's target (9 Dec): **50% at 3:00, 30-40% at 6:00.**

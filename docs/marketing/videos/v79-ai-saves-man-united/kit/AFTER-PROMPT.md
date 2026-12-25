# v79: the question afterwards, for both AIs

**When:** after the season has been played. **Where:** the same chat each AI wrote its plan in.
`node season/run.mjs` fills in the numbers and saves both messages, ready to paste, in `.recordings/v79-ai-saves-man-united/season/real/after-prompt.txt`. Paste each one, copy each reply back whole.

Both get the same words. Only their own numbers are different. Their two sentences go on screen word for word, next to the number that proves them right or wrong.

~~~~~text
Your plan has been played. Here is what happened.

The season in the film, final table (points, goal difference):
[TABLE]

Your points month by month: [MONTHS].

The same plan over 10,000 seasons:
- your plan kept United up in [YOURS]
- the other AI's plan kept them up in [THEIRS]
- with nobody in charge they stayed up in [NOBODY]
Your average was [POINTS] points.

We also took your choices out one at a time and played the 10,000 seasons again. This is how many extra seasons each choice kept them up. A minus means it cost them: [CHOICES].

In two sentences: why did your plan do better or worse? Your words go on screen exactly as you write them.
~~~~~

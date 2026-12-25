# Lane: the skill-move list from Harry's video (reading job)

The video "FC 27 all skill moves" (26 min 42 s, no speech; the move names are on screen) is already broken down: `/home/user/Tierlist/.recordings/skills-fc27/` (`index.md`, `sheets/` 109 picture sheets, `frames/`, `video.mp4`).

We study football moves (which are nobody's property) to make **our own** animations. Never copy the footage into the game, and never commit pictures from it: only words and numbers.

## The job
Open every sheet in your half, in order. For every move shown write one row:
`# | name on screen | stars (1-5) | start-end (mm:ss) | what the body does, in order (which foot, which part of it, which way the ball goes, how the hips and shoulders lie, where the weight is, how it ends) | seconds from first cue to ball away | touches on the ball | how far and at what angle the ball moves | when you would use it (stood still, jogging, sprinting, back to goal, on the wing) | how hard to build from what we have (easy / medium / hard)`

If a sheet is too coarse to see the feet, cut that move finely:
`cd /home/user/Tierlist && nice -n 10 python3 scripts/screen-video/breakdown.py .recordings/skills-fc27/video.mp4 --clip-only --clip mm:ss-mm:ss --clip-fps 20` (at most 4 s each, one at a time). Do this for the 15 or so moves in your half that a real winger uses most, not for every one.

Say plainly what you could not read. Do not guess a name: write what is on screen.
Then list your half's ten best moves for a game played with one thumb, best first, with one line on why (readable from behind, quick, clearly beats a man).

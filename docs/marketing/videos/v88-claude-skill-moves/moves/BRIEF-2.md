# Claude's second set. Read BRIEF.md first: same tool, files, checks and don'ts. The moves are in `../claude-answer-2.md`

- Win clips only, 2.6 to 3.2 s each, with about 0.6 s of dribble before the steps start.
- **These poses are now the target for a physics simulation.** Weight, step timing and ball speed must be possible for a real body. He leans FORWARD when he sprints. No sliding planted feet (`moves/banana_win.py` has a foot helper without the 4 cm creep; `coin_win.py` is a good example of the whole file).
- You may stretch Claude's timings up to 1.4x if a body needs it. Never drop a step.
- A raked ball leaves at about 2 m/s with opposite spin and slows at about 5 m/s2, so it stops in 0.4 to 0.5 m. The last push is about 5 m/s.
- TOUCHES lists every touch with the right foot letter: the physics is scored on them.
- The defender buys it 0.2 to 0.3 s after what he sees.
- The disk is nearly full (about 130 MB): pictures and scratch files go to /dev/shm.
Hand back in under 150 words.

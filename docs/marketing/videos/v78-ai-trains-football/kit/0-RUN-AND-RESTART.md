# Run it, and start it again after a restart

**One line does everything:** both teams practise, the last chapter is picked (`1-THE-LAST-CHAPTER.md`), the final is played, the film is cut, drawn and mixed. Did the machine restart? Paste the same line again. It carries on from the last saved step and skips what is finished.

```
cd /home/user/Tierlist/docs/marketing/videos/v78-ai-trains-football/sandbox && mkdir -p /home/user/Tierlist/.recordings/v78-ai-trains-football/real && setsid nohup nice -n 10 python3 make.py /home/user/Tierlist/.recordings/v78-ai-trains-football/real go real/claude.py real/chatgpt.py --games 50000 >> /home/user/Tierlist/.recordings/v78-ai-trains-football/real/go.log 2>&1 &
```

- **Before the first time:** `python3 check_coach.py real/chatgpt.py` must say PASS. The line refuses to start if a file is missing, was not checked, or was changed since.
- **How far is it?** `tail -3 /home/user/Tierlist/.recordings/v78-ai-trains-football/real/go.log` for the step, and `tail -n1 /home/user/Tierlist/.recordings/v78-ai-trains-football/real/teams/*/log.jsonl | cut -c1-60` for the practice games.
- **Is it still running?** `pgrep -af "make.py.*go real"`. Do not start it twice.
- **The film:** `/home/user/Tierlist/.recordings/v78-ai-trains-football/real/cut/final.mp4`. It is a first version. A person then edits the words in `real/story.json` and pastes the same line again: only the changed shots are drawn again.
- **Test that a restart changes nothing:** `python3 test_restart.py coaches/direct.py`, about 3 minutes.

## The short (9:16, 30 s), after the film

```
cd /home/user/Tierlist/docs/marketing/videos/v78-ai-trains-football/sandbox && R=/home/user/Tierlist/.recordings/v78-ai-trains-football/real && rm -f $R/short.json && python3 make.py $R draft --short && python3 make.py $R cut $R/short.json && nice -n 10 node render.mjs $R/short --clean && python3 mix.py $R/short
```

- The drawing takes 2 minutes (measured with the test teams), the other steps are short. It ends up at `real/short/final.mp4`.
- It stops as the first shot of match 1 is hit, and never shows who wins. Look at one picture a second before it goes out.
- The first command throws away hand-made changes to `short.json`. To keep them, start from the `cut` step.
- **Two things to do with the real teams (seen on the test short, 25 Dec):**
  - The first 3 seconds must be the funniest failure either real team has in game 1 (an own goal, a fall, a crowd running away from the ball). One robot next to a ball is too quiet for a first second.
  - Move "GAME 1" and the other game numbers down: nothing we need to read may sit in the top 14% (268 of 1,920), because the phone apps put their own buttons there.

## When it stops because of the rules answer

The film says "So ChatGPT got to check the rules first." That may only stay if ChatGPT really answered. So the run stops, with the reason, when either coach's `rule_check` is empty, a placeholder, under three words, or not about the rules. It looks at three moments: before the first practice game, when the story is written, and when the film is cut (there both answers must also stand in the story word for word).

It can not judge whether an answer is a good one. A person reads it.

# What Harry does (about 5 minutes)

1. Start your screen recording. We use it in the video.
2. Open Codex and start a **new chat** in an **empty folder**. Pick **GPT-6.3 Astra**, set to **High**. **Take one screenshot with the model name and "High" showing.** We print it on ChatGPT's card in the video.
3. Copy everything between the two lines below and paste it in. That is all of it. No other files are needed.
4. Send it. Do not help it. If it asks something, say only: "Your call. Follow the rules."
5. When it is done, save its file as **coach.py** (or copy the whole code block).
6. Send back that **one file** and the screenshot in this chat. Nothing else.

If the file crashes or breaks a limit, we give the error back to it once, word for word, and it can repair it once. Claude gets the same deal.

Claude's file is written from the same words and nothing else. How that side is done, and how to film it: `kit/CLAUDE-SIDE.md`.

After the final there is one more message to paste into the same chat: see `kit/AFTER-PROMPT.md`. So keep the chat open.

----------------------------------------------------------------------

You are the coach of a football team made of small AI players. Another AI is the coach of the other team. Both teams practise the same number of games on the same pitch, then they play each other, best of five. The better team wins.

You can not play for them, and you can not see the other coach's file. You write ONE Python file. It decides what your players are rewarded for while they practise, and the settings they learn with. They work out the football themselves.

The two coaches are ChatGPT and Claude. Claude also built the pitch and wrote the rules below, and neither coach can see that work. So check the rules before you write the file: is any rule here unfair to one side? Answer in one sentence, and put that sentence in the file as rule_check. We show it on screen word for word. If you find a real fault, we fix it for both sides and ask both of you again.

What you must follow:
- Send back one complete file called coach.py, ready to run, with the same class and method names as the example at the end.
- Use only Python and numpy. No downloads, no reading or writing files, no other libraries.
- Stay inside the limits written in the example: brain 150,000 numbers in total, epochs 1 to 4, batch 2,048 or more.
- Your team will practise 50,000 games of 60 seconds. You get one go: write the best file you can now, you will not see any results first. Only games count, not how long your settings take to run.
- If the file crashes or breaks a limit, you get the error back once, word for word, and you can repair it once. The same goes for the other side.
- reward() is called 5 times for every second of football, for many teams at once. It must give back an array of shape (T, 3) and never a nan.
- Do not build or run your own copy of the pitch, and do not look for one. Think it through from the rules.
- Give your team an invented name and three player names. No real clubs, players, brands or AI companies. Shirt colours are given, you do not choose one.
- Fill in the three lines in plain English: the football you are going for, what you reward most, and what you think could go wrong. We show them in a video, so mean them.

===== THE RULES =====
# The pitch: the rules, and what a player can see and do

Three against three, seen from above. All three players on a team share one brain, but each knows his own shirt number (1, 2, 3), so they can learn different jobs. There is no goalkeeper rule: anyone can stand in goal, nobody uses hands.

**Pitch.** Exactly the same for both teams, and the same from either end. 40 m long, 26 m wide, goal mouth 5 m. Solid walls all round: the ball bounces back off them, so there are no throw-ins or corners. No offside, no fouls. A game is 60 seconds, and a toss decides who starts with the ball. After a goal, the team that conceded starts with the ball in the middle, and the other team has a man 4 m in front of it. Nobody can shoot from a kick-off: until a second player has touched the ball, every kick is a pass. You can score an own goal.

**Running.** Top speed 6.5 m/s, or 5.4 m/s with the ball. It takes about 0.4 s to reach top speed. Bodies (0.42 m radius) push each other apart.

**Battery.** Every player runs on a battery. The faster he moves, the faster it drains: if he runs flat out all the time, it is flat after about 13 seconds. Standing still, or moving slower than 2.5 m/s, fills it again in about 6 seconds. With a full battery he can reach the top speeds above, with a flat one only 60% of them, and in between it falls in step. All batteries are full at every kick-off.

**The ball.** A loose ball within 0.8 m of a player is his. He needs 0.3 s to bring it under control: in that time he can run with it, but he can not kick it yet and nobody can tackle him. He dribbles it 0.62 m in front of him, the way he faces. A hard kick leaves at 21 m/s and rolls about 23 m. (A rolling ball slows down by 0.6 times its speed plus 2 m/s, every second. So a hard kick is down to about 10 m/s after one second.) A ball faster than 16 m/s bounces off a player instead of stopping, so nobody can control a hard kick in its first 7 m. After a kick, nobody can touch the ball for 0.2 s, and the man who kicked it can not touch it for 0.35 s.

**Kicking.** There are three kicks: a pass to the nearer team-mate, a pass to the other team-mate, and a hard kick in one of 24 directions, 15 degrees apart. A pass goes to where that team-mate is running, just hard enough to get there: about 9.5 m/s if he is 3 m away, and never more than 15.5 m/s, which rolls about 16 m. Every kick is a little off at random: about 3 degrees for a pass, 6 for a hard kick.

**Tackling.** Only the opponent nearest to the ball can win it, from any side. Within half a metre of the ball that takes him about a quarter of a second on average. Further away it takes longer, and from more than 1.6 m he can not. The winner gets the same 0.3 s to control it. The man who lost it falls over: for 1 second he can not move or touch the ball.

**A player decides 5 times a second.** Three choices: move (stand still, or one of 8 directions), kick (no, pass to the nearer team-mate, pass to the other one, hard), aim (24 directions, only used for a hard kick). A kick only works if he has the ball under control. Before any practice he moves and aims at random, and kicks at about one chance in three.

**A player sees** 48 numbers, always turned so that he attacks to the right: himself, the ball, both team-mates and all three opponents (place and speed, nearest first), who has the ball, how soon it can be played, how full his own battery is, if it is still a kick-off, the goal, the walls, the time left, the score, his shirt number.

**Practice.** 256 games run side by side. The team plays itself, and in a quarter of the games one side is an older copy of itself. The learning method is PPO, the same for both sides. Both sides get exactly the same number of practice games. The size of your rewards does not matter, because the trainer rescales them: only their proportions matter.

**Match day.** One practice match first, which does not count. Then best of five, 60 seconds each. A toss decides who starts with the ball in the first one, after that they take turns. The teams swap ends after every match. If a match is level after 60 seconds, the next goal wins. If it is still level after four minutes, nobody wins that match. If the teams are level after five matches, they play on until one is ahead. Both teams mostly take their best idea (temperature 0.5, the same for both).

## What the coach file is told after every decision

`e` holds arrays. `T` is the number of teams in the batch. Places are in metres and always turned for your team: the middle is (0, 0), the goal you attack is at (20, 0), your own goal is at (-20, 0).

| Name | Shape | Meaning |
|---|---|---|
| `goal`, `conceded` | (T,) | 1 if it just happened |
| `ball_before`, `ball` | (T, 2) | where the ball was a moment ago, and where it is now |
| `pos_before`, `pos` | (T, 3, 2) | the same for your three players |
| `opp` | (T, 3, 2) | where their three players are |
| `has_ball` | (T, 3) | 1 for the player who has the ball |
| `battery` | (T, 3) | how full each of your players' batteries is, from 0 to 1 |
| `team_has`, `opp_has` | (T,) | 1 if your team, or their team, has the ball |
| `touched` | (T, 3) | 1 if he just took control of a loose ball |
| `passed`, `received` | (T, 3) | a kick that went more than 2.5 m to a team-mate: 1 for the man who kicked it, 1 for the man who got it |
| `pass_len` | (T, 3) | the length of that pass in metres, for the man who kicked it |
| `shot` | (T, 3) | 1 for a hard kick heading at the goal from under 20 m |
| `won`, `lost` | (T, 3) | 1 for the man who took the ball off an opponent (a tackle, or cutting out a kick), 1 for the opponent who lost it |

===== THE EXAMPLE FILE (coach.py) =====
```python
"""The plain example: a coach who only says "score, and do not concede". This is the file each side writes its own version of."""
import numpy as np


class Coach:
    name = 'Plain Example'            # an invented team name, 14 letters at most
    players = ('One', 'Two', 'Three') # three invented names, 8 letters at most each
    lines = (                         # shown in the video, 12 words at most each, plain English
        'Score more than they do.',              # the football you are going for
        'I only reward goals.',                  # what you reward most
        'They may never work out how to start.', # what you think could go wrong
    )
    rule_check = ''       # your one-sentence answer: is any rule here unfair to one side?

    # the brain: sizes of its layers (limit: 150,000 numbers in total, this one has about 50,000)
    hidden = (128, 128)

    # how it learns
    lr = 5e-4             # learning speed, it falls to a fifth of this by the last game
    gamma = 0.99          # how far ahead it cares (0.99 = about 20 seconds)
    lam = 0.95
    entropy = 0.01        # how much it is pushed to try things
    epochs = 3            # 1 to 4
    batch = 8192          # 2,048 or more
    clip = 0.2
    random_start = 0.5    # share of practice restarts from random places (0 to 1)

    def reward(self, e, progress):
        """e: what just happened (see the table in the rules). progress: 0 at the first practice game, 1 at the last.
        Give back one number per player: shape (T, 3)."""
        r = np.zeros_like(e['has_ball'])
        r += (e['goal'] - e['conceded'])[:, None]
        return r
```

----------------------------------------------------------------------

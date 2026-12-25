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

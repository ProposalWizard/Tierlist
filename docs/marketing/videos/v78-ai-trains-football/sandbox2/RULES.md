# The rules

**Six stages, one brain.** The player starts knowing nothing. When the game gets bigger he is copied: 1 becomes 3, then 5, then 11. All copies share one brain, and it is never wiped.

| Stage | Word in the code | Pitch | Goal | Practice | Then they meet |
|---|---|---|---|---|---|
| 1. One against one | `1v1` | 24 x 16 m | 4 m | @1v1@ games of 60 s | one match of 60 s |
| 2. Crossbar challenge | `bar` | 40 x 26 m | 5 m | @bar@ kicks | 10 kicks each |
| 3. Three against three | `3v3` | 40 x 26 m | 5 m | @3v3@ games of 60 s | one match of 60 s |
| 4. Three against three, lights out | `dark` | 40 x 26 m | 5 m | @dark@ games of 60 s | one match of 60 s |
| 5. Five against five | `5v5` | 52 x 34 m | 6 m | @5v5@ games of 60 s | one match of 60 s |
| 6. Eleven against eleven | `11v11` | 84 x 54 m | 7.32 m | @11v11@ games of 2 min | the final: two halves of 3 min |

**The score.** Each of the first five meetings lights one light for its winner. Whoever has more lights starts the final 1-0 up. The final decides everything: whoever is ahead at the end wins. A level match goes on until the next goal (at most three times the normal length, then a toss). Level crossbar challenge: on in pairs until one hits and the other misses.

**Pitch.** Walls all round, so no throw-ins or corners. No offside, no fouls, own goals count. The bar is 2.44 m high; bar and posts are real. In 1 v 1 the ball lies in the middle, both start 6 m from it. In bigger games one player has the ball in the middle, everybody is in his own half, and the first kick has to be a pass. After a goal the side that conceded kicks off.

**Running.** 6.5 m/s at most, 5.4 m/s with the ball. A battery is empty after about 13 s flat out and fills in about 6 s when he walks (under 2.5 m/s). Empty means 60% of the speed.

**The ball.** A loose ball within 0.8 m and lower than 1.9 m is his (two about equally near: chance decides). He needs 0.3 s to control it. A ball faster than 16 m/s bounces off him. On the grass it slows down, in the air it flies freely and bounces.

**Kicks.** None in 1 v 1: there he can only run with the ball. From stage 2 on: a pass along the ground to the nearest team-mate, to the second nearest, or to the nearest one at least 5 m further up; and a hard kick (21 m/s) in one of 24 directions and one of 8 heights (0 to 33 degrees). Every kick is a little off at random.

**Tackling.** Only the opponent nearest to the ball can win it, best within half a metre, never from more than 1.6 m. In 1 v 1 it takes almost three times as long. Who loses the ball falls over and is out for 1 second.

**Keepers (5 v 5, 11 v 11).** Player 1 may use his hands in his own box. He holds a ball slower than 19 m/s and pushes away a faster one.

**Places (5 v 5, 11 v 11).** Everybody has a place that moves with the ball (2-2 and 4-3-3), and can not run more than 13 m away from it (keeper 7 m) unless he has the ball. So 22 players do not all chase one ball.

**Lights out.** 3 v 3, but a player only sees what is within 6 m of him. He remembers where he last saw the ball, and can not pass to somebody he does not see.

**Crossbar challenge.** One player, a ball, an empty goal. He starts 13 to 19 m away and may only kick from 11 m or further. One kick within 4 seconds. Only the bar counts.

**What he does and sees.** Five times a second he picks a move (stand, or 8 directions), a kick or none, and the aim. He sees @obs@ numbers, turned so that he always attacks to the right: himself, the ball, goals, walls, his place, time, score, the nearest four team-mates and the nearest four opponents.

**Practice.** He plays against himself, and in a quarter of the games against an older copy of himself. The method is PPO, the same for both sides. Rewards are rescaled in every stage, so only their proportions matter. In each stage the learning speed starts at your `lr` and falls to a fifth of it.

## What reward() is told, five times a second

`e` holds arrays: `T` teams at once, `P` players in a team (1, 1, 3, 3, 5, 11). Places are in metres, turned for your side: the middle is (0, 0), you attack the goal at (+length/2, 0).

| Name | Shape | Meaning |
|---|---|---|
| `goal`, `conceded` | (T,) | 1 if it just happened |
| `ball_before`, `ball` | (T, 2) | where the ball was, and is now |
| `height` | (T,) | how high the ball is, in metres |
| `pos_before`, `pos` | (T, P, 2) | the same for your players |
| `opp` | (T, P, 2) | their players (all 99 in the crossbar challenge) |
| `place` | (T, P, 2) | where each of your players belongs right now |
| `has_ball` | (T, P) | 1 for the player who has the ball |
| `battery` | (T, P) | 0 to 1 |
| `team_has`, `opp_has` | (T,) | 1 if your side, or theirs, has the ball |
| `touched` | (T, P) | 1 if he just took a loose ball |
| `kicked` | (T, P) | 1 if he just kicked it |
| `passed`, `received` | (T, P) | a kick of more than 2.5 m to a team-mate: the kicker, and the one who got it |
| `pass_len` | (T, P) | the length of that pass, for the kicker |
| `shot` | (T, P) | 1 for a hard kick at the goal from under 25 m |
| `won`, `lost` | (T, P) | 1 for who took the ball off an opponent, and for who lost it |
| `saved` | (T, P) | 1 for a keeper who stopped a fast ball |
| `bar` | (T, P) | 1 for the last man on the ball when it hits a crossbar |
| `bar_miss` | (T,) | crossbar challenge only: metres missed by when the ball gets to the goal line (0 is a hit), otherwise -1 |
| `length`, `width`, `goal_width` | numbers | the size of this pitch and goal |

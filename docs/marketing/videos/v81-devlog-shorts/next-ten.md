# The next ten devlog shorts (scripts, 25 Dec 2026)
Same shape as the first three: the broken thing, frozen with a red ring, why it broke, the same shot fixed, one number, one question. 95 to 120 words each, so 35 to 45 seconds, like the first three. If one runs over 45 seconds, cut the second to last line. Numbers are from our own patch notes; the note is beside each one. `{DAY}` = days since 25 July (25 July is day 1).
**Before building one:** (1) check the fix is still in the live game, (2) film the "before" by switching that one rule off in the test copy, the way short 1 was done, (3) where it says CHECK, read the code and fix the line if the reason is wrong.
**Order:** 4, 5, 6, 7 first. They argue best on Facebook.

| # | YouTube title | Before to now | Note | The question |
|---|---|---|---|---|
| 4 | My Keeper Saved Every Perfect Free Kick | 11% to 79% go in | 0.135 | Should a perfect top corner ever be saved? |
| 5 | I Maxed Out Shot Power And Got Worse At Penalties | 45% to 73% scored | 0.53 | Power or placement? |
| 6 | 406 Million For A Non-League Striker | 406 million to about 300 thousand | 0.59 | Worst signing your club ever made? |
| 7 | My Game Gave Out 70 Ballon d'Ors | 70 to 4 in 213 seasons | 0.29 | Worst player to ever win one? |
| 8 | The Wall Ran Away | 160 of 344 kicks to 1 of 171 | 0.34 | Stay in the wall or chase it? |
| 9 | Half The Attacks In My Game Were Offside | 48.5% to 0 of 600 | 0.93 | Offside on or off? |
| 10 | My Keeper Caught It And Left The Ball Behind | 168 of 234 catches to 1 | 0.32 | Which real keeper has done this? |
| 11 | Every Free Kick Was A Goal | 74 in 100, real life is 4 | 0.14 | Best free kick taker ever? |
| 12 | He Saved It With His Head In The Ground | checked 2,701 dives | 0.35 | Best save you've ever seen? |
| 13 | You Take A Photo And The Game Makes You Bald | hair redrawn | 0.17 | Best bald footballer ever? |

## 4. My keeper saved every perfect free kick
> I hit this one right in the top corner, and he still saved it.
> Day {DAY} of building my football game.
> It's over the wall, it's dipping, it's inside the post. That's as good as a free kick gets.
> And he got to nearly nine out of ten of them.
> Turns out he was reacting in less than a tenth of a second, getting right across his goal, and his arms still reached the corner.
> So now they don't. If it goes right in the corner, he falls just short.
> That's gone from eleven percent to seventy-nine, and that's against a ninety-two rated keeper.
> Hit it low and he'll save it like before.
> Should a perfect top corner ever be saved?

## 5. I maxed out shot power and got worse at penalties
> I maxed out my shot power, and I got worse at penalties.
> Day {DAY} of building my football game.
> That's a hundred out of a hundred for power, and it's in row Z.
> I was scoring less than half of them. A kid in the park does better than that.
> A hundred was just too much. One in six went over the bar, however you hit it.
> So a hundred now hits like a seventy used to, and it's still the hardest shot in the game.
> Penalties went from forty-five percent to seventy-three.
> And now you've got to save up for it, so it should be worth having.
> Power or placement?
CHECK: "one in six" is 15.7% of all power-100 shots, not only penalties. Film an ordinary shot for that line.

## 6. 406 million for a non-league striker
> Somebody bid four hundred and six million for a striker in non-league.
> Day {DAY} of building my football game.
> That's two Neymars. For a lad who trains on a Tuesday and Thursday night.
> The game looked at how good he could be, and it never asked who he was playing for.
> So now the league counts.
> Same sort of player, nineteen years old, and he costs about three hundred grand.
> Get him to the Premier League and he's a hundred and twenty million.
> Which is still a lot of money for a teenager.
> What's the worst signing your club's ever made?
CHECK: the cause line, against `lib/star/marketValue.ts`. The game's money is stars, so say "million", never "pounds".

## 7. My game gave out 70 Ballon d'Ors
> My football game gave me seventy Ballon d'Ors.
> Day {DAY} of building it, and I ran two hundred and thirteen seasons to see if it was too easy.
> It was too easy. Messi's got eight.
> You could start in the Championship, and nineteen careers out of twenty still finished with one.
> All it wanted was goals. It didn't care where you scored them.
> So now you've got to be in the Premier League, and you've got to win something big that season.
> Same two hundred and thirteen seasons, and it's four.
> So yeah, now it might be too hard.
> Who's the worst player to ever win one?
CHECK: "All it wanted was goals", against the old rule.

## 8. The wall ran away
> I took a free kick, and my own wall ran away.
> Day {DAY} of building my football game.
> Watch these two. It hits the wall, it bounces off, and they've both gone after it like it's the school playground.
> So there's a massive gap, and somebody's about to shoot through it.
> The wall was moving whenever the defence moved. Nobody had told those lads they were a wall.
> Now they stay put, and only the nearest one goes, if the ball stops.
> It happened on nearly half of those free kicks. Now it's one in a hundred and seventy-one.
> If you're in a wall and it comes loose, do you stay or do you chase it?

## 9. Half the attacks in my game were offside
> Half the attacks in my football game were offside, and nobody ever got flagged.
> Day {DAY} of building it.
> Look at him. He's a yard behind the last man, the pass goes through, and we just carried on.
> Your own passes got checked. It was the ones before you got the ball that nobody was looking at.
> So now every pass gets checked.
> Forty-eight percent, down to none in six hundred.
> It does mean a few of your attacks just stop, and yeah, that's annoying. That's football.
> Would you want offside on, or off?

## 10. My keeper caught it and left the ball behind
> My keeper caught the ball, slid off, and left it behind.
> Day {DAY} of building my football game.
> He's got it there. He's definitely got it. And now he's over here, and the ball's stayed where it was.
> Nearly a metre away, most times he caught one.
> The game knew he'd saved it. It just stuck the ball to the spot he dived from and not to his hands.
> Now it goes where he goes.
> A hundred and sixty-eight out of two hundred and thirty-four catches did that. Now it's one.
> I haven't found the one.
> Which real keeper have you seen do that?

## 11. Every free kick was a goal
> In my football game, three out of four free kicks went in.
> Day {DAY} of building it.
> In the Premier League it's about four in a hundred. Ward-Prowse is the best there is, and he's on twelve.
> The keeper just stood there. He'd stand behind his own wall, same side, and watch it go in the other side.
> So now he covers the side the wall doesn't, and he can't see it until it's come over the top of them.
> And the wall jumps, most of the time. About one in seven they stay down, so going under it is a gamble.
> Who's the best free kick taker you've ever seen?
Needs the "now" number: measure it the same way before recording, and add it to the fifth line.

## 12. He saved it with his head in the ground
> My goalkeeper saved a shot standing on his head.
> Day {DAY} of building my football game.
> That's him. That's his head, those are his boots, and that's a really good save.
> We draw our players for a camera that looks down from the stands. On that replay we were behind the goal, so a dive looked like a headstand.
> So now he can only tip over so far, and always towards the ball.
> We went through two thousand seven hundred ways he can dive, and he stays the right way up in all of them.
> Best save you've ever seen, go on.

## 13. You take a photo and the game makes you bald
> You take a photo of yourself, the game puts you on the pitch, and you're bald.
> Day {DAY} of building my football game.
> It got the eyes right. It got the nose right. And then it just cut everything off above the eyebrows.
> It was looking for a face, and hair isn't a face.
> So now it finds the hair as well, and draws it back on.
> If you don't use a photo you get one of five haircuts, and none of them are bald either.
> Which isn't fair on Zidane.
> Who's the best bald footballer ever?
CHECK: the cause line, against the 28 Sep face scan. Use Harry's own face for before and after.

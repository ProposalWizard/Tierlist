# The next eleven devlog shorts (scripts, 25 Dec 2026)
Same shape as the first three: the broken thing, frozen with a red ring, why it broke, the same shot fixed, one number, one question. 95 to 120 words each, so 35 to 45 seconds, like the first three. If one runs over 45 seconds, cut the second to last line. Numbers are from our own patch notes; the note is beside each one. `{DAY}` = days since 25 July (25 July is day 1).
**This file is the words.** How to film each "before", with the exact line of code, is in `kit/next-ten.md` (it also has six more ideas).
**Checked in the code on 25 Dec:** the reasons in 4, 5, 6, 7, 9 and 13. Before recording any of them, check once more that the fix is still in the live game.
**Order:** 8 first (the funniest picture), then 4, 5 and 6 (they argue best on Facebook).

| # | YouTube title | Before to now | Note | The question |
|---|---|---|---|---|
| 4 | My Keeper Saved Every Perfect Free Kick | 11% to 79% go in | 0.135 | Should a perfect top corner ever be saved? |
| 5 | Should Full Power Go Over The Bar? | not switched on yet: 1 in 6 over the bar, or 1 in 140 | 0.53 | Should full power be a risk? |
| 6 | 406 Million For A Non-League Striker | 406 million to about 300 thousand | 0.59 | Worst signing your club ever made? |
| 7 | My Game Gave Out 70 Ballon d'Ors | 70 to 4 in 213 seasons | 0.29 | Worst player to ever win one? |
| 8 | The Wall Ran Away | 160 of 344 kicks to 1 of 171 | 0.34 | Stay in the wall or chase it? |
| 9 | Half The Attacks In My Game Were Offside | 48.5% to 0 of 600 | 0.93 | Offside on or off? |
| 10 | My Keeper Caught It And Left The Ball Behind | 168 of 234 catches to 1 | 0.32 | Which real keeper has done this? |
| 11 | Three In Four Free Kicks Went In | 74 in 100 to 16 (measured again 25 Dec) | 0.14 | Best free kick taker ever? |
| 12 | He Saved It With His Head In The Ground | checked 2,701 dives | 0.35 | Best save you've ever seen? |
| 13 | You Take A Photo And The Game Makes You Bald | hair redrawn | 0.17 | Best bald footballer ever? |
| 14 | I Dragged Him Into S Tier And My Website Died | 88 days, 23 March to 19 June | the project's history, before the patch notes | Who's going straight in your D tier? |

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

## 5. Should full power go over the bar?
> I maxed out my shot power, and one in six of them goes over the bar.
> Day {DAY} of building my football game.
> That's a hundred out of a hundred, and it's in row Z.
> I'm worse at penalties with it as well. I score less than half.
> We have got a fix. It takes a bit off your hardest shot, so a hundred hits it like a seventy does now.
> Then it's one in a hundred and forty over the bar, and penalties go from forty-five percent to seventy-three.
> But I haven't switched it on, because your best shot wouldn't be as quick.
> So should full power be a risk, or not?
**This fix is NOT live.** It sits behind a testing switch that is off for players (`lib/star/gameplayVersion.ts`, "Shot power"). So the short asks the question and must never say it is fixed. If the switch goes on, rewrite it.

## 6. 406 million for a non-league striker
> Four hundred and six million, for a non-league striker on thirty a week.
> Day {DAY} of building my football game.
> That's two Neymars, and every single club offered the same.
> He'd got five stars, so the transfer screen thought he was the best player in the world.
> Nobody had told it he plays in the National League.
> So now it looks at what league you're in first.
> Same sort of player, nineteen years old, and he's about three hundred grand.
> Get him to the Premier League and he's a hundred and twenty million, which is still a lot of money for a teenager.
> What's the worst signing your club's ever made?
The game's money is stars, so say "million", never "pounds". Cause read in `lib/star/transferInterest.ts`.

## 7. My game gave out 70 Ballon d'Ors
> My football game gave me seventy Ballon d'Ors.
> Day {DAY} of building it, and I ran two hundred and thirteen seasons to see if it was too easy.
> It was too easy. Messi's got eight.
> You could start in the Championship, and nineteen careers out of twenty still finished with one.
> You didn't even have to win anything. One big season was enough.
> So now you've got to be in the Premier League, and you've got to win something big that season.
> Same two hundred and thirteen seasons, and it's four.
> So yeah, now it might be too hard.
> Who's the worst player to ever win one?
Rule read in `lib/star/ballonDor.ts`: a major trophy that season means the league, the Champions League, the World Cup or the Euros.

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

## 11. Three in four free kicks went in
> Three out of four free kicks went in, in my football game.
> Day {DAY} of building it.
> In the Premier League it's about four in a hundred. Ward-Prowse is the best there is, and he's on twelve.
> The keeper just stood there. He'd stand behind his own wall, same side, and watch it go in the other side.
> So now he covers the side the wall doesn't, and he can't see it until it's come over the top of them.
> And the wall doesn't always jump, so going under it is a gamble.
> So it's sixteen in a hundred now. Still easier than real life, but I want people to score them.
> Who's the best free kick taker you've ever seen?
Measured on 25 Dec with the game's own free kick test (100 kicks each). Measure it again before recording.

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
The hair is still drawn, not cut from the photo. CHECK the cause line against the 28 Sep face scan. Use Harry's own face for before and after.

## 14. I dragged him into S tier and my website died
> I drag Bruno Fernandes into S tier and the whole website dies.
> Day {DAY} of building my football game, and this one's from before it was even a game.
> In March it was a tier list site. You drag footballers into rows, and that's pretty much all it did.
> Then we let a list have its own rows, with its own names and colours.
> So the page drew the new rows, but it was still keeping the footballers in the old ones. Drop him in a row it's never heard of and it falls over.
> It did that for eighty-eight days. On a tier list site.
> Now he goes in S and he stays in S.
> Who's going straight in your D tier?
Found on 25 Dec 2026 by running the old website again. It came in with `c3d7391a0` (23 March, lists with their own rows) and was fixed in `0782471ec` (19 June, "Fix drag-and-drop crash on custom-tier tierlists"). SEEN: the 31 March version crashes the moment a picture passes over a row. It only hit lists that had their own rows. How to run an old version: `../v66-series-ep0-trailer/old-builds.md`.

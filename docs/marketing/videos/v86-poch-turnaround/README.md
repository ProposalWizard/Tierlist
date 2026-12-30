# v86 · How Pochettino turned Man United around (hub long 027)

Harry, 30 Dec 2026: "united are winning, can we make how Poch has turned it around video, use research and have it ready as quickly as possible".

Angle: United's turnaround happens just after half-time (Bruno 53 at Arsenal, Tielemans 47 and Rashford 51 v Forest).

- `long/lines.json` the script · `long/vo86.py` the voice (clone G) · `long/scenes86.py` every scene · `long/build86.py time | mix | --cuts | --check`
- `long/sheet86.py` one still per scene · `long/motion86.py` how a scene moves · `long/part86.py` renders part of the film (chapters 1 to 4 before full time, the ending after)
- Thumbnail: `_shared/yt_thumb.py`, "THE POCH / SWITCH", EXPLAINED (the Cunha layout). Photo stays in `.recordings/`.

Facts: results and goals from two or more sources each. One source only: shots 9 v 2 and the ten Dorgu passes (Opta, via Dongqiudi), 10.5 to 16.3 balls won back (OneFootball), John Chapman 1921 (OneFootball). Double sessions: Senne Lammens to Sky Sports.

## Version 2 (30 Dec, 20:15)
Harry: "okay analysing all games and adding a sunderland bit is the best idea, also remove captions and music/sound effects- ill do that in chat gpt, I'd also like more real images that are combined in".

- All games, half by half, on one goal clock. United's goals before Sunderland: 8, 10, 30, 33, 45+4, 47, 48, 50, 51, 53, 81, 88. Five of the twelve in 47 to 53, three games (Sporting, Forest, Arsenal). Behind at half-time in six of nine.
- Goals let in: Liverpool 10, 13, 66, 82 · Sporting 33, 80 · Brentford 19, 32, 82, 90+1 · Newcastle 30, 85 · Coventry 53 · Leipzig 63 · Palace 35, 59 · Arsenal 7, 32, 49.
- Real photos (press) from each game, credited on screen, kept in `.recordings/`, never in git. `scenes86.py`: `photo`, `stand`, `goalclock`, `game`.
- No subtitles, music or effects. The bottom strip (below y 880) stays empty for his captions.

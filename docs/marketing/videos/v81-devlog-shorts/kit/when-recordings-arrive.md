# When Harry's recordings arrive

He reads `docs/marketing/videos/read-aloud/sat-26-dec.html`. Recording 3 is short 1, recording 4 is short 2, recording 5 is short 3. Nine lines each. The words on that page are the same as `lines.json`, word for word (checked 25 Dec).

## The three commands
Put the path of his file between the quotes. Any phone file works (m4a, mp3, wav, mov, mp4). Run them one at a time, in the background.

**Recording 3, about 11 minutes**
```
nice -n 10 python3 /home/user/Tierlist/docs/marketing/videos/v81-devlog-shorts/build/take.py s1 "/path/to/recording-3.m4a" --make
```
**Recording 4, about 13 minutes**
```
nice -n 10 python3 /home/user/Tierlist/docs/marketing/videos/v81-devlog-shorts/build/take.py s2 "/path/to/recording-4.m4a" --make
```
**Recording 5, about 11 minutes**
```
nice -n 10 python3 /home/user/Tierlist/docs/marketing/videos/v81-devlog-shorts/build/take.py s3 "/path/to/recording-5.m4a" --make
```

**All three in one long file instead? One command, about 35 minutes. Give it a time limit of 60 minutes: the usual 30 is too short.**
```
nice -n 10 python3 /home/user/Tierlist/docs/marketing/videos/v81-devlog-shorts/build/take.py all "/path/to/one-long-file.m4a" --make
```

The times were measured on 25 Dec with other builds running (load 17 to 26): 664 s, 747 s and 643 s for reads of 44, 56 and 58 seconds. About a third is listening, the rest is making the video. The 35 minutes is added up: 12 to listen, measured, and three renders. Not run in one go.

## What comes out
One new file per short in `.recordings/v81-devlog-shorts/`. Its name is the last line the command prints. It always gets the next free number, so it is the highest number for that short, and nothing is written over. A second try gets the next number again.

**Never post a guide-voice version.** Every file from before Harry's recording has the guide voice. `python3 build/make.py s1 times` writes "guide voice" or "recorded voice" above the table in `script.md`.

A slower read is fine: the pictures and captions wait for him. Tested at 20% slower than the guide: 44, 48 and 44 seconds.

## What to look for in the printout
- **ok**: the line is in.
- **CHECK**: it is in, but it heard some words wrong, or he ran into the next thing without a pause. Listen to that line. Words in ( ) are in the cut, words in [ ] were left out.
- **NOT HEARD** then **STOPPED**: a line is missing, so nothing is rendered. Ask him for that one line only and run the same command on the new file. The other eight stay.

He can fluff a line and say it again: the last good read is used.

Then listen to the whole short once. His voice gets the same clean-up as in the Bellingham film, but it was tested with the guide voice only, never with a real person.

## If a posting day moves
Line 2 of each short says the day out loud. 155, 156 and 157 are only right for 26, 27 and 28 December. If a day moves, do this BEFORE he records:
1. Change `post` in `config.json`.
2. `python3 build/kit.py`, then `python3 ../read-aloud/build_sat.py` (his page), then `python3 build/covers.py` (the number is on the covers).

If he has already recorded, he reads line 2 again with the new number, and it goes in like a missing line.

## What the machine needs
The filmed clips in `.recordings/v81-devlog-shorts/footage/` (45 MB, not in git) and `pip install faster-whisper`. If the machine was wiped, the clips have to be filmed again: `build/film/README.md` (the real old versions: `build/film/film_real.sh`).

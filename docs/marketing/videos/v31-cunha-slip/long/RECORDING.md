# Filming guide: "Why Matheus Cunha Falls Over Every Time He Shoots"

The graphics are the main show. Your face comes in 11 times, for 2 to 5 seconds each (about 14% of the video). It is there to keep people watching, not to fill the screen.

## 1. Set up (5 minutes)

1. **Phone on its side (landscape).** A portrait video is refused by the build.
2. **1080p or 4K, 30 fps.**
3. **Phone at eye level**, about 1.5 m away. Use a stand or a pile of books.
4. **Frame from the waist up**, centred, with your head in the top third and a hand's width of space above it. Leave room at both sides: you point, lean and spread your arms.
5. **Light from the front** (face a window, or a lamp behind the phone). No bright window behind you.
6. **Plain wall behind you, about 1 m back.** Five of the moments cut you out of the background (marked ✂ below). A plain wall makes that clean.
7. **Plain top, no logos or writing.** The build may flip the picture left to right, and writing would come out backwards.
8. **Sound:** a clip-on mic if you have one; if not, the phone close by. Quiet room, soft things around (sofa, curtains).

## 2. How to record

1. **Read the WHOLE script on camera, in one take**, looking into the lens. The script is §4 of `../youtube-long.md`.
2. **Fluffed a line?** Pause, then say the whole line again. The build keeps your last good take and cuts the rest.
3. **Don't rush.** About the speed you'd talk to a mate. The build cuts long pauses down for you.
4. **Do the actions below on their lines.** The rest of the time, just read naturally. The camera only shows you at these 11 moments.
5. **Send the original file through Google Drive** (not WhatsApp, which shrinks it).

## 3. The direction sheet (the 11 moments)

Times are estimates; they move to fit your real reading. ✂ = you are cut out of the background, so the plain wall matters most here. "YOUR RIGHT" means your own right hand side.

| # | About | The line | What to do | Hold | Screen |
|---|---|---|---|---|---|
| 1 | 0:14 | "Genuinely. I think it might be on purpose." | Look straight into the lens. Deadpan, no smile. | 1 s after the last word | Full screen, your name appears below |
| 2 ✂ | 0:30 | "First, is he actually good at this, or does he just fall over a lot?" | On "or does he just fall over a lot?" shrug, palms up, eyebrows raised. | To the end of the line | You on the right, a "?" above your head, the graphic on the left |
| 3 ✂ | 0:47 | "…only Phil Foden beat his expected goals by more." | On "only Phil Foden", point up and out to YOUR RIGHT, high, as if at a screen beside you. | To the end of the line | You on the right, pointing at the chart |
| 4 | 1:00 | "So he scores the ones he shouldn't. The question is how." | Say it to the lens. On "how", lean in a little. | | Full screen, zoom in, "HOW?" |
| 5 ✂ | 1:08 | "Most strikers take one big braking step…" | On "one big braking step", lean back and push both palms forward, like slamming on the brakes. | 1 s | You on the left, the 3D striker brakes beside you |
| 6 | 1:50 | "Think about it as a keeper. No brake, no warning." | Bend your knees into a keeper's stance, hands out wide, eyes darting left and right. Say the line from there. | Whole line | Split screen with the keeper |
| 7 ✂ | 2:30 | "…Outside his standing foot. Leaning away. At full speed." | On "leaning away", lean your whole body to YOUR RIGHT like you're about to topple, arms out. | 2 s | You stand inside the 3D pitch, next to Cunha |
| 8 | 2:36 | "Once the ball's gone, nothing's holding him up. So down he goes." | On "So down he goes", drop straight down out of shot (crouch fast). | Stay down 1 s, then come back up | Full screen, "THUD" |
| 9 | 2:58 | "The one he likes most. The one where he ends up on the floor." | Small smile on "likes most". Then a flat, tired look on "floor". | 1.5 s | Full screen, freeze and zoom |
| 10 ✂ | 3:49 | "So which one's doing it right?" | Both hands out, palms up, like weighing two things. Bob them up and down; look from one to the other. | Whole line | Cunha and Mbappé sit on your hands like scales |
| 11 | 4:19 | "Well. The slip isn't the point. It's the price." | Pause after "Well." Look into the lens. A small nod on "price". | | Full screen, zoom in, "THE PRICE" |

## 4. The one command

When the video is on this computer:

```bash
cd /home/user/Tierlist/docs/marketing/videos/v31-cunha-slip/long && python3 build_long.py --final --cam /path/to/harry.mp4
```

- The camera's own sound is the voice. If you also recorded sound on a separate mic, add `--audio /path/to/voice.wav` (it lines the two up by itself).
- Add `--mirror` to flip the picture left to right.
- The finished video lands at `/home/user/Tierlist/.recordings/v31long/knowitball-v31-long.mp4`.
- To check it first without your footage: `python3 build_long.py --preview` (silent, with grey stand-ins where you will be).

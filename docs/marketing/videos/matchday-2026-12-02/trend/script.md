# Trend clone: "Everyone in my town is locked in" (Newcastle v Man United, 2 Dec 2026, 20:15)

Post the cut that matches the full-time result. All three use the same 3D film. Only the caption changes.

| Result | File | Caption on screen |
|---|---|---|
| Win | `win/knowitball-trend-locked-in-win.mp4` | bruno when we finally won at newcastle: |
| Loss | `loss/knowitball-trend-locked-in-loss.mp4` | dorgu 5 minutes after we lost to newcastle: |
| Draw | `draw/knowitball-trend-locked-in-draw.mp4` | dorgu celebrating a point at newcastle like we won the league: |

Length: 12.6 s, 1080×1920, 30 fps. The sound track is silent.

## What happens on screen

| Time | Picture |
|---|---|
| 0:00 – 0:04.0 | "Locked in": our player in a red kit stands dead still in a street by the ground and stares down the camera. The camera pushes in slowly. |
| **0:04.0: THE DROP** | A hard cut to a wide shot. He and four team-mates do the Twist in the street. |
| 0:04.0 – 0:12.6 | Everyone dances. The team-mates are a fraction of a beat behind him. |
| last 0.6 s | A small "knowitball" mark. There is no end card, because one would break the trend. |

The caption sits across the frame at y ≈ 1180, which is just below the middle. That spot keeps the dancers' arms and faces clear. It shows all the way through, like a Snapchat caption. A small "made in our game" tag sits top left. All words are inside the safe box (x 64–940, y 270–1420, FACT-KIB-019).

## Sound (add it in the TikTok app)

- **Which sound:** in TikTok, search *"everyone in my town is locked in"* and pick the sound with the most videos: the one where it goes quiet and then the dance remix kicks in ("huh, huh, huh").
  - **Not checked:** web search did not find this trend or its sound's real name (2 Dec 2026). The name and the drop time below are a guess. Check the sound in the app before posting.
- **Line up the drop:** our cut drops at **0:04.0**. In the TikTok editor, drag the sound's start until its beat drop lands at 0:04.0, on the cut from the close-up to the wide dance.
- If the sound's drop is later than 4 s into the clip, start the sound later in its own track. The 4 s "locked in" part holds up at that length.

## Post caption (pick the one for the result)

- **Win:** `everyone in manchester tonight 🕺 what was the score? 👇 ❤️ if you were locked in all game. join the discord: discord.gg/4kvXDZRBnh`
- **Loss:** `how we're coping after newcastle 🕺 who's to blame? 👇 ❤️ if you're still dancing anyway. join the discord: discord.gg/4kvXDZRBnh`
- **Draw:** `a point is a point 🕺 good result or bad result? 👇 ❤️ if you'd take it. join the discord: discord.gg/4kvXDZRBnh`

Hashtags (5): `#manutd #newcastle #lockedin #footballtiktok #knowitball`

**Pinned comment (all three):** `made in our football game, knowitball 🎮 what should we make him do next? 👇 discord.gg/4kvXDZRBnh`

## Rules checked

- **RUL-KIB-009 (engagement):** the comment question and the ❤️ line are in the post caption and the pinned comment, not on screen. A question in the first 3 s or an end card would break the trend. The Discord link is in both the post caption and the pinned comment.
- **RUL-KIB-010 (sound):** silent. No effects. The trend sound is the only sound.
- **No real badges and no real faces:** the kit is our invented red one (Knowitball FC, the game's default club). The faces are our drawn Style A men. Bruno and Dorgu are named only in the caption.
- **3D rules:** the men are at real size (RUL-3D-006) and the people are spaced 1.4 m apart, so arms never meet. Body overlap was checked by eye on the frames (RUL-3D-005). The loader has meshopt, because it is the game's own director (RUL-3D-007).

## How it was made (to remake it)

- Dance: CMU motion capture 141_12, "Dance, Twist" (mocap.cs.cmu.edu, free for any use). It is retargeted onto our people's skeleton by `tools/mocap3d/build.py` into a scratch folder (`build/dance_build.py` → `build/dance.json`). **The game's clip files are not changed.**
- Scene: test scene `trend-dance` in `lib/star/cutscene/testScenes.ts` (bench and filming only, never in a career). It uses the street set, five men in the default red kit, a close-up push-in, then the wide shot at `TREND_DROP` = 4.0 s.
- Film: `node build/film.mjs http://localhost:PORT --out <frames>`. It hands `dance.json` to the actors, then calls `__frameStep.seek(t)` once per frame at 30 fps.
- Cut: `python3 build/compose.py <frames>`. It adds the captions (`build/captions.json`), the tag, the mark and the silent track, and writes all three mp4s.

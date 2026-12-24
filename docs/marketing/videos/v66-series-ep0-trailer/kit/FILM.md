# v66 filming kit: the series trailer (episode 0), "How we made the game"

> **Changed 24 Dec 2026: this is now EPISODE 1, not a 90-second trailer.** Why: GAFFER (6,150 subscribers) got 93k and 127k on full episodes. The teleprompter is the live script; the shot list and T-lines below are the old trailer.
> - Title: **I'm Making My Own Football Game (I Can't Code)**. About 6 to 8 minutes.
> - Film: E02, E03, E10, E16-E19 to camera (DJI). E01, E04-E09, E11-E13 voice-over. **E14-E15: start a new career and play one full match live** (OBS + webcam, about 15 min of filming, 2 to 3 min used).
> - Sources: E04-E07 SESSION_LOG (March, June, 25 Jul, 7 Aug) · E09 SESSION_LOG 7 Aug (300 matches, 1.75 goals) · E11 patch note 0.3 (34%) · E12 0.2 · E13 0.37.
> - Harry decides before filming: is he happy to send strangers to the live site (E17), and will he really fix what they pick (E18)? If not, skip those lines.
> - Old lines are in `prompter-v1.json`.

**Post: Mon 21 Dec, 18:00 UK** (UCL imperialism is held to Mon 18 Jan: no Champions League this week, week plan).
Plan and the 13 episodes: `docs/marketing/plans/series-how-we-made-the-game.md`. Board: `idea-build-football-game-series`.
Teleprompter: `teleprompter.html` (this folder). Written Thu 17 Dec 2026.
**Code:** v66 is the next free number in `docs/marketing/videos/` (v65 is Benfica). Change it if the board says otherwise.

## The 5 lines

1. A 90-second trailer, 16:9, Harry to camera, plus 4 lines over real game clips. Then a 9:16 short cut from it.
2. Sun 11:00: film 11 lines on the DJI from the teleprompter (about 20 min with retakes).
3. Ask Mikey and Leo for one 5-second selfie line each (optional, by Sun 20:00).
4. Check every feature in the script is live on knowitball.co.uk (RUL-KIB-004). If one is not, say so and Claude swaps the line.
5. Claude cuts Sunday; you check Monday 10:00; post 18:00.

---

## 1. Have ready

- [ ] DJI on a tripod, at the desk or the room you'll film the series in (it sets the series look).
- [ ] Teleprompter on the phone or a second screen.
- [ ] Light from the front (window or lamp behind the camera).
- [ ] Nothing to type into an AI for this one. No accounts needed.
- [ ] Old footage: anything from before September (the tierlist site, the draft game, the July career). Upload any
      screenshot or recording you find. None = Claude marks those shots "ILLUSTRATION" (RUL-KIB-002).
- [ ] **Your indie-dev references, if you have them.** They decide the series format and this trailer's opening
      (series plan, "Where Harry's indie-dev references slot in"). Without them, this kit's format stands.

## 2. The shot list, in order

| # | Shot | Camera | Runs (film) | Used | What to say |
|---|---|---|---|---|---|
| Z1 | Harry to camera: who we are, how we build, where it started | DJI | 10 min | 0:35 | T1-T7 |
| Z2 | Voice-over lines (same seat, same take is fine) | DJI mic | 5 min | 0:25 | T8-T11 |
| Z3 | Harry to camera: the promise | DJI | 5 min | 0:20 | T12-T15 |
| Z4 | Mikey selfie, landscape (optional) | his phone | 2 min | 0:03 | MK |
| Z5 | Leo selfie, landscape (optional) | his phone | 2 min | 0:03 | LE |
| Z6 | Thumbnail still: Harry at the desk, the game on the screen behind | DJI still | 2 min | thumbnail | nothing |

Claude adds (no filming for Harry): today's game (career, a goal video, the 3D garden), the patch notes zero page
(v0.1), the patch-note list scrolling, the old site if you found it.

## 3. Every line and its source (RUL-KIB-004: every number from a patch note or the session log)

| Line | Fact | Source | Live? (Harry ticks) |
|---|---|---|---|
| T2 | Two of us don't write code | RUL-ALL-002 (Harry and Mikey) | n/a |
| T4 | Started as a tierlist website | `SESSION_LOG.md`, March 2026 | n/a (history) |
| T5 | Draft game; July career; first match = countdown + coin flip | `SESSION_LOG.md` 25 Jul and 7 Aug ("chances used to arrive on a countdown with an independent coin flip") | n/a (history) |
| T6 | 21 September: patch notes zero | `lib/patchNotesData.ts` v0.1, published 2026-09-21 | n/a |
| T7 | 146 patch notes | `lib/patchNotesData.ts`: 146 entries, v0.1 to v0.151 (counted 17 Dec) | n/a |
| T8 | Every goal recorded as a video | patch note 0.35; CLAUDE.md "Goal videos are recordings" | [ ] |
| T9 | 211 nations in real kits | patch note 0.59; CLAUDE.md "Nation kits" | [ ] |
| T10 | 3D garden, shop, casino | patch notes 0.30, 0.42 | [ ] |
| T11 | A centre-back won the Golden Boot as a striker (a bug, fixed) | patch note 0.37 | n/a (history) |
| T13 | "All the way to the beta" | patch note 0.149: the 60-day plan. It is a PLAN, said as a plan | n/a |

## 4. Timeline (UK time)

| When | Who | What |
|---|---|---|
| Thu-Sat, any time | Harry | Look for old footage; send the indie-dev references if you have them |
| Sat | Harry | Send Mikey and Leo their line (section 2) |
| **Sun 11:00-11:30** | Harry | Z1-Z3, Z6 on the DJI. Upload |
| Sun 20:00 | Mikey, Leo | Selfie lines in (optional) |
| Sun 12:00-Mon 08:00 | Claude | Cut the 90 s trailer (16:9) and the short (9:16), captions, 3 thumbnails, upload copy |
| Mon 10:00-10:30 | Harry | Notes on the cut; tick the "Live?" column |
| Mon 15:00 | Harry | Final check |
| **Mon 18:00** | Harry | **Post** the trailer (long) and the short |

## 5. Done when

- [ ] T1-T15 filmed, clean takes.
- [ ] Every "Live?" box ticked, or the line swapped.
- [ ] Old footage found and uploaded, or "ILLUSTRATION" accepted for those shots.
- [ ] Mikey and Leo lines in, or dropped.
- [ ] Episode 1's date decided (question in the week plan), so the end card does not promise a day we can't keep.

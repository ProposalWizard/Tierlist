---
id: FACT-DAT-027
type: fact
client: dat
tags: [three-d, career, data]
status: superseded
superseded_by: FACT-DAT-028
date: 2026-12-29
source: "lib/star/youPicture/make.ts:1-20"
summary: The careers page ("Choose your career") is ON and is the only saves screen; each card shows that save's own 3D player in front of his ground, drawn once and kept as a picture. How a save is kept did not change.
---
Harry picked it on 29 Dec 2026 (card D1): "your grounds but change the name and make it so it's your 3d character at that time in the save". On Harry only.
- Opened from Load, New career when all three are taken, and one row in Settings. The title is one line: `CAREERS_TITLE` in `lib/star/myCareers/cards.ts`. The old saves panel, its bars and the other two looks are gone.
- His picture: `components/star/YouPicture.tsx` (one line for any other screen: `<YouPicture career={career} />`). `lib/star/youPicture/look.ts` reads who he is in that save; `make.ts` draws him once in one hidden 3D drawing, then lets it go; `store.ts` keeps the picture on the device. He is drawn again only when his look, hair, kit, number, boots or ground change. No 3D: the painted player from behind.
- Change the pose, light or frame: raise `YOU_PICTURE_VERSION`, or old pictures stay.
- A career says one of three things: Saved, Saving, Only on this phone (one button that fixes it). Never show the words online copy, device copy, sync, checked or backup.
- Every rare message is one card: what happened, what is safe, one gold button (`SaveMessage.tsx`, queue in `SaveMessages.tsx`, never during a match).
- Works with and without `star_career_history.sql` (still PENDING). See it at `/star-careers-dev`.
Test: `tests/star/myCareers.mts`.

---
id: FACT-DAT-028
type: fact
client: dat
tags: [ui, career, data]
status: live
date: 2026-12-30
source: "components/star/careers/careers.css:1-30"
summary: Load career, Settings' Account and saves page and every message about a save share one look, Your ground (the ground behind, one bar, one card, one gold and one quiet button), written once in careers.css. Load career is the only saves screen. How a save is kept did not change.
---
Harry, 30 Dec 2026: "All of D needs to match the new ui decided in C" (RUL-UI-022).
- The shared parts are at the top of `components/star/careers/careers.css` (YOUR GROUND: `.kst-bar`, `.kst-gold`, `.kst-quiet`, `--card`, `--panel`, `--lead`) and `GroundBack` / `YouArt` in `pictures.tsx`. Restyle there and Settings, Load career, Earlier saves, the save code page, the sign-in cards, "Your saves are full" and every save message change together. `tests/star/myCareers.mts` fails if one of them brings its own buttons back.
- A message about one career shows him at his ground across the top; one about the device shows only its sign.

Harry picked the page on 29 Dec 2026 (card D1): "your grounds but change the name and make it so it's your 3d character at that time in the save". On Harry only.
- Opened from Load, New career when all three are taken, and one row in Settings. The title ("Load career") is one line: `CAREERS_TITLE` in `lib/star/myCareers/cards.ts`. The old saves panel, its bars and the other two looks are gone.
- His picture: `components/star/YouPicture.tsx` (one line for any other screen: `<YouPicture career={career} />`). `lib/star/youPicture/look.ts` reads who he is in that save; `make.ts` draws him once in one hidden 3D drawing, then lets it go; `store.ts` keeps the picture on the device. He is drawn again only when his look, hair, kit, number, boots or ground change. No 3D: the painted player from behind.
- Change the pose, light or frame: raise `YOU_PICTURE_VERSION`, or old pictures stay.
- A career says one of three things: Saved, Saving, Only on this phone (one button that fixes it). Never show the words online copy, device copy, sync, checked or backup.
- Every rare message is one card: what happened, what is safe, one gold button (`SaveMessage.tsx`, queue in `SaveMessages.tsx`, never during a match).
- Works with and without `star_career_history.sql` (still PENDING). See it at `/star-careers-dev`.
Test: `tests/star/myCareers.mts`.

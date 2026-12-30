---
id: FACT-DAT-026
type: fact
client: dat
tags: [ui, career, data]
status: superseded
superseded_by: FACT-DAT-027
date: 2026-12-28
source: "lib/star/myCareers/cards.ts:1-30"
summary: My careers (three looks of one saves screen) is built and OFF until Harry picks; one line in lib/star/myCareers/look.ts puts it in the game. How a save is kept did not change.
---
Built 28 Dec 2026 (card D1, Harry: "in general D is confusing and looks bad - think it needs a big revamp"), on Harry only.
- The switch: `MY_CAREERS_LOOK` in `lib/star/myCareers/look.ts` ("grounds", "pegs", "colours"; null = the saves of FACT-DAT-025). See them at `/star-careers-dev`; "In my game" there tries one in the real game on that device only.
- One page (`components/star/careers/`), opened from Load, New career when full, and one row at the top of Settings. Words and lists: `lib/star/myCareers/` (`cards.ts`, `messages.ts`); what a tap really does: `ways.ts`, which calls the same storage functions as before.
- A career says one of three things: Saved, Saving, Only on this phone (one button that fixes it). "Not saved" shows only when neither the phone nor the account has it. Never show the words online copy, device copy, sync, checked or backup.
- Every rare message is one card: what happened, what is safe, one gold button (`SaveMessage.tsx`, queue in `SaveMessages.tsx`, never during a match).
- Works with and without `star_career_history.sql` (still PENDING).
Test: `tests/star/myCareers.mts`.

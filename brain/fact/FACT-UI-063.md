---
id: FACT-UI-063
type: fact
client: ui
tags: [career, ui]
status: live
date: 2026-12-28
source: "lib/guest/bringIn.ts:1-30"
summary: How play first works: a guest's careers stay in the browser and move into the account on sign-in, whatever it already holds; the golden card asks after the first win, the first season or Today's goal, once a session at most.
---
Built for RUL-UI-019. It replaces the daily card from day 7 (25 Oct 2026).
Rewards for signing in: any device, 2 energy cans once, Knowitball XP earned so
far, 150 XP a day. The launch switch still decides who reaches the game. Every
case of the move: `tests/star/guestBringIn.mts`. The schedule:
`lib/guest/promptSchedule.ts`. Way back: NEXT_PUBLIC_PLAY_FIRST=off.
Harry said yes to the 150 XP a day for every signed-in player, from the first push (29 Dec 2026, chat).

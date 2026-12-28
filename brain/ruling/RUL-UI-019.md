---
id: RUL-UI-019
type: ruling
client: ui
tags: [career, ui]
status: live
date: 2026-12-28
source: "lib/guest/config.ts:26-40"
summary: Play first on the website: nobody has to sign in to play; signing in is offered with a reward, on Home at good moments, at most once a session, always with Later; the careers played before always come along.
---
Harry, 28 Dec 2026, on card C1: "yeah that's okay we can give the option without
forcing it - and give incentives once in game to sign in (daily login/ progress/
saves on cloud/ knowitball xp for wider knowitball stuff etc)". It replaces the
daily card from day 7 (25 Oct 2026). Moments: first win, first season, Today's
goal (once a week). Rewards: any device, 2 energy cans once, Knowitball XP earned
so far, 150 XP a day. The launch switch still decides who reaches the game. The
careers move in `lib/guest/bringIn.ts`; every case: `tests/star/guestBringIn.mts`.
Way back: NEXT_PUBLIC_PLAY_FIRST=off.

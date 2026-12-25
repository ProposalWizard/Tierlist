---
id: FACT-UI-031
type: fact
client: ui
tags: [economy, ui]
status: live
date: 2026-12-25
source: "PAID_ITEMS.md:55-95"
summary: Gems for real money are built but off: a Gems tab in the Store, Stripe checkout and webhook, refunds and the Golden Pass; they switch on only once two Stripe keys are in Vercel and star_gems_shop.sql has run; no rewarded adverts are built.
---
Harry, 24 Dec 2026: "pay to win can happen over time - also in story mode this
is different to career". So: paying may help you win if it builds over time;
never unlimited energy, match results or a ready-made star; career mode only
(story mode needs its own money plan). Gems live only in the database, never
in the save. Tried in a browser with pretend Stripe answers, never against real
Stripe. A test key means admins only. star_gems_shop.sql also fixes spend_gems,
which always failed before.

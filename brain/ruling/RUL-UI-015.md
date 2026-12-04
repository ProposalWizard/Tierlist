---
id: RUL-UI-015
type: ruling
client: ui
tags: [ui, economy, team]
status: live
date: 2026-12-01
source: "lib/star/screenLooks.ts:1-30"
summary: Stats (with Records, Achievements, Contract), Shop, Training and Store wear the League page's look (Mikey picked Stats B, Shop C, Training A, Store B); each screen's frozen original is in components/star/legacy-ui-2026-12 and one word in lib/star/screenLooks.ts brings it back.
---
Mikey, 1 Dec 2026: "go back to the previous design for the shop, for example,
and you just go back to exactly how it is right now"; "save the original
versions ... very well, there is quite a high likelihood we go back to a lot of
them". He picked, from the concept page: Stats = B (card stays the hero, this
season and career in a glass panel beside it, the League tab bar under it, every
block below a glass panel), Contract and Achievements = the glass-panel
concepts, Shop = C (the item's levels, Buy and "you'll have" on the page, no
pop-up sheet), Training = A (stadium backdrop, no green pitch), Store = B (picture
cards two across, League tab bar). Replaces RUL-UI-010 (the navy menu shop).

- To go back: in lib/star/screenLooks.ts change the screen's word from "new"
  to "old" (stats, shop, training, store). One word, one screen. No Settings row
  (RUL-UI-001): a line for the team.
- The originals are byte copies in components/star/legacy-ui-2026-12/ (read its
  README), imports pointed at the shared parts. Do not restyle them. Also in git:
  commit 95077069 on branch Mikey is the whole game before the restyle. A git tag
  could not be pushed from the cloud session (the remote hung up), so there is none.
- Prices in the Shop are green buttons like every main button (the concept's
  choice; Mikey did not say otherwise). The Fame + Money bars on the Shop and
  Store stay (RUL-UI-009): "the star pass and energy do change ... that should still be the same".
- Not changed (not asked): Star Pass and Locker, the phone, Sponsors, Ownership,
  Settings, the seven different Back buttons.

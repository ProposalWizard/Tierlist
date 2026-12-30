---
id: FACT-UI-071
type: fact
client: ui
tags: [three-d, rule, ui]
status: live
date: 2026-12-30
source: "lib/star/still3d/, components/star/StillPlayer.tsx, StillPlace.tsx, scripts/still3d/README.md"
summary: Without 3D every screen shows ready-made pictures of the real 3D player in his own head, skin, hair, beard, kit, pattern and number (StillPlayer; poses home, back, bust), and each 3D place shows its picture with him in it and its doors as buttons (StillPlace). Never the flat drawn man.
---
Card E8 (Harry, 30 Dec 2026: "the game can't look trash as soon as 3d is off"). Pictures in public/star/still3d, drawn from the real 3D by scripts/still3d/bake.mjs and coloured in the browser on a plain canvas; about 45 KB a man and pose. A new head, or a changed body, kit or light: bake again (its README). The kick screen has its own picture, its ball in the same place as the taps (still3d/kick.ts). The main menu with 3D on is FACT-UI-067; its "no 3D: the empty place" is replaced: the ready-made man from behind stands there (stillOnMenu, in his place's light). Tests: tests/star/still3d.mts.

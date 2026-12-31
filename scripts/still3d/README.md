# The 3D player and the kick screen, without 3D

Card E8 (Harry, 30 Dec 2026): *"the game can't look trash as soon as 3d is off."* Where a phone or computer cannot draw 3D, the
game shows ready-made pictures of the real 3D instead. Any player still gets his own head, skin, hair, kit, pattern, number and boots.

- **Use it:** `<StillPlayer ask={stillOf(career, "home")} />` (`components/star/StillPlayer.tsx`), or `still()` / `stillUrl()` from
  `lib/star/still3d/still.ts`. Poses: `home` (standing, three quarters on, with or without his ball), `back` (from behind, hair to shins, in the main menu's own frame, name and
  number), `bust` (head to waist: cards and chips), `suit` (the same in a suit: the boss, the chairman, your agent; four heads, `SUIT_HEADS`).
- **A 3D place** (garden, street, shop, house, barber, gym): `components/star/StillPlace.tsx`, the loading screen's picture of it with him in it.
- **Signing and the big nights:** `lib/star/still3d/office.ts` (the office, you and the boss) and `components/star/StageStill.tsx` (the Golden Ball,
  the season awards, the farewell): a picture of the empty 3D place, the men standing in it.
- **The gym:** `components/star/GymLight.tsx` (every machine as a button, the same thumb games); its picture is made by `gym.py`.
- **What is stored:** `public/star/still3d/`, about 45 KB a head and pose. `lib/star/still3d/format.ts` says what each file is.
- **How it is put together:** `lib/star/still3d/paint.ts`, a plain canvas, no WebGL.

## A new head, or the body or light changed

    node scripts/still3d/bake.mjs h24                 its three poses (about 1.5 minutes)
    node scripts/still3d/bake.mjs --missing           every head that has none yet
    node scripts/still3d/bake.mjs h24 --check=DIR     the real 3D and the painted picture, to compare by eye
    node scripts/still3d/bake.mjs --ball              the ball at his feet
    node scripts/still3d/bake.mjs --office            the signing office, empty
    node scripts/still3d/bake.mjs --gala=ball         the Golden Ball's stage, empty (--gala=awards:0.5 the awards room at 0.5 s)
    node scripts/still3d/bake.mjs --prizes            the Star Pass prizes that are live 3D

Give a new head its skin and hair in `page.ts` (`SHOWN`). Drawn again: put `STILL_VERSION` up by one in `format.ts`.
`tests/star/still3d.mts` fails while a picture is missing.

## The kick screen's picture

`kick-ground-day|night.webp` (the ground and goal, no ball) and `kick-ball-day|night.webp` (the ball and its shadow, a patch on it)
are shots of the 3D kick screen itself: `/star-mss-dev?kick2d=1`, a penalty, a phone at two dots a pixel, once with the ball and
everyone hidden and once without the ball, cut and cleaned by `kick.py`. `KICK_STILL` in `lib/star/still3d/kick.ts` says where the ball is in it.

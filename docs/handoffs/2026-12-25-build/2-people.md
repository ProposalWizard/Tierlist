# Lane: hands, lips, hair, beards, collars, glasses (workspace `/home/user/wt/people`, port 3122)

Your list is in `docs/handoffs/2026-12-24-analysis/3-people-motion-voice.md`, sections **B (hands)** and **F (Harry's own list)**. Causes and files are already named there. Section A (faces reacting) and G (talk screen) belong to the talk lane. Section C (football moves) belongs to the moves lane. Sections D and E: not now.

Harry, 24 Dec: lips the same colour as the skin, bad hair, necks and collars, hats, glasses not on the ears, hands not picking things up or signing, painted-on beards. 25 Dec: "upgrade the 3D in any place necessary … upgrade the animations, upgrade everything where necessary."

## Order (stop at a good place, commit after each)
1. **Thumbs.** Weight them in `scripts/people3d/build_toon_bodies.py` (they move nothing today, 0.000). One man first: fist, mic, pen, phone, thumbs-up, before and after. Good? All 16 bodies. Women's files stay under 2150 KB. If the build needs Blender, it is installed; if a source file is missing, say so and patch the packed GLB's weights with a script instead.
2. **Lips and face on YOUR player**: the drawn face everybody else has; lips readable on light, tan, brown and deep skin.
3. **Hair that moves** for men in talks, garden, shop, casino, street and cut scenes (`toon/hair.ts` `update(dt)`), with the draw and triangle cost written down.
4. **Beards with depth**: a thin raised shell with a broken edge for short, boxed and full; stubble stays painted.
5. **Collars and necks** on m1 and m2: a folded edge, no leftover dark cloth, checked with the head turned.
6. **Glasses arms**: bend and rest on the ear (`style3d/fit/rigid.ts`, about line 636). **Caps** lower and closer. Add a gap check to `tests/star/accessoryFit.mts`.
7. **Pick up, hold, sign, press, open a door**: one shared action (step to a spot, look, reach, close the fingers on the thing, attach on contact, lift, put back). The cut-scene system already has `reach`, `hand`, `trace` and `prop` tracks (`lib/star/cutscene/types.ts`, `hands.ts`): build on them, add the missing grips. Pen, cup, phone, door handle, car door, light switch.

## Yours
`lib/star/style3d/toon/**`, `lib/star/style3d/fit/**`, `lib/star/people/**`, `lib/star/people3d.ts`, `scripts/people3d/**`, the people model files in `public/star/`, `lib/star/cutscene/hands.ts`, `lib/star/cutscene/peopleAdapter.ts`, `lib/star/world3d/handProps.ts`, `tests/star/*accessory*`, `*toon*`, `*people*`.

In `lib/star/style3d/toon/shader.ts` leave the HOME light block (`HOME_LIGHT`, `uHome`, `uSmall`) to the lead: the men's brightness in the match is being fixed there now.

## Load first
Skill `3d-building`; then the parts of `docs/3D_HANDBOOK.md` on people, faces, accessories and how a model is rebuilt and packed. Bench and stills: `scripts/bench3d/{closeups,faces,headshots,hair-sheet,people-sheet}.mjs`, `/star-3d-bench-dev`.

## Proof
Before and after pictures for each item: close (head and shoulders), and at the size a talk shows on a phone. Save small WebP files in `docs/research/pictures/2026-12-25-people/`. If an after is not clearly better, do not ship it: say so.

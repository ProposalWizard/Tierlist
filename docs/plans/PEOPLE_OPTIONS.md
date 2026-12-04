# People: the physio and the karting drivers (3 Dec 2026)

Harry: "him specifically is a weird looking guy" (the physio room) and "the people in karting suck".
Pictures: `docs/plans/people-options/`. Made with `node scripts/people-options.mjs man|sheet|kart <tag>`
(no dev server; it packs `scripts/people-options-harness.ts` and serves it itself).

## A. The physio

**Who it is.** Not a man's preset. The physio is a woman (job U: `people/women.ts`, her own body `w1`,
head `h3`, skin Dark `#4a2b18`), cast by `storyPlaces/cast.ts` `herLook`. Harry read her as a man.

**Why she looked wrong (seen in the before stills):**
1. **Her hair.** At work the hair list was mostly "braids" (listed twice). On her body that draws tied-back
   braids on a close-cut scalp. From across the room it reads as a man's cornrows, with a hard line at the
   forehead. This was the biggest part.
2. **Her standing pose.** 60% of people stand in the "relaxed" clip. On her body it is a forward crouch:
   hips back, head out in front, arms hung forward. That is the "head forward on a thick neck" in the room still.
3. **Dark skin in a soft room light.** At room distance the darkest tones lose their shading. In close
   stills the faces are readable even before the fix (the sheet shows this), so this was the smallest part.

**What changed:**
- `people/women.ts`: at work (physio, canteen) "braids" is replaced by shoulder locs (twice). Locs frame the face.
- `storyPlaces/scene.ts`: every woman in a story place stands in the plain standing clip.
- `style3d/toon/shader.ts` `TOON_DARK_SKIN` (shared, every Style A body): the Dark and Deep tones (a little on
  Brown, nothing from Olive up) get a soft shine where the skin faces up and to the camera, a warm light on the
  upper edges (jaw, nose, arm), and a slightly less deep shade side. All of it is scaled by the scene's own light.
  The skin colour itself is not lighter. `?darkskin=0` turns it off on any page.

**Nobody got worse (measured, same page, same frame, off then on):** Olive, Tan, Light and Porcelain: average
change 0.0 grey levels. Brown: +0.2 to +0.8. Dark and Deep: +1.4 to +3.3 on the body, +3.5 to +8.9 on the face.
Pictures: `skin-range-before/after.webp`, `dark-presets-sheet-before/after.webp` (16 presets: every Dark/Deep
skin and hair kind, cornrows, braids, locs, twists, afro, high-top, plus Brown, Olive, Tan, Light, Porcelain).

**Pictures of her:** `physio-man-before-*` and `physio-man-after-*` (room, side, three-quarter, front, head).

**Still weak:** her face is the broad `h3` head, so she can still look masculine. Her polo has a cream club
collar that rings her neck. The dark-skin light is gentle: at phone size the difference on the men is small.

## B. Karting drivers

`karting/driver3d.ts`: each driver is the game's own person (`makePerson3d`, the same files the story places
load), posed once in the seat: hips in the seat, trunk leant back 20°, legs reached to the pedals either side of
the steering column, hands on the rim. A full-face helmet in his colour, sized round his measured head
(2.5 cm clear), with a visor and a stripe. A race suit in his kart colour, dark gloves and boots.
People are never resized; the kart is built round them (`KART_SEAT` in `scene3d.ts`).

- Far karts (over 12 m) draw the coarse body (`world3d/farBodies.ts`).
- Driver bodies and helmets cast no shadow below High (Low has the kart's soft patch, Medium the sun map without them).
- If the people files do not load, the old box figure drives. `?kdriver=box` shows it on purpose (before stills).
- Fixed while checking: the helmet first sat on top of the head like a cap (the face showed under it). It now
  covers the head from crown to chin. The steering wheel was a solid disc that caught the sky as a pale plate;
  it is now a rim, a hub and a bar. The feet came back 6 cm so the boots stay clear of the nose panel.

Pictures: `karting-drivers-before.webp`, `-before-close`, `-before-low`; `karting-drivers-after.webp`,
`-after-close`, `-after-side`, `-after-low`.

**Still weak:** the hands are posed once and do not turn with the steering. The knees are almost flat (as in a
real kart, but it reads stiff). The race frame time on this machine is software drawing, not a phone: 5 to 9 ms
a frame with people against 2.6 ms with boxes. Nobody has seen it on a phone yet.

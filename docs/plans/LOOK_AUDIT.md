# Look audit: how the 3D areas differ today

3 Dec 2026. Read-only. No game code was changed. Every number below was read from the code on branch Harry; every picture was taken from the running game.

**Key point:** there is no one look. 25 areas were checked and they set their picture in 25 places. Brightness runs from 0.92 to 1.30. Glow (bloom) is on in 9 of the 25 pictured and off in 16. The floor and wall detail runs from photo textures to plain flat colour.

**The sheet:** `docs/plans/look-audit-shots/_sheet.webp` (all 25 areas side by side, each labelled with its brightness and glow on/off). One picture per area is in the same folder.

## How the pictures were taken

- Phone size 390 x 844, 2 pixels per point, 3D quality forced to **High** (so glow, shadows and outlines are all at their fullest; on Medium outlines go, on Low glow and shadows go too).
- The buttons and menus were hidden so only the 3D shows.
- The test machine draws 3D without a graphics chip (slow, but the same picture).
- No player data key was on the machine, so club badges and faces fall back to the made-up ones. This does not change light, glow or texture.

## Words used in the table

| Word | Meaning |
|---|---|
| Tone curve | How bright light is squeezed onto the screen. ACES and AgX are two different curves. |
| Exposure | Overall brightness. 1.0 is neutral. |
| Bloom | The glow round bright things. "0.35 @1.1" = strength 0.35, starts on things brighter than 1.1. |
| Hemi | Soft light from the sky and ground (sky colour, ground colour, strength). |
| Sun | The one hard light that casts shadows (colour, strength). |
| Env map | A picture of surroundings that shiny things reflect. "Room" = a plain grey studio room. "Sky photo" = a real sky photograph. |
| Look H | The shared "broadcast" look: sky photo light + a finishing pass (bloom, contrast curve, colour tint, sharpening, dark corners, grain). Files: `lib/star/style3d/real/enhance.ts`, `post.ts`. |
| Style kit | The cut scenes' own finishing pass (small glow, cartoon colour bands, ink lines, dark corners, grain). Files: `lib/star/style3d/kit.ts`, `post.ts`. |
| Tier cap | Pixels per screen point by 3D quality: Low 1.25, Medium 1.5, High 2 (`lib/star/three3d/quality.ts`). |
| Shared renderer | The one drawing surface most areas borrow (`acquireRenderer`, `lib/star/three3d/perf.ts`). It resets brightness and curve to nothing each time, so every area sets its own. |

## The table

All files are under `lib/star/` unless a full path is given. Outline widths are a share of body size; outlines are drawn on High only (`TIER_PROFILES.outlines`).

| # | Area | File | Tone curve | Exposure | Bloom | Lights | Env map | Shadows | Outline / toon | Fog | Pixel cap | Finishing chain | Shared look helper |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | House | `home3d/scene.ts` | ACES | 1.05 (0.92 "living" house; also x time of day) | ON 0.35 @1.1 (Medium, High) | Hemi #fff3e2 / #6a5440 1.05 (living 0.7); sun #ffe0b0 1.7 (living #ffd7a0 2.1) | Room 0.4 (living 0.45) | Sun, 1024 | Player 0.006; toon people | none | Tier cap; stills up to 2.5 on High; dynamic | Look H indoor: bloom, curve 1.06, colour 1.05, dark corners 0.24, grain | enhanceH, tier profile, governor |
| 2 | Garden | `garden3d/scene.ts` | ACES | 1.0 day, 1.02 sunset, 1.15 night | ON 0.4 @1.2 golden (day 0.25 @1.5, night 0.7 @0.9) | Hemi #d6e2f0 / #5a4a2a 0.5; sun #ffc98c 3.3 (golden day); + lamp point lights | Sky photo, 0.32 (0.24 sunset, 0.1 night) | Sun, 2048 | Player 0.006; toon people | Yes, 30-110 m (42-150 big garden) | Tier cap; stills up to 2.5; dynamic | Look H outdoor + baked shade + colour cube 0.8 | enhanceH, baked light, shadow cache, sceneSavings |
| 3 | Shop | `shop3d/scene.ts` | ACES | 1.1 | ON 0.35 @1.1 | Hemi #ffe8cf / #2a1a10 0.55; fill #ffe4c4 0.45; spotlights (car spot 150) | Room 0.32 | Car spotlight, 1024 | Player 0.006; toon people | Yes, 22-42 m | Tier cap; stills up to 2.5; dynamic | Look H indoor + baked "shop" shade | enhanceH, baked light, sceneSavings |
| 4 | Street | `street3d/scene.ts` | ACES | 1.0 | ON 0.4 @1.2 | Hemi #d6e2f0 / #5a4a2a 0.55; sun #ffc98c 3.2; fill point 2.2 | Sky photo, 0.32 | Sun, 2048 | Player and walkers 0.006; toon people | Yes, 34-120 m | Tier cap; stills up to 2.5; dynamic | Look H outdoor golden + baked "garden" shade + colour cube | enhanceH, sceneSavings |
| 5 | Casino | `casino3d/scene.ts` | ACES | 1.12 with Look H (1.15 set first) | ON 0.35 @1.1 | Hemi #ffd9b0 / #3a0e18 0.32; fill #ffe2c4 0.25; chandelier points #ffcf8f 10.8 | Room 0.35 | On (frozen after first draw) | People 0.006; toon | Yes, 16-34 m | Tier cap; stills up to 2.5; dynamic; 4x smoothing | Look H indoor + baked "casino" shade | enhanceH, baked light, sceneSavings |
| 6 | Barber | `barber3d/scene.ts` | ACES | 1.05 | OFF | Hemi #fff1dc / #5a4030 1.15; key #ffe2bf 1.6; daylight #cfe0ff 0.55 | Room 0.35 | OFF | People 0.006, hair 0.0045; toon | none | Tier cap | none | tier profile only |
| 7 | Drive | `drive3d/scene.ts` | ACES | 1.02 | OFF | Hemi #d9e9ff / #5d6b46 1.25 (Low 1.55); sun #fff1d6 2.3 | Room 0.35 (none on Low) | High only, 1024 | People drawn with no outline | Yes, 66-120 m on High | Tier cap | none | tier profile only |
| 8 | Training compound | `world3d/testScene.ts` + `compoundPlace.ts` | ACES | 1.0 day, 1.02 sunset, 1.15 night | OFF | Hemi #cfe0f4 / #4f4428 0.95; sun #ffe2b8 2.6 (day) | Room 0.35 (0.15 night) | Sun, 2048 | People 0.006 (hair 0.0045); toon | Yes, 70-300 m | Tier cap | none | tier profile only |
| 9 | Gym | `world3d/testScene.ts` + `gymPlace.ts` | ACES | 1.05 | OFF | Hemi #f2f5ff / #3b3a3f 1.15; sun #fff1dc 1.5 (home gym warmer) | Room 0.45 | Sun, 1024 | As compound | none | Tier cap | none (a real mirror on the wall) | tier profile only |
| 10 | Reception, canteen | `world3d/testScene.ts` + `roomsPlace.ts` | ACES | 1.05 | OFF | Hemi #fff3e4 / #4a3e32 1.2; sun #ffe6c4 1.35 | Room 0.45 | Sun, 1024 | As compound | none | Tier cap | none | tier profile only |
| 11 | World kit house and garden | `world3d/testScene.ts` | ACES | House 1.05; garden 1.0 | OFF | House: hemi #fff3e2 / #6a5440 1.05, sun #ffe0b0 1.7. Garden: hemi #eaf3ff / #5d7a3f 1.1, sun #fff0d8 2.1 | Room 0.4 house, 0.5 garden | Sun, 1024 | As compound | Garden 26-70 m | Tier cap | none | tier profile only |
| 12 | Story places (cafe, kit room and 10 more) | `world3d/storyPlaces/scene.ts` + `build.ts` | ACES | 1.05 fixed (the per-time values 1.0-1.08 in `build.ts` look unused: could not confirm) | OFF | By time: day hemi #f4f7ff / #4b4a3e 1.2, sun #fff4e0 1.45; morning 1.15 / 1.3; evening 0.95 / 1.25; night 0.55 / 0.45 | Room 0.45 indoor, 0.5 outdoor | Sun, 1024 | People 0.006, hair 0.0045; toon | Outdoor places only, 40-120 m | Tier cap | none | tier profile only |
| 13 | Karting | `karting/scene3d.ts` | ACES | 1.0 | OFF | Hemi #f4f7ff / #4b5a3e 1.25; sun #fff4e0 1.5 | none | OFF (dark blobs under karts) | No person drawn yet | Yes, 90-260 m | Tier cap | none | tier profile only |
| 14 | Crossbar challenge | `training3d/scene.ts` | ACES | 1.05 | OFF | Hemi #e8f4ff / #3f6b2a 1.15; sun #fff4df 2.1 | none | Sun, on | People 0.006 | Yes, 45-110 m | Tier cap | none | tier profile only |
| 15 | 3D drills (keep-ups, free roam, Wembley...) | `play3d/scene.ts` + `style3d/real/play3dH.ts` | ACES inside the pass | By time of day: day 1.04, golden 1.0, night 1.0 (bare scene 1.05) | ON: day 0.26 @1.6, golden 0.35 @1.3, night 0.4 @1.0 | Stadium: sun #fff1dc 3.1 / #ffb36e 3.0 / #e9f1ff 0.75; hemi 0.25 / 0.22 / 0.1 (x tuning); rim 0.7; floodlights at night | Sky photo, 0.85 / 0.75 / 0.12 | Sun, on | People 0.006 | Bare scene 60-140 m | Sharper cap than the tier (`SHARP_PIXEL_RATIO`) | Look H stadium pass + colour cube + sharpening x1.6 | createRealLook, look params, tuned dials |
| 16 | Match 3D view | `style3d/engineView.ts` + `style3d/real/look.ts` | ACES inside the pass | As row 15 (set first to 1.05) | As row 15 | As row 15, plus a rim light #fff1dc 0.9 | Sky photo, as row 15 | Sun, on | Men 0.005 (or a fixed pixel width for small men) | none found | 2.5 on Medium and High, 1.25 on Low | As row 15 | createRealLook, look params, tuned dials, governor |
| 17 | Free roam on the bench page (style "real") | `style3d/gameplay.ts` | As row 15 | As row 15 | As row 15 | As row 15 | As row 15 | As row 15 | Scenery people 0.006 | - | Tier cap | As row 15 | createRealLook |
| 18 | Signing and manager's office | `signing3dScene.ts` (own renderer) | ACES | 1.05 (x scene-editor edits) | OFF | Hemi #ffe3c2 / #2b211a 1.0; sun #ffc488 2.4; front #dfe6ff 0.7; face fill 0.9; 3 lamp points 1.4-2.2 | Room 0.35 | none found | People 0.0035; toon | none | 2 on High, else tier cap | none | tier profile only |
| 19 | Podium (reward and star-rating figure) | `components/star/Podium3D.tsx` (own renderer) | **AgX** | 1.05 | OFF | Key white 2.6; rim white 1.6; hemi #dfe6ff / #2a1830 0.6 | Room **0.9** | Key, 1024 | Not determined | none | 2 on High, else tier cap | none | tier profile only |
| 20 | Awards night | `awardsNight3d.ts` (own renderer) | ACES | 1.1 | OFF | Hemi #ffe0bd / #2a1408 0.6; key #ffd9a8 2.2; rim #ffb070 1.3; front 0.5 | none (only the gold trophy has one) | Key, tier size | People 0.0035 | Yes, 12-26 m | Tier cap | none | tier profile only |
| 21 | Ballon d'Or night | `ballonDor3d.ts` (own renderer) | ACES | 1.15 | OFF | Hemi #c8d2ff / #1a1208 0.55; key #fff0d8 2.3; rim #ffd99a 1.5; front 0.55 | none (only the trophy) | Key, tier size | People 0.0035 | Yes, 14-34 m | Tier cap | none | tier profile only |
| 22 | Farewell guard of honour | `farewell3d.ts` (own renderer) | ACES | 1.1 | OFF | Hemi #c9dcff / #1d4524 0.75; key #fff6e6 2.4; rim #dfe9ff 1.4; front 0.7 | none | Key, tier size | Nearest people 0.0035 | Yes, 26-70 m | Tier cap | none | tier profile only |
| 23 | Standing ovation | `ovation3d.ts` (own renderer) | ACES | 1.12 | OFF | Hemi #c9dcff / #1d4524 0.8; key #fff6e6 2.3; rim #dfe9ff 1.2 | none | Key, tier size | People 0.0035 (not all checked) | Yes, 30-80 m | Tier cap | none | tier profile only |
| 24 | Cut-scene director | `cutscene/director.ts` + `style3d/kit.ts` + `style3d/post.ts` | ACES inside the pass | 1.30 golden hour (1.4 x 0.93); 1.16 night moods (1.25 x 0.93); 0.95 x for overcast | ON 0.19 @0.95 (0.55 @0.8 before the softer camera), small 16-sample glow | Golden: sun #ffb36b 3.0 x 0.82; hemi #ffd7a6 / #6b5a32 1.05 x 1.3 (x 0.6 indoors); rim x 0.6; set lamps | Not determined | On, by tier | Ink lines drawn over the whole picture (0.55) + body outline 0.006; cartoon colour bands 0.45 x 0.75 | Yes, 70-230 m golden | Tier cap | Style kit: glow, colour bands, tint, ink lines, dark corners 0.3, grain 0.05 | style kit, moods |

Could not determine from the code alone: whether story places' per-time exposure is ever applied; the podium's outline; the cut scenes' env map; the fog of the match view.

## What differs most (with numbers)

1. **Glow.** ON in 9 of the 25 pictured (house, garden, shop, street, casino, 3D drill, free roam, match, cut scene), OFF in 16. Where on, strength runs 0.19 to 0.7 and the start point 0.9 to 1.6. Two different glow methods exist (Look H's and the cut scenes' 16-sample one). On Low quality the glow is off everywhere.
2. **Brightness.** Exposure runs from 0.92 (living house) to 1.30 (golden cut scene): 41% apart. Nine different values are in use by day: 0.92, 1.0, 1.02, 1.04, 1.05, 1.1, 1.12, 1.15, 1.30.
3. **The finishing pass.** Only the 9 "glow" areas also get the contrast curve (1.06 to 1.12), extra colour (1.04 to 1.1), a warm or cool tint, dark corners (0.2 to 0.38) and film grain. The other 16 are drawn straight to the screen with none of it.
4. **Soft sky light.** Hemi strength runs from 0.1 (match at night) and 0.25 (match by day) to 1.25 (drive, karting): 5 times more by day. Indoors: casino 0.32, shop 0.55, awards 0.6, signing 1.0, house 1.05, barber 1.15, reception 1.2. So the same player is lit almost 4 times flatter in the barber than in the casino.
5. **Reflections.** Three kinds: a real sky photo (garden, street, drills, match) at 0.1 to 0.85; the grey studio room at 0.15 to 0.9 (podium 0.9, most 0.32 to 0.5); none at all (karting, crossbar, awards, Ballon d'Or, farewell, ovation, drive on Low).
6. **Outline round people.** Four widths: 0.006 (walk-around places), 0.005 (match), 0.0035 (signing, awards, Ballon d'Or, farewell, ovation), none (drive, karting). Cut scenes add ink lines over everything. All outlines vanish on Medium and Low.
7. **Shadows.** Sizes 1024 and 2048. Off in the barber and karting. High only on the drive. From a spotlight in the shop, from the sun elsewhere.
8. **Sharpness.** Most areas: 1.25 / 1.5 / 2 pixels per point by quality. Match: 2.5 on Medium and High. House, garden, shop, street, casino: up to 2.5 when standing still, softer when moving. Others never change.
9. **Tone curve.** 24 areas use ACES. The podium alone uses AgX (softer highlights, less colour).
10. **Fog.** About half the areas have it, half do not. Start distance runs from 12 m (awards) to 90 m (karting).

## What my eye sees in the pictures

Seen on the sheet, all at High quality.

- **Brightness.** The house, reception, story cafe and kit room are bright cream, close to white on the walls. The shop, casino, awards night and Ballon d'Or are dark. The street and garden sit in the middle. Walking house to garden to shop is bright, medium, dark.
- **Glow.** Clear on the shop and garden "KNOWITBALL" signs, the 3D drill (a pink-white haze round the player's shirt and socks, and the stadium roof lights), and the cut scene (a red-orange rim round the player's neck and shirt). No glow at all in the barber, gym, compound, drive, karting, farewell or ovation: bright things there have hard edges. The awards night fakes it with painted soft discs round its table lamps.
- **Colour warmth.** Garden, street, signing and cut scene are orange-gold. The gym is cold grey-blue. The compound and drive are neutral daylight. The casino is strong red. The farewell and ovation are cool blue-green. The same grey hoodie looks warm beige in the garden and casino and cool grey in the house and barber.
- **Outlines.** Thick black lines round the player in the house, barber, reception, canteen, story places and compound. Thinner in the farewell, ovation and signing. In the 3D drill the outline is nearly lost in the glow. In the cut scene the outline is a soft brown ink line, not black. The match men are too small to judge.
- **Floor and wall detail.** Photo-like: garden and street paving and brick, the shop's wood floor, the drill and match grass (real blades and mowing stripes). Painted and simple: house floorboards, canteen and world-kit-house wood, casino carpet. Plain flat colour: farewell and ovation pitch (flat green, no grass), crossbar pitch (flat green with diamonds), karting (blocky kart, pebble-dot track, lollipop trees), story places' walls, the Ballon d'Or and awards crowd (plain round heads). The farewell pitch next to the match pitch is the widest gap on the sheet.
- **Player skin and kit.** Skin is peach-pink in the reception, canteen and story places, more orange-tan in the cut scene and signing, and washed pale in the 3D drill. The red shirt is a clean bright red in the compound and canteen, a hot orange-red with a glow in the cut scene, and a pale salmon red in the 3D drill. The blue shirt is deep in the shop and brighter and flatter in the farewell.
- **Shading on the body.** The house hoodie shows hard painted shade patches. In the garden and casino the same hoodie is smooth. In the farewell the body is almost flat with no shade.
- **Crowds.** Three kinds: a dotted photo-like crowd (drill, match), blue and white boxes (farewell, ovation), plain dark heads (awards, Ballon d'Or).

## Shared helpers that already exist, and who uses them

| Helper | File | What it gives | Used by |
|---|---|---|---|
| Quality tier profile | `three3d/quality.ts` | Pixel cap, shadows on/off and size, outlines on/off | All 25 |
| Shared renderer | `three3d/perf.ts` `acquireRenderer` | One drawing surface; resets curve and exposure | 18 areas. Not: signing/office, podium, awards, Ballon d'Or, farewell, ovation, some cut scenes |
| Look H for a place | `style3d/real/enhance.ts` `enhanceH` | Sky photo light, bloom, grade, baked shade | House, garden, shop, street, casino (5) |
| Look H finishing pass | `style3d/real/post.ts` `makeHPost` | The bloom and grade pass itself | The 5 above + drills + match |
| Look H grades | `style3d/real/toneGrade.ts` `ENHANCE_GRADES` | Bloom, contrast, colour, tint, dark corners for day / golden / night / indoor | The 5 `enhanceH` places |
| Look H stadium | `style3d/real/look.ts` `createRealLook`, `tod.ts` | Stadium, sun, sky, pitch, grade by time of day | 3D drills, match, goal replays, bench free roam |
| Look dials | `look/params.ts`, `look/tuned.ts` | Tuned multipliers (exposure, bloom, sun...) | Only `createRealLook` and the no-pass grade |
| Baked shade | `look/bakedLight.ts` | Pre-made soft shade for 4 sets (stadium, garden, shop, casino) | Garden, shop, street, casino, stadium |
| Quality look | `three3d/tierLook.ts` | Medium and Low keep some of High's grade cheaply | Only inside the Look H pass |
| Look switch | `look3dStyle.ts` | Always "H" now (no toggle) | House, garden, shop, street, casino, drills |
| Style kit | `style3d/kit.ts`, `style3d/post.ts`, `styles.ts` | Cut-scene lights and finishing pass | Cut-scene director, the face bench page |
| Moods | `cutscene/presets/moods.ts` | Sky, sun, tint, exposure per mood | Cut-scene director |
| Sizes | `style3d/size3d.ts` | One body height (1.8 m) everywhere | All (sizes are already shared) |
| People | `people3d.ts`, `style3d/toon/*` | One body, one toon shader, one outline method | Every area with people (the width differs per area) |
| Speed helpers | `three3d/governor.ts`, `sceneSavings.ts`, `shadowCache.ts`, `lightReach.ts` | Frame rate, not look | House, garden, shop, street, casino, match |

**What this shows:** the parts for one shared look exist (Look H and its grades), but only 5 walk-around places and the stadium use them. The compound, gym, rooms, story places, barber, drive, karting, crossbar and all four ceremony scenes copy their own light numbers and have no finishing pass.

## Not pictured

- **Podium** (`Podium3D.tsx`): it only opens from inside a career (the star-rating sheet) or the admin Star Pass page, which needs a sign-in. Its numbers are in the table from the code.
- **Street:** pictured, but the test machine was slow there and the picture was drawn at 1.25 pixels per point, not 2. It is softer than a real phone would show.
- **Signing / office:** one picture for both (they are the same scene file). The camera is on the manager; only your shoulder and hair are in shot.
- **Karting:** no player is drawn in the kart in the code yet (a grey ball stands in).
- Not shot at all, numbers not in the table: the old garden (`garden3d/sceneOld.ts`, frozen), the 3D bench pages (body, face, hair, wearables), the phone-in-3D page, the headshot maker.

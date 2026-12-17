# 3D audit: story-work people vs the match men (17 Dec 2026)

Harry, 17 Dec 2026: "we haven't updated the 3d engine with the developments to 3d from the story work, we made so many
different models, the shine and reflections are still showing too much too."

"Match men" = the real match's 3D view (`lib/star/style3d/engineView.ts`, through `lib/star/playerLook.ts`), the 3D
drills and Free Roam (`lib/star/play3d/scene.ts`), and the UCL video's moves page (`match3d/moves/page/entry.ts`, built
on play3d). All three draw Style A men (`toon/shader.ts`).

| Upgrade from the story work | Where it lives | Match men used it before? | Now (this pass) | Effort to port |
|---|---|---|---|---|
| Heritage rule: hair texture follows skin (no quiff on coily hair) | `people/presets.ts` HERITAGE, `styleTextures` | No: skin and head seeded apart (`playerLookFor`) | Yes, all three: `people/likeness.ts` (`seededLikeness`, `likenessLook`) | Done |
| Haircuts on the close-cut heads: bald, shaved, 360 waves, cornrows | `presets.ts` CUTS, shader `uHairCut` | No (video: bald/stubble only) | Yes, all three (engineView passes `hairCut`) | Done |
| Facial hair: beard on/off, stubble | `presets.ts` CUTS, `HEAD_BEARD` | No (video: partly) | Yes, all three | Done |
| 15 modelled hairstyles (locs, afro, twists, braids, high-top, curly top, crew, slick back, ponytail, man bun, mullet, receding, thinning) | `toon/hairStyles.ts`, `toon/hair.ts`, `public/star/people3d/hair/` | No | Yes in play3d + videos (`PersonLook.hairMesh`, `wearHairOn`); NOT in the real match | Real match: medium (hair files to load, Home light on the hair material, spare-body reuse) |
| Re-shaped heads h7 Broad jaw, h8 Long face, h9 Round face | `toon/bodies.ts` TOON_SHAPE_HEADS | No | Yes in play3d + videos (`shapes`); NOT in the real match (it loads the six player heads only) | Real match: small, but +3 head downloads |
| Dark skin lit by its own shine and a warm edge (TOON_DARK_SKIN) | `toon/shader.ts` | Play3d/videos yes; real match NO (the Home-light branch replaced the light and dropped it) | Yes, real match too (same numbers, softer on a far small man) | Done |
| Light skin painted a touch darker and warmer; fair/grey hair keeps dark brows | `presets.ts` toonSkinHex, toonBrowDark | No | Yes, all three (`browDark`) | Done |
| Hair matte like the body | `toon/hair.ts` material | n/a | Hair uses `PERSON_ROUGH` / `PERSON_ENV` (real/tod.ts) | Done |
| Matte kit fabric and skin, less sky reflection | `real/look.ts`, `real/tod.ts` (PERSON_ROUGH 0.86, PERSON_ENV 0.55) | Done by the pitch/shine builder (91e59edf7) | Kept: nothing here resets roughness | Done (other builder) |
| FaceId drawn faces (eye shapes, brows, lips, goatee/moustache styles, emotions) | `toon/faceId*.ts` | No | No | Large: +25-40% frame per face; close-ups only |
| Women, kids bodies (w1-w3, k1-k2) | `people/women3d.ts`, `people/kids.ts` | n/a (players are men) | No | n/a |
| Accessory fit (cap, beanie, headband) | `style3d/fit/rigid.ts`, `toon/accessories.ts` | Partly (headband, sleeves via accessories) | No change | Small |
| House look baseline (one tone curve, sky light, reflections per lighting) | `houseLook/baseline.ts`, `startArea3d.ts` | No: the match keeps Look H (stadium) | No: stadium is its own declared look | Not needed |
| House materials (grass, tarmac, tile) | `houseLook/materials.ts` | No: the pitch is `real/pitch.ts` | No | Not needed |

Likeness words (the video's `data/likeness.json`, same names): `skinTone` (playerIdentity.ts SKIN_TONES ids), `hairColour`,
`hairStyle`, `facialHair`. Vocabulary: the header of `lib/star/people/likeness.ts`. Test: `tests/star/likeness.mts`.

Left (see the report of 17 Dec 2026): modelled hair and re-shaped heads in the real match; goatee and moustache
(drawn as heavy stubble now; FaceId has the real shapes); long loose straight hair (worn as a ponytail); Brown and Tan
skin read orange and Fair skin near white under the night floodlights (light and post, `real/`).

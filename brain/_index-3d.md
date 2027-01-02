# Brain index 3d
ID | summary | tags
FACT-3D-001 | Low tier (old Android, low PC) may run 3D at a steady 30 fps with the same picture. | three-d
FACT-3D-002 | scripts/perf3d/shrink-models.mjs packs the GLBs in place (meshopt, WebP, Draco); a new file needs a POLICY line. | three-d
FACT-3D-003 | The speed recorder sends a sample every 5 s for team accounts (admins, testers) and ?fps=1 phones only, at most 2 hours a tab; read it with scripts/perf-report.mts. | admin,team,three-d
FACT-3D-004 | The speed test is one tap, then just play (free play, stops at 15 min) or guided (a checklist in any order); read a test with npx tsx scripts/perf-report.mts --session <id> or --latest. | three-d
PRO-3D-001 | Any 3D, animation, mocap, model or cut-scene work: merge main first, then read docs/3D_HANDBOOK.md. | three-d,deploy
PRO-3D-002 | A new 3D area gets its look from startArea3d (lib/star/houseLook); a different look is declared with own + reason; npm run look:guard lists and checks. | three-d,ui
RUL-3D-001 | Fully 3D games are the exception: own physics and rules in lib/star/play3d/, never importing canvasEngine.ts. | engine,three-d,rule
RUL-3D-002 | No Higgsfield use by any builder until Harry says otherwise (about 730 credits used on 20 Oct). | three-d
RUL-3D-003 | Delete every Higgsfield image, video and 3D model there once a round is done, keeping copies in the repo first. | three-d
RUL-3D-004 | [SUPERSEDED] Higgsfield is ON for now; always say what is being made there. | three-d
RUL-3D-005 | No body part may pass into another in any 3D clip or pose; measure it with the self-overlap check. | three-d,process
RUL-3D-006 | 3D sizes never change: every man, the keeper and the goal keep ONE fixed scale in every chance and frame. | three-d,rule
RUL-3D-007 | Every GLTFLoader must call withMeshopt(loader) or it fails on the packed GLB files. | three-d,rule
RUL-3D-008 | 3D games take shared basics (ball size, gravity, how skills scale a kick) from one shared file. | three-d
RUL-3D-009 | Realistic people doesn't mean changing the style: it means body proportions, no bugs, pitches, sponsor boards, proportions in general, views, hands, picking things up, interacting. | three-d
RUL-3D-010 | Mixed race and darker skinned characters must have features of those ethnicities (e.g. no black assistant manager with a quiff); research black hair and black hairstyles; the player's hair is good, managers' hair gets cooked. | rule,three-d
RUL-3D-011 | 3D built for a video must also help the game, future games and all videos; new clips go into the shared clip set, and any animation or look fix that applies to Road to the Golden Ball goes into the game too. | three-d,ui,process,rule
RUL-3D-012 | The bar for every 3D place and for story mode is the depth and realness of the Rec picture (docs/story-mode/reference): near, middle and far all filled, camera stood in it, a floor that is never plain, weather with light to match, other people about. Not that exact angle. Show one place before and after first. | three-d,rule
RUL-3D-013 | The one exception to RUL-3D-006 (3D sizes never change) is the test page /star-free-roam-dev, made for video v82; players never get it. | three-d,ui,admin,rule
RUL-3D-014 | Depth like the Rec does not mean grey like the Rec. 3D places must be vivid - sun, blue sky, rich colour and clear shadows by default; rain and grey are one kind of weather, and still need colour. Not simply brighter - skin and white things keep their detail. | three-d,rule
RUL-3D-015 | The Rec depth and vivid colour go to every 3D place in the career (gardens, homes, map, streets, towns, shop, barber, compound, casino, office), and a plane cabin and an airport are built new; one group at a time, each with a before and after and a speed check. | three-d,career,economy
RUL-3D-016 | Everybody in 3D looks his or her age. Each build has age modifiers (height, facial hair, general young or old look), so a 16-year-old never looks like a 30-year-old, and your own player ages through the career. | three-d,ui,career,rule
RUL-3D-017 | Faces are the original painted heads (the home screen's and the original 3D), everywhere. The drawn face system (FaceId, eyes nose and mouth drawn from numbers) is taken off; every face must keep real human proportions. | three-d,rule
RUL-3D-034 | Make 48 new people (8 times the first six) - 24 players, 10 managers and staff, 14 women - with the original black hairstyles as the standard, and hair (and beards) that grow week by week on every one of them. | three-d
RUL-3D-038 | Dribbling is fast, happens inside the live match with every player there, lets you shoot or pass at any moment, and never repeats a move or has one right answer. | rule,style,three-d
RUL-3D-039 | The next big build after the dribble is the cities, streets, driving and side missions, built as one job; what was there on 30 Dec 2026 is "pretty mid". | three-d
RUL-3D-040 | The city build starts small with the driving and slowly grows to huge, amazing cities, GTA 6 style. | three-d
RUL-3D-041 | Headers and volleys have no yellow or green circle round the ball; the player just shoots. | three-d
RUL-3D-042 | From the live start through the trick to the kick, the animation must read as one joined-up movement. | rule,three-d
RUL-3D-043 | Streets and houses must look like the new 3D; the garden is the standard they are held to. | three-d,ui,rule
RUL-3D-044 | The player on the home screen is the same build as the match men, never skinny, and his arms move naturally. | rule,three-d
RUL-3D-045 | Before the ball reaches you, your player never chases it: he finds space, holds it, and makes one run onto the pass (2D and 3D). | three-d,rule
RUL-3D-046 | The dribble must be possible and feel great: slight real weight in turns, your stats felt, good turning animations, a lower camera, a pitch that feels big. | rule,three-d
RUL-3D-047 | A header or volley must be hittable: a normal player can hit it perfectly. Time slows as the ball reaches you, longer the better your Aerial; still no rings (RUL-3D-041). | three-d,rule
RUL-3D-048 | On the dribbling link every flick must do a skill move you can see, never only 1 skill move over and over: each direction has its own, they take turns and chain. | rule,three-d
RUL-3D-049 | Dribbling is its own mode in look and feel: a joystick on the screen, a wider view (higher fov), a bigger pitch only while dribbling, and top football logic for defenders and team-mates. | ui,team,three-d
RUL-3D-050 | Different skill moves have different inputs, like the right stick on FIFA (stop and turn = down left, rainbow flick = down up); your skill rating decides which ones you have. | three-d
RUL-3D-051 | The dribble camera still looks a bit high and zoomed: go lower and wider at rest, and let the camera zoom in slowly while he is doing a skill. | ui,three-d
RUL-3D-052 | When you draw a skill, up is always up the screen, whichever way he is running; the same drawing is always the same move. | three-d
RUL-3D-053 | The new dribble is in normal matches: the top-down run is gone from them; how often one comes is unchanged (3% to 10% of open play, by league). | three-d

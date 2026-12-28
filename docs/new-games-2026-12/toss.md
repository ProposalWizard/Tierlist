# Football "paper toss": research and level design (25 Dec 2026)

Numbers with links are researched. Level counts, sizes and targets with no link are my own design proposals, not data.
Nothing was played by me. This comes from web pages, mostly read as summaries.

## 1. What worked, what did not

**Paper Toss (2009).** One flick, one bin, a fan for wind, an office joke. Free, with light ads.
- Nearly 5 million downloads "almost overnight"; about 8.6 million of its maker's 11.5 million downloads. A 99c ad-free World Tour followed. [pocketgamer.biz](https://www.pocketgamer.biz/backflip-on-11-million-downloads-1-million-sales-and-the-power-of-in-app-advertising/)
- World Tour reviews liked new places, sounds and outdoor wind; said it was the same game again. [App reviews](https://www.commonsensemedia.org/app-reviews/paper-toss-world-tour)
- The revived Paper Toss+ is 3.3/5 from 38 ratings. Complaints: odd wind, weightless objects, missing side characters. [App Store](https://apps.apple.com/us/app/paper-toss/id6451116448)
- My reading of why it grew: understood at once, a miss is funny, restart is instant, early in the App Store.

**What later games did better**

| Game | Number | Praise | Hate |
|---|---|---|---|
| Flick Kick Football | 1m+ paid downloads in under a year ([link](https://www.pocketgamer.biz/news/30231/pikpoks-flick-kick-football-hits-1-million-in-under-a-year/)) | humour, graphics | ads ([Gamebrain page](https://gamebrain.co/game/flick-kick-football-kickoff)) |
| Flick Soccer | 4.5 stars at Pocket Gamer ([review](https://www.pocketgamer.com/flick-soccer/review/)) | polish, fast restart, bend the ball in flight, target and crossbar modes | challenge mode ends too soon; heavy ads in store reviews |
| Score! Hero | 4.7/5, about 228k ratings ([App Store](https://apps.apple.com/gb/app/score-hero/id847492141)); 50m+ downloads, estimate ([MWM](https://mwm.ai/apps/score-hero/847492141)) | draw a line, easy to learn, curl into corners | energy, paying to rewind, keepers save too much |
| Golf Clash | about $780m lifetime, estimate ([link](https://www.pocketgamer.biz/golf-clash-has-scored-780-million-in-lifetime-revenue-tops-us-player-spending)) | wind and skill against a person | (not researched) |
| Wonderputt | 100,000 paid downloads ([Wikipedia](https://en.wikipedia.com/wiki/Wonderputt)) | looks like a living model | clunky controls, too short ([Pocket Gamer](https://www.pocketgamer.com/wonderputt/review/)) |
| Dude Perfect 2 | 3.5/5 ([review](https://www.pocketgamer.com/dude-perfect-2/review)) | a hard shot feels great | energy bars, retry limits, paywalls |
| Kick It (CrazyGames, Feb 2026) | 8.8/10, 45,265 votes ([page](https://www.crazygames.com/game/kick-it---fun-soccer-game)) | flick to shoot | (not researched) |

Also seen: POKIBALL on CrazyGames, drag to aim, drag length sets power ([page](https://www.crazygames.com/game/pokiball)).

**Gaps in this research.** I found no verified 2025-26 TikTok trick-shot hit, and no football-into-bin game with real numbers. That is not proof none exists. Someone should scroll TikTok for 30 minutes.

**Lessons.** No energy. No lives. No ads between shots. Retry in under one second. Weight and sound matter. Each world needs new verbs, not new wallpaper.

## 2. Controls

| Control | Learned in 3s? | Deep at 300 levels? | Problem |
|---|---|---|---|
| Flick | Yes | Medium | Speed of a thumb is hard to repeat. A near miss feels random. Best "football" feel. |
| Pull back and release | Yes | Medium alone, high with spin | Feels like a catapult, less like a kick. |
| Draw the curve | Yes | Low | You draw the answer. It is Score! Hero's feel. Bounces cannot be drawn. |
| Tap the ball for spin | No, alone | High | Extra step. Good as a second layer. |

### Recommendation: pull back and release, plus a "boot spot"

1. **Portrait, one thumb.** Camera low behind the ball. Ball sits one third up the screen.
2. **Touch anywhere** in the bottom half. The thumb never covers the ball.
3. **Pull down** for power. Full power is about a third of screen height. A ring fills; tick marks at quarters; a creak that rises in pitch.
4. **Slide left or right** while pulled to aim. Pull left, shoot right.
5. **Let go** to kick. A leg swings in and boots it. **Slide back to the start** to cancel.
6. **Boot spot** (unlocks level 11): a small ball in the bottom corner. Drag a dot on it before the shot. Low = high, floaty, stops on landing. High = low, hard, skips and rolls. Left or right = curl the other way. The dot stays where you leave it. Left-handed setting moves it.
7. **Aim line:** dots for the first 40% of flight in world 1, 25% from world 3. It bends with curl. It never shows bounces.
8. **Last-shot ghost:** a faint line of your previous shot, bounces included, and a mark where the thumb was. This is how players get better.
9. **Power curve:** fine at the middle of the range, so small thumb moves are forgiving.
10. **Moving things restart** their loop on every retry, so timing can be learned.

Build a flick version too in week one and let five people try both. The owner said "paper toss", which is a flick. If flick wins, keep the boot spot and set power from swipe length, not speed.

## 3. Level system: 200 levels, 10 worlds of 20

Successful puzzle games group levels in boxes, most adding a new element ([Cut the Rope](https://en.wikipedia.com/wiki/Cut_the_Rope_(video_game))). A new idea is not needed every level; deep toys carry many ([Cornell lecture](https://www.cs.cornell.edu/courses/cs3152/2013sp/lectures/24-LevelDesign.pdf)). ZeptoLab say many players chase 3 stars and some get frustrated, so finishing must not need them ([interview](https://gamedeveloper.com/business/interview-i-cut-the-rope-i-gets-a-not-sequel-with-i-experiments-i-)).

**The 20-level shape, every world**
- 1-3: toy A alone, no way to fail badly.
- 4-6: toy A with older toys.
- 7-9: toy B.
- 10: a showpiece (the postcard level).
- 11-13: A plus B.
- 14-16: toy C.
- 17-19: mastery, chain shots.
- 20: finale. The winning shot flies into the next world.

**Stars.** 1 = ball in the target. 2 = a style condition (route). 3 = a hard condition. Conditions are counted on screen live ("Bounces 3/5"). Stars add up across tries. World gates should be low (about 25 of the last 60 stars).

**Rule words, defined once.** A "bounce" is a new hit on ground, wall or object, not a roll. "Off the X" means touched before the target. "Clean" means in without touching the target's rim.

**Freshness tools:** target changes (bin, window, net), moving targets, wind (shown by washing, litter, flags), rain (skids), height (up or down), camera side-on for some levels, one-off helpers (dog, gull), trick conditions.

**Build method.** Each level is a data file, not code. A robot player runs the same physics with thousands of random pulls per level. It proves every star can be got, and the success rate gives the difficulty order. Then a human plays it. Use fixed-step physics of our own. Save the path with each replay, not only the input, because two phones may not compute identically.

| # | World | Look and light | Targets | New toys |
|---|---|---|---|---|
| 1 | Back Garden | low warm evening sun, washing, shed | bucket, wheelie bin, washer door, kitchen window | washing line (soaks up speed), wheelie lid (flips), tyre swing, dog who fetches |
| 2 | Our Street | after rain, orange dusk, brick terraces | open windows, skip, letterbox-size gaps, van doors | parked cars (bouncy roofs), drainpipe (ball goes through), moving bus, awning |
| 3 | School Playground | bright cold morning, painted tarmac | hoop, caretaker's bin, tiny goal, classroom window | bench ramps, hopscotch multipliers, seesaw, roundabout (spins the ball) |
| 4 | Rooftops | sunset, long shadows, city haze | chimneys, skylight, water tank, window cleaner's cradle | wind, satellite dish (redirects), air vent (lifts), zip line basket |
| 5 | Seaside Pier | hard noon, blue water, striped huts | sandcastle flag, lifebuoy, boat | sand (dead stop), inflatables (huge bounce), gull thief, waves that carry |
| 6 | Train Station | glass roof, light shafts, steam | carriage window, luggage trolley, ticket hatch | conveyor belt, sliding doors, departure board flaps, moving trains |
| 7 | Sunday Park | misty frosty morning, mud | rusty goal, kit bag, tea urn, referee's pocket | mud patches, ducks, dog walkers, sprinkler (curves wet ball) |
| 8 | Training Ground | clean white light, mown stripes | rings, top-corner targets, ball basket | free-kick mannequins, rebound boards, ball machine (chain hit), moving keeper dummy |
| 9 | The Tunnel | strip lights into blinding daylight | kit hamper, physio tub, manager's mug, locker | corridor banks, swing doors, treadmill, roller shutter (timed) |
| 10 | The Stadium | floodlights at night, wet grass, confetti | crossbar, camera hole, trophy, blimp basket | crowd (throws it back), advertising boards, TV camera crane, keeper, fireworks |

**Levels 61-200 in one line each:** follow the 20-level shape; in world 6 onwards mix two old worlds' toys in levels 11-19; level 200 is a kick from the stadium roof back into the bucket in the garden of level 1.

## 4. The first 60 levels

Columns: scene and shot; 1 star / 2 star / 3 star; what is new.
"In" means the ball ends in the target.

### World 1: Back Garden

| # | Name | Scene and shot | 1 / 2 / 3 | New |
|---|---|---|---|---|
|1|First Touch|Bucket on the lawn, 3m|in / clean / first try|pull and release|
|2|Step Back|Bucket by the fence|in / clean / no bounce|power|
|3|Wheelie|Open wheelie bin, angled|in / off fence / clean|aiming sideways|
|4|Shed Head|Bin behind a shed corner|in / off shed / shed then lawn then in|bank shot|
|5|Washday|Washer door open on patio|in / no bounce / clean|small round target|
|6|Smalls|Bin behind hanging washing|in / over the line / through a trouser leg|washing soaks speed|
|7|Lid Flip|Closed bin; hit its pedal stone, lid opens, hit again|in / in 2 kicks / off shed too|triggers|
|8|Gnome Alone|Gnome on a wall above a bucket|in / knock gnome in first / gnome and ball both in|things that fall|
|9|Tyre Kicker|Still tyre hung before the bin|in / through tyre / through tyre clean|gate|
|10|Swing Time|Same tyre now swinging|in / through tyre / tyre, shed, bin|timing|
|11|Top Spot|Low hose arch, bin beyond|in / under arch / under, 2 bounces|boot spot: high|
|12|Feather|Bucket on the shed roof|in / no bounce / clean|boot spot: low|
|13|Banana|Tree in the way of the bin|in / curl round left / clean|boot spot: sides|
|14|Good Boy|Sleepy dog; ball near him is carried to his bed, bed by bin|in / off dog's ball basket / dog delivers it into the bin|dog carries|
|15|Cat Flap|Back door with cat flap|through / 1 bounce / from off the fence|tiny gap|
|16|Fetch|Dog runs a loop with a bucket in his mouth|in / clean / off the shed|moving target|
|17|Trampoline|Bin on the shed roof, trampoline in middle|in / off trampoline / 3 trampoline bounces|trampoline|
|18|Five Alive|Narrow side passage to a bucket|in / 3 bounces / 5 bounces|counted bounces|
|19|Sunday Roast|Open kitchen window, gran at the table|through / lands in the sink / off the washing line into sink|window|
|20|Over The Fence|Neighbour's bin, then the street beyond|over fence and in / via trampoline / tramp, shed, bin|finale, camera follows out|

### World 2: Our Street

| # | Name | Scene and shot | 1 / 2 / 3 | New |
|---|---|---|---|---|
|21|Number Seven|Open front window across the road|through / no bounce / clean|street|
|22|Roof Rack|Skip behind a parked car|in / off bonnet / bonnet, roof, skip|bouncy cars|
|23|Alarm Bells|Three cars in a row, bin at end|in / hit 2 cars / set off all 3 alarms|reactions|
|24|Down Pipe|Kick into gutter, ball drops out low into bucket|in / via pipe / pipe then kerb then in|drainpipe|
|25|Spaghetti|Two pipes, only one reaches the bin|in / right pipe first try / both pipes over two balls|choose route|
|26|Chippy|Awning over a shop hatch|into hatch / off awning / awning twice|awning|
|27|Special Delivery|Post trolley rolling past, open bag|in / clean / off the post box|moving bag|
|28|Mind The Bus|Target across road, bus passes|in / through open bus doors / in one door, out the other, in|moving bus|
|29|Top Deck|Upper bus window|through / from off a car roof / lands on a seat|height plus timing|
|30|Window Cleaner|Six windows open and shut|through any / the top one / three in one streak|showpiece|
|31|Kerb Appeal|Ball must skip along kerb to drain-side box|in / 2 kerb hits / 4 kerb hits|kerb skim, wet road|
|32|Van Man|Delivery van doors closing|in before shut / off wheelie lid / through van and out into skip|closing door|
|33|Lid Line|Four wheelie lids as stepping stones|in / touch 2 lids / touch all 4 in order|lid chain|
|34|Ladder Work|Bucket on a painter's ladder|in / no spill / knock brush in too|delicate target|
|35|Scaffold|Plank maze on a house front|in / 3 planks / 5 planks|vertical bounces|
|36|Skateboard|Bucket on a board rolling downhill|in / clean / off the van|accelerating target|
|37|Curl Up|Target behind the corner shop|in / curl only, no wall / curl in off the lamp post|blind curl|
|38|Umbrella|Neighbour's umbrella in the way; bin behind|in / off umbrella / umbrella spins it in|spinning deflector|
|39|Bin Day|Lorry lifts bins and tips them|in / while bin is in the air / clean in mid-air|airborne target|
|40|School Run|Bus stops; kick through both doors toward the school gate|in gate bin / via bus / bus, pipe, awning, bin|finale|

### World 3: School Playground

| # | Name | Scene and shot | 1 / 2 / 3 | New |
|---|---|---|---|---|
|41|Register|Bin by the painted wall|in / off wall / 3 wall hits|wall game|
|42|Nothing But Net|Netball-style hoop|through / clean / off the backboard from behind the line|hoop|
|43|Bench Press|Bench tipped as a ramp|in / use ramp / ramp to hoop|ramp|
|44|Hopscotch|Numbered squares then tiny goal|score / bounce on 2 squares / squares 1-2-3 in order|floor order|
|45|Seesaw|Ball lands one end, launches a second ball at the goal|second ball scores / both score / first ball into bin as well|seesaw|
|46|Cone Head|Cones stacked; knock one onto caretaker's brush, bin lid opens|in / one kick opens / two kicks total|domino|
|47|Round About|Bin on a spinning roundabout|in / clean / while it spins fast|orbit target|
|48|Spin Cycle|Land on roundabout, get flung into hoop|in / 1 full turn / 2 full turns|ride the toy|
|49|Staff Room|Small top window, teachers inside|through / lands in the biscuit tin / off the drainpipe into tin|comedy target|
|50|Assembly Line|Five hoops in a row at rising heights|through 1 / through 3 / all 5 in one kick|showpiece|
|51|Lollipop|Crossing sign swings like a bat|in / use the sign / sign bats it into top window|batting|
|52|Dinner Ladies|Tray trolley rolls past carrying a jelly|land on a tray / in the pot / leave the jelly standing|soft landing|
|53|Monkey Bars|Weave through climbing frame|in / through 2 gaps / touch no bar|precision|
|54|Tube Slide|Ball up a slide tube, out the top, into bin|in / via tube / curl into the tube|tube|
|55|Sports Day|Sack racers move as walls|score / bank off a sack / off 3 racers|moving walls|
|56|Science Lab|Fan blows paper streamers; bin upwind|in / use curl against wind / clean|wind preview|
|57|Lost Property|Bouncy space hopper beside a high basket|in / off hopper / 3 hopper bounces|hopper|
|58|Five A Side|Kids pass it on if you hit their feet|score / 2 passes / everyone touches it|relay|
|59|The Headmaster|Headmaster's mug on a moving chair by an open window|in the mug / off roundabout / 5 bounces then mug|hardest yet|
|60|Home Time|Kick over the school roof to a waiting kit bag|in / via seesaw / seesaw, hoop, roof, bag|finale, rises to rooftops|

## 5. The look

**Recipe**
1. Fixed camera per level. Only paint and model what it sees.
2. Bake sun, bounce light and soft shadows into light maps in Blender. No real-time lights on the set. One real or blob contact shadow under the ball and movers.
3. A sky picture (HDRI) for reflections and ambient; a pre-blurred photo-real backdrop layer for distance (depth of field for free).
4. Merge meshes and share texture atlases: aim under 100 draw calls ([guide, rule of thumb](https://metadesignsolutions.com/blog/threejs-performance-optimization-best-practices)). Compress textures with KTX2 and meshes with meshopt.
5. One colour grade, light bloom only, render scale that drops on slow phones.

Also: real football sound, grass blades and dust near the ball only, slow motion on the winning bounce. Those sell "Unreal" more than polygons.
My budget: first level under 5 MB, each world about 5-8 MB, loaded when reached.
Blur, grade and bloom cost speed on cheap phones. Test on a real low-end Android early.

**Browser examples**
- [Kitchen configurator](https://3d.jpiedra.com/) ([how](https://discourse.threejs.org/t/kitchen-configurator-with-baked-lighting-you-can-still-recolour-runs-on-phones/97564)): three.js, baked light maps in layers, box-projected reflections, vertex-colour shading on loose objects, 1K textures on phones. Author reports mobile Lighthouse about 50 to 88-91 and main paint 44s to 2.0s. Closest to the target.
- [Apartment tour](https://hassanbajwa.vercel.app/tour) ([how](https://discourse.threejs.org/t/walkable-apartment-tour-from-a-floor-plan-blender-bake-three-js-runs-on-mid-range-phones/99298)): daylight baked into textures, Draco. Claims mid-range phones; no frame figures.
- [Shopify skateboarding game write-up](https://thenewstack.io/shopify-webgpu-skateboarding-game/): merged level mesh, one surface shader, KTX2. WebGPU. I could not open the page, only a search summary; no play link.
- [Expeditione](https://discourse.threejs.org/t/expeditione-how-i-packed-an-interactive-3d-encyclopedia-into-1mb-and-9-draw-calls/90075): fully baked, 168 draw calls cut to 9. About technique, not realism.
- three.js demos: [contact shadows](https://threejs.org/examples/#webgl_shadow_contact), [KTX2](https://threejs.org/examples/#webgl_loader_texture_ktx2).
I did not open the demos on a phone. None of them is a game at full "Unreal" level. A fixed camera and small sets make us more able to get close.

**Free assets (CC0, commercial use allowed)**
Licences: [Poly Haven](https://polyhaven.com/license), [ambientCG](https://docs.ambientcg.com/license/). The repo already uses CC0 packs from Kenney and Quaternius.
CC0 covers the files. Poly Haven's API and website have their own terms, so download by hand. Check any sky or model for visible logos.
Names below were checked against Poly Haven's list today. Skies: `polyhaven.com/a/<name>`.

- Skies, garden: [suburban_garden](https://polyhaven.com/a/suburban_garden), [residential_garden](https://polyhaven.com/a/residential_garden), [garden_nook](https://polyhaven.com/a/garden_nook), [studio_garden](https://polyhaven.com/a/studio_garden)
- Skies, street: [urban_street_01](https://polyhaven.com/a/urban_street_01), [urban_alley_01](https://polyhaven.com/a/urban_alley_01), [modern_evening_street](https://polyhaven.com/a/modern_evening_street)
- Skies, school: [school_quad](https://polyhaven.com/a/school_quad), [netball_court](https://polyhaven.com/a/netball_court), [learner_park](https://polyhaven.com/a/learner_park)
- Models: [football](https://polyhaven.com/a/football), [dirty_football](https://polyhaven.com/a/dirty_football), [metal_trash_can](https://polyhaven.com/a/metal_trash_can), [wooden_bucket_01](https://polyhaven.com/a/wooden_bucket_01), [garden_gnome](https://polyhaven.com/a/garden_gnome), [old_tyre](https://polyhaven.com/a/old_tyre), [wooden_picnic_table](https://polyhaven.com/a/wooden_picnic_table), [painted_wooden_bench](https://polyhaven.com/a/painted_wooden_bench), [watering_can_metal_01](https://polyhaven.com/a/watering_can_metal_01), [wooden_ladder](https://polyhaven.com/a/wooden_ladder), [fire_hydrant](https://polyhaven.com/a/fire_hydrant), [street_lamp_01](https://polyhaven.com/a/street_lamp_01), [modular_chainlink_fence](https://polyhaven.com/a/modular_chainlink_fence), [trashbag](https://polyhaven.com/a/trashbag), [SchoolChair_01](https://polyhaven.com/a/SchoolChair_01), [planter_box_01](https://polyhaven.com/a/planter_box_01), [shrub_01](https://polyhaven.com/a/shrub_01), [grass_medium_01](https://polyhaven.com/a/grass_medium_01)
- Surfaces: [leafy_grass](https://polyhaven.com/a/leafy_grass), [sparse_grass](https://polyhaven.com/a/sparse_grass), [weathered_brown_planks](https://polyhaven.com/a/weathered_brown_planks), [brick_wall_001](https://polyhaven.com/a/brick_wall_001), [asphalt_02](https://polyhaven.com/a/asphalt_02), [concrete_pavement](https://polyhaven.com/a/concrete_pavement), [clay_roof_tiles](https://polyhaven.com/a/clay_roof_tiles), [corrugated_iron](https://polyhaven.com/a/corrugated_iron), [rubberized_track](https://polyhaven.com/a/rubberized_track), [rubber_tiles](https://polyhaven.com/a/rubber_tiles)

Not on Poly Haven (from the names I saw): wheelie bin, washing machine, dog, hoop, bus, parked car, trampoline. These need making in Blender or a CC0 low-poly pack reworked.

## 6. What brings people back

- **Daily shot.** One level, same for all, one scoring kick (free practice off, or it is not "one go"). Score = bounces and objects touched. Share a short clip plus an emoji line of the route, with no solution shown. Wordle's pull was one a day, the same for everyone, and a spoiler-free share ([why](https://www.smithsonianmag.com/smart-news/heres-why-the-word-game-wordle-went-viral-180979439/)); it reached about 2 million daily players by January 2022 ([NPR](https://www.npr.org/2022/01/14/1072980440/a-simple-word-game-is-the-newest-social-media-phenomenon)). The studio wants a daily game; this is a cheap one.
- **Replays to post.** Vertical 9:16, auto camera, slow motion on the finish, small game name. Built from the saved path.
- **Friend ghosts.** "Beat Sam's shot": a link opens the level with their ball line.
- **Unlockable balls.** Earned by stars. Looks only: beach ball, rag ball, golden ball. (A ball with different physics breaks ghosts and fairness.)
- **Sandbox later:** place toys, send a friend your level.
- **Leave out:** energy, lives, pay to skip or rewind, mid-shot ads, loot boxes, streak punishment, power-up stats, real brands, online live versus at launch, a story with cutscenes.

## Build order (suggestion)
1. Grey-box garden, both controls, 10 levels. Test on people.
2. One garden at final look on a cheap phone. Decide if "Unreal level" holds.
3. Level data format and the robot solver.
4. 60 levels, daily shot, replay share. Ship. Make worlds 4-10 if people return.

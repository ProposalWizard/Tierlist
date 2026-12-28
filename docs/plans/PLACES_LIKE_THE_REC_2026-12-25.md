# Every 3D place like the Rec (25 Dec 2026)

Harry, on the picture of the Rec: "the depth of the shot, the realness of the shot, the camera angle, how the floor
looks, the rain, there's raindrops, there's multiple people, the trees". And: "just understand what I'm saying before
you go and be changing the whole game." The ruling is `RUL-3D-012`.

So this file has three things: **what the Rec picture does** (a recipe anybody can follow), **how every 3D place looks
today against it**, and **one garden redone** on a test page. The garden is in the real game since.

## 1. What the picture does

![How far away each thing in the Rec is](../research/pictures/2026-12-25-places/the-rec-how-far-away.webp)

Five things, and the Rec has all five:
1. Something near, something in the middle, something far.
2. You are stood in it: the camera is at head height, behind somebody, not looking down.
3. The floor is never plain.
4. There is weather, and the light matches it.
5. Other people are there, at different distances, doing something.

## 2. The recipe

Do them in this order. Each step has the Rec's own number, and what it costs is in the table under it.

1. **Stand the camera in it.** 1.75 m up (head height), 4 to 5 m behind one person, through a 30 mm lens, looking at a
   spot about 17 m away and only a little down (5 degrees). The person takes a quarter of the picture's height, not half.
   The top third is sky.
2. **Turn it off straight.** The path, the chalk line and the row of houses all run at a slant across the picture.
   Slanted lines are what the eye reads as depth. A path straight up the middle looks flat.
3. **Fill three distances.** Near (2 to 5 m): a puddle, leaves, the person. Middle (8 to 26 m): four things people use,
   no two at the same distance (somebody 8.6 m, a dog 12 m, a car 22 m, a goal 26 m). Far (35 m and more): a whole row of
   houses, then two or three tall thin things (chimney, pylons) that you can only just see.
4. **Let the far things fade.** Haze starts at 18 m and is full at 130 m, and it is the colour of the bottom of the sky.
   Each row further back is mixed more into that colour (5%, 35%, 60%).
5. **One floor, painted by a map.** Not tiles laid next to each other: one flat square, and one small drawn map (512 by
   324 dots) that says where it is mud, where water lies and where it is hard. Three ground pictures are mixed by that map,
   so no two metres look the same, and the grass eats into the edge of the path.
6. **Wet it.** The hard ground shines (85%). Puddles hold a painted sky (houses and trees along the bottom of it), with
   rain rings moving on them. The nearest puddle is 2 m from the camera. Lamps leave a long streak on the wet ground.
7. **Match the light to the weather.** Rain: a soft light from everywhere (1.35) and a weak sun (1.15) nearly overhead, so
   shadows are soft. Colours turned down to 88%. No bright white anywhere.
8. **Rain you can see.** 1,500 thin streaks and 260 splashes that move with the camera, at 40% strength.
9. **Warm windows in a cold picture.** About 7 windows in 24 houses are lit. That small bit of orange is what makes the
   grey look cold.
10. **Things people left.** Bags, bottles, balls, cones, a line of chalk half washed off. Never in a row.
11. **People doing something, at different sizes.** One close from behind, one side on, two playing far off, a dog. The
    weak point of the Rec is here: they stand stiff with their arms hanging. **Do better than the Rec on this one.**
12. **Soft shadow under every single thing.** A dark blurred patch where it meets the ground. Without it things float.

What NOT to copy: two dark cloud shapes in the sky with hard edges, and the stiff arms.

### What costs what

Counted on Medium at 390x844. "Draws" is how many separate things the phone is told to draw.

| | Draws | Triangles |
|---|---|---|
| The Rec, nobody in it | 28 | 55,574 |
| Garden level 1 today, from the gate | 96 | 55,107 |
| Garden level 1 like the Rec, from the gate | 98 | 60,078 |

What each part of the new garden costs (triangles):

| Part | Triangles |
|---|---|
| The whole floor: stones, moss, mud, puddles, reflections | 2 |
| Houses, church, crane, wires (paint, brick and slate) | 6,238 |
| Things people left, bench, shed, washing, goal | about 5,500 |
| Grass and plants on the edges | 2,754 |
| Rain, 740 drops, and splashes | about 2,000 |
| The dog | 800 |
| Sky with moving cloud | 624 |
| One person, far off, after thinning | about 5,000 |
| One person, untouched | about 20,000 |

**The floor is nearly free and does the most. People are the dear part.** So thin anybody you cannot walk close to: the
two new people went from about 40,000 triangles to about 10,000 together (`lib/star/garden3d/recThin.ts`).

## 3. Every 3D place today, worst first

The first picture a player sees, phone size, Medium, with the on-screen buttons hidden. 0 = missing, 1 = some, 2 = as good
as the Rec. The marks are one pair of eyes, not a measurement.

| Today | Place | Near, middle, far | Stood in it | Floor | Weather and light | People | Out of 10 | What is missing here |
|---|---|---|---|---|---|---|---|---|
| ![](../research/pictures/2026-12-25-places/home-estate-gardenTerrace.webp) | Estate, garden terrace | 0 | 0 | 0 | 0 | 0 | **0** | A pale tiled floor and a blank wall. It is a garden terrace with no garden in the picture. |
| ![](../research/pictures/2026-12-25-places/home-villa-bedroom.webp) | Villa, bedroom | 0 | 0 | 0 | 0 | 0 | **0** | Half the picture is one empty pale floor; the bed is cut off at the side. |
| ![](../research/pictures/2026-12-25-places/home-estate-bedroom.webp) | Estate, bedroom | 0 | 0 | 0 | 0 | 0 | **0** | Half the picture is one empty marble floor; nothing near you. |
| ![](../research/pictures/2026-12-25-places/home-estate-bathroom.webp) | Estate, bathroom | 0 | 0 | 0 | 0 | 0 | **0** | Plain tiles, plain walls, no steam, no towel on the floor, no light from the window. |
| ![](../research/pictures/2026-12-25-places/home-villa-bathroom.webp) | Villa, bathroom | 0 | 0 | 0 | 0 | 0 | **0** | The same: plain tiles, nothing used, nothing wet. |
| ![](../research/pictures/2026-12-25-places/home-penthouse-bathroom.webp) | Penthouse, bathroom | 0 | 0 | 0 | 0 | 0 | **0** | Plain tiles, nothing used, and the window shows almost nothing. |
| ![](../research/pictures/2026-12-25-places/home-house-bathroom.webp) | House, bathroom | 0 | 0 | 0 | 0 | 0 | **0** | Plain tiles, nothing used. |
| ![](../research/pictures/2026-12-25-places/home-villa-dressing.webp) | Villa, dressing room | 0 | 0 | 0 | 0 | 0 | **0** | The window is a black hole, the floor is bare, no clothes in the picture. |
| ![](../research/pictures/2026-12-25-places/home-estate-dressing.webp) | Estate, dressing room | 0 | 0 | 0 | 0 | 0 | **0** | The window is a black hole, the floor is bare, no clothes in the picture. |
| ![](../research/pictures/2026-12-25-places/home-flat-bathroom.webp) | Flat, bathroom | 0 | 0 | 0 | 1 | 0 | **1** | Plain tiles, nothing used. The window does show a building. |
| ![](../research/pictures/2026-12-25-places/home-penthouse-terrace.webp) | Penthouse, terrace | 0 | 0 | 0 | 1 | 0 | **1** | You first see the wall and the door, not the city. The best view in the game is behind you. |
| ![](../research/pictures/2026-12-25-places/home-estate-gym.webp) | Estate, gym | 0 | 0 | 1 | 0 | 0 | **1** | An empty floor with a plant and a fridge. The machines are out of the picture. |
| ![](../research/pictures/2026-12-25-places/home-villa-gym.webp) | Villa, gym | 0 | 0 | 1 | 0 | 0 | **1** | An empty floor with a plant. The machines are out of the picture. |
| ![](../research/pictures/2026-12-25-places/home-estate-lounge.webp) | Estate, lounge | 1 | 0 | 0 | 0 | 0 | **1** | Big and empty. No light from a window, nobody on the sofa. |
| ![](../research/pictures/2026-12-25-places/home-estate-kitchen.webp) | Estate, kitchen | 1 | 0 | 0 | 0 | 0 | **1** | Nobody cooking, nothing on the go, no steam, no window. |
| ![](../research/pictures/2026-12-25-places/home-villa-kitchen.webp) | Villa, kitchen | 1 | 0 | 0 | 0 | 0 | **1** | Nobody cooking, nothing on the go, no window. |
| ![](../research/pictures/2026-12-25-places/home-villa-lounge.webp) | Villa, lounge | 1 | 0 | 0 | 1 | 0 | **2** | Half the picture is empty tiles. Nobody there. |
| ![](../research/pictures/2026-12-25-places/home-house-kitchen.webp) | House, kitchen | 1 | 0 | 0 | 1 | 0 | **2** | Nobody cooking, nothing on the go. |
| ![](../research/pictures/2026-12-25-places/home-house-hallway.webp) | House, hallway | 1 | 0 | 1 | 0 | 0 | **2** | No coats, shoes or post; nobody about. |
| ![](../research/pictures/2026-12-25-places/home-villa-hallway.webp) | Villa, hallway | 1 | 0 | 1 | 0 | 0 | **2** | A grand empty hall: no coats, no light through the door. |
| ![](../research/pictures/2026-12-25-places/home-estate-hallway.webp) | Estate, hallway | 1 | 0 | 1 | 0 | 0 | **2** | A grand empty hall: no coats, no light through the door. |
| ![](../research/pictures/2026-12-25-places/home-starter-studio.webp) | Starter, the one room | 1 | 0 | 1 | 0 | 0 | **2** | Nothing outside the window; nothing near you. |
| ![](../research/pictures/2026-12-25-places/home-estate-garage.webp) | Estate, garage | 1 | 0 | 0 | 1 | 0 | **2** | A clean pale floor: no oil, no tyre marks. The light burns white on the car. |
| ![](../research/pictures/2026-12-25-places/home-villa-garage.webp) | Villa, garage | 1 | 0 | 0 | 1 | 0 | **2** | A clean pale floor: no oil, no tyre marks. |
| ![](../research/pictures/2026-12-25-places/home-house-garage.webp) | House, garage | 2 | 0 | 0 | 0 | 0 | **2** | The light burns white on the cars and floor. |
| ![](../research/pictures/2026-12-25-places/home-flat-nook.webp) | Flat, hallway nook | 0 | 1 | 1 | 1 | 0 | **3** | One wall. Nothing far, no way through to the next room. |
| ![](../research/pictures/2026-12-25-places/home-flat-bedroom.webp) | Flat, bedroom | 1 | 0 | 1 | 1 | 0 | **3** | Too tidy: no clothes left out, nothing through the window. |
| ![](../research/pictures/2026-12-25-places/home-penthouse-bedroom.webp) | Penthouse, bedroom | 1 | 0 | 1 | 1 | 0 | **3** | Too tidy, and no city through a window. |
| ![](../research/pictures/2026-12-25-places/home-house-bedroom.webp) | House, bedroom | 1 | 0 | 1 | 1 | 0 | **3** | Too tidy, nothing through the window. |
| ![](../research/pictures/2026-12-25-places/home-estate-trophy.webp) | Estate, trophy room | 1 | 0 | 1 | 1 | 0 | **3** | Nobody looking at the cups; the cabinet is off to one side. |
| ![](../research/pictures/2026-12-25-places/home-villa-trophy.webp) | Villa, trophy room | 1 | 0 | 1 | 1 | 0 | **3** | Nobody looking at the cups; the cabinet is off to one side. |
| ![](../research/pictures/2026-12-25-places/home-flat-lounge.webp) | Flat, lounge | 1 | 0 | 1 | 1 | 0 | **3** | Nobody on the sofa; the street outside is dark. |
| ![](../research/pictures/2026-12-25-places/home-house-lounge.webp) | House, lounge | 1 | 0 | 1 | 1 | 0 | **3** | Nobody there; nothing through the window. |
| ![](../research/pictures/2026-12-25-places/garden-2-new.webp) | Garden level 2, new part | 1 | 1 | 0 | 1 | 0 | **3** | Flat orange sky, plain gravel, one white fence, nobody. |
| ![](../research/pictures/2026-12-25-places/garden-3-new.webp) | Garden level 3, new part | 1 | 1 | 0 | 1 | 0 | **3** | The same as level 2 with more trees. |
| ![](../research/pictures/2026-12-25-places/garden-4-new.webp) | Garden level 4, new part | 1 | 1 | 0 | 1 | 0 | **3** | The same as level 3. |
| ![](../research/pictures/2026-12-25-places/garden-5-new.webp) | Garden level 5, new part | 1 | 1 | 0 | 1 | 0 | **3** | The same as level 3. The biggest garden looks empty. |
| ![](../research/pictures/2026-12-25-places/home-house-trophy.webp) | House, trophy room | 1 | 1 | 1 | 1 | 0 | **4** | The cabinet is lit well. Nobody looking at it. |
| ![](../research/pictures/2026-12-25-places/home-estate-games.webp) | Estate, games room | 2 | 0 | 0 | 1 | 1 | **4** | Bare pale floor; the friend is cut off at the edge. |
| ![](../research/pictures/2026-12-25-places/home-villa-games.webp) | Villa, games room | 2 | 0 | 0 | 1 | 1 | **4** | Bare pale floor; the friend is cut off at the edge. |
| ![](../research/pictures/2026-12-25-places/home-villa-poolTerrace.webp) | Villa, pool terrace | 2 | 1 | 0 | 1 | 0 | **4** | Flat blue water with nothing in it; nobody swimming or sat down. |
| ![](../research/pictures/2026-12-25-places/home-estate-poolTerrace.webp) | Estate, pool terrace | 2 | 1 | 0 | 1 | 0 | **4** | Flat blue water; the trees are green balls; nobody there. |
| ![](../research/pictures/2026-12-25-places/garden-1-gate.webp) | Garden level 1, from the gate | 1 | 1 | 1 | 1 | 0 | **4** | A straight empty path to a wall that stops your eye. Nobody about. |
| ![](../research/pictures/2026-12-25-places/garden-2-gate.webp) | Garden levels 2 to 5, from the gate | 1 | 1 | 1 | 1 | 0 | **4** | The same first picture at every level, so buying a level changes nothing you see first. |
| ![](../research/pictures/2026-12-25-places/compound-reception.webp) | Training compound, reception | 1 | 1 | 1 | 0 | 1 | **4** | Very bright and flat; the floor is plain; one person far behind a desk. |
| ![](../research/pictures/2026-12-25-places/home-penthouse-lounge.webp) | Penthouse, lounge | 2 | 1 | 1 | 1 | 0 | **5** | Good depth. No city through the glass, nobody there. |
| ![](../research/pictures/2026-12-25-places/compound-canteen.webp) | Training compound, canteen | 1 | 1 | 1 | 1 | 1 | **5** | A long empty floor. Team-mates should be sat eating in the middle of it. |
| ![](../research/pictures/2026-12-25-places/home-estate-cinema.webp) | Estate, cinema | 1 | 2 | 1 | 2 | 0 | **6** | The light is right. Nobody else watching. |
| ![](../research/pictures/2026-12-25-places/compound-gym.webp) | Training compound, gym | 2 | 1 | 1 | 1 | 1 | **6** | Good depth. The team-mate stands with his arms hanging instead of training. |
| ![](../research/pictures/2026-12-25-places/shop.webp) | Shop | 2 | 1 | 1 | 2 | 0 | **6** | The best light indoors. No customers, nobody behind the counter in this picture. |
| ![](../research/pictures/2026-12-25-places/barber.webp) | Barber | 2 | 1 | 2 | 1 | 2 | **8** | Close. No hair on the floor, nothing through the window but a row of plain blocks. |
| ![](../research/pictures/2026-12-25-places/street.webp) | Shopping street | 2 | 2 | 1 | 1 | 2 | **8** | Close to the Rec. A dry, even floor and no weather. |
| ![](../research/pictures/2026-12-25-places/casino.webp) | Casino | 2 | 2 | 2 | 2 | 1 | **9** | Close to the Rec. Needs people nearer to you. |
| ![](../research/pictures/2026-12-25-places/office.webp) | Office (signing talk) | 2 | 2 | 1 | 2 | 2 | **9** | As good as the Rec: a man close, a man facing you, a stadium at sunset behind. |

Not on the sheet: **the training compound outside** and **the signing room** did not open in the time allowed.

What the table says: the homes are the weakest (all 40 rooms), and they miss the same three things: a floor with
something on it, something through the window, and somebody else there. The casino, street and office are already close.

## 4. One garden redone: level 1

It is the career's garden now (no switch): `components/star/Garden3D.tsx` gives it the career's own month and weather. The test
page is `/star-garden3d-dev?rec=1` (add `&month=10` or `&month=1`). Levels 2 to 5 have a place, an hour and a first view of
their own: `lib/star/garden3d/recPlaces.ts` (what is there) and `recLook.ts` PLACES (their light).

![Before, after, the Rec](../research/pictures/2026-12-25-places/garden-1-before-after-rec.jpg)

Pictures at 390x844, 844x390 and 1440x900, both cameras: `docs/research/pictures/2026-12-25-places/garden-1-before-*` and
`garden-1-after-*`.

| View | Draws before | Draws after | Triangles before | Triangles after | Change |
|---|---|---|---|---|---|
| Medium, walking, 390x844 | 96 | 98 | 55,107 | 60,078 | +9% |
| Medium, low camera, 390x844 | 119 | 121 | 135,359 | 142,818 | +6% |
| Medium, walking, 844x390 | 168 | 169 | 151,519 | 156,928 | +4% |
| Medium, low camera, 844x390 | 165 | 166 | 150,043 | 156,634 | +4% |
| Medium, walking, 1440x900 | 160 | 162 | 148,853 | 156,548 | +5% |
| Low, walking, 390x844 | 91 | 90 | 49,291 | 48,872 | -1% |

No new downloads. **Today's garden is already over its own Medium limit (90 draws, 80,000 triangles) in most of these views**,
before this change. That needs its own job.

The five things, against the Rec: near/middle/far, floor and people are as good or better. The light matches. The sky
is close, a little less bright. Stood in it: as good with the low camera; the walking camera still looks down, because it is the
game's and was not to change.

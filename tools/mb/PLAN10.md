# Two playtests of all 64 levels, and the two sets of changes (30 Dec 2026)

Mikey: "playtest it all … analyse how it improved … what still needs to improve … the biggest thing right now is probably still the designs", then "repeat the process one more time". A robot played every level in the real game; its films were measured against 89 pictures of the reference recording.

| | Before | After set 1 | After set 2 | Reference |
|---|---|---|---|---|
| Strong colour in a picture | 73 to 77% | 28 to 40% | 29 to 39% | 40% |
| Fine detail (edges) | 2.8 to 4.7% | 4.1 to 6.9% | 3.7 to 6.7% | 5.9% |
| Places that look different | 17 | 64 | 64 | |
| Creatures in the picture, by level | 1.3 to 2.5 | 1.0 to 2.9 | 2.0 on average | 2 to 4 |

**Set 1:** a place of its own for each of the 64 levels (painted backgrounds, ground, ledges, plants: `lib/mb/scenes.ts`, `tools/mb/art/scenes.py`), calm colours, new blocks and crates, about 160 more creatures (`company.ts`), fewer fliers over the same gap (`ease`).

**What playtest 2 showed, and set 2:**
1. Heroes, creatures and machines looked like shiny toys beside the painted world: `clay()` is now matt, with a grain and shade underneath; `stain` paints wood, iron and stone.
2. One corner stood in 56 of the 64 levels: `pals()` in `kitchen.ts` now has eight kinds. Never use one kind twice running in a world.
3. Flat lava, posts instead of pouring water: new surfaces in `works.ts` (`lava`, `pour`).
4. Bare sky high up: clouds go all the way up (`view.ts`).
5. Pipe Maze was the hardest place for the robot: wider, slower trays.

**Still weak:** characters' movement and faces, more surprises in the later worlds, square land, sound (nobody has judged it by ear), and hard spots in Worlds 4 to 8 that only a person can judge.

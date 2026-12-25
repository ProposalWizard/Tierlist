# Lane 6c: the story's places inside, and everything people hold (workspace `/home/user/wt/sets-in`, no website needed)

Read `0-ground-rules.md`, then `6-story-mode.md` (the look, the speed budget, the light viewer). Then `lib/star/cutscene/README.md`, `locations3d.ts`, `presets/locations.ts`, `props3d.ts`, `hold.ts`, `hands.ts`.

## 1. Props first (others need them): `lib/star/cutscene/storyProps.ts`
Made in code, small, each with a grip so a hand really holds it, hooked into `PropKind` and `props3d.ts` with the smallest additions. Words on paper are drawn on a canvas and must be **readable in a close shot at 390 px wide**:
- **teamsheet** (folded in four, capitals in blue pen: "9. J. ROOK … 12. M. DEVLIN (IF HE TURNS UP)"), **newspaper** (*Kingsmoor Post*, huge headline ROOKED, a photo of a lad in amber), **notebook** open at a page ("OCTOBER. THE REC. 9. LEFT. OH MY WORD.", the name JAMIE ROOK in different ink), **folder** with coloured dividers, **contract2** (one sheet, a name on it), **letter** ("Dear Marvin. Thank you for coming. On this occasion …" and on the back, in felt tip: "Right foot. Heading. Be on time. Be taller."), **drawing** (a pitch, an arrow and a 9 on the back of a petrol receipt), **sheet** on the dressing-room door, **clipboard**.
- **boots** as a pair (old, black, one held together with tape; and new ones in a **box**), **shirt9** (wet navy shirt held out), **chips** in paper (and half eaten), **flask** and its **cup**, **phone** and the phone in a **freezer bag**, **stapler**, **lozenges**, **scissors**, **sponge** and **bucket**, **hose**, **pen**, **scarf** (amber), **pillow**, **mug**, **mixed grill** on a plate with a fork, **ball**.
A sheet of all of them, close, at phone size.

## 2. Places. Commit each one alone.
`lib/star/cutscene/storySetsIn.ts` + `presets/storyLocationsIn.ts`, hooked in like `transitionSets.ts`. **Marks carry exactly these names.** `establish` for an upright phone, `solids`, `bounds`.
1. **`kitchen`** the Rooks' small kitchen. Moods: warm, dawn. Table with a plastic cloth, three odd chairs, a stool in the middle of the floor for haircuts with a sheet of hair round it, kettle and tap (tap can run), fridge with magnets and a school photo of two boys in one kit, back door with a boot bag beside it, steam on the window, a radio.
   Marks: `table stool stool-back door kettle chair back-door`.
2. **`van`** the inside of Dad's van, three seats across the front. Moods: rain, night, dawn, golden. A cracked dashboard with a green clock, a glovebox that hangs open (and can shut), wipers he works by hand (a function), rain on the glass, **the passenger window an inch down** (option: shut), junk on the dash, an air freshener, a roll of nets behind. Outside: either parked by bins at night, or a road going past (simple, moving). Cameras need room: the roof and windscreen can be skipped by the camera.
   Marks (seated): `driver middle passenger`.
3. **Vic's office**: `office` is a rich man's room. Make `gaffer-office`: a small portable-cabin office, strip light, a desk with a stapler and lozenges, a filing cabinet, a heater, a wall planner with pictures of players, Len's drawing pinned up, a window with rain on it and a floodlight pylon outside. The script's place `office`.
   Marks: `desk chair window corner`.
4. **`front-room`** Mum and Dad's lounge (the script's place `lounge`): a small room, an old sofa, one armchair, a telly that can show a match, an ironing board, a pile of towels. Moods: night (telly light and one lamp), overcast.
   Marks: `sofa armchair door`.
5. **The pub**: `pub` is a dark box today. Make `feathers`: a proper small local, patterned carpet, a bar with pumps, a big telly on the wall that can show a match, team photos, a dartboard, a plate of food, daylight through frosted windows. The script's place `pub`.
   Marks: `table table2 chair bar bar2 behind`.
6. Check the ones that exist with the light viewer in soft light and the story's moods: `dressing-room`, `press-room`, `tunnel`, `canteen`. Fix the light and the emptiness by options (never change how the career's scenes look unless it is plainly better in both, then say so): a small, shabby dressing room with pegs and names; the press room full; a drinks machine with OUT OF ORDER in the canteen; tunnel steps.
   Marks: dressing-room `door bench bench2 bench-end peg table board` · press-room `table side front front2` · canteen `machine door` · tunnel `line line2 front wall off steps`.

**Dress every place** so it looks lived in at 390x844 with two people in it. Ask of each picture: would I know where this is with no words? Can I read both faces? Then fix it.

## Yours
The files named above, new models under `public/star/story/`, `scripts/story-mode/setbench/**` (additions).
## Load first
Skill `3d-building`.
## Proof
Every place, upright and wide, in each mood it uses, with people on the marks; the prop sheet. Small WebPs in `docs/research/pictures/2026-12-25-story/`, paths in the report. Draw calls and triangles for each.

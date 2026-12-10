# Cut Every Blade: a Roblox grass-cutting game

You walk out of the tunnel with a lawnmower and cut every blade of grass at a
real English football ground. When the last blade goes, the server moves up a
ground. It starts at the bottom of League Two and climbs all 92 grounds to
Old Trafford.

## What is in it

- **92 grounds from one stadium model.** Each ground uses its club's real
  pitch size, capacity, colours, stand names, roof style, corners, terraces
  and kops, plus landmarks. Some examples: the Thames and the Cottage at
  Craven Cottage, Blackpool Tower, the crooked spire at Chesterfield, trains
  at Brentford, the M6 at Walsall, Brisbane Road's corner flats, Spurs' golden
  cockerel, and the working Clock End clock. Club data: `src/Clubs.lua`.
- **The grass.** The long grass is drawn with Roblox's own swaying 3D grass
  blades. Each cut square (about 1.3 m) becomes short grass in light and dark
  mowing stripes, about 5.5 m wide, counted from the goal line. The pitch
  lines show up as you mow. When 60 or fewer squares are left, a glowing pink
  pole stands on each one so you can find them. If you want smaller squares
  instead of real blades, set `GRASS_STYLE = "blocks"`.
- **The stands.** Seats have backs. Each stand has aisles with handrails,
  tunnels up into the seats, LED ribbons on every tier and along the front,
  glass boxes, roof trusses, clear roof edges, and floodlights that come on
  for night games, sunsets, storms and fog. The outside has cladding, glass
  and stair towers, with paving and car parks around the ground.
- **Tools.** You start with scissors. Then you buy garden shears, a push
  mower, a petrol mower, a pro cylinder mower, a ride-on mower, a tractor gang
  mower and finally a mega harvester. Each one cuts wider and moves faster.
- **Rough lower-league pitches.** League Two pitches come with 9 puddles to
  drain, 5 mud patches to re-turf (both slow you down), 10 bumps to flatten,
  7 faded lines to repaint and 2 broken goals to fix. Each division up has
  fewer jobs, and Premier League pitches have just 2 bumps. Hold E on a job.
  A ground only counts as done when every job and every blade is done.
- **Real size.** A player is about 1.75 m on a real-size pitch. Stands are
  built from the real capacity, so Old Trafford rises about 60 m high in
  three tiers while Barnet is one low stand. Lower-league pitches default to
  their usual smaller sizes.
- **Fans.** Up to 3,500 fans in club colours sit in the seats, front rows
  first (fuller grounds higher up the leagues). They jump up at milestones,
  at finished jobs and at full time.
- **Sounds.** Snips, pings, splashes and a finishing jingle, all from sounds
  built into Roblox. Add a mower engine and a crowd cheer in
  `Config.SOUNDS`.
- **Money and upgrades.** You earn cash for every block you cut. Spend it on
  mower size, speed and cash per cut. A higher league pays more, and bad
  weather pays extra (rain ×1.5, snow ×2).
- **Weather.** The weather depends on where the ground is: sun, cloud, rain,
  storm with lightning, fog, snow, sunset or a night match with floodlights.
- **The Stadiums menu.** The host can jump to any ground from the menu or by
  typing `/stadium anfield` in chat. This is useful for TikTok Lives.
- **Saves.** Cash and levels save once the game is published.

## Set it up (about 40 minutes)

| Step | What to do | Time |
|---|---|---|
| 1 | Make a free account at roblox.com, then download **Roblox Studio** from create.roblox.com and sign in. | 10–15 min |
| 2 | Download `GrassCutter.rbxlx` (in this folder). Double-click it, or in Studio use File → Open from File. | 2 min |
| 3 | Press **Play** (F5). The ground builds in a few seconds. Walk with W A S D. Your mower cuts what it touches. | 5 min |
| 4 | Change the ground: Stadiums button (bottom right), or type `/stadium arsenal` in chat. | 2 min |
| 5 | Publish: File → **Publish to Roblox**, give it a name, then Game Settings → Permissions → **Public**. | 10 min |
| 6 | Turn on saves: Game Settings → Security → **Enable Studio Access to API Services** → Save. | 1 min |
| 7 | (Optional) Add sounds. In the Toolbox, open the Audio tab and search "lawn mower". Right-click a sound, choose Copy Asset ID, and paste it into `Config.SOUNDS` as `"rbxassetid://12345"`. | 10 min |
| 8 | (Optional) Add an icon and thumbnails in Game Settings → Basic Info. | 15 min |

### If double-clicking the file does not work

Build the game by hand in Studio:
1. Create a new **Baseplate** place. Delete the Baseplate part.
2. Select Workspace and untick **StreamingEnabled** in Properties.
3. In ReplicatedStorage, add a **Folder** named `GrassCutter`. Inside it, add
   three **ModuleScripts** named `Config`, `Clubs` and `StadiumBuilder`.
   Paste the matching file from `src/` into each.
4. In ServerScriptService, add a **Script** named `GrassServer`. Paste
   `src/GrassServer.server.lua` into it.
5. In StarterPlayer → StarterPlayerScripts, add a **LocalScript** named
   `GrassClient`. Paste `src/GrassClient.client.lua` into it.
6. Press Play.

## Make it live so Harry can play it (about 15 minutes)

1. In Studio: **File → Publish to Roblox**. Choose "Create new experience",
   name it, and press Create.
2. Go to **create.roblox.com → Creations**, open the game, and fill in the
   **Maturity & Compliance questionnaire**. Roblox won't let you make a game
   public until it's done.
3. Back in Studio: **Game Settings → Permissions → Playability: Public**,
   then Save.
4. On create.roblox.com, open the game's **⋯ menu → Copy URL** and send the
   link to Harry. He needs a Roblox account; then he presses Play.
5. Every time you change something: **File → Publish to Roblox** again
   (Alt+P). Players get the new version when they rejoin.
6. If Harry should edit with you, not just play: **Home → Collaborate
   (Team Create)**, then Game Settings → Permissions → add his username.

## Settings to change (`src/Config.lua`)

- `GRASS_STYLE`: `"terrain"` (real swaying blades, about 1.3 m squares) or
  `"blocks"` (flat squares; set their size with `CELL_METRES`).
- `GRASS_LENGTH`: how long the uncut blades are, from 0.1 to 1.
- `START_CLUB`: the first ground the server loads, for example `"arsenal"`.
- `ANYONE_CAN_PICK = true`: lets every player change the ground.
- Upgrade prices, cash per block, and the bonus for finishing a ground.

After you change anything in `src/`, run `python3 build_place.py` to rebuild
the place file.

## If the long grass shows no blades

Select **Workspace → Terrain** and tick **Decoration** in Properties. Also
check that your graphics quality is not on the lowest setting.

## Honest limits

- The scripts were written and checked here for structure (every block and
  bracket closes, the place file is valid XML, part counts are fine). They
  have **not yet been run inside Roblox**. Expect one or two small fixes on
  the first Play. Studio's Output window (View → Output) shows any error
  with its line number.
- Grounds are close to the real thing, not survey-exact. Pitch sizes are
  real where known, otherwise 105 × 68 m. Stand names and features come from
  general knowledge.
- The 2026/27 divisions follow Knowitball's own ladder (`lib/star/clubs.ts`).

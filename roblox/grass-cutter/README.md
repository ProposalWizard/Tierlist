# Cut Every Blade: a Roblox grass-cutting game

A "clean the whole thing" Roblox game in the style of Sweep The Moon, Chop
A Forest, Drink the Ocean and Peel the Potato, set in every English
football ground from League Two to the Premier League, then a Cup Final at
Wembley. 93 grounds, played in order. Every blade must go.

## How it plays (v5)

- **You start with scissors** at the smallest League Two ground. Click or
  tap the grass to snip it (hold to keep snipping). Your arm chops, the
  scissors close on the grass, and the blades tumble off.
- **Clippings fill your bag.** When it's full, follow the sparkles to a skip
  and stand on the yellow pad to sell. Bigger bags are an upgrade.
- **Tools climb:** scissors → shears → electric push mower → petrol mower →
  pro cylinder mower → ride-on → tractor gang mower → mega harvester.
  Mowers are **hold to mow** (mouse, R2, or the MOW button on a phone). They
  run on a **battery or fuel**: recharge at the ⚡ charger by the skip, or buy
  spares and press **R** to swap.
- **Six cash upgrades** (blades, bag, battery, legs, pay, snip speed) and
  **four star perks** that you keep forever.
- **Sections:** the pitch is split into blocks. Clearing one pays a bonus and
  a star. **Golden turf** squares glow gold and pay 25x plus a star.
- **Rough lower-league pitches:** puddles, mud (slows you down), bumps,
  faded lines, broken goals and dry patches. Hold **E** on each one.
- **The Mole King:** when the last blade falls, moles pop up all over the
  pitch. Bonk them all (click them or run into them).
- **The inspector grades you** S to D against a par time. Your **OVR rating**
  rises, and a **scout** from the next club offers a signing fee. Then
  "SIGN" takes you to the next ground. No skipping: every ground in order.
- **MEGA SCALE:** each ground is blown up by its size. Accrington is about
  half size; Old Trafford is about 2.2x longer and wider (5x the grass);
  Wembley is bigger still. People stay human size.
- **Seasons:** finish Wembley and a new season starts in League Two, paying
  double (then triple...). Perks and rating stay.
- **Party of up to 4:** the first player in is head groundsman and the server
  plays their career; friends are crew on full pay. "My pitch" sends you to
  your own private server. Your half-cut pitch is saved when you leave.
- **Daily reward** streak (days 1-7), a 10-step job list that teaches the
  game, an intro flyover for each ground, confetti, screen shake, floating
  numbers, fans who jump, and weather that changes pay.
- **Title screen and tutorial (v5.1):** every join opens on a title screen
  (logo over a fly-around of the ground, PLAY, How to play). New players then
  get 5 steps: a tapping hand on the long grass, an arrow to the bag, the
  sparkly trail to the skip, an arrow to the Shop, then the goal. Skip any
  time; replay from the 🎓 Tutorial button. A click on the grass always cuts
  the nearest long grass in reach, and a miss says why.
- **Admin cheats** (you as the owner, and anyone in Studio): jump to any
  ground, +cash, +stars, all tools, finish the ground, bonk all moles, next
  weather, reset. Add other admins' user ids in `Config.ADMINS`.

## The files

| File | What it is |
|---|---|
| `src/Config.lua` | Every number: tools, upgrades, perks, pay, grades, passes, sounds |
| `src/Clubs.lua` | The 93 grounds: colours, stands, roofs, landmarks, mega scale |
| `src/StadiumBuilder.lua` | One stadium model reshaped per ground; skips, chargers, jobs |
| `src/GrassServer.server.lua` | The game rules: grass, careers, bag, battery, moles, grades, saves |
| `src/GrassClient.client.lua` | What you see: blades, snipping, HUD, shop, cut scenes, admin panel |
| `tools/luacheck.py` | Our own syntax and scope checker (run it after every change) |
| `build_place.py` | Packs `src/` into `GrassCutter.rbxlx` |

## Set it up (about 40 minutes)

| Step | What to do | Time |
|---|---|---|
| 1 | Make a free account at roblox.com, then download **Roblox Studio** from create.roblox.com and sign in. | 10–15 min |
| 2 | Download `GrassCutter.rbxlx` (in this folder). Double-click it, or in Studio use File → Open from File. | 2 min |
| 3 | Press **Play** (F5). The ground builds in a few seconds, then a flyover. Walk with W A S D; click the grass to snip. | 5 min |
| 4 | Try any ground: the 🛠 Admin button (left) → type a club → tap it. | 2 min |
| 5 | Publish: File → **Publish to Roblox**, give it a name, then Game Settings → Permissions → **Public**. | 10 min |
| 6 | Turn on saves: Game Settings → Security → **Enable Studio Access to API Services** → Save. | 1 min |
| 7 | (Optional) Add sounds. In the Toolbox, open the Audio tab and search "lawn mower". Right-click a sound, choose Copy Asset ID, and paste it into `Config.SOUNDS` as `"rbxassetid://12345"`. | 10 min |
| 8 | (Optional) Add an icon and thumbnails in Game Settings → Basic Info. | 15 min |
| 9 | Party size: Game Settings → Places → (the place) → **Max Players: 4**. | 1 min |
| 10 | (Optional) Make money: create.roblox.com → your game → Monetization → Passes. Make the four passes in `Config.PASSES` (2x Cash 449 R$, Sell Anywhere 149, Bottomless Bag 99, Endless Battery 299), paste each id into `Config.PASSES`, rebuild. | 20 min |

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

- `TOOLS`: each tool's size, bag, battery seconds, price and pay.
- `UPGRADES`, `PERKS`: price curves (cost = base x growth^(level-1)).
- `groundPay`: how much more each ground pays than the last (4.5%).
- `GRADES`: how fast you must be for S, A, B, C, D.
- `BLADES`: the 3D blades around you (radius, blades per square). Lower
  `perCell` if a phone struggles.
- `MAX_FANS`, `MAX_ROWS`: the biggest crowd and stand.
- `PASSES`, `PRODUCTS`: paste Robux item ids; 0 hides them.
- `SOUNDS`: paste a Toolbox sound id for a real mower engine and crowd.

After you change anything in `src/`, run `python3 tools/luacheck.py src/*.lua`
then `python3 build_place.py`.

## If the long grass shows no blades

Select **Workspace → Terrain** and tick **Decoration** in Properties. Also
check that your graphics quality is not on the lowest setting.

## Honest limits

- v5 was checked here with `tools/luacheck.py` (a full Lua grammar plus a
  check that every name exists where it is used) and a valid-XML check. It
  has **not been run inside Roblox**: the cloud sandbox has no Roblox. Expect
  a few small fixes on the first Play. Studio's Output window (View →
  Output) shows any error with its line number: paste it to Claude.
- Old saves from v1-v4 are not carried over (new save slot "GrassCutter_v5").
- No custom sounds ship with it (Roblox audio needs your own asset ids).
- Big grounds are heavy: Old Trafford has about 13,000 seat parts and up to
  5,000 fans. Fine on a computer; lower `MAX_FANS` for phones.
- Grounds are close to the real thing, not survey-exact. Pitch sizes are
  real where known, otherwise 105 × 68 m. Stand names and features come from
  general knowledge.
- The 2026/27 divisions follow Knowitball's own ladder (`lib/star/clubs.ts`).

---
name: roblox-grass-cutter
description: How the Roblox game "Cut Every Blade" (roblox/grass-cutter/) is built and changed - the 93 grounds, the one stadium model, mega scale, tools and bag/battery loop, Mole King, grades and scouts, admin cheats, saves, passes. Load for ANY work on the Roblox game, a Roblox question from Harry, Mikey or Leo, or "the grass game", "cut every blade", "roblox", "rbxlx", "Studio". Also says which imported roblox-* / game-feel / blender-* skills to load with it.
---

# Cut Every Blade (Roblox)

Leo's Roblox game, separate from the Knowitball site. Everything lives in
`roblox/grass-cutter/`. Read its `README.md` first: what the game does, how
to open it in Studio, how to put it live.

## The loop the game copies (researched Dec 2026)

Sweep The Moon, Chop A Forest, Drink the Ocean and Peel the Potato all share it:
1. A **manual action** with a cheap tool (toothbrush, punch, straw, peeler; here scissors).
2. What you collect fills a **container** (canister, backpack, jug, bag). Full = walk back and **sell**.
3. Cash buys a **tool ladder** and **many small upgrade levels** (capacity first, then cutting power).
4. The area has a **completion meter**; sections and 100% pay bonuses and a second currency.
5. 100% unlocks the **next area**, often through a **boss** (Chop: Old Barkback; here the Mole King).
6. Second currency (shards, gems; here stars) buys **permanent perks**.
7. Parties of 1-4, saved mid-run, daily rewards, game passes: Sell Anywhere, bigger bag, 2x cash, endless power.

## Where things are

| Change | File |
|---|---|
| Any number (tools, prices, pay, grades, passes, sounds) | `src/Config.lua` |
| A ground (colours, stands, roof, landmarks), the mega-scale formula | `src/Clubs.lua` |
| How a stadium, skip, charger or pitch job is built | `src/StadiumBuilder.lua` |
| Rules: cutting, bag, battery, moles, grades, saves, admin, passes | `src/GrassServer.server.lua` |
| What players see: blades, snipping, HUD, panels, cut scenes | `src/GrassClient.client.lua` |

The server owns every number. The client only shows it and sends intents
(`Snip` position, `Engine` on/off, `Buy` kind+key, `Act`, `Bonk`, `Admin`).
Never let a remote send an amount or a price (see `roblox-networking`).

## Every change: the loop

1. Edit `src/`.
2. `python3 roblox/grass-cutter/tools/luacheck.py roblox/grass-cutter/src/*.lua`
   (our own checker: full Lua grammar + every name must exist where used.
   It caught real bugs; a clean run is required, not optional).
3. `python3 roblox/grass-cutter/build_place.py` rebuilds `GrassCutter.rbxlx`.
4. Send the `.rbxlx` to the person (SendUserFile) and push to their branch.
5. Say plainly it has **not been run in Roblox**: the cloud sandbox has no
   Roblox and can't install a Lua runtime. Ask for the red line from
   Studio's View → Output if anything breaks.

The real fix for step 5: run Claude Code on the person's own computer with
Roblox's **Studio MCP** connected. Then `roblox-studio-workflow` can press
Play, read the Output and fix errors itself.

## Rules learned

- Leo can't `git pull`: send the place file and GitHub links, never "pull my branch".
- Lower leagues are smaller and rougher; bigger clubs are exaggerated (mega scale). Seats, people and goals-to-people stay human size.
- No ground picking for players. Only admins (owner, Studio, `Config.ADMINS`) jump grounds.
- Saves: never save over a failed load (`loaded[player]`), `UpdateAsync`, save on leave and `BindToClose`, new key when the format changes (`GrassCutter_v5`).
- Big batches (admin "finish") skip per-square animation, or the client stalls.
- Screen coordinates: `InputObject.Position` is GUI space → `ScreenPointToRay`; `GetMouseLocation()` includes the top bar, subtract `GuiService:GetGuiInset()`.

## Skills to load with this one

Imported Dec 2026 (licences and sources in `.claude/skills/THIRD_PARTY_SKILLS.md`):
- `roblox-luau`, `roblox-networking`, `roblox-datastores`, `roblox-ui`,
  `roblox-characters`, `roblox-physics`, `roblox-studio-workflow`,
  `roblox-simulator-economy` (has a pacing calculator for prices).
- `game-feel` (shake, pops, hit-stop: used for the juice), `audio-design`.
- `blender-export-pipelines`, `blender-game-optimization`, `blender-asset-qa`:
  for when we make real meshes (grass blades, mowers, moles) in Blender and
  import them as MeshParts.

---
id: FACT-UI-066
type: fact
client: ui
tags: [ui, career]
status: live
date: 2026-12-30
source: "lib/star/gameMusic.ts:121-138"
summary: "Game music is parked: MUSIC_IN_GAME = false in lib/star/gameMusic.ts, so no game track plays and no screen offers music (Settings, menus, sound question, season reel). Crowd, kicks, effects, cut-scene beds, story mode and the opening are not touched."
---
Harry, 30 Dec 2026, card B6: "leave the music out of the game for now. save this idea for now because we might come back to add it in later on but for now no music."

- Every track, scene and each device's own on/off choice are kept. Set MUSIC_IN_GAME to true and all of it is back.
- FACT-UI-061 (the main theme is Under the lights) still holds for that day.
- tests/star/gameMusic.mts checks the silence, then switches the music on to test the rest.

# Lag plan: what was built, and what is left (28 Nov 2026)

For Harry, Mikey and Leo. Follows `docs/plans/LAG_AND_LOADING_PLAN_2026-11-28.md`.
Harry (12:10): "on all lag fixes, yes do all of these, we have to get really smart about how we are gonna stop lag."

## Built (one commit each, on the lag branch)

| # | Item | Where |
|---|---|---|
| 1 | G: each phone remembers its settled rung per place, across days | `lib/star/three3d/governor.ts`, `startRungs.ts`, `scripts/perf-start-rungs.mts` |
| 2 | C: Home preloads only places you can enter, plus the next one once it is close | `lib/star/places/placeList.ts`, page.tsx preload lines |
| 3 | K1, K2, K3, K5 and part of K4: big data off the first download | `lib/star/lateData.ts`, `scripts/late-data.mjs`, `clubProfileData.ts` |
| 4 | A: the size guard inside `npm run build` | `scripts/size-guard.mjs`, `lib/star/places/placeBudgets.json` |
| 5 | D + H: one parse per model per session; `prewarm(place)` | `lib/star/three3d/modelCache.ts`, `lib/star/places/prewarm.ts` |
| 6 | E (part): computers load plain models, phones the packed twins | `lib/star/three3d/ktx2.ts` |

## Left, in order, with why each was not done here

1. **Lower the first-load ceiling after the next real build.** The guard prints the real number after every `next build`. Set `firstLoad.budgetGzKB` in `placeBudgets.json` to that number + 5%. It is 1,600 KB now (the real build before this work measured 1,587 KB; the estimate after is about 1,330 KB).
2. **K4, the media feed (about 330 KB raw, about 100 KB gzipped).** `page.tsx` calls `generateForMatch` and six other feed makers directly inside its result handlers, and the phone's unread count reads the feed too. Moving it off the first load means those calls become "load the feed, then make the posts": a change inside the phase machine, which CLAUDE.md asks to keep minimal. Proposed shape: one `lib/star/media/feedLater.ts` with the same seven functions returning promises; page.tsx awaits them where a match result is credited. Needs the team's OK because it touches the shared page.
3. **K4, `fhr/patterns.json` (63 KB) and `fhr/buildUp.ts`.** The build-up code builds about ten tables from the patterns when it loads. Making that late means reading them on first use inside the match's lead-in: a match engine change (RUL-ENG-001, the engine-warn hook). Worth doing in the next engine pass, with the lead-in tests.
4. **K6, CanvasMatch later (185 KB).** Not done: it needs the one-engine guard changed (RUL-ENG-004), which needs the team's own words: "change the one-engine guard to follow a lazy CanvasMatch".
5. **Shaders for the next place (item H, second half).** `prewarm` downloads and parses; it does not build shaders, because shaders depend on the place's own lights, materials and look (look H compiles through its own pass). The safe way: each place exports a small `warmShaders(renderer)` that builds its materials on a hidden scene. One place at a time, behind a switch, with before/after stills.
6. **E, the rest: KTX2 where Android runs out of graphics memory.** The 45 shop items already have packed twins. Next candidates, by memory: the Star Pass reward models (62 files, 9.7 MB) and the garden's remaining WebP pictures. Each needs `tools/shop3d/ktx2_items.mjs` or `scripts/perf3d/ktx2-textures.mjs` and a check by eye (same picture). Not done here: it changes files, and every picture must be looked at.
7. **F, impostors and far copies for the street, compound, drive and stadium.** The garden's `farGarden.ts` is the model (paddock 86 to 63 draws). Each place is 1 to 2 days and needs stills from every viewpoint. Not started.
8. **I, the offline cache (service worker).** Not built on purpose. A service worker bug is hard to undo on a player's phone, and the 3D files are already kept for a year by the browser (`?v=` immutable). If it is wanted: ship a kill switch first (a `/sw-off` file the worker checks on every start), cache only `/star/**?v=` and `/star/late/**`, never pages or code.
9. **B, the scene check job (draws and triangles per place on GitHub).** Needs viewpoints for 8 places. Not started.
10. **J, the lag budget page.** Needs `star_perf_samples` to exist (FACT-DAT-015, still PENDING). Once it does, run `npx tsx scripts/perf-start-rungs.mts --write` weekly too.
11. **Transition clips: call `prewarm(place)`.** The transition-clip builder owns `components/star/loading` and the cut-scene files; the function is ready for them (`lib/star/places/prewarm.ts`).

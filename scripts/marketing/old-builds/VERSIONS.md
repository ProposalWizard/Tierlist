# Run the five devlog versions (all five ran on 2 Jan 2027)

| Version | Commit | Port |
|---|---|---|
| v1 | `de8efac1706a60ab76ca696fc415ba6bfbeedaac` | 3201 |
| v2 | `54cdbe01d433ffe24394f57c8c475fc54e42e1b7` | 3202 |
| v3 | `a701781162b79fcc2012b4f2b7ccd6c70372bd95` | 3203 |
| v4 | `b9916b0b7e0fa572abba350ed467141243ba3afc` | 3204 |
| v5 | `70063d2d74cf124f89878878b582e024e428ef00` | 3205 |

1. Fetch the FULL commit number (`git fetch --depth 1 origin <commit>`), then `git archive` it into `$OLD_DIR/v1` and so on. v5 also needs `marketing/board.json`.
2. Packages: `npm install --ignore-scripts --legacy-peer-deps` in v2 (v1 can share it) and in v5 (v3 and v4 can share it).
3. v1 crashes on first load: in `components/GameSidebar.tsx`, put `typeof document !== "undefined" &&` before `createPortal(`.
4. Made-up player: copy `made-up-save.mts.txt` into the version as `mk.mts`, run `npx tsx mk.mts $OLD_DIR/v2.json`. v1 needs a made-up club list instead (route `/api/draft/clubs`).
5. Start with a dummy database address (`NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co`, key `dummy`): then no real photos, names or accounts are touched.
6. `node play-version.cjs v3 50` plays into a match and saves pictures. `node look-version.cjs v3 /star-dev @118,820 !` opens, taps, takes a picture.

Two versions at a time at most: four ran this machine out of memory. In v5 the first chance can take a whole half; `/star-aerials-dev` shows one at once.

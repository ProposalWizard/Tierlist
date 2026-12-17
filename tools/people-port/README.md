# people-port: before/after stills of the match men's looks

The story work's people (heads, modelled hair, beards, skin rules) ported to the match men, 17 Dec 2026.
Audit: `docs/3d-audit-story-to-match.md`. The shared code: `lib/star/people/likeness.ts`.

- `stills.mjs <before|after> <outDir> [track.json] [t]`: one moment of the UCL video's moves page (the game's play3d
  scene in look H), a wide shot and four close-ups (dark/bald/beard, brown/afro, fair/long/stubble, deep/locs/beard),
  the rest of the 22 from the likeness builder's judgments. Bundles the page into `.recordings/people-port/www-<mode>`.
  "before" uses lib.mjs's look as it was before the port.
- `match-build.sh <srcRoot> <outDir>`: the real match's 3D view (perf3d harness) bundled from a source tree (a
  `git worktree` of an older commit gives the before), for `scripts/cam3d/stills.mjs --port=…`.

Images go to `.recordings/people-port/` (git-ignored). Never commit them.

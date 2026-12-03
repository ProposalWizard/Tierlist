# Star sandbox — playing Road to Ballon d'Or headlessly

Lets an agent (or you) actually **run and see** `/star-dev` without signing in,
so a gameplay or rendering change can be verified in the real app instead of
only by `tsc` and the unit suite.

This exists because CLAUDE.md / SESSION_LOG.md are full of entries conceding
"none of this has been seen live" — and several real bugs (keeper frozen
mid-dive, the face outline tracing a rectangle, Touch Mode catching instantly)
survived multiple rounds of type-clean, test-green work because of it.

## One-time setup

```bash
npm install
npx playwright install chromium        # skip if PLAYWRIGHT_BROWSERS_PATH is preset
cp .env.local.example .env.local       # then fill in the two NEXT_PUBLIC_ values
```

`.env.local` needs only:

```
NEXT_PUBLIC_SUPABASE_URL=https://cagkgfketucousksgtbk.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<the anon key>
```

The **anon key is not a secret** — it is `NEXT_PUBLIC_`-prefixed and already
shipped in the browser bundle of every page on the live site. It is enough for
real player data because every table the career game reads is public-read by
RLS policy (`sofifa_players`, `club_logos`, `league_logos`, `star_lineups`).

`SUPABASE_SERVICE_ROLE_KEY` is **not** required and should not be put here
unless you need admin writes. Without it, `lib/supabase/publicRead.ts` falls
back to the anon key for the read-only data routes.

Without any Supabase values at all the game still runs, but every club shows
"NO SQUAD YET" and falls back to `generateSquad`'s invented roster — fine for
physics and layout work, useless for anything involving real players.

## Run it

```bash
npm run dev &                                   # http://localhost:3000
node scripts/star-sandbox/drive.mjs --help
```

Examples:

```bash
# start a fresh career at Arsenal, screenshot each step
node scripts/star-sandbox/drive.mjs --club Arsenal --shots /tmp/shots

# resume, dump the live CareerState, screenshot the dashboard
node scripts/star-sandbox/drive.mjs --resume --dump-state --shot /tmp/dash.png
```

The driver always reports **console errors and uncaught page errors**, which is
the single thing the unit suite cannot see and where this class of bug lives.

## Why signed-out play works

`lib/star/devMode.ts` re-enables the local-only `ANON_SCOPE` career that
`storage.ts` has always supported. It is gated on `NODE_ENV === "development"`,
which a production build inlines to `false`, so it cannot reach the deployed
site. Careers started this way are localStorage-only and never sync to a cloud
account — correct, since there is no account.

## The 2D | 3D switch (`switch3d.mjs`)

`node scripts/star-sandbox/switch3d.mjs --url http://localhost:3000 --switches 16`
starts a fresh career, plays into a 3D match at phone size with real touches,
flips 2D/3D many times (mid ball drag, mid grass press, mid pinch, after a
diagonal drag near the ball), then checks a swipe turns the camera, a pinch
zooms, a pull-back kicks, and the listener count did not grow. Exits 1 on a
failure. `tests/star/switch3dInput.mts` runs it when `STAR_SWITCH3D_URL` is set.

## Does a tap move you? (`tap-to-move.mjs`, 3 Dec 2026)

Every walk-around 3D place at phone size (390x844, real touch): entered as a player does, then five checks: one
floor tap, eight taps all over the picture (how many walk you), a slow press, the keys, the joystick. Prints a
table; exit code 1 if a place fails.

```bash
npm run dev -- -p 3147 &
node scripts/star-sandbox/tap-to-move.mjs                       # every place (about an hour on software 3D)
node scripts/star-sandbox/tap-to-move.mjs --only compound       # names containing "compound"
node scripts/star-sandbox/tap-to-move.mjs --exact --only house  # that one place
node scripts/star-sandbox/tap-to-move.mjs --shots DIR --json out.json
```

One good tap is not proof: the first version stopped at the first tap that worked and missed that every later tap
in the house hit a wall and did nothing. Always read the "taps that walked you" column.

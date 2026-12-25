# The content hub: how it is built

One website from saved example to posted video to results. Separate from the game. Used by three people and by their
Claudes. It lives at `https://hub.knowitball.workers.dev` (Cloudflare: one Worker, two kinds of small database, one
file store). Nothing here touches the game, its database or its site.

## What it must always do

1. **A post goes out only after a person's recorded yes.** Checked on the server when the yes is given and again at the
   second it is sent. A Claude or a bot can prepare, never approve (unless a person ticked "may pass on my yes" for that
   one connection, and then the person's words are stored with it).
2. **One set of actions.** The buttons, the connector, the browser button and the command line all call the same named
   actions in `worker/core/*`. No screen and no tool has its own rules.
3. **Profiles never mix.** Each profile (Knowitball, Harry) is its own database object. A key belongs to one profile.
4. **Never offered to a chat or a bot:** deleting, connecting accounts, seeing logins, people, keys.
5. **Tokens and app keys go in, never out.** Sealed before they are stored. No query returns them.
6. **"Latest video" means the newest APPROVED version**, never the newest file.
7. **Plain English everywhere.** Short sentences. Error messages say what happened and what to do.

## The parts

| Folder | What |
|---|---|
| `shared/` | Pure code used by the server and the screens: lists, times, word limits, checks, results maths, rulebooks |
| `worker/core/` | The rules. Pure and **synchronous** over a tiny `Db` interface, so it runs in tests with Node's SQLite |
| `worker/directory.ts` | One object for everyone: people, sign-ins, invites, profiles, who is in which, keys, Claude connections |
| `worker/space.ts` | One object per profile: its whole database, live updates, the clock that posts and reads numbers |
| `worker/engine/` | The async part: jobs, posting step by step, reading numbers, link previews |
| `worker/connector/` | The connector for Claude chats and bots (MCP) and its sign-in |
| `web/` | The site (React). `kit/` is the shared look, `lib/` the client, `screens/<area>/` one folder per area |
| `extension/`, `cli/` | The browser button and the command line file |
| `scripts/` | dev, deploy, sample data, pretend platforms |

## Server rules for anyone adding code

- An **action** changes something, a **query** only reads. Both are declared with `action()` / `query()` from
  `worker/core/kit.ts`, one file per area, listed in `worker/core/areas.ts`. The site gets its types from there.
- Handlers are plain synchronous functions `(c, a) => result`. No `await`, no `fetch`, no crypto promises: that is what
  makes each action all-or-nothing. Async work goes in a **job**: `c.job(kind, key, runAt, data)`, handled in `worker/engine`.
- `c.who` is the actor: `personId`, `via` (`site | claude | bot | browser | system`), `role`, `canApprove`.
- `c.touch('videos', 'posts')` tells every open screen which areas changed. `c.event(kind, {...})` writes the activity log
  (and later Slack and the phone).
- Throw `oops('bad' | 'no' | 'gone' | 'clash', 'Plain sentence.')`. The sentence is shown to the person as it is.
- Rows are camelCase in SQL and in code. Times are milliseconds since 1970 (`at`, `madeAt`). Days are `YYYY-MM-DD` in the
  profile's own time zone (`Europe/London`).
- Schema changes: add a new entry at the END of `MIGRATIONS` in `worker/core/schema.ts`. Never edit an old one.

## Screen rules

- Only use the shared pieces in `web/src/kit` for buttons, fields, dialogs, pickers. Read `kit/index.ts` first.
- `useQ('videos.list', args)` reads and stays live. `useAct('video.update')` changes. Never call `fetch` yourself.
- Tap targets 44px, text at least 14px, contrast at least 4.5:1, works at 390px and 1440px, light and dark.
- One filled button per screen part (the main action). No floating pills, no capitals-with-spacing labels.
- Screens open at once: no entrance animation. A list you pick from is A to Z.
- An empty screen says one useful line and offers the next step.
- Every icon-only button has a label (`title` and `aria-label`).

## Media

Files live in the R2 bucket under `<space>/<fileId>/<name>`. The browser, a Claude or a platform only ever sees a signed
link that runs out (`/m/...?e=&s=`). Uploads go in parts through `/u/<ticket>`; a ticket is good for one file.

## Posting

`posts` (one per go) has `targets` (one per account). States: post `draft → approved → sending → done | part | failed`,
or `cancelled`. Target `waiting → preparing → ready → sending → checking → done | failed`, or `hand` (a person posts it).
The engine saves what it is about to do BEFORE it does it, so a crash can never post twice.

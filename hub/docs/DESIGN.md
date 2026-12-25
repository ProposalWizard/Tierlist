# The content hub: how it is built

One website from saved example to posted video to results. Separate from the game. Used by three people and by their
Claudes. It lives at `https://hub.knowitball.workers.dev` (Cloudflare: one Worker, two kinds of small database, one
file store). Nothing here touches the game, its database or its site.

## What it must always do

1. **A post goes out only after a person's recorded yes.** Checked on the server when the yes is given and again at the
   second it is sent. A Claude or a bot can prepare, never approve. It can pass on a yes when a person ticked that for this
   one connection: somebody's own Claude passes on that person's yes, the bot that runs the posting passes on the yes of
   anybody who may approve and has to say whose it is. The hub checks that this person may, and stores their name and words.
   When a newer version came in since, a yes through a chat only counts if it names the version.
2. **One set of actions.** The buttons, the connector, the browser button and the command line all call the same named
   actions in `worker/core/*`. No screen and no tool has its own rules.
3. **Profiles never mix.** Each profile (Knowitball, Harry) is its own database object. A key belongs to one profile.
4. **Never offered to a chat or a bot:** deleting for good, connecting accounts, seeing logins, people, keys. Putting something away is
   not deleting: everything is kept and it can be brought back, so a chat may do that with what it may change.
   Two things can go for good, by an owner and on the site only: a page's older versions (`doc.forget`) and a video's old names and dates (`video.forget`). The nightly
   copies still hold them: every day of the last month, and the first of every month.
   **One connector, one key each, and every key has a job** (`shared/jobs.ts`): Runs the posting (Grok), Makes videos (a creator bot), Brings game
   news (a game dev bot), Finds ideas and people, Only looks. A person's own Claude does everything a helper does. A bot is shown only the tools of its job. The game's bot and the one that
   looks around can change only what they brought themselves, and an idea only until somebody else has worked on it.
   **Cheap to talk to** (Harry, 25 Dec 2026: "is that bad for usage"): all tools together under 16,000 characters, "what's on today" under 6,000, a list
   is one line a video, a long answer is cut with a way to get the rest, and files never pass through a chat. `tests/connector.test.ts` holds these numbers.
5. **Tokens and app keys go in, never out.** Sealed before they are stored. No query returns them.
6. **"Latest video" means the newest APPROVED version**, never the newest file.
7. **Plain English everywhere.** Short sentences. Error messages say what happened and what to do.

## The parts

| Folder | What |
|---|---|
| `shared/` | Pure code used by the server and the screens: lists, times, word limits, checks, results maths, rulebooks |
| `worker/core/` | The rules. Pure and **synchronous** over a tiny `Db` interface, so it runs in tests with Node's SQLite |
| `worker/index.ts` | The front door: who is asking, then on to the right part. All addresses are listed there |
| `worker/directory.ts`, `core/book.ts` | One object for everyone: people, sign-ins, invites, profiles, who is in which, keys, Claude connections |
| `worker/space.ts` | One object per profile: its whole database, live updates, the clock that posts and reads numbers |
| `worker/engine/` | The async part: jobs, posting step by step, reading numbers, link previews, messages out, the nightly copy |
| `worker/connect/` | Joining accounts through each platform's own sign-in page, and messages platforms send us |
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
- Schema changes: the site is live (since 25 Dec 2026), so add a new entry at the END of `MIGRATIONS` in `worker/core/schema.ts` and never edit
  an old one. `tests/frozen.test.ts` holds a print of every step that went live, and stops you.

## Cloudflare's free plan (seen on 25 Dec 2026: the account is on it)
- **The front Worker gets 10 ms of processor time a request.** It only checks who you are and passes things on. Building long texts, reading lists and sums belong inside the profile's object (`Space`), which gets 30 seconds.
- **At most 50 calls to other services in one go.** One run of a job makes 40 at the most, then saves where it is and comes back (`{ again }`).
- **5,000,000 rows read and 100,000 written a day, over all profiles.** Going over stops the whole hub until midnight UTC. So: `Answers` (worker/core/areas.ts) keeps an answer until anything changes, a list never reads a table once per row, a question asked after every change looks at a handful of rows, and nothing asks "anything new?" on a timer when the live line can say so. The Plan with 143 videos read 1,271 rows the first time and 0 after that.
- The site's own files travel inside the server (`scripts/carry.mjs`), because the cloud machines can't use Cloudflare's separate file upload.

## Screens

**A page brings its first answers along** (`worker/page.ts`, `worker/core/first.ts`). The head of the page leaves at once and names the files this page needs, so the browser fetches them while the profile looks up the first answers; those follow inside the same page (`<script id="start">`, read by `web/src/lib/start.ts` before anything is drawn). The live line then says how old the page is and hears what changed since. Measured on Cloudflare, 25 Dec 2026: the plan's first visit went from 46 requests and 3.3 seconds to 11 requests and 1.4 to 1.8. If a lookup fails, the page is whole and asks for itself.

**Not on the site: who is busy with what.** Harry, 25 Dec 2026: "who's doing what isn't really needed, that's more of a slack communication, maybe just clear part of who's uploaded
what, who's responsibility what is." So lists show whose video it is and who sent what. A chat may say what it is working on: other chats read that, and one quiet line stands on that video's own page.

How to build one, the shared pieces and the look are in `BUILDING.md`.

## Media

Files live in the R2 bucket under `<space>/<fileId>/<name>`. The browser, a Claude or a platform only ever sees a signed
link that runs out (`/m/...?e=&s=`). Uploads go in parts through `/u/<ticket>`; a ticket is good for one file.

## Posting

`posts` (one per go) has `targets` (one per account). States: post `draft → approved → sending → done | part | failed`,
or `cancelled`. Target `waiting → preparing → ready → sending → checking → done | failed`, or `hand` (a person posts it).
The engine saves what it is about to do BEFORE it does it, so a crash can never post twice.

The yes covers one version, one time, one set of accounts, one set of words. A change by someone who may approve, on the site,
keeps it. A change by anyone or anything else sends the post back to "Needs a yes". More than 3 hours late: it stops and asks.

## Who may do what

| | Look | Notes | Work | Say yes | Run it |
|---|---|---|---|---|---|
| Runs it (owner) | yes | yes | yes | yes, if ticked | yes |
| Works on it (member) | yes | yes | yes | if ticked | no |
| Can look (viewer) | yes | yes | no | no | no |
| A Claude, bot or browser button | as its person, never more than "works on it" | | | only passed on, if its key says so: whose yes it is, in their own words | never |

## Secrets

`HUB_SECRET` is the one master secret, kept by Cloudflare. Logins are sealed for one account in one profile, app keys for one
name, media links and tickets are signed. Nothing that leaves the server contains a login, and no log line may.

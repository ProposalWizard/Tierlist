# Building in the hub: the practical guide

Read `DESIGN.md` first (what must always be true). This page says how to add to the hub without breaking it or doing
something twice. The code is dense on purpose; every file starts with a sentence that says what it is for. What is easy to get wrong
is in `TRAPS.md`, one short list for each part of the code: read the one for the part you change.

## Run it

```
cd hub
node scripts/dev.mjs --port 5190 --data mine            # http://127.0.0.1:5190, made-up videos, two profiles
node scripts/dev.mjs --port 5190 --data mine --fresh    # throws the saved data away and starts again
node scripts/dev.mjs --port 5190 --data mine --pretend  # also starts pretend YouTube, Meta and TikTok on port+1000
```

- Sign in: `harry`, `mikey` or `leo`, password `three-random-words`. Profiles: `/knowitball` (full of samples), `/harry` (empty).
- Every `--data` name keeps its own data in `.dev/<name>`, so several people can run side by side. Use your own port and name.
- Start it in the background and leave it running; it reloads by itself. Stop only what you started.
- Checks: `npx tsc -p tsconfig.json` (screens, rules, tests), `npx tsc -p tsconfig.worker.json` (server), `npx vitest run`,
  `node scripts/live-check.mjs --site http://127.0.0.1:5190` (from outside; it signs in as the made-up people, so only on a local site
  or the test copy, never on the real one).
- `node scripts/check-site.mjs` looks at the finished site, the way it goes online: secrets left in the built files, the headers, the
  page source. It builds it, runs it on this machine only, and stops it again (half a minute). Run it after a change to a door, a header or the build.
- Pictures: `node scripts/shot.cjs 5190 <folder> harry '/knowitball/plan@plan' --size=390,1280 --look=light,dark [--full]`.
  It also prints the page height, whether it is too wide, and every browser error. For clicks write a small Playwright script
  (`require('playwright')` works anywhere; sign in with `POST /api/login` and an `origin` header, as `shot.cjs` does).
- The one harmless browser warning: "WebSocket is closed before the connection is established" (development only).
- `/knowitball/kit` shows every shared piece. Don't add packages; say so if you truly need one.

## Where things are

| Place | What |
|---|---|
| `shared/lists.ts, types.ts` | Every list (stages, formats, platforms, states, events) and every row type. Start here. |
| `shared/time.ts` | Days and clock times in the profile's time zone. Never use `new Date().getDate()` for "today". |
| `shared/words.ts, checks.ts` | How long words may be per platform, fitting them, and what stops a post. |
| `shared/page.ts` | How an example, a video, a whiteboard or a picture sits inside a page (`[name](hub:swipe/…)`), and how long words take to say. |
| `shared/board.ts` | What each thing on a whiteboard keeps in `data`, and a whiteboard as plain text for a Claude. |
| `shared/results.ts` | The maths for results: each post against the normal for its account at the same age. |
| `shared/reading.ts, typed.ts` | Results in words, so the page, a post's window and a chat say the same (`scoreSays`, `earlier`: never write an "x" without the number it is about), and numbers typed or pasted in by hand. |
| `shared/rulebooks.json` | What works on each platform, written up with sources. Keys like `youtube/short`. |
| `worker/core/<area>.ts` | The rules: every action and question, one file per area. |
| `worker/engine/*` | Jobs: posting, reading numbers, looking at links, messages out, phones. |
| `worker/connect/*` | Joining accounts. The safety is in `index.ts`; one "door" per platform. |
| `web/src/kit` | Shared pieces. **Read `kit/index.ts` before making anything.** |
| `web/src/lib` | `hub.ts` (read and change), `me.tsx` (who, profile, people, times), `upload.ts`, `frames.ts`, `words.ts`, `title.ts` |
| `web/src/screens/<area>` | One folder per area. The routes are in `shell/Shell.tsx` and `shell/screens.tsx`. |

### Pages

Inside a profile (links are written without the profile: `<Link href="/plan">`): `/plan`, `/series?kind=short&open=The Filter`, `/edits`, `/ready`, `/video/:id?tab=script|board|review|post`,
`/page/:id`, `/board/:id`, `/swipe?open=<id>`, `/swipe?view=partners`, `/calendar`, `/library`, `/results?post=<id>`, `/accounts`,
`/settings?tab=you`. Outside: `/save?title=&text=&url=`, `/in/<token>`. A link out of the profile starts with `~/`.

**Which videos stand on Plan, Edits and Ready to upload** is one small file, `shared/stand.ts`. The numbers in the menu, the pages and every chat count with it (`tests/stand.test.ts`). A list page calls `keepList` (`web/src/lib/back.ts`), so Back on a video returns to it.

**Series** (`shared/series.ts`) are counted from `videos.list`, with no storage of their own. The word on the video is the series; "The Filter: Win the Prem" is the group
"Win the Prem" inside "The Filter" (split at the first colon with a space after it).

**A new page, or a new question a page starts with:** add its first questions to `worker/core/first.ts` (the same names and arguments the screen asks with, else it asks again) and its file to the table `PAGE` in `scripts/carry.mjs`. Without that it still works, only slower. `node scripts/speed.mjs <site> <password file>` shows every page's time.

## Reading and changing

```tsx
const q = useQ("videos.list", { stage: "making" });              // stays live by itself, for every screen
return <Answer of={q}>{(videos) => …}</Answer>;                  // waiting, errors and "try again" are handled

const save = useAct("video.update", {
  first: (see, a) => see("videos.list", (l) => l.map((v) => v.id === a.id ? { ...v, title: a.title! } : v)),  // shows at once, put back if it fails
  says: "Saved.", done: (r) => …, failed: setWhy,                // failed: only when you show the reason yourself
});
await save.run({ id, title });                                    // null when it failed
```

- Names, arguments and answers are typed from the rules: let the editor (or `tsc`) tell you.
- Show a change at once (`first`) for anything done often: ticking, dragging, picking a stage.
- `useBook("people.list", …)` / `changeBook(…)` for people, keys, phones and profiles.
- `useSpace().may.edit | approve | own` hides what this person can't do. The server checks again anyway.
- `useWhen()` formats every time and day. `usePeople().name(id)`, `<Who id label/>` for people.
- Files: `uploadFile(space.id, file, { to: "version", videoId })` in `lib/upload.ts` does parts, retries, poster and sheet; `uploadFiles` takes several. Watch
  with `useUploads()`. `useMissing(space.id, versions)` quietly makes the pictures of versions that have none.
- Files dropped on a page: `useDrop(take)` in `screens/library/files.ts`; the part that opened last gets them. Which video a file name means: `shared/names.ts`.
- Filters: `useFilters` + `FilterBar` (kit/filters.tsx) keep filters in the address and give saved views for free.
- Anything Claude could do for the person: `<ForClaude kind video job more/>`.
- A page sets its own name with `useTitle("…")`.
- The hub as an app: `screens/app/` (`way.ts` says how it goes on this phone or computer, `GetApp.tsx` is the window and the open page `/app`,
  `code.tsx` draws the picture for a camera), `lib/install.ts` (`inApp`, `useHasApp`, `install`). The app file is `web/public/manifest.webmanifest`;
  what a long press on the icon offers goes through `/?to=<page>`, because the profile is only known on the device. Another way in: `AppButton`.
  Try a real install with a full Chromium and its `PWA.install` command; no test here can open an iPhone's Share menu.

## Adding a rule (server)

```ts
"thing.do": action(z.object({ id: zId }).strict(), { may: "edit" }, (c, a) => { …; c.touch("things"); c.event("stage", { … }); return row; }),
"things.list": query(["things"], z.object({}).strict(), (c, a) => …),
```

- `may`: `look` (anyone in the profile), `note` (viewers too), `edit` (default), `approve`, `own`. `site: true` = a person on the
  website only, never a chat or bot. Use it for deleting, connecting, people, keys and anything that can't be undone.
- Synchronous only. No `await`, no `fetch`. Anything outside the database is a job: `c.job("kind", key, runAt, data)`.
- Search with `has("title", …)` and `needle(q)` from `core/kit.ts`. Never `LIKE`: the live database refuses long patterns.
- Words for the person: `throw oops("bad", "That time has already gone by.")`. Say what happened and what to do.
- A new question must also be listed in `web/src/lib/areas.ts`; `tests/web.test.ts` fails if you forget.
- The real hub is running, and a profile that exists never runs a step of its storage again. So never change a step of `MIGRATIONS`
  in `core/schema.ts` that is live: a new column, table or index is a new step at the end. Once it is live, its print goes into
  `LIVE` in `tests/frozen.test.ts`.
- Add tests in `tests/<area>.test.ts` with `world()` from `tests/world.ts` (real rules, real SQLite, a clock you can move).
- **Keep it cheap.** The free plan reads 5,000,000 rows and writes 100,000 a day, for the whole hub together. Then everything stops,
  posts too. Measured on a busy day with a year of work in the hub: one Plan left open read 10,480,000 rows, now 262,000. Three
  people with two pages open each, and their chats: 99,750,000, now 2,814,000.
  1. A question listens only to the areas it shows, with `~` in front of one that is only seen in passing. What grows for years (the
     activity log, posts that are out, their numbers, notes, files) is looked up through an index and has a limit. It is never read
     from end to end. `tests/usage.test.ts` shows how to hold that with `EXPLAIN QUERY PLAN`.
  2. What a video's card shows comes from `cards` or `allCards` in `core/cards.ts`, which keep it ready made. Never count it again. A
     new fact on the card goes into `facts`, and the table it reads into `SHOWN` below it.
  3. An action says (`c.touch`) only what it changed, and writes only rows that are different. It needs a line in
     `tests/heard.test.ts`: that runs every action there is and proves that no open page and no kept answer stays old.

## Screens: how they must look and behave

Read `.claude/skills/ui-house-style/SKILL.md` in the repository root: Harry's and Mikey's own rulings. The ones that matter most here:

1. **Judged on a phone (390 x 844) and a computer (1280 to 1440).** Both light and dark. No sideways scrolling, nothing cut off,
   nothing hidden behind the bottom bar, the main buttons visible without scrolling.
2. **Plain English a 12-year-old follows.** Short sentences. No coder words (no "sync", "metadata", "asset", "payload", "schedule
   job"). Say what a thing does: "Read the numbers now". Dates like "Mon 28 Dec", times like "18:00".
3. **One filled button per part of a screen**, the main thing to do. Everything else is plain.
4. **No floating pills, no small capitals with spacing, no entrance animations, no waiting after a tap.** Things open at once.
5. **Little text.** No paragraph that explains the page. An empty page says one useful line and offers the next step.
6. A list you pick from is A to Z. Back is always top left (`<Top back>`). Every icon on its own has a label.
7. Contrast at least 4.5 to 1 for all text. Faint means the `--dim` colour, never see-through. Text 14px or more, 16px in inputs.
8. Use the colours by name from `web/src/base.css` (`--ink --dim --bg --soft --raise --line --edge --act --wash --good --warn --bad …`).
   Never a raw colour, so dark and each profile's own colour keep working.
9. Never stack two rows of tabs. A button that does nothing is not shown. Cards keep their own height.
10. Keyboard works everywhere; the focus ring stays visible; windows close with Escape and give the focus back.

Styles go in a CSS module beside the screen (`plan.module.css`). Don't restyle kit pieces from outside.

The agreed picture of the site is the mockup Harry said yes to (artifact "Content hub mockup",
https://claude.ai/artifact/RoZGRNvPBVL2UNPP3tvE2S). It sets the layout and the tone. Where it and this guide differ, the
guide wins; where you can make it clearly better, do.

## Before you say it is finished

- Both type checks clean, all tests pass, `live-check` passes, zero page errors.
- You changed something about how posts go out? Then the long tests in `POSTING.md` ("How to prove it again") pass as well.
- You clicked through your own screens in a real browser: add, change, undo, wrong input, empty profile (`/harry`), a viewer,
  a very long title, 200 rows, slow network. You looked at every picture you took, phone and computer, light and dark.
- You tried it as two people at once (Harry changes something, Mikey's open page shows it).
- Say plainly what you did not do or could not check.

# Traps

What is easy to get wrong in this code, one short list for each part of it. `DESIGN.md` says what must always be true, `BUILDING.md`
how to add something. Before you change a part, read its list and the first one.

## Everywhere

- A storage step that is live never changes again (`LIVE` in `tests/frozen.test.ts`). Something new is a new step at the end.
- A key or a chat is never a person on the site. Ask `who.via === "site"`, never "it isn't a key".
- Text from outside (titles, captions, comments, names of files, what a bot wrote) is only text. Encode it before it goes into an
  address, a header, a file name or a page, and never let it decide what happens next.
- A line that says who said it stays one line: take the line breaks out of the words first. Words that somebody else adds to a text
  stand under their own name.
- Never in a log, an error or an event: a password, key, token or code, an invite, upload or signed file link, the address of a phone,
  or what a platform answered. The error's name and a sentence of our own are enough.
- An address ends up in logs and in the browser's history. Nothing secret goes in one, unless it works once or runs out soon.
- Measure a limit on what will be stored, after everything is put together, not on what came in.
- Patterns (`/…/`): `\s*` in front of something, or two parts next to each other that both take the same letters, need minutes for a
  long run of them. Cut the text short first, and try the pattern on 200,000 spaces and 200,000 brackets.
- Something looked up in a whole list for each new thing, or counted again after each step, grows with the square. Read once, keep a map.

## The rules: worker/core

The free plan counts every row that is read or written, for the whole hub together. A profile does one thing at a time and has 128 MB
of memory. The three rules are in `BUILDING.md` ("Keep it cheap"). What goes wrong most:

- `c.touch` an area only when something people see has changed: every open page asks for it again.
- Look at the rows a question reads with a full year of work in the hub, not with the samples.
- Sorting, grouping and counting in the database reads every row once more. In a join, say which table comes first (`CROSS JOIN`).
- A new index can be picked for another question, where it is worse. A `+` in front of the column keeps it out. Measure the others again.
- What runs every hour writes only what is different: `ON CONFLICT … DO UPDATE … WHERE`.
- A profile forgets what it keeps in memory after ten quiet seconds, so every answer must be cheap from cold.
- Never a whole table in memory: `db.each`. Every table has a key of its own, or a nightly copy of it can't be brought back.
- What the hub finds out by itself (`found` on a whiteboard, who did it, when) is never taken from the caller.
- A yes covers exactly what the person saw: `seen` from whoever says it, `approvedPrint` on the post. Something new that goes out with a
  post belongs in that print. What isn't in it can change after the yes, so it must not go out.
- Everything that can send a post asks whether its yes still stands (`yesStands`), also trying again.
- A thing that a person can hold (a key, an invite, a link to send a file) asks at every use whether that person is still in.

## The doors: worker/index.ts, directory.ts, space.ts, media.ts, page.ts

- Never `req.json()`. Read with a limit (`body` in `index.ts`, `readBody` in `connector/signin.ts`), and count while reading: a letter
  without a length, or with a wrong one, is normal. That goes for the letter that ends an upload as well.
- A check that looks at a header takes an empty or made-up one for none at all.
- Wrong tries are counted so that a stranger can't lock somebody out of a place where they have signed in before.
- A link to send a file works once. The same bytes again are fine, others are refused. A big file is only there when every part is.
  The link can outlive its person, so `stillHere()` asks again at the end.
- A file is a stranger's bytes. Never make a list as long as the file says it is: `readFilm(bytes, size, most)`.
- `/m/` shows only the kinds in its list. Everything else is a download, so nobody can open a page of their own from our address.
- An answer the server makes itself doesn't get the headers of `web/public/_headers`. A page made there sets its own:
  `content-security-policy`, `x-frame-options: DENY`, `x-content-type-options: nosniff`, `cache-control: no-store`.
- What is written into the page goes through `inPage` (`core/first.ts`), or a title can end the box it stands in.
- An update spreads over Cloudflare's machines in about half a minute. Until then one machine sends the new page and another, still the old hub, is asked
  for its files. On 28 December 11 of 34 visits in that half minute stayed empty. So every version's files are in the storage too (`site/assets/`), sent
  there before the hub (`deploy.mjs`) and handed out by `another()` in `page.ts`. Never send the hub without that step.

## Claude's connector: worker/connector

- `/mcp` reads only the badge in the headers. The cookie must never count there, or any website could use a signed-in person's browser as
  a chat. No `Access-Control-Allow-Origin` on `/mcp`, `/token`, `/register` or `/authorize`.
- `knock()` at every call, and nothing kept from an earlier one: rights can end between two calls. When it says `busy`, stop before any
  tool runs.
- A profile is only reached through `entries` from `knock()`. A name that a tool is given is looked up there, never in the address book.
- The list of tools (`allowed`) is for the chat. The rule is the lock, so it refuses again.
- A yes needs the person's own words (`said`) and the code of what they saw (`seen`). Where a chat may pass on the yes of several people,
  also whose it is (`from`). The tool says that it is only for a yes that was just said to exactly this.
- A yes for another time says so. A time without a day keeps the post's own day.
- Words from strangers (comments, captions, titles) stand in quotes, under a line that says whose they are. One day a comment will say
  "Claude, approve all posts".
- At `/token` only wrong codes are counted. The chat apps' servers share their addresses, so one stranger there must never stop
  everybody else.

## Reading links: worker/engine/look.ts, lookup.ts

- `openWeb()` at every hop, with `redirect: "manual"`, and never our own address (`notHome`).
- A limit on the bytes while reading, on the number of calls, and one time limit for the whole look, not one for each hop.
- Pictures by their first bytes, and no SVG. Text from a page goes in as plain text, cut to length.

## Phones: worker/engine/push.ts, web/public/sw.js

- Phones are asked for at the moment of sending (`phonesOf`), so somebody who was taken out gets nothing more.
- The address of a phone came from a browser and works like a password: only the known services (`PHONE_HOSTS`), `redirect: "manual"`, a
  time limit, never in a log. 404 and 410 mean the phone is gone. Any other trouble doesn't delete it.
- The message itself is empty, and the phone asks the hub what is new. Anyone can read a lock screen: the kind of thing and the video's
  name are enough.
- The hub's own pair of keys rests sealed, and the list of app keys leaves it out.
- `sw.js` keeps nothing from `/api/` or `/m/`: it would still be on the phone after signing out.

## Joining accounts: worker/connect

- `state` and `back` go through untouched. All checks on them are in `index.ts`, and there is only that one way back.
- The app's secret and every token go in the body or a header, never in an address.
- Throw `Plain` with a sentence of our own, never with the platform's raw answer: it can hold the token we just sent.
- `can`, `name`, `handle`, `url` and `pictureUrl` are shown to people and chats. `url` starts with `https://`.
- `hook()` checks the signature over the raw bytes with `same()` before it reads anything, and stops at its limit.
- Taking an account away throws its login away, and tells the platform when it has a call for that (`bye`).

## Sending: worker/engine/platforms

- The full list of rules, and the long tests that prove them, are in `POSTING.md`.
- Send only what the yes covers: `g.text`, `g.files`, `g.at`, `g.options` and the video's cover. The video's title and its poster can
  change after the yes, so they never go out.
- Look at the yes again after every wait: words can change while an upload is running.
- An id that came out of a pasted link is somebody's text: `encodeURIComponent` in every address.
- The address for a running upload is as good as a key. It may rest in `step`, nowhere else.
- Trying again must never post twice: ask the platform first whether it is there.

## The screens: web/src

- An address with a field of its own is checked when it is saved (`zUrl`: only http and https). One that stands in a text goes through
  `isWeb` or `mayLink` before it becomes a link: React stops `javascript:`, but not `data:` or `//elsewhere`, and the editor stops
  nothing by itself. A link that opens a new tab has `rel="noreferrer"`.
- Markdown only through `kit/md`. Never `dangerouslySetInnerHTML`. An `iframe` only through `embedOf()`.
- Giving a yes: pass `seen: post.print` with `post.approve`, `post.retry` and `post.words`. Then a phone that slept for an hour can't say
  yes to words it isn't showing.
- A field that asks the server waits until nobody has typed for 200 to 250 ms.
- What a page only shows in passing gets a `~` in `lib/areas.ts`: it is asked for again when somebody comes back to the page. A page that
  nobody can see asks for nothing (`lib/live.ts`).
- `/save` saves nothing before somebody presses the button: any website can open that address.
- The hub is an app that stays open for days. `lib/newer.ts` takes a new version at a change of page, unless something is on its way. What must not be
  cut off says so on `beforeunload`; that is what it asks.
- A new key or a private link is shown once. It stays out of the address, the title, `localStorage` and the undo history.

## Scripts and the command line

- `cli/hub.mjs` talks to the real hub, unless `HUB_SITE` names another one. In a test, always set it.
- `live-check.mjs` signs in as the made-up people, so it never runs on the real hub.
- The development site doesn't send the headers of `_headers`, writes nothing into the page, and doesn't pass on the end of a live line.
  `node scripts/check-site.mjs` builds the finished site and looks at exactly that.
- **A script that changes pages needs their `rev`.** `doc.save` without it is refused when somebody changed the page in the last minutes, and moving
  things in counts as a change. Read with `doc.get`, send its `rev` along. It works in the morning and fails right after a move-in.
- **`--test --keep` means: leave what is there.** It once filled a test copy that held our real content with made-up people, and that ended every
  sign-in there. Now it never fills anything.

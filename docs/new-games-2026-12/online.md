# One online kit for every game

25 December 2026. Research and design only. Nothing in the project was changed, and nothing was signed up for.

## The one-page version

**The answer.** Build one online kit, once. Every game plugs into it with the same few calls. It has three parts:

1. **The record book.** Supabase, which we already have. It keeps names, results, clubs and money.
2. **The referee.** Cloudflare, where we already have an account. Each live game gets one small room. The room sleeps when nobody moves, so it costs almost nothing.
3. **One small file in the page.** Every game talks to this file. No game invents its own way to go online again.

Vercel only shows the pages. In the kit, no move, result or message goes through it. Its free allowance is what ran out on 17 December.

**What it costs a month** (US dollars, before VAT. My sums, from the vendors' own price lists.)

| Players a day | 1,000 | 10,000 | 100,000 |
|---|---|---|---|
| Real numbers in the daily games | $0 | $0 | $25 |
| Everything at once: daily, turns, live, raids | $0 (free plans, tight) or $50 (paid plans) | about $51 | about $270 to $410 |

**What we build, in order**

| Step | What players get | Size | What you decide |
|---|---|---|---|
| 0 | The site stays up on a busy day | Small | Pay Vercel $20 a month, or stay free with no adverts, sales or sponsors |
| 1 | "23% said him" and "better than 83%" in both daily games | Small | Yes to keeping nameless answers for 7 days |
| 2 | One name and badge in every game, and a table of your mates | Small | Made-up names only, or typed names that one of you approves |
| 3 | Tic-tac-toe against a mate, then the drafts move over | Medium | Yes to switching on Cloudflare's rooms (free to start) |
| 4 | Trick-shot leaderboards and ghosts | Small to medium | Nothing to pay. The game must be built the repeatable way from day one |
| 5 | Gaffers, live, one against one | Medium to large | $5 a month to Cloudflare. Everyone's cards at the same level online |
| 6 | Club builder: raid a club while its owner is away | Large | $25 a month to Supabase. Never sell random packs |
| 7 | Clubs of players, wars, seasons | Large | Wait for the new children's rules, due by May 2027 |

**Four things to know**

1. **Vercel's free plan is for non-commercial use only.** I found no adverts or sales running today. Before the first one, we need the $20 plan.
2. **Children will play.** So: made-up names, set phrases, no typed chat, no private messages. Phrases between strangers stay off until the 2027 rules are out.
3. **An iPhone forgets.** Safari deletes a site's saved things after 7 days of use without a visit. A guest can lose his streak or his Gaffers album. From step 2, "Save my card" keeps them.
4. **Our online drafts have faults today.** Two picks at the same moment can wipe each other. One idle player can hold a room for up to 24 hours. Without a username, the start of an email is shown to other players.

**What I do not know.** Whether the site is still paused right now. Which pages used up Vercel's time. How the live match feels on real phones: I tested it on this computer only.

*Where this page comes from: the faults and what is saved on the phone are read in our code. Prices, limits and rules are read on the vendors' and the government's own pages. The sums and the advice are mine. The technical part marks each one.*

---

# The technical part

**How each statement is marked**

- **[code]** I read it in our code or notes. The file is named.
- **[page]** I read it on the vendor's or the official page. The link is there.
- **[summary]** The official site blocked me, so I read it only through a search summary of that page.
- **[measured]** I ran it on this computer.
- **[mine]** My own reasoning or estimate.

All pages were read on 25 December 2026. Parts 3, 4, 5.2 and 6 are my design, so a line there with no mark is **[mine]**.

---

## 1. What we have today

### 1.1 The state of the hosting

- Vercel's free plan stopped the site on 17 December: 4 h 3 s of processor time used, out of 4 h in 30 days. Which pages used it was not measured. [code: FACT-DAT-018]
- Timed jobs on that plan run once a day only, so frequent jobs run from Supabase. [code: FACT-DAT-013]
- On 23 October the database was 382 MB of 500 MB. One football table (`sofifa_players`) was 312 MB of that. There were 121 sign-ups. [code: `docs/handoffs/2026-10-23-supabase-connected.md:33-36`]
- **The daily games are not free of Vercel yet.** `middleware.ts:146-155` skips pictures and the `star/`, `sfx/` and `models/` folders. It does not skip the daily games' pages, their `.txt` files or their fonts. Each of those requests runs a login check (`lib/supabase/middleware.ts:17-57`). [code]
- A nightly job already copies 31 important tables to Cloudflare storage. A new table is only copied if it is added to the list. [code: `lib/backup/plan.ts:31-67`]

### 1.2 Every online piece, how it works, and what is weak

Only four places open a live link: the draft lobby, the American draft, the challenge draft and the Team room. All four listen to database changes. This whole table is [code].

| Piece | How it works | What is weak |
|---|---|---|
| **Draft rooms** `app/api/draft/rooms/**`, `components/draft/MultiplayerLobby.tsx` | A room row and one row per player. Every change makes every phone ask Vercel for the whole room again (`:226-230`). A safety check runs every 2 s when the link is down and every 10 s when it is up (`:233-252`) | This was "the site's biggest use of server time" (`:235`). There is no way to remove an idle player, and "ready" needs everyone (`:359`), so one person can hold a room until it expires after 24 h (`draft_rooms.sql:10`). Anyone can read every room (`draft_rooms.sql:35,40`; `rooms/[code]/route.ts:57-62` has no sign-in check) |
| **American draft** `rooms/[code]/american/**` | The whole draft sits in one database cell. Phones re-read it every 2 s (`AmericanDraftPhase.tsx:183-187`) because the live link "drops events often enough" (`:173-176`) | **Two picks at once can wipe each other**: it reads the cell (`pick/route.ts:70-79`) and later writes the whole cell back with no check that it changed (`:204-207`, `:258-261`, `:355-358`). `start/route.ts:89-91` does it right, with a check |
| **Challenge draft** `app/draft-challenge-dev/**` | Same shape | The same fault (`draft-challenge/rooms/[code]/pick/route.ts:42-46`, `:169-175`). Each phone calls Vercel every 2 s, even with the tab hidden (`ChallengeRoomClient.tsx:95`): 1,800 calls an hour for each player |
| **Older American rooms** `app/api/draft/american/**` | An earlier version, still there | The same fault (`[code]/pick/route.ts:86-92`, `:198-201`), and no turn timer |
| **Daily Draft** `app/api/draft/daily/route.ts` | "Top 12%" worked out from all of today's runs | Reads all of today's runs on every call (`:13-22`), on Vercel. The phone's claimed score is believed. A signed-in player can write his own runs straight into the table (`draft_runs.sql:30-32`) |
| **Draft history** `app/api/draft/history/route.ts` | Saves a finished season | The phone's claim is stored as it is. Only a repeat is stopped (`:127-130`) |
| **Tic-tac-toe** | One player a day, or two on one phone (`TicTacToeGame.tsx:291`). No online play | The page asks the server for the puzzle, answers included, on every visit (`daily/page.tsx:12`, `[id]/page.tsx:26-36`). The score is claimed by the phone and only capped (`score/route.ts:97`) |
| **Team room** `lib/teamRoom/store.ts` | The cleanest one: one link per tab (`:408-432`), and a catch-up once a minute only when the link is down (`:435`) | Built for three people. Fine as it is |
| **Fans FC** `fans_fc.sql`, `lib/fansFc` | Not multiplayer. Names wait for a person to approve them | Not switched on (the SQL says PENDING) |
| **Gaffers** `lib/gaffers/sim.ts` | 20 steps a second. "The same seed and the same orders always give the same match on every device" (`:4-9`) | No online play yet. See 3.5 for what must change |
| **Save guard** `lib/star/saveGuard.ts` | Compares a career save with the last trusted one | Limits cheating. Does not prove a save is honest |

**A privacy fault to fix whatever we choose.** A player with no username is shown to others by the start of his email address. It is in three files: `app/api/draft/rooms/[code]/join/route.ts:52`, `app/api/draft/rooms/route.ts:58`, `app/api/draft-challenge/rooms/route.ts:67`. [code]

### 1.3 Good parts to keep

- `star_wallet.sql`: a list of every gem in and out, and a unique code on each entry so nothing counts twice (`:23-31`, `:89-95`). Use this shape for all money. [code]
- `lib/rateLimit` and `rate_limits.sql`: "slow down" checks that never block a player because of their own fault. [code]
- `rooms/[code]/simulate/route.ts:55-62`: only one request can start a season. [code]
- `american/pick/route.ts:104-117`: the server's clock decides when a turn has run out, never the phone's. [code]
- `lib/draft/daily.ts:92-97`: a percentage is hidden when fewer than 5 people played. [code]
- `lib/fansFc/names.ts`: the project's best check for rude names. [code]
- `lib/onionBag/link.ts:1-4`: a challenge link that carries the answers itself "so it needs no server". [code]
- `lib/guest/config.ts`: guest accounts for Road to the Golden Ball, built and switched off. The kit does not need them, and works beside them. [code]

---

## 2. The options

### 2.1 In one table

The limits in it come from 2.2. The verdicts are [mine].

| Option | Good for | Not good for | Verdict |
|---|---|---|---|
| **Supabase database** | Everything that lasts | Fast live messages | **Use it.** We have it |
| **Supabase Realtime** | Small numbers of people watching something change | It passes messages on but cannot be a referee. The free plan stops at 200 people at once | Keep for the Team room only |
| **Supabase Edge Functions** | Checking a raid | Holding a room: they stop after 150 s on the free plan and 400 s on paid | Spare choice for raids |
| **Cloudflare Workers + Durable Objects** | One room per game. The room can be the referee, and sleeps for free | A new place to look after | **Use it** |
| **PartyKit / PartyServer** | The same Cloudflare rooms with friendlier wrapping | Nothing extra that we need | Optional helper |
| **Colyseus** | Live games, made for it | A server that runs all day, and someone to watch it | Second choice |
| **Ably, Pusher** | Passing messages | No referee. Price grows with people or messages | No |
| **Liveblocks** | Shared documents and cursors | Matches. Priced by the minute | No |
| **Phone to phone (WebRTC)** | Almost free | Strangers see each other's internet address. No referee | No, because children play |
| **Nakama** | Has friends, clubs, chat, boards and matches ready made | From $600 a month hosted, or we run our own servers | Too big for now |
| **Vercel's new live links** | Quick demos | Uses the same time that ran out. Closes after 300 s. Two players may land on different machines | No |

### 2.2 Limits and prices, from each vendor's own page

**Vercel**

- Free plan, each month: 100 GB sent, 1,000,000 page requests, 1,000,000 function calls, 4 hours of processor time. [page: [Hobby plan](https://vercel.com/docs/plans/hobby)]
- "If Vercel paused your Hobby team, it won't resume automatically when that period ends." Visitors see an error. [page: [Functions pricing](https://vercel.com/docs/functions/usage-and-pricing)]
- Paid plan: $20 a month with one person who can publish, and $20 of use included. [page: [Pricing](https://vercel.com/pricing)] Each extra person who publishes is $20 more, and a setting can add people by itself when they push code. Three of you push, so it could be $60. Check that setting first. [page: [Paid plan](https://vercel.com/docs/plans/pro-plan)] Page requests: 1 million included, then $20 for 10 million, $100 for 50 million, $300 for 150 million. [page: [Flat rate](https://vercel.com/docs/pricing/flat-rate-cdn)] A spending limit can pause the site instead of running up a bill. [page: [Spend management](https://vercel.com/docs/spend-management)]
- Functions can now hold live links, but close at the function's time limit, and "clients in the same room can connect to different Vercel Function instances". [page: [WebSockets](https://vercel.com/docs/functions/websockets)] The limit is 300 s on the free plan. [page: [Limits](https://vercel.com/docs/functions/limitations)]

**Supabase**

- Free: 500 MB database, 5 GB sent, 50,000 monthly users, 200 people linked at once, 2 million live messages, 500,000 Edge Function calls. Calls to the database are not counted. No automatic backups. [page: [Pricing](https://supabase.com/pricing)]
- Paid, from $25: 8 GB, 250 GB sent then $0.09 a GB, 100,000 monthly users then $0.00325 each, 500 linked at once then $10 per 1,000, 5 million live messages then $2.50 per million, 7 days of backups. [page: [Pricing](https://supabase.com/pricing)]
- Live links: 100 messages a second and messages up to 256 KB on Free; 2,500 a second, 3,000 KB and 10,000 people at once on paid. [page: [Realtime limits](https://supabase.com/docs/guides/realtime/limits)] One message to one other person counts as two. [page: [Counting](https://supabase.com/docs/guides/platform/manage-your-usage/realtime-messages)]
- Edge Functions: 2 s of processor time each. They run for 150 s at most on Free and 400 s on paid. [page: [Limits](https://supabase.com/docs/guides/functions/limits)]
- **Going over 500 MB can stop everything, not one game.** The limit is on the average size over the month, for the whole account, and requests then fail. The free disk is 2 GB, and a burst of heavy writing can fill it "even when your database size is small". [page: [Database size](https://supabase.com/docs/guides/platform/database-size)]

**Cloudflare**

- Rooms (Durable Objects), free each day: 100,000 requests, 13,000 GB-seconds, 100,000 rows written. Paid: $5 a month, then $0.15 per million requests, $12.50 per million GB-seconds, $1 per million rows written. Twenty incoming messages count as one request, and outgoing messages are free. [page: [Pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)] One room takes about 1,000 requests a second, and there is no limit on the number of rooms. [page: [Limits](https://developers.cloudflare.com/durable-objects/platform/limits/)]
- Rooms that are "idle and eligible for hibernation are not billed for duration, even before the runtime has hibernated them". [page: same]
- **Over the free limit for rows, no room can start for the rest of the day**, in any game: objects "cannot start until the limits reset", at midnight UTC. On the paid plan a spending limit can be set. [page: same] So pay the $5 as soon as two games use rooms. [mine]
- Workers: 100,000 requests a day free. $5 a month includes 10 million. [page: [Pricing](https://developers.cloudflare.com/workers/platform/pricing/)]
- Plain files are "free and unlimited", on free and paid plans. [page: [Static files](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), [Pages](https://developers.cloudflare.com/pages/functions/pricing/)]
- **We do not have to move our domain.** Cloudflare Pages accepts an address like `play.` plus our domain, with one line added where the domain is kept now (Hostinger). [page: [Custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)] A Pages site can also reach the rooms, which are published as their own Worker. [page: [Bindings](https://developers.cloudflare.com/pages/functions/bindings/)] Cloudflare suggests Workers for new sites [page: [Pages](https://developers.cloudflare.com/pages/)], but a Worker needs the whole domain on Cloudflare. [page: [Workers domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)]
- File storage (R2): 10 GB free. [page: [R2 pricing](https://developers.cloudflare.com/r2/pricing/)]
- Robot check (Turnstile): free. [page: [Plans](https://developers.cloudflare.com/turnstile/plans/)]
- **One thing to test first.** The rooms page gives each message 30 s of processor time. The same page also says rooms "have the same per invocation CPU limits as any Workers do". [page: [Room limits](https://developers.cloudflare.com/durable-objects/platform/limits/)] For Workers that is 10 ms on the free plan. [page: [Worker limits](https://developers.cloudflare.com/workers/platform/limits/)] Our longest job takes about 11 ms.

**The others**

- PartyServer: free to use, and "Powered by Durable Objects". So it has Cloudflare's limits and prices. [page: [GitHub](https://github.com/cloudflare/partykit)]
- Colyseus: free to run on our own server. Hosted from $15 a month per location, with no player limit. It does not publish how many players each size holds. [page: [Pricing](https://colyseus.io/pricing/)]
- Ably: by monthly users. 5,000 for $155, 50,000 for $1,380, then $0.05 each. [page: [Pricing](https://ably.com/pricing)] Free: 500 people at once and 500 messages a second. Paid: 100,000 at once. [page: [Limits](https://ably.com/docs/platform/pricing/limits)]
- Pusher: free for 100 people at once and 200,000 messages a day. $49 for 500 and 1 million, up to $1,199 for 30,000 and 90 million. [page: [Pricing](https://pusher.com/channels/pricing/)]
- Liveblocks: $0.002 per collaboration minute. Its $30 plan allows 1,000 rooms a month, so one room for each match does not fit. [page: [Pricing](https://liveblocks.io/pricing)]
- Nakama: free to run ourselves. [page: [GitHub](https://github.com/heroiclabs/nakama)] Hosted, the smallest setting on its calculator comes to $600 a month, with no limit on players. [page: [Pricing](https://heroiclabs.com/pricing/)]
- Phone to phone: the addresses shared "usually consist of an endpoint's private physical or virtual addresses and its public Internet addresses". [page: [RFC 8828](https://www.rfc-editor.org/rfc/rfc8828)] When two phones cannot reach each other, a relay is needed: 1,000 GB free, then $0.05 a GB. [page: [Cloudflare relay](https://developers.cloudflare.com/realtime/turn/faq/)]

### 2.3 The sums

**What I assumed** [mine]

- A month is 30 days. Monthly players are 4 times daily players.
- (a) Daily results: each player finishes 2 daily games. Each game makes 2 calls of about 2 KB: one to send the result, one later look. A stored result is about 160 bytes.
- (b) Turn-based: as many games a day as daily players, 30 moves each.
- (c) Live: each player plays 3 matches a day, so 1.5 matches per player. 3.5 minutes, about 72 orders. That is 10 orders a minute each, which matches Gaffers' own robots: 10.3. [measured]
- (d) Raids: 5 a day each.
- The busiest minute is 5 times the average.
- One person publishes on Vercel. Three would add $40.

**What one game uses on Cloudflare** [mine, from the vendor's counting rules]

| | Worker requests | Room requests | Rows written | Room time |
|---|---|---|---|---|
| A turn-based game, 30 moves | 4 | 7 | 65 (35 with fewer timers) | 0.1 GB-s |
| A live match | 5 | 13.6 | 12 | 0.128 GB-s |
| A raid | 2 | 0 | 0 | 20 ms of processor |

**Worked at 10,000 players a day** [mine]

- (a) 10,000 x 2 games x 2 calls x 30 = 1.2 million calls. x 2 KB = 2.4 GB of Supabase's free 5 GB. Kept for 7 days: 20,000 a day x 7 x 160 bytes = 22 MB.
- (b) 300,000 games. Room requests: 2.1 million, less 1 million, billed as 2 million x $0.15 = $0.30. Plus $5 = **$5.30**. Supabase Realtime: 30 moves x 3 (one sent, two received) plus joins = about 100 messages a game. 30 million, less 5 million, x $2.50 = $62.50. Plus $25 = $87.50.
- (c) 450,000 matches. Room requests: 6.1 million, less 1 million, billed as 6 million x $0.15 = $0.90. Plus $5 = **$5.90**. Supabase Realtime: 72 orders x 3, plus the rest = about 250 messages. 112.5 million, less 5 million, x $2.50 = $270. Plus $25 = $295.
- (d) 1.5 million raids x 2 calls = 3 million. Inside Cloudflare's **$5**. Supabase Edge Functions: 3 million, less 2 million, x $2 = $2. Plus $25 = $27.

**Worked at 100,000 players a day, live matches** [mine]. 100,000 x 1.5 x 30 = 4.5 million matches. Worker requests: 22.5 million, less 10 million included, x $0.30 = $3.75. Room requests: 61.2 million, less 1 million, x $0.15 = $9.15. Room time: 576,000 GB-s, less 400,000, billed as 1 million = $12.50. Rows: 54 million, less 50 million, x $1 = $4. Processor time: $0.30. Plus $5. Total **$34.70**.

**Each job on each option, dollars a month** [mine]

| Job | Option | 1,000 a day | 10,000 | 100,000 |
|---|---|---|---|---|
| (a) Daily results | **Supabase, straight from the page** | $0 | $0 | $25 |
| | Cloudflare | $0 | $0 | about $6 |
| | Ably | $155 | $1,380 | about $18,900 |
| (b) Turn-based | **Cloudflare rooms** | $0 | $5.30 | $64 to $154 |
| | Supabase Realtime, about 100 messages a game | $25 | $87.50 | about $800 |
| | Pusher | $0 | $49 | $299 |
| (c) Live 1v1 | **Cloudflare rooms, asleep between orders** | $0 | $5.90 | $35 |
| | Cloudflare rooms with a clock that never stops | $17.50 | $156 | about $1,535 |
| | Supabase Realtime, about 250 messages a match, no referee | $42.50 | $295 | $2,865 |
| | Pusher, no referee | $49 | $99 | $699 |
| | Liveblocks, if each player's minutes count | $630 | $6,300 | $63,000 |
| | Colyseus, hosted | from $15 | not published | not published |
| (d) Raids | **Cloudflare Worker as referee** | $0 to $5 | $5 | $16, plus a bigger database ($64 to $114) |
| | Supabase Edge Functions | $0 | $27 | $81, plus the same database |
| All four | Nakama, hosted | from $600 | from $600 | from $600 |
| | **The kit** (Cloudflare, Supabase paid, Vercel paid) | $50 | $51 | $271 to $411 |

Notes [mine]:

- The $5 Cloudflare charge and the $25 Supabase charge are paid once, not once per game.
- On free plans only, 1,000 players a day costs $0 but uses 83% of the free room writes each day.
- Phone to phone has almost no traffic cost. It still needs a room to introduce the phones, and it is ruled out for safety.
- **A sleeping room is the whole trick.** With a running clock, one match keeps its room awake for 3.5 minutes: 210 s x 0.128 GB = 26.9 GB-s, not 0.128. At the biggest size that costs about 44 times more.

**Serving the daily pages.** The finished stand-alone Onion Bag has 22 files and sends about 1.1 MB on a first visit. [measured] I used 20 files. A phone that comes back asks for fewer. [mine]

| | 1,000 visits a day | 10,000 | 100,000 |
|---|---|---|---|
| Vercel | 0.6 million requests: free plan holds | 6 million: $20 + $20 | 60 million: $20 + $300 |
| Cloudflare plain files | $0 | $0 | $0 |

**Which free limit goes first** [mine]

| Limit | Reached at about |
|---|---|
| Vercel page requests, at 20 files a visit | **1,650 visits a day** |
| Cloudflare rooms, turn-based | 1,500 to 2,850 games a day |
| Cloudflare rooms, live | 7,300 matches a day |
| Supabase sending, daily results only | 20,000 players a day, if nothing else used it |
| Supabase space, daily results kept 7 days | 26,000 players a day, using half the spare room |

So the first wall is not the kit. It is Vercel serving the page.

---

## 3. The kit

### 3.0 The shape

```
the phone, any game
   |
lib/online  (one small file in the page)
   |-- ordinary calls ---> Supabase    names, results, totals, clubs, money
   |-- live link --------> Cloudflare  one room per game = the referee
                               |-----> writes the result to Supabase
Vercel: shows pages. Nothing else.
```

**The calls every game uses** [mine]

```ts
online.me()                                   // your card; made on the first call
online.me.save()                              // keep it with Google
online.me.carry()                             // a short code that moves it to another phone, address or the app
online.me.keep(save)                          // a copy of a game's own save (4 KB at most). Never trusted, only given back

online.daily.submit({ day, score, ms, answers })   // gives back today's totals and your own shares
online.daily.totals(day)

online.link.make({ kind, payload })           // a challenge, a room, a mate or a club
online.link.open(code)
online.mates()

online.board.submit(level, { seed, inputs })  // inputs, never a score
online.board.top(level, "mates" | "all")

online.room.create(set) / .join(code) / .find()    // turn-based and live use the same room
room.act(move) / room.order(order) / room.say(phraseId) / room.leave()
room.on("state" | "order" | "seat" | "say" | "over", fn)

online.raid.find() / .finish(raidId, inputs)
online.club.make / .join / .list / .say
online.season(game)
```

**What a game hands in.** One rules file, with no pictures in it. The same file runs on the phone and in the room.

```ts
interface OnlineGame<Setup, State, Move> {
  id: string; version: number;                         // different versions are never paired
  kind: "turns" | "live" | "raid" | "level";
  seats: [min: number, max: number]; turnSecs?: number; hz?: number;
  start(setup: Setup): State;
  apply(s: State, seat: number, m: Move): boolean;     // false = not allowed, nothing changes
  step?(s: State, orders: Move[]): void;               // live, raid and level games
  over(s: State): Result | null;
  view(s: State, seat: number): unknown;               // only what this seat may see
  auto(s: State, seat: number): Move;                  // the computer's move when someone has gone
  digest(s: State): number;                            // a fingerprint, to compare copies
  phrases: string[];
}
```

**Where it lives** [mine]: `lib/online/`, `lib/<game>/online.ts`, `workers/online/`, `supabase/migrations/online_*.sql`, `tests/online/`. Add a build check like the ONE ENGINE guard (RUL-ENG-003): a game that opens its own live link fails the build. The four that exist today are listed and removed one by one.

**House rules for anything online** [mine]

1. Nothing that repeats may call Vercel.
2. Every call can be sent twice and counts once.
3. The server's clock decides.
4. A hidden tab is silent.
5. Every wait has a computer stand-in, always labelled as the computer.
6. No typed word reaches another player.
7. Money, levels and packs that touch another player change on the server only.
8. Every game has an off switch. If the online part is down or over a limit, the game still plays and only the numbers are missing.
9. A new table goes on the nightly copy list, and has a date when its old rows are deleted.

**Who is trusted**

| Layer | The phone may say | The server works out |
|---|---|---|
| Your card | "This is my key", "words 12 and 40" | Who that is, and whether the name is allowed |
| Daily results | My answers, score and time | The day, the limits, one go each, the totals |
| Levels | What I did, step by step | The score |
| Turns | "Move 14 is X" | Whose turn it is, if it is allowed, the deadline, the winner |
| Live | "This card, here" | When it lands, and who won |
| Raids | What I did, step by step | Who I raid, what I took |
| Clubs | A phrase number, join, leave | Roles, war times, scores |
| Money | "I want this, and I expect this price" | The price, the balance, the item |

### 3.1 Who you are

- **Tables.** `players`: id, key hash, Google user id (empty at first), name, name state, badge, created, last seen, banned until, merged into.
- **How it works.** The first call makes a random key on the phone. The server keeps only a scrambled copy of it. A name comes from a word list, such as "Muddy Volley 27". Signing in with Google later ties the same card to the account.
- **One card across addresses.** The browser keeps saved things apart for each address, so `play.` and the main site cannot see each other's card. `me.carry()` gives a code that works once, for 10 minutes. Our own links between games use it without the player noticing.
- **iPhones.** Safari deletes a site's saved things "after seven days of Safari use without user interaction on the site". A site added to the Home Screen is not affected. [page: [WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)] The daily streaks, the Onion Bag save and the Gaffers album live only on the phone today (`lib/ttt/streak.ts`, `lib/onionBag/save.ts`, `lib/gaffers/save.ts:19`), so this already applies. [code] `me.keep()` stores a small copy of each game's save with the card. Offer "Save my card" once, calmly, when there is something to lose.
- **Trusted.** The key proves "same phone as before" and nothing else.
- **Cheating.** Anyone can make many cards. So a new card is worth nothing: no welcome gift that can be passed on, and ranked play needs a few finished matches first. Add the free robot check from step 3.
- **Drop-out.** A lost phone means a lost guest card, unless it was saved or carried.
- **Cost.** About 250 bytes a player, and up to 4 KB a game for a kept save. **Do not make every guest a Supabase user:** 400,000 monthly users would cost (400,000 - 100,000) x $0.00325 = $975 a month. The price page does not say if guests count, so I assume they do. There is also a limit of 30 new guests an hour from one internet address, which a school would hit. [page: [Guest sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous), [Rate limits](https://supabase.com/docs/guides/auth/rate-limits)]

### 3.2 Friends and challenge links

- **Tables.** `links`: an 8-letter code, kind, game, who made it, a small payload (2 KB at most), uses, expiry. `mates`: a pair of ids and a date.
- **How it works.** Two people become mates only when one opens a link the other sent outside the game. There is no search, no "people you may know" and no "add this opponent". Either one can end it.
- **Trusted.** A link's score is a claim. Show "Sam says 1,150" until the server holds the same result, then show a tick.
- **Cheating.** A false claim fools one friend and changes no table. A guessed code: with 1 million live links, about 1 chance in a million per try. [mine]
- **Drop-out.** Onion Bag's own link still works with no server at all. Keep that as the base.
- **Cost.** One small row a link, deleted after 30 days.

### 3.3 Results and leaderboards

**The daily games (step 1).** Shapes only. This SQL has not been written or run.

| Table | One row is | Kept | Size at 10,000 players a day |
|---|---|---|---|
| `online_games` | One game: first day, top score, shortest honest time, length of the answers, open or closed, share of phones that send | Always | Tiny |
| `daily_raw` | One player's go: game, day, key hash, score, time, answers, scrambled address, doubt | 7 days on Free, 35 on paid | 22 MB |
| `daily_counts` | One answer in one square: how many said it | 7 days | About 13 MB |
| `daily_totals` | One day: players, spread of scores, top 30 answers in each square | Always | 3 MB a year |
| `daily_streaks` (step 2) | One player and game: streak now, best streak, last day | Always | Under 10 MB |

1. The page calls one database function, `daily_submit`, with the public key that every page already carries. No Vercel call.
2. The function checks: the game is open; the day is today or yesterday in UK time; the score is possible (Onion Bag's top is 1,500, `lib/onionBag/game.ts:92`); the time is possible; the answers have the right length and letters. One go per key per day, and the first one stands.
3. It gives back the day's totals and the share for your own nine answers.
4. Once a minute a Supabase timer adds the new rows to the totals. It stops five seconds short of now, so no late row is missed. The day after, it counts the whole day once more. The team already runs timers this way (`nightly_draft_room_tidy.sql`).
5. Under 30 players, show "You are one of the first today" and no percentage.

- **For the two games.** Onion Bag already keeps nine 5-letter codes (`lib/onionBag/save.ts:2`, `data.ts:103`), so its answers are one 45-letter string. Read the Game was not in the project when I looked. It should hand over the same thing: one fixed-length code per question.
- **Trusted.** The phone marks itself, within limits. The answers travel with the score, so a later check can mark them again with the game's own rules file.
- **Cheating.** Every answer is already on the phone, so a "world top 10" for a quiz would be a list of cheats. Show "better than 83% of players" and a table of your mates. The first 40 goes a day from one internet address count, or 2% of the day's goes if that is more. The next 200 are kept but left out of the totals. After that they are dropped. The player is never told off, because schools and phone networks share one address. At most 20,000 goes are stored per game per day, so an attack can fill about 46 MB and no more.
- **A viral day.** Two valves.
  1. When a day passes 15,000 goes, the timer tells phones to send 1 result in 10, picked by their key. Each counted go then stands for ten. With 10,000 counted players, a "20% said him" is still right to within about 1 point. This is part of step 1.
  2. The totals are read from a file on Cloudflare, refreshed once a minute, and not from the database. 10 million reads a month are free. [page: [R2 pricing](https://developers.cloudflare.com/r2/pricing/)] This comes with step 3.
- **Until valve 2 is there,** about 2.5 million looks at the totals would use all of Supabase's free 5 GB. Going over brings a warning and one grace period before anything is cut. [page: [Billing questions](https://supabase.com/docs/guides/platform/billing-faq)] Paying the $25 ends the problem at once.
- **How big can a day get?** This month one trivia game said it was "closing in on 3 million plays in just under 24hrs". Its maker put the cost at "roughly $250-$300 per day", and its servers were "literally throttling". [page: [Dexerto](https://www.dexerto.com/entertainment/viral-trivia-game-pits-strangers-against-each-other-to-crown-the-worlds-smartest-country-3438226/)]
- **Drop-out.** No signal: the result waits on the phone and is sent later. Sending twice counts once.
- **Cost.** $0 up to about 20,000 players a day. After that, Supabase's $25.

**Levels, such as the trick-shot game (step 4).**

- **Tables.** `board_best`: game, level, player, score, checked or not. `proofs`: seed, inputs, rules version.
- The phone sends what the player did, not the score. The referee plays it again. Records are always checked, and 1 in 20 of the rest.
- **The proof is the ghost.** To race a mate, play his inputs back. 300 levels x 100 kept ghosts x 2 KB = 60 MB, so keep them in Cloudflare's file storage.
- This only works if the game moves in fixed steps with simple maths, as Gaffers does. The trick-shot plan already asks for "fixed-step physics of our own". A game that is not repeatable cannot have honest boards or ghosts.
- **Trusted.** Only the referee's score. **Cheating:** a robot can still find the perfect shot, so show "mates" first and the world second.
- **Drop-out.** Same as the daily games: it waits, and is sent later.
- **Cost.** One Worker request for each finished level. 10,000 players x 10 levels = 100,000 a day, which is the whole free limit. So from there it is Cloudflare's $5.

### 3.4 Rooms and matchmaking (turn-based)

- **Messages.** Phone to room: `hello`, `act {n, move}`, `ready`, `say`, `leave`. Room to phone: `state {n, view, seats, deadline, now}`, `act`, `seat`, `say`, `over`, `no {why}`.
- **Trusted.** The room holds the game. The rules file says what is allowed. `view()` sends each player only what he may see.
- **The two-picks fault cannot happen.** A room handles one message at a time, and each move says which number it is. A move with an old number is refused and the phone gets the current state.
- **Drop-out.** The room sets one timer for the turn. When it ends, the computer moves for you. After two missed turns in a row it holds your seat until you come back. The host can start the game and nothing else, so nobody can hold a room.
- **Matchmaking.** One queue per game. It pairs the closest level, looks wider each second, and offers the computer after about 8 seconds.
- **Cheating.** Today a draft squad is only checked for shape: the code says this "does NOT prove the squad was actually drafted" (`rooms/[code]/ready/route.ts:33-34`). [code] The room keeps what each player was offered, so that hole closes. Looking an answer up on another phone cannot be stopped. A short turn clock limits it.
- **The end.** The room writes one result, with the room's id as its unique code. If Supabase is down, it tries again for 24 hours. Rooms are deleted after a day.
- **Cost.** See 2.3. Before this grows, use one timer that wakes only when a turn really ends: 35 rows a game, not 65.
- **Tic-tac-toe.** The room loads the puzzle once and checks each name itself, so the answers need not be on the phone.

### 3.5 Live matches

**How it works.** Both phones play the same match from the same seed. An order goes to the room. The room gives it a step number a quarter of a second ahead and sends it to both. Each phone plays it on that step. If an order arrives late, the phone goes back to that step and plays forward again.

**I tested this with the real Gaffers rules** [measured]. Two phones and a room, 40 matches in each row. The delays are my own guesses, not recordings of real phones.

| Connection (typical one-way delay) | Room stamps ahead by | Both phones and the referee agreed | Orders that landed late | Longest catch-up |
|---|---|---|---|---|
| Home wifi (15 ms) | 200 ms | 40 of 40 | 0.2% | 0.9 ms |
| 4G (40 ms) | 200 ms | 40 of 40 | 1.7% | 1.9 ms |
| Bad train signal (90 ms, with long gaps) | 200 ms | 40 of 40 | 29% | 7.1 ms |
| Home wifi | 300 ms | 40 of 40 | 0.1% | 0.6 ms |
| 4G | 300 ms | 40 of 40 | 0.6% | 1.1 ms |
| Bad train signal | 300 ms | 40 of 40 | 18% | 3.3 ms |

The referee playing a whole match again: 60 of 60 results the same, usually 11 ms, 29 ms at most. A match's orders are about 1.4 KB. [measured] A phone will be slower than this computer. Ten times slower would still be 70 ms at worst. [mine] Gaffers players take 0.9 s to come on (`DEPLOY_SECS`, `sim.ts`), which hides the quarter second. [code]

- **Messages.** `order {card, x, y}`, `orders {step, seat, card, x, y}`, `print {step, fingerprint}` every 10 s, `state` (only to repair a phone), `over`.
- **Trusted.** Only the room's step numbers and the referee's result. An order that is not allowed does nothing, the same way everywhere (`sim.ts:158-171`), so a changed phone cannot invent cards or energy. [code]
- **Limits.** The room takes at most 5 orders a second from one phone.
- **Drop-out.** Quiet for 20 s: "Your rival is reconnecting". After 30 s more, the computer plays on in a friendly, and a ranked match is lost. Coming back means playing the orders again, about 11 ms.
- **If both phones vanish,** one timer at six minutes lets the referee finish it.
- **Cost.** $5.90 a month at 10,000 players a day.

**What Gaffers needs first** [code]

| Today | Needed |
|---|---|
| An order has no step number (`sim.ts:66`) | The kit adds a step and a sequence number |
| The match clock slows down after a goal (`game.ts:41`) | The slow motion must be in the picture only |
| You are always side 0 (`game.ts:15`) | Either side |
| Both hands and the shuffle are in the shared match | A changed phone could see the rival's cards. Fine between mates. Before ranked play, the room must keep hands secret and show a card only when it is played |
| Cards, levels and packs are kept on the phone (`save.ts:19`) and can be changed | Online, everyone's cards are the same level until packs move to the server |
| The seed is known from the start (`sim.ts:115`), so a changed phone could try an order in secret first | Before ranked play, the room sends a fresh random number with every order, and the match mixes it in |

**Cheating that is left.** A robot playing for someone. We cannot stop it. We limit it: nothing worth money to win, and a look at players who almost never lose.

### 3.6 Offline raids

- **Tables.** `bases`: layout, level, stock, when it was last counted, shield until. `raids`: attacker, target, a frozen copy of the base, seed, time limit, inputs, result. `ledger`: every coin in and out.
- **How it works.**
  1. The server picks the club to raid. The attacker cannot choose.
  2. It freezes a copy of that club, takes the entry price, and gives 5 minutes.
  3. The phone plays, and sends what the player did.
  4. The referee plays it again.
  5. One database step moves the loot, sets the shield and writes both ledgers. All of it happens, or none.
- **Trusted.** Nothing the phone says about loot, stock or time. The server works out what a club has made: the last count, plus the rate times the time passed, up to the limit.
- **Cheating.** False results fail the replay. A friend's second account is limited: the server picks targets, loot has a limit, and the same pair can meet once a day. A nightly sum checks that every balance equals its ledger.
- **Drop-out.** Closing the app gains nothing: the price is already paid, and the raid ends when its time ends.
- **The owner wakes up** and watches the raid, played back from the same inputs.
- **Cost.** $5 at 10,000 players a day. Each raid's log is about 1.3 KB, kept for 14 days: 0.9 GB at that size, so Supabase's $25 plan is needed. A Worker on the free plan has only 10 ms of processor time and our replay takes about 11 ms, so use a room for it or pay the $5.
- **The rule for the builder.** Raids must be built as a repeatable, fixed-step match from the first day.

### 3.7 Clubs and chat

- **Tables.** `clubs`, `club_members`, `club_says` (a phrase number, the last 100), `wars`, `war_attacks`, `reports`.
- The club page is read when it opens and once a minute while it is on screen. It needs no live link, so there is no limit on people at once.
- A war is a start time and an end time. Nothing has to run in between.
- **Names** of clubs come from word lists, so nobody has to check them.
- **Talk** is set phrases, reactions, and news the game writes itself ("Ali sent 2 players"). No typing, no pictures, no private messages.
- **Report, hide, mute** from the first day. A report goes to the Team room, and the name is hidden until one of you looks.
- **Three rings, each with its own switch on the server:** mates by link, your own club, strangers. We can turn phrases off for one ring without a new version.
- **Until the 2027 rules are out,** a club is joined by an invitation link only. Open clubs would put strangers together.
- **Trusted.** The server keeps the roles, the joins and the war scores. A war attack is a raid, checked as in 3.6.
- **Cheating.** One person with many cards could fill a club. A new member's attacks count only after a few finished raids.
- **Drop-out.** A leader away for 30 days hands over to the longest-serving deputy.
- **Cost.** 10,000 players x 5 visits x 6 calls x 2 KB x 30 days = 18 GB sent. Inside Supabase's $25.

### 3.8 Seasons

- **Tables.** `seasons`: game, number, start, end, rules version. A season number on every board.
- No big reset job. A new season is a new number. Your rank moves towards the middle the first time you play.
- Prizes are claimed on your next visit. The code `season, game, number, player` can be used once.
- **Trusted.** The server's date, and prizes worked out from the board, never from the phone.
- **Drop-out.** A prize waits 60 days for you.
- **Cost.** Nothing worth counting.

---

## 4. The order to build it in

| Step | Work | Size | Finished when | Your decision |
|---|---|---|---|---|
| **0** | Take the daily games off the login check, or better, put them on Cloudflare's free page hosting at `play.` plus our domain. Stop showing the start of emails. Write the short safety papers in 5.3 | Small | The daily pages open with no call to our server, and the papers are saved with a date | Vercel's $20 plan now, or stay free with no adverts, sales or sponsors. And yes to one new line at Hostinger |
| **1** | `daily_submit`, the once-a-minute totals, and the numbers on both end screens. One of you runs one SQL file | Small | Two phones finish the same day and see the same count within about a minute. Sending twice adds nothing. Vercel shows no calls | Keep nameless answers for 7 days, and add one line to the privacy page |
| **2** | The card, the mates table, short links, "Save my card", "Move my card" | Small | One name shows in both games, and a mate's link puts him in your table | Made-up names only (my pick), or typed names that a person approves |
| **3a** | The room and the queue. First game: tic-tac-toe with a mate | Medium | Pulling the plug on one phone never stops the other | Yes to switching on rooms in the Cloudflare account |
| **3b** | Move the challenge draft, the American draft and the draft rooms over | Medium | The three pick faults are gone, and no phone asks Vercel every 2 seconds | None |
| **4** | Level boards and ghosts | Small to medium | A false score is refused in a test | None on money |
| **5a** | Gaffers against a mate, by link | Medium | 100 matches on real phones, all three copies agree | $5 a month to Cloudflare |
| **5b** | Gaffers against a stranger, with hands kept secret | Medium | The rival's hand never reaches your phone | No phrases between strangers yet |
| **6** | Club builder: raids, stock and coins on the server | Large | The nightly sum finds no missing coin for two weeks | $25 a month to Supabase. Packs are earned, never sold |
| **7** | Clubs, wars, seasons | Large | A war runs from start to finish with nobody at a desk | Go only once the May 2027 rules are known |

**Why step 1 fits the free limits** [mine]. At 1,000 players a day it uses 0.24 GB of 5 GB sent, and a few MB of space. At 10,000 it uses 2.4 GB and about 35 MB. I do not know how much of the 5 GB the rest of the site already uses. Check that number in Supabase before the launch.

**If you would rather not pay Supabase.** Harry's ruling in October was to stay on the free plan (`docs/plans/2026-10-25/harry-supabase-feedback.md:25`). [code] Steps 0 to 5 do that. To stay longer, move the football table out of the database: it is 82% of it. Old player data can live as files on Cloudflare. That is a separate job, medium.

**Why `play.` on Cloudflare for the daily games.** It is free, with no limit on visits. It stays up if Vercel stops the main site. The finished game is already a plain folder (`tools/play-page/build.mjs`). [code] The price: it is a separate address, so a guest's card must be carried across (3.1), and search engines count it apart from the main site.

### What "non-commercial" means for us

- Vercel's terms, section 4: "You shall only use the Services under a Hobby plan for your personal or non-commercial use." The same section says it may shut a free project "without notice for any reason or no reason". [page: [Terms](https://vercel.com/legal/terms)]
- Vercel's staff on its forum: "Commercial usage is defined as any Deployment that is used for the purpose of financial gain of anyone involved in any part of the production of the project." [page: [Forum](https://community.vercel.com/t/clarification-on-commercial-use-for-a-community-chess-tournament-project-rexher-cup-5/39083)] They also told someone whose plain site only promoted paid services to use the paid plan. [page: [Forum](https://community.vercel.com/t/fair-use-of-the-hobby-plan/2725)]
- **Today:** I found no advert code, and the payments page refuses every payment (`app/api/star/wallet/webhook/route.ts:6`). But our own legal page says the site "may display advertisements" (`app/legal/page.tsx:145`). [code]
- **So** [mine]: adverts, sales, a sponsor, or using the site to sell an app all need the $20 plan first. I would also pay before any big push, because on the free plan one good day can switch the site off for weeks.
- Supabase Free: I found no such ban. It is described as "Perfect for passion projects & simple websites". [page: [Pricing](https://supabase.com/pricing)]
- Cloudflare Free: I found no such ban. Its terms do forbid collecting card details on a site that uses its free services. [page: [Terms](https://www.cloudflare.com/terms/)]

---

## 5. Children and safety

**This is not legal advice.** It is a plain reading by a computer program. Ask a solicitor before step 5b and step 7. Ofcom's and the ICO's websites blocked me, so I read them only through search summaries.

### 5.1 The rules that touch us

**The Online Safety Act**

- It covers any service where something one user makes or shares may be seen by another. The amount does not matter. [page: [Section 3](https://www.legislation.gov.uk/ukpga/2023/50/section/3)] "Content" means anything communicated, and a user name counts as a kind of it. [page: [Section 236](https://www.legislation.gov.uk/ukpga/2023/50/section/236)]
- There is an exemption for sites where users can only comment on, like or rate the owner's own content. [page: [Schedule 1](https://www.legislation.gov.uk/ukpga/2023/50/schedule/1)] Phrases sent between players do not clearly fit it. [mine]
- **We are probably covered already** [mine]. Players see each other's typed team names in draft rooms (`team-name/route.ts:17`), and a signed-in player can make a tic-tac-toe grid with his own title and share it by link (`app/api/tictactoe/route.ts:38-50`). Rankings would add pictures. It has been switched off since 17 November (`lib/rankingsPaused.ts:11`). [code] I found no button for a player to report something. [code]
- **What a small service must have:** a written check of the risks of illegal content, done again before a big change [page: [Section 9](https://www.legislation.gov.uk/ukpga/2023/50/section/9)]; a way to take illegal content down quickly [page: [Section 10](https://www.legislation.gov.uk/ukpga/2023/50/section/10)]; easy reporting [page: [Section 20](https://www.legislation.gov.uk/ukpga/2023/50/section/20)]; a complaints route that children can use [page: [Section 21](https://www.legislation.gov.uk/ukpga/2023/50/section/21)]; written records [page: [Section 23](https://www.legislation.gov.uk/ukpga/2023/50/section/23)]; and a check of whether children can get in [page: [Section 35](https://www.legislation.gov.uk/ukpga/2023/50/section/35)].
- Both checks are due within three months of a service first being covered. [page: [Schedule 3](https://www.legislation.gov.uk/ukpga/2023/50/schedule/3)] Skip the children's check and the law treats the site as one children use. [page: [Section 37](https://www.legislation.gov.uk/ukpga/2023/50/section/37)]
- The duties are meant to fit the size: "we aren't requiring small services with limited functionality to take the same actions as the largest corporations". [page: [Government explainer](https://www.gov.uk/government/publications/online-safety-act-explainer/online-safety-act-explainer)] Ofcom says a small, low-risk service needs only basic measures, and has a step-by-step tool for it. [summary: [small services](https://www.ofcom.org.uk/online-safety/illegal-and-harmful-content/helping-small-services-navigate-the-online-safety-act), [the tool](https://www.ofcom.org.uk/os-toolkit/task-list-page), [games](https://www.ofcom.org.uk/online-safety/the-online-safety-act-and-gaming-know-the-risks-know-the-rules-know-how-to-comply)]
- The highest fine is £18 million or 10% of worldwide income, whichever is more. [page: [Schedule 13](https://www.legislation.gov.uk/ukpga/2023/50/schedule/13)]

**New: strangers contacting children**

- Since 29 April 2026, ministers can make services limit features through which a child "could receive unsolicited contact from a person who is not known to the user". [page: [Section 214A](https://www.legislation.gov.uk/ukpga/2023/50/section/214A)]
- On 8 December 2026 the Secretary of State said the rules on stranger contact would come "no later than May", and that they will cover gaming. [page: [Commons debate](https://www.theyworkforyou.com/debates/?id=2026-12-08a.200.0)]
- A minister said the same day: "We will not ban multiple-player matchmaking", but "We plan to take a broad view of what amounts to communication", for "organisations big and small". An MP suggested set phrases as a safe option. No minister promised it. [page: [Westminster Hall](https://www.theyworkforyou.com/whall/?id=2026-12-08a.19.0)]
- **So** [mine]: matching two strangers looks safe. Phrases between strangers may not be. That is why they start switched off.

**The under-16 account ban**

- The draft rules bar under-16 accounts on services built on user content with endless feeds, like counts and similar. Services whose main purpose is to "play video games" are exempt. Being small is not an exemption. The main duties start on 26 May 2027 if Parliament agrees. [page: [Draft rules](https://www.legislation.gov.uk/ukdsi/2027/9780348289893), [the notes to them](https://assets.publishing.service.gov.uk/media/6b182a5b5eec5a27d8a8f9b1/_SI_2027-XX__Explanatory_memorandum_ukdsiem_9780348289893_en_001.pdf)]
- **So** [mine]: we are a games site. Stay one. No endless feed and no like counts on things players make. Look at this again before Rankings comes back.

**The Children's Code (data)**

- It covers "apps, websites, video games" that children are likely to use, even if they are not made for children. Its 15 standards include high privacy by default, collecting as little as possible, location off, no profiling, and no "nudge" tricks. Fines go up to £17.5 million or 4% of turnover. [page: [Government guide](https://www.gov.uk/guidance/child-online-safety-data-protection-and-privacy)]
- We can check ages, or give every player the child's settings. [summary: [ICO, standard 3](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/3-age-appropriate-application/)] **The second is cheaper and kinder** [mine]: if everyone gets the safe version, nobody has to prove an age.
- Under 13, a child cannot agree to data use alone. A parent must. [page: [UK GDPR, Article 8](https://www.legislation.gov.uk/eur/2016/679/article/8)] So do not build anything that needs that agreement. [mine]
- Nothing may be stored on a phone unless it is needed for what the player asked for, or he agrees. [page: [Regulation 6](https://www.legislation.gov.uk/uksi/2003/2426/regulation/6), [the exceptions](https://www.legislation.gov.uk/uksi/2003/2426/schedule/A1)] A key used only to keep his card and count his go should fit. Visitor statistics must never use it. [mine]

**Packs**

- "No child should be able to access loot boxes without parental permission", and games with paid random items will be rated 16 or over. [page: [Government guide](https://www.gov.uk/guidance/loot-boxes-independent-research-into-industry-led-principles)] Gaffers' packs are won by playing. Keep it that way.

### 5.2 The design that keeps us small and safe [mine]

| Choice | Why |
|---|---|
| Names and club names from word lists | Nothing to check, nothing rude, no real names |
| Set phrases only. No typing, voice, pictures or private messages | The most harmful things have no way in |
| No phrases between strangers until the 2027 rules are out. The game's own voice says "GOAL!" instead | Ready for either answer |
| Mates only by a link sent outside the game | Nobody can find a child here |
| No list of who is online | The same |
| Report, hide and mute on every name | The law asks for it, and it is right |
| Everyone gets the child's settings. No age question | Less data and less work |
| A phone key, never an email, in anything others can see | The email fault cannot come back |
| "Delete my numbers" in settings | A child can use it |
| No streak pressure, no countdowns to buy | The no-nudge standard |

### 5.3 Papers to write in step 0

1. The illegal content check. One or two pages. Use Ofcom's tool.
2. The children's access check. The honest answer is "yes, children can get in".
3. A data check for children (the Children's Code asks for one).
4. Two lines on the privacy page: what the daily games keep, and for how long.

**If online play goes into the phone app,** change our legal page first. It says today that the app has no sign-in and collects nothing, and "If we ever add online features... we will update this section first" (`app/legal/page.tsx:98-110`). [code] The app shops' privacy forms must change too. [mine]

---

## 6. What could go wrong

1. **Children and strangers (the biggest).** The 2027 rules may count set phrases as contact. The kit has one switch per ring, so we can turn phrases off the same day. Clubs of players would be hit hardest, so they come last.
2. **The site goes dark.** On Vercel's free plan one good day can do it. The daily games on Cloudflare's free page hosting would stay up.
3. **One database for everything.** If a daily game uses up Supabase, the careers stop as well. The caps and the two valves in 3.3 are there for that.
4. **A new place to look after.** The referee needs its own key to write results. Give it one that can call only the kit's functions, never the master key.
5. **Two versions playing each other.** The rules version is checked before pairing.

## 7. What I do not know, and how to find out

| Question | How to find out |
|---|---|
| Is the site paused right now? | Open it, or look in Vercel |
| Which pages used the processor time? | Vercel's paid plan shows it |
| How much of Supabase's 5 GB do we use now? | Supabase, Usage page |
| Does Cloudflare's free plan give a room more than 10 ms a message? | One small test room, before step 3 |
| Does a room answer a live link through a Pages address? | The same test |
| How does the live match feel on real phones and real 4G? | Step 5a, with two of you |
| Do all phones do the same maths? | They should: only + - * / and a square root are used. The fingerprint every 10 seconds will say |
| Are set phrases "contact"? | The May 2027 rules, then a solicitor |

## 8. Checks I ran

- `rerun.mts`: 60 Gaffers matches played again from their orders. 60 of 60 the same.
- `lockstep.mts`: 240 matches with two phones, a room and made-up delays. 240 of 240 the same.
- `sums.py`, `sums2.py`, `totals.py`: every price above.
- All are in `/tmp/claude-0/s/026843595971/scratchpad/online-arch/`. That folder is temporary, so copy anything you want to keep.
- I did not build the site, run any database command, or test on a phone.

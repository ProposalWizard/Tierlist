# Sending a post: once, with a yes, and never in silence

Read this before you change anything about how posts go out, or write the file for a platform. Three things must never happen, the
worst one first:

- The same video goes out twice on one account.
- Something goes out that nobody said yes to.
- Something doesn't go out, and nobody hears of it.

Every rule here stands for a time when one of these three happened in a test.

## The rules for a platform file

One file for each platform, in `worker/engine/platforms/`. The exact shape is in `worker/engine/platform.ts`.

**Small steps**

1. `advance` does ONE short step and returns. Never wait inside it, and no loop until something is ready: return `{ wait }`.
2. Every request goes through `g.e.fetch`. It is counted, and it gives up after a minute. One step makes 8 requests at the most.
3. A step is over in well under five minutes. One account's posts get two of the hub's five places at a time, so a step that hangs
   holds up only its own account.
4. Only `g.step` says where you are. `g.target.state` changes when a person presses "Try again".

**Before it goes out**

5. `g.save(step)` BEFORE every request that makes something, with whatever it takes to find it again: a key of your own made from
   `g.target.id`, the address of the upload, the platform's number.
6. `g.save(step, "sending")` right before the ONE request that makes it public, each time you make that request. Not for a private
   upload. Never catch what `g.save` throws: it means that this must not happen.
7. Send only `g.text`, `g.files`, `g.options` and the video's cover, with `g.account`. Never read the words from the video or the post
   again: those are not the ones that got the yes.
8. If the platform puts it out by itself at a time, only ever give it a time in the future (some publish at once when it is past), and
   write `hold`, which takes that time off again.

**When nobody knows whether it is out**

9. After no answer, a server error or a restart: LOOK, by the number or the key you saved. Never by searching the newest posts for the
   same words. Never send first.
10. What was asked to go public, and was not refused, counts as out until the platform has said for a quarter of an hour, without a
    break, that it isn't. "Yes, done" counts just like no answer, and one "not found" is nothing: platforms are minutes behind. Until
    then never make another one, never delete the first one, never empty the step. A "no" to a second request says nothing about the
    first. `platforms/once.ts` does this and the next rules for you.
11. Asking again is only allowed for the SAME prepared thing: the same container, the same private video, the same key. Never a second
    upload while the first may still go out.
12. Only when you have looked and are sure that it isn't out: `g.save(step, "ready")`, then "sending" again. "ready" and "preparing"
    mean "I know that nothing is public".
13. After that quarter of an hour the file still never makes a second one by itself. It fails with a sentence that says where to look,
    and keeps the step. "Try again" looks first, and only when it still isn't there does it start from the beginning.
14. `maybeLive` only means "the hub asked for it". A time on the platform that has come is what `goesAt` is for.

**Taking it back**

15. The platform has a time for something that no yes covers (`g.yes` is false, and the hub never asked): never say `done`, not even when
    it is public. Say `{ wait, hold: true }`. The job that takes times off knows whether it was still wanted when it went out.
16. A time can come off a second too late: "no, that is public already". That is not done. Look again, so that it is made private, or
    written down as out.
17. "There is no such video" about one that still has a time there doesn't mean that it won't go out. In `hold` and `tidy` answer with
    `again` for a quarter of an hour, and then with `left`: the hub keeps an eye on it until a day after its time.
18. `tidy` never deletes something public without a word. It says `hidden` or `live`, and people hear it.

**What people read**

19. A failure is one plain sentence that is still true in a week and ends with what to do. Don't write "The hub will try again": the
    engine adds that while it is true.
20. Every sentence about giving up on something that was asked for has "look on …" in it. The hub searches for these words: with them, a
    new post of the same video asks people to look first.
21. When you read the numbers, never report a private or planned upload as a post. The hub would take it for one that somebody posted by
    hand, and stop its own.

A test that switches the hub off and on again needs a new `Engine`: what was still running lives in the old one.

## How to prove it again

A normal `npx vitest run` tries a small part of all this. After any change to how posts go out, run everything once, in `hub/` and one
file after the other (about three quarters of an hour on a busy machine, 12 minutes of it for the thousand lives):

```
SWEEP=full npx vitest run --maxWorkers=1 tests/{stops,lastsecond,midway,soak,lies,taken-back,youtube,meta}.test.ts
WEEKS=3000 npx vitest run tests/service.test.ts -t "bad week"
LIVES=1000 FROM=8000 npx vitest run tests/soak.test.ts -t "made-up lives"
```

| File | What it does to the hub | Time |
|---|---|---|
| `stops` | switches it off at every single step, breaks every request, and bad luck on top of bad luck | 1 min |
| `lastsecond` | somebody changes their mind at every step | 20 s |
| `midway` | two clocks at once, and an old copy brought back in the middle | 20 s |
| `soak` | made-up lives of a profile: people and chats do everything they can think of, the platforms misbehave, the site is switched off | 1 min for 84 lives, 10 to 12 min for 1,000 |
| `lies` | it is out, and the platform says something else, changes its story, or somebody presses a button meanwhile | 7 min |
| `taken-back` | the yes is taken away while YouTube is wrong or silent: 2,880 scenes | 6 min |
| `youtube`, `meta`, `service` | every kind of trouble at every request, and many random days or weeks | 3, 3 and 6 min |

What they said on 25 December 2026: all green. In 2,084 made-up lives with 312,600 steps 13,852 posts went out, while the hub was switched
off 18,692 times: none twice, and none without a yes. The numbers up to 84 and from 1000 to 7999 have been used, so take others: the same
number is the same life for as long as nothing changes.

**When something is red**

- The message names the life and the step. `LIVES=1 FROM=1193 npx vitest run tests/soak.test.ts -t life` prints the whole story of that one.
- Read the story to its end before you change anything. The judge (`tests/posting/judge.ts`) and the pretend platforms can be wrong as
  well: of the 14 red ones among the lives 1000 to 7999, 11 showed a mistake in the hub (an open page that wasn't told), and 3 a mistake
  in the tests.
- A new test is only worth something when it goes red for the mistake it is about. Put that mistake in, look, and take it out again.

**What this can't prove.** Every platform here is a pretend one (`scripts/pretend`, `tests/posting/pretend.ts`), written from the real
one's documents. The real one can do something nobody thought of. So somebody looks at the first real post on every platform, there, when it
is due and once more a quarter of an hour later.

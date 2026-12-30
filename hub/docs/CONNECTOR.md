# Claude, Grok and the command line in the hub

One address for all of them: `https://hub.knowitball.workers.dev/mcp` (no slash at the end).

Your own Claude, Claude Code, Grok and any other bot use it to read and change the hub. They follow the same rules as the
buttons on the site. This page says how to join one, what each may do, what it costs, and what to do when it doesn't work.
Part 8 is for whoever changes it.

## 1. Join your own Claude (once, two minutes)

**The Claude app: web, computer and phone**

1. On a computer, open [Connectors in Claude](https://claude.ai/customize/connectors). Press **Add**, then **Add custom connector**.
2. Paste the address and press **Continue**. Leave **OAuth** as it is and press **Add**.
3. Press **Connect**. The hub's own page opens. Sign in, tick the profiles it may use, pick **Help with the work** or **Only look**, press **Allow**.
4. In a chat, press **+**, then **Connectors**, and switch it on. Your phone has it from then on too.

The tick "It may pass on my yes to posts" is off. Set it only if you want to approve posts by telling your Claude.
On a Team plan, an owner adds the connector once (Organization settings, Connectors). Everybody then presses **Connect** and signs in as themselves.

**Claude Code on your computer.** Run this line, then type `/mcp` and sign in on the same page:

```
claude mcp add --transport http --scope user knowitball https://hub.knowitball.workers.dev/mcp
```

No browser there? Make a key in the hub (Settings, "Claude and other chats", **Make a key**). It shows you the finished line with the key in it.

**Claude Code in the cloud.** Nothing to do: a session has the connectors of your Claude account. You can't sign in from inside a session, so press **Connect** in the Claude app first.
To send files from there, allow the hub's address once: the first line of part 6.

**ChatGPT (website).** At chatgpt.com/plugins press +, **Add custom MCP server**, name it Knowitball, paste the address, choose OAuth, then sign in on the hub's page. Codex: the same address with `codex mcp login`.

## 2. Join Grok or another bot

A bot can't sign in, so it gets a key. Every bot gets its own, so you can switch off one without the others.

1. In the hub: Settings, "Claude and other chats", **Make a key**. Pick its job (Grok: "Runs the posting") and a name everybody knows, like "Grok in Slack". The key is shown once.
2. In Grok: **Connect apps**, then **Add a custom connector**. The type is **Remote HTTPS**, the **Server URL** is the address above.
3. Under **HTTP headers**: the name is `Authorization`, the value is `Bearer` and a space and the key. Leave **Client ID** empty. Press **Add plugin**.
4. Ask it: "What's on today in the hub?"

Any other app: the same address, and the key in the same header. A key is for one profile. A bot that works in two gets two keys.

## 3. What each one may do

| Job of the key | Usually | It can | Tools |
|---|---|---|---|
| Can do everything a chat may do | your own Claude | plan, write, upload, get posts ready | 16 |
| Runs the posting | Grok | get posts ready and move them, write the words, log posts made by hand, keep the partner list. No scripts, no whiteboards | 15 |
| Makes videos | a creator bot | write scripts, use whiteboards, upload versions, answer notes. No posts | 12 |
| Brings game news | a game dev bot | add ideas, hand over clips, write pages. Of the videos, only what it brought itself | 11 |
| Finds ideas and people | a bot that looks around | save examples and creators, add ideas. Of the videos, only what it brought itself | 11 |
| Only looks | a bot you are trying out | read everything, change nothing | 5 |

A chat that signed in has the first job, or "Only look" when you picked that. **No chat and no bot can** delete anything for good, connect
an account, see a login or a key, or change people. Those are buttons on the site.

**Who says yes to a post.** A person, always. On the site: anybody who may approve. In a chat: only when that chat has the tick, and then

- your own Claude passes on your yes and nobody else's;
- Grok passes on the yes of anybody who may approve, and has to say whose it was. It goes by the name the chat app shows, so give it the tick only where nobody but the team can write to it.

The hub keeps the name, the time and the person's own words. A yes counts for exactly what was shown: that version, those words, those accounts, that time. After any change it needs a new one.

## 4. What you can say

| You say | It uses | What happens |
|---|---|---|
| What are we posting today? | `today` | what is out, what needs a yes, what failed, what to post by hand, what is next |
| Where are the gaps this week? | `calendar` | every day, and every account against its weekly target |
| Which ones are waiting for me? | `find` | one line a video, by stage, person, series or a word |
| Read me the script of 047 | `open` | the script, with the pictures and links that stand in it |
| I'm making the Messi short now, it goes up tonight | `save_video` | makes it or changes it, and its page says that you are on it |
| Write the script with me | `write` | keeps it. If somebody changed it meanwhile, nothing is overwritten |
| Read the notes and fix them | `notes` | the open ones with their moment. It answers and ticks them off |
| Put this file up as the next version | `upload` | one line to run that sends the file straight to the hub. It waits on **Edits** for a look. "This one is finished" puts it straight on **Ready to upload** |
| Save this TikTok, the opening is great | `save_example` | goes to the swipe file, with why it works |
| Schedule it for 9 on all the main accounts | `prepare_post` | shows the exact words for every account and waits for your yes |
| Make TikTok 8pm. Cancel it. Try it again | `change_post` | says what changed, and whether it needs a new yes |
| Yes, post it | `approve` | only with the tick, only for what you were just shown |
| I posted it on Facebook myself, here's the link | `mark_posted` | counts in the results from then on |
| What's working? How did last week go? | `results` | every post against what is normal for its account |
| Footy Fan said yes | `save_partner` | keeps the list of creators we work with |
| Is there a job for you? | `jobs` | what people left for Claude, or for one of us |

It also understands:

- **Other words on one platform.** "On TikTok call it 'Did he mean it?'" is kept with the video, and every post takes it there.
- **Who is on what.** "I'm on the Messi one" shows on the video's page. "I've stopped" takes it away. It also ends by itself: after a day, when the post is scheduled, or when a new version comes in.
- **All of them at once.** "Which notes are still open?" needs no video. "What did the game dev bot send, and was it used?" lists what somebody brought.
- **Further ahead.** "What's planned until the end of January?" The calendar goes up to 62 days.
- **Taking it back.** "Put that away", "bring it back", "open that job again".

## 5. What it costs

A chat pays for what it reads: the list of tools, and every answer. Measured on 25 December 2026 with 90 videos. A token is about 3.6 letters.

| What a chat reads | Letters | Tokens, about |
|---|---|---|
| The first words (what the hub is, the promises) | 1,412 | 390 |
| All tools of your own Claude | 14,672 | 4,080 |
| The same for a chat with both profiles | 15,889 | 4,410 |
| All tools of the job "Runs the posting" | 12,603 | 3,500 |
| All tools of the job "Makes videos" | 10,593 | 2,940 |
| All tools of the job "Brings game news" | 8,340 | 2,320 |
| All tools of the job "Finds ideas and people" | 8,470 | 2,350 |
| All tools of the job "Only looks" | 3,365 | 930 |
| What's on today | 2,242 | 620 |
| This week's calendar | 2,211 | 610 |
| All 90 videos, one line each | 7,688 | 2,140 |
| One video | 577 | 160 |
| The script of a short | 1,110 | 310 |
| The script of a ten-minute video | 7,354 | 2,040 |
| Results of four weeks, in full | 2,147 | 600 |
| Results, "just what matters" | 703 | 200 |
| What works on TikTok | 1,696 | 470 |
| A post made ready for five accounts | 1,519 | 420 |

- **A whole working day** on the real content was 36 to 42 calls and 35,000 to 44,000 letters: about 10,000 to 12,000 tokens, as much as one long article.
- **Claude Code reads only the first words and the names** of the tools at the start, about 430 tokens. It loads a tool when it needs one.
- **In a normal Claude chat**, pick "Load tools when needed" for it, or switch the connector off in chats that have nothing to do with videos.
- Videos and pictures never go through a chat. It gets a link to send them or fetch them. It sees frames of a version only when it asks, one sheet at a time. A sheet counts for about 1,900 tokens (Anthropic's rule of thumb, not measured).
- A long list or a long script comes in parts, with how to get the rest.

What you get for it: every Claude knows the same things at the same moment. What Mikey's Claude writes, Harry's reads. It works on a phone, and nobody has to copy anything from one chat to another.

## 6. When it doesn't work

| You see | Why | Do this |
|---|---|---|
| The file won't go up from a cloud chat ("CONNECT tunnel failed, response 403") | A Claude chat in the cloud only reaches the addresses on its list. The tools work there without it, sending files doesn't | Open the cloud menu in the title bar, **Edit**, **Network access**, and add `hub.knowitball.workers.dev` under **Allowed domains**. Then ask it to try again |
| It asks you to connect again | You changed your password, pressed **Sign out** in Settings, or didn't use it for 90 days | Press **Connect** again |
| "Failed" in Claude Code, with a key | The key was switched off or not copied whole. With a key it never offers to sign in | `claude mcp remove knowitball`, make a new key, add it again |
| Connected, but Claude knows nothing of the hub | It is switched off in this chat | **+**, then **Connectors** |
| Nothing connects at all | A slash at the end of the address | Remove the connector and add it again. An address can't be edited in Claude |
| "This chat can't pass on a yes" | It hasn't got the tick | Say yes on the site, or sign in again and set the tick |
| A bot says it can't do something | Its job doesn't have that | Make it a key with another job, and switch the old one off |
| "Wait a minute" | More than 240 calls in one minute | Wait. Something is going round in circles: look at what the chat is doing |

## 7. The command line

For Claude Code, for a bot that can run programs, and for big files. One file, nothing to install, needs Node 20 or newer.

```
curl -fsSO https://hub.knowitball.workers.dev/hub.mjs
node hub.mjs login                                          asks for a key (Settings, Claude and other chats, Make a key)
node hub.mjs today
node hub.mjs upload cut.mp4 --video 047 --note "New ending"
node hub.mjs script 047 --save script.md                    change it, then: --from script.md
node hub.mjs notes 047
node hub.mjs help                                           everything else
```

- `upload` sends big files in parts, goes on where it stopped, and makes the still and the sheet of frames when ffmpeg is there.
- The key stays in `.knowitball` in your home folder, readable only by you. It is never printed. `logout` takes it away. `HUB_KEY` works instead of `login`.
- Every tool from part 4 is a command too: `node hub.mjs prepare_post 047 --time 21:00 --accounts "main accounts"`. `--json` gives the answer as JSON.

## 8. For whoever changes it

| File | What |
|---|---|
| `worker/connector/protocol.ts` | the address `/mcp`: both kinds of MCP (2026-07-28 and the ones that start with `initialize`), plain JSON, nothing remembered between calls |
| `worker/connector/signin.ts`, `page.ts`, `clients.ts` | signing in (OAuth 2.1, PKCE), the page with **Allow**, and which apps may come in |
| `worker/connector/tools/{look,make,post}.ts` | the tools |
| `worker/connector/tools/{kit,show,pick}.ts` | what every tool has in its hands, how things are written for a chat, and how "main accounts", "tomorrow 9pm" and "short 47" are understood |
| `worker/core/book.ts` | keys, joined chats and tokens, in the object for everyone |
| `cli/hub.mjs` | the command line. `web/public/hub.mjs` is the same file, copy it after every change |

**A call.** The front Worker only checks who asks (it gets 10 ms). The profile's own object does the rest in one go and answers with text.

**A tool has no rules of its own.** It asks and changes through the same named rules as the buttons (`d.ask("post.move", …)`). `uses` says which rules it needs. That decides which jobs see it, and the rule checks again when it is used.

**Text only.** There is no `structuredContent` and no `outputSchema`. Tried with the real Claude Code (2.1.358): when an answer has both, the model gets only the JSON and the text is thrown away. So the ids stand in the text, one form for everybody.

**Before you add a tool,** let one that is there understand more. All tools together stay under 16,000 letters, the first words under 1,800, today under 6,000, any answer under 20,000 (`tests/connector.test.ts`). Then:

1. Say in the description when to use it, in the words people use. Not how the hub works.
2. Never name a tool that this key doesn't have (`d.has("notes")`). Say who can do it and give the link instead.
3. Words from outside are quoted (`quote`, `block`), so nobody's caption can pass for the hub's own words.
4. An error says what happened and what to do. "Nothing was approved: …" when nothing was.
5. Test it with the sentence somebody would say (`tests/third-day.test.ts` shows how).

**Signing in, in numbers.** A code lives 2 minutes and works once; used twice, it ends the chat it made. An access token lives an hour. The refresh token changes on every use and lives 90 days from the last one. The old one is good for one more minute, for an app that lost the answer; after that, using it ends the chat. A new password ends that person's signed-in chats, and leaves the keys alone. `knock()` is asked on every call, so whatever ends, ends at once.

**Not known yet.** Which `Origin` the Claude app sends (a refused one is in the log). Whether a Grok team bot can hold a key in a header. How big a picture claude.ai takes in an answer: a sheet of frames stays under 105 KB (`SHEET_MOST` in `shared/sheet.ts`), because an answer there may have about 150,000 letters. What Anthropic and Grok say about all this, with sources: `docs/connector-facts.md`.

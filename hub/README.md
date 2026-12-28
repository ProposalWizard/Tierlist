# The content hub

The content hub, https://hub.knowitball.workers.dev, is the one place for every Knowitball video from first idea to results: plan, swipe
file, scripts, whiteboards, versions with timed notes, calendar, posting, results. It is its own website on our own Cloudflare, separate
from the game site and its admin, and every Claude and every bot works in it through one connector.

A video's code is a plain three-digit number, given out by the content hub. Shorts, long videos and statics each count for themselves. A
new version keeps the number. The file is called `<code> - <Title> - v<n>.<ext>`, with `- FB`, `- IG`, `- TT` or `- YT` only for a cut made
for one platform.

| I want to | Read |
|---|---|
| know what must always be true | `docs/DESIGN.md` |
| change something, run it, send it out | `docs/BUILDING.md` |
| join a Claude, Grok or the command line, and know what it costs | `docs/CONNECTOR.md`; the same steps are in the hub: Settings, "Claude and other chats". Facts with sources: `docs/connector-facts.md` |
| know what YouTube, Instagram and Facebook allow | `docs/providers-youtube-meta.md` |
| know what the posting service for TikTok and X does | `docs/providers-zernio.md` |
| see what a new person reads first | `docs/start-here.md` (it is the "Start here" page in the hub) |

- **It is live, with real accounts behind it.** Nothing goes out without a yes from a person to exactly that video, those words and that time.
- `node scripts/deploy.mjs` sends a change out. Its storage steps are fixed once they are live (`tests/frozen.test.ts`): add a new one at the
  end, never change an old one.
- The Cloudflare account id, keys and private links never go into this repository. It is public.

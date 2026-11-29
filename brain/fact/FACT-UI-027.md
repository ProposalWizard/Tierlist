---
id: FACT-UI-027
type: fact
client: ui
tags: [ui]
status: live
date: 2026-11-29
source: "mobile/scripts/publish-r2.mjs:1-20"
summary: The phone test link (the packed game, https://pub-85c8cc86fdc5498c9f1f834e4f5ac00e.r2.dev/index.html) is published FROM A CLAUDE SESSION on request; a hand-run GitHub workflow is only the fallback.
---
Harry, 29 Nov 2026: he wants the test link live to the current game, but he already uses a lot of GitHub Actions minutes, so a Claude session does it ("publish the test link"), the Actions workflow is the fallback.

How (about 10 min): `.env.local` with the two public Supabase values; `npx next dev -p 3000 &`; `npx tsx mobile/scripts/pack.mts --base http://localhost:3000`; `cd mobile && NEXT_PUBLIC_STAR_OFFLINE_DEV=1 node scripts/build-www.mjs`; then, in a cloud session whose network adds the Cloudflare key: `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt CLOUDFLARE_API_TOKEN=proxy-injected CLOUDFLARE_ACCOUNT_ID=2d5a276758b80ceb4056573830c15c55 node mobile/scripts/publish-r2.mjs`. Only changed files are sent (manifest.json in the bucket); `/version.json` on the link shows the commit and time. Bucket `kib-packed-test` on Harry's Cloudflare; Cloudflare's own file hosting (wrangler assets) is refused through the session proxy, so storage is used. Test hooks are ON in this build (never a store build). Delete the bucket and the API token when the testing is done. Fallback: Actions tab, "Publish test link", Run workflow (needs four repo secrets, see the workflow's first lines).

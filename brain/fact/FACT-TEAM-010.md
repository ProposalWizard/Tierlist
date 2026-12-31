---
id: FACT-TEAM-010
type: fact
client: team
tags: [data, admin, client-kib, team]
status: live
date: 2026-12-30
source: "lib/hub/server.ts:1-5"
summary: Game hub (/hq, its own place, not part of admin or Marketing) shows game areas, who is on what and yes/no questions; each person's own Claude connects with a private address made on that page. No new tables.
---
Harry, 30 Dec 2026: "create an admin hub... with a claude connector", kept simple for Pro plans ("meh that seems overcomplicated"), "build the version for me". Jobs are the Team board's (team_tasks + team/jobs.json); each person's connector key (hashed) and current job line are in their account's app_metadata. Code: lib/hub/, app/api/hub/mcp/[key]. Added the same day ("Both - make it all"): a Screens wall (pictures and clips each chat sends with show_screen, stored as files under hub/ in the tierlist-images bucket) and a walkable 3D office (lib/hub/office.ts) where the others show as they walk. Not built: a Run button, Grok, live-site tools.

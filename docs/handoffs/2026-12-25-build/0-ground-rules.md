# Ground rules for every builder (25 Dec 2026)

Harry's order, 25 Dec: build the story mode as its own mode, put the approved way of talking into every line in the game, build the skill moves, fix the match camera, lift the 3D people, keep it fast on every screen. "Don't stop. Don't ask questions." So: decide, build, check, report. He is not a coder.

## Where you work
- Only in YOUR workspace, `/home/user/wt/<lane>` (its own branch, `wt-<lane>`). Never edit `/home/user/Tierlist` or another lane's folder. `cd` there in every command: your shell may start somewhere else.
- Commit small and often on your branch. **Never push, never merge, never switch branch.** The lead merges.
- Only edit files your brief says are yours. Need a change in somebody else's file? Write it in your report, or add a tiny optional prop if there is no other way, and say so.
- Commit messages end with these two lines:
  ```
  Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EW1dWGqs9qnxenb5AdJP34
  ```
  No model names anywhere else in files. Never commit `.env.local`, `lib/teamRoom/brainBundle.json` or `assetVersions.ts` if a tool rewrote them (`git checkout --` them), or anyone's downloaded video, picture or transcript.

## The machine is shared (4 processors, no graphics chip, 15 GB)
- One local site for your lane, on your own port: `cd /home/user/wt/<lane> && NEXT_PUBLIC_SUPABASE_URL=https://placeholder.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=placeholder nice -n 10 npx next dev -p <port>` in the background. Stop it by its process id when you will not need it for ten minutes. Never kill by name.
- **Memory is short** (a site was killed on 25 Dec with five open at once). Start yours with `NODE_OPTIONS=--max-old-space-size=2200`, restart it when it passes about 3 GB (`ps -o rss= -p <pid>`), and stop it while you write code for more than a few minutes. Take pictures in batches.
- **Take turns on the two heavy things** (three builders share this machine). Put these in front of the command:
  - every browser or 3D picture run: `flock -w 600 /home/user/wt/gl.lock nice -n 10 node …` (hold it for two minutes at most, then let go);
  - every whole-project type check: `flock -w 900 /home/user/wt/tsc.lock …`, and only when a piece is finished, not after every edit.
- One browser at a time, `nice -n 10`. Playwright is installed (`require('playwright')`); launch with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`. A 3D scene takes about 30 to 60 s to appear here. Wait for the page to be live before you click (server HTML shows first), and close the cookie box ("No thanks").
- Each check about a minute. Run independent checks side by side, but never more than two heavy ones.
- 3D picks its quality from the device, and this machine reads as weak. Phones get **Medium**: open pages with `?q=medium` (or set `localStorage['star-3d-quality']='medium'` before the page loads) so you judge what Harry will see. Check Low once at the end.
- No graphics chip: read draw calls, triangles and percentages, never milliseconds. Nobody has seen any of this on a phone: say so.

## Rules that never move
- Search the Brain first: `grep -i "<word>" brain/_index*.md`, open the note, cite its code.
- People, keeper, ball and goal never change size (RUL-3D-006). No body part through another (RUL-3D-005). Every GLTFLoader uses `withMeshopt` (RUL-3D-007).
- Anything that plays football mounts `EnginePlay` / `EngineFeature`, never a copy (RUL-ENG-002). Never touch `scripts/one-engine-guard.mjs`. A change to `canvasEngine.ts` or `CanvasMatch.tsx` must be additive and off by default, and you say so in your report (PRO-ENG-001).
- Decide, don't toggle: the new way IS the game, no New/Old switch (RUL-UI-001). Existing switches stay.
- Do not touch: `lib/star/loading/`, the boot intro, `garden3d/sceneOld.ts`, `components/star/legacy/`, `Podium3D.tsx`, `lib/star/life/flag.ts`.
- Another chat is changing: `squadData.ts`, `leoUpdate.ts`, `signingTalk.ts`, `breakingNews.ts`, `BreakingNews.tsx`, `energy.ts`, `careerFlow.ts`, `week.ts`, shop data, `tuning.ts`, Home. Leave those alone. `app/star-dev/page.tsx`: small additions only.
- Old saves must still load. Invented people, clubs and brands only.

## Look at the picture, not only at your own item
Harry, 25 Dec, on a match picture: "instantly, why are the players so BRIGHT, these are things you need to look at." Before you hand anything over, look at the whole picture as he will: Is anything blown out to white, or lost in the dark? Do the men sit in the same light as the grass? Is a face readable? Does any colour look wrong (red gone pink, skin gone yellow or grey)? Is anything floating, cut off, or covering what matters? Fix it, or list it.

## Before you say done
1. Look at your own work: real pictures at 390x844, 844x390, 1440x900 (and 1920x1080 for a full screen). Open every picture yourself. If it looks wrong, it is wrong.
2. `NODE_OPTIONS=--max-old-space-size=3000 npx tsc --noEmit -p tsconfig.json` (clean for your files), `node scripts/one-engine-guard.mjs`, and the tests for what you touched (`npm run -s test:star <words>`).
3. Commit.

## Your report (short, plain English)
What a player will notice · what you SAW in pictures (give full file paths) · what you MEASURED · what you did not check · what you would do next. No tour of the code. If something failed, say so first.

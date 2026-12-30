# The hub (the website itself): what is left to build

Read [START](https://github.com/ProposalWizard/Tierlist/blob/Harry/docs/marketing/handover/START.md) first. Written 29 December 2026. Code is in `hub/` on branch `Harry`.
Read `hub/docs/start-here.md`, `BUILDING.md`, `TRAPS.md` and `.claude/skills/ui-house-style/SKILL.md` before changing anything.

## Harry's open asks, most wanted first
1. Put the 36 finished 3D shorts in the hub on Edits (Cloudflare bucket `kib-marketing`, folder `shorts3d-farm/out/`, read only; hub short number = 165 + episode).
2. Facebook: a NEW Page called Knowitball (never touch or automate the 7.2K personal profile). Guide him one step at a time; Meta keys are added on the site under Settings, App keys.
3. Plan page: YouTube clearly apart from short form (`FORMATS` in `hub/shared/lists.ts`), a picture on every video made or not; show him looks as pictures first.
4. Grok bot plugged in (a person makes its key on the site).
5. Harry's own profile proven with several accounts per platform; nothing crosses between profiles.

## Before and after a change
- Type checks: `npx tsc -p tsconfig.worker.json --noEmit` and `npx tsc -p tsconfig.json --noEmit`. Tests: `npx vitest run` (about 1,900).
- Practice copy: `node scripts/dev.mjs --data noon --pretend`.
- Real site: `node scripts/deploy.mjs --quick` with Harry's Cloudflare access. Not while a post is getting ready.
- Storage steps in `hub/worker/core/schema.ts` that are live never change; add new ones at the end.

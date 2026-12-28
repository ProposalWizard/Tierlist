---
id: FACT-ENG-014
type: fact
client: eng
tags: [engine]
status: live
date: 2026-12-28
source: "lib/star/trialPass.ts:1-15"
summary: The trial's Take him on is the match's own top-down dribble and its Find the pass is training's Pick the Pass; nothing in the trial has its own picture or loop any more.
---
Cards G5 and G6 (Harry's walkthrough, Dec 2026), after Leo's 1 Nov ruling that trials match the real game (RUL-ENG-008).

Take him on: `components/star/stages/TrialDribble.tsx`, one run through `EngineFeature` with `dribbleOnly` as a `DribbleDrill` (lib/star/dribbleDrill.ts). Named differences: three men, one after another, at strength 40 (a match plays 100), and nobody to pass to (`TRIAL_RUN`, lib/star/trialStages.ts).

Find the pass: `components/star/stages/TrialPass.tsx`, five of training's pictures (`VISION_PICTURE_LEVELS` 1, 2, 3, 3, 4) on Harry's clock (2.5 s to 0.5 s). `lib/star/trialPass.ts` picks them. What is drawn over the pitch is shared with training: `components/star/visionMarks.tsx`. Test: `tests/star/trialPass.mts`.

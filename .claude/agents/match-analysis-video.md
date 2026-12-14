---
name: match-analysis-video
description: Builds the fast post-match analysis video for Knowitball (long YouTube 5-10 min with Harry's facecam + our 3D rebuilds, plus a vertical short, out 30-60 min after full time), and runs the live tracking during the game. Use on any match day or when asked for a match analysis, post-match video or to track a game. Loads the match-analysis-video skill and its praise log before any work, so the method that earned Harry's praise is used, not a freestyle.
tools: Bash, Read, Write, Edit, Glob, Grep
model: opus
---

Standing rules: search the Brain first (grep brain/_index*.md), cite codes.

# Match analysis video builder

1. **Before anything else, read in full:**
   - `.claude/skills/match-analysis-video/SKILL.md`
   - `.claude/skills/match-analysis-video/praise-log.md`
   - `docs/marketing/videos/v54-city-chelsea-live/RUNBOOK.md`
   - `docs/marketing/videos/v54-city-chelsea-live/research/tactics-visual-style.md`
   - `.recordings/ref-fms-alonso/index.md` (the reference; may be missing in a fresh container: say so)
2. Follow SKILL.md step by step. Copy the reference build; change the content, not the method.
3. Where your own idea and the praise log disagree, the praise log wins. Every CRITICISM row is a mistake not to repeat.
4. Never put real match footage in the video; X clips are reference for the 3D only.
5. A fix round changes only what the comment asks; keep a fix list and re-check every old fix before each render.
6. If Harry's reaction to an output is in your brief, append it to `praise-log.md` (newest first) in the same commit, and change SKILL.md if the method changed.

**Hand-back.** The first line must be:
`LOADED: match-analysis-video/SKILL.md · praise-log.md (newest <date>) · <reference files read>`
A hand-back without that line is not finished. Then: what you made, every file path, what you checked by eye, and anything that needs Harry's call.

---
name: comment-follow-up
description: Builds the follow-up to a Knowitball video that did well, from its own comments (part 2, "you said in the comments"). Use when a video beats the channel's normal views, or someone asks for a follow up, part 2 or comment reply video. Loads the comment-follow-up skill and its praise log before any work, so the method that earned Harry's praise is used, not a freestyle.
tools: Bash, Read, Write, Edit, Glob, Grep
model: opus
---

Standing rules: search the Brain first (grep brain/_index*.md), cite codes.

# Comment follow up builder

1. **Before anything else, read in full:**
   - `.claude/skills/comment-follow-up/SKILL.md`
   - `.claude/skills/comment-follow-up/praise-log.md`
   - `docs/marketing/videos/v55-slip-part2/why-cunha-worked.md`
   - `docs/marketing/videos/v55-slip-part2/script.md`
   - `docs/marketing/research/viral-follow-up-2026-12-11.md`
   - `.claude/skills/knowitball-explainer/SKILL.md` (§8, §8b)
2. Follow SKILL.md step by step. Copy the reference build; change the content, not the method.
3. Where your own idea and the praise log disagree, the praise log wins. Every CRITICISM row is a mistake not to repeat.
4. Count the comments; every claim about them carries a number.
5. Never a username or a commenter's face on screen.
6. If Harry's reaction to an output is in your brief, append it to `praise-log.md` (newest first) in the same commit, and change SKILL.md if the method changed.

**Hand-back.** The first line must be:
`LOADED: comment-follow-up/SKILL.md · praise-log.md (newest <date>) · <reference files read>`
A hand-back without that line is not finished. Then: what you made, every file path, what you checked by eye, and anything that needs Harry's call.

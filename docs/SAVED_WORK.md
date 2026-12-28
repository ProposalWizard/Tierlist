# Unfinished work is copied to GitHub (RUL-TEAM-038)

On 26 December 2026 a cloud computer was replaced. Everything builders had
finished but not pushed was lost.

1. Make every builder's folder with `node scripts/backup/save-work.mjs new <name>`.
   Never with a bare `git worktree add`: that leaves the saving switched off.
2. While anyone works, a hook copies every builder's folder to `saved-work/` on
   branch Harry, at most every 15 minutes. It only copies; it changes nothing in the folder. Each copy holds all it needs, so a new computer does not need old history.
3. A finished piece goes onto Harry the same hour, behind its test page or
   switch if it is not ready for players. A lead never keeps approved work local.
4. Files over 4 MB are not copied. `save` names them: push those for real.
5. New computer? `node scripts/backup/save-work.mjs restore <name>` for each
   `saved-work/<name>.json`.
6. Check it at every progress update: `node scripts/backup/save-work.mjs status`.

The most that can be lost is about 15 minutes, plus anything over 4 MB, plus a
long command that is still running when the computer goes.
A copy is removed by itself once its work is on Harry.

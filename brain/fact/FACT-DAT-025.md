---
id: FACT-DAT-025
type: fact
client: dat
tags: [career, data]
status: live
date: 2026-12-25
source: "lib/star/accountHistory.ts:1-12"
summary: Career save backups can live with the account once star_career_history.sql runs (PENDING); saves that won't open, a refresh mid match and the save bars each have one file.
---
Built 25 Dec 2026 (cards D1 to D11), on Harry only. Where each part lives:
- Backups with the account: `supabase/migrations/star_career_history.sql` (PENDING, not run; 5 per slot, 30 days, 400 rows in all), `/api/star/career/history`, `lib/star/accountHistory.ts` (server), `lib/star/accountBackups.ts` (device). No table = the game asks once and sends nothing. A deleted slot's last career is listed from its tombstone even without the table.
- A delete always keeps a copy first (`lib/star/keepCopyThen.ts`): this device, else the account, else the player is asked.
- A save that won't open is never called empty and never written over: `unopenedSave`, `safeToWrite`, `keepUnopenedFirst` in `lib/star/storage.ts`; card `components/star/SaveWontOpen.tsx`.
- Only Save 1 picks up a signed-out career or a pre-account save (`claimOldSaves`, storage.ts).
- All save bars: `components/star/SaveBars.tsx`, words in `lib/star/saveBarWords.ts`. Add a new one there, never a new banner.
- A match cut off by a refresh: `lib/star/matchMark.ts` (its own key, never in the save); `matchRunning()` says if a match is on.
- "Saved just now" lines: `saveTimes` in storage.ts. Browser asked to protect storage: `lib/star/keepStorage.ts`.
- The save code box shows only when `moveSavesShown()` says (set `PHONE_APP_OUT` at the app launch).
Tests: saveSlots, saveWontOpen, matchMark, saveBars, keepStorage, saveTimes, moveSavesShown, accountBackups.

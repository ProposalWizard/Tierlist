# Frozen originals of four screens (1 Dec 2026). Do not restyle.

Mikey, 1 Dec 2026: *"save the original versions of these ... very well,
because there is quite a high likelihood that we might go back to a lot of
them."* On that day the Stats page (with Records, Achievements, Contract), the
Shop, Training and the Store moved to the League page's look (RUL-UI-015).
The files here are the screens exactly as they were the day before.

## Go back to one screen (about 10 seconds)

Open `lib/star/screenLooks.ts` and change that screen's word from `"new"` to
`"old"`. One word, one screen, nothing else to touch.

| Word in `SCREEN_LOOKS` | Frozen original here | Goes with it |
|---|---|---|
| `stats` | `StatsTabs.tsx` | `ContractPaper.tsx` (the cream paper) and `AchievementWall.tsx` (the gold wall), which the old Stats page uses |
| `shop` | `MenuShop.tsx` | `components/star/shop/menuShop.css` (not moved, not touched) |
| `training` | `SkillsScreen.tsx` | `app/star-dev/page.tsx` gives the page its green pitch backdrop again |
| `store` | `StoreView.tsx` | |

Say "go back to the previous design for the shop" and a session does exactly that.

## What these files are

- Byte copies of the originals, with only the `import` lines changed (and, in `SkillsScreen.tsx`, the one line that hides the paused Aerial drill, merged in from another chat on 1 Dec 2026) to point at
  the shared parts (`../ui`, `../screenKit`, `../ClubBadge` and so on) and at each
  other. Nothing else was edited.
- They still use the shared parts (`ClubCard`, `PlayerCard`, `PressButton`,
  `lib/star/...`). Those are only ever added to, not changed, so these keep
  compiling. If a shared part ever changes in a way that breaks one, fix the
  import or the part, not the look.
- `SegTabs` (`components/star/screenKit.tsx`) gained optional props (`tight`,
  `itemAttr`) for the new looks; the old looks do not use them.
- The glass skin lost every live blur on 1 Dec 2026 (FACT-UI-030). That applies to
  the old looks too, because it is one rule for the whole skin.

## Another way back

Commit `95077069` on branch `Mikey` is the whole game before the restyle. Any file
can be read from it with `git show 95077069:components/star/StatsTabs.tsx`. (A git
tag could not be pushed from the cloud session, so there is no tag.)

## Not a Settings row

On purpose (RUL-UI-001: decided looks get no New | Old switch). The switch is a
line for the team, not for players.

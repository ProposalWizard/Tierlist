---
id: FACT-UI-064
type: fact
client: ui
tags: [ui, team]
status: superseded
superseded_by: FACT-UI-068
date: 2026-12-29
source: "lib/star/settings/look.ts:1-30"
summary: The new Settings (account and saves first, four one-tap switches, four groups, Team tools for the team only) is built in three looks and OFF until Harry picks; one line in lib/star/settings/look.ts puts it in the game. Every setting keeps its saved value.
---
Built 29 Dec 2026 (card C4, Harry: "saves should have it's own setting section with account settings (settings needs a complete overhaul anyway)"), on Harry only.
- The switch: `SETTINGS_LOOK` in `lib/star/settings/look.ts` ("ground", "pictures", "colours"; null = the Settings of today). See them at `/star-settings-dev`; "In my game" there tries one in the real game on that device only.
- One switch covers all three places: Settings in a career, Settings on the main menu, the gear over a held match.
- What is on which page, and where every old row went and who asked for it: `lib/star/settings/pages.ts` (`OLD_ROWS`, 56 rows). How each setting is read and saved: `device.ts`, which calls the game's own functions; nothing is stored anywhere new.
- Team tools (`TeamTools` in `components/star/SettingsScreen.tsx`) holds the Updates switches, speed readout, transition clips and the Dev tab, for testers and admins. A player who once turned an Updates switch on gets one button in Match, "Turn off old test switches".
- Delete my account is drawn and does nothing (`DELETE_ACCOUNT_READY` false hides it in the game). It needs: a server job with the service key that checks who is asking; a 30-day waiting time and a daily clean-up; the full list of what is held for a person (careers and their history, Hall of Fame, name, XP, tierlists, pictures); a rule for gems people paid for; a public web page to ask from (Google Play wants one); and Harry's or Mikey's yes.
- Not in the new page: the old top bar with energy and money, and its "?" button.
Test: `tests/star/settingsHome.mts`.

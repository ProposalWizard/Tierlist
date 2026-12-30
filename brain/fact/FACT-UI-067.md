---
id: FACT-UI-067
type: fact
client: ui
tags: [ui, career]
status: live
date: 2026-12-30
source: "lib/star/settings/look.ts:1-20"
summary: Settings is the new page for everyone (main menu, in a career, over a paused match); picture tiles, with your own ground behind the account and saves pages. The old Settings screens and the third look are gone.
---
Built 30 Dec 2026 (card C4, Harry: "use picture tiles but for the account and saves screen use 'your ground' version", RUL-UI-022), on Harry only.
- Which page has which look: `lookOf` in `lib/star/settings/look.ts`. The ground picture is always there under the solid tiles, so Account and saves opens on the tap's own frame with nothing to load. See it at `/star-settings-dev`.
- Account and saves on a phone: your player at the top, the cards from the bottom up. On a computer: the title stays where it was, the cards take the left, your player stands on the right.
- What is on which page, and where every old row went and who asked for it: `lib/star/settings/pages.ts` (`OLD_ROWS`). How each setting is read and saved: `device.ts`, which calls the game's own functions; nothing is stored anywhere new.
- Team tools (`TeamTools` in `components/star/SettingsScreen.tsx`) holds the Updates switches, speed readout, transition clips and the developer tools, for testers and admins. A player who once turned an Updates switch on gets one button in Match, "Turn off old test switches".
- Delete my account is drawn and does nothing (`DELETE_ACCOUNT_READY` false hides it in the game). It needs: a server job with the service key that checks who is asking; a 30-day waiting time and a daily clean-up; the full list of what is held for a person (careers and their history, Hall of Fame, name, XP, tierlists, pictures); a rule for gems people paid for; a public web page to ask from (Google Play wants one); and Harry's or Mikey's yes.
- Went with the old page: its bar with energy and money, and its "?" button. The photo picker and the two face editors had already been hidden (photo faces are off for everyone, FACT-UI-015); their screens are still in the code for the photo revamp and need a new row in Your player then.
- The Old UI keeps its own frozen Settings (`components/star/legacy/`).
Test: `tests/star/settingsHome.mts`.

# Mind the Window: the phone app

The same game as `/mind-the-window`, packed inside an iPhone app and an Android app. Everything is in the download: it plays with no signal. No accounts, no adverts, no tracking.

| | |
|---|---|
| App id, both stores | `uk.co.knowitball.mindthewindow` |
| The one thing for sale | `uk.co.knowitball.mindthewindow.allworlds`, bought once, opens every world after the first two |
| How many worlds are free | `FREE` in `components/toss/shell.ts` |
| Store words and pictures | `store/listing.md`, `store/screens/` (1320 x 2868), `store/icon.png` |
| Privacy and help page | `app/legal/mind-the-window/page.tsx` |

**Pieces**
- `src/app.js` starts the game and gives it a "shell" (buzz, save, shop). `src/till.js` is the shop: it talks to Apple or Google on the phone, no server.
- `scripts/build-www.mjs` packs the game into `www/`. `scripts/icons.mjs` makes every icon size.
- `ios/` and `android/` are the two app projects.

**Build it** (Node 24 or newer)
```bash
npm ci && cd mobile-toss && npm ci
node test/till.mjs && node scripts/build-www.mjs && npx cap sync
cd android && ./gradlew assembleDebug   # the Android install file
```
The iPhone app needs a Mac: `codemagic.yaml` (repo root), workflow "Mind the Window, iPhone -> TestFlight". Not run yet.

**Checked so far:** the game inside `www/` in a phone-size browser, the shop's answers (`test/till.mjs`: yes, no, waiting, refund, offline, restore), and the Android file builds. **Not checked:** a real phone, a real payment, the iPhone build.

# Handoff: Mo and Barry (knowitball.co.uk/mb), 26 Dec 2026

## For
Leo's brother and his Claude, to carry on the game. From Leo's chat.

## The goal in one line
An online two-player run-and-jump game for Leo and his brother, inspired by how good the Wii platformers feel. Leo: "a professional triple a level game".
**It is our own original game:** own name, characters, story, art, look, levels, music. Learn from the craft of others; never rebuild Nintendo's characters, levels, items, look or music, not even with small changes.

## Where it stands (round 7, live 26 Dec)
| | |
|---|---|
| ✓ Live | Two worlds of 8 places, story, walked map, 48 seeds, bosses with a health bar |
| ✓ Live | Lives and continues, tap to carry, spin to throw, bean and coats, wide view, shared view |
| ✓ Live | Pairs game and gift pot played by climbing a trellis |
| ✓ Live | New drawn look, small see-through controls |
| ✓ Live | Voice with a second route. Tested about 1 minute in test browsers, never on two real phones |
| ✗ Not checked | Real phones, music and voice by ear |
| ✗ Not started | Four players, world 3, races between the two players |

## Decisions already made
- "it should be our own game, but ... heavily inspired" (playtest reply, 26 Dec).
- "the main fun me and my brother has is seeing who can have the least continues" (Leo, 25 Dec).
- "sharp clear defined simple graphics"; "a proper good game that we happen to be playing on the phone, not a phone game" (Leo, 26 Dec).
- Mini-games are played with the character, never "one click ui bullshit" (Leo, 26 Dec).
- Voice has to be "PUBLISH READY" (Leo, 26 Dec).
- The first 16 places stay in Settings only, not in the story (playtest, 26 Dec).
- One patch note for the whole game: 0.166, updated each round (RUL-TEAM-034).

## Open questions
- Did the voice cut out in round 7? Ask first: it was the top complaint twice.
- Does the new look feel right, and are the smaller buttons easy to hit? Ask for screenshots.
- Four players? Recommended: later. It needs two more characters, wider ledges, a wider camera and voice for four.

## Next steps
1. Play round 7 on two phones for a full session. Write down when the voice cuts out, and on wifi or mobile signal.
2. Fix whatever that finds, voice first.
3. Look at every place, boss and item on a phone, and fix anything that still looks cheap.
4. Then new things: races, a hidden exit with a secret path, a third world in the clouds.

## Where things are
- Repo `ProposalWizard/Tierlist`. Everything is on `main` (round 7 = pull request 862). Leo's branch is `Leo`; work on your own branch.
- Game: `app/mb`, `components/mb`, `lib/mb`. Start with `tools/mb/README.md` and Brain note FACT-KIB-026.
- `lib/mb`: `sim.ts` rules, `worlds.ts` story places, `duo.ts` online, `voice.ts` + `relay.ts` voice, `trellis.ts` mini-games, `map.ts` + `mapview.ts` map, `ink.ts` + `garden.ts` + `view.ts` look, `cast.ts` characters.
- Tests: `npx tsx tests/mb/<name>.mts`. Voice: `node scripts/mb/voice-soak.mjs 60 block`.
- Patch note page: `patch-notes/pages/0.166/index.html`. Screen rules: `.claude/skills/ui-house-style/SKILL.md`.
- Every message from the chat: `docs/handoffs/2026-12-26-mo-and-barry/full-chat.md`.

## Watch out for
- Change the rules or places? Raise `VERSION` in `duo.ts`, and both players must refresh.
- After changing a place, run `tests/mb/levels.mts <number>`: it proves the bell and seeds can be reached. Place 19 needs `19 x 1` to find its last seed.
- `tsc` and the full build must pass before merging. Merging to `main` puts it live in 8 to 25 minutes.
- Only the team and testers can open `/mb` (Admin → Testers).
- Saves are on each phone, not in an account.
- Leo's reference video is not in the repo. Never add it, or pictures from it.

## Still running
Nothing.

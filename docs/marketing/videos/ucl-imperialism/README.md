# Champions League 2026/27 Imperialism

**Before any 3D filming, turn these on (all are off unless asked for, found on 25 Dec 2026 on the Premier League war):**

```
export IMP_DIVE=1 IMP_WARM=1 IMP_FOUL=1 IMP_REF=1
```
- `IMP_DIVE=1`: the keeper dives the way the ball goes. Without it left and right are swapped: he runs past the ball's line, sometimes outside
  the post, and then dives back through the ball (`match3d/moves/generate.mjs`). It also lets him guess right on one of three scored penalties of a shootout.
- `IMP_WARM=1`: no flash. The first picture of a clip has no shadows yet (30% brighter) and the first one after a camera cut has a dark stand,
  each for one picture. With this on, that picture is drawn twice and the first is thrown away (`match3d/moves/film-moves.mjs`).
- `IMP_FOUL=1`: a red card clip shows the red card, the fouled man stays down, and the referee is seen at the VAR screen.
- `IMP_REF=1`: the referee is never in the colour of a team or of the keeper at that end.
- **Joining pictures into a clip: never with a list of times** (`-f concat` with `duration 0.0333`). ffmpeg rounds those to 25 a second, so one
  picture in six is shown twice and another is lost: a stutter all the way through. `inRow()` in `video/batch3d.mjs` puts one numbered file per
  frame in a folder and reads them with `-framerate 30`. It is always on. A new script must do the same, or send the pictures straight in
  (`-f image2pipe -framerate 30`).
- **Advertising boards** go dark and striped from about 40 m away. In your own build of the 3D page change `translate(0,0,.091)` to
  `translate(0,0,.13)` after bundling, as `pl-past-present-imperialism/video/build-look3d.mjs` does. Do not change the game's file (`lib/star/style3d/real/arena.ts`).
- **Fair men's faces** (blond, ginger, dyed blond, light brown): without a fix they have yellow brows and yellow eye rims, and from a few metres
  away no eyes at all. The game paints everything its mask calls hair flat in the hair colour, and the line round the eyes is hair in that mask.
  In your own build paint again after `hairM *= 1.0 - eyeRing;`: the block `dark` in `pl-past-present-imperialism/video/build-look3d.mjs`, copied as
  it is. Do not change the game's file (`lib/star/style3d/toon/shader.ts`). Clips that are already filmed: `node batch3d.mjs <seed> --faces=40` throws
  away only those from before the new page where such a face is over 40 pixels high at 1080p, `--faces=0` only counts them.
- Clips filmed before 25 Dec 2026 have all of these faults: film them again, do not mix old and new.

36 real league-phase clubs on one map. A wheel picks the attacker, an arrow picks the target,
one match decides it, the winner takes the land and steals a player. Last club standing wins.

Harry records BLIND: he must not see the result before he reacts. So:
- `pick.mjs` runs the war 1,000 times and locks the most dramatic run (upsets, a rebellion,
  a close final, a surprise-but-credible winner). Only its seed is in git (`locked-seed.txt`);
  the full run is rebuilt into `SPOILER-locked/` (git-ignored). Never paste it in chat.
- Style tests use a different seed (seed 1), so nothing shown before recording is the real war.

Files: `engine.mjs` (rules + score model from lib/star/season.ts), `pick.mjs` (1,000 runs + drama
score), `render.html` (the frame drawer), `render.mjs` (Chromium frames into ffmpeg),
`data/squads.json` (FC 27 squads from sofifa_players; FC 26 for LASK and Viking;
Slovan and Sabah from Wikipedia + UEFA squad pages, ratings estimated).

Rules (Claude, the referee): home bonus +2 · overstretch from 5 lands · giant-killer steals two ·
rebellion chance 7% for empires of 6+ lands.

## Before the war is locked for good (do this about 15 January, after the first half of the window)
Read by eye on 25 Dec: all 36 line-ups are in sensible positions and nobody is without one. These need fixing first:
1. **Men who are not in the squad any more, or never play.** The FC 27 data puts club legends in some squads. Take out: Hakan Şükür (Galatasaray),
   Emre Belözoğlu (Fenerbahçe, he is the coach), Diego Ribas da Cunha (Fenerbahçe), Mariano (Galatasaray). Check: Dušan Tadić (Fenerbahçe),
   Eran Zahavi and Alassane Pléa (PSV), Jérôme Boateng (LASK), Erik Lamela (AEK), Yann Sommer (Club Brugge), Olivier Giroud (Lille).
2. **Every starting eleven against the club's own squad page**, with January moves, and every manager (Feyenoord's is an interim).
3. **Names as fans say them.** The screen shows everything after the first word, so "Pedro Victor Delmino da Silva" is wrong and "Pedrinho" is right.
   Known: Josvo Gvardiol = Joško Gvardiol, Rui Tiago Dantas da Silva = Rui Silva, Marcus Wendel Valle da Silva = Wendel, Eduardo Filipe Quaresma =
   Eduardo Quaresma, Alberto Oliveira Baio = Alberto Costa, Gabriel Veiga = Gabri Veiga, Santiago Veiga (Villarreal) = Santi Comesaña, Tiago Carvalho
   Santos = Tiago Santos, André-Franck Zambo Anguissa = Frank Anguissa, Juan Camilo Hernández = Cucho Hernández, Luan Peres Petroni = Luan Peres,
   Nélson Cabral Semedo = Nélson Semedo, Rômulo José Cardoso = Rômulo, all the "R. Calafiori" style names, and every double space.
   Rename in squads.json, likeness.json, managers.json and positions-patch.json together.
4. No joke, fact or thumbnail about a man with a conviction or an open criminal case. He can be in his squad; he is not the story.
5. **Pace, from the 224k Russian one** (`docs/marketing/research/ref-breakdowns/D1.md`). The Premier League film gets these first, so copy them from it:
   a few long games picked by rule and the rest about 8 s · result and steal on one card · the rules shown as the first real spin, football by 0:20 ·
   a row of badges for a man who keeps being stolen · the final as the longest game. The code is shared, so it is one line:
   `usePlan({ late: true, uneven: true, facts })`, once the Premier League film looks right on screen. Tried on two practice wars, nothing saved: 23:53 and
   21:37 long, 7 s between games, 100 s of football in the final.
   - **Two true facts for each of the 36 clubs** (`data/facts.json`), said over the football. The slowest job, so it starts first.
   - **The rules are the first real spin.** His football starts at 0:19, ours at 0:37, and still 0:34 after the switch.
   - **Our own 3D man in the new shirt for 1.5 s** when a big name is stolen. He does this about 23 times.
6. **All 36 are really in.** Sabah and Slovan are not in FC 27, so he swapped them for two other clubs. We didn't: say it in the first minute.

# Champions League 2026/27 Imperialism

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

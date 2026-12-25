// The order of the film.
import { planGame, gameScene, febScene, beforeLast, lastDayScene } from "./scenes-season.mjs";
import { hook, nobody, rules, plan, compare, january } from "./scenes-start.mjs";
import { results, verdict, why, asked, ending } from "./scenes-end.mjs";
export function scenes(S, o) {
  const shouted = new Set(), games = []; let prev = ""; for (let i = 0; i < 21; i++) { const p = planGame(S, i, { ...o, shouted, slow: i < 3, prev, cap: S.caps[i] }); games.push(gameScene(S, p)); prev = S.caps[i]; }
  const last = lastDayScene(S, { ...o, shouted }), v = verdict(S), g = o.goals.find(j => j.us && j.game < 21) || o.goals[0], c = g && o.clips[g.id];   // three quick looks at what is coming, none of them shows how it ends
  const teaser = [c ? { big: "22 GAMES", need: t => [{ file: c.file, n: Math.floor((c.strike - .35 + t) * 30), frames: c.frames }], draw: (x, t, img) => { const f = img?.[c.file]; if (f) x.drawImage(f, 0, 0, 1920, 1080); }, cues: [{ t: .35, s: "kick-hard", v: .5 }] } : { big: "22 GAMES", draw: (x, t) => games[3].draw(x, 1.2 + t * 2) }, { big: "ONE LAST DAY", draw: (x, t) => last.draw(x, 9 + t * 1.5) }, { big: "10,000 SEASONS", draw: (x, t) => v.draw(x, 11 + t * 3.4) }];
  return [hook(S, { teaser }), nobody(S), rules(S), plan(S, "a"), plan(S, "b"), compare(S), ...games.slice(0, 3), january(S, "a"), january(S, "b"), ...games.slice(3, 7), febScene(S), ...games.slice(7), beforeLast(S), last, results(S), v, why(S), asked(S), ending(S)].filter(Boolean);
}

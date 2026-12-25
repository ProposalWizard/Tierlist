// The order of the film. Football by the sixth second, game 1 at about 0:43. How long each game is on the screen is cut-rule.txt.
import { cutRule } from "./cutrule.mjs"; import { managers, gustGame, planGame, gameScene, planCard, cardScene, febScene, beforeLast, lastDayScene } from "./scenes-season.mjs";
import { hook, flash, nobody, rules, split, style, january, turn } from "./scenes-start.mjs";
import { results, verdict, series, why, asked, ending } from "./scenes-end.mjs";
export function scenes(S, o) {
  const { parts } = cutRule(S.R), bots = managers(S), shouted = new Set(), out = []; let T = 0, turnOf = 0; S.gust = gustGame(S); S.bots = bots;
  const put = (src, ...list) => { for (const s of list.flat()) if (s) { s.src = src; out.push(s); T += Math.round(s.d * 30) / 30; } }, start = (...l) => put("scenes-start", ...l), season = (...l) => put("scenes-season", ...l), end = (...l) => put("scenes-end", ...l);
  // the pictures behind the rules: three goals from three different games, never one of the last day
  const back = [], film = o.goals.filter(j => j.game < 21 && o.clips[j.id]?.file); for (const j of film) if (back.length < 3 && !back.some(b => b.game === j.game)) back.push(j);
  // football behind an AI's words: a goal United scored in that AI's own save, one we haven't used yet if there is one
  const seen = new Set(back.map(j => j.id)), behind = k => { const l = film.filter(j => j.us), j = l.find(q => q.side === k && !seen.has(q.id)) || l.find(q => !seen.has(q.id)) || l.find(q => q.side === k) || l[0]; if (!j) return null; seen.add(j.id); return o.clips[j.id]; };
  // after the last whistle: each plan's own goals for United, the last day's first. If a plan has fewer than two of its own on film, goals that went in in its save too
  const own = k => { const us = o.goals.filter(j => j.us && o.clips[j.id]?.file).sort((p, q) => q.game - p.game || q.m - p.m), mine = us.filter(j => j.side === k), also = us.filter(j => j.side !== k && j.tag.some(q => q.keys.includes(k))); return (mine.length > 1 ? mine : [...mine, ...also]).map(j => o.clips[j.id]); }, reel = { a: own("a"), b: own("b") };
  start(hook(S), flash(S, o.clips.open?.file ? o.clips.open : null), nobody(S), rules(S, back.map(j => o.clips[j.id])), split(S));
  for (const p of parts) { const first = p.card ? p.card[0] : p.game;
    if (first === 1) start(style(S, "a", behind("a"))); if (first === 2) start(style(S, "b", behind("b"))); if (first === 3) start(turn("january", "JANUARY", "The transfer window is open."), january(S, "a", behind("a")), january(S, "b", behind("b"))); if (first === 7) season(febScene(S));
    season(p.card ? cardScene(S, planCard(S, p.card, { ...o, bots, T, turn: turnOf++ })) : gameScene(S, planGame(S, p.game, { ...o, bots, T, shouted }))); }
  start(turn("the last day", "THE LAST DAY")); season(beforeLast(S, behind("a"))); season(lastDayScene(S, { ...o, bots, T, shouted })); end(results(S, reel), verdict(S), series(S), why(S, reel), asked(S, reel), ending(S)); return out;
}

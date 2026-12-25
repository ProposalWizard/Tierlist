// THE OPENING (24 Dec 2026). Measured fault: the old one took 1:56 to reach the first wheel and 2:11 to reach the first
// goal (Pazjor: 0:20 and 0:42). The new one is four spoken lines, then the wheel. The six rule pages are gone; each
// detail rule is one short caption the first time it happens (plan.mjs RULE_ONCE).
// This is the UCL war's opening. PL Past & Present gives its own in the same shape (config.mjs `opening`).
//   lines: what Harry says (recorded BEFORE) and how long each is on screen
//   duels: line 1, two men face to face, one pair after another          (club, name in data/squads.json, and the words on his plate when his surname will not do; checked below)
//   duelLook: for each duel, where the camera looks and where the V stands, in map pixels from the middle of the two badges (v: x, y, size; zoom: 1.75 unless said, closer when the pair is near the edge of the picture; apart: how much further out the two men stand)
//   pairs: line 2, neighbours on the map, checked against data/island-adj.json, with the men who stand for them
// The old opening is still there: IMP_OPENING=old (same segments, same ids, same files as before).
export const OPENING = process.env.IMP_OPENING === "old" ? "old" : "new";
export const RULE_LINE = "The wheel picks who attacks. Win, and you take their land and steal a player. Lose, and you're gone.";
export const UCL_OPENING = {
  lines: [
    { say: "Thirty six Champions League clubs are on this island. By the end there's one.", dur: 5.5 },
    { say: "Real Madrid are next door to Barcelona. Liverpool are next door to Man United. Either one could come up.", dur: 7.67 },
    { say: RULE_LINE, dur: 6.3 },
    { say: "Spin it.", dur: 1.4 },
  ],
  duels: [[["PSG", "Ousmane Dembélé"], ["Real Madrid", "Vinícius Júnior", "VINÍCIUS"]]],
  duelLook: [{ at: [10, 0], v: [46, 40, 95] }],
  pairs: [[["Real Madrid", "Kylian Mbappé"], ["Barcelona", "Lamine Yamal"]], [["Liverpool", "Virgil van Dijk"], ["Man United", "Bruno Fernandes"]]],
  title: ["36 CLUBS", "ONE SURVIVES"],
};
// another war swaps its own in (config.mjs), the way useWar swaps the war
let current = UCL_OPENING;
export const useOpening = o => { current = o; };
export const theOpening = () => current;
// every name must be in that club's squad and every neighbour pair must share a border, or the plan stops here
export function checkOpening(o, clubs, adj) {
  const at = k => { const i = clubs.findIndex(c => c.key === k); if (i < 0) throw new Error("opening: no club " + k); return i; };
  const man = ([k, n]) => { if (!clubs[at(k)].squad.some(p => p.name === n)) throw new Error(`opening: ${n} is not in ${k}'s squad`); };
  for (const d of [...(o.duels || []), ...(o.pairs || [])]) d.forEach(man);
  (o.sides || []).flat().forEach(man);
  for (const [a, b] of [...(o.duels || []), ...(o.pairs || [])]) if (o.neighbours !== false && !adj[at(a[0])].includes(at(b[0]))) throw new Error(`opening: ${a[0]} and ${b[0]} do not share a border`);
}
export const starsOf = o => { const seen = new Map(); for (const [i, s] of [...(o.duels || []), ...(o.pairs || []), ...(o.sides || [])].entries()) s.forEach(([club, name], j) => { const k = `${club}|${name}`; if (!seen.has(k)) seen.set(k, { club, name, side: o.sides && i >= (o.duels || []).length + (o.pairs || []).length ? (i - (o.duels || []).length - (o.pairs || []).length ? 1 : 0) : j }); }); return [...seen.values()]; };
export const starId = (club, name) => `${club}-${name}`.normalize("NFD").replace(/[^A-Za-z0-9]+/g, "_");

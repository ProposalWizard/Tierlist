/**
 * RUNNING COMMENTARY (card M14, Dec 2026): lines don't repeat inside a match or
 * come straight back in the next one, the other club has a name about half the
 * time, a line about the score is true when it is read, and "a" becomes "an".
 */
import { newMatch, stepInvolved, resolveScenario, type HiddenMatchState } from "../../lib/star/hiddenMatch";
import { matchInputsFor, simpleMatchSpec } from "../../lib/star/matchInputs";
import { fillClub, lineCode, pickFresh } from "../../lib/star/commentaryExtra";
import { ALL_SCORE_LINES, scoreLines, NIL_LINES_FROM } from "../../lib/star/commentaryScore";
import { mulberry32 } from "../../lib/star/season";
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } };
const { recentMatchLines, rememberMatchLines, MATCHES_REMEMBERED } = await import("../../lib/star/commentaryMemory");

const problems: string[] = [];
const check = (ok: boolean, what: string) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) problems.push(what); };

// ── a / an ──
check(fillClub("A {club} volley", "Arsenal") === "An Arsenal volley", "an Arsenal volley");
check(fillClub("Just a {club} throw", "Everton") === "Just an Everton throw" && fillClub("A {club} volley", "Coventry") === "A Coventry volley", "an Everton, a Coventry");

// ── one draw, never a repeat while a fresh one is left, then the oldest ──
{
  let draws = 0; const used: string[] = []; const seen: string[] = [];
  const rng = mulberry32(4);
  for (let i = 0; i < 6; i++) seen.push(pickFresh(["a", "b", "c", "d", "e"], () => { draws++; return rng(); }, used));
  check(draws === 6 && new Set(seen.slice(0, 5)).size === 5 && seen[5] === seen[0], "five lines, five different, then the first again");
}

// ── whole matches ──
const N = 300;
const inputs = matchInputsFor(simpleMatchSpec({ teamStrength: 75, oppStrength: 75, home: true, skill: 65, position: "ST" }));
let lines = 0, repeats = 0, shared = 0, oppLines = 0, oppNamed = 0, scoreSeen = 0, lies = 0;
let last = new Set<string>();
const tally = new Map<string, number>();
const heard = new Set<string>();
for (let m = 0; m < N; m++) {
  const rng = mulberry32(m * 7919 + 5);
  const st: HiddenMatchState = newMatch(rng);
  st.earlierLines = recentMatchLines();
  const seen = new Set<string>();
  while (st.minute < 93) {
    const u = st.userScore, o = st.oppScore;
    const { events, request } = stepInvolved(st, inputs, rng, 93);
    const moved = st.userScore !== u || st.oppScore !== o;
    for (const e of events) {
      if (e.isGoal) continue;
      lines++; heard.add(e.text);
      if (seen.has(e.text)) repeats++;
      seen.add(e.text);
      if (e.isOpponent) { oppLines++; if (e.text.includes("{club}")) oppNamed++; }
      if (ALL_SCORE_LINES.includes(e.text)) {
        scoreSeen++;
        const own = e.isOpponent ? st.oppScore : st.userScore, other = e.isOpponent ? st.userScore : st.oppScore;
        const ok = (["quiet", "miss"] as const).some((w) => scoreLines(w, own, other, e.minute).includes(e.text));
        if (!ok && !moved) lies++;
      }
    }
    if (request) resolveScenario(st, rng() < 0.2 ? "goal" : "saved");
  }
  seen.forEach((t) => { if (last.has(t)) { shared++; if (process.env.SHOW) tally.set(t, (tally.get(t) ?? 0) + 1); } });
  last = seen;
  rememberMatchLines(st.usedLines);
}
const f = (n: number) => (n / N).toFixed(2);
if (process.env.SHOW) console.log([...tally].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([t, n]) => `${n} ${t}`).join("\n"));
console.log(`   ${f(lines)} lines a match, ${f(repeats)} repeats inside it, ${f(shared)} shared with the match before, ${f(scoreSeen)} know the score`);
check(repeats / N < 0.5, `hardly any repeats inside a match (${f(repeats)}; 11.6 with the livelier match before this card)`);
check(shared / N < 4, `few lines from the match before (${f(shared)}; 13.3 before this card)`);
check(oppNamed / oppLines > 0.4 && oppNamed / oppLines < 0.75, `the other club is named in ${(100 * oppNamed / oppLines).toFixed(0)}% of its lines`);
check(scoreSeen / N > 3 && lies === 0, `lines about the score are true when read out (${lies} wrong)`);
check(ALL_SCORE_LINES.length >= 60 && new Set(ALL_SCORE_LINES).size === ALL_SCORE_LINES.length, `${ALL_SCORE_LINES.length} lines that know the score`);
check(ALL_SCORE_LINES.every((l) => l.includes("{club}") && !l.includes("—")), "every one names the club it is about");
check(ALL_SCORE_LINES.every((l) => heard.has(l)), `every one gets heard (${ALL_SCORE_LINES.filter((l) => !heard.has(l)).length} never)`);
check(scoreLines("quiet", 0, 0, NIL_LINES_FROM - 1).length === 0, "no 'still nil-nil' in the first minutes");
check(JSON.parse(store.get("star-commentary-recent")!).length === MATCHES_REMEMBERED && store.get("star-commentary-recent")!.length < 3000, `three matches remembered in ${store.get("star-commentary-recent")!.length} letters`);
check(lineCode("a") !== lineCode("b"), "codes differ");

// ── a re-run of a stretch reads out the same lines ──
{
  const st = newMatch(mulberry32(9)); const a: string[] = [], b: string[] = [];
  for (let i = 0; i < 30; i++) stepInvolved(st, inputs, mulberry32(100 + i), 93);
  const snap = { ...st };
  for (const out of [a, b]) { const s = { ...snap }, rng = mulberry32(77); for (let i = 0; i < 30; i++) out.push(...stepInvolved(s, inputs, rng, 93).events.map((e) => e.text)); }
  check(a.join("|") === b.join("|"), "run twice from the same point: the same lines");
}
// ── two legs: no lines about the score ──
{
  let n = 0;
  for (let m = 0; m < 40; m++) { const rng = mulberry32(m + 1), st = newMatch(rng); st.plainLines = true; while (st.minute < 93) { const r = stepInvolved(st, inputs, rng, 93); n += r.events.filter((e) => ALL_SCORE_LINES.includes(e.text)).length; if (r.request) resolveScenario(st, "saved"); } }
  check(n === 0, "a tie over two legs never says who is winning");
}
if (problems.length) { console.log(`${problems.length} problem(s)`); process.exit(1); }
console.log("commentary: all good");

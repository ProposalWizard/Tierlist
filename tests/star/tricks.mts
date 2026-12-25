/** Secret Free Roam (lib/star/play3d/tricks.ts, lib/secretGame.ts): the changes do what they say, stay inside limits, and only orders are heard. */
import { makeFreeRoam } from "../../lib/star/play3d/freeRoam";
import { skillsOf } from "../../lib/star/play3d/player";
import { KNOBS, NORMAL, TRICK_NAMES, cleanTricks, isNormal, withTricks, type Tricks } from "../../lib/star/play3d/tricks";
import { Hear, PRESETS, SECRET_SYSTEM, backupWords, changeText, cleanCode, newCode, readChange, readOn, readSet } from "../../lib/secretGame";
import { askIn, tidyNames } from "../../lib/liveTalk";
import { execSync } from "node:child_process";

let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${what}`); };
const eq = (a: unknown, b: unknown, what: string) => check(JSON.stringify(a) === JSON.stringify(b), `${what}${JSON.stringify(a) === JSON.stringify(b) ? "" : `: got ${JSON.stringify(a)}`}`);

const game = (seed: number, t?: Partial<Tricks>) => {
  const g = makeFreeRoam({ seed, you: { id: "you", name: "You", skills: skillsOf(75) }, mates: [0, 1].map((i) => ({ id: `m${i}`, name: `M${i}`, skills: skillsOf(65) })), endless: true });
  if (t) g.world.setTricks(withTricks(NORMAL, t));
  return g;
};
/** `n` shots from 18 m, each a fresh game: how many go in. */
const goals = (t: Partial<Tricks>, n = 120) => {
  let k = 0;
  for (let i = 0; i < n; i++) {
    const { world: w, state } = game(1000 + i, t), you = w.you()!;
    w.frozen = 0; you.y = 18; w.placeBall(you.x, you.y - 0.5, you.id);
    const at = 34 + ((i % 7) - 3) * 0.9;
    w.act({ kind: "shoot", dir: { x: at - you.x, y: -you.y }, pull: 0.07 });
    for (let f = 0; f < 240 && !state.goals; f++) w.advance(1 / 60);
    k += state.goals;
  }
  return k / n;
};

// The ordinary game never touches any of it
{
  const plain = game(5).world;
  check(plain.tricks === null, "a game without tricks has none");
  const used = execSync("grep -rlnE '\\.setTricks\\(|  setTricks\\(t' app components lib --include=*.ts --include=*.tsx", { encoding: "utf8" }).trim().split("\n").sort();
  eq(used, ["app/star-free-roam-dev/page.tsx", "lib/star/play3d/world.ts"], "only the test page switches them on");
}
// Normal numbers = the ordinary game
{
  let worst = 0;
  for (let i = 0; i < 6; i++) {
    const a = game(70 + i).world, b = game(70 + i, {}).world;
    for (let f = 0; f < 600; f++) { for (const w of [a, b]) { w.input = { move: { x: Math.sin(f / 40), y: -0.6 }, sprint: f % 200 > 120 }; if (f % 150 === 90) w.act({ kind: "shoot", dir: { x: 0.1, y: -1 }, pull: 0.08 }); w.advance(1 / 60); } }
    worst = Math.max(worst, Math.hypot(a.ball.x - b.ball.x, a.ball.y - b.ball.y), Math.hypot(a.you()!.x - b.you()!.x, a.you()!.y - b.you()!.y));
  }
  check(worst < 1e-6, `everything normal plays like the ordinary game (${worst.toExponential(1)} m apart after 10 s)`);
}
// Each does what it says
{
  const base = goals({}), tiny = goals({ goalWidth: 0.2, goalHeight: 0.3 }), huge = goals({ goalWidth: 2.2, goalHeight: 2 }), giant = goals({ keeperSize: 2.6 }), miss = goals({ miss: 1 }), wall = goals({ keeperSkill: 1.5 }), none = goals({ keeperSkill: 0 });
  console.log("goals per shot from 18 m:", { base, tiny, huge, giant, miss, wall, none });
  check(base > 0.1 && tiny < base / 3, "a tiny goal is hard to score in"); check(huge >= base, "a huge goal is no harder");
  check(giant < base, "a giant keeper saves more"); check(miss < 0.03, "his shots miss"); check(none > wall, "a useless keeper lets more in than the best one");
}
{
  const w = game(3, { goalWidth: 0.5, goalHeight: 0.5 }).world;
  check(Math.abs(w.goal!.x2 - w.goal!.x1 - 3.66) < 0.01, "half a goal is 3.66 m wide");
  w.setTricks(withTricks(w.tricks!, { goalWidth: 2 })); check(Math.abs(w.goal!.x2 - w.goal!.x1 - 14.64) < 0.01, "the next change starts from the real goal, not the last one");
  w.setTricks(NORMAL); check(Math.abs(w.goal!.x2 - w.goal!.x1 - 7.32) < 0.01 && w.timeScale === 1 && w.players.find((p) => p.keeper)!.skills.overall === 66, "back to normal is normal");
  const run = (t: Partial<Tricks>) => { const g = game(9, t).world, y = g.you()!, x0 = y.x; g.frozen = 0; g.input = { move: { x: 1, y: 0 }, sprint: false }; for (let f = 0; f < 90; f++) g.advance(1 / 60); return y.x - x0; };
  const a = run({}), slow = run({ speed: 0.5 }), back = run({ backwards: 1 });
  check(slow > 0 && slow < a * 0.6, `half speed is about half (${slow.toFixed(1)} m against ${a.toFixed(1)} m)`); check(back < -1, "backwards goes the other way");
}
// Limits, and rubbish over the line
eq(cleanTricks({ goalWidth: 99, ballSize: -4, gravity: "2", nope: 1, wind: NaN, backwards: 0.7 }), { goalWidth: KNOBS.goalWidth.max, ballSize: KNOBS.ballSize.min, backwards: 1 }, "numbers are kept inside their limits, the rest dropped");
check(isNormal(NORMAL) && TRICK_NAMES.every((n) => SECRET_SYSTEM.includes(`${n}:`)), "Claude is told every setting");
eq(readSet({ t: "set", id: 4, tricks: { goalWidth: 0.2 } })?.tricks, { ...NORMAL, goalWidth: 0.2 }, "a message fills in the rest with normal"); eq([readSet(null), readSet({ t: "on" }), readOn("x")], [null, null, null], "rubbish messages are ignored");
{ const c = newCode(); eq(cleanCode(` ${c.toLowerCase()} `), c, "a typed code is tidied"); eq(cleanCode("ab"), null, "a short code is refused"); }
// Claude's answer
eq(readChange("goalWidth=0.2\ngoalHeight = 0.3"), { do: "set", set: { goalWidth: 0.2, goalHeight: 0.3 } }, "two settings");
eq([readChange("NORMAL"), readChange("UNDO"), readChange("NONE"), readChange("Sure! I can't"), readChange("password=3")].map((x) => x.do), ["normal", "undo", "none", "none", "none"], "the other answers");
check(changeText({ do: "set", set: { wind: -5 } }) === "Wind -5", "the change in words");
// Back-up words
for (const [w, l] of [["make the goal tiny", "Tiny goal"], ["make the goal a little bit smaller", "Goal a bit smaller"], ["give me a giant keeper", "Giant keeper"], ["turn the ball into a beach ball", "Beach ball"], ["make it like the moon", "Moon gravity"], ["reverse the controls", "Backwards controls"], ["make him a bit slower", "He's a bit slower"], ["make all his shots miss", "His shots just miss"]] as const)
  eq(PRESETS.find((p) => { const c = backupWords(w); return c?.do === "set" && c.set === p.set; })?.label, l, `"${w}"`);
eq([backupWords("put everything back to normal")?.do, backupWords("what time is it")], ["normal", null], "normal, and no idea");
// Hearing: the room is ignored, the button and the name are not
const name = (t: string) => askIn(tidyNames(t));
type Step = ["w" | "f", string] | ["down"] | ["up"] | ["wait", number];
const hear = (steps: Step[]) => {
  const h = new Hear(), out: string[] = []; let t = 1000;
  const run = (ms: number) => { for (const end = t + ms; t < end; t += 50) { const o = h.tick(t, name); if (o) out.push(o.order); } };
  for (const s of steps) { if (s[0] === "down") h.press(); else if (s[0] === "up") h.release(t); else if (s[0] === "wait") run(s[1]); else h.words(s[1] as string, s[0] === "f", t); run(50); }
  run(3000); return out;
};
eq(hear([["f", "nice one that was close"], ["f", "how did he save that"]]), [], "talk in the room is not an order");
eq(hear([["down"], ["w", "make the"], ["wait", 200], ["w", "make the goal tiny"], ["up"], ["wait", 100], ["f", "make the goal tiny"]]), ["make the goal tiny"], "held and let go: one order, once");
eq(hear([["down"], ["w", "make the goal"], ["up"], ["w", "make the goal tiny"]]), ["make the goal tiny"], "the last word can arrive after letting go");
eq(hear([["down"], ["up"]]), [""], "held and nothing heard says so");
eq(hear([["w", "unlucky mate"], ["down"], ["w", "unlucky mate giant keeper"], ["up"]]), ["giant keeper"], "what was said before the button is left out");
eq(hear([["f", "Claude make the ball huge"]]), ["make the ball huge"], "the name works without the button");
eq(hear([["w", "Claude make the ball huge"], ["wait", 900], ["f", "Claude make the ball huge"]]), ["make the ball huge"], "…and only once when the finished line follows");
eq(hear([["down"], ["f", "make him slow"], ["up"], ["wait", 800], ["down"], ["w", "undo"], ["up"]]), ["make him slow", "undo"], "two in a row");

console.log(bad ? `${bad} FAILED` : "all good"); process.exit(bad ? 1 : 0);

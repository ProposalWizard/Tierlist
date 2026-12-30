/** Now against new (card M52, lib/star/sfxCompare.ts): the sounds a person compares are the match's own and files that exist. */
import { existsSync, readFileSync } from "node:fs";
import { COMPARE_ASKED, COMPARE_SOUNDS, compareSamples, exportChoices, loudestRms, strikeRecipe } from "../../lib/star/sfxCompare";
import { LAB_EVENTS, renderRecipe } from "../../lib/star/sfxLab";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const SR = 44100;

const files = COMPARE_SOUNDS.flatMap((s) => s.pairs.flatMap((p) => [p.now.file, p.next?.file])).filter((f): f is string => !!f);
for (const f of files) check(existsSync(`public/sfx/${f}.mp3`), `public/sfx/${f}.mp3 exists`);
check(COMPARE_ASKED.length === 7 && COMPARE_SOUNDS.length === 8, "seven to compare, your header stays");

// "Now" is the match's own strike: the lab's copy of playStrike(1, 1, 0.5) and this one agree.
const lab = LAB_EVENTS.find((e) => e.id === "kick-hard")!.candidates.find((c) => c.id === "kick-hard/match")!.recipe!;
const a = renderRecipe(lab, undefined, SR), b = renderRecipe(strikeRecipe(1, 0.5), undefined, SR);
check(Math.abs(loudestRms(a, SR) / loudestRms(b, SR) - 1) < 0.05, "strikeRecipe is the match's strike");

// A harder kick is lower and never quieter; the new sound is as loud as the one now (0.1 s, within 25%).
const fake = async () => Float32Array.from({ length: SR / 2 }, (_, i) => Math.sin(i / 20) * Math.exp(-i / 4000));
const kick = COMPARE_SOUNDS.find((s) => s.id === "kick")!;
const loud: number[] = [];
for (const p of kick.pairs) {
  const now = (await compareSamples(p, "now", SR, fake))!, next = (await compareSamples(p, "new", SR, fake))!;
  loud.push(loudestRms(now, SR));
  check(Math.abs(loudestRms(next, SR) / loudestRms(now, SR) - 1) < 0.25, `${p.label}: both equally loud`);
}
check(loud[0] < loud[1] && loud[1] < loud[2], `a harder kick is louder (${loud.map((v) => v.toFixed(2)).join(" < ")})`);
check((kick.pairs[1].next!.tweak!.pitch ?? 0) > (kick.pairs[2].next!.tweak!.pitch ?? 0), "a harder kick is deeper");

check(exportChoices({ net: "new", kick: "now" }).includes("Net: use the new one"), "answers as text");
// Nothing is swapped yet: the match does not read this file or the new post.
const match = readFileSync("lib/star/matchSound.ts", "utf8");
check(!match.includes("sfxCompare") && !match.includes("match-post"), "the match is unchanged");

if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log("sfxCompare: all checks pass");

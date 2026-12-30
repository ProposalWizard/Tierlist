/**
 * LOADING YOUR CAREER (card B5; lib/star/loading/careerWait.ts, components/star/loading/CareerWait.tsx).
 *   npx tsx tests/star/careerWait.mts
 * From the main menu a short wait never shows a loading screen; a long one shows the golden ball; from anywhere else
 * it is there at once; and once up it is never a blink.
 */
import fs from "node:fs";
import path from "node:path";
import { CAREER_WAIT } from "../../lib/star/loading/careerWait";
import { NO_FLASH, curtainStep } from "../../lib/star/loading/noFlash";

const problems: string[] = [];
const check = (ok: unknown, what: string) => { if (!ok) problems.push(what); };
const root = path.resolve(import.meta.dirname, "../..");
const read = (f: string) => fs.readFileSync(path.join(root, f), "utf8");

/** Walk one wait the way the screen does: how long the golden ball is up, and when it first shows. */
function walk(delay: number, readyAt: number) {
  const c = { t0: 0, shownAt: null as number | null, readyAt: null as number | null };
  let up = 0, first: number | null = null;
  for (let t = 0; t < 12_000; t += 10) {
    if (t >= readyAt) c.readyAt = readyAt;
    const st = curtainStep(c, t, false, { ...NO_FLASH, delay } as typeof NO_FLASH);
    c.shownAt = st.shownAt;
    if (st.view !== "none") { up += 10; first ??= t; }
  }
  return { up, first };
}
for (const ms of [50, 500, 790]) check(walk(CAREER_WAIT.menu, ms).up === 0, `from the main menu, in after ${ms} ms: no loading screen (up ${walk(CAREER_WAIT.menu, ms).up})`);
check(walk(CAREER_WAIT.menu, 3000).first === CAREER_WAIT.menu, "a long wait: the golden ball comes over the menu");
for (const [d, ms] of [[CAREER_WAIT.menu, 850], [CAREER_WAIT.menu, 3000], [CAREER_WAIT.other, 100], [CAREER_WAIT.other, 4000]]) {
  const { up } = walk(d, ms);
  check(up >= NO_FLASH.minShown + NO_FLASH.fade, `never a blink (${d}/${ms}: up ${up} ms)`);
}
check(walk(CAREER_WAIT.other, 500).first === 0, "with no menu under it, the golden ball is there at once");

const page = read("app/star-dev/page.tsx");
check(!/Loading career…<\/div>/.test(page), "the dark 'Loading career…' screen is gone from the New UI");
check(/<CareerWait \/>/.test(page) && /setCareerWait\(\{ loading: cloudLoading, menu: menuDuringLoad \}\)/.test(page), "the page says when a save is loading");
check(page.includes("{cloudLoading ? () => {} : handleTitleNewGame}"), "handleTitleNewGame: nothing on the held menu may touch a save while one is loading");
// (29 Dec 2026, card D1: Load, Delete and Replace live on the careers page, which does not open while a save is loading)
const careersAt = page.indexOf("if (careersOpen && !cloudLoading)"), careers = page.slice(careersAt, page.indexOf("if (hallOpen)", careersAt));
for (const h of ["handleTitleLoad", "handleDeleteSave", "handleReplaceSave"]) check(careersAt > 0 && careers.includes(h) && !page.slice(page.indexOf("<MainMenu")).slice(0, 2500).includes(h), `${h}: only on the careers page, never while a save is loading`);

if (problems.length) { console.error(`careerWait: ${problems.length} problem(s)\n  ` + problems.join("\n  ")); process.exit(1); }
console.log("careerWait: ok");

/**
 * tests/star/liveScripts.mts — the live share's two helpers for the Claude chat:
 * which tests use a changed file (scripts/tests-for.mjs, decides what a quick
 * push runs) and where a page or a word on the screen is written
 * (scripts/live-where.mjs). Tried on a tiny pretend project, and on this one.
 *
 *   npx tsx tests/star/liveScripts.mts
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pageFile, wordsIn } from "../../scripts/live-where.mjs";
import { testsFor } from "../../scripts/tests-for.mjs";

let fails = 0;
const ok = (name: string, pass: boolean, extra = "") => { if (!pass) fails++; console.log(`${pass ? "PASS" : "FAIL"}  ${name}${pass || !extra ? "" : `  (${extra})`}`); };
const same = (name: string, got: unknown, want: unknown) => ok(name, JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}`);

const root = mkdtempSync(path.join(tmpdir(), "live-scripts-"));
try {
  const put = (file: string, text: string) => { mkdirSync(path.dirname(path.join(root, file)), { recursive: true }); writeFileSync(path.join(root, file), text); };
  put("lib/a.ts", "export const a = 1;");
  put("lib/b.ts", 'import { a } from "./a"; export const b = a;');
  put("lib/lazy.ts", 'export const go = () => import("@/lib/b");');
  put("lib/alone.ts", "export const x = 1;");
  put("lib/list.json", "[]");
  put("tests/star/deep.mts", 'import { b } from "../../lib/b"; console.log(b);');
  put("tests/star/lazy.mts", 'import { go } from "../../lib/lazy"; void go;');
  put("tests/star/reads.mts", 'import { readFileSync } from "node:fs"; readFileSync("lib/alone.ts"); readFileSync("app/admin/page.tsx");');
  put("tests/star/folder.mts", 'import { readdirSync } from "node:fs"; readdirSync("components");');
  put("tests/star/other.mts", 'console.log("nothing");');

  same("a test that imports it, however deep, also a late import", testsFor(["lib/a.ts"], root), ["deep.mts", "lazy.mts"]);
  same("a test that opens the file by name", testsFor(["lib/alone.ts"], root), ["reads.mts"]);
  same("a test that reads the folder it is in", testsFor(["components/admin/X.tsx"], root), ["folder.mts"]);
  same("a changed test runs itself", testsFor(["tests/star/other.mts"], root), ["other.mts"]);
  same("a file no test uses", testsFor(["lib/nobody.ts"], root), []);

  put("app/admin/page.tsx", "export default function P() { return <button>Start live share</button>; }");
  put("app/admin/live/[code]/page.tsx", "export default function P() { return null; }");
  put("app/(site)/find/page.tsx", "export default function P() { return null; }");
  put("components/Start.tsx", '<b>Start live share</b>');
  put("lib/words.ts", 'export const w = "start live share now";');
  put("lib/patchNotesData.ts", 'export const n = "Start live share";');
  execFileSync("git", ["init", "-q"], { cwd: root });

  same("a page's own file", pageFile("/admin", root), "app/admin/page.tsx");
  same("a page with a code in its address", pageFile("/admin/live/K7Q2XM?x=1", root), "app/admin/live/[code]/page.tsx");
  same("a folder in brackets is not in the address", pageFile("/find", root), "app/(site)/find/page.tsx");
  same("a page that is not there", pageFile("/nowhere", root), null);
  const found = wordsIn('Make the "Start live share" button bigger', root).map((l: string) => l.split(":")[0]);
  same("the words on the screen: screens first, patch notes never", found, ["app/admin/page.tsx", "components/Start.tsx", "lib/words.ts"]);
  same("no words in quotes, nothing to find", wordsIn("Make it bigger", root), []);
  same("a dollar sign or a quote is only a word", wordsIn('Change "$(touch oops)" to "50% off"', root), []);
} finally {
  rmSync(root, { recursive: true, force: true });
}

ok("this project: a change to lib/liveTalk.ts runs its own test", testsFor(["lib/liveTalk.ts"]).includes("liveTalk.mts"));
same("this project: the Admin home", pageFile("/admin"), "app/admin/page.tsx");

// "Push it live" checks with scripts/build.mjs: it has to run every step the real build runs, in the same order.
const steps = (text: string) => Array.from(text.matchAll(/(?:scripts\/[\w/-]+\.mjs|bin\/tsc|bin\/next)/g), (m) => m[0]);
const real = steps(JSON.parse(readFileSync("package.json", "utf8")).scripts.build as string), ours = readFileSync("scripts/build.mjs", "utf8");
same("scripts/build.mjs runs every step of the real build", real.length === 1 && real[0] === "scripts/build.mjs" ? [] : real.filter((s) => !steps(ours.slice(ours.indexOf("const PREPARE"))).includes(s)), []);

// Its type check reads the same files as the real one, except the folder the build is writing at that moment.
const config = (file: string) => JSON.parse(readFileSync(file, "utf8")) as { extends?: string; include: string[]; exclude?: string[] };
const whole = config("tsconfig.json"), check = config("tsconfig.check.json");
same("tsconfig.check.json is tsconfig.json without .next", [check.extends, check.exclude ?? null, check.include], ["./tsconfig.json", null, whole.include.filter((p) => !p.startsWith(".next"))]);

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
